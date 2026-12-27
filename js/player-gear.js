// Where things are kept: a long slot over the right shoulder, a weapon at each hip, three small things on a strap across the chest, a third long thing tied to
// the pack, and the pack itself over the left shoulder. Hands hang at the hips by nature, so nothing there speaks or lights up by itself: closing the hand is
// what asks. The ring in player-ring.js and the board in player-bag.js reach all of it without any place on the body. Rules in docs/CONTRACT.md.
import * as THREE from 'three';
import { shapeOf } from './combat-shape.js';
import { createBag } from './player-bag.js';
import { createRing } from './player-ring.js';
import { createLesson } from './player-lesson.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, other = s => s === 'left' ? 'right' : 'left';
export const AMMO = { bow: 'arrow', slingshot: 'stone', blowgun: 'dart' };
const WEAPON = ['melee', 'bow', 'throw'], SOFT = /garrote|net$|rope/, HEAVY = 4, NAMES = ['over your right shoulder', 'at your left hip', 'at your right hip', 'on your chest', 'on your chest', 'on your chest', 'tied to your pack'];
// Fields of an item that belong to where it lies, not to what it is.
const LIES = new Set(['uid', 'id', 'slot', 'vis', 'gone', '_d', 'state', 'n', 'vx', 'vy', 'vz', 'floor', 'placed', 'lod', 'face', 'on', 'yaw', 'ph', 'wet', 'lit', 'seat', 'cooking']);
export function createGear(G, P) {
  const A = P.actor, rig = G.rig, slots = { back: null, hip: null, belt: [null, null, null, null], strap: null }, W = { slots, saved: [], places: ['back', 'hip', 'belt', 'belt', 'belt', 'belt', 'strap'] }, zones = W.zones = { back: V(), pack: V(), hip: V(), buckle: V(), belt: [V(), V(), V(), V()] }, f = V(), r = V(), t = V(), u = V(), ax = V(), nx = V(), pt = V(), q = Q(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), rq = Q(), UP = new THREE.Vector3(0, 1, 0); let wear, seen = null, tick = 0; const bag = W.bag = createBag(G, P, W), ring = W.ring = createRing(G, P, W), lesson = W.lesson = createLesson(G, P, W); W.names = NAMES; W.chest = [V(), V(), V()]; W.chestT = -9; /* the chest places in the rig's space, set by the body that can be seen */
  const idOf = it => it.def?.id || it.id, defs = () => G.items?.defs || {}, all = () => [slots.back, slots.hip, ...slots.belt, slots.strap], worn = () => A.worn ||= {}, nameOf = it => it.def?.name || idOf(it);
  const longish = it => { const l = shapeOf(it).len; return !SOFT.test(idOf(it)) && (WEAPON.includes(it.def?.type) && l > .42 || l > 1); };
  W.mass = () => { let k = 0; for (const it of all()) if (it) k += shapeOf(it).mass; for (const id in A.inv) k += (defs()[id]?.mass || .1) * A.inv[id] * .5; for (const p in A.worn) if (A.worn[p]) k += (defs()[A.worn[p].id]?.mass || .1) * .5; return k; };
  W.init = () => {
    bag.init(); ring.init(); lesson.init();
    // belt with a holster at each hip, only in view when the player looks down
    const N = 40, pos = [], idx = []; const hoop = (a0, a1, n, rad, h, y) => { const b = pos.length / 3; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; for (const s of [-1, 1]) pos.push(Math.sin(a) * rad, y + s * h, -Math.cos(a) * rad * .74); } for (let i = 0; i < n; i++) { const k = b + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }; hoop(-Math.PI, Math.PI, N, .185, .02, 0); for (const a of LOOP) hoop(a - .13, a + .13, 3, .196, .03, 0); hoop(-.14, .14, 3, .194, .026, 0);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals(); wear = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: .8, side: THREE.DoubleSide })); rig.add(wear); W.belt = wear; };
  const LOOP = [-1.45, 1.45];
  W.reset = () => { for (const it of all()) if (it) { G.items?.remove?.(it); it.mesh?.removeFromParent(); } slots.back = slots.hip = slots.strap = null; slots.belt.fill(null); W.saved.length = 0; A.worn = {}; seen = null; bag.reset(); ring.reset(); lesson.reset(); };
  const put = it => { it.holder = A; it.state = 'holstered'; if (it.mesh) { rig.updateMatrixWorld(true); rig.attach(it.mesh); it.mesh.visible = true; } }, set = (i, it) => { if (i > 1 && i < 6) slots.belt[i - 2] = it; else slots[W.places[i]] = it; };
  /** What is in a place: 0 back, 1 left hip, 2 right hip, 3 to 5 the chest, 6 tied to the pack. */ W.at = i => (i > 1 && i < 6 ? slots.belt[i - 2] : slots[W.places[i]]) || null;
  /** Puts a thing straight into place. */ W.hang = (i, it) => { set(i, it); put(it); };
  const get = i => { const it = W.at(i); set(i, null); return it; }, S = side => G.input.hands[side].pos;
  const rustle = side => { G.input.hands[side].pulse(.45, 45); G.audio?.play?.('rustle', { pos: S(side), gain: .4 }); P.noise(.03); };

  // ---- places ----
  const spot = i => i === 1 ? zones.hip : i > 1 && i < 6 ? zones.belt[i - 2] : i === 0 ? zones.back : zones.pack;
  /** Which place is this point at? A number, 'pack', 'buckle' or null. full: only places with something in them, and those from farther off, because an empty
   *  hand that closes here wants something. A hip is the whole side of the body from the belt to where a hanging hand is. The shoulders only count from beside
   *  or behind, so a raised guard is not one; the buckle only for bare hands, which have no button. */
  function zone(p, full) { let b = null, bd = 1; const t1 = (z, rad, name) => { const x = p.distanceTo(z) / rad; if (x < bd) { bd = x; b = name; } }; if (t.subVectors(p, zones.back).dot(f) < .2) { t1(zones.back, .3, 0); t1(zones.pack, .3, 'pack'); }
    for (const i of [1, 2]) { if (full && !W.at(i)) continue; const sg = i === 1 ? -1 : 1; t.subVectors(p, P.hip); const lat = t.dot(r) * sg, x = Math.max(Math.hypot(lat - .23, t.dot(f) - .04) / .25, Math.abs(t.y + .1) / .28); if (lat > .03 && x < bd) { bd = x; b = i; } }
    for (let i = 3; i < 6; i++) if (!full || W.at(i)) t1(spot(i), full ? .17 : .13, i); if (G.input.hands.right.bare || !G.input.xr) t1(zones.buckle, .12, 'buckle'); return b; } W.zone = zone;
  /** The place a hand is over, if it can do something there; null otherwise. */
  W.over = side => { const h = P.hands.H[side]; if (h.support) return null; const z = zone(P.hands.palm(side), !h.item); return z !== null && h.item && !W.where(h.item, z, side) ? null : z; };
  /** Beside the body, where a thing let go is put away instead of falling. */
  W.beside = (p, d) => { const y = p.y - P.hip.y; if (y < -.4 || p.y < A.pos.y + .4 || p.y > A.eye.y + .1) return false; if (Math.hypot(p.x - A.eye.x + f.x * .06, p.z - A.eye.z + f.z * .06) > (WEAPON.includes(d?.type) ? .42 : .5)) return false; for (const x of G.survival?.fires || []) if (Math.hypot(x.pos.x - p.x, x.pos.z - p.z) < 1.2) return false; return true; };
  /** Free places for a thing, best first; z is where the hand is. */
  function order(it, z = null, side = 'right') { const d = it.def || {}, s = shapeOf(it), own = side === 'left' ? 1 : 2, oth = 3 - own, L = [], add = (...k) => { for (const i of k) if (!L.includes(i)) L.push(i); }; if (s.mass > HEAVY) return L;
    if (longish(it)) { const short = s.len < 1.15, hips = short && (d.type === 'melee' || d.place === 'hip'); if (z === 0 || short && (z === 1 || z === 2)) add(z); if (z === 'pack' || z === 6) add(6); if (d.place === 'back') add(0); else if (hips) add(own, oth); add(0, 6); if (short) add(own, oth); }
    else { const arm = WEAPON.includes(d.type) || d.place === 'belt'; if (['food', 'med', 'material'].includes(d.type) && !d.place && !(z > 2)) add('pack'); if (z > 2 && z < 6 || arm && (z === 1 || z === 2)) add(z); if (z === 'pack' || z === 0 || z === 'buckle' || d.place === 'pack') add('pack'); if (arm) add(4, 3, 5, own, oth); add('pack'); }
    return L.filter(i => i === 'pack' || !W.at(i)); } W.order = order;
  /** Where a thing would go, in words, or null. */
  W.where = (it, z, side) => { const i = order(it, z, side)[0]; return i === undefined ? null : i === 'pack' ? 'into your pack' : NAMES[i]; };
  W.full = side => { const it = P.hands.H[side].item; bag.say(it && shapeOf(it).mass > HEAVY ? 'Too heavy to carry' : 'No room: back, hips and pack are full', side, 2.5); G.input.hands[side].pulse(.8, 120); };

  // ---- the pack ----
  const ammoFor = () => { for (const s of ['left', 'right']) { const it = P.hands.H[s].item; if (!it) continue; const id = idOf(it), k = it.def?.ammo || (/sling/.test(id) ? 'stone' : /blowgun/.test(id) ? 'dart' : shapeOf(it).bow ? 'arrow' : null); if (k) return pick(k); } return null; };
  const pick = re => { for (const id in A.inv) if (A.inv[id] > 0 && (id === re || id.includes(re) || re === 'stone' && /rock|pebble/.test(id))) return id; return null; }; W.ammo = ammoFor; W.find = pick;
  /** Is this what some weapon shoots? Bundles of it go straight into the pack. */ W.isAmmo = id => { if (/^(arrow|dart|stone)$/.test(id)) return true; for (const k in defs()) if (defs()[k].ammo === id) return true; return false; };
  W.count = id => A.inv[id] || 0;
  W.spend = id => { if (!(A.inv[id] > 0)) return false; if (--A.inv[id] <= 0) delete A.inv[id]; return true; };
  W.gain = (id, n = 1) => { if (G.items?.give) { const b = A.inv[id] || 0; G.items.give(A, id, n); if ((A.inv[id] || 0) === b) A.inv[id] = b + n; } else A.inv[id] = (A.inv[id] || 0) + n; };
  /** Something gathered goes straight into the pack. The sign comes by itself, see count() below. */ W.collect = (id, n = 1) => { W.gain(id, n); G.events.emit('collect', { actor: A, id, n }); return true; };
  // What was special about a thing (water in it, a coated edge, wear) waits here until it comes out again.
  function special(it) { const x = {}; let any = false; for (const k in it) { const v = it[k]; if (!LIES.has(k) && v && ['number', 'string', 'boolean'].includes(typeof v)) { x[k] = v; any = true; } } if (it.water?.amount > 0) { x.water = { ...it.water }; any = true; } return any ? x : null; }
  function dress(it, x) { if (!x) return it; x = { ...x, ...(x.water && { water: { ...x.water } }) }; const b = x.blood; delete x.blood; Object.assign(it, x); if (b) G.items?.stain?.(it, b); return it; }
  function make(id, side) { const it = G.items?.spawn?.(id, S(side).clone()); if (!it) return null; let i = W.saved.length; while (--i >= 0 && W.saved[i].id !== id); if (i >= 0) dress(it, W.saved.splice(i, 1)[0].x); W.spend(id); return it; }
  function into(side, id) { const it = make(id, side); if (!it) return false; P.hands.take(side, it, 0); return true; }
  function pocket(side) { const it = P.hands.pop(side), id = idOf(it), x = special(it); if (x) W.saved.push({ id, x }); W.gain(id, it.n || 1); it.state = 'pack'; G.items?.remove?.(it); it.mesh?.removeFromParent(); }

  // ---- putting away and taking out ----
  /** What a hand holds goes to the best free place. */
  W.stash = (side, z = null, quiet) => { const it = P.hands.H[side].item; if (!it) return false; const i = order(it, z, side)[0]; if (i === undefined) return false; if (i === 'pack') pocket(side); else { P.hands.pop(side); W.hang(i, it); if (!quiet) bag.say(`${nameOf(it)}: ${NAMES[i]}`, side); } rustle(side); G.events.emit('stow', { actor: A, item: it, id: idOf(it), place: i === 'pack' ? 'pack' : W.places[i] }); return true; };
  /** Kept for code that names a point: 1 to 6 are places on the body. */ W.stow = (side, it, p) => W.stash(side, zone(p));
  /** Brings a thing to a hand: an id from the pack, or a place 0 to 6. What the hand held is put away first. */
  W.draw = (what, side = 'right') => { const h = P.hands.H[side], num = typeof what === 'number'; if (num ? !W.at(what) : !(A.inv[what] > 0)) return false; if (P.arm(side) < .14) { bag.say('That hand will not hold', side); return false; }
    if (h.support) P.hands.free(side); let it = null; if (num) it = get(what); /* its place is free now for what the hand held */ if (h.item && !W.stash(side, null, true)) { if (num) W.hang(what, it); W.full(side); return false; } if (num) P.hands.take(side, it, 0); else if (!into(side, what)) return false; h.kept = true; rustle(side); G.events.emit('take', { actor: A, item: h.item, id: num ? idOf(it) : what }); return true; };
  /** Where to find again what a hand holds now, once it has been put away: a place or an id. */ W.held = side => { const it = P.hands.H[side].item; if (!it) return null; const i = order(it, null, side)[0]; return i === 'pack' ? idOf(it) : i ?? null; };
  /** An empty hand closes at p. True if it found something of the player's own. busy: it is already on something else. */
  W.reach = (side, p, busy) => {
    if (ring.reach(side, p)) return true; const u = bag.under(p); if (u) { if (u.what !== undefined && u.what !== side) bag.use(u.what, side); return true; }
    const z = zone(p, true); if (z === null || busy === 2 && z !== 0 && z !== 'pack') return false; const am = ammoFor(), o = P.hands.H[other(side)];
    if (busy && z > 0 && P.hands.palm(side).distanceTo(spot(z)) > .13) return false; // a shaft or a thing on a table is nearer than what hangs here
    if (z === 0) { if (am && o.item) return into(side, am); if (!slots.back) return am ? into(side, am) : false; }
    if (z === 'pack' || z === 'buckle') { if (busy || z === 'buckle' && P.crouch > .6) return false; bag.open(); G.input.hands[side].pulse(.35, 40); return 'bag'; }
    if (!W.at(z)) return false; P.hands.take(side, get(z)); P.hands.H[side].drew = true; rustle(side); return true; };
  /** Drops everything carried, for a death or a robbery. */
  W.spill = () => { const L = all().filter(Boolean); slots.back = slots.hip = slots.strap = null; slots.belt.fill(null); for (const it of L) { if (it.mesh) G.scene.attach(it.mesh); it.holder = null; it.state = 'loose'; G.combat?.throwItem?.(it, V().set(Math.random() - .5, .5, Math.random() - .5), null, null, false); } bag.close(); return L; };

  // ---- clothes and armor ----
  /** Puts on what the hand holds. */
  W.wear = side => { const it = P.hands.H[side].item, k = it?.def?.wears; if (!k) return false; const id = idOf(it), x = special(it); P.hands.pop(side); G.items?.remove?.(it); it.mesh?.removeFromParent(); const was = worn()[k]; if (was) doff(k, was); A.worn[k] = { id, hp: x?.hp ?? 1 }; rustle(side); bag.say(`${nameOf(it)}: on`, side); G.events.emit('worn', { actor: A, place: k, id, on: true }); return true; };
  function doff(k, w) { delete A.worn[k]; W.saved.push({ id: w.id, x: { hp: w.hp } }); W.gain(w.id); G.events.emit('worn', { actor: A, place: k, id: w.id, on: false }); }
  /** Takes it off, into the hand if there is one free, otherwise into the pack. */
  W.strip = (k, side) => { const w = worn()[k]; if (!w) return false; doff(k, w); if (side && !P.hands.H[side].item) W.draw(w.id, side); return true; };
  /** It is finished and falls away. */
  W.ruin = k => { const w = worn()[k]; if (!w) return; delete A.worn[k]; bag.say(`${defs()[w.id]?.name || w.id}: ruined`, 'right', 3); G.events.emit('worn', { actor: A, place: k, id: w.id, on: false, ruined: true }); };

  /** Anything new in the pack is announced, however it got there. */
  function count() { const I = A.inv; if (seen && A.alive) { let id = null, n = 0, more = 0; for (const k in I) { const d = I[k] - (seen[k] || 0); if (d > 0) { if (id) more++; id = k; n = d; } } if (id) { bag.say(`${defs()[id]?.name || id}${n > 1 ? ' x' + n : ''}${more ? ` and ${more} more` : ''}: in your pack${I[id] > n ? `, ${I[id]} now` : ''}`, 'left', 2.4); } } seen = { ...I }; const k = {}; for (let i = W.saved.length - 1; i >= 0; i--) { const id = W.saved[i].id; if ((k[id] = (k[id] || 0) + 1) > (I[id] || 0)) W.saved.splice(i, 1); } }
  G.events.on('loaded', () => { seen = null; });
  G.save?.register('gear', { version: 1, save: io => ({ saved: W.saved.map(s => ({ id: s.id, x: { ...s.x, ...(s.x.water && { water: { ...s.x.water } }) } })), worn: (G.match?.actors || []).filter(a => a.worn && Object.keys(a.worn).length).map(a => [io.ref(a), Object.entries(a.worn).filter(e => e[1]).map(([k, w]) => [k, w.id, w.hp])]) }),
    load(d, io) { W.saved.splice(0, W.saved.length, ...d.saved); for (const [id, L] of d.worn) { const a = io.actor(id); if (a) a.worn = Object.fromEntries(L.map(([k, i, hp]) => [k, { id: i, hp }])); } seen = null; } });
  W.update = dt => {
    if (!P.hip) return; ring.update(dt); f.copy(P.fwd); r.set(-f.z, 0, f.x); const c = 1 - P.crouch; zones.back.copy(P.shoulder.right).addScaledVector(UP, .07).addScaledVector(f, -.14); zones.pack.copy(P.shoulder.left).addScaledVector(UP, .07).addScaledVector(f, -.14); LOOP.forEach((a, i) => spot(i + 1).copy(P.hip).addScaledVector(r, Math.sin(a) * .215).addScaledVector(f, .02)); { const seen_ = G.time - W.chestT < .2; for (let i = 0; i < 3; i++) if (seen_) G.rig.localToWorld(zones.belt[i + 1].copy(W.chest[i])); else zones.belt[i + 1].copy(P.hip).lerp(P.shoulder.right, .72).addScaledVector(r, (i - 1) * .085 - .137).addScaledVector(f, .16).addScaledVector(UP, (i - 1) * -.05); } zones.buckle.copy(P.hip).addScaledVector(f, .2).addScaledVector(r, -.03);
    inv.copy(rig.matrixWorld).invert(); rig.getWorldQuaternion(rq).invert(); if (wear) { wear.scale.set(1, 1, 1); wear.position.copy(P.hip).applyMatrix4(inv); m.makeBasis(r, UP, u.copy(f).negate()); wear.quaternion.setFromRotationMatrix(m).premultiply(rq); wear.visible = A.alive; }
    const lay = (it, p, axis, edge) => { if (!it?.mesh) return; const s = shapeOf(it); u.copy(edge).addScaledVector(axis, -edge.dot(axis)).normalize(); t.crossVectors(axis, u); m.makeBasis(t.negate(), u.negate(), nx.copy(axis).negate()); q.setFromRotationMatrix(m).premultiply(rq); it.mesh.quaternion.copy(q).multiply(s.q); it.mesh.position.copy(p).applyMatrix4(inv); };
    if (slots.back) { const s = shapeOf(slots.back); t.copy(f).multiplyScalar(-.08).addScaledVector(r, -.62).addScaledVector(UP, -.8).normalize(); ax.copy(t); lay(slots.back, pt.copy(zones.back).addScaledVector(f, -.03).addScaledVector(ax, s.use.slide || s.bow ? (s.tip + s.back) * -.5 + .3 : 0), ax, r); }
    for (const i of [1, 2]) if (W.at(i)) { ax.copy(UP).multiplyScalar(-.9).addScaledVector(f, -.42).normalize(); lay(W.at(i), spot(i), ax, f); }
    for (let i = 3; i < 6; i++) if (W.at(i)) { ax.copy(UP).negate().addScaledVector(r, .35).normalize(); lay(W.at(i), pt.copy(spot(i)).addScaledVector(UP, .03), ax, r); }
    if (slots.strap) { t.copy(r).multiplyScalar(.75).addScaledVector(UP, -.6).normalize(); ax.copy(t); const s = shapeOf(slots.strap); lay(slots.strap, pt.copy(zones.pack).addScaledVector(f, -.09).addScaledVector(ax, .3 - (s.tip + s.back) * .5), ax, r); }
    if ((tick -= dt) < 0) { tick = .15; count(); } bag.update(dt); lesson.update(dt);
    if (!G.input.xr) keys(); };
  // desktop: 1 back, 2 and 3 the hips, 4-6 the chest, 7-0 pack; the same key puts a held item away
  const was = {}; function keys() { const K = G.input.keys; ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'].forEach((k, i) => { const d = K.has(k), p = d && !was[k]; was[k] = d; if (!p || !A.alive) return; const h = P.hands.H.right; if (h.item) { if (W.stash('right', i < 6 ? i : 'pack')) h.latch = false; return; } if (i < 6) W.draw(i, 'right'); else W.draw(Object.keys(A.inv).filter(x => A.inv[x] > 0)[i - 6], 'right'); }); }
  return W;
}
