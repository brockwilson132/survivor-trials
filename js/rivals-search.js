// Somebody who loses sight of you does not go home. They come to where they last saw you, slow down, push at the undergrowth and talk to it.
// They are told nothing: they work from the last place, fresh prints, sounds, and which bushes look worth a poke. It ends by itself.
import * as THREE from 'three';
import { cl } from './rivals-bridge.js';
import { STYLE } from './rivals-mind.js';
import { tone } from './rivals-speech.js';
export const LONGEST = 40;
const SAY = {
  bluff: { hard: ['I can see your boots.', 'Out. Now. I am not asking twice.', 'I can stand here all night.'], warm: ['Come out. I will make it quick, I promise.', 'I can hear you crying. It is all right.', 'I do not want to look any more. Please just stand up.'], sly: ['I can see your boots, you know.', 'You are holding your breath. I can tell.', 'Somebody is behind you.'], quiet: ['I see you.', 'Still warm here.'], scared: ['I know you are there! I know it!', 'Say something! Say something!'] },
  poke: ['Not in there.', 'Come on, come on.', 'You went in here.'], found: ['There you are.', 'Got you.', 'Up. Get up.'], heard: ['What was that?', 'I heard that.', 'Over there.'], prints: ['Your feet are talking.', 'This way. Fresh.'],
  quit: { hard: ['Run, then. I will know you next time.'], warm: ['Good. Stay hidden.'], sly: ['Fine. Keep the bush.'], quiet: ['Gone.'], scared: ['They are gone. They are gone. Move.'] } };
