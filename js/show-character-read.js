// What a deed says about somebody, and how it looks from outside. Pure arithmetic and words, no scene: node tools/show-character.mjs.
// The research and the reasons are in docs/CHARACTER.md. NEVER show any of these numbers to the player, results included.
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

// What each sponsor makes of each kind of deed, about -1.7..1.6. crowd is in points of favour for a deed of full weight.
//   brave went towards danger for a reason     reckless the same with nobody to gain    ran left a friend to it         grit came back from nearly dead
//   mercy let go of somebody who was beaten    soft mercy taken for weakness            cruel hurt the helpless         loyal kept faith when it cost
//   false broke faith                          gave gave away what was needed           greedy kept it                  cunning won by thinking
//   defy would not do as told                  grief stopped for the dead               act grief taken for a show      modest did it with nobody looking
//   sense a retreat anybody would make         hard "had no choice"
export const VALUES = {
  tarnfell: { brave: .9, reckless: -.5, ran: -.7, grit: 1.4, mercy: .3, soft: -.1, cruel: -.6, loyal: .8, false: -.8, gave: .6, greedy: -.4, cunning: .7, defy: .7, grief: .4, act: -.3, modest: 1.1, sense: .2, hard: 0 },
  punterra: { brave: .8, reckless: 1.2, ran: -1.1, grit: .6, mercy: -.4, soft: -1, cruel: .7, loyal: -.1, false: .5, gave: -.3, greedy: .2, cunning: 1, defy: .5, grief: -.2, act: .2, modest: -.2, sense: -.1, hard: .4 },
  halvexa: { brave: .6, reckless: -.7, ran: -.5, grit: .3, mercy: 1.5, soft: .8, cruel: -1.7, loyal: .8, false: -1.1, gave: 1.4, greedy: -.6, cunning: -.1, defy: .1, grief: 1, act: -.4, modest: .6, sense: .1, hard: -.4 },
  glasshour: { brave: 1.1, reckless: .5, ran: -.3, grit: .8, mercy: .8, soft: -.2, cruel: -.2, loyal: .8, false: .7, gave: 1.2, greedy: .1, cunning: .5, defy: 1.3, grief: 1.1, act: .4, modest: .1, sense: -.3, hard: .1 } };
export const CROWD = { brave: 7, reckless: 2, ran: -9, grit: 4, mercy: 3, soft: -2, cruel: -12, loyal: 5, false: -7, gave: 6, greedy: -3, cunning: 2, defy: 5, grief: 4, act: -3, modest: 2, sense: 0, hard: -3 };
export const GOOD = new Set(['brave', 'grit', 'mercy', 'loyal', 'gave', 'defy', 'grief', 'modest', 'cunning']);
/** How a deed can be mistaken for something else, and how easily. */
export const MISTAKE = { brave: ['reckless', .28], reckless: ['brave', .4], mercy: ['soft', .4], ran: ['sense', .25], cruel: ['hard', .22], cunning: ['greedy', .2], defy: ['soft', .28], grief: ['act', .25], gave: ['act', .12] };

/** How much danger somebody is in, 0..1. foes: summed one by one with add(). Being hurt, unarmed or in the dark makes the same enemy worse. */
export const menace = (d, armed, hurt, onMe) => cl((onMe ? .5 : .34) + (armed ? .22 : 0)) * cl(1.2 - d / 18, .1, 1) * (1 - .5 * cl(hurt));
export const peril = (miss, { blood = 5, armed = true, dark = 0 } = {}) => cl((1 - miss) * (1 + cl((4.6 - blood) / 2.4) * .45 + (armed ? 0 : .2) + dark * .1));

/** What a time of danger showed. Returns [kind, weight, why] for each thing, often nothing at all: most fights say nothing about anybody.
 *  e: { peak 0..1, choice 0..1 (how much of the time before committing there was a way out), hunted (they came to you), first ('me' if you struck first),
 *       went (you closed in or struck), hes (seconds before going), odds 0..1 (your strength against theirs), n foes, blood (at the start), victim: null|'friend'|'stranger',
 *       struck (you hit somebody), helped (you struck whoever was on them, or stood beside them), left (you ended far away and it was you who moved), boast } */
