// Interactive 3D viewer for the Robot Bay (Quest Prime and NOVA). Lazy-loaded; each pedestal keeps its approved
// still image as the poster and the fallback.
//
// Works under the site's current CSP. /media is revalidated so a glTF is not paired with a stale bin:
// - the models are plain glTF (simplified and quantized at build time, KHR_mesh_quantization only; no meshopt or Draco
//   compression), so no WebAssembly decoder runs (script-src 'self');
// - the mesh buffer and every texture are separate same-origin files, so nothing is loaded through blob: URLs
//   (connect-src / img-src 'self');
// - no inline style is set through attributes; sizes come from the stylesheet.
//
// Interaction: drag (or the arrow keys) to turn. At rest the view sways slowly around the model's rest angle and
// never turns to the back. On hover the view eases toward the visitor and follows the pointer a little.
// Reduced motion (prefers-reduced-motion: reduce, followed live): no sway, no hover tilt or pointer follow, no glow
// ramp. A pointer release snaps back to the front on the next frame, with no animation. Arrow keys keep the
// turned angle until Reset or until the viewer is closed.
//
// Framing: the body is drawn --fig-h CSS pixels tall (the same height the stills use) with the front of the feet on
// the bottom edge of the stage, which sits on the gold floor ring.
import {
  Box3, Cache, CanvasTexture, Color, DirectionalLight, HemisphereLight,
  LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, MeshBasicMaterial,
  NeutralToneMapping, PMREMGenerator, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Scene, Vector3, WebGLRenderer,
} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

