// The count of the dead. The dam sounds one low note for each death and never says whose it was. At nightfall and at dawn the roll is read:
// everyone lost since the last one, by name, on the speakers and on the screens. If you saw it, or did it, you know already.
import * as THREE from 'three';
export const SEEN = 40, HOLD = 22, LONGEST = 150, BETWEEN = 3.2; // metres; quiet seconds that end the opening fight; the latest the first notes can wait; seconds between notes
export function createToll(G, S) {
  const E = G.events, at = new THREE.Vector3(0, 20, -118); let owed = 0, unread = [], opening = true, quiet = 0, next = 0, roll = null, rolls = 0;
  const me = () => G.player?.actor, actors = () => G.match?.actors || [], left = () => actors().reduce((n, a) => n + (a.alive !== false ? 1 : 0), 0);
  const T = { get owed() { return owed; }, get unread() { return unread.length; }, get opening() { return opening; }, get reading() { return !!roll; }, get rolls() { return rolls; },
    /** Do the screens still show this person as living? Ask this, not alive, for anything the player can see or hear. */
    known: a => a?.alive !== false || !a.counted,
    witness(a, by) { const p = me(); if (!p || a === p || by === p || !p.pos || !a.pos) return true; if (p.allies?.has?.(a) || a._mine) return true; /* your Organizer tells you about those */ const d = p.pos.distanceTo(a.pos); if (d > SEEN) return false; if (d < 8) return true; try { return !G.world?.sight || !!G.world.sight(p.eye || p.pos, a.eye || a.pos); } catch { return false; } },
    /** Read the roll now. Returns how many names are on it. */
    read() { if (roll || G.state !== 'play') return 0; const L = unread.filter(a => a && a.alive === false); unread = []; rolls++; roll = { L, i: -1, t: 0 }; G.audio?.play?.('bell', { gain: .8, rate: .5 }); return L.length; },
    reset() { owed = 0; unread = []; opening = true; quiet = next = rolls = 0; roll = null; for (const a of actors()) a.counted = false; },
    update(dt) {
      if (G.state !== 'play' || G.match?.locked) return; quiet += dt; const c = G.match?.clock || 0;
      if (opening && owed && (quiet > HOLD || c > LONGEST)) { opening = false; next = 0; } else if (opening && c > LONGEST) opening = false;
      if (!opening && owed && !roll && (next -= dt) <= 0) { owed--; next = BETWEEN; note(); }
      if (roll && !owed && (roll.t -= dt) <= 0) line();
    } };
  function note() { G.audio?.play?.('horn', { pos: at, gain: 2.4, rate: .34 }); for (const h of ['left', 'right']) G.input?.hands?.[h]?.pulse?.(.35, 260); E.emit('toll', { owed, left: left() }); if (!owed) G.ui?.toast?.(`${left()} left`, { icon: 'person', col: '#c9c2ae', seconds: 4 }); }
  function line() {
    const r = roll; r.i++; r.t = 3.4;
    if (r.i === 0) { S.say(r.L.length ? 'The roll. These people will not be coming back.' : 'The roll. Nobody today.', true); if (!r.L.length) roll = null; return; }
    const a = r.L[r.i - 1]; if (a) { a.counted = true; S.say(`${a.name}. ${S.draw?.from(a) || ''}.`, true); E.emit('roll', { actor: a, n: r.i, of: r.L.length }); return; }
    roll = null; S.say(`${left()} of you are still out there.`, true); }
  E.on('death', ({ actor: a, by }) => { if (G.state !== 'play' || G.match?.locked || !a || a.isCreature || a.isPlayer || !actors().includes(a) || unread.includes(a) || a.counted) return; owed++; quiet = 0; if (!opening && owed === 1) next = 2.5; a.counted = T.witness(a, by); unread.push(a); });
  E.on('match-start', () => { opening = true; quiet = 0; }); E.on('nightfall', () => T.read()); E.on('dawn', () => T.read());
  const heap = () => G.arena?.words.heap || 'the spillway';
  E.on('pack', e => { if (G.state !== 'play') return; if (e.state === 'out' && !roll) S.say(`${['', '', 'Two', 'Three', 'Four'][e.n] || 'Some'} of them left ${heap()} together. They have the best of it, and they are not hiding.`); else if (e.state === 'broken') S.say({ betrayal: `The group from ${heap()} is finished. They did it to each other.`, hunger: `The group from ${heap()} ran out of food, and then out of patience. They are finished.`, apart: `The group from ${heap()} has split. Each of them is alone now.` }[e.why] || 'There is nobody left to call a group. You can breathe, for a minute.'); else if (e.state === 'joined' && !roll) S.say(`The group from ${heap()} has taken somebody in.`); });
  E.on('store', ({ state, pos }) => { if (G.state !== 'play' || roll) return; const where = Math.abs(pos.x) > 34 ? pos.x > 0 ? 'on the east side' : 'on the west side' : pos.z < 0 ? G.arena?.words.north ? 'on the north side' : 'on the dam side' : G.arena?.words.south ? 'on the south side' : 'a long way from the dam'; if (state === 'took') S.say('They are carrying the big box away between them. That was most of the food.'); else if (state === 'told') S.say(`The group from ${heap()} keeps its food under a roof ${where}. They have wired the ways in, so they must think somebody would dare.`); else if (state === 'robbed') S.say(`Somebody has been into the food at the ruin. The group from ${heap()} would like to know who.`); else if (state === 'burnt') S.say(`That smoke is everything the group from ${heap()} had to eat.`); });
  G.save?.register?.('toll', { version: 1, save: io => ({ owed, opening, quiet, rolls, unread: [...(roll ? roll.L.slice(Math.max(0, roll.i)) : []), ...unread].map(io.ref), counted: actors().filter(a => a.counted).map(io.ref) }),
    load(d, io) { owed = d.owed || 0; opening = !!d.opening; quiet = d.quiet || 0; rolls = d.rolls || 0; roll = null; unread = (d.unread || []).map(io.actor).filter(Boolean); for (const id of d.counted || []) { const a = io.actor(id); if (a) a.counted = true; } } });
  return T;
}
