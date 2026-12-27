// What people look like between fights: where their eyes go, what their hands do while they wait, and how one way of moving passes into the next.
// It only reads what somebody already knows and wants. It never changes a choice, a road, a speed or a sound, and it never draws from the match's own dice.
import * as THREE from 'three';
import { cl } from './rivals-bridge.js';
const rnd = Math.random, V3 = () => new THREE.Vector3(), GAIT = { walk: 1, run: 1, sneak: 1, limp: 1 }, STAND = { idle: 1, talk: 1, wary: 1, cower: 1, crouch: 1 }, OPEN = { idle: 1, crouch: 1, wary: 1, sit: 1, walk: 1, run: 1, sneak: 1, limp: 1, talk: 1, cower: 1 };
/** Things people mean to go about unseen. */
const SLY = { hunt: 1, seek: 1, search: 1, lie: 1, steal: 1, betray: 1, special: 1, listen: 1 };
export function createLook(G, R) {
  const L = {}, out = V3(), of = r => r.looksT ||= { p: 'idle', since: -9, want: null, wantT: 0, kind: '', until: 0, k: null, at: V3(), dx: 0, dy: 0, back: 0, heard: 0, seen: null, act: null, actT: 0, next: R.now + 2 + rnd() * 8, low: 0, lowT: -9, effort: 0 };
  /** Creeping is for when there is a reason: somebody known to be near, a sound, or something to steal up on. Otherwise a careful walk. */
  L.low = r => { const s = of(r), m = r.mind; if (R.now > s.lowT) { s.lowT = R.now + .6; let near = m.heardT > R.now - 10 && m.heardD < 45; if (!near) for (const k of m.know) if (!k.dead && k.a !== r && k.a.alive && !r.allies.has(k.a) && R.now - k.t < 14 && k.pos.distanceToSquared(r.pos) < (SLY[m.goal] ? 1600 : 900)) { near = true; break; } if (near) s.creep = R.now + 5; s.low = R.now < (s.creep || 0) || m.hidden ? 1 : 0; } return s.low; };
  /** Which way of moving to show. Stops and changes that last a moment are not shown: they are only somebody making up their mind. */
  L.settle = (r, p, sp) => { const s = of(r), m = r.mind, was = r.poseNow;
    if (was === 'cower' && STAND[p] && m.fear > .42) p = 'cower';
    if (p === 'walk' && sp > .15 && (m.gait === 'run' || m.gait === 'jog') && m.hasDest && !(r.fx?.limp > .3) && (was === 'run' || was === 'walk' || was === 'guard' || STAND[was]) && sp > .4) p = 'run'; /* no stroll on the way into a run */
    let wait = 0; if (p !== was) { if (GAIT[was] && GAIT[p]) wait = p === 'run' ? sp > 2.7 ? 0 : .3 : was === 'run' ? sp > 1.6 ? .5 : .2 : .8; else if (GAIT[was] && STAND[p]) wait = p === 'cower' ? .7 : was === 'run' ? .45 : .4; else if (STAND[was] && GAIT[p]) wait = sp > .6 ? 0 : .15; else if (STAND[was] && STAND[p]) wait = p === 'talk' ? .1 : p === 'cower' ? .6 : .45; }
    if (was === 'sleep' && STAND[p] && sp < .15) wait = 1.4; else if (was === 'kneelWork' && p === 'idle') wait = .4; // half awake, or only reaching for the next thing
    if (!wait) { s.want = null; return p; } if (s.want !== p) { if (!(s.want && STAND[s.want] && STAND[p] || s.want && GAIT[s.want] && GAIT[p])) s.wantT = R.now; s.want = p; } if (R.now - s.wantT < wait) return was; s.want = null; return p; };

  const ahead = (r, turn, far, y) => { const a = r.yaw + turn; return out.set(r.pos.x - Math.sin(a) * far, r.eye.y + y, r.pos.z - Math.cos(a) * far); };
  const side = (r, p) => { const a = Math.atan2(-(p.x - r.pos.x), -(p.z - r.pos.z)) - r.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); };
  /** A point, or as far over the shoulder as a neck goes. */
  const towards = (r, p, lift) => { const a = side(r, p); if (Math.abs(a) < 1.5) return out.set(p.x, p.y + lift, p.z); return ahead(r, Math.sign(a) * 1.5, 8, 0); };
  const person = (r, k) => { const a = k.a; return k.see && a.eye?.y ? towards(r, a.eye, 0) : towards(r, k.pos, 1.4); };
  const set = (s, kind, secs, k = null) => { s.kind = kind; s.until = R.now + secs; s.k = k; };
  function choose(r, s, still) { const m = r.mind, now = R.now, T = m.threat, alarm = cl(Math.max(m.fear, m.goal === 'hunt' || m.goal === 'seek' ? .5 : 0, now - m.heardT < 12 ? .7 : 0)), roll = rnd();
    if (m.last?.there && roll < .75) return set(s, 'who', 1.5 + rnd() * 2, m.last.k); // late in a match, waiting for the one who comes
    if (T && now - T.t < 12 && T.a.alive) { const behind = Math.abs(side(r, T.pos)) > 1.5; if (behind && !still) { if (now > s.back) { s.back = now + 1.8 + rnd() * 2.4; return set(s, 'who', .55 + rnd() * .5, T); } } else if (roll < (T.d < 14 ? .85 : .6)) return set(s, 'who', .9 + rnd() * 1.8, T); }
    // who is about, the nearest first, and now and then somebody they know
    let b = null, bs = .32; for (const k of m.know) { if (!k.see || k.a === r || !k.a.alive || k.d > 32) continue; const q = (k === s.k ? .25 : 1) * (1.1 - k.d / 36) * (.5 + rnd() * .7) * (r.allies.has(k.a) ? .75 : 1.15); if (q > bs) { bs = q; b = k; } } if (b && roll < .7) return set(s, 'who', .7 + rnd() * 1.7, b);
    const aim = m.body && !m.body.looted && m.goal === 'loot' ? m.body.pos : null; if (aim && aim.distanceToSquared(r.pos) < 200 && Math.abs(side(r, aim)) < 1.2) { s.at.copy(aim); return set(s, 'spot', 1.2 + rnd()); }
    if (!still) { if (roll < .34 - alarm * .1) return set(s, 'way', .8 + rnd() * 1.6); if (roll > .9 && alarm > .4 || roll > .97) { s.dx = rnd() < .5 ? 1.5 : -1.5; s.dy = 0; return set(s, 'scan', .5 + rnd() * .4); } if (/^(scavenge|special|spread)$/.test(m.goal) && roll < .55) { s.dx = (rnd() - .5) * 1.3; s.dy = -1.15; return set(s, 'near', .7 + rnd() * .8); } s.dx = (rnd() < .5 ? -1 : 1) * (.25 + rnd() * .7); s.dy = (rnd() - .4) * .8; return set(s, 'scan', .5 + rnd() * (1.3 - alarm * .6)); }
    if (roll < .18 - alarm * .1) { s.dx = (rnd() - .5) * .8; s.dy = -1.1; return set(s, 'near', .9 + rnd() * 1.6); } // at their hands, or the ground
    s.dx = (s.dx > 0 ? -1 : 1) * (.25 + rnd() * (.75 + alarm * .35)); if (rnd() < .3) s.dx *= -.6; s.dy = rnd() < .2 ? 2.5 + rnd() * 3 : (rnd() - .4) * 1.2; set(s, 'scan', (.8 + rnd() * 2.4) * (1.15 - alarm * .5)); }
  /** Where they look when nothing has told them to: a point in the world, or null for straight ahead. Good until the next call. */
  L.eyes = (r, p, sp) => { const s = of(r), m = r.mind, now = R.now; if (!OPEN[p] && p !== s.act) return p === 'kneelWork' || p === 'work' ? up(r, s) : null;
    if (m.heardT > s.heard + .5) { if (now - m.heardT > .22) { s.heard = m.heardT; if (now - m.heardT < 3 && m.heardD > 1.5 && !(m.threat?.see && m.threat.d < 10)) { s.at.copy(m.heard); set(s, 'spot', 1.1 + rnd() * 1.6); } } } // a head comes round to a sound
    if (now > s.until || s.k && !s.k.a.alive) choose(r, s, sp < .3); switch (s.kind) { case 'who': return person(r, s.k); case 'spot': return towards(r, s.at, .6); case 'scan': return ahead(r, s.dx, 14, s.dy * (Math.abs(s.dy) > 2 ? 1 : 1.4)); case 'near': return ahead(r, s.dx, 1.6, s.dy); } return null; };
  /** Hands at work, eyes on it, with a quick look round now and then. The more there is to fear, the more often. */
  function up(r, s) { const m = r.mind; if (R.now > s.until) { if (s.kind === 'work') { const T = m.threat; if (T && R.now - T.t < 15 && rnd() < .6) set(s, 'who', .6 + rnd() * .8, T); else { s.dx = (rnd() - .5) * 2.4; s.dy = .3; set(s, 'scan', .5 + rnd() * .7); } } else set(s, 'work', 1.6 + rnd() * (5.5 - m.fear * 4)); } return s.kind === 'who' && s.k.a.alive ? person(r, s.k) : s.kind === 'scan' ? ahead(r, s.dx, 12, s.dy) : null; }
  /** Even in a talk nobody stares without a break. */
  L.glance = r => { const s = of(r); if (R.now > s.until) { if (s.kind === 'off') set(s, 'on', 2.2 + rnd() * 3.5); else { s.dx = (rnd() < .5 ? -1 : 1) * (.3 + rnd() * .4); s.dy = (rnd() - .7) * 1.5; set(s, s.kind === 'on' ? 'off' : 'on', .45 + rnd() * .6); } } return s.kind === 'off' ? ahead(r, side(r, r.mind.lookAt.pos) + s.dx, 4, s.dy) : null; };

  /** Small things people do while they stand: catch their breath, hug themselves against the cold, wipe their face, see to what they carry. */
  L.idle = (r, p) => { const s = of(r), m = r.mind, now = R.now; if (p !== 'idle' || m.threat && m.threat.d < 14 && m.threat.see || r.practice && r.w) { s.act = null; if (s.next < now + 1) s.next = now + 1 + rnd() * 3; return p; }
    if (s.act) { if (now < s.actT) return s.act; s.act = null; s.next = now + 3 + rnd() * 9; return p; } if (now - m.heardT < 5 && m.heardD < 50) return 'wary'; if (now < s.next && !(s.effort > .62 && now > s.next - 7)) return p;
    const free = !r.held.right, cold = (r.vitals.warmth ?? 1) < .45; let g = null, t = 2.4; if (s.effort > .55) { g = 'pant'; t = 3 + s.effort * 4; } else if (cold && free && rnd() < .8) { g = 'hug'; t = 5 + rnd() * 6; } else if (s.effort > .2 && rnd() < .5) g = 'brow'; else { const q = rnd(); if (!free && q < .45) { g = 'check'; t = 2.6 + rnd() * 1.6; } else if (q < .6) { g = 'brow'; t = 2; } else if (q < .75) { g = 'roll'; t = 2.2; } }
    if (!g) { s.next = now + 4 + rnd() * 7; return p; } s.act = g; s.actT = now + t; return g; };
  /** How the body itself is doing, for the way it breathes and shivers. */
  L.feel = (r, b, dt) => { const s = of(r), st = r.vitals.stamina ?? 1, want = cl((.62 - st) / .5) * .8 + ((r.exertion || 0) > .85 ? .35 : 0); s.effort += cl(cl(want) - s.effort, -dt * .10, dt * .22); const M = b.mood; if (!M) return; M.effort = s.effort; const c = cl((.5 - (r.vitals.warmth ?? 1)) / .45) * .8; M.cold += cl(c - M.cold, -dt * .2, dt * .2); };
  return L;
}
