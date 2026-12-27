// Builds one adult human as signed distance fields and turns them into skinned meshes. Pure maths, so it also runs in a worker (bodies-worker.js).
// (three.js is never loaded here.)
// Rest pose: standing, facing -z, right side +x, arms 42 degrees out from the body.
import { scalp, beard, thick, styleOf, farHair } from './bodies-hair.js';
import { BUILD, faceOf } from './bodies-faces.js';
import { ready as folk, fit, folkBody } from './folk.js';
import { ready as photo, headMesh, handMesh, photoHead, crown } from './people.js';
const { min, max, abs, sqrt, sin, cos, exp, PI, floor, hypot } = Math;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * .25; };
const ell = (x, y, z, a, b, c, r, s, t) => { x -= a; y -= b; z -= c; const i = x / r, j = y / s, k = z / t, k0 = sqrt(i * i + j * j + k * k); if (k0 < 1e-4) return -min(r, s, t); const m = i / r, n = j / s, o = k / t; return k0 * (k0 - 1) / sqrt(m * m + n * n + o * o); };
const cap = (x, y, z, ax, ay, az, bx, by, bz, r, s) => { const ux = bx - ax, uy = by - ay, uz = bz - az; x -= ax; y -= ay; z -= az; const t = cl((x * ux + y * uy + z * uz) / (ux * ux + uy * uy + uz * uz)); x -= ux * t; y -= uy * t; z -= uz * t; return sqrt(x * x + y * y + z * z) - (r + (s - r) * t); };
// Value noise
const PT = new Uint8Array(512), VT = new Float32Array(256); { let s = 1234567; const r = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0, (s >>> 0) / 4294967296); for (let i = 0; i < 256; i++) { PT[i] = i; VT[i] = r() * 2 - 1; } for (let i = 255; i > 0; i--) { const j = floor(r() * (i + 1)), t = PT[i]; PT[i] = PT[j]; PT[j] = t; } for (let i = 0; i < 256; i++) PT[i + 256] = PT[i]; }
export function noise(x, y, z) {
  const X = floor(x), Y = floor(y), Z = floor(z); x -= X; y -= Y; z -= Z; const i = X & 255, j = Y & 255, k = Z & 255, u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
  const A = PT[i] + j, B = PT[i + 1] + j, a = PT[A & 255] + k, b = PT[A + 1 & 255] + k, c = PT[B & 255] + k, d = PT[B + 1 & 255] + k, g = (n) => VT[PT[n & 255]];
  return lerp(lerp(lerp(g(a), g(c), u), lerp(g(b), g(d), u), v), lerp(lerp(g(a + 1), g(c + 1), u), lerp(g(b + 1), g(d + 1), u), v), w);
}
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'farmL', 'handL', 'fingL', 'tipL', 'thumbL', 'clavR', 'uarmR', 'farmR', 'handR', 'fingR', 'tipR', 'thumbR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'];
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 8, 9, 8, 2, 12, 13, 14, 15, 16, 15, 0, 19, 20, 21, 0, 23, 24, 25];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
export const ARM_ANGLE = .38;

// Everything about a person that affects shape, from a loose spec. Missing fields are filled from a hash of the id.
export function person(spec = {}) {
  const L = { ...spec, ...(spec.looks || {}) }, id = spec.id ?? L.seed ?? 'x'; let h = hash(id); const r = () => (h = Math.imul(h ^ h >>> 15, 2246822519) + 0x9E3779B9 | 0, h ^= h >>> 13, (h >>> 0) / 4294967296);
  for (let i = 0; i < 4; i++) r();
  const f = /^(f|w)/i.test(L.sex ?? (r() < .5 ? 'm' : 'f')), age = cl(L.age ?? 22 + r() * 38, 18, 75), F = L.face || {}, C = L.clothes || {};
  const tones = [0xf0d0bd, 0xe0b79c, 0xc89a78, 0xb07e5b, 0x8a5a3c, 0x6f4a33, 0x4a2f21], hairs = [0x15100d, 0x2a1e19, 0x4a3426, 0x7a5a3a, 0xa8845a, 0x8a8076];
  const skin = L.skin ?? tones[floor(r() * 7)], lum = ((skin >> 16) * .3 + (skin >> 8 & 255) * .59 + (skin & 255) * .11) / 255, dark = ss(.7, .25, lum);
  const top = C.top ?? ['tee', 'henley', 'shirt', 'flannel', 'sweater', 'hoodie'][floor(r() * 6)], layer = C.layer === undefined ? [null, 'jacket', 'vest', 'shell'][floor(r() * 4)] : C.layer;
  
  const K = faceOf(id, r, F, dark);
  return { id, f, age, K, civil: !!spec.civil, own: !!F.kind, H: L.height ?? (f ? 1.60 + r() * .15 : 1.70 + r() * .18), muscle: L.muscle ?? r() * .7, fat: L.fat ?? r() * .5, skin, dark, eyes: L.eyes ?? [0x3a2618, 0x5b7a8c, 0x5a6a44, 0x4a3222][floor(r() * 4)],
    hair: { style: L.hair?.style ?? (f ? ['ponytail', 'bob', 'bun', 'shoulder'] : ['short', 'fade', 'side-part', 'curly'])[floor(r() * 4)], color: L.hair?.color ?? hairs[floor(r() * 6)] }, beard: L.beard ?? null, hat: L.hat ?? null, marks: L.marks || [],
noseW: .4 + K.nw * .4, nose: .4 + K.np * .5, lips: cl((f ? .66 : .42) + K.lf * .40), eyeX: .0312 + K.ex * .0024, eyeOpen: (f ? 1.02 : .97) + K.es * .13 - K.hd * .06 - ss(40, 65, age) * .06, tilt: K.et * .22 - ss(40, 65, age) * .04, brow: .5 + K.by, asym: (r() - .5) * .028, crook: (r() - .5) * .004,
    top, layer, closed: !!C.closed, topColor: C.topColor ?? 0x55606a, layerColor: C.layerColor ?? 0x3c4238, legs: C.legs ?? 0x35302e, boots: C.boots ?? 0x2c241f, number: L.number ?? spec.number ?? 0 };
}

