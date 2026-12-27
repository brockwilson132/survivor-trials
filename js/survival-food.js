// Where food comes from: wild plants that run out and drown, hares in snares, fish on a line, things lifted from sleeping people, and what hunger gives away.
//   sites              places worth searching; left(pos) how many wild plants still stand near a point
//   seed()             plants this match's wild food; regrow(share) brings some of it back, for a new day
//   provide(rival)     one attempt by a rival to find something to eat; takes real plants, birds, fish and hares, true if it worked
//   lift(thief, sleeper) one thing out of a sleeping person's pack; smell(pos, by, dt) cooking or blood carries to people and wolves
import * as THREE from 'three';
import { knowsWild, knowsWater } from './knacks.js';
import { is, idOf } from './survival-recipes.js';
import { createWild } from './survival-wild.js';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, hyp = Math.hypot, SIDES = ['left', 'right'];
// [short match, match of several days]. high: patches on ground that stays dry after the first and after the second rise. limbs: mushrooms on the big branches, which only the last water reaches.
export const SUPPLY = { hares: [7, 11], patches: .72, low: [.9, 4.8, 36], high: [[4.8, 9.4, 18], [9.6, 20, 7]], limbs: 11, reeds: 8, snare: 210, bite: [9, 26], pace: [1, .62], starve: [1080, 2100], regrow: .4 };
export function createFood(G, S, props) {
  const by = p => G.days?.pick ? G.days.pick(p[0], p[1]) : p[0], F = { sites: [], hares: SUPPLY.hares[0], standing: 0, bushes: [], known: {}, wild: createWild(G) }, plants = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), lines = { left: null, right: null }, told = { hungry: false, starving: false }; let look = 0, trapT = 0, smellT = 0;
  const H = (x, z) => G.world?.height?.(x, z) ?? 0, level = (x, z) => G.water?.at?.(x, z) ?? G.water?.level ?? -1e3, deep = (x, z) => level(x, z) - H(x, z), me = () => G.player?.actor, say = (n, p, g = 1) => G.audio?.play?.(n, { pos: p, gain: g });

  // ---- wild plants: ordinary loose items, standing where they grow ----
  function plant(id, x, z, g = H(x, z)) { if (!Number.isFinite(g)) return null; const sit = /mushroom|palecap/.test(id) ? .05 : id === 'cattail' ? .02 : .05; q.setFromAxisAngle(UP, G.rng() * 6.283); q2.setFromAxisAngle(X, Math.PI / 2 + (G.rng() - .5) * (id === 'mushroom' ? .1 : .5)); return G.items?.spawn?.(id, v.set(x, g + sit, z), q.multiply(q2)) || null; }
  const FOREST = [['berries', 6, 3], ['mushroom', 1.3, 2], ['nightberries', 1.8, 2], ['palecap', .7, 2]], WINTER = [['berries', 5, 3], ['nightberries', .7, 2]]; let KINDS = FOREST;
  const raised = p => p.y - H(p.x, p.z) > 1, dry = p => level(p.x, p.z) < p.y;
  /** On a branch: a small cluster of mushrooms, close together so none hangs in the air. */
  function perch(p) { for (let i = 0; i < 2; i++) { const x = p.x + (G.rng() - .5) * .2, z = p.z + (G.rng() - .5) * .2, g = G.world.ground?.(x, p.y + .3, z); if (Math.abs(g - p.y) < .3) plant('mushroom', x, z, g); } }
  /** A bush with fruit on it at the height of a hand: [x, y, z, size, turn, r, g, b, kind]. The fruit hangs there as loose things, the bush itself stays when it has been picked. */
  function bush(id, p, n) { let B = F.bushes.find(b => hyp(b[0] - p.x, b[2] - p.z) < 1.3), g = B?.[1]; if (!B) { const t = G.rng() * 6.283, x = p.x + Math.cos(t), z = p.z + Math.sin(t); /* beside the spot, where other things may already lie */ g = H(x, z); if (!Number.isFinite(g) || Math.abs(g - p.y) > .7 || deep(x, z) > .05) return;  const night = id === 'nightberries'; B = [x, g, z, 1.1 + G.rng() * .35, G.rng() * 6.283, ...(night ? [.8, .66, .85] : [1.3, 1.45, .85]), night ? 1 : 0]; F.bushes.push(B); G.look?.ground?.plant?.(F.bushes); }
    const s = B[3], a = G.rng() * 6.283; id = B[8] ? 'nightberries' : 'berries'; for (let i = 0; i < n; i++) { const b = a + i * 6.283 / n, r = (.24 + G.rng() * .08) * s, y = g + (.42 + G.rng() * .3) * s; v2.set(Math.cos(b), .55, Math.sin(b)).normalize(); q.setFromUnitVectors(FWD, v2); G.items?.spawn?.(id, v.set(B[0] + Math.cos(b) * r, y, B[2] + Math.sin(b) * r), q); } }
  const v2 = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, -1);
  function patch(p) { if (raised(p)) return perch(p); let t = G.rng() * KINDS.reduce((n, k) => n + k[1], 0), k = KINDS[0]; for (const e of KINDS) { if ((t -= e[1]) < 0) { k = e; break; } } const a = G.rng() * 6.283; if (/berries/.test(k[0])) return bush(k[0], p, k[2] + 2); for (let i = 0; i < k[2]; i++) { const b = a + i * 2.1, r = .16 + G.rng() * .3, x = p.x + Math.cos(b) * r, z = p.z + Math.sin(b) * r; if (Math.abs(H(x, z) - p.y) < .6 && deep(x, z) < .05) plant(k[0], x, z); } }
  function reeds(n) { let made = 0; for (let i = 0; i < 500 && made < n; i++) { const x = (G.rng() - .5) * 228, z = -58 + G.rng() * 174, d = deep(x, z); if (d < .12 || d > .55 || plants.some(o => hyp(o.pos.x - x, o.pos.z - z) < 14)) continue; made++; for (let k = 0; k < 3; k++) { const it = plant('cattail', x + [0, .25, -.14][k], z + [0, .18, .24][k]); if (it) plants.push(it); } } }
  /** Dry ground between two heights, spread out: what is left to search once the low forest is under water. */
  function high([lo, hi, n]) { for (let i = 0, made = 0; i < 900 && made < n; i++) { const x = (G.rng() - .5) * 226, z = -56 + G.rng() * 170, y = H(x, z); if (y < lo || y > hi || F.sites.some(s => hyp(s.x - x, s.z - z) < 13)) continue; made++; F.sites.push(new THREE.Vector3(x, y, z)); } }
  function limbs(n) { const L = [...(G.world?.spots?.limbs || [])]; while (n-- > 0 && L.length) { const p = L.splice(G.rng() * L.length | 0, 1)[0]; F.sites.push(new THREE.Vector3(p.x, p.y, p.z)); } }
  /** How much grows here at all, 1 in a forest. */ const wild = () => G.arena?.def.wild ?? 1;
  F.seed = () => { F.sites = (G.world?.spots?.herb || []).map(s => s.pos || s); F.bushes = []; for (const h of [SUPPLY.low, ...SUPPLY.high]) high(h); limbs(SUPPLY.limbs); const little = wild(); KINDS = G.arena?.cold ? WINTER : FOREST; F.hares = Math.round(by(SUPPLY.hares) * (G.arena?.cold ? 1.6 : little)); /* little grows in the snow, but there are more tracks in it */ if (!G.items?.defs?.berries) return; for (const p of F.sites) if (G.rng() < SUPPLY.patches * (G.arena?.cold ? .9 : little) && dry(p)) patch(p); scan(); reeds(Math.round(SUPPLY.reeds * little)); scan(); G.look?.ground?.plant?.(F.bushes); };
  F.regrow = (share = SUPPLY.regrow) => { scan(); for (const p of F.sites) if (F.left(p) === 0 && G.rng() < SUPPLY.patches * share * wild() && dry(p) && !watched(p, 25)) patch(p); if (plants.length < 60) reeds(Math.round(SUPPLY.reeds * share * wild())); const most = Math.round(by(SUPPLY.hares) * (G.arena?.cold ? 1.6 : wild())); F.hares = Math.min(most, F.hares + Math.ceil(most * share)); G.creatures?.restock?.(); scan(); };
  /** Read from the items themselves, so a restored match needs nothing extra. Plants the water has covered are gone. */
  function scan(wash = true) { plants.length = 0; for (const it of G.items?.all || []) if (it.def?.wild && it.placed && !it.eph && !it.holder && !it.gone) plants.push(it); if (wash) for (let i = plants.length - 1; i >= 0; i--) { const it = plants[i]; if (level(it.pos.x, it.pos.z) - it.pos.y > (it.id === 'cattail' ? 1 : .3)) { plants.splice(i, 1); G.items.remove(it); } } F.standing = plants.length; }
  const watched = (p, r) => { for (const a of S.actors()) if (a.alive !== false && a.pos && hyp(a.pos.x - p.x, a.pos.z - p.z) < r) return true; return false; };
  F.left = (p, r = 7) => { let n = 0; for (const it of plants) if (!it.gone && !it.holder && it.def.toxin === undefined && Math.abs(it.pos.y - p.y) < 2.5 && hyp(it.pos.x - p.x, it.pos.z - p.z) < r) n++; return n; };
  const pull = it => { G.items.remove(it); const i = plants.indexOf(it); if (i >= 0) plants.splice(i, 1); F.standing = plants.length; };

  // ---- rivals live off the same supply ----
  const far = p => { const a = me(); return !a?.pos || hyp(a.pos.x - p.x, a.pos.z - p.z) > 22; };
  function game(kind, r, reach) { for (const g of G.creatures?.groups || []) if (g.kind === kind && hyp(g.pos.x - r.pos.x, g.pos.z - r.pos.z) < reach && far(g.pos)) { const m = g.m.find(m => m.alive); if (m) { m.alive = false; m.hidden = true; m.meat = 0; return true; } } return false; }
  F.provide = r => { if (S.poison?.on && S.poison.knows(r)) return S.poison.nibble(r); const sk = r.skill || {}, wise = knowsWild(r); let got = 0;
    for (const it of plants.filter(i => Math.abs(i.pos.y - r.pos.y) < 2.5 && hyp(i.pos.x - r.pos.x, i.pos.z - r.pos.z) < 7).sort((a, b) => (a.def.toxin ? 1 : 0) - (b.def.toxin ? 1 : 0))) { if (it.gone || it.holder || got >= 2) continue; if (it.def.toxin) { if (wise || got || r.vitals.food > .2 || G.rng() > .04) continue; } const id = it.id; pull(it); S.gain(r, id, 1); got++; if (S.use(r, id)) say('eat', r.pos, .5); }
    if (got) return true; const p = .14 + (sk.track ?? sk.snare ?? .3) * .3 + (wise ? .2 : 0);
    if (G.rng() < (knowsWater(r) ? p + .25 : p * .6) && game('fish', r, 60)) { S.gain(r, 'rawfish', 1); return true; }
    if (G.rng() < p && (game('bird', r, 55) || F.hares > 0 && far(r.pos) && F.hares-- > 0)) { S.gain(r, 'rawmeat', 1); return true; } return false; };

  /** A hungry rival picks what grows beside the way it is going. */
  function passing(r) { if (r.isPlayer || r.sleeping || r.climbing || !(r.vitals?.food < .62) || r.mind?.fight || S.poison?.on && S.poison.knows(r)) return; for (const it of plants) if (!it.gone && !it.holder && it.def.toxin === undefined && Math.abs(it.pos.y - r.pos.y) < 2 && hyp(it.pos.x - r.pos.x, it.pos.z - r.pos.z) < 2.6) { const id = it.id; pull(it); S.gain(r, id, 1); return; } }

  // ---- hares in snares ----
  function snares(dt) { for (const x of [...(S.placed || [])]) { if (x.kind !== 'snare' || x.sprung || x.arm > 0 || x.t < 40 || F.hares <= 0 || deep(x.pos.x, x.pos.z) > 0 || watched(x.pos, 11) || S.flame(x.pos.x, x.pos.z) > .1) continue; const good = .5 + (G.world?.cover?.(x.pos.x, x.pos.z) || 0) * .6 + (x.by?.skill?.snare ?? x.by?.skill?.trap ?? .3) * .7; if (G.rng() > dt * good / SUPPLY.snare) continue;
      F.hares--; S.build.spring(x, null); v.copy(x.pos); v.y += .12; x.catch = G.items?.spawn?.('hare', v) || null; G.events.emit('catch', { trap: x, by: x.by, item: x.catch }); } }

  // ---- a line in the water ----
  const shoal = (p, r) => { let b = null, bd = r; for (const g of G.creatures?.groups || []) if (g.kind === 'fish') { const d = hyp(g.pos.x - p.x, g.pos.z - p.z); if (d < bd && g.m.some(m => m.alive)) { bd = d; b = g; } } return b; };
  F.shoal = shoal;
  const reel = s => { const L = lines[s]; if (L) { props?.remove?.(L.mesh); lines[s] = null; } };
  /** What the line in this hand is doing, for the label: [icon, words]. */
  F.line = it => { const a = me(), s = SIDES.find(s => a?.held?.[s] === it); if (!s) return null; const L = lines[s]; return !L ? ['water', 'Hold it over deep water'] : L.bite > 0 ? ['up', 'A bite! Pull up!'] : !L.school ? ['no', 'No fish near. Try another place'] : G.input.hands[s].vel.length() > .8 ? ['no', 'Keep still, you scare them'] : ['food', 'Fish are near. Keep still']; };
  function fishing(dt) { const a = me(), P = G.player; for (const s of SIDES) { const it = a?.held?.[s]; if (!it || !is(idOf(it), 'fishline') || a.alive === false || G.state !== 'play') { reel(s); continue; }
      const h = G.input.hands[s], p = P.hands?.palm?.(s) || h.pos, lv = level(p.x, p.z), over = p.y - lv, auto = !G.input.xr && G.input.keys?.has?.('KeyG'); if (deep(p.x, p.z) < .3 || over < -.05 || over > 1.9) { reel(s); continue; }
      const L = lines[s] ||= { mesh: props?.add?.('line', p, 0, new THREE.Vector3(.12, 1, .12)), t: 0, need: 0, bite: 0, school: null, look: 0 }, len = over + .3 + (L.bite > 0 ? .12 : 0); if (L.mesh) { L.mesh.pos.copy(p); L.mesh.scale.set(.12, Math.max(.1, len), .12); props.sync(L.mesh); }
      if (L.bite > 0) { L.bite -= dt; if ((L.buzz = (L.buzz || 0) - dt) <= 0) { L.buzz = .09; h.pulse(.95, 60); } if (h.vel.y > .9 || auto && L.bite < .5) land(s, L, p); else if (L.bite <= 0) { L.t = 0; L.need = 0; say('splash_small', p, .5); } continue; }
      if ((L.look -= dt) <= 0) { L.look = 1; L.school = shoal(p, 16); if (L.school) { const g = L.school; if (hyp(g.pos.x - p.x, g.pos.z - p.z) > 1.4) { g.goal.set(p.x, 0, p.z); g.t = 3; } } } if (!L.school) continue;
      if (!L.need) L.need = (SUPPLY.bite[0] + G.rng() * SUPPLY.bite[1]) * (1.25 - (a.skill?.swim ?? .3) * .4); // a jerky hand scares them off
      const near = hyp(L.school.pos.x - p.x, L.school.pos.z - p.z) < 6; if (h.vel.length() > .8) L.t = Math.max(0, L.t - dt * 3); else if (near) L.t += dt; if (L.t > L.need) { L.bite = 1.1; L.buzz = 0; say('drip', p, 1); } } }
  function land(s, L, p) { const m = L.school?.m.find(m => m.alive), g = L.school; L.t = L.need = L.bite = 0; if (!m) return; m.alive = false; m.hidden = true; m.meat = 0; g.quick = 1.4; const o = s === 'left' ? 'right' : 'left', a = me(); say('splash_small', p, 1); G.water?.splash?.(p, .3); G.input.hands[s].pulse(1, 120); if (a.held[o]) { v.copy(a.pos); v.y += .4; G.items?.spawn?.('rawfish', v); } else S.hands.put('rawfish', o); G.events.emit('harvest', { actor: a, creature: m, item: 'rawfish' }); G.events.emit('noise', { pos: a.pos, loudness: .2, by: a }); }

  // ---- stealing from the sleeping ----
  F.sleeper = (a, p, r = .95) => { for (const o of S.actors()) if (o !== a && o.alive !== false && o.sleeping && o.pos && !o.isPlayer && hyp(o.pos.x - p.x, o.pos.z - p.z) < r && Math.abs(p.y - o.pos.y) < .95) return o; return null; };
  const wants = (a, id) => { const d = G.items?.defs?.[id]; return (d?.value ?? .1) + (d?.type === 'food' ? .2 + (1 - (a.vitals.food ?? 1)) * .9 : 0); };
  /** The best thing in a pack for this person: food counts for more the hungrier they are. */
  F.best = (a, inv, skip) => { let b = null, bv = -1; for (const id in inv || {}) if (inv[id] > 0 && id !== skip) { const w = wants(a, id); if (w > bv) { bv = w; b = id; } } return b; };
  F.lift = (a, o, shake = 0) => { const id = F.best(a, o.inv, o.mind?.wep), risk = .1 + (1 - (a.skill?.stealth ?? .3)) * .16 + shake * .5; let got = null; if (id) { if (--o.inv[id] <= 0) delete o.inv[id]; got = id; if (o.mind) o.mind.robbed = true; say('cloth', o.pos, .5); G.events.emit('theft', { by: a, from: o, item: id }); }
    if (G.rng() < risk) { o.sleeping = false; if (o.mind) { const m = o.mind; m.act = null; m.goalUntil = 0; m.think = .1; m.robbed = false; if (a.ix >= 0 && m.grudge) m.grudge[a.ix] = clamp((m.grudge[a.ix] || 0) + .7); m.fear = Math.min(1, (m.fear || 0) + .2); } G.rivals?.say?.(o, 'steal'); G.events.emit('noise', { pos: o.pos, loudness: .3, by: o }); return { id: got, woke: true }; } return { id: got, woke: false }; };

  // ---- what gives a hungry person away ----
  /** Meat on a fire and an opened carcass can be smelled. People come to look and wolves turn that way. */
  F.smell = (pos, by, dt = 1, strength = .5) => { if ((smellT -= dt) > 0) return; smellT = 7; G.events.emit('noise', { pos: pos.clone ? pos.clone() : pos, loudness: strength, by, kind: 'smoke' }); G.creatures?.scent?.(pos, strength); };
  function growl(a, dt) { const f = a.vitals?.food; if (!(f < .27) || a.sleeping) return; a._growl = (a._growl ?? 12 + Math.random() * 40) - dt; if (a._growl > 0) return; a._growl = 38 + Math.random() * 50 + f * 120; const u = me(); if (a.isPlayer || u?.pos && a.pos.distanceTo(u.pos) < 13) say('stomach', a.pos, a.isPlayer ? .7 : 1); if (a.isPlayer) G.events.emit('noise', { pos: a.pos, loudness: .13, by: a }); }
  function tell() { const f = me()?.vitals?.food ?? 1, T = (k, on, off, text) => { if (f < on && !told[k]) { told[k] = true; G.ui?.toast?.(text, { icon: 'food', seconds: 4 }); } else if (f > off) told[k] = false; }; T('hungry', .32, .45, 'Hungry. Your hands are starting to shake'); T('starving', .08, .25, 'Starving. Find food or you will die'); }

  // Items save themselves, so only what they do not show is kept here.
  G.save?.register('forage', { version: 2,
    save: io => ({ hares: F.hares, sites: F.sites.map(io.v), told: { ...told }, bushes: F.bushes.map(b => b.slice()), taken: [...F.wild.taken], known: { ...F.known }, people: S.actors().map(a => [io.ref(a), a._starve || 0, a._tox || 0, a._faint || 0]) }),
    load(d, io) { F.hares = d.hares; F.sites = d.sites.map(p => new THREE.Vector3(p[0], p[1], p[2])); Object.assign(told, d.told); F.bushes = d.bushes || []; F.known = { ...d.known }; F.wild.reset(); for (const k of d.taken || []) F.wild.taken.add(k); F.wild.adopt(); G.look?.ground?.plant?.(F.bushes); /* matches saved before there were bushes keep their plants lying on the ground */ for (const [id, s, x, f] of d.people) { const a = io.actor(id); if (a) { a._starve = s; a._tox = x; a._faint = f; } } scan(false); } }); // the next update takes the ones the water has reached since
  F.init = () => { G.events.on('eat', ({ actor, item }) => { if (actor?.isPlayer && G.items?.defs?.[item]?.wild) F.known[item] = true; }); G.events.on('harvest', ({ creature, actor }) => { if (creature?.pos && creature.kind !== 'fish') F.smell(creature.pos, actor, 9, .45); }); G.events.on('dawn', () => { if (G.days?.long) F.regrow(); }); G.events.on('surge', () => G.creatures?.restock?.('fish')); G.events.on('pickup', ({ item, actor }) => { if (actor?.isPlayer && item?.def?.toxin && knowsWild(actor)) G.ui?.toast?.('Nightberries. Poison', { icon: 'food', seconds: 4 }); }); };
  F.reset = () => { F.wild.reset(); F.bushes = []; F.known = {}; G.look?.ground?.plant?.(F.bushes); plants.length = 0; F.standing = 0; F.sites = []; F.hares = by(SUPPLY.hares); S.pace.food = by(SUPPLY.pace); S.pace.starve = by(SUPPLY.starve); look = trapT = smellT = 0; told.hungry = told.starving = false; for (const s of SIDES) reel(s); for (const a of S.actors()) { a._growl = undefined; a._starve = a._tox = a._faint = 0; } };
  F.update = dt => { if (G.state !== 'play') { for (const s of SIDES) reel(s); return; } F.wild.update(dt); fishing(dt); smellT -= dt; if ((look += dt) > 2) { look = 0; scan(); tell(); } if ((trapT += dt) > 4) { snares(trapT); for (const a of S.actors()) if (a.alive !== false && a.pos) { growl(a, trapT); passing(a); } trapT = 0; } };
  return F;
}
