// A field of standing wheat, for the arenas whose start says where one grows (world-open.js, start.wheat). One instanced draw: wide tufts over the whole field, and between them narrow ones round the player.
// The stalks move with the wind, lean away from people and lie burnt where fire fell or the smoke has come down to them.
import * as THREE from 'three';
import { FOG } from './world-mat.js';
import { LOOK } from './look-mat.js';
import { noise } from './world-util.js';
const WIDE = 2500, CLOSE = 1700, NEAR = 13, STEP_W = 1.32, STEP_N = .62, SPOTS = 12, FOLK = 8, HIGH = 1.42;
const picture = () => { const W = 256, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.clearRect(0, 0, W, H); g.lineCap = 'round';
  for (let i = 0; i < 74; i++) { const x = 6 + r() * (W - 12), top = 14 + r() * 50 + Math.abs(x / W * 2 - 1) ** 2 * 84, lean = (r() - .5) * 26, back = i < 40, k = (back ? .52 : .78) + r() * .24, col = (a, b, d) => `rgb(${a * k | 0},${b * k | 0},${d * k | 0})`, tx = Math.max(8, Math.min(W - 8, x + lean)); g.strokeStyle = col(206, 176, 104); g.lineWidth = 2.1; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x, H * .5, tx, top + 22); g.stroke(); if (r() < .6) { const y = H * (.45 + r() * .35), d = r() < .5 ? -1 : 1; g.strokeStyle = col(188, 164, 96); g.lineWidth = 3; g.beginPath(); g.moveTo(x + lean * .2, y + 26); g.quadraticCurveTo(x + d * 8, y - 8, x + d * (16 + r() * 10), y + 12); g.stroke(); }
    g.fillStyle = col(232, 194, 112); for (let j = 0; j < 7; j++) for (const d of [-1, 1]) { g.beginPath(); g.ellipse(tx + d * 1.7 + lean * .03 * j, top + 24 - j * 4, 1.7, 4.4, d * .45, 0, 7); g.fill(); } g.strokeStyle = col(238, 210, 140); g.lineWidth = .8; for (let j = -1; j < 2; j++) { g.beginPath(); g.moveTo(tx, top + 4); g.lineTo(tx + j * 3 + lean * .1, Math.max(1, top - 13)); g.stroke(); } }
  // The empty parts take the color of the straw, so the edges do not go dark far away
  const d = g.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 200) { const a = p[i + 3] / 255; p[i] = p[i] * a + 168 * (1 - a); p[i + 1] = p[i + 1] * a + 138 * (1 - a); p[i + 2] = p[i + 2] * a + 80 * (1 - a); } const t = new THREE.DataTexture(new Uint8Array(p.buffer.slice(0)), W, H); t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
