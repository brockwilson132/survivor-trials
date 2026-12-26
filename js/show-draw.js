// Where the twenty come from, and who is on your side. Five towns live on what the dam lets through, and each owes it four names a season.
// A name is drawn from the tags in the lock bucket, signed for against a debt, or sent by a vote of the town. People from one town know each other a little.
// Your town also sends the last person who came back. They talk to you before the doors, and once or twice after.
import { Panel, C, text, box, hex, icon, FONT, NARROW } from './ui-draw.js';
import { ROSTER, AREAS } from './rivals-roster.js';
export const TOWNS = {
  fight: { name: 'Hask', of: 'quarry and garrison', line: 'They cut the stone the dam is made of.', coach: { name: 'Bettany Roke', sex: 'f', age: 49, how: 'She won by standing in a doorway for two days.' } },
  hunt: { name: 'Orrin Fell', of: 'hides and high pasture', line: 'They walk for a living and say little about it.', coach: { name: 'Colm Aldous', sex: 'm', age: 61, how: 'Nobody saw him until there was nobody else.' } },
  water: { name: 'Sallowmere', of: 'boats and nets', line: 'Half the town is under the lake already.', coach: { name: 'Nerys Pole', sex: 'f', age: 38, how: 'She was the only one the third rise did not surprise.' } },
  height: { name: 'Tarn Rigg', of: 'timber and cable', line: 'They hung the lines the drums come in on.', coach: { name: 'Edvard Sund', sex: 'm', age: 44, how: 'He cut the bridge he was standing on.' } },
  city: { name: 'Lowgate', of: 'docks, wards and back rooms', line: 'They will tell you it was fair. They will charge you for it.', coach: { name: 'Imelda Quaye', sex: 'f', age: 55, how: 'She never held a weapon. Four people held them for her.' } } };
