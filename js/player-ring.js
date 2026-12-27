// The ring: hold B and everything on you stands in a circle in front of your eyes. Move the hand toward a thing and let go of B, and it is in that hand.
// What the hand held goes to its place first. Each place always lies in the same direction, so after a while it works without looking. The other hand can
// reach in and close on something. A short press of B opens the board instead. On a keyboard the board is on I and the places are on the number keys.
import * as THREE from 'three';
import { C, Panel, text, box, icon, FONT } from './ui-draw.js';
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), SIZE = .4, PX = 800, OUT = .37, CELL = .118, HOLD = .16, MOVE = .05;
/** Clockwise from the top: place numbers, and the best dressing in the pack. */ export const RING = [0, 'med', 2, 5, 4, 3, 1, 6];
const SHORT = { 0: 'Back', 1: 'Left hip', 2: 'Right hip', 3: 'Chest', 4: 'Chest', 5: 'Chest', 6: 'On pack', med: 'Dressing' };
export function createRing(G, P, W) {
  const A = P.actor, start = V(), eye = V(), t = V(), d = V(), side = 'right', defs = () => G.items?.defs || {}; let panel = null, down = false, held = 0, sel = -1, key = '', idle = 0, iWas = false, dot = { x: 0, y: 0 };
  const R = { on: false, used: 0 /* how often something was moved with it */, get sel() { return sel < 0 ? null : RING[sel]; }, get panel() { return panel; }, init() { panel = new Panel(G, SIZE, SIZE, PX, draw, { parent: G.rig, interactive: false, depth: false, order: 42 }); }, reset() { down = false; hide(); } };
  /** The dressing worth reaching for first. */
  const med = () => { let b = null; for (const id in A.inv) if (A.inv[id] > 0 && defs()[id]?.type === 'med') { if (id === 'bandage') return id; b ||= id; } return b; };
  const has = k => k === 'med' ? med() : W.at(k)?.id || null, free = () => A.alive && !G.paused && !G.ui?.menu?.open && ['play', 'practice', 'showcase'].includes(G.state);
  function hide() { R.on = false; sel = -1; panel?.show(false); }
  function show() { R.on = true; key = ''; G.camera.getWorldPosition(eye); t.copy(P.lookDir); t.y = Math.max(-.75, Math.min(.2, t.y - .36)); t.normalize(); panel.mesh.position.copy(G.rig.worldToLocal(t.multiplyScalar(.55).add(eye))); G.rig.updateMatrixWorld(true); panel.mesh.lookAt(eye); panel.show().redraw(); G.input.hands[side].pulse(.25, 25); }
  /** Does what a direction stands for. */
  R.choose = (k, s = side) => { const h = P.hands.H[s], id = has(k); if (id) return W.draw(k === 'med' ? id : k, s); if (!h.item) return false; if (k !== 'med' && !W.order(h.item, k, s).includes(k)) { W.bag.say(`${h.item.def?.name || 'That'} does not fit there`, s); return false; } return W.stash(s, k === 'med' ? 'pack' : k) || (W.full(s), false); };
  /** The other hand closing on the ring. */
  R.reach = (s, p) => { if (!R.on || s === side) return false; panel.mesh.updateWorldMatrix(true, false); t.copy(p); panel.mesh.worldToLocal(t); if (Math.abs(t.z) > .12) return false; let b = -1, bd = SIZE * .15; RING.forEach((k, i) => { const a = i * Math.PI / 4, x = Math.hypot(t.x - Math.sin(a) * OUT * SIZE, t.y - Math.cos(a) * OUT * SIZE); if (x < bd && has(k)) { bd = x; b = i; } }); if (b < 0) return false; const ok = R.choose(RING[b], s); if (ok) { hide(); down = false; } return ok; };
  R.update = dt => {
    const I = G.input, h = I.hands[side], k = !I.xr && !!I.keys?.has('KeyI'); if (k && !iWas && !G.paused) W.bag.toggle(); iWas = k; if (!panel) return;
    // pictures are made ahead of time, one at a time, so that nothing hitches in a fight
    if ((idle -= dt) < 0) { idle = .5; for (const x of RING) { const id = has(x); if (id) W.bag.pic(id); } }
    if (!I.xr) return; const b = !!h.down.b; if (!free()) { if (R.on || down) hide(); down = false; return; }
    if (b && !down && h.pressed.b) { down = true; held = 0; start.copy(h.pos); G.rig.worldToLocal(start); if (W.bag.on) { W.bag.close(); down = false; } return; }
    if (!down) return; held += dt; panel.mesh.updateWorldMatrix(true, false); d.copy(h.pos); G.rig.worldToLocal(d).sub(start); if (!R.on && (held > HOLD || d.length() > MOVE)) show();
    if (R.on) { t.set(1, 0, 0).applyQuaternion(panel.mesh.quaternion); dot.x = d.dot(t); t.set(0, 1, 0).applyQuaternion(panel.mesh.quaternion); /* pushing forward counts as up, for a hand that hangs low */ dot.y = d.dot(t); t.set(0, 0, -1).applyQuaternion(panel.mesh.quaternion).setY(0).normalize(); dot.y += d.dot(t) * .5; const l = Math.hypot(dot.x, dot.y); let n = -1; if (l > (sel < 0 ? MOVE : MOVE * .7)) { const a = Math.atan2(dot.x, dot.y) / (Math.PI / 4); n = (Math.round(a) + 8) % 8; if (sel >= 0 && n !== sel) { let off = Math.abs(a - sel); off = Math.min(off, 8 - off, Math.abs(a + 8 - sel)); if (off < .6) n = sel; } /* no flicker on the line between two */ } if (n !== sel) { sel = n; if (n >= 0) h.pulse(has(RING[n]) ? .35 : .12, 18); }
      const key2 = [sel, Math.round(dot.x * 80), Math.round(dot.y * 80), W.bag.redrawn, P.hands.H[side].item?.id, ...RING.map(has)].join(); if (key2 !== key) { key = key2; panel.redraw(); } panel.update(); }
    if (!b) { down = false; const s = sel, was = R.on; hide(); if (!was) W.bag.toggle(); else if (s >= 0 && R.choose(RING[s])) R.used++; } };
  function draw(c, w, h) { const mid = w / 2, it = P.hands.H[side].item; c.fillStyle = C.ink + 'd0'; c.beginPath(); c.arc(mid, mid, w * .235, 0, 7); c.fill();
    RING.forEach((k, i) => { const a = i * Math.PI / 4, x = mid + Math.sin(a) * w * OUT, y = mid - Math.cos(a) * w * OUT, r = w * CELL, id = has(k), on = i === sel; c.beginPath(); c.arc(x, y, on ? r * 1.06 : r, 0, 7); c.fillStyle = id ? (on ? '#4a3a18' : C.raise) + 'f0' : C.ink + 'c8'; c.fill(); c.lineWidth = on ? 9 : 3; c.strokeStyle = on ? C.amber : id ? C.moss : C.line; c.stroke();
      const im = id && W.bag.pic(id), s = r * 1.5; if (im) c.drawImage(im, x - s / 2, y - s / 2, s, s); else text(c, id ? defs()[id]?.name || id : SHORT[k], x, y, 27, C.bone, 'center', 600, FONT, r * 1.7); if (k === 'med' && id && A.inv[id] > 1) { box(c, x + r * .3, y + r * .4, 50, 42, 12, C.amber); text(c, String(A.inv[id]), x + r * .3 + 25, y + r * .4 + 22, 32, C.ink, 'center', 800); } });
    const k = sel < 0 ? null : RING[sel], id = k === null ? null : has(k), fits = k !== null && !id && it && (k === 'med' || W.order(it, k, side).includes(k)); const big = k === null ? 'Move your hand' : id ? defs()[id]?.name || id : fits ? 'Put away' : SHORT[k], low = k === null ? 'then let go of B' : id ? it ? 'and put away what you hold' : 'let go of B to take it' : fits ? k === 'med' ? 'in your pack' : W.names[k] : it ? 'does not fit there' : 'empty';
    text(c, big, mid, mid - 16, 44, C.bone, 'center', 800, FONT, w * .42); text(c, low, mid, mid + 32, 29, C.bone, 'center', 600, FONT, w * .42);
    if (k === null) { const s = w * .09 / MOVE; c.beginPath(); c.arc(mid + dot.x * s, mid + 84 - dot.y * s * .4, 10, 0, 7); c.fillStyle = C.amber; c.fill(); } }
  return R;
}
