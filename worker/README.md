# Price service (Cloudflare Worker)

The app runs on the phone, and browsers don't let a web page read other shops' websites.
This tiny service does it instead: `GET /prices?q=Lagavulin 16` returns JSON with matching bottles and prices.

| Shop | How |
|---|---|
| **Drankgigant** | checked automatically |
| **Topslijter** (uwtopslijter.nl) | checked automatically (small online range, often no results) |
| **Gall & Gall** | link only: the site blocks automated requests (Akamai bot protection) |
| **Drankdozijn** | link only: the site blocks automated requests (Cloudflare check) |

Both checked shops allow this in their `robots.txt`. Results are cached for 6 hours, so each bottle is
looked up at most a few times a day. Please keep it low-volume and personal, and don't try to work around
the blocks of Gall & Gall and Drankdozijn. Shops change their websites; when a shop returns no results
for everything, its parser in `src/shops.js` needs an update (`npm test` checks the parsers against saved pages).

## Deploy (free, ~5 minutes)

Cloudflare's free plan allows 100,000 requests per day, far more than you'll need.

1. Create a free account at <https://dash.cloudflare.com/sign-up>.
2. On your computer, in this folder:
   ```bash
   npx wrangler login
   npx wrangler deploy
   ```
   It prints the address, like `https://whisky-prices.<your-name>.workers.dev`.
3. Tell the app where it is, either:
   - **for everyone using your site:** GitHub repo → Settings → Secrets and variables → Actions → *Variables* →
     add `PRICE_API` = that address. The next deploy builds it in. Or
   - **on one phone:** in the app, Backup → Price check → paste the address → Save (it tests it right away).

`ALLOWED_ORIGINS` in `wrangler.toml` lists the websites allowed to use the service
(your GitHub Pages address and local development). Add your own domain if you host the app elsewhere.

### Automatic deploys (optional)

`.github/workflows/worker.yml` redeploys the worker when `worker/` changes. It only runs when the repo has
a secret `CLOUDFLARE_API_TOKEN` (Cloudflare dashboard → My Profile → API Tokens → template *Edit Cloudflare Workers*)
and a variable `CLOUDFLARE_ACCOUNT_ID`.

## Try it locally

```bash
npx wrangler dev          # http://localhost:8787/prices?q=talisker+10
npm test                  # from the repo root: parser + worker tests
```
