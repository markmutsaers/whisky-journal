<script>
  import { exportFile, shareOrDownload, importFile } from '../lib/backup.js';
  import { getPriceApi, setPriceApi, checkPrices } from '../lib/prices.js';

  let priceApi = $state(getPriceApi());
  let priceTest = $state('');
  async function savePriceApi() {
    setPriceApi(priceApi);
    if (!priceApi.trim()) return (priceTest = 'Removed. Only search links will be shown.');
    priceTest = 'Testing…';
    try {
      const r = await checkPrices('Talisker 10');
      priceTest = `Works: ${r.shops.map((s) => `${s.shop} ${s.error ? 'error' : s.results.length + ' result(s)'}`).join(', ')}.`;
    } catch (e) {
      priceTest = `Not working: ${e.message}`;
    }
  }

  let message = $state('');
  let usage = $state('');
  let persisted = $state(null);

  $effect(() => {
    navigator.storage?.estimate?.().then((e) => (usage = `${(e.usage / 1024 / 1024).toFixed(1)} MB used`));
    navigator.storage?.persisted?.().then((p) => (persisted = p));
  });

  async function backup() {
    message = 'Preparing backup…';
    await shareOrDownload(await exportFile());
    localStorage.setItem('lastBackup', new Date().toISOString());
    message = 'Backup ready.';
  }

  async function onImport(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const r = await importFile(file);
      message = `Imported ${r.events} event(s) and ${r.drams} dram(s).`;
    } catch (err) {
      message = `Import failed: ${err.message}`;
    }
  }

  const last = localStorage.getItem('lastBackup');
</script>

<header class="bar"><h1>Backup & sharing</h1></header>
<main class="stack">
  <p class="muted">Everything is stored only on this phone. Make a backup now and then, and share events with friends as a file.</p>
  {#if usage}<p class="small muted">{usage}{persisted === false ? ' · ⚠️ browser may clear this data when space runs low; install the app to the home screen' : ''}</p>{/if}

  <h2>Backup</h2>
  <button class="primary" onclick={backup}>Export everything (with photos)</button>
  <p class="small muted">Last backup: {last ? new Date(last).toLocaleString() : 'never'}. Save the file to Google Drive, iCloud or your computer.</p>

  <h2>Import</h2>
  <label class="btn" style="display:inline-flex">
    Import a backup or a shared event
    <input type="file" accept="application/json,.json" hidden onchange={onImport} />
  </label>
  <p class="small muted">Imports are merged: nothing on this phone is deleted, and newer versions of a dram win.</p>

  <h2>Share an event</h2>
  <p class="small muted">Open an event and tap 📤. Send the file in WhatsApp; your friends import it here.</p>

  {#if message}<div class="notice">{message}</div>{/if}

  <h2>Price check</h2>
  <p class="small muted">Address of your price service: <code>prices.php</code> on your own web host (see <code>php/README.md</code>), or a Cloudflare Worker. Leave empty to only use search links.</p>
  <div class="row">
    <input bind:value={priceApi} placeholder="https://your-site.nl/whisky/prices.php" style="flex:1" inputmode="url" autocapitalize="off" />
    <button onclick={savePriceApi}>Save</button>
  </div>
  {#if priceTest}<p class="small muted">{priceTest}</p>{/if}

  <h2>Install</h2>
  <p class="small muted">
    <b>iPhone:</b> Safari → Share → "Add to Home Screen".<br />
    <b>Android:</b> Chrome → ⋮ → "Install app".
  </p>
</main>
