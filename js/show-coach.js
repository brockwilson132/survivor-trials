// The one who came back, in the room with you: at supper on your own floor, by the screen when the scores are read, and beside the tube at the end.
// What they say is in show-draw.js. This is the person it comes from.
import { DISTRICTS } from './districts.js';
const LOOKS = {
  'Bettany Roke': { height: 1.74, muscle: .62, fat: .28, skin: 0xb98466, hair: { style: 'pixie', color: 0x8b8780 }, eyes: 0x4a4a3c, clothes: { top: 'henley', topColor: 0x3a3f45, layer: 'vest', layerColor: 0x22262b, legs: 0x24262a, boots: 0x17130f } },
  'Colm Aldous': { height: 1.80, muscle: .34, fat: .18, skin: 0xd0a688, hair: { style: 'short', color: 0xc9c6bd }, eyes: 0x6b7f86, clothes: { top: 'shirt', topColor: 0x6d5b41, layer: 'jacket', layerColor: 0x3b3226, legs: 0x2f2a22, boots: 0x201810 } },
  'Nerys Pole': { height: 1.69, muscle: .42, fat: .18, skin: 0x8a5a3e, hair: { style: 'tied', color: 0x1c1714 }, eyes: 0x2e211a, clothes: { top: 'henley', topColor: 0x1f4a55, layer: 'shell', layerColor: 0x16303a, legs: 0x1b2226, boots: 0x14110e } },
  'Edvard Sund': { height: 1.88, muscle: .55, fat: .22, skin: 0xe0b79c, hair: { style: 'undercut', color: 0xb08a55 }, eyes: 0x5b7a8c, clothes: { top: 'shirt', topColor: 0xb9b2a2, layer: 'vest', layerColor: 0x2e3a2c, legs: 0x23282a, boots: 0x1d1712 } },
  'Imelda Quaye': { height: 1.66, muscle: .22, fat: .34, skin: 0x5e3b2a, hair: { style: 'bun', color: 0x55504c }, eyes: 0x241913, clothes: { top: 'shirt', topColor: 0xd9cfc0, layer: 'coat', layerColor: 0x4a1d2b, legs: 0x1c1a20, boots: 0x15100d } },
  'Lucan Ferrow': { height: 1.83, muscle: .46, fat: .12, skin: 0xe6c3ab, hair: { style: 'swept', color: 0x8a6f4d }, eyes: 0x6c757c, clothes: { top: 'shirt', topColor: 0xeee6d6, layer: 'cardigan', layerColor: 0xa88a45, legs: 0x2a2622, boots: 0x1c1512 } },
  'Ottoline Brack': { height: 1.60, muscle: .24, fat: .22, skin: 0xd9b69c, hair: { style: 'bob', color: 0xd8d6d0 }, eyes: 0x5b7a8c, clothes: { top: 'sweater', topColor: 0x1c222b, layer: 'coat', layerColor: 0x2b3644, legs: 0x17191d, boots: 0x111214 } },
  'Marten Skeel': { height: 1.86, muscle: .72, fat: .34, skin: 0xb98a62, hair: { style: 'shaved', color: 0x2e1f1a }, eyes: 0x4a3222, clothes: { top: 'henley', topColor: 0x5b4431, layer: 'vest', layerColor: 0x3a2b1f, legs: 0x26221d, boots: 0x1a140f } },
  'Hedda Lorne': { height: 1.78, muscle: .66, fat: .24, skin: 0xe0b79c, hair: { style: 'cropped', color: 0x9b958a }, eyes: 0x5e7d55, clothes: { top: 'flannel', topColor: 0x6a2f24, layer: 'vest', layerColor: 0x2f3b2b, legs: 0x2b2721, boots: 0x1d1610 } },
  'Josiah Penn': { height: 1.75, muscle: .30, fat: .10, skin: 0x8a5a3c, hair: { style: 'short', color: 0xcfcac0 }, eyes: 0x2a1c14, clothes: { top: 'shirt', topColor: 0xb79a5e, layer: 'cardigan', layerColor: 0x5d4a2c, legs: 0x3a3226, boots: 0x231a12 } },
  'Agnes Tull': { height: 1.68, muscle: .52, fat: .26, skin: 0xdcae92, hair: { style: 'tied', color: 0x4f3322 }, eyes: 0x7c6a3a, clothes: { top: 'henley', topColor: 0xcfc3ae, layer: 'jacket', layerColor: 0x5a3a2a, legs: 0x2c2620, boots: 0x1c1510 } },
  'Samuel Adeyo': { height: 1.79, muscle: .48, fat: .10, skin: 0x4a2f21, hair: { style: 'locs-short', color: 0x17120f }, eyes: 0x2a1c14, clothes: { top: 'tee', topColor: 0x3c5a34, layer: 'shell', layerColor: 0x27331f, legs: 0x23251c, boots: 0x18140f } } };
export const coachLooks = LOOKS;
export function createCoach(G, S) {
  let body = null, name = null, until = 0, t = 0; const K = { get on() { return !!body?.root?.parent && body.root.visible; }, get body() { return body; },
    /** Puts your own district's coach at a place: {pos, yaw}, sitting ('bench') or standing ('idle'). */
    at(q, pose = 'idle') { const c = S.draw?.coach; if (!c) return K.hide(); if (name !== c.name) { K.hide(); body = null; name = c.name; } try { body ||= G.bodies?.create?.({ id: 'coach-' + c.name.split(' ')[0].toLowerCase(), name: c.name, sex: c.sex, age: c.age, civil: true, looks: LOOKS[c.name] || {} }); } catch (e) { console.warn('coach', e.message); } if (!body?.root) return; if (!body.root.parent) G.scene.add(body.root); body.root.visible = true; body.root.position.copy(q.pos); body.root.rotation.y = q.yaw; body.table = !!q.desk; body.pose?.(pose, .1); },
    hide() { if (body?.root) { body.root.visible = false; body.root.removeFromParent?.(); } },
    /** Their mouth moves for as long as the line takes. */
    speaks(s) { until = t + s; },
    update(dt) { t += dt; if (!K.on) return; body.talking = t < until; body.aimAt?.(G.camera.getWorldPosition(K.eye ||= new G.THREE.Vector3())); }, reset() { K.hide(); until = 0; } }; return K;
}
export const allCoaches = DISTRICTS.map(x => x.coach.name);
