// Who you are: six attributes, the contestant you made yourself, and what training added. No scene access, so it can be tested alone.
// An attribute is 0 to 1 with .5 ordinary, on actor.attributes. Screens show it times ten. Attributes never do anything by themselves: they
// raise and lower the finer skills in rivals-roster.js, which every other system already reads. How you behave is judged elsewhere (show-judge.js) and is not an attribute.
import { ROSTER, SKILLS, byId, FIRST_PICK, raised } from './rivals-roster.js';
import { DISTRICTS, byN, sentBy, homeOf } from './districts.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, r3 = v => Math.round(v * 1000) / 1000;
export const ATTRS = [
  { id: 'strength', name: 'Strength', icon: 'fist', does: 'Hits, throws and holds harder' },
  { id: 'endurance', name: 'Endurance', icon: 'heart', does: 'Runs longer, chills later' },
  { id: 'agility', name: 'Agility', icon: 'run', does: 'Climbs, dodges, shoots better' },
  { id: 'stealth', name: 'Stealth', icon: 'hidden', does: 'Quieter, better with locks' },
  { id: 'survival', name: 'Survival', icon: 'snare', does: 'Fire, food, tracks, wounds' },
  { id: 'charm', name: 'Charm', icon: 'ally', does: 'Mercy, trades, cheaper gifts' },
];
export const IDS = ATTRS.map(a => a.id), attrOf = id => ATTRS.find(a => a.id === id);
/** What each skill is made of. Every row adds up to 1. */
export const MADE = {
  melee: { strength: .5, agility: .5 }, block: { strength: .35, agility: .45, endurance: .2 }, ranged: { agility: .35, survival: .3, stealth: .2, strength: .15 }, throw: { strength: .6, agility: .4 },
  track: { survival: 1 }, snare: { survival: .75, stealth: .25 }, stealth: { stealth: .8, agility: .2 }, swim: { endurance: .5, agility: .5 }, cold: { endurance: .5, survival: .5 }, climb: { agility: .65, strength: .35 },
  medic: { survival: .6, charm: .4 }, craft: { survival: 1 }, fire: { survival: 1 }, read: { charm: 1 }, lock: { stealth: .6, agility: .4 }, stamina: { endurance: 1 }, steady: { endurance: .4, survival: .3, strength: .3 },
};
// skill = BASE + GAIN x the attributes it is made of: about .15 for somebody hopeless, .42 ordinary, .75 for the best.
export const BASE = .09, GAIN = .66;
/** Every attribute starts at LOW and these many tenths are yours to place, none above TOP. Training can go past TOP, to 1. */
export const LOW = 2, POINTS = 16, TOP = 8;
/** The most training can add to one attribute, and what repeats of its test are worth. */
export const TRAINED = .2, AGAIN = [1, .6, .35, .2];
/** How much more a fully favoured attribute counts in its arena. Small enough that every build wins everywhere: tools/build-sim.mjs measures it. */
export const LIFT = .6;

