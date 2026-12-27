// Materials: skin, eyes, cloth, blood and wounds are all painted in rest space, so nothing needs UVs and wounds stay where they landed.
import * as THREE from 'three';
import { bodyUniforms, BODY_VP, BODY_VB, BODY_FP, bodyColor, SKIN_NORMAL, SKIN_LATE, light, skinColor, hairHooks } from './look-cloth.js';
import { quality } from './look-props.js';
import { ready as photo, use, photoHead } from './people.js';
import { lockTexture } from './look-hair.js';
import { ready as folk, fit, donors, wholeOf } from './folk.js';
import { loadFolk, headPics, bodyPics, pictured as arrived, fetchHeads, sendOne, FOLK_VARS } from './folk-shade.js';
export const MAXW = 10;
/** Whether somebody's pictures have all arrived. */
export const pictured = S => { if (!folk()) return true; const h = fit(S); return arrived(h.id, h.body); };
export { fetchHeads, sendOne, donors };
const { floor, max, min } = Math;
// One tiling noise texture shared by bodies, items and effects. R soft, G fine, B creases, A thread.
let NT; export function noiseTex() {
  if (NT) return NT; const N = 256, d = new Uint8Array(N * N * 4); let s = 77; const r = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  const lat = n => { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = r(); return (x, y) => { x = x / N * n; y = y / N * n; const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, k) => g[(k % n) * n + p % n]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const L = [4, 8, 16, 32, 64].map(lat), M = [6, 13, 26, 52].map(lat), F = lat(128), W = new Float32Array(N * N).map(r);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; let a = 0, b = 0, w = .5; for (const l of L) { a += l(x, y) * w; w *= .55; } w = .5; for (const l of M) { b += (1 - Math.abs(l(x, y) * 2 - 1)) * w; w *= .5; }
    d[i] = min(255, max(0, (a / 1.06 - .5) * 300 + 128)); d[i + 1] = min(255, max(0, (F(x, y) * .5 + W[y * N + x] * .5) * 255)); d[i + 2] = min(255, max(0, (b / .94 - .5) * 300 + 115)); d[i + 3] = 128 + 60 * Math.sin(x * Math.PI / 4) + 60 * Math.sin(y * Math.PI / 4) * (((x >> 3) + (y >> 3)) & 1 ? 1 : -1) * .8; }
  NT = new THREE.DataTexture(d, N, N); NT.wrapS = NT.wrapT = THREE.RepeatWrapping; NT.magFilter = THREE.LinearFilter; NT.minFilter = THREE.LinearMipmapLinearFilter; NT.generateMipmaps = true; NT.anisotropy = 4; NT.needsUpdate = true; return NT;
}
// Badges, after the digits in the strip and in the order of BADGES in uniform.js. Each is 64 wide and 96 high but worn square, so they are drawn in a unit box.
function badges(x) {
  const P = (...a) => { x.beginPath(); a.forEach(([u, v], i) => i ? x.lineTo(u, v) : x.moveTo(u, v)); x.closePath(); x.fill(); }, S = w => { x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'; };
  const draw = [
    () => { S(.11); for (const y of [.30, .52, .74]) { x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(.12 + i / 24 * .76, y - .075 * Math.sin(i / 24 * Math.PI * 4)); x.stroke(); } },
    () => { P([.06, .84], [.40, .16], [.56, .48], [.66, .34], [.94, .84]); },
    () => { x.beginPath(); x.moveTo(.5, .06); x.quadraticCurveTo(1, .42, .5, .80); x.quadraticCurveTo(0, .42, .5, .06); x.fill(); S(.08); x.beginPath(); x.moveTo(.5, .74); x.lineTo(.5, .94); x.stroke(); },
    () => { x.beginPath(); x.arc(.5, .5, .20, 0, 7); x.fill(); S(.08); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); x.beginPath(); x.moveTo(.5 + c * .30, .5 + s * .30); x.lineTo(.5 + c * .42, .5 + s * .42); x.stroke(); } },
    () => { x.beginPath(); x.moveTo(.52, .06); x.bezierCurveTo(.60, .30, .90, .44, .80, .70); x.bezierCurveTo(.72, .96, .28, .96, .20, .70); x.bezierCurveTo(.14, .52, .30, .44, .34, .30); x.bezierCurveTo(.42, .36, .54, .28, .52, .06); x.fill(); },
    () => { S(.12); x.beginPath(); x.arc(.5, .5, .34, 0, 7); x.stroke(); }];
  draw.forEach((f, i) => { x.save(); x.translate((10 + i) * 64 + 3, 4); x.scale(58, 88); f(); x.restore(); });
}
let DT; function digits() { if (DT) return DT; const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 96); x.fillStyle = '#fff'; x.font = '700 92px "Arial Narrow",Arial,sans-serif'; x.textAlign = 'center'; for (let i = 0; i < 10; i++) x.fillText(i, i * 64 + 32, 82, 52); badges(x); DT = new THREE.CanvasTexture(c); DT.anisotropy = 4; return DT; }

