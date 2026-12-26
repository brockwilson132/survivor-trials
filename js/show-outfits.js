// The one evening you do not wear the uniform: what the stylists have made for the interviews, how it is worn, and what it does to the people who see it.
// A choice is a cut and colors (the same words as a uniform's) and something on top of it: a cape, a collar, a crown. The things on top are drawn for everybody
// at once, one kind at a time, and fitted to whoever wears them. Only the player gets a new cut; the others wear their district's colors on the shape they have.
import * as THREE from 'three';
import { mergeGeometries } from 'three/merge';
import { kitOf } from './uniform.js';
import { waysOf } from './districts-ways.js';
import { byN } from './districts.js';
const { sin, cos, PI, hypot, abs, max, min } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const LONG = { top: 'shirt', layer: 'coat', closed: true }, SHORT = { top: 'henley', layer: 'jacket', closed: true }, SOFT = { top: 'sweater', layer: 'cardigan', closed: false }, BARE = { top: 'rashguard', layer: null };
/** What each district's stylists put on their two: on top of the colors in districts-ways.js. glow: how much of the edge is lit. */
const HOME = { 1: ['collar chain', LONG], 2: ['plates', SHORT], 3: ['collar', SHORT, 1], 4: ['mantle', BARE], 5: ['cape', LONG], 6: ['cape chain', LONG], 7: ['cape', BARE, .25], 8: ['mantle wreath', BARE], 9: ['mantle wreath', LONG], 10: ['mantle', SHORT], 11: ['wreath cape', SOFT], 12: ['cape mantle', LONG, 1] };
/**
 * What there is to choose from. say: the stylist, when you point at it. host: what the interviewer cannot help remarking. like: words you might call it by.
 * crowd: points of favour when you walk on. sponsors: points each. rivals: how those who watch feel about you: warmer or colder, and whether they grow careful.
 */