export function judge(e) {
  const out = [], bad = e.odds < .42 || e.n > 1 || e.blood < 3.7, risk = cl(.3 + e.peak * .55 + (bad ? .12 : 0)) * (.55 + .45 * e.choice);
  if (e.victim && e.went && e.helped) { // somebody else gained
    const fear = e.hes > 2 && e.hes < 14 ? .06 : 0; out.push(['brave', cl(risk + .14 + fear + (e.victim === 'stranger' ? .08 : 0)), 'for']); if (e.victim === 'friend') out.push(['loyal', cl(.35 + e.peak * .35), 'for']); return out; }
  if (e.victim === 'friend' && e.left) { // fear is not the fault: with next to nothing left in you, going is no shame, and with little to fear it is
    const excuse = (e.blood < 3.4 ? .3 : 0) + (e.n > 2 ? .2 : 0) + (1 - e.choice) * .25; const w = cl(.95 - e.peak * .35 - excuse) * (e.boast ? 1.25 : 1); if (w > .2) out.push(['ran', cl(w), e.boast ? 'boast' : 'left']); return out; }
  if (!e.went) { if (e.boast && e.left && e.hunted && e.peak < .6 && e.blood > 4) out.push(['ran', .3, 'boast']); return out; } // running from somebody stronger is only sense
  if (e.hunted && e.first !== 'me') { const long = e.odds < .3 || e.n > 1 || e.blood < 3.7; if (long && e.choice < .3) out.push(['grit', cl(.15 + e.peak * .35), 'cornered']); else if (long && e.struck) out.push(['brave', risk * .55, 'stood']); /* you have to have fought, not only been in the way */ return out; } // one against one is only the contest
  if (e.first === 'me' && (e.odds < .36 || e.n > 1 || e.blood < 3.5) && e.choice > .3) out.push(['reckless', risk, 'alone']);
  return out; }

/** Killing somebody. c: { asleep, yielded, crawling, armed, struckFirst (they did), dying (somebody else had already killed them) } */
export function judgeKill(c) { if (c.dying) return ['mercy', .5, 'release', .3]; if (c.struckFirst && !c.yielded) return null; if (c.yielded) return ['cruel', .95, 'yield']; if (c.asleep) return ['cruel', .7, 'asleep']; if (c.crawling && !c.armed) return ['cruel', .75, 'down']; if (!c.armed) return ['cruel', .4, 'unarmed', .15]; return null; }
/** Letting somebody go who had given up. secs: how long you took. A quick answer looks like the real you. */
export const judgeMercy = o => [cl(.4 + (o.hurtMe ? .22 : 0) + (o.hurtFriend ? .15 : 0) + (o.dangerous ? .12 : 0) + (o.secs < 5 ? .08 : 0) - (o.secs > 15 ? .12 : 0) - (o.stripped ? .2 : 0)), o.secs > 9 ? .12 : 0];
/** Giving something away. need: how badly you wanted it yourself 0..1. last: you had no other. */
export const judgeGift = (need, last) => cl(.15 + need * .6 + (last ? .2 : 0));

/** What people outside take it for. roll 0..1 is luck. like 0..1 is how fond the crowd is: people who like you forgive, and people who do not look for the worst. */
export function readAs(kind, { clear = 1, like = .5, extra = 0, roll = 1 } = {}) { const m = MISTAKE[kind]; if (!m) return kind; const lean = GOOD.has(kind) ? 1.5 - like : .5 + like; return roll < cl((m[1] + extra) * lean * (1.35 - .75 * clear), 0, .75) ? m[0] : kind; }
/** How far a deed moves a feeling v (-1..1). The more often it is seen the less it says, and nobody is loved without limit. */
export function shift(v, val, w, times = 0) { const d = val * w * .45 * Math.pow(.62, times); return d * (Math.sign(d) === Math.sign(v) ? 1 - Math.abs(v) : 1); }

// --- words. {x} the other person, {me} you.
/** Notes in a tin, from a sponsor who liked it. */
export const NOTE = {
  brave: ['You could have walked away from {x}. You did not.', 'We saw which way you ran. Towards.'], reckless: ['That was a stupid thing to do. Do it again.', 'Nobody here could look, and nobody could stop looking.'], grit: ['You kept getting up.', 'We had given up on you. We were wrong.'],
  mercy: ['{x} is alive tonight because of you.', 'You had {x} on the ground and you stopped.'], soft: ['You could not do it. We are glad.'], cruel: ['We saw what you did to {x}. So did everyone who bets.'], hard: ['You did what it took with {x}.'],
  loyal: ['You stayed with {x}.', 'You could have left {x}. Everyone else would have.'], false: ['Nobody saw that coming. {x} least of all.'], gave: ['You needed that more than {x} did.', 'You gave it away. So here is another.'], greedy: ['You looked after yourself. Good.'],
  cunning: ['Clever. {x} never knew.', 'You thought first. Almost nobody does.'], defy: ['You looked straight at them and said no.', 'They told you to move. We all held our breath.'], grief: ['You stopped for {x}. Nobody stops.', 'You closed your hands over {x} and we all went quiet.'], act: ['That was a good moment with {x}. The cameras loved it.'], modest: ['You thought nobody was watching.', 'You never said a word about it. We did.'], sense: ['You knew when to go.'] };
