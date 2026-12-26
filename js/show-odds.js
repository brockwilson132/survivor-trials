import { waysOf } from './districts-ways.js';
// How the betting works: what the public knows about somebody, turned into odds that add up. No scene access. What the public knows is kept in show-market.js.
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, S = (s, k) => s?.[k] ?? .3;
/** What people have been shown of a skill. Someone hiding a talent looks ordinary until it comes out. */
export const shown = (a, k, revealed = a.revealed) => { const t = S(a.skill, k), h = (a.hiding || 0) * (1 - (revealed || 0)); return t > .4 ? t - (t - .4) * h * .8 : t; };
export const best = a => { let b = 0; const see = it => { const d = it?.def || it; if (d?.dmg) b = Math.max(b, cl(d.value ?? ((d.dmg.cut || 0) + (d.dmg.pierce || 0) + (d.dmg.blunt || 0)) / 2)); }; see(a.held?.left); see(a.held?.right); return b; };
/** What a picture of somebody tells: the state they are in, and nothing that a camera could not show. */
export const look = a => { const h = a.health || {}, p = h.parts || {}, v = a.vitals || {}, needs = { water: v.water ?? 1, food: v.food ?? 1, warmth: v.warmth ?? 1 }, low = Object.keys(needs).reduce((b, k) => needs[k] < needs[b] ? k : b, 'water');
  return { blood: cl(((h.blood ?? 5) - 2) / 2.6), legs: Math.min(p.legL ?? 1, p.legR ?? 1), arms: Math.min(p.armL ?? 1, p.armR ?? 1), need: needs[low], low, sleep: v.sleep ?? 1, arm: best(a), wep: (a.held?.right?.def || a.held?.left?.def)?.name || '', y: a.pos?.y ?? 0, pals: a.allies?.size || 0 }; };
const NEUTRAL = .275; // what a score is taken for until it has been read out
/**
 * Everything the price is made of, each part on its own, so that the reason given for a change is the part that changed. p is a public record (show-market.js).
 * ctx: live, next (height of the next rise), in (seconds until it). Every part is higher when it is better for them.
 */
export function terms(a, p, ctx = {}, T = {}) {
  const s = k => shown(a, k, p.rev), I = p.seen; T.skill = (s('melee') + s('block') * .35 + s('ranged') * .55 + s('throw') * .3 + s('stealth') * .4 + s('track') * .3 + s('snare') * .25 + s('climb') * .4 + s('swim') * .25 + s('craft') * .2 + s('fire') * .15 + s('medic') * .3 + s('read') * .2 + s('stamina') * .4 + s('steady') * .2) / 5.25 * 2.2;
  T.home = ((waysOf(a.district)?.stand ?? .45) - .45) * (ctx.live ? .12 : .3); /* where you are from, until you show them better */ T.form = p.form; T.face = p.face; T.score = p.score > 0 ? p.score : NEUTRAL; T.crowd = (p.fav - 50) * .004; T.stage = p.stage; T.bets = p.bets;
  if (!ctx.live || !I) { T.kills = T.fight = T.wound = T.need = T.sleep = T.arm = T.high = T.pals = T.gift = 0; return T; }
  T.kills = .42 * Math.log2(1 + p.kills); T.fight = p.fight; T.gift = p.gift; T.wound = -((1 - I.blood) * 1.1 + (1 - I.legs) * .4 + (1 - I.arms) * .35); T.need = -cl(.35 - I.need) * 1.1; T.sleep = -cl(.3 - I.sleep) * .6; T.arm = Math.min(.35, I.arm * .4); T.pals = Math.min(.18, I.pals * .07);
  const short = ctx.next === undefined ? 0 : ctx.next - I.y; T.high = ctx.next === undefined ? 0 : short > 0 ? -cl(short / 10) * .35 * cl(1 - (ctx.in ?? 600) / 300) : .06; return T;
}
export const sum = T => { let n = 0; for (const k in T) n += T[k]; return n; };
export const K = 2.7, CUT = 1.09;
/** Shares become prices. L holds { w, odds }: w is the weight of each living name, 0 for a closed one. k 0..1 is how much of the gap closes now. */
export function price(L, k = 1) { let all = 0; for (const p of L) all += p.w; for (const p of L) { if (!(p.w > 0)) continue; p.fair = Math.max(1.02, Math.min(400, all / p.w / CUT)); p.odds = p.odds > 0 && k < 1 ? Math.exp(Math.log(p.odds) + (Math.log(p.fair) - Math.log(p.odds)) * k) : p.fair; } }
