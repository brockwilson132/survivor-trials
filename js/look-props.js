// Surface library for gear, props, animals and people. Everything is made in code on first use, with the noise from look-bake.js.
//   surfaces()          one 512 px texture array shared by all of them: xy slope, z height, w tone (layer 0 is four plain noises)
//   environment()       one tiny baked surrounding (sky gaps, trunks, mist, ground, sun glints). The live lights colour it, so day, dusk, night and dawn each get their own look from a single read
//   SURF_PARS, ENV_PARS GLSL to read them; bumps need no UVs or tangents
//   itemHooks(m, u)     turns a MeshStandardMaterial into the gear material: 3 reads (surface, noise, surroundings)
//   convex(), shade()   worn edges and soft shade, baked into the spare bytes of the gear vertex format
//   wear(mesh, state)   { blood, age, mud, wet, nicks }, each 0..1, for one held thing. Without it blood dries by itself and rain wets everything
//   quality()           'high' or 'low' (?quality=low, or settings.quality), read once at load so nothing compiles later
import * as THREE from '../vendor/three.core.js';
import { fbm as noiseField, cells as cellField, cl, sm, rand, finish } from './look-bake.js';
const { min, max, abs, floor, sin, cos, sqrt, hypot, PI, exp, round } = Math;
export { detail } from './detail.js';
let Q; export const quality = () => { if (Q) return Q; let q; try { q = new URLSearchParams(location.search).get('quality') || JSON.parse(localStorage.getItem('survivortrials.settings') || '{}').quality; } catch {} return Q = q === 'high' ? 'high' : 'low'; };
export const LAYER = { noise: 0, skin: 1, crease: 2, jersey: 3, twill: 4, plain: 5, rib: 6, leather: 7, fold: 8, metal: 9, wood: 10, rubber: 11, bark: 12, stone: 13, rope: 14, fur: 15, scale: 16, hair: 17 };
/** Metres covered by one tile of each layer. */
export const TILE = [.30, .055, .07, .060, .060, .060, .110, .085, .42, .16, .22, .035, .30, .24, .070, .16, .070, .030];
let ST;
export function surfaces() {
  if (ST) return ST; const S = quality() === 'low' ? 256 : 512, M = S - 1, N = S * S, K = S / 512, NL = TILE.length, out = new Uint8Array(N * 4 * NL), rnd = rand(4096); let seed = 300;
  // Noise stretched to fill 0..1
  const fbm = (fx, fy, oct, gain = .5) => { const o = noiseField(S, fx, fy, oct, seed++, gain); let a = 0, v = 0; for (const e of o) a += e; a /= N; for (const e of o) v += (e - a) * (e - a); v = .21 / sqrt(v / N); for (let i = 0; i < N; i++) o[i] = cl(.5 + (o[i] - a) * v); return o; }, cells = (nx, ny, jit = 1) => cellField(S, nx, ny, jit, seed++);
  const h = new Float32Array(N), t = new Float32Array(N);
  // Writes one layer from h (height) and t (tone). k is how steep the bumps are.
  const put = (l, k, f) => { for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) f(i, x / K, y / K, x, y); k *= K; const o = l * N * 4; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const dx = (h[y * S + (x + 1 & M)] - h[y * S + (x - 1 & M)]) * k, dy = (h[(y + 1 & M) * S + x] - h[(y - 1 & M) * S + x]) * k, q = o + i * 4; out[q] = cl(.5 - dx * .5) * 255; out[q + 1] = cl(.5 - dy * .5) * 255; out[q + 2] = cl(h[i]) * 255; out[q + 3] = cl(t[i]) * 255; } };
  const A = fbm(3, 3, 6), B = fbm(9, 9, 5), C = fbm(40, 40, 4, .7), V = fbm(48, 2, 4, .6), V2 = fbm(120, 6, 3, .7), R = fbm(5, 5, 5), F = fbm(170, 170, 2), W = fbm(4, 4, 3), at = (f, x, y) => f[((y | 0) & M) * S + ((x | 0) & M)];
  for (let i = 0; i < N; i++) { const q = i * 4; out[q] = A[i] * 255; out[q + 1] = cl(C[i] * .6 + F[i] * .4) * 255; out[q + 2] = cl(R[i] * .75 + (1 - abs(W[i] * 2 - 1)) * .25) * 255; out[q + 3] = V[i] * 255; }
  { const p = cells(44, 44, .95), g = cells(80, 80, 1); put(LAYER.skin, 2.2, i => { const net = sm(0, .30, g.e[i]), pore = sm(.20, .05, p.d[i]) * (p.id[i] > .35 ? 1 : .3); h[i] = .55 + net * .22 * (.5 + B[i]) - pore * .5 + (C[i] - .5) * .18; t[i] = cl(.5 + (B[i] - .5) * .9 - pore * .25); }); }
  { const a = fbm(5, 26, 4), b = fbm(26, 7, 4); put(LAYER.crease, 2.4, i => { const x = sm(0, .16, abs(a[i] - .5)), y = sm(0, .12, abs(b[i] - .5)); h[i] = x * .55 + y * .25 + C[i] * .2; t[i] = cl(x * .6 + y * .4); }); }
  // Knit: columns of leaning loops. Woven: over and under threads.
  const knit = (nx, ny, fuzz) => (i, x, y) => { const u = x / 512 * nx, f = u - (u | 0), side = f < .5 ? 1 : -1, g = abs(f - .5) * 2, v = y / 512 * ny + g * .45 * side * side, w = v - floor(v); h[i] = cl((1 - (g - .5) ** 2 * 3.4) * (.45 + .55 * sqrt(max(0, 1 - (w * 2 - 1) ** 2))) + (F[i] - .5) * fuzz); t[i] = cl(.35 + h[i] * .5 + (C[i] - .5) * .35); };
  put(LAYER.jersey, 1.5, knit(56, 64, .25)); { const k = knit(36, 44, .3); put(LAYER.rib, 2.6, (i, x, y) => { k(i, x, y); const r = sin(x / 512 * PI * 2 * 9); h[i] = cl(h[i] * .45 + .3 + r * .28); t[i] = cl(t[i] * .6 + .22 + r * .2); }); }
  put(LAYER.twill, 1.7, (i, x, y) => { const d = sin((x + y) / 8 * PI * 2 + (F[i] - .5)) * .5 + .5, th = sin(x / 4 * PI * 2) * .5 + .5; h[i] = cl(d * .6 + th * .2 + (F[i] - .5) * .35 + .1); t[i] = cl(.25 + d * .45 + (V[i] - .5) * .5 + (C[i] - .5) * .3); });
  put(LAYER.plain, 1.7, (i, x, y) => { const u = x / 8, v = y / 8, o = ((u | 0) + (v | 0)) & 1, a = sin((u % 1) * PI), b = sin((v % 1) * PI), rip = (x % 128 < 7 || y % 128 < 7) ? .22 : 0; h[i] = cl((o ? a * (.55 + .45 * b) : b * (.55 + .45 * a)) * .7 + rip + (F[i] - .5) * .2); t[i] = cl(.4 + h[i] * .35 + (V[i] - .5) * .25 + (C[i] - .5) * .25); });
  { const p = cells(30, 30), g = cells(62, 62), c = fbm(4, 7, 4); put(LAYER.leather, 2.8, i => { const e = sm(.02, .30, p.e[i]), s = sm(0, .3, g.e[i]), cr = sm(0, .055, abs(c[i] - .5)); h[i] = cl((.25 + e * .5 + s * .2) * (.35 + .65 * cr)); t[i] = cl(.3 + e * .3 * cr + (B[i] - .5) * .8); }); }
  { const wx = fbm(3, 3, 3), wy = fbm(3, 3, 3), r1 = fbm(5, 4, 3, .42), r2 = fbm(9, 7, 3, .4); put(LAYER.fold, 13, (i, x, y, X, Y) => { const u = X + (wx[i] - .5) * 90 * K, v = Y + (wy[i] - .5) * 90 * K, a = 1 - abs(at(r1, u, v) * 2 - 1), b = 1 - abs(at(r2, v, u) * 2 - 1); h[i] = cl(a * a * .62 + b * b * .26); t[i] = cl(B[i] * .5 + A[i] * .5); });
    const o = LAYER.fold * N * 4, tmp = new Uint8Array(N * 4), E = [0, 0, 1, 0, -1, 0, 0, 1, 0, -1, 2, 0, -2, 0, 0, 2, 0, -2]; for (let n = 0; n < 3; n++) { tmp.set(out.subarray(o, o + N * 4)); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 2; c++) { let s = 0; for (let k = 0; k < 18; k += 2) s += tmp[((y + E[k + 1] & M) * S + (x + E[k] & M)) * 4 + c]; out[o + (y * S + x) * 4 + c] = s / 9; } } }
  { // metal: brushed grain, long scratches, smudges with a few finger marks in the tone
    const s = new Float32Array(N), p = new Float32Array(N); for (let k = 0; k < 150; k++) { let x = rnd() * S, y = rnd() * S; const a = rnd() < .8 ? PI / 2 + (rnd() - .5) * .35 : rnd() * PI, l = (20 + rnd() ** 3 * 300) * K, w = .25 + rnd() ** 3 * .75, bend = (rnd() - .5) * .004; let q = a; for (let i = 0; i < l; i++) { const j = ((y | 0) & M) * S + ((x | 0) & M); s[j] = max(s[j], w * sin(i / l * PI)); x += cos(q); y += sin(q); q += bend; } }
    for (let k = 0; k < 5; k++) { const cx = rnd() * S, cy = rnd() * S, a = rnd() * 3, rx = 22 * K, ry = 32 * K; for (let y = -ry * 1.1 | 0; y < ry * 1.1; y++) for (let x = -ry * 1.1 | 0; x < ry * 1.1; x++) { const u = (x * cos(a) + y * sin(a)) / rx, v = (y * cos(a) - x * sin(a)) / ry, d = u * u + v * v; if (d > 1) continue; const j = ((cy + y | 0) & M) * S + ((cx + x | 0) & M), rg = sin(hypot(u * 1.2, v + .3 + u * u * .2) * 38 + at(B, x + cx, y + cy) * 5); p[j] = max(p[j], sm(1, .6, d) * (.10 + .55 * sm(-.2, .4, rg)) * (.3 + at(C, cx + x, cy + y))); } }
    put(LAYER.metal, .55, i => { h[i] = cl(.6 + (V2[i] - .5) * .22 - s[i] * .8); t[i] = cl(.28 + (B[i] - .5) * .55 + (A[i] - .5) * .3 + p[i] * .55 + s[i] * .3); }); }
  { const w = fbm(2, 2, 3), g = fbm(150, 4, 3, .8); put(LAYER.wood, 1.5, (i, x, y, X, Y) => { const u = x + (w[i] - .5) * 110, ring = .5 + .5 * sin(u / 512 * PI * 2 * 13 + (at(V, X, Y) - .5) * 5), late = ring ** 3, pore = sm(.70, .86, g[i]); h[i] = cl(.62 + late * .16 - pore * .5 + (V2[i] - .5) * .25); t[i] = cl(.62 - late * .42 - pore * .35 + (V[i] - .5) * .5 + (A[i] - .5) * .3); }); }
  { const c = cells(30, 30, .25); put(LAYER.rubber, 2, i => { h[i] = cl(sm(.55, .30, c.d[i]) * .55 + (F[i] - .5) * .35 + .2); t[i] = cl(.5 + (B[i] - .5) * .7 + (C[i] - .5) * .3); }); }
  put(LAYER.bark, 3.4, (i, x, y, X, Y) => { const j = at(V, X + (W[i] - .5) * 60 * K, Y), pl = sm(.03, .30, abs(j - .5)), cr = sm(0, .08, abs(at(R, Y, X) - .5)); h[i] = cl(pl * (.5 + V2[i] * .35) * (.55 + .45 * cr) + C[i] * .15); t[i] = cl(.15 + h[i] * .7 + (A[i] - .5) * .5); });
  { const c = cells(7, 7), g = cells(26, 26); put(LAYER.stone, 2.6, i => { const f = sm(0, .12, c.e[i]); h[i] = cl(A[i] * .4 + B[i] * .25 + C[i] * .2 + f * .15 + c.id[i] * .12 - sm(.2, .05, g.d[i]) * .2); t[i] = cl(.5 + (B[i] - .5) * .5 + (F[i] - .5) * .6 + (g.id[i] > .82 ? .25 : 0) * sm(.5, .2, g.d[i])); }); }
  put(LAYER.rope, 3, (i, x, y) => { const s = (x / 512 * 4 + y / 512 * 8) % 1, r = sqrt(max(0, 1 - (s * 2 - 1) ** 2)), f = sin((x * 5 - y * 2) / 512 * PI * 2 * 9 + C[i] * 5) * .5 + .5; h[i] = cl(r * .75 + f * .16 * r + (F[i] - .5) * .2); t[i] = cl(.2 + r * .5 + (C[i] - .5) * .6 + f * .15); });
  { const c = fbm(26, 5, 3, .55), d = fbm(110, 9, 3, .75); put(LAYER.fur, 2.4, (i, x, y, X, Y) => { const u = X + (W[i] - .5) * 40 * K, a = at(c, u, Y), b = at(d, u, Y); h[i] = cl(a * .5 + b * .6 - .05); t[i] = cl(a * .42 + b * .62); }); }
  put(LAYER.scale, 3.2, (i, x, y) => { const u = x / 512 * 20, v = y / 512 * 26, r = v | 0; let e = 0; for (let k = 0; k < 2; k++) { const R0 = r + 1 - k, o = (R0 & 1) * .5, c = floor(u - o) + .5 + o, dx = (u - c) * 1.02, dy = v - R0 + .15, d = abs(dx) ** 1.7 * 2.6 + abs(dy) ** 1.8 * .75; if (dy > -.35 && d < .92) { e = .45 + .5 * (1 - d) - .10 * dy + .16 * sm(.10, 0, abs(dx)); break; } } h[i] = cl(e); t[i] = cl(.25 + e * .5 + (B[i] - .5) * .4); });
  { const c = fbm(10, 2, 3, .6), d = fbm(70, 3, 3, .9); put(LAYER.hair, 2, i => { h[i] = cl(c[i] * .35 + d[i] * .75 - .05); t[i] = cl(d[i] * .8 + c[i] * .3 - .05); }); }
  ST = new THREE.DataArrayTexture(out, S, S, NL); ST.wrapS = ST.wrapT = THREE.RepeatWrapping; ST.name = 'surfaces'; return finish(ST, null, 1);
}
let ET;
/** 64 x 32 directions x 6 roughness steps. r sky, g dark forest and ground, b sunlit patches. */
export function environment() {
  if (ET) return ET; const X = 64, Y = 32, Z = 6, rnd = rand(77), L = Array.from({ length: 1024 }, rnd);
  const n = (u, v, p) => { const i = floor(u), j = floor(v), f = u - i, g = v - j, q = (a, b) => L[(((a % p) + p) % p + ((b & 31) * 31)) & 1023]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  let a = new Float32Array(X * Y * 3); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const e = (j + .5) / Y * PI - PI / 2, up = sin(e), u = i / X, o = (j * X + i) * 3, canopy = n(u * 16, e * 7, 16) * .6 + n(u * 32, e * 13 + 5, 32) * .4, trunk = sm(.52, .60, n(u * 20, 3, 20) * .7 + n(u * 40, 9, 40) * .3), gap = sm(.42, .62, canopy + sm(.55, 1, up) * .35);
    let sky = up > 0 ? .16 + .95 * gap * sm(0, .5, up) + .75 * exp(-up * 9) * (1 - trunk * .9) : .33 * exp(up * 7) * (1 - trunk * .8) + .10; sky *= 1 - trunk * sm(.7, .2, abs(up)) * .55; a[o] = sky; a[o + 1] = up > 0 ? .45 * (1 - gap) : .9; a[o + 2] = up > .1 ? sm(.62, .8, canopy) * .7 : sm(.55, .75, n(u * 18, e * 9 + 2, 18)) * .35 * sm(-1, -.2, up); }
  const d = new Uint8Array(X * Y * Z * 4); for (let z = 0; z < Z; z++) { for (let k = 0; k < X * Y; k++) { const o = (z * X * Y + k) * 4; for (let c = 0; c < 3; c++) d[o + c] = min(255, sqrt(a[k * 3 + c] / 1.4) * 255); d[o + 3] = 255; }
    const r = [1, 2, 3, 5, 8][z] || 0; if (z < Z - 1) for (let pass = 0; pass < 2; pass++) for (const ax of [0, 1]) { const b = new Float32Array(a.length); for (let j = 0; j < Y; j++) { const w = ax ? r : min(X / 2 - 1, round(r / max(.12, cos((j + .5) / Y * PI - PI / 2)))); for (let i = 0; i < X; i++) for (let c = 0; c < 3; c++) { let s = 0; for (let q = -w; q <= w; q++) s += ax ? a[(min(Y - 1, max(0, j + q)) * X + i) * 3 + c] : a[(j * X + ((i + q + X) % X)) * 3 + c]; b[(j * X + i) * 3 + c] = s / (w * 2 + 1); } } a = b; } }
  ET = new THREE.Data3DTexture(d, X, Y, Z); ET.wrapS = THREE.RepeatWrapping; ET.magFilter = ET.minFilter = THREE.LinearFilter; ET.needsUpdate = true; ET.name = 'surroundings'; return ET;
}
/** surf(uv in metres, layer, metres per pixel); tilt() bends a view-space normal by a slope read from surf, given the screen derivatives of that uv. */
export const SURF_PARS = `
uniform highp sampler2DArray uS;
const float TL[${TILE.length}]=float[${TILE.length}](${TILE.map(t => (1 / t).toFixed(3)).join(',')});
vec4 surf(vec2 uv,int l,float px){ float k=TL[l]; return textureLod(uS,vec3(uv*k,float(l)),log2(max(px*k*${quality() === 'low' ? '256' : '512'}.,1.))-.35); }
vec3 tilt(vec3 vp,vec3 n,vec2 a,vec2 b,vec2 s){ vec3 q0=dFdx(vp),q1=dFdy(vp),t0=cross(q1,n),t1=cross(n,q0); vec3 T=t0*a.x+t1*b.x,B=t0*a.y+t1*b.y; float d=max(dot(T,T),dot(B,B)); return d<1e-20?n:normalize(n+(T*s.x+B*s.y)*inversesqrt(d)); }
vec2 side(vec3 p,vec3 n){ n=abs(n); return n.z>.72?p.xy:n.x>n.y?p.yz:p.xz; }`;
export const ENV_PARS = `
uniform highp sampler3D uE;
// What a surface reflects: rv in view space.
vec3 around(vec3 rv,float rough){ vec3 w=normalize((vec4(rv,0.)*viewMatrix).xyz); vec3 e=texture(uE,vec3(atan(w.x,-w.z)*.15915494+.5,asin(clamp(w.y,-1.,1.))*.31830989+.5,(rough*4.8+.5)/6.)).rgb; e*=e*1.4; vec3 c=vec3(0.);
#if NUM_HEMI_LIGHTS > 0
 c+=hemisphereLights[0].skyColor*e.r*.62+hemisphereLights[0].groundColor*e.g*.40;
#endif
#if NUM_DIR_LIGHTS > 0
 c+=directionalLights[0].color*e.b*.17;
#endif
 return c; }
vec3 specEnv(vec3 f0,float rough,float nv){ vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 k=vec2(-1.04,1.04)*a+r.zw; return f0*k.x+k.y; }`;

