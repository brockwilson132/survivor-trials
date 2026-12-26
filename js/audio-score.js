// Original score: four quiet stems that fade in and out with danger, plus a few long notes chosen as it goes.
// Tuned low on D with a flattened second and a raised fourth. No melody repeats exactly.
const D = 73.42, SCALE = [0, 1, 5, 6, 7, 10, 12, 13], hz = n => D * Math.pow(2, n / 12), LEN = 16;
// What each mood asks of the stems: [low drone, glass, strings, drum], and how often a lone note is played.
export const MOODS = {
  off: [0, 0, 0, 0, 0], menu: [.5, .55, 0, 0, .16], hall: [.35, .25, 0, .12, .05], calm: [.22, .22, 0, 0, .06], dusk: [.34, .3, .06, 0, .08], tense: [.6, .1, .34, .16, .03],
  danger: [.7, 0, .62, .75, 0], siren: [.85, 0, .5, .45, 0], finale: [.8, .16, .55, .85, .04], dead: [.55, .4, .12, 0, .05], won: [.4, .75, 0, 0, .2],
};
function stem(kind) {
  const sr = 24000, c = new OfflineAudioContext(1, (LEN + 2) * sr, sr), out = c.createGain(); out.connect(c.destination); out.gain.value = kind === 'drum' ? .8 : .3;
  const osc = (type, f, g, t0 = 0, t1 = LEN + 2, a = .4, det = 0, to = out) => { const o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(g, t0 + a); v.gain.setValueAtTime(g, Math.max(t0 + a, t1 - a)); v.gain.linearRampToValueAtTime(0, t1); o.connect(v).connect(to); o.start(t0); o.stop(t1); return o; };
  const lp = (f, q = .7) => { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; b.connect(out); return b; };
  if (kind === 'drone') { const f = lp(210); for (const [n, g, d] of [[0, .5, -4], [0, .5, 5], [-12, .5, 0], [7, .2, 3]]) osc('sawtooth', hz(n), g, 0, LEN + 2, .01, d, f); f.frequency.setValueAtTime(140, 0); f.frequency.linearRampToValueAtTime(330, LEN / 2); f.frequency.linearRampToValueAtTime(140, LEN); }
  if (kind === 'glass') for (const [t, n, L] of [[0, 24, 6], [1.5, 31, 6], [5, 30, 6], [7.5, 36, 5], [10, 29, 6], [11, 25, 5]]) for (const [m, g] of [[1, .22], [2.01, .07], [3.98, .03]]) osc('sine', hz(n) * m, g, t, t + L, L * .42, (t * 7) % 9 - 4);
  if (kind === 'strings') { const f = lp(1250, .5); for (const [n, d] of [[12, -7], [12, 8], [13, -5], [13, 6], [18, 3]]) { const o = osc('sawtooth', hz(n), .16, 0, LEN + 2, .01, d, f), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.1 + d * .05; lg.gain.value = 7; l.connect(lg).connect(o.detune); l.start(); } }
  if (kind === 'drum') { // a slow uneven hit in five: skin first, then a dry wooden answer
    const hit = (t, f, g, L) => { const o = c.createOscillator(), v = c.createGain(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + L); o.connect(v).connect(out); o.start(t); o.stop(t + L); };
    const b = LEN / 20; for (let i = 0; i < 20; i++) { const s = i % 5; if (s === 0) hit(i * b, 52, .95, .6); if (s === 3) hit(i * b, 58, .5, .45); if (i % 10 === 7) hit(i * b, 180, .16, .08); if (s === 4 && i > 9) hit(i * b + b / 2, 205, .12, .07); } }
  return c.startRendering();
}
const loopable = (ctx, b) => { const sr = b.sampleRate, n = LEN * sr, x = 2 * sr, s = b.getChannelData(0), o = ctx.createBuffer(1, n, sr), d = o.getChannelData(0); let m = .001; for (let i = 0; i < n; i++) { const u = i / x; d[i] = u < 1 ? s[i] * Math.sqrt(u) + s[i + n] * Math.sqrt(1 - u) : s[i]; m = Math.max(m, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= .7 / m; return o; };

export function createScore(ctx, out) {
  const kinds = ['drone', 'glass', 'strings', 'drum'], gains = []; let ready = false, mood = 'off', level = MOODS.off, next = 0;
  const S = { get mood() { return mood; }, get ready() { return ready; }, kinds,
    async build() { for (let i = 0; i < 4; i++) { const b = loopable(ctx, await stem(kinds[i])), s = ctx.createBufferSource(), g = gains[i] = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(out); s.start(ctx.currentTime + .1); } ready = true; S.set(mood, true); },
    set(m, force) { if (!MOODS[m] || m === mood && !force) return; const up = MOODS[m][3] > level[3]; mood = m; level = MOODS[m]; for (let i = 0; i < gains.length; i++) gains[i].gain.setTargetAtTime(level[i], ctx.currentTime, up ? .9 : 3.2); },
    update(dt) { next -= dt; if (next > 0 || !level[4] || ctx.state !== 'running') return; next = 1.5 + Math.random() * 1.1 / level[4]; const f = hz(24 + SCALE[Math.random() * SCALE.length | 0]), t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + 3.6); o.connect(g).connect(out); o.start(t); o.stop(t + 3.7); } };
  return S;
}
