// Every call the rivals make into another system goes through here, with a plain fallback when that system is missing.
import { DAM } from './world-open.js';
import * as THREE from 'three';
import { knowsWild, knowsWater } from './knacks.js';
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const LEVELS = [0, 4, 9, 15];
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
export function createBridge(G, R) {
  const X = {}, rnd = () => G.rng();
  // --- world
  X.half = 128;
  X.height = (x, z) => G.world?.height?.(x, z) ?? 0;
  X.ground = (x, y, z) => { const g = G.world?.ground ? G.world.ground(x, y, z) : X.height(x, z); return g === -Infinity || g === undefined ? null : g; };
  X.collide = (p, r = .32, h = 1.7) => G.world?.collide?.(p, r, h);
  X.sight = (a, b) => G.world?.sight ? !!G.world.sight(a, b) : true;
  X.cover = (x, z) => G.world?.cover?.(x, z) ?? .3;
  X.path = (a, b) => { const p = G.world?.nav?.path?.(a, b); return p && p.length ? p : null; };
  X.randomSpot = minY => { const p = G.world?.nav?.random?.(minY); if (p) return p; return new THREE.Vector3((rnd() - .5) * 220, 0, -60 + rnd() * 180); };
  X.at = s => s?.isVector3 ? s : s?.pos || s?.point || (s && typeof s.x === 'number' ? s : null);
  X.spots = n => G.world?.spots?.[n] || [];
  X.bridges = () => G.world?.bridges || [];
  // --- water
  X.level = () => G.water?.level ?? 0;
  X.depth = (x, y, z) => { const at = G.water?.at ? G.water.at(x, z) : X.level(); return Number.isFinite(at) ? at - y : -99; };
  // --- the killing cold: the height nobody should stay above, Infinity where there is none
  X.cold = () => !!G.arena?.cold; /** danger comes down from above: cold or smoke */ X.falls = () => !!G.arena?.falls; /** where everybody starts, see world-open.js */ X.start = () => G.world?.start || DAM; X.top = () => Math.min(G.frost?.level ?? Infinity, G.frost?.next ?? Infinity); X.under = y => y < X.top() - .8;
  /** The safe part of the map has shrunk to its last third. */ X.late = () => X.falls() ? X.top() < 5 : X.level() > 11;
  X.flow = (x, z) => G.water?.flow?.(x, z);
  // --- light
  X.dark = () => { const w = G.weather; if (!w) return 0; const d = typeof w.dark === 'function' ? w.dark() : w.dark; return cl(d ?? 0); };
  const num = k => { const v = G.weather?.[k]; return typeof v === 'number' ? v : 0; };
  X.rain = () => cl(num('rain')); X.fog = () => cl(num('fog'));
  // --- things
  X.free = it => it && !it.gone && !(it.gift > R.now) && it.def?.type !== 'fixed' && !it.holder && it.state !== 'held' && it.state !== 'gone' && it.state !== 'pack' && it.state !== 'flying' && (it.mesh?.visible !== false || it.state === 'ground');
  X.itemPos = it => it.pos || it.mesh?.position;
  const scratch = [];
  X.itemsNear = (pos, r) => { scratch.length = 0; const l = G.items?.near?.(pos, r); if (l) for (const e of l) { const it = e?.item || e; if (X.free(it) && X.itemPos(it)) scratch.push(it); } return scratch; };
  X.def = id => G.items?.defs?.[id];
  X.take = (r, it) => { if (!X.free(it)) return false; const def = it.def || X.def(it.id), id = def?.id || it.id; it.holder = r; if (!def || weaponish(def)) { X.stash(r, id, 1); } else X.stash(r, id, it.n || it.count || 1); G.events.emit('pickup', { item: it, actor: r }); try { G.items.remove?.(it); } catch (e) { it.state = 'gone'; } return id; };
  X.stash = (r, id, n) => { if (G.items?.give) { const b = r.inv[id] || 0; G.items.give(r, id, n); if ((r.inv[id] || 0) === b) r.inv[id] = b + n; } else r.inv[id] = (r.inv[id] || 0) + n; if (r.inv[id] <= 0) delete r.inv[id]; };
  X.spend = (r, id, n = 1) => { if (!r.inv[id]) return false; r.inv[id] -= n; if (r.inv[id] <= 0) delete r.inv[id]; return true; };
  X.drop = (r, id, off) => { if (!X.spend(r, id)) return null; v1.copy(r.pos); v1.x += off?.x ?? (rnd() - .5) * 1.2; v1.z += off?.z ?? (rnd() - .5) * 1.2; v1.y = (X.ground(v1.x, r.pos.y + .3, v1.z) ?? r.pos.y) + .05; return G.items?.spawn?.(id, v1) || null; };
  // --- weapons, worked out from whatever the item list says
  const cache = new Map();
  function weaponish(d) { return d.type === 'melee' || d.type === 'bow' || d.type === 'throw' || d.type === 'weapon' || d.type === 'net' || d.type === 'ranged'; } X.weaponish = weaponish; X.isWeapon = id => { const d = X.def(id); return !!d && weaponish(d); };
  const RANGED = /bow|recurve|compound|sling|blowgun/i, THROWN = /knives|throw|rock|stone/i;
  const FIST = { id: 'fist', name: 'hands', kind: 'blunt', dmg: .13, reach: .72, mass: .1, value: 0, melee: true };
  X.weapon = id => { if (!id) return FIST; let w = cache.get(id); if (w) return w; const d = X.def(id); if (!d) return FIST;
    const D = d.dmg || {}, kind = (D.cut || 0) >= (D.pierce || 0) && (D.cut || 0) >= (D.blunt || 0) ? 'cut' : (D.pierce || 0) >= (D.blunt || 0) ? 'pierce' : 'blunt', top = Math.max(D.cut || 0, D.pierce || 0, D.blunt || 0), mass = d.mass || .6;
    const ranged = d.type === 'bow' || RANGED.test(id), net = /net/i.test(id), garrote = /garrot/i.test(id), thrown = d.type === 'throw' && !ranged && !net;
    w = { id, name: d.name || id, kind: ranged && !/sling/i.test(id) ? 'pierce' : /sling|rock|stone/i.test(id) ? 'blunt' : kind, dmg: cl(.2 + (top > 2 ? top / 100 : top) * .55, .15, .85), reach: .72 + (ranged ? .2 : Math.min(2, d.length || .4) * .8), mass, ranged, thrown, net, garrote, two: mass > 1.8 || (d.length || 0) > 1.3,
      ammo: d.ammo ? d.ammo : /blowgun/i.test(id) ? 'dart' : /sling/i.test(id) ? 'stone' : ranged ? 'arrow' : null, value: 0, melee: !ranged && !net && !garrote };
    if (ranged) w.dmg = /compound|crossbow/i.test(id) ? .78 : /blowgun/i.test(id) ? .16 : /sling/i.test(id) ? .34 : .68; w.value = w.dmg * (ranged ? 1.25 : 1) + w.reach * .16 + (net ? .35 : 0) - Math.max(0, mass - 2) * .05; cache.set(id, w); return w; };
  X.ammoId = w => { if (!w.ammo) return null; if (G.items?.defs?.[w.ammo]) return w.ammo; const re = w.ammo === 'arrow' ? /arrow/i : w.ammo === 'dart' ? /dart/i : /^(stone|pebble)/i; if (w._am === undefined) { w._am = null; for (const k in G.items?.defs || {}) if (re.test(k)) { w._am = k; break; } } return w._am; };
  // --- body and harm
  X.damage = (a, d) => { if (!a.alive) return; if (G.combat?.damage) return G.combat.damage(a, d); fallbackDamage(a, d); };
  const FN = { cut: 1, pierce: 1, blunt: 1 };
  function fallbackDamage(a, d) { const w = { part: d.part, kind: d.kind, severity: d.amount, by: d.by, bleeding: FN[d.kind] ? d.amount * .012 : 0 }; a.health.wounds.push(w); G.events.emit('wound', { actor: a, wound: w }); G.events.emit('hit', { target: a, by: d.by, part: d.part, kind: d.kind, amount: d.amount, point: d.point }); a.health.lastBy = d.by; if ((d.part === 'head' || d.part === 'neck' || d.part === 'chest') && d.amount > .82) X.kill(a, d.kind, d.by); else a.health.blood -= d.amount * .35; if (a.health.blood < 2) X.kill(a, 'blood loss', d.by); }
  X.kill = (a, cause, by) => { if (!a.alive) return; if (G.combat?.kill) { G.combat.kill(a, cause, by); if (!a.alive) return; } a.alive = false; a.cause = cause; G.events.emit('death', { actor: a, by, cause }); };
  X.noise = (r, loud, pos) => { G.events.emit('noise', { pos: pos || r.pos, loudness: loud, by: r }); };
  // --- keeping alive
  X.worst = r => { let w = null, f = 0; for (const x of r.health.wounds) { if (x.seenTo && R.now - x.seenTo < 60 && !((x.bleeding || 0) > .004)) continue; const b = (x.bleeding || 0) * 60 + (x.infection || 0) * .5 + (x.dressed ? 0 : (x.severity || 0) * .25); if (b > f) { f = b; w = x; } } X.worstScore = f; return w; };
  const MEDS = /bandage|cloth|dress|tourniquet|suture|kit|antisept|honey|moss|poultice|gauze|splint|antibio|salve/i; X.isMed = id => { const d = X.def(id); return d ? d.type === 'med' : MEDS.test(id); };
  X.isFood = id => { const d = X.def(id); return d ? d.type === 'food' : false; };
  X.first = (r, test) => { for (const id in r.inv) if (r.inv[id] > 0 && test(id)) return id; return null; };
  X.treat = (healer, pat, w) => { const S = G.survival, set = w.broken && !w.splinted && S?.is && X.first(healer, i => S.is(i, 'splint') || S.is(i, 'stick')); /* a break is set with a splint or any stick */ if (set && S.treat(healer, w, set, pat)) { if (healer !== pat) G.events.emit('treat', { actor: pat, by: healer }); return; } const id = X.first(healer, i => X.isMed(i) && !(S?.is?.(i, 'splint') || S?.is?.(i, 'tourniquet') && !(w.flow > .0004))); let ok = false; if (G.survival?.treat) try { ok = G.survival.treat(healer, w, id || 'press', pat); } catch (e) { ok = false; }
    if (!ok || ok.ok === false) { w.pressed = Math.max(w.pressed || 0, 8); w.dressed = Math.max(w.dressed || 0, id ? .8 : .3 + healer.skill.medic * .35); if (id) { X.spend(healer, id); w.clean = true; } else if (healer.skill.medic > .6) w.clean = true; }
    if (healer !== pat) G.events.emit('treat', { actor: pat, by: healer }); };
  X.eat = r => { const id = X.first(r, X.isFood); if (!id) return false; const f = r.vitals.food; let ok; if (G.survival?.use) try { ok = G.survival.use(r, id); } catch {} if (!ok && r.vitals.food <= f) { if (r.inv[id]) X.spend(r, id); r.vitals.food = cl(r.vitals.food + .3); } return true; };
  X.forage = r => { if (G.survival?.forage) { r.mind.eatT = G.survival.forage.provide(r) ? 0 : R.now + 35; return; } r.vitals.food = cl(r.vitals.food + .16 + (knowsWild(r) || knowsWater(r) ? .12 : 0)); };
  /** Everything here is poison and this person knows it. */ X.shuns = r => !!G.survival?.poison?.on && G.survival.poison.knows(r);
  X.snow = r => { const V = r.vitals; V.water = Math.max(V.water, Math.min(.85, V.water + .5)); V.warmth = Math.max(.1, V.warmth - .05); };
  X.drink = r => { if (G.survival?.poison?.on) { G.survival.poison.sip(r); return; } const f = r.inv.filter || r.inv.waterfilter || r.skill.fire > .7, V = r.vitals; if (G.survival?.drink) try { G.survival.drink(r, .6, G.world?.wells ? 'clean' : f ? 'filtered' : 'raw'); } catch {} V.water = Math.max(V.water, .92); if (!f && !G.survival?.drink && rnd() < .12) { V.bug = .25; V.bugIn = 160; } };
  X.place = (r, kind, pos) => { let t = null; if (G.survival?.place) try { t = G.survival.place(kind, pos, r); } catch { t = null; } return t; };
  X.advise = r => G.survival?.advise?.(r) || null;
  // --- show
  X.odds = a => { let o = null; try { o = G.show?.odds?.(a); } catch {} if (typeof o !== 'number') o = o?.odds ?? a.odds; return o || 20; };
  X.drums = () => G.show?.drums || []; X.boxes = () => G.show?.boxes || []; X.drumDown = d => d.state === undefined || d.state === 'down';
  X.drumPos = d => d.pos?.isVector3 ? d.pos : d.mesh?.position || d.group?.position || (d.body?.position) || null;
  X.drumOpen = (d, r) => { if (typeof d.open === 'function') return d.open(r) !== false; if (typeof G.show?.openDrum === 'function') return G.show.openDrum(d, r) !== false; return false; };
  X.drumGone = d => d.opened === true || d.open === true || d.done === true || d.gone === true || d.state === 'open' || d.state === 'opened' || d.state === 'gone' || d.state === 'empty';
  X.dist2 = (a, b) => { const x = a.x - b.x, z = a.z - b.z, y = (a.y - b.y) * 1.5; return x * x + y * y + z * z; };
  X.dirName = (from, to) => { const x = to.x - from.x, z = to.z - from.z; if (Math.abs(z) > Math.abs(x) * 1.6) return z < 0 ? G.arena?.words.north || 'toward the dam' : G.arena?.words.south || 'away from the dam'; const ew = x > 0 ? 'east' : 'west'; return Math.abs(x) > Math.abs(z) * 1.6 ? ew + ' of here' : (z < 0 ? 'back up ' : 'down ') + ew; };
  return X;
}
