// Every long story, to every one of its endings. node test/tales.mjs [id,id] [talk]
import { Sim } from '../src/sim.js'; import { TALES } from '../src/tales.js';
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null, talk = process.argv[3]; let bad = 0;
for (const D of TALES) if (!only || only.includes(D.id)) for (const br of ['yes', 'no', 'none']) {
  const s = new Sim(); s.debug = true; s.seedSecrets(); const txt = []; const note = t => { txt.push(t); if (/undefined|\[object|NaN|null/.test(t)) { console.log('BAD TEXT', D.id, br, t); bad++; } };
  const run = (m, until) => { for (let i = 0; i < m * 2; i++) { s.step(.5); s.physics(.2); if (until && until()) return true; } return false; };
  if (D.id === 'after') { run(900); s.drop('note', 0, 2, 'Ida Nott'); run(1500, () => !s.people.ida.hidden && !s.meeting); s.notes.ida.t = -2000; } else run(200); if (D.id === 'wedding') s.couples.push({ yes: 'len|ragna', no: 'peverell|philpott', none: 'halasz|nesta' }[br]);
  s.on((t, d) => { if (t === 'log') { note(d.txt); if (d.w > 3 && talk) console.log('   D' + d.day, s.timeText(d.c), '|', d.txt); } if (t === 'say') { note(d.text); if (talk === 'talk' && d.p.chat && d.p.chat.topic === 'tale') console.log('        ', d.p.id, '::', d.text); } if (t === 'gazette') { for (const i of d.items) { note(i.h + i.b); if (i.k === 'story' && talk) console.log('   GAZ', i.h, '|', i.b); } if (d.next && talk) console.log('   NEXT', d.next); } });
  s.flags.q = { hello: 1, ['xmas' + new Date().getFullYear()]: 1 }; s.flags.tale = null; s.startTale(D.id); const t0 = s.abs; let asked = 0, off = 0; const done0 = s.taleDone; const seen = new Set();
  const ok = run(1440 * 16, () => { const S = s.tale; if (S && S.st === 'play' && s.abs - S.t0 > 999) { const k = S.br + S.i; if (!seen.has(k)) { seen.add(k); off++; } } if (s.question && s.question.tale !== 0 && s.question.id === (S && S.key) && br !== 'none') { asked++; if (s.question.kind === 'note') { if (!s.objects.some(o => o.type === 'note' && !o.read)) { const w = br === 'yes' ? S.v.who : ['joss', 'peverell', 'ragna', 'philpott'].find(i => i !== S.v.who); s.drop('note', 0, 1, 'It was ' + s.people[w].c.name); } } else s.tapGlass(br === 'yes' ? 1 : 2); } return (s.flags.tales || []).some(d => d.id === D.id); });
  const d = (s.flags.tales || [])[0]; for (const p of s.all) for (let i = 0; i < 12; i++) note(s.thought(p)); const good = ok && d.br === br && d.end; if (!good) bad++; const sv = new Sim(JSON.parse(JSON.stringify(s.save()))); sv.step(1);
  console.log(good ? 'OK  ' : 'FAIL', D.id, br, d && d.br, ((s.abs - t0) / 1440).toFixed(1) + ' days', 'unseen scenes ' + off, good ? '' : JSON.stringify(s.tale));
}
console.log(bad ? bad + ' problems' : 'all good');
