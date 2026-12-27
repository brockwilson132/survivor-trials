// Turns a pose vector into bone transforms (body space), and runs the ragdoll and hit tests on the same skeleton.
import * as THREE from 'three';
import { BONES, PARENT, ARM_ANGLE } from './bodies-sculpt.js';
import { I } from './bodies-poses.js';
const V = THREE.Vector3, Q = THREE.Quaternion, n = BONES.length, B = Object.fromEntries(BONES.map((b, i) => [b, i]));
const { min, max, abs, sqrt, sin, cos, hypot } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const pool = Array.from({ length: 64 }, () => new V()); let pi = 0; const nv = () => pool[pi = pi + 1 & 63].set(0, 0, 0);
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), a = new V(), b = new V(), c = new V(), d = new V(), e = new V(), f = new V(), g = new V(), q1 = new Q(), q2 = new Q(), q3 = new Q(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
const basis = (out, x, z) => { // rotation whose columns are x, z cross x, z
  c.crossVectors(z, x); return out.setFromRotationMatrix(m1.makeBasis(x, c, z)); };
export const PARTS = { hips: 'belly', spine: 'belly', chest: 'chest', neck: 'neck', head: 'head', clavL: 'chest', uarmL: 'armL', farmL: 'armL', handL: 'handL', fingL: 'handL', tipL: 'handL', thumbL: 'handL', clavR: 'chest', uarmR: 'armR', farmR: 'armR', handR: 'handR', fingR: 'handR', tipR: 'handR', thumbR: 'handR', thighL: 'legL', shinL: 'legL', footL: 'footL', toeL: 'footL', thighR: 'legR', shinR: 'legR', footR: 'footR', toeR: 'footR' };
export class Rig {
  constructor(S) {
    this.S = S; this.J = BONES.map(k => new V(...S.J[k])); this.p = BONES.map(() => new V()); this.q = BONES.map(() => new Q()); this.tex = new Float32Array(n * 16); this.legL = S.hp[1] - S.an[1]; this.armL = S.ul + S.fl;
    // Rest frames of the arms and legs: along the limb, and the hinge axis.
    this.rest = {}; for (const s of [1, -1]) { const dir = new V(sin(ARM_ANGLE) * s, -cos(ARM_ANGLE), 0), nn = new V().crossVectors(dir, new V(0, 0, -1)).normalize(); this.rest['a' + s] = basis(new Q(), dir, nn).invert(); this.rest['h' + s] = this.handQ(new Q(), dir, new V(0, 0, -1), s).invert(); }
    this.rest.l = basis(new Q(), new V(0, -1, 0), new V(-1, 0, 0)).invert(); this.lk = { yaw: 0, pitch: 0 }; this.reset();
  }
  handQ(out, fingers, thumb, s) { a.copy(fingers).normalize(); b.copy(thumb).addScaledVector(a, -b.dot(a)); if (b.lengthSq() < 1e-6) b.set(0, 1, 0).addScaledVector(a, -a.y); b.normalize(); return basis(out, a, b); }
  reset() { for (let i = 0; i < n; i++) { this.p[i].copy(this.J[i]); this.q[i].identity(); } }
  // Limb with two bones. Writes both rotations and the middle joint, returns nothing.
  limb(i0, i1, i2, target, pole, l1, l2, rest) {
    const s = this.p[i0]; d.subVectors(target, s); let L = d.length(); const mx = (l1 + l2) * .9985; if (L < 1e-4) { d.set(0, -1, 0); L = .01; } else d.divideScalar(L); L = cl(L, abs(l1 - l2) + .02, mx);
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = sqrt(max(0, l1 * l1 - x * x)); e.copy(pole).addScaledVector(d, -pole.dot(d)); if (e.lengthSq() < 1e-6) e.set(0, 0, -1).addScaledVector(d, d.z); e.normalize();
    f.crossVectors(d, e).negate(); const hinge = f.normalize(); this.p[i1].copy(s).addScaledVector(d, x).addScaledVector(e, h); this.p[i2].copy(s).addScaledVector(d, L);
    a.subVectors(this.p[i1], s).normalize(); basis(this.q[i0], a, g.copy(hinge)).multiply(rest); a.subVectors(this.p[i2], this.p[i1]).normalize(); basis(this.q[i1], a, g).multiply(rest);
  }
  // v: pose vector. o: { lookYaw, lookPitch, aimPitch, aimYaw, gy(x,z) ground offset in body space or null, twoLen }
  solve(v, o) {
    const { S, J, p, q, legL, armL } = this, H = S.H, rh = J[0];
    let dl = 0, dr = 0, low = 0; const W = v[I.gnd]; if (o.gy && W > .01) { dr = cl(o.gy(v[I.RF] * 1, -v[I.RF + 2] * legL), -.42, .5) * W; dl = cl(o.gy(-v[I.LF], -v[I.LF + 2] * legL), -.42, .5) * W; low = min(dl, dr, 0) + max(0, min(dl, dr)); this.gl = (this.gl ?? dl) + (dl - (this.gl ?? dl)) * o.k; this.gr = (this.gr ?? dr) + (dr - (this.gr ?? dr)) * o.k; this.gh = (this.gh ?? low) + (low - (this.gh ?? low)) * o.k; dl = this.gl; dr = this.gr; low = this.gh; }
    p[0].set(rh.x + v[I.hx], rh.y + v[I.hy] * legL + low, rh.z - v[I.hf] * legL);
    q[0].setFromAxisAngle(Y, v[I.hw] + o.aimYaw * .35 * v[I.aim]).multiply(q1.setFromAxisAngle(X, -v[I.hp])).multiply(q1.setFromAxisAngle(Z, -v[I.hr]));
    const bend = (i, par, k) => { q[i].copy(q[par]); if (v[I.aim]) { q1.setFromAxisAngle(X, o.aimPitch * .42 * v[I.aim]); q[i].premultiply(q1); q1.setFromAxisAngle(Y, o.aimYaw * .32 * v[I.aim]); q[i].premultiply(q1); } q[i].multiply(q1.setFromAxisAngle(Y, v[I.sw] * k)).multiply(q1.setFromAxisAngle(X, -v[I.sp] * k)).multiply(q1.setFromAxisAngle(Z, -v[I.sr] * k)); };
    const link = (i, par) => p[i].subVectors(J[i], J[par]).applyQuaternion(q[par]).add(p[par]);
    link(1, 0); bend(1, 0, .45); link(2, 1); bend(2, 1, .55); link(3, 2);
    const hy = v[I.dw] + o.lookYaw, hp = -v[I.dp] + o.lookPitch; q2.setFromAxisAngle(Y, hy * .4).multiply(q1.setFromAxisAngle(X, hp * .4)); q[3].copy(q[2]).multiply(q2); link(4, 3); q2.setFromAxisAngle(Y, hy * .6).multiply(q1.setFromAxisAngle(X, hp * .6)).multiply(q1.setFromAxisAngle(Z, -v[I.dr])); q[4].copy(q[3]).multiply(q2);
    for (const s of [1, -1]) this.arm(s, v, o);
    for (const s of [1, -1]) { const R = s > 0, F = R ? I.RF : I.LF, th = R ? 23 : 19, off = R ? dr : dl; link(th, 0); const pit = v[F + 3], yaw = -v[F + 4] * s, foot = R ? 25 : 21, sl = o.slope ? (R ? o.sr : o.sl) || 0 : 0;
      q3.setFromAxisAngle(Y, yaw).multiply(q1.setFromAxisAngle(X, -pit - sl)); const toe = cl(pit, 0, .8);
      // The foot turns about the ball when the heel lifts.
      a.subVectors(J[foot], J[foot + 1]); b.copy(a).applyQuaternion(q3); const t = this.t ||= new V(); t.set(v[F] * s, v[F + 1] + J[foot].y + off, -v[F + 2] * legL + J[foot].z); if (pit > 0 && W > .2) t.y += (b.y - a.y) * min(1, W * 1.2), t.z += (b.z - a.z) * .6 * W; const K = R ? I.RK : I.LK; this.pole ||= new V(); this.pole.set(v[K] * s - sin(yaw) * .4, v[K + 1], -v[K + 2]).applyQuaternion(q1.setFromAxisAngle(Y, v[I.hw] * .5));
      const lt = J[th].y - J[th + 1].y, lsn = J[th + 1].distanceTo(J[foot]); this.limb(th, th + 1, foot, t, this.pole, J[th].distanceTo(J[th + 1]), lsn, this.rest.l); void lt; q[foot].copy(q3); link(foot + 1, foot); q[foot + 1].copy(q3).multiply(q1.setFromAxisAngle(X, toe * .8)); }
    this.write();
  }
  arm(s, v, o) {
    const { S, J, p, q, armL } = this, R = s > 0, cl0 = R ? 12 : 5, H = R ? I.RH : I.LH, E = R ? I.RE : I.LE, T = R ? I.RT : I.LT, up = R ? 13 : 6, fo = up + 1, ha = up + 2; const t = this.t ||= new V(), pole = this.pole ||= new V(), rod = this.rod ||= new V();
    const hx = v[H], hh = v[H + 1], hf = v[H + 2], raise = ss(-.2, .9, hh) * .38 + v[I.shr] * .16, fw = ss(.5, 1, hf) * .22 - ss(0, .5, -hf) * .2;
    p[cl0].subVectors(J[cl0], J[2]).applyQuaternion(q[2]).add(p[2]); q[cl0].copy(q[2]).multiply(q1.setFromAxisAngle(Z, raise * s)).multiply(q1.setFromAxisAngle(Y, fw * s)); p[up].subVectors(J[up], J[cl0]).applyQuaternion(q[cl0]).add(p[cl0]);
    b.subVectors(J[up], J[2]).applyQuaternion(q[2]).add(p[2]); t.set(hx * s, hh, -hf).multiplyScalar(armL).applyQuaternion(q[2]).add(b); rod.set(v[T] * s, v[T + 1], -v[T + 2]).applyQuaternion(q[2]).normalize();
    if (!R && v[I.two] > .01) { this.gripQ(1, q3); this.gripP(1, e); const want = o.blow && (o.twoLen || 0) > .4 ? o.twoLen + (-.40 - o.twoLen) * o.blow.w /* a long shaft is guided by the hand in front */ : o.twoLen || .22; d.set(0, 0, 1).applyQuaternion(q3); c.subVectors(p[up], e); const near = c.dot(d), room = Math.sqrt(Math.max(0, (armL * .96) ** 2 - c.lengthSq() + near * near)); /* where the shaft is out of reach the hand slides along it */ const at = cl(want, near - room, near + room); this.slid = this.slid === undefined || v[I.two] < .05 ? at : this.slid + (at - this.slid) * o.k; d.multiplyScalar(this.slid).add(e); d.addScaledVector(c.set(0, 1, 0).applyQuaternion(q3), S.hl * .55); t.lerp(d, v[I.two]); rod.lerp(c.set(0, 0, -1).applyQuaternion(q3), v[I.two]).normalize(); }
    if (o.reach && o.reach[R ? 'r' : 'l']) t.lerp(o.reach[R ? 'r' : 'l'], o.reach.w);
    const B = R ? o.blow : o.blowL; if (B) { t.lerp(B.hand, B.w); rod.lerp(B.rod, B.w).normalize(); } // a stroke in the air goes where it was aimed
    const kn = o.knock?.[R ? 'right' : 'left']; if (kn?.on) { t.add(kn.x); const l = kn.th.length(); if (l > 1e-4) rod.applyQuaternion(q1.setFromAxisAngle(c.copy(kn.th).divideScalar(l), l)); } // their weapon was knocked aside (combat-bind.js)
    const pw = o.palm?.w || 0; if (pw) t.lerp(R ? o.palm.r : o.palm.l, pw); // flat on the ground
    // Keep hands out of the chest.
    pole.set(v[E] * s, v[E + 1], -v[E + 2]); if (B) pole.lerp(B.pole, B.w); pole.applyQuaternion(q[2]); const hd = o.reach?.f && !R ? o.reach.w : 0; if (hd) pole.lerp(o.reach.pole, hd); this.limb(up, fo, ha, t, pole, S.ul, S.fl, this.rest['a' + s]);
    a.subVectors(p[ha], p[fo]).normalize(); const fd = this.fd ||= new V(), k = a.dot(rod); fd.copy(a); if (abs(k) > .25) { fd.addScaledVector(rod, -(k - Math.sign(k) * .25)).normalize(); } if (hd) { fd.lerp(o.reach.f, hd).normalize(); rod.lerp(o.reach.rod, hd); } if (pw) { fd.lerp(d.set(-.12 * s, 0, -1), pw).normalize(); rod.lerp(d.set(-s, 0, -.1), pw); } this.handQ(q[ha], fd, rod, s).multiply(this.rest['h' + s]);
    // Share the twist with the forearm.
    q2.copy(q[fo]).invert().multiply(q[ha]); const ax = c.set(sin(ARM_ANGLE) * s, -cos(ARM_ANGLE), 0), tw = 2 * Math.atan2(q2.x * ax.x + q2.y * ax.y + q2.z * ax.z, q2.w); let w = tw; if (w > Math.PI) w -= 2 * Math.PI; if (w < -Math.PI) w += 2 * Math.PI; q[fo].multiply(q1.setFromAxisAngle(ax, w * .55));
    this.fingers(s, v[R ? I.RG : I.LG]);
  }
  fingers(s, gr) { const { J, p, q } = this, ha = s > 0 ? 15 : 8, ax = c.set(0, 0, 1); q1.setFromAxisAngle(ax, -gr * 1.35 * s); for (let k = 0; k < 2; k++) { const i = ha + 1 + k, pa = k ? i - 1 : ha; p[i].subVectors(J[i], J[pa]).applyQuaternion(q[pa]).add(p[pa]); if (k) q1.setFromAxisAngle(ax, -gr * 1.75 * s); q[i].copy(q[pa]).multiply(q1); }
    const i = ha + 3; p[i].subVectors(J[i], J[ha]).applyQuaternion(q[ha]).add(p[ha]); q[i].copy(q[ha]).multiply(q1.setFromAxisAngle(d.set(.1 * s, -.95, .25).normalize(), gr * .75 * s)).multiply(q1.setFromAxisAngle(d.set(0, 0, 1), -gr * .45 * s)); }
  // Where a held handle sits: origin in the closed fist, -z towards the thumb, -y the way the knuckles face.
  gripQ(s, out) { const h = s > 0 ? 15 : 8; a.set(sin(ARM_ANGLE) * s, -cos(ARM_ANGLE), 0).applyQuaternion(this.q[h]); b.set(0, 0, -1).applyQuaternion(this.q[h]); c.copy(b).negate(); d.copy(a).negate(); e.crossVectors(d, c); return out.setFromRotationMatrix(m1.makeBasis(e, d, c)); }
  gripP(s, out) { const h = s > 0 ? 15 : 8, S = this.S, r = S.handToRest(-.031 * S.hg, -.090 * S.hg, 0); return out.set(r[0] * s, r[1], r[2]).sub(this.J[h]).applyQuaternion(this.q[h]).add(this.p[h]); }
  write() { const t = this.tex; for (let i = 0; i < n; i++) { const u = this.q[i], r = this.J[i], P = this.p[i], x = u.x, y = u.y, z = u.z, w = u.w, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2, k = i * 16;
    const a0 = 1 - yy - zz, a1 = xy + wz, a2 = xz - wy, b0 = xy - wz, b1 = 1 - xx - zz, b2 = yz + wx, c0 = xz + wy, c1 = yz - wx, c2 = 1 - xx - yy; t[k] = a0; t[k + 1] = a1; t[k + 2] = a2; t[k + 4] = b0; t[k + 5] = b1; t[k + 6] = b2; t[k + 8] = c0; t[k + 9] = c1; t[k + 10] = c2; t[k + 12] = P.x - (a0 * r.x + b0 * r.y + c0 * r.z); t[k + 13] = P.y - (a1 * r.x + b1 * r.y + c1 * r.z); t[k + 14] = P.z - (a2 * r.x + b2 * r.y + c2 * r.z); t[k + 15] = 1; } }
  // Body-space point carried by bone i, from rest space, and back.
  toRest(i, v, out) { return out.copy(v).sub(this.p[i]).applyQuaternion(q1.copy(this.q[i]).invert()).add(this.J[i]); }
  fromRest(i, v, out) { return out.copy(v).sub(this.J[i]).applyQuaternion(this.q[i]).add(this.p[i]); }
}

// --- Hit testing: capsules find the bone, then the ray is traced against the real sculpted surface in that bone's rest space.
export function capsules(S) { const H = S.H, j = k => S.J[k], out = [], A = (bone, p, q, r) => out.push({ i: B[bone], a: new V(...p), b: new V(...q), r, L: hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) }), hs = S.hs, O = S.O;
  A('head', [0, O[1] + .025, O[2] + .005], [0, O[1] - .055, O[2] - .035], .108 * hs); A('neck', j('neck'), j('head'), .070); A('chest', [.055, .735 * H, 0], [-.055, .735 * H, 0], .155 * H / 1.75); A('chest', [.07, .80 * H, .01], [-.07, .80 * H, .01], .10); A('spine', [.045, .63 * H, 0], [-.045, .63 * H, 0], .155 * H / 1.75 + .02 * S.P.fat); A('hips', [.06, .54 * H, 0], [-.06, .54 * H, 0], .150 * H / 1.75);
  for (const s of ['L', 'R']) { const k = s === 'R' ? 1 : -1; A('uarm' + s, j('uarm' + s), j('farm' + s), S.armR[0] + .028); A('farm' + s, j('farm' + s), j('hand' + s), S.armR[2] + .026); const t = S.handToRest(0, -.17 * S.hg, 0); A('hand' + s, j('hand' + s), [t[0] * k, t[1], t[2]], .055); A('thigh' + s, j('thigh' + s), j('shin' + s), S.legR[0] + .03); A('shin' + s, j('shin' + s), j('foot' + s), S.legR[3] + .032); A('foot' + s, [j('foot' + s)[0], .05, .03], [j('toe' + s)[0], .03, j('toe' + s)[2] - .06], .07); } return out; }
