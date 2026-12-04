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
// Reduced motion (prefers-reduced-motion: reduce, followed live): no sway, no hover tilt or pointer follow, no glow
// ramp. A drag or key turn is followed, then the model snaps back to the front on one frame. No sway loop.
//
// Framing: the body is drawn --fig-h CSS pixels tall (the same height the stills use) with the front of the feet on
// the bottom edge of the stage, which sits on the gold floor ring.
import {
  AmbientLight, Box3, BoxGeometry, CanvasTexture, Color, DirectionalLight, HemisphereLight,
  LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, MeshBasicMaterial, NeutralToneMapping, PMREMGenerator,
  PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Scene, Vector3, WebGLRenderer,
} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

// Quest Prime: the build's own Prime (rev3A body, PrimeShoulderPlates_C_v11c, forearm bars, visor band and chest lens)
// exported from Unity in the hero pose (idle, arms at rest) and baked for the web. Same studio as the orbit page accepted
// on 2026-12-03 (warm key, cool fill, rims, studio reflections); neutral tone mapping and exposure tuned against the
// hero still ed4a684c (navy saturation, visor and lens colour).
// NOVA: the Meshy "Azure Automaton", simplified in d324afa from 163,513 triangles to 73,579. Not the original
// mesh unchanged. Lit like model-viewer's neutral default, with no viewer-side recolor.
// Prime's still is the fallback. On a wide screen the 3D model replaces it. Viewer-side tuning (gold stripes,
// visor height, texture sharpness) changes how that model draws; the still PNG is not recolored.
const ROBOTS = {
  prime: {
    model: '/media/robots/prime/prime.gltf',
    restYaw: -32, sway: 14, period: 10, hoverYaw: -12, follow: 10,
    tone: NeutralToneMapping, exposure: 2.2, studio: 'prime', glow: true,
  },
  nova: {
    model: '/media/robots/nova/nova.gltf',
    restYaw: 0, sway: 22, period: 12, hoverYaw: 0, follow: 18,
    tone: NeutralToneMapping, exposure: 1.0, studio: 'neutral', glow: false,
  },
};
const FOV = 26;
const FOOT_BAND = 0.04; // the lowest 4% of the model counts as the feet when finding how far the toes reach
const RESUME_AFTER = 2500; // ms after the last drag or key
const KEY_STEP = 15;
const MAX_DPR = 1.5;
const RIM_SCALE = 0.19; // spot (decay 1.2, about 4 m from the chest) as directional: 1 / 4^1.2
const POOL_SCALE = 0.17; // point (decay 1.6, about 3 m above): 1 / 3^1.6
const IDLE_FRAME_MS = 1000 / 30; // the slow idle sway needs no more than 30 renders a second
const VISOR_HEIGHT = 0.821; // HeadLightBand local Y is the visor height; 0.0274 H -> the hero's 0.0225 H
const MIP_BIAS = -0.7; // sharper Prime textures at the pedestal size; no extra image bytes

