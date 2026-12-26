// Armor: what a worn piece takes off a blow, how it wears out, and how it looks on whoever has it on.
// A piece is an item with `wears` (its place) and `guard` {cut, pierce, blunt}. Who wears what is actor.worn[place] = {id, hp}, the same for the player and for rivals.
import * as THREE from 'three';
import { mergeGeometries } from 'three/merge';
import { mat, material } from './items-models.js';
import { BONES } from './bodies-sculpt.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t, { sin, cos, abs, PI } = Math, B = Object.fromEntries(BONES.map((k, i) => [k, i]));
const PLACE = { head: 'head', chest: 'chest', belly: 'chest', armL: 'arms', armR: 'arms', handL: 'arms', handR: 'arms', legL: 'legs', legR: 'legs', footL: 'legs', footR: 'legs' }, HALF = /^(hand|foot)/, KIND = { cut: 'cut', pierce: 'pierce', bite: 'pierce', blunt: 'blunt' }, COAT = /^(chest|belly|arm)/;
const HARD = ['helmet', 'vest', 'bracers', 'greaves'], FAR = 26;

// ---- shapes: a sheet is laid over the wearer's own form, a little way off it, so every piece fits whoever puts it on ----
/** Points run in from outside along dir(u, v) until they are off(u, v) from the surface f. Edges are turned in towards the body. */
const sheet = (...a) => () => lay(...a); // cut later, one a frame: a whole suit at once would be felt
function lay(f, axis, dir, off, start, nu, nv, open) {
  const us = Array.from({ length: nu + 1 }, (_, i) => [i / nu, 1]), vs = Array.from({ length: nv + 1 }, (_, i) => [i / nv, 1]); vs.unshift([0, .15]); vs.push([1, .15]); if (open) { us.unshift([0, .15]); us.push([1, .15]); }
  const P = [], I = [], W = us.length; for (const [v, kv] of vs) for (const [u, ku] of us) { const a = axis(u, v), d = dir(u, v), o = off(u, v) * Math.min(ku, kv); let R = start; for (let i = 0; i < 18; i++) { const e = f(a[0] + d[0] * R, a[1] + d[1] * R, a[2] + d[2] * R) - o; if (abs(e) < .0008) break; R = Math.max(.02, R - e * .85); } P.push(a[0] + d[0] * R, a[1] + d[1] * R, a[2] + d[2] * R); }
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + W; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Every vertex follows one bone, or two where the piece has to bend. */
const bind = (g, w) => { const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [a, b, k] = w(p.getY(i)); si[i * 4] = a; si[i * 4 + 1] = b; sw[i * 4] = 1 - k; sw[i * 4 + 1] = k; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; };
const round = (a, b = 0) => u => { const t = lerp(-a, a, u) + b; return [sin(t), 0, -cos(t)]; };
const FIT = {
  helmet(S) {
    const c = [S.O[0], S.O[1] + .03, S.O[2]], low = t => { const a = abs(t); return lerp(lerp(.20, -.62, ss(.80, 1.25, a)), -.85, ss(1.7, 2.6, a)); }, at = (u, e) => { const t = lerp(-PI, PI, u); return [sin(t) * cos(e), sin(e), -cos(t) * cos(e)]; }, on = () => c, f = (x, y, z) => S.head(abs(x), y - S.O[1], z - S.O[2]);
    const shell = sheet(f, on, (u, v) => at(u, lerp(PI / 2 - .02, low(lerp(-PI, PI, u)), v)), () => .019, .24, 22, 6), band = sheet(f, on, (u, v) => { const l = low(lerp(-PI, PI, u)); return at(u, l + .16 - .19 * v); }, () => .024, .24, 22, 2), crest = sheet(f, on, (u, v) => { const e = lerp(.35, PI - .1, v), x = (u - .5) * .16; return [sin(x), sin(e) * cos(x), -cos(e) * cos(x)]; }, u => .021 + .008 * sin(u * PI), .24, 3, 9, true);
    return [[shell, 'dark'], [band, 'plate'], [crest, 'plate']].map(([g, s]) => () => bind(mat(g(), s), () => [B.head, 0, 0]));
  },
  trunk(S, own, steel) {
    const H = S.H, f = (x, y, z) => S.trunk(abs(x), y, z), top = own ? .762 : .806, side = .735, up = t => lerp(top, side, ss(.75, 1.25, abs(t)) * ss(2.5, 1.9, abs(t))) * H, th = u => lerp(-PI, PI, u), dir = u => round(PI)(u), w = y => [B.chest, B.spine, 1 - ss(.625, .70, y / H)];
    const L = [[sheet(f, (u, v) => [0, lerp(up(th(u)), .575 * H, v), 0], dir, () => .010, .36, 24, 6), 'leather']];
    if (!own) for (const s of [-1, 1]) L.push([sheet(f, (u, v) => [s * lerp(.050, .080, u) * H, .70 * H, lerp(-.052, .050, v) * H], () => [0, 1, 0], () => steel ? .016 : .012, .34, 2, 6, true), steel ? 'dark' : 'leather']);
    if (steel) { // a breastplate and a back plate over the leather, and below them bands that slide over each other
      for (const back of [0, PI]) { L.push([sheet(f, (u, v) => [0, lerp((top - .012) * H, .675 * H, v), 0], round(.98, back), (u, v) => .019 + .005 * sin(v * PI), .36, 10, 4, true), 'plate']); for (let i = 0; i < 3; i++) L.push([sheet(f, (u, v) => [0, lerp(.690 - i * .034, .646 - i * .034, v) * H, 0], round(1.22, back), (u, v) => lerp(.015, .021, v), .36, 10, 1, true), i % 2 ? 'plate' : 'dark']); }
    } else for (const y of [.60, .665, .73]) L.push([sheet(f, (u, v) => [0, lerp(y + .008, y - .008, v) * H, 0], u => round(y > .7 ? 1.0 : PI)(u), () => .0145, .36, 22, 1), 'black']);
    return L.map(([make, s]) => () => { const g = make(); if (own) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, S.slim(p.getY(i), p.getZ(i))); } return bind(mat(g, s), w); });
  },
  vest: (S, own) => FIT.trunk(S, own, true), jerkin: (S, own) => FIT.trunk(S, own, false),
  arms(S, hard) {
    const out = [], [dx, dy] = S.ad; for (const s of ['L', 'R']) { const k = s === 'R' ? 1 : -1, f = (x, y, z) => S.arm(x * k, y, z), a = S.J['farm' + s], b = S.J['hand' + s], on = (t0, t1) => (u, v) => { const t = lerp(t0, t1, v); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }, ring = u => { const t = u * PI * 2; return [-dy * k * cos(t), dx * cos(t), sin(t)]; };
      const L = hard ? [[sheet(f, on(.10, .90), ring, (u, v) => .012 + .009 * ss(.25, 0, v), .13, 12, 4), 'plate'], [sheet(f, on(.30, .36), ring, () => .0165, .13, 12, 1), 'leather'], [sheet(f, on(.74, .80), ring, () => .0165, .13, 12, 1), 'leather']] : [[sheet(f, on(.12, .86), ring, (u, v) => .013 + .003 * sin(v * 19), .13, 14, 7), [0x4a463c, .9, 0, .66]]];
      for (const [g, m] of L) out.push(() => bind(mat(g(), m), () => [B['farm' + s], 0, 0])); } return out;
  },
  bracers: S => FIT.arms(S, true), padding: S => FIT.arms(S, false),
  greaves(S) {
    const out = []; for (const s of ['L', 'R']) { const k = s === 'R' ? 1 : -1, f = (x, y, z) => S.leg(x * k, y, z), kn = S.J['shin' + s], an = S.J['foot' + s], y0 = kn[1] + .045, y1 = an[1] + .075, on = (a, b) => (u, v) => { const y = lerp(a, b, v), t = cl((kn[1] - y) / (kn[1] - an[1])); return [lerp(kn[0], an[0], t), y, lerp(kn[2], an[2], t)]; }, all = round(PI);
      const L = [[sheet(f, on(y0, y1), round(1.55), (u, v) => .013 + .012 * ss(.30, .08, v) * sin(u * PI) + .004 * sin(u * PI), .15, 8, 7, true), 'plate'], ...[.24, .72].map(t => [sheet(f, on(lerp(y0, y1, t) + .011, lerp(y0, y1, t) - .011), all, () => .010, .15, 10, 1), 'leather'])];
      for (const [g, m] of L) out.push(() => bind(mat(g(), m), () => [B['shin' + s], 0, 0])); } return out;
  },
};
let cuffG = {}; /** The player's forearms belong to their hands: a plain cuff, in the forearm's own frame. */
const cuff = id => cuffG[id] ||= (() => { const hard = id === 'bracers', L = (p, s) => mat(new THREE.LatheGeometry(p.map(([y, r]) => new THREE.Vector2(r, y)), 16).scale(.96, 1, 1.02), s); return mergeGeometries(hard ? [L([[.030, .040], [.030, .0465], [.12, .0535], [.185, .060], [.200, .066], [.200, .060]], 'plate'), L([[.055, .049], [.056, .0525], [.072, .0535], [.073, .049]], 'leather'), L([[.150, .055], [.151, .0595], [.167, .0605], [.168, .056]], 'leather')] : [L(Array.from({ length: 13 }, (_, i) => [.035 + i * .0125, .047 + i * .0009 + .002 * sin(i * 1.7)]), [0x4a463c, .9, 0, .66])]); })();

