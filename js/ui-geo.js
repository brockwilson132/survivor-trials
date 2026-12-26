// Small geometry helper: joins shapes, each with its own flat colour, into one mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/merge';
export const merge = list => { const g = mergeGeometries(list.map(x => { const y = x.index ? x.toNonIndexed() : x; y.deleteAttribute('uv'); return y; })); g.computeVertexNormals(); return g; };
const col = new THREE.Color();
/** tint(geometry, 0xrrggbb): stores the colour per vertex so many materials become one. */
export const tint = (g, hex) => { col.setHex(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const bx = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => tint(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), c);
export const cy = (r1, r2, h, x, y, z, c, n = 12, rx = 0, rz = 0) => tint(new THREE.CylinderGeometry(r1, r2, h, n).rotateX(rx).rotateZ(rz).translate(x, y, z), c);
