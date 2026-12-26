// Sleep for the player: get low, let both hands hang, keep still. The ring fills, sight goes, and the match runs faster until something wakes them.
// Time is sped up by giving every system extra ordinary steps after the frame is drawn, so nothing ever sees an unusual dt.
import * as THREE from 'three';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, UP = new THREE.Vector3(0, 1, 0);
export const SLEEP = { still: 3, open: 4.5, min: 60, max: 90, extra: 3, budget: 7 };
// Over several days a night is worth sleeping through: up to four hours at a stretch, passing faster, since there is only darkness to draw.
export const LONG = { ...SLEEP, min: 150, max: 420, extra: 7, budget: 10 };
export function createSleep(G, S) {
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), base = new THREE.Vector3(), at = new THREE.Vector3(), w = new THREE.Vector3(), spot = new THREE.Vector3();
  let asleep = false, still = 0, t = 0, depth = 0, armed = true, calm = 0, near = 0, wet = 0, queued = false, lapse = false, cost = 2, told = false, kind = 'open';
  const K = () => G.days?.long ? LONG : SLEEP, me = () => G.player?.actor, deep = a => G.water?.depth?.(a.pos.x, a.pos.y, a.pos.z) || 0;
  const Z = { get asleep() { return asleep; }, get depth() { return depth; }, get kind() { return kind; }, get time() { return t; }, rate: 1, wokeBy: null };
  /** 'shelter', 'fire' or 'open'. A roof the world already has counts as shelter. */
  function place(a) { if (S.shelterAt(a.pos) > .2) return 'shelter'; w.copy(eye); if (G.world?.ray?.(w, UP, 3.5)) return 'shelter'; return S.warmth(a.pos) > .1 ? 'fire' : 'open'; }
  const friend = (a, o) => a.allies?.has?.(o) || a.allies?.has?.(o.id);
  /** Closest thing that could do harm. An ally on watch sees it coming from further off. */
  function danger(a, r) { for (const o of S.actors()) if (o !== a && o.alive !== false && o.pos && !o.sleeping && !friend(a, o) && !(o.down > 0) && o.pos.distanceTo(a.pos) < r) return o; for (const c of G.creatures?.list || []) if (c.alive && (c.kind === 'wolf' || c.kind === 'boar' || c.kind === 'snake') && c.pos.distanceTo(a.pos) < (c.kind === 'snake' ? 1.6 : r)) return c; return null; }
  const guard = a => { for (const o of S.actors()) if (o !== a && o.alive !== false && o.pos && !o.sleeping && friend(a, o) && o.pos.distanceTo(a.pos) < 10) return true; return false; };
  const alert = a => guard(a) ? 14 : kind === 'open' ? 2.6 : 4.5;

  /** Ends sleep, or a doze that is only starting. Nothing happens to someone already awake. */
  Z.wake = why => { still = 0; armed = false; calm = 0; if (!asleep) return; asleep = false; Z.wokeBy = why; Z.rate = 1; const a = me(); if (a) { a.sleeping = false; a.bed = null; } const v = G.player?.view; if (v) v.flashD = Math.min(v.flashD, .3); depth = 0; const hard = why !== 'rested' && why !== 'moved'; for (const s of ['left', 'right']) G.input?.hands?.[s]?.pulse?.(hard ? .9 : .3, hard ? 160 : 60); if (hard) G.audio?.play?.('gasp', { pos: a?.pos, gain: .7 }); G.events.emit('wake', { actor: a, by: why, seconds: t }); };
  function fall(a) { asleep = true; t = 0; depth = 0; near = 0; wet = deep(a); a.sleeping = true; a.bed = kind; Z.wokeBy = null; still = 0; G.events.emit('sleep', { actor: a, place: kind, guarded: guard(a) }); }

  // whatever the player would notice
  const loud = e => { const a = me(); if (!a?.pos || !e?.pos || e.by === a || e.kind === 'smoke') return; const hush = asleep && kind === 'open' && !guard(a) ? .6 : 1, l = e.loudness ?? .3; if (e.by && friend(a, e.by) && l < .5) return; const d = Math.hypot(e.pos.x - a.pos.x, (e.pos.y ?? a.pos.y) - a.pos.y, e.pos.z - a.pos.z); if (d < l * 26 * hush) Z.wake('noise'); };
  Z.init = () => { const E = G.events, mine = d => d.target === me() || d.actor === me(); E.on('noise', loud); E.on('hit', d => mine(d) && Z.wake('hurt')); E.on('wound', d => mine(d) && Z.wake('hurt')); E.on('knock', d => mine(d) && Z.wake('hurt')); E.on('siren', () => Z.wake('siren')); E.on('surge', () => Z.wake('siren')); E.on('match-end', () => Z.wake('end')); E.on('leave', () => Z.wake('end')); };

  /** Extra whole steps once this frame is done. How many depends on what they cost, so the headset keeps up. */
  function hurry() { if (queued) return; queued = true; queueMicrotask(() => { queued = false; if (!asleep || G.paused || G.state !== 'play') return; const n = clamp(Math.floor(K().budget / Math.max(.5, cost)), 1, K().extra), dt = Math.min(G.dt || 1 / 72, .034); let ran = 0; lapse = true; try { for (let i = 0; i < n && asleep && !G.paused && G.state === 'play'; i++) { const s = performance.now(); G.step(dt); cost += (performance.now() - s - cost) * .1; ran++; } } finally { lapse = false; } Z.rate = 1 + ran; }); }

  /** Returns how full the ring is, 0 when nobody is trying to sleep. */
  Z.update = dt => { const P = G.player, a = P?.actor; if (!a || G.state !== 'play' || a.alive === false) { if (asleep) Z.wake('end'); still = 0; return 0; }
    const I = G.input, L = I.hands.left, R = I.hands.right, v = a.vitals, cam = G.camera; cam.getWorldPosition(eye); cam.getWorldDirection(look); const seated = !!G.settings.seated, pressed = h => h.down.trigger || h.down.a || h.down.b || h.down.stick || Math.hypot(h.stick.x, h.stick.y) > .3; const head = cam.position.distanceTo(base), fast = Math.max(L.vel.length(), R.vel.length());
    if (asleep) { t += dt; if (cam.position.y > base.y + .2 || head > .35 || !seated && P.crouch < .22 || fast > 1.3 || pressed(L) || pressed(R)) { Z.wake('moved'); return 0; } if (deep(a) > wet + .1 || deep(a) > .3) { Z.wake('water'); return 0; } if (v.warmth < .1) { Z.wake('cold'); return 0; } if ((near -= dt) <= 0) { near = .25; if (danger(a, alert(a))) { Z.wake('danger'); return 0; } }
      if (t > K().max || t > K().min && v.sleep >= .97) { Z.wake('rested'); return 0; } depth = Math.min(1, t / 3.5); P.flash?.(0, .94 * depth); if (depth > .7 && !lapse) hurry(); return 0; }
    if (v.sleep < .35 && !told) { told = true; G.ui?.toast?.('Crouch, lower both hands, keep still to sleep', { seconds: 5 }); }
    const low = seated ? look.y < -.35 : P.crouch > .42, hang = P.hands?.palm ? Math.min(eye.y - P.hands.palm('left').y, eye.y - P.hands.palm('right').y) > .34 : false, busy = S.hands?.job?.key && S.hands.job.key !== 'rest' || P.climbing || P.swimming || P.mode && P.mode !== 'ground' || a.snared || a.tangled > 0 || a.grabbed || (a.health.bleeding || 0) > .002 || L.down.squeeze && !a.held.left || R.down.squeeze && !a.held.right;
    const ok = low && hang && !busy && fast < .3 && (P.speed || 0) < .25 && !pressed(L) && !pressed(R) && v.sleep < (seated ? .6 : .85) && deep(a) < .1; calm += dt; if (!armed) { if (!low || !hang || fast > .6) armed = true; still = 0; base.copy(cam.position); return 0; }
    if (!ok || still > 0 && (head > .1 || spot.distanceTo(a.pos) > .25)) { still = 0; base.copy(cam.position); return 0; }
    if (still === 0) { base.copy(cam.position); spot.copy(a.pos); kind = place(a); if (calm < 6 || danger(a, 9)) return 0; } still += dt; const need = kind === 'open' ? SLEEP.open : SLEEP.still; if (still > .8) P.flash?.(0, .4 * (still - .8) / need); at.copy(eye).addScaledVector(look, .5); if (still >= need) { fall(a); return 0; } return still > .6 ? clamp(still / need) : 0; };
  Z.at = at; Z.reset = () => { const a = me(); if (a) { a.sleeping = false; a.bed = null; } asleep = false; armed = true; told = false; still = t = depth = 0; calm = 6; Z.rate = 1; Z.wokeBy = null; };
  return Z;
}
