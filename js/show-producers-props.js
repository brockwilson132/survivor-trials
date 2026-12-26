// What the Organizers leave in the forest: a laid table, a lamp on a crate, and the column of light over either. Built when first needed, taken away on reset.
import * as THREE from 'three';
import { bx, cy, merge } from './ui-geo.js';
import { Panel, C, box, text, FONT } from './ui-draw.js';
export const TOP = .78, CRATE = .42;
export function createProps(G) {
  const glow = { k: { value: .7 } }; let set = null, on = null, beam = null, plate = null, solid = null, t = 0; const m = new THREE.Matrix4();
  const wood = 0x5b4632, dark = 0x2a211a, cloth = 0xb9b2a2, red = 0x7d2318, tin = 0x7d8583;
  function build() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), leg = (x, z) => bx(.09, TOP - .06, .09, x, (TOP - .06) / 2, z, dark), plateAt = (x, z) => cy(.13, .10, .02, x, TOP + .012, z, tin, 14);
    const table = merge([bx(2.4, .06, .9, 0, TOP - .03, 0, wood), leg(-1.08, -.36), leg(1.08, -.36), leg(-1.08, .36), leg(1.08, .36), bx(2.1, .05, .05, 0, .25, 0, dark), bx(.62, .012, .96, 0, TOP + .006, 0, red), bx(.62, .26, .012, 0, TOP - .12, .474, red), bx(.62, .26, .012, 0, TOP - .12, -.474, red), bx(1.6, .05, .26, 0, .44, .86, wood), bx(.07, .42, .22, -.66, .21, .86, dark), bx(.07, .42, .22, .66, .21, .86, dark), plateAt(-.8, .24), plateAt(-.8, -.24), plateAt(.8, .24), plateAt(.8, -.24), cy(.012, .012, 2.1, -1.14, 1.05, -.4, dark, 6), cy(.012, .012, 2.1, 1.14, 1.05, -.4, dark, 6), bx(2.3, .012, .012, 0, 2.08, -.4, dark), bx(.16, .20, .16, 0, 1.96, -.4, 0xffb35c)]);
    const crate = merge([bx(.62, CRATE, .46, 0, CRATE / 2, 0, wood), bx(.66, .05, .06, 0, CRATE - .06, .21, dark), bx(.66, .05, .06, 0, CRATE - .06, -.21, dark), bx(.36, .008, .47, 0, CRATE + .004, 0, cloth), cy(.012, .012, .9, .27, CRATE + .45, -.19, dark, 6), bx(.12, .16, .12, .27, CRATE + .92, -.19, 0xffb35c)]);
    const g = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).translate(0, .5, 0);
    set = { table: new THREE.Mesh(table, mat), crate: new THREE.Mesh(crate, mat), mat }; beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      // brightest down the middle, nothing at the edges, so it is light in the air and not a wall
      vertexShader: 'varying float h; varying vec3 n, e; void main() { h = position.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * vec3(position.x, 0., position.z); e = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float k; varying float h; varying vec3 n, e; void main() { float m = abs(dot(normalize(n.xz), normalize(e.xz))); gl_FragColor = vec4(vec3(.6, .24, .11) * k * mix(.16, 1., smoothstep(6., 65., length(e))) * m * m * m * (1. - h) * (1. - h), 1.); }' })); beam.renderOrder = 6; beam.frustumCulled = false;
    plate = new Panel(G, .32, .104, 368, (c2, w, h) => { box(c2, 2, 2, w - 4, h - 4, 10, C.bone, C.ink, 5); text(c2, plate.name || '', w / 2, h / 2 + 3, 66, C.ink, 'center', 800, FONT, w - 40); }, { interactive: false, order: 0 }); for (const k of ['table', 'crate']) { set[k].visible = false; set[k].receiveShadow = true; G.scene.add(set[k]); } beam.visible = false; G.scene.add(beam);
  }
  const off = () => { if (solid) { solid.on = false; for (const c of G.world?.solids?.cells || []) { const i = c.indexOf(solid); if (i >= 0) c.splice(i, 1); } solid = null; } };
  const X = { get on() { return on; }, get solid() { return solid; },
    /** Puts 'table' or 'crate' down. name goes on the card at the player's place. */
    put(kind, pos, yaw, name) { if (!set) build(); X.hide(); on = kind; const o = set[kind]; o.position.copy(pos); o.rotation.y = yaw; o.visible = true; const tb = kind === 'table'; X.at(tb ? 0 : .27, tb ? -.4 : -.19, beam.position).y = pos.y + (tb ? 2.1 : CRATE + 1.02); /* it starts at the lamp, clear of what lies underneath */ beam.visible = true; t = 0; beam.scale.set(tb ? .8 : .16, tb ? 46 : 7, tb ? .8 : .16); if (tb && name) { plate.name = name; X.at(0, .38, plate.mesh.position).y += .055; plate.mesh.rotation.set(-.32, yaw, 0, 'YXZ'); plate.show().redraw(); plate.update(); }
      const hy = (tb ? TOP : CRATE) / 2; m.makeRotationY(yaw).setPosition(pos.x, pos.y + hy, pos.z); solid = G.world?.solids?.box?.(m, tb ? 1.2 : .31, hy, tb ? .45 : .23, { kind: 'wood', walk: true, climb: false }) || null; },
    /** A point on top of what is standing: along and across it, in metres. */
    at(x, z, out = new THREE.Vector3()) { const o = set[on]; return out.set(x, on === 'table' ? TOP : CRATE, z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, o.rotation.y).add(o.position); },
    light(v) { if (beam) beam.visible = v; },
    update(dt) { if (!on || !beam.visible) return; t += dt; glow.k.value = (2.2 - .9 * (G.weather?.dark ?? 0)) * (.62 + .18 * Math.sin(t * 2.1)); },
    hide() { if (!on) return; set[on].visible = false; beam.visible = false; plate.show(false); on = null; off(); },
    clear() { off(); on = null; if (!set) return; set.table.removeFromParent(); set.crate.removeFromParent(); beam.removeFromParent(); set.table.geometry.dispose(); set.crate.geometry.dispose(); set.mat.dispose(); beam.geometry.dispose(); beam.material.dispose(); plate.dispose(); set = beam = plate = null; } };
  return X;
}
