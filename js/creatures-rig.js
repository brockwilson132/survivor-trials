// Poses animals into the bone texture and draws every visible one with a single call per species.
import * as THREE from 'three';
import { BONES, ROWS, QUAD, SPECIES, geometry, material } from './creatures-models.js';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const M = Array.from({ length: BONES }, () => new Float64Array(12)), ROOT = new Float64Array(12), ID = new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), TMP = new Float64Array(12);
function mul(o, a, b) { for (let r = 0; r < 12; r += 4) { const x = a[r], y = a[r + 1], z = a[r + 2], t = a[r + 3]; TMP[r] = x * b[0] + y * b[4] + z * b[8]; TMP[r + 1] = x * b[1] + y * b[5] + z * b[9]; TMP[r + 2] = x * b[2] + y * b[6] + z * b[10]; TMP[r + 3] = x * b[3] + y * b[7] + z * b[11] + t; } o.set(TMP); }
const L = new Float64Array(12);
/** o = parent * T(q) * Ry * Rx * Rz * scale(sx,1,1) * T(-p) */
function bone(o, parent, qx, qy, qz, rx, ry, rz, px, py, pz, sx = 1) { const a = cos(ry), b = sin(ry), c = cos(rx), d = sin(rx), e = cos(rz), f = sin(rz);
  const m0 = (a * e + b * d * f) * sx, m1 = -a * f + b * d * e, m2 = b * c, m3 = c * f * sx, m4 = c * e, m5 = -d, m6 = (-b * e + a * d * f) * sx, m7 = b * f + a * d * e, m8 = a * c;
  L[0] = m0; L[1] = m1; L[2] = m2; L[3] = qx - (m0 * px + m1 * py + m2 * pz); L[4] = m3; L[5] = m4; L[6] = m5; L[7] = qy - (m3 * px + m4 * py + m5 * pz); L[8] = m6; L[9] = m7; L[10] = m8; L[11] = qz - (m6 * px + m7 * py + m8 * pz); mul(o, parent, L); }
const V = [0, 0, 0], app = (m, x, y, z) => { V[0] = m[0] * x + m[1] * y + m[2] * z + m[3]; V[1] = m[4] * x + m[5] * y + m[6] * z + m[7]; V[2] = m[8] * x + m[9] * y + m[10] * z + m[11]; };
const GAITS = { walk: [[.25, .75, 0, .5], .64], trot: [[0, .5, .5, 0], .48], run: [[.5, .62, 0, .1], .3] };

