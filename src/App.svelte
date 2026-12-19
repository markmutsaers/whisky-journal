<script>
  import { route } from './lib/router.svelte.js';
  import Events from './routes/Events.svelte';
  import EventView from './routes/EventView.svelte';
  import EventForm from './routes/EventForm.svelte';
  import DramForm from './routes/DramForm.svelte';
  import Library from './routes/Library.svelte';
  import Settings from './routes/Settings.svelte';
  import Dialog from './routes/Dialog.svelte';

  const seg = $derived(route.path.split('/').filter(Boolean));
  const tab = $derived(seg[0] === 'library' ? 'library' : seg[0] === 'settings' ? 'settings' : 'events');
</script>

{#key route.path + JSON.stringify(route.params)}
  {#if seg.length === 0}
    <Events />
  {:else if seg[0] === 'event' && seg[1] === 'new'}
    <EventForm />
  {:else if seg[0] === 'event' && seg[2] === 'edit'}
    <EventForm id={seg[1]} />
  {:else if seg[0] === 'event'}
    <EventView id={seg[1]} />
  {:else if seg[0] === 'dram' && seg[1] === 'new'}
    <DramForm eventId={route.params.event ?? null} />
  {:else if seg[0] === 'dram'}
    <DramForm id={seg[1]} />
  {:else if seg[0] === 'library'}
    <Library />
  {:else if seg[0] === 'settings'}
    <Settings />
  {:else}
    <main><p class="empty">Page not found. <a href="#/">Go home</a></p></main>
  {/if}
{/key}

<nav class="tabs">
  <a href="#/" class:active={tab === 'events'}><span class="icon">🥃</span>Events</a>
  <a href="#/library" class:active={tab === 'library'}><span class="icon">📚</span>All drams</a>
  <a href="#/settings" class:active={tab === 'settings'}><span class="icon">⚙️</span>Backup</a>
</nav>

<Dialog />
