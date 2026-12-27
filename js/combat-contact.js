// What a body does to the player's weapon: it stops there. The blade bites in as far as the blow was worth, the hand feels the rest,
// and whoever is in the way is shoved along. Nothing is swung through anybody, unless the arm goes on so far that holding it back would feel worse.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, FX = new THREE.Vector3(0, 0, -1);
const BEND = 1.35, SHIFT = .32, FAR = .55; // how far the weapon may turn (radians), how far a point may be pushed in or a blade stay behind the hand (metres) before it slips past
export function createContact(G) {
  const K = { left: null, right: null }, W = { K }, wp = V(), wq = new THREE.Quaternion(), rq = new THREE.Quaternion(), rr = new THREE.Quaternion(), tq = new THREE.Quaternion(), ax = V(), tax = V(), o = V(), to = V(), P = V(), q = V(), r = V(), c = V(), inv = new THREE.Matrix4(), g0 = V(), g1 = V(), gq = new THREE.Quaternion();
  /** Can the weapon go from where it is held to where the hand would have it without passing through them? */
  const clear = (k, s, h) => { if (k.a?.alive === false || !G.combat.hitActor) return true; for (let i = 1; i <= 8; i++) { const f = i / 8; gq.copy(wq).slerp(tq, f); g1.copy(FX).applyQuaternion(gq); g0.copy(h.tp).applyMatrix4(G.rig.matrixWorld).lerp(wp, 1 - f).addScaledVector(g1, .05 - h.gripT); const L = s.tip - .05, x = G.combat.hitActor(k.a, g0, g1, L); if (x && L - x.dist > Math.min(.05, s.tip * .12)) return false; } return true; };
  /** The weapon in this hand has met something. node: what it is fixed to, point: where, n: the way back out, allow: how deep it goes, pierce: point first, max: seconds it can last. */
  W.meet = (side, h, a, node, point, n, allow, pierce, max = 9, steel = false) => { node.updateWorldMatrix(true, false); K[side] = { item: h.item, a, node, p: node.worldToLocal(point.clone()), n: n.clone().normalize(), allow, pierce, max, steel, t: 0, buzz: 0 }; };
  W.off = side => { K[side] = null; };
  W.on = (side, a) => !!K[side] && K[side].a === a;
  /** Called by the hands after they moved the weapon towards the controller. Changes h.p and h.q, which are in play space. */
  W.hold = (side, h, dt) => {
    const k = K[side]; if (!k) return; const s = h.shape; k.t += dt; if (k.item !== h.item || h.stuck || k.t > k.max) { K[side] = null; return; } if (k.a?.alive === false && k.max > k.t + .2) k.max = k.t + .2; // the dead fall off it
    const rig = G.rig; rig.getWorldQuaternion(rq); k.node.updateWorldMatrix(true, false); P.copy(k.p).applyMatrix4(k.node.matrixWorld);
    tq.copy(rq).multiply(h.tq); tax.copy(FX).applyQuaternion(tq); to.copy(h.tp).applyMatrix4(rig.matrixWorld).addScaledVector(tax, -h.gripT); // where the hand would have it
    wp.copy(h.p).applyMatrix4(rig.matrixWorld); wq.copy(rq).multiply(h.q); let push = 0;
    if (k.pierce) { ax.copy(FX).applyQuaternion(wq); const want = q.copy(to).addScaledVector(tax, s.tip).sub(P).dot(ax), side2 = r.copy(P).sub(to); side2.addScaledVector(tax, -side2.dot(tax)); if (want < (k.t < .16 ? -.10 : -.02) /* they reel from the stab for a moment, and the point goes after them */ || side2.length() > .3 && clear(k, s, h)) { K[side] = null; return; } const deep = q.copy(wp).addScaledVector(ax, s.tip - h.gripT).sub(P).dot(ax) - k.allow; push = Math.max(0, want - k.allow); if (deep > 0) { if (deep > SHIFT) { K[side] = null; return; } wp.addScaledVector(ax, -deep); h.v.multiplyScalar(.4); } }
    else { const ts = r.subVectors(P, to).dot(tax), td = q.copy(to).addScaledVector(tax, cl(ts, 0, s.tip)).sub(P).dot(k.n); if ((td > .03 || ts > s.tip + .10 || ts < -.12) && clear(k, s, h)) { K[side] = null; return; } push = Math.max(0, -td - k.allow);
      const deep = k.allow + .03, len = s.tip - .05; for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < 3; i++) { ax.copy(FX).applyQuaternion(wq); o.copy(wp).addScaledVector(ax, -h.gripT); const u = cl(r.subVectors(P, o).dot(ax), 0, s.tip), far = -k.allow - q.copy(o).addScaledVector(ax, u).sub(P).dot(k.n); if (far <= .002) break; h.w.multiplyScalar(.3); h.v.multiplyScalar(.7);
          r.copy(ax).multiplyScalar(u - h.gripT); const lever = Math.abs(u - h.gripT); let rest = far; if (lever > .1 && ax.angleTo(tax) < BEND) { c.crossVectors(r, k.n); const l = c.length() / lever; if (l > .2) { const an = Math.min(far / (lever * l), .5); rr.setFromAxisAngle(c.normalize(), an); wq.premultiply(rr); rest = 0; } } if (rest) { wp.addScaledVector(k.n, rest); break; } }
        // it may rest on an arm and still turn into the chest behind it: then it is the chest that holds it
        const x = k.a?.alive !== false && !k.steel && G.combat.hitActor(k.a, g0.copy(wp).addScaledVector(ax, .05 - h.gripT).addScaledVector(k.n, deep), ax, len); if (!x || len - x.dist < .04) break; const nd = k.a.body?.parts?.[x.part]; if (nd) { k.node = nd; nd.updateWorldMatrix(true, false); } P.copy(x.point); k.p.copy(k.node.worldToLocal(g1.copy(P))); }
      if (q.copy(h.tp).applyMatrix4(rig.matrixWorld).distanceTo(wp) > FAR) { K[side] = null; return; } }
    h.p.copy(wp).applyMatrix4(inv.copy(rig.matrixWorld).invert()); h.q.copy(rq).invert().multiply(wq).normalize();
    // the arm that goes on pushing is felt, and moves whoever is in its way
    if (push > .04) { if ((k.buzz -= dt) < 0) { k.buzz = .05; G.input.hands[side].pulse(cl(.12 + push * .8, 0, .6), 30); } if (k.a?.pos && !k.steel && k.a.alive !== false) { q.copy(k.pierce ? ax : k.n).multiplyScalar(k.pierce ? 1 : -1).setY(0); (k.a.push ||= V()).addScaledVector(q, Math.min(.5, push) * 14 * dt); if (k.a.push.length() > 1.6) k.a.push.setLength(1.6); } } };
  W.reset = () => { K.left = K.right = null; };
  return W;
}
