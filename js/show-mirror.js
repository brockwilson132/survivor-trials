// Backstage, before you are called: a stylist with opinions, a rack of clothes to point at or ask for, and a mirror.
// The mirror is an opening in the wall. In the small room behind it stands a second you, the other way round, that does what you do. So it is right for
// both eyes, costs one person instead of a second drawing of the room, and shows the face and arms your own body leaves out.
import * as THREE from 'three';
import { Panel, C, icon, text, box, hex, wrap, FONT, NARROW } from './ui-draw.js';
import { WINGS, GLASS } from './show-facility.js';
import { OUTFITS, outfit, theirs, called, createWardrobe, kitFor } from './show-outfits.js';
import { BASE, I } from './bodies-poses.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
export const STYLIST = { name: 'Ilse Corvane', sex: 'f', age: 44, col: '#e8a0b4' };
const LOOKS = { height: 1.72, muscle: .25, fat: .12, skin: 0x8a5a3c, hair: { style: 'cropped', color: 0xe8e2d6 }, eyes: 0x5a6a44, clothes: { top: 'shirt', topColor: 0x2b1626, layer: 'vest', layerColor: 0x8a2f55, legs: 0x17131a, boots: 0x0f0d10 } };
const HELLO = ['There you are. Stand on the light. Tonight they have to fall for you, or nobody sends you a thing in there.', 'Come here, on the light. The sponsors only see you once like this, so let’s make them want to pay for you.', 'Good, you’re still breathing. Stand on the light. Whoever they like tonight gets help in there, so who do you want to be?'];
const PICK = ['Point at one, or just tell me what you want to be.', 'Point, or tell me. The fire, the gold, the armor. Or something from home.'];
const LAST = { bold: 'Shoulders back. If you’re going to burn, burn slowly.', grand: 'Don’t rush when you walk. Rich people never rush.', hard: 'Don’t smile first. Let the host do it.', plain: 'Good. Don’t hide your hands. People trust hands.', warm: 'They’ll be crying at home before you sit down. Good.', defiant: 'Then hold your head up, or it only looks poor.' };
const ANY = ['You look like somebody they’ll remember.', 'Yes. Turn around. Yes.', 'That’s the one. Or it isn’t. Look again.'];