const CLOTH = { tee: [.007, .45, .012], rashguard: [.007, 1, .008], henley: [.008, 1, .006], shirt: [.010, 1, .010], flannel: [.012, 1, .012], sweater: [.015, 1, .012], hoodie: [.018, 1, .015] };
const LAYER = { vest: [.017, 0, 0, .495], cardigan: [.013, 1, .010, .455], jacket: [.017, 1, .014, .475], shell: [.013, 1, .013, .465], coat: [.018, 1, .016, .35] };
export function sculpt(spec) {
  const P = person(spec), H = P.H, f = P.f, mu = P.muscle, fa = P.fat, age = P.age, old = cl(ss(36, 66, age) + P.K.ag * .30), hs = (f ? .955 : 1) * 1.055 * (.9 + .1 * H / (f ? 1.67 : 1.79));
  const T = CLOTH[P.top] || CLOTH.henley, Y = P.layer ? LAYER[P.layer] || LAYER.jacket : null;
  // Torso profile rows: height, half width, front depth, back depth, all times body height.
  const m = f ? [[.44, .060, .040, .045], [.47, .083, .048, .056], [.50, .100, .055, .074], [.53, .103, .058, .073], [.565, .096, .057, .055], [.61, .078, .053, .043], [.65, .077, .054, .044], [.70, .084, .058, .051], [.74, .089, .062, .056], [.775, .085, .056, .056], [.805, .070, .043, .050], [.826, .050, .033, .045], [.843, .034, .020, .037], [.87, .022, .012, .029]]
    : [[.44, .060, .040, .045], [.47, .080, .050, .056], [.50, .094, .058, .070], [.53, .095, .059, .068], [.565, .090, .058, .053], [.61, .083, .056, .045], [.65, .085, .058, .046], [.70, .094, .064, .054], [.74, .101, .068, .060], [.775, .096, .062, .060], [.805, .080, .049, .055], [.826, .060, .038, .050], [.843, .039, .024, .040], [.87, .026, .015, .032]];
  // Nobody's frame is quite like the next: shoulders, ribcage and hips each lean their own way, and the young are slighter
  const hf = hash(P.id + 'frame'), [frame, hipv, waist, legv] = BUILD[P.id] || [0, 8, 16, 21].map(b => (hf >>> b & 255) / 127.5 - 1), slight = 1 - ss(23, 30, age), girth = y => { const c = ss(.60, .72, y) * ss(.86, .80, y), h = ss(.60, .54, y) * ss(.44, .49, y); return 1 + c * (.075 * frame - .110 * slight) + h * (.065 * hipv - (f ? .100 : .070) * slight) + (.065 * waist - .03 * slight) * exp(-(((y - .62) / .05) ** 2)); };
  const limb = 1 - .085 * slight + .04 * frame, thigh = 1 - .125 * slight + .055 * legv + .025 * hipv, deep = 1 - .05 * slight + .02 * frame;
  const N = 90, y0 = .3 * H, dy = .6 * H / N, tab = new Float32Array((N + 1) * 6);
  const row = (y, k) => { let i = 0; while (i < m.length - 2 && m[i + 1][0] < y) i++; const a = m[max(0, i - 1)], b = m[i], c = m[i + 1], d = m[min(m.length - 1, i + 2)], t = cl((y - b[0]) / (c[0] - b[0])), p = (c[k] - a[k]) * .5, q = (d[k] - b[k]) * .5; return b[k] + t * (p + t * (3 * (c[k] - b[k]) - 2 * p - q + t * (2 * (b[k] - c[k]) + p + q))); };
  const hem = (Y ? Y[3] : P.top === 'shirt' ? .505 : .478) * H, tk = T[0] + (Y ? Y[0] : 0), drape = P.top === 'rashguard' && !Y ? .38 : Y ? .75 : .55;
  for (let i = 0; i <= N; i++) {
    const y = .3 + .6 * i / N, belly = exp(-(((y - .595) / .055) ** 2)), chest = exp(-(((y - .755) / .04) ** 2)), bust = f ? exp(-(((y - .725) / .028) ** 2)) : 0;
    let w = row(y, 1) * girth(y) + belly * (fa - .2) * .020 + (chest * (mu - .35) * .010) + exp(-(((y - .52) / .05) ** 2)) * (fa - .2) * .012, fr = row(y, 2) * deep + belly * max(0, fa - .15) * (f ? .034 : .046) + chest * (mu - .3) * .008, bk = row(y, 3) * deep + chest * (mu - .3) * .006 + belly * (fa - .2) * .010;
    // Clothing hangs from the chest and shoulders instead of following the waist.
    const dr = drape * ss(.76, .66, y), sk = ss(.50, .38, y), cw = max(w, lerp(w, (f ? .092 : .098) + fa * .012, dr)) + sk * .012, cf = max(fr + bust * .012, lerp(fr, .064 + bust * .010 + (f ? .008 : 0) + fa * .03, dr)), cb = max(bk, lerp(bk, .058, dr));
    tab.set([w * H, fr * H, bk * H, cw * H, cf * H, cb * H], i * 6);
  }
  const J = {}, sx = (f ? .0865 : .0965) + (mu - .4) * .008 + frame * .0055 - slight * .0065, sh = [sx * H, (f ? .793 : .797) * H, .008], ad = [sin(ARM_ANGLE), -cos(ARM_ANGLE), 0], ul = .172 * H, fl = .150 * H, hl = .106 * H * (f ? .96 : 1);
  const el = [sh[0] + ad[0] * ul, sh[1] + ad[1] * ul, sh[2]], wr = [el[0] + ad[0] * fl, el[1] + ad[1] * fl, sh[2]], hp = [.053 * H, .520 * H, .002], kn = [.055 * H, .283 * H, -.006], an = [.057 * H, .047 * H, .014], to = [.063 * H, .018, -.105 * H / 1.75];
  const O = [0, H - .1165 * hs, -.016]; // centre of the head at eye level
  J.hips = [0, .545 * H, .004]; J.spine = [0, .605 * H, .010]; J.chest = [0, .700 * H, .012]; J.neck = [0, .842 * H, .014]; J.head = [0, O[1] - .048 * hs, .004];
  for (const [s, k] of [['L', -1], ['R', 1]]) { const p = a => [a[0] * k, a[1], a[2]], q = (x, y, z) => { const c = ad[1], n = ad[0]; return [(wr[0] - y * n - x * c) * k, wr[1] - y * c - x * -n * -1, wr[2] + z]; };
    J['clav' + s] = [.02 * H * k, .818 * H, 0]; J['uarm' + s] = p(sh); J['farm' + s] = p(el); J['hand' + s] = p(wr); const g = hl / .185, tr = (x, y, z) => { const [a, b, c] = handToRest(x * g, y * g, z * g); return [a * k, b, c]; }; void q;
    J['fing' + s] = tr(-.002, -.094, 0); J['tip' + s] = tr(-.008, -.134, .001); J['thumb' + s] = tr(-.008, -.030, -.026); J['thigh' + s] = p(hp); J['shin' + s] = p(kn); J['foot' + s] = p(an); J['toe' + s] = p(to); }
  function handToRest(x, y, z) { const c = cos(ARM_ANGLE), n = sin(ARM_ANGLE); return [wr[0] + x * c - y * n, wr[1] + x * n + y * c, wr[2] + z]; }
  const armR = [(f ? .0232 : .0262) + mu * .005 + fa * .004, (f ? .0195 : .0222) + mu * .002 + fa * .002, (f ? .0215 : .0245) + mu * .004 + fa * .002, f ? .0142 : .0163].map(v => v * H * limb);
  const legR = [(f ? .0520 : .0505) + mu * .004 + fa * .009, (f ? .0455 : .0445) + mu * .005 + fa * .006, (f ? .0325 : .0335) + fa * .003, (f ? .0310 : .0320) + mu * .003 + fa * .002, f ? .0205 : .0212].map(v => v * H * thigh);
  const sl = (Y && Y[1] ? 1 : T[1]), slT = (Y && Y[1] ? T[0] * .35 + Y[0] * .50 : T[0] * .75), slL = (Y && Y[1] ? Y[2] : T[2]) * .42, sleeveEnd = sl >= 1 ? ul + fl - .004 : ul * .62, coat = P.layer === 'coat';
  const tightLeg = P.top === 'rashguard' ? .8 : 1, pt = .006, pl = (f ? .007 : .011) * tightLeg;
  // One arm of the field, on the right side.
  function arm(x, y, z) {
    const px = x - sh[0], py = y - sh[1], pz = z - sh[2], s = px * ad[0] + py * ad[1], qx = px - ad[0] * s, qy = py - ad[1] * s, sc = cl(s, 0, ul + fl), e = s - sc, u = qx * -ad[1] + qy * ad[0]; let r;
    if (sc < ul) { const t = sc / ul; r = lerp(armR[0], armR[1], t * t * .5 + t * .5) + sin(t * PI) * .003 * (1 + mu); } else { const t = (sc - ul) / fl; r = t < .28 ? lerp(armR[1], armR[2], ss(0, .28, t)) : lerp(armR[2], armR[3], ss(.2, 1, t)); }
    let flat = 1 - .22 * ss(ul + fl * .45, ul + fl, sc);
    if (s < sleeveEnd) { const c = sl >= 1 ? ss(sleeveEnd - .05, sleeveEnd, s) : 0; r += slT + slL * ss(-.02, .16, s) * (1 - .75 * c) * (.6 + .4 * ss(ul + fl, ul, s)); flat = lerp(flat, 1, .7); }
    return sqrt(u * u / (flat * flat) + pz * pz + e * e) - r;
  }
  function leg(x, y, z) {
    let d, r, cx, cz; const k = kn[1], a = an[1];
    if (y > k) { const t = cl((hp[1] - y) / (hp[1] - k)); r = t < .5 ? lerp(legR[0], legR[1], t * 2) : lerp(legR[1], legR[2], ss(.5, 1, t)); cx = lerp(hp[0], kn[0], t); cz = lerp(hp[2] + .004, kn[2], t); }
    else { const t = cl((k - y) / (k - a)); r = t < .3 ? lerp(legR[2], legR[3], ss(0, .3, t)) : lerp(legR[3], legR[4], ss(.25, .95, t)); cx = lerp(kn[0], an[0], t); cz = lerp(kn[2], an[2], t) + .014 * exp(-(((t - .28) / .2) ** 2)); }
    const lo = ss(hp[1] + .02, k, y); r += pt + pl * lerp(.4, 1, lo) * (y < k ? 1.15 + .5 * ss(a + .16, a + .05, y) : 1);
    x -= cx; z -= cz; const e = y < a ? a - y : y > hp[1] ? (y - hp[1]) * .9 : 0; d = sqrt(x * x * 1.06 + z * z * .96 + e * e) - r; return d;
  }
  const open = Y && !P.closed ? { vest: .045, cardigan: .055, jacket: .05, shell: .035, coat: .07 }[P.layer] || .04 : 0;
  const G = { v: 0 };
  function torso(x, y, z, naked) {
    const i = cl((y - y0) / dy, 0, N - .001), j = i | 0, t = i - j, a = j * 6, g = k => tab[a + k] + (tab[a + 6 + k] - tab[a + k]) * t;
    let w = g(0), d = z < 0 ? g(1) : g(2);
    if (y > hem && !naked) { const c = ss(.848 * H, .80 * H, y); let th = tk * c; if (open && z < 0) { const hw = open * (.55 + .9 * ss(.60 * H, .84 * H, y)) + .01; th -= Y[0] * ss(hw + .008, hw - .008, x) * ss(.86 * H, .80 * H, y); } w = max(w, g(3)) + th; d = (z < 0 ? g(4) : g(5)) + th; }
    else if (!naked) { w += pt + .003; d += pt + .003; }
    const zc = .004, dx = x / w, dz = (z - zc) / d, n = 2.35, q = (dx < 1e-5 && abs(dz) < 1e-5) ? 0 : (abs(dx) ** n + abs(dz) ** n) ** (1 / n), l = sqrt(dx * dx + dz * dz) + 1e-6, len = sqrt(x * x + (z - zc) ** 2); return q < .2 ? (q - 1) * min(w, d) : len * (1 - 1 / q) * lerp(1, .9, cl(abs(dx) / l));
  }
  const yTop = .853 * H, yBot = .490 * H;
  const chestSoft = f ? (Y ? .002 : .010) + fa * .010 : 0;
  let cut = false;
  function body(x, y, z) {
    x = abs(x); let t = torso(x, y, z), lo = coat ? hem : yBot; t = smax(t, y - (cut ? .838 * H : yTop), .01); if (y < lo + .05) t = smax(t, lo - y, .012);
    if (chestSoft && y > .66 * H) t = smin(t, ell(x, y, z, .046 * H, .722 * H, -.036 * H - tk * .6, .040 * H, .034 * H, .022 * H + chestSoft + tk * .4), .065);
    if (y < hp[1] + .14) { let l = leg(x, y, z); const part = .012 - x - 1.2 * max(0, y - .420 * H); /* thighs that touch would be meshed as one web; the cut ends in an arch well below any hem */ if (coat && y > hem) t = min(t, smax(l, part, .006)); else t = smax(smin(t, l, .035), part, .006); }
    if (y > .76 * H) t = smin(t, cap(x, y, z, .020 * H, .858 * H, .020 * H, .088 * H, (f ? .8145 : .8175) * H, .008 * H, (f ? .0135 : .0165) * H + mu * .004 + tk * .6, .0125 * H + tk * .6), .045);
    let a = arm(x, y, z); if (cut) { const s = (x - sh[0]) * ad[0] + (y - sh[1]) * ad[1]; a = smax(a, s - .060, .025); } return smin(t, a, lerp(.012, .050, ss(sh[1] - .13, sh[1] - .02, y)));
  }
  // The player's own body: no arms past the shoulder, because their hands have arms already.
  // Its chest and belly are a little flatter, since the eyes sit further forward over them than a mirror would show.
  const slim = (y, z) => z < 0 ? z * (1 - .30 * ss(.48 * H, .60 * H, y)) : z;
  const trunk = (x, y, z) => { cut = true; const d = body(x, y, z); cut = false; return d; };
  const armS = (x, y) => (abs(x) - sh[0]) * ad[0] + (y - sh[1]) * ad[1];
  const sd = (hash(P.id) % 97) * 1.7, stiff = P.top === 'rashguard' && !Y ? 1 : coat || P.layer === 'jacket' ? 1.15 : 1;
  // Cloth folds: compression rings at elbows, knees and cuffs, drape across the torso.
  function fold(x, y, z, aw) {
    let v = 0; const s = armS(x, y), sg = x < 0 ? 7 : 0;
    if (aw > .4 && s > 0) { if (s < sleeveEnd) { const q = ad[0] * y + abs(x) * -ad[1], b = noise(s * 46 + q * 22, z * 14 + sg, q * 14 + sd), e = exp(-(((s - ul) / .085) ** 2)), c = ss(sleeveEnd - .11, sleeveEnd - .02, s) * (sl >= 1 ? 1 : 0); v = (1 - abs(b) * 2) * .0042 * (.35 + e + c * .9) + noise(s * 14 + sg, z * 11, q * 11 + sd) * .0035; if (sl >= 1) v *= 1 - ss(sleeveEnd - .03, sleeveEnd - .012, s); } }
    else if (y > hem && y < .845 * H) { const wa = exp(-(((y - .585 * H) / (.06 * H)) ** 2)); v = (1 - abs(noise(x * 7, y * 30 + abs(x) * 12, z * 7 + sd)) * 2) * .0036 * wa + noise(x * 12 + y * 7 + sd, y * 8 - abs(x) * 12, z * 12) * .0048 * ss(.80 * H, .70 * H, y) + noise(x * 24, y * 5, z * 24 + sd) * .0028 * ss(.66 * H, .52 * H, y); }
    else if (y <= hem) { const k = exp(-(((y - kn[1]) / .075) ** 2)), a = ss(.15 * H, .06 * H, y), c = exp(-(((y - .475 * H) / .05) ** 2)); v = (1 - abs(noise(x * 9 + sg, y * 34 + z * 14, z * 9 + sd)) * 2) * .0040 * (k + a * 1.35 + c * .8) + noise(x * 11 + sg, y * 7, z * 11 + sd) * .0050 * tightLeg; }
    return v * stiff;
  }
  // --- Head, in its own units: origin between the eyes and ears, y up, f forward, a skull 23 cm tall.
  const K = P.K, jw = K.j * .0076 + (f ? -.0062 : -.0016) + fa * .0012, ck = K.cb * .85 + (f ? .15 : 0), nw = K.nw * 1.1 - (f ? .22 : 0), br = (f ? -.05 : .70) + K.br * .85, ex = P.eyeX, ey = 0, ez = .0668, my = -.0712 - K.l * .0062, cy = (f ? -.0980 : -.1010) - K.l * .0115, full = cl(max(0, fa - .22) * .7 + max(0, K.cf) * .24, 0, .8), thin = cl(max(0, -K.cf) * .8 + (1 - fa) * .20 + old * .30 - full, 0, 1.2), wd = K.w * .0088 - (f ? .0046 : .0024), cw = K.c * .0080 - (f ? .0004 : 0), nr = (f ? .0425 : .0540) + mu * .004 + fa * .008, lf = P.lips + (f ? .14 : 0), sag = old * (.6 + fa * .6);
  const F = { ex, ey, ez, my, eo: P.eyeOpen, tilt: P.tilt, lips: lf, mw: (f ? .0248 : .0258) + K.mw * .0054, cy, hs }, mw = F.mw;
  const tipY = -.0398 - K.nl * .0082 + K.nt * .0036, tipF = (f ? .1026 : .1046) + K.np * .0085, root = .0822 + K.np * .0014 + K.nh * .0008 + br * .0012, by0 = tipY * .5 + .008, bm = (root - .0055 + tipF - .0095) * .5 + K.nh * .0060 + .0010, bk = .0054 + nw * .0020, wing = .0112 + nw * .0064, gx = .0500 + jw, gy = -.0665 - K.js * .0072 - K.l * .0025;
  // Two halves of a face are never the same: the jaw drifts, one eye sits lower, the nose leans.
  const as = P.asym * 1.3, hy1 = P.crook * 3.2;
  function head(x, y, z) {
    y += x * hy1 * ss(-.05, .0, y) * ss(.05, .02, y); y += x * as * .35 * ss(-.045, -.08, y); x += (y + .02) * as * .32; const nx = x + P.crook * ss(.01, -.03, y); x = abs(x); const q = -z; x -= wd * ss(.022, .058, x) * ss(.050, 0, y) * ss(-.17, -.10, y);
    // Skull: vault, forehead with its two bosses, and the hollow of the temple
    let d = ell(x, y, q, 0, .036, -.013, .0735, .0800, .0950); d = smin(d, ell(x, y, q, 0, .030, .016, .0615, .0660, .0655), .026);
    if (y > -.02) d = smin(d, ell(x, y, q, .0235, .0520, .0545, .0220, .0200, .0225 + (f ? .0012 : 0)), .022);
    // Face: upper jaw, cheekbone running back to the ear, lower jaw with a real corner
    d = smin(d, ell(x, y, q, 0, -.036, .0230, .0510 + full * .006, .0600 + K.l * .003, .0535), .022);
    d = smin(d, cap(x, y, q, .0500, -.0205 + ck * .003, .0405 + ck * .002, .0640, -.0130, .0020, .0084 + ck * .0014, .0070), .026);
    d = smin(d, ell(x, y, q, .0405 + ck * .0030, -.0215 + ck * .003, .0545 + ck * .0040, .0180, .0128, .0172 + ck * .0010), .026 - ck * .006);
    if (y < .01) { d = smin(d, cap(x, y, q, .0560 + jw * .4, -.0240, -.0060, gx, gy, .0040 - K.js * .003, .0120, .0135 + K.js * .0012), .028); d = smin(d, cap(x, y, q, gx, gy, .0040 - K.js * .003, .0140 + cw * .8 + jw * .4, cy + .0016, .0600, .0148 + K.js * .0014, .0142), .030);
      d = smin(d, ell(x, y, q, 0, -.0600, .0560, .0315, .0290, .0285), .024);
      d = smin(d, ell(x, y, q, .0490 + jw * .5 + full * .004, -.0440, .0210, .0140, .0300, .0250), .030); d = smin(d, ell(x, y, q, .0465 + full * .003, -.0335, .0370, .0140, .0165, .0180), .026);
      if (thin > 0) d = smax(d, -ell(x, y, q, .0760, -.0500, .0480, .0140 + thin * .0046, .0240, .0230), .040);
      d = smin(d, ell(x, y, q, .0335, -.0490, .0480, .0205 + full * .012, .0275 + full * .006, .0225 + full * .009), .028);
      if (sag > .05) d = smin(d, ell(x, y, q, .0380 + jw * .5, -.0850, .0380, .0085 + sag * .006, .0110 + sag * .004, .0150), .014);
      d = smin(d, ell(x, y, q, (f ? .0052 : .0074) + cw * .8, cy + (f ? .0050 : .0034), (f ? .0690 : .0702) + K.cp * .0046 - (f ? .0018 : 0), .0110 + cw * .4, f ? .0100 : .0112, .0118), .024); d = smin(d, ell(x, y, q, 0, cy + (f ? .0066 : .0052), (f ? .0700 : .0712) + K.cp * .0046 - (f ? .0018 : 0), .0125, f ? .0098 : .0112, .0112), .024); }
    if (y > -.04 && y < .05) d = smin(d, ell(x, y, q, .0440, -.0010, .0440, .0150, .0190, .0170), .026);
    d = smax(d, -ell(x, y, q, .0765, .0215, .0470, .0105 + (1 - fa) * .0030, .0220, .0230), .018);
    // Eye: rim of bone above and outside it, the socket, then the lids lying on the ball
    if (y > -.035 && y < .05) {
      d = smin(d, cap(x, y, q, .0100, .0170, .0788 + br * .0014, .0350, .0200 + K.ba * .0008, .0690 + br * .0010, .0052 + br * .0020, .0050 + br * .0014), .011); d = smin(d, cap(x, y, q, .0350, .0200 + K.ba * .0008, .0690 + br * .0010, .0500, .0070, .0520, .0050 + br * .0014, .0056), .018);
      d = smax(d, -ell(x, y, q, ex + .0005, ey - .0005, .0945, .0178, .0112 + br * .0008, .0185), .010); d = smax(d, -ell(x, y, q, .0172, .0010, .0890, .0050, .0088, .0120), .011);
      d = smin(d, hypot(x - ex, (y - ey) * 1.02, q - ez) - .0135, .0032);
      const lt = (x - ex) * P.tilt, hd = .0016 + max(0, K.hd) * .0016; d = smin(d, cap(x, y, q, ex - .0125, .0040, .0743, ex - .0005, .0078 + lt * .2, .0781, hd, hd + .0005), .0045); d = smin(d, cap(x, y, q, ex - .0005, .0078, .0781, ex + .0150, .0022 + P.tilt * .012, .0690, hd + .0005, hd), .0045);
      d = smin(d, cap(x, y, q, ex - .0110, -.0056, .0738, ex + .0120, -.0050, .0700, .0014, .0013), .0045); if (old > .2) { d = smin(d, ell(x, y, q, ex - .0005, -.0140, .0730, .0115, .0036 + old * .0010, .0036 + old * .0010), .0085);  }
    }
    // Nose: bridge, sloping sides, ball, wings with a groove round them, and the strip between the nostrils
    if (y > -.070 && y < .035 && x < .045) { const a = abs(nx);
      d = smin(d, min(cap(a, y, q, 0, .0075, root - .0055, 0, by0, bm - bk, bk, bk + .0010), cap(a, y, q, 0, by0, bm - bk, 0, tipY + .0085, tipF - .0100, bk + .0010, .0070 + nw * .002)), .0085);
      d = smin(d, cap(a, y, q, .0040, .0010, .0730, .0085 + nw * .004, tipY + .0060, .0835, .0062, .0070 + nw * .0016), .0085);
      d = smin(d, cap(a, y, q, 0, tipY + .003, .068, 0, tipY, tipF - .0110, .0090 + nw * .003, .0078 + nw * .002), .006); d = smin(d, cap(a, y, q, 0, tipY * .5, .064, 0, tipY * .72, (bm + tipF - .010) * .5 - .005, .0095 + nw * .002, .0066 + nw * .002), .007);
      d = smin(d, ell(a, y, q, .0022 + max(0, nw) * .002, tipY, tipF - .0075, (f ? .0066 : .0074) + nw * .0030, .0070, .0080), .0080);
      d = smin(d, ell(a, y, q, wing, tipY - .0036 - K.nt * .0020, .0880, .0052 + nw * .0022, .0064, .0100), .0062); d = smax(d, -cap(a, y, q, wing + .0014, tipY + .0056, .0932, wing + .0070 + nw * .002, tipY - .0030, .0880, .0009, .0007), .0048);
      d = smin(d, ell(a, y, q, 0, tipY - .0068 - K.nt * .0015, .0900, .0034, .0042, .0092), .0060); d = smax(d, -ell(a, y, q, .0070 + nw * .003, tipY - .0128, .0950, .0030 + nw * .001, .0036, .0050), .0026); }
    // Mouth: the groove above it, a bowed upper lip in three parts, a fuller lower one in two, corners that sink in
    if (y > -.112 && y < -.032) { const y0 = y; y -= .0003 * min(1.6, (x / mw) ** 2); // corners level with the middle: neither scowl nor smirk
      d = smax(d, -cap(x, y, q, 0, my + .0135, .0925, 0, my + .0080, .0935, .0012, .0020), .0060); d = smin(d, cap(x, y, q, .0046, my + .0145, .0850, .0056, my + .0078, .0878, .0010, .0012), .0080);
      const u = .0030 + lf * .0026, w = .0036 + lf * .0032, p1 = lf * .0026; d = smin(d, ell(x, y, q, .0070, my + .0036, .0755, .0168 + K.mw * .0024, u, .0118 + p1), .0062); d = smin(d, ell(x, y, q, 0, my + .0026, .0815, .0056, u * .82, .0088 + p1), .0050);
      d = smin(d, ell(x, y, q, .0050, my - .0052 - lf * .0014, .0750, .0156 + K.mw * .0024, w, .0122 + p1), .0062); d = smax(d, -ell(x, y, q, 0, my, .0925, mw * .97, .00060, .0080), .0034);
      d = smax(d, -ell(x, y, q, mw + .0022, my - .0004, .0800, .0028, .0026, .0050), .0070); d = smax(d, -ell(x, y, q, 0, my - .0168 - lf * .001, .0935, .0165, .0044, .0062), .0070);
      const fold = .0004 + old * .0012 + full * .0005; d = smax(d, -cap(x, y, q, wing + .0072, tipY - .0015, .0925, mw + .0082, my + .0010, .0810, fold, fold * .9), .0075 + old * .003); if (old > .25) d = smax(d, -cap(x, y, q, mw + .0052, my - .0050, .0830, mw + .0045, my - .0230, .0725, .0005, .0004 + old * .0006), .0075); y = y0; }
    // Neck: column, the two muscles from behind the ear to the breastbone, the voice box, and loose skin with age
    let n = cap(x * (f ? 1.04 : .97), y, q, 0, -.050, -.026, 0, -.24, -.050, nr * .96, nr * 1.10); n = smin(n, cap(x, y, q, .0450, -.0520, -.0190, .0130, -.1840, .0040, .0083, .0078), .018);
    n = f ? smin(n, ell(x, y, q, 0, -.130, .0120, .0110, .0180, .0110), .018) : smin(n, ell(x, y, q, 0, -.1310, .0230, .0068, .0110, .0088), .010); if (old + full > .4) n = smin(n, ell(x, y, q, 0, -.1110, .0340, .0230, .0110 + full * .010 + old * .004, .0280), .022); if (old > .4) n = smin(n, cap(x, y, q, .0075, -.112, .034, .0095, -.165, .010, .0022, .0018), .008);
    return smin(d, n, .024);
  }
  // Hand, right side: wrist at 0, fingers down -y, palm to -x, thumb to -z. Metres for an 18.5 cm hand.
  const hg = hl / .185, hw = f ? .9 : 1.03;
  const FG = [[-.0305, -.0880, .072, .0086, -.10], [-.0100, -.0935, .080, .0089, -.03], [.0105, -.0900, .074, .0084, .04], [.0300, -.0815, .058, .0074, .12]];
  const fing = i => { const g = FG[i], a = [.001, g[1] + .012, g[0]], b = [-.002, g[1], g[0]], L = g[2], c = [-.006, b[1] - L * .45, b[2] + L * .45 * g[4]], e = [-.017, c[1] - L * .30, c[2] + L * .30 * g[4]], h = [-.029, e[1] - L * .20, e[2] + L * .2 * g[4]]; return [a, b, c, e, h]; };
  const FP = [0, 1, 2, 3].map(fing); FP.push([[-.004, -.022, -.022], [-.010, -.038, -.036], [-.017, -.062, -.050], [-.021, -.084, -.057], [-.024, -.096, -.0590]]);
  const FR = [0, 1, 2, 3].map(i => { const r = FG[i][3] * hw; return [r * 1.05, r * 1.06, r * .98, r * .90, r * .74]; }); FR.push([.0165 * hw, .0145 * hw, .0112 * hw, .0110 * hw, .0085 * hw]);
  const finger = (x, y, z, i) => { const p = FP[i], r = FR[i]; let d = 9; for (let k = 0; k < 4; k++) { const a = p[k], b = p[k + 1]; d = min(d, cap(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], r[k], r[k + 1])); } return d; };
  function palm(x, y, z) {
    let d = ell(x, y, z, 0, -.055, .002, .0145 * hw, .058, .0405 * hw); d = smin(d, cap(x, y, z, .002, -.030, 0, .001, -.086, -.028 * hw, .0125, .0105), .02); d = smin(d, cap(x, y, z, .002, -.030, .006, .001, -.080, .029 * hw, .0125, .0095), .02);
    d = smin(d, cap(x, y * 1, z * .82, 0, .02, 0, 0, -.022, 0, .0205 * hw, .0185 * hw), .02); d = smin(d, ell(x, y, z, -.010, -.040, -.022, .012, .026, .014), .012); return smin(d, ell(x, y, z, -.009, -.050, .022, .010, .026, .011), .01); }
  const hand = (x, y, z) => { let d = palm(x, y, z); for (let i = 0; i < 5; i++) d = smin(d, finger(x, y, z, i), i === 4 ? .012 : .006); return d; };
  // Boot, right side, in rest space
  const fg = H / 1.75 * (f ? .94 : 1);
  function boot(x, y, z) {
    x = (x - an[0]) / fg; y /= fg; z = (z - an[2]) / fg; const cx = .010 * ss(.0, -.18, z) - .012 * ss(-.12, -.21, z);
    let d = ell(x - cx, y, z, 0, .030, -.128, .0480, .037, .082); d = smin(d, ell(x, y, z, 0, .040, .004, .036, .050, .060), .04); d = smin(d, cap(x, y, z, 0, .055, -.030, .001, .075, -.085, .036, .026), .04);
    d = smin(d, cap(x, y, z, 0, .07, .002, 0, .150, .006, .046, .049), .03);
    const w = z < -.05 ? lerp(.037, .050, ss(-.04, -.13, z)) * sqrt(max(0, 1 - ss(-.155, -.222, z) * .8)) : .037 + .001 * z, sole = max(max(abs(x - cx) - w, max(-.216 - z, z - .068)), abs(y - .012) - .012); return smin(d, max(sole, y - .024), .008) * fg;
  }
  const S = { P, H, J, F, O, hs, sh, el, wr, ad, ul, fl, hl, hg, hp, kn, an, to, hem, sleeveEnd, sl, open, layerSleeve: !!(Y && Y[1]), body, trunk, slim, arm, leg, torso, head, hand, palm, finger, FP, FR, boot, fold, handToRest, armS, armR, legR, nr, fg, tk,
    // Distance in rest space for the whole person; used to put wounds on the surface.
    full(x, y, z) { const h = head(x / hs, (y - O[1]) / hs, (z - O[2]) / hs) * hs; return min(h, body(x, y, z), boot(abs(x), y, z)); } };
  if (folk()) { const h = fit(S); F.my = h.my; F.mw = h.mw; F.ex = h.ex; } else if (photo()) { const h = photoHead(S); F.my = h.my; F.mw = h.mw; F.ex = h.ex; } return S;
}

