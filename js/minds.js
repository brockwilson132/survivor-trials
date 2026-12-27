// A mind of their own for each of the others. An AI decides what a person wants, who they trust, what they say and when they turn on somebody;
// this file asks it at the right moments, remembers what it needs to know, and carries the answer out through the goals in rivals-mind.js.
// The body keeps its reflexes: walking, aiming, dodging, swimming, getting above the water, the first rush at the doors and the last call.
// Nobody ever waits. Without a key, a connection, an answer or any allowance left, a person's last decision runs out and they go on as they would without one.
import * as THREE from 'three';
import { cl } from './rivals-bridge.js';
import { MODELS, NAMES, aiKey, line, meter } from './minds-api.js';
import { createBefore } from './minds-before.js';
import { rulesOf, SCHEMA, note, parse, bent, nameOf } from './minds-note.js';
export const PACE = { near: 30, mid: 60, far: 95, urgent: 5, normal: 16, atOnce: 4, short: 350, long: 750, keep: .15, last: .06, wait: 9000, talk: 4000, hall: 7000 };
// what a decision is carried out by. FORCE goals look after themselves when there is nothing to do; the rest are only pressed when they can be done.
const GOAL = { drink: 'drink', eat: 'eat', warm: 'warm', sleep: 'sleep', treat: 'treat', gear: 'scavenge', craft: 'craft', drum: 'drum', ambush: 'lie', explore: 'spread', hunt: 'hunt', betray: 'betray' }, FORCE = new Set(['scavenge', 'eat', 'drink', 'lie', 'spread']);
/** The body's own business, whatever the mind wants. */ const BODY = new Set(['climb', 'swim', 'beast', 'gather', 'grab', 'break', 'pact', 'order', 'lure', 'fight', 'flee', 'stand']);
/** Left out unless the mind asked for them: these are choices about people. */ const CHOICE = new Set(['talk', 'betray', 'steal', 'hunt', 'raid']);
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; return (Math.imul(h, 2246822519) ^ h >>> 13) >>> 0; };