export function createArmor(G, C) {
  const W = {}, fits = new Map(); let n = 0;
  const defs = () => G.items?.defs || {}, name = p => PLACE[p];
  /** The share of a blow that gets through what is worn over this part, 0..1. Wears the piece out unless `look` is set. */
  W.through = (a, o, look) => {
    const k = KIND[o.kind]; if (!a.worn || !k || !(o.amount > 0)) return 1; let left = 1;
    for (const place of [name(o.part), COAT.test(o.part) ? 'coat' : null]) { const w = place && a.worn[place], g = w && defs()[w.id]?.guard; if (!g || !(w.hp > 0)) continue; const s = g[k] * (.5 + .5 * w.hp) * (HALF.test(o.part) ? .5 : 1); left *= 1 - s; if (!look) spent(a, place, w, o, s); } return Math.max(.18, left); };
  function spent(a, place, w, o, s) {
    const hard = HARD.includes(w.id), k = cl(o.amount), p = o.point?.isVector3 ? o.point : a.pos; w.hp = Math.max(0, w.hp - (.035 + .15 * k) * (hard ? 1 : 1.5)); G.audio?.play?.(hard ? 'clang' : 'thump', { pos: p, gain: cl(.35 + k * .7) }); if (hard && k > .1) G.fx?.spark?.(p.clone()); G.events.emit('armor', { actor: a, place, id: w.id, hp: w.hp, stopped: s * k, point: p, by: o.by || null });
    if (o.by?.isPlayer && s > .3) for (const h of ['left', 'right']) if (G.player.hands?.H?.[h]?.item) G.input.hands[h].pulse(cl(.4 + k * .5), 70);
    if (w.hp > 0) return; G.audio?.play?.('snap', { pos: p }); if (a.isPlayer) G.player.gear?.ruin?.(place); else { delete a.worn[place]; G.events.emit('worn', { actor: a, place, id: w.id, on: false, ruined: true }); } }
  /** A rival puts on something they carry, if it is better than what they have on. */
  W.don = (r, id) => { const d = defs()[id]; if (!d?.wears || !d.guard || !(r.inv[id] > 0)) return false; const w = r.worn ||= {}, was = w[d.wears], worth = i => (defs()[i.id]?.guard?.cut || 0) * i.hp; if (was && worth(was) >= d.guard.cut) return false; if (--r.inv[id] <= 0) delete r.inv[id]; if (was) r.inv[was.id] = (r.inv[was.id] || 0) + 1; w[d.wears] = { id, hp: 1 }; G.events.emit('worn', { actor: r, place: d.wears, id, on: true }); return true; };

  // ---- on the body: one mesh a person, whatever they have on, moved by the same bones ----
  const PIECES = ['head', 'chest', 'arms', 'legs'], sign = (a, own) => { let s = ''; if (a.worn) for (const p of PIECES) { const w = a.worn[p]; if (w && FIT[w.id] && !(own && (p === 'head' || p === 'arms'))) s += (s ? ' ' : '') + w.id; } return s; };
  let job = null; /** The fitted suit, or null while it is being cut: one sheet a frame, one person at a time. */
  function fit(b, s, own) { const key = b.key + '|' + (own ? 1 : 0) + s, g = fits.get(key); if (g) return g; if (!job) job = { key, todo: s.split(' ').flatMap(id => FIT[id](b.S, own)), done: [] }; return null; }
  function cut() { if (job.todo.length) { job.done.push(job.todo.pop()()); return; } const g = mergeGeometries(job.done); for (const d of job.done) d.dispose(); fits.set(job.key, g); job = null; }
  function dress(a, b, own) {
    const s = sign(a, own), key = s && b.key + s; let o = b.armor; if (o?.key === key || !o && !s) return; const suit = s && fit(b, s, own); if (s && !suit) return; if (!o) { const m = new THREE.SkinnedMesh(undefined, material(0)); m.name = 'armor'; m.bindMode = THREE.DetachedBindMode; m.skeleton = b.sk; m.bindMatrix.identity(); m.bindMatrixInverse.identity(); m.boundingSphere = b.mesh.boundingSphere; m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; b.root.add(m); o = b.armor = { key: '', mesh: m, bare: false }; }
    o.key = key; o.mesh.visible = !!s; if (s) o.mesh.geometry = suit; const cap = s.includes('helmet'); if (o.cap && !cap && b.hair) b.hair.visible = !!b.e.lod[b.lod]?.hair; o.cap = cap; }
  function cuffs(a) { const id = a.worn?.arms?.id, on = id && FIT[id] ? id : null; for (const s of ['left', 'right']) { const v = G.player.hands?.H?.[s]?.vis, bone = v?.bones?.[16]; if (!bone) continue; let m = v.cuff; if (!m && !on) continue; if (!m) { m = v.cuff = new THREE.Mesh(cuff(on), material(0)); m.frustumCulled = false; bone.add(m); } if (on) m.geometry = cuff(on); m.visible = !!on; } }
  W.update = () => { n++; if (job) cut(); let i = 0; for (const a of C.actors()) { i++; const own = a.isPlayer, b = own ? G.player.body?.body : a.body; if (own && n % 12 === 0) cuffs(a); if (!b?.sk || b.gone) continue; if ((n + i) % 12 === 0) { if (!a.alive && a.looted && !own && a.worn) a.worn = {}; if (own || (b.dist ?? 0) < FAR + 6) dress(a, b, own); } const o = b.armor; if (!o?.key) continue; o.mesh.visible = own || (b.dist ?? 0) < FAR; if (o.cap && b.hair && o.mesh.visible) b.hair.visible = false; else if (o.cap && b.hair) b.hair.visible = !!b.e.lod[b.lod]?.hair; } };
  W.reset = () => { job = null; for (const g of fits.values()) g.dispose(); fits.clear(); for (const a of C.actors()) { const b = a.isPlayer ? G.player?.body?.body : a.body; if (b?.armor) { b.armor.mesh.removeFromParent(); b.armor = null; } } };
  // Whoever dies in armor can be searched for it: it goes with the rest of what they carried, and is off the body once that is on the ground.
  W.init = () => { G.events.on('death', ({ actor: a }) => { if (!a || a.isPlayer || !a.worn) return; for (const p in a.worn) { const w = a.worn[p]; if (defs()[w.id]?.guard && w.hp > .15) a.inv[w.id] = (a.inv[w.id] || 0) + 1; } });
    const g = bind(mat(new THREE.PlaneGeometry(.01, .01), 'dark'), () => [0, 0, 0]), m = new THREE.SkinnedMesh(g, material(0)); m.bind(new THREE.Skeleton([new THREE.Bone()])); m.visible = false; m.name = 'armor, made ready'; G.scene.add(m); };
  return W;
}
