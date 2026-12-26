// Listening without a button. The microphone opens by itself while the player is close to somebody and facing them, or has been asked something,
// and closes again when they are not. This file decides when to listen, when a turn is over, and whether what was heard was the player talking to
// that person at all: a television, other people in the room, noise and the game's own voices are thrown away here and never reach anybody.
import { read, tidy, names } from './voice-sense.js';
export const EARS = { rest: 1.4, echo: 9, what: 18, mend: 75, tap: .42 };
const NOISE = /^(um+|uh+|er+|erm|hmm+|mm+|mhm|ah+|oh+|ha(ha)*|huh|hm|the|a|and|to|of|in|it|is|so|but|or|i|you|we|he|that|this)$/;
const HARM = /^(rob|warn|split|hunt|rude|giveup)$/;
const plain = s => String(s || '').toLowerCase().replace(/\u2019/g, "'").replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);

/** Did the microphone only pick up something the game itself has just said? */
export function echoes(text, lines) { const w = plain(text); if (w.length < 2) return false; for (const l of lines) { const have = new Set(plain(l)); if (have.size < 2) continue; let k = 0, two = 0; const L = ' ' + plain(l).join(' ') + ' '; for (let i = 0; i < w.length; i++) { if (have.has(w[i])) k++; if (i && L.includes(' ' + w[i - 1] + ' ' + w[i] + ' ')) two++; } if (k / w.length >= .75 && two / (w.length - 1) >= .5) return true; } return false; }

/**
 * What to do with something that was heard. 'take' it as said to that person, let them ask 'what', or 'ignore' it.
 * o: { conf (0 when the recogniser gives none), guess (only a guess, never confirmed), engaged (you are already talking), asked (they are waiting for an answer),
 *      about, self, intent(text) -> {id}, stage (a question is up and everybody is waiting for you), faint (much weaker than the player's own voice), lines (what the game said lately) }
 * Words that would hurt somebody, end a deal or insult them need to be heard well. When in doubt, nothing happens.
 */
