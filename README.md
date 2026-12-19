# Whisky Journal 🥃

A phone-first app to remember what you tasted at whisky festivals, tastings and at home:
photos, quick notes, scores, barcodes and price lookups at Dutch shops.

It comes in two versions, from the same code:

| | Website (PWA) | Inside Claude |
|---|---|---|
| Open | https://markmutsaers.github.io/whisky-journal/ | [Whisky Journal in Claude](https://claude.ai/artifact/3z5VEBBRw6YeKW51Ke1r8A) (Claude app or claude.ai) |
| Needs | nothing, free | a Claude account (label reading counts toward its usage) |
| Data | on the phone (IndexedDB) | in your Claude account, private to you, on every device |
| Identify bottles | Google Images by default; Lens; Claude with your own API key | Claude reads the label with your own plan; Google Images and Lens too |
| Automatic price check | yes (with `prices.php` or the worker) | no (Claude pages can't reach other sites); shop links work |
| Offline | yes, once installed | no |

The two keep separate data: move drams between them with **Export** and **Import** (Backup tab).

### Opening the Claude version on your phone

1. Install the **Claude** app (iPhone or Android) and sign in.
2. Tap the [Whisky Journal in Claude](https://claude.ai/artifact/3z5VEBBRw6YeKW51Ke1r8A) link (it's also on the website's
   home screen and under Backup → Open inside Claude). It opens in the Claude app, or at claude.ai in the browser.
3. The first time you tap **✨ Read label**, allow Claude to be used. It counts toward your normal Claude usage.

The link only works for others once the owner shares it from claude.ai (open it → **Share**). Friends need a Claude
account. To let them upload their own photos, give them **Editor** access. Each person's journal stays private to them,
the owner included.

Building the Claude version: `npm run build:claude` writes `dist-claude/`, which is uploaded as a Claude artifact
with the capabilities `db`, `user`, `assets`, `downloads` and `sample` (images).

## Features

- **Events**: festival, tasting, at home, bar. Date, location, who was there.
- **Drams**: photo of the label (shrunk to ~300 KB), distillery, name, age, ABV, vintage, cask, bottler.
- **Autocomplete & auto-fill**: a built-in catalogue of ~175 brands (`src/lib/brands.js`): Scotch by region, Irish, American, Japanese,
  Dutch, Belgian and more. Picking a brand fills in type, region and country; picking a known expression (e.g. Ardbeg Uigeadail)
  fills in age, ABV, cask and "Official bottling". Only empty or auto-filled fields are changed, never what you typed.
  Your own earlier entries are suggested too.
- **Tasting**: ½-star score, quick "cryptic" notes, optional nose/palate/finish, flavour tags.
- **Save + next**: log a whole festival table quickly.
- **Barcode**: read on the device (zxing-wasm) from the label photo or a separate barcode photo.
  The app checks your own earlier drams first, then [Open Food Facts](https://world.openfoodfacts.org) (free, patchy whisky coverage).
- **"Had this before?"**: shows earlier drams with the same barcode or name while you type.
- **Automatic label reading**: after taking a photo, Claude reads distillery, name, age, ABV, cask, bottler, type and region
  from the label and fills in the empty fields (you check them). Runs through [`php/label.php`](php/README.md) on your own
  web host (API key stays on the server, friends use an access code) or directly with your own API key.
- **Choose how to identify bottles** (Backup → Identifying bottles): Claude (automatic), Google Images (free, the default
  on the website) or Google Lens (free). The chosen way gets the big button under the photo; the others stay available.
- **Paste name**: copy a bottle name in Google Lens, a shop or Whiskybase and paste it; the app recognises distillery,
  edition, age, ABV and vintage using the brand catalogue (free, offline, `src/lib/paste.js`).
- **Photos from the gallery**: use an older photo (e.g. one you took at the festival) instead of the camera,
  and send it to Google Lens.
- **Look it up**: Google Lens (via the phone's share sheet), Google Images, Google Shopping NL,
  and direct searches at Gall & Gall, Drankdozijn, Drankgigant, Topslijter, Whiskybase, Whiskysite and Passie voor Whisky.
  Edit `src/lib/search.js` to add shops.
- **Automatic price check**: one tap compares Drankgigant and Topslijter, marks the cheapest 70 cl bottle,
  and "Use" saves price and shop. Gall & Gall and Drankdozijn block automated requests, so they get links.
  Needs a small price service: upload [`php/prices.php`](php/README.md) to any PHP web host,
  or deploy the Cloudflare Worker in [`worker/`](worker/README.md).
- **All drams**: search everything (distillery, type, region, cask, notes, tags), add a dram without an event, filter on tasted / want to buy / bought.
- **Backup & sharing**: export everything (with photos) as one JSON file; share one event via WhatsApp.
  Importing merges (newer version of a dram wins; nothing gets deleted).
- **Works offline** once installed (service worker).

## Install on your phone

- **iPhone**: open the site in Safari → Share → *Add to Home Screen*.
- **Android**: open in Chrome → ⋮ → *Install app*.

Installing it matters: browsers can clear storage of websites you don't use, but installed apps are kept.
Still, export a backup now and then (Backup tab).

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # website, output in dist/
npm run build:claude  # Claude version, output in dist-claude/
npm run preview
npm test           # price service parser + worker tests
php php/test.php   # same parser tests for the PHP version
```

Stack: Vite + Svelte 5, `idb` for IndexedDB, `zxing-wasm` for barcodes, `vite-plugin-pwa` for offline/installing.

The camera needs HTTPS (or localhost). To test on your phone during development, use `npm run dev -- --host` with an HTTPS tunnel, or deploy.

## Deploy

Pushing to `main` builds and publishes to GitHub Pages via `.github/workflows/deploy.yml`.
Enable it once in the repo: *Settings → Pages → Source: GitHub Actions*.
The app will be at `https://<user>.github.io/whisky-journal/`.

Any static host works too (Cloudflare Pages, Netlify, your own nginx): just serve `dist/`.

## Roadmap ideas

- Label text reading on the device (Tesseract.js) to pre-fill the search.
- Live camera barcode scanning instead of taking a photo.
- Optional sync between friends (e.g. Supabase) for shared live events.
- Stats: favourite distilleries, regions, average score per cask type.
- Dutch translation.
