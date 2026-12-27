// What each weapon is good for. The same numbers serve the player and everybody else, so nobody fights by rules of their own.
import { USE } from './combat-shape.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
// plan: how somebody else uses it.
//   hold    keep them on the end of it, give ground when they come past the point
//   dart    stay just out of their reach, go in when they have missed or are knocked aside, and get out again
//   fence   cut and thrust from the edge of its reach, answer a miss
//   press   walk them down, one blow after another
//   commit  wait, then one blow with everything behind it
// lines: how often high, mid, low, thrust. again: how readily a second blow follows the first. feint: how readily they pretend. pair: may be carried in the other hand.
const W = (plan, high, mid, low, thrust, o = {}) => ({ plan, lines: { high, mid, low, thrust }, again: 1, feint: 1, pair: false, ...o });
export const WAYS = {
  spear: W('hold', .02, .06, .10, .82, { again: 1.2 }), trident: W('hold', .04, .05, .06, .85, { again: .8, feint: .7 }), stake: W('hold', .10, .15, .10, .65, { pair: true }),
  combatknife: W('dart', .15, .25, .05, .55, { again: 1.7, feint: 1.5, pair: true }), shard: W('dart', .15, .35, .05, .45, { again: 1.6, pair: true }), throwknife: W('dart', .20, .25, .05, .50, { again: 1.5, pair: true }), sickle: W('dart', .25, .25, .45, .05, { again: 1.2, feint: 1.2, pair: true }),
  sword: W('fence', .22, .30, .20, .28, { feint: 1.3 }), machete: W('press', .35, .45, .15, .05, { again: 1.3, feint: .7, pair: true }),
  hatchet: W('press', .50, .30, .20, 0, { feint: .8, pair: true }), throwaxe: W('press', .55, .30, .15, 0, { feint: .8, pair: true }), fellingaxe: W('commit', .50, .38, .12, 0, { again: .25, feint: .1 }),
  mace: W('commit', .45, .40, .15, 0, { again: .5, feint: .3 }), club: W('press', .45, .40, .15, 0, { again: .8, feint: .4 }), rock: W('dart', .75, .25, 0, 0, { again: 1.1, feint: .3 }), torch: W('press', .35, .55, .10, 0, { feint: .8 }), stick: W('press', .40, .40, .20, 0, { feint: .8, pair: true }),
  paddle: W('hold', .20, .45, .30, .05, { again: .7, feint: .4 }),
};
/** How deep a point can go before bone or the body behind it stops it, in metres. */
const DEEP = { chest: .19, belly: .22, neck: .11, head: .07 };
export const depth = (part, sh) => Math.min(DEEP[part] ?? (part[0] === 'l' ? .13 : .07), Math.max(.05, sh.tip - sh.from + .03));
/** What an edge does when it is drawn along whatever it lies against. Long blades slice, a hook tears, an axe has nothing to draw. */
const DRAW = { sword: 1, machete: .8, combatknife: 1.1, shard: 1, throwknife: .6, sickle: 1.8 };
export const draws = id => DRAW[id] || 0;
const FIST = W('press', .45, .35, .20, 0, { again: 1.4 }), PLAIN = W('press', .35, .40, .20, .05);
export const wayOf = id => !id || id === 'fist' ? FIST : WAYS[id] || PLAIN;
/** Where the part that wounds begins, 0 at the grip to 1 at the tip, and the part of it a cut is aimed with. */
export const workFrom = id => USE[id]?.from ?? .3;
export const bite = id => { const f = workFrom(id); return f > .6 ? (f + 1) / 2 : .8; };
/** Metres from the shoulder inside which it cannot wound: the hand has to stay in front of the body. */
export const inside = def => .2 + (def?.reach ?? .1) * Math.max(0, workFrom(def?.id) - .04);
/** What the shaft or the handle does, as blunt harm of a full blow. It shoves more than it hurts. */
export const haft = mass => cl(.05 + .05 * mass, .05, .17);
/** How hard somebody has to be hit to lose a stroke that is already on its way: weight carries on. mass of the weapon in kg. */
export const heft = (mass, steady = .5) => (.05 + .10 * mass) * (.75 + .5 * steady);
/** What a wound is worth against that. arm: it struck the arm that swings. */
export const jolts = (part, kind, sev, arm) => sev * (arm ? part[0] === 'h' ? 3 : 2.2 : part === 'head' || part === 'neck' ? 1.6 : 1) * (kind === 'blunt' ? 1.3 : 1);
