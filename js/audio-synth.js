// Every one-shot and loop in the game, computed as samples. No files, no recordings.
// Each recipe writes into a mono Float32Array; audio.js turns those into AudioBuffers.
export const SR = 32000;
const TAU = Math.PI * 2, R = Math.random, ri = (a, b) => a + (b - a) * R(), ln = (a, b, t) => a * Math.pow(b / a, t);

// Trapezoidal state-variable filter: stays stable when its frequency is swept.
function svf(kind, q = .8) { let a = 0, b = 0; return (x, f) => { const g = Math.tan(Math.PI * Math.min(f, SR * .45) / SR), k = 1 / q, h = (x - (k + g) * a - b) / (1 + g * (g + k)), bp = g * h + a, lp = g * bp + b; a = g * h + bp; b = g * bp + lp; return kind === 'l' ? lp : kind === 'h' ? h : bp * k; }; }
const env = (t, dur, a, p) => t < a ? t / a : Math.pow(Math.max(0, 1 - (t - a) / (dur - a)), p);

// Filtered noise burst. f..f2 sweeps the filter; grain > 0 breaks the noise into crackles.
function N(d, { t = 0, dur = .1, a = .002, p = 3, f = 1000, f2 = f, q = .8, k = 'b', g = 1, grain = 0, trem = 0 }) {
  const s = t * SR | 0, n = Math.min(d.length - s, dur * SR | 0), F = svf(k, q); let gate = 1, ph = 0;
  for (let i = 0; i < n; i++) { const u = i / n; if (grain && R() < grain / SR * 60) gate = R() * R() * 2.2; else if (grain) gate *= .996; ph += trem * TAU / SR; d[s + i] += F(R() * 2 - 1, ln(f, f2, u)) * env(i / SR, dur, a, p) * g * gate * (trem ? .6 + .4 * Math.sin(ph) : 1); }
}
// Gliding tone. w: 0 sine, 1 adds harmonics toward a saw.
function T(d, { t = 0, dur = .2, a = .003, p = 3, f = 200, f2 = f, g = 1, w = 0, vib = 0, vr = 6, jit = 0 }) {
  const s = t * SR | 0, n = Math.min(d.length - s, dur * SR | 0); let ph = R() * w * TAU, j = 0;
  for (let i = 0; i < n; i++) { const u = i / n; if (jit) j += (R() - .5) * jit - j * .002; ph += TAU * ln(f, f2, u) * (1 + vib * Math.sin(i / SR * TAU * vr) + j) / SR; let v = Math.sin(ph); if (w) v += w * (Math.sin(ph * 2) * .5 + Math.sin(ph * 3) * .33 + Math.sin(ph * 4) * .25 + Math.sin(ph * 5) * .2); d[s + i] += v * env(i / SR, dur, a, p) * g; }
}
// Struck object: partials with their own decay times.
function M(d, { t = 0, f = 400, g = 1, modes }) { const s = t * SR | 0; for (const [r, amp, dec] of modes) { const w = TAU * f * r * ri(.985, 1.015) / SR, k = Math.exp(-1 / (dec * SR)), n = Math.min(d.length - s, dec * 7 * SR | 0); let e = amp * g; for (let i = 0; i < n; i++) { d[s + i] += Math.sin(w * i) * e * Math.min(1, i / 24); e *= k; } } }
const WOOD = [[1, 1, .04], [2.6, .5, .025], [4.2, .3, .015]], STEEL = [[1, .8, .35], [2.76, .7, .28], [5.4, .5, .2], [8.9, .35, .12], [11.3, .2, .08]], HULL = [[1, 1, .7], [1.51, .7, .5], [2.44, .6, .4], [3.7, .4, .25], [6.1, .2, .12]];
// Throat: a buzzing source through three resonances. Used for people, animals and the muffled tannoy.
function V(d, { t = 0, dur = .4, a = .03, p = 1.4, f = 140, f2 = f, form = [700, 1200, 2600], form2 = form, breath = .25, rough = .02, g = 1, vib = 0, sub = 0 }) {
  const s = t * SR | 0, n = Math.min(d.length - s, dur * SR | 0), B = [svf('b', 7), svf('b', 9), svf('b', 10)], am = [1, .6, .3]; let ph = 0, j = 0;
  for (let i = 0; i < n; i++) { const u = i / n; j += (R() - .5) * rough - j * .004; ph += ln(f, f2, u) * (1 + j + vib * Math.sin(i / SR * TAU * 5.5)) / SR; if (ph >= 1) ph -= 1; const gl = ph < .62 ? Math.sin(Math.PI * ph / .62) ** 2 : -.18; let x = gl * (1 - breath) + (R() * 2 - 1) * breath * (.4 + gl); if (sub) x *= 1 - sub * (.5 + .5 * Math.sin(i / SR * TAU * f * .5)); let y = 0; for (let m = 0; m < 3; m++) y += B[m](x, form[m] + (form2[m] - form[m]) * u) * am[m]; d[s + i] += y * env(i / SR, dur, a, p) * g; }
}
// Many small random events: rain, embers, leaves, pebbles.
function scatter(d, n, fn) { const L = d.length / SR; for (let i = 0; i < n; i++) fn(R() * L * .97, i); }
const flesh = (d, wet, low, g = 1) => { T(d, { dur: .14, f: low, f2: low * .45, g: .9 * g, p: 4 }); N(d, { dur: .09, f: 700, f2: 220, q: .6, g: 1.1 * g }); if (wet) { N(d, { t: .015, dur: .2 * wet, f: 2600, f2: 700, q: 2, g: .8 * g, grain: 9 }); scatter(d, 5 * wet, t => T(d, { t: .02 + t * .5, dur: .03, f: ri(500, 1400), f2: ri(1200, 2600), g: .12 * g, a: .008 })); } };
const splash = (d, L, g) => { N(d, { dur: L, f: 1900, f2: 500, q: .5, g, a: .008, p: 2.4 }); scatter(d, 18 * L, t => T(d, { t, dur: ri(.02, .06), f: ri(400, 1100), f2: ri(1100, 2400), g: .14 * g * (1 - t / L), a: .01 })); };
const male = [620, 1050, 2400], female = [780, 1300, 2900], open = [820, 1200, 2700], ee = [330, 1900, 2800], uh = [500, 900, 2300];
const crowd = (d, n, f, up, noise) => { const L = d.length / SR; for (let i = 0; i < n; i++) { const w = R() < .5, b = (w ? 210 : 125) * ri(.8, 1.3) * f, t = R() * L * .25; V(d, { t, dur: ri(.5, .95) * (L - t), a: ri(.05, .3), p: 1.5, f: b, f2: b * up, form: w ? female : male, form2: open, breath: .5, g: .5 / Math.sqrt(n), vib: .02 }); } N(d, { dur: L, a: L * .2, p: 1.6, f: 1300, f2: 900, q: .5, g: noise }); };