/** c.p holds what the animal is doing: head pitch/yaw, jaw, crouch, lunge, graze, howl, shake, tail, dead 0..1 */
export const pose0 = () => ({ headX: 0, headY: 0, jaw: 0, crouch: 0, lunge: 0, graze: 0, howl: 0, shake: 0, coil: 0, strike: 0, fly: 0, ears: 0, paw: 0, flinch: 0, dead: 0, side: 1 });
function quad(c, t) {
  const Q = QUAD[c.kind], p = c.p, D = smooth(p.dead), live = 1 - D, sp = c.speed * live, run = clamp((sp - Q.walk * 2.6) / (Q.run * .45)), trot = clamp((sp - Q.walk * 1.35) / (Q.walk * .8)), G = run > .5 ? GAITS.run : trot > .5 ? GAITS.trot : GAITS.walk, move = clamp(sp / .25), ph = c.phase, legLen = Q.hind.S[0] - Q.hind.A[0];
  const breath = sin(t * (2 + run * 9) + c.seed) * .006 * live, bob = move * (run > .5 ? sin(ph * 2 * PI + .6) * .05 * legLen : cos(ph * 4 * PI) * .015 * legLen), h = -Q.stand - p.crouch * legLen * .42 - move * .012 + bob + p.lunge * .06, flex = run * sin(ph * 2 * PI + 1) * .2;
  const sway = move * (1 - run) * sin(ph * 2 * PI) * .035, C = Q.chest[1], fl = p.flinch;
  bone(M[0], ID, sway * .4, C + h + breath * .3, Q.pelvis[2] * 0, flex * .5 + p.lunge * .3 - p.graze * .13 - fl * .1, sway * 1.2 + p.shake * sin(t * 21) * .05, D * 0 - sway * .8, 0, C, 0); // whole trunk
  bone(M[1], M[0], ...Q.chest, -flex * .75 + breath, -sway * 2 + p.headY * .12, sway * .6, ...Q.chest);
  const hx = p.headX + sin(t * 1.3 + c.seed) * .03 * live - move * sin(ph * 4 * PI) * .035, deer = c.kind === 'deer', boar = c.kind === 'boar';
  const gz = p.graze * (deer ? 1.72 : boar ? .42 : .95), nx = -gz + p.howl * .75 + hx * .45 - run * (deer ? .42 : .22) + flex * .4 - p.crouch * .25 + p.lunge * .1 - D * .25, ny = p.headY * .5 + p.shake * sin(t * 24) * .35 + D * .3 * p.side;
  bone(M[2], M[1], ...Q.neck, nx, ny, p.shake * sin(t * 24 + 1) * .3, ...Q.neck);
  bone(M[3], M[2], ...Q.head, hx * .55 + gz * (deer ? .62 : boar ? .1 : .35) + p.howl * .25 + run * (deer ? .3 : .16) - D * .15, p.headY * .5 + p.shake * sin(t * 24 + .5) * .2, 0, ...Q.head);
  bone(M[4], M[3], ...Q.jaw, -(p.jaw * .62 + D * .22 + run * .12 + (p.graze > .6 && live > .9 ? Math.max(0, sin(t * 9)) * .1 : 0)), 0, 0, ...Q.jaw);
  bone(M[19], M[3], Q.head[0], Q.head[1] + .08, Q.head[2], p.ears * -.5, 0, 0, Q.head[0], Q.head[1] + .08, Q.head[2]);
  const wag = sin(t * (2 + sp) + c.seed) * (.1 + .1 * move) * live; bone(M[5], M[0], ...Q.tail, -run * (c.kind === 'boar' ? -1.5 : .75) + (deer && p.ears > .5 ? 1 : 0) - .1 + p.lunge * .3, wag, 0, ...Q.tail); bone(M[6], M[5], ...Q.tail2, -run * .4, wag * 1.3, 0, ...Q.tail2);
  const f = Math.max(.001, c.stride), exc = Math.min(f * G[1], legLen * 1.02) * move;
  for (let l = 0; l < 4; l++) { const F = l < 2, q = F ? Q.front : Q.hind, side = l % 2 ? 1 : -1, x = Q.x * side, P = M[F ? 1 : 0], u = ((ph + G[0][l]) % 1 + 1) % 1, d = G[1]; app(P, x, q.S[0], q.S[1]); const Hx = V[0], Hy = V[1], Hz = V[2];
    let fz = q.A[1], fy = q.A[0], a = 0; if (move > .01) { if (u < d) { fz += mix(-.5, .5, u / d) * exc; a = mix(.12, -.35, u / d) * (exc > .2 ? 1 : .5); } else { const k = (u - d) / (1 - d); fz += mix(.5, -.5, smooth(k)) * exc; const up = sin(k * PI); fy += up * legLen * mix(.13, .3, run) * move; a = -up * 1 * (F ? 1 : .8) + .12 * k; } }
    if (p.paw > 0 && l === 1) { const k = (t * 1.6) % 1; fz += mix(-.12, .16, k) * p.paw; fy += Math.max(0, sin(k * 2 * PI + PI)) * .09 * p.paw; }
    if (p.lunge > 0) { if (F) { fz -= p.lunge * .3; fy += p.lunge * .32; a -= p.lunge * .5; } else fz += p.lunge * .16; }
    if (c.lame === l) { fy += .06 * (1 - p.dead); }
    if (D > 0) { fz += D * (F ? -.13 - .06 * side : .1 + .07 * side) * legLen * 1.5; fy += D * (.12 + .1 * side * p.side); a = mix(a, -.45, D); }
    // two-bone reach from hip to ankle; knees of the forelegs fold forward, hocks fold back
    const kx = q.K, l1 = Math.hypot(q.S[0] - kx[0], q.S[1] - kx[1]), l2 = Math.hypot(kx[0] - q.A[0], kx[1] - q.A[1]); let dy = fy - Hy, dz = fz - Hz, r = Math.hypot(dy, dz) || .01; const m = Math.min(r, (l1 + l2) * .998), m2 = Math.max(m, Math.abs(l1 - l2) + .01); dy *= m2 / r; dz *= m2 / r; const ay = Hy + dy, az = Hz + dz, k = (l1 * l1 - l2 * l2 + m2 * m2) / (2 * m2), e = Math.sqrt(Math.max(0, l1 * l1 - k * k)), s = F ? 1 : -1, uy = dy / m2, uz = dz / m2, Ky = Hy + uy * k + uz * e * s * 1, Kz = Hz + uz * k - uy * e * s * -1;
    const b = 7 + l * 3, th1 = Math.atan2(Kz - Hz, Ky - Hy) - Math.atan2(kx[1] - q.S[1], kx[0] - q.S[0]), th2 = Math.atan2(az - Kz, ay - Ky) - Math.atan2(q.A[1] - kx[1], q.A[0] - kx[0]);
    bone(M[b], ID, Hx, Hy, Hz, th1, 0, 0, x, q.S[0], q.S[1]); bone(M[b + 1], ID, Hx, Ky, Kz, th2, 0, 0, x, kx[0], kx[1]); bone(M[b + 2], ID, Hx, ay, az, a, 0, 0, x, q.A[0], q.A[1]); }
  // fall onto one side
  const hw = c.kind === 'boar' ? .17 : .12, cy = Q.chest[1]; bone(ROOT, ID, c.pos.x, c.pos.y + (D ? mix(cy, hw, D) : 0), c.pos.z, c.pitch * 1, c.yaw, 0, 0, 0, 0); if (D) { bone(L2, ROOT, 0, 0, 0, 0, 0, D * 1.5 * p.side, 0, cy, 0); ROOT.set(L2); }
  return 20;
}
const L2 = new Float64Array(12);
function snake(c, t) { const p = c.p, coil = smooth(clamp(p.coil)), N = 20, st = p.strike, len = 1.225; let x = 0, y = 0, z = 0; bone(ROOT, ID, c.pos.x, c.pos.y, c.pos.z, 0, c.yaw, 0, 0, 0, 0); const ph = c.phase * PI * 2, rear = p.headX;
  for (let i = 0; i < N; i++) { const s = i / (N - 1), bz = .6 - s * len, amp = .075 * (1 - s * .55) * (1 - p.dead * .3), k = 11; const sx = sin(bz * k + ph) * amp, sr = Math.atan(cos(bz * k + ph) * amp * k); // slither
    const R = mix(.05, .16, (1 - s)), w = s * PI * 5.2, cx = cos(w) * R, cz = sin(w) * R + .05, cr = -w + PI + .0; // coiled, head last and raised
    const head = clamp((s - .74) / .26), up = coil * (.022 + s * .05 + head * head * .11 * (.4 + rear)), out = head * coil; let X = mix(sx, cx * (1 - out) + 0, coil), Z = mix(bz, mix(cz, -.12 - head * .1, out), coil), Y = up, ry = mix(sr, wrap(cr) * (1 - out), coil), rx = coil * head * (1 - head) * 1.6 - rear * head * .3;
    if (st > 0) { const q = clamp((s - .45) / .55); X = mix(X, X * (1 - q), st); Z -= st * q * .55; Y += st * sin(q * PI * .75) * .16; ry = mix(ry, 0, st * q); rx += st * q * .15; }
    const g = c.ground ? c.ground(Z) : 0; bone(M[i], ROOT, X, Y + g + .02, Z, rx, ry, p.dead * (i % 7 > 2 ? 2.4 : .4), 0, .02, bz); } return N; }
