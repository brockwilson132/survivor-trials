// The rooms of the days before the match, apart from the training floor: where things stand, how they look and what is solid.
//   stage    x 1200  the live interview, in front of an audience
//   floor    x 1300  your own floor: a dining table, a sunken sofa, a wall screen, and the city outside
//   holding  x 1400  where the contestants sit until their names are called
//   wings    x 1500  behind the stage: mirrors, clothes, a screen with everybody's score
//   launch   x 1600  the bare room under the arena, with the tube that takes you up
// Shapes only, so tests can read it without a page. js/show-rooms.js draws them, js/items-rooms.js lays the loose things and answers for floors and walls.
import { kit, lamps, V } from './facility-kit.js';
const { PI, cos, sin } = Math;
export const X = { stage: 1200, floor: 1300, holding: 1400, wings: 1500, launch: 1600 }, TOP = .7775;
const seat = (x, z, yaw, table, side, out, desk) => ({ pos: V(x, 0, z), yaw, table, side, out, desk, over: -out.x * sin(yaw) - out.z * cos(yaw) < -.5 /* you come from behind and step over it */ }), G = X.stage, F = X.floor, H = X.holding, W = X.wings, U = X.launch;
export const STAGE = { x: G, hx: 4.6, hz: 3.4, stand: { pos: V(G, 0, .62), yaw: 0 }, button: V(G + .3, 1.035, -.02), panel: V(G, 1.86, -1.18), speakers: [V(G - 1.9, 2.55, -2.9), V(G + 1.9, 2.55, -2.9)], road: V(G, 1.5, -14) };
// The dining table runs along x. You sit at the end with your back to the sofa, your partner and your friends on both sides of the corner, your coach further up.
const DX = -3.7, DZ = -1.0, HALF = 1.7;
export const FLOOR = { x: F, hx: 9, hz: 6.2, table: V(F + DX, 0, DZ), head: { pos: V(F + DX + HALF + .72, 0, DZ), yaw: PI / 2, out: V(1, 0, 0) }, rest: [-1, 1].map(s => seat(F - .05 + s * .85, -4.75, 0, 2, s, V(0, 0, -1))), plate: V(F + DX + HALF - .32, .86, DZ + .02),
  seats: [[1.35, 1], [.40, 1], [1.35, -1], [.40, -1], [-.55, 1], [-.55, -1]].map(([dx, s]) => seat(F + DX + dx, DZ + s * .90, s > 0 ? 0 : PI, 0, s, V(0, 0, s), true)),
  sofa: [[4.3, 1.9], [5.3, 1.9], [6.3, 1.9]].map(([x, z]) => seat(F + x, z, -.6, 1, 1, V(0, 0, -1))), watch: { pos: V(F + 4.4, 0, .5), yaw: -PI / 2 }, coach: { pos: V(F + 6.9, 0, -2.3), yaw: 1.25 }, screen: { pos: V(F + 8.86, 2.02, -.4), yaw: -PI / 2, w: 4.6, h: 2.5 }, window: { pos: V(F, 1.95, -6.32), w: 18, h: 3.7 } };