export function createMinds(G, R, X, V, M) {
  const E = G.events, rnd = Math.random, t1 = new THREE.Vector3(); let heads = new Map(), spare = 1e9, sums = 0, flying = 0, tick = 0, look = 0, epoch = 0, used = 0;
  const stats = () => ({ asked: 0, decided: 0, late: 0, failed: 0, unusable: 0, tokens: [0, 0, 0], ms: 0, by: {}, do: {}, said: 0, why: {} });
  const Q = { stats: stats(), get on() { return G.settings?.ai !== false && G.settings?.minds !== false && line.ready(false); }, heads, log: null };
  const live = () => G.state === 'play' && G.match?.phase !== 'spar' /* fight practice never asks an AI */, P = () => R.player, near = (a, b, d) => a.pos.distanceToSquared(b.pos) < d * d;
  const head = r => { let h = heads.get(r.id); if (!h) { heads.set(r.id, h = { log: [], notes: [], feel: {}, scare: {}, gone: new Set(), bent: bent(r, hash(r.id + (G.matchSeed ?? G.match?.seed ?? 0)) / 4294967296), model: null, next: 0, why: [], hot: 0, last: -99, busy: null, will: null, offer: null, talks: new Map(), met: new Map(), doing: '', n: 0 }); } return h; };
  Q.head = head;

  // --- who thinks with what. Spread over every service there is a key for, a different way round each match.
  function deal() { const L = line.models(false); if (!L.length) return; const seed = String(G.matchSeed ?? G.match?.seed ?? 0), order = [...L].sort((a, b) => hash(a.id + seed) - hash(b.id + seed)), room = m => m.few || (m.price ? 3 : m.pool && line.left(m) < 200 ? 1 : /* somebody asks 15 to 30 times a match */ Math.max(1, Math.floor(line.left(m) / 33))), n = new Map(); let i = 0;
    for (const r of [...R.list].sort((a, b) => hash(a.id + seed) - hash(b.id + seed))) { const h = head(r); if (h.model && L.includes(h.model)) { n.set(h.model, (n.get(h.model) || 0) + 1); continue; } let m = null; for (let k = 0; k < order.length && !m; k++) { const o = order[i++ % order.length]; if ((n.get(o) || 0) < room(o)) m = o; } h.model = m || order.filter(o => !o.few && !o.pool).sort((a, b) => (n.get(a) || 0) / (line.left(a) + 1) - (n.get(b) || 0) / (line.left(b) + 1))[0] || order.find(o => !o.few) || order[0]; n.set(h.model, (n.get(h.model) || 0) + 1); } }
  Q.model = r => { const h = head(r); if (!h.model) deal(); return h.model; };

  // --- memory
  const tell = Q.tell = (r, s) => { const h = head(r), l = h.log.at(-1); if (l?.s === s) { l.t = R.now; return; } h.log.push({ t: R.now, s }); if (h.log.length > 14) h.log.shift(); };
  /** Why somebody is afraid of somebody, in words, newest last. */
  const scare = Q.scare = (r, a, s) => { if (!r?.mind || !a || a === r) return; const L = head(r).scare[a.id] ||= []; if (L.includes(s)) return; L.push(s); if (L.length > 2) L.shift(); };
  /** Something happened that is worth thinking about. hot: now, if at all possible. */
  const stir = Q.stir = (r, s, hot) => { if (!r?.mind || !r.alive) return; const h = head(r); if (s && !h.why.includes(s)) { h.why.push(s); if (h.why.length > 4) h.why.shift(); } if (hot) h.hot = Math.max(h.hot, 2); else h.hot = Math.max(h.hot, 1); };
  const awake = r => r.alive && !r.sleeping, sees = (r, a, d = 40) => a && r !== a && awake(r) && (r.mind.know[a.ix]?.see || near(r, a, 4)) && near(r, a, d);

  // --- what the mind wants, seen from the body
  const will = r => { const h = heads.get(r.id), w = h?.will; return w && R.now < w.until ? w : null; }; Q.will = will;
  /** Is somebody's mind really deciding just now? */
  Q.can = r => Q.on && awake(r);
  const settledHere = () => R.gather || R.now < R.t0 + 100;
  const target = w => ['attack', 'hunt', 'betray'].includes(w.do) ? w.a : null;
  /** How much a goal weighs, given what has been decided. Called for each goal each time somebody thinks. */
  Q.weigh = (r, m, n, s) => { const own = R.side?.weigh(r, m, n, s); if (own !== undefined) return own; const w = will(r); if (!w || settledHere()) return n === 'will' ? 0 : s;
    if (n === 'will') return w.g === 'will' ? .98 : 0;
    if (n === w.g) { if (n === 'hunt') { const k = m.know[w.a?.ix]; if (k && w.a.alive && k.t > -1e8 && !k.see) { m.quarry = k; return .98; } if (k?.see) return 0; w.a = null; return s; } if (s > 0) { w.idle = 0; return Math.max(s, .98); } if (FORCE.has(n) && !(n === 'eat' && r.vitals.food > .85) && !(n === 'drink' && r.vitals.water > .85)) return .9; w.idle ||= R.now; if (R.now - w.idle > 3) finish(r, w, false); return 0; }
    if (n === 'flee') { const k = m.dread || m.threat; if (k && k.foe !== r && (w.a === k.a && w.do !== 'flee')) return 0; return w.do === 'attack' ? s * .4 : s; }
    if (BODY.has(n)) return s; if (CHOICE.has(n)) return 0; if (s > 1.15) return s; /* dying of it */ return s * .45; };
  /** Who to fight: undefined leaves it to the body, null is nobody. */
  Q.foe = r => { const w = will(r); if (!w || settledHere()) return undefined; const m = r.mind, h = head(r), want = target(w); let b = null, bs = 0;
    for (const k of m.know) { const a = k.a; k.score = 0; if (!k.see || !a.alive || a === r || r.allies.has(a) || k.d > 46 || k.unreach > R.now || a.isPlayer && G.match?.locked) continue; let s = 0; if (a === want && w.do !== 'betray') s = 1.3 - k.d / 200; else if (k.yielded > R.now) continue; else if (R.late.comes(r, k) && k.d < (w.do === 'flee' ? 3 : 9) || R.late.firm(r) && k.d < 9 && (k.foe === r || r.mind.last?.k === k)) s = 1; else if (h.feel[a.id] === 'enemy' && k.d < 15 && !['flee', 'hide', 'approach'].includes(w.do) && m.fear < .6) s = .85; s = Math.max(s, R.side?.defends(r, k) || 0); k.score = s; if (s > bs) { bs = s; b = k; } } return b; };
  /** What somebody has made up their mind about, for the older code that weighs offers. */
  Q.lean = (r, a) => { const w = will(r), f = heads.get(r.id)?.feel[a.id]; if (!w && !f) return 0; return (w?.a === a && ['attack', 'hunt', 'betray', 'steal'].includes(w.do) ? -.8 : 0) + ({ trust: .35, use: .3, wary: -.1, fear: -.2, enemy: -.9 }[f] || 0); };

  /** They set out to run and have run enough: the plan is over, and they are asked again. */
  Q.ranOut = (r, a) => { const w = will(r); if (w?.do !== 'flee') return; finish(r, w, false, `You ran until you had no more running in you${a ? `, and ${nameOf(a)} is still out there` : ''}.`); stir(r, null, true); };

  // --- carrying it out: the things no older goal does
  const at = (r, p, d) => Math.hypot(p.x - r.pos.x, p.z - r.pos.z) < d && Math.abs(p.y - r.pos.y) < 3, rest = (r, name, s, done) => { if (r.mind.act?.name !== name) M.act(r, name, s, done); };
  const places = { 'high ground': r => M.highSpot(r, Math.max(X.level() + 3, 4))?.clone(), water: r => M.shore(r)?.clone(), bridges: () => R.arena()?.clone(), middle: () => R.arena()?.clone(), north: r => way(r, 0, -1), dam: r => way(r, 0, -1), south: r => way(r, 0, 1), east: r => way(r, 1, 0), west: r => way(r, -1, 0) };
  function way(r, x, z) { let b = null, bs = -1e9; for (let i = 0; i < 12; i++) { const q = X.randomSpot(X.level() + .3); if (!q) continue; const dx = q.x - r.pos.x, dz = q.z - r.pos.z, d = Math.hypot(dx, dz) || 1, s = (dx * x + dz * z) / d * 60 - Math.abs(d - 55); if (s > bs) { bs = s; b = q; } } return b?.clone() || null; }
  function clear(r, from) { let b = null, bs = -1e9; for (let i = 0; i < 12; i++) { const q = X.randomSpot(X.level() + .3); if (!q) continue; const d = q.distanceTo(r.pos), s = Math.min(90, q.distanceTo(from)) * 1.2 - d * .35 + X.cover(q.x, q.z) * 12; if (s > bs) { bs = s; b = q; } } return b?.clone() || null; }
  function finish(r, w, ok, s) { const h = head(r); if (h.will !== w) return; h.will = null; if (w.done) return; w.done = true; if (s) tell(r, s); stir(r, s || (ok ? `You have done what you set out to do (${h.doing}).` : `It did not work out (${h.doing}).`), false); }
  const reach = (r, w, d, gait) => { const k = r.mind.know[w.a.ix]; if (!w.a.alive && k.dead || R.now - k.t > 90) { finish(r, w, false, `You lost ${nameOf(w.a)}.`); return false; } if (at(r, k.pos, d) && (k.see || near(r, w.a, d + 2))) return true; if (at(r, k.pos, Math.min(d, 3)) && !k.see) { finish(r, w, false, `${nameOf(w.a)} was not there any more.`); return false; } if (r.mind.failed && (w.fail = (w.fail || 0) + 1) > 3) { finish(r, w, false, `You could not get to ${nameOf(w.a)}.`); return false; } r.mind.failed = false; V.go(r, k.pos, gait, Math.max(1.2, d - 1)); return false; };
  const RUN = {
    wait: (r, w) => { if (!r.mind.act) rest(r, 'rest', 20); },
    hide: (r, w) => { const m = r.mind; if (m.act) return; if (!w.pos) w.pos = X.cover(r.pos.x, r.pos.z) > .5 ? r.pos.clone() : clear(r, m.threat?.pos || r.pos) || r.pos.clone(); if (at(r, w.pos, 3) || m.failed) { m.hidden = true; r.crouch = 1; rest(r, 'wait', 30); } else V.go(r, w.pos, 'sneak', 2); },
    go: (r, w) => { const m = r.mind; if (!w.pos) { w.pos = places[w.where]?.(r); if (!w.pos) return finish(r, w, false); } if (at(r, w.pos, 4)) return finish(r, w, true, `You reached ${w.where === 'high ground' ? 'high ground' : w.where === 'water' ? 'the water' : 'the place you were heading for'}.`); if (m.failed && (w.fail = (w.fail || 0) + 1) > 3) return finish(r, w, false, 'You could not find a way through.'); m.failed = false; V.go(r, w.pos, m.threat ? 'sneak' : (r.vitals.stamina ?? 1) > .6 ? 'jog' : 'walk', 3); },
    follow: (r, w) => { const pal = r.allies.has(w.a), d = pal ? 4 : 16; if (reach(r, w, d, pal ? r.pos.distanceTo(w.a.pos) > 18 ? 'jog' : 'walk' : 'sneak')) V.stop(r); },
    approach: (r, w) => { if (w.said) { V.stop(r); if (R.now > w.said + 14) finish(r, w, false, `${nameOf(w.a)} did not answer.`); return; } if (reach(r, w, 4, 'walk')) { V.stop(r); w.said = R.now; if (w.line) { utter(r, w.line); w.line = null; } else stir(r, `You are standing in front of ${nameOf(w.a)}. Say something, or do something.`, true); } },
    flee: (r, w) => { const m = r.mind, from = w.a ? m.know[w.a.ix].pos : m.threat?.pos || r.pos; if (!w.pos) w.pos = clear(r, from) || r.pos.clone(); if (at(r, w.pos, 4) || m.failed) return finish(r, w, true, 'You got away for now.'); V.go(r, w.pos, (r.vitals.stamina ?? 1) > .12 ? 'run' : 'jog', 3); },
    help: (r, w) => { const m = r.mind; if (m.act) return; if (!X.worst(w.a)) return finish(r, w, true); if (!reach(r, w, 2.2, 'jog')) return; const x = X.worst(w.a); rest(r, 'treat', 8 - r.skill.medic * 5, () => { if (!w.a.alive || !near(r, w.a, 4)) return; X.treat(r, w.a, x); R.favour(w.a, r, .35); finish(r, w, true, `You treated ${nameOf(w.a)}.`); if (w.a.mind) { tell(w.a, `${r.short} treated your wounds.`); stir(w.a, `${r.short} has just treated your wounds.`); } }); },
    steal: (r, w) => { if (r.mind.act) return; if (reach(r, w, 2, r.pos.distanceTo(w.a.pos) < 10 ? 'sneak' : 'jog')) rest(r, 'steal', 3.4 - r.skill.stealth * 1.6, () => { if (!near(r, w.a, 4)) return finish(r, w, false); const n = R.dealStats.thefts, seen = w.a.mind && !w.a.sleeping && w.a.mind.know[r.ix].see; R.steal(r, w.a); finish(r, w, R.dealStats.thefts > n, R.dealStats.thefts > n ? `You stole from ${nameOf(w.a)}.` : `${nameOf(w.a)} had nothing you could take.`); if (seen) { tell(w.a, `${r.short} went through your things.`); w.a.mind.grudge[r.ix] = cl(w.a.mind.grudge[r.ix] + .4); stir(w.a, `You caught ${r.short} with a hand in your pack.`, true); } }); },
    trap: (r, w) => { const m = r.mind; if (m.act) return; if ((m.traps || 0) > 6) return finish(r, w, false, 'You have no more line for traps.'); r.crouch = 1; rest(r, 'trap', 15 - r.skill.snare * 9, () => { r.crouch = 0; R.setTrap(r); finish(r, w, true, 'You set a trap.'); }); },
    decoy: (r, w) => { if (!r.mind.act) rest(r, 'decoy', 10, () => { R.decoy(r); finish(r, w, true, 'You left a false camp smoking.'); }); } };
  M.addGoal('will', { hold: 4, want: () => 0, run(r) { const w = will(r); if (w?.g === 'will') RUN[w.do]?.(r, w); } });

  // --- talking. Whoever is close enough hears it, and it goes into their heads as something that was said, true or not.
  const pair = (a, b) => { const h = head(a), k = h.talks.get(b.id); if (!k || R.now - k.t > 100) { const n = { n: 0, t: R.now }; h.talks.set(b.id, n); return n; } return k; };
  function utter(r, { say, to, deal }) { const p = P(), h = head(r); if (!say) return; Q.stats.said++; r.mind.sayT = -9; if (!(p && to === p)) R.say(r, 'talk', null, 1, say); tell(r, `You said to ${to ? nameOf(to) : 'whoever was there'}: "${say}"`);
    for (const o of R.list) { if (o === r || !awake(o) || !near(o, r, o === to ? 20 : 14)) continue; tell(o, `${r.short} said to ${to === o ? 'you' : to ? nameOf(to) : 'everyone'}: "${say}"`);
      if (o !== to) continue; const c = pair(o, r); c.n++; c.t = R.now; if (deal !== 'none' && deal !== 'give') head(o).offer = { from: r, kind: deal, t: R.now }; if (c.n > 4) continue; if (!o.mind.fight) { o.mind.wait = Math.max(o.mind.wait || 0, R.now + 7); o.mind.waitFor = r; } stir(o, `${r.short} is talking to you${{ ally: ' and wants to join up', truce: ' and wants a truce', trade: ' and wants to trade', demand: ' and wants your things' }[deal] || ''}: "${say}"`, true);
      if (!Q.on) old(r, o, deal); }
    if (deal === 'give' && to) give(r, to); if (p && to === p) speakTo(r, say, deal); }
  /** Somebody without a mind of their own just now answers the old way. */
  const old = (r, o, deal) => { if (deal === 'ally' || deal === 'truce') { const a = R.offer(o, { type: deal, from: r }); tell(r, `${o.short} said ${a.accepted ? 'yes' : 'no'}.`); } };
  /** To the player, through the same door as everything else people say to them. */
  function speakTo(r, say, deal) { const T = R.free, c = T.conv(r); T.say(r, [say], true); c.log.push(['(nothing)', say]); if (c.log.length > 6) c.log.shift(); r.mind.wait = R.now + 10; r.mind.waitFor = null; head(r).offer = null; head(r).asked = deal !== 'none' && deal !== 'give' ? { kind: deal, t: R.now } : null; if (deal === 'ally' && G.show?.voice?.mode === 'cards' && !R.dealing && !G.ui?.choosing) R.openCard(r, 'ask'); else { c.asked = { id: 'ai', subj: 'talk', wants: 'open', text: say }; c.end = false; } }
  const lacks = a => (a.vitals?.food ?? 1) < .5 && !X.first(a, X.isFood) ? X.isFood : a.health.wounds.length && !X.first(a, X.isMed) ? X.isMed : null;
  function give(r, to) { if (!near(r, to, 6)) return false; const f = lacks(to), ok = id => r.inv[id] > 0 && id !== r.mind.wep; const id = Object.keys(r.inv).find(i => ok(i) && f?.(i)) || Object.keys(r.inv).find(i => ok(i) && (X.isFood(i) || X.isMed(i))) || Object.keys(r.inv).find(ok); if (!id || !X.spend(r, id)) return false; const n = (X.def(id)?.name || id).toLowerCase(); tell(r, `You gave ${nameOf(to)} your ${n}.`);
    if (to.isPlayer) { t1.subVectors(to.pos, r.pos).setY(0).normalize(); const it = G.items?.spawn?.(id, new THREE.Vector3(r.pos.x + t1.x * .7, r.pos.y + .3, r.pos.z + t1.z * .7)); if (it) it.gift = R.now + 90; E.emit('given', { rival: r, item: id }); } else { X.stash(to, id, 1); R.arm(to); tell(to, `${r.short} gave you ${n}.`); const m = to.mind; m.trust[r.ix] = cl(m.trust[r.ix] + .2, -1, 1); m.debt[r.ix] = cl(m.debt[r.ix] + .25); R.dealStats.gifts++; } return true; }
  /** Two people have agreed on something. */
  function seal(a, b, kind) { const both = (s, t) => { if (a.mind) tell(a, s); if (b.mind) tell(b, t); }, A = nameOf(a), B = nameOf(b);
    if (kind === 'ally') { if (a.allies.has(b)) return true; const ok = R.ally(a, b); both(...(ok ? [`You and ${B} are allies now.`, `You and ${A} are allies now.`] : [`You and ${B} agreed, but there are too many of you to stay together.`, `You and ${A} agreed, but there are too many of you to stay together.`])); return ok; }
    if (kind === 'truce') { for (const [x, y] of [[a, b], [b, a]]) if (x.mind) { x.mind.know[y.ix].yielded = R.now + 120; if (x.mind.fight?.foe === y) R.endFight(x); } both(`You have a truce with ${B}.`, `You have a truce with ${A}.`); return true; }
    if (kind === 'trade' && a.mind && b.mind) { const ok = R.swap(a, b) || R.swap(b, a); both(ok ? `You traded with ${B}.` : `Neither you nor ${B} had anything the other needed.`, ok ? `You traded with ${A}.` : `Neither you nor ${A} had anything the other needed.`); return ok; }
    if (kind === 'demand' && b.mind) { let n = 0; for (const id of Object.keys(b.inv)) if (n < 3 && X.drop(b, id)) n++; R.arm(b, true); both(`${B} dropped their things for you.`, `You gave up your things to ${A}.`); b.mind.grudge[a.ix] = cl(b.mind.grudge[a.ix] + .5); return n > 0; } return false; }

  // --- what an answer changes
  function apply(r, d, o = {}) { const h = head(r), m = r.mind, p = P(); h.n++; Q.stats.decided++; if (d.do) Q.stats.do[d.do] = (Q.stats.do[d.do] || 0) + 1; Q.log?.(r, d, o);
    if (d.about) { const i = d.about.ix; if (d.feel !== 'same') { const was = h.feel[d.about.id]; h.feel[d.about.id] = d.feel; if (was !== d.feel) { const to = { trust: .5, use: .1, wary: -.1, fear: -.2, enemy: -.7 }[d.feel]; m.trust[i] = cl(m.trust[i] + (to - m.trust[i]) * .5, -1, 1); if (d.feel === 'enemy') m.grudge[i] = Math.max(m.grudge[i], .55); else if (d.feel === 'trust') m.grudge[i] *= .5; } } }
    if (d.remember && !h.notes.includes(d.remember)) { h.notes.push(d.remember); if (h.notes.length > 5) h.notes.shift(); }
    const f = h.offer && R.now - h.offer.t < 40 ? h.offer : null; if (d.answer && f && f.from.alive) { h.offer = null; if (d.answer === 'yes' && near(r, f.from, 22)) seal(f.from, r, f.kind); else if (f.from.mind) { tell(f.from, `${r.short} said no.`); } }
    if (m.verdict) { const a = m.verdict.a; m.verdict.spare = !(d.do === 'attack' && (!d.who || d.who === a)); m.verdict.t = Math.min(m.verdict.t, .4); tell(r, m.verdict.spare ? `You let ${nameOf(a)} live.` : `You showed ${nameOf(a)} no mercy.`); }
    if (!live()) return; const to = d.to || d.who, say = d.say && { say: d.say, to, deal: d.deal };
    // somebody too far away to hear is walked up to first
    if (say && !o.spoken) { if (to && !near(r, to, 12) && ['approach', 'follow', 'help', null].includes(d.do) && m.know[to.ix].t > R.now - 60) { d.do = 'approach'; d.who = to; } else if (d.do !== 'approach' || to && near(r, to, 6)) { utter(r, say); if (d.do === 'approach') d.said = R.now; } }
    if (d.do && !m.verdict) choose(r, d, say); }
  function choose(r, d, say) { const h = head(r), m = r.mind, a = d.who, old = h.will; if (['follow', 'approach', 'help', 'attack', 'steal', 'betray'].includes(d.do) && !a) { h.will = null; return; }
    const w = { do: d.do, a, where: d.where, g: GOAL[d.do] || 'will', t: R.now, until: R.now + 200, said: d.said || 0, line: d.do === 'approach' && !d.said ? say : null };
    h.doing = { go: 'heading for ' + (d.where || 'somewhere else'), gear: 'looking for things', wait: 'keeping still', drum: 'going for the drum', drink: 'looking for water', eat: 'finding something to eat', warm: 'getting warm', treat: 'seeing to your wounds', trap: 'setting a trap', decoy: 'making a false camp', ambush: 'lying in wait', hide: 'hiding', craft: 'making something', explore: 'looking around', sleep: 'trying to sleep' }[d.do] || d.do + (a ? ' ' + nameOf(a) : ''); if (d.why) h.doing += ', because ' + d.why.replace(/^(because|i want to) /i, '').replace(/\.$/, '');
    if (d.do === 'leave') { h.will = null; if (r.allies.size) { for (const o of r.allies) if (o.mind) { tell(o, `${r.short} has left you.`); stir(o, `${r.short} has left your group.`); } R.pack?.split?.add(r.id); R.unally(r, true); tell(r, 'You left your allies.'); } return; }
    if (d.do === 'betray') { if (!r.allies.has(a)) { w.do = 'attack'; w.g = 'fight'; } else { m.turnOn = a; m.turnBy = R.now + 60; m.why = 'mind'; } }
    if (w.do === 'attack') { if (r.allies.has(a)) { m.turnOn = a; m.turnBy = R.now + 20; m.why = 'mind'; w.do = 'betray'; w.g = 'betray'; } else { m.know[a.ix].yielded = 0; w.g = m.know[a.ix].see ? 'fight' : 'hunt'; } } else if (w.do !== 'betray' && m.turnOn) m.turnOn = null;
    if (w.do === 'go' && !w.where) w.do = 'explore', w.g = 'spread'; if (w.do === 'flee' && m.fight) R.endFight(r, 'fled');
    if (old && old.do === w.do && old.a === w.a && old.where === w.where && !old.done) { old.until = w.until; if (w.line) old.line = w.line; return; } h.will = w; m.goalUntil = 0; m.wait = w.said ? m.wait : 0; m.think = Math.min(m.think, .2); }

  // --- asking
  async function ask(r, model, { wait = PACE.wait, spoken = false } = {}) {
    const h = head(r), my = epoch, why = h.why, seq = h.seq = (h.seq || 0) + 1; h.busy?.abort(); const c = h.busy = new AbortController(); h.why = []; h.hot = 0; h.last = R.now; flying++; Q.stats.asked++; const by = Q.stats.by[model.by] ||= { asked: 0, ok: 0, tokens: 0, ms: 0 }; by.asked++; used++;
    let d = null, o; try { o = await line.ask({ model, system: rulesOf(G), user: note(G, R, X, r, h, why), schema: SCHEMA, tokens: 320, wait, signal: c.signal, read: s => parse(s, r, R) }); d = o.value; } catch (e) { console.error('mind', e); o = { why: 'broken', tokens: [0, 0, 0], ms: 0 }; } finally { flying--; }
    if (my !== epoch) return null; const S = Q.stats; for (let i = 0; i < 3; i++) S.tokens[i] += o.tokens[i]; S.ms += o.ms; by.tokens += o.tokens[0] + o.tokens[1]; by.ms += o.ms; if (h.seq !== seq) return null; h.busy = null;
    if (!d) { S[o.why === 'unusable' ? 'unusable' : o.why === 'slow' ? 'late' : 'failed']++; S.why[o.why || 'unusable'] = (S.why[o.why || 'unusable'] || 0) + 1; h.next = R.now + 12; if (why.length && !spoken) h.why = why; return null; }
    by.ok++; if (!r.alive) return null; apply(r, d, { spoken }); h.next = R.now + gap(r); return d; }
  /** How far ahead of the clock the match is with its share, 0 to 1. The share is what a match should use, or what is left today above the part kept for talking, if that is less. */
  const ahead = () => (used - before.used) / Math.max(1, Math.min(G.days?.long ? PACE.long : PACE.short, used - before.used + spare)) - (G.days?.progress || 0);
  /** Every few seconds: what is left, and the one quiet line on the wrist when there is none. */
  function count() { spare = line.spare(PACE.keep); const bad = line.trouble(), T = 'The AI is not answering'; if (bad && Q.word !== T) { Q.word = T; if (!Q.told) { Q.told = true; G.ui?.toast?.(bad + '. People go on without AI for now', { icon: 'person', seconds: 8 }); } } else if (!bad && Q.word === T) Q.word = ''; if (Q.word || spare > 0 || !line.models(false).length) return; const free = line.models(false).some(m => !m.price); Q.word = !free ? 'The AI has reached its limit' : line.ready(false) ? 'Free AI is low: kept for talking' : 'Free AI is used up for today'; }
  /** Seconds until somebody thinks again of their own accord. It stretches when the match is using its share too fast, so that it lasts to the end. */
  const gap = r => { const p = P(), d = p?.alive ? p.pos.distanceTo(r.pos) : 60, long = G.days?.long, over = ahead(); return (d < 45 ? PACE.near : d < 100 ? PACE.mid : PACE.far) * (long ? 2 : 1) * (1 + cl(over, 0, .5) * 6) * (.8 + rnd() * .4); };

  /** The player said something. Resolves to {line, asks}, or null when the older way of answering should be used. */
  Q.hear = async (r, text, c, threat) => { if (threat) scare(r, P(), `they said to you "${String(text).slice(0, 70)}"`); if (!Q.can(r) || r.mind.fight) return null; const h = head(r), p = P(), me = nameOf(p), model = line.speaker(Q.model(r)); if (!model) return null; const before = !live(), said = String(text).slice(0, 300), ask_ = h.asked && R.now - h.asked.t < 60 ? h.asked : null; h.why = [`${me} says to you: "${said}"${ask_ ? ` (You had asked them: ${ask_.kind}.)` : ''} Answer them in say.`];
    const d = await ask(r, model, { wait: before ? PACE.hall : PACE.talk, spoken: true }); if (!d?.say) return null; h.asked = null; tell(r, `${me} said to you: "${said}"`); tell(r, `You said: "${d.say}"`);
    for (const o of R.list) if (o !== r && awake(o) && live() && near(o, r, 9)) tell(o, `You overheard ${me} say to ${r.short}: "${said.slice(0, 120)}" and ${r.short} answer: "${d.say}"`);
    if (d.answer === 'yes' && d.deal !== 'none' || ask_ && d.answer === 'yes') { const k = d.deal !== 'none' ? d.deal : ask_.kind; if (before) { const so = G.show?.social; if (k === 'ally' && so && so.plans.length < 2 && !so.plans.some(x => x.rival === r)) { so.pact(r, {}); tell(r, `You promised ${me} to join up once the doors open.`); } } else if (k === 'give') give(r, p); else if (k === 'ally' || k === 'truce') seal(r, p, k); else if (k === 'demand') { for (const id of Object.keys(r.inv).slice(0, 3)) X.drop(r, id); R.arm(r, true); } }
    else if (d.deal === 'give' && live()) give(r, p); else if (['ally', 'truce', 'trade', 'demand'].includes(d.deal)) h.asked = { kind: d.deal, t: R.now };
    return { line: d.say, asks: /\?$/.test(d.say) || !!h.asked, ends: ['flee', 'attack', 'leave'].includes(d.do), moves: d.do && !['wait', 'approach'].includes(d.do) }; };

  // --- what people notice
  const who = (r, a) => !a ? 'Something' : a.isCreature ? 'A ' + a.kind : a === r ? 'You' : r.mind.know[a.ix]?.see || near(r, a, 5) ? nameOf(a) : 'Somebody you could not see';
  E.on('hit', ({ target: a, by }) => { if (!live() || !a?.mind || !a.alive) return; const h = head(a), n = who(a, by); if (R.now - (h.hitT || -99) < 12 && h.hitBy === n) return; h.hitT = R.now; h.hitBy = n; tell(a, `${n} hurt you.`); if (by?.isPlayer || by?.mind) { if (n === nameOf(by)) scare(a, by, 'they hurt you'); stir(a, `${n} has just hurt you.`, true); } });
  E.on('threat', ({ from: a, to: r }) => { if (r?.mind && a) scare(r, a, live() ? 'they threatened you' : 'they threatened you before the doors opened, with everybody listening'); });
  E.on('learned', ({ rival: r, deed: d }) => { const v = d.about && R.list.find(x => x.id === d.about); if (d.kind === 'killed' && v && v !== r) scare(r, P(), `they killed ${nameOf(v)}`); });
  E.on('death', ({ actor: a, by }) => { if (!live() || !a) return; for (const r of R.list) { if (r === a || !awake(r)) continue; if (by === r) { tell(r, `You killed ${nameOf(a)}.`); head(r).gone.add(a.id); stir(r, `You have just killed ${nameOf(a)}.`); } else if (sees(r, a, 45)) { head(r).gone.add(a.id); if (by && by !== r && !r.allies.has(by) && who(r, by) === nameOf(by)) scare(r, by, `you saw them kill ${nameOf(a)}`); tell(r, `You saw ${by?.mind || by?.isPlayer ? who(r, by) + ' kill ' + nameOf(a) : nameOf(a) + ' die'}.`); stir(r, `${nameOf(a)} has just died in front of you.`); } } });
  E.on('roll', ({ actor: a }) => { if (!a) return; for (const r of R.list) { const h = head(r); if (!r.alive || h.gone.has(a.id)) continue; h.gone.add(a.id); if (a.district && a.district === r.district) stir(r, `${nameOf(a)}, the other one from your district, is dead. You heard it read out.`); const l = h.log.at(-1); if (l && l.roll && R.now - l.t < 60) l.s = l.s.replace(/\.$/, `, ${nameOf(a)}.`); else { h.log.push({ t: R.now, s: `The Organizers read out the dead: ${nameOf(a)}.`, roll: true }); if (h.log.length > 14) h.log.shift(); } } });
  E.on('ally', ({ a, b }) => { if (!live()) return; for (const [x, y] of [[a, b], [b, a]]) if (x?.mind) tell(x, `You and ${nameOf(y)} are together now.`); for (const r of R.list) if (r !== a && r !== b && sees(r, a, 30) && !r.allies.has(a)) tell(r, `You saw ${nameOf(a)} and ${nameOf(b)} join up.`); });
  E.on('betray', ({ a, b }) => { if (!live()) return; if (a?.mind) tell(a, `You turned on ${nameOf(b)}.`); if (b?.mind) { head(b).feel[a.id] = 'enemy'; scare(b, a, 'they were your ally and turned on you'); tell(b, `${nameOf(a)} betrayed you.`); stir(b, `${nameOf(a)}, your ally, has turned on you.`, true); } for (const r of R.list) if (r !== a && r !== b && sees(r, a, 40)) tell(r, `You saw ${nameOf(a)} betray ${nameOf(b)}.`); });
  E.on('mercy', ({ actor: a, by }) => { if (a?.mind && by) { tell(a, `${nameOf(by)} had you beaten and let you live.`); stir(a, `${nameOf(by)} has just let you live.`); } });
  // --- the days before the doors
  const before = Q.before = createBefore({ G, R, Q, line, nameOf, keep: PACE.keep, tell, near, choose: r => line.choose(Q.model(r), false, PACE.keep), ask: (r, model, s) => { if (!model) return Promise.resolve(null); head(r).why = [s]; return ask(r, model, { wait: PACE.hall, spoken: true }); } });

  E.on('siren', () => { for (const r of R.list) if (awake(r)) tell(r, 'The siren sounded. The water is going to rise.'); });
  E.on('ruling', ({ kind, who: a }) => { const s = kind === 'price' && a ? `The Organizers put a price on ${nameOf(a)}: whoever kills them gets a drum.` : kind === 'truce' ? 'The Organizers called a truce. Whoever strikes first loses every sponsor.' : null; if (s) for (const r of R.list) if (awake(r)) tell(r, a === r ? 'The Organizers put a price on you. Everyone heard.' : s); });
  E.on('phase', () => {}); E.on('nightfall', () => { for (const r of R.list) if (awake(r)) tell(r, 'It got dark.'); });
  /** Somebody beaten is on their knees in front of them. The game holds the moment for this long while they decide. */
  Q.mercy = (r, a) => { if (!Q.can(r) || !line.choose(Q.model(r), false)) return 0; stir(r, `${nameOf(a)} is beaten, on their knees in front of you, and begs for their life. do attack ${nameOf(a)} kills them. Anything else lets them live.`, true); head(r).next = 0; return 4.5; };

  function notice(r) { const m = r.mind, h = head(r); if (settledHere()) return; for (const k of m.know) { const a = k.a; if (!k.see || k.d > 38 || !a.alive || r.allies.has(a)) continue; const was = h.met.get(a.id) ?? -999; h.met.set(a.id, R.now); if (R.now - was < 75) continue; stir(r, `You can see ${nameOf(a)}, ${Math.round(k.d)} m away${k.facing > .5 ? ', looking your way' : ', not looking at you'}.`, k.d < 22); } }

  Q.step = dt => { if ((tick -= dt) > 0) return; tick = .25; if (live() && G.settings?.ai !== false && G.settings?.minds !== false && (sums -= .25) <= 0) { sums = 3; count(); } if (!Q.on || !live() || G.match?.locked) return; const L = R.list, n = L.length; for (let i = 0; i < 5; i++) { const r = L[look++ % n]; if (awake(r)) notice(r); } if (flying >= PACE.atOnce || R.gather) return; const rush = R.now < R.t0 + 85; // the first rush is all reflex: only somebody deciding whether to spare a life is asked
    const over = ahead(); let b = null, bs = 0; for (const r of L) { if (!awake(r)) continue; const h = head(r), mine = r.mind.verdict || P()?.alive && near(r, P(), 45); if (over > (h.hot === 2 ? mine ? 9 : .3 : .15)) continue; const since = R.now - h.last; if (h.busy || rush && !r.mind.verdict) continue; if (r.mind.fight && h.hot < 2) continue; const due = h.hot === 2 ? since > (r.mind.verdict ? 0 : PACE.urgent) : h.hot === 1 ? since > PACE.normal && R.now > h.next - 25 : R.now > h.next; if (!due) continue; const s = h.hot * 10 + (r.mind.verdict ? 30 : 0) + (mine ? 6 : 0) + Math.min(5, since / 40); if (s > bs) { bs = s; b = r; } }
    if (!b) return; const h = head(b), hot = h.hot === 2, model = line.choose(Q.model(b), false, b.mind.verdict ? 0 : hot ? PACE.last : PACE.keep); if (!model) return; ask(b, model); };
  /** The doors are open: everyone thinks for the first time over the next minute, not all at once. */
  Q.open = () => { deal(); before.open(); R.list.forEach((r, i) => { const h = head(r); h.next = R.now + 55 + (hash(r.id) % 60); h.last = R.now; }); for (const r of R.pack?.list || []) for (const o of R.pack.list) if (o !== r) tell(r, `Before the doors you agreed with ${o.short} to hunt together.`); };
  Q.reset = () => { epoch++; for (const h of heads.values()) h.busy?.abort(); heads = Q.heads = new Map(); flying = 0; used = 0; before.reset(); Q.word = ''; Q.told = false; spare = 1e9; tick = look = sums = 0; Q.stats = stats(); meter.reset(); line.reset(); };
  /** One line for the title page: what the last match used. */
  E.on('match-end', () => { if (!Q.stats.asked) return; const bad = aiKey.on.filter(s => aiKey.whyOf(s)).map(s => `${NAMES[s]}: ${aiKey.whyOf(s)}`).join('. '); try { localStorage.setItem('survivortrials.ailast', `${Q.stats.decided} decisions in the last match, ${meter.match.usd > 0 ? 'about $' + meter.match.usd.toFixed(2) + ' of Claude' : 'all free'}${bad && '. ' + bad}`); } catch {} });
  G.save?.register?.('minds', { version: 1, // never a key: only what people remember, and what has been used
    save: () => ({ used, m: { n: meter.match.n, usd: meter.match.usd }, h: [...heads].map(([id, h]) => [id, { log: h.log, notes: h.notes, feel: h.feel, scare: h.scare, gone: [...h.gone], bent: h.bent, model: h.model?.id || null, doing: h.doing, n: h.n }]) }),
    load: d => { used = d?.used | 0; Object.assign(meter.match, d?.m || {}); for (const [id, o] of d?.h || []) { const r = R.list.find(x => x.id === id); if (r) Object.assign(head(r), { ...o, gone: new Set(o.gone), model: MODELS.find(m => m.id === o.model) || null, next: R.now + 5 + rnd() * 50 }); } } });
  Q.key = aiKey; return Q;
}
