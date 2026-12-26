// Growing geometry buffers and the shapes the forest is built from.
import * as THREE from '../vendor/three.core.js';
class Buf { constructor(T, n) { this.a = new T(n); this.n = 0; } need(k) { if (this.n + k > this.a.length) { const b = new this.a.constructor(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } } }
const v = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), nn = new THREE.Vector3();
export class Geo {
  constructor(n = 4096) { this.P = new Buf(Float32Array, n * 3); this.Nn = new Buf(Float32Array, n * 3); this.U = new Buf(Float32Array, n * 2); this.C = new Buf(Uint8Array, n * 3); this.X = new Buf(Float32Array, n * 4); this.I = new Buf(Uint32Array, n * 6); this.I2 = new Buf(Uint32Array, n * 3); this.soft = false; } // soft: drawn, but casts no shadow
  clear() { for (const k of ['P', 'Nn', 'U', 'C', 'X', 'I', 'I2']) this[k].n = 0; this.soft = false; return this; }
  get count() { return this.P.n / 3; } get tris() { return (this.I.n + this.I2.n) / 3; }
  // x0..x3: surface = layer, moss, glow, free. leaves = sway. bridge = index, t, side, up
  vert(x, y, z, nx, ny, nz, s, q, r = 1, g = 1, b = 1, x0 = 0, x1 = 0, x2 = 0, x3 = 0) {
    const { P, Nn, U, C, X } = this, i = P.n / 3; P.need(3); Nn.need(3); U.need(2); C.need(3); X.need(4);
    P.a[P.n++] = x; P.a[P.n++] = y; P.a[P.n++] = z; Nn.a[Nn.n++] = nx; Nn.a[Nn.n++] = ny; Nn.a[Nn.n++] = nz; U.a[U.n++] = s; U.a[U.n++] = q;
    C.a[C.n++] = Math.max(0, Math.min(255, r * 170)); C.a[C.n++] = Math.max(0, Math.min(255, g * 170)); C.a[C.n++] = Math.max(0, Math.min(255, b * 170)); X.a[X.n++] = x0; X.a[X.n++] = x1; X.a[X.n++] = x2; X.a[X.n++] = x3; return i;
  }
  tri(a, b, c) { const I = this.soft ? this.I2 : this.I; I.need(3); I.a[I.n++] = a; I.a[I.n++] = b; I.a[I.n++] = c; }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /** Plain arrays, ready to send between threads. Shadow casters come first in the index. */
  pack(name = 'surf') {
    const n = this.count, N = this.Nn.a, C = this.C.a, X = this.X.a, P = this.P.a, normal = new Int8Array(n * 4), color = new Uint8Array(n * 4), leaf = name === 'leaf', extra = leaf ? new Float32Array(n * 2) : new Uint8Array(n * 4); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) { const a = i * 3, b = i * 4, l = 127 / (Math.hypot(N[a], N[a + 1], N[a + 2]) || 1); normal[b] = N[a] * l; normal[b + 1] = N[a + 1] * l; normal[b + 2] = N[a + 2] * l; color[b] = C[a]; color[b + 1] = C[a + 1]; color[b + 2] = C[a + 2]; color[b + 3] = 255; if (leaf) { extra[i * 2] = X[b]; extra[i * 2 + 1] = X[b + 1]; } else { extra[b] = X[b]; for (let k = 1; k < 4; k++) extra[b + k] = Math.min(255, X[b + k] * 64); } x0 = Math.min(x0, P[a]); x1 = Math.max(x1, P[a]); y0 = Math.min(y0, P[a + 1]); y1 = Math.max(y1, P[a + 1]); z0 = Math.min(z0, P[a + 2]); z1 = Math.max(z1, P[a + 2]); }
    const m = this.I.n, t = m + this.I2.n, index = new (n < 65536 ? Uint16Array : Uint32Array)(t); index.set(this.I.a.subarray(0, m)); index.set(this.I2.a.subarray(0, this.I2.n), m); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, (P[i * 3] - cx) ** 2 + (P[i * 3 + 1] - cy) ** 2 + (P[i * 3 + 2] - cz) ** 2);
    return { n, cast: m, at: { position: [this.P.a.slice(0, n * 3), 3, false], normal: [normal, 4, true], uv: [this.U.a.slice(0, n * 2), 2, false], color: [color, 4, true], [name]: [extra, leaf ? 2 : 4, false] }, index, sphere: n ? [cx, cy, cz, Math.sqrt(r)] : [0, 0, 0, 0] };
  }
  build(name) { return fill(new THREE.BufferGeometry(), this.pack(name)); }
  // Oriented box. m: Matrix4. tint(x, y, z) may return a brightness for baked shade.
  box(m, hx, hy, hz, o = {}) {
    const { layer = 0, moss = 0, glow = 0, col = [1, 1, 1], uv = .5, tint, div = 1, skip = '', long = 0, pud = 0 } = o, e = m.elements;
    const face = (ax, ay, az, bx, by, bz, nx, ny, nz, la, lb) => { // origin on the face, a and b are the half axes
      const da = Math.max(1, Math.min(div, Math.ceil(la * 2 / 2.5))), db = Math.max(1, Math.min(div, Math.ceil(lb * 2 / 2.5))); nn.set(nx, ny, nz).transformDirection(m); let first = 0; const swap = long && la > lb;
      for (let j = 0; j <= db; j++) for (let i = 0; i <= da; i++) { const p = i / da * 2 - 1, q = j / db * 2 - 1; v.set(nx * hx + ax * p + bx * q, ny * hy + ay * p + by * q, nz * hz + az * p + bz * q).applyMatrix4(m); const k = tint ? tint(v.x, v.y, v.z, nn) : 1, s = p * la * uv + e[12] * .13, r = q * lb * uv + e[13] * .17 + e[14] * .07, id = this.vert(v.x, v.y, v.z, nn.x, nn.y, nn.z, swap ? r : s, swap ? s : r, col[0] * k, col[1] * k, col[2] * k, layer, moss * (nn.y > .5 ? 1.5 : nn.y < -.5 ? .2 : .75), glow, nn.y > .9 ? pud : 0); if (!i && !j) first = id; }
      for (let j = 0; j < db; j++) for (let i = 0; i < da; i++) { const a = first + j * (da + 1) + i, b = a + 1, c = b + da + 1, d = a + da + 1; this.quad(a, b, c, d); }
    };
    if (!skip.includes('E')) face(0, 0, -hz, 0, hy, 0, 1, 0, 0, hz, hy); if (!skip.includes('W')) face(0, 0, hz, 0, hy, 0, -1, 0, 0, hz, hy);
    if (!skip.includes('T')) face(hx, 0, 0, 0, 0, -hz, 0, 1, 0, hx, hz); if (!skip.includes('B')) face(hx, 0, 0, 0, 0, hz, 0, -1, 0, hx, hz);
    if (!skip.includes('S')) face(hx, 0, 0, 0, hy, 0, 0, 0, 1, hx, hy); if (!skip.includes('N')) face(-hx, 0, 0, 0, hy, 0, 0, 0, -1, hx, hy);
  }
  // Swept tube through flat [x,y,z,r,...]. shade(i, y) gives brightness.
  tube(p, seg, o = {}) {
    const { layer = 0, moss = 0, col = [1, 1, 1], us = 2, vs = .5, shade, flute = 0, fl = 0, cap = true, seed = 0, mossUp = 0 } = o, n = p.length / 4; let len = seed, prev = -1; u.set(0, 0, 0); const rep = Math.max(1, Math.round(p.reduce((a, b, i) => i % 4 === 3 ? Math.max(a, b) : a, 0) * .85 * 6.283 / us));
    for (let i = 0; i < n; i++) {
      const k = i * 4, a = Math.max(0, i - 1) * 4, b = Math.min(n - 1, i + 1) * 4; t.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]).normalize();
      if (i === 0) { u.set(Math.abs(t.x) < .9 ? 1 : 0, 0, Math.abs(t.x) < .9 ? 0 : 1); } u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u); if (i) len += Math.hypot(p[k] - p[k - 4], p[k + 1] - p[k - 3], p[k + 2] - p[k - 2]);
      const s = shade ? shade(p[k + 1], i / (n - 1)) : 1, first = this.count, fa = flute * Math.max(0, 1 - i / Math.max(1, fl));
      for (let j = 0; j <= seg; j++) { const an = j / seg * 6.28318, c = Math.cos(an), q = Math.sin(an), f = 1 + fa * Math.sin(an * 5 + seed) + fa * .5 * Math.sin(an * 3 + seed * 2) + flute * .2 * Math.sin(an * 2 + i + seed), r = p[k + 3] * f; nn.copy(u).multiplyScalar(c).addScaledVector(w, q); const dk = 1 + fa * .9 * Math.sin(an * 5 + seed); this.vert(p[k] + nn.x * r, p[k + 1] + nn.y * r, p[k + 2] + nn.z * r, nn.x, nn.y, nn.z, j / seg * rep, len * vs, col[0] * s * dk, col[1] * s * dk, col[2] * s * dk, layer, moss + mossUp * Math.max(0, nn.y)); }
      if (i) for (let j = 0; j < seg; j++) this.quad(prev + j, prev + j + 1, first + j + 1, first + j); prev = first;
    }
    if (cap) for (const e of [0, n - 1]) { const k = e * 4, s = e ? 1 : -1, q = Math.min(n - 1, Math.max(0, e - s)) * 4; if (p[k + 3] < .05) continue; t.set(p[k] - p[q], p[k + 1] - p[q + 1], p[k + 2] - p[q + 2]).normalize(); const c = this.vert(p[k], p[k + 1], p[k + 2], t.x, t.y, t.z, .5, .5, 1, .9, .7, 5, .1); const f = this.count, b0 = (e ? prev : prev - (n - 1) * (seg + 1)); for (let j = 0; j <= seg; j++) { const g = (b0 + j) * 3, P = this.P.a; this.vert(P[g], P[g + 1], P[g + 2], t.x, t.y, t.z, .5 + Math.cos(j) * .3, .5 + Math.sin(j) * .3, .8, .7, .55, 5, .2); } for (let j = 0; j < seg; j++) e ? this.tri(c, f + j, f + j + 1) : this.tri(c, f + j + 1, f + j); }
  }
  // Leaf strip from a base point: out along (dx,dz), rising then drooping, folded along its stem.
  bough(x, y, z, dx, dz, len, wid, rise, droop, o = {}) {
    const { cell = 0, col = [1, 1, 1], rows = 2, fold = .25, sway = 1, roll = 0, shade = 1 } = o, cu = cell % 2 * .5, cvv = (cell >> 1) * .5, sx = -dz, sz = dx, first = this.count, E = .006;
    for (let i = 0; i <= rows; i++) { const q = i / rows, px = x + dx * len * q, pz = z + dz * len * q, py = y + rise * q - droop * q * q; for (let j = 0; j < 3; j++) { const s = j - 1, h = s ? -fold * wid * .5 + s * roll * wid * .5 : 0, k = shade * (.55 + q * .5) * (s ? 1 : .82); this.vert(px + sx * s * wid * .5, py + h, pz + sz * s * wid * .5, dx * .45 + sx * s * .35, .8, dz * .45 + sz * s * .35, cu + E + (.5 - 2 * E) * j / 2, cvv + E + (.5 - 2 * E) * q, col[0] * k, col[1] * k, col[2] * k, sway * q, x + z); } }
    for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) { const a = first + i * 3 + j; this.quad(a, a + 1, a + 4, a + 3); }
  }
  // Upright or hanging card.
  card(x, y, z, dx, dz, wid, h, o = {}) { const { cell = 2, col = [1, 1, 1], sway = .5, shade = 1, lean = 0 } = o, cu = cell % 2 * .5, cvv = (cell >> 1) * .5, E = .006, f = this.count; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) this.vert(x + dx * (j - .5) * wid - dz * lean * i, y + h * i, z + dz * (j - .5) * wid + dx * lean * i, -dz * .4, .8, dx * .4, cu + E + (.5 - 2 * E) * j, cvv + E + (.5 - 2 * E) * i, col[0] * shade, col[1] * shade, col[2] * shade, sway * i, x + z); this.quad(f, f + 1, f + 3, f + 2); }
}
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
export const boxMat = (x, y, z, yaw = 0, pitch = 0, roll = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z);
// Matrix whose z axis runs from a to b, centred between them, kept upright.
export function spanMat(a, b) { Z.subVectors(b, a).normalize(); X.set(Z.z, 0, -Z.x).normalize(); Y.crossVectors(Z, X); return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }

/** Puts a pack into a geometry, reusing its buffers while they are big enough. */
export function fill(g, p, room = 1) {
  const ix = g.index, fits = ix && ix.array.constructor === p.index.constructor && ix.array.length >= p.index.length && Object.keys(p.at).every(k => g.attributes[k]?.array.length >= p.at[k][0].length);
  if (!fits) { if (ix) g.dispose(); for (const k in p.at) { const [a, size, norm] = p.at[k], c = Math.ceil(a.length * room / size) * size; g.setAttribute(k, new THREE.BufferAttribute(new a.constructor(c), size, norm)); } g.setIndex(new THREE.BufferAttribute(new p.index.constructor(Math.ceil(p.index.length * room)), 1)); }
  for (const k in p.at) { const a = g.attributes[k]; a.array.set(p.at[k][0]); if (fits) { a.clearUpdateRanges(); a.addUpdateRange(0, p.at[k][0].length); } a.needsUpdate = true; } g.index.array.set(p.index); if (fits) { g.index.clearUpdateRanges(); g.index.addUpdateRange(0, p.index.length); } g.index.needsUpdate = true;
  g.setDrawRange(0, p.index.length); g.userData.count = p.index.length; g.userData.cast = p.cast; g.boundingSphere ||= new THREE.Sphere(); g.boundingSphere.center.set(...p.sphere); g.boundingSphere.radius = p.sphere[3]; return g;
}

import { install } from './look-tree.js'; import { installSolids } from './look-rock.js'; installSolids(Geo); install(Geo);
