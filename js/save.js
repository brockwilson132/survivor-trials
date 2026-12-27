// Saving in the middle of a match. Each system writes and reads its own part; this file keeps the order, the references and the storage.
//   G.save.register('hunger', { version: 1, save(io) { return {...}; }, load(data, io, version) { ... } });
// save returns plain data (numbers, strings, arrays, objects; Infinity is fine). load runs after G.reset, so it only has to put back what differs from a fresh match.
// Point at people with io.ref(actor) and io.actor(id), at items with io.uid(item) and io.item(uid), at places with io.v(vec) and io.to(vec, data).
// Times: G.time, G.match.clock and G.rivals.now come back exactly as they were, so a stored time stays right. Never store Date.now() or performance.now().
// Before there were districts a contestant of your own only knew their skill area, and took the place of the first one there of the same sex.
const TOOK = { fightm: 'achterberg', fightf: 'wielgosz', huntm: 'brandvold', huntf: 'kowalchuk', waterm: 'whitlock', waterf: 'haddou', heightm: 'quispe', heightf: 'quarrington', citym: 'asare', cityf: 'ochoa' };
export const FORMAT = 1, KEY = 'survivortrials.match';
const FIRST = ['match', 'water', 'weather', 'world', 'items', 'people', 'places', 'animals', 'public'], n3 = v => Math.round(v * 1000) / 1000;
// Written on its own every couple of minutes, at nightfall and dawn, and whenever the game is paused or the headset comes off. Winning or dying removes it.
export const EVERY = 120, CALM = 8;
const pack = (k, v) => v === Infinity ? { $: '+' } : v === -Infinity ? { $: '-' } : v, open = (k, v) => v && typeof v === 'object' && v.$ !== undefined ? (v.$ === '+' ? Infinity : -Infinity) : v;