export const HOLDING = { x: H, hx: 6.5, hz: 2.9, stand: { pos: V(H - 5.3, 0, 0), yaw: -PI / 2 }, seats: Array.from({ length: 24 }, (_, i) => { const s = i % 2 ? 1 : -1; return seat(H + 4.4 - (i >> 1) * .86, s * 2.36, s > 0 ? 0 : PI, 0, s, V(0, 0, -s)); }), door: V(H + 6.4, 1.2, 0) };
const LONG = [[-4.6, -2.5], [4.6, -2.5], [-5.3, 2.3], [5.3, 2.3]]; // mirror tables: centre x and z
export const WINGS = { x: W, hx: 9, hz: 6.2, stand: { pos: V(W, 0, 3.9), yaw: 0 }, long: LONG.map(([x, z]) => V(W + x, 0, z)), seats: LONG.flatMap(([x, z], t) => [[-1.75, 1], [-1.75, -1], [-.85, 1], [-.85, -1], [1.3, 1], [1.3, -1], [.4, -1], [2.1, 1]].map(([dx, s]) => seat(W + x + dx * (x < 0 ? 1 : -1), z + s * .74, s > 0 ? 0 : PI, t, s, V(0, 0, s), true))), queue: [V(W - 1.3, 0, -4.5), V(W + .1, 0, -4.2), V(W + 1.4, 0, -4.6)], curtain: V(W, 0, -6), coach: { pos: V(W - 1.2, 0, 4.8), yaw: -2.21 }, screen: { pos: V(W, 1.86, 1.36), yaw: 0 }, rails: [[-8.55, -4.2, 13], [8.55, -3.6, 11]] };
export const LAUNCH = { x: U, hx: 2.9, hz: 2.9, stand: { pos: V(U + .2, 0, 1.7), yaw: 0 }, tube: V(U, 0, -1.55), r: .68, coach: { pos: V(U + 1.25, 0, -.25), yaw: 2.4 }, clock: V(U - 1.95, 1.72, -2.78) };
/** How the air and the lights are in each room, for weather.js; and the ceiling lights that polished surfaces see: height, step, half width, strength, half x, half z, warmth. */
export const AIR = {
  hall: { sun: [.92, .98, 1.08], k: .8, sky: [.84, .93, 1.06], ground: [.34, .38, .44], hemi: 2.05, fog: [.105, .13, .155], dens: .0075, room: [9.2, 6, .11, 2.6, 22, 15.3, 0] },
  stage: { sun: [1.1, .98, .82], k: 1.5, sky: [.72, .70, .86], ground: [.30, .22, .26], hemi: 1.35, fog: [.035, .03, .055], dens: .012, room: [7, 2.4, .10, 2.2, 14, 5, .6] },
  floor: { sun: [1.08, .98, .84], k: .6, sky: [1.0, .94, .86], ground: [.48, .42, .36], hemi: 2.0, fog: [.12, .11, .11], dens: .004, room: [3.75, 6, .05, 2.4, 9, 6, .8] },
  holding: { sun: [.90, .98, 1.08], k: .5, sky: [.82, .92, 1.04], ground: [.36, .40, .46], hemi: 1.7, fog: [.09, .11, .13], dens: .006, room: [3.2, 13, .16, 2.6, 6.5, 3, 0] },
  wings: { sun: [1.1, .95, .8], k: .6, sky: [.92, .84, .80], ground: [.34, .28, .28], hemi: 1.6, fog: [.06, .05, .065], dens: .008, room: [4.2, 4.6, .05, 1.8, 9, 6, .7] },
  launch: { sun: [.82, .95, 1.05], k: .5, sky: [.74, .86, .94], ground: [.26, .32, .36], hemi: 1.35, fog: [.06, .08, .09], dens: .01, room: [3.1, 5.8, .10, 1.8, 2.9, 2.9, 0] } };
/**
 * Where the odds hang in each room. All of them show the one picture that js/show-board.js paints, so a room costs one draw more.
 * at: the middle, from the middle of the room. yaw 0 faces +z. cut: which part of the picture [left, right, bottom, top], all of it if left out.
 */
const HEADLINE = 1 - 96 / 1024; // where the strip along the top of the picture begins
export const BOARDS = {
  floor: [{ at: [-8.90, 2.24, -1.0], yaw: PI / 2, w: 3.5, h: 1.867 }],
  holding: [{ at: [6.42, 1.92, -2.02], yaw: -PI / 2, w: 1.68, h: 1.62, cut: [0, .5, 0, HEADLINE] }, { at: [6.42, 1.92, 2.02], yaw: -PI / 2, w: 1.68, h: 1.62, cut: [.5, 1, 0, HEADLINE] }, { at: [6.42, 2.94, 0], yaw: -PI / 2, w: 5.4, h: .27, cut: [0, 1, HEADLINE, 1] }, 
    // and the same round the door you came in by, for those who sit at that end
    { at: [-6.55, 1.84, 1.72], yaw: PI / 2, w: 1.86, h: 1.79, cut: [0, .5, 0, HEADLINE] }, { at: [-6.55, 1.84, -1.72], yaw: PI / 2, w: 1.86, h: 1.79, cut: [.5, 1, 0, HEADLINE] }, { at: [-6.55, 2.93, 0], yaw: PI / 2, w: 5.4, h: .27, cut: [0, 1, HEADLINE, 1] }],
  wings: [{ at: [-8.96, 3.02, 0], yaw: PI / 2, w: 3.8, h: 2.027 }, { at: [8.96, 3.02, 0], yaw: -PI / 2, w: 3.8, h: 2.027 }, { at: [0, 1.86, 1.225], yaw: PI, w: 2.42, h: 1.29 }],
  stage: [-1, 1].map(s => ({ at: [s * 13.4, 6.4, -17], yaw: -s * .65, w: 9.6, h: 5.12 })), // clear of the question, which hangs in the middle
  launch: [{ at: [-1.95, 2.46, -2.96], yaw: 0, w: 1.66, h: .885 }],
};
const ICE = [.90, .98, 1.08], WARM = [1.15, .90, .60], CYAN = [.18, .78, 1.05], on = (col, glow = 2) => ({ col, glow, uv: .01 });
const dark = { col: [.10, .11, .125] }, mid = { col: [.25, .275, .30] }, white = { col: [.80, .80, .78] }, metal = { l: 'BRUSH', col: [.52, .55, .58] }, gilt = { l: 'BRUSH', col: [.92, .68, .38] };