export function createMirror(G, S) {
  const W = createWardrobe(G), me = () => G.player?.actor, own = () => G.player?.body, bodies = new Map(); let twin = null, who = '', person = null, on = false, cur = null, clock = 0, talked = 0, told = new Set(), later = [], busy = 0, sent = false, count = 0;
  const M = { wardrobe: W, get on() { return on; }, get choice() { return cur; }, get twin() { return twin; }, get person() { return person; }, chosen: false, /** You, dressed, for the big screens. Null until it has been taken. */ picture: null, outfits: () => OUTFITS.map(o => outfit(o.id, me()?.district)) };
  const wait = (s, f) => later.push([clock + s, f]), any = L => L[Math.random() * L.length | 0];
  const say = line => { const p = person?.root ? person.root.position.clone().setY(1.58) : WINGS.stylist.pos; if (person) person.talkT = line.length * .062; G.ui?.subtitle?.(STYLIST.name.split(' ')[0], line, { col: STYLIST.col, urgent: true, seconds: Math.max(3.4, line.length * .068) }); if (!S.voice?.say?.(line, { sex: 'f', seed: 3 })) G.audio?.play?.('talk', { sex: 'f', pos: p }); busy = clock + 1 + line.length * .06; talked = clock; };

  // --- the rack: a small screen beside the mirror with everything on it
  const panel = new Panel(G, .92, 1.28, 920, draw, { mips: true, depth: true, order: 21, transparent: false }); panel.mesh.material.depthWrite = true;
  function draw(c, w, h, p) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#160d12'); g.addColorStop(1, '#241119'); c.fillStyle = g; c.fillRect(0, 0, w, h); text(c, 'TONIGHT YOU WEAR', w / 2, 58, 40, '#f2ead8', 'center', 800, NARROW); const L = M.outfits(), y0 = 100, rh = (h - y0 - 24) / L.length;
    L.forEach((o, i) => { const y = y0 + i * rh, sel = cur?.id === o.id, [a, b] = o.col.map(hex); box(c, 26, y + 6, w - 52, rh - 12, 22, sel ? '#5a2436' : '#2b1a22', sel ? '#f0a636' : null, 6); c.save(); c.beginPath(); c.roundRect(42, y + 22, 128, rh - 44, 16); c.clip(); c.fillStyle = a; c.fillRect(42, y + 22, 128, rh - 44); c.fillStyle = b; c.beginPath(); c.moveTo(170, y + 22); c.lineTo(170, y + rh - 22); c.lineTo(96, y + rh - 22); c.fill(); if (o.glow) { const q = c.createRadialGradient(150, y + rh - 40, 4, 150, y + rh - 40, 70); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(42, y + 22, 128, rh - 44); } c.restore();
      text(c, o.name, 200, y + rh / 2 - (sel ? 0 : 0), 52, '#f8efe0', 'left', 800, FONT, w - 330); icon(c, sel ? 'yes' : o.icon, w - 84, y + rh / 2, 54, sel ? '#f0a636' : '#a98a94'); p.region(o.id, 26, y + 6, w - 52, rh - 12, () => M.pick(o.id)); });
  }
  /** Puts something on you: at once in color, and in its own cut as soon as that is ready. */
  M.pick = (id, quiet) => { const o = outfit(id, me()?.district); if (!o || cur?.id === o.id) return; cur = o; if (!quiet) { M.chosen = true; count++; } put(o); panel.redraw(); if (quiet) return; G.audio?.play?.('cloth', { pos: G.camera.getWorldPosition(V()), gain: .8 }); for (const h of ['left', 'right']) G.input?.hands?.[h]?.pulse?.(.3, 60); G.events.emit('outfit', { id: o.id }); say(told.has(id) ? any(ANY) : o.say); told.add(id); };
  function put(o) { const k = kitFor(o); own()?.wear?.(k); twin?.wear?.(k); W.put(own()?.body, o, true); W.put(twin, o); }
  /** The rack listens too. Returns true if what was said chose something. */
  M.hear = t => { const id = called(t); if (id) { if (cur?.id === id) say(any(ANY)); else M.pick(id); return true; } if (/\b(what do you think|how do i look|do i look|which one|what would you|you choose|you pick|help me)\b/i.test(t)) { const n = me()?.score || 6, best = n >= 9 ? 'iron' : (me()?.temper?.warmth ?? .5) > .6 ? 'soft' : any(['ember', 'home', 'night', 'ivory']); say(cur && M.chosen ? any(ANY) : `Me? I’d put you in ${outfit(best, me()?.district).name.replace(/^The /, 'the ').replace('Your Own', 'something of your own')}. Try it on, it costs nothing.`); return true; } if (/\b(thank you|thanks|love it|it's perfect|beautiful|this one|i'll take)\b/i.test(t) && cur) { say(LAST[cur.kind] || any(ANY)); return true; } return false; };

  // --- the second you
  const eye = V(), rel = V(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), look = V(); const P0 = { on: 0, hy: 0, dw: 0, dp: 0, R: null, L: null };
  const armOf = (P, s, o) => { const sh = P.shoulder[s], w = P.hands.wrist(s), H = G.input?.hands?.[s], f = P.fwd, sg = s === 'left' ? -1 : 1, rx = -f.z * sg, rz = f.x * sg, L = .172 * P.height * 1.075 + .150 * P.height * 1.075; rel.subVectors(w, sh); const flat = (v, k, i) => { o[i] = (v.x * rx + v.z * rz) / k; o[i + 1] = v.y / k; o[i + 2] = (v.x * f.x + v.z * f.z) / k; }; flat(rel, L, 0); const n = Math.hypot(o[0], o[1], o[2]); if (n > .985) for (let i = 0; i < 3; i++) o[i] *= .985 / n; rel.set(0, 0, -1).applyQuaternion(H?.quat || q); flat(rel, 1, 3); o[6] = H?.down?.squeeze || H?.down?.trigger ? .9 : .28; return o; };
  const A = { left: new Float32Array(7), right: new Float32Array(7) };
  /** Your left hand moves the right hand of whoever is in the glass. */
  BASE.mirror = (v, c) => { (c.sp > .18 ? BASE.walk : BASE.idle)(v, c); if (!P0.on) return; v[I.hy] += P0.hy; if (P0.hy < -.08) { v[I.sp] += -P0.hy * .7; v[I.dp] -= -P0.hy * .6; v[I.hf] = P0.hy * .3; } v[I.dw] = P0.dw; v[I.dp] += P0.dp; for (const [s, H, T, g, E] of [['left', I.RH, I.RT, I.RG, I.RE], ['right', I.LH, I.LT, I.LG, I.LE]]) { const a = A[s], up = cl(a[1] * 1.6); v[E] = .35 + up * .5; v[E + 1] = -1 + up * .7; v[E + 2] = -.45; /* elbows hang down unless the hand is above the shoulder */ for (let i = 0; i < 3; i++) { v[H + i] = a[i]; v[T + i] = a[3 + i]; } v[g] = a[6]; } };
  function make() { const a = me(); if (!a?.looks || !G.bodies?.create) return; const key = JSON.stringify([a.looks, a.rosterId, a.district]); if (twin && who === key && !twin.gone) return; who = key; try { twin?.dispose?.(); twin = G.bodies.create({ ...a.looks, looks: a.looks, sex: a.looks.sex ?? a.sex, age: a.age, district: a.district, id: 'glass-' + (a.rosterId || a.spec?.id || 'you') }); } catch (e) { console.warn('mirror', e.message); twin = null; } }
  function reflect(dt) { if (!twin?.root) return; const P = G.player, a = me(); G.camera.getWorldPosition(eye); const d = GLASS.z - eye.z, near = d > .25 && d < 3.2 && Math.abs(eye.x - GLASS.x) < 2.3 && P?.shoulder; twin.root.visible = !!near; if (!near) return; if (!twin.root.parent) G.scene.add(twin.root);
    const y = P.torsoYaw ?? a.yaw, f = P.fwd; twin.root.position.set(eye.x - f.x * .07, 0, 2 * GLASS.z - eye.z + f.z * .07); twin.root.rotation.y = Math.PI - y; P0.on = 1; P0.hy = cl((eye.y - a.pos.y - P.height * .985) / (P.height * .5), -.8, 0); if (P0.hy > -.03) P0.hy = 0; G.camera.getWorldQuaternion(q); look.set(0, 0, -1).applyQuaternion(q); P0.dw = -cl(wrapA(Math.atan2(-look.x, -look.z) - y), -1.2, 1.2); P0.dp = -cl(Math.asin(cl(look.y, -1, 1)), -.8, .8) * .9; if (P.hands?.wrist) for (const s of ['left', 'right']) armOf(P, s, A[s]);
    if (twin.base !== 'mirror') twin.pose('mirror', .05); twin.mood && (twin.mood.fear = 0); twin.aimAt?.(null); }

  /** Everybody else has been in somebody's hands too. */
  M.dressAll = () => { for (const r of G.rivals?.list || []) { const t = theirs(r.district); if (!t || !r.body) continue; r.body.paint?.(t.look); W.put(r.body, t, false, true); bodies.set(r.body, 1); } };
  /** The uniform again, for everybody. */
  M.undress = () => { for (const b of bodies.keys()) b.paint?.(null); bodies.clear(); own()?.wear?.(null); twin?.wear?.(null); W.clear(); cur = null; M.chosen = false; photo = null; M.picture = null; };
  /** Cuts are made one at a time before you get there, so that nothing has to be waited for. */
  M.prepare = () => { make(); if (!twin?.spec || !G.bodies.tailor) return; const seen = new Set(); for (const o of M.outfits()) { const k = kitFor(o); if (!k || seen.has(k.shape)) continue; seen.add(k.shape); G.bodies.tailor(twin.spec, k); if (own()?.body?.spec) G.bodies.tailor(own().body.spec, k, true); } };
  M.begin = () => { on = true; cur = null; M.chosen = false; sent = false; told = new Set(); later = []; count = 0; talked = clock; make(); M.dressAll(); panel.mesh.position.copy(WINGS.rack.pos); panel.mesh.rotation.set(0, WINGS.rack.yaw, 0); panel.show().redraw(); panel.update();
    try { person ||= G.bodies?.create?.({ id: 'stylist', name: STYLIST.name, sex: 'f', age: STYLIST.age, civil: true, looks: LOOKS }); } catch (e) { console.warn('stylist', e.message); } if (person?.root) { if (!person.root.parent) G.scene.add(person.root); person.root.visible = true; person.root.position.copy(WINGS.stylist.pos); person.root.rotation.y = WINGS.stylist.yaw; person.pose?.('idle', .1); }
    M.pick('uniform', true); wait(1.6, () => say(any(HELLO))); wait(7.4, () => { if (!M.chosen && !S.mentor?.facing) say(any(PICK)); }); wait(26, () => { if (!M.chosen && !S.mentor?.facing) { say('Nothing? Then try home first. Nobody ever regretted that.'); M.pick('home', true); put(cur); } }); };
  let photo = null;
  function shootNow() { photo = null; M.picture = null; const o = cur, k = o && kitFor(o); if (!k || !twin?.spec || !G.bodies.portraitSoon) return; photo = G.bodies.portraitSoon(twin.spec, { id: o.id + o.name, kit: k, extra: b => W.still(b, o) }, 288, 360); }
  const develop = () => { try { const r = photo.next(); if (r.done) { photo = null; M.picture = r.value || null; } } catch (e) { photo = null; console.warn('picture', e.message); } };
  /** You have been called: the stylist lets go of you. */
  M.finish = () => { if (sent) return; sent = true; if (!M.chosen && cur?.id === 'uniform' && !count) { cur = null; M.pick('home', true); } say(LAST[cur?.kind] || any(ANY)); shootNow(); };
  /** Leaving the room. What you wear stays on. */
  M.end = () => { if (!on) return; if (!sent) { M.finish(); G.ui?.subtitle?.('', ''); } on = false; panel.show(false); if (person?.root) { person.root.visible = false; person.root.removeFromParent?.(); } if (twin?.root) { twin.root.visible = false; twin.root.removeFromParent?.(); } P0.on = 0; later = []; };
  /** Near enough to the stylist that a word is meant for them. */
  M.near = () => on && person?.root && me()?.pos && Math.hypot(me().pos.x - GLASS.x, me().pos.z - 4.9) < 1.9; M.talks = () => clock < busy;
  /** For voice-ears.js: what you say on the light is said to the stylist. */
  M.hands = () => { if (!M.near() || S.talk?.on || M.talks()) return null; return { key: M, pause: 1.1, judge: () => ({ engaged: true, asked: 'open', self: me()?.rosterId, intent: t => called(t) ? { id: 'outfit' } : null }), start() {}, drop() {}, what() { say('Say that again, love? They’re testing the lights.'); }, take(a) { if (!M.hear(a.text)) say(any(['Mm. Hold still.', 'Tell the host that, not me. Now, which one?', 'I believe you. Point at something.', 'Save it for the chair. You’ll need it.'])); } }; };
  M.update = dt => { W.update(dt); if (photo) develop(); if (!on) return; clock += dt; for (let i = later.length - 1; i >= 0; i--) if (later[i] && later[i][0] <= clock) later.splice(i, 1)[0][1](); reflect(dt); person?.aimAt?.(G.camera.getWorldPosition(eye)); if (person) { const t = clock < busy - .6; if (t !== person._t) { person._t = t; person.pose?.(t ? 'talk' : 'idle', .3); } } panel.update(); };
  M.reset = () => { M.end(); M.undress(); clock = busy = 0; later = []; };
  /** For tests and pictures. */ M.panel = panel; return M;
}
