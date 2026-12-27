// Two visible hands and whatever they hold. Held things are sprung bodies: the real hand sets a target, mass and balance decide how fast the thing gets there.
import * as THREE from 'three';
import { makeHand, gripPose, POSES } from './player-handmesh.js';
import { weaveOf } from './look-cloth.js';
import { sleeveOf, uniformOf } from './uniform.js';
import { shapeOf } from './combat-shape.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, SIDES = ['left', 'right'], other = s => s === 'left' ? 'right' : 'left', FX = new THREE.Vector3(0, 0, -1), AX = new THREE.Vector3(1, 0, 0), FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);

export function createHands(G, P) {
  const A = P.actor, rig = G.rig, H = { left: null, right: null }, inv = new THREE.Matrix4(), rq = Q(), riq = Q(), t = V(), u = V(), d = V(), a = V(), b = V(), q = Q(), q2 = Q(), e = V(), sc = V();
  const mk = side => ({ side, item: null, shape: null, gripT: 0, flip: false, support: null, p: V(), q: Q(), v: V(), w: V(), tp: V(), tq: Q(), vis: null, over: null, pose: POSES.relax, hist: Array.from({ length: 6 }, () => V()), hi: 0, load: 0, stuck: null, grab: null, latch: false, pinch: false, kept: false, gripAt: -9, trigAt: -9, relP: V(), relQ: Q(), wp: V(), wq: Q(), fresh: true, act: 0 });
  for (const s of SIDES) H[s] = mk(s);
  const S = { H, near: { left: null, right: null } }; let near = 0; const slip = { left: 0, right: 0 };
  S.init = () => { for (const s of SIDES) { const h = H[s].vis = makeHand(s === 'left'); rig.add(h.root); } S.look(A.looks); };
  /** worn: {top, layer} when a stylist has put you in something of your own. */
  S.look = (l, worn) => { const c = worn?.cut ? sleeveOf(G, worn) : worn ? sleeveOf(G, { cut: uniformOf(G).cut, colors: worn }) : sleeveOf(G); for (const s of SIDES) H[s].vis?.colours(l?.skin ?? 0xc6906e, c.color, weaveOf(c.cut)); };
  S.wrist = s => H[s].vis ? H[s].vis.wrist : G.input.hands[s].pos; S.palm = s => H[s].vis ? H[s].vis.palm : G.input.hands[s].pos;
  S.load = () => { let m = 0; for (const s of SIDES) if (H[s].item) m += H[s].shape.mass; return m + (P.gear?.mass?.() || 0); };
  S.reset = () => { S.look(A.looks); for (const s of SIDES) { const h = H[s]; if (h.item) { G.items?.remove?.(h.item); h.item.mesh?.removeFromParent(); } Object.assign(h, { item: null, shape: null, support: null, over: null, stuck: null, grab: null, latch: false, fresh: true, flip: false }); if (h.vis) { h.vis.U.uBlood.value = h.vis.U.uMud.value = h.vis.U.uWet.value = 0; } } };
  S.stain = (blood = 0, mud = 0) => { P.body?.stain(blood); for (const s of SIDES) { const U = H[s].vis?.U; if (!U) continue; U.uBlood.value = cl(U.uBlood.value + blood, 0, .8); U.uMud.value = cl(U.uMud.value + mud, 0, .5); } };

  // ---- taking and letting go ----
  // toggleGrip: true press and press again, false hold, null the default: a weapon stays in the hand when the fingers open, until a quick press lets it go.
  const latchMode = () => G.settings.toggleGrip ?? !G.input.xr, stays = it => (G.settings.toggleGrip ?? null) === null && (it.def?.keep ?? (!it.def?.free && ['melee', 'bow', 'throw', 'light'].includes(it.def?.type) && it.def?.id !== 'rock'));
  const FLUNG = it => it.def?.type === 'throw' || /^(rock|stone|shard)$/.test(it.def?.id || it.id), fast = h => { let v = 0; for (const x of h.hist) v = Math.max(v, x.lengthSq()); return Math.sqrt(v); };
  /** Fingers open round something that stays. True if it is still in the hand. */
  function holdOn(side) { const h = H[side], it = h.item, c = G.input.hands[side], v = fast(h), first = !h.kept, tap = !first && G.time - h.gripAt < .4; if (h.pinch || !stays(it)) return false;
    if (v > 2.4) { const along = a.copy(FX).applyQuaternion(h.wq).dot(b.copy(c.vel).normalize()), lance = h.shape.use.slide && along > .75 && S.palm(side).y > A.eye.y - .28; if (FLUNG(it) || lance || c.down.trigger || G.time - h.trigAt < .2) return false; h.kept = true; return true; }
    if (first && h.drew) { h.kept = true; return true; } /* just drawn: opening the hand at the hip does not put it straight back */ if (tap) return false; const z = P.gear.zone(S.palm(side)); if (v < 1.2 && (z !== null && z !== 'buckle' || P.gear.bag.under(S.palm(side))) && P.gear.stash(side, z)) return true; if (first) c.pulse(.15, 20); h.kept = true; return true; }
  /** Puts an item (or an item id) in a hand. */
  S.equip = (it, side = 'right') => { const h = H[side]; if (typeof it === 'string') it = G.items?.spawn?.(it, G.input.hands[side].pos.clone()); if (!it) return null; if (h.item) S.drop(side); take(h, it, 0); return it; };
  // Everyday things stay the way they were found: the palm closes on the nearest side and nothing jumps into place.
  function hug(h, it) { const M = it.mesh, B = G.items.geometry(it.id).boundingBox; q.copy(M.quaternion).invert(); a.copy(h.tp).sub(M.position).applyQuaternion(q); b.copy(a).clamp(B.min, B.max).sub(a).applyQuaternion(M.quaternion); const l = b.length(); if (l > .012) M.position.addScaledVector(b, -(l - .012) / l); q.copy(h.tq).invert(); h.relQ.copy(q).multiply(M.quaternion); h.relP.copy(M.position).sub(h.tp).applyQuaternion(q); h.p.copy(h.tp); h.q.copy(h.tq); }
  function take(h, it, gripT) {
    G.items?.lifted?.(it);
    if (it.holder && it.holder !== A && it.holder.held) { for (const s of SIDES) if (it.holder.held[s] === it) it.holder.held[s] = null; } const mesh = it.mesh; if (mesh) { rig.updateMatrixWorld(true); if (it.sprung) it.sprung = null; rig.attach(mesh); mesh.visible = true; }
    h.item = it; h.shape = shapeOf(it); h.gripT = gripT; h.flip = false; h.latch = true; h.stuck = null; h.support = null; h.act = 0; h.kept = h.drew = false; h.aimDir = h.pointDir = null; it.holder = A; it.state = 'held'; A.held[h.side] = it; G.combat?.release?.(it); const s = h.shape;
    if (mesh) { // start the spring from where the thing lies so it comes up into the hand
      h.q.copy(mesh.quaternion).multiply(q.copy(s.q).invert()); h.p.copy(mesh.position).add(t.copy(FX).applyQuaternion(h.q).multiplyScalar(gripT)); if (h.p.distanceTo(h.tp) > .7) { h.p.copy(h.tp); h.q.copy(h.tq); } if (it.def?.free) hug(h, it); } h.v.set(0, 0, 0); h.w.set(0, 0, 0); h.fresh = true;
    G.input.hands[h.side].pulse(.3 + cl(s.mass * .2, 0, .4), 35);
  }
  /** Takes a hand off the shaft it is steadying. */ S.free = side => { H[side].support = null; H[side].latch = false; };
  S.take = (side, it, gripT = 0) => take(H[side], it, gripT);
  /** Removes the item from the hand without giving it any physics; the caller owns it now. */
  S.pop = side => { const h = H[side], it = h.item; if (!it) return null; const o = H[other(side)]; if (o.support === side) { o.support = null; o.latch = false; } h.item = null; h.shape = null; h.stuck = null; h.over = null; A.held[side] = null; if (it.mesh) G.scene.attach(it.mesh); return it; };
  S.drop = (side, vel, ang, thrown = false) => { const h = H[side]; const o = H[other(side)]; if (h.item && o.support === side) { const it = h.item, sh = h.shape, gt = o.gripT, p = o.p.clone(), qq = h.q.clone(); S.pop(side); rig.attach(it.mesh); take(o, it, gt); o.q.copy(qq); return it; } const it = S.pop(side); if (!it) return null; it.holder = null; it.state = 'loose'; it.lastHolder = A; if (G.state === 'play' && A.alive && it.mesh && !(it.def?.type === 'food' || it.def?.type === 'material')) { const L = P.gear.bag.lost; L.push({ it, t: G.time }); if (L.length > 6) L.shift(); } if (it.def?.free && !thrown && G.items?.drop) { G.items.drop(it, vel); return it; } if (G.combat?.throwItem) G.combat.throwItem(it, vel || t.set(0, -.2, 0), ang, A, thrown); else if (it.mesh) { const g = G.world?.ground?.(it.mesh.position.x, it.mesh.position.y, it.mesh.position.z); it.mesh.position.y = Number.isFinite(g) ? g + .02 : 0; it.state = 'ground'; } return it; };

  function gripAt(it, hp, sh) { if (!sh.use.slide || !it.mesh) return 0; it.mesh.getWorldPosition(t); it.mesh.getWorldQuaternion(q); a.copy(sh.axis).applyQuaternion(q); return cl(u.subVectors(hp, t).dot(a), sh.back + .06, sh.from - .08); }
  const boxDist = (it, p) => { const B = G.items.geometry(it.id).boundingBox; u.copy(p).sub(t).applyQuaternion(q.invert()); e.copy(u).clamp(B.min, B.max); const d = e.distanceTo(u); return d > 1e-4 ? d : -.02 + Math.min(.0199, it.def.length * .02); }; // inside a small thing beats inside a big one
  function pickNear(side, R) { const hp = S.palm(side), L = G.items?.near?.(hp, R + .95); let best = null, bd = 1e9; if (L) for (const x of L) { const it = x.item || x; if (!it || !it.mesh || it.holder === A || it.holder || it.state === 'flying' || it.def?.fixed) continue; it.mesh.getWorldPosition(t); it.mesh.getWorldQuaternion(q); if (it.def.free) { const dd = boxDist(it, hp); if (dd < bd - .004) { bd = dd; best = it; } continue; } const sh = shapeOf(it); a.copy(sh.axis).applyQuaternion(q); const k = cl(u.subVectors(hp, t).dot(a), sh.back, sh.tip), dd = t.addScaledVector(a, k).distanceTo(hp) + (it.def.type === 'ammo' || /^(arrow|bolt|dart)$/.test(it.id) ? .07 : 0); /* the bow comes before the arrows lying round it */ if (dd < bd) { bd = dd; best = it; } } S.nearD = bd; return best; }
  function reach(side) { // a standing player should not have to touch the floor for everything: point the hand down at it
    const it = pickNear(side, .36); if (it && S.nearD < .3) return it; if (G.input.xr ? !G.settings.reachAssist && !G.settings.seated : false) return null; const h = G.input.hands[side]; if (G.input.xr) { d.set(0, -1, 0).addScaledVector(t.set(0, -1, 0).applyQuaternion(h.quat), .8).normalize(); } else d.copy(P.lookDir); const o = G.input.xr ? h.pos : A.eye, far = G.input.xr ? 1.0 : 2.4; let best = null, bs = 1e9; const L = G.items?.near?.(e.copy(o).addScaledVector(d, far * .55), far * .75); if (L) for (const x of L) { const i = x.item || x; if (!i?.mesh || i.holder || i.state === 'flying' || i.def?.fixed) continue; i.mesh.getWorldPosition(t); u.subVectors(t, o); const al = cl(u.dot(d), 0, far), off = u.addScaledVector(d, -al).length(); if (off < .32 && off + al * .15 < bs) { bs = off + al * .15; best = i; } } return best; }

  /** Is the hand going for something loose that the player is looking at? Then it comes before what hangs at the hip. */
  function eyed(side) { if (!G.input.xr) return false; const w = reach(side); if (!w?.mesh) return false; w.mesh.getWorldPosition(t); return t.sub(A.eye).normalize().dot(P.lookDir) > .9; }
  const onTouch = (side, w) => { const h = H[side], sh = shapeOf(w); take(h, w, gripAt(w, S.palm(side), sh)); G.events.emit('pickup', { item: w, actor: A }); };
  /** What the other hand holds, if this hand is on it. */
  function fromOther(side, hp) { const o = H[other(side)], it = o.item; if (!it?.mesh || o.shape.bow || o.stuck) return false; it.mesh.getWorldPosition(t); it.mesh.getWorldQuaternion(q); let D; if (it.def?.free) D = boxDist(it, hp); else { a.copy(o.shape.axis).applyQuaternion(q); D = t.addScaledVector(a, cl(u.subVectors(hp, t).dot(a), o.shape.back, o.shape.tip)).distanceTo(hp); } if (D > .1) return false; S.pop(other(side)); o.latch = o.pinch = false; onTouch(side, it); return true; }
  // the forest floor is made of things: a hand closed on it comes up with something
  let dug = -9; function dig(side, hp) { if (G.state !== 'play' || G.time - dug < 3.5 || G.world?.inHall?.(hp)) return false; const g = G.world?.ground?.(hp.x, hp.y + .1, hp.z); if (!(g > -500) || Math.abs(hp.y - g) > .14 || (G.water?.at?.(hp.x, hp.z) ?? -1e9) > g + .1) return false; dug = G.time; const k = G.world.surface?.(hp.x, hp.y, hp.z), r = Math.random(), hard = /stone|concrete|gravel|metal|ice/.test(k?.kind || k || ''), id = hard ? r < .75 ? 'stone' : 'rock' : r < .4 ? 'stick' : r < .65 ? 'stone' : r < .85 ? 'tinder' : 'rock'; const it = G.items?.spawn?.(id, hp.clone()); if (!it) return false; onTouch(side, it); G.audio?.play?.('step_leaf', { pos: hp, gain: .5 }); P.noise(.04, hp); return true; }
  function close(side) { // an empty hand closes: what is there to hold?
    const h = H[side], o = H[other(side)], I = G.input.hands[side], hp = S.palm(side); h.latch = true; if (P.arm(side) < .1) { I.pulse(.2, 250); return; }
    if (A.grabbed?.hold && A.grabbed.side === side) return;
    if (G.combat?.bows?.wants?.(side, I.pos)) return;
    const climbing = G.player?.move?.holds?.[other(side)] || P.mode === 'air' || P.climbing;
    const touch = climbing ? null : pickNear(side, .2); if (touch && S.nearD < .07 && !(touch.n > 1)) { onTouch(side, touch); return; } // what the palm is on comes before the person behind it
    if (!climbing && G.input.hands[side].vel.length() < 2.2 /* faster than this is a punch */ && G.combat?.seize?.(side, hp)) { h.grab = true; return; }
    const shaft = o.item && o.support === null && !o.shape.bow && o.shape.len > .55 && o.wp.distanceTo(hp) < o.shape.len + .2 && t.copy(o.wp).addScaledVector(a.copy(FX).applyQuaternion(o.wq), cl(u.subVectors(hp, o.wp).dot(a), o.shape.back - o.gripT, o.shape.tip - o.gripT)).distanceTo(hp) < .15;
    if (!climbing) { const got = P.gear.reach(side, hp, eyed(side) ? 2 : shaft || touch && S.nearD < .2); if (got) { if (got === 'bag') h.latch = false; return; } }
    if (o.item && o.support === null && !o.shape.bow && !o.item.def?.free && o.shape.len > .55) { const s = o.shape; a.copy(FX).applyQuaternion(o.wq); t.copy(o.wp).addScaledVector(a, -o.gripT); const lo = s.use.slide ? s.back + .05 : -.16, hi = s.use.slide ? s.from - .06 : .05, k = cl(u.subVectors(hp, t).dot(a), lo, hi); if (t.addScaledVector(a, k).distanceTo(hp) < .15) { let g = k; if (Math.abs(g - o.gripT) < .09) g = o.gripT + (g >= o.gripT && o.gripT + .1 < hi ? .1 : -.1); h.support = other(side); h.gripT = g; I.pulse(.35, 30); return; } }
    if (o.item && o.support === null && fromOther(side, hp)) return;
    const R = G.input.xr ? P.mode === 'air' ? .3 : .17 : climbing ? .5 : .8, c = P.mode !== 'mantle' && (G.input.xr || !climbing ? climbable(hp, G.input.xr ? R : .28) : climbable(hp, R)), it = climbing ? null : pickNear(side, .34); if (c && !(it && S.nearD < Math.max(.2, c.point.distanceTo(hp)))) { /* a thing on the ground or on a table comes before the ground or the table */ G.player.move.grab(side, c); return; }
    const w = it && S.nearD < .3 ? it : climbing ? null : reach(side); if (w) { const sh = shapeOf(w), g = gripAt(w, hp, sh); if (w.n > 1 && P.gear.isAmmo(sh.id)) { P.gear.gain(sh.id, w.n); G.events.emit('pickup', { item: w, actor: A }); G.items?.remove?.(w); h.latch = false; I.pulse(.4, 40); return; } take(h, w, g); G.events.emit('pickup', { item: w, actor: A }); return; }
    if (!G.input.xr) { const c2 = climbable(hp, .7); if (c2) { G.player.move.grab(side, c2); return; } }
    const id = G.combat?.shots?.pull?.(hp, G.input.xr ? .15 : .9); if (id) { const w2 = G.items?.spawn?.(id, hp.clone()); if (w2) take(h, w2, 0); else P.gear.gain(id); G.events.emit('pickup', { item: w2, actor: A }); return; } if (!climbing) dig(side, hp);
  }
  function climbable(p, r) { return G.world?.climb?.(p, r) || null; }
  function open(side) {
    const h = H[side], I = G.input.hands[side]; h.latch = h.pinch = false; if (h.grab) { h.grab = false; G.combat?.unseize?.(side); }
    if (P.move.holds[side]) { P.move.release(side); return; } if (h.support) { h.support = null; return; } if (!h.item) return; if (h.over) h.over = null;
    // release speed is the best of the last few frames, because fingers open late
    let v = 0; for (const x of h.hist) if (x.lengthSq() > v) { v = x.lengthSq(); t.copy(x); } v = Math.sqrt(v); if (I.vel.dot(t) < 0) { t.multiplyScalar(.3); v *= .3; }
    const p = S.palm(side), z = P.gear.zone(p), D = h.item.def, slow = z === 'pack' || z === 0 ? I.vel.dot(P.lookDir) < 1.6 : v < 1.8, play = G.state === 'play', bulky = D?.free && (play ? h.shape.mass > 4 || D.length > .5 : D.mass > .7 || D.length > .3);
    if (slow && P.gear.bag.under(p)) { if (P.gear.stash(side)) return; } else if (slow && !bulky && (z !== null && (play || z !== 'buckle') || (play || !D?.free) && P.gear.beside(p, D))) { if (P.gear.stash(side, z)) return; if (stays(h.item)) { P.gear.full(side); h.latch = h.kept = true; return; } }
    const sk = P.skill('throw'), vel = t.clone().addScaledVector(P.move.vel, 1), m = h.shape.mass; if (v > 1.8) { const k = (1.55 + .35 * sk) * P.arm(side) / (1 + Math.max(0, m - .5) * .32); vel.multiplyScalar(k); vel.clampLength(0, 24); P.spend(.015 + m * .012); } S.drop(side, vel, I.angVel.clone(), v > 1.8);
  }
  S.open = open; S.close = close;

  // ---- per frame ----
  // The hand's own speed is carried over (ff, 0 to 1), so a weapon does not trail behind a swing; its weight shows when the hand starts, turns or stops, and the weapon goes on.
  const tv = V(), tw = V(), tr = Q();
  function follow(h, dt) { tv.set(0, 0, 0); tw.set(0, 0, 0); if (h.lp && h.lt === G.time - G.dt || h.lp && Math.abs(G.time - G.dt - h.lt) < 1e-4) { tv.subVectors(h.tp, h.lp).divideScalar(dt); tr.copy(h.tq).multiply(q2.copy(h.lq).invert()); if (tr.w < 0) tr.set(-tr.x, -tr.y, -tr.z, -tr.w); const s = Math.sqrt(Math.max(0, 1 - tr.w * tr.w)), an = 2 * Math.acos(Math.min(1, tr.w)); tw.set(tr.x, tr.y, tr.z).multiplyScalar(s > 1e-5 ? an / s / dt : 0); if (tv.length() > 14 || tw.length() > 55) { tv.set(0, 0, 0); tw.set(0, 0, 0); } h.fv.lerp(tv, .6); h.fw.lerp(tw, .6); } else { h.fv = V(); h.fw = V(); h.lp = V(); h.lq = Q(); } h.lp.copy(h.tp); h.lq.copy(h.tq); h.lt = G.time; }
  function spring(h, w, wr, dt, ff = 0) { // critically damped, exact in time, so slow frames cannot make a weapon explode
    follow(h, dt); tv.copy(h.fv).multiplyScalar(ff); tw.copy(h.fw).multiplyScalar(ff); h.v.sub(tv); h.w.sub(tw); h.p.addScaledVector(tv, dt); const tl = tw.length(); if (tl > 1e-5) h.q.premultiply(tr.setFromAxisAngle(t.copy(tw).divideScalar(tl), tl * dt));
    let k = Math.exp(-w * dt); a.subVectors(h.p, h.tp); b.copy(h.v).addScaledVector(a, w).multiplyScalar(dt); h.v.addScaledVector(b, -w).multiplyScalar(k); h.p.copy(h.tp).add(a.add(b).multiplyScalar(k));
    q.copy(h.q).multiply(q2.copy(h.tq).invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.sqrt(Math.max(0, 1 - q.w * q.w)), an = 2 * Math.acos(Math.min(1, q.w)); a.set(q.x, q.y, q.z).multiplyScalar(s > 1e-5 ? an / s : 2);
    k = Math.exp(-wr * dt); b.copy(h.w).addScaledVector(a, wr).multiplyScalar(dt); h.w.addScaledVector(b, -wr).multiplyScalar(k); a.add(b).multiplyScalar(k); const l = a.length(); q.setFromAxisAngle(l > 1e-6 ? b.copy(a).divideScalar(l) : FX, l); h.q.copy(q).multiply(h.tq).normalize(); h.v.add(tv); h.w.add(tw); }
  /** Puts the weapon where h.p and h.q say. */
  const seat = h => { rig.getWorldQuaternion(rq); h.wp.copy(h.p).applyMatrix4(rig.matrixWorld); h.wq.copy(rq).multiply(h.q); const sh = h.shape, it = h.item; if (it.mesh) { if (it.mesh.parent !== rig) rig.attach(it.mesh); if (it.def?.free) { it.mesh.quaternion.copy(h.q).multiply(h.relQ); it.mesh.position.copy(h.relP).applyQuaternion(h.q).add(h.p); } else { it.mesh.quaternion.copy(h.q).multiply(sh.q); it.mesh.position.copy(h.p).addScaledVector(t.copy(FX).applyQuaternion(h.q), -h.gripT); } it.mesh.updateMatrixWorld(true); } };
  S.seat = side => seat(H[side]);
  S.update = dt => {
    const I = G.input, xr = I.xr, latch = latchMode(); inv.copy(rig.matrixWorld).invert(); rig.getWorldQuaternion(rq); riq.copy(rq).invert(); const tm = G.time, steady = P.steady(), alive = A.alive && G.state !== 'dead';
    // desktop: tell the mouse what the hands are doing
    if (!xr) { const bow = SIDES.find(s => H[s].item && H[s].shape.bow); I.desk.mode = P.climbing || P.mode === 'mantle' ? 'climb' : bow ? 'bow' : 'melee'; if (bow) I.desk.hold = bow; if (I.hands.right.pressed.b && alive) for (const s of ['right', 'left']) if (H[s].item) { S.drop(s, t.copy(P.lookDir).multiplyScalar(13 / (1 + H[s].shape.mass * .3)).add(u.set(0, 1.4, 0)).clone(), V(), true); break; } }
    for (const s of SIDES) { const h = H[s], c = I.hands[s]; h.hist[h.hi = (h.hi + 1) % 6].copy(c.vel);
      // target in play-space coordinates, so walking and turning carry the weapon along
      h.tp.copy(c.pos).applyMatrix4(inv); h.tq.copy(riq).multiply(c.quat); if (xr && G.settings.gripTilt) h.tq.multiply(q.setFromAxisAngle(AX, G.settings.gripTilt));
      const arm = P.arm(s), sh = (1 - steady) * .010 + (1 - arm) * .016 + (h.item && !h.support && H[other(s)].support !== s ? cl(h.shape.mass - 1, 0, 2) * .003 * (1.4 - (A.vitals.stamina ?? 1)) : 0); if (sh > .0008) { const f = tm * (9 + (1 - arm) * 6); t.set(Math.sin(f * 1.7 + (s === 'left' ? 2 : 0)), Math.sin(f * 2.3 + 1), Math.sin(f * 1.3 + 4)).multiplyScalar(sh); h.tp.add(t); q.set(t.y * 2.2, t.z * 1.6, t.x * 1.8, 1).normalize(); h.tq.premultiply(q); }
      if (alive) { if (c.down.trigger) h.trigAt = tm; if (c.pressed.squeeze) { h.gripAt = tm; if (h.item && h.kept && (P.climbing || P.mode === 'air' || P.move.holds[other(s)]) && climbable(S.palm(s), P.mode === 'air' ? .3 : .17)) P.gear.stash(s); /* a hand needed for climbing puts its weapon away */ }
        if (latch && !(P.climbing || P.move.holds[s] || h.grab || P.mode === 'air')) { if (c.pressed.squeeze) { if (h.item || h.support) open(s); else { close(s); h.latch = !!(h.item || h.support || h.grab || P.move.holds[s]); } } } else { if (c.pressed.squeeze) h.pinch = false; if (c.pressed.squeeze && !h.item && !h.support && !h.grab) close(s); else if (xr && c.pressed.trigger && !c.down.squeeze && !h.item && !h.support && !h.grab && P.arm(s) > .1 && !P.climbing) { const w = G.ui?.pointing && P.gear.bag.on ? null : pickNear(s, .2); if (w && S.nearD < (G.ui?.pointing ? .04 : .1) && !(w.n > 1)) { onTouch(s, w); h.pinch = true; } } else if (h.pinch && c.released.trigger && h.item) open(s); if (c.released.squeeze && (!latch || !h.item) && (h.latch || h.grab)) { if (!h.item || h.support || !holdOn(s)) open(s); } else if (!c.down.squeeze && P.move.holds[s]) P.move.release(s); }
        if (P.mode === 'air' && c.down.squeeze && !h.item && !h.support && !h.grab && !P.move.holds[s] && P.move.catch(s, S.palm(s))) h.latch = true; // falling with a closed hand
        if (G.ui?.pointing && P.gear.bag.on) continue; // the trigger belongs to the board
        if (h.item && !h.pinch && c.pressed.trigger && h.shape.id === 'flashlight') G.items?.toggle?.(h.item); if (h.item && !h.pinch && c.pressed.trigger && h.shape.use.flip && xr) { h.flip = !h.flip; c.pulse(.2, 25); }
        // a ruined arm cannot keep hold
        if (h.item && arm < .14 && (slip[s] += dt) > .5) { slip[s] = 0; G.events.emit('toast', { text: 'Your ' + s + ' hand will not hold.' }); S.drop(s); } else if (arm >= .14) slip[s] = 0; }
      else if (h.item) S.drop(s); }
    // held bodies
    for (const s of SIDES) { const h = H[s]; if (!h.item) continue; const o = H[other(s)], sh = h.shape, two = o.support === s; if (h.flip) h.tq.multiply(FLIP);
      if (two) { d.subVectors(o.tp, h.tp).multiplyScalar(Math.sign(o.gripT - h.gripT) || 1); if (d.lengthSq() > .0009) { d.normalize(); a.copy(FX).applyQuaternion(h.tq); q.setFromUnitVectors(a, d); h.tq.premultiply(q); } const r = Math.abs(o.gripT - h.gripT); t.subVectors(o.tp, h.tp); const ex = t.length() - r; if (ex > .02 && sh.use.slide) { o.gripT += Math.sign(o.gripT - h.gripT) * Math.min(ex, dt * .8); o.gripT = cl(o.gripT, sh.back + .03, sh.from - .03); } }
      if (h.pointDir) { a.copy(FX).applyQuaternion(h.tq); q.setFromUnitVectors(a, h.pointDir); h.tq.premultiply(q); } if (h.aimDir) { a.set(0, -1, 0).applyQuaternion(h.tq); q.setFromUnitVectors(a, h.aimDir); h.tq.premultiply(q); }
      const m = sh.mass, arm = Math.max(P.arm(s), two ? P.arm(other(s)) : 0), str = (two ? 1.75 : sh.use.both ? .8 : 1) * (.45 + .55 * arm) * (.62 + .38 * (A.vitals.stamina ?? 1)) * (A.tangled > 0 ? .35 : 1) * (1 - cl(A.shock || 0) * .4), lev = sh.com - h.gripT, In = sh.I + m * lev * lev; let w = Math.min(75, 62 / Math.sqrt(m + .5) * str), wr = Math.min(80, 11.4 / Math.sqrt(In + .02) * str); h.load = In; if (h.soft > 0) { const k = 1 - h.soft; w *= .35 + .65 * k; wr *= k; h.soft = Math.max(0, h.soft - dt * (3 + 2 * str)); } /* knocked aside by another weapon: a moment before the arm has it back */
      if (h.stuck) { // lodged: the weapon stays, the hand strains, a hard enough pull frees it
        const k = h.stuck; k.node.updateWorldMatrix(true, false); t.copy(k.p).applyMatrix4(k.node.matrixWorld).applyMatrix4(inv); k.node.getWorldQuaternion(q); q.multiply(k.q).premultiply(riq); h.p.copy(t); h.q.copy(q); h.v.set(0, 0, 0); h.w.set(0, 0, 0); a.subVectors(h.tp, h.p); if (k.stab) { const f = a.dot(b.copy(FX).applyQuaternion(h.q)); if (f > .05 && k.stab()) { h.stuck = null; /* pushing again takes it deeper */ } else if (f > 0) a.addScaledVector(b, -f); /* leaning on it does not pull it out */ } const pull = a.length(), c = I.hands[s]; k.t += dt; if (pull > .05) c.pulse(cl(pull * 2), 20); if (h.stuck && (pull > k.hold || k.t > .12 && c.vel.length() > 2.2 && pull > k.hold * .5 || k.gone?.())) { h.stuck = null; c.pulse(.7, 45); k.out?.(); } }
      else { if (h.fresh) { h.fresh = false; } spring(h, w, wr, dt, sh.bow || h.item.def?.free ? 0 : cl(.92 - .16 * m, .55, .9) * (1 - (h.soft || 0)) * (.6 + .4 * arm)); if (h.p.distanceTo(h.tp) > .8) { h.p.copy(h.tp); h.q.copy(h.tq); h.v.set(0, 0, 0); h.w.set(0, 0, 0); } G.combat?.blades?.contact.hold(s, h, dt); /* a body in the way holds the weapon back */ }
      seat(h); }
    // the hands you see
    for (const s of SIDES) { const h = H[s], c = I.hands[s], vis = h.vis; if (!vis) continue; let p = h.tp, qq = h.tq, pose = null, k = 1 - Math.exp(-dt * 20); const hold = P.move.holds[s];
      if (h.item) { p = h.p; qq = h.q; if (h.flip) { q.copy(h.q).multiply(FLIP); qq = q; } pose = h.item.def?.id === 'rock' || h.shape.r > .032 ? POSES.palm : /arrow|dart/.test(h.shape.id) ? POSES.pinch : gripPose(h.shape.r); }
      else if (h.support && H[h.support].item) { const m = H[h.support]; a.copy(FX).applyQuaternion(m.q); t.copy(m.p).addScaledVector(a, h.gripT - m.gripT); p = t; b.copy(FX).applyQuaternion(h.tq); if (a.dot(b) < 0) a.negate(); q.setFromUnitVectors(b, a).multiply(h.tq); qq = q; pose = gripPose(m.shape.r); }
      else if (hold) { t.copy(hold.point).addScaledVector(hold.normal, hold.bridge ? 0 : .018).applyMatrix4(inv); p = t; if (hold.bridge || hold.radius) pose = gripPose(hold.radius || .014); else { a.set(s === 'left' ? 1 : -1, 0, 0).applyQuaternion(h.tq); b.copy(hold.normal).negate().applyQuaternion(riq); q2.setFromUnitVectors(a, b); q.identity().slerp(q2, .75).multiply(h.tq); qq = q; pose = POSES.hold; } }
      else if (h.grab) pose = gripPose(.028);
      else pose = c.down.squeeze ? c.down.trigger ? POSES.fist : POSES.hook : P.mode === 'swim' ? POSES.paddle : c.trigger > .5 ? POSES.pinch : S.near[s] ? POSES.open : POSES.relax;
      if (h.over) { p = t.copy(h.over.pos).applyMatrix4(inv); if (h.over.quat) qq = q.copy(riq).multiply(h.over.quat); pose = h.over.pose || POSES.hook; }
      vis.root.position.copy(p); vis.root.quaternion.copy(qq); if (!h.over && !h.item && !hold && G.combat?.offset) G.combat.offset(s, vis.root); vis.pose(pose, k); vis.root.updateMatrixWorld(true); vis.points(); if (P.shoulder) vis.forearm(P.elbow(s), P.body?.shoulder[s] || P.shoulder[s]); vis.root.updateMatrixWorld(true);
      if (P.submerged || G.input.hands[s].pos.y < (G.water?.level ?? -1e9)) { vis.U.uBlood.value *= Math.exp(-dt * .5); vis.U.uMud.value *= Math.exp(-dt * .8); vis.U.uWet.value = 1; } else vis.U.uWet.value = Math.max(G.weather?.rain > .3 ? .6 : 0, vis.U.uWet.value - dt * .03); }
    // light touch when something can be taken; checked a few times a second
    if ((near -= dt) < 0) { near = .12; for (const s of SIDES) { const h = H[s]; if (h.item || h.support || P.climbing) { S.near[s] = null; continue; } const it = pickNear(s, .3) && S.nearD < .25 || !!climbable(S.palm(s), .15); if (it && !S.near[s]) I.hands[s].pulse(.12, 12); S.near[s] = it; } }
  };
  /** Working line of a held weapon in world space: base and tip of the part that hurts, and the edge direction. */
  S.blade = (side, out) => { const h = H[side]; if (!h.item) return null; a.copy(FX).applyQuaternion(h.wq); out.axis.copy(a); out.edge.set(0, -1, 0).applyQuaternion(h.wq); out.origin.copy(h.wp).addScaledVector(a, -h.gripT); out.base.copy(out.origin).addScaledVector(a, h.shape.back * .4); out.sharp.copy(out.origin).addScaledVector(a, h.shape.from); out.tip.copy(out.origin).addScaledVector(a, h.shape.tip); return out; };
  /** Something stopped the weapon: k is how much speed is left. */
  S.check = (side, k, push) => { const h = H[side]; h.v.multiplyScalar(k); h.w.multiplyScalar(k); if (push) { t.copy(push).applyQuaternion(riq); h.v.addScaledVector(t, 1); } };
  /** Knocks a weapon out of line by an angular speed, for parries and heavy blocks. */
  S.kick = (side, ax, w) => { const h = H[side]; h.w.addScaledVector(t.copy(ax).applyQuaternion(riq), w); };
  S.lodge = (side, node, hold, out, gone, stab) => { const h = H[side]; node.updateWorldMatrix(true, false); const m = new THREE.Matrix4().copy(node.matrixWorld).invert(); h.stuck = { node, hold, stab, t: 0, out, gone, p: h.wp.clone().applyMatrix4(m), q: node.getWorldQuaternion(Q()).invert().multiply(h.wq) }; };
  return S;
}
