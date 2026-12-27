// People made from photographs: heads, hair, hands and clothes from the Microsoft Rocketbox library (MIT, see README), fitted to the game's own skeleton. No three.js here, so the body worker can use it too.
//   use(buffer, info)     takes art/folk.bin and art/folk/people.json; ready() says whether they are there
//   donorOf(P)            whose head somebody has
//   fit(S)                measures for the shader: eyes, mouth, which pictures
//   folkBody(S, lod), folkHair(S, lod)    shapes in the same form as meshBody and meshHair. lod 0 close .. 3 very far
// Made by tools/folk-make.mjs and tools/folk-pictures.py; the pictures are read in bodies-shade.js.
import { BONES, ARM_ANGLE } from './bodies-sculpt.js';
let D = null, B = 0, info = null; const { min, max, abs, hypot, round, sin, cos } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export function use(buf, people) { const n = new DataView(buf).getUint32(0, true); D = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); D.buf = buf; B = 4 + n; info = people; for (const k in D.people) D.people[k].iris = irisOf(D.people[k]); return D; }
export const ready = () => !!D, donors = () => Object.keys(D.people);
const arr = (T, [at, n]) => new T(D.buf, B + at, n);
/** How the picture of the eye lies on the eyeball: picture widths a metre, for the eye on the right (x > 0), the one on the left, and up. */
function irisOf(q) { const h = q.head, p = arr(Int16Array, h.p), uv = arr(Uint16Array, h.uv), k = arr(Uint8Array, h.k), f = s => { let a = 0, b = 0, c = 0, d = 0, n = 0, mx = 0, my = 0, mu = 0, mv = 0; const L = []; for (let i = 0; i < h.count; i++) if (k[i * 2] === 44 && p[i * 3] * s > 0) L.push([p[i * 3] / 16000, p[i * 3 + 1] / 16000, uv[i * 2] / 65535, uv[i * 2 + 1] / 65535]); for (const [x, y, u, v] of L) { mx += x; my += y; mu += u; mv += v; n++; } mx /= n; my /= n; mu /= n; mv /= n; for (const [x, y, u, v] of L) { a += (x - mx) * (u - mu); b += (x - mx) ** 2; c += (y - my) * (v - mv); d += (y - my) ** 2; } return [a / b, c / d]; }, r = f(1), l = f(-1); return [r[0], l[0], (r[1] + l[1]) / 2]; }

// What there is to choose from for somebody who is not in the list: how light the skin is, the cut of the hair and its color.
const LOOK = { 'm-crest': [.60, 'cropped short undercut swept', 0x3a2a20], 'm-curls': [.22, 'curly locs-short', 0x17120f], brandvold: [.58, 'short shaved fade cropped', 0x3b2a20], gilchrist: [.66, 'cropped short', 0xc6a163], solvang: [.66, 'shaved cropped', 0x8a6f4d], asare: [.12, 'fade shaved cropped short', 0x17120f], 'm-suit': [.32, 'shaved fade cropped short', 0x17120f], whitlock: [.28, 'locs-short shoulder', 0x17120f], achterberg: [.56, 'side-part fringe swept', 0x3a2a20], rademaker: [.58, 'wavy curly', 0x5a3c28], murata: [.52, 'fringe swept', 0x15100d], truong: [.60, 'undercut short', 0x15100d], quispe: [.52, 'tied ponytail bun', 0x20170f], zabaleta: [.58, 'curly wavy swept', 0x2e1f1a], varghese: [.48, 'wavy side-part bob', 0x20170f],
  'f-knot': [.62, 'bun tied', 0xb08a55], 'f-back': [.58, 'tied ponytail', 0x3a2a20], crewe: [.56, 'fringe tied', 0x3a2018], mabuza: [.42, 'bun tied', 0x17120f], tesfaye: [.38, 'curly locs-short wavy', 0x20170f], haddou: [.48, 'shoulder bob wavy', 0x120e0c], ochoa: [.58, 'tied ponytail bun', 0x20170f], wielgosz: [.56, 'bob short', 0x5a4030], petkova: [.58, 'shoulder', 0x20170f], boudreaux: [.56, 'shoulder wavy', 0x6b3a22], arroyo: [.54, 'ponytail tied', 0x120e0c], monteiro: [.56, 'bob undercut', 0x17120f], quarrington: [.60, 'pixie short cropped shaved fade undercut side-part', 0xc6a163], kowalchuk: [.60, 'ponytail tied', 0xc6a163], 'f-suit': [.30, 'bob short', 0x17120f] };
