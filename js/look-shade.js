// Look: skylight worked out once for a standing map, from above. Every 52 cm it holds how much open sky the ground sees, how high that ground is, and how high the things standing there are.
// Walls, crates and rocks then sit in soft shade that reaches a couple of metres out, at any distance and without a draw call: one texture read per pixel of ground and walls (look-mat.js, LIT).
import * as THREE from 'three';
const N = 512, SIZE = 264, S = SIZE / N, TALL = 3.4, REACH = [1, 2, 4, 8], DIRS = 12;
export const SHADE = { map: { value: null }, on: { value: 0 } };

const open = new Float32Array(N * N).fill(1);
/** How much sky the ground sees here, 0 to 1. For things that are set out on it. */
export const skyAt = (x, z) => SHADE.on.value ? open[Math.max(0, Math.min(N - 1, Math.floor((z + SIZE / 2) / S))) * N + Math.max(0, Math.min(N - 1, Math.floor((x + SIZE / 2) / S)))] : 1;
/** Arenas that use it. */
export const SHADED = new Set(['stadium', 'horn', 'meadow', 'flood', 'frost', 'clock']);
export function createShade(G) {
  const data = new Uint16Array(N * N * 4), half = THREE.DataUtils.toHalfFloat, tex = SHADE.map.value = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const low = new Float32Array(N * N), top = new Float32Array(N * N), ways = []; for (let d = 0; d < DIRS; d++) for (const r of REACH) { const a = d / DIRS * 6.2832, i = Math.round(Math.cos(a) * r), j = Math.round(Math.sin(a) * r); ways.push(i, j, 1 / (Math.hypot(i, j) * S)); }
  const rows = (W, a, b) => { for (let j = a; j < b; j++) for (let i = 0; i < N; i++) { const x = (i + .5) * S - SIZE / 2, z = (j + .5) * S - SIZE / 2, h = Math.max(-20, W.height(x, z)), k = j * N + i; low[k] = h; top[k] = Math.max(h, Math.min(h + TALL, W.solids.ground(x, h + TALL, z))); } };
  const shade = (a, b) => { for (let j = a; j < b; j++) for (let i = 0; i < N; i++) { const k = j * N + i, h = low[k]; let sum = 0, up = top[k] - h; for (let d = 0, w = 0; d < DIRS; d++) { let t = 0; for (let r = 0; r < REACH.length; r++, w += 3) { const x = i + ways[w], z = j + ways[w + 1]; if (x < 0 || z < 0 || x >= N || z >= N) continue; const q = z * N + x, rise = top[q] - h; if (r === 0 && rise > up) up = rise; const s = rise * ways[w + 2]; if (s > t) t = s; } sum += t * t / (1 + t * t); } data[k * 4] = half(open[k] = 1 - sum / DIRS); data[k * 4 + 1] = half(h); data[k * 4 + 2] = half(up); } };
  const S1 = { /** The work in pieces, one per frame. */ steps(W) { SHADE.on.value = 0; if (!SHADED.has(W.arena)) return []; const l = []; for (let j = 0; j < N; j += 32) l.push(() => rows(W, j, j + 32)); for (let j = 0; j < N; j += 64) l.push(() => shade(j, j + 64)); l.push(() => { tex.needsUpdate = true; SHADE.on.value = 1; }); return l; }, place(W) { for (const f of S1.steps(W)) f(); } };
  return S1;
}
