// Weapons that cross: they meet where they really touch, knock each other out of line by weight, speed and leverage, slide along each other,
// catch on wood, and lean until one of them comes free. Any two that are held near the player: against a rival, or the player's own pair.
// Nothing here stops a hand. What was pushed aside comes back as fast as the arm that holds it can bring it.
import * as THREE from 'three';
import { shapeOf } from './combat-shape.js';
const V = () => new THREE.Vector3(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, FX = new THREE.Vector3(0, 0, -1), SIDES = ['left', 'right'];
const R = .022, BEND = 1.1, SHIFT = .26; // how thick two weapons are together; how far the player's own may be turned (radians) or moved (metres) before it slips past
// What a weapon is made of from the grip up to a share of its reach, and beyond that.
const STEEL = [1, 'steel'], MADE = { sword: [STEEL], machete: [STEEL], combatknife: [STEEL], throwknife: [STEEL], mace: [STEEL], shard: [STEEL], garrote: [STEEL], sickle: [[.38, 'wood'], STEEL], spear: [[.82, 'wood'], STEEL], trident: [[.76, 'wood'], STEEL], hatchet: [[.66, 'wood'], STEEL], throwaxe: [[.64, 'wood'], STEEL], fellingaxe: [[.80, 'wood'], STEEL], compound: [STEEL], rock: [[1, 'stone']], stone: [[1, 'stone']] };
export const madeOf = (id, u) => { for (const [k, m] of MADE[id] || []) if (u <= k) return m; return MADE[id] ? 'steel' : 'wood'; };
// bounce, how much it catches, sound of the meeting, sound of the sliding, sparks
const PAIR = { 'steel steel': [.34, .10, 'clash_steel', 'slide_steel', true], 'steel wood': [.06, .55, 'clash_haft', 'slide_wood', false], 'wood wood': [.20, .28, 'clash_wood', 'slide_wood', false], 'steel stone': [.25, .15, 'hit_stone', 'slide_steel', true], 'stone wood': [.12, .35, 'clash_wood', 'slide_wood', false], 'stone stone': [.25, .2, 'hit_stone', 'slide_wood', false] };
export const pairOf = (a, b) => PAIR[[a, b].sort().join(' ')] || PAIR['wood wood'];

/** The stroke somebody has under way with this hand, if any. */
export const going = (a, side) => { const b = side === 'left' ? a._blowL : a._blow; return b?.going ? b : null; };
export function createBind(G, segSeg) {
  const pairs = new Map(), out = new Set(), W = { pairs, last: null }, c1 = V(), c2 = V(), w = V(), n = V(), nn = V(), r = V(), ax = V(), t = V(), u = V(), g = V(), a0 = V(), a1 = V(), b0 = V(), b1 = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), rq = new THREE.Quaternion(), riq = new THREE.Quaternion(), inv = new THREE.Matrix4();
  const mkEnd = () => ({ who: null, side: '', item: null, sh: null, h: null, a: V(), b: V(), grip: V(), M: 1, I: 1, k: 1, len: 1 }), E1 = mkEnd(), E2 = mkEnd();
  const arm = who => .5 + .5 * cl((who.vitals?.stamina ?? 1) * 1.5), firm = (who, side) => arm(who) * (1 - .5 * (who.numb?.[side] || 0));
  /** One of the player's weapons as it is now, or null. */
  function mine(side, e) { const P = G.player, h = P.hands.H[side]; if (!h.item?.mesh || h.stuck || h.shape.bow && G.combat.bows?.draw > 0 || h.item.def?.free) return null; const sh = h.shape, two = P.hands.H[side === 'left' ? 'right' : 'left'].support === side, l = sh.com - h.gripT; ax.copy(FX).applyQuaternion(h.wq); e.who = P.actor; e.side = side; e.item = h.item; e.sh = sh; e.h = h; e.grip.copy(h.wp); e.a.copy(h.wp).addScaledVector(ax, sh.back * .7 - h.gripT); e.b.copy(h.wp).addScaledVector(ax, sh.tip - h.gripT); e.len = e.a.distanceTo(e.b); e.M = sh.mass + (two ? 2.4 : 1.2); e.I = sh.I + sh.mass * l * l + (two ? .13 : .03); e.k = (two ? 1.9 : 1) * (.35 + .65 * P.arm(side)) * arm(P.actor); return e; }
  /** Somebody else's. How firmly it is held depends on what they are doing: a guard stands, a sword carried at the side swings away. */
  function theirs(a, side, e) { const it = a.held?.[side]; if (!it?.mesh || it.def?.free || !a.body?.grip) return null; const sh = shapeOf(it); it.mesh.updateWorldMatrix(true, false); it.mesh.getWorldPosition(e.grip); it.mesh.getWorldQuaternion(q); ax.copy(sh.axis).applyQuaternion(q); e.who = a; e.side = side; e.item = it; e.sh = sh; e.h = null; e.a.copy(e.grip).addScaledVector(ax, sh.back * .7); e.b.copy(e.grip).addScaledVector(ax, sh.tip); e.len = e.a.distanceTo(e.b);
    const f = a.mind?.fight, two = side === 'right' && !!it.def?.two, loose = a.down > 0 || a.alive === false || f?.phase === 'stagger', brace = loose ? .2 : f && f.wardT > G.rivals.now ? 1.05 : going(a, side) ? .85 : f ? .6 : .3; e.M = sh.mass + (two ? 2.4 : 1.2); e.I = sh.I + sh.mass * sh.com * sh.com + (two ? .13 : .03); e.k = brace * (two ? 1.8 : 1) * (.75 + .5 * (a.looks?.muscle ?? .4)) * firm(a, side); return e; }

  // ---- how somebody else's weapon gives way: an offset of the hand and a turn of the weapon, in the space of their body, on top of whatever they do ----
  const mkK = () => ({ x: V(), v: V(), th: V(), om: V(), on: false });
  const knock = (a, side) => { const K = a.body.knock ||= { left: mkK(), right: mkK() }; out.add(a); const k = K[side]; k.on = true; return k; };
  const toBody = (a, v) => v.applyQuaternion(q2.copy(a.body.root.quaternion).invert());
  function ease(dt) { for (const a of out) { const K = a.body?.knock; if (!K) { out.delete(a); a.aside = 0; continue; } let far = 0; const f = a.mind?.fight, wr = .7 * (5 + 6 * arm(a) + 4 * (a.skill?.steady ?? .5)) * (f?.phase === 'stagger' ? .55 : 1);
    for (const s of SIDES) { const k = K[s]; if (!k.on) continue; for (const [x, v] of [[k.x, k.v], [k.th, k.om]]) { const e = Math.exp(-wr * dt); t.copy(v).addScaledVector(x, wr).multiplyScalar(dt); v.addScaledVector(t, -wr).multiplyScalar(e); x.add(t).multiplyScalar(e); } k.x.clampLength(0, .30); k.th.clampLength(0, 1.5); const d = k.th.length() + k.x.length() * 1.5; far = Math.max(far, d); if (d < .004 && k.v.length() + k.om.length() < .05) { k.on = false; k.x.set(0, 0, 0); k.v.set(0, 0, 0); k.th.set(0, 0, 0); k.om.set(0, 0, 0); } }
    a.aside = far; if (!K.left.on && !K.right.on) { out.delete(a); a.aside = 0; } } }

  /** How easily the weapon gives when it is pushed along n at p. */
  const give = (e, p) => { r.subVectors(p, e.grip); const l = u.crossVectors(r, n).lengthSq(); return 1 / e.M + l / e.I; };
  /** A push of j along +-n at p. Returns how fast the weapon is turned by it, in radians a second. */
  function shove(e, p, j, heavier = 1) { r.subVectors(p, e.grip); u.crossVectors(r, n).multiplyScalar(j / e.I); const an = u.length(); if (an > 15) u.multiplyScalar(15 / an); t.copy(n).multiplyScalar(cl(j / e.M, -3.5, 3.5));
    if (e.h) { e.h.v.add(t.applyQuaternion(riq)); e.h.w.add(u.applyQuaternion(riq)); e.h.soft = Math.max(e.h.soft || 0, cl(an / 11 + Math.abs(j) * .04, 0, .85)); /* the arm gives before it answers */ } else { const k = knock(e.who, e.side); k.v.add(toBody(e.who, t)); k.om.add(toBody(e.who, u.multiplyScalar(1.6 * cl(heavier, .8, 2.2)))); /* an arm that did not expect it */ } return an; }
  /** Moves the weapon by d along +-n at p: turned about the grip where there is leverage, otherwise the whole of it. */
  function move(e, p, d, dt) { r.subVectors(p, e.grip); u.crossVectors(r, n); const l = u.length(); let an = 0; if (l > .1) { an = Math.atan(d / l); u.divideScalar(l); }
    if (e.h) { const h = e.h; if (an) { q.setFromAxisAngle(u, an); h.wq.premultiply(q); h.q.copy(riq).multiply(h.wq).normalize(); } else { h.wp.addScaledVector(n, d); h.p.copy(h.wp).applyMatrix4(inv); } G.player.hands.seat(e.side); }
    else { const k = knock(e.who, e.side); if (an) { u.multiplyScalar(an); k.th.add(toBody(e.who, u)); const s = k.om.length(), a = Math.abs(an) / dt * .35; if (s < a) k.om.addScaledVector(u, .35 / dt); k.om.clampLength(0, 12); } else k.x.add(toBody(e.who, t.copy(n).multiplyScalar(d))); } }
  const at = (e, p) => cl((r.subVectors(p, e.grip).dot(t.subVectors(e.b, e.grip).normalize())) / e.sh.tip, -1, 1), buzz = (e, k, ms) => { if (e.h) { G.input.hands[e.side].pulse(k, ms); const o = G.player.hands.H[e.side === 'left' ? 'right' : 'left']; if (o.support === e.side) G.input.hands[o.side].pulse(k * .7, ms); } };
  /** Two weapons strike each other at speed v (metres a second) along n, which points from the second to the first. */
  function impact(A, B, p, v) { const ma = madeOf(A.sh.id, at(A, p)), mb = madeOf(B.sh.id, at(B, p)), P = pairOf(ma, mb), j = (1 + P[0]) * v / (give(A, p) + give(B, p)), wa = shove(A, p, j, B.sh.mass / A.sh.mass), wb = shove(B, p, -j, A.sh.mass / B.sh.mass), m = Math.sqrt(A.sh.mass * B.sh.mass), k = cl(j / 2.2);
    G.audio?.play?.(m < .5 && P[2] === 'clash_steel' ? 'clash_light' : m > 1.5 && P[2] === 'clash_steel' ? 'clash_heavy' : P[2], { pos: p, gain: .25 + .75 * k, rate: cl(1.22 - .2 * m, .78, 1.2) }); if (P[4] && v > 3) G.fx?.spark?.(p); // light things ring high and short, heavy ones low and long
    for (const e of [A, B]) buzz(e, cl(.22 + k * .78), 28 + 55 * k + 16 * m); if (P[1] > .2) for (const e of [A, B]) if (e.h) { e.h.v.multiplyScalar(1 - .6 * P[1]); e.h.w.multiplyScalar(1 - .5 * P[1]); } // steel sinks into wood and hangs there for a moment
    if (G.player) G.player.noise?.(.15 + .35 * k, p.clone()); return W.last = { a: A.who, b: B.who, sideA: A.side, sideB: B.side, itemA: A.item, itemB: B.item, point: p.clone(), v, j, turnA: wa, turnB: wb, made: [ma, mb], t: G.time }; }

  function pair(A, B, dt, key) { let s = pairs.get(key); if (!s || s.ia !== A.item || s.ib !== B.item || G.time - s.t > .2) { pairs.set(key, s = { ia: A.item, ib: B.item, a0: A.a.clone(), a1: A.b.clone(), b0: B.a.clone(), b1: B.b.clone(), n: V(), on: false, skip: false, hitT: -9, t: G.time, u: 0, slide: 0, sT: 0, held: 0 }); s.skip = segSeg(A.a, A.b, B.a, B.b, c1, c2) < R + .01; return null; }
    s.t = G.time; let res = null, D = segSeg(A.a, A.b, B.a, B.b, c1, c2); const done = () => { for (const e of [A, B]) if (e.h) mine(e.side, e); s.a0.copy(A.a); s.a1.copy(A.b); s.b0.copy(B.a); s.b1.copy(B.b); };
    if (s.skip) { if (D > R + .02) s.skip = false; done(); return null; } // drawn or handed over while they lay together
    if (!s.on) { let d0 = segSeg(s.a0, s.a1, s.b0, s.b1, c1, c2); n.subVectors(c1, c2); if (d0 > 1e-4) n.divideScalar(d0); else n.copy(s.n); const far = Math.max(A.a.distanceTo(s.a0), A.b.distanceTo(s.a1)) + Math.max(B.a.distanceTo(s.b0), B.b.distanceTo(s.b1)); if (d0 > far + R || far > .75 /* put somewhere else, not swung */) { done(); s.skip = far > .75; return null; }
      const N = cl(Math.ceil(far / .03), 1, 14); let hit = false; for (let i = 1; i <= N && !hit; i++) { const f = i / N; a0.lerpVectors(s.a0, A.a, f); a1.lerpVectors(s.a1, A.b, f); b0.lerpVectors(s.b0, B.a, f); b1.lerpVectors(s.b1, B.b, f); D = segSeg(a0, a1, b0, b1, c1, c2); w.subVectors(c1, c2); if (D < R || D < .06 && w.dot(n) < 0) hit = true; else if (D > 1e-4) n.copy(w).divideScalar(D); }
      if (!hit) { done(); return null; } s.on = true; s.n.copy(n); s.off = 0; const fa = cl(c1.distanceTo(a0) / A.len), fb = cl(c2.distanceTo(b0) / B.len); // speed of the two places that met, along the line between them
      w.lerpVectors(A.a, A.b, fa).sub(t.lerpVectors(s.a0, s.a1, fa)).divideScalar(dt); g.lerpVectors(B.a, B.b, fb).sub(t.lerpVectors(s.b0, s.b1, fb)).divideScalar(dt); const v = Math.min(13, -w.sub(g).dot(n)); s.u = fa;
      if (v > .5 && G.time - s.hitT > .12) { s.hitT = G.time; res = impact(A, B, g.copy(c1).add(c2).multiplyScalar(.5), v); } }
    // while they touch: neither goes through the other
    D = segSeg(A.a, A.b, B.a, B.b, c1, c2); w.subVectors(c1, c2); n.copy(s.n); nn.crossVectors(t.subVectors(A.b, A.a).normalize(), u.subVectors(B.b, B.a).normalize()); if (nn.length() > .2) { nn.normalize(); if (nn.dot(n) < 0) nn.negate(); if (nn.dot(n) > .3) n.lerp(nn, .5).normalize(); } s.n.copy(n);
    const deep = R - w.dot(n), fa = cl(c1.distanceTo(A.a) / A.len), fb = cl(c2.distanceTo(B.a) / B.len), end = fa > .995 || fb > .995 || fa < .005 || fb < .005; if (end && D > R || deep > .45) { s.on = false; s.skip = deep > 0 && D < R; done(); return res; } // slid off the end
    if (deep < -.012) { if ((s.off += dt) > .06 || deep < -.04) s.on = false; done(); return res; } s.off = 0; if (deep > 0) { const la = give2(A, c1) / carry(A, s.a1, dt), lb = give2(B, c2) / carry(B, s.b1, dt), sa = la / (la + lb); const h = A.h; if (h) { move(A, c1, deep * sa, dt); } else move(A, c1, deep * sa, dt); move(B, c2, -deep * (1 - sa), dt);
      for (const e of [A, B]) if (e.h) { t.copy(e.h.tp).sub(e.h.p); const an = e.h.q.angleTo(e.h.tq); if (an > BEND + .3 * e.sh.mass || t.length() > SHIFT) { s.on = false; s.skip = true; } else buzz(e, cl(.05 + an * .28 + t.length() * .8, 0, .4), 18); } }
    // sliding along each other, and catching
    const P = pairOf(madeOf(A.sh.id, at(A, c1)), madeOf(B.sh.id, at(B, c2))), sp = Math.abs(fa - s.u) * A.len / dt; s.u = fa; s.slide += (sp - s.slide) * .3; if (s.slide > .35 && (s.sT -= dt) < 0 && G.time - s.hitT > .05) { s.sT = .11; G.audio?.play?.(P[3], { pos: c1, gain: cl(.12 + s.slide * .16, 0, .7), rate: .85 + cl(s.slide * .12, 0, .5) }); for (const e of [A, B]) buzz(e, cl(.10 + s.slide * .09, 0, .5), 26); }
    for (const e of [A, B]) if (e.h) { const c = Math.exp(-dt * 26 * P[1]); e.h.v.multiplyScalar(c); e.h.w.multiplyScalar(c); } done(); return res; }
  /** What is heavy and already moving goes on moving: an axe carries a knife along with it. */
  const carry = (e, was, dt) => 1 + 1.1 * e.sh.mass * cl(e.b.distanceTo(was) / dt / 6);
  const give2 = (e, p) => ((r.subVectors(p, e.grip).lengthSq()) + .06) / Math.max(.08, e.k); // pressed together it is strength and leverage that count: near the grip one holds, near the tip one is moved

  /** Everything that is crossed now. near: the people within reach. met(result) is called for each new meeting. */
  W.update = (near, dt, met) => { ease(dt); const P = G.player; G.rig.getWorldQuaternion(rq); riq.copy(rq).invert(); inv.copy(G.rig.matrixWorld).invert(); let busy = 0;
    for (const side of SIDES) for (const a of near) { if (!a.held || a.isCreature || P.actor.grabbed === a) continue; for (const o of SIDES) { if (!a.held[o]) continue; const A = mine(side, E1); if (!A) break; const B = theirs(a, o, E2); if (!B) continue; const x = pair(A, B, dt, side + a.id + o); if (x) met(x, side); if (pairs.get(side + a.id + o)?.on) busy |= side === 'left' ? 1 : 2; } }
    const A = mine('left', E1), B = mine('right', E2); if (A && B && P.hands.H.left.support === null && P.hands.H.right.support === null) { pair(A, B, dt, 'own'); }
    const H = P.hands.H; P.actor.aside = Math.max(...SIDES.map(s => H[s].item && !H[s].stuck ? H[s].q.angleTo(H[s].tq) : 0)); if (pairs.size > 40) for (const [k, s] of pairs) if (G.time - s.t > 2) pairs.delete(k); return busy; };
  /** A blow that the player's weapon stands in the way of, although the two have not quite touched. */
  W.meet = (side, a, p, dir, v) => { const o = going(a, 'left') ? 'left' : 'right', s = pairs.get(side + a.id + o); if (s && G.time - s.hitT < .25) return W.last; const A = mine(side, E1); if (!A) return null; const B = a.held?.[o] ? theirs(a, o, E2) : null; G.rig.getWorldQuaternion(rq); riq.copy(rq).invert(); n.copy(dir); if (n.length() < .004 && B) n.crossVectors(t.subVectors(A.b, A.a), u.subVectors(B.b, B.a)); if (n.length() < 1e-4) n.set(0, 1, 0); n.normalize(); if (!B) { const j = v * .5; shove(A, p, j * .4); buzz(A, cl(.3 + v * .05), 50); return null; } if (s) s.hitT = G.time; return impact(A, B, p, v); };
  W.reset = () => { pairs.clear(); for (const a of out) { a.aside = 0; if (a.body) a.body.knock = null; } out.clear(); W.last = null; };
  return W;
}