const wrap = a => Math.atan2(sin(a), cos(a));
function bird(c, t) { const p = c.p, f = p.fly, w = c.phase * PI * 2, dead = p.dead, peck = p.graze; bone(ROOT, ID, c.pos.x, c.pos.y, c.pos.z, c.pitch, c.yaw, 0, 0, 0, 0); bone(M[0], ROOT, 0, .15 + sin(w) * .02 * f - dead * .08, 0, f * .25 - peck * .5, 0, dead * 2.2 + c.roll, 0, .15, 0); bone(M[1], M[0], 0, .2, -.1, -peck * 1.4 + p.headX * .4 - f * .5 - dead, p.headY, 0, 0, .2, -.1);
  for (const s of [-1, 1]) { const b = s < 0 ? 2 : 4, flap = f * (sin(w) * .95 + .2) + dead * -.4, fo = (1 - f) * (1 - dead * .5); bone(M[b], M[0], .05 * s, .185, 0, 0, -s * fo * 1.32, s * (flap - fo * .28), .05 * s, .185, 0, mix(1, .5, fo)); bone(M[b + 1], M[b], .17 * s, .19, 0, 0, s * fo * .25, s * f * sin(w - .9) * .6, .17 * s, .19, 0, mix(1, .55, fo)); }
  bone(M[6], M[0], 0, .15, .08, f * .1 - .1, 0, 0, 0, .15, .08, .6 + f * .6); const step = sin(c.phase * 8) * (1 - f) * .03; bone(M[7], ROOT, 0, .1 + f * .02 - dead * .08, step * 0, f * 1.3 + dead, 0, dead * 2, 0, .1, 0); return 8; }
