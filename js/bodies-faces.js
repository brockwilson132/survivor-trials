// What makes each face its own. Values run -1..1 round an ordinary adult face; anything left out is 0.
// w face width, l face length, j jaw width, js square jaw corner, c chin width, cp chin forward, cb cheekbone, cf cheek fullness, nl nose length, nw nose width, nh bridge hump, nt tip up,
// np nose forward, br brow ridge, bt brow thickness, ba brow arch, by brow height, es eye size, ex eye spacing, et outer corner up, hd heavy upper lid, lf lips, mw mouth width, ag weathering beyond their years.
const T = {
  wielgosz: { w: .7, l: -.2, j: .8, js: .8, c: .6, cp: .1, cb: -.1, cf: .3, nl: -.1, nw: .5, nh: .5, nt: -.1, np: .1, br: .3, bt: .1, ba: -.7, by: -.3, es: -.2, ex: .2, et: -.2, hd: .3, lf: -.4, mw: .3, ag: .2 },
  mabuza: { w: -.1, l: .3, j: .1, js: .4, c: -.1, cp: .3, cb: .9, cf: -.4, nl: 0, nw: .6, nh: -.5, nt: .3, np: -.3, br: .2, bt: -.3, ba: .4, by: .3, es: .3, ex: .5, et: .5, hd: .1, lf: .8, mw: .5, ag: .1 },
  monteiro: { w: .6, l: -.5, j: .3, js: 0, c: .3, cp: -.2, cb: .1, cf: .9, nl: .4, nw: .4, nh: .7, nt: -.6, np: .5, br: .1, bt: .6, ba: .1, by: -.2, es: -.2, ex: -.4, et: -.5, hd: .7, lf: .1, mw: -.1, ag: .3 },
  kowalchuk: { w: .3, l: .1, j: .1, js: -.2, c: .1, cp: -.1, cb: .7, cf: -.1, nl: .1, nw: .1, nh: -.3, nt: .5, np: -.2, br: .1, bt: -.9, ba: -.3, by: 0, es: -.5, ex: .3, et: -.4, hd: .8, lf: -.9, mw: .2, ag: .6 },
  haddou: { w: -.4, l: .3, j: -.3, js: -.1, c: -.3, cp: .1, cb: .5, cf: -.2, nl: .6, nw: -.2, nh: .4, nt: -.3, np: .5, br: 0, bt: .7, ba: .6, by: .1, es: .5, ex: -.1, et: .4, hd: -.2, lf: .5, mw: .1 },
  quarrington: { w: -.4, l: .4, j: -.1, js: .2, c: -.4, cp: .3, cb: .7, cf: -.7, nl: .1, nw: -.4, nh: .1, nt: .4, np: .2, br: 0, bt: -.2, ba: .5, by: 0, es: 0, ex: .2, et: .2, hd: .2, lf: .1, mw: .4, ag: .2 },
  boudreaux: { w: .2, l: .5, j: .5, js: .5, c: .2, cp: .7, cb: .3, cf: -.4, nl: .3, nw: -.1, nh: .1, nt: .1, np: .3, br: .2, bt: .1, ba: .3, by: -.1, es: -.1, ex: -.2, et: -.3, hd: .4, lf: -.3, mw: .8, ag: .5 },
  petkova: { w: .1, l: .4, j: .2, js: .3, c: -.2, cp: .2, cb: 1, cf: -.7, nl: .3, nw: -.5, nh: .2, nt: 0, np: .2, br: .1, bt: -.1, ba: -.2, by: -.4, es: -.1, ex: 0, et: .6, hd: .3, lf: 0, mw: -.2 },
  ochoa: { w: .5, l: 0, j: .5, js: .3, c: .4, cp: .1, cb: .5, cf: .2, nl: -.2, nw: .5, nh: -.1, nt: .1, np: -.1, br: .2, bt: .8, ba: .2, by: 0, es: .1, ex: .1, et: .2, hd: 0, lf: .6, mw: .6 },
  crewe: { w: -.8, l: .1, j: -.7, js: -.6, c: -.7, cp: -.3, cb: .4, cf: -.6, nl: .1, nw: -.7, nh: -.2, nt: .2, np: .1, br: -.1, bt: -.2, ba: .1, by: .1, es: .1, ex: -.5, et: 0, hd: .5, lf: -.5, mw: -.6 },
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
};
const KEYS = ['w', 'l', 'j', 'js', 'c', 'cp', 'cb', 'cf', 'nl', 'nw', 'nh', 'nt', 'np', 'br', 'bt', 'ba', 'by', 'es', 'ex', 'et', 'hd', 'lf', 'mw'];
/** The twenty are 18 to 23: grown faces, but with slimmer jaws, lighter lids and softer bone than the numbers above were first drawn for. */
const young = o => { o.ag = 0; o.hd *= .45; o.cf = Math.min(.25, o.cf * .5 + .08); o.w *= .7; o.j = o.j * .6 - .15; o.js *= .55; o.c *= .7; o.nh *= .75; o.nl *= .85; o.br *= .7; o.lf = Math.min(1, o.lf + .15); o.by += .1; };
/** Face numbers for a person: written ones for the roster, otherwise spread evenly from the random source r and any jaw, nose, cheek given. */
export function faceOf(id, r, given = {}, dark = 0) { const o = {}; for (const k of KEYS) { const v = (r() + r()) - 1; o[k] = Math.sign(v) * Math.abs(v) ** .7; } o.ag = 0; o.nw = Math.max(-1, Math.min(1, o.nw * .7 + dark * .4)); o.lf = Math.max(-1, Math.min(1, o.lf * .7 + dark * .4)); if (given.jaw !== undefined) o.j = (given.jaw - .5) * 2; if (given.nose !== undefined) o.nl = (given.nose - .5) * 2; if (given.cheek !== undefined) o.cb = (given.cheek - .5) * 2; const t = T[id]; if (t) { for (const k in o) o[k] = t[k] || 0; young(o); } return o; }
