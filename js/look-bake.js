// Shared noise and texture baker for the look files (landscape, skin, cloth, props). Owned by the graphics agent.
// Pure maths on typed arrays; only finish() and the canvas helpers need a page. Bake once at load, never during play.
//
//   import { fbm, cells, Pack, canvas, tileDraw } from './look-bake.js';
//   const n = 256, big = fbm(n, 4, 4, 6, 11), cell = cells(n, 12, 12, .9, 21, big, 20);    // seed is the number before the warp
//   const p = new Pack(n, 2);                                                              // two layers of n x n
//   p.layer(0, 4, (i, x, y, q) => { q.set(120, 90, 60); q.mix(20, 15, 10, big[i]); q.h = cell.e[i]; q.rough = .8; });   // 4 = relief strength
//   const { map, normal } = p.array(renderer);   // or p.textures(renderer, layer) for plain 2D textures
//
//   map     rgb = albedo (sRGB), a = height          normal  rg = slope, b = roughness, a = occlusion taken from the height
//   GLSL:   vec4 nr = texture(normal, uv); vec2 slope = nr.xy * 2. - 1.; float rough = nr.z, ao = nr.w;
//
// Everything tiles. Keep textures at 1024 or less; bytes(texture) gives the size with mipmaps, tally() the running total.
import * as THREE from '../vendor/three.core.js';
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
/** Repeatable random numbers from a seed. */
export const rand = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Multi-octave value noise, 0..1, on an n x n tile. fx, fy: lattice cells across the tile (make them unequal for streaks). */
export function fbm(n, fx, fy, oct, seed, gain = .5) {
  const out = new Float32Array(n * n), r = rand(seed), xi = new Int32Array(n), xj = new Int32Array(n), xf = new Float32Array(n); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) { const w = Math.min(n, fx << o), h = Math.min(n, fy << o), g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = r();
    for (let x = 0; x < n; x++) { const u = x * w / n, i = u | 0, f = u - i; xi[x] = i; xj[x] = (i + 1) % w; xf[x] = f * f * (3 - 2 * f); }
    for (let y = 0; y < n; y++) { const v = y * h / n, j = v | 0, f = v - j, t = f * f * (3 - 2 * f), a = j * w, b = (j + 1) % h * w; for (let x = 0, k = y * n; x < n; x++, k++) { const i = xi[x], q = xj[x], e = xf[x], p = g[a + i] + (g[a + q] - g[a + i]) * e, s = g[b + i] + (g[b + q] - g[b + i]) * e; out[k] += (p + (s - p) * t) * amp; } }
    tot += amp; amp *= gain; }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
