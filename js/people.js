// Real heads: MakeHuman's public-domain face, blended into one person and hung on the game's skeleton. No three.js here, so the body worker can use it too.
//   use(buffer)            takes art/people.bin; ready() says whether it is there
//   faceShape(P)           which face shapes a person has, from the same numbers that shape the older sculpted face
//   photoHead(S)           measures for the shader: where eyes and mouth are, which skin picture
//   headMesh(o, S, lod)    adds head, eyes, teeth and neck to a body being built; handMesh the hands; sheetMesh gives lashes
let D = null, B = null; const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, { max, min, abs, hypot, round } = Math;
export function use(buf) { const n = new DataView(buf).getUint32(0, true); D = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); B = 4 + n; D.buf = buf; return D; }
export const ready = () => !!D;
const arr = (T, [at, n]) => new T(D.buf, B + at, n);

/** Face shapes, -1..1 each. K comes from bodies-faces.js, so a face keeps its character. */
export function faceShape(P) {
  const K = P.K, thin = max(0, -K.cf) * (P.age < 24 ? .5 : 1), full = max(0, K.cf), F = {
    width: K.w * .30, fat: (P.fat - .40) * .8 - .15 + K.cf * .30, square: K.js * .30 + K.j * .10, round: full * .30 - thin * .2, young: P.age < 24 ? 1.35 : P.age < 30 ? .3 : 0, jaw: K.j * .38, chinW: K.c * .5, chinH: K.l * .30, chinP: K.cp * .5, cleft: P.marks.includes('cleft') ? .8 : 0,
    cheek: K.cb * .32, cheekV: P.age < 24 ? .10 + K.cf * .18 : K.cf * .35, noseW: K.nw * .5, noseL: K.nl * .32, noseP: K.np * .36, noseH: K.nh * .34, noseT: K.nt * .5, noseB: K.nw * .3, mouthW: K.mw * .5, lips: K.lf * .5, lipH: K.lf * .35, eyeS: K.es * .22 + (P.age < 24 ? P.f ? .12 : .26 : 0), eyeH: K.es * .35, eyeT: K.et * .7, fold: K.hd * .5, bags: K.ag * .3, browY: K.by * .35 - .15, browA: K.ba * .3, browF: K.br * .4, fore: K.br * .2, ears: (K.w * 7.3 % 1) * .4, earS: (K.c * 5.1 % 1) * .3, neck: (P.muscle - .4) * .5 };
  for (const k in F) if (!(F[k] === F[k])) F[k] = 0; return F;
}
// Whose face leans which way; everybody else goes by skin.
const KIN = { murata: { asian: 1 }, truong: { asian: .85, caucasian: .15 }, tesfaye: { african: .8, caucasian: .2 }, mabuza: { african: 1 } };
/** How much of each of the six faces is in somebody. */
function mixOf(P) { const s = P.f ? 'female' : 'male', r = KIN[P.id] || (P.dark > .72 ? { african: 1 } : P.dark > .42 ? { african: .55, caucasian: .45 } : { caucasian: 1 }), o = []; for (const k in r) o.push([D.bases.indexOf(k + '-' + s), r[k]]); const t = o.reduce((a, b) => a + b[1], 0); return o.map(([i, w]) => [i, w / t]); }
export function photoHead(S) {
  if (!D) return null; if (S.photo) return S.photo; const { P } = S, { K } = P, mix = mixOf(P), k = Math.pow(P.H / (P.f ? 1.605 : 1.748), .6), m = D.parts.head.marks, avg = f => mix.reduce((a, [i, w]) => a + f(m[i]) * w, 0), top = mix.reduce((a, b) => b[1] > a[1] ? b : a)[0], [race, sex] = D.bases[top].split('-');
  const skin = P.photo && D.skins['young_' + P.photo] ? P.photo : race + '_' + sex + (race === 'caucasian' && P.K.w > 0 ? '2' : ''), E = [0, S.O[1], S.O[2] - S.F.ez * S.hs];
  const F = faceShape(P), mw = abs(avg(q => q.corner[0])) * k * (1 + F.mouthW * .08), my = avg(q => q.corner[1]) * k, ex = abs(avg(q => q.eye[0])) * k;
  // A calm face at rest, a little different for everybody: heavier or lighter lids, lower brows, corners of the mouth
  const lid = cl(.05 + K.hd * .05 - K.es * .04 + (K.c * 3.7 % 1) * .03 - (mix.some(([i]) => /^asian/.test(D.bases[i])) ? .06 : 0), 0, .12), rest = { jaw: -.020, blink: lid, browDn: cl(.17 - K.by * .14 - K.ba * .08 + K.br * .08, 0, .35), smile: cl(.12 + (K.mw * 2.3 % 1) * .06 + K.cf * .03, .06, .22) };
  return S.photo = { rest, mix, k, E, F, skin, mean: D.skins['young_' + skin], my: my / S.hs, mw: mw / S.hs, ex: ex / S.hs, ball: avg(q => q.ball) * k };
}
const move = (part, name) => part.shapes['>' + name];
/** Every place of a part for one person, in rest space. */
function places(part, S) {
  const H = photoHead(S), n = part.places * 3, p = new Float32Array(n); for (const [i, w] of H.mix) { const b = arr(Int16Array, part.base[i]), q = w * part.step; for (let j = 0; j < n; j++) p[j] += b[j] * q; }
  for (const k of [...Object.keys(H.F), ...Object.keys(H.rest)]) { const v = H.F[k] ?? H.rest[k], s = part.shapes[k in H.F ? (v < 0 ? '-' : '+') + k : '>' + k]; if (!s || !v) continue; const ix = arr(Uint16Array, s.idx), d = arr(Int8Array, s.d), q = (k in H.F ? abs(v) : v) * s.step; for (let j = 0; j < ix.length; j++) for (let c = 0; c < 3; c++) p[ix[j] * 3 + c] += d[j * 3 + c] * q; }
  for (let j = 0; j < n; j += 3) for (let c = 0; c < 3; c++) p[j + c] = p[j + c] * H.k + H.E[c]; return p;
}
function normals(part, p) { const at = arr(Uint16Array, part.at), ix = arr(Uint16Array, part.lods[0]), n = new Float32Array(p.length); for (let t = 0; t < ix.length; t += 3) { const a = at[ix[t]] * 3, b = at[ix[t + 1]] * 3, c = at[ix[t + 2]] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2], N = [y * w - z * v, z * u - x * w, x * v - y * u]; for (const i of [a, b, c]) for (let q = 0; q < 3; q++) n[i + q] += N[q]; }
  for (let i = 0; i < n.length; i += 3) { const l = hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; }
