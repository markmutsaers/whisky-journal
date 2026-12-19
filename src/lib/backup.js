// Export/import of everything (including photos) as one JSON file.
// Used for backups and for sharing an event with friends (e.g. via WhatsApp).
import { db, listEvents, listDrams, getEvent } from './db.js';
import { IN_CLAUDE, cap } from './platform.js';
import * as cs from './store-claude.js';

const blobToDataUrl = (b) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(b);
  });
// Decoded by hand: fetch() can't read data: URLs inside Claude.
export function dataUrlToBlob(u) {
  const [head, body = ''] = String(u).split(',');
  const type = head.match(/^data:([^;,]+)/)?.[1] || 'application/octet-stream';
  const bin = /;base64/.test(head) ? atob(body) : decodeURIComponent(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

// Photos are Blobs on the website and "/_blob/..." addresses inside Claude.
async function photoToDataUrl(p) {
  if (!p) return null;
  if (typeof p === 'string') p = await (await fetch(p)).blob();
  return blobToDataUrl(p);
}

async function serializeDram(d) {
  return { ...d, photo: await photoToDataUrl(d.photo), thumb: await photoToDataUrl(d.thumb) };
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
  if (IN_CLAUDE) {
    const downloads = await cap('downloads');
    if (!downloads) throw new Error('Saving files is not available here.');
    try {
      await downloads.save({ filename: file.name, data: file });
    } catch (e) {
      if (e?.code === 'declined') return false;
      if (e?.code === 'host_unavailable') throw new Error('This app can’t save files. Open the journal in a browser (claude.ai) to export.');
      throw new Error(e?.message || 'Could not save the file.');
    }
    return true;
  }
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
  if (IN_CLAUDE) return importInClaude(data);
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
    const dram = { ...raw, photo: raw.photo ? dataUrlToBlob(raw.photo) : null, thumb: raw.thumb ? dataUrlToBlob(raw.thumb) : null };
    await d.put('drams', dram);
    drams++;
  }
  return { events, drams };
}

async function importInClaude(data) {
  let events = 0, drams = 0;
  for (const ev of data.events || []) {
    if (!ev?.id || (await cs.getEvent(ev.id))) continue;
    await cs.saveEvent(ev);
    events++;
  }
  for (const raw of data.drams || []) {
    if (!raw?.id) continue;
    const existing = await cs.getDram(raw.id);
    if (existing && (existing.updatedAt || 0) >= (raw.updatedAt || 0)) continue;
    // Photos are uploaded to Claude's asset store by saveDram.
    await cs.saveDram({ ...raw, photo: raw.photo ? dataUrlToBlob(raw.photo) : null, thumb: raw.thumb ? dataUrlToBlob(raw.thumb) : null });
    drams++;
  }
  return { events, drams };
}
