// The line to the AI models: keys, one request at a time to whoever has room, and the limits. Knows nothing about the game.
// Free services come first: Google Gemini, Groq and OpenRouter's free models. Claude costs money, or uses the credit that comes with a plan, so it fills the gaps under a limit for each match, day and month.
// Keys are kept in this browser's storage only. They are never logged, never put in a saved match, and each is only ever sent to its own company.
const TRY = { gemini: 'https://generativelanguage.googleapis.com/v1beta/openai/', groq: 'https://api.groq.com/openai/v1/', openrouter: 'https://openrouter.ai/api/v1/', claude: 'https://api.anthropic.com/v1/' };
const STORE = { gemini: 'survivortrials.geminikey', groq: 'survivortrials.groqkey', openrouter: 'survivortrials.orkey', claude: 'survivortrials.aikey' }, SPEND = 'survivortrials.aiused', PAID = 'survivortrials.aipaid', FINE = 'survivortrials.aisonnet';
const FIND = { gemini: /AIza[\w-]{30,}|AQ\.[\w.-]{20,}/, groq: /gsk_[A-Za-z0-9]{20,}/, openrouter: /sk-or-[\w-]{20,}/, claude: /sk-ant-[\w-]{20,}/ };
export const NAMES = { gemini: 'Gemini', groq: 'Groq', openrouter: 'OpenRouter', claude: 'Claude' };
/** rpm, tpm: requests and tokens a minute. rpd, tpd: a day. These are our own ceilings, at or under what each company says; Google no longer prints its free limits, so those are what people read in AI Studio in autumn 2026; Gemma's are set well under.
 *  pool: models that share one allowance. effort: the least thinking the model allows, because a slow answer is no use here. think: room for it. Checked on 26 December 2026. */
export const MODELS = [
  { on: 'gemini', id: 'gemini-3.5-flash-lite', by: 'Gemini Flash-Lite', effort: 'minimal', think: 200, rpm: 12, tpm: 200000, rpd: 500 },
  { on: 'gemini', id: 'gemini-3.1-flash-lite', by: 'Gemini 3.1 Flash-Lite', effort: 'minimal', think: 200, rpm: 12, tpm: 200000, rpd: 500 }, // Google closes this one on 7 May 2027
  { on: 'gemini', id: 'gemini-3.6-flash', by: 'Gemini Flash', effort: 'low', think: 600, rpm: 5, tpm: 200000, rpd: 20 },
  { on: 'gemini', id: 'gemini-3.8-flash', by: 'Gemini 3.8 Flash', effort: 'low', think: 600, rpm: 5, tpm: 200000, rpd: 20 },
  { on: 'gemini', id: 'gemma-4-31b-it', by: 'Gemma 31B', effort: 'minimal', think: 300, rpm: 15, tpm: 15000, rpd: 1500, loose: true }, // Google's open models: far more of them a day, on the same key
  { on: 'gemini', id: 'gemma-4-26b-a4b-it', by: 'Gemma 26B', effort: 'minimal', think: 300, rpm: 15, tpm: 15000, rpd: 1500, loose: true },
  { on: 'groq', id: 'openai/gpt-oss-120b', by: 'GPT-OSS 120B', effort: 'low', think: 350, rpm: 10, tpm: 8000, rpd: 100, tpd: 200000 },
  { on: 'groq', id: 'openai/gpt-oss-20b', by: 'GPT-OSS 20B', effort: 'low', think: 350, rpm: 10, tpm: 8000, rpd: 100, tpd: 200000 },
  { on: 'groq', id: 'qwen/qwen3.8-27b', by: 'Qwen', effort: 'none', think: 0, rpm: 10, tpm: 8000, rpd: 100, tpd: 200000 },
  { on: 'openrouter', id: 'nvidia/nemotron-3-ultra-550b-a55b:free', by: 'Nemotron', effort: 'none', think: 0, rpm: 18, rpd: 50, pool: 'orfree', loose: true },
  { on: 'openrouter', id: 'z-ai/glm-5.3:free', by: 'GLM', effort: 'low', think: 500, rpm: 18, rpd: 50, pool: 'orfree' },
  { on: 'claude', id: 'claude-haiku-5-5', by: 'Claude Haiku', price: [.1, .5], hit: .1, think: 0, rpm: 40, tpm: 40000, rpd: 3000 },
  { on: 'claude', id: 'claude-sonnet-5-6', by: 'Claude Sonnet', price: [2, 10], hit: .05, think: 500, rpm: 20, tpm: 40000, rpd: 500, few: 2 }, // cannot be told not to think. For two people at most, and never in place of somebody else's model
];
export const HAIKU = MODELS.find(m => m.id === 'claude-haiku-5-5');
/** Claude is the only one that costs anything. These are dollars; the limit set on Anthropic's own page stands behind them. */
export const CAPS = { matchUsd: .5, dayUsd: 2, monthUsd: 15 };

