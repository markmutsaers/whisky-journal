# Price service for ordinary web hosting (PHP)

`prices.php` is a single file that does the price check for the app. Upload it to any web host that runs PHP
(most Dutch hosting packages do: TransIP, Antagonist, Strato, Hostnet, Vimexx, …). No Cloudflare, database or setup needed.

## Install (2 minutes)

1. Upload `prices.php` to your site, for example in a folder `whisky`:
   `https://your-site.nl/whisky/prices.php`
2. Open `https://your-site.nl/whisky/prices.php?q=talisker+10` in a browser. You should see JSON with prices.
3. In the app: **Backup → Price check** → paste `https://your-site.nl/whisky/prices.php` → **Save**. It tests it right away.
   Or, for everyone using the GitHub Pages site: add a repository variable `PRICE_API` with that address
   (Settings → Secrets and variables → Actions → Variables); the next deploy builds it in.

**It must be https://**: the app runs on https, and browsers block calls from an https page to an http address.
Most hosts include a free Let's Encrypt certificate.

## Settings

At the top of `prices.php`:

- `ALLOWED_ORIGINS`: the websites allowed to call it (your GitHub Pages address and local development).
  Add your own domain if you host the app yourself.
- `CACHE_SECONDS`: how long results are kept (6 hours). Cached results are stored in `cache-prices/` next to the file;
  the script creates it and an `.htaccess` that blocks direct access (Apache). If your host can't write there, it simply
  works without a cache.

Needs PHP 7.4 or newer with `curl` (or `allow_url_fopen`), which is standard.

## What it checks

| Shop | How |
|---|---|
| Drankgigant | checked automatically, including sale prices |
| Topslijter (uwtopslijter.nl) | checked automatically, including sale prices (small online range) |
| Gall & Gall | link only: blocks automated requests |
| Drankdozijn | link only: blocks automated requests |

The logic is the same as the Cloudflare Worker in `../worker/`; use whichever is easier for you.
Test the parsers with `php php/test.php` (add `live` to query the real shops), and from the command line:
`php prices.php "lagavulin 16"`.
