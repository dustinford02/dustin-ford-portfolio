export default {
  async fetch(request, env) {
    // Each portfolio route is prerendered. Preserve the asset layer's 404 status.
    return env.ASSETS.fetch(request);
  },
};
