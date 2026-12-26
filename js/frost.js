// The killing cold of the frozen valley: a line that comes down from the rim. Above it nobody lasts long; below it the air is only winter. In every other arena it stays out of the way.
//   level      height of the line now, Infinity when there is none        next   the height announced for the coming fall, Infinity if none
//   lower(to, seconds) moves it; over(pos) metres above it, 0 or less below; chill(pos) 0..1, what survival-vitals.js feels
import { FOG } from './world-mat.js';
const TOP = 34, NONE = 1e4, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v; // the line starts out of sight above the rim
export function create(G) {
  let from = Infinity, to = Infinity, prog = 1, secs = 1, said = false, near = 0; const cold = () => !!G.arena?.cold;
  const at = () => prog >= 1 ? to : from + (to - from) * prog * prog * (3 - 2 * prog);
  const F = { level: Infinity, next: Infinity, falling: false, /** 0 to 1: how much of it is round the player's head */ around: 0,
    lower(l, s = 60) { if (!cold()) return; from = Number.isFinite(F.level) ? F.level : TOP; to = l; secs = Math.max(.01, s); prog = s <= 0 ? 1 : 0; F.level = at(); F.falling = prog < 1; F.next = Math.min(F.next, l); },
    over: p => p.x > 500 ? -NONE : F.level === Infinity ? -NONE : p.y + 1 - F.level,
    chill(p) { const o = F.over(p); return o <= 0 ? 0 : cl(.3 + o / 9); },
    reset() { from = to = F.level = F.next = Infinity; prog = secs = 1; F.falling = said = false; F.around = near = 0; FOG.glow.value[3] = NONE; lids(); },
    update(dt) { if (prog < 1) { prog = Math.min(1, prog + dt / secs); if (prog >= 1) from = to; } F.level = at(); F.falling = prog < 1; lids(); const p = G.player?.actor, o = p?.pos && F.level < NONE ? F.over(p.pos) : -NONE; near = o; F.around += (cl((o + 1.5) / 3) - F.around) * Math.min(1, dt * 1.5); FOG.glow.value[3] = F.level < NONE ? F.level : NONE;
      if (o > 0 && p.alive && G.state === 'play') { if (!said) { said = true; G.ui?.toast?.('Killing cold. Get lower', { icon: 'cold', col: '#8fc7e8', seconds: 4 }); } } else if (o < -3) said = false; } };
  // Places picked at random stay under the line that has been called; roads through the cold are only taken when nothing else will do.
  const lids = () => { const N = G.world?.nav; if (!N) return; N.lid = Math.min(F.level, F.next); if (N.lid < Infinity) N.lid = Math.max(.6, N.lid - 1.2); N.cold = F.level; };
  G.events.on('siren', ({ level }) => { if (cold() && Number.isFinite(level)) F.next = Math.min(F.next, level); });
  G.save?.register('frost', { version: 1, save: () => cold() ? { from, to, prog, secs, next: F.next } : undefined, load(d) { ({ from, to, prog, secs } = d); F.next = d.next; F.level = at(); F.falling = prog < 1; lids(); } });
  void near; return F;
}