function fish(c, t) { const p = c.p; bone(ROOT, ID, c.pos.x, c.pos.y, c.pos.z, c.pitch, c.yaw, p.dead * 1.5, 0, 0, 0); let w = c.phase * PI * 2, Z = [.2, .073, -.053, -.18], amp = (.35 + clamp(c.speed / 2) * .5) * (1 - p.dead); bone(M[3], ROOT, 0, 0, 0, 0, sin(w) * .1 * amp, 0, 0, 0, 0); bone(M[2], M[3], 0, 0, -.05, 0, sin(w - .8) * .25 * amp, 0, 0, 0, -.05); bone(M[1], M[2], 0, 0, .05, 0, sin(w - 1.7) * .5 * amp, 0, 0, 0, .05); bone(M[0], M[1], 0, 0, .13, 0, sin(w - 2.6) * .7 * amp, 0, 0, 0, .13); return 4; }
function leech(c, t) { const w = c.phase * PI * 2, swim = c.p.fly, suck = 1 - swim; bone(ROOT, ID, c.pos.x, c.pos.y, c.pos.z, c.pitch, c.yaw, c.roll || 0, 0, 0, 0, 1 + suck * .6 * c.fat); for (let i = 0; i < 4; i++) { const z = .035 - i / 3 * .071; bone(M[i], ROOT, 0, swim * sin(w - i * 1.6) * .008 + suck * (i === 1 || i === 2 ? .004 : 0), z, swim * cos(w - i * 1.6) * .5, 0, 0, 0, 0, z, 1); } return 4; }
const TONE = { boar: .8, wolf: .5, deer: .62, snake: .8, bird: .75, fish: .8, leech: 1 }; // forest light is strong and coats are dark
const POSE = { boar: quad, wolf: quad, deer: quad, snake, bird, fish, leech };

