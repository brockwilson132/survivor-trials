// Who is on your side when you are dying. Three days of being watched leave a feeling in each sponsor: what you showed and how you treated
// people in training, what the high room could not forget, and how you spoke in the interview. During the match that feeling decides whether
// anybody answers, how close to death you get first, how good the help is, and what the note says. This file only reads the other systems.
import { SPONSORS } from './show-sponsors.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ids = SPONSORS.map(s => s.id), each = f => Object.fromEntries(ids.map(id => [id, f(id)]));
/** What each kind of dying calls for, from the least a sponsor can get away with to the most they would give. */
export const RESCUE = {
  bleeding: [['cloth'], ['bandage'], ['suture', 'bandage', 'painkiller']], infection: [['antiseptic'], ['antibiotic'], ['antibiotic', 'antiseptic', 'painkiller']], venom: [['painkiller'], ['antivenom'], ['antivenom', 'painkiller']],
  cold: [['tinder', 'lighter'], ['blanket', 'lighter'], ['jacket', 'thermals', 'lighter']], thirst: [['apple'], ['bottle'], ['bottle', 'filter']], hunger: [['nuts'], ['can'], ['can', 'ration', 'apple']], weak: [['apple'], ['can', 'painkiller'], ['can', 'bottle', 'painkiller']] };
/** How much of each is a sponsor's own business. They will step outside it only for somebody they care about. */
export const TRADE = { halvexa: { bleeding: 1, infection: 1, venom: 1, weak: .8, cold: .4, thirst: .4, hunger: .2 }, tarnfell: { cold: 1, thirst: 1, hunger: .5, bleeding: .5, weak: .4, infection: .3, venom: .3 }, glasshour: { hunger: 1, thirst: .7, weak: .9, cold: .6, bleeding: .4, infection: .3, venom: .3 }, punterra: { bleeding: .6, weak: .6, infection: .4, venom: .4, cold: .4, thirst: .3, hunger: .3 } };
const LIMB = /^(arm|hand|leg|foot)/;
/** How close somebody is to dying, 0..1, and of what. One in ten of a second's work, no allocation: the answer is written into out. */
export function crisis(a, out = {}, starve = 1080) { // starve: seconds a body lasts on nothing
  const h = a.health || {}, v = a.vitals || {}, blood = h.blood ?? 5; let k = null, u = 0, loss = 0, inf = 0, worst = null; const t = (n, x) => { if (x > u) { u = x; k = n; } };
  for (const w of h.wounds || []) { const f = w.closed ? 0 : +w.bleeding || 0; loss += f; if (f > (worst?.bleeding || .0004)) worst = w; if (w.infection > inf) inf = w.infection; }
  if (loss > .0012) { const left = (blood - 2) / loss; t('bleeding', cl(1.12 - left / 330) * cl((4.8 - blood) / .7)); if (blood < 3.5) t('bleeding', cl((4.1 - blood) / 1.4)); } else if (blood < 3.1) t('weak', cl((3.75 - blood) / 1.25));
  if (inf > .5) t('infection', cl(.45 + (inf - .5) * 1.15)); if (v.venom > .15) t('venom', cl(.4 + v.venom * .8)); if ((v.warmth ?? 1) < .2) t('cold', cl(.5 + (.2 - v.warmth) * 2 + (a._cold || 0) / 140)); if ((v.water ?? 1) < .05) t('thirst', cl(.45 + (.05 - v.water) + (a._dry || 0) / 700)); if ((v.food ?? 1) < .04) t('hunger', cl(.45 + (.04 - v.food) + (a._starve || 0) / starve * .72)); // an empty stomach is not dying yet; a long one is
  out.kind = k; out.urgency = u; out.wound = worst; return out;
}
/** How near death a sponsor lets you come before answering. The devoted cannot watch; the lukewarm wait until it is nearly over; below LEAST nobody answers. */
export const LEAST = .40, waitFor = r => r < LEAST ? Infinity : cl(1 - (r - LEAST) * 1.35, .52, 1);
/** What goes in the tin. level 0 grudging, 1 fair, 2 devoted. */
export function pack(kind, level, wound, defs = {}) { const L = [...(RESCUE[kind] || RESCUE.weak)[level]]; if (kind === 'bleeding' && level > 0 && wound && LIMB.test(wound.part) && wound.bleeding > .004) L.unshift('tourniquet'); const have = L.filter(i => defs[i]); return have.length ? have.slice(0, 3) : ['bandage']; }

