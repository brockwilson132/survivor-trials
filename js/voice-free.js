// Talking to anyone about anything, before the match and during it. You walk up, say what you like, and they answer what you said.
// This file is the words and the understanding only: no scene, no sound. What a person will really agree to is decided by the world
// handed in as `w` (rivals-talk.js in the game, a pretend one in tools/voice-free.mjs), so a promise in words is a promise in the match.
import { tidy, names } from './voice-sense.js';
import { heard } from './voice-host.js';
import { OWN, ownAsked } from './voice-own.js';
import { LINES, mend, meant, answer } from './voice-answer.js';

// --- what kinds of things people ask for
export const THINGS = [
  ['water', /\b(water|drink|bottle|canteen|flask)\b/], ['food', /\b(food|eat|bread|apple|meat|fish|berries|berry|meal|hungry|snack|anything to eat|bar|rations?)\b/],
  ['med', /\b(bandages?|medicine|meds|med ?kit|first aid|painkillers?|antibiotics?|tourniquet|splint|cloth|stitches|something for (the|my) (pain|wound|bleeding|leg|arm))\b/],
  ['weapon', /\b(weapons?|kni(fe|ves)|bow|arrows?|swords?|spears?|axe|hatchet|machete|mace|blade|trident|slingshot)\b/], ['rope', /\b(rope|cord|line|net)\b/], ['fire', /\b(matches|lighter|flint|torch)\b/],
];
const thing = t => THINGS.find(([, re]) => re.test(t))?.[0] || null;
const NOTME = /\b(not|never|no)\b/;
const DIR = [['toward the dam', /\b(the dam|dam)\b/], ['away from the dam', /\b(away from the dam|down ?stream|far end)\b/], ['north', /\bnorth\b/], ['south', /\bsouth\b/], ['east', /\beast\b/], ['west', /\bwest\b/]];
const where = t => DIR.find(([, re]) => re.test(t))?.[0] || null;

