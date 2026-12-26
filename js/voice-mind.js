// The ear for ordinary talk. voice-sense.js knows set phrases; this knows how people sound when they have no set phrase ready.
// It is a small word model learned by tools/voice-train.mjs from tools/voice/corpus (weights in voice-weights.js, no download, no server).
// Every word counts a little by itself, by what it is about (IDEAS below), by who it is said of, and by whether it is denied.
import { WEIGHTS } from './voice-weights.js';
export const KNOB = { idea: .8, pair: .7, whole: .4, part: .8 }; // settled by --cv
export const TONES = ['humble', 'defiant', 'warm', 'funny', 'cold', 'evasive', 'boastful', 'honest', 'plain'];

// --- what words are about. Stems, so "carried", "carries" and "carrying" meet at the same place.
const IDEAS = {
  fear: 'scare afraid fear frighten terrify dread panic nervous anxious anxiety worry worried spook freak petrify horrify nightmare jumpy uneasy tense shit shitless bricking cower flinch terror phobia creep creepy haunt wreck stress stressed paranoid edge',
  body: 'shake shaking tremble sweat sweaty stomach gut heart pulse breath breathe puke vomit sick nausea dizzy faint knee leg hand chest throat bladder bowel wobble jelly jaw teeth tooth skin spine numb pound tight',
  tired: 'tired exhausted knackered sleep sleepless asleep awake bed bunk nap insomnia yawn drained weary shattered rest pillow blanket mattress snore',
  sad: 'sad cry cried tear tears sob weep grief grieve lonely lonesome homesick ache broken heartbroken depressed miserable miss empty hollow hopeless lost sorrow funeral grave buried coffin hurt wept',
  shame: 'ashamed shame guilt guilty embarrass embarrassing regret sorry apologise apologize blame fault coward cowardly proud pathetic selfish confess admit wrong lied lying cheat',
  fail: 'fail failure mess messed botch bungle screw screwed blew flunk drop dropped trip fell fall slip slipped missed miss worst awful terrible rubbish crap suck useless hopeless clumsy pathetic lousy dreadful bad weak slow bottom average mediocre sloppy ropey hash pig fluff garbage trash disaster shambles',
  unsure: 'maybe perhaps probably suppose guess dunno unsure doubt might possibly kinda sorta sort reckon hopefully idea wonder',
  modest: 'luck lucky fluke try trying learn learning beginner amateur ordinary normal nobody nothing small little simple modest humble plain regular average middle decent hopefully grateful thankful honoured honored privilege taught teacher coach patient credit deserve',
  praiseself: 'best champion champ win winner won beat unbeaten undefeated legend natural talent gifted unstoppable elite top first perfect flawless amazing incredible brilliant genius outstanding superb pro expert master boss king queen monster machine beast ace nail nailed smash smashed crush crushed dominate destroy destroyed favourite favorite easy easily record gold medal trophy trophies title victory finest greatest fastest strongest smartest sharpest quickest world class',
  wager: 'bet bets betting odds money gamble wager stake bookie bookmaker payout invest fortune rich tenner twenty hundred',
  family: 'mother father mum mom dad daughter son kid kids child children wife husband brother sister gran nan nana grandma grandpa granddad grandad grandmother grandfather grandson granddaughter grandkid baby toddler niece nephew aunt uncle cousin parent family girlfriend boyfriend fiance fiancee partner twin twins stepson stepdaughter widow papa mama ma pop pops missus household',
  love: 'love loved adore cherish hug kiss cuddle hold tender dear darling sweetheart sweetie honey proud precious beloved heart',
  care: 'help helped care protect safe save look after share shared feed fed cook cooked carry carried comfort kind kindness gentle nice sweet lovely decent friend friendly mate buddy pal thank thanks grateful bless please welcome trust together hope generous thoughtful listen listening forgive mercy spare patch bandage nurse warm hug visit neighbour neighbor',
  harm: 'kill killed killing murder stab cut slit shoot shot hit strike swing knife blade throat neck blood bleed bleeding die died death dead corpse body bodies finish end hunt break snap drown strangle choke bury fight weapon axe arrow attack punch gut hurt',
  tool: 'use useful useless tool bait shield number numbers math maths arithmetic obstacle problem price cost transaction business job target liability weight deadweight baggage worth value count subtract minus waste resource leverage',
  apart: 'alone solo myself separate distance attached attachment nobody sentimental sentiment pity sympathy mercy feelings emotion emotional care soft weakness weak personal numb detach forget forgotten names cheap matter matters',
  need: 'money debt debts owe owed rent mortgage bill bills bank loan broke bankrupt evict evicted eviction bailiff overdraft payment pay paid job jobs unemployed redundant laid fired hospital medical insurance insulin surgery treatment cancer hungry starve food stamps poor roof foreclose repossess collector behind afford desperate choice options',
  angry: 'angry anger furious mad rage hate hated pissed sick disgust disgusting disgrace fed annoyed livid fuming outrage bitter resent insult insulting rude cheek patronise patronize',
  swear: 'hell damn damned fuck fucking shit bullshit ass arse bastard bastards bloody crap bollocks piss screw goddamn dick asshole prick bitch',
  power: 'they them producers sponsor sponsors judges glass suits rich owners company show camera cameras audience entertainment entertain ratings road crowd puppet circus zoo animal animals dance perform clown leash cage collar chain own owns boss orders permission allowed rules script',
  resist: 'refuse never quit surrender stubborn stand standing stood stay kneel beg crawl bow break broke beaten underestimate wrong prove proof watch watching try let come dare bring back push pushed knocked shut write wrote doubt doubted laugh laughed laughing told tell enough sheet number ranking score',
  hide: 'secret secrets private privately confidential personal between lawyer solicitor discuss topic subject question questions answer answers ask asking asked comment later another next pass skip move elsewhere different business reveal spoil surprise tell telling say saying nosy interview hang signal line cracking connection hear',
  dodge: 'anyway weather whatever something someone things stuff somewhere complicated depends interesting funny odd good look lets rather instead other moving change caller time button lights',
  joke: 'joke joking kidding laugh haha funny hilarious ridiculous comedy absurd ironic sarcasm lol goose geese duck ducks chicken pigeon squirrel raccoon hamster goat donkey penguin otter seagull llama cow pig sheep cat dog parrot goldfish spider bear shark',
  daft: 'karaoke yoga zumba spa brochure hotel motel resort holiday vacation cruise buffet refund receipt coupon voucher warranty parking ticket gym membership yelp review reviews stars star tripadvisor airbnb netflix wifi password printer ikea costco walmart tesco lasagna lasagne casserole meatloaf pizza burger taco nachos cheese cheesecake pudding pie sandwich biscuit cookie doughnut donut bagel pancake waffle crisps chips soup porridge oatmeal kettle toaster microwave blender slippers socks pants pyjamas pajamas underwear crocs sandals hat wig moustache mustache beard haircut hair eyebrows shampoo toilet bathroom shower dentist accountant landlord librarian divorce raffle bingo scrabble monopoly trampoline kayak canoe unicycle clipboard laminated bagpipes ukulele tambourine',
  food: 'eat eating ate food bread soup dinner breakfast lunch supper meal stew egg eggs bacon coffee tea sugar milk apple cake rice beans potato meat fish hungry cook oven stove plate kettle',
  drink: 'beer pint pub wine whiskey whisky bar drunk drink vodka gin hangover booze',
  home: 'home house kitchen table door key keys flat apartment garden porch bedroom street town village couch sofa window laundry dishes fridge car truck van bus school',
  move: 'run running ran climb climbing swim swimming walk jump sprint crawl hide hiding trees tree high ground water river bridge rope north south east west left right uphill ridge shore bank rock cliff canopy tower ruin forest woods',
  gear: 'gear bag rope knife bottle pack axe bow arrows tarp jacket boots matches lighter wire net kit supplies filter flint stake snare trap fire camp shelter canteen dry wood',
  order: 'first then next after before until once second third minute minutes seconds hour hours morning night noon dawn monday tuesday wednesday thursday friday saturday sunday',
  work: 'work worked job shift boss crew foreman site office yard factory farm farmer boat ship ambulance hospital station warehouse truck driver mechanic welder plumber electrician carpenter roofer teacher nurse butcher soldier army apprentice trade tools overtime union contract customer customers client certificate licence license year years',
  practise: 'practise practice train training trained coach coaches station session drill target arrow wall climb knot knots snare fire throw throwing aim swing score hundred points',
  sure: 'definitely absolutely certainly obviously course sure exactly guarantee guaranteed always never every simple whatsoever period',
  truth: 'honest honestly truth truthfully true frankly really real lie admit confess straight actually pretend pretending secretly serious seriously between',
  past: 'remember remembered used once when back ago old years childhood grew young kid married divorced left moved told promised',
  promise: 'promise promised swear word vow oath keep kept loyal loyalty betray betrayal honour honor deal shake handshake',
  shrug: 'fine okay ok alright whatever enough same usual nothing much normal quiet',
  crowd: 'everyone everybody folks people guys you all friends listeners',
  strong: 'strong tough hard fast quick big strength muscle muscles fit sharp steady stamina endurance ready built skill skilled talent smart clever careful patient patience calm good great better',
  old: 'old age aged forty fifty sixty knees back arthritis creak creaky grey gray retired pension bald ancient',
};
const SUFFIX = [['iness', 'y'], ['ies', 'y'], ['ied', 'y'], ['ying', 'y'], ['ness', ''], ['ingly', ''], ['edly', ''], ['ing', ''], ['ed', ''], ['ers', 'er'], ['es', 'e'], ['ly', ''], ['s', '']], KEEP = new Set('this his was is has does its us yes as thus less unless always perhaps nothing something anything everything morning evening during king ring thing bring sing string wing swing bed red need feed bleed speed seed hundred indeed only family early reply fly belly ugly bus gas guess mess miss kiss boss loss pass glass class cross grass ass express business series species'.split(' '));
/** A rough stem: enough to bring forms of a word together, never meant to be a real one. */
export function stem(w) { w = w.replace(/'s$|'$/, ''); if (w.length < 4 || KEEP.has(w)) return w; for (const [a, b] of SUFFIX) if (w.endsWith(a) && w.length - a.length >= 3 && !(a === 's' && w.endsWith('ss'))) { let r = w.slice(0, -a.length) + b; if (!b && r.length > 3 && r[r.length - 1] === r[r.length - 2] && !/[lsz]$/.test(r)) r = r.slice(0, -1); return r.length > 3 && r.endsWith('e') ? r.slice(0, -1) : r; } return w.length > 4 && w.endsWith('e') ? w.slice(0, -1) : w; }
const ABOUT = new Map(); for (const k in IDEAS) for (const w of IDEAS[k].split(' ')) for (const f of [w, stem(w)]) { let l = ABOUT.get(f); if (!l) ABOUT.set(f, l = []); if (!l.includes(k)) l.push(k); }
const NO = new Set('not no never nobody none nothing without neither nor hardly'.split(' ')), CUT = new Set('but because so though although except and or if when while then'.split(' ')), SUBJ = { i: 'i', me: 'i', my: 'i', myself: 'i', we: 'i', our: 'i', you: 'u', your: 'u', he: 't', she: 't', they: 't', him: 't', her: 't', them: 't', his: 't', their: 't' };
/** False starts and echoes: "i just i just wanted" is one thing said once. */
export function settle(words) { const o = []; for (const w of words) { o.push(w); for (let n = 4; n > 0; n--) { const L = o.length; if (L < n * 2) continue; let same = true; for (let i = 0; i < n; i++) if (o[L - 1 - i] !== o[L - 1 - n - i]) { same = false; break; } if (same) { o.length = L - n; break; } } } return o; }

