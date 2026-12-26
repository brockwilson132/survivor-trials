// node tools/lead-meet.mjs : emulated Quest 3. Headset off, controller loss, second match, knock-down, death and win order, carried-over state.
import { quiet } from './quiet.mjs';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const req = createRequire(import.meta.url); let pw; for (const p of ['playwright', 'playwright-core', '/tmp/pw/node_modules/playwright-core']) try { pw = req(p); break; } catch {}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), T = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0); await new Promise(r => srv.once('listening', r));
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await quiet(await b.newPage({ viewport: { width: 640, height: 400 } }));
p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU|404/i.test(m.text()) && console.log('[' + m.type() + ']', m.text().slice(0, 400))); p.on('pageerror', e => console.log('[pageerror]', (e.stack || e.message).slice(0, 500)));
await p.addInitScript({ path: path.join(root, 'tools/iwer.min.js') }); await p.addInitScript(() => { const D = window.xrd = new IWER.XRDevice(IWER.metaQuest3); D.installRuntime({ forceInstall: true }); D.stereoEnabled = true; });
const t0 = Date.now(); await p.goto(`http://127.0.0.1:${srv.address().port}/?seed=5`); await p.waitForFunction('window.ready', null, { timeout: 120000 }); console.log('load', Date.now() - t0);
const r = await p.evaluate(async () => {
  const D = window.xrd, out = {}, wait = ms => new Promise(r => setTimeout(r, ms)), V = G.THREE.Vector3, run = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) G.step(dt); }; out.programs = G.renderer.info.programs.length;
  document.getElementById('vr').click(); await wait(2500); out.xr = G.input.xr; out.menu = G.ui.menu.screen; G.renderer.setAnimationLoop(null); const me = G.player.actor;
  G.match.start({ quick: true, seed: 5 }); run(30); out.doorsClosedInCount = G.world.doors.open === 0; run(15 * 30); out.phase = G.match.phase; out.doorsOpen = G.world.doors.open; out.programsPlay = G.renderer.info.programs.length;
  me.down = 0; G.combat.knock(me, .5); run(60); out.down = me.down;
  D.updateVisibilityState?.('hidden'); await wait(50); out.pausedWhenOff = G.paused; D.updateVisibilityState?.('visible'); await wait(50); out.sheet = G.ui.menu.screen; G.ui.menu.resume();
  const h = G.input.hands.right; G.player.equip('machete', 'right'); h.down.squeeze = true; const gp = h.gp; h.gp = null; run(10); out.keptWithoutController = !!me.held.right; h.gp = gp; run(3);
  me.inv = { ration: 1 }; me.drowned = .9; me.health.lastBy = G.rivals.list[0]; G.time = 900; G.combat.blades.S.right.wall = 900; G.match.start({ quick: true, seed: 6 }); out.second = { drowned: me.drowned, by: me.health.lastBy, wall: G.combat.blades.S.right.wall, inv: { ...me.inv }, held: me.held.right };
  run(16 * 30); for (const x of G.rivals.list.slice(1)) G.combat.kill(x, 'cut', null); const l = G.rivals.list[0]; out.alive2 = G.match.alive; G.combat.kill(l, 'cut', me); G.combat.kill(me, 'cut', l); out.lastTwo = [G.state, me.alive, G.match.result?.place, G.match.result?.won]; run(180); out.results = G.ui.menu.screen;
  G.match.start({ quick: true, seed: 7 }); run(16 * 30); for (const x of G.rivals.list.slice(1)) G.combat.kill(x, 'cut', null); G.combat.kill(me, 'blood loss', G.rivals.list[0]); G.combat.kill(G.rivals.list[0], 'cut', me); out.bothDie = [G.state, G.match.result?.place, G.match.result?.causeText]; run(30); G.match.toMenu(); run(10); out.end = [G.state, G.ui.menu.screen, me.alive];
  return out; }).catch(e => ({ fail: e.stack.slice(0, 700) }));
console.log(JSON.stringify(r)); await b.close(); srv.close();
