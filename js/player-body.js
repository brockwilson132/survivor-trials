// The player's own torso, legs and boots, seen when looking down. The neck hangs from the headset, the spine bends to reach the hips,
// and the feet stay where they were put until the body has moved far enough to need a step.
// Turn it off with G.settings.body = false. Nothing here moves the player or changes what the hands can reach.
import * as THREE from 'three';
import { BONES } from './bodies-sculpt.js';
import { uniformOf } from './uniform.js';
import { geometry, material } from './items-models.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const I = Object.fromEntries(BONES.map((b, i) => [b, i])), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), ONE = new THREE.Vector3(1, 1, 1), LEG = { L: 1, R: 1 }, ARROWS = 6;
export function createBody(G, P) {
  const A = P.actor, B = { shown: false, body: null, shoulder: { left: null, right: null } }, root = V(), eye = V(), neck = V(), hip = V(), hipF = V(), hipG = V(), hang0 = V(), d = V(), t = V(), u = V(), pole = V(), vel = V(), old = V(), at = V(), q = Q(), q1 = Q(), q2 = Q(), hq = Q(), inv = Q(), m = new THREE.Matrix4(), joint = { left: V(), right: V() };
  const foot = s => ({ s, p: V(), from: V(), to: V(), yaw: 0, yaw0: 0, yaw1: 0, t: 1, dur: .3, slope: 0, look: false, free: V(), pit: 0, fpit: 0, ank: V(), kn: V(), w: V() }), F = [foot(-1), foot(1)];
  let looks = null, cloth = null, fitted = null, scale = 1, hipYaw = 0, turn = false, gw = 1, wade = 0, low = 0, tick = 0, clock = 0, kick = 0, floor = 0, floorT = 0, first = true, arrows = null, stuckN = 0, lastBridge = null, deck = 0, roll = 0, belt = null, strap = null; const chest = [V(), V(), V()];
  const ground = (x, y, z) => { const g = G.world?.ground ? G.world.ground(x, y, z) : 0; return g > -500 ? g : null; };

  // ---- having a body at all ----
  function dress() { // follows whoever the player has become
    if (cloth !== uniformOf(G)) { cloth = uniformOf(G); P.hands.look(A.looks); } // sleeves
    if (looks === A.looks && B.body) { if (fitted !== B.body.S) fit(B.body.S); return; } looks = A.looks; if (B.body) { B.body.dispose(); B.body = null; } A.body = null; if (!looks || !G.bodies?.self) return;
    const b = B.body = G.bodies.self({ ...looks, id: A.rosterId || A.spec?.id }); b.root.matrixAutoUpdate = false; b.root.name = 'own body'; b.mesh.renderOrder = -1; G.scene.add(b.root); b.nodes = b.nodes.filter(([o]) => /^(chest|belly|leg|foot)/.test(o.name)); for (const [s, k] of [['L', 'shinL'], ['R', 'shinR']]) { b.parts['shin' + s] = b[k]; b.nodes.push([b[k], I[k]]); }
    fit(b.S); first = true; A.body = face; }
  /** How wide the waist is, so that the belt goes round it. */
  function fit(S) { fitted = S; const y = .545 * S.H, out = (ax, sg) => { let r = .05; for (let i = 0; i < 40; i++) { const k = S.trunk(ax ? 0 : r * sg, y, ax ? r * sg : 0); if (k > -.001) break; r += Math.max(.002, -k * .7); } return r; }; belt = { w: out(0, 1), f: -S.slim(y, -out(1, -1)), b: out(1, 1), y }; sash(S); }
  /** The strap across the chest, cut to the body it lies on, and the three places on it. In the space of the body at rest; the chest bone carries it. */
  function sash(S) { const front = (x, y) => { let z = -.02; for (let i = 0; i < 60; i++) { const k = S.trunk(x, y, z); if (k > -.001) break; z -= Math.max(.002, -k * .7); } return S.slim(y, z) - .014; }, H = S.H, N = 16, pos = [], idx = [], X0 = -.13, X1 = .15, Y0 = .775 * H, Y1 = .60 * H; for (let i = 0; i <= N; i++) { const k = i / N, x = lerp(X0, X1, k), y = lerp(Y0, Y1, k); for (const s of [-1, 1]) { const px = x + s * .013, py = y + s * .021; pos.push(px, py, front(px, py)); } if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (strap) { strap.geometry.dispose(); strap.geometry = g; } else { strap = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: .8, side: THREE.DoubleSide })); strap.name = 'chest strap'; strap.frustumCulled = false; strap.visible = false; G.rig.add(strap); }
    [.3, .52, .74].forEach((k, i) => { const x = lerp(X0, X1, k), y = lerp(Y0, Y1, k); chest[i].set(x, y, front(x, y) - .02); }); }
  /** A stylist's colors on your own clothes and sleeves, or null for the uniform again. */
  B.paint = l => { B.body?.paint?.(l); P.hands.look(A.looks, l); };
  /** Clothes of your own for one evening (a whole uniform, see uniform.js), or null for the uniform again. */
  B.wear = w => { B.body?.wear?.(w); P.hands.look(A.looks, w); };
  // What combat sees as actor.body: only marks, never hit tests or poses.
  const face = { get root() { return B.body?.root; }, wound(part, kind, sev, point, dir) { const b = B.body; if (!b || !(sev > .03) || /^(arm|hand|head|neck)/.test(part)) return null; const L = A.health.wounds, src = L[L.length - 1]; const w = b.wound(part, kind, sev, B.shown ? point : null, dir); if (w && src?.part === part && src.kind === kind) { w.src = src; if (src.stuck && src.stuck.kind !== 'stone') stick(w, dir, src.stuck.kind); const c = b.u.uW.value[w.i]; c.z = b.S.slim(c.y, c.z); w.rest.z = c.z; } return w; } };
  // An arrow or dart that has just gone in stays there until the wound is dressed.
  const pin = []; function stick(w, dir, kind) { const b = B.body; d.copy(dir).normalize().applyQuaternion(q.copy(b.root.quaternion).invert()).applyQuaternion(q1.copy(b.rig.q[w.bone]).invert()); pin.push({ w, kind, d: d.clone() }); if (pin.length > ARROWS) pin.shift(); }
  B.arrows = pin;

  B.reset = () => { first = true; pin.length = 0; stuckN = 0; if (B.body) B.body.reset(); if (arrows) { arrows.count = 0; arrows.visible = false; } low = wade = 0; gw = 1; vel.set(0, 0, 0); tick = 0; if (B.body) for (const s of B.body.u.uStrap.value) s.set(0, 0, 0, 0); hide(); };
  B.init = () => { arrows = new THREE.InstancedMesh(geometry('arrow'), material(1), ARROWS); arrows.count = 0; arrows.visible = false; arrows.frustumCulled = false; arrows.name = 'arrows in the player'; G.scene.add(arrows);
    // Rafts carry planted feet along.
    const M = P.move, ride = M.ride; M.ride = (x, y, z) => { ride(x, y, z); for (const f of F) { f.p.x += x; f.p.y += y; f.p.z += z; f.from.x += x; f.from.y += y; f.from.z += z; f.to.x += x; f.to.y += y; f.to.z += z; } old.x += x; old.y += y; old.z += z; }; };
  function hide() { B.shown = false; if (strap) strap.visible = false; B.shoulder.left = B.shoulder.right = null; if (B.body) B.body.root.visible = false; if (arrows) arrows.visible = false; }
  /** Blood thrown back at the player lands on their clothes. */
  B.stain = k => { const b = B.body; if (!b || !B.shown || k < .06) return; for (let i = 0; i < 1 + k * 4; i++) if (Math.random() < .6) { const r = b.S, y = (.56 + Math.random() * .22) * r.H, x = (Math.random() - .5) * .22; u.set(x, y, -.25); for (let j = 0; j < 12; j++) u.z += Math.max(0, r.trunk(u.x, u.y, u.z)); b.rig.fromRest(I.spine, u, t).applyMatrix4(b.root.matrixWorld); b.splash(t, k * (.4 + Math.random() * .6)); } };

  // ---- feet ----
  const homeOf = (f, out) => { const c = P.crouch, sp = Math.min(1, vel.length()), wide = lerp(.092, .135, c) + (A.down > 0 ? .07 : 0), fore = -.045 + c * (f.s > 0 ? -.10 : .06) * (1 - sp); const cy = Math.cos(hipYaw), sy = Math.sin(hipYaw), r = f.s * wide * scale, k = fore * scale; return out.set(P.pos.x + cy * r - sy * k, P.pos.y, P.pos.z - sy * r - cy * k); };
  function plantAt(f, x, z) { let g = ground(x, P.pos.y + .1, z); if (g === null || Math.abs(g - P.pos.y) > .5) { x = lerp(P.pos.x, x, .45); z = lerp(P.pos.z, z, .45); g = ground(x, P.pos.y + .1, z); if (g === null || Math.abs(g - P.pos.y) > .5) g = P.pos.y; } f.to.set(x, g, z); }
  function snap(f) { homeOf(f, t); plantAt(f, t.x, t.z); f.p.copy(f.to); f.from.copy(f.to); f.yaw = f.yaw0 = f.yaw1 = hipYaw; f.t = 1; f.pit = 0; f.slope = 0; }
  function walk(dt) {
    const v = Math.hypot(vel.x, vel.z), run = v > 3, reach = Math.min(.44, v * .20) + (v > .15 ? .05 : .115) * (1 + P.crouch * .3), dx = v > .05 ? vel.x / v : 0, dz = v > .05 ? vel.z / v : 0; let pick = null, worst = 1;
    for (const f of F) { const o = F[f === F[0] ? 1 : 0]; homeOf(f, at); if (f.t >= 1) { const ex = f.p.x - at.x, ez = f.p.z - at.z, e = Math.hypot(ex, ez), dy = Math.abs(wrap(f.yaw - hipYaw)); if (e > 1.1) { snap(f); continue; } const ready = o.t >= 1 || v > .8 && o.t > (run ? .45 : .72), back = v > .3 ? -(ex * dx + ez * dz) / reach : e / reach, k = Math.max(back, e / (reach * 1.35), dy / .5); if (ready && k > worst) { worst = k; pick = f; } } }
    if (pick) { const f = pick; f.t = 0; f.look = false; f.dur = run ? .24 : cl(.40 - v * .06, .27, .40); f.from.copy(f.p); f.yaw0 = f.yaw; f.yaw1 = hipYaw; homeOf(f, at); plantAt(f, at.x, at.z); }
    for (const f of F) if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.dur); const left = (1 - f.t) * f.dur, a = reach * .82; homeOf(f, at); const x = at.x + vel.x * left + dx * (v > .15 ? a : 0), z = at.z + vel.z * left + dz * (v > .15 ? a : 0); if (!f.look && f.t > .45) { f.look = true; plantAt(f, x, z); const c = Math.cos(hipYaw), s = Math.sin(hipYaw), h0 = ground(f.to.x - s * .10, P.pos.y + .1, f.to.z - c * .10), h1 = ground(f.to.x + s * .06, P.pos.y + .1, f.to.z + c * .06); f.slope = h0 !== null && h1 !== null && Math.abs(h0 - h1) < .14 ? Math.atan2(h0 - h1, .16) : 0; } else if (!f.look) { f.to.x = x; f.to.z = z; }
      f.yaw1 = hipYaw; const k = f.t * f.t * (3 - 2 * f.t); f.p.lerpVectors(f.from, f.to, k); f.p.y += Math.sin(f.t * Math.PI) * cl(.045 + v * .025, .045, .15) * scale; f.yaw = f.yaw0 + wrap(f.yaw1 - f.yaw0) * k; f.pit = Math.sin(Math.min(1, f.t * 1.7) * Math.PI) * cl(.18 + v * .16, 0, .8) - ss(.6, .95, f.t) * cl(v * .10, 0, .22) * (1 - ss(.95, 1, f.t)); if (f.t >= 1) { f.p.copy(f.to); f.pit = 0; } }
      else { homeOf(f, at); const b = (at.x - f.p.x) * dx + (at.z - f.p.z) * dz; f.pit = cl((b - .14) * 2.4, 0, .75); }
    // a swaying deck takes the feet with it
    const br = P.bridge; if (br) { const off = (br.s || 0) * 4 * (br._k || 0) * (1 - (br._k || 0)); if (lastBridge === br) { const k = cl(off - deck, -.05, .05); for (const f of F) for (const p of [f.p, f.from, f.to]) { p.x += br._nx * k; p.z += br._nz * k; } } deck = off; for (const f of F) if (f.t >= 1) { const g = ground(f.p.x, P.pos.y + .1, f.p.z); if (g !== null && Math.abs(g - P.pos.y) < .5) f.p.y = g; } } lastBridge = br;
  }

  // ---- everywhere else the legs hang, climb, kick or lie ----
  const rooted = (w, out) => out.copy(w).sub(root).applyQuaternion(inv).divideScalar(scale), toWorld = (l, out) => out.copy(l).multiplyScalar(scale).applyQuaternion(hq).add(root);
  function hang(mode, speed, S) {
    const W = Math.sin, c = clock; for (const f of F) { const s = f.s, r = s > 0; let x, y, z, px = .25, py = .1, pz = -1, pit = .4;
      if (mode === 'climb' || mode === 'mantle') { const H = P.move.holds, rope = H.left?.bridge || H.right?.bridge; if (rope) { x = .085; y = -.86 + .02 * W(c * 1.7 + s); z = .02 + .06 * W(c * 1.3 + s * .8); pit = .7; } else { const k = W(P.pos.y / .8 * Math.PI * 2) * s; x = .13; y = -.60 + .15 * k; z = -.23; pit = .10; px = .55; if (mode === 'mantle') { y = -.52 + .16 * s; z = -.18; } } }
      else if (mode === 'swim') { const g = wade, a = c * (4.4 + speed), tx = .17 + .05 * W(a * .8 + s), ty = -.62 + .10 * W(a * .8 + s * 1.6), tz = -.12 + .15 * Math.cos(a * .8 + s * 1.6), k = W(a * 1.9 + (r ? 0 : Math.PI)); x = lerp(tx, .085, g); y = lerp(ty, -.10 + .13 * k, g); z = lerp(tz, .80, g); pit = lerp(.5, 1.25, g); px = lerp(.7, .1, g); py = lerp(0, -1, g); pz = lerp(-1, -.2, g); }
      else if (mode === 'lie') { x = r ? .10 : .13; y = (floor - hip.y) + (r ? .075 : .06); z = r ? -.80 : -.74; pit = -.55; px = .3; py = 1; pz = -.2; }
      else if (mode === 'sit') { x = r ? .12 : .15; y = (floor - hip.y) + S.an[1]; z = r ? -.50 : -.42; pit = 0; px = .25; py = 1; pz = -.7; }
      else { const fast = ss(1, 6, -P.move.vel.y); x = .11 + .05 * fast; y = lerp(-.80, -.66, fast) + (r ? .10 : 0); z = (r ? -.18 : .08) + .07 * W(c * 6 + s) * fast; pit = .5; }
      u.set(x * s, y, z).add(hip); if (mode !== 'air' || floor > -90) u.y = Math.max(u.y, floor + (mode === 'lie' ? .06 : S.an[1])); f.free.lerp(u, first ? 1 : kick); f.fpit += (pit - f.fpit) * (first ? 1 : kick); f.kn.lerp(t.set(px * s, py, pz), first ? 1 : kick); }
  }

  B.update = dt => {
    dress(); const b = B.body, st = G.state; if (!b || G.settings.body === false || st === 'menu' || !b.shaped()) { if (B.shown || b?.root.visible) hide(); first = true; return; }
    const S = b.S, R = b.rig, { p, q: qs, J } = R, M = P.move; clock += dt; kick = 1 - Math.exp(-dt * 9);
    // ---- where the body is going ----
    d.copy(P.pos).sub(old); if (first || d.lengthSq() > 1) d.set(0, 0, 0); old.copy(P.pos); d.divideScalar(dt); vel.x += (d.x - vel.x) * Math.min(1, dt * 11); vel.z += (d.z - vel.z) * Math.min(1, dt * 11); vel.y = 0; const speed = Math.hypot(vel.x, vel.z);
    const want = cl(P.height / S.O[1], .8, 1.25); scale += (want - scale) * (first ? 1 : Math.min(1, dt * .8));
    if (first) hipYaw = P.torsoYaw; const off = wrap(P.torsoYaw - hipYaw); if (speed > .35 || !P.onGround) hipYaw += off * Math.min(1, dt * 7); else { if (Math.abs(off) > .62) turn = true; if (Math.abs(off) < .06) turn = false; if (turn) hipYaw += off * Math.min(1, dt * 5.5); if (Math.abs(off) > 1.1) hipYaw += off - Math.sign(off) * 1.1; }
    // ---- frame: chest yaw, at floor height under the eyes ----
    eye.copy(A.eye); root.set(eye.x, P.pos.y, eye.z); hq.setFromAxisAngle(Y, P.torsoYaw); inv.copy(hq).invert(); const el = rooted(eye, V0), tall = eye.y - P.pos.y; if ((floorT -= dt) < 0 || first) { floorT = .12; const g = ground(eye.x, P.pos.y + .1, eye.z); floor = g === null ? -99 : (g - P.pos.y) / scale; }
    const over = (eye.y - (P.pos.y + (floor > -90 ? floor * scale : 0))) / P.height, still = speed < .35 && P.mode !== 'swim' && P.mode !== 'climb', lie = still && over < .37 ? 1 : 0, sit = !lie && still && (A.sleeping || P.seated && !M.sit.busy || over < .50) ? 1 : 0, mode = lie ? 'lie' : sit ? 'sit' : P.mode === 'ground' ? 'ground' : P.mode;
    low += (lie - low) * (first ? 1 : Math.min(1, dt * 5)); wade += ((P.mode === 'swim' ? ss(.2, .75, Math.hypot(M.vel.x, M.vel.z)) : 0) - wade) * Math.min(1, dt * 2.5); gw += ((mode === 'ground' ? 1 : 0) - gw) * (first ? 1 : Math.min(1, dt * (mode === 'ground' ? 8 : 6)));
    // neck: hangs behind and below the eyes, and swings with a real nod
    const xr = G.input.xr, pitch = Math.asin(cl(P.lookDir.y, -1, 1)) * (xr ? .5 : 0), co = Math.cos(pitch), si = Math.sin(pitch), ny = J[I.neck].y - S.O[1], nz = J[I.neck].z - S.O[2] + .092 * S.hs + .060; neck.set(0, Math.min(-.095, ny * co - nz * si), Math.max(.13, ny * si + nz * co)); if (low > .001) { t.set(0, Math.max(Math.max(floor, -9) + .085 - el.y, -.26), -.17); neck.lerp(t, low); } neck.add(el);
    // hips: under the head when standing, further back and down when the back has to fold
    const Lt = J[I.neck].distanceTo(J[I.hips]); rooted(P.hip, hipG); if (P.mode === 'ground' && M.lean > .02) { t.set(P.pos.x - eye.x, 0, P.pos.z - eye.z).applyQuaternion(inv).multiplyScalar(.75 / scale); hipG.add(t); }
    hipG.x += roll; hipG.z += .040; d.subVectors(hipG, neck); let L = d.length(); for (let i = 0; i < 10 && L < Lt * .86; i++) { hipG.y = Math.max(.13 + Math.max(floor, -1), hipG.y - .045); hipG.z += .022; L = d.subVectors(hipG, neck).length(); } if (L > Lt) hipG.copy(neck).addScaledVector(d, Lt / L);
    if (gw < .999) { if (mode === 'swim') hipF.set(0, lerp(-Lt, -.24 * Lt, wade), lerp(.06, .97 * Lt, wade)).setLength(Lt * .99).add(neck); else if (mode === 'lie' || low > .5) { hipF.set(0, floor + .095, neck.z - .95 * Lt); } else if (mode === 'sit') { hipF.set(0, -Lt * .97, .06).add(neck); hipF.y = Math.max(hipF.y, floor + .115); d.subVectors(hipF, neck); for (let i = 0; i < 12 && d.length() < Lt * .84; i++) { hipF.z += .03; d.subVectors(hipF, neck); } } else hipF.set(0, -Lt * .985, P.mode === 'climb' ? .05 : .0).add(neck); hang0.lerp(hipF.sub(neck), first || gw > .95 ? 1 : kick); hip.copy(hang0).add(neck).lerp(hipG, gw); } else { hip.copy(hipG); hang0.subVectors(hipG, neck); }
    roll += (Math.sin(clock * 9) * (A.down > 0 ? .05 : 0) + (P.unsteady > .1 ? Math.sin(clock * 3.1) * .03 * P.unsteady : 0) - roll) * Math.min(1, dt * 6);
    // ---- spine ----
    d.subVectors(neck, hip); L = d.length(); const lean = Math.atan2(-d.z, d.y), side = Math.asin(cl(d.x / Math.max(L, .1), -.6, .6)), bend = Math.min(1.15, Math.sqrt(Math.max(0, 6 * (1 - L / Lt)))) * (low > .5 ? -.2 : 1), yaw = wrap(hipYaw - P.torsoYaw) * (1 - low), br = Math.sin(clock * (1.5 + P.exertion * 3)) * (.008 + .02 * P.exertion);
    const turnTo = (o, y, pi, ro) => o.setFromAxisAngle(Y, y).multiply(q1.setFromAxisAngle(X, -pi)).multiply(q1.setFromAxisAngle(Z, -ro)); turnTo(qs[0], yaw, lean - bend * .9, side); turnTo(qs[1], yaw * .55, lean, side); turnTo(qs[2], 0, lean + bend * .85 + br, side); qs[3].copy(qs[2]); qs[4].copy(qs[2]);
    const link = (i, k) => p[i].subVectors(J[i], J[k]).applyQuaternion(qs[k]).add(p[k]); p[0].copy(hip); link(1, 0); link(2, 1); link(3, 2); t.subVectors(neck, p[3]); for (let i = 0; i < 4; i++) p[i].add(t); hip.copy(p[0]); p[4].copy(p[3]);
    for (const [s, c, a, k] of [['left', 5, 6, -1], ['right', 12, 13, 1]]) { link(c, 2); const lift = cl((P.elbow(s).y - P.shoulder[s].y + .10) / .35) * .42; qs[c].copy(qs[2]).multiply(q1.setFromAxisAngle(Z, lift * k)); p[a].subVectors(J[a], J[c]).applyQuaternion(qs[c]).add(p[c]); B.shoulder[s] = toWorld(p[a], joint[s]); }
    // ---- legs ----
    if (first) for (const f of F) snap(f); if (mode === 'ground') { if (gw < .06 && !first) for (const f of F) { f.p.copy(f.w); f.from.copy(f.w); f.t = 0; f.dur = .22; f.look = false; homeOf(f, at); plantAt(f, at.x, at.z); f.yaw = f.yaw0 = hipYaw; gw = .07; } walk(dt); } if (gw < .999) hang(mode, speed, S);
    for (const f of F) { const r = f.s > 0, th = r ? 23 : 19, fo = r ? 25 : 21; link(th, 0); rooted(f.p, t); t.y += J[fo].y; let fy = wrap(f.yaw - P.torsoYaw) - f.s * .10, pit = f.pit, sl = f.slope; if (gw < .999) { t.lerpVectors(f.free, t, gw); pit = lerp(f.fpit, pit, gw); sl *= gw; fy = lerp(-f.s * .12, fy, gw); }
      qs[fo].setFromAxisAngle(Y, fy).multiply(q1.setFromAxisAngle(X, -pit + sl)); if (pit > 0 && gw > .5) { u.subVectors(J[fo], J[fo + 1]); at.copy(u).applyQuaternion(qs[fo]); t.y += Math.max(0, at.y - u.y); t.z += (at.z - u.z) * .5; }
      const wide = .16 + P.crouch * .30; pole.set(wide * f.s, .05, -1).applyAxisAngle(Y, fy * .5 + yaw * .4); if (gw < .999) pole.lerp(f.kn, 1 - gw); R.limb(th, th + 1, fo, t, pole, J[th].distanceTo(J[th + 1]), J[th + 1].distanceTo(J[fo]), R.rest.l); link(fo + 1, fo); qs[fo + 1].copy(qs[fo]).multiply(q1.setFromAxisAngle(X, cl(pit, 0, .8) * .8)); f.ank.copy(p[fo]); u.copy(p[fo]); u.y -= J[fo].y; toWorld(u, f.w); }
    // ---- hand it over ----
    R.write(); b.sk.boneTexture.needsUpdate = true; b.root.matrix.compose(root, hq, t.setScalar(scale)); b.root.quaternion.copy(hq); b.root.matrixWorld.copy(b.root.matrix); b.root.matrixWorldNeedsUpdate = true; b.root.visible = true; for (const [o, i] of b.nodes) { o.matrix.compose(p[i], qs[i], ONE); o.matrixWorldNeedsUpdate = true; } b.mesh.boundingSphere.center.copy(p[0]); B.shown = true; first = false;
    // Hit volumes and dressings for the legs go where the legs can be seen.
    const C = P.caps; for (const f of F) { const r = f.s > 0 ? 1 : 0, th = r ? 23 : 19; toWorld(p[th], C[10 + r].a); toWorld(p[th + 1], C[10 + r].b); C[12 + r].a.copy(C[10 + r].b); toWorld(p[th + 2], C[12 + r].b); C[14 + r].a.copy(C[12 + r].b); toWorld(p[th + 3], C[14 + r].b); }
    marks(dt, b); wearBelt(b);
  };
  const V0 = V();
  function marks(dt, b) { // blood, dressings, straps, water and whatever is still sticking out
    b.dist = undefined; b.dead = !A.alive; b.bleed(dt); if ((tick -= dt) < 0) { tick = .3; const L = A.health.wounds, S = b.u.uStrap.value; S[0].set(0, 0, 0, 0); S[1].set(0, 0, 0, 0);
      for (const w of L) { const s = w.part[0] === 'l' || w.part[0] === 'f' ? w.part.endsWith('L') ? 0 : 1 : -1; if (s < 0) continue; if (w.tourniquet > .5) S[s].x = 1; if (w.splinted) S[s].y = 1; } for (const k in A.padding || {}) if (A.padding[k] && /^(leg|foot)/.test(k)) S[k.endsWith('L') ? 0 : 1].z = 1;
      for (const w of b.wounds) { if (!w.src) continue; const on = w.src.dressed > .3; if (on && !w.bandaged) b.treat(w); else if (!on && w.bandaged) { w.bandaged = 0; b.u.uWk.value[w.i].x -= 10; } if (!L.includes(w.src)) w.open = 0; }
      for (let i = pin.length - 1; i >= 0; i--) if (pin[i].w.src.dressed > .3 || !pin[i].w.src.stuck || !L.includes(pin[i].w.src) || !b.wounds.includes(pin[i].w)) pin.splice(i, 1);
      const c = b.u.uCond.value; c.x = cl((3.8 - A.health.blood) / 2.2) * .8; if (A.wet > .3) c.y = Math.max(c.y, cl(A.wet)); }
    if (pin.length || stuckN) { stuckN = pin.length; let n = 0; for (const a of pin) { b.rig.fromRest(a.w.bone, a.w.rest, t); toWorld(t, u); q.setFromUnitVectors(at.set(0, 0, -1), a.d).premultiply(b.rig.q[a.w.bone]).premultiply(hq); const k = a.kind === 'dart' ? .16 : 1; t.set(0, 0, .44 * k).applyQuaternion(q).add(u); if (t.distanceTo(eye) < .3 || at.set(0, 0, .5 * k).applyQuaternion(q).add(t).distanceTo(eye) < .22) continue; arrows.setMatrixAt(n++, m.compose(t, q, at.setScalar(k))); } arrows.count = n; arrows.visible = n > 0; arrows.instanceMatrix.needsUpdate = true; } }
  function wearBelt(b) { // the belt keeps its place and its reach; it is only fitted to the waist it goes round
    const w = P.gear.belt; if (!w || !belt) return; const k = scale; w.scale.set((belt.w * k + .016) / .185, 1, ((belt.f + belt.b) * .5 * k + .016) / .137); u.set(0, .545 * b.S.H, (belt.b - belt.f) * .5); b.rig.fromRest(0, u, t); toWorld(t, u); G.rig.worldToLocal(u); w.position.copy(u); G.rig.getWorldQuaternion(q1).invert(); w.quaternion.copy(q1).multiply(hq).multiply(b.rig.q[0]);
    b.rig.fromRest(I.chest, u.set(0, 0, 0), t); toWorld(t, u); G.rig.worldToLocal(u); strap.position.copy(u); strap.quaternion.copy(q1).multiply(hq).multiply(b.rig.q[I.chest]); strap.scale.setScalar(k); strap.visible = B.shown; if (B.shown) { P.gear.chestT = G.time; chest.forEach((c, i) => { b.rig.fromRest(I.chest, c, t); toWorld(t, P.gear.chest[i]); G.rig.worldToLocal(P.gear.chest[i]); }); } }
  return B;
}
