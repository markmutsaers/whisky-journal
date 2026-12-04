<script>
  import { untrack } from 'svelte';
  import { getDram, saveDram, deleteDram, newDram, listEvents, listDrams, findByBarcode, matches, dramTitle, STATUSES } from '../lib/db.js';
  import { processPhoto, blobSrc } from '../lib/image.js';
  import { scanBarcode } from '../lib/barcode.js';
  import { SHOPS, googleImages, googleShopping, shopSearch, searchQuery, shareToLens, lookupBarcode } from '../lib/search.js';
  import { go, back } from '../lib/router.svelte.js';
  import Stars from './Stars.svelte';

  let { id = null, eventId = null } = $props();

  let dram = $state(newDram({ eventId: untrack(() => eventId) }));
  let events = $state([]);
  let busy = $state('');
  let message = $state('');
  let previous = $state([]); // earlier drams that look like this one
  let customTag = $state('');
  let photoInput, barcodeInput;

  const FLAVOURS = ['peat', 'smoke', 'sherry', 'bourbon cask', 'wine cask', 'fruity', 'citrus', 'vanilla', 'honey', 'spicy', 'oak', 'chocolate', 'nutty', 'floral', 'salty', 'medicinal', 'sweet', 'dry'];

  $effect(() => {
    listEvents().then((e) => (events = e));
    if (id) getDram(id).then((d) => d && (dram = d));
  });

  // "Have we had this before?": look for earlier drams with the same barcode or the same name.
  $effect(() => {
    const q = [dram.distillery, dram.name, dram.age].filter(Boolean).join(' ');
    const code = dram.barcode;
    const self = dram.id;
    const t = setTimeout(async () => {
      const byCode = code ? await findByBarcode(code) : [];
      const byName = q.length >= 4 ? (await listDrams()).filter((d) => matches(d, q)) : [];
      const seen = new Map([...byCode, ...byName].filter((d) => d.id !== self).map((d) => [d.id, d]));
      previous = [...seen.values()].slice(0, 5);
    }, 400);
    return () => clearTimeout(t);
  });

  const eventName = (eid) => events.find((e) => e.id === eid)?.name ?? 'no event';
  const query = $derived(searchQuery(dram));

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    busy = 'Processing photo…';
    try {
      Object.assign(dram, await processPhoto(file));
      if (!dram.barcode) {
        busy = 'Looking for a barcode…';
        const code = await scanBarcode(dram.photo).catch(() => null);
        if (code) await applyBarcode(code);
      }
      if (id) await saveDram(dram); // existing dram: keep the new photo right away
    } catch (err) {
      message = `Could not read that photo (${err.message}).`;
    } finally {
      busy = '';
    }
  }

  async function onBarcodePhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    busy = 'Reading barcode…';
    try {
      const code = await scanBarcode(file);
      if (code) await applyBarcode(code);
      else message = 'No barcode found. Try again closer, with the barcode flat and sharp.';
    } catch (err) {
      message = `Barcode scanner failed (${err.message}).`;
    } finally {
      busy = '';
    }
  }

  // Fill empty fields from an earlier dram with this barcode, otherwise from Open Food Facts.
  async function applyBarcode(code) {
    dram.barcode = code;
    const known = (await findByBarcode(code)).find((d) => d.id !== dram.id);
    if (known) {
      fillFrom(known);
      message = `Barcode ${code}: you logged this before as "${dramTitle(known)}". Details copied.`;
      return;
    }
    const off = await lookupBarcode(code);
    if (off && (off.name || off.brand)) {
      if (!dram.distillery && off.brand) dram.distillery = off.brand;
      if (!dram.name && off.name) dram.name = off.name;
      if (!dram.abv && off.abv) dram.abv = off.abv;
      message = `Barcode ${code}: found "${[off.brand, off.name].filter(Boolean).join(' ')}" in Open Food Facts. Please check.`;
    } else {
      message = `Barcode ${code} saved. Not in the free databases; use the search buttons below.`;
    }
  }

  function fillFrom(src) {
    for (const k of ['name', 'distillery', 'bottler', 'age', 'vintage', 'abv', 'cask', 'region']) if (!dram[k] && src[k]) dram[k] = src[k];
  }

  function toggleTag(tag) {
    dram.tags = dram.tags.includes(tag) ? dram.tags.filter((t) => t !== tag) : [...dram.tags, tag];
  }
  function addCustomTag() {
    const t = customTag.trim().toLowerCase();
    if (t && !dram.tags.includes(t)) dram.tags = [...dram.tags, t];
    customTag = '';
  }

  async function lens() {
    if (!dram.photo) return;
    const ok = await shareToLens(dram.photo, query || 'Whisky');
    if (!ok) window.open('https://lens.google.com/', '_blank');
  }

  async function save(addAnother = false) {
    await saveDram(dram);
    if (addAnother) {
      // New, empty dram at the same event: fast logging at a festival.
      dram = newDram({ eventId: dram.eventId });
      previous = [];
      message = 'Saved. Next one!';
      history.replaceState(null, '', `#/dram/new${dram.eventId ? `?event=${dram.eventId}` : ''}`);
      window.scrollTo(0, 0);
    } else {
      go(dram.eventId ? `#/event/${dram.eventId}` : '#/event/none');
    }
  }

  async function remove() {
    if (!confirm('Delete this dram?')) return;
    await deleteDram(dram.id);
    back();
  }
