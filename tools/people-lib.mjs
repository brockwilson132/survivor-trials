// Turns MakeHuman's public-domain (CC0) sources into small meshes for the game. Pure functions, no files read here: tools/people-test.mjs checks them on made-up shapes.
/** Wavefront text -> { p: positions, t: uvs, tris: [{ v:[3], t:[3], g }] }. Quads are split along the shorter diagonal. keep(group) picks the groups. */
export function readObj(txt, keep = () => true) {
  const p = [], t = [], tris = []; let g = '';
  for (const line of txt.split('\n')) { const a = line.trim().split(/\s+/); if (a[0] === 'v') p.push([+a[1], +a[2], +a[3]]); else if (a[0] === 'vt') t.push([+a[1], +a[2]]); else if (a[0] === 'g') g = a[1] || ''; else if (a[0] === 'f' && keep(g)) {
    const c = a.slice(1).map(s => { const [v, u] = s.split('/'); return [v - 1, u ? u - 1 : -1]; }), tri = (i, j, k) => tris.push({ v: [c[i][0], c[j][0], c[k][0]], t: [c[i][1], c[j][1], c[k][1]], g });
    if (c.length === 4) { if (dist(p[c[0][0]], p[c[2][0]]) <= dist(p[c[1][0]], p[c[3][0]])) { tri(0, 1, 2); tri(0, 2, 3); } else { tri(0, 1, 3); tri(1, 2, 3); } } else for (let i = 2; i < c.length; i++) tri(0, i - 1, i); } }
  return { p, t, tris };
}
/** A .target file: vertex number and how far it moves. -> Map(index -> [x, y, z]) */
export function readTarget(txt) { const m = new Map(); for (const l of txt.split('\n')) { if (!l || l[0] === '#') continue; const a = l.trim().split(/\s+/); if (a.length >= 4) m.set(+a[0], [+a[1], +a[2], +a[3]]); } return m; }
export function blend(p, list) { const o = p.map(v => [...v]); for (const [m, k] of list) if (k) for (const [i, d] of m) if (o[i]) for (let j = 0; j < 3; j++) o[i][j] += d[j] * k; return o; }
/** A .mhclo file ties hair, lashes, teeth and eyes to the body: each vertex hangs from three body vertices, or sits on one. */
export function readClo(txt) {
  const o = { scale: [null, null, null], refs: [] }; let on = false; for (const l of txt.split('\n')) { const a = l.trim().split(/\s+/); if (!a[0] || a[0][0] === '#') continue; const s = /^([xyz])_scale$/.exec(a[0]); if (s) { o.scale['xyz'.indexOf(s[1])] = [+a[1], +a[2], +a[3]]; continue; } if (/^verts/.test(a[0])) { on = true; continue; } if (on && !/^-?\d/.test(a[0])) on = false; if (!on) continue;
    if (a.length === 1) o.refs.push({ v: [+a[0]], w: [1], d: [0, 0, 0] }); else if (a.length >= 9) o.refs.push({ v: [+a[0], +a[1], +a[2]], w: [+a[3], +a[4], +a[5]], d: [+a[6], +a[7], +a[8]] }); } return o;
}
export function fitClo(clo, p) { const k = clo.scale.map((s, j) => s ? Math.abs(p[s[0]][j] - p[s[1]][j]) / s[2] : 1); return clo.refs.map(r => [0, 1, 2].map(j => r.v.reduce((q, v, i) => q + p[v][j] * r.w[i], 0) + r.d[j] * k[j])); }

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normal = (a, b, c) => { const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n); return l > 1e-14 ? [n[0] / l, n[1] / l, n[2] / l, l / 2] : null; };
/**
 * Fewer triangles using only vertices that are already there, so every shape change works at every level of detail and all levels share one vertex buffer.
 * Texture seams and open edges stay whole. weight(v) > 1 protects a vertex (eyelids, lips). targets: triangle counts, largest first.
 * -> { levels: [tris], order: corners 'v/t' with those of the coarsest level first }
 */
