// every favour, asked and done, without a picture. node test/favours.mjs
import { Sim } from '../src/sim.js'; import { FAVOURS } from '../src/favours.js'; import { LAMPS, dist, B } from '../src/world.js';
let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n); };
let s = new Sim(); s.debug = true; s.seedSecrets(); if (process.argv[2]) s.riddleStart(); const say = []; s.on((t, d) => { if (t === 'favour') say.push(d); if (t === 'say' && s.talk) console.log('     ', d.p.id || 'goose', '::', d.text); if (t === 'favour' && d.say) console.log('      >', d.say); });
const run = (m, f) => { for (let i = 0; i < m * 4; i++) { s.step(.25); s.physics(.1); if (f && f()) return true; } return !f; }; const goto = h => { s.off += ((h * 60 - s.clock) % 1440 + 1440) % 1440; };
const again = () => { const j = JSON.parse(JSON.stringify(s.save())), L = s.listeners; s = new Sim(j); s.debug = true; s.listeners = L; };
const solve = {
  hide() { ok('no peeking', s.favCall('look', 'person', 'tam') === 'no'); run(60); const v = s.fav.v; ok('both indoors', s.people.tam.inside === v.in.tam && s.people.wilf.inside === v.in.wilf); for (const p of s.all) s.thought(p); ok('somebody has noticed ' + s.fav.heard.length, s.fav.heard.length >= 1); again(); run(5); s.favCall('look', 'house', v.in.tam); if (s.fav) s.favCall('look', 'house', v.in.wilf); },
  specs() { goto(22); run(40); ok('lamp lit', s.lamps[s.fav.v.lamp]); s.favCall('look', 'specs'); },
  hymn() { s.tapGlass(4); run(3); ok('four is wrong', !!s.fav); s.tapGlass(5); },
  goose() { run(30); const v = s.fav.v; ok('goose on the step', dist(s.goose.x, s.goose.z, v.x, v.z) < 1); s.drop('mint', 0, 3); run(20); ok('not for a mint', !!s.fav); s.drop('teaspoon', v.x, v.z + .6); run(12); ok('not that close', !!s.fav); s.drop('thimble', -1, 3); run(150, () => !s.fav); },
  parcels() { const v = s.fav.v; for (const p of s.all) if (!p.asleep) s.thought(p); console.log('      heard', s.fav.heard.length); v.to = { small: 'wilf', fishy: 'joss', warm: 'ragna' }; ok('two right', s.favCall('give') === 2); v.to.fishy = 'philpott'; s.favCall('give'); },
  wires() { ok('not lit yet', !s.fav.v.on.every(Boolean)); s.favHint(); s.favHint(); s.favHint(); const h = s.favHints()[2]; console.log('     ', h); again(); run(5); for (const n of h.match(/\d/g)) s.favCall('lamp', n - 1); },
  snowed() { const v = s.fav.v; console.log('     ', s.favText('ask')); run(5); s.shake(.3); run(10); ok('small is not enough', !v.shut); s.shake(.9); run(4); ok('shut in', s.fav.v.shut && s.people[v.a].inside === v.at && s.people[v.bi].inside === v.at); run(90, () => !s.fav); },
  brass() { s.setWeather('thaw', 700, true); run(200, () => s.thin > .8); ok('thin', s.thin > .8); s.notice('ida_brass'); run(5); },
  clock() { for (const p of s.all) if (!p.asleep) s.thought(p); goto(1); s.favCall('dial'); run(5); ok('not one', !!s.fav); goto(3); run(5); ok('not by waiting', !!s.fav); s.favCall('dial'); },
  name() { goto(11); run(20); s.drop('note', 0, 2, 'Dear Ida Nott, please come out'); run(1500, () => !s.fav); },
  year() { goto(9); s.shake(.8, 1, 0); run(5); s.setWeather('thaw', 700, true); run(5); goto(12); s.favCall('dial'); run(5); s.setWeather('gale', 700, true); ok('spring', s.season === 'spring'); },
};
for (const f of FAVOURS) { console.log('=====', f.id); const got = run(2600, () => s.fav && s.fav.st === 'offer'); ok('offered', got && s.fav.id === f.id); if (!got || s.fav.id !== f.id) { console.log(s.flags.fav, s.timeText()); break; } again(); ok('opens', s.favOpen(f.who)); s.talk = 1; try { solve[f.id](); } catch (e) { bad++; console.log('CRASH', e.stack.slice(0, 500)); } run(4); s.talk = 0; ok('done', s.flags.fav.done.includes(f.id)); if (!s.flags.fav.done.includes(f.id)) s.favDone(); }
ok('last one is the last', say.filter(d => d.last).length === 1); console.log(bad ? bad + ' problems' : 'all good', 'day', s.day, 'flags', s.flagsUp);
