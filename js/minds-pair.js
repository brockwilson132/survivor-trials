// Getting the keys to the headset with nothing to type there: the headset shows a code, the player types it on their computer, and the keys arrive.
// The site is only files, so the two browsers meet at ntfy.sh, a free service that passes short messages along by the name of a topic. It needs no account, any web page may use it,
// and it is told not to keep what passes (docs.ntfy.sh/publish, X-Cache: no). It never learns the code, so all it could read is a jumble.
//
// How strong: the code is 12 signs out of 32, 60 bits, made on the headset for one use and good for ten minutes. Both the place to meet and the key that scrambles come out of the same
// slow sum, a million rounds of PBKDF2-SHA-256, by separate HKDF names. A quick hash of the code for the place would have let anybody who sees it try codes a million times faster.
// At a generous 100,000 tries a second all the codes take about 365,000 years. The messages are sealed with AES-GCM and say which way they go, so one cannot be passed off as the other.
import { SIGNS } from './minds-send.js';
export const LEN = 12, LIFE = 600e3, HOST = 'https://ntfy.sh/', ROUNDS = 1e6; // milliseconds
const enc = new TextEncoder(), dec = new TextDecoder(), S = () => globalThis.crypto.subtle, b64 = u => btoa(String.fromCharCode(...u)), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** What somebody typed, as a code: only the signs that can be in one, however they were grouped. */
export const plain = s => String(s || '').toUpperCase().split('').filter(c => SIGNS.includes(c)).join('').slice(0, LEN);
export const group = s => s.replace(/(.{4})(?=.)/g, '$1 ');
export const makeCode = () => Array.from(crypto.getRandomValues(new Uint8Array(LEN)), b => SIGNS[b & 31]).join('');

/** From the code: where to meet, and how to seal and open. The code itself is not kept. */
export async function secret(code) {
  const slow = await S().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('survivor-trials pairing 1'), iterations: ROUNDS }, await S().importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']), 256), root = await S().importKey('raw', slow, 'HKDF', false, ['deriveBits', 'deriveKey']), o = name => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: enc.encode(name) });
  const place = 'st-' + Array.from(new Uint8Array(await S().deriveBits(o('place'), root, 160)), b => b.toString(16).padStart(2, '0')).join(''), key = await S().deriveKey(o('seal'), root, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return { place, async seal(way, data) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await S().encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(way) }, key, enc.encode(JSON.stringify(data)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return b64(u); },
    /** The data, or null when it is not ours or goes the other way. */ async open(way, text) { try { const u = un64(text); return JSON.parse(dec.decode(await S().decrypt({ name: 'AES-GCM', iv: u.slice(0, 12), additionalData: enc.encode(way) }, key, u.slice(12)))); } catch { return null; } } };
}
/** One message to the meeting place. Gives '' or what went wrong. */
async function post(place, body) { try { const r = await fetch(HOST + place, { method: 'POST', body, headers: { 'X-Cache': 'no', 'X-Firebase': 'no' }, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(10000) }); return r.ok ? '' : r.status === 429 ? 'busy' : 'down'; } catch { return 'down'; } }
/** Hears everything said there. It starts again by itself after the headset has slept or the connection dropped. on(text); state(true when connected). */
function ear(place, on, state) {
  let es = null, last = Date.now(), dead = false, up = 0; const go = () => { es?.close(); up = 0; const e = es = new EventSource(HOST + place + '/sse'); last = Date.now(); e.onopen = () => { if (es === e) { up = 1; state(true); } }; e.onerror = () => { if (es === e) { up = 0; state(false); } }; e.onmessage = m => { try { const d = JSON.parse(m.data); if (es === e && d.event === 'message') on(String(d.message || '')); } catch { /* not for us */ } }; };
  const T = setInterval(() => { const now = Date.now(), slept = now - last > 6000; last = now; if (slept || es.readyState === 2 || !up && now - T0 > 12000) { T0 = now; go(); } }, 2000), wake = () => { if (!document.hidden && !dead) go(); }; let T0 = Date.now(); document.addEventListener('visibilitychange', wake); go();
  return () => { dead = true; clearInterval(T); document.removeEventListener('visibilitychange', wake); es?.close(); };
}

/** The headset's side. show({state: 'code' | 'ready' | 'away' | 'over', code}); take(data) -> names of what arrived, called once. Returns stop(). */
export function wait({ show, take }) {
  let stop = () => {}, over = false; const end = () => { if (over) return false; over = true; clearInterval(T); stop(); return true; }, born = Date.now(), T = setInterval(() => { if (Date.now() - born > LIFE && end()) show({ state: 'over' }); }, 1000); // by the clock on the wall, so a headset that has slept does not come back to an old code
  (async () => { const code = makeCode(); show({ state: 'code', code }); const s = await secret(code); if (over) return; stop = ear(s.place, async text => { const d = await s.open('keys', text); if (!d || !end()) return; const got = take(d), note = () => s.seal('got', { got }).then(b => post(s.place, b)); for (const ms of [0, 1500, 4000, 9000]) setTimeout(note, ms); /* the computer goes on sending until it hears one of these */ }, on => { if (!over) show({ state: on ? 'ready' : 'away' }); }); })().catch(e => { console.error('pairing', e.name); if (end()) show({ state: 'away' }); });
  return end;
}
/** The computer's side. show({state: 'sending' | 'waiting' | 'busy' | 'down' | 'done' | 'over', got}). Sends again until the headset answers, because it may be asleep on the table. Returns stop(). */
export function send(code, data, show) {
  let stop = () => {}, over = false, timer = 0, wakeUp = () => {}; const end = () => { if (over) return false; over = true; clearTimeout(timer); wakeUp(); stop(); return true; }, nap = ms => new Promise(r => { wakeUp = r; timer = setTimeout(r, ms); });
  (async () => { show({ state: 'sending' }); const s = await secret(code), born = Date.now(); if (over) return; let open; const ready = new Promise(r => { open = r; }); stop = ear(s.place, async text => { const d = await s.open('got', text); if (d && end()) show({ state: 'done', got: Array.isArray(d.got) ? d.got : [] }); }, on => { if (on) open(); }); await Promise.race([ready, nap(8000)]);
    while (!over) { const age = Date.now() - born; if (age > LIFE) { if (end()) show({ state: 'over' }); return; } const why = await post(s.place, await s.seal('keys', data)); if (over) return; show({ state: why || 'waiting', age }); await nap(why === 'busy' ? 30000 : age < 40000 ? 4000 : 10000); } })().catch(e => { console.error('pairing', e.name); if (end()) show({ state: 'down' }); });
  return end;
}
