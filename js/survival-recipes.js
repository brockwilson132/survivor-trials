// What things are made of. Parts are kinds, not exact items, so whatever the match throws up can stand in.
// Tags resolve against G.items.defs: exact names first, then the pattern.
export const TAGS = {
  stick: [['stick', 'branch', 'pole', 'log'], /^(stick|branch|pole|shaft|log)/], thin: [['stick', 'reed', 'shaft'], /reed|shaft|^stick/], log: [['log', 'pole', 'branch'], /^log|pole/],
  cord: [['cordage', 'cord', 'rope', 'vine', 'twine', 'bootlace', 'wire'], /cord|rope|vine|twine|lace|string/], rope: [['rope'], /rope/], fiber: [['vine', 'bark', 'fiber', 'nettle', 'grass'], /vine|bark|fib(er|re)|nettle|root_?fib/],
  wire: [['wire', 'garrote', 'snarewire'], /wire|garrote/], cloth: [['cloth', 'rag', 'shirt'], /cloth|^rag|shirt|fabric/], tape: [['tape'], /tape/], hide: [['hide', 'leather', 'padding'], /hide|leather|pelt|^padding/],
  blade: [['combatknife', 'throwknife', 'machete', 'sickle', 'hatchet', 'sword', 'fellingaxe', 'shard'], /knife|machete|sickle|hatchet|sword|axe|shard|glass|blade/], point: [['shard', 'throwknife', 'combatknife', 'glass'], /shard|knife|glass|nail|spike/],
  rock: [['rock', 'stone'], /^(rock|stone)/], bigrock: [['rock', 'log', 'slab'], /^(rock|slab|log)/], resin: [['resin', 'pitch', 'fat', 'fuel'], /resin|pitch|fat|fuel|wax/], tinder: [['tinder', 'birchbark', 'moss', 'fluff', 'paper'], /^tinder|birch|kindling|fluff|^lint|paper|moss/],
  lighter: [['lighter', 'firesteel', 'flint', 'ferro', 'matches'], /lighter|firesteel|flint|ferro|match/], feather: [['feather'], /feather|fletch/], herb: [['herb', 'yarrow', 'plantain', 'moss'], /herb|yarrow|plantain|leaf/], bitter: [['bitterroot', 'bitter'], /bitter(?!paste)/], paste: [['bitterpaste', 'paste'], /paste/],
  charcoal: [['charcoal', 'coal'], /coal/], bottle: [['bottle', 'canteen', 'flask', 'can_empty', 'pot'], /bottle|canteen|flask|^pot/], can: [['can', 'tin', 'pot'], /^can$|^tin$|^pot$|scrap/], tarp: [['tarp', 'plastic', 'poncho', 'blanket'], /tarp|plastic|sheet/], bough: [['bough', 'fern', 'leaves', 'moss'], /bough|fern|leaves/],
  stake: [['stake'], /^stake/], tool: [['lockpick', 'picks', 'wire'], /lockpick|picks/], torch: [['torch'], /^torch/], splint: [['splint'], /splint/], bandage: [['bandage', 'gauze', 'dressing'], /bandage|gauze|dressing/], tourniquet: [['tourniquet'], /tourniquet/],
  antiseptic: [['antiseptic', 'alcohol', 'iodine', 'honey'], /antisept|alcohol|iodine|honey|salve/], suture: [['suture', 'needlekit', 'stapler'], /suture|stitch|needlekit|staple/], antibiotic: [['antibiotic', 'antibiotics'], /antibio/], painkiller: [['painkiller', 'painkillers'], /painkill|morph|aspirin/], antivenom: [['antivenom'], /antiven/], poultice: [['poultice'], /poultice/],
  filter: [['filter', 'waterfilter'], /filter|purif/], hook: [['shard', 'wire'], /shard|^wire|nail|hook/], hare: [['hare'], /^hare/], fishline: [['fishline'], /fishline/], rawmeat: [['rawmeat', 'meat', 'meat_raw'], /^(raw|meat)/], rawfish: [['fish', 'rawfish', 'fish_raw'], /fish/], snare: [['snare'], /snare/],
};
/** kind 'hand' is made between the two hands: a and b are what each hand holds, extra comes from the pack or the ground close by.
 *  move: wrap (circle one hand round the other), scrape, strike, twist, press. work: how many turns, strokes or seconds. keep: parts that are not used up.
 *  kind 'place' is built on the ground, at a tree or at the water, holding `a`. time is how long a rival needs. */
