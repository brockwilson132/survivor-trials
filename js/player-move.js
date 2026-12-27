// Locomotion: real steps, stick, turning, climbing, mantling, falling, swimming and balance on bridges.
// Rule: the play space moves only by an amount the player asked for (stick, pull, stroke, fall, current). Walls never push the view;
// they stop the body, and if the head leans on into a solid the view darkens until it comes back.
import * as THREE from 'three';
import { createSit } from './player-sit.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, V = () => new THREE.Vector3(), R = .22;

export function createMove(G, P) {
  const A = P.actor, pos = A.pos, rig = G.rig, cam = G.camera, H = V(), t = V(), u = V(), n = V(), old = V(), d = V(), probe = V(), last = V(), hv = V(), sv = V(), flow = V(), rigPrev = V(), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const M = { holds: { left: null, right: null }, lean: 0, blocked: false, vel: V(), depth: 0, stroke: 0, moving: 0, turning: 0, grip: 1, mantle: null, wade: 0 };
  let vy = 0, tore = 0, lastYaw = 0, turnReady = true, fallFrom = 0, stepAcc = 0, sprint = false, spin = 0, bal = 0, balV = 0, warned = 0, side = 1, airT = 0, gasp = 0, jump = 0, wasUnder = { left: false, right: false }, hung = 0;
  const lift = () => (G.settings.height || 0) + (G.settings.seated ? .45 : 0) - M.sit.drop, yes = o => { for (const k in o) if (o[k]) return true; return false; };
  const groundAt = (x, y, z) => { const g = G.world?.ground ? G.world.ground(x, y, z) : 0; return g === undefined || Number.isNaN(g) ? 0 : g; };
  /** Height of the open ground here. Nothing in the game lies under it, so feet below it are always wrong. -Infinity where there is none. */
  const soil = (x, z) => { const h = G.world?.height ? G.world.height(x, z) : -Infinity; return h > -1e8 ? h : -Infinity; };
  const tall = () => Math.max(.4, cam.position.y + lift() + .1);
  const head = () => { rig.updateMatrixWorld(true); return cam.getWorldPosition(H); };
  M.sit = createSit(G, P, head);
  const setRigY = () => { rig.position.y = pos.y + lift(); };
  const pulse = (s, a, ms) => G.input.hands[s].pulse(a, ms);

  function release(s) { const h = M.holds[s]; if (!h) return; M.holds[s] = null; if (!M.holds.left && !M.holds.right && P.mode === 'climb') { P.mode = 'air'; airT = 0; fallFrom = pos.y; const k = 1 + P.skill('climb') * .4; vy = cl(M.vel.y * k, -2, 3.2); hv.set(M.vel.x, 0, M.vel.z).multiplyScalar(k).clampLength(0, 3); } }
  M.release = release; M.releaseAll = () => { release('left'); release('right'); };
  /** Called by the hands when an empty hand closes near something climbable. */
  M.grab = (s, c) => { if (M.sit.on) return false;
    const h = G.input.hands[s]; if (P.arm(s) < .12) { pulse(s, .2, 200); return false; }
    M.holds[s] = { point: V().copy(c.point), normal: V().copy(c.normal || Y), id: c.id, bridge: c.bridge || null, whole: !c.bridge?.broken, hand: V().copy(h.pos), t: 0, y0: pos.y, k: 0, at: null }; if (c.bridge?.at) { const o = M.holds[s], b = c.bridge; let bd = 1e9; for (let i = 0; i <= 40; i++) { const e = b.at(i / 40, t).distanceToSquared(c.point); if (e < bd) { bd = e; o.k = i / 40; } } o.at = V().copy(b.at(o.k, t)); } if (P.mode === 'swim') sv.multiplyScalar(.4); if (P.mode !== 'climb') { P.mode = 'climb'; vy = 0; hv.set(0, 0, 0); } M.mantle = null; bal *= .4;
    pulse(s, .55, 35); G.audio?.play?.('grab', { pos: c.point, gain: .5 }); if (P.skill('climb') < .7) P.noise(.05, c.point); return true;
  };
  /** A closed empty hand in the air takes hold of whatever it passes: bark, a beam, a rope, or the edge of anything that can be stood on. Past about 9 m/s it only slows the fall. */
  M.catch = (s, p) => {
    if (P.mode !== 'air' || vy > -.5 || G.time < tore || P.arm(s) < .12) return false; let c = G.world?.climb?.(p, .3) || null;
    if (!c) for (let i = 0; i < 9 && !c; i++) { const x = p.x + (i ? Math.cos(i * .785) * .28 : 0), z = p.z + (i ? Math.sin(i * .785) * .28 : 0), y = groundAt(x, p.y - .3, z); if (y > pos.y + .8 && y > p.y - .3) c = { point: V().set(x, y, z), normal: Y, id: -1 }; }
    if (!c) return false; P.spend(cl(-vy * .025 * (1.3 - P.skill('climb')))); if (vy < -9 - 2 * P.skill('climb')) { tore = G.time + .25; vy *= .6; pulse(s, 1, 90); return false; }
    M.grab(s, c); pulse(s, cl(-vy / 8, .4), 90); return true; };
  M.place = (p, yaw) => {
    if (Math.hypot(p.x - pos.x, p.z - pos.z) > 1.5) P.view?.cut?.(); M.releaseAll(); M.sit.cancel(); if (yaw !== undefined) { rig.rotation.set(0, 0, 0); head(); cam.getWorldQuaternion(q); d.set(0, 0, -1).applyQuaternion(q); rig.rotation.y = yaw - (G.input.xr ? Math.atan2(-d.x, -d.z) : 0); if (!G.input.xr) { G.input.look?.(0, 0); cam.rotation.set(0, 0, 0); } }
    head(); rig.position.x += p.x - H.x; rig.position.z += p.z - H.z; pos.set(p.x, p.y ?? 0, p.z); const g = groundAt(pos.x, pos.y + .4, pos.z); if (g > -1e8 && Math.abs(g - pos.y) < 1.2) pos.y = g; setRigY(); rig.updateMatrixWorld(true); settle(); };
  const settle = () => { M.sit.cancel(); vy = 0; hv.set(0, 0, 0); sv.set(0, 0, 0); P.mode = 'ground'; fallFrom = pos.y; bal = balV = 0; M.mantle = null; last.copy(rig.position); lastYaw = rig.rotation.y; P.torsoYaw = P.yaw; };
  M.shove = v => { if (P.mode === 'swim') sv.addScaledVector(v, .6); else { hv.x += v.x; hv.z += v.z; if (v.y > 1) { vy = v.y; P.mode = 'air'; airT = 0; } balV += v.length() * .25 * side; } };
  M.reset = () => { M.holds.left = M.holds.right = null; P.mode = 'ground'; settle(); A.breath = 1; stepAcc = 0; gasp = 0; jump = warned = E.t = -9; tore = 0; E.told = 0; E.toldT = -99; E.over = E.fresh = false; sprint = false; M.vel.set(0, 0, 0); M.slip = M.drownT = 0; };
  /** Something underfoot (a raft) carries the player along without stopping them. */
  M.ride = (x, y, z) => { rig.position.x += x; rig.position.y += y; rig.position.z += z; pos.x += x; pos.y += y; pos.z += z; last.x += x; last.y += y; last.z += z; };

  // Somebody in the way stops the player's own walking in that direction. It never pushes the player.
  function crowd() { for (const r of G.rivals?.list || []) { if (r.alive === false || r.down > 0 || !r.pos || r.body?.root?.visible === false) continue; const x = pos.x - r.pos.x, z = pos.z - r.pos.z, d = Math.hypot(x, z); if (d > .62 || d < .01 || Math.abs(pos.y - r.pos.y) > 1.2) continue; const into = -(hv.x * x + hv.z * z) / d; if (into <= 0) continue; const k = into * cl((.62 - d) / .18); hv.x += x / d * k; hv.z += z / d * k; } }
  // moves the body and drags the rig the same amount; returns how much of it was allowed
  function carry(dx, dz) {
    const L = Math.hypot(dx, dz), N = Math.max(1, Math.ceil(L / .18)); let gone = 0; M.blocked = false;
    for (let i = 0; i < N; i++) { old.copy(pos); let mx = dx / N, mz = dz / N; const l = L / N || 1e-6;
      if (G.world?.height && (P.mode === 'ground' || P.mode === 'air')) { /* a hillside stops a jump just as it stops a walk */ const ax = pos.x + mx / l * .35, az = pos.z + mz / l * .35, h = G.world.height(ax, az); if (h - pos.y > .56 && groundAt(ax, pos.y, az) < pos.y + .3) { const gx = G.world.height(pos.x + .3, pos.z) - G.world.height(pos.x - .3, pos.z), gz = G.world.height(pos.x, pos.z + .3) - G.world.height(pos.x, pos.z - .3), gl = gx * gx + gz * gz; if (gl > .01) { const k = Math.max(0, (mx * gx + mz * gz) / gl); mx -= gx * k; mz -= gz * k; } else { mx = mz = 0; } M.blocked = true; } }
      pos.x += mx; pos.z += mz; if (G.world?.collide?.(pos, R, tall())) M.blocked = true; const ex = pos.x - old.x, ez = pos.z - old.z; if (P.mode !== 'air') pos.y = Math.max(old.y, Math.min(pos.y, old.y + .5));
      // a collision may stop or slide a step, never add to it
      const el = Math.hypot(ex, ez), k = el > l * 1.05 ? l * 1.05 / el : 1; rig.position.x += ex * k; rig.position.z += ez * k; gone += el * k; }
    return gone;
  }
  // ---- edges ----
  // Walking never ends in a fall nobody asked for: the feet stop or slide along at a real drop. The ways over it are a jump, a run or a held push where the landing is harmless, and
  // where it is not, letting go of the stick at the edge and pushing again. E.over is that decision; it ends with the landing or when the stick is let go.
  const DROP = 1.2, E = { t: -9, hold: 0, far: 0, fresh: false, over: false, close: false, overT: 0, buzz: 0, told: 0, toldT: -99, want: V() };
  /** Metres down to whatever is under this place, 0 when the feet can simply walk there. Water counts as the landing. */
  const dropAt = (x, z) => { const g = groundAt(x, pos.y, z); return g >= pos.y - .5 ? 0 : pos.y - Math.max(g, G.water ? G.water.at?.(x, z) ?? -1e9 : -1e9); };
  const dropTo = (x, z, l) => { const a = dropAt(pos.x + x * l, pos.z + z * l); return a ? Math.max(a, dropAt(pos.x + x * (l + .25), pos.z + z * (l + .25))) : 0; };
  /** How hard a landing is at this speed in water this deep; above HARD it leaves a wound. HARD is a drop of 3 m for somebody who can't climb. */
  const HARD = 7.7, jolt = (speed, deep) => speed * (1 - cl(deep / 1.4) * .75) - P.skill('climb') * 1.2;
  /** Follows the feet of somebody walking off here at the speed they want, and says whether they land unhurt: a narrow branch just below may be stepped over, and then it is a long way down. */
  const harmless = (x, z, m) => { const v = m > 0 ? E.want : hv, l = v.length(), slow = l > 1.4 ? 1.4 / l : 1; return lands(x, z, v.x, v.z) && (slow === 1 || lands(x, z, v.x * slow, v.z * slow)); };
  function lands(x, z, vx, vz) {
    for (let i = 1; i < 24; i++) { const f = i * .06, ax = x + vx * f, az = z + vz * f, y = pos.y - 4.905 * f * f, wl = G.water?.at?.(ax, az) ?? -1e9, g = groundAt(ax, y, az); if (y <= Math.max(g, wl)) return jolt(9.81 * f, wl - g) < HARD; if (9.81 * f > 13) return false; } return false;
  }
  /** Stopped at an edge: say so in the hands, and count how long the player goes on pushing. */
  function halt(dt, m, safe) {
    hv.set(0, 0, 0); if (m < .1) return; if (E.t < G.time - .4) { pulse('left', .4, 45); pulse('right', .4, 45); E.hold = 0; } E.t = G.time; E.far = 0;
    if (!safe && !E.fresh && E.told < 3 && G.time - E.toldT > 30) { E.told++; E.toldT = G.time; G.events.emit('toast', { text: `Long drop. Jump with ${G.input.xr ? 'A' : 'Space'}, or let go and push again to step off.` }); }
    if (m < .6 || !safe && !E.fresh) return; E.hold += dt; if ((E.buzz -= dt) < 0) { E.buzz = .1; pulse('left', .15 + E.hold * .6, 25); pulse('right', .15 + E.hold * .6, 25); }
    if (E.hold > (safe ? .4 : .6)) { E.over = true; E.close = !safe; E.overT = G.time; E.fresh = false; E.hold = 0; }
  }
  function brink(dt, m, run) {
    if (m < .1) { if (E.t > G.time - .3) E.fresh = true; if (E.t < G.time - 3) E.fresh = false; E.over = false; E.hold = E.far = 0; } if (E.over && G.time - E.overT > .7) E.over = false; /* still on their feet: that edge is behind them */
    const s = Math.hypot(hv.x, hv.z); if (s < .01 || E.over) return; const x = hv.x / s, z = hv.z / s, l = s * dt + .15, deep = dropTo(x, z, l);
    let safe = false; if (!deep || (safe = harmless(pos.x + x * l, pos.z + z * l, m)) && deep < DROP) { if ((E.far += s * dt) > .5) { E.fresh = false; E.hold = 0; } return; }
    if (run && safe) return;
    // walking along an edge goes on along it; walking straight at it stops
    const wl = m > 0 ? E.want.length() : 0; for (const a of [.3, .65, 1.05]) for (const e of [side, -side]) { const c = Math.cos(a), n = Math.sin(a) * e, u = x * c - z * n, v = x * n + z * c; if (wl && u * E.want.x + v * E.want.z < wl * .5 || dropTo(u, v, l)) continue; hv.x = u * s * c; hv.z = v * s * c; E.far += s * c * dt; return; }
    halt(dt, m, safe);
  }
  /** After the step: a wall or a corner can turn it, so what it came to is looked at once more, and taken back if there is nothing underfoot. */
  function takeBack(dt, m, run, x0, y0, z0) { if (E.over) return; const deep = dropAt(pos.x, pos.z); if (!deep) return; const safe = harmless(pos.x, pos.z, m), y = pos.y; if (safe && (run || deep < DROP)) return; pos.y = y0; if (dropAt(x0, z0)) { pos.y = y; return; } rig.position.x -= pos.x - x0; rig.position.z -= pos.z - z0; pos.x = x0; pos.z = z0; halt(dt, m, safe); }
  const surface = () => { t.copy(pos); t.y += .3; const h = G.world?.ray?.(t, u.set(0, -1, 0), 1); return h && h.kind !== 'ground' ? h.kind : (M.depth > .05 ? 'water' : G.arena?.cold ? pos.y < .2 ? 'ice' : 'snow' : 'soil'); };
  function footfall(dist, speed, dt) {
    stepAcc += dist; const len = speed > 3 ? 1.05 : P.crouch > .4 ? .5 : .72; if (stepAcc < len) return; stepAcc = 0; side = -side; const kind = P.bridge ? 'wood' : surface(), q = P.skill('stealth');
    G.events.emit('step', { actor: A, surface: kind, speed, side }); const wet = M.depth > .08; let loud = (speed > 3 ? .5 : speed > 1.4 ? .2 : .07) * (1 - .6 * P.crouch) * (1 - .55 * q); if (wet) { loud = loud * 1.4 + .04; G.water?.splash?.(pos, Math.min(1, speed * .15)); } P.noise(loud);
    balV += side * speed * .09; if (P.bridge) P.bridge.sway?.(side * speed * .035);
  }
  function hurt(part, amount, kind = 'blunt') { G.combat?.damage?.(A, { part, kind, amount, point: V().copy(pos), dir: V().set(0, 1, 0), by: null }); }
  function land(speed) {
    P.mode = 'ground'; M.turnFall = 0; const deep = M.depth, v = jolt(speed, deep); E.over = false; E.t = -9; if (deep > .15) G.water?.splash?.(pos, cl(speed / 8)); if (speed > 2) { pulse('left', cl(speed / 10), 60); pulse('right', cl(speed / 10), 60); P.noise(cl(speed / 14) * .8); G.audio?.play?.('land', { pos, gain: cl(speed / 9) }); }
    // about 3 m is the most anybody lands without harm; from there a hurt leg, above 5 m both, above 9 m the ribs, above 12 m the head
    if (v > HARD) { const k = (v - HARD) / 7, a = G.rng() < .5 ? 'L' : 'R', b = a === 'L' ? 'R' : 'L'; hurt('leg' + a, cl(.12 + k * .8)); if (k > .25) hurt('leg' + b, cl(k * .8)); if (k > .75) hurt('chest', cl(k * .7)); if (k > 1) hurt('head', cl(k * .85)); P.flash(.5, .3); }
    hv.multiplyScalar(.3); vy = 0;
  }

  // ---- bridges ----
  function findBridge() {
    P.bridge = null; const L = G.world?.bridges; if (!L) return; for (const b of L) { if (b.broken || !b.a) continue; const ax = b.a.x, az = b.a.z, bx = b.b.x - ax, bz = b.b.z - az, ll = bx * bx + bz * bz, k = ((pos.x - ax) * bx + (pos.z - az) * bz) / ll; if (k < .01 || k > .99) continue; const w = Math.sqrt(ll), off = ((pos.x - ax) * bz - (pos.z - az) * bx) / w; if (Math.abs(off) > (b.width || 1.1) * .5 + .35) continue; const y = b.a.y + (b.b.y - b.a.y) * k; if (pos.y > y + 1 || pos.y < y - (b.sag || w * .12) - 1) continue; P.bridge = b; b._k = k; b._off = off; b._len = w; if (b.side) { b._nx = b.side.x; b._nz = b.side.z; b._off = (pos.x - ax) * b._nx + (pos.z - az) * b._nz; } else { b._nx = bz / w; b._nz = -bx / w; } return; }
  }
  let deckB = null, deckS = 0;
  function balance(dt, speed) {
    findBridge(); const b = P.bridge; if (!b) { deckB = null; bal *= Math.exp(-dt * 3); balV *= Math.exp(-dt * 4); P.unsteady = Math.abs(bal); hung = 0; return; }
    // an upright body on a moving deck: it tips, and the player's head and arms put it back
    const sw = (b.vs || 0) * 4 * b._k * (1 - b._k); const skill = Math.max(P.skill('climb'), P.skill('steady') * .7), holding = M.holds.left || M.holds.right;
    const lat = cam.position.x * (Math.cos(rig.rotation.y) * b._nx - Math.sin(rig.rotation.y) * b._nz) + cam.position.z * (Math.sin(rig.rotation.y) * b._nx + Math.cos(rig.rotation.y) * b._nz); if (b._lat === undefined || Math.abs(lat - b._lat) > .8) b._lat = lat; b._lat += (lat - b._lat) * Math.min(1, dt * 1.1); const off = (b.s || 0) * 4 * b._k * (1 - b._k); if (deckB === b) { const m = cl(off - deckS, -.05, .05); rig.position.x += b._nx * m; rig.position.z += b._nz * m; pos.x += b._nx * m; pos.z += b._nz * m; } deckB = b; deckS = off; const hx = lat - b._lat, l = P.hands.palm('left'), r = P.hands.palm('right'), spread = cl((l.distanceTo(r) - .6) / .8), wind = G.weather?.wind; const gust = typeof wind === 'number' ? wind : wind?.length?.() || 0;
    balV += (bal * 1.6 + hx * 9 - sw * 1.1 + Math.sin(G.time * 1.7) * .12 * (1 + gust)) * dt; const damp = 1.7 + skill * 2.2 + spread * 1.6 + P.crouch * 2 + (speed < .1 ? .8 : 0); balV *= Math.exp(-damp * dt); bal += balV * dt; bal *= Math.exp(-dt * (.8 + skill)); if (holding) bal *= Math.exp(-dt * 6);
    P.unsteady = cl(Math.abs(bal)); if (P.unsteady > .45) { const w = bal > 0 ? 'right' : 'left'; if (G.time - warned > .16) { warned = G.time; pulse(w, P.unsteady * .6, 25); } }
    if (Math.abs(bal) > 1 && P.mode === 'ground') { const sg = Math.sign(bal); pos.x += b._nx * sg * .1; pos.z += b._nz * sg * .1; hv.set(b._nx * sg * 1.7, 0, b._nz * sg * 1.7); vy = .4; P.mode = 'air'; airT = 0; M.slip = .5; fallFrom = pos.y; bal = balV = 0; P.flash(0, .25); G.audio?.play?.('slip', { pos }); G.events.emit('toast', { text: 'You lost your footing. Grab the rope.' }); }
  }
  M.unbalance = v => { balV += v * side; };

  // ---- climbing ----
  function climb(dt) {
    const skill = P.skill('climb'), HL = M.holds, one = !HL.left !== !HL.right; let k = 0; d.set(0, 0, 0);
    for (const s of ['left', 'right']) { const h = HL[s]; if (!h) continue; const c = G.input.hands[s]; h.t += dt; if (h.bridge && h.whole && h.bridge.broken) { h.whole = false; if (G.rng() > .55 + .4 * skill) { release(s); continue; } c.pulse(1, 200); } if (h.at) { h.bridge.at(h.k, t); u.subVectors(t, h.at); h.at.copy(t); if (u.lengthSq() < 4) { h.hand.add(u); h.point.add(u); } } d.add(h.hand).sub(c.pos); k++; } if (!k) return; d.multiplyScalar(1 / k);
    const max = (3.2 + skill) * dt; if (d.length() > max) d.setLength(max);
    const w = Math.max(HL.left ? P.arm('left') : 0, HL.right ? P.arm('right') : 0) * (one ? 1 : 1.35), up = Math.max(0, d.y) / dt; P.spend((one ? .024 : .012) * (1.25 - skill) * dt / Math.max(.3, w) + up * .042 * (1.3 - skill) * dt); P.exertion = .6;
    if (A.vitals.stamina < .16 && G.time - warned > .22) { warned = G.time; for (const s of ['left', 'right']) if (HL[s]) pulse(s, .5 * (1 - A.vitals.stamina / .16) + .15, 40); }
    if (A.vitals.stamina <= .002) { M.releaseAll(); G.events.emit('toast', { text: 'Your grip gave out.' }); return; }
    old.copy(pos); rig.position.add(d); head(); pos.set(H.x, rig.position.y - lift(), H.z); M.vel.lerp(t.copy(d).divideScalar(dt), .4);
    // solids still stop the body, but only by refusing the pull, never by pushing the view
    probe.copy(pos); if (G.world?.collide?.(probe, .16, tall() * .8)) { const cx = probe.x - pos.x, cz = probe.z - pos.z, cd = Math.hypot(cx, cz); if (cd > .001) { const into = -(d.x * cx + d.z * cz) / cd; if (into > 0) { const g = Math.min(into, cd); rig.position.x += cx / cd * g; rig.position.z += cz / cd * g; } pos.x = probe.x; pos.z = probe.z; } }
    const g = groundAt(pos.x, pos.y, pos.z); if (g > pos.y && g < pos.y + .6) { pos.y = g; setRigY(); }
    // over the top: once the chest clears an edge the body follows
    for (const s of ['left', 'right']) { const h = HL[s]; if (!h || h.t < .08 || h.point.y - h.y0 < 1.3 && pos.y < h.y0 + .16 && G.input.xr) continue; /* a hand on a table is only a hand on a table until it pulls */ t.set(h.point.x - pos.x, 0, h.point.z - pos.z); if (t.lengthSq() < .01) t.copy(P.fwd); t.normalize(); for (const f of [.3, .55, .8]) { const x = h.point.x + t.x * f, z = h.point.z + t.z * f, top = groundAt(x, h.point.y + .2, z); if (top > pos.y + .45 && top < h.point.y + .75 && top > h.point.y - 1 && H.y > top + .45) { probe.set(x, top, z); G.world?.collide?.(probe, R * .8, .9); if (Math.hypot(probe.x - x, probe.z - z) > .3) continue; M.mantle = { from: V().copy(pos), to: V().set(probe.x, top, probe.z), t: 0, time: .75 - .3 * skill }; HL.left = HL.right = null; P.mode = 'mantle'; P.spend(.05 * (1.2 - skill)); G.audio?.play?.('mantle', { pos }); return; } } }
  }
  function mantle(dt) { const m = M.mantle; m.t = Math.min(1, m.t + dt / m.time); const a = cl(m.t * 1.7), b = cl((m.t - .35) / .65), y = m.from.y + (m.to.y - m.from.y) * a, s = b * b * (3 - 2 * b); old.copy(pos); pos.set(m.from.x + (m.to.x - m.from.x) * s, y, m.from.z + (m.to.z - m.from.z) * s); rig.position.x += pos.x - old.x; rig.position.z += pos.z - old.z; setRigY(); if (m.t >= 1) { M.mantle = null; P.mode = 'ground'; vy = 0; hv.set(0, 0, 0); pulse('left', .3, 30); pulse('right', .3, 30); } }

  // ---- swimming ----
  function swim(dt, wl, g) {
    const skill = P.skill('swim'), eyeH = cam.position.y + lift(), under = wl + .13 - (pos.y + eyeH); flow.set(0, 0, 0); const f = G.water?.flow?.(pos.x, pos.z); if (f) flow.set(f.x || 0, 0, f.z ?? f.y ?? 0);
    let work = 0; if (Number.isFinite(A.tangled) && A.tangled > 0) sv.y -= dt;
    for (const s of ['left', 'right']) { const h = G.input.hands[s], wet = h.pos.y < wl; if (wet !== wasUnder[s]) { wasUnder[s] = wet; const v = h.vel.length(); if (v > .9) { const quiet = 1 - .7 * skill; G.water?.splash?.(t.copy(h.pos).setY(wl), cl(v * .12 * quiet)); P.noise(cl(v * .07) * quiet, h.pos); } }
      if (!wet) continue; // water pushes back on the hand; a flat palm moves far more of it than an edge
      u.copy(h.vel).add(sv).sub(flow); const v = u.length(); if (v < .25) continue; n.set(1, 0, 0).applyQuaternion(h.quat); let area = .22 + .78 * Math.abs(n.dot(u) / v); if (P.hands.H[s].item) area *= .55; const back = h.vel.dot(P.lookDir) < 0 ? 1 : .3; const K = .68 * (1 + 1.1 * skill) * area * back * (.35 + .65 * P.arm(s)) * (.4 + .6 * Math.min(1, (A.vitals.stamina ?? 1) * 3)); sv.addScaledVector(u, -K * Math.min(v, 3) * dt); work += h.vel.length(); if (v > 1) h.pulse(cl(v * .06), 15); }
    const st = G.input.hands.left.stick; if (st.x || st.y) { t.copy(P.lookDir).multiplyScalar(-st.y); if (under < .3) t.y = Math.min(0, t.y); u.set(-P.lookDir.z, 0, P.lookDir.x).normalize().multiplyScalar(st.x); t.add(u); sv.addScaledVector(t, (1.1 + .9 * skill) * dt); work += .5; P.noise((1 - .8 * skill) * .06 * dt); if ((stepAcc += dt) > 1.1) { stepAcc = 0; if (under < .5) { G.water?.splash?.(t.copy(pos).setY(wl), .15 * (1 - .6 * skill)); P.noise(.14 * (1 - .75 * skill)); } } }
    P.spend(work * .0065 * (1.3 - skill * .8) * dt); P.exertion = cl(work * .25);
    let buoy = under < 0 ? Math.max(-9.8, under * 22) : under < .7 ? under * 3.4 : under < 2 ? .95 : -.05; buoy -= P.hands.load() * .14; if (A.held_under) buoy -= 4; if (A.vitals.stamina < .03) buoy -= .5; sv.y += buoy * dt; if (under < .5) sv.y *= Math.exp(-2.4 * dt);
    u.copy(sv).sub(flow); const sp = u.length(); u.multiplyScalar(Math.exp(-(.55 + .8 * sp) * (1.15 - .45 * skill) * dt)); sv.copy(u).add(flow); if (sv.length() > 4) sv.setLength(4);
    old.copy(pos); const y0 = pos.y; carry(sv.x * dt, sv.z * dt); if (M.blocked && Math.hypot(pos.x - old.x, pos.z - old.z) < Math.hypot(sv.x, sv.z) * dt * .4) { sv.x *= .5; sv.z *= .5; } pos.y = y0 + sv.y * dt; if (g > -1e8 && pos.y < g) { pos.y = g; sv.y = Math.max(0, sv.y); } setRigY(); M.vel.copy(sv); M.stroke = work;
    if (wl - g < eyeH * .7) { P.mode = 'ground'; vy = 0; hv.set(0, 0, 0); }
  }
  function breathe(dt, wl) {
    const under = A.eye.y < wl - .03 || !!A.held_under; if (under !== P.submerged) { P.submerged = A.submerged = under; G.audio?.play?.(under ? 'submerge' : A.breath < .35 ? 'gasp' : 'surface', { pos: A.eye }); if (!under) P.noise(A.breath < .35 ? .4 : .12); }
    if (under || A.choked) { const hold = 32 + 85 * P.skill('swim'); A.breath = Math.max(0, A.breath - dt / hold * (1 + P.exertion * 1.2 + (A.fx?.pain || 0) + (A.choked ? 3 : 0))); if (A.breath < .3) { const b = Math.floor(G.time * 1.4); if (b !== gasp) { gasp = b; pulse('left', .25, 60); pulse('right', .25, 60); } } if (A.breath <= 0) { M.drownT = (M.drownT || 0) + dt; if (M.drownT > 1) { M.drownT = 0; G.combat?.damage?.(A, { part: 'chest', kind: 'drown', amount: .16, point: A.eye, dir: Y, by: A.held_under || A.choked || null }); } } }
    else A.breath = Math.min(1, A.breath + dt * .22);
  }

  /** Whatever put the feet under the ground (a push, a pull while climbing, an old save), they are back on it in the same frame. */
  function rescue() {
    let h = soil(pos.x, pos.z); if (h - pos.y <= .6 && pos.y > -60) return;
    if (h === -Infinity) { if (pos.y > -60) return; const x = pos.x, z = pos.z; G.world?.collide?.(pos, R, 1.7); rig.position.x += pos.x - x; rig.position.z += pos.z - z; h = Math.max(0, soil(pos.x, pos.z)); }
    M.releaseAll(); pos.y = h; vy = 0; hv.set(0, 0, 0); fallFrom = h; if (P.mode !== 'swim') P.mode = 'ground'; setRigY();
  }

  P.lookDir = V();
  // Speed changes at an even rate, so a start has weight and a stop is a stop.
  const pick = (x, z, most) => { const ax = x - hv.x, az = z - hv.z, l = Math.hypot(ax, az); if (l <= most) { hv.x = x; hv.z = z; } else { hv.x += ax / l * most; hv.z += az / l * most; } };
  P.sit = (q, now) => { const ok = M.sit.sit(q, now); if (ok && now) { head(); pos.x = H.x; pos.z = H.z; setRigY(); last.copy(rig.position); rig.updateMatrixWorld(true); } return ok; };
  M.update = dt => {
    const I = G.input, L = I.hands.left, Rr = I.hands.right; P.exertion *= Math.exp(-dt * 1.5); M.turning = 0;
    // something else moved the player (match start, practice, a cut scene): accept it
    if (last.distanceToSquared(rig.position) > 1e-6 || Math.abs(rig.rotation.y - lastYaw) > 1e-4) { head(); pos.set(H.x, rig.position.y - lift(), H.z); M.releaseAll(); settle(); }
    rigPrev.copy(rig.position); if (!A.alive || G.state === 'dead') { dead(dt); last.copy(rig.position); lastYaw = rig.rotation.y; return; }
    const free = !(A.down > 0) && !(A.stunned > 0), menu = G.state === 'menu';
    // turning, about the head
    const tx = Rr.stick.x; let turn = 0; if (G.settings.smoothTurn || !G.settings.snapTurn) { const w = Math.abs(tx) > .15 ? -Math.sign(tx) * ((Math.abs(tx) - .15) / .85) ** 1.5 * 2.1 : 0; spin = w ? spin + (w - spin) * Math.min(1, dt * 12) : 0; turn = spin * dt; } else { if (Math.abs(tx) < .35) turnReady = true; else if (Math.abs(tx) > .65 && turnReady) { turnReady = false; turn = -Math.sign(tx) * Math.PI / 6; } }
    if (turn && P.mode !== 'climb') { head(); const c = Math.cos(turn), s = Math.sin(turn), x = rig.position.x - H.x, z = rig.position.z - H.z; rig.position.x = H.x + x * c + z * s; rig.position.z = H.z - x * s + z * c; rig.rotation.y += turn; M.turning = Math.abs(turn) / dt; }
    head(); cam.getWorldQuaternion(q); P.lookDir.set(0, 0, -1).applyQuaternion(q); A.eye.copy(H);
    const wl = G.water ? G.water.at?.(pos.x, pos.z) ?? G.water.level ?? -1e9 : -1e9, eyeH = cam.position.y + lift(); let g = groundAt(pos.x, pos.y, pos.z); M.depth = Math.max(0, wl - Math.max(pos.y, -1e8)); A.swimming = P.swimming = P.mode === 'swim'; A.wet = Math.max((A.wet || 0) - dt / 90, cl(M.depth / 1.2));

    if (P.mode === 'mantle') mantle(dt);
    else if (M.sit.on) { const st = L.stick; M.sit.step(dt, Math.hypot(st.x, st.y), Rr.pressed.a, free && !A.grabbed?.hold && !menu); head(); pos.x = H.x; pos.z = H.z; setRigY(); M.lean = 0; hv.set(0, 0, 0); P.realStep = P.speed = P.unsteady = 0; P.bridge = null; M.vel.set(0, 0, 0); if (!M.sit.on) { const c = probe.copy(pos); G.world?.collide?.(c, R, 1.6); pos.x = c.x; pos.z = c.z; } }
    else if (M.holds.left || M.holds.right) climb(dt);
    else {
      // real steps: the body walks to where the head is, except out over a drop, so peering over an edge is safe
      let dx = H.x - pos.x, dz = H.z - pos.z, D = Math.hypot(dx, dz); M.lean = D; let step = 0, peer = false;
      if (D > .004) { const out = P.mode === 'ground' && g > pos.y - .5 ? dropAt(H.x, H.z) : 0, edge = out > 0 && D < (out > DROP ? .6 : .42); peer = edge; if (!edge) { const N = Math.max(1, Math.ceil(D / .18)); old.copy(pos); for (let i = 0; i < N; i++) { const x0 = pos.x, z0 = pos.z, y0 = pos.y; pos.x += dx / N; pos.z += dz / N; const hh = G.world?.height ? G.world.height(pos.x, pos.z) : -1e9; if (P.mode === 'ground' && hh > pos.y + .6) { pos.x = x0; pos.z = z0; break; } G.world?.collide?.(pos, R, tall()); pos.y = y0; if (D < .5 && Math.hypot(pos.x - x0, pos.z - z0) > D / N * 1.6) { pos.x = x0; pos.z = z0; break; } } step = Math.hypot(pos.x - old.x, pos.z - old.z); if (step > .5) step = 0; } M.lean = Math.hypot(H.x - pos.x, H.z - pos.z); }
      P.realStep = step; M.peer = peer;
      // stick
      let sx = L.stick.x, sy = L.stick.y; const m0 = Math.hypot(sx, sy), m = m0 > .12 ? cl((m0 - .12) / .83) ** 1.25 : 0; if (m0) { sx *= m / m0; sy *= m / m0; } if (L.pressed.stick && I.xr) sprint = !sprint; if (!I.xr) sprint = !!L.down.stick; if (m < .3) sprint = sprint && !I.xr; let sp = 0; if (!G.settings.stickMove) sx = sy = 0;
      if (P.mode !== 'swim') {
        if (wl - g > eyeH * .84 && pos.y < wl - eyeH * .78) { if (P.mode === 'air') { const v = -vy; G.water?.splash?.(t.copy(pos).setY(wl), cl(v / 9)); P.noise(cl(v / 12)); G.audio?.play?.('splash', { pos, gain: cl(v / 8) }); if (v > 13) hurt('chest', cl((v - 13) / 12)); sv.set(hv.x, vy * .55, hv.z); } else sv.set(M.vel.x, Math.min(0, vy), M.vel.z).multiplyScalar(.7); P.mode = 'swim'; vy = 0; hv.set(0, 0, 0); }
        else if (P.mode === 'ground') {
          const wade = cl(1 - M.depth / 1.25, .3, 1), st = A.vitals.stamina ?? 1, run = sprint && sy < .3 && st > .04 && P.crouch < .35 && P.legs() > .55; let v = run ? 4.7 + .5 * P.skill('stamina') : G.state === 'practice' ? 2.2 : 1.85; v *= P.legs() * wade * (1 - .45 * P.crouch) * (1 - cl(P.hands.load() * (A.fit?.load ?? 1) - 3, 0, 8) * .03); if (P.legs() < .75) v *= 1 + .28 * Math.sin(G.time * 6.5); if (P.bridge) v *= .72 + .28 * P.skill('climb'); if (A.tangled > 0) v *= .12; if (!free || A.grabbed?.hold) v *= .1; if (menu) v = 0;
          if (m > 0) { const fx = P.lookDir.x, fz = P.lookDir.z, fl = Math.hypot(fx, fz) || 1, c = fx / fl, s = fz / fl; dx = (c * -sy - s * sx); dz = (s * -sy + c * sx); const l = Math.max(1, Math.hypot(dx, dz)); pick(dx / l * v, dz / l * v, dt * 15); E.want.set(dx / l * v, 0, dz / l * v); if (run) { P.spend(.062 * dt / Math.max(.4, wade)); P.exertion = 1; } } else pick(0, 0, dt * (15 + hv.length() * 2)); crowd(); brink(dt, m, run);
          if (M.depth > .35) { const f = G.water?.flow?.(pos.x, pos.z); if (f) { const k = cl(M.depth - .35) * .5 * dt; carry((f.x || 0) * k, (f.z ?? f.y ?? 0) * k); } }
          if (hv.x || hv.z) { const x0 = pos.x, z0 = pos.z, y0 = pos.y; sp = carry(hv.x * dt, hv.z * dt) / dt; takeBack(dt, m, run, x0, y0, z0); if (M.blocked) { /* lose only the part of the speed that went into the wall, so walking along it stays smooth */ const ex = (pos.x - x0) / dt - hv.x, ez = (pos.z - z0) / dt - hv.z, e = Math.hypot(ex, ez); if (e > .02) { const into = -(hv.x * ex + hv.z * ez) / e; if (into > 0) { hv.x += ex / e * into; hv.z += ez / e * into; } } } }
          const seat = Rr.pressed.a && free && !menu ? M.sit.near() : null; if (!menu) M.sit.hint(dt); if (seat) M.sit.sit(seat); else if (Rr.pressed.a && free && !menu && G.time - jump > .5 && st > .06) { jump = G.time; vy = 3.3 * Math.sqrt(P.legs()); P.mode = 'air'; airT = 0; fallFrom = pos.y; P.spend(.04); balV += .6 * side; if (m > 0 && E.t > G.time - .25) hv.copy(E.want); /* a jump takes the player over the edge they were stopped at */ }
        }
      }
      g = groundAt(pos.x, pos.y, pos.z);
      if (P.mode === 'swim') swim(dt, wl, g);
      else if (P.mode === 'air') { airT += dt; vy -= 9.81 * dt; M.slip = Math.max(0, (M.slip || 0) - dt); if (hv.x || hv.z) carry(hv.x * dt, hv.z * dt); if (m > 0) { hv.x += P.lookDir.x * -sy * 1.2 * dt; hv.z += P.lookDir.z * -sy * 1.2 * dt; } const y0 = pos.y; pos.y += vy * dt; g = groundAt(pos.x, Math.max(pos.y, y0 - .55), pos.z); const hill = soil(pos.x, pos.z); if (vy <= 0 && (pos.y <= g && !M.slip || pos.y <= hill)) { pos.y = Math.max(M.slip ? hill : g, hill); land(-vy); } else if (pos.y < hill) pos.y = hill; /* still rising: the slope carries the feet up */ setRigY(); M.vel.set(hv.x, vy, hv.z); }
      else if (P.mode === 'ground') {
        if (g < pos.y - .5) { P.mode = 'air'; airT = 0; vy = 0; fallFrom = pos.y; if (E.over && E.close) hv.clampLength(0, .6); /* let down close to the edge, within reach of the hands */ } else { const dy = g - pos.y; pos.y = Math.abs(dy) < .004 ? g : pos.y + dy * Math.min(1, dt * 16); if (pos.y < g - .45) pos.y = g - .45; } setRigY();
        const speed = Math.max(sp, step / dt); footfall(step + sp * dt, speed, dt); balance(dt, speed); P.speed = speed; M.vel.set(hv.x, 0, hv.z);
      }
    }
    if (P.mode !== 'mantle' && !M.sit.on) rescue();
    if (P.mode !== 'ground') P.unsteady *= .9; if (P.mode !== 'ground' && P.mode !== 'climb') P.bridge = null;
    P.onGround = P.mode === 'ground'; P.climbing = P.mode === 'climb'; A.vel.copy(M.vel); A.mode = P.mode; breathe(dt, wl);
    if (!G.survival) A.vitals.stamina = cl((A.vitals.stamina ?? 1) + (P.exertion < .4 ? .07 : 0) * dt);
    M.moving = Math.hypot(rig.position.x - rigPrev.x, rig.position.y - rigPrev.y, rig.position.z - rigPrev.z) / dt;
    if (M.moving > .02) rig.updateMatrixWorld(true); M.inSolid = M.lean > .3 && P.mode === 'ground' && !M.peer; /* leaning out over a drop is not leaning into a wall */
    if (A.down > 0) A.down = Math.max(0, A.down - dt); if (A.stunned > 0) A.stunned -= dt; last.copy(rig.position); lastYaw = rig.rotation.y;
  };
  function dead(dt) { M.releaseAll(); M.moving = 0; const g = Math.max(groundAt(pos.x, pos.y, pos.z), soil(pos.x, pos.z)), want = Math.max(g, -40) - Math.max(0, cam.position.y - .28); rig.position.y += (want - rig.position.y) * Math.min(1, dt * 2.2); pos.y = g > -1e8 ? g : pos.y; head(); A.eye.copy(H); }
  return M;
}