// --- Meshing
const mkOut = () => ({ p: [], n: [], i: [], si: [], sw: [], r: [] });
function vert(o, x, y, z, nx, ny, nz, bw, r0, r1, ao, comp) {
  o.p.push(x, y, z); o.n.push(nx, ny, nz); let a = bw.filter(b => b[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = 0; for (const b of a) s += b[1]; let left = 255;
  for (let k = 0; k < 4; k++) { const b = a[k]; o.si.push(b ? b[0] : 0); const w = b ? (k === a.length - 1 ? left : Math.round(b[1] / s * 255)) : 0; left -= w; o.sw.push(w); }
  o.r.push(Math.round(cl(r0) * 255), Math.round(cl(r1) * 255), Math.round(cl(ao) * 255), Math.round(comp * 32)); return o.p.length / 3 - 1;
}
const TET = [[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], nrm = [0, 0, 0];
function grad(d, x, y, z, e) { let a = 0, b = 0, c = 0; for (const t of TET) { const v = d(x + t[0] * e, y + t[1] * e, z + t[2] * e); a += t[0] * v; b += t[1] * v; c += t[2] * v; } const l = hypot(a, b, c) || 1; nrm[0] = a / l; nrm[1] = b / l; nrm[2] = c / l; return l / (4 * e); }
grad.out = nrm;
const occ = (d, x, y, z, n, s) => { let o = 0; for (let k = 1; k <= 3; k++) { const h = s * k; o += max(0, h - d(x + n[0] * h, y + n[1] * h, z + n[2] * h)) / h * (1.25 - k * .25); } return cl(1 - o * .52); };
// Surface nets: smooth, even quads and few of them.
function nets(d, lo, hi, h, emit, o, flip) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, f = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), Q = 4, far = h * Q * .95;
  for (let k = 0; k < nz; k += Q) for (let j = 0; j < ny; j += Q) for (let i = 0; i < nx; i += Q) { const c = d(lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h), skip = abs(c) > far * 1.35;
    for (let c2 = k; c2 < min(nz, k + Q); c2++) for (let b = j; b < min(ny, j + Q); b++) for (let a = i; a < min(nx, i + Q); a++) f[at(a, b, c2)] = skip ? c : d(lo[0] + a * h, lo[1] + b * h, lo[2] + c2 * h); }
  const id = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) if (f[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) m |= 1 << c; if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) { if (c & b) continue; const e = c | b; if ((m >> c & 1) === (m >> e & 1)) continue; const u = f[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))], v = f[at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))], t = u / (u - v); x += (c & 1) + (b === 1 ? t : 0); y += (c >> 1 & 1) + (b === 2 ? t : 0); z += (c >> 2) + (b === 4 ? t : 0); n++; }
    x = lo[0] + (i + x / n) * h; y = lo[1] + (j + y / n) * h; z = lo[2] + (k + z / n) * h;
    for (let s = 0; s < 2; s++) { const v = d(x, y, z), g = max(.6, grad(d, x, y, z, .003)), t = cl(v / g, -h * .5, h * .5); x -= nrm[0] * t; y -= nrm[1] * t; z -= nrm[2] * t; }
    id[at(i, j, k)] = emit(x, y, z);
  }
  const quad = (a, b, c, e, s) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (s !== !!flip) o.i.push(a, b, c, a, c, e); else o.i.push(a, c, b, a, e, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = f[at(i, j, k)] < 0;
    if (v !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], v);
    if (v !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], v);
    if (v !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], v); }
}

