// The order of the days before the match. match.js hands over once and takes the result back at the board; every part can be skipped.
// Three days: training from the morning, supper on your own floor, the private session on the third afternoon, the scores that evening, the interviews
// the night after. The last morning (P.last) comes right before the doors: one room, one person who knows, one tube.
import { createSupper } from './show-supper.js';
export const DAYS = [['arrival', 42], ['train', 86], ['supper', 0], ['train', 86], ['supper', 0], ['train', 86], ['wait', 30], ['trial', 0], ['after', 4], ['scores', 56], ['wings', 200], ['interview', 0]], LAST = 34;
export function createPre(G, S) {
  let i = -1, t = 0, n = 0, go = null, shut = 0; const P = { DAYS, active: false, get stage() { return go ? 'launch' : i >= 0 ? DAYS[i]?.[0] : null; }, get session() { return n; }, get left() { return Math.max(0, t); }, hurry(s) { t = Math.min(t, s); } }, Z = () => S.scenes, U = S.supper = createSupper(G, S);
  const enter = (state, s) => { if (G.match?.enter) G.match.enter(state, state, s); else G.state = state; };
  /** Returns true if it has taken charge. */
  P.start = () => { if (!G.match?.enter || !G.match?.toBoard) return false; P.active = true; i = -1; n = 0; go = null; S.rooms.build(); S.trial.build(); S.trial.draw(); next(); return true; };
  function next() { if (!P.active) return; if (go) return doors(); Z().clear(); U.end(); i++; const [k, s] = DAYS[i] || []; t = s || 0; if (!k) return done(); G.events.emit('pre', { stage: k, session: n });
    if (k === 'arrival') { enter('practice', s); Z().arrival(); }
    if (k === 'train') { n++; S.rooms.leave(); G.match.put(G.match.home()); enter('practice', s); S.hall.boost = 1; S.hall.begin(n); Z().session(n); G.audio?.play('bell'); } if (k === 'supper') { S.hall.rest(n); S.hall.pause(); G.audio?.play('buzzer'); t = 1e9; enter('practice', 0); U.begin(n, () => { t = 0; }); }
    if (k === 'wait') { S.hall.rest(n); S.hall.end(); S.expected = expected(); enter('practice', s); Z().wait(S.trial.earlier()); }
    if (k === 'trial') { enter('showcase', 0); S.rooms.leave(); G.match.put(S.trial.ENTER); S.hall.trial(); S.trial.begin(() => { t = 0; next(); }); t = 1e9; const a = G.player?.actor; G.ui?.subtitle?.('Loudspeaker', `${a?.short || 'You'}. The time is yours.`, { col: '#a9b3a4', urgent: true }); G.audio?.play('announcer', { gain: .7 }); }
    if (k === 'after') { S.mirror?.prepare(); S.hall.quiet(); G.match.put?.({ pos: S.trial.ENTER.pos, yaw: S.trial.ENTER.yaw }); S.trial.conclude(); S.judged(); }
    if (k === 'scores') { S.trial.end(); S.hall.end(); enter('practice', s); Z().scores(); }
    if (k === 'wings') { enter('practice', s); Z().wings(); }
    if (k === 'interview') { enter('showcase', 0); t = 1e9; Z().interview(() => next()); } }
  const expected = () => { const a = G.player?.actor, L = G.match?.actors || []; return 1 + L.filter(x => x !== a && S.odds(x) < S.odds(a)).length; };
  function done() { P.active = false; i = -1; Z().clear(); S.rooms.leave(); G.events.emit('pre', { stage: 'done', session: n }); G.match.toBoard(); }
  /** The last morning, under the arena. match.js calls this when the board is over; f opens the doors. Returns false if there is nothing to show. */
  P.last = f => { if (P.active || !G.match?.enter || !n) return false; P.active = true; go = f; t = LAST; G.events.emit('pre', { stage: 'launch', session: n }); enter('showcase', LAST); Z().launch(); return true; };
  function doors() { const f = go; go = null; P.active = false; n = 0; Z().clear(); S.rooms.leave(); G.events.emit('pre', { stage: 'doors', session: 0 }); f?.(); }
  /** Leave the current part. Skipping the trial imagines an ordinary turn; walking out of it is something else. */
  P.skip = () => { if (!P.active) return; const k = P.stage; if (k === 'launch') return doors(); if (k === 'trial') { S.trial.skip(); return; } if (k === 'interview') { Z().closeInterview(); next(); return; } if (S.talk.on) S.talk.close(); t = 0; };
  P.update = dt => { if (!P.active) return; const k = P.stage; t -= dt; if (k === 'train') Z().training(dt, t); if (k === 'scores') Z().scoresStep(dt); if (k === 'wings') Z().wingsStep(dt, t); if (k === 'launch') Z().launchStep(dt, t); if (k === 'supper') U.update(dt); if (k === 'launch' && t <= 0 && t > -8 && G.uniform?.ready === false) return; /* the clothes for out there are still being fetched */ if (t <= 0 && !((S.talk.on || S.mentor?.busy && k !== 'launch') && t > -45 && k !== 'train') && k !== 'trial' && k !== 'interview') { /* the eyes close before the next place */ if (!shut) { shut = .34; G.player?.view?.close?.(); } else if ((shut -= dt) <= 0) { shut = 0; next(); } } else shut = 0; };
  P.reset = () => { U.end(); P.active = false; go = null; i = -1; t = 0; n = 0; }; return P;
}
