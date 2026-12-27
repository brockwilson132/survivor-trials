// Fight practice: one press from the title and you stand in the middle of the training hall with a weapon in each hand and somebody in front of you.
// It is the arena's own fighting, wounds and all. Only the reason for it is missing: nothing here touches records, saves, odds or an AI key.
// Left-hand Y (P on a keyboard) stops time and brings up the board. When somebody falls, everybody is whole again a moment later.
import * as THREE from 'three';
import { C, Panel, icon, text, box, FONT, NARROW } from './ui-draw.js';
import { picture } from './player-bag.js';
import { HX } from './world-hall.js';
import { wayOf } from './combat-ways.js';
export const ARMS = [null, 'sword', 'machete', 'combatknife', 'hatchet', 'fellingaxe', 'mace', 'club', 'spear', 'trident', 'sickle', 'paddle', 'stake', 'shard', 'rock', 'throwknife', 'throwaxe', 'net', 'garrote', 'torch', 'recurve', 'compound', 'crossbow', 'slingshot', 'blowgun'];
const SUIT = ['helmet', 'vest', 'bracers', 'greaves'], AMMO = 20, AGAIN = 2.6, READY = 1.4;
const ROWS = [['mode', 'They', [['still', 'Stand still'], ['guard', 'Only guard'], ['fight', 'Fight']]], ['skill', 'Skill', [[.2, 'Poor'], [.45, 'Fair'], [.7, 'Good'], [.95, 'Best']]], ['count', 'How many', [[1, '1'], [2, '2'], [3, '3']]], ['foeArmor', 'Their armor', [[false, 'None'], [true, 'Full']]], ['armor', 'Your armor', [[false, 'None'], [true, 'Full']]], ['hits', 'Show hits', [[false, 'Off'], [true, 'On']]]];
const TABS = [['left', 'Your left hand'], ['right', 'Your right hand'], ['foe', 'Their weapon'], ['foe2', 'Their other hand']], PART = { head: 'Head', neck: 'Neck', chest: 'Chest', belly: 'Belly', armL: 'Left arm', armR: 'Right arm', handL: 'Left hand', handR: 'Right hand', legL: 'Left leg', legR: 'Right leg', footL: 'Left foot', footR: 'Right foot' }, KIND = { cut: 'cut', pierce: 'stab', blunt: 'blow' };
const deep = v => v < .12 ? 'Light' : v < .35 ? 'Solid' : v < .65 ? 'Deep' : 'Crushing';

