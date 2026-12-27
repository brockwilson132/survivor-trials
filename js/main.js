// Starts the game, loads each system and runs the frame. See docs/CONTRACT.md.
import { create as createWarm } from './warm.js';
import * as THREE from 'three';
import { create as createInput } from './input.js';
import { create as createDays } from './days.js';
import { create as createArena } from './arena.js';
import { create as createUniform } from './uniform.js';
import { create as createSave } from './save.js';
import { createBuild } from './build.js';
import { registerParts } from './save-parts.js';
import { loadLand, loadSky, loadLeaves } from './look-land.js';
const $ = i => document.getElementById(i), canvas = $('c'), params = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, 1, .05, 600), rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const L = {}, events = { on(n, f) { (L[n] ||= []).push(f); return () => { L[n] = L[n].filter(x => x !== f); }; }, emit(n, d = {}) { for (const f of L[n] || []) try { f(d); } catch (e) { console.error('event ' + n, e); } } };
let seed = 1; const rng = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const G = { THREE, renderer, scene, camera, rig, canvas, params, events, rng, time: 0, dt: 0, paused: false, state: 'menu', settings: { snapTurn: true, vignette: true, seated: false, gore: 1, volume: .9, difficulty: 1, height: 0, quality: 'low' }, tmp: { v: new THREE.Vector3(), s: new THREE.Vector3() }, seed: v => { seed = v | 0; } };
try { Object.assign(G.settings, JSON.parse(localStorage.getItem('survivortrials.settings') || '{}')); } catch {}
G.saveSettings = () => { try { localStorage.setItem('survivortrials.settings', JSON.stringify(G.settings)); } catch {} };
G.seed.now = () => seed;
G.input = createInput(G); G.save = createSave(G); G.days = createDays(G); G.arena = createArena(G); G.uniform = createUniform(G); G.build = createBuild(G);
// Order matters: later systems may read earlier ones in init(); everything may talk through events.
export const ORDER = ['audio', 'world', 'water', 'frost', 'weather', 'fx', 'fireballs', 'look', 'items', 'bodies', 'player', 'combat', 'survival', 'eruption', 'creatures', 'clock', 'rivals', 'show', 'match', 'spar', 'ui'];
const only = params.get('only')?.split(','), wants = n => !only || only.includes(n);
// The bar on the title page (index.html). The parts are fetched side by side, and the page gets a moment to draw between the long ones.
const boot = window.boot || { at() {}, done(f) { for (const k in f) $(k).onclick = f[k]; } }; let drawn = performance.now(); const at = async k => { boot.at(k); if (performance.now() - drawn > 60) { await new Promise(r => setTimeout(r)); drawn = performance.now(); } };
const parts = Object.fromEntries(ORDER.filter(wants).map(n => [n, import(`./${n}.js`)])); let got = 0; for (const n in parts) parts[n].then(() => boot.at(.05 + .25 * ++got / ORDER.length), () => {});
await Promise.all([loadLand(renderer), loadSky(renderer), loadLeaves()]); await at(.35); const live = [['days', G.days], ['arena', G.arena], ['uniform', G.uniform]];
for (const n of ORDER) { if (!wants(n)) continue; let m; try { m = await parts[n]; } catch (e) { if (!/fetch|import|404|resolve/i.test(e.message)) throw e; console.warn('no system yet: ' + n); continue; } G[n] = m.create(G); live.push([n, G[n]]); await at(.35 + .25 * (ORDER.indexOf(n) + 1) / ORDER.length); }
registerParts(G); live.push(['save', G.save], ['warm', createWarm(G)]);
for (const [i, [, s]] of live.entries()) { await s.init?.(); await at(.6 + .2 * (i + 1) / live.length); }
G.reset = (sd = Date.now()) => { G.matchSeed = sd | 0; G.seed(sd); G.time = 0; for (const [, s] of live) s.reset?.(sd); };
G.reset(+(params.get('seed') || 7));
// Draw everything once behind the title, map and hall, with and without shadows, so nothing compiles or uploads in the middle of a match.
const warm = () => {
  const sun = G.weather?.sun, cast = sun?.castShadow, was = [], extra = []; try {
    const r = G.rivals?.list?.[0], b = r && G.bodies?.create?.({ ...r.looks, id: r.id, name: r.name }); if (b && !b.root.parent) { scene.add(b.root); extra.push(b.root); } const own = G.bodies?.shades?.(); if (own) { scene.add(own); extra.push(own); } const it = G.items?.mesh?.('machete'); if (it) { scene.add(it); extra.push(it); }
    scene.traverse(o => { if (o.isLight) return; was.push(o, o.visible, o.frustumCulled); o.visible = true; o.frustumCulled = false; }); for (const on of sun ? [true, false] : [false]) { if (sun) { sun.castShadow = on; renderer.shadowMap.needsUpdate = on; } renderer.render(scene, camera); }
  } catch (e) { console.warn('warm', e.message); } finally { for (let i = 0; i < was.length; i += 3) { was[i].visible = was[i + 1]; was[i].frustumCulled = was[i + 2]; } for (const o of extra) o.removeFromParent(); if (sun) sun.castShadow = cast; renderer.shadowMap.needsUpdate = true; } };