export const HOW = { drawn: 'drawn', signed: 'signed for a debt', sent: 'sent by vote' };
export function createDraw(G, S) {
  const E = G.events, me = () => G.player?.actor, all = () => G.match?.actors || [], rivals = () => (G.rivals?.list || []).filter(r => r.alive !== false), later = []; let clock = 0, spoke = new Set();
  const townOf = a => TOWNS[a?.area] || null, wait = (s, f) => later.push([clock + s, f]);
  const D = { TOWNS, town: townOf, get coach() { return townOf(me())?.coach || null; }, from: a => townOf(a)?.name || '', mates: a => all().filter(x => x !== a && x.area === a?.area),
    /** Settled from the seed, once a match. People from one town start a little warmer, and those sent by a vote hold it against the ones who voted. */
    settle() { for (const a of all()) { const h = G.rng(); a.how = h < .5 ? 'drawn' : h < .8 ? 'signed' : 'sent'; } for (const r of G.rivals?.list || []) for (const o of all()) if (o !== r && o.area === r.area && r.mind) r.mind.trust[o.ix] = Math.min(1, (r.mind.trust[o.ix] || 0) + (r.how === 'sent' ? -.06 : .1)); },
    say(line) { const c = D.coach; if (!c || !line) return; G.ui?.subtitle?.(c.name, line, { col: '#8cc070', urgent: true, seconds: Math.max(3.6, line.length * .068) }); if (!S.voice?.say?.(line, { sex: c.sex, seed: c.age, rate: .94 })) G.audio?.play?.('talk', { sex: c.sex }); },
    reset() { later.length = 0; clock = 0; spoke = new Set(); D.settle(); panel?.show(false); },
    update(dt) { if (G.paused) return; clock += dt; for (let i = later.length - 1; i >= 0; i--) if (later[i][0] <= clock) later.splice(i, 1)[0][1](); if (panel?.mesh?.visible) panel.update(); if (G.state === 'play' && !G.match?.locked) match(); } };
  // --- the wall of tags: five towns, four names each, and how each of them got here
  let panel = null; const paint = (c, w, h) => { c.fillStyle = '#20282a'; c.fillRect(0, 0, w, h); const L = Object.entries(TOWNS), cw = w / 5; L.forEach(([k, t], i) => { const x = i * cw, col = hex(AREAS[k].color); c.fillStyle = col; c.fillRect(x + 10, 14, cw - 20, 8); text(c, t.name, x + cw / 2, 62, 46, C.bone, 'center', 800, NARROW, cw - 24); text(c, t.of, x + cw / 2, 104, 23, C.dim, 'center', 500, FONT, cw - 24);
      all().filter(a => a.area === k).sort((a, b) => AREAS[k].trades.indexOf(a.trade) - AREAS[k].trades.indexOf(b.trade)).forEach((a, j) => { const y = 136 + j * 112; box(c, x + 14, y, cw - 28, 100, 12, a.isPlayer ? '#4a4632' : '#2d383a', a.isPlayer ? C.bone : null, 4); c.fillStyle = '#0c1412'; c.beginPath(); c.arc(x + cw / 2, y + 13, 6, 0, 7); c.fill(); text(c, a.spec?.name || a.name, x + cw / 2, y + 45, 28, C.bone, 'center', 700, FONT, cw - 44); text(c, HOW[a.how] || '', x + cw / 2, y + 78, 23, a.how === 'sent' ? C.amber : C.dim, 'center', 500, FONT, cw - 44); }); }); };
  function show() { panel ||= new Panel(G, 3.3, 1.42, 1400, paint, { interactive: false, mips: true, transparent: false }); const e = G.camera.getWorldPosition(new G.THREE.Vector3()), f = G.camera.getWorldDirection(new G.THREE.Vector3()).setY(0).normalize(); panel.mesh.position.copy(e).addScaledVector(f, 3.1); panel.mesh.position.y = (G.player?.pos?.y || 0) + 2.75; panel.mesh.rotation.set(.12, Math.atan2(-f.x, -f.z), 0, 'YXZ'); panel.show().redraw(); }
  // --- the one who came back
  const SK = { melee: 'blades', ranged: 'a bow', throw: 'throwing', climb: 'climbing', swim: 'water', snare: 'wire', medic: 'wounds', track: 'following people', stealth: 'keeping quiet', craft: 'making things', lock: 'locks', read: 'reading people', block: 'not getting hit', fire: 'fire', stamina: 'lasting', steady: 'carrying on hurt', cold: 'the cold' }, top = a => Object.entries(a.skill || {}).filter(e => SK[e[0]]).sort((x, y) => y[1] - x[1])[0];
  /** One true thing about somebody who is hiding it, or the most dangerous person there. */
  D.tip = () => { const L = rivals().filter(r => !r.known), r = L.filter(r => r.hiding).sort((a, b) => (top(b)?.[1] || 0) - (top(a)?.[1] || 0))[0] || L.sort((a, b) => (b.skill.melee || 0) - (a.skill.melee || 0))[0]; if (!r) return null; r.known = true; const t = top(r); return { who: r, line: `Watch ${r.short}, from ${D.from(r)}. It is ${SK[t[0]]}, and they have been hiding it from you.` }; };
  /** What to do when the doors open, from what you can do. */
  D.plan = () => { const s = me()?.skill || {}, run = (s.melee || 0) * .6 + (s.stamina || 0) * .4, away = Math.max(s.climb || 0, s.stealth || 0, s.swim || 0); return run > .6 ? 'You can fight, so take one thing from the far end and go. One. The second one is what kills people.' : away > .6 ? 'Do not go for the gear. Take what is by your feet and get out of sight. Let them thin each other out.' : 'Something small, close by, and then the trees. Water before anything else. You can be hungry for longer than you think.'; };
  E.on('pre', ({ stage }) => { if (stage === 'arrival') { wait(9, show); wait(9.4, () => { const t = townOf(me()); if (t) G.ui?.subtitle?.('Loudspeaker', `Five towns. Four names each. ${t.name}, stand where we can see you.`, { col: '#a9b3a4', urgent: true }); }); wait(24, () => panel?.show(false)); return; } panel?.show(false);
    const c = D.coach; if (!c) return; if (stage === 'wait') { wait(2, () => D.say(`${c.name}. ${me().how === 'drawn' ? 'I saw them pull your tag.' : me().how === 'signed' ? 'I know what you signed for. It was not enough.' : 'I voted against it, if that helps.'} I came back from this, so listen.`)); wait(11, () => D.say(D.tip()?.line)); }
    if (stage === 'done') wait(5, () => D.say(D.plan())); });
  function match() { const c = G.match.clock, a = me(); if (!a?.alive) return; const once = k => !spoke.has(k) && spoke.add(k), quiet = !S.toll?.reading && !G.ui?.choosing;
    if (quiet && c > 150 && (a.vitals?.water ?? 1) < .55 && once('water')) return D.say('Water. Now, while you can still walk to it. Boil it if you have fire.');
    if (quiet && G.days?.phase === 'dusk' && once('dusk')) return D.say('It is getting dark. No fire where it can be seen, and do not sleep on the ground.'); }
  E.on('roll', ({ actor: a }) => { if (a.area === me()?.area && !spoke.has('home')) { spoke.add('home'); wait(9, () => D.say(`${a.short} was one of ours. I will tell the family. You keep your head down.`)); } });
  G.save?.register?.('draw', { version: 1, save: io => ({ how: all().map(a => [io.ref(a), a.how]), spoke: [...spoke] }), load(d, io) { for (const [i, h] of d.how || []) { const a = io.actor(i); if (a) a.how = h; } spoke = new Set(d.spoke || []); } });
  return D;
}