const PLACE = { bow: 'the bows', blade: 'the blades', climb: 'the wall', snare: 'the snares', fire: 'the fires', aid: 'first aid' };
const DEED = { bow: 'that shot', blade: 'you and those blades', throw: 'that throw', heavy: 'how hard you hit', climb: 'how high you went', snare: 'that snare', fire: 'the fire you made', aid: 'your hands, how steady they were', hook: 'what you did with the hook', valve: 'you, turning that wheel', breath: 'how long you stayed under', tank: 'what you did at the tank', balance: 'you, standing up there', refuse: 'how you stood there and gave them nothing', provoke: 'their faces when you hit the glass', leap: 'that jump' };
const SPOKE = { honest: 'You told the truth in that interview.', warm: 'You were kind when you could have been clever.', funny: 'You made the whole country laugh.', defiant: 'You said you would not lie down.', humble: 'You asked for nothing in that interview.', boastful: 'You said you were the best of them.', cold: 'You frightened people in that interview.' };
const DO = { bleeding: 'Tie it tight. Then move.', infection: 'Take all of it.', venom: 'Now. Do not wait.', cold: 'Get dry. Do not sleep yet.', thirst: 'Small sips.', hunger: 'Eat slowly.', weak: 'Eat. Then get up.' };
const NUMBER = { 9: 'Nine', 10: 'Ten', 11: 'Eleven', 12: 'Twelve' };
/** Which part of the days before is going on. */
const partOf = s => s === 'interview' ? 'talk' : s === 'trial' || s === 'after' || s === 'wait' || s === 'scores' ? 'trial' : s ? 'train' : null;

