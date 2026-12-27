// The people running the show. One of them has picked you out and talks to you. When it goes quiet they push contestants together, and when
// you are short of something they put it where it costs you. Always a warning, always a way out, never a hit out of nowhere.
import * as THREE from 'three';
import { createVoice, number, ordinal } from './show-producers-voice.js';
import { createOffers, way } from './show-producers-offer.js';
const V = () => new THREE.Vector3(), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function createProducers(G) {
  const live = [], P = V(), v = V(), anchorAt = V(), lures = new Map(); let dull = 0, cool = 0, still = 0, cuts = 0, turn = 0, stage = null, lastKind = '', tick = 0, warned = 0, told = 0, hush = 0, gap = 100, spoke = new Set(), queue = [], kills = 0, day = 0, lonely = 0;
  const me = () => G.player?.actor, rivals = () => (G.rivals?.list || []).filter(r => r.alive && r.pos), near = (p, r) => rivals().filter(a => a.pos.distanceTo(p) < r), wet = q => G.water?.depth?.(q.x, q.y, q.z) ?? 0, rain = () => +G.weather?.rain || 0;
  const voice = createVoice(G), D = { lure: (r, o) => { lures.set(r, o); if (r.mind) r.mind.think = Math.min(r.mind.think ?? 0, 0); }, excite: n => X.excite(n) }, offers = createOffers(G, voice, D);
  /** Longer matches leave longer silences between one push and the next, and longer still at night. */
  const pace = () => (G.days?.pick?.(1, G.days.night ? 3.4 : 2.1) ?? 1);
  const X = { live, voice, offers, get boredom() { return dull; }, get still() { return still; }, get cooling() { return cool; }, get lonely() { return lonely; }, get handler() { return voice.who; }, get pace() { return pace(); },
    excite(n) { dull = Math.max(0, dull - n); },
    /** Make a rival want to be somewhere for a while: fire behind them (fireballs.js) does this. */ draw: (r, o) => D.lure(r, o),
    /** Where the Organizers have made a rival want to be, or null: { pos, item?, until, w, near, gait }. Asked by the rivals' own minds. */
    lure(r) { const l = lures.get(r); if (!l) return null; if (G.time > l.until || l.who && !l.who.alive || l.item && (l.item.holder || l.item.gone || l.item.state !== 'ground')) { lures.delete(r); return null; } if (l.who?.pos && l.who.pos.distanceToSquared(l.pos) > 60 && l.track !== false) l.pos.copy(l.who.pos); return l; },
    /** kind: 'fire' | 'wall' | 'bridge' | 'animals'. Never lands on anyone: there is always a warning first. A wall needs o.toward and walks that way. */
    provoke(kind, pos, o = {}) {
      const ev = { kind, pos: V().copy(pos), t: 0, warn: o.warn ?? (kind === 'bridge' ? 9 : 7), life: kind === 'fire' ? 75 : 90, r: 0, fires: [], done: false, bridge: null, by: null, hurt: new Map() };
      if (kind === 'wall') { if (!o.toward || live.some(e => e.kind === 'wall')) return null; ev.dx = o.toward.x - pos.x; ev.dz = o.toward.z - pos.z; const L = Math.hypot(ev.dx, ev.dz) || 1; ev.dx /= L; ev.dz /= L; ev.far = Math.min(45, Math.max(24, L - 14)); ev.go = 0; ev.span = 0; }
      if (kind === 'bridge') { let b = null, bd = 1e9; for (const x of G.world?.bridges || []) { if (!(x.hp > 0) || !x.a || !x.b) continue; v.addVectors(x.a.pos || x.a, x.b.pos || x.b).multiplyScalar(.5); const d = v.distanceTo(pos); if (d < bd) { bd = d; b = x; ev.pos.copy(v); } } if (!b) return null; ev.bridge = b; } if (live.length > 3) return null; live.push(ev); G.audio?.play('chime', { pos: ev.pos, gain: 1.4 }); lastKind = kind; if (kind === 'bridge') cuts++; if (kind === 'fire' || kind === 'wall') G.fx?.smoke?.(ev.pos); if (kind === 'animals') G.audio?.play(G.rng() < .5 ? 'wolf_howl' : 'boar_squeal', { pos: ev.pos }); if (!o.quiet && me()?.pos?.distanceTo(ev.pos) < 60) G.ui?.toast(kind === 'fire' ? 'Smoke' : kind === 'wall' ? 'Fire behind you' : kind === 'bridge' ? 'Bridge charge armed' : 'Something is being driven this way', { icon: kind === 'fire' || kind === 'wall' ? 'warm' : kind === 'bridge' ? 'no' : 'track', col: '#ff8c4a', seconds: 4 }); return ev;
    },
    clear() { for (const e of live) stop(e); live.length = 0; lures.clear(); for (const r of G.rivals?.list || []) r._mine = false; voice.reset(); offers.clear(); dull = still = cuts = lonely = 0; lastKind = ''; cool = 80; turn = 0; stage = null; warned = told = hush = kills = day = 0; gap = 100; spoke = new Set(); queue = []; X.stage = X.gather = null; if (G.match) G.match.gather = null; },
    /** Plain data for a saved match. What is burning at that moment is not kept. */
    save: io => ({ dull, lonely, cool: Math.max(20, cool), still, cuts, lastKind, gap, hush, kills, day, warned, spoke: [...spoke], mine: rivals().filter(r => r._mine).map(io.ref), voice: voice.save(), offers: offers.save(io) }),
    load(d, io) { if (!d) return; for (const e of live) stop(e); live.length = 0; lures.clear(); queue = []; told = 0; still = d.still || 0; lonely = d.lonely || 0; hush = d.hush || 0; warned = d.warned || 0; if (me()?.pos) anchorAt.copy(me().pos); for (const r of d.mine || []) { const x = io.actor(r); if (x) x._mine = true; } dull = d.dull || 0; cool = Math.max(20, d.cool || 0); cuts = d.cuts || 0; lastKind = d.lastKind || ''; gap = d.gap || 100; kills = d.kills || 0; day = d.day || 0; spoke = new Set(d.spoke || []); voice.load(d.voice); offers.load(d.offers, io); },
    update(dt) {
      if (G.state !== 'play' || G.match?.locked) { return; } const a = me(); cool -= dt; dull += dt; tick -= dt; hush += dt; lonely += dt;
      if (a?.pos) { if (a.pos.distanceTo(anchorAt) > 14) { anchorAt.copy(a.pos); if (told > 0) { told = 0; voice.say('moved'); hush = 0; warned = G.time; } still = 0; } else if (!a.sleeping) still += dt; }
      for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; e.t += dt; if (step(e, dt)) { stop(e); live.splice(i, 1); } }
      if (told > 0 && (told -= dt) <= 0) { told = 0; if (a?.alive && fair(a)) punish(a); }
      offers.update(dt, calm(a), pace()); for (let i = queue.length - 1; i >= 0; i--) if ((queue[i].t -= dt) <= 0) { const q = queue.splice(i, 1)[0]; if (a?.alive) { voice.say(q.key, q.vars); hush = 0; } }
      if (tick <= 0) { tick = 2; if (a?.alive) { if (near(a.pos, 25).some(r => !a.allies?.has(r))) lonely = 0; talk(a); } plan(a); }
    } };
  const stop = e => { for (const f of e.fires) f?.stop?.(); e.fires.length = 0; };
  const siren = () => G.match?.nextSurge?.in < 90 || G.match?.rising > 40, fair = a => !!a?.alive && (a.health?.blood ?? 5) > 3.4 && (a.vitals?.warmth ?? 1) > .22 && !a.sleeping;
  /** Nobody is swinging at you, the gates are not about to open, and you are awake: a fair moment to ask you something. */
  const calm = a => !!a?.alive && !a.sleeping && !siren() && G.match.clock > 200 && !G.match.closing && !G.match.calling && told <= 0 && hush > 12 && !G.ui?.choosing && !near(a.pos, 16).some(r => !a.allies?.has(r));
  const g = V(); function burns(e, x, z, y0, size) { const y = G.world?.ground?.(x, y0 + 1.5, z); g.set(x, Number.isFinite(y) ? y : y0, z); return wet(g) > 0 ? null : G.fx?.fire?.(g.clone(), size); }
  function scorch(e, hit) { if ((e.burn = (e.burn || 0) - 0) > 0) return; e.burn = 1; G.events.emit('noise', { pos: e.pos, loudness: .35, by: null }); for (const a of G.match?.actors || []) if (a.alive && a.pos && hit(a.pos) && (G.water?.depth?.(a.pos.x, a.pos.y, a.pos.z) ?? 0) < .3) { const n = (e.hurt.get(a) || 0) + 1; e.hurt.set(a, n); if (n > 1) G.combat?.damage?.(a, { part: n % 2 ? 'legL' : 'legR', kind: 'burn', amount: .07, point: a.pos, by: null }); } }
  function step(e, dt) {
    if (e.t < e.warn) { if ((e.kind === 'fire' || e.kind === 'wall') && Math.random() < dt * 2) G.fx?.smoke?.(e.kind === 'wall' ? v.set(e.pos.x - e.dz * (Math.random() - .5) * 20, e.pos.y, e.pos.z + e.dx * (Math.random() - .5) * 20) : e.pos); if (e.kind === 'bridge') { e.bridge.sway?.(.35); if (Math.floor(e.t) !== Math.floor(e.t - dt)) { G.audio?.play('tick', { pos: e.pos, gain: 3, rate: 1 + e.t * .1 }); G.fx?.spark?.(e.pos); } } return false; }
    if (e.kind === 'bridge') { const b = e.bridge; if (b.hp > 0) { b.cut?.(); if (b.hp > 0) b.hp = 0; G.audio?.play('rope_snap', { pos: e.pos }); G.audio?.play('bridge_fall', { pos: e.pos }); } return true; }
    if (e.kind === 'animals') { G.creatures?.drive?.(G.rng() < .55 ? 'wolf' : 'boar', e.pos); G.events.emit('noise', { pos: e.pos, loudness: .7, by: null }); return true; }
    e.burn = (e.burn || 0) - dt;
    // A wall: nine fires in a line, walking slower than you do. Go where it points, or round either end; it stops at water, on steep ground and in heavy rain.
    if (e.kind === 'wall') {
      if (!e.lit) { e.lit = true; G.audio?.play('ignite', { pos: e.pos, gain: 1.4 }); for (let i = 0; i < 9; i++) { const s = (i - 4) * 2.6, f = burns(e, e.pos.x - e.dz * s, e.pos.z + e.dx * s, e.pos.y, 2); e.fires.push(f || {}); if (f) { e.span++; G.world?.decal?.(f.pos.clone(), P.set(0, 1, 0), 'scorch', 1.6); } } if (!e.span) return true; }
      if (e.go < e.far) { const d = Math.min(.7 * dt, e.far - e.go), was = e.go; e.go += d; e.pos.x += e.dx * d; e.pos.z += e.dz * d; const mark = Math.floor(e.go / 2.5) !== Math.floor(was / 2.5); for (const f of e.fires) if (f.pos) { f.pos.x += e.dx * d; f.pos.z += e.dz * d; if (mark) { const y = G.world?.ground?.(f.pos.x, f.pos.y + 1.6, f.pos.z); if (!Number.isFinite(y) || Math.abs(y - f.pos.y) > 1.8 || (G.water?.depth?.(f.pos.x, y, f.pos.z) ?? 0) > 0) { f.stop?.(); f.pos = null; continue; } f.pos.y = y; G.world?.decal?.(f.pos.clone(), P.set(0, 1, 0), 'scorch', 1.4); } } } else e.end ??= e.t + 8;
      scorch(e, p => e.fires.some(f => f.pos && Math.hypot(p.x - f.pos.x, p.z - f.pos.z) < 1.35 && Math.abs(p.y - f.pos.y) < 2.2)); return e.t > (e.end ?? e.life) || rain() > .75 || !e.fires.some(f => f.pos);
    }
    // Fire: a ring that widens slowly enough to walk away from, and dies at the water's edge or in heavy rain.
    e.r = Math.min(9, (e.t - e.warn) * .22 + 1.2); const want = Math.min(6, 1 + e.r * .7 | 0); while (e.fires.length < want) { const an = e.fires.length * 2.4, r = e.fires.length ? e.r * .8 : 0, f = burns(e, e.pos.x + Math.cos(an) * r, e.pos.z + Math.sin(an) * r, e.pos.y - 1, 1.6); e.fires.push(f || {}); if (f) { G.world?.decal?.(f.pos?.clone?.() || g.clone(), P.set(0, 1, 0), 'scorch', 1.6); G.audio?.play('ignite', { pos: g }); } }
    scorch(e, p => flat(p, e.pos) < e.r * .75 && Math.abs(p.y - e.pos.y) < 2.5);
    return e.t > e.life * (1 - .5 * rain());
  }
  // The last stage: one bridge high in the trees is lit and called. Everything else is taken away, a piece at a time, starting with whoever is farthest from it.
  const mid = b => v.addVectors(b.a.pos || b.a, b.b.pos || b.b).multiplyScalar(.5), high = () => (G.world?.bridges || []).filter(b => b.hp > 0 && !b.broken && mid(b).y > (G.water?.level ?? 0) + .2 && mid(b).y > 16);
  function close(a) {
    if (cool > 0) return; const L = (G.match.actors || []).filter(x => x.alive && x.pos); if (L.length < 2) return; let T = high(); const ice = G.arena?.falls && (G.world?.lake || { x: 0, z: -32 }); if (ice) { T = []; if (!X.gather) { X.stage = stage = null; X.gather = V().set(ice.x, 0, ice.z); X.gather.y = G.world?.height?.(ice.x, ice.z) ?? 0; G.match.gather = X.gather; if (a?.alive && !spoke.has('last')) { spoke.add('last'); queue.push({ t: 5, key: G.arena.words.final }); } } } else if (!T.length) return; else if (!stage || !T.includes(stage)) { let bs = 1e9; for (const b of T) { mid(b); let n = 0; for (const x of L) n += Math.hypot(x.pos.x - v.x, x.pos.z - v.z); if (n < bs) { bs = n; stage = b; } } X.stage = stage; X.gather = V().copy(mid(stage)); G.match.gather = X.gather; if (a?.alive && !spoke.has('last')) { spoke.add('last'); queue.push({ t: 5, key: 'last' }); } }
    const H = X.gather, far = p => Math.hypot(p.x - H.x, p.z - H.z); cool = 26; turn++; G.audio?.play('horn', { pos: H }); G.fx?.spark?.(H); G.events.emit('noise', { pos: H, loudness: 1, by: null }); G.rivals?.hear?.(H, 1, null);
    // Two or three left: the one nearest to you is given away, as you are to them: your coach sees them on a camera and says where from the way you face. Without a coach the producers only say that they come.
    if (a?.alive && G.match.alive <= 3 && turn > 1 && turn % 2 === 0) { const r = rivals().filter(r => !a.allies?.has(r)).sort((x, y) => flat(x.pos, a.pos) - flat(y.pos, a.pos))[0]; if (r && flat(r.pos, a.pos) > 22) { const S = G.show, at = S?.draw?.coach && S.steer?.side?.(r.pos), n = r.short, close = flat(r.pos, a.pos) < 70; hush = 0; if (at) S.draw.say(close ? `${n} is close. ${at[0].toUpperCase() + at.slice(1)}. Weapon up.` : `I have ${n} on a camera. Far off, ${at}, and looking for you too.`); else voice.say(close ? 'foundnear' : 'found', { x: r }); } }
    if (turn % 2) { T = T.filter(b => b !== stage).sort((x, y) => far(mid(y)) - far(mid(x))); const b = T.find(b => !a?.alive || mid(b).distanceTo(a.pos) > 9); if (b && T.length > 3) { X.provoke('bridge', V().copy(mid(b))); return; } }
    const out = L.filter(x => far(x.pos) > 9).sort((x, y) => far(y.pos) - far(x.pos))[0]; if (!out) return; const an = Math.atan2(out.pos.z - H.z, out.pos.x - H.x), r = out.isPlayer ? 13 : 1.5, p = V().set(out.pos.x + Math.cos(an) * r, out.pos.y + .2, out.pos.z + Math.sin(an) * r); X.provoke('fire', p, { warn: 8 }); }
  // --- pushes
  const settle = p => { p.x = Math.max(-118, Math.min(118, p.x)); p.z = Math.max(G.world?.start?.low(-66) ?? -66, Math.min(118, p.z)); const y = G.world?.ground?.(p.x, p.y + 2, p.z); if (Number.isFinite(y)) p.y = y; return p; }, behind = (p, to, r, slip = 0) => { const an = Math.atan2(p.z - to.z, p.x - to.x) + slip; return settle(V().set(p.x + Math.cos(an) * r, p.y, p.z + Math.sin(an) * r)); };
  const kindFor = pos => { const K = []; if (wet(pos) < .05 && rain() < .7) K.push('wall', 'fire'); K.push('animals'); if (cuts < 4 && G.match.surge >= 1 && (G.world?.bridges || []).filter(b => b.hp > 0).length > 3) K.push('bridge'); const k = K.filter(k => k !== lastKind); return (k.length ? k : K)[G.rng() * (k.length || K.length) | 0]; };
  /** Drives you toward the nearest person who is not yours, and draws that person toward you. */
  function pushMe(a, kind) {
    const far = rivals().filter(r => !a.allies?.has(r)).sort((x, y) => flat(x.pos, a.pos) - flat(y.pos, a.pos)); const r = far.find(r => flat(r.pos, a.pos) > 18) || far[0]; if (!r) return false; const pos = behind(a.pos, r.pos, 17 + G.rng() * 5, (G.rng() - .5) * .5); if (flat(pos, a.pos) < 13) return false; kind ||= wet(pos) < .05 && rain() < .7 && lastKind !== 'wall' && G.rng() < .6 ? 'wall' : kindFor(pos); if (kind === 'bridge') kind = 'animals'; if (kind !== 'animals' && (wet(pos) > .05 || Math.abs(pos.y - a.pos.y) > 5)) kind = 'animals';
    if (!X.provoke(kind, pos, { toward: r.pos })) return false; if (flat(r.pos, a.pos) < 95) D.lure(r, { pos: V().lerpVectors(a.pos, r.pos, .3), until: G.time + 70, w: .6, near: 4 }); voice.say(kind === 'animals' ? 'animals' : 'push', { x: r, way: G.show?.steer?.side(r.pos) || way(a.pos, r.pos) }); hush = 0; return true; }
  /** Two people who have been keeping apart are walked into each other. */
  function pushPair(a) {
    const L = rivals().filter(r => !r.sleeping && (!a?.pos || flat(r.pos, a.pos) > 30)); if (!L.length) return false; const r = L[G.rng() * L.length | 0], o = L.filter(x => x !== r && !r.allies?.has(x) && flat(x.pos, r.pos) < 95).sort((x, y) => flat(x.pos, r.pos) - flat(y.pos, r.pos))[0], pos = o ? behind(r.pos, o.pos, 16) : behind(r.pos, { x: 0, z: 26 }, 16); if (a?.pos && flat(pos, a.pos) < 13) return false;
    let kind = kindFor(pos); if (kind === 'bridge' && a?.pos && (G.world.bridges).some(b => b.hp > 0 && mid(b).distanceTo(a.pos) < 9)) return false; if (kind === 'wall' && !o) kind = 'fire'; if (!X.provoke(kind, pos, { toward: o?.pos })) return false; if (o) for (const x of [r, o]) D.lure(x, { pos: V().lerpVectors(r.pos, o.pos, .5), until: G.time + 60, w: .58, near: 5 }); if (a?.alive && voice.since > 60 && G.rng() < .5) { voice.say(kind === 'bridge' ? 'bridge' : 'pushother'); hush = 0; } return true; }
  function punish(a) { warned = G.time; if (pushMe(a, wet(a.pos) > .05 || rain() > .7 ? 'animals' : 'wall')) { cool = 90 * pace(); dull *= .35; still = 0; } }
  function plan(a) {
    if (G.match?.closing || G.match?.calling) return close(a); if (!G.match || G.match.clock < 150 || siren()) return; const k = pace(), press = G.match.pressure || 0;
    // Sitting in one place: told once, given twenty-five seconds, then moved.
    if (a && told <= 0 && fair(a) && still > 125 && G.time - warned > 230 * k && !offers.now && !live.length && !near(a.pos, 18).length) { told = 25; warned = G.time; voice.say('still'); hush = 0; G.ui?.toast?.('Move. 25 seconds', { icon: 'clock', col: '#e2503a', seconds: 8 }); G.audio?.play('buzzer', { pos: a.pos, gain: .5 }); return; }
    // Nobody has come within twenty-five metres of you for a good while: that is dull whatever the others are doing.
    if (a && told <= 0 && lonely > 170 * k && cool < 45 * k && fair(a) && !offers.now && !G.ui?.choosing && pushMe(a)) { cool = Math.max(cool, 80 * k); lonely = 30; dull *= .5; return; }
    if (cool > 0 || told > 0 || dull < (150 - press * 70 - (G.settings.difficulty ?? 1) * 12) * k) return;
    // Leave people alone who are hurt, already fighting, choosing, or trying to rest after a wound.
    const onMe = fair(a) && !offers.now && !G.ui?.choosing && G.rng() < .55 && !near(a.pos, 18).length; if (onMe ? pushMe(a) : pushPair(a)) { cool = (105 - press * 35) * k; dull *= .35; } }
  // --- what is said to you, and when. Long silences are left alone.
  const E = G.events, on = (a, key, vars, t = 4) => queue.push({ t, key, vars }), once = k => !spoke.has(k) && spoke.add(k);
  E.on('death', ({ actor, by }) => { const a = me(); if (G.state !== 'play' || G.match?.locked || !a?.alive || !actor || actor === a) return; const X_ = G.show?.social; if (by === a) { kills++; const friend = X_?.talked?.has?.(actor) || X_?.talked?.has?.(actor.id) || X_?.plans?.some(p => p.rival === actor); on(a, friend ? 'killedfriend' : 'killed', { x: actor }); if (kills === 1 && X_?.vows?.some(q => /kill|mercy/.test(q.kind))) queue[queue.length - 1].key = 'vow'; } else if (a.allies?.has?.(actor) || actor._mine) on(a, 'allydead', { x: actor, n: number(Math.round(flat(actor.pos, a.pos))) }, 5); });
  E.on('ally', ({ a, b }) => { const o = a?.isPlayer ? b : b?.isPlayer ? a : null; if (o) o._mine = true; }); E.on('betray', ({ a, b }) => { for (const x of [a, b]) if (x) x._mine = false; });
  function talk(a) {
    const c = G.match.clock, k = pace(); if (queue.length || told > 0 || siren()) return; if (c > 28 && once('hello')) { voice.say('hello'); hush = 0; return; }
    const d = G.days?.long && !G.days.night ? G.days.day | 0 : 0; if (d > day) { day = d; if (d > 1) { voice.say('day', { n: number(d), left: cap(number(G.match.alive ?? 24)) }); hush = 0; return; } }
    if (hush < gap * k || voice.since < 45 || offers.now?.kind === 'table' || G.ui?.choosing) return; const so = G.show?.social, fr = [...a.allies || []].filter(r => r.alive), W = [], w = (key, n, vars) => W.push([key, n, vars]);
    if (a.place && c < 420 && once('sheet')) w(a.place <= 6 ? 'high' : 'low', 9, { rank: cap(ordinal(a.place)) }); else if ((G.match.alive ?? 24) <= 5 && once('few')) w('few', 9, { left: cap(number(G.match.alive)) });
    if ((a.vitals?.food ?? 1) < .38) w('hungry', 3); const ad = G.survival?.advise?.(a); if ((a.health?.blood ?? 5) < 4 || ad?.need === 'bleeding' && ad.urgency > .6) w('hurt', 3); if (fr.length) w('ally', 2, { x: fr[0] }); else if (!near(a.pos, 30).length) w('alone', 1.6);
    if (so?.said?.some(s => s.family) && !spoke.has('family2')) w('family', 2.4); if (so?.vows?.some(q => !q.broken && /kill|mercy/.test(q.kind)) && !spoke.has('vow')) w('vow', 2); if (so?.lies?.length && !spoke.has('lied')) w('lied', 2); if (!W.length) return;
    let n = 0; for (const x of W) n += x[1]; n *= G.rng(); const pick = W.find(x => (n -= x[1]) <= 0) || W[0]; if (pick[0] === 'family') spoke.add(spoke.has('family') ? 'family2' : 'family'); else if (pick[0] === 'vow' || pick[0] === 'lied') spoke.add(pick[0]); voice.say(pick[0], pick[2]); hush = 0; gap = 90 + G.rng() * 80; }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  G.save?.register?.('organizers', { version: 1, save: X.save, load: X.load });
  return X;
}