const box = () => { try { return globalThis.localStorage || null; } catch { return null; } }, read = k => { try { return box()?.getItem(k) || ''; } catch { return ''; } }, write = (k, v) => { try { v ? box()?.setItem(k, v) : box()?.removeItem(k); return !!box(); } catch { return false; } };
const now = () => performance.now() / 1000, DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });
let dayAt = -99, dayIs = ''; /** Google's day ends at midnight in California, so that is the day everything is counted by. */ const today = () => { if (now() - dayAt > 5) { dayAt = now(); dayIs = DAY.format(new Date()); } return dayIs; };
let memo = null; const broken = {}, woe = {}; // woe: how many requests in a row a service has failed, and why the last one did. broken: why a service is not being used, until its key is changed or the page is opened again
const keys = () => memo ||= Object.fromEntries(Object.entries(STORE).map(([s, k]) => [s, read(k)])), SERVICES = Object.keys(STORE);
const headers = (s, key) => s === 'claude' ? { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' } : { 'content-type': 'application/json', authorization: 'Bearer ' + key };

/** What went wrong. stop: this key is no use until something is changed. day: the free allowance is used up. shape: the model did not like how it was asked. rest: seconds to leave it alone. */
function trouble(s, status, body, after) {
  const e = Array.isArray(body) ? body[0]?.error : body?.error, m = String(e?.message || ''), all = JSON.stringify(e || ''), code = e?.details?.error_code || '', name = NAMES[s];
  if (s === 'claude') {
    if (/^CORS requests are not allowed/.test(m)) return { stop: true, why: 'This Claude account does not allow use from a browser' };
    if (status === 402 || /credit balance|billing/i.test(m)) return { stop: true, why: 'The Claude account has no credit left' };
    if (code === 'enforced_spend_limit_reached' || status === 400 && /usage limit|spend/i.test(m)) return { stop: true, why: 'The spending limit has been reached' };
    if (status === 400 && /workspace/i.test(m)) return { stop: true, why: 'Make the key for one workspace, not the whole organization' };
    if (status === 403 || status === 404) return { stop: true, why: 'This key is not allowed to use the model' };
    if (status === 400 || status === 413) return { stop: true, why: 'The request was turned down' };
  }
  if (status === 401 || /API[_ ]key (not valid|invalid|expired)|API_KEY_INVALID/i.test(all)) return { stop: true, why: `The ${name} key was not accepted. It may be deleted, expired or cut short` };
  if (/reported as leaked/i.test(m)) return { stop: true, why: `${name} has blocked this key because it was seen in public. Make a new one` };
  if (s === 'gemini' && status === 403 && /denied access/i.test(m)) return { stop: true, why: 'Google does not allow this account free use. Its projects page in AI Studio says why' };
  if (s === 'gemini' && status === 400 && /location is not supported/i.test(m)) return { stop: true, why: 'Google does not offer Gemini where this device is' };
  if (s === 'gemini' && status === 400 && /billing/i.test(m)) return { stop: true, why: 'Google wants billing turned on for this key' };
  if (s === 'groq' && status === 403 && /network settings/i.test(m)) return { stop: true, why: 'Groq does not accept this network. A VPN can cause that' };
  if (status === 402) return { day: true, why: `${name} wants payment, so it is left alone` };
  if (status === 429) { const wait = after || +(m.match(/in (?:(\d+)m)?([\d.]+)s/)?.slice(1).reduce((n, x, i) => n + (+x || 0) * (i ? 1 : 60), 0)) || 0; return /per ?day|daily|quota_exceeded|\b[RT]PD\b/i.test(all) || wait > 900 ? { day: true, why: `Today’s free use of ${name} is finished`, rest: wait } : { why: 'Too many requests at the moment', rest: wait || 30 }; }
  if (status === 400 || status === 422) return { shape: true, why: 'The request was turned down' };
  if (status === 403 || status === 404 || status === 413) return { why: 'This model cannot be used with this key', rest: 3600 };
  return { why: `${name} is not answering at the moment`, rest: 0 };
}

export const aiKey = {
  get has() { return SERVICES.some(s => keys()[s]); }, get on() { return SERVICES.filter(s => keys()[s]); }, changed: null,
  /** Set only when nothing works: one bad key among several is no reason to alarm anybody. */
  get why() { const L = aiKey.on; return L.length && L.every(s => broken[s]) ? broken[L[0]] : ''; }, whyOf: s => broken[s] || (woe[s]?.n >= 3 ? `having trouble. ${woe[s].why}` : ''),
  /** Claude may decide for people as well as talk. Adding a Claude key turns it on, inside CAPS; the title page can turn it off. */
  get paid() { return read(PAID) !== '0'; }, set paid(v) { write(PAID, v ? '' : '0'); aiKey.changed?.(); },
  /** Two people may think with Sonnet, which costs about thirty times as much a time. Off until the player says so. */
  get fine() { return read(FINE) === '1'; }, set fine(v) { write(FINE, v ? '1' : ''); aiKey.changed?.(); },
  /** Takes whatever was pasted and finds every key in it. */
  set(raw) {
    const s = String(raw || '').replace(/(^|[^\w.-])(?=AQ\.)|(?=AIza|gsk_|sk-or-|sk-ant-)/g, '$1|').replace(/\s+/g, ''), got = SERVICES.filter(n => FIND[n].test(s)); if (!got.length) return { ok: false, why: s ? 'That is not a key this game knows. It takes Gemini, Groq, OpenRouter and Claude keys' : 'Nothing was copied yet' };
    if (/sk-ant-admin/.test(s)) return { ok: false, why: 'That is an admin key. Make an ordinary API key instead' };
    for (const n of got) { const k = s.match(FIND[n])[0]; if (!write(STORE[n], k)) return { ok: false, why: 'This browser would not store the key' }; keys()[n] = k; delete broken[n]; delete woe[n]; for (const m of MODELS) if (m.on === n) health.delete(m.id); }
    aiKey.changed?.(); return { ok: true, why: '', got };
  },
  /** Without a name, every key goes: whoever presses Remove wants nothing left behind. */
  remove(s) { for (const n of s ? [s] : SERVICES) { write(STORE[n], ''); keys()[n] = ''; delete broken[n]; delete woe[n]; } if (!s || s === 'claude') { write(PAID, ''); write(FINE, ''); } aiKey.changed?.(); },
  /** Everything there is to carry to another browser, and taking it in there. Only minds-send.js uses these, and it never lets the first one out unscrambled. */
  out: () => ({ keys: SERVICES.map(s => keys()[s]).filter(Boolean), paid: aiKey.paid, fine: aiKey.fine }),
  take(d) { const r = aiKey.set((Array.isArray(d?.keys) ? d.keys : []).join(' ')); if (r.ok && r.got.includes('claude')) { aiKey.paid = d.paid !== false; aiKey.fine = !!d.fine; } return r.got || []; },
  /** Asks each service something small, so a problem shows on the title page and not in a match. Only Claude's costs anything (far less than a cent).
   *  Gemini and Groq are asked for a real answer, the way a match asks: they list their models even to a key that may not use them. */
  async check(which = aiKey.on) {
    const L = await Promise.all(which.map(async s => { if (s === 'gemini' || s === 'groq') return tryAll(s); const o = { headers: headers(s, keys()[s]), signal: AbortSignal.timeout(12000) };
      try { const r = s === 'claude' ? await fetch(TRY.claude + 'messages', { ...o, method: 'POST', body: JSON.stringify({ model: HAIKU.id, max_tokens: 8, thinking: { type: 'disabled' }, messages: [{ role: 'user', content: 'Say yes.' }] }) }) : await fetch(TRY[s] + (s === 'openrouter' ? 'key' : 'models'), o), b = await r.json().catch(() => null);
        if (!r.ok) { const t = trouble(s, r.status, b, 0); if (t.stop) broken[s] = t.why; return { s, ok: false, why: t.why }; }
        delete broken[s]; if (s === 'openrouter' && b?.data) use.more = b.data.is_free_tier === false; return { s, ok: true }; } catch { return { s, ok: false, why: 'No connection. The key is kept and will be tried again' }; } }));
    aiKey.changed?.(); const bad = L.filter(x => !x.ok); return { ok: !!L.length && !bad.length, why: bad.map(x => bad.length < L.length || L.length > 1 ? `${NAMES[x.s]}: ${x.why}` : x.why).join('. ') || (L.length ? '' : 'No key'), some: L.filter(x => x.off?.length).map(x => `Not answering now: ${x.off.join(', ')}`).join('. '), list: L };
  },
};

/** Every free model of a service, once each. One that turns down the way it was asked is asked again more simply, which it then remembers. */
async function tryAll(s) {
  delete broken[s]; const L = await Promise.all(MODELS.filter(m => m.on === s).map(async m => { let o; for (let i = 0; i < 3; i++) { const was = state(m).plain; o = await line.ask({ model: m, system: 'Answer only with JSON of the form {"say": "yes"}.', user: 'Say yes.', schema: { type: 'object', properties: { say: { type: 'string' } }, required: ['say'], additionalProperties: false }, tokens: 40, wait: 12000, read: t => /yes/i.test(t) || null }); if (o.ok || state(m).plain === was) break; } return { m, o }; }));
  const ok = L.some(x => x.o.ok), sad = L.find(x => !x.o.ok && !/^(slow|no connection)$/.test(x.o.why)) || L.find(x => !x.o.ok); if (ok) delete woe[s];
  return { s, ok, why: ok ? '' : L.every(x => x.o.why === 'no connection') ? 'No connection. The key is kept and will be tried again' : broken[s] || plainly(sad.o.why), off: ok ? L.filter(x => !x.o.ok).map(x => x.m.by) : [] };
}
/** A reason as somebody would say it. */
const plainly = why => ({ slow: 'It takes too long to answer', 'no connection': 'It cannot be reached', unusable: 'Its answers make no sense to the game', empty: 'Its answers are empty' })[why] || (/ /.test(why) ? why : 'It would not answer');

// --- what has been used. The day is kept in this browser and counts every match; a minute is only remembered while the page is open.
const pool = m => m.pool || m.id;
const use = { get day() { try { const d = JSON.parse(read(SPEND) || '{}'); const mon = today().slice(0, 7), m = d.mon === mon ? { mon, spent: d.spent || 0 } : { mon, spent: 0 }; return d.day === today() ? { ...d, ...m } : { day: today(), usd: 0, by: {}, more: d.more, ...m }; } catch { return { day: today(), usd: 0, by: {}, mon: today().slice(0, 7), spent: 0 }; } },
  put(f) { const d = use.day; f(d); write(SPEND, JSON.stringify(d)); }, get more() { return !!use.day.more; }, set more(v) { use.put(d => { d.more = !!v; }); } };
const recent = new Map(), minute = m => { const L = (recent.get(pool(m)) || []).filter(x => now() - x.t < 61); recent.set(pool(m), L); return L; };
const health = new Map(), state = m => { let h = health.get(m.id); if (!h) health.set(m.id, h = { bad: 0, until: 0, plain: 0, junk: 0, sulk: 0 }); return h; };
const rpd = m => m.pool === 'orfree' && use.more ? 1000 : m.rpd, SIZE = 1100, /** a whole day of a model, in requests: whichever of its two limits comes first */ whole = m => Math.min(rpd(m), m.tpd ? Math.floor(m.tpd / SIZE) : 1e9);
export const meter = { match: { n: 0, usd: 0, by: {} }, get day() { return use.day; }, /** dollars this month, by our own count */ get month() { return use.day.spent; }, reset() { meter.match = { n: 0, usd: 0, by: {} }; },
  count(m, tokens, usd) { const p = pool(m), a = meter.match; a.n++; a.usd += usd; a.by[m.id] = (a.by[m.id] || 0) + 1; const x = { t: now(), n: tokens }; minute(m).push(x); use.put(d => { const u = d.by[p] ||= [0, 0]; u[0]++; u[1] += tokens; d.usd += usd; d.spent += usd; }); return x; },
  fix(m, x, was, tokens, usd) { x.n = tokens; meter.match.usd += usd - was[1]; use.put(d => { const u = d.by[pool(m)] ||= [0, 0]; u[1] += tokens - was[0]; d.usd += usd - was[1]; d.spent += usd - was[1]; }); } };

const JUNK = 3; // failures, or answers that make no sense, in a row before a model is left alone
export const line = {
  services: SERVICES, reset() { for (const h of health.values()) { h.bad = h.junk = h.sulk = 0; if (!h.day) h.until = 0; } },
  /** Models that could be asked with the keys there are. `talk`: a Claude key alone has always been enough for conversation. */
  models: talk => MODELS.filter(m => keys()[m.on] && !broken[m.on] && (m.on !== 'claude' || (aiKey.paid || talk) && (!m.few || aiKey.fine))),
  /** How many more requests this model can take today. */
  left(m) { const u = use.day.by[pool(m)] || [0, 0], h = state(m); if (h.day && now() < h.until) return 0; if (m.price && (meter.match.usd >= CAPS.matchUsd || use.day.usd >= CAPS.dayUsd || use.day.spent >= CAPS.monthUsd)) return 0; return Math.max(0, Math.min(rpd(m) - u[0], m.tpd ? Math.floor((m.tpd - u[1]) / SIZE) : 1e9)); },
  /** Is there room this minute? `keep` leaves a part of the day's allowance for things that matter more. */
  room(m, tokens = SIZE, keep = 0) { if (now() < state(m).until || globalThis.navigator?.onLine === false || line.left(m) <= whole(m) * keep) return false; const L = minute(m); return L.length < m.rpm && (!m.tpm || L.reduce((n, x) => n + x.n, 0) + tokens <= m.tpm); },
  /** Who should answer: the person's own model if it can, otherwise the one with most to spare. Free before paid. */
  choose(own, talk, keep = 0, not = null) { const L = line.models(talk).filter(m => m !== not && line.room(m, SIZE, keep)); if (own && L.includes(own)) return own; return L.filter(m => !m.few).sort((a, b) => (a.price ? 1 : 0) - (b.price ? 1 : 0) || line.left(b) / whole(b) - line.left(a) / whole(a))[0] || null; },
  /** Who should answer the player: Claude Haiku when there is a key for it, because it is quick and good at talking and the free companies give few answers a day. Otherwise as above. */
  speaker(own, not = null) { return not !== HAIKU && line.models(true).includes(HAIKU) && line.room(HAIKU) ? HAIKU : line.choose(own, true, 0, not); },
  /** Requests left today over everything there is a key for, without the part that is kept back. */
  spare: keep => { const seen = new Set(); let n = 0; for (const m of line.models(false)) { if (seen.has(pool(m))) continue; seen.add(pool(m)); n += Math.max(0, line.left(m) - whole(m) * keep); } return n; },
  /** Why nobody is getting an answer, when that is so for every key there is; otherwise nothing. Being out of free use is not trouble. */
  trouble() { const L = aiKey.on.filter(s => s !== 'claude' || aiKey.paid); return L.length && L.every(s => broken[s] || woe[s]?.n >= 4) ? `${NAMES[L[0]]}: ${broken[L[0]] || woe[L[0]].why}` : ''; },
  ready: talk => line.models(talk).some(m => line.left(m) > 0),

  /** One request. Never throws. {ok, text, value, why, ms, usd, tokens: [in, out, cached]}. `why` is 'slow', 'dropped', 'unusable' or a sentence.
   *  read: turns the text into what the caller can use, or null when it makes no sense. Always pass it: a model that keeps answering nonsense is left alone for a while, longer each time. */
  async ask({ model: m, system, user, schema, tokens = 220, wait = 8000, signal, read }) {
    const h = state(m), t0 = now(), out = { ok: false, text: '', value: null, why: '', ms: 0, usd: 0, tokens: [0, 0, 0] }, a = new AbortController(), drop = () => a.abort(); let late = false; const timer = setTimeout(() => { late = true; a.abort(); }, wait); signal?.addEventListener('abort', drop);
    // until the answer says what it used, count it as if it had used the most it can
    // (Claude: about 2.5 characters to a token, and the form of the answer is explained to it at our cost)
    const size = Math.ceil((system.length + user.length + (schema && m.price ? JSON.stringify(schema).length : 0)) / (m.price ? 2.5 : 4)), most = [size + tokens + m.think, m.price ? (size * m.price[0] + (tokens + m.think) * m.price[1]) / 1e6 : 0], entry = meter.count(m, ...most); let real = most;
    const sulk = () => { h.until = now() + Math.min(900, 60 * 2 ** h.sulk++); }, rest = (why, s) => { out.why = why; if (s) h.until = now() + s; else if (++h.bad >= JUNK) { h.bad = 0; sulk(); } };
    const junk = why => { out.ok = false; out.why = why; if (++h.junk >= JUNK) { h.junk = 0; sulk(); } return out; };
    try {
      const strict = schema && h.plain < 1 && !m.loose, body = m.on === 'claude' ? { model: m.id, max_tokens: tokens + m.think, ...(!m.think && { thinking: { type: 'disabled' } }), output_config: { effort: 'low', ...(schema && { format: { type: 'json_schema', schema } }) }, system: schema ? [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }] : system, messages: [{ role: 'user', content: user }] }
        : { model: m.id, [m.on === 'groq' ? 'max_completion_tokens' : 'max_tokens']: tokens + m.think, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], ...(h.plain < 2 && (m.on === 'openrouter' ? { reasoning: { effort: m.effort, exclude: true } } : { reasoning_effort: m.effort })), ...(strict && { response_format: { type: 'json_schema', json_schema: { name: 'decision', strict: true, schema } } }) };
      const r = await fetch(TRY[m.on] + (m.on === 'claude' ? 'messages' : 'chat/completions'), { method: 'POST', headers: headers(m.on, keys()[m.on]), signal: a.signal, body: JSON.stringify(body) }), b = await r.json().catch(() => null), e = !r.ok ? r.status : b?.error ? +b.error.code || 502 : 0;
      if (e) { real = [0, 0]; const t = trouble(m.on, e, b, +r.headers.get('retry-after') || 0);
        if (t.stop) { broken[m.on] = out.why = t.why; aiKey.changed?.(); } else if (t.shape && h.plain < 2) { h.plain++; out.why = t.why; } // ask more simply next time
        else if (t.day) { rest(t.why, Math.max(3600, t.rest || 0)); h.day = true; for (const o of MODELS) if (o !== m && m.pool && o.pool === m.pool) Object.assign(state(o), { until: h.until, day: true }); } else rest(t.why, t.shape ? 3600 : t.rest); return out; }
      const u = b?.usage || {}, c = b?.choices?.[0], cl = m.on === 'claude', hit = (cl ? u.cache_read_input_tokens : u.prompt_tokens_details?.cached_tokens) || 0; h.bad = 0; h.day = false;
      out.tokens = cl ? [(u.input_tokens || 0) + hit + (u.cache_creation_input_tokens || 0), u.output_tokens || 0, hit] : [u.prompt_tokens || 0, Math.max(u.completion_tokens || 0, (u.total_tokens || 0) - (u.prompt_tokens || 0)), hit];
      if (out.tokens[0]) real = [out.tokens[0] + out.tokens[1], m.price ? ((out.tokens[0] - hit * (1 - (m.hit ?? 1)) + (u.cache_creation_input_tokens || 0) * .25) * m.price[0] + out.tokens[1] * m.price[1]) / 1e6 : 0];
      const end = cl ? b?.stop_reason : c?.finish_reason; out.text = cl ? (b?.content || []).filter(x => x.type === 'text').map(x => x.text).join(' ') : typeof c?.message?.content === 'string' ? c.message.content.replace(/<(think|thought)>[\s\S]*?<\/\1>/g, '') : '';
      if (cl ? end !== 'end_turn' && end !== 'max_tokens' : end === 'content_filter' || c?.message?.refusal) { out.text = ''; return junk(end || 'refused'); }
      if (!out.text.trim()) return junk('empty'); if (read) { try { out.value = read(out.text); } catch (e) { console.error('reading an answer', e); } if (out.value == null) return junk('unusable'); } h.junk = h.sulk = 0; out.ok = true; return out;
    } catch { if (signal?.aborted) out.why = 'dropped'; else rest(late ? 'slow' : 'no connection'); return out; }
    finally { if (out.ok) delete woe[m.on]; else if (out.why !== 'dropped' && !/^(Too many|Today)/.test(out.why)) { const w = woe[m.on] ||= { n: 0 }; w.n++; w.why = plainly(out.why); } clearTimeout(timer); signal?.removeEventListener('abort', drop); meter.fix(m, entry, most, ...real); out.usd = real[1]; out.ms = Math.round((now() - t0) * 1000); }
  },
};
