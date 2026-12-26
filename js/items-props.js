// Everyday things that are not for the match but lie about before it: crockery, food, coats, chairs, boxes. Same models, batch and hands as everything else.
// Every one of these is y-up, is held the way it was found (def.free), stands on whichever flat side is nearest, can carry others (def.top) and may break (def.brk, m/s).
import * as THREE from 'three';
import { DEFS } from './items-defs.js';
import { M, mat, box, rod, tube } from './items-models.js';
const { PI, cos, sin } = Math;
const P = (type, id, name, mass, length, value, o = {}) => { DEFS[id] = { id, name, type, mass, length, value, reach: length * .5, dens: 1.4, hold: 'grip', free: true, snd: 'item_drop', ...o, dmg: { cut: 0, blunt: .04 + Math.min(.4, mass * .14), pierce: 0, ...(o.dmg || {}) } }; };
const en = c => [c, .34, .1, 0], slab = (w, h, d, s, o = {}) => mat(new THREE.BoxGeometry(w, h, d).rotateY(o.ry || 0).rotateX(o.rx || 0).translate(o.x || 0, o.y || 0, o.z || 0), s);
// a turned vessel with an inside: outer profile from the rim down, then its floor
const cup = (h, r0, r1, wall, s, n = 14) => rod([[h / 2 - wall * 1.5, .0001], [h / 2 - wall * 1.5, r0 - wall], [-h / 2, r1 - wall], [-h / 2, r1], [h / 2, r0], [h / 2, .0001]], n, s, { rx: PI / 2 });
const disc = (r, y, s, n = 14) => rod([[-y, .0001], [-y, r], [-y + .002, r], [-y + .002, .0001]], n, s, { rx: PI / 2 });
const mug = c => () => [cup(.084, .034, .037, .0026, en(c)), disc(.0335, .022, [0x4a2a14, .15, 0, 0]), tube([[.035, .026, 0], [.058, .020, 0], [.060, -.006, 0], [.034, -.022, 0]], .0042, en(c), { n: 7, sides: 5 })];
const coat = c => () => { const s = [c, .95, 0, .66], k = [c, .9, 0, .66]; return [rod([[-.40, .0001], [-.40, .05], [-.30, .15], [0, .165], [.40, .20], [.40, .0001]], 10, s, { rx: PI / 2, sx: 1, sy: .62 }), ...[-1, 1].map(q => tube([[q * .13, .30, 0], [q * .20, .12, .02], [q * .22, -.22, .035]], .055, k, { n: 6, sides: 7 })), tube([[-.05, .40, .02], [0, .435, -.03], [.05, .40, .02]], .012, k, { n: 5, sides: 5 }), slab(.012, .62, .012, 'dark', { y: -.05, z: .118 })]; };
const kit = (c, d) => () => [box(.24, .16, .13, [c, .5, .1, 0], { r: .012 }), slab(.07, .022, .003, d, { z: .066 }), slab(.022, .07, .003, d, { z: .066 }), tube([[-.045, .080, 0], [-.03, .102, 0], [.03, .102, 0], [.045, .080, 0]], .006, 'dark', { n: 6, sides: 5 })];
const OAK = [0x9a7447, .62, 0, 'wood'], PALE = [0xb08a58, .7, 0, 'wood'];
Object.assign(M, {
  mug: mug(0xb04a34), mugblue: mug(0x4d7288), mugcream: mug(0xe4d8b4),
  bowl: () => [cup(.048, .050, .078, .003, en(0xece6d2), 16)], soup: () => [cup(.048, .050, .078, .003, en(0xece6d2), 16), disc(.067, .012, [0xb4662e, .3, 0, 0]), ...[0, 1, 2, 3].map(i => slab(.014, .008, .012, i % 2 ? [0xd8893a, .5, 0, 0] : [0x7f8a45, .5, 0, 0], { x: cos(i * 1.9) * .036, z: sin(i * 1.9) * .036, y: .014, ry: i }))],
  tray: () => [slab(.36, .006, .25, 'steel', { y: -.004 }), slab(.38, .016, .010, 'steel', { z: .13 }), slab(.38, .016, .010, 'steel', { z: -.13 }), slab(.010, .016, .26, 'steel', { x: .185 }), slab(.010, .016, .26, 'steel', { x: -.185 })],
  bread: () => [box(.105, .046, .075, [0xb87a3a, .85, 0, 0], { r: .020 })], loaf: () => [box(.25, .085, .12, [0x9c6230, .85, 0, 0], { r: .036 }), ...[-.07, 0, .07].map(x => slab(.012, .004, .09, [0xdcb877, .9, 0, 0], { x, y: .043, ry: .5 }))],
  spoon: () => [tube([[0, 0, .085], [0, .003, .02], [0, .006, -.04]], .0032, 'steel', { n: 5, sides: 5 }), rod([[-.018, .0001], [-.012, .012], [0, .015], [.012, .012], [.02, .0001]], 9, 'steel', { sy: .3, y: .004, z: -.058 })],
  ladle: () => [tube([[0, .19, .02], [0, .15, 0], [0, -.13, 0]], .0055, 'steel', { n: 6, sides: 6 }), rod([[.030, .0001], [.018, .036], [-.022, .046], [-.022, .043], [.014, .033], [.024, .0001]].reverse(), 12, 'steel', { rx: PI / 2, y: -.15, z: .03 })],
  jug: () => [cup(.22, .052, .050, .003, [0x9fb4b2, .18, .2, 0], 16), disc(.047, .055, [0x6f8a90, .1, 0, 0]), tube([[.050, .075, 0], [.095, .060, 0], [.098, -.030, 0], [.052, -.060, 0]], .007, [0x9fb4b2, .18, .2, 0], { n: 8, sides: 6 }), slab(.020, .016, .030, [0x9fb4b2, .18, .2, 0], { x: -.055, y: .102 })],
  coat: coat(0x6a5230), coatgreen: coat(0x3d4d40), coatred: coat(0x79301f), boot: () => [box(.095, .085, .27, [0x3a3028, .7, 0, 'leather'], { r: .03, y: -.10, z: -.03 }), rod([[-.13, .052], [.06, .046], [.06, .0001]], 10, [0x3f352c, .7, 0, 'leather'], { rx: PI / 2, y: 0, z: .052 }), slab(.1, .018, .275, 'black', { y: -.148, z: -.03 })],
  chair: () => [box(.42, .032, .42, OAK, { r: .008 }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => slab(.034, .43, .034, 'dark', { x: x * .18, z: z * .18, y: -.225 })), ...[-1, 1].map(x => slab(.034, .46, .030, 'dark', { x: x * .18, z: .19, y: .235 })), box(.40, .16, .022, OAK, { r: .008, y: .38, z: .19 })],
  mic: () => [rod([[-.012, .0001], [-.012, .070], [.012, .074], [.012, .0001]], 16, 'dark', { rx: PI / 2 }), tube([[0, .01, 0], [0, .19, -.02], [.07, .33, .05], [.19, .40, .16]], .009, 'steel', { n: 12, sides: 6 }), rod([[-.035, .0001], [-.032, .022], [.02, .028], [.035, .018], [.036, .0001]], 12, 'black', { rx: -.5, ry: .8, x: .205, y: .405, z: .175 })],
  clipboard: () => [box(.22, .008, .30, PALE, { r: .002 }), slab(.20, .003, .26, [0xe6e0cc, .9, 0, 0], { y: .005, z: .012 }), slab(.08, .012, .024, 'steel', { y: .008, z: -.135 })],
  radio: () => [box(.24, .12, .30, [0x343a36, .6, .1, 0], { r: .012 }), ...[-.06, 0, .06].map((x, i) => rod([[0, .0001], [0, .017], [.016, .015], [.016, .0001]], 10, i ? 'steel' : 'orange', { x, y: .02, z: .148 })), tube([[-.09, .06, -.12], [-.09, .30, -.12]], .003, 'steel', { n: 2, sides: 5 })],
  chest: () => [box(.46, .24, .34, PALE, { r: .008 }), ...[-1, 1].map(x => slab(.03, .25, .35, OAK, { x: x * .17 })), ...[-1, 1].map(x => slab(.012, .03, .12, 'rope', { x: x * .236, y: .04 }))],
  firstaid: kit(0xe8e4d8, 'red'), firstaidred: kit(0xb03a28, 'white'), crock: () => [slab(.034, .005, .026, en(0xe6dfc8), { ry: .4 }), slab(.018, .005, .020, en(0xe6dfc8), { x: .017, z: .008, ry: 1.1, rx: .3 })],
  slat: () => [box(.040, .016, .24, PALE, { r: .003 }), slab(.026, .012, .05, OAK, { z: -.13, rx: .15 })],
});
const pot = { brk: 3.3, into: ['crock', 6], snd: 'clink', top: 1, dens: 2.2 };
for (const [k, n] of [['mug', 'Mug of tea'], ['mugblue', 'Mug of tea'], ['mugcream', 'Mug of tea']]) P('tool', k, n, .32, .09, .08, { ...pot, sip: .05 });
P('tool', 'bowl', 'Bowl', .3, .16, .06, { ...pot, nest: .018 }); P('food', 'soup', 'Bowl of soup', .55, .16, .3, { ...pot, food: .24, water: .10, spill: true, leaves: 'bowl' });
P('tool', 'tray', 'Tray', .42, .38, .1, { top: 1, nest: .006, snd: 'clink', dens: 3 }); P('food', 'bread', 'Bread', .08, .11, .32, { food: .12, dens: .4, snd: 'cloth', packed: true }); P('food', 'loaf', 'Loaf', .5, .25, .5, { food: .36, dens: .4, snd: 'cloth', top: 1, packed: true });
P('tool', 'spoon', 'Spoon', .04, .17, .05, { snd: 'clink', dens: 7 }); P('tool', 'ladle', 'Ladle', .22, .34, .1, { snd: 'clink', dens: 5 }); P('tool', 'jug', 'Jug of water', 1.1, .22, .2, { ...pot, brk: 3, sip: .08, sips: 8, spill: true });
for (const [k, n] of [['coat', 'Coat'], ['coatgreen', 'Coat'], ['coatred', 'Coat']]) P('material', k, n, 1.2, .82, .3, { snd: 'cloth', dens: .7, soft: true }); P('material', 'boot', 'Boot', .7, .30, .12, { snd: 'cloth', dens: .8 });
P('tool', 'chair', 'Chair', 3.6, .92, .1, { top: 1, seat: .016, dens: .6, snd: 'hit_wood', brk: 7.5, into: ['slat', 5] }); P('tool', 'mic', 'Microphone', .9, .42, .2, { snd: 'clink', dens: 4, brk: 8, into: ['shard', 1] }); P('tool', 'clipboard', 'Clipboard', .25, .30, .05, { snd: 'hit_wood', dens: .7 });
P('tool', 'radio', 'Radio', 2.6, .36, .3, { snd: 'hit_metal', top: 1, dens: 1.6, brk: 7, into: ['shard', 2] }); P('tool', 'chest', 'Wooden box', 3.2, .47, .15, { snd: 'hit_wood', top: 1, dens: .5, brk: 6, into: ['slat', 6] });
P('tool', 'firstaid', 'First aid box', .6, .25, .55, { snd: 'hit_wood', top: 1, dens: .5 }); P('tool', 'firstaidred', 'First aid box', .6, .25, .55, { snd: 'hit_wood', top: 1, dens: .5 });
P('melee', 'crock', 'Broken crockery', .03, .05, .02, { snd: 'clink', dens: 2.2, dmg: { cut: .16, blunt: 0 } }); P('material', 'slat', 'Broken slat', .22, .30, .05, { snd: 'hit_wood', dens: .6, dmg: { blunt: .14, pierce: .1 } });
export const FREE = id => !!DEFS[id]?.free;