/** From a sponsor who sends it all the same. */
export const COLD = { cruel: 'After {x}, this was not an easy vote.', ran: 'You left {x} there. Do better with this.', false: '{x} trusted you. We nearly did.', reckless: 'Stop throwing yourself at people.', soft: 'Next time, finish it.', mercy: 'Mercy does not pay. This is the last of it.', greedy: 'You kept it all. We noticed.', gave: 'Stop giving our things away.', act: 'Fewer tears for the cameras.' };
/** Why nobody comes. */
export const ALONE = { cruel: 'They saw what you did to {x}', ran: 'They saw you leave {x}', false: 'They saw what you did to {x}', soft: 'They think you gave up', reckless: 'They think you want to die' };
/** Said over the towers. It tells you how it looked, which may not be how it was. */
export const SAID = {
  brave: ['The road is on its feet. {me} went back in for {x}.', '{me} went towards it. Did you see that? Towards it.'], reckless: ['What is {me} doing? Somebody tell me what {me} is doing.', 'That was either very brave or very stupid, and the phones say stupid.'], ran: ['{x} is calling for {me}. {me} is not coming back.', 'And there goes {me}. {x} is still there.'], grit: ['We had taken {me} off the board. Put {me} back on the board.'],
  mercy: ['{me} let {x} walk away. I did not think we would see that this year.', '{x} is still with us. That was {me}\u2019s to decide.'], soft: ['{me} had {x}, and could not do it. The bookmaker is not pleased.', '{me} froze. That is what it looked like from here.'], cruel: ['Some of you have asked us not to show that again. It was {x}. It was {me}.', 'It is very quiet on the road. Nobody wanted {x} to go like that.'], hard: ['{me} did what had to be done to {x}. That is how it looked from here.'],
  loyal: ['{me} is not leaving {x}. Look at that.'], false: ['{x} trusted {me}. We all watched it happen.'], gave: ['{me} gave that away. {me} needed that.', 'That was the last of it, and {x} has it now.'], greedy: ['{me} is looking after {me}.'],
  cunning: ['Oh, that was clever. {x} still does not know what happened.', '{me} has been thinking.'], defy: ['{me} was told to move. {me} is still there.', 'The Organizers do not look happy. The road does.'], grief: ['We will be quiet for a moment. {me} is with {x}.'], act: ['{me} knows where the cameras are, I think. {x} did not have that chance.'], modest: ['{me} did not look up once. I do not think {me} knows we saw.'], sense: ['{me} got out of there. Anybody would.'] };
/** The whole tape is shown later and a mistake is put right. By what it really was. */
export const PUTRIGHT = { brave: 'We have watched the whole tape now. {me} was not being foolish. There was somebody to save.', mercy: 'We told you {me} lost their nerve. {x} says otherwise. {me} chose to stop.', gave: 'We told you {me} did that for the cameras. {x} says it kept them alive.', defy: 'We told you {me} froze. Look at the face. That is not fear.', grief: 'There was no camera light on when {me} sat with {x}. We thought you should know.', cunning: 'It turns out {me} planned all of that.', reckless: 'We called that brave. We have watched it again. There was nobody there to save.', ran: 'We told you {me} had no choice. There was a choice. {x} was calling.', cruel: 'We told you {me} had no choice with {x}. We have the rest of the tape now.' };
/** What people who were there, or heard, say to your face. */
export const FACE = {
  brave: ['I saw you go back in there. I would have run.', 'You are not scared enough. It worries me.'], reckless: ['You are going to get somebody killed. Probably you.', 'Whatever is wrong with you, keep it over there.'], ran: ['I heard you leave {x}. I will not be asking you to watch my back.', '{x} was shouting for you. We could all hear it.'], grit: ['I thought you were dead. Everybody did.'],
  mercy: ['You let {x} go. So there is a chance for me, then.'], soft: ['They say you cannot finish it. Is that true?'], cruel: ['I know what you did to {x}. Stay where I can see your hands.', '{x} could not even fight back.'], hard: ['They say you had to. Did you?'], loyal: ['You stayed with {x}. I did not think anybody still did that.'], false: ['{x} trusted you. That is all I need to know.'],
  gave: ['You gave {x} yours. Why would you do that?', 'Nobody gives things away in here.'], greedy: ['You kept it all, I heard.'], cunning: ['I am watching where I put my feet around you.'], defy: ['You sat there and let them count. I wish I had the nerve.'], grief: ['Somebody told me you stopped for {x}. Thank you.'], act: ['Was that real, with {x}? Or was it for them?'], modest: ['You never said. About {x}. I had to hear it.'] };
export const fill = (s, me, x) => { let t = String(s || '').replaceAll('{me}', me || 'you'); if (!x && t.includes('{x}')) t = t.replaceAll('{x}', 'somebody'); t = t.replaceAll('{x}', x || ''); return t[0]?.toUpperCase() + t.slice(1); };
