// Things they need a hand with. One at a time, in order, for as long as it takes. Nobody minds if you never do.
// Each one can be worked out from what people are thinking and what you can already do to the sky.
import { B, BUILDINGS, LAMPS, POND, SPOTS, dist, isSolid, inView } from './world.js';
import { THINGS } from './things.js';
import { cap } from './sim.js';

const OWNER = { bakery: 'dorrie', clocks: 'peverell', post: 'nesta', hall: 'gordon', surgery: 'halasz', chapel: 'philpott', lamps: 'len', cabin: 'ragna', hut: 'joss' };
// Where Tam and Wilf hide: out of doors, on the far side of something, so that you have to go round it. c is what's in the way, and how wide it is.
export const HIDES = {
  board: { x: SPOTS.board.x, z: SPOTS.board.z - .95, n: 'the noticeboard', w: 'bet', t: 'The noticeboard\'s got boots on.' },
  well: { x: SPOTS.well.x, z: SPOTS.well.z - 1.12, n: 'the well', w: 'gordon', t: 'I went to draw some water and the well said "shh".' },
  tree: { x: 1, z: -2.45, n: 'the big tree', w: 'halasz', t: 'The big tree sneezed. It is the wrong season for it.' },
  fir: { x: -4.13, z: 5.12, n: 'the tall tree at the edge of the wood', w: 'len', t: 'There\'s a tree by the end of the wood, just past my lamp, that keeps giggling.' },
  empty: { x: 1.9, z: 7.35, n: 'the empty house', w: 'nesta', t: 'There\'s small footprints going round the empty house. Proper ones, with a child on the end.' },
  clocks: { x: 4.7, z: -8.35, n: 'the clock shop', w: 'peverell', t: 'Something round the back of the shop is breathing slightly out of time.' },
};
export const RING = [0, 1, 8, 10, 7]; // the five lamps round the middle, in order
const POSTED = [['small', 'It\'s small, and it rattles as if it\'s meant to', 'wilf'], ['fishy', 'It smells of fish', 'philpott'], ['warm', 'It\'s warm, and nobody knows why', 'ragna']];
const flip = (on, k) => { for (const j of [k, (k + 1) % 5, (k + 4) % 5]) on[j] = on[j] ? 0 : 1; };
const press = (s, v) => { for (let i = 0; i < 5; i++) s.lamps[RING[i]] = !!v.on[i]; };