export function createBackers(G, S) {
  const E = G.events, me = () => G.player?.actor, live = () => G.state === 'play' && !G.match?.locked, C = {}; let F, tick, quiet, alone, told, waited;
  const pick = (a, b) => G.days?.pick ? G.days.pick(a, b) : a;
  const limit = () => G.survival?.pace?.starve || 1080;
  const fresh = () => ({ warm: 0, nerve: 0, crowd: 0, said: each(() => 0), live: each(() => 0), debt: each(() => 0), memory: [], ready: false, felt: null, sent: 0, last: -1e9, broken: null, used: [], called: false, best: null, moment: null });
  const B = { crisis: () => crisis(me() || {}, C, limit()), get feelings() { return settle(); }, get sent() { return F.sent; } };
  const recall = (part, w, text, who) => { F.memory.push({ part, w, text, who: who || null }); };

  // --- watching the days before, and the match itself
  E.on('trust', ({ rival, delta, why }) => { if (partOf(S.pre?.stage) !== 'train' || !delta) return; F.ready = false; F.warm = cl(F.warm + delta * .9, -1, 1); const n = rival?.short || rival?.name; if (!n) return; if (why === 'trained together') recall('train', .8, `You trained beside ${n} when nobody made you.`, 'halvexa'); else if (why === 'contest' && delta > .06) recall('train', .7, `You and ${n} at practice. We watched that twice.`, 'punterra'); else if (why === 'stood up' && delta > 0) { F.nerve += .25; recall('train', .75, `${n} tried to make you small. It did not work.`, 'glasshour'); } else if (why === 'pact') recall('train', .6, `You shook hands with ${n} and meant it.`, 'glasshour'); });
  E.on('favour', ({ actor, delta }) => { if (!actor?.isPlayer) return; const p = partOf(S.pre?.stage); if (!p) return; F.ready = false; if (p === 'talk') F.crowd += delta; else if (p === 'train' && delta > 0) F.nerve += delta * .03; });
  E.on('interview', ({ quote }) => { const q = (String(quote || '').match(/^[^.!?]{8,58}[.!?]?/) || [''])[0].trim(), whole = q.length === String(quote || '').trim().length || /[.!?]$/.test(q); if (q && whole) F.quote = `\u201c${q}\u201d We still talk about that.`; });
  E.on('pre', ({ stage }) => { if (stage === 'interview') { F.called = true; F.ready = false; } });
  E.on('vow-broken', ({ actor }) => { if (actor?.isPlayer) F.broken = 'They remember what you promised.'; }); E.on('betray', ({ a }) => { if (a?.isPlayer) F.broken = 'They saw what you did to your friend.'; });
  /** show.js passes on every point a sponsor gives, so a feeling can follow it. */
  B.note = (a, id, points, why) => { if (!a?.isPlayer) return; if (S.pre?.stage === 'interview') { F.said[id] += points; F.ready = false; } else if (live()) F.live[id] = cl(F.live[id] + points / pick(55, 110), -.8, 1); };

  /** The truce was broken: all of them step back at once. */
  B.forsake = () => { for (const id of ids) F.live[id] = -.8; S.character?.forsake(); F.ready = false; };

  /** The three days, as each sponsor took them: -1..1 for training, trial and talk. Worked out once, when it is first needed. */
  function settle() {
    if (F.ready && F.felt) return F.felt; const a = me() || {}, best = S.hall?.best || {}, held = S.holding ? .45 : 1, m = S.trial?.read?.(a), spoke = Object.values(F.said).some(v => v), trained = Object.values(best).some(v => v > 0);
    F.felt = each(id => { const s = SPONSORS.find(x => x.id === id), L = s.likes; let show = 0; for (const k in PLACE) { const q = trained ? (best[k] || 0) / 100 * held : .35 * (a.skill?.[{ bow: 'ranged', blade: 'melee', climb: 'climb', snare: 'snare', fire: 'fire', aid: 'medic' }[k]] ?? .3); show += q * (L[k === 'aid' ? 'aid' : k] || 0); }
      const people = { halvexa: F.warm * .9, glasshour: Math.abs(F.warm) * .4 + F.nerve * .6, tarnfell: F.warm * .35 + F.nerve * .2, punterra: F.nerve * .7 - F.warm * .15 }[id], train = cl(show / 1.5 - .25 + people, -1, 1);
      const own = m ? { tarnfell: m.cost, punterra: m.threat, halvexa: m.command, glasshour: m.surprise }[id] : .4, trial = m ? cl(a.score ? (a.score - 6.5) / 5.5 * .62 + (own - .42) * .9 + (m.pull - .4) * .5 : (own - .42) * 1.3 + (m.pull - .4) * 1.1, -1, 1) : 0, /* the number the whole country saw, then what this one cares about */ talk = spoke || F.crowd ? cl((F.said[id] / 14 + F.crowd / 32 - .8) * .8, -1, 1) : F.called ? -.1 : .2; /* a skipped interview is a small shrug, a quick start a fair chance; .8 is what a polite, forgettable interview adds up to */ return { train, trial, talk }; });
    const top = Object.entries(best).filter(e => PLACE[e[0]]).sort((x, y) => y[1] - x[1])[0]; F.best = top && top[1] > 55 && !S.holding ? top : null; F.moment = S.trial?.moment?.(a) || null; F.ready = true; return F.felt; }
  /** 0..1: how much this sponsor wants you alive right now. .40 is the least that sends anything. */
  B.regard = id => { const f = settle()[id], crowd = ((S.favour?.() ?? 50) - 50) / 100; return cl(.44 + f.train * .16 + f.trial * .19 + f.talk * .22 + F.live[id] * .16 + (S.character?.lean(id) || 0) + crowd * .26 - F.debt[id], 0, 1); };
  /** The sponsor most likely to answer this kind of trouble, and how willing they are. */
  B.who = kind => { let b = null, bv = -1; for (const s of SPONSORS) { const v = B.regard(s.id) - (1 - (TRADE[s.id][kind] ?? .3)) * .12; if (v > bv) { bv = v; b = s; } } /* a tin is dear: one sponsor pays more easily when the others are fond of you too, and has to think when nobody else will touch you */ let rest = 0; for (const x of SPONSORS) if (x !== b) rest += B.regard(x.id) / (SPONSORS.length - 1); return { sponsor: b, will: bv + cl((rest - .5) * .22, -.06, .06) }; };

  /** What the note says: something they really saw, then what to do. */
  function note(s, kind, will) {
    if (will < .47) { const cold = S.character?.note(s.id, true, F.used); if (cold) F.used.push(cold.text); if (cold) return { from: s, lines: [cold.text, DO[kind]] }; } if (will < .47) return { from: s, lines: [s.id === 'punterra' ? 'We have money on you until dark.' : 'This is all we could agree on.', DO[kind]] }; const f = settle()[s.id], L = F.memory.filter(m => m.part === 'train').map(m => ({ ...m, w: m.w * (m.who === s.id ? 1.3 : .7) + f.train * .4 })), best = F.best; if (best) L.push({ w: best[1] / 130 + f.train * .4, text: `We saw you at ${PLACE[best[0]]}.` });
    const mo = F.moment; if (mo && DEED[mo.kind]) L.push({ w: .35 + mo.w * .5 + f.trial * .6, text: `They still talk about ${DEED[mo.kind]}.` }); if (me()?.score >= 9) L.push({ w: .55 + f.trial * .7, text: `${NUMBER[me().score]} out of twelve. We were not surprised.` }); const said = (S.social?.said || []).filter(x => SPOKE[x.top]), top = said.length ? said.map(x => [said.filter(y => y.top === x.top).length, x.top]).sort((a, b) => b[0] - a[0])[0][1] : null, vow = (S.social?.vows || []).find(v => !v.broken && v.kind === 'win'); if (top) L.push({ w: .45 + f.talk * .8, text: SPOKE[top] }); if (F.quote) L.push({ w: .6 + f.talk * .8, text: F.quote }); if (vow) L.push({ w: .6 + f.talk * .8, text: 'You promised you would come home.' });
    const did = S.character?.note(s.id, false, F.used); if (did) L.push({ w: .75 + did.w * .8, text: did.text }); // what you did out there comes before what you said in there
    for (const x of L) if (F.used.includes(x.text)) x.w -= 2; L.sort((a, b) => b.w - a.w); const text = L[0]?.w > -.5 ? L[0].text : 'Somebody out here wants you to live.'; F.used.push(text); return { from: s, lines: [text, DO[kind]] }; }
  /** Send help now, whoever has to pay for it. */
  B.send = (kind, s, will, wound) => { const a = me(), level = will > .66 ? 2 : will > .47 ? 1 : 0, items = S.mentor?.fit(pack(kind, level, wound, G.items?.defs), level) || pack(kind, level, wound, G.items?.defs), N = note(s, kind, will); if (level && S.character?.shares(s.id)) { items.push(items[0]); N.lines[1] = 'Enough for two. Share.'; } const d = S.gift(a, s, items, N); if (!d) return null; F.sent++; F.last = G.time; F.debt[s.id] += .15; for (const id of ids) if (id !== s.id) F.debt[id] += .05; d.level = level; d.crisis = kind; return d; };

  /** The coach asks for something while nobody is dying. The fondest sponsor pays, and it counts like any other help. Null when nobody is fond enough, false when it cannot be sent just now. */
  B.favour = (items, lines) => { let b = SPONSORS[0]; for (const s of SPONSORS) if (B.regard(s.id) > B.regard(b.id)) b = s; if (B.regard(b.id) < LEAST) return null; const d = S.gift(me(), b, items, { from: b, lines: lines(b) }); if (!d) return false; F.debt[b.id] += .15; return d; };

  B.update = dt => { if (!live() || (tick -= dt) > 0) return; const step = .4 - tick; tick = .4; const a = me(); if (!a?.alive) return; for (const id of ids) F.debt[id] = Math.max(0, F.debt[id] - step / pick(9000, 16000)); // it takes a day or so for people to dig into their pockets again
    if (!told && G.match.clock > 20) { told = true; let b = SPONSORS[0]; for (const s of SPONSORS) if (B.regard(s.id) > B.regard(b.id)) b = s; const r = B.regard(b.id), spoke = r >= LEAST && settle()[b.id].talk > .25; G.ui?.toast?.(spoke ? `${b.name} liked your interview and is ready to help` : r > .66 ? b.name + ' wants you alive' : r >= LEAST ? b.name + ' is watching you' : 'No sponsor is behind you', { icon: r >= LEAST ? b.icon : 'no', col: r >= LEAST ? '#' + b.color.toString(16).padStart(6, '0') : '#a9b3a4', seconds: 5 }); }
    if (G.match.clock < 60) return; crisis(a, C, limit()); if (!C.kind || C.urgency < .5) { waited = 0; return; } if (G.time < F.last + (C.urgency > .85 ? pick(110, 240) : pick(200, 480)) || S.giftNear?.()) return; const w = B.who(C.kind);
    if (C.urgency >= waitFor(w.will)) { waited += step; if (waited > (w.will > .66 ? .5 : 3)) { waited = 0; B.send(C.kind, w.sponsor, w.will, C.wound); } return; }
    if (C.urgency > .82 && w.will < LEAST && G.time > quiet) { alone += step; if (alone > 6) { alone = 0; quiet = G.time + 600; G.audio?.play?.('crowd_murmur', { gain: .7 }); G.ui?.toast?.(S.character?.alone() || F.broken || (F.sent ? 'They have nothing left to send' : 'Nobody is sending help'), { icon: 'no', col: '#e2503a', seconds: 5 }); } } };
  B.reset = () => { F = fresh(); tick = 0; quiet = 0; alone = 0; told = false; waited = 0; if (S.social) S.social.wait = -1e9; /* the crowd's hat in show-social.js is folded into this */ };
  // Feelings are settled before the doors open, so they are saved as they stand: what caused them is gone after a load. So are gifts still out there.
  G.save?.register('backers', { version: 1, save: () => { settle(); return { F: JSON.parse(JSON.stringify(F)), told, quiet }; }, load: o => { F = { ...fresh(), ...o.F, ready: true }; told = !!o.told; quiet = o.quiet || 0; if (S.social) S.social.wait = -1e9; } });
  G.save?.register('gifts', { version: 1, save: io => S.drums.filter(d => d.gift && d.state !== 'open').map(d => ({ to: io.ref(d.actor), by: d.sponsor.id, items: [...d.items], lines: d.note.lines, at: io.v(d.line) })), load: (l, io) => { for (const o of l || []) { const a = io.actor(o.to), s = SPONSORS.find(x => x.id === o.by) || S.home?.giver(o.by); if (a && s) S.giftBack(a, s, o.items, { from: s, lines: o.lines }, o.at, io); } } });
  B.reset(); return B;
}
