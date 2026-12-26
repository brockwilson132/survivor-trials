// Where things are kept: a long slot over the right shoulder, one at the left hip, four belt loops, and a small pack over the left shoulder.
// Everything is reached for by hand. Nothing here is a menu.
import * as THREE from 'three';
import { shapeOf } from './combat-shape.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, other = s => s === 'left' ? 'right' : 'left';
export const AMMO = { bow: 'arrow', slingshot: 'stone', blowgun: 'dart' };
export function createGear(G, P) {
  const A = P.actor, rig = G.rig, slots = { back: null, hip: null, belt: [null, null, null, null] }, W = { slots, open: null }, zones = { back: V(), pack: V(), hip: V(), belt: [V(), V(), V(), V()] }, f = V(), r = V(), t = V(), u = V(), ax = V(), nx = V(), pt = V(), q = Q(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), rq = Q(), UP = new THREE.Vector3(0, 1, 0); let pack, show = [], shown = '', wear, anim = 0;
  const idOf = it => it.def?.id || it.id, defs = () => G.items?.defs || {}, longish = it => { const l = shapeOf(it).len; return ['melee', 'bow', 'throw'].includes(it.def?.type) && l > .42 || l > .8; };
  W.mass = () => { let k = 0; for (const it of [slots.back, slots.hip, ...slots.belt]) if (it) k += shapeOf(it).mass; for (const id in A.inv) k += (defs()[id]?.mass || .1) * A.inv[id] * .5; return k; };
  W.init = () => {
    // pack: a small roll-top bag, opened like a tray
    const g = new THREE.BoxGeometry(.3, .07, .22, 6, 2, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > 0 && Math.abs(x) < .14 && Math.abs(z) < .1) p.setY(i, -.012); p.setX(i, x * (1 + .04 * Math.cos(z * 14))); } g.computeVertexNormals();
    pack = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4a4f43, roughness: .95 })); pack.visible = false; rig.add(pack); W.packMesh = pack;
    // belt with four loops, only in view when the player looks down
    const N = 40, pos = [], idx = []; const ring = (a0, a1, n, rad, h, y) => { const b = pos.length / 3; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; for (const s of [-1, 1]) pos.push(Math.sin(a) * rad, y + s * h, -Math.cos(a) * rad * .74); } for (let i = 0; i < n; i++) { const k = b + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }; ring(-Math.PI, Math.PI, N, .185, .02, 0); for (const a of LOOP) ring(a - .13, a + .13, 3, .196, .03, 0); ring(-.14, .14, 3, .194, .026, 0);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals(); wear = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: .8, side: THREE.DoubleSide })); rig.add(wear); W.belt = wear; };
  const LOOP = [.45, .85, 1.25, 1.75];
  W.reset = () => { for (const it of [slots.back, slots.hip, ...slots.belt]) if (it) { G.items?.remove?.(it); it.mesh?.removeFromParent(); } slots.back = slots.hip = null; slots.belt.fill(null); W.close(); clear(); };
  const clear = () => { for (const s of show) s.mesh.removeFromParent(); show = []; shown = ''; };
  const put = (it) => { it.holder = A; it.state = 'holstered'; if (it.mesh) { rig.updateMatrixWorld(true); rig.attach(it.mesh); it.mesh.visible = true; } };
  /** Puts a thing straight into place: 0 back, 1 hip, 2 to 5 the belt. */ W.hang = (i, it) => { if (i < 2) slots[i ? 'hip' : 'back'] = it; else slots.belt[i - 2] = it; put(it); };
  const get = (slot, i) => { const it = i === undefined ? slots[slot] : slots.belt[i]; if (i === undefined) slots[slot] = null; else slots.belt[i] = null; return it; };
  function near(p) { // which zone is this hand in?
    const d = z => p.distanceTo(z); const b = d(zones.back), k = d(zones.pack), h = d(zones.hip); if (b < .2 && b < k) return 'back'; if (k < .2) return 'pack'; let bi = -1, bd = .085; zones.belt.forEach((z, i) => { const x = d(z); if (x < bd) { bd = x; bi = i; } }); if (h < .17 && h < bd * 1.6) return 'hip'; return bi >= 0 ? bi : null; } W.zone = near;
  const ammoFor = () => { for (const s of ['left', 'right']) { const it = P.hands.H[s].item; if (it) { const id = idOf(it); if (/sling/.test(id)) return pick('stone'); if (/blowgun/.test(id)) return pick('dart'); if (shapeOf(it).bow) return pick('arrow'); } } return null; };
  const pick = re => { for (const id in A.inv) if (A.inv[id] > 0 && (id === re || id.includes(re) || re === 'stone' && /rock|pebble/.test(id))) return id; return null; }; W.ammo = ammoFor; W.find = pick;
  W.spend = id => { if (!(A.inv[id] > 0)) return false; if (--A.inv[id] <= 0) delete A.inv[id]; shown = ''; return true; };
  W.gain = (id, n = 1) => { if (G.items?.give) { const b = A.inv[id] || 0; G.items.give(A, id, n); if ((A.inv[id] || 0) === b) A.inv[id] = b + n; } else A.inv[id] = (A.inv[id] || 0) + n; shown = ''; };
  function into(side, id) { const it = G.items?.spawn?.(id, S(side).clone()); if (!it) return false; W.spend(id); P.hands.take(side, it, 0); return true; } const S = side => G.input.hands[side].pos;
  /** An empty hand closes at p. True if it found something of the player's own. */
  W.reach = (side, p) => {
    if (W.open === other(side)) { let b = null, bd = .1; for (const s of show) { s.mesh.getWorldPosition(t); const d = t.distanceTo(p); if (d < bd) { bd = d; b = s; } } if (b) { into(side, b.id); return true; } }
    const z = near(p); if (z === null) return false; const am = ammoFor();
    if (z === 'back') { if (am && P.hands.H[other(side)].item) return into(side, am); if (slots.back) { P.hands.take(side, get('back')); rustle(side); return true; } return am ? into(side, am) : false; }
    if (z === 'hip') { if (slots.hip) { P.hands.take(side, get('hip')); rustle(side); return true; } return false; }
    if (z === 'pack') { W.open = side; anim = 0; rustle(side); return true; }
    if (slots.belt[z]) { P.hands.take(side, get('belt', z)); rustle(side); return true; } return false; };
  const rustle = side => { G.input.hands[side].pulse(.35, 40); G.audio?.play?.('rustle', { pos: S(side), gain: .4 }); P.noise(.03); };
  /** A hand lets go of an item at p. True if it was put away. */
  W.stow = (side, it, p) => {
    if (shapeOf(it).mass > 4) return false;    const id = idOf(it), type = it.def?.type; const bag = () => { P.hands.pop(side); W.gain(id, it.n || 1); it.state = 'pack'; G.items?.remove?.(it); it.mesh?.removeFromParent(); rustle(side); return true; };
    if (W.open === other(side) && p.distanceTo(zones.tray) < .2) return bag(); const z = near(p); if (z === null) return false; const long = longish(it);
    if (z === 'pack') return long ? false : bag(); if (z === 'back' && !long) return bag(); const slot = typeof z === 'number' ? 'belt' : z; if (slot === 'belt' && long) return !slots.hip ? hang('hip') : false; if (slot === 'hip' && !long) { const i = slots.belt.findIndex(x => !x); return i < 0 ? bag() : hang('belt', i); }
    function hang(s, i) { if (s === 'belt') { if (slots.belt[i]) { i = slots.belt.findIndex(x => !x); if (i < 0) return bag(); } P.hands.pop(side); slots.belt[i] = it; } else { if (slots[s]) return false; P.hands.pop(side); slots[s] = it; } put(it); rustle(side); return true; } return hang(slot, typeof z === 'number' ? z : undefined); };
  W.close = () => { W.open = null; if (pack) pack.visible = false; for (const s of show) s.mesh.visible = false; };
  /** Drops everything carried, for a death or a robbery. */
  W.spill = () => { const all = [slots.back, slots.hip, ...slots.belt].filter(Boolean); slots.back = slots.hip = null; slots.belt.fill(null); for (const it of all) { if (it.mesh) G.scene.attach(it.mesh); it.holder = null; it.state = 'loose'; G.combat?.throwItem?.(it, V().set(Math.random() - .5, .5, Math.random() - .5), null, null, false); } return all; };
  zones.tray = V();
  W.update = dt => {
    if (!P.hip) return; f.copy(P.fwd); r.set(-f.z, 0, f.x); const c = 1 - P.crouch; zones.back.copy(P.shoulder.right).addScaledVector(UP, .07).addScaledVector(f, -.14); zones.pack.copy(P.shoulder.left).addScaledVector(UP, .07).addScaledVector(f, -.14); zones.hip.copy(P.hip).addScaledVector(r, -.21).addScaledVector(f, .02); LOOP.forEach((a, i) => zones.belt[i].copy(P.hip).addScaledVector(r, Math.sin(a) * .21).addScaledVector(f, Math.cos(a) * .19));
    inv.copy(rig.matrixWorld).invert(); rig.getWorldQuaternion(rq).invert(); if (wear) { wear.scale.set(1, 1, 1); wear.position.copy(P.hip).applyMatrix4(inv); m.makeBasis(r, UP, u.copy(f).negate()); wear.quaternion.setFromRotationMatrix(m).premultiply(rq); wear.visible = A.alive; }
    const lay = (it, p, axis, edge) => { if (!it?.mesh) return; const s = shapeOf(it); u.copy(edge).addScaledVector(axis, -edge.dot(axis)).normalize(); t.crossVectors(axis, u); m.makeBasis(t.negate(), u.negate(), nx.copy(axis).negate()); q.setFromRotationMatrix(m).premultiply(rq); it.mesh.quaternion.copy(q).multiply(s.q); it.mesh.position.copy(p).applyMatrix4(inv); };
    if (slots.back) { const s = shapeOf(slots.back); t.copy(f).multiplyScalar(-.08).addScaledVector(r, -.62).addScaledVector(UP, -.8).normalize(); ax.copy(t); lay(slots.back, pt.copy(zones.back).addScaledVector(f, -.03).addScaledVector(ax, s.use.slide || s.bow ? (s.tip + s.back) * -.5 + .3 : 0), ax, r); }
    if (slots.hip) { t.copy(UP).multiplyScalar(-.9).addScaledVector(f, -.42).normalize(); lay(slots.hip, zones.hip, ax.copy(t), f); }
    slots.belt.forEach((it, i) => { if (it) { lay(it, zones.belt[i], ax.copy(UP).negate(), r); } });
    if (W.open) { const h = P.hands.H[W.open], o = W.open === 'left' ? 1 : -1; anim = Math.min(1, anim + dt * 5); pack.visible = true; pack.position.copy(h.tp); t.set(o * .1, .02, -.08).applyAxisAngle(UP, P.yaw - rig.rotation.y); pack.position.addScaledVector(t, 1); pack.quaternion.setFromAxisAngle(UP, P.yaw - rig.rotation.y); pack.scale.setScalar(.6 + .4 * anim); pack.updateMatrixWorld(true); zones.tray.setFromMatrixPosition(pack.matrixWorld); const key = JSON.stringify(A.inv); if (key !== shown) { clear(); shown = key; Object.keys(A.inv).filter(id => A.inv[id] > 0).slice(0, 8).forEach((id, i) => { const g = G.items?.mesh?.(id); if (!g) return; const d = defs()[id], s = shapeOf({ def: { ...d, id }, mesh: g }), k = Math.min(1, .085 / Math.max(.02, s.len)); g.scale.setScalar(k); g.position.set(-.105 + (i % 4) * .07, .02, i < 4 ? -.05 : .05); pack.add(g); show.push({ id, mesh: g }); }); } }
    else if (pack) pack.visible = false;
    if (!G.input.xr) keys(); };
  // desktop: 1 back, 2 hip, 3-6 belt loops, 7-0 pack; the same key puts a held item away
  const was = {}; function keys() { const K = G.input.keys; ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'].forEach((k, i) => { const d = K.has(k), p = d && !was[k]; was[k] = d; if (!p || !A.alive) return; const h = P.hands.H.right, z = i === 0 ? zones.back : i === 1 ? zones.hip : i < 6 ? zones.belt[i - 2] : zones.pack; if (h.item) { if (W.stow('right', h.item, z)) h.latch = false; return; } if (i < 6) { const it = i < 2 ? get(i ? 'hip' : 'back') : get('belt', i - 2); if (it) P.hands.take('right', it); } else { const id = Object.keys(A.inv).filter(x => A.inv[x] > 0)[i - 6]; if (id) into('right', id); } }); }
  return W;
}
