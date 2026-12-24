// The year. It has been winter for as long as anybody can remember, and it stays that way until the clock with
// no numbers is got going. After that the year turns by itself, or you can turn it.
import { B, SPOTS, POND, R, dist, setWater, isSolid } from './world.js';
import { cap } from './sim.js';

export const YEAR = ['winter', 'spring', 'summer', 'autumn'];
const LONG = 8 * 1440, LATE = { winter: 0, spring: 1.2, summer: 2.6, autumn: .7 }; // how much later the sun stays up
export const COLD = /\b(snow\w*|ice|icy|frozen|freez\w*|cold|drifts?|skat\w*|winter|shovel\w*|sledge|mittens?|scarf|centimetres)\b/i;

// What was under the snow, all that time. x, z, what the label says, who has something to say about it, and what.
export const LOST = [
  { id: 'sign', x: -4.9, z: 2.0, name: 'A sign', who: 'gordon', title: 'Keep off the grass', txt: 'Gordon had this sign made nine years ago. He has never once been able to use it.', say: 'My SIGN! Everybody off! Everybody get off the... Oh, it is nice, isn\'t it?' },
  { id: 'marble', x: .9, z: 5.7, name: 'Something blue', who: 'wilf', title: 'A blue marble', txt: 'Wilf already has fifty. He has stopped the whole village to say that this is fifty-one.', say: 'FIFTY-ONE!' },
  { id: 'page', x: 1.5, z: -5.9, name: 'A piece of paper', who: 'philpott', title: 'The second half of a parable', txt: 'The Canon lost it halfway through a sermon. It turns out that the camel gets home.', say: 'The camel gets HOME! I have been telling them for years that nobody knew.' },
  { id: 'biscuit', x: -1.2, z: -1.9, name: 'Somebody small', who: 'dorrie', title: 'A gingerbread man', txt: 'He\'s been lying outside the bakery since before anybody can remember. Dorrie says that he\'s still good.', say: 'There you are! I counted twelve on to that tray and eleven off it.' },
  { id: 'mitten', x: -6.7, z: 3.6, name: 'A mitten', who: 'len', title: 'One mitten, left', txt: 'Len has advertised for it in every edition of the Gazette. He\'s worn the right one all this time, to keep its place.', say: 'It\'s the left one. It\'s the LEFT one. Sorry. I\'ll be all right in a minute.' },
  { id: 'float', x: 7.4, z: 2.4, name: 'A fishing float', who: 'joss', title: 'A hand-painted float', txt: 'It has a very small picture of a fish on it, so that the fish would know what was wanted.', say: 'I painted that. I\'d never seen one. I\'d to guess at t\' legs.' },
  { id: 'crocus', x: .15, z: 8.1, name: 'Flowers, in a row', who: 'wilf', title: 'Thirteen crocuses', txt: '', say: 'Somebody PLANTED those. In a line. You don\'t get lines by accident.' },
];
const SAYS = {
  dorrie: { spring: ['I\'ve opened the window. I\'d forgotten it did that.', 'There\'s a bee in the flour. I\'ve let it stay. It looks nice.', 'I put a loaf out to cool, and it just stayed warm.'], summer: ['It\'s too hot to bake. I\'m baking.', 'Butter\'s gone soft. I\'ve gone soft. It\'s all gone soft.'], autumn: ['There\'s apples! I\'ve made a pie. I\'ve made nine pies.', 'It smells of toast out. I think. Tell me if it doesn\'t.'] },
  len: { spring: ['It stays light longer. I don\'t know what to do with my evenings.', 'There was a flower by number four. I walked round it.', 'I\'ve seen the ground now. It\'s green. Did everyone know?'], summer: ['They hardly need me, this time of year. I light one or two so as not to lose the knack.', 'I saw a moth. It thought that the lamp was for it. I said it could be.'], autumn: ['The evenings are coming back. I\'ve oiled the ladder.', 'A leaf landed on my hat, and I wore it all night.'] },
  gordon: { spring: ['The grass is out of order. It is coming up without permission.', 'I declare this Spring open. Somebody had to.', 'I am wearing my lighter chain.'], summer: ['It is twenty-six degrees in this hat. The hat stays on.', 'I have ruled that ices may be eaten in the council house. By me.'], autumn: ['Leaves! On the green! I have written to the trees.', 'Somebody has raked the leaves into the shape of a rude word. I am trying to work out which.'] },
  philpott: { spring: ['One had rather got into the way of praying for this. One doesn\'t know what to ask for now.', 'A lamb. No. It was the Alderman. But I did have a moment.', 'Everything is coming up. I had taken it for a figure of speech.'], summer: ['I gave a very short sermon. It was simply, "Go outside."', 'The Alderman has gone in the pond and will not discuss it.'], autumn: ['All things must pass. I said that about the marrow, and it hasn\'t.', 'Harvest Festival. We have one marrow and a great deal of pie.'] },
  nesta: { spring: ['Front page, it\'s just going to say "LOOK".', 'I\'ve got nothing bad to report, and it\'s killing me.', 'Everybody\'s got ANKLES.'], summer: ['Slow news. A bee came in, and it went out again. I\'ve got it down as two stories.', 'Gordon took his hat off. I got there too late.'], autumn: ['I\'ve had a leaf through the letterbox. I delivered it.', 'They say that it\'s turning. I say that it turned ages ago, and I had it first.'] },
  peverell: { spring: ['The hand is on the flower. I looked twice. I do not look twice.', 'Things are happening in the right order. It is most unsettling.', 'I have wound the year. I have never been so careful of anything.'], summer: ['The days are too long. I have measured one, and it was.', 'At noon there is hardly any shadow at all. I stood in what there was.'], autumn: ['The leaf. Then the snowflake. One knows where one is.', 'Four hundred and six leaves, and one that is still thinking about it.'] },
  bet: { spring: ['I\'ve put a table outside. Nobody knew what to do. They stood round it.', 'I\'ve had to stop selling "something to warm you up".', 'The barrels are sweating. I know how they feel.'], summer: ['Nobody\'s going home. It won\'t get dark. I want my bed.', 'Half of lemonade, and sit on the grass. That\'s the whole menu.'], autumn: ['Fire\'s lit again. I\'ve missed it. Don\'t tell the garden.', 'Conkers have been banned from the bar. I was losing.'] },
  halasz: { spring: ['There is a tree at home which does this. I can very nearly see the street.', 'Three patients today, and all of them had just been lying down in the grass.', 'I have put away the thermometer. It looked relieved.'], summer: ['I prescribe a chair, and the outside. Twice daily.', 'I walked to the edge, and it was warm. The glass was warm.'], autumn: ['I like this one best. It is the only season that looks as if it had read something.', 'Everybody has a cold. I have missed them.'] },
  joss: { spring: ['Pond\'s gone soft. I\'ve been waiting on that nine year.', 'I built a jetty. It took a morning. I\'d had it planned a while.', 'There\'s nowt in it. But you can SEE there\'s nowt in it.'], summer: ['I had my feet in. First time. I\'ll say no more about it.', 'It\'s grand, is this. Don\'t tell anybody I said grand.'], autumn: ['I\'ve caught a leaf. It put up a fight.', 'Best make the most of it. I\'ve seen what comes next.'] },
  ragna: { spring: ['The trees are talking again. Mostly gossip.', 'At home we say, trust no warm day until the third. This was the third.', 'I have nobody to dig out. I dug a garden.'], summer: ['I have taken off one coat. There is another coat.', 'I swam. The goose was surprised. I was not.'], autumn: ['Now we stack. Now is good.', 'Mushrooms. The red ones are for looking.'] },
  wilf: { spring: ['The grass was there the whole TIME. We\'ve been walking on it!', 'I found a worm. I\'ve called it Alderman, so there\'s two now.', 'What do we shut the snowmen in? They\'re going.'], summer: ['It\'s bedtime and it\'s still LIGHT. That means it isn\'t bedtime.', 'I\'ve been in the pond. I\'m not supposed to say how.'], autumn: ['I kicked ALL the leaves. Then the wind put them back, so I did it again.', 'I\'m keeping the best leaf for the museum. It\'s that one. No, that one.'] },
  tam: { spring: ['You did this. I KNOW you did this. It was the clock.', 'I rolled all the way down the hill and I didn\'t get cold ONCE.', 'So what else have you got up there?'], summer: ['Longest day EVER. I timed it. I got bored and fell asleep.', 'If you shake it now, will it be daisies? Go on. Shake it.'], autumn: ['I jumped in a pile of leaves, and Dad was in it.', 'Shake it! Shake it now! It goes ORANGE!'] },
  midge: { spring: ['They\'re OUT! Did you see? They went straight past me. No manners at all.', 'I knew there\'d be flowers. I didn\'t know. I\'d a feeling.'], summer: ['It\'s all clover, this year. You can taste it. Hold your hand out.', 'I\'ve been stung twice, and both times I apologised.'], autumn: ['That\'s the last of the honey off. Forty-one jars. I ate one. Forty.', 'I ought to be going, really. I\'ve said that to them. They hummed.'] },
  quill: { spring: ['Nature study. We went outside and looked at it.', 'I have moved the lesson on to the grass. Nobody has learnt anything, and they\'ll remember it for ever.'], summer: ['It is the holidays. I do not know what to do with my hands.', 'I set them one question for the summer: how many? They haven\'t asked of what.'], autumn: ['New term! Sharp pencils! I have been waiting for this since the end of the last one.', 'We are doing leaves. Gordon came in to complain, and stayed for the leaves.'] },
  juno: { spring: ['Why is it green? Who did it?', 'I\'ve picked you ALL of them.'], summer: ['I went in the pond up to HERE.', 'It\'s not bedtime. LOOK at it.'], autumn: ['It fell on me! It CHOSE me!', 'I\'ve got forty leaves. You can\'t have one. You can have one.'] },
  ida: { spring: ['I put those in, you know. The crocuses. I thought, well, it can\'t be long.', 'Nine winters, and then this. I don\'t mind the nine so much now.'], summer: ['I keep the lantern on the step. I hardly need it. I like it to have a rest.', 'It\'s ever so warm. I\'d forgotten I had freckles.'], autumn: ['It goes round, doesn\'t it? I was afraid that it only went.', 'I\'ve been counting everybody in. All of them. Every night.'] },
};
const TURN = {
  spring: ['The snow is going. There\'s something green underneath it, and nobody knows whether to walk on it.', 'Spring has come round again. Gordon has got his sign out.'],
  summer: ['It\'s summer. It was light until nearly eight, and nobody went home.', 'Summer again. The Long Night has had to explain its name.'],
  autumn: ['The trees round the edge have gone orange, all in one night. The village had a meeting to look at them.', 'Autumn. The leaves are down, and so is the whole village, looking for the good ones.'],
  winter: ['It has started to snow again. They all came out to look at it, as if they\'d never seen any.', 'Winter again. Everybody has pretended to be annoyed about it.'],
};
const DO = { spring: ['picking', 'worm'], summer: ['picking', 'sun', 'paddle'], autumn: ['leaves', 'sun'] };