/** Tiling cellular noise. e: distance to the nearest edge between cells, d: distance to the cell centre, id: a random value per cell. */
export function cells(n, nx, ny, jit, seed, warp, wa = 0) {
  const r = rand(seed), px = new Float32Array(nx * ny), py = new Float32Array(nx * ny), pi = new Float32Array(nx * ny), N = n * n; for (let i = 0; i < nx * ny; i++) { px[i] = .5 + (r() - .5) * jit; py[i] = .5 + (r() - .5) * jit; pi[i] = r(); }
  const e = new Float32Array(N), id = new Float32Array(N), d = new Float32Array(N); for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) { const wx = warp ? (warp[k] - .5) * wa : 0, wy = warp ? (warp[(k + (n >> 1) * n + 37) % N] - .5) * wa : 0, u = (x + wx + n) * nx / n, v = (y + wy + n) * ny / n, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, q = 0;
    for (let m = -1; m <= 1; m++) for (let o = -1; o <= 1; o++) { const c = ((j + m) % ny + ny) % ny * nx + ((i + o) % nx + nx) % nx, dx = i + o + px[c] - u, dy = j + m + py[c] - v, t = Math.sqrt(dx * dx + dy * dy); if (t < a) { b = a; a = t; q = c; } else if (t < b) b = t; } e[k] = b - a; id[k] = pi[q]; d[k] = a; }
  return { e, id, d };
}
/** Smooth 3D noise, 0..1, for displacing vertices. Same result on the page and in a worker. */
const h3 = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise3(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w); const f = (a, b) => { const p = h3(i, j + a, k + b); return p + (h3(i + 1, j + a, k + b) - p) * u; }, a = f(0, 0), b = f(0, 1); return a + (f(1, 0) - a) * v + (b + (f(1, 1) - b) * v - a - (f(1, 0) - a) * v) * w; }
export const fbm3 = (x, y, z, o = 3) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += noise3(x, y, z) * a; t += a; a *= .5; x = x * 2.03 + 11; y = y * 2.03 + 5; z = z * 2.03 + 23; } return s / t; };
/** Canvas and context for hand-drawn parts. */
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
/** Draw f around (x, y) and again over the opposite edges, so the result tiles. r: how far f reaches. */
export const tileDraw = (g, n, x, y, r, f) => { for (const dx of [0, -n, n]) for (const dy of [0, -n, n]) if (x + dx > -r && x + dx < n + r && y + dy > -r && y + dy < n + r) { g.save(); g.translate(x + dx, y + dy); f(g); g.restore(); } };
export const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
class Px { set(r, g, b, s = 1) { this.r = r * s; this.g = g * s; this.b = b * s; return this; } mix(r, g, b, k) { k = cl(k); this.r += (r - this.r) * k; this.g += (g - this.g) * k; this.b += (b - this.b) * k; return this; } }
/** Packs albedo, height, slope, roughness and occlusion into two RGBA8 maps. */
export class Pack {
  constructor(n, layers = 1) { this.n = n; this.layers = layers; this.col = new Uint8Array(n * n * 4 * layers); this.nor = new Uint8Array(n * n * 4 * layers); }
  /** f(i, x, y, q): fill q.r q.g q.b (0..255), q.h (0..1), q.rough (0..1). Occlusion compares the height with its surroundings. */
  layer(k, relief, f, ao = 1) {
    const n = this.n, N = n * n, q = new Px(), h = new Float32Array(N), o = k * N * 4, { col, nor } = this, b = v => v < 0 ? 0 : v > 255 ? 255 : v; for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { q.set(128, 128, 128); q.h = .5; q.rough = .85; f(i, x, y, q); const p = o + i * 4; col[p] = b(q.r); col[p + 1] = b(q.g); col[p + 2] = b(q.b); h[i] = cl(q.h); col[p + 3] = h[i] * 255; nor[p + 2] = cl(q.rough) * 255; }
    const wide = blur(h, n, Math.max(2, n >> 6)); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const l = y * n + (x + n - 1) % n, r = y * n + (x + 1) % n, u = (y + n - 1) % n * n + x, d = (y + 1) % n * n + x, dx = (h[r] - h[l]) * relief * n / 512, dy = (h[d] - h[u]) * relief * n / 512, s = 1 / Math.sqrt(dx * dx + dy * dy + 1), p = o + i * 4; nor[p] = (-dx * s * .5 + .5) * 255; nor[p + 1] = (-dy * s * .5 + .5) * 255; nor[p + 3] = cl(1 - Math.max(0, wide[i] - h[i]) * 1.9 * ao) * 255; } return this;
  }
  array(renderer, an = 4) { const mk = d => { const t = new THREE.DataArrayTexture(d, this.n, this.n, this.layers); t.wrapS = t.wrapT = THREE.RepeatWrapping; return finish(t, renderer, an); }, map = mk(this.col), normal = mk(this.nor); map.colorSpace = THREE.SRGBColorSpace; return { map, normal }; }
  textures(renderer, k = 0, an = 4) { const b = this.n * this.n * 4, mk = d => { const t = new THREE.DataTexture(d.slice(k * b, k * b + b), this.n, this.n); t.wrapS = t.wrapT = THREE.RepeatWrapping; return finish(t, renderer, an); }, map = mk(this.col), normal = mk(this.nor); map.colorSpace = THREE.SRGBColorSpace; return { map, normal }; }
}
/** Tiling box blur, run twice. */
export function blur(a, n, r) { let s = a; for (const step of [1, n, 1, n]) { const o = new Float32Array(n * n), w = 1 / (2 * r + 1); for (let l = 0; l < n; l++) { const b = step === 1 ? l * n : l; let t = 0; for (let i = -r; i <= r; i++) t += s[b + (i + n) % n * step]; for (let i = 0; i < n; i++) { o[b + i * step] = t * w; t += s[b + (i + r + 1) % n * step] - s[b + (i - r + n) % n * step]; } } s = o; } return s; }
let total = 0;
/** Mipmaps, filtering and the memory tally. Every baked texture passes through here. */
export function finish(t, renderer, an = 4) { t.type ??= THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(an, renderer?.capabilities.getMaxAnisotropy() ?? 1); t.needsUpdate = true; total += bytes(t); return t; }
export const bytes = t => { if (t.userData?.bytes) return t.userData.bytes; const { width: w, height: h, depth: d = 1 } = t.image; return Math.round(w * h * d * (t.format === THREE.RGFormat ? 2 : t.format === THREE.RedFormat ? 1 : 4) * (t.type === THREE.HalfFloatType ? 2 : 1) * (t.generateMipmaps ? 4 / 3 : 1)); };
export const tally = () => total;
/** Cut-out images lose coverage as they shrink. Returns, for each mip level, the factor that keeps the share of pixels above the cutoff the same. */
export function coverage(rgba, n, cut = .5, levels = 9) { let a = new Float32Array(n * n), m = n; for (let i = 0; i < a.length; i++) a[i] = rgba[i * 4 + 3] / 255; const share = (a, k) => { let c = 0; for (const v of a) if (v * k >= cut) c++; return c / a.length; }, want = share(a, 1), out = [1];
  for (let l = 1; l < levels; l++) { const h = m >> 1, b = new Float32Array(h * h); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) b[y * h + x] = (a[y * 2 * m + x * 2] + a[y * 2 * m + x * 2 + 1] + a[(y * 2 + 1) * m + x * 2] + a[(y * 2 + 1) * m + x * 2 + 1]) / 4; a = b; m = h; let lo = .5, hi = 6; for (let i = 0; i < 14; i++) { const k = (lo + hi) / 2; share(a, k) < want ? lo = k : hi = k; } out.push((lo + hi) / 2); } return out; }
