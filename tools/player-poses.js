// pose sheet, run through tools/shot.mjs
const T = G.THREE, m = await import('/js/player-handmesh.js'); const t0 = performance.now();
G.scene.background = new T.Color(0x6a7a72); const s = new T.DirectionalLight(0xfff0d8, 2.6); s.position.set(-2, 3, 3); G.scene.add(s, new T.HemisphereLight(0xcfe0e0, 0x4a4a38, 1.6));
G.input.script = (I) => { G.camera.position.set(0, 0, .92); G.camera.rotation.set(0, 0, 0); }; G.camera.fov = 42; G.camera.updateProjectionMatrix();
const list = [['open'], ['relax'], ['grip', .012], ['grip', .02], ['fist'], ['hook'], ['pinch'], ['hold']]; const e = new T.Vector3();
list.forEach((p, i) => { for (const v of [0, 1]) { const h = m.makeHand(false); h.colours(0xc08e6c, 0x4c5a52); h.pose(p[0] === 'grip' ? m.gripPose(p[1]) : m.POSES[p[0]], 1); if (window.BLOOD) h.U.uBlood.value = i / 8;
  const g = new T.Group(); g.add(h.root); G.scene.add(g); g.position.set(-.5 + (i % 4) * .33, (i < 4 ? .2 : -.17) - v * .17, 0); g.rotation.set(v ? Math.PI / 2 - .3 : Math.PI / 2, v ? 1.9 : -1.1, 0, 'YXZ'); if (p[0] === 'grip') { const c = new T.Mesh(new T.CylinderGeometry(p[1], p[1], .26, 16), new T.MeshStandardMaterial({ color: 0x5a3d22 })); c.rotation.x = Math.PI / 2; g.add(c); }
  g.updateMatrixWorld(true); h.forearm(g.localToWorld(e.set(.03, .35, .06))); } });
return [m.handGeometry().geo.index.count / 3, performance.now() - t0];
