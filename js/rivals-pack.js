// The pack: a few strong people who agreed before the doors opened. They rush the spillway together, share what they take, and then go out looking,
// place after place, with torches and noise, because nobody dares answer it. They are told nothing they could not know: they search where people
// have to go, and follow what they see and hear. When few are left it comes apart, starting with whoever keeps their word least.
import * as THREE from 'three';
import { cl } from './rivals-bridge.js';
export const SIZE = 3, FEW = 7; // one place is left open: four is the most any group can hold, and the fourth may be you
export function createPack(G, R, X, V, M) {
  const rnd = () => G.rng(), K = { list: [], broken: false, raids: 0, formed: false }, spot = new THREE.Vector3(); let tick = 0, been = [], told = 0, shout = 0;
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), living = () => K.list.filter(r => r.alive);
  K.has = a => !K.broken && K.list.includes(a);
  /** Together means still allied with at least one of the others. */
  K.together = r => K.has(r) && r.alive && K.list.some(o => o !== r && o.alive && r.allies.has(o));
  /** How much somebody looks like one of them: strong, bold, not gentle, and not already promised to you. */
  K.fit = r => r.mind.pact || r.mind.loner ? -1 : r.skill.melee * .9 + r.skill.block * .2 + r.temper.nerve * .55 + r.temper.risk * .45 - r.temper.warmth * .5 + (r.looks.muscle || .4) * .3 - (r.age > 50 ? .1 : 0);
  K.open = () => { K.list = [...R.list].map(r => [r, K.fit(r) + rnd() * .55]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, SIZE).map(x => x[0]); K.broken = false; K.formed = K.list.length > 1; been = []; told = 0; if (!K.formed) return;
    for (let i = 1; i < K.list.length; i++) R.ally(K.list[0], K.list[i]);
    for (const r of K.list) { r.mind.opening = 'grab'; r.mind.grabber = true; for (const o of K.list) if (o !== r) { r.mind.trust[o.ix] = Math.max(r.mind.trust[o.ix], .35); r.mind.turn[o.ix] = 0; } } };
  /** Where people have to go: water, the towers, wild food, crates, high ground. Least recently searched first, and near before far. */
  function next(r) {
    const lv = X.level(), L = []; for (const n of ['towers', 'herb', 'crates', 'high', 'loot']) for (const s of X.spots(n)) { const p = X.at(s?.base || s); if (p && p.y > lv - .3 && X.under(p.y) && p.z > -66) L.push(p); } const s = M.shore(r); if (s) L.push(s);
    let b = null, bs = -1e9; for (const p of L) { const d = flat(p, r.pos); if (d < 18 || d > 130) continue; let q = -d * .45 - Math.max(0, p.y - r.pos.y) * 2.5 + rnd() * 34; for (const e of been) { const o = flat(e, p); if (o < 34) q -= (34 - o) * 2.4; } if (q > bs) { bs = q; b = p; } } return b; }
  M.addGoal('raid', { hold: 9, want: (r, m) => {
      if (!K.together(r) || R.gather || R.leader(r) !== r || R.now < R.t0 + 100 || r.swimming || R.due(r)) return 0; if (m.threat && m.threat.d < 16 || r.health.blood < 3.5 || !m.wep) return 0;
      const night = G.days?.night ? .12 : 0; if (G.days?.long && !night && R.ease > .5) return .3; return .56 + night + r.temper.risk * .08; },
    run(r, m) { if (m.act) return; if (m.failed) { m.raid = null; m.failed = false; }
      if (!m.raid || X.level() > m.raid.y + .2 || !X.under(m.raid.y)) { const p = next(r); if (!p) return; (m.raid ||= new THREE.Vector3()).copy(p); K.raids++; }
      if (X.dist2(r.pos, m.raid) < 25) { been.push(m.raid.clone()); if (been.length > 9) been.shift(); m.raid = null; M.act(r, 'wait', 5 + rnd() * 5); return; }
      let far = 0; for (const o of r.allies) if (o.mind) far = Math.max(far, flat(o.pos, r.pos)); V.go(r, m.raid, far > 14 ? 'walk' : 'jog', 3); // slow enough to stay together
      if (R.now > shout) { shout = R.now + 34 + rnd() * 40; X.noise(r, .42); if (rnd() < .6) R.say(r, 'raid', null, 0, LINES[rnd() * LINES.length | 0]); } } });
  const LINES = ['Spread out. Look up as well.', 'Somebody has been drinking here.', 'We can wait longer than you can!', 'That bark is wet. They climbed.', 'Come out and it will be quick!', 'Quiet. No. Go on.', 'Leave the small ones. They starve by themselves.', 'Who had this place last year?'];
  /** It holds while there are enough others to hunt. After that the least honest of them starts to count. */
  function hold() { const L = living(); if (L.length < 2 || !L.some(r => K.together(r))) { fall(null); return; }
    if (R.alive > FEW && !R.gather) { for (const r of L) for (const o of L) if (o !== r && r.allies.has(o) && r.mind.grudge[o.ix] < .6) { r.mind.turn[o.ix] = Math.min(r.mind.turn[o.ix], .4); if (r.mind.turnOn === o) r.mind.turnOn = null; } return; }
    const w = L.reduce((b, r) => r.temper.honesty < b.temper.honesty ? r : b), o = L.filter(x => x !== w && w.allies.has(x)).sort((a, b) => M.strength(b) - M.strength(a))[0]; if (o) w.mind.turn[o.ix] = cl(w.mind.turn[o.ix] + .035, 0, 1.2); }
  function fall(by) { if (K.broken) return; K.broken = true; G.events.emit('pack', { state: 'broken', list: K.list, by }); }
  G.events.on('betray', ({ a, b }) => { if (!K.broken && K.list.includes(a) && K.list.includes(b)) fall(a); });
  K.step = dt => { if (!K.formed || K.broken || (tick -= dt) > 0) return; tick = 2; if (!told && R.now > R.t0 + 125) { told = 1; const n = living().length; if (n > 1) G.events.emit('pack', { state: 'out', list: living(), n }); } hold(); };
  K.reset = () => { K.list = []; K.broken = false; K.formed = false; K.raids = 0; been = []; told = 0; tick = 0; shout = 0; };
  K.save = io => ({ list: io.refs(K.list), broken: K.broken, formed: K.formed, told, raids: K.raids, been: been.map(io.v) });
  K.load = (d, io) => { K.list = io.actors(d.list || []); K.broken = !!d.broken; K.formed = !!d.formed; told = d.told || 0; K.raids = d.raids || 0; been = (d.been || []).map(p => { const v = new THREE.Vector3(); io.to(v, p); return v; }); };
  G.save?.register?.('pack', { version: 1, save: K.save, load: K.load });
  return K;
}
