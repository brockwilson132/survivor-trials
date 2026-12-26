// How each weapon sits in a hand and behaves when it lands. Works out blade line, edge side, grip width and balance from the item's own mesh,
// so any item whose origin is at its grip can be held and swung.
import * as THREE from 'three';
// from: where the working part starts, as a fraction of the reach. cut/blunt/pierce scale the item's own damage. slide: may be gripped anywhere on the shaft.
// com: balance point as a fraction of reach. both: needs two hands to move well. edges 2: cuts on either side. stick: how readily it lodges.
export const USE = {
  combatknife: { from: .3, com: .1, stick: .3, edges: 1, flip: true }, throwknife: { from: .25, com: .4, stick: .5, edges: 2, flip: true }, machete: { from: .3, com: .5, stick: .25 }, sword: { from: .22, com: .16, stick: .25, edges: 2 },
  spear: { from: .85, com: 0, stick: .5, slide: true, cutK: .35 }, trident: { from: .85, com: .1, stick: .6, slide: true, cutK: .1 }, hatchet: { from: .68, com: .72, stick: .6 }, fellingaxe: { from: .84, com: .74, stick: .75, slide: true, both: true }, sickle: { from: .4, com: .5, stick: .5 },
  throwaxe: { from: .66, com: .74, stick: .6 }, club: { from: .5, com: .6, stick: .05, edges: 0 }, crossbow: { from: .8, com: .2, stick: 0, edges: 0 },
  mace: { from: .66, com: .78, stick: 0, edges: 0 }, paddle: { from: .6, com: .3, stick: 0, slide: true, both: true, edges: 2 }, stake: { from: .6, com: .3, stick: .4, slide: true, edges: 0, flip: true }, shard: { from: .2, com: .4, stick: .2, flip: true }, torch: { from: .6, com: .5, stick: 0, edges: 0 }, stick: { from: .5, com: .4, stick: 0, edges: 0, slide: true }, garrote: { from: 1, com: 0, stick: 0 }, net: { from: 1, com: 0, stick: 0, edges: 0 }, slingshot: { from: 1, com: 0, stick: 0, edges: 0 }, rock: { from: 0, com: 0, stick: 0, edges: 0 }, blowgun: { from: .3, com: .4, stick: 0, edges: 0 }, recurve: { from: .5, com: 0, stick: 0, edges: 0 }, compound: { from: .5, com: 0, stick: 0, edges: 0 },
};
const FALL = { mass: { combatknife: .3, throwknife: .22, machete: .6, sword: 1.1, spear: 1.5, trident: 2, hatchet: .8, fellingaxe: 2.4, sickle: .45, mace: 1.5, paddle: 1.1, stake: .6, rock: .8 } };
const cache = new Map(), X = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3(), m = new THREE.Matrix4();
export const isBow = d => (d?.type === 'bow' || /bow|slingshot/.test(d?.id || '')) && !/blowgun|crossbow|bolt/.test(d?.id || '');
/** Item damage on a 0..1 scale: 1 ruins a body part outright. */
export const dmg = (def, kind) => { const x = def?.dmg?.[kind] || 0; return x > 3 ? x / 100 : x; };
export function shapeOf(item) {
  const def = item.def || { id: item.id }, id = def.id || item.id || 'thing'; if (cache.has(id)) return cache.get(id); const use = USE[id] || {}, pts = []; const mesh = item.mesh;
  if (mesh) { mesh.updateMatrixWorld(true); const inv = m.copy(mesh.matrixWorld).invert().clone(); mesh.traverse(o => { const p = o.geometry?.attributes?.position; if (!p || o.isSprite || o.userData.fxOnly) return; const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), st = Math.max(1, Math.floor(p.count / 3000)); for (let i = 0; i < p.count; i += st) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(M).toArray()); }); }
  if (!pts.length) for (const s of [-.1, 1]) for (const e of [-.02, .02]) pts.push([e, e * .2, -s * (def.length || .5) * .8]);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  const ax = [0, 1, 2].sort((a, b) => (hi[b] - lo[b]) - (hi[a] - lo[a])), L = ax[0], sy = isBow(def) && !/sling|blowgun/.test(id), sg = sy ? (L === 2 ? -1 : 1) : hi[L] + 1e-4 >= -lo[L] ? 1 : -1; let tip = sg > 0 ? hi[L] : -lo[L], back = sg > 0 ? lo[L] : -hi[L];
  // edge: the wider cross axis, on the side that sticks out more away from the grip
  const E = ax[1]; let ep = 0, en = 0; for (const p of pts) if (p[L] * sg > tip * .3) { ep = Math.max(ep, p[E]); en = Math.max(en, -p[E]); } let es = Math.abs(ep - en) < .004 ? -1 : ep > en ? 1 : -1; const g = item.mesh?.userData?.grip || def.grip || (def.hold ? { axis: [0, 0, -1], edge: [0, -1, 0] } : {});
  const axis = new THREE.Vector3().setComponent(L, sg), edge = new THREE.Vector3().setComponent(E, es); if (g.axis) axis.set(...(g.axis.toArray?.() || g.axis)).normalize(); if (g.edge) edge.set(...(g.edge.toArray?.() || g.edge)); if (g.axis) { edge.addScaledVector(axis, -edge.dot(axis)).normalize(); tip = -1e9; back = 1e9; for (const p of pts) { const t = p[0] * axis.x + p[1] * axis.y + p[2] * axis.z; tip = Math.max(tip, t); back = Math.min(back, t); } }
  // grip radius near the origin
  const side = new THREE.Vector3().crossVectors(axis, edge); let gr = []; for (const p of pts) { v.set(...p); const t = v.dot(axis); if (Math.abs(t) < .05) gr.push(Math.hypot(v.dot(edge), v.dot(side))); } gr.sort((a, b) => a - b); const r = Math.min(.045, Math.max(.007, gr.length ? gr[gr.length >> 1] : .015));
  // mesh axes to hand axes: axis -> -z, edge -> -y, side = axis x edge -> (-z) x (-y) = -x
  const B = new THREE.Matrix4().makeBasis(side.clone().negate(), edge.clone().negate(), axis.clone().negate()), q = new THREE.Quaternion().setFromRotationMatrix(B).invert();
  const mass = def.mass || FALL.mass[id] || .4, len = tip - back, com = back < -.02 && use.slide ? (tip + back) / 2 + (use.com || 0) * tip * .6 : tip * (use.com ?? .4), s = { id, q, axis, edge, tip, back, r, mass, len, com, I: mass * len * len / 12, from: (use.from ?? .4) * tip, edges: use.edges ?? 1, use, bow: isBow(def) };
  cache.set(id, s); return s;
}
