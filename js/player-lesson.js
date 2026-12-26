// Shown once, at the start of the first training session: a card with a shelf, a knife and a bandage. Each line is ticked off when your hands have done it.
// Walk away and it goes; it is there again next session until it is finished or skipped (settings.kitDone).
import * as THREE from 'three';
import { C, Panel, text, box, wrap, FONT } from './ui-draw.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), SIDES = ['left', 'right'];
export function createLesson(G, P, gear) {
  const A = P.actor, at = V(), t = V(), q = new THREE.Quaternion(), things = {}; let panel = null, shelf = null, step = -1, yaw = 0, wait = 0, told = 0, lost = 0;
  const holds = id => SIDES.find(s => P.hands.H[s].item?.id === id), placed = id => [0, 1, 2, 3, 4, 5, 6].some(i => gear.at(i)?.id === id), bare = () => !!G.input.hands.right.bare, stays = () => (G.settings.toggleGrip ?? null) === null && G.input.xr;
  const STEPS = [
    [() => 'Take the knife. Close your hand on it.', () => holds('combatknife')],
    [() => stays() ? 'Open your fingers. It stays in your hand.' : 'Hold it for a moment.', () => { const s = holds('combatknife'); return s && (!stays() || !G.input.hands[s].down.squeeze); }],
    [() => stays() ? 'Bring it beside your hip. Close and open your hand once.' : 'Bring it beside your hip and let go.', () => placed('combatknife')],
    [() => 'It hangs on your belt. Look down, take it out again.', () => holds('combatknife')],
    [() => 'Take the bandage and let it go beside your body.', () => gear.count('bandage') > 0],
    [() => bare() ? 'Close a hand on your belt buckle. That opens your pack.' : 'Press B, or close a hand on your belt buckle. That opens your pack.', () => gear.bag.on],
    [() => bare() ? 'Reach in and take the bandage out.' : 'Point at the bandage and press the trigger to take it out.', () => holds('bandage')]];
  const L = { get step() { return step; }, get on() { return step >= 0; }, get panel() { return panel; }, steps: STEPS.length, init() { G.events.on('practice', () => { if (!G.settings.kitDone && step < 0 && G.show?.practice?.mode !== 'showcase') L.start(); }); G.events.on('pre', ({ stage }) => { if (stage !== 'train') L.stop(); });
      // somebody who went straight to the doors is told as it comes up
      G.events.on('pickup', ({ item, actor }) => { if (G.state !== 'play' || G.settings.kitDone || actor !== A || told > 3 || !G.input.xr) return; told++; gear.bag.say(item?.def?.type === 'melee' || item?.def?.type === 'bow' ? 'It stays in your hand. Press the grip beside your body to put it away' : bare() ? 'Let go beside your body to keep it. A hand on your buckle opens the pack' : 'Let go beside your body to keep it. B opens your pack', 'right', 4.5); }); },
    start() { if (!panel) { panel = new Panel(G, .74, .5, 960, draw, { order: 22 }); shelf = new THREE.Mesh(new THREE.BoxGeometry(.6, .03, .24), new THREE.MeshStandardMaterial({ color: 0x3a4347, roughness: .6 })); G.scene.add(shelf); }
      yaw = P.yaw + .5; t.set(-Math.sin(yaw), 0, -Math.cos(yaw)); at.copy(A.pos).addScaledVector(t, .72); step = 0; wait = 0; shelf.visible = true; shelf.position.copy(at).setY(A.pos.y + .92); shelf.rotation.set(0, yaw, 0); panel.mesh.position.copy(at).addScaledVector(t, .2).setY(A.pos.y + 1.36); panel.mesh.rotation.set(0, yaw, 0); panel.show().redraw(); lay('combatknife', -.12); lay('bandage', .16); },
    stop() { if (step < 0) return; step = -1; panel.show(false); shelf.visible = false; for (const id in things) { const it = things[id]; if (it && !it.holder && !it.gone) G.items.remove(it); delete things[id]; } },
    finish() { G.settings.kitDone = true; G.saveSettings?.(); L.stop(); }, reset() { L.stop(); told = 0; },
    update(dt) { if (step < 0) return; if (Math.hypot(A.pos.x - at.x, A.pos.z - at.z) > 3.2 || !A.alive || G.state !== 'practice') { L.stop(); return; } panel.update(); if (wait > 0) { if ((wait -= dt) <= 0) L.finish(); return; }
      if (step < STEPS.length && STEPS[step][1]()) { step++; G.audio?.play?.('select', { gain: .6 }); panel.redraw(); if (step === STEPS.length) wait = 6; }
      // whatever was dropped or left behind is on the shelf again a little later
      for (const [id, x] of [['combatknife', -.12], ['bandage', .16]]) { const it = things[id]; if (holds(id) || placed(id) || gear.count(id) || it && !it.holder && !it.gone && it.mesh.position.distanceTo(shelf.position) < .4) continue; if ((lost += dt) > 3) { lost = 0; if (it && !it.gone && !it.holder) G.items.remove(it); lay(id, x); } } } };
  function lay(id, x) { const g = G.items?.geometry?.(id); if (!g) return; g.boundingBox || g.computeBoundingBox(); const s = g.boundingBox.getSize(V()), flat = s.x <= s.y; t.set(x, .02 + Math.min(s.x, s.y) / 2, .02).applyAxisAngle(UP, yaw).add(shelf.position); q.setFromEuler(new THREE.Euler(0, yaw + .5, flat ? Math.PI / 2 : 0, 'YXZ')); things[id] = G.items.spawn(id, t, q); }
  function draw(c, w, h, p) { box(c, 0, 0, w, h, 30, C.ink + 'f4', C.amber, 5); const end = step >= STEPS.length; text(c, end ? 'That is all of it' : 'Carrying things', 40, 62, 54, C.bone, 'left', 800); for (let i = 0; i < STEPS.length; i++) { c.beginPath(); c.arc(56 + i * 46, 128, 14, 0, 7); c.fillStyle = i < step ? C.moss : i === step ? C.amber : C.raise; c.fill(); }
    c.font = `700 60px ${FONT}`; c.fillStyle = C.bone; c.textAlign = 'left'; wrap(c, end ? 'Whatever you pick up is in that pack. You go in with nothing, so collect all you can.' : STEPS[step][0](), 40, 226, w - 80, 72, 4); if (end) return; box(c, w - 210, h - 104, 170, 70, 16, C.raise); text(c, 'Skip', w - 125, h - 67, 36, C.bone, 'center', 700); p.region('kit-skip', w - 210, h - 104, 170, 70, () => L.finish()); }
  return L;
}
