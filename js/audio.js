// Sound: positional voices with a hard limit, shared cheap reverb, weather and water beds, and a score that follows danger.
import * as THREE from 'three';
import { SOUNDS, LOOPS, SR, renderSound, renderLoop } from './audio-synth.js';
import { createScore } from './audio-score.js';
// Other names people reach for. Anything not found here or in SOUNDS is ignored.
const ALIAS = {
  footstep: 'step_leaf', step: 'step_leaf', step_dirt: 'step_leaf', step_grass: 'step_leaf', step_forest: 'step_leaf', step_bark: 'step_wood', step_bridge: 'step_wood', step_rock: 'step_stone', step_soil: 'step_leaf', step_moss: 'step_leaf', step_root: 'step_wood', step_plank: 'step_wood', step_steel: 'step_metal', step_shallow: 'step_water',
  stab: 'pierce', slash: 'cut', flesh: 'cut', hit: 'blunt', punch: 'blunt', thud: 'blunt', crack: 'bone', break: 'bone', clang: 'parry', block: 'hit_wood', swing: 'whoosh_light', whoosh: 'whoosh_light', swing_light: 'whoosh_light', swing_heavy: 'whoosh_heavy', whip: 'whoosh_light',
  draw: 'bow_draw', bowdraw: 'bow_draw', bow: 'bow_release', release: 'bow_release', twang: 'bow_release', arrow: 'arrow_fly', arrow_hit: 'arrow_wood', arrow_stick: 'arrow_wood', stick: 'arrow_wood', slingshot: 'sling', dart: 'blowgun', blow: 'blowgun', knife_throw: 'throw', strangle: 'garrote', choke: 'garrote', wire: 'garrote',
  creak: 'bridge_creak', bridge: 'bridge_creak', rope: 'rope_creak', snap: 'rope_snap', bridge_cut: 'rope_snap', bridge_snap: 'rope_snap', splash_big: 'splash', plunge: 'splash', body_fall: 'fall', body: 'fall', land: 'fall', bodyfall: 'fall', drum: 'drum_land', drum_hit: 'hit_metal', crate: 'drum_open', open: 'lock_open', unlock: 'lock_open', lock: 'lock_click', lockpick: 'lock_click', pick: 'lock_click',
  boar: 'boar_grunt', boar_charge: 'boar_squeal', grunt: 'boar_grunt', squeal: 'boar_squeal', wolf: 'wolf_growl', howl: 'wolf_howl', growl: 'wolf_growl', bark: 'wolf_bark', snarl: 'wolf_growl', wolf_snarl: 'wolf_growl', snake: 'snake_hiss', hiss: 'snake_hiss', rattle: 'snake_rattle', wolf_hurt: 'wolf_bark', boar_hurt: 'boar_squeal', branch: 'twig', stick_snap: 'twig',
  bandage: 'cloth', wrap: 'cloth', rustle: 'cloth', rip: 'tear', grab: 'pickup', take: 'pickup', stow: 'cloth', build: 'craft', gulp: 'drink', chew: 'eat', trap: 'snare_snap', snare: 'snare_snap', flint: 'strike_flint', spark: 'strike_flint', torch: 'ignite', fire_start: 'ignite', lightning: 'thunder', tree: 'tree_crash', wood: 'hit_wood', stone: 'hit_stone', metal: 'hit_metal', rock: 'hit_stone',
  item_drop: 'drop', arrow_pass: 'arrow_fly', clash: 'parry', knock: 'hit_wood', empty: 'lock_click', nock: 'lock_click', mantle: 'cloth', puff: 'blowgun', pull: 'rope_creak', slip: 'rope_creak', submerge: 'swim', surface: 'gasp', thump: 'blunt', fire: 'ignite', knife: 'throw', reload: 'lock_click', roll: 'cloth', scramble: 'rope_creak',
  yell: 'shout', heartbeat: 'heart', breath: 'breath_out', breathe: 'breath_out', pant: 'breath_out', cheer: 'crowd_cheer', click: 'tick', ui: 'tick', confirm: 'select', cancel: 'back', surge: 'roar', gate: 'door', wade: 'step_water', stroke: 'swim', drip_blood: 'drip', whetstone: 'whoosh_light', sizzle: 'burn', gurgle: 'drown', scrape: 'rope_creak',
};
const SEXED = { pain: 1, scream: 1, death: 1, talk: 1 };
const MAXV = 26, HRTF = 6;
export function create(G) {
  let ctx = null, bus, score, worker = null, q = [], tick = 0, sinceHit = 99, heartT = 0, breathT = 0, breathIn = true, birdT = 4, creakT = 0, mood = null, moodHold = 0, duck = 1; const beds = {}, streams = [], bufs = {}, voices = [], recent = new Map(), cam = new THREE.Vector3(), fwd = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3(), cq = new THREE.Quaternion(), forced = { mood: null };
  const vec = p => p && (p.x !== undefined ? p : p.pos || p.position) || null;

  // One shared graph. Also used by the tests on an OfflineAudioContext.
  function graph(c) {
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .18;
    const trim = c.createGain(); trim.gain.value = .8; lim.connect(trim).connect(c.destination);
    const master = c.createGain(), sfx = c.createGain(), amb = c.createGain(), mus = c.createGain(), send = c.createGain(); master.gain.value = G.settings.volume ?? .9; mus.gain.value = .3; send.gain.value = .22;
    const wet = c.createBiquadFilter(); wet.type = 'lowpass'; wet.frequency.value = 20000; sfx.connect(wet); amb.connect(wet); wet.connect(master); mus.connect(master); master.connect(lim); sfx.connect(send);
    // Three short feedback delays with damping: the cost of a few multiplies, and enough for trees or concrete.
    const fb = []; const out = c.createGain(); out.gain.value = .5; out.connect(master); [.0431, .0677, .0973].forEach((t, i) => { const d = c.createDelay(.3), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); d.delayTime.value = t; f.type = 'lowpass'; f.frequency.value = 2400; g.gain.value = .55; p.pan.value = i - 1; send.connect(d); d.connect(f).connect(g).connect(d); f.connect(p).connect(out); fb.push(g); });
    return { c, master, sfx, amb, mus, send, wet, fb, lim };
  }
  const buffer = d => { const b = ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; };
  const got = ({ name, i, loop, d }) => { if (loop) { beds[name] = buffer(d); return; } (bufs[name] ||= [])[i] = buffer(d); };
  const resolve = n => n.includes('-') ? resolve(n.replace(/-/g, '_')) : SOUNDS[n] ? n : ALIAS[n] ? ALIAS[n] : n.startsWith('step_') ? 'step_leaf' : null;

  const A = { always: true, /** 0..1: how much of everything beyond arm's reach is held back. Set by show-release.js. */ quiet: 0, SOUNDS, LOOPS, graph, get ctx() { return ctx; }, get voices() { return voices.length; }, get score() { return score; }, get pending() { return q.length; }, buffers: bufs, beds, resolve,
    unlock() {
      if (ctx) { ctx.resume?.(); return; }
      try { ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
      ctx.resume?.(); bus = graph(ctx); score = createScore(ctx, bus.mus); score.build().catch(e => console.warn('score', e));
      const early = ['tick', 'select', 'back', 'step_concrete', 'chime', 'bell']; const names = [...early, ...Object.keys(SOUNDS).filter(n => !early.includes(n)).sort((a, b) => SOUNDS[b][4] - SOUNDS[a][4])];
      for (const n of names.slice(0, 6)) q.push({ name: n, i: 0 }); for (const n in LOOPS) q.push({ name: n, i: 0, loop: true }); for (let i = 0; i < 5; i++) for (const n of names) if (i < SOUNDS[n][1] && (i || !early.includes(n))) q.push({ name: n, i }); // one of everything first, then the variations
      try { worker = new Worker(new URL('./audio-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = e => { got(e.data); q.length && worker.postMessage(q.shift()); }; worker.onerror = () => { worker = null; }; worker.postMessage(q.shift()); } catch { worker = null; }
    },
    /** One shot. pos makes it positional; without it the sound sits in the listener's head. */
    play(name, o = {}) {
      if (!ctx || ctx.state !== 'running') return null; if (SEXED[name]) name += o.sex === 'f' || o.actor?.sex === 'f' ? '_f' : '_m'; const id = resolve(name); if (!id) return null; const list = bufs[id]; if (!list) return null; const def = SOUNDS[id], p = vec(o.pos), now = ctx.currentTime;
      let dist = 0; if (p) { dist = Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z); if (dist > def[3] * (1.15 + .5 * (A.listen || 0))) return null; }
      const last = recent.get(id); if (last && now - last.t < .045 && (!p || Math.hypot(p.x - last.x, p.z - last.z) < 1.5)) return null; // two systems reporting the same thing
      if (last) { last.t = now; last.x = p?.x || 0; last.z = p?.z || 0; } else recent.set(id, { t: now, x: p?.x || 0, z: p?.z || 0 });
      const value = def[4] * 10 - dist * .4; if (voices.length >= MAXV) { let w = null; for (const v of voices) if (!w || v.value < w.value) w = v; if (w.value > value) return null; end(w, .02); }
      let n = list.length, buf = null; for (let k = 0, s = Math.random() * n | 0; k < n && !buf; k++) buf = list[(s + k) % n]; if (!buf) return null;
      const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = (o.rate || 1) * (.95 + Math.random() * .1);
      const v = { id, src, value, dist, node: null, g: ctx.createGain(), done: false }; v.g.gain.value = Math.min(1.6, (o.gain ?? 1) * def[2]) * (p && A.quiet ? 1 - A.quiet * .9 * Math.min(1, Math.max(0, (dist - 4) / 8)) : 1) * (p ? 1 + (A.listen || 0) * Math.min(1.4, dist / 16) : 1); /* quiet: a hush falls. listen: you stood still, and far sounds come clear */ let head = src;
      if (p && dist > 12) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, 16000 / (1 + dist * .055)); head.connect(f); head = f; }
      head.connect(v.g); if (p) { v.node = panner(p, def[3], dist < 14 && voices.filter(x => x.hr).length < HRTF); v.hr = v.node.panningModel === 'HRTF'; v.g.connect(v.node).connect(bus.sfx); } else v.g.connect(o.dry ? bus.master : bus.sfx);
      src.onended = () => { if (!v.done) { v.done = true; const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); } v.g.disconnect(); v.node?.disconnect(); };
      src.start(now + (o.delay || 0) + (dist > 30 ? dist / 343 : 0)); voices.push(v); return { stop: (t = .1) => end(v, t) };
    },
    /** A bed that keeps going until stopped. Move it with handle.move(pos) and handle.gain(x). */
    loop(name, o = {}) {
      const h = { name, src: null, g: null, node: null, level: o.gain ?? 1, want: o.gain ?? 1, r: o.rate ?? 1, pos: vec(o.pos), dead: false,
        gain(x) { this.want = x; if (this.g && Math.abs(x - this.level) > .01) { this.level = x; this.g.gain.setTargetAtTime(x * LOOPS[name][1], ctx.currentTime, .25); } }, rate(x) { this.r = x; if (this.src) this.src.playbackRate.setTargetAtTime(x, ctx.currentTime, .2); },
        move(p) { this.pos = p; if (this.node) { this.node.positionX.value = p.x; this.node.positionY.value = p.y; this.node.positionZ.value = p.z; } }, set(p) { this.move(p); },
        stop(t = .4) { if (this.dead) return; this.dead = true; loops.delete(this); if (this.g) { this.g.gain.setTargetAtTime(0, ctx.currentTime, t / 3); this.src.stop(ctx.currentTime + t * 1.5); const g = this.g, n = this.node; this.src.onended = () => { g.disconnect(); n?.disconnect(); }; } } };
      if (LOOPS[name]) loops.add(h); return h;
    },
    /** Pin a mood ('danger', 'finale'...). music(null) hands control back to the danger meter. */
    music(m) { forced.mood = m || null; },
    get mood() { return mood; }, get danger() { return danger; },
  };
  const loops = new Set(); let danger = 0;
  function start(h) { const b = beds[h.name]; if (!b) return; const def = LOOPS[h.name]; h.src = ctx.createBufferSource(); h.src.buffer = b; h.src.loop = true; h.src.playbackRate.value = h.r; h.g = ctx.createGain(); h.g.gain.value = 0; h.level = h.want; h.g.gain.setTargetAtTime(h.level * def[1], ctx.currentTime, .4); h.src.connect(h.g); if (h.pos) { h.node = panner(h.pos, def[2] || 40, false); h.g.connect(h.node).connect(bus.sfx); } else h.g.connect(bus.amb); h.src.start(0, Math.random() * b.duration); }
  function panner(p, reach, hr) { const n = ctx.createPanner(); n.panningModel = hr ? 'HRTF' : 'equalpower'; n.distanceModel = 'inverse'; n.refDistance = Math.max(1, reach * .06); n.rolloffFactor = 1; n.maxDistance = reach * 1.2; n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; return n; }
  function end(v, t) { if (v.done) return; v.done = true; const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); v.g.gain.setTargetAtTime(0, ctx.currentTime, t / 3); try { v.src.stop(ctx.currentTime + t * 2); } catch {} }

  // --- what happened, in sound
  const E = G.events, me = () => G.player?.actor, near = (a, r) => { const p = a?.pos; return p && cam.distanceToSquared(p) < r * r; }, screens = () => G.world?.spots?.towers || [];
  const fromScreens = (name, gain = 1) => { const t = screens(); let b = null, d = 1e9; for (const s of t) { const p = vec(s); if (!p) continue; const e = cam.distanceToSquared(p); if (e < d) { d = e; b = p; } } A.play(name, b && G.state === 'play' ? { pos: b, gain: gain * 1.5 } : { gain: gain * .5 }); };
  E.on('step', ({ actor, surface, pos }) => { if (!actor) return; const p = actor.pos || pos; A.play('step_' + (surface || 'leaf'), { pos: p, gain: actor.isPlayer ? .65 : 1, rate: actor.sex === 'f' ? 1.06 : .97 }); });
  E.on('hit', ({ target, by, kind, amount = .3, point, part }) => { if (target?.isPlayer) sinceHit = 0; else if (near(target, 12)) sinceHit = Math.min(sinceHit, 2); const p = point || target?.pos, id = kind === 'blunt' && (part === 'head' || amount > .55) ? 'bone' : kind; if (!G.combat?.blades?.touch?.heard({ target, by, part, kind, amount, point })) A.play(SOUNDS[id] ? id : 'blunt', { pos: p, gain: .7 + Math.min(1, amount) * .5 }); if (target?.vitals && amount > .12) A.play(amount > .6 ? 'scream' : 'pain', { pos: target.eye || target.pos, sex: target.sex, delay: .08, rate: 1.1 - ((target.age || 35) - 22) * .005 }); });
  E.on('parry', ({ point }) => { sinceHit = Math.min(sinceHit, 1); A.play('parry', { pos: point }); });
  E.on('death', ({ actor }) => { if (!actor?.pos) return; A.play('death', { pos: actor.pos, sex: actor.sex }); A.play('fall', { pos: actor.pos, delay: .7 }); if (G.state === 'play') setTimeout(() => { if (G.state === 'play' && !G.paused && (actor.counted || !G.show?.toll)) fromScreens('sting_kill'); }, 1600); });
  E.on('siren', () => { const s = G.world?.spots?.siren || tmp2.set(0, 32, -120); A.play('siren', { pos: s }); moodHold = 24; }); const tmp2 = new THREE.Vector3();
  E.on('surge', () => { if (!G.arena?.falls) A.play('roar', { pos: tmp2.set(0, 6, -110) }); moodHold = 30; });
  E.on('pickup', ({ actor, item }) => A.play(item?.def?.type === 'melee' && /knife|sword|machete|sickle/.test(item.id) ? 'whoosh_light' : 'pickup', { pos: actor?.pos })); E.on('craft', () => A.play('craft'));
  E.on('treat', ({ actor }) => A.play('cloth', { pos: actor?.pos })); E.on('match-start', () => { moodHold = 0; });
  E.on('betray', () => fromScreens('crowd_gasp')); E.on('yield', () => fromScreens('crowd_groan'));

  const setMood = m => { if (m !== mood) { mood = m; score?.set(m); } };
  function readDanger() { // 0 calm .. 1 fighting for your life
    let d = 0; const p = me(); if (!p?.pos) return 0; for (const r of G.rivals?.list || []) { if (!r.alive || p.allies?.has?.(r) || p.allies?.has?.(r.id)) continue; const e = r.pos ? r.pos.distanceTo(p.pos) : 99; if (e < 26) d = Math.max(d, (1 - e / 26) * (r.target === p || r.foe === p || r.state === 'fight' || r.state === 'attack' ? 1 : .45)); }
    for (const c of G.creatures?.list || []) { if (c.dead || c.alive === false || c.kind === 'leech') continue; const e = (c.pos || c.position)?.distanceTo?.(p.pos) ?? 99; if (e < 16) d = Math.max(d, (1 - e / 16) * .8); }
    if (sinceHit < 14) d = Math.max(d, 1 - sinceHit / 22); if ((p.health?.blood ?? 5) < 3.2) d = Math.max(d, .5); return d; }
  function quarter() { // four times a second
    const W = G.weather || {}, st = G.state, out = st === 'play' || st === 'dead' || st === 'won', p = me(), under = out && G.water && cam.y < (G.water.at?.(cam.x, cam.z) ?? G.water.level ?? -99) - .05;
    bus.master.gain.setTargetAtTime((G.settings.volume ?? .9) * (G.paused ? .35 : 1), ctx.currentTime, .15); bus.amb.gain.setTargetAtTime(1 - (A.quiet || 0) * .88, ctx.currentTime, .25); bus.mus.gain.setTargetAtTime(.3 * (1 - (A.quiet || 0) * .9), ctx.currentTime, .25); bus.wet.frequency.setTargetAtTime(under ? 420 : 20000, ctx.currentTime, .06); bus.send.gain.setTargetAtTime(out ? .16 : .42, ctx.currentTime, .4); for (const g of bus.fb) g.gain.setTargetAtTime(out ? .5 : .72, ctx.currentTime, .4);
    const rain = +W.rain || 0, wd = typeof W.wind === 'number' ? W.wind : W.wind?.length?.() ?? .2, high = Math.min(1, Math.max(0, (cam.y - 5) / 14));
    const dk = +W.dark || 0; if (out) listen(dk, rain); bed('forest', out ? .8 * (1 - rain * .5) * (1 - high * .3) * (1 - dk * .65) * (.25 + .75 * hush) : 0); bed('night', out ? dk * (1 - rain * .8) * (1 - high * .4) * hush : 0); bed('rain', out ? rain * 1.1 : 0); bed('wind', out ? Math.min(1.2, wd * .7 + high * .35 + .08 + (G.frost?.around || 0) * .6 + (G.frost?.falling ? .2 : 0)) : .05); bed('underwater', under ? 1 : 0); const sg = G.show?.pre?.stage; bed('crowd', out || st === 'menu' ? 0 : sg === 'trial' || sg === 'after' ? 0 : sg === 'launch' || sg === 'wait' ? 0 : sg === 'interview' ? .85 : sg === 'wings' ? .5 : sg === 'supper' || sg === 'scores' ? .12 : st === 'showcase' ? .5 : .7); bed('hum', sg === 'launch' ? .9 : sg === 'wait' || sg === 'trial' ? .5 : sg === 'interview' ? .25 : 0); if ((sg === 'supper' || sg === 'wings') && Math.random() < .16) A.play('clink', { pos: tmp.set(cam.x + Math.random() * 10 - 5, 1.1, cam.z - Math.random() * 6) });
    // Moving water: the nearest three places it can be heard from, plus the dam.
    if (out && G.water) { for (let i = 0; i < 3; i++) { const a = i * 2.1 + tick * .37, r = 5 + i * 4, x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r, w = G.water.at?.(x, z) ?? -99, dep = G.water.depth?.(x, w, z) ?? 0, h = G.world?.height?.(x, z) ?? 0, f = G.water.flow?.(x, z), sp = typeof f === 'number' ? f : f?.length?.() ?? .3; streams[i] ||= A.loop('stream', { pos: { x, y: w, z }, gain: 0 }); if (w > h + .05 || dep > .05) { streams[i].pos = streams[i].pos || {}; if (streams[i].want < .02) streams[i].move({ x, y: w, z }); streams[i].gain(Math.min(1, .25 + sp * .6)); } else streams[i].gain(0); } if (G.world?.start?.ring) { if (bedsOn.spill) bedsOn.spill.gain(0); } else bed('spill', .7, tmp2.set(Math.max(-60, Math.min(60, cam.x)), 6, -116)); } else { for (const s of streams) s?.gain(0); if (bedsOn.spill) bedsOn.spill.gain(0); }
    // Danger rises fast and falls slowly.
    const now = st === 'play' ? readDanger() : 0; danger = now > danger ? now : Math.max(now, danger - .012); moodHold -= .25; const ph = G.match?.phase;
    setMood(forced.mood || (st === 'menu' ? 'menu' : st === 'dead' ? 'dead' : st === 'won' ? 'won' : st !== 'play' ? 'hall' : ph === 'finale' && danger > .3 ? 'finale' : danger > .55 ? 'danger' : moodHold > 0 ? 'siren' : danger > .22 || ph === 'finale' ? 'tense' : (W.dark ?? 0) > .45 ? 'dusk' : 'calm'));
    if (out && !under && st === 'play') { birdT -= .25; if (birdT < 0) { birdT = 2.5 + Math.random() * 9; const a = Math.random() * 6.28, r = 14 + Math.random() * 20; tmp.set(cam.x + Math.cos(a) * r, cam.y + 4 + Math.random() * 8, cam.z + Math.sin(a) * r); const h = G.days?.hour ?? 12, first = h > 4.8 && h < 8; if (first) birdT *= .3; const q = Math.random(); if (q < hush + .1) A.play(q < .16 ? 'twig' : rain > .4 ? 'drip' : dk > .5 ? q < .7 ? 'frog' : 'owl' : dk > .25 && q > .8 ? 'heron' : 'bird', { pos: tmp, gain: danger > .6 ? .25 : .8 }); }
      if ((farT -= .25) < 0) { farT = (dk > .4 ? 24 : 55) + Math.random() * 50; far(dk, rain); }
      for (const b of G.world?.bridges || []) if (b.hp > 0 && b.a && b.b && (creakT -= .25) < 0) { tmp.lerpVectors(vec(b.a) || cam, vec(b.b) || cam, .5); if (tmp.distanceTo(cam) < 24) { A.play('bridge_creak', { pos: tmp, gain: .35 + wd * .5 }); creakT = 3 + Math.random() * 6; break; } } }
    for (const [k, r] of recent) if (ctx.currentTime - r.t > 5) recent.delete(k); if (p) body(p);
  }
  // The forest listens too. Insects and birds go quiet around anyone moving who is not a friend, and around wolves, before you can see them. Someone lying still gives nothing away.
  let hush = 1, farT = 30; function listen() { const p = me(); let to = 1; if (p?.pos) { const near = (o, r) => { const d = o.pos.distanceTo(p.pos); if (d < r) to = Math.min(to, d < r * .6 ? .08 : .08 + (d / r - .6) * 2.3); }; for (const o of G.rivals?.list || []) if (o.alive && !o.sleeping && !p.allies?.has(o) && (o.speed || o.vel?.length?.() || 0) > .4) near(o, 32); for (const c of G.creatures?.list || []) if (c.alive && c.kind === 'wolf') near(c, 40); } hush += (to - hush) * (to < hush ? .22 : .03); }
  /** Something a long way off, for ears that have nothing else to do. */
  function far(dk, rain) { if (danger > .4 || rain > .7) return; const a = Math.random() * 6.28, r = 45 + Math.random() * 30, q = Math.random(); tmp.set(cam.x + Math.cos(a) * r, cam.y + 3, cam.z + Math.sin(a) * r); if (dk > .4) A.play(q < .3 ? 'loon' : q < .5 ? 'timber' : q < .72 ? 'owl' : q < .86 ? 'splash' : 'brush', { pos: tmp, gain: q < .86 && q >= .72 ? .5 : 1 }); else A.play(q < .45 ? 'timber' : q < .8 ? 'heron' : 'brush', { pos: tmp, gain: .8 }); }
  Object.defineProperty(A, 'hush', { get: () => hush }); const bedsOn = {}; function bed(n, g, pos) { const h = bedsOn[n] ||= A.loop(n, { gain: 0, pos: pos && { x: pos.x, y: pos.y, z: pos.z } }); if (pos) h.move({ x: pos.x, y: pos.y, z: pos.z }); h.gain(g); }
  function body(p) { // your own heart and lungs, only when they matter
    if (G.state !== 'play' || !p.alive) return; const st = p.vitals?.stamina ?? 1, bl = p.health?.blood ?? 5, stress = Math.max(danger * .7, (4 - bl) * .6, (1 - st) * .7);
    heartT -= .25; if (stress > .42 && heartT <= 0) { heartT = 1.15 - Math.min(.7, stress * .6); A.play('heart', { gain: Math.min(1, (stress - .3) * 1.3), dry: true, rate: 1 + stress * .1 }); }
    breathT -= .25; if (st < .62 && breathT <= 0) { breathT = .55 + st * .9; breathIn = !breathIn; A.play(breathIn ? 'breath_in' : 'breath_out', { gain: 1.5 - st, rate: 1.25 - st * .3 }); } }
  A.reset = () => { danger = 0; hush = 1; farT = 30; sinceHit = 99; moodHold = 0; forced.mood = null; for (const h of [...loops]) if (!Object.values(bedsOn).includes(h) && !streams.includes(h)) h.stop(.1); for (const v of [...voices]) end(v, .05); };
  A.update = dt => {
    if (!ctx) return; if (!G.paused) sinceHit += dt; if (!worker && q.length) { const t = performance.now(); do { const j = q.shift(); got({ ...j, d: j.loop ? renderLoop(j.name) : renderSound(j.name) }); } while (q.length && performance.now() - t < 2); }
    if (ctx.state !== 'running') return; const e = G.camera.matrixWorld.elements, L = ctx.listener; cam.set(e[12], e[13], e[14]);
    if (L.positionX) { L.positionX.value = e[12]; L.positionY.value = e[13]; L.positionZ.value = e[14]; L.forwardX.value = -e[8]; L.forwardY.value = -e[9]; L.forwardZ.value = -e[10]; L.upX.value = e[4]; L.upY.value = e[5]; L.upZ.value = e[6]; } else { L.setPosition(e[12], e[13], e[14]); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
    for (const h of loops) if (!h.src && h.want > .01) start(h); score.update(dt); if ((tick += dt) - A._q > .25 || A._q === undefined || tick < A._q) { A._q = tick; quarter(); }
  };
  return A;
}
