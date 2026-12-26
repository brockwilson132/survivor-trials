// Procedural hand and forearm. A right hand is modelled as smooth-blended capsules, turned into one skinned mesh, and mirrored for the left.
// Hand frame: a held rod runs along z through the origin, thumb side -z, knuckles -y, back of the hand +x (right hand).
import * as THREE from 'three';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// knuckle position, phalanx lengths, radii, sideways spread in the modelling pose
const FING = [
  { k: [.030, -.030, -.034], L: [.043, .025, .021], r: [.0098, .0088, .0077], s: -.10 }, { k: [.032, -.034, -.0115], L: [.047, .029, .021], r: [.0100, .0090, .0078], s: -.02 },
  { k: [.031, -.031, .0105], L: [.043, .027, .021], r: [.0096, .0086, .0075], s: .06 }, { k: [.027, -.024, .0310], L: [.034, .020, .019], r: [.0086, .0077, .0068], s: .16 }];
const WRIST = v3(.027, .078, .002), CMC = v3(.018, .052, -.026), TL = [.044, .033, .027], TR = [.0135, .0108, .0092], TH0 = [v3(-.34, -.62, -.71), v3(-.22, -.82, -.53), v3(-.14, -.92, -.36)].map(v => v.normalize());
export const BONES = 18; // 0 palm, 1..12 fingers, 13..15 thumb, 16 forearm, 17 upper arm
const FORE = .245, UPPER = .3;
const segD = (px, py, pz, a, b, ra, rb) => { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, x = px - a.x, y = py - a.y, z = pz - a.z, h = cl((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(x - bx * h, y - by * h, z - bz * h) - (ra + (rb - ra) * h); };

let cache;
export function handGeometry() {
  if (cache) return cache;
  // bind pose joints
  const rest = [], fing = FING.map(f => { const j = [v3(...f.k)], dir = v3(-.05, -Math.cos(f.s), Math.sin(f.s)).normalize(); for (const l of f.L) j.push(j.at(-1).clone().addScaledVector(dir, l)); return { ...f, j, dir }; });
  const th = [CMC.clone()]; for (let i = 0; i < 3; i++) th.push(th[i].clone().addScaledVector(TH0[i], TL[i]));
  const palm = (x, y, z) => { let d = 1; for (const f of fing) d = smin(d, segD(x, y, z, { x: WRIST.x, y: WRIST.y - .014, z: WRIST.z + (f.k[2] - WRIST.z) * .55 }, f.j[0], .0135, .0112), .016);
    d = smin(d, segD(x, y, z, CMC, { x: .008, y: .012, z: -.032 }, .0150, .0105), .016); // ball of the thumb
    d = smin(d, segD(x, y, z, { x: .014, y: .055, z: .022 }, { x: .015, y: .008, z: .030 }, .0135, .0105), .014); // heel of the hand
    // wrist, flatter than it is wide
    const wy = cl(y, .06, .16), wx = x - .027, wz = (z - .002) * .74; return smin(d, Math.hypot(wx, wz, y - wy) - .0205, .018); };
  const finger = (f, i, x, y, z) => segD(x, y, z, f.j[i], f.j[i + 1], f.r[i] * (i ? .97 : 1.05), f.r[i] * .93), F = (f, x, y, z) => { let d = smin(smin(finger(f, 0, x, y, z), finger(f, 1, x, y, z), .003), finger(f, 2, x, y, z), .003); for (let i = 0; i < 3; i++) d = smin(d, Math.hypot(x - f.j[i].x - (i ? .0012 : .003), y - f.j[i].y, z - f.j[i].z) - f.r[i] * 1.02, .004); return d; };
  const Td = (i, x, y, z) => segD(x, y, z, th[i], th[i + 1], TR[i], i < 2 ? TR[i + 1] * 1.02 : TR[2] * .86), T = (x, y, z) => smin(smin(Td(0, x, y, z), Td(1, x, y, z), .006), Td(2, x, y, z), .004);
  const sdf = (x, y, z) => { const p = palm(x, y, z); let d = smin(p, T(x, y, z), .014); for (const f of fing) if (y < .02) d = Math.min(d, smin(p, F(f, x, y, z), .009)); return d; };
  // surface nets
  const c = .0042, lo = [-.052, -.152, -.092], n = [Math.ceil(.112 / c), Math.ceil(.292 / c), Math.ceil(.158 / c)], S = new Float32Array((n[0] + 1) * (n[1] + 1) * (n[2] + 1)), id = (i, j, k) => i + (n[0] + 1) * (j + (n[1] + 1) * k);
  for (let k = 0; k <= n[2]; k++) for (let j = 0; j <= n[1]; j++) for (let i = 0; i <= n[0]; i++) S[id(i, j, k)] = sdf(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c);
  const P = [], I = [], vid = new Int32Array(S.length).fill(-1);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { let sx = 0, sy = 0, sz = 0, m = 0; const g = (a, b, e) => S[id(i + a, j + b, k + e)]; const E = (a, b, e, A, B, C) => { const p = g(a, b, e), q = g(A, B, C); if (p < 0 === q < 0) return; const t = p / (p - q); sx += a + (A - a) * t; sy += b + (B - b) * t; sz += e + (C - e) * t; m++; };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { E(0, a, b, 1, a, b); E(a, 0, b, a, 1, b); E(a, b, 0, a, b, 1); } if (!m) continue; vid[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + sx / m) * c, lo[1] + (j + sy / m) * c, lo[2] + (k + sz / m) * c); }
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; flip ? I.push(a, d, b, a, e, d) : I.push(a, b, d, a, d, e); };
  for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) { const s = S[id(i, j, k)] < 0; if (s !== S[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !s); if (s !== S[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !s); if (s !== S[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !s); }
  const N = [], Cc = [], SI = [], SW = [], tone = [];
  for (let q = 0; q < P.length; q += 3) { const x = P[q], y = P[q + 1], z = P[q + 2], e = .0012; const nx = sdf(x + e, y, z) - sdf(x - e, y, z), ny = sdf(x, y + e, z) - sdf(x, y - e, z), nz = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1; N.push(nx / l, ny / l, nz / l);
    // weights: the nearest bones of the nearest digit share a vertex over about 8 mm
    const cand = [[0, palm(x, y, z)]]; let best = 9, bi = 0; fing.forEach((f, i) => { const d = F(f, x, y, z); if (d < best) { best = d; bi = i; } }); const td = T(x, y, z); if (td < best) for (let i = 0; i < 3; i++) cand.push([13 + i, Td(i, x, y, z)]); else for (let i = 0; i < 3; i++) cand.push([1 + bi * 3 + i, finger(fing[bi], i, x, y, z)]);
    cand.sort((a, b) => a[1] - b[1]); const fw = cl((y - .072) / .026, 0, 1); if (fw > 0) { SI.push(0, 16, 0, 0); SW.push(1 - fw, fw, 0, 0); } else { const w = cand.map(a => Math.max(0, 1 - (a[1] - cand[0][1]) / .0075) ** 1.5), sum = w.reduce((a, b) => a + b, 0); for (let i = 0; i < 4; i++) { SI.push(cand[i]?.[0] || 0); SW.push((w[i] || 0) / sum); } }
    // colour: palms and knuckles warmer, nails paler, creases darker
    let r = 1, g = 1, b = 1; const back = nx / l; if (back < -.25) { r *= 1.07; g *= .93; b *= .9; }
    for (const f of fing) for (let i = 0; i < 3; i++) { const d = Math.hypot(x - f.j[i].x, y - f.j[i].y, z - f.j[i].z); if (d < f.r[i] * 1.7) { const t = (1 - d / (f.r[i] * 1.7)) * .5; g -= t * (back > .3 ? .3 : .16); b -= t * (back > .3 ? .34 : .2); if (back > .4 && i && Math.abs(y - f.j[i].y) < .0022) { r *= .84; g *= .8; b *= .8; } if (back < -.3 && Math.abs(y - f.j[i].y) < .002) { r *= .82; g *= .72; b *= .7; } } }
    const nail = (tip, dir, len, rad, up) => { const dx = x - tip.x, dy = y - tip.y, dz = z - tip.z, al = dx * dir.x + dy * dir.y + dz * dir.z, u = dx * up.x + dy * up.y + dz * up.z, sx = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - al * al - u * u)); return al > -len * .5 && al < rad * .7 && u > rad * .35 && sx < rad * .68; };
    for (const f of fing) if (nail(f.j[3], f.dir, f.L[2], f.r[2], { x: 1, y: 0, z: 0 })) { r = 1.12; g = 1.02; b = .98; } if (nail(th[3], TH0[2], TL[2], TR[2], { x: .62, y: -.35, z: -.7 })) { r = 1.12; g = 1.02; b = .98; }
    if (y > .02 && back < -.5 && Math.abs(z + .2 * y) < .002) { r *= .88; g *= .8; b *= .78; } Cc.push(r, g, b); tone.push(0); }
  // sleeve and forearm: rings from a turned cuff to the elbow
  const seg = 18, rings = [[.040, .0215, .029, 0], [.021, .0245, .0325, 0], [.0195, .0275, .0360, 1], [.027, .0290, .0375, 1], [.050, .0282, .0365, 1], [.053, .0268, .0350, 1.0], [.062, .0290, .0370, 1], [.115, .0330, .0390, 1], [.175, .0375, .0420, 1], [.235, .0400, .0430, 1], [.262, .031, .033, 1], [.268, .001, .001, 1]], B = P.length / 3;
  rings.forEach(([y, rx, rz, t], ri) => { for (let s = 0; s <= seg; s++) { const a = s / seg * Math.PI * 2, wr = ri > 5 && ri < 10 ? Math.sin(a * 3 + ri * 2.1) * .0016 + Math.sin(a * 5 - ri * 4) * .0011 : 0; P.push(WRIST.x + Math.cos(a) * (rx + wr), WRIST.y + y, WRIST.z + Math.sin(a) * (rz + wr)); N.push(0, 0, 0); SI.push(16, 0, 0, 0); SW.push(1, 0, 0, 0); const sh = t ? (ri === 5 ? .55 : ri < 5 ? .86 : 1 + wr * 90) : .25; Cc.push(sh, sh, sh); tone.push(1); } });
  for (let r = 0; r < rings.length - 1; r++) for (let s = 0; s < seg; s++) { const a = B + r * (seg + 1) + s, b = a + 1, d = a + seg + 1, e = d + 1; I.push(a, d, b, b, d, e); }
  // upper arm, running back to the shoulder
  { const U0 = P.length / 3, R = [[-.03, .034, .036], [.0, .0415, .044], [.05, .0425, .0455], [.13, .0465, .049], [.22, .053, .056], [.3, .059, .062], [.325, .04, .042], [.33, .001, .001]]; R.forEach(([y, rx, rz], ri) => { for (let s = 0; s <= seg; s++) { const a = s / seg * Math.PI * 2, wr = ri > 0 && ri < 6 ? Math.sin(a * 3 + ri * 1.7) * .0022 : 0; P.push(WRIST.x + Math.cos(a) * (rx + wr), WRIST.y + FORE + y, WRIST.z + Math.sin(a) * (rz + wr)); N.push(0, 0, 0); SI.push(17, 0, 0, 0); SW.push(1, 0, 0, 0); const sh = .97 + wr * 80; Cc.push(sh, sh, sh); tone.push(1); } });
    for (let r = 0; r < R.length - 1; r++) for (let s = 0; s < seg; s++) { const a = U0 + r * (seg + 1) + s, b = a + 1, d = a + seg + 1, e = d + 1; I.push(a, d, b, b, d, e); } rings.push(...R); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); geo.setAttribute('cloth', new THREE.Float32BufferAttribute(tone, 1)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); geo.setIndex(I);
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const nrm = geo.attributes.normal, tmp = geo.clone(); tmp.computeVertexNormals(); for (let i = B; i < P.length / 3; i++) nrm.setXYZ(i, tmp.attributes.normal.getX(i), tmp.attributes.normal.getY(i), tmp.attributes.normal.getZ(i)); for (let r = 0; r < rings.length; r++) { const a = B + r * (seg + 1), b = a + seg, x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b), l = Math.hypot(x, y, z) || 1; nrm.setXYZ(a, x / l, y / l, z / l); nrm.setXYZ(b, x / l, y / l, z / l); }
  return cache = { geo, fing, th };
}

