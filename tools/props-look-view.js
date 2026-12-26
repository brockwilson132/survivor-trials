// Studio for judging people, gear, props and animals. Sun, sky light and a horizon; times of day; arm's length and 3 m.
export async function studio(G) {
  const T = G.THREE, R = (await import('/js/rivals-roster.js')).ROSTER, scene = G.scene, base = new Set(scene.children), cam = G.camera;
  const LIGHT = { day: [[-3, 5, -4], 0xfff0d8, 3.2, 0xc4d8dc, 0x504a34, 1.75, 0x8b9992], dusk: [[-6, 1.4, -3], 0xff9a50, 2.9, 0x9e90a0, 0x57402f, 1.55, 0xa08a78], night: [[3, 5, 3], 0xa8c4f0, 1.05, 0x6080ad, 0x384045, 2.2, 0x243038], dawn: [[5, 1.8, -4], 0xffc480, 3, 0xb8b8bd, 0x544738, 1.6, 0xb4a894] };
  const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1), sun = new T.DirectionalLight(0xffffff, 3); scene.add(hemi, sun, sun.target); base.add(hemi); base.add(sun); base.add(sun.target); scene.background = new T.Color();
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ color: 0x4d4b40, roughness: 1 })); floor.rotation.x = -Math.PI / 2; scene.add(floor); base.add(floor);
  let shot = [0, 1.6, -2, 0, 1.4, 0, 40]; const old = G.input.script; void old;
  const V = { T, R, sun, hemi, floor, scene,
    light(k) { const l = LIGHT[k]; sun.position.set(...l[0]); sun.color.set(l[1]); sun.intensity = l[2]; hemi.color.set(l[3]); hemi.groundColor.set(l[4]); hemi.intensity = l[5]; scene.background.set(l[6]); },
    clear() { for (const o of [...scene.children]) if (!base.has(o)) o.removeFromParent(); floor.visible = true; V.light('day'); for (const b of [...(G.bodies?.list || [])]) b.dispose(); },
    look(x, y, z, tx, ty, tz, fov = 40) { shot = [x, y, z, tx, ty, tz, fov]; },
    frame() { cam.fov = shot[6]; cam.near = .02; cam.position.set(shot[0], shot[1], shot[2]); cam.lookAt(shot[3], shot[4], shot[5]); cam.updateProjectionMatrix(); G.rig.position.set(0, 0, 0); G.rig.updateMatrixWorld(true); },
    man(i, x, z, yaw = 0, lod = 0) { const b = G.bodies.create(typeof i === 'number' ? R[i] : i); b.want = () => lod; b.near = 0; b.setLod(lod); b.root.position.set(x, 0, z); b.root.rotation.y = yaw; scene.add(b.root); return b; },
    run(t) { V.frame(); for (let k = 0; k < t * 30; k++) G.step(1 / 30); V.frame(); },
    /** Heads at one height. */
    heads(ids, gap = .34, yaw = 0, z = 0, y = 1.6, lod = 0) { floor.visible = false; return ids.map((id, k) => { const b = V.man(id, (k - (ids.length - 1) / 2) * -gap, z, Array.isArray(yaw) ? yaw[k] : yaw, lod); b.root.position.y = y - b.S.O[1]; return b; }); },
    /** One item, in metres, at a point. rot is an Euler. */
    item(id, x, y, z, rot = [0, 0, 0], use = 0) { const o = G.items.mesh(id); if (use) o.material = G.items.material(use); o.position.set(x, y, z); o.rotation.set(...rot); scene.add(o); return o; },
    /** Items side-on, scaled to fit a cell. */
    sheet(ids, cols, yaw = .5, use = 0) { floor.visible = false; const rows = Math.ceil(ids.length / cols), c = 3.6 / cols; ids.forEach((id, i) => { const o = G.items.mesh(id), B = G.items.geometry(id).boundingBox, s = B.getSize(new T.Vector3()), k = c * 1.12 / Math.hypot(s.y, s.z, s.x * .5), p = new T.Group(); if (use) o.material = G.items.material(use); o.position.copy(B.getCenter(new T.Vector3())).negate(); const q = new T.Group(); q.add(o); q.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(1, 0, 0).applyAxisAngle(new T.Vector3(0, 0, 1), .75), new T.Vector3(0, -1, 0).applyAxisAngle(new T.Vector3(0, 0, 1), .75))); p.add(q); p.scale.setScalar(k); p.rotation.y = yaw; p.position.set(-((i % cols) - (cols - 1) / 2) * c, 1.5 + ((rows - 1) / 2 - (i / cols | 0)) * c * 1.02, 0); scene.add(p); }); V.look(0, 1.5, -3.4, 0, 1.5, 0, 38); },
    async props(list) { const { createProps } = await import('/js/survival-props.js'); const P = V.P ||= createProps(G); scene.add(P.mesh); for (const o of V.PL || []) P.remove(o); V.PL = list.map(([k, x, y, z, yaw = 0, s = 1]) => P.add(k, new T.Vector3(x, y, z), yaw, s)); return P; },
    async animals(list) { const { createRig, pose0 } = await import('/js/creatures-rig.js'); const Z = V.Z ||= createRig(G); Z.clear(); scene.add(Z.group); V.frame(); for (const [kind, x, y, z, yaw = 0, o = {}] of list) { const m = { kind, yaw, pos: new T.Vector3(x, y, z), phase: .2, speed: 0, bloody: 0, tone: 1, shadow: 1, fat: 0, seed: x * 3, ...o, p: { ...pose0(), ...o.p } }; Z.add(m); Z.advance(m, 0); } Z.render(1.3); return Z; },
  };
  V.light('day'); return V;
}
