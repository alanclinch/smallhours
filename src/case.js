// The question that a new village starts you off with: who is the thirteenth bell for?
// Older villages never had it put to them like that, and are left alone. This only decides who has something to say, and when.
import { VOICE } from './voice.js';
import { B, SPOTS } from './world.js';

export const HOLD = { len: /thirteen|empty house/, philpott: /[Tt]hirteen/, nesta: /Dear Ida/, peverell: /I\.N\.|thirteen beds/, bet: /thirteen stools|handwriting|miss somebody/, wilf: /empty house/, halasz: /no name on it/, joss: /N, O/, ragna: /empty house/, tam: /empty house/ };
const ORDER = ['wilf', 'philpott', 'bet', 'peverell', 'len', 'ragna', 'nesta', 'halasz', 'tam', 'joss'];
export const riddle = {
  get riddle() { return this.flags.case || null; },
  riddleStart() { this.flags.case = { t: this.abs, day: this.day, marks: ORDER.slice(0, 3), left: 3 }; },
  get marks() { const C = this.riddle; return C && this.people.ida.hidden ? C.marks.filter(i => !this.people[i].hidden && !this.notes['ida_' + i]) : []; }, // who has a question mark over them
  get pieces() { return ORDER.filter(i => this.notes['ida_' + i]).length; },
  kiteDown() { // the first thing you ever did for them
    if (this.flags.kite !== 'tree') return; this.flags.kite = 'down'; this.flags.kiteAt = this.abs; this.log('The sky gave the big tree a good shake, and Wilf\'s kite came out of it.', 3, ['wilf', 'tam'], SPOTS.tree); this.emit('kite');
  },
  riddleTick() {
    if (this.flags.kite === 'down' && this.abs - this.flags.kiteAt > 40) this.flags.kite = 'fly'; if (this.flags.kite === 'tree' && this.weather.kind === 'blizzard') this.kiteDown();
    // one more of them, every morning
    const C = this.riddle; if (this.flags.walked && this.day > this.flags.walked.day && this.hour > 16) delete this.flags.walked; if (!C || C.day === this.day || this.hour < 7) return; C.day = this.day; if (this.marks.length > 2) return; const q = ORDER.find(i => !C.marks.includes(i) && !this.notes['ida_' + i] && !this.people[i].hidden); if (q) { C.marks.push(q); this.emit('riddle'); }
  },
  riddleSay(p) { // what they've been keeping to themselves
    if (!this.marks.includes(p.id)) return null; const l = [...VOICE[p.id].thought, ...(VOICE[p.id].secret || [])].filter(t => HOLD[p.id].test(t)); const t = l[0]; if (!t) return null; this.notice('ida_' + p.id); this.emit('riddle'); return t;
  },
  prints() { // out of the empty house, across the snow, and no further
    const a = B.empty.door, b = SPOTS.green, n = 26, out = []; for (let i = 0; i < n; i++) { const k = i / n * .82, s = i % 2 ? .1 : -.1, dx = b.x + 1.6 - a.x, dz = b.z + .9 - a.z, l = Math.hypot(dx, dz); out.push([a.x + dx * k - dz / l * s, a.z + dz * k + dx / l * s]); } this.flags.walked = { n: 0, at: out.map(p => p.map(v => +v.toFixed(2))), a: Math.atan2(b.x + 1.6 - a.x, b.z + .9 - a.z), day: this.day }; return out;
  },
};
