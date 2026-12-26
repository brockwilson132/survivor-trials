// Hands, buttons and sticks. Same shape in the headset and on a desktop.
// Hand frame everywhere (WebXR grip): origin in the palm, -z out of the thumb side of the fist (along a held blade), -y out of the knuckles.
import * as THREE from 'three';
const mk = side => ({ side, tracked: false, obj: new THREE.Object3D(), aim: new THREE.Object3D(), pos: new THREE.Vector3(), quat: new THREE.Quaternion(), vel: new THREE.Vector3(), angVel: new THREE.Vector3(), trigger: 0, squeeze: 0, stick: { x: 0, y: 0 }, down: {}, pressed: {}, released: {}, gp: null, buzz: 0, _p: new THREE.Vector3(), _q: new THREE.Quaternion(), _new: true, _o: null,
  pulse(a = .5, ms = 40) { this.buzz = Math.max(this.buzz, a); const h = this.gp?.hapticActuators?.[0]; if (h?.pulse) h.pulse(Math.min(1, a), ms); else this.gp?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, a), weakMagnitude: Math.min(1, a) }); } });
const POSE = 1.12, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
// desktop cut, right shoulder down to left hip: x, y, z, pitch, yaw, roll at rest, wound up, through, end
const CUT = [[0, .24, -.24, -.42, POSE, 0, 0], [.34, .34, .06, -.26, 2.1, -.5, -.5], [.6, .1, -.2, -.6, .28, .0, -.7], [.78, -.2, -.42, -.48, -.35, .85, -.95], [1, .24, -.24, -.42, POSE, 0, 0]];
const STAB = [[0, .24, -.24, -.42, POSE, 0, 0], [.35, .22, -.2, -.2, .1, 0, 0], [.6, .1, -.12, -.74, .04, .1, 0], [1, .24, -.24, -.42, POSE, 0, 0]];
export function create(G) {
  const { renderer, rig, camera } = G, left = mk('left'), right = mk('right'), hands = { left, right }, both = [left, right], keys = new Set(), mouse = { l: 0, r: 0 }, dq = new THREE.Quaternion(), inv = new THREE.Matrix4(), rq = new THREE.Quaternion(), lp = new THREE.Vector3(), lq = new THREE.Quaternion(), m = new THREE.Matrix4();
  let yaw = 0, pitch = 0, swing = 1, kind = CUT, climbT = 0;
  // desk.mode is set by the player system so the mouse does the sensible thing: 'melee' | 'bow' (desk.hold holds it, desk.draw 0..1) | 'climb'
  const I = { hands, keys, desk: { mode: 'melee', hold: 'left', draw: 0 }, get xr() { return renderer.xr.isPresenting; }, script: null };
  for (const h of both) { h.own = new THREE.Object3D(); rig.add(h.own); }
  for (const i of [0, 1]) { const grip = renderer.xr.getControllerGrip(i), aim = renderer.xr.getController(i); rig.add(grip, aim);
    aim.addEventListener('connected', e => { const h = hands[e.data.handedness]; if (!h) return; h.obj = e.data.hand ? h.own : grip; h.aim = aim; h.gp = e.data.gamepad; h.bare = e.data.hand ? renderer.xr.getHand(i) : null; h.anchor = null; h.tracked = true; h._new = true; });
    aim.addEventListener('disconnected', () => { for (const h of both) if (h.aim === aim) { h.tracked = false; h.gp = h.bare = null; } }); }
  const dl = new THREE.Object3D(), dr = new THREE.Object3D(), al = new THREE.Object3D(), ar = new THREE.Object3D(); camera.add(dl, dr, al, ar); al.position.set(-.05, -.05, 0); ar.position.set(.05, -.05, 0);
  addEventListener('keydown', e => { if (e.code === 'Tab') e.preventDefault(); keys.add(e.code); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  G.canvas.addEventListener('mousedown', e => { if (document.pointerLockElement !== G.canvas) G.canvas.requestPointerLock?.()?.catch?.(() => {}); if (e.button === 0) mouse.l = 1; if (e.button === 2) mouse.r = 1; });
  addEventListener('mouseup', e => { if (e.button === 0) mouse.l = 0; if (e.button === 2) mouse.r = 0; }); addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => { if (document.pointerLockElement === G.canvas) { yaw -= e.movementX * .0024; pitch = clamp(pitch - e.movementY * .0024, -1.5, 1.5); } });
  const k = c => keys.has(c) ? 1 : 0;
  const play = (T, t, o) => { let i = 1; while (i < T.length - 1 && t > T[i][0]) i++; const a = T[i - 1], b = T[i], f = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), s = f * f * (3 - 2 * f); o.position.set(mix(a[1], b[1], s), mix(a[2], b[2], s), mix(a[3], b[3], s)); o.rotation.set(mix(a[4], b[4], s), mix(a[5], b[5], s), mix(a[6], b[6], s), 'YXZ'); };
  const desktop = (dt, raw) => {
    const D = I.desk, clk = mouse.l && !right.down.trigger;
    camera.position.set(0, 1.65 - k('KeyC') * .7, 0); camera.rotation.set(pitch, yaw, 0, 'YXZ'); left.obj = dl; right.obj = dr; left.aim = al; right.aim = ar; left.tracked = right.tracked = true;
    swing = Math.min(1, swing + dt * 2.2); if (clk && D.mode === 'melee' && swing > .8) { swing = 0; kind = k('AltLeft') || k('KeyV') ? STAB : CUT; }
    play(kind, swing, dr); dl.position.set(-.24, -.26 + k('KeyQ') * .1, -.42 - k('KeyQ') * .14); dl.rotation.set(POSE, 0, 0);
    raw.left = { trigger: !!mouse.r, squeeze: !!k('KeyQ'), stick: !!k('ShiftLeft'), a: !!k('Tab'), b: !!k('Escape') }; raw.right = { trigger: !!mouse.l, squeeze: !!k('KeyE'), stick: false, a: !!k('Space'), b: !!k('KeyF') };
    if (D.mode === 'melee' && mouse.r) { dr.position.set(.1, -.08, -.5); dr.rotation.set(POSE + .1, 0, 1.15); } // guard: blade across the body
    if (D.mode === 'bow') { if (mouse.l) { D.draw = Math.min(1, D.draw + dt * 1.3); D.out = false; } else if (D.out) D.draw = 0; else D.out = true; const h = D.hold === 'left' ? dl : dr, s = D.hold === 'left' ? dr : dl; h.position.set(.03, -.1, -.64); h.rotation.set(Math.PI / 2, 0, 0); s.position.set(.03, -.1, -.64 + .2 + D.draw * .52); s.rotation.set(Math.PI / 2, 0, 0); }
    if (D.mode === 'climb') { if (k('KeyW') || k('KeyS')) climbT += dt * .9 * (k('KeyW') || -1); const go = k('KeyW') || k('KeyS'); for (const [o, r, ph] of [[dl, raw.left, 0], [dr, raw.right, .5]]) { const c = ((climbT + ph) % 1 + 1) % 1, hold = c < .56, y = hold ? .28 - c / .56 * .6 : -.32 + (c - .56) / .44 * .6; if (go) o.position.set(o === dl ? -.14 : .14, y, -.4 + (hold ? 0 : .02)); else o.position.y = y; r.squeeze = !k('Space') && (hold || !go && r.squeeze); } }
    left.stick.x = k('KeyD') - k('KeyA'); left.stick.y = k('KeyS') - k('KeyW'); if (D.mode === 'climb') left.stick.x = left.stick.y = 0; right.stick.x = right.stick.y = 0;
    right.trigger = mouse.l; left.trigger = mouse.r; right.squeeze = +raw.right.squeeze; left.squeeze = +raw.left.squeeze;
  };
  // Bare hands: a closed fist is the grip, thumb to forefinger is the trigger. Pinch with the left hand on nothing and pull it any way to walk that way.
  const jp = (h, n) => h.bare.joints?.[n]?.position, WR = 'wrist', FIST = ['middle-finger', 'ring-finger', 'pinky-finger'], cy = new THREE.Euler();
  // three.js does not move the grip of a bare hand, so it is worked out here: y from the knuckles to the wrist, -z out of the thumb side
  const by = new THREE.Vector3(), bz = new THREE.Vector3(), bx = new THREE.Vector3(), bm = new THREE.Matrix4(); function palm(h, w, k) { const i = jp(h, 'index-finger-phalanx-proximal'), l = jp(h, 'pinky-finger-phalanx-proximal'); if (!i || !l) return; by.copy(w).sub(k).normalize(); bz.copy(l).sub(i); bz.addScaledVector(by, -bz.dot(by)).normalize(); bx.crossVectors(by, bz); h.own.quaternion.setFromRotationMatrix(bm.makeBasis(bx, by, bz)); h.own.position.copy(w).lerp(k, .75).addScaledVector(bx, h.side === 'right' ? -.03 : .03); }
  function fingers(h) { const o = h.down, w = jp(h, WR), k = jp(h, 'middle-finger-phalanx-proximal'), th = jp(h, 'thumb-tip'), ix = jp(h, 'index-finger-tip'); if (!w || !k || !th || !ix || h.bare.visible === false) return { trigger: !!o.trigger, squeeze: !!o.squeeze }; palm(h, w, k); let c = 0; for (const f of FIST) c += jp(h, f + '-tip').distanceTo(w); c /= 3 * Math.max(.05, w.distanceTo(k)); const squeeze = c < (o.squeeze ? 1.5 : 1.28), pd = th.distanceTo(ix), trigger = !squeeze && pd < (o.trigger ? .034 : .018); h.squeeze = squeeze ? 1 : 0; h.trigger = clamp(1 - (pd - .012) / .05, 0, 1); h.stick.x = h.stick.y = 0;
    if (h.side === 'left') { const busy = G.player?.actor?.held?.left || G.ui?.pointing || G.show?.talk?.on; if (!trigger || busy) h.anchor = null; else if (!h.anchor) h.anchor = w.clone(); else { cy.setFromQuaternion(camera.quaternion, 'YXZ'); const dx = w.x - h.anchor.x, dz = w.z - h.anchor.z, c0 = Math.cos(cy.y), s0 = Math.sin(cy.y), x = dx * c0 - dz * s0, z = dx * s0 + dz * c0; if (Math.hypot(x, z) > .025) { h.stick.x = clamp(x / .11, -1, 1); h.stick.y = clamp(z / .11, -1, 1); } } } return { trigger, squeeze, stick: h.side === 'left' && h.stick.y < -.98 }; }
  // pos and quat again after the player system has moved the rig; velocities are left alone
  I.sync = () => { rig.updateMatrixWorld(true); for (const h of both) h.obj.matrixWorld.decompose(h.pos, h.quat, G.tmp.s); };
  I.look = (y, p) => { yaw = y; pitch = p; };
  I.update = dt => {
    const xr = I.xr, raw = { left: {}, right: {} };
    if (xr) for (const h of both) { if (h.bare) { raw[h.side] = fingers(h); continue; } if (!h.gp) { h.stick.x = h.stick.y = 0; raw[h.side] = { trigger: !!h.down.trigger, squeeze: !!h.down.squeeze }; continue; } /* controller asleep or out of range: keep hold of whatever it had */ const b = h.gp?.buttons || [], a = h.gp?.axes || []; h.trigger = b[0]?.value || 0; h.squeeze = b[1]?.value || 0; h.stick.x = Math.abs(a[2] || 0) > .12 ? a[2] : 0; h.stick.y = Math.abs(a[3] || 0) > .12 ? a[3] : 0;
      const o = h.down; raw[h.side] = { trigger: h.trigger > (o.trigger ? .4 : .6), squeeze: h.squeeze > (o.squeeze ? .35 : .55), stick: !!b[3]?.pressed, a: !!b[4]?.pressed, b: !!b[5]?.pressed }; }
    else desktop(dt, raw);
    if (I.script) I.script(I, raw, dt); // tests drive the game here
    rig.updateMatrixWorld(true); inv.copy(rig.matrixWorld).invert(); rig.getWorldQuaternion(rq);
    for (const h of both) { for (const n in raw[h.side]) { const v = !!raw[h.side][n], o = !!h.down[n]; h.pressed[n] = v && !o; h.released[n] = !v && o; h.down[n] = v; } h.buzz *= .8;
      // velocity is measured inside the play space, so turning, climbing and being carried never look like a swing
      m.multiplyMatrices(inv, h.obj.matrixWorld).decompose(lp, lq, G.tmp.s); h.obj.matrixWorld.decompose(h.pos, h.quat, G.tmp.s);
      if (h._new || h._o !== h.obj) { h._p.copy(lp); h._q.copy(lq); h._new = false; h._o = h.obj; h.vel.set(0, 0, 0); h.angVel.set(0, 0, 0); }
      if (dt > 0) { h.vel.lerp(G.tmp.v.copy(lp).sub(h._p).divideScalar(dt).applyQuaternion(rq), .6); dq.copy(lq).multiply(h._q.invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); h.angVel.lerp(G.tmp.v.set(dq.x, dq.y, dq.z).multiplyScalar(2 / dt).applyQuaternion(rq), .6); }
      h._p.copy(lp); h._q.copy(lq); }
  };
  return I;
}
