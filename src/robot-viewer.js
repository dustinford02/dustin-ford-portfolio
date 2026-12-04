// Interactive 3D viewer for the Robot Bay (Quest Prime and NOVA). Lazy-loaded; each pedestal keeps its approved
// still image as the poster and the fallback.
//
// Works under the site's current CSP with no header change:
// - the models are plain glTF (simplified and quantized at build time, KHR_mesh_quantization only; no meshopt or Draco
//   compression), so no WebAssembly decoder runs (script-src 'self');
// - the mesh buffer and every texture are separate same-origin files, so nothing is loaded through blob: URLs
//   (connect-src / img-src 'self');
// - no inline style is set through attributes; sizes come from the stylesheet.
//
// Interaction: drag (or the arrow keys) to turn. At rest the view sways slowly around the model's rest angle and
// never turns to the back. On hover the view eases toward the visitor and follows the pointer a little.
import {
  ACESFilmicToneMapping, AmbientLight, Box3, BoxGeometry, CanvasTexture, Color, DirectionalLight, HemisphereLight,
  MathUtils, Mesh, MeshBasicMaterial, NeutralToneMapping, PMREMGenerator, PerspectiveCamera, PlaneGeometry,
  SRGBColorSpace, Scene, Vector3, WebGLRenderer,
} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

// Quest Prime: the web bake of the real rev3A body + PrimeShoulderPlates_C_v11c + PrimeBody textures, lit like the
// local orbit page accepted on 2026-12-03 (warm key, cool fill, two rims, studio reflections, ACES, exposure 1.2).
// NOVA: the Meshy "Azure Automaton" model already on the site, unchanged, lit like model-viewer's neutral default.
const ROBOTS = {
  prime: {
    model: '/media/robots/prime/prime.gltf',
    restYaw: -32, sway: 14, period: 10, hoverYaw: -12, follow: 10,
    tone: ACESFilmicToneMapping, exposure: 1.2, studio: 'prime', glow: true,
  },
  nova: {
    model: '/media/robots/nova/nova.gltf',
    restYaw: 0, sway: 22, period: 12, hoverYaw: 0, follow: 18,
    tone: NeutralToneMapping, exposure: 1.0, studio: 'neutral', glow: false,
  },
};
const FOV = 26;
const RESUME_AFTER = 2500; // ms after the last drag or key
const KEY_STEP = 15;
const MAX_DPR = 1.5;
const RIM_SCALE = 0.19; // spot (decay 1.2, about 4 m from the chest) as directional: 1 / 4^1.2
const POOL_SCALE = 0.17; // point (decay 1.6, about 3 m above): 1 / 3^1.6
const IDLE_FRAME_MS = 1000 / 30; // the slow idle sway needs no more than 30 renders a second

function primeStudio(renderer, scene) {
  const pmrem = new PMREMGenerator(renderer);
  const env = new Scene();
  env.add(new AmbientLight(0x1a2230, 0.4));
  const box = (w, h, d, color, x, y, z) => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({color}));
    m.position.set(x, y, z);
    env.add(m);
  };
  box(8, 0.4, 8, 0xfff1dc, -2, 6, 2);
  box(0.4, 5, 6, 0x8aa4c8, 5.5, 2, 1);
  box(4, 0.3, 0.3, 0xe8c888, -1, 1.2, -5);
  box(4, 0.3, 0.3, 0x7a9cc0, 1.5, 0.8, -5);
  box(12, 0.2, 12, 0x101820, 0, -0.5, 0);
  scene.environment = pmrem.fromScene(env, 0.04).texture;
  env.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  pmrem.dispose();

  scene.add(new HemisphereLight(0xb7c4d8, 0x1a1814, 0.35));
  const key = new DirectionalLight(0xfff2e0, 2.35);
  key.position.set(-3.2, 4.6, 3.6);
  scene.add(key);
  const fill = new DirectionalLight(0xb8c8e8, 0.7);
  fill.position.set(4.2, 2.4, 3.0);
  scene.add(fill);
  // Rims and the overhead pool as directional lights: same directions and colours as the accepted orbit page's
  // spot and point lights, without per-pixel cone and distance falloff (fewer, cheaper lights).
  const dir = (color, intensity, x, y, z) => {
    const d = new DirectionalLight(color, intensity);
    d.position.set(x, y - 0.9, z);
    scene.add(d);
  };
  dir(0xe8d2a0, RIM_SCALE * 2.0, -1.6, 1.6, -3.6);
  dir(0x8aa6c8, RIM_SCALE * 1.5, 2.0, 1.1, -3.4);
  dir(0xf0e6d0, POOL_SCALE * 0.55, 0.2, 3.4, 0.4);
}

