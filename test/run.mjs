import { Sim, cap } from '../src/sim.js';
const days = +process.argv[2] || 5, verbose = process.argv[3];
const s = new Sim(); s.debug = true; s.seedSecrets(); s.fast = process.argv[4] === 'fast';
const f = c => String(Math.floor(c / 60)).padStart(2, '0') + ':' + String(Math.floor(c % 60)).padStart(2, '0');
s.on((t, d) => { if (t === 'log' && d.w >= (verbose === 'all' ? 1 : 2)) console.log(`D${d.day} ${f(d.c)} [${d.w}] ${d.txt}`); if (t === 'say' && verbose === 'talk') console.log(`   D${s.day} ${f(s.clock)} ${d.p.id || 'goose'}@${d.p.inside || 'out'}: ${d.text}`); if (t === 'gazette' && verbose !== 'quiet') console.log('=== GAZETTE', d.no, d.items.map(i => `\n   ${i.h}: ${i.b}`).join(''), '\n   ads:', d.small.join(' | '), d.letter ? '\n   letter: ' + d.letter.t : '', d.oops ? '\n   oops: ' + d.oops : ''); if (t === 'notice') console.log('   ** noticed', d.id); });
const T = Date.now(); const dt = s.fast ? 1 : .25; const acts = {}, outs = []; let n = 0;
const types = process.argv[5] ? process.argv[5].split(',') : ['spoon', 'button', 'googly', 'ring', 'soldier'].map(x => x === 'spoon' ? 'teaspoon' : x);
while (s.day <= days) {
  s.step(dt); s.physics(dt / 2.5); n++;
  if (n % Math.round(1440 / dt) === Math.round(300 / dt) && types.length) s.drop(types.shift(), (Math.random() - .5) * 8, Math.random() * 5);
  if (n % Math.round(1700 / dt) === 0) s.shake(.6 + Math.random() * .4, Math.random() - .5, Math.random() - .5);
  if (s.question && s.question.kind !== 'note' && Math.random() < .001) s.tapGlass(Math.random() < .6 ? 1 : 2);
  if (s.question && s.question.kind === 'note' && !s.objects.some(o => o.type === 'note')) s.drop('note', 0, 2, 'My name is Bob');
  if (n % Math.round(10 / dt) === 0) { for (const p of s.all) if (p.act) acts[p.act.name] = (acts[p.act.name] || 0) + 1; const h = Math.floor(s.hour); outs[h] = outs[h] || [0, 0]; outs[h][0] += s.all.filter(p => !p.inside).length; outs[h][1]++; }
}
console.log('ms', Date.now() - T); console.log(Object.entries(acts).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ')); console.log('outside by hour', outs.map((o, i) => i + ':' + (o[0] / o[1]).toFixed(1)).join(' '));
for (const p of s.all) console.log(p.id.padEnd(9), 'mood', p.mood.toFixed(2), 'en', p.energy.toFixed(2), 'food', p.food.toFixed(2), 'co', p.company.toFixed(2), Object.entries(p.rel).map(([k, v]) => k.slice(0, 4) + Math.round(v.v)).join(' '));
console.log('laws', s.laws.map(l => l.law), 'mayor', s.mayor, 'couples', s.couples, 'love', Object.entries(s.flags).filter(([k]) => k.startsWith('love')));
console.log(s.all.map(p => p.id + ': ' + s.thought(p)).join('\n')); const sv = JSON.stringify(s.save()); console.log('save kb', sv.length / 1024 | 0); const s2 = new Sim(JSON.parse(sv)); s2.debug = 1; for (let i = 0; i < 2000; i++) s2.step(.25); console.log('reloaded ok, day', s2.day);
