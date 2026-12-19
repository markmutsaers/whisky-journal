<script>
  import { ask } from '../lib/dialog.svelte.js';
  import { getEvent, saveEvent, deleteEvent, newEvent, EVENT_KINDS } from '../lib/db.js';
  import { go, back } from '../lib/router.svelte.js';

  let { id = null } = $props();
  let ev = $state(newEvent());

  $effect(() => {
    if (id) getEvent(id).then((e) => e && (ev = e));
  });

  async function save(e) {
    e.preventDefault();
    await saveEvent(ev);
    go(`#/event/${ev.id}`);
  }
  async function remove() {
    if (!(await ask('Delete this event? Its drams are kept under "Drams without event".', { okLabel: 'Delete', danger: true }))) return;
    await deleteEvent(ev.id);
    go('#/');
  }
</script>

<header class="bar">
  <button class="icon-btn" onclick={() => back()} aria-label="Back">←</button>
  <h1>{id ? 'Edit event' : 'New event'}</h1>
</header>
<main>
  <form class="stack" onsubmit={save}>
    <label>Name <input bind:value={ev.name} placeholder="e.g. Whisky Festival Noord Nederland" required /></label>
    <div class="grid2">
      <label>Date <input type="date" bind:value={ev.date} /></label>
      <label>Type
        <select bind:value={ev.kind}>
          {#each Object.entries(EVENT_KINDS) as [k, v]}<option value={k}>{v}</option>{/each}
        </select>
      </label>
    </div>
    <label>Location <input bind:value={ev.location} placeholder="City / venue" /></label>
    <label>With <input bind:value={ev.company} placeholder="Who was there" /></label>
    <label>Notes <textarea bind:value={ev.notes}></textarea></label>
    <div class="row">
      <button class="primary" type="submit">Save</button>
      {#if id}<button type="button" class="danger" onclick={remove}>Delete event</button>{/if}
    </div>
  </form>
</main>