const make = {
  stage() { const K = kit(G, 15, 16, lamps(.42, [[0, 0, .9, 9], [-3, 2, .5, 8], [3, 2, .5, 8]], 40, 40), 9000), { B, T, ring, disc } = K;
    // a black stage with light in its lip, over a dark house
    B(0, -.6, .1, 30, 1.2, 8.8, { l: 'GLOSS', col: [.05, .052, .068], uv: .4, div: 14, skip: 'B' }); B(0, -.045, -4.32, 30, .05, .03, on([1.2, .78, .34], 2.4)); B(0, -2.6, -14, 40, .2, 20, { ...dark, col: [.02, .02, .03], div: 8 });
    ring(0, .008, .3, 3.1, .05, { ...on(WARM, 1.7), seg: 64 }); ring(0, .008, .3, 3.9, .02, { ...on([.9, .24, .30], 1.5), seg: 64 });
    // behind you: rising bars of light in a wide arc, gold in the middle and red outside
    for (let i = -14; i <= 14; i++) { const a = i / 14, x = sin(a * 1.15) * 9.5, z = 3.4 + cos(a * 1.15) * 2.2 - .6, h = 3.1 + 3.6 * cos(a * 1.5), t = Math.abs(a), c = [1.15 - .2 * t, .72 - .56 * t, .34 - .16 * t]; B(x, h / 2, z, .30, h, .10, { ...mid, col: [.10, .08, .10], yaw: a * 1.15 }); B(x, h / 2, z - .062, .13, h - .3, .012, { ...on(c, 1.5 - .5 * t), yaw: a * 1.15 }); }
    B(0, 3.4, 5.35, 30, 6.8, .1, { ...dark, col: [.05, .03, .05], div: 10 });
    // the desk: black glass on two gold blades, open underneath
    B(0, .93, -.36, 4.6, .06, .86, { l: 'GLOSS', col: [.07, .07, .085], uv: .2 }, 'metal'); B(0, .905, .075, 4.6, .03, .012, on(WARM, 2.2)); B(0, .905, -.795, 4.6, .03, .012, on(WARM, 2.2)); B(0, .46, -.55, 4.4, .88, .06, { ...gilt, uv: 1 }, 'fixed'); for (const s of [-1, 1]) B(s * 2.25, .46, -.36, .05, .88, .78, gilt, 'fixed');
    T([.3, .955, -.02, .085, .3, .99, -.02, .08], 20, metal); ring(.3, .991, -.02, .07, .02, metal);
    // lamps over the edge of the stage, and the people in the front rows' safety rail
    for (const z of [-3.4, 1.8]) { for (const y of [6.0, 6.35]) T([-9, y, z, .03, 9, y, z, .03], 6, metal); for (let i = -4; i <= 4; i++) { B(i * 1.9, 5.75, z, .26, .34, .30, { ...dark, pitch: z < 0 ? -.5 : .5 }); disc(i * 1.9, 5.57, z + (z < 0 ? .09 : -.09), .10, { ...on(i % 2 ? WARM : ICE, 3), down: true, seg: 14 }); } }
    B(0, 1.55, 3.5, 9.4, 3.1, .2, { l: 'NONE' }, 'wall'); for (const s of [-1, 1]) B(s * 4.7, 1.55, 0, .2, 3.1, 7, { l: 'NONE' }, 'wall'); B(-3.4, .5, 2.75, 1.3, 1, .5, { ...dark, col: [.14, .13, .15] }, 'metal'); B(-3.4, 1.005, 2.75, 1.32, .012, .52, gilt); for (const [x, z] of [[4.35, 3.1], [-4.35, 3.1]]) T([x, 0, z, .05, x, 2.3, z, .05], 10, gilt); return K; },

  floor() { const K = kit(F, 9.2, 6.4, lamps(.60, [[DX, DZ, .85, 8], [5.4, 1, .6, 9], [0, 4, .35, 12], [-8, 3, .4, 6], [8, -4, .4, 6]], 9, 6.2), 12000), { B, T, disc, ring, turn, soft } = K, stone = { l: 'GLOSS', col: [.46, .44, .42], uv: .45 }, walnut = { col: [.20, .125, .08], uv: .33 }, pale = { col: [.74, .72, .68], uv: .33 }, cloth = (c, k = 1) => ({ l: 'WEAVE', col: c, k }), hide = { l: 'SATIN', col: [.30, .065, .06], uv: .01 };
    // shell: pale polished stone, a wall of glass over the city, walnut on one side, a raised ceiling with light round it
    B(0, -.1, 0, 18.4, .2, 12.8, { ...stone, div: 10, skip: 'B' }); B(0, 4.0, 0, 18.4, .2, 12.8, { ...pale, uv: .15, div: 10, skip: 'T' }); B(-9.1, 1.95, 0, .2, 3.9, 12.8, { ...walnut, div: 8 }, 'wall'); B(9.1, 1.95, 0, .2, 3.9, 12.8, { ...dark, col: [.13, .13, .14], div: 8 }, 'wall'); B(0, 1.95, 6.3, 18.4, 3.9, .2, { ...pale, div: 10 }, 'wall'); B(0, 1.95, -6.36, 18.4, 3.9, .1, { l: 'NONE' }, { kind: 'stone', climb: false, walk: false });
    for (let i = -4; i <= 4; i++) B(i * 2.25, 1.95, -6.24, .07, 3.9, .14, metal); B(0, .09, -6.22, 18.2, .18, .18, metal); B(0, 3.82, -6.22, 18.2, .18, .18, metal); B(0, .19, -6.13, 18, .012, .03, on(WARM, 1.6));
    for (const [x, z, w, d] of [[DX, DZ, 5.4, 4.4], [5.2, .2, 6.6, 6.2]]) { for (const s of [-1, 1]) { B(x + s * w / 2, 3.80, z, .3, .2, d, pale); B(x, 3.80, z + s * d / 2, w + .3, .2, .3, pale); B(x + s * (w / 2 - .17), 3.87, z, .04, .03, d - .3, on(WARM, 2.2)); B(x, 3.87, z + s * (d / 2 - .17), w - .3, .03, .04, on(WARM, 2.2)); } }
    for (let z = -5.2; z <= 5.4; z += 1.32) B(-8.98, 1.95, z, .04, 3.9, .03, gilt); for (let i = 0; i < 5; i++) B(-8.97, 1.9, -4.54 + i * 2.64, .02, 1.7, .05, on(WARM, 1.5));
    // the dining table: one thick slab of dark glass on a gold foot, long padded benches, three lights hung over it
    B(DX, TOP - .025, DZ, HALF * 2, .05, 1.06, { l: 'GLOSS', col: [.10, .085, .08], uv: .2, div: 5 }, 'wood'); B(DX, TOP - .06, DZ, HALF * 2 - .1, .02, .96, gilt); for (const s of [-1, 1]) B(DX + s * .95, .36, DZ, .10, .70, .62, gilt, 'fixed'); B(DX, .02, DZ, 2.7, .04, .72, gilt);
    for (const s of [-1, 1]) { B(DX + .15, .42, DZ + s * .92, 2.9, .08, .40, { l: 'NONE' }, 'seat', true); for (const dx of [1.35, .40, -.55]) { soft(DX + dx, .405, DZ + s * .92, .62, .11, .46, .05, hide); B(DX + dx, .335, DZ + s * .92, .56, .025, .40, gilt); T([DX + dx, .02, DZ + s * .92, .20, DX + dx, .035, DZ + s * .92, .20, DX + dx, .05, DZ + s * .92, .03, DX + dx, .33, DZ + s * .92, .03], 18, gilt); } } B(DX + HALF + .74, .42, DZ, .50, .08, .52, { l: 'NONE' }, 'seat', true); soft(DX + HALF + .74, .405, DZ, .54, .11, .60, .05, hide); B(DX + HALF + .74, .335, DZ, .46, .025, .52, gilt); T([DX + HALF + .74, .02, DZ, .22, DX + HALF + .74, .035, DZ, .22, DX + HALF + .74, .05, DZ, .03, DX + HALF + .74, .33, DZ, .03], 18, gilt);
    B(DX + .1, .008, DZ, 5.6, .016, 3.9, { l: 'GLOSS', col: [.12, .10, .095], uv: .36, div: 6 }); for (const s of [-1, 1]) { B(DX + .1, .012, DZ + s * 1.95, 5.62, .018, .025, gilt); B(DX + .1 + s * 2.8, .012, DZ, .025, .018, 3.92, gilt); }
    for (const e of [-1, 0, 1]) { T([DX + e, 3.9, DZ, .008, DX + e, 2.82, DZ, .008], 5, gilt); turn(DX + e, DZ, [[2.50, .16], [2.58, .19], [2.70, .15], [2.82, .03]], on(WARM, 1.5)); disc(DX + e, 2.50, DZ, .16, { ...on(WARM, 2.4), down: true, seg: 18 }); }
    // a lit sideboard with room for dishes, along the walnut wall
    B(-8.55, .46, -1.0, .80, .92, 4.6, { l: 'GLOSS', col: [.12, .10, .095], uv: .25 }, 'wood'); B(-8.13, .10, -1.0, .02, .03, 4.4, on(WARM, 1.8)); for (let i = 0; i < 4; i++) B(-8.14, .52, -2.6 + i * 1.1, .012, .5, .012, gilt);
    // the sofa: three sides of deep red round a low table, one step of light round the rug, and the screen
    B(5.4, .012, .4, 5.6, .024, 4.4, cloth([.20, .19, .20])); for (const [x, z, w, d] of [[5.4, 2.62, 5.62, .02], [5.4, -1.82, 5.62, .02], [2.59, .4, .02, 4.46]]) B(x, .012, z, w, .02, d, on(WARM, 1.2));
    B(5.3, .24, 2.2, 3.8, .36, .9, { l: 'NONE' }, 'seat'); B(5.3, .62, 2.64, 3.8, .56, .24, { l: 'NONE' }, 'seat'); for (const s of [-1, 1]) B(5.3 + s * 1.98, .38, 2.28, .22, .66, 1.0, { l: 'NONE' }, 'seat'); const wine = cloth([.36, .075, .08]), deep = cloth([.29, .06, .065]);
    soft(5.3, .17, 2.24, 4.0, .16, .94, .05, deep); for (const e of [-1, 0, 1]) { soft(5.3 + e * 1.25, .325, 2.12, 1.24, .19, .82, .07, wine); soft(5.3 + e * 1.25, .62, 2.58, 1.22, .46, .24, .10, wine); } soft(5.3, .50, 2.74, 4.0, .72, .12, .05, deep); for (const s of [-1, 1]) soft(5.3 + s * 2.0, .38, 2.28, .24, .56, 1.02, .09, deep); B(5.3, .075, 2.25, 3.9, .025, .84, gilt); for (const s of [-1, 1]) for (const e of [-.34, .34]) B(5.3 + s * 1.8, .035, 2.25 + e, .05, .07, .05, gilt);
    // two deep armchairs facing the city, with a small gold table between them
    for (const s of [-1, 1]) { const x = -.05 + s * .85, z = -4.75; B(x, .22, z, .8, .40, .78, { l: 'NONE' }, 'seat'); soft(x, .16, z, .84, .14, .82, .05, deep); soft(x, .32, z - .04, .60, .18, .66, .07, wine); soft(x, .56, z + .34, .84, .72, .16, .07, wine); for (const e of [-1, 1]) soft(x + e * .37, .38, z - .02, .13, .42, .76, .055, deep); B(x, .07, z, .7, .025, .68, gilt); } turn(-.05, -4.75, [[0, .20], [.02, .20], [.04, .03], [.46, .03], [.48, .24], [.50, .24]], { ...gilt, seg: 28, top: { l: 'GLOSS', col: [.10, .085, .08] } }, { kind: 'metal', climb: true, walk: true });
    turn(5.5, .25, [[.02, .34], [.05, .34], [.07, .06], [.33, .06], [.35, .62], [.39, .62]], { ...gilt, seg: 36, top: { l: 'GLOSS', col: [.10, .085, .08] } }, { kind: 'metal', climb: true, walk: true });
    B(8.96, 2.02, -.4, .08, 2.72, 4.86, { l: 'GLOSS', col: [.03, .032, .036], uv: .01, div: 1 }); for (const s of [-1, 1]) B(8.97, 2.02 + s * 1.39, -.4, .05, .02, 4.8, on(WARM, 1.8)); B(8.7, .28, -.4, .5, .4, 4.8, { l: 'GLOSS', col: [.12, .10, .095], uv: .25 }, 'wood'); B(8.7, .05, -.4, .42, .02, 4.7, on(WARM, 1.6));
    // the bar by the lift, the doors to the rooms nobody sleeps well in, and two trees in white pots
    B(2.4, .54, 5.2, 2.6, 1.08, .55, { l: 'GLOSS', col: [.12, .10, .095], uv: .25 }, 'wood'); B(2.4, 1.10, 5.2, 2.72, .05, .68, { ...stone, col: [.62, .60, .57] }, 'wood'); B(2.4, 1.055, 4.86, 2.6, .02, .015, on(WARM, 2)); B(2.4, 1.95, 6.16, 2.6, 1.5, .05, { l: 'GLOSS', col: [.10, .085, .08], uv: .01, div: 1 }); for (const y of [1.45, 1.95, 2.45]) { B(2.4, y, 6.05, 2.5, .025, .22, gilt, 'fixed', true); B(2.4, y - .02, 6.12, 2.4, .012, .03, on(WARM, 1.6)); }
    for (const x of [-7.3, 6.0, 7.6]) { B(x, 1.10, 6.185, 1.0, 2.2, .04, { ...walnut }); B(x, 2.22, 6.18, 1.06, .03, .05, gilt); B(x + .4, 1.05, 6.15, .02, .24, .03, gilt); B(x, .012, 6.10, 1.0, .012, .03, on(WARM, 1)); }
    for (const [x, z] of [[-8.3, 4.6], [8.4, -5.3]]) { turn(x, z, [[0, .24], [.04, .28], [.55, .33], [.58, .33]], { ...white, seg: 24, top: { l: 'MUD', col: [.3, .26, .22] } }, { kind: 'stone', climb: false, walk: false }); T([x, .55, z, .035, x + .05, 1.4, z + .03, .026, x - .02, 2.1, z, .012], 7, { l: 'BARK2' }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .12 + (i % 5) * .11, y = 1.35 + (i * .618 % 1) * 1.05; B(x + cos(a) * r, y, z + sin(a) * r, .17, .012, .075, { l: 'WEAVE', col: [.12, .24 + (i % 3) * .04, .11], yaw: -a, roll: -.35 - (i % 4) * .12, div: 1 }); } } return K; },

  holding() { const K = kit(H, 6.7, 3.1, lamps(.52, [[0, 0, .75, 14], [5.5, 0, .5, 5]], 6.5, 2.9), 5000), { B, T, ring } = K;
    B(0, -.1, 0, 13.4, .2, 6.2, { l: 'GLOSS', col: [.15, .165, .18], uv: .5, div: 8, skip: 'B' }); B(0, 3.4, 0, 13.4, .2, 6.2, { ...dark, div: 8, skip: 'T' }); for (const s of [-1, 1]) { B(0, 1.65, s * 3.1, 13.4, 3.3, .2, { col: [.40, .43, .46], uv: .4, div: 8 }, 'wall'); B(s * 6.7, 1.65, 0, .2, 3.3, 6.2, { ...mid, uv: .4 }, 'wall'); }
    B(0, 3.24, 0, 12.6, .10, .7, dark); B(0, 3.18, 0, 12.4, .03, .32, on(ICE, 2.6));
    for (const s of [-1, 1]) { B(-.4, .44, s * 2.62, 9.6, .07, .62, { ...white, uv: .52 }, 'wood', true); B(-.4, .22, s * 2.74, 9.4, .38, .34, dark, 'fixed'); B(-.4, .395, s * 2.36, 9.4, .02, .03, on(ICE, 1.6)); for (let i = -5; i <= 4; i++) { B(i + .1, 1.55, s * 2.985, .92, 1.5, .03, { l: 'WEAVE', col: [.20, .22, .245] }); } B(-.4, 2.42, s * 2.97, 9.6, .03, .05, on(ICE, 1.2)); }
    // the way in to the private session: two steel leaves, a red line above, a camera
    B(6.59, 1.25, 0, .03, 2.5, 2.0, { ...dark, col: [.012, .013, .016] }); /* the leaves slide: show-rooms.js */ for (const s of [-1, 1]) B(6.55, 1.25, s * 1.05, .16, 2.6, .10, dark); B(6.52, 2.62, 0, .14, .12, 2.2, dark); B(6.44, 2.62, 0, .012, .03, 2.0, on([1.25, .16, .12], 2.2)); T([6.3, 3.02, 1.7, .06, 6.14, 2.96, 1.62, .06], 12, dark);
    for (let i = 0; i < 6; i++) B(-5 + i * 2, .006, 0, .9, .008, .03, on(ICE, .9)); return K; },

  wings() { const list = [[0, 2, .5, 6], [0, -5, .7, 5]]; for (const [x, z] of LONG) list.push([x - 1.3, z, .7, 4], [x + 1.3, z, .7, 4]); const K = kit(W, 9.2, 6.4, lamps(.40, list, 9, 6.2), 14000), { B, T, disc, ring } = K;
    B(0, -.1, 0, 18.4, .2, 12.8, { l: 'GLOSS', col: [.095, .085, .095], uv: .5, div: 10, skip: 'B' }); B(0, 4.5, 0, 18.4, .2, 12.8, { ...dark, col: [.05, .05, .055], div: 8, skip: 'T' }); for (const s of [-1, 1]) B(s * 9.1, 2.2, 0, .2, 4.4, 12.8, { col: [.24, .15, .17], uv: .4, div: 8 }, 'wall'); B(0, 2.2, 6.3, 18.4, 4.4, .2, { col: [.24, .15, .17], uv: .4, div: 10 }, 'wall'); B(0, 2.2, -6.3, 18.4, 4.4, .2, { l: 'NONE' }, 'wall');
    // the back of the great curtain, and stage light coming through the gap
    for (let i = 0; i < 46; i++) { const x = -9 + i * .4; if (Math.abs(x) < .35) continue; T([x, 0, -6.12 + (i % 2) * .10, .21, x, 2.2, -6.12 + (i % 2) * .10, .20, x, 4.4, -6.12 + (i % 2) * .10, .21], 8, { l: 'WEAVE', col: [.34, .055, .065] }); } B(0, 2.2, -6.34, 1.0, 4.4, .02, on([1.2, .92, .62], 2.6)); B(0, .008, -5.5, .5, .01, 1.5, on([1.1, .82, .55], .8));
    for (const z of [-3, 0, 3]) { for (const y of [4.05, 4.3]) T([-9, y, z, .025, 9, y, z, .025], 5, metal); for (let i = -3; i <= 3; i++) { B(i * 2.4, 3.86, z, .2, .3, .2, dark); disc(i * 2.4, 3.705, z, .075, { ...on(i % 2 ? WARM : [1.1, .45, .4], 2), down: true, seg: 12 }); } }
    // four long tables with mirrors down the middle and bulbs round every mirror
    for (const [x, z] of LONG) { B(x, TOP - .0225, z, 5.2, .045, .8, { l: 'GLOSS', col: [.55, .53, .51], uv: .3 }, 'wood'); B(x, .38, z, 5.0, .72, .10, dark, 'fixed'); for (const s of [-1, 1]) { B(x + s * 2.5, .38, z, .08, .74, .62, gilt, 'fixed'); B(x, .44, z + s * .76, 5.0, .07, .30, { l: 'WEAVE', col: [.42, .10, .12] }, 'seat', true); for (const e of [-2.2, 0, 2.2]) B(x + e, .20, z + s * .76, .05, .40, .22, gilt); }
      B(x, 1.19, z, 4.9, .80, .05, { ...dark, col: [.14, .13, .13] }, { kind: 'stone', climb: false, walk: false }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const mx = x - 1.83 + i * 1.22; B(mx, 1.20, z + s * .029, 1.0, .64, .008, { l: 'GLOSS', col: [.36, .40, .43], uv: .01, div: 1 }); for (let k = 0; k < 5; k++) for (const e of [-1, 1]) B(mx + e * .54, .93 + k * .135, z + s * .036, .042, .042, .03, on([1.2, 1.0, .74], 2.4)); } }
    // the screen with the scores, on a gold frame in the middle of the room
    B(0, 1.86, 1.28, 2.5, 1.56, .08, { l: 'GLOSS', col: [.03, .032, .036], uv: .01 }, 'metal'); for (const s of [-1, 1]) { B(s * 1.0, .54, 1.24, .07, 1.08, .07, gilt, 'fixed'); B(s * 1.0, .03, 1.24, .12, .06, .7, gilt); B(s * 1.27, 1.86, 1.29, .025, 1.6, .10, gilt); } B(0, 1.055, 1.29, 2.5, .025, .10, on(WARM, 1.6));
    // rails of clothes along the walls (the clothes are loose), a trunk, and two screens showing the empty stage
    for (const [x, z, n] of WINGS.rails) { const l = (n - 1) * .62; T([x, 1.86, z - .3, .018, x, 1.86, z + l + .3, .018], 8, gilt); for (const e of [-.3, l / 2, l + .3]) T([x, 0, z + e, .018, x, 1.86, z + e, .018], 6, gilt); B(x, .04, z + l / 2, .5, .05, l + .7, dark, 'fixed'); }
    B(7.9, .45, 5.4, 1.3, .9, .8, { col: [.16, .12, .12], uv: .8 }, 'wood'); for (const y of [.08, .82]) B(7.9, y, 5.4, 1.32, .04, .82, gilt); for (const s of [-1, 1]) { B(s * 4.4, 2.9, -5.6, 1.9, 1.1, .06, dark); B(s * 4.4, 2.9, -5.56, 1.8, 1.0, .012, on([.42, .15, .12], .8)); } return K; },

  launch() { const K = kit(U, 3.1, 3.1, lamps(.40, [[0, -1.55, .9, 2.2], [0, 1, .4, 5]], 2.9, 2.9), 4000), { B, T, disc, ring, turn } = K, P = LAUNCH, tz = P.tube.z, con = { l: 'CONCRETE', col: [.46, .51, .54], uv: .4, div: 6 };
    B(0, -.1, 0, 6.2, .2, 6.2, { l: 'GLOSS', col: [.19, .21, .225], uv: .8, skip: 'B' }); B(0, 3.3, 0, 6.2, .2, 6.2, { ...dark, skip: 'T' }); for (const s of [-1, 1]) { B(s * 3.1, 1.6, 0, .2, 3.2, 6.2, con, 'wall'); B(0, 1.6, s * 3.1, 6.2, 3.2, .2, con, 'wall'); for (const y of [2.75, 2.92]) T([s * 2.9, y, -3, .045, s * 2.9, y, 3, .045], 8, metal); B(s * 1.45, 3.17, 0, .28, .05, 5.6, on(ICE, 2)); }
    // the plate and the tube
    turn(0, tz, [[0, .92], [.05, .92], [.07, .86]], { ...metal, seg: 40 }, { kind: 'metal', climb: false, walk: true }); ring(0, .076, tz, .74, .05, { ...on(CYAN, 2.4), seg: 48 }); disc(0, .078, tz, .56, { ...dark, seg: 32 }); T([0, 2.62, tz, .92, 0, 3.2, tz, .92], 40, metal); ring(0, 2.615, tz, .80, .22, { ...on(ICE, 2.6), face: 'down', seg: 48 }); disc(0, 3.1, tz, .74, { ...on([.75, .90, 1.0], 1.4), down: true, seg: 32 });
    // the only comforts: a steel shelf, a hook, a slab to sit on
    B(-2.62, .44, .3, .62, .07, 2.2, metal, 'wood', true); B(-2.74, .22, .3, .34, .38, 2.1, dark, 'fixed'); B(2.72, .98, 1.1, .5, .05, 1.3, metal, 'metal'); for (const z of [.6, 1.6]) B(2.84, .5, z, .2, .94, .05, metal, 'fixed'); T([2.98, 1.78, 1.1, .012, 2.84, 1.76, 1.1, .012, 2.82, 1.84, 1.1, .012], 6, metal);
    B(-1.95, 1.72, -2.92, 1.7, .56, .14, dark); return K; },
};
/** Everything about one room: its shape to draw, what is solid, and what only feet and things feel. */
export const buildRoom = name => { const K = make[name](); K.name = name; for (const b of BOARDS[name] || []) K.B(b.at[0] - sin(b.yaw) * .035, b.at[1], b.at[2] - cos(b.yaw) * .035, b.w + .07, b.h + .07, .05, { l: 'GLOSS', col: [.03, .032, .036], uv: .01, div: 1, yaw: b.yaw }); return K; };
/** Corners, picture places and triangles of a room's boards, as plain arrays (so a test can read them without a page). */
export function boardsOf(name) { const P = [], Uv = [], I = []; for (const b of BOARDS[name] || []) { const f = P.length / 3, c = cos(b.yaw), s = sin(b.yaw), [l, r, d, u] = b.cut || [0, 1, 0, 1]; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const x = (i - .5) * b.w; P.push(X[name] + b.at[0] + x * c, b.at[1] + (j - .5) * b.h, b.at[2] - x * s); Uv.push(i ? r : l, j ? u : d); } I.push(f, f + 1, f + 2, f, f + 2, f + 3); } return { P, Uv, I }; }
export const ROOMS = { stage: STAGE, floor: FLOOR, holding: HOLDING, wings: WINGS, launch: LAUNCH };
export const roomAt = x => { let b = null; for (const k in X) if (Math.abs(x - X[k]) < 50) b = k; return b; };
