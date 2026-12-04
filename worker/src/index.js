// Cloudflare Worker: GET /prices?q=lagavulin+16  ->  JSON with prices from Dutch shops.
// Results are cached for 6 hours so repeated lookups don't hit the shops again.
import { searchAll } from './shops.js';

const CACHE_SECONDS = 6 * 60 * 60;

function cors(request, env) {
  // ALLOWED_ORIGINS: comma-separated, e.g. "https://markmutsaers.github.io,http://localhost:5173"
  const origin = request.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = allowed.length === 0 || allowed.includes(origin);
  return ok && origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
}

const json = (data, status, headers) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const headers = cors(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { headers: { ...headers, 'Access-Control-Allow-Methods': 'GET' } });
    if (url.pathname !== '/prices') return json({ error: 'Use /prices?q=…' }, 404, headers);

    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    if (q.length < 3) return json({ error: 'Query too short' }, 400, headers);

    const cacheKey = new Request(`https://cache.local/prices?q=${encodeURIComponent(q.toLowerCase())}`);
    const cache = caches.default;
    const hit = await cache.match(cacheKey);
    if (hit) return json(await hit.json(), 200, { ...headers, 'X-Cache': 'HIT' });

    const data = await searchAll(q);
    ctx.waitUntil(cache.put(cacheKey, json(data, 200, { 'Cache-Control': `max-age=${CACHE_SECONDS}` })));
    return json(data, 200, { ...headers, 'X-Cache': 'MISS' });
  }
};
