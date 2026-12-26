// What a saved match holds beyond the systems that look after themselves: people, what they built, animals, and standing with the public.
// Plain fields (numbers, words, yes or no, short lists of them) on a person or a mind are saved without being named here, so a new one needs no work.
// Anything pointing at another person, thing or place is named. Paths, fights, open talks and jobs in hand are not saved: people think again.
import * as THREE from 'three';
import { PASTS } from './rivals-speech.js';
import { SPONSORS } from './show-sponsors.js';
const flat = v => typeof v === 'number' && !Number.isNaN(v) || typeof v === 'string' || typeof v === 'boolean', r4 = v => typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : v;
/** The plain fields of an object. */
export function plain(o, skip) { const r = {}; for (const k in o) { if (skip?.has(k)) continue; const v = o[k]; if (flat(v)) r[k] = r4(v); else if (Array.isArray(v) && v.length < 65 && v.every(flat)) r[k] = v.map(r4); } return r; }
const words = s => new Set(s.split(' '));
// who they are never changes; _starve, _tox and _faint belong to the 'forage' part
const PERSON = words('id name short sex age area trade tradeName isPlayer ix height wants reason weakness style alive finish cause hidden speaking poseNow heldShown swing climbing swimming falling yielding sleeping _starve _tox _faint _d fumble fresh wep');
const MIND = words('goal goalT goalUntil pi hasDest arrived failed failMark noPath lostN been queued jam prog progT stepD gT direct swimF fails gait hidden hinted dice nSee');
const KNOW = words('see d'), VECS = ['heard', 'spot', 'home', 'lastPrint'], LISTS = ['trust', 'grudge', 'debt', 'turn', 'hinted', 'dice', 'allyT'], CREATURE = words('id name kind isCreature group settled hidden shadow');