export function createWheat(G) {
  const group = new THREE.Group(); group.name = 'look-wheat'; let mesh = null, at = null, look = null, field = null, wide = 0; const eye0 = new THREE.Vector3(1e9, 0, 0), spots = new Float32Array(SPOTS * 4), folk = new Float32Array(FOLK * 4), wind = new Float32Array(4); let sn = 0;
  const hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return h - Math.floor(h); }, inside = (x, z) => Math.hypot((x - field.x) / field.a, (z - field.z) / field.b) + (noise(x * .11 + field.ox, z * .11 + 3) - .5) * field.k; // the same edge as the ground's (world-horn.js, wheat)
  function make() { const geo = new THREE.InstancedBufferGeometry(), P = [], U = [], I = []; for (let k = 0; k < 2; k++) { const f = P.length / 3, x = k ? 0 : .5, z = k ? .5 : 0; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(s * x, y, s * z); U.push(s * .5 + .5, y); } I.push(f, f + 1, f + 2, f, f + 2, f + 3); } geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); at = new THREE.InstancedBufferAttribute(new Float32Array((WIDE + CLOSE) * 4), 4); look = new THREE.InstancedBufferAttribute(new Float32Array((WIDE + CLOSE) * 4), 4); geo.setAttribute('at', at); geo.setAttribute('look', look); geo.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({ fog: true, alphaToCoverage: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), t: { value: picture() }, lookSun: LOOK.sun, lookAmb: LOOK.amb, lookGnd: LOOK.gnd, lookDir: LOOK.dir, wind: { value: wind }, spots: { value: spots }, folk: { value: folk }, fogLayer: FOG.layer, fogSun: FOG.sun, fogGlow: FOG.glow },
      vertexShader: /* glsl */`#include <fog_pars_vertex>
        attribute vec4 at, look; uniform vec4 wind, spots[${SPOTS}], folk[${FOLK}]; varying vec2 q; varying vec3 k; varying vec3 vw; /* wind: time, strength, height of the smoke, 0 */
        void main(){ float c = cos(look.x), s = sin(look.x), burnt = 1. - smoothstep(0., .6, wind.z - at.y); for (int i = 0; i < ${SPOTS}; i++) burnt = max(burnt, 1. - smoothstep(spots[i].z * .7, spots[i].z + .01, distance(at.xz, spots[i].xy)));
          float h = look.z * (1. - burnt * .8), up = position.y * position.y; vec3 p = vec3(position.x * c + position.z * s, position.y, position.z * c - position.x * s); p.xz *= at.w; p.y *= h; p += at.xyz;
          float g = sin(p.x * .22 + p.z * .13 - wind.x * 1.7) * .5 + sin(p.x * .9 - p.z * .7 + wind.x * 3.1 + look.x) * .2; p.xz += vec2(.8, .5) * (g + .35) * up * wind.y * h * .34;
          for (int i = 0; i < ${FOLK}; i++) { vec2 d = p.xz - folk[i].xy; float l = length(d), w = (1. - smoothstep(.15, .85, l)) * step(abs(at.y - folk[i].z), 2.) * position.y; p.xz += d / max(l, .05) * w * .5; p.y -= w * .5 * h; }
          q = uv; k = vec3(look.w, burnt, position.y); vw = p - cameraPosition; vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`#include <common>
        #include <fog_pars_fragment>
        uniform sampler2D t; uniform vec4 lookSun, lookAmb, lookGnd, lookDir; varying vec2 q; varying vec3 k; varying vec3 vw;
        void main(){ vec4 a = texture2D(t, q); vec2 d = fwidth(q) * 256.; float lod = max(0., log2(max(d.x, d.y))); a.a *= 1. + lod * .30; a.a = smoothstep(.36, .36 + max(fwidth(a.a), .08), a.a); if (a.a < .06) discard;
          float back = pow(max(dot(normalize(vw), lookDir.xyz), 0.), 3.); vec3 base = a.rgb * a.rgb * k.x * vec3(.46, .39, .27); base = mix(base, vec3(.018, .015, .013), k.y * .92); float low = .30 + .70 * k.z; vec3 c = base * (lookSun.rgb * (.50 + .30 * lookDir.y + back * .7) * low * low + mix(lookGnd.rgb, lookAmb.rgb, .4 + .5 * k.z) * low) * .3183; gl_FragColor = vec4(c, a.a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }` });
    mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; group.add(mesh); }
  const put = (i, x, z, w, h) => { at.setXYZW(i, x, G.world.height(x, z) - .04, z, w); look.setXYZW(i, hash(x, z) * 3.1416, 0, h, .84 + .30 * hash(z, x)); };
  return { group, get count() { return mesh?.visible ? mesh.geometry.instanceCount : 0; },
    /** Read the ground that is standing: sow the wide tufts once. */
    place(w) { field = w?.start?.wheat || null; spots.fill(0); for (let i = 0; i < SPOTS; i++) spots[i * 4] = 1e5; sn = 0; eye0.x = 1e9; if (!field) { if (mesh) mesh.visible = false; return; } if (!mesh) make(); mesh.visible = true; let n = 0; const s = STEP_W; for (let j = Math.floor((field.z - field.b * 1.1) / s); j * s < field.z + field.b * 1.1; j++) for (let i = Math.floor((field.x - field.a * 1.1) / s); i * s < field.x + field.a * 1.1 && n < WIDE; i++) { const x = (i + (hash(i, j) - .5) * .9) * s, z = (j + (hash(j, i + 9) - .5) * .9) * s, e = inside(x, z); if (e > 1) continue; put(n++, x, z, 1.75, HIGH * (.86 + .24 * hash(i + 3, j)) * (e > .95 ? .8 : 1)); } wide = n; mesh.geometry.instanceCount = n; at.needsUpdate = look.needsUpdate = true; },
    /** A patch burns down. */
    burn(p, r = 2.6) { if (!field || inside(p.x, p.z) > 1.1) return; const i = sn++ % SPOTS * 4; spots[i] = p.x; spots[i + 1] = p.z; spots[i + 2] = r; },
    update(eye, dt) { if (!field || !mesh) return; const far = eye.x > 500; mesh.visible = !far; if (far) return; wind[0] += dt; wind[1] = .25 + (G.weather?.wind ?? .3); wind[2] = Math.min(1e4, G.frost?.level ?? 1e4);
      let f = 0; for (const a of G.match?.actors || []) { if (f >= FOLK || !a.pos) continue; if ((a.pos.x - eye.x) ** 2 + (a.pos.z - eye.z) ** 2 < 420) { folk[f * 4] = a.pos.x; folk[f * 4 + 1] = a.pos.z; folk[f * 4 + 2] = a.pos.y; f++; } } for (; f < FOLK; f++) folk[f * 4] = 1e5;
      if ((eye.x - eye0.x) ** 2 + (eye.z - eye0.z) ** 2 < 2.2) return; eye0.copy(eye); let n = wide; const s = STEP_N; if (Math.hypot((eye.x - field.x) / (field.a + NEAR + 3), (eye.z - field.z) / (field.b + NEAR + 3)) < 1) for (let j = Math.floor((eye.z - NEAR) / s); j * s < eye.z + NEAR; j++) for (let i = Math.floor((eye.x - NEAR) / s); i * s < eye.x + NEAR && n < WIDE + CLOSE; i++) { const x = (i + (hash(i, j + 5) - .5) * .9) * s, z = (j + (hash(j + 7, i) - .5) * .9) * s, d = Math.hypot(x - eye.x, z - eye.z); if (d > NEAR || inside(x, z) > .99) continue; put(n++, x, z, .82, HIGH * (.80 + .26 * hash(i, j)) * Math.min(1, (NEAR - d) / 3 + .25)); }
      mesh.geometry.instanceCount = n; at.needsUpdate = look.needsUpdate = true; } };
}
