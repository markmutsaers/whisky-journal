// Storage for the inside-Claude version: Claude's per-person database for events and drams, and Claude's
// asset store for photos. Each person's data is private to them (data/users/<their id>/...).
// Photos are uploaded once and stored in the dram as their "/_blob/<id>" address.
import { cap } from './platform.js';

let ready;
function base() {
  ready ??= (async () => {
    const [db, user] = await Promise.all([cap('db'), cap('user')]);
    const id = db && user ? await user.id() : null;
    if (!db || !id) {
      ready = null; // try again next time (e.g. after signing in)
      throw new Error('Storage is not available. Open this page in Claude while signed in.');
    }
    const root = `data/users/${id}/lists`;
    return { events: db.collection(`${root}/events`), drams: db.collection(`${root}/drams`) };
  })();
  return ready;
}

// Documents are plain JSON: drop undefined values and anything that isn't data.
const json = (obj) => JSON.parse(JSON.stringify(obj));
const all = async (coll) => (await coll.get()).docs.map((d) => ({ ...d.data() }));
const one = async (coll, id) => {
  const snap = await coll.doc(id).get();
  return snap.exists ? { ...snap.data() } : undefined;
};

export const listEvents = async () => all((await base()).events);
export const getEvent = async (id) => one((await base()).events, id);
export const saveEvent = async (ev) => (await base()).events.doc(ev.id).set(json(ev));
export async function deleteEvent(id) {
  const { events, drams } = await base();
  for (const d of (await drams.where('eventId', '==', id).get()).docs) await drams.doc(d.id).update({ eventId: null });
  await events.doc(id).delete();
}

export const listAllDrams = async () => all((await base()).drams);
export const getDram = async (id) => one((await base()).drams, id);

async function upload(blob) {
  const assets = await cap('assets');
  if (!assets) throw new Error('You can’t upload photos to this journal. Ask its owner to make you an Editor.');
  const res = await assets.upload(blob);
  return res.url || `/_blob/${res.id}`;
}

/** Saves a dram; new photos (Blobs) are uploaded first and replaced by their address. Returns the stored dram. */
export async function saveDram(dram) {
  const { drams } = await base();
  const out = { ...dram };
  for (const k of ['photo', 'thumb']) if (out[k] instanceof Blob) out[k] = await upload(out[k]);
  await drams.doc(out.id).set(json(out));
  return out;
}

export async function deleteDram(id) {
  const { drams } = await base();
  const d = await one(drams, id);
  await drams.doc(id).delete();
  // Deleting a dram is a deliberate choice: remove its photos too, so they don't fill the storage.
  const assets = await cap('assets');
  for (const url of [d?.photo, d?.thumb]) {
    const m = typeof url === 'string' && url.match(/\/_blob\/([^/?#]+)/);
    if (m && assets) await assets.delete(m[1]).catch(() => {});
  }
}

export async function findByBarcode(code) {
  return (await (await base()).drams.where('barcode', '==', code).get()).docs.map((d) => ({ ...d.data() }));
}