export function createRig(G) {
  const data = new Float32Array(BONES * 3 * ROWS * 4), tex = new THREE.DataTexture(data, BONES * 3, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const mat = material(tex), group = new THREE.Group(); group.name = 'creatures'; G.scene.add(group); const meshes = {}, free = [];
  for (const k of SPECIES) meshes[k] = [null, null];
  const get = (k, lod) => { let m = meshes[k][lod]; if (!m) { const g = geometry(k, lod === 0), a = new THREE.InstancedBufferAttribute(new Float32Array(ROWS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aInst', a); m = meshes[k][lod] = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.userData.n = 0; group.add(m); } return m; };
  // one soft contact shadow for everything on the ground
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.55, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), ROWS); blob.frustumCulled = false; blob.count = 0; blob.renderOrder = 1; group.add(blob); const O = new THREE.Object3D(); O.rotation.order = 'YXZ';
  const cam = new THREE.Vector3(), fwd = new THREE.Vector3(), q = new THREE.Quaternion(), list = [], best = {}; let frame = 0;
  const R = { tex, group, meshes, list,
    add(m) { if (!free.length) return false; m.row = free.pop(); m.kind ||= 'wolf'; m.p ||= pose0(); m.phase ??= Math.random(); m.stride ??= .5; m.seed ??= Math.random() * 9; m.pitch ??= 0; m.roll ??= 0; m.speed ??= 0; m.tone ??= .85 + Math.random() * .3; m.bloody ??= 0; m.wet ??= 0; m.fat ??= 0; m.scale ??= 1; m.hidden ??= false; m.lod = 0; list.push(m); return true; },
    drop(m) { const i = list.indexOf(m); if (i >= 0) { list.splice(i, 1); free.push(m.row); } },
    clear() { list.length = 0; free.length = 0; for (let i = ROWS - 1; i >= 0; i--) free.push(i); },
    /** Phase advances with distance covered so feet do not slide. */
    advance(m, dt) { const Q = QUAD[m.kind]; if (Q) { const s = m.speed; m.stride = mix(Q.stride * 1.7, Q.stride * 6, clamp((s - Q.walk) / (Q.run - Q.walk))); m.phase = (m.phase + dt * s / m.stride) % 1000; } else m.phase = (m.phase + dt * (m.kind === 'snake' ? m.speed * 1.75 : m.kind === 'bird' ? 5.5 * m.p.fly + m.speed : m.kind === 'fish' ? 1.2 + m.speed * 2.2 : 1.4)) % 1000; },
    render(t) { frame++; G.camera.getWorldPosition(cam); G.camera.getWorldQuaternion(q); fwd.set(0, 0, -1).applyQuaternion(q); for (const k of SPECIES) best[k] = 1e9; let dirty = false, b = 0;
      for (const m of list) { const dx = m.pos.x - cam.x, dy = m.pos.y - cam.y, dz = m.pos.z - cam.z, d = Math.hypot(dx, dy, dz); m.dist = d; m.show = !m.hidden && d < (QUAD[m.kind] ? 110 : m.kind === 'bird' ? 90 : 28) && (d < 4 || dx * fwd.x + dy * fwd.y + dz * fwd.z > -.1 * d); if (m.show && d < best[m.kind]) best[m.kind] = d; }
      for (const k of SPECIES) for (const g of meshes[k]) if (g) g.userData.n = 0;
      for (const m of list) { if (!m.show) continue; const every = m.dist > 55 ? 4 : m.dist > 24 ? 2 : 1; if (!m.posed || (frame + m.row) % every === 0) { if (!(m.settled && m.p.dead >= 1)) { const n = POSE[m.kind](m, t), o = m.row * BONES * 12; for (let i = 0; i < n; i++) { const B = M[i]; if (QUAD[m.kind]) mul(B, ROOT, B); if (m.scale !== 1) scaleTo(B, m); data.set(B, o + i * 12); } dirty = true; m.posed = true; if (m.p.dead >= 1) m.settled = true; } }
        const mesh = get(m.kind, best[m.kind] < (QUAD[m.kind] ? 16 : 7) ? 0 : 1), a = mesh.geometry.attributes.aInst, i = mesh.userData.n++ * 4; a.array[i] = m.row; a.array[i + 1] = m.tone * TONE[m.kind] * (m.shade ?? 1); a.array[i + 2] = m.bloody; a.array[i + 3] = m.wet; a.needsUpdate = true;
        if (m.dist < 45 && m.shadow > 0 && b < ROWS) { const Q = QUAD[m.kind]; O.position.set(m.pos.x, m.pos.y + .02, m.pos.z); O.rotation.set(m.pitch, m.yaw, 0); if (Q) { const D = m.p.dead; O.translateX(D * -.12 * m.p.side); O.scale.set((.75 + D * .5) * m.scale, 1, Q.len * 1.15 * m.scale); } else if (m.kind === 'snake') O.scale.set(.35, 1, mix(1.3, .5, m.p.coil)); else O.scale.set(.32, 1, .36); O.updateMatrix(); blob.setMatrixAt(b++, O.matrix); } }
      for (const k of SPECIES) for (const g of meshes[k]) if (g) { g.visible = g.userData.n > 0; g.geometry.instanceCount = g.userData.n; }
      blob.count = b; blob.visible = b > 0; if (b) blob.instanceMatrix.needsUpdate = true; if (dirty) tex.needsUpdate = true; },
    calls() { let n = blob.visible ? 1 : 0; for (const k of SPECIES) for (const g of meshes[k]) if (g?.visible) n++; return n; },
    warm() { for (const k of SPECIES) { get(k, 0); get(k, 1); } } };
  function scaleTo(B, m) { const s = m.scale, x = m.pos.x, y = m.pos.y, z = m.pos.z; for (let i = 0; i < 12; i++) B[i] *= s; B[3] += x * (1 - s); B[7] += y * (1 - s); B[11] += z * (1 - s); }
  R.clear(); return R;
}
