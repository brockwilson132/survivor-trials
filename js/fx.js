// Short-lived things in the air: blood, sparks, smoke, fire, leaves. One draw call for all of it, one fixed pool, nothing allocated per frame.
import * as THREE from 'three';
import { noiseTex } from './bodies-shade.js';
const N = 640, T = { blood: 0, mist: 1, spark: 2, smoke: 3, flame: 4, leaf: 5, ember: 6, halo: 7 }, { random: R, min, max, sin, cos, PI, sqrt } = Math;
export function create(G) {
  const p = new Float32Array(N * 3), v = new Float32Array(N * 3), life = new Float32Array(N), full = new Float32Array(N), size = new Float32Array(N), grow = new Float32Array(N), kind = new Uint8Array(N), rot = new Float32Array(N), spin = new Float32Array(N), seed = new Float32Array(N), floorY = new Float32Array(N);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aV = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aK = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), fires = [], halos = []; let head = 0, live = 0, mesh; const t = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), sky = new THREE.Color(), idx = new Uint16Array(N), wind = new THREE.Vector3(); let decals = 0;
  for (const a of [aP, aV, aK]) a.setUsage(THREE.DynamicDrawUsage);
  const add = (k, x, y, z, vx, vy, vz, l, s, g = 0) => { let i = -1; for (let n = 0; n < 12; n++) { const j = (head + n) % N; if (life[j] <= 0) { i = j; break; } } if (i < 0) i = head; head = (i + 1) % N; p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; v[i * 3] = vx; v[i * 3 + 1] = vy; v[i * 3 + 2] = vz; life[i] = full[i] = l; size[i] = s; grow[i] = g; kind[i] = k; rot[i] = R() * 6.28; spin[i] = (R() - .5) * (k === T.leaf ? 7 : 1); seed[i] = R(); floorY[i] = -999; return i; };
  const ground = (x, y, z) => { const w = G.world, g = w ? (w.ground ? w.ground(x, y, z) : w.height?.(x, z)) : 0; return g > -500 ? g : -999; };
  const X = q => q.pos || q;
  const api = {
    /** Spray from a wound, along dir. amount 0..1. */
    blood(point, dir, amount = .5) { const g = G.settings.gore ?? 1; if (!g) return; point = X(point); const a = min(1.2, amount) * g, n = 5 + a * 34 | 0, gy = ground(point.x, point.y + .1, point.z), dx = dir?.x || 0, dy = dir?.y || 0, dz = dir?.z || 0; for (let i = 0; i < n; i++) { const s = (.5 + R() * 2.6) * (.45 + a), w = .55 + R() * .5, k = add(T.blood, point.x, point.y, point.z, dx * s + (R() - .5) * w * 1.5, dy * s + R() * 1.3 * (.5 + a), dz * s + (R() - .5) * w * 1.5, .5 + R() * .7, .0035 + R() * R() * .011 * (.6 + a)); floorY[k] = gy; } for (let i = 0; i < 2 + a * 5; i++) add(T.mist, point.x, point.y, point.z, dx * .7 + (R() - .5) * .5, dy * .5 + R() * .3, dz * .7 + (R() - .5) * .5, .22 + R() * .25, .03 + .05 * a, .28); },
    /** One falling drop from an open wound. */
    drip(point, amount = .5) { if (!(G.settings.gore ?? 1)) return; const k = add(T.blood, point.x, point.y, point.z, (R() - .5) * .15, -.1, (R() - .5) * .15, 1.4, .004 + amount * .004); floorY[k] = ground(point.x, point.y, point.z); if (decals++ % 3) floorY[k] += 0; },
    spark(point) { point = X(point); for (let i = 0; i < 16; i++) { const a = R() * 6.28, s = 1.5 + R() * 4.5, k = add(T.spark, point.x, point.y, point.z, cos(a) * s * R(), .4 + R() * 3, sin(a) * s * R(), .14 + R() * .32, .0025 + R() * .0025); if (i < 3) floorY[k] = ground(point.x, point.y, point.z); } },
    smoke(point) { point = X(point); for (let i = 0; i < 5; i++) add(T.smoke, point.x + (R() - .5) * .12, point.y + R() * .1, point.z + (R() - .5) * .12, (R() - .5) * .2, .45 + R() * .4, (R() - .5) * .2, 2 + R() * 1.8, .10 + R() * .08, .26); },
    /** One puff of the column over a fire that can be seen above the trees. k 0..1 is how thick it is. */
    plume(point, k = .5) { point = X(point); const i = add(T.smoke, point.x + (R() - .5) * .3, point.y, point.z + (R() - .5) * .3, 0, 2.6, 0, 11 + R() * 4, .6 + k * .4, .34 + k * .14); floorY[i] = 2.4 + R() * .5; },
    leaves(point, n = 9) { point = X(point); const gy = ground(point.x, point.y, point.z); for (let i = 0; i < n; i++) { const k = add(T.leaf, point.x + (R() - .5) * .9, point.y + (R() - .5) * .5, point.z + (R() - .5) * .9, (R() - .5) * 1.2, .3 - R() * .6, (R() - .5) * 1.2, 3 + R() * 3, .022 + R() * .025); floorY[k] = gy; } },
    /** A burning thing. Move it through .pos, resize through .size, end it with stop(). Light comes from whoever owns the fire. */
    fire(point, size = .5) { const f = { pos: X(point).clone(), size, on: true, acc: 0, sm: 0, stop() { f.on = false; const i = fires.indexOf(f); if (i >= 0) fires.splice(i, 1); } }; fires.push(f); if (fires.length > 24) fires[0].stop(); return f; },
    /** A soft glow round a lamp or screen: move it through .pos, dim it through .power. cool 0 is firelight, 1 is white-blue. */
    halo(point, size = .3, cool = 0) { const h = { pos: X(point).clone(), size, cool, power: 1, stop() { const i = halos.indexOf(h); if (i >= 0) halos.splice(i, 1); } }; halos.push(h); if (halos.length > 24) halos[0].stop(); return h; },
    get live() { return live; }, fires,
    init() { const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('iP', aP); g.setAttribute('iV', aV); g.setAttribute('iK', aK); g.instanceCount = 0;
      const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uSky: { value: new THREE.Color(.6, .65, .7) } }]); u.uN = { value: noiseTex() };
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: u, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, side: THREE.DoubleSide,
        vertexShader: `attribute vec4 iP,iV,iK; varying vec2 vU; varying vec4 vK; varying float vS; #include <fog_pars_vertex>
          void main(){ vU=position.xy; vK=iK; vec4 mvPosition=viewMatrix*vec4(iP.xyz,1.); float k=iK.x; vec2 c=position.xy; vec3 vv=(viewMatrix*vec4(iV.xyz,0.)).xyz; vS=0.;
            if(k<.5||(k>1.5&&k<2.5)){ vec2 d=vv.xy; float l=length(d); d=l>.01?d/l:vec2(0.,1.); float st=k<.5?1.+min(l*.55,2.6):1.+min(l*2.2,14.); c=vec2(-d.y,d.x)*c.x*iP.w+d*c.y*iP.w*st; }
            else if(k>4.5&&k<5.5){ float a=iV.w; c=vec2(c.x*cos(a*1.3),c.y*(.35+.65*abs(sin(a))))*iP.w; c=mat2(cos(a),-sin(a),sin(a),cos(a))*c; }
            else if(k>3.5&&k<4.5){ c*=iP.w*vec2(.62,1.25); c.y+=iP.w*.5; vS=1.; } else { float a=iV.w; c=mat2(cos(a),-sin(a),sin(a),cos(a))*c*iP.w; }
            mvPosition.xy+=c; gl_Position=projectionMatrix*mvPosition; if(k>6.5){ vec4 q=projectionMatrix*vec4(mvPosition.xy,min(mvPosition.z+iP.w*.95,-.06),1.); gl_Position.z=q.z/q.w*gl_Position.w; } #include <fog_vertex>
          }`.replace(/#include/g, '\n#include').replace(/pars_vertex>/, 'pars_vertex>\n').replace('<fog_vertex>', '<fog_vertex>\n'),
        fragmentShader: `varying vec2 vU; varying vec4 vK; varying float vS; uniform sampler2D uN; uniform vec3 uSky;
          #include <fog_pars_fragment>
          void main(){ float k=vK.x,age=vK.y,s=vK.z,r=length(vU); vec4 c=vec4(0.); float ff=1.;
            if(k<.5){ if(r>1.) discard; float h=sqrt(1.-r*r); vec3 col=vec3(.17,.004,.005)*(.35+.65*uSky)+uSky*.22*smoothstep(.86,1.,h*.6+(vU.y-vU.x)*.42); c=vec4(col,1.)*smoothstep(1.,.75,r); }
            else if(k<1.5){ float n=texture2D(uN,vU*.22+s).r; float a=smoothstep(1.,.1,r+n*.5)*.55*(1.-age); c=vec4(vec3(.15,.006,.006)*uSky*1.4*a,a); }
            else if(k<2.5){ float a=smoothstep(1.,0.,r)*(1.-age*age); c=vec4(mix(vec3(9.,5.,1.6),vec3(3.,.5,.05),age)*a,a*.2); ff=0.; }
            else if(k<3.5){ float n=texture2D(uN,vU*.20+vec2(s,s*3.-age*.12)).r*.7+texture2D(uN,vU*.45+s*2.).r*.3; float a=smoothstep(1.,.15,r+(n-.5)*1.1)*smoothstep(0.,.12,age)*(1.-age)*.34*vK.w; c=vec4(mix(uSky*.42,vec3(.05),.35)*a,a); }
            else if(k<4.5){ vec2 q=vU; float n=texture2D(uN,vec2(q.x*.28+s,q.y*.24-age*.9-s*2.)).r; q.x+=(n-.5)*.9*(q.y*.5+.6); float w=(1.-smoothstep(-.9,1.,q.y))*.85; float a=smoothstep(w,w*.25,abs(q.x))*smoothstep(-1.,-.72,q.y)*smoothstep(1.,.2,q.y+n*.6)*(1.-age)*smoothstep(0.,.15,age); vec3 col=mix(vec3(1.9,.34,.03),vec3(3.2,1.7,.42),smoothstep(.35,.95,a+(.5-q.y*.5)*.35)); c=vec4(col*a*1.05,a*.35); ff=0.; }
            else if(k<5.5){ float w=.62*(1.-vU.y*vU.y); if(abs(vU.x)>w) discard; vec3 col=mix(vec3(.10,.12,.035),vec3(.24,.12,.03),step(.55,s))*(.6+.6*s)*uSky*1.5; col*=.75+.25*step(.06,abs(vU.x)); c=vec4(col,1.)*smoothstep(0.,.1,1.-age); }
            else if(k<6.5){ float a=smoothstep(1.,0.,r)*(1.-age); c=vec4(vec3(5.,1.7,.25)*a,a*.2); ff=0.; }
            else { float q=max(0.,1.-r),a=q*q*q*.30+pow(q,12.)*.5; c=vec4(mix(vec3(2.6,.95,.22),vec3(1.1,1.35,1.7),s)*a*vK.w,0.); ff=0.; }
            if(c.a<.004&&c.r<.004) discard; gl_FragColor=c;
            #ifdef USE_FOG
              #ifdef FOG_EXP2
                float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
              #else
                float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
              #endif
              gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*gl_FragColor.a*ff,fogFactor);
            #endif
            // colour here is already multiplied by alpha: undo that around tone mapping, except for glowing kinds
            float un=ff>.5?max(gl_FragColor.a,.004):1.; gl_FragColor.rgb/=un;
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.rgb*=un;
          }` });
      mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.name = 'fx'; mesh.visible = false; G.scene.add(mesh); },
    reset() { life.fill(0); fires.length = 0; halos.length = 0; live = 0; if (mesh) { mesh.geometry.instanceCount = 0; mesh.visible = false; } },
    update(dt) {
      // Fires feed the pool.
      for (const f of fires) { const s = f.size; f.acc += dt * (9 + s * 12); while (f.acc > 1) { f.acc--; const a = R() * 6.28, r = sqrt(R()) * s * .30; add(T.flame, f.pos.x + cos(a) * r, f.pos.y + s * .03, f.pos.z + sin(a) * r, (R() - .5) * .1, .35 + s * .7 * R(), (R() - .5) * .1, .40 + R() * .42, s * (.20 + R() * .22), -.10 * s); } f.sm += dt * (1.1 + s); if (f.sm > 1) { f.sm = 0; const k = add(T.smoke, f.pos.x, f.pos.y + s * .8, f.pos.z, (R() - .5) * .15, .7 + R() * .4, (R() - .5) * .15, 3.5 + R() * 2, .10 + s * .12, .30); void k; if (R() < .7) add(T.ember, f.pos.x + (R() - .5) * s * .3, f.pos.y + s * .4, f.pos.z + (R() - .5) * s * .3, (R() - .5) * .6, 1 + R() * 1.4, (R() - .5) * .6, .9 + R(), .004 + R() * .004); } }
      const W = G.weather?.wind; wind.set(0, 0, 0); if (W?.isVector3) wind.copy(W); else if (W && typeof W === 'object') wind.set(W.x || 0, 0, W.z ?? W.y ?? 0); else if (typeof W === 'number') wind.set(W, 0, W * .3); if (wind.lengthSq() > 9) wind.setLength(3); const wx = wind.x, wz = wind.z, h = G.scene.children.find ? this.hemi ||= G.scene.children.find(o => o.isHemisphereLight) : null; if (h) mesh.material.uniforms.uSky.value.copy(h.color).multiplyScalar(min(1.4, h.intensity * .5) + .12);
      let n = 0; const P = aP.array, Q = aV.array, K = aK.array, lv = G.water?.level ?? -99; for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; life[i] -= dt; if (life[i] <= 0) continue; const k = kind[i], j = i * 3; let dr = 0;
        if (k === 0) v[j + 1] -= 9.8 * dt; else if (k === 2) v[j + 1] -= 7 * dt; else if (k === 1) dr = 4; else if (k === 3) { dr = .7; v[j] += (wx * .7 - v[j]) * dt * .8; v[j + 2] += (wz * .7 - v[j + 2]) * dt * .8; if (floorY[i] > 0) v[j + 1] = floorY[i]; /* a column keeps rising */ } else if (k === 5) { v[j + 1] += (-.75 - v[j + 1]) * dt * 2.4; const s = seed[i] * 40 + life[i] * 4; v[j] += (sin(s) * .55 + wx * .5 - v[j]) * dt * 3; v[j + 2] += (cos(s * .8) * .55 + wz * .5 - v[j + 2]) * dt * 3; } else if (k === 6) { v[j] += (sin(life[i] * 9 + seed[i] * 30) * .5 + wx - v[j]) * dt * 2; v[j + 2] += (wz - v[j + 2]) * dt; }
        if (dr) { const f = Math.exp(-dr * dt); v[j] *= f; v[j + 1] *= f; v[j + 2] *= f; } p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt; size[i] = max(.0005, size[i] + grow[i] * dt); rot[i] += spin[i] * dt;
        if (k === 0 && p[j + 1] < max(floorY[i], lv)) { life[i] = 0; if (floorY[i] > lv && size[i] > .0075 && (decals++ & 3) === 0) { t.set(p[j], floorY[i] + .01, p[j + 2]); G.world?.decal?.(t, up, 'blood', .025 + size[i] * 6 * R() + .02); } continue; }
        if (k === 5 && p[j + 1] < max(floorY[i], lv) + .012) { p[j + 1] = max(floorY[i], lv) + .012; v[j] = v[j + 2] = 0; spin[i] = 0; } if (k === 2 && p[j + 1] < floorY[i]) { p[j + 1] = floorY[i]; v[j + 1] *= -.4; }
        const o = n * 4; P[o] = p[j]; P[o + 1] = p[j + 1]; P[o + 2] = p[j + 2]; P[o + 3] = size[i]; Q[o] = v[j]; Q[o + 1] = v[j + 1]; Q[o + 2] = v[j + 2]; Q[o + 3] = rot[i]; K[o] = k; K[o + 1] = 1 - life[i] / full[i]; K[o + 2] = seed[i]; K[o + 3] = k === 3 && floorY[i] > 0 ? 2.5 : 1; n++; }
      const glow = (q, size, cool, pow) => { if (n >= N) return; const o = n++ * 4; P[o] = q.x; P[o + 1] = q.y; P[o + 2] = q.z; P[o + 3] = size; Q[o] = Q[o + 1] = Q[o + 2] = Q[o + 3] = 0; K[o] = T.halo; K[o + 1] = 0; K[o + 2] = cool; K[o + 3] = pow; };
      for (const f of fires) { t.copy(f.pos); t.y += f.size * .35; glow(t, f.size * 2.1, 0, .75 + .25 * sin((G.time + f.pos.x) * 11) * sin(G.time * 7.3)); } for (const h of halos) glow(h.pos, h.size, h.cool, h.power);
      live = n; mesh.visible = n > 0; mesh.geometry.instanceCount = n; if (n) for (const a of [aP, aV, aK]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } },
  };
  void idx; void sky; void PI; return api;
}
