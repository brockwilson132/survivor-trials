// Body simulation shared by the player and every rival: needs, wounds, infection, healing. No scene access, so it can be tested alone.
import { knowsWater, isLean, toughness } from './knacks.js';
export const PARTS = ['head', 'neck', 'chest', 'belly', 'armL', 'armR', 'handL', 'handR', 'legL', 'legR', 'footL', 'footR'];
export const LIMB = { armL: 1, armR: 1, handL: 1, handR: 1, legL: 1, legR: 1, footL: 1, footR: 1 };
// bleed is litres a second for the worst possible wound of that kind; clot is seconds for a middling one to stop by itself; infect scales infection speed.
export const KINDS = {
  cut: { bleed: .02, clot: 200, infect: .8, pain: .7 }, pierce: { bleed: .017, clot: 260, infect: 1.2, pain: .8 }, blunt: { bleed: .0016, clot: 160, mend: 6, infect: .05, pain: .8 },
  bite: { bleed: .013, clot: 220, infect: 1.9, pain: .9 }, burn: { bleed: .0004, clot: 60, infect: 1.4, pain: 1.1 }, cold: { bleed: 0, clot: 1, infect: .2, pain: .4 }, drown: { bleed: 0, clot: 1, infect: 0, pain: .2 }, leech: { bleed: .0016, clot: 240, infect: .5, pain: .05 }, venom: { bleed: .0008, clot: 200, infect: .6, pain: 1.2 },
};
const FLOW = { head: 1.1, neck: 2.6, chest: 1.3, belly: 1.15, armL: .8, armR: .8, handL: .5, handR: .5, legL: 1.35, legR: 1.35, footL: .45, footR: .45 };
export const BLOOD = { full: 5, weak: 3.6, out: 2.6, dead: 2.0 };
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, near = (v, to, k) => v + (to - v) * (1 - Math.exp(-k));
let uid = 0;
/** How fast this match makes people hungry. food 1 empties a full stomach in about half an hour of ordinary effort; starve is how long, in seconds, a body lasts on nothing. */
export const PACE = { food: 1, starve: 1080 };

/** Fills in anything another system left out. Safe to call every frame. */
export function ensure(a) {
  const v = a.vitals ||= {}, h = a.health ||= {};
  v.water ??= .92; v.food ??= .9; v.warmth ??= .85; v.stamina ??= 1; v.wet ??= 0; v.sleep ??= 1; v.sick ??= 0; v.venom ??= 0; v.daze ??= 0; v.painkiller ??= 0; v.antibiotic ??= 0; v.toxin ??= 0;
  h.blood ??= 5; h.parts ||= {}; h.wounds ||= []; a.skill ||= {}; a.inv ||= {}; a.held ||= { left: null, right: null }; a.padding ||= {};
  a.fx ||= { speed: 1, grip: { left: 1, right: 1 }, steady: 1, vision: 1, staminaMax: 1, pain: 0, limp: 0, crawl: false, shiver: 0, awake: true, fever: 0, hunger: 0 };
  return a;
}
/** A wound may arrive from any system with just part, kind and severity; this completes it once. */
export function normalise(w) {
  if (w.uid) return w; const k = KINDS[w.kind] ||= KINDS.cut, s = w.severity = clamp(w.severity ?? w.amount ?? .3);
  w.uid = ++uid; w.part ??= 'chest'; w.age = 0; w.max = s; w.flow = w.kind === 'blunt' && w.part !== 'head' ? 0 : k.bleed * s * s * (FLOW[w.part] || 1); /* a club or a fall bruises, sprains and breaks; only a scalp splits */ w.clean ??= false; w.infection ??= 0; w.dressed ??= 0; w.tourniquet ??= 0; w.closed ??= false;
  w.splinted ??= false; w.broken ??= w.kind === 'blunt' && s > .55 && !!LIMB[w.part]; w.pressed ??= 0; w.bleeding = w.flow; w.dirty ??= 1; w.healed = false; w.torn = 0; return w;
}
export function addWound(a, part, kind, severity, extra) { ensure(a); const w = normalise({ part, kind, severity, ...extra }); a.health.wounds.push(w); return w; }

