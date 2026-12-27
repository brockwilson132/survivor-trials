// The hours of the jungle clock (world-clock.js). Twelve wedges of jungle round the lake, and every hour one of them wakes and tries to kill whoever is in it. The hours go round clockwise
// from the north, a bell marks each, and nobody is told: people work it out, or do not. The beach and the island are left alone, except that the wave comes down to the lake.
// The lake is salt. The only fresh water runs out of spouts in the trees, one in each wedge.
//   hour       0 (twelve o'clock) to 11, or -1 while nothing is awake     next       the wedge that wakes after this one      left   seconds of it to come
//   bad(p, m)  true inside the wedge that is awake, m metres wider        soon(p)    seconds until the wedge around p wakes, Infinity on the beach
//   away(p, out)  the nearest place beside the wedge                      well(p, r) the spout within r metres of a point, or null
import { wedgeOf, hourDir, SHORE, EDGE } from './world-clock.js';
import { createClockLook } from './clock-look.js';
/** Where the wedges begin: the open beach inside it is the way round. */
export const RIM = 52;
export const NAMES = ['lightning', 'rain', 'mist', 'pack', 'voices', 'fire', 'snakes', 'trees', 'wasps', 'heat', 'wave', 'thorns'];
/** Seconds in the open before somebody dies of it, where it is the air itself that kills. */
const LAST = { rain: 38, mist: 24, fire: 20, heat: 75 }, CAUSE = { rain: 'burn', mist: 'burn', fire: 'burn', heat: 'heat' }, WAKE = 7;
const TELL = { rain: ['The rain is scalding', 'fire'], mist: ['The mist burns. Salt water washes it off', 'fire'], fire: ['The jungle is on fire. Get to the lake', 'fire'], heat: ['The air is like an oven here', 'fire'], voices: ['It sounds like someone you know', 'no'], thorns: ['The thorns are poisoned. Slowly', 'no'], wave: ['The wave carried you down to the lake', 'water'], lightning: ['The lightning keeps coming back here', 'no'], trees: ['The trees are coming down', 'no'] };
const TAU = Math.PI * 2, { hypot, min, max, floor, sin, cos } = Math, PARTS = ['chest', 'armL', 'armR', 'legL', 'legR', 'head'];
export function create(G) {
  const T = G.THREE, v = new T.Vector3(), w = new T.Vector3(), up = new T.Vector3(0, 1, 0), dose = new Map(), told = new Set(), rnd = Math.random, on = () => !!G.arena?.def.hours && G.world?.arena === 'clock';
  let was = -2, turn = -1, tick = 0, beat = 0, tolls = 0, tollT = 0, extra = null, brought = []; const look = createClockLook(G);
  const first = () => G.days?.long ? 100 : 150, len = () => G.days?.long ? 100 : 80, at = () => (G.match?.clock || 0) - first(), actors = () => G.match?.actors || [];
  const play = (n, pos, gain = 1, rate = 1, o) => G.audio?.play?.(n, { pos, gain, rate, ...o }), ground = (x, z) => G.world.height(x, z);
  const say = (a, k) => { if (!a.isPlayer || told.has(k)) return; told.add(k); const l = TELL[k]; if (l) G.ui?.toast?.(l[0], { icon: l[1], col: '#f0a636', seconds: 5 }); };
  const K = { hour: -1, next: 0, wells: [], /** 0 to 1: how awake the wedge is */ power: 0, get name() { return K.hour < 0 ? '' : NAMES[K.hour]; }, get left() { return K.hour < 0 ? 0 : len() - at() % len(); }, get turn() { return turn; },
    bad(p, m = 0) { if (K.hour < 0) return false; const r = hypot(p.x, p.z); if (r < RIM - m || p.x > 500) return false; const a = hourDir(K.hour), b = hourDir(K.hour + 1); return p.x * a.z - p.z * a.x < m && p.z * b.x - p.x * b.z < m && p.x * (a.x + b.x) + p.z * (a.z + b.z) > 0; },
    soon(p) { if (!on() || G.state !== 'play' || hypot(p.x, p.z) < RIM) return Infinity; const h = wedgeOf(p.x, p.z), t = at(); if (t < 0) return h * len() - t; const d = (h - K.hour + 12) % 12; return d ? d * len() - t % len() : 0; },
    away(p, out, back) { const r = min(EDGE - 6, max(RIM - 2, hypot(p.x, p.z))), a = Math.atan2(p.x, -p.z), h0 = K.hour * TAU / 12, d = ((a - h0) % TAU + TAU) % TAU, side = back || d < TAU / 24 ? h0 - 7 / r : h0 + TAU / 12 + 7 / r; return out.set(sin(side) * r, ground(sin(side) * r, -cos(side) * r), -cos(side) * r); },
    well(p, r = .3) { for (const q of K.wells) { const x = q.x + cos(q.a) * .17, z = q.z + sin(q.a) * .17; if (hypot(p.x - x, p.z - z) < r && p.y < q.y + r && p.y > q.y - 1.5) return q; } return null; },
    init() { look.init(); },
    reset() { was = -2; turn = -1; K.hour = -1; K.next = 0; K.power = 0; dose.clear(); told.clear(); tolls = 0; brought.length = 0; extra = null; K.wells = on() && G.world.wells || []; look.reset(K.wells); shun(); },
    update(dt) {
      if (!on() || G.state !== 'play' || G.match?.locked) { look.update(dt, K, null); return; } if (!K.wells.length && G.world.wells) { K.wells = G.world.wells; look.reset(K.wells); }
      const t = at(); turn = t < 0 ? -1 : floor(t / len()); if (turn !== was) { const fresh = was !== -2 || turn < 0 || t % len() < 2; was = turn; begin(fresh); }
      if (tolls > 0 && (tollT -= dt) <= 0) { tolls--; tollT = 1.1; play('bell', null, .8, .6); }
      if (K.hour < 0) { look.update(dt, K, extra); return; } const s = t % len(), left = len() - s; K.power = min(1, max(0, (s - WAKE) / 9), max(0, left / 5)); DO[K.name](dt, s, K.power); look.update(dt, K, extra);
      if ((tick -= dt) <= 0) { tick += .5; for (const [a, d] of dose) { if (a.alive === false) { dose.delete(a); continue; } const sea = (G.water?.depth(a.pos.x, a.pos.y, a.pos.z) ?? 0) > .5; const n = d - (sea ? .06 : .008) * .5; if (n <= 0) dose.delete(a); else dose.set(a, n); } } } };
  const shun = () => { const N = G.world?.nav; if (N) N.shun = on() ? (x, z) => { v.set(x, 0, z); return K.bad(v, 1); } : null; };
  function begin(fresh) {
    look.clear(); for (const c of brought) G.creatures?.leave?.(c); brought.length = 0; extra = null; beat = 0; K.power = 0; K.hour = turn < 0 ? -1 : turn % 12; K.next = turn < 0 ? 0 : (K.hour + 1) % 12; shun(); if (K.hour < 0) return; extra = { t: 0, r: EDGE, hit: new Set(), list: [], n: 0 }; look.begin(K.hour, K.name); if (!fresh) { extra.old = true; return; }
    tolls = K.hour ? 1 : 12; tollT = .1; G.events.emit('hour', { hour: K.hour, name: K.name }); const S = START[K.name]; S?.(); }
  /** A random place in the wedge that is awake. */
  const spot = (out, r0 = RIM + 2, r1 = EDGE - 5) => { const r = Math.sqrt(r0 * r0 + rnd() * (r1 * r1 - r0 * r0)), a = (K.hour + .06 + rnd() * .88) * TAU / 12; return out.set(sin(a) * r, ground(sin(a) * r, -cos(a) * r), -cos(a) * r); };
  const inside = () => { const L = []; for (const a of actors()) if (a.alive !== false && a.pos && K.bad(a.pos)) L.push(a); return L; };
  /** Near somebody in the wedge most of the time, anywhere in it otherwise. */
  const aim = (out, near, far) => { const L = inside(), a = L.length && rnd() < .7 ? L[rnd() * L.length | 0] : null; if (!a) return spot(out); const q = rnd() * TAU, r = near + rnd() * (far - near); out.set(a.pos.x + cos(q) * r, 0, a.pos.z + sin(q) * r); out.y = ground(out.x, out.z); return K.bad(out) ? out : spot(out); };
  const hurt = (a, kind, amount, part, o) => { if (a.sleeping && a.mind) G.rivals?.mind?.wake?.(a); return G.combat?.damage?.(a, { part: part || PARTS[rnd() * PARTS.length | 0], kind, amount, by: null, ...o }); };
  /** So much of what kills somebody here. At 1 they are dead. */
  const take = (a, k, name) => { const d = (dose.get(a) || 0) + k; dose.set(a, d); say(a, name); if (d >= 1) { dose.delete(a); G.combat?.kill?.(a, CAUSE[name], null); } return d; };
  /** The slow ones: everybody inside gets their share, and now and then a burn that can be seen. */
  const soak = (dt, name, k, who, mark = .07) => { if (k <= 0) return; for (const a of actors()) if (a.alive !== false && a.pos && who(a)) { const d = take(a, k * dt / LAST[name], name); if (a.alive !== false && mark && rnd() < dt * .55 * k) { hurt(a, 'burn', mark * (.7 + rnd() * .6)); if (a.isPlayer) play('sizzle', a.eye || a.pos, .5); } if (a.vitals) a.vitals.stamina = min(a.vitals.stamina ?? 1, 1.05 - d * .7); } };
  const START = {
    pack() { const p = spot(v, 88, 104).clone(); brought = G.creatures?.bring?.('wolf', p, 3) || []; play('wolf_howl', p, 1.3); },
    snakes() { for (let i = 0; i < 5; i++) { const p = aim(v, 4, 9).clone(); brought.push(...(G.creatures?.bring?.('snake', p, 1) || [])); } play('snake_hiss', v, 1); },
    wasps() { for (let i = 0; i < 3; i++) G.creatures?.wasps?.swarm?.(aim(v, 5, 9).clone(), len() - 8); } };
  const every = (dt, a, b) => { if ((beat -= dt) > 0) return false; beat = a + rnd() * (b - a); return true; };
  const DO = {
    lightning(dt, s, k) { if (k < .15 || !every(dt, 3.2, 6.5)) return; aim(v, 1.2, 8); w.copy(v); G.weather?.lightning?.(w); G.fx?.spark?.(w); G.fx?.smoke?.(w); G.fx?.leaves?.(w, 14); play('thunder', w, 1.6); for (const a of actors()) { if (a.alive === false || !a.pos) continue; const d = a.pos.distanceTo(w); if (d < 4.5) { say(a, 'lightning'); const n = d < 1.4 ? .8 : .42 * (1 - d / 5); hurt(a, 'burn', n, d < 1.4 ? 'chest' : null, { point: w.clone() }); if (a.vitals) a.vitals.daze = min(1, (a.vitals.daze || 0) + n); if (d < 1.4 && !a.isPlayer && rnd() < .4) G.combat?.kill?.(a, 'lightning', null); if (d < 3) G.combat?.knock?.(a, 1.5, null); if (a.isPlayer) G.player.flash(.2, .7 - d * .12); } } },
    rain(dt, s, k) { soak(dt, 'rain', k, a => K.bad(a.pos), .06); },
    // a bank of it rolls down from the rim to the beach
    mist(dt, s, k) { const e = extra; e.r = EDGE - (EDGE - RIM - 2) * min(1, s / len() * 1.35); e.k = k; soak(dt, 'mist', k, a => K.bad(a.pos) && hypot(a.pos.x, a.pos.z) > e.r - 2 && hypot(a.pos.x, a.pos.z) < e.r + 34 && a.pos.y < ground(a.pos.x, a.pos.z) + 7); },
    pack(dt) { if (every(dt, 14, 22) && brought.length) { const c = brought.find(x => x.alive); if (c) play('wolf_howl', c.pos, 1.2); } },
    // whoever is dear to you, screaming, just out of sight
    voices(dt, s, k) { if (k < .2 || !every(dt, 1.8, 4.2)) return; const L = inside(), f = rnd() < .5; aim(v, 6, 13); v.y += 4; if (L.length) { play('scream', v, 1.1, .92 + rnd() * .2, { sex: f ? 'f' : 'm' }); if (rnd() < .35) G.events.emit('noise', { pos: v.clone(), loudness: .5, by: null }); } for (const a of L) { say(a, 'voices'); if (a.sleeping && a.mind) G.rivals?.mind?.wake?.(a); const q = a.vitals; if (q) { q.daze = min(.75, (q.daze || 0) + .055); q.stamina = max(0, (q.stamina ?? 1) - .07); q.sleep = max(0, (q.sleep ?? 1) - .012); } if (a.mind) a.mind.fear = min(1, a.mind.fear + .16); else G.player.flash(0, .16); } },
    fire(dt, s, k) { const e = extra; e.r = EDGE - 2 - (EDGE - RIM - 5) * min(1, s / len() * 1.25); look.fire(dt, e.r, k); if (every(dt, 2, 3.5)) play('fire', at3(e.r), 1.5); soak(dt, 'fire', k, a => { const r = hypot(a.pos.x, a.pos.z); return K.bad(a.pos) && r > e.r - 1.6 && r < e.r + 22; }, .1); },
    snakes(dt) { if (every(dt, 9, 14) && brought.length < 9) { const L = inside(); if (L.length) { brought.push(...(G.creatures?.bring?.('snake', aim(v, 3.5, 7).clone(), 1) || [])); play('snake_hiss', v, 1); } } },
    trees(dt, s, k) { const e = extra; if (k > .2 && every(dt, 5, 8.5)) { aim(v, 5, 11); const L = inside(); let a = rnd() * TAU, b = 1e9; for (const x of L) { const d = hypot(x.pos.x - v.x, x.pos.z - v.z); if (d < b && d < 13) { b = d; a = Math.atan2(x.pos.z - v.z, x.pos.x - v.x) + (rnd() - .5) * .5; } } look.fell(v, a, 13); play('timber', v, 1.6); }
      for (const f of look.falling(dt)) { play('tree_crash', f.mid, 1.7); G.events.emit('noise', { pos: f.mid.clone(), loudness: .8, by: null }); for (let i = 0; i < 3; i++) G.fx?.leaves?.(w.lerpVectors(f.from, f.to, .4 + i * .3).setY(w.y + .6), 10); for (const x of actors()) { if (x.alive === false || !x.pos) continue; const dx = f.to.x - f.from.x, dz = f.to.z - f.from.z, q = max(0, min(1, ((x.pos.x - f.from.x) * dx + (x.pos.z - f.from.z) * dz) / (dx * dx + dz * dz))), d = hypot(x.pos.x - f.from.x - dx * q, x.pos.z - f.from.z - dz * q); if (d > 1.15 || x.pos.y > f.from.y + 4) continue; say(x, 'trees'); if (d < .5 && !x.isPlayer && rnd() < .5) G.combat?.kill?.(x, 'crush', null); else { hurt(x, 'blunt', .85 - d * .35, d < .5 ? 'chest' : 'legL', { dir: up }); G.combat?.knock?.(x, 2.4, null); } } } },
    wasps(dt, s, k) { if (k > .3 && every(dt, 15, 22) && inside().length) G.creatures?.wasps?.swarm?.(aim(v, 6, 9).clone(), 22); },
    heat(dt, s, k) { soak(dt, 'heat', k, a => K.bad(a.pos), 0); for (const a of actors()) if (a.alive !== false && a.vitals && a.pos && K.bad(a.pos)) { a.vitals.water = max(0, a.vitals.water - dt * .0075 * k); a.vitals.warmth = min(1, a.vitals.warmth + dt * .05); } },
    // It gathers at the rim, roars, and runs down to the lake. Twice in an hour.
    wave(dt, s) { const e = extra, half = len() / 2, q = s % half, go = 11, speed = 8.5; if (e.n !== floor(s / half) + 1) { e.n = floor(s / half) + 1; e.hit.clear(); if (q < 4) play('roar', at3(EDGE - 8), 1.6, .5); } const r = EDGE + 2 - (q - go) * speed; e.r = q < go - 3 || r < SHORE - 8 ? null : min(EDGE + 2, r); e.h = 4.2 * min(1, max(0, (q - go + 3) / 3)) * min(1, max(0, (r - SHORE + 8) / 14)); if (e.r === null || q < go) return; if (every(dt, 1.1, 1.6)) play('surge', at3(e.r), 1.7) || play('water', w, 1.7);
      for (const a of actors()) { if (a.alive === false || !a.pos || e.hit.has(a) || !K.bad(a.pos, 6)) continue; const d = hypot(a.pos.x, a.pos.z); if (d < e.r - .8 || d > e.r + 6 || a.pos.y > ground(a.pos.x, a.pos.z) + e.h) continue; e.hit.add(a); say(a, 'wave'); const c = SHORE + 1 + rnd() * 3; w.set(a.pos.x / d * c, 0, a.pos.z / d * c); w.y = ground(w.x, w.z); if (a.vitals) { a.vitals.wet = 1; a.vitals.stamina = max(0, (a.vitals.stamina ?? 1) - .4); } hurt(a, 'blunt', .2 + rnd() * .3, null, { dir: v.set(-a.pos.x / d, 0, -a.pos.z / d) }); if (a.alive === false) continue; if (a.isPlayer) { G.player.view?.cut?.(); G.player.move.ride(w.x - a.pos.x, w.y + .05 - a.pos.y, w.z - a.pos.z); play('splash', w, 1.4); } else if (!a.climbing) { a.breath = min(a.breath ?? 1, .5); e.list.push({ a, x: w.x, z: w.z }); G.combat?.knock?.(a, 2, null); } }
      for (const o of e.list) { const p = o.a.pos, d = hypot(p.x, p.z); if (d <= hypot(o.x, o.z) + .5 || d < e.r) continue; const l = max(hypot(o.x, o.z), min(d, e.r + 1)) / d; p.x *= l; p.z *= l; p.y = max(ground(p.x, p.z), G.water?.level ?? -9); } if (e.r < SHORE) e.list.length = 0; },
    thorns(dt, s, k) { look.thorns(k); if (!every(dt, .35, .35) || k < .5) return; for (const a of actors()) { if (a.alive === false || !a.pos || !K.bad(a.pos)) continue; const sp = a.vel ? hypot(a.vel.x, a.vel.z) : a.speed || 0; if (sp < .9 || (a.crouch || 0) > .4 && sp < 1.3 || !look.thorn(a.pos, .8)) continue; say(a, 'thorns'); hurt(a, 'pierce', .05 + rnd() * .04, rnd() < .5 ? 'legL' : 'legR'); if (a.vitals) a.vitals.venom = min(1, (a.vitals.venom || 0) + .11); } } };
  /** On the front line, in the middle of the wedge. */ const at3 = r => { const d = hourDir(K.hour + .5); return w.set(d.x * r, ground(d.x * r, d.z * r) + 1, d.z * r); };
  G.save?.register?.('clock', { version: 1, save: () => on() ? { told: [...told], dose: [...dose].map(([a, d]) => [actors().indexOf(a), d]) } : undefined, load(d) { told.clear(); for (const k of d.told) told.add(k); dose.clear(); for (const [i, n] of d.dose) if (actors()[i]) dose.set(actors()[i], n); was = -2; } });
  return K;
}
