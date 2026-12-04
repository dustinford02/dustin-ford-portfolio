const DECODER = '/vendor/meshopt_decoder.js';
const MODEL = '/media/robots/nova-meshy-web.glb';
const POSTER = '/media/robots/nova-poster-front.webp';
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
  viewer.setAttribute('min-camera-orbit', 'auto 0deg 75%');
  viewer.setAttribute('max-camera-orbit', 'auto 80deg 125%');
  viewer.setAttribute('interaction-prompt', 'none');
  viewer.setAttribute('disable-pan', '');
  viewer.setAttribute('touch-action', 'pan-y');
  viewer.setAttribute('interpolation-decay', '200');
  viewer.setAttribute('shadow-intensity', '0.8');
  viewer.setAttribute('ar', '');
  viewer.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
  viewer.addEventListener('load', () => {
    host.classList.add('is-loaded');
    const center = viewer.getBoundingBoxCenter?.();
    const size = viewer.getDimensions?.();
    if (center && size) viewer.cameraTarget = `auto ${center.y + size.y * 0.12}m auto`;
    viewer.jumpCameraToGoal?.();
  });
  host.appendChild(viewer);
}