export const PARS = `
vec3 bumpN(vec3 p, vec3 n, float h){ vec3 a=dFdx(p),b=dFdy(p),r1=cross(b,n),r2=cross(n,a); float d=dot(a,r1),la=length(a),lb=length(b); vec3 g=sign(d)*(clamp(dFdx(h),-.8*la,.8*la)*r1+clamp(dFdy(h),-.8*lb,.8*lb)*r2); return normalize(abs(d)*n-g); }
vec3 bloodCol(float age,float t){ return mix(mix(vec3(.30,.006,.005),vec3(.115,.004,.004),t),vec3(.050,.010,.007),age); }`;
const VP = `
attribute vec4 aR; 
#ifdef PHOTO
attribute vec2 aU; attribute vec4 m0,m1,m2; varying vec2 vU; varying float vE;
#endif
varying vec3 vR; varying vec3 vH; varying vec4 vA; varying vec3 vRN; varying float vJ; varying float vK;
uniform vec4 uHead,uMouth,uFx,uEx;` + BODY_VP;
const VB = `#include <begin_vertex>
vR=position; vA=aR; vRN=normal; vJ=0.; vK=aR.w*255./32.; vec3 h0=(position-uHead.xyz)/uHead.w; vH=h0;
#ifdef PHOTO
vU=aU; vE=0.; if(vK>4.9){ vE=vK>6.3?3.:vK>5.8?2.:vK>5.3?1.:0.; vK=vE>2.5?2.:1.; float mo=1.-smoothstep(.008,.030,h0.y-uMouth.x),gr=uEx.z; vec3 gd=m2.xyz*.014*gr*vec3(1.05,mix(.9,-.42,mo),1.); /* pain pulls the mouth wide and its corners down, and the cheeks up: never a smile */ float bl=clamp(uFx.x+uEx.z*.52+uEx.y*.10-uEx.x*.10,-.12,1.); transformed+=m0.xyz*.014*bl-vec3(0.,0.,length(m0.xyz)*.0022*sin(3.1416*clamp(bl,0.,1.)))+m1.xyz*.040*uFx.w*.62+gd; transformed.y+=m0.w*.012*uEx.x+m1.w*.012*uEx.y*1.5+gr*.0022*step(uMouth.x,h0.y)*exp(-pow((h0.y-uMouth.x-.004)/.007,2.)-pow(h0.x/(uMouth.y*.9),2.))*step(vK,1.2)*step(.03,-h0.z); transformed.x+=m2.w*.012*uEx.y*1.5; }
#else
if(vK>.5&&vK<1.6){ float ax=abs(h0.x), f=-h0.z, my=uMouth.x, mw=uMouth.y; vec3 d=vec3(0.);
  float sp=smoothstep(mw*.75,mw*1.7,ax); float jf=smoothstep(my+.0007+sp*.016,my-.0013-sp*.030,h0.y)*smoothstep(-.035,.030,f+(my-h0.y)*.2)*smoothstep(-.155,-.118,h0.y-f*.12)*step(vK,1.2); vJ=jf; float J=uFx.w;
  d.y-=J*.026*jf*(1.-.35*sp); d.z+=J*.010*jf;
  float um=exp(-pow(ax/.020,2.))*exp(-pow((h0.y-my-.004)/.006,2.))*step(my,h0.y)*step(.05,f); d.y+=um*(J*.0025+uEx.z*.0022);
  float mc=exp(-pow((ax-mw)/.010,2.))*exp(-pow((h0.y-my)/.010,2.))*smoothstep(.03,.06,f); d.x+=sign(h0.x)*mc*uEx.z*.0045; d.y+=mc*(uEx.z*.0020-uEx.x*.0022-uEx.y*.0022); d.z+=mc*uEx.z*.002;
  float bl=exp(-pow((h0.y-.021)/.010,2.))*smoothstep(.035,.055,f); float inn=smoothstep(.034,.008,ax); d.y+=bl*(uEx.x*.0062*mix(.75,1.15,inn)-uEx.y*.0046*mix(.35,1.,inn)-uEx.z*.0030); d.x-=sign(h0.x)*bl*uEx.y*.0022*smoothstep(0.,.010,ax);
  d.y+=exp(-pow((ax-.040)/.014,2.)-pow((h0.y+.026)/.013,2.))*smoothstep(.02,.05,f)*uEx.z*.0042;
  vH=h0+vec3(0.,bl*0.,0.); transformed+=d*uHead.w; }
#endif
` + BODY_VB;
const FP = `
varying vec3 vR; varying vec3 vH; varying vec4 vA; varying vec3 vRN; varying float vJ; varying float vK;
#ifdef PHOTO
varying vec2 vU; varying float vE; uniform sampler2D uSkinT,uBrowT; uniform vec3 uTint; uniform vec4 uPh;
#endif
#ifdef FOLK
${FOLK_VARS} vec2 gFolk=vec2(0.),gFA,gFB;
#endif
uniform sampler2D uN,uDig; uniform vec4 uHead,uMouth,uFx,uEx,uGeo,uSh,uSt,uEye,uFeat; uniform vec3 uTopC,uLayC,uLegC,uBootC,uSkin,uHairC,uIris; uniform vec4 uW[${MAXW}]; uniform vec4 uWd[${MAXW}]; uniform vec4 uWk[${MAXW}]; uniform int uWn; uniform vec4 uCond; uniform vec4 uMark; uniform mat3 uHM; uniform float uNum; uniform vec4 uFace,uKit; uniform vec3 uTrimC,uBadgeC,uNumC,uPut;
float gRough=.85,gGloss=0.,gAO=1.,gSkin=0.,gH=0.,gEye=0.; vec3 gEN=vec3(0.);
${PARS}` + BODY_FP;
// Clothes, skin, eyes and wounds: look-cloth.js and look-skin.js.
const FC = bodyColor(MAXW), FCP = bodyColor(MAXW, true), FCF = bodyColor(MAXW, true, true);
// ---- Pictures for the real heads: loaded once, before anybody is made
const ART = new URL('../art/', import.meta.url), pics = new Map(), pic = (n, color) => { if (!pics.has(n)) { const t = new THREE.Texture(); t.flipY = false; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; pics.set(n, t); } return pics.get(n); };
/** One file, tried twice. Everything together may take 30 seconds; after that the game opens with the sculpted faces. */
const file = async (name, stop, as) => { for (let i = 0; ; i++) try { const r = await fetch(new URL(name, ART), { signal: stop }); if (!r.ok) throw new Error(name + ' ' + r.status); return await r[as](); } catch (e) { if (i || stop.aborted) throw e; } };
const fetchPic = async (n, name, color, stop) => { const b = await file(name, stop, 'blob'), t = pic(n, color); t.image = await createImageBitmap(b, { colorSpaceConversion: 'none' }); t.needsUpdate = true; };
/** Loads the heads and their pictures. False when anything is missing: then everybody keeps the sculpted face. */
export async function loadPeople(ms = 30000) { if (await loadFolk(ms)) return true; if (photo()) return true; const stop = AbortSignal.timeout(ms); try { const buf = await file('people.bin', stop, 'arrayBuffer'), n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  await Promise.all([...Object.keys(h.skins).map(k => k.replace('young_', '')).map(k => fetchPic('skin-' + k, 'skin-' + k + '.jpg', true, stop)), ...['brows', 'lash'].map(k => fetchPic(k, k + '.png', false, stop))]); use(buf); return true; } catch (e) { console.warn('real heads not loaded: ' + e.message); return false; } }
/** Hands the pictures to the graphics card ahead of time, so that nobody's first sight costs a frame. */
export const sendPictures = renderer => { if (folk()) { bodyPics('uniform-f'); bodyPics('uniform-m'); } else if (photo()) for (const t of pics.values()) renderer.initTexture(t); renderer.initTexture(lockTexture()); };
const col = h => new THREE.Color(h);
/** What turns the skin of the picture into somebody's own. Half of a pale picture's warmth stays, or the skin turns to chalk; dark pictures are red enough to turn brick red, so they keep little. */
export const tintOf = (c, m) => { const l = v => v[0] * .3 + v[1] * .59 + v[2] * .11, k = l(c) / l(m), e = l(m) < .2 ? .88 : .55; return c.map((v, i) => Math.min(l(m) < .2 ? 4 : 1.7, Math.max(.25, k * (v / m[i] / k) ** e))); };
const TOP = { tee: 1, henley: 2, shirt: 3, flannel: 4, sweater: 5, hoodie: 6, rashguard: 7 }, LAY = { vest: 1, cardigan: 2, jacket: 3, shell: 4, coat: 5 }, SCAR = { 'scar-brow': 1, 'scar-chin': 2, 'frostbite-cheek': 3, 'burn-neck': 4 };
const std = (key, extra) => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, ...extra }); m.customProgramCacheKey = () => key; return m; };
// Extra for the player's own body: melts away close to the eyes, is dark inside, and shows straps, splints and padding on the legs.
const SELF_P = '\nuniform vec2 uNear; uniform vec4 uStrap[2];';
const SELF_0 = `{ float ed=length(vViewPosition),k=smoothstep(uNear.x,uNear.y,ed); if(k<.999&&k<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }\n`;
const SELF_1 = `
{ vec4 st=vR.x<0.?uStrap[0]:uStrap[1]; float H=uGeo.w,ax=abs(vR.x); if(st.x+st.y+st.z>.01&&vR.y<uGeo.z-.02&&vK<3.5){ vec4 n=gN; float on=0.; vec3 c=vec3(0.); float r=.9,h=0.;
  if(st.z>.5&&vK<.5){ float p=smoothstep(.012,.0,abs(vR.y-.185*H)-.060*H); vec3 pc=vec3(.115,.078,.045)*(.7+.6*n.r); float tie=smoothstep(.0075,.0055,abs(abs(vR.y-.185*H)-.036*H)); c=mix(pc,vec3(.028,.026,.022),tie); on=p; h=.004*p+.0015*tie; }
  if(st.y>.5&&vK<.5){ float len=step(abs(vR.y-.19*H),.095*H),sl=len*step(abs(vR.z-.012),.021)*step(.5,abs(vRN.x)); float tie=len*smoothstep(.013,.011,min(abs(vR.y-.12*H),min(abs(vR.y-.19*H),abs(vR.y-.26*H)))); if(sl>.5){ c=vec3(.40,.27,.14)*(.65+.6*gN.a); on=1.; h=.006; } if(tie>.01){ c=mix(c,vec3(.50,.47,.40)*(.75+.4*n.g),tie); on=max(on,tie); h=max(h,.0075*tie); } }
  if(st.x>.5&&vK<.5){ float d=abs(vR.y-.425*H),p=smoothstep(.021,.019,d); float bar=step(abs(vR.y-.425*H-(ax-.057*H)*.25),.0055)*step(abs(ax-.057*H),.055)*step(vRN.z,-.3); c=mix(c,mix(vec3(.022,.022,.024)*(.7+.6*n.g),vec3(.30,.31,.32),bar),p); on=max(on,p); h=max(h,.004*p+.004*bar); r=mix(r,.6,bar); }
  diffuseColor.rgb=mix(diffuseColor.rgb,c,on); gRough=mix(gRough,r,on); gH+=h*.5; gGloss*=1.-on; } if(!gl_FrontFacing){ diffuseColor.rgb*=.12; gGloss=0.; gSkin=0.; } }`;
