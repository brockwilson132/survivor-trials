// The betting board: twenty-four faces with the odds on the picture. One texture, shared by the hall, the dam and the towers.
// A single tile is repainted at a time and only that patch is sent to the GPU; the whole picture at once would hold up a frame for 30 ms.
import * as THREE from 'three';
import { ROSTER, COUNT } from './rivals-roster.js';
import { C, AREA_COL, icon, text, box, portrait, oddsText, mmss, NARROW, FONT } from './ui-draw.js';
import { GROUPS, groupSkill } from './ui-menu.js';
import { shown } from './show-odds.js';
const W = 1920, H = 1024, HEAD = 64, COLS = 6, TW = Math.floor(W / COLS), TH = (H - HEAD) / 4;
export function createBoard(G) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const tc = document.createElement('canvas'); tc.width = TW; tc.height = TH; const t = tc.getContext('2d'), patch = new THREE.CanvasTexture(tc); patch.colorSpace = THREE.SRGBColorSpace; patch.generateMipmaps = false; const dst = new THREE.Vector2(), hc = document.createElement('canvas'); hc.width = W; hc.height = HEAD; const hx = hc.getContext('2d'), hPatch = new THREE.CanvasTexture(hc); hPatch.colorSpace = THREE.SRGBColorSpace; hPatch.generateMipmaps = false;
  const known = a => G.show?.toll ? G.show.toll.known(a) : a.alive !== false, count = m => (m.alive ?? COUNT) + (G.show?.toll?.owed || 0); // the screens never run ahead of the toll
  const keys = Array(COUNT).fill(''), pics = Array(COUNT).fill(null), B = { texture: tex, full: 0, patches: 0, busy: false, behind: true /* the whole board is due, as after loading a save */ }; let job = null, order = [], next = 0, headKey = '', all = true;
  const cell = ROSTER.map((r, i) => { const d = i >> 1; return ((d / COLS | 0) * 2 + i % 2) * COLS + d % COLS; }), slot = a => { const i = ROSTER.findIndex(r => r.id === (a.rosterId || a.id) || r.trade === a.trade); return i < 0 ? -1 : cell[i]; }; // districts 1 to 6 across the top half and 7 to 12 below, the boy above the girl
  B.top = a => { const f = { ...a, skill: null }, s = {}; for (const g of GROUPS) for (const k of g[2]) s[k] = shown(a, k); return GROUPS.map(g => [g, groupSkill(s, g)]).sort((x, y) => y[1] - x[1]).slice(0, 3); };
  // In two halves, so that a repaint can spread them over two frames.
  const tile = (x, a, w, h) => { face(x, a, w, h); words(x, a, w, h); };
  function face(x, a, w, h) {
    x.save(); box(x, 0, 0, w, h, 0, C.ink); x.beginPath(); x.roundRect(5, 5, w - 10, h - 10, 12); x.clip(); x.fillStyle = '#33443e'; x.fillRect(0, 0, w, h); const im = portrait(G, a), iw = h * 1.02; x.drawImage(im, 0, 0, 6, im.height, 0, 2, w / 2, iw); x.drawImage(im, im.width - 6, 0, 6, im.height, w / 2, 2, w / 2, iw); x.drawImage(im, 0, 0, im.width, im.height, (w - iw) / 2 + 14, 2, iw, iw); x.restore();
  }
  function words(x, a, w, h) {
    const dead = !known(a), col = AREA_COL[a.area]; x.save(); x.beginPath(); x.roundRect(5, 5, w - 10, h - 10, 12); x.clip();
    if (dead) { x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#0c1412a8'; x.fillRect(0, 0, w, h); x.strokeStyle = C.blood; x.lineWidth = 11; x.beginPath(); x.moveTo(-10, h + 8); x.lineTo(w + 10, -8); x.stroke(); box(x, 16, 16, 74, 74, 14, C.blood); icon(x, 'skull', 53, 53, 52, C.ink); box(x, 0, h - 56, w, 56, 0, '#0c1412'); text(x, a.short || a.name.split(' ')[0], 20, h - 27, 30, C.dim, 'left', 700, FONT, w - 120); if (a.finish) text(x, String(a.finish), w - 18, h - 27, 46, C.blood, 'right', 800, NARROW); x.restore(); if (a.isPlayer) box(x, 5, 5, w - 10, h - 10, 12, null, C.bone, 7); return; }
    const g = x.createLinearGradient(0, h * .7, 0, h); g.addColorStop(0, '#0c141200'); g.addColorStop(.55, '#0c1412c8'); g.addColorStop(1, '#0c1412'); x.fillStyle = g; x.fillRect(0, h * .7, w, h * .3); x.fillStyle = col; x.fillRect(0, 0, 9, h); if (a.district && !a.kills) { box(x, w - 66, 12, 54, 42, 10, '#0c1412d8'); text(x, String(a.district), w - 39, 34, 32, C.bone, 'center', 800, NARROW); }
    B.top(a).forEach(([gr, v], i) => { box(x, 18, 14 + i * 48, 42, 42, 10, '#0c1412d8'); icon(x, gr[0], 39, 35 + i * 48, 30, v > .62 ? col : C.dim); }); const o = oddsText(a.odds || 20); text(x, o, w - 16, h - 42, 76, C.bone, 'right', 800, NARROW); const ow = x.measureText(o).width; if (a.trend) icon(x, a.trend > 0 ? 'up' : 'down', w - 40 - ow, h - 42, 34, a.trend > 0 ? C.moss : C.blood); text(x, a.short || a.name.split(' ')[0], 20, h - 26, 30, C.bone, 'left', 700, FONT, w - ow - 84);
    if (a.kills) { box(x, w - 74, 12, 62, 42, 10, '#0c1412d8'); icon(x, 'skull', w - 54, 33, 28, C.blood); text(x, String(a.kills), w - 22, 34, 30, C.bone, 'right', 800, NARROW); } if (a.spotted || a.exposed > G.time) { box(x, w - 58, 60, 46, 42, 10, '#0c1412d8'); icon(x, 'eye', w - 35, 81, 32, C.amber); } x.restore(); if (a.isPlayer) { box(x, 5, 5, w - 10, h - 10, 12, null, C.bone, 7); }
  }
  const laid = () => G.state === 'play' ? G.show?.producers?.offers?.table : null, keyOf = m => { const b = laid(); return count(m) + '|' + (G.state === 'play' && m.clock > 0 ? m.clock / 60 | 0 : -1) + (b ? '|' + b.place + ((b.opens || b.left) / 10 | 0) + !b.opens : ''); };
  function head() { const m = G.match || {}; headKey = keyOf(m); c.fillStyle = C.ink; c.fillRect(0, 0, W, HEAD); text(c, 'Survivor Trials', 22, 34, 40, C.bone, 'left', 800); icon(c, 'person', W - 130, 32, 42, C.bone); text(c, String(count(m)), W - 98, 34, 48, C.bone, 'left', 800, NARROW); if (G.state === 'play' && m.clock > 0) { icon(c, 'clock', W / 2 - 74, 32, 38, C.dim); text(c, mmss(m.clock - m.clock % 60), W / 2 - 42, 34, 42, C.bone, 'left', 800, NARROW); } const b = laid(); if (b) { const col = b.opens ? C.amber : C.blood; icon(c, 'food', W / 2 + 130, 32, 40, col); text(c, `${b.place}: ${b.opens ? 'opens in' : 'burns in'} ${mmss(Math.ceil((b.opens || b.left) / 10) * 10)}`, W / 2 + 162, 34, 38, col, 'left', 700, FONT, 600); } }
  const sig = a => [oddsText(a.odds || 20), a.trend, known(a), a.kills | 0, a.spotted || a.exposed > G.time ? 1 : 0, a.isPlayer | 0, a.finish | 0].join();
  B.sort = () => { order = Array(COUNT).fill(null); const L = [...G.match?.actors || []]; for (const a of L) { const s = slot(a); if (s >= 0 && !order[s]) order[s] = a; } for (let i = 0; i < COUNT; i++) order[cell[i]] ||= { ...ROSTER[i], odds: 20, alive: !G.match?.actors?.length }; };
  B.redraw = () => { job = null; B.sort(); c.fillStyle = C.ink; c.fillRect(0, 0, W, H); head(); order.forEach((a, i) => { c.save(); c.translate(i % COLS * TW, HEAD + (i / COLS | 0) * TH); tile(c, a, TW, TH); c.restore(); keys[i] = sig(a); pics[i] = portrait(G, a); }); tex.mipmapsAutoUpdate = true; tex.needsUpdate = true; all = B.busy = B.behind = false; B.full++; };
  /** Repaint everything, tile by tile. */
  B.invalidate = () => { all = B.behind = true; };
  /** Call often, and every frame while `busy`. A tile takes three calls: the face, the words, and sending it off. */
  B.update = () => {
    if (all) { all = false; job = null; B.sort(); keys.fill(null); headKey = null; } B.busy = true; // the count of people left and the clock go as a strip
    const m = G.match || {}, hk = keyOf(m); if (hk !== headKey) { head(); tex.mipmapsAutoUpdate = true; hx.drawImage(cv, 0, 0, W, HEAD, 0, 0, W, HEAD); hPatch.needsUpdate = true; try { G.renderer.copyTextureToTexture(hPatch, tex, null, dst.set(0, H - HEAD)); } catch { tex.needsUpdate = true; } return; }
    if (job && !job.words) { job.words = true; words(t, job.a, TW, TH); return; }
    if (job) { const i = job.i, x = i % COLS * TW, y = HEAD + (i / COLS | 0) * TH; job = null; c.drawImage(tc, x, y); tex.mipmapsAutoUpdate = B.patches % 4 === 3 || !order.some((o, j) => o && sig(o) !== keys[j]); /* the small copies are remade with every fourth tile and the last */ patch.needsUpdate = true; try { G.renderer.copyTextureToTexture(patch, tex, null, dst.set(x, H - y - TH)); } catch { tex.needsUpdate = true; } B.patches++; return; }
    for (let n = 0; n < COUNT; n++) { const i = next = (next + 1) % COUNT, a = order[i]; if (!a) continue; const k = sig(a); if (k === keys[i] && pics[i] === portrait(G, a)) continue; keys[i] = k; pics[i] = portrait(G, a); t.clearRect(0, 0, TW, TH); face(t, a, TW, TH); job = { i, a }; return; } B.busy = B.behind = false; };
  return B;
}