// name: [seconds, variants, level, reach in metres, priority, recipe]
export const SOUNDS = {
  step_concrete: [.16, 4, .35, 22, 1, d => { T(d, { dur: .05, f: 150, f2: 80, g: .7 }); N(d, { dur: .04, f: 2300, g: .5 }); N(d, { t: .05, dur: .08, f: 3200, g: .16, grain: 10 }); }],
  step_stone: [.16, 4, .35, 22, 1, d => { T(d, { dur: .05, f: 190, f2: 90, g: .6 }); N(d, { dur: .05, f: 1700, g: .6 }); scatter(d, 4, t => N(d, { t, dur: .015, f: ri(1500, 3500), q: 4, g: .3 })); }],
  step_leaf: [.3, 4, .36, 20, 1, d => { T(d, { dur: .06, f: 95, f2: 60, g: .6 }); N(d, { dur: .27, a: .02, f: 4200, f2: 2600, q: .6, g: .8, grain: 14 }); if (R() < .35) M(d, { t: .05, f: ri(900, 1500), g: .35, modes: WOOD }); }],
  step_snow: [.3, 4, .36, 20, 1, d => { T(d, { dur: .07, f: 85, f2: 50, g: .55 }); N(d, { dur: .24, a: .03, f: 1900, f2: 900, q: .9, g: .8, grain: 26 }); N(d, { t: .06, dur: .14, a: .03, f: 3400, g: .25, grain: 30 }); }],
  step_ice: [.18, 4, .35, 24, 1, d => { T(d, { dur: .05, f: 210, f2: 120, g: .55 }); N(d, { dur: .04, f: 3000, g: .4 }); scatter(d, 3, t => N(d, { t, dur: .012, f: ri(3000, 5200), q: 5, g: .22 })); }],
  step_mud: [.34, 4, .4, 18, 1, d => { T(d, { dur: .08, f: 80, f2: 45, g: .8 }); N(d, { dur: .14, f: 500, f2: 260, g: .7 }); N(d, { t: .15, dur: .16, a: .05, f: 420, f2: 1500, q: 3, g: .6, grain: 8 }); }],
  step_wood: [.2, 4, .42, 25, 1, d => { M(d, { f: ri(130, 175), g: .9, modes: WOOD }); N(d, { dur: .03, f: 1400, g: .4 }); }],
  step_metal: [.4, 3, .3, 32, 1, d => { M(d, { f: ri(260, 330), g: .35, modes: HULL.map(m => [m[0], m[1], m[2] * .25]) }); N(d, { dur: .03, f: 2600, g: .6 }); }],
  step_water: [.4, 4, .42, 26, 1, d => splash(d, .38, .7)],
  cut: [.32, 3, .7, 25, 6, d => { N(d, { dur: .1, f: 5200, f2: 1800, q: 1.4, g: .8 }); flesh(d, 1, 120, .8); }],
  pierce: [.3, 3, .7, 24, 6, d => { N(d, { dur: .03, f: 3200, g: .7 }); flesh(d, .8, 150, .9); }],
  blunt: [.25, 3, .8, 28, 6, d => flesh(d, .25, 95, 1.1)],
  bone: [.3, 3, .75, 28, 7, d => { flesh(d, .5, 90, .7); for (let i = 0; i < 4; i++) M(d, { t: i * ri(.008, .02), f: ri(700, 1300), g: .5, modes: WOOD }); }],
  bone_knock: [.2, 3, .7, 26, 6, d => { M(d, { f: ri(380, 520), g: .9, modes: WOOD.map(m => [m[0], m[1], m[2] * .6]) }); T(d, { dur: .09, f: 130, f2: 65, g: .8 }); N(d, { dur: .02, f: 1500, g: .6 }); }],
  bone_chip: [.22, 3, .7, 26, 6, d => { M(d, { f: ri(1500, 2100), g: .6, modes: WOOD.map(m => [m[0], m[1], m[2] * .5]) }); N(d, { dur: .018, f: 4200, g: 1 }); T(d, { dur: .07, f: 170, f2: 80, g: .7 }); scatter(d, 5, t => N(d, { t: .01 + t * .4, dur: .01, f: ri(1600, 3200), q: 4, g: .28 })); }],
  cleave: [.45, 3, .9, 34, 7, d => { N(d, { dur: .03, f: 2600, f2: 900, g: 1 }); T(d, { dur: .16, f: 110, f2: 42, g: 1.2 }); for (let i = 0; i < 5; i++) M(d, { t: .01 + i * ri(.008, .016), f: ri(500, 1000), g: .5, modes: WOOD }); flesh(d, 1.3, 90, .8); }],
  stab_deep: [.42, 3, .72, 22, 6, d => { N(d, { dur: .025, f: 2800, g: .7 }); flesh(d, .6, 130, .8); N(d, { t: .02, dur: .30, a: .05, f: 900, f2: 420, q: 2.4, g: .9, grain: 14, p: 1.6 }); }],
  draw_out: [.34, 3, .55, 16, 5, d => { N(d, { dur: .24, a: .05, f: 600, f2: 1900, q: 3, g: .9, grain: 11, p: 1.4 }); T(d, { t: .20, dur: .06, f: 300, f2: 760, g: .45, a: .01 }); }],
  slice: [.28, 3, .45, 14, 5, d => { N(d, { dur: .26, a: .06, f: 3400, f2: 2200, q: 1.8, g: .6, grain: 18, p: 1.3 }); N(d, { dur: .24, a: .05, f: 750, f2: 500, q: 2, g: .5, grain: 9, p: 1.4 }); }],
  rip: [.24, 4, .5, 16, 4, d => { N(d, { dur: .20, a: .008, f: 2400, f2: 4600, q: 1.1, g: 1, grain: 34, trem: ri(70, 120), p: 1.6 }); }],
  leather: [.26, 3, .75, 24, 5, d => { T(d, { dur: .08, f: 210, f2: 90, g: 1 }); N(d, { dur: .035, f: 1500, f2: 700, g: 1.1 }); N(d, { t: .03, dur: .18, a: .03, f: 420, f2: 620, q: 6, g: .4, grain: 16 }); }],
  plate_skate: [.6, 4, .7, 44, 7, d => { M(d, { f: ri(620, 820), g: .4, modes: HULL.map(m => [m[0], m[1], m[2] * .16]) }); N(d, { dur: .012, f: 5200, g: 1 }); N(d, { t: .01, dur: .24, f: 3800, f2: 5600, q: 6, g: .5, trem: ri(80, 130), p: 1.5 }); T(d, { dur: .06, f: 190, f2: 90, g: .6 }); }],
  plate_dent: [.6, 4, .85, 50, 7, d => { M(d, { f: ri(230, 320), g: .75, modes: HULL.map(m => [m[0], m[1], m[2] * .14]) }); T(d, { dur: .12, f: 120, f2: 48, g: 1.2 }); N(d, { dur: .03, f: 1800, f2: 700, g: 1 }); }],
  plate_point: [.4, 4, .65, 38, 6, d => { M(d, { f: ri(1050, 1450), g: .45, modes: HULL.map(m => [m[0], m[1], m[2] * .10]) }); N(d, { dur: .015, f: 4600, g: .9 }); T(d, { dur: .05, f: 240, f2: 110, g: .5 }); }],
  bite: [.4, 2, .7, 22, 6, d => { N(d, { dur: .04, f: 1500, q: 3, g: .8 }); flesh(d, 1.4, 130, .8); }],
  burn: [.6, 2, .5, 14, 5, d => N(d, { dur: .55, a: .03, f: 6200, f2: 3200, q: .6, g: .8, grain: 10, p: 1.6 })],
  drown: [.9, 2, .7, 14, 6, d => scatter(d, 26, t => T(d, { t, dur: ri(.04, .12), f: ri(130, 420), f2: ri(300, 800), g: .4, a: .02 }))],
  arrow_flesh: [.3, 3, .75, 28, 6, d => { N(d, { dur: .02, f: 2500, g: .8 }); flesh(d, .6, 170, 1); }],
  arrow_wood: [.35, 3, .7, 38, 4, d => { M(d, { f: ri(210, 280), g: .9, modes: WOOD }); N(d, { dur: .02, f: 2800, g: .6 }); T(d, { t: .01, dur: .28, f: 48, w: .7, vib: .15, vr: 31, g: .25, p: 2 }); }],
  hit_wood: [.25, 3, .7, 36, 4, d => { M(d, { f: ri(160, 230), g: 1, modes: WOOD }); N(d, { dur: .05, f: 1200, g: .5 }); }],
  chop: [.35, 3, .85, 50, 4, d => { M(d, { f: ri(115, 150), g: 1.1, modes: WOOD.map(m => [m[0], m[1], m[2] * 1.7]) }); N(d, { dur: .05, f: 2400, f2: 900, g: .8 }); scatter(d, 7, t => N(d, { t: .05 + t * .6, dur: .02, f: ri(1500, 4000), q: 3, g: .2 })); }],
  hit_stone: [.3, 3, .6, 36, 4, d => { M(d, { f: ri(1500, 2100), g: .5, modes: STEEL.map(m => [m[0], m[1], m[2] * .12]) }); N(d, { dur: .05, f: 2600, g: .9 }); scatter(d, 6, t => N(d, { t: .04 + t * .7, dur: .012, f: 3000, q: 4, g: .22 })); }],
  hit_metal: [.9, 3, .6, 55, 5, d => { M(d, { f: ri(420, 560), g: .6, modes: HULL.map(m => [m[0], m[1], m[2] * .4]) }); N(d, { dur: .02, f: 3800, g: .7 }); }],
  parry: [1.1, 4, .7, 55, 7, d => { M(d, { f: ri(1050, 1500), g: .5, modes: STEEL }); N(d, { dur: .015, f: 6000, g: .9 }); N(d, { t: .01, dur: .13, f: 5200, f2: 3000, q: 4, g: .25 }); }],
  clash_steel: [.9, 5, .75, 55, 7, d => { M(d, { f: ri(980, 1420), g: .42, modes: STEEL.map(m => [m[0] * ri(.96, 1.04), m[1], m[2] * .7]) }); T(d, { dur: .05, f: 260, f2: 120, g: .5 }); N(d, { dur: .014, f: 6000, g: 1 }); N(d, { t: .008, dur: .10, f: 4800, f2: 2600, q: 4, g: .28 }); }],
  clash_light: [.6, 4, .55, 40, 7, d => { M(d, { f: ri(1900, 2700), g: .34, modes: STEEL.map(m => [m[0], m[1], m[2] * .4]) }); N(d, { dur: .010, f: 7000, g: 1 }); N(d, { t: .006, dur: .05, f: 5600, f2: 3800, q: 5, g: .25 }); }],
  clash_heavy: [1.1, 4, .9, 65, 7, d => { M(d, { f: ri(430, 640), g: .5, modes: STEEL.map(m => [m[0] * ri(.96, 1.04), m[1], m[2] * .8]) }); T(d, { dur: .10, f: 150, f2: 60, g: 1 }); N(d, { dur: .02, f: 3600, g: 1.1 }); N(d, { t: .01, dur: .14, f: 3000, f2: 1500, q: 3, g: .3 }); }],
  clash_haft: [.35, 4, .75, 42, 7, d => { M(d, { f: ri(190, 270), g: 1, modes: WOOD.map(m => [m[0], m[1], m[2] * 1.3]) }); M(d, { f: ri(1500, 2100), g: .12, modes: STEEL.map(m => [m[0], m[1], m[2] * .25]) }); N(d, { dur: .03, f: 2600, f2: 1100, g: .9 }); scatter(d, 4, t => N(d, { t: .02 + t * .5, dur: .015, f: ri(1800, 4200), q: 3, g: .16 })); }],
  clash_wood: [.3, 4, .7, 40, 6, d => { M(d, { f: ri(340, 500), g: 1, modes: WOOD.map(m => [m[0], m[1], m[2] * 1.2]) }); M(d, { f: ri(150, 210), g: .5, modes: WOOD }); N(d, { dur: .02, f: 1800, g: .6 }); }],
  slide_steel: [.26, 5, .4, 20, 5, d => { N(d, { dur: .25, a: .05, f: ri(3600, 5200), f2: ri(4200, 6400), q: 9, g: 1.1, trem: ri(60, 110), p: 1.2 }); M(d, { f: ri(2300, 3300), g: .05, modes: STEEL.map(m => [m[0], m[1], .10]) }); }],
  slide_wood: [.26, 4, .35, 14, 5, d => { N(d, { dur: .25, a: .05, f: ri(500, 800), f2: ri(700, 1100), q: 3, g: 1, grain: 22, trem: ri(30, 55), p: 1.2 }); }],
  whoosh_light: [.22, 3, .3, 12, 2, d => N(d, { dur: .21, a: .09, f: 900, f2: 2600, q: 1.8, g: 1, p: 1.6 })],
  whoosh_heavy: [.42, 3, .5, 16, 3, d => { N(d, { dur: .4, a: .2, f: 260, f2: 900, q: 1.6, g: 1.3, p: 1.6 }); N(d, { dur: .4, a: .2, f: 1200, f2: 1800, q: 1, g: .25 }); }],
  throw: [.3, 2, .35, 16, 3, d => N(d, { dur: .28, a: .05, f: 1500, f2: 800, q: 2, g: 1, trem: 26 })],
  bow_draw: [.8, 2, .3, 9, 4, d => { scatter(d, 26, (t, i) => M(d, { t, f: ri(320, 520) + t * 260, g: .13, modes: WOOD })); N(d, { dur: .75, a: .3, f: 700, f2: 1300, q: 3, g: .16, grain: 12 }); }],
  bow_release: [.4, 3, .6, 34, 5, d => { T(d, { dur: .28, f: 165, f2: 105, w: .6, g: .5, p: 4 }); N(d, { dur: .05, f: 1500, g: .9 }); N(d, { t: .015, dur: .2, f: 3200, f2: 1200, q: 2, g: .35 }); }],
  compound_release: [.4, 3, .6, 30, 5, d => { M(d, { f: 520, g: .35, modes: WOOD }); T(d, { dur: .12, f: 240, f2: 140, w: .4, g: .5 }); N(d, { dur: .04, f: 2400, g: 1 }); M(d, { t: .03, f: 1700, g: .14, modes: STEEL.map(m => [m[0], m[1], .06]) }); }],
  arrow_fly: [.45, 3, .5, 9, 5, d => N(d, { dur: .42, a: .16, f: 3600, f2: 1300, q: 5, g: 1.2, trem: 38, p: 1.6 })],
  sling: [.3, 2, .5, 22, 4, d => { T(d, { dur: .16, f: 330, f2: 170, w: .8, g: .4 }); N(d, { dur: .05, f: 1700, g: .9 }); }],
  blowgun: [.25, 2, .4, 9, 4, d => { N(d, { dur: .12, a: .004, f: 1100, f2: 500, q: 2.4, g: 1.2 }); T(d, { dur: .06, f: 210, f2: 130, g: .4 }); }],
  net: [.6, 2, .5, 18, 4, d => { N(d, { dur: .55, a: .15, f: 700, f2: 1700, q: 1, g: .9, trem: 17 }); scatter(d, 8, t => M(d, { t, f: ri(700, 1100), g: .13, modes: STEEL.map(m => [m[0], m[1], .03]) })); }],
  garrote: [.8, 2, .5, 10, 6, d => { T(d, { dur: .7, a: .1, f: 420, f2: 610, w: .5, g: .14, vib: .02, vr: 13, p: 1 }); N(d, { dur: .75, a: .1, f: 1900, f2: 2600, q: 4, g: .5, grain: 10, p: 1 }); }],
  bridge_creak: [1.3, 4, .55, 38, 4, d => { const b = ri(90, 170); for (let i = 0, t = 0; t < 1.1; i++) { M(d, { t, f: b * (2 + Math.sin(t * 3)), g: .3 * Math.sin(Math.PI * t / 1.2), modes: WOOD }); t += ri(.012, .035) + .02 * t; } N(d, { dur: 1.2, a: .4, f: 520, f2: 380, q: 7, g: .35, trem: 11, p: 1.4 }); }],
  rope_creak: [.8, 3, .4, 18, 3, d => { for (let t = 0; t < .7; t += ri(.01, .03)) N(d, { t, dur: .02, f: ri(700, 1200), q: 5, g: .5 * Math.sin(Math.PI * t / .75) }); }],
  rope_snap: [.8, 2, .95, 70, 8, d => { N(d, { dur: .03, f: 3000, g: 1.2 }); T(d, { dur: .35, f: 260, f2: 60, w: .7, g: .6, vib: .1, vr: 24 }); N(d, { t: .03, dur: .5, f: 2200, f2: 600, q: 1.5, g: .5, trem: 21 }); }],
  bridge_fall: [2.6, 1, 1, 110, 9, d => { N(d, { dur: .04, f: 2600, g: 1 }); scatter(d, 26, t => M(d, { t: t * .75, f: ri(90, 260), g: .5, modes: WOOD.map(m => [m[0], m[1], m[2] * 1.6]) })); N(d, { dur: 2.4, a: .5, f: 420, f2: 160, q: .6, g: .8 }); }],
  splash: [.9, 3, .7, 45, 5, d => { T(d, { dur: .18, f: 110, f2: 50, g: .8 }); splash(d, .85, 1); }],
  splash_small: [.35, 3, .4, 16, 2, d => splash(d, .3, .6)],
  swim: [.7, 3, .45, 20, 2, d => { N(d, { dur: .65, a: .2, f: 500, f2: 1300, q: .8, g: .8 }); splash(d, .6, .25); }],
  fall: [.5, 2, .7, 26, 5, d => { T(d, { dur: .2, f: 70, f2: 38, g: 1 }); N(d, { dur: .18, f: 400, g: .8 }); T(d, { t: .13, dur: .15, f: 85, f2: 45, g: .6 }); N(d, { t: .1, dur: .3, f: 2600, g: .2, grain: 9 }); }],
  drip: [.3, 3, .2, 9, 0, d => T(d, { dur: .07, f: ri(700, 1000), f2: ri(1500, 2300), g: .7, a: .01 })],
  door: [2.6, 1, 1, 90, 9, d => { M(d, { f: 74, g: .5, modes: HULL }); N(d, { t: .1, dur: 1.7, a: .15, f: 300, f2: 620, q: 3, g: .8, trem: 23, p: .8 }); T(d, { t: .1, dur: 1.7, a: .2, f: 52, f2: 66, w: .6, g: .25, p: .8 }); M(d, { t: 1.8, f: 62, g: .8, modes: HULL }); N(d, { t: 1.8, dur: .2, f: 700, g: .9 }); }],
  drum_land: [1, 2, .85, 65, 7, d => { M(d, { f: 128, g: .6, modes: HULL }); T(d, { dur: .16, f: 70, f2: 40, g: .8 }); N(d, { dur: .1, f: 800, g: .6 }); }],
  drum_open: [1.1, 1, .7, 30, 6, d => { N(d, { dur: .5, a: .02, f: 5200, f2: 1700, q: .7, g: .5 }); M(d, { t: .35, f: 310, g: .4, modes: HULL.map(m => [m[0], m[1], m[2] * .4]) }); M(d, { t: .5, f: 240, g: .35, modes: HULL.map(m => [m[0], m[1], m[2] * .4]) }); }],
  lens: [.3, 3, .3, 10, 3, d => V(d, { t: 0, dur: .24, a: .03, p: .5, f: 410, f2: 455, form: [1300, 2600, 4200], breath: .3, rough: .02, g: .16 })],
  winch: [1, 2, .5, 40, 4, d => scatter(d, 22, (t, i) => M(d, { t: i * .043, f: 880, g: .16, modes: STEEL.map(m => [m[0], m[1], .03]) }))],
  boar_grunt: [.5, 3, .7, 45, 5, d => { V(d, { dur: .22, f: 82, f2: 62, form: [330, 780, 1700], breath: .4, rough: .09, sub: .7, g: 1.4 }); V(d, { t: .25, dur: .18, f: 90, f2: 70, form: [360, 820, 1800], breath: .4, rough: .09, sub: .7, g: 1 }); }],
  boar_squeal: [.9, 2, .8, 70, 6, d => V(d, { dur: .85, f: 480, f2: 760, form: [900, 2100, 3600], form2: [1300, 2600, 4000], breath: .25, rough: .05, sub: .4, g: 1.1 })],
  wolf_howl: [3.4, 2, .7, 170, 5, d => { const b = ri(330, 400); V(d, { dur: .7, a: .25, p: .4, f: b * .6, f2: b, form: [420, 800, 2200], breath: .08, rough: .002, g: .8 }); V(d, { t: .55, dur: 2.8, a: .2, p: 1.3, f: b, f2: b * .78, form: [480, 850, 2200], breath: .08, rough: .002, vib: .008, g: 1 }); }],
  wolf_growl: [1.1, 3, .7, 30, 6, d => V(d, { dur: 1.05, a: .15, f: 68, f2: 56, form: [420, 1100, 2300], breath: .35, rough: .12, sub: .8, g: 1.6 })],
  wolf_bark: [.3, 2, .8, 70, 6, d => V(d, { dur: .2, a: .01, f: 330, f2: 170, form: [600, 1200, 2500], breath: .35, rough: .06, sub: .4, g: 1.5 })],
  snake_hiss: [1.1, 2, .5, 12, 6, d => N(d, { dur: 1, a: .12, f: 5600, f2: 7000, q: 1, g: .8, p: 1.2, trem: 3 })],
  snake_rattle: [1.2, 2, .5, 16, 6, d => { for (let t = 0; t < 1.1; t += .021) N(d, { t, dur: .016, f: ri(4800, 6800), q: 2, g: .9 * Math.min(1, t * 6) }); }],
  leech: [.35, 2, .4, 5, 3, d => N(d, { dur: .3, a: .1, f: 500, f2: 1800, q: 5, g: .9, grain: 14 })],
  bird: [.7, 5, .14, 50, 0, d => { const b = ri(1900, 3600), k = 2 + R() * 4 | 0; for (let i = 0; i < k; i++) T(d, { t: i * .13, dur: .09, a: .02, f: b * ri(.85, 1.1), f2: b * ri(.8, 1.35), g: .6 }); }],
  frog: [.45, 3, .22, 34, 0, d => { for (let i = 0; i < 7; i++) V(d, { t: i * .045, dur: .04, f: 150, f2: 170, form: [600, 1500, 2600], breath: .1, g: 1 }); }],
  owl: [2.6, 3, .32, 90, 0, d => { const b = ri(330, 420); for (const [t, L] of [[0, .28], [.55, .16], [.8, .16], [1.15, .75]]) V(d, { t, dur: L, a: .05, p: .8, f: b, f2: b * .9, form: [420, 800, 1600], breath: .12, rough: .002, vib: .012, g: .9 }); }],
  heron: [.8, 2, .3, 80, 0, d => V(d, { dur: .6, a: .02, f: 260, f2: 190, form: [700, 1500, 2700], breath: .5, rough: .12, sub: .5, g: 1.1 })],
  loon: [3.2, 2, .26, 140, 0, d => { const b = ri(560, 660); T(d, { dur: .8, a: .12, f: b, f2: b * 1.35, g: .5 }); T(d, { t: .8, dur: 1.9, a: .1, f: b * 1.35, f2: b * 1.02, g: .6, p: 1.3 }); }],
  brush: [1.4, 3, .3, 34, 1, d => { for (const t of [0, .5, .95]) N(d, { t: t + R() * .08, dur: ri(.18, .3), a: .06, f: ri(1700, 2600), q: .8, g: .6, grain: 18 }); }],
  timber: [2.2, 2, .3, 70, 0, d => { for (let i = 0; i < 5; i++) M(d, { t: i * ri(.2, .35), f: ri(150, 260), g: ri(.3, .7), modes: WOOD }); T(d, { t: .2, dur: 1.5, a: .5, f: 92, f2: 74, w: .5, g: .3 }); }],
  twig: [.2, 3, .55, 34, 3, d => { M(d, { f: ri(1000, 1500), g: .8, modes: WOOD }); N(d, { dur: .015, f: 3200, g: .9 }); M(d, { t: .02, f: ri(800, 1200), g: .4, modes: WOOD }); }],
  pain_m: [.55, 4, .75, 40, 6, d => { const b = ri(125, 165); V(d, { dur: ri(.28, .5), a: .015, f: b * 1.35, f2: b * .8, form: open, form2: uh, breath: .3, rough: .05, g: 1.3 }); }],
  pain_f: [.55, 4, .75, 42, 6, d => { const b = ri(230, 290); V(d, { dur: ri(.28, .5), a: .015, f: b * 1.35, f2: b * .82, form: female, form2: uh, breath: .3, rough: .04, g: 1.3 }); }],
  scream_m: [1.3, 2, .85, 90, 8, d => V(d, { dur: 1.2, a: .04, p: .9, f: 250, f2: 190, form: open, breath: .25, rough: .06, sub: .25, g: 1.3, vib: .02 })],
  scream_f: [1.3, 2, .85, 95, 8, d => V(d, { dur: 1.2, a: .04, p: .9, f: 460, f2: 350, form: [900, 1500, 3100], breath: .25, rough: .05, sub: .2, g: 1.3, vib: .02 })],
  death_m: [1.7, 2, .75, 32, 8, d => { V(d, { dur: .7, a: .03, f: 150, f2: 85, form: open, form2: uh, breath: .4, rough: .07, g: 1.1 }); V(d, { t: .75, dur: .9, a: .2, f: 72, f2: 52, form: uh, breath: .8, rough: .1, g: .7 }); }],
  death_f: [1.7, 2, .75, 32, 8, d => { V(d, { dur: .7, a: .03, f: 270, f2: 160, form: female, form2: uh, breath: .4, rough: .07, g: 1.1 }); V(d, { t: .75, dur: .9, a: .2, f: 130, f2: 90, form: uh, breath: .85, rough: .1, g: .7 }); }],
  effort: [.35, 3, .4, 15, 4, d => V(d, { dur: .28, a: .01, f: 150, f2: 105, form: uh, breath: .5, rough: .06, g: 1 })],
  shout: [.7, 3, .8, 75, 6, d => { const b = ri(170, 240); V(d, { dur: .3, a: .02, f: b, f2: b * 1.25, form: male, form2: open, breath: .2, g: 1.2 }); V(d, { t: .3, dur: .36, a: .02, f: b * 1.2, f2: b * .8, form: open, form2: ee, breath: .2, g: 1.1 }); }],
  talk_m: [.9, 4, .4, 18, 4, d => talk(d, ri(105, 135), male)],
  talk_f: [.9, 4, .4, 18, 4, d => talk(d, ri(185, 225), female)],
  cough: [.6, 2, .5, 26, 4, d => { for (const t of [0, .26]) { N(d, { t, dur: .16, f: 1100, f2: 600, q: 1, g: 1 }); V(d, { t, dur: .14, a: .005, f: 130, f2: 95, form: uh, breath: .7, g: .8 }); } }],
  stomach: [1.5, 4, .4, 13, 3, d => { let f = ri(70, 95); for (let t = 0; t < 1.2; t += ri(.07, .16)) { f = Math.max(48, Math.min(150, f * ri(.8, 1.28))); V(d, { t, dur: ri(.12, .24), a: .03, f, f2: f * ri(.75, 1.3), form: [210, 420, 900], breath: .3, rough: .12, sub: .5, g: .9 * Math.sin(Math.PI * (t + .1) / 1.4) }); } }],
  gasp: [.6, 2, .5, 14, 6, d => N(d, { dur: .5, a: .3, f: 900, f2: 2300, q: 2.5, g: 1, p: 2 })],
  breath_in: [.9, 3, .22, 4, 3, d => N(d, { dur: .8, a: .4, f: 900, f2: 1700, q: 2, g: 1, p: 1.8 })],
  breath_out: [.9, 3, .22, 4, 3, d => { N(d, { dur: .85, a: .2, f: 1300, f2: 600, q: 1.8, g: 1, p: 1.6 }); }],
  heart: [.5, 1, .6, 3, 5, d => { T(d, { dur: .16, f: 62, f2: 40, g: 1, a: .012 }); T(d, { t: .19, dur: .14, f: 72, f2: 48, g: .65, a: .012 }); }],
  pickup: [.25, 3, .3, 9, 2, d => { N(d, { dur: .12, a: .03, f: 1500, f2: 2500, g: .6 }); M(d, { t: .05, f: ri(380, 520), g: .3, modes: WOOD }); }],
  drop: [.25, 3, .4, 18, 2, d => { M(d, { f: ri(180, 260), g: .8, modes: WOOD }); N(d, { dur: .07, f: 900, g: .5 }); }],
  cloth: [.6, 3, .35, 7, 3, d => { N(d, { dur: .55, a: .15, f: 2100, f2: 3400, q: 1, g: .7, trem: 9 }); }],
  tear: [.5, 2, .45, 14, 3, d => { for (let t = 0; t < .42; t += .006) N(d, { t, dur: .008, f: 2200 + t * 2600, q: 1.2, g: .8 }); }],
  craft: [.9, 2, .4, 14, 3, d => { for (const t of [0, .2, .46]) M(d, { t, f: ri(260, 420), g: .6, modes: WOOD }); N(d, { t: .55, dur: .3, a: .1, f: 1800, q: 1.4, g: .5, grain: 12 }); }],
  drink: [.9, 2, .4, 8, 3, d => { for (const t of [.05, .36, .66]) T(d, { t, dur: .1, a: .03, f: 210, f2: 420, g: .7 }); N(d, { dur: .8, a: .1, f: 800, g: .12 }); }],
  eat: [.8, 3, .35, 8, 3, d => { for (const t of [0, .25, .5]) N(d, { t, dur: .13, f: 1700, f2: 700, q: 1, g: .8, grain: 16 }); }],
  snare_snap: [.7, 1, .85, 48, 7, d => { N(d, { dur: .02, f: 3000, g: 1 }); T(d, { dur: .3, f: 190, f2: 330, w: .5, g: .5 }); N(d, { t: .04, dur: .4, f: 3600, f2: 2200, g: .6, grain: 14 }); }],
  lock_click: [.12, 3, .3, 6, 3, d => M(d, { f: ri(2100, 2700), g: .7, modes: STEEL.map(m => [m[0], m[1], .012]) })],
  lock_open: [.4, 1, .5, 16, 4, d => { M(d, { f: 1700, g: .7, modes: STEEL.map(m => [m[0], m[1], .02]) }); M(d, { t: .1, f: 620, g: .7, modes: HULL.map(m => [m[0], m[1], .06]) }); }],
  strike_flint: [.2, 3, .45, 18, 3, d => { N(d, { dur: .09, f: 4800, f2: 6500, q: 1.6, g: 1 }); M(d, { f: 2400, g: .3, modes: STEEL.map(m => [m[0], m[1], .03]) }); }],
  ignite: [1, 1, .6, 24, 4, d => { N(d, { dur: .8, a: .15, f: 240, f2: 900, q: .7, g: 1 }); N(d, { dur: .9, f: 3800, g: .4, grain: 12 }); }],
  thunder: [5, 3, 1, 600, 8, d => { N(d, { dur: .25, f: 2600, f2: 400, q: .5, g: .9 }); for (let i = 0; i < 5; i++) N(d, { t: i * ri(.15, .5), dur: ri(1.6, 3), a: .05, f: ri(110, 260), f2: 45, q: .6, g: 1.3 }); }],
  thunder_far: [5, 2, .7, 900, 5, d => { for (let i = 0; i < 5; i++) N(d, { t: i * ri(.2, .6), dur: ri(1.8, 3), a: .4, f: ri(70, 130), f2: 38, q: .7, g: 1.4 }); }],
  tree_crash: [2.6, 1, .9, 130, 7, d => { scatter(d, 30, t => M(d, { t: t * .5, f: ri(300, 1100), g: .3, modes: WOOD })); N(d, { t: .4, dur: 1.5, a: .8, f: 1500, f2: 2600, q: .5, g: .5 }); T(d, { t: 1.6, dur: .7, f: 60, f2: 30, g: 1.2 }); N(d, { t: 1.6, dur: .9, f: 500, f2: 150, q: .5, g: 1.2 }); }],
  siren: [9, 1, .95, 900, 10, d => { const F = svf('l', .9); let p1 = 0, p2 = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, u = t / 9, f = 205 + 175 * Math.min(1, t / 2.6) * (.94 + .06 * Math.sin(t * 1.9)) * (t > 6.5 ? Math.max(.25, 1 - (t - 6.5) / 3.4) : 1); p1 += f / SR; p2 += f * 1.189 / SR; const s = 2 * (p1 % 1) - 1 + .8 * (2 * (p2 % 1) - 1); d[i] = F(s, 1500) * .5 * Math.min(1, t * 1.4) * Math.min(1, (1 - u) * 5) * (.85 + .15 * Math.sin(p1 * TAU / 24)); } }],
  roar: [9, 1, 1, 900, 9, d => { N(d, { dur: 8.9, a: 3, f: 90, f2: 260, q: .5, g: 1.4, p: 1.2 }); N(d, { dur: 8.9, a: 3.5, f: 700, f2: 1100, q: .5, g: .45, p: 1.2 }); }],
  wasps: [1.9, 3, .5, 14, 3, d => { for (let i = 0; i < 7; i++) V(d, { t: R() * .3, dur: 1.5, a: .3, p: .8, f: ri(150, 235), f2: ri(150, 235), form: [900, 2100, 3600], breath: .25, rough: .04, g: .22 }); }],
  horn: [1.6, 1, .75, 400, 9, d => { for (const f of [146.8, 220.4]) V(d, { dur: 1.5, a: .05, p: .7, f, form: [500, 1100, 2200], breath: .03, rough: .001, g: .7 }); }],
  bell: [2, 1, .5, 80, 6, d => M(d, { f: 587, g: .6, modes: [[1, .9, .5], [2.02, .5, .35], [2.98, .35, .22], [4.1, .2, .12]] })],
  buzzer: [.9, 1, .5, 80, 6, d => { T(d, { dur: .8, a: .01, p: .3, f: 98, w: 1, g: .4 }); T(d, { dur: .8, a: .01, p: .3, f: 104, w: 1, g: .3 }); }],
  chime: [1.6, 1, .45, 300, 7, d => { M(d, { f: 392, g: .55, modes: [[1, 1, .4], [3.01, .25, .15]] }); M(d, { t: .24, f: 466.2, g: .55, modes: [[1, 1, .4], [3.01, .25, .15]] }); M(d, { t: .48, f: 349.2, g: .55, modes: [[1, 1, .5], [3.01, .25, .15]] }); }],
  announcer: [2.4, 3, .5, 300, 7, d => { const b = ri(118, 150); for (let i = 0, t = 0; t < 2.1; i++) { const L = ri(.1, .26), F = [male, open, ee, uh][R() * 4 | 0]; V(d, { t, dur: L + .05, a: .02, p: .8, f: b * ri(.92, 1.25), f2: b * ri(.85, 1.1), form: F, form2: [male, open, ee, uh][R() * 4 | 0], breath: .12, g: 1 }); if (R() < .4) N(d, { t: t + L, dur: .05, f: 4200, g: .3 }); t += L + (R() < .18 ? .16 : .02); } const H = svf('h', .7), P = svf('l', .7); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(P(H(d[i], 480), 2700) * 2.2); }],
  sting_kill: [2.4, 1, .4, 300, 8, d => { T(d, { dur: 2.2, a: .5, f: 220, f2: 207.7, w: .15, g: .3, p: 2 }); T(d, { t: .3, dur: 2, a: .6, f: 164.8, f2: 155.6, w: .15, g: .25, p: 2 }); }], // a soft falling tone from the speakers: no bang, no boom
  sting_rise: [1.8, 1, .45, 300, 6, d => { for (const [t, f] of [[0, 220], [.13, 293.7], [.26, 329.6]]) T(d, { t, dur: 1.3, f, w: .3, g: .3, p: 2.4 }); }],
  crowd_cheer: [3.2, 2, .5, 400, 6, d => crowd(d, 14, 1.25, 1.12, .5)],
  crowd_gasp: [1.6, 2, .5, 400, 6, d => crowd(d, 11, 1.1, .8, .45)],
  crowd_groan: [2.2, 2, .45, 400, 5, d => crowd(d, 12, .95, .72, .3)],
  phone_click: [.5, 1, .5, 60, 5, d => { M(d, { f: 1250, g: .6, modes: WOOD }); M(d, { t: .07, f: 860, g: .5, modes: WOOD }); N(d, { t: .1, dur: .35, a: .02, f: 2300, q: .6, g: .25, p: .8 }); }],
  caller_m: [2.8, 3, .5, 60, 6, d => line(d, ri(105, 135), male)], caller_f: [2.8, 3, .5, 60, 6, d => line(d, ri(185, 230), female)],
  crowd_laugh: [2.4, 2, .5, 400, 6, d => { for (let i = 0; i < 9; i++) { const w = R() < .5, b = (w ? 230 : 130) * ri(.85, 1.25), t0 = R() * .5, form = w ? female : male; for (let k = 0; k < 6; k++) V(d, { t: t0 + k * ri(.15, .21), dur: .12, f: b * (1.25 - k * .06), f2: b * (1 - k * .05), form, form2: open, breath: .45, g: .3 * (1 - k * .12) }); } N(d, { dur: 2, a: .3, p: 1.8, f: 1200, q: .5, g: .14 }); }],
  crowd_boo: [2.8, 2, .5, 400, 6, d => { for (let i = 0; i < 12; i++) { const w = R() < .4, b = (w ? 180 : 100) * ri(.85, 1.2); V(d, { t: R() * .6, dur: ri(1.2, 2), a: .2, p: 1.1, f: b, f2: b * .86, form: [330, 760, 2200], form2: [300, 680, 2100], breath: .25, g: .16 }); } N(d, { dur: 2.6, a: .4, f: 600, q: .5, g: .2 }); }],
  crowd_murmur: [2.2, 2, .45, 400, 4, d => crowd(d, 10, .9, .97, .22)],
  clink: [.4, 3, .22, 16, 1, d => { M(d, { f: ri(1700, 2900), g: .6, modes: STEEL.map(m => [m[0], m[1], m[2] * .25]) }); if (R() < .5) M(d, { t: .09, f: ri(1500, 2600), g: .4, modes: STEEL.map(m => [m[0], m[1], .03]) }); }],
  tick: [.05, 1, .22, 60, 3, d => M(d, { f: 900, g: .7, modes: [[1, 1, .008], [2.1, .4, .005]] })],
  select: [.3, 1, .35, 60, 4, d => { M(d, { f: 523, g: .6, modes: [[1, 1, .05], [2, .3, .03]] }); M(d, { t: .06, f: 784, g: .5, modes: [[1, 1, .06], [2, .2, .03]] }); }],
  back: [.25, 1, .3, 60, 4, d => M(d, { f: 330, g: .6, modes: [[1, 1, .06], [2, .3, .03]] })],
  splinter: [.4, 2, .6, 34, 4, d => { for (let i = 0; i < 6; i++) M(d, { t: i * ri(.01, .04), f: ri(500, 1400), g: .5, modes: WOOD }); N(d, { dur: .15, f: 2600, g: .5 }); }],
};
function line(d, b, form) { let t = 0; while (t < 2.4) { const L = ri(.09, .2); V(d, { t, dur: L + .04, a: .02, p: .8, f: b * ri(.93, 1.2), f2: b * ri(.85, 1.08), form, form2: [open, ee, uh][R() * 3 | 0], breath: .18, g: 1 }); t += L + (R() < .16 ? .2 : ri(.01, .04)); } N(d, { dur: 2.75, a: .02, p: .15, f: 2600, q: .5, g: .06 }); const H = svf('h', .8), P = svf('l', .8); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(P(H(d[i], 380), 2900) * 2.6); } // a voice down a telephone
function talk(d, b, form) { for (let i = 0, t = 0; t < .75; i++) { const L = ri(.09, .19); V(d, { t, dur: L + .04, a: .02, p: .8, f: b * ri(.95, 1.2), f2: b * ri(.85, 1.05), form, form2: [open, ee, uh][R() * 3 | 0], breath: .2, g: .9 }); t += L + ri(.01, .05); } }

