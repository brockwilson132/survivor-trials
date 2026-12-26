// Look: the landscape's surfaces from art/land, photographs of real ground, bark and stone in ASTC, which the headset's graphics chip reads without unpacking.
// Twice as sharp as the drawn ones in look-tex.js and a quarter of their memory. Made by tools/look-photo.py; where the pictures come from: art/land/SOURCES.md
//   await loadLand(renderer)   before the world is made. land() -> { map, normal } like surfaces() in look-tex.js, or null: then the drawn ones are used.
import * as THREE from 'three';
export const LAYERS = 13; const S = 1024, B = 6; let got = null;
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
