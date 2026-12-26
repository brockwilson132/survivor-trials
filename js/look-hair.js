// The picture every lock of hair is cut from: eight locks side by side, roots at the top, drawn strand by strand when the game loads. Nothing to download.
//   lockTexture()   red: how light a strand is, green: cover, blue: a number of its own per strand
// Smaller copies keep the same share of covered pixels, so hair does not go bald with distance.
import * as THREE from 'three';
const W = 1024, H = 512, N = 8, CW = W / N; let T = null;
export function lockPixels() {
  const d = new Uint8Array(W * H * 4); let s = 9241; const r = () => (s = s * 48271 % 2147483647) / 2147483647;
  // strands, clumps they gather in, how early ends start, half width at the root 0..1
  const KIND = [[74, 3, .70, .92], [70, 4, .62, .90], [78, 2, .76, .94], [66, 5, .58, .88], [40, 3, .55, .90], [30, 4, .50, .92], [46, 1, .66, .62], [11, 11, .45, .95]];
  KIND.forEach(([n, clumps, early, half], c) => { const mid = c * CW + CW / 2, C = Array.from({ length: clumps }, (_, i) => ({ x: ((i + .5) / clumps * 2 - 1) * half * .82 + (r() - .5) * .16, end: early + (1 - early) * (.45 + .55 * r()) * (1 - .25 * Math.abs((i + .5) / clumps * 2 - 1)), w: r() * 6 }));
    for (let k = 0; k < n; k++) { const g = C[Math.min(clumps - 1, (k * 7 + (r() * clumps | 0)) % clumps)], back = 1 - k / n, x0 = Math.max(-half, Math.min(half, g.x + (r() + r() - 1) * half * (clumps > 6 ? .3 : 1.5 / Math.sqrt(clumps)))), end = Math.min(.985, g.end * (.80 + .22 * r())), pull = clumps > 6 ? .1 : .45 + r() * .45, ph = r() * 6.3, wob = .015 + r() * .03, wd = (1.1 + r() * 1.1) * (c === 7 ? .8 : 1), tone = (.42 + .58 * r()) * (1 - back * .38), id = r() * 255, from = r() ** 1.6 * .13 * H; // roots begin at different places, so no lock starts with a straight edge
      for (let y = from | 0, h = end * H; y < h; y++) { const t = y / h, v = y / H, x = mid + (x0 + (g.x * .92 - x0) * pull * t ** 1.6 + wob * Math.sin(v * 5 + ph) * v + .05 * Math.sin(v * 3 + g.w) * v) * CW * .5, w = wd * (t > .55 ? 1 - .72 * ((t - .55) / .45) : 1) * Math.min(1, .45 + (y - from) / 30); for (let X = Math.floor(x - w - 1); X <= x + w + 1; X++) { if (X < c * CW + 1 || X > c * CW + CW - 2) continue; const e = (X - x) / w, cov = Math.max(0, Math.min(1, w + .5 - Math.abs(X - x))); if (cov <= 0) continue; const o = (y * W + X) * 4, l = tone * (1 - .45 * e * e) * (.90 + .10 * Math.sin(v * 23 + ph)) * 255; d[o] += (Math.max(0, Math.min(255, l)) - d[o]) * cov; d[o + 2] += (id - d[o + 2]) * cov; d[o + 1] = Math.max(d[o + 1], cov * 255); } } } });
  // Color runs on into the gaps, or edges would turn black in the smaller copies
  for (let y = 0; y < H; y++) for (let c = 0; c < N; c++) { let last = 110; for (let k = 0; k < 2; k++) for (let i = 0; i < CW; i++) { const o = (y * W + c * CW + (k ? CW - 1 - i : i)) * 4; if (d[o + 1] > 90) last = d[o]; else if (!k || d[o] < 8) d[o] = last; } }
  for (let i = 3; i < d.length; i += 4) d[i] = 255; return d;
}
export function lockTexture() {
  if (T) return T; const mips = []; let d = lockPixels(), w = W, h = H, want = null; for (;;) { const share = k => { let n = 0; for (let i = 1; i < d.length; i += 4) if (d[i] * k > 127) n++; return n / (w * h); }; if (want === null) want = share(1); else if (w >= 16) { let lo = .5, hi = 4; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; share(m) < want ? lo = m : hi = m; } const o = new Uint8Array(d); for (let i = 1; i < o.length; i += 4) o[i] = Math.min(255, o[i] * hi); mips.push({ data: o, width: w, height: h }); } if (!mips.length || w < 16) mips.push({ data: d, width: w, height: h });
    if (w === 1 && h === 1) break; const W2 = Math.max(1, w >> 1), H2 = Math.max(1, h >> 1), q = new Uint8Array(W2 * H2 * 4), sx = w > 1 ? 1 : 0, sy = h > 1 ? 1 : 0; for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) for (let c = 0; c < 4; c++) { const a = (y * (1 + sy) * w + x * (1 + sx)) * 4 + c; q[(y * W2 + x) * 4 + c] = (d[a] + d[a + sx * 4] + d[a + sy * w * 4] + d[a + sy * w * 4 + sx * 4]) / 4; } d = q; w = W2; h = H2; }
  T = new THREE.DataTexture(mips[0].data, W, H); T.mipmaps = mips; T.generateMipmaps = false; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.anisotropy = 4; T.needsUpdate = true; return T;
}
