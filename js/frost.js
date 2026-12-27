// The killing line of the arenas where danger comes down from above: cold in the frozen valley, smoke in the broken stadium, poison fog over the jungle clock. Above it nobody lasts long. Where water rises instead it stays out of the way.
//   level      height of the line now, Infinity when there is none        next   the height announced for the coming fall, Infinity if none
//   lower(to, seconds) moves it; over(pos) metres above it, 0 or less below; bite(pos) 0..1, how bad it is there
//   chill(pos), choke(pos)  the same, but only where it is cold, and only where it is something to breathe in: what survival-vitals.js feels
import { FOG } from './world-mat.js';
const FIRES = 9, TOP = 34, NONE = 1e4, /** world-mat.js draws the line as smoke instead of white cold when this is added to its height */ SMOKE = 2000, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v; // the line starts out of sight above the rim
export function create(G) {
  let from = Infinity, to = Infinity, prog = 1, secs = 1, said = false, near = 0; const falls = () => !!G.arena?.falls, look = () => { FOG.glow.value[3] = F.level < NONE ? F.level + (G.arena?.def.pressure.kind === 'smoke' ? SMOKE : 0) : NONE; };
  const at = () => prog >= 1 ? to : from + (to - from) * prog * prog * (3 - 2 * prog);
  const F = { level: Infinity, next: Infinity, falling: false, /** 0 to 1: how much of it is round the player's head */ around: 0,
    lower(l, s = 60) { if (!falls()) return; from = Number.isFinite(F.level) ? F.level : TOP; to = l; secs = Math.max(.01, s); prog = s <= 0 ? 1 : 0; F.level = at(); F.falling = prog < 1; F.next = Math.min(F.next, l); },
    over: p => p.x > 500 ? -NONE : F.level === Infinity ? -NONE : p.y + 1 - F.level,
    bite(p) { const o = F.over(p); return o <= 0 ? 0 : cl(.3 + o / 9); }, chill: p => G.arena?.cold ? F.bite(p) : 0, choke: p => falls() && !G.arena.cold ? F.bite(p) : 0,
    reset() { from = to = F.level = F.next = Infinity; prog = secs = 1; F.falling = said = false; F.around = near = 0; FOG.glow.value[3] = NONE; for (const f of fires) f?.stop(); fires.fill(null); lids(); },
    update(dt) { if (prog < 1) { prog = Math.min(1, prog + dt / secs); if (prog >= 1) from = to; } F.level = at(); F.falling = prog < 1; lids(); const p = G.player?.actor, o = p?.pos && F.level < NONE ? F.over(p.pos) : -NONE; near = o; F.around += (cl((o + 1.5) / 3) - F.around) * Math.min(1, dt * 1.5); look(); front(dt);
      if (o > 0 && p.alive && G.state === 'play') { if (!said) { said = true; const w = G.arena.words; G.ui?.toast?.(w.above, { icon: w.icon, col: w.col, seconds: 4 }); } } else if (o < -3) said = false; } };
  // Where it is smoke, something burns below it: a few fires on the seats that move down with the line, one looked at in every tenth of a second.
  const fires = Array(FIRES).fill(null), v = new G.THREE.Vector3(); let turn = 0, wait = 0;
  function front(dt) { if ((wait -= dt) > 0) return; wait = .1; const W = G.world, r = W?.start?.room; if (!r || G.arena?.def.pressure.kind !== 'smoke' || !(F.level < TOP) || !G.fx?.fire) return; const i = turn++ % FIRES, f = fires[i], y = F.level - 1.4; if (f && f.at - F.level < 1.2) return; f?.stop(); fires[i] = null; if (y < 2.6) return; /* no seats that low */
    const a = (i + .5 * Math.sin(i * 7.3 + F.level)) / FIRES * 6.2832, c = Math.cos(a) * r.x, s = Math.sin(a) * r.z; for (let k = .98; k > .55; k -= .012) { const h = W.ground(c * k, y, s * k); if (Number.isFinite(h) && h > 2 && h < y + .6 && h > y - 1.2) { const h2 = G.fx.fire(v.set(c * k, h + .1, s * k), 1.6); h2.at = F.level; fires[i] = h2; return; } } }
  // Places picked at random stay under the line that has been called; roads through the cold are only taken when nothing else will do.
  const lids = () => { const N = G.world?.nav; if (!N) return; N.lid = Math.min(F.level, F.next); if (N.lid < Infinity) N.lid = Math.max(.6, N.lid - 1.2); N.cold = F.level; };
  G.events.on('siren', ({ level }) => { if (falls() && Number.isFinite(level)) F.next = Math.min(F.next, level); });
  G.save?.register('frost', { version: 1, save: () => falls() ? { from, to, prog, secs, next: F.next } : undefined, load(d) { ({ from, to, prog, secs } = d); F.next = d.next; F.level = at(); F.falling = prog < 1; lids(); } });
  void near; return F;
}