// The people who are not in the match wear what they were photographed in.
const CIVIL = { host: 'm-grey', stylist: 'f-suit' }, lum = h => ((h >> 16) * .3 + (h >> 8 & 255) * .59 + (h & 255) * .11) / 255;
export const wholeOf = P => P.civil ? CIVIL[P.id] || (P.f ? lum(P.skin) < .42 ? 'f-suit' : 'f-grey' : lum(P.skin) < .45 ? 'm-suit' : P.hair.style === 'shaved' ? 'm-bald' : 'm-grey') : null;
export function donorOf(P) {
  const w = wholeOf(P); if (w) return w; const id = String(P.id).replace('glass-', ''), h = D.people[id]; if (h && (h.sex === 'f') === !!P.f && !P.own) return id; // the glass shows you, not a stranger
  let best = null, bs = 1e9; const s = lum(P.skin), c = P.hair.color; for (const k in LOOK) { if ((D.people[k].sex === 'f') !== !!P.f) continue; const [l, cut, hc] = LOOK[k], at = cut.split(' ').indexOf(P.hair.style), d = [16, 8, 0].reduce((a, b) => a + abs((c >> b & 255) - (hc >> b & 255)), 0) / 255; const q = abs(l - s) * 3 + (at < 0 ? 1.1 : at * .12) + d * .9 + (/^[mf]-/.test(k) ? 0 : .25) /* a face nobody else in the match has, if there is one */; if (q < bs) { bs = q; best = k; } } return best;
}
/** Where this person's features are, in the units the shader uses. */
export function fit(S) {
  if (S.folk) return S.folk; const { P, hs } = S, id = donorOf(P), q = D.people[id], k = cl((P.H / (P.f ? 1.71 : 1.82)) ** .7 * (P.f ? 1.0 : .985), .9, 1.06), whole = wholeOf(P);
  return S.folk = { id, k, body: whole || 'uniform-' + (P.f ? 'f' : 'm'), whole: !!whole, E: [0, S.O[1], S.O[2] - .0905 * k], my: q.my * k / hs, mw: q.mw * k / hs, ex: q.ex * k / hs, ball: .0125 * k / hs, iris: q.iris.map(v => v / k), mean: info.heads[id].mean, light: LOOK[id] && lum(LOOK[id][2]) > .55 ? LOOK[id][2] : 0 /* the color of light hair */, hand: info.bodies[whole || 'uniform-' + (P.f ? 'f' : 'm')].hand };
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A frame along a limb: first direction kept, second as close as it can be. */
const frame = (a, b) => { const x = unit(a), y = unit(sub(b, x.map(v => v * dot(b, x)))); return [x, y, cross(x, y)]; };
/** Carries points of a limb from the photographed pose to the game's: joint to joint, stretched along the limb and thickened across it. */
const carry = (J, T, f0, f1, along, across) => { const s = [along, across, across]; return (p, o, w, normal) => { const q = normal ? p : sub(p, J); let x = 0, y = 0, z = 0; for (let i = 0; i < 3; i++) { const v = dot(q, f0[i]) * (normal ? 1 : s[i]); x += v * f1[i][0]; y += v * f1[i][1]; z += v * f1[i][2]; } o[0] += w * (x + (normal ? 0 : T[0])); o[1] += w * (y + (normal ? 0 : T[1])); o[2] += w * (z + (normal ? 0 : T[2])); }; };
/** One mover for each of the 27 bones. */
function movers(S, headId) {
  const F = fit(S), { P } = S, sex = P.f ? 'f' : 'm', A = D.joints[sex], G = S.J, who = D.people[headId], M = [], fat = (P.fat - .2) * .16 + (P.muscle - .45) * .10, big = P.H / (P.f ? 1.71 : 1.82), wide = big * (1 + fat);
  // The trunk is one piece: heights run from hip joint to shoulder to the root of the neck, and a spine that leans is stood up straight.
  const hipY = A.L_Thigh[1], shY = A.L_UpperArm[1], nkY = A.Neck[1], hipT = G.thighL[1], shT = G.uarmL[1], nkT = G.neck[1] + .012 * big, line = [[A.Pelvis[1], A.Pelvis[2]], [A.Spine1[1], A.Spine1[2]], [A.Spine2[1], A.Spine2[2]], [A.Neck[1], A.Neck[2]]], back = y => { if (y <= line[0][0]) return line[0][1]; for (let i = 1; i < 4; i++) if (y < line[i][0]) return lerp(line[i - 1][1], line[i][1], (y - line[i - 1][0]) / (line[i][0] - line[i - 1][0])); return line[3][1]; };
  const hx = abs(G.thighL[0]) / abs(A.L_Thigh[0]), sx = abs(G.uarmL[0]) / abs(A.L_UpperArm[0]), cx = lerp(hx, sx, .5);
  const trunk = (p, o, w, normal) => { if (normal) { o[0] += p[0] * w; o[1] += p[1] * w; o[2] += p[2] * w; return; } const y = p[1], Y = y < shY ? hipT + (y - hipY) * (shT - hipT) / (shY - hipY) : shT + (y - shY) * (nkT - shT) / (nkY - shY), t = ss(hipY, shY, y); o[0] += w * p[0] * lerp(lerp(hx, cx, .55), sx, t) * (1 + fat * (1 - t)); o[1] += w * Y; o[2] += w * ((p[2] - back(y)) * wide + lerp(.004, .014, t)); };
  for (const b of ['hips', 'spine', 'chest']) M[BONES.indexOf(b)] = trunk;
  const at = (b, f) => { M[BONES.indexOf(b)] = f; }, id3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  // Head: eyes to eyes. Neck: joint to joint, and as long as it has to be.
  const e = who.eye, headAt = carry(e, F.E, id3, id3, F.k, F.k); at('head', headAt); { const top = [0, F.E[1] + (A.Head[1] - e[1]) * F.k, F.E[2] + (A.Head[2] - e[2]) * F.k], bot = [0, nkT, .014], sy = (top[1] - bot[1]) / (A.Head[1] - A.Neck[1]); at('neck', (p, o, w, normal) => { if (normal) return trunk(p, o, w, 1); const t = (p[1] - A.Neck[1]) / (A.Head[1] - A.Neck[1]); o[0] += w * p[0] * F.k; o[1] += w * (bot[1] + (p[1] - A.Neck[1]) * sy); o[2] += w * (lerp(bot[2], top[2], t) + (p[2] - lerp(A.Neck[2], A.Head[2], t)) * F.k); }); }
  for (const [s, k] of [['L', -1], ['R', 1]]) {
    const a = n => A[s + '_' + n], g = n => G[n + s], seg = (b, j0, j1, t0, t1, thick) => { const d0 = sub(j1, j0), d1 = sub(t1, t0), f = [0, 0, -1]; at(b + s, carry(j0, t0, frame(d0, f), frame(d1, f), len(d1) / len(d0), thick)); };
    seg('uarm', a('UpperArm'), a('Forearm'), g('uarm'), g('farm'), wide * .97); seg('farm', a('Forearm'), a('Hand'), g('farm'), g('hand'), wide * .97); seg('thigh', a('Thigh'), a('Calf'), g('thigh'), g('shin'), wide); seg('shin', a('Calf'), a('Foot'), g('shin'), g('foot'), wide);
    // Shoulder: the trunk's own shape, moved so that its joint meets the arm's
    { const q = [0, 0, 0]; trunk(a('UpperArm'), q, 1); const d = sub(g('uarm'), q); at('clav' + s, (p, o, w, normal) => { trunk(p, o, w, normal); if (!normal) for (let c = 0; c < 3; c++) o[c] += d[c] * w; }); }
    // Hand: knuckles along the arm, thumb to the front
    { const palm = sub(a('Finger2'), a('Hand')), side = sub(a('Finger1'), a('Finger4')), dir = [sin(ARM_ANGLE) * k, -cos(ARM_ANGLE), 0], z = len(sub(g('fing'), g('hand'))) / len(palm), H = carry(a('Hand'), g('hand'), frame(palm, side), frame(dir, [0, 0, -1]), z, lerp(z, big, .5)); for (const b of ['hand', 'fing', 'tip', 'thumb']) at(b + s, H); }
    { const j = a('Foot'), t = g('foot'), y = t[1] / j[1], f = (p, o, w, normal) => { if (normal) return trunk(p, o, w, 1); o[0] += w * (t[0] + (p[0] - j[0]) * big); o[1] += w * max(.001, p[1] * y); o[2] += w * (t[2] + (p[2] - j[2]) * big); }; at('foot' + s, f); at('toe' + s, f); } }
  return M;
}
/** Places and normals of a part, fitted to one person. */
function place(q, M, tweak) { const p = arr(Int16Array, q.p), n = arr(Int8Array, q.n), b = arr(Uint8Array, q.b), w = arr(Uint8Array, q.w), P = new Float32Array(q.count * 3), N = new Int8Array(q.count * 3), v = [0, 0, 0], o = [0, 0, 0], m = [0, 0, 0];
  for (let i = 0; i < q.count; i++) { const j = i * 3; for (let c = 0; c < 3; c++) { v[c] = p[j + c] / 16000; m[c] = n[i * 4 + c] / 127; } o[0] = o[1] = o[2] = 0; let t = 0; for (let k = 0; k < 4; k++) t += w[i * 4 + k]; for (let k = 0; k < 4; k++) if (w[i * 4 + k]) M[b[i * 4 + k]](v, o, w[i * 4 + k] / t); tweak?.(o, i); P[j] = o[0]; P[j + 1] = o[1]; P[j + 2] = o[2]; o[0] = o[1] = o[2] = 0; for (let k = 0; k < 4; k++) if (w[i * 4 + k]) M[b[i * 4 + k]](m, o, w[i * 4 + k] / t, 1); const l = hypot(o[0], o[1], o[2]) || 1; for (let c = 0; c < 3; c++) N[j + c] = round(o[c] / l * 127); }
  return [P, N]; }
export function folkBody(S, lod) {
  const F = fit(S), body = D.bodies[F.body], head = D.people[F.id].head, M = movers(S, F.id), n0 = body.count, n = n0 + head.count, g = { p: new Float32Array(n * 3), n: new Int8Array(n * 3), si: new Uint8Array(n * 4), sw: new Uint8Array(n * 4), r: new Uint8Array(n * 4), uv: new Uint16Array(n * 2), m0: new Int8Array(n * 4), m1: new Int8Array(n * 4), m2: new Int8Array(n * 4) };
  const { hs, O } = S, neck = S.J.neck; const top = neck[1] + .012, parts = [[body, 0, F.whole ? null : o => { if (abs(o[0]) < .13 && o[1] > top) o[1] = top + (o[1] - top) * .55; }], [head, n0, F.whole ? null : o => { const y = (o[1] - O[1]) / hs, t = ss(.172, .20, -y); if (t > 0) { const z = neck[2] + .004, r = hypot(o[0], o[2] - z) || 1, want = min(r, lerp(r, .050 * hs, t)); o[0] *= want / r; o[2] = z + (o[2] - z) * want / r; } }]]; // under the collar the neck keeps out of the cloth
  for (const [q, at, tweak] of parts) { const [p, nn] = place(q, M, tweak), k = arr(Uint8Array, q.k); g.p.set(p, at * 3); g.n.set(nn, at * 3); g.si.set(arr(Uint8Array, q.b), at * 4); g.uv.set(arr(Uint16Array, q.uv), at * 2); const w = arr(Uint8Array, q.w); for (let i = 0; i < q.count; i++) { let t = 0; for (let c = 1; c < 4; c++) t += g.sw[(at + i) * 4 + c] = w[i * 4 + c]; g.sw[(at + i) * 4] = 255 - t; const j = (at + i) * 4; g.r[j] = at ? 0 : k[i * 2 + 1]; g.r[j + 1] = at ? 0 : k[i * 2 + 1] ? 0 : 255; g.r[j + 2] = 255; g.r[j + 3] = k[i * 2] * 4; }
    if (q.m) q.m.forEach((a, i) => { const s = arr(Int8Array, a), o = g['m' + i]; for (let c = 0; c < s.length; c++) o[at * 4 + c] = round(s[c] * F.k); }); }
  const index = l => { const a = arr(Uint16Array, body.lods[l]), b = arr(Uint16Array, head.lods[l]), o = new Uint16Array(a.length + b.length); o.set(a); for (let i = 0; i < b.length; i++) o[a.length + i] = b[i] + n0; return o; };
  g.i = index(lod); if (lod === 2) g.far = index(3); return g;
}
/** Loose hair and lashes, hung on the head bone. */
export function folkHair(S, lod) {
  const F = fit(S), q = D.people[F.id].hair; if (!q) return null; const M = movers(S, F.id), [p, n] = place(q, M), uv = arr(Uint16Array, q.uv), m = arr(Int8Array, q.m[0]), a = new Uint8Array(q.count * 4), t = new Float32Array(q.count * 2), J = S.J.head;
  // Light falls on hair as on one round mass, not on each flat card
  const c = [F.E[0], F.E[1] + .025, F.E[2] + .095];
  for (let i = 0; i < q.count; i++) { const j = i * 3, r = [p[j] - c[0], (p[j + 1] - c[1]) * (p[j + 1] < c[1] ? .35 : 1), p[j + 2] - c[2]], l = hypot(...r) || 1, f = [0, 1, 2].map(k => r[k] / l * .8 + n[j + k] / 127 * .2), fl = hypot(...f) || 1; for (let k = 0; k < 3; k++) n[j + k] = round(f[k] / fl * 127);
    p[i * 3] -= J[0]; p[i * 3 + 1] -= J[1]; p[i * 3 + 2] -= J[2]; a[i * 4] = 128; a[i * 4 + 1] = 255; a[i * 4 + 2] = 255; a[i * 4 + 3] = 160; const u = uv[i * 2] / 65535, v = uv[i * 2 + 1] / 65535; t[i * 2] = 127 * 2 + 1 + u * 1.9 - .95; t[i * 2 + 1] = 20 * 2 + 1 + v * 1.9 - .95; }
  return { p, n, a, t, m: Int8Array.from(m), i: Uint16Array.from(arr(Uint16Array, q.lods[lod])) };
}