</script>

<header class="bar">
  <button class="icon-btn" onclick={() => back()} aria-label="Back">←</button>
  <h1>{id ? dramTitle(dram) : 'New dram'}</h1>
</header>

<main class="stack">
  <!-- Photo -->
  <input bind:this={photoInput} type="file" accept="image/*" capture="environment" hidden onchange={onPhoto} />
  <input bind:this={barcodeInput} type="file" accept="image/*" capture="environment" hidden onchange={onBarcodePhoto} />

  {#if dram.photo}
    <button type="button" class="photo" onclick={() => photoInput.click()} aria-label="Replace photo">
      <img alt="Bottle" use:blobSrc={dram.photo} />
    </button>
  {:else}
    <button type="button" class="primary big" onclick={() => photoInput.click()}>📷 Photo of the label</button>
  {/if}
  <div class="row">
    <button type="button" onclick={() => barcodeInput.click()}>▥ Scan barcode</button>
    {#if dram.barcode}<span class="chip">{dram.barcode}</span>{/if}
  </div>

  {#if busy}<div class="notice">{busy}</div>{/if}
  {#if message}<div class="notice">{message} <button class="ghost small" onclick={() => (message = '')}>✕</button></div>{/if}

  {#if previous.length}
    <div class="notice">
      <b>Had this before?</b>
      {#each previous as p}
        <div class="row small" style="justify-content:space-between;margin-top:.3rem">
          <a href="#/dram/{p.id}">{dramTitle(p)}</a>
          <span class="muted">{eventName(p.eventId)} <Stars score={p.score} /></span>
        </div>
      {/each}
    </div>
  {/if}

  <!-- Identity -->
  <div class="grid2">
    <label>Distillery / brand <input bind:value={dram.distillery} placeholder="Ardbeg" autocapitalize="words" /></label>
    <label>Name / edition <input bind:value={dram.name} placeholder="Uigeadail" autocapitalize="words" /></label>
  </div>
  <div class="grid3">
    <label>Age <input bind:value={dram.age} inputmode="numeric" placeholder="12" /></label>
    <label>ABV % <input bind:value={dram.abv} inputmode="decimal" placeholder="46" /></label>
    <label>Vintage <input bind:value={dram.vintage} inputmode="numeric" placeholder="2010" /></label>
  </div>
  <div class="grid2">
    <label>Cask <input bind:value={dram.cask} placeholder="Oloroso sherry" /></label>
    <label>Bottler <input bind:value={dram.bottler} placeholder="OB / Signatory…" /></label>
  </div>

  <!-- Tasting -->
  <h2>Tasting</h2>
  <Stars score={dram.score} onchange={(s) => (dram.score = s)} />
  <label>Quick notes <textarea bind:value={dram.notes} placeholder="The cryptic version is fine 🙂"></textarea></label>
  <details>
    <summary class="muted">Nose · palate · finish</summary>
    <div class="stack" style="margin-top:.6rem">
      <label>Nose <textarea bind:value={dram.nose}></textarea></label>
      <label>Palate <textarea bind:value={dram.palate}></textarea></label>
      <label>Finish <textarea bind:value={dram.finish}></textarea></label>
    </div>
  </details>
  <div class="row" style="gap:.35rem">
    {#each [...new Set([...FLAVOURS, ...dram.tags])] as tag}
      <button type="button" class="chip" class:on={dram.tags.includes(tag)} onclick={() => toggleTag(tag)}>{tag}</button>
    {/each}
    <form class="row" onsubmit={(e) => { e.preventDefault(); addCustomTag(); }}>
      <input bind:value={customTag} placeholder="+ tag" style="width:7rem;padding:.25rem .5rem" />
    </form>
  </div>

  <!-- Buying -->
  <h2>Bottle</h2>
  <div class="grid2">
    <label>Status
      <select bind:value={dram.status}>
        {#each Object.entries(STATUSES) as [k, v]}<option value={k}>{v}</option>{/each}
      </select>
    </label>
    <label>Event
      <select bind:value={dram.eventId}>
        <option value={null}>No event</option>
        {#each events as ev}<option value={ev.id}>{ev.name || 'Untitled'} ({ev.date})</option>{/each}
      </select>
    </label>
  </div>
  <div class="grid2">
    <label>Price € <input bind:value={dram.price} inputmode="decimal" placeholder="59.95" /></label>
    <label>Shop <input bind:value={dram.shop} placeholder="Where (cheapest)" /></label>
  </div>

  <!-- Search -->
  <h2>Look it up</h2>
  {#if !query && !dram.photo}
    <p class="muted small">Add a photo or a name first.</p>
  {:else}
    <div class="row">
      {#if dram.photo}<button type="button" onclick={lens} title="Opens the share sheet: pick Google / Google Lens">🔍 Google Lens</button>{/if}
      {#if query}
        <a class="btn" target="_blank" rel="noopener" href={googleImages(query)}>🖼 Images</a>
        <a class="btn" target="_blank" rel="noopener" href={googleShopping(query)}>💶 Prices (NL)</a>
      {/if}
    </div>
    {#if query}
      <div class="row">
        {#each SHOPS as shop}
          <a class="chip" target="_blank" rel="noopener" href={shopSearch(shop, query)}>{shop.name}</a>
        {/each}
      </div>
    {/if}
    <p class="muted small" style="margin:0">Google Lens: pick <b>Google</b> in the share menu. Copy the bottle name back into the fields above.</p>
  {/if}

  <div class="actions">
    <button class="primary" onclick={() => save(false)}>Save</button>
    {#if !id}<button onclick={() => save(true)}>Save + next</button>{/if}
    {#if id}<button class="danger" onclick={remove}>Delete</button>{/if}
  </div>
</main>

<style>
  .big { padding: 1.6rem; font-size: 1.15rem; width: 100%; }
  .photo { padding: 0; border: none; background: none; width: 100%; }
  .photo img { width: 100%; max-height: 55vh; object-fit: contain; border-radius: var(--radius); background: var(--panel); }
  .actions {
    position: sticky; bottom: calc(4.2rem + env(safe-area-inset-bottom)); display: flex; gap: .5rem;
    padding: .6rem 0; background: linear-gradient(transparent, var(--bg) 35%);
  }
  .actions .primary { flex: 1; }
  details summary { cursor: pointer; }
</style>