const ro = new V(), rd = new V(), P = new V(), U = new V(), W0 = new V(), pa = new V(), pb = new V();
const segRay = (o, dir, A, Bb) => { U.subVectors(Bb, A); W0.subVectors(A, o); const aa = U.dot(U), bb = U.dot(dir), dd = U.dot(W0), ee = dir.dot(W0), den = aa - bb * bb; let s = den > 1e-9 ? cl((bb * ee - dd) / den) : 0, t = max(0, s * bb + ee); if (t === 0) s = cl(-dd / aa); P.copy(A).addScaledVector(U, s).addScaledVector(dir, -t).sub(o); return [P.length(), t]; };
export function hitRig(rig, caps, o, dir, mx, out) { let best = mx, hit = -1; const S = rig.S; for (const C of caps) { rig.fromRest(C.i, C.a, pa); rig.fromRest(C.i, C.b, pb); const [dist, t] = segRay(o, dir, pa, pb); if (dist > C.r || t - C.r > best) continue;
    rig.toRest(C.i, o, ro); rd.copy(dir).applyQuaternion(q1.copy(rig.q[C.i]).invert()); let k = max(0, t - sqrt(max(0, C.r * C.r - dist * dist)) - C.r * .4), end = min(best, t + C.r * 1.4), ok = false; const lim = C.r * 1.12; for (let i = 0; i < 40 && k < end; i++) { P.copy(ro).addScaledVector(rd, k); W0.subVectors(C.b, C.a); const u = cl(P.dot(W0) - C.a.dot(W0), 0, C.L * C.L) / (C.L * C.L || 1), rr = pa.copy(C.a).addScaledVector(W0, u).distanceTo(P); let sd = S.full(P.x, P.y, P.z); if (PARTS[BONES[C.i]].startsWith('hand') || rr > lim) sd = PARTS[BONES[C.i]].startsWith('hand') ? handSd(S, P) : max(sd, rr - lim); if (sd < .0025) { ok = true; break; } k += max(.002, sd * .8); }
    if (ok && k < best) { best = k; hit = C.i; out.rest.copy(P); } }
  if (hit < 0) return -1; out.bone = hit; out.t = best; return best; }
