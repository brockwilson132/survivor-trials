// How the others live with the hours of the jungle clock (clock.js). Whoever is in the wedge that wakes gets out of it sideways. After a few hours the sharper ones see the pattern: they leave before their hour
// comes, and go to the side it has already passed. Everybody drinks at the trees, never from the lake.
import * as THREE from 'three';
/** Hours somebody must live through before the pattern shows. */
const SEEN = 3, AHEAD = 16;
export function createClockSense(G, R, X, V, M) {
  const rnd = () => G.rng(), C = () => G.clock, spot = new THREE.Vector3(), sharp = r => (r.skill.track + r.skill.snare + r.temper.nerve) / 3 + (r.ix * 7 % 10) * .02 > .5;
  /** They know where danger is due, not only where it is. */
  const knows = r => (r.mind.hours || 0) >= SEEN && sharp(r);
  M.addGoal('hour', { hold: 5,
    want: (r, m) => { const c = C(); if (!c || c.hour < 0 || R.gather) return 0; if (c.bad(r.pos, m.goal === 'hour' ? 3 : 0)) return c.left < 6 ? .5 : 1.95; return knows(r) && c.soon(r.pos) < AHEAD && !m.fight ? 1.3 : 0; },
    run(r, m) { const c = C(); if (m.hasDest && !m.failed && m.hourT === c.turn) return; if (m.hourT !== c.turn) { m.hourT = c.turn; if (rnd() < .4) R.say(r, 'hourgo'); } const back = !c.bad(r.pos, 3) ? null : knows(r) && rnd() < .7; if (back === null) { const h = c.next, a = (h + 1) * Math.PI / 6 + 8 / Math.max(50, Math.hypot(r.pos.x, r.pos.z)); /* its hour is close: over the far side, or down to the sand if that is nearer */ const d = Math.min(108, Math.max(50, Math.hypot(r.pos.x, r.pos.z))), q = Math.hypot(r.pos.x, r.pos.z) < 70 ? 49 / d : 1; if (q < 1) spot.set(r.pos.x * q, 0, r.pos.z * q); else spot.set(Math.sin(a) * d, 0, -Math.cos(a) * d); spot.y = G.world.height(spot.x, spot.z); } else c.away(r.pos, spot, back);
      if (m.failed) { m.failed = false; const l = Math.hypot(r.pos.x, r.pos.z) || 1, k = (49 + rnd() * 3) / l; spot.set(r.pos.x * k + (rnd() - .5) * 8, 0, r.pos.z * k + (rnd() - .5) * 8); spot.y = G.world.height(spot.x, spot.z); } m.spot.copy(spot); V.go(r, m.spot, (r.vitals.stamina ?? 1) > .1 ? 'run' : 'jog', 2); } });
  G.events.on('hour', () => { const c = C(); for (const r of R.list) { if (!r.alive) continue; r.mind.hours = (r.mind.hours || 0) + 1; if (c.bad(r.pos)) { if (r.sleeping) M.wake(r); r.mind.think = 0; } } });
  return { knows };
}
