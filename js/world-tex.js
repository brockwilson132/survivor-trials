// World textures, all made in code: a tiling surface array (colour + height, normals), a leaf atlas and a decal atlas.
import * as THREE from 'three';
export const L = { BARK: 0, MOSS: 1, FLOOR: 2, MUD: 3, CONCRETE: 4, PLANK: 5, STEEL: 6, ROCK: 7, MASONRY: 8, BARK2: 9, ROPE: 10, PANEL: 11 };
const S = 512, M = S - 1, N = S * S;
export const mulberry = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
// Tiling value noise. fx, fy are lattice cells across the tile.
function fbm(fx, fy, oct, seed, gain = .5) {
  const out = new Float32Array(N), r = mulberry(seed); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const w = Math.min(S, fx << o), h = Math.min(S, fy << o), g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = r();
    const xi = new Int32Array(S), xj = new Int32Array(S), xf = new Float32Array(S); for (let x = 0; x < S; x++) { const u = x * w / S, i = u | 0, f = u - i; xi[x] = i; xj[x] = (i + 1) % w; xf[x] = f * f * (3 - 2 * f); }
    for (let y = 0; y < S; y++) { const v = y * h / S, j = v | 0, f = v - j, t = f * f * (3 - 2 * f), a = j * w, b = (j + 1) % h * w; for (let x = 0, k = y * S; x < S; x++, k++) { const i = xi[x], q = xj[x], e = xf[x], p = g[a + i] + (g[a + q] - g[a + i]) * e, s = g[b + i] + (g[b + q] - g[b + i]) * e; out[k] += (p + (s - p) * t) * amp; } }
    tot += amp; amp *= gain;
  }
  for (let i = 0; i < N; i++) out[i] /= tot; return out;
}
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// Paint something and repeat it across the tile edges.
const wrap = (g, x, y, r, f) => { for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) if (x + dx > -r && x + dx < S + r && y + dy > -r && y + dy < S + r) { g.save(); g.translate(x + dx, y + dy); f(g); g.restore(); } };
function litter(rnd) {
  const c = cv(S), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#231a10'; g.fillRect(0, 0, S, S);
  const cols = ['#4a3520', '#5a4125', '#6b4a26', '#3d2d1a', '#7a5a30', '#54401f', '#2f2a18', '#665431', '#463c22', '#80602f'];
  for (let i = 0; i < 2600; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * 6.3, l = 5 + rnd() * 12, w = l * (.28 + rnd() * .25), k = cols[rnd() * cols.length | 0], late = i / 2600;
    wrap(g, x, y, 24, g => { g.rotate(a); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(1.5, 2, l, w, 0, 0, 7); g.fill(); g.globalAlpha = .6 + late * .4; g.fillStyle = k; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .2, -w * 1.5, l, 0); g.quadraticCurveTo(-l * .2, w * 1.5, -l, 0); g.fill(); g.strokeStyle = 'rgba(20,12,5,.6)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); }); }
  for (let i = 0; i < 900; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * 6.3, l = 8 + rnd() * 16; wrap(g, x, y, 30, g => { g.rotate(a); g.strokeStyle = rnd() < .5 ? '#8a6a3c' : '#3a2a18'; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, 3, l, 0); g.stroke(); }); }
  for (let i = 0; i < 26; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * 6.3, l = 26 + rnd() * 50, w = 1.5 + rnd() * 3; wrap(g, x, y, 90, g => { g.rotate(a); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = w + 2; g.beginPath(); g.moveTo(-l, 2); g.lineTo(l, 4); g.stroke(); g.strokeStyle = '#5b4a36'; g.lineWidth = w; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 2); g.stroke(); }); }
  return g.getImageData(0, 0, S, S).data;
}
export function surfaceArrays(renderer) {
  const A = fbm(4, 4, 7, 11), B = fbm(16, 16, 5, 23), C = fbm(64, 64, 3, 37), V = fbm(22, 3, 5, 41, .55), V2 = fbm(40, 5, 4, 53), H = fbm(2, 40, 4, 61), W = fbm(3, 3, 4, 71), rnd = mulberry(5), lit = litter(rnd);
  const LN = 12, col = new Uint8Array(N * 4 * LN), nor = new Uint8Array(N * 2 * LN), h = new Float32Array(N);
  const put = (layer, strength, f) => {
    const o = layer * N * 4, q = [0, 0, 0, 0]; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { f(i, x, y, q); const p = o + i * 4; col[p] = cl(q[0], 0, 255); col[p + 1] = cl(q[1], 0, 255); col[p + 2] = cl(q[2], 0, 255); h[i] = cl(q[3]); col[p + 3] = h[i] * 255; }
    const n = layer * N * 2; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const dx = (h[y * S + (x + 1 & M)] - h[y * S + (x - 1 & M)]) * strength, dy = (h[(y + 1 & M) * S + x] - h[(y - 1 & M) * S + x]) * strength, l = 1 / Math.sqrt(dx * dx + dy * dy + 1); nor[n + i * 2] = (-dx * l * .5 + .5) * 255; nor[n + i * 2 + 1] = (-dy * l * .5 + .5) * 255; }
  };
  const mix = (q, r, g, b, k) => { q[0] += (r - q[0]) * k; q[1] += (g - q[1]) * k; q[2] += (b - q[2]) * k; };
  const bark = (r, g, b, warp, rough) => (i, x, y, q) => { // plates split by deep vertical furrows
    const j = ((y + W[i] * 60 & M) * S) + (x + W[(y * S) + (x + 170 & M)] * warp & M), ridge = Math.abs(V[j] * 2 - 1), pl = sm(.04, .34, ridge), fine = V2[j], crack = sm(.44, .56, H[(y * S) + ((x + W[i] * 90) & M)] * .75 + B[i] * .25);
    const ht = cl(pl * (.55 + fine * .45) * (1 - rough * .35 * (1 - crack)) + C[i] * .1), s = .22 + ht * .95 + (C[i] - .5) * .25; q[0] = r * s; q[1] = g * s; q[2] = b * s; q[3] = ht; mix(q, 118, 122, 104, sm(.6, .74, A[i]) * ht * .5); mix(q, 92, 48, 28, sm(.55, .3, ht) * .35); };
  put(L.BARK, 5, bark(124, 100, 78, 60, 1)); put(L.BARK2, 3.2, bark(128, 118, 102, 26, .6));
  put(L.MOSS, 3.4, (i, x, y, q) => { const c = C[i], b = B[i], s = .25 + c * .7 + b * .35; q[0] = 84 * s; q[1] = 98 * s; q[2] = 38 * s; mix(q, 132, 138, 48, sm(.55, .8, c) * .5); mix(q, 40, 66, 26, sm(.5, .3, A[i]) * .6); q[3] = cl(c * .6 + b * .5 - .05); });
  put(L.FLOOR, 1.7, (i, x, y, q) => { const p = i * 4, s = .62 + A[i] * .7; q[0] = lit[p] * s; q[1] = lit[p + 1] * s; q[2] = lit[p + 2] * s; q[3] = cl((lit[p] + lit[p + 1] + lit[p + 2]) / 330); mix(q, 58, 72, 26, sm(.55, .7, B[i] * .6 + A[i] * .4) * .55); });
  put(L.MUD, 2.6, (i, x, y, q) => { const peb = sm(.62, .7, B[i]), s = .5 + A[i] * .55 + C[i] * .22; q[0] = 78 * s; q[1] = 64 * s; q[2] = 46 * s; mix(q, 112 * s, 108 * s, 98 * s, peb * .7); q[3] = cl(A[i] * .5 + peb * .4 + C[i] * .12); });
  put(L.CONCRETE, 1.2, (i, x, y, q) => { const form = (y % 128 < 2 ? 1 : 0), jn = x % 256 < 2 ? 1 : 0, st = sm(.5, .72, V[i]), pit = sm(.76, .86, C[i]), cr = sm(.012, .0, Math.abs(A[i] - .5)) * sm(.56, .66, W[i]), s = .72 + B[i] * .3 + C[i] * .12; q[0] = 134 * s; q[1] = 133 * s; q[2] = 124 * s; mix(q, 72, 70, 60, st * .4); mix(q, 74, 84, 50, sm(.55, .75, W[i]) * .2); mix(q, 30, 30, 26, cl(form * .5 + jn * .5 + cr * .9 + pit * .25)); q[3] = cl(.72 + (B[i] - .5) * .25 - form * .35 - jn * .35 - cr * .6 - pit * .25); });
  put(L.PLANK, 2.8, (i, x, y, q) => { const n = x / 128 | 0, e = x % 128, gap = e < 4 || e > 124 ? 1 : 0, gr = V2[(y + n * 137 & M) * S + (x * 2 & M)], g2 = V[((y * .5 | 0) + n * 71 & M) * S + x], s = (.5 + gr * .45 + g2 * .3) * (.84 + (n * 37 % 5) * .07); q[0] = 124 * s; q[1] = 110 * s; q[2] = 90 * s; mix(q, 60, 72, 38, sm(.56, .72, A[i]) * .5); const nail = ((y - 40 & 255) < 6 && Math.abs(e - 64) < 40 && Math.abs(e - 64) > 34) ? 1 : 0; mix(q, 40, 26, 18, nail); if (gap) mix(q, 12, 10, 8, .85); q[3] = gap ? .1 : cl(.55 + gr * .4 - nail * .2); });
  put(L.STEEL, 2, (i, x, y, q) => { const ru = sm(.42, .62, A[i] * .6 + V[i] * .4), s = .8 + C[i] * .3; q[0] = 78 * s; q[1] = 86 * s; q[2] = 84 * s; mix(q, 112 * s, 58 * s, 28 * s, ru); mix(q, 60, 30, 18, ru * sm(.5, .7, B[i]) * .7); const riv = Math.hypot((x & 127) - 12, (y & 127) - 12) < 5 ? 1 : 0, ln = (x & 255) < 2 || (y & 255) < 2 ? 1 : 0; q[3] = cl(.5 + riv * .4 - ln * .3 + ru * (C[i] - .5) * .5); if (ln) mix(q, 20, 18, 16, .6); });
  put(L.ROCK, 4.5, (i, x, y, q) => { const a = Math.abs(A[i] * 2 - 1), b = Math.abs(B[i] * 2 - 1), ht = cl(.25 + a * .75 + b * .3 - H[i] * .15), s = .4 + ht * .7 + (C[i] - .5) * .2; q[0] = 98 * s; q[1] = 98 * s; q[2] = 92 * s; mix(q, 74, 88, 44, sm(.5, .66, W[i] * .5 + B[i] * .5) * .6); q[3] = ht; });
  put(L.MASONRY, 3.6, (i, x, y, q) => { const row = y / 64 | 0, xx = x + (row % 2) * 58 + (row * 41 % 17) & M, wd = 128, n = xx / wd | 0, ex = Math.min(xx % wd, wd - xx % wd) + (B[i] - .5) * 9, ey = Math.min(y % 64, 64 - y % 64) + (B[(i + 777) % N] - .5) * 8, e = sm(2, 9, Math.min(ex, ey)), tone = .78 + ((row * 7 + n * 13) % 7) * .06, s = (.5 + B[i] * .35 + C[i] * .25) * tone; q[0] = 128 * s; q[1] = 122 * s; q[2] = 106 * s; mix(q, 44, 42, 34, (1 - e) * .8); mix(q, 70, 86, 38, sm(.52, .66, A[i]) * .6); q[3] = cl(e * (.7 + C[i] * .3)); });
  put(L.ROPE, 3, (i, x, y, q) => { const t = ((x * 4 + y * 8) & 127) / 127, r = Math.sin(t * Math.PI), s = .35 + r * .65 + (C[i] - .5) * .4; q[0] = 142 * s; q[1] = 120 * s; q[2] = 84 * s; q[3] = r; });
  put(L.PANEL, 1.4, (i, x, y, q) => { const ln = (x & 255) < 3 || (y & 255) < 3 ? 1 : 0, s = .88 + C[i] * .12 + (A[i] - .5) * .16; q[0] = q[1] = q[2] = 176 * s; if (ln) mix(q, 40, 42, 44, .8); q[3] = ln ? .2 : .6 + C[i] * .08; });
  const mk = (d, f) => { const t = new THREE.DataArrayTexture(d, S, S, LN); t.format = f; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  const map = mk(col, THREE.RGBAFormat); map.colorSpace = THREE.SRGBColorSpace; return { map, normal: mk(nor, THREE.RGFormat) };
}
// Canvas to texture without dark fringes: empty pixels take the average leaf colour.
function cutout(c, fill, renderer) {
  const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * a + fill[k] * (1 - a); }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), c.width, c.height, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}
