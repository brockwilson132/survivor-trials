// What it is like to hit somebody: what the weapon meets under the blow (plate, leather, cloth, flesh, bone), how far it goes in, how it drags or springs back,
// what the hand feels and what is heard. Harm is not decided here (combat.js, W.judge); contact with the body is held by combat-contact.js.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const PLACE = p => p === 'head' ? 'head' : /^(chest|belly)$/.test(p) ? 'chest' : /^(arm|hand)/.test(p) ? 'arms' : /^(leg|foot)/.test(p) ? 'legs' : null, PLATE = /^(helmet|vest|bracers|greaves)$/, limb = p => p.replace(/[LR]$/, '');
// Metres of flesh over the bone, and how far a point can go where it misses the bone.
const BONE = { head: .006, neck: .05, chest: .028, belly: .15, arm: .035, hand: .008, leg: .045, foot: .008 }, THROUGH = { head: .05, neck: .11, chest: .22, belly: .28, arm: .11, hand: .05, leg: .15, foot: .06 };
// The hand: when (seconds), how hard, how long (ms). Plate rings, bone cracks, flesh swallows it.
const BUZZ = { plate: [[0, 1, 14], [.03, .55, 14], [.06, .32, 14], [.09, .18, 20]], bone: [[0, 1, 22], [.045, .35, 25]], leather: [[0, .7, 40], [.05, .22, 30]], flesh: [[0, .62, 45], [.05, .4, 55], [.11, .22, 60]] };