// Quest Prime: the build's own Prime (rev3A body, PrimeShoulderPlates_C_v11c, forearm bars, visor band and chest lens)
// exported from Unity in the hero pose (idle, arms at rest) and baked for the web. Same studio as the orbit page accepted
// on 2026-12-03 (warm key, cool fill, rims). A room environment adds the reflections. Exposure, tone mapping, and the
// direct-light scale are the values picked by tools/measure-prime-light.mjs against the hero still. Navy hue is the
// authored colour. Anisotropic filtering is applied to the Prime textures.
// NOVA: the Meshy "Azure Automaton", simplified in d324afa from 163,513 triangles to 73,579. Not the original
// mesh unchanged. Lit like model-viewer's neutral default, with no viewer-side recolor.
// Prime's still is the fallback. On a wide screen the 3D model replaces it. Viewer-side tuning (visor height,
// anisotropic filtering, lens and visor brightness) changes how that model draws; the still PNG is not recolored.
// Gold keeps the authored stripe colour.
const ROBOTS = {
  prime: {
    model: '/media/robots/prime/prime.gltf',
    restYaw: -32, sway: 14, period: 10, hoverYaw: -12, follow: 10,
    tone: NeutralToneMapping, exposure: 1.15, studio: 'prime', glow: true,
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
const MAX_DPR = 2;
const RIM_SCALE = 0.19; // spot (decay 1.2, about 4 m from the chest) as directional: 1 / 4^1.2
const POOL_SCALE = 0.17; // point (decay 1.6, about 3 m above): 1 / 3^1.6
const IDLE_FRAME_MS = 1000 / 30; // the slow idle sway needs no more than 30 renders a second
const VISOR_HEIGHT = 0.821; // HeadLightBand local Y is the visor height; 0.0274 H -> the hero's 0.0225 H

// Prime lighting, checked with tools/measure-prime-light.mjs against the hero still.
// lightScale multiplies the direct lights so they do not stack on top of the room environment.
// Visor and lens rest emissive are both 2.1× the authored strength.
// PrimeBody roughness is 0.4 so the helmet and chest keep a highlight. Metalness stays the
// glTF factor (1) and the metallicRoughness texture still places the metal. bodyEnv matches
// the room. stripeEnv / stripeRoughness apply only to the gold pauldron stripes.
const PRIME_LIGHT = {
  exposure: 1.15,
  env: 0.85,
  bodyEnv: 0.85,
  bodyRoughness: 0.4,
  stripeEnv: 1.8,
  stripeRoughness: 0.2,
  lens: 2.1,
  visor: 2.1,
  lightScale: 0.5,
};
// Hover brightens the lens and visor. 0.08 keeps the visor within about +10 RGB of the hero.
const GLOW_BOOST = 0.08;

// three's Cache.add and Cache.get do nothing until this is set, so a preload would be downloaded again by the loader.
Cache.enabled = true;

// Prime-only. Gold albedo stays the authored stripe colour so the gold area does not grow.
// Chrome comes from the room environment. Lens and visor emissive start from the authored strength.
function tunePrime(model, renderer, light, envMap) {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const tuned = {lens: [], visor: [], body: [], stripe: []};
  model.traverse((object) => {
    if (!object.isMesh) return;
    for (const material of [].concat(object.material)) {
      if (material.name === 'PrimeBody') {
        // scene.environment ignores envMapIntensity in this three version, so the PMREM map is
        // assigned here. Roughness 0.4 restores the helmet highlight. Metalness stays the glTF factor.
        material.envMap = envMap;
        material.envMapIntensity = light.bodyEnv;
        material.roughness = light.bodyRoughness;
        material.needsUpdate = true;
        tuned.body.push(material);
      } else if (material.name === 'PrimeShoulderPlate_Gold') {
        // Chrome streaks sit on the pauldron stripes. The navy plate material is not touched.
        material.envMap = envMap;
        material.envMapIntensity = light.stripeEnv;
        material.roughness = light.stripeRoughness;
        material.needsUpdate = true;
        tuned.stripe.push(material);
      } else if (material.name === 'PrimeChestLens') {
        const authored = material.emissiveIntensity ?? 0.3;
        material.emissiveIntensity = authored * light.lens;
        tuned.lens.push({material, authored});
      } else if (material.name === 'PrimeHeadBand') {
        const authored = material.emissiveIntensity ?? 0.3;
        material.emissiveIntensity = authored * light.visor;
        tuned.visor.push({material, authored});
      }
      for (const key of ['map', 'normalMap', 'metalnessMap', 'roughnessMap', 'aoMap', 'emissiveMap']) {
        const tex = material[key];
        if (!tex) continue;
        tex.magFilter = LinearFilter;
        tex.minFilter = LinearMipmapLinearFilter;
        tex.anisotropy = aniso;
        tex.needsUpdate = true;
      }
    }
  });
  return tuned;
}

function primeStudio(renderer, scene, light) {
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = light.env;
  room.dispose?.();
  pmrem.dispose();

  const lights = [];
  const add = (color, intensity, x, y, z) => {
    const lamp = new DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp);
    lights.push({light: lamp, base: intensity});
  };
  const hemi = new HemisphereLight(0xb7c4d8, 0x1a1814, 0.35);
  scene.add(hemi);
  lights.push({light: hemi, base: 0.35});
  add(0xfff2e0, 2.4, -3.2, 4.6, 3.6);
  add(0xb8c8e8, 0.7, 4.2, 2.4, 3.0);
  // Rims and the overhead pool as directional lights: same directions and colours as the accepted orbit page's
  // spot and point lights, without per-pixel cone and distance falloff (fewer, cheaper lights).
  add(0xe8d2a0, RIM_SCALE * 2.0, -1.6, 1.6 - 0.9, -3.6);
  add(0x8aa6c8, RIM_SCALE * 1.5, 2.0, 1.1 - 0.9, -3.4);
  add(0xf0e6d0, POOL_SCALE * 0.55, 0.2, 3.4 - 0.9, 0.4);
  for (const item of lights) item.light.intensity = item.base * light.lightScale;
  return lights;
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

// Download the glTF, its bin and its images with one AbortSignal. Cache.enabled is set above, so three's
// own loaders read these bytes instead of fetching them again. Nothing here replaces window.fetch.
async function preloadModel(url, signal) {
  const gltfURL = new URL(url, window.location.href);
  const directory = new URL('./', gltfURL);
  const response = await fetch(gltfURL.href, {signal, credentials: 'same-origin'});
  if (!response.ok) throw new Error(`${response.status} ${gltfURL.pathname}`);
  const bytes = await response.arrayBuffer();
  const json = JSON.parse(new TextDecoder().decode(bytes));
  const cached = [gltfURL.pathname];
  Cache.add(gltfURL.pathname, bytes);
  const files = [];
  for (const buffer of json.buffers || []) if (buffer.uri && !buffer.uri.startsWith('data:')) files.push(buffer.uri);
  for (const image of json.images || []) if (image.uri && !image.uri.startsWith('data:')) files.push(image.uri);
  await Promise.all(files.map(async (uri) => {
    const fileURL = new URL(uri, directory);
    const file = await fetch(fileURL.href, {signal, credentials: 'same-origin'});
    if (!file.ok) throw new Error(`${file.status} ${fileURL.pathname}`);
    if (/\.webp($|\?)/i.test(uri)) {
      const bitmap = await createImageBitmap(await file.blob(), {colorSpaceConversion: 'none'});
      Cache.add(fileURL.pathname, bitmap);
    } else {
      Cache.add(fileURL.pathname, await file.arrayBuffer());
    }
    cached.push(fileURL.pathname);
  }));
  return () => { for (const key of cached) Cache.remove(key); };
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
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = robot === 'prime' ? PRIME_LIGHT.exposure : cfg.exposure;
  // Cap at 2. The stage is small; a higher ratio costs fill rate for little gain on a phone.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));

  const scene = new Scene();
  let primeLights = null;
  if (cfg.studio === 'prime') primeLights = primeStudio(renderer, scene, PRIME_LIGHT);
  else neutralStudio(renderer, scene);
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 60);

  let model;
  let tuned = null;
  let releaseCache = () => {};
  try {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    releaseCache = await preloadModel(cfg.model, signal);
    model = (await new GLTFLoader().loadAsync(cfg.model)).scene;
    releaseCache();
    releaseCache = () => {};
    if (robot === 'prime') tuned = tunePrime(model, renderer, PRIME_LIGHT, scene.environment);
  } catch (error) {
    releaseCache();
    scene.environment?.dispose();
    renderer.dispose();
    if (error?.name !== 'AbortError') onFail?.(error);
    return () => {};
  }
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
  const footPoints = [];
  {
    const v = new Vector3();
    const top = size.y * FOOT_BAND;
    model.traverse((o) => {
      const pos = o.isMesh && o.geometry.attributes.position;
      if (!pos) return;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (v.y <= top) footPoints.push({x: v.x - center.x, y: v.y, z: v.z - center.z});
      }
    });
  }
  // The sole is not flat: a toe can be the furthest point and still sit above the floor. The camera
  // height is the one that puts the lowest of those points on the stage's bottom edge.
  const eyeAt = (yawRad) => {
    const s = Math.sin(yawRad);
    const c = Math.cos(yawRad);
    let best = Infinity;
    for (let i = 0; i < footPoints.length; i++) {
      const p = footPoints[i];
      const forward = p.x * s + p.z * c;
      const e = p.y + plant * (distance - forward);
      if (e < best) best = e;
    }
    return Number.isFinite(best) ? Math.max(0, best) : 0;
  };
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
  let plant = 1; // vHalf * edge, so the current foot reach stays on the bottom edge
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
    // Level camera. plant is reused every frame so the feet stay down as the sway changes which toe is forward.
    const edge = 1 - (2 * below) / h; // that edge, in view units below the centre line
    plant = vHalf * edge;
    eye = eyeAt(MathUtils.degToRad(yaw));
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
    eye = eyeAt(y);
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
  let snapFront = false;
  const onUp = (event) => {
    if (!dragging) return;
    dragging = false;
    lastInput = performance.now();
    // A touch has no pointerleave, so the hover flag would block sway after the finger lifts.
    if (!event || event.pointerType !== 'mouse') { hovered = false; px = 0; py = 0; }
    if (still) snapFront = true;
    wake();
  };
  const onKey = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    manualYaw = wrap((manualYaw ?? yaw) + (event.key === 'ArrowLeft' ? KEY_STEP : -KEY_STEP));
    lastInput = performance.now();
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

  let visible = true;
  let running = false;
  let frame = 0;
  let last = performance.now();
  let renders = 0;
  let disposed = false;
  canvas.robotRenders = () => renders;
  canvas.robotReset = () => {
    manualYaw = null;
    yaw = cfg.restYaw;
    pitch = 0;
    wake();
  };
  const swayStart = performance.now();
  let glowBoost = GLOW_BOOST;
  const setGlow = (level) => { for (const g of glow) g.m.emissiveIntensity = g.base * (1 + glowBoost * level); };
  // Measurement probes. Vite removes this block from the production bundle.
  if (import.meta.env.DEV) {
    const screenRect = (object) => {
      const box = new Box3().setFromObject(object);
      if (box.isEmpty()) return null;
      const width = renderer.getContext().drawingBufferWidth;
      const height = renderer.getContext().drawingBufferHeight;
      const corner = new Vector3();
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) {
            corner.set(x, y, z).project(camera);
            const sx = (corner.x * 0.5 + 0.5) * width;
            const sy = (-corner.y * 0.5 + 0.5) * height;
            if (sx < x0) x0 = sx;
            if (sy < y0) y0 = sy;
            if (sx > x1) x1 = sx;
            if (sy > y1) y1 = sy;
          }
        }
      }
      if (!Number.isFinite(x0)) return null;
      return {x0: Math.floor(x0), y0: Math.floor(y0), x1: Math.ceil(x1), y1: Math.ceil(y1)};
    };
    const unionRect = (objects) => {
      let rect = null;
      for (const object of objects) {
        const next = screenRect(object);
        if (!next) continue;
        if (!rect) rect = next;
        else {
          rect.x0 = Math.min(rect.x0, next.x0);
          rect.y0 = Math.min(rect.y0, next.y0);
          rect.x1 = Math.max(rect.x1, next.x1);
          rect.y1 = Math.max(rect.y1, next.y1);
        }
      }
      return rect;
    };
    canvas.robotCalibrate = (patch = {}) => {
      if (patch.exposure != null) renderer.toneMappingExposure = patch.exposure;
      if (patch.env != null) scene.environmentIntensity = patch.env;
      if (patch.lightScale != null && primeLights) {
        for (const item of primeLights) item.light.intensity = item.base * patch.lightScale;
      }
      if (patch.bodyEnv != null && tuned) {
        for (const material of tuned.body) {
          if (!material.envMap) material.envMap = scene.environment;
          material.envMapIntensity = patch.bodyEnv;
        }
      }
      if (patch.chromeEnv != null && tuned) {
        for (const material of tuned.body) {
          if (!material.envMap) material.envMap = scene.environment;
          material.envMapIntensity = patch.chromeEnv;
        }
      }
      if (patch.bodyRoughness != null && tuned) for (const material of tuned.body) material.roughness = patch.bodyRoughness;
      if (patch.stripeEnv != null && tuned) {
        for (const material of tuned.stripe) {
          if (!material.envMap) material.envMap = scene.environment;
          material.envMapIntensity = patch.stripeEnv;
        }
      }
      if (patch.stripeRoughness != null && tuned) for (const material of tuned.stripe) material.roughness = patch.stripeRoughness;
      if (patch.glowBoost != null) glowBoost = patch.glowBoost;
      const scaleEmissive = (list, factor) => {
        if (!tuned || factor == null) return;
        for (const item of list) {
          item.material.emissiveIntensity = item.authored * factor;
          const glowItem = glow.find((entry) => entry.m === item.material);
          if (glowItem) glowItem.base = item.material.emissiveIntensity;
        }
      };
      scaleEmissive(tuned?.lens, patch.lens);
      scaleEmissive(tuned?.visor, patch.visor);
      if (patch.pixelRatio != null) {
        renderer.setPixelRatio(patch.pixelRatio);
        fit();
      }
      if (patch.glow != null) setGlow(patch.glow);
      place();
      renderer.render(scene, camera);
    };
    canvas.robotRegions = () => {
      place();
      camera.updateMatrixWorld();
      const visor = [];
      const lens = [];
      model.traverse((object) => {
        if (!object.isMesh) return;
        if (object.name === 'HeadLightBand') visor.push(object);
        if ([].concat(object.material).some((material) => material?.name === 'PrimeChestLens')) lens.push(object);
      });
      const gl = renderer.getContext();
      return {visor: unionRect(visor), lens: unionRect(lens), width: gl.drawingBufferWidth, height: gl.drawingBufferHeight};
    };
    const readFrame = () => {
      const gl = renderer.getContext();
      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;
      const pixels = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const data = new Uint8ClampedArray(width * height * 4);
      const row = width * 4;
      for (let y = 0; y < height; y++) data.set(pixels.subarray((height - 1 - y) * row, (height - y) * row), y * row);
      return {width, height, data};
    };
    const renderMask = (match) => {
      const meshes = [];
      scene.traverse((object) => { if (object.isMesh) meshes.push(object); });
      const white = new MeshBasicMaterial({color: 0xffffff, toneMapped: false});
      const saved = meshes.map((object) => ({object, visible: object.visible, material: object.material}));
      for (const object of meshes) {
        const names = [].concat(object.material).map((material) => material?.name);
        const hit = match(object, names);
        object.visible = hit;
        if (hit) object.material = white;
      }
      renderer.render(scene, camera);
      const frame = readFrame();
      for (const item of saved) {
        item.object.visible = item.visible;
        item.object.material = item.material;
      }
      white.dispose();
      const bits = new Uint8Array(frame.width * frame.height);
      let n = 0;
      for (let i = 0; i < bits.length; i++) {
        if (frame.data[i * 4 + 3] > 16 && frame.data[i * 4] > 16) { bits[i] = 1; n++; }
      }
      return {bits, n, width: frame.width, height: frame.height};
    };
    canvas.robotPixels = () => {
      place();
      const visor = renderMask((object, names) => object.name === 'HeadLightBand' || names.includes('PrimeHeadBand'));
      const lens = renderMask((object, names) => names.includes('PrimeChestLens'));
      renderer.render(scene, camera);
      const frame = readFrame();
      frame.visorMask = visor.bits;
      frame.lensMask = lens.bits;
      frame.visorN = visor.n;
      frame.lensN = lens.n;
      return frame;
    };
  }
  const loop = (now) => {
    frame = 0;
    if (!visible || document.hidden) { running = false; return; }
    const active = dragging || (!still && (hovered || manualYaw !== null || engaged > 0.02));
    // Idle sway: at most 30 renders a second. Interaction runs at the display rate.
    if (!still && !active && now - last < IDLE_FRAME_MS - 2) { frame = requestAnimationFrame(loop); return; }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (still) {
      // Pointer release snaps to the front on this frame. Arrow keys keep manualYaw.
      if (snapFront && !dragging) {
        snapFront = false;
        manualYaw = null;
        yaw = cfg.restYaw;
      } else if (manualYaw !== null) yaw = manualYaw;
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
    canvas.removeEventListener('webglcontextlost', onContextLost);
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
    renderer.dispose();
    canvas.remove();
  };
  // The browser can drop the WebGL context (GPU reset, too many contexts). Tear the viewer down and let the page
  // show the still again.
  function onContextLost(event) {
    event.preventDefault();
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
