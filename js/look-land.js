// Look: the landscape's surfaces from art/land, photographs of real ground, bark and stone in ASTC, which the headset's graphics chip reads without unpacking.
// Twice as sharp as the drawn ones in look-tex.js and a quarter of their memory. Made by tools/look-photo.py; where the pictures come from: art/land/SOURCES.md
//   loadLand(renderer)   before the world is made; doesn't wait. land() -> { map, normal } like surfaces() in look-tex.js, or null: then the drawn ones are used.
//   landed(early)        fetches the pictures. Until a layer is there it has its average color (AVG, SKY_AVG: the last block of each picture; write them again with tools/look-average.mjs when the pictures change).
//   sendLand(renderer)   once a frame: hands at most one layer to the graphics chip
import * as THREE from 'three';
/** 13 is sand, 14 the scanned rocks and 15 the crates, chests and barriers of look-shape.js; the drawn surfaces end before them. */ export const LAYERS = 16, SAND = 13; const S = 1024, B = 6; let got = null, skies = null, asked = null; const fresh = [];
const AVG = '/P3///////9MTEVFODhlZfz9////////gICAgObmg4P8/f///////zg4PDwdHX5+/P3///////+Cgn9/+vqOjvz9////////TEw+PjExVFT8/f///////4+PkJDi4nNz/P3///////82Ni0tHR1SUvz9////////gIB/f4uLkpL8/f///////3Z2c3Nqapub/P3///////+AgICAzc36+vz9////////YmJYWFBQtbX8/f///////3x8gICCgvX1/P3///////9JST4+OTl/f/z9////////f39/f5yc+Pj8/f///////01NTU1ERGxs/P3///////+GhoWFzc3Z2fz9////////YmJdXVFRgoL8/f///////4ODg4Pm5vDw/P3///////9RUUtLQEBzc/z9////////f3+AgObmg4P8/f///////29vXV1DQ6Gh/P3///////9/f39/6uq/v/z9////////pKSkpKSkoKD8/f///////39/f3+Zmfn5/P3///////9GRjk5JSVZWfz9////////gIB/f8vLkZH8/f///////6Skk5N6en9//P3///////+AgH9//f3w8Pz9////////a2tjY1NTjIz8/f///////35+hITb2////P3///////9kZFRURkaMjPz9////////gICAgLKyxsY=';
const SKY_AVG = '/P3///////+UlLOzycn///z9////////jIyTk5WV///8/f///////7Ozm5utrf///P3///////+BgYGBgYH//w==';
const sizes = []; for (let w = S; w >= 1; w >>= 1) sizes.push(w); const bytes = sizes.map(w => Math.ceil(w / B) ** 2 * 16), all = bytes.reduce((a, b) => a + b, 0), able = R => R.extensions.has('WEBGL_compressed_texture_astc') && !new URLSearchParams(globalThis.location?.search || '').has('drawn');
/** An array of pictures in which every layer is one color; block(k) gives it. */
const blank = (n, space, block) => { const mips = sizes.map((w, i) => { const one = bytes[i], d = new Uint8Array(one * n); for (let k = 0; k < n; k++) { const at = k * one; d.set(block(k), at); for (let m = 16; m < one; m *= 2) d.copyWithin(at + m, at, at + Math.min(m, one - m)); } return { data: d, width: w, height: w }; }), t = new THREE.CompressedArrayTexture(mips, S, S, n, THREE.RGBA_ASTC_6x6_Format, THREE.UnsignedByteType); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = space; t.userData.bytes = all * n; t.needsUpdate = true; return t; };
const fill = (t, k, d, from) => { let o = from; t.mipmaps.forEach((m, i) => { m.data.set(d.subarray(o, o + bytes[i]), k * bytes[i]); o += bytes[i]; }); fresh.push([t, k]); }, raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export function loadLand(renderer) {
  if (!able(renderer)) return got = null; const a = raw(AVG), make = (o, space) => { const t = blank(LAYERS, space, k => a.subarray(k * 32 + o, k * 32 + o + 16)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return t; }; return got = { map: make(0, THREE.SRGBColorSpace), normal: make(16, THREE.NoColorSpace) };
}
const file = async (name, size) => { for (let i = 0; ; i++) try { const r = await fetch(new URL('../art/' + name, import.meta.url), { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw Error(name + ' ' + r.status); const d = new Uint8Array(await r.arrayBuffer()); if (d.length !== size) throw Error(name + ' has the wrong size'); return d; } catch (e) { if (i > 3) return console.warn('A plain color stays: ' + e.message); await new Promise(r => setTimeout(r, 2000 << i)); } };
/** Resolves once every picture has arrived or been given up. */
export const landed = () => asked ||= (async () => { const todo = []; if (got) for (let k = 0; k < LAYERS; k++) todo.push(async () => { const d = await file(`land/${k}.bin`, all * 2); if (d) { fill(got.map, k, d, 0); fill(got.normal, k, d, all); } }); if (skies) todo.push(async () => { const d = await file('sky.bin', all * 4); if (d) for (let k = 0; k < 4; k++) fill(skies, k, d, k * all); }); const next = async () => { for (let f; (f = todo.shift());) await f(); }; await Promise.all([next(), next(), next(), next()]); })();
export function sendLand(renderer) { const f = fresh.shift(); if (!f) return false; const [t, k] = f; if (renderer.properties.get(t).__version > 0) t.addLayerUpdate(k); /* never drawn yet: it goes whole */ t.needsUpdate = true; renderer.initTexture(t); return true; }
export const land = () => got;
// Photographed skies, each a picture of the whole sky from straight below: 0 clear day, 1 winter day, 2 red evening, 3 cloud alone. Made by tools/look-sky.py. weather.js draws them.
export const SUNS = [.654, .776, .95]; // where the sun stands in each, clockwise from the top
export function loadSky(renderer) { if (!able(renderer)) return null; const a = raw(SKY_AVG); return skies = blank(4, THREE.NoColorSpace, k => a.subarray(k * 16, k * 16 + 16)); }
export const sky = () => skies;
// Photographed ferns, needles and leaves with their cut-outs: the leaf array's two layers one above the other. Made by tools/look-leaf.py; js/look-tex.js lays them over the drawn ones.
let leaves = null;
export async function loadLeaves(base = new URL('../art/', import.meta.url)) {
  if (new URLSearchParams(globalThis.location?.search || '').has('drawn')) return null;
  try { const r = await fetch(new URL('leaf.webp', base), { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error(r.status); leaves = await createImageBitmap(await r.blob()); } catch (e) { console.warn('Drawn leaves are used: ' + e.message); } return leaves;
}
export const leafPhoto = () => leaves;