export function createTouch(G) {
  const DULL = /^(mace|club|paddle|torch|stick|rock|hatchet|throwaxe|fellingaxe)$/ /* pushed forward they shove, they do not stab */, queue = [], W = { last: null, queue }, n = V(), r = V(), u = V(), q = new THREE.Quaternion(), rnd = Math.random, play = (id, o) => G.audio?.play?.(id, o);
  /** What is worn over a part: 'plate', 'leather' or null. A coat is only cloth. */
  W.cover = (a, part) => { const w = a?.worn?.[PLACE(part)]; return w && w.hp > 0 && G.items?.defs?.[w.id]?.guard ? PLATE.test(w.id) ? 'plate' : 'leather' : null; };
  /** cover: what was over it before the blow, through: the share of the blow that got past it. Returns what stopped the weapon and how deep it goes. */
  W.meet = (a, part, kind, amount, sh, cover, through = 1, far = 9) => {
    if (kind === 'pierce' && DULL.test(sh?.id)) kind = 'blunt'; const p = limb(part), e = cl(amount * through), m = sh?.mass ?? .4, flesh = BONE[p] ?? .06, narrow = sh?.id === 'trident' ? .3 : .65; let on = 'flesh', depth, max = 0;
    if (kind === 'pierce') { const missed = flesh > .02 && rnd() < narrow; max = Math.min(far, missed || flesh > .02 && !/^(arm|leg)$/.test(p) ? THROUGH[p] ?? .2 : flesh + .012); depth = .025 + .17 * e; if (!missed && depth > flesh + .012) { depth = flesh + .012; on = 'bone'; } /* a push takes it past the rib, see hard */ depth = Math.min(depth, max); }
    else if (kind === 'cut') { depth = .010 + .085 * e * (1 + .3 * cl(m - .5, 0, 2)); if (depth > flesh && e > .1) { on = 'bone'; depth = flesh + (e > .6 ? .012 + .02 * cl(m / 2.4) : .002); /* a heavy head splits it, a light blade stops there */ } }
    else { depth = .004 + .016 * e; if (e > .04 && flesh < .02 || e > .3 && p === 'chest' || e > .45 && p !== 'belly') on = 'bone'; }
    if (cover === 'plate' && through < .75) { on = 'plate'; depth = kind === 'blunt' ? .004 : Math.min(depth, .012 + .05 * e); max = depth; } else if (cover && through < .8 && e < .4) { on = 'leather'; depth = Math.min(depth, .02); max = Math.max(depth, Math.min(max, .05)); }
    const bounce = on === 'plate' ? kind === 'blunt' ? .42 : kind === 'cut' ? .30 : .16 : on === 'bone' ? kind === 'blunt' ? .22 : kind === 'cut' ? e > .6 ? 0 : .12 : .04 : on === 'leather' ? .12 : kind === 'blunt' ? p === 'belly' ? 0 : .08 : 0;
    return { a, part, p, kind, on, cover, depth, max: Math.max(max, depth), bounce, e, m, id: sh?.id, edged: !!sh?.edges, t: G.time };
  };
  /** Heard by everybody near. Heavy things land lower and longer than light ones. */
  W.sound = (M, pos) => {
    const { on, kind, e, m, p } = M, g = .55 + .6 * e, rate = cl(1.18 - .16 * m, .78, 1.2), S = (id, k = 1, o) => play(id, { pos, gain: g * k, rate, ...o });
    if (on === 'plate') { S(kind === 'blunt' ? 'plate_dent' : kind === 'cut' ? 'plate_skate' : 'plate_point'); if (kind === 'blunt' && e > .2) S('blunt', .5, { delay: .01 }); return; }
    if (on === 'leather') { S('leather'); if (kind !== 'blunt') S('rip', .35); return; }
    const clothed = !/^(head|neck|hand)$/.test(p) && !M.a?.isCreature;
    if (kind === 'cut') { if (clothed) S('rip', .4); if (on === 'bone' && e > .55) S(m > .9 ? 'cleave' : 'bone_chip'); else S(on === 'bone' ? 'bone_chip' : 'cut', on === 'bone' ? .7 : 1); if (on === 'bone') S('cut', .6); }
    else if (kind === 'pierce') { if (clothed) S('rip', .25); S(M.depth > .10 ? 'stab_deep' : 'pierce'); if (on === 'bone') S('bone_chip', .6); }
    else if (on === 'bone') { S(e > .38 ? 'bone' : 'bone_knock'); if (e > .38) S('blunt', .6); } else S('blunt', p === 'belly' ? 1.1 : .9);
  };
  /** For blows that nobody has described yet, such as those of rivals. */
  W.heard = ({ target, by, part = 'chest', kind, amount = .3, point }) => { if (kind !== 'cut' && kind !== 'pierce' && kind !== 'blunt' || !target) return false; const L = W.last; if (L && L.a === target && L.t === G.time) return true; const c = target.isCreature ? null : W.cover(target, part), it = by?.held?.right; W.sound(W.meet(target, part, kind, amount, it ? { mass: it.def?.mass ?? .5, id: it.id, edges: 1 } : { mass: .3 }, c, c === 'plate' ? .4 : c ? .7 : 1), point || target.pos); return true; };
  /** The hand that holds it, and the other one if it is on the shaft. */
  W.buzz = (side, M) => { const H = G.player.hands.H, o = side === 'left' ? 'right' : 'left', k = .42 + .58 * cl(M.e * 1.3), long = .8 + .3 * cl(M.m, 0, 2.4); for (const [t, a, ms] of BUZZ[M.on]) { queue.push({ side, t, k: cl(a * k), ms: ms * long }); if (H[o].support === side) queue.push({ side: o, t, k: cl(a * k * .7), ms: ms * long }); } };
  /** The weapon springs back off what it could not get into. dir: the way it was going. */
  W.bounce = (side, h, point, dir, speed, k) => { if (!(k > .02) || !h.item) return; G.rig.getWorldQuaternion(q).invert(); n.copy(dir).negate().applyQuaternion(q); r.subVectors(point, h.wp).applyQuaternion(q); const v = Math.min(9, speed) * k; h.v.addScaledVector(n, v * .45); u.crossVectors(r, n).multiplyScalar(v * .9 / Math.max(.05, r.lengthSq())); h.w.add(u.clampLength(0, 11)); h.soft = Math.max(h.soft || 0, cl(.2 + k)); };
  W.update = dt => { for (let i = queue.length - 1; i >= 0; i--) { const b = queue[i]; if ((b.t -= dt) > 0) continue; G.input.hands[b.side].pulse(b.k, b.ms); queue.splice(i, 1); } };
  W.reset = () => { queue.length = 0; W.last = null; };
  return W;
}