export function bodyMaterial(S, self = false) {
  const { P, F, O, hs } = S, V4 = (...a) => new THREE.Vector4(...a), old = Math.min(1, Math.max(.04, (P.age - 32) / 30 + P.K.ag * .25)), hc = col(P.hair.color), has = P.hair.style !== 'shaved', buzz = ['shaved', 'cropped', 'fade', 'undercut'].includes(P.hair.style);
  const u = { uN: { value: noiseTex() }, uDig: { value: digits() }, uHead: { value: V4(...O, hs) }, uMouth: { value: V4(F.my, F.mw, F.lips, { stubble: 1, full: 2, short: 2, goatee: 2 }[P.beard] || 0) }, uFx: { value: V4(0, 0, 0, 0) }, uEx: { value: V4(0, 0, 0, old) },
    uGeo: { value: V4(S.hem, S.sleeveEnd, S.hp[1], S.H) }, uSh: { value: V4(S.sh[0], S.sh[1], S.ad[0], S.ad[1]) }, uSt: { value: V4(TOP[P.top] || 2, LAY[P.layer] || 0, S.open, S.layerSleeve ? 1 : 0) }, uEye: { value: V4(F.ex, F.ez, F.eo, F.tilt) }, uFeat: { value: V4(buzz ? .72 : 1, .0915 + P.K.np * .002, P.top === 'rashguard' ? 0 : P.f ? 2 : 1, (P.brow - .5) * .002 + (P.f ? .0012 : 0)) },
    uTopC: { value: col(P.topColor) }, uLayC: { value: col(P.layerColor) }, uLegC: { value: col(P.legs) }, uBootC: { value: col(P.boots) }, uSkin: { value: skinColor(P.skin) }, uHairC: { value: hc }, uIris: { value: col(P.eyes) },
    uW: { value: Array.from({ length: MAXW }, () => V4()) }, uWd: { value: Array.from({ length: MAXW }, () => V4()) }, uWk: { value: Array.from({ length: MAXW }, () => V4()) }, uWn: { value: 0 }, uCond: { value: V4(0, 0, 0, -.3) }, uMark: { value: V4(P.marks.includes('freckles') ? 1 : 0, P.marks.includes('sunburn') ? .9 : P.marks.includes('weathered') ? .4 : 0, SCAR[P.marks.find(m => SCAR[m])] || 0, P.f ? .72 : .85) }, uHM: { value: new THREE.Matrix3() }, uNum: { value: 0 }, uKit: { value: V4(0, 0, 0, 0) }, uTrimC: { value: col(0) }, uBadgeC: { value: col(0) }, uNumC: { value: col(0) }, uPut: { value: new THREE.Vector3() }, uFace: { value: V4((P.f ? .0031 : .0044) * (1 + P.K.bt * .42), P.K.ba, P.K.hd, .0152 + (P.f ? .0006 : 0) + P.K.es * .0011) } }; void has;
  if (self) { u.uNear = { value: new THREE.Vector2(.13, .20) }; u.uStrap = { value: [V4(), V4()] }; }
  const people = !self && folk(), real = people || !self && photo();
  if (people) { const h = fit(S), t = u.uSkin.value, c = headPics(h.id), b = bodyPics(h.body), T = m => new THREE.Color().setRGB(...tintOf([t.r, t.g, t.b], m), THREE.LinearSRGBColorSpace); Object.assign(u, { uSkinT: c.skin, uSkinN: c.relief, uClothT: b.cloth, uClothN: b.relief, uTint: { value: h.whole || h.id === S.P.id ? new THREE.Color(1, 1, 1).lerp(T(h.mean), .5) : T(h.mean) }, uHandT: { value: new THREE.Color(1, 1, 1) }, uEyeM: { value: new THREE.Vector3(...h.iris) }, uWhole: { value: h.whole ? 1 : 0 }, uPh: { value: V4(h.ball, h.mean[0] * .3 + h.mean[1] * .59 + h.mean[2] * .11, h.light ? .8 : 1, h.light ? 1 : 0) }, uHairT: { value: new THREE.Color(h.light || 0) } }); u.uEye.value.x = h.ex; if (!h.whole) { const f = u.uTint.value, [r, g, b] = h.mean; u.uHandT.value = new THREE.Color().setRGB(...tintOf([f.r * r, f.g * g, f.b * b], h.hand), THREE.LinearSRGBColorSpace); } /* hands as light as the face */ }
  else if (real) { const h = photoHead(S), t = u.uSkin.value; Object.assign(u, { uSkinT: { value: pic('skin-' + h.skin, true) }, uBrowT: { value: pic('brows') }, uTint: { value: new THREE.Color().setRGB(...tintOf([t.r, t.g, t.b], h.mean), THREE.LinearSRGBColorSpace) }, uPh: { value: V4(h.ball / hs, 0, (P.f ? .44 : .24) - (P.K.bt || 0) * .16, has || P.hair.style === 'shaved' ? .9 : .9) } }); }
  Object.assign(u, bodyUniforms(S)); const m = std((self ? 'st-self' : people ? 'st-folk' : real ? 'st-real' : 'st-body') + quality(), { ...(self ? { side: THREE.DoubleSide } : {}), ...(real || quality() === 'low' ? { defines: { STANDARD: '', ...(quality() === 'low' ? { LOW: '' } : {}), ...(real ? { PHOTO: '' } : {}), ...(people ? { FOLK: '' } : {}) } } : {}) }); m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VP).replace('#include <begin_vertex>', VB);
    s.fragmentShader = light(s.fragmentShader.replace('#include <common>', '#include <common>' + FP + (self ? SELF_P : '')).replace('#include <color_fragment>', self ? SELF_0 + FC + SELF_1 : people ? FCF : real ? FCP : FC).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <normal_fragment_maps>', SKIN_NORMAL).replace('#include <aomap_fragment>', 'reflectedLight.directSpecular*=mix(mix(.28,1.,min(1.,max(0.,gGloss-.30)*2.5+gEye)),1.,gSkin); /* dry cloth does not shine white in the sun */\n' + SKIN_LATE)); };
  return m;
}
/** The numbers that follow the cut of the clothes, for a body that changes into another uniform. */
export function recut(u, S) { const { P } = S; u.uGeo.value.set(S.hem, S.sleeveEnd, S.hp[1], S.H); u.uSt.value.set(TOP[P.top] || 2, LAY[P.layer] || 0, S.open, S.layerSleeve ? 1 : 0); u.uFeat.value.z = P.top === 'rashguard' ? 0 : P.f ? 2 : 1; }
export function hairMaterial(S, body) {
  const { P } = S, st = P.hair.style, u = { uN: { value: noiseTex() }, uHairC: { value: col(P.hair.color) }, uCurl: { value: { curly: 1, 'locs-short': .3, wavy: .4, fade: .8 }[st] || .05 }, uGrey: { value: P.age > 44 ? .16 : .04 }, uHatC: { value: col(P.layerColor) }, uCond: body.userData.u.uCond, uSoak: { value: 0 }, uLockT: { value: lockTexture() } };
  const people = folk(), real = people || photo(); if (people) Object.assign(u, { uFx: body.userData.u.uFx, uLashT: { value: null }, uLockF: headPics(fit(S).id).hair }); else if (real) Object.assign(u, { uFx: body.userData.u.uFx, uLashT: { value: pic('lash') } });
  const m = std('st-hair' + (people ? 'folk' : real ? 'real' : '') + quality(), { side: THREE.DoubleSide, alphaToCoverage: true, ...(real ? { defines: { STANDARD: '', PHOTO: '', ...(people ? { FOLK: '' } : {}) } } : {}) }); return hairHooks(m, u);
}