const waits = s => !!(s.flags.tools || s.flags.ch3 && s.flags.ch3.done) && !(s.flags.ch5 && s.flags.ch5.done); // the chapters tell this part themselves
export const FAVOURS = [
  { id: 'hide', who: 'tam', title: 'Hide and seek', goal: 'Find Tam and Wilf',
    ask: 'We\'re playing hide and seek and you\'re IT. No looking. You\'re looking. Right, GO!',
    start(s, v) { if (s.flags.tools) { v.at = { tam: 'tree', wilf: 'board' }; v.easy = 1; } else v.at = { tam: s.pick(['tree', 'empty', 'clocks']), wilf: s.pick(['board', 'well', 'fir']) }; v.got = v.got || []; },
    keep(s, v) {
      if (!v.at) { this.start(s, v); delete v.in; } if (!v.ready) { if (s.abs - s.fav.at < 45) return; v.ready = 1; } v.t = (v.t || 0) + 1;
      for (const i of ['tam', 'wilf']) if (!v.got.includes(i)) { const p = s.people[i], q = HIDES[v.at[i]]; if (p.tum) continue; if (!(p.act && p.act.name === 'favour') || p.inside || dist(p.x, p.z, q.x, q.z) > .3) { s.pin(i, 'hiding', 'look'); p.inside = null; p.x = q.x; p.z = q.z; p.a = 0; } if (v.t > 110 && (v.t + (i === 'tam' ? 0 : 14)) % 28 === 0) s.say(p, s.pick(['Hee hee.', '*snort*', 'Shh!', 'Hee.']), 3); }
    },
    mind(s, v, p) { if (v.at) for (const i of ['tam', 'wilf']) if (!v.got.includes(i) && HIDES[v.at[i]].w === p.id) return HIDES[v.at[i]].t; return { ragna: 'I saw which way they went. I\'m not a snitch.', joss: 'They\'ll be outside somewhere. Nobody\'d have \'em in, not wi\' them boots.' }[p.id]; },
    look(s, v, kind, id, cam) {
      if (kind !== 'person' || !v.at || !v.at[id] || v.got.includes(id)) return null; if (!v.ready) return 'no'; const q = HIDES[v.at[id]]; if (cam && !(v.easy && id === 'wilf') && !inView(q.x, q.z, cam)) return 'behind';
      v.got.push(id); const p = s.people[id]; s.redo(p); s.say(p, id === 'tam' ? 'You went ROUND! That\'s CHEATING! Do it again!' : 'Found me. I knew you would. I wasn\'t even worried.', 5); if (v.got.length > 1) s.favDone(); else s.emit('favour', { st: 'step', say: id === 'tam' ? 'That\'s Tam. One to go.' : 'That\'s Wilf. One to go.' }); return 'found';
    },
    say: v => `${v.got.length} of 2 found. Look behind things`, hints: ['They\'re outdoors, on the far side of something. Turn the globe and look round the back.', 'Get in close, and go round things that are big enough to hide a child: a tree, a house, the noticeboard. When you see one of them, tap on them.', (s, v) => { const l = ['tam', 'wilf'].filter(i => !v.got.includes(i)); return v.at ? l.map(i => `${cap(s.people[i].c.short)} is behind ${HIDES[v.at[i]].n}.`).join(' ') : 'Wait until they\'ve hidden.'; }],
    done: 'You found them both. Tam says it doesn\'t count, and could you do it again tomorrow.' },
  { id: 'goose', who: 'gordon', title: 'The Alderman won\'t move', goal: 'Get the goose off the council house step',
    ask: 'That GOOSE is sitting on the steps of my council house. I have reasoned with it. It has seen something it wants, and I am not giving it my chain.',
    start(s, v) { const d = B.hall.door; v.x = d.x; v.z = d.z; }, pocket: ['teaspoon', 'thimble', 'button'],
    keep(s, v) { const g = s.goose; if (g.tum) return; if (v.to) { g.tx = v.to.x + .5; g.tz = v.to.z + .3; g.st = 'walk'; g.t = 60; if (dist(g.x, g.z, g.tx, g.tz) < 1.1 || s.abs - v.at > 70) { v.to = null; s.say(g, 'Honk.', 4); s.favDone(); } return; } if (dist(g.x, g.z, v.x, v.z) > .5) { if (dist(g.x, g.z, v.x, v.z) > 3) { g.x = v.x; g.z = v.z; } g.st = 'walk'; g.tx = v.x; g.tz = v.z; g.t = 60; } else { g.st = 'sit'; g.t = 9; g.a = B.hall.rot; } },
    mind(s, v, p) { return { tam: 'It had the shiny bit off Dad\'s chain once. It took two days to come back.', joss: 'It\'ll not shift for bread. I\'ve tried bread. It gave me a look.', wilf: 'It\'s got a nest with all its favourite things in. Milk tops. A fork. Everything in it\'s SHINY.', nesta: 'It followed me home for the sake of one button. A brass one, mind. It didn\'t so much as look at the wooden ones.' }[p.id]; },
    dropped(s, v, o) { const T = THINGS[o.type], g = s.goose; if (o.type === 'note') return; const far = dist(o.x, o.z, v.x, v.z) > 2.6; if (o.type !== 'button' && !T.tags.some(t => ['metal', 'shiny'].includes(t))) { s.say(g, 'Honk?', 3); s.emit('favour', { st: 'step', say: `The goose looked at ${T.the}, and then looked away. It wants something else.` }); return; } if (!far) { s.say(g, 'HONK.', 3); s.emit('favour', { st: 'step', say: 'It can see that from where it\'s sitting. Further away.' }); return; } v.to = { x: o.x, z: o.z }; v.at = s.abs; s.say(g, 'HONK!', 3); s.emit('honk', {}); },
    hints: ['Ask around. Somebody knows what a goose can\'t resist.', 'It likes things that shine. Have a look in your pockets.', 'Open Pockets, find something made of metal, and drop it on the snow a good way from the council house.'],
    done: 'The goose has left the council house for something better. Gordon says that they came to an understanding.' },
  { id: 'hymn', who: 'philpott', title: 'The hymn with no number', goal: 'Knock the number of the hymn',
    ask: 'The number of the hymn has gone clean out of my head. I know how I used to remember it: every child, twice over, and one for the goose.',
    mind(s, v, p) { return { tam: 'There\'s only two of us. Me and Wilf. We\'ve asked for more.', wilf: 'It goes me, Tam, me, Tam. That\'s how you do twice over.', bet: 'One goose. One\'s plenty. One\'s too many.', philpott: 'If it would only knock the right number of times. All in one go. One does so hate to be prompted.' }[p.id]; },
    tap(s, v, n) { const p = s.people.philpott; if (n < 3) return false; if (n !== 5) { s.say(p, { 3: 'Three? No, three is the one about the whale.', 4: 'Four! No. So close to being somewhere near it.', 6: 'Six is a funeral. Nobody has died. Has anybody died?' }[n] || `${n}? We haven\'t got ${n}. We\'ve only the one book.`, 5); return true; } s.say(p, 'Five! FIVE! "O Hand That Shakes the Winter." Of course it is!', 6); s.emit('tune'); for (const q of s.awake) if (q !== p && !q.inside && s.chance(.6)) s.later(3 + s.rng() * 9, q.id, s.pick(['O Haaaand...', 'Laaa, la la laaaa.', '...that shaaakes...', 'I only know the last verse.', 'Mmm mm mmmm.'])); s.favDone(); return true; },
    hints: ['Knock on the glass. You\'ll have to knock a certain number of times, one after another, without stopping.', 'How many children are there in the village? The Doctor hasn\'t got any. Bet\'s got Wilf, and Gordon\'s got Tam.', 'Two children, twice over, is four. Then one more for the goose.'],
    done: 'The Canon knows the number of the hymn again. It was five. He has written it on his cuff.' },
  { id: 'specs', who: 'halasz', title: 'The Doctor\'s spectacles', goal: 'Find his spectacles in the snow',
    ask: 'I have put down my spectacles, and to find them I would need my spectacles. It was dusk. They catch the light, when a lamp is lit.',
    start(s, v) { v.lamp = s.pick([0, 1, 5, 8, 10]); const L = LAMPS[v.lamp]; for (let i = 0; i < 40; i++) { const a = s.rng() * 6.28; v.x = L.x + Math.cos(a) * .85; v.z = L.z + Math.sin(a) * .85; if (!isSolid(v.x, v.z) && dist(v.x, v.z, POND.x, POND.z) > POND.r && BUILDINGS.every(b => dist(b.x, b.z, v.x, v.z) > 1.75)) break; } v.near = s.placeName(L.x, L.z); },
    keep(s, v) { if (s.hour >= 17.5 || s.hour < 6) s.lamps[v.lamp] = true; },
    mind(s, v, p) { return { nesta: `I saw him over by ${v.near} last night, patting the snow like a horse.`, len: 'Something by one of my lamps winked at me last night. I didn\'t like to wink back.', gordon: 'He bowed to me this morning. I was a lamp post at the time. I mean that he bowed to a lamp post.', halasz: 'I examined Bet\'s ankle for some time. It was a table.' }[p.id]; },
    look(s, v, kind) { if (kind === 'specs') { const p = s.people.halasz; s.say(p, 'Ah! There you all are. You are... older than I remember.', 6); s.favDone(); } },
    hints: ['You won\'t see them by day. Wait for dark, or turn the hands of the clock.', 'Go in close, and look at the snow around the bottom of each lamp for something that twinkles. When you see it, tap it.', (s, v) => `They\'re near ${v.near}.`],
    done: 'The Doctor has his spectacles back, and has been round to apologise to a table.' },
  { id: 'snowed', who: 'wilf', title: 'Two people not speaking', goal: 'Shut them in together',
    ask: v => `${v.A} and ${v.b} have fallen out again. They're in ${B[v.at].name} right now, not saying anything. If they couldn't get OUT, they'd have to talk.`,
    prep(s, v) { const l = s.all.filter(p => !p.c.kid && p.id !== 'ida' && p.id !== 'guest'); let m = [1e9]; for (const p of l) for (const q of l) if (p !== q && OWNER[p.c.home] && !['empty', 'hall'].includes(p.c.home)) { const k = s.like(p.id, q.id) + s.like(q.id, p.id); if (k < m[0]) m = [k, p, q]; } v.a = m[1].id; v.bi = m[2].id; v.A = cap(m[1].c.short); v.b = m[2].c.short; v.at = m[1].c.home; },
    keep(s, v) { [v.a, v.bi].forEach((i, k) => { const p = s.people[i]; if (!(p.act && p.act.name === 'favour')) { const q = B[v.at].slots[k ? 4 : 0]; s.pin(i, 'not saying anything'); p.inside = v.at; p.x = q.x; p.z = q.z; p.a = B[v.at].rot + (k ? 1.6 : -1.6); } }); if (v.shut && s.abs > v.shut + 28) { const [a, b] = [v.a, v.bi]; s.feel(a, b, 45, 'an afternoon they couldn\'t get out of'); s.feel(b, a, 45, 'an afternoon they couldn\'t get out of'); s.redo(s.people[a]); s.redo(s.people[b]); s.favDone(); } },
    mind(s, v, p) { if (p.id === v.a || p.id === v.bi) return v.shut ? 'It\'s quite warm in here, with two of you.' : 'I could go. I\'m not going first, though.'; return { wilf: 'After the last big one, all the snow came off a roof in one go. It went WHUMP. You couldn\'t see the door.', ragna: 'I dig them out. I could dig them out slowly.', joss: 'Little shakes do nowt. It wants a right good un to shift a roof.' }[p.id]; },
    shake(s, v, power) { if (v.shut) return; const b = B[v.at]; if (power < .45) { s.emit('favour', { st: 'step', say: 'The snow on the roof moved a bit. It wants a bigger shake than that.' }); return; } v.shut = s.abs; s.snow.bury(b.door.x, b.door.z, .8, .8); s.emit('slide', { b }); s.log(`The snow has come off the roof of ${b.name} in one go. There isn't a door any more. ${v.A} and ${v.b} are both on the inside of it.`, 3, [v.a, v.bi], b.door); s.later(5, v.a, 'Well. This is nice.'); s.later(13, v.bi, '...Have you got any biscuits?'); },
    say: v => v.shut ? 'They\'re in there now. Give them a minute' : null, hints: ['What happens to the snow on a roof when there\'s a really big upset?', 'A little shake won\'t do it. It gets bigger the longer you keep going.', 'Shake your phone hard, or rub the glass hard and fast from side to side, five or six times without stopping. If you\'ve got a Shake button, hold it down for a second or two.'],
    done: v => `${v.A} and ${v.b} were snowed in together, and came out friends. Neither will say what was said. There was a biscuit involved.` },
  { id: 'brass', who: 'joss', title: 'Something in the pond', goal: 'Read what\'s under the ice', later: waits, skip: s => s.notes.ida_brass || !s.people.ida.hidden,
    ask: 'There\'s a bit o\' brass at the bottom o\' t\' pond. Letters on it. N, O. Nine year I\'ve looked at that, and I can\'t see the rest for ice.',
    mind(s, v, p) { return { joss: 'It\'d take a thaw. I can\'t order a thaw. Somebody might.', gordon: 'Weather is not strictly a council matter. I have written to it.', ragna: 'Warm wind, thin ice. You can see all the way down. Do not stand on it.' }[p.id]; },
    keep(s) { if (s.notes.ida_brass) { s.say(s.people.joss, 'N, O, double T. ...That\'s not a word. That\'s a NAME.', 6); s.favDone(); } },
    say: (v, s) => s.weather.kind === 'thaw' ? s.thin > .8 ? 'The ice is clear. Go in close' : 'The ice is getting thinner' : null, hints: ['The ice is in the way. What would get rid of the ice?', 'Open Weather and choose a thaw. Then give it a minute.', 'Once the ice has gone thin, tap on the pond to go right in close, and stay there.'],
    done: 'There is a name on the bottom of the pond. Joss has stopped fishing for it, and started thinking about it.' },
  { id: 'parcels', who: 'nesta', title: 'Three parcels, no names', goal: 'Work out who the parcels are for',
    ask: 'Three parcels, and the snow\'s had the names off all three. I could open them. I\'m not going to open them. I\'ve HELD them up to the light.',
    start(s, v) { v.to = {}; },
    mind(s, v, p) { return { wilf: 'I\'ve sent off for fifty marbles. I\'ve told myself it\'ll be six weeks, so I don\'t get excited. It\'s been six.', bet: 'I\'m waiting on two dozen glasses. If that box is small, somebody\'s in trouble.', joss: 'Folk think I send off for bait. I\'ve a pond. Pipe cleaners, me.', philpott: 'My aunt sends a kipper every Christmas. One has asked her to stop. One has asked her in writing.', ragna: 'My mother bakes on Tuesday. Four horses, no stopping. It is still hot when it comes.', dorrie: 'I don\'t have bread sent. Imagine! If a thing\'s warm in this village, folk think it\'s mine. Not always.', gordon: 'I have ordered a larger hat. It will not rattle. It is a very serious hat.' }[p.id]; },
    form: POSTED, choices: ['wilf', 'bet', 'joss', 'philpott', 'ragna', 'dorrie', 'gordon'],
    give(s, v) { const n = POSTED.filter(p => v.to[p[0]] === p[2]).length; if (n === 3) { s.say(s.people.nesta, 'All three! And I never opened a one. Well. I never opened TWO.', 6); s.later(7, 'wilf', 'FIFTY!'); s.favDone(); return 3; } return n; },
    hints: ['Tap on people. Some of them are waiting for something.', 'Don\'t jump to conclusions about the fish. And Dorrie isn\'t the only person who knows how to bake.', 'Wilf\'s marbles rattle. The Canon has an aunt. Ragna has a mother.'],
    done: 'Three parcels with no names on have all gone to the right people. Nesta is telling everybody how she did it.' },
  { id: 'wires', who: 'len', title: 'Len\'s new wires', goal: 'Get all five lamps lit at once',
    ask: 'I\'ve had a go with electric. I think I\'ve crossed something. If I do one lamp, the lamps on both sides of it change their minds as well.',
    start(s, v) { v.on = [1, 1, 1, 1, 1]; const a = Math.floor(s.rng() * 5); flip(v.on, a); flip(v.on, (a + 2) % 5); v.n = 0; press(s, v); }, keep(s, v) { press(s, v); },
    mind(s, v, p) { return { len: 'It doesn\'t matter what order you do them in. I worked that out in the bath. Doing one twice just puts it back.', peverell: 'Five lamps, each of them on or off. That is thirty-two arrangements. He has tried nine, and one of those four times.', tam: 'He went round and round and ROUND. It was the best night of my life.' }[p.id]; },
    lamp(s, v, k) { flip(v.on, k); v.n++; press(s, v); s.emit('lamp', { i: RING[k], on: v.on[k] }); if (v.on.every(Boolean)) { s.say(s.people.len, 'They\'re all... Nobody touch anything. Nobody touch anything EVER.', 6); s.favDone(); } },
    say: v => `${v.on.filter(Boolean).length} of 5 lit`, hints: ['Tap on a number. That lamp changes, and so do the ones on either side. Five is next to one.', 'There\'s never any need to do the same lamp twice.', (s, v) => { for (let m = 1; m < 32; m++) { const on = v.on.slice(); for (let i = 0; i < 5; i++) if (m >> i & 1) flip(on, i); if (on.every(Boolean)) { const l = [0, 1, 2, 3, 4].filter(i => m >> i & 1).map(i => i + 1); return `From here, do ${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : 'number ' + l[0]}.`; } } }],
    done: 'All five of the middle lamps are lit at once. Len has gone back to oil, but he says that it was nice to see it.' },
  { id: 'clock', who: 'peverell', title: 'The clock nobody collected', goal: 'Set the hour that it stopped at',
    ask: 'A clock was left here to be mended. The ticket says I.N. It will only start again at the very hour that it stopped, and nobody can agree when that was.',
    mind(s, v, p) { return { bet: 'It was still going when I shut up the pub, and I shut at eleven.', tam: 'I was awake when it stopped. I wasn\'t supposed to be. It was AGES after midnight.', dorrie: 'I\'m up at four, and I\'d have heard it. It had already stopped.', philpott: 'I had just rung the hour. An odd number. And it wasn\'t one, for one feels so silly ringing one.', joss: 'Somebody were out wi\' a lantern that night. I saw t\' light go past, and then I didn\'t.' }[p.id]; },
    dial(s) { const h = s.hour; if (h >= 2.93 && h < 3.35) { s.say(s.people.peverell, 'It is going. After nine years. It is going, and it is RIGHT.', 7); s.emit('ticking'); s.favDone(); } else s.say(s.people.peverell, s.pick(['Nothing. Not a tick.', 'It has considered it, and no.', 'That is not when it stopped.']), 4); },
    say: (v, s) => `It's ${s.timeText()} now`, hints: ['Four people can each tell you something. Tap on Bet, Tam, Dorrie and the Canon.', 'After eleven, a long time after midnight, and before four. An odd number, but not one.', 'Drag the hands of the clock round to three in the morning.'],
    done: 'A clock in the back of the shop has started. It stopped at three in the morning, nine years ago, on the night of the first Upset.' },
  { id: 'name', who: 'wilf', title: 'My friend at the empty house', goal: 'Call her by her whole name', later: waits, skip: s => !s.people.ida.hidden,
    ask: 'She\'d come out if somebody asked. But you\'ve got to ask her PROPERLY. Both names. In writing.',
    mind(s, v, p) { return { wilf: 'She\'s called Ida. I\'m not supposed to say she\'s called anything.', joss: 'N, O, double T. It\'s off somebody\'s door.', nesta: 'There\'s one in the dead-letter drawer that just says "Dear Ida".', peverell: 'I.N. I ought to know an I.N.' }[p.id]; },
    keep(s) { if (!s.people.ida.hidden && !s.meeting) s.favDone(); },
    hints: ['You need a first name and a surname. Wilf knows one of them. The other is at the bottom of the pond.', 'Open Write, and put both names in a letter.', 'Write: Ida Nott'],
    done: 'You asked for her by her whole name, and the door of the empty house opened. Wilf says he told everybody.' },
  { id: 'year', who: 'peverell', title: 'The clock with no numbers', goal: 'Remind it what comes next',
    ask: 'I have a clock with no numbers. It has four pictures: a snowflake, a flower, a sun and a leaf. It has been stopped at the snowflake for longer than I have been here. I think that it has forgotten what comes next. It wants reminding. All four, in order.',
    start(s, v) { v.n = 0; }, step(s, v, i) { const p = s.people.peverell; if (i !== v.n) { if (s.abs - (v.no || -99) > 3) { v.no = s.abs; s.say(p, s.pick(['It twitched, and thought better of it.', 'No. Not that. Not yet.', 'It twitched, and stayed where it was.']), 4); } return; } v.n++; s.emit('ticking'); if (v.n < 4) { s.say(p, ['It ticked! The snowflake is loose. The flower next.', 'The flower! It has moved to the flower. Now the sun.', 'It is warm. The clock is actually warm. Only the leaf now.'][i], 6); s.emit('favour', { st: 'step', say: ['That was the snowflake. The flower comes next.', 'That was the flower. The sun comes next.', 'That was the sun. There\'s only the leaf to go.'][i] }); return; } s.say(p, 'It is going round. It is going ROUND. ...Can anybody else hear dripping?', 8); s.favDone(); s.setSeason('spring'); },
    shake(s, v) { this.step(s, v, 0); }, sky(s, v, k) { if (k === 'thaw') this.step(s, v, 1); else if (k === 'gale') this.step(s, v, 3); }, dial(s, v) { if (v.n < 1) return; if (s.hour > 11.4 && s.hour < 12.8) this.step(s, v, 2); else if (v.n === 2) this.step(s, v, -1); },
    mind(s, v, p) { return { tam: 'A snowflake\'s EASY. Everybody goes up, and everybody comes down, and you\'re not where you were.', ragna: 'My mother says that flowers come behind the warm wind. I thought she had made up flowers.', halasz: 'When the sun is as high as it goes, there is no shadow left to stand in. I believe that people have lunch.', joss: 'Them bare trees round t\' edge had leaves on, once. Leaves don\'t fall. They want blowing off.', peverell: 'It listened when you turned the hands of the other one. I think that it listens to everything you do.' }[p.id]; },
    say: v => `${['Snowflake', 'Flower', 'Sun', 'Leaf'][v.n]} next`, hints: ['Each picture is something that you can do to the sky. Tam, Ragna, the Doctor and Joss each know one of them.', 'The snowflake is a shake. The flower is a thaw. You\'ll find the thaw in Weather.', 'Shake it. Then choose a thaw. Then turn the hands of the clock to noon. Then choose a gale.'],
    done: 'The clock with no numbers has started, and the hand has come round to the flower. Nobody in the village knows what happens next.' },
];
const BY = Object.fromEntries(FAVOURS.map(f => [f.id, f])), val = (x, ...a) => typeof x === 'function' ? x(...a) : x;

