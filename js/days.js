// The day and night clock, and every number that differs between a short match and one of several days. Nothing else should hold a match time of its own.
// Ask G.days: long, day, hour, phase, night, left, untilDawn, untilNight, at(day, hour), pick(short, long). Times are seconds of G.match.clock.
export const MIN = 60;
/** One evening: about 40 minutes, one dusk, one storm night. */
export const SHORT = {
  surges: [{ at: 9 * MIN, level: 4 }, { at: 19 * MIN, level: 9 }, { at: 29 * MIN, level: 15 }], warn: 75, rise: 110,
  // How many people should still be alive, by minute. The producers lean on the match when it drifts away from this.
  // The last rise stops half a metre under the lowest canopy bridge; from there the producers do the forcing.
  alive: [[0, 24], [2, 20], [9, 15.5], [19, 10.5], [29, 5.5], [36, 3], [42, 1.4]], creepAt: 32.8 * MIN, creepTo: 16.8, creepFor: 6 * MIN, light: 3.5 * MIN, hardEnd: 42.5 * MIN, flood: 43.6 * MIN, last: 44.2 * MIN, length: 40 * MIN,
};
export const HOUR = 100, DAY = 24 * HOUR, OPEN = 11, MODES = ['short', 'long'], COUNTS = [3, 4, 5]; // a long match: 100 s to the hour, 40 min to the day, doors open at 11
/** The plan of a match that ends at midday on the last of n days. */
export function longPlan(n) {
  const at = (d, h) => ((d - 1) * 24 + h - OPEN) * HOUR, m = (d, h) => at(d, h) / MIN, end = at(n, 13);
  // Many die at the doors, a few every day, and nobody much at night unless somebody goes looking.
  const alive = [[0, 24], [3, 18.5], [m(1, 20), 16.5]]; for (let d = 2; d < n; d++) { const k = (d - 1) / (n - 1); alive.push([m(d, 7), 16.5 - 12.5 * k + 1.9], [m(d, 20), 16.5 - 12.5 * k]); } alive.push([m(n, 7), 3.4], [m(n, 11), 2], [end / MIN, 1.3]);
  const span = end - at(1, 20), rise = f => at(1, 20) + span * f;
  return { surges: [{ at: rise(.32), level: 4 }, { at: rise(.58), level: 9 }, { at: rise(.8), level: 15 }], warn: 150, rise: 240, alive, creepAt: at(n, 7), creepTo: 16.8, creepFor: 9 * MIN, light: 4 * MIN, hardEnd: end, flood: end + 1.1 * MIN, last: end + 1.7 * MIN, length: end };
}
// Where the sky table in look-light.js stands at each hour. Past 1 it goes on from morning to the next midday.
const SKY = [[0, 11], [.2, 13], [.33, 17], [.42, 19], [.5, 20.5], [.58, 22], [.76, 28], [.85, 29.5], [.93, 31], [1, 32], [1.15, 35]];
const line = (v, a, b) => { let i = 1; while (i < SKY.length - 1 && SKY[i][a] < v) i++; const p = SKY[i - 1], q = SKY[i]; return p[b] + (q[b] - p[b]) * Math.max(0, Math.min(1, (v - p[a]) / (q[a] - p[a]))); };
export const phaseOf = h => h < 5 || h >= 20.5 ? 'night' : h < 7.5 ? 'dawn' : h < 17 ? 'day' : 'dusk';

export function create(G) {
  let mode = 'short', count = 1, was = '', plan = { ...SHORT }; const clock = () => Math.max(0, G.match?.clock || 0);
  /** Hours since midnight before the first day. */ const hours = c => mode === 'long' ? OPEN + c / HOUR : line(Math.min(1, c / plan.length), 0, 1);
  const until = h => { const now = hours(clock()), d = ((h - now) % 24 + 24) % 24; return mode === 'long' ? d * HOUR : Math.max(0, (line(h < OPEN ? h + 24 : h, 1, 0) * plan.length) - clock()); };
  const D = { HOUR, DAY, OPEN, always: false,
    get mode() { return mode; }, get long() { return mode === 'long'; }, /** how many days this match lasts */ get count() { return count; }, get plan() { return plan; },
    /** 1 on the first day. It turns at midnight. */ get day() { return 1 + Math.floor(hours(clock()) / 24); }, /** 0 to 24 */ get hour() { return hours(clock()) % 24; },
    /** 'dawn', 'day', 'dusk' or 'night' */ get phase() { return phaseOf(D.hour); }, get night() { return D.phase === 'night'; },
    /** seconds until the last gate opens, whatever happens */ get left() { return Math.max(0, plan.hardEnd - clock()); }, /** 0 at the doors, 1 at the end */ get progress() { return Math.min(1, clock() / plan.hardEnd); },
    /** seconds to the next 20:30 or 05:00; 0 in a short match once it has passed */ get untilNight() { return until(20.5); }, get untilDawn() { return until(5); },
    /** Match clock at an hour of a day, for a long match. */ at: (day, hour = OPEN) => ((day - 1) * 24 + hour - OPEN) * HOUR,
    /** One value for each kind of match. */ pick: (short, long) => mode === 'long' ? long : short,
    /** Place in the sky table, 0 to 1.15. */ sky() { return mode === 'long' ? line(((hours(clock()) - OPEN) % 24 + 24) % 24 + OPEN, 1, 0) : Math.min(1, clock() / plan.length); },
    /** Before G.reset. n is 3, 4 or 5 and only counts for 'long'. */ set(m = 'short', n = 4) { mode = MODES.includes(m) ? m : 'short'; count = mode === 'long' ? Math.max(3, Math.min(5, n | 0 || 4)) : 1; plan = mode === 'long' ? longPlan(count) : { ...SHORT }; return plan; },
    reset() { was = ''; },
    update() { if (G.state !== 'play' || G.match?.locked) return; const p = D.phase; if (p === was) return; const first = !was; was = p; if (first) return; const e = { phase: p, day: D.day, hour: D.hour }; G.events.emit('time', e); if (p === 'night') G.events.emit('nightfall', e); if (p === 'dawn') G.events.emit('dawn', e); } };
  return D;
}