function neutralStudio(renderer, scene) {
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose?.();
  pmrem.dispose();
}

// Soft contact shadow under the feet (a canvas radial gradient; no image file, no blob: URL).
function contactShadow(size, center) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  const plane = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({map: tex, transparent: true, depthWrite: false}));
  plane.rotation.x = -Math.PI / 2;
  const r = Math.max(size.x, size.z) * 1.1;
  plane.scale.set(r, r * 0.7, 1);
  plane.position.set(center.x, 0.002, center.z);
  plane.renderOrder = -1;
  return plane;
}

const ease = (current, goal, rate, dt) => current + (goal - current) * (1 - Math.exp(-rate * dt));
const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;

export async function mountRobotViewer(host, robot, {alt, still = false, onReady, onFail} = {}) {
  // Reduced motion: no sway and no pointer follow; the model moves only when the visitor drags or uses the keys.
  const cfg = still ? {...ROBOTS[robot], sway: 0, follow: 0, hoverYaw: ROBOTS[robot].restYaw} : ROBOTS[robot];
  const canvas = document.createElement('canvas');
  canvas.className = 'robot-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${alt} Drag, or use the left and right arrow keys, to turn the model.`);
  canvas.tabIndex = 0;
  let renderer;
  try {
    renderer = new WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'low-power'});
  } catch (error) {
    onFail?.(error);
    return () => {};
  }
  renderer.setClearColor(new Color(0x000000), 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = cfg.tone;
  renderer.toneMappingExposure = cfg.exposure;
  // Pixel ratio capped at 1.5: the stage is small, and 2x costs ~1.8x the fragment work for little visible gain.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));

  const scene = new Scene();
  if (cfg.studio === 'prime') primeStudio(renderer, scene);
  else neutralStudio(renderer, scene);
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 60);

  let model;
  try {
    model = (await new GLTFLoader().loadAsync(cfg.model)).scene;
  } catch (error) {
    renderer.dispose();
    onFail?.(error);
    return () => {};
  }
  // Stand the model on y = 0 so the contact shadow and the framing match for every robot.
  const raw = new Box3().setFromObject(model);
  model.position.y -= raw.min.y;
  scene.add(model);
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  scene.add(contactShadow(size, center));
  const target = new Vector3(center.x, center.y * 0.98, center.z);

  // Emissive parts (Prime's chest lens and visor band) brighten while the visitor is engaged.
  const glow = [];
  if (cfg.glow) {
    model.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {
        if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) glow.push({m, base: m.emissiveIntensity ?? 1});
      }
    });
  }

  let distance = 5;
  const fit = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const vHalf = Math.tan(MathUtils.degToRad(FOV) / 2);
    // Whole body in frame with headroom (no cropped head), arms included. Same rule for every robot, so the
    // pedestals show them at matching heights.
    distance = Math.max((size.y * 1.12) / (2 * vHalf), (size.x * 1.12) / (2 * vHalf * camera.aspect)) + size.z * 0.5;
    camera.near = distance / 50;
    camera.far = distance * 10;
    camera.updateProjectionMatrix();
  };
  let yaw = cfg.restYaw;
  let pitch = 0;
  const place = () => {
    const y = MathUtils.degToRad(yaw);
    const p = MathUtils.degToRad(pitch);
    const lift = size.y * 0.05 + Math.sin(p) * distance;
    camera.position.set(target.x + Math.sin(y) * distance * Math.cos(p), target.y + lift, target.z + Math.cos(y) * distance * Math.cos(p));
    camera.lookAt(target);
  };
  fit();
  place();
  host.appendChild(canvas);
  // Read-only probe for automated checks (current view angle in degrees; 0 = facing the visitor).
  canvas.robotYaw = () => yaw;

  let hovered = false;
  let px = 0;
  let py = 0;
  let dragging = false;
  let dragX = 0;
  let manualYaw = null; // set while the visitor has turned the model
  let lastInput = -Infinity;
  let engaged = 0;
  const onEnter = () => { hovered = true; wake(); };
  const onLeave = () => { hovered = false; px = 0; py = 0; wake(); };
  const onMove = (event) => {
    const rect = host.getBoundingClientRect();
    px = MathUtils.clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
    py = MathUtils.clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
    if (dragging) {
      manualYaw = wrap((manualYaw ?? yaw) - (event.clientX - dragX) * 0.45);
      dragX = event.clientX;
      lastInput = performance.now();
    }
    wake();
  };
  const onDown = (event) => {
    dragging = true;
    dragX = event.clientX;
    manualYaw = yaw;
    canvas.setPointerCapture?.(event.pointerId);
    wake();
  };
  const onUp = () => { dragging = false; lastInput = performance.now(); wake(); };
  const onKey = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    manualYaw = wrap((manualYaw ?? yaw) + (event.key === 'ArrowLeft' ? KEY_STEP : -KEY_STEP));
    lastInput = performance.now();
    wake();
  };
  host.addEventListener('pointerenter', onEnter);
  host.addEventListener('pointerleave', onLeave);
  host.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('focus', onEnter);
  canvas.addEventListener('blur', onLeave);

  let visible = true;
  let running = false;
  let frame = 0;
  let last = performance.now();
  let renders = 0;
  canvas.robotRenders = () => renders; // read-only probe: renders so far
  const swayStart = performance.now();
  const loop = (now) => {
    frame = 0;
    if (!visible || document.hidden) { running = false; return; }
    const active = hovered || dragging || manualYaw !== null || engaged > 0.02;
    // Idle sway: at most 30 renders a second. Interaction runs at the display rate.
    if (!active && now - last < IDLE_FRAME_MS - 2) { frame = requestAnimationFrame(loop); return; }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (manualYaw !== null && !dragging && now - lastInput > RESUME_AFTER) manualYaw = null;
    let goalYaw;
    let goalPitch = 0;
    if (manualYaw !== null) goalYaw = manualYaw;
    else if (hovered) { goalYaw = cfg.hoverYaw - px * cfg.follow * 2; goalPitch = py * 4; }
    else goalYaw = cfg.restYaw + cfg.sway * Math.sin(((now - swayStart) / 1000 / cfg.period) * Math.PI * 2);
    yaw = dragging ? goalYaw : yaw + wrap(goalYaw - yaw) * (1 - Math.exp(-3 * dt));
    pitch = ease(pitch, goalPitch, 3, dt);
    engaged = ease(engaged, hovered || dragging || manualYaw !== null ? 1 : 0, 4, dt);
    for (const g of glow) g.m.emissiveIntensity = g.base * (1 + 0.6 * engaged);
    place();
    renderer.render(scene, camera);
    renders++;
    // Nothing moving (reduced motion, no input, view settled): stop until the next input. Render on demand.
    if (!active && cfg.sway === 0 && Math.abs(wrap(goalYaw - yaw)) < 0.05 && Math.abs(pitch) < 0.05) { running = false; return; }
    frame = requestAnimationFrame(loop);
  };
  function wake() {
    if (!running && visible && !document.hidden) { running = true; last = performance.now(); frame = requestAnimationFrame(loop); }
  }

  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) wake();
  });
  io.observe(host);
  const onVis = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => { fit(); place(); renderer.render(scene, camera); renders++; });
  ro.observe(host);
  canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); onFail?.(new Error('context lost')); });

  renderer.render(scene, camera);
  onReady?.();
  wake();

  return () => {
    io.disconnect();
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    host.removeEventListener('pointerenter', onEnter);
    host.removeEventListener('pointerleave', onLeave);
    host.removeEventListener('pointermove', onMove);
    if (frame) cancelAnimationFrame(frame);
    scene.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [].concat(o.material)) {
        for (const k of ['map', 'normalMap', 'metalnessMap', 'roughnessMap', 'emissiveMap', 'aoMap']) m[k]?.dispose();
        m.dispose();
      }
    });
    scene.environment?.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