/** Everything the model may look at, as name -> strength. rules is the phrase book's own score for each tone. */
export function features(words, wants, rules) {
  const F = new Map(), add = (k, v = 1) => F.set(k, (F.get(k) || 0) + v), W = settle(words), n = W.length; let neg = 0, who = '', p1 = '^', p2 = ''; const seen = [];
  for (const raw of W) { const w = raw.replace(/^'+/, ''); if (!w) continue; const s = /^\d/.test(w) ? '#' : stem(w); if (CUT.has(w)) neg = 0; if (SUBJ[w]) who = SUBJ[w];
    add(s); add(p1 + ' ' + s); if (p2) add(p2 + ' ' + p1 + ' ' + s); const ideas = ABOUT.get(w) || ABOUT.get(s); if (ideas) for (const k of ideas) { add('@' + k); if (neg > 0) add('@!' + k); if (who) add('@' + who + k); if (!seen.includes(k)) seen.push(k); }
    if (NO.has(w)) neg = 4; else if (neg > 0) neg--; p2 = p1; p1 = s; }
  add(p1 + ' $'); if (seen.length < 9) for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) add('@' + (seen[i] < seen[j] ? seen[i] + '+' + seen[j] : seen[j] + '+' + seen[i]), .6);
  let sum = 0; for (const [k, v] of F) { const x = Math.sqrt(v) * (k[0] === '@' ? KNOB.idea : k.includes(' ') ? KNOB.pair : 1); F.set(k, x); sum += x * x; } const g = 1 / Math.sqrt(sum || 1); for (const [k, v] of F) F.set(k, v * g);
  F.set('=1', .3); F.set('=w ' + (wants || 'open'), .25); F.set('=n' + (n < 5 ? 0 : n < 12 ? 1 : n < 30 ? 2 : 3), .2); if (rules) { let best = null, hi = .94; for (const k in rules) { if (rules[k] > .3) F.set('=r ' + k, Math.min(1, rules[k] / 3) * .8); if (rules[k] > hi) { hi = rules[k]; best = k; } } F.set('=b ' + (best || 'none'), .3); }
  return F;
}

