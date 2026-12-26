// The arenas. Everything that makes one place different from another is written down here once; the systems read G.arena and never ask for an arena by name.
// Ask G.arena: id, name, uniform, favours, trait(actor, name), ease(actor, name). It is settled before every G.reset, saved with the match, and never told to the player before the doors open.
import { hash } from './world-util.js';
export const TRAITS = ['strength', 'endurance', 'agility', 'stealth', 'survival', 'charm'];
// uniform   everyone in the match wears this. cut and colors use the same words as looks.clothes in rivals-roster.js; clothes(uniform) turns it into exactly that.
//           material: how the cloth should look. badge: shape, colour and where. number: true if each person's number is worn, and where.
// favours   which attributes this arena rewards, 0 to 1. 1 is the most any arena may give, and even that is small: see EDGE.
export const ARENAS = [
  { id: 'flood', name: 'The Drowned Forest',
    uniform: { cut: { top: 'rashguard', layer: 'shell', legs: 'trousers', boots: 'laced' }, colors: { top: 0x23282a, layer: 0x34403a, legs: 0x2a2d2b, boots: 0x1d1b19, trim: 0xc8642a }, material: 'waxed', badge: { shape: 'wave', color: 0xc8642a, at: 'chest' }, number: { at: ['back', 'sleeve'], color: 0xd8d2c0 } },
    favours: { agility: 1, endurance: .5 } },
];
/** The most a favoured attribute can take off a cost, or add to one, between the worst and the best person. Small on purpose: it should be felt, never decide a match. */
export const EDGE = .16;
export const byId = Object.fromEntries(ARENAS.map(a => [a.id, a]));
/** The arena a match seed leads to. */
export const arenaOf = seed => ARENAS[Math.min(ARENAS.length - 1, hash(seed | 0, 1207) * ARENAS.length | 0)].id;
/** The uniform in the shape of looks.clothes. */
export const clothes = u => ({ top: u.cut.top, topColor: u.colors.top, layer: u.cut.layer, layerColor: u.colors.layer, legs: u.colors.legs, boots: u.colors.boots });
// Until someone has attributes of their own, their skills stand in for them.
const FROM = { strength: ['melee', 'block'], endurance: ['stamina', 'steady', 'cold'], agility: ['climb', 'throw', 'swim'], stealth: ['stealth', 'track'], survival: ['snare', 'fire', 'craft'], charm: ['read'] };

export function create(G) {
  const P = G.params, pin = P?.get?.('arena') || (P?.has?.('seed') ? 'flood' : null); let now = byId[pin] || ARENAS[0], next = null; // a page opened with a fixed seed keeps the first arena unless ?arena= says otherwise
  const A = { always: false, TRAITS, list: ARENAS,
    get id() { return now.id; }, get name() { return now.name; }, get uniform() { return now.uniform; }, get favours() { return now.favours; }, /** the whole entry */ get def() { return now; },
    /** The arena for a seed, unless one is fixed by the address or the settings. */ of: seed => byId[pin] ? pin : byId[G.settings?.arena] ? G.settings.arena : arenaOf(seed),
    /** Before G.reset: the arena of the match about to begin. */ set(id) { next = byId[id] ? id : null; if (next) now = byId[next]; return now.id; },
    /** An attribute of a person, 0 to 1, .5 is ordinary. */ trait(a, k) { const v = a?.attributes?.[k]; if (typeof v === 'number') return Math.max(0, Math.min(1, v)); const s = a?.skill; if (!s) return .5; let n = 0; for (const q of FROM[k]) n += s[q] ?? .3; return Math.max(0, Math.min(1, n / FROM[k].length)); },
    /** Multiply a cost by this. 1 for an ordinary person or an attribute this arena does not favour; about .92 for the best and 1.08 for the worst where it is favoured most. */ ease: (a, k) => 1 - (A.trait(a, k) - .5) * EDGE * (now.favours[k] || 0),
    reset(seed) { now = byId[next || A.of(seed)]; next = null; } };
  return A;
}
