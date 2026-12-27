// Shaders are made ready while everyone is still in the hall, a few at a time, so that the first look at the forest does not stop to compile.
// First the title page works; then, a few objects a frame, everything there is gets drawn once out of sight, the hall before the forest (first()). After that comes what is made later: bodies, props and gear that appear between the title and the doors.
import { sendLand } from './look-land.js';
const linked = new WeakSet();
/** Finishes at most one compiled shader. True when none is left waiting; never blocks where the browser can compile in the background. */
export function settle(R) {
  let all = true, did = false; for (const p of R.info.programs) { if (linked.has(p)) continue; if (did || !p.isReady()) { all = false; continue; } p.getUniforms(); linked.add(p); did = true; } return all;
}
export function create(G) {
  const R = G.renderer, known = new WeakMap(), todo = [], still = G.params?.has('still'); let wait = 1;
  // One material needs another shader for each of these.
  const kind = o => (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isBatchedMesh ? 4 : 0) | (o._colorsTexture ? 8 : 0) | (o.isSkinnedMesh ? 16 : 0) | (o.geometry?.attributes?.tangent ? 32 : 0) | (o.morphTexture ? 64 : 0);
  const note = (o, m) => { if (!m) return; const k = 1 << 7 | kind(o); let s = known.get(m); if (!s) known.set(m, s = new Set()); if (!s.has(k)) { s.add(k); todo.push(o); } };
  const find = o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; if (Array.isArray(o.material)) for (const m of o.material) note(o, m); else note(o, o.material); };
  let now = null; const one = { traverse(f) { f(now); }, traverseVisible() {} }; // hands three a single object without its children
  // Everything that exists when the title page appears, in three groups: what a practice fight shows at once, the hall, the arena. Each goes through all stages before the next.
  // seen(objects, sun) draws only these; ancestors and whatever holds a light stay switched on, or the shaders would be others.
  let groups = [], queue = null, stage = 0, at = 0, extra = [];
  const drawable = o => o.isMesh || o.isPoints || o.isLine || o.isSprite, up = (set, o) => { for (; o && !set.has(o); o = o.parent) set.add(o); };
  const seen = (list, on) => { const need = new Set(), was = [], sun = G.weather?.sun, cast = sun?.castShadow; for (const o of list) up(need, o); G.scene.traverse(o => { if (o.isLight) up(need, o.parent); }); G.scene.traverse(o => { if (o.isLight) return; was.push(o, o.visible, o.frustumCulled); o.visible = need.has(o); o.frustumCulled = false; });
    try { if (sun) { sun.castShadow = on; if (on) G.look?.shadow?.now(true); R.shadowMap.needsUpdate = on; } R.render(G.scene, G.camera); } catch (e) { console.warn('warm', e.message); } finally { for (let i = 0; i < was.length; i += 3) { was[i].visible = was[i + 1]; was[i].frustumCulled = was[i + 2]; } if (sun) sun.castShadow = cast; } };
  const add = o => { if (o && !o.parent) { o.visible = false; G.scene.add(o); extra.push(o); } }, clean = () => { if (!extra.length) return; for (const o of extra) { o.removeFromParent(); o.visible = true; } extra = []; };
  const compile = (o, on) => { const sun = G.weather?.sun, cast = sun?.castShadow; if (sun) sun.castShadow = on; now = o; try { if (o.parent) R.compile(one, G.camera, G.scene); } finally { if (sun) sun.castShadow = cast; now = null; } };
  // Stages: ask for the shaders, wait for them (the browser makes them beside the game where it can), draw everything without and then with the sun's shadows.
  const STEP = [n => { for (const o of queue.slice(at, at + n)) { compile(o, false); compile(o, true); } }, null, n => seen(queue.slice(at, at + n), false), n => seen(queue.slice(at, at + n), true)];
  const step = n => { if (stage === 1) { if (settle(R)) stage = 2; return; } STEP[stage](n); if ((at += n) >= queue.length) { at = 0; if (++stage > 3) { clean(); stage = 0; if (!(queue = groups.shift())) end(); } } };
  const end = () => { if (G.look?.high) G.look.warm(); G.look?.shadow?.now(); R.shadowMap.needsUpdate = true; };
  return { always: true, /* the board of a practice fight pauses the game: a good moment */ get left() { return todo.length + groups.reduce((a, g) => a + g.length * 4, 0) + (queue ? queue.length * (4 - stage) - at : 0); },
    /** Puts everything in line. main.js calls it once the title page's buttons work. */
    first() { if (still) return; const all = l => { const out = []; for (const o of l) o.traverse(x => { if (drawable(x)) out.push(x); }); return out; }, far = [], near = [], v = new G.THREE.Vector3(); G.scene.updateMatrixWorld(); G.scene.traverse(o => { if (drawable(o)) { let q = o; while (q.parent && q.parent !== G.scene) q = q.parent; (q === G.rig || v.setFromMatrixPosition(o.matrixWorld).x > 500 ? near : far).push(o); } });
      const r = G.rivals?.list?.[0]; add(r && G.bodies?.create?.({ ...r.looks, id: r.id, name: r.name })?.root); add(G.bodies?.shades?.()); add(G.items?.mesh?.('machete')); groups = [all(extra), near, far].filter(g => g.length); queue = groups.shift(); stage = at = 0; },
    /** Takes the borrowed person and things out of the scene before a game starts: the person is handed out again. */
    clear: clean,
    /** All that is left at once, for somebody who goes straight out into the arena. */
    finish() { while (sendLand(R)); while (queue) { if (stage === 1) stage = 2; step(64); } },
    update(dt) {
      if (still) return; if (queue) { if (G.state !== 'menu' && !(G.rig.position.x > 500)) return this.finish(); const t = performance.now(), busy = G.state !== 'menu'; do step(busy ? 3 : 8); while (queue && !busy && performance.now() - t < 24); return; }
      settle(R); if (!(G.rig.position.x > 500)) { todo.length = 0; return; }
      if (!todo.length) { if ((wait -= dt) > 0) return; wait = 2; G.scene.traverse(find); if (!todo.length) return; }
      const sun = G.weather?.sun, cast = sun?.castShadow; if (sun) sun.castShadow = true; // as out in the forest
      try { for (let n = 0; n < 6 && todo.length; n++) { now = todo.pop(); if (now.parent) R.compile(one, G.camera, G.scene); } } finally { if (sun) sun.castShadow = cast; now = null; } } };
}
