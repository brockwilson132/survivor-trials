// Talking with the coach. At supper, when the scores are read, backstage and in the launch room you can say anything to them, the same way you talk to anybody:
// face them and speak, or hold X (T on a keyboard). An AI answers when there is a key; otherwise written lines do, and nobody ever waits long. Now and then they start.
// A plan the two of you settle on is kept with the match: the coach asks a sponsor for something that fits it, and help sent while you are dying fits it too.
// What they know and the written lines are in show-mentor-words.js, the person in the room is show-coach.js, their set lines are in show-draw.js.
import { line } from './minds-api.js';
import { read } from './voice-sense.js';
import { called } from './voice-ears.js';
import { breaths } from './rivals-lives.js';
import { PLANS, RULES, SCHEMA, note, parse, written, opening, phrases, topic, mentioned } from './show-mentor-words.js';
const NEAR = { supper: 3.4, scores: 4.5, wings: 2.8, launch: 4 }, WAIT = { say: 7000, launch: 4000, first: 4 }, HOLD = 11, TIPS = 2, CALLS = 60; // metres; how long an AI may take; seconds they wait after asking you something; warnings about people; questions to an AI in one match

export function createMentor(G, S) {
  const me = () => G.player?.actor, fresh = () => ({ plan: null, view: '', log: [], last: '', asked: false, tries: 0, given: 0, tips: 0 }); let st = fresh(), clock = 0, queue = [], until = 0, thinking = 0, turn = 0, wants = null, wantT = -99, heardT = -99, ready = null, pend = null, facing = false, faced = 0, card = null, page = 0, own = false, calls = 0, stage = null, ask = null, whatT = -99, own_ = null, next = 0;
  const key = { coach: true, get short() { return S.draw?.coach?.name.split(' ')[0] || 'your coach'; } };
  const M = { key, get plan() { return st.plan; }, get facing() { return facing && faced > .25; }, get log() { return st.log; }, last: null, stats: { asked: 0, ok: 0, usd: 0, by: {}, why: {} },
    /** Are they in the room and free to talk? */
    get open() { const k = S.pre?.stage; return !!NEAR[k] && !!S.pre.active && !!S.coach?.on && !!S.draw?.coach && !S.talk?.on && !G.paused && !(k === 'launch' && S.scenes?.locked); },
    /** Set lines, other people and the clock wait for this. */
    get busy() { return !!pend || thinking > 0 || queue.length > 0 || clock < until || !!card || S.ears?.state === 'hear' && S.ears.who?.key === key || !!wants && clock - wantT < HOLD && M.open || clock - heardT < 5; } };

  // --- saying it
  function say(text, asks) { queue = []; let t = 0; const L = []; for (const b of breaths(text, 130)) L.push(b); for (const b of L) { queue.push([clock + t, b]); t += .9 + b.length * .068; } until = clock + t; st.last = text; keep('you', text); wants = asks || null; wantT = clock + t; if (wants && S.ears?.free === false) queue.push([clock + t, null]); return t; }
  const keep = (who, s) => { st.log.push([who, s]); if (st.log.length > 14) st.log.shift(); };
  /** Everything else the coach says before the match goes through show-draw.js, and they should remember saying it. */
  M.said = s => { if (own || !S.pre?.active) return; keep('you', s); until = Math.max(until, clock + .9 + s.length * .068); };
  function settle(a) { if (a.view) st.view = a.view; if (!a.agreed || !PLANS[a.plan]) return; const text = (a.words || PLANS[a.plan].say).replace(/^(i|we|you)('?ll| will)? /i, ''); st.plan = { kind: a.plan, text: text[0].toLowerCase() + text.slice(1) }; G.ui?.toast?.('Your plan: ' + st.plan.text, { icon: 'yes', col: '#8cc070', seconds: 6 }); }

  // --- the AI, if there is one
  M.can = () => G.settings?.ai !== false && calls < CALLS && line.ready(true);
  async function think(o) { if (!M.can()) return null; own_ = line.choose(own_, true); if (!own_) return null; calls++; const s = M.stats; s.asked++; const r = await line.ask({ model: own_, system: RULES, user: note(G, S, st, o), schema: SCHEMA, tokens: 230, wait: S.pre.stage === 'launch' ? WAIT.launch : WAIT.say, read: parse }); s.usd += r.usd; s.by[own_.id] = (s.by[own_.id] || 0) + 1; if (!r.ok) { s.why[r.why] = (s.why[r.why] || 0) + 1; return null; } s.ok++; return r.value; }
  const own1 = () => ({ st, S, G });

  /** The player said this to the coach. Speech, the button and the written phrases all come in here. */
  M.hear = async (text, how = null, conf = 1) => {
    if (!M.open || !text) return null; const id = ++turn, asked = wants, k = S.pre.stage; queue = []; until = 0; pend = ready = null; wants = null; heardT = clock; const rd = read(text, { self: me()?.rosterId, conf }), words = rd.text || text; let a = null; thinking++; try { a = await think({ text: words }); } finally { thinking--; } if (id !== turn || !M.open || S.pre.stage !== k) return null; keep('them', words);
    if (a) a.asks = /\?$/.test(a.say) ? { kind: 'open', plan: a.plan && !a.agreed ? a.plan : null } : null; else a = written(words, { ...own1(), asked, clear: rd.clear !== false, tip: () => st.tips < TIPS && ++st.tips ? S.draw.tip()?.line : null }); settle(a); heardT = clock; say(a.say, a.asks); M.last = { text: words, line: a.say, plan: st.plan }; G.events.emit('talked', { coach: true, text: words, line: a.say }); return M.last; };

  /** Think of something to open with before it is needed, so that nobody notices the wait. */
  M.prepare = kind => { const o = ready = { kind, done: !M.can(), a: null }; if (!o.done) think({ kind }).then(a => { o.a = a; o.done = true; }); };
  /** They speak first. kind: night1, night2, score, wings, launch. fallback: the line for when there is nothing better. */
  M.first = (kind, fallback) => { if (!M.open) { if (fallback) S.draw?.say?.(fallback); return; } if (ready?.kind !== kind) M.prepare(kind); pend = { kind, fallback, until: clock + WAIT.first }; };
  function speakFirst() { const a = ready?.a, p = pend; pend = ready = null; const o = a ? { ...a, asks: /\?$/.test(a.say) ? { kind: a.plan ? 'offer' : 'plan', plan: a.plan } : null } : opening(p.kind, { ...own1(), fallback: p.fallback }); if (!o.say) return; settle(o); say(o.say, o.asks); }

  // --- being spoken to: the same three ways as with everybody else (voice-ears.js, the button, the phrases)
  const f = new G.THREE.Vector3(), p0 = new G.THREE.Vector3();
  function look(dt) { const was = facing, k = S.pre?.stage; facing = false; if (M.open) { const q = S.coach.body.root.position, P = me()?.pos; if (P) { G.camera.getWorldDirection(f).setY(0).normalize(); p0.set(q.x - P.x, 0, q.z - P.z); const d = p0.length(), on = clock - Math.max(wantT, heardT) < 22 && st.log.length > 0, at = d < .35 ? 1 : p0.dot(f) / d; facing = d < NEAR[k] + (on ? 1.2 : 0) && at > (on ? .75 : .86);
        // at the table people sit close together: whoever you look at most directly is meant
        if (facing) for (const r of G.rivals?.list || []) { if (!r.practice || r.hidden) continue; const x = r.pos.x - P.x, z = r.pos.z - P.z, n = Math.hypot(x, z); if (n < 4.5 && (x * f.x + z * f.z) / n > at + (on ? .06 : .01)) { facing = false; break; } } } } faced = facing ? was ? faced + dt : 0 : 0; }
  M.hands = () => !M.facing || card || G.ui?.choosing || S.voice?.gameTalks ? null : { key, pause: 1.25, judge: () => ({ engaged: clock - Math.max(wantT, heardT) < 22, asked: wants ? wants.plan ? 'yesno' : 'open' : null, self: me()?.rosterId, intent: t => { const id = topic(t) || mentioned(t); return id ? { id } : null; } }), start() { heardT = clock; }, what() { if (clock - whatT < 18) return; whatT = clock; say('Say that again.', wants); }, take(a) { const id = called(a.text, me()?.rosterId), x = id && S.pre.stage !== 'launch' && G.rivals?.list.find(r => r.id === id && r.practice && r.pos.distanceTo(me().pos) < 4.5); if (x) G.rivals.free.hear(x, a.text, { ...a.how, by: 'voice' }, a.conf); else M.hear(a.text, { ...a.how, by: 'voice' }, a.conf); } };
  /** A few things worth saying, for whoever has no microphone. */
  M.cards = () => { if (G.ui?.choosing || !M.open) return; const c = card = {}, L = phrases({ ...own1(), asked: wants }, page), title = wants ? st.last : 'What do you say?'; heardT = clock; const o = G.ui?.choose?.({ who: S.draw.coach.name, icon: 'person', title: title.length > 90 ? breaths(title).at(-1) : title, seconds: 14, pos: S.coach.body.root.position, options: [...L.map((label, i) => ({ id: 's' + i, label })), { id: 'more', label: 'Something else', icon: 'again' }], onPick: id => { if (card !== c) return; card = null; if (!id) { wants = null; page = 0; return; } if (id === 'more') { page++; return M.cards(); } page = 0; M.hear(L[+id.slice(1)], { by: 'card' }); } }); if (!o) card = null; else c.cancel = o.cancel; };

  // --- in the match
  /** What goes in a tin beside what saves you: something for the plan. Never instead of the first thing in it. */
  M.fit = (items, level) => { const p = st.plan && PLANS[st.plan.kind], defs = G.items?.defs || {}; if (!p || !level) return items; const x = p.gift.filter(i => defs[i] && !items.includes(i)); if (!x.length) return items; const o = items.slice(0, 2); o.push(x[st.given++ % x.length]); return o; };
  /** Once a match the coach goes to a sponsor for you, and gets what fits the plan if anybody cares enough. */
  function errand() { const a = me(); if (st.asked || !st.plan || !a?.alive || a.sleeping || G.match.clock < next || S.toll?.reading || S.giftNear?.()) return; const p = PLANS[st.plan.kind], defs = G.items?.defs || {}, x = p.gift.find(i => defs[i] && !(a.inv?.[i] > 0)); if (!x) { st.asked = true; return; }
    const d = S.backers.favour([x], b => [`${S.draw.coach.name} would not leave until we sent this.`, p.note]); if (d) { st.asked = true; S.draw.say('Look up. That is for what we said. Now do it.'); } else { next = G.match.clock + 240; if (d === null && ++st.tries > 1) { st.asked = true; S.draw.say('I have asked everybody. Nobody will pay for you yet. Give them a reason.'); } } }

  function leave() { turn++; queue = []; pend = ready = wants = null; until = 0; heardT = wantT = -99; facing = false; faced = 0; page = 0; const c = card; card = null; c?.cancel?.(); }
  M.update = dt => { if (G.paused) return; clock += dt; const k = S.pre?.active ? S.pre.stage : null; if (k !== stage) { stage = k; leave(); } if (!k) { if (G.state === 'play' && !G.match?.locked && (ask = (ask || 0) - dt) <= 0) { ask = 2; next ||= G.days?.pick?.(260, 700) || 260; errand(); } return; } look(dt);
    while (queue.length && queue[0][0] <= clock) { const [, b] = queue.shift(); if (b === null) { if (M.open && wants) M.cards(); continue; } own = true; try { S.draw.say(b); } finally { own = false; } } if (pend && !thinkingToYou() && (ready?.done || clock > pend.until) && clock >= until && !S.talk?.on) speakFirst(); };
  const thinkingToYou = () => S.ears?.state === 'hear' || G.rivals?.free?.busy;
  M.reset = () => { leave(); st = fresh(); clock = 0; calls = 0; own_ = null; next = 0; ask = 0; stage = null; whatT = -99; M.last = null; M.stats = { asked: 0, ok: 0, usd: 0, by: {}, why: {} }; };
  G.save?.register?.('mentor', { version: 1, save: () => ({ plan: st.plan, view: st.view, asked: st.asked, tries: st.tries, given: st.given }), load: o => { st = { ...fresh(), ...o, plan: PLANS[o?.plan?.kind] ? o.plan : null }; } });
  return M;
}
