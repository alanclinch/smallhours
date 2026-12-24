// Chapter Two, in the empty house. SPOILERS, if you're playing it.
import { House, mid } from './house.js';
import { ROOMS } from './puzzles2.js';
const RIGHT = ['nesta', '', 'len', 'joss', 'dorrie', 'gordon'];
const ROUTE = [1, 0, 4, 5, 6, 2, 3, 7, 11, 15, 14, 10, 9, 8, 12, 13];
export const TWO = {
  room: a => new House(a), title: 'The House with Nobody In It',
  idle: [['tam', 'I had a hat like that. I think that IS my hat.'], ['wilf', 'You can look at things. You just have to put them back.'], ['tam', 'It\'s only got one window from outside. ONE.'], ['wilf', 'If you\'ve lost something, it\'s probably upstairs.'], ['tam', 'Who has TWENTY umbrellas?']],
  async play(ch) {
    const h = ch.hall, a = ch.app, s = a.sim, C = ch.st, known = !s.people.ida.hidden, mark = k => { C.at = k; a.save(); }, say = (w, t, m) => ch.say(w, t, m), wait = t => ch.wait(t), here = (i, n, dx, z = -2.2, r = 0, now = 1) => { const [x, y] = mid(n); h.put(i, x + dx, y, z, r, now); }, spot = (n, dx, dy, z) => { const [x, y] = mid(n); return [x + dx, y + dy, z]; }, rooms = l => { for (const n of l) h.light(n); }, off = () => { for (const i of ['tam', 'wilf', 'bet']) h.put(i, 0, -60, 0, 0); };
    if (C.at > 2) h.upright(); if (C.at > 3) h.coats(RIGHT); if (C.at < 3) here('bet', 3, 0, 90);
    if (C.at < 1) {
      h.see(1, 1, 1); await wait(.8); h.light(1, .75); ch.card('Chapter Two', TWO.title); await wait(4.4); here('tam', 1, -.55, -2, .3); here('wilf', 1, .5, -2.2, -.3);
      await say('tam', 'It FITS! The key off the bell wheel fits THIS door!', 'cheer'); await say('tam', 'Hello? It\'s only US!', 'wave'); await say('wilf', 'You don\'t have to shout. She doesn\'t like shouting.'); await say('tam', 'WHO doesn\'t?'); await say('wilf', known ? 'Ida! It\'s still her house. She said that we could look round.' : '...Nobody.', 'look'); await say('tam', 'And why is it so BIG? It\'s tiny from outside!', 'lookup');
      h.whole(.75); await wait(1.2); h.all(.55); await wait(3.2); await say('tam', '...Oh.', 'lookup'); await say('wilf', 'It goes up. And along. And there\'s a bit that goes the wrong way.'); h.see(1, 1); h.all(.12); h.light(1); await wait(1.8);
      await say('tam', 'But it\'s the EMPTY house. There\'s nothing in it!'); await say('wilf', 'It isn\'t empty. It\'s where everything goes, when you forget that you ever had it.'); mark(1);
    }
    if (C.at < 2) {
      h.all(.12); rooms([1, 0]); here('tam', 0, 1.1, -1.7, -.9, 0); here('wilf', 0, 2, -2.1, -1.2, 0); h.see(0, 1.1); await wait(1.4); await say('tam', 'Are those all MITTENS?', 'lookup'); await say('wilf', 'Everybody\'s. Every one that anybody ever dropped. I\'ve been putting them in pairs.'); await ch.go('Look at the mittens', spot(0, -.4, 2.6, -3), 'Tap on them', { r: 150 }); await ch.puzzle('mittens'); mark(2);
      await say('tam', 'One left over. It\'s ALWAYS one left over!'); await say('wilf', known ? 'That one\'s Ida\'s. She\'s been wearing the other one for nine years.' : 'That one\'s hers. She\'s only got the other one, now. She keeps the cold hand in her pocket.'); if (known) await say('tam', 'We\'ll take it back to her. Put it in your hat.'); else { await say('tam', 'WHOSE hand? Wilf, who IS she?'); await say('wilf', 'I can\'t say. She says that somebody has to remember her on their own.', 'look'); await say('wilf', 'If I tell you, it doesn\'t count.'); }
    }
    if (C.at < 3) {
      h.all(.12); rooms([0, 4, 5]); here('tam', 5, -.75, -1.9, .4); here('wilf', 5, .75, -2, -.4); ch.hall.p.halasz.anim = 'idle'; h.see(5, 1); await wait(1.6); await say('halasz', 'Good evening. Could you tell me why you\'re all on the ceiling?', 'wave'); await say('tam', 'YOU\'RE on the ceiling!', 'point'); await say('halasz', 'I really don\'t think that I am.'); await say('wilf', 'It\'s this room. It\'s been like it since the first Upset. That\'s when the whole world went upside down. Nobody\'s ever put this bit back.');
      await say('halasz', 'I only came in to ask for the road out of the village. That was on Sunday.'); await say('halasz', 'I\'ve got as far as this chair. It has wheels, but there\'s a great deal of furniture in the way.'); await ch.go('Get the Doctor out', spot(5, .2, 2.8, -2.6), 'Tap on him', { r: 150 }); await ch.puzzle('slide'); mark(3); h.upright(); here('halasz', 5, 0, -1.7, 0); h.F.d.halasz.first = false; a.snd.thud(.5); await wait(.5);
      await say('halasz', 'Ah. You all look a good deal better this way up.', 'cheer'); await say('halasz', 'Now. I\'m a doctor, and I notice things. There\'s a kettle downstairs, in a house with nobody in it.'); h.light(2); h.see(2, 1.1); await wait(1.8); await say('halasz', 'I put my hand on it. It was warm.'); await say('tam', known ? 'She\'s left it on for us!' : 'Somebody LIVES here.');
    }
    if (C.at < 4) {
      h.all(.12); rooms([2, 3]); here('halasz', 3, 1.9, -2.4, -.5); here('tam', 3, .3, -1.7, -.3); here('wilf', 3, 1.05, -1.9, -.7); here('bet', 3, -1.3, -2.5, .6); h.see(3, 1); await wait(1.5); await say('bet', 'WILF OAKSHOTT. It has gone NINE.'); await say('wilf', 'Auntie Bet! I was only showing them.'); await say('bet', 'I followed your footprints. Whatever is this...', 'look'); await say('bet', 'Those are OUR coats.'); await say('bet', 'That\'s Gordon\'s, that he said was stolen. They were hanging up in my pub, the night of the first Upset. I hung them up myself.');
      await say('bet', 'They\'ve been put back wrong, though. It\'ll drive me up the wall.'); await ch.go('Hang the coats up', spot(3, -.2, 1.9, -4.6), 'Tap on them', { r: 150 }); await ch.puzzle('coats'); mark(4); h.coats(RIGHT);
      await say('bet', 'I left that hook for somebody. She never used it. She never would take her coat off.', 'look'); await say('bet', 'She was always going straight back out, to see somebody home.'); if (known) { await say('tam', 'With the lantern! That\'s Ida all over.'); await say('bet', 'And I went nine years without wondering why I left it empty.', 'small'); } else { await say('tam', '...She?'); await say('bet', 'Did I say "she"?', 'small'); await say('halasz', 'You remembered something. Don\'t chase it. Sit still, and it may come back.'); await say('wilf', 'That one COUNTS!', 'cheer'); }
    }
    if (C.at < 5) {
      h.all(.02); h.see(1, .9); here('tam', 1, -.9, -2, .2); here('wilf', 1, .1, -1.8, 0); here('bet', 1, -2, -2.3, .3); here('halasz', 1, .9, -2.3, -.2); await wait(1.7); await say('tam', 'Who turned the lamps OUT?'); a.snd.box(523, a.snd.t || 0, .1); h.whole(.7); await wait(2.4); for (const n of [4, 5, 6]) { h.light(n, .9); if (a.snd.ready) a.snd.box(392 + n * 40, a.snd.t, .12); await wait(.8); h.light(n, .02); } await say('tam', 'There! There was a light, and it MOVED!', 'point');
      await say('wilf', known ? 'It\'s only Ida. She does the lamps.' : 'That\'s only her. She does the lamps.'); await say('wilf', 'She does it every night. Every room, once. She never goes back into one that she\'s lit. She says it wakes them up.'); await ch.puzzle('rooms'); mark(5); h.all(0, 1); h.whole(3, 1); await wait(.6); for (const [i, n] of ROUTE.entries()) { h.light(n); if (a.snd.ready) a.snd.box(262 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 21, 24, 26, 28, 31][i] / 12), a.snd.t, .13); await wait(.42); } await wait(1.2);
      await say('tam', 'She\'s done ALL of them!', 'cheer'); await say('halasz', 'And she finished at the attic window.');
    }
    if (C.at < 6) {
      h.all(1); here('tam', 13, -.95, -1.8, .3); here('wilf', 13, -.2, -1.5, .1); here('bet', 13, .75, -2.2, -.3); here('halasz', 13, 1.55, -1.9, -.7); h.rocking = h.rockTo = .16; h.see(13, 1); await wait(2.2); await say('bet', 'Nobody. But look at that chair. It\'s still rocking.', 'point'); h.rockTo = 0; await say('tam', 'We\'ve only just MISSED her!'); await say('wilf', known ? 'We haven\'t. She\'s playing. She\'s on the other side.' : 'We haven\'t. She\'s on the other side.'); await say('halasz', 'The other side of the door?'); await say('wilf', known ? 'Of the WINDOW.' : 'Of everything, sort of.');
      await ch.go('Look at the window', spot(13, 0, 2.2, -4.8), 'Tap on it', { r: 140 }); await ch.puzzle('glass'); mark(6);
    }
    if (C.at < 7) {
      h.all(1); here('tam', 13, -.95, -1.8, .3); here('wilf', 13, -.2, -1.5, .1); here('bet', 13, .75, -2.2, -.3); here('halasz', 13, 1.55, -1.9, -.7); h.see(13, 1); await wait(.6);
      await say('tam', '"YOUR tea." But whose is it? It isn\'t mine.'); await say('wilf', 'It was up at the window. It\'s for whoever looks in at windows.', 'lookup'); await say('tam', 'It\'s for the GIANT!', 'lookup'); await say('halasz', 'Nine years of it leaning over us. And nobody else ever thought to put the kettle on.');
      await say('bet', 'There\'s a luggage label under the cup. "If found, please return to..."', 'read'); await say('bet', 'It\'s been snowed on. There\'s only one letter left. It\'s an I.', 'read');
      if (known) { await say('tam', 'I for IDA!', 'cheer'); await say('wilf', 'She wrote it so that somebody would know where to bring her back to.'); await say('bet', 'And who did she think was going to post it?', 'small'); await say('halasz', 'I believe that somebody did. I know who keeps the letters that nobody could deliver.'); }
      else { await say('tam', 'Who do we know that starts with an I?'); await say('bet', '...I did know somebody who started with an I.', 'small'); await say('wilf', 'Don\'t tell her! Nobody TELL her! She\'s nearly got it.'); await say('bet', 'No. It\'s gone.', 'cry'); await say('halasz', 'Then we\'ll look for something with the rest of the name on. I know who keeps the letters that nobody could deliver.'); }
      await say('tam', 'To the POST OFFICE!', 'cheer'); off(); h.whole(.6); await wait(3.5); mark(7);
    }
    ch.finish(); await ch.card('The end of Chapter Two', known ? 'She put the kettle on' : 'Somebody is home', [known ? 'It was never the empty house. Somebody lit every lamp in it, every night for nine years, and everybody walked past.' : 'The empty house was never empty. Somebody lights every lamp in there, every night, and nobody has ever noticed.', 'The post office will still be there when you\'re ready. Until then, the village is yours to potter about in.'], 'Back to the village'); ch.leave(1);
  },
  after(ch) { const a = ch.app; ch.fly('empty'); setTimeout(() => a.hintSay('There\'s a light on in the empty house.', 6), 2600); },
};
