// Looking after your own body, so that it can be found out and done with two controllers.
//   wants(w, id)      would this thing help this wound? id may be 'strip': a strip torn off your own clothes, always at hand
//   near(p, side, id) the wound nearest a hand that this thing helps: { w, cap, d }. The arm that reaches cannot treat itself
//   todo()            the wound to see to first and what to do for it: { w, name, do, how }
//   demo(...)         moving dots that show the hands what to do: round, along, against, apart
// One rule holds for every thing in the game: put it where it belongs and hold the trigger. The real motion works too, and is quicker.
import * as THREE from 'three';
import { is, idOf } from './survival-recipes.js';
import { LIMB, normalise } from './survival-vitals.js';
const V = () => new THREE.Vector3(), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, UP = new THREE.Vector3(0, 1, 0), WET = /cut|pierce|bite|leech/, N = 14;
export const PART = { head: 'head', neck: 'neck', chest: 'chest', belly: 'belly', armL: 'left arm', armR: 'right arm', handL: 'left hand', handR: 'right hand', legL: 'left leg', legR: 'right leg', footL: 'left foot', footR: 'right foot' };
export const STRIPS = 6, BLEEDS = .0004;
const limb = p => (p[0] === 'l' || p[0] === 'f' ? 'leg' : p[0] === 'a' || p.startsWith('hand') ? 'arm' : p) + (LIMB[p] ? p.slice(-1) : '');
export function createCare(G, S) {
  const me = () => G.player?.actor, a = V(), b = V(), c = V(), u = V(), w1 = V(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), one = V(); let toastT = -9, t = 0, on = 0, D = null;
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.0065, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf0b050, transparent: true, opacity: .9, depthTest: false, depthWrite: false }), N); dots.renderOrder = 59; dots.frustumCulled = false; dots.visible = false; G.scene.add(dots);
  const X = {
    wants(w, id) { if (!w || w.latched) return false; normalise(w); const wet = WET.test(w.kind) || w.flow > BLEEDS;
      if (id === 'strip') return w.dressed < .5 && (me()?.health?.strips || 0) < STRIPS && !(w.broken && !wet); if (is(id, 'tourniquet')) return !!LIMB[w.part] && w.tourniquet < .5 && w.flow > BLEEDS * 2; if (is(id, 'splint') || is(id, 'stick')) return !!w.broken && !w.splinted;
      if (is(id, 'suture')) return wet && !w.closed; if (is(id, 'antiseptic')) return (wet || w.kind === 'burn') && !w.clean; if (is(id, 'bandage')) return w.dressed < .8; if (is(id, 'cloth') || is(id, 'tape')) return w.dressed < .7; if (is(id, 'poultice')) return w.dressed < .5 || !w.clean && w.infection > 0; if (is(id, 'herb')) return w.kind !== 'blunt' && (w.dressed < .3 || w.infection > .1); return is(id, 'antivenom') ? (w.kind === 'venom' || w.kind === 'bite') && me()?.vitals?.venom > .02 : false; },
    near(p, side, id, max = .3) { const A = me(), L = G.player?.caps, mine = 'arm' + (side === 'left' ? 'L' : 'R'); let r = null, bs = Infinity; if (!A || !L) return null;
      for (const w of A.health.wounds) { const on = limb(w.part); if (on === mine || !(id ? X.wants(w, id) : !w.latched && normalise(w).flow > BLEEDS / 2)) continue; for (const k of L) if (limb(k.part) === on) { c.subVectors(k.b, k.a); const f = clamp(b.subVectors(p, k.a).dot(c) / (c.lengthSq() || 1e-6)), d = b.copy(k.a).addScaledVector(c, f).distanceTo(p) - k.r, s = d - clamp(w.flow * 8, 0, .1) - (k.part === w.part ? .02 : 0); if (d < max && s < bs) { bs = s; r = { w, cap: k, d }; } } } return r; },
    /** The wound this thing is for, wherever the hand is. */
    first(id) { let r = null, s = 0; for (const w of me()?.health?.wounds || []) if (X.wants(w, id)) { const k = .01 + w.flow * 100 + (w.broken && !w.splinted ? .5 : 0) + w.severity * .2; if (k > s) { s = k; r = w; } } return r; },
    /** What to do with this thing in this hand: [line, warning], or null when nothing needs it. */
    use(id, side) { const w = X.first(id); if (!w) return null; if (limb(w.part) === 'arm' + (side === 'left' ? 'L' : 'R')) return ['Your ' + PART[w.part] + ' needs it: take it in the other hand']; return ['Hold it on your ' + PART[w.part] + ', trigger down']; },
    name(w) { const p = PART[w.part] || 'body'; return w.broken && !w.splinted ? `Broken ${p}` : w.bleeding > BLEEDS ? `Your ${p} is bleeding` : w.kind === 'blunt' ? LIMB[w.part] ? `Sprained ${p}` : `Bruised ${p}` : `Wounded ${p}`; },
    todo() { const A = me(); let w = null, s = 0; for (const x of A?.health?.wounds || []) { if (x.latched) continue; normalise(x); const k = x.bleeding > BLEEDS * 1.5 ? 1 + x.bleeding * 100 : x.broken && !x.splinted ? .8 : LIMB[x.part] && x.kind === 'blunt' && x.severity > .2 && x.dressed < .5 ? x.severity : 0; if (k > s) { s = k; w = x; } } if (!w) return null; const p = PART[w.part], it = 'your ' + p, name = X.name(w), tie = X.wants(w, 'strip');
      if (w.bleeding > BLEEDS * 1.5) return { w, name, do: tie ? 'Tie up your ' + p : 'Press your ' + p, how: tie ? `Put an empty hand on ${it} and hold the trigger. You tie a strip of your shirt round it.` : `Put an empty hand on ${it} and hold the grip until it stops.` };
      if (w.broken && !w.splinted) return { w, name, do: 'Splint your ' + p, how: `Take any stick, hold it on ${it} and hold the trigger.` }; return tie ? { w, name, do: 'Bind your ' + p, how: `Put an empty hand on ${it} and hold the trigger. Bound up it carries you better, and it heals.` } : null; },
    /** kind: wrap round a line, twist, scrape, strike, press. at: where, axis: along what, from: where the other hand is. */
    demo(kind, at, axis, from, r = .09) { on = .15; D ||= { at: V(), ax: V(), from: V() }; D.kind = kind; D.at.copy(at); D.ax.copy(axis).normalize(); D.from.copy(from || at); D.r = r; }, get showing() { return dots.visible ? D.kind : null; },
    reset() { dots.visible = false; on = 0; toastT = -9; },
    update(dt) { t += dt; const A = me(); if (A?.health) for (const w of A.health.wounds) if (w.eased) { w.eased = false; if (G.state === 'play') G.ui?.toast?.('The bleeding has stopped. The tourniquet is off', { icon: 'aid', col: '#93bd5c', seconds: 5 }); } if ((on -= dt) < 0 || !D) { dots.visible = false; return; }
      dots.visible = true; const ax = D.ax; u.copy(Math.abs(ax.y) > .8 ? a.set(1, 0, 0) : UP).addScaledVector(ax, -ax.dot(Math.abs(ax.y) > .8 ? a : UP)).normalize(); w1.crossVectors(ax, u);
      for (let i = 0; i < N; i++) { let k = 1; const f = i / N; if (D.kind === 'wrap') { const g = t * 4 - f * 3.6; b.copy(D.at).addScaledVector(u, Math.cos(g) * D.r).addScaledVector(w1, Math.sin(g) * D.r); k = 1.5 - f * 1.2; }
        else if (D.kind === 'twist') { const l = i % 2, j = (i >> 1) / (N / 2), g = (l ? 1 : -1) * ((t * 1.1) % 1 * 2.6 - j * 1.5); b.copy(l ? D.from : D.at).addScaledVector(u, Math.cos(g) * .075).addScaledVector(w1, Math.sin(g) * .075); k = 1.5 - j * 1.2; }
        else if (D.kind === 'scrape') { const g = (t * .9 - f * .4) % 1; b.copy(D.at).addScaledVector(ax, (Math.abs(((g + 1) % 1) * 2 - 1) - .5) * .28).addScaledVector(u, .05); k = 1.5 - f * 1.2; }
        else { const g = ((t * 1.3 - f * .35) % 1 + 1) % 1; if (D.kind === 'press' && i % 2) b.lerpVectors(D.at, D.from, g * .45); else b.lerpVectors(D.from, D.at, g * (D.kind === 'press' ? .45 : .9)); k = 1.4 - f; }
        dots.setMatrixAt(i, m4.compose(b, q.identity(), one.setScalar(Math.max(.2, k)))); } dots.instanceMatrix.needsUpdate = true; } };
  const mine = x => x && x === me() && G.state === 'play', tell = (text, icon, col, seconds = 6) => G.ui?.toast?.(text, { icon, col, seconds });
  G.events.on('wound', ({ actor, wound }) => { if (!mine(actor) || !LIMB[wound.part] || wound.kind !== 'blunt' || wound.severity < .15 || G.time - toastT < 4) return; toastT = G.time; const x = X.todo(); if (x && x.w === wound) tell(`${x.name}. ${x.do.startsWith('Splint') ? 'Hold a stick on it, trigger down' : 'Hand on it, trigger down'}`, 'aid', '#f0a636'); });
  G.events.on('treat', ({ actor, by, wound: w, item }) => { if (!mine(actor) || by !== actor || !w || !item || item === 'press') return; const id = idOf(item), p = PART[w.part]; G.input.hands.left.pulse(.6, 90); G.input.hands.right.pulse(.6, 90); tell(is(id, 'tourniquet') ? `Tourniquet on. Your ${p} stops bleeding` : is(id, 'splint') || is(id, 'stick') ? `Your ${p} is splinted. ` + (/^(leg|foot)/.test(w.part) ? 'You can walk on it' : 'You can use it') : is(id, 'suture') ? `Your ${p} is stitched up` : is(id, 'antiseptic') ? `Your ${p} is clean` : w.kind === 'blunt' ? `Your ${p} is bound. It will heal` : `Your ${p} is bandaged`, 'aid', '#93bd5c', 5); });
  return X;
}