export function simplify({ p, tris }, targets, weight = () => 1) {
  const T = tris.map(t => ({ v: [...t.v], t: [...t.t], g: t.g, dead: false })), at = new Map(), Q = new Map(), ver = new Map(); let alive = T.length;
  T.forEach((t, i) => { for (const v of t.v) { if (!at.has(v)) at.set(v, new Set()); at.get(v).add(i); } }); for (const v of at.keys()) { Q.set(v, new Float64Array(10)); ver.set(v, 0); }
  const plane = (v, n, d, w) => { const q = Q.get(v), a = [n[0], n[1], n[2], d]; let k = 0; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) q[k++] += a[i] * a[j] * w; };
  const edges = new Map(), ek = (a, b) => a < b ? a + '_' + b : b + '_' + a; for (const t of T) { const n = normal(p[t.v[0]], p[t.v[1]], p[t.v[2]]); for (let i = 0; i < 3; i++) { if (n) plane(t.v[i], n, -dot(n, p[t.v[0]]), n[3]); const k = ek(t.v[i], t.v[(i + 1) % 3]); if (!edges.has(k)) edges.set(k, []); edges.get(k).push([t, i, n]); } }
  // Open edges and seams get an upright plane, which keeps their outline.
  for (const l of edges.values()) { const [t, i, n] = l[0], j = (i + 1) % 3; let hold = l.length === 1; if (l.length === 2) { const [s, m] = l[1], x = s.v[m] === t.v[i] ? [s.t[m], s.t[(m + 1) % 3]] : [s.t[(m + 1) % 3], s.t[m]]; hold = x[0] !== t.t[i] || x[1] !== t.t[j]; } if (!hold || !n) continue; const a = p[t.v[i]], b = p[t.v[j]], e = sub(b, a), c = cross(e, n), L = Math.hypot(...c); if (L < 1e-12) continue; const u = c.map(x => x / L); for (const v of [t.v[i], t.v[j]]) plane(v, u, -dot(u, a), dot(e, e) * 4); }
  const err = (q, r, v) => { const [x, y, z] = p[v], s = i => q[i] + r[i]; return s(0) * x * x + 2 * s(1) * x * y + 2 * s(2) * x * z + 2 * s(3) * x + s(4) * y * y + 2 * s(5) * y * z + 2 * s(6) * y + s(7) * z * z + 2 * s(8) * z + s(9); };
  const around = v => { const o = new Set(); for (const i of at.get(v)) for (const w of T[i].v) if (w !== v) o.add(w); return o; };
  // Can u slide onto v? Returns where each texture corner of u goes, or null.
  const move = (u, v) => { const shared = [...at.get(u)].filter(i => T[i].v.includes(v)); if (!shared.length || shared.length > 2) return null; const map = new Map(); for (const i of shared) { const t = T[i], a = t.t[t.v.indexOf(u)], b = t.t[t.v.indexOf(v)]; if (map.has(a) && map.get(a) !== b) return null; map.set(a, b); }
    const cnt = new Map(); for (const i of at.get(u)) { const t = T[i], k = t.v.indexOf(u); if (!map.has(t.t[k])) return null; for (const w of t.v) if (w !== u) cnt.set(w, (cnt.get(w) || 0) + 1); } if ([...cnt.values()].some(c => c === 1) && cnt.get(v) !== 1) return null; // u is on an open edge: only along it
    if ([...cnt.values()].some(c => c > 2)) return null; const nu = around(u), nv = around(v); let both = 0; for (const w of nu) if (nv.has(w)) both++; if (both !== shared.length) return null; // would pinch the surface
    for (const i of at.get(u)) { const t = T[i]; if (t.v.includes(v)) continue; const n0 = normal(...t.v.map(w => p[w])), n1 = normal(...t.v.map(w => p[w === u ? v : w])); if (!n1 || n0 && dot(n0, n1) < .35) return null; } return map; };
  const heap = [], less = (a, b) => a.c < b.c, push = x => { heap.push(x); let i = heap.length - 1; while (i) { const q = i - 1 >> 1; if (!less(heap[i], heap[q])) break; [heap[i], heap[q]] = [heap[q], heap[i]]; i = q; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && less(heap[k], heap[m])) m = k; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return r; };
  const offer = u => { for (const v of around(u)) push({ u, v, a: ver.get(u), b: ver.get(v), c: (Math.max(0, err(Q.get(u), Q.get(v), v)) + 1e-9 * dist(p[u], p[v]) ** 2) * weight(u) }); }; for (const v of at.keys()) offer(v);
  const levels = [], gone = [], snap = () => T.filter(t => !t.dead).map(t => ({ v: [...t.v], t: [...t.t], g: t.g })); let k = 0; while (k < targets.length && targets[k] >= alive) { levels.push(snap()); k++; }
  while (k < targets.length && heap.length) { const { u, v, a, b } = pop(); if (!at.has(u) || !at.has(v) || ver.get(u) !== a || ver.get(v) !== b) continue; const map = move(u, v); if (!map) continue;
    for (const i of [...at.get(u)]) { const t = T[i]; if (t.v.includes(v)) { t.dead = true; alive--; for (const w of t.v) at.get(w)?.delete(i); } else { const c = t.v.indexOf(u); t.v[c] = v; t.t[c] = map.get(t.t[c]); at.get(v).add(i); } } const qu = Q.get(u), qv = Q.get(v); for (let i = 0; i < 10; i++) qv[i] += qu[i]; at.delete(u); gone.push(u);
    const near = around(v); for (const w of [v, ...near]) ver.set(w, ver.get(w) + 1); for (const w of [v, ...near]) offer(w); for (const w of near) for (const x of around(w)) if (x !== v && !near.has(x)) push({ u: x, v: w, a: ver.get(x), b: ver.get(w), c: (Math.max(0, err(Q.get(x), Q.get(w), w)) + 1e-9 * dist(p[x], p[w]) ** 2) * weight(x) });
    while (k < targets.length && alive <= targets[k]) { levels.push(snap()); k++; } }
  while (levels.length < targets.length) levels.push(snap()); // no more can go without tearing a seam
  const order = [], seen = new Set(); for (let l = levels.length - 1; l >= 0; l--) for (const t of levels[l]) for (let i = 0; i < 3; i++) { const key = t.v[i] + '/' + t.t[i]; if (!seen.has(key)) { seen.add(key); order.push(key); } } return { levels, order };
}
/** Sparse shape change -> small integers for the chosen vertices: { n, step, idx: Uint16Array, d: Int8Array }. */
export function packShape(m, verts, floor = 1e-4) { const at = [], d = []; let top = 0; verts.forEach((v, i) => { const x = m.get(v); if (x && Math.hypot(...x) > floor) { at.push(i); d.push(...x); top = Math.max(top, ...x.map(Math.abs)); } }); const step = top / 127 || 1; return { n: at.length, step, idx: Uint16Array.from(at), d: Int8Array.from(d, x => Math.round(x / step)) }; }
