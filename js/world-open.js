// What a place without a dam needs: the ground without the spillway on top, and where the match starts.
import { cl } from './world-util.js';
import { HALF, STEP, GN } from './world-layout.js';
/** Exactly the triangles of the terrain mesh, and nothing else. */
export function openGround(H) { const height = (x, z) => { const u = cl((x + HALF) / STEP, 0, GN - 1.001), v = cl((z + HALF) / STEP, 0, GN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GN + i, h00 = H[k], h11 = H[k + GN + 1]; return a > b ? h00 + (H[k + 1] - h00) * a + (h11 - H[k + 1]) * b : h00 + (H[k + GN] - h00) * b + (h11 - H[k + GN]) * a; }; return { terrainY: height, height }; }
/** The part of the map everybody starts on, as G.world.start. With a dam that is the concrete in front of it; without one, the ring round the middle.
 *  has(x, z, line)  is this the start? line is how far from the dam the edge is drawn (a z), and moves the edge of a ring by as much
 *  low(z)           the least z something may be put at, where the dam or the spillway would otherwise be in the way
 *  grows(x, z)      can plants grow and small things lie on the ground here?
 *  slab(x, z)       is this the concrete slab of the spillway?       inside(x, z)  can anybody get here at all? */
export const DAM = { ring: false, x: 0, z: -92, has: (x, z, line = -62) => z < line, low: z => z, slab: (x, z) => z < -69 && Math.abs(x) < 54, inside: () => true, grows: (x, z) => z >= -69 || Math.abs(x) >= 54, some: null };
// A layout may give its start: heap, how far out the gear lies; dry, a radius inside which nothing grows; out, the least share of the way out for a place at random, past a lake for instance.
export const ringStart = (s, room) => ({ ring: true, x: s.x, z: s.z, r: s.r, heap: s.heap ?? s.r - 6, dry: s.dry || 0, room, has: (x, z, line = -62) => Math.hypot(x - s.x, z - s.z) < s.r + 5 + (line + 62) * .5, low: () => -119, slab: () => false, wheat: s.wheat || null, grows: (x, z) => (s.dry ? Math.hypot(x - s.x, z - s.z) > s.dry : !s.field || (x / s.field.x) ** 2 + (z / s.field.z) ** 2 < 1) && !s.bare?.some(b => ((x - b.x) / b.a) ** 2 + ((z - b.z) / b.b) ** 2 < 1), inside: (x, z, m = 1) => (x / (room.x - m)) ** 2 + (z / (room.z - m)) ** 2 < 1,
  /** A place at random, a share of the way out: from 0 at the middle to 1 at the edge. */ some: (rnd, a = .35, b = .9) => { a = Math.max(a, s.out || 0); const t = rnd() * 6.28318, k = a + rnd() * (b - a); return [Math.cos(t) * room.x * k, Math.sin(t) * room.z * k]; } });
