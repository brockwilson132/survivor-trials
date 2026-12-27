// What somebody means to do about winning. Everybody follows one plan at a time, chosen from who they are, what they carry, how they are and how many are left,
// and keeps to it until something changes: a new weapon, a bad wound, an empty bag, or the numbers dropping. A plan leans on the goals in rivals-mind.js; it never forces one.
import { cl } from './rivals-bridge.js';
import { STYLE } from './rivals-mind.js';
export const COUNTS = [16, 12, 8, 5, 3], KEEP = 75; // numbers left at which everybody thinks again; seconds a plan is kept if nothing happens
/** How each plan leans on what somebody might do. 1 for anything not named. */
const LEAN = {
  arm: { scavenge: 1.7, drum: 1.45, loot: 1.4, hunt: .3, seek: .2, lie: .2, special: .5, listen: .25 },
  stock: { scavenge: 1.6, drum: 1.3, loot: 1.3, eat: 1.15, hunt: .4, seek: .3, lie: .5, listen: .3 },
  hunt: { hunt: 1.5, seek: 1.35, listen: 1.25, lie: .4, scavenge: .6, spread: .8 },
  ground: { lie: 1.6, special: 1.25, scavenge: .8, hunt: .6, seek: .3, listen: .4 },
  outlast: { lie: 1.3, sleep: 1.1, listen: .12, hunt: .1, seek: 0, drum: .6 },
  recover: { treat: 1.25, sleep: 1.2, warm: 1.15, listen: .1, hunt: 0, seek: 0, drum: .5, scavenge: .8 } };
/** Added to how ready they are to start a fight with somebody they see. */
const FIGHT = { arm: -.1, stock: -.06, hunt: .1, ground: .02, outlast: -.16, recover: -.25 };
/** The same in words, for the note an AI reads. */
export const SAY = { arm: 'get a proper weapon before anything else', stock: 'gather food and bandages so that you can last', hunt: 'go after the others, the weakest first', ground: 'hold a good place and let them come to you', outlast: 'stay out of sight while the others wear each other down', recover: 'keep away from everybody until you are fit again' };
/** What would take them away from an ally. */
const APART = { hunt: 1, seek: 1, lie: 1, special: 1, spread: 1, listen: 1 };
export function createPlan(G, R, X, V, M) {
  const rnd = () => G.rng(), P = R.plan = { stats: {} };
  const has = (r, f) => { let n = 0; for (const id in r.inv) if (r.inv[id] > 0 && f(id)) n += r.inv[id]; return n; };
  /** 0 with bare hands, about .5 with a hatchet, near 1 with the best there is. A bow without arrows is worth nothing. */
  const arms = r => { const id = r.mind.wep; if (!id) return r.style === 'grapple' ? .4 : 0; const w = X.weapon(id); if (w.ranged && !(r.inv[X.ammoId(w)] > 0)) return .1; return cl(w.ranged ? w.dmg * .6 + r.skill.ranged * .5 : w.dmg * .85 + Math.min(2, w.reach) * .08); };
  function choose(r) { const m = r.mind, st = STYLE[r.style], left = R.alive, late = cl((12 - left) / 8), a = arms(r), food = has(r, X.isFood), med = has(r, X.isMed), hurt = cl((4.4 - r.health.blood) / 1.6), t = r.temper; let better = 0; for (const k of m.know) if (!k.dead && k.t > 0 && !r.allies.has(k.a) && M.reads(r, k) > M.strength(r) * 1.1) better++;
    const s = { recover: hurt * 1.5 * (1 - late * .35), arm: cl(.62 - a) * 2.1 * (1 - late * .3), stock: ((food ? 0 : .42) + (food > 1 ? 0 : .12) + (med ? 0 : .2) + cl(.6 - r.vitals.food) * .5) * (1 - late * .6),
      hunt: a * .45 + r.skill.melee * .3 + t.risk * .22 + t.temper * .15 - t.warmth * .15 + st.aggr * 1.6 + late * .4 - hurt * .6 - Math.min(6, better) * .04, ground: a * .3 + st.lie * .55 + t.patience * .3 + r.skill.snare * .15 + r.skill.ranged * .12 - .08 - late * .08 - hurt * .3, outlast: (1 - r.skill.melee) * .35 + r.skill.stealth * .3 + (1 - t.risk) * .25 + better * .03 - late * .5 };
    let b = 'stock', bs = -1; for (const k in s) { const v = s[k] + (m.plan?.kind === k ? .12 : 0) + (m.dice[Object.keys(s).indexOf(k)] - .5) * .16; if (v > bs) { bs = v; b = k; } } return b; }
  /** Think again if there is a reason to. */
  P.of = r => { const m = r.mind, p = m.plan, n = COUNTS.filter(c => R.alive <= c).length, w = m.wep, bad = r.health.blood < 3.4; if (p && p.n === n && p.w === w && p.bad === bad && R.now < p.until) return p; const kind = choose(r); if (kind !== p?.kind) P.stats[kind] = (P.stats[kind] || 0) + 1; return m.plan = { kind, n, w, bad, until: R.now + KEEP * (.8 + rnd() * .5) }; };
  /** Before the first two minutes are over there is only the rush, and at the last call there is only the bridge. */
  const on = () => R.now > R.t0 + 110 && !R.gather && !R.bout;
  P.lean = (r, m, n, s) => { if (!on() || !(s > 0)) return s; if (R.player && r.allies.has(R.player)) return APART[n] ? s * .5 : s; /* the two of you have a plan together */ const k = P.of(r).kind; if (k === 'arm' && n === 'scavenge') s += .15; const f = LEAN[k][n]; return f === undefined ? s : f > 1 && s < 1.2 ? Math.min(1.2, s * f) : f > 1 ? s : s * f; };
  P.fight = r => on() ? FIGHT[P.of(r).kind] : 0;
  P.hunting = r => on() && P.of(r).kind === 'hunt';
  P.words = r => on() ? SAY[P.of(r).kind] : '';
  P.reset = () => { P.stats = {}; };
  return P;
}
