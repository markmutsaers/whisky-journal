// Search shortcuts. These open in the browser / Google app; nothing is scraped.
// Shop buttons use a Google "site:" search so they keep working when a shop changes its own search page.
// `url` = the shop's own search page; otherwise a Google site: search.
export const SHOPS = [
  { name: 'Gall & Gall', url: (q) => `https://www.gall.nl/zoeken/?q=${encodeURIComponent(q)}` },
  { name: 'Drankdozijn', url: (q) => `https://www.drankdozijn.nl/zoeken?zoekterm=${encodeURIComponent(q)}` },
  { name: 'Drankgigant', url: (q) => `https://www.drankgigant.nl/catalogsearch/result/?q=${encodeURIComponent(q)}` },
  { name: 'Topslijter', url: (q) => `https://www.uwtopslijter.nl/assortiment?q=${encodeURIComponent(q)}` },
  { name: 'Whiskybase', domain: 'whiskybase.com' },
  { name: 'Whiskysite', domain: 'whiskysite.nl' },
  { name: 'Passie voor Whisky', domain: 'passievoorwhisky.nl' }
];

const g = (q, extra = '') => `https://www.google.com/search?q=${encodeURIComponent(q)}${extra}`;

export const googleImages = (q) => g(q, '&udm=2');
export const googleShopping = (q) => g(q, '&udm=28&gl=nl&hl=nl');
export const shopSearch = (shop, q) => (shop.url ? shop.url(q) : g(`site:${shop.domain} ${q}`));

export function searchQuery(d) {
  const name = d.name || '';
  const age = d.age && !new RegExp(`\\b${String(d.age).replace(/\D/g, '')}\\b`).test(name) ? String(d.age) : '';
  const vintage = d.vintage && !name.includes(d.vintage) ? d.vintage : '';
  // Official bottlings are the default in shops; independent bottlers help find the right bottle.
  const bottler = d.bottler && !/official|^ob$/i.test(d.bottler) ? d.bottler : '';
  const distillery = (d.distillery || '').replace(/^the\s+/i, '');
  // "Year Old" helps nobody at a shop search: "Lagavulin 16 Year Old" -> "Lagavulin 16".
  const tidyName = name.replace(/\b(years?|yo)\s*old\b/gi, '').replace(/\s+/g, ' ').trim();
  return [distillery, tidyName, age, vintage, bottler].filter(Boolean).join(' ').trim() || d.barcode || '';
}

/**
 * Hands the photo to the phone's share sheet. Pick "Google" (or "Search with Google Lens") there.
 * Returns false when the browser cannot share files (most desktop browsers).
 */
export async function shareToLens(blob, title) {
  const file = new File([blob], 'whisky.jpg', { type: 'image/jpeg' });
  if (!navigator.canShare?.({ files: [file] })) return false;
  try {
    await navigator.share({ files: [file], title });
  } catch (e) {
    if (e.name !== 'AbortError') throw e;
  }
  return true;
}

// Open Food Facts: free, open product database. Coverage of whisky is patchy but it costs nothing to try.
export async function lookupBarcode(code) {
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,quantity,alcohol_value,nutriments`, {
      signal: AbortSignal.timeout(6000) // festival halls have bad signal: don't wait forever
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.status !== 1 || !data.product) return null;
    const p = data.product;
    const abv = p.nutriments?.alcohol_100g ?? p.nutriments?.alcohol ?? p.alcohol_value;
    return { name: p.product_name || '', brand: p.brands?.split(',')[0]?.trim() || '', abv: abv ? String(abv) : '' };
  } catch {
    return null; // offline or blocked: just skip
  }
}
