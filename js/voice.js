// Speaking and being heard. Uses the browser's own speech recognition where there is any, and says so plainly; the words and the level
// stay in memory for this match only. Every failure ends in the same place: the four answer cards, which always work.
import { read, manner } from './voice-sense.js';
const SR = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition || null, now = () => performance.now() / 1000;
/** Asked from a button on the title page, before VR, because a headset browser may not show the question once inside. */
export const mic = {
  state: 'unknown', // unknown | granted | denied | none
  get supported() { return !!SR(); }, get possible() { return !!navigator.mediaDevices?.getUserMedia; },
  async check() { if (!mic.possible) return mic.state = 'none'; try { const p = await navigator.permissions?.query?.({ name: 'microphone' }); if (p) { mic.state = p.state === 'granted' ? 'granted' : p.state === 'denied' ? 'denied' : 'unknown'; p.onchange = () => { mic.state = p.state === 'prompt' ? 'unknown' : p.state; mic.changed?.(); }; } } catch { /* older browsers cannot be asked */ } return mic.state; },
  async ask() { if (!mic.possible) return mic.state = 'none'; try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); for (const t of s.getTracks()) t.stop(); mic.state = 'granted'; } catch (e) { mic.state = e?.name === 'NotFoundError' ? 'none' : 'denied'; } mic.changed?.(); return mic.state; },
};
/** Another recogniser can take over: engine = {ready, start(onPartial), stop() -> Promise<{text, conf}>, abort()}. An on-device model fits here; none is shipped, since the smallest useful one is tens of megabytes. */
let plug = null; export const setEngine = e => { plug = e; };

/** Pieces of a transcript into one. Some Android recognisers send every guess as if it were final ("i", "i just", "i just wanted"), so a piece that repeats the one before and goes on replaces it. */
export function stitch(list) { const o = []; for (const p of list) { const s = String(p || '').trim(); if (!s) continue; const k = s.toLowerCase(), last = o.length ? o[o.length - 1].toLowerCase() : ''; if (last && (k === last || k.startsWith(last + ' '))) o[o.length - 1] = s; else if (last && last.startsWith(k + ' ') && k.includes(' ')) continue; else { const all = o.join(' ').toLowerCase(); if (all && k.startsWith(all + ' ')) { o.length = 0; } o.push(s); } } return o.join(' '); }

