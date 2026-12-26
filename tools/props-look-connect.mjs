// Edits to files the props agent does not own: soft halo sprites round fires, embers and lit torches, drawn in the existing particle draw call.
// props-look-shots.mjs --connect applies them in memory. node tools/props-look-connect.mjs --write makes them for real. Every edit must match exactly once or nothing is written.
import fs from 'fs'; import path from 'path';
export const EDITS = {
  'js/fx.js': [
    ['leaf: 5, ember: 6 }', 'leaf: 5, ember: 6, halo: 7 }'],
    ['fires = []; let head', 'fires = [], halos = []; let head'],
    ['    get live() { return live; }, fires,', `    /** A soft glow round a lamp or screen: move it through .pos, dim it through .power. cool 0 is firelight, 1 is white-blue. */
    halo(point, size = .3, cool = 0) { const h = { pos: X(point).clone(), size, cool, power: 1, stop() { const i = halos.indexOf(h); if (i >= 0) halos.splice(i, 1); } }; halos.push(h); if (halos.length > 24) halos[0].stop(); return h; },
    get live() { return live; }, fires,`],
    ['            else { float a=smoothstep(1.,0.,r)*(1.-age); c=vec4(vec3(5.,1.7,.25)*a,a*.2); ff=0.; }', `            else if(k<6.5){ float a=smoothstep(1.,0.,r)*(1.-age); c=vec4(vec3(5.,1.7,.25)*a,a*.2); ff=0.; }
            else { float q=max(0.,1.-r),a=q*q*q*.30+pow(q,12.)*.5; c=vec4(mix(vec3(2.6,.95,.22),vec3(1.1,1.35,1.7),s)*a*vK.w,0.); ff=0.; }`],
    ['gl_Position=projectionMatrix*mvPosition; #include <fog_vertex>', 'gl_Position=projectionMatrix*mvPosition; if(k>6.5){ vec4 q=projectionMatrix*vec4(mvPosition.xy,min(mvPosition.z+iP.w*.95,-.06),1.); gl_Position.z=q.z/q.w*gl_Position.w; } #include <fog_vertex>'], // glows stand in front of the ground they would cut into
    ['fires.length = 0; live = 0;', 'fires.length = 0; halos.length = 0; live = 0;'],
    ['      live = n; mesh.visible', `      const glow = (q, size, cool, pow) => { if (n >= N) return; const o = n++ * 4; P[o] = q.x; P[o + 1] = q.y; P[o + 2] = q.z; P[o + 3] = size; Q[o] = Q[o + 1] = Q[o + 2] = Q[o + 3] = 0; K[o] = T.halo; K[o + 1] = 0; K[o + 2] = cool; K[o + 3] = pow; };
      for (const f of fires) { t.copy(f.pos); t.y += f.size * .35; glow(t, f.size * 2.1, 0, .75 + .25 * sin((G.time + f.pos.x) * 11) * sin(G.time * 7.3)); } for (const h of halos) glow(h.pos, h.size, h.cool, h.power);
      live = n; mesh.visible`]],
  'js/items.js': [['if (it.on) { M.getWorldPosition(a);', 'if (!it.on && it.glow) { it.glow.stop(); it.glow = null; } if (it.on) { M.getWorldPosition(a); it.glow ||= G.fx?.halo?.(a, .12, 1); if (it.glow) it.glow.pos.set(0, 0, -.10).applyMatrix4(M.matrixWorld);'],
    ['it.gone = true; if (it.on) it.on = false;', 'it.gone = true; if (it.on) it.on = false; it.glow?.stop();']],
};
export function connect(file, buf) { const E = EDITS[file]; if (!E) return buf; let s = buf.toString(); if (E.every(([, b]) => s.includes(b))) return buf; for (const [a, b] of E) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${file}: "${a.slice(0, 60)}" found ${n} times, expected 1`); s = s.replace(a, () => b); } return Buffer.from(s); }
if (process.argv[1] === new URL(import.meta.url).pathname) { const root = path.resolve(path.dirname(process.argv[1]), '..'), out = Object.keys(EDITS).map(f => [f, connect(f, fs.readFileSync(path.join(root, f)))]); if (process.argv.includes('--write')) for (const [f, b] of out) fs.writeFileSync(path.join(root, f), b); console.log(out.map(o => o[0]).join('\n'), process.argv.includes('--write') ? 'written' : 'would change (add --write)'); }