// --- weights: one line per feature, one character for each tone and one for "did it answer"
let M = null; const N = TONES.length + 1; export const MARKS = '!#%&()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|}~', MID = 42; // one character per weight, from -42 to 42
function load() { M = new Map(); const { scale, rows } = WEIGHTS; for (const r of rows.split('\n')) { const i = r.lastIndexOf('\t'); if (i < 0) continue; const a = new Float32Array(N), c = r.slice(i + 1); for (let j = 0; j < N; j++) a[j] = (MARKS.indexOf(c[j]) - MID) * scale; M.set(r.slice(0, i), a); } return M; }
export const setWeights = m => { M = m; };
const tmp = new Float32Array(N);
function score(F) { const m = M || load(); tmp.fill(0); for (const [k, v] of F) { const a = m.get(k); if (a) for (let j = 0; j < N; j++) tmp[j] += a[j] * v; } let hi = -1e9, sum = 0; for (let j = 0; j < N - 1; j++) hi = Math.max(hi, tmp[j]); const p = {}; for (let j = 0; j < N - 1; j++) sum += p[TONES[j]] = Math.exp(tmp[j] - hi); for (const t of TONES) p[t] /= sum; return { p, answered: 1 / (1 + Math.exp(-tmp[N - 1])) }; }

// A long answer is several thoughts. Cut where people turn: at "but", "so", "anyway", a breath the recogniser marked, or when a thought runs long.
const TURN = new Set('but because so anyway though except and then like honestly actually look well'.split(' '));
export function thoughts(words) { const o = []; let c = []; for (const w of words) { if (/^[.,!?]$/.test(w) ? c.length > 5 : TURN.has(w) && c.length > 7 || c.length > 22) { o.push(c); c = []; } if (!/^[.,!?]$/.test(w)) c.push(w); } if (c.length) { if (c.length < 4 && o.length) o[o.length - 1].push(...c); else o.push(c); } return o; }

