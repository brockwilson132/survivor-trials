// How people get about before the match: on foot. A scene says where someone should be (r.practice, r.seat) and they walk there round the furniture and
// each other, look before they turn, sit down, get up, and make room when you stand too close. Nobody is moved to a new place in plain sight.
// A scene that starts with people already moving gives practice.from, the place they come in from.
import * as THREE from 'three';
import { ROOMS, roomAt } from './show-facility.js';
import { OVER, stepped } from './bodies-poses.js';
const { sin, cos, abs, min, max, sqrt, hypot, atan2, floor, PI } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, wrap = a => atan2(sin(a), cos(a)), ss = t => (t = cl(t)) * t * (3 - 2 * t);
const CELL = .35, BODY = .24, NEAR = OVER; // grid step, how wide a person is, how far in front of a seat they stand before sitting
/** Paths over the floor of one room. Cells are only tested when somebody first wants to cross them. */
export function floorPlan(G, x0, z0, x1, z1) {
  const w = Math.ceil((x1 - x0) / CELL), h = Math.ceil((z1 - z0) / CELL), N = w * h, ok = new Int8Array(N), cost = new Float32Array(N), from = new Int32Array(N), mark = new Int32Array(N), shut = new Int32Array(N), p = new THREE.Vector3(); let run = 0; const hk = [], hf = [];
  const free = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= h) return false; const k = j * w + i; if (!ok[k]) { const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; p.set(x, 0, z); G.world?.collide?.(p, BODY, 1.7); ok[k] = hypot(p.x - x, p.z - z) < .03 ? 1 : -1; } return ok[k] > 0; };
  const I = x => floor((x - x0) / CELL), J = z => floor((z - z0) / CELL), F = { free: (x, z) => free(I(x), J(z)) };
  const nearest = (x, z) => { const a = I(x), b = J(z); let best = -1, bd = 1e9; for (let r = 0; r < 8 && best < 0; r++) for (let j = b - r; j <= b + r; j++) for (let i = a - r; i <= a + r; i++) { if (max(abs(i - a), abs(j - b)) !== r || !free(i, j)) continue; const d = hypot(x0 + (i + .5) * CELL - x, z0 + (j + .5) * CELL - z); if (d < bd) { bd = d; best = j * w + i; } } return best; };
  F.clear = (ax, az, bx, bz) => { const L = hypot(bx - ax, bz - az), n = Math.ceil(L / (CELL * .5)); for (let i = 1; i < n; i++) if (!F.free(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; };
  const push = (k, f) => { let i = hk.length; hk.push(k); hf.push(f); while (i) { const q = i - 1 >> 1; if (hf[q] <= f) break; hk[i] = hk[q]; hf[i] = hf[q]; i = q; } hk[i] = k; hf[i] = f; };
  const pop = () => { const out = hk[0], k = hk.pop(), f = hf.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hk[i] = hk[c]; hf[i] = hf[c]; i = c; } hk[i] = k; hf[i] = f; } return out; };
  /** Fills out with x, z, x, z ... ending exactly at the goal. Returns false if there is no way, and then the path is a straight line. */
  F.path = (ax, az, bx, bz, out) => { out.length = 0; if (F.clear(ax, az, bx, bz)) { out.push(bx, bz); return true; } const s = nearest(ax, az), g = nearest(bx, bz); if (s < 0 || g < 0) { out.push(bx, bz); return false; } run++; hk.length = hf.length = 0; const gi = g % w, gj = g / w | 0, est = k => { const a = abs(k % w - gi), b = abs((k / w | 0) - gj); return max(a, b) + .414 * min(a, b); }; mark[s] = run; cost[s] = 0; from[s] = -1; push(s, est(s)); let found = false;
    while (hk.length) { const k = pop(); if (shut[k] === run) continue; shut[k] = run; if (k === g) { found = true; break; } const i = k % w, j = k / w | 0; for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { if (!di && !dj || !free(i + di, j + dj) || di && dj && !(free(i + di, j) && free(i, j + dj))) continue; const n = k + dj * w + di, c = cost[k] + (di && dj ? 1.414 : 1); if (shut[n] === run || mark[n] === run && cost[n] <= c) continue; mark[n] = run; cost[n] = c; from[n] = k; push(n, c + est(n)); } }
    if (!found) { out.push(bx, bz); return false; } const L = []; for (let k = g; k >= 0; k = from[k]) L.push(x0 + (k % w + .5) * CELL, z0 + ((k / w | 0) + .5) * CELL); // goal first
    let x = ax, z = az, i = L.length / 2 - 1; while (i > 0) { let n = i - 1; for (let j = 0; j < i; j++) if (F.clear(x, z, L[j * 2], L[j * 2 + 1])) { n = j; break; } x = L[n * 2]; z = L[n * 2 + 1]; out.push(x, z); i = n; } out.push(bx, bz); return true; };
  return F;
}
export function createWalk(G, R) {
  const W = {}, plans = new Map(), queue = [], look = new THREE.Vector3(), rnd = Math.random; let crowd = [];
  const plan = x => { const H = G.world?.hall, k = x > 1100 ? roomAt(x) : 'hall'; let f = plans.get(k); if (!f) { if (k !== 'hall' && ROOMS[k]) { const q = ROOMS[k]; f = floorPlan(G, q.x - q.hx, -q.hz, q.x + q.hx, q.hz); } else if (H?.min) f = floorPlan(G, H.min.x, H.min.z, H.max.x, H.max.z); else f = { free: () => true, clear: () => true, path: (a, b, c, d, o) => { o.length = 0; o.push(c, d); return true; } }; plans.set(k, f); } return f; };
  /** Everybody's next place is a new scene: they start there, or at practice.from. */
  W.cut = () => { queue.length = 0; for (const r of R.list) { r.w = null; r.vel?.set(0, 0, 0); } }; W.reset = () => { plans.clear(); W.cut(); };
  W.off = r => { if (r.w) { r.w = null; r.vel.set(0, 0, 0); } };
  /** True once they are where they were asked to be. */
  W.there = r => !r.w || !r.w.go && (r.seat ? r.w.sit >= 1 : hypot(r.w.x - r.practice.pos.x, r.w.z - r.practice.pos.z) < .3);
  /** Properly sitting. */
  W.sat = r => !r.w || r.w.sit >= 1;
  /** The point n metres before the end of the way from a to b, so nobody has to cross a whole hall in front of you. */
  const part = (a, b, n) => { const L = []; plan(a.x).path(a.x, a.z, b.x, b.z, L); let x = b.x, z = b.z; for (let i = L.length - 4; i >= -2; i -= 2) { const px = i < 0 ? a.x : L[i], pz = i < 0 ? a.z : L[i + 1], d = hypot(px - x, pz - z); if (d >= n) return { x: x + (px - x) * n / d, z: z + (pz - z) * n / d }; n -= d; x = px; z = pz; } return a; };
  const make = r => { const p = r.practice, a = p.from && p.within ? part(p.from, p.pos, p.within) : p.from || p.pos, seated = !p.from && r.seat; r.poseNow = null; return r.w = { x: a.x, z: a.z, y: p.pos.y, yaw: p.from ? atan2(-(p.pos.x - a.x), -(p.pos.z - a.z)) : p.yaw, turn: 0, v: 0, go: false, wait: p.from ? .2 + (r.ix * .37 % 1) * 1.6 : .2, path: [], i: 0, want: false, gx: a.x, gz: a.z, sit: seated ? 1 : 0, q: seated || null, best: 1e9, stuck: 0, ghost: 0, back: false, look: null, lookT: rnd() * 3, pace: 1.14 + (r.ix * .619 % 1) * .26 + .14 * (r.skill?.stamina ?? .4) }; };
  const at = (r, w) => { r.pos.set(w.x, w.y, w.z); r.yaw = w.yaw; };
  const turn = (w, to, dt, fast) => { const e = wrap(to - w.yaw), top = min(abs(e) * 4.2, fast); w.turn += (Math.sign(e) * top - w.turn) * min(1, dt * 9); const s = w.turn * dt; w.yaw = wrap(w.yaw + (abs(s) > abs(e) && s * e > 0 ? e : s)); return abs(e); };
  const ask = (r, w) => { if (!w.want) { w.want = true; queue.push(r); } };
  /** Once a frame before the steps: who is on the floor, and one path for whoever has waited longest. */
  W.frame = () => { crowd = R.list.filter(r => r.w && r.practice); let r; while ((r = queue.shift())) { const w = r.w; if (!w?.want) continue; w.want = false; if (!w.go) continue; plan(w.x).path(w.x, w.z, w.gx, w.gz, w.path); w.i = 0; w.best = 1e9; break; } };
  const front = (q, o) => { o.x = q.pos.x + q.out.x * NEAR; o.z = q.pos.z + q.out.z * NEAR; return o; }, F = { x: 0, z: 0 };
  W.step = (r, dt) => { const p = r.practice, w = r.w || make(r), P = R.player?.pos; w.y = p.pos.y;
    if (abs(p.pos.x - w.x) > 60) { r.w = null; make(r); at(r, r.w); return; } // sent to another room
    if (r.down > 0) { w.v = 0; w.go = false; w.sit = 0; w.q = null; r.vel.set(0, 0, 0); if (hypot(p.pos.x - w.x, p.pos.z - w.z) < .7) { w.x += (p.pos.x - w.x) * min(1, dt * 8); w.z += (p.pos.z - w.z) * min(1, dt * 8); } at(r, w); return; }
    const q = r.seat;
    // getting up, sitting down
    if (w.q && w.q !== q) { w.sit = max(0, w.sit - dt / (w.q.over ? 1.75 : 1.05)); front(w.q, F); const k = w.q.over ? stepped(w.sit) : ss((w.sit - .1) / .8); w.x = F.x + (w.q.pos.x - F.x) * k; w.z = F.z + (w.q.pos.z - F.z) * k; r.vel.set(0, 0, 0); if (!w.rose) { w.rose = true; r.poseNow = null; } if (!w.sit) { w.q = null; w.rose = false; w.wait = .1; } at(r, w); return; }
    if (w.q) { w.sit = min(1, w.sit + dt / (q.over ? 1.95 : 1.25)); front(q, F); const k = q.over ? stepped(w.sit) : ss((w.sit - .15) / .75); w.x = F.x + (q.pos.x - F.x) * k; w.z = F.z + (q.pos.z - F.z) * k; turn(w, q.yaw, dt, 1.6); r.vel.set(0, 0, 0); glance(r, w, P, dt); at(r, w); return; }
    // where to: in front of the seat, or the spot, or a step back from somebody who crowds it
    let gx = p.pos.x, gz = p.pos.z; if (q) { front(q, F); gx = F.x; gz = F.z; } else if (P) { const d = hypot(gx - P.x, gz - P.z), near = hypot(w.x - P.x, w.z - P.z); if (d > .85) w.back = false; else if (near < .58) w.back = true; if (w.back) { let ax = w.x - P.x, az = w.z - P.z; const l = hypot(ax, az) || 1; ax = P.x + ax / l * .84; az = P.z + az / l * .84; if (plan(ax).free(ax, az)) { gx = ax; gz = az; } } }
    const D = hypot(gx - w.x, gz - w.z), moved = hypot(gx - w.gx, gz - w.gz); if (!w.go && D > (w.back ? .10 : .16)) { w.go = true; w.gx = gx; w.gz = gz; w.path.length = 0; w.stuck = 0; w.shuffle = D < .6 && plan(w.x).clear(w.x, w.z, gx, gz); if (w.shuffle) { w.path.push(gx, gz); w.i = 0; w.best = 1e9; } else { w.wait = max(w.wait, .22 + rnd() * .25); ask(r, w); } } else if (w.go && moved > .25) { w.gx = gx; w.gz = gz; if (w.shuffle && D < .7) { w.path[0] = gx; w.path[1] = gz; } else { w.shuffle = false; ask(r, w); } }
    let vx = 0, vz = 0; if (w.go) {
      if (!w.path.length || (w.wait -= dt) > 0) { slow(w, dt); w.look ||= look0(w); w.look.set(gx, w.y + 1.5, gz); w.lookT = .6; } // look where you are going, then go
      else { const n = w.path.length / 2, last = w.i >= n - 1, tx = w.path[w.i * 2], tz = w.path[w.i * 2 + 1]; let dx = tx - w.x, dz = tz - w.z; const d = hypot(dx, dz); if (!last && d < .38) w.i++; let rem = d; for (let i = w.i; i < n - 1; i++) rem += hypot(w.path[i * 2 + 2] - w.path[i * 2], w.path[i * 2 + 3] - w.path[i * 2 + 1]);
        if (last && d < .035 || last && d < .12 && w.v < .12) { w.go = w.shuffle = false; w.v = 0; w.stuck = 0; w.wait = .15; }
        else { dx /= d || 1; dz /= d || 1; let top = w.shuffle ? .55 : w.pace, sx = 0, sz = 0; if (w.ghost > 0) w.ghost -= dt;
          // give way to people; the player most of all
          for (let i = crowd.length; i >= 0; i--) { const o = crowd[i], me = i === crowd.length; if (o === r) continue; const ox = me ? P?.x : o.w?.x, oz = me ? P?.z : o.w?.z; if (ox === undefined || !me && w.ghost > 0) continue; const ax = ox - w.x, az = oz - w.z, l = hypot(ax, az), R0 = me ? 1.5 : 1.15; if (l > R0 || l < .01) continue; const f = (ax * dx + az * dz) / l; if (f < .1 && l > .5) continue; const k = (R0 - l) / R0, side = (dx * az - dz * ax) > 0 ? 1 : -1; sx += dz * side * k * 1.5; sz -= dx * side * k * 1.5; if (l < .55) { sx -= ax / l * .8; sz -= az / l * .8; } if (f > .6 && l < (me ? .95 : .7)) top *= me ? .25 : .45; if (me && l < .62 && f > .3) top = 0; }
          if (sx || sz) { const nx = dx + sx, nz = dz + sz, l = hypot(nx, nz) || 1, ax = nx / l, az = nz / l; if (plan(w.x).free(w.x + ax * .3, w.z + az * .3) || !plan(w.x).free(w.x, w.z)) { dx = ax; dz = az; } }
          let e = 0; if (!w.shuffle) { e = turn(w, atan2(-dx, -dz), dt, w.v < .4 ? 2.9 : 2.3); top *= e > 1.15 ? 0 : e > .5 ? .55 : 1; } else turn(w, q ? q.yaw : p.yaw, dt, 1.8);
          top = min(top, sqrt(2 * 1.25 * max(0, rem - .02)) + .06); w.v += cl(top - w.v, -3.2 * dt, 1.9 * dt); const s = min(w.v * dt, last ? d : 9); vx = dx * w.v; vz = dz * w.v; w.x += dx * s; w.z += dz * s;
          w.look ||= look0(w); if (w.lookT < .4) { const m = min(w.i + (d < 1.2 && !last ? 1 : 0), n - 1); w.look.set(w.path[m * 2], w.y + 1.35, w.path[m * 2 + 1]); w.lookT = .4; } w.lookT -= dt; if (hypot(w.look.x - w.x, w.look.z - w.z) < 1) w.look = null;
          if (rem < w.best - .15) { w.best = rem; w.stuck = 0; } else if ((w.stuck += dt) > 2.4) { w.stuck = 0; w.ghost = 1.6; w.best = 1e9; ask(r, w); } } } }
    else { slow(w, dt); const to = q ? q.yaw : p.yaw, e = abs(wrap(to - w.yaw)); if (e < .5) w.seen = false; else if (e > .7 && !w.seen && abs(w.turn) < .05) { w.seen = true; w.wait = max(w.wait, .28); } if (e > .3 && r.poseNow === 'sit') w.wait = 1; /* off the floor first */ /* the head goes first, once, then the feet */ if (e > .5) { w.look ||= look0(w); w.look.set(w.x - sin(to) * 3, w.y + 1.5, w.z - cos(to) * 3); w.lookT = .5; } if (w.wait > 0) w.wait -= dt; else if (e > .02) turn(w, to, dt, 2.4); else w.turn = 0; if (q && e < .3 && D < .2) { w.q = q; w.sit = 0; r.poseNow = null; } else if (e < .5) glance(r, w, P, dt); }
    r.vel.set(vx, 0, vz); at(r, w); };
  const look0 = w => w._l ||= new THREE.Vector3(), slow = (w, dt) => { w.v = max(0, w.v - 3 * dt); };
  /** Standing or sitting about, people look at whoever is near, at each other, and away again. */
  function glance(r, w, P, dt) { if ((w.lookT -= dt) > 0) return; w.lookT = 1.4 + rnd() * 3.4; w.look = null; const pd = P ? hypot(P.x - w.x, P.z - w.z) : 99, warm = r.temper?.warmth ?? .5; if (pd < 1.3 || pd < 4.5 && rnd() < .2 + warm * .35) { w.look = look0(w); w.look.copy(R.player.eye?.y ? R.player.eye : P); if (!R.player.eye?.y) w.look.y += 1.6; if (pd < 1.3) w.lookT = .3; return; } if (rnd() < .55) { let b = null, bd = 16; for (const o of crowd) { if (o === r || !o.w) continue; const d = (o.w.x - w.x) ** 2 + (o.w.z - w.z) ** 2, k = d * (o.w.v > .3 ? .4 : 1) * (.6 + rnd()); if (d < 30 && k < bd) { bd = k; b = o; } } if (b) { w.look = look0(w); w.look.set(b.w.x, b.w.y + (b.w.sit > .5 ? 1.15 : 1.58), b.w.z); } } }
  return W;
}