// Prime-only likeness trims on the Unity export. The navy body colour stays as baked. Gold keeps a metallic
// response, with the albedo lifted so the pauldron stripes read bright gold instead of a black mirror.
function tunePrime(model, renderer) {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const sharpen = (chunk, sample) => chunk.replaceAll(
    `texture2D( ${sample}, v${sample === 'map' ? 'Map' : 'NormalMap'}Uv )`,
    `texture2D( ${sample}, v${sample === 'map' ? 'Map' : 'NormalMap'}Uv, ${MIP_BIAS.toFixed(2)} )`,
  );
  model.traverse((object) => {
    if (!object.isMesh) return;
    for (const material of [].concat(object.material)) {
      if (material.name === 'PrimeShoulderPlate_Gold') {
        material.color.setRGB(0.72, 0.48, 0.16);
        material.metalness = 0.74;
        material.roughness = 0.32;
        material.envMapIntensity = 1.65;
      } else if (material.name === 'PrimeBody') {
        // A little more reflection for the highlights. The navy mix below holds the torso in the
        // 0.60-0.62 saturation band; gold texels (red above blue) are left alone.
        material.envMapIntensity = 1.2;
        material.customProgramCacheKey = () => 'prime-sharp';
        material.onBeforeCompile = (shader) => {
          shader.fragmentShader = sharpen(sharpen(shader.fragmentShader, 'map'), 'normalMap').replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            {
              vec3 primed = diffuseColor.rgb;
              float maxc = max(primed.r, max(primed.g, primed.b));
              float minc = min(primed.r, min(primed.g, primed.b));
              if (primed.b > primed.r && primed.b > primed.g && maxc - minc > 0.015) {
                float luma = dot(primed, vec3(0.2126, 0.7152, 0.0722));
                diffuseColor.rgb = mix(vec3(luma), primed, 0.86);
              }
            }`,
          );
        };
      }
      for (const key of ['map', 'normalMap', 'metalnessMap', 'roughnessMap', 'aoMap', 'emissiveMap']) {
        const tex = material[key];
        if (!tex) continue;
        tex.magFilter = LinearFilter;
        tex.minFilter = LinearMipmapLinearFilter;
        tex.anisotropy = aniso;
        tex.needsUpdate = true;
      }
      material.needsUpdate = true;
    }
  });
}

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
  // Stronger studio reflections lift Prime's highlights without a second light. NOVA keeps her own room.
  scene.environmentIntensity = 1.4;
  env.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  pmrem.dispose();

  scene.add(new HemisphereLight(0xb7c4d8, 0x1a1814, 0.35));
  const key = new DirectionalLight(0xfff2e0, 2.4);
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

// three.js logs this on every context loss, including the one we trigger while disposing.
let contextLogs = 0;
let baseConsoleLog = null;
function holdContextLog() {
  if (contextLogs === 0) {
    baseConsoleLog = console.log;
    console.log = (...args) => {
      if (args[0] === 'THREE.WebGLRenderer: Context Lost.') return;
      baseConsoleLog.apply(console, args);
    };
  }
  contextLogs += 1;
  return () => {
    contextLogs -= 1;
    if (contextLogs === 0 && baseConsoleLog) console.log = baseConsoleLog;
  };
}

// FileLoader calls fetch() with a Request that has no signal. While a model is loading, attach the caller's
// AbortSignal to fetches for that robot so Cancel stops the glTF, buffer and textures.
const modelFetches = new Set();
let baseFetch = null;
function watchModelFetch(signal, marker) {
  const job = {signal, marker};
  modelFetches.add(job);
  if (!baseFetch) {
    baseFetch = globalThis.fetch.bind(globalThis);
    globalThis.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input?.url || '';
      const job = [...modelFetches].find((item) => url.includes(item.marker));
      if (!job) return baseFetch(input, init);
      if (job.signal.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
      if (input instanceof Request) return baseFetch(new Request(input, {signal: job.signal}));
      return baseFetch(input, {...(init || {}), signal: job.signal});
    };
  }
  return () => {
    modelFetches.delete(job);
    if (modelFetches.size === 0 && baseFetch) {
      globalThis.fetch = baseFetch;
      baseFetch = null;
    }
  };
}

export async function mountRobotViewer(host, robot, {alt, still: startStill = false, signal, onReady, onFail, onLost} = {}) {
  const cfg = ROBOTS[robot];
  let still = startStill;
  const canvas = document.createElement('canvas');
  canvas.className = 'robot-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-roledescription', '3D model viewer');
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

  const releaseLog = holdContextLog();
  let model;
  const unwatch = watchModelFetch(signal || new AbortController().signal, `/media/robots/${robot}/`);
  try {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    model = (await new GLTFLoader().loadAsync(cfg.model)).scene;
    if (robot === 'prime') tunePrime(model, renderer);
  } catch (error) {
    unwatch();
    releaseLog();
    scene.environment?.dispose();
    renderer.forceContextLoss();
    renderer.dispose();
    if (error?.name !== 'AbortError') onFail?.(error);
    return () => {};
  }
  unwatch();
  // Stand the model on y = 0 so the contact shadow and the framing match for every robot.
  const raw = new Box3().setFromObject(model);
  model.position.y -= raw.min.y;
  scene.add(model);
  model.updateMatrixWorld(true);
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  scene.add(contactShadow(size, center));

  // How far the feet reach toward the camera at the rest angle, so the front of the feet (not the turning axis)
  // lands on the stage's bottom edge. At other angles the toes may reach a little further; the canvas runs a strip
  // below the stage (over the gold ring) so they are drawn there instead of being cut off.
  let footReach = 0;
  {
    const v = new Vector3();
    const top = size.y * FOOT_BAND;
    const rest = MathUtils.degToRad(cfg.restYaw);
    const sx = Math.sin(rest);
    const sz = Math.cos(rest);
    model.traverse((o) => {
      const pos = o.isMesh && o.geometry.attributes.position;
      if (!pos) return;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (v.y <= top) footReach = Math.max(footReach, (v.x - center.x) * sx + (v.z - center.z) * sz);
      }
    });
  }
  // After the foot bounds, so the camera and the 2–3 px ground gap stay as fitted.
  const band = model.getObjectByName('HeadLightBand');
  if (band) band.scale.y *= VISOR_HEIGHT;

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
  let eye = 1; // camera height above the floor
  const fit = () => {
    const w = canvas.clientWidth || host.clientWidth || 1;
    const h = canvas.clientHeight || host.clientHeight || 1;
    const below = Math.max(0, h - host.clientHeight); // the canvas strip under the stage, over the ring
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const vHalf = Math.tan(MathUtils.degToRad(FOV) / 2);
    // Same rule for every robot: the body is --fig-h pixels tall at the turning axis, as in the stills. Without the
    // variable, fall back to 12% headroom.
    const figure = parseFloat(getComputedStyle(host).getPropertyValue('--fig-h')) || (h - below) / 1.12;
    distance = (size.y * h) / (Math.min(figure, h) * 2 * vHalf);
    // Level camera, raised so the floor point under the front of the feet sits on the stage's bottom edge.
    const edge = 1 - (2 * below) / h; // that edge, in view units below the centre line
    eye = Math.max(0, distance - footReach) * vHalf * edge;
    camera.near = distance / 50;
    camera.far = distance * 10;
    camera.updateProjectionMatrix();
  };
  let yaw = cfg.restYaw;
  let pitch = 0;
  const pivot = new Vector3();
  const look = new Vector3();
  const side = new Vector3();
  const place = () => {
    const y = MathUtils.degToRad(yaw);
    camera.position.set(center.x + Math.sin(y) * distance, eye, center.z + Math.cos(y) * distance);
    look.set(center.x, eye, center.z);
    if (pitch !== 0) {
      // Hover tilt: turn the whole camera about the floor point under the model, so the feet stay on the ring.
      pivot.set(center.x, 0, center.z);
      side.set(Math.cos(y), 0, -Math.sin(y));
      const a = -MathUtils.degToRad(pitch);
      camera.position.sub(pivot).applyAxisAngle(side, a).add(pivot);
      look.sub(pivot).applyAxisAngle(side, a).add(pivot);
    }
    camera.lookAt(look);
  };
  host.appendChild(canvas);
  fit();
  place();
  // Read-only probes for automated checks: current view angle in degrees (0 = facing the visitor) and renders so far.
  canvas.robotYaw = () => yaw;

  let hovered = false;
  let px = 0;
  let py = 0;
  let dragging = false;
  let dragX = 0;
  let manualYaw = null; // set while the visitor has turned the model
  let keysHeld = false;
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
    } else if (still) return; // nothing follows the pointer in reduced motion
    wake();
  };
  const onDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return; // right and middle clicks do not turn the model
    dragging = true;
    dragX = event.clientX;
    manualYaw = yaw;
    canvas.setPointerCapture?.(event.pointerId);
    wake();
  };
  const onUp = (event) => {
    if (!dragging) return;
    dragging = false;
    lastInput = performance.now();
    // A touch has no pointerleave, so the hover flag would block sway after the finger lifts.
    if (!event || event.pointerType !== 'mouse') { hovered = false; px = 0; py = 0; }
    wake();
  };
  const onKey = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    keysHeld = true;
    manualYaw = wrap((manualYaw ?? yaw) + (event.key === 'ArrowLeft' ? KEY_STEP : -KEY_STEP));
    lastInput = performance.now();
    wake();
  };
  const onKeyUp = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    keysHeld = false;
    wake();
  };
  // Hover follows the canvas, not the whole pedestal, so the View in 3D button is not a hover.
  // Focus does not count as hover: after a touch load the canvas is focused and sway should start.
  canvas.addEventListener('pointerenter', onEnter);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('keyup', onKeyUp);

  let visible = true;
  let running = false;
  let frame = 0;
  let last = performance.now();
  let renders = 0;
  let disposed = false;
  let lost = false;
  canvas.robotRenders = () => renders;
  const swayStart = performance.now();
  const setGlow = (level) => { for (const g of glow) g.m.emissiveIntensity = g.base * (1 + 0.6 * level); };
  const loop = (now) => {
    frame = 0;
    if (!visible || document.hidden) { running = false; return; }
    const active = dragging || (!still && (hovered || manualYaw !== null || engaged > 0.02));
    // Idle sway: at most 30 renders a second. Interaction runs at the display rate.
    if (!still && !active && now - last < IDLE_FRAME_MS - 2) { frame = requestAnimationFrame(loop); return; }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (still) {
      // Reduced motion: follow a drag or a held key, then snap back to the front. One frame, no sway loop.
      if (dragging || keysHeld) {
        if (manualYaw !== null) yaw = manualYaw;
      } else {
        manualYaw = null;
        yaw = cfg.restYaw;
      }
      pitch = 0;
      engaged = 0;
    } else {
      if (manualYaw !== null && !dragging && now - lastInput > RESUME_AFTER) manualYaw = null;
      let goalYaw;
      let goalPitch = 0;
      if (manualYaw !== null) goalYaw = manualYaw;
      else if (hovered) { goalYaw = cfg.hoverYaw - px * cfg.follow * 2; goalPitch = py * 4; }
      else goalYaw = cfg.restYaw + cfg.sway * Math.sin(((now - swayStart) / 1000 / cfg.period) * Math.PI * 2);
      // Shortest way round to the goal (wrapped difference), and the angle itself kept in -180..180.
      yaw = wrap(dragging ? goalYaw : yaw + wrap(goalYaw - yaw) * (1 - Math.exp(-3 * dt)));
      pitch = ease(pitch, goalPitch, 3, dt);
      engaged = ease(engaged, hovered || dragging || manualYaw !== null ? 1 : 0, 4, dt);
    }
    setGlow(engaged);
    place();
    renderer.render(scene, camera);
    renders++;
    // Reduced motion and no drag in progress: the view is settled, so stop until the next input (render on demand).
    if (still && !dragging) { running = false; return; }
    frame = requestAnimationFrame(loop);
  };
  function wake() {
    if (!running && visible && !document.hidden && !disposed) { running = true; last = performance.now(); frame = requestAnimationFrame(loop); }
  }

  // Follow the reduced-motion setting live. Switching it on freezes the model where it is now.
  const setStill = (value) => {
    if (disposed || value === still) return;
    still = value;
    if (still) { manualYaw = yaw; }
    else { lastInput = performance.now(); }
    wake();
  };
  const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const onMotion = () => setStill(motionQuery.matches);
  motionQuery?.addEventListener?.('change', onMotion);

  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) wake();
  });
  io.observe(host);
  const onVis = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => { if (disposed) return; fit(); place(); renderer.render(scene, camera); renders++; });
  ro.observe(host);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    running = false;
    io.disconnect();
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    motionQuery?.removeEventListener?.('change', onMotion);
    canvas.removeEventListener('pointerenter', onEnter);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
    canvas.removeEventListener('keydown', onKey);
    canvas.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    releaseLog();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    scene.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [].concat(o.material)) {
        for (const k of ['map', 'normalMap', 'metalnessMap', 'roughnessMap', 'emissiveMap', 'aoMap']) m[k]?.dispose();
        m.dispose();
      }
    });
    scene.environment?.dispose();
    if (!lost) renderer.forceContextLoss();
    renderer.dispose();
    canvas.remove();
  };
  // The browser can drop the WebGL context (GPU reset, too many contexts). Tear the viewer down and let the page
  // show the still again.
  function onContextLost() {
    lost = true;
    dispose();
    onLost?.();
  }
  canvas.addEventListener('webglcontextlost', onContextLost);

  renderer.render(scene, camera);
  renders++;
  onReady?.(canvas);
  wake();

  dispose.setStill = setStill;
  return dispose;
}
