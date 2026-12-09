<script>
  import { exportFile, shareOrDownload, importFile } from '../lib/backup.js';
  import { getPriceApi, setPriceApi, checkPrices } from '../lib/prices.js';
  import { getLabelSettings, saveLabelSettings, MODELS, IDENTIFY_METHODS, getIdentifyMethod, setIdentifyMethod, labelReadingReady } from '../lib/label.js';

  let label = $state(getLabelSettings());
  let labelSaved = $state('');
  let identify = $state(getIdentifyMethod());
  // Only remember the method when it was chosen here; otherwise Claude becomes the main method once set up.
  let identifyChosen = !!localStorage.getItem('identifyWith');
  function saveLabel() {
    saveLabelSettings($state.snapshot(label));
    if (identifyChosen) setIdentifyMethod(identify);
    else identify = getIdentifyMethod();
    if (identify === 'claude' && !labelReadingReady()) return (labelSaved = 'Saved, but Claude is not set up yet: until then Google Lens is used.');
    labelSaved = label.mode === 'off' ? 'Label reading is off.' : 'Saved. Take a photo of a label to try it.';
  }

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

  <h2>Identifying bottles</h2>
  <label>Main way to identify a bottle
    <select bind:value={identify} onchange={() => (identifyChosen = true)}>
      {#each Object.entries(IDENTIFY_METHODS) as [k, v]}<option value={k}>{v}</option>{/each}
    </select>
  </label>
  <p class="small muted">The chosen way gets the big button under the photo. The others stay available under "Look it up".</p>

  <h3 class="small muted" style="margin-top:.6rem">Claude label reading</h3>
  <p class="small muted">Reads distillery, name, age, ABV, cask and more from the label photo (needs internet and an API key).</p>
  <label>How
    <select bind:value={label.mode}>
      <option value="off">Off</option>
      <option value="host">Through my web host (label.php)</option>
      <option value="direct">Directly, with my own API key</option>
    </select>
  </label>
  {#if label.mode === 'host'}
    <label>Address of label.php <input bind:value={label.hostUrl} placeholder="https://your-site.nl/whisky/label.php" inputmode="url" autocapitalize="off" /></label>
    <label>Access code <input bind:value={label.accessCode} placeholder="from label-config.php" autocapitalize="off" autocomplete="off" /></label>
    <p class="small muted">The API key stays on your web host. See <code>php/README.md</code>.</p>
  {:else if label.mode === 'direct'}
    <label>Claude API key <input type="password" bind:value={label.apiKey} placeholder="sk-ant-..." autocapitalize="off" autocomplete="off" /></label>
    <p class="small muted">Stored only on this phone. Anyone who can use this phone can read it, so prefer the web host option when sharing.</p>
  {/if}
  {#if label.mode !== 'off'}
    <label>Model
      <select bind:value={label.model}>
        {#each Object.entries(MODELS) as [id, text]}<option value={id}>{text}</option>{/each}
      </select>
    </label>
    <label class="row" style="color:var(--text)"><input type="checkbox" bind:checked={label.auto} style="width:auto" /> Read the label automatically after taking a photo</label>
  {/if}
  <div class="row"><button onclick={saveLabel}>Save</button>{#if labelSaved}<span class="small muted">{labelSaved}</span>{/if}</div>

  <h2>Install</h2>
  <p class="small muted">
    <b>iPhone:</b> Safari → Share → "Add to Home Screen".<br />
    <b>Android:</b> Chrome → ⋮ → "Install app".
  </p>
</main>
