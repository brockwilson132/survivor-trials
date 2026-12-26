// The title page's panels for getting the keys from a computer to the headset, and the second way of doing it: a scrambled link.
// The first way, a code shown in the headset and typed on the computer, is in minds-pair.js. This one is for when the service it uses cannot be reached.
// The computer scrambles the saved keys in the page and makes two things: a link and a code. The link holds the scrambled keys after the #, a part of an address
// that browsers do not send to the site. The code opens them. They are never shown together, and neither is logged or saved.
//
// How strong: whoever carries the link (Meta, a mail service) or finds it later can try codes on their own machines, as fast as those go. So the code is 10 signs out of 32,
// 50 bits, drawn by crypto.getRandomValues, and each try costs a million rounds of PBKDF2-SHA-256. At a generous 100,000 tries a second it would take
// about 350 years to go through them all. The day's limit is a promise of this page only: somebody with the code and a program of their own could still open an old link.
import { wait, send, plain, group, LEN } from './minds-pair.js';
export const SIGNS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', CODE = 10, DAY = 86400, ROUNDS = 1e6, MARK = '#keys='; // no 0, 1, I or O, which look alike
const VER = 1, enc = new TextEncoder(), dec = new TextDecoder(), C = () => globalThis.crypto;
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const now = () => Math.floor(Date.now() / 1000);
/** What somebody typed, as a code: spaces and dashes do not matter, nor do small letters. */
export const tidy = s => String(s || '').toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g, '').slice(0, CODE);
export const newCode = () => Array.from(C().getRandomValues(new Uint8Array(CODE)), b => SIGNS[b & 31]).join(''); // 256 is a whole number of 32s, so every sign is equally likely
async function lock(code, salt, use) { const k = await C().subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']); return C().subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, k, { name: 'AES-GCM', length: 256 }, false, [use]); }

/** data: any plain object. Layout: version 1, time 4, salt 16, iv 12, then the scrambled part. The version and time are vouched for by the seal, so nobody can make an old link young. */
export async function pack(data, code, at = now()) {
  const head = new Uint8Array(33), v = new DataView(head.buffer); head[0] = VER; v.setUint32(1, at); C().getRandomValues(head.subarray(5)); const key = await lock(code, head.slice(5, 21), 'encrypt');
  const body = new Uint8Array(await C().subtle.encrypt({ name: 'AES-GCM', iv: head.slice(21, 33), additionalData: head.slice(0, 5) }, key, enc.encode(JSON.stringify(data)))), all = new Uint8Array(33 + body.length); all.set(head); all.set(body, 33); return b64(all);
}
/** Is this something we could open? '' when it is, otherwise why not, before anybody types a code. */
export function wrong(text, at = now()) { let u; try { u = un64(text); } catch { return 'broken'; } if (u.length < 50 || u[0] !== VER) return 'broken'; const age = at - new DataView(u.buffer).getUint32(1); return age > DAY || age < -DAY ? 'old' : ''; }
/** {ok, data, why: 'old' | 'broken' | 'code'} */
export async function unpack(text, code, at = now()) {
  const why = wrong(text, at); if (why) return { ok: false, why }; const u = un64(text);
  try { const key = await lock(code, u.slice(5, 21), 'decrypt'), b = await C().subtle.decrypt({ name: 'AES-GCM', iv: u.slice(21, 33), additionalData: u.slice(0, 5) }, key, u.slice(33)); return { ok: true, data: JSON.parse(dec.decode(b)) }; } catch { return { ok: false, why: 'code' }; }
}
/** The scrambled part of a link or an address, or ''. */
export const found = s => String(s || '').match(/#keys=([\w-]{40,8000})/)?.[1] || '';
export const linkFor = packed => location.origin + location.pathname + MARK + packed;
/** Meta's own page for sending an address to a headset (developers.meta.com/horizon/documentation/web/web-launch). */
export const metaFor = link => 'https://www.oculus.com/open_url/?url=' + encodeURIComponent(link);

/**
 * The two panels on the title page. aiKey: from minds-api.js. saved(services): called when keys have arrived.
 * Everything secret is in variables here that are emptied as soon as they have been used.
 */
export function wire({ aiKey, NAMES, saved }) {
  const $ = i => document.getElementById(i), quest = /OculusBrowser/.test(navigator.userAgent), say = $('say'), able = !!C()?.subtle; let halt = null, link = '', waiting = '', typed = '', busy = false;
  // --- the first way, on the computer: type the code from the headset
  const names = got => got.map(s => NAMES[s] || s).join(', ').replace(/, ([^,]*)$/, ' and $1'), tellOut = s => { $('pairmsg').textContent = s; };
  const quit = () => { halt?.(); halt = null; $('paircode').value = ''; $('pairgo').disabled = false; };
  $('aisend').onclick = () => { stop(); say.classList.add('keys'); step(3); tellOut(''); $('more').scrollTop = 0; $('paircode').focus(); };
  $('paircode').oninput = e => { const v = $('paircode').value, p = plain(v); if (e.inputType !== 'deleteContentBackward') $('paircode').value = group(p); tellOut(/[01IO]/i.test(v) ? 'The code never has 0, 1, I or O in it.' : ''); };
  $('pairform').onsubmit = e => { e.preventDefault(); const code = plain($('paircode').value); if (code.length < LEN) return tellOut(`The code has ${LEN} letters and numbers.`); quit(); $('pairgo').disabled = true; halt = send(code, aiKey.out(), o => { if (['done', 'over', 'down'].includes(o.state)) $('pairgo').disabled = false; if (o.state === 'done') { quit(); tellOut(o.got.length ? `The headset has them: ${names(o.got)}. You can play there now.` : 'The headset answered, but could not keep the keys.'); } else tellOut({ sending: 'Scrambling your keys…', waiting: o.age < 25000 ? 'Sent. Waiting for the headset to answer…' : 'No answer yet. Put the headset on and leave the code showing. If the code there is different, stop and type it again.', busy: 'The service that carries them is busy. Trying again…', down: 'The service that carries them (ntfy.sh) cannot be reached. Trying again. You can use a link instead.', over: 'Ten minutes are over. Get a new code on the headset.' }[o.state]); }); };
  for (const i of ['aibox', 'pairform']) $(i).addEventListener('keydown', e => e.stopPropagation()); // typing here is not playing: M would turn the microphone off
  $('pairstop').onclick = () => stop();
  // --- the first way, on the headset: one button, and nothing to type
  const get = () => { stop(); $('aibox').hidden = true; say.classList.add('keys', 'code'); $('inbox').hidden = false; $('pad').hidden = true; $('incode').hidden = false; $('incode').className = 'big'; $('innew').hidden = true; $('inno').textContent = 'Not now'; tell('Making a code…'); $('incode').textContent = ''; $('more').scrollTop = 0; let ever = false;
    halt?.(); halt = wait({ show: o => { if (o.code) $('incode').textContent = group(o.code); if (o.state === 'ready') ever = true; if (o.state === 'over') { halt = null; $('incode').textContent = ''; $('innew').hidden = false; return tell('That code has run out.'); } tell(o.state === 'away' ? ever ? 'The connection dropped. Trying again. Keep this page open.' : 'Cannot reach the service that carries the keys (ntfy.sh). Trying again. Check the Wi-Fi.' : 'On your computer, open the game, choose Send to my headset, and type this code. It works once, for ten minutes.'); }, take: d => { const got = aiKey.take(d); halt = null; shut(); $('aibox').hidden = false; saved(got); return got; } }); };
  $('aiget').onclick = $('innew').onclick = get;
  // --- the second way, on the computer: first the code, then, with the code gone from the screen, the link
  const step = n => { $('outbox').hidden = !n; $('aibox').hidden = !!n; for (const i of [1, 2, 3]) $('out' + i).hidden = n !== i; }, stop = () => { quit(); link = ''; $('outcode').textContent = ''; $('outmsg').textContent = ''; step(0); };
  const show = () => { $('aisend').hidden = quest || !able || !aiKey.has; $('aiget').hidden = !quest || !able; $('aiget').textContent = aiKey.has ? 'Get keys again' : 'Get keys from my computer'; };
  $('pairlink').onclick = async () => { if (busy) return; busy = true; quit(); const was = $('pairlink').textContent; $('pairlink').textContent = 'Scrambling…'; const code = newCode(); try { link = linkFor(await pack(aiKey.out(), code)); $('outcode').textContent = code.slice(0, 5) + ' ' + code.slice(5); step(1); $('more').scrollTop = 0; } finally { busy = false; $('pairlink').textContent = was; } };
  $('outnext').onclick = () => { $('outcode').textContent = ''; step(2); }; $('outstop').onclick = $('outdone').onclick = stop;
  $('outmeta').onclick = () => { if (!link) return; open(metaFor(link), '_blank', 'noopener,noreferrer'); $('outmsg').textContent = 'On Meta’s page, pick your headset. Then put it on: the game should be open and asking for the code. If it does not ask, use the link instead.'; };
  $('outcopy').onclick = async () => { if (!link) return; try { await navigator.clipboard.writeText(link); $('outmsg').textContent = 'Copied. Email it to yourself, and open that email in the headset’s browser. Do not write the code in the same email.'; } catch { $('outmsg').textContent = 'This browser would not copy the link. Use Send with Meta.'; } };
  // --- on the headset
  const slots = () => { $('incode').textContent = Array.from({ length: CODE }, (_, i) => typed[i] || '•').join('').replace(/^(.{5})/, '$1 '); }, tell = s => { $('inmsg').textContent = s; };
  const shut = () => { halt?.(); halt = null; waiting = typed = ''; $('incode').textContent = ''; $('inbox').hidden = true; say.classList.remove('code'); };
  function offer(text) { if (!text) return false; const why = able ? wrong(text) : 'broken'; stop(); $('aibox').hidden = true; say.classList.add('keys', 'code'); $('inbox').hidden = false; $('innew').hidden = true; $('incode').className = ''; typed = ''; waiting = why ? '' : text; $('pad').hidden = !!why; $('incode').hidden = !!why; $('inmsg').textContent = why === 'old' ? 'This link is more than a day old, so it has stopped working. Make a new one on your computer.' : why ? 'Part of this link is missing. Send it again from your computer.' : 'Your keys are here. Enter the code from your computer.'; $('inno').textContent = why ? 'Close' : 'Not now'; slots(); return true; }
  async function press(c) { if (busy || !waiting) return; if (c === '<') typed = typed.slice(0, -1); else typed = tidy(typed + c); slots(); if (typed.length < CODE) return; busy = true; tell('Opening…'); await new Promise(r => setTimeout(r, 30)); const r = await unpack(waiting, typed); busy = false;
    if (!r.ok) { typed = ''; slots(); return tell(r.why === 'old' ? 'This link has just run out. Make a new one on your computer.' : 'That code does not open it. Check it and try again.'); } const got = aiKey.take(r.data); shut(); $('aibox').hidden = false; saved(got); }
  for (const c of [...SIGNS, '<']) { const b = document.createElement('button'); b.type = 'button'; b.textContent = c === '<' ? 'Delete' : c; b.onclick = () => press(c); if (c === '<') b.className = 'del'; $('pad').append(b); }
  addEventListener('keydown', e => { if ($('inbox').hidden || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Backspace') press('<'); else if (e.key.length === 1 && tidy(e.key)) press(e.key); else return; e.preventDefault(); e.stopImmediatePropagation(); }, true); // before the game hears it
  $('inno').onclick = () => { shut(); $('aibox').hidden = false; };
  /** The address is cleaned before anything else happens, so the link is not left in the address bar or carried along. */
  const look = () => { const t = found(location.hash); if (location.hash.startsWith(MARK)) { history.replaceState(null, '', location.pathname + location.search); offer(t || 'x'); } }; addEventListener('hashchange', look); look(); show();
  return { show, offer, close: stop, get open() { return !$('inbox').hidden || !$('outbox').hidden; } };
}
