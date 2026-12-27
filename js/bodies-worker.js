// Builds people in the background and keeps the finished shapes on the device, so the next visit starts with everyone in full detail.
// A kept shape is only used while the code that made it is unchanged: the store is emptied whenever those files differ.
import { sculpt, meshBody, meshSelf } from './bodies-sculpt.js';
import { meshHair } from './bodies-hair.js';
import { use, ready } from './people.js';
import { use as useFolk, ready as folk } from './folk.js';
import { unpack } from './folk-unpack.js';
let heads; const load = () => heads ||= fetch(new URL('../art/people.bin', import.meta.url)).then(r => { if (!r.ok) throw new Error('people.bin'); return r.arrayBuffer(); }).then(use);
const get_ = async (f, as) => { const r = await fetch(new URL('../art/' + f, import.meta.url)); if (!r.ok) throw new Error(f); return r[as](); }; let crowd; const loadFolk = () => crowd ||= Promise.all([get_('folk.bin', 'arrayBuffer').then(unpack), get_('folk/people.json', 'json')]).then(a => useFolk(...a));
const DB = 'survivortrials.shapes', T = 'shapes', MADE_BY = ['bodies-sculpt.js', 'bodies-hair.js', 'bodies-faces.js', 'people.js', '../art/people.bin'];
const done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = e => { e.preventDefault?.(); no(r.error); }; r.onblocked = () => no(new Error('blocked')); });
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
let store; // promise of { db, v } or null
async function open() {
  const text = await Promise.all(MADE_BY.map(async f => { const r = await fetch(new URL(f, import.meta.url)); if (!r.ok) throw new Error(f); return r.text(); }));
  let h = 2166136261, k = 5381; for (const s of text) for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = Math.imul(h ^ c, 16777619); k = Math.imul(k, 33) + c | 0; } const v = (h >>> 0).toString(36) + (k >>> 0).toString(36);
  const rq = indexedDB.open(DB, 1); rq.onupgradeneeded = () => rq.result.createObjectStore(T); const db = await done(rq); db.onversionchange = () => { db.close(); store = Promise.resolve(null); };
  // One transaction, so several workers starting together cannot empty each other's work.
  const s = db.transaction(T, 'readwrite').objectStore(T); if (await done(s.get('version')) !== v) { s.clear(); s.put(v, 'version'); } return { db, v };
}
const get = async id => { const s = await store; if (!s) return null; try { return await within(done(s.db.transaction(T).objectStore(T).get(s.v + id)), 1500); } catch { return null; } };
const put = async (id, val) => { const s = await store; if (!s) return; try { const t = s.db.transaction(T, 'readwrite'); t.onabort = t.onerror = e => e.preventDefault?.(); t.objectStore(T).put(val, s.v + id); } catch {} };
const buffers = o => o ? Object.values(o).map(a => a.buffer) : [];
self.onmessage = async e => {
  const { key, spec, lods, keep, real } = e.data; if (real && !ready() && !folk()) { try { await (real === 'folk' ? loadFolk() : load()); } catch (err) { setTimeout(() => { throw err; }); return; } } store ||= keep && real !== 'folk' /* these are fitted faster than they are read back */ && typeof indexedDB !== 'undefined' ? within(open(), 4000).catch(() => null) : Promise.resolve(null);
  try { let S; for (const lod of lods) {
    const id = lod + (real ? '|real|' : '|') + key; /* sculpted and real heads are never mixed up */ let m = await get(id); const kept = !!m;
    if (!m) { S ||= sculpt(spec); m = lod === 'self' ? { g: meshSelf(S), h: null } : { g: meshBody(S, lod), h: meshHair(S, lod) }; await put(id, m); }
    self.postMessage({ key, lod, g: m.g, h: m.h, kept, last: lod === lods[lods.length - 1] }, [...buffers(m.g), ...buffers(m.h)]);
  } } catch (err) { setTimeout(() => { throw err; }); } // reaches onerror on the page, which then builds shapes itself
};
