// Going to stay in somebody else's globe. There's no post office for this: a person travels inside the link itself,
// and comes home the same way. Nothing is stored anywhere but in the two villages.
import { CAST, TWELVE } from './people.js';
import { VOICE } from './voice.js';
import { GIFTS, KINDS } from './facts.js';
import { THINGS } from './things.js';
import { GUESTS, SOUVENIRS, TOLD, REPLY } from './guests.js';
import { B, SPOTS } from './world.js';
import { cap } from './sim.js';

for (const k in SOUVENIRS) THINGS['sou_' + k] = { the: SOUVENIRS[k][0], a: 'something from somewhere else', tags: [], ideas: [] };
const EDGE = SPOTS.edge, STAY = 760, LONG = 2200, HOME = 4 * 86400e3; // village minutes, village minutes, real time
const COATS = { '#b5533c': '#5f7fa8', '#3f4a63': '#7a5a3a' };
// ---- the link ------------------------------------------------------------------------
const TELL = ['row', 'snowball', 'gift', 'dugout', 'madeup', 'goose', 'fell', 'rudesnowman', 'snowman', 'rescued', 'drowned', 'sweet', 'helped', 'hat'];
export const VISITING = true;
export const clean = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const num = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v) || 0)), who = i => TWELVE.includes(i) ? i : null;
export const pack = o => { const u = new TextEncoder().encode(JSON.stringify(o)); let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export function unpack(t) { // from a stranger, as far as this knows: only what is expected gets through
  try {
    const m = /(?:^|#|&)v=([\w-]{20,2400})/.exec(String(t).trim()); if (!m) return null; const s = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), o = JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0))));
    if (!o || o.v !== 1 || !who(o.w) || !/^[a-z0-9]{6,12}$/.test(o.t)) return null; const r = { k: o.k === 'r' ? 'r' : 'o', t: o.t, w: o.w, from: clean(o.f, 20), note: clean(o.n, 60) };
    if (r.k === 'o') r.news = (Array.isArray(o.g) ? o.g : []).slice(0, 4).filter(f => Array.isArray(f) && TELL.includes(f[0])).map(f => ({ k: f[0], a: who(f[1]), b: who(f[2]), i: num(f[3], 0, 20) })).filter(f => f.a);
    else Object.assign(r, { h: /^[a-z0-9]{4,12}$/.test(o.h) ? o.h : 'x', s: num(o.s, 0, 99), kn: num(o.kn, 0, 99), m: o.m === 'goose' ? 'goose' : who(o.m), fr: who(o.fr), en: who(o.en), l: num(o.l, 0, 9), d: num(o.d, 0, 99) }); return r;
  } catch (e) { return null; }
}
const place = f => f ? `${f}${/s$/i.test(f) ? '\'' : '\'s'} globe` : 'another globe';
export const placeOf = place;
export const dress = (base, from) => { // the same person, from somewhere else: same face, different scarf
  const c = CAST[base]; Object.keys(CAST.guest).forEach(k => delete CAST.guest[k]);
  Object.assign(CAST.guest, c, { short: 'the other ' + c.short.replace(/^the /, ''), home: 'pub', work: null, hidden: 1, base, line: `${c.name.split(' ')[0] === 'Canon' || c.name.startsWith('Dr') ? 'Yes, another one' : 'Another one'}. Visiting from ${place(from)}.`, look: { ...c.look, scarf: c.look.scarf === '#7fb0c8' ? '#e0a93b' : '#7fb0c8', coat: COATS[c.look.coat] || c.look.coat, trim: '#dfe9ee' } });
  VOICE.guest = VOICE[base]; GIFTS.guest = GIFTS[base];
};

export const visits = {
  get trips() { return this.flags.trips || (this.flags.trips = []); },
  get trip() { return this.trips.find(t => t.st === 'off' || t.st === 'gone') || null; }, // somebody of ours who is out
  get guest() { return this.flags.guest || null; },
  mayGo(id) { const p = this.people[id]; return TWELVE.includes(id) && !p.hidden && !this.trip && !(this.fav && this.fav.st === 'on' && (this.favDef.who === id || (this.fav.id === 'hide' && p.c.kid) || [this.fav.v.a, this.fav.v.bi].includes(id))); }, // not in the middle of something

  // ---- ours, going ----------------------------------------------------------------------
  sendOff(id, from, note) {
    if (!this.mayGo(id)) return null; const p = this.people[id], news = [];
    for (const q of Object.values(p.know).sort((a, b) => b.at - a.at)) { const f = q.f; if (news.length < 3 && TELL.includes(f.k) && f.t >= 0 && TWELVE.includes(f.a) && f.a !== id && (!f.b || TWELVE.includes(f.b)) && f.b !== id && !news.some(n => n[0] === f.k)) news.push([f.k, f.a, f.b || 0, f.id % 20]); }
    const t = { id: Array.from({ length: 8 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join(''), w: id, st: 'off', at: Date.now(), t: this.abs, day: this.day, note: clean(note, 60), log: [], got: [] };
    t.link = pack({ v: 1, k: 'o', t: t.id, w: id, f: clean(from, 20), n: t.note, g: news }); this.trips.push(t); if (this.trips.length > 14) this.trips.shift();
    p.goals = []; if (p.chat) this.endChat(p.chat); p.tum = null; p.inwater = false; this.start(p, 'offout', 'off to stay with somebody', this.goOff(p, t), 200); this.say(p, this.pick(['Right. Coat. Bag. Other coat.', 'I\'m going to see if there\'s a me there.', 'Don\'t touch my things.', 'I\'ll bring you all something. Not you, Gordon.'].slice(0, id === 'gordon' ? 3 : 4)), 5);
    this.log(`${cap(p.c.short)} has packed a bag and is going to stay in somebody else's globe.`, 4, [id]); this.fact('story', { h: `${p.c.short.replace(/^the /, '').toUpperCase()} GOES ABROAD`, b0: `${p.c.name} has gone to stay in another globe. This newspaper didn't know that there was one, and has asked ${p.c.them} to write.`, say: `${p.c.short}'s gone off to stay in ANOTHER GLOBE. There's more than one`, range: 9 }, p); return t;
  },
  * goOff(p, t) { p.carry = 'bag'; p.act.off = () => { p.carry = null; if (t.st === 'off') t.off = this.abs; }; yield { wait: 6, anim: 'look', label: 'packing' }; yield* this.to(p, EDGE.x, EDGE.z - .2); p.a = Math.atan2(EDGE.x, EDGE.z); this.say(p, 'Well. Here goes.', 4); yield { wait: 9, anim: 'touch', label: 'at the edge of the world, with a bag' }; this.leaveBy(p, t); },
  leaveBy(p, t) { if (p.chat) this.endChat(p.chat); this.hatHome(p); t.st = 'gone'; t.gone = this.abs; this.put(p, false); this.emit('through', { x: EDGE.x, z: EDGE.z, p }); },
  hatHome(p) { if (p.hat !== p.id) { const q = Object.values(this.people).find(q => q !== p && q.hat === p.id); if (q) q.hat = p.hat === q.id ? q.id : p.hat; p.hat = p.id; } },
  put(p, here) { // in the village, or not
    if (p.act) this.stop(p); p.hidden = !here; p.gone = !here; p.asleep = !here; p.chat = null; p.tum = null; p.carry = null; p.say = null; p.inwater = false; p.inside = null; p.goals = []; p.blown = null; p.x = here ? EDGE.x : 0; p.z = here ? EDGE.z - .3 : 40; p.a = Math.PI; this._all = null;
    if (!here) { for (const q of Object.values(this.people)) q.goals = q.goals.filter(g => g.who !== p.id || g.k === 'tale'); if (this.goose.who === p.id) { this.goose.who = null; this.goose.st = 'idle'; this.goose.t = 5; } for (const o of this.objects) if (o.by === p.id && o.st === 'moving') { o.st = 'lying'; o.by = null; } }
    else { p.energy = Math.max(p.energy, .75); p.food = .6; p.warm = .8; p.ill = 0; p.company = .6; }
  },

  // ---- ours, coming home -------------------------------------------------------------------
  comeHome(r) { // r: what the link says, or nothing if nobody ever sent them back
    const t = r ? this.trips.find(t => t.id === r.t) : this.trip; if (!t) return 'stranger'; if (r && t.got.includes(r.h)) return 'again'; const p = this.people[t.w], C = p.c, G = GUESTS[t.w], g = place(r && r.from), back = t.st !== 'home'; if (r) t.got.push(r.h);
    const fill = (s, v = {}) => s.replace(/\{g\}/g, g).replace(/\{n\}/g, v.n).replace(/\{m\}/g, v.m), nm = i => i === 'goose' ? 'the goose' : this.people[i].c.short, told = [];
    if (r) {
      told.push(...G.home); const times = ['Not once', 'Once', 'Twice', 'Three times']; if (r.s) told.push(fill(this.pick(TOLD.shaken), { n: times[r.s] || r.s + ' times' })); else told.push(TOLD.calm[0]); if (r.kn) told.push(TOLD.tapped[0]);
      if (r.m && r.m !== this.mayor) told.push(fill(TOLD.mayor[0], { m: r.m === t.w ? 'me' : nm(r.m) })); if (r.fr && r.fr !== t.w) told.push(fill(TOLD.friend[0], { m: nm(r.fr) })); if (r.en && r.en !== t.w && r.en !== r.fr) told.push(fill(TOLD.foe[0], { m: nm(r.en) })); if (r.l > this.couples.length) told.push(TOLD.love[0]);
      if (r.fr && r.fr !== t.w) { this.feel(t.w, r.fr, 16, 'having met the other one'); this.feel(r.fr, t.w, 8, 'being looked at differently'); } if (r.en && r.en !== t.w) this.feel(t.w, r.en, 7, 'the other one being worse');
    } else told.push('I waited by the road for a while. Nobody came to open the other end.', 'It wasn\'t wasted. I\'ve never sat still for that long. You can hear the snow.');
    if (back) { if (t.st === 'off') { p.gone = false; } this.put(p, true); p.mood = Math.min(1, p.mood + .4); t.st = 'home'; t.back = this.abs; this.emit('through', { x: EDGE.x, z: EDGE.z, p }); this.say(p, r ? this.pick(['I\'m back! Who moved the village?', 'Home. It\'s smaller. No. It\'s the same.', 'Put the kettle on. I\'ve got SO much to tell you.']) : 'It\'s only me. I got as far as the road.', 6); }
    t.told = (t.told || []).concat(told).slice(0, 14); t.where = r ? r.from : null; if (r && r.note) t.reply = { by: r.from, t: r.note };
    if (r) { this.souvenir(t, G.sou, g); this.log(back ? `${cap(C.short)} is home from ${g}, with a bag that's heavier than it was.` : `Something else has come from ${g}, addressed to ${C.short}.`, 4, [t.w]); this.fact('story', { h: `${C.short.replace(/^the /, '').toUpperCase()}: 'THERE ARE TWO OF EVERYTHING'`, b0: `${C.name} is back from ${g}. "${told[0]}" ${cap(C.they)} has brought a souvenir, and would like it admired.`, say: `${C.short}'s been to ${g}, and there are two of EVERYBODY`, range: 9 }, p); this.notice('abroad'); }
    else this.log(`${cap(C.short)} is home again. ${cap(C.they)} got as far as the road, and nobody opened the other end.`, 3, [t.w]);
    p.stories = told.slice(0, 5); p.goals.push({ k: 'trip', w: 88, t: this.abs }); this.emit('visit', { st: 'home', t, r }); return back ? 'home' : 'more';
  },
  souvenir(t, k, g) {
    const b = B[CAST[t.w].home], side = b.rot + 1.571, n = this.objects.filter(o => o.type.startsWith('sou_')).length; if (n > 7) { const i = this.objects.findIndex(o => o.type.startsWith('sou_')); this.objects.splice(i, 1); }
    let x = b.door.x + Math.sin(side) * .95, z = b.door.z + Math.cos(side) * .95; for (let i = 0; i < 9 && this.objects.some(o => o.st === 'placed' && Math.hypot(o.x - x, o.z - z) < .75); i++) { x += Math.sin(b.rot) * .4 + Math.sin(side) * .25; z += Math.cos(b.rot) * .4 + Math.cos(side) * .25; }
    const o = { id: this.oid++, type: 'sou_' + k, x, z, st: 'placed', fall: 0, t: this.abs, claims: [], a: 0, y: 0, fx: 'keep', plan: SOUVENIRS[k][0], owner: null, card: [cap(SOUVENIRS[k][0]), SOUVENIRS[k][1].replace('{g}', g)] }; this.objects.push(o); this.snow.press(x, z, .4, .5, .1); this.emit('placed', { o });
  },
  tripTalk(a, b) { const t = a.stories && a.stories.shift(); if (!t) return null; const L = [{ who: a.id, text: t }]; L.push({ who: b.id, text: this.fresh1('trr', ['Were there really two of everybody?', 'Did you meet me? What was I like?', 'And you came BACK?', 'Is it bigger than ours?', 'Go on.', 'Did they have a goose?', 'I\'d have been sick.']) }); if (L[1].text.startsWith('Did they have')) L.push({ who: a.id, text: 'They had the same goose. I\'d swear it. It knew me.' }); if (L[1].text.startsWith('Did you meet me')) L.push({ who: a.id, text: this.like(a.id, b.id) > 10 ? 'You were lovely. You were just the same.' : 'You were very polite. I was surprised.' }); L[L.length - 1].fx = () => { this.feel(b.id, a.id, 4, 'a good story'); b.mood += .08; }; return L; },

  // ---- somebody else's, coming here ----------------------------------------------------------
  welcome(o) {
    const F = this.flags; if (this.trips.some(t => t.id === o.t)) return 'mine'; const seen = F.met || (F.met = []); if (seen.includes(o.t)) return 'seen'; seen.push(o.t); if (seen.length > 40) seen.shift();
    if (this.guest) { (F.waiting || (F.waiting = [])).push(o); if (F.waiting.length > 5) F.waiting.shift(); return 'wait'; } this.guestIn(o); return 'in';
  },
  guestIn(o) {
    dress(o.w, o.from); this.flags.guest = { t: o.t, w: o.w, from: o.from, note: o.note, news: o.news, at: this.abs, day: this.day, s0: this.you.shakes, k0: this.you.taps, st: 0 }; const p = this.people.guest = this.makePerson('guest'); this.put(p, true); p.energy = .95; p.hat = 'guest';
    for (const q of Object.values(this.people)) delete q.rel.guest; for (const i of TWELVE) this.rel('guest', i).v = 6; this.emit('guest', { st: 'in' }); this.emit('through', { x: EDGE.x, z: EDGE.z, p });
    const c = CAST[o.w]; this.log(`${c.name} has walked in from the edge of the world, with a bag, from ${place(o.from)}. ${this.people[o.w].gone ? `It isn't the one that you sent out.` : `There's already a ${c.short.replace(/^the /, '')} here.`}`, 4, ['guest']); this.say(p, GUESTS[o.w].hi, 7); this.notice('visitor');
    this.fact('story', { h: `ANOTHER ${c.short.replace(/^the /, '').toUpperCase()}`, b0: `${c.name} walked into the village yesterday from the direction of nowhere. This came as a surprise to everybody, and most of all to ${c.name}.`, say: `there's another ${c.short.replace(/^the /, '')}. From ANOTHER GLOBE`, range: 12 }, p);
    for (const q of this.awake) if (q !== p && !q.chat && !q.tum && this.chance(.4)) this.say(q, this.fresh1('gin', ['Who\'s THAT?', 'Is there two of them now?', 'I haven\'t had a drop.', 'They came out of the EDGE.', 'Somebody count us.']), 4);
  },
  guestDo(p) { // what a visitor has come to do, one thing after another
    const G = this.guest; if (!G) return null; const D = GUESTS[G.w], age = this.abs - G.at, me = this.people[G.w], h = this.hour, next = () => { G.st++; };
    if (age > LONG || G.bye) return ['on the way home', () => this.guestBye(p)];
    if (G.st === 0) return ['reading out a message', () => this.guestNote(p, next)];
    if (G.st === 1) { if (me.hidden || age > 600) next(); else return me.asleep || me.chat ? null : [`off to meet ${me.c.short}`, () => this.guestMeet(p, me, next)]; }
    if (G.st === 2) { const q = this.guestEar(p, 0); return q && age > 50 ? ['off to tell somebody something', () => this.guestTell(p, q, next)] : (age > 420 && next(), null); }
    if (G.st === 3) return age > 130 && h > 7.5 && h < 21.5 ? [D.do[2], () => this.guestTurn(p, D, next)] : null;
    if (G.st === 4) { const q = this.guestEar(p, 1); return q && age > 320 ? ['off to tell somebody something', () => this.guestTell(p, q, next)] : (age > 620 && next(), null); }
    return age > STAY && h > 7 && h < 22 ? ['on the way home', () => this.guestBye(p)] : null;
  },
  guestEar(p, i) { const f = this.guest.news[i]; if (!f) return null; const l = [f.a, f.b].filter(Boolean).map(i => this.people[i]).filter(q => !q.hidden && !q.asleep && !q.chat && !q.tum); return l[0] || this.awake.find(q => q !== p && !q.chat && !q.tum) || null; },
  * guestNote(p, next) { yield { wait: 9, anim: 'look', label: 'looking round' }; yield* this.spot(p, 'green', .8); const G = this.guest; if (!G) return; if (G.note) { this.say(p, 'I was asked to say this. Ahem.', 4); yield { wait: 9, anim: 'read', label: 'reading out a message' }; this.say(p, `"${G.note}"`, 8); this.log(`The visitor has read out a message from ${G.from || 'home'}: "${G.note}"`, 3, ['guest']); yield { wait: 18, anim: 'read' }; } next(); },
  * guestMeet(p, q, next) { if (yield* this.talkTo(p, q, 'guestself')) next(); else yield { wait: 10, anim: 'look' }; },
  * guestTell(p, q, next) { if (yield* this.talkTo(p, q, 'guestnews')) next(); else yield { wait: 10, anim: 'look' }; },
  * guestTurn(p, D, next) {
    const [at, anim, label, mins, say] = D.do; p.carry = { chop: 'axe', fish: 'rod', raise: 'pole' }[anim] || null; p.act.off = () => { p.carry = null; }; if (at.startsWith('in:')) yield* this.inn(p, at.slice(3)); else if (at.startsWith('at:')) { const d = B[at.slice(3)].door; yield* this.to(p, d.x + .3, d.z + .3); } else yield* this.spot(p, at, at === 'icehole' ? .15 : .5); if (at === 'edge') p.a = Math.atan2(EDGE.x, EDGE.z);
    yield { wait: mins * .4, anim, label }; this.say(p, say, 6); yield { wait: mins * .6, anim, label }; if (!this.guest) return; const me = this.people[this.guest.w]; if (!me.hidden) this.log(D.log, 4, ['guest']); else this.log(`The visitor has made ${p.c.them === 'him' ? 'himself' : 'herself'} at home. ${cap(me.c.short)} is away, so nobody can say how it's usually done.`, 3, ['guest']);
    if (!me.hidden) { const f = this.fact('story', { h: D.gaz[0], b0: D.gaz[1], say: D.gossip, range: 6 }, p); if (!this.people.nesta.hidden) this.learn(this.people.nesta, f, null); this.feel(D.fx[0], 'guest', D.fx[1] * 2, D.fx[2]); this.people[this.guest.w].mood += D.fx[1] > 0 ? .25 : -.1; } next();
  },
  guestLines(a, b) { const S = GUESTS[this.guest.w].self; return S.map((text, i) => ({ who: i % 2 ? b.id : a.id, text, fx: i === S.length - 1 ? () => { this.guest.self = 1; this.feel(a.id, b.id, 20, 'being the same person'); this.feel(b.id, a.id, 20, 'being the same person'); this.log(`${cap(b.c.short)} has met ${a.c.short}. They went round each other twice.`, 3, [b.id]); this.notice('twice'); } : undefined })); },
  guestNews(a, b) { const G = this.guest, f = G.news[G.st === 2 ? 0 : 1]; if (!f) return null; const you = f.a === b.id || f.b === b.id, good = f.a === b.id && KINDS[f.k].good > .4; return [{ who: a.id, text: `Where I come from, ${this.core({ k: f.k, a: f.a, b: f.b, id: f.i, p: 'the green' }, null, b.id, 0)}.` }, { who: b.id, text: this.fresh1(good ? 'grn' : 'gr' + you, good ? REPLY.n : you ? REPLY.a : REPLY.o), fx: () => { this.feel(b.id, a.id, 5, 'news from the other place'); this.feel(a.id, b.id, 7, 'being good company'); } }]; },
  * guestBye(p) { p.carry = 'bag'; p.act.off = () => { p.carry = null; }; const G = this.guest; yield* this.to(p, EDGE.x, EDGE.z - .2); p.a = Math.PI; this.say(p, GUESTS[G.w].bye, 7); yield { wait: 20, anim: 'look', label: 'saying goodbye' }; this.guestOut(); },
  guestOut() {
    const G = this.guest, p = this.people.guest; if (!G) return; if (p.chat) this.endChat(p.chat); this.hatHome(p); const best = TWELVE.filter(i => i !== G.w && !this.people[i].hidden).sort((a, b) => this.like('guest', b) + this.like(b, 'guest') - this.like('guest', a) - this.like(a, 'guest'));
    const home = { w: G.w, from: G.from, day: this.day, at: Date.now(), d: { v: 1, k: 'r', t: G.t, w: G.w, h: String(this.born).replace(/\D/g, '').slice(-9) || 'x', s: Math.min(99, this.you.shakes - G.s0), kn: Math.min(99, this.you.taps - G.k0), m: this.mayor, fr: this.like('guest', best[0]) > 8 ? best[0] : 0, en: this.like('guest', best[best.length - 1]) < 2 ? best[best.length - 1] : 0, l: this.couples.length, d: this.day - G.day } };
    this.log(`${cap(p.c.short)} has gone back to the edge of the world with ${p.c.their} bag, and turned round once, and waved.`, 4, ['guest']); this.emit('through', { x: EDGE.x, z: EDGE.z, p }); this.put(p, false); this.flags.guest = null; (this.flags.sendback || (this.flags.sendback = [])).push(home); if (this.flags.sendback.length > 8) this.flags.sendback.shift();
    for (const q of Object.values(this.people)) { delete q.rel.guest; for (const k in q.know) { const f = q.know[k].f; if (f.a === 'guest' || f.b === 'guest' || q.know[k].from === 'guest') delete q.know[k]; } q.goals = q.goals.filter(g => g.who !== 'guest'); } for (const m of this.snowmen) if (m.of === 'guest') m.of = null; p.rel = {}; p.know = {};
    this.emit('guest', { st: 'out', home });
  },
  backLink(h, from, note) { h.sent = 1; return pack({ ...h.d, f: clean(from, 20), n: clean(note, 60) }); },
  visitTick() {
    const t = this.trip; if (t) { const p = this.people[t.w]; if (t.st === 'off') { if (!p.act || p.act.name !== 'offout') { if (this.abs - t.t > 240 || this.fast) this.leaveBy(p, t); else if (!p.tum && !p.chat && !p.inwater) this.start(p, 'offout', 'off to stay with somebody', this.goOff(p, t), 200); } } else if (Date.now() - t.at > HOME) this.comeHome(null); }
    const G = this.guest; if (G && this.abs - G.at > LONG + 400) this.guestOut(); if (!G && this.flags.waiting && this.flags.waiting.length && this.hour > 7 && this.hour < 21) this.guestIn(this.flags.waiting.shift());
  },
};