// How far each kind of movement goes at full strength: 127 steps of these many metres.
export const REACH = { blink: .014, jaw: .040, smile: .014, browUp: .012, browDn: .012 };
const deltas = (part, name, k) => { const s = move(part, name), o = new Int8Array(part.places * 3); if (!s) return o; const ix = arr(Uint16Array, s.idx), d = arr(Int8Array, s.d), q = s.step * k / REACH[name] * 127; for (let j = 0; j < ix.length; j++) for (let c = 0; c < 3; c++) o[ix[j] * 3 + c] = round(cl(d[j * 3 + c] * q, -127, 127)); return o; };
/** moves -> three attributes of four small numbers: blink.xyz + brows up, jaw.xyz + brows down, smile.xyz + brows in */
function moves(part, k, lid = 0, lips = 1) { const b = deltas(part, 'blink', k * (1 - lid)), j = deltas(part, 'jaw', k * lips), s = deltas(part, 'smile', k * lips), u = deltas(part, 'browUp', k), d = deltas(part, 'browDn', k), n = part.places, o = [new Int8Array(n * 4), new Int8Array(n * 4), new Int8Array(n * 4)]; for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { o[0][i * 4 + c] = b[i * 3 + c]; o[1][i * 4 + c] = j[i * 3 + c]; o[2][i * 4 + c] = s[i * 3 + c]; } o[0][i * 4 + 3] = u[i * 3 + 1]; o[1][i * 4 + 3] = d[i * 3 + 1]; o[2][i * 4 + 3] = d[i * 3]; } return o; }

