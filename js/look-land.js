// Look: the landscape's surfaces from art/land, photographs of real ground, bark and stone in ASTC, which the headset's graphics chip reads without unpacking.
// Twice as sharp as the drawn ones in look-tex.js and a quarter of their memory. Made by tools/look-photo.py; where the pictures come from: art/land/SOURCES.md
//   await loadLand(renderer)   before the world is made. land() -> { map, normal } like surfaces() in look-tex.js, or null: then the drawn ones are used.
import * as THREE from 'three';
/** 13 is sand; the drawn surfaces end before it. */ export const LAYERS = 14, SAND = 13; const S = 1024, B = 6; let got = null;
export async function loadLand(renderer, base = new URL('../art/land/', import.meta.url)) {
  if (!renderer.extensions.has('WEBGL_compressed_texture_astc') || new URLSearchParams(globalThis.location?.search || '').has('drawn')) return null;
  const sizes = []; for (let w = S; w >= 1; w >>= 1) sizes.push(w); const bytes = sizes.map(w => Math.ceil(w / B) ** 2 * 16), all = bytes.reduce((a, b) => a + b, 0);
  try {
    const parts = await Promise.all(Array.from({ length: LAYERS }, async (_, k) => { const r = await fetch(new URL(k + '.bin', base), { signal: AbortSignal.timeout(30000) }); /* a download that hangs must not keep the game from starting */ if (!r.ok) throw Error(k + '.bin ' + r.status); const d = new Uint8Array(await r.arrayBuffer()); if (d.length !== all * 2) throw Error(k + '.bin has the wrong size'); return d; }));
    const make = (from, space) => { let o = from; const mips = sizes.map((w, i) => { const d = new Uint8Array(bytes[i] * LAYERS); parts.forEach((p, k) => d.set(p.subarray(o, o + bytes[i]), k * bytes[i])); o += bytes[i]; return { data: d, width: w, height: w }; }), t = new THREE.CompressedArrayTexture(mips, S, S, LAYERS, THREE.RGBA_ASTC_6x6_Format, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.colorSpace = space; t.userData.bytes = all * LAYERS; t.needsUpdate = true; return t; };
    got = { map: make(0, THREE.SRGBColorSpace), normal: make(all, THREE.NoColorSpace) };
  } catch (e) { console.warn('Drawn surfaces are used: ' + e.message); got = null; } return got;
}
export const land = () => got;
// Photographed skies, each a picture of the whole sky from straight below: 0 clear day, 1 winter day, 2 red evening, 3 cloud alone. Made by tools/look-sky.py. weather.js draws them.
export const SUNS = [.654, .776, .95]; let skies = null; // where the sun stands in each, clockwise from the top
export async function loadSky(renderer, base = new URL('../art/', import.meta.url)) {
  if (!renderer.extensions.has('WEBGL_compressed_texture_astc') || new URLSearchParams(globalThis.location?.search || '').has('drawn')) return null;
  try { const r = await fetch(new URL('sky.bin', base), { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error(r.status); const d = new Uint8Array(await r.arrayBuffer()), mips = [], N = 4; let one = 0; for (let w = S; w >= 1; w >>= 1) one += Math.ceil(w / B) ** 2 * 16; if (d.length !== one * N) throw Error('wrong size'); for (let w = S, o = 0; w >= 1; w >>= 1) { const b = Math.ceil(w / B) ** 2 * 16, m = new Uint8Array(b * N); for (let k = 0; k < N; k++) m.set(d.subarray(k * one + o, k * one + o + b), k * b); mips.push({ data: m, width: w, height: w }); o += b; }
    const t = new THREE.CompressedArrayTexture(mips, S, S, N, THREE.RGBA_ASTC_6x6_Format, THREE.UnsignedByteType); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; skies = t;
  } catch (e) { console.warn('Drawn sky is used: ' + e.message); } return skies;
}
export const sky = () => skies;
// Photographed ferns, needles and leaves with their cut-outs: the leaf array's two layers one above the other. Made by tools/look-leaf.py; js/look-tex.js lays them over the drawn ones.
let leaves = null;
export async function loadLeaves(base = new URL('../art/', import.meta.url)) {
  if (new URLSearchParams(globalThis.location?.search || '').has('drawn')) return null;
  try { const r = await fetch(new URL('leaf.webp', base), { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error(r.status); leaves = await createImageBitmap(await r.blob()); } catch (e) { console.warn('Drawn leaves are used: ' + e.message); } return leaves;
}
export const leafPhoto = () => leaves;
