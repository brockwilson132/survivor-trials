// The betting market: what the public knows about everybody, and what it makes of it. It is open from the arrival to the end of the match and never stands still.
// It must never know more than the cameras do. In the arena somebody's state is only renewed while they are filmed: by a lens in the trees, by the dam's
// cameras over the spillway, or near a tower. Deaths wait for the toll and the roll, scores for the evening they are read out. What two people agree in
// private is not in here at all. Every price is a sum of named parts (show-odds.js), so the reason given for a change is always the part that changed.
import { terms, sum, price, look, K } from './show-odds.js';
import { SPONSORS } from './show-sponsors.js';
import { byN } from './districts.js';
import { STATIONS } from './show-practice.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const TICK = 1, DAM = -58, TOWER = 24, WINDOW = 25, MOVED = .07, NEWS = 4.5; // seconds between prices; where the dam's cameras reach; metres round a tower; seconds an arrow looks back, and how far a price has to go; seconds a headline stays
// [better, worse] for each part of a price. A function gets (person, record).
const NEED = { water: ['Found water', 'Thirsty'], food: ['Has eaten', 'Going hungry'], warmth: ['Warm again', 'Freezing'] };
const WHY = { skill: ['Showed a hidden talent', 'Less than they seemed'], home: ['Home crowd', 'Home crowd lost faith'], form: ['Training well', 'Poor training'], face: ['Came out smiling', 'Came out shaken'], score: ['A high score', 'A low score'], crowd: ['The crowd likes them', 'Losing the crowd'], stage: ['Good interview', 'Froze on stage'], bets: ['New money', 'Money went elsewhere'],
  kills: ['Made a kill', ''], fight: ['Won a fight', 'Quiet lately'], wound: ['Wounds treated', 'Wounded'], need: [p => NEED[p.low || 'food'][0], p => NEED[p.seen.low][1]], sleep: ['Rested', 'Exhausted'], arm: [p => p.seen.wep ? `Has a ${p.seen.wep.toLowerCase()}` : 'Armed', 'Lost their weapon'], high: ['On high ground', 'Too low for the next rise'], pals: ['Not alone', 'On their own'], gift: ['Got a gift', 'Gift used up'], alive: ['Seen alive', 'Not seen since the note'], field: ['Fewer left to beat', 'Others are doing better'] };