// ---------------------------------------------------------------- gear
// aM.z holds the surface: (LAYER - 3) / 15; 12 is the ground bevel of a blade. aM.w worn edge, aC.w shade.
export const GROUND = 12, code = l => (l === 'ground' ? GROUND : LAYER[l] - 3) / 15;
const TIME = { value: 0 }, L = LAYER, ITEM_PARS = `
varying vec3 vC,vP,vN0; varying vec4 vM; varying float vSh; uniform float uB,uL,uT; uniform vec4 uWear;
float gRough=1.,gMetal=0.,gAO=1.; vec2 gS=vec2(0.),gA,gB; ${SURF_PARS} ${ENV_PARS}`;
// uWear: age of the blood, mud, wet, nicks
const ITEM_COLOR = `{ vec3 c=vC; int l=int(vM.z*15.+.5)+3; bool ground=l==${GROUND + 3}; float edge=vM.w, ao=vSh; gRough=vM.x; gMetal=vM.y;
  vec3 dx=dFdx(vP),dy=dFdy(vP); float px=max(length(dx),length(dy)); vec2 uv=side(vP,vN0); gA=side(dx,vN0); gB=side(dy,vN0); if(ground){ l=${L.metal}; uv=uv.yx; gA=gA.yx; gB=gB.yx; }
  vec2 mv=ground?uv.yx:uv; vec4 n=surf(mv+vC.r*.37,${L.noise},px);
#ifdef LOW
  vec4 s=vec4(.5,.5,.5+.3*(n.g-.5),.5+.5*(n.r-.5)+.3*(n.a-.5));
#else
  vec4 s=surf(uv,l,px); float fade=smoothstep(5.,1.2,length(vViewPosition)); gS=(s.xy*2.-1.)*fade; s.zw=mix(vec2(.5),s.zw,.35+.65*fade);
#endif
  float hand=exp(-pow(vP.z/.09,2.)); // where palms have polished and stained it
  float chip=smoothstep(.0,.16,edge*1.12-.56-(n.g*.55+n.r*.30)*.75);
  if(l==${L.metal}){ float coat=1.-smoothstep(.10,.28,dot(vC,vec3(.33))); c*=.72+.42*s.a+.10*(n.r-.5); gRough=clamp(gRough+(s.a-.42)*.42+(ground?.02:.06)*(1.-s.b),.10,1.); gS*=ground?.55:1.;
    float rust=clamp(smoothstep(.50,.80,n.b*.46+n.r*.40+(1.-ao)*.22-(ground?.12:.0)-step(.995,vM.y)*.10),0.,1.)*(1.-chip); vec3 rc=mix(vec3(.10,.035,.014),vec3(.32,.125,.04),n.g*s.a*1.4);
    c=mix(c,rc,rust*.85); gMetal*=1.-rust; gRough=mix(gRough,.92,rust); gS*=1.+rust; vec3 bare=vec3(.50,.495,.48)*(.75+.4*s.a); c=mix(c,bare,chip*mix(.55,1.,coat)); gMetal=mix(gMetal,1.,chip); gRough=mix(gRough,.27+.15*s.a,chip);
    if(ground){ float nk=smoothstep(.56,.62,n.a*.6+n.g*.45+uWear.w*.16-.10)*smoothstep(.70-.30*uWear.w,.96,edge)*(.35+.65*uWear.w); c=mix(c,vec3(.10,.095,.09),nk*.8); gS+=vec2(nk*.9,0.); c+=vec3(.12)*smoothstep(.93,1.,edge)*(1.-nk); } }
  else if(l==${L.wood}){ vec3 dk=c*vec3(.44,.33,.24); c=mix(dk,c*1.16,s.a)*(.82+.36*n.r); c=mix(c,c*vec3(.50,.42,.36),hand*.55*(.5+n.r)); gRough=mix(gRough+.12*(.5-s.b),.38,hand*.6); c=mix(c,mix(vec3(dot(c,vec3(.4))),c,.5)*1.45+.03,chip*.75); c*=1.-.27*smoothstep(.70,.78,n.g*.6+n.b*.4); }
  else if(l==${L.bark}){ c*=.35+1.35*s.a; c=mix(c,vec3(.085,.10,.045),smoothstep(.62,.80,n.r)*.55); gS*=1.2; c=mix(c,vec3(.42,.31,.19)*(.6+.6*s.a),chip*.8); }
  else if(l==${L.stone}){ c*=.55+.85*s.a; c=mix(c,vec3(.075,.085,.045),smoothstep(.62,.82,n.r*.7+n.g*.3)*.6); c=mix(c,c*1.7,chip*.5); }
  else if(l==${L.rope}||l<=${L.rib}){ gMetal=0.; c*=(.42+.85*s.a)*(.72+.52*n.r)*mix(.55,1.12,s.b); c=mix(c,c*vec3(.55,.48,.40),smoothstep(.55,.85,n.b)*.5+hand*.2); c=mix(c,vec3(dot(c,vec3(.36)))*1.55+.01,chip*.55); }
  else if(l==${L.leather}){ c*=(.42+.95*s.a)*(.7+.5*s.b); c=mix(c,c*2.1+vec3(.05,.030,.016),chip*.75); gRough=mix(gRough+.18*(.5-s.a),.40,hand*.5*s.b); }
  else { c*=.82+.30*s.a+.12*(n.r-.5); gRough=clamp(gRough+.22*(s.a-.5)+.12*(n.b-.5),.12,1.); gS*=vM.x>.6?1.:.12; float scuff=smoothstep(.60,.74,n.a*.6+n.b*.35)*.35; c=mix(c,vec3(dot(c,vec3(.33)))*1.35+.05,scuff+chip*.75); gRough=mix(gRough,.75,scuff+chip*.5); c=mix(c,c*vec3(.45,.40,.32),smoothstep(.45,.9,n.r*.5+(1.-ao)*.9)*.75); }
  c*=mix(l==${L.metal}?1.:.55,1.,ao);
  float along=smoothstep(.015,-.10,vP.z), por=step(gMetal,.55);
  float mud=uWear.y*smoothstep(.62-uWear.y*.42,.80-uWear.y*.42,n.r*.55+n.g*.30+(1.-ao)*.35); c=mix(c,vec3(.105,.072,.044)*(.55+.8*n.g),mud*.94); gMetal*=1.-mud; gRough=mix(gRough,mix(.95,.42,uWear.z),mud); gS=mix(gS,(n.ga-.5)*1.4,mud);
  float wt=uWear.z*(1.-mud); c*=1.-.42*wt*por; float bead=smoothstep(.60,.70,n.g)*wt; gRough=mix(gRough,.16,wt*(.45+.5*bead)); gS+=(n.gr-.5)*bead*1.3;
  if(uB>.01){ float run=n.a*.52+n.b*.20+n.r*.28+(1.-ao)*.25; float bl=smoothstep(.86,.94,run+uB*.46*along-.02)*step(.01,along); bl=max(bl,smoothstep(.80,.83,n.g*.80+uB*.16*along)*step(.01,along)*.95); float th=smoothstep(.90,1.12,run+uB*.46*along+(n.g-.5)*.12), dry=clamp(uWear.x*(1.+(.5-th)*.7),0.,1.);
    vec3 wc=mix(vec3(.17,.004,.003),vec3(.052,.0015,.0015),th), dc=mix(vec3(.060,.012,.007),vec3(.018,.0045,.003),th)*(.7+.6*n.g); c=mix(c,mix(wc,dc,dry),bl*mix(.80,.98,th)); gMetal*=1.-bl; gRough=mix(gRough,mix(.15,.90,dry),bl); gS=mix(gS,(n.gr-.5)*(dry>.5?1.6:.7),bl); }
  if(uL>.5&&vM.x<.1){ totalEmissiveRadiance=vec3(7.,6.3,5.1)*(1.-.25*n.g); c=vec3(.9); }
  if(gMetal>.43&&gMetal<.57&&l==${L.rubber}){ float heat=smoothstep(.30,.75,n.g*.7+s.a*.25+.18*sin(uT*2.1+vP.x*37.+vP.z*51.)+.08*sin(uT*5.3+vP.z*90.)); totalEmissiveRadiance=vC*mix(vec3(.10,.03,.01),vec3(7.,2.1,.42),heat*heat); c=vec3(.03,.026,.024)*(.6+s.a); gMetal=0.; gRough=.95; }
#ifdef USE_COLOR
  c*=vColor.rgb;
#endif
  gAO=ao; diffuseColor.rgb=c; }`;