export const OUTFITS = [
  { id: 'home', like: 'home|district|ours|my people|where i(?: am|\'m) from', kind: 'warm', crowd: 4, sponsors: {}, rivals: .02, home: .16 },
  { id: 'ember', name: 'The Ember', icon: 'fire', like: 'ember|embers|fire|flame|burn\\w*|orange', cut: LONG, colors: { top: 0x120d0c, layer: 0x15100f, legs: 0x0f0c0c, boots: 0x0c0a0a, trim: 0xff6a1c }, acc: 'cape', glow: 1, col: [0x140e0d, 0xff6a1c],
    say: 'This one is still burning. It won’t hurt you. Walk slowly and let them see it move.', host: 'You’re on fire! I mean that as a fact. Is that thing safe?', kind: 'bold', crowd: 8, sponsors: { glasshour: 7, punterra: 3 }, rivals: -.03, wary: .10 },
  { id: 'ivory', name: 'The Ivory', icon: 'first', like: 'ivory|white|gold|collar|rich|elegant|fancy|posh', cut: LONG, colors: { top: 0xf3ecdc, layer: 0xe9dfc8, legs: 0xd8ccb2, boots: 0x6b5334, trim: 0xd2a13f }, acc: 'collar chain', col: [0xefe6d2, 0xd2a13f],
    say: 'Gold at the throat and nowhere to hide a stain. You’ll stand like you own the building.', host: 'Look at you, all in ivory. You could be sitting in the front row with the money.', kind: 'grand', crowd: 5, sponsors: { halvexa: 6, glasshour: 3, tarnfell: -2 }, rivals: -.05, wary: 0 },
  { id: 'iron', name: 'The Iron', icon: 'fist', like: 'iron|steel|metal|armou?r|plates?|soldier|scary|tough|dark', cut: SHORT, colors: { top: 0x1c1f23, layer: 0x343a41, legs: 0x1a1d21, boots: 0x101113, trim: 0x9aa4ad }, acc: 'plates', col: [0x59626b, 0xb9c3cb],
    say: 'Nobody in here will sleep after they see you in this. That is what it’s for.', host: 'I’m glad there’s a table between us. Is that what you mean to be out there?', kind: 'hard', crowd: 2, sponsors: { punterra: 8, tarnfell: 2, halvexa: -3 }, rivals: -.08, wary: .22 },
  { id: 'night', name: 'The Night', icon: 'drum', like: 'night|star|stars|blue|crown|sky|midnight', cut: LONG, colors: { top: 0x101a3a, layer: 0x16224a, legs: 0x0e1630, boots: 0x0b0f1e, trim: 0xbcd2ff }, acc: 'halo mantle', glow: .8, col: [0x1b2a5c, 0xcfe0ff],
    say: 'Look up when you wear this and the whole house looks up with you.', host: 'It’s as if somebody opened the roof. Who are all those stars for?', kind: 'grand', crowd: 6, sponsors: { glasshour: 5, halvexa: 2 }, rivals: 0, wary: .04 },
  { id: 'soft', name: 'Your Own', icon: 'heart', like: 'my own|own clothes|sweater|jumper|soft|simple|warm|wool|ordinary|normal|comfortable', cut: SOFT, colors: { top: 0xb9a27c, layer: 0x5d6f55, legs: 0x4a3f33, boots: 0x3a2c20, trim: 0x8a6b45 }, acc: '', col: [0x5d6f55, 0xb9a27c],
    say: 'It’s close to what you came in. I had it washed. They’ll see a person first, and then a number.', host: 'No feathers, no gold. You came as yourself. Do you know how rare that is up here?', kind: 'plain', crowd: 3, sponsors: { halvexa: 5, tarnfell: 3, punterra: -2 }, rivals: .07, wary: 0 },
  { id: 'uniform', name: 'The Uniform', icon: 'no', like: 'uniform|nothing|none|as i am|no thanks|no thank you|keep this|what i(?: have|\'ve) got on', cut: null, colors: null, acc: '', col: [0x26292f, 0x9c2f2b],
    say: 'You want to go on in that? They’ll have a fit upstairs. All right. I never saw you.', host: 'They offered you everything in that room, and you’ve come out in the uniform. What are you telling us?', kind: 'defiant', crowd: 1, sponsors: { tarnfell: 6, glasshour: 2, halvexa: -1 }, rivals: .04, wary: .03 },
];
/** A choice as it is for somebody from this district: the first one is made there. */
export function outfit(id, n) {
  const o = OUTFITS.find(x => x.id === id) || OUTFITS[0]; if (o.id !== 'home') return o; const w = waysOf(n), L = w?.look, [acc, cut, glow] = HOME[n] || ['cape', LONG]; if (!L) return { ...OUTFITS[1], id: 'home' };
  return { ...o, name: byN(n).name, icon: 'home', cut, acc, glow: glow || 0, col: [L.layer, L.trim], colors: { top: L.top, layer: L.layer, legs: dim(L.layer, .6), boots: dim(L.top, .4), trim: L.trim }, sponsors: { [w.sponsor]: 5 }, say: `Made by people from ${byN(n).name}. ${L.words}.`, host: `There’s no mistaking where you’re from. ${byN(n).name} must be on its feet. What would they say if they could see you now?` };
}
const dim = (h, k) => ((h >> 16) * k | 0) << 16 | ((h >> 8 & 255) * k | 0) << 8 | (h & 255) * k | 0;
/** What somebody else's stylists did, in the same words. */
export const theirs = n => { const [acc, , glow] = HOME[n] || ['cape'], L = waysOf(n)?.look; return L && { acc, glow: glow || 0, col: [L.layer, L.trim], look: L }; };
/** Which one is being talked about, or null. */
export function called(text) { const t = ' ' + String(text || '').toLowerCase().replace(/\u2019/g, "'") + ' '; let b = null, at = 1e9; for (const o of OUTFITS) { const m = t.match(new RegExp('\\b(' + o.like + ')\\b')); if (m && m.index < at) { at = m.index; b = o.id; } } return b; }

