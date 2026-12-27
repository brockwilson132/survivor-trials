// Forty-minute body simulation without a browser. node tools/survival-vitals.mjs
import * as V from '../js/survival-vitals.js';
let fail = 0; const ok = (n, c, x = '') => { if (!c) fail++; console.log(c ? 'ok  ' : 'FAIL', n, x); }, f = x => +x.toFixed(2);
const env = (t, o = {}) => { const m = t / 60; const night = m > 22 && m < 34, storm = m > 26 && m < 33; return { temp: night ? .3 : .66, rain: storm ? .8 : 0, wind: storm ? .6 : .2, dark: night ? 1 : 0, inWater: 0, cover: .3, fire: 0, sleeping: false, exertion: .3, clothing: .35, ...o }; };
function run(name, policy, mins = 40, setup) { const a = V.ensure({ name }); setup?.(a); let dead = null, t = 0; const log = []; for (; t < mins * 60 && !dead; t += .5) { const e = env(t); policy?.(a, t, e); dead = V.stepVitals(a, .5, e); V.recover(a, .5, e.exertion); if (t % 600 === 0) log.push([t / 60, f(a.vitals.water), f(a.vitals.food), f(a.vitals.warmth), f(a.vitals.wet), f(a.vitals.sleep), f(a.fx.staminaMax), f(a.health.blood)].join('/')); } console.log(name.padEnd(22), dead || 'alive', f(t / 60) + ' min  t/water/food/warm/wet/sleep/stam/blood', log.join('  ')); return { a, dead, t: t / 60 }; }
let r = run('does nothing'); ok('neglect weakens then kills late', r.dead === 'thirst' && r.t > 22 && r.t < 38, r.t);
r = run('drinks only', (a, t) => { if (a.vitals.water < .4) V.drink(a, .12, 'clean'); }); ok('no food is survivable but weak', !r.dead && r.a.vitals.food < .2 && r.a.fx.staminaMax < .95);
r = run('careful', (a, t, e) => { if (a.vitals.water < .5) V.drink(a, .12, 'clean'); if (a.vitals.food < .5) V.eat(a, .2); if (t > 1560 && t < 1980) { e.fire = .7; e.cover = .9; } if (t > 1700 && t < 1800) e.sleeping = true; }); ok('careful play stays strong', !r.dead && r.a.fx.staminaMax > .85 && r.a.fx.steady > .9);
let peak = 0; r = run('dirty water', (a, t) => { peak = Math.max(peak, a.vitals.sick || 0); if (a.vitals.water < .5) V.drink(a, .12, 'dirty'); }); ok('dirty water makes you ill, not dead', !r.dead && peak > .15, peak);
r = run('stays in water', (a, t, e) => { if (a.vitals.water < .5) V.drink(a, .1, 'clean'); e.inWater = 1.3; }); ok('living in the water kills by cold', r.dead === 'cold', r.t);
r = run('swims two minutes', (a, t, e) => { if (a.vitals.water < .5) V.drink(a, .1, 'clean'); if (t > 600 && t < 720) e.inWater = 1.3; }); ok('a short swim is fine', !r.dead);
const w = (n, part, kind, s, policy, mins = 40) => run(n, (a, t, e) => { if (a.vitals.water < .5) V.drink(a, .1, 'clean'); if (a.vitals.food < .4) V.eat(a, .2); policy?.(a.health.wounds[0], t, a, e); }, mins, a => V.addWound(a, part, kind, s));
r = w('deep leg cut', 'legL', 'cut', .85); ok('deep leg cut kills in minutes', r.dead === 'blood loss' && r.t > 1.5 && r.t < 6, r.t);
r = w('.. tourniquet+dressing', 'legL', 'cut', .85, (x, t) => { if (x && t > 40) x.tourniquet = t < 200 ? 1 : 0; if (x && t > 190 && !x.dressed) x.dressed = 1, x.clean = true; }); ok('treated deep cut survives', !r.dead);
r = w('neck cut', 'neck', 'cut', .8); ok('neck cut is fast', r.t < 2.5, r.t);
r = w('small cut', 'armL', 'cut', .25); ok('small cut clots', !r.dead && r.a.health.blood > 4.4);
r = w('dirty bite', 'armR', 'bite', .5); ok('ignored bite infects', r.a.fx.fever > .6 || r.dead === 'infection', r.a.fx.fever);
r = w('bite, late antibiotics', 'armR', 'bite', .5, (x, t, a) => { if (t === 900) a.vitals.antibiotic = 240; if (x && t === 900) x.clean = true; }); ok('antibiotics clear it', !r.dead && r.a.fx.fever < .1);
r = w('broken leg', 'legR', 'blunt', .8, null, 2); ok('broken leg makes you limp, not crawl', r.a.fx.speed > .4 && r.a.fx.speed < .75 && !r.a.fx.crawl, r.a.fx.speed);
r = w('.. splinted', 'legR', 'blunt', .8, x => { x.splinted = true; }, 2); ok('splint helps', r.a.fx.speed > .5, r.a.fx.speed);
console.log(fail ? fail + ' FAILED' : 'ALL PASS'); process.exit(fail ? 1 : 0);
