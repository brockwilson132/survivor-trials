// Getting about: gaits, paths, climbing, swimming, unsticking. Cheap when far from the player.
import * as THREE from 'three';
import { cl } from './rivals-bridge.js';
export const GAIT = { still: 0, crawl: .45, sneak: 1.0, walk: 1.65, jog: 2.9, run: 4.7 };
const d = new THREE.Vector3(), o = new THREE.Vector3();
export function createMove(G, R, X) {
  const queue = [], rnd = () => G.rng(); let credit = 1;
  const V = { stuck: 0, warps: 0, paths: 0 };
  V.reset = () => { queue.length = 0; V.stuck = V.warps = V.paths = 0; };
  /** Ask to be somewhere. Repeated calls with much the same place cost nothing. */
  V.go = (r, to, gait = 'walk', near = 1) => { const m = r.mind; m.gait = gait; m.near = near; m.direct = false;
    if (m.hasDest && m.dest.distanceToSquared(to) < 4) { return !m.arrived; } m.dest.copy(to); m.hasDest = true; m.arrived = false; m.noPath = 0; if (!m.queued) { m.queued = true; queue.push(r); } return true; };
  /** Close quarters: straight at a point, no path. */
  V.steer = (r, x, z, speed) => { const m = r.mind; m.direct = true; m.sx = x; m.sz = z; m.sv = speed; };
  V.stop = r => { const m = r.mind; m.hasDest = false; m.direct = false; m.path = null; m.arrived = true; m.gait = 'still'; r.vel.set(0, 0, 0); };
  // At most one path a frame for everybody. Bigger steps (tests) get the same rate per second.
  V.solve = dt => { credit = Math.min(Math.max(1, dt * 40), credit + dt * 40); while (queue.length && credit >= 1) { const r = queue.shift(), m = r.mind; m.queued = false; if (!r.alive || !m.hasDest) continue; credit--; V.paths++; let A = r.pos;
      if (m.lostN > 2) { const a = rnd() * 6.28, L = 5 + rnd() * 9; A = o.set(r.pos.x + Math.cos(a) * L, Math.max(r.pos.y, X.level() - 1.35) + (m.lostN % 3 - 1) * 2, r.pos.z + Math.sin(a) * L); } // nowhere from here: try from a few steps away
      let p = X.path(A, m.dest); if (!p && r.climbing && m.trunk) p = X.path(m.trunk[0], m.dest) || X.path(m.trunk[1], m.dest); /* half way up there is nowhere to start from, so finish the climb or go back down */ if (p && r.weak?.kind === 'swim' && !r.swimming && R.need < -50 && p.some(q => q.kind === 'swim')) p = null; m.path = p; m.pi = 0; m.pathT = R.now;
      if (!p) { m.lostN++; m.noPath++; m.fails++; if (m.noPath < 2) { m.dest.x += (rnd() - .5) * 8; m.dest.z += (rnd() - .5) * 8; m.queued = true; queue.push(r); } else { m.hasDest = false; m.arrived = true; m.failed = true; } }
      else { m.lostN = 0; while (m.pi < p.length - 1 && Math.hypot(p[m.pi].x - r.pos.x, p[m.pi].z - r.pos.z) < .6 && Math.abs(p[m.pi].y - r.pos.y) < .8) m.pi++; if (m.pi < p.length - 1 && r.pos.distanceTo(p[m.pi + 1]) < p[m.pi].distanceTo(p[m.pi + 1]) + .2) m.pi++; m.failed = false; m.prog = 1e9; m.progT = R.now; } } };
  const cost = (r, n) => { const v = r.vitals; v.stamina = Math.max(0, (v.stamina ?? 1) - n * (1.4 - .8 * r.skill.stamina)); };
  V.cost = cost;
  V.speed = (r, gait) => { const f = r.fx, st = r.vitals.stamina ?? 1; let s = GAIT[gait] * (.9 + .22 * r.skill.stamina) * (f?.speed ?? 1); if (s > 2 && st < .22) s = 1.4 + s * .25; if (r.tangled > 0) s *= .12; if (r.age > 50) s *= .93; return s; };
  /** The surface at a point. Nobody belongs under the open ground, so where a slope is over their head the answer is the slope, never nothing and never a root buried in it. */
  const soil = (x, z) => { const h = X.height(x, z); return h > -1e8 ? h : null; }, floorAt = (x, y, z) => { const g = X.ground(x, y, z), h = soil(x, z); return g === null ? h : h !== null && h > g ? h : g; };
  /** Whatever moved them (a short cut through a rise, a trunk on a slope, a shove, an old save), their feet are on top of the ground again in the same frame. A foot's depth is left to the walking, which smooths it out. */
  const surface = r => { const p = r.pos, h = soil(p.x, p.z); if (h === null || h - p.y <= .35) return; p.y = h - .35; r.mind.gy = Math.max(r.mind.gy ?? h, h); if (r.falling) { afoot(r); p.y = h; } };
  /** One frame of motion. near: collide and stand on real ground. */
  V.step = (r, dt, near) => { move(r, dt, near); surface(r); };
  const move = (r, dt, near) => {
    const m = r.mind, p = r.pos; if (m.held || r.down > 0 || m.fight?.phase === 'stagger' || r.flinch > R.now && !r.swimming && !r.climbing) { r.vel.set(0, 0, 0); r.exertion = .4; if (r.shoved) reel(r, dt, near); V.stand(r, dt, near); return; }
    r.shoved = null; let tx, tz, ty = null, sp, rung = false, q;
    if (m.direct) { tx = m.sx; tz = m.sz; sp = m.sv * (r.fx?.speed ?? 1) * (r.tangled > 0 ? .15 : 1); if ((r.vitals.stamina ?? 1) < .15) sp *= .7; }
    else { if (!m.path || !m.hasDest) { r.vel.set(0, 0, 0); r.exertion = m.act ? .3 : .05; V.stand(r, dt, near); return; }
      q = m.path[m.pi]; const last = m.pi >= m.path.length - 1, dh = Math.hypot(q.x - p.x, q.z - p.z), dv = Math.abs(q.y - p.y);
      if (dh < (last ? Math.max(.4, m.near) : .55) && (dv < 1 || r.swimming)) { if (last) { if (!r.swimming && dv > .3) { const g = X.ground(p.x, q.y + .2, p.z); if (g !== null && Math.abs(g - q.y) < .7) p.y = m.gy = g; } m.arrived = true; m.hasDest = false; m.path = null; r.vel.set(0, 0, 0); m.gait = 'still'; return; } m.pi++; q = m.path[m.pi]; m.prog = 1e9; m.progT = R.now; }
      tx = q.x; tz = q.z; ty = q.y; rung = q.kind === 'climb'; sp = V.speed(r, m.gait); }
    if (R.now - (r.flinchAt ?? -9) < 2.5) sp *= .5; // nobody runs at once from a blow
    d.set(tx - p.x, 0, tz - p.z); const h = d.length(), dy = ty === null ? 0 : ty - p.y, dep = X.depth(p.x, p.y, p.z);
    // up a trunk, down a ladder
    if (ty !== null && (rung && Math.abs(dy) > .35 || Math.abs(dy) > .9 && Math.abs(dy) > h * 1.15) && !(dep > 1.1 && dy < 0)) {
      r.climbing = true; m.hang = R.now; r.swimming = false; afoot(r); if (m.trunk?.[0] !== q) m.trunk = [q, m.path[m.pi - 1] || q]; let cs = (dy > 0 ? .55 + 1.15 * r.skill.climb : 1.1 + 1.1 * r.skill.climb) * (r.fx?.speed ?? 1) * (.6 + .4 * Math.min(r.fx?.grip?.left ?? 1, r.fx?.grip?.right ?? 1)) * ((r.vitals.stamina ?? 1) < .08 ? .4 : 1) * (m.gait === 'run' ? 1.15 : 1); cs = Math.max(cs, dy > 0 ? .35 : .6); // hurt and spent, still a hand at a time
      const L = Math.hypot(h, dy), k = Math.min(1, Math.max(cs, .24) /* the weakest still get there, hand over hand */ * dt / L); p.x += d.x * k; p.z += d.z * k; p.y += dy * k; r.vel.set(0, Math.sign(dy) * cs, 0); r.exertion = .75 - r.skill.climb * .5; cost(r, dt * .03 * (1.05 - r.skill.climb)); if (h > .15) V.face(r, d.x, d.z, dt); progress(r, L); return; }
    if (r.climbing && m.direct && !(dep > .5)) { // something else came up half way: down the trunk first, or over the edge if the top is right there. Nobody just lets go
      const g = X.ground(p.x, p.y + .6, p.z) ?? X.height(p.x, p.z), low = Math.max(g, X.level() - 1.3); if (p.y - low > .5) { const t = m.trunk?.find(n => n.y > p.y - .2 && n.y < p.y + 1.1 && (X.ground(n.x, n.y + .3, n.z) ?? -99) > n.y - .6); m.hang = R.now; if (t) { const k = Math.min(1, 1.6 * dt / Math.max(.01, t.distanceTo(p))); p.x += (t.x - p.x) * k; p.y += (t.y - p.y) * k; p.z += (t.z - p.z) * k; r.vel.set(0, 1.6, 0); if (k < 1) return; } else { p.y -= Math.min(p.y - low, dt * 2.8); r.vel.set(0, -2.8, 0); r.exertion = .6; return; } } }
    r.climbing = false;
    if (h > .001) d.multiplyScalar(1 / h);
    let y = p.y;
    let bed = p.y; if (dep > .9 || r.swimming) { const g = X.ground(p.x, p.y + Math.max(0, dep) - .58, p.z); if (g !== null) bed = g; else bed = X.height(p.x, p.z); }
    if (dep > 1.15 && p.y + dep - bed > 1.15) { // out of depth
      if (!r.swimming) { r.swimming = true; afoot(r); G.water?.splash?.(p, .5); X.noise(r, .25 * (1 - .6 * r.skill.swim)); } const sw = r.skill.swim * (r.weak?.kind === 'swim' ? 0 : 1); sp = (.55 + 1.05 * sw) * (r.fx?.speed ?? 1) * ((r.vitals.stamina ?? 1) < .1 ? .55 : 1); const st = r.vitals.stamina ?? 1, wild = R.surging ? 2.4 : 1; if (st < .16 && wild === 1) { sp *= .66; r.exertion = .35; } else { cost(r, dt * .016 * (1.1 - sw) * wild); r.exertion = .72 - .35 * sw; }
      const srf = p.y + dep; y = srf - 1.32; const f = X.flow(p.x, p.z); if (f) { p.x += (f.x || 0) * dt * .35 * (1 - sw * .6); p.z += (f.z || f.y || 0) * dt * .35 * (1 - sw * .6); }
      sp = Math.max(sp, G.match?.closing ? .75 : .32); const tired = st < .03 || r.weak?.kind === 'swim' || r.fx?.crawl; r.breath = cl((r.breath ?? 1) + (tired ? -dt / (G.match?.closing ? 160 : r.weak?.kind === 'smoke' ? 24 : 42) : dt / 8)); if (r.breath < .5 && rnd() < dt * .25) R.say(r, 'drown'); if (r.breath <= 0) { X.kill(r, 'drown', null); return; } }
    else { if (bed > p.y) p.y = bed; r.swimming = false; r.breath = Math.min(1, (r.breath ?? 1) + dt / 4); if (dep > .25) sp *= 1 - Math.min(.55, dep * .5) * (1 - r.skill.swim * .5); r.exertion = sp > 3.4 ? .95 : sp > 2.2 ? .6 : sp > .3 ? .28 : .05; if (sp > 2.2) cost(r, dt * (sp > 3.4 ? .042 : .012)); }
    // Weight, for those close enough to see: speed builds and drops at a human rate, and a sharp corner is taken slower.
    if (near && !r.swimming && !(past.get(r) > R.now)) { const was = Math.hypot(r.vel.x, r.vel.z), a = m.direct ? 16 : 6; if (!m.direct) { const fw = -(Math.sin(r.yaw) * d.x + Math.cos(r.yaw) * d.z); if (!m.lookAt) sp *= .75 + .25 * cl((fw + .2) / 1); if (m.pi >= m.path.length - 1) sp = Math.min(sp, Math.sqrt(1 + 9 * Math.max(0, h - Math.max(.4, m.near)))); } sp = Math.min(sp, was + a * dt + .04); }
    let go = Math.min(h, sp * dt); if (m.direct && !r.swimming && dep < .3 && go > .001) { // close work near an edge: nobody steps off a deck by choice
      if (!footing(p, d.x, d.z)) { if (m.fight) m.fight.side *= -1; if (footing(p, -d.z, d.x)) d.set(-d.z, 0, d.x); else if (footing(p, d.z, -d.x)) d.set(d.z, 0, -d.x); else go = 0; } } d.multiplyScalar(go); const px = p.x, pz = p.z; p.x += d.x; p.z += d.z; const lim = X.half; if (p.x < 500) /* the hall, a kilometre off, has walls of its own */ { p.x = cl(p.x, -lim, lim); p.z = cl(p.z, -119, lim); }
    if (r.swimming) p.y += (y - p.y) * Math.min(1, dt * 4);
    else if (near) { if (!(past.get(r) > R.now)) X.collide(p); const g = foot(p, ty); if (m.direct && !r.falling && g !== null && g < p.y - 1.7 && !m.pushed && (X.ground(px, p.y + .4, pz) ?? -99) > p.y - 1.4) { p.x = px; p.z = pz; /* one step too far: they catch themselves */ } else if (g !== null && !r.falling && g > p.y - 1.4) { p.y += (g - p.y) * Math.min(1, dt * 14); r.fall = 0; } else if (g !== null) fall(r, g, dt); else if (ty !== null) p.y += dy * Math.min(1, go / Math.max(.2, h)); }
    else { if ((m.gT -= dt) < 0 || m.direct) { m.gT = .35 + rnd() * .2; const g = foot(p, ty); m.gy = g === null ? p.y : g; } if (ty !== null && Math.abs(m.gy - p.y) > 1.6 && !r.falling) p.y += dy * Math.min(1, go / Math.max(.2, h)); else if (r.falling || m.gy < p.y - 2.5) fall(r, m.gy, dt); else p.y += (m.gy - p.y) * Math.min(1, dt * 6); }
    if (dt > 0) r.vel.set(d.x / dt, 0, d.z / dt); if (go > .001 && !m.lookAt) V.face(r, d.x, d.z, dt, near ? 6.5 : 0);
    if (!m.direct) progress(r, h + Math.abs(dy)); else m.progT = R.now;
    if (sp > .2) steps(r, sp, dt, near); };
  /** A blow drives whoever takes it back a step or two, but never over an edge. */
  const reel = (r, dt, near) => { const s = r.shoved, v = Math.hypot(s.x, s.z); if (!near || v < .08 || r.mind.held || r.swimming || r.climbing || r.falling || r.fx?.crawl) { r.shoved = null; return; } if (footing(r.pos, s.x / v, s.z / v)) { r.pos.x += s.x * dt; r.pos.z += s.z * dt; X.collide(r.pos); r.vel.set(s.x, 0, s.z); } const k = Math.exp(-5 * dt); s.x *= k; s.z *= k; };
  /** People near the player take up room: two of them never stand in one another, and nobody stands in the player. Whoever is wrestling is left alone. */
  const close = []; V.apart = P => { close.length = 0; const loose = r => !(r.down > 0 || r.sleeping || r.swimming || r.climbing || r.falling || r.hidden || r.fx?.crawl || r.mind.held || r.mind.fight && (r.mind.fight.phase === 'grip' || r.mind.fight.phase === 'held')); for (const r of R.list) if (r.alive && P && r.pos.distanceToSquared(P.pos) < 1600 && loose(r)) close.push(r);
    const shift = (r, x, z, by) => { if (by > 0 && footing(r.pos, x, z)) { r.pos.x += x * by; r.pos.z += z * by; X.collide(r.pos); } };
    for (let i = 0; i < close.length; i++) { const r = close[i]; for (let j = i + 1; j <= close.length; j++) { const o = j < close.length ? close[j] : P; if (o === P && !(P.alive && !(P.down > 0))) continue; const x = r.pos.x - o.pos.x, z = r.pos.z - o.pos.z, q = x * x + z * z, room = o === P ? .52 : .60; if (q > room * room || q < 1e-6 || Math.abs(r.pos.y - o.pos.y) > 1.2) continue; const l = Math.sqrt(q), by = Math.min(.03, room - l); if (o === P) shift(r, x / l, z / l, by); else { shift(r, x / l, z / l, by / 2); shift(o, -x / l, -z / l, by / 2); } } } };
  const footing = (p, x, z) => { const g = X.ground(p.x + x * .45, p.y + .3, p.z + z * .45); return g !== null && g > p.y - 1.7; };
  // the surface under someone, preferring the one their path runs along
  const foot = (p, ty) => { if (ty !== null && ty > p.y + .3 && ty < p.y + 1.6) { const g = X.ground(p.x, ty + .1, p.z); if (g !== null && Math.abs(g - ty) < .8) return g; } return floorAt(p.x, p.y + .4, p.z); };
  // off an edge or a cut bridge. Once in the air they stay in the air until they land: whoever is never told so runs about with their arms out
  const fall = (r, g, dt) => { r.fall = (r.fall || 0) + 9.8 * dt; const y0 = r.fallY ??= r.pos.y; r.pos.y -= r.fall * dt; r.falling = true; const wl = r.pos.y + X.depth(r.pos.x, r.pos.y, r.pos.z), floor = Math.max(g, wl - 1.4); if (r.pos.y <= floor) { r.pos.y = floor; const drop = y0 - floor, wet = wl - g > 1.6; afoot(r); if (wet) { r.swimming = true; if (drop > .5) G.water?.splash?.(r.pos, 1); X.noise(r, .7); if (drop > 14) X.damage(r, { part: 'chest', kind: 'blunt', amount: .4, point: r.pos, by: r.mind.pushed || null }); }
      else if (drop > 3) { X.noise(r, .5); if (drop > 11) X.kill(r, 'fall', r.mind.pushed || null); else { const a = cl((drop - 2.4) / 8, .1, 1); X.damage(r, { part: rnd() < .5 ? 'legL' : 'legR', kind: 'blunt', amount: a, point: r.pos, by: r.mind.pushed || null }); r.down = 1.5 + a * 3; } } if (wet || drop > 3) V.stop(r); /* a small drop is run through */ r.mind.pushed = null; } };
  const afoot = r => { r.falling = false; r.fall = 0; r.fallY = undefined; };
  V.stand = (r, dt, near) => { const m = r.mind; if (r.climbing) { if (m.held) { m.hang = R.now; return; } if (R.now - (m.hang || 0) < 3) return; const g = X.ground(r.pos.x, r.pos.y + .1, r.pos.z), low = Math.max(g ?? X.height(r.pos.x, r.pos.z), X.level() - 1.3); if (r.pos.y - low < .15) r.climbing = false; else r.pos.y -= Math.min(r.pos.y - low, dt * .9); return; } if ((m.gT -= dt) < 0 || r.falling || near && m.gT > .3) { m.gT = near ? .15 : .7 + rnd() * .3; const dw = Math.max(0, X.depth(r.pos.x, r.pos.y, r.pos.z)), g = floorAt(r.pos.x, r.pos.y + (dw > 1.1 ? dw - .58 : .4 + dw), r.pos.z); m.gy = g === null ? r.pos.y : g; if (dw > 0 && m.gy > r.pos.y + .5) r.pos.y = Math.min(m.gy, r.pos.y + dw); r.swimming = dw > 0 && r.pos.y + dw - m.gy > 1.15; }
    if (r.swimming) { const s = r.pos.y + X.depth(r.pos.x, r.pos.y, r.pos.z) - 1.32; r.pos.y += (s - r.pos.y) * Math.min(1, dt * 3); const sw = r.weak?.kind === 'swim' ? 0 : r.skill.swim; if (R.surging) V.cost(r, dt * .02 * (1.1 - sw)); if (!G.match?.closing && ((r.vitals.stamina ?? 1) < .03 || r.weak?.kind === 'swim' || r.fx?.crawl)) { r.breath = cl((r.breath ?? 1) - dt / 24); if (r.breath <= 0) X.kill(r, 'drown', null); } else r.breath = r.breath; }
    else if (r.falling) fall(r, m.gy, dt); else if (m.gy < r.pos.y - 1.4) { const g = X.ground(r.pos.x, r.pos.y + .6, r.pos.z); if (g !== null && g > r.pos.y - 1.4) m.gy = g; /* they have moved since it was looked up */ else if (R.now - (m.hang ?? -9) < 2) r.climbing = true; /* still has hold of the trunk */ else fall(r, m.gy, dt); } else r.pos.y += (m.gy - r.pos.y) * Math.min(1, dt * 8); };
  const past = new WeakMap(); /* until when somebody may squeeze by */
  const progress = (r, left) => { const m = r.mind; if (left < m.prog - .25) { m.prog = left; m.progT = R.now; m.jam = 0; } else if (R.now - m.progT > (r.climbing || r.swimming ? 5 : 2.6)) { m.progT = R.now; m.prog = 1e9; m.jam = (m.jam || 0) + 1; V.stuck++;
      past.set(r, R.now + 1.6); /* squeeze past whatever corner holds them */ if (m.jam === 1) { r.pos.x += (rnd() - .5) * .8; r.pos.z += (rnd() - .5) * .8; if (!m.queued) { m.queued = true; queue.push(r); } }
      else if (m.jam === 2) m.goalUntil = 0, V.stop(r), m.failed = true;
      else if (m.path && (!R.player || R.player.pos.distanceToSquared(r.pos) > 1600)) { const q = m.path[m.pi]; r.pos.copy(q); V.warps++; m.jam = 0; } else m.jam = 0; } };
  V.face = (r, x, z, dt, most = 0) => { const want = Math.atan2(-x, -z); let a = want - r.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); a *= Math.min(1, dt * 7); r.yaw += most ? Math.max(-most * dt, Math.min(most * dt, a)) : a; };
  // footfalls make noise and leave a trail that others can really follow
  const steps = (r, sp, dt, near) => { const m = r.mind; m.stepD += sp * dt; if (m.stepD > (near ? .78 : 2.4)) { m.stepD = 0; const quiet = r.skill.stealth; const loud = (sp > 3.4 ? .42 : sp > 2.2 ? .24 : sp > 1.2 ? .12 : .045) * (1.15 - quiet * .75); if (near) { if (!r.swimming) G.events.emit('step', { actor: r, surface: X.depth(r.pos.x, r.pos.y, r.pos.z) > .05 ? 'water' : X.cold() ? r.pos.y < .2 ? 'ice' : 'snow' : G.world?.surface?.(r.pos.x, r.pos.y, r.pos.z) || 'leaf' }); } R.stepNoise(r, loud); }
    if (r.pos.distanceToSquared(m.lastPrint) > 16) { m.lastPrint.copy(r.pos); if (!r.swimming && !r.climbing) R.trail.add(r, (r.health.bleeding || 0) > .0008 ? 1 : 0); } };
  return V;
}
