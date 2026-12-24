// Push the longer stories until they happen, and check that they end.
import { Sim } from '../src/sim.js';
const only = process.argv[2];
const mk = () => { const s = new Sim(); s.debug = true; s.on((t, d) => { if (t === 'log' && (d.w >= 3 || s.loud)) console.log('  ', 'D' + d.day, s.timeText(d.c), d.txt); if (t === 'say' && s.talk) console.log('      ', d.p.id || 'goose', '::', d.text); }); return s; };
const run = (s, min, until) => { for (let i = 0; i < min * 4; i++) { s.step(.25); s.physics(.1); if (until && until()) return true; } return !until; };
const T = {
  ida(s) { run(s, 1200); s.talk = 1; s.drop('note', 0, 2, 'Come out, Ida Nott'); const ok = run(s, 1500, () => !s.people.ida.hidden && !s.meeting); s.talk = 0; run(s, 3000); console.log('ida', ok, s.people.ida.label, Object.entries(s.people.ida.rel).map(([k, v]) => k + Math.round(v.v)).join(' ')); return ok && s.issues.some(i => i.items.some(x => x.k === 'ida')); },
  half(s) { run(s, 1100); s.talk = 1; s.drop('note', 0, 2, 'Who is Ida?'); return run(s, 400, () => s.notes.ida_half); },
  election(s) { run(s, 1200); s.drop('note', 0, 2, 'Bet should be mayor'); s.talk = 0; run(s, 900, () => s.meeting && s.meeting.type === 'election'); s.talk = 1; const ok = run(s, 1500, () => s.flags.elected === 'done'); run(s, 60); s.talk = 0; console.log('mayor', s.mayor); run(s, 1500); return ok; },
  goose(s) { run(s, 1100); s.drop('note', 0, 2, 'make the goose mayor'); const ok = run(s, 400, () => s.mayor === 'goose'); run(s, 3000); return ok; },
  pond(s) { let n = 0; s.on((t, d) => { if (t === 'fact' && ['drowned', 'rescued'].includes(d.k)) { n++; console.log('   *', d.k, d.a, d.b || ''); } }); for (let k = 0; k < 6 && n < 2; k++) { s.setWeather('thaw', 900, true); run(s, 900); s.setWeather('snow', 540, true); run(s, 540); } return n > 0; },
  ghost(s) { run(s, 1100, () => s.ghost); if (!s.ghost) run(s, 3000, () => s.ghost); run(s, 6); s.shake(.9, 1, 0); run(s, 60); return !!s.notes.ghost; },
  thaw(s) { s.loud = 1; let ok = false; for (let k = 0; k < 14 && !ok; k++) { run(s, 700); const g = s.people.gordon, p = s.people.peverell; s.shake(1, 1, 0); run(s, 30); ok = !!s.notes.shut; } return ok; },
  mail(s) { run(s, 1100); s.drop('stamp', 1, 2); const ok = run(s, 6000, () => s.flags.mail); console.log(ok && s.flags.mail[0].t); return ok; },
  notes(s) { run(s, 1100); s.talk = 1; for (const t of ['Bet and Dorrie please be friends', 'Len loves Ragna', 'Gordon is a liar', 'sorry about the shaking', 'Happy Christmas!', 'why?', 'xx', 'be careful, big snow coming']) { console.log('>>', t); s.drop('note', 0, 2.5, t); run(s, 200, () => s.objects[s.objects.length - 1].read); run(s, 40); } return true; },
  steal(s) { let ok; for (let k = 0; k < 10 && !ok; k++) { s.drop(['ring', 'button', 'key', 'googly', 'die', 'soldier', 'teaspoon'][k % 7] || 'button', k % 5 - 2, 2); ok = run(s, 1440, () => s.chron.some(e => /In the night/.test(e.txt))); } return ok; },
};
for (const k in T) if (!only || only.split(',').includes(k)) { console.log('=====', k); try { console.log(T[k](mk()) ? 'OK  ' : 'FAIL', k); } catch (e) { console.log('CRASH', k, e.stack.slice(0, 600)); } }
