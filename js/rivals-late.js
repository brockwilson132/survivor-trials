// The end of a match, when few are left. Running only puts the fight off, and everybody knows it: so nobody runs for ever, and people who are not
// running are doing something to win. They turn and face you, lie in wait beside their own trail, go quiet, hold a place, or come looking.
// Nobody is told anything here: they act on what they have seen, on prints, and on where people have to go.
import * as THREE from 'three';
import { cl } from './rivals-bridge.js';
import { STYLE } from './rivals-mind.js';
export const FEW = 11, FIRM = 34; // the end begins to weigh below this many people; seconds somebody who has had enough of running will not run again
export function createLate(G, R, X, V, M) {
  const rnd = () => G.rng(), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), L = R.late = { stats: {} }, count = k => { L.stats[k] = (L.stats[k] || 0) + 1; };
  /** 0 while there are many, 1 when four or fewer are left. */
  Object.defineProperty(L, 'stake', { get: () => R.bout || !(R.now > R.t0 + 300) ? 0 : cl((FEW - R.alive) / (FEW - 4)) });
  const wants = r => r.temper.nerve * .5 + r.temper.risk * .3 + r.temper.temper * .2;
  /** Somebody coming for them. A rival says so by fighting; the player by running at them armed, or by having just struck them. */
  L.comes = (r, k) => { const a = k.a, m = r.mind; if (k.foe === r) return true; if (!a.isPlayer || !L.stake || r.allies.has(a) || k.d > 16) return false; if (m.struckBy === a && R.now - m.struckT < 15) return true; const dx = r.pos.x - k.pos.x, dz = r.pos.z - k.pos.z; return !!k.wep && m.trust[a.ix] < .35 && (k.vel.x * dx + k.vel.z * dz) / (Math.hypot(dx, dz) || 1) > 2.2; };
  G.events.on('hit', ({ target: a, by }) => { if (a?.mind && by && by !== a) { a.mind.struckT = R.now; a.mind.struckBy = by; } });

  // --- running, and having had enough of it
  const ranged = r => X.weapon(r.mind.wep).ranged && r.inv[X.ammoId(X.weapon(r.mind.wep))] > 0, weak = r => r.health.blood < 3 || !!r.fx?.crawl || (r.fx?.limp || 0) > .5;
  /** Seconds of running somebody has in them before they would sooner do anything else. A good reason buys more, never for ever. */
  L.limit = r => { const m = r.mind, k = m.threat; return R.gather ? 6 : (30 - 20 * L.stake) * (1.3 - wants(r) * .6) * (weak(r) ? 1.5 : 1) * (m.wep || r.style === 'grapple' ? 1 : 1.5) * (m.nSee > 1 ? 1.3 : 1) * (k && X.weapon(k.wep).ranged && !ranged(r) ? 1.25 : 1); };
  /** They have done their running: read wherever somebody might bolt. */
  L.firm = r => R.now < (r.mind.firmT || 0);
  const running = r => r.mind.goal === 'flee' || r.mind.goal === 'will' && R.minds?.will(r)?.do === 'flee';
  /** Every frame, for everybody alive and near the end. */
  L.step = dt => { if (!L.stake) return; for (const r of R.list) { const m = r.mind; if (!r.alive || r.sleeping) continue;
    if (!running(r)) { m.ran = Math.max(0, (m.ran || 0) - dt * .2); if (m.last && m.goal === 'stand') pose(r, m, dt); continue; }
    m.ran = (m.ran || 0) + dt; const k = m.dread || m.threat || m.know[m.ranFrom ?? -1]; if (k) m.ranFrom = k.a.ix; const lost = k && R.now - k.t > 3 && flat(k.pos, r.pos) > 16;
    if (r.swimming || r.climbing || !(m.ran > L.limit(r) || lost && m.ran > 5)) continue; enough(r, k); } };
  /** Enough. What they do instead depends on who they are, what is in their hands, and whether anybody is right behind them. */
  function enough(r, k) { const m = r.mind; m.firmT = R.now + FIRM + r.temper.nerve * 20; m.ran = 0; m.dread = null; if (R.minds?.will(r)?.do === 'flee') R.minds.ranOut(r, k?.a); if (!k) return; k.unreach = 0; const d = flat(k.pos, r.pos), near = k.see && d < 13; begin(r, k, near ? 'face' : weak(r) || !m.wep && r.style !== 'grapple' ? 'hide' : choose(r)); }
  const choose = r => { const w = { trap: STYLE[r.style].lie + r.temper.patience * .4 + r.skill.stealth * .4, hold: r.skill.block * .4 + (ranged(r) ? .5 : 0) + r.temper.patience * .2, face: r.temper.temper * .5 + r.temper.nerve * .3 }; let t = rnd() * (w.trap + w.hold + w.face); return (t -= w.trap) < 0 ? 'trap' : (t -= w.hold) < 0 ? 'hold' : 'face'; };
  function begin(r, k, how) { const m = r.mind; m.last = { how, k, t0: R.now, until: R.now + (how === 'face' ? 12 : how === 'hold' ? 60 : 35 + r.temper.patience * 35), pos: null, there: false, seen: R.now }; m.goalUntil = 0; m.think = Math.min(m.think, .1); count(how); }
  L.begin = begin;

  // --- instead of running
  const spot = new THREE.Vector3();
  /** Cover a little way off, out of the other one's line, for lying in wait. High ground for holding. */
  function place(r, q) { const lv = X.level(), from = q.k.pos; let b = null, bs = -1e9; const S = q.how === 'hold' ? X.spots('high') : null; for (let i = 0; i < 26; i++) { let y; if (S?.length && i < 16) { const p = X.at(S[rnd() * S.length | 0]); if (!p) continue; spot.copy(p); y = p.y; } else { const a = rnd() * 6.283, d = 4 + rnd() * 16; spot.set(r.pos.x + Math.cos(a) * d, r.pos.y, r.pos.z + Math.sin(a) * d); if (Math.abs(spot.x) > 118 || Math.abs(spot.z) > 118) continue; y = X.ground(spot.x, r.pos.y + 1.2, spot.z); if (y === null || Math.abs(y - r.pos.y) > 3 || X.depth(spot.x, y, spot.z) > .4) continue; }
      if (y < lv + .2 || !X.under(y)) continue; const d = flat(spot, r.pos), f = flat(spot, from), up = q.how === 'hold' ? cl((y - r.pos.y) / 4) * 14 : 0, s = X.cover(spot.x, spot.z) * (q.how === 'hold' ? 6 : 26) + up - d * .8 - (f < 9 ? 25 : 0) + rnd() * 6; if (d < 45 && s > bs) { bs = s; (b ||= new THREE.Vector3()).set(spot.x, y, spot.z); } } return b || r.pos.clone(); }
  /** Standing somebody off: eyes on them, weapon up. */
  function pose(r, m, dt) { const q = m.last, p = q.k.see ? q.k.a.pos : q.k.pos; if (!q.there || m.fight) return; m.lookAt = q.how === 'face' && q.k.see ? q.k.a : null; V.face(r, p.x - r.pos.x, p.z - r.pos.z, dt); r.poised = q.how === 'face' || q.how === 'hold' ? R.now + .3 : 0; }
  const drop = (r, m) => { m.last = null; m.lookAt = null; m.hidden = false; r.crouch = 0; };
  M.addGoal('stand', { hold: 3,
    want: (r, m) => { if (R.gather && m.last) drop(r, m); const s = L.stake; if (!s || R.gather) return 0; let q = m.last; if (q && (R.now > q.until || !q.k.a.alive || r.allies.has(q.k.a) || q.k.yielded > R.now || r.swimming)) { if (q.how === 'trap' && r.alive) count('waited'); drop(r, m); q = null; } if (q) return 1.2;
      // an armed stranger close by, and they neither want this fight nor mean to run: they stop and watch, and then one of them has to decide
      const k = m.threat; if (!k || k.d > 15 || k.yielded > R.now || R.now < (m.faceT || 0) || !k.wep || m.trust[k.a.ix] > .3 || !m.wep || m.fear > .75 || m.guest === k || rnd() > .2 + s * .4) return 0; m.faceT = R.now + 45; begin(r, k, k.d > 7 && (k.facing < .3 || rnd() < .45) ? choose(r) : 'face'); return 1.2; },
    run(r, m) { const q = m.last; if (!q) return; const k = q.k, d = k.see ? k.d : flat(k.pos, r.pos); if (k.see) q.seen = R.now; 
      if (q.how === 'face') { V.stop(r); q.there = true; r.crouch = 0; if (!q.said) { q.said = true; R.say(r, 'stand', { n: k.a.short || 'you' }, 1); }
        if (k.see && (L.comes(r, k) && d < 9 || d < 5 || d < 16 && R.now - q.t0 > 2.5 + r.temper.patience * 5)) { count('turned'); m.last = null; m.lookAt = null; R.engage(r, k.a); return; }
        if (R.now - q.seen > 4 || d > 24) { if (L.firm(r) && m.wep && rnd() < .6) begin(r, k, choose(r) === 'hold' ? 'hold' : 'trap'); else drop(r, m); } return; }
      if (!q.pos) q.pos = place(r, q); if (!q.there) { if (k.see && d < 7) { begin(r, k, 'face'); return; } if (flat(r.pos, q.pos) < 2 || m.failed || m.arrived && !m.hasDest && !m.queued && q.sent) { m.failed = false; q.there = true; q.until = Math.max(q.until, R.now + 20); V.stop(r); } else { q.sent = V.go(r, q.pos, k.see && d < 25 ? 'run' : 'jog', 1.2); return; } }
      V.stop(r); const low = q.how !== 'hold'; r.crouch = low ? 1 : 0; m.hidden = low; if (!k.see) return;
      const reach = q.how === 'hide' ? 2.6 : q.how === 'hold' ? 8 : 4 + r.skill.melee * 2.5; if (d < reach && Math.abs(k.a.pos.y - r.pos.y) < 2.5 || q.how !== 'hide' && ranged(r) && d < 24) { count(q.how === 'trap' ? 'sprung' : 'defended'); const back = k.facing < .2; drop(r, m); if (q.how === 'trap' && back) R.say(r, 'spring', null, 1); R.engage(r, k.a); } } });

  // --- going to look for the others: where people have to go, and whatever prints there are on the way
  const been = new Map();
  M.addGoal('seek', { hold: 8,
    want: (r, m) => { const s = Math.max(L.stake, R.plan.hunting(r) ? .3 : 0); if (s < .25 || R.gather || !m.wep && r.style !== 'grapple' || weak(r) || m.fear > .6 || r.swimming || R.now < (m.seekT || 0)) return 0; const lead = R.leader(r); if (lead && lead !== r) return 0; const night = G.days?.long && G.days.night ? .3 : 0; return cl(.34 + s * .3 + STYLE[r.style].aggr + r.temper.risk * .2 + r.temper.temper * .1 - r.temper.warmth * .12 - STYLE[r.style].lie * .2 - night - m.fear * .25 - (R.ease || 0) * .3 + (R.plan.hunting(r) ? .1 : 0), 0, .8); },
    run(r, m) { const S = m.seek; if (S && !(flat(r.pos, S) < 6 || m.failed || m.arrived && !m.hasDest && !m.queued)) { if (!m.hasDest) V.go(r, S, 'walk', 3); prints(r, m); return; } if (S) { m.failed = false; m.seek = null; if ((m.seekN = (m.seekN || 0) + 1) > 3) { m.seekN = 0; m.seekT = R.now + 40; return; } }
      let b = null, bs = -1e9; const see = (p, w) => { if (!p || p.y < X.level() - .3 || !X.under(p.y)) return; const d = flat(p, r.pos), key = Math.round(p.x / 12) + ' ' + Math.round(p.z / 12) + r.ix, s = w - Math.abs(d - 40) * .5 + rnd() * 22 - (R.now - (been.get(key) ?? -1e9) < 240 ? 60 : 0); if (d > 8 && s > bs) { bs = s; b = { p, key }; } };
      for (let i = 0; i < 6; i++) { if (R.shore.length) see(X.at(R.shore[rnd() * R.shore.length | 0]), 14); const c = X.spots('crates'), l = X.spots('loot'); if (c.length) see(X.at(c[rnd() * c.length | 0]), 8); if (l.length) see(X.at(l[rnd() * l.length | 0]), 4); } for (const f of G.survival?.fires || []) if (f.lit && flat(f.pos, r.pos) < (X.dark() > .4 ? 110 : 45)) see(f.pos, 45); /* a fire is seen from a long way off */
      if (!b) { m.seekT = R.now + 30; return; } been.set(b.key, R.now); m.seek = b.p.clone(); V.go(r, m.seek, (r.vitals.stamina ?? 1) > .7 ? 'jog' : 'walk', 3); count('seeks'); } });
  function prints(r, m) { if (R.now < (m.printT || 0)) return; m.printT = R.now + 3; const T = R.trail, q = T.find(r.pos.x, r.pos.z, 4 + r.skill.track * 9, 60 + r.skill.track * 200, -1, 0, o => o === r.ix || r.allies.has(R.all[o]) || !R.all[o]?.alive); if (q < 0) return; const k = m.know[T.who[q]]; if (!k || k.t >= T.t[q]) return; k.t = T.t[q]; k.pos.set(T.x[q], T.y[q], T.z[q]); if (T.blood[q]) k.hurt = Math.max(k.hurt, .4); m.printT = R.now + 12; count('tracked'); }
  L.reset = () => { L.stats = {}; been.clear(); };
  return L;
}