// --- the things on top. Shapes are in metres on somebody 1.75 m tall in the rest pose, facing -z, and moved to the bone they hang on.
const CHEST = 1.225, HEAD = 1.578;
/** A sheet from a function of two numbers: [x, y, z, mix, glow]. mix: 0 the first color, 1 the second. */
function sheet(nu, nv, f, joint, shade = () => 1) { const P = [], K = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, k = 0, g = 0] = f(i / nu, j / nv); P.push(x, y - joint, z); K.push(k, g, shade(i / nu, j / nv)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return geo(P, K, I); }
function geo(P, K, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
/** Small leaves or feathers: each a bent diamond at a place, along a direction. */
function blades(list, joint) { const P = [], K = [], I = [], a = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3(); for (const { p, d, w, l, k = 0, g = 0, up = [0, 1, 0], c = 1 } of list) { a.set(...d).normalize(); n.set(...up); s.crossVectors(a, n).normalize(); n.crossVectors(s, a); const f = P.length / 3, v = (t, e, b, kk, gg, cc) => { P.push(p[0] + a.x * t * l + s.x * e * w + n.x * b, p[1] + a.y * t * l + s.y * e * w + n.y * b - joint, p[2] + a.z * t * l + s.z * e * w + n.z * b); K.push(kk, gg, cc); }; v(0, 0, 0, k, 0, c * .6); v(.45, -1, -.008, k, g * .4, c); v(.45, 0, .010, k, g * .4, c * .9); v(.45, 1, -.008, k, g * .4, c); v(1, 0, -.004, max(k, .5), g, c * 1.15); I.push(f, f + 1, f + 2, f, f + 2, f + 3, f + 1, f + 4, f + 2, f + 2, f + 4, f + 3); } return geo(P, K, I); }
const hash = i => { const x = sin(i * 91.345) * 47453.5453; return x - Math.floor(x); };
const SHAPES = {
  // from the shoulders to below the knee, lined with the other color
  cape: () => sheet(34, 12, (u, v) => { const wide = 1.75 - .62 * ss(.06, .30, v), a = (u - .5) * 2 * wide, y0 = 1.475 - .055 * sin(a) ** 2 + .012 * cos(a), y = y0 + (.47 - y0) * v, t = ss(0, .16, v), rx = .105 + (.215 - .105) * t + .07 * v, rz = .075 + (.150 - .075) * t + .105 * v, fold = sin(a * 11) * .022 * ss(.12, .6, v); const edge = max(ss(.90, 1, v), ss(.95, 1, abs(u - .5) * 2) * .8); return [sin(a) * (rx + fold), y, .012 + cos(a) * (rz + fold) + .02 * v, ss(.5, 1, edge), edge * (.35 + .65 * hash(Math.floor(u * 34) * 3 + Math.floor(v * 12)))]; }, CHEST, (u, v) => .78 + .22 * sin((u - .5) * 38) * ss(.1, .5, v)),
  // stands up behind the head
  collar: () => sheet(26, 4, (u, v) => { const a = (u - .5) * 2 * 2.2, b = cos(a / 2.2 * 1.35), r = .072 + .075 * v * (.55 + .45 * b), h = .035 + .155 * v * (.35 + .65 * b); return [sin(a) * r * 1.12, 1.448 + h - .02 * sin(a) ** 2, .020 + cos(a) * r, ss(.70, .95, v), ss(.7, 1, v)]; }, CHEST, (u, v) => .8 + .2 * v),
  // layers of feathers, leaves or fleece over both shoulders
  mantle: () => { const L = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 26 + r * 5; i++) { const n = 26 + r * 5, a = (i + (r % 2) * .5) / n * PI * 2, t = r / 4, front = max(0, -cos(a)), x = sin(a) * (.082 + .135 * t), z = .008 + cos(a) * (.072 + .062 * t) - front * .012, y = 1.478 - .075 * t * (.55 + .8 * abs(sin(a)) ** 2) - front * .02, h = hash(r * 57 + i); L.push({ p: [x, y, z], d: [sin(a) * (.8 - .2 * t), -.62 - .4 * t - .4 * abs(sin(a)) * t, cos(a) * .8], up: [sin(a) * .6, .8, cos(a) * .6], w: .017 + .007 * h, l: .080 + .035 * h, k: h > .8 ? .75 : h * .22, g: h > .74 ? 1 : 0, c: .72 + .4 * h }); } return blades(L, CHEST); },
  // three plates over each shoulder and one that closes the throat
  plates: () => { const L = []; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) L.push(sheet(12, 4, (u, v) => { const a = (u - .5) * 2.7, b = (.10 + v * .95) , r = .098 - k * .006, cx = .165 + k * .020, cy = 1.375 - k * .040; return [s * (cx + r * 1.02 * sin(b) * cos(a)), cy + r * cos(b) * (1.06), .004 + r * 1.12 * sin(b) * sin(a) * s, v > .8 ? 1 : 0, 0]; }, CHEST, (u, v) => .72 + .4 * v)); L.push(sheet(16, 2, (u, v) => { const a = (u - .5) * 5.4; return [sin(a) * (.078 + .012 * v), 1.468 + .05 * (1 - v) - .012 * cos(a), .014 - cos(a) * (.066 + .012 * v), v > .5 ? 1 : 0, 0]; }, CHEST)); return mergeGeometries(L); },
  // a heavy chain, with something round hanging from it
  chain: () => { const L = [], at = t => { const a = (t - .5) * 2 * 2.55, f = cos(a / 2.55 * PI / 2); return [sin(a) * (.098 + .012 * f), 1.462 - .135 * f ** 1.5, .010 - cos(a) * (.080 + .058 * f)]; }; for (let i = 0; i < 26; i++) { const p = at((i + .5) / 26), q = at((i + 1.1) / 26); L.push({ p, d: [q[0] - p[0], q[1] - p[1], q[2] - p[2]], up: [0, .3, -1], w: .008, l: .017, k: 1, c: i % 2 ? 1.1 : .75 }); } const c = at(.5), g = new THREE.CylinderGeometry(.034, .034, .008, 20).rotateX(PI / 2).translate(c[0], c[1] - .034 - CHEST, c[2] - .004), n = g.attributes.position.count, K = new Float32Array(n * 3); for (let i = 0; i < n; i++) K.set([1, 0, 1], i * 3); g.deleteAttribute('uv'); g.setAttribute('k', new THREE.BufferAttribute(K, 3)); return mergeGeometries([blades(L, CHEST), g]); },
  // leaves round the head
  wreath: () => { const L = []; for (let i = 0; i < 44; i++) { const a = i / 44 * PI * 2, h = hash(i + 7), s = i % 2 ? 1 : -1; L.push({ p: [sin(a) * .094, 1.698 + .020 * -cos(a) + (h - .5) * .012, -.004 + cos(a) * .116], d: [cos(a) + sin(a) * .55, .25 + s * .35, -sin(a) + cos(a) * .55], up: [sin(a), .2, cos(a)], w: .013, l: .050 + .02 * h, k: h > .72 ? 1 : h * .3, c: .75 + .5 * h, g: h > .8 ? 1 : 0 }); } return blades(L, HEAD); },
  // thin rays standing behind the head, long and short
  halo: () => { const L = []; for (let i = 0; i <= 26; i++) { const a = (i / 26 - .5) * PI * 1.35, l = i % 2 ? .075 : .145; L.push({ p: [sin(a) * .118, 1.66 + cos(a) * .118, .055], d: [sin(a), cos(a), .10], up: [0, 0, -1], w: .0045, l, k: 1, g: 1 }); } const band = sheet(40, 1, (u, v) => { const a = (u - .5) * PI * 1.4; return [sin(a) * (.112 + v * .010), 1.66 + cos(a) * (.112 + v * .010), .055, 1, .6]; }, HEAD); return mergeGeometries([blades(L, HEAD), band]); },
};
const HEADS = { wreath: 1, halo: 1 };
/** Things worn over clothes, for any number of people. */
export function createWardrobe(G) {
  const kinds = {}, worn = new Map(), m = new THREE.Matrix4(), s = new THREE.Matrix4(), time = { value: 0 }, MOST = 32; let mat = null, group = null;
  function material() { if (mat) return mat; mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = S => { S.uniforms.t = time; S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 k, c1, c2; attribute float lit; varying vec3 vC, vG; uniform float t; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n float fl = .72 + .28 * sin(t * 3.1 + position.x * 23. + position.y * 17.) * sin(t * 1.7 + position.z * 31.); vC = mix(c1, c2, k.x) * k.z; vL = mix(c2, c1, .25) * k.z; vG = c2 * k.y * lit * fl * 2.6;'); S.fragmentShader = S.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC, vG, vL;').replace('#include <color_fragment>', 'diffuseColor.rgb = gl_FrontFacing ? vC : vL;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vG;'); }; mat.customProgramCacheKey = () => 'st-wardrobe'; return mat; }
  function kind(k) { if (kinds[k]) return kinds[k]; const g = SHAPES[k](), at = (n, z) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * z), z); g.setAttribute(n, a); return a; }, o = kinds[k] = { c1: at('c1', 3), c2: at('c2', 3), lit: at('lit', 1) }; o.mesh = new THREE.InstancedMesh(g, material(), MOST); o.mesh.frustumCulled = false; o.mesh.count = 0; o.mesh.name = 'worn ' + k; group ||= G.scene.add(o.group = new THREE.Group()) && o.group; group.add(o.mesh); return o; }
  /** How somebody's chest compares with the one these were drawn on. */
  function fit(S) { if (!S?.trunk) return [1, 1, 1]; if (S._fit) return S._fit; const y = .765 * S.H; let r = .06; for (let i = 0; i < 30; i++) { const d = S.trunk(0, y, r); if (d > -.001) break; r += max(.002, -d * .7); } return S._fit = [cl(S.sh[0] / .169 * 1.02, .8, 1.3), S.H / 1.75, cl((r + .012) / .125, .8, 1.45)]; }
  const W = { kinds: Object.keys(SHAPES), shapes: SHAPES, worn, fit,
    /** Gives a body things to wear, or nothing. own: the player's own body, seen from inside: nothing round the head or it would hang in front of the eyes. */
    put(body, o, own = false) { if (!body) return; if (!o || !o.acc) { worn.delete(body); return; } worn.set(body, { list: o.acc.split(' ').filter(k => SHAPES[k] && !(own && (HEADS[k] || k === 'collar'))), c: o.col.map(h => new THREE.Color(h)), glow: o.glow || 0 }); },
    clear() { worn.clear(); for (const k in kinds) kinds[k].mesh.count = 0; if (group) group.visible = false; },
    update(dt) { if (!worn.size) { if (group?.visible) W.clear(); return; } time.value += dt; for (const k in kinds) kinds[k].n = 0;
      for (const [b, w] of worn) { if (b.gone) { worn.delete(b); continue; } if (!b.root?.parent || !b.root.visible) continue; b.root.updateMatrixWorld?.(); const f = fit(b.S); for (const k of w.list) { const o = kind(k), node = b.parts?.[HEADS[k] ? 'head' : 'chest'], i = o.n | 0; if (!node || i >= MOST) continue; m.multiplyMatrices(b.root.matrixWorld, node.matrix); if (!HEADS[k]) m.multiply(s.makeScale(...f)); else m.multiply(s.makeScale(f[1], f[1], f[1])); o.mesh.setMatrixAt(i, m); w.c[0].toArray(o.c1.array, i * 3); w.c[1].toArray(o.c2.array, i * 3); o.lit.array[i] = w.glow; o.n = i + 1; } }
      group && (group.visible = true); for (const k in kinds) { const o = kinds[k]; o.mesh.count = o.n; o.mesh.visible = o.n > 0; if (o.n) { o.mesh.instanceMatrix.needsUpdate = o.c1.needsUpdate = o.c2.needsUpdate = o.lit.needsUpdate = true; } } } };
  return W;
}
/** The whole of a choice as a uniform that one person wears. */
const kits = new Map();
export function kitFor(o) { if (!o?.cut) return null; const k = o.id + o.name; let u = kits.get(k); if (!u) kits.set(k, u = kitOf({ cut: { ...o.cut }, colors: o.colors, material: 'canvas', badge: null, number: null })); return u; }