const LODS = [{ body: .0255, rows: 64, cols: 60, ring: 7, fseg: 6, boot: .0185, mitt: 0 }, { body: .040, rows: 27, cols: 28, ring: 5, fseg: 3, boot: .022, mitt: 0 }, { body: .053, rows: 11, cols: 12, ring: 5, fseg: 0, boot: .037, mitt: 1 }];
// Head rows: where along the profile, height of the ray origin, its tilt, and its forward shift.
const HR = [[0, .02, 1.5708, 0], [.10, .02, .95, 0], [.18, .015, .52, 0], [.25, .012, .22, 0], [.32, .008, .09, 0], [.42, .002, -.06, 0], [.52, -.016, -.16, 0], [.60, -.030, -.23, 0], [.68, -.045, -.29, 0], [.76, -.060, -.38, -.002], [.82, -.076, -.46, -.010], [.88, -.100, -.50, -.022], [.94, -.135, -.28, -.030], [1, -.183, 0, -.034]];
const hr = (t, k) => { let i = 0; while (i < HR.length - 2 && HR[i + 1][0] < t) i++; const a = HR[i], b = HR[i + 1]; return lerp(a[k], b[k], (t - a[0]) / (b[0] - a[0])); };
const WP = [[0, 0], [.14, .25], [.23, .34], [.34, .43], [.38, .50], [.77, .77], [.85, .86], [1, 1]], warp = t => { let i = 0; while (i < 6 && WP[i + 1][0] < t) i++; return lerp(WP[i][1], WP[i + 1][1], (t - WP[i][0]) / (WP[i + 1][0] - WP[i][0])); };
export function headRay(S, t, ang, fn = S.head, start = .15) { const oy = hr(t, 1), e = hr(t, 2), of = hr(t, 3), ce = cos(e), dx = sin(ang) * ce, dy = sin(e), dz = -cos(ang) * ce; const f = r => fn(dx * r, oy + dy * r, -of + dz * r); let r = start, d = 0; for (let i = 0; i < 28; i++) { d = f(r); r -= d * .85; if (abs(d) < 5e-5) break; }
  if (abs(d) > 2e-4) { let a = start * .85, b = a; while (b > .02 && f(b) > 0) { a = b; b -= .0015; } for (let i = 0; i < 8; i++) { r = (a + b) / 2; f(r) > 0 ? a = r : b = r; } } return [dx * r, oy + dy * r, -of + dz * r, dx, dy, dz]; }

