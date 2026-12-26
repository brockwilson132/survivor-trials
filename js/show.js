// The television side of the match: practice, showcase, betting, sponsors, producers and the board on every screen.
import * as THREE from 'three';
import { SPONSORS, cost, choose, bleeding } from './show-sponsors.js';
import { shown } from './show-odds.js';
import { createMarket } from './show-market.js';
import { createBackers } from './show-backers.js';
import { createDrums } from './show-drums.js';
import { createProducers } from './show-producers.js';
import { createPractice, STATIONS } from './show-practice.js';
import { createEarned } from './show-earned.js';
import { createBoard } from './show-board.js';
import { COUNT } from './rivals-roster.js';
import { createHome } from './show-home.js';
import { createVoice } from './voice.js';
import { createEars } from './voice-ears.js';
import { createSocial } from './show-social.js';
import { createTalk } from './show-talk.js';
import { createRooms } from './show-rooms.js';
import { createCoach } from './show-coach.js';
import { createHolo } from './show-holo.js';
import { createScreens } from './show-screens.js';
import { createTrial } from './show-trial.js';
import { createMirror } from './show-mirror.js';
import { createScenes } from './show-scenes.js';
import { createPre } from './show-pre.js';
import { createToll } from './show-toll.js';
import { createDraw } from './show-draw.js';
import { createAfter } from './show-after.js';
import { createRelease } from './show-release.js';
import { createAsk } from './show-ask.js';
import { createRulings } from './show-rulings.js';
import { createCharacter } from './show-character.js';
import { createCameras } from './show-cameras.js';
import { createMentor } from './show-mentor.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty', 'Twenty-one', 'Twenty-two', 'Twenty-three'];
export function create(G) {
  const board = createBoard(G), S = { sponsors: SPONSORS, board: board.texture, screen: board, STATIONS, earned: 0, watched: 0, intel: null }, E = G.events, shots = [], mercy = [], v = new THREE.Vector3(), prev = new THREE.Vector3(); let money = new Map(), oT = 0, bT = 0, sT = 0, noted = false, tries = 0;
  const live = () => G.state === 'play' && !G.match?.locked, all = () => G.match?.actors || [], me = () => G.player?.actor, by = id => SPONSORS.find(s => s.id === id || s.kind === id) || SPONSORS[0], nm = a => a?.isPlayer ? 'You' : a?.name || 'Someone';
  const drums = createDrums(G, opened), prod = createProducers(G), hall = S.hall = createPractice(G, S); S.drums = drums.list; S.boxes = drums.boxes; S.producers = prod;
  S.asked = new Set(); S.holding = false; S.voice = createVoice(G); S.social = createSocial(G, S); S.gains = createEarned(G, S); S.talk = createTalk(G, S); S.ears = createEars(G, S.voice); S.ears.add(() => S.talk.hands()); S.ears.add(() => S.mentor?.facing ? null : S.mirror.hands()); S.ears.add(() => S.mentor?.hands()); S.ears.add(() => G.rivals?.free?.hands?.()); S.rooms = createRooms(G); S.holo = createHolo(G); S.screens = createScreens(G); S.trial = createTrial(G, S); S.coach = createCoach(G, S); S.mirror = createMirror(G, S); S.scenes = createScenes(G, S); S.pre = createPre(G, S); S.backers = createBackers(G, S);
  const say = S.say = (text, urgent) => { G.ui?.subtitle?.('Announcer', text, { col: '#b08bd6', urgent }); G.audio?.play('announcer', { gain: .8 }); };

  S.toll = createToll(G, S); S.rulings = createRulings(G, S); S.draw = createDraw(G, S); S.home = createHome(G, S); S.after = createAfter(G, S); S.release = createRelease(G, S); S.ask = createAsk(G, S); S.mentor = createMentor(G, S); S.character = createCharacter(G, S); S.cameras = createCameras(G, S);
  const book = S.book = createMarket(G, S); // what the public knows, and the odds it makes of it
  // --- odds
  S.odds = a => a?.odds ?? 20; S.shown = shown;
  const market = S.market = k => { const moved = book.settle(k); for (const a of moved) E.emit('odds', { actor: a }); return moved; };

  // --- sponsors
  const purse = a => { let m = money.get(a); if (!m) money.set(a, m = Object.fromEntries(SPONSORS.map(s => [s.id, 0]))); return m; };
  /** Credit someone with a sponsor. points about 1 is noticed, 10 is a talking point. */
  S.score = (a, sponsor, points, why) => { if (!a || a.alive === false || !points) return 0; const s = typeof sponsor === 'string' ? by(sponsor) : sponsor || SPONSORS[0], m = purse(a); m[s.id] = Math.max(0, m[s.id] + points); S.backers.note(a, s.id, points, why); if (points > 4) a.lastWhy = why; return m[s.id]; };
  S.interest = (a, id) => purse(a)[by(id).id]; const fee = (a, s, n) => cost(a, s, n) * S.social.price(a, s) * S.rulings.fee(); S.cost = (a, id) => fee(a, by(id), G.match?.surge || 0); S.favour = a => S.social.favour(a || me());
  /** Something happened that sponsors have opinions about: kind is one of the likes in show-sponsors.js. */
  S.credit = (a, kind, pts, why) => { for (const s of SPONSORS) if (s.likes[kind]) S.score(a, s, pts * s.likes[kind], why); };
  /** Pay for a drum now, whatever it costs. Returns it, or null if the lines are full. */
  S.send = (a, sponsor, o = {}) => { const s = typeof sponsor === 'string' ? by(sponsor) : sponsor || favourite(a), tier = o.tier ?? 1 + ((a.odds || 20) < 9 ? 1 : 0) + ((G.match?.surge || 0) > 1 ? 1 : 0), items = o.items || choose(G, a, s, tier), d = drums.send(a, s, items, { intel: !!s.intel }); if (!d) return null; S.rulings.sent(d); a.gifts = (a.gifts || 0) + 1; d.open = who => drums.open(d, who); d.cut = who => drums.cut(d, who); d.hit = (n, who) => drums.hit(d, n, who); d.reroute = (who, pos) => drums.reroute(d, who, pos); if (a.isPlayer) G.ui?.toast(s.name + ' sent you a drum', { icon: s.icon, col: '#' + s.color.toString(16).padStart(6, '0'), seconds: 5 }); return d; };
  /** For saving: what each sponsor has put by for whom. */ S.core = { save: io => ({ money: [...money].filter(([a]) => !a.isCreature).map(([a, m]) => [io.ref(a), { ...m }]), earned: S.earned, noted }), load(d, io) { money = new Map(d.money.map(([a, m]) => [io.actor(a), m]).filter(x => x[0])); S.earned = d.earned; noted = d.noted; } };
  /** Help for someone who is dying: a small tin under a parachute, straight to them, with a note. show-backers.js decides when. */
  S.gift = (a, s, items, note) => { const d = drums.gift(a, s, items, note); if (!d) return null; a.gifts = (a.gifts || 0) + 1; d.open = who => drums.open(d, who); G.ui?.toast(s.name + ' sent you something', { icon: s.icon, col: '#' + s.color.toString(16).padStart(6, '0'), seconds: 5 }); return d; };
  S.giftBack = (a, s, items, note, at, io) => { const d = drums.gift(a, s, items, note); if (!d) return null; io.to(d.line, at); d.floor = d.line.y + .11; d.pos.copy(d.line).setY(d.floor); d.state = 'down'; d.fold = .1; d.open = who => drums.open(d, who); return d; }; // one that had already landed when the game was saved
  S.giftNear = () => { const p = me()?.pos; return !!p && drums.list.some(d => d.gift && d.actor.isPlayer && d.state !== 'open' && d.pos.distanceToSquared(p) < 900); };
  /** Every sponsor walks away from somebody. They can be won back, slowly. */
  S.forsake = a => { const m = purse(a); for (const k in m) m[k] = 0; if (a.isPlayer) S.backers.forsake(); };
  const favourite = a => { const m = purse(a); return SPONSORS.reduce((b, s) => m[s.id] > m[b.id] ? s : b, SPONSORS[0]); };
  function pay() { // once a second: anyone whose support has passed the price gets a drum, two at a time over the whole map
    const flying = drums.list.reduce((n, d) => n + (d.state === 'travel' || d.state === 'lower'), 0); if (flying >= 2 || G.match.clock < 75) return; const L = all(), off = G.time | 0; for (let i = 0; i < L.length; i++) { const a = L[(i + off) % L.length]; if (!a.alive || a.isPlayer || G.time < (a.nextGift || 0)) continue; /* yours is kept back until you need it: show-backers.js */ const m = purse(a); for (const s of SPONSORS) if (m[s.id] >= fee(a, s, G.match.surge)) { if (S.send(a, s)) { m[s.id] = 0; a.nextGift = G.time + 150; return; } } } }
  /** Spend the drum earned at the showcase. It answers what you need most. */
  S.callDrum = a => { a ||= me(); if (!a || !live() || !a.alive) return null; if (a.isPlayer ? !S.earned : !a.drumCredit) return null; const v = a.vitals || {}, hurt = bleeding(a) > .001 || (a.health?.blood ?? 5) < 4, s = hurt ? by('drug') : (v.warmth ?? 1) < .4 || (v.water ?? 1) < .35 ? by('outdoor') : (v.food ?? 1) < .35 ? by('streaming') : by(a.sponsor || 'betting'), d = S.send(a, s, { tier: 2 }); if (d) { if (a.isPlayer) S.earned = 0; else a.drumCredit = 0; } return d; };
  function opened(d, a) {
    if (!a) return; E.emit('drum', { drum: d, actor: a }); if (a !== d.actor) { S.credit(a, 'risk', 5, 'Took a drum'); S.credit(a, 'drama', 6, 'Took a drum'); if (a.isPlayer || d.actor.isPlayer) say(nm(a) + ' took ' + (d.actor.isPlayer ? 'your' : (d.actor.short || nm(d.actor)) + '\u2019s') + ' drum'); if (d.actor.isPlayer) G.ui?.toast((a.short || a.name) + ' has your drum', { icon: 'drum', col: '#e2503a' }); }
    if (a.isPlayer) { if (G.match?.stats) G.match.stats.drums++; if (d.intel) { let b = null, bd = 1e9; for (const r of G.rivals?.list || []) if (r.alive && !a.allies?.has(r)) { const e = r.pos.distanceTo(a.pos); if (e < bd) { bd = e; b = r; } } if (b) { S.intel = { actor: b, pos: b.pos.clone(), t: G.time }; const dir = Math.atan2(b.pos.x - a.pos.x, -(b.pos.z - a.pos.z)), W = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][(Math.round(dir / (Math.PI / 4)) + 8) % 8]; G.ui?.toast(`${b.short || b.name}: ${Math.round(bd)} m ${W}`, { icon: 'eye', col: '#b08bd6', seconds: 8 }); } } } }

  // --- what the public saw
  E.on('hit', ({ target, by: a, amount = .2 }) => { if (!live() || !target) return; prod.excite(target.isPlayer || a?.isPlayer ? 90 : 10); if (!a || a === target || !a.pos || !target.vitals) return; a.revealed = cl((a.revealed || 0) + .2); const up = cl(Math.log((a.odds || 20) / (target.odds || 20)), -1, 2); S.credit(a, 'fight', 1.2 + amount * 3, 'Landed a hit'); if (up > .35) S.credit(a, 'upset', 1.4 * up, 'Upset'); });
  E.on('parry', ({ by: a, actor }) => { const w = a || actor || me(); if (live() && w?.vitals) S.credit(w, 'fight', .8, 'Parry'); });
  E.on('death', ({ actor, by: a }) => { if (G.state !== 'play') return; prod.excite(a?.isPlayer || (me()?.pos && actor?.pos && me().pos.distanceTo(actor.pos) < 40) ? 140 : 50); if (a && a !== actor && a.vitals && actor?.vitals) { a.kills = (a.kills || 0) + 1; a.revealed = 1; const up = cl(Math.log((a.odds || 20) / (actor.odds || 20)), 0, 2.5); S.credit(a, 'kill', 8, 'Kill'); if (up > .3) { S.credit(a, 'upset', 6 * up, 'Upset'); G.audio?.play?.('sting_rise'); } if (a.allies?.has?.(actor)) S.credit(a, 'betray', 8); for (const m of mercy) if (m.to === a && m.a === actor) { m.off = true; S.score(a, 'drug', -14, 'Killed someone who gave up'); } } }); // who it was is for show-toll.js to say
  E.on('treat', ({ actor, by: a }) => { const w = a || actor; if (!live() || !w || G.time < (w._tr || 0)) return; w._tr = G.time + 20; S.credit(w, 'treat', actor === w || !actor ? 3 : 9, 'Treated someone'); });
  E.on('ally', ({ a, b }) => { if (!live()) return; prod.excite(40); for (const x of [a, b]) if (x) { S.credit(x, 'ally', 6, 'Alliance'); } }); E.on('betray', ({ a, b }) => { if (!live() || !a) return; prod.excite(80); S.credit(a, 'betray', 10, 'Betrayal'); if (a.isPlayer || b?.isPlayer) say(nm(a) + ' turned on ' + (b?.isPlayer ? 'you' : b?.short || nm(b))); });
  E.on('yield', ({ actor, to }) => { if (live() && to) mercy.push({ a: actor, to, t: G.time + 15 }); }); E.on('craft', ({ id, actor }) => { const a = actor || me(); if (!live() || !a) return; S.credit(a, /shelter|leanto|hammock|tarp/.test(id) ? 'shelter' : /fire|torch/.test(id) ? 'fire' : /snare|trap|dead|spike/.test(id) ? 'snare' : 'craft', 4, 'Made something'); });
  E.on('phase', ({ phase }) => { if (phase !== 'hunt' && phase !== 'finale') board.invalidate(); /* a full repaint would drop frames mid-match */ if (phase === 'finale') say(G.arena?.cold ? 'The hillsides are gone. Everyone is down by the ice now.' : 'The forest floor is gone. Everyone is in the trees now.'); }); E.on('siren', ({ surge, level }) => { if (surge < 4) say(G.arena?.cold ? `The cold is coming down. Nothing will live above ${level} metres.` : `The gates open soon. Water to ${level} metres.`); }); E.on('match-end', () => { drums.list.forEach(d => { d.sound?.stop(.5); d.sound = null; }); });

  // --- phases, called by the match
  S.practice = { begin: n => hall.begin(n), rest: n => hall.rest(n), end: () => {} };
  S.showcase = { begin: () => hall.show(), end: () => { const a = me(); if (!a || S.judgedOnce) return; a.showcase = Math.round(Math.min(100, hall.points() * 1.25)); const L = hall.lights, top = L.indexOf(Math.max(...L)); SPONSORS.forEach((s, i) => S.score(a, s, L[i] * 14, 'Showcase')); a.sponsor = SPONSORS[top].id; S.earned = Math.max(...L) >= .6 ? 1 : 0; hall.end(); S.lastShowcase = { lights: [...L], score: a.showcase, earned: S.earned }; } };
  /** The sheet is up. Only the order is public; each private reading moves something different, and nothing says so. */
  S.judged = () => { S.judgedOnce = true; const T = S.trial; for (const a of all()) { const m = T.read(a); if (!m) continue; const hi = a.place <= 7, k = (COUNT - a.place) / (COUNT - 1); a.drumCredit = !a.isPlayer && a.place <= 7 ? 1 : 0; S.score(a, 'outdoor', m.cost * 11, 'Trial'); S.score(a, 'betting', m.threat * 9 + (hi ? 3 : 0), 'Trial'); S.score(a, 'drug', m.command * 6, 'Trial'); S.score(a, 'streaming', m.surprise * 9, 'Trial'); S.social.addFavour(a, Math.round((m.pull - .35) * 16), 'trial'); a.sponsor = SPONSORS[[m.cost, m.threat, m.command * .8, m.surprise].reduce((b, v, i, l) => v > l[b] ? i : b, 0)].id; a.showcase = Math.round(k * 100); if (a.isPlayer) S.earned = a.place <= 7 ? 1 : 0; } market(1); board.invalidate(); E.emit('sheet', { order: T.sheet }); };
  /** Everyone's practice and showcase, worked out for the rivals; for you too on a quick start. */
  S.simulate = quick => { if (quick) { S.trial.draw(); S.trial.quick(); S.judged(); return market(1); } if (S.judgedOnce) { market(1); return board.invalidate(); } for (const a of all()) { if (a.isPlayer) { if (quick) { a.showcase = 45; S.earned = 1; a.sponsor = SPONSORS[G.rng() * 4 | 0].id; } continue; } if (quick) for (let i = 0; i < 3; i++) { const s = STATIONS[G.rng() * 6 | 0]; for (const k of s.skills) if (a.skill?.[k] !== undefined) a.skill[k] += (1 - a.skill[k]) * .06; } const top = Math.max(...STATIONS.map(s => s.skills.reduce((n, k) => n + shown(a, k), 0) / s.skills.length)); a.showcase = Math.round(cl(top * 95 - 18 + (G.rng() - .5) * 30, 5, 99) * (1 - (a.hiding || 0) * .45)); a.drumCredit = a.showcase > 62 ? 1 : 0; const s = SPONSORS[G.rng() * 4 | 0]; S.score(a, s, a.showcase * .1); } market(1); board.invalidate(); };
  /** The betting settles before the last morning. The favourite is called in the launch room (show-scenes.js). */
  S.reveal = () => { hall.end(); S.rooms.leave(); book.scores(); market(1); S.favourite = book.favourite; };
  S.callFavourite = () => { const a = S.favourite = book.favourite; if (a) say(`${nm(a)} ${a.isPlayer ? 'go' : 'goes'} in as favourite.`); };
  /** kind: 'fire' | 'bridge' | 'animals' */
  S.provoke = (kind, pos, o) => prod.provoke(kind, pos, o);

  S.init = async () => { // practice arrows are scored, and any shot can bring a drum down
    const c = G.combat; if (c?.arrow) { const f = c.arrow.bind(c); c.arrow = o => { if (hall.arrow(o)) return null; if (live() && o.origin && o.vel && drums.list.length) shots.push({ p: o.origin.clone(), v: o.vel.clone(), t: 0, by: o.by }); return f(o); }; }
    if (c?.throwItem) { const f = c.throwItem; c.throwItem = (it, vel, ang, by, thrown) => { if (S.trial.on && by?.isPlayer && it?.mesh) S.trial.shot({ p: it.mesh.getWorldPosition(new THREE.Vector3()), v: vel }, 'throw', it.id); return f(it, vel, ang, by, thrown); }; } S.rooms.wrap(); E.on('hit', S.trial.onHit); voiceCheck();
    const w = G.world; if (w?.climb) { const f = w.climb.bind(w); w.climb = (p, r) => hall.climb(p, r) || (hall.keeps(p) ? null : f(p, r)); } drums.build(); E.on('map', () => drums.build()); };
  const voiceCheck = () => { S.voice.mic.check?.(); };
  S.reset = () => { board.invalidate(); S.gains.reset(); S.toll.reset(); S.rulings.reset(); S.draw.reset(); S.after.reset(); S.release.reset(); S.ask.reset(); S.mentor.reset(); S.character.reset(); S.cameras.reset(); S.pre.reset(); S.coach.reset(); S.scenes.reset(); S.mirror.reset(); S.outfit = null; S.talk.reset(); S.ears.reset(); S.voice.reset(); S.voice.close(); S.trial.reset(); S.rooms.leave(); S.social.reset(); S.backers.reset(); S.judgedOnce = false; S.holding = false; S.expected = 12; hall.reset(); drums.clear(); prod.clear(); money = new Map(); shots.length = mercy.length = 0; S.earned = 0; S.watched = 0; S.intel = null; S.lastShowcase = null; oT = bT = sT = 0; noted = false; tries = 0; for (const a of all()) { a.kills = 0; a.gifts = 0; a.showcase = 0; a.nextGift = 0; a.trend = 0; a.revealed = 0; a.spotted = false; a.known = false; a.finish = 0; a.place = 0; a.score = 0; a._top = 0; a._tr = 0; a.practice = null; a.hiding = a.isPlayer ? 0 : (a.hides ?? a.spec?.hides) ? .55 + G.rng() * .45 : 0; a.odds = 20; } book.reset(); S.home.settle(); S.home.seed(); market(1); board.invalidate(); };
  // One tile at a time, a third of it a frame. In the arena it goes slower when no screen is close enough to read.
  const near = () => { const p = me()?.pos; if (!p || p.z < -20) return true; for (const t of G.world?.spots?.towers || []) if ((t.x - p.x) ** 2 + (t.z - p.z) ** 2 < 2500) return true; return false; };
  const screens = dt => { if (board.behind || board.mid || (bT -= dt) <= 0) { if (!board.mid) bT = live() ? near() ? .45 : 1.6 : .3; board.update(); } };
  S.update = dt => {
    book.update(dt);
    S.draw.update(dt); S.home.update(dt); S.after.update(dt); S.release.update(dt); S.ask.update(dt); S.mentor.update(dt); S.scenes.update(dt); S.mirror.update(dt); S.talk.update(dt); S.ears.update(dt); S.rooms.update(dt); S.holo.update(dt); S.screens.update(dt); S.coach.update(dt); S.pre.update(dt); S.trial.update(dt); S.social.update(dt); if (G.state === 'practice' || G.state === 'showcase') hall.update(dt); hall.learn.update(); S.gains.update();
    if (G.state === 'showcase') for (const r of G.rivals?.list || []) if (r.body?.root) r.body.root.visible = false; // you are alone out here
    if (G.state === 'menu') return screens(dt); if (live()) {
      S.toll.update(dt); S.rulings.update(dt); prod.update(dt); drums.update(dt); S.cameras.update(dt); S.character.update(dt); S.backers.update(dt); for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt; prev.copy(s.p); s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); if (drums.segment(prev, s.p, s.by, .7) || S.cameras.segment(prev, s.p, s.by) || s.t > 3) shots.splice(i, 1); }
      if ((oT -= dt) <= 0) { oT = 2.5; for (const a of all()) { if (a.alive && a.pos && a.pos.y > (a._top || 3) + 3) { a._top = a.pos.y; S.credit(a, 'climb', 2.2, 'Climbed'); } } const p = me(); S.watched = p?.alive ? cl((9 - (p.odds || 20)) / 7) : 0; if (S.watched > .45 && !noted) { noted = true; G.ui?.toast('You are a favourite. They will hunt you.', { icon: 'target', col: '#e2503a', seconds: 5 }); } for (const m of mercy) if (!m.off && G.time > m.t) { m.off = true; if (m.a.alive && m.to.alive) S.credit(m.to, 'mercy', 9, 'Showed mercy'); } }
      if ((sT -= dt) <= 0) { sT = 1; for (const a of all()) if (a.alive) { const u = purse(a); u.tarnfell += .022; u.glasshour += .012 + (a.allies?.size ? .02 : 0) + (a.odds < 8 ? .02 : 0); u.punterra += a.odds < 6 ? .02 : .006; u.halvexa += .008; } pay(); for (const r of G.rivals?.list || []) if (r.drumCredit && r.alive && ((r.health?.blood ?? 5) < 3.7 || (r.vitals?.warmth ?? 1) < .3) && G.rng() < .15) { S.callDrum(r); break; } }
    } else if (G.state === 'play') return;
    screens(dt);
  };
  return S;
}
