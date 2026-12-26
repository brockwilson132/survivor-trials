import { waysOf } from './districts-ways.js';
// How the betting works: what the public thinks of each contestant, turned into odds that add up. No scene access.
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, S = (s, k) => s?.[k] ?? .3;
/** What people have been shown of a skill. Someone hiding a talent looks ordinary until it comes out. */
export const shown = (a, k) => { const t = S(a.skill, k), h = (a.hiding || 0) * (1 - (a.revealed || 0)); return t > .4 ? t - (t - .4) * h * .8 : t; };
export function rating(a, ctx = {}) {
  const s = k => shown(a, k); let r = s('melee') * 1 + s('block') * .35 + s('ranged') * .55 + s('throw') * .3 + s('stealth') * .4 + s('track') * .3 + s('snare') * .25 + s('climb') * .4 + s('swim') * .25 + s('craft') * .2 + s('fire') * .15 + s('medic') * .3 + s('read') * .2 + s('stamina') * .4 + s('steady') * .2; r = r / 5.25 * 2.2;
  r += (a.showcase || 0) / 100 * .55; r += ((waysOf(a.district)?.stand ?? .45) - .45) * (ctx.live ? .12 : .3); /* where you are from, until you show them better */ if (!ctx.live) return r;
  const h = a.health || {}, p = h.parts || {}, v = a.vitals || {}; r += .42 * Math.log2(1 + (a.kills || 0)); r += Math.min(.3, (a.drama || 0) * .03);
  const blood = cl(((h.blood ?? 5) - 2) / 2.6), legs = Math.min(p.legL ?? 1, p.legR ?? 1), arms = Math.min(p.armL ?? 1, p.armR ?? 1), need = Math.min(v.water ?? 1, v.food ?? 1, v.warmth ?? 1); r -= (1 - blood) * 1.1 + (1 - legs) * .4 + (1 - arms) * .35 + cl(.35 - need) * 1.1;
  r += Math.min(.35, best(a) * .4); if (ctx.next !== undefined && a.pos) { const short = ctx.next - a.pos.y; r += short > 0 ? -cl(short / 10) * .35 * cl(1 - (ctx.in ?? 600) / 300) : .06; } r += Math.min(.18, (a.allies?.size || 0) * .07); return r;
}
export const best = a => { let b = 0; const see = it => { const d = it?.def || it; if (d?.dmg) b = Math.max(b, cl(d.value ?? ((d.dmg.cut || 0) + (d.dmg.pierce || 0) + (d.dmg.blunt || 0)) / 2)); }; see(a.held?.left); see(a.held?.right); return b; };
const K = 2.7, CUT = 1.09;
/** Fills odds and trend for everyone. smooth 0..1: how much of the gap closes this tick. Returns the actors whose line moved enough to mention. */
export function price(list, ctx, smooth = 1, now = 0) {
  let sum = 0; const moved = []; for (const a of list) { a._w = a.alive === false ? 0 : Math.exp(K * (rating(a, ctx) + (a.buzz || 0))); sum += a._w; }
  for (const a of list) { if (!a._w) { a.trend = 0; continue; } const fair = Math.max(1.02, Math.min(400, sum / a._w / CUT)); a.odds = a.odds > 0 && smooth < 1 ? Math.exp(Math.log(a.odds) + (Math.log(fair) - Math.log(a.odds)) * smooth) : fair;
    const H = a._line ||= [now, a.odds, now, a.odds]; if (now - H[2] > 25) { H[0] = H[2]; H[1] = H[3]; H[2] = now; H[3] = a.odds; } const d = Math.log(a.odds / H[1]), t = d < -.07 ? 1 : d > .07 ? -1 : 0; if (t !== a.trend && t) moved.push(a); a.trend = t; }
  return moved;
}
