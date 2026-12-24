// Conversation: who says what to whom, and what it does to them.
import { VOICE } from './voice.js';
import { KINDS } from './facts.js';
import { THINGS } from './things.js';
import { SCENES, THAW, COURT } from './scenes.js';
import { COLD } from './seasons.js';
import { SPARKS } from './people.js';
import { B, dist } from './world.js';
import { cap } from './sim.js';

const LINE = 6.6; // village minutes a line stays up
export const talk = {
  voice(p, key, vars = {}) { const v = VOICE[p.id][key]; return this.fill(v && v.length ? this.fresh1(p.id + key, v).replace('because I\'m ten ', `because I'm ${this.ageWord('tam')} `) : '', vars); },
  fill(t, vars) { return t.replace(/\{x\}/g, vars.x || 'you').replace(/^\w/, c => c.toUpperCase()); },
  // the bare news, as said by one person to another
  core(f, sp, li, i) {
    const K = KINDS[f.k], P = this.people, t = K.tell; let s = t[(i ?? f.id) % t.length];
    const nm = (id, obj) => { if (id === 'goose') return 'the goose'; if (!id || !P[id]) return 'somebody'; if (sp && id === sp) return obj ? 'me' : 'I'; if (li && id === li) return 'you'; return P[id].c.short; };
    const their = id => sp && id === sp ? 'my' : li && id === li ? 'your' : (P[id] ? P[id].c.their : 'its'), they = id => sp && id === sp ? 'I' : li && id === li ? 'you' : (P[id] ? P[id].c.they : 'it');
    const th = f.o && THINGS[f.o];
    s = s.replace(/\{a\.was\}/g, sp === f.a ? 'I was' : li === f.a ? 'you were' : nm(f.a) + ' was').replace(/\{a\.they\}/g, they(f.a)).replace(/\{b\.they\}/g, they(f.b)).replace(/\{atheir\}/g, their(f.a)).replace(/\{btheir\}/g, their(f.b))
      .replace(/^\{b\}/, nm(f.b)).replace(/\{a\}/g, nm(f.a)).replace(/\{b\}'s/g, sp === f.b ? 'my' : li === f.b ? 'your' : nm(f.b) + "'s").replace(/\{b\}/g, nm(f.b, 1)).replace(/\{o\}/g, th ? th.the : 'something').replace(/\{o2\}/g, th ? th.a : 'something').replace(/\{idea\}/g, f.idea || 'theirs').replace(/\{p\}/g, f.p || 'the green')
      .replace(/\{gift\}/g, f.gift || 'something').replace(/\{law\}/g, f.law || '').replace(/\{text\}/g, f.text || '').replace(/\{ans\}/g, f.ans || '').replace(/\{q\}/g, f.q || '').replace(/\{say\}/g, f.say || '');
    if (sp === f.a || li === f.a) s = s.replace(/^(I|you) and /i, m => m);
    return s + (f.extra || '');
  },
  // stories improve as they travel
  distort(f, p) {
    if (f.k.startsWith('s_') || ['ida', 'story', 'answer', 'note', 'law', 'election', 'tap'].includes(f.k) || !this.chance(p.t.embroider * .42)) return f;
    const g = { ...f, id: this.fid++, root: f.root, wrong: 1 }; const r = this.rng();
    if (r < .42 && !f.extra) g.extra = this.pick(KINDS[f.k].good < 0 ? [', and laughed', ', twice', ', in front of the goose', ', and it wasn\'t the first time', ', with a shovel', ', and then did it again slower'] : KINDS[f.k].good > 0 ? [', and cried a bit', ', and everybody clapped', ', and there was singing', ', and wouldn\'t take a penny for it'] : [', and it was GLOWING', ', and it was twice the size of the chapel', ', and it hummed', ', and it asked for me by name']);
    else if (r < .8 && f.b && f.a && f.a !== p.id) { const l = this.all.filter(q => q.id !== p.id && q.id !== f.a && q.id !== f.b); l.sort((a, b) => this.like(p.id, a.id) - this.like(p.id, b.id)); const q = KINDS[f.k].good < 0 ? l[Math.floor(this.rng() * 3)] : this.pick(l); g.a = q.id; }
    else g.p = this.pick(['the chapel yard', 'the back of the pub', 'the ice hole', 'the empty house', 'the well']);
    return g;
  },

  startChat(a, b, topic, arg) {
    if (a === b || a.chat || b.chat || a.tum || b.tum || a.asleep || b.asleep || a.hidden || b.hidden || a.inwater || b.inwater) return null;
    const lines = this.compose(a, b, topic, arg); if (!lines || !lines.length) return null;
    const c = { a: a.id, b: b.id, lines, i: -1, t: 0, topic }; a.chat = b.chat = c; const face = (p, q) => { p.a = Math.atan2(q.x - p.x, q.z - p.z); p.speed = 0; };
    face(a, b); face(b, a); a.cool['c' + b.id] = b.cool['c' + a.id] = this.abs + 90 + this.rng() * 120; this.rel(a.id, b.id).last = this.abs; this.rel(b.id, a.id).last = this.abs; return c;
  },
  chatStep(c, dt) {
    c.t -= dt; if (c.t > 0) return; c.i++; if (c.i >= c.lines.length) return this.endChat(c);
    const l = c.lines[c.i], p = this.people[l.who]; c.t = l.text ? Math.max(LINE, Math.min(13, l.text.length * .105 + 2.6)) : .5; if (l.text) this.say(p, l.text, c.t / 2.5 + .1, { chat: 1 }); p.gest = l.gest || (l.text && l.text.includes('!') ? 'big' : 'talk'); if (l.fx) l.fx();
  },
  endChat(c) {
    const a = this.people[c.a], b = this.people[c.b]; for (const p of [a, b]) if (p.chat === c) p.chat = null; if (c.i < c.lines.length) return;
    const v = (this.like(a.id, b.id) + this.like(b.id, a.id)) / 2; if (v > -20) { this.feel(a.id, b.id, 1.2, null); this.feel(b.id, a.id, 1.2, null); }
  },
  meetings2() { // people bumping into each other
    const l = this.awake.filter(p => !p.chat && !p.tum && !p.inwater && !p.ghostly);
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const p = l[i], q = l[j]; if (p.chat || q.chat || p.inside !== q.inside) continue; if (!p.inside && dist(p.x, p.z, q.x, q.z) > 1.5) continue; if ((p.cool['c' + q.id] || 0) > this.abs) continue;
      const busy = [p, q].some(r => r.act && ['meeting', 'dig', 'stamp', 'rescue', 'drowning', 'edge', 'lamps', 'snub', 'thirteen'].includes(r.act.name)); if (busy) continue; if (p.sneak || q.sneak) { if (!(p.act && p.act.name === 'nightbake') && !(q.act && q.act.name === 'nightbake')) continue; }
      const shut = p.inside && this.sealed(p.inside); if (!this.chance(shut ? .16 : p.inside ? .05 : .22 - (p.t.shy + q.t.shy) * .06)) continue;
      const [a, b] = this.chance(.5 + (p.t.nosy - q.t.nosy) * .3) ? [p, q] : [q, p]; const c = this.startChat(a, b, shut ? 'shut' : null); if (c && this.fast) { while (a.chat === c) this.chatStep(c, 99); }
    }
  },
  // What a would most like to tell b.
  bestNews(a, b) {
    let best = null, bw = .28; for (const k in a.know) {
      const q = a.know[k], f = q.f; if ((a.id === 'guest' || b.id === 'guest') && f.k === 'story') continue; if (q.told.includes(b.id) || f.a === b.id || (f.a === a.id && KINDS[f.k].good < 0)) continue; const age = (this.abs - f.t) / 1440; if (age > 3 && !f.k.startsWith('s_')) continue;
      let w = KINDS[f.k].sal * (1 - Math.min(.8, age * .3)); if (f.b === b.id) w += f.k === 's_letters' ? -1 : .25;
      if (f.k.startsWith('s_')) { if (this.day < 3) continue; if (f.a === a.id) w = this.like(a.id, b.id) > 72 ? w * .5 : 0; else w *= (a.t.nosy > .6 || a.t.honest < .5 || this.like(a.id, f.a) < -15) ? 1.1 : this.like(a.id, f.a) > 25 ? .1 : .4; if (this.like(a.id, b.id) < 5) w *= .4; if (age > 4) w *= .6; }
      if (KINDS[f.k].good < 0 && this.like(a.id, f.a) > 45) w *= .3; if (q.told.length > 4) w *= .5; w *= .55 + a.t.nosy * .6; w += (this.rng() - .5) * .2; if (w > bw) { bw = w; best = q; }
    } return best;
  },
  compose(a, b, topic, arg) {
    const L = [], A = (t, fx, gest) => { if (t) L.push({ who: a.id, text: t, fx, gest }); }, Bq = (t, fx, gest) => { if (t) L.push({ who: b.id, text: t, fx, gest }); }, x = { x: b.c.short }, xa = { x: a.c.short };
    const ab = this.like(a.id, b.id), ba = this.like(b.id, a.id), V = (p, k) => this.voice(p, k, p === a ? x : xa); const enemies = Math.min(ab, ba) < -28;
    if (topic === 'shut') return enemies ? this.thawScene(a, b) : (this.chance(.5) && SPARKS.some(s => s.includes(a.id) && s.includes(b.id))) ? this.courtScene(a, b, 14) : this.compose(a, b, null);
    if (topic === 'gift') { A(this.pick([`I brought you ${arg}.`, `This is ${arg}. It's for you. That's all.`, `I saw ${arg} and thought of you.`])); Bq(ba < -20 ? this.pick(["From YOU?", "What's wrong with it?"]) : V(b, 'thanks')); return L; }
    if (topic === 'court') return this.courtScene(a, b, 8);
    if (topic === 'plot') return this.plot(a, b);
    if (topic === 'tale') return this.taleLines(a, b);
    if (topic === 'trip') return this.tripTalk(a, b);
    if (topic === 'guestself') return this.guestLines(a, b);
    if (topic === 'guestnews') return this.guestNews(a, b);
    if (topic === 'comfort') { A(this.pick(["Budge up.", "I'm not going to ask. I'm just going to sit here.", "You looked like you could do with somebody."])); Bq(V(b, 'sad')); A(V(a, a.t.warm > .6 ? 'small' : 'pleased')); Bq(this.pick(["...Thanks.", "That did help. I don't know how.", "You're not bad, you know."]), () => { b.mood += .4; this.feel(b.id, a.id, 15, 'coming to sit with ' + b.c.them); this.fact('helped', { a: a.id, b: b.id }, a); }); return L; }
    if (topic === 'apologise') {
      A(V(a, 'sorry')); const w = this.rel(b.id, a.id), key = [a.id, b.id].sort().join('|'), tries = this.flags['sorry' + key] || 0, ok = b.t.warm * .6 + this.rng() * .6 + (ba + 60) / 160 - b.t.proud * .25 + tries * .12 > .5 + (w.why.some(y => y.t === 0 && y.d < 0) ? .42 : 0); const why = (w.why.filter(y => y.d < 0).pop() || {}).txt || 'something neither could remember';
      if (ok) Bq(V(b, 'forgive'), () => { this.feel(b.id, a.id, 34, 'saying sorry'); this.feel(a.id, b.id, 28, 'being forgiven'); this.flags['sorry' + key] = 0; for (const [p, o] of [[a, b], [b, a]]) { p.goals = p.goals.filter(g => g.who !== o.id || !['apologise', 'row', 'confront', 'prank'].includes(g.k)); p.cool['peace' + o.id] = this.abs + 2900; } if ((enemies || ba < -15) && this.abs - (this.flags['up' + key] || -9e3) > 2000) { this.flags['up' + key] = this.abs; this.fact('madeup', { a: a.id, b: b.id, why }, a); this.clearAir(a.id, b.id); this.log(`${cap(a.c.short)} and ${b.c.short} have made it up.`, 4, [a.id, b.id]); } }, 'hug');
      else Bq(V(b, 'refuse'), () => { this.flags['sorry' + key] = tries + 1; this.feel(a.id, b.id, -4, why); this.feel(b.id, a.id, 7, 'trying to apologise'); this.log(`${cap(a.c.short)} tried to apologise to ${b.c.short}. ${tries > 1 ? this.pick(['It nearly took, this time.', `That's ${['once', 'twice', 'three times', 'four times', 'five times', 'six times'][tries] || 'a great many times'} now. Everybody has started counting.`]) : this.pick(['It wasn\'t taken.', 'It was handed back.', `${cap(b.c.short)} said "Hm", and shut the door.`])}`, 2, [a.id, b.id]); }); return L;
    }
    if (topic === 'confront') {
      const f = arg; A(V(a, 'angry')); A(`${this.pick(['I know that', 'Somebody told me', 'Is it true that', 'I hear'])} ${this.core(f, a.id, b.id).replace(/^\w/, c => c === 'I' ? c : c.toLowerCase())}.`.replace(/(Is it true that .*)\.$/, '$1?')); const guilty = !f.wrong && f.a === b.id;
      if (!guilty) { Bq(this.pick(["I did WHAT?", "That wasn't me. Who told you that was me?", "I was nowhere near it. Ask anyone. Ask the goose."])); if (this.chance(.35 + a.t.warm * .4)) { const src = a.know[f.root] && a.know[f.root].from; A(src ? `${cap(this.people[src].c.short)} said.` : 'Well. I must have got it wrong.', () => { if (src) { this.feel(a.id, src, -14, 'telling a story that wasn\'t so'); this.feel(b.id, src, -20, 'spreading a story about ' + b.c.them); this.log(`It turns out that ${this.people[src].c.short} had the story wrong. ${cap(a.c.short)} and ${b.c.short} have compared notes.`, 3, [a.id, b.id, src]); } this.feel(a.id, b.id, 12, 'being innocent'); }); return L; } A("That's just what somebody who'd done it would say.", () => { this.feel(b.id, a.id, -18, 'accusing ' + b.c.them + ' of something ' + b.c.they + ' didn\'t do'); this.feel(a.id, b.id, -8, 'denying it'); this.fact('row', { a: a.id, b: b.id, why: 'something that never happened' }, a); }, 'big'); return L; }
      if (b.t.honest * .5 + b.t.warm * .4 + this.rng() * .4 > .8) { Bq(V(b, 'sorry')); if (this.chance(.3 + a.t.warm * .5)) A(V(a, 'forgive'), () => { this.feel(a.id, b.id, 18, 'owning up'); this.feel(b.id, a.id, 14, 'hearing ' + b.c.them + ' out'); this.fact('madeup', { a: b.id, b: a.id, why: this.whyOf(f) }, a); }); else A(V(a, 'refuse'), () => this.feel(b.id, a.id, -6, 'not hearing ' + b.c.them + ' out')); }
      else { Bq(V(b, 'defend')); this.rowLines(L, a, b, this.whyOf(f)); } return L;
    }
    if (topic === 'row') { A(V(a, 'angry')); Bq(V(b, 'defend')); this.rowLines(L, a, b, (this.rel(a.id, b.id).why.filter(y => y.d < 0).pop() || {}).txt || 'everything'); return L; }
    if (topic === 'gossip') { const q = arg && a.know[arg.root]; return q ? this.gossip(a, b, q) : null; }
    // nothing in particular: see what comes up
    if (enemies) { if (this.chance(.12 + a.t.temper * .15) && this.abs - (this.rel(a.id, b.id).row || -9999) > 1100) return this.compose(a, b, 'row'); if (this.chance(.5)) { A(this.pick(['Hmph.', `Oh. It's ${b.c.short}.`, 'I was just leaving.', 'Lovely weather for some people.'])); Bq(this.pick(['Hmph.', 'Likewise.', "Don't let me keep you.", '...'])); this.feel(a.id, b.id, -1, null); return L; } return null; }
    const news = this.bestNews(a, b); const hot = this.lastUpset && this.abs - this.lastUpset < 60, knock = this.lastTap && this.abs - this.lastTap < 90;
    if (knock && this.chance(.5)) { A(V(a, 'tap')); Bq(V(b, 'theory')); A(this.chance(.5) ? V(a, 'theory') : V(a, 'doubt')); return L; }
    if (hot && this.chance(.4)) { A(V(a, 'upset')); Bq(V(b, 'theory')); return L; }
    if (this.chance(.4)) { const t = this.taleTalk(a, b); if (t) return t; }
    if (news && this.chance(.72)) return this.gossip(a, b, news);
    const sc = SCENES.map((s, i) => ({ s, i })).filter(({ s, i }) => ((s[0] === a.id && s[1] === b.id) || (s[0] === b.id && s[1] === a.id)) && this.abs - ((this.flags.sc || (this.flags.sc = {}))[i] || -1e9) > 5000 && !(this.mild && s[3].some(t => COLD.test(t))));
    if (sc.length && this.chance(.6)) { const { s, i } = this.pick(sc); this.flags.sc[i] = this.abs; const pa = s[0] === a.id ? a : b, pb = pa === a ? b : a; s[3].forEach((t, k) => L.push({ who: k % 2 ? pb.id : pa.id, text: t })); L[L.length - 1].fx = () => { this.feel(a.id, b.id, 3, 'a good talk'); this.feel(b.id, a.id, 3, 'a good talk'); if (SPARKS.some(z => z.includes(a.id) && z.includes(b.id))) this.court(a.id, b.id, 5); }; return L; }
    if (SPARKS.some(s => s.includes(a.id) && s.includes(b.id)) && this.chance(.45) && VOICE[a.id].love.length) return this.courtScene(a, b, 5);
    const fx = this.objects.filter(o => o.st === 'placed'); if (fx.length && this.chance(.3)) { const o = this.pick(fx), idea = THINGS[o.type].ideas[o.idea]; if (idea && o.owner !== b.id) { A(o.owner === a.id ? idea[4] : idea[6]); Bq(this.pick([V(b, 'doubt'), V(b, 'pleased'), V(b, 'small')])); return L; } }
    if (this.mild && this.chance(.45)) { A(V(a, 'hello')); Bq(this.seaSays(b) || V(b, 'small')); if (this.chance(.5)) A(this.seaSays(a) || V(a, 'small')); return L; }
    A(V(a, 'hello')); Bq(this.chance(.35) && this.weather.kind === 'snow' ? V(b, 'snow') : V(b, this.chance(.4) ? 'hello' : 'small')); if (this.chance(.6)) A(V(a, 'small')); return L;
  },
  clearAir(a, b) { for (const [x, y] of [[a, b], [b, a]]) { const r = this.rel(x, y); r.why = r.why.filter(w => w.d > 0); } },
  whyOf(f) { return ({ snowball: 'a snowball', rudesnowman: 'a snowman', steal: f.o ? THINGS[f.o].the : 'a theft', snubbed: 'a door nobody dug', hat: 'a hat', claimed: f.o ? THINGS[f.o].the : 'a claim', s_letters: 'some letters', s_mayor: 'an election', madeup: 'nothing' })[f.k] || 'what was said'; },
  rowLines(L, a, b, why0) {
    if (why0 === 'everything') why0 = this.fresh1('petty', ['a look', 'the way that somebody said "fine"', 'who had borrowed the ladder', 'a cough, in the wrong place', 'whose turn it was to hold the door', 'a wave that wasn\'t returned', 'the last bun', 'what was meant by "interesting"', 'some footprints', 'a hat, and what was said about it', 'the correct way to stack wood', 'nothing, and they were both very clear about that']);
    const rk = 'rows' + [a.id, b.id].sort() + why0, n = this.flags[rk] = (this.flags[rk] || 0) + 1, why = n < 2 ? why0 : this.fresh1('again', [`${why0}, and which of them brought it up`, `whether it was ever really about ${why0}`, `who had been the first to stop talking about ${why0}`, `${why0}, from the beginning, with gestures`, `an apology for ${why0} that hadn't been said properly`, `${why0}, which one of them says never happened`]);
    this.rel(a.id, b.id).row = this.rel(b.id, a.id).row = this.abs;
    const push = (p, t, fx) => L.push({ who: p.id, text: t, fx, gest: 'big' }); const bits = ["And ANOTHER thing.", "That's exactly what you said about the shovel!", "Don't you point that mitten at me.", "I have been NICE to you!", "You've never liked my door!", "My mother warned me about you, and she never met you!", "Oh, here we go.", "Is that what you tell people?", "Everybody thinks so. I've asked EVERYBODY."];
    push(a, this.fresh1('rowbits', bits)); push(b, this.fresh1('rowbits', bits)); push(a, this.pick(["I'm going to walk away now, and I want you to notice.", "Good DAY.", "This isn't finished. I'm just cold.", "I've said what I've said."]), () => {
      this.feel(a.id, b.id, -13, why0); this.feel(b.id, a.id, -14, why0); a.mood -= .15; b.mood -= .2; this.fact('row', { a: a.id, b: b.id, why: why0, range: 6 }, a); this.log(`${cap(a.c.short)} and ${b.c.short} have had words, over ${why}.`, 3, [a.id, b.id]); });
  },
  gossip(a, b, q) {
    const L = [], f = this.distort(q.f, a), K = KINDS[f.k]; const sec = f.k.startsWith('s_'); q.told.push(b.id); const mine = f.a === a.id || f.b === a.id;
    let c = this.core(f, a.id, b.id, Math.floor(this.rng() * 9)); c = cap(c) + '.'; if (!mine && this.chance(.7)) L.push({ who: a.id, text: this.voice(a, 'gossip') }); L.push({ who: a.id, text: c });
    const had = b.know[f.root], put = (k, fx) => L.push({ who: b.id, text: this.voice(b, k, { x: a.c.short }), fx });
    if (had) { const h = had.f; if (h.a !== f.a || (h.extra || '') !== (f.extra || '') || h.p !== f.p) { L.push({ who: b.id, text: had.from ? this.pick(['That\'s not how I heard it.', 'I heard different.']) : 'I was THERE, and that\'s not what happened.' }); L.push({ who: b.id, text: cap(this.core(h, b.id, a.id, 0)) + '.', fx: () => { if (!had.from && f.wrong) { q.f = h; this.feel(b.id, a.id, -3, 'getting the story wrong'); } } }); } else L.push({ who: b.id, text: this.fresh1('known', ['I know. I was there.', 'I heard. Everyone\'s heard.', 'You told me that already. You told it better.', 'I know! Isn\'t it?', 'Yes, and it was me who told YOU.', 'That\'s going round, is it?', 'Old news. It\'s got snow on it.', 'I\'ve been trying not to think about it.', 'Do the bit with the hat again.']).replace('I was there', had.from ? 'I heard' : 'I was there') }); return L; }
    const la = f.a && this.people[f.a] ? this.like(b.id, f.a) : 0, trust = this.like(b.id, a.id) + a.t.honest * 40 - a.t.embroider * 30; const believe = !(f.wrong && this.chance(.3)) && (trust > -20 || this.chance(.5));
    if (!believe) { put('doubt'); if (this.chance(.4)) this.feel(b.id, a.id, -2, 'a story that didn\'t add up'); return L; }
    if (la > 50 && K.good < 0 && f.a !== a.id) { L.push({ who: b.id, text: this.pick([`I won't hear that about ${this.people[f.a].c.short}.`, `${cap(this.people[f.a].c.short)} wouldn't. And if ${this.people[f.a].c.they} did, there was a reason.`]), fx: () => { this.learn(b, f, a.id); this.feel(b.id, a.id, -5, 'running down ' + this.people[f.a].c.short); } }); return L; }
    const key = f.b === b.id && K.good < 0 ? 'shock' : sec || K.sal > .85 ? 'shock' : la < -25 && K.good < 0 ? 'pleased' : K.good > .3 ? 'pleased' : this.chance(.5) ? 'shock' : 'theory'; put(key === 'theory' && !['sky', 'tap', 'ghost', 'prints'].includes(f.k) ? 'shock' : key, () => this.learn(b, f, a.id));
    if (la < -25 && K.good < 0 && this.like(a.id, f.a) < 0 && f.a !== a.id) { L.push({ who: a.id, text: `I always said so about ${this.people[f.a].c.short}.`, fx: () => { this.feel(a.id, b.id, 5, 'a shared low opinion'); this.feel(b.id, a.id, 5, 'a shared low opinion'); } }); }
    return L;
  },
  thawScene(a, b) {
    const key = [a.id, b.id].sort().join('|'), set = THAW[key] && this.chance(.75) ? THAW[key] : THAW.any, s = this.fresh1('thaw' + key, set), L = s.map((t, i) => ({ who: i % 2 ? b.id : a.id, text: t }));
    const n = this.flags['shut' + key] = (this.flags['shut' + key] || 0) + 1; const luck = .66 + n * .12 + (a.t.warm + b.t.warm) * .18 - (a.t.temper + b.t.temper) * .14; const place = B[a.inside].name;
    if (this.chance(luck)) L[L.length - 1].fx = () => { this.feel(a.id, b.id, 44, 'being snowed in together'); this.feel(b.id, a.id, 44, 'being snowed in together'); this.fact('madeup', { a: a.id, b: b.id, why: (this.rel(a.id, b.id).why.filter(y => y.d < 0).shift() || { txt: 'nobody knows' }).txt }, a); this.clearAir(a.id, b.id); this.fact('trapped', { a: a.id, b: b.id, p: place, mood: 'sharing a blanket' }, a); this.log(`Snowed in together at ${place}, ${a.c.short} and ${b.c.short} have run out of reasons not to talk. They've made it up.`, 4, [a.id, b.id]); this.notice('shut'); };
    else { L.push({ who: a.id, text: this.pick(["No. It's no good. I'm still cross.", "I'm going to sit over there and face the wall."]), gest: 'big', fx: () => { this.feel(a.id, b.id, 6, 'being civil for an hour'); this.feel(b.id, a.id, 6, 'being civil for an hour'); this.fact('trapped', { a: a.id, b: b.id, p: place, mood: 'facing opposite walls' }, a); } }); }
    return L;
  },
  courtScene(a, b, n) { const L = []; const V = VOICE[a.id].love, W = VOICE[b.id].love; if (this.chance(.5) && V.length) { L.push({ who: a.id, text: this.voice(a, 'love') }); if (W.length) L.push({ who: b.id, text: this.voice(b, 'love') }); else L.push({ who: b.id, text: 'Oh.' }); } else this.fresh1('court', COURT)[0].forEach((t, i) => L.push({ who: i % 2 ? b.id : a.id, text: t })); L[L.length - 1].fx = () => { this.court(a.id, b.id, n + 5); this.feel(a.id, b.id, 5, 'the way ' + b.c.they + ' said it'); this.feel(b.id, a.id, 5, 'the way ' + a.c.they + ' said it'); }; return L; },
  court(a, b, n) {
    const key = [a, b].sort().join('|'); if (!SPARKS.some(s => s.slice().sort().join('|') === key) || this.couples.includes(key)) return; const k = 'love:' + key, was = this.flags[k] || 0, now = this.flags[k] = was + n, A = this.people[a], Bp = this.people[b];
    if (was < 90 && now >= 90) { this.fact('sweet', { a, b }, A); this.log(`${cap(A.c.short)} and ${Bp.c.short} stood together for some time without saying anything.`, 3, [a, b]); this.notice('sweet'); }
    if (was < 230 && now >= 230) { if (this.like(a, b) > 30 && this.like(b, a) > 30) { this.couples.push(key); this.fact('couple', { a, b }, A); this.feel(a, b, 20, 'everything'); this.feel(b, a, 20, 'everything'); this.log(`${cap(A.c.short)} and ${Bp.c.short} are walking out together.`, 4, [a, b]); this.notice('couple'); } else this.flags[k] = 180; }
  },
  plot(a, b) { const pl = this.pick([["I've had an idea.", "Is it like the last one?", "It's better. Nobody gets stuck in the last one now."], ["Who d'you think did it? The Upset?", "Someone with big hands and not much to do.", "Poor thing."], ["Museum's got a new thing.", "Is it a stick?", "It's a DIFFERENT stick."], ["You keep watch, I'll do it.", "Do what?", "You'll know when you see people running."], ["If we both shouted at the same time, would it hear?", "ONE, TWO, THREE.", "HELLOOOOO!", "...It might've been busy."]]); const L = pl.map((t, i) => ({ who: i % 2 ? b.id : a.id, text: t })); if (pl[2] === 'HELLOOOOO!') L[2].fx = () => { this.flags.shout = this.abs; }; return L; },
  // what somebody is thinking right now
  thought(p) {
    const V = k => this.voice(p, k); const why = (id, s) => { const r = this.rel(p.id, id).why.filter(y => s * y.d > 0).pop(); return r && r.txt; };
    if (p.inwater) return 'Cold. Cold cold cold cold cold.'; if (p.tum) return this.pick(['Not now.', 'Which way is up?', 'I left the stove on.']);
    const rd = this.riddleSay(p) || this.favSay(p); if (rd) return rd;
    if (p.asleep) return this.dream(p);
    const tm = !p.asleep && this.taleMind(p); if (tm) return tm;
    const sec = { nightbake: 's_bread', forge: 's_letters', attic: 's_globe', edge: 's_edge', thirteen: 's_bell', leave: 's_love', pray: 's_faith' }[p.act && p.act.name]; if (sec) { this.notice(sec); return V('secret'); }
    if (p.id === 'gordon' && this.chance(.1)) { this.notice('s_mayor'); return V('secret'); }
    if (p.id === 'wilf' && this.people.ida.hidden && this.chance(.12)) { this.notice('ida_wilf'); return V('secret'); }
    if (p.id === 'tam' && this.people.ida.hidden && this.chance(.1)) { this.notice('ida_tam'); return V('secret'); }
    if (p.inside && this.sealed(p.inside)) { const w = this.all.filter(q => q !== p && q.inside === p.inside); if (w.length) { const e = w.sort((x, y) => this.like(p.id, x.id) - this.like(p.id, y.id))[0]; return this.like(p.id, e.id) < -25 ? `Of all the people to be snowed in with. ${cap(e.c.short)}.` : `Snowed in with ${this.names(w)}. It could be worse. It could be Gordon.`.replace(p.id === 'gordon' || w.some(q => q.id === 'gordon') ? ' It could be worse. It could be Gordon.' : '~', ''); } return 'Snowed in. Somebody will come. Somebody usually comes.'; }
    const opts = []; const add = (w, f) => opts.push([w * (.6 + this.rng() * .8), f]);
    if (p.act && p.act.name.startsWith('goal:')) { const k = p.act.name.slice(5); const t = { confront: 'I know what I\'m going to say. I\'ve been saying it to the wall.', apologise: 'Just say sorry. It\'s one word. It\'s a very big word.', row: 'I\'ve thought of eleven things to say, and they\'re all true.', gift: 'I hope it\'s the right thing. It\'s wrapped now. It\'ll have to be.', steal: 'If anyone asks, I\'m sleepwalking.', prank: 'This is beneath me. I\'m going to do it very well.', inspect: 'What in the world IS that?', snowball: 'Pack it tight. Aim for the hat.', hat: 'This hat smells of somebody else\'s opinions.', court: 'I\'ll just say hello. People say hello. It\'s legal.', comfort: 'I don\'t need to say anything clever. I only need to be there.', fetch: 'If I don\'t have it, somebody silly will.' }[k]; if (t) add(3, () => t); }
    if (p.hat && p.hat !== p.id) add(1.6, () => `I'm in ${this.people[p.hat].c.short}'s hat. I keep having ${this.people[p.hat].c.their} ideas.`);
    if (p.energy < .2) add(1.5, () => V('tired')); if (p.food < .3) add(1.4, () => V('hungry')); if (p.mood < -.2) add(1.8, () => V('sad')); if (p.mood > .4) add(1.3, () => V('happy')); if (p.ill > .1) add(2, () => 'My nose has stopped being on my side.');
    if (this.mild) add(2.2, () => this.seaSays(p) || V('thought'));
    if (this.bedtime(p) && p.energy > .8) add(2, () => 'I\'m sure I\'ve only just got up. The clock and I have fallen out.');
    const rels = Object.keys(p.rel).filter(i => !this.people[i].hidden); const low = rels.filter(i => p.rel[i].v < -25), hi = rels.filter(i => p.rel[i].v > 50);
    if (low.length) add(1.1, () => { const i = this.pick(low), w = why(i, -1); return w ? `I haven't forgotten ${w}. ${cap(this.people[i].c.short)} might have. I haven't.` : `${cap(this.people[i].c.short)}. Hmph.`; }); if (hi.length) add(.8, () => { const i = this.pick(hi), w = why(i, 1); return w ? `${cap(this.people[i].c.short)}'s all right, you know. It's ${w}.`.replace("It's she", 'She').replace("It's he ", 'He ') : `I hope ${this.people[i].c.short}'s keeping warm.`; });
    const news = Object.values(p.know).filter(q => this.abs - q.at < 500 && KINDS[q.f.k].sal > .6 && q.f.a !== p.id).pop(); if (news) add(1.2, () => `${this.pick(['I can\'t stop thinking about it.', 'Who else knows, I wonder?', 'Well, well.'])} ${cap(this.core(news.f, p.id, null, 0))}.`);
    if (this.lastTap && this.abs - this.lastTap < 200) add(2, () => V('theory')); if (p.shaken && this.abs - p.shaken < 200) add(1.2, () => V('upset'));
    if (p.id === 'peverell' && this.you.sessions.length) add(1.2, () => this.chartLine());
    add(1.3, () => { const t = V('thought'); this.clue(p, t); return t; }); opts.sort((x, y) => y[0] - x[0]); return opts[0][1]();
  },
  clue(p, t) { if (!this.people.ida.hidden) return; const m = { len: /thirteen|empty house/, philpott: /[Tt]hirteen/, nesta: /Dear Ida/, peverell: /I\.N\.|thirteen beds/, bet: /thirteen stools|handwriting|miss somebody/, wilf: /empty house/, halasz: /no name on it/, joss: /N, O/, ragna: /empty house/ }[p.id]; if (m && m.test(t)) this.notice('ida_' + p.id); },
  dream(p) {
    const all = ['Dreaming about a very large bun.', 'Dreaming that the snow is falling up. It has the wrong idea about dreams.', `Dreaming that ${this.pick(this.all.filter(q => q !== p)).c.short} is a tree.`, 'Not dreaming. Making a small noise like a kettle.', 'Dreaming about a face the size of the sky. It looks tired.', 'Dreaming about being late for something, in someone else\'s boots.', 'Dreaming of a room, and a table, and on the table a small round light.'];
    const own = { gordon: 'Dreaming of an election. He is losing to a hat.', philpott: 'Dreaming of a glove, coming down through the roof, ever so gently.', len: 'Dreaming about daylight. It is a bit loud.', ragna: 'Dreaming about pears.', halasz: 'Dreaming of a tram. The conductor has no face, but a kind voice, and says: end of the line.', nesta: 'Dreaming that there is a letter for her.', joss: 'Dreaming of something on the line, and it\'s a hand, and it\'s holding on.', peverell: 'Dreaming in graph paper.', bet: 'Dreaming about a stool with somebody on it.', wilf: 'Dreaming that he\'s holding somebody\'s hand. He is, a bit.', tam: 'Dreaming about falling. Loving it.', dorrie: 'Dreaming that she can smell the bread.', ida: 'Dreaming, for the first time in nine years.' }[p.id]; return this.chance(.45) ? own : this.pick(all);
  },
};
