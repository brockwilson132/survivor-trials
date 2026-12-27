// Keeps the game on the device so it opens fast and works offline. Updates download only files whose hash changed.
// Files are stored by hash, and a version is a list of path -> hash taken from files.json (made by tools/build-files.mjs).
// A version is used once every file the game needs to start has arrived and matched its hash. Pictures (LATER) follow in the background; until then serve() fetches one when it is asked for. Each open page stays on the version it started with.
const NAME = 'survivor-trials-v1', BASE = self.registration.scope, STATE = BASE + '_store/state', LIST_WAIT = 2500, UPDATE_WAIT = 8000, YOUNG = 120000;
const LATER = /^art\/(land\/|folk\/.*\.bin$|sky\.bin$)/; // big, and the game starts without them: a plain color stands in
const blob = hash => BASE + '_store/' + hash, open = () => caches.open(NAME), sleep = ms => new Promise(r => setTimeout(r, ms));
const lock = (name, f) => navigator.locks.request(NAME + '-' + name, f), pinned = new Map(), lists = new Map(); // client id -> version (null: use the network), version -> files
const type = p => ({ html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', wasm: 'application/wasm', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2' })[p.split('.').pop()] || 'application/octet-stream';

/** state: { current: version or null, lists: { version: { path: hash } }, pins: { clientId: [version, time] } } */
const read = async () => { const r = await (await open()).match(STATE); return r ? r.json() : { current: null, lists: {}, pins: {} }; };
const change = f => lock('state', async () => { const s = await read(); const out = await f(s); await (await open()).put(STATE, new Response(JSON.stringify(s))); return out; });

const going = new Map(); // hash -> the download that is already under way
/** Downloads one file and stores it, but only if it is exactly the file the list describes. */
async function get(path, hash) { if (!going.has(hash)) going.set(hash, take(path, hash).finally(() => going.delete(hash))); return (await going.get(hash)).clone(); }
async function take(path, hash) {
  for (const mode of ['no-cache', 'reload']) {
    const r = await fetch(BASE + encodeURI(path), { cache: mode }); if (!r.ok) throw Error(path + ' ' + r.status); const body = await r.arrayBuffer();
    const got = [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (got === hash) { const res = new Response(body, { headers: { 'content-type': type(path) } }); await (await open()).put(blob(hash), res.clone()); return res; }
  }
  throw Error(path + ' does not match files.json');
}

/** Looks for a new version, fetches what is missing, then switches to it in one step. Any failure leaves the stored version in place. */
const update = () => lock('update', async () => {
  const r = await fetch(BASE + 'files.json', { cache: 'no-store', signal: AbortSignal.timeout(LIST_WAIT) }); if (!r.ok) throw Error('files.json ' + r.status);
  const { version, files } = await r.json(); if (!version || !files?.['index.html']) throw Error('files.json is not a file list'); if ((await read()).current === version) return;
  const c = await open(), todo = []; for (const p in files) if (!LATER.test(p) && !await c.match(blob(files[p]))) todo.push(p);
  const next = async () => { for (let p; (p = todo.pop());) await get(p, files[p]); }; await Promise.all(Array.from({ length: 6 }, next));
  await change(async s => { // switch, then drop versions no open page uses and the files only they needed
    s.current = version; s.lists[version] = files; const live = new Set((await self.clients.matchAll({ type: 'all', includeUncontrolled: true })).map(x => x.id)), use = new Set([version]);
    for (const id in s.pins) { const [v, t] = s.pins[id]; if (live.has(id) || Date.now() - t < YOUNG) use.add(v); else { delete s.pins[id]; pinned.delete(id); } }
    for (const v in s.lists) if (!use.has(v)) delete s.lists[v];
    const keep = new Set([STATE]); for (const v in s.lists) for (const p in s.lists[v]) keep.add(blob(s.lists[v][p])); for (const k of await c.keys()) if (!keep.has(k.url)) await c.delete(k);
  });
});

/** Fetches the pictures the current version still lacks. Interrupted, it goes on at the next visit. */
const rest = () => lock('rest', async () => {
  const s = await read(), files = s.lists[s.current], c = await open(), todo = []; for (const p in files) if (LATER.test(p) && !await c.match(blob(files[p]))) todo.push(p);
  const next = async () => { for (let p; (p = todo.shift());) await get(p, files[p]); }; await Promise.all([next(), next(), next()]);
}).catch(e => console.warn('Pictures not all stored yet: ' + e.message));

/** Ties a page or worker to one version for as long as it lives. Asking for 'current' picks the newest complete one. */
const pin = (id, version) => change(s => { const v = version === 'current' ? s.current : version; if (id) { s.pins[id] = [v, Date.now()]; pinned.set(id, v); } if (v) lists.set(v, s.lists[v]); return v; });
async function versionOf(id) { if (!pinned.has(id)) { const s = await read(), v = s.pins[id]?.[0] ?? null; if (v) lists.set(v, s.lists[v]); pinned.set(id, v); } return pinned.get(id); }

async function serve(version, path, request) {
  const hash = lists.get(version)?.[path]; if (!hash) return fetch(request); const hit = await (await open()).match(blob(hash)); if (hit) return hit;
  // The browser threw the stored copy away. Take it from the network only if it is still the same file; otherwise start clean on the next load.
  try { return await get(path, hash); } catch { if (navigator.onLine && !LATER.test(path)) await change(s => { s.current = null; }); return Response.error(); }
}
async function page(e, path, fresh) {
  if ((await read()).current) await Promise.race([fresh, sleep(UPDATE_WAIT)]); // a new version is used at once if it arrives in time, otherwise next time
  return serve(await pin(e.resultingClientId, 'current'), path, e.request);
}
async function part(e, path) { const v = await versionOf(e.clientId); if (e.resultingClientId) await pin(e.resultingClientId, v); return serve(v, path, e.request); }

self.addEventListener('install', e => e.waitUntil(update().catch(x => console.warn('Not stored yet: ' + x.message)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(rest()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(BASE)) return; const path = decodeURIComponent(u.pathname.slice(new URL(BASE).pathname.length)) || 'index.html';
  if (path === 'files.json' || path === 'sw.js') return;
  if (e.request.mode === 'navigate') { const fresh = update().catch(() => {}); e.waitUntil(fresh.then(() => sleep(4000)).then(rest)); /* the page asks for what it needs first */ e.respondWith(page(e, path, fresh)); } else e.respondWith(part(e, path));
});