/** Adds the head to a body in the making. extra(q) gives [hairline, beard] at a point in head units. */
export function headMesh(o, S, lod, B, vert, extra) {
  const part = D.parts.head, H = photoHead(S), p = places(part, S), n = normals(part, p), at = arr(Uint16Array, part.at), uv = arr(Uint16Array, part.uv), ix = arr(Uint16Array, part.lods[lod]), sh = arr(Uint8Array, part.shade), kind = arr(Uint8Array, part.kind), mv = moves(part, H.k, H.rest.blink, lod > 1 ? 0 : 1) /* far away the lips stay shut: nothing is behind them */, { O, hs } = S; let top = 0; for (const i of ix) top = max(top, i + 1);
  const base = o.p.length / 3; o.uv ||= []; o.m ||= [[], [], []]; while (o.uv.length < base * 2) o.uv.push(0, 0); for (const a of o.m) while (a.length < base * 4) a.push(0);
  for (let i = 0; i < top; i++) { const v = at[i], q = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], h = [q[0] / hs, (q[1] - O[1]) / hs, (q[2] - O[2]) / hs], kd = kind[v];
    // The picture's neck ends in a notch at the front, above some collars: draw it further down.
    if (!kd) { const e = .046 * ss(-.128, -.160, h[1]) * ss(.018, -.004, h[2]); h[1] -= e; q[1] -= e * hs; }
    // Below the collar the neck narrows, so that it never shows through the clothes.
    const c = -.128 - .040 * ss(.02, -.03, h[2]) - .012 * ss(.02, .06, abs(h[0])) * ss(.075, .045, h[2]) + .010 * ss(.050, .080, h[2]) - .022 * ss(.048, .056, S.nr) * ss(.060, .030, h[2]), tuck = ss(c, c - .030, h[1]); if (tuck > 0 && !kd) { const r = hypot(h[0], h[2] - .030) || 1, want = min(r, lerp(r, min(r, .050 - .026 * ss(-.150, -.180, h[1])), tuck)); q[0] *= want / r; q[2] = O[2] + (.030 + (h[2] - .030) * want / r) * hs; }
    const k = kd ? 1 : ss(-.155, -.075, h[1] + max(0, h[2]) * .35), m = kd === 0 ? extra(h) : [0, 0], w = [[B.head, k], [B.neck, (1 - k) * ss(-.215, -.15, h[1])], [B.chest, (1 - k) * (1 - ss(-.215, -.15, h[1]))]];
    vert(o, ...q, n[v * 3], n[v * 3 + 1], n[v * 3 + 2], w, .5 + m[0] * 12, m[1], lod > 1 ? .45 + .55 * sh[v] / 255 : sh[v] / 255, kd === 1 ? 5.5 : kd === 2 ? 6 : 5); o.uv.push(uv[i * 2], uv[i * 2 + 1]); for (let a = 0; a < 3; a++) for (let c = 0; c < 4; c++) o.m[a].push(mv[a][v * 4 + c]); }
  for (const i of ix) o.i.push(base + i);
  // At the middle distance nothing is drawn inside the mouth, so a dark back keeps the background from showing between the lips
  if (lod === 1) { const at0 = o.p.length / 3, w = H.mw * hs * .92, y = H.E[1] + H.my * hs, z = H.E[2] + H.mix.reduce((a, [i, k]) => a + part.marks[i].corner[2] * k, 0) * H.k + .007;
    for (const [a, b] of [[-1, .008], [1, .008], [.5, -.016], [-.5, -.016]]) { vert(o, a * w, y + b, z, 0, 0, -1, [[B.head, 1]], 0, .5, .02, 6); o.uv.push(0, 0); for (const m of o.m) m.push(0, 0, 0, 0); } o.i.push(at0, at0 + 1, at0 + 2, at0, at0 + 2, at0 + 3); }
}
const lerp = (a, b, t) => a + (b - a) * t;
/** One hand, k 1 right or -1 left. */
export function handMesh(o, S, k, lod, B, vert) {
  const part = D.parts.hand, H = photoHead(S), P = part.places, p = new Float32Array(P * 3); for (const [i, w] of H.mix) { const b = arr(Int16Array, part.base[i]), q = w * part.step; for (let j = 0; j < p.length; j++) p[j] += b[j] * q; }
  const n = normals(part, p), at = arr(Uint16Array, part.at), uv = arr(Uint16Array, part.uv), ix = arr(Uint16Array, part.lods[lod]), sh = arr(Uint8Array, part.shade), wt = arr(Uint8Array, part.w), s = k > 0 ? 'R' : 'L', g = S.hg, c = Math.cos(.38), e = Math.sin(.38); let top = 0; for (const i of ix) top = max(top, i + 1); const f = part.flip ? -1 : 1;
  const base = o.p.length / 3; while (o.uv.length < base * 2) o.uv.push(0, 0); for (const a of o.m) while (a.length < base * 4) a.push(0);
  for (let i = 0; i < top; i++) { const v = at[i], x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2], q = S.handToRest(x * g, y * g, z * g), nx = n[v * 3] * f, ny = n[v * 3 + 1] * f, nZ = n[v * 3 + 2] * f, kn = wt[v * 3] / 255, tp = wt[v * 3 + 1] / 255, th = wt[v * 3 + 2] / 255, a = ss(0, .018, y + .004), r = max(0, 1 - kn - tp - th);
    vert(o, q[0] * k, q[1], q[2], (nx * c - ny * e) * k, nx * e + ny * c, nZ, [[B['hand' + s], r * (1 - a)], [B['farm' + s], r * a], [B['fing' + s], kn], [B['tip' + s], tp], [B['thumb' + s], th]], 0, .5, sh[v] / 255, 6.5); o.uv.push(uv[i * 2], uv[i * 2 + 1]); for (const m of o.m) m.push(0, 0, 0, 0); }
  const turn = (k < 0) !== (f < 0); for (let i = 0; i < ix.length; i += 3) o.i.push(base + ix[i], base + ix[i + (turn ? 2 : 1)], base + ix[i + (turn ? 1 : 2)]);
}
/** A spot of the skin picture on top of the head, for hair that is part of the body far away. */
export const crown = () => { const h = D.parts.head; if (!h.crown) { const b = arr(Int16Array, h.base[0]), at = arr(Uint16Array, h.at), uv = arr(Uint16Array, h.uv); let m = 0; for (let i = 0; i < at.length; i++) if (b[at[i] * 3 + 1] > b[at[m] * 3 + 1]) m = i; h.crown = [uv[m * 2], uv[m * 2 + 1]]; } return h.crown; };
/** Lashes, for the hair mesh. put(q, n, u, v, shade, kind, moves) adds a vertex and returns its number. */
export function sheetMesh(S, name, lod, kind, put, tri) { const part = D.parts[name]; if (!part || !part.lods[lod]) return false; const H = photoHead(S), p = places(part, S), n = normals(part, p), at = arr(Uint16Array, part.at), uv = arr(Uint16Array, part.uv), ix = arr(Uint16Array, part.lods[lod]), sh = arr(Uint8Array, part.shade), b = deltas(part, 'blink', H.k * (1 - H.rest.blink)), id = new Map(), keep = S.P.f ? .70 : .34;
  // The model wears stage lashes. Theirs are cut back toward the lid: a little on women, a lot on men.
  if (name === 'lash') for (let i = 0; i < p.length; i += 3) { const x = p[i] / H.k, y = (p[i + 1] - H.E[1]) / H.k, z = (p[i + 2] - H.E[2]) / H.k, r = hypot(y, z), q = r > .0160 ? (.0160 + (r - .0160) * keep) / r : 1, e = max(0, abs(x) - .0450) * (1 - keep); p[i] = (x - Math.sign(x) * e) * H.k; p[i + 1] = H.E[1] + y * q * H.k; p[i + 2] = H.E[2] + z * q * H.k; }
  for (const i of ix) { if (!id.has(i)) { const v = at[i]; id.set(i, put([p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], [n[v * 3], n[v * 3 + 1], n[v * 3 + 2]], uv[i * 2] / 65535, uv[i * 2 + 1] / 65535, sh[v] / 255, kind, [b[v * 3], b[v * 3 + 1], b[v * 3 + 2]])); } tri(id.get(i)); } return true; }