export function registerParts(G) {
  const V = () => new THREE.Vector3(), at = V(), P = () => G.player;
  // --- people
  const wound = (w, io) => ({ ...plain(w), by: io.ref(w.by?.isCreature ? null : w.by), latched: false });
  function person(a, io) { const h = a.health, o = { id: io.ref(a), x: plain(a, PERSON), pos: io.v(a.pos), yaw: r4(a.yaw || 0), up: !!(a.climbing || a.falling || a.isPlayer && P()?.mode !== 'ground' && !P()?.swimming), h: plain(h), parts: plain(h.parts), wounds: h.wounds.map(w => wound(w, io)), lastBy: io.ref(h.lastBy?.isCreature ? null : h.lastBy), v: plain(a.vitals), inv: { ...a.inv }, pad: plain(a.padding || {}), skill: plain(a.skill), allies: io.refs(a.allies) };
    if (a.isPlayer) { const g = P().gear?.slots || { belt: [] }; o.hands = [io.uid(a.held.left), io.uid(a.held.right)]; o.slots = [io.uid(g.back), io.uid(g.hip), ...g.belt.map(io.uid)]; }
    const m = a.mind; if (m) { o.m = plain(m, MIND); o.vec = VECS.map(k => io.v(m[k])); for (const k of LISTS) o[k] = [...m[k]].map(r4); o.camp = io.v(m.camp); o.been = (m.been || []).map(io.v); o.was = io.refs(m.allyWas); o.fav = io.ref(m.fav); o.kill = io.ref(m.lastKill); if (a.pastDef) o.past = PASTS.indexOf(a.pastDef);
      o.know = m.know.map(k => k.t > -1e8 || k.dead ? { a: io.ref(k.a), x: plain(k, KNOW), pos: io.v(k.pos), foe: io.ref(k.foe) } : null).filter(Boolean); }
    return o; }
  function restore(o, io) { const a = io.actor(o.id); if (!a) return; const h = a.health, dead = a.alive === false; Object.assign(a, o.x); io.to(a.pos, o.pos); a.yaw = o.yaw; a.sleeping = a.climbing = a.swimming = a.falling = false; a.snared = a.grabbed = a.yielding = null;
    if (o.up) { const g = G.world?.ground?.(a.pos.x, a.pos.y, a.pos.z); if (g > -100) a.pos.y = g; } // nobody hangs on a trunk through a save: they start again at its foot
    Object.assign(h, o.h); Object.assign(h.parts, o.parts); h.wounds.length = 0; o.wounds.forEach((w, i) => h.wounds.push({ ...w, uid: `s${i}${o.id}`, by: io.actor(w.by) })); h.lastBy = io.actor(o.lastBy); a.vitals = { ...o.v }; a.inv = { ...o.inv }; a.padding = { ...o.pad }; a.skill = { ...o.skill }; a.allies.clear(); for (const b of io.actors(o.allies)) a.allies.add(b); a.eye?.copy(a.pos); if (a.eye) a.eye.y += 1.6;
    if (a.isPlayer) { const p = P(); p.place(a.pos, a.yaw); const [l, r] = o.hands.map(io.item), t = p.hands?.take; if (t) { if (l) t('left', l); if (r) t('right', r); o.slots.forEach((u, i) => { const it = io.item(u); if (it) p.gear.hang?.(i, it); }); } return; }
    const m = a.mind; if (!m) return; Object.assign(m, o.m, { goal: null, goalUntil: 0, act: null, fight: null, path: null, hasDest: false, arrived: true, gait: 'still', parley: null, held: null, holding: null }); VECS.forEach((k, i) => io.to(m[k], o.vec[i])); for (const k of LISTS) m[k].set(o[k]); m.dest.copy(a.pos); if (o.up) m.gy = a.pos.y; m.allyWas = new Set(io.actors(o.was)); m.fav = io.actor(o.fav); m.lastKill = io.actor(o.kill);
    a.pastWith = a.pastDef = m.past = null; if (o.past >= 0) { a.pastWith = m.past = G.player?.actor || null; a.pastDef = PASTS[o.past]; G.rivals.past = { rival: a, kind: a.pastDef.kind, text: a.pastDef.name }; }
    for (const k of o.know) { const who = io.actor(k.a), n = who && m.know[who.ix]; if (n) { Object.assign(n, k.x); io.to(n.pos, k.pos); n.foe = io.actor(k.foe); } } a.fresh = true; m.camp = o.camp ? io.to(V(), o.camp) : null; m.been = (o.been || []).map(d => io.to(V(), d)); m.wep = o.m.wep ?? null; if (!dead && m.wep) { G.rivals.arm(a); m.wepS = o.m.wepS; } }
  G.save.register('people', { version: 1,
    save(io) { const R = G.rivals, K = R?.pact?.list || []; return { all: (G.match?.actors || []).map(a => person(a, io)), r: R?.core?.save(), traps: (R?.traps || []).map(t => ({ at: io.v(t.pos), by: io.ref(t.by), kind: t.kind })),
      pacts: K.filter(q => q.state !== 'over').map(q => ({ who: io.ref(q.rival), x: plain(q), pos: io.v(q.pos), plan: plan(q.plan, io) })) }; },
    load(d, io) { const R = G.rivals; if (R) R.past = null; for (const o of d.all) restore(o, io); if (!R) return; R.core?.load(d.r); if (R.traps) for (const t of d.traps) R.traps.push({ pos: io.to(V(), t.at), by: io.actor(t.by), kind: t.kind }); R.traps?.splice(0, R.traps.length, ...R.traps.filter(t => t.by));
      for (const q of d.pacts) { const r = io.actor(q.who); if (!r) continue; const o = { ...q.x, rival: r, pos: q.pos && io.to(V(), q.pos), plan: unplan(q.plan, io), beats: 0 }; r.mind.pact = o; R.pact.list.push(o); } R.alive = G.match.alive; G.combat?.dirty?.(); } });
  const plan = (p, io) => p && { ...plain(p), meet: p.meet && { ...plain(p.meet), pos: io.v(p.meet.pos?.pos || p.meet.pos) }, signal: p.signal && plain(p.signal), share: p.share && plain(p.share) }, unplan = (p, io) => p && { ...p, meet: p.meet && { ...p.meet, pos: p.meet.pos && io.to(V(), p.meet.pos) } };

  // --- fires, traps, shelters, crates, rafts and ropes
  G.save.register('places', { version: 1,
    save: io => (G.survival?.placed || []).map(x => ({ kind: x.kind, at: io.v(x.pos), yaw: r4(x.yaw), x: plain(x, words('id kind yaw gone dead glint opening smoke tell')), by: io.ref(x.by), seen: io.refs(x.spotted), vel: x.vel && io.v(x.vel), moor: x.moor && io.v(x.moor), rope: x.rope })),
    load(d, io) { const B = G.survival?.build; if (!B) return; for (const o of d) { const r = o.rope, x = B.place(o.kind, io.to(at, o.at), null, { yaw: o.yaw, stage: o.x.stage, fuel: o.x.fuel, lit: false, lock: o.x.lock, loot: o.x.loot, keepY: true, ...(r ? { radius: r.radius, y: r.y, center: r.center && io.to(V(), r.center), normal: r.normal && io.to(V(), r.normal) } : {}) }); if (!x) continue; const lit = o.x.lit, sprung = o.x.sprung, heat = o.x.heat; Object.assign(x, o.x, { lit: false }); if (!o.x.loot && x.kind === 'crate') x.loot = null; x.by = io.actor(o.by); x.spotted = new Set(io.actors(o.seen)); if (o.vel) io.to(x.vel, o.vel); if (o.moor) x.moor = io.to(V(), o.moor);
        if (lit) { B.ignite(x, x.by); x.heat = heat; } else if (x.kind === 'fire' && x.fuel <= 0) B.props.swap(x.p, 'ash'); if (sprung) { x.hold = 0; const n = { snare: 'snaresprung', deadfall: 'deadfalldown', spikes: 'spikesdown', alarm: 'alarm' }[x.kind]; if (n) B.props.swap(x.p, n); } if (x.kind === 'crate') B.crate(x); if (x.by && !x.by.isPlayer && G.rivals?.known && ['snare', 'deadfall', 'spikes', 'alarm'].includes(x.kind)) G.rivals.known.push(x); } } });

  // --- animals: where each one is and how hurt. What it was thinking is gone; a pack stays a pack.
  G.save.register('animals', { version: 1,
    save(io) { const C = G.creatures; if (!C?.packs) return null; const one = c => ({ kind: c.kind, at: io.v(c.pos), yaw: r4(c.yaw), alive: c.alive, hp: r4(c.hp), meat: c.meat, scale: r4(c.scale), bleed: r4(c.bleed || 0), bloody: r4(c.bloody || 0), lame: c.lame, side: c.p.side, died: c.diedAt });
      return { packs: C.packs.map(p => ({ m: p.m.filter(c => C.list.includes(c)).map(one), lost: r4(p.lost), anger: r4(p.anger) })).filter(p => p.m.length), solo: C.list.filter(c => !c.group && !c.pack).map(one), groups: C.groups.map(g => ({ kind: g.kind, at: io.v(g.pos), m: g.m.map(m => [m.alive, m.meat, !!m.hidden, io.v(m.pos)]) })) }; },
    load(d, io) { const C = G.creatures; if (!d || !C?.clear) return; C.clear(); const put = (c, o) => { if (!c) return; io.to(c.pos, o.at); c.eye?.copy(c.pos); Object.assign(c, { yaw: o.yaw, hp: o.hp, meat: o.meat, scale: o.scale, bleed: o.bleed, bloody: o.bloody, lame: o.lame }); if (!o.alive) { c.alive = false; c.state = 'dead'; c.speed = c.want = 0; c.p.side = o.side; c.p.dead = 1; c.diedAt = o.died; } };
      for (const p of d.packs) { const L = C.spawn('wolf', io.to(at, p.m[0].at), p.m.length); p.m.forEach((o, i) => put(L[i], o)); const k = L[0]?.pack; if (k) { k.lost = p.lost; k.anger = p.anger; k.alive = p.m.filter(o => o.alive).length; k.lead = L.find(c => c.alive) || L[0]; } }
      const lead = {}; for (const o of d.solo) { const c = C.spawn(o.kind, io.to(at, o.at), 1)[0]; put(c, o); if (c && o.alive && (o.kind === 'boar' || o.kind === 'deer')) c.lead = lead[o.kind] ||= c; }
      for (const g of d.groups) { const k = C.spawn(g.kind, io.to(at, g.at), 1)[0]; if (k) k.m.forEach((m, i) => { const s = g.m[i]; if (!s) return; m.alive = s[0]; m.meat = s[1]; m.hidden = s[2]; io.to(m.pos, s[3]); if (!m.alive) m.p.dead = 1; }); } } });

  // --- the public: sponsors' support, favour, promises, the earned drum, and drums on their way. Gifts and backers have parts of their own.
  G.save.register('public', { version: 1,
    save(io) { const S = G.show; if (!S?.core) return null; const X = S.social, c = X.core.save(); return { ...S.core.save(io), fav: c.fav.map(([a, v]) => [io.ref(a), v]), trust: c.trust.map(([a, v]) => [io.ref(a), v]), n: c.n, claims: plain(X.claims), vows: X.vows.map(v => plain(v)), threats: [...X.threats], praised: [...X.praised], plans: X.plans.map(p => ({ who: io.ref(p.rival), p: plan(p, io) })), said: X.said.map(s => plain(s)), lies: X.lies.map(l => plain(l)),
      drums: S.drums.filter(k => !k.gift && k.state !== 'open').map(k => ({ to: io.ref(k.actor), by: k.sponsor.id, items: [...k.items], x: plain(k, words('id gift noise items')), pos: io.v(k.pos), line: io.v(k.line) })) }; },
    load(d, io) { const S = G.show; if (!d || !S?.core) return; const X = S.social, L = l => l.map(([a, v]) => [io.actor(a), v]).filter(x => x[0]); S.core.load(d, io); S.judgedOnce = true; X.core.load({ fav: L(d.fav), trust: L(d.trust), n: d.n }); X.claims = d.claims; X.vows = d.vows; X.threats = new Set(d.threats); X.praised = new Set(d.praised); X.said = d.said; X.lies = d.lies; X.plans = d.plans.map(p => ({ ...unplan(p.p, io), rival: io.actor(p.who) })).filter(p => p.rival);
      for (const o of d.drums) { const a = io.actor(o.to), s = SPONSORS.find(x => x.id === o.by), k = a && S.send(a, s, { items: o.items, tier: o.items.length }); if (!k) continue; a.gifts = Math.max(0, (a.gifts || 1) - 1); Object.assign(k, o.x); io.to(k.pos, o.pos); io.to(k.line, o.line); if (k.state !== 'travel' && k.state !== 'lower') { k.sound?.stop(.05); k.sound = null; } } G.ui?.toast?.(null); } });
}
