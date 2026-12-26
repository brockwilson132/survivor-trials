// What you are like, judged from what you do. Nothing here asks a question: it watches how much danger you were in, whether you could have left,
// who gained by it, how long you waited and what it cost, and draws its own conclusion. The world sees a version of it, sometimes the wrong one.
// It reaches you only as gifts, notes, the commentary and how people treat you. NEVER show a number, a bar or a list of these, results included.
// The arithmetic and all the words are in show-character-read.js; the reasons are in docs/CHARACTER.md. ?debug=character prints each verdict.
import { SPONSORS } from './show-sponsors.js';
import { VALUES, CROWD, GOOD, NOTE, COLD, ALONE, SAID, PUTRIGHT, FACE, menace, peril, judge, judgeKill, judgeMercy, judgeGift, readAs, shift, fill } from './show-character-read.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ids = SPONSORS.map(s => s.id), STEP = .5, LOUD = new Set(['brave', 'ran', 'cruel', 'mercy', 'gave', 'defy', 'reckless', 'false']);
/** What people who saw it do about it: trust, respect for your strength, fear. */
const MOVES = { brave: [.07, .1, 0], reckless: [-.03, .12, .04], ran: [-.18, -.08, 0], grit: [.03, .12, .03], mercy: [.05, -.02, -.05], soft: [.02, -.1, -.05], cruel: [-.22, .1, .12], hard: [-.06, .06, .05], loyal: [.12, .02, 0], false: [-.1, 0, 0], gave: [.12, -.02, -.03], greedy: [-.08, 0, 0], cunning: [-.03, .08, .05], defy: [.05, .06, 0], grief: [.08, 0, -.02], act: [-.05, 0, 0], modest: [.05, 0, 0], sense: [0, 0, 0] };

