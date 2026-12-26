// The one who came back, in the room with you: at supper on your own floor, by the screen when the scores are read, and beside the tube at the end.
// What they say is in show-draw.js. This is the person it comes from.
import { TOWNS } from './show-draw.js';
const LOOKS = {
  'Bettany Roke': { height: 1.74, muscle: .62, fat: .28, skin: 0xb98466, hair: { style: 'pixie', color: 0x8b8780 }, eyes: 0x4a4a3c, clothes: { top: 'henley', topColor: 0x3a3f45, layer: 'vest', layerColor: 0x22262b, legs: 0x24262a, boots: 0x17130f } },
  'Colm Aldous': { height: 1.80, muscle: .34, fat: .18, skin: 0xd0a688, hair: { style: 'short', color: 0xc9c6bd }, eyes: 0x6b7f86, clothes: { top: 'shirt', topColor: 0x6d5b41, layer: 'jacket', layerColor: 0x3b3226, legs: 0x2f2a22, boots: 0x201810 } },
  'Nerys Pole': { height: 1.69, muscle: .42, fat: .18, skin: 0x8a5a3e, hair: { style: 'tied', color: 0x1c1714 }, eyes: 0x2e211a, clothes: { top: 'henley', topColor: 0x1f4a55, layer: 'shell', layerColor: 0x16303a, legs: 0x1b2226, boots: 0x14110e } },
  'Edvard Sund': { height: 1.88, muscle: .55, fat: .22, skin: 0xe0b79c, hair: { style: 'undercut', color: 0xb08a55 }, eyes: 0x5b7a8c, clothes: { top: 'shirt', topColor: 0xb9b2a2, layer: 'vest', layerColor: 0x2e3a2c, legs: 0x23282a, boots: 0x1d1712 } },
  'Imelda Quaye': { height: 1.66, muscle: .22, fat: .34, skin: 0x5e3b2a, hair: { style: 'bun', color: 0x55504c }, eyes: 0x241913, clothes: { top: 'shirt', topColor: 0xd9cfc0, layer: 'coat', layerColor: 0x4a1d2b, legs: 0x1c1a20, boots: 0x15100d } } };
export const coachLooks = LOOKS;
export function createCoach(G, S) {
  let body = null, name = null, until = 0, t = 0; const K = { get on() { return !!body?.root?.parent && body.root.visible; }, get body() { return body; },
    /** Puts your own town's coach at a place: {pos, yaw}, sitting ('bench') or standing ('idle'). */
    at(q, pose = 'idle') { const c = S.draw?.coach; if (!c) return K.hide(); if (name !== c.name) { K.hide(); body = null; name = c.name; } try { body ||= G.bodies?.create?.({ id: 'coach-' + c.name.split(' ')[0].toLowerCase(), name: c.name, sex: c.sex, age: c.age, civil: true, looks: LOOKS[c.name] || {} }); } catch (e) { console.warn('coach', e.message); } if (!body?.root) return; if (!body.root.parent) G.scene.add(body.root); body.root.visible = true; body.root.position.copy(q.pos); body.root.rotation.y = q.yaw; body.pose?.(pose, .1); },
    hide() { if (body?.root) { body.root.visible = false; body.root.removeFromParent?.(); } },
    /** Their mouth moves for as long as the line takes. */
    speaks(s) { until = t + s; },
    update(dt) { t += dt; if (!K.on) return; body.talking = t < until; body.aimAt?.(G.camera.getWorldPosition(K.eye ||= new G.THREE.Vector3())); }, reset() { K.hide(); until = 0; } }; return K;
}
export const allCoaches = Object.values(TOWNS).map(x => x.coach.name);
