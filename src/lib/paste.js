// Turns pasted text (e.g. copied from Google Lens, a shop page or Whiskybase) into dram fields.
// Free and offline: uses the brand catalogue, no AI.
//   "Ardbeg Uigeadail Islay Single Malt Scotch Whisky 54,2% 70cl - Drankgigant"
//   -> { distillery: 'Ardbeg', name: 'Uigeadail', abv: '54.2' }  (+ age/cask/type/region from the catalogue)
import { BRANDS, findExpression } from './brands.js';

const norm = (s) =>
  ` ${s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9%.,]+/g, ' ')
    .trim()} `;

// Longest names first, so "Bulleit Rye" wins over "Bulleit" and "Port Charlotte" over "Charlotte".
const BRAND_KEYS = BRANDS.flatMap((b) => {
  const k = norm(b.name).trim();
  const keys = [k];
  if (k.startsWith('the ')) keys.push(k.slice(4));
  return keys.map((key) => ({ key, brand: b }));
}).sort((a, b) => b.key.length - a.key.length);

const NOISE = [
  /\b(single|blended|pure)\s+(malt|grain)\b/gi,
  /\b(scotch|irish|japanese|american|kentucky|straight|bourbon|islay|speyside|highland|lowland|campbeltown)\b/gi,
  /\b(whisky|whiskey|malt|scotch)\b/gi,
  /\b(kopen|bestellen|online|prijs|aanbieding|giftbox|gift box|in geschenkverpakking|met (2 )?glazen)\b/gi,
  /\s[-|–—]\s.*$/ // " - Drankgigant", " | Whiskybase" and everything after
];

export function parsePasted(text) {
  if (!text) return {};
  let t = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 3).join(' ').slice(0, 300);
  const out = {};
  // Normalised original text, for matching expression names that include the age ("12 Year Old Sherry Oak").
  const full = norm(t).replace(/ years? old /g, ' year old ');

  const abv = t.match(/(\d{2}(?:[.,]\d{1,2})?)\s*%\s*(?:vol|abv|alc)?/i);
  if (abv) { out.abv = abv[1].replace(',', '.'); t = t.replace(abv[0], ' '); }

  const age = t.match(/\b(\d{1,2})\s*-?\s*(?:years?(?:\s*-?\s*old)?|yrs?|y\.?o\.?|jaar|jahre|ans)\b/i);
  if (age) { out.age = age[1]; t = t.replace(age[0], ' '); }

  const vintage = t.match(/\b(?:vintage|distilled|dist\.?)\s*(19\d\d|20\d\d)\b/i);
  if (vintage) { out.vintage = vintage[1]; t = t.replace(vintage[0], ' '); }

  t = t.replace(/\b\d+(?:[.,]\d+)?\s*(?:cl|ml|ltr|liter|litre|l)\b/gi, ' '); // volume

  const n = norm(t);
  const hit = BRAND_KEYS.find(({ key }) => n.includes(` ${key} `));
  let rest = t;
  if (hit) {
    out.distillery = hit.brand.name;
    // remove the brand name (case-insensitive, also "The ...")
    const words = hit.key.split(' ').map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    rest = rest.replace(new RegExp(`\\b(?:the\\s+)?${words.join('[^a-z0-9]+')}\\b`, 'i'), ' ');
  }
  for (const re of NOISE) rest = rest.replace(re, ' ');
  rest = rest.replace(/[()[\],;:]+/g, ' ').replace(/\s+/g, ' ').trim();

  if (hit) {
    // A known expression in the rest of the text? ("... Uigeadail ...")
    const exp = hit.brand.expressions
      .filter((e) => !/^\d+ year old$/i.test(e.name))
      .sort((a, b) => b.name.length - a.name.length)
      .find((e) => full.includes(norm(e.name)));
    if (exp) out.name = exp.name;
    else if (out.age && !rest) out.name = findExpression(hit.brand, `${out.age} Year Old`)?.name ?? '';
    else if (rest) out.name = rest.slice(0, 60);
  } else if (rest) {
    // Unknown brand: first word(s) as distillery is a guess; keep it all as the name instead.
    out.name = rest.slice(0, 80);
  }
  for (const k of Object.keys(out)) if (!out[k]) delete out[k];
  return out;
}
