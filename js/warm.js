// Shaders are made ready while everyone is still in the hall, a few at a time, so that the first look at the forest does not stop to compile.
// main.js draws everything once behind the title. This covers what is made later: bodies, props and gear that appear between the title and the doors.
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
  return { get left() { return todo.length; },
    update(dt) {
      if (still) return; settle(R); if (!(G.rig.position.x > 500)) { todo.length = 0; return; }
      if (!todo.length) { if ((wait -= dt) > 0) return; wait = 2; G.scene.traverse(find); if (!todo.length) return; }
      const sun = G.weather?.sun, cast = sun?.castShadow; if (sun) sun.castShadow = true; // as out in the forest
      try { for (let n = 0; n < 6 && todo.length; n++) { now = todo.pop(); if (now.parent) R.compile(one, G.camera, G.scene); } } finally { if (sun) sun.castShadow = cast; now = null; } } };
}
