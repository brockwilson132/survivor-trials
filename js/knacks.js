// Rules that ask what somebody can do, never who they are. All of them read the skills a person has now, so whoever learns enough in training gets the same.
// Data and small sums only, safe to load anywhere.
import { waysOf } from './districts-ways.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, s = (a, k) => a?.skill?.[k] ?? .3;
/** Knows which plants feed you and which kill you: anybody who can follow a track, and everybody from a district that has had to eat what grows. */
export const knowsWild = a => s(a, 'track') >= .55 || isLean(a);
/** At home in water: finds fish, and loses less warmth in it. */
export const knowsWater = a => s(a, 'swim') >= .55;
/** Grew up with nets. Only Sallowmere ties them without being shown. */
export const knowsNets = a => a?.district === 4;
/** Grew up around hives, and knows how to stand among wasps. */
export const knowsHives = a => a?.district === 9;
/** Raised animals, or has watched enough of them, and does not lose their head near one. */
export const knowsAnimals = a => a?.district === 10 || s(a, 'track') >= .7;
/** Can send a sponsor's drum down another line from a cable box. */
export const knowsLines = a => s(a, 'craft') + s(a, 'lock') >= 1.2;
/** From one of the hungry districts: used to doing a day's work on very little. */
export const isLean = a => (waysOf(a?.district)?.stand ?? 1) <= .35;
/** 0 to 1: how well somebody holds together when hurt. */
export const toughness = a => cl((s(a, 'steady') - .4) / .4);
/** 0 to 1: how well somebody knows where a body can be hurt, from mending them or from keeping calm. */
export const knowsBodies = a => cl(((s(a, 'medic') + s(a, 'steady')) / 2 - .4) / .35);