const weigher = S => { const { H, sh, ul, fl, hp, kn, an, ad } = S; return (x, y, z) => {
    const s = S.armS(x, y), R = x > 0, a = abs(x), r = [], px = a - sh[0] - ad[0] * s, py = y - sh[1] - ad[1] * s, rr = hypot(px, py, z - sh[2]), wd = lerp(.045, .012, ss(.03, .15, s)), aw = ss(-.05, .07, s) * ss(2.1, 1.4, rr / lerp(S.armR[0] + .02, S.armR[1] + .02, cl(s / ul))) * ss(-wd, wd, S.torso(a, y, z) - S.arm(a, y, z));
    const lw = ss(hp[1] + .045, hp[1] - .075, y); let tw = 1 - max(aw, lw);
    if (aw > 0) { const k = ss(ul - .045, ul + .045, s), h = ss(ul + fl - .02, ul + fl + .015, s); r.push([B[R ? 'uarmR' : 'uarmL'], aw * (1 - k)], [B[R ? 'farmR' : 'farmL'], aw * k * (1 - h)], [B[R ? 'handR' : 'handL'], aw * k * h]); }
    if (lw > 0) { const k = ss(kn[1] + .05, kn[1] - .05, y), side = y > hp[1] - .1 ? ss(-.022, .022, x) : R ? 1 : 0, q = lw * (1 - aw), t = q * (1 - k); r.push([B.thighR, t * side], [B.thighL, t * (1 - side)]); const e = ss(an[1] + .05, an[1] - .01, y); r.push([B[R ? 'shinR' : 'shinL'], q * k * (1 - e)], [B[R ? 'footR' : 'footL'], q * k * e]); }
    if (tw > 0) { const h = ss(.625 * H, .555 * H, y), c = ss(.655 * H, .735 * H, y), n = ss(.825 * H, .855 * H, y), v = ss(.05 * H, .10 * H, a) * ss(.75 * H, .81 * H, y) * .7; r.push([B.hips, tw * h], [B.spine, tw * (1 - h) * (1 - c)], [B.chest, tw * c * (1 - n) * (1 - v)], [B[R ? 'clavR' : 'clavL'], tw * c * (1 - n) * v], [B.neck, tw * n]); }
    return [r, aw, lw]; }; };