export const seasons = {
  get season() { const S = this.flags.sea; return S ? S.k : 'winter'; },
  get mild() { return this.season !== 'winter'; },
  get late() { const S = this.flags.sea; return S ? S.late || 0 : 0; }, // hours
  get sunHour() { const h = this.hour, L = this.late; if (!L) return h; return h < 12 ? h < 6.8 - L * .5 ? h * 6.8 / (6.8 - L * .5) : 6.8 + (h - 6.8 + L * .5) * 5.2 / (5.2 + L * .5) : h < 17 + L ? 12 + (h - 12) * 5 / (5 + L) : 17 + (h - 17 - L) * 7 / (7 - L); },
  get green() { const S = this.flags.sea; return !this.mild ? 0 : Math.min(1, (this.abs - S.at) / 420); }, // how far the ground has got with it
  get lost() { return LOST.filter(l => !(this.flags.found || []).includes(l.id)); },
  seaSays(p) { const l = SAYS[p.id] && SAYS[p.id][this.season]; return l ? this.fresh1('sea' + this.season + p.id, l) : null; },
  fell(t) { const w = { spring: 'blossom', summer: 'fluff', autumn: 'leaves' }[this.season]; return w ? t.replace(/out of the snow\b/g, `out of the ${w}`).replace(/snowed in/g, 'shut in').replace(/raining snow\b/g, `raining ${w}`).replace(/holding the snow in/g, `holding the ${w} in`) : t; },
  setSeason(k, byYou) {
    const was = this.season; const S = this.flags.sea || (this.flags.sea = { k: 'winter', n: {} }); S.till = this.abs + LONG; if (k === was) return; S.k = k; S.at = this.abs; const n = S.n[k] = (S.n[k] || 0) + 1;
    this.log(TURN[k][n > 1 ? 1 : 0], 4, [], { x: 0, z: 0 }); this.notice(k === 'winter' ? 'around' : k);
    if (was === 'winter') { this.setWeather('thaw', 620); this.dropQuestion(); } else if (k === 'winter') this.setWeather('snow', 950); else this.setWeather('still', 500); this.tide(); if (k === 'winter') this.older(); for (const p of this.all) if (p.act && ['skate', 'fish', 'onice', 'paddle'].includes(p.act.name)) this.redo(p);
    for (const p of this.awake) if (!p.chat && !p.inside && this.chance(.6)) this.later(8 + this.rng() * 60, p.id, k === 'winter' ? this.pick(['It\'s BACK!', 'Oh, I have missed that noise. That no noise.', 'Where did I put the other mitten?']) : this.seaSays(p) || 'Oh!');
    this.emit('season', { k, byYou: byYou || (was === 'winter' && n === 1) });
  },
  tide() { // whether the pond is for walking on
    const w = this.mild; setWater(w, this.flags.hives); if (!w) return; for (const p of this.all) if (!p.inside && !p.inwater && isSolid(p.x, p.z) && dist(p.x, p.z, POND.x, POND.z) < POND.r) { const a = Math.atan2(p.z - POND.z, p.x - POND.x); p.x = POND.x + Math.cos(a) * 2.75; p.z = POND.z + Math.sin(a) * 2.75; if (!p.chat && !p.tum) this.redo(p); }
  },
  seaTick() { // every five minutes
    const S = this.flags.sea; if (!S) return; if (this.abs > S.till) this.setSeason(YEAR[(YEAR.indexOf(S.k) + 1) % 4]);
    const L = LATE[S.k]; S.late = Math.abs((S.late || 0) - L) < .05 ? L : (S.late || 0) + Math.sign(L - (S.late || 0)) * .04; if (!this.mild) return;
    const early = this.abs - S.at < 700 && this.season === 'spring'; if (this.weather.kind !== 'snow') this.snow.add(early ? -.003 : -.0026); const k = this.snow.ink; for (let i = 0; i < k.length; i++) k[i] *= .994;
    for (const m of this.snowmen) m.g -= .012; if (this.snowmen.some(m => m.g < .1)) this.snowmen = this.snowmen.filter(m => m.g >= .1);
  },
  find(id) { // tapped on
    const l = LOST.find(l => l.id === id), F = this.flags.found || (this.flags.found = []); if (!l || F.includes(id)) return null; F.push(id); const o = { ...l }; if (id === 'crocus') { o.txt = this.people.ida.hidden ? 'Thirteen of them, in a perfectly straight line, outside the house where nobody lives. Somebody must have put them in, before the snow came.' : 'Ida put them in, on the last afternoon before the snow. One for each of them. She\'d forgotten all about it.'; if (!this.people.ida.hidden) { o.who = 'ida'; o.say = 'Oh. Oh, they WAITED.'; } }
    this.log(o.txt, 3, [], o); const p = this.people[o.who]; if (!p.hidden && !p.gone) { p.mood = Math.min(1, p.mood + .4); if (!p.asleep) this.later(1, o.who, o.say); } if (F.length === LOST.length) this.log('Everything that was lost under the snow has been found. Wilf has had to put up another shelf.', 4, ['wilf']); return o;
  },
  // ---- things to do when you can feel your feet ---------------------------------
  outdoors(p, add) { for (const k of DO[this.season]) { if (k === 'leaves' && !p.c.kid && p.t.light < .5) continue; if (k === 'worm' && !p.c.kid) continue; add(13 + p.t.light * 10 + (k === 'sun' ? 5 : 0), k, { picking: 'picking flowers', worm: 'talking to a worm', sun: 'lying in the sun', paddle: 'paddling', leaves: 'kicking the leaves about' }[k], () => this.airing(p, k)); } },
  * airing(p, k) {
    let x = 0, z = 0; for (let i = 0; i < 30; i++) { if (k === 'paddle') { const a = this.rng() * 6.28; x = POND.x + Math.cos(a) * 2.5; z = POND.z + Math.sin(a) * 2.5; } else if (k === 'sun') { x = SPOTS.green.x + (this.rng() - .5) * 6; z = SPOTS.green.z + (this.rng() - .5) * 3; } else { const a = this.rng() * 6.28, r = 3 + this.rng() * 6; x = Math.cos(a) * r; z = Math.sin(a) * r; } if (Math.hypot(x, z) < R - .8 && !isSolid(x, z)) break; }
    yield* this.to(p, x, z); if (k === 'paddle') p.a = Math.atan2(POND.x - p.x, POND.z - p.z); if (this.chance(.6)) this.say(p, this.seaSays(p) || 'Lovely.', 4);
    if (k === 'leaves') for (let i = 0; i < 4; i++) { this.emit('kick', { p }); yield { wait: 4, anim: 'cheer' }; } else yield { wait: 18 + this.rng() * 16, anim: k === 'sun' || k === 'paddle' ? 'sit' : 'dig' }; p.mood += .15;
  },
};
