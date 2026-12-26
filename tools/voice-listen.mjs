// node tools/voice-listen.mjs : the listening side without a browser. A made-up recogniser that pauses, gives up and repeats itself the way real ones do.
let R = null, runs = 0; class SR { start() { R = this; runs++; if (SR.dead) setTimeout(() => this.onend?.(), 1); } stop() { setTimeout(() => this.onend?.(), 2); } abort() {} }
globalThis.webkitSpeechRecognition = SR; const { createVoice, mic, stitch } = await import('../js/voice.js'); let bad = 0; const ok = (a, m) => { console.log((a ? 'ok   ' : 'FAIL ') + m); if (!a) bad++; }, sleep = ms => new Promise(r => setTimeout(r, ms));
const say = (...p) => R.onresult({ results: p.map(([t, fin, c = .9]) => Object.assign([{ transcript: t, confidence: c }], { isFinal: !!fin })) });
mic.state = 'granted'; const fresh = () => { runs = 0; SR.dead = false; return createVoice({ settings: {} }); };
ok(stitch(['i', 'i just', 'i just wanted to']) === 'i just wanted to', 'guesses sent as final are not repeated'); ok(stitch([' so my brother', ' he was ill']) === 'so my brother he was ill', 'separate pieces are joined');
let V = fresh(), p = V.listen(); say(['well i was', true]); R.onend(); say(['going to say', false]); ok(V.partial === 'well i was going to say', 'the words stay on the card across a pause'); R.onend(); say(['my brother', true]); V.stop(); let r = await p; ok(r.text === 'well i was going to say my brother' && r.source === 'speech' && runs === 3, 'two pauses, one answer: ' + r.text);
V = fresh(); p = V.listen(); R.onerror({ error: 'no-speech' }); await sleep(5); R.onend(); say(['sorry i was thinking', true]); V.stop(); r = await p; ok(r.text === 'sorry i was thinking' && V.fails === 0, 'a long silence before speaking is waited out');
V = fresh(); SR.dead = true; p = V.listen(); r = await p; ok(r.source === 'error' && runs === 3, 'a recogniser that keeps dying ends in the cards, not a loop');
V = fresh(); p = V.listen(); R.onerror({ error: 'not-allowed' }); R.onend(); r = await p; ok(r.source === 'error' && V.mode === 'cards', 'a refused microphone goes to the cards');
V = fresh(); p = V.listen(); V.stop(); r = await p; ok(r.source === 'silence', 'silence is silence'); V = fresh(); p = V.listen(); say(['i need', true]); V.reset(); r = await p; ok(!V.busy && runs === 1, 'a reset stops it for good');
console.log(bad ? bad + ' failed' : 'all passed'); process.exitCode = bad ? 1 : 0;
