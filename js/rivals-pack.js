// The pack: a few strong people who agreed before the doors opened. They rush the spillway together, share what they take, and then go out looking,
// place after place, with torches and noise, because nobody dares answer it. They are told nothing they could not know: they search where people
// have to go, and follow what they see and hear. When few are left it comes apart, starting with whoever keeps their word least.
import * as THREE from 'three';
import { cl } from './rivals-bridge.js';
import { createStore } from './rivals-store.js';
import { waysOf } from './districts-ways.js';
export const SIZE = 3, FEW = 7; // one place is left open: four is the most any group can hold, and the fourth may be you
export function createPack(G, R, X, V, M) {
  const rnd = () => G.rng(), K = { list: [], broken: false, raids: 0, formed: false, joined: 0, split: new Set(), why: '', end: '', hungry: 0, aloneT: 0 }, spot = new THREE.Vector3(); let tick = 0, been = [], told = 0, shout = 0, askT = 0;
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), living = () => K.list.filter(r => r.alive);
  K.has = a => !K.broken && K.list.includes(a);
  /** Together means still allied with at least one of the others. */
  K.together = r => K.has(r) && r.alive && K.list.some(o => o !== r && o.alive && r.allies.has(o));
  /** How much somebody looks like one of them: strong, bold, not gentle, and not already promised to you. */
  K.fit = r => r.mind.pact || r.mind.loner ? -1 : r.skill.melee * .9 + r.skill.block * .2 + r.temper.nerve * .55 + r.temper.risk * .45 - r.temper.warmth * .5 + (r.looks.muscle || .4) * .3 + (waysOf(r.district)?.trains ? .16 : -.04); // the districts that train their children have always hunted together
  K.open = () => { K.pick(); store.open(); };
  K.pick = () => { K.list = [...R.list].map(r => [r, K.fit(r) + rnd() * .55]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, SIZE).map(x => x[0]); K.broken = false; K.formed = K.list.length > 1; been = []; told = 0; if (!K.formed) return;
    for (let i = 1; i < K.list.length; i++) R.ally(K.list[0], K.list[i]);
    for (const r of K.list) { r.mind.opening = 'grab'; r.mind.grabber = true; for (const o of K.list) if (o !== r) { r.mind.trust[o.ix] = Math.max(r.mind.trust[o.ix], .35); r.mind.turn[o.ix] = 0; } } };
  /** Where people have to go: water, the towers, wild food, crates, high ground. Least recently searched first, and near before far. */
  function next(r) {
    const lv = X.level(), L = []; for (const n of ['towers', 'herb', 'crates', 'high', 'loot']) for (const s of X.spots(n)) { const p = X.at(s?.base || s); if (p && p.y > lv - .3 && X.under(p.y) && !X.start().has(p.x, p.z, -66)) L.push(p); } const s = M.shore(r); if (s) L.push(s);
    let b = null, bs = -1e9; for (const p of L) { const d = flat(p, r.pos); if (d < 18 || d > 130) continue; let q = -d * .45 - Math.max(0, p.y - r.pos.y) * 2.5 + rnd() * 34; for (const e of been) { const o = flat(e, p); if (o < 34) q -= (34 - o) * 2.4; } if (q > bs) { bs = q; b = p; } } return b; }
  const store = createStore(G, R, X, V, M, K);
  M.addGoal('raid', { hold: 9, want: (r, m) => {
      if (!K.together(r) || R.gather || R.leader(r) !== r || R.now < R.t0 + 100 || r.swimming || R.due(r)) return 0; if (m.threat && m.threat.d < 16 || r.health.blood < 3.5 || !m.wep) return 0; for (const o of K.list) if (o !== r && o !== store.guard && o.alive && r.allies.has(o) && (o.health.blood < 3.7 || o.mind.fight || flat(o.pos, r.pos) > 32)) return .2; // nobody goes looking while one of them is hurt, busy or left behind
      const night = G.days?.night ? .12 : 0; if (G.days?.long && !night && R.ease > .5) return .3; return .56 + night + r.temper.risk * .08; },
    run(r, m) { if (m.act) return; if (m.failed) { m.raid = null; m.failed = false; }
      if (!m.raid || X.level() > m.raid.y + .2 || !X.under(m.raid.y)) { const p = next(r); if (!p) return; (m.raid ||= new THREE.Vector3()).copy(p); K.raids++; }
      if (X.dist2(r.pos, m.raid) < 25) { been.push(m.raid.clone()); if (been.length > 9) been.shift(); m.raid = null; M.act(r, 'wait', 5 + rnd() * 5); return; }
      let far = 0; for (const o of r.allies) if (o.mind && o !== store.guard) far = Math.max(far, flat(o.pos, r.pos)); V.go(r, m.raid, far > 14 ? 'walk' : 'jog', 3); // slow enough to stay together
      if (R.now > shout) { shout = R.now + 34 + rnd() * 40; X.noise(r, .42); if (rnd() < .6) R.say(r, 'raid', null, 0, LINES[rnd() * LINES.length | 0]); } } });
  const LINES = ['Spread out. Look up as well.', 'Somebody has been drinking here.', 'We can wait longer than you can!', 'That bark is wet. They climbed.', 'Come out and it will be quick!', 'Quiet. No. Go on.', 'Leave the small ones. They starve by themselves.', 'Who had this place last year?'];
  const enough = () => R.alive > FEW && !R.gather, near = (a, b, d) => a.pos.distanceToSquared(b.pos) < d * d;
  /** Somebody strong they come across is asked in, not cut down, while there is a place free. You are never asked this way: you ask them. */
  function recruit(L) { if (L.length >= SIZE || R.now < askT) return; for (const r of L) for (const k of r.mind.know) { const a = k.a; if (R.minds?.will(r) || !a.mind || R.minds?.will(a) || !a.alive || !(k.see || R.now - k.t < 12) || k.d > 40 || K.list.includes(a) || a.allies.size || a.sleeping || a.yielding || r.mind.grudge[a.ix] > .5 || a.mind.grudge[r.ix] > .5 || K.fit(a) < .3) continue;
      askT = R.now + 15; if (rnd() > .5 + a.temper.risk * .4 + (1 - a.temper.honesty) * .2) continue; if (r.mind.fight?.foe === a) R.endFight(r); if (a.mind.fight?.foe === r) R.endFight(a); if (!R.ally(r, a)) continue; for (const o of [r, ...r.allies]) if (o !== a && o.mind && K.list.includes(o)) for (const [p, q] of [[o, a], [a, o]]) { p.mind.trust[q.ix] = Math.max(p.mind.trust[q.ix], .25); p.mind.turn[q.ix] = 0; }
      K.list.push(a); K.joined++; R.say(r, 'raid', null, 1, 'You. You are better with us than under us.'); G.events.emit('pack', { state: 'joined', list: living(), who: a }); return; } }
  /** Lost in the dark, or cut by a friend's bad swing, is not the same as leaving. They find each other again. */
  function mend(L) { for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.allies.has(b) || a.mind.fight?.foe === b || b.mind.fight?.foe === a || K.split.has(a.id) || K.split.has(b.id)) continue; const reach = near(a, b, 35); if (reach) { for (const [p, q] of [[a, b], [b, a]]) p.mind.grudge[q.ix] = Math.min(p.mind.grudge[q.ix], .2); R.ally(a, b); } } }
  const short = L => L.filter(r => (r.vitals.food ?? 1) < .16 || (r.vitals.water ?? 1) < .12).length >= Math.min(2, L.length);
  /** It holds while there are enough others to hunt. After that, or when they are going hungry together, the least honest of them starts to count. */
  function hold() { const L = living().filter(r => !K.split.has(r.id)); if (!L.length) return fall('dead'); recruit(L); mend(L);
    if (L.length < 2) { if (!enough()) return fall('dead'); K.aloneT ||= R.now; if (R.now - K.aloneT > 270) fall('dead'); return; } K.aloneT = 0;
    K.hungry = short(L) ? (K.hungry || 0) + 2 : 0; const starving = K.hungry > 60 && R.now > R.t0 + 600;
    if (enough() && !starving) { for (const r of L) for (const o of L) if (o !== r && r.allies.has(o)) { r.mind.turn[o.ix] = Math.min(r.mind.turn[o.ix], .4); if (r.mind.turnOn === o && !R.minds?.will(r)) r.mind.turnOn = null; } return; }
    K.why = starving ? 'hunger' : 'few'; const w = L.reduce((b, r) => r.temper.honesty < b.temper.honesty ? r : b), o = L.filter(x => x !== w && w.allies.has(x)).sort((a, b) => M.strength(b) - M.strength(a))[0]; if (o) w.mind.turn[o.ix] = cl(w.mind.turn[o.ix] + .035, 0, 1.2); else if (!L.some(r => K.together(r))) fall('apart'); }
  function fall(why, by) { if (K.broken) return; K.broken = true; K.end = why; G.events.emit('pack', { state: 'broken', list: K.list, why, by: by || null }); }
  G.events.on('betray', ({ a, b }) => { if (K.broken || !K.list.includes(a) || !K.list.includes(b)) return; K.split.add(a.id); fall(K.why === 'hunger' ? 'hunger' : 'betrayal', a); });
  K.step = dt => { store.step(dt); if (!K.formed || K.broken || (tick -= dt) > 0) return; tick = 2; if (!told && R.now > R.t0 + 125) { told = 1; const n = living().length; if (n > 1) G.events.emit('pack', { state: 'out', list: living(), n }); } hold(); };
  K.reset = () => { store.reset(); K.joined = K.hungry = K.aloneT = askT = 0; K.split = new Set(); K.why = K.end = ''; K.list = []; K.broken = false; K.formed = false; K.raids = 0; been = []; told = 0; tick = 0; shout = 0; };
  K.save = io => ({ list: io.refs(K.list), broken: K.broken, formed: K.formed, told, joined: K.joined, split: [...K.split], why: K.why, end: K.end, hungry: K.hungry, aloneT: K.aloneT, raids: K.raids, been: been.map(io.v) });
  K.load = (d, io) => { K.list = io.actors(d.list || []); K.broken = !!d.broken; K.formed = !!d.formed; told = d.told || 0; K.joined = d.joined || 0; K.split = new Set(d.split || []); K.why = d.why || ''; K.end = d.end || ''; K.hungry = d.hungry || 0; K.aloneT = d.aloneT || 0; K.raids = d.raids || 0; been = (d.been || []).map(p => { const v = new THREE.Vector3(); io.to(v, p); return v; }); };
  G.save?.register?.('pack', { version: 1, save: K.save, load: K.load });
  return K;
}
