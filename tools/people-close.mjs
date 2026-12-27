// node tools/people-close.mjs <out folder> [how many=6] [face,zoom,body] [first=0] : contestants up close in the forest, one picture each: the face at talking distance, the eyes, and the whole body.
// They stand with hands on hips, arms folded and arms down in turn.
import fs from 'fs'; import path from 'path'; process.env.CHROME ||= '/opt/pw-browsers/chromium';
const { open } = await import('./show-lib.mjs'), out = path.resolve(process.argv[2] || 'shots/close'), count = +(process.argv[3] || 6), only = process.argv[4]?.split(','), first = +(process.argv[5] || 0); fs.mkdirSync(out, { recursive: true });
// where the camera stands, to the side and in front, and how wide it sees
const VIEWS = { face: { x: .35, z: .75, fov: 30, steps: 50 }, zoom: { x: .12, z: .5, fov: 26, steps: 20 }, body: { x: 1.1, z: 1.9, fov: 45, steps: 20 } };
const g = await open({ stubs: [], w: 900, h: 900, query: 'quality=high&arena=flood&seed=21' });
await g.js(`document.getElementById('intro').hidden = true; G.match.start({ pick: 'crewe', seed: 21, quick: true }); for (let n = 0; G.match.locked && n++ < 900;) G.step(.1); for (let k = 0; k < 80 && (G.bodies.pending || 0); k++) await new Promise(r => setTimeout(r, 200));
  window.V = G.THREE.Vector3; window.cam = new G.THREE.PerspectiveCamera(40, 1, .05, 400); const u = G.bodies.update; G.bodies.update = function (dt) { const k = G.camera; G.camera = cam; try { u.call(this, dt); } finally { G.camera = k; } };
  // the flattest open spot, the same one every time
  let q = 7, best = 9; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 3000; i++) { const x = rnd() * 180 - 90, z = rnd() * 150 - 60, h = G.world.height(x, z); let w = 0; for (let k = 0; k < 24; k++) { const X = x + Math.cos(k) * (.5 + k * .18), Z = z + Math.sin(k) * (.5 + k * .18), y = G.world.height(X, Z); w += Math.abs(y - h); if ((G.water?.depth?.(X, y, Z) || 0) > 0 || G.world.collide(new V(X, y, Z), .6, 1.8) || G.world.ground(X, y + 8, Z) > y + .25) w = 99; } if (w < best) { best = w; window.S = { x, z }; } }`);
for (let i = 0; i < count; i++) {
  await g.js(`window.B?.root.removeFromParent(); const r = G.rivals.list[${i * 3 + first}]; window.B = G.bodies.create({ ...r.looks, id: r.id, name: r.name }); G.scene.add(B.root); B.pose('idle'); B.way = { ...B.way, idle: ['idle_hips', 'idle_folded', 'idle_neutral'][${i % 3}], every: 99, off: 0 };`);
  for (const [k, v] of Object.entries(VIEWS)) { if (only && !only.includes(k)) continue;
    const o = await g.js(`const y0 = G.world.height(S.x, S.z), near = ${k !== 'body'}; B.root.position.set(S.x, y0, S.z); B.root.updateMatrixWorld(true); cam.fov = ${v.fov}; cam.updateProjectionMatrix();
      for (let n = 0; n < ${v.steps}; n++) { const hd = B.parts.head.matrix.elements[13] || 1.5; cam.position.set(S.x + ${v.x}, y0 + (near ? hd + .08 : 1.6), S.z - ${v.z}); cam.lookAt(S.x, y0 + (near ? hd + .06 : .95), S.z); cam.updateMatrixWorld(true); B.look = near ? cam.position.clone() : null; G.step(1 / 30); if (n % 10 === 0) await new Promise(r => setTimeout(r, 60)); }
      for (let n = 0; n < 50 && (G.bodies.pending || 0); n++) await new Promise(r => setTimeout(r, 100)); G.settings.body = false; G.rig.visible = false; for (const o of G.scene.children) if (o.userData?.panel) o.visible = false; G.renderer.render(G.scene, cam); return { img: G.canvas.toDataURL('image/jpeg', .9) };`);
    fs.writeFileSync(path.join(out, k + i + '.jpg'), Buffer.from(o.img.split(',')[1], 'base64')); } }
if (g.log.length) console.log([...new Set(g.log)].slice(0, 5).join('\n')); await g.close();
