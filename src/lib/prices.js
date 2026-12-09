// Calls the small price service: php/prices.php on any PHP web host, or the Cloudflare Worker in /worker.
// Phones can't read shop websites directly (browsers block cross-site requests), so the service does it.
// The address comes from the build (VITE_PRICE_API) or from the Backup screen (saved on this phone).

export const getPriceApi = () => localStorage.getItem('priceApi') || import.meta.env.VITE_PRICE_API || '';
export const setPriceApi = (url) => (url ? localStorage.setItem('priceApi', url.trim().replace(/\/+$/, '')) : localStorage.removeItem('priceApi'));

export async function checkPrices(query) {
  const base = getPriceApi();
  if (!base) throw new Error('No price service set up yet (see Backup → Price check).');
  if (location.protocol === 'https:' && base.startsWith('http:')) throw new Error('The price service address must start with https://');
  // ".../prices.php" (PHP host) gets ?q= directly; a worker address gets /prices?q=
  const endpoint = /\.php$/i.test(base) ? base : `${base}/prices`;
  const res = await fetch(`${endpoint}?q=${encodeURIComponent(query)}`, { signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`Price service answered ${res.status}`);
  return res.json();
}

export const euro = (n) => (n == null ? '' : `€ ${Number(n).toFixed(2).replace('.', ',')}`);
