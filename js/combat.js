// Fighting: what a hit does to a body, who dies and why. Swings and blocks are in combat-blade.js, everything that flies in combat-shot.js,
// bows in combat-bow.js, hands on another person in combat-grapple.js.
// Damage amounts run 0..1: about .1 is a bruise or a scratch, .35 a wound that needs treating, .7 ruins a limb, 1 ends most fights.
import * as THREE from 'three';
import { shapeOf, dmg } from './combat-shape.js';
import { createBlades } from './combat-blade.js';
import { createShots } from './combat-shot.js';
import { createBows } from './combat-bow.js';
import { createArmor } from './combat-armor.js';
import { createGrapple } from './combat-grapple.js';
import { workFrom, haft, heft, jolts } from './combat-ways.js';
const V = () => new THREE.Vector3(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, UP = new THREE.Vector3(0, 1, 0);
const TOUGH = { head: 1.25, neck: 1.5, chest: .85, belly: .85, armL: 1, armR: 1, handL: 1.25, handR: 1.25, legL: .9, legR: .9, footL: 1.1, footR: 1.1 };
const SHOCK = { cut: .75, pierce: .85, blunt: 1, bite: .8, burn: 1, cold: .1, drown: .35 };
// stand-in body for anyone without a model: part, radius, two ends as [side, height, forward]
const DUMMY = [['head', .115, [0, 1.56, .02], [0, 1.64, .02]], ['neck', .065, [0, 1.40, 0], [0, 1.48, 0]], ['chest', .17, [0, 1.12, 0], [0, 1.30, 0]], ['belly', .155, [0, .92, 0], [0, 1.05, 0]], ['armL', .05, [-.21, 1.36, 0], [-.27, 1.08, .02]], ['armL', .045, [-.27, 1.08, .02], [-.22, .95, .24]], ['handL', .05, [-.22, .95, .24], [-.21, .95, .33]], ['armR', .05, [.21, 1.36, 0], [.27, 1.08, .02]], ['armR', .045, [.27, 1.08, .02], [.22, .95, .24]], ['handR', .05, [.22, .95, .24], [.21, .95, .33]], ['legL', .08, [-.1, .88, 0], [-.11, .48, .02]], ['legL', .06, [-.11, .48, .02], [-.11, .1, 0]], ['footL', .05, [-.11, .05, 0], [-.12, .05, .16]], ['legR', .08, [.1, .88, 0], [.11, .48, .02]], ['legR', .06, [.11, .48, .02], [.11, .1, 0]], ['footR', .05, [.11, .05, 0], [.12, .05, .16]]].map(([part, r, a, b]) => ({ part, r, la: a, lb: b, a: new THREE.Vector3(), b: new THREE.Vector3() }));

export function create(G) {
  const C = { extra: [], damageLog: null }, w = V(), d1 = V(), p13 = V(), t = V(), u = V(), out = { part: '', point: V(), dist: 0 }, mid = V();
  let list = [], listT = -1;
  /** Everyone who can be hurt. `extra` holds practice figures and test stand-ins. */
  C.actors = () => { if (listT === G.time && list.length) return list; listT = G.time; list.length = 0; const me = G.player?.actor; if (me) list.push(me); for (const r of G.rivals?.list || []) list.push(r); for (const x of C.extra) list.push(x); return list; };
  let beasts = [], beastT = -1; const tg = [];
  /** Actors plus animals. */
  C.targets = () => { if (G.time - beastT > .25 || G.time < beastT) { beastT = G.time; beasts.length = 0; for (const c of G.creatures?.list || []) if (Array.isArray(c.m)) beasts.push(...c.m); else beasts.push(c); } tg.length = 0; for (const a of C.actors()) tg.push(a); for (const c of beasts) if (c.pos && c.alive !== false) tg.push(c); return tg; };
  C.dirty = () => { listT = -1; };
  const def = i => !i ? null : typeof i === 'string' ? G.items?.defs?.[i] || { id: i } : i.def || (i.dmg ? i : G.items?.defs?.[i.id]) || i; C.def = def;

  // ray against a capsule: distance along the ray or -1
  function rayCap(o, d, max, c) { // closest approach is enough for body parts this thin
    d1.subVectors(c.b, c.a); p13.subVectors(o, c.a); const l = d1.lengthSq(), b = d1.dot(d), e = d1.dot(p13), f = d.dot(p13), den = l - b * b; let s = den > 1e-7 ? cl((b * e - f * l) / den, 0, max) : 0, q = l > 1e-9 ? cl((b * s + e) / l) : 0; s = cl(b * q - f, 0, max); const x = o.x + d.x * s - c.a.x - d1.x * q, y = o.y + d.y * s - c.a.y - d1.y * q, z = o.z + d.z * s - c.a.z - d1.z * q, D = x * x + y * y + z * z; if (D > c.r * c.r) return -1; return Math.max(0, s - Math.sqrt(c.r * c.r - D)); }
  function capsOf(a) { if (a.isPlayer) return G.player.caps; const h = (a.height || a.looks?.height || 1.75) / 1.75, c = Math.cos(a.yaw || 0), s = Math.sin(a.yaw || 0), down = !a.alive || a.down > 0; for (const k of DUMMY) for (const [l, o] of [[k.la, k.a], [k.lb, k.b]]) { let x = l[0], y = l[1] * h, z = l[2]; if (down) { z = y - .9; y = .14; } o.set(a.pos.x + x * c - z * s, a.pos.y + y, a.pos.z - x * s - z * c); } return DUMMY; }
  C.caps = capsOf;
  /** First body part of `a` on a ray, as {part, point, dist}, or null. The result object is reused. */
  C.hitActor = (a, o, d, max) => {
    if (!a?.pos) return null; mid.copy(a.pos); mid.y += .9; const al = cl(t.subVectors(mid, o).dot(d), 0, max); if (u.copy(o).addScaledVector(d, al).distanceToSquared(mid) > 2.2) return null;
    if (a.isCreature && !a.body?.hit) return null; if (!a.isPlayer && a.body?.hit) { const h = a.body.hit(o, d, max); if (!h || h.dist > max) return null; out.part = h.part; out.point.copy(h.point); out.dist = h.dist; return out; }
    let best = -1; for (const c of capsOf(a)) { const s = rayCap(o, d, max, c); if (s >= 0 && (best < 0 || s < best)) { best = s; out.part = c.part; } } if (best < 0) return null; out.dist = best; out.point.copy(o).addScaledVector(d, best); return out; };
  /** World position of a body part, into `v`. */
  C.partPos = (a, part, v) => { const n = !a.isPlayer && a.body?.parts?.[part]; if (n?.getWorldPosition) return n.getWorldPosition(v); for (const c of capsOf(a)) if (c.part === part) { v.lerpVectors(c.a, c.b, .5); if (part[0] !== 'a' && part[0] !== 'l') return v; w.copy(v); } return v.copy(w); };
  const sk = (a, k) => { const v = a?.skill?.[k]; return typeof v === 'number' ? cl(v) : .3; }; C.skill = sk;

  // Nobody is hurt in the hall, on the board or once the match is won.
  const lethal = () => !G.match || G.state === 'play' || G.state === 'dead';
  C.damage = (a, o) => {
    if (a && a.alive !== false && !a.isCreature && !lethal()) { G.events.emit('struck', { ...o, target: a }); feel(a, o, o.amount || 0); if (o.dir?.isVector3 && !a.isPlayer) a.body?.jerk?.(o.part || 'chest', o.dir, Math.max(.12, o.amount || 0)); } if (!a || a.alive === false || !a.isCreature && !lethal()) return null; const { part = 'chest', kind = 'cut', by = null } = o; let amount = o.amount || 0; if (!(amount > 0)) return null;
    if (a.isCreature) { a.damage?.(o); G.events.emit('hit', { target: a, by, part, kind, amount, point: o.point }); return amount; } // animals keep their own health
    const h = a.health, point = o.point?.isVector3 ? o.point : C.partPos(a, part, V()), dir = o.dir?.isVector3 ? o.dir : UP; h.parts ||= {}; h.wounds ||= []; const pad = a.padding?.[part]; if (typeof pad === 'number' && kind !== 'drown' && kind !== 'cold') amount *= 1 - cl(pad, 0, .6); if (a.worn) amount *= armor.through(a, { ...o, part, kind, by, point });
    if (a.isPlayer && G.settings.difficulty !== undefined && by) amount *= .6 + .4 * cl(G.settings.difficulty, 0, 2); const sev = cl(amount), v = a.vitals || {}; const steady = sk(a, 'steady');
    const whole = a.isPlayer && !!by?.mind && (part === 'head' || part === 'neck' || part === 'chest') && (h.parts[part] ?? 1) > .6 && !(a.down > 0); // a first blow there leaves the player hurt and reeling, with a chance to answer; the next one can kill
    h.parts[part] = cl((h.parts[part] ?? 1) - amount * (TOUGH[part] || 1) * (kind === 'blunt' ? .55 : kind === 'cold' || kind === 'drown' ? .25 : .85), 0, 1);
    const into = o.into, all = into ? cl(sev + into.severity) : sev; /* the same wound going deeper, not another one */
    let wound = null; if (into) { into.severity = into.amount = all; into.t = G.time; into.bleeding = undefined; delete into.uid; /* survival works out the bleeding again */ } else if (kind !== 'drown' && kind !== 'cold' && sev > .03) { wound = { part, kind, severity: sev, amount: sev, by, stuck: o.stuck || null, t: G.time }; h.wounds.push(wound); if (h.wounds.length > 14) { let m = 0; for (let i = 1; i < h.wounds.length; i++) if (h.wounds[i].severity < h.wounds[m].severity) m = i; h.wounds.splice(m, 1); } }
    a.shock = cl((a.shock || 0) + sev * (SHOCK[kind] ?? .8) * (part === 'head' ? 1.5 : 1) * (1.25 - .7 * steady), 0, 1.2); if (kind === 'blunt' && part === 'head') v.daze = cl((v.daze || 0) + sev * .8); if (v.stamina !== undefined) v.stamina = cl(v.stamina - sev * .22);
    if (kind === 'blunt' && by) { const s = /^(arm|hand)/.test(part) && (part.endsWith('L') ? 'left' : 'right'); if (s) (a.numb ||= { left: 0, right: 0 })[s] = cl(a.numb[s] + sev * 1.3); /* a struck arm goes numb and comes back */ else if (part === 'chest' || part === 'belly') { if (v.stamina !== undefined) v.stamina = cl(v.stamina - sev * .3); /* the breath is knocked out of them */ } } a.hitBy = by; a.hitT = G.time; if (by && !a.isPlayer) { if (sev > .08 && a.mind && !(a.down > 0)) { const l = Math.hypot(dir.x, dir.z); if (l > .2) { const v = (.7 + 1.9 * Math.min(1, sev)) * (kind === 'blunt' ? 1.3 : kind === 'pierce' ? .7 : 1) / l; a.shoved = { x: dir.x * v, z: dir.z * v }; } } (a.hitAt ||= V()).copy(point); (a.hitDir ||= V()).copy(dir).multiplyScalar(kind === 'pierce' ? 1.6 + sev : kind === 'blunt' ? 2.2 + 3.2 * sev : 2 + 2 * sev); } if (by) h.lastBy = by;
    if (whole) h.parts[part] = Math.max(h.parts[part], .2);
    // what cannot be survived is not instant either, except to the brain
    let kill = null; if (whole && part !== 'chest' && all > .7) { v.daze = cl((v.daze || 0) + .35); if (part === 'neck') a.mortal = Math.min(a.mortal || 99, 13); } else if (part === 'head') { if (kind === 'pierce' && all > .72 || kind === 'cut' && all > .85 || kind === 'blunt' && all > .92 || h.parts.head <= 0 && all > .3) kill = kind; } else if (part === 'neck') { if (all > .95) kill = kind; else if (all > .5 && (kind === 'cut' || kind === 'pierce' || kind === 'bite')) a.mortal = Math.min(a.mortal || 99, 13 - all * 8); } else if (part === 'chest') { if (kind === 'pierce' && all > .74) a.mortal = Math.min(a.mortal || 99, 17 - all * 11); else if (kind === 'cut' && all > .9) a.mortal = Math.min(a.mortal || 99, 20); else if (h.parts.chest <= 0 && all > .25) kill = kind; } if (a.mortal && (by || !a.mortalBy)) a.mortalBy = by; if (kind === 'drown') { a.drowned = (a.drowned || 0) + sev; if (a.drowned > .95) kill = 'drown'; }
    // blood
    const wet = kind === 'cut' ? 1 : kind === 'pierce' || kind === 'bite' ? .8 : kind === 'blunt' ? (part === 'head' ? .4 : sev > .6 ? .15 : 0) : 0; const gore = G.settings.gore ?? 1; if (wet && gore > 0) { const am = (by?.isPlayer ? .22 + .78 * sev : sev) * wet * gore * (part === 'neck' ? 1.8 : 1); G.fx?.blood?.(point, dir, am); if (sev > .15) splash(point, dir, am); if (by?.isPlayer && point.distanceTo(G.player.actor.eye) < 1.7) G.player.hands.stain(am * .22); if (a.isPlayer) G.player.hands.stain(am * (part[0] === 'a' || part[0] === 'h' ? .5 : .15)); }
    a.body?.wound?.(part, kind, sev, point, dir); if (!a.isPlayer && by && kind !== 'drown' && kind !== 'cold') a.body?.jerk?.(part, dir, Math.max(.12, sev) * (kind === 'blunt' ? 1.35 : kind === 'pierce' ? .75 : 1)); const mine = by?.isPlayer && !a.isPlayer, push = sev * (kind === 'blunt' ? 2.6 : 1.1) + (mine && kind !== 'pierce' ? .5 : 0); if (mine) kill = kill || spent(a, kind, sev, by, dir);
    if (a.isPlayer) { const P = G.player, rx = -P.fwd.z, rz = P.fwd.x, side = -(dir.x * rx + dir.z * rz); P.flash(cl(.25 + sev * .9), kind === 'blunt' && part === 'head' ? cl(sev * 1.1) : 0, cl(side, -1, 1)); const L = part.endsWith('L') ? 1 : part.endsWith('R') ? .35 : .8, R = part.endsWith('R') ? 1 : part.endsWith('L') ? .35 : .8; G.input.hands.left.pulse(cl(.35 + sev) * L, 60 + sev * 160); G.input.hands.right.pulse(cl(.35 + sev) * R, 60 + sev * 160); if (by && kind !== 'pierce') P.shove(t.copy(dir).setY(0).multiplyScalar(push * .5)); }
    else if (by) (a.push ||= V()).addScaledVector(t.copy(dir).setY(0), push);
    if (sev > .12 && kind !== 'drown') G.events.emit('noise', { pos: a.pos, loudness: cl(.2 + sev * .5 * (1.3 - steady)), by: a });
    G.events.emit(into ? 'deeper' : 'hit', { target: a, by, part, kind, amount: all, point }); if (wound) G.events.emit('wound', { actor: a, wound });
    // hurt hands let go, a hard enough knock puts someone down
    if (!kill) { const hs = part === 'handL' || part === 'armL' ? 'left' : part === 'handR' || part === 'armR' ? 'right' : null; if (hs && a.held?.[hs] && sev > (part[0] === 'h' ? .28 : kind === 'blunt' ? .4 : .5)) C.disarm(a, hs, t.copy(dir).multiplyScalar(1.5)); if (!a.isPlayer && !(a.down > 0) && (a.shock > .95 || sev > .55 && (part[0] === 'l' || part === 'head') && kind !== 'cold')) C.knock(a, 1.6 + sev * 1.6, by, dir); }
    if (kill) C.kill(a, kill, by); else if (by?.isPlayer && !a.isPlayer && kind !== 'drown' && kind !== 'cold') feel(a, { ...o, dir }, sev); return sev; };

  // Wounds add up. Three or four good blows, or twice as many quick ones, and somebody is finished: they go down, and do not last long.
  const VITAL = { head: 1.3, neck: 1.5, chest: 1.1, belly: 1.05 };
  function spent(a, kind, sev, by, dir) { a.beaten = (a.beaten || 0) * Math.exp(-Math.max(0, G.time - (a.beatenT ?? G.time)) / 90) + sev * (kind === 'blunt' ? .75 : 1); a.beatenT = G.time; let n = 0; for (const w of a.health.wounds) n += (w.severity || 0) * (VITAL[w.part] || .7) * (w.kind === 'blunt' ? .75 : 1); n = Math.max(n, a.beaten); if (n > 2.5) return kind; if (n > 1.65 && !a.mortal) { a.mortal = 7; a.mortalBy = by; C.knock(a, 8, by, dir); } return null; }
  /** Whoever is struck by the player shows it at once: they recoil from the blow, and lose the stroke they were making. */
  function feel(a, o, sev) {
    if (!o.by?.isPlayer || a.isPlayer || a.isCreature || !(sev > .02)) return; const d = o.dir?.isVector3 ? o.dir : UP, hall = !lethal();
    if (a.down > 0 || a.sleeping) return; const f = !hall && a.mind?.fight, on = f && (f.phase === 'strike' || f.phase === 'wind' && f.t > f.dur * .45), held = a.held?.right, hurt = jolts(o.part || 'chest', o.kind, sev, /R$/.test(o.part || '') && /^(arm|hand)/.test(o.part)), carry = on && hurt < heft(held?.def?.mass ?? .1, sk(a, 'steady')) * (1 - .5 * cl(a.shock || 0)); // a stroke with weight behind it is not called off for a scratch
    const b = a.body, c = Math.cos(a.yaw || 0), s = Math.sin(a.yaw || 0); if (b?.kick) { const x = d.x * c - d.z * s, z = d.x * s + d.z * c, l = Math.hypot(x, z) || 1, k = .45 + cl(sev * 1.6, 0, .9); b.kick[0] = x / l * k; b.kick[1] = z / l * k; }
    const now = G.time, fresh = now - (a.flinchAt ?? -9) > .28; if (carry) return; if (fresh) { a.flinchAt = now; a.flinch = now + .3 + cl(sev) * .5; b?.pose?.('stagger', .05, { restart: true, rate: 1.5 - cl(sev) * .6 }); a.poseNow = 'stagger'; }
    if (f && f.phase !== 'grip' && f.phase !== 'held' && (sev > .3 || now - (a.reelT ?? -9) > 1.3)) { a.reelT = now; f.phase = 'stagger'; f.t = (.22 + sev * .7) * (1.25 - .5 * (a.skill?.block ?? .5)); /* a good fighter is back behind the blade sooner */ f.answer = null; } }

  function splash(point, dir, am) { if (!G.world?.decal) return; u.copy(dir).setY(0); if (u.lengthSq() < .01) u.set(Math.random() - .5, 0, Math.random() - .5); u.normalize().multiplyScalar(.5).setY(-.8).normalize(); const h = G.world.ray?.(point, u, 3); if (h) G.world.decal(h.point, h.normal, 'blood', .12 + am * .4); const wl = G.water?.at?.(point.x, point.z); if (wl !== undefined && wl > point.y - 1.6) G.water?.stain?.(point, am); }
  /** Puts someone on the ground for a while. */
  C.knock = (a, secs, by, dir) => { if (!a.alive) return; if (!a.isPlayer && !(a.down > 0)) { /* struck from behind, or running, they go down on their face */ const x = -Math.sin(a.yaw || 0), z = -Math.cos(a.yaw || 0), l = dir ? Math.hypot(dir.x, dir.z) || 1 : 1; a.prone = !!dir && (dir.x * x + dir.z * z) / l + .16 * ((a.vel?.x || 0) * x + (a.vel?.z || 0) * z) > .3; } a.down = Math.max(a.down || 0, secs); if (a.isPlayer) { G.player.flash(0, .6); a.stunned = Math.max(a.stunned || 0, secs * .5); } else { a.body?.pose?.(a.prone ? 'prone' : 'down', .5); G.audio?.play?.('fall', { pos: a.pos }); } G.events.emit('knock', { actor: a, by, seconds: secs }); };
  /** Makes a hand let go. Works for the player and for rivals whose weapons are real items. */
  C.disarm = (a, side, vel, by) => { const it = a.held?.[side]; if (!it) return null; let r = it; if (a.isPlayer) { G.input.hands[side].pulse(1, 120); G.player.hands.drop(side, (vel || V()).clone().setY(1.5), V().set(6, 2, 4)); } else { a.held[side] = null; if (it.mesh && it.def && !it.mine) { G.scene.attach(it.mesh); it.holder = null; it.state = 'loose'; C.throwItem(it, (vel || V()).clone().setY(1.6), V().set(7, 3, 5), null, false); } else { it.mesh?.removeFromParent(); const id = def(it)?.id; if (id && G.items?.spawn) { C.partPos(a, side === 'left' ? 'handL' : 'handR', t); r = G.items.spawn(id, t.clone()); if (r?.mesh) C.throwItem(r, (vel || V()).clone().setY(1.6), V().set(7, 3, 5), null, false); if (a.inv?.[id]) { if (--a.inv[id] <= 0) delete a.inv[id]; } } } a.disarmed = G.time; } G.events.emit('disarm', { actor: a, item: r, side, by: by || null }); return r; };
  C.kill = (a, cause = 'cut', by = null) => {
    if (!a || a.alive === false || !lethal()) return; a.alive = false; a.cause = cause; a.killer = by; a.mortal = 0; a.down = 0; if (a.health) a.health.blood = Math.min(a.health.blood, 2);
    C.ungrab(a); if (a.isPlayer) { G.player.gear.spill(); for (const s of ['left', 'right']) if (a.held[s]) G.player.hands.drop(s, V(), V()); G.player.flash(.8, .2); G.input.hands.left.pulse(1, 500); G.input.hands.right.pulse(1, 500); } else { for (const s of ['left', 'right']) if (a.held?.[s]) C.disarm(a, s, V()); if (by && a.hitDir && G.time - a.hitT < .1) a.body?.ragdoll?.(a.hitDir.clone(), a.hitAt.clone()); /* they go down the way the last blow sent them */ else a.body?.ragdoll?.(V().copy(a.push || UP).multiplyScalar(1.2)); }
    G.events.emit('death', { actor: a, by, cause }); if (a.isPlayer && !G.match) G.state = 'dead'; };

  /** A blow from someone who is not the player's own hand: rivals call this once per swing with the path of the striking point. */
  C.strike = o => {
    const { attacker, from, to } = o, D = def(o.item), speed = typeof o.vel === 'number' ? o.vel : o.vel?.length?.() ?? 7, dir = t.subVectors(to, from), L = dir.length(); if (L < 1e-4) return null; dir.divideScalar(L); const dd = dir.clone();
    let best = null, bd = 1e9, who = null; const T = o.target ? [o.target] : C.targets(); for (const a of T) { if (a === attacker || a.alive === false) continue; const h = C.hitActor(a, from, dd, L + .05); if (h && h.dist < bd) { bd = h.dist; who = a; best = { part: h.part, point: h.point.clone() }; } }
    // a blade in the way stops it before it reaches anyone
    const me = G.player?.actor; if (me?.alive && me !== attacker && (who === me || !who && from.distanceTo(me.pos) < 4)) { const b = blades.block(attacker, o.blade?.[0] || from, o.blade?.[1] || to, D, speed); if (b) { if (b.left <= .02 || !who) return { hit: false, blocked: true, parried: b.parried, point: b.point, actor: me }; o = { ...o, k: b.left }; if (who === me) best.blocked = true; } }
    if (!who) return null; let kind = o.kind, base = o.amount, shaft = false; if (!kind && o.line === 'thrust' && dmg(D, 'pierce') > .2) kind = 'pierce'; if (base === undefined) { if (!D || !D.dmg) { kind ||= 'blunt'; base = .14; } else { const c = dmg(D, 'cut'), b = dmg(D, 'blunt'), p = dmg(D, 'pierce'); if (!kind) kind = p > c && p >= b ? 'pierce' : c >= b ? 'cut' : 'blunt'; base = kind === 'cut' ? c : kind === 'pierce' ? p : b; } base *= (kind === 'pierce' ? cl(speed / 5, .15, 1.2) : cl((speed - 1.5) / 6.5, .05, 1.25)); base *= .8 + .3 * sk(attacker, 'melee');
      // only the working end does that: whoever is past it is struck by the handle, which shoves more than it hurts
      if (o.blade && D?.dmg) { const g = o.blade[0], u = best.point.distanceTo(g) / Math.max(.05, D.reach || g.distanceTo(o.blade[1])); if (u < workFrom(D.id) - .05) { kind = 'blunt'; shaft = true; base = haft(D.mass || .5) * cl(speed / 7, .3, 1.2); if (who.isPlayer) G.player.shove(w.copy(dd).setY(0).multiplyScalar(.3 + .25 * Math.min(2.4, D.mass || .5))); else (who.push ||= V()).addScaledVector(w.copy(dd).setY(0), .6 + .5 * (D.mass || .5)); } } } kind ||= 'blunt';
    const amount = base * (o.k ?? 1); C.damage(who, { part: best.part, kind, amount, point: best.point, dir: dd, by: attacker }); return { hit: true, actor: who, part: best.part, kind, amount, point: best.point, blocked: !!best.blocked, parried: false, shaft }; };

  const blades = C.blades = createBlades(G, C), shots = C.shots = createShots(G, C), bows = C.bows = createBows(G, C), armor = C.armor = createArmor(G, C), grip = C.grip = createGrapple(G, C);
  C.arrow = o => shots.arrow(o); C.throwItem = (it, vel, ang, by, thrown) => shots.throwItem(it, vel, ang, by, thrown); C.release = it => shots.forget(it); C.shape = shapeOf; C.draw = () => bows.draw;
  C.grapple = (a, b, opt) => grip.start(a, b, opt); C.seize = (side, p) => grip.seize(side, p); C.unseize = side => grip.unseize(side); C.ungrab = a => grip.drop(a); C.offset = (s, o) => grip.offset(s, o);
  /** What someone can still do, for anyone deciding how to act. */
  C.able = a => { const p = a.health?.parts || {}, arm = s => cl(Math.min(p['arm' + s] ?? 1, p['hand' + s] ?? 1)); return { left: arm('L'), right: arm('R'), legs: cl(Math.min(p.legL ?? 1, p.legR ?? 1, .3 + .7 * Math.min(p.footL ?? 1, p.footR ?? 1))), awake: a.alive && (a.health?.blood ?? 5) > 2.6, down: a.down > 0, dying: a.mortal > 0 }; };

  const trail = new Map(); let slow = 0;
  function bodies(dt) {
    for (const a of C.actors()) { if (!a.alive) continue; if (a.shock > 0) a.shock = Math.max(0, a.shock - dt * (.12 + .12 * sk(a, 'steady'))); if (a.tangled > 0) a.tangled -= dt; if (a.numb) { const q = Math.exp(-dt / 4); a.numb.left *= q; a.numb.right *= q; } if (!a.isPlayer && a.down > 0 && !a.mind) a.down -= dt;
      if (a.mortal > 0) { a.mortal -= dt; if (a.health) a.health.blood = Math.max(2.05, a.health.blood - dt * .2); if (a.mortal <= 0) { C.kill(a, 'cut', a.mortalBy); continue; } if (Math.random() < dt * 2.5) G.fx?.blood?.(C.partPos(a, 'neck', u), UP, .25); }
      if (a.push && a.push.lengthSq() > .002) { if (!a.mind || !G.rivals?.pushes) { p13.copy(a.pos); a.pos.addScaledVector(a.push, dt); a.pos.y = p13.y; G.world?.collide?.(a.pos, .28, 1.6); } a.push.multiplyScalar(Math.exp(-dt * 6)); }
      if (!G.survival && a.health) { let L = 0; for (const x of a.health.wounds) { x.bleeding = (x.bleeding ?? (x.kind === 'blunt' ? .0015 : .019) * x.severity * x.severity * (x.part === 'neck' ? 2.6 : 1)) * Math.exp(-dt / (90 + 300 * x.severity)); L += x.bleeding; } a.health.bleeding = L; a.health.blood -= L * dt; if (a.health.blood <= 2) { C.kill(a, 'blood loss', a.health.lastBy || null); continue; } }
      const b = a.health?.bleeding || 0; if (b > .0012 && a.pos) { let T = trail.get(a); if (!T) trail.set(a, T = { p: a.pos.clone(), n: 0 }); const gap = b > .008 ? .7 : 1.6; if ((T.p.x - a.pos.x) ** 2 + (T.p.z - a.pos.z) ** 2 > gap * gap) { T.p.copy(a.pos); if ((G.settings.gore ?? 1) > 0) G.world?.decal?.(t.copy(a.pos).setY(a.pos.y + .01), UP, 'blood', .06 + b * 9); } if ((T.n -= dt) < 0) { T.n = 1; const wl = G.water?.at?.(a.pos.x, a.pos.z); if (wl > a.pos.y + .3) G.water?.stain?.(t.copy(a.pos).setY(wl), cl(b * 20)); } } } }
  C.init = async () => { shots.init(); bows.init(); armor.init(); };
  C.reset = () => { trail.clear(); C.dirty(); beastT = -1; beasts.length = 0; shots.reset(); bows.reset(); armor.reset(); grip.reset(); blades.reset(); };
  C.update = dt => { if (dt <= 0) return; bodies(dt); if (G.player) { bows.update(dt); grip.update(dt); blades.update(dt); } shots.update(dt); armor.update(); };
  return C;
}
