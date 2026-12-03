export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/.well-known/security.txt') {
      const asset = new URL('/security.txt', url);
      return env.ASSETS.fetch(new Request(asset, request));
    }
    return env.ASSETS.fetch(request);
  },
};
