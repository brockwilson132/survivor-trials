// Getting the keys to the headset with nothing to type there: the headset shows a code, the player types it on their computer, and the keys arrive.
// The site is only files, so the two browsers meet at a Piping Server (github.com/nwtgck/piping-server): whatever is sent to an address there goes straight to whoever is asking for that address.
// It is made for passing things between devices, web pages may use it, it needs no account and it stores nothing. It never learns the code, so all it could read is a jumble.
// Two of them are used at once, so that one may be down. Not ntfy.sh, which turns away web pages on other sites, and not the public MQTT brokers, which ask not to be sent keys.
//
// How strong: the code is 12 signs out of 32, 60 bits, made on the headset for one use and good for ten minutes. Both the place to meet and the key that scrambles come out of the same
// slow sum, a million rounds of PBKDF2-SHA-256, by separate HKDF names. A quick hash of the code for the place would have let anybody who sees it try codes a million times faster.
// At a generous 100,000 tries a second all the codes take about 365,000 years. The messages are sealed with AES-GCM and say which way they go, so one cannot be passed off as the other.
import { SIGNS } from './minds-send.js';
export const LEN = 12, LIFE = 600e3, HOSTS = ['https://ppng.io/', 'https://piping.onrender.com/'], ROUNDS = 1e6; // milliseconds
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
const nap = (ms, c) => new Promise(r => { const t = setTimeout(r, ms); c?.signal.addEventListener('abort', () => { clearTimeout(t); r(); }); }), name = h => new URL(h).host, PLAIN = { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' };
/** One request that is given up after a while. {ok, why, text()}: why is '', 'late' (we stopped waiting), or what went wrong in words. */
async function call(url, ms, stop, o = {}) {
  const c = new AbortController(), quit = () => c.abort(); let late = false; const t = setTimeout(() => { late = true; c.abort(); }, ms), end = () => { clearTimeout(t); stop?.signal.removeEventListener('abort', quit); }, lost = () => late ? 'late' : 'no connection'; stop?.signal.addEventListener('abort', quit); if (stop?.signal.aborted) c.abort();
  try { const r = await fetch(url, { ...PLAIN, ...o, signal: c.signal }); if (!r.ok) { end(); return { ok: false, status: r.status, why: 'answered with error ' + r.status }; } return { ok: true, why: '', /** null when it was cut off */ async text() { try { return await r.text(); } catch { return null; } finally { end(); } } }; } catch { end(); return { ok: false, status: 0, why: lost() }; }
}
/** What is wrong with every meeting place, or '' while one of them works or nothing is known yet. */
const board = change => { const W = HOSTS.map(() => null); return { set(i, why) { if (W[i] !== why) { W[i] = why; change(); } }, get why() { return W.some(Boolean) && !W.includes('') ? globalThis.navigator?.onLine === false ? 'this device is offline' : HOSTS.map((h, i) => W[i] && `${name(h)} ${W[i] === 'no connection' ? 'cannot be reached' : W[i]}`).filter(Boolean).join(', ') : ''; }, get up() { return W.some(w => w === ''); } }; };
/** Hears everything said at a place. It asks again by itself, also after the headset has slept. on(text); state(true when connected, why). */
function ear(place, on, state) {
  const all = new AbortController(), B = board(() => { if (!all.signal.aborted && (B.up || B.why)) state(B.up, B.why); }); let turn = new AbortController(), last = Date.now(); const again = () => { const t = turn; turn = new AbortController(); t.abort(); };
  const T = setInterval(() => { const now = Date.now(); if (now - last > 6000) again(); last = now; }, 2000), wake = () => { if (!document.hidden) again(); }; document.addEventListener('visibilitychange', wake); all.signal.addEventListener('abort', () => { clearInterval(T); document.removeEventListener('visibilitychange', wake); turn.abort(); });
  HOSTS.forEach(async (h, i) => { let known = false; while (!all.signal.aborted) { const t = turn;
    if (!known) { const v = await call(h + 'version', 20000, t); if (t !== turn || all.signal.aborted) continue; B.set(i, v.why === 'late' ? 'does not answer' : v.why); if (!v.ok) { await nap(4000, t); continue; } await v.text(); known = true; } // asking for a message says nothing until there is one, so first see whether anybody is there
    const r = await call(h + place, 50000, t); if (r.ok) { const s = await r.text(); if (s && !all.signal.aborted) on(s); await nap(200, t); } else if (r.status === 400) await nap(1500, t); /* our own last request is not quite gone */ else if (r.why !== 'late' && t === turn) { known = false; await nap(1500, t); } } });
  return () => all.abort();
}
/** Leaves a message at every meeting place, again and again until told to stop, because it can be handed to a headset that has just gone to sleep. make() -> the message. */
function mouth(place, make, stop, B, rest) { HOSTS.forEach(async (h, i) => { while (!stop.signal.aborted) { const r = await call(h + place, 45000, stop, { method: 'POST', body: await make() }); if (stop.signal.aborted) return; if (r.ok || r.status !== 400) B?.set(i, r.why === 'late' ? 'does not answer' : r.why); if (r.ok) await r.text(); /* ends when somebody has taken it */ await nap(r.ok ? rest() : 4000, stop); } }); }

/** The headset's side. show({state: 'code' | 'ready' | 'away' | 'over', code, why}); take(data) -> names of what arrived, called once. Returns stop(). */
export function wait({ show, take }) {
  let stop = () => {}, over = false; const end = () => { if (over) return false; over = true; clearInterval(T); stop(); return true; }, born = Date.now(), T = setInterval(() => { if (Date.now() - born > LIFE && end()) show({ state: 'over' }); }, 1000); // by the clock on the wall, so a headset that has slept does not come back to an old code
  (async () => { const code = makeCode(); show({ state: 'code', code }); const s = await secret(code); if (over) return; stop = ear(s.place, async text => { const d = await s.open('keys', text); if (!d || !end()) return; const got = take(d), c = new AbortController(); setTimeout(() => c.abort(), 25000); mouth(s.place + '-back', () => s.seal('got', { got }), c, null, () => 3000); /* the computer goes on sending until it hears one of these */ }, (on, why) => { if (!over) show({ state: on ? 'ready' : 'away', why }); }); })().catch(e => { console.error('pairing', e.name); if (end()) show({ state: 'away', why: '' }); });
  return end;
}
/** The computer's side. show({state: 'sending' | 'waiting' | 'down' | 'done' | 'over', got, why}). Sends again until the headset answers, because it may be asleep on the table. Returns stop(). */
export function send(code, data, show) {
  const c = new AbortController(), born = Date.now(); let over = false, stop = () => {}, T = 0; const age = () => Date.now() - born, end = () => { if (over) return false; over = true; clearInterval(T); c.abort(); stop(); return true; };
  (async () => { show({ state: 'sending' }); const s = await secret(code); if (over) return; const tell = () => { if (over) return; if (age() > LIFE) { if (end()) show({ state: 'over' }); return; } if (B.up) show({ state: 'waiting', age: age() }); else if (B.why) show({ state: 'down', why: B.why }); }, B = board(tell); T = setInterval(tell, 2000);
    stop = ear(s.place + '-back', async text => { const d = await s.open('got', text); if (d && end()) show({ state: 'done', got: Array.isArray(d.got) ? d.got : [] }); }, () => {}); mouth(s.place, () => s.seal('keys', data), c, B, () => age() < 40000 ? 4000 : 10000); })().catch(e => { console.error('pairing', e.name); if (end()) show({ state: 'down', why: 'something went wrong on this page' }); });
  return end;
}