function boots(o, S, cell) { const { an } = S; for (const k of [1, -1]) {
    const BW = (x, y, z) => { const s = k > 0 ? 'R' : 'L', a = ss(an[1] + .055, an[1] + .11, y), t = ss(S.to[2] + .03, S.to[2] - .02, z); return [[B['shin' + s], a], [B['foot' + s], (1 - a) * (1 - t)], [B['toe' + s], (1 - a) * t]]; }, g = S.fg;
    const bd = (x, y, z) => S.boot(x * k, y, z); nets(bd, [k * an[0] - .080 * g - cell, -.02 - cell, an[2] - .235 * g - cell], [k * an[0] + .080 * g + cell, .205 * g + cell, an[2] + .085 * g + cell], cell, (x, y, z) => { grad(bd, x, y, z, .004); const n = [...nrm]; return vert(o, x, max(0, y), z, ...n, BW(x, y, z), k > 0 ? 1 : 0, 0, occ(bd, x, y, z, n, .02) * lerp(.6, 1, ss(0, .05, y)), 3); }, o); } }
/** Torso, legs and boots only, for looking down at yourself. */
export function meshSelf(S) { const o = mkOut(), { H, sh } = S, W = weigher(S), f = S.trunk, up = { [B.uarmR]: B.clavR, [B.farmR]: B.clavR, [B.handR]: B.clavR, [B.uarmL]: B.clavL, [B.farmL]: B.clavL, [B.handL]: B.clavL }; let aw0 = 0; const folded = (x, y, z) => f(x, y, z) - S.fold(x, y, z, aw0), r = sh[0] + .12;
  nets(f, [-r, .055 * H, -.27], [r, .885 * H, .25], .0240 * H / 1.75, (x, y, z) => { const [w, aw, lw] = W(x, y, z); aw0 = aw; for (const b of w) b[0] = up[b[0]] ?? b[0]; grad(f, x, y, z, .004); const v = S.fold(x, y, z, aw); x += nrm[0] * v; y += nrm[1] * v; z += nrm[2] * v; grad(folded, x, y, z, .007); const n = [...nrm]; return vert(o, x, y, S.slim(y, z), ...n, w, aw, lw, occ(f, x, y, z, n, .035), 0); }, o);
  boots(o, S, .0165); return pack(o); }