export function createVoice(G) {
  let rec = null, ses = null, stream = null, node = null, an = null, buf = null, base = .02, fails = 0, useMeter = true, open = false, lvl = 0, tick = 0, speaking = null, warmed = 0;
  const V = { mic, get mode() { return G.settings.voice === false || fails >= 2 ? 'cards' : plug?.ready ? 'engine' : SR() && mic.state === 'granted' ? 'speech' : 'cards'; }, get listening() { return !!ses && !ses.closing; }, get busy() { return !!ses; }, get level() { return lvl; }, partial: '', why: '', get fails() { return fails; }, setEngine, read, last: null };
  // --- the level meter: moves the bars and tells talking from pauses. How loud somebody is never changes anything in the game, and no sound is kept
  async function meter() { if (!useMeter || an || stream || !mic.possible || mic.state !== 'granted') return; const ctx = G.audio?.ctx; if (!ctx) return; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); if (!ses) return drop(); node = ctx.createMediaStreamSource(stream); an = ctx.createAnalyser(); an.fftSize = 512; node.connect(an); buf = new Float32Array(512); } catch { drop(); useMeter = false; } }
  function drop() { try { node?.disconnect(); } catch {} for (const t of stream?.getTracks?.() || []) t.stop(); stream = node = an = null; lvl = 0; }
  /** The microphone itself opens when the talk button goes down and closes when the answer is in, never in between. */
  V.open = () => { open = true; }; V.close = () => { open = false; V.cancel(); drop(); };

  /** Begin listening. The promise resolves once, with {source:'speech'|'silence'|'error', text, conf, how, why}. */
  V.listen = () => { if (ses) return ses.promise; hush(); let done; const s = ses = { t0: now(), end: 0, text: '', interim: '', conf: 0, err: '', levels: 0, sum: 0, peak: 0, speak: 0, quiet: 0, pauses: 0, lead: -1, closing: false, over: false, promise: null, first: 0, lastWord: 0, kept: '', cs: 0, cn: 0, blanks: 0 }; s.promise = new Promise(r => { done = r; }); s.finish = () => { if (s.over) return; s.over = true; clearTimeout(s.timer); if (ses === s) ses = null; drop(); const r = rec; rec = null; if (r) { r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch {} } V.partial = ''; done(result(s)); };
    V.partial = ''; if (V.mode === 'cards') { s.err = 'cards'; queueMicrotask(s.finish); return s.promise; } if (!an) meter(); s.timer = setTimeout(() => V.stop(), 60000);
    if (plug?.ready) { try { plug.start(t => { V.partial = s.interim = t; }); } catch { s.err = 'engine'; queueMicrotask(s.finish); } return s.promise; }
    hear(s); return s.promise; };
  /** One run of the browser's recogniser. It gives up by itself after a pause, long before a person thinking aloud has finished, so while the button is down a new run picks up where the last one ended. */
  function hear(s) { try { const r = rec = new (SR())(), t0 = now(); let got = false; r.lang = 'en-US'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; s.err = '';
      r.onresult = e => { const fin = [], part = []; let c = 0, n = 0; for (let i = 0; i < e.results.length; i++) { const x = e.results[i], a = x[0]; if (!a) continue; if (x.isFinal) { fin.push(a.transcript); if (a.confidence > 0) { c += a.confidence; n++; } } else part.push(a.transcript); } const f = stitch(fin), all = stitch([...fin, ...part]); s.run = [f, c, n]; s.text = join(s.kept, f); s.interim = all.toLowerCase().startsWith(f.toLowerCase()) ? all.slice(f.length).trim() : stitch(part); s.conf = s.cn + n ? (s.cs + c) / (s.cn + n) : 0; if (all) got = true; if (!s.first) s.first = now(); s.lastWord = now(); V.partial = (s.text + ' ' + s.interim).trim(); if (s.closing && !s.interim) s.finish(); };
      r.onerror = e => { s.err = e.error || 'error'; if (/not-allowed/.test(s.err)) fails = 9; else if (s.err === 'audio-capture' && an) { useMeter = false; drop(); fails += .5; } else if (/network|language/.test(s.err)) fails += 1; }; // some devices give the microphone to one listener only: give up the meter, keep the words
      r.onend = () => { if (s.over || rec !== r) return; if (s.closing || s.err && s.err !== 'no-speech') return s.finish(); s.blanks = got || now() - t0 > 1 ? 0 : s.blanks + 1; if (s.blanks > 2) { if (!s.text && !s.interim) { s.err = 'ended'; fails += .5; } return s.finish(); }
        s.kept = join(s.text, s.interim); if (s.run) { s.cs += s.run[1]; s.cn += s.run[2]; s.run = null; } s.text = s.kept; s.interim = ''; hear(s); }; r.start(); } catch { if (!s.text) { s.err = 'start'; fails += 1; } queueMicrotask(s.finish); } }
  const join = (a, b) => (a + ' ' + b).trim();
  /** Stop and wait briefly for the last words. */
  V.stop = () => { const s = ses; if (!s) return null; if (s.closing) return s.promise; s.closing = true; s.end = now(); clearTimeout(s.timer); s.timer = setTimeout(s.finish, 2600); if (plug?.ready) plug.stop().then(r => { s.text = r?.text || s.interim; s.conf = r?.conf || 0; s.finish(); }).catch(() => { s.err = 'engine'; s.finish(); }); else try { rec?.stop(); } catch { s.finish(); } return s.promise; };
  V.cancel = () => { if (ses) { ses.err = 'aborted'; ses.finish(); } };
  function result(s) { const text = (s.text || s.interim ? (s.text + ' ' + s.interim) : '').trim(), end = s.end || now(), secs = Math.max(.1, end - s.t0), words = text ? text.split(/\s+/).length : 0, live = s.levels > 8 && s.peak > .001; if (text) fails = Math.max(0, fails - 1); const how = words ? manner({ seconds: secs, speaking: live ? s.speak * .033 : Math.max(.6, (s.lastWord || end) - (s.first || s.t0) + .5), pauses: s.pauses, lead: live ? Math.max(0, s.lead) : 0, words }) : null; if (live && s.speak > 12) base += (s.sum / s.speak / 3.2 - base) * .25;
    const source = text ? 'speech' : s.err && s.err !== 'no-speech' ? 'error' : 'silence'; V.why = s.err; return V.last = { source, text, conf: s.conf || (s.text ? .7 : text ? .55 : 0), how, seconds: secs, why: s.err }; }

  // --- the other direction: a caller's voice, if the headset has one of its own. Nothing is sent anywhere for this.
  const syn = globalThis.speechSynthesis, U = globalThis.SpeechSynthesisUtterance; let voices = []; const load = () => { try { voices = (syn?.getVoices() || []).filter(v => /^en/i.test(v.lang) && v.localService !== false); } catch { voices = []; } }; if (syn && U) { load(); syn.addEventListener?.('voiceschanged', load); } const FEM = /female|woman|samantha|victoria|zira|karen|moira|tessa|fiona|susan|hazel|aria|jenny|libby|sonia/i;
  V.say = (text, o = {}) => { if (!syn || !U || G.settings.voices === false || !voices.length) return false; hush(); try { const u = new U(text), f = o.sex === 'f', L = voices.filter(v => FEM.test(v.name) === f), P = L.length ? L : voices; u.voice = P[(o.seed || 0) % P.length]; u.pitch = (f ? 1.12 : .86) + ((o.seed || 0) % 5) * .05; u.rate = o.rate || .98; u.volume = Math.min(1, (G.settings.volume ?? .9) * .9); u.onend = u.onerror = () => { if (speaking === u) speaking = null; }; speaking = u; syn.speak(u); return true; } catch { return false; } };
  const hush = V.hush = () => { try { if (speaking) syn.cancel(); } catch {} speaking = null; }; Object.defineProperty(V, 'talking', { get: () => !!speaking });
  V.update = dt => { if (warmed < 3 && ++warmed === 3) read('honestly i will not hurt anyone, i promise'); if (!ses || !an) { lvl *= .85; return; } if ((tick -= dt) > 0) return; tick = .033; an.getFloatTimeDomainData(buf); let e = 0; for (let i = 0; i < 512; i++) e += buf[i] * buf[i]; const v = Math.sqrt(e / 512), s = ses; lvl = Math.max(v, lvl * .8); s.levels++; s.peak = Math.max(s.peak, v); if (v > Math.max(.006, base * .9)) { if (s.lead < 0) s.lead = now() - s.t0; if (s.quiet > .55 && s.speak > 6) s.pauses++; s.quiet = 0; s.speak++; s.sum += v; } else s.quiet += .033; };
  V.reset = () => { V.cancel(); hush(); V.last = null; V.partial = ''; if (fails < 9) fails = 0; };
  return V;
}
