// Everything written on the world: pointing, subtitles, short notices, bargains, the wrist and the menus.
// Nothing is pinned to the edge of the view. Text hangs in space and follows slowly.
import * as THREE from 'three';
import { C, Panel, panels, icon, text, box, pumpPortrait, wrap, FONT } from './ui-draw.js';
import { createWrist } from './ui-wrist.js';
import { createMenu } from './ui-menu.js';
import { ROSTER } from './rivals-roster.js';
export function create(G) {
  const eye = new THREE.Vector3(), q = new THREE.Quaternion(), f = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3(), im = new THREE.Matrix4(), hitP = new THREE.Vector3(), want = new THREE.Vector3(), t1 = new THREE.Vector3();
  const wrist = createWrist(G), menu = createMenu(G); let pump = .5, yaw = 0, hand = 'right', pausedKey = false;
  // One strip carries both what someone says and short notices.
  const strip = new Panel(G, 1.24, .3, 1024, drawStrip, { interactive: false, depth: false, order: 40 }), queue = []; let line = null, note = null;
  function drawStrip(c, w, h) {
    if (note) { c.font = `700 40px ${FONT}`; const tw = Math.min(w - 40, c.measureText(note.text).width + (note.icon ? 118 : 64)), x = (w - tw) / 2; box(c, x, 4, tw, 74, 37, C.ink + 'e6', note.col || C.amber, 4); if (note.icon) icon(c, note.icon, x + 46, 41, 42, note.col || C.amber); text(c, note.text, x + (note.icon ? 80 : 32), 43, 40, C.bone, 'left', 700, FONT, tw - (note.icon ? 108 : 60)); }
    if (line) { c.font = `600 44px ${FONT}`; const words = line.text, one = c.measureText(words).width < w - 90, bh = one ? 118 : 160, y = 86; box(c, 8, y, w - 16, bh, 22, C.ink + 'dd'); text(c, line.name || '', w / 2, y + 27, 30, line.col, 'center', 800); if (line.side) icon(c, 'back', line.side < 0 ? 52 : w - 52, y + bh / 2 + 10, 44, line.col); c.font = `600 ${one ? 44 : 39}px ${FONT}`; c.fillStyle = C.bone; c.textAlign = 'center'; wrap(c, words, w / 2, y + (one ? 76 : 70), w - 150, 46, 2); }
  }
  // A bargain card hangs beside whoever is offering.
  const deal = new Panel(G, .78, .5, 936, drawDeal, { order: 30, depth: false }); let D = null;
  function drawDeal(c, w, h, p) { if (!D) return; box(c, 0, 0, w, h, 28, C.ink + 'f0', D.col || C.amber, 5); text(c, D.who || '', 36, 50, 40, D.col || C.amber, 'left', 800, FONT, w - 200); if (D.icon) icon(c, D.icon, w - 60, 52, 52, D.col || C.amber); c.font = `600 44px ${FONT}`; c.fillStyle = C.bone; c.textAlign = 'left'; wrap(c, D.title, 36, 116, w - 72, 54, 3); const n = D.options.length, cols = n > 2 ? 2 : n, rows = Math.ceil(n / cols), bw = (w - 48) / cols, y0 = h - rows * 136 - 26; D.options.forEach((op, i) => { const x = 24 + i % cols * bw, y = y0 + (i / cols | 0) * 136; box(c, x + 6, y + 6, bw - 12, 124, 18, i ? C.raise : C.amber); if (op.icon) icon(c, op.icon, x + 62, y + 68, 60, i ? C.bone : C.ink); text(c, op.label, x + (op.icon ? 106 : 34), y + 70, 40, i ? C.bone : C.ink, 'left', 700, FONT, bw - (op.icon ? 130 : 60)); p.region(op.id, x + 6, y + 6, bw - 12, 124, () => U.answer(op.id)); }); box(c, 24, h - 18, (w - 48) * Math.max(0, D.left / D.seconds), 8, 4, C.amber); }

  // Pointer
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, 1, 5).rotateX(Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: 0xf0a636, transparent: true, opacity: .55, toneMapped: false, fog: false, depthTest: false })), dot = new THREE.Mesh(new THREE.CircleGeometry(.011, 16), new THREE.MeshBasicMaterial({ color: 0xf2ead8, toneMapped: false, fog: false, depthTest: false, transparent: true })), glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xf0c27a, transparent: true, opacity: .2, toneMapped: false, fog: false, depthTest: false, depthWrite: false })); for (const m of [beam, dot, glow]) { m.renderOrder = 10002; m.visible = false; m.frustumCulled = false; G.scene.add(m); }
  function ray(h) { if (G.input.xr) { o.setFromMatrixPosition(h.aim.matrixWorld); d.set(0, 0, -1).transformDirection(h.aim.matrixWorld); } else { G.camera.getWorldPosition(o); d.set(0, 0, -1).transformDirection(G.camera.matrixWorld); } }
  function cast() { let best = null, bt = 9; for (const p of panels) { if (!p.mesh.visible) continue; p.mesh.updateWorldMatrix(true, false); im.copy(p.mesh.matrixWorld).invert(); const a = t1.copy(o).applyMatrix4(im), z = a.z, ax = a.x, ay = a.y, dd = want.copy(d).transformDirection(im); if (z <= 0 || dd.z >= -.05) continue; const t = -z / dd.z, x = ax + dd.x * t, y = ay + dd.y * t; if (t > bt || Math.abs(x) > p.w / 2 || Math.abs(y) > p.h / 2) continue; bt = t; const px = (x / p.w + .5) * p.cv.width, py = (.5 - y / p.h) * p.cv.height; best = { p, t, r: p.regions.find(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) || null }; } return best; }
  let hot = null, any = false;
  function point() {
    any = false; for (const p of panels) if (p.mesh.visible) { any = true; break; } if (!any) { beam.visible = dot.visible = glow.visible = false; hot = null; U.pointing = false; return; }
    if (G.input.hands.left.pressed.trigger) hand = 'left'; if (G.input.hands.right.pressed.trigger) hand = 'right'; const h = G.input.hands[hand]; ray(h); const b = cast(); U.pointing = !!b; beam.visible = !!b && G.input.xr; dot.visible = !!b; if (!b) { glow.visible = false; hot = null; return; }
    hitP.copy(o).addScaledVector(d, b.t); dot.position.copy(hitP).addScaledVector(d, -.004); dot.quaternion.copy(b.p.mesh.getWorldQuaternion(q)); if (beam.visible) { beam.position.copy(o); beam.quaternion.setFromUnitVectors(want.set(0, 0, -1), d); beam.scale.z = b.t; }
    const r = b.r; glow.visible = !!r; if (r) { glow.quaternion.copy(dot.quaternion); glow.scale.set(r.w / b.p.cv.width * b.p.w, r.h / b.p.cv.height * b.p.h, 1); glow.position.set(((r.x + r.w / 2) / b.p.cv.width - .5) * b.p.w, (.5 - (r.y + r.h / 2) / b.p.cv.height) * b.p.h, .003).applyMatrix4(b.p.mesh.matrixWorld); if (hot !== r.id) { h.pulse(.12, 12); G.audio?.play('tick', { gain: .5 }); } hot = r.id; if (h.pressed.trigger) { h.pulse(.6, 40); G.audio?.play(r.id === 'back' ? 'back' : 'select'); r.fn(); hot = null; } } else hot = null;
  }
  const U = { always: true, wrist, menu, strip, deal, pointing: false,
    /** Short notice. toast('text') or toast('text', {icon, col}). */
    toast(s, op = {}) { if (!s) return; if (note?.text === s) { note.t = op.seconds || 3; return; } note = { text: String(s), t: op.seconds || 3, icon: op.icon, col: op.col }; strip.redraw(); },
    /** Someone speaks. pos lets the strip show which side they are on when they are out of view. */
    subtitle(name, s, op = {}) { if (!s) return; const l = { name, text: String(s), pos: op.pos, col: op.col || C.amber, t: op.seconds || Math.max(2.2, String(s).length * .062), side: 0 }; if (line && line.t > .6 && op.urgent !== true) { if (queue.length < 3) queue.push(l); return; } line = l; strip.redraw(); },
    /** Offer a choice: {who, title, options:[{id,label,icon}], seconds, pos, onPick}. onPick(null) if it runs out. */
    choose(op) { if (D) U.answer(null); D = { seconds: 14, ...op, left: op.seconds || 14 }; deal.show().redraw(); hang(1); return { cancel: () => D && U.answer(null) }; },
    answer(id) { if (!D) return; const x = D; D = null; deal.show(false); x.onPick?.(id); }, get choosing() { return D; }, get line() { return line; }, get note() { return note; },
    ptr: { get hot() { return hot; }, press: id => { for (const p of panels) if (p.mesh.visible) { p.update(); const r = p.regions.find(x => x.id === id); if (r) { r.fn(); return true; } } return false; } } };
  function hang(k) { if (!D) return; G.camera.getWorldPosition(eye); const p = D.pos?.isVector3 ? D.pos : D.pos?.pos; if (p) { t1.set(p.x - eye.x, 0, p.z - eye.z); const L = Math.max(.01, t1.length()), dist = Math.min(1.5, Math.max(.75, L * .8)); t1.divideScalar(L); want.set(eye.x + t1.x * dist - t1.z * .42, eye.y + .06, eye.z + t1.z * dist + t1.x * .42); } else { G.camera.getWorldQuaternion(q); f.set(0, 0, -1).applyQuaternion(q).setY(0).normalize(); want.copy(eye).addScaledVector(f, 1.3).setY(eye.y - .1); } deal.mesh.position.lerp(want, k); deal.mesh.lookAt(eye); }
  const E = G.events; E.on('toast', e => U.toast(e.text, e)); E.on('say', e => U.subtitle(e.rival?.short || e.rival?.name || e.name || '', e.line || e.text, { pos: e.rival?.pos || e.pos }));
  E.on('leave', () => { if (G.state !== 'menu') menu.pause(); }); E.on('match-end', () => { if (D) U.answer(null); }); E.on('start', e => { if (e.xr && menu.open) menu.show(menu.screen); /* stand it in front of you again; you resume when ready */ else if (G.paused) menu.resume(); else if (G.state === 'menu') menu.show('choose'); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !G.input.xr && G.state === 'play') menu.pause(); });
  U.init = async () => {}; U.reset = () => { line = note = null; queue.length = 0; if (D) { D = null; deal.show(false); } strip.show(false); wrist.reset(); };
  U.update = dt => {
    if ((pump -= dt) <= 0) { pump = .2; if (G.state !== 'play' && pumpPortrait(G, ROSTER)) { menu.refresh(); G.show?.screen?.invalidate?.(); } } const L = G.input.hands.left, st = G.state, key = G.input.keys.has('KeyP'); if (L.pressed.b || key && !pausedKey) { if (G.paused) menu.resume(); else if (st !== 'menu' && !menu.open) menu.pause(); } pausedKey = key;
    menu.update(dt); if (!G.paused) wrist.update(dt); else wrist.group.visible = false; if (D && !G.paused) { D.left -= dt; hang(Math.min(1, dt * 3)); if ((D.tick = (D.tick || 0) + dt) > .5) { D.tick = 0; deal.redraw(); } if (D.left <= 0) U.answer(null); } deal.update(); point();
    if (line && !G.paused) { line.t -= dt; if (line.t <= 0) { line = queue.shift() || null; strip.redraw(); } } if (note && !G.paused) { note.t -= dt; if (note.t <= 0) { note = null; strip.redraw(); } } const on = !!(line || note) && !G.paused; if (on !== strip.mesh.visible) { strip.show(on); if (on) { G.camera.getWorldQuaternion(q); f.set(0, 0, -1).applyQuaternion(q); yaw = Math.atan2(-f.x, -f.z); } }
    if (on) { G.camera.getWorldPosition(eye); G.camera.getWorldQuaternion(q); f.set(0, 0, -1).applyQuaternion(q); const y = Math.atan2(-f.x, -f.z), dy = Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw)); if (Math.abs(dy) > .3) yaw += (dy - Math.sign(dy) * .3) * Math.min(1, dt * 5); strip.mesh.position.set(eye.x - Math.sin(yaw) * 1.7, eye.y - .58, eye.z - Math.cos(yaw) * 1.7); strip.mesh.lookAt(eye);
      if (line?.pos) { const a = Math.atan2(-(line.pos.x - eye.x), -(line.pos.z - eye.z)) - y, w = Math.atan2(Math.sin(a), Math.cos(a)), s = Math.abs(w) < .6 ? 0 : w > 0 ? -1 : 1; if (s !== line.side) { line.side = s; strip.redraw(); } } strip.update(); }
  };
  return U;
}
