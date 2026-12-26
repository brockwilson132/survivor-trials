// node tools/show-toll.mjs : the toll holds its notes through the opening, never names anybody, and the roll names exactly the dead.
import { THREE } from './rivals-stubs.mjs';
const { createToll, HOLD, BETWEEN } = await import('../js/show-toll.js');
const L = {}, said = [], horns = []; let bad = 0; const ok = (n, c) => { console.log((c ? 'ok   ' : 'FAIL ') + n); if (!c) bad++; };
const P = (id, x, o = {}) => ({ id, name: 'N ' + id, short: id, trade: id, alive: true, pos: new THREE.Vector3(x, 0, 0), allies: new Set(), ...o });
const you = P('you', 0, { isPlayer: true }), A = [you, P('near', 10), P('far', 90), P('friend', 95), P('mine', 80), P('late', 100)]; you.allies.add(A[3]);
const parts = {}, G = { state: 'play', time: 0, player: { actor: you }, match: { actors: A, clock: 0, locked: false }, world: { sight: () => true }, audio: { play: n => { if (n === 'horn') horns.push(G.match.clock); } }, events: { on(n, f) { (L[n] ||= []).push(f); }, emit(n, d = {}) { for (const f of L[n] || []) f(d); } }, save: { register: (n, p) => { parts[n] = p; } } };
const T = createToll(G, { say: s => said.push(s) }), run = s => { for (let t = 0; t < s; t += .1) { G.match.clock += .1; T.update(.1); } }, die = (a, by) => { a.alive = false; G.events.emit('death', { actor: a, by }); };
T.reset(); G.events.emit('match-start'); run(3); die(A[1]); run(5); die(A[2]); run(HOLD - 2); ok('silent while the opening fight goes on', horns.length === 0); ok('screens do not run ahead', T.owed === 2);
ok('seen at 10 m is known', !T.known(A[1])); ok('unseen at 90 m is not', T.known(A[2])); run(4 + BETWEEN); ok('two notes, apart', horns.length === 2 && horns[1] - horns[0] > BETWEEN - .3); ok('nobody named by the toll', said.length === 0);
die(A[3]); ok('an ally is known at once', !T.known(A[3])); die(A[4], you); ok('so is anyone you killed', !T.known(A[4])); run(12); ok('one note each', horns.length === 4);
const io = { ref: a => a.id, actor: i => A.find(a => a.id === i) }, d = JSON.parse(JSON.stringify(parts.toll.save(io))); T.reset(); parts.toll.load(d, io); ok('saved and loaded', T.unread === 4 && T.known(A[2]) && !T.known(A[3]));
G.events.emit('nightfall'); run(30); ok('roll names the four', ['near', 'far', 'friend', 'mine'].every(i => said.some(s => s.includes('N ' + i)))); ok('and only them', !said.some(s => s.includes('late'))); ok('now all are known', !T.known(A[2])); ok('nothing left unread', T.unread === 0 && !T.reading);
said.length = 0; G.events.emit('dawn'); run(6); ok('an empty roll says so', said.length === 1 && /Nobody/.test(said[0])); process.exit(bad ? 1 : 0);
