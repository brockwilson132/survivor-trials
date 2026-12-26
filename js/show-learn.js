// What the six stations give you. Good work fills a step, a full step makes you better at once, and says by how much. Three steps a station,
// and time for about half of them all, so what you leave out is a choice. The first time each one helps in the arena, you are told.
// The numbers shown are worked out from the same rules the arena uses, never made up. The steps live in G.build's log, so they are saved with a match.
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, STEPS = 3, MORE = [1, 1.3, 1.6];
/** what: on the sign beforehand. need: how much good work the first step takes. up: what a step adds to the station's skills. gain(now, before, steps): the effect in percent. */
export const LEARN = {
  bow: { what: 'Steadier aim', need: 2.6, up: .12, gain: (n, b) => 1 - (1.35 - n.ranged) / (1.35 - b.ranged), say: p => `Your aim sways ${p}% less` },
  blade: { what: 'Harder blows', need: 14, up: .1, gain: (n, b, s) => (.86 + .26 * n.melee) * blow(s) / (.86 + .26 * b.melee) - 1, say: p => `Your blows land ${p}% harder` },
  climb: { what: 'Climb without tiring', need: .8, up: .12, gain: (n, b) => 1 - (1.25 - n.climb) / (1.25 - b.climb), say: p => `Holding on tires you ${p}% less` },
  snare: { what: 'Snares that catch', need: 1.3, up: .15, gain: (n, b) => (.5 + .7 * n.snare) / (.5 + .7 * b.snare) - 1, say: p => `Your snares catch ${p}% more often` },
  fire: { what: 'Quicker fires', need: .8, up: .15, gain: (n, b) => (.75 + .7 * n.fire) / (.75 + .7 * b.fire) - 1, say: p => `You light a fire ${p}% faster` },
  aid: { what: 'Quicker bandages', need: 1, up: .15, gain: (n, b) => (.75 + .7 * n.medic) / (.75 + .7 * b.medic) - 1, say: p => `You treat wounds ${p}% faster` },
};
/** How much harder the player's weapons land after this many steps at the blades. Used in combat-blade.js. */
export const blow = s => 1 + .06 * s;
export function createLearn(G, stations, trains) {
  const part = {}, base = {}, me = () => G.player?.actor, told = new Set(), name = id => stations.find(s => s.id === id);
  const L = { STEPS, steps: id => G.build?.steps(id) || 0, /** 0 to 1 of the step under way. */ part: id => L.steps(id) >= STEPS ? 0 : cl((part[id] || 0) / need(id)),
    what: id => LEARN[id].what,
    /** What this station has done for you so far, in words, or ''. */
    effect(id) { const s = L.steps(id), a = me()?.skill; if (!s || !a) return ''; const p = Math.round(100 * LEARN[id].gain(a, G.build.before(id) || base[id] || a, s)); return p > 0 ? LEARN[id].say(p) : LEARN[id].what; },
    /** Good work, 0 to 1. Returns true when it completes a step. */
    work(id, q) {
      if (!me()?.skill || !LEARN[id] || L.steps(id) >= STEPS) return false; part[id] = (part[id] || 0) + cl(q); if (part[id] < need(id)) return false; part[id] = 0; step(id);
      G.audio?.play('bell', { gain: .5 }); for (const k of ['left', 'right']) G.input.hands[k].pulse(.6, 120); G.ui?.toast(L.effect(id), { icon: name(id).icon, seconds: 4.5 }); return true; },
    /** Steps at each station, to do the same again another time. */ get drill() { return Object.fromEntries(stations.filter(s => L.steps(s.id)).map(s => [s.id, L.steps(s.id)])); },
    /** A quick start trains the way you did last time. Returns false if there is nothing to repeat. */
    again(d) { let n = 0; for (const s of stations) for (let i = Math.min(STEPS, +d?.[s.id] || 0) - L.steps(s.id); i > 0; i--) { step(s.id); n++; } if (n) G.ui?.toast('Trained as last time: ' + L.list().slice(0, 3).join(', '), { icon: 'fist', seconds: 5 }); return n > 0; },
    /** One line of everything learned, for the last moment before the doors. */
    list: () => stations.filter(s => L.steps(s.id)).map(s => LEARN[s.id].what.toLowerCase()),
    reset() { for (const k in part) delete part[k]; for (const k in base) delete base[k]; told.clear(); } };
  function step(id) { const a = me();
      if (!L.steps(id)) base[id] = { ...a.skill }; for (const k of name(id).skills) { const v = a.skill[k] ?? .3; a.skill[k] = Math.min(1, v + LEARN[id].up * Math.min(1, (1 - v) / .4)); } // somebody already very good has less to learn
      G.build.train(trains[id], 1, .05, 'station'); G.build.learned(id, base[id]); }
  const need = id => LEARN[id].need * MORE[Math.min(STEPS - 1, L.steps(id))];
  const felt = id => { if (G.state !== 'play' || told.has(id) || !L.steps(id)) return; told.add(id); G.ui?.toast('Training: ' + L.effect(id), { icon: name(id).icon, seconds: 4 }); }, mine = a => a && a === me(), E = G.events;
  E.on('shoot', e => mine(e.by) && felt('bow')); E.on('hit', e => mine(e.by) && !mine(e.target) && ['left', 'right'].some(k => me().held?.[k]?.def && !/bow|sling|gun/.test(me().held[k].def.id)) && felt('blade'));
  E.on('placed', e => mine(e.by) && e.kind === 'snare' && felt('snare')); E.on('craft', e => mine(e.actor) && (e.id === 'fire' ? felt('fire') : e.id === 'snare' && felt('snare'))); E.on('treat', e => mine(e.by) && felt('aid'));
  L.update = () => { if (G.state === 'play' && G.player?.mode === 'climb') felt('climb'); };
  return L;
}