// Four cells: 0 conifer bough, 1 fern frond, 2 hanging moss and ivy, 3 broadleaf spray. Row 0 of the image is v = 0, where the stem starts.
export function leafAtlas(renderer) {
  const c = cv(1024), g = c.getContext('2d', { willReadFrequently: true }), r = mulberry(9), T = 512, cell = (x, y, f) => { g.save(); g.beginPath(); g.rect(x * T + 3, y * T + 3, T - 6, T - 6); g.clip(); g.translate(x * T, y * T); f(); g.restore(); };
  const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`; g.lineCap = 'round';
  cell(0, 0, () => { // bough: flat sprays along a bending stem
    const twig = (l, lite) => { g.strokeStyle = hsl(30, 24, 15); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l, 0); g.stroke(); const n = l / 4.4 | 0; for (let i = 0; i <= n; i++) { const px = i / n * l, q = 7 + 4 * (1 - i / n) + r() * 3; for (const s of [-1, 1]) { g.strokeStyle = hsl(78 + r() * 50, 17 + r() * 16, 13 + r() * 13 + lite); g.lineWidth = 2.5 + r() * 1.1; g.beginPath(); g.moveTo(px, 0); g.lineTo(px + q * .55, s * q * (.75 + r() * .3)); g.stroke(); } } };
    const spray = (x, y, a, l, w, lite) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = hsl(28, 28, 15); g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(l, 0); g.stroke(); const n = Math.max(2, l / 29 | 0); for (let i = 1; i <= n; i++) for (const s of [-1, 1]) { g.save(); g.translate(i / (n + .4) * l, 0); g.rotate(s * (.72 + r() * .25)); twig((1 - i / n * .62) * Math.min(62, l * .42) * (.75 + r() * .4), lite + r() * 5); g.restore(); } g.translate(l * .8, 0); twig(l * .22, lite + 6); g.restore(); };
    g.strokeStyle = hsl(26, 28, 14); g.lineWidth = 11; g.beginPath(); g.moveTo(256, 0); g.quadraticCurveTo(262, 250, 254, 470); g.stroke();
    for (let i = 0; i < 12; i++) { const t = .05 + i / 12.6, y = t * 480, l = (1 - t * .66) * 232 * (.72 + r() * .36) * (t < .12 ? .6 : 1); for (const s of [-1, 1]) spray(256, y, Math.PI / 2 - s * (1.02 - t * .5 + r() * .22), l, 4, s * 2 + t * 5); } spray(254, 420, Math.PI / 2, 85, 4, 8);
  });
  cell(1, 0, () => { g.strokeStyle = hsl(60, 30, 20); g.lineWidth = 7; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 500); g.stroke(); for (let i = 0; i < 29; i++) { const t = i / 29, y = 14 + t * 486, l = Math.sin(Math.min(1, t * 3.2 + .22) * 1.571) * (1 - t * t * .94) * 215; for (const s of [-1, 1]) { const li = 19 + r() * 13 + t * 7, hu = 80 + r() * 22; g.fillStyle = hsl(hu, 33, li); g.save(); g.translate(256, y); g.rotate(s > 0 ? .3 : Math.PI - .3); g.beginPath(); g.moveTo(0, -5); for (let k = 0; k <= 9; k++) { const q = k / 9; g.lineTo(q * l, -(1 - q * .8) * 6.5 - 1); g.lineTo((q + .05) * l, -(1 - q * .8) * 3 - .5); } for (let k = 9; k >= 0; k--) { const q = k / 9; g.lineTo((q + .05) * l, (1 - q * .8) * 3 + .5); g.lineTo(q * l, (1 - q * .8) * 6.5 + 1); } g.fill(); g.restore(); } } });
  cell(0, 1, () => { for (let i = 0; i < 110; i++) { let x = 20 + r() * 472, y = 0; const len = 130 + r() * 370 * (.4 + .6 * Math.sin(x / 512 * 3.14)), li = 15 + r() * 17, w = 2 + r() * 3; g.strokeStyle = hsl(66 + r() * 26, 18 + r() * 12, li); while (y < len) { const nx = x + (r() - .5) * 10, ny = y + 10 + r() * 8; g.lineWidth = w * (1.2 - y / len) + 1; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); if (r() < .75) { g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + (r() - .5) * 24, ny + 4 + r() * 12); g.stroke(); } x = nx; y = ny; } } });
  cell(1, 1, () => { const leaf = (x, y, a, l) => { g.save(); g.translate(x, y); g.rotate(a); const li = 14 + r() * 17, hu = 76 + r() * 34; g.fillStyle = hsl(hu, 28, li); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .25, -l * .5, l * .75, -l * .36, l, 0); g.bezierCurveTo(l * .75, l * .36, l * .25, l * .5, 0, 0); g.fill(); g.strokeStyle = hsl(hu, 26, li + 5); g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .9, 0); g.stroke(); g.restore(); };
    for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + (i - 4) * .27, l = 300 + r() * 170 - Math.abs(i - 4) * 26, ex = 256 + Math.cos(a) * l, ey = Math.sin(a) * l; g.strokeStyle = hsl(30, 30, 16); g.lineWidth = 5; g.beginPath(); g.moveTo(256, 0); g.quadraticCurveTo(256, l * .5, ex, ey); g.stroke(); for (let k = 0; k < 25; k++) { const t = .2 + k / 25 * .8, x = 2 * (1 - t) * t * 256 + (1 - t) * (1 - t) * 256 + t * t * ex, y = 2 * (1 - t) * t * l * .5 + t * t * ey; leaf(x, y, a + (k % 2 ? 1 : -1) * (.5 + r() * .7), 30 + r() * 26); } } });
  return cutout(c, [44, 54, 24], renderer);
}
// Four decal cells: blood pool, blood spatter, mud, scorch.
export function decalAtlas(renderer) {
  const c = cv(512), g = c.getContext('2d', { willReadFrequently: true }), r = mulberry(77), T = 256; const cell = (x, y, f) => { g.save(); g.beginPath(); g.rect(x * T + 2, y * T + 2, T - 4, T - 4); g.clip(); g.translate(x * T + 128, y * T + 128); f(); g.restore(); };
  const blob = (R, n, j) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.283, q = R * (1 - j + j * 2 * (.5 + .25 * Math.sin(a * 3 + 1) + .25 * Math.sin(a * 5 + 2))); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); };
  cell(0, 0, () => { g.fillStyle = '#3a0505'; blob(84, 70, .22); g.fillStyle = '#520808'; blob(70, 70, .2); g.fillStyle = '#6a0c0b'; g.globalAlpha = .6; g.beginPath(); g.ellipse(-14, -18, 36, 24, .5, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#420606'; for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = 86 + r() * 34; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 1.5 + r() * 6, 0, 7); g.fill(); } });
  cell(1, 0, () => { for (let i = 0; i < 130; i++) { const a = r() * 6.3, d = Math.pow(r(), .7) * 112, s = (1 - d / 130) * 10 * r() + 1.4; g.fillStyle = r() < .5 ? '#4a0707' : '#610a0a'; g.save(); g.rotate(a); g.beginPath(); g.ellipse(d, 0, s * (1 + d / 55), s, 0, 0, 7); g.fill(); g.restore(); } });
  const soft = (col, k) => { const q = g.createRadialGradient(0, 0, 8, 0, 0, 118); q.addColorStop(0, col + 'ee'); q.addColorStop(.55, col + 'aa'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(-128, -128, 256, 256); for (let i = 0; i < k; i++) { const a = r() * 6.3, d = r() * 108; g.globalAlpha = .5 * r(); g.fillStyle = col; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 11, 0, 7); g.fill(); } g.globalAlpha = 1; };
  cell(0, 1, () => soft('#2e2315', 90)); cell(1, 1, () => soft('#0b0908', 120)); return cutout(c, [60, 8, 8], renderer);
}
