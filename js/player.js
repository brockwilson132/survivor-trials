// The player: body, movement, hands, gear and what the eyes see. Movement is in player-move.js, hands in player-hands.js,
// the hand model in player-handmesh.js, holsters and pack in player-gear.js, screen effects in player-view.js.
import * as THREE from 'three';
import { createMove } from './player-move.js';
import { createHands } from './player-hands.js';
import { createGear } from './player-gear.js';
import { createView } from './player-view.js';
import { createBody } from './player-body.js';

export const PART_NAMES = ['head', 'neck', 'chest', 'belly', 'armL', 'armR', 'handL', 'handR', 'legL', 'legR', 'footL', 'footR'];
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

export function create(G) {
  G.settings.toggleGrip ??= null; G.settings.smoothTurn ??= false; G.settings.reachAssist ??= true; G.settings.stickMove ??= true; G.settings.body ??= true;
  const actor = { id: 'player', name: 'You', sex: 'm', age: 20, isPlayer: true, alive: true, pos: new THREE.Vector3(), eye: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0,
    health: { blood: 5, parts: {}, wounds: [] }, vitals: {}, skill: {}, inv: {}, held: { left: null, right: null }, allies: new Set(), odds: 20, crouch: 0, shock: 0, breath: 1 };
  const P = { always: false, actor, pos: actor.pos, yaw: 0, height: 1.65, crouch: 0, mode: 'ground', onGround: true, climbing: false, swimming: false, submerged: false, unsteady: 0, bridge: null, speed: 0, exertion: 0, caps: [], fwd: new THREE.Vector3(0, 0, -1) };

  /** 0..1. Skills change speed, steadiness, noise and stamina. They never lock an action. */
  P.skill = k => { const v = actor.skill?.[k]; return typeof v === 'number' ? cl(v) : .3; };
  P.steady = () => { const f = actor.fx?.steady ?? 1; return cl(f + (1 - f) * P.skill('steady') * .5, .05, 1); };
  P.arm = side => { const p = actor.health.parts, s = side === 'left' ? 'L' : 'R'; return cl(Math.min(actor.fx?.grip?.[side] ?? 1, .25 + .75 * (p['arm' + s] ?? 1), .2 + .8 * (p['hand' + s] ?? 1)) * (1 - .6 * (actor.numb?.[side] || 0)), .05, 1); };
  P.legs = () => { const p = actor.health.parts, l = Math.min(p.legL ?? 1, .3 + .7 * (p.footL ?? 1)), r = Math.min(p.legR ?? 1, .3 + .7 * (p.footR ?? 1)); return cl(Math.min(actor.fx?.speed ?? 1, .5 + .5 * Math.min(l, r)) * (l + r < .5 ? .75 : 1), .14, 1); };
  P.spend = n => { actor.vitals.stamina = cl((actor.vitals.stamina ?? 1) - n * (1.35 - .7 * P.skill('stamina'))); };
  P.noise = (loudness, pos = actor.pos) => { if (loudness > .02) G.events.emit('noise', { pos, loudness: Math.min(1, loudness), by: actor }); };

  /** Who the player is: a roster entry, or a name with a skill table. */
  P.become = o => { for (const k of ['district', 'name', 'sex', 'age', 'looks']) if (o[k] !== undefined) actor[k] = o[k]; if (o.skill) actor.skill = { ...o.skill }; hands.look(o.looks); };
  /** Puts the player's feet somewhere and forgets all motion. yaw 0 looks along -z. */
  P.place = (pos, yaw) => move.place(pos, yaw);
  P.shove = v => move.shove(v);

  const move = P.move = createMove(G, P), hands = P.hands = createHands(G, P), gear = P.gear = createGear(G, P), view = P.view = createView(G, P), body = P.body = createBody(G, P);
  P.equip = (it, side = 'right') => hands.equip(it, side); P.drop = side => hands.drop(side); P.held = side => hands.H[side].item;
  P.flash = (red, dark) => view.flash(red, dark);

  // Hit volumes, worked out from the headset and hands. player-body.js moves the leg ones to the legs that can be seen.
  const V = () => new THREE.Vector3(), cap = (part, r) => { const c = { part, r, a: V(), b: V() }; P.caps.push(c); return c; };
  const C = { head: cap('head', .115), neck: cap('neck', .065), chest: cap('chest', .175), belly: cap('belly', .16), aL: cap('armL', .055), aR: cap('armR', .055), fL: cap('armL', .045), fR: cap('armR', .045), hL: cap('handL', .05), hR: cap('handR', .05), tL: cap('legL', .085), tR: cap('legR', .085), sL: cap('legL', .06), sR: cap('legR', .06), oL: cap('footL', .055), oR: cap('footR', .055) };
  const r = V(), f = P.fwd, e = V(), hip = V(), knee = V(), d = V(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  P.shoulder = { left: V(), right: V() }; P.torsoYaw = 0;
  function posture(dt) {
    G.camera.getWorldPosition(actor.eye); G.camera.getWorldQuaternion(q); d.set(0, 0, -1).applyQuaternion(q); if (Math.abs(d.y) > .85) d.set(0, d.y > 0 ? -1 : 1, 0).applyQuaternion(q); P.yaw = actor.yaw = Math.atan2(-d.x, -d.z);
    // chest turns after the head, and quicker once the neck runs out
    let dy = P.yaw - P.torsoYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); P.torsoYaw += Math.abs(dy) > 1 ? dy - Math.sign(dy) * .98 /* a hair past the limit, or it stays there for good */ : dy * Math.min(1, dt * 2.5);
    f.set(-Math.sin(P.torsoYaw), 0, -Math.cos(P.torsoYaw)); r.set(-f.z, 0, f.x);
    const y = actor.pos.y, h = actor.eye.y - y, E = e.copy(actor.eye); C.head.a.copy(E).addScaledVector(f, -.03); C.head.b.copy(C.head.a).addScaledVector(UP, .05); C.neck.a.copy(E).addScaledVector(UP, -.15).addScaledVector(f, -.05); C.neck.b.copy(C.neck.a).addScaledVector(UP, -.07);
    const k = cl(h / P.height, .35, 1), sh = E.y - .27 * (.5 + .5 * k), hy = y + Math.max(.18, h * .57); C.chest.a.set(actor.eye.x, sh - .04, actor.eye.z).addScaledVector(f, -.08); hip.set(actor.eye.x, hy, actor.eye.z).addScaledVector(f, -.08 - .25 * (1 - k)); C.chest.b.lerpVectors(C.chest.a, hip, .5); C.belly.a.lerpVectors(C.chest.a, hip, .62); C.belly.b.copy(hip); P.hip = hip;
    for (const [s, sg, A, F, H, T, S, O] of [['left', -1, C.aL, C.fL, C.hL, C.tL, C.sL, C.oL], ['right', 1, C.aR, C.fR, C.hR, C.tR, C.sR, C.oR]]) {
      const S0 = P.shoulder[s].copy(C.chest.a).addScaledVector(r, sg * .19), w = hands.wrist(s); A.a.copy(S0); elbow(S0, w, sg, A.b); F.a.copy(A.b); F.b.copy(w); H.a.copy(w); H.b.copy(hands.palm(s));
      T.a.copy(hip).addScaledVector(r, sg * .1); O.a.set(T.a.x, y + .05, T.a.z).addScaledVector(f, .05 + .2 * (1 - k)); O.b.copy(O.a).addScaledVector(f, .16); const L = Math.max(.02, .5 - Math.abs(T.a.y - O.a.y) * .5); knee.lerpVectors(T.a, O.a, .5).addScaledVector(f, Math.min(.4, L * 1.4)); T.b.copy(knee); S.a.copy(knee); S.b.copy(O.a); }
    // a standing headset height is learned, so crouching works for any body
    const ch = G.camera.position.y; if (G.input.xr && P.onGround && !G.settings.seated) { if (ch > P.height && ch < 2.2) P.height += (ch - P.height) * Math.min(1, dt * 2); else if (ch < P.height && ch > P.height * .84) P.height -= dt * .004; } const low = cl((P.height * .93 - ch) / (P.height * .42)); P.crouch = actor.crouch = G.settings.seated ? 0 : low;
  }
  const up = .30, fo = .27, t = V(), n = V();
  function elbow(s, w, sg, out) { t.subVectors(w, s); const L = cl(t.length(), .05, up + fo - .01); t.normalize(); const a = (up * up - fo * fo + L * L) / (2 * L), h = Math.sqrt(Math.max(0, up * up - a * a)); n.set(0, -1, 0).addScaledVector(r, sg * .55).addScaledVector(f, -.25); n.addScaledVector(t, -n.dot(t)).normalize(); return out.copy(s).addScaledVector(t, a).addScaledVector(n, h); }
  P.elbow = side => (side === 'left' ? C.aL : C.aR).b;

  P.reset = () => {
    actor.alive = true; actor.health.blood = 5; actor.health.wounds.length = 0; actor.health.strips = 0; for (const p of PART_NAMES) actor.health.parts[p] = 1; actor.vitals = { water: .92, food: .9, warmth: .85, stamina: 1 }; actor.fx = undefined; actor.inv = {}; actor.held.left = actor.held.right = null; actor.allies.clear(); actor.shock = 0; actor.breath = 1; actor.down = 0; actor.tangled = 0; actor.grabbed = null; actor.mortal = 0; actor.health.lastBy = null; actor.health.bleeding = 0;
    for (const k of ['drowned', 'stunned', 'choked', 'held_under', 'snared', 'cause', 'killer', 'hitBy', 'hitT', 'mortalBy', 'mortalBlow', 'beaten', 'beatenT', 'dizzy', 'dizzyT', 'push', 'wet', 'searched', 'looted', 'spilled']) delete actor[k];
    for (const k of Object.keys(actor)) if (k[0] === '_') delete actor[k];
    hands.reset(); gear.reset(); view.reset(); move.reset(); body.reset(); P.torsoYaw = P.yaw = 0;
    const s = G.world?.spots?.doors?.[0]; P.place(s?.pos || s || { x: 0, y: 0, z: 0 });
  };
  P.init = async () => { hands.init(); gear.init(); view.init(); body.init(); };
  P.update = dt => { if (dt <= 0) return; move.update(dt); G.input.sync(); posture(dt); gear.update(dt); body.update(dt); hands.update(dt); view.update(dt); };
  return P;
}
