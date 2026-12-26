// node tools/shot.mjs "<query>" out.jpg "<js run in page before the frame>"  : steps the game by hand and saves one frame, prints draw calls and triangles
import { quiet } from './quiet.mjs';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const req = createRequire(import.meta.url); let pw; for (const p of ['playwright', 'playwright-core', '/tmp/pw/node_modules/playwright-core']) try { pw = req(p); break; } catch {}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
await new Promise(r => srv.once('listening', r)); const [query = '', out = 'shots/out.jpg', js = ''] = process.argv.slice(2);
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await quiet(await b.newPage({ viewport: { width: 960, height: 600 } }));
p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log('[' + m.type() + ']', m.text())); p.on('pageerror', e => console.log('[pageerror]', e.stack || e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/?still=1&${query}`); await p.waitForFunction('window.ready', null, { timeout: 120000 }).catch(e => console.log(e.message));
const r = await p.evaluate(async js => { document.getElementById('intro').hidden = true; const v = await (new Function('G', `return (async()=>{${js}})()`))(G); G.step(1 / 72); G.draw(); const i = G.renderer.info.render; return { result: v, calls: i.calls, tris: i.triangles, cost: G.cost, img: G.canvas.toDataURL('image/jpeg', .85) }; }, js);
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.img.split(',')[1], 'base64')); delete r.img; console.log(JSON.stringify(r)); await b.close(); srv.close();
