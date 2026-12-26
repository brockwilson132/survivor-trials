// The betting board: twenty faces with the odds on the picture. One texture, shared by the hall, the dam and the towers.
// During a match a single tile is repainted at a time and only that patch is sent to the GPU.
import * as THREE from 'three';
import { ROSTER, AREAS } from './rivals-roster.js';
import { C, AREA_COL, icon, text, box, portrait, oddsText, mmss, NARROW, FONT } from './ui-draw.js';
import { GROUPS, groupSkill } from './ui-menu.js';
import { shown } from './show-odds.js';
const W = 1920, H = 1024, HEAD = 64, TW = Math.floor(W / 5), TH = (H - HEAD) / 4;
export function createBoard(G) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const tc = document.createElement('canvas'); tc.width = TW; tc.height = TH; const t = tc.getContext('2d'), patch = new THREE.CanvasTexture(tc); patch.colorSpace = THREE.SRGBColorSpace; patch.generateMipmaps = false; const dst = new THREE.Vector2(), hc = document.createElement('canvas'); hc.width = W; hc.height = HEAD; const hx = hc.getContext('2d'), hPatch = new THREE.CanvasTexture(hc); hPatch.colorSpace = THREE.SRGBColorSpace; hPatch.generateMipmaps = false;
  const keys = Array(20).fill(''), B = { texture: tex, full: 0, patches: 0 }; let order = [], next = 0, headKey = '', all = true;
  const cell = ROSTER.map(r => { const col = Object.keys(AREAS).indexOf(r.area); return AREAS[r.area].trades.indexOf(r.trade) * 5 + col; }), slot = a => { const i = ROSTER.findIndex(r => r.id === (a.rosterId || a.id) || r.trade === a.trade); return i < 0 ? -1 : cell[i]; }; // one column per skill area
  B.top = a => { const f = { ...a, skill: null }, s = {}; for (const g of GROUPS) for (const k of g[2]) s[k] = shown(a, k); return GROUPS.map(g => [g, groupSkill(s, g)]).sort((x, y) => y[1] - x[1]).slice(0, 3); };
  function tile(x, a, w, h) {
    const dead = a.alive === false, col = AREA_COL[a.area]; x.save(); box(x, 0, 0, w, h, 0, C.ink); x.beginPath(); x.roundRect(5, 5, w - 10, h - 10, 12); x.clip(); x.fillStyle = '#33443e'; x.fillRect(0, 0, w, h); const im = portrait(G, a), iw = h * 1.02; x.drawImage(im, 0, 0, 6, im.height, 0, 2, w / 2, iw); x.drawImage(im, im.width - 6, 0, 6, im.height, w / 2, 2, w / 2, iw); x.drawImage(im, 0, 0, im.width, im.height, (w - iw) / 2 + 14, 2, iw, iw);
    if (dead) { x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#0c1412a8'; x.fillRect(0, 0, w, h); x.strokeStyle = C.blood; x.lineWidth = 11; x.beginPath(); x.moveTo(-10, h + 8); x.lineTo(w + 10, -8); x.stroke(); box(x, 16, 16, 74, 74, 14, C.blood); icon(x, 'skull', 53, 53, 52, C.ink); box(x, 0, h - 56, w, 56, 0, '#0c1412'); text(x, a.short || a.name.split(' ')[0], 20, h - 27, 30, C.dim, 'left', 700, FONT, w - 120); if (a.finish) text(x, String(a.finish), w - 18, h - 27, 46, C.blood, 'right', 800, NARROW); x.restore(); if (a.isPlayer) box(x, 5, 5, w - 10, h - 10, 12, null, C.bone, 7); return; }
    const g = x.createLinearGradient(0, h * .5, 0, h); g.addColorStop(0, '#0c141200'); g.addColorStop(.5, '#0c1412dd'); g.addColorStop(1, '#0c1412'); x.fillStyle = g; x.fillRect(0, h * .5, w, h * .5); x.fillStyle = col; x.fillRect(0, 0, 9, h);
    B.top(a).forEach(([gr, v], i) => { box(x, 18, 14 + i * 48, 42, 42, 10, '#0c1412d8'); icon(x, gr[0], 39, 35 + i * 48, 30, v > .62 ? col : C.dim); }); const o = oddsText(a.odds || 20); text(x, o, w - 16, h - 42, 76, C.bone, 'right', 800, NARROW); const ow = x.measureText(o).width; if (a.trend) icon(x, a.trend > 0 ? 'up' : 'down', w - 40 - ow, h - 42, 34, a.trend > 0 ? C.moss : C.blood); text(x, a.short || a.name.split(' ')[0], 20, h - 26, 30, C.bone, 'left', 700, FONT, w - ow - 84);
    if (a.kills) { box(x, w - 74, 12, 62, 42, 10, '#0c1412d8'); icon(x, 'skull', w - 54, 33, 28, C.blood); text(x, String(a.kills), w - 22, 34, 30, C.bone, 'right', 800, NARROW); } if (a.spotted) { box(x, w - 58, 60, 46, 42, 10, '#0c1412d8'); icon(x, 'eye', w - 35, 81, 32, C.amber); } x.restore(); if (a.isPlayer) { box(x, 5, 5, w - 10, h - 10, 12, null, C.bone, 7); }
  }
  function head() { const m = G.match || {}; headKey = (m.alive ?? 20) + '|' + (G.state === 'play' && m.clock > 0 ? m.clock / 60 | 0 : -1); c.fillStyle = C.ink; c.fillRect(0, 0, W, HEAD); text(c, 'Survivor Trials', 22, 34, 40, C.bone, 'left', 800); icon(c, 'person', W - 130, 32, 42, C.bone); text(c, String(m.alive ?? 20), W - 98, 34, 48, C.bone, 'left', 800, NARROW); if (G.state === 'play' && m.clock > 0) { icon(c, 'clock', W / 2 - 74, 32, 38, C.dim); text(c, mmss(m.clock - m.clock % 60), W / 2 - 42, 34, 42, C.bone, 'left', 800, NARROW); } }
  const sig = a => [oddsText(a.odds || 20), a.trend, a.alive !== false, a.kills | 0, a.spotted | 0, a.isPlayer | 0, a.finish | 0].join();
  B.sort = () => { order = Array(20).fill(null); const L = [...G.match?.actors || []]; for (const a of L) { const s = slot(a); if (s >= 0 && !order[s]) order[s] = a; } for (let i = 0; i < 20; i++) order[cell[i]] ||= { ...ROSTER[i], odds: 20 }; };
  B.redraw = () => { B.sort(); c.fillStyle = C.ink; c.fillRect(0, 0, W, H); head(); order.forEach((a, i) => { c.save(); c.translate(i % 5 * TW, HEAD + (i / 5 | 0) * TH); tile(c, a, TW, TH); c.restore(); keys[i] = sig(a); }); tex.needsUpdate = true; all = false; B.full++; };
  B.invalidate = () => { all = true; };
  /** Call often; it does at most one tile of work. */
  B.update = live => {
    if (all) return B.redraw(); // the count of people left and the clock, sent as a strip
    const m = G.match || {}, hk = (m.alive ?? 20) + '|' + (G.state === 'play' && m.clock > 0 ? m.clock / 60 | 0 : -1); if (live && hk !== headKey) { head(); hx.drawImage(cv, 0, 0, W, HEAD, 0, 0, W, HEAD); hPatch.needsUpdate = true; try { G.renderer.copyTextureToTexture(hPatch, tex, null, dst.set(0, H - HEAD)); } catch { tex.needsUpdate = true; } return; }
    for (let n = 0; n < 20; n++) { const i = next = (next + 1) % 20, a = order[i]; if (!a) continue; const k = sig(a); if (k === keys[i]) continue; keys[i] = k; t.clearRect(0, 0, TW, TH); tile(t, a, TW, TH); const x = i % 5 * TW, y = HEAD + (i / 5 | 0) * TH; c.drawImage(tc, x, y); if (!live) { tex.needsUpdate = true; continue; } patch.needsUpdate = true; try { G.renderer.copyTextureToTexture(patch, tex, null, dst.set(x, H - y - TH)); } catch { tex.needsUpdate = true; } B.patches++; return; } };
  return B;
}