export function createCharacter(G, S) {
  const E = G.events, me = () => G.player?.actor, live = () => G.state === 'play' && !G.match?.locked, list = () => G.rivals?.list || [], now = () => G.time, pick = (a, b) => G.days?.pick ? G.days.pick(a, b) : a, who = id => list().find(r => r.id === id) || null, R = () => G.rivals;
  const debug = typeof location !== 'undefined' && /debug=\w*character/.test(location.search);
  let F, ep = null, tick = 0, foes = 0, danger = 0, said = [], still = null;
  const fresh = () => ({ view: Object.fromEntries(ids.map(i => [i, 0])), deeds: [], cases: {}, times: {}, tell: {}, told: {}, dice: ((G.matchSeed | 0) ^ 0x5bd1e995) >>> 0, aired: -1e9, faced: -1e9, low: 0, shown: 0, sneak: 0, sneakAt: -1e9, stood: 0 });
  const X = { get danger() { return danger; }, get deeds() { return F.deeds; }, get view() { return F.view; }, get episode() { return ep; },
    /** The one sponsor who watches the whole tape and is never fooled. A different one each match. */
    get tape() { return ids[Math.abs((G.matchSeed | 0) >> 3) % ids.length]; } };
  // its own luck, so that watching you never changes what happens in the match
  const luck = () => { F.dice = (F.dice + 0x6d2b79f5) >>> 0; let t = F.dice; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const kase = r => F.cases[r.id] ||= { mine: -1e9, theirs: -1e9, slept: -1e9, yield: -1e9, seen: -1e9, unarmed: false, over: 0, other: null, otherT: -1e9 };
  const spoke = k => (S.social?.said || []).filter(s => s.top === k).length, boast = () => spoke('boastful') > spoke('humble') + spoke('honest'), quiet = () => spoke('boastful') === 0 && spoke('humble') + spoke('honest') + spoke('plain') > 0;
  const weaponOf = a => a?.mind ? a.mind.wep : ['right', 'left'].map(s => a?.held?.[s]).find(i => ['melee', 'bow', 'throw'].includes((i?.def || G.items?.defs?.[i?.id])?.type)) || null;
  const might = a => R()?.mind?.strength?.(a) ?? .5, unhurt = a => cl(((a.health?.blood ?? 5) - 2.4) / 2.4), able = a => !(a.fx?.crawl || a.grabbed || a.snared || a.tangled > 0 || a.stunned > 0) && (a.fx?.limp || 0) < .7 && (a.vitals?.stamina ?? 1) > .12;

  // --- a deed is done
  /** kind, weight 0..1, o: { x: the other person, extra: how easy it is to mistake, crowd: false when the crowd has already been paid for this elsewhere, why } */
  function deed(kind, w, o = {}) {
    const a = me(); if (!a || !live() || !(w > .08)) return null; const x = o.x || null, old = F.deeds.findLast?.(d => d.kind === kind && d.x === (x?.id || null) && now() - d.t < 45); if (old) return null;
    const W = G.weather || {}, seenBy = list().filter(r => r.alive && r !== x && !r.sleeping && r.mind?.know?.[a.ix]?.see && r.pos.distanceToSquared(a.pos) < 1600), clear = cl(1 - (W.dark || 0) * .55 - (W.rain || 0) * .2 - (W.fog || 0) * .2 - (G.world?.cover?.(a.pos.x, a.pos.z) || 0) * .15);
    const film = o.film ?? S.cameras?.film ?? 1, others = seenBy.length + (x?.alive ? 1 : 0), reach = film > 0 ? cl(.7 + film * .6) : S.cameras?.blind(a.pos) ? 0 : others ? .5 : .25; /* a lens had it; or people talk; or it is a rumour from far off; or you saw to it that there was no picture */
    const pub = readAs(kind, { clear: film > 0 ? cl(clear * .6 + film * .5) : clear * .7, like: (S.favour?.() ?? 50) / 100, extra: o.extra || 0, roll: luck() }), d = { kind, pub, w: +w.toFixed(3), x: x?.id || null, name: x?.short || x?.name || '', t: now(), saw: seenBy.map(r => r.id), crowd: o.crowd !== false, right: false, reach: +reach.toFixed(2) };
    F.deeds.push(d); if (F.deeds.length > 40) F.deeds.shift(); d.n = F.times[kind] = (F.times[kind] || 0) + 1; settle(d, 1);
    for (const r of seenBy) learn(r, kind, w, d); if (x?.alive && x.mind) F.tell[x.id] = null; // it was done to them: rivals-kin.js speaks for that
    if (reach >= .5 && (w > .4 && LOUD.has(pub) || w > .55)) said.push({ t: now() + 5 + luck() * 4, d }); if (debug) console.log('character', kind, pub === kind ? '' : 'seen as ' + pub, w.toFixed(2), d.name, o.why || '');
    if (quiet() && film > 0 && GOOD.has(kind) && kind !== 'modest' && w > .4 && !seenBy.length && (F.times.modest || 0) < 2) deed('modest', .4, { x, crowd: false, film }); E.emit('character', { kind, pub, weight: w, about: x }); return d; }
  X.deed = deed;
  /** Pays a deed out, or (way -1) takes it back so that it can be paid again as something else. */
  function settle(d, way) { const a = me(); if (way < 0) { for (const id of ids) F.view[id] = cl(F.view[id] - (d.by?.[id] || 0), -1, 1); if (d.fav) S.social?.addFavour?.(a, -d.fav, 'the whole tape'); d.fav = 0; return; }
    d.by = {}; for (const id of ids) { const v = shift(F.view[id], VALUES[id][id === X.tape ? d.kind : d.pub] || 0, d.w * d.reach, d.n - 1), was = F.view[id]; F.view[id] = cl(was + v, -1, 1); d.by[id] = F.view[id] - was; }
    const f = (d.crowd || d.right ? CROWD[d.pub] || 0 : 0) * d.w * d.reach * Math.pow(.7, d.n - 1); d.fav = Math.round(f * 10) / 10; if (d.fav) S.social?.addFavour?.(a, d.fav, 'character'); if (Math.abs(f) > 1) S.book?.bet(a, cl(f * .008, -.12, .12), 'Everybody is talking about them'); }
  function learn(r, kind, w, d) { const m = r.mind, a = me(), q = MOVES[kind]; if (!m || !q || r.id === d.x) return; const i = a.ix, mild = kind === 'cruel' || kind === 'ran' ? 1 + (r.temper?.warmth ?? .5) * .5 : 1; if (m.trust) m.trust[i] = cl(m.trust[i] + q[0] * w * mild, -1, 1); const k = m.know?.[i]; if (k) k.rep = cl(k.rep + q[1] * w, .2, 1.2); m.fear = cl((m.fear || 0) + q[2] * w); const t = F.tell[r.id]; if (!t || d.w > t.w) F.tell[r.id] = { kind, name: d.name, w: d.w }; }

  // --- what others ask
  /** How much of a sponsor's good will comes from what you have done out here: added to their regard in show-backers.js. */
  X.lean = id => (F.view[id] || 0) * .3;
  /** Your clearest deed, as this sponsor took it, or null. cold: they are sending it without liking you. used: words already written to you. */
  X.note = (id, cold, used = []) => { let b = null, bw = .22; const V = VALUES[id]; for (const d of F.deeds) { if (d.reach < .4) continue; const k = id === X.tape ? d.kind : d.pub, v = V[k] || 0; if (cold ? v > -.2 || !COLD[k] : v < .25 || !NOTE[k]) continue; const w = d.w * Math.min(1.3, Math.abs(v)) * (now() - d.t < pick(600, 2400) ? 1 : .75), text = (cold ? [COLD[k]] : NOTE[k]).filter(s => d.name || !s.includes('{x}')).map(s => fill(s, me()?.short, d.name)).find(s => !used.includes(s)); if (text && w > bw) { bw = w; b = { w, kind: k, text }; } } return b; };
  /** They expect you to share, and somebody of yours is close enough to share with. */
  X.shares = id => { const a = me(), v = VALUES[id]; return v.gave > .5 && F.deeds.some(d => (d.kind === 'gave' || d.kind === 'loyal') && d.w > .35) && [...a?.allies || []].some(r => r.alive && r.pos?.distanceToSquared(a.pos) < 900); };
  /** Why nobody is coming. */
  X.alone = () => { let b = null, bw = .3; for (const d of F.deeds) if (d.reach >= .4 && ALONE[d.pub] && (d.name || !ALONE[d.pub].includes('{x}')) && d.w > bw) { bw = d.w; b = d; } return b ? fill(ALONE[b.pub], me()?.short, b.name) : null; };
  X.forsake = () => { for (const id of ids) F.view[id] = Math.min(F.view[id], -.4); };

  // --- twice a second: how much danger there is, and what you do about it
  function look() {
    const a = me(); let miss = 1, onMe = 0, n = 0, theirs = 0, fd = 1e9, foe = null, vic = null, fr = null, vd = 1e9; const W = G.weather || {};
    for (const r of list()) { if (!r.alive || !r.pos || !r.mind) continue; const d2 = r.pos.distanceToSquared(a.pos); if (d2 > 1600) continue; const f = r.mind.fight?.foe, ally = a.allies?.has(r) && f !== a && !a.allies.has(f), /* a friend who turns on you or yours is not one */ d = Math.sqrt(d2), c = kase(r); c.unarmed = !weaponOf(r); if (r.sleeping) c.slept = now(); if (d < 25) c.seen = now();
      if (r.sleeping && !ally && d < 3.6 && weaponOf(a) && !ep) c.over = now(); else if (c.over && d > 12) { if (now() - c.over < 60 && c.mine < c.over && r.sleeping) deed('mercy', .38, { x: r, extra: .1, why: 'left a sleeper alone' }); c.over = 0; }
      if (ally) { if (d < 30 && (r.fx?.crawl || (r.health?.blood ?? 5) < 3) && !fr) { fr = r; } continue; } if (!f || !f.alive) continue;
      if (f === a) { onMe++; if (c.mine < now() - 40) c.theirs = now(); } else { c.other = f.id; c.otherT = now(); if (d > 18 && !(ep?.victim === f.id)) continue; const mate = a.allies?.has(f); if (mate || !vic && f.mind) { if (!vic || mate) { vic = f; vd = f.pos.distanceTo(a.pos); } } }
      if (d < 22) { miss *= 1 - menace(d, !!r.mind.wep, r.mind.pain || 0, f === a); n++; theirs += might(r); if (d < fd) { fd = d; foe = r; } } }
    for (const c of G.creatures?.list || []) if (c.alive !== false && (c.kind === 'wolf' || c.kind === 'boar') && c.pos?.distanceToSquared(a.pos) < 120) miss *= .78;
    foes = n; danger = n || miss < 1 ? peril(miss, { blood: a.health?.blood, armed: !!weaponOf(a), dark: W.dark || 0 }) : 0;
    const v = vic || (fr && n ? fr : null), own = might(a);
    if (!ep) { if (danger > .28 && foe && !a.sleeping) { ep = { t: now(), peak: danger, free: 0, looks: 0, hunted: false, first: null, went: false, hes: 0, film: 0, odds: 1, n, blood: a.health?.blood ?? 5, victim: null, helped: false, at: a.pos.clone(), far: fd, vd0: 0, vat: null, calm: 0, boast: boast() }; for (const r of list()) { const c = F.cases[r.id]; if (c && now() - c.mine < 4) { ep.first = 'me'; ep.went = true; } } } else return; }
    const e = ep, t = now() - e.t; e.peak = Math.max(e.peak, danger); e.film = Math.max(e.film, S.cameras?.film ?? 1); e.n = Math.max(e.n, n); if (theirs) e.odds = Math.min(e.odds, own / (own + theirs)); if (onMe && !e.first) { e.first = 'them'; e.hunted = true; }
    if (v && (!e.victim || a.allies?.has(v) && !e.friend)) { e.victim = v.id; e.friend = !!a.allies?.has(v); e.vd0 = v.pos.distanceTo(a.pos); e.vat = v.pos.clone(); }
    if (!e.went) { e.looks++; if (able(a) && (fd > 2.6 || !onMe)) e.free++; if (fd > e.far) e.far = fd; const vr = e.victim && who(e.victim), closer = e.far - fd, stood = vr?.alive && e.vd0 > 5 && vr.pos.distanceTo(a.pos) < 3; if (closer > 3.5 && a.pos.distanceTo(e.at) > 2.5 || stood) { e.went = true; e.hes = t; if (stood && fd < 9) e.helped = true; } }
    if (!v && danger < .16) { if ((e.calm += STEP) >= 3) end(); } else e.calm = 0; if (ep && t > 75) end(); }
  function end() {
    const e = ep, a = me(); ep = null; if (!e || !a?.alive) return; const vr = e.victim && who(e.victim), mine = a.pos.distanceTo(e.at), apart = vr ? vr.pos.distanceTo(a.pos) : 0, theirs = vr && e.vat ? vr.pos.distanceTo(e.vat) : 0;
    const out = judge({ struck: e.struck, peak: e.peak, choice: e.looks ? e.free / e.looks : e.first === 'me' ? 1 : .3, hunted: e.hunted, first: e.first, went: e.went, hes: e.hes, odds: e.odds, n: e.n, blood: e.blood, victim: e.victim ? e.friend ? 'friend' : 'stranger' : null, helped: e.helped && (e.friend || !!vr?.alive && kase(vr).mine < e.t), left: vr ? apart > 17 && apart - e.vd0 > 9 && mine > theirs : mine > 15, boast: e.boast });
    for (const [k, w, why] of out) deed(k, w, { x: vr || null, why, film: e.film, extra: k === 'brave' && e.victim !== null && !e.friend ? .1 : 0 }); }
  X.end = end;

  // --- blows
  E.on('hit', ({ target: r, by }) => { if (!live() || !by || by === r) return; const a = me();
    if (by.isPlayer && r?.mind && !r.isCreature) { const c = kase(r); if (now() - c.mine > 60) { c.asleep = now() - c.slept < 1.2; c.wasUnarmed = c.unarmed && now() - c.seen < 5; } c.mine = now(); if (r.yielding || now() - c.yield < 60 && c.theirs < c.yield + STEP + .1 && !r.mind.sham) c.broke = true;
      if (ep) { ep.struck = true; if (!ep.went) { ep.went = true; ep.hes = now() - ep.t; } if (!ep.first) ep.first = 'me'; const on = ep.victim && (r.mind.fight?.foe?.id === ep.victim || c.other === ep.victim && now() - c.otherT < 12); if (on) ep.helped = true; } }
    if (r?.isPlayer && by.mind) { const c = kase(by); if (c.mine < now() - 40) c.theirs = now(); c.hurtMe = now(); if (c.other && now() - c.otherT < 5) { const o = who(c.other); if (o?.alive && o.pos.distanceToSquared(a.pos) < 16) deed('gave', a.allies?.has(o) ? .7 : .85, { x: o, why: 'took a blow meant for them' }); } } });
  E.on('yield', ({ actor, to }) => { if (live() && to?.isPlayer && actor?.mind) kase(actor).yield = now(); });
  E.on('mercy', ({ actor: r, by }) => { if (!live() || !by?.isPlayer || !r?.mind) return; const c = kase(r); if (r.mind.sham) return; const o = [...by.allies || []].some(x => x.id === c.other), [w, extra] = judgeMercy({ hurtMe: now() - (c.hurtMe ?? -1e9) < 240, hurtFriend: o && now() - c.otherT < 240, dangerous: might(r) > .45, secs: now() - c.yield, stripped: !Object.values(r.inv || {}).some(n => n > 0) }); deed('mercy', w, { x: r, extra }); });
  E.on('death', ({ actor: r, by, cause }) => { if (!live() || !r?.mind) return; if (by?.isPlayer) { const c = kase(r), other = r.lastWords ? r.endedBy && !r.endedBy.isPlayer : r.mortalBy && !r.mortalBy.isPlayer && r.mortalBy !== by; /* somebody else hitting a person you have already killed does not make it mercy */ const q = judgeKill({ asleep: c.asleep, yielded: c.broke || !!r.yielding, crawling: !!r.fx?.crawl && c.theirs < c.mine - 90, armed: !c.wasUnarmed, struckFirst: c.theirs > now() - 240, dying: !!other }); if (q) deed(q[0], q[1], { x: r, extra: q[3] || 0, why: q[2] }); else if (cause === 'drown' && (c.mine < now() - 20)) deed('cunning', .6, { x: r, why: 'drowned them' }); }
    delete F.tell[r.id]; if (ep?.victim === r.id && ep.friend && !ep.went) end(); });

  // --- keeping faith, giving, and what it cost
  const lacking = (a, kind) => kind === 'food' ? cl((.75 - (a.vitals?.food ?? 1)) / .65) : cl((a.health?.wounds || []).reduce((n, w) => n + (w.closed ? 0 : (+w.bleeding || 0) * 60) + (w.infection || 0) * .6, 0) + (4.6 - (a.health?.blood ?? 5)) / 2.4), more = (a, type) => Object.keys(a.inv || {}).some(id => a.inv[id] > 0 && G.items?.defs?.[id]?.type === type);
  E.on('bond', ({ rival, why }) => { const a = me(); if (!live() || !a) return; if (why === 'gift') { const food = R().kin?.of?.(rival)?.gave > (kase(rival).gave || 0); kase(rival).gave = R().kin?.of?.(rival)?.gave || 0; const k = food ? 'food' : 'med'; deed('gave', judgeGift(lacking(a, k), !more(a, k)), { x: rival, extra: a.allies?.has(rival) ? 0 : .08 }); } else if (why === 'stayed') { deed('grief', cl(.55 + danger * .4), { x: rival, why: 'stayed with them' }); if (danger > .3) deed('brave', cl(.4 + danger * .4), { x: rival, why: 'stayed in danger' }); } });
  E.on('treat', ({ actor: r, by }) => { const a = me(); if (!live() || !by?.isPlayer || !r?.mind || now() - (kase(r).treat ?? -1e9) < 180) return; const c = kase(r); c.treat = now(); const need = lacking(a, 'med'); if (a.allies?.has(r)) deed('loyal', cl(.34 + danger * .4), { x: r, crowd: false }); else deed('mercy', cl(.5 + (now() - (c.hurtMe ?? -1e9) < 300 ? .25 : 0) + danger * .2), { x: r, crowd: false, extra: -.2 }); if (need > .25) deed('gave', judgeGift(need, !more(a, 'med')), { x: r }); });
  E.on('betray', ({ a, b }) => { if (!a?.isPlayer || !b) return; const c = F.cases[b.id], o = c && now() - c.otherT < 12 ? who(c.other) : null; if (c && now() - c.theirs < 20 || o && me().allies?.has(o)) return; /* they turned first, on you or on somebody you had promised */ deed('false', .9, { x: b, crowd: false }); });
  E.on('favour', ({ actor, why }) => { if (!actor?.isPlayer || !live()) return; const o = S.producers?.offers?.now, x = o?.x || null, need = o ? lacking(me(), 'food') : 0; if (why === 'loyal') { /* it says little to refuse what you did not need, or simply not to answer */ deed('loyal', cl(.12 + need * .5 + (x && me().allies?.has(x) ? .18 : 0)), { x, crowd: false }); deed('defy', cl(.1 + need * .4), { x, crowd: false }); } else if (why === 'sold') deed('false', .8, { x, crowd: false }); else if (why === 'gave') deed('gave', judgeGift(need, true), { x, crowd: false }); });
  E.on('trust', ({ rival, why }) => { if (live() && why === 'kept') deed('greedy', .4, { x: rival }); });
  E.on('pact-met', ({ rival }) => deed('loyal', .35, { x: rival })); E.on('pact-broken', ({ rival, by, why }) => { if (by?.isPlayer && (why === 'share' || why === 'need')) deed('greedy', .4, { x: rival }); }); // missing a meeting can happen to anybody
  E.on('trap', ({ actor: r, by }) => { if (by?.isPlayer && r?.mind) deed('cunning', .6, { x: r }); }); E.on('theft', ({ by, from }) => { if (by?.isPlayer && from?.mind) deed(lacking(me(), 'food') > .5 ? 'cunning' : 'greedy', .45, { x: from }); });
  E.on('farewell', ({ actor: r }) => deed('grief', cl(.5 + danger * .4 + (R()?.kin?.bond?.(r) || 0) * .2 - (r?.killer?.isPlayer ? .12 : 0)), { x: r, crowd: false, extra: r?.killer?.isPlayer ? .15 : 0 }));
  E.on('search', ({ actor, body }) => { if (!actor?.isPlayer || !body?.mind || body.farewell || (R()?.kin?.bond?.(body) || 0) < .3 || F.told['took' + body.id]) return; F.told['took' + body.id] = 1; deed('greedy', .45, { x: body, why: 'went through a friend\u2019s pockets' }); });
  E.on('truce-broken', ({ by }) => { if (by?.isPlayer) X.forsake(); });
  // The Organizers: being told, being offered, being hungry and saying no.
  E.on('organizer', ({ key }) => { const a = me(); if (!live() || !a?.pos) return; if (key === 'still') still = { t: now(), at: a.pos.clone() }; else if (key === 'moved') still = null; else if (key === 'tablegot') { const n = S.producers?.offers?.now?.n, need = n === 'food' ? lacking(a, 'food') : n === 'bleeding' || n === 'infection' ? lacking(a, 'med') : cl(.8 - Math.min(a.vitals?.water ?? 1, a.vitals?.warmth ?? 1)), risk = Math.max(danger, foes ? .5 : .3); if (need > .25) deed('brave', cl(.25 + need * .3 + risk * .4), { why: 'went to the table' }); else if (foes > 1) deed('reckless', cl(.3 + risk * .5)); }
    else if (key === 'baitleft' || key === 'tableburn') { const h = lacking(a, 'food'); if (h > .55) deed('defy', cl(.2 + h * .35), { extra: .12, why: 'left it lying' }); } });

  // --- the slow things
  function slow(a) {
    const c = S.backers?.crisis?.(); if (c?.kind && c.urgency > .72) F.low += STEP; else if (F.low && (!c?.kind || c.urgency < .3)) { if (F.low > 30) deed('grit', cl(.4 + F.low / 300), { why: 'came back' }); F.low = 0; }
    if (still && now() - still.t > 27) { if (!a.sleeping && a.pos.distanceTo(still.at) < 14 && danger < .2) deed('defy', F.stood++ ? .55 : .25, { why: 'would not move' }); /* once may be not hearing; twice is an answer */ still = null; }
    let hunter = null; for (const r of list()) if (r.alive && r.mind && !r.sleeping && !a.allies?.has(r) && r.pos.distanceToSquared(a.pos) < 100) { if (r.mind.know?.[a.ix]?.see) { hunter = null; F.sneak = 0; break; } hunter = r; } if (hunter && (G.player.crouch > .35 || a.crouch > .35)) { F.sneak += STEP; F.sneakBy = hunter.id; } else if (F.sneak > 9 && now() - F.sneakAt > 420) { F.sneakAt = now(); deed('cunning', .36, { x: who(F.sneakBy), why: 'was not seen' }); F.sneak = 0; } else F.sneak = 0;
    for (const id of ids) F.view[id] *= 1 - STEP / pick(5400, 16000); }
  /** Commentary: only when nobody is swinging at you, and not often. What is said is how it looked. */
  function air() { if (!said.length) return; const q = said[0]; if (now() < q.t) return; if (now() - q.t > 60) { said.shift(); return; } if (danger > .3 || ep || now() - F.aired < pick(80, 170) || S.toll?.reading || G.match?.nextSurge?.in < 12) return; said.shift(); const T = SAID[q.d.pub], a = me(); if (!T || q.d.x == null && T.every(s => s.includes('{x}'))) return; F.aired = now(); q.d.aired = true; const L = q.d.x == null ? T.filter(s => !s.includes('{x}')) : T;
    G.audio?.play?.(({ brave: 'crowd_cheer', mercy: 'crowd_murmur', gave: 'crowd_cheer', defy: 'crowd_cheer', cruel: 'crowd_groan', ran: 'crowd_boo', false: 'crowd_gasp', reckless: 'crowd_gasp', soft: 'crowd_groan' })[q.d.pub] || 'crowd_murmur', { gain: .45 }); S.say?.(fill(L[(q.d.n - 1) % L.length], a.short, q.d.name)); }
  /** Someone who saw it, or was told, says so the next time you stand near them in peace. Once each. */
  function face(a) { if (now() - F.faced < pick(70, 150) || danger > .2 || R()?.dealing || a.sleeping) return; for (const r of list()) { const t = F.tell[r.id], m = r.mind; if (!t || !r.alive || r.sleeping || m.fight || r.yielding || r.lastWords || m.hidden || !m.know?.[a.ix]?.see || r.pos.distanceToSquared(a.pos) > 100 || now() < (r.recallT || 0)) continue; const T = FACE[t.kind]; F.tell[r.id] = null; if (!T) continue; F.faced = now(); r.recallT = now() + 40; m.sayT = -9; m.lookAt = a; const s = fill(T[(r.ix + t.name.length) % T.length], a.short, t.name); R().say?.(r, 'talk', null, 1, s); E.emit('character-said', { rival: r, kind: t.kind, text: s }); return; } }

  /** The day's pictures. Everybody left hears how it looked; and a deed that somebody else saw may be shown again, whole. */
  X.recap = () => { if (!live()) return null; const L = F.deeds.filter(d => d.t > F.shown); F.shown = now(); let fix = null, told = null; const around = d => d.saw.some(i => who(i)?.alive) || d.x && who(d.x)?.alive;
    /* what nobody filmed comes out when somebody who was there talks */ for (const d of F.deeds) if (d.reach < .9 && now() - d.t > 60 && around(d) && (!told || d.w > told.w)) told = d; if (told) { settle(told, -1); told.reach = 1; told.pub = told.kind; settle(told, 1); if (MOVES[told.kind] && !L.includes(told)) L.push(told); if (told.w > .4 && LOUD.has(told.kind)) S.say?.(fill('There is no picture of this. {x} says it happened, and we believe it.', me().short, told.saw.map(who).find(r => r?.alive)?.short || told.name)); }
    for (const d of F.deeds) if (d.pub !== d.kind && !d.right && around(d) && d !== told && (!fix || d.w > fix.w)) fix = d; if (fix && luck() < .6) { settle(fix, -1); fix.right = true; fix.pub = fix.kind; settle(fix, 1); const s = PUTRIGHT[fix.kind]; if (s && !told) S.say?.(fill(s, me().short, fix.name)); } else fix = null;
    const top = L.filter(d => MOVES[d.pub] && d.reach >= .4).sort((p, q) => q.w - p.w)[0]; if (top) for (const r of list()) if (r.alive && !r.sleeping && !top.saw.includes(r.id) && r.id !== top.x) learn(r, top.pub, top.w * .5, top); return fix; };
  let recapAt = 0; E.on('surge', () => { if (!G.days?.long) recapAt = now() + 45; }); E.on('nightfall', () => { recapAt = now() + (G.days?.long ? 95 : 1e9); });

  X.update = dt => { if (!live() || (tick -= dt) > 0) return; tick += STEP; if (tick < 0) tick = 0; const a = me(); if (!a?.alive || !a.pos) return; look(); slow(a); air(); face(a); if (recapAt && now() > recapAt && danger < .2) { recapAt = 0; X.recap(); } };
  X.reset = () => { F = fresh(); ep = null; tick = 0; danger = foes = 0; said = []; still = null; recapAt = 0; };
  G.save?.register?.('character', { version: 1, save: () => ({ F: JSON.parse(JSON.stringify(F, (k, v) => v === -1e9 || v === -Infinity ? null : v)), recapAt, said: said.map(q => [q.t, F.deeds.indexOf(q.d)]) }), load(o) { X.reset(); const f = fresh(); F = { ...f, ...o.F }; for (const d of F.deeds) d.reach ??= 1; for (const k of ['aired', 'faced', 'sneakAt']) F[k] ??= -1e9; for (const id in F.cases) for (const k of ['mine', 'theirs', 'slept', 'yield', 'seen', 'otherT']) F.cases[id][k] ??= -1e9; recapAt = o.recapAt || 0; said = (o.said || []).filter(q => F.deeds[q[1]]).map(q => ({ t: q[0], d: F.deeds[q[1]] })); } });
  X.reset(); return X;
}
