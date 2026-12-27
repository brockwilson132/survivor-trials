// Rulings: now and then the Organizers change the terms for everybody at once. Everyone hears it, everyone acts on it, and it ends when they say.
//   price  a named contestant is worth a drum to whoever ends them. It can be you.
//   truce  for a few minutes, whoever draws blood first loses every sponsor they have.
//   lines  drums cost half, and the place each one comes down is called out.
export const KINDS = {
  price: { short: 240, long: 520 }, truce: { short: 150, long: 420 }, lines: { short: 210, long: 480 },
};
export function createRulings(G, S) {
  const E = G.events; let now = null, used = new Set(), next = 0, count = 0, struck = new Map(), owed = [];
  const me = () => G.player?.actor, all = () => (G.match?.actors || []).filter(a => a.alive !== false), nm = a => a.isPlayer ? me()?.short || 'You' : a.name, long = () => !!G.days?.long, len = k => KINDS[k][long() ? 'long' : 'short'];
  const X = { get now() { return now; }, get count() { return count; }, get left() { return now ? Math.max(0, now.until - G.time) : 0; },
    /** What a drum costs while this lasts. */ fee: () => now?.kind === 'lines' ? .5 : 1,
    /** Does this person have a price on them? */ priced: a => now?.kind === 'price' && now.who === a,
    /** Are blows forbidden just now? Rivals ask before they start something. */ truce: () => now?.kind === 'truce',
    call(kind, who) {
      if (now || !KINDS[kind]) return null; if (kind === 'price') { who ||= mark(); if (!who) return null; } now = { kind, who: who || null, until: G.time + len(kind) }; used.add(kind); count++; struck.clear();
      G.audio?.play?.('bell', { gain: .9, rate: .7 }); const m = Math.round(len(kind) / 60);
      if (kind === 'price') { S.say(who.isPlayer ? `New terms. ${nm(who)} is worth a full drum to whoever ends it. That is you, ${nm(who)}. ${m} minutes.` : `New terms. ${nm(who)} is worth a full drum to whoever ends it. ${m} minutes.`, true); G.ui?.toast?.(who.isPlayer ? 'There is a price on you' : `A price on ${who.short || nm(who)}`, { icon: 'target', col: '#e2503a', seconds: 7 }); spread(who); }
      if (kind === 'truce') { S.say(`New terms. For ${m} minutes nobody draws blood. The first to do it loses every sponsor they have.`, true); G.ui?.toast?.('Truce. Blood costs you every sponsor', { icon: 'ally', col: '#93bd5c', seconds: 7 }); }
      if (kind === 'lines') { S.say(`New terms. Drums cost half for ${m} minutes, and we will tell everyone where each one lands.`, true); G.ui?.toast?.('Drums at half price, places called out', { icon: 'drum', col: '#5cc0d6', seconds: 7 }); }
      E.emit('ruling', { kind, who: now.who, seconds: len(kind) }); return now; },
    end(said) { if (!now) return; const k = now; now = null; next = G.time + (long() ? 900 : 420); if (!said) S.say(k.kind === 'price' ? `${nm(k.who)} lived through it. The price is off.` : k.kind === 'truce' ? 'The truce is over.' : 'Drums are back to full price.', true); E.emit('ruling-end', { kind: k.kind, who: k.who }); },
    reset() { now = null; used = new Set(); count = 0; struck.clear(); owed.length = 0; next = long() ? 1500 : 330 + G.rng() * 120; },
    update() {
      while (owed.length) S.forsake(owed.pop());
      if (G.state !== 'play' || G.match?.locked) return; if (now) { if (now.who && now.who.alive === false) now = null; else if (G.time > now.until || G.match?.closing) X.end(); return; }
      const c = G.match?.clock || 0, n = all().length; if (c < next || n < 5 || G.match?.closing || count >= (long() ? G.days.count : 2)) return; if (G.match?.nextSurge?.in < 110 || G.match?.rising > 0 || G.days?.night && long() || G.show?.producers?.offers?.now || S.toll?.reading) return;
      let K = Object.keys(KINDS).filter(k => !used.has(k)); if (!K.length) { used.clear(); K = Object.keys(KINDS); } const p = G.match?.pressure || 0; // too many alive: no truce. Too few: no price.
      if (p > .4) K = K.filter(k => k !== 'truce'); if (p < -.4) K = K.filter(k => k !== 'price'); if (K.length) X.call(K[G.rng() * K.length | 0]); else next = c + 60; } };
  /** The one people can see is winning: best odds, most kills. You count like anybody else. */
  function mark() { return all().map(a => [a, 6 / Math.max(1.5, a.odds || 20) + (a.kills || 0) * .5 + (a.place ? (24 - a.place) * .033 : 0) + G.rng() * 1.2]).sort((x, y) => y[1] - x[1])[0]?.[0] || null; }
  /** The screens show where they were last seen, once. After that it is up to whoever wants the drum. */
  function spread(who) { for (const r of G.rivals?.list || []) { if (!r.alive || r === who || r.allies?.has(who) || !r.mind) continue; const k = r.mind.know[who.ix]; if (k) { k.t = G.rivals.now; k.pos.copy(who.pos); } r.mind.grudge[who.ix] = Math.min(1, (r.mind.grudge[who.ix] || 0) + .2 * r.temper.risk); } }
  E.on('death', ({ actor, by }) => { if (now?.kind !== 'price' || now.who !== actor || G.state !== 'play') return; now = null; next = G.time + (long() ? 900 : 420); if (by && by !== actor && by.vitals && by.alive !== false) { S.say(`The price on ${nm(actor)} is paid.`, true); S.send(by, null, { tier: 2 }); } else S.say(`Nobody is owed for ${nm(actor)}.`, true); actor.counted = true; E.emit('ruling-end', { kind: 'price', who: actor, by }); });
  E.on('hit', ({ target, by }) => { if (now?.kind !== 'truce' || G.state !== 'play' || !by?.vitals || !target?.vitals || by === target || struck.has(by) || struck.has(target)) return; // answering somebody who struck first is allowed
    struck.set(by, 1); S.forsake(by); owed.push(by); /* the blow itself still earns a little after this, so it is taken again on the next step */ S.say(`${nm(by)} drew blood in the truce. Every sponsor is gone.`, true); if (by.isPlayer) G.ui?.toast?.('You broke the truce. Your sponsors are gone', { icon: 'no', col: '#e2503a', seconds: 7 }); E.emit('truce-broken', { by, target }); });
  /** show.js passes on every drum that is sent. */
  X.sent = d => { if (now?.kind !== 'lines' || !d || d.gift) return; const p = d.goal || d.end || d.pos, W = p && (Math.abs(p.x) < 30 && Math.abs(p.z) < 30 ? (G.world?.start?.ring ? 'the middle' : 'the middle of the forest') : `the ${p.z < -30 ? 'north' : p.z > 30 ? 'south' : ''}${p.x < -30 ? 'west' : p.x > 30 ? 'east' : ''}`); S.say(`A drum for ${nm(d.actor)}${W ? ', ' + W : ''}.`, true); };
  G.save?.register?.('rulings', { version: 1, save: io => ({ now: now && { kind: now.kind, who: io.ref(now.who), until: now.until }, used: [...used], next, count, struck: io.refs([...struck.keys()]) }),
    load(d, io) { now = d.now ? { kind: d.now.kind, who: io.actor(d.now.who), until: d.now.until } : null; used = new Set(d.used || []); next = d.next || 0; count = d.count || 0; struck = new Map(io.actors(d.struck || []).map(a => [a, 1])); } });
  return X;
}
