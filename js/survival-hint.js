// Look at what you hold and a small label says what it is, what it does, and what it makes together with what is in the other hand.
//   about(id) -> { name, icon, lines: [{ icon, text, bad }] }   the same words for anybody who wants to show them
import * as THREE from 'three';
import { C, Panel, icon, text, box } from './ui-draw.js';
import { recipes, is, match, idOf } from './survival-recipes.js';
import { knowsWild } from './knacks.js';
const NAME = { stick: 'stick', thin: 'stick', log: 'log', cord: 'cord', rope: 'rope', fiber: 'vine', wire: 'wire', cloth: 'cloth', tape: 'tape', hide: 'hide', blade: 'a blade', point: 'a sharp edge', rock: 'a rock', bigrock: 'a rock', tinder: 'tinder', feather: 'feather', herb: 'yarrow', bitter: 'bitter root', paste: 'bitter paste', charcoal: 'charcoal', hook: 'wire or shard', hare: 'hare', bandage: 'bandage', dart: 'dart' };
const HOW = { wrap: 'Circle one hand around the other', scrape: 'Scrape one along the other', strike: 'Hit one with the other', twist: 'Twist your wrists', press: 'Hold them together' };
const cap = s => s[0].toUpperCase() + s.slice(1);
export function createHint(G, S) {
  const PW = 640, PH = 300, panel = new Panel(G, .30, .30 * PH / PW, PW, draw, { interactive: false, depth: false, order: 42 }), eye = new THREE.Vector3(), look = new THREE.Vector3(), at = new THREE.Vector3(), to = new THREE.Vector3(), seen = new Set(); let info = null, key = '', gaze = 0, first = 0, firstId = null, poll = 0, side = 'right';
  const wild = id => G.items?.defs?.[id]?.wild, me = () => G.player?.actor;
  const known = id => S.forage?.known?.[id] || me() && knowsWild(me());
  const kindIcon = d => d.type === 'food' ? 'food' : d.type === 'med' ? 'aid' : d.type === 'light' ? 'fire' : /melee|throw/.test(d.type) ? 'blade' : d.type === 'bow' ? 'bow' : 'craft';
  function about(id) { const d = G.items?.defs?.[id]; if (!d) return null; const lines = [], add = (ic, t, bad) => lines.push({ icon: ic, text: t, bad });
    if (wild(id)) { if (!known(id)) add('eye', 'You do not know if these are safe', true); else if (d.toxin) add('skull', 'Poison. Do not eat', true); else add('food', 'Safe to eat: hold at your mouth'); }
    else if (d.raw) { if (id !== 'hare') add('fire', 'Hold over a fire to cook'); if (id === 'hare') add('blade', 'Skin it with a blade first'); } else if (d.tip) add(kindIcon(d), d.tip); else if (d.type === 'food') add('food', 'Hold at your mouth to eat');
    return { name: d.name, icon: kindIcon(d), lines }; }
  /** What this could become, the things within reach first. */
  function uses(id) { const out = []; for (const k in recipes) { const c = recipes[k]; if (c.kind !== 'hand' || !c.name) continue; const o = is(id, c.a) ? c.b : is(id, c.b) || c.alt?.some(t => is(id, t)) ? c.a : null; if (!o || c.not && is(id, c.not)) continue; out.push({ n: S.reachCount(me(), o) > (is(id, o) ? 1 : 0) ? 0 : 1, icon: 'plus', text: `${cap(NAME[o] || o)}: ${c.name.toLowerCase()}` }); } return out.sort((a, b) => a.n - b.n); }
  function build(id, other) { const A = about(id); if (!A) return null; if (other) { const m = match(idOf(me().held.left), idOf(me().held.right), (tag, k, used) => S.reachCount(me(), tag) - used.filter(u => is(u, tag)).length >= k); if (m.list.length) return { name: m.list.map(x => recipes[x.id].name).slice(0, 2).join(' or '), icon: 'craft', lines: m.list.slice(0, 3).map(x => ({ icon: 'hand', text: (m.list.length > 1 ? recipes[x.id].name + ': ' : '') + HOW[recipes[x.id].move] })) }; if (m.miss) A.lines.unshift({ icon: 'plus', text: 'Needs ' + (NAME[m.miss] || m.miss) + ' too' }); }
    if (!/melee|bow|throw/.test(G.items.defs[id].type) || is(id, 'rock')) A.lines.push(...uses(id)); A.lines.length = Math.min(3, A.lines.length); return A; }
  function draw(c, w, h) { if (!info) return; const n = info.lines.length, H = 84 + n * 68; box(c, 4, h - H - 4, w - 8, H, 26, C.ink + 'f0', C.line, 4); const y0 = h - H - 4; icon(c, info.icon, 50, y0 + 46, 48, C.amber); text(c, info.name, 90, y0 + 47, 44, C.bone, 'left', 800, undefined, w - 116); info.lines.forEach((l, i) => { const y = y0 + 112 + i * 66; icon(c, l.icon, 50, y, 40, l.bad ? '#ff7a63' : C.moss); text(c, l.text, 90, y + 1, 35, l.bad ? '#ffb3a4' : C.bone, 'left', 600, undefined, w - 116); }); }
  const X = { about, panel, get text() { return panel.mesh.visible && info ? [info.name, ...info.lines.map(l => l.text)] : null; }, reset() { seen.clear(); key = ''; gaze = first = 0; firstId = null; panel.show(false); },
    update(dt) { const A = me(); if (!A || A.alive === false || !['play', 'practice', 'showcase'].includes(G.state) || G.paused) { panel.show(false); return; }
      G.camera.getWorldPosition(eye); G.camera.getWorldDirection(look); let best = null, bd = .93; const xr = G.input.xr || !!G.input.script;
      for (const s of ['left', 'right']) { const it = A.held?.[s], id = idOf(it); if (!id || !it.mesh || !G.items?.defs?.[id]) continue; const d = G.items.defs[id], o = A.held[s === 'left' ? 'right' : 'left'], arm = /melee|bow|throw/.test(d.type) && !is(id, 'rock') && !(o && !/melee|bow|throw/.test(o.def?.type)); if (arm || /arrow|dart/.test(id)) continue;
        if (!seen.has(id)) { seen.add(id); first = 6; firstId = id; } const p = G.player.hands?.palm?.(s) || G.input.hands[s].pos; to.copy(p).sub(eye); const l = to.length(), k = to.divideScalar(l || 1).dot(look); if (l < .75 && k > bd && G.input.hands[s].vel.length() < 1.6) { bd = k; best = s; } }
      first -= dt; gaze = Math.max(0, Math.min(.6, gaze + (best && (bd > .95 || xr) ? dt : -dt * 2))); if (best) side = best; const on = idOf(A.held?.[side]) && (gaze > .35 || first > 0 && (firstId === idOf(A.held.left) && (side = 'left') || firstId === idOf(A.held.right) && (side = 'right'))); if (!on) { panel.show(false); return; }
      if ((poll -= dt) <= 0) { poll = .3; const id = idOf(A.held[side]), o = A.held[side === 'left' ? 'right' : 'left']; info = build(id, o); const k = info ? JSON.stringify(info) : ''; if (k !== key) { key = k; panel.redraw(); } } if (!info) { panel.show(false); return; }
      const p = G.player.hands?.palm?.(side) || G.input.hands[side].pos; at.copy(p); to.copy(eye).sub(at).normalize(); at.addScaledVector(to, .06); at.y += .13; panel.mesh.position.lerp(at, panel.mesh.visible ? Math.min(1, dt * 14) : 1); panel.show(true); panel.mesh.lookAt(eye); panel.update(); } };
  return X;
}
