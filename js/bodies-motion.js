// Recorded motion on the game's bodies: whose walk is whose, how clips are read into a pose, and feet that stay where they are put.
import { I } from './bodies-poses.js';
import { CH, CLIPS, DATA } from './bodies-clips.js';
const { sin, cos, PI, max, min, abs, sqrt, hypot, atan2, floor } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, wrap = a => atan2(sin(a), cos(a)), ss = t => (t = cl(t)) * t * (3 - 2 * t), Q = 1 / 8192;
// How somebody walks, how they stand, and what else they do with their arms while they wait.
const WAYS = [['neutral', 'neutral', 'pockets'], ['heavy', 'heavy', 'folded'], ['proud', 'proud', 'behind'], ['sides', 'neutral', 'hips'], ['swing', 'angry', 'hips'], ['neutral', 'low', 'folded'], ['rushed', 'neutral', 'behind'], ['low', 'low', 'pockets'], ['heavy', 'neutral', 'hips'], ['strut', 'proud', 'folded'], ['swing', 'heavy', 'behind'], ['sides', 'angry', 'folded']];
const RUNS = ['c', 'a', 'jog', 'e', 'd', 'b'].filter(k => CLIPS['run_' + k]);
export const wayOf = n => { const w = WAYS[abs(n | 0) % WAYS.length]; return { walk: 'walk_' + w[0], run: 'run_' + RUNS[abs(n | 0) % RUNS.length], idle: 'idle_' + w[1], wait: 'idle_' + w[2], talk: n % 2 ? 'talk_a' : 'talk_b', off: (n * 3.7) % 9, every: 17 + n % 9 }; };
/** Mixes a clip into v by k. t counts frames and wraps; a clip that plays once is held at its ends. from, to: which part of the pose. */
export function mix(v, name, t, k, once = false, from = 0, to = CH) { const c = CLIPS[name]; if (!c || k <= 0) return; let i, j, f; if (once) { t = cl(t, 0, c.n - 1); i = floor(t); j = min(i + 1, c.n - 1); f = t - i; } else { t = ((t % c.n) + c.n) % c.n; i = floor(t); f = t - i; j = (i + 1) % c.n; if (i >= c.n) i = 0; } const a = c.at + i * CH, b = c.at + j * CH; for (let n = from; n < to; n++) { const x = DATA[a + n]; v[n] += ((x + (DATA[b + n] - x) * f) * Q - v[n]) * k; } }
const natural = (name, sp) => sqrt(max(.16, sp / CLIPS[name].sp));
/** The length of one full step cycle, in metres, for somebody walking that way at that speed. */
export const strideOf = (way, sp, back, legL) => { const n = back ? 'walk_back' : way.walk; return CLIPS[n].L * legL * natural(n, sp); };
/** A walk, on top of the plain one already in v. Backwards has its own clip; sideways keeps the plain step. */
export function walkOn(v, c) { const w = c.way, back = c.df < -.3, n = back ? 'walk_back' : w.walk, k = cl(c.sp / .4) * cl((abs(c.df) - .3) / .4) * (1 - cl(c.limp * 2.5)); if (k <= 0) return; const g = natural(n, c.sp), low = v[I.sp] - .03; mix(v, n, c.ph * CLIPS[n].n, k); const e = 1 + (g - 1) * k; v[I.RF + 2] *= e; v[I.LF + 2] *= e; v[I.hy] -= max(0, e - 1) * .05; const a = 1 + (min(g, 1.5) - 1) * .5 * k; v[I.sw] *= a; v[I.RH + 2] = .1 + (v[I.RH + 2] - .1) * a; v[I.LH + 2] = .1 + (v[I.LH + 2] - .1) * a; v[I.sp] += low * .6 * k; }
/** Creeping along bent over, hands ready, setting each foot down with care. Recorded very slow; here the steps are longer, and somebody hiding goes lower. */
const creep = sp => 1.2 * sqrt(max(.2, sp / CLIPS.walk_sneak.sp));
export const sneakStride = (sp, legL) => CLIPS.walk_sneak.L * legL * creep(sp);
export function sneakOn(v, c) { const C = CLIPS.walk_sneak, k = cl(c.sp / .4) * cl((c.df - .1) / .4) * (1 - cl(c.limp * 2)); if (!C || k <= 0) return; const g = creep(c.sp); mix(v, 'walk_sneak', c.ph * C.n, k); const q = 1 + (g - 1) * k; for (const f of [I.RF, I.LF]) { v[f + 2] *= q; v[f + 1] *= 1 + 2 * k; } v[I.hy] -= .17 * k; v[I.dp] -= .06 * k; }
/** Getting up off the ground, u from 0 to 1. */
export function riseOn(v, u, front) { const n = front ? 'rise_front' : 'rise'; mix(v, n, cl(u) * (CLIPS[n].n - 1), 1, true); if (front) return; /* whoever was recorded threw their arms out for balance; that reads as waving */ for (const h of [I.RH, I.LH]) { v[h] = min(v[h], .30); v[h + 1] = min(v[h + 1], -.42); v[h + 2] = max(v[h + 2], -.10); } }
/** The length of one full stride at a run. */
export const runStride = (way, sp, legL) => { const C = CLIPS[way.run]; return C.L * legL * sqrt(max(.35, sp / C.sp)); };
/** A run, on top of the one made by code. Faster is longer and higher: the legs reach farther, the heel comes up, the arms drive and the body leans. */
export function runOn(v, c) { const n = c.way.run, C = CLIPS[n], k = cl((c.df - .2) / .5) * (1 - cl(c.limp * 2)); if (!C || k <= 0) return; const g = sqrt(cl(c.sp / C.sp, .35, 2.2)), e = g - 1, slump = v[I.sp]; mix(v, n, c.ph * C.n, k); const q = 1 + e * k; for (const f of [I.RF, I.LF]) { v[f + 2] *= q; v[f + 1] *= 1 + e * 1.1 * k; } for (const h of [I.RH, I.LH]) { v[h + 1] += (v[h + 1] + .55) * e * .8 * k; v[h + 2] = .2 + (v[h + 2] - .2) * (1 + e * .9 * k); } v[I.sw] *= q; v[I.hw] *= q; v[I.hy] -= max(0, e) * .11 * k; const lean = cl(c.sp / 4.7, 0, 1.2) * .07 * k; v[I.hp] += lean; v[I.dp] -= lean * .8; }
// The people recorded were slimmer than anybody in a jacket: hands on hips and folded arms are brought in until they touch.
const FIT = { idle_hips: v => { for (const h of [I.RH, I.LH]) { v[h] -= .13; v[h + 1] += .04; v[h + 2] += .05; } }, idle_folded: v => { v[I.RH] += .12; v[I.RH + 1] += .02; v[I.RH + 2] -= .01; v[I.LH] += .06; v[I.LH + 2] -= .05; for (const e of [I.RE, I.LE]) { v[e] *= .55; v[e + 1] = -.8; } v[I.RG] = max(v[I.RG], .45); v[I.LG] = max(v[I.LG], .45); } }; let was;
/** One way of standing, k strong. */
const still = (v, n, t, k, from, to) => { const f = FIT[n]; if (!f || k <= 0) return mix(v, n, t * CLIPS[n].fps, k, false, from, to); (was ||= new Float32Array(I.N)).set(v); mix(v, n, t * CLIPS[n].fps, 1, false, from, to); f(v); if (k < 1) for (let i = 0; i < I.N; i++) v[i] = was[i] + (v[i] - was[i]) * k; };
/** Arms folded. */
export const foldOn = (v, c) => { if (c.way) still(v, 'idle_folded', c.t + c.way.off, 1, I.sp, I.RF); };
/** Standing about. Now and then they change how they stand; not with something in their hands. */
export function standOn(v, c) { const w = c.way, t = c.t + w.off, n = floor(t / w.every), u = t - n * w.every, e = n % 2 ? min(ss(u / 1.6), ss((w.every - u) / 1.6)) : 0, busy = c.full ? 0 : e, lean = v[I.sp] - .03; still(v, w.idle, t, 1); if (busy > 0) still(v, w.wait, t, busy, I.hx, I.RF); v[I.sp] += lean * .6; const bow = v[I.hp] + v[I.sp] + v[I.dp] - .14; if (bow > 0) v[I.dp] -= bow * .85; /* eyes up: nobody here studies the floor */ }
/** Talking with their hands: small gestures close to the body, larger for warm people, with pauses in between. */
export function talkOn(v, c) { const w = c.way, C = CLIPS[w.talk]; const t = (c.t * .82 + w.off) * C.fps, big = (.26 + .34 * (c.warm ?? .5) + (w.off % 1.3) * .08) * (c.sit ? .8 : 1), say = .35 + .65 * ss((sin(c.t * .9 + w.off * 3) + sin(c.t * .37 + w.off) + .7) / 1.2), k = big * say; mix(v, w.talk, t, k, false, I.RH, I.RF); for (const i of [I.RH, I.LH]) { v[i] = min(v[i], .24); v[i + 1] = min(v[i + 1], -.12); } if (!c.sit) mix(v, w.talk, t, .45, false, I.sp, I.RH); }
/** Sitting down or getting up; s is how far down they are, 0 to 1. */
export function seatOn(v, c, up) { const n = (up ? 'up_' : 'sit_') + (c.seed % 1 > .5 ? 'a' : 'b'), C = CLIPS[n], s = cl(c.seat ?? 1); const sp = v[I.sp], dp = v[I.dp]; mix(v, n, (up ? 1 - s : s) * (C.n - 1), 1, true); /* the people recorded bowed deep over a low chair; at a table that puts a face in the soup */ v[I.sp] = sp + (v[I.sp] - sp) * .55; v[I.dp] = dp + (v[I.dp] - dp) * .6; }

