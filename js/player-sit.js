// Sitting down before the match. A near a free seat: the play space goes to the seat and down, once, over most of a second, and stays. A or the stick gets up.
import * as THREE from 'three';
import { ROOMS, roomAt } from './show-facility.js';
const { hypot, max, min } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = t => (t = cl(t)) * t * (3 - 2 * t);
const TOP = .455, REACH = .95; // how high the game's seats are, how close you must be
const seats = Object.fromEntries(Object.entries(ROOMS).map(([k, R]) => [k, [...(R.seats || []), ...(R.sofa || []), ...(R.rest || []), ...(R.head?.out ? [R.head] : [])]]));

export function createSit(G, P, head) {
  const S = { on: null, drop: 0, busy: false }, to = new THREE.Vector3(), out = new THREE.Vector3(); let k = 0, dir = 0, full = 0, hold = 0, told = false, look = 0, near = null, dy = 0;
  const taken = q => { for (const r of G.rivals?.list || []) if (r.practice && r.alive !== false && (r.seat === q || r.pos && hypot(r.pos.x - q.pos.x, r.pos.z - q.pos.z) < .45)) return true; const c = G.show?.coach; return !!(c?.on && c.pos && hypot(c.pos.x - q.pos.x, c.pos.z - q.pos.z) < .45); };
  /** The free seat within reach, or null. */
  S.near = () => { const p = P.pos, L = G.show?.pre?.active || G.show?.pre === undefined ? seats[roomAt(p.x)] : null; let b = null, bd = REACH; if (L) for (const q of L) { const d = min(hypot(p.x - q.pos.x, p.z - q.pos.z), hypot(p.x - q.pos.x - q.out.x * .45, p.z - q.pos.z - q.out.z * .45) + .1); if (d < bd && Math.abs(p.y - q.pos.y) < .3 && !taken(q)) { bd = d; b = q; } } return b; };
  S.sit = (q, now = false) => { if (!q || S.on) return false; const h = head(); S.on = P.seated = q; dir = 1; k = 0; hold = 0; S.busy = true; to.set(q.pos.x - Math.sin(q.yaw) * .06 - h.x, 0, q.pos.z - Math.cos(q.yaw) * .06 - h.z); full = cl(h.y - P.pos.y - (TOP + (P.height || 1.65) * .44), 0, .75); if (now) { k = 1; G.rig.position.x += to.x; G.rig.position.z += to.z; S.drop = full; dir = 0; S.busy = false; } else G.audio?.play?.('cloth', { gain: .3 }); return true; };
  S.rise = () => { const q = S.on; if (!q || dir < 0) return; const h = head(); out.copy(q.pos).addScaledVector(q.out, .52); G.world?.collide?.(out, .22, 1.6); to.set(out.x - h.x, 0, out.z - h.z); dir = -1; dy = S.drop; k = 0; S.busy = true; };
  S.cancel = () => { S.on = P.seated = null; S.drop = 0; dir = 0; S.busy = false; };
  /** Moves the play space while sitting down or getting up. Returns true while the seat has the player. */
  S.step = (dt, stick, a, free) => { if (!S.on) return false;
    if (dir) { const o = ss(k); k = min(1, k + dt / (dir > 0 ? .75 : .6)); const s = ss(k), d = s - o; G.rig.position.x += to.x * d; G.rig.position.z += to.z * d; S.drop = dir > 0 ? full * s : dy * (1 - s); if (k >= 1) { S.busy = false; if (dir < 0) { S.cancel(); return true; } dir = 0; } }
    else { hold = stick > .5 ? hold + dt : 0; if (a || hold > .12 || !free) S.rise(); }
    return true; };
  /** Says once that a seat can be used. */
  S.hint = dt => { if (told || (look -= dt) > 0) return; look = .4; const q = S.near(); if (q && q === near && !G.show?.talk?.on) { told = true; G.events.emit('toast', { text: G.input.xr ? 'Press A to sit down.' : 'Press Space to sit down.' }); } near = q; };
  return S;
}
