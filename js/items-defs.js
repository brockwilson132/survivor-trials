// Every object in the game: what it is, how heavy and long, what it is worth and what it does to a person.
// dmg is the harm of a full, committed, well-landed blow: 1 ruins a body part outright. mass kg, length m, dens g/ml (under 1 floats), value 0..1.
// reach is grip to tip. hold: 'grip' lies along the fist (blade past the thumb, edge at the knuckles), 'aim' points where the knuckles point.
const D = {}, T = (type, id, name, mass, length, value, o = {}) => { D[id] = { id, name, type, mass, length, value, dmg: { cut: 0, blunt: 0, pierce: 0, ...(o.dmg || {}) }, reach: length * .5, dens: 1.4, hold: 'grip', ...o, dmg: { cut: 0, blunt: 0, pierce: 0, ...(o.dmg || {}) } }; };
const d = (cut, blunt, pierce) => ({ cut, blunt, pierce });
// Weapons
const BOW = 'Close your other hand on the string, pull back, let go';
T('bow', 'recurve', 'Recurve bow', 1.05, 1.56, .82, { dmg: d(0, .12, 0), dens: .8, hold: 'aim', reach: .2, ammo: 'arrow', tip: BOW, grip: { axis: [0, 1, 0], edge: [0, 0, -1] } });
T('bow', 'compound', 'Compound bow', 1.85, .86, .95, { dmg: d(0, .16, 0), dens: 1.6, hold: 'aim', reach: .2, ammo: 'arrow', tip: BOW, grip: { axis: [0, 1, 0], edge: [0, 0, -1] } });
T('bow', 'slingshot', 'Slingshot', .22, .22, .42, { dmg: d(0, .06, 0), hold: 'grip', reach: .13, ammo: 'stone', tip: 'Close your other hand behind the fork, pull back, let go' });
T('bow', 'crossbow', 'Crossbow', 2.3, .70, .90, { dmg: d(0, .30, 0), dens: 1.3, hold: 'aim', reach: .36, ammo: 'bolt', tip: 'Pull the string back with your other hand, then trigger' });
T('bow', 'blowgun', 'Blowgun', .30, 1.12, .48, { dmg: d(0, .10, 0), dens: .7, hold: 'aim', reach: .92, ammo: 'dart', tip: 'Hold it to your mouth, then trigger' });
T('throw', 'throwknife', 'Throwing knife', .24, .27, .62, { dmg: d(.34, .05, .58), dens: 7, reach: .17 });
T('throw', 'throwaxe', 'Throwing axe', .52, .34, .66, { dmg: d(.70, .34, .10), dens: 1.8, reach: .27 });
T('melee', 'combatknife', 'Combat knife', .29, .30, .72, { dmg: d(.52, .08, .74), dens: 5, reach: .185 });
T('melee', 'machete', 'Machete', .58, .62, .74, { dmg: d(.78, .24, .34), dens: 5, reach: .50 });
T('melee', 'sword', 'Sword', 1.12, .94, .92, { dmg: d(.88, .26, .80), dens: 6, reach: .79, two: .13 });
T('melee', 'spear', 'Spear', 1.45, 1.98, .84, { dmg: d(.30, .22, .92), dens: .95, reach: 1.13, two: .52 });
T('melee', 'trident', 'Trident', 1.95, 1.72, .86, { dmg: d(.18, .26, .96), dens: 1.5, reach: .98, two: .45 });
T('melee', 'hatchet', 'Hatchet', .82, .38, .70, { dmg: d(.76, .50, .10), dens: 1.7, reach: .31 });
T('melee', 'fellingaxe', 'Felling axe', 2.35, .84, .80, { dmg: d(1, .74, .12), dens: 1.4, reach: .62, two: .20 });
T('melee', 'sickle', 'Sickle', .42, .46, .52, { dmg: d(.62, .08, .40), dens: 3, reach: .33 });
T('melee', 'mace', 'Mace', 1.62, .62, .78, { dmg: d(.04, .96, .12), dens: 5, reach: .50 });
T('melee', 'club', 'Spiked club', 1.25, .72, .56, { dmg: d(.06, .72, .22), dens: .9, reach: .56 });
T('throw', 'net', 'Weighted net', 1.55, .46, .58, { dmg: d(0, .10, 0), dens: 1.6, reach: .2 });
T('melee', 'stake', 'Sharpened stake', .55, .82, .20, { dmg: d(.02, .22, .56), dens: .7, reach: .58 });
T('melee', 'rock', 'Rock', .85, .12, .06, { dmg: d(.03, .52, 0), dens: 2.6, reach: .05 });
T('melee', 'garrote', 'Garrote wire', .07, .62, .40, { dmg: d(.30, 0, 0), dens: 4, reach: .03 });
T('melee', 'paddle', 'Paddle', 1.02, 1.46, .34, { dmg: d(.10, .58, .05), dens: .6, reach: .82, two: .46 });
T('melee', 'shard', 'Steel shard', .11, .17, .22, { dmg: d(.36, 0, .34), dens: 7, reach: .11 });
T('light', 'torch', 'Torch', .62, .62, .32, { dmg: d(0, .24, 0), dens: .7, reach: .46 });
// Ammunition
T('material', 'arrow', 'Arrow', .028, .774, .48, { dmg: d(.10, 0, .74), dens: .9, reach: .5, stack: 1 });
T('material', 'bolt', 'Crossbow bolt', .034, .40, .46, { dmg: d(.08, 0, .80), dens: 1.1, reach: .25, stack: 1 });
T('material', 'dart', 'Dart', .004, .12, .25, { dmg: d(0, 0, .12), dens: .8, reach: .08, stack: 1 });
T('material', 'stone', 'Sling stone', .035, .026, .05, { dmg: d(0, .40, 0), dens: 2.6, reach: .01, stack: 1 });
// Medicine
T('med', 'bandage', 'Bandage', .05, .075, .60, { dens: .5 }); T('med', 'tourniquet', 'Tourniquet', .08, .15, .66); T('med', 'antibiotic', 'Antibiotics', .04, .075, .85, { dens: .8 }); T('med', 'painkiller', 'Painkillers', .03, .07, .58, { dens: .8 }); T('med', 'splint', 'Splint', .12, .42, .42, { dens: .4 });
T('med', 'antiseptic', 'Antiseptic', .13, .12, .60, { dens: .95 }); T('med', 'suture', 'Suture kit', .06, .12, .68, { dens: .8 }); T('med', 'antivenom', 'Antivenom', .05, .09, .62); T('med', 'poultice', 'Herb poultice', .06, .08, .34, { dens: .7 });
// Water and food
T('tool', 'bottle', 'Water bottle', .16, .24, .66, { dens: .5 }); T('tool', 'filter', 'Water filter', .08, .17, .72, { dens: .7 });
T('food', 'ration', 'Ration bar', .12, .15, .60, { dens: .9, food: .30, packed: true }); T('food', 'can', 'Tinned stew', .44, .11, .62, { food: .42, water: .06, packed: true }); T('food', 'jerky', 'Jerky', .09, .14, .50, { dens: .9, food: .20, packed: true }); T('food', 'nuts', 'Bag of nuts', .10, .13, .48, { dens: .8, food: .18, packed: true }); T('food', 'apple', 'Apple', .17, .08, .34, { dens: .8, food: .10, water: .06, packed: true });
T('food', 'rawmeat', 'Raw meat', .5, .18, .30, { food: .12, raw: true }); T('food', 'cookedmeat', 'Cooked meat', .38, .17, .56, { food: .42 }); T('food', 'rawfish', 'Fish', .42, .27, .32, { dens: .98, food: .12, raw: true }); T('food', 'cookedfish', 'Cooked fish', .34, .26, .54, { food: .34 });
// Wild food. It stands where it grows until somebody pulls it up or the water takes it. A toxin of 1 kills.
T('food', 'berries', 'Bilberries', .06, .30, .16, { dens: .8, food: .08, water: .04, wild: true }); T('food', 'nightberries', 'Nightberries', .06, .30, .02, { dens: .8, food: .02, wild: true, toxin: .9 }); T('food', 'mushroom', 'Mushrooms', .09, .12, .14, { dens: .7, food: .09, wild: true }); T('food', 'palecap', 'Palecaps', .09, .12, .02, { dens: .7, food: .02, wild: true, toxin: .8 }); T('food', 'cattail', 'Cattail root', .30, .95, .20, { dens: .7, food: .15, water: .03, wild: true });
T('food', 'hare', 'Hare', 1.4, .46, .34, { dens: .9, food: .12, raw: true }); T('tool', 'fishline', 'Fishing line', .05, .13, .40, { dens: 1.2 });
// Tools and materials
T('tool', 'rope', 'Rope', 1.1, .30, .64, { dens: .9 }); T('material', 'wire', 'Snare wire', .10, .10, .52, { dens: 5 }); T('material', 'cloth', 'Cloth', .16, .24, .34, { dens: .7 }); T('material', 'tape', 'Duct tape', .24, .11, .50, { dens: .9 }); T('tool', 'lighter', 'Lighter', .02, .08, .74, { dens: .9 }); T('material', 'tinder', 'Tinder', .04, .11, .32, { dens: .3 });
T('light', 'flashlight', 'Flashlight', .19, .17, .60, { dens: 1.6, reach: .10 }); T('tool', 'lockpick', 'Lockpicks', .05, .14, .60, { dens: 5 }); T('tool', 'snare', 'Snare', .09, .22, .46, { dens: 4 }); T('tool', 'map', 'Survey map', .05, .21, .62, { dens: .8 }); T('tool', 'pot', 'Tin pot', .30, .16, .44, { dens: .6 });
T('material', 'stick', 'Stick', .32, .72, .08, { dmg: d(0, .22, .04), dens: .6, reach: .45 }); T('material', 'log', 'Log', 6.5, 1.1, .08, { dmg: d(0, .4, 0), dens: .65, reach: .4 }); T('material', 'cordage', 'Cord', .08, .12, .28, { dens: .8 }); T('material', 'vine', 'Vine', .15, .30, .08, { dens: .8 }); T('material', 'feather', 'Feather', .002, .17, .08, { dens: .1 });
T('material', 'resin', 'Pine resin', .06, .06, .16, { dens: 1.05 }); T('material', 'charcoal', 'Charcoal', .10, .08, .08, { dens: .4 }); T('material', 'herb', 'Yarrow', .02, .20, .18, { dens: .4 }); T('material', 'bitterroot', 'Bitter root', .05, .13, .16, { dens: .9 }); T('material', 'bitterpaste', 'Bitter paste', .05, .06, .30); T('material', 'hide', 'Hide', 1.1, .48, .30, { dens: .9 }); T('material', 'bough', 'Fir bough', .45, .62, .06, { dens: .4 }); T('material', 'tarp', 'Tarp', .85, .30, .62, { dens: .8 });
// Worn
// Armor. guard is the share of a blow a fresh piece stops, up to 1. What it leaves open (face, neck, thighs' backs) stays open.
const WEAR = 'Hold the trigger to put it on';
T('wear', 'helmet', 'Steel helmet', 1.3, .30, .84, { dens: 3, wears: 'head', guard: d(.74, .52, .64), tip: WEAR });
T('wear', 'vest', 'Plated vest', 4.2, .48, .92, { dens: 2.2, wears: 'chest', guard: d(.70, .44, .60), tip: WEAR });
T('wear', 'jerkin', 'Leather jerkin', 1.6, .44, .62, { dens: .9, wears: 'chest', guard: d(.44, .28, .30), warmth: .08, tip: WEAR });
T('wear', 'bracers', 'Steel bracers', .9, .24, .68, { dens: 3, wears: 'arms', guard: d(.66, .44, .52), tip: WEAR });
T('wear', 'greaves', 'Steel greaves', 1.7, .37, .64, { dens: 3, wears: 'legs', guard: d(.62, .44, .50), tip: WEAR });
T('wear', 'jacket', 'Warm jacket', .85, .36, .66, { dens: .5, warmth: .30, wears: 'coat', guard: d(.14, .10, .06) }); T('wear', 'blanket', 'Wool blanket', 1.1, .42, .54, { dens: .7, warmth: .24 }); T('wear', 'thermals', 'Thermal layer', .30, .28, .56, { dens: .6, warmth: .18 }); T('wear', 'padding', 'Forearm padding', .30, .28, .44, { dens: .6, wears: 'arms', guard: d(.34, .32, .18), tip: WEAR }); T('wear', 'pack', 'Pack', .95, .50, .66, { dens: .5 });
// Fixed things, here for their looks
T('fixed', 'crate', 'Locked crate', 24, .74, .8, { fixed: true, dens: .8 }); T('fixed', 'drum', 'Sponsor drum', 11, .62, .9, { fixed: true, dens: .6 });
// One short line on how a thing is used, for the label over your hand and for the pack.
const TIPS = { stick: 'Burn it, or make something of it', tinder: 'Trigger near the ground: start a fire', log: 'Burns for a long time', bough: 'Roof for a shelter, smokes on a fire', vine: 'Twist two together into cord', resin: 'Makes a torch burn longer', herb: 'Hold on a wound, or crush with a rock', bitterroot: 'Crush with a rock for poison', rock: 'Hit, throw or crush with it', cordage: 'Ties things together', rope: 'At a tree: hold the trigger to tie it', cloth: 'Hold on a wound, trigger down', tape: 'Hold on a wound, trigger down', wire: 'For a snare', snare: 'Set it on the ground with the trigger', lighter: 'Pull the trigger to light it', bottle: 'Dip in water, tip at your mouth', filter: 'Hold it to a bottle, trigger down', bandage: 'Hold on a wound, trigger down', tourniquet: 'For an arm or leg that bleeds badly', splint: 'For a broken arm or leg', antiseptic: 'Cleans a wound: hold it there, trigger', suture: 'Closes a cut: hold it there, trigger', poultice: 'Heals a wound: hold it there, trigger', antibiotic: 'Hold at your mouth', painkiller: 'Hold at your mouth', antivenom: 'Against poison: hold the trigger', torch: 'Light it at a fire', tarp: 'Roof for a shelter', charcoal: 'With cloth, a water filter', fishline: 'Hold it over water and keep still', feather: 'For arrows and darts', hide: 'Hold on an arm or leg, trigger: armor', lockpick: 'At a crate lock: trigger, turn till it buzzes', map: 'Shows what is near', pot: 'Dip in water, tip at your mouth', jacket: 'Hold the trigger to put it on', blanket: 'Keeps you warm while you carry it', thermals: 'Keep you warm while you carry them', net: 'Throw it over somebody', garrote: 'From behind, round the neck, trigger', bitterpaste: 'Scrape it on a blade: poison', arrow: 'For a bow', bolt: 'For a crossbow', dart: 'For a blowgun', stone: 'For a slingshot', paddle: 'Moves a raft', flashlight: 'Trigger turns it on' };
for (const k in TIPS) if (D[k]) D[k].tip = TIPS[k];
export const DEFS = D;
