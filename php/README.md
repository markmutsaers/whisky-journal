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

---

# Label reading relay (`label.php`)

Reads the label from a photo with Claude (distillery, name, age, ABV, cask, bottler, type, region…).
`label.php` passes the photo on to the Claude API and adds your API key on the server, so the key never
reaches a phone, and friends can use it with just an access code.

## Install

1. Get a Claude API key at <https://platform.claude.com> → Settings → API keys (add a little credit, e.g. €5).
2. Copy `label-config.example.php` to `label-config.php` and fill in:
   - `api_key`: your key;
   - `access_code`: a code you make up (at least 6 characters) and share with friends using the app;
   - `max_per_day`: daily limit (default 200) to protect your budget;
   - `models`: which models the app may use.
3. Upload `label.php` and `label-config.php` to the same folder as `prices.php`.
4. In the app: **Backup → Label reading** → *Through my web host* → address `https://your-site.nl/whisky/label.php`,
   your access code, pick a model → **Save**. Then take a photo of a label.

Opening `label.php` in a browser shows a short error ("only accepts POST"): that means PHP runs it.

**Costs** (roughly, per label photo): Claude Opus 5.5 ~€0.02, Sonnet 5.5 ~€0.01, Haiku 5.5 ~€0.001.
Opus is the default because it reads difficult labels best; Haiku is plenty for clear front labels.

**What gets through**: only label requests from the app: one message, allowed models, at most 4000 output tokens,
no tools or system prompts, with the right access code, up to the daily limit. Calls from other websites are
blocked by the browser (`ALLOWED_ORIGINS` at the top of `label.php`).

**Host requirements**: PHP 7.4+ with curl, and support for `label.php/v1/messages` style addresses (PATH_INFO),
which Apache and most hosts have. Your host must allow outgoing connections to `api.anthropic.com`.

Prefer no web host? The app can also call Claude directly with your own API key (Backup → Label reading →
*Directly*); the key is then stored on that phone.
