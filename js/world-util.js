// Small shared maths with no page or renderer in it, so the map worker can use it too.
export const L = { BARK: 0, MOSS: 1, FLOOR: 2, MUD: 3, CONCRETE: 4, PLANK: 5, STEEL: 6, ROCK: 7, MASONRY: 8, BARK2: 9, ROPE: 10, PANEL: 11, GLOSS: 20, SATIN: 21, BRUSH: 22, WEAVE: 23, GOLD: 24 };
export const mulberry = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
export const fbm = (x, z, o = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += noise(x, z) * a; t += a; a *= .5; x = x * 2.03 + 17; z = z * 2.03 + 9; } return s / t; };
