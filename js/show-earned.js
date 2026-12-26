// What the days before the match brought you, in plain words: a short note right after your score, your outfit and the interview, and a board
// in the last room with all of it. Everything on it is looked up from what the arena will use. How people judge your courage and character is not on it.
import { C, Panel, icon, text, box, oddsText, FONT } from './ui-draw.js';
import { SPONSORS } from './show-sponsors.js';
import { LAUNCH } from './show-facility.js';
const TOP = 7, names = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
export function createEarned(G, S) {
  const E = G.events, me = () => G.player?.actor, X = () => S.social, panel = new Panel(G, 1.9, 1.42, 1200, draw, { mips: true, interactive: false }); let F; const fresh = () => ({ aired: null, wore: null, talk: null, dress: 0 });
  F = fresh(); const A = { panel, get facts() { return F; } }, note = (s, ic, col) => G.ui?.toast(s, { icon: ic, col, seconds: 5.5 });
  // What a drum costs somebody the crowd likes this much, compared with before. The same rule as X.price in show-social.js.
  const fee = f => 1.28 - f / 180, saves = (now, was) => Math.round(100 * (1 - fee(now) / fee(was))), gifts = p => p > 0 ? `Gifts cost you ${p}% less` : p < 0 ? `Gifts cost you ${-p}% more` : 'Gifts cost the same';
  const best = m => { let b = null, v = 1.5; for (const s of SPONSORS) if ((m?.[s.id] || 0) > v) { v = m[s.id]; b = s; } return b; };
  const free = () => S.earned ? 'One free drum: hold X out there' : `Only the top ${TOP} get a free drum`;
  E.on('aired', ({ actor, from, to }) => { if (!actor?.isPlayer) return; F.aired = { from, to }; if (S.pre?.stage === 'scores') note(`Odds ${oddsText(from)} to ${oddsText(to)}. ${S.earned ? 'You earned a free drum' : 'No free drum this time'}`, S.earned ? 'drum' : 'chip'); });
  E.on('dressed', ({ outfit: o, was }) => { const now = X().favour(me()); F.wore = { name: o.name || 'Home colors', p: saves(now, was), by: best(o.sponsors), wary: (o.wary || 0) >= .1, cold: (o.rivals || 0) <= -.05, warm: (o.rivals || 0) > 0 }; F.dress = now - was; note(worn(F.wore)[0], 'person'); });
  E.on('interview', ({ favour, by }) => { const now = X().favour(me()), was = now - (favour - F.dress), sum = S.scenes.live?.last?.sum || S.scenes.live?.sum; F.talk = { p: saves(now, was), by: best(sum?.by), word: sum?.word || '' }; note('The interview is over. ' + gifts(F.talk.p), 'heart'); });
  const worn = w => [`${w.name}. ${gifts(w.p)}`, w.wary ? 'Others are more careful around you' : w.cold ? 'Some of the others like you less for it' : w.warm ? 'The others like you more for it' : w.by ? `${w.by.name} liked it best` : ''];
  /** Who will matter once the doors open. */
  A.people = () => { G.rivals?.pact?.sore?.(); const L = (G.rivals?.list || []).filter(r => r.alive !== false), x = X(), plans = x.plans.map(p => p.rival), hunt = L.filter(r => r.mind?.vendetta === 'hunt'), shy = L.filter(r => r.mind?.vendetta === 'avoid'), like = L.filter(r => !plans.includes(r) && !r.mind?.vendetta && x.trust(r) >= .35).sort((a, b) => x.trust(b) - x.trust(a)); return { plans: x.plans, hunt, shy, like }; };
  /** The rows of the board: icon, heading, what it brought, and a second line. */
  A.rows = () => { const a = me(), R = [], tr = S.hall.learn.list(), P = A.people(), short = l => names(l.slice(0, 3).map(r => r.short));
    R.push(['fist', 'Training', tr.length ? (t => t[0].toUpperCase() + t.slice(1))(tr.slice(0, 3).join(', ')) : 'No bar filled', '', !!tr.length]);
    if (a?.score) R.push(['first', `Score ${a.score} of 12`, F.aired ? `Odds ${oddsText(F.aired.from)} to ${oddsText(F.aired.to)}` : `Place ${a.place} of 24`, free(), !!S.earned]);
    if (F.wore) R.push(['person', 'Outfit', ...worn(F.wore), F.wore.p > 0]); if (F.talk) R.push(['heart', 'Interview', gifts(F.talk.p), F.talk.by ? `${F.talk.by.name} liked you best` : '', F.talk.p > 0]);
    const good = P.plans.map(p => p.rival.short + (p.meet?.name ? ' waits at ' + p.meet.name : ' is with you')); if (!good.length && P.like.length) good.push(short(P.like) + (P.like.length > 1 ? ' trust you' : ' trusts you')); const bad = P.hunt.length ? short(P.hunt) + ' will come for you' : P.shy.length ? short(P.shy) + ' will keep away from you' : ''; R.push(['ally', 'People', good[0] || bad || 'You go in alone', good[0] ? good[1] || bad : '', !!good.length]); return R; };
  function draw(c, w, h) { box(c, 0, 0, w, h, 40, C.ink + 'f2', C.line, 5); text(c, 'What you bring', 50, 74, 62, C.amber, 'left', 800, FONT, 700); A.rows().slice(0, 5).forEach(([ic, head, one, two, good], i) => { const y = 128 + i * 150; box(c, 36, y, w - 72, 136, 22, C.raise); icon(c, ic, 104, y + 68, 78, good ? C.moss : C.dim); text(c, head, 176, y + 68, 46, C.bone, 'left', 800, FONT, 290); text(c, one, 490, y + (two ? 44 : 68), 42, C.bone, 'left', 700, FONT, w - 560); if (two) text(c, two, 490, y + 96, 36, C.dim, 'left', 600, FONT, w - 560); }); }
  E.on('pre', ({ stage }) => { if (stage === 'arrival') F = fresh(); if (stage !== 'launch') { panel.show(false); return; } panel.mesh.position.set(LAUNCH.x - 2.22, 1.72, -.5); panel.mesh.rotation.set(0, Math.atan2(LAUNCH.stand.pos.x - LAUNCH.x + 2.22, LAUNCH.stand.pos.z + .5), 0); panel.show().redraw(); });
  A.update = () => { if (panel.mesh.visible) panel.update(); }; A.reset = () => { F = fresh(); panel.show(false); };
  return A;
}
