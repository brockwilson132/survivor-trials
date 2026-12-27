// The stroke itself, as it is seen: the hand and the weapon travel one path, that path is what cuts, and whatever stands in its way stops it.
import * as THREE from 'three';
import { bite } from './combat-ways.js';
const V = () => new THREE.Vector3(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const COCKED = 2.0, SWEEP = 3.15, MEET = .62; // radians the weapon is drawn back, how far it goes round, and when (0 to 1) it reaches what it was meant for
// Where a stroke comes from, as right, up, back. side -1 is the backhand.
const FROM = { high: s => [.38 * s, 1, .15], mid: s => [s, .42, .1], low: s => [.85 * s, .62, .1], finish: () => [.12, 1, .1] };
/** hand: 'right', or 'left' for the weapon in the other hand. Everything is worked out for a right hand and mirrored. */
export function createBlow(G, sideOf = 'right') {
  const LEFT = sideOf === 'left', KEY = LEFT ? '_blowL' : '_blow', OUT = LEFT ? 'blowL' : 'blow', UP = LEFT ? 6 : 13, mx = v => { if (LEFT) v.x = -v.x; return v; };
  const T = V(), S = V(), F = V(), D = V(), hand = V(), rod = V(), base = V(), tip = V(), p = V(), inv = new THREE.Matrix4(), PTS = [.15, .35, .55, .75, .9, 1], W = {};
  /** Metres from the middle of somebody at which their weapon, in a stretched arm, touches the middle of somebody else. */
  W.reach = r => .66 + (r.held[sideOf]?.def?.reach ?? .1);
  const slot = r => r[KEY] ||= { on: false, u: 0, w: 0, to: V(), hand: V(), rod: V(), pole: V(), a: V(), b: V(), pts: PTS.map(V), has: false, dir: V(), oh: V(), or: V(), anew: true };
  /** Draws back for a stroke at a point in the world. k: how far drawn, 0 to 1. */
  W.draw = (r, x, y, z, line, side, k) => { const b = slot(r); if (!b.on || b.guard || b.going || b.line !== line || b.side !== side) b.anew = true; b.on = true; b.guard = false; b.u = 0; b.going = b.done = b.stop = false; b.has = false; b.line = line; b.side = side; b.to.set(x, y, z); b.want = ss(0, .8, k); };
  /** Lets the stroke go. */
  W.go = (r, secs) => { const b = slot(r); b.going = true; b.u = 0; b.secs = secs; b.want = 1; b.met = null; };
  /** Holds the weapon across the way of another one, whose grip and tip are at A and B in the world. skill: how fast the hands follow it. */
  W.guard = (r, A, B, skill) => { const b = slot(r); if (!b.guard) { b.fresh = b.w < .05; b.jolt = 0; } b.on = b.guard = true; b.going = false; b.want = 1; b.a.copy(A); b.b.copy(B); b.skill = skill; };
  W.lower = r => { const b = r[KEY]; if (b?.guard) { b.guard = false; b.want = 0; } };
  /** A guard that was struck gives. */
  W.jolt = (r, k) => { if (r[KEY]) r[KEY].jolt = Math.min(.16, .05 + k * .12); };
  W.off = r => { const b = r[KEY]; if (b) { b.on = b.going = b.guard = false; b.want = 0; } };
  /** Before the body moves: where the hand and the weapon belong now. */
  W.pose = (r, body, dt) => { const b = r[KEY]; if (!b) return; if (!b.on || body.rag || !(r.mind.fight)) b.want = 0; b.w += cl(b.want - b.w, -dt * 4.5, dt * 9); if (b.w <= .002 && !b.want) { b.w = 0; b.on = false; body[OUT] = null; return; }
    if (b.going) { const v = dt / b.secs; b.u = cl(b.stop ? b.u - v * .55 : b.u + v * (b.met ? .55 : 1)); /* turned aside it springs back, in flesh it drags */ if (b.stop && (b.back -= dt) < 0 || b.u >= 1) b.want = 0; }
    if (!b.want && !b.going) { body[OUT] = b; return; }
    if (b.guard) { cover(r, body, b, dt); return; }
    body.root.updateMatrixWorld(true); mx(T.copy(b.to).applyMatrix4(inv.copy(body.root.matrixWorld).invert())); const L = r.held[sideOf]?.def?.reach ?? .1, arm = body.rig.armL * .97, fist = !r.held[sideOf], at = bite(r.held[sideOf]?.def?.id), thrust = fist || b.line === 'thrust'; mx(S.copy(body.rig.p[UP])); const far = arm + L * (thrust ? .97 : at), flat = Math.hypot(T.x - S.x, T.z - S.z), dip = Math.sqrt(Math.max(0, far * far - flat * flat)); T.y = cl(T.y, S.y - dip, S.y + dip); // a knife does not reach for the shins
    F.subVectors(T, S); const dist = F.length() || 1; F.divideScalar(dist); const out = cl(dist - L * (thrust ? .97 : at), .2, arm), e = ss(0, 1, b.u);
    if (fist) { // a punch goes from the chin to where it is meant for and straight back; one from the side goes round, one from below comes up
      const s = b.u < MEET ? Math.pow(ss(0, MEET, b.u), .8) : 1 - .85 * ss(MEET + .06, 1, b.u), k = Math.sin(s * Math.PI), cock = b.going ? 0 : b.want; hand.set(S.x * .85, S.y - .05, S.z - .22 + .14 * cock); p.copy(S).addScaledVector(F, Math.min(arm, dist - .05)); hand.lerp(p, s); if (b.line === 'mid') { hand.x += .20 * k; hand.z -= .03 * k; } else if (b.line === 'low') hand.y -= .16 * k; rod.set(-.35, .9, .1).lerp(D.set(b.line === 'mid' ? -.2 : -.9, .4, 0), s).normalize(); }
    else if (thrust) { const s = b.u < MEET ? ss(0, MEET, b.u) : 1 - .7 * ss(MEET + .1, 1, b.u); hand.copy(S).addScaledVector(F, .10 + (out - .10) * s); hand.y -= .16 * (1 - s); hand.x += .06 * (1 - s); rod.subVectors(T, hand).normalize(); }
    else { const a = COCKED - SWEEP * e, c = Math.cos(a), s = Math.sin(a), f = (FROM[b.line] || FROM.mid)(b.side); D.set(f[0], f[1], f[2]); D.addScaledVector(F, -D.dot(F)); if (!b.anew) D.addScaledVector(p.copy(b.dir).addScaledVector(F, -b.dir.dot(F)), .5); /* somebody right on the way of the stroke must not turn it over */ b.dir.copy(D.normalize()); rod.copy(F).multiplyScalar(c).addScaledVector(D, s); hand.copy(S).addScaledVector(F, out * (.56 + .44 * Math.max(-.3, c))).addScaledVector(D, .33 * s * (s < 0 ? .8 : 1)); hand.z = Math.min(hand.z, -.06 - .12 * cl(1 - Math.abs(hand.x) / .3)); }
    b.pole.set(b.side < 0 && !thrust ? .12 : .75, -.9, thrust ? .5 : -.1); mx(hand); mx(rod); if (b.anew) { b.anew = false; if (b.w > .1) { b.oh.subVectors(b.hand, hand); b.or.subVectors(b.rod, rod); } else { b.oh.set(0, 0, 0); b.or.set(0, 0, 0); } } /* the next stroke begins where the last one ended */ const fade = Math.exp(-dt * 11), left = b.going ? cl(1 - b.u / (MEET * .7)) : 1; b.oh.multiplyScalar(fade); b.or.multiplyScalar(fade); b.hand.copy(hand).addScaledVector(b.oh, left); b.rod.copy(rod).addScaledVector(b.or, left).normalize(); mx(b.pole); body[OUT] = b; };
  function cover(r, body, b, dt) { body.root.updateMatrixWorld(true); inv.copy(body.root.matrixWorld).invert(); mx(T.copy(b.a).applyMatrix4(inv)); mx(p.copy(b.b).applyMatrix4(inv)); D.subVectors(p, T).normalize(); T.lerp(p, .68); mx(S.copy(body.rig.p[UP])); base.set(0, S.y - .12, 0); const L = r.held[sideOf]?.def?.reach ?? .1, arm = body.rig.armL * .94;
    F.subVectors(T, base); const far = F.length() || 1; F.divideScalar(far); T.copy(base).addScaledVector(F, Math.min(.46, Math.max(.26, far * .6))); T.z = Math.min(T.z, -.24); rod.crossVectors(D, F); if (rod.lengthSq() < .04) rod.set(-.8, .5, -.2); rod.normalize(); if (rod.y < 0 || Math.abs(rod.y) < .15 && rod.x > 0) rod.negate(); rod.z -= .18; rod.normalize(); // the point stays up, across the way it comes
    hand.copy(T).addScaledVector(rod, -Math.min(.42, L * .55)); hand.y = Math.max(hand.y, S.y - .55); p.subVectors(hand, S); if (p.length() > arm) hand.copy(S).add(p.setLength(arm)); hand.z = Math.min(hand.z, -.16) + b.jolt; b.jolt *= Math.exp(-dt * 11);
    mx(hand); mx(rod); const k = b.fresh ? 1 : 1 - Math.exp(-dt * (7 + 13 * b.skill)); b.fresh = false; b.hand.lerp(hand, k); b.rod.lerp(rod, k).normalize(); mx(b.pole.set(.7, -.9, 0)); body[OUT] = b; }
  /** After the body moved: what the weapon went through on the way. Calls hit(result) once. */
  W.sweep = (r, body, speed, hit, only) => { const b = r[KEY]; if (!b?.going || b.done) { if (b) b.has = false; return; } body.tip(sideOf, tip); base.setFromMatrixPosition(body.grip[sideOf].matrixWorld); const armed = !!r.held[sideOf]; if (!armed) tip.sub(base).setLength(.06).add(base);
    if (b.has && b.u > .2) for (let i = PTS.length - 1; i >= 0; i--) { p.lerpVectors(base, tip, PTS[i]); const o = G.combat.strike({ target: only, attacker: r, item: r.held[sideOf] || null, from: b.pts[i], to: p, vel: speed, line: b.line, blade: armed ? [base, tip] : null, amount: armed ? undefined : .10 + .12 * r.looks.muscle }); if (!o) continue; b.done = true; if (o.hit) b.met = o; else { b.stop = true; b.back = .16; } hit(o); break; }
    for (let i = 0; i < PTS.length; i++) b.pts[i].lerpVectors(base, tip, PTS[i]); b.has = true; };
  return W;
}
