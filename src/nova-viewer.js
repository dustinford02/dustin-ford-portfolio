const DECODER = '/vendor/meshopt_decoder.js';
const MODEL = '/media/robots/nova-meshy-web.glb';
const POSTER = '/media/robots/nova-poster-front.webp';
const FOV = 14;
const ALT = 'NOVA from the front, a blue-gray metal humanoid with a dark visor and silver joints.';

export async function mountNovaViewer(host) {
  const view = self;
  view.ModelViewerElement = view.ModelViewerElement || {};
  view.ModelViewerElement.meshoptDecoderLocation = DECODER;
  await import('@google/model-viewer/dist/model-viewer.min.js');
  if (host.querySelector('model-viewer')) return;
  const viewer = document.createElement('model-viewer');
  viewer.alt = ALT;
  viewer.poster = POSTER;
  viewer.src = MODEL;
  viewer.setAttribute('camera-controls', '');
  viewer.setAttribute('auto-rotate', '');
  viewer.setAttribute('auto-rotate-delay', '0');
  viewer.setAttribute('rotation-per-second', '18deg');
  viewer.setAttribute('field-of-view', `${FOV}deg`);
  viewer.setAttribute('min-field-of-view', `${FOV}deg`);
  viewer.setAttribute('max-field-of-view', `${FOV}deg`);
  viewer.setAttribute('disable-zoom', '');
  viewer.setAttribute('interaction-prompt', 'none');
  viewer.setAttribute('disable-pan', '');
  viewer.setAttribute('touch-action', 'pan-y');
  viewer.setAttribute('interpolation-decay', '200');
  viewer.setAttribute('shadow-intensity', '0.8');
  viewer.setAttribute('ar', '');
  viewer.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
  // Frame NOVA like the poster and Prime: body exactly --fig-h tall, soles on the frame bottom,
  // camera level with a fixed distance so turning the model never crops the head.
  const frame = () => {
    const center = viewer.getBoundingBoxCenter?.();
    const size = viewer.getDimensions?.();
    const box = host.clientHeight;
    const figure = parseFloat(getComputedStyle(host).getPropertyValue('--fig-h'));
    if (!center || !size || !box || !figure) return;
    const half = Math.tan((FOV * Math.PI) / 360);
    const radius = (size.y * box) / (figure * 2 * half);
    const feet = center.y - size.y / 2;
    const orbit = `${radius.toFixed(4)}m`;
    viewer.setAttribute('min-camera-orbit', `auto 90deg ${orbit}`);
    viewer.setAttribute('max-camera-orbit', `auto 90deg ${orbit}`);
    const theta = viewer.getCameraOrbit?.()?.theta ?? 0;
    viewer.cameraOrbit = `${theta}rad 90deg ${orbit}`;
    viewer.cameraTarget = `${center.x}m ${(feet + radius * half).toFixed(4)}m ${center.z}m`;
    viewer.jumpCameraToGoal?.();
  };
  viewer.addEventListener('load', () => {
    host.classList.add('is-loaded');
    frame();
  });
  new ResizeObserver(() => { if (viewer.loaded) frame(); }).observe(host);
  host.appendChild(viewer);
}
