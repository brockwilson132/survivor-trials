// What everyone in the trials wears. One uniform for all twenty and the player; an arena may set its own as G.arena.uniform, in the same shape as FOREST.
// Anything an arena leaves out comes from FOREST, so { colors: { layer: 0x6b5a3c } } is already a whole uniform.
import { ROSTER } from './rivals-roster.js';
export const TOPS = ['tee', 'henley', 'shirt', 'flannel', 'sweater', 'hoodie', 'rashguard'], LAYERS = ['vest', 'cardigan', 'jacket', 'shell', 'coat'];
/** How the outer cloth takes the light: [added roughness, wet-looking shine, fuzz]. */
export const MATERIALS = { canvas: [0, 0, 0], waxed: [-.22, .10, 0], wool: [.05, 0, .9], rubber: [-.36, .22, 0] };
export const FOREST = {
  name: 'forest',
  cut: { top: 'tee', layer: 'shell' },      // top: one of TOPS. layer: one of LAYERS, or null for no jacket
  material: 'waxed',                         // one of MATERIALS
  colors: { top: 0x23282a, layer: 0x3d473f, legs: 0x35342d, boots: 0x231d19, trim: 0xb4622a, badge: 0xd8d2c2 }, // trim: shoulders and a band round each arm
  badge: 'number',                           // 'number' (chest, sleeves and back) or null
  trim: true,
};
const seen = new WeakMap(), hex = (v, d) => Number.isFinite(v) ? v : typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v) ? parseInt(v.replace('#', ''), 16) : d;
function whole(u) {
  const c = u.cut || {}, k = u.colors || {}, colors = {}; for (const n in FOREST.colors) colors[n] = hex(k[n], FOREST.colors[n]);
  const w = { name: u.name || 'arena', material: MATERIALS[u.material] ? u.material : FOREST.material, colors, badge: u.badge === undefined ? FOREST.badge : u.badge, trim: u.trim ?? FOREST.trim,
    cut: { top: TOPS.includes(c.top) ? c.top : FOREST.cut.top, layer: c.layer === null ? null : LAYERS.includes(c.layer) ? c.layer : FOREST.cut.layer } };
  w.shape = w.cut.top + '/' + (w.cut.layer || ''); w.key = JSON.stringify([w.shape, w.material, colors, w.badge, w.trim]); return w;
}
/** The uniform in force now, with every field filled in. shape changes when bodies must be rebuilt, key when anything changes. Do not edit an arena's uniform in place: give it a new object. */
export function uniformOf(G) { const u = G?.arena?.uniform || FOREST; let w = seen.get(u); if (!w) seen.set(u, w = whole(u)); return w; }
const NUM = Object.fromEntries(ROSTER.map((r, i) => [r.id, i + 1]));
/** The number someone wears, 1 to 99: their own if they were given one, else their place in the roster. */
export function numberOf(s) { const n = s?.number ?? s?.looks?.number; if (n > 0) return n % 100 | 0; if (NUM[s?.id]) return NUM[s.id]; let h = 7; for (const c of String(s?.id ?? '')) h = h * 31 + c.charCodeAt(0) >>> 0; return 21 + h % 79; }
/** The cloth at the wrist, for the player's own hands. */
export function sleeveOf(G) { const u = uniformOf(G), out = u.cut.layer && u.cut.layer !== 'vest'; return { color: out ? u.colors.layer : u.colors.top, cut: u.cut }; }