// ---- poses: 12 finger angles (radians towards the palm), then three thumb directions ----
const deg = Math.PI / 180, F4 = (...a) => a.flat().map(x => x * deg), T3 = (...a) => a.map(v => v3(...v).normalize());
const THUMB = { rest: T3([-.42, -.55, -.72], [-.3, -.82, -.48], [-.28, -.93, -.22]), open: T3([-.3, -.45, -.84], [-.12, -.7, -.7], [-.05, -.82, -.57]), wrap: T3([-.62, -.42, -.66], [-.62, -.77, -.14], [.05, -.93, .36]), fist: T3([-.66, -.5, -.56], [-.55, -.82, .16], [.05, -.75, .66]), pinch: T3([-.62, -.55, -.56], [-.62, -.75, -.22], [-.45, -.88, .05]) };
const solved = new Map();
/** Finger angles that close on a rod of this radius without passing through it. */
export function gripPose(R) { const key = Math.round(cl(R, .006, .05) * 500); if (solved.has(key)) return solved.get(key); R = key / 500; const out = [], touch = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, h = cl(-(ax * dx + ay * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(ax + dx * h, ay + dy * h); };
  for (const f of FING) { let x = f.k[0], y = f.k[1], base = 0; [[95, 0], [112, 1], [74, 2]].forEach(([max, i]) => { let a = 0, nx, ny; for (; a <= max; a += 1.5) { const t = base + a * deg; nx = x - Math.sin(t) * f.L[i]; ny = y - Math.cos(t) * f.L[i]; if (touch(x, y, nx, ny) <= R + f.r[i] * .9 && a > (i ? 14 : 20)) break; } a = Math.min(a, max); out.push(a * deg); base += a * deg; x = nx; y = ny; }); }
  const p = { f: out, t: THUMB.wrap }; solved.set(key, p); return p; }
export const POSES = {
  relax: { f: F4([22, 30, 18], [28, 36, 20], [33, 40, 22], [38, 42, 24]), t: THUMB.rest }, open: { f: F4([6, 10, 6], [7, 10, 6], [8, 12, 6], [10, 14, 8]), t: THUMB.open }, paddle: { f: F4([3, 6, 4], [4, 6, 4], [4, 6, 4], [5, 7, 4]), t: THUMB.rest }, fist: { f: F4([84, 104, 62], [87, 106, 62], [89, 106, 62], [90, 104, 60]), t: THUMB.fist },
  hook: { f: F4([24, 72, 40], [26, 74, 42], [30, 74, 42], [64, 88, 50]), t: THUMB.rest }, pinch: { f: F4([48, 46, 22], [54, 60, 30], [64, 72, 40], [70, 78, 44]), t: THUMB.pinch }, palm: { f: F4([34, 40, 26], [36, 42, 26], [40, 44, 28], [46, 46, 30]), t: THUMB.open }, hold: { f: F4([48, 66, 34], [50, 68, 34], [52, 68, 36], [54, 68, 36]), t: THUMB.rest },
};

const Z = v3(0, 0, 1), YY = v3(0, 1, 0);
export function makeHand(mirror) {
  const { geo, fing, th } = handGeometry(), bones = Array.from({ length: BONES }, () => new THREE.Bone()), root = new THREE.Group(), group = new THREE.Group(); group.scale.x = mirror ? -1 : 1; root.add(group);
  fing.forEach((f, i) => { for (let k = 0; k < 3; k++) { const b = bones[1 + i * 3 + k]; b.position.copy(f.j[k]); if (k) b.position.sub(f.j[k - 1]); bones[k ? i * 3 + k : 0].add(b); } });
  for (let i = 0; i < 3; i++) { bones[13 + i].position.copy(th[i]); if (i) bones[13 + i].position.sub(th[i - 1]); bones[i ? 12 + i : 0].add(bones[13 + i]); } bones[16].position.copy(WRIST); bones[0].add(bones[16]); bones[17].position.set(0, FORE, 0); bones[16].add(bones[17]);
  // wrist-relative geometry stays put because every bone binds at the modelling pose
  const U = { uBlood: { value: 0 }, uMud: { value: 0 }, uWet: { value: 0 }, uSkin: { value: new THREE.Color(0xc98f6d) }, uCloth: { value: new THREE.Color(0x35454a) } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 });
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cloth; varying float vCloth; varying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = cloth; vB = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uBlood, uMud, uWet; uniform vec3 uSkin, uCloth; varying float vCloth; varying vec3 vB;
float hh(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `float n1 = nn(vB * 70.), n2 = nn(vB * 310.), wv = .5 + .25 * sin(vB.y * 2600.) + .25 * sin((vB.x + vB.z) * 2600.);
vec3 sk = uSkin * vColor.rgb * (.9 + .14 * n1 + .1 * n2), cw = uCloth * vColor.rgb * (.72 + .3 * wv * n2 + .24 * n1); vec3 base = mix(sk, cw, vCloth);
float bl = smoothstep(1. - uBlood, 1.12 - uBlood * .7, n1 * .72 + n2 * .28 + .12 * (1. - vCloth)) * step(.01, uBlood), md = smoothstep(1. - uMud * .8, 1.2 - uMud * .8, nn(vB * 45. + 7.) * .7 + n2 * .3) * .8;
base = mix(base, vec3(.10, .075, .05), md); base = mix(base, vec3(.115, .004, .004) * (.5 + .8 * n2), bl * .93); diffuseColor.rgb = base * (1. - .25 * uWet);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.56 + .14 * n2, .92, vCloth), .3, max(bl * .8, uWet * .6));'); };
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; group.add(bones[0], mesh); group.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  const cur = { f: POSES.relax.f.slice(), t: POSES.relax.t.map(v => v.clone()) }, bindInv = [], q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a = v3(), inv = new THREE.Quaternion(); let dirty = true;
  const set = () => { for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const b = bones[1 + i * 3 + k], sp = k ? 0 : fing[i].s * Math.min(1, cur.f[i * 3] / 1.0); q.setFromAxisAngle(Z, -cur.f[i * 3 + k]); if (!k) { q2.setFromAxisAngle(v3X, sp); q.multiply(q2); } b.quaternion.copy(q); }
    inv.identity(); for (let k = 0; k < 3; k++) { a.copy(cur.t[k]).normalize(); q.setFromUnitVectors(TH0[k], a); bones[13 + k].quaternion.copy(inv).multiply(q); inv.copy(q).invert(); } };
  const H = { root, group, mesh, bones, U, wrist: v3(), palm: v3(), tip: v3(),
    pose(p, k) { let ch = 0; for (let i = 0; i < 12; i++) { const d = p.f[i] - cur.f[i]; ch += Math.abs(d); cur.f[i] += d * k; } for (let i = 0; i < 3; i++) cur.t[i].lerp(p.t[i], k).normalize(); if (ch > .002 || dirty) { set(); dirty = false; } },
    /** Bends the wrist so the forearm runs to a world-space elbow. */
    forearm(elbow, shoulder) { a.copy(elbow); group.worldToLocal(a).sub(WRIST).normalize(); const c = a.dot(YY); if (c < .18) { a.addScaledVector(YY, .18 - c).normalize(); } q.setFromUnitVectors(YY, a); bones[16].quaternion.copy(q); if (!shoulder) return; q.invert(); a.copy(shoulder); group.worldToLocal(a).sub(WRIST).applyQuaternion(q); a.y -= FORE; const L = Math.max(.12, a.length()); bones[17].quaternion.setFromUnitVectors(YY, a.divideScalar(L)); bones[17].scale.set(1, cl(L / UPPER, .5, 1.6), 1); },
    points() { H.wrist.copy(WRIST).applyMatrix4(group.matrixWorld); H.palm.set(.012, 0, 0).applyMatrix4(group.matrixWorld); bones[6].getWorldPosition(H.tip); },
    colours(skin, cloth) { if (skin !== undefined) U.uSkin.value.set(skin); if (cloth !== undefined) U.uCloth.value.set(cloth); } };
  set(); return H;
}
const v3X = v3(1, 0, 0);
