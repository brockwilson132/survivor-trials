// What people do at the stations while they train: shoot, hit the figures, climb the wall, tie, strike sparks, bandage; and between goes they stand up, shake
// it off, watch each other and talk. Each go is a list of beats: a pose, how long, and what happens at its start. js/rivals-walk.js gets them there and holds
// their place; js/rivals.js shows the pose. Bows and blades are only for show: nobody can take or be hurt by them.
const { sin, cos, max, min, abs, hypot, atan2, PI } = Math, rnd = Math.random, wrap = a => atan2(sin(a), cos(a)), of = L => L[rnd() * L.length | 0];
const ARMS = ['combatknife', 'machete', 'sword', 'spear'], CLIMB = .30; // m the body keeps from the wall
export function createDrill(G, R) {
  const D = {}, lanes = new Map(), state = new Map(), hall = () => G.show?.hall, near = r => { const P = R.player?.pos; return P ? hypot(P.x - r.pos.x, P.z - r.pos.z) : 99; };
  const sound = (r, n, gain, far = 14) => { if (near(r) < far) G.audio?.play?.(n, { pos: r.eye, gain, rate: .95 + rnd() * .1 }); };
  // --- goes. f is called when the beat starts, tick while it lasts.
  const rest = (d, r) => { const o = other(r); return [{ p: rnd() < .35 && o ? 'talk' : 'idle', s: 2.5 + rnd() * 4, blend: .6, look: o }, ...(rnd() < .5 ? [{ p: 'idle', s: 1.5 + rnd() * 2.5, look: other(r) }] : [])]; };
  const other = r => { let b = null, bs = 7; for (const o of R.list) { if (o === r || !o.practice || o.hidden) continue; const s = hypot(o.pos.x - r.pos.x, o.pos.z - r.pos.z) * (.5 + rnd()); if (s < bs) { bs = s; b = o; } } return b; };
  const GO = {
    bow(d, r) { const n = 2 + (rnd() * 3 | 0), L = [], good = r.practice.quality ?? .4; for (let i = 0; i < n; i++) { const t = d.aim = hall()?.butts?.(r.pos), pull = 1 + rnd() * .5, hold = .5 + rnd() * 1.3; if (!t) break;
        L.push({ p: 'aim', s: .7 + rnd() * .5, blend: .45, at: t }, { p: 'draw', s: pull + hold, blend: .2, at: t, f: () => sound(r, 'bow_draw', .25, 8), tick: (b, u) => { b.drawn = min(1, u / pull); } }, { p: 'aim', s: .5 + rnd() * .4, blend: .08, at: t, f: () => { sound(r, 'bow_release', .4); hall()?.loose?.(r, t, good); } }, { p: 'idle', s: .9 + rnd() * 1.1, blend: .5, at: t }); } return [...L, ...rest(d, r)]; },
    blade(d, r) { const L = [], spear = d.id === 'spear', knife = d.id === 'combatknife', to = r.practice.at, beat = knife ? .62 : spear ? .95 : .85; for (let g = 1 + (rnd() * 3 | 0); g--;) { L.push({ p: 'guard', s: .7 + rnd() * 1.3, blend: .3, at: to, dx: (rnd() - .5) * .7, dz: -rnd() * .3 });
        for (let n = 1 + (rnd() * 4 | 0); n--;) { const p = spear ? of(['thrust', 'thrust', 'low']) : knife ? of(['swing', 'thrust', 'low', 'swing']) : of(['swing', 'low', 'swing', 'heavy', 'thrust']); L.push({ p, once: true, s: (p === 'heavy' ? 1.25 : beat) + rnd() * .15, blend: .08, at: to, dz: .16, hit: true }); } L.push({ p: 'guard', s: .4, blend: .2, at: to, dz: -.25 }); } return [...L, ...rest(d, r)]; },
    snare: (d, r) => [...hands(['tie', 'dig', 'tie', 'dig', 'tie'], 3, 3), ...rest(d, r)], aid: (d, r) => [...hands(['wrap', 'tie', 'wrap', 'treat'], 3, 4), ...rest(d, r)],
    fire: (d, r) => [...hands(['dig', 'strike', 'blow', 'strike', 'blow'], 2, 3.5, p => p === 'strike' && (() => sound(r, 'strike_flint', .2, 7))), ...rest(d, r)],
    climb(d, r) { const l = lane(r); if (!l) return rest(d, r); return [{ p: 'idle', s: .6, walk: l.foot, yaw: l.yaw }, { p: 'reach', s: .7, blend: .3 }, { up: 2.6 + rnd() * 2.2 }, { p: 'climb', s: 1 + rnd() * 2, still: true, look: { pos: l.foot } }, { up: 0 }, { p: 'idle', s: .5 }, { p: 'idle', s: .3, home: true }, ...rest(d, r), ...rest(d, r)]; },
  };
  const hands = (L, lo, more, f) => { const i = rnd() * L.length | 0, n = 2 + (rnd() * 3 | 0); return Array.from({ length: n }, (_, k) => { const p = L[(i + k) % L.length]; return { p, s: lo + rnd() * more, blend: k ? .45 : .7, f: f?.(p) || null, down: true }; }); };
  /** One person to a lane of the wall. */
  function lane(r) { const L = G.world?.hall?.stations?.climbing?.lanes; if (!L) return null; for (const l of L) { const by = lanes.get(l); if (by && by !== r) continue; const P = R.player?.pos; if (P && hypot(P.x - l.x, P.z - l.z) < 1.6) continue; lanes.set(l, r); return { foot: { x: l.x, y: l.y, z: l.z + CLIMB, clone() { return { ...this }; } }, yaw: 0, l }; } return null; }
  const free = r => { for (const [l, by] of lanes) if (by === r) lanes.delete(l); };
  const start = (r, d) => { const b = d.go[d.i]; d.t = 0; d.fired = false; if (b?.up !== undefined) d.top = b.up; if (b?.p) r.poseNow = null; b?.f?.(); if (b?.walk) { d.home ||= { pos: r.practice.pos.clone(), yaw: r.practice.yaw }; r.practice.pos.set(b.walk.x, b.walk.y, b.walk.z); r.practice.yaw = d.yaw = b.yaw; } if (b?.home && d.home) { r.practice.pos.copy(d.home.pos); r.practice.yaw = d.yaw = d.home.yaw; d.home = null; free(r); } };
  function take(r, d) { const want = r.practice.station === 'bow' ? r.ix % 3 === 2 ? 'compound' : 'recurve' : r.practice.station === 'blade' ? ARMS[r.ix % ARMS.length] : null; d.id = want; if (!want || d.item || !r.body?.attach || r.held?.right || r.held?.left) return; const def = G.items?.defs?.[want], mesh = def && G.items.mesh?.(want); if (!mesh?.isObject3D) return; d.item = { id: want, def, mesh }; r.body.attach(d.item, 'right'); }
  const drop = (r, d) => { if (d.item) { const b = r.body; if (b) for (const s of ['left', 'right']) if (b.held?.[s] === d.item) { b.held[s] = null; b.long = false; } if (b?.str) for (const o of b.str) o.visible = false; d.item.mesh.removeFromParent(); d.item = null; } };
  /** Somebody stops training: what they held goes, and so does their place on the wall. */
  D.stop = r => { const d = state.get(r); if (!d) return; drop(r, d); free(r); state.delete(r); r.go = null; };
  D.reset = () => { for (const r of [...state.keys()]) D.stop(r); lanes.clear(); };
  /** True while they hang on the wall and walking must wait. */
  D.up = r => (state.get(r)?.h || 0) > 0;
  /** One frame for somebody who has a station. Moves them a little about their place, or up the wall, and returns the beat to show, or null while they walk. */
  D.step = (r, dt, busy) => { const p = r.practice; let d = state.get(r); if (!GO[p.station]) { if (d) { if (d.h > 0) { d.h = max(0, d.h - 2.2 * dt); r.pos.y += d.h; return { p: 'climb' }; } D.stop(r); } return null; }
    if (!d) { state.set(r, d = { go: [], i: 0, t: 0, h: 0, top: 0, ox: 0, oz: 0, wait: .2 + rnd() * .8, yaw: p.yaw, home: null, item: null }); }
    take(r, d); if (r.down > 0) { d.h = 0; d.ox = d.oz = 0; d.go = []; d.i = 0; free(r); d.home = null; return null; }
    // turned to face somebody: they talk, and go back to it after a while
    if (abs(wrap(p.yaw - d.yaw)) > .02 && !d.h) { if (d.away === undefined) { d.away = d.home?.yaw ?? d.yaw; d.home = null; free(r); } d.yaw = p.yaw; d.pause = 9; d.go = []; d.i = 0; } if (d.pause > 0) { d.ox *= .9; d.oz *= .9; r.pos.x += d.ox; r.pos.z += d.oz; if (r.speaking > R.now || hypot(r.pos.x - (R.player?.pos.x ?? 0), r.pos.z - (R.player?.pos.z ?? 0)) < 1.6) d.pause = max(d.pause, 2.5); if ((d.pause -= dt) <= 0) { p.yaw = d.yaw = d.away; d.away = undefined; } return { p: 'idle', blend: .5 }; }
    if (busy && !d.h) { d.ox = d.oz = 0; return null; } if (d.wait > 0) { d.wait -= dt; return { p: 'idle', blend: .3 }; }
    let b = d.go[d.i]; if (!b) { d.go = GO[p.station](d, r); d.i = 0; b = d.go[0]; if (!b) return null; start(r, d); }
    d.t += dt; let end = d.t > b.s;
    if (b.up !== undefined) { const v = (b.up > d.h ? .62 : -.8) * (.25 + .75 * max(0, sin(d.t * 2.6 + r.ix)) ** .5); /* hold by hold */ d.h += v * dt; end = v > 0 ? d.h >= b.up : d.h <= 0; if (end) d.h = b.up; }
    if (b.walk && hypot(r.pos.x - b.walk.x, r.pos.z - b.walk.z) > .2) end = false; if (b.home && hypot(r.pos.x - p.pos.x, r.pos.z - p.pos.z) > .3) end = false;
    // small steps about the place, along their own sideways and forwards
    const tx = b.dx ?? d.dx ?? 0, tz = b.dz ?? 0; d.dx = b.once || b.p === 'guard' ? tx : 0; const c = cos(r.yaw), s = sin(r.yaw), gx = c * d.dx - s * tz, gz = -s * d.dx - c * tz, ex = gx - d.ox, ez = gz - d.oz, l = hypot(ex, ez), v = min(l * 3, .55) * dt; if (l > 1e-4) { d.ox += ex / l * v; d.oz += ez / l * v; } r.pos.x += d.ox; r.pos.z += d.oz; r.vel.x += l > .05 ? ex / l * v / dt : 0; r.vel.z += l > .05 ? ez / l * v / dt : 0;
    if (d.h > 0) { r.pos.y += d.h; r.eye.y += d.h; }
    if (b.hit && !d.fired && d.t > b.s * .5) { d.fired = true; if (p.at) sound(r, of(['blunt', 'chop']), .3); } b.tick?.(r.body || {}, d.t); if (end) { d.i++; if (d.i < d.go.length) start(r, d); }
    const o = b.at || (b.look?.eye?.y ? b.look.eye : b.look?.pos); return { p: b.up !== undefined ? 'climb' : b.p, blend: b.blend ?? .3, once: b.once, look: o || (b.down ? DOWN : null), steps: true }; };
  const DOWN = D.DOWN = {}; // they look at their own hands
  return D;
}
