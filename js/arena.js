// The arenas. Everything that makes one place different from another is written down here once; the systems read G.arena and never ask for an arena by name.
// Ask G.arena: id, name, uniform, favours, trait(actor, name), ease(actor, name). It is settled before every G.reset, saved with the match, and never told to the player before the doors open.
import { hash } from './world-util.js';
export const TRAITS = ['strength', 'endurance', 'agility', 'stealth', 'survival', 'charm'];
// uniform   everyone in the match wears this. cut and colors use the same words as looks.clothes in rivals-roster.js; clothes(uniform) turns it into exactly that.
//           material: how the cloth should look. badge: shape, colour and where. number: true if each person's number is worn, and where.
// land      which ground is grown (world-make.js). water: where the water stands when the doors open. sky: which table of light and weather.
// pressure  what drives people together. water rises to the levels in days.js; cold comes down to the levels here, then to last, then to end.
// marks     what the places two people can agree to meet at look like here. They agree on a rule backstage, before anyone knows the arena; meet() turns it into a place.
// favours   which attributes this arena rewards, 0 to 1. 1 is the most any arena may give, and even that is small: see EDGE.
// words     (shut: the place, for minds. north, south: directions, where there is no dam. heap: where the gear lies, if it is not the spillway)
//           what people and signs say about the place and its danger. where: 'in ...', for minds. {m} is a height in metres.
//           siren, above, last, end: toasts. gone, falling: spoken over the loudspeakers. launch: what the coach is told just before. rule: their one line about it. plan: advice for a fighter, for somebody who hides, for the rest.
//           next: what is coming, for minds. final: the key of the last call in show-producers-voice.js. say: what somebody shouts at the siren (rivals-speech.js). ask, soon: what people answer when you ask about it (voice-free.js).
const WORDS = {
  flood: { where: 'the forest', shut: 'a flooding forest under a dam', icon: 'wave', col: '#5cc0d6', siren: 'Water rising to {m} m', above: '', last: 'Last call. Come to the lit bridge', end: 'The last gate is open', gone: 'The forest floor is gone. Everyone is in the trees now.', falling: 'The gates open soon. Water to {m} metres.', next: 'The water rises again soon.', final: 'last', say: 'siren', ask: 'flood', coach: 'flood',
    launch: 'You have just been told it is the forest: the water rises again and again, so in the end they must go up.' },
  frost: { where: 'a frozen valley, in snow', shut: 'a frozen valley under a dam, in snow, where a killing cold comes down from the top', icon: 'cold', col: '#8fc7e8', siren: 'Killing cold down to {m} m', above: 'Killing cold. Get lower', last: 'Last call. Come to the middle of the ice', end: 'The cold has reached the ice', gone: 'The hillsides are gone. Everyone is down by the ice now.', falling: 'The cold is coming down. Nothing will live above {m} metres.', next: 'The killing cold comes further down the hill soon. Everyone has to get lower.', final: 'lastice', say: 'coldsiren', ask: 'cold', coach: 'cold', rule: 'When the cold comes, go down, never up.', change: ['launchcold', 'warm', 'go down, find shelter and make a fire'],
    launch: 'You have just been told it is the frozen valley: the killing cold comes down from the top, so they must go down when it comes, never up. If the plan was to stay high, change it.',
    plan: ['You can fight, so take one thing from the far end and go. Something warm, if you see it. When the cold comes, go down, never up.', 'Do not go for the gear. Get out of sight and keep moving, because sitting still will freeze you. When the cold comes, go down, never up.', 'Something small, close by, and then a fire. The snow is your water. When the cold comes, go down, never up.'] },
  stadium: { where: 'an old bombed stadium: an open field, stands all round it, dark passages under the stands', shut: 'an old bombed stadium with nothing to eat in it, where the stands burn from the top and the smoke sinks lower and lower', north: 'north of here', south: 'south of here', heap: 'the heap', icon: 'siren', col: '#e0782e', siren: 'Smoke sinking to {m} m', above: 'Smoke. Get lower', last: 'Last call. Come to the middle of the field', end: 'The smoke has reached the field', gone: 'The stands are gone. Everyone is on the field now, or under it.', falling: 'The top of the stands is burning. Nobody will breathe above {m} metres.', next: 'The smoke from the burning stands sinks lower soon. Everyone has to get down toward the field.', final: 'lastfield', say: 'smokesiren', ask: 'smoke', coach: 'smoke', rule: 'When the stands burn, go down, never up.', change: ['launchsmoke', 'hide', 'get under the stands and stay out of sight'],
    launch: 'You have just been told it is the old bombed stadium: an open field with the gear heaped in the middle, stands all round, and dark passages under them. There is no food in there. The stands burn from the top, so they must go down when the smoke comes, never up. If the plan was to stay high, change it.',
    plan: ['You can fight, and it is all in one heap. Take one thing and get your back against a wall. When the stands burn, go down, never up.', 'Do not go for the heap. Get under the stands, where it is dark, and listen. When the stands burn, go down, never up.', 'Take what is nearest and get off that field. There is no food in there, so somebody will have to send you some. When the stands burn, go down, never up.'] },
};
export const ARENAS = [
  { id: 'flood', name: 'The Drowned Forest', land: 'flood', sky: 'flood', water: 0, pressure: { kind: 'water', harm: ['cold', 'drown'] }, words: WORDS.flood,
    uniform: { cut: { top: 'rashguard', layer: 'shell', legs: 'trousers', boots: 'laced' }, colors: { top: 0x23282a, layer: 0x34403a, legs: 0x2a2d2b, boots: 0x1d1b19, trim: 0xc8642a }, material: 'waxed', badge: { shape: 'wave', color: 0xc8642a, at: 'chest' }, number: { at: ['back', 'sleeve'], color: 0xd8d2c0 } },
    marks: { tower: 'the {side} tower', ruin: 'the old walls', hub: 'the big tree to the {side}' },
    favours: { agility: 1, endurance: .5 } },
  { id: 'frost', name: 'The Frozen Valley', land: 'frost', sky: 'frost', water: -.35, words: WORDS.frost, pressure: { kind: 'cold', harm: ['cold', 'cold'], levels: [15, 9, 4], last: 1.6, end: -3 },
    uniform: { cut: { top: 'sweater', layer: 'coat', legs: 'trousers', boots: 'laced', closed: true }, colors: { top: 0x59636b, layer: 0x8f989d, legs: 0x3f454b, boots: 0x24262a, trim: 0x2c5f86 }, material: 'wool', badge: { shape: 'peak', color: 0x1b2226, at: 'chest' }, number: { at: ['back', 'sleeve'], color: 0x1b2226 } },
    marks: { tower: 'the {side} tower by the ice', ruin: 'the old stone walls', hub: 'the great pine to the {side}' },
    favours: { endurance: 1, survival: .5 } },
  { id: 'stadium', name: 'The Broken Stadium', land: 'stadium', sky: 'dust', water: -.7, words: WORDS.stadium, pressure: { kind: 'smoke', harm: ['burn', 'burn'], levels: [15, 9, 4], last: 1.6, end: -3 }, wild: .22,
    animals: { snake: 1, small: ['bird', 'bird', 'bird'] }, release: { 1: { snake: 5 }, 2: { snake: 3 } },
    uniform: { cut: { top: 'tee', layer: null, legs: 'trousers', boots: 'laced' }, colors: { top: 0x8a8372, layer: 0x8a8372, legs: 0x4a4236, boots: 0x2a211a, trim: 0x9c2f24 }, material: 'canvas', badge: { shape: 'ring', color: 0x9c2f24, at: 'chest' }, number: { at: ['back'], color: 0x2a211a } },
    marks: { tower: 'the {side} light tower', ruin: 'the ruined block on the field', hub: 'the middle' },
    favours: { strength: 1, stealth: .5 } },
];
/** Where to meet, said in a way that works in any arena. re: words that pick it when spoken. */
export const MEETS = [{ id: 'tall', name: 'The tallest thing we can see', re: 'tall|tallest|tower|high|highest' }, { id: 'walls', name: 'The first walls we come to', re: 'wall|walls|building|house|ruin|ruins|old' }, { id: 'left', name: 'Left of the doors, at the first landmark', re: 'left' }, { id: 'right', name: 'Right of the doors, at the first landmark', re: 'right' }];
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
    get id() { return now.id; }, get name() { return now.name; }, get uniform() { return now.uniform; }, get favours() { return now.favours; }, /** the whole entry */ get def() { return now; }, /** true where a killing cold comes down instead of water coming up */ get cold() { return now.pressure.kind === 'cold'; }, /** true where danger comes down from above, whatever it is: cold, smoke */ get falls() { return now.pressure.kind !== 'water'; }, /** what is said about this arena and its danger */ get words() { return now.words; },
    /** The arena for a seed, unless one is fixed by the address or the settings. */ of: seed => byId[pin] ? pin : byId[G.settings?.arena] ? G.settings.arena : arenaOf(seed),
    /** Before G.reset: the arena of the match about to begin. */ set(id) { next = byId[id] ? id : null; if (next) now = byId[next]; return now.id; },
    /** An attribute of a person, 0 to 1, .5 is ordinary. */ trait(a, k) { const v = a?.attributes?.[k]; if (typeof v === 'number') return Math.max(0, Math.min(1, v)); const s = a?.skill; if (!s) return .5; let n = 0; for (const q of FROM[k]) n += s[q] ?? .3; return Math.max(0, Math.min(1, n / FROM[k].length)); },
    /** Multiply a cost by this. 1 for an ordinary person or an attribute this arena does not favour; about .92 for the best and 1.08 for the worst where it is favoured most. */ ease: (a, k) => 1 - (A.trait(a, k) - .5) * EDGE * (now.favours[k] || 0),
    /** What one of MEETS comes to on the ground that is standing: { name, pos }, or null. Walking out of the doors, left is east. */
    meet(id) { const W = G.world, s = W?.spots, i = MEETS.findIndex(m => m.id === id); if (!s || i < 0) return null; const ring = W.start?.ring, far = o => Math.hypot(o.p.x, ring ? o.p.z : o.p.z + 114), L = [...(s.towers || []).map(t => ({ k: 'tower', p: t.base || t })), ...(s.ruins || []).map(p => ({ k: 'ruin', p })), ...(W.HUBS || []).map(h => ({ k: 'hub', p: new G.THREE.Vector3(h.x + 3, W.height?.(h.x + 3, h.z) ?? 0, h.z) }))].sort((a, b) => far(a) - far(b)), used = new Set(); let o = null;
      for (let n = 0; n <= i; n++) { const m = MEETS[n].id; o = L.find(q => !used.has(q) && (m === 'tall' ? q.k === 'tower' : m === 'walls' ? q.k === 'ruin' : m === 'left' ? q.p.x > 14 : q.p.x < -14)) || null; if (o) used.add(o); } // the four are always four different places
      return o && { name: now.marks[o.k].replace('{side}', o.p.x > 0 ? 'east' : 'west'), pos: o.p.clone() }; },
    /** A match without an arena of its own takes place on the ground that is standing. */ reset(seed) { now = byId[next || G.world?.arenaAt?.(seed) || A.of(seed)]; next = null; },
    /** The ground that was meant to be grown never came: go by what is there. */ follow(id) { if (byId[id] && id !== now.id) { now = byId[id]; G.events.emit('arena', { id }); } } };
  return A;
}
