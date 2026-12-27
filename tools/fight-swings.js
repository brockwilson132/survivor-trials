// The ways a person with a Quest controller really swings: short and from the wrist, from the elbow, wide, or a stab. Loaded inside the page by tools/fight-cases.js.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = k => k * k * k * (10 + k * (-15 + 6 * k)); // how a relaxed arm speeds up and slows down
/** Hand turned so the blade points along `axis` with its edge toward `edge`, rolled by `roll` radians, because nobody holds a sword perfectly. */
export function turn(axis, edge, roll = 0) { const z = axis.clone().normalize().negate(), e = edge.clone().addScaledVector(z, -edge.dot(z)).normalize(); if (roll) e.applyAxisAngle(z, roll); const y = e.negate(), x = V().crossVectors(y, z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
// a, b: hand at the start and the end. from, to: where the blade points. secs: how long the stroke takes.
export const SWINGS = {
  wrist: { a: [.18, 1.28, -.42], b: [.10, 1.24, -.50], from: [.75, .75, -.35], to: [-.55, .05, -1], secs: .20 },
  elbow: { a: [.32, 1.45, -.28], b: [.04, 1.22, -.55], from: [.7, .9, .1], to: [-.7, -.1, -.8], secs: .26 },
  wide: { a: [.50, 1.60, -.05], b: [-.35, 1.10, -.45], from: [.95, .45, -.1], to: [-.9, -.15, -.45], secs: .34 },
  chop: { a: [.15, 1.55, -.25], b: [.10, 1.20, -.55], from: [.05, 1, .15], to: [0, -.1, -1], secs: .24 },
  back: { a: [-.12, 1.30, -.42], b: [.25, 1.25, -.48], from: [-.9, .4, -.3], to: [.6, .05, -.9], secs: .24 },
  stab: { a: [.18, 1.20, -.15], b: [.10, 1.28, -.52], from: [-.05, .05, -1], to: [-.05, .05, -1], secs: .24 },
};
/** One stroke, then the hand comes back to the start the way people reset. */
export function swing(G, P, name, o = {}) {
  const s = SWINGS[name], A = V(...s.a), B = V(...s.b), f = V(...s.from).normalize(), t = V(...s.to).normalize(), k0 = o.size ?? 1, secs = s.secs * (o.slow ?? 1), mid = A.clone().lerp(B, .5), side = V().crossVectors(f, t), ang = f.angleTo(t); if (side.lengthSq() > 1e-6) side.normalize(); A.sub(mid).multiplyScalar(k0).add(mid); B.sub(mid).multiplyScalar(k0).add(mid);
  const at = k => { const d = side.lengthSq() ? f.clone().applyAxisAngle(side, ang * k) : f.clone(), e = side.lengthSq() ? V().crossVectors(side, d) : V(0, -1, 0); P.R.p.lerpVectors(A, B, k); P.R.q = turn(d, e, o.roll || 0); if (o.two) { P.L.p.copy(P.R.p).addScaledVector(d, o.two); P.L.q = P.R.q; } }; // two: metres between the hands on the shaft
  const run = (secs, g) => { const n = Math.max(2, Math.round(secs * 72)); for (let i = 1; i <= n; i++) { at(g(i / n)); G.step(1 / 72); o.each?.(); } }; if (o.first) { at(0); for (let i = 0; i < 30; i++) { if (o.two) P.L.sq = i > 15 ? 1 : 0; G.step(1 / 72); } } run(secs, ease); run(.10, () => 1); run(.32, k => 1 - ease(k)); run(o.rest ?? .15, () => 0); }
/** A punch with the bare right hand, from beside the chin and back again: straight, or a hook round the side. */
export function punch(G, P, o = {}) {
  const A = V(.17, 1.38, -.22), B = o.hook ? V(-.12, 1.42, -.5) : V(.04, 1.42, -.22 - .46 * (o.size ?? 1)), C = o.hook ? V(.42, 1.36, -.42) : A.clone().lerp(B, .5), q = turn(V(0, .1, -1), V(0, -1, 0)), at = k => { const j = 1 - k; P.R.p.set(0, 0, 0).addScaledVector(A, j * j).addScaledVector(C, 2 * j * k).addScaledVector(B, k * k); P.R.q = q; P.R.sq = 1; };
  const run = (secs, g) => { const n = Math.max(2, Math.round(secs * 72)); for (let i = 1; i <= n; i++) { at(g(i / n)); G.step(1 / 72); o.each?.(); } }; const secs = (o.hook ? .21 : .15) * (o.slow ?? 1); run(secs, k => k * k * (3 - 2 * k)); run(.04, () => 1); run(.24, k => 1 - ease(k)); run(o.rest ?? .15, () => 0); }