// What growing up somewhere leaves you with, on top of the area's own advantage.
const HOME = {
  fight: { tradeName: 'Quarry hand', skill: { block: .12, steady: .2, melee: .06 }, reason: 'The quarry took your father’s back and then his job. The prize is a house with stairs he does not have to climb.' },
  hunt: { tradeName: 'Herder', skill: { track: .22, ranged: .08, snare: .08 }, reason: 'Two bad winters and the flock is gone. You know what a third one would be.' },
  water: { tradeName: 'Boat hand', skill: { swim: .24, cold: .14 }, reason: 'The district sinks a little each year. The prize would move your family uphill.' },
  height: { tradeName: 'Line hand', skill: { climb: .22, craft: .1, stamina: .06 }, reason: 'You hung the cable the drums come in on. Nobody asked what you were paid.' },
  city: { tradeName: 'Dock runner', skill: { lock: .2, read: .12, stealth: .06 }, reason: 'You owe somebody who does not wait, and they know where your sister works.' },
  make: { tradeName: 'Shift hand', skill: { craft: .14, stamina: .14, fire: .1 }, reason: 'You put your name in extra times, for extra flour. This is the bill.' },
};
export const FIRST = { f: ['Wren', 'Mara', 'Tamsin', 'Ines', 'Rosalind', 'Juno', 'Petra', 'Ada', 'Sable', 'Leocadia', 'Nell', 'Odile'], m: ['Rowan', 'Callum', 'Mateus', 'Idris', 'Jonah', 'Anton', 'Silas', 'Kofi', 'Emil', 'Ravi', 'Teodor', 'Finn'] };
export const LAST = ['Halloran', 'Vask', 'Okafor', 'Lindqvist', 'Marsh', 'Abara', 'Castellane', 'Drummond', 'Ferreira', 'Kestrel', 'Novak', 'Thorne'];
export const SKIN = [0xf0d0bd, 0xe6bfa5, 0xdcae92, 0xcf9f7e, 0xb98a62, 0xa9724e, 0x8a5a3c, 0x6f4a33, 0x4a2f21], EYES = [0x5b7a8c, 0x5e7d55, 0x6c757c, 0x7c6a3a, 0x4a3222, 0x2a1c14], HAIRC = [0x17120f, 0x2e1f1a, 0x4f3322, 0x7b3f26, 0x8a6f4d, 0xb06a3a, 0xc6a163, 0xd9c9a3];
export const STYLES = [['short', 'Short'], ['cropped', 'Cropped'], ['shaved', 'Shaved'], ['fade', 'Fade'], ['side-part', 'Side part'], ['undercut', 'Undercut'], ['swept', 'Swept back'], ['curly', 'Curly'], ['wavy', 'Wavy'], ['locs-short', 'Short locs'], ['pixie', 'Pixie'], ['fringe', 'Fringe'], ['bob', 'Bob'], ['shoulder', 'Shoulder length'], ['tied', 'Tied back'], ['bun', 'Bun'], ['ponytail', 'Ponytail']];
export const BODY = [['Slight', .25, .12], ['Lean', .42, .12], ['Average', .45, .24], ['Strong', .66, .18], ['Heavy', .6, .34]], FACE = [['Fine', .3, .38, .62], ['Even', .45, .5, .5], ['Sharp', .42, .7, .7], ['Broad', .68, .52, .35]], MARKS = [['None', []], ['Freckles', ['freckles']], ['Scarred brow', ['scar-brow']], ['Scarred chin', ['scar-chin']], ['Sunburnt', ['sunburn']]];
export const TALL = { f: [1.56, 1.84], m: [1.62, 1.94] };

