// Before the arena, a small board low on your left: what this part is, what to do now, why it matters, how long is left, and the two ways on.
// "Next" leaves the part you are in. "To the arena" goes straight to the doors, and asks once whether you mean it. N on a keyboard is Next.
import * as THREE from 'three';
import { C, Panel, text, box, mmss, FONT, NARROW } from './ui-draw.js';
/** name, what to do, why it matters. Kept to what somebody can read in a glance. */
export const PARTS = {
  arrival: ['Arrival', 'Say something. The whole room is listening.', 'People you win over now start out trusting you.'],
  train: ['Training', 'Pick a station and use your hands.', 'Fill a bar and you get better. There is no time for all six.'],
  supper: ['Supper', 'Talk to them. Somebody here has no food.', 'Who you feed and what you promise is remembered in there.'],
  wait: ['The door', 'Watch who comes out, and how.', 'You are next. Think of something to show the judges.'],
  trial: ['Private session', 'Show the judges something, then walk out.', 'Your score sets your odds. A top score earns supplies.'],
  after: ['Private session', 'They are talking about you.', ''],
  scores: ['The scores', 'Watch the screen. Yours comes last.', 'A high score brings sponsors, and people who want you gone.'],
  wings: ['Backstage', 'Choose what to wear for the interview.', 'Win the crowd on stage, and help comes sooner in there.'],
  interview: ['The interview', 'Answer the host out loud.', 'If the crowd likes you, help costs less and comes sooner.'],
  launch: ['The tube', 'Step into the tube.', 'The board on your left is what you bring.'],
};
const W = .5, H = .27, SIDE = .8, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
export function createGuide(G, S) {
  const eye = new THREE.Vector3(), f = new THREE.Vector3(), at = new THREE.Vector3(), panel = new Panel(G, W, H, 1000, draw, { mips: true, depth: false, order: 38 });
  let yaw = 0, stage = null, shown = -1, age = 0, sure = 0, moving = false, key = false; const A = { panel, PARTS };
  const left = () => S.pre.stage === 'trial' ? S.trial.LIMIT - S.trial.time : S.pre.left;
  function button(c, p, id, x, y, w, h, label, fn, on) { box(c, x, y, w, h, 20, on ? C.amber : C.raise); text(c, label, x + w / 2, y + h / 2 + 3, 46, on ? C.ink : C.bone, 'center', 800, FONT, w - 30); p.region(id, x, y, w, h, fn); }
  /** On the stage what to do changes from moment to moment. */
  const does = () => stage === 'interview' && S.scenes?.live?.now || PARTS[stage]?.[1] || ''; let said = '';
  function draw(c, w, h, p) {
    const o = PARTS[stage]; if (!o) return; const n = S.pre.at, s = left(); box(c, 0, 0, w, h, 34, C.ink + 'f0', C.line, 5);
    text(c, o[0], 36, 56, 54, C.amber, 'left', 800, FONT, 470); text(c, `${n.n} of ${n.of}`, w - 210, 58, 36, C.dim, 'right', 700); text(c, s < 1e6 ? mmss(s) : 'No rush', w - 36, 56, s < 1e6 ? 70 : 40, s < 11 ? C.blood : C.bone, 'right', 800, NARROW);
    text(c, does(), 36, 142, 44, C.bone, 'left', 700, FONT, w - 72); if (o[2]) text(c, o[2], 36, 206, 36, C.dim, 'left', 600, FONT, w - 72);
    const y = 270, bh = 122; if (stage !== 'launch') button(c, p, 'guide-next', 30, y, 440, bh, 'Next', A.next, true); button(c, p, 'guide-arena', stage === 'launch' ? 30 : 486, y, stage === 'launch' ? w - 60 : 484, bh, sure > 0 ? 'Yes, go now' : 'To the arena', A.arena, sure > 0 || stage === 'launch');
    text(c, stage === 'launch' ? 'The doors are next' : `Doors in about ${Math.max(1, Math.round(n.doors / 60))} min`, 36, 446, 36, C.dim, 'left', 600); text(c, G.input.xr ? 'Point and pull the trigger' : 'N: next', w - 36, 446, 36, C.dim, 'right', 600);
    c.fillStyle = C.raise; c.fillRect(36, 490, w - 72, 8); c.fillStyle = C.amber; c.fillRect(36, 490, (w - 72) * (n.n - 1) / (n.of - 1), 8);
  }
  /** Leaves this part. A trigger still held from the last one does nothing. */
  A.next = () => { if (age > .7 && S.pre.active) S.pre.skip(); };
  A.arena = () => { if (age < .7 || !S.pre.active) return; if (sure > 0 || stage === 'launch') { sure = 0; S.pre.arena(); } else { sure = 4; panel.redraw(); } };
  A.reset = () => { stage = null; sure = 0; panel.show(false); };
  A.update = dt => {
    const now = S.pre.active ? S.pre.stage : null, on = !!now && !G.paused && !G.ui?.menu?.open; const down = !!G.input.keys?.has?.('KeyN'); if (down && !key && on) A.next(); key = down;
    if (!on || S.pre.stage !== now) { panel.show(false); if (!now) stage = null; return; }
    age += dt; G.camera.getWorldPosition(eye); G.camera.getWorldDirection(f); const y = Math.atan2(-f.x, -f.z); if (now !== stage) { stage = now; age = 0; sure = 0; shown = -1; yaw = y; }
    if (!panel.mesh.visible) { yaw = y; panel.show().redraw(); }
    if (sure > 0 && (sure -= dt) <= 0) panel.redraw(); const s = Math.ceil(Math.min(left(), 1e6)); const d0 = does(); if (s !== shown || d0 !== said) { shown = s; said = d0; panel.redraw(); }
    // It stays put while you glance at it or work, and comes along once you have really turned.
    const d = wrapA(y - yaw); if (Math.abs(d) > 1.15) moving = true; if (moving) { yaw += d * Math.min(1, dt * 4); if (Math.abs(d) < .08) moving = false; }
    const a = yaw + SIDE; at.set(eye.x - Math.sin(a) * .85, eye.y - .5, eye.z - Math.cos(a) * .85); if (at.distanceToSquared(panel.mesh.position) > 4) panel.mesh.position.copy(at); else panel.mesh.position.lerp(at, Math.min(1, dt * 6)); panel.mesh.lookAt(eye); panel.update();
  };
  return A;
}
