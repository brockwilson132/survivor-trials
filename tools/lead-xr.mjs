// node tools/lead-xr.mjs : emulated Quest 3 with every system, straight into a match
import { quiet } from './quiet.mjs';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const req = createRequire(import.meta.url); let pw; for (const p of ['playwright', 'playwright-core', '/tmp/pw/node_modules/playwright-core']) try { pw = req(p); break; } catch {}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), T = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0); await new Promise(r => srv.once('listening', r));
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await quiet(await b.newPage({ viewport: { width: 640, height: 400 } }));
p.on('console', m => m.type() === 'error' && !/GPU|404/i.test(m.text()) && console.log('[error]', m.text().slice(0, 500))); p.on('pageerror', e => console.log('[pageerror]', (e.stack || e.message).slice(0, 500)));
await p.addInitScript({ path: path.join(root, 'tools/iwer.min.js') }); await p.addInitScript(() => { const D = window.xrd = new IWER.XRDevice(IWER.metaQuest3); D.installRuntime({ forceInstall: true }); D.stereoEnabled = true; });
await p.goto(`http://127.0.0.1:${srv.address().port}/?seed=5`); await p.waitForFunction('window.ready', null, { timeout: 120000 }); await p.waitForTimeout(500);
const r = await p.evaluate(async () => {
  const D = window.xrd, out = { errs: [] }, wait = ms => new Promise(r => setTimeout(r, ms)), V = G.THREE.Vector3; const ce = console.error; console.error = (...a) => { out.errs.push(a.map(String).join(' ').slice(0, 300)); ce(...a); };
  document.getElementById('vr').click(); await wait(4000); out.xr = G.input.xr; out.tracked = [G.input.hands.left.tracked, G.input.hands.right.tracked]; out.menu = G.state;
  G.match.start({ quick: true, seed: 5 }); G.renderer.setAnimationLoop(null); const t0 = performance.now(); for (let i = 0; i < 1200; i++) G.step(1 / 30); out.msPerStep = +((performance.now() - t0) / 1200).toFixed(2);
  out.phase = G.match.phase; out.state = G.state; out.alive = G.match.alive; out.pos = G.player.actor.pos.toArray().map(v => +v.toFixed(1)); out.nan = G.match.actors.filter(a => !isFinite(a.pos.x + a.pos.y + a.pos.z)).map(a => a.name); out.cost = Object.fromEntries(Object.entries(G.cost).map(([k, v]) => [k, +v.toFixed(2)])); return out; });
console.log(JSON.stringify(r)); await b.close(); srv.close();
