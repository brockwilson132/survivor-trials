// The order of the days before the match. match.js hands over once and takes the result back at the board; every part can be skipped.
// About ten minutes at an ordinary pace, and as short as you like: training, supper on your own floor, training again, the private session, the scores, the
// interviews. show-guide.js says what each part is for and holds the two ways out of it: P.skip() leaves this part, P.arena() goes straight to the doors. The last morning (P.last) comes right before the doors: one room, one person who knows, one tube.
import { createSupper } from './show-supper.js';
import { createGuide } from './show-guide.js';
export const DAYS = [['arrival', 26], ['train', 80], ['supper', 0], ['train', 80], ['wait', 16], ['trial', 0], ['after', 2], ['scores', 30], ['wings', 72], ['interview', 0]], LAST = 26;
/** About how long the parts without a clock of their own take, for telling somebody how far off the doors are. */
export const ABOUT = { supper: 75, trial: 60, interview: 100 };
export function createPre(G, S) {
  let i = -1, t = 0, n = 0, go = null, shut = 0, since = 0; const P = { DAYS, active: false, get stage() { return go ? 'launch' : i >= 0 ? DAYS[i]?.[0] : null; }, get session() { return n; }, get left() { return Math.max(0, t); }, hurry(s) { t = Math.min(t, s); },
    /** Which part this is, of how many, and about how many seconds until the doors. */ get at() { const N = DAYS.filter(d => d[0] !== 'after').length + 1, long = d => ABOUT[d[0]] || d[1]; return go ? { n: N, of: N, doors: P.left } : { n: DAYS.slice(0, i + 1).filter(d => d[0] !== 'after').length, of: N, doors: (t > 1e8 ? Math.max(10, long(DAYS[i]) - since) : P.left) + DAYS.slice(i + 1).reduce((s, d) => s + long(d), 0) + LAST }; } }, Z = () => S.scenes, U = S.supper = createSupper(G, S), Gd = S.guide = createGuide(G, S);
  const enter = (state, s) => { if (G.match?.enter) G.match.enter(state, state, s); else G.state = state; };
  /** Returns true if it has taken charge. */
  P.start = () => { if (!G.match?.enter || !G.match?.toBoard) return false; P.active = true; i = -1; n = 0; go = null; S.rooms.build(); S.trial.build(); S.trial.draw(); next(); return true; };
  function next() { if (!P.active) return; if (go) return doors(); Z().clear(); U.end(); i++; const [k, s] = DAYS[i] || []; t = s || 0; since = 0; if (!k) return done(); G.events.emit('pre', { stage: k, session: n });
    if (k === 'arrival') { enter('practice', s); Z().arrival(); }
    if (k === 'train') { n++; S.rooms.leave(); G.match.put(G.match.home()); enter('practice', s); S.hall.boost = 1; S.hall.begin(n); Z().session(n); G.audio?.play('bell'); } if (k === 'supper') { S.hall.rest(n); S.hall.pause(); G.audio?.play('buzzer'); t = 1e9; enter('practice', 0); U.begin(n, () => { t = 0; }); }
    if (k === 'wait') { S.hall.rest(n); S.hall.end(); S.expected = expected(); enter('practice', s); Z().wait(S.trial.earlier()); }
    if (k === 'trial') { enter('showcase', 0); S.rooms.leave(); G.match.put(S.trial.ENTER); S.hall.trial(); S.trial.begin(() => { t = 0; next(); }); t = 1e9; const a = G.player?.actor; G.ui?.subtitle?.('Loudspeaker', `${a?.short || 'You'}. The time is yours.`, { col: '#a9b3a4', urgent: true }); G.audio?.play('announcer', { gain: .7 }); }
    if (k === 'after') { S.mirror?.prepare(); S.hall.quiet(); G.match.put?.({ pos: S.trial.ENTER.pos, yaw: S.trial.ENTER.yaw }); S.trial.conclude(); S.judged(); }
    if (k === 'scores') { S.trial.end(); S.hall.end(); enter('practice', s); Z().scores(); }
    if (k === 'wings') { enter('practice', s); Z().wings(); }
    if (k === 'interview') { enter('showcase', 0); t = 1e9; Z().interview(() => next()); } }
  const expected = () => { const a = G.player?.actor, L = G.match?.actors || []; return 1 + L.filter(x => x !== a && S.odds(x) < S.odds(a)).length; };
  function done() { if (!G.build?.log.length) G.build?.quick(); else G.match.remember?.({ drill: S.hall.learn.drill }); P.active = false; i = -1; Z().clear(); S.rooms.leave(); G.events.emit('pre', { stage: 'done', session: n }); G.match.toBoard(); }
  /** The last morning, under the arena. match.js calls this when the board is over; f opens the doors. Returns false if there is nothing to show. */
  P.last = f => { if (P.active || !G.match?.enter || !n) return false; P.active = true; go = f; t = LAST; since = 0; G.events.emit('pre', { stage: 'launch', session: n }); enter('showcase', LAST); Z().launch(); return true; };
  function doors() { const f = go; go = null; P.active = false; n = 0; Z().clear(); S.rooms.leave(); G.events.emit('pre', { stage: 'doors', session: 0 }); f?.(); }
  /** Leave the current part. Skipping the trial imagines an ordinary turn; walking out of it is something else. */
  P.skip = () => { if (!P.active) return; const k = P.stage; if (k === 'launch') return doors(); if (k === 'trial') { S.trial.skip(); return; } if (k === 'interview') { Z().closeInterview(); next(); return; } if (S.talk.on) S.talk.close(); t = -99; /* whoever is still talking is left talking */ };
  /** Straight to the doors from anywhere. What you had not done yet is filled in the way a quick start does it. */
  P.arena = () => { if (!P.active) return; const k = P.stage; if (k === 'launch') return doors(); if (S.talk.on) S.talk.close(); if (k === 'interview') Z().closeInterview(); if (k === 'train') S.hall.rest(n); if (!S.judgedOnce) { S.trial.end(); S.trial.draw(); S.trial.quick(); S.judged(); } S.mirror?.end?.(); S.mirror?.undress?.(); U.end(); S.hall.end(); n = 0; done(); };
  P.update = dt => { Gd.update(dt); if (!P.active) return; const k = P.stage; t -= dt; since += dt; if (k === 'train') Z().training(dt, t); if (k === 'scores') Z().scoresStep(dt); if (k === 'wings') Z().wingsStep(dt, t); if (k === 'launch') Z().launchStep(dt, t); if (k === 'supper') U.update(dt); if (k === 'launch' && t <= 0 && t > -8 && G.uniform?.ready === false) return; /* the clothes for out there are still being fetched */ if (t <= 0 && !((S.talk.on || S.mentor?.busy && k !== 'launch') && t > -20 && k !== 'train') && k !== 'trial' && k !== 'interview') { /* the eyes close before the next place */ if (!shut) { shut = .34; G.player?.view?.close?.(); } else if ((shut -= dt) <= 0) { shut = 0; next(); } } else shut = 0; };
  P.reset = () => { Gd.reset(); U.end(); P.active = false; go = null; i = -1; t = 0; n = 0; }; return P;
}