export function create(G) {
  const parts = new Map(), items = new Map(), E = G.events; let last = null, next = 0, hot = -99;
  const all = () => { const l = (G.rivals?.list || []).slice(), p = G.player?.actor; if (p) l.push(p); return l; };
  const io = {
    ref: a => a ? a.isPlayer ? 'player' : a.id ?? null : null, actor: id => id == null ? null : all().find(a => id === 'player' ? a.isPlayer : a.id === id && !a.isPlayer) || null,
    refs: s => [...s || []].map(io.ref).filter(x => x !== null), actors: l => (l || []).map(io.actor).filter(Boolean),
    uid: it => it?.uid ?? null, /** an item by the number it had when saved */ item: u => u == null ? null : items.get(u) || null, items,
    v: v => v ? [n3(v.x), n3(v.y), n3(v.z)] : null, to: (v, d) => { if (d) v.set(d[0], d[1], d[2]); return v; }, q: q => q ? [n3(q.x), n3(q.y), n3(q.z), n3(q.w)] : null,
    /** copies the named plain fields */ take: (o, keys) => { const r = {}; for (const k of keys) if (o[k] !== undefined) r[k] = o[k]; return r; },
  };
  const S = { io, error: null, FORMAT,
    register(name, part) { if (parts.has(name)) throw new Error('save part twice: ' + name); parts.set(name, part); },
    names: () => [...parts.keys()],
    /** Only between the doors opening and the end. */ get can() { return G.state === 'play' && !G.match?.locked && !G.match?.result && G.player?.actor?.alive !== false; },
    capture() { const d = { format: FORMAT, at: Date.now(), pick: G.match?.pick, own: G.build?.playing?.choice, mode: G.days?.mode, days: G.days?.count, arena: G.arena?.id, day: G.days?.day, hour: G.days?.hour, alive: G.match?.alive, seed: G.matchSeed, map: G.world?.mapSeed, time: G.time, rng: G.seed.now(), parts: {} }; for (const [n, p] of parts) { const v = p.save(io); if (v !== undefined) d.parts[n] = { v: p.version || 1, d: v }; } return d; },
    /** Rebuilds the match from a capture. Throws if a part cannot be read; the caller goes back to the menu. */
    apply(d) { if (d?.format !== FORMAT) throw new Error('saved by another version of the game'); if (d.own && !d.own.district && !d.own.slot) d.own.slot = TOOK[d.own.area + d.own.sex]; G.paused = false; items.clear(); G.days?.set(d.mode, d.days); G.arena?.set(d.arena || 'flood'); G.player?.become && G.match?.become?.(d.pick, d.own);
      if (d.map != null && (G.world?.mapSeed !== d.map || G.world.arena !== G.arena?.def.land)) G.world.makeNow?.(d.map, G.arena?.def.land); G.reset(d.seed); G.uniform?.wear('arena'); G.time = d.time; G.state = 'play';
      const names = [...FIRST.filter(n => parts.has(n)), ...[...parts.keys()].filter(n => !FIRST.includes(n))]; for (const n of names) { const p = d.parts[n]; if (p) parts.get(n).load(p.d, io, p.v); }
      G.seed(d.rng); G.events.emit('loaded', { day: G.days?.day }); return true; },
    text: () => JSON.stringify(S.capture(), pack), parse: s => JSON.parse(s, open),
    write() { if (!S.can) return false; try { const s = S.text(); localStorage.setItem(KEY, s); last = null; next = G.time + EVERY; S.error = null; S.size = s.length; G.events.emit('saved', { size: s.length }); return true; } catch (e) { S.error = e; console.warn('save', e.message); return false; } },
    read() { if (last) return last; try { const s = localStorage.getItem(KEY); return last = s ? S.parse(s) : null; } catch (e) { S.error = e; return null; } },
    /** What the menu needs to offer a saved match, or null. */ info() { const d = S.read(); return d && d.format === FORMAT ? { pick: d.pick, own: d.own, mode: d.mode, days: d.days, day: d.day, hour: d.hour, alive: d.alive, at: d.at } : null; },
    resume() { const d = S.read(); if (!d) return false; try { return S.apply(d); } catch (e) { S.error = e; console.error('resume', e); G.match?.toMenu?.(); return false; } },
    clear() { last = null; try { localStorage.removeItem(KEY); } catch {} } };
  // --- by itself
  S.auto = true; const now = () => { if (S.auto && !G.headless) { job = null; S.write(); } }; let job = null;
  /** The same as write, spread over many frames: the state is copied in one, then turned into text a part at a time, so the headset never misses a beat. */
  const step = () => { const j = job, n = j.names.shift(); if (n) { j.out.push(JSON.stringify(n) + ':' + JSON.stringify(j.d.parts[n], pack)); return; } job = null; if (!S.can) return; try { const { parts: _, ...head } = j.d, s = JSON.stringify(head, pack).slice(0, -1) + ',"parts":{' + j.out.join(',') + '}}'; localStorage.setItem(KEY, s); last = null; S.error = null; S.size = s.length; E.emit('saved', { size: s.length }); } catch (e) { S.error = e; console.warn('save', e.message); } };
  /** Begins such a save; update carries it on. */ S.begin = () => { if (!S.can) return false; try { const d = S.capture(); job = { d, names: Object.keys(d.parts), out: [] }; } catch (e) { S.error = e; console.warn('save', e.message); return false; } return true; };
  S.init = () => { E.on('hit', ({ target, by }) => { if (target?.isPlayer || by?.isPlayer) hot = G.time; }); for (const e of ['nightfall', 'dawn']) E.on(e, () => { next = 0; }); E.on('leave', now); E.on('match-end', () => { job = null; S.clear(); }); E.on('death', ({ actor }) => { if (actor?.isPlayer && G.match?.phase !== 'spar') { job = null; S.clear(); } }); if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') now(); }); };
  S.reset = () => { next = EVERY; hot = -99; job = null; };
  S.update = () => { if (job) return step(); if (G.time < next || G.time - hot < CALM || !S.can) return; next = G.time + EVERY; if (S.auto && !G.headless) S.begin(); }; // never in the middle of a fight
  return S;
}
