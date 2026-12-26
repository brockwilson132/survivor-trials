// Look: the sun's shadow map, drawn into a spare map over three frames and then swapped in: trunks and rocks, then branches, then people and things.
// weather.js still decides when a refresh is due by setting shadowMap.needsUpdate. createShadow(G, { high, start(centre) }) -> { now(), busy, light }
import * as THREE from 'three';
import { SURF, LEAF } from './look-cull.js';
export function createShadow(G, { high = true, start }) {
  const R = G.renderer, sun = G.weather?.sun, SM = R.shadowMap; if (!sun) return { now() {}, busy: false }; const back = new THREE.DirectionalLight(), draw = SM.render, set = [[SURF], [LEAF], [0, 7]]; sun.shadow.radius = high ? 2.4 : 1.4; // filter width in shadow-map texels
  const b = back.shadow, s = sun.shadow; b.mapSize.copy(s.mapSize); Object.assign(b.camera, { left: s.camera.left, right: s.camera.right, top: s.camera.top, bottom: s.camera.bottom, near: s.camera.near, far: s.camera.far }); b.camera.updateProjectionMatrix(); let phase = -1, all = true, hold = false; /* hold: leave the caster lists alone, for the warm-up that shows everything */ const S = { light: back, get busy() { return phase >= 0; }, now(keep = false) { all = true; hold = keep; SM.needsUpdate = true; } };
  const begin = () => { back.position.copy(sun.position); back.target.position.copy(sun.target.position); back.updateMatrixWorld(); back.target.updateMatrixWorld(); if (!hold) start?.(sun.target.position); hold = false; phase = 0; };
  const pass = (scene, camera) => { const clear = R.clear; if (phase) R.clear = () => {}; b.camera.layers.mask = 0; for (const l of set[phase]) b.camera.layers.enable(l); b.needsUpdate = true; SM.needsUpdate = true; draw.call(SM, [back], scene, camera); R.clear = clear; SM.needsUpdate = false; if (++phase < 3) return; phase = -1; const m = s.map; s.map = b.map; b.map = m; s.matrix.copy(b.matrix); };
  SM.render = (lights, scene, camera) => { if (!lights.includes(sun)) return draw.call(SM, lights, scene, camera); if (SM.needsUpdate && phase < 0) begin(); else if (SM.needsUpdate && all) begin(); SM.needsUpdate = false; if (phase < 0) return; if (all || !s.map) { while (phase >= 0) pass(scene, camera); all = false; } else pass(scene, camera); };
  return S;
}
