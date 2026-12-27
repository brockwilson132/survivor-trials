// The match from first choice to last person standing: phases, the water clock, pacing, results and saved records.
import * as THREE from 'three';
import { byId, FIRST_PICK } from './rivals-roster.js';
import { MIN, SHORT } from './days.js';
export { MIN };
export const PLAN = {
  sessions: 3, session: 75, gap: 7, showcase: 120, count: 15,
  ...SHORT, // the water, the pace and the end come from days.js and are swapped in at every reset
};
const CAUSE = { cut: 'Bled out', pierce: 'Bled out', blunt: 'Beaten down', bleed: 'Bled out', blood: 'Bled out', bite: 'Taken by animals', burn: 'Burned', smoke: 'Choked by smoke', fog: 'Choked by the fog', lightning: 'Struck by lightning', crush: 'Crushed by a tree', heat: 'Killed by the heat', cold: 'Froze', drown: 'Drowned', fall: 'Fell', thirst: 'Died of thirst', water: 'Died of thirst', hunger: 'Starved', food: 'Starved', venom: 'Snakebite', poison: 'Poisoned', infection: 'Infection', sick: 'Infection', garrote: 'Strangled', strangle: 'Strangled', strangled: 'Strangled', 'blood loss': 'Bled out', exposure: 'Froze' };
const KEY = 'survivortrials.records', lerp = (a, b, t) => a + (b - a) * t;
export function anchor(s) { if (!s) return null; const p = s.isVector3 ? s : s.pos || s.position || (s.x !== undefined ? s : null); if (!p) return null; let yaw = s.yaw ?? 0; const q = s.quat || s.quaternion; if (s.yaw === undefined && q?.isQuaternion) { const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); yaw = e.y; } if (s.yaw === undefined && s.dir) yaw = Math.atan2(-s.dir.x, -s.dir.z); return { pos: p, yaw }; }

