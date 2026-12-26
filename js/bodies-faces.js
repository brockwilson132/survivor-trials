// What makes each face its own. Values run -1..1 round an ordinary adult face; anything left out is 0.
// w face width, l face length, j jaw width, js square jaw corner, c chin width, cp chin forward, cb cheekbone, cf cheek fullness, nl nose length, nw nose width, nh bridge hump, nt tip up,
// np nose forward, br brow ridge, bt brow thickness, ba brow arch, by brow height, es eye size, ex eye spacing, et outer corner up, hd heavy upper lid, lf lips, mw mouth width, ag weathering beyond their years.
const T = {
  wielgosz: { w: .3, l: 0, j: .15, js: .35, c: -.1, cp: .1, cb: .6, cf: 0, nl: -.2, nw: .1, nh: .3, nt: .1, np: .1, br: -.2, bt: .1, ba: .3, by: .1, es: .3, ex: .3, et: 0, hd: .2, lf: .2, mw: .4 },
  mabuza: { w: -.2, l: .4, j: -.2, js: .2, c: -.4, cp: .2, cb: 1, cf: -.5, nl: -.2, nw: .5, nh: -.5, nt: .3, np: -.3, br: -.3, bt: -.2, ba: .7, by: .4, es: .7, ex: .5, et: .6, hd: .1, lf: .9, mw: .4 },
  monteiro: { w: .5, l: -.4, j: 0, js: -.2, c: -.1, cp: -.1, cb: .3, cf: .4, nl: .5, nw: .2, nh: .8, nt: -.4, np: .5, br: -.2, bt: .7, ba: .4, by: 0, es: .5, ex: -.3, et: -.3, hd: .4, lf: .6, mw: 0 },
  kowalchuk: { w: .2, l: .1, j: -.1, js: -.2, c: -.2, cp: -.1, cb: .9, cf: -.2, nl: -.3, nw: 0, nh: -.4, nt: .8, np: -.1, br: -.2, bt: -.6, ba: 0, by: .2, es: 0, ex: .4, et: .2, hd: .5, lf: -.4, mw: .3 },
  haddou: { w: -.4, l: .3, j: -.3, js: -.1, c: -.3, cp: .1, cb: .5, cf: -.2, nl: .6, nw: -.2, nh: .4, nt: -.3, np: .5, br: 0, bt: .7, ba: .6, by: .1, es: .5, ex: -.1, et: .4, hd: -.2, lf: .5, mw: .1 },
  quarrington: { w: -.4, l: .4, j: -.1, js: .2, c: -.4, cp: .3, cb: .7, cf: -.7, nl: .1, nw: -.4, nh: .1, nt: .4, np: .2, br: 0, bt: -.2, ba: .5, by: 0, es: 0, ex: .2, et: .2, hd: .2, lf: .1, mw: .4, ag: .2 },
  boudreaux: { w: 0, l: .7, j: .1, js: .4, c: -.2, cp: .4, cb: .6, cf: -.5, nl: .3, nw: -.2, nh: .1, nt: .2, np: .3, br: -.1, bt: .1, ba: .5, by: .2, es: .2, ex: -.1, et: -.2, hd: .2, lf: .1, mw: .9 },
  petkova: { w: 0, l: .4, j: 0, js: .3, c: -.4, cp: .2, cb: 1, cf: -.7, nl: .3, nw: -.5, nh: .2, nt: 0, np: .2, br: -.1, bt: 0, ba: .1, by: -.2, es: .3, ex: 0, et: .8, hd: .2, lf: .2, mw: -.1 },
  ochoa: { w: .3, l: 0, j: .1, js: .2, c: 0, cp: .1, cb: .6, cf: .1, nl: -.3, nw: .4, nh: -.1, nt: .1, np: -.1, br: -.1, bt: .8, ba: .4, by: .1, es: .5, ex: .1, et: .3, hd: 0, lf: .8, mw: .7 },
  crewe: { w: -.8, l: .1, j: -.7, js: -.5, c: -.6, cp: -.2, cb: .6, cf: -.6, nl: .1, nw: -.7, nh: -.2, nt: .3, np: .1, br: -.2, bt: 0, ba: .1, by: .1, es: .7, ex: -.4, et: .1, hd: .3, lf: -.3, mw: -.6 },
  achterberg: { w: -.6, l: .9, j: -.3, js: .1, c: -.2, cp: .4, cb: .5, cf: -.9, nl: .9, nw: -.4, nh: .8, nt: -.4, np: .8, br: .5, bt: -.4, ba: .1, by: -.1, es: -.2, ex: -.4, et: -.2, hd: .5, lf: -.7, mw: 0, ag: .3 },
  brandvold: { w: .7, l: 0, j: .5, js: .3, c: .5, cp: 0, cb: -.3, cf: .7, nl: -.1, nw: .6, nh: -.2, nt: .2, np: .2, br: .6, bt: .5, ba: -.6, by: -.5, es: -.6, ex: .1, et: -.5, hd: .7, lf: -.5, mw: .1, ag: .4 },
  varghese: { w: -.1, l: .4, j: 0, js: .2, c: 0, cp: .1, cb: .2, cf: -.1, nl: .6, nw: .3, nh: .4, nt: -.5, np: .6, br: .2, bt: 1, ba: .3, by: -.1, es: .5, ex: -.3, et: -.1, hd: .3, lf: .6, mw: .2 },
  zabaleta: { w: 0, l: .1, j: .3, js: .5, c: -.1, cp: .5, cb: -.2, cf: -.2, nl: .2, nw: 0, nh: -.4, nt: .1, np: .3, br: .3, bt: .6, ba: -.2, by: -.2, es: .1, ex: .3, et: .1, hd: 0, lf: .4, mw: .3 },
  whitlock: { w: .4, l: .3, j: .6, js: .6, c: .4, cp: .3, cb: .4, cf: -.1, nl: 0, nw: .9, nh: -.2, nt: -.1, np: .1, br: .7, bt: .3, ba: -.3, by: -.1, es: 0, ex: .5, et: .2, hd: .3, lf: .9, mw: .8 },
  truong: { w: .6, l: -.3, j: .2, js: .4, c: .1, cp: -.2, cb: .9, cf: -.3, nl: -.4, nw: .5, nh: -.8, nt: .1, np: -.7, br: -.3, bt: -.5, ba: -.1, by: .4, es: -.4, ex: .5, et: .5, hd: 1, lf: .1, mw: .2, ag: .5 },
  solvang: { w: .3, l: .8, j: .5, js: .7, c: .5, cp: .4, cb: .3, cf: -.4, nl: .7, nw: .4, nh: .2, nt: -.5, np: .6, br: .8, bt: .9, ba: -.4, by: -.4, es: -.5, ex: 0, et: -.6, hd: .9, lf: -.8, mw: .3, ag: .4 },
  quispe: { w: .8, l: -.1, j: .4, js: .1, c: .2, cp: -.1, cb: .8, cf: .3, nl: .4, nw: .5, nh: .9, nt: -.7, np: .4, br: .2, bt: .2, ba: .2, by: 0, es: -.3, ex: 0, et: .3, hd: .6, lf: .3, mw: .4, ag: .3 },
  asare: { w: .1, l: -.2, j: -.1, js: -.3, c: .1, cp: -.1, cb: .3, cf: .5, nl: -.3, nw: .8, nh: -.6, nt: .2, np: -.2, br: -.1, bt: 0, ba: .5, by: .4, es: .5, ex: .3, et: -.1, hd: .1, lf: .8, mw: .3 },
  rademaker: { w: .1, l: .4, j: 0, js: -.2, c: -.1, cp: -.5, cb: -.3, cf: .5, nl: .1, nw: .1, nh: 0, nt: .3, np: .5, br: 0, bt: -.2, ba: .8, by: .5, es: .1, ex: -.1, et: -.7, hd: .6, lf: -.2, mw: .7, ag: .2 },
  gilchrist: { w: -.2, l: .6, j: .4, js: .7, c: .1, cp: .3, cb: .7, cf: -.8, nl: .1, nw: -.1, nh: -.1, nt: .3, np: .2, br: .4, bt: -.3, ba: -.3, by: 0, es: -.1, ex: .2, et: -.3, hd: .3, lf: -.4, mw: .6, ag: .2 },
  arroyo: { w: .2, l: -.5, j: -.3, js: -.3, c: -.3, cp: -.1, cb: .4, cf: .5, nl: -.3, nw: .2, nh: -.2, nt: .4, np: 0, br: -.4, bt: .4, ba: .2, by: .3, es: .8, ex: .3, et: -.1, hd: -.1, lf: .5, mw: .2 },
  murata: { w: -.3, l: .2, j: -.3, js: 0, c: -.2, cp: -.1, cb: .6, cf: -.4, nl: .2, nw: .1, nh: -.5, nt: 0, np: -.4, br: -.2, bt: .1, ba: -.4, by: .3, es: -.2, ex: .3, et: .6, hd: .7, lf: .3, mw: -.3 },
  tesfaye: { w: -.3, l: .6, j: .1, js: .3, c: -.1, cp: .2, cb: .9, cf: -.6, nl: .7, nw: .1, nh: .3, nt: -.2, np: .5, br: .1, bt: .5, ba: .6, by: .3, es: .6, ex: .2, et: .3, hd: .1, lf: .6, mw: .5 },
};
/** The face choices of the character builder. */
const OWN = {
  fine: { w: -.8, l: .3, j: -.8, js: -.5, c: -.7, cp: 0, cb: .5, cf: -.2, nl: -.3, nw: -.7, nh: -.2, nt: .5, np: 0, br: -.3, bt: -.5, ba: .5, by: .3, es: .6, ex: 0, et: .2, hd: 0, lf: .1, mw: -.4 },
  even: { w: 0, l: 0, j: 0, js: .1, c: 0, cp: .1, cb: .2, cf: .1, nl: 0, nw: 0, nh: 0, nt: 0, np: 0, br: 0, bt: .2, ba: .1, by: 0, es: .2, ex: .1, et: 0, hd: .1, lf: .3, mw: .1 },
  sharp: { w: -.3, l: .8, j: -.1, js: .8, c: -.4, cp: .7, cb: 1, cf: -.8, nl: .7, nw: -.4, nh: .7, nt: -.3, np: .7, br: .4, bt: .3, ba: .7, by: -.3, es: -.1, ex: -.3, et: .6, hd: .3, lf: -.4, mw: .3 },
  broad: { w: 1, l: -.4, j: .9, js: .7, c: .8, cp: 0, cb: .2, cf: .8, nl: -.1, nw: .9, nh: -.4, nt: .1, np: -.2, br: .3, bt: .6, ba: -.4, by: -.1, es: -.3, ex: .6, et: -.2, hd: .4, lf: .6, mw: .8 }
};
const KEYS = ['w', 'l', 'j', 'js', 'c', 'cp', 'cb', 'cf', 'nl', 'nw', 'nh', 'nt', 'np', 'br', 'bt', 'ba', 'by', 'es', 'ex', 'et', 'hd', 'lf', 'mw'];
/** The twenty-four are 18 to 23: grown faces, but with slimmer jaws, lighter lids and softer bone than the numbers above were first drawn for. */
const young = o => { o.ag = 0; o.hd *= .5; o.cf = Math.min(.15, o.cf * .5 - .05); o.js *= .9; o.br *= .85; o.lf = Math.min(1, o.lf + .1); o.by += .1; };
/** Face numbers for a person: written ones for the roster, otherwise spread evenly from the random source r and any jaw, nose, cheek given. */
export function faceOf(id, r, given = {}, dark = 0) { const o = {}; for (const k of KEYS) { const v = (r() + r()) - 1; o[k] = Math.sign(v) * Math.abs(v) ** .7; } o.ag = 0; o.nw = Math.max(-1, Math.min(1, o.nw * .7 + dark * .4)); o.lf = Math.max(-1, Math.min(1, o.lf * .7 + dark * .4)); if (given.jaw !== undefined) o.j = (given.jaw - .5) * 2; if (given.nose !== undefined) o.nl = (given.nose - .5) * 2; if (given.cheek !== undefined) o.cb = (given.cheek - .5) * 2; const t = T[id] || OWN[given.kind]; if (t) { for (const k in o) o[k] = t[k] || 0; young(o); } return o; }
/** How somebody is put together, from how they grew up: shoulders and ribcage, hips, waist, legs, -1.6..1.6. Only the look: strength in a fight is looks.muscle. */
export const BUILD = {
  rademaker: [-.4, .3, .9, .1], crewe: [-1, -.7, -.9, -.6], achterberg: [1.4, -.3, -.6, .5], mabuza: [1.1, .1, -.3, .9], murata: [-1, -.8, -.5, -.7], tesfaye: [.8, -.4, -.2, .2],
  truong: [.9, -.6, -.7, -.3], haddou: [1.2, -.6, -.9, .2], asare: [.2, .4, .8, .3], ochoa: [.3, .5, -.4, 1.1], whitlock: [1.3, -.2, .2, -.4], wielgosz: [1.4, .6, .7, .7],
  quispe: [.7, -.9, -.7, -.6], petkova: [-.3, .4, .1, .1], solvang: [1.5, .4, .5, .6], boudreaux: [1.3, .9, .5, 1.1], gilchrist: [.3, -1.1, -1.3, -1.1], arroyo: [-.8, 1, .6, .4],
  zabaleta: [-.9, -.8, -1, .5], monteiro: [.6, 1.3, .9, .8], varghese: [-.5, -.7, -.9, -.3], quarrington: [-1.3, -1.2, -1, -1.2], brandvold: [.5, .1, .4, .3], kowalchuk: [-.6, 1, .8, .2] };
