// Serves the shop at memes.moneyfromthefuture.com straight from this public repo.
// Push to the branch in SOURCE and the live site follows within about five minutes.
// Only the site's own folders are served; bot/, checkout/, inbox/ etc. are not.

const TYPES = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
};
const TTL = 300;

// URL path → repo file, or null if it is not part of the site.
export function siteFile(pathname) {
  const path = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (path.includes('..') || !/^(index\.html|(css|js|data|memes)\/[\w./-]+)$/.test(path)) return null;
  return TYPES[path.split('.').pop().toLowerCase()] ? path : null;
}

const plain = (text, status, headers = {}) =>
  new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...headers } });

export default {
  async fetch(request, env) {
    if (!['GET', 'HEAD'].includes(request.method)) return plain('Method not allowed', 405, { Allow: 'GET, HEAD' });
    const path = siteFile(new URL(request.url).pathname);
    if (!path) return plain('Not found', 404);

    const src = await fetch(`${env.SOURCE}/${path}`, {
      cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': TTL, '400-599': 0 } },
    });
    if (src.status === 404) return plain('Not found', 404);
    if (!src.ok) return plain('The shop is briefly unavailable. Try again in a minute.', 502, { 'Cache-Control': 'no-store' });

    return new Response(request.method === 'HEAD' ? null : src.body, {
      headers: {
        'Content-Type': TYPES[path.split('.').pop().toLowerCase()],
        'Cache-Control': `public, max-age=${TTL}`,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  },
};