/** weigh(words with punctuation kept as its own word, wants, rules) -> {p: tone -> 0..1, answered 0..1, key: the thought that decided it} */
export function weigh(tokens, wants, rules) {
  const words = tokens.filter(w => /[a-z0-9]/.test(w)), all = score(features(words, wants, rules)), parts = words.length > 14 ? thoughts(tokens) : []; if (parts.length < 2) return { ...all, key: '' };
  let top = 'plain', b = 0; const mix = {}, L = parts.map(c => ({ c, p: score(features(c, wants, null)).p })); let tw = 0; for (const t of TONES) mix[t] = 0;
  L.forEach(({ p }, i) => { const w = (1 - p.plain) * (i === L.length - 1 ? 1.35 : 1) + .15; tw += w; for (const t of TONES) mix[t] += p[t] * w; }); // where someone ends up says more than where they set off
  let sum = 0; const p = {}; for (const t of TONES) sum += p[t] = Math.pow(all.p[t], KNOB.whole) * Math.pow(mix[t] / tw + .02, KNOB.part); for (const t of TONES) { p[t] /= sum; if (p[t] > b) { b = p[t]; top = t; } }
  let key = L[0]; for (const x of L) if (x.p[top] > key.p[top]) key = x; return { p, answered: all.answered, key: key.c.join(' ') };
}
