// What the forest floor gives: every stick, mushroom, tuft of tinder and coil of vine you see near you is a real thing you can pick up.
//   They are laid out by arithmetic from the map, so nothing about them needs saving except which ones are gone. Only those close to the player exist as items, marked `eph`.
//   taken: Set of keys already picked. update(dt), reset(), adopt() takes back the ones a saved match brought along.
import * as THREE from 'three';
const NEAR = 13, FAR = 17, CELL = 2.9, hyp = Math.hypot;
const hash = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 974711) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
// Share of the cells that hold each thing, [forest, snow]
const FLOOR = [['stick', .20, .20], ['tinder', .07, .05], ['bough', .035, .05], ['mushroom', .045, 0], ['palecap', .014, 0], ['rock', .03, .03]];
export function createWild(G) {
  const live = new Map(), taken = new Set(), at = new THREE.Vector3(1e9, 0, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), todo = []; let t = 0;
  const W = { live, taken }, level = (x, z) => G.water?.at?.(x, z) ?? G.water?.level ?? -1e3, seed = () => (G.world?.mapSeed ?? 0) % 9973;
  const lift = (x, z) => G.look?.ground?.lift?.(x, z) || 0;
  const free = (x, y, z) => { for (const s of G.world.solids?.cellAt?.(x, z) || []) if (s.type === 0 && s.y0 < y + 1 && hyp(x - s.x, z - s.z) < s.r0 + .12 || s.type === 2 && G.world.solids.top(s, x, z) > y - .2) return false; return true; };
  function want(key, id, x, y, z, yaw, pitch = 0, roll = 0) { if (taken.has(key) || live.has(key) || todo.some(o => o[0] === key) || level(x, z) > y - .02) return; todo.push([key, id, x, y, z, yaw, pitch, roll]); }
  function survey(p) {
    const cold = G.arena?.cold ? 2 : 1, s = seed(), r = Math.ceil(NEAR / CELL), ci = Math.round(p.x / CELL), cj = Math.round(p.z / CELL);
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { let u = hash(i, j, s + 1), f = null; for (const k of FLOOR) if ((u -= k[cold]) < 0) { f = k; break; } if (!f) continue;
      const x = (i + hash(i, j, s + 2) - .5) * CELL, z = (j + hash(i, j, s + 3) - .5) * CELL; if (hyp(x - p.x, z - p.z) > NEAR || Math.abs(x) > 118 || z > 118 || !(G.world.start?.grows(x, z) ?? true)) continue; const y = G.world.height(x, z); if (!Number.isFinite(y) || Math.abs(y - p.y) > 9 || !free(x, y, z)) continue;
      const yaw = hash(i, j, s + 4) * 6.283, h = y + lift(x, z), id = f[0], up = /mushroom|palecap/.test(id); let pitch = Math.PI / 2; if (!up) { const g = .3, dx = -Math.sin(yaw), dz = -Math.cos(yaw); pitch = Math.atan2(G.world.height(x + dx * g, z + dz * g) - G.world.height(x - dx * g, z - dz * g), g * 2); if (Math.abs(pitch) > .7) continue; }
      want(`${i},${j}`, id, x, h + ({ mushroom: .05, palecap: .05, rock: .03, tinder: .025 }[id] ?? .026), z, yaw, pitch); }
    // vine hangs in coils on the trunks, at chest height
    for (const T of G.world.TREES || []) if (!T.mid && !T.hub && hyp(T.x - p.x, T.z - p.z) < NEAR + T.r && hash(T.id, 7, s) < (cold === 2 ? .15 : .3)) { const a = hash(T.id, 8, s) * 6.283, dx = Math.cos(a), dz = Math.sin(a), y0 = G.world.height(T.x + dx * T.r * 1.3, T.z + dz * T.r * 1.3) + 1.15; v.set(T.x + dx * (T.r + 2.5), y0, T.z + dz * (T.r + 2.5)); const h = G.world.ray?.(v, e2.set(-dx, 0, -dz), 3); if (h && h.dist > .3) want('v' + T.id, hash(T.id, 9, s) < .3 ? 'resin' : 'vine', h.point.x + dx * .03, y0, h.point.z + dz * .03, Math.atan2(dx, dz)); }
  }
  const e2 = new THREE.Vector3();
  const mark = (key, it) => { taken.add(key); live.delete(key); if (it) delete it.eph; };
  W.adopt = () => { live.clear(); for (const it of G.items?.all || []) if (it.eph) { it.placed = true; live.set(it.eph, it); } };
  W.reset = () => { live.clear(); taken.clear(); todo.length = 0; at.set(1e9, 0, 0); t = 0; };
  W.update = dt => { const p = G.player?.actor?.pos; if (!p || !G.items?.spawn || !G.world?.height || G.world.inHall?.(p.x) || Math.abs(p.x) > 140) return;
    for (let n = 0; n < 2 && todo.length; n++) { const [key, id, x, y, z, yaw, pitch, roll] = todo.shift(), it = G.items.spawn(id, v.set(x, y, z), q.setFromEuler(e.set(pitch, yaw, roll, 'YXZ'))); if (it) { it.eph = key; live.set(key, it); } }
    if ((t += dt) < .25) return; t = 0; for (const [key, it] of live) { if (it.holder || it.gone || it.state !== 'ground' || !it.placed) { mark(key, it); continue; } if (level(it.pos.x, it.pos.z) > it.pos.y + .1 || hyp(it.pos.x - p.x, it.pos.z - p.z) > FAR) { live.delete(key); G.items.remove(it); } }
    if (hyp(p.x - at.x, p.z - at.z) > 2) { at.copy(p); survey(p); } };
  return W;
}
