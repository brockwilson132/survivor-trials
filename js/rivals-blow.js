// The stroke itself, as it is seen: the hand and the weapon travel one path, that path is what cuts, and whatever stands in its way stops it.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const COCKED = 2.0, SWEEP = 3.15, MEET = .62; // radians the weapon is drawn back, how far it goes round, and when (0 to 1) it reaches what it was meant for
// Where a stroke comes from, as right, up, back. side -1 is the backhand.
const FROM = { high: s => [.38 * s, 1, .15], mid: s => [s, .42, .1], low: s => [.85 * s, .62, .1], finish: () => [.12, 1, .1] };
export function createBlow(G) {
  const T = V(), S = V(), F = V(), D = V(), hand = V(), rod = V(), base = V(), tip = V(), p = V(), inv = new THREE.Matrix4(), PTS = [.38, .72, 1], W = {};
  /** Metres from the middle of somebody at which their weapon, in a stretched arm, touches the middle of somebody else. */
  W.reach = r => .66 + (r.held.right?.def?.reach ?? .1);
  const slot = r => r._blow ||= { on: false, u: 0, w: 0, to: V(), hand: V(), rod: V(), pole: V(), pts: PTS.map(V), has: false };
  /** Draws back for a stroke at a point in the world. k: how far drawn, 0 to 1. */
  W.draw = (r, x, y, z, line, side, k) => { const b = slot(r); b.on = true; b.u = 0; b.going = b.done = b.stop = false; b.has = false; b.line = line; b.side = side; b.to.set(x, y, z); b.want = ss(0, .8, k); };
  /** Lets the stroke go. */
  W.go = (r, secs) => { const b = slot(r); b.going = true; b.u = 0; b.secs = secs; b.want = 1; b.met = null; };
  W.off = r => { const b = r._blow; if (b) { b.on = b.going = false; b.want = 0; } };
  /** Before the body moves: where the hand and the weapon belong now. */
  W.pose = (r, body, dt) => { const b = r._blow; if (!b) return; if (!b.on || body.rag || !(r.mind.fight)) b.want = 0; b.w += cl(b.want - b.w, -dt * 4.5, dt * 9); if (b.w <= .002 && !b.want) { b.w = 0; b.on = false; body.blow = null; return; }
    if (b.going) { const v = dt / b.secs; b.u = cl(b.stop ? b.u - v * .55 : b.u + v * (b.met ? .55 : 1)); /* turned aside it springs back, in flesh it drags */ if (b.stop && (b.back -= dt) < 0 || b.u >= 1) b.want = 0; }
    if (!b.want && !b.going) { body.blow = b; return; }
    body.root.updateMatrixWorld(true); T.copy(b.to).applyMatrix4(inv.copy(body.root.matrixWorld).invert()); const L = r.held.right?.def?.reach ?? .1, arm = body.rig.armL * .97, thrust = b.line === 'thrust'; S.copy(body.rig.p[13]); const far = arm + L * (thrust ? .97 : .8), flat = Math.hypot(T.x - S.x, T.z - S.z), dip = Math.sqrt(Math.max(0, far * far - flat * flat)); T.y = cl(T.y, S.y - dip, S.y + dip); // a knife does not reach for the shins
    F.subVectors(T, S); const dist = F.length() || 1; F.divideScalar(dist); const out = cl(dist - L * (thrust ? .97 : .8), .2, arm), e = ss(0, 1, b.u);
    if (thrust) { const s = b.u < MEET ? ss(0, MEET, b.u) : 1 - .7 * ss(MEET + .1, 1, b.u); hand.copy(S).addScaledVector(F, .10 + (out - .10) * s); hand.y -= .16 * (1 - s); hand.x += .06 * (1 - s); rod.subVectors(T, hand).normalize(); }
    else { const a = COCKED - SWEEP * e, c = Math.cos(a), s = Math.sin(a), f = (FROM[b.line] || FROM.mid)(b.side); D.set(f[0], f[1], f[2]); D.addScaledVector(F, -D.dot(F)).normalize(); rod.copy(F).multiplyScalar(c).addScaledVector(D, s); hand.copy(S).addScaledVector(F, out * (.56 + .44 * Math.max(-.3, c))).addScaledVector(D, .33 * s * (s < 0 ? .8 : 1)); hand.z = Math.min(hand.z, -.06 - .12 * cl(1 - Math.abs(hand.x) / .3)); }
    b.pole.set(b.side < 0 && !thrust ? .12 : .75, -.9, thrust ? .5 : -.1); b.hand.copy(hand); b.rod.copy(rod); body.blow = b; };
  /** After the body moved: what the weapon went through on the way. Calls hit(result) once. */
  W.sweep = (r, body, speed, hit) => { const b = r._blow; if (!b?.going || b.done) { if (b) b.has = false; return; } body.tip('right', tip); base.setFromMatrixPosition(body.grip.right.matrixWorld); const armed = !!r.held.right; if (!armed) tip.sub(base).setLength(.06).add(base);
    if (b.has && b.u > .2) for (let i = PTS.length - 1; i >= 0; i--) { p.lerpVectors(base, tip, PTS[i]); const o = G.combat.strike({ attacker: r, item: r.held.right || null, from: b.pts[i], to: p, vel: speed, line: b.line, blade: armed ? [base, tip] : null, amount: armed ? undefined : .10 + .12 * r.looks.muscle }); if (!o) continue; b.done = true; if (o.hit) b.met = o; else { b.stop = true; b.back = .16; } hit(o); break; }
    for (let i = 0; i < PTS.length; i++) b.pts[i].lerpVectors(base, tip, PTS[i]); b.has = true; };
  return W;
}
