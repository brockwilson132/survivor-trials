// Lenses in the trees: small glass eyes at head height that turn, slowly and a little late, to whatever looks interesting. You can hear the motor.
// A deed done in front of one reaches the sponsors. One that nobody filmed is mostly rumour until somebody who was there tells it.
// Hold a hand over a lens to cover it with mud, break it, or step out of its view. Blind too many and the Organizers send something to where you are.
// They must never be a way to find people: they lag, look at nothing a quarter of the time, and like you no better than anybody else.
import * as THREE from 'three';
import { mergeGeometries } from 'three/merge';
export const LENSES = 40, RANGE = 21, HALF = .62, SPEED = .75; // how many; metres; half the angle of view; radians a second
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = () => new THREE.Vector3();

export function createCameras(G, S) {
  const E = G.events, L = [], me = () => G.player?.actor, now = () => G.time, live = () => G.state === 'play' && !G.match?.locked, a1 = V(), a2 = V(), tip = V(), dir = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), tint = new THREE.Color();
  let mesh = null, next = 0, think = 0, hold = 0, gaze = 0, last = 0, lastT = -1e9, blinded = [], sent = -1e9, looked = -1e9, dice = 1, slowT = 0;
  // its own luck, so that being filmed never changes what happens in the match
  const luck = () => { dice = (dice + 0x6d2b79f5) >>> 0; let t = dice; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const make = (pos, out) => ({ pos, out, yaw: out, want: out, on: null, turnT: 0, sound: 0, mud: 0, broken: 0, moved: true }), works = c => !c.mud && !c.broken;
  const C = { list: L,
    /** How well the lenses had this moment, 0..1: the best of the last three seconds. 1 where there are none at all. */
    get film() { return L.length ? now() - lastT < 3 ? last : 0 : 1; },
    /** A lens close by that you have covered or broken: nobody has a picture of this place. */
    blind(p) { return L.some(c => !works(c) && c.pos.distanceToSquared(p) < 15 * 15) && !L.some(c => works(c) && c.pos.distanceToSquared(p) < 15 * 15); },
    /** How well one lens sees somebody, 0..1. */
    sees(c, a) { if (!works(c) || !a?.pos) return 0; const p = a.eye || a.pos, dx = p.x - c.pos.x, dz = p.z - c.pos.z, d = Math.hypot(dx, dz); if (d > RANGE || Math.abs(p.y - c.pos.y) > 9 || d > 1 && Math.abs(wrap(Math.atan2(dx, dz) - c.yaw)) > HALF) return 0; a2.copy(p); a2.y -= .3; a1.set(c.pos.x + Math.sin(c.out) * .2, c.pos.y, c.pos.z + Math.cos(c.out) * .2); return G.world?.sight?.(a1, a2) === false ? 0 : cl(1.2 - d / RANGE, .2) * (1 - .35 * (G.weather?.dark || 0)); },
    put(pos, out) { const c = make(pos.clone(), out); L.push(c); build(); return c; },
    cover(c) { if (!works(c)) return; c.mud = now(); c.moved = true; G.audio?.play?.('step_mud', { pos: c.pos, gain: .7 }); after(c, 'covered'); },
    smash(c, by) { if (c.broken) return; c.broken = now(); c.moved = true; G.audio?.play?.('splinter', { pos: c.pos, gain: .8 }); E.emit('noise', { pos: c.pos, loudness: .35, by }); if (by?.isPlayer) after(c, 'broken'); },
    /** A shot passing by. True if it broke one. */
    segment(a, b, by) { dir.subVectors(b, a); const l = dir.lengthSq() || 1; for (const c of L) { if (c.broken) continue; const t = cl(a1.subVectors(c.pos, a).dot(dir) / l); if (a1.copy(a).addScaledVector(dir, t).distanceToSquared(c.pos) < .0225) { C.smash(c, by); return true; } } return false; } };
  function after(c, state) { E.emit('lens', { state, pos: c.pos, by: me() }); if (state === 'broken') S.character?.deed?.('defy', .35, { film: 1, why: 'broke a lens' }); blinded = blinded.filter(t => now() - t < 300); blinded.push(now()); if (blinded.length >= 3 && now() - sent > 600) { sent = now() + 12; blinded.length = 0; } }

  C.reset = () => { L.length = 0; last = 0; lastT = sent = looked = -1e9; blinded = []; hold = gaze = 0; next = 0; if (mesh) mesh.visible = false; };
  /** On trunks at the height of a face, near the places people go, and spread over the whole forest. */
  C.place = () => { C.reset(); const w = G.world; if (!w?.TREES?.length || !w.ray) return; dice = ((G.matchSeed | 0) ^ 0x2c1b3c6d) >>> 0; const sp = w.spots || {}, goals = [...sp.loot || [], ...sp.herb || [], ...sp.crates || []].filter(p => p.y < 8), T = w.TREES.filter(t => !t.stilt && t.r > .24 && !w.start.has(t.x, t.z, -58));
    for (let i = 0; i < 1400 && L.length < LENSES && T.length; i++) { const t = T[luck() * T.length | 0]; if (L.some(c => (c.pos.x - t.x) ** 2 + (c.pos.z - t.z) ** 2 < (i < 900 ? 17 : 12) ** 2)) continue; let g = null, gd = 15; for (const p of goals) { const d = Math.hypot(p.x - t.x, p.z - t.z); if (d < gd && d > t.r + 1.5) { gd = d; g = p; } } if (!g && i < 700) continue;
      const out = g ? Math.atan2(g.x - t.x, g.z - t.z) : luck() * 6.28, x = t.x + Math.sin(out) * (t.r + 3), z = t.z + Math.cos(out) * (t.r + 3), y = w.ground(t.x + Math.sin(out) * (t.r + 1.1), t.y + 2, t.z + Math.cos(out) * (t.r + 1.1)); if (!Number.isFinite(y) || y < .3 || Math.abs(y - t.y) > 1.2 || w.ground(x, y + 1, z) > y + .9) continue; const h = w.ray(a1.set(x, y + 1.75, z), a2.set(-Math.sin(out), 0, -Math.cos(out)), t.r + 3.4); if (!h || h.dist < 2) continue; L.push(make(new THREE.Vector3(h.point.x, h.point.y, h.point.z), out)); }
    build(); };

  function build() { if (!G.scene || !L.length) return; if (!mesh) { const part = (g, c) => { const n = g.attributes.position.count, k = new Float32Array(n * 3); tint.set(c); for (let i = 0; i < n; i++) tint.toArray(k, i * 3); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.deleteAttribute('uv'); return g; };
      const g = mergeGeometries([part(new THREE.SphereGeometry(.055, 10, 7), 0x2b2d29), part(new THREE.CylinderGeometry(.03, .036, .07, 10).rotateX(Math.PI / 2).translate(0, 0, .06), 0x15171a), part(new THREE.SphereGeometry(.026, 9, 5, 0, 6.29, 0, 1.3).rotateX(Math.PI / 2).translate(0, 0, .078), 0x7fa6b8), part(new THREE.BoxGeometry(.07, .12, .05).translate(0, -.01, -.05), 0x3a352b)]);
      mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), LENSES + 8); mesh.frustumCulled = false; mesh.name = 'lenses'; G.scene.add(mesh); }
    for (const c of L) { c.moved = true; c.shown = false; } mesh.count = 0; draw(); }
  /** Only the ones near enough to make out, at most 34 m away. */
  function draw() { if (!mesh || !L.length) return; const p = me()?.pos; mesh.visible = !!p; if (!p) return; let any = false, n = 0; for (const c of L) { const near = c.pos.distanceToSquared(p) < (c.shown ? 1296 : 1156); if (near !== !!c.shown) { c.shown = near; any = true; } if (near && c.moved) { c.moved = false; any = true; } } if (!any) return;
    for (const c of L) { if (!c.shown) continue; q.setFromAxisAngle(up, c.yaw); m4.compose(a1.set(c.pos.x + Math.sin(c.out) * .05, c.pos.y, c.pos.z + Math.cos(c.out) * .05), q, one); mesh.setMatrixAt(n, m4); mesh.setColorAt(n++, tint.set(c.broken ? 0x1a1a1a : c.mud ? 0x6a5236 : 0xffffff)); } mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }

  /** One lens makes up its mind. Fighting draws it. It is late, and sometimes it is just looking at the rain. */
  function choose(c) { if (now() < c.turnT || !works(c)) return; c.turnT = now() + 4 + luck() * 6; let b = null, bs = .25 + luck() * .5; for (const a of G.match?.actors || []) { if (!a.alive || !a.pos || a.hidden) continue; const d2 = a.pos.distanceToSquared(c.pos); if (d2 > RANGE * RANGE) continue; const s = (1 - Math.sqrt(d2) / RANGE) * .7 + (a.mind?.fight || (a.isPlayer && S.character?.danger > .25) ? .8 : 0) + luck() * .4; if (s > bs) { bs = s; b = a; } } if (luck() < .25 && bs < .8) b = null; c.on = b; if (!b) c.want = c.out + (luck() - .5) * 2.4; }
  function hands(dt) { const p = me(), H = G.input?.hands; if (!H || !p?.alive || !p.pos) return; let c = null, bd = 9; for (const x of L) { if (x.broken) continue; const d = x.pos.distanceToSquared(p.pos); if (d < bd) { bd = d; c = x; } } if (!c) { hold = 0; return; }
    let over = false; for (const s of ['left', 'right']) { const h = H[s], it = p.held?.[s]; if (it) { const n = it.def?.length || .3; tip.set(0, 0, -1).applyQuaternion(h.quat); const t = cl(a1.subVectors(c.pos, h.pos).dot(tip), 0, n); if (a1.copy(h.pos).addScaledVector(tip, t).distanceTo(c.pos) < .13 && (h.vel.lengthSq() > 3.2 || h.angVel.lengthSq() > 30)) { h.pulse?.(.7, 70); return C.smash(c, p); } } else if (h.tracked !== false && h.pos.distanceTo(c.pos) < .14 && h.vel.lengthSq() < .25) over = true; }
    if (!G.input.xr) { G.camera.getWorldPosition(a1); G.camera.getWorldDirection(a2); const d = dir.subVectors(c.pos, a1).length(); over = d < 2.1 && dir.dot(a2) / d > .95 && !!G.input.keys?.has('KeyG'); }
    hold = over && works(c) ? hold + dt : 0; if (hold > .8) { hold = 0; C.cover(c); } }
  /** Looking straight into one that is looking at you: they notice. */
  function look(dt) { if (now() - looked < 240 || !G.camera) return; let c = null; const p = me(); for (const x of L) if (x.on === p && works(x) && x.pos.distanceToSquared(p.pos) < 36) { c = x; break; } if (c) { G.camera.getWorldPosition(a1); G.camera.getWorldDirection(a2); dir.subVectors(c.pos, a1).normalize(); } if (!c || dir.dot(a2) < .985 || !(S.character?.danger < .2)) { gaze = 0; return; } if ((gaze += dt) > 2.5) { gaze = 0; looked = now(); G.audio?.play?.('crowd_murmur', { gain: .35 }); S.social?.addFavour?.(p, 1, 'looked back'); E.emit('lens', { state: 'met', pos: c.pos, by: p }); } }

  C.update = dt => { if (!live() || !L.length) return; const p = me(); if (!p?.pos) return;
    if ((think -= dt) <= 0) { think = .025; const c = L[next = (next + 1) % L.length]; choose(c); if (c.on === p || c.pos.distanceToSquared(p.pos) < RANGE * RANGE) { const v = C.sees(c, p); if (v > 0 && (v >= last || now() - lastT > 1.5)) { last = v; lastT = now(); } } }
    for (const c of L) { if (!works(c)) continue; if (c.on) { if (!c.on.alive || c.on.pos.distanceToSquared(c.pos) > 30 * 30) c.on = null; else c.want = Math.atan2(c.on.pos.x - c.pos.x, c.on.pos.z - c.pos.z); } const lim = wrap(c.want - c.out), to = c.out + cl(lim, -1.7, 1.7), d = wrap(to - c.yaw); if (Math.abs(d) < .05) { c.sound = 0; continue; } c.yaw += cl(d, -SPEED * dt, SPEED * dt); c.moved = true; const n = c.pos.distanceToSquared(p.pos); if (n < 64 && (c.sound -= dt) <= 0) { c.sound = .22; G.audio?.play?.('lens', { pos: c.pos, gain: .5 }); } }
    draw(); hands(dt); look(dt);
    if ((slowT -= dt) <= 0) { slowT = 5; const wet = (G.weather?.rain || 0) > .55; for (const c of L) { if (c.mud && wet && now() - c.mud > 60) { c.mud = 0; c.moved = true; } if (c.broken && now() - c.broken > (G.days?.pick?.(420, 2400) ?? 420) && c.pos.distanceToSquared(p.pos) > 1600) { c.broken = c.mud = 0; c.moved = true; } } }
    if (sent > now() - 1 && now() >= sent && p.alive) { sent = now() - 1; S.say?.(`We have lost the pictures around ${p.short || 'them'}. Somebody will go and see to that.`); const an = luck() * 6.28; for (let i = 0; i < 8; i++) { const x = p.pos.x + Math.sin(an + i * .8) * 24, z = p.pos.z + Math.cos(an + i * .8) * 24, y = G.world.ground(x, p.pos.y + 3, z); if (Number.isFinite(y) && y > (G.water?.level ?? -9)) { S.producers?.provoke?.('animals', a1.set(x, y, z), { toward: p.pos }); break; } } E.emit('lens', { state: 'answered', by: p }); } };
  const washed = () => { for (const c of L) if (c.mud) { c.mud = 0; c.moved = true; } }; E.on('dawn', washed); E.on('match-start', () => C.place());
  G.save?.register?.('lenses', { version: 1, save: () => ({ L: L.map(c => [...c.pos.toArray().map(v => +v.toFixed(3)), +c.out.toFixed(3), +c.yaw.toFixed(3), c.mud, c.broken]), dice, sent: Number.isFinite(sent) && sent > 0 ? sent : null, blinded }), load(o) { C.reset(); for (const v of o?.L || []) { const c = make(new THREE.Vector3(v[0], v[1], v[2]), v[3]); c.yaw = c.want = v[4]; c.mud = v[5]; c.broken = v[6]; L.push(c); } dice = o?.dice ?? 1; sent = o?.sent ?? -1e9; blinded = o?.blinded || []; build(); } });
  return C;
}