export const recipes = {
  stake: { kind: 'hand', name: 'Stake', a: 'stick', b: 'blade', keep: ['b'], move: 'scrape', work: 8, out: ['stake'], time: 9, skill: 'craft' },
  spear: { kind: 'hand', name: 'Bound spear', a: 'stick', b: 'point', extra: { cord: 1 }, move: 'wrap', work: 3, out: ['spear'], time: 14, skill: 'craft' },
  hatchet: { kind: 'hand', name: 'Stone hatchet', a: 'stick', b: 'rock', extra: { cord: 1 }, move: 'wrap', work: 3, out: ['hatchet'], time: 16, skill: 'craft' },
  torch: { kind: 'hand', name: 'Torch', a: 'stick', b: 'cloth', move: 'wrap', work: 2, out: ['torch'], time: 7, skill: 'fire', bonus: 'resin' },
  bandage: { kind: 'hand', name: 'Bandage strips', a: 'cloth', b: 'blade', keep: ['b'], move: 'scrape', work: 3, out: ['bandage'], n: 2, time: 5, skill: 'medic' },
  splint: { kind: 'hand', name: 'Splint', a: 'stick', b: 'tape', alt: ['bandage'], move: 'wrap', work: 1.5, out: ['splint'], time: 7, skill: 'medic' },
  tourniquet: { kind: 'hand', name: 'Tourniquet', a: 'stick', b: 'cord', not: 'wire', move: 'twist', work: 1.5, out: ['tourniquet'], time: 6, skill: 'medic' },
  cordage: { kind: 'hand', name: 'Cord', a: 'fiber', b: 'fiber', move: 'twist', work: 3, out: ['cordage', 'cord'], time: 10, skill: 'craft' },
  rope: { kind: 'hand', name: 'Rope', a: 'cord', b: 'cord', extra: { cord: 1 }, move: 'twist', work: 4, out: ['rope'], time: 15, skill: 'craft', not: 'rope' },
  arrow: { kind: 'hand', name: 'Arrows', a: 'thin', b: 'feather', extra: { point: 1 }, move: 'wrap', work: 1.5, out: ['arrow'], n: 3, time: 10, skill: 'craft' },
  dart: { kind: 'hand', name: 'Darts', a: 'point', b: 'feather', move: 'press', work: 1.2, out: ['dart'], n: 4, time: 8, skill: 'craft' },
  poultice: { kind: 'hand', name: 'Leaf poultice', a: 'herb', b: 'rock', keep: ['b'], move: 'strike', work: 4, out: ['poultice'], time: 7, skill: 'medic' },
  bitterpaste: { kind: 'hand', name: 'Bitter paste', a: 'bitter', b: 'rock', keep: ['b'], move: 'strike', work: 5, out: ['bitterpaste', 'paste'], time: 8, skill: 'craft' },
  coat: { kind: 'hand', name: 'Bitter edge', a: 'paste', b: 'blade', alt: ['dart', 'arrow', 'stake'], keep: ['b'], move: 'scrape', work: 3, coat: true, time: 4, skill: 'craft' },
  filter: { kind: 'hand', name: 'Water filter', a: 'cloth', b: 'charcoal', move: 'wrap', work: 2, out: ['filter', 'waterfilter'], time: 8, skill: 'craft' },
  net: { kind: 'hand', name: 'Weighted net', a: 'rope', b: 'cord', extra: { rock: 3 }, move: 'wrap', work: 4, out: ['net', 'weightednet'], time: 24, skill: 'craft', not: 'rope' },
  snare: { kind: 'hand', name: 'Wire snare', a: 'wire', b: 'stick', move: 'twist', work: 1.5, out: ['snare'], time: 7, skill: 'trap' },
  noose: { kind: 'hand', name: 'Cord snare', a: 'stick', b: 'cord', not: 'wire', move: 'wrap', work: 2, out: ['snare'], time: 9, skill: 'trap' },
  fishline: { kind: 'hand', name: 'Fishing line', a: 'cord', b: 'hook', not: 'rope', move: 'wrap', work: 1.6, out: ['fishline'], time: 8, skill: 'craft' },
  skin: { kind: 'hand', name: 'Skinned hare', a: 'hare', b: 'blade', keep: ['b'], move: 'scrape', work: 5, out: ['rawmeat'], n: 2, time: 8, skill: 'trap' },
  padding: { kind: 'body', name: 'Padding', a: 'hide', alt: ['cloth', 'tape'], work: 2, time: 8, skill: 'craft' },
  fire: { kind: 'place', name: 'Fire', a: 'tinder', alt: ['stick'], parts: { stick: 2 }, work: 1, time: 14, skill: 'fire' },
  snareset: { kind: 'place', name: 'Set snare', a: 'snare', alt: ['wire'], work: 1.4, time: 9, skill: 'trap', place: 'snare' },
  deadfall: { kind: 'place', name: 'Deadfall', a: 'bigrock', parts: { stick: 2, cord: 1 }, work: 2.4, time: 18, skill: 'trap' },
  spikes: { kind: 'place', name: 'Spring stakes', a: 'stake', parts: { stake: 1, stick: 1, cord: 1 }, work: 2.4, time: 20, skill: 'trap' },
  alarm: { kind: 'place', name: 'Can line', a: 'can', parts: { cord: 1 }, work: 1.4, time: 9, skill: 'trap' },
  shelter: { kind: 'place', name: 'Lean-to', a: 'tarp', alt: ['bough'], parts: { stick: 3 }, work: 3, time: 25, skill: 'craft' },
  decoy: { kind: 'place', name: 'Decoy camp', a: 'cloth', alt: ['tarp'], parts: { stick: 2 }, work: 2, time: 18, skill: 'trap' },
  raft: { kind: 'place', name: 'Raft', a: 'rope', parts: { stick: 4 }, at: 'water', work: 4, time: 35, skill: 'craft' },
  anchor: { kind: 'place', name: 'Rope anchor', a: 'rope', at: 'tree', move: 'wrap', work: 2, time: 8, skill: 'climb' },
  repair: { kind: 'place', name: 'Bridge repair', a: 'rope', at: 'bridge', move: 'wrap', work: 2.5, time: 14, skill: 'climb' },
};
const memo = new Map();
export function is(id, tag) { if (!id) return false; const k = tag + '|' + id; let v = memo.get(k); if (v === undefined) { const t = TAGS[tag]; v = !!t && (t[0].includes(id) || t[1].test(id)); if (tag === 'rawmeat' && /cook|jerky|dried|fish/.test(id) || tag === 'rawfish' && /cook|smoked|line|hook/.test(id) || tag === 'cloth' && /strip/.test(id) || tag === 'stick' && /splint/.test(id) || tag === 'herb' && /bitter/.test(id)) v = false; memo.set(k, v); } return v; }
/** First real item id for a list of names or a tag. */
export function find(defs, names) { if (typeof names === 'string') { const t = TAGS[names]; if (!t) return defs[names] ? names : null; for (const n of t[0]) if (defs[n]) return n; for (const n in defs) if (t[1].test(n)) return n; return null; } for (const n of names) if (defs[n]) return n; return null; }
export const idOf = it => it ? it.def?.id || (typeof it === 'string' ? it : it.id) : null;
/** Every hand recipe two held things could make, with which hand is the base. The motion decides between them; one per motion.
 *  With `all`, also those that share a motion.
 *  `have(tag, n, used)` says whether an extra part is within reach. Returns { list, miss }. */
export function match(l, r, have, all) { const list = []; let miss = null; for (const id in recipes) { const c = recipes[id]; if (c.kind !== 'hand' || !all && list.some(x => x.c.move === c.move)) continue; for (const flip of [0, 1]) { const a = flip ? r : l, b = flip ? l : r; if (!is(a, c.a) || !(is(b, c.b) || c.alt?.some(t => is(b, t)))) continue; if (c.not && (is(b, c.not) || is(a, c.not) && c.a !== c.not)) continue; let ok = true; for (const t in c.extra || {}) if (!have(t, c.extra[t], [a, b])) { ok = false; miss ||= t; } if (ok) { list.push({ id, c, base: flip ? 'right' : 'left', tool: flip ? 'left' : 'right' }); break; } } } return { list, miss }; }