export function create(G) {
  const _all = []; let rec = {}; try { rec = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
  let phase = 'menu', t = 0, session = 0, resting = false, opts = {}, surge = 0, warned = false, dead = new Set(), endT = -1, poll = 0, attrition = 0, creeping = false, closeAt = 0, last = new THREE.Vector3(), held = null, openAt = 0; const ns = { index: 0, level: 4, at: PLAN.surges[0].at, in: Infinity, of: PLAN.surges[0].at, valueOf() { return this.in; } };
  const M = { always: false, pick: FIRST_PICK, PLAN, clock: 0, get length() { return PLAN.length; }, result: null, rising: 0, closing: false, /* the last two or three are called together, however early it is */ calling: false, pressure: 0, locked: false, menuYaw: undefined, records: rec, stats: null,
    get phase() { return phase; }, get session() { return session; }, get left() { return Math.max(0, t); }, get resting() { return resting; }, get nextSurge() { return ns; }, get surge() { return surge; },
    get actors() { const l = _all, R = G.rivals?.list, p = G.player?.actor, n = (p ? 1 : 0) + (R?.length || 0); if (l.length !== n || l[0] !== (p || R?.[0]) || l[n - 1] !== (R?.length ? R[R.length - 1] : p)) { l.length = 0; if (p) l.push(p); if (R) for (const r of R) l.push(r); } return l; }, get alive() { let n = 0; for (const a of M.actors) if (a.alive !== false) n++; return n; } };
  const E = G.events, me = () => G.player?.actor;
  const fresh = () => ({ kills: 0, walked: 0, highest: 0, drums: 0, treated: 0, allies: 0, bestOdds: 999, hits: 0, parries: 0, wounds: 0 });
  function set(p, state) { phase = p; if (state) G.state = state; E.emit('phase', { phase: p }); }
  const put = (s, yaw) => { const a = anchor(s); if (!a) return; const y = yaw ?? a.yaw; if (G.player?.place) G.player.place(a.pos, y); else { G.rig.position.set(a.pos.x, a.pos.y, a.pos.z); G.rig.rotation.set(0, y, 0); } if (!G.input.xr) G.input.look?.(0, 0); };
  M.put = put; M.home = () => anchor(G.world?.hall?.spawn || G.world?.hall?.start) || anchor(G.show?.hallSpawn) || { pos: new THREE.Vector3(), yaw: 0 };

  const falls = () => !!G.arena?.falls, word = () => G.arena?.words || {}, press = (l, s) => falls() ? G.frost?.lower(l, s) : G.water?.raise?.(l, s);
  const who = id => G.build?.who(id) || byId[id] || byId[FIRST_PICK];
  /** Before a reset: who the player is, and whose place among the twenty-four that takes. */
  function choose(id, saved) { G.build?.play(id, saved); const r = who(id); M.pick = r.id; G.player?.become?.(r); if (me()) me().rosterId = r.slot || r.id; return r; }
  /** {pick: roster id, or 'own' for the contestant you made, quick: true to skip straight to the doors, seed} */
  M.start = (o = {}) => { G.paused = false; const r = choose(o.pick || M.pick); opts = { quick: !!o.quick }; G.days?.set(o.mode ?? G.settings.mode ?? 'short', o.days ?? G.settings.days ?? 4); const seed = o.seed ?? ((o.quick && G.world?.readySeed) || (Date.now() ^ Math.random() * 1e9)); if (!o.quick) G.arena?.set(G.arena.of(seed)); G.reset(seed); wear(r); G.build?.setup(); rec.matches = (rec.matches || 0) + 1; rec.pick = r.id; save(); G.ui?.menu?.close?.(); E.emit('match-setup', { pick: r.id, quick: opts.quick }); if (opts.quick) { G.show?.simulate?.(true); G.build?.quick(); toDoors(); } else { put(M.home()); session = 0; if (!G.show?.pre?.start?.()) nextSession(); } };
  function wear(r) { const a = me(); if (!a) return; G.player.become?.(r); a.rosterId = r.slot || r.id; a.short = r.short; a.looks ||= r.looks; a.spec = r; if (!Object.keys(a.skill || {}).length) a.skill = { ...r.skill }; }
  M.become = (id, saved) => { choose(id, saved); };
  M.toMenu = () => { G.paused = false; opts = {}; G.reset(Date.now()); G.ui?.menu?.show('choose'); };
  M.skip = () => { if (G.show?.pre?.active) return G.show.pre.skip(); if (phase === 'practice' || phase === 'showcase') t = 0; };

  /** The show runs the days before the match: enter(phase, state, seconds) moves between its parts, toBoard() hands back. */
  M.enter = (p, state, secs = 0) => { t = secs; resting = false; set(p, state); }; M.toBoard = toBoard;
  function nextSession() { session++; resting = false; if (session > PLAN.sessions) { G.show?.practice?.end?.(); return toShowcase(); } t = PLAN.session; set('practice', 'practice'); G.show?.practice?.begin?.(session); G.audio?.play('bell'); }
  function toShowcase() { t = PLAN.showcase; put(G.world?.hall?.stage || M.home()); set('showcase', 'showcase'); G.show?.showcase?.begin?.(); G.audio?.play('chime'); }
  function toBoard() { G.show?.showcase?.end?.(); G.show?.simulate?.(false); G.show?.reveal?.(); if (!G.show?.pre?.last?.(toDoors)) toDoors(); }
  function toDoors() {
    G.uniform?.wear('arena'); // the last moment: the launch room may already have done it
    if (G.player && me()) { G.player.hands?.reset?.(); G.player.gear?.reset?.(); me().inv = {}; } // everyone enters empty-handed, whatever went into a pocket at practice
    const D = G.world?.spots?.doors || [], A = M.actors, order = A.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = G.rng() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    A.forEach((a, i) => { a.door = order[i]; const d = anchor(D[order[i]]); if (d && !a.isPlayer) { a.pos?.copy?.(d.pos); a.yaw = d.yaw; } }); held = anchor(D[me()?.door ?? 0]); if (held) { held = { pos: new THREE.Vector3().copy(held.pos), yaw: held.yaw }; put(held); } G.items?.scatter?.(); display(); M.clock = -PLAN.count; M.locked = true; last.copy(me()?.pos || G.rig.position); set('release', 'play'); M.stats = fresh(); G.audio?.play('chime');
  }
  // Gear lying flat on forty metres of concrete cannot be seen from the doors. The good pieces are stood up against the baffle blocks instead, where the outline shows.
  let flags = null; const GOOD = /^(sword|spear|trident|recurve|compound|fellingaxe|mace|machete|hatchet|combatknife|paddle|sickle)$/;
  // Made at the start, so its shader is ready long before the doors.
  // A strip of orange cloth on a thin steel stake: it sags from the stake in folds and is torn along its free edge.
  function makeFlags() { if (flags) return; const P = [], N = [], C = [], tri = (a, b, c, k) => { const u = new THREE.Vector3().subVectors(b.p, a.p), w = new THREE.Vector3().subVectors(c.p, a.p), n = u.cross(w).normalize(); for (const q of [a, b, c]) { P.push(...q.p.toArray()); N.push(...(q.n || n).toArray()); C.push(...k(q)); } }, v = (x, y, z) => ({ p: new THREE.Vector3(x, y, z) });
    const NX = 8, NY = 4, at = (i, j) => { const u = i / NX, t = j / NY, tear = i === NX ? [-.02, -.10, .01, -.14, -.04][j] : 0, x = u * .50 + tear; return v(x * (1 - .10 * u), 2.24 - t * (.34 - .07 * u) - u * u * .17, Math.sin(u * 8.5 + t * 1.1) * .055 * u + t * u * .05); }, cloth = q => { const f = .78 + .3 * Math.sin(q.p.x * 17 + q.p.y * 4) * .5; return [.42 * f, .085 * f, .014 * f]; }, X = Array.from({ length: NX + 1 }, (_, i) => Array.from({ length: NY + 1 }, (_, j) => at(i, j)));
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { const a = X[Math.min(NX, i + 1)][j].p.clone().sub(X[Math.max(0, i - 1)][j].p), b = X[i][Math.min(NY, j + 1)].p.clone().sub(X[i][Math.max(0, j - 1)].p); X[i][j].n = b.cross(a).normalize(); }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { tri(X[i][j], X[i][j + 1], X[i + 1][j + 1], cloth); tri(X[i][j], X[i + 1][j + 1], X[i + 1][j], cloth); }
    for (let i = 0; i < 5; i++) { const q = (k, y) => { const a = k / 5 * 6.2832; return { p: new THREE.Vector3(Math.cos(a) * .011, y, Math.sin(a) * .011), n: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)) }; }, steel = () => [.10, .085, .07]; tri(q(i, 0), q(i, 2.3), q(i + 1, 2.3), steel); tri(q(i, 0), q(i + 1, 2.3), q(i + 1, 0), steel); }
    const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); flags = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x080200, side: THREE.DoubleSide }), 40); flags.count = 0; flags.visible = false; flags.frustumCulled = false; G.scene.add(flags); }
  function display() {
    const I = G.items, W = G.world; if (!I?.all || !I.geometry || !W?.ground || !W.doors) return; const edge = [], used = [], st = W.start, [x0, x1, z0, z1] = st.ring ? [-7, 7, -7, 7] : [-48, 48, -111, -68]; for (let x = x0; x <= x1; x += .5) for (let z = z0; z < z1; z += .5) { const h = W.ground(x, 2, z), f = W.ground(x, 2, z - .5); if (h - f > .4 && h < 3) edge.push([x, f, z - .5]); }
    for (const it of [...I.all]) { const p = it.pos; if (it.holder || !GOOD.test(it.id) || (st.ring ? !st.has(p.x, p.z) : p.z > -66 || p.z < -116 || Math.abs(p.x) > 50)) continue; let b = null, bd = 160; for (const e of edge) { if (e[2] < p.z - 1.5) continue; const d = (e[0] - p.x) ** 2 + (e[2] - p.z) ** 2; if (d < bd && used.every(u => (u[0] - e[0]) ** 2 + (u[2] - e[2]) ** 2 > 2)) { bd = d; b = e; } } if (!b) continue; used.push(b);
      const g = I.geometry(it.id); g.boundingBox || g.computeBoundingBox(); let face = b[2]; while (face < b[2] + .6 && W.ground(b[0], 2, face) - b[1] < .4) face += .03; const len = g.boundingBox.max.z, tilt = .12, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + tilt, (G.rng() - .5) * .8, 0, 'YXZ')); I.remove(it); I.spawn(it.id, new THREE.Vector3(b[0], b[1] + len * .99 + .01, face - .06 - Math.max(0, .85 - len) * tilt), q); } M.displayed = used.length; if (!used.length) return;
    // One orange marker flag per piece: a single instanced draw, gone at the first surge.
    makeFlags();
    const m = new THREE.Matrix4(); flags.count = Math.min(40, used.length); used.slice(0, 40).forEach((b, i) => flags.setMatrixAt(i, m.makeRotationY(i * 1.7 % .9 - .45).setPosition(b[0] + .22, b[1], b[2] + .2))); flags.instanceMatrix.needsUpdate = true; flags.visible = true; }
  function open() { M.locked = false; M.clock = 0; openAt = G.time; G.world?.openDoors?.(); if (!G.world?.start?.ring) G.audio?.play('door', { pos: held?.pos }); G.audio?.play('horn'); E.emit('match-start', {}); set('hunt'); ns.at = PLAN.surges[0].at; ns.of = ns.at; }

  /** Which side of the coming line you stand on, in the same metres. */
  const stand = l => { const y = me()?.alive ? me().pos.y : null; return y === null ? '' : `. You are at ${Math.max(0, Math.round(y))} m`; };
  function water(dt) {
    const s = PLAN.surges[surge]; M.rising = Math.max(0, M.rising - dt); if (!s) { ns.in = Infinity; ns.level = undefined; } else {
      // With almost nobody left there is no reason to wait: bring the next rise forward, but never without the full warning.
      if (!warned && M.clock > 4 * MIN && M.alive <= (surge === 2 ? 4 : surge === 1 ? 5 : 6)) ns.at = Math.min(ns.at, M.clock + (G.days?.long ? M.alive <= 3 ? 8 * MIN : 1e9 : M.alive <= 3 ? 100 : 180)); ns.in = ns.at - M.clock; ns.level = s.level; ns.index = surge;
      if (!warned && ns.in <= PLAN.warn) { warned = true; E.emit('siren', { surge: surge + 1, level: s.level, in: ns.in }); G.ui?.toast(word().siren.replace('{m}', s.level) + stand(s.level), { icon: 'siren', col: '#5cc0d6', seconds: 7 }); }
      if (ns.in <= 0) { const l = s.level; surge++; warned = false; M.rising = PLAN.rise; if (flags) flags.visible = false; press(l, PLAN.rise); E.emit('surge', { surge, level: l }); const n = PLAN.surges[surge], base = ns.at; if (n) { ns.at = Math.max(n.at - (PLAN.surges[surge - 1].at - base), base + 4.5 * MIN); ns.of = ns.at - base; } if (surge === 3) set('finale'); } }
    if (surge >= 3 && !creeping && M.clock > Math.max(G.days?.long && M.alive <= 3 ? 0 : PLAN.creepAt, ns.at + 3.6 * MIN)) { creeping = M.closing = true; closeAt = M.clock; press(PLAN.creepTo, PLAN.creepFor); E.emit('siren', { surge: 4, level: PLAN.creepTo }); G.ui?.toast(word().last, { icon: 'siren', col: '#e2503a', seconds: 5 }); }
  }
  M.target = c => { const m = c / 60, A = PLAN.alive; for (let i = 1; i < A.length; i++) if (m < A[i][0]) return lerp(A[i - 1][1], A[i][1], (m - A[i - 1][0]) / (A[i][0] - A[i - 1][0])); return A[A.length - 1][1]; };
  // How a match is made to close. The towers light people up, then the cold takes anyone who will not come, and at the very end the last gate opens over the bridge itself.
  const come = new Map(); let litT = 0, flooded = false;
  function coming(a) { const g = M.gather; if (!g || !a.pos) return false; const d = Math.hypot(a.pos.x - g.x, a.pos.z - g.z), w = come.get(a); come.set(a, d); return d < 40 || !!a.mind?.fight || w !== undefined && d < w - 1.5; }
  // With two left there is nothing to wait for: they are called to one place within a minute, and soon the towers show each to the other. Three get a while longer to settle it.
  const LONE = 40, THREE_LEFT = 150, LIGHT = 40; let few = 0, callAt = 0, toldAt = -99;
  function call(dt) { if (M.calling || M.closing || M.clock < 150 || M.alive > 3) { if (M.alive > 3) few = 0; return; } few += dt * (M.alive < 3 ? THREE_LEFT / LONE : 1); if (few < THREE_LEFT) return; M.calling = true; callAt = M.clock; litT = 0; G.ui?.toast(word().last, { icon: 'siren', col: '#e2503a', seconds: 5 }); }
  function judge(dt) {
    call(dt); if ((M.closing && M.clock > closeAt + PLAN.light || M.calling && M.clock > callAt + LIGHT) && (litT -= dt) <= 0) { litT = 12; const a = me(); G.rivals?.light?.(); if (a?.alive && M.gather && (G.time - toldAt > 60 || G.time < toldAt) && Math.hypot(a.pos.x - M.gather.x, a.pos.z - M.gather.z) > 40) toldAt = G.time, G.ui?.toast('The towers have found you', { icon: 'eye', col: '#e2503a', seconds: 4 }); }
    const off = G.days?.long && M.closing ? Math.max(0, PLAN.creepAt - closeAt) : 0, now = M.clock + off; // a long match with hardly anyone left closes early, and everything after moves with it
    if (now < PLAN.hardEnd) return; const last = now > PLAN.last;
    if (!flooded && now > PLAN.flood && M.alive > 1) { flooded = true; const y = falls() ? G.arena.def.pressure.end : Math.max(PLAN.creepTo, M.gather?.y || 0) + 1.4; E.emit('siren', { surge: 5, level: y, in: 0 }); press(y, 35); G.ui?.toast(word().end, { icon: 'siren', col: '#e2503a', seconds: 5 }); }
    attrition -= dt; if (attrition > 0) return; attrition = last ? 4 : 6; let w = null, wv = 1e9; for (const a of M.actors) if (a.alive) { const near = coming(a); if (near && !last || a._judged > 7) continue; const v = (a.health?.blood ?? 5) + (a.vitals?.stamina ?? 1) + (a.isPlayer ? .4 : 0) - (near ? 0 : 9); if (v < wv) { wv = v; w = a; } } if (!w || M.alive < 2) return;
    const kind = G.arena?.def.pressure.harm?.[last ? 1 : 0] || 'cold', n = (w._judged = (w._judged || 0) + 1); if (n < (last ? 2 : 5) && G.combat?.damage) G.combat.damage(w, { part: 'chest', kind, amount: .2 + n * .08, by: null }); else if (G.combat?.kill) G.combat.kill(w, kind, null); else { w.alive = false; E.emit('death', { actor: w, by: null, cause: kind }); } }

  function fallen({ actor, by, cause }) {
    if (!actor || dead.has(actor) || G.state !== 'play' || phase === 'spar') return; dead.add(actor); actor.alive = false; const A = M.alive; actor.finish = A + 1; if (by?.isPlayer && !actor.isPlayer) M.stats.kills++; E.emit('left', { alive: A });
    if (actor.isPlayer) M.end({ won: false, place: A + 1, by, cause }); else if (A === 1 && me()?.alive) M.end({ won: true, place: 1 }); }
  M.end = r => { if (M.result) return; const a = me() || {}, s = M.stats ||= fresh(), time = Math.max(0, M.clock); M.result = { won: !!r.won, place: r.place || (r.won ? 1 : M.alive + 1), by: r.by && !r.by.isPlayer && !r.by.isCreature && r.by.name ? r.by : null, cause: r.cause, causeText: r.by?.isCreature ? CAUSE.bite : CAUSE[r.cause] || 'Killed', time, stats: s, build: G.build?.summary(), newRecords: [] };
    const N = M.result.newRecords, top = (k, v) => { if (v > (rec[k] || 0)) { if (v > .5 && rec.matches > 1) N.push(k); rec[k] = v; } }; top('longest', time); top('kills', s.kills); top('walked', s.walked); top('highest', s.highest); top('drums', s.drums); top('treated', s.treated); rec.best = Math.min(rec.best || 24, M.result.place); if (r.won) { rec.wins = (rec.wins || 0) + 1; rec.streak = (rec.streak || 0) + 1; rec.fastest = Math.min(rec.fastest || 1e9, time); } else rec.streak = 0; save();
    G.state = r.won ? 'won' : 'dead'; phase = 'over'; endT = r.won ? 5 : 6; E.emit('phase', { phase: 'over' }); E.emit('match-end', { result: M.result }); if (r.won) { G.audio?.play('horn'); G.audio?.play('crowd_cheer'); } };
  /** Keeps the results back for this many seconds, while something is still being said. */ M.hold = s => { if (phase === 'over') endT = s; };
  /** Something about how you play that the next match starts from. */ M.remember = o => { Object.assign(rec, o); save(); };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch {} };

  E.on('death', fallen); E.on('treat', ({ actor, by }) => { if (by?.isPlayer && actor && !actor.isPlayer && M.stats) M.stats.treated++; }); E.on('ally', ({ a, b }) => { if (M.stats && (a?.isPlayer || b?.isPlayer)) M.stats.allies++; }); E.on('hit', ({ by, target }) => { if (!M.stats) return; if (by?.isPlayer) M.stats.hits++; if (target?.isPlayer) M.stats.wounds++; });
  const replan = () => { if (G.days) Object.assign(PLAN, G.days.plan); if (falls()) { const c = G.arena.def.pressure; PLAN.surges = PLAN.surges.map((s, i) => ({ at: s.at, level: c.levels[i] })); PLAN.creepTo = c.last; } };
  /* the meant ground never came, so the match is played where it stands */ E.on('arena', () => { replan(); ns.level = PLAN.surges[surge]?.level; G.water?.reset?.(); G.frost?.reset(); });
  M.reset = () => { replan(); if (flags) flags.visible = false; phase = 'menu'; G.state = 'menu'; t = 0; session = 0; surge = 0; warned = false; creeping = M.closing = M.calling = false; few = callAt = 0; toldAt = -99; flooded = false; litT = 0; come.clear(); endT = -1; attrition = 0; dead = new Set(); held = null; M.clock = 0; M.rising = 0; M.pressure = 0; M.locked = false; M.result = null; M.stats = fresh(); ns.index = 0; ns.level = PLAN.surges[0].level; ns.at = ns.of = PLAN.surges[0].at; ns.in = Infinity; const h = M.home(); M.menuYaw = h.yaw; put(h); };
  G.save?.register('match', { version: 1,
    save: io => ({ clock: M.clock, phase, surge, warned, at: ns.at, of: ns.of, rising: M.rising, creeping, closeAt, calling: M.calling, callAt, few, attrition, flooded, litT, quick: !!opts.quick, stats: { ...M.stats }, last: io.v(last), out: M.actors.filter(a => a.alive === false).map(a => [io.ref(a), a.finish ?? null, a.cause ?? null, io.ref(a.killer?.isCreature ? null : a.killer)]) }),
    load(d, io) { wear(who(M.pick)); M.clock = d.clock; phase = d.phase; surge = d.surge; warned = d.warned; ns.at = d.at; ns.of = d.of; const s = PLAN.surges[surge]; ns.index = surge; ns.level = s?.level; ns.in = s ? ns.at - M.clock : Infinity; M.rising = d.rising; creeping = M.closing = d.creeping; M.calling = !!d.calling; callAt = d.callAt || 0; few = d.few || 0; closeAt = d.closeAt; attrition = d.attrition; flooded = d.flooded; litT = d.litT; opts = { quick: d.quick }; M.stats = { ...fresh(), ...d.stats }; io.to(last, d.last); M.locked = false; for (const [id, finish, cause, by] of d.out) { const a = io.actor(id); if (a) { a.alive = false; a.finish = finish; a.cause = cause; a.killer = io.actor(by); dead.add(a); } } } });
  M.update = dt => {
    if (G.show?.pre?.active) { if (t > 0) t -= dt; return; }
    if (phase === 'spar') return; // fight practice: spar.js starts and ends the rounds
    if (phase === 'practice') { t -= dt; if (t <= 0) { if (!resting) { G.show?.practice?.rest?.(session); G.audio?.play('buzzer'); if (session >= PLAN.sessions) nextSession(); else { resting = true; t = PLAN.gap; } } else nextSession(); } return; }
    if (phase === 'showcase') { t -= dt; if (t <= 0) toBoard(); return; }
    if (G.state === 'dead' || G.state === 'won') { if (endT > 0 && (endT -= dt) <= 0) G.ui?.menu?.show('results'); return; } if (G.state !== 'play') return;
    const c0 = M.clock; M.clock += dt; const a = me();
    if (M.locked) { const n = Math.ceil(-M.clock); if (n < Math.ceil(-c0) && n <= 10 && n > 0) { G.audio?.play('tick', { gain: 2, rate: n <= 3 ? 1.5 : 1 }); G.input.hands.left.pulse(.2, 20); G.input.hands.right.pulse(.2, 20); } if (held && a?.pos && Math.hypot(a.pos.x - held.pos.x, a.pos.z - held.pos.z) > .9) { const k = .85 / Math.hypot(a.pos.x - held.pos.x, a.pos.z - held.pos.z); G.rig.position.x += (held.pos.x + (a.pos.x - held.pos.x) * k) - a.pos.x; G.rig.position.z += (held.pos.z + (a.pos.z - held.pos.z) * k) - a.pos.z; } if (M.clock >= 0) open(); return; }
    water(dt); judge(dt); if (a?.pos) { const d = Math.hypot(a.pos.x - last.x, a.pos.z - last.z); if (d > .4) { if (d < 6) M.stats.walked += d; last.copy(a.pos); } if (a.pos.y > M.stats.highest) M.stats.highest = a.pos.y; if (a.odds < M.stats.bestOdds) M.stats.bestOdds = a.odds; }
    if ((poll -= dt) <= 0) { poll = .5; M.pressure = Math.max(-1, Math.min(1, (M.alive - M.target(M.clock)) / 4)); for (const x of M.actors) if (x.alive === false && !dead.has(x)) fallen({ actor: x, by: x.killer, cause: x.cause }); }
  };
  makeFlags(); return M;
}