const handSd = (S, P) => { const s = P.x < 0 ? -1 : 1, x = P.x * s - S.wr[0], y = P.y - S.wr[1], z = P.z - S.wr[2], co = cos(ARM_ANGLE), si = sin(ARM_ANGLE), g = S.hg; return S.hand((x * co + y * si) / g, (-x * si + y * co) / g, z / g) * g; };

// --- Ragdoll: 14 points, distance links, simple joint limits. Sleeps for good once still.
const RB = ['head', 'neck', 'uarmL', 'uarmR', 'thighL', 'thighR', 'farmL', 'farmR', 'handL', 'handR', 'shinL', 'shinR', 'footL', 'footR'], RR = [.095, .06, .075, .075, .10, .10, .05, .05, .04, .04, .06, .06, .05, .05], RW = [.8, .6, .5, .5, .45, .45, 1, 1, 1.4, 1.4, .8, .8, 1.1, 1.1];
const LK = [[1, 2], [1, 3], [2, 3], [4, 5], [2, 4], [3, 5], [2, 5], [3, 4], [1, 4], [1, 5], [0, 1], [2, 6], [6, 8], [3, 7], [7, 9], [4, 10], [10, 12], [5, 11], [11, 13]];
export class Ragdoll {
  constructor(rig, mat, vel, impulse, point) { this.rig = rig; this.x = RB.map((k, i) => { const v = rig.p[B[k]].clone(); if (!i) rig.fromRest(4, new V(...rig.S.O), v); return v.applyMatrix4(mat); }); const rest = i => i ? rig.J[B[RB[i]]] : a.set(...rig.S.O); this.len = LK.map(([i, j]) => { const u = rest(i).clone(); return u.distanceTo(rest(j)); }); this.o = this.x.map(v => v.clone()); this.r = RR; this.still = 0; this.time = 0; this.done = false; this.acc = 0;
    const legs = this.x[4].y - this.x[12].y > .6 ? new V(0, 0, -1).transformDirection(mat) : null;
    this.x.forEach((v, i) => { const u = this.o[i]; if (vel) u.addScaledVector(vel, -1 / 60); if (impulse) { const k = point ? Math.exp(-v.distanceToSquared(point) / .16) * .6 + (i < 6 ? .4 : .08) : .4 + .6 * (i < 4 ? 1 : 0); u.addScaledVector(impulse, -k / 60); } if (legs && (i === 10 || i === 11)) u.addScaledVector(legs, -(i === 10 ? 1.5 : 1.15) / 60); else if (legs && i > 3 && i < 6) u.y += .9 / 60; /* the knees give first, and the hips drop */ u.x += (Math.random() - .5) * .004; u.z += (Math.random() - .5) * .004; }); this.minHead = this.x[0].distanceTo(this.x[1]); }
  step(h, G) { const X = this.x, O = this.o, wd = G.world, water = G.water; let mv = 0; this.time += h;
    for (let i = 0; i < 14; i++) { const v = X[i], o = O[i]; a.subVectors(v, o); let ay = -9.8 * (.55 + .45 * ss(0, .5, this.time)), dr = .995; const wl = water ? (water.at?.(v.x, v.z) ?? water.level ?? -99) : -99; if (v.y < wl) { const u = cl((wl - v.y) / .18); ay = -9.8 + 9.8 * 1.04 * u; dr = .94; const fl = water.flow?.(v.x, v.z); if (fl) { a.x += fl.x * h * .06; a.z += (fl.z ?? fl.y ?? 0) * h * .06; } } o.copy(v); const l = a.length(); if (l > .35) a.multiplyScalar(.35 / l); v.addScaledVector(a, dr); v.y += ay * h * h; }
    // Move together with wind-down so the pile settles instead of jittering.
    const tight = 6; for (let it = 0; it < tight; it++) { for (let k = 0; k < LK.length; k++) { const [i, j] = LK[k], u = X[i], v = X[j]; a.subVectors(v, u); const l = a.length() || 1e-5, wi = RW[i], wj = RW[j], c0 = (l - this.len[k]) / l / (wi + wj); u.addScaledVector(a, c0 * wi); v.addScaledVector(a, -c0 * wj); }
      far(X[0], X[2], .21); far(X[0], X[3], .21); far(X[0], X[4], .62); far(X[0], X[5], .62); far(X[10], X[11], .13); far(X[12], X[13], .12); far(X[8], X[4], .16); far(X[9], X[5], .16); for (const [h0, k0, f0] of HN) far(X[h0], X[f0], .34);
      // Knees only fold forwards.
      a.addVectors(X[2], X[3]).sub(X[4]).sub(X[5]); b.subVectors(X[5], X[4]); c.crossVectors(a, b).normalize(); for (const [h0, k0, f0] of HN) { d.addVectors(X[h0], X[f0]).multiplyScalar(.5); const u = e.subVectors(X[k0], d).dot(c); if (u < .015) { X[k0].addScaledVector(c, (.015 - u) * .5); X[h0].addScaledVector(c, -(.015 - u) * .2); X[f0].addScaledVector(c, -(.015 - u) * .3); } }
      if (it % 2) for (let i = 0; i < 14; i++) { const v = X[i], r = this.r[i], g0 = this.gy ? this.gy[i] : 0; if (v.y < g0 + r) v.y = g0 + r; } }
    this.gy ||= new Float32Array(14); for (let i = 0; i < 14; i++) { const v = X[i], o = O[i], r = this.r[i]; if (!this.done && (this.fr = (this.fr | 0) + 1) % 3 === 0 || this.time < .05) { let gy = wd ? (wd.ground ? wd.ground(v.x, v.y, v.z) : wd.height?.(v.x, v.z) ?? 0) : 0; if (!(gy > -500)) gy = wd?.height?.(v.x, v.z) ?? -999; this.gy[i] = gy; }
      if (wd?.collide && i < 6 && this.fr % 4 === 0) { a.copy(v); a.y -= r; const y0 = a.y; if (wd.collide(a, r, r * 2)) { v.x = a.x; v.z = a.z; } void y0; }
      if (v.y < this.gy[i] + r + .004) { if (v.y < this.gy[i] + r) v.y = this.gy[i] + r; o.x += (v.x - o.x) * .55; o.z += (v.z - o.z) * .55; o.y += (v.y - o.y) * .7; } mv = max(mv, v.distanceToSquared(o)); }
    const vs = sqrt(mv) / h; this.still = vs < .16 ? this.still + h : 0; if (this.still > .4 || this.time > 9) this.done = true; else if (this.time > 3) for (let i = 0; i < 14; i++) O[i].lerp(X[i], .15); }
  update(dt, G) { if (this.done) return false; this.acc = min(this.acc + dt, .07); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; this.step(1 / 60, G); } return true; }
  apply(inv) { const R = this.rig, { p, q, J } = R, Lx = this.lx ||= this.x.map(() => new THREE.Vector3()); this.x.forEach((v, i) => Lx[i].copy(v).applyMatrix4(inv)); const [hd, nk, sL, sR, hL, hR] = Lx, up = nv(), rt = nv(), fw = nv();
    const frame = (out, l, r, u0, u1) => { rt.subVectors(r, l).normalize(); up.subVectors(u1, u0); fw.crossVectors(up, rt).normalize(); up.crossVectors(rt, fw).normalize(); fw.negate(); /* z is back */ fw.crossVectors(rt, up); return out.setFromRotationMatrix(m2.makeBasis(rt, up, fw)); };
    const mh = nv().addVectors(hL, hR).multiplyScalar(.5), ms = nv().addVectors(sL, sR).multiplyScalar(.5); frame(q[0], hL, hR, mh, ms); frame(q[2], sL, sR, mh, ms); q[1].copy(q[0]).slerp(q[2], .5); const jm = nv().addVectors(J[19], J[23]).multiplyScalar(.5); p[0].subVectors(J[0], jm).applyQuaternion(q[0]).add(mh); p[1].subVectors(J[1], J[0]).applyQuaternion(q[0]).add(p[0]); const js = nv().addVectors(J[6], J[13]).multiplyScalar(.5); p[2].subVectors(J[2], js).applyQuaternion(q[2]).add(ms); p[3].subVectors(J[3], js).applyQuaternion(q[2]).add(ms);
    // Head: point its up axis from the neck, limit twist by keeping the chest's facing.
    up.subVectors(hd, p[3]).normalize(); q1.setFromUnitVectors(a.set(0, 1, 0).applyQuaternion(q[2]), up); q[4].copy(q[2]).premultiply(q1); q[3].copy(q[2]).slerp(q[4], .5); p[4].subVectors(J[4], J[3]).applyQuaternion(q[3]).add(p[3]);
    for (const s of [1, -1]) { const Rr = s > 0, u = Rr ? 13 : 6, c0 = Rr ? 12 : 5, el = Lx[Rr ? 7 : 6], wr = Lx[Rr ? 9 : 8], S = R.S; q[c0].copy(q[2]); p[c0].subVectors(J[c0], J[2]).applyQuaternion(q[2]).add(p[2]); p[u].copy(Rr ? sR : sL); const po = nv().addVectors(p[u], wr).multiplyScalar(-.5).add(el); if (po.length() < .02) po.set(.3 * s, -.2, 1).applyQuaternion(q[2]); R.limb(u, u + 1, u + 2, wr, po, S.ul, S.fl, R.rest['a' + s]); q[u + 2].copy(q[u + 1]); R.fingers(s, .3);
      const th = Rr ? 23 : 19, kn = Lx[Rr ? 11 : 10], an = Lx[Rr ? 13 : 12]; p[th].copy(Rr ? hR : hL); const kp = nv().addVectors(p[th], an).multiplyScalar(-.5).add(kn); if (kp.length() < .02) kp.set(0, 0, -1).applyQuaternion(q[0]); R.limb(th, th + 1, th + 2, an, kp, J[th].distanceTo(J[th + 1]), J[th + 1].distanceTo(J[th + 2]), R.rest.l); q[th + 2].copy(q[th + 1]).multiply(q1.setFromAxisAngle(X, -.55)).multiply(q1.setFromAxisAngle(Y, -s * .3)); p[th + 3].subVectors(J[th + 3], J[th + 2]).applyQuaternion(q[th + 2]).add(p[th + 2]); q[th + 3].copy(q[th + 2]); }
    R.write(); }
}
const HN = [[4, 10, 12], [5, 11, 13]], far = (u, v, r) => { a.subVectors(v, u); const l = a.length(); if (l < r && l > 1e-5) { const k = (r - l) / l * .5; u.addScaledVector(a, -k); v.addScaledVector(a, k); } };
