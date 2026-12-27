// Being on your side. Somebody who joined you stays with you, fights whoever comes at you if they have it in them, tells you quietly what you have not
// seen, binds your wounds, sits up while you sleep, and goes back to the agreed place when the two of you lose each other. Why they may still turn on you
// is in rivals-deals.js and rivals-until.js. The second half is what you said before the doors: it decides who lets you pass, helps you or keeps after you.
import * as THREE from 'three';
import { cl } from './rivals-bridge.js';
export const NEAR = 8, FAR = 14, LOSE = 60; // metres: together, too far apart, out of each other's reach
/** Wandering off is for people who are alone. */ const ROAM = new Set(['spread', 'lie', 'raid', 'hunt', 'search', 'seek', 'listen', 'special', 'steal', 'track', 'trapline', 'lurk', 'perch', 'overwatch', 'sabotage', 'reroute', 'rounds', 'scheme', 'lure', 'talk', 'store', 'follow']);
/** Errands: fine beside you, not worth leaving you for. */ const ERRAND = new Set(['loot', 'scavenge', 'drum', 'craft', 'mend', 'eat', 'drink', 'warm', 'sleep']);
export const WARM = .34, EASY = .14, COLD = -.2;
export function createSide(G, R, X, V, M) {
  const E = G.events, rnd = () => G.rng(), at = new THREE.Vector3(), S = R.side = { stats: {} }, P = () => R.player, count = k => { S.stats[k] = (S.stats[k] || 0) + 1; }; let tick = 0, warnT = 0, warned = new Map(), struck = null, struckT = -99, bands = new Map(), base = new Map(), lines = [], lineT = 0, met = new Set(), preT = 0;
  const speak = (r, what, text, pri = 1) => { r.mind.sayT = -99; return R.say(r, what, null, pri, text); }, tell = (text, icon = 'ally', col = '#93bd5c') => E.emit('toast', { text, icon, col, seconds: 6 }), any = L => L[rnd() * L.length | 0];
  const mine = r => { const p = P(); return !!(p?.alive && r.alive && r.allies.has(p)); };
  /** With you and meaning it, as far as anybody can see. */
  const steady = S.steady = r => mine(r) && r.mind.turnOn !== P() && r.mind.pact?.state !== 'going' && !R.gather;
  const apart = r => r.pos.distanceTo(P().pos);

  // --- staying together
  M.addGoal('beside', { hold: 2, want: (r, m) => { if (!steady(r) || r.sleeping || m.order || R.watch?.on?.r === r) return 0; const p = P(), k = m.know[p.ix], d = apart(r); if (d < LOSE) { k.t = Math.max(k.t, R.now - 2); k.pos.copy(p.pos); } /* they walk in your steps */ return d > 30 ? 1.2 : d > FAR ? 1.08 : d > NEAR ? .8 : .56; },
    run(r, m) { const p = P(), d = apart(r); if (m.act) return; if (d <= NEAR || m.failed && d < FAR) { m.failed = false; if (d < NEAR - 2 || !m.hasDest) V.stop(r); r.crouch = (p.crouch || 0) > .4 ? 1 : 0; S.carve(r); S.feed(r); return; } r.crouch = 0; m.failed = false; V.go(r, p.pos, d > 26 && (r.vitals.stamina ?? 1) > .2 ? 'run' : d > 12 ? 'jog' : 'walk', 3.5); } });
  /** What a wish weighs for somebody at your side; undefined leaves it as it was. Read by minds.weigh, so an AI's plans bend to it too. */
  S.weigh = (r, m, n, s) => { if (!steady(r)) return undefined; if (n === 'beside' || n === 'help') return s; if (n === 'flee') return m.threat && S.defends(r, m.threat) > 0 ? s * .4 : undefined; if (ROAM.has(n)) return 0; if (n === 'sleep' && P().sleeping) return 0; if (ERRAND.has(n)) return s > 1.15 || apart(r) < 11 ? s : s * .5;
    if (n === 'will') { const w = R.minds?.will(r); return w && (w.a === P() || w.do === 'help') ? undefined : 0; } return undefined; };

  /** Nobody is any use to you with empty hands: with nothing better, they cut a stake. */
  S.carve = r => { const m = r.mind; if (m.wep || m.act || m.fight || m.threat && m.threat.d < 20 || r.swimming || r.climbing || !G.items?.defs?.stake) return; M.act(r, 'craft', 12, () => { X.stash(r, 'stake', 1); R.arm(r); count('stake'); }); };
  /** You are hungry and nothing is after you: they look through the bushes round about and bring you half. */
  S.feed = r => { const m = r.mind, p = P(), id = X.rain() > .5 ? 'nuts' : 'berries'; if ((p.vitals?.food ?? 1) > .65 || G.survival?.poison?.on || m.act || m.fight || m.threat && m.threat.d < 25 || r.swimming || r.climbing || p.swimming || !G.items?.defs?.[id] || r.temper.honesty < .25 || R.now < (m.feedT ||= R.now + 25)) return; m.feedT = R.now + 200; const ground = G.arena?.falls && X.cold(); if (ground) return; /* nothing grows in the snow */
    M.act(r, 'forage', 9 - r.skill.track * 3, () => { if (!steady(r) || apart(r) > FAR) { m.feedT = R.now + 20; return; } r.vitals.food = cl((r.vitals.food ?? 1) + .12); put(r, id); speak(r, 'talk', any(['Here. Half each. Eat it now, not later.', 'Found these. I tried one first.', 'You look worse than me. Eat.'])); count('feed'); E.emit('ally-act', { rival: r, what: 'feed', item: id }); }); };

  // --- fighting beside you
  /** How much they want to help against this one, 0 for not. Nobody is made brave by a promise: the frightened, the badly hurt and those you wronged hang back. */
  S.defends = (r, k) => { const p = P(), a = k?.a; if (!a?.mind || !a.alive || !steady(r) || r.allies.has(a) || a.yielding) return 0; const on = a.mind.fight?.foe === p, by = struck === a && R.now - struckT < 12; if (!on && !by || apart(r) > 30 || a.pos.distanceToSquared(p.pos) > 500) return 0; const m = r.mind;
    const v = .66 + r.temper.nerve * .3 + r.temper.warmth * .25 + (R.kin?.bond(r) || 0) * .35 + Math.max(0, m.trust[p.ix]) * .2 - m.fear * .4 - m.grudge[p.ix] * .5 - (r.health.blood < 3 ? .4 : 0) - (m.wep || r.style === 'grapple' ? 0 : .25) - (by && !on ? .1 : 0); return v > .62 ? cl(v, 0, 1.4) : 0; };
  E.on('hit', ({ target: a, by }) => { if (by?.isPlayer && a?.mind) { struck = a; struckT = R.now; } });
  function guard(r) { const m = r.mind, p = P(); for (const k of m.know) { const a = k.a; if (!a?.mind || !a.alive || a.mind.fight?.foe !== p || a.pos.distanceToSquared(p.pos) > 500 || apart(r) > 30) continue; k.t = R.now; k.pos.copy(a.pos); k.d = Math.min(k.d, r.pos.distanceTo(a.pos)); k.foe = p; k.yielded = k.unreach = 0; if (r.pos.distanceToSquared(a.pos) < 400) k.see = true;
      const key = r.id + a.id; if (m.fight || R.now - (warned.get('f' + key) ?? -99) < 30) continue; warned.set('f' + key, R.now); if (r.sleeping) M.wake(r, p); m.think = 0; m.wait = 0; m.act = null; if (S.defends(r, k) > 0) { speak(r, 'talk', any(['Get off them!', 'With you! I’m with you!', 'Leave them alone!', 'Two of us! Look, there are two of us!'])); count('defend'); E.emit('ally-act', { rival: r, what: 'defend', against: a }); } else { speak(r, 'talk', any(['I can’t. I’m sorry, I can’t.', 'I can’t move. Run! Run!', 'You’re on your own with that one.'])); count('froze'); E.emit('ally-act', { rival: r, what: 'froze', against: a }); } } }

  // --- a second pair of eyes
  const side = a => { const p = P(), dx = a.x - p.pos.x, dz = a.z - p.pos.z, d = Math.hypot(dx, dz) || 1, y = p.yaw || 0, f = (-Math.sin(y) * dx - Math.cos(y) * dz) / d, s = (Math.cos(y) * dx - Math.sin(y) * dz) / d; return { f, d, word: f < -.5 ? 'Behind you' : s > .5 ? 'On your right' : s < -.5 ? 'On your left' : 'Ahead' }; };
  function look(r) { const m = r.mind, p = P(); if (R.now < warnT || m.fight || p.sleeping || apart(r) > 18) return; let b = null, bd = 48;
    for (const k of m.know) { const a = k.a; if (!a?.mind || !a.alive || !k.see || R.now - k.t > 1 || p.allies.has(a) || a.sleeping || a.yielding || k.yielded > R.now || k.d > bd || R.now - (warned.get(a.id) ?? -99) < 70) continue; const w = side(a.pos); if (w.f > .75 && w.d < 16) continue; /* you are looking right at them */ bd = k.d; b = { a, w, wep: k.wep }; }
    const c = m.beast; if (!b && c && m.beastD < 20 && R.now - (warned.get(c) ?? -99) > 70) b = { a: c, w: side(c.pos), beast: c.kind }; if (!b) return; warned.set(b.beast ? c : b.a.id, R.now); warnT = R.now + 22; const wp = b.wep && X.def(b.wep)?.name?.toLowerCase(), who = b.beast ? b.beast[0].toUpperCase() + b.beast.slice(1) : r.known !== false && b.w.d < 24 ? b.a.short : 'Somebody', shut = b.a.mind?.fight?.foe === p;
    speak(r, 'talk', shut ? `${b.w.word}!` : `${b.w.word}. ${who}${wp ? `, with ${/^[aeiou]/.test(wp) ? 'an' : 'a'} ${wp}` : ''}.`); m.lookAt = b.a; m.lookT = R.now + 3; count('warn'); E.emit('warned', { rival: r, about: b.a, where: b.w.word }); }

  // --- lost, and found again
  function lost(r) { const m = r.mind, p = P(), q = m.pact; if (apart(r) < LOSE || p.sleeping) { m.lostT = 0; return; } m.lostT ||= R.now; if (R.now - m.lostT < 25 || !q || m.fight) return; m.lostT = 0; if (R.pact.regroup(r)) { count('regroup'); tell(`You lost ${r.short}. They will wait ${R.pact.where(q)}`, 'ally', '#cdb04e'); } }

  /** Something in your hands, if you have nothing and they have two. */
  function arm(r) { const p = P(), m = r.mind; if (m.armed || !r.held || apart(r) > 5 || m.fight || Object.keys(p.inv || {}).some(id => p.inv[id] > 0 && X.isWeapon(id)) || ['left', 'right'].some(h => p.held?.[h] && X.isWeapon(p.held[h].def?.id || p.held[h].id))) return; const id = Object.keys(r.inv).find(i => i !== m.wep && r.inv[i] > 0 && X.isWeapon(i)); if (!id || r.temper.honesty < .3) return; m.armed = true; X.spend(r, id); put(r, id); speak(r, 'talk', 'You can’t walk around with empty hands. Take this.'); count('arm'); E.emit('ally-act', { rival: r, what: 'arm', item: id }); }
  const put = (r, id) => { const p = P(); at.subVectors(p.pos, r.pos).setY(0).normalize().multiplyScalar(.7).add(r.pos); at.y += .3; const it = G.items?.spawn?.(id, at.clone()); if (it) it.gift = R.now + 90; tell(`${r.short} put down ${(X.def(id)?.name || id).toLowerCase()} for you`, 'hand'); return it; };
  S.put = put;
  E.on('sleep', ({ actor }) => { if (!actor?.isPlayer) return; const r = R.list.find(r => steady(r) && !r.sleeping && apart(r) < 14 && !r.mind.fight); if (r) { r.mind.sayT = -99; R.say(r, 'watch', null, 1); count('watch'); E.emit('ally-act', { rival: r, what: 'watch' }); } });
  /** However you met, the two of you share from now on. */
  E.on('ally', ({ a, b }) => { const p = P(); if (!p || G.state !== 'play') return; for (const r of R.list) if (r.allies.has(p) && !r.mind.pact && (a === r || b === r || a === p || b === p)) R.pact.adopt(r); });

  // --- what you said before the doors
  const so = () => G.show?.social, trust = r => so()?.trust(r) ?? 0, bandOf = v => v >= WARM ? 'warm' : v >= EASY ? 'easy' : v <= COLD ? 'cold' : '';
  const NEWS = { warm: r => [`${r.short} trusts you. They will help you in there`, 'ally', '#93bd5c'], easy: r => [`${r.short} will leave you alone in there`, 'hand', '#cdb04e'], cold: r => [`${r.short} has something against you now`, 'target', '#e2503a'], '': r => [`${r.short} is not sure about you any more`, 'back', '#c9c2ae'] };
  /** Said once, when it changes, and only about somebody you had to do with. */
  S.before = dt => { if ((preT -= dt) > 0) return; preT = 1; if (!P() || !so() || !G.show.pre?.active) return; if (lines.length && (lineT -= 1) <= 0 && !G.show.talk?.on) { tell(...lines.shift()); lineT = 6; }
    for (const r of R.list) { const v = trust(r); if (!base.has(r.id)) { base.set(r.id, v); continue; } if (Math.abs(v - base.get(r.id)) < .1) continue; const b = bandOf(v), was = bands.get(r.id) || ''; if (b === was) continue; bands.set(r.id, b); if (so().plans.some(q => q.rival === r) || so().threats.has(r.id)) continue; lines = lines.filter(l => l.r !== r); const l = NEWS[b](r); l.r = r; lines.push(l); E.emit('stance', { rival: r, stance: b }); } };
  S.stance = r => bands.get(r?.id) || '';
  S.open = () => { lines = []; const L = R.list.filter(r => bands.get(r.id) && !r.mind.pact); let hunt = R.list.some(r => r.mind.vendetta === 'hunt'); for (const r of L) { const m = r.mind, k = m.know[P().ix], b = bands.get(r.id); if (m.vendetta) continue; if (b === 'cold') { const bold = r.temper.nerve + r.temper.temper > .95; m.vendetta = bold && !hunt ? 'hunt' : bold ? null : 'avoid'; if (m.vendetta === 'hunt') { hunt = true; tell(`${r.short} will come for you`, 'target', '#e2503a'); } } else k.yielded = R.now + (b === 'warm' ? 900 : 420); } };
  const HELLO = { warm: ['It’s you. I was hoping it would be you.', 'Don’t run. It’s me. We talked, remember?', 'I said I’d help you. I meant it.'], easy: ['You were decent to me in there. Go on. I didn’t see you.', 'Not you. I don’t want to fight you. Go.', 'We’re all right, you and me. Just keep walking.'], cold: ['You should have been nicer when it cost nothing.', 'I remember what you said to me.'], shy: ['Stay away from me. I mean it.', 'No. Not you. Don’t come any closer.'] };
  function hello(r) { const p = P(), m = r.mind, k = m.know[p.ix], b = bands.get(r.id); if (!b || met.has(r.id) || m.fight || r.sleeping || r.yielding || m.parley || R.dealing || !k.see || k.d > 14 || R.now < R.t0 + 40 || r.allies.has(p) || Math.abs(r.pos.y - p.pos.y) > 3) return; if (b !== 'cold' && (m.grudge[p.ix] > .5 || !(k.yielded > R.now))) return; met.add(r.id); speak(r, 'talk', any(HELLO[m.vendetta === 'avoid' ? 'shy' : b])); m.lookAt = p; count('hello ' + b); let gave = null;
    if (b === 'warm') { m.wait = R.now + 9; const id = Object.keys(r.inv).find(i => i !== m.wep && r.inv[i] > 0 && (X.isFood(i) || X.isMed(i))) || Object.keys(r.inv).find(i => i !== m.wep && r.inv[i] > 0 && (X.isWeapon(i) && i !== 'rock' || /^(rope|filter|bottle|lighter|jacket|torch)$/.test(i))); if (id && k.d < 9) { X.spend(r, id); put(r, id); gave = id; } else { const g = R.gossip(r, p, false); if (g) { m.next = { t: R.now + 4, x: g.about.short, d: g.d }; gave = 'word'; } } if (p.allies.size < 3 && !r.allies.size) m.joinT = R.now + 8; } else if (b === 'easy') m.wait = R.now + 3; E.emit('hello', { rival: r, stance: b, gave }); }

  S.step = dt => { if ((tick -= dt) > 0) return; tick = .5; const p = P(); if (!p?.alive || G.state !== 'play') return;
    for (const r of R.list) { if (!r.alive) continue; const m = r.mind; if (m.lookT && R.now > m.lookT) { m.lookT = 0; if (!m.fight) m.lookAt = null; } if (m.next && R.now > m.next.t) { const n = m.next; m.next = null; if (!m.fight) { r.mind.sayT = -99; R.say(r, 'tell', { x: n.x, d: n.d }, 1); } } if (m.joinT && R.now > m.joinT) { m.joinT = 0; if (!m.fight && !r.allies.has(p) && r.pos.distanceToSquared(p.pos) < 200 && !R.dealing) R.parley(r, p); }
      if (!r.allies.has(p)) { if (bands.size) hello(r); const k = m.know[p.ix]; if (bands.has(r.id) && k.yielded > R.now && m.grudge[p.ix] > .55) k.yielded = 0; continue; } if (!steady(r)) continue; guard(r); if (r.sleeping) continue; look(r); lost(r); arm(r); } };
  S.reset = () => { S.stats = {}; warned = new Map(); struck = null; struckT = -99; tick = warnT = lineT = preT = 0; bands = new Map(); base = new Map(); lines = []; met = new Set(); };
  G.save?.register?.('side', { version: 1, save: () => ({ bands: [...bands], met: [...met] }), load(d) { S.reset(); bands = new Map(d.bands || []); met = new Set(d.met || []); } });
  return S;
}
