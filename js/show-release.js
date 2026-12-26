// The doors, and the first seconds after them. The steel lifts slowly while the count runs, so you see the ground, then the gear, then the others,
// before you are let go. After the horn most of the world drops away for a few seconds: your own breath and feet, and whoever is close enough to touch.
export const RISE = 8, UP = .8, HUSH = 15, TREES = 36; // seconds of lifting before the horn; how far up it gets (it still blocks the way); longest hush; metres from your door that end it
export function createRelease(G, S) {
  const me = () => G.player?.actor, from = { x: 0, z: 0 }; let lift = false, t = -1, cut = false, breath = 0, inn = false, q = 0;
  const X = { get quiet() { return q; }, get on() { return t >= 0; },
    /** Bring the sound back now. */
    end() { cut = true; },
    reset() { lift = cut = false; t = -1; q = breath = 0; if (G.audio) G.audio.quiet = 0; },
    update(dt) { if (G.paused) return; const M = G.match, a = me(); if (G.state !== 'play') { if (q || t >= 0) X.reset(); return; }
      if (M?.locked) { const D = G.world?.doors, c = M.clock; if (!D?._apply || c < -RISE || c >= 0) return; if (!lift) { lift = true; G.audio?.play?.('door', { gain: .55, rate: .45 }); for (const h of ['left', 'right']) G.input?.hands?.[h]?.pulse?.(.15, 400); } const u = (c + RISE) / RISE; D.open = D.target = UP * u * (.55 + .45 * u); D._apply(); lungs(dt, 1.5); return; }
      if (t < 0) return; t += dt; const far = a?.pos ? Math.hypot(a.pos.x - from.x, a.pos.z - from.z) > TREES : false; if (t > HUSH || far || !a?.alive || hunted(a)) cut = true;
      const want = cut ? 0 : t < .7 ? 0 : 1; q += (want - q) * Math.min(1, dt * (cut ? 2.2 : 3)); if (G.audio) G.audio.quiet = q; if (q > .3) lungs(dt, 1.05); if (cut && q < .02) { q = 0; t = -1; if (G.audio) G.audio.quiet = 0; } } };
  /** Somebody coming for you is never hidden by the quiet. */
  const hunted = a => { for (const r of G.rivals?.list || []) if (r.alive && r.mind?.fight?.foe === a && r.pos.distanceToSquared(a.pos) < 300) return true; return false; };
  function lungs(dt, every) { if ((breath -= dt) > 0) return; breath = every * .5; inn = !inn; G.audio?.play?.(inn ? 'breath_in' : 'breath_out', { gain: .75, dry: true }); }
  G.events.on('match-start', () => { const p = me()?.pos; if (!p) return; from.x = p.x; from.z = p.z; t = 0; cut = false; q = 0; }); G.events.on('hit', ({ target }) => { if (target?.isPlayer) cut = true; });
  G.save?.register?.('release', { version: 1, save: () => ({}), load() { X.reset(); } });
  return X;
}
