// Website: all data lives on the device in IndexedDB, photos stored as Blobs.
// Inside Claude: data lives in Claude's storage (see store-claude.js); photos are "/_blob/..." addresses.
import { openDB } from 'idb';
import { IN_CLAUDE } from './platform.js';
import * as cs from './store-claude.js';

const DB_NAME = 'whisky-journal';
const DB_VERSION = 1;

export const EVENT_KINDS = {
  festival: 'Festival',
  tasting: 'Tasting',
  home: 'At home',
  bar: 'Bar / restaurant',
  other: 'Other'
};

export const STATUSES = {
  tasted: 'Tasted',
  wishlist: 'Want to buy',
  bought: 'Bought',
  finished: 'Bottle finished'
};

let dbPromise;
export function db() {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(d) {
      const events = d.createObjectStore('events', { keyPath: 'id' });
      events.createIndex('date', 'date');
      const drams = d.createObjectStore('drams', { keyPath: 'id' });
      drams.createIndex('eventId', 'eventId');
      drams.createIndex('barcode', 'barcode');
      drams.createIndex('createdAt', 'createdAt');
    }
  });
  return dbPromise;
}

export async function requestPersistentStorage() {
  if (IN_CLAUDE) return;
  // Asks the browser not to evict our data when the device is low on space.
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    /* not supported: fine */
  }
}

export const uid = () => crypto.randomUUID();
export const today = () => new Date().toISOString().slice(0, 10);

export function newEvent(partial = {}) {
  return {
    id: uid(),
    name: '',
    kind: 'festival',
    date: today(),
    location: '',
    company: '',
    notes: '',
    createdAt: Date.now(),
    ...partial
  };
}

export function newDram(partial = {}) {
  return {
    id: uid(),
    eventId: null,
    photo: null, // Blob, ~1600px JPEG
    thumb: null, // Blob, ~320px JPEG
    name: '',
    distillery: '',
    bottler: '',
    age: '',
    vintage: '',
    abv: '',
    cask: '',
    region: '',
    country: '',
    type: '', // Single malt, Bourbon, … (see brands.js TYPES)
    barcode: '',
    score: 0, // 0 = not rated, 1..10 = half stars (5 stars)
    nose: '',
    palate: '',
    finish: '',
    notes: '',
    tags: [],
    status: 'tasted',
    price: '',
    shop: '',
    priceCheckedAt: null, // when the price was taken from an automatic price check
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...partial
  };
}

// ---- events ----
export async function listEvents() {
  const all = IN_CLAUDE ? await cs.listEvents() : await (await db()).getAll('events');
  return all.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);
}
export const getEvent = async (id) => (IN_CLAUDE ? cs.getEvent(id) : (await db()).get('events', id));
export const saveEvent = async (ev) => (IN_CLAUDE ? cs.saveEvent(plain(ev)) : (await db()).put('events', plain(ev)));
export async function deleteEvent(id) {
  if (IN_CLAUDE) return cs.deleteEvent(id);
  const d = await db();
  const tx = d.transaction(['events', 'drams'], 'readwrite');
  // Drams are kept (they are your memory) but moved to "no event".
  for (const dram of await tx.objectStore('drams').index('eventId').getAll(id)) {
    dram.eventId = null;
    await tx.objectStore('drams').put(dram);
  }
  await tx.objectStore('events').delete(id);
  await tx.done;
}

// ---- drams ----
export async function listDrams(eventId) {
  if (IN_CLAUDE) {
    const all = await cs.listAllDrams();
    const list = eventId === undefined ? all : all.filter((x) => (x.eventId ?? null) === eventId);
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }
  const d = await db();
  // null is not a valid IndexedDB key, so "no event" drams are found by filtering.
  const list =
    eventId === undefined ? await d.getAll('drams')
    : eventId === null ? (await d.getAll('drams')).filter((x) => !x.eventId)
    : await d.getAllFromIndex('drams', 'eventId', eventId);
  return list.sort((a, b) => b.createdAt - a.createdAt);
}
export const getDram = async (id) => (IN_CLAUDE ? cs.getDram(id) : (await db()).get('drams', id));
/** Saves a dram. Returns what was stored (inside Claude, new photos become "/_blob/..." addresses). */
export async function saveDram(dram) {
  const out = { ...plain(dram), updatedAt: Date.now() };
  if (IN_CLAUDE) return cs.saveDram(out);
  await (await db()).put('drams', out);
  return out;
}
export const deleteDram = async (id) => (IN_CLAUDE ? cs.deleteDram(id) : (await db()).delete('drams', id));

export async function findByBarcode(code) {
  if (!code) return [];
  if (IN_CLAUDE) return cs.findByBarcode(code);
  return (await db()).getAllFromIndex('drams', 'barcode', code);
}

export async function countDramsPerEvent() {
  const counts = {};
  for (const d of await listDrams()) counts[d.eventId] = (counts[d.eventId] || 0) + 1;
  return counts;
}

// Svelte 5 state proxies cannot be stored in IndexedDB directly; copy to plain objects (Blobs kept as-is).
function plain(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k] = Array.isArray(v) ? [...v] : v;
  return out;
}

// Simple text search over the fields people remember.
export function matches(dram, query) {
  if (!query) return true;
  const hay = [dram.name, dram.distillery, dram.bottler, dram.age, dram.cask, dram.region, dram.country, dram.type, dram.notes, dram.nose, dram.palate, dram.finish, dram.barcode, ...(dram.tags || [])]
    .join(' ')
    .toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

export function dramTitle(d) {
  // Skip the age when the name already says it ("12 Year Old").
  const showAge = d.age && !new RegExp(`\\b${String(d.age).replace(/\D/g, '')}\\b`).test(d.name || '');
  const parts = [d.distillery, d.name, showAge && (/\d$/.test(d.age) ? `${d.age}y` : d.age)].filter(Boolean);
  return parts.join(' ') || 'Unnamed dram';
}
