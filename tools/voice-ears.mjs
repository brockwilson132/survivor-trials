// node tools/voice-ears.mjs : listening without a button, without a browser. What counts as the player talking to somebody, and when the microphone is open.
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n, x); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let L = null, starts = 0; class SR { start() { L = this; starts++; } stop() { setTimeout(() => this.onend?.(), 2); } abort() {} }
Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: () => Promise.reject(new Error('none')) } }); globalThis.webkitSpeechRecognition = SR; const { createVoice, mic } = await import('../js/voice.js'), { createEars, judge, called, echoes } = await import('../js/voice-ears.js'), { createFree } = await import('../js/voice-free.js'), { createChat, createMemory } = await import('../js/voice-chat.js');
const F = createFree({ rng: Math.random, chat: createChat({ memory: createMemory('t'), rng: Math.random }) }), intent = t => F.intent(t, { conv: {} }), j = (t, o) => judge(t, { conf: .85, intent, ...o });
// first words to somebody
for (const t of ['hey', 'hello', 'hi there', 'are you okay', 'do you want to team up', 'have you got any food', 'i am not going to hurt you', 'who died', 'dorota wait', 'please help me', 'i have not eaten for two days', 'follow me']) ok('heard: ' + t, j(t) === 'take', j(t));
for (const t of ['um', 'the', 'uh huh', 'mm', 'and now the weather for tomorrow', 'the market closed lower on friday', 'coming up after the break', 'forty percent chance of rain in the north', 'two for the price of one this weekend only']) ok('left alone: ' + t, j(t) === 'ignore', j(t));
for (const t of ['do you want to', 'drop your weapon', 'i will kill you']) ok('too unclear to act on: ' + t, j(t, { conf: .3 }) === 'ignore');
// in the middle of a conversation
for (const t of ['yes', 'no', 'okay', 'north i think', 'my sister', 'a farm by the river', 'nothing much', 'so what now']) ok('goes on: ' + t, j(t, { engaged: true }) === 'take', j(t, { engaged: true }));
ok('mumbling gets a What', j('blorp the fen grizzle', { engaged: true, conf: .3 }) === 'what');
ok('a long speech with nobody in it is not yours', j('the minister said on tuesday that the new road would open in spring and that the cost had risen again since the last review of the project', { engaged: true }) === 'ignore');
// nothing that hurts anybody happens on a bad guess
for (const t of ['drop your weapon', 'i will kill you', 'our alliance is over', 'let us kill clive', 'back off', 'you are an idiot']) {
  ok('clear: ' + t, j(t, { engaged: true }) === 'take', j(t, { engaged: true })); ok('unclear: ' + t, j(t, { engaged: true, conf: .5 }) === 'what', j(t, { engaged: true, conf: .5 }));
  ok('only a guess: ' + t, j(t, { engaged: true, guess: true }) === 'what'); ok('from across the room: ' + t, j(t, { engaged: true, faint: true }) === 'ignore', j(t, { engaged: true, faint: true }));
}
// said to somebody's face, a step or two away: it needs no "you" in it. From further off, badly heard, only guessed or in the game's own words it is still nothing
for (const t of ['nice weather today', 'the bridge over there is broken']) { ok('to their face: ' + t, j(t, { front: true }) === 'take', j(t, { front: true })); ok('from further off: ' + t, j(t) === 'ignore', j(t)); ok('only a guess, to their face: ' + t, j(t, { front: true, guess: true }) === 'what'); ok('weaker than your voice: ' + t, j(t, { front: true, faint: true }) === 'ignore'); ok('hardly heard: ' + t, j(t, { front: true, conf: .3 }) === 'ignore'); }
ok('its own voices are not you', echoes('i was asleep in a tree badly', ['I was asleep in a tree. Badly.']) && !echoes('were you asleep in a tree', ['I was asleep in a tree. Badly.']) && j('here a bandage you should have said', { engaged: true, lines: ['Here, a bandage. You should have said something sooner.'] }) === 'ignore');
ok('a short yes is not an echo', !echoes('yes', ['Yes. Are you hurt?']));
ok('names', !!called('hey dorota') && called('dorota come here') === called('hey dorota') && !!called('dorota are you okay') && !called('dorota is dead') && !called('have you seen dorota'), [called('dorota come here'), called('dorota are you okay'), called('dorota is dead'), called('have you seen dorota')].join());
// the microphone itself
mic.state = 'granted'; const G = { settings: {}, input: { keys: new Set(), hands: { left: { down: {} } } }, ui: { toast() {} }, saveSettings() {} }, V = createVoice(G), E = createEars(G, V); let near = null, drops = 0; const got = [], what = [];
E.add(() => near && { key: near, pause: .25, judge: () => ({ engaged: got.length > 0, intent }), take: r => got.push([near, r.text]), what: r => what.push(r.text), drop: () => drops++ });
const say = (t, fin = true, c = .9) => L.onresult({ results: [Object.assign([{ transcript: t, confidence: c }], { isFinal: fin })] }), step = async s => { for (let i = 0; i < s * 50; i++) { E.update(.02); V.update(.02); await sleep(20); } };
await step(.2); ok('nobody near: the microphone is closed', starts === 0 && !V.busy && E.state === 'off');
near = 'a'; await step(.1); ok('close to somebody: it opens', V.busy && E.state === 'open'); say('hello', false); await step(.1); ok('a sign that something is heard', E.state === 'hear');
say('hello are you okay'); await step(.5); ok('a pause ends the turn', got[0]?.[1] === 'hello are you okay', JSON.stringify(got)); ok('and it goes on listening', V.busy);
say('do you want'); L.onend(); await step(.1); say('to team up'); await step(.5); ok('two parts, one line', got[1]?.[1] === 'do you want to team up', JSON.stringify(got[1]));
say('and now the weather forecast for the whole of the coming week with rain in most places and wind along the coast'); await step(.5); ok('a television is dropped', got.length === 2 && drops > 0, JSON.stringify(got));
say('come with me'); near = null; await step(.6); ok('looking away does not lose your last words', got.length === 3, JSON.stringify(got[2])); await step(1.6); ok('walking off closes it', !V.busy && !V.kept && E.state === 'off'); { const n = starts; await step(.4); ok('and it stays closed', starts === n); }
near = 'a'; await step(.1); { const u = {}; V.mouth(u, 'Stay close to me and be quiet.'); u.onstart(); await step(.1); ok('it waits while the game speaks', !V.busy); u.onend(); await step(1.2); ok('then listens again', V.busy); say('stay close to me and be quiet'); await step(.5); ok('and drops what the game said', got.length === 3, JSON.stringify(got[3])); }
E.mute(); await step(.2); ok('muted: closed', !V.busy && G.settings.voice === false); E.mute(); await step(.2); ok('and on again', V.busy);
G.input.xr = true; const D = G.input.hands.left.down, tap = async () => { D.a = true; await step(.06); D.a = false; await step(.08); };
await tap(); ok('one press changes nothing', !E.muted); await tap(); ok('two quick presses of X mute', E.muted && !V.busy); await step(.6); await tap(); await tap(); ok('and unmute', !E.muted);
D.a = true; await step(.6); D.a = false; await step(.1); D.a = true; await step(.1); D.a = false; ok('holding to talk is not a press', !E.muted);
G.settings.talk = 'hold'; await step(.8); ok('hold to talk: never opens by itself', !V.busy); { const p = V.listen(); say('hello'); V.stop(); L.onend(); ok('but the button works', (await p).text === 'hello'); }
G.settings.talk = 'free'; await step(.2); { const p = V.listen(); ok('the button takes over from listening', V.busy && !V.auto); say('over here'); V.stop(); L.onend(); ok('and hears you', (await p).text === 'over here'); }
await step(1); L.onerror({ error: 'network' }); L.onend(); await step(1.2); L.onerror({ error: 'network' }); L.onend(); await step(.2); ok('no connection: the cards', V.mode === 'cards' && !E.free); V.mend(); ok('and another try later', V.mode === 'speech'); await step(1.2);
ok('open again', V.busy); G.paused = true; await sleep(700); ok('paused: closed', !V.busy); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