export function meshBody(S, lod) {
  if (folk()) return folkBody(S, lod);
  const o = mkOut(), L = LODS[lod], { H, O, hs } = S, W = weigher(S);
  const folded = (x, y, z) => S.body(x, y, z) - S.fold(x, y, z, curA); let curA = 0;
  const half = Math.ceil((S.wr[0] + .09) / L.body) * L.body; // a column of samples always falls on the middle, between the legs
  // Height of the clothed body where the collar rests, all the way round
  const rims = photo() ? Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 2 * PI, c = cos(a), s = sin(a), r = S.nr * hs + .012 + .010 * Math.abs(s) + (c > 0 ? .008 * c : 0); let lo = .74 * H, hi = .90 * H; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; S.body(s * r, m, O[2] + .036 - c * r) < 0 ? lo = m : hi = m; } return lo; }) : null;
  const put = (x, y, z) => { const [w, aw, lw] = W(x, y, z); curA = aw; grad(S.body, x, y, z, .004); const v = S.fold(x, y, z, aw); x += nrm[0] * v; y += nrm[1] * v; z += nrm[2] * v; grad(folded, x, y, z, lod ? .012 : .006); const n = [...nrm]; let ao = occ(S.body, x, y, z, n, .035);
    // Inside the collar the cloth lies flat and low, so the neck comes out of it along a clean line
    const dz = z - O[2] - .036, q = hypot(x, dz); if (photo() && y > .78 * H && q < .12) { const c = -dz / max(q, .001), r = S.nr * hs + .012 + .010 * Math.abs(x) / max(q, .001) + (c > 0 ? .008 * c : 0), t = (Math.atan2(x, -dz) / (2 * PI) + 1) % 1 * 24, i = floor(t), rim = lerp(rims[i % 24], rims[(i + 1) % 24], t - i) - .009; if (q < r + .006 - (lod ? .028 : .020) * max(0, c) && y > rim) { y = rim; n[0] = n[2] = 0; n[1] = 1; ao = .45; } }
    return vert(o, x, y, z, ...n, w, aw, lw, ao, 0); };
  nets(S.body, [-half, .055 * H, -.27], [half, .885 * H, .25], L.body, put, o); if (lod > 1) arms(o, S, put);
  // Head: the real one when its file has arrived, else the sculpted one
  if (photo()) { headMesh(o, S, lod, B, vert, q => [scalp(S, ...q), beard(S, ...q)]); if (lod > 1) { const [u, v] = crown(); farHair(S, (q, n) => { const l = hypot(...n) || 1, i = vert(o, q[0] * hs, q[1] * hs + O[1], q[2] * hs + O[2], n[0] / l, n[1] / l, n[2] / l, [[B.head, 1]], 1, 0, .85, 5); o.uv.push(u, v); for (const m of o.m) m.push(0, 0, 0, 0); return i; }, (a, b, c, both) => { o.i.push(a, b, c); if (both) o.i.push(a, c, b); }); } collars(o, S, lod); for (const k of [1, -1]) handMesh(o, S, k, lod, B, vert); boots(o, S, L.boot); return pack(o); }
  const ring = lod > 1 ? 1 : 0 /* one ring more near the top, or a plain head comes to a point */, R = L.rows + ring, C = L.cols, hv = [], hd = S.head, base = o.p.length / 3;
  for (let i = 0; i <= R; i++) for (let j = 0; j < (i ? C : 1); j++) {
    const u = j / C * 2 - 1, a = PI * (.42 * u + .58 * u * u * u), t = ring ? i === 1 ? warp(1 / L.rows) * .45 : warp(max(0, i - 1) / L.rows) : warp(i / R), q = headRay(S, t, a); const sm = scalp(S, q[0], q[1], q[2]), bm = beard(S, q[0], q[1], q[2]); if (i === R) { q[0] *= .84; q[2] = (q[2] - .034) * .84 + .034; }
    grad(hd, q[0], q[1], q[2], lod ? .004 : .0013); const n = [...nrm], ao = occ(hd, q[0], q[1], q[2], n, .0075), k = ss(-.155, -.075, q[1] + max(0, q[2]) * .35);
    if (lod > 1) { q[0] *= 1.035; q[1] *= 1.02; q[2] *= 1.035; } if (lod > 1 && sm > 0) { const st = styleOf(S), c = st?.[5]?.curtain, th = thick(S, q[0], q[1], q[2], sm) + (c && q[1] < .03 ? .018 : 0); q[0] += q[3] * th; q[1] += q[4] * th; q[2] += q[5] * th; }
    hv.push(vert(o, q[0] * hs, q[1] * hs + O[1], q[2] * hs + O[2], ...n, [[B.head, k], [B.neck, (1 - k) * ss(-.215, -.15, q[1])], [B.chest, (1 - k) * (1 - ss(-.215, -.15, q[1]))]], .5 + sm * 12, bm, ao, lod > 1 && styleOf(S) ? 1.1 /* look-skin.js: nothing lies over this hair, so it is painted solid */ : 1)); }
  const hi = (i, j) => i ? base + 1 + (i - 1) * C + (j % C + C) % C : base; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { if (i) o.i.push(hi(i, j), hi(i, j + 1), hi(i + 1, j + 1), hi(i, j), hi(i + 1, j + 1), hi(i + 1, j)); else o.i.push(base, hi(1, j + 1), hi(1, j)); }
  collars(o, S, lod); ears(o, S, lod); for (const k of [1, -1]) { hands(o, S, L, k, lod); } boots(o, S, L.boot);
  return pack(o);
}
// Collars and hoods give the neckline a real edge. Profiles are [out from the neck, up] in metres.
const COL = { fold: [[-.002, -.010], [-.008, .020], [-.004, .034], [.004, .035], [.014, .020], [.024, -.006], [.018, -.012]], stand: [[-.002, -.012], [-.007, .022], [-.003, .044], [.003, .045], [.009, .022], [.012, -.014]], rib: [[-.006, -.004], [-.004, .007], [.002, .009], [.007, .004], [.008, -.007]], hood: [[-.004, -.01], [-.010, .030], [.002, .052], [.030, .050], [.052, .020], [.050, -.030], [.020, -.050]] };
function collars(o, S, lod) {
  if (lod > 1 && !photo()) return; const { P, H, O } = S, top = { shirt: 'fold', flannel: 'fold', hoodie: 'hood' }[P.top] || 'rib', lay = P.layer && ({ shell: 'stand', vest: 'stand', cardigan: 0, coat: 'fold', jacket: 'fold' })[P.layer];
  const list = [[top, 0, top === 'fold' ? .30 : top === 'hood' ? .05 : 0, P.layer ? .72 : 1, 0]]; if (lay) list.push([lay, 1, P.layer === 'coat' ? .95 : .62, lay === 'fold' ? 1.2 : 1, .016]);
  for (const [kind, id, gap, sc, ext] of list) { const pr = COL[kind], n = lod > 1 ? 10 : lod ? 14 : 28, m = pr.length, ids = [], cz = O[2] + .036, pos = [];
    for (let j = 0; j <= n; j++) { const a = lerp(gap, 2 * PI - gap, j / n), c = cos(a), s = sin(a), v = ss(1, .3, c), y = H * ((kind === 'rib' ? .836 : .832) - .0085 * c * (kind === 'rib' ? 1.5 : 1)); const r0 = S.nr * S.hs, r = r0 + (kind === 'rib' ? .010 : .008) + ext * .7 + .010 * Math.abs(s) + (c > 0 ? .008 * c : 0); let yy0 = y; { let hi = y + .06, lo = y - .09; for (let q = 0; q < 12; q++) { const mid = (lo + hi) / 2; S.body(s * r, mid, cz - c * r) < 0 ? lo = mid : hi = mid; } yy0 = lerp(lo, y, .25) + .002; }
      const big = kind === 'hood' ? lerp(.22, 1, ss(.75, -.15, c)) : kind === 'fold' ? lerp(1.15, 1, v) : 1, en = gap ? ss(0, .06, j / n) * ss(1, .94, j / n) * .25 + .75 : 1; for (const [q, u] of pr) { const rr = r + q * sc * big, yy = yy0 + u * sc * big * en; pos.push([s * rr, yy, cz - c * rr]); } }
    for (let j = 0; j <= n; j++) for (let i = 0; i < m; i++) { const q = (a, b) => pos[cl(a, 0, n) * m + cl(b, 0, m - 1)], a = q(j - 1, i), b = q(j + 1, i), c = q(j, i - 1), d = q(j, i + 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = hypot(...N) || 1; N = N.map(e => e / l);
      const p = q(j, i), t = i / (m - 1), nb = kind === 'hood' ? .15 : .3; ids.push(vert(o, ...p, ...N, [[B.chest, 1 - nb], [B.neck, nb]], id, t, t < .3 ? .45 : t > .9 ? .6 : 1, 4)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < m - 1; i++) { const a = ids[j * m + i], b = ids[j * m + i + 1], c = ids[(j + 1) * m + i + 1], d = ids[(j + 1) * m + i]; o.i.push(a, c, b, a, d, c); } }
}
/** From far away the grid is wider than an arm and leaves gaps, so arms get their own rings, from below the shoulder to the hand. */
function arms(o, S, put) {
  const { sh, el, wr, ad } = S, N = 6, at0 = [[sh, el, .30], [sh, el, .65], [sh, el, 1], [el, wr, .35], [el, wr, .70], [el, wr, 1]]; for (const k of [1, -1]) { let prev = null;
    for (const [p, q, t] of at0) { const c = [0, 1, 2].map(i => lerp(p[i], q[i], t)), ring = []; for (let j = 0; j < N; j++) { const a = j / N * PI * 2, u = cos(a), v = sin(a), at = r => [(c[0] - ad[1] * u * r) * k, c[1] + ad[0] * u * r, c[2] + v * r]; let lo = .012, hi = .068; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; S.body(...at(m)) < 0 ? lo = m : hi = m; } ring.push(put(...at(lo))); }
      if (prev) for (let j = 0; j < N; j++) { const a = prev[j], b = prev[(j + 1) % N], d = ring[(j + 1) % N], e = ring[j]; if (k > 0) o.i.push(a, b, d, a, d, e); else o.i.push(a, d, b, a, e, d); } prev = ring; } }
}
const exp0 = v => Math.exp(-v * v);
function ears(o, S, lod) {
  if (lod > 1) return; const { O, hs, P } = S, A = lod ? 10 : 26, cf = P.marks.includes('cauliflower-ear') ? 1 : 0, prof = [[0, -.0035, 1], [.30, -.0045, 1], [.46, .0005, 1], [.60, .0030, 1], [.72, .0012, 1], [.86, .0042, 1], [1, .0040, 1], [1.03, .0005, 0], [.84, -.0035, 0], [.62, -.0105, 0]], use = lod ? prof.filter((_, i) => [0, 1, 3, 6, 8, 9].includes(i)) : prof;
  for (const k of [-1, 1]) { const st = o.p.length / 3, pts = [], c = [0, 0, 0], q = headRay(S, .43, k * 1.68), cx = abs(q[0]) + .0075, cyy = -.013, cz = .012;
    for (const [r, h] of use) for (let j = 0; j < A; j++) { const t = j / A * PI * 2, up = cos(t), fw = sin(t), lobe = up < -.55 ? .62 : 1, ey = up * .0315 * r * (up < 0 ? 1.02 : 1), ez = -fw * (.0165 + .003 * up) * r * lobe - (r > .9 ? 0 : 0), front = fw > 0 ? 1 - fw * .55 * r : 1;
      let hh = h * front - (fw > .3 ? r * fw * .005 : 0); { const up0 = ss(-.45, -.05, up), back = ss(.35, -.35, fw); hh += (exp0((r - .60) / .10) * .0030 * back - exp0((r - .78) / .07) * .0022 * (.4 + .6 * back)) * up0 + exp0((r - .46) / .13) * ss(.55, .95, fw) * .0052 - exp0(r / .30) * .0030; if (up < -.45) hh = lerp(hh, .0022 * (1.1 - r), ss(-.45, -.85, up) * ss(.40, .62, r) * (r > .99 && h < .001 ? 0 : 1)); } if (cf) hh += .0035 * noise(ey * 180, ez * 180, 3) + .0015; const tl = .17, y2 = ey * cos(tl) + ez * sin(tl) * -1, z2 = ez * cos(tl) + ey * sin(tl), fl = .42; pts.push([k * (cx + hh * cos(fl) + z2 * sin(fl)), cyy + y2, cz + z2 * cos(fl) - hh * sin(fl), r, h]); }
    const n = use.length, vn = pts.map(() => [0, 0, 0]), tri = [], idx = (i, j) => i * A + j % A; for (let i = 0; i < n - 1; i++) for (let j = 0; j < A; j++) { const a = idx(i, j), b = idx(i, j + 1), c2 = idx(i + 1, j + 1), d = idx(i + 1, j); if (k > 0) tri.push(a, b, c2, a, c2, d); else tri.push(a, c2, b, a, d, c2); }
    for (let i = 0; i < tri.length; i += 3) { const [a, b, d] = [pts[tri[i]], pts[tri[i + 1]], pts[tri[i + 2]]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (let e = 0; e < 3; e++) for (let g = 0; g < 3; g++) vn[tri[i + e]][g] += m[g]; }
    pts.forEach((p, i) => { const v = vn[i], l = hypot(...v) || 1; vert(o, p[0] * hs, p[1] * hs + O[1], p[2] * hs + O[2], v[0] / l, v[1] / l, v[2] / l, [[B.head, 1]], .3, 0, p[3] < .4 ? .38 : p[3] < .55 ? .62 : p[3] === .72 ? .7 : 1, 1.4); }); for (const t of tri) o.i.push(st + t); void c; }
}
function hands(o, S, L, k, lod) {
  const s = k > 0 ? 'R' : 'L', g = S.hg, R = { hand: B['hand' + s], f1: B['fing' + s], f2: B['tip' + s], th: B['thumb' + s], fa: B['farm' + s] };
  const put = (x, y, z, w, u, thumb) => { grad(S.hand, x, y, z, .0015); const n = [...nrm], ao = occ(S.hand, x, y, z, n, .007), p = S.handToRest(x * g, y * g, z * g), c = cos(ARM_ANGLE), q = sin(ARM_ANGLE), nx = n[0] * c - n[1] * q, ny = n[0] * q + n[1] * c; void thumb; return vert(o, p[0] * k, p[1], p[2], nx * k, ny, n[2], w, u, n[0] * .5 + .5, ao, 2); };
  const tube = (pts, rad, sides, d, wf, cap0) => { let prev = null; const n = pts.length, st = o.p.length / 3;
    for (let i = 0; i < n; i++) { const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...t); t.forEach((v, q) => t[q] = v / l); const u = [0, -t[2], t[1]], ul = hypot(...u); u.forEach((v, q) => u[q] = v / ul); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], ring = [];
      for (let j = 0; j < sides; j++) { const an = (j + .5) / sides * PI * 2, dx = u[0] * cos(an) + w[0] * sin(an), dy = u[1] * cos(an) + w[1] * sin(an), dz = u[2] * cos(an) + w[2] * sin(an); let r = rad[i]; if (d) for (let q = 0; q < 8; q++) r -= d(pts[i][0] + dx * r, pts[i][1] + dy * r, pts[i][2] + dz * r) * .9; ring.push(put(pts[i][0] + dx * r, pts[i][1] + dy * r, pts[i][2] + dz * r, wf(i / (n - 1), pts[i]), wf.u ? wf.u(i / (n - 1)) : 0)); }
      if (prev) for (let j = 0; j < sides; j++) { const a = prev[j], b = prev[(j + 1) % sides], c = ring[(j + 1) % sides], e = ring[j]; if (k < 0) o.i.push(a, c, b, a, e, c); else o.i.push(a, b, c, a, c, e); } prev = ring; }
    const tip = pts[n - 1], q = pts[n - 2], l = hypot(tip[0] - q[0], tip[1] - q[1], tip[2] - q[2]), e = rad[n - 1] * .55, c = put(tip[0] + (tip[0] - q[0]) / l * e, tip[1] + (tip[1] - q[1]) / l * e, tip[2] + (tip[2] - q[2]) / l * e, wf(1, tip), wf.u ? 1 : 0); for (let j = 0; j < sides; j++) if (k < 0) o.i.push(prev[j], c, prev[(j + 1) % sides]); else o.i.push(prev[j], prev[(j + 1) % sides], c); void st; void cap0; };
  const pw = (t, p) => { const a = ss(.0, .018, p[1] + .004); return [[R.hand, 1 - a], [R.fa, a]]; }, ys = lod === 0 ? [.020, .004, -.010, -.024, -.040, -.056, -.072, -.086, -.097] : lod === 1 ? [.02, -.012, -.045, -.075, -.095] : [.02, -.03, -.09, -.135, -.165];
  if (L.mitt) { const w = (t, p) => p[1] < -.12 ? [[R.f2, 1]] : p[1] < -.08 ? [[R.f1, 1]] : pw(t, p); w.u = () => 0; tube(ys.map(y => [y < -.1 ? (y + .1) * .4 : 0, y, 0]), [.024, .027, .03, .027, .018], 5, (x, y, z) => ell(x, y, z, (min(0, y + .1)) * .4, -.075, 0, .019, .11, .044), w); return; }
  tube(ys.map(y => [0, y, .002]), ys.map(() => .02), lod ? 7 : 12, S.palm, pw);
  for (let i = 0; i < 5; i++) { const P = S.FP[i], R2 = S.FR[i], pts = [], rad = [], seg = L.fseg * 2 + 1; for (let q = 0; q <= seg; q++) { const t = q / seg * 4, a = min(3, floor(t)), u = t - a; pts.push([0, 1, 2].map(c => lerp(P[a][c], P[a + 1][c], u))); rad.push(lerp(R2[a], R2[a + 1], u) * (q === seg ? .8 : 1)); }
    const w = i === 4 ? (t) => [[R.hand, 1 - ss(.05, .3, t)], [R.th, ss(.05, .3, t)]] : (t) => { const a = ss(.12, .34, t), b = ss(.42, .60, t); return [[R.hand, 1 - a], [R.f1, a * (1 - b)], [R.f2, a * b]]; }; w.u = t => t; tube(pts, rad, L.ring, null, w); }
}
function pack(o) { const N = o.p.length / 3, more = {}; if (o.uv) { more.uv = new Uint16Array(N * 2); more.uv.set(o.uv); o.m.forEach((a, i) => { (more['m' + i] = new Int8Array(N * 4)).set(a); }); } const n = new Int8Array(o.n.length); for (let i = 0; i < n.length; i++) n[i] = Math.round(cl(o.n[i], -1, 1) * 127); return { p: new Float32Array(o.p), n, si: new Uint8Array(o.si), sw: new Uint8Array(o.sw), r: new Uint8Array(o.r), i: o.p.length / 3 > 65535 ? new Uint32Array(o.i) : new Uint16Array(o.i), ...more }; }
export { mkOut, vert, grad, pack, nets, occ, hr, smin, smax, ell, cap, ss, cl, lerp, hash };
