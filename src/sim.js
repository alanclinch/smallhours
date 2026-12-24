// The village itself. No drawing in here: this runs just as well with nobody looking.
import { mulberry, Snow, B, BUILDINGS, SPOTS, LAMPS, POND, R, N, clamp, dist, findPath, isSolid, setWater, terrain } from './world.js';
import { CAST, IDS, TWELVE, TIES, SPARKS } from './people.js';
import { KINDS } from './facts.js';
import { minds } from './minds.js';
import { talk } from './talk.js';
import { arcs } from './arcs.js';
import { press } from './gazette.js';
import { parcels } from './post.js';
import { serial } from './serial.js';
import { visits, dress } from './visits.js';
import { riddle } from './case.js';
import { favours } from './favours.js';
import { letters } from './letters.js';
import { seasons, COLD } from './seasons.js';
import { lives } from './lives.js';

export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export class Sim {
  constructor(save) {
    this.listeners = [];
    this.rng = mulberry(save ? save.seed : (Math.random() * 1e9) | 0);
    this.fast = false; // true while catching up on time nobody watched
    if (save) this.load(save); else this.fresh();
    this.snowT = 0;
  }
  fresh() {
    this.born = Date.now() + '' + Math.random(); this.abs = 0; this.off = 15 * 60 + 40; // twenty to four, just before the lamps
    this.snow = new Snow();
    this.weather = { kind: 'still', until: 420 };
    this.fid = 1; this.oid = 1; this.flags = {}; this.grow();
    this.people = {};
    for (const id of IDS) this.people[id] = this.makePerson(id);
    for (const [a, b, v, why, both] of TIES) {
      this.people[a].rel[b] = { v, why: [{ t: 0, txt: why, d: v }], last: -999 };
      if (both) this.people[b].rel[a] = { v, why: [{ t: 0, txt: why, d: v }], last: -999 };
    }
    this.lamps = LAMPS.map(() => false);
    this.objects = []; this.laws = []; this.chron = []; this.issues = []; this.notes = {}; this.snowmen = [];
    this.mayor = 'gordon'; this.meeting = null; this.meetQ = []; this.couples = []; this.flags = {};
    this.goose = { x: 0.6, z: -5.2, a: 0, st: 'idle', t: 5, who: null };
    this.cat = { x: 3.9, z: -4.9, a: 0, st: 'sleep', t: 60 };
    this.ghost = null; this.question = null;
    this.you = { taps: 0, shakes: 0, drops: 0, notes: [], aware: 0, name: '', answers: [], sessions: [], dials: 0 };
    this.drawerSeed = 1; setWater(false);
  }
  makePerson(id) {
    const c = CAST[id], b = B[c.home];
    return { id, c, t: c.t, x: b.door.x, z: b.door.z, y: 0, a: b.rot, inside: null, hidden: !!c.hidden,
      energy: id === 'len' ? .95 : .7, food: .7, warm: 1, company: .6, mood: .15, ill: 0,
      rel: {}, know: {}, goals: [], hat: id, carry: null, act: null, chat: null, say: null, speed: 0, anim: 'idle', label: '', did: {}, cool: {} };
  }
  // ---- time -----------------------------------------------------------------
  get clock() { return ((this.abs + this.off) % 1440 + 1440) % 1440; }
  get hour() { return this.clock / 60; }
  get day() { return Math.floor((this.abs + this.off) / 1440) + 1; }
  get weekday() { return WEEK[(this.day + 2) % 7]; }
  timeText(c = this.clock) {
    const h = Math.floor(c / 60), m = Math.floor(c % 60), names = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
    if (m < 8) return h === 0 ? 'midnight' : h === 12 ? 'noon' : names[h % 12] + " o'clock"; if (m < 23) return 'quarter past ' + names[h % 12];
    if (m < 38) return 'half past ' + names[h % 12]; if (m < 53) return 'quarter to ' + names[(h + 1) % 12]; return 'nearly ' + ((h + 1) % 24 === 0 ? 'midnight' : (h + 1) === 12 ? 'noon' : names[(h + 1) % 12]);
  }
  get dark() { const h = this.sunHour; return h < 7.2 || h > 16.4; }
  // ---- helpers --------------------------------------------------------------
  on(f) { this.listeners.push(f); }
  emit(type, d = {}) { for (const f of this.listeners) f(type, d); }
  pick(arr) { return arr[Math.floor(this.rng() * arr.length)]; }
  chance(p) { return this.rng() < p; }
  fresh1(key, arr) { // pick, without repeating the last few
    if (!arr || !arr.length) return ''; if (this.mild && typeof arr[0] === 'string') { const m = arr.filter(t => !COLD.test(t)); if (m.length > 1) arr = m; } this.used = this.used || {}; const u = this.used[key] = this.used[key] || [];
    let i, n = 0; do i = Math.floor(this.rng() * arr.length); while (u.includes(i) && n++ < 12);
    u.push(i); if (u.length > Math.min(arr.length - 1, 5)) u.shift(); return arr[i];
  }
  get awake() { return this.all.filter(p => !p.asleep); }
  get all() { // everybody who is here
    return this._all && this._all.n === this.people.ida.hidden ? this._all.l : (this._all = { n: this.people.ida.hidden, l: Object.values(this.people).filter(p => !p.hidden) }).l; }
  like(a, b) { const r = this.people[a].rel[b]; return r ? r.v : 0; }
  rel(a, b) { const p = this.people[a]; return p.rel[b] || (p.rel[b] = { v: 0, why: [], last: -999 }); }
  feel(a, b, d, why) { // a's opinion of b moves
    if (a === b || !this.people[a] || !this.people[b]) return; const r = this.rel(a, b), v0 = r.v;
    r.v = clamp(r.v + d * (Math.sign(d) === Math.sign(r.v) ? 1 - Math.abs(r.v) / 115 : 1), -100, 100);
    if (Math.abs(d) >= 3 && why) { r.why.push({ t: this.abs, txt: why, d }); if (r.why.length > 6) r.why.splice(r.why.length > 6 && r.why[0].t === 0 ? 1 : 0, 1); }
    const A = this.people[a].c, Bc = this.people[b].c;
    if (v0 > -40 && r.v <= -40) this.log(`${cap(A.short)} is no longer speaking to ${Bc.short}, because of ${why || 'everything'}.`, 3, [a, b]);
    if (v0 < 45 && r.v >= 45 && this.like(b, a) > 30 && !this.flags['fr' + [a, b].sort()]) { this.flags['fr' + [a, b].sort()] = 1; this.log(this.friends(cap(A.short), Bc.short, why), 2, [a, b]); }
  }
  friends(A, b, why) {
    if (/^(being|making|digging|having|coming|saying|speaking|owning|hearing|trying|turning|unpacking|putting|getting) ?/.test(why || '')) why = null; const a = A.replace(/^The /, 'the ');
    return this.fresh1('friends', why ? [`${A} and ${b} have started walking the same way home. It seems to have been ${why}.`, `${A} has begun to save ${b} a seat. Ask why, and you get told about ${why}.`, `Something has changed between ${a} and ${b}. It was only ${why}, but there it is.`, `${A} laughed at something that ${b} said, and it wasn't even funny. It's been like that since ${why}.`]
      : [`${A} and ${b} were seen sharing a flask.`, `${A} and ${b} have a joke now. Nobody else gets it.`, `${A} has stopped knocking before going in to see ${b}.`, `${A} and ${b} waved to each other this morning from quite far away, for quite a long time.`, `${A} asked where ${b} was, and then pretended not to have.`, `${A} and ${b} stood and said nothing for ten minutes, very comfortably.`]);
  }
  log(txt, w = 1, who = [], pos) { // w: 1 passing, 2 worth a look, 3 news, 4 history
    if (this.mild) txt = this.fell(txt);
    const p = pos || (who[0] && this.people[who[0]]); const e = { t: this.abs, day: this.day, c: this.clock, txt, w, who, x: p ? p.x : 0, z: p ? p.z : 0 };
    this.chron.push(e); if (this.chron.length > 500) this.chron.splice(0, 100); this.emit('log', e);
  }
  notice(id) { if (this.notes[id]) return; this.notes[id] = { t: this.abs, day: this.day, real: Date.now() }; this.emit('notice', { id }); }
  law(id) { return this.laws.find(l => l.id === id); }
  placeName(x, z, inside) {
    if (inside) return B[inside].name; let best = null, bd = 1e9;
    for (const b of BUILDINGS) { const d = dist(x, z, b.door.x, b.door.z); if (d < bd) { bd = d; best = b.name; } }
    for (const k in SPOTS) { const d = dist(x, z, SPOTS[k].x, SPOTS[k].z) * .85; if (d < bd) { bd = d; best = SPOTS[k].name; } }
    if (dist(x, z, POND.x, POND.z) < POND.r) return 'the pond'; return best;
  }
  // ---- news -----------------------------------------------------------------
  fact(k, d = {}, near) { // something happened; anyone who saw it now knows it
    const f = { id: this.fid, root: this.fid++, k, t: this.abs, c: this.clock, day: this.day, ...d };
    if (!f.p && near) f.p = this.placeName(near.x, near.z, near.inside);
    const saw = [];
    for (const p of this.all) {
      if (p.id === f.a || p.id === f.b) { this.learn(p, f, null); continue; }
      if (!near || p.asleep) { if (near) continue; this.learn(p, f, null); continue; }
      const same = near.inside ? p.inside === near.inside : (!p.inside && dist(p.x, p.z, near.x, near.z) < (d.range || 4.5) * (this.weather.kind === 'fog' ? .55 : 1));
      if (same) { this.learn(p, f, null); saw.push(p.id); }
    }
    f.saw = saw.length; this.emit('fact', f); return f;
  }
  learn(p, f, from) {
    if (p.know[f.root]) return false;
    p.know[f.root] = { f, from, at: this.abs, told: from ? [from] : [] };
    const ks = Object.keys(p.know); if (ks.length > 60) { // forget the dull and the old
      let worst = null, wv = 1e9; for (const k of ks) { const q = p.know[k], v = KINDS[q.f.k].sal * 3000 - (this.abs - q.at) + (q.f.k.startsWith('s_') || q.f.k === 'ida' ? 1e6 : 0); if (v < wv) { wv = v; worst = k; } }
      delete p.know[worst];
    }
    const K = KINDS[f.k];
    if (K.eff && p.id !== f.a) for (const [who, d, why] of K.eff(p, f)) if (who && who !== p.id) this.feel(p.id, who, from ? d * .7 : d, why);
    this.onLearn(p, f, from); return true;
  }
  knows(id, k, test) { return Object.values(this.people[id].know).find(q => q.f.k === k && (!test || test(q.f))); }
  knowCount(k) { return this.all.filter(p => this.knows(p.id, k)).length; }

  // ---- the clockwork ---------------------------------------------------------
  step(dt) {
    const m0 = Math.floor(this.abs); this.abs += dt; const m1 = Math.floor(this.abs);
    this.snowT += dt; if (this.snowT > .5) { this.snow.settle(this.snowT, this.fast ? .03 : .012); this.snowT = 0; }
    for (const p of this.all) this.advance(p, dt);
    this.animals(dt); if (this.ghost) this.ghostStep(dt); if (this.meeting) this.meetingStep(dt);
    for (const o of this.objects) if (o.fall > 0) { o.fall -= dt / 2.5; if (o.fall <= 0) this.landed(o); }
    for (let m = m0; m < m1; m++) this.minute();
  }
  minute() {
    const c = Math.floor(this.clock), h = Math.floor(c / 60);
    if (this.lastHour !== h) { this.lastHour = h; this.onHour(h); }
    this.weatherTick(); if (c % 10 === 0) this.snow.relax();
    for (const p of this.all) this.body(p);
    if (c % 2 === 0) this.meetings2();
    if (this.slideAt && this.abs > this.slideAt) { this.slideAt = 0; this.roofSlide(); }
    this.favTick(); if (c % 5 === 0) { this.arcTick(); this.taleTick(); this.goalTick(); this.visitTick(); this.riddleTick(); this.penTick(); this.seaTick(); this.liveTick(); }
  }
  onHour(h) {
    const n = h === 0 ? this.flags.ch5 && this.flags.ch5.done ? 14 : 13 : h > 12 ? h - 12 : h; this.emit('bell', { n, h });
    if (h === 0) { const seen = this.awake; for (const p of seen) if (p.id === 'peverell') p.countedBell = true; }
    if (h === 6) this.printGazette();
    if (h === 12 && this.law('wave')) this.wave = this.abs + 14;
    if (h === 3) this.startGhost();
    if (h === 0 && this.newYear(new Date())) this.fireworks('It is the New Year, out there. Miss Peverell had it to the minute.');
  }
  newYear(d) { return (d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() === 1); }
  fireworks(why) { this.emit('fireworks', { n: 26 }); this.log(`${why} Len has had a box of these since before he can remember, and nobody has ever asked what it was.`, 4, ['len'], { x: 0, z: 0 }); this.notice('bang'); for (const p of this.all) { p.mood += .4; if (p.asleep) this.wake(p); p.lookup = this.abs + 90; if (!p.chat && this.chance(.5)) this.say(p, this.fresh1('bang', ['OOOOH.', 'Is that US? Are WE doing that?', 'It\'s an Upset, but going the right way.', 'Do the red one again!', 'Aaaah.', 'Mind the thatch! We haven\'t got thatch. Mind it anyway.', 'Can it see? Do you think it can see?']), 4); } }
  weatherTick() {
    if (this.iceN && this.abs - this.iceAt > 2600) this.iceN = 0;
    const w = this.weather;
    if (this.abs > w.until) { const k = this.pick(this.mild ? ['still', 'still', 'still', 'rain', 'rain', 'stars', 'fog', 'gale'] : ['still', 'still', 'snow', 'snow', 'stars', 'fog', 'gale', 'thaw']); this.setWeather(k, 300 + this.rng() * 500, false); }
    if (w.kind === 'snow') this.snow.add(.00028);
    if (w.kind === 'thaw') this.snow.add(-.00055);
    if (w.kind === 'gale' && this.chance(.012)) { const p = this.pick(this.all.filter(p => !p.inside)) ; if (p && p.hat && !p.tum) { this.emit('hatoff', { p }); this.say(p, this.pick(['My hat!', 'Come back here!', 'That was my good hat!']), 4); } }
    this.thin = this.mild || w.kind === 'thaw' ? Math.min(1, (this.thin || 0) + .006) : Math.max(0, (this.thin || 0) - .01);
  }
  setWeather(kind, mins, byYou) {
    const was = this.weather.kind; if (byYou) this.favCall('sky', kind); this.weather = { kind, until: this.abs + mins, byYou };
    if (was !== kind) { this.emit('weather', { kind }); if (byYou) this.you.weathers = (this.you.weathers || 0) + 1;
      const t = { snow: 'It has started to snow, from a clear sky, as it does.', fog: 'Fog. Nobody can see who anybody is.', thaw: 'A thaw. The roofs are dripping and the pond is thinking about it.', gale: 'A gale has got up. Hold on to hats.', stars: this.mild ? 'It is very clear. You can see everything.' : 'It is very clear and very cold. You can see everything.', still: 'The weather has gone quiet.', rain: this.fresh1('rain', ['It\'s raining. The Doctor says that it\'s snow which has given up.', 'Rain. Everybody has gone out to stand in it.', 'Rain, and one umbrella between the whole village.']) };
      this.log(t[kind], 1, [], { x: 0, z: 0 }); }
  }
  body(p) { // one minute of being alive
    const out = !p.inside, cold = out ? (.0016 + (this.weather.kind === 'gale' ? .0012 : 0) + (this.mild ? -.0014 : this.weather.kind === 'thaw' ? -.0008 : 0)) : -.02;
    p.warm = clamp(p.warm - cold, 0, 1);
    if (p.asleep) { p.energy = Math.min(1, p.energy + .0021); p.food = Math.max(0, p.food - .0004); p.rested = p.energy > .99 ? (p.rested || 0) + 1 : 0; if ((p.energy > .97 && !this.bedtime(p)) || p.rested > 200) this.wake(p); }
    else { p.energy = Math.max(0, p.energy - .00092); p.food = Math.max(0, p.food - .0013); }
    const co = p.chat ? .02 : (p.inside && this.all.some(q => q !== p && q.inside === p.inside && !q.asleep)) ? .003 : -.0012 * (1 - p.t.shy * .5);
    if (!p.asleep) p.company = clamp(p.company + co, 0, 1);
    p.mood += (.12 - p.mood) * .0015; if (p.company < .15) p.mood -= .0008; p.mood = clamp(p.mood, -1, 1);
    if (p.ill > 0) { p.ill = Math.max(0, p.ill - (p.asleep ? .0018 : .0007)); if (!p.ill) this.log(`${cap(p.c.short)} is feeling better and would like some attention for it.`, 1, [p.id]); }
    else if (p.warm < .12 && this.chance(.006)) { p.ill = 1; this.fact('ill', { a: p.id }, p); this.log(`${cap(p.c.short)} has caught a cold.`, 2, [p.id]); this.redo(p); }
  }
  wake(p) { p.asleep = false; if (p.act && p.act.name === 'sleep') this.stop(p); }

  // Behaviours are generators which yield one instruction at a time.
  start(p, name, label, gen, prio = 0) { if (p.gone) return; this.stop(p); p.act = { name, label, gen, prio, cmd: null, t: 0, born: this.abs }; p.label = label; p.did[name] = this.abs; }
  stop(p) { const a = p.act; if (!a) return; p.act = null; p.path = null; p.speed = 0; p.anim = 'idle'; p.asleep = false; try { a.gen.return(); } catch (e) { /* already running */ } if (a.off) a.off(); }
  redo(p) { if (!p.chat && !p.tum) this.stop(p); }
  advance(p, dt) {
    if (p.say && this.abs > p.say.until) p.say = null;
    if (p.tum) { p.speed = 0; return; }
    if (p.chat) { p.speed = 0; if (p.chat.a === p.id) this.chatStep(p.chat, dt); return; }
    if (!p.act) { this.think(p); if (!p.act) return; }
    const act = p.act; let guard = 0;
    while (p.act === act && guard++ < 6) {
      if (!act.cmd) {
        let r; try { r = act.gen.next(act.ret); } catch (e) { if (this.debug) throw e; r = { done: true }; console.warn('behaviour', act.name, e); }
        act.ret = undefined; if (p.act !== act) return; if (r.done) { this.stop(p); return; }
        act.cmd = r.value; act.t = 0; if (r.value.label) p.label = r.value.label; if (r.value.anim) p.anim = r.value.anim;
        if (r.value.go) { const [x, z] = r.value.go; p.path = findPath(p.x, p.z, x, z, this.snow.d); p.anim = r.value.anim || 'walk'; }
      }
      const c = act.cmd; act.t += dt;
      if (c.go) { if (this.walk(p, dt, c) || act.t > 240) { act.cmd = null; p.path = null; p.speed = 0; p.anim = 'idle'; dt = 0; continue; } return; }
      if (c.until) { if (c.until(dt) || act.t > (c.max || 600)) { act.cmd = null; act.ret = act.t <= (c.max || 600); dt = 0; continue; } return; }
      if (c.wait !== undefined) { if (act.t >= c.wait) { act.cmd = null; dt = 0; continue; } return; }
      act.cmd = null;
    }
  }
  walk(p, dt, c) {
    if (!p.path || !p.path.length) return true;
    let left = dt * (p.c.kid ? .5 : .42) * (c.run ? 1.7 : 1) * (p.ill ? .7 : 1) * (p.c.hidden ? 1.05 : 1);
    if (c.near && dist(p.x, p.z, c.go[0], c.go[1]) < c.near) return true;
    p.speed = c.run ? 1.7 : 1;
    let guard = 0;
    while (left > 0 && p.path.length && guard++ < 50) {
      const q = p.path[0], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      const depth = this.snow.at(p.x, p.z), slow = 1 / (1 + Math.max(0, depth - .08) * 2.4 / p.c.look.h);
      const go = Math.min(d, left * slow, .12); if (d > .02) p.a = Math.atan2(dx, dz);
      p.x += d ? dx / d * go : 0; p.z += d ? dz / d * go : 0; left -= go / slow + 1e-5;
      if (d - go < .02) p.path.shift();
      p.stride = (p.stride || 0) + go; if (p.stride > .17) { p.stride = 0; this.footstep(p); if (p.tum || !p.path) return false; }
    }
    return !p.path.length;
  }
  footstep(p) {
    this.foot = 1 - (this.foot || 0); const s = this.foot ? .07 : -.07;
    this.snow.press(p.x + Math.cos(p.a) * s, p.z - Math.sin(p.a) * s, .2, p.ghostly ? .3 : .42);
    if (!this.fast) this.emit('step', { p });
    const pd = dist(p.x, p.z, POND.x, POND.z);
    if (pd < POND.r - .25 && !p.skating && !this.mild) {
      if (this.thin > .75 && this.chance(.02) && p.id !== 'joss' && !p.ghostly && (this.iceN || 0) < 1) this.throughIce(p);
      else if (this.chance(.006)) { p.tum = { slip: 1, t: 0, y: 0, vx: 0, vy: .6, vz: 0, spin: 0, ph: 'air' }; this.fact('fell', { a: p.id }, p); this.redo2(p); }
    }
  }
  redo2(p) { if (p.act) this.stop(p); }
  say(p, text, secs = 3, o = {}) { if (p.gone || (this.hush && !o.over)) return; if (this.mild) text = this.fell(text); p.say = { text, until: this.abs + secs * 2.5, ...o }; this.emit('say', { p, text }); }

  // ---- being shaken -----------------------------------------------------------
  shake(power, dx = 1, dz = 0) { // power 0..1
    if (power < .12) return; this.you.shakes++; this.you.aware += 1.5; this.lastUpset = this.abs;
    const big = power > .45; this.snow.settleDrift(dx, dz); this.snow.lift(Math.min(.93, .25 + power * .75)); if (this.mild) this.snow.air += .05 + power * .13;
    this.lamps = this.lamps.map(l => l && !this.chance(power * 1.1));
    this.dropQuestion();
    for (const p of this.all) {
      if (p.chat) this.endChat(p.chat); p.asleep = false;
      if (!p.inside) this.toss(p, power, dx, dz);
      else { this.stop(p); if (big && this.chance(.4)) this.say(p, this.voice(p, 'upset'), 3.5); }
      p.shaken = this.abs;
    }
    if (big) { // hats
      const loose = this.all.filter(p => !p.inside && this.chance(.45)); if (loose.length > 1) { const hats = loose.map(p => p.hat); hats.push(hats.shift()); loose.forEach((p, i) => { p.hat = hats[i]; }); }
    }
    this.goose.tum = { t: 0, y: 0, vx: (this.rng() - .5) * 2, vy: 2 + power * 3, vz: (this.rng() - .5) * 2 }; this.goose.st = 'cross'; this.goose.t = 90;
    if (this.meeting && this.meeting.phase !== 'call') { this.log('The meeting has been adjourned by an Upset.', 2, [], SPOTS.green); this.meeting = null; }
    if (this.ghost) this.revealGhost();
    if (!this.fast) for (const o of this.objects) if (o.st === 'lying' && !o.fall) { o.x = clamp(o.x + dx * power * 2 * this.rng(), -8, 8); o.z = clamp(o.z + dz * power * 2 * this.rng(), -8, 8); }
    if (this.abs - (this.lastUpsetFact || -999) > 60) { this.lastUpsetFact = this.abs; this.flags.upsets = (this.flags.upsets || 0) + 1; this.log(big ? 'An Upset. Everything that was down is up.' : 'A small Upset. Several people are pretending nothing happened.', big ? 3 : 2, [], { x: 0, z: 0 }); }
    this.digWatch = this.abs + 30; if (big) this.slideAt = this.abs + 28; if (this.flags.kite === 'tree') this.kiteDown(); this.favCall('shake', power); this.emit('shake', { power });
  }
  roofSlide() { // what went up on the roofs comes down in front of the door, given company worth trapping
    const foes = b => { const w = this.all.filter(p => p.inside === b.id); return w.length < 2 || w.every(p => p.c.home === b.id || p.asleep) ? 0 : w.some(p => w.some(q => q !== p && this.like(p.id, q.id) < -28)) ? 3 : 1; };
    const l = BUILDINGS.filter(b => foes(b) && !this.sealed(b.id)).sort((a, b) => foes(b) - foes(a)); const b = l[0]; if (!b || !(foes(b) > 1 || this.chance(.3))) return;
    this.snow.bury(b.door.x, b.door.z, .75, .62); this.emit('slide', { b }); this.log(`${this.mild ? 'Everything' : 'The snow'} has slid off the roof of ${b.name}, all in one go, and now there isn't a door. ${cap(this.names(this.all.filter(p => p.inside === b.id)))} ${this.pick(['will just have to talk to each other', 'can be heard not discussing it', 'have half a loaf between them'])}.`, 3, [], b.door);
    for (const p of this.all) if (p.inside === b.id && !p.asleep) { p.act && p.act.name === 'shelter' ? 0 : this.redo(p); }
  }
  dropQuestion() { if (!this.question) return; if (this.flags.q) delete this.flags.q[this.question.id]; this.question = null; this.emit('question', null); } // not answered, so it may be asked again
  toss(p, power, dx, dz) {
    this.stop(p); const k = power * (1.1 - p.c.look.build * .2);
    p.tum = { t: 0, y: 0, ph: 'air', vx: (dx * .8 + (this.rng() - .5)) * k * 2.4, vz: (dz * .8 + (this.rng() - .5)) * k * 2.4, vy: 1.5 + k * 5, spin: (this.rng() - .5) * 14 * k, stuck: this.chance(.3 + power * .4) };
    if (!p.shaken || this.abs - p.shaken > 20) if (this.chance(.7)) this.say(p, this.pick(['Aaaaah!', 'Not AGAIN!', 'Whoops!', 'Hold on to something!', 'Oh, for pity\'s sake!', 'Wheeee!', 'My soup!']), 2);
  }
  physics(dt) { // real seconds: only for things in mid-air
    const fly = (o, T) => {
      T.t += dt;
      if (T.ph === 'down') { if (T.t > T.hold) { o.tum = null; o.y = 0; return true; } return false; }
      T.vy -= 5.2 * dt; T.y += T.vy * dt; const nx = o.x + T.vx * dt, nz = o.z + T.vz * dt;
      if (Math.hypot(nx, nz) < R - .5 && !isSolid(nx, nz)) { o.x = nx; o.z = nz; } else { T.vx *= -.4; T.vz *= -.4; }
      if (T.y <= 0 && T.vy < 0) { T.y = 0; T.ph = 'down'; T.t = 0; T.hold = T.slip ? 1.6 : T.stuck ? 2.6 + this.rng() * 3 : 1.2 + this.rng() * 1.4; this.snow.press(o.x, o.z, .4, .8); this.emit('thud', { o }); }
      o.y = T.y; return false;
    };
    for (const p of this.all) if (p.tum && fly(p, p.tum)) this.gotUp(p);
    if (this.goose.tum) fly(this.goose, this.goose.tum);
  }
  gotUp(p) {
    const wrong = p.hat !== p.id;
    if (this.chance(.75)) this.say(p, wrong && this.chance(.4) ? this.pick(['This isn\'t my hat.', 'Whose hat is this?', 'I\'ve got somebody\'s hat on.']) : this.voice(p, 'upset'), 3.5);
    if (wrong && p.hat) p.goals.push({ k: 'hat', who: p.hat, w: 40 + p.t.honest * 25, t: this.abs });
    p.mood -= .05 * (1 - p.t.light);
    if (this.snow.air > .09 && this.abs - this.lastUpset < 60 && this.chance(.62)) { const fate = b => dist(p.x, p.z, b.door.x, b.door.z) - (this.all.some(q => q !== p && (q.inside === b.id || (q.blown && q.blown.b === b.id) || (q.act && q.act.to === b.id)) && this.like(p.id, q.id) < -25) ? 4 : 0); const b = BUILDINGS.filter(b => b.id !== 'empty' && !this.sealed(b.id)).sort((a, c) => fate(a) - fate(c))[0]; if (b) p.blown = { b: b.id, t: this.abs + 25 }; } // whichever door is nearest, whoever is behind it
  }
  throughIce(p) {
    this.iceN = this.abs - (this.iceAt || -9e3) < 500 ? this.iceN + 1 : 1; this.iceAt = this.abs; this.stop(p); this.fact('drowned', { a: p.id, range: 9 }, p); this.log(`${cap(p.c.short)} has gone through the ice.`, 4, [p.id]);
    p.inwater = true; p.warm = .05; this.say(p, this.pick(['HELP!', 'It\'s VERY cold!', 'I\'m in the POND!']), 6); this.emit('splash', { p });
    this.start(p, 'drowning', 'in the pond', this.drowning(p), 100);
  }
  sealed(bid) { return this.snow.doorDepth(B[bid]) > .47; }
  // ---- saving ------------------------------------------------------------------
  save() {
    const q = f => { const u = new Uint8Array(N * N); for (let i = 0; i < u.length; i++) u[i] = clamp(Math.round(f[i] * 180), 0, 255); let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); };
    const people = {}; for (const p of Object.values(this.people)) people[p.id] = { x: p.x, z: p.z, inside: p.inside, slot: p.slot, energy: p.energy, food: p.food, warm: p.warm, company: p.company, mood: p.mood, ill: p.ill, rel: p.rel, know: p.know, goals: p.goals.filter(g => !g.live), hat: p.hat, hidden: p.hidden, gone: p.gone, stories: p.stories, asleep: p.asleep };
    return { v: 1, born: this.born, seed: this.rng.state(), abs: this.abs, off: this.off, d: q(this.snow.d), ink: q(this.snow.ink), g: [this.snow.dx, this.snow.dz], air: this.snow.air, roof: this.snow.roof, weather: this.weather, fid: this.fid, oid: this.oid, people,
      lamps: this.lamps, objects: this.objects, laws: this.laws, chron: this.chron.slice(-160), issues: this.issues.slice(-40), notes: this.notes, snowmen: this.snowmen, mayor: this.mayor, meetQ: this.meetQ, couples: this.couples, flags: this.flags, goose: { x: this.goose.x, z: this.goose.z, a: 0, st: 'idle', t: 5 }, cat: this.cat, you: this.you, drawer: this.drawer, thin: this.thin, asking: this.question ? this.question.id : null, saved: Date.now() };
  }
  load(s) {
    const u = (b, f) => { const t = atob(b); for (let i = 0; i < t.length; i++) f[i] = t.charCodeAt(i) / 180; };
    this.abs = s.abs; this.off = s.off; this.born = s.born; this.snow = new Snow(); this.snow.settleDrift(s.g[0], s.g[1]); u(s.d, this.snow.d); u(s.ink, this.snow.ink); this.snow.air = s.air; this.snow.roof = s.roof;
    for (const k of ['weather', 'fid', 'oid', 'lamps', 'objects', 'laws', 'chron', 'issues', 'notes', 'snowmen', 'mayor', 'meetQ', 'couples', 'flags', 'goose', 'cat', 'you', 'drawer', 'thin']) this[k] = s[k]; for (const o of this.objects) if (o.reading) { delete o.reading; o.read = 0; }
    if (this.flags.guest) dress(this.flags.guest.w, this.flags.guest.from); this.grow(); this.people = {}; for (const id of IDS) { this.people[id] = Object.assign(this.makePerson(id), s.people[id] || {}); if (!this.people[id].asleep) this.people[id].asleep = false; }
    for (const o of this.objects) if (o.fall > 0) o.fall = .01; for (const o of this.objects) if (o.st === 'moving') o.st = 'lying';
    if (s.asking && this.flags.q) delete this.flags.q[s.asking];
    this.ghost = null; this.question = null; this.tide(); this.meeting = null; this.lastHour = Math.floor(this.hour); this.savedAt = s.saved;
  }
}
Object.assign(Sim.prototype, minds, talk, arcs, press, parcels);
for (const m of [serial, visits, riddle, favours, letters, seasons, lives]) Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(m));