export function judge(text, o = {}) {
  const t = tidy(text).t, w = t.split(' ').filter(x => /[a-z]/.test(x)), n = w.length; if (!n || w.every(x => NOISE.test(x)) && !(o.engaged && /^(so|huh|is it|i do)$/.test(t))) return 'ignore'; if (echoes(text, o.lines || [])) return 'ignore';
  const p = ' ' + t + ' ', conf = o.conf > 0 ? o.conf : .7, rd = read(text, { self: o.self, about: o.about, wants: o.asked || undefined, conf }), id = o.intent?.(text)?.id || null, named = names(p, { self: o.self }).length > 0;
  const toYou = named || /\b(you|your|yours|you're|hey|hello|hi|hiya|please|sorry|thanks|thank)\b/.test(t), own = /\b(i|i'm|me|my|we|us|our|let's)\b/.test(t), short = /^(yes|yeah|yep|no|nope|okay|ok|sure|maybe|never|deal|fine|please|sorry|thanks|bye|goodbye|run|wait|stop|hide|help|why|who|where|when|what|how|really|nothing|nobody|north|south|east|west)\b/.test(t) && n < 5, known = id && id !== 'silent' && id !== 'person';
  const harm = HARM.test(id || '') || rd.threats.length > 0;
  if (conf < .38 || !rd.clear && !known && !short) return o.engaged && !o.faint && n > 1 ? 'what' : 'ignore';
  if (harm && (conf < .62 || o.guess || o.faint)) return o.engaged && !o.faint ? 'what' : 'ignore';
  if (o.faint && !(named && known)) return 'ignore';
  if (o.asked) return n > (o.stage ? 60 : 18) && !own && !toYou ? 'ignore' : 'take';
  if (o.engaged) return toYou || own || n < 14 ? 'take' : 'ignore'; // a long speech with nobody in it is somebody else's
  if (toYou || known || own && n > 2) return 'take';
  return o.front && n > 1 ? conf >= .6 && !o.guess && n > 2 ? 'take' : 'what' : 'ignore'; // said to somebody's face from a step or two away: it is meant for them even with no "you" in it
}
/** Somebody called by name at the start: "Clive, come here", "hey Dorota". Not "Clive is dead" and not "have you seen Clive". */
export function called(text, self) { const t = tidy(text).t.replace(/,/g, ' ').replace(/\s+/g, ' ').trim(), m = t.match(/^((hey|hi|hello|oi|listen|okay|ok|so|well|right|sorry|excuse me|psst|good (morning|evening)) )*/)[0], p = ' ' + t.slice(m.length) + ' ', x = names(p, { self })[0]; if (!x || x.at > 1) return null; const rest = p.trim().split(' ').slice(1).join(' '); return /^((\w+ )?(is|was|are|were|has|had|died|said|says|told|wants?|went|did|does|will|would|can not|and (i|me)|looks?|seems?|killed|hates?|likes?)\b)/.test(rest) && !/^(is|was|are|did|does|will|would) (it|that|this|there|he|she|they|you|the)\b/.test(rest) ? null : x.id; }

/**
 * One microphone for everybody who may be spoken to. A place where the player can talk hands over, every frame it is open, an object:
 * { key, pause (seconds of silence that end a turn), judge: {...}, start() first word heard, take(result) , what() , drop() ignored }. The first one that wants it gets it.
 */
export function createEars(G, V) {
  const asks = []; let cur = null, run = 0, idle = 0, clock = 0, mended = 0, t0 = -9, taps = 0, was = false, wait = 0;
  const E = { state: 'off', get who() { return cur; }, get free() { return G.settings.talk !== 'hold' && V.mode !== 'cards'; }, get muted() { return G.settings.voice === false; }, add: f => asks.push(f),
    /** Off and on again: the microphone is let go at once. */
    mute(on = !E.muted) { G.settings.voice = on ? false : true; G.saveSettings?.(); E.stop(); if (!on) V.mic.check?.(); G.ui?.toast?.(on ? `Microphone off. Press ${G.input?.xr ? 'X twice' : 'M'} to turn it on` : V.mode === 'cards' ? `No microphone here. ${G.input?.xr ? 'Hold X' : 'Press T'} to pick something to say` : 'Microphone on', { icon: 'mic', seconds: 3 }); },
    stop() { run++; cur = null; E.state = 'off'; if (V.auto) V.cancel(); V.keep(false); } };
  async function open(w) { const id = ++run; cur = w; E.state = 'open'; V.keep(true); const r = await V.listen({ auto: true }); if (id !== run) return; const k = cur || w; cur = null; E.state = 'off'; if (r.source === 'error') wait = .8; if (r.source !== 'speech') return k.drop?.(r);
    const v = judge(r.text, { ...k.judge?.(r), conf: r.sure, guess: r.guess, faint: r.faint, lines: V.lately(EARS.echo) }); E.last = { text: r.text, verdict: v }; if (v === 'take') { V.own(r); k.take(r); } else if (v === 'what') k.what?.(r); else k.drop?.(r); }
  let beat = 0; const now = () => performance.now(), guard = globalThis.setInterval?.(() => { if ((cur || V.kept) && (G.paused || globalThis.document?.hidden || now() - beat > 3000)) E.stop(); }, 250); guard?.unref?.(); // paused, headset off, or the game has stopped: nobody is listening
  E.update = dt => {
    beat = now(); clock += dt; wait -= dt;
    { const I = G.input, d = !!I?.keys?.has?.('KeyM') || !!I?.xr && !!I.hands?.left?.down?.a, key = !!I?.keys?.has?.('KeyM'); if (d && !was) { if (key || clock - t0 < EARS.tap) { if (key || taps) E.mute(); taps = 0; t0 = -9; } else { taps = 1; t0 = clock; } } if (d && taps && clock - t0 > .3) taps = 0; was = d; }
    if (V.fails >= 2 && V.fails < 9 && (mended += dt) > EARS.mend) { mended = 0; V.mend(); } // a dropped connection should not end talking for the whole match
    let w = null; if (E.free && !G.paused) for (const f of asks) if (w = f()) break;
    if (!w && cur && E.state === 'open' && V.turn?.first) { E.state = 'hear'; cur.start?.(); } // you turned away in the middle of a sentence
    if (!w) { if (cur) { if (E.state === 'open') { idle += dt; if (idle > .5) E.stop(); } else if ((idle += dt) > 6) E.stop(); } else if (V.kept && (idle += dt) > EARS.rest) V.keep(false); if (E.state !== 'hear') return; } else idle = 0;
    if (cur && w && E.state === 'open' && w.key !== cur.key) cur = w; else if (cur && w && w.key === cur.key) cur = { ...w, judge: w.judge };
    const s = V.turn; if (cur && s?.auto) {
      if (!s.first && V.gameTalks) { run++; cur = null; E.state = 'off'; V.cancel(); return; } // it would only hear the game
      if (s.first && E.state === 'open') { E.state = 'hear'; cur.start?.(); }
      if (s.first && !s.closing) { const still = s.now - s.last, p = cur.pause || 1.2; if (still > p && (!s.voiced || still > p * 2.5) || s.now - s.first > 45) V.stop(); } return; }
    if (cur && !V.busy) { cur = null; E.state = 'off'; } if (w && !V.busy && !V.gameTalks && wait <= 0) open(w); };
  E.reset = () => { E.stop(); idle = clock = mended = wait = 0; t0 = -9; taps = 0; E.last = null; };
  return E;
}
