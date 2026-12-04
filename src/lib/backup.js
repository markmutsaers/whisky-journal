// Export/import of everything (including photos) as one JSON file.
// Used for backups and for sharing an event with friends (e.g. via WhatsApp).
import { db, listEvents, listDrams, getEvent } from './db.js';

const blobToDataUrl = (b) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(b);
  });
const dataUrlToBlob = async (u) => (await fetch(u)).blob();

async function serializeDram(d) {
  return { ...d, photo: d.photo ? await blobToDataUrl(d.photo) : null, thumb: d.thumb ? await blobToDataUrl(d.thumb) : null };
}

export async function exportData(eventId) {
  const events = eventId ? [await getEvent(eventId)] : await listEvents();
  const drams = eventId ? await listDrams(eventId) : await listDrams();
  return {
    app: 'whisky-journal',
    version: 1,
    exportedAt: new Date().toISOString(),
    events,
    drams: await Promise.all(drams.map(serializeDram))
  };
}

export async function exportFile(eventId) {
  const data = await exportData(eventId);
  const name = eventId ? data.events[0].name || 'event' : 'whisky-journal-backup';
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const file = new File([JSON.stringify(data)], `${slug}-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  return file;
}

/** Shares the file via the share sheet (WhatsApp etc.) where possible, otherwise downloads it. */
export async function shareOrDownload(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Merges an export into this device. Existing items with the same id are only overwritten when the import is newer. */
export async function importFile(file) {
  const data = JSON.parse(await file.text());
  if (data.app !== 'whisky-journal') throw new Error('This is not a Whisky Journal file.');
  const d = await db();
  const tx = d.transaction(['events', 'drams'], 'readwrite');
  let events = 0, drams = 0;
  for (const ev of data.events || []) {
    if (!ev?.id) continue;
    if (!(await tx.objectStore('events').get(ev.id))) {
      await tx.objectStore('events').put(ev);
      events++;
    }
  }
  await tx.done;
  for (const raw of data.drams || []) {
    if (!raw?.id) continue;
    const existing = await d.get('drams', raw.id);
    if (existing && (existing.updatedAt || 0) >= (raw.updatedAt || 0)) continue;
    const dram = { ...raw, photo: raw.photo ? await dataUrlToBlob(raw.photo) : null, thumb: raw.thumb ? await dataUrlToBlob(raw.thumb) : null };
    await d.put('drams', dram);
    drams++;
  }
  return { events, drams };
}