await at(.85); if (!params.has('still')) { await new Promise(r => setTimeout(r, 60)); /* the bar moves on before the longest wait */ warm(); await at(.97); G.look?.warm?.(); }
const cost = G.cost = {};
G.step = dt => { G.dt = dt; G.input.update(dt); if (!G.paused) G.time += dt; for (const [n, s] of live) if (s.update && (!G.paused || s.always)) { const t = performance.now(); s.update(dt); cost[n] = (cost[n] || 0) * .95 + (performance.now() - t) * .05; } };
G.draw = () => renderer.render(scene, camera);
const size = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();
// Sharper edges in the headset while there is time to spare. 1 is the softest and cheapest; any run of late frames goes back toward it, and it then stays there for a minute.
const fov = { v: .5, n: 0, late: 0, wait: 6 }, sharp = s => { if (!renderer.xr.isPresenting || s > .25) return; fov.n += s; if (s > .021) fov.late++; if (fov.n < 2) return; fov.wait -= fov.n; const v = fov.late > 5 ? Math.min(1, fov.v + .25) : fov.late || fov.wait > 0 ? fov.v : Math.max(.25, fov.v - .25); if (fov.late > 5) fov.wait = 60; else if (v < fov.v) fov.wait = 12; if (v !== fov.v) renderer.xr.setFoveation(fov.v = v); fov.n = fov.late = 0; };
let last = 0; if (!params.has('still')) renderer.setAnimationLoop(t => { const raw = (t - last) / 1000 || 0, dt = Math.min(.05, raw); last = t; sharp(raw); G.step(dt); G.draw(); });
const begin = spar => { $('intro').hidden = true; G.audio?.unlock?.(); events.emit('start', { xr: G.input.xr, spar: spar === true }); };
const enter = async spar => { try { G.audio?.unlock?.(); const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor', 'layers', 'hand-tracking'] }); await renderer.xr.setSession(s); renderer.xr.setFoveation(fov.v); try { await s.updateTargetFrameRate?.(72); } catch {} begin(spar); s.addEventListener('end', () => { size(); $('intro').hidden = false; events.emit('leave'); }); s.addEventListener('visibilitychange', () => { if (s.visibilityState === 'visible') G.audio?.unlock?.(); else events.emit('leave'); }); /* headset off or system menu up: pause */ } catch (e) { $('err').textContent = 'VR did not start: ' + e.message; } };
// Fight practice opens in the headset where there is one.
window.G = G; window.ready = true; boot.done({ vr: () => enter(), play: () => begin(), spar: () => boot.vr ? enter(true) : begin(true) });