/** Two feet that hold their place on the floor. While walking, a foot that is down stays down; standing, the body can turn and drift over them until one has to step. */
export class Feet {
  constructor() { this.f = [0, 1].map(() => ({ ex: 0, ez: 0, ey: 0, x: 0, z: 0, y: 0, held: false, t: -1, fx: 0, fz: 0, fy: 0, lift: 0, lx: 0, lz: 0, up: 0 })); this.rest = 0; this.new = true; }
  reset() { this.new = true; }
  /** v: the pose, changed in place. x, z, yaw: where the body's root is. on: false lets go of the floor softly. step: pick up a foot that slides. */
  step(v, leg, x, z, yaw, sp, dt, on, step = false) { const c = cos(yaw), s = sin(yaw), go = sp > .22, F = this.f; this.rest = go ? 0 : this.rest + dt; let worst = -1, wd = 0;
    for (let i = 0; i < 2; i++) { const f = F[i], k = i ? I.LF : I.RF, sd = i ? -1 : 1, lx = v[k] * sd, lz = -v[k + 2] * leg, wx = x + lx * c + lz * s, wz = z - lx * s + lz * c, wy = yaw - v[k + 4] * sd; f.wx = wx; f.wz = wz; f.wy = wy; f.lift = 0;
      if (this.new) { f.ex = f.ez = f.ey = 0; f.held = false; f.t = -1; }
      if (!on || this.new) { f.held = false; f.t = -1; const e = Math.exp(-dt * 8); f.ex *= e; f.ez *= e; f.ey *= e; continue; }
      if (go && f.t >= 0) f.t = -1, f.held = false;
      if (go && v[k + 1] > .014 || v[k + 1] > .06) { f.held = false; const e = Math.exp(-dt * 9); f.ex *= e; f.ez *= e; f.ey *= e; f.lift = min(.03, hypot(f.ex, f.ez) * .3); continue; }
      if (f.t >= 0) { f.t += dt / .36; const u = ss(f.t); f.ex = (f.fx - wx) * (1 - u); f.ez = (f.fz - wz) * (1 - u); f.ey = wrap(f.fy - wy) * (1 - u); f.lift = sin(PI * cl(f.t)) * f.h; if (f.t >= 1) { f.t = -1; f.held = false; } else continue; }
      if (!f.held) { f.held = true; f.x = wx + f.ex; f.z = wz + f.ez; f.y = wy + f.ey; }
      f.ex = f.x - wx; f.ez = f.z - wz; f.ey = wrap(f.y - wy); const d = hypot(f.ex, f.ez), top = go ? .15 : .24; if (d > top) { f.ex *= top / d; f.ez *= top / d; f.x = wx + f.ex; f.z = wz + f.ez; } if (abs(f.ey) > .8) { f.ey = Math.sign(f.ey) * .8; f.y = wy + f.ey; }
      if (!go) { const big = d / .11 + abs(f.ey) / .40, set = this.rest > .7 && (d > .04 || abs(f.ey) > .18); if ((big > 1 || set) && big > wd) { wd = big; worst = i; } } }
    if (worst >= 0 && F[1 - worst].t < 0) { const f = F[worst]; f.t = 0; f.fx = f.x; f.fz = f.z; f.fy = f.y; f.h = .018 + min(.045, hypot(f.ex, f.ez) * .22 + abs(f.ey) * .03); }
    // Whatever still slides, in any pose, is picked up and put down like a step.
    const first = this.new; this.new = false; for (let i = 0; i < 2; i++) { const f = F[i], k = i ? I.LF : I.RF, sd = i ? -1 : 1; if (f.ex || f.ez || f.ey || f.lift) { const ax = f.wx + f.ex - x, az = f.wz + f.ez - z; v[k] = (ax * c - az * s) * sd; v[k + 2] = -(ax * s + az * c) / leg; v[k + 4] -= f.ey * sd; v[k + 1] += f.lift; } const X = f.wx + f.ex, Z = f.wz + f.ez, slip = first || !step ? 0 : hypot(X - f.lx, Z - f.lz) / dt; f.lx = X; f.lz = Z; f.up += (cl((slip - .15) * .08, 0, .07) - f.up) * (1 - Math.exp(-dt * 26)); if (f.up > .002) v[k + 1] = max(v[k + 1], f.up); } }
}
