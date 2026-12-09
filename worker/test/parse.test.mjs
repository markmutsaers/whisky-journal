// Parser tests against saved shop pages. Run: node --test worker/test
// Pass LIVE=1 to also query the real shops.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { SHOPS, relevance, searchAll } from '../src/shops.js';

const fixture = (n) => new URL(`./fixtures/${n}`, import.meta.url);

test('drankgigant parser', { skip: !existsSync(fixture('drankgigant.html')) }, () => {
  const r = SHOPS.drankgigant.parse(readFileSync(fixture('drankgigant.html'), 'utf8'));
  assert.ok(r.length >= 5);
  const l16 = r.find((x) => /16/.test(x.name));
  assert.ok(l16 && l16.price > 20 && l16.url.endsWith('.html'), JSON.stringify(l16));
});

test('topslijter parser', { skip: !existsSync(fixture('topslijter.html')) }, () => {
  const r = SHOPS.topslijter.parse(readFileSync(fixture('topslijter.html'), 'utf8'));
  assert.ok(r.length >= 1);
  assert.equal(r[0].name, 'Lagavulin 16 Years Old');
  assert.ok(r[0].price > 20);
  assert.equal(r[0].volume, '70 CL');
});

test('topslijter parser: sale price', { skip: !existsSync(fixture('topslijter-sale.html')) }, () => {
  const r = SHOPS.topslijter.parse(readFileSync(fixture('topslijter-sale.html'), 'utf8'));
  const t10 = r.find((x) => x.name === 'Talisker Whisky 10 Years Old');
  assert.ok(t10, JSON.stringify(r.map((x) => x.name)));
  assert.equal(t10.price, 38.99);
  assert.equal(t10.oldPrice, 46.99);
});

test('relevance', () => {
  assert.equal(relevance('Lagavulin 16', 'Lagavulin 16 Years Old'), 1);
  assert.ok(relevance('Lagavulin 16', 'Lagavulin 8 Years') < 0.5);
  assert.ok(relevance('Lagavulin 16', 'Lagavulin Distillers Edition') < 0.5);
  assert.ok(relevance('Ardbeg Uigeadail', 'Ardbeg Uigeadail 70cl') === 1);
  assert.ok(relevance('Ardbeg Uigeadail', 'Ardbeg 10 Years') < 0.6);
});

test('live search', { skip: !process.env.LIVE }, async () => {
  const data = await searchAll('Lagavulin 16');
  console.log(JSON.stringify(data, null, 2));
  for (const s of data.shops) assert.ok(s.results.length > 0, `${s.shop}: ${s.error || 'no results'}`);
});
