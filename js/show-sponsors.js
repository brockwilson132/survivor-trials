// Four invented sponsors. Each pays for something different, remembers who gave it to them, and charges more every time.
export const SPONSORS = [
  { id: 'tarnfell', name: 'Tarnfell', kind: 'outdoor', trade: 'Outdoor gear', icon: 'peak', color: 0x86ab54, likes: { climb: 1.2, shelter: 1.4, craft: .8, survive: .5, fire: .8, snare: .7, bow: .3 }, gifts: ['rope', 'jacket', 'filter', 'shell', 'blanket', 'tarp', 'poncho', 'sweater', 'waterfilter', 'firestarter', 'flint', 'hatchet'], types: ['wear', 'tool', 'material'] },
  { id: 'punterra', name: 'Punterra', kind: 'betting', trade: 'Betting', icon: 'chip', color: 0xe5a134, likes: { fight: 1.1, upset: 1.8, kill: 1, risk: 1, blade: 1.2, bow: .9 }, gifts: ['spear', 'machete', 'recurve', 'compound', 'throwknife', 'sword', 'combatknife', 'hatchet', 'trident', 'mace', 'arrow', 'helmet', 'vest', 'bracers', 'crossbow'], types: ['melee', 'bow', 'throw'] },
  { id: 'halvexa', name: 'Halvexa', kind: 'drug', trade: 'Medicine', icon: 'pill', color: 0x5cb8cf, likes: { treat: 1.5, mercy: 1.6, survive: .7, aid: 1.6 }, gifts: ['bandage', 'antibiotic', 'antibiotics', 'painkiller', 'painkillers', 'tourniquet', 'suture', 'antivenom', 'splint', 'antiseptic'], types: ['med'] },
  { id: 'glasshour', name: 'Glasshour', kind: 'streaming', trade: 'Streaming', icon: 'screen', color: 0xb08bd6, likes: { ally: 1.2, betray: 1.8, drama: 1.2, upset: .6, kill: .5, talk: 1, climb: .4, blade: .4, fire: .3 }, gifts: ['ration', 'rations', 'stew', 'bread', 'jerky', 'can', 'water', 'canteen', 'bottle', 'map'], types: ['food'], intel: true },
];
const NEED = [ // what is most wrong with someone, worst first
  [a => bleeding(a) > .002 || (a.health?.blood ?? 5) < 3.8, ['tourniquet', 'bandage', 'suture'], 'med'], [a => a.health?.wounds?.some(w => w.kind === 'venom' && !w.healed), ['antivenom'], 'med'], [a => a.health?.wounds?.some(w => w.infection > .25), ['antibiotic', 'antibiotics', 'antiseptic'], 'med'], [a => (a.vitals?.warmth ?? 1) < .35, ['jacket', 'blanket', 'shell', 'sweater', 'poncho'], 'wear'], [a => (a.vitals?.water ?? 1) < .3, ['filter', 'waterfilter', 'canteen', 'bottle', 'water'], null], [a => (a.vitals?.food ?? 1) < .3, ['ration', 'rations', 'stew', 'jerky', 'can', 'bread'], 'food'],
];
export const bleeding = a => { let n = 0; for (const w of a.health?.wounds || []) if (!w.closed) n += +(w.bleeding ?? w.bleed ?? 0) || 0; return n; };
/** Picks real item ids from a sponsor's range: what they need most first, then something the sponsor likes to show off. */
export function choose(G, a, sp, tier) {
  const defs = G.items?.defs || {}, have = id => !!defs[id], out = [], owned = id => (a.inv?.[id] || 0) > 0 || a.held?.left?.id === id || a.held?.right?.id === id; const add = id => { if (id && !out.includes(id)) out.push(id); }, kin = id => sp.gifts.includes(id) || sp.types.includes(defs[id]?.type);
  for (const [test, ids] of NEED) if (out.length < tier && test(a)) add(ids.find(i => have(i) && kin(i)));
  const pool = [...new Set([...sp.gifts.filter(have), ...Object.keys(defs).filter(i => sp.types.includes(defs[i].type) && (defs[i].value ?? .5) >= .4)])].filter(i => !owned(i)); while (out.length < tier && pool.length) add(pool.splice(Math.min(pool.length - 1, G.rng() * G.rng() * pool.length | 0), 1)[0]);
  if (!out.length) add(sp.gifts[G.rng() * 4 | 0]); const bow = out.find(i => defs[i]?.type === 'bow'); if (bow && have('arrow')) out.push('arrow', 'arrow', 'arrow', 'arrow'); return out;
}
export const cost = (a, sp, surge) => 24 * Math.pow(1.5, a.gifts || 0) * (1 + .28 * surge) * Math.max(.75, Math.min(1.6, Math.pow((a.odds || 15) / 14, .35)));