// Beds: [seconds, level, reach, recipe]. The end is blended into the start so they repeat without a seam.
export const LOOPS = {
  forest: [9, .16, 0, d => { slow(d, 'b', 900, 500, .5, .8, 2); slow(d, 'b', 3400, 900, .6, .28, 3); for (let i = 0; i < 9; i++) { const b = ri(4300, 5600), t = ri(0, 8); for (let k = 0; k < 9; k++) T(d, { t: t + k * .05, dur: .03, f: b, g: .035, a: .008 }); } }],
  night: [8, .2, 0, d => { slow(d, 'b', 480, 200, .5, .3, 2); for (const [f, r, o, g] of [[4150, 2.5, 0, .16], [4600, 3, .13, .1], [3700, 1.75, .3, .08]]) for (let t = o; t < 7.9; t += 1 / r) for (let k = 0; k < 3; k++) T(d, { t: t + k * .035, dur: .028, a: .006, f: f * ri(.995, 1.005), g }); }],
  rain: [6, .34, 0, d => { slow(d, 'b', 2900, 200, .4, .9, 2); slow(d, 'b', 7000, 300, .6, .25, 3); scatter(d, 420, t => N(d, { t, dur: .012, f: ri(1500, 5200), q: 3, g: ri(.05, .35) })); scatter(d, 40, t => T(d, { t, dur: .04, f: ri(700, 1300), f2: ri(1500, 2300), g: .08 })); }],
  wind: [10, .34, 0, d => { slow(d, 'b', 330, 200, 1.8, 1.4, 2); slow(d, 'b', 760, 330, 5, .5, 3); }],
  stream: [6, .5, 34, d => { slow(d, 'b', 850, 250, .5, .7, 5); slow(d, 'b', 2400, 400, .6, .3, 4); scatter(d, 150, t => T(d, { t, dur: ri(.02, .07), f: ri(330, 950), f2: ri(700, 1900), g: ri(.03, .14), a: .01 })); }],
  spill: [7, .8, 170, d => { slow(d, 'b', 240, 70, .5, 1.6, 2); slow(d, 'b', 1100, 200, .4, .6, 3); }],
  underwater: [6, .5, 0, d => { slow(d, 'l', 210, 80, .8, 1.5, 3); scatter(d, 26, t => T(d, { t, dur: ri(.05, .12), f: ri(160, 400), f2: ri(300, 700), g: .12, a: .02 })); }],
  fire: [5, .5, 20, d => { slow(d, 'b', 280, 90, .6, .8, 6); scatter(d, 170, t => N(d, { t, dur: ri(.004, .02), f: ri(1200, 5200), q: 1.5, g: ri(.1, .9) })); }],
  motor: [3, .7, 75, d => { let p = 0; const F = svf('l', 1.4); for (let i = 0; i < d.length; i++) { p += 74 * (1 + .008 * Math.sin(i / SR * TAU)) / SR; const t = p % 1; d[i] += F((2 * t - 1) + .6 * (2 * (p * 2.98 % 1) - 1), 950 + 350 * Math.sin(p * TAU / 8)) * .5; } for (let t = 0; t < 2.95; t += .11) M(d, { t, f: 640, g: .16, modes: STEEL.map(m => [m[0], m[1], .03]) }); }],
  crowd: [7, .22, 90, d => { slow(d, 'b', 560, 160, .8, .7, 4); for (let i = 0; i < 26; i++) { const w = R() < .5; V(d, { t: ri(0, 6), dur: ri(.3, .9), f: (w ? 200 : 115) * ri(.9, 1.2), form: w ? female : male, form2: uh, breath: .4, g: .1 }); } }],
  hum: [5, .3, 0, d => { for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] += Math.sin(t * TAU * 60) * .5 + Math.sin(t * TAU * 120) * .28 + Math.sin(t * TAU * 180) * .1; } slow(d, 'b', 1900, 300, .6, .12, 2); scatter(d, 5, t => M(d, { t, f: 1500, g: .12, modes: WOOD })); }],
  flies: [4, .2, 6, d => { for (const f of [178, 203]) { let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += f * (1 + .06 * Math.sin(t * TAU * .5 + f)) / SR; d[i] += (2 * (p % 1) - 1) * .22 * (.5 + .5 * Math.sin(t * TAU * .75 + f)); } } }],
};
function slow(d, k, f, sw, q, g, rate) { const F = svf(k, q), L = d.length, a = R() * 9, b = R() * 9; for (let i = 0; i < L; i++) { const u = i / L * TAU, m = Math.sin(u * rate + a) * .6 + Math.sin(u * (rate + 3) + b) * .4; d[i] += F(R() * 2 - 1, f + sw * m) * g * (.72 + .28 * m); } }

const finish = (d, peak) => { let m = 0, dc = 0; for (let i = 0; i < d.length; i++) dc += d[i]; dc /= d.length; for (let i = 0; i < d.length; i++) { d[i] -= dc; m = Math.max(m, Math.abs(d[i])); } const k = m ? peak / m : 0, fade = Math.min(160, d.length >> 3); for (let i = 0; i < d.length; i++) d[i] *= k; return fade; };
export function renderSound(name) { const s = SOUNDS[name], d = new Float32Array(s[0] * SR | 0); s[5](d); const n = finish(d, .9); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; return d; }
export function renderLoop(name) { const [L, , , fn] = LOOPS[name], x = SR * .5 | 0, w = new Float32Array(L * SR + x), d = new Float32Array(L * SR); fn(w); for (let i = 0; i < d.length; i++) { const u = i / x; d[i] = u < 1 ? w[i] * Math.sqrt(u) + w[i + d.length] * Math.sqrt(1 - u) : w[i]; } finish(d, .8); return d; }
