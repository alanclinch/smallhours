// Runs the long stories in tales.js: one at a time, a chapter whenever the people in it are free, and never past the
// point where you have been asked something unless you have been sitting there and not answering.
import { TALES, TALE } from './tales.js';
import { SPOTS, B } from './world.js';
import { THINGS } from './things.js';
import { cap } from './sim.js';

THINGS.tank = { the: 'the fishbowl', a: 'a trifle bowl with somebody in it', tags: [], ideas: [] };
THINGS.statue = { the: 'the statue', a: 'the mayor, asleep, in wood', tags: [], ideas: [] };
THINGS.arch = { the: 'the arch', a: 'an arch, with everything on it that they could find', tags: [], ideas: [] };

const PATIENCE = 2600; // village minutes, with you there, before they give up on an answer
export const serial = {
  get tale() { return this.flags.tale || null; },
  taleChap(S = this.tale, at = S) { const D = S && TALE[S.id]; return D ? (at.br ? D.ends[at.br] : D.chapters)[at.i] : null; },
  taleVal(x, S = this.tale) { return typeof x === 'function' ? x(S.v, this) : x; },
  taleTitle(id) { return TALE[id] ? TALE[id].title : ''; },
  startTale(id) {
    const D = TALE[id]; this.flags.tale = { id, i: 0, br: null, st: 'wait', t: this.abs, v: D.init ? D.init(this) : {}, log: [], open: 0, key: 'tale:' + id + Math.floor(this.abs) }; this.emit('tale', { id, title: D.title, st: 'start' });
  },
  nextTale() {
    const done = this.flags.tales || []; const can = TALES.filter(D => (D.again || !done.some(d => d.id === D.id)) && (!D.when || D.when(this)) && D.cast.every(i => !this.people[i].hidden)); if (!can.length) return null;
    const special = can.find(D => D.when), first = can.filter(D => D.first); return (special || this.pick(first.length && done.length < 2 ? first : can)).id;
  },
  taleTick() {
    if (this.flags.idaCalled && this.people.ida.hidden) return; let S = this.tale;
    if (!S) { if (this.abs > (this.flags.taleNext ?? 60)) { const id = this.nextTale(); if (id) this.startTale(id); else this.flags.taleNext = this.abs + 1440; } return; }
    const C = this.taleChap(S); if (!C) return this.taleEnd(); const h = this.hour;
    if (this.trip && ([...TALE[S.id].cast, S.v.a, S.v.b, S.v.who].includes(this.trip.w) || (C.ask && this.trip.w === 'tam'))) return; // it keeps, until they're home
    if (S.st === 'wait') {
      if (this.abs - S.t < C.after || h < C.h[0] || h >= C.h[1] || this.meeting || (this.lastUpset && this.abs - this.lastUpset < 60)) return;
      S.t0 = this.abs; if (C.start) C.start(this); if (C.ask) { S.st = 'ask'; S.open = 0; S.m = { br: S.br, i: S.i }; this.taleSay(C); this.emit('tale', { id: S.id, title: TALE[S.id].title, st: 'ask' }); return; } S.st = 'play';
    }
    if (S.st === 'ask') { if (!this.fast) { S.wait = (S.wait || 0) + 5; if (this.question && this.question.id === S.key) S.asked = 1; if (S.asked) S.open += 5; } if (S.open > PATIENCE || S.wait > PATIENCE * 3) this.taleAnswer('none'); return; }
    if (this.abs - S.t0 > 1000 || !(C.scene || C.beat)) return this.taleDone(S.key + S.br + S.i); // they never found each other, so it happened where nobody saw
    const p = this.people[this.taleVal((C.scene || C.beat)[0])]; if (p.asleep || p.chat || p.tum || p.inwater || (p.act && (p.act.name === 'goal:tale' || p.act.prio > 95))) return;
    p.goals = p.goals.filter(g => g.k !== 'tale'); p.goals.push({ k: 'tale', who: C.scene ? this.taleVal(C.scene[1]) : undefined, w: 90, t: this.abs }); if (p.act && p.act.prio < 80 && !this.meeting) this.redo(p);
  },
  taleGoal(p) { // what the person starting this chapter goes off to do
    const S = this.tale, C = S && S.st === 'play' && this.taleChap(S); if (!C) return null; const key = S.key + S.br + S.i;
    if (C.scene) { const q = this.people[this.taleVal(C.scene[1])]; if (this.taleVal(C.scene[0]) !== p.id || q.asleep) return null; return ['looking for ' + q.c.short, () => this.talkTo(p, q, 'tale')]; }
    return this.taleVal(C.beat[0]) === p.id ? [C.beat[3], () => this.taleBeat(p, C, key)] : null;
  },
  taleLines(a, b) {
    const S = this.tale, C = S && S.st === 'play' && this.taleChap(S); if (!C || !C.scene) return null; const l = this.taleVal(C.scene[2]).map((text, i) => ({ who: i % 2 ? b.id : a.id, text })), key = S.key + S.br + S.i; l[l.length - 1].fx = () => this.taleDone(key); return l;
  },
  * taleBeat(p, C, key) {
    const [, at, anim, label, mins, say, carry] = C.beat; if (carry) p.carry = carry; const act = p.act; act.off = () => { p.carry = null; p.atEdge = false; };
    if (at.startsWith('in:')) yield* this.inn(p, at.slice(3)); else if (at.startsWith('at:')) { const d = B[at.slice(3)].door; yield* this.to(p, d.x + .3, d.z + .2); } else yield* this.spot(p, at, at === 'icehole' ? .15 : .5);
    if (at === 'edge') { p.a = Math.atan2(SPOTS.edge.x, SPOTS.edge.z); p.atEdge = true; }
    yield { wait: mins * .4, anim, label }; if (say) this.say(p, say, 5); yield { wait: mins * .6, anim, label }; this.taleDone(key);
  },
  taleSay(C) { // onto the record, and round the village
    const S = this.tale, who = C.scene || C.beat ? this.taleVal((C.scene || C.beat)[0]) : (TALE[S.id].cast[0] || S.v.a), p = this.people[who], log = this.taleVal(C.log); if (log) { this.log(log, 4, [who]); S.log.push({ d: this.day, t: log }); }
    const g = C.gaz && this.taleVal(C.gaz), say = C.gossip && this.taleVal(C.gossip); if (g || say) { const f = this.fact('story', { a: undefined, h: g ? g[0] : '', b0: g ? g[1] : '', say: say || '', range: 3.5 }, p); if (g) this.learn(this.people.nesta, f, null); }
    if (C.next) S.next = this.taleVal(C.next);
  },
  taleDone(key) {
    const S = this.tale; if (!S || S.st !== 'play' || key !== S.key + S.br + S.i) return; const C = this.taleChap(S); if (C.put) this.taleput(...C.put); if (C.fx) C.fx(this, S.v); S.m = { br: S.br, i: S.i }; this.taleSay(C); if (C.end) S.end = this.taleVal(C.end);
    S.i++; S.st = 'wait'; S.t = this.abs; for (const p of this.all) p.goals = p.goals.filter(g => g.k !== 'tale' || g.live); if (!this.taleChap(S)) this.taleEnd();
  },
  taleAnswer(a, said) {
    const S = this.tale; if (!S || S.st !== 'ask') return; const k = this.taleChap(S).ask; if (said) S.v.said = said; Object.assign(S, { ans: a, br: a, i: 0, st: 'wait', t: this.abs }); if (this.question && this.question.id === S.key) { this.question = null; this.emit('question', null); }
    S.log.push({ d: this.day, you: 1, t: a === 'none' ? 'You didn\'t say.' : k.kind ? `You said that it was ${this.people[said].c.short}.` : `You said: ${a === 'yes' ? k.ya : k.na}.` });
  },
  taleEnd() {
    const S = this.tale; (this.flags.tales || (this.flags.tales = [])).push({ id: S.id, br: S.br, end: S.end, day: this.day, log: S.log.slice(-10) }); this.flags.tale = null; this.flags.taleNext = this.abs + 500 + this.rng() * 900; this.flags.taleOver = { id: S.id, br: S.br, m: S.m, t: this.abs, v: S.v }; this.emit('tale', { id: S.id, title: TALE[S.id].title, st: 'end' });
  },
  taleput(type, at, plan) {
    const b = B[at], s = b ? { x: b.door.x + Math.cos(b.rot) * .95, z: b.door.z - Math.sin(b.rot) * .95 } : { x: SPOTS[at].x + (type === 'arch' ? -3.9 : 3.5), z: SPOTS[at].z - (type === 'arch' ? .4 : 1.5) }; if (type === 'arch') this.objects = this.objects.filter(o => o.type !== 'arch');
    const o = { id: this.oid++, type, x: s.x, z: s.z, st: 'placed', fall: 0, t: this.abs, claims: [], a: 0, y: 0, fx: 'keep', plan, owner: null }; this.objects.push(o); this.snowmen = this.snowmen.filter(m => Math.hypot(m.x - o.x, m.z - o.z) > 1.3); this.snow.press(o.x, o.z, .6, .7, .1); this.emit('placed', { o });
  },
  taleQuestion() { // Tam does the asking
    const S = this.tale, C = S && S.st === 'ask' && this.taleChap(S); if (!C) return null; const k = C.ask; return { id: S.key, text: k.text, hint: k.hint, kind: k.kind, ans: [k.ya, k.na], tale: 1, yes: () => { this.taleAnswer('yes'); return k.yes; }, no: () => { this.taleAnswer('no'); return k.no; } };
  },
  taleNote(t, live) { // or you can write it down
    const S = this.tale, C = S && S.st === 'ask' && this.taleChap(S); if (!C) return null; const k = C.ask;
    if (k.kind) { if (!live.length) return null; const w = live[0], ok = w === S.v.who; this.taleAnswer(ok ? 'yes' : 'no', w); return `It says ${this.people[w].c.short}. ...${cap(this.people[w].c.short).toUpperCase()}?`; }
    const cast = [...TALE[S.id].cast, S.v.a, S.v.b]; if (live.some(i => !cast.includes(i))) return null; const no = /^\W*(no|nope|don'?t)\b/i.test(t) || (k.nr.test(t) && !/^\W*(yes|yeah|yep|aye)\b/i.test(t)), yes = !no && (/^\W*(yes|yeah|yep|aye)\b/i.test(t) || k.yr.test(t)); if (!yes && !no) return null;
    this.taleAnswer(yes ? 'yes' : 'no'); return yes ? k.yes : k.no;
  },
  taleMind(p) { // what it has them thinking, then and for ever after
    const S = this.tale || (this.flags.taleOver && this.abs - this.flags.taleOver.t < 1400 ? this.flags.taleOver : null), C = S && S.m && this.taleChap(S, S.m), l = C && C.minds && C.minds[p.id]; if (l && this.chance(.55)) return this.fresh1('tm' + S.id + p.id, l);
    const old = (this.flags.tales || []).map(d => TALE[d.id] && TALE[d.id].after[d.br] && TALE[d.id].after[d.br][p.id]).filter(Boolean).flat(); return old.length && this.chance(.14) ? this.fresh1('ta' + p.id, old) : null;
  },
  taleTalk(a, b) { const S = this.tale, C = S && S.m && this.taleChap(S, S.m); if (!C || !C.talk || this.abs - S.t > 1500) return null; const l = C.talk.filter((_, i) => !(S.said || (S.said = {}))[S.m.i + '.' + i]); if (!l.length) return null; const t = this.pick(l); S.said[S.m.i + '.' + C.talk.indexOf(t)] = 1; return t.map((text, i) => ({ who: i % 2 ? b.id : a.id, text })); },
  taleNext() { const S = this.tale; return S ? S.next || null : null; },
};
