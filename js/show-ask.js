// Asking the one who came back. Hold one empty hand up over your head, alone and still, and they tell you what to do next, why, which way and how (show-steer.js).
// For water or food that is close there is a sound from there as well, frogs or birds, to walk toward.
import * as THREE from 'three';
export const CLOSE = 45, HOLD = 1.5, AGAIN = 12; // metres that count as close; seconds to hold the hand up; seconds before asking again does anything
export const RULE = 'If you do not know what to do in there, hold one empty hand up over your head. I will tell you.';
export function createAsk(G, S) {
  const me = () => G.player?.actor, later = [], v = new THREE.Vector3(); let clock = 0, up = 0, cool = 0, last = null;
  const wait = (s, f) => later.push([clock + s, f]);
  /** The nearest place where water stands over the ground. */
  function water(p) { const W = G.world, Q = G.water; if (!W?.height || !Q?.depth) return null; if (W.nav?.best) return W.nav.best((x, y, z, floor) => floor && Q.depth(x, y, z) > .15 ? Math.hypot(x - p.x, z - p.z) + Math.abs(y - p.y) * .5 : Infinity); for (let d = 3; d < 130; d += 4) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + d, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (Math.abs(x) > 118 || z > 118 || z < W.start.low(-66) || !W.start.inside(x, z)) continue; const y = W.height(x, z); if (Q.depth(x, y, z) > .15) return new THREE.Vector3(x, y + .3, z); } return null; }
  function food(p) { let b = null, bd = 1e9; for (const s of G.survival?.forage?.sites || G.world?.spots?.herb || []) { if (G.survival?.forage?.left?.(s) === 0 || s.y < (G.water?.level ?? -99)) continue; const d = (s.x - p.x) ** 2 + (s.z - p.z) ** 2; if (d < bd) { bd = d; b = s; } } return b && new THREE.Vector3(b.x, (b.y || 0) + .5, b.z); }
  const X = { get last() { return last; }, water, food,
    /** What they do when you ask. Returns 'near' or 'far' when they send you somewhere, else 'told'. */
    ask() { const a = me(), n = S.steer.answer(); cool = AGAIN; if (!n.at) return last = 'told'; const at = n.at, d = Math.hypot(at.x - a.pos.x, at.z - a.pos.z); if (d > CLOSE || !['water', 'food'].includes(n.id)) return last = d > CLOSE ? 'far' : 'near';
      for (const s of [5.5, 11, 18]) wait(s, () => { const p = me()?.pos; if (!p) return; v.copy(at).sub(p); if (v.length() > 20) v.setLength(20); G.audio?.play?.(n.id === 'water' ? 'frog' : 'bird', { pos: v.add(p).clone(), gain: 1.1 }); }); return last = 'near'; },
    reset() { later.length = 0; clock = up = cool = 0; last = null; },
    update(dt) { if (G.paused) return; clock += dt; for (let i = later.length - 1; i >= 0; i--) if (later[i][0] <= clock) later.splice(i, 1)[0][1](); const a = me(), I = G.input?.hands; cool -= dt; if (G.state !== 'play' || G.match?.locked || !a?.alive || a.sleeping || !I || !S.draw?.coach || cool > 0 || G.player?.climbing || G.ui?.choosing || G.rivals?.dealing || G.player?.swimming) { up = 0; return; }
      let high = 0, low = 0; for (const s of ['left', 'right']) { const h = I[s]; if (!h?.pos) continue; const y = h.pos.y - a.eye.y; if (y > .16 && !a.held?.[s] && !h.down?.squeeze && !h.down?.trigger && (h.vel?.length?.() || 0) < .5) high++; else if (y < -.15) low++; } const alone = !(G.rivals?.list || []).some(r => r.alive && !r.allies?.has(a) && r.pos.distanceToSquared(a.pos) < 200);
      up = high === 1 && low === 1 && alone && (a.vel?.lengthSq?.() || 0) < 1 ? up + dt : 0; if (up > HOLD) { up = 0; for (const h of ['left', 'right']) I[h]?.pulse?.(.3, 60); X.ask(); } } };
  return X;
}
