// Tests the Worker's request handling with stubbed shops and cache (no network).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.caches = { default: { match: async (r) => store.get(r.url)?.clone(), put: async (r, res) => store.set(r.url, res) } };
const realFetch = globalThis.fetch;
globalThis.fetch = async () => new Response('<html>no products</html>');
const { default: worker } = await import('../src/index.js');
const env = { ALLOWED_ORIGINS: 'https://markmutsaers.github.io' };
const ctx = { waitUntil: (p) => p };
const call = (path, origin) => worker.fetch(new Request(`https://w.example${path}`, { headers: origin ? { Origin: origin } : {} }), env, ctx);

test('prices: json, cors for allowed origin, cached second time', async () => {
  const r1 = await call('/prices?q=Lagavulin%2016', 'https://markmutsaers.github.io');
  assert.equal(r1.status, 200);
  assert.equal(r1.headers.get('Access-Control-Allow-Origin'), 'https://markmutsaers.github.io');
  const body = await r1.json();
  assert.equal(body.shops.length, 2);
  assert.equal(body.links.length, 2);
  await new Promise((r) => setTimeout(r, 10));
  const r2 = await call('/prices?q=lagavulin%2016', 'https://markmutsaers.github.io');
  assert.equal(r2.headers.get('X-Cache'), 'HIT');
});

test('other origins get no CORS header', async () => {
  const r = await call('/prices?q=Talisker', 'https://evil.example');
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
});

test('bad requests', async () => {
  assert.equal((await call('/prices?q=a')).status, 400);
  assert.equal((await call('/other')).status, 404);
});

test.after(() => (globalThis.fetch = realFetch));