export function createMarket(G, S) {
  const E = G.events, all = () => G.match?.actors || [], live = () => G.state === 'play' && !G.match?.locked, now = () => G.time, known = a => S.toll ? S.toll.known(a) : a.alive !== false, C = {}, rows = [];
  let book = new Map(), notes = [], kills = [], dice = 1, tick = 0, eyeT = 0, eyeN = 0, betT = 0, trainT = 0, stageT = 0, newsT = -99, told = 0, tellN = 0, left = 0, loaded = false;
  // its own luck, so that the betting never changes what happens in the match
  const luck = () => { dice = (dice + 0x6d2b79f5) >>> 0; let t = dice; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const fresh = () => ({ rev: 0, form: 0, face: 0, score: 0, fav: 50, stage: 0, spoke: false, bets: 0, kills: 0, fight: 0, gift: 0, seen: null, at: -1e9, w: 0, odds: 0, fair: 0, open: 0, paid: false, trend: 0, line: null, from: 0, was: {}, low: '', say: {}, T: {} }), mark = p => { p.from = p.odds; Object.assign(p.was, p.T); p.low = p.seen?.low || ''; p.left = left; };
  const rec = a => { let p = book.get(a); if (!p) { book.set(a, p = fresh()); p.fav = S.social?.favour(a) ?? 50; } return p; };
  const B = { news: null, list: [], get favourite() { let b = null; for (const a of all()) if (known(a) && (!b || a.odds < b.odds)) b = a; return b; },
    /** What the public has of somebody: { kills, rev, seen, trend, open ... }. Read it, do not change it. */ of: rec,
    /** Is anybody watching them right now? With no lenses anywhere everything counts as filmed. */
    filmed(a) { if (!live()) return true; if (!a?.pos) return false; const L = S.cameras?.list; if (!L?.length || G.world.start.has(a.pos.x, a.pos.z, DAM)) return true; for (const t of G.world?.spots?.towers || []) if ((t.x - a.pos.x) ** 2 + (t.z - a.pos.z) ** 2 < TOWER * TOWER) return true; for (const c of L) if (S.cameras.sees(c, a) > 0) return true; return false; },
    see(a) { const p = rec(a); p.seen = look(a); p.at = now(); p.fav = S.social?.favour(a) ?? 50; return p; },
    /** Money comes in on somebody, or goes. n about .03 is a small bet. */
    bet(a, n, why) { const p = rec(a); p.bets = cl(p.bets + n, -.3, .35); if (n > 0 && why) p.say.bets = why; },
    /** A public try at a station: q 0..1. */
    trained(a, station, q) { const p = rec(a), n = (q - .45) * .07; p.form = cl(p.form + n, -.25, .25); p.say.form = n > 0 ? `Good at ${station.toLowerCase()}` : `Struggled at ${station.toLowerCase()}`; },
    /** Somebody is on the stage and the public is listening. d: what the whole interview has won so far, now: what the last answer did. */
    spoke(a, d, now = 0) { const p = rec(a); p.spoke = true; p.stage = cl(d * .013, -.15, .17); p.say.stage = d > 7 ? 'The audience loves them' : 'Good interview'; if (Math.abs(now) > 2) B.bet(a, cl(now * .005, -.03, .05), 'Money after that answer'); },
    /** How they looked when they came out of the private session. */
    face(a, mood) { const p = rec(a); p.face = { pleased: .14, shaken: -.13, hurt: -.10, flat: -.05, blank: -.02 }[mood] ?? 0; p.say.face = { pleased: 'Came out smiling', shaken: 'Came out shaking', hurt: 'Came out holding an arm' }[mood] || 'Came out saying nothing'; },
    /** Their score has just been read out. Returns the prices before and after. */
    aired(a) { const p = rec(a), was = p.odds || a.odds; if (p.score || !a.score) return { from: was, to: was }; p.score = .02 + (a.showcase || 0) / 100 * .53; p.say.score = `Scored ${a.score}`; B.settle(0); p.odds = Math.exp(Math.log(was) + (Math.log(p.fair) - Math.log(was)) * .85); a.odds = p.odds; tell(a, p, now()); E.emit('aired', { actor: a, from: was, to: p.odds }); return { from: was, to: p.odds }; },
    /** Renews what is known and moves every price k of the way. */
    settle(k = 1) { const L = all(); if (!L.length) return []; if (k >= 1) for (const a of L) if (a.alive !== false && B.filmed(a)) B.see(a); clearKills(); C.live = live(); const n = G.match?.nextSurge; C.next = n?.level; C.in = n?.in; rows.length = 0; const moved = [], t = now();
      // Notes that nobody has put a name to: anybody not seen since one of them may be the one, living or dead.
      let named = 0; for (const a of L) if (!known(a)) named++; left = L.length - named; const open = C.live && notes.length > named ? notes.slice(named) : []; for (const a of L) { const p = rec(a); p.alive = 0; } for (const at of open) { let c = 0; for (const a of L) if (known(a) && rec(a).at < at) c++; if (c) for (const a of L) { const p = rec(a); if (known(a) && p.at < at) p.alive += Math.log(1 - Math.min(.92, 1 / c)) / K; } }
      for (const a of L) { const p = rec(a); terms(a, p, C, p.T); p.T.alive = Math.max(-1.2, p.alive); p.w = known(a) ? Math.exp(K * sum(p.T)) : 0; if (!p.odds) p.odds = a.odds; rows.push(p); }
      price(rows, k); for (const a of L) { const p = rec(a); if (!p.w) { a.trend = p.trend = 0; continue; } a.odds = p.odds; if (!p.line) mark(p); const H = p.line ||= [t, p.odds, t, p.odds]; if (t - H[2] > WINDOW) { H[0] = H[2]; H[1] = H[3]; H[2] = t; H[3] = p.odds; } const d = Math.log(p.odds / H[1]), was = p.trend; p.trend = a.trend = d < -MOVED ? 1 : d > MOVED ? -1 : 0; if (p.trend && p.trend !== was) moved.push(a); if (C.live && p.open >= 8 && !p.paid && p.odds < p.open / 2) pays(a, p); }
      return moved; },
    /** Why somebody's price is where it is, compared with the last time it was talked about: a few words, always true. */
    why(p) { const up = p.odds < p.from; const all_ = Math.abs(Math.log(p.odds / p.from)) / K; let b = 'field', bv = Math.max(.012, all_ * .4); /* it has to explain a good part of the change */ for (const k in p.T) { const d = (p.T[k] - (p.was[k] ?? p.T[k])) * (up ? 1 : -1); if (d > bv) { bv = d; b = k; } } if (b === 'field' && up && !(p.left > left)) return 'Others are slipping'; const own = up && b === 'bets' || b === 'score' || b === 'face' || b === 'form' || up && /^(kills|fight|gift|crowd|stage)$/.test(b) || !up && b === 'pals', w = own && p.say[b] || WHY[b][up ? 0 : 1]; return typeof w === 'function' ? w(p) : w; },
    reset() { book = new Map(); notes = []; kills = []; dice = ((G.matchSeed | 0) ^ 0x51ab3e77) >>> 0; tick = eyeT = betT = trainT = stageT = 0; newsT = -99; told = tellN = 0; eyeN = 0; loaded = false; B.news = null; B.list.length = 0; } };

  /** Whoever backed an outsider early has made money, and some of it comes back as help. */
  function pays(a, p) { p.paid = true; S.score?.(a, 'betting', 12, 'Upset'); if (a.isPlayer) G.ui?.toast?.('Those who bet on you early are paying some back', { icon: 'chip', col: '#f0a636', seconds: 5 }); }
  /** A kill is public once the dead are known to be dead, or when it was filmed and every note has sounded. Never before. */
  function clearKills() { for (let i = kills.length - 1; i >= 0; i--) { const k = kills[i], out = !known(k.v); if (!out && !(k.film && !(S.toll?.owed > 0))) continue; kills.splice(i, 1); const p = rec(k.a); p.kills++; p.rev = 1; p.say.kills = out ? `Killed ${k.v.isPlayer ? 'you' : k.v.short || k.v.name}` : 'Made a kill'; } }
  function tell(a, p, t) { const n = { a, from: p.from, to: p.odds, up: p.odds < p.from, why: B.why(p), t }; mark(p); B.news = n; B.list.unshift(n); if (B.list.length > 4) B.list.length = 4; newsT = t; }
  /** The biggest change since each was last talked about. When little happens, a smaller one will do. */
  function report(t) { if (t - newsT < NEWS && t >= newsT) return; let b = null, bd = t - newsT > 12 ? .035 : .08; for (const a of all()) { const p = rec(a); if (!p.w || !p.from) continue; const d = Math.abs(Math.log(p.odds / p.from)); if (d > bd && (d > .35 || Math.abs(Math.log(p.fair / p.odds)) < .12)) { bd = d; b = a; } } if (b) tell(b, rec(b), t); }
  /** Small money, all the time: from home, from a sponsor, from people who like a face. */
  function wager() { const L = all().filter(known); if (L.length < 2) return; const a = L[luck() * L.length | 0], d = byN(a.district), s = SPONSORS[luck() * SPONSORS.length | 0], x = luck(); B.bet(a, x < .72 ? .02 + luck() * .035 : -(.02 + luck() * .03), x < .3 && d ? `Money from ${d.name}` : x < .5 ? `${s.name} is buying` : x < .72 ? 'New money' : null); }
  /** The rest of the hall is watched as well. */
  function training() { const L = (G.rivals?.list || []).filter(r => r.practice && STATIONS.some(s => s.id === r.practice.station)); if (!L.length) return; const r = L[luck() * L.length | 0]; B.trained(r, STATIONS.find(s => s.id === r.practice.station).name, cl((r.practice.quality ?? .4) + (luck() - .5) * .5)); }
  /** Everybody else has an interview too. */
  function speech(r) { const p = rec(r); if (p.spoke) return; p.spoke = true; const t = r.temper || {}, v = (t.warmth ?? .5) * .5 + (t.talk ?? .5) * .5 + (luck() - .5) * .8; p.stage = cl((v - .5) * .36, -.15, .17); p.say.stage = p.stage > .06 ? 'The audience loved them' : 'Good interview'; }
  B.scores = () => { for (const a of all()) { const p = rec(a); if (!p.score && a.score) { p.score = .02 + (a.showcase || 0) / 100 * .53; p.say.score = `Scored ${a.score}`; } } };

  E.on('pre', ({ stage }) => { if (stage === 'wings') B.scores(); if (stage === 'done') for (const r of G.rivals?.list || []) speech(r); stageT = 3; });
  E.on('toll', () => notes.push(now()));
  E.on('match-start', () => { B.scores(); B.settle(1); for (const a of all()) { const p = rec(a); p.open = p.odds; p.paid = false; mark(p); } });
  E.on('hit', ({ target: v, by: a }) => { if (!live() || !v?.vitals || !a?.vitals || a === v) return; if (!B.filmed(a) && !B.filmed(v)) return; const p = B.see(a); p.rev = cl(p.rev + .2); p.fight = Math.min(.36, p.fight + .06); p.say.fight = v.isPlayer ? 'Hit you' : `Hit ${v.short || v.name}`; if (v.alive !== false) B.see(v); });
  E.on('death', ({ actor: v, by: a }) => { if (G.state !== 'play' || !v?.vitals || !a?.vitals || a === v) return; kills.push({ a, v, film: B.filmed(a) || B.filmed(v) }); });
  E.on('ally', ({ a, b }) => { if (!live()) return; for (const [x, y] of [[a, b], [b, a]]) if (x && y && B.filmed(x)) B.see(x).fight = Math.min(.36, rec(x).fight + .02); });
  E.on('betray', ({ a, b }) => { if (!live() || !a || !B.filmed(a)) return; const p = B.see(a); p.fight = Math.min(.36, p.fight + .12); p.say.fight = `Turned on ${b?.isPlayer ? 'you' : b?.short || 'a friend'}`; if (b?.alive) B.see(b); });
  E.on('drum', ({ drum, actor: a }) => { if (!live() || !a?.vitals || !B.filmed(a)) return; const p = B.see(a); p.gift = Math.min(.16, p.gift + .08); p.say.gift = drum?.sponsor?.name ? `A gift from ${drum.sponsor.name}` : 'Got a gift'; });
  E.on('loaded', () => { if (!loaded) for (const a of all()) { const p = B.see(a); p.odds = a.odds; p.kills = a.kills || 0; p.rev = a.revealed || 0; } if (!loaded) { B.scores(); B.settle(0); } });

  B.update = dt => { const L = all(); if (!L.length) return; const t = now(), on = live(), stage = S.pre?.stage;
    if (on) { if ((eyeT -= dt) <= 0) { eyeT = .1; const a = L[eyeN = (eyeN + 1) % L.length]; if (a.alive !== false && !a.hidden && B.filmed(a)) B.see(a); } }
    else if (stage === 'train') { if ((trainT -= dt) <= 0) { trainT = 1.1; training(); } } else if (stage === 'interview' && (stageT -= dt) <= 0) { stageT = 4 + luck() * 3; const r = (G.rivals?.list || []).filter(r => !rec(r).spoke); if (r.length) speech(r[luck() * r.length | 0]); }
    if ((betT -= dt) <= 0) { betT = on ? 1.2 + luck() * 1.6 : .5 + luck() * .7; wager(); }
    if ((tick -= dt) > 0) return; tick = TICK; for (const p of book.values()) { p.bets *= .972; p.fight *= .996; p.gift *= .996; } if (!on) for (const a of L) rec(a).fav = S.social?.favour(a) ?? 50; for (const a of B.settle(.22)) E.emit('odds', { actor: a }); report(t);
    // Whoever stands under a screen sees who the favourite is.
    if (on && (told -= TICK) <= 0) { told = 2; const R = G.rivals?.list || [], r = R[tellN = (tellN + 1) % (R.length || 1)]; if (r?.alive && r.mind && !r.sleeping && r.pos && (G.world.start.has(r.pos.x, r.pos.z, DAM) || (G.world?.spots?.towers || []).some(q => (q.x - r.pos.x) ** 2 + (q.z - r.pos.z) ** 2 < TOWER * TOWER))) { const f = B.favourite; if (f && f !== r) r.mind.fav = f; } } };

  const KEEP = 'rev form face score fav stage spoke bets kills fight gift at odds open paid trend from low left'.split(' ');
  B.save = io => ({ who: [...book].filter(([a]) => all().includes(a)).map(([a, p]) => { const o = io.take(p, KEEP); return [io.ref(a), { ...o, seen: p.seen && { ...p.seen }, was: { ...p.was }, say: { ...p.say }, line: p.line && [...p.line] }]; }), notes: [...notes], kills: kills.map(k => [io.ref(k.a), io.ref(k.v), k.film]), dice, news: B.list.map(n => ({ ...n, a: io.ref(n.a) })) });
  B.load = (d, io) => { if (!d) return; loaded = true; for (const [id, o] of d.who) { const a = io.actor(id); if (a) book.set(a, Object.assign(fresh(), o)); } notes = d.notes || []; kills = (d.kills || []).map(([a, v, film]) => ({ a: io.actor(a), v: io.actor(v), film })).filter(k => k.a && k.v); dice = d.dice; B.list.push(...(d.news || []).map(n => ({ ...n, a: io.actor(n.a) })).filter(n => n.a)); B.news = B.list[0] || null; newsT = now(); };
  G.save?.register?.('book', { version: 1, save: B.save, load: B.load });
  return B;
}
