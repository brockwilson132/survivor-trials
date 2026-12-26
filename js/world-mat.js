// World materials. Also swaps the stock fog for one with drifting ground mist and sun glow, so every fogged material in the scene matches.
import * as THREE from 'three';
import { surfaceArrays, leafAtlas, decalAtlas } from './world-tex.js';
// Shared by reference with every material: plain typed arrays are never cloned by three.
export const FOG = { layer: { value: new Float32Array([0, .3, 0, 0]) }, sun: { value: new Float32Array([0, 1, 0, 0]) }, glow: { value: new Float32Array([1, 1, 1, 1e4]) } }; // layer: base y, falloff, amount, time. sun: direction, strength. glow: colour, and the height above which the killing cold hangs as a white wall (js/frost.js)
export const U = { env: { value: new Float32Array([0, 0, 0, .2]) }, sky: { value: new Float32Array([.5, .6, .6, 1]) }, snow: { value: new Float32Array([0, 0, -32, 0]) } }; // env: water y, wetness, time, wind. sky: sheen colour, sun back-light. snow: how much lies on everything, then the frozen lake: x, z, radius
export const FOG_GLSL = /* glsl */`
vec3 mistFog(vec3 c, vec3 off, float dist, float dens, vec3 base){
  vec3 d = off / max(dist, .001); float f = 1. - exp(-dens * dens * dist * dist);
  float k = fogLayer.y * d.y, h = cameraPosition.y - fogLayer.x, w = .72 + .28 * sin((cameraPosition.x + off.x) * .07 + fogLayer.w * .11) * sin((cameraPosition.z + off.z) * .06 - fogLayer.w * .08);
  float m = fogLayer.z * w * exp(-fogLayer.y * max(h, 0.)) * (abs(k) > .0004 ? (1. - exp(-clamp(k * dist, -12., 40.))) / k : dist);
  f = 1. - (1. - f) * exp(-min(m, 9.));
  if (fogGlow.w < 9e3) { float L = fogGlow.w + sin((cameraPosition.x + off.x) * .06 + fogLayer.w * .05) * .7, a = cameraPosition.y, b = a + off.y, lo = min(a, b), hi = max(a, b), k2 = lo >= L ? 1. : clamp((hi - L) / max(hi - lo, .0001), 0., 1.), w2 = 1. - exp(-dist * k2 * (a > L ? .16 : .075)); base = mix(base, base * .55 + vec3(.40, .43, .47) * max(base.b, .25) * 1.2, w2); f = max(f, w2); }
  float s = max(dot(d, fogSun.xyz), 0.);
  return mix(c, base + fogGlow.rgb * (pow(s, 6.) * .45 + pow(s, 40.) * .55) * fogSun.w, f);
}`;
export function patchFog() {
  const C = THREE.ShaderChunk; if (C._mist) return; C._mist = '1';
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogOff;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vFogOff = vec3(dot(viewMatrix[0].xyz, mvPosition.xyz), dot(viewMatrix[1].xyz, mvPosition.xyz), dot(viewMatrix[2].xyz, mvPosition.xyz));\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogOff; uniform vec4 fogLayer; uniform vec4 fogSun; uniform vec4 fogGlow;\n#ifdef FOG_EXP2\n uniform float fogDensity;\n#else\n uniform float fogNear; uniform float fogFar;\n#endif\n' + FOG_GLSL + '\n#endif';
  C.fog_fragment = '#ifdef USE_FOG\n#ifdef FOG_EXP2\n gl_FragColor.rgb = mistFog(gl_FragColor.rgb, vFogOff, length(vFogOff), fogDensity, fogColor);\n#else\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));\n#endif\n#endif';
  const add = u => { u.fogLayer = FOG.layer; u.fogSun = FOG.sun; u.fogGlow = FOG.glow; }; add(THREE.UniformsLib.fog); for (const k in THREE.ShaderLib) if (THREE.ShaderLib[k].uniforms.fogColor) add(THREE.ShaderLib[k].uniforms);
}
export function materials(renderer) {
  const arr = surfaceArrays(renderer), leaf = leafAtlas(renderer), decal = decalAtlas(renderer), own = { tMap: { value: arr.map }, tNor: { value: arr.normal }, env: U.env, skyC: U.sky };
  const PARS = /* glsl */`uniform sampler2DArray tMap; uniform sampler2DArray tNor; uniform vec4 env; uniform vec4 skyC; varying vec3 vWp; varying vec2 vTuv; float gWet = 0.; vec2 gN = vec2(0.);
    vec3 bump(vec3 n, vec3 p, vec2 uv, vec2 b){ vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, n), c = cross(n, q0), T = a * s0.x + c * s1.x, B = a * s0.y + c * s1.y; float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-9)); return normalize(n + (T * b.x + B * b.y) * k * 1.15); }`;
  const NORMAL = 'normal = bump(normal, -vViewPosition, vTuv, gN);', SPEC = 'float specularStrength = .03 + gWet * .3;';
  const SHEEN = '#include <lights_fragment_end>\n { float fr = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 4.); vec3 wn = normalize((vec4(normal, 0.) * viewMatrix).xyz); reflectedLight.indirectSpecular += skyC.rgb * gWet * (.02 + .27 * fr) * saturate(.55 + wn.y * .6); }';
  const patch = (m, vert, frag, extra, key) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, own, extra); vert(s); frag(s); }; m.customProgramCacheKey = () => key; return m; };
  const WPOS = 'vec4 wp4 = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n wp4 = instanceMatrix * wp4;\n#endif\n vWp = (modelMatrix * wp4).xyz;';
  const surfFrag = s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS + 'varying vec3 vSurf; flat varying float vLayer;')
      .replace('#include <color_fragment>', /* glsl */`vec4 a = texture(tMap, vec3(vTuv, vLayer)); vec4 ms = texture(tMap, vec3(vTuv * 1.6, 1.)); vec2 nb = texture(tNor, vec3(vTuv, vLayer)).xy * 2. - 1.;
        float mk = smoothstep(.0, .32, vSurf.x + ms.a * .55 - a.a * .28 - .42); float mac = texture(tMap, vec3(vTuv * .13 + .31, 3.)).a; vec3 tint = vColor.rgb * (1.02 + mac * 1.1); diffuseColor.rgb = mix(a.rgb, ms.rgb, mk) * tint; gN = nb * (1. - mk * .55);
        float edge = vWp.y - env.x, low = smoothstep(1.1, .12, edge + (a.a - .5) * .5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.5, .56, .42), low * .8);
        float pud = vSurf.z * smoothstep(.4, .52, texture(tMap, vec3(vTuv * .23 + .7, 3.)).a * 1.25 + env.y * .1 - .12); gN *= 1. - pud * .92; diffuseColor.rgb *= 1. - pud * .35; gWet = clamp(max(max(low, pud * 1.15), env.y * (.45 + a.a * .4)), 0., 1.6) * (1. - mk * .6); diffuseColor.rgb *= 1. - gWet * .32; totalEmissiveRadiance += vSurf.y * vColor.rgb * 1.5;`)
      .replace('#include <specularmap_fragment>', SPEC).replace('#include <normal_fragment_maps>', NORMAL).replace('#include <lights_fragment_end>', SHEEN); };
  const surfVert = pre => s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec3 vSurf; flat varying float vLayer; varying vec3 vWp; varying vec2 vTuv;' + (pre?.head || '')).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vSurf = surf.yzw / 64.; vLayer = surf.x; vTuv = uv;' + (pre?.body || '')).replace('#include <begin_vertex>', pre?.pos || '#include <begin_vertex>').replace('#include <project_vertex>', '#include <project_vertex>\n' + WPOS); };
  const phong = () => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x6a6f6c });
  const surface = patch(phong(), surfVert(), surfFrag, {}, 'st-surface');
  // Terrain: weights in surf = mud, rock, moss, occlusion
  const terrain = patch(phong(), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec4 vSurf; varying vec3 vWp; varying vec2 vTuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = surf; vTuv = position.xz * .42;').replace('#include <project_vertex>', '#include <project_vertex>\n' + WPOS); },
    s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS + 'varying vec4 vSurf;')
      .replace('#include <color_fragment>', /* glsl */`vec4 f = texture(tMap, vec3(vTuv, 2.)), md = texture(tMap, vec3(vTuv * .8, 3.)), ms = texture(tMap, vec3(vTuv * 1.3, 1.)); vec2 ruv = vec2(vWp.x + vWp.z, vWp.y * 1.1) * .22; vec4 rk = texture(tMap, vec3(ruv, 7.));
        float big = texture(tMap, vec3(vTuv * .09, 1.)).a, edge = vWp.y - env.x, low = smoothstep(.42, -.02, edge + (f.a - .5) * .4);
        float wm = smoothstep(.25, .6, max(vSurf.x, low * .62) + (md.a - f.a) * .45), wr = smoothstep(.3, .6, vSurf.y + (rk.a - .5) * .4), wo = smoothstep(.35, .75, vSurf.z + (big - .5) * 1.1 + (ms.a - f.a) * .5) * (1. - low);
        vec3 c = mix(f.rgb * (.8 + big * .7), md.rgb * vec3(.92, .82, .7), wm); c = mix(c, ms.rgb * .9, wo * (1. - wm * .7)); c = mix(c, rk.rgb, wr); diffuseColor.rgb = c * vColor.rgb * 1.5 * vSurf.w;
        gN = (texture(tNor, vec3(vTuv, 2.)).xy * 2. - 1.) * (1. - wm * .6) * (1. - wr) * (1. - low * .5); gWet = clamp(max(low, env.y * (.25 + wm * .75) * (1.1 - f.a * .6)) + wm * .16, 0., 1.) * (1. - wo * .6); diffuseColor.rgb *= 1. - gWet * .55;`)
      .replace('#include <specularmap_fragment>', 'float specularStrength = .02 + gWet * .15;').replace('#include <normal_fragment_maps>', NORMAL).replace('#include <lights_fragment_end>', SHEEN); }, {}, 'st-terrain');
  // Leaves: bent normals, wind in the vertex shader, light through the back of the needles
  const SWAY = 'float ph = leaf.y * .35 + env.z * (1.1 + fract(leaf.y) * .5); float am = leaf.x * (.06 + env.w * .42); transformed += vec3(sin(ph) * am, sin(ph * 1.7 + position.y) * am * .45, cos(ph * .8) * am * .7);';
  const leaves = (key, inst) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: leaf, alphaTest: .42, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, own);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 leaf; uniform vec4 env; varying float vHt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY).replace('#include <project_vertex>', '#include <project_vertex>\n' + WPOS.replace('vWp = ', 'vHt = ').replace('.xyz;', '.y;'));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 env; uniform vec4 skyC; varying float vHt;')
        .replace('#include <map_fragment>', 'vec4 tx = texture2D(map, vMapUv); vec2 dx = dFdx(vMapUv) * 1024., dy = dFdy(vMapUv) * 1024.; float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))); tx.a *= 1. + lod * .17; diffuseColor *= tx;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb * 1.5 * (1. - env.y * .22) * mix(1., .6, smoothstep(.5, -.1, vHt - env.x));').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n { float bk = pow(saturate(dot(-normalize(vViewPosition), directionalLights[0].direction)), 5.); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.2, 1.15, .6) * directionalLights[0].color * (.03 + bk * .34) * skyC.w; }\n#endif'); }; m.customProgramCacheKey = () => key; return m; };
  // Bridges: shape comes from uniforms, so sway, load and falling cost nothing on the CPU. Position holds side, up, along offsets.
  const NB = 24, bu = { bA: { value: new Float32Array(NB * 4) }, bB: { value: new Float32Array(NB * 4) }, bS: { value: new Float32Array(NB * 4) }, bL: { value: new Float32Array(NB * 4) } };
  const BHEAD = `attribute vec2 bridge; uniform vec4 bA[${NB}], bB[${NB}], bS[${NB}], bL[${NB}]; vec3 brF, brS, brP;
    vec3 brAt(vec3 a, vec3 b, float t, vec4 s, vec4 l, float sag, vec3 sd){ float q = 4. * t * (1. - t), d = abs(t - l.x) * 6.; vec3 p = mix(a, b, t); p.y -= sag * q - s.y * q + l.y * max(0., 1. - d * .34) * q; p.y += l.z * sin(t * 12.566) * q; return p + sd * s.x * q; }
    void brFrame(){ int i = int(bridge.x + .5); vec3 a = bA[i].xyz, b = bB[i].xyz; float sag = bA[i].w, t = bridge.y; vec4 s = bS[i], l = bL[i]; vec3 dir = normalize(vec3(b.x - a.x, 0., b.z - a.z)); vec3 sd = vec3(-dir.z, 0., dir.x);
      vec3 p = brAt(a, b, t, s, l, sag, sd), p2 = brAt(a, b, t + .02, s, l, sag, sd); vec3 f = normalize(p2 - p); if (s.w > 0.) { float L = length(b - a), e = s.z < 0. ? 1. : 0.; vec3 o = e > .5 ? b : a, h = e > .5 ? -dir : dir; float th = abs(s.z), u = e > .5 ? 1. - t : t; vec3 hd = h * cos(th) - vec3(0., 1., 0.) * sin(th); vec3 hp = o + hd * u * L + h * (.12 + sin(u * 9. + th * 5.) * .22 * u * (1.6 - th)); p = mix(p, hp, s.w); f = normalize(mix(f, e > .5 ? -hd : hd, s.w)); }
      float tw = s.x * .16 * 4. * t * (1. - t); vec3 up = normalize(cross(sd, f)); if (s.w > .5) up = normalize(cross(sd, f)); brF = f; brS = normalize(sd + up * tw); brP = p; }`;
  const bridge = patch(phong(), surfVert({ head: BHEAD, body: '\n brFrame(); vec3 brU = cross(brS, brF); objectNormal = -brS * normal.x + brU * normal.y + brF * normal.z;', pos: 'vec3 brUp = mix(vec3(0., 1., 0.), cross(brS, brF), bS[int(bridge.x + .5)].w); vec3 transformed = brP - brS * position.x + brUp * position.y + brF * position.z;' }), surfFrag, bu, 'st-bridge'); bridge.side = THREE.DoubleSide;
  const decals = new THREE.MeshPhongMaterial({ map: decal, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, shininess: 80, specular: 0x3a3a3a, color: 0x9c8484 });
  decals.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell; varying float vAge;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = uv * .5 + floor(cell.x + .001) * vec2(.5, 0.) + vec2(0., 0.); vMapUv.y = uv.y * .5 + step(1.5, cell.x) * .5; vMapUv.x = uv.x * .5 + mod(floor(cell.x + .1), 2.) * .5; vAge = cell.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAge;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vAge;'); }; decals.customProgramCacheKey = () => 'st-decal';
  return { surface, terrain, leaf: leaves('st-leaf'), fern: leaves('st-fern'), bridge, bridgeU: bu, decals, NB, tex: [arr.map, arr.normal, leaf, decal] };
}