/** Distance to the real head in head units, on a grid of 6 mm, so that combed hair, beards and hats grow from this face and no other. */
export function headField(S) {
  if (S.field) return S.field; const part = D.parts.head, p = places(part, S), at = arr(Uint16Array, part.at), ix = arr(Uint16Array, part.lods[1]), kind = arr(Uint8Array, part.kind), { O, hs } = S, h = .006, lo = [-.108, -.190, -.150], N = [37, 56, 48], n = N[0] * N[1] * N[2], g = new Float32Array(n).fill(9), sg = new Float32Array(n), R = .026;
  for (let t = 0; t < ix.length; t += 3) { const v = [0, 1, 2].map(i => at[ix[t + i]]); if (kind[v[0]] === 1) continue; const [a, b, c] = v.map(i => [p[i * 3] / hs, (p[i * 3 + 1] - O[1]) / hs, (p[i * 3 + 2] - O[2]) / hs]), ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], l = hypot(...m); if (l < 1e-12) continue;
    const r = [0, 1, 2].map(j => [max(0, Math.floor((min(a[j], b[j], c[j]) - R - lo[j]) / h)), min(N[j] - 1, Math.ceil((max(a[j], b[j], c[j]) + R - lo[j]) / h))]), d1 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2, d2 = ab[0] * ac[0] + ab[1] * ac[1] + ab[2] * ac[2], d3 = ac[0] ** 2 + ac[1] ** 2 + ac[2] ** 2, den = d1 * d3 - d2 * d2;
    const ax = ab[0], ay = ab[1], az = ab[2], cx = ac[0], cy = ac[1], cz = ac[2], qx = cx - ax, qy = cy - ay, qz = cz - az, qq = qx * qx + qy * qy + qz * qz, mx = m[0] / l, my = m[1] / l, mz = m[2] / l, i0 = r[0][0], i1 = r[0][1];
    for (let k = r[2][0]; k <= r[2][1]; k++) for (let j = r[1][0]; j <= r[1][1]; j++) { const y = lo[1] + j * h - a[1], z = lo[2] + k * h - a[2]; for (let i = i0; i <= i1; i++) { const o = i + N[0] * (j + N[1] * k), x = lo[0] + i * h - a[0], pl = x * mx + y * my + z * mz; if (abs(pl) > g[o] + 1e-6) continue; // the plane is already farther than the best so far
      const e1 = x * ax + y * ay + z * az, e2 = x * cx + y * cy + z * cz; let u = (d3 * e1 - d2 * e2) / den, w = (d1 * e2 - d2 * e1) / den;
      if (u < 0 || w < 0 || u + w > 1) { let bd = 9; for (let f = 0; f < 3; f++) { let U = 0, W = 0; if (f === 0) U = cl(e1 / d1); else if (f === 1) W = cl(e2 / d3); else { W = cl(((x - ax) * qx + (y - ay) * qy + (z - az) * qz) / qq); U = 1 - W; } const X = x - ax * U - cx * W, Y = y - ay * U - cy * W, Z = z - az * U - cz * W, v = X * X + Y * Y + Z * Z; if (v < bd) { bd = v; u = U; w = W; } } }
      const dx = x - ax * u - cx * w, dy = y - ay * u - cy * w, dz = z - az * u - cz * w, d = Math.sqrt(dx * dx + dy * dy + dz * dz), s = dx * mx + dy * my + dz * mz; if (d < g[o] - 1e-6 || d < g[o] + 1e-6 && abs(s) > abs(sg[o])) { g[o] = d; sg[o] = s; } } } }
  for (let o = 0; o < n; o++) if (g[o] < 9 && sg[o] < 0) g[o] = -g[o];
  // Cells no triangle came near take the side of their neighbor
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) { let far = R; for (let i = 0; i < N[0]; i++) { const o = i + N[0] * (j + N[1] * k); if (g[o] === 9) g[o] = far; else far = g[o] < 0 ? -R : R; } }
  return S.field = (x, y, z) => { const a = cl((x - lo[0]) / h, 0, N[0] - 1.001), b = cl((y - lo[1]) / h, 0, N[1] - 1.001), c = cl((z - lo[2]) / h, 0, N[2] - 1.001), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, o = i + N[0] * (j + N[1] * k), Y = N[0], Z = N[0] * N[1], q = o => g[o] * (1 - u) + g[o + 1] * u, out = hypot(x - (lo[0] + a * h), y - (lo[1] + b * h), z - (lo[2] + c * h)); return (q(o) * (1 - v) + q(o + Y) * v) * (1 - w) + (q(o + Z) * (1 - v) + q(o + Z + Y) * v) * w + out; };
}
