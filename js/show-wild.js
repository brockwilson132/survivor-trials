// Living off the land, in the training hall: a table of wild plants, a stone hearth and what it takes to make a real fire, cook on it and tie a snare.
// The same hands, items and rules as out there (js/survival-hands.js), so what is learned here is what works later. Plants held here are known for the rest of the match.
import * as THREE from 'three';
import { bx, cy, merge } from './ui-geo.js';
import { C, Panel, text, box, icon, wrap, FONT } from './ui-draw.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), SIDES = ['left', 'right'];
const PLANTS = [['berries', 'Dusty blue, in bunches'], ['nightberries', 'Black and glossy, one by one'], ['mushroom', 'Brown caps'], ['palecap', 'White all over']];
// Where things lie, from where you stand: x to the right, z away from you is negative
const TOP = .84, HEARTH = V(.86, .46, -.55), GOODS = [['mushroom', -1.1, -.60], ['palecap', -.9, -.60], ['berries', -1.0, -.80], ['nightberries', -.56, -.80], ['tinder', -.66, -.60], ['rock', -.46, -.60], ['rock', -.30, -.60], ['cordage', -.12, -.60], ['stick', -.12, -.78], ['stick', -.12, -.85], ['stick', -.12, -.92], ['stick', -.12, -.99]], LONG = ['stick', 'berries', 'nightberries'];
export function createWildTable(G, hall) {
  const at = V(), t = V(), q = new THREE.Quaternion(), seen = new Set(), look = {}; let yaw = 0, step = -1, tick = 0, mesh = null, panel = null, solids = [], goods = [], paid = {};
  const A = () => G.player.actor, S = () => G.survival, holds = id => SIDES.some(s => A().held?.[s]?.def?.id === id), out = (x, y, z, o = V()) => o.set(x, y, z).applyAxisAngle(UP, yaw).add(at);
  const fire = () => S().build.fires.filter(f => f.kind === 'fire' && f.fuel > 0 && f.pos.distanceTo(at) < 2.6).sort((a, b) => b.lit - a.lit || b.sticks - a.sticks)[0];
  const STEPS = [
    ['Plants', () => 'Pick up each plant and look at it. Two feed you, two kill you.', () => seen.size === PLANTS.length],
    ['Tinder', () => 'Hold the tinder low over the stone and keep the trigger pressed.', () => fire()],
    ['Sticks', () => `Hold a stick to it and press the trigger. Three of them: ${Math.min(3, fire()?.sticks || 0)} so far.`, () => (fire()?.sticks || 0) >= 3 || fire()?.lit],
    ['Spark', () => 'Hold one more stick over it and rub your hands fast. Or strike two rocks together.', () => fire()?.ember || fire()?.lit],
    ['Flame', () => 'It glows. Lean in close and blow on it.', () => fire()?.lit],
    ['Cook', () => 'Hold the meat over the fire until it is brown.', () => holds('cookedmeat')],
    ['Snare', () => 'Cord in one hand, a stick in the other. Circle one hand around the other.', () => holds('snare')]];
  const W = { get step() { return step; }, get on() { return step >= 0; }, seen, at, get panel() { return panel; }, steps: STEPS.length,
    init() { G.events.on('practice', () => { if (hall.mode === 'practice') W.start(); }); G.events.on('pre', ({ stage }) => { if (stage !== 'train') W.stop(); }); },
    /** The spot people should keep clear of. */
    spot() { const h = G.world?.hall; return h?.center ? V(h.center.x + 9.4, h.center.y, h.center.z + 9.3) : null; },
    start() { if (step >= 0 || !S()?.build) return; const p = W.spot(); if (!p) return; at.copy(p); yaw = Math.PI;
      if (!mesh) { const steel = 0x3a4148, dark = 0x1d2226, stone = 0x6a6862, dish = 0xc6ccd0; mesh = new THREE.Mesh(merge([bx(1.54, .05, .62, -.49, TOP - .025, -.78, steel), bx(.05, TOP, .5, -1.2, TOP / 2, -.78, dark), bx(.05, TOP, .5, .22, TOP / 2, -.78, dark), bx(.62, .06, .56, HEARTH.x, HEARTH.y - .03, HEARTH.z, stone), bx(.5, HEARTH.y - .06, .44, HEARTH.x, (HEARTH.y - .06) / 2, HEARTH.z, dark), ...[0, 1].map(i => cy(.095, .08, .012, GOODS[i][1], TOP + .006, GOODS[i][2], dish, 14)), bx(.04, 1.3, .04, -.46, .65, -1.12, dark)]), new THREE.MeshLambertMaterial({ vertexColors: true })); G.scene.add(mesh); panel = new Panel(G, .98, .56, 1120, draw, { order: 22 }); }
      mesh.visible = true; mesh.position.copy(at); mesh.rotation.y = yaw; solids = [[-.49, TOP / 2, -.78, .77, TOP / 2, .31], [HEARTH.x, HEARTH.y / 2, HEARTH.z, .31, HEARTH.y / 2, .28]].map(([x, y, z, a, b, c]) => G.world.hallSolids.box(new THREE.Matrix4().makeRotationY(yaw).setPosition(out(x, y, z)), a, b, c, { kind: 'stone', walk: true, climb: false }));
      goods = GOODS.map(g => ({ g, it: null, gone: 0 })); step = seen.size === PLANTS.length ? 1 : 0; /* what was learned in an earlier session stays learned */ for (const o of goods) lay(o); out(-.46, 1.52, -1.16, panel.mesh.position); panel.mesh.rotation.set(0, yaw, 0); panel.show().redraw(); },
    stop() { if (step < 0) return; step = -1; panel.show(false); mesh.visible = false; for (const s of solids) { s.on = false; for (const c of G.world.hallSolids.cells || []) { const i = c?.indexOf?.(s) ?? -1; if (i >= 0) c.splice(i, 1); } } solids = []; for (const s of SIDES) { const id = A().held?.[s]?.def?.id; if (id && (goods.some(o => o.it === A().held[s]) || ['rawmeat', 'cookedmeat', 'snare', 'stake', 'spear'].includes(id))) { const it = A().held[s]; G.player.drop?.(s); G.items.remove(it); } } for (const o of goods) if (o.it && !o.it.gone && !o.it.holder) G.items.remove(o.it); goods = []; for (const i of [...G.items.near(at, 4)]) if (['rawmeat', 'cookedmeat', 'snare', 'charcoal'].includes(i.id)) G.items.remove(i); for (const x of [...S().build.placed]) if (x.pos.distanceTo(at) < 40) S().build.remove(x); const v = A().vitals; if (v) { v.toxin = 0; v.bug = 0; } A()._tox = 0; },
    reset() { W.stop(); seen.clear(); paid = {}; },
    update(dt) { if (step < 0) return; if (G.state !== 'practice' || hall.mode !== 'practice') { W.stop(); return; } const near = A().pos.distanceTo(at) < 3.2; panel.update();
      if ((tick -= dt) > 0) return; tick = .15; for (const s of SIDES) { const id = A().held?.[s]?.def?.id; if (PLANTS.some(p => p[0] === id)) { if ((look[id] = (look[id] || 0) + .15) > .5 && !seen.has(id)) { seen.add(id); G.audio?.play?.('select', { gain: .6 }); panel.redraw(); } S().forage.known[id] = true; } }
      const v = A().vitals; if (v?.toxin > 0) { v.toxin = 0; A()._tox = 0; } // the kitchen here swaps the poison for something bitter
      for (const o of goods) { const it = o.it; if (it && !it.gone && !it.holder && it.pos.distanceTo(out(o.g[1], TOP, o.g[2], t)) < .3) { o.gone = 0; continue; } if ((o.gone += .15) > (o.g[0] === 'stick' ? 2.5 : 4) && G.items.near(out(o.g[1], TOP, o.g[2], t), .07).length === 0) { if (it && !it.gone && !it.holder && it.state !== 'holstered') G.items.remove(it); lay(o); } }
      if (!near) return; let moved = false; for (let i = 0; i < 3 && step < STEPS.length && STEPS[step][2](); i++) { done(step); step++; moved = true; }
      if (step > 1 && step < 5 && !fire()) { step = 1; moved = true; } // it burned out or was kicked apart: lay it again
      if (step === 5 && !goods.some(o => o.g[0] === 'rawmeat')) { const o = { g: ['rawmeat', .1, -.62], it: null, gone: 0 }; goods.push(o); lay(o); }
      const l = STEPS[step]?.[1](); if (moved || l !== W.said) { if (moved) G.audio?.play?.('select', { gain: .7 }); W.said = l; panel.redraw(); } } };
  function done(i) { if (paid[i]) return; paid[i] = true; if (i === 0 && seen.size === PLANTS.length) G.ui?.toast('You can now tell safe berries from poison', { icon: 'food', seconds: 4.5 }); const o = id => hall.stations.find(s => s.id === id); if (i === 4 && o('fire')) hall.credit(o('fire'), .85, 'By hand'); if (i === 6 && o('snare')) hall.credit(o('snare'), .85, 'By hand'); }
  function lay(o) { const [id, x, z] = o.g, g = G.items?.geometry?.(id); if (!g) return; g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox, flat = LONG.includes(id); q.setFromEuler(new THREE.Euler(0, yaw + (flat ? Math.PI / 2 : x * 3), 0, 'YXZ')); out(x, TOP + .012 - b.min.y, z, t); o.it = G.items.spawn(id, t, q); if (o.it) o.it.steady = true; /* a quick hand does not sweep it off the table */ o.gone = 0; }
  function draw(c, w, h, p) { box(c, 0, 0, w, h, 30, C.ink + 'f4', C.amber, 5); const end = step >= STEPS.length; text(c, end ? 'That will keep you alive' : 'Living off the land', 40, 62, 54, C.bone, 'left', 800);
    STEPS.forEach((s, i) => { const x = 40 + i * 150, on = i === step; box(c, x, 112, 140, 56, 14, i < step ? C.moss : on ? C.amber : C.raise); text(c, s[0], x + 70, 141, 32, i <= step ? C.ink : C.dim, 'center', 700); });
    if (step === 0) { text(c, 'Pick up each plant. Two feed you, two kill you.', 40, 218, 40, C.bone, 'left', 700); PLANTS.forEach(([id, how], i) => { const y = 296 + i * 78, d = G.items.defs[id], k = seen.has(id), bad = d?.toxin; icon(c, k ? bad ? 'skull' : 'food' : 'eye', 72, y, 54, k ? bad ? '#ff7a63' : C.moss : C.dim); text(c, k ? d.name : how, 120, y - 14, 38, k ? C.bone : C.dim, 'left', 700); text(c, k ? `${how}. ${bad ? 'Poison' : 'Safe to eat'}` : 'Take it from the table', 120, y + 22, 30, k && bad ? '#ffb3a4' : C.dim, 'left', 600); }); }
    else { c.font = `700 56px ${FONT}`; c.fillStyle = C.bone; c.textAlign = 'left'; wrap(c, end ? 'Smoke can be seen from far away, so put the fire out before you sleep. Set the snare on the ground and look again later.' : STEPS[step][1](), 40, 262, w - 80, 70, 4); }
    if (!end) { box(c, w - 210, h - 100, 170, 68, 16, C.raise); text(c, 'Next', w - 125, h - 65, 36, C.bone, 'center', 700); p.region('wild-next', w - 210, h - 100, 170, 68, () => { step++; panel.redraw(); }); } }
  return W;
}