/** The choices a new contestant starts from. All plain numbers and words, so they can be kept as they are. */
export const blank = () => ({ sex: 'f', age: 20, name: '', first: 0, last: 0, district: 7, skin: 2, eyes: 1, hair: 14, hairc: 2, body: 1, face: 1, mark: 0, tall: 1.7, points: Object.fromEntries(IDS.map((id, i) => [id, LOW + [3, 3, 3, 2, 3, 2][i]])) });
export const spent = c => IDS.reduce((n, id) => n + c.points[id] - LOW, 0), spare = c => POINTS - spent(c);
/** Whatever was stored, made into something the game can use: grown up, on budget, inside every list. */
export function tidy(c) {
  const b = blank(), o = { ...b, ...(c && typeof c === 'object' ? c : {}) }, ix = (k, l) => { o[k] = Number.isSafeInteger(o[k]) ? ((o[k] % l.length) + l.length) % l.length : b[k]; };
  o.sex = o.sex === 'm' ? 'm' : 'f'; o.age = cl(Math.round(+o.age) || 20, 18, 23); o.district = +c?.district; if (!byN(o.district) || !Number.isInteger(o.district)) o.district = (DISTRICTS.find(d => d.area === o.area) || byN(b.district)).n; /* before there were districts only the skill area was kept */ if (homeOf[o.slot] && byId[o.slot].sex === o.sex) { o.district = homeOf[o.slot]; o.area = c.area; } else { delete o.slot; o.area = byN(o.district).area; } /* slot: only in matches saved back then */ o.name = String(o.name || '').replace(/[^\p{L}\p{M}'’ .-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 28);
  ix('first', FIRST.f); ix('last', LAST); ix('skin', SKIN); ix('eyes', EYES); ix('hair', STYLES); ix('hairc', HAIRC); ix('body', BODY); ix('face', FACE); ix('mark', MARKS); const T = TALL[o.sex]; o.tall = Math.round(cl(+o.tall || b.tall, T[0], T[1]) * 100) / 100;
  const p = {}; for (const id of IDS) p[id] = cl(Math.round(+c?.points?.[id]) || LOW, LOW, TOP); o.points = p; for (let n = 0; spare(o) < 0; n++) { const id = IDS[n % IDS.length]; if (p[id] > LOW) p[id]--; } return o;
}
/** Skills from attributes, and from where someone grew up. */
export function skills(attributes, area) { const s = {}, h = HOME[area]?.skill || {}; for (const k of SKILLS) { let x = 0; for (const id in MADE[k]) x += MADE[k][id] * (attributes[id] ?? .5); s[k] = r3(cl(BASE + GAIN * x + (h[k] || 0))); } return s; }
/** The attributes that would give somebody the skills they have: how the others get theirs. */
export function derive(skill) { const o = {}; for (const id of IDS) { let n = 0, w = 0; for (const k of SKILLS) { const m = MADE[k][id]; if (!m) continue; n += (skill?.[k] ?? .3) * m; w += m; } o[id] = r3(cl((n / w - BASE) / GAIN, .05, .9)); } return o; }
/** Whose place you take: the one of your sex from your district, so there is still one boy and one girl from each. The other one is your partner. */
export const slotOf = (district, sex) => sentBy(district, sex) || FIRST_PICK;
/** A contestant in the shape of a roster entry. */
export function person(c) {
  c = tidy(c); const h = HOME[c.area], b = BODY[c.body], f = FACE[c.face], name = c.name || FIRST[c.sex][c.first] + ' ' + LAST[c.last], slot = c.slot || slotOf(c.district, c.sex), attributes = Object.fromEntries(IDS.map(id => [id, c.points[id] / 10])), at = byId[slot];
  return { id: 'own', own: true, slot, district: c.district, area: c.area, trade: 'own', tradeName: h.tradeName, name, short: name.split(' ')[0], sex: c.sex, age: c.age, temper: { nerve: .6, risk: .5, temper: .35, warmth: .5, honesty: .6, talk: .5, patience: .5 }, reason: h.reason, weakness: 'Nobody here knows it yet. Keep it that way.', wants: [], hides: false, attributes, skill: raised(skills(attributes, c.area), c.district),
    looks: { sex: c.sex, age: c.age, number: ROSTER.indexOf(at) + 1, district: c.district, height: c.tall, muscle: b[1], fat: b[2], skin: SKIN[c.skin], hair: { style: STYLES[c.hair][0], color: HAIRC[c.hairc] }, eyes: EYES[c.eyes], face: { jaw: f[1], nose: f[2], cheek: f[3] }, marks: [...MARKS[c.mark][1]], clothes: { ...at.looks.clothes } } };
}

/** Costs that no skill touches: need (thirst and hunger), chill (losing warmth in cold and water), load (what carrying slows), price (what a drum costs). 1 for an ordinary person. */
export function costs(t, ease = () => 1) { const e = t.endurance ?? .5, s = t.strength ?? .5, c = t.charm ?? .5, v = t.survival ?? .5; return { need: (1.12 - .12 * e - .12 * v) * ease('endurance') * ease('survival'), chill: (1.2 - .4 * e) * ease('endurance'), load: (1.25 - .5 * s) * ease('strength'), price: (1.25 - .5 * c) * ease('charm') }; }
/** What charm adds when somebody has to be talked round: into mercy, a truce or a trade. Between -.12 and .12, so a very charming person is not twice as safe as a charming one. */
export const word = a => cl((a?.attributes?.charm ?? .5) - .5, -.3, .3) * .4;

const KEY = 'survivortrials.own';
export function createBuild(G) {
  let own = null, made = null, playing = null, lifted = false; try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) own = tidy(s); } catch {}
  const me = () => G.player?.actor, all = () => G.match?.actors || [], fit = a => { if (a.attributes) a.fit = costs(a.attributes, lifted ? k => G.arena?.ease?.(a, k) ?? 1 : undefined); }; // the arena stays a secret until the doors open
  const B = { ATTRS, log: [], start: null,
    /** The choices behind your own contestant, or null if there is none yet. */ get choice() { return own; },
    /** Your own contestant as a roster entry, or null. */ get own() { return own ? made ||= person(own) : null; },
    keep(c) { own = tidy(c); made = null; try { localStorage.setItem(KEY, JSON.stringify(own)); } catch {} return B.own; },
    /** A pick into a person: 'own' or a roster id. In a match, 'own' is the one it was started with, whatever has been changed since. */
    who: id => id === 'own' ? playing || B.own : byId[id] || null,
    /** Called as a match begins, and by a loaded one with the contestant it was saved with. */ play(id, saved) { playing = id === 'own' ? saved ? person(saved) : B.own : null; if (playing) playing.choice = tidy(saved || own); }, get playing() { return playing; }, stop() { playing = null; },
    /** Everyone gets attributes, once the cast is known. */
    setup() { lifted = false; B.log = []; for (const a of all()) { const s = a.isPlayer ? B.who(G.match.pick) : null; a.attributes = { ...(s?.attributes || derive(a.skill)) }; } B.start = { ...me()?.attributes }; first(); for (const a of all()) fit(a); },
    /** Raises an attribute and the skills made from it. Returns how much it rose. */
    raise(a, id, n) { const t = a?.attributes; if (!t || !(id in t)) return 0; const was = t[id]; t[id] = r3(cl(was + n)); const d = t[id] - was; for (const k of SKILLS) if (MADE[k][id]) a.skill[k] = r3(cl((a.skill[k] ?? .3) + GAIN * MADE[k][id] * d)); fit(a); return d; },
    gained: id => Math.max(0, (me()?.attributes?.[id] ?? 0) - (B.start?.[id] ?? 0)),
    /** What the next go at a test would be worth if it went perfectly. */ worth(id, size = .1) { const n = Math.round(B.log.reduce((a, l) => a + (l.id === id && l.size === size ? l.q : 0), 0)); /* a bad try does not count against you */ return Math.min(size * AGAIN[Math.min(n, AGAIN.length - 1)], Math.max(0, TRAINED - B.gained(id)), 1 - (me()?.attributes?.[id] ?? 1)); },
    /** The player did a test: q 0 to 1. size is what a perfect first go gives. */
    train(id, q, size = .1, from = 'test') { const n = B.raise(me(), id, B.worth(id, size) * cl(q)); B.log.push({ id, q: r3(cl(q)), size, up: r3(n), from }); G.events.emit('trained', { attribute: id, quality: q, gain: n, from }); return n; },
    /** Straight to the doors: an ordinary few days, spent on what you are already best at. */
    quick() { const a = me(); if (!a?.attributes) return; for (const id of [...IDS].sort((x, y) => a.attributes[y] - a.attributes[x]).slice(0, 3)) B.train(id, .6, .1, 'quick'); },
    /** The doors open: what this arena favours counts for more, in everybody. */
    lift() { if (lifted) return; lifted = true; const F = G.arena?.favours; for (const a of all()) fit(a); if (!F) return; for (const a of all()) for (const id of IDS) { const f = F[id] || 0; if (!f || !a.attributes) continue; const n = GAIN * LIFT * f * (a.attributes[id] - .5); for (const k of SKILLS) if (MADE[k][id]) a.skill[k] = r3(cl((a.skill[k] ?? .3) + n * MADE[k][id])); } },
    /** For the results and the records. */ summary: () => ({ pick: G.match?.pick, name: me()?.name, start: { ...B.start }, end: { ...me()?.attributes }, tests: B.log.map(l => ({ ...l })) }) };
  // Charm is a little of the first impression. Most of it shows later, in what people can be talked into: word().
  function first() { for (const r of G.rivals?.list || []) for (const o of all()) if (o !== r && r.mind?.trust) r.mind.trust[o.ix] = cl(r.mind.trust[o.ix] + word(o) * .5, -1, 1); }
  G.events.on('phase', ({ phase }) => { if (phase === 'release') B.lift(); });
  G.save?.register?.('build', { version: 1, save: io => ({ who: all().map(a => [io.ref(a), { ...a.attributes }]), start: { ...B.start }, log: B.log.map(l => ({ ...l })), lifted }),
    load(d, io) { for (const [i, v] of d.who) { const a = io.actor(i); if (a) a.attributes = { ...v }; } B.start = { ...d.start }; B.log = d.log.map(l => ({ ...l })); lifted = d.lifted; for (const a of all()) fit(a); } }); // the skills themselves are saved with the people
  return B;
}