const ITEM_ENV = `reflectedLight.indirectDiffuse*=gAO; reflectedLight.directDiffuse*=mix(1.,gAO,.5); reflectedLight.directSpecular*=mix(.4,1.,gAO);
{ vec3 vd=normalize(vViewPosition); float nv=saturate(dot(normal,vd)); vec3 e=around(reflect(-vd,normal),roughnessFactor); reflectedLight.indirectSpecular+=e*specEnv(mix(vec3(.04),diffuseColor.rgb,metalnessFactor),roughnessFactor,nv)*mix(gAO*gAO,1.,.25)*mix(1.,1.9,metalnessFactor); }`;
/** m: a MeshStandardMaterial. u: its uniforms (uB blood, uL lens). own: a copy that belongs to one held thing. */
export function itemHooks(m, u, own) {
  Object.assign(u, { uS: { value: surfaces() }, uE: { value: environment() }, uWear: { value: new THREE.Vector4() }, uFlex: { value: -1 }, uT: TIME }); if (quality() === 'low') m.defines = { ...m.defines, LOW: '' }; m.userData.u = u; const level = u.uB.value;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    // Bows bend as they are drawn. The modelled string is only for bows that nobody is holding.
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC,aM; varying vec3 vC,vP,vN0; varying vec4 vM; varying float vSh; uniform float uFlex;').replace('#include <begin_vertex>', `#include <begin_vertex>
vC=aC.rgb*aC.rgb; vSh=aC.a; vM=aM; vP=position; vN0=normal;
if(uFlex>-.5){ float t=max(0.,(abs(position.y)-.13)/.63); if(aM.x>.985&&aM.y>.35&&aM.y<.42) transformed*=0.; else { transformed.z+=uFlex*.05*t*t; transformed.y-=sign(position.y)*uFlex*.030*t*t*t; } }`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + ITEM_PARS).replace('#include <color_fragment>', ITEM_COLOR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.07,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=tilt(-vViewPosition,normal,gA,gB,gS);').replace('#include <aomap_fragment>', ITEM_ENV); };
  m.customProgramCacheKey = () => 'st-item-' + quality();
  // Anything in a hand, or with blood on it, soon gets its own copy of the material, with the same shader, so it can age by itself.
  m.onBeforeRender = (r, sc, cam, g, o) => { TIME.value = performance.now() / 1000 % 600; const V = u.uWear.value, rain = min(1, (globalThis.G?.weather?.wet || 0) * 1.1); if (o.isInstancedMesh || o.isBatchedMesh) { V.set(level > 0 ? .6 : 0, 0, rain, 0); return; }
    const W = o.userData; if (!own) { if (!W.look || W.look.userData.level !== level || W.look.userData.u.uL.value !== u.uL.value) { const c = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, side: m.side }); itemHooks(c, { ...u, uB: { value: level }, uL: { value: u.uL.value } }, true); c.userData.level = level; c.userData.t = W.look && W.look.userData.level > level ? W.look.userData.t : performance.now(); W.look = c; } o.material = W.look; }
    else { const w = W.wear, now = performance.now(); u.uB.value = w?.blood ?? level; V.set(w?.age ?? min(1, max(0, now - m.userData.t - 25e3) / 15e4), w?.mud ?? 0, w?.wet ?? rain, w?.nicks ?? (level > 0 ? .25 + level * .5 : 0)); if (W.grip) { W.flex ||= d => { W.draw = d; W.drawn = performance.now(); }; u.uFlex.value = W.drawn > now - 300 ? W.draw : o.parent?.name === 'loose items' ? -1 : 0; } } };
  return m;
}
export const wear = (mesh, state) => Object.assign(mesh.userData.wear ||= {}, state);

// ---------------------------------------------------------------- baked wear and shade
const key = (x, y, z) => ((round(x * 2e4) * 73856093) ^ (round(y * 2e4) * 19349663) ^ (round(z * 2e4) * 83492791)) | 0;
/** 0..1 for how sharply each vertex sticks out. Triangles without an index. */
export function convex(pos) {
  const n = pos.length / 3, map = new Map(), id = new Int32Array(n), N = []; for (let i = 0; i < n; i++) { const k = key(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); let j = map.get(k); if (j === undefined) { j = N.length / 3; map.set(k, j); N.push(0, 0, 0); } id[i] = j; }
  for (let t = 0; t < n; t += 3) { const a = t * 3, ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2], vx = pos[a + 6] - pos[a], vy = pos[a + 7] - pos[a + 1], vz = pos[a + 8] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hypot(x, y, z) || 1; for (let k = 0; k < 3; k++) { const j = id[t + k] * 3; N[j] += x / l; N[j + 1] += y / l; N[j + 2] += z / l; } }
  const s = new Float32Array(N.length / 3), c = new Float32Array(N.length / 3); for (let j = 0; j < s.length; j++) { const l = hypot(N[j * 3], N[j * 3 + 1], N[j * 3 + 2]) || 1; N[j * 3] /= l; N[j * 3 + 1] /= l; N[j * 3 + 2] /= l; }
  for (let t = 0; t < n; t += 3) for (let k = 0; k < 3; k++) { const j = id[t + k], a = (t + k) * 3; for (let q = 1; q < 3; q++) { const b = (t + (k + q) % 3) * 3, dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2], l = hypot(dx, dy, dz); if (l < 1e-7) continue; s[j] -= (dx * N[j * 3] + dy * N[j * 3 + 1] + dz * N[j * 3 + 2]) / l; c[j]++; } }
  const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = cl((s[id[i]] / (c[id[i]] || 1) - .16) / .30); return o;
}
/** Soft shade where parts meet: short rays through a sparse grid of the surface. */
export function shade(g, reach) {
  const p = g.attributes.position.array, nr = g.attributes.normal, n = g.attributes.position.count, ix = g.index?.array, T = ix ? ix.length : n, tri = []; let area = 0; for (let t = 0; t < T; t += 3) { const a = (ix ? ix[t] : t) * 3, b = (ix ? ix[t + 1] : t + 1) * 3, c = (ix ? ix[t + 2] : t + 2) * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], s = hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; area += s; tri.push([a, ux, uy, uz, vx, vy, vz, s]); }
  const cell = max(.0022, sqrt(area / 9000)), set = new Set(), rnd = rand(5), H = (x, y, z) => (floor(x / cell) + 1024) * 4194304 + (floor(y / cell) + 1024) * 2048 + floor(z / cell) + 1024;
  for (const [a, ux, uy, uz, vx, vy, vz, s] of tri) { const k = min(4000, Math.ceil(s / (cell * cell) * 2.2)); for (let i = 0; i < k; i++) { let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } set.add(H(p[a] + ux * u + vx * v, p[a + 1] + uy * u + vy * v, p[a + 2] + uz * u + vz * v)); } }
  const R = reach || cell * 9, D = [], out = new Float32Array(n), memo = new Map(); for (let i = 0; i < 14; i++) { const z = 1 - (i + .5) / 14 * .92, r = sqrt(1 - z * z), a = i * 2.39996; D.push([cos(a) * r, sin(a) * r, z]); }
  for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], nx = nr.getX(i), ny = nr.getY(i), nz = nr.getZ(i), k = key(x, y, z) * 1331 + (round(nx * 5) + 5) * 121 + (round(ny * 5) + 5) * 11 + round(nz * 5) + 5; let v = memo.get(k); if (v === undefined) { const sx = abs(nx) < .8 ? 1 : 0, sy = 1 - sx; let tx = -nz * sy, ty = nz * sx, tz = nx * sy - ny * sx; const l = hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx; let sum = 0, tot = 0; for (const [a, b, c] of D) { const dx = tx * a + bx * b + nx * c, dy = ty * a + by * b + ny * c, dz = tz * a + bz * b + nz * c; tot += c; for (let e = cell * 2.2; e < R; e += cell) if (set.has(H(x + nx * cell * .8 + dx * e, y + ny * cell * .8 + dy * e, z + nz * cell * .8 + dz * e))) { sum += c * (1 - e / R * .8); break; } } v = 1 - sum / tot; memo.set(k, v); } out[i] = v; }
  return out;
}
