// Search shortcuts. These open in the browser / Google app; nothing is scraped.
// Shop buttons use a Google "site:" search so they keep working when a shop changes its own search page.
export const SHOPS = [
  { name: 'Whiskybase', domain: 'whiskybase.com' },
  { name: 'Drankdozijn', domain: 'drankdozijn.nl' },
  { name: 'Gall & Gall', domain: 'gall.nl' },
  { name: 'Whiskysite', domain: 'whiskysite.nl' },
  { name: 'Passie voor Whisky', domain: 'passievoorwhisky.nl' }
];

const g = (q, extra = '') => `https://www.google.com/search?q=${encodeURIComponent(q)}${extra}`;

export const googleImages = (q) => g(q, '&udm=2');
export const googleShopping = (q) => g(q, '&udm=28&gl=nl&hl=nl');
export const shopSearch = (shop, q) => g(`site:${shop.domain} ${q}`);

export function searchQuery(d) {
  return [d.distillery, d.name, d.age && `${d.age}`, d.vintage, d.bottler].filter(Boolean).join(' ').trim() || d.barcode || '';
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
