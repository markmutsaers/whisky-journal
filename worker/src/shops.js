// Price lookups at Dutch shops. Plain string parsing (no DOM), so it runs in Cloudflare Workers and Node.
//
// Only shops whose search pages are open to automated requests are fetched (robots.txt allows it).
// Gall & Gall and Drankdozijn use bot protection (Akamai / Cloudflare challenge); for those the app only
// shows a direct search link. Please keep it that way: don't try to get around their protection.

const UA = 'WhiskyJournalPriceCheck/1.0 (personal price lookup; low volume)';

const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();

const num = (s) => (s == null ? null : Number(String(s).replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')) || null);

export const SHOPS = {
  drankgigant: {
    name: 'Drankgigant',
    searchUrl: (q) => `https://www.drankgigant.nl/catalogsearch/result/?q=${encodeURIComponent(q)}`,
    parse(html) {
      // Magento (Hyvä): every product is a <form id="productForm…"> with priceBox spans.
      return html
        .split(/<form\s+method="post"\s+id="productForm/)
        .slice(1)
        .map((card) => {
          const url = card.match(/href="(https:\/\/www\.drankgigant\.nl\/[^"]+?\.html)"/)?.[1];
          const name = card.match(/class="product-item-link[^"]*"[^>]*>([\s\S]*?)<\/a>/)?.[1];
          const price = card.match(/data-price-amount="([\d.]+)"\s+data-price-type="finalPrice"/)?.[1];
          const oldPrice = card.match(/data-price-amount="([\d.]+)"\s+data-price-type="oldPrice"/)?.[1];
          const volume = card.match(/inhoud-label[^>]*>\s*([^<]+?)\s*</)?.[1];
          return url && name && price ? { name: decode(name), url, price: +price, oldPrice: oldPrice ? +oldPrice : null, volume: volume ? decode(volume) : '' } : null;
        })
        .filter(Boolean);
    }
  },
  topslijter: {
    name: 'Topslijter',
    searchUrl: (q) => `https://www.uwtopslijter.nl/assortiment?q=${encodeURIComponent(q)}`,
    parse(html) {
      return html
        .split(/<li class='productListItem/)
        .slice(1)
        .map((card) => {
          const path = card.match(/href='(\/assortiment\/[^']+)'/)?.[1];
          const name = card.match(/alt='([^']+)'/)?.[1];
          // Normal: "€ 89,99". On sale: <span class='regular'>€ 46,99</span> <span class='action'>€ 38,99</span>.
          const priceField = card.match(/PropertyValue--price'>([\s\S]*?)<\/dd>/)?.[1] ?? '';
          const amounts = priceField.replace(/<[^>]+>/g, ' ').match(/\d[\d.]*,\d{2}/g) ?? [];
          const onSale = /class='action'/.test(priceField) && amounts.length > 1;
          const price = onSale ? amounts[amounts.length - 1] : amounts[0];
          const volume = card.match(/PropertyValue--volume'>([^<]+)</)?.[1];
          return path && name && price
            ? { name: decode(name), url: `https://www.uwtopslijter.nl${path}`, price: num(price), oldPrice: onSale ? num(amounts[0]) : null, volume: volume ? decode(volume) : '' }
            : null;
        })
        .filter(Boolean);
    }
  }
};

// Shops that block automated requests: link only.
export const LINK_ONLY = {
  gall: { name: 'Gall & Gall', searchUrl: (q) => `https://www.gall.nl/zoeken/?q=${encodeURIComponent(q)}` },
  drankdozijn: { name: 'Drankdozijn', searchUrl: (q) => `https://www.drankdozijn.nl/zoeken?zoekterm=${encodeURIComponent(q)}` }
};

const words = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-z0-9]+/g) ?? [];
const STOP = new Set(['the', 'year', 'years', 'yo', 'old', 'jaar', 'single', 'malt', 'scotch', 'whisky', 'whiskey', 'cl', 'ml']);

/** 0..1: how many of the query words appear in the product name (numbers must match exactly). */
export function relevance(query, name) {
  const q = words(query).filter((w) => !STOP.has(w));
  if (!q.length) return 0;
  const n = new Set(words(name));
  let hit = 0;
  for (const w of q) if (n.has(w)) hit++;
  // Numbers (age, vintage) must match: "Lagavulin 16" is not "Lagavulin 8" or "Lagavulin Distillers Edition".
  const qNums = q.filter((w) => /^\d+$/.test(w));
  const ageClash = qNums.length && !qNums.some((x) => n.has(x));
  return ageClash ? (hit / q.length) * 0.3 : hit / q.length;
}

const isFullBottle = (r) => (/(^|\D)(70\s*cl|0[.,]7\s*l|700\s*ml)/i.test(r.volume) || (!r.volume && !/\bklein|mini/i.test(r.name)) ? 1 : 0);

export async function searchShop(id, query, fetchImpl = fetch) {
  const shop = SHOPS[id];
  const url = shop.searchUrl(query);
  try {
    const res = await fetchImpl(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'nl-NL,nl;q=0.9' }, redirect: 'follow' });
    if (!res.ok) return { shop: shop.name, searchUrl: url, error: `HTTP ${res.status}`, results: [] };
    const results = shop
      .parse(await res.text())
      .map((r) => ({ ...r, relevance: Math.round(relevance(query, r.name) * 100) / 100 }))
      .filter((r) => r.relevance >= 0.5)
      // Full bottles (70 cl) before miniatures and magnums, then best match, then cheapest.
      .sort((a, b) => isFullBottle(b) - isFullBottle(a) || b.relevance - a.relevance || a.price - b.price)
      .slice(0, 5);
    return { shop: shop.name, searchUrl: url, results };
  } catch (e) {
    return { shop: shop.name, searchUrl: url, error: String(e.message || e), results: [] };
  }
}

export async function searchAll(query, fetchImpl = fetch) {
  const shops = await Promise.all(Object.keys(SHOPS).map((id) => searchShop(id, query, fetchImpl)));
  const links = Object.values(LINK_ONLY).map((s) => ({ shop: s.name, searchUrl: s.searchUrl(query) }));
  return { query, checkedAt: new Date().toISOString(), shops, links };
}