/** env: { temp 0..1, rain, wind, inWater metres, cover 0..1, fire 0..1, sleeping, rest (1, or less over several days: sleep fills and wounds fester more slowly), exertion 0..1, clothing 0..1, wading, chill 0..1 in the killing cold, choke 0..1 in the smoke } */
export function stepVitals(a, dt, env) {
  ensure(a); const v = a.vitals, h = a.health, ws = h.wounds, ex = env.exertion || 0, swim = knowsWater(a), tough = toughness(a);
  // wetness and warmth
  const soak = clamp(env.inWater / 1.3); if (soak > v.wet) v.wet = near(v.wet, soak, dt / 1.5);
  v.wet = clamp(v.wet + (env.rain * (1 - env.cover) / 110 - (soak > .1 ? 0 : env.fire / 55 + (1 - env.rain) * (1 + env.wind) / 460)) * dt);
  const cloth = (env.clothing || .3) * (1 - v.wet * .7);
  let want = .34 + env.temp * .6 + cloth * .34 - v.wet * .2 - env.wind * .1 * (1 - env.cover) + ex * .1 + env.fire * .85 + (env.sleeping ? -.05 : 0) + (v.food - .5) * .08;
  if (soak > .35) want -= .62 * soak * (swim ? .5 : 1); if (env.chill > 0) want -= env.chill * (1.6 - (env.fire || 0) * .5); want = clamp(want, 0, 1);
  v.warmth = near(v.warmth, want, dt / (want > v.warmth ? 45 : (env.chill > 0 ? 75 - 45 * env.chill : soak > .35 ? (swim ? 330 : 170) : 300) / (a.fit?.chill ?? 1)));
  // infection drives fever
  let pain = 0, fever = 0, loss = 0, legL = 0, legR = 0, armL = 0, armR = 0; const sore = {};
  for (let i = ws.length - 1; i >= 0; i--) { const w = normalise(ws[i]), k = KINDS[w.kind]; w.age += dt; w.pressed = Math.max(0, w.pressed - dt);
    if (w.severity <= .02 && !w.broken) { w.healed = true; ws.splice(i, 1); continue; }
    // clotting: small wounds close alone, deep ones do not
    const s = w.max, clot = s > .72 && !w.dressed && !w.closed && !w.pressed && !w.tourniquet ? 0 : 1 / (k.clot * (.25 + s * 1.6)); w.flow *= Math.exp(-dt * clot * (1 + w.dressed * 6 + (w.pressed || w.tourniquet ? 3 : 0)));
    if (w.dressed && !w.closed && s > .6 && ex > .75) w.dressed = Math.max(0, w.dressed - dt * .004); // hard running loosens a dressing
    let f = w.flow * (1 - w.dressed * .82) * (w.pressed ? .22 : 1) * (1 - w.tourniquet * .97) * (w.closed ? .04 : 1) * (1 - .15 * tough) * (.75 + ex * .5) * (LIMB[w.part] && env.wading ? 1.1 : 1); if (f < 1e-5) f = 0; w.bleeding = f; loss += f;
    if (w.tourniquet > .5 && w.flow < .0006) { w.tourniquet = 0; w.eased = true; } // it has done its work: off it comes, before the limb suffers
    if (w.tourniquet > .5) { w.bound = (w.bound || 0) + dt; if (w.bound > 720) w.max = w.severity = Math.min(1, w.severity + dt * .0006); } else if (w.bound) w.bound = Math.max(0, w.bound - dt * 2);
    // infection starts after about three minutes in a dirty wound
    if (w.infection > 0 || w.age > 170 && !w.clean) { const g = v.antibiotic > 0 ? -1 / 110 : w.clean ? -1 / 420 : k.infect * (.35 + s * .75) * (1 + soak * .7) * (w.dressed ? .55 : 1) * w.dirty * (env.rest ?? 1) / 900; w.infection = clamp(w.infection + g * dt, 0, Math.min(1, w.max * 1.5 + k.infect * .15)); }
    fever = Math.max(fever, w.infection);
    if (f < .0004 && w.infection < .35) { const heal = (.00016 + .0002 * w.dressed + .0001 * (w.closed ? 1 : 0)) * (env.sleeping ? 2.5 : 1) * (.4 + .6 * Math.min(v.food, v.water)); w.severity = Math.max(w.broken ? .25 : 0, w.severity - heal * (w.broken ? 1 : k.mend || 1) * dt); }
    const p = w.severity * k.pain * (w.dressed ? w.kind === 'blunt' ? .6 : .75 : 1) * (w.splinted ? .45 : 1) + w.infection * .25; pain += p;
    const dis = p * (w.broken && !w.splinted ? 1.8 : 1) + (w.bound > 480 ? .25 : 0); sore[w.part] = (sore[w.part] || 0) + w.severity * (w.dressed || w.closed || w.splinted ? .3 : .7);
    if (w.part[0] === 'l' || w.part[0] === 'f') { if (w.part.endsWith('L')) legL += dis; else legR += dis; } else if (w.part.endsWith('L')) armL += dis; else if (w.part.endsWith('R') ) armR += dis; }
  // what a part can do comes back as far as its wounds allow: soon in a limb that has been seen to, slowly in the body
  for (const p in h.parts) { const top = clamp(1 - (sore[p] || 0), .1, 1), q = h.parts[p]; if (q < top) h.parts[p] = Math.min(top, q + dt * (LIMB[p] ? .004 : .0008) * (env.sleeping ? 2 : 1)); }
  h.blood -= loss * dt; h.bleeding = loss;
  // illness from dirty water arrives a few minutes later
  if (v.bug > 0) { v.bugIn -= dt; if (v.bugIn <= 0) { v.sick = Math.min(1, v.sick + v.bug); v.bug = 0; } }
  if (v.sick > 0) v.sick = Math.max(0, v.sick - dt / (v.antibiotic > 0 ? 60 : 800));
  if (v.venom > 0) { h.blood -= v.venom * .0011 * dt; v.venom = Math.max(0, v.venom - dt / 900); }
  v.antibiotic = Math.max(0, v.antibiotic - dt); v.painkiller = Math.max(0, v.painkiller - dt); v.daze = Math.max(0, v.daze - dt / 90);
  // needs
  const hot = clamp((v.warmth - .92) * 5), chill = clamp((.45 - v.warmth) * 2.4);
  const need = a.fit?.need ?? 1, spare = isLean(a) ? .88 : 1, hollow = a.weak?.kind === 'hungry'; if (v.venom > 0 && a.weak?.kind === 'venom') { h.blood -= v.venom * .0016 * dt; v.stamina = Math.min(v.stamina, 1 - v.venom * .7); } // endurance, see build.js
  v.water = clamp(v.water - dt * need * (env.sleeping ? .6 : 1) * (1 + ex * 1.1 + v.sick * 1.3 + fever * .8 + hot * .3 + (h.blood < 4 ? .25 : 0)) / 1620);
  v.food = clamp(v.food - dt * need * spare * (env.sleeping ? .6 : 1) * (1 + ex * .8 + chill * .4 + v.sick * .5) * PACE.food / 1950);
  v.sleep = clamp(v.sleep + dt * (env.sleeping ? (env.rest ?? 1) * (env.cover > .4 || env.fire > .1 ? 1 / 130 : 1 / 200) : -(1 + (env.dark || 0) * .45 + fever * .5 + ex * .3) / 4100));
  if (loss < .0006 && h.blood < BLOOD.full) h.blood = Math.min(BLOOD.full, h.blood + dt * .0007 * clamp(v.water * 1.6) * (.5 + v.food * .5) * (env.sleeping ? 2 : 1));
  // poisoned: a taste makes you ill, a handful kills within two minutes of the first cramp
  if (v.toxin > 0) { a._tox = (a._tox || 0) + dt; if (a._tox > 18) { v.sick = Math.max(v.sick, Math.min(1, v.toxin * .9)); v.daze = Math.max(v.daze, Math.min(.9, v.toxin * .8)); if (v.toxin < .6) v.toxin = Math.max(0, v.toxin - dt / 260); } } else a._tox = 0;
  // running out of something for too long is what kills
  a._starve = v.food <= 0 ? (a._starve || 0) + dt : Math.max(0, (a._starve || 0) - dt * 3);
  a._dry = v.water <= 0 ? (a._dry || 0) + dt : Math.max(0, (a._dry || 0) - dt * 4); a._choke = env.choke > 0 ? (a._choke || 0) + dt * (.5 + env.choke) : Math.max(0, (a._choke || 0) - dt * 4); if (a._choke > 4) { v.daze = Math.max(v.daze, clamp(a._choke / 60, 0, .9)); v.stamina = Math.min(v.stamina, 1 - clamp(a._choke / 70, 0, .85)); } a._cold = v.warmth < .05 ? (a._cold || 0) + dt * (1 + (env.chill || 0) * 1.5) : Math.max(0, (a._cold || 0) - dt * 3); a._fever = fever > .97 ? (a._fever || 0) + dt : Math.max(0, (a._fever || 0) - dt);
  // effects other systems read
  // Hunger is felt from under half: first the hands, then the legs, then spells of greying out that come faster with effort.
  const hg = clamp(((hollow ? .6 : .46) - v.food) / (hollow ? .6 : .46)), gone = clamp((a._starve || 0) / PACE.starve), weak = Math.pow(hg, 1.4) * .75 + gone * .25; let faint = 0;
  if (v.food < .14) { a._faint = (a._faint || 0) + dt * (1 + ex * 1.6) / 46; const f = a._faint % 1; if (f > .88) faint = Math.sin((f - .88) / .12 * Math.PI) * (.35 + .4 * gone); }
  const e = a.fx, bl = clamp((h.blood - BLOOD.out) / (BLOOD.weak + .5 - BLOOD.out)), numb = v.painkiller > 0 ? .35 : 1; pain = clamp(pain * numb * (1 - .3 * tough));
  e.pain = pain; e.fever = fever; e.shiver = clamp((.42 - v.warmth) * 3); e.steady = clamp(1 - pain * .45 - e.shiver * .45 - weak * .42 - clamp(.3 - v.sleep) * 1.2 - v.sick * .3 - (1 - bl) * .3 - v.daze * .5, .08, 1);
  e.hunger = weak; e.grip.left = clamp(1 - armL * numb * 1.05 - weak * .3 - e.shiver * .3, .2, 1); e.grip.right = clamp(1 - armR * numb * 1.05 - weak * .3 - e.shiver * .3, .2, 1);
  // one bad leg is a limp, however bad. Only two that will not carry you, or hardly any blood, put you on the ground
  legL = clamp(legL * numb); legR = clamp(legR * numb); const bad = Math.max(legL, legR), good = Math.min(legL, legR); e.limp = bad; e.crawl = good > .85 || h.blood < BLOOD.out + .25;
  e.staminaMax = clamp((.35 + .65 * bl) * (.55 + .45 * clamp(v.water * 2.6)) * (1 - weak * .55) * (.6 + .4 * clamp(v.sleep * 2.4)) * (1 - fever * .45) * (1 - v.sick * .4) * (1 - e.shiver * .3), .06, 1);
  e.speed = clamp((1 - bad * .45 - good * .3) * (.55 + .45 * bl) * (.75 + .25 * clamp(v.water * 4)) * (1 - weak * .3) * (1 - e.shiver * .18) * (1 - v.daze * .4), e.crawl ? .14 : .3, 1); if (e.crawl) e.speed = Math.min(e.speed, .2);
  e.vision = clamp(.25 + .75 * bl - clamp(.18 - v.sleep) * 2.5 - v.daze * .4 - faint - clamp(.12 - v.water) * 2, .12, 1); e.awake = h.blood > BLOOD.out && !env.sleeping && a._cold < 70 && !(a._choke > 54) && a._dry < 330;
  v.stamina = clamp(Math.min(v.stamina, e.staminaMax));
  return h.blood <= BLOOD.dead ? (v.venom > .05 && loss < .001 ? 'venom' : 'blood loss') : a._cold > 100 ? 'cold' : a._choke > 62 ? env.fog ? 'fog' : 'smoke' : a._dry > 420 ? 'thirst' : a._fever > 420 / (env.rest ?? 1) ? 'infection' : v.toxin >= .6 && a._tox > 110 ? 'poison' : a._starve > PACE.starve ? 'hunger' : null;
}
/** Seen to: the part is of some use again at once. */
export function ease(a, w, by = .25) { const P = a.health.parts; if (P && P[w.part] < 1) P[w.part] = Math.min(clamp(1 - w.severity * .3, .1, 1), P[w.part] + by); }
/** Rest recovery. Whoever moves an actor spends stamina; this gives it back. */
export function recover(a, dt, exertion) { const v = a.vitals, m = a.fx.staminaMax; if (exertion < .55) v.stamina = Math.min(m, v.stamina + dt * .075 * (1 - exertion) * (.4 + .6 * m) * (1 - (a.fx.hunger || 0) * .5)); }
export function drink(a, amount, quality) { ensure(a); const v = a.vitals; if (quality === 'salt') { v.water = clamp(v.water - amount * .6); v.sick = Math.max(v.sick || 0, .25); return; } /* it takes more than it gives */ v.water = clamp(v.water + amount); if (quality !== 'clean') { v.bug = Math.min(quality === 'filtered' ? .12 : .34, Math.max(v.bug || 0, 0) + amount * (quality === 'filtered' ? .08 : .9)); v.bugIn = v.bugIn > 0 ? v.bugIn : 200; } }
export function eat(a, food, water = 0, risk = 0, toxin = 0) { ensure(a); const v = a.vitals; v.food = clamp(v.food + food); v.water = clamp(v.water + water); v.toxin = Math.min(1, v.toxin + toxin); if (risk) { v.bug = Math.min(.8, (v.bug || 0) + risk); v.bugIn = v.bugIn > 0 ? v.bugIn : 150; } }
/** What this body needs most right now. Rivals use it to choose what to do. */
export function advise(a) { ensure(a); const v = a.vitals; let need = 'none', urgency = 0; const t = (n, u) => { if (u > urgency) { need = n; urgency = u; } };
  let worst = null, inf = null; for (const w of a.health.wounds) { if (w.bleeding > .0006 && (!worst || w.bleeding > worst.bleeding)) worst = w; if (w.infection > .2 && (!inf || w.infection > inf.infection)) inf = w; }
  if (worst) t('bleeding', clamp(.45 + worst.bleeding * 90)); if (inf) t('infection', inf.infection * .9); t('water', clamp((.55 - v.water) * 2)); t('food', clamp((.5 - v.food) * 1.8)); t('warmth', clamp((.5 - v.warmth) * 2.3)); t('sleep', clamp((.4 - v.sleep) * 1.8));
  return { need, urgency, wound: worst || inf }; }
