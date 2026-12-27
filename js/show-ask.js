// Asking the one who came back. Hold one empty hand up over your head, alone and still. If what you need is a long way off they tell you which way.
// If it is close they say nothing, because everybody can hear them, and the silence is the answer: stop, listen, and look at the ground.
import * as THREE from 'three';
export const CLOSE = 45, HOLD = 1.5, AGAIN = 40; // metres that count as close; seconds to hold the hand up; seconds before asking again does anything
export const RULE = 'If you need something, hold one empty hand up over your head. If I say nothing, that is an answer. It means it is close to you.';
export function createAsk(G, S) {
  const me = () => G.player?.actor, later = [], v = new THREE.Vector3(); let clock = 0, up = 0, cool = 0, last = null;
  const wait = (s, f) => later.push([clock + s, f]), toward = (a, b) => { const x = b.x - a.x, z = b.z - a.z, side = x > 0 ? 'east' : 'west'; return Math.abs(z) > Math.abs(x) * 1.6 ? z < 0 ? G.arena?.words.north ? 'north' : 'toward the dam' : G.arena?.words.south ? 'south' : 'away from the dam' : Math.abs(x) > Math.abs(z) * 1.6 ? side : `${side}, and ${z < 0 ? G.arena?.words.north ? 'north' : 'toward the dam' : G.arena?.words.south ? 'south' : 'away from the dam'}`; };
  /** The nearest place where water stands over the ground. */
  function water(p) { const W = G.world, Q = G.water; if (!W?.height || !Q?.depth) return null; for (let d = 3; d < 130; d += 4) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + d, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (Math.abs(x) > 118 || z > 118 || z < W.start.low(-66) || !W.start.inside(x, z)) continue; const y = W.height(x, z); if (Q.depth(x, y, z) > .15) return new THREE.Vector3(x, y + .3, z); } return null; }
  function food(p) { let b = null, bd = 1e9; for (const s of G.survival?.forage?.sites || G.world?.spots?.herb || []) { if (G.survival?.forage?.left?.(s) === 0 || s.y < (G.water?.level ?? -99)) continue; const d = (s.x - p.x) ** 2 + (s.z - p.z) ** 2; if (d < bd) { bd = d; b = s; } } return b && new THREE.Vector3(b.x, (b.y || 0) + .5, b.z); }
  const X = { get last() { return last; }, water, food,
    /** What they do when you ask. Returns 'full', 'near', 'far' or 'none'. */
    ask() { const a = me(), t = a.vitals || {}, thirst = 1 - (t.water ?? 1), hunger = 1 - (t.food ?? 1); cool = AGAIN; if (thirst < .35 && hunger < .5) { S.draw?.say?.('You have what you need. Put your hand down.'); return last = 'full'; }
      const dry = thirst >= .35 && thirst >= hunger * .7, at = dry ? water(a.pos) : food(a.pos); if (!at) { S.draw?.say?.('I cannot see any from here. Keep moving.'); return last = 'none'; } const d = Math.hypot(at.x - a.pos.x, at.z - a.pos.z);
      if (d > CLOSE) { S.draw?.say?.(`${dry ? 'No water' : 'Nothing to eat'} near you. Go ${toward(a.pos, at)}.`); return last = 'far'; }
      wait(3.5, () => G.ui?.toast?.('No answer', { icon: 'no', col: '#a9b3a4', seconds: 4 })); for (const s of [5.5, 11, 18]) wait(s, () => { const p = me()?.pos; if (!p) return; v.copy(at).sub(p); if (v.length() > 20) v.setLength(20); G.audio?.play?.(dry ? 'frog' : 'bird', { pos: v.add(p).clone(), gain: 1.1 }); }); return last = 'near'; },
    reset() { later.length = 0; clock = up = cool = 0; last = null; },
    update(dt) { if (G.paused) return; clock += dt; for (let i = later.length - 1; i >= 0; i--) if (later[i][0] <= clock) later.splice(i, 1)[0][1](); const a = me(), I = G.input?.hands; cool -= dt; if (G.state !== 'play' || G.match?.locked || !a?.alive || a.sleeping || !I || !S.draw?.coach || cool > 0 || G.player?.climbing || G.ui?.choosing || G.rivals?.dealing || G.player?.swimming) { up = 0; return; }
      let high = 0, low = 0; for (const s of ['left', 'right']) { const h = I[s]; if (!h?.pos) continue; const y = h.pos.y - a.eye.y; if (y > .16 && !a.held?.[s] && !h.down?.squeeze && !h.down?.trigger && (h.vel?.length?.() || 0) < .5) high++; else if (y < -.15) low++; } const alone = !(G.rivals?.list || []).some(r => r.alive && !r.allies?.has(a) && r.pos.distanceToSquared(a.pos) < 200);
      up = high === 1 && low === 1 && alone && (a.vel?.lengthSq?.() || 0) < 1 ? up + dt : 0; if (up > HOLD) { up = 0; for (const h of ['left', 'right']) I[h]?.pulse?.(.3, 60); X.ask(); } } };
  return X;
}
