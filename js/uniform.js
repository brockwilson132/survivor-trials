// What everyone in the trials wears: G.arena.uniform (the shape is described in arena.js), read here by bodies, sleeves and portraits alike.
// Anything an arena leaves out comes from the forest's, so { colors: { layer: 0x6b5a3c } } is already a whole uniform.
import { ROSTER } from './rivals-roster.js';
import { homeOf } from './districts.js';
import { ARENAS } from './arena.js';
export const TOPS = ['tee', 'henley', 'shirt', 'flannel', 'sweater', 'hoodie', 'rashguard'], LAYERS = ['vest', 'cardigan', 'jacket', 'shell', 'coat'];
/** How the outer cloth takes the light: [added roughness, wet-looking shine, fuzz]. */
export const MATERIALS = { canvas: [0, 0, 0], waxed: [-.22, .10, 0], wool: [.05, 0, .9], rubber: [-.36, .22, 0] };
/** Badges that can be drawn (bodies-shade.js draws them, in this order after the ten digits). */
export const BADGES = ['wave', 'peak', 'leaf', 'sun', 'flame', 'ring'];
export const FOREST = ARENAS[0].uniform;
const seen = new WeakMap(), hex = (v, d) => Number.isFinite(v) ? v : typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v) ? parseInt(v.replace('#', ''), 16) : d;
const places = (v, d) => v == null ? d : Array.isArray(v) ? v : [v];
function whole(u) {
  const c = u.cut || {}, k = u.colors || {}, colors = {}, F = FOREST; for (const n in F.colors) colors[n] = hex(k[n], F.colors[n]);
  const b = u.badge === undefined ? F.badge : u.badge, n = u.number === undefined || u.number === true ? F.number : u.number;
  const w = { colors, material: MATERIALS[u.material] ? u.material : F.material, trim: k.trim !== null, // trim: null means no shoulders or arm band
    cut: { top: TOPS.includes(c.top) ? c.top : F.cut.top, layer: c.layer === null ? null : LAYERS.includes(c.layer) ? c.layer : F.cut.layer, closed: !!c.closed }, // closed: the jacket is done up
    badge: b && BADGES.includes(b.shape ?? F.badge.shape) ? { shape: b.shape ?? F.badge.shape, color: hex(b.color, colors.trim), at: places(b.at, ['chest']) } : null,
    number: n ? { at: places(n.at, F.number.at), color: hex(n.color, F.number.color) } : null };
  w.shape = w.cut.top + '/' + (w.cut.layer || '') + (w.cut.closed ? '/closed' : ''); w.key = JSON.stringify(w); return w;
}
/** What everyone wears before the match, the same whatever the arena, so that it gives nothing away: close-fitting, with the number. */
export const TRAINING = { cut: { top: 'rashguard', layer: null }, material: 'canvas', colors: { top: 0x26292f, layer: 0x26292f, legs: 0x1b1d22, boots: 0x15161a, trim: 0x9c2f2b }, badge: null, number: { at: ['chest', 'back', 'sleeve'], color: 0xd9d6ce } };
/** Any uniform with every field filled in, for one person's clothes on one evening (show-outfits.js). */
export const kitOf = u => full(u);
const full = u => { let w = seen.get(u); if (!w) seen.set(u, w = whole(u)); return w; };
/** With every field filled in. shape is the cut (another shape needs other meshes), key is everything. Do not edit an arena's uniform in place: give it a new object. */
export const trainingOf = () => full(TRAINING), arenaKit = G => full(G?.arena?.uniform || FOREST);
/** The uniform in force now. */
export const uniformOf = G => G?.uniform?.which === 'training' ? trainingOf() : arenaKit(G);
/** G.uniform. Every reset puts the training uniform on; wear('arena') changes everyone, a body a frame as soon as its new shape is there. Calling it again does no harm. */
export function create(G) {
  const U = { which: 'training', always: true, /** 'training' or 'arena' */ wear(k = 'arena') { U.which = k === 'training' ? 'training' : 'arena'; }, get now() { return uniformOf(G); },
    /** True when everyone could change this moment. The shapes are made in the background from the reset on. */ get ready() { return G.bodies?.prepared !== false; },
    reset() { U.which = 'training'; } };
  return U;
}
/** What is worn at a place ('chest', 'back' or 'sleeve') as a cell of the picture strip: 0 nothing, -1 the number, else the badge's cell. */
export function markAt(w, at) { return w.number?.at.includes(at) ? -1 : w.badge?.at.includes(at) ? 10 + BADGES.indexOf(w.badge.shape) : 0; }
const NUM = Object.fromEntries(ROSTER.map((r, i) => [r.id, i + 1]));
/** The number someone wears: their district's, the same for the two who came from it. Anybody else gets one above 20. */
export function numberOf(s) { const d = s?.district ?? s?.looks?.district ?? homeOf[s?.id]; return d > 0 ? d | 0 : orderOf(s); }
/** Theirs alone, for what makes one person move unlike the next: a number they were given, else their place in the roster. */
export function orderOf(s) { const n = s?.number ?? s?.looks?.number; if (n > 0) return n % 100 | 0; if (NUM[s?.id]) return NUM[s.id]; let h = 7; for (const c of String(s?.id ?? '')) h = h * 31 + c.charCodeAt(0) >>> 0; return 21 + h % 79; }
/** The cloth at the wrist, for the player's own hands. */
export function sleeveOf(G, u = uniformOf(G)) { const out = u.cut.layer && u.cut.layer !== 'vest'; return { color: out ? u.colors.layer : u.colors.top, cut: u.cut }; }
