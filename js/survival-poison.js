// The arena where everything beautiful is poison (arena.js, poison: true): what the land grows, what lives on it and the water that runs through it. Safe are things that were brought in, and rain.
//   on                 is this such an arena?            land(id)   does this come from the land?
//   knows(a)           has this person found out, or did they know all along?      learn(a)   now they have
//   sip(r)             a rival drinks: rain if it falls, else the stream. Those who know take tiny sips, which makes them ill but not worse.   nibble(r)  the same with food
// A mouthful numbs the tongue and passes in a few minutes; three or four soon after each other kill (survival-vitals.js, toxin). Boiling and filters do not help.
// It also lets anybody drink rain, in every arena: head back with an open mouth, or a bottle held upright.
import { knowsWild } from './knacks.js';
export const DOSE = { food: .28, gulp: 1.7 }; // a whole portion; a litre-ish of water, times the amount drunk
export function createPoison(G, S) {
  const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, wise = new WeakSet(), met = new WeakMap(), me = () => G.player?.actor, dir = new G.THREE.Vector3(), eye = new G.THREE.Vector3(); let tick = 0, look = 0, told = 0;
  const P = { get on() { return !!G.arena?.def.poison; }, land: id => !!G.items?.defs?.[id]?.wild || /^(raw|cooked|hare)/.test(id), knows: a => wise.has(a) || !a.isPlayer && knowsWild(a), learn(a) { if (a) wise.add(a); }, get told() { return P.on && !!me() && (wise.has(me()) || knowsWild(me())); },
    /** One person swallowed something of the land. */
    took(a, dose, what) { const v = a.vitals; v.toxin = Math.min(1, (v.toxin || 0) + dose); if (a.isPlayer) { if (G.time - told > 6) { told = G.time; const bad = v.toxin >= .6; G.ui?.toast?.(bad ? 'You cannot feel your face. That was too much' : what === 'water' ? 'Sweet water. Your tongue goes numb' : 'Sweet. Your tongue goes numb', { icon: 'skull', col: '#c77be0', seconds: 5 }); for (const s of ['left', 'right']) G.input.hands[s].pulse(bad ? .8 : .35, 260); } P.learn(a); } else if (!met.has(a)) met.set(a, G.time); },
    sip(r) { const v = r.vitals; if (rain() > .35) { S.drink(r, .6, 'clean'); return true; } if (P.knows(r)) { v.water = Math.min(1, v.water + .24); v.toxin = Math.max(v.toxin, Math.min(.42, v.toxin + .16)); G.events.emit('drink', { actor: r, quality: 'poison' }); return true; } S.drink(r, .6, 'poison'); return true; },
    nibble(r) { const v = r.vitals; v.food = Math.min(1, v.food + .13); v.toxin = Math.max(v.toxin, Math.min(.42, v.toxin + .12)); return true; },
    /** What a bottle of the stream looks like to somebody who holds it. */ words: () => P.told ? ['Poison. Boiling does not help', true] : ['Clear water. It smells faintly sweet', false],
    reset() { tick = look = 0; told = -99; for (const a of S.actors()) { wise.delete(a); met.delete(a); } },
    update(dt) { if (G.state !== 'play') return; drinkRain(dt); if (!P.on || (tick += dt) < 1) return; tick = 0;
      for (const a of S.actors()) { const t = met.get(a); if (t === undefined || a.alive === false || wise.has(a) || G.time - t < 20) continue; wise.add(a); G.rivals?.say?.(a, 'poisoned'); /* and whoever stands near hears it, or sees it */ for (const o of S.actors()) if (o !== a && !o.isPlayer && o.alive !== false && o.pos && o.pos.distanceTo(a.pos) < (a.allies?.has?.(o) ? 40 : 14)) wise.add(o); } } };
  const rain = () => G.weather?.rain || 0;
  // Head back and mouth open, or a bottle that stands upright in the hand
  function drinkRain(dt) { const a = me(), k = rain(); if (k < .25 || !a?.pos || a.alive === false || a.sleeping || (G.water?.depth?.(a.pos.x, a.pos.y + 1.4, a.pos.z) || 0) > 0 || S.shelterAt?.(a.pos) > .4) return; G.camera.getWorldDirection(dir); if (dir.y > .62) { if ((look += dt) > 1.2) { look = .4; S.drink(a, .018 * (.4 + k), 'clean'); G.input.hands.left.pulse(.12, 25); } } else look = Math.max(0, look - dt);
    for (const s of ['left', 'right']) { const it = a.held?.[s]; if (!it || typeof it !== 'object' || !/bottle|canteen/.test(it.id || it.def?.id || '')) continue; const w = S.vessel(it); if (w.amount >= 1) continue; dir.set(0, 0, -1).applyQuaternion(G.input.hands[s].quat); if (dir.y < .55 && G.input.xr) continue; if (!(w.amount > 0)) w.quality = 'clean'; w.amount = Math.min(1, w.amount + dt * .035 * k); } void eye; }
  const food = S.food, drink = S.drink;
  S.food = id => { const f = food(id); if (f && P.on && P.land(id)) { f.toxin = Math.max(f.toxin || 0, DOSE.food); f.risk = 0; f.sweet = true; } return f; };
  S.drink = (a, amount, quality = 'dirty') => { const bad = P.on && !['clean', 'filtered'].includes(quality); drink(a, amount, bad ? 'clean' : quality); if (bad) P.took(a, a.isPlayer ? amount * DOSE.gulp : .26 + G.rng() * .42, 'water'); };
  G.events.on('eat', ({ actor, item }) => { if (P.on && actor && P.land(item) && !actor.isPlayer) P.took(actor, 0, 'food'); });
  G.events.on('death', ({ actor, cause }) => { if (P.on && cause === 'poison' && actor?.pos) for (const o of S.actors()) if (o.alive !== false && o.pos && !o.isPlayer && (o.pos.distanceTo(actor.pos) < 25 || actor.allies?.has?.(o))) wise.add(o); });
  G.save?.register('poison', { version: 1, save: io => P.on ? { wise: S.actors().filter(a => wise.has(a)).map(a => io.ref(a)) } : undefined, load(d, io) { for (const r of d.wise || []) { const a = io.actor(r); if (a) wise.add(a); } } });
  return P;
}