export const favours = {
  get fav() { const F = this.flags.fav; return F && F.id ? F : null; }, // what's being asked just now, if anything is
  get favDef() { const F = this.fav; return F ? BY[F.id] : null; },
  get flagsUp() { const F = this.flags.fav; return F ? F.done.length + (this.flags.kite === 'fly' ? 1 : 0) : this.flags.kite === 'fly' ? 1 : 0; },
  favText(k) { const F = this.fav; return F ? val(BY[F.id][k], F.v, this) : null; },
  pin(i, label, anim = 'idle') { const p = this.people[i]; if (p.chat) this.endChat(p.chat); p.asleep = false; p.goals = []; this.start(p, 'favour', label, (function* () { while (true) yield { wait: 9, anim }; })(), 260); return p; },
  later(m, i, t) { (this.laterQ || (this.laterQ = [])).push([this.abs + m, i, t]); },
  favTick() { // each village minute
    if (this.laterQ && this.laterQ.length) { const q = this.laterQ.filter(l => l[0] <= this.abs); this.laterQ = this.laterQ.filter(l => l[0] > this.abs); for (const [, i, t] of q) if (!this.people[i].tum) this.say(this.people[i], t, 5); }
    if (this.hush) return; const F = this.flags.fav || (this.flags.fav = { done: [], next: this.riddle ? this.riddle.t + 70 : this.abs + 25 });
    if (F.id && F.st === 'on') { const f = BY[F.id]; if (f.skip && f.skip(this) && !f.keep) return this.favDone(); if (f.keep && !this.fast) f.keep(this, F.v); return; } // nothing much happens to it while you're away
    if (F.id && this.people[BY[F.id].who].gone) { F.id = null; F.next = this.abs + 30; this.emit('favour', { st: 'off' }); }
    if (F.id || this.abs < F.next || this.meeting) return; const f = FAVOURS.find(f => !F.done.includes(f.id) && !(F.skip || []).includes(f.id) && !(f.later && f.later(this))); if (!f) return;
    if (f.skip && f.skip(this)) { (F.skip || (F.skip = [])).push(f.id); return; } const p = this.people[f.who]; if (p.asleep || p.gone || p.hidden || this.hour < 7.5 || this.hour > (this.flags.tools && F.done.length < 4 ? 23 : 21)) return; F.id = f.id; F.st = 'offer'; F.v = {}; F.heard = []; F.hint = 0; this.emit('favour', { st: 'offer' });
  },
  favOpen(id) { // somebody with a ! has been listened to
    const F = this.fav; if (!F || F.st !== 'offer' || BY[F.id].who !== id) return false; const f = BY[F.id]; F.st = 'on'; F.at = this.abs; if (f.prep) f.prep(this, F.v); if (f.start) f.start(this, F.v); if (f.pocket) this.emit('favour', { st: 'pocket', any: f.pocket }); this.emit('favour', { st: 'on' }); return true;
  },
  favSay(p) { // what they'd know about it
    const F = this.fav; if (!F || F.st !== 'on') return null; const f = BY[F.id], t = f.mind && f.mind(this, F.v, p); if (!t) return null; if (!F.heard.some(h => h[0] === p.id && h[1] === t)) { F.heard = F.heard.filter(h => h[0] !== p.id || F.id === 'hide'); F.heard.push([p.id, t]); this.emit('favour', { st: 'heard' }); } return t;
  },
  favCall(k, ...a) { const F = this.fav; if (!F || F.st !== 'on') return null; const f = BY[F.id]; return f[k] ? f[k](this, F.v, ...a) : null; },
  favHint() { const F = this.fav, f = BY[F.id]; if (F.hint < f.hints.length) F.hint++; return F.hint; },
  favHints() { const F = this.fav, f = BY[F.id]; return f.hints.slice(0, F.hint).map(h => val(h, this, F.v)); },
  favDone() { const F = this.fav; if (!F) return; const f = BY[F.id], v = F.v; F.done.push(f.id); F.id = null; F.v = {}; F.st = null; F.next = this.abs + (this.flags.tools && F.done.length < 4 ? 6 : 75); this.log(val(f.done, v), 4, [f.who]); const p = this.people[f.who]; p.mood = Math.min(1, p.mood + .5); this.emit('favour', { st: 'done', id: f.id, title: f.title, txt: val(f.done, v), last: !FAVOURS.some(g => !F.done.includes(g.id) && !(F.skip || []).includes(g.id) && !(g.skip && g.skip(this))) }); },
};
