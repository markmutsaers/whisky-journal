// Calls the small price service in /worker (a Cloudflare Worker). Phones can't read shop websites
// directly (browsers block cross-site requests), so the worker fetches and parses them.
// The address comes from the build (VITE_PRICE_API) or from the Backup screen (saved on this phone).

export const getPriceApi = () => localStorage.getItem('priceApi') || import.meta.env.VITE_PRICE_API || '';
export const setPriceApi = (url) => (url ? localStorage.setItem('priceApi', url.trim().replace(/\/+$/, '')) : localStorage.removeItem('priceApi'));

export async function checkPrices(query) {
  const base = getPriceApi();
  if (!base) throw new Error('No price service set up yet (see Backup → Price check).');
  const res = await fetch(`${base}/prices?q=${encodeURIComponent(query)}`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Price service answered ${res.status}`);
  return res.json();
}

export const euro = (n) => (n == null ? '' : `€ ${Number(n).toFixed(2).replace('.', ',')}`);