export function createSearch(G, R, X, V, M) {
  const S = { started: 0, found: 0, quit: 0, pokes: 0 }, rnd = () => G.rng(), any = L => L[rnd() * L.length | 0], say = (r, k, pri = 0) => { const L = SAY[k]; return R.say(r, k, null, pri, any(Array.isArray(L) ? L : L[tone(r)] || L.quiet)); };
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), live = (m, now) => m.search && now >= m.search.t0 && now < m.search.until && m.search.foe.alive;
  /** Close enough, or as close as the ground allows. */ const there = (r, p, d) => flat(r.pos, p) < d || r.mind.arrived && !r.mind.hasDest && flat(r.mind.dest, p) < 1 && flat(r.pos, p) < d + 2.5;
  /** They have you: back to it, unless their nerve has gone. */
  function caught(r, s) { const m = r.mind; m.search = null; S.found++; G.events.emit('search', { rival: r, state: 'found' }); if (m.fear < .65 && !(m.know[s.foe.ix].yielded > R.now)) R.engage(r, s.foe); }
  S.on = r => !!live(r.mind, R.now);
  /** Begin, unless they would rather let you go. at: the last place they really knew of. */
  S.begin = (r, a, at) => { const m = r.mind; if (!a?.isPlayer || !a.alive || !r.alive || R.gather || r.swimming || R.need > r.pos.y || R.now < (m.searchT || 0) || r.allies.has(a) || m.vendetta === 'avoid') return false;
    let n = 0; for (const o of R.list) if (o !== r && o.alive && S.on(o)) n++; if (n > 2) return false; const will = .5 + STYLE[r.style].aggr * 1.5 + r.temper.risk * .3 + m.rage * .3 + m.grudge[a.ix] * .4 + R.pressure * .3 - r.temper.warmth * .25 - m.fear * .7 - R.kin.bond(r) * .8 + (m.vendetta === 'hunt' ? .5 : 0) - (R.ease || 0) * .3; if (rnd() > will) return false;
    m.search = { foe: a, t0: R.now, until: R.now + 24 + 14 * r.skill.track + rnd() * 2, at: at.clone(), vel: m.know[a.ix].vel.clone(), list: null, i: 0, heard: m.heardT, near: false }; m.searchT = R.now + 75; m.goalUntil = 0; m.think = Math.min(m.think, .1); S.started++; G.events.emit('search', { rival: r, state: 'on' }); return true; };
  function end(r, state) { const m = r.mind; if (!m.search) return; m.search = null; m.goalUntil = 0; r.crouch = 0; if (state === 'quit') { const k = m.know[R.player?.ix]; if (k) k.t = -1e9; m.trailT = R.now + 60; m.specT = Math.max(m.specT, R.now + 60); S.quit++; if (rnd() < .75) say(r, 'quit'); } G.events.emit('search', { rival: r, state }); }
  /** Places near here a person could be lying, best first, not where a friend is already looking. */
  function places(r, s) { const c = []; for (let i = 0; i < 16; i++) { const an = rnd() * 6.283, d = 2.5 + rnd() * 12, x = s.at.x + Math.cos(an) * d, z = s.at.z + Math.sin(an) * d; if (Math.abs(x) > 118 || z < X.start().low(-112) || !X.start().inside(x, z) || z > 118) continue; const y = X.ground(x, s.at.y + 1.2, z); if (y === null || Math.abs(y - s.at.y) > 2.2 || X.depth(x, y, z) > .6) continue; let q = X.cover(x, z) * .9 + rnd() * .8 - d * .01 + (Math.cos(an) * s.vel.x + Math.sin(an) * s.vel.z) * .08; for (const o of r.allies) { const t = o.mind?.search?.list?.[o.mind.search.i]; if (t && Math.hypot(t.x - x, t.z - z) < 4) q -= 1; } c.push({ q, p: new THREE.Vector3(x, y, z) }); }
    c.sort((a, b) => b.q - a.q); const out = []; for (const e of c) if (out.length < 6 && !out.some(o => flat(o, e.p) < 2.6)) out.push(e.p); return out.sort((a, b) => flat(a, r.pos) - flat(b, r.pos)); }
  M.addGoal('search', { hold: 6, want: (r, m) => { const s = m.search; if (!s) return 0; if (!live(m, R.now)) { end(r, s.foe.alive ? 'quit' : 'off'); return 0; } if (m.know[s.foe.ix].see && m.know[s.foe.ix].d < 26 && !m.parley) { if (rnd() < .6) say(r, 'found', 1); caught(r, s); return 0; } if (R.gather || r.swimming || R.need > r.pos.y || m.fear > .8) { end(r, 'off'); return 0; } return m.threat && m.threat.d < 14 ? .3 : .85; },
    run(r, m) { const s = m.search, k = m.know[s.foe.ix]; if (!s) return;
      if (m.heardT > s.heard) { s.heard = m.heardT; if (m.heardD < 30 && m.heardT > s.t0 + 1 && flat(m.heard, r.pos) > 2.5) { s.at.copy(m.heard); s.vel.set(0, 0, 0); s.list = null; s.near = false; m.act = null; V.stop(r); if (rnd() < .5) say(r, 'heard'); } }
      if (m.act) return; if (m.failed) { m.failed = false; if (s.list) s.i++; else s.near = true; }
      if (!s.near) { if (!there(r, s.at, 2.6)) { V.go(r, s.at, flat(r.pos, s.at) > 9 ? 'jog' : 'walk', 2); return; } s.near = true; }
      if (!s.list) { const q = R.trail.find(r.pos.x, r.pos.z, 4 + r.skill.track * 6, 90, s.foe.ix, k.t + .5); // a print they can see from here beats any guess
        if (q >= 0) { k.t = R.trail.t[q]; s.at.set(R.trail.x[q], R.trail.y[q], R.trail.z[q]); s.near = false; if (rnd() < .3) say(r, 'prints'); return; } s.list = places(r, s); s.i = 0; s.leg = -1; }
      const p = s.list[s.i]; if (!p) { s.list = null; s.at.x += (rnd() - .5) * 8; s.at.z += (rnd() - .5) * 8; return; }
      if (!there(r, p, 1.7)) { if (s.leg !== s.i) { s.leg = s.i; s.legT = R.now; } if (R.now - s.legT > 7) { s.i++; V.stop(r); return; } V.steer(r, p.x, p.z, 1.45); m.gait = 'walk'; if (rnd() < .16) say(r, 'bluff'); return; }
      V.stop(r); r.yaw = Math.atan2(r.pos.x - p.x, r.pos.z - p.z); M.act(r, 'probe', 1.5 + rnd() * 1.1, () => { s.i++; S.pokes++; r.swing = .4; G.audio?.play?.('brush', { pos: p, gain: 1 }); X.noise(r, .14); const a = s.foe, hit = Math.hypot(a.pos.x - p.x, a.pos.z - p.z) < 1.15 && Math.abs(a.pos.y - p.y) < 1.6; if (hit) { k.see = true; k.t = R.now; k.pos.copy(a.pos); k.d = flat(a.pos, r.pos); say(r, 'found', 1); G.input?.hands?.left?.pulse?.(.6, 120); caught(r, s); } else if (rnd() < .4) say(r, rnd() < .55 ? 'bluff' : 'poke'); }); } });
  S.step = () => { for (const r of R.list) { const m = r.mind, s = m.search; if (!s) continue; if (m.direct && !m.fight && s.list?.[s.i] && flat(r.pos, s.list[s.i]) < 1.4) V.stop(r); if (s && r.alive && m.fight?.foe === s.foe) { S.found++; m.search = null; G.events.emit('search', { rival: r, state: 'found' }); } } };
  S.reset = () => { S.started = S.found = S.quit = S.pokes = 0; };
  return S;
}
