// Look: the water surface. waterMaterial(uni, mats, { high }) takes the uniforms of the old surface in water.js (surge, chop, sunDir, sunCol, light, fog)
// so waves, surges and rings still line up with it. Four texture reads: ground and flow, two ripple phases, and the mirror (high) or a painted tree line (low).
// createMirror(...) draws sky and tree cards seen from under the water into 640 x 512, every other frame. Colours there are display colours, like the sky dome's.
import * as THREE from 'three';
import { FOG, FOG_GLSL } from './world-mat.js';
import { LOOK } from './look-mat.js';
import { createFlow } from './look-flow.js';
const SURF = /* glsl */`uniform vec4 surge, chop;
  float lvl(float z){ float p = clamp((surge.z - (z + 118.) / 248. * .36) / .64, 0., 1.); p = p*p*p*(p*(p*6.-15.)+10.); return mix(surge.x, surge.y, p); }
  float wav(vec2 q){ float t = chop.x; return chop.y * (sin(q.x*.31 + t*1.1) * .4 + sin(q.y*.27 - t*1.35 + q.x*.12) * .5 + sin(q.x*.71 - q.y*.53 + t*1.9) * .22); }`;
export const WATER = { land: { value: null }, mir: { value: null }, mirVP: { value: new THREE.Matrix4() }, mirOn: { value: 0 }, zen: { value: new THREE.Color() }, /** 1 over a clear salt lake, 0 for brown floodwater */ salt: { value: 0 } };
export function waterMaterial(old, mats, { high = true } = {}) {
  const uni = { ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), fogLayer: FOG.layer, fogSun: FOG.sun, fogGlow: FOG.glow, surge: old.surge, chop: old.chop, sunDir: old.sunDir, sunCol: old.sunCol, light: old.light, rip: { value: mats.ripple }, tree: { value: mats.treeline }, ...WATER };
  return new THREE.ShaderMaterial({ fog: true, transparent: true, side: THREE.DoubleSide, uniforms: uni,
    vertexShader: `${SURF}\n#include <fog_pars_vertex>\n varying vec3 wp; ${high ? 'uniform mat4 mirVP; varying vec4 mq;' : ''} void main(){ vec3 p = position; p.y = lvl(p.z) + wav(p.xz); wp = p; ${high ? 'mq = mirVP * vec4(p, 1.);' : ''} vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n }`,
    fragmentShader: /* glsl */`${SURF}\n#include <common>\n#include <fog_pars_fragment>\n uniform sampler2D land, rip${high ? ', mir' : ', tree'}; uniform float salt; uniform vec3 sunDir, sunCol, zen; uniform vec4 light; varying vec3 wp; ${high ? 'uniform float mirOn; varying vec4 mq;' : ''}
      vec3 tone(vec3 c){ c *= .8; return pow(clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.), vec3(.4545)); }
      void main(){
        float t = chop.x, turb = surge.w; vec3 E = cameraPosition - wp; float dist = length(E); vec3 V = E / dist; vec4 ld = texture2D(land, vec2((wp.x + 131.25) / 262.5, (wp.z + 131.25) / 262.5)); float depth = wp.y - ld.z;
        // Two copies of the ripples ride the current and swap while the other is hidden
        vec2 fl = ld.xy * (.55 + turb * 1.6) + vec2(.02, .05); float sp = length(fl), p1 = fract(t * .13), p2 = fract(t * .13 + .5), w = abs(p1 * 2. - 1.); vec2 q = wp.xz * .115;
        vec4 a = texture2D(rip, q - fl * (p1 - .5) * .85), b = texture2D(rip, q * 1.13 - fl * (p2 - .5) * .96 + .37), m = mix(a, b, w); float foamN = max(a.b * (1. - w), b.b * w) + .25 * min(a.b, b.b);
        vec2 sl = (m.xy * 2. - 1.) * (.12 + sp * .26 + turb * .5 + chop.z * .06);
        ${high ? `if (chop.z > .02 && dist < 22.) { for (int i = 0; i < 2; i++) { vec2 g = wp.xz * (i == 0 ? 2.3 : 3.7), id = floor(g), fr = fract(g) - .5; float h = fract(sin(dot(id, vec2(12.9, 78.2)) + float(i)) * 43758.5), age = fract(t * 1.25 + h); vec2 d = fr - (vec2(fract(h * 17.), fract(h * 31.)) - .5) * .5; float r = length(d), k = (r - age * .46) * 24.; sl += d / max(r, .01) * sin(k) * exp(-k * k * .13) * (1. - age) * .75 * step(fract(h * 7. + floor(t * 1.25 + h) * .37), chop.z) * (1. - dist / 22.); } }` : ''}
        sl /= 1. + dist * .03; vec3 N = normalize(vec3(-sl.x, 1., -sl.y)); bool below = !gl_FrontFacing || cameraPosition.y < wp.y - .02; float edge = smoothstep(0., .5, depth), deep = 1. - exp(-max(depth, 0.) * .75);
        vec3 lit = light.rgb, murk = mix(vec3(.075, .070, .038), vec3(.012, .026, .021), deep) * lit; murk = mix(murk, mix(vec3(.11, .30, .27), vec3(.010, .115, .135), deep) * lit, salt); murk = mix(murk, vec3(.15, .125, .085) * lit, clamp(turb * .8, 0., 1.)); murk += vec3(.10, .12, .05) * sunCol * .10 * (1. - deep) * max(sunDir.y, 0.);
        if (below) { float up = saturate(-V.y); gl_FragColor = vec4(tone(murk * (1.4 + 3. * pow(up, 1.5))) + zen * .5 * pow(up, 5.) * (.7 + m.x * .6), .96); }
        else { float fr = .03 + .97 * pow(1. - saturate(dot(N, V)), 3.6); /* gentler than real water, so a standing player sees the reflection at their feet */ vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 sky;
          ${high ? `vec2 uv = mq.xy / mq.w * .5 + .5 + vec2(N.x, N.z * .6) * (.10 + .16 / (1. + dist * .12)); vec4 mr = texture2D(mir, clamp(uv, .004, .996)); vec3 grad = mix(fogColor, zen, smoothstep(.05, .75, R.y)); vec2 e2 = smoothstep(.5, .42, abs(uv - .5)); sky = mix(grad, mr.rgb, e2.x * e2.y * mirOn);`
      : `vec3 Rs = reflect(-V, normalize(vec3(N.x * .4, 1., N.z * .4))); float az = atan(Rs.x, Rs.z) * .477 + (wp.x * Rs.z - wp.z * Rs.x) * .0035; vec4 tr = texture2D(tree, vec2(az, clamp(abs(Rs.y) * 1.5, .02, .98))); sky = mix(fogColor, zen, smoothstep(.05, .75, R.y)); sky = mix(sky, fogColor * .62, tr.g * .8); sky = mix(sky, fogColor * vec3(.24, .29, .25), tr.r);`}
          float s2 = max(dot(R, sunDir), 0.); vec3 col = mix(tone(murk), sky, saturate(fr * 1.12 + .03)); vec3 Hh = normalize(V + sunDir); col += tone(sunCol * (pow(saturate(dot(N, Hh)), 420.) * 5. + pow(s2, 24.) * .035)) * (1. - turb * .5);
          // Foam: a broken line that laps at the bank, streaks where the current is quick, and white water in a surge
          float lap = smoothstep(.075, .0, depth - .012 + sin(t * .8 + wp.x * .5 + wp.z * .35) * .025 + (m.a - .5) * .09), quick = smoothstep(.75, 1.5, sp) * .55, fo = lap * smoothstep(.55, .95, foamN + lap * .08) * .45 + quick * smoothstep(.62, .95, foamN) + turb * .55 * smoothstep(.78, 1.2, foamN * (.75 + .5 * smoothstep(.2, .9, sin(wp.x * .13 + ld.x * 3. + t * .2) * sin(wp.z * .09 - t * .35))) + m.a * .25); fo = saturate(fo);
          float al = 1. - exp(-max(depth, 0.) * mix(2.1, .95, salt)); al = max(al, fr * smoothstep(0., .04, depth) * 1.1); col = mix(col, tone(mix(vec3(.46, .45, .39), vec3(.40, .35, .26), turb) * lit * .9 + sunCol * .08), fo * .9); al = max(al, fo * .9) * smoothstep(-.01, .02, depth); gl_FragColor = vec4(col, saturate(al)); }
        #include <fog_fragment>
      }` });
}
/** The flow map for the shader. set(world) at the start of a match, update(level) each frame: a changed water level is solved again over about 90 frames. */
export function createFlowMap(getGround) {
  const n = 105, step = 2.5, half = 130, H = new Float32Array(n * n), half16 = new Uint16Array(n * n * 4), tex = new THREE.DataTexture(half16, n, n, THREE.RGBAFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; WATER.land.value = tex; let job = null, at = 0, last = null;
  const put = o => { for (let i = 0; i < o.length; i++) half16[i] = THREE.DataUtils.toHalfFloat(o[i]); tex.needsUpdate = true; last = o; };
  const read = () => { for (let i = 0; i < H.length; i++) H[i] = getGround(i % n * step - half, (i / n | 0) * step - half); };
  return { tex, start(level = 0) { read(); at = level; job = createFlow(H, n, step, half, level); }, set(level = 0) { read(); job = createFlow(H, n, step, half, level); job.step(1e9); put(job.out); job = null; at = level; }, update(level) { if (!job && Math.abs(level - at) > 1.2) { at = level; job = createFlow(H, n, step, half, level); } if (job && job.step(2)) { put(job.out); job = null; } },
    /** Current at a point, for floating things. */ at(x, z, o) { const u = Math.max(0, Math.min(n - 1, Math.round((x + half) / step))), v = Math.max(0, Math.min(n - 1, Math.round((z + half) / step))), k = (v * n + u) * 4; o.x = last ? last[k] : 0; o.z = last ? last[k + 1] : 0; return last ? last[k + 3] : 0; } };
}
export const MIRROR_FOG = { value: new THREE.Color() };
export function createMirror(G, trees, dome) {
  const rt = new THREE.WebGLRenderTarget(640, 512, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(104, 1.2, .3, 420), eye = new THREE.Vector3(), fwd = new THREE.Vector3(), R = G.renderer, sky = dome ? new THREE.Mesh(dome.geometry, dome.material) : null; if (sky) { sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky); } let cards = null, tick = 0; WATER.mir.value = rt.texture;
  const M = { rt, scene, cost: { calls: 0, tris: 0 }, place() { if (cards) { scene.remove(cards); cards.geometry.dispose(); } cards = trees.mirror(); /* one material for good, so a new forest compiles nothing */ cards.name = 'mirror-trees'; scene.add(cards); }, off() { WATER.mirOn.value = 0; },
    render(level, force) { if (!force && tick++ & 1) return; eye.setFromMatrixPosition(G.camera.matrixWorld); if (eye.y < level + .05 || !cards) return M.off(); G.camera.getWorldDirection(fwd); // look the same way, but only a little up or down, so the horizon stays in the picture
      cam.position.set(eye.x, 2 * level - eye.y, eye.z); cam.up.set(0, 1, 0); const h = Math.hypot(fwd.x, fwd.z) || 1, py = Math.max(-.5, Math.min(.5, -fwd.y / Math.max(h, .2))); fwd.set(fwd.x / h, py + .25, fwd.z / h); cam.lookAt(fwd.add(cam.position)); cam.updateMatrixWorld(); LOOK.clip.value = level - .1;
      const was = R.getRenderTarget(), xr = R.xr.enabled, sh = R.shadowMap.needsUpdate, au = R.info.autoReset; R.shadowMap.needsUpdate = false; R.xr.enabled = false; R.setRenderTarget(rt); R.info.autoReset = false; const c0 = R.info.render.calls, t0 = R.info.render.triangles; R.clear(); R.render(scene, cam); M.cost.calls = R.info.render.calls - c0; M.cost.tris = R.info.render.triangles - t0; R.info.autoReset = au; R.setRenderTarget(was); R.xr.enabled = xr; R.shadowMap.needsUpdate = sh; WATER.mirVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); WATER.mirOn.value = 1; } }; return M;
}
export { FOG_GLSL };