/** What the player is doing with these words. First match wins, so the urgent things come first. */
const INTENT = [
  ['quiet', /\b(be quiet|keep (it|your voice) down|shut up|shush|shh+|whisper|quiet down|stop (talking|shouting))\b/],
  ['giveup', /\b(i (give up|surrender|yield)|spare me|please do not (kill|hurt|shoot|do (it|this))|do not (kill|hurt|shoot|stab) me|have mercy|mercy please|let me (go|live)|i am begging)\b/],
  ['price', /\b((price|bounty|reward) (on|out)|(a|the|that|this) bounty|(price|bounty) still (on|up))\b/],
  ['coach', /\b(your|my|a|the) coach(es)?\b/],
  ['terms', /\b((is|was|about|during|until|break|broke|keep) (the|this|their) truce|(the|this) truce (is|end|over|last|still|for)|when does (the|this) truce|new (terms|rules?|ruling)|the rulings?)\b/],
  ['truce', /\b(truce|i do not want to (fight|hurt|kill)|i am not (going to|here to|gonna) (hurt|fight|kill|attack)|i will not (hurt|fight|kill|attack) you|come in peace|mean (you )?no harm|do not (shoot|attack|run)|(put|lower) (it|that|your \w+|the \w+) down|lower your \w+|(let us|can we|we) (just )?(talk|not fight)|calm down|take it easy|easy now|stop fighting|we do not have to (do this|fight))\b/],
  ['rob', /\b((drop|hand over|give me|leave) (everything|all|your (things|stuff|gear|pack|bag|weapons?|kni(fe|ves)|bow|sword|spear|axe|food|supplies))|hand it over|empty your (pack|bag|pockets)|drop (it|your weapon))\b/],
  ['warn', /\b(back off|stay (back|away)|get (away|back|lost|out of here)|leave me alone|go away|do not (come|move|follow)|(come|step|get) (any )?closer|i am warning you|keep your distance)\b/],
  ['split', /\b((we|i) (should|need to|have to|want to|am going to|will) (split up|go (our|my) (own|separate) ways?|leave you|go alone)|let us (split|go our)|(this|our) (alliance|deal|team) is over|we are (done|finished|not together)|part ways|on your own now)\b/],
  ['hunt', /\b((let us|we (should|could|can|have to|need to)|help me|will you help me|you and me|want to) (\w+ )?(get|kill|hunt|take out|attack|ambush|go after|finish|rob|stop|deal with))\b/],
  ['bye', /^( ?(ok|okay|well|all right|right|anyway|,|so))* ?(good ?bye|bye|see you|good ?night|i (have|need|got) to go|i am (leaving|off|going now)|take care|farewell|good luck|later|i will leave you)\b/],
  ['ally', /\b(team up|work together|stick together|join (up|me|you|forces)|be (my|your) (ally|partner)|(an )?alliance|(be|become) (allies|partners)|travel (together|with)|(come|go|walk|stay|fight) (with me|together)|(can|could|may|let me|want to) (i )?(come|stay|join|go|walk|travel) with you|(can|could) i (join|stay)|you and me together|have each other'?s? backs?|will you be on my side|help each other|(you|we) should be (allies|friends|a team)|(can|let us|we could) (we )?be friends)\b/],
  ['wait', /\b((wait|stay|stop|hold (on|up)|sit) (right )?(here|there|put|down)|do not go anywhere|wait for me|hold (this|your) position)\b|^( ?(ok|okay|,))* ?(wait|stop|stay)( \.| ,|$)/],
  ['follow', /\b(follow me|come (on|here|over here|this way|back)|keep up|stay (close|behind me|with me)|let us (go|move|keep moving|get moving|get out of here)|this way)\b/],
  ['hide', /\b(hide|get down|duck|take cover|stay low|crouch)\b(?!.*\?)/],
  ['run', /\b(^| )(run|get out of (there|here)|go go|move|quick(ly)?)( now)?( \.| ,|$)|\brun (away|for it|to|now)\b|\blook out\b|\bbehind you\b|\bwatch out\b(?! for)/],
  ['guard', /\b(keep (watch|a look ?out)|stand guard|watch my back|take (the )?(first |next )?watch|guard (me|the|us)|cover me|i (need to|am going to|will|have to) sleep|let me sleep)\b/],
  ['goto', /\bgo (up |down |out |back )?(north|south|east|west)\b|\b(have|take) a look\b(?! at)|\b(go (over )?(there|that way|to|up|toward|towards|and look|look|check)|check (over )?(there|that)|scout|climb up|get (up )?high|(head|move) (for|to|over|up|toward|towards))\b/],
  ['here', /\b(here (you go|you are|take|have)|(take|have) (this|these|it|some|mine|my)|this is for you|i (have|got|brought) (you )?(some(thing)?|this|a|an|extra|spare)|(do you )?want (some|this|my|a|an|half)|you can have|i will (give|share|let you have))\b|^( ?(here|please|,))* ?have (some|half|this)\b/],
  ['trade', /\b(trade|swap|exchange|barter|deal for|what (would|do) you (want|take) for)\b/],
  ['need', /\b((do|have) you (got |have |still have )?(any|some|a|an|anything|spare)|(can|could|may) (i|you) (please )?(have|get|borrow|take|spare|share|give|lend)|i (really )?(need|am out of|have no|ran out of|could use|want)|give me|share|spare (some|any|a)|got any|any (food|water|bandages))\b/],
  ['heal', /\b(let me (see|look|help|treat|fix|bandage|patch|clean)|i can (help|treat|fix|bandage|patch|clean|stitch)|hold still|does it hurt|(you are|are you) (hurt|bleeding|injured|limping|wounded)|what happened to (you|your)|your (leg|arm|hand|head|wound|side) (looks|is))\b/],
  ['imhurt', /\b(i am (hurt|bleeding|injured|dying|wounded|cut|freezing|starving|so cold)|help me|i need help|i got (hit|shot|cut|stabbed)|it (hurts|will not stop bleeding)|(can|could|will) you (help me|patch|bandage|treat|look at (this|my)))\b/],
  ['who_dead', /\b(who (died|is dead|got killed|was (that|it|killed)|did (that|the bell|the toll|it|they) (mean|lose|get|kill))|who (have|did) (we|they) (lost|lose)|(did|do) you (hear|know) (that|the (toll|bell|cannon|note|sound)|who)|(that|the) (toll|bell|cannon|note)\b|was that (a death|the toll|someone dying)|anyone (dead|die|died))\b/],
  ['how_many', /\b(how many\b.{0,24}\b(left|alive|dead|remain\w*|died|gone)|who (is|else is) (still )?(left|alive))\b/],
  ['is_dead', /\b((is|are) (he|she|they|\w+) (still )?(dead|alive|okay|all right)|did (he|she|they|\w+) (die|make it|survive)|what happened to|who killed)\b/],
  ['seen', /\b(who (have|did) you (seen|see|meet|met)|(have|did) you (seen|see|heard|hear) (any|some|him|her|them|the others|\w+)|seen any ?(one|body)|where (is|are|did|was|were) (he|she|they|him|her|every(one|body)|the others|the rest|\w+)( (go|now|hiding|at))?|is (any|some)(one|body) (near|around|here|there|close|following|out there)|who (is|else is) (near|around|here|out|there|close)|which way did|anyone (around|near|close|else))\b/],
  ['water_where', /\b(where (can|do|could) (i|we|you) (find|get|drink)|where is (the |some |any )?(clean )?(water|food|stream|shelter)|(is|can) (the |this |that )?(water|it) (safe|clean|okay|ok)|what can (i|we|you) eat)\b/],
  ['flood', /\b(flood|gates?|how high|(when|how long).{0,20}(water|gates?|flood|siren)|water (is )?(rising|coming)|the siren|high ground)\b/],
  ['time', /\b(what time|how long (have|until|till|is)|when (does|is|will) (it|the sun|night|morning|this)|what day)\b/],
  ['sleepq', /\b((did|do|have) you (sleep|slept|get any sleep)|are you (tired|sleepy)|you (look tired|should sleep|need sleep)|get some (sleep|rest)|go to sleep)\b/],
  ['hungryq', /\b(are you (hungry|thirsty|cold|starving)|(have|did) you (eaten|eat|drink|drunk)|when did you last (eat|drink))\b/],
  ['weaponq', /\b(what (have you got|are you carrying|is that|weapon)|(can|may) i see (your|that)|nice (knife|bow|sword|axe|spear)|are you armed|where did you (get|find) (that|it|the))\b/],
  ['say_again', /^( ?(sorry|wait|,))* ?(what|pardon|huh|come again|say (that|it) again|what did you say|i (did not|could not) hear( you| that)?|repeat that)( \.| \?|,|$| $)/],
  ['listen', /\b(did you hear (that|something)|what was that|listen|someone is coming|there is (someone|somebody|something)|i (hear|heard|see|saw) (something|someone|somebody|footsteps|a noise))\b/],
  ['sorry', /\b((i am|so|very|really) sorry|i apologi[sz]e|my (fault|bad)|forgive me|i did not mean)\b|^ ?sorry\b/],
  ['thanks', /\b(thank you|thanks|i owe you|i appreciate|cheers)\b/],
  ['trustme', /\b((you can |please )?trust me|i (promise|swear)|i give you my word|you have my word|i will (protect|look after|help|keep) you|i (have|got) your back|i will not (leave|let) you)\b/],
  ['howold', /\b(how old are you|what is your age|your age|you look (young|old))\b/],
  ['name', /\b(what is your name|who are you|what (do|should|can) (they|i|people) call you|do i know you|have we met)\b|\bmy name is\b|\bi am called\b/],
  ['homethink', /\b((what|how) (do|does|did) (they|people|everybody|everyone|your (family|district|people)) (there |at home |back home |in your district )?(think|feel|say)( there| at home| back home)?( about| of)? ?(this|it|the games|the trials|all this)|proud of you (there|at home|back home)|what are the (games|trials) like (there|at home|for you))\b/],
  ['town', /\b(where (are you|do you come|did you grow up|do you live) ?(from)?|what (town|place|district) |your (town|district|hometown|home town)|what is it like (there|where you)|who else is from)\b/],
  ['draw', /\b(the draw|were you (chosen|drawn|picked|called)|did you (volunteer|step forward|get (chosen|picked|drawn))|when they (called|read|drew) (your|my) name|how did they (pick|choose))\b/],
  ['pack', /\b(the pack|(the )?(strong|trained) ones|the group|who is (together|teaming|working together)|hunting (together|in a group)|careers?)\b/],
  ['people', /\b(the (organi[sz]ers?|producers?|sponsors?|crowd|audience|cameras?|people watching|show)|are they watching|on (tv|television|camera)|game ?makers?|the capitol|who runs this|do you hate them)\b/],
  ['love', /\b(i (love|fancy|like) you|you are (beautiful|pretty|cute|handsome|gorgeous|hot)|kiss me|(can|may) i kiss|(do|have) you (have |got )?(a )?(boyfriend|girlfriend|partner)|are you single|be my (boyfriend|girlfriend)|hold my hand|(can|may) i hold your hand)\b/],
  ['nice', /\b(you are (\w+ )?(good|great|brave|strong|kind|nice|smart|clever|funny|amazing|cool|sweet|a good \w+|incredible)|you (did|were|are doing) (\w+ )?(good|well|great|amazing|brilliant)|good (job|shot|work)|well done|i (admire|respect) you|glad you are (here|alive|okay)|good to see you|i (missed|was looking for) you)\b/],
  ['rude', /\b(you are (\w+ ){0,2}(weak|pathetic|stupid|useless|an idiot|a coward|a liar|ugly|dead|nothing|a joke|scum|a loser|crazy|disgusting|slow|scared)|i (hate|do not (like|trust)) you|screw you|damn you|(go to|to) hell|idiot|coward|you (disgust|make me sick)|liar)\b/],
  ['joke', /\b(tell me something funny|(a|any|good|some) jokes?|make me laugh)\b/],
  ['sing', /\b(sing|can you (sing|whistle|dance)|(do you )?know any songs|a song)\b/],
  ['tellme', /\b(tell me (something|a story|about (yourself|you|your ?self))|talk to me|say something|what (should|shall|do you want to|can) (we|you) talk about|(let us|can we) (just )?(talk|chat)|distract me|(let us )?(change the subject|talk about something else))\b/],
  ['whatnow', /\b(what (do|should|shall|can|are) we (do|doing|going to do)|what now|what is the plan|any ideas|where (should|shall|do) we go|which way|what do you (think|want to do|suggest))\b( \?|$| \.| ,|(?! (of|about)))/],
  ['silence', /^ ?(say nothing|\. \. \.)/],
  ['hello', /^( ?(oh|,|well))* ?(hi|hello|hey|hiya|good (morning|evening|afternoon)|yo|excuse me|psst|what is up|howdy)\b/],
];
const isQ = t => !/^( ?(please|just|and|so|,))* ?do not\b/.test(t) && /^( ?(and|so|but|ok|okay|well|hey|um|,|then|please))* ?(who|what|where|when|why|how|which|do|does|did|is|are|am|was|were|can|could|will|would|should|have|has|may|shall)\b/.test(t);

// --- what they say. Each entry: any, and what a hard, warm, sly, quiet or scared person says instead.
const L = {
  hello: { any: ['Hey.', 'Hi. What is it?', 'Hello. You all right?'], hard: ['What?', 'Say what you want.'], warm: ['Hey, you. Come here.', 'Hi. I’m glad it’s you and not someone else.'], sly: ['Well, hello.', 'Look who it is.'], quiet: ['Hey.', 'Mm. Hi.'], scared: ['Hi. Sorry. You made me jump.', 'Oh. Hi. Keep your hands where I can see them.'] },
  hello_foe: { any: ['That’s close enough.', 'Don’t “hey” me.', 'I can hear you fine from there.'] },
  again: { any: ['You already said hello.', 'Still me.', 'Hello again.'] },
  bye: { any: ['See you. I hope.', 'All right. Watch your back.', 'Go on, then. Be careful.'], hard: ['Fine. Go.', 'Next time we might not be talking.'], warm: ['Take care of yourself. Please.', 'Don’t die, all right?'], sly: ['Until next time.', 'I’ll be around.'], quiet: ['Bye.', 'Go safely.'], scared: ['Wait, already? All right. All right.', 'Be careful. Please be careful.'] },
  bye_pre: { any: ['See you at breakfast.', 'All right. See you around.', 'Later, then.', 'Good talking to you.'] },
  walkoff: { any: ['Hey. I was talking to you.', 'Right. Good talk.', 'Fine. Walk off.', 'Oh. Okay, then.'] },
  quiet: { any: ['Sorry. You’re right.', 'Okay. Whispering.', 'Fine. Quietly, then.'], hard: ['You’re the one making the noise.', 'Don’t tell me to be quiet.'], scared: ['Why? What did you hear? Is somebody there?'] },
  nofight: { any: ['There’s nobody trying to kill you in here. Not yet.', 'Relax. The doors aren’t open yet.', 'Save that for the trees.'] },
  noneed: { any: ['I wasn’t going to hurt you.', 'Easy. Nobody’s fighting.', 'Okay. Okay. I didn’t have my hand on anything.'] },
  truceyes: { any: ['Okay. Hands down, then. Both of us.', 'Fine. Nobody moves fast.', 'All right. We stop. Right now, we just stop.'], hard: ['One wrong move and that’s over.', 'Then put yours away first.'], warm: ['Thank you. I didn’t want to either.', 'Good. I hate this. Good.'], scared: ['Do you mean it? Swear you mean it.', 'Okay. Okay, okay. Don’t come any closer though.'] },
  truceno: { any: ['That’s what I’d say too, if I were losing.', 'I can’t believe you. I’m sorry.', 'Too late for that.'], hard: ['No.', 'You should have said that before.'], scared: ['You’re lying! You’re just waiting for me to turn round!'] },
  warnok: { any: ['Fine. I’m going.', 'All right, all right. Keep your distance, I’ll keep mine.'], hard: ['You move.', 'I was here first.'], warm: ['Okay. I only wanted to talk.', 'I’m not after you. I’ll go.'], sly: ['No need to be like that.', 'Touchy.'], scared: ['I’m going! I’m going, look!'] },
  splitally: { any: ['Just like that? Fine. Don’t follow me.', 'I knew it would come. Good luck. I mean that.', 'All right. Then I never saw you today, and you never saw me.'], warm: ['I wish you wouldn’t. Be careful out there.'], scared: ['No. Please. I don’t want to be on my own again.'] },
  splitnone: { any: ['We were never together.', 'Split from what? We only just started talking.'] },
  huntno: { any: ['{x} hasn’t done anything to me.', 'No. I’m not hunting people. Not yet.', 'Two against one? That’s not me.'], hard: ['Do it yourself.', 'What do I get?'], scared: ['Are you serious? No. No way.'], sly: ['Interesting. Ask me again when there are fewer of us.'] },
  huntfriend: { any: ['{x}? No. {x} is my friend. You just told me something about yourself.', 'You want me to help you kill {x}. No. And I’ll be telling {x}.'] },
  huntyes: { any: ['{x}. Yes. I’ve been thinking the same thing.', 'All right. But we do it quickly, and I don’t want to hear about it afterwards.', 'If we find {x}, I’m with you.'], hard: ['{x} is mine. You can watch the back.', 'Finally. Yes.'], sly: ['I thought you’d never ask. I get first pick of what {x} is carrying.'] },
  huntwho: { any: ['Get who? You have to give me a name.', 'Who are we talking about?'] },
  huntdead: { any: ['{x} is already dead. Didn’t you know?', 'You’re late. {x} is gone.'] },
  huntpre: { any: ['Keep your voice down. We’re not even out there yet.', 'Ask me that again when the doors open, and I might even answer.', 'You’re planning to kill {x} over breakfast. All right. I’ll remember who asked me.'] },
  allied: { any: ['We’re already together. Did you forget?', 'I’m here, aren’t I?', 'You don’t have to ask me again.'] },
  prepact: { any: ['All right. When the doors open, I’ll look for you, not run from you.', 'Yes. You and me. Don’t tell the others.', 'Okay. We go in together. I feel better already, isn’t that stupid?'], hard: ['Fine. But if you slow me down, that’s it.', 'Yes. I’d rather have you next to me than behind me.'], scared: ['Really? You’d want me? Yes. Yes, please.'], sly: ['I was wondering when you’d ask. Deal.'] },
  prenot: { any: ['I don’t know you well enough. Ask me the night before.', 'Maybe. Let me see how you train first.', 'Not yet. Everyone’s promising everyone everything today.'], hard: ['No. I’m better on my own.', 'You’d need to show me something first.'], warm: ['I like you. That’s why I don’t want to say yes and then have to break it.'], scared: ['I don’t know. I can’t tell who’s lying. Can you?'] },
  prefull: { any: ['You’ve already promised two people that. I heard.'] },
  oktill: { any: ['Okay. I’ll stay here. Don’t be long.', 'Fine. I’m not moving.', 'All right. If I hear anything, I’m gone.'] },
  okcome: { any: ['Right behind you.', 'Okay. Lead the way.', 'Coming.'], hard: ['I’m not a dog. But all right.', 'Walk faster, then.'], scared: ['Don’t go too far ahead.'] },
  okhide: { any: ['Down. Got it.', 'Okay. Quiet now.', 'What did you see?'] },
  okrun: { any: ['Going!', 'Where? Just go, I’m with you!', 'Run, then! Run!'] },
  okguard: { any: ['Sleep. I’ll wake you if anything moves.', 'I’ve got it. Go on, shut your eyes.', 'All right. My watch.'], sly: ['Sleep well. I’ll be right here.'], scared: ['Okay. But if I hear something I’m waking you straight away.'] },
  okgo: { any: ['I’ll have a look. Stay where I can find you.', 'All right, I’m going.', 'Okay. If I’m not back soon, don’t come after me.'], hard: ['Send me, why don’t you. Fine.'], scared: ['On my own? All right. All right, I’ll go.'] },
  notyours: { any: ['You don’t give me orders. We’re not together.', 'Why would I do what you say?', 'I’m not with you. Are you asking me to be?'], hard: ['Don’t tell me what to do.', 'Ha. No.'], scared: ['Why? What are you going to do?'] },
  orderpre: { any: ['Where? There’s nowhere to go in here.', 'You’re practising giving orders. I can tell.', 'Save that for when we’re out there.'] },
  behind: { any: ['What? Where?', 'I don’t see anyone. Where?', 'Who is it?'] },
  handit: { any: ['For me? Hold it out, then.', 'Really? Hold it out to me.', 'Are you sure? Okay. Hold it where I can reach it.'], hard: ['What’s the catch? Hold it out.', 'Show me first.'], scared: ['Is there something wrong with it? Hold it out. Slowly.'] },
  gotit: { any: ['Thank you. I mean it.', 'You’re serious. Thank you.', 'I won’t forget this.'] },
  nowant: { any: ['Keep it. You need it more than me.', 'I’ve no use for that. Thanks, though.'] },
  give: { any: ['Here. {i}. That’s all I can spare.', 'Take this. {i}. Don’t say I never gave you anything.', 'All right. {i}. You’d do the same for me. Wouldn’t you?'], hard: ['{i}. Now we’re even, whatever we were.', 'Here. {i}. Stop looking at me like that.'], warm: ['Of course. {i}. Take it slowly.', 'Here, {i}. You should have said something sooner.'] },
  havenone: { any: ['I haven’t got any. I wish I had.', 'I’ve got nothing like that. Look, empty.', 'I’m out as well.'] },
  wontgive: { any: ['I’ve got one left and I need it. I’m sorry.', 'If I give it to you, then I’m the one asking.', 'What would you give me for it?'], hard: ['Yes, I have some. No, you can’t have it.', 'Find your own.'], warm: ['I want to. I really can’t. I’m sorry.'], sly: ['I might. What have you got?'] },
  needpre: { any: ['They feed us in here. Eat while you can.', 'Ask at the hatch. They won’t give me anything extra either.', 'Nobody has anything in here. That’s the whole point.'] },
  trade: { any: ['Maybe. What have you got? Hold it out.', 'Show me what you’ve got and I’ll tell you.', 'I’d swap something. Hold yours out first.'] },
  tradepre: { any: ['Swap what? They took everything when we came in.', 'I’ll swap you my porridge. That’s all I’ve got.'] },
  hurtbad: { any: ['It’s my {p}. It’s bad. I’ve been trying not to look at it.', 'My {p}. It won’t stop properly. Have you got anything for it?', 'I got cut. My {p}. I’m all right. I’m not all right.'], hard: ['It’s my {p}. I’ll live.', 'Don’t worry about my {p}. Worry about yours.'], quiet: ['My {p}.', 'It’s nothing. It’s my {p}. It’s nothing.'], sly: ['A scratch. I wouldn’t get any ideas.'] },
  hurtlie: { any: ['I’m fine. Why do you ask?', 'Not hurt at all. Try me.'] },
  hurtno: { any: ['No. I’m in one piece. You?', 'Tired, that’s all. Nothing’s broken.', 'I’m okay. Just scratches.'] },
  helpyou: { any: ['Sit down. Here, {i}. Press it on hard.', 'Show me. Okay. Here’s {i}. Use it now, not later.'] },
  helptalk: { any: ['I’ve got nothing to put on it. Press on it. Harder than that. Keep pressing.', 'Find something clean and tie it tight. I’d do it myself if I had anything.', 'Keep it above your heart if you can, and don’t stop pressing.'] },
  helpno: { any: ['I can’t help you. I’m sorry. I can’t.', 'Why would you tell me that? You shouldn’t tell people that.'], hard: ['That’s your problem.', 'You just told me you’re hurt. Think about that.'], sly: ['How badly, would you say?'] },
  helppre: { any: ['Tell the medic, before they lock the doors. Go now.', 'What’s wrong? Sit down a second.', 'You’re all right. Breathe. We’re not out there yet.'] },
  deadsaw: { any: ['It was {x}. I saw it. I don’t want to talk about it.', '{x}. I was there. It was quick, if that helps.'] },
  deadheard: { any: ['{x}. They put the face up.', '{x} is gone. I saw it on the screens.'] },
  deaddont: { any: ['I don’t know who. I heard it too. I keep counting who I haven’t seen.', 'I heard it. They don’t tell us who until dark.', 'Could be anyone. I’m just glad it isn’t you.', 'No idea. I hope it isn’t {f}.'] },
  deadword: { any: ['Somebody told me {x} is dead. I haven’t seen it for myself.', '{x}, from what I’ve heard. I hope it’s wrong.', 'I was told it was {x}. I don’t know what to believe in here.'] },
  deadlie: { any: ['It was {x}. I’m sure of it.', '{x}, I think. Somebody told me.'] },
  deadme: { any: ['It was {x}. It was me or {x}. I don’t want to say any more.', '{x}. I did that. You can go now, if you want to.'] },
  deadnone: { any: ['Nobody yet, that I know of. Give it time.', 'Not one so far. That won’t last.'] },
  alive: { any: ['As far as I know, {x} is still out there.', 'I haven’t heard anything about {x}. So alive, I suppose.', '{x} was fine the last time I saw anything.'] },
  count: { any: ['I’ve counted {n} gone. So {m} of us left.', '{n} so far. That leaves {m}, and you and me are two of them.'] },
  count0: { any: ['All of us, as far as I know. Twenty-four.', 'Nobody’s gone yet. I’ve been listening.'] },
  seenone: { any: ['I saw {x} {d}. {ago}.', '{x} was {d}. {ago}. Moving, not resting.', '{ago} I saw {x}, {d}. I went the other way.'], quiet: ['{x}. {d}. {ago}.'], scared: ['{x}! {x} was {d}! {ago}. I just ran.'] },
  seenow: { any: ['{x} is right over there. Don’t look round.', 'I can see {x} from here. {d}. Keep your voice down.'] },
  seennot: { any: ['I haven’t seen {x} since it started.', 'No. I don’t know where {x} is. That worries me.'] },
  seenno: { any: ['Nobody. Not for a long time. It’s almost worse.', 'I haven’t seen anyone. I hear things, but I don’t see anyone.', 'Only you.'] },
  seenwont: { any: ['Why would I tell you that?', 'Look for yourself. I’m not your scout.'] },
  seenpre: { any: ['{x}? Around somewhere. Try the training floor.', 'Everyone’s in here somewhere. Nobody can leave.'] },
  told: { any: ['{x}? {d}? Okay. Thank you. I’ll stay away from there.', 'Good to know. I owe you for that.', '{x}. All right. I’ll keep my eyes open.'] },
  tolddoubt: { any: ['Is that true? I can’t tell with you.', 'You would say that, wouldn’t you?', 'Maybe. I’ll look for myself.'] },
  tolddead: { any: ['{x} is dead? No. When?', 'Oh. {x}. We talked, only the other day.', 'Dead. You’re sure? You saw it?'], hard: ['Good. One less.', 'Dead? How?'], scared: ['Don’t say that. Who did it? Are they close?'] },
  toldknew: { any: ['I know. I saw the face go up.', 'I know. I was hoping I’d dreamed it.'] },
  toldalive: { any: ['No. I’ve seen {x} since. Why would you say that?', 'That’s not true, and we both know it.'] },
  toldbad: { any: ['{x} said that? To you?', 'I wondered. {x} has been looking at me strangely.', 'Thank you for telling me. I’ll watch {x}.'] },
  water_where: { any: ['The stream’s clean higher up. Don’t drink where it’s standing still.', 'Go uphill for water. The low pools make you sick.', 'I’ve been drinking from the stream, above the rocks. I’m still alive.'] },
  foodwhere: { any: ['There are berries, but learn which ones. The dark shiny ones will kill you.', 'Fish, if you’re patient. Or set a snare and walk away from it.', 'I’ve been eating anything a bird eats. It’s not a good system.'] },
  flood: { any: ['When the siren goes, you go up. Don’t stop for your things.', 'Every time it rises it comes higher. I sleep as high as I can.', 'I keep looking at the tide marks on the trees. Then I climb some more.'] },
  cold: { any: ['When the siren goes, you go down. Don’t stop for your things.', 'Every time it comes lower. I sleep as low as I dare.', 'I looked back up once and I couldn’t see the ridge any more. Just white.'] },
  smoke: { any: ['When the siren goes, you go down. Don’t stop for your things.', 'Every time it hangs lower. I sleep down here, under the seats.', 'I looked up and the top rows were just gone. Black, and red underneath.'] },
  fog: { any: ['When the siren goes, you go down. Don’t stop for your things.', 'It sits on the trees and every time it sits lower. I sleep on the sand.', 'And don’t trust the trees even without it. There’s a bell, and then some part of this place goes wrong. Never the same part.'] },
  fogsoon: { any: ['Any minute. Get down to the sand, now.', 'Soon. Can’t you smell it? It’s sweet. We have to get out of these trees.'] },
  blaze: { any: ['When the siren goes, you go down. Don’t stop for your things.', 'If it falls behind you, run at the horn. They want you to, but run anyway.', 'I looked up and the whole ridge was orange. I haven’t slept up there since.'] },
  blazesoon: { any: ['Any minute. Get down low, now.', 'Soon. Can’t you smell it? We have to get out of these woods.'] },
  smokesoon: { any: ['Any minute. Get down low, now.', 'Soon. Can’t you smell it? We have to get off these stands.'] },
  ash: { any: ['When the siren goes, you go down. Don’t stop for your things. And don’t eat a thing in here.', 'The mountain goes off and the ash comes down after it. Lower every time.', 'It’s the prettiest place I’ve ever seen and all of it wants to kill you. Drink rain. Nothing else.'] },
  ashsoon: { any: ['Any minute. Get down low, now.', 'Soon. Can’t you feel the ground? We have to get off this hill.'] },
  coldsoon: { any: ['Any minute. Get down low, now.', 'Soon. Can’t you hear it? We have to get off this hill.'] },
  floodsoon: { any: ['Any minute. Get up high, now.', 'Soon. Can’t you hear it? We have to climb.'] },
  floodpre: { any: ['Water one year, cold the next. They won’t say which one we get.', 'I asked the coach what it’ll be out there. He just looked at the doors.', 'Someone said flood. Someone else said snow. Nobody knows.'] },
  time: { any: ['I’ve stopped keeping track. It’s light or it’s dark.', 'No idea. It feels like a week.', 'Late. It’s always late in here.'] },
  timenight: { any: ['Middle of the night, I think. The worst part.', 'Dark. That’s all I know. A long way till morning.'] },
  timepre: { any: ['Not long now. I keep looking at that clock and I wish I didn’t.', 'Too early for this. Or too late. One of them.'] },
  tired: { any: ['I shut my eyes for a minute and hear footsteps. So no.', 'I can’t remember the last time I slept properly.', 'If somebody sat up with me, I could sleep for a year.'] },
  tiredpre: { any: ['Not really. The person above me cries. I don’t mind. I just lie there and listen.', 'About an hour. You?'] },
  hungry: { any: ['I could eat this tree.', 'I had something yesterday. I think it was yesterday.', 'Always. It stops hurting after a bit, and then you get stupid. That’s when you have to be careful.'] },
  fedok: { any: ['I’m all right for now. You?', 'I found something this morning. I’m fine.'] },
  hungrypre: { any: ['I can’t eat. I know I should. Everyone says eat now.', 'I’ve had three breakfasts. I’m trying to be sensible.'] },
  cold: { any: ['Freezing. I can’t feel my hands.', 'I’m so cold I’ve stopped shivering. That’s bad, isn’t it?'] },
  weaponq: { any: ['This? {i}. I’m still learning not to cut myself.', '{i}. I got it at the start and I nearly died for it.', 'You can look at it. You can’t hold it.'], hard: ['{i}. Come closer and I’ll show you how it works.'] },
  unarmed: { any: ['Nothing. My hands. Please don’t tell anyone.', 'I’ve got nothing. I ran and I didn’t pick anything up.'] },
  weaponpre: { any: ['Nothing yet. You?', 'They only let us use them on the floor. Which one are you going for?'] },
  listen: { any: ['I heard it too. Stay still.', 'Where? Behind us?', 'Don’t move. Just listen a second.'], hard: ['Let them come.', 'I heard it. One person. Heavy.'], scared: ['Oh no. Oh no. Where? Which way?'] },
  listenno: { any: ['It’s the wind. I think it’s the wind.', 'I don’t hear anything. Now I’m listening for it, though.'] },
  listenpre: { any: ['It’s the pipes. They’ve been doing that all night.', 'That’s just the building. I think it’s the dam.'] },
  sorry: { any: ['It’s all right.', 'Forget it. We’re all doing our best.', 'Okay. Thank you for saying it.'], hard: ['Sorry doesn’t fix it.', 'Fine.'], warm: ['Don’t be. Come on.', 'I know. It’s okay.'] },
  sorrybad: { any: ['You hurt me, and now you’re sorry. I don’t know what to do with that.', 'I’m not ready to hear that.'] },
  thanks: { any: ['Don’t mention it.', 'It’s nothing.', 'You’d do it for me. I hope.'], hard: ['Don’t get used to it.', 'Mm.'], warm: ['Of course. Any time.', 'You don’t have to thank me.'], sly: ['I’ll think of a way for you to repay me.'] },
  trustyes: { any: ['I believe you. I don’t know why, but I do.', 'Okay. I’m going to hold you to that.', 'All right. Me too. I promise too.'] },
  trustno: { any: ['Everybody says that.', 'I’d like to believe you.', 'Then show me. Don’t tell me.'], hard: ['Your word’s worth nothing out here.', 'We’ll see.'] },
  age: { any: ['{a}. Too young for this. So’s everyone.', 'I’m {a}. I had a birthday not long ago. It was a good one, too.', '{a}. How old are you?'], quiet: ['{a}.'] },
  name: { any: ['{me}. I’m from {town}. And you’re {you}. I know. I’ve been learning everybody’s name.', '{me}. We have met, you know.', 'I’m {me}. You can call me that. Most people here just point.'] },
  grewdone: { any: ['That’s about all of it. What about you?', 'I’ll run out of childhood if you keep asking. Tell me about yours.', 'I’ve told you the good bits. Your turn.'] },
  notalone: { any: ['I’m not. I’ve got you, haven’t I?', 'You’re standing right there. That counts.'] }, alonewith: { any: ['I’m not. {x} is about somewhere.', 'What makes you think I am? {x} is with me.'], hard: ['I’m not. {x} can see you from there.'] },
  alonepre: { any: ['There’s {x}, from home. It’s not the same as having somebody, though.', 'I know {x}, and that’s it. I’m not good at rooms.'] }, tellalone: { any: ['I don’t know who to sit with. Is that stupid?', 'I haven’t worked out who’s being nice and who’s only counting.'] },
  aloneone: { any: ['{x} and me came from the same place. Now it’s only me.', 'I had {x}, from home. Not any more.'] }, alonedone: { any: ['I told you why. It hasn’t changed.', 'Because nobody better has turned up. Yet.', 'It’s only lonely when somebody mentions it.'] },
  townlive: { any: ['{town}. It doesn’t feel real from in here.', '{town}. They’ll all be watching, in the square. That’s how they do it.', '{town}. {life}', '{town}. {games}'] },
  homethink: { any: ['{town}? {games}'] },
  nopeople: { any: ['There’s nobody else from {town} left, as far as I know.', 'It’s just me now, from {town}.'] },
  mates: { any: ['{x} is from {town} too. I used to see {xhim} around. It makes this harder.', '{x} and me, we’re both from {town}. We don’t talk about it.'] },
  signed: { any: ['I signed for it. {why}', 'Nobody drew me. I put my name down against what we owed. {why}'] },
  sent: { any: ['They voted. The whole district. I watched the hands go up.', 'My district picked me. I could tell you exactly who put their hand up.', 'I got sent. People I’ve known all my life, and they couldn’t look at me after.'], hard: ['They voted for me. If I get home, I’ve got a list.'] },
  packnames: { any: ['{x} and {y} left the doors together. Stay out of their way.', '{x}’s lot. They were agreed before we ever came out here.'], scared: ['{x} and {y}. They’re hunting together. I heard them laughing.'] },
  packme: { any: ['Yeah, I’m with {x}. So think about what you do next.', 'You’ve been counting us. That’s smart.'], sly: ['Me? With {x}? Who told you that?'] },
  packover: { any: ['That group’s finished. They turned on each other.', 'They broke up. I wouldn’t relax, though. They’re just hunting one at a time now.'] },
  priceyou: { any: ['There’s a price on you. I heard it. So did everyone.', 'You’re the one they’re paying for. You shouldn’t be standing in the open.'], sly: ['Everyone wants to be your friend now, I bet. I heard what you’re worth.'], scared: ['It’s you! They said your name! Don’t stand next to me!'] },
  priceme: { any: ['It’s on me. You heard it too. So are we going to have a problem?', 'They put a price on me. I didn’t even do anything.'], scared: ['Please don’t. I know what they said. Please.'], hard: ['It’s on me. Come and get it, then.'] },
  pricex: { any: ['It’s {x}. Whoever does it gets paid.', '{x}. I’d feel sorry for {xhim} if I had the time.'], hard: ['{x}. And I could use what they’re paying.'], warm: ['It’s on {x}. I’m not doing it. Not for a drum.'] },
  priceno: { any: ['There’s no price on anybody right now. Not that they’ve told us.', 'Nobody I know of. Give them time.'] },
  coachq: { any: ['Mine came back from this, years ago. Still checks the doors.', 'All I ever got told was water first, and don’t trust the quiet ones.', 'My coach couldn’t look at me for long. I worked out why.'], sly: ['My coach told me plenty. I’m not telling you.'], hard: ['Mine said, don’t make friends. Then you walked over.'] },
  trucenow: { any: ['They said no fighting until they call it. I’m not going to be the one who tests it.', 'It’s still on. Nobody touches anybody. Then it ends, and we’d better not be standing here.'], hard: ['It’s on. Enjoy it.'], scared: ['It’s still on, isn’t it? Tell me it’s still on.'] },
  drumsnow: { any: ['Drums are half price, and they’re telling everyone where they land. So everyone will be there.', 'Cheap drums. It’s bait. I still want one.'] },
  termsno: { any: ['Nothing’s changed that I’ve heard.', 'They haven’t called anything. You’d know. It’s loud enough.'] },
  drawn: { any: ['They read my name out and I looked round to see who it was.', 'My name came out. My legs walked me up there. I don’t remember deciding to.', 'It got so quiet when they said it. I could hear a baby at the back.'] },
  stepped: { any: ['I stepped forward. {why}', 'Nobody pushed me. I put my hand up. {why}'] },
  packlive: { any: ['Some of the strong ones were eating together every night. I’d stay out of their way.', 'If you see a fire at night, that’s them. They don’t need to hide.', 'I keep off the open ground. That’s where a group finds you.'] },
  packpre: { any: ['Look who sits together and doesn’t laugh. That’s the group to worry about.', '{x} asked who I was going in with. That’s not a friendly question.', 'The strong ones find each other. They always do. I’d keep your head down.'] },
  org: { any: ['They’re listening to this right now. Hello. I hope you’re comfortable.', 'I try to forget the cameras. Then one moves.', 'They want us to hate each other. It’s easier to watch.'], hard: ['I’d like five minutes with one of them. In here. With the doors shut.', 'Let them watch. I’m not going to cry for them.'], sly: ['Smile when you say that. Somebody up there has money to spend.'], scared: ['Don’t say things like that out loud. They can hear us.'] },
  love: { any: ['Oh. That’s... not what I expected you to say.', 'Don’t. Please. One of us is going to have to live with this.', 'You pick your moments. Ask me again if we’re both alive tomorrow.'], hard: ['Is that supposed to stop me?', 'You’re very strange. Don’t stop, though.'], warm: ['That’s the nicest thing anyone’s said to me in this place.', 'I like you too. I wish I’d met you anywhere else.'], sly: ['Careful. The cameras love that sort of thing.'], quiet: ['...Oh.', 'I don’t know what to say to that.'] },
  nice: { any: ['Thank you. I needed that today.', 'Do you think so?', 'You’re not so bad yourself.'], hard: ['Flattery won’t save you.', 'I know.'], warm: ['Stop it. Thank you.', 'You’ve no idea how much that helps.'], sly: ['Go on. Don’t stop there.'], quiet: ['Thanks.'], scared: ['Really? I don’t feel like it.'] },
  rude: { any: ['Say that again when it matters.', 'Is that supposed to hurt? I’ve had worse from my own family.', 'Nice. Really nice.'], hard: ['Come here and say it.', 'Keep talking. I’m enjoying this.'], warm: ['You don’t mean that. You’re frightened.', 'That was a horrible thing to say.'], sly: ['And yet you keep talking to me.'], quiet: ['...', 'Fine.'], scared: ['Why would you say that?'] },
  joke: { any: ['Twenty-four people walk into a forest. That’s it. That’s the joke.', 'My brother knows a hundred jokes. I know the ends of about four.', 'What did the tree say to the climber? Nothing. It’s a tree. I’m so tired.', 'I was going to tell you one about the food here, but you’ve suffered enough.'] },
  sing: { any: ['I only know the one my mother sang, and I’d cry. So, no.', 'Not here. Sound carries. Maybe if we get out.', 'I can whistle. Badly. It scares the birds.'] },
  tell: { any: ['Something true? I hid my own letter from my family for two days.', 'When I was small I thought the dam was the edge of the world. I wasn’t far wrong.', 'I keep thinking about toast. Just hot toast. That’s all there is in my head.', 'I counted the steps from the bus to the door. Forty-one. I don’t know why I’m telling you that.', 'I’ve never been this far from {town} before. I always wanted to travel. Ha.', 'I once got lost for a whole day, two streets from my house. So don’t follow me.'] },
  plan: { any: ['Water first. Then somewhere high before it gets dark.', 'We keep moving. Whoever sits still gets found.', 'Let’s get off the open ground and then think.', 'Find food, stay out of sight, and let the others wear each other out.'] },
  planalone: { any: ['I’m going up, away from the noise. You should too.', 'I’m not telling you where I’m going. Don’t take it personally.', 'Honestly? I’m making it up as I go.'] },
  planpre: { any: ['Trees. Straight for the trees. I’m not dying over a backpack.', 'Try everything on the floor once, and don’t let them see what you’re good at.', 'Be boring. Boring people get left alone. That’s my whole plan.'] },
  // answers in the match itself
  fearlive: { any: ['All the time. It’s just a noise in the background now.', 'Yes. Mostly at night. Mostly of the quiet.', 'I was more scared before. Now I’m just tired.'], hard: ['No. I’m angry. It’s more use.', 'Ask me when it’s over.'], scared: ['Can’t you tell? Look at my hands.'] },
  howlive: { any: ['Still here. That’s about all I can say.', 'Tired. Hungry. Alive. You?', 'Better for hearing someone talk like a normal person.'], hard: ['Standing up. That’s enough.'], scared: ['Not good. I keep seeing things in the trees.'] },
  winlive: { any: ['I’m not thinking about winning. I’m thinking about tonight.', 'Somebody has to. Why not me?', 'I don’t know. I didn’t think I’d still be here now.'] },
  killlive: { any: ['Not yet. I don’t know what I’ll do when it’s in front of me.', 'I haven’t had to. Don’t make me.'] },
  killdid: { any: ['Yes. {x}. I don’t sleep.', 'I killed {x}. You can think what you like about me. I think it too.'] },
  melow: { any: ['I’m deciding. Talk slowly.', 'No, I don’t trust you. I’m talking to you. That’s different.'] },
  memid: { any: ['I don’t want to hurt you. Let’s leave it at that.', 'If I wanted to, I’d have done it by now.', 'I trust you more than the dark. That’s something.'] },
  mehigh: { any: ['I trust you. Don’t make me sorry.', 'I’d know by now if you were going to do something. I think.', 'You’re the only one out here I’d turn my back on. In a good way.'] },
  // a person
  xfriend: { any: ['{x} is a good one. Don’t hurt {xhim}.', '{x}? I like {xhim}. That’s a problem, isn’t it?', '{x} has been decent to me. I won’t say anything against {xhim}.'] },
  xfoe: { any: ['{x}? I wouldn’t turn my back on {xhim}.', 'I don’t trust {x}. I can’t tell you why. I just don’t.', 'If {x} comes near me I’m not waiting to hear what {xhe} wants.'] },
  xskill: { any: ['{x} is {s}. I’ve watched {xhim}.', 'Careful with {x}. {Xhe} is {s}.', 'All I know about {x} is that {xhe} is {s}.'] },
  xdunno: { any: ['{x}? I’ve hardly spoken to {xhim}.', 'I don’t really know {x}. {Xhe} keeps to {xself}.'] },
  xdead: { any: ['{x} is dead. I’d rather not.', 'Don’t. {x} is gone.'] },
  xself: { any: ['That’s me. You’re talking to me.', 'What about me?'] },
  // when nothing else fits
  q_where: { any: ['I don’t know where. If I did, I’d be there already.', 'I couldn’t tell you. I’d only be guessing, and that gets people killed.', 'No idea. I haven’t seen it.'] },
  q_when: { any: ['I don’t know when. Nobody tells us anything.', 'I haven’t heard. You’d know as much as I do.', 'Soon, I think. But that’s a guess.'] },
  q_who: { any: ['I don’t know who. I’d tell you if I did.', 'Honestly, I couldn’t tell you. Who do you think?', 'I’m not sure. I haven’t heard any name.'] },
  q_why: { any: ['I don’t know why. Do you?', 'I haven’t got an answer to that. Not a good one.', 'I couldn’t tell you why. I’ve wondered too.'] },
  q_how: { any: ['I don’t know how. I’d have to see it done.', 'No idea. If you find out, tell me.', 'I couldn’t tell you how. Nobody ever showed me.'] },
  q_can: { any: ['I think so. What do you need?', 'Maybe. What for?', 'I can try.'], hard: ['Depends what’s in it for me.', 'Maybe.'], low: ['No. Not for you.', 'I don’t think so.'] },
  q_yes: { any: ['Yes, I think so. Why?', 'I think so, yes.', 'Yeah. Don’t you?', 'Sometimes.'] },
  q_no: { any: ['No, I don’t think so.', 'Not really. Why do you ask?', 'No. Should I?', 'Not that I know of.'] },
  q_like: { any: ['{o}? I do, yes. I miss it.', '{o}? I used to. Before all this.', '{o}. Ha. I haven’t thought about that in days.', 'Not really. What is it with you and {o}?'] },
  q_what: { any: ['I’m not sure what you want to hear. Ask me another way?', 'I don’t know. Nobody’s told me anything about that.', 'I haven’t thought about it. What made you ask?', 'I can’t tell you that. I really don’t know.'] },
  can_yes: { any: ['I can {o}. I’m not bad at it, either.', 'Yes. It’s about the only thing I’m good at in here.', 'I can. Keep that to yourself.'] }, can_no: { any: ['Not well. Don’t tell anyone.', 'I can’t {o} to save my life. That’s a bad joke, isn’t it?', 'Barely. I’m learning.'] },
  stmt: { any: ['What makes you say that?', 'Go on. I’m listening.', 'I hadn’t thought of it like that.', 'Maybe so. It’s good to hear somebody talk, anyway.', 'I don’t know what to say to that. But I heard you.', 'All right. And what do you want to do about it?', 'You’ve thought about this more than I have.', 'Okay. Is that all, or is there more?'], hard: ['And?', 'Why are you telling me this?', 'If you say so.'], sly: ['Interesting. Tell me more.'], quiet: ['Mm. Go on.', 'Maybe.'], scared: ['Can we talk about that later? I keep listening for things.'] },
  huh: { any: ['Sorry, say that again? I didn’t catch it.', 'What? You’re mumbling.', 'I didn’t hear you. Come closer.'] },
  still: { any: ['...Are you going to say something?', 'You came all the way over here to look at me?', 'What? You’re just standing there.'] },
  thinking: { any: ['Hm.', 'Wait. Let me think.', 'Hang on.'], hard: ['Hm.'], quiet: ['Hm.'], scared: ['Um. Wait.'] },
  busy: { any: ['Not now!', 'I can’t talk! Not now!'] },
  far: { any: ['What? Come closer!', 'I can’t hear you!'] },
  enough: { any: ['I don’t want to talk any more. Not now.', 'That’s enough. I need to think.', 'Let’s stop there. We’ve been standing here too long.'] },
};
Object.assign(L, LINES);
// Everyday subjects. Whatever you bring up, they have something of their own to say about it, and often want to know about you.
const T = [
  ['dog', /\b(dogs?|cats?|pets?|puppy|horses?)\b/, ['We had a dog that ate a whole boot once. The whole boot.', 'I miss having an animal about. They don’t want anything from you.'], 'Have you got a dog at home?'],
  ['music', /\b(music|songs?|band|guitar|sing(ing)?|dance|dancing|party|parties)\b/, ['I’ve had the same song stuck in my head since the draw. I hate it now.', 'I was going to go dancing the week they called my name.'], 'What do you listen to?'],
  ['school', /\b(school|college|university|class|teachers?|exams?|homework)\b/, ['I was good at school until I had to start working.', 'I had a teacher who said I’d be on television one day. Well.'], 'Did you like school?'],
  ['sport', /\b(football|soccer|basketball|sports?|running|swim(ming)?|gym|baseball|team)\b/, ['I used to be quick. Then I met the people in here.', 'I only ever played in the street. No shoes, half the time.'], 'Did you play anything?'],
  ['weather', /\b(weather|rain(ing)?|snow|storm|wind|sunny|sunshine|cold|hot)\b/, ['At home I like the rain. In here it just gets into everything.', 'If it rains again tonight I’m going to lose my mind.'], null],
  ['stars', /\b(stars?|moon|sky|sunset|sunrise|clouds?)\b/, ['You can see the same stars from my roof. I keep telling myself that.', 'I don’t know if that’s the real sky or if they do something to it.'], null],
  ['food', /\b(pizza|chocolate|cake|coffee|burgers?|breakfast|dinner|cook(ing)?|hungry|ice cream|soup|toast|cheese)\b/, ['Don’t. I dreamed about soup last night and woke up chewing.', 'If I get out I’m going to eat until somebody stops me.'], 'What’s the first thing you’d eat?'],
  ['birthday', /\b(birthday|christmas|holidays?|summer|weekend)\b/, ['We always had everyone round at ours. Too many people, not enough chairs.', 'I had plans for this summer. Isn’t that funny?'], null],
  ['dream', /\b(dreams?|dreamed|nightmares?)\b/, ['I dream that I’m late for something, and then I wake up here.', 'I dream about the door opening. Every night. It never finishes.'], 'Do you dream in here?'],
  ['god', /\b(god|pray(er|ing)?|church|heaven|religion|believe in)\b/, ['I’ve been praying. I don’t know who to. I just say it.', 'My gran prays enough for both of us.'], null],
  ['money', /\b(money|rich|prize|cash|win(ning)? it|spend)\b/, ['I’ve never had enough money to know what I’d do with it.', 'I’d buy a door with a really good lock. That’s all I want now.'], 'What would you do with it?'],
  ['forest', /\b(trees?|forest|birds?|animals?|wol(f|ves)|bears?|snakes?|insects?|wasps?|spiders?)\b/, ['I don’t mind the animals. They only want to eat. It’s people I can’t work out.', 'When the birds go quiet, I stop walking. That’s the one thing I’ve learned.'], null],
  ['death', /\b(die|dying|death|dead|killed|funeral|after we die)\b/, ['I try not to think about it, and then it’s all I think about.', 'I just don’t want it to hurt. Is that a stupid thing to say?'], null],
  ['afterlife', /\b(when (this|it) is over|if (we|i|you) (get|make it) out|after (this|the match|all this)|go(ing)? home|one of us|only one)\b/, ['If I get home I’m going to sit on the step and not speak to anyone for a week.', 'There’s only one door out. I keep trying to make that come out differently.'], 'What’s the first thing you’d do?'],
  ['friend', /\b(friends?|friendship|lonely|alone)\b/, ['I didn’t come here to make friends. It keeps happening anyway.', 'It’s the being alone that gets me. I didn’t expect that.'], 'Are you all right on your own?'],
  ['tv', /\b(tv|television|films?|movies?|famous|phone|internet|games?)\b/, ['We used to watch this, every year, all of us on one sofa. I ate crisps. I think about that a lot.', 'I always shouted at the screen. “Climb, you idiot.” It’s different from in here.'], null],
  ['clothes', /\b(clothes|shoes|boots|jacket|hair|shower|wash|smell|bath)\b/, ['I’d give anything for dry socks. Anything.', 'I smell like something that lives under a bridge. So do you, no offence.'], null],
  ['missq', /\b(what|who|anything|anyone) (do|did|would) you miss\b|\bdo you miss (any|home|them|your|it)/, ['My own bed. Being bored. I used to complain about being bored.', 'Somebody shouting up the stairs that dinner’s ready.', 'Being dry. That’s all I think about. Dry socks.', 'My friends being idiots. I’d give anything for one stupid evening.'], 'What about you?'],
  ['miss', /\b(i miss|miss (my|him|her|them|home)|my (mum|mom|mother|dad|father|sister|brother|family|parents|gran|grandmother))\b/, ['I know. I do it too. I say their names in my head at night, in order.', 'Don’t stop thinking about them. It’s the only thing in here that’s really yours.', 'I keep wondering what mine are doing right this minute.'], 'Who do you miss most?'],
  ['unfair', /\b(messed up|unfair|not fair|(hate|sick of|tired of) (this|it|all)|crazy|insane|horrible|awful|terrible|sucks|stupid|wrong)\b/, ['It is. And everyone at home will watch it over dinner.', 'I know. I keep waiting for someone to come in and say it’s over.', 'You’re right. Saying it out loud helps, a bit.'], null],
  ['scared', /\bi am (\w+ )?(scared|afraid|terrified|frightened|nervous|worried)\b/, ['Me too. I thought I was the only one.', 'Good. It keeps you awake. Be scared and keep moving.', 'Breathe out slowly. Longer than you breathe in. It works, a little.'], 'What scares you most?'],
  ['despair', /\b(can ?not do this|give up on|(we|i) (are|am) (going to|all going to) die|no (hope|point)|want to go home|do not want to (die|be here))\b/, ['Not today. Just get to tonight. That’s all I ever do.', 'Look at me. You’re still standing up. That’s all it takes, one more time.', 'I think that every hour. Then the hour ends.'], null],
  ['tiredme', /\bi am (\w+ )?(tired|exhausted|sleepy|cold|hungry|thirsty)\b/, ['I know. Don’t sit down yet, though. It’s harder to get up.', 'Me too. We’d make a sad pair.'], null],
  ['colour', /\b(colou?rs?|red|blue|green|yellow)\b/, ['Yellow. Our front door was yellow.', 'Blue, I suppose. I used to say green, but I’ve seen enough green.'], 'What’s yours?'],
  ['work', /\b(work(ing)?|job|boss|shift)\b/, ['Work was awful. I’d go back tomorrow and never complain again.', 'I had a shift on Monday. Nobody’s told them I’m not coming.'], 'What did you do?'],
];
// What they ask you back, out there. Before the match the longer list in voice-chat.js is used.
const q = (id, subj, wants, text, cards) => ({ id, subj, wants, text, cards });
export const ASKLIVE = [
  q('fl1', 'how', 'feeling', 'Are you holding up?', null), q('fl2', 'food', 'yesno', 'Have you eaten anything today?', null), q('fl3', 'rival', 'person', 'Who have you run into so far?', null), q('fl4', 'alone', 'yesno', 'Are you on your own?', null), q('fl5', 'kill', 'yesno', 'Have you had to kill anyone?', null), q('fl6', 'plan', 'plan', 'Where are you heading?', null), q('fl7', 'last', 'plan', 'What happens if it’s just you and me at the end?', null), q('fl8', 'home', 'person', 'Who’s watching you at home?', null), q('fl9', 'hurt', 'yesno', 'Are you hurt? You’re walking strangely.', null), q('fl10', 'sleep', 'yesno', 'Have you slept at all?', null), q('fl11', 'after', 'open', 'What’s the first thing you’ll do if you get out?', null), q('fl12', 'regret', 'open', 'Do you ever wish you’d just stayed at home?', null),
];
const HEARD = { food: { yes: 'Good. I’m jealous.', no: 'You have to eat something. Even roots. I mean it.' }, alone: { yes: 'Me too. It’s worse at night, isn’t it?', no: 'Then where are they? Are they watching us?' }, kill: { yes: 'I thought so. You’ve got that look.', no: 'Good. I hope it stays that way.' }, hurt: { yes: 'Wrap it. Now, before it gets hot.', no: 'All right. If you say so.' }, sleep: { yes: 'Lucky. I can’t.', no: 'No. Nor me. We’re going to start making mistakes.' } };
const SK = { melee: 'good in a fight', ranged: 'deadly with a bow', throw: 'very good at throwing', climb: 'the best climber I’ve seen', swim: 'at home in the water', cold: 'tough in the cold', snare: 'clever with snares', medic: 'good with wounds', track: 'very good at following people', stealth: 'hard to hear coming', craft: 'good at making things', lock: 'good with locks', read: 'good at reading people', stamina: 'hard to tire out', block: 'hard to hit', fire: 'good with fire' };
const SKIP = new Set('the a an it that this them him her you me us your my any some much many really very being going about with for to of in on at is are be do did does ever even still like love hate enjoy want not no yes more most other others things thing stuff anything something one here there now then people'.split(' '));

export function createFree({ rng = Math.random, chat = null } = {}) {
  const said = new Map(), told = new Map(), F = {}; let clock = 0; const low = s => s;
  const pick = l => { let b = l[0], bu = 1e9; const o = rng() * l.length | 0; for (let i = 0; i < l.length; i++) { const x = l[(i + o) % l.length], u = said.get(x) || 0; if (u < bu) { bu = u; b = x; } } said.set(b, ++clock); return b; };
  const pro = (x, s = {}) => x ? { ...s, x: x.short, xhim: x.sex === 'f' ? 'her' : 'him', xhe: x.sex === 'f' ? 'she' : 'he', Xhe: x.sex === 'f' ? 'She' : 'He', xself: x.sex === 'f' ? 'herself' : 'himself', xhis: x.sex === 'f' ? 'her' : 'his' } : s;
  /** One line of a kind, in this person's manner. */
  const say = (k, c, s = {}) => { const S = L[k], own = S[c.tone], l = own && (!S.any || rng() < .62) ? own : S.any || own; return pick(l).replace(/\{(\w+)\}/g, (m, n) => s[n] ?? m).replace(/^./, a => a.toUpperCase()).replace(/([.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase()); };
  F.line = (k, tone, s) => say(k, { tone }, s); F.has = k => !!L[k];
  const best = x => Object.entries(x.skill || {}).filter(([k]) => SK[k]).sort((a, b) => b[1] - a[1])[0]?.[0];
  /** What the words are for: {id, x: person meant, thing, dir, q: is it a question, t: tidied words}. */
  F.intent = (text, { self, about, conv = {}, asked } = {}) => { const t = tidy(text).t.replace(/\blet's\b/g, 'let us').replace(/\b(how|what|where|why|who)'d\b/g, '$1 did').replace(/\b(someone|somebody|something|nobody|everyone|everybody)'s\b/g, '$1 is').replace(/\b(i do not know|i mean) ?,? ?/g, (m, a, i, z) => z.trim() === m.trim() ? m : ''), p = ' ' + t + ' ', ids = names(p, { self, about: null }).map(n => n.id), him = /\b(he|she|him|her|them|they)\b/.test(t); let x = ids[0] || (him ? conv.x || null : null); const o = { id: null, x, ids, thing: thing(t), dir: where(t), q: isQ(t) || /\?\s*$/.test(String(text)), t, words: t.split(' ').filter(Boolean).length };
    if (!t) { o.id = 'silent'; return o; }
    // news about somebody else comes before everything: "Clive is dead", "I saw Josie by the dam", "Clive wants to kill you"
    if (x && !o.q) { if (/\b(is|are|was|got|has been) (\w+ )?(dead|gone|killed)\b|\b(died|did not make it)\b/.test(t) && !/\bnot (dead|gone)\b/.test(t)) { o.id = 'news_dead'; return o; } if (/\b(is|are|was) (going to|planning to|trying to|about to|coming to|after|hunting|looking for|talking about|plotting)\b.{0,24}\b(you|kill|betray|attack|get|us)\b|\b(wants|plans|said|told me)\b.{0,40}\b(you|kill|betray)\b|\bdo not trust (him|her|them|\w+)\b/.test(t)) { o.id = 'news_bad'; return o; } if (/\b(i|we) (just )?(saw|seen|have seen|passed|spotted|met|ran into)\b|\b(is|was|are) (\w+ )?(over|near|by|at|up|down|in|behind|toward|towards|close|hiding|coming|here|there|east|west|north|south)\b|\bwent\b/.test(t)) { o.id = 'news_seen'; return o; } }
    for (const [id, re] of INTENT) if (re.test(p) || re.test(t)) { if (/^(wait|follow|hide|run|goto|guard|ally)$/.test(id) && /\b(i|we) (do not|can not|cannot|will not|did not|never|am not|are not)\b/.test(t) && id !== 'run') { if (id === 'ally') continue; continue; } if (id === 'seen' && /\b(you from|do you live|water|food|we go)\b/.test(t)) continue; if (id === 'seen' && /\b(hear|heard) (something|that|anything)\b/.test(t)) continue; if (id === 'rob' && /\b(can|could|may|would) (you|i)\b/.test(t)) continue; if (id === 'need' && !o.thing) continue; if (id === 'here' && /\b(can|could|may) i (have|get|take|borrow)\b/.test(t)) continue; if (id === 'here' && !o.thing && !/\b(here|this|these|take it)\b/.test(t)) continue; if (id === 'hide' && /\b(where|good at|you hid)\b/.test(t)) continue; if (id === 'is_dead' && !x) continue; if (id === 'hunt' && !x && !/\b(him|her|them|someone|somebody|everyone|people|others)\b/.test(t)) continue; if (id === 'whatnow' && x) continue; if (id === 'warn' && o.q) continue; if (id === 'trustme' && o.q) continue; if (id === 'nice' && o.q) continue; if (id === 'bye' && o.words > 14) continue; if (id === 'flood' && /\bfloodgate\b/.test(t)) continue; o.id = id; if (asked && !o.q && /^(sorry|thanks|imhurt|flood|time|people|pack|sleepq|nice|seen|here|need|love|tellme|hungryq)$/.test(id) || asked && /^(follow|goto|run|hide|wait)$/.test(id) && /^( ?(well|um|so|,|maybe|probably|just))* ?(i|we|to)\b/.test(t)) o.soft = true; if (id === 'hello' && o.words > 3) { const rest = F.intent(t.replace(/^( ?(oh|,|well))* ?(hi|hello|hey|hiya|good (morning|evening|afternoon)|yo|excuse me|psst|what is up|howdy)\b( ?,| there)?/, '').trim(), { self, about, conv, asked }); if (rest.id && rest.id !== 'silent' || rest.q || rest.words > 2) return { ...rest, hi: true }; } return o; }
    if (x) o.id = 'person'; return o; };
  const sense = F.intent; F.intent = (...a) => mend(sense(...a));

  /**
   * The whole of one reply. r: the person, rd: the reading from voice-sense.read, conv: what the two of you have talked about so far
   * ({n, x, last, asked, topics}), w: the world. Returns { say, ask, end, id }.
   */
  F.reply = (text, rd, r, conv, w) => {
    const c = { tone: w.tone || 'warm' }, asked = conv.asked || null, o = F.intent(text, { self: w.self, about: r.id, conv, asked }), x = o.x ? w.person(o.x) : null, live = w.live, out = { id: o.id, say: '', ask: null, end: false, x: o.x }; conv.n = (conv.n || 0) + 1; conv.asked = null; if (o.x) conv.x = o.x; const S = (k, s, y = x) => { conv.kind = k; return say(k, c, pro(y, { town: w.town?.name || 'home', me: r.short, you: w.you || 'you', a: r.age, ...s })); };
    const fin = s => { out.say = s; conv.id = out.id; if (s) { conv.last = s; const n = !o.x && names(' ' + s.toLowerCase().replace(/[^a-z' ]/g, ' ') + ' ', { self: w.self, about: null }).filter(a => a.id !== r.id && !a.loose)[0]; /* 'him' in what you say next is whoever they have just named */ if (out.x || n) conv.x = out.x || n.id; } return out; }, warmth = r.temper?.warmth ?? .5, tr = () => w.trust(), foe = () => w.foe?.() || false;
    if (o.id === 'silent') return fin(S('still')); if (rd && !rd.clear && o.words < 7 && !o.id && !meant(o.t, o.q)) { conv.asked = asked; return fin(S('huh')); }
    // somebody fighting you hears only a few things
    if (w.fighting?.()) { if (/^(giveup|truce|sorry|ally|trustme)$/.test(o.id)) { const d = w.deal(o.id === 'giveup' ? 'surrender' : 'truce'); return fin(d.ok ? S('truceyes') : S('truceno')); } if (o.id === 'here') { const d = w.gift?.(); if (d?.ok) return fin(S('gotit')); } if (o.id === 'rob' || rd?.threats?.length) { const d = w.deal('threat'); return fin(d.line || S('truceno')); } return fin(rng() < .5 ? S('busy') : S('truceno')); }
    // where they grew up and why they are alone: nobody gives anybody else's answer
    const own = !/^(split|warn|wait|here|imhurt)$/.test(o.id) && OWN[r.id] && ownAsked(o.t), n = own ? told.get(r.id + own) || 0 : 0; if (own) { told.set(r.id + own, n + 1); w.trustBy(n ? 0 : .04, 'asked about them'); out.id = own; }
    if (own === 'grew') return fin(OWN[r.id].grew[n] || n === 2 && tr() > .1 && w.chat?.story?.('home') || S('grewdone'));
    if (own === 'alone') { const pal = w.with?.(), m = w.home2?.(); if (w.ally()) return fin(S(live ? 'notalone' : 'allied')); if (pal) return fin(S('alonewith', pro(pal))); if (!live) return fin(m ? S('alonepre', pro(m)) : S('tellalone')); return fin(n ? S('alonedone') : (m && w.dead(m.id) ? S('aloneone', pro(m)) + ' ' : '') + OWN[r.id].alone); }
    // a straight answer to a straight question, from what is true of this person
    if (!(asked && !o.q && (!o.id || o.soft) && (rd?.said || o.words > 4))) { const a = answer(o, r, conv, w, S, out, y => SK[best(y)]); if (a) return fin(a); }
    // answering what they asked you
    if (asked && (!o.id || o.soft || o.id === 'person') && !o.q) { const h = HEARD[asked.subj], yn = rd?.said || (/\b(no|not|never|nothing|nobody)\b/.test(o.t) ? 'no' : /\b(yes|yeah|yep|sure|a bit|little)\b/.test(o.t) ? 'yes' : ''); w.trustBy(rd?.top === 'cold' || rd?.top === 'evasive' ? -.02 : .05, 'talked'); if (asked.subj === 'rival' && x && live && w.dead(o.x)) return fin(S('xdead')); if (h && yn) return fin(h[yn]); if (chat && rd) { const m = chat.more?.(rd, asked), said_ = chat.react(rd, asked, r); if (m && (conv.asks || 0) < 6) { out.ask = m; conv.asks = (conv.asks || 0) + 1; } return fin(said_); } }
    const order = (kind, k) => { if (!live) return S('orderpre'); if (!w.ally()) return S(kind === 'run' || kind === 'hide' ? 'behind' : 'notyours'); w.order(kind, o); return S(k); };
    switch (o.id) {
      case 'homethink': return fin(S('homethink', { games: w.town?.games || '' })); case 'hello': if (conv.n < 2 && !foe() && w.town?.hello && rng() < .45) return fin(w.town.hello); return fin(S(foe() ? 'hello_foe' : conv.n > 2 ? 'again' : 'hello'));
      case 'bye': out.end = true; return fin(S(live ? 'bye' : 'bye_pre'));
      case 'quiet': w.hush?.(); return fin(S('quiet'));
      case 'giveup': { if (!live) return fin(S('nofight')); if (!foe()) return fin(S('noneed')); const d = w.deal('surrender'); return fin(d.ok ? S('truceyes') : S('truceno')); }
      case 'truce': { if (!live) return fin(S('nofight')); if (w.ally()) return fin(S('noneed')); const d = w.deal('truce'); return fin(d.ok ? S('truceyes') : S('truceno')); }
      case 'rob': { if (!live) { w.trustBy(-.2, 'threat'); return fin(S('nofight')); } const d = w.deal('threat'); out.end = true; return fin(d.line || S('truceno')); }
      case 'warn': { w.trustBy(-.05, 'warned'); out.end = true; if (live) w.deal('warn'); return fin(S('warnok')); }
      case 'split': { if (!w.ally()) return fin(S('splitnone')); w.deal('split'); out.end = true; return fin(S('splitally')); }
      case 'hunt': { if (!x) return fin(S('huntwho')); if (o.x === r.id) return fin(S('xself')); if (live && w.dead(o.x)) return fin(S('huntdead')); if (w.likes(o.x) > .25) { w.trustBy(-.15, 'spoke against a friend'); return fin(S('huntfriend')); } if (!live) return fin(S('huntpre')); if (w.ally() && (w.likes(o.x) < -.1 || (r.temper?.risk ?? .4) + (r.temper?.nerve ?? .5) > 1)) { w.order('hunt', o); return fin(S('huntyes')); } return fin(S('huntno')); }
      case 'ally': { if (w.ally()) return fin(S('allied')); if (!live) { const k = w.pact(); return fin(S(k === true ? 'prepact' : k === 'full' ? 'prefull' : 'prenot')); } const d = w.deal('ally'); return fin(d.line || S(d.ok ? 'truceyes' : 'truceno')); }
      case 'wait': return fin(order('wait', 'oktill')); case 'follow': return fin(order('follow', 'okcome')); case 'hide': return fin(order('hide', 'okhide')); case 'run': return fin(order('run', 'okrun')); case 'guard': return fin(order('guard', 'okguard')); case 'goto': return fin(order('goto', 'okgo'));
      case 'here': { if (!live) return fin(S('needpre')); const d = w.gift?.(); if (d?.ok) return fin(S('gotit')); if (d) return fin(S('nowant')); return fin(S('handit')); }
      case 'trade': { if (!live) return fin(S('tradepre')); w.deal('trade'); return fin(S('trade')); }
      case 'need': { if (!live) return fin(S('needpre')); if (!w.has(o.thing)) return fin(S('havenone')); const g = w.give(o.thing); return fin(g ? S('give', { i: g }) : S('wontgive')); }
      case 'heal': { if (!live) return fin(chat ? S('hurtno') : S('hurtno')); const h = w.hurt(); if (!h) return fin(S('hurtno')); if (tr() < -.05 || foe()) return fin(S('hurtlie')); return fin(S('hurtbad', { p: h })); }
      case 'imhurt': { if (!live) return fin(S('helppre')); if (foe() || !w.ally() && tr() + warmth * .5 < .22) return fin(S('helpno')); const g = w.has('med') && w.give('med', true); w.trustBy(.03, 'asked for help'); return fin(g ? S('helpyou', { i: g }) : S('helptalk')); }
      case 'who_dead': { if (!live) return fin(chat ? pick(T.find(a => a[0] === 'death')[2]) : S('time')); const d = w.last(); if (!d) return fin(S('deadnone')); if (d.mine) return fin(S('deadme', { x: d.x })); if (d.how === 'saw') return fin(S('deadsaw', { x: d.x })); if (d.how === 'word') return fin(S('deadword', { x: d.x })); if (d.how === 'told') return fin(S('deadheard', { x: d.x })); if ((r.temper?.honesty ?? .6) < .4 && tr() < .3 && d.guess) return fin(S('deadlie', { x: d.guess })); return fin(S('deaddont', { f: w.friend?.() || 'anyone I know' })); }
      case 'how_many': { if (!live) return fin(S('count0')); const n = w.tolls(); return fin(n ? S('count', { n: n > 12 ? 'about ' + n : n, m: 24 - n }) : S('count0')); }
      case 'is_dead': case 'person': { if (o.x === r.id) return fin(S('xself')); const gone = live && w.dead(o.x); if (o.id === 'is_dead') { if (gone) return fin(S(gone === 'saw' ? 'deadsaw' : gone === 'word' ? 'deadword' : 'deadheard')); return fin(S(live ? 'alive' : 'seenpre')); } if (gone) return fin(S('xdead')); const l = w.likes(o.x), k = best(x); return fin(l > .2 ? S('xfriend') : l < -.15 ? S('xfoe') : k && rng() < .75 ? S('xskill', { s: SK[k] }) : S('xdunno')); }
      case 'seen': { if (!live) return fin(x ? S('seenpre') : S('seenpre', { x: w.friend?.() || 'Everybody' })); if (tr() < -.25) return fin(S('seenwont')); if (x && w.dead(o.x)) return fin(S('xdead')); const g = w.seen(o.x, o); if (!g) return fin(S(x ? 'seennot' : 'seenno')); const y = w.person(g.id); return fin(say(g.now ? 'seenow' : 'seenone', c, pro(y, { d: g.dir, ago: g.ago }))); }
      case 'news_dead': { if (o.x === r.id) return fin(S('xself')); const k = live && w.dead(o.x); if (!live) return fin(S('toldalive')); if (k) return fin(S('toldknew')); const b = w.believe('dead', o); return fin(S(b === false ? 'toldalive' : b ? 'tolddead' : 'tolddoubt')); }
      case 'news_seen': { if (!live) return fin(S('seenpre')); const b = w.believe('seen', o); return fin(b ? S('told', { d: o.dir || 'that way' }) : S('tolddoubt')); }
      case 'news_bad': { const b = w.believe('bad', o); return fin(S(b ? 'toldbad' : 'tolddoubt')); }
      case 'water_where': return fin(!live ? S('floodpre') : /\b(food|eat)\b/.test(o.t) ? S('foodwhere') : S('water_where'));
      case 'flood': return fin(S(!live ? 'floodpre' : (w.about?.()?.ask || (w.cold?.() ? 'cold' : 'flood')) + (w.floodIn?.() < 70 ? 'soon' : '')));
      case 'time': return fin(S(!live ? 'timepre' : w.night?.() ? 'timenight' : 'time'));
      case 'sleepq': return fin(S(live ? 'tired' : 'tiredpre'));
      case 'hungryq': { if (!live) return fin(S('hungrypre')); const n = w.needs?.(); return fin(S(/\bcold\b/.test(o.t) ? n?.cold ? 'cold' : 'fedok' : n?.food ? 'hungry' : 'fedok')); }
      case 'weaponq': { if (!live) return fin(S('weaponpre')); const i = w.weapon?.(); return fin(i ? S('weaponq', { i }) : S('unarmed')); }
      case 'listen': return fin(S(!live ? 'listenpre' : w.nearby?.() ? 'listen' : 'listenno'));
      case 'say_again': conv.asked = asked; return fin(conv.last || S('huh'));
      case 'sorry': { const g = w.grudge?.() || 0; w.trustBy(g > .4 ? .02 : .05, 'said sorry'); return fin(S(g > .4 ? 'sorrybad' : 'sorry')); }
      case 'thanks': w.trustBy(.02, 'thanked'); return fin(S('thanks'));
      case 'trustme': { const ok = tr() + warmth * .4 > .32; w.trustBy(ok ? .06 : .02, 'promised'); w.vow?.(rd); return fin(S(ok ? 'trustyes' : 'trustno')); }
      case 'howold': return fin(S('age')); case 'name': return fin(S('name'));
      case 'town': { const m = w.mates?.() || []; if (/\bwho else\b/.test(o.t)) return fin(m.length ? say('mates', c, pro(m[0], { town: w.town.name })) : S('nopeople')); return fin(S('townlive', { life: w.town?.life || '', games: w.town?.games || '' })); }
      case 'draw': return fin(w.how1 === 'sent' ? S('sent') : w.how1 === 'signed' ? S('signed', { why: w.why || '' }) : !w.how1 && w.why && rng() < .5 ? S('stepped', { why: w.why }) : S('drawn'));
      case 'price': { const p = w.price?.(); return fin(!p ? S('priceno') : p.you ? S('priceyou') : p.me ? S('priceme') : S('pricex', { x: p.x, xhim: p.him })); }
      case 'coach': return fin(S('coachq'));
      case 'terms': { const k = w.terms?.(); return fin(k === 'truce' ? S('trucenow') : k === 'lines' ? S('drumsnow') : S('termsno')); }
      case 'pack': { const p = w.pack?.(); if (p) return fin(p.me ? S('packme', { x: p.x }) : p.over ? S('packover') : S('packnames', { x: p.x, y: p.y })); return fin(S(live ? 'packlive' : 'packpre', { x: w.strong?.() || 'One of the strong ones' })); }
      case 'people': return fin(S('org')); case 'love': w.trustBy(tr() > .1 ? .06 : 0, 'liked'); return fin(S('love'));
      case 'nice': w.trustBy(conv.nice ? 0 : .06, 'was kind'); conv.nice = 1; return fin(S('nice'));
      case 'rude': w.trustBy(-.12, 'insulted'); return fin(S('rude'));
      case 'joke': w.trustBy(.02, 'laughed'); return fin(S('joke')); case 'sing': return fin(S('sing'));
      case 'tellme': { const s = tr() > .1 && w.story?.(); return fin(s || S('tell')); }
      case 'whatnow': return fin(S(!live ? 'planpre' : w.ally() ? 'plan' : 'planalone'));
    }
    // a question about them
    const k = chat?.asked(text, asked); if (k) { if (live && /^(fear|how|win|kill|me|plan|watch|sheet)$/.test(k)) { if (k === 'kill') { const v = w.killed?.(); return fin(v ? S('killdid', { x: v }) : S('killlive')); } if (k === 'me') return fin(S(tr() > .3 ? 'mehigh' : tr() < -.12 ? 'melow' : 'memid')); if (k === 'plan') return fin(S(w.ally() ? 'plan' : 'planalone')); if (k === 'fear' || k === 'how' || k === 'win') return fin(S(k + 'live')); if (k === 'watch') { const g = w.seen(null, o); if (g) return fin(say(g.now ? 'seenow' : 'seenone', c, pro(w.person(g.id), { d: g.dir, ago: g.ago }))); return fin(S('seenno')); } } return fin(chat.answer(k, w.chat)); }
    // threats and plain hostility
    if (rd?.threats?.length) { w.trustBy(-.3, 'threat'); if (live) w.deal('warn'); return fin(S('rude')); }
    // something of theirs that you told them about yourself: family, money, a job
    if (!o.q && rd && chat && heard(rd, asked || { subj: 'open' }).length) { const s = chat.react(rd, asked, r), m = chat.more?.(rd, asked); w.trustBy(.06, 'opened up'); if (m) { out.ask = m; conv.asks = (conv.asks || 0) + 1; } return fin(s); }
    const can = o.t.match(/\b(?:can|could) you (?:even )?(swim|climb|shoot|fight|hunt|sew|fish|run|throw)\b|\b(?:are you|you) (?:any )?good (?:at|with) (?:a |the )?(swim|climb|shoot|fight|hunt|run|throw|kni|bow)/), sk = can && { swim: 'swim', climb: 'climb', shoot: 'ranged', bow: 'ranged', fight: 'melee', kni: 'melee', hunt: 'track', fish: 'snare', sew: 'medic', run: 'stamina', throw: 'throw' }[can[1] || can[2]]; if (sk) { const v = r.skill?.[sk] ?? .4, lie = tr() < 0 && (r.temper?.honesty ?? .6) < .5; return fin(S((v > .5) !== lie ? 'can_yes' : 'can_no', { o: { kni: 'use a knife', bow: 'use a bow' }[can[2]] || can[1] || can[2] })); }
    // everyday subjects
    for (const [id, re, lines, back] of T) if (re.test(o.t)) { if (conv.topics?.has(id) && lines.every(l => said.has(l))) break; (conv.topics ||= new Set()).add(id); w.trustBy(.02, 'talked'); if (back && !o.q && rng() < .6) out.ask = q('t-' + id, 'talk', 'open', back, null); return fin(pick(lines)); }
    if (o.q) { const like = o.t.match(/\b(?:do|did) you (?:like|love|enjoy|miss|hate) (?:the |a |an |your |my )?([a-z']+(?: [a-z']+)?)/), obj = like?.[1].split(' ').filter(z => !SKIP.has(z)).join(' '); if (obj) return fin(S('q_like', { o: obj })); const h = [...o.t].reduce((n, z) => n * 31 + z.charCodeAt(0) >>> 0, r.id?.length || 1); const a = o.t.match(/\b(where|when|who|why|how|what|which|can|could|will|would|should)\b/)?.[1]; if (/^(can|could|will|would)$/.test(a) && /\byou\b/.test(o.t)) return fin(tr() < -.12 ? pick(L.q_can.low) : S('q_can')); if (a && L['q_' + a]) return fin(S('q_' + a)); if (/^( ?\w+ ?,)? ?(do|did|are|is|have|has|was|were|does)\b/.test(o.t)) return fin(S(h % 3 ? 'q_yes' : 'q_no')); return fin(S('q_what')); }
    if (rd && chat) { w.trustBy({ warm: .06, funny: .06, honest: .06, humble: .04, plain: .02, boastful: -.02, cold: -.05, defiant: -.02 }[rd.top] || 0, 'talked'); return fin(!asked || !rd.clear ? S('stmt') : chat.react(rd, asked, r)); }
    return fin(S('stmt'));
  };
  /** Something they want to know from you, to keep it going. Not after every line, and not twice. */
  F.askBack = (r, conv, w, next) => { if (conv.asks > 5 || conv.end) return null; const used = conv.used ||= new Set(), l = ASKLIVE.filter(a => !used.has(a.id) && !(a.subj === 'alone' && w.ally())), x = w.live ? l[rng() * l.length | 0] : next?.(); if (!x) return null; used.add(x.id); conv.asks = (conv.asks || 0) + 1; return x; };
  /** Things worth saying right now, for anyone without a microphone. Each goes through the same understanding as speech. */
  F.phrases = (w, conv, page = 0) => { const a = conv.asked; const P = w.live ? [...(w.fighting?.() || w.foe?.() ? ['Stop. I don’t want to fight you.', 'I give up. Please.', 'Back off, or you’ll regret it.'] : []), ...(w.ally() ? ['Follow me.', 'Wait here.', 'Keep watch, I need to sleep.', 'What do we do now?'] : ['Do you want to team up?', 'I’m not going to hurt you.']), 'Who have you seen?', 'Who died?', 'Have you got any food?', 'Do you have a bandage?', 'Are you hurt?', 'How are you holding up?', 'Do you want to trade?', 'Where is there clean water?', 'Where are you from?', 'Tell me something.', ...(w.ally() ? ['We should split up.'] : ['Drop your things.']), 'Goodbye.'] : ['How are you doing?', 'Where are you from?', 'Do you want to team up?', 'Why did you sign up?', 'Who should I watch out for?', 'Are you scared?', 'What’s your plan?', 'Tell me something about yourself.', 'Do you trust me?', 'Have you got family at home?', 'Do you know any jokes?', 'Good night.']; const L_ = a?.cards ? [...a.cards.map(z => z[1]), ...P] : a ? ['Yes.', 'No.', 'I don’t know.', ...P] : P, n = 3, k = Math.ceil(L_.length / n); return L_.slice((page % k) * n, (page % k) * n + n); };
  F.reset = () => { said.clear(); clock = 0; };
  return F;
}
export const FREE = { L, T, INTENT, ASKLIVE, HEARD };
