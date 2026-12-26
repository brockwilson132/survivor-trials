// node tools/survival-save.mjs : hunger, poison and wild food come back from a saved match, and regrow at dawn. No browser.
import { boot } from './rivals-stubs.mjs';
let bad = 0; const ok = (c, name, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + name + '  ' + x); };
const G = await boot(), S = G.survival, F = S.forage, D = G.days, run = s => { for (let t = 0; t < s; t += .1) G.step(.1); }, wild = () => [...G.items.all].filter(i => i.def.wild && i.placed && !i.holder).length;
G.match.start({ quick: true, seed: 5, mode: 'short' }); ok(S.pace.starve === 1080 && S.pace.food === 1, 'short match pace', JSON.stringify(S.pace));
G.match.start({ quick: true, seed: 5, mode: 'long', days: 3 }); ok(S.pace.starve === 2100 && S.pace.food < 1, 'long match pace', JSON.stringify(S.pace)); run(60);
const a = G.rivals.list.find(r => r.alive), id = a.id; a.vitals.food = 0; a._starve = 700; a._tox = 33; a._faint = 2; F.hares = 2; F.standing = 0; run(2.2);
const was = { starve: a._starve, tox: a._tox, faint: a._faint, hares: F.hares, sites: F.sites.length, plants: wild(), standing: F.standing }, text = G.save.text(); run(20); G.match.toMenu(); G.save.apply(G.save.parse(text));
const b = G.rivals.list.find(r => r.id === id); ok(b._starve === was.starve && b._tox === was.tox && b._faint === was.faint, 'time on empty and poison come back', [b._starve, b._tox, b._faint].join(' '));
ok(F.hares === was.hares && F.sites.length === was.sites, 'hares and foraging spots come back', F.hares + ' ' + F.sites.length); G.step(.1); ok(wild() === was.plants && F.standing === wild(), 'the same plants stand', wild() + ' of ' + was.plants); ok(S.pace.starve === 2100, 'still the long pace');
for (const i of [...G.items.all]) if (i.def.wild && i.placed) G.items.remove(i); F.hares = 0; G.events.emit('dawn', { phase: 'dawn', day: 2, hour: 5 }); ok(F.standing > 5 && F.hares > 0, 'food grows back at dawn', F.standing + ' plants, ' + F.hares + ' hares');
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