export function create(G) {
  const E = G.events, pics = new Map(), wanted = [], eye = new THREE.Vector3(), at = new THREE.Vector3(); let tab = 'right', changed = false, soon = 0, over = 0, who = [], refill = 0, note = null, thrown = [];
  const S = G.settings.spar = { right: 'sword', left: null, foe: 'sword', foe2: null, mode: 'fight', skill: .45, count: 1, armor: false, foeArmor: false, hits: true, ...G.settings.spar };
  const defs = () => G.items?.defs || {}, name = id => id ? defs()[id]?.name || id : 'Bare hand', me = () => G.player.actor;
  /** Can they have this in the other hand, beside the weapon they hold? */
  const spare = id => { if (!id) return true; const w = S.foe && G.rivals.weapon(S.foe); return !!w && w.melee && !w.two && !!wayOf(id).pair; };
  const pic = id => { if (!pics.has(id) && !wanted.includes(id)) wanted.push(id); return pics.get(id) || null; };
  const board = new Panel(G, 1.96, 1.3, 1480, draw, { mips: true, depth: false, order: 10000 }), sign = new Panel(G, .62, .13, 620, drawSign, { interactive: false, depth: false, order: 38 });
  const X = { on: false, board, sign, set: S, won: 0, lost: 0, get who() { return who; },
    /** From the title or the menu. The board is up first; Fight begins. */
    start() { const rec = G.match.records?.pick, id = G.ui.menu.open ? G.ui.menu.pick?.id : rec; if (G.state !== 'menu') return; G.ui.menu.close(); X.on = true; X.won = X.lost = 0; G.match.become(id && G.build.who(id) ? id : G.match.pick); G.match.locked = true; G.match.enter('spar', 'play'); round(); soon = .2; /* the hall is drawn first, then time stops */ },
    open() { soon = 0; note = null; sign.show(false); G.paused = true; G.ui.menu.show('spar'); },
    /** A choice made on the board, as if it had been pressed. */ choose(k, v) { if (k === 'foe2' && !spare(v)) return; S[k] = v; if (k === 'foe' && !spare(S.foe2)) S.foe2 = null; changed = true; G.saveSettings?.(); board.redraw(); },
    fight() { round(); G.paused = false; G.ui.menu.close(); }, /** The board was put away without pressing Fight. */ back() { if (X.on && changed) round(); },
    leave() { G.paused = false; G.match.toMenu(); }, round,
    reset() { X.on = false; soon = 0; who = []; note = null; thrown = []; over = 0; sign.show(false); },
    update(dt) {
      if (!X.on) return; if (soon > 0 && (soon -= dt) <= 0) return X.open(); const a = me(); if (over > 0) { if ((over -= dt) <= 0) round(); } else if (!a.alive || who.length && who.every(r => !r.alive)) { a.alive ? X.won++ : X.lost++; over = AGAIN; G.ui.toast(`${a.alive ? 'You won that one' : 'You lost that one'}. ${X.won} won, ${X.lost} lost`, { icon: a.alive ? 'first' : 'skull', col: a.alive ? C.amber : C.blood, seconds: AGAIN }); }
      if ((refill -= dt) <= 0) { refill = 1; stock(); }
      if (note && (note.t -= dt) <= 0) { note = null; sign.show(false); } if (note) { const r = note.who; G.camera.getWorldPosition(eye); sign.mesh.position.set(r.pos.x, r.pos.y + (r.alive && !(r.down > 0) ? (r.looks?.height || 1.75) + .28 : 1), r.pos.z); sign.mesh.lookAt(eye); sign.update(); } } };

  // ---- one round: everything the last one left behind goes, everybody is whole, and armed as the board says
  function round() {
    changed = false; over = 0; note = null; sign.show(false); thrown = []; const P = G.player, a = me(); for (const n of ['items', 'bodies', 'player', 'combat', 'survival', 'rivals']) G[n]?.reset?.(); G.uniform?.wear('arena'); G.items.things?.lay?.('hall'); G.build?.setup();
    P.place(at.set(HX, 0, 2.2), 0); if (!G.input.xr) G.input.look?.(0, 0); a.vitals.water = a.vitals.food = a.vitals.warmth = 1;
    const L = G.rivals.list.filter(r => r.style !== 'grapple' && r.style !== 'archer'); who = L.slice(0, S.count); who.forEach((r, i) => { const s = i - (who.length - 1) / 2; r.pos.set(HX + s * 1.5, 0, -1.5 + Math.abs(s) * .5); r.yaw = Math.PI + s * .3; r.weak = null; r.mind.gy = 0; for (const k of ['melee', 'block', 'steady', 'stamina', 'ranged', 'throw']) r.skill[k] = S.skill; r.inv = {}; if (S.foe) { r.inv[S.foe] = defs()[S.foe].type === 'throw' ? 6 : 1; const am = defs()[S.foe].ammo; if (am) r.inv[am] = 99; } if (S.foe2) r.inv[S.foe2] = (r.inv[S.foe2] || 0) + 1; r.chosen = S.foe ? [S.foe, S.foe2] : null; if (S.foeArmor) for (const id of SUIT) { r.inv[id] = 1; G.combat.armor.don(r, id); } G.rivals.arm(r, true); });
    G.rivals.bout = { who, mode: S.mode, wait: READY }; if (S.armor) for (const id of SUIT) a.worn[defs()[id].wears] = { id, hp: 1 };
    G.input.sync?.(); for (const s of ['left', 'right']) if (S[s]) { P.equip(S[s], s); P.hands.H[s].kept = true; } stock(); }
  /** What you shoot or throw does not run out. */
  function stock() { const a = me(), W = G.player.gear; if (!a.alive) return; for (const s of ['left', 'right']) { const d = defs()[S[s]]; if (!d) continue; if (d.ammo && !((a.inv[d.ammo] || 0) >= AMMO / 2)) a.inv[d.ammo] = AMMO; if (d.type === 'throw') for (const i of [3, 4, 5]) if (!W.at(i)) { const it = G.items.spawn(S[s], G.player.actor.pos.clone()); if (it) { W.hang(i, it); thrown.push(it); } } } while (thrown.length > 14) { const it = thrown.shift(); if (!it.holder && !it.gone && it.state !== 'holstered') G.items.remove(it); else { thrown.push(it); break; } }
    for (const r of who) if (r.alive && S.foe) { const am = defs()[S.foe].ammo; if (am && r.inv[am] < 20) r.inv[am] = 99; if (defs()[S.foe].type === 'throw' && !(r.inv[S.foe] > 1)) { r.inv[S.foe] = 6; if (!r.held.right) G.rivals.arm(r, true); } } }

  E.on('hit', h => { if (!X.on || !S.hits || !h.by?.isPlayer || !who.includes(h.target)) return; note = { t: 1.6, who: h.target, text: `${PART[h.part] || h.part}: ${deep(h.amount).toLowerCase()} ${KIND[h.kind] || h.kind}`, n: Math.round(h.amount * 100), col: h.amount < .12 ? C.bone : h.amount < .65 ? C.amber : C.blood }; sign.show().redraw(); });
  function drawSign(c, w, h) { if (!note) return; box(c, 4, 4, w - 8, h - 8, 30, C.ink + 'dd', note.col, 4); text(c, note.text, 30, h / 2 + 2, 50, C.bone, 'left', 700, FONT, w - 160); text(c, String(note.n), w - 30, h / 2 + 2, 62, note.col, 'right', 800, NARROW); }

  // ---- the board
  function draw(c, w, h, p) {
    const key = (id, x, y, bw, bh, label, fn, on, size = 34) => { box(c, x, y, bw, bh, 14, on ? C.amber : C.raise); text(c, label, x + bw / 2, y + bh / 2 + 2, size, on ? C.ink : C.bone, 'center', 700, FONT, bw - 16); p.region(id, x, y, bw, bh, fn); };
    box(c, 0, 0, w, h, 34, C.ink + 'f6'); const gw = 860; TABS.forEach(([k, l], i) => { const x = 28 + i * (gw / 4), bw = gw / 4 - 8, on = tab === k; box(c, x, 24, bw, 104, 14, on ? C.amber : C.raise); text(c, l, x + bw / 2, 52, 25, on ? C.ink : C.dim, 'center', 600, FONT, bw - 16); text(c, name(S[k]), x + bw / 2, 96, 34, on ? C.ink : C.bone, 'center', 800, FONT, bw - 16); p.region('tab-' + k, x, 24, bw, 104, () => { tab = k; board.redraw(); }); });
    const cw = gw / 5, ch = (h - 144 - 24) / 5; ARMS.forEach((id, i) => { const x = 28 + i % 5 * cw, y = 144 + (i / 5 | 0) * ch, on = S[tab] === id, im = id && pic(id), s = ch - 52, can = tab !== 'foe2' || spare(id); c.globalAlpha = can ? 1 : .25; box(c, x, y, cw - 8, ch - 8, 14, on ? C.raise : '#16231f', on ? C.amber : null, 6); if (im) c.drawImage(im, x + (cw - 8 - s) / 2, y + 6, s, s); else if (!id) icon(c, 'fist', x + cw / 2 - 4, y + 6 + s / 2, s * .7, C.bone); text(c, name(id), x + (cw - 8) / 2, y + ch - 30, 25, on ? C.amber : C.bone, 'center', 700, FONT, cw - 20); c.globalAlpha = 1; if (can) p.region('arm-' + (id || 'none'), x, y, cw - 8, ch - 8, () => X.choose(tab, id)); });
    const x0 = gw + 52, rw = w - x0 - 28; ROWS.forEach(([k, l, opts], i) => { const y = 24 + i * 122, bw = rw / opts.length; text(c, l, x0, y + 16, 28, C.dim, 'left', 600); opts.forEach(([v, t], j) => key(`${k}-${v}`, x0 + j * bw, y + 38, bw - 8, 70, t, () => X.choose(k, v), S[k] === v)); });
    const y = 24 + ROWS.length * 122 + 4, fh = h - y - 24 - 94; box(c, x0, y, rw - 8, fh, 18, C.water); text(c, 'Fight', x0 + rw / 2, y + fh / 2 + 3, 72, C.ink, 'center', 800, FONT); p.region('spar-fight', x0, y, rw - 8, fh, X.fight); key('spar-settings', x0, h - 106, rw / 2 - 8, 82, 'Settings', () => G.ui.menu.show('settings')); key('spar-leave', x0 + rw / 2, h - 106, rw / 2 - 8, 82, 'Leave', X.leave);
  }
  const step = board.update.bind(board); board.update = () => { if (board.mesh.visible) sign.show(false); if (board.mesh.visible && wanted.length) { const id = wanted.shift(); pics.set(id, picture(G.items, id)); board.redraw(); } step(); };
  return X;
}
