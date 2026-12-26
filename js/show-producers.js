// The people running the show. When it goes quiet they push contestants together, always with a warning and always with a way out.
import * as THREE from 'three';
const V = () => new THREE.Vector3();
export function createProducers(G) {
  const live = [], P = V(), v = V(); let dull = 0, cool = 0, still = 0, anchorAt = V(), cuts = 0, turn = 0, stage = null, lastKind = '', tick = 0;
  const me = () => G.player?.actor, near = (p, r) => (G.rivals?.list || []).filter(a => a.alive && a.pos && a.pos.distanceTo(p) < r);
  const X = { live, get boredom() { return dull; }, get still() { return still; }, get cooling() { return cool; },
    excite(n) { dull = Math.max(0, dull - n); },
    /** kind: 'fire' | 'bridge' | 'animals'. Never lands on anyone: there is always a warning first. */
    provoke(kind, pos, o = {}) {
      const ev = { kind, pos: V().copy(pos), t: 0, warn: o.warn ?? (kind === 'bridge' ? 9 : 7), life: kind === 'fire' ? 75 : 20, r: 0, fires: [], done: false, bridge: null, by: null, hurt: new Map() };
      if (kind === 'bridge') { let b = null, bd = 1e9; for (const x of G.world?.bridges || []) { if (!(x.hp > 0) || !x.a || !x.b) continue; v.addVectors(x.a.pos || x.a, x.b.pos || x.b).multiplyScalar(.5); const d = v.distanceTo(pos); if (d < bd) { bd = d; b = x; ev.pos.copy(v); } } if (!b) return null; ev.bridge = b; } if (live.length > 3) return null; live.push(ev); G.audio?.play('chime', { pos: ev.pos, gain: 1.4 }); lastKind = kind; if (kind === 'bridge') cuts++; if (kind === 'fire') G.fx?.smoke?.(ev.pos); if (kind === 'animals') G.audio?.play(G.rng() < .5 ? 'wolf_howl' : 'boar_squeal', { pos: ev.pos }); if (me()?.pos?.distanceTo(ev.pos) < 60) G.ui?.toast(kind === 'fire' ? 'Smoke' : kind === 'bridge' ? 'Bridge charge armed' : 'Something is being driven this way', { icon: kind === 'fire' ? 'warm' : kind === 'bridge' ? 'no' : 'track', col: '#ff8c4a', seconds: 4 }); return ev;
    },
    clear() { for (const e of live) stop(e); live.length = 0; dull = cool = still = cuts = 0; lastKind = ''; cool = 80; turn = 0; stage = null; X.stage = X.gather = null; if (G.match) G.match.gather = null; },
    update(dt) {
      if (G.state !== 'play' || G.match?.locked) { return; } const a = me(); cool -= dt; dull += dt; tick -= dt;
      if (a?.pos) { if (a.pos.distanceTo(anchorAt) > 14) { anchorAt.copy(a.pos); still = 0; } else still += dt; }
      for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; e.t += dt; if (step(e, dt)) { stop(e); live.splice(i, 1); } }
      if (tick <= 0) { tick = 2; plan(a); }
    } };
  const stop = e => { for (const f of e.fires) f?.stop?.(); e.fires.length = 0; };
  function step(e, dt) {
    if (e.t < e.warn) { if (e.kind === 'fire' && Math.random() < dt * 2) G.fx?.smoke?.(e.pos); if (e.kind === 'bridge') { e.bridge.sway?.(.35); if (Math.floor(e.t) !== Math.floor(e.t - dt)) { G.audio?.play('tick', { pos: e.pos, gain: 3, rate: 1 + e.t * .1 }); G.fx?.spark?.(e.pos); } } return false; }
    if (e.kind === 'bridge') { const b = e.bridge; if (b.hp > 0) { b.cut?.(); if (b.hp > 0) b.hp = 0; G.audio?.play('rope_snap', { pos: e.pos }); G.audio?.play('bridge_fall', { pos: e.pos }); } return true; }
    if (e.kind === 'animals') { G.creatures?.drive?.(G.rng() < .55 ? 'wolf' : 'boar', e.pos); G.events.emit('noise', { pos: e.pos, loudness: .7, by: null }); return true; }
    // Fire: a ring that widens slowly enough to walk away from, and dies at the water's edge or in heavy rain.
    e.r = Math.min(9, (e.t - e.warn) * .22 + 1.2); const want = Math.min(6, 1 + e.r * .7 | 0); while (e.fires.length < want) { const an = e.fires.length * 2.4, r = e.fires.length ? e.r * .8 : 0, x = e.pos.x + Math.cos(an) * r, z = e.pos.z + Math.sin(an) * r, y = G.world?.ground?.(x, e.pos.y + .5, z); v.set(x, Number.isFinite(y) ? y : e.pos.y, z); const wet = (G.water?.depth?.(x, v.y, z) ?? 0) > 0; const f = wet ? null : G.fx?.fire?.(v.clone(), 1.6); e.fires.push(f || {}); if (!wet) { G.world?.decal?.(v.clone(), P.set(0, 1, 0), 'scorch', 1.6); G.audio?.play('ignite', { pos: v }); } }
    if ((e.burn = (e.burn || 0) - dt) <= 0) { e.burn = 1; G.events.emit('noise', { pos: e.pos, loudness: .35, by: null }); for (const a of G.match?.actors || []) if (a.alive && a.pos && Math.hypot(a.pos.x - e.pos.x, a.pos.z - e.pos.z) < e.r * .75 && Math.abs(a.pos.y - e.pos.y) < 2.5 && (G.water?.depth?.(a.pos.x, a.pos.y, a.pos.z) ?? 0) < .3) { const n = (e.hurt.get(a) || 0) + 1; e.hurt.set(a, n); if (n > 1) G.combat?.damage?.(a, { part: n % 2 ? 'legL' : 'legR', kind: 'burn', amount: .07, point: a.pos, by: null }); } }
    return e.t > e.life * (1 - .5 * (+G.weather?.rain || 0));
  }
  // The last stage: one bridge high in the trees is lit and called. Everything else is taken away, a piece at a time, starting with whoever is farthest from it.
  const mid = b => v.addVectors(b.a.pos || b.a, b.b.pos || b.b).multiplyScalar(.5), high = () => (G.world?.bridges || []).filter(b => b.hp > 0 && !b.broken && mid(b).y > (G.water?.level ?? 0) + .2 && mid(b).y > 16);
  function close(a) {
    if (cool > 0) return; const L = (G.match.actors || []).filter(x => x.alive && x.pos); if (L.length < 2) return; let T = high(); if (!T.length) return; if (!stage || !T.includes(stage)) { let bs = 1e9; for (const b of T) { mid(b); let n = 0; for (const x of L) n += Math.hypot(x.pos.x - v.x, x.pos.z - v.z); if (n < bs) { bs = n; stage = b; } } X.stage = stage; X.gather = V().copy(mid(stage)); G.match.gather = X.gather; }
    const H = X.gather, far = p => Math.hypot(p.x - H.x, p.z - H.z); cool = 26; turn++; G.audio?.play('horn', { pos: H }); G.fx?.spark?.(H); G.events.emit('noise', { pos: H, loudness: 1, by: null }); G.rivals?.hear?.(H, 1, null);
    if (turn % 2) { T = T.filter(b => b !== stage).sort((x, y) => far(mid(y)) - far(mid(x))); const b = T.find(b => !a?.alive || mid(b).distanceTo(a.pos) > 9); if (b && T.length > 3) { X.provoke('bridge', V().copy(mid(b))); return; } }
    const out = L.filter(x => far(x.pos) > 9).sort((x, y) => far(y.pos) - far(x.pos))[0]; if (!out) return; const an = Math.atan2(out.pos.z - H.z, out.pos.x - H.x), r = out.isPlayer ? 13 : 1.5, p = V().set(out.pos.x + Math.cos(an) * r, out.pos.y + .2, out.pos.z + Math.sin(an) * r); X.provoke('fire', p, { warn: 8 }); }
  function plan(a) {
    if (G.match?.closing) return close(a);
    if (cool > 0 || !G.match || G.match.clock < 150) return; const press = G.match.pressure || 0, need = 150 - press * 70 - (G.settings.difficulty ?? 1) * 12, idle = still > 170; if (dull < need && !idle) return;
    // Leave people alone who are hurt, already fighting, about to be flooded, or trying to rest after a wound.
    const h = a?.health?.blood ?? 5, siren = G.match.nextSurge?.in < 90 || G.match.rising > 40; if (siren) return; const fair = a?.alive && h > 3.4 && (a.vitals?.warmth ?? 1) > .22, onMe = fair && (idle || G.rng() < .5) && !near(a.pos, 18).length; let pos = V(), toward = null;
    if (onMe) { // from the far side, so that the way out leads toward somebody
      let bd = 1e9; for (const r of G.rivals?.list || []) if (r.alive && r.pos) { const d = r.pos.distanceTo(a.pos); if (d < bd) { bd = d; toward = r.pos; } } const an = toward ? Math.atan2(a.pos.z - toward.z, a.pos.x - toward.x) + (G.rng() - .5) * .9 : G.rng() * 6.28, r = 24 + G.rng() * 10; pos.set(a.pos.x + Math.cos(an) * r, a.pos.y, a.pos.z + Math.sin(an) * r);
    } else { const L = (G.rivals?.list || []).filter(r => r.alive && r.pos && (!a || r.pos.distanceTo(a.pos) > 30)); if (!L.length) return; const r = L[G.rng() * L.length | 0], an = G.rng() * 6.28; pos.set(r.pos.x + Math.cos(an) * 16, r.pos.y, r.pos.z + Math.sin(an) * 16); }
    pos.x = Math.max(-118, Math.min(118, pos.x)); pos.z = Math.max(-66, Math.min(118, pos.z)); const g = G.world?.ground?.(pos.x, pos.y + 2, pos.z); if (Number.isFinite(g)) pos.y = g;
    const dry = (G.water?.depth?.(pos.x, pos.y, pos.z) ?? 0) < .05, K = []; if (dry && (+G.weather?.rain || 0) < .7) K.push('fire'); K.push('animals'); if (cuts < 4 && G.match.surge >= 1 && (G.world?.bridges || []).filter(b => b.hp > 0).length > 3) K.push('bridge'); const pick = K.filter(k => k !== lastKind), kind = (pick.length ? pick : K)[G.rng() * (pick.length || K.length) | 0];
    if (kind === 'bridge' && a?.pos) { const b = (G.world.bridges).some(b => b.hp > 0 && v.addVectors(b.a.pos || b.a, b.b.pos || b.b).multiplyScalar(.5).distanceTo(a.pos) < 9); if (b) return; }
    if (X.provoke(kind, pos)) { cool = 105 - press * 35; dull *= .35; still = 0; }
  }
  return X;
}
