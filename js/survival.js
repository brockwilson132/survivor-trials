// Staying alive: needs, wounds, crafting, traps, fire and shelter, the same for the player and every rival.
//   recipes, craft(actor, id), use(actor, itemId, target?), treat(actor, wound, itemId, patient?), place(kind, pos, actor?, options?), trapAt(pos, actor?)
//   advise(actor) most urgent need, drink/eat, warmth(pos), flame(x,z), disarm(trap, actor), openCrate(crate, actor), search(actor, body)
//   sleep {asleep, kind, rate, wake(why)}: the player dozes off by crouching, lowering both hands and keeping still
//   forage {seed, regrow, left, provide, lift, smell} where food comes from, see survival-food.js; pace.food speeds hunger up or down
//   actor.fx {speed, steady, vision, staminaMax, pain, limp, crawl, shiver, awake, hunger, grip{left,right}} is kept up to date for everyone.
import * as THREE from 'three';
import { knowsWild } from './knacks.js';
import * as VI from './survival-vitals.js';
import { recipes, is, find, idOf } from './survival-recipes.js';
import { createProps } from './survival-props.js';
import { createBuild, TRAPS, KIND } from './survival-build.js';
import { createHandwork } from './survival-hands.js';
import { createSleep } from './survival-sleep.js';
import { createFood } from './survival-food.js';
import { createHint } from './survival-hint.js';
import { createCare } from './survival-care.js';
import { createPoison } from './survival-poison.js';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
export function create(G) {
  const S = { recipes, KIND, standIns: [], is, idOf, advise: VI.advise, addWound: VI.addWound, pace: VI.PACE }, env = { temp: .66, rain: 0, wind: 0, inWater: 0, cover: 0, fire: 0, sleeping: false, exertion: 0, clothing: .3, wading: false, dark: 0, chill: 0 }, clocks = new Map(), t0 = new THREE.Vector3(); let build, hands, props, turn = 0, all = [], allT = -1;
  const defs = () => G.items?.defs || {};
  S.real = tag => find(defs(), tag);
  S.actors = () => { if (allT === G.time && all.length) return all; allT = G.time; all.length = 0; const m = G.match?.actors; if (m?.length) for (const a of m) all.push(a); else { if (G.player?.actor) all.push(G.player.actor); for (const r of G.rivals?.list || []) all.push(r); } for (const x of S.standIns) all.push(x); return all; };

  // ---- carrying ----
  S.count = (a, tag) => { let n = 0; for (const id in a.inv || {}) if (a.inv[id] > 0 && (id === tag || is(id, tag))) n += a.inv[id]; for (const s of ['left', 'right']) { const id = idOf(a.held?.[s]); if (id && (id === tag || is(id, tag))) n++; } return n; };
  S.gain = (a, id, n = 1) => { if (!id) return; a.inv ||= {}; const b = a.inv[id] || 0; if (G.items?.give && defs()[id]) { try { G.items.give(a, id, n); } catch {} } if ((a.inv[id] || 0) === b) a.inv[id] = b + n; };
  function dropFrom(a, tag, skip) { for (const id in a.inv) if (a.inv[id] > 0 && (id === tag || is(id, tag))) { if (--a.inv[id] <= 0) delete a.inv[id]; return id; } for (const s of ['left', 'right']) { const it = a.held?.[s]; if (it && it !== skip?.[0] && it !== skip?.[1]) { const id = idOf(it); if (id === tag || is(id, tag)) { S.unhand(a, s); return id; } } } if (a.isPlayer) { const it = nearLoose(a, tag); if (it) { const id = idOf(it); G.items.remove(it); it.mesh?.removeFromParent?.(); return id; } } return null; }
  S.dropFrom = dropFrom;
  /** Empties a hand and destroys what was in it. */
  S.unhand = (a, side) => { const it = a.held?.[side]; if (!it) return; if (a.isPlayer && G.player?.hands?.pop) G.player.hands.pop(side); a.held[side] = null; if (typeof it === 'object') { G.items?.remove?.(it); it.mesh?.removeFromParent?.(); } };
  const nearLoose = (a, tag, r = 1.3) => { const L = G.items?.near?.(a.pos, r); if (L) for (const x of L) { const it = x.item || x; if (it && !it.holder && !it.cooking && is(idOf(it), tag)) return it; } return null; }; S.nearLoose = nearLoose;
  const reachCount = (a, tag) => { let n = S.count(a, tag); if (a.isPlayer) { const L = G.items?.near?.(a.pos, 1.3); if (L) for (const x of L) { const it = x.item || x; if (it && !it.holder && is(idOf(it), tag)) n++; } } return n; }; S.reachCount = reachCount;

  // ---- crafting ----
  const needs = c => { const n = {}; if (c.a) n[c.a] = 1; if (c.b) n[c.b] = (n[c.b] || 0) + 1; for (const t in c.extra || {}) n[t] = (n[t] || 0) + c.extra[t]; for (const t in c.parts || {}) n[t] = (n[t] || 0) + c.parts[t]; return n; };
  /** Which of the recipe's alternatives this person can supply, or null. */
  function supply(a, c) { const n = needs(c), al = c.alt && c.kind !== 'hand' ? 'a' : 'b'; const test = o => { for (const t in o) if (reachCount(a, t) < o[t]) return false; return true; }; if (test(n)) return n; for (const t of c.alt || []) { const o = needs({ ...c, [al]: t }); if (test(o)) return o; } return null; }
  S.canCraft = (a, id) => { const c = recipes[id]; return !!(c && supply(a, c)); };
  /** Uses the parts up and gives the result. The player gets here only by doing the work with their hands. Returns the item id, the placed object, or null. */
  S.craft = (a, id, o = {}) => { const c = recipes[id]; if (!c) return null; VI.ensure(a); if (c.kind === 'place') { const n = supply(a, c); if (!n) return null; const x = S.place(c.place || (id === 'repair' ? 'repair' : id), o.pos || a.pos, a, o); if (!x) return null; for (const t in n) for (let i = 0; i < n[t]; i++) dropFrom(a, t); done(a, id); return x; }
    if (c.kind === 'body') return S.pad(a, o.part || 'armL', a) ? 'padding' : null; const n = supply(a, c); if (!n) return null; for (const t in n) { const keep = c.keep?.includes('b') && (t === c.b || c.alt?.includes(t)); if (keep) continue; for (let i = 0; i < n[t]; i++) dropFrom(a, t); }
    if (c.coat) { const it = S.coatable(a); if (it) it.coated = 4; else a.coated = 4; done(a, id); return 'coat'; } const out = find(defs(), c.out) || c.out[0]; S.gain(a, out, c.n || 1); done(a, id); return out; };
  S.coatable = a => ['left', 'right'].map(s => a.held?.[s]).find(i => i && typeof i === 'object' && ['blade', 'dart', 'arrow', 'stake'].some(t => is(idOf(i), t))) || null;
  const done = S.done = (a, id) => { G.audio?.play?.('craft', { pos: a.pos }); G.events.emit('craft', { id, actor: a }); };

  // ---- treating ----
  const LIMB = VI.LIMB;
  /** itemId may be a tag, an item, or 'press'. The player's hand gestures end here too. Emits treat {actor: patient, by}. */
  S.treat = (healer, w, item, patient) => { const id = idOf(item); if (!patient) patient = S.actors().find(a => a.health?.wounds?.includes(w)) || healer; if (!w) w = S.worst(patient, id); if (!w) return false; VI.ensure(patient); VI.normalise(w); const has = t => id === t || is(id, t), sk = healer.skill?.medic ?? .3; let ok = false, used = true;
    if (id === 'press' || !id) { w.pressed = Math.max(w.pressed, 6); used = false; ok = true; }
    else if (w.latched) { G.creatures?.pluck?.(G.creatures.attached.find(l => l.wound === w), has('lighter') || has('antiseptic') ? 'heat' : 'pull'); used = false; ok = true; }
    else if (id === 'strip') { patient.health.strips = (patient.health.strips || 0) + 1; w.dressed = Math.max(w.dressed, .55); w.flow *= .8; used = false; ok = true; }
    else if (has('tourniquet')) { if (!LIMB[w.part] || w.flow < .0004) return false; w.tourniquet = 1; w.bound = 0; ok = true; }
    else if (has('suture')) { w.closed = true; w.flow *= .15; w.severity *= .85; patient.shock = clamp((patient.shock || 0) + .2 - sk * .15); ok = true; }
    else if (has('splint') || has('stick')) { if (!w.broken) return false; w.splinted = true; ok = true; }
    else if (has('antiseptic')) { w.clean = true; w.infection *= .55; w.dirty = .3; patient.shock = clamp((patient.shock || 0) + .12); ok = true; }
    else if (has('poultice') || has('herb') && !is(id, 'bandage')) { w.clean = w.clean || has('poultice'); w.infection *= .7; w.dirty *= .5; w.dressed = Math.max(w.dressed, has('poultice') ? .55 : .3); ok = true; }
    else if (has('antibiotic')) { patient.vitals.antibiotic = 260; ok = true; } else if (has('painkiller')) { patient.vitals.painkiller = 240; ok = true; } else if (has('antivenom')) { patient.vitals.venom *= .08; ok = true; }
    else if (has('bandage')) { w.dressed = Math.min(1, .9 + sk * .1); w.flow *= .75; w.dirty *= .6; w.packed = true; ok = true; } else if (has('cloth') || has('tape')) { w.dressed = .72; w.flow *= .85; w.dirty = Math.max(w.dirty, 1.15); ok = true; }
    else if (defs()[id]?.type === 'med') { w.dressed = Math.max(w.dressed, .7); w.clean = true; ok = true; }
    if (!ok) return false; if (id !== 'press' && id) VI.ease(patient, w); if (used && healer.inv && !(healer.isPlayer && healer._handwork)) dropFrom(healer, id); if (id !== 'press' && id) { G.audio?.play?.('bandage', { pos: patient.pos }); G.events.emit('treat', { actor: patient, by: healer, wound: w, item: id }); } return true; };
  /** The wound an item would help most. */
  S.worst = (a, id) => { let b = null, bs = 0; for (const w of a.health?.wounds || []) { VI.normalise(w); let s = w.bleeding * 100 + w.severity * .3 + w.infection; if (id) { if (is(id, 'tourniquet') && (!LIMB[w.part] || w.tourniquet)) s = 0; else if (is(id, 'splint') && (!w.broken || w.splinted)) s = 0; else if (is(id, 'suture') && w.closed) s = 0; else if (is(id, 'antiseptic') && w.clean) s *= .1; else if (is(id, 'bandage') && w.dressed > .7) s *= .1; } if (s > bs) { bs = s; b = w; } } return b; };
  /** Eat, drink, treat, wear or light something. */
  S.use = (a, item, target) => { const id = idOf(item), d = defs()[id] || {}; VI.ensure(a); if (is(id, 'antibiotic') || is(id, 'painkiller') || is(id, 'antivenom')) { const p = target?.health ? target : a, v = p.vitals; if (is(id, 'antibiotic')) v.antibiotic = 260; else if (is(id, 'painkiller')) v.painkiller = 240; else { v.venom *= .08; v.toxin *= .25; } if (!a._handwork) dropFrom(a, id); G.audio?.play?.('drink', { pos: a.pos, gain: .5 }); G.events.emit('treat', { actor: p, by: a, item: id }); return true; }
    if (d.type === 'med' || is(id, 'bandage')) { const p = target?.health ? target : a, w = target?.kind ? target : S.worst(p, id); return w ? S.treat(a, w, id, p) : false; }
    if (is(id, 'bottle') || /water|juice/.test(id)) { const it = typeof item === 'object' ? item : null, k = S.vessel(it); if (it) { if (k.amount <= 0) return false; const n = Math.min(.25, k.amount); k.amount -= n; S.drink(a, n * .55, k.quality); return true; } S.drink(a, .4, 'filtered'); if (/water/.test(id) && !is(id, 'bottle')) dropFrom(a, id); return true; }
    if (d.type === 'food' || S.food(id)) { const f = S.food(id); if (!a.isPlayer && f.toxin && (knowsWild(a) || S.poison?.on && S.poison.knows(a))) { if (!a._handwork) dropFrom(a, id); return true; } const hot = !a.isPlayer && defs()[id]?.raw && S.warmth(a.pos) > .1; if (hot) S.forage?.smell(a.pos, a, 9); VI.eat(a, f.food * (hot ? 3 : 1), f.water, hot ? 0 : f.risk, f.toxin); if (!a._handwork) dropFrom(a, id); G.audio?.play?.('eat', { pos: a.pos }); G.events.emit('eat', { actor: a, item: id }); return true; }
    if (is(id, 'torch')) { if (typeof item === 'object') { S.torch(item, true); return true; } return false; } if (is(id, 'hide') || is(id, 'cloth') || is(id, 'tape')) return S.pad(a, typeof target === 'string' ? target : 'chest', a, id); return false; };
  /** What a food does. Raw meat and unknown plants carry a risk. */
  S.food = id => { const d = defs()[id]; if (d?.food) return { food: d.food, water: d.water || 0, risk: d.raw ? .3 : 0, toxin: d.toxin || 0 }; if (is(id, 'rawmeat')) return { food: .16, water: 0, risk: .3 }; if (is(id, 'rawfish')) return { food: .14, water: .02, risk: .18 }; if (/cooked|roast|grilled/.test(id)) return { food: .42, water: .03, risk: 0 }; if (/berry|berries|fruit|apple/.test(id)) return { food: .1, water: .08, risk: 0 }; if (/mushroom|root|grub/.test(id)) return { food: .13, water: .02, risk: .04 }; if (/stew|soup/.test(id)) return { food: .5, water: .15, risk: 0 }; if (d?.type === 'food') return { food: d.food ?? clamp(.22 + (d.mass || .2) * .4, .2, .5), water: d.water ?? 0, risk: 0 }; return null; };
  S.drink = (a, amount, quality = 'dirty') => { VI.drink(a, amount, quality === 'raw' ? 'dirty' : quality); if (quality === 'salt' && a.isPlayer) G.ui?.toast?.('Salt water. It only makes you thirstier', { icon: 'water', col: '#f0a636', seconds: 4 }); G.audio?.play?.('drink', { pos: a.pos, gain: .6 }); G.events.emit('drink', { actor: a, quality }); };
  S.eat = VI.eat;
  /** Water carried by a bottle or pot: { amount 0..1, quality 'dirty'|'filtered'|'clean' }. */
  S.vessel = it => { if (!it) return { amount: 0, quality: 'clean' }; return it.water ||= { amount: /full|water/.test(idOf(it)) ? 1 : 0, quality: 'clean', heat: 0 }; };
  S.torch = (it, lit) => { if (typeof it !== 'object') return; it.lit = lit; it.burn ??= 210; if (lit) { it.flame ||= G.fx?.fire?.(it.mesh?.getWorldPosition?.(new THREE.Vector3()) || new THREE.Vector3(), .16) || null; G.audio?.play?.('ignite', { pos: it.mesh?.position }); } else { it.flame?.stop?.(); it.flame = null; } };
  /** Wraps padding round a body part. Combat lowers damage by padding[part]. */
  S.pad = (a, part, by = a, item) => { VI.ensure(a); const id = item ? idOf(item) : ['hide', 'cloth', 'tape'].find(t => S.count(a, t)); if (!id) return false; const v = is(id, 'hide') ? .42 : is(id, 'tape') ? .25 : .28; if ((a.padding[part] || 0) >= v) return false; a.padding[part] = v; if (!by._handwork) dropFrom(by, id); G.audio?.play?.('cloth', { pos: a.pos }); done(by, 'padding'); return true; };

  // ---- placing ----
  S.place = (kind, pos, by = null, o) => { const k = KIND[kind] || kind; if (!build) return null; if (k === 'repair') { const b = o?.bridge || nearBridge(pos, 3); return b && S.repair(b, by) ? b : null; } return build.place(k, pos, by, o); };
  const nearBridge = S.nearBridge = (p, r = 1) => { let n = null, bd = r; for (const b of G.world?.bridges || []) for (const e of [b.a, b.b]) if (e) { const d = e.distanceTo(p); if (d < bd) { bd = d; n = b; } } return n; };
  /** A rope lashed on at one end. A standing bridge gets stronger; one that has fallen stays down unless the world can hang it again. */
  S.repair = (b, by) => { if (b.broken || b.hp <= 0) { if (!b.repair) return false; b.repair(); } else { b.hpMax ??= Math.max(1, b.hp); if (b.hp >= b.hpMax * 1.5) return false; b.hp = Math.min(b.hpMax * 1.5, b.hp + b.hpMax * .5); } G.audio?.play?.('rope_creak', { pos: b.a }); if (by) done(by, 'repair'); return true; };
  /** Goes through a dead body's things. Takes one thing each call, best first. */
  S.search = (a, body) => { if (!body || body.alive !== false) return null; const b = S.forage.best(a, body.inv); if (!b) { body.searched = true; return null; } if (--body.inv[b] <= 0) delete body.inv[b]; G.audio?.play?.('cloth', { pos: body.pos }); G.events.emit('search', { actor: a, body, item: b }); return b; };
  S.hurt = (a, d) => { if (G.combat?.damage) return G.combat.damage(a, d); const w = VI.addWound(a, d.part, d.kind, d.amount, { by: d.by, point: d.point }); G.events.emit('hit', { target: a, by: d.by, part: d.part, kind: d.kind, amount: d.amount, point: d.point }); G.events.emit('wound', { actor: a, wound: w }); return d.amount; };
  /** World position of a body part, from the best source there is. */
  S.partPos = (a, part, out) => { if (G.combat?.partPos) return G.combat.partPos(a, part, out); const n = a.body?.parts?.[part]; if (n?.getWorldPosition) return n.getWorldPosition(out); const s = part.endsWith('L') ? -1 : part.endsWith('R') ? 1 : 0, y = a.yaw || 0, f = part[0], arm = f === 'a' || s && f === 'h', k = s * (arm ? .24 : .1), h = { head: 1.6, neck: 1.45, chest: 1.25, belly: 1 }[part] ?? (f === 'a' ? 1.15 : f === 'h' ? .95 : f === 'l' ? .5 : .08); return out.set(a.pos.x + Math.cos(y) * k, a.pos.y + h * (1 - (a.crouch || 0) * .4), a.pos.z - Math.sin(y) * k); };
  const eyeD = new THREE.Vector3(), eyeP = new THREE.Vector3(); S.looking = p => { G.camera.getWorldPosition(eyeP); G.camera.getWorldDirection(eyeD); const l = t0.copy(p).sub(eyeP).length(); return clamp((t0.dot(eyeD) / (l || 1) - .75) * 6, 0, 1.6); };

  // ---- bodies over time ----
  function envFor(a) { const w = G.weather, p = a.pos, depth = G.water?.depth?.(p.x, p.y, p.z) || 0, sh = build ? build.placed.length ? S.shelterAt(p) : 0 : 0, k = clocks.get(a); env.temp = clamp(w ? 1 - (w.cold ?? .34) : .66); env.rain = w?.rain || 0; env.wind = w?.wind ?? .2; env.dark = w?.dark || 0; env.cover = Math.max(sh, (G.world?.cover?.(p.x, p.z) || 0) * .35); if (a.bed === 'shelter') env.cover = Math.max(env.cover, .5); env.inWater = Math.min(depth, 1.7); env.wading = depth > .15; env.chill = G.frost?.chill(p) || 0; env.choke = G.frost?.choke(p) || 0; env.fog = G.arena?.def.pressure.kind === 'fog'; env.fire = S.warmth(p); env.sleeping = !!a.sleeping; env.rest = G.days?.long ? .35 : 1; let ex = a.isPlayer ? G.player?.exertion : a.exertion; if (ex === undefined) { ex = k.x === undefined ? 0 : clamp(hyp(p.x - k.x, p.z - k.z) / Math.max(.05, k.span) / 4.5); } k.x = p.x; k.z = p.z; env.exertion = clamp(ex); let c = .3; for (const id in a.inv || {}) { const d = defs()[id]; if (d?.type === 'wear') c += (d.warmth ?? .1) * 1.4; } for (const k in a.worn || {}) { const d = defs()[a.worn[k]?.id]; if (d) c += (d.warmth ?? .1) * 1.4; } env.clothing = Math.min(1, c); return env; }
  function tick(a, dt) { if (a.alive === false || !a.pos) return; VI.ensure(a); let k = clocks.get(a); if (!k) clocks.set(a, k = { t: Math.random() * .4 }); k.t += dt; const every = a.isPlayer ? .1 : .5; if (k.t < every) return; const d = k.span = k.t; k.t = 0; const e = envFor(a), why = VI.stepVitals(a, d, e); VI.recover(a, d, e.exertion); if (why) { a.alive !== false && (G.combat?.kill ? G.combat.kill(a, why, a.health.lastBy && why === 'blood loss' ? a.health.lastBy : null) : (a.alive = false, G.events.emit('death', { actor: a, by: null, cause: why }))); return; }
    if (!a.isPlayer && a.sleeping && a.vitals.sleep > .97) a.rested = true; }
  // coated edges
  function onHit(d) { const by = d.by; if (!by || !d.target || !['cut', 'pierce'].includes(d.kind)) return; const it = S.coatable(by); if (it?.coated > 0) { it.coated--; dose(d.target); } else if (!it && by.coated > 0) { by.coated--; dose(d.target); } }
  const dose = t => { if (t.isCreature) { t.bleed = (t.bleed || 0) + .012; return; } if (t.vitals) { t.vitals.venom = clamp((t.vitals.venom || 0) + .22); t.vitals.daze = clamp((t.vitals.daze || 0) + .35); } };

  S.init = async () => { props = createProps(G); S.poison = createPoison(G, S); build = S.build = createBuild(G, S, props); hands = S.hands = createHandwork(G, S, build, props); S.sleep = createSleep(G, S); S.sleep.init(); S.forage = createFood(G, S, props); S.forage.init(); S.care = createCare(G, S); S.hint = createHint(G, S); S.about = S.hint.about; S.placed = build.placed; S.fires = build.fires; S.crates = build.crates; G.events.on('hit', onHit); G.events.on('surge', ({ surge }) => S.washIn(surge)); };
  /** A surge leaves locked crates along the new shore. */
  S.washIn = (n = 1) => { const L = G.world?.spots?.crates; if (!L?.length) return []; const lv = (G.water?.level ?? 0), rise = G.arena?.falls ? (G.frost?.next ?? 9) - 3.2 : { 1: 4, 2: 9, 3: 15 }[n] ?? lv; /* where it comes from above: just under the new line */ const c = L.map(p => ({ p: p.pos || p, s: -Math.abs((p.pos || p).y - rise - .8) + G.rng() * 2 })).filter(x => !build.crates.some(k => hyp(k.pos.x - x.p.x, k.pos.z - x.p.z) < 3)).sort((a, b) => b.s - a.s).slice(0, 5); return c.map(x => build.place('crate', x.p, null, { yaw: G.rng() * 6.28 })); };
  S.reset = () => { clocks.clear(); allT = -1; for (const it of S.loose) S.torch(it, false); S.loose.clear(); S.spent = null; build?.reset(); hands?.reset(); S.sleep?.reset(); S.forage?.reset(); S.poison?.reset(); S.hint?.reset(); S.care?.reset(); for (const a of S.actors()) { a.fx = undefined; a.padding = {}; a.coated = 0; a.snared = null; VI.ensure(a); } };
  S.update = dt => { if (!build || dt <= 0) return; const A = S.actors(); if (G.state === 'play' || G.state === 'dead' || S.standIns.length || !G.match) for (const a of A) tick(a, dt); else for (const a of A) { VI.ensure(a); if (a.isPlayer) VI.recover(a, dt, G.player?.exertion || 0); }
    S.torches.length = 0; for (const a of A) for (const s of ['left', 'right']) { const it = a.held?.[s]; if (it && it.lit) torchTick(it, dt, a); } for (const it of S.loose) if (it.gone || it.state === 'holstered') { S.torch(it, false); S.loose.delete(it); } else if (it.lit && !it.holder) torchTick(it, dt, null); build.update(dt); S.forage.update(dt); S.poison?.update(dt); const z = S.sleep.update(dt); hands.show('rest', z, S.sleep.at); if (!S.sleep.asleep) hands.update(dt); S.hint.update(dt); S.care.update(dt); };
  S.loose = new Set(); const pool = Array.from({ length: 8 }, () => new THREE.Vector3());
  function torchTick(it, dt, a) { const p = pool[S.torches.length % 8]; if (it.mesh) { const len = it.def?.length || .55; p.set(0, 0, 0); it.mesh.updateWorldMatrix?.(true, false); const g = it.mesh.userData?.tip; if (g) p.copy(g); else p.set(0, 0, -(it.def?.reach || len * .8)); it.mesh.localToWorld(p); } else p.copy(a.pos).setY(a.pos.y + 1.4); it.burn -= dt * (1 + (G.weather?.rain || 0) * 1.6); S.loose.add(it); if (it.flame?.pos) it.flame.pos.copy(p); if (G.water && (G.water.at?.(p.x, p.z) ?? G.water.level) > p.y || it.burn <= 0) { S.torch(it, false); S.loose.delete(it); if (it.burn <= 0 && a?.isPlayer) S.spent = it; return; } S.torches.push(p); }
  S.TRAPS = TRAPS; return S;
}
