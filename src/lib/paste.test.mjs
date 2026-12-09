// node --test src/lib/paste.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePasted } from './paste.js';

const cases = [
  ['Ardbeg Uigeadail Islay Single Malt Scotch Whisky 54,2% 70cl - Drankgigant', { distillery: 'Ardbeg', name: 'Uigeadail', abv: '54.2' }],
  ['Lagavulin 16 Years Old', { distillery: 'Lagavulin', age: '16', name: '16 Year Old' }],
  ['The Macallan 12 Year Old Sherry Oak 70cl', { distillery: 'The Macallan', age: '12', name: '12 Year Old Sherry Oak' }],
  ['Macallan Double Cask 12 years', { distillery: 'The Macallan', age: '12', name: 'Double Cask' }],
  ['Bulleit Rye Whiskey 45%', { distillery: 'Bulleit Rye', abv: '45' }],
  ['GlenDronach 15 Year Old Revival | Whiskybase - Ratings and reviews for whisky', { distillery: 'GlenDronach', age: '15', name: '15 Year Old Revival' }],
  ['Caol Ila 2010 Signatory Vintage distilled 2010 46%', { distillery: 'Caol Ila', vintage: '2010', abv: '46' }],
  ['Some Unknown Craft Spirit 5 yo', { age: '5', name: 'Some Unknown Craft Spirit' }]
];

for (const [input, expected] of cases) {
  test(input, () => {
    const got = parsePasted(input);
    for (const [k, v] of Object.entries(expected)) assert.equal(got[k], v, `${k} in ${JSON.stringify(got)}`);
  });
}

test('empty input', () => assert.deepEqual(parsePasted(''), {}));
