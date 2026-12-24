// What people decide to do, and how they go about it.
import { B, SPOTS, LAMPS, POND, GREEN, TREES, dist, clamp, isSolid } from './world.js';
import { CAST, SPARKS } from './people.js';
import { GIFTS } from './facts.js';
import { THINGS } from './things.js';
import { cap } from './sim.js';

const BED = { dorrie: [20.5, 4], len: [8, 15.4], philpott: [.4, 7], nesta: [23, 6.2], peverell: [1, 7.5], gordon: [22.5, 7], bet: [.5, 8], wilf: [20, 7], tam: [20.3, 7], halasz: [23, 7], joss: [20.5, 2.7], ragna: [20, 5], ida: [23.5, 7], midge: [22.5, 6.5], quill: [22, 7], juno: [19.2, 7] };
export const within = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b;
const ad = s => ({ wait: 0, ...s });

export const minds = {
  bedtime(p) {
    if (p.id === 'ragna' && this.couples.includes('len|ragna')) return within(this.hour, [22, 6]);
    if (p.id === 'len' && this.couples.includes('len|ragna')) return within(this.hour, [6.5, 13]);
    if (p.id === 'joss' && within(this.hour, [2.7, 5])) return false;
    return within(this.hour, BED[p.id === 'guest' && this.guest ? this.guest.w : p.id]);
  },
  think(p) {
    const h = this.hour, o = [], add = (w, name, label, gen) => { if (w > 0) o.push([w + this.rng() * 12 - (p.did[name] !== undefined ? Math.max(0, 22 - (this.abs - p.did[name]) * .12) : 0), name, label, gen]); };
    const t = p.t, bed = this.bedtime(p), tired = 1 - p.energy;
    // the urgent things
    if (p.shaken && this.abs - p.shaken < 200 && this.abs > p.shaken + 1) {
      for (const id in B) if (this.sealed(id) && p.inside !== id) {
        const who = this.all.filter(q => q.inside === id); if (!who.length) continue;
        const best = Math.max(...who.map(q => this.like(p.id, q.id))), kid = who.some(q => q.c.kid), kin = who.some(q => (q.id === 'wilf' && p.id === 'bet') || (q.id === 'tam' && p.id === 'gordon'));
        const w = 52 + best * .35 + t.warm * 18 + t.brave * 8 + (kid ? 14 : 0) + (kin ? 40 : 0) + (this.law('digfirst') ? 30 : 0) - (p.c.kid ? 14 : 0) - dist(p.x, p.z, B[id].door.x, B[id].door.z) * 1.1;
        if (w > 48) add(w + 14, 'dig', 'digging out ' + B[id].name, () => this.digOut(p, id));
        else if (best < -20 && !p.cool['snub' + id] && !p.inside && dist(p.x, p.z, B[id].door.x, B[id].door.z) < 6) { p.cool['snub' + id] = 1; const v = who.sort((a, b) => this.like(p.id, a.id) - this.like(p.id, b.id))[0]; if (this.chance(.6)) add(70, 'snub', 'walking past a buried door', () => this.snub(p, id, v)); }
      }
    }
    if (p.blown && this.abs < p.blown.t) { const b = p.blown.b; add(100, 'shelter', 'running for the nearest door', () => this.shelter(p, b)); }
    if (this.thin > .45 && !this.mild && !p.c.shy && h > 8 && h < 18 && ['tam', 'wilf', 'gordon', 'philpott', 'bet'].includes(p.id) && !p.cool['ice' + this.day]) add(p.c.kid ? 52 : 40, 'onice', 'out on the ice, in a thaw', () => this.onIce(p));
    const m = this.meeting; if (m && !p.inwater && (!bed || m.type === 'ida') && !(p.c.kid && h > 21 && m.type !== 'ida')) add(m.type === 'ida' ? 140 : 96, 'meeting', 'at the meeting', () => this.attend(p));
    if (p.warm < .28 && !p.inside) add(82 - p.warm * 60, 'warmup', 'getting warm', () => this.warmUp(p));
    if (p.ill > .15) add(74, 'sleep', 'in bed with a cold', () => this.sleep(p, true));
    // the ordinary things
    if (bed) add(p.energy > .8 ? 22 : 62 + tired * 40, 'sleep', 'on the way to bed', () => this.sleep(p)); else if (tired > .82) add(70 + tired * 20, 'sleep', 'giving up and going to bed', () => this.sleep(p));
    if (bed && p.energy > .8) add(44, 'wander', "can't sleep", () => this.sleepless(p));
    if (p.food < .5) add(30 + (1 - p.food) * 55, 'eat', 'finding something to eat', () => this.eat(p));
    for (const g of p.goals) if (!g.live) { const r = this.goalGen(p, g); if (r) add(g.w, 'goal:' + g.k, r[0], () => { return this.runGoal(p, g, r[1]); }); }
    if (p.id === 'guest') { const g = this.guestDo(p); if (g) add(94, 'guest', g[0], g[1]); }
    if (!bed || p.energy > .8) this.work(p, h, add);
    if (!bed) {
      const eve = h >= 17 && h < 23.4;
      if (eve && !p.c.kid && p.id !== 'bet' && p.id !== 'ragna') { const hateBet = Math.min(0, this.like(p.id, 'bet')) * .5; const crowd = this.all.filter(q => q.inside === 'pub').length; add(34 + (1 - p.company) * 24 + crowd * 1.5 + hateBet - t.shy * 14 - (p.id === 'len' ? 14 : 0), 'pub', 'at The Long Night', () => this.pub(p)); }
      const friend = this.friendNear(p);
      if (friend) add(16 + (1 - p.company) * 34 - t.shy * 8, 'visit', 'going to see ' + friend.c.short, () => this.visit(p, friend));
      if (h > 7.5 && h < 21) {
        add(18 + t.nosy * 6, 'stroll', 'out for some air', () => this.stroll(p)); add(16, 'water', 'fetching water', () => this.water(p)); add(14 + (this.snow.doorDepth(B[p.c.home]) > .2 ? 14 : 0), 'sweep', 'sweeping the step', () => this.sweep(p));
        add(9 + t.nosy * 8, 'board', 'reading the noticeboard', () => this.board(p)); if ((this.thin || 0) < .3) add(8 + t.light * 14, 'skate', 'skating', () => this.skate(p));
        if (this.mild) this.outdoors(p, add); add(11 + t.shy * 6, 'bench', 'sitting by the pond', () => this.bench(p));
      }
      if (this.dark && this.weather.kind === 'stars') add(14 + t.curious * 16, 'stars', 'looking up', () => this.stargaze(p));
      const fx = this.objects.filter(q => q.st === 'placed' && ['slide', 'treat', 'game', 'table', 'bench', 'pet', 'warm', 'party', 'lookout'].includes(q.fx)); if (fx.length && h > 8 && h < 21) { const q = this.pick(fx); add(14 + t.light * 26, 'enjoy', 'at ' + q.plan, () => this.enjoy(p, q)); }
    }
    add(6, 'home', 'at home', () => this.potter(p));
    o.sort((a, b) => b[0] - a[0]); const [w, name, label, gen] = o[0]; this.start(p, name, label, gen(), w);
  },
  friendNear(p) { let best = null, bw = 12; for (const q of this.all) if (q !== p && !q.asleep && !q.chat && !q.tum) { const w = this.like(p.id, q.id) - dist(p.x, p.z, q.x, q.z) * 2 - (p.cool['v' + q.id] > this.abs ? 60 : 0) + this.rng() * 20; if (w > bw) { bw = w; best = q; } } return best; },

  // ---- getting about -----------------------------------------------------------
  * leave(p) {
    if (!p.inside) return; const b = B[p.inside]; let first = true;
    while (this.sealed(b.id)) {
      if (first) { first = false; if (!p.saidStuck || this.abs - p.saidStuck > 300) { p.saidStuck = this.abs; this.say(p, this.pick(['The door won\'t open.', 'We\'re snowed in.', 'It\'s snow all the way up.', 'Hello? Anybody out there?']), 4); } }
      p.label = 'snowed in, digging from the inside'; const s = p.c.look.build * (p.c.kid ? .5 : 1);
      yield { anim: 'dig', until: dt => { this.snow.press(b.door.x, b.door.z, .7, .0055 * s * dt, .1); return !this.sealed(b.id) || p.food < .1; }, max: 120 };
      if (this.sealed(b.id)) yield { wait: 12, anim: 'idle', label: 'snowed in at ' + b.name };
    }
    p.inside = null; p.x = b.door.x; p.z = b.door.z; this.emit('door', { b, p });
  },
  * to(p, x, z, o = {}) { yield* this.leave(p); yield { go: [x, z], ...o }; },
  * spot(p, k, r = .9, o) { const s = SPOTS[k]; let x = s.x, z = s.z; for (let i = 0; i < 8; i++) { x = s.x + (this.rng() - .5) * 2 * r; z = s.z + (this.rng() - .5) * 2 * r; if (!isSolid(x, z)) break; } yield* this.to(p, x, z, o); },
  * inn(p, id) {
    if (p.inside === id) return; yield* this.leave(p); const b = B[id]; yield { go: [b.door.x, b.door.z] };
    if (this.sealed(id)) yield* this.digDoor(p, id);
    const used = this.all.filter(q => q.inside === id).map(q => q.slot); let s = 0; const free = b.slots.map((_, i) => i).filter(i => !used.includes(i)); s = free.length ? this.pick(free) : Math.floor(this.rng() * b.slots.length);
    p.inside = id; p.slot = s; p.x = b.slots[s].x; p.z = b.slots[s].z; p.a = b.rot; p.warm = Math.min(1, p.warm + .05); this.emit('door', { b, p });
    if (p.arr) p.arr = null;
  },
  * digDoor(p, id) {
    const b = B[id], str = p.c.look.build * (p.c.kid ? .55 : 1) * (p.id === 'ragna' ? (this.flags.shovel ? 3 : 1.7) : 1); let k = 0; p.a = b.rot + Math.PI;
    yield { anim: 'dig', until: dt => { k += dt; this.snow.press(b.door.x, b.door.z, .75, .017 * str * dt, .09); if (k > 9 && this.chance(.02 * dt)) { k = 0; this.say(p, this.voice(p, 'dig'), 3); } return !this.sealed(id); }, max: 260 };
  },
  * digOut(p, id) {
    const b = B[id]; this.emit('dig', { p, id }); p.diggingFor = id; if (this.chance(.5)) this.say(p, this.voice(p, 'dig'), 3);
    const s = Math.sin(b.rot), c = Math.cos(b.rot), e = this.rng() < .5 ? -.35 : .35; yield* this.to(p, b.door.x + s * .3 + c * e, b.door.z + c * .3 - s * e, { run: 1 }); p.a = b.rot + Math.PI;
    const inside = this.all.filter(q => q.inside === id); const was = this.sealed(id); if (was) yield* this.digDoor(p, id); p.diggingFor = null;
    if (was && !this.sealed(id)) {
      const mates = this.all.filter(q => q !== p && q.diggingFor === id && dist(q.x, q.z, p.x, p.z) < 2);
      this.freed(id, p, inside.filter(q => q.inside === id)); for (const m of mates) if (inside[0]) this.feel(inside[0].id, m.id, 8, 'helping to dig');
      yield { wait: 8, anim: 'cheer' };
    }
  },
  freed(id, p, inside) {
    if (!inside.length) return; const v = inside.sort((a, b) => this.like(a.id, p.id) - this.like(b.id, p.id))[0], was = this.like(v.id, p.id);
    const again = v.cool.dug > this.abs; v.cool.dug = this.abs + 400; if (!again) this.fact('dugout', { a: p.id, b: v.id }, p); for (const q of inside) { this.feel(q.id, p.id, q === v ? 26 : 16, 'being dug out of the snow'); if (!q.asleep && !q.chat) { this.say(q, this.voice(q, 'saved'), 4); this.redo(q); } }
    this.feel(p.id, v.id, 8, 'having gone to all that trouble');
    if (!again || was < -30) this.log(`${cap(p.c.short)} has dug out ${this.names(inside)}${was < -30 ? `, who had not been speaking to ${p.c.them}` : ''}.`, was < -30 ? 4 : 2, [p.id, v.id]);
    if (was < -20) v.goals.push({ k: 'apologise', who: p.id, w: 80, t: this.abs });
    else if (this.chance(.5)) v.goals.push({ k: 'gift', who: p.id, w: 48, t: this.abs });
  },
  names(l) { l = l.map(p => p.c ? p.c.short : p); return l.length < 2 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; },
  * snub(p, id, v) { const b = B[id]; yield* this.to(p, b.door.x * .8, b.door.z * .8); this.say(p, this.pick(['Looks like a hill to me.', 'I didn\'t see a door. Did you see a door?', 'Somebody else will do it.', 'Hm. Shame.']), 4); this.fact('snubbed', { a: p.id, b: v.id }, p);
    this.log(`${cap(p.c.short)} has walked past the buried door of ${v.c.short}, and saw it, and kept walking.`, 3, [p.id, v.id]); this.feel(v.id, p.id, -18, 'leaving them buried'); yield* this.stroll(p); },
  * near(p, q, d = .85) { // go and find somebody, wherever they have got to
    for (let i = 0; i < 9; i++) {
      if (q.hidden) return false; if (q.inside && q.inside === p.inside) return true;
      if (q.inside) { if (q.asleep) return false; yield* this.inn(p, q.inside); if (q.inside === p.inside) return true; continue; }
      yield* this.leave(p); if (dist(p.x, p.z, q.x, q.z) < d + .3) return true; yield { go: [q.x, q.z], near: d, until: null }; if (dist(p.x, p.z, q.x, q.z) < d + .5) return true;
    } return false;
  },
  * talkTo(p, q, topic, arg) { // find them, wait for them to be free, have it out
    if (!(yield* this.near(p, q))) return false; yield { until: () => !q.chat && !q.tum, max: 25, anim: 'idle' };
    if (q.chat || q.tum || q.asleep || p.inside !== q.inside) return false; const c = this.startChat(p, q, topic, arg); if (!c) return false; yield { until: () => !p.chat, max: 400 }; return true;
  },

  // ---- ordinary life --------------------------------------------------------------
  * sleep(p, ill) {
    yield* this.inn(p, p.c.home); if (ill) this.say(p, 'I\'m not well. I\'m not making a fuss. I\'m just telling everyone.', 4);
    p.asleep = true; const b = B[p.c.home]; const taken = this.all.filter(q => q !== p && q.asleep && q.inside === p.inside).length; p.slot = taken; p.x = b.slots[taken].x; p.z = b.slots[taken].z;
    p.act.off = () => { p.asleep = false; }; yield { until: () => (!p.asleep) || (ill ? p.ill <= .15 : p.energy > .96 && !this.bedtime(p)), max: 900, anim: 'sleep', label: ill ? 'in bed with a cold' : 'asleep' }; p.asleep = false;
    if (within(this.hour, [5, 11])) yield { wait: 8, anim: 'stretch', label: 'getting up' };
  },
  * sleepless(p) { p.mood -= .05; if (this.chance(.6)) this.say(p, this.pick(['Is it late or is it early?', 'I\'m wide awake. It\'s dark, and I\'m wide awake.', 'I could swear I just got up.', 'The clock says bed. I say otherwise.']), 4); if (this.chance(.5)) { yield* this.spot(p, this.pick(['green', 'bench', 'well', 'tree']), 1); this.fact('night', { a: p.id }, p); yield { wait: 40, anim: 'look' }; } else { yield* this.inn(p, p.c.home); yield { wait: 50, anim: 'idle', label: 'lying awake' }; } },
  * eat(p) {
    const h = this.hour, atHome = p.food < .1 || h < 6 || h > 22.8; let where = p.c.home;
    if (!atHome) { const c = [['bakery', h < 15 ? 30 + this.like(p.id, 'dorrie') * .3 : 0], ['pub', h > 11 ? 28 + this.like(p.id, 'bet') * .3 : 0], [p.c.home, 14 + this.rng() * 10]]; c.sort((a, b) => b[1] - a[1]); where = c[0][0]; }
    yield* this.inn(p, where); p.mood += .06; yield { until: dt => { p.food = Math.min(1, p.food + .03 * dt); return p.food > .97; }, max: 60, anim: 'eat', label: where === 'bakery' ? 'having a bun' : where === 'pub' ? 'having a pie' : 'having something at home' };
    if (where === 'bakery' && this.chance(.4) && this.people.dorrie.inside === 'bakery' && !this.people.dorrie.asleep) this.feel('dorrie', p.id, 2, 'eating properly');
  },
  * warmUp(p) { const c = [p.c.home, 'pub', 'bakery'].filter(i => !this.sealed(i)); c.sort((a, b) => dist(p.x, p.z, B[a].x, B[a].z) - dist(p.x, p.z, B[b].x, B[b].z)); yield* this.inn(p, c[0] || p.c.home); yield { until: () => p.warm > .9, max: 90, anim: 'warm', label: 'thawing out by a fire' }; },
  * potter(p) { yield* this.inn(p, p.c.home); yield { wait: 25 + this.rng() * 30, anim: 'idle', label: 'at home' }; },
  * pub(p) { yield* this.inn(p, 'pub'); const n = 60 + this.rng() * 80; yield { until: dt => { p.food = Math.min(1, p.food + .004 * dt); return this.hour >= 23.4 || this.hour < 12; }, max: n, anim: 'drink', label: 'at The Long Night' }; if (this.hour > 21.5 && this.chance(.25) && !this.fast) { this.say(p, this.pick(['Goodnight all! Goodnight, stool.', 'I\'m not singing. I\'m walking musically.']), 3); } },
  * visit(p, q) { p.cool['v' + q.id] = this.abs + 160; yield* this.talkTo(p, q); },
  * stroll(p) { const k = this.pick(['green', 'tree', 'well', 'bench', 'hill', 'board', 'wood']); yield* this.spot(p, k, 1.1); p.a = this.rng() * 6; yield { wait: 8 + this.rng() * 16, anim: 'look', label: 'by ' + SPOTS[k].name }; if (p.id === 'gordon' && this.mayor === 'gordon' && this.chance(.4)) { this.say(p, this.pick(['This gravel is a credit to me.', 'Somebody has moved this. Or I have.', 'I name this... corner.']), 3.5); yield { wait: 9, anim: 'point' }; } },
  * water(p) { yield* this.to(p, SPOTS.well.x + (this.rng() - .5) * .9, SPOTS.well.z + .25 + this.rng() * .3); p.a = Math.PI; yield { wait: 14, anim: 'crank', label: 'at the well' }; p.carry = 'bucket'; p.act.off = () => { p.carry = null; }; yield* this.inn(p, p.c.home); yield { wait: 6 }; },
  * sweep(p) { const b = B[p.c.home]; yield* this.to(p, b.door.x, b.door.z); let k = 0; yield { anim: 'sweep', until: dt => { k += dt; p.a = b.rot + Math.sin(k * .3); this.snow.press(b.door.x, b.door.z, .6, .02 * dt, .06); return k > 22; }, max: 30 }; },
  * board(p) { yield* this.spot(p, 'board', .5); p.a = Math.atan2(-3.9 - p.x, -1.2 - p.z); yield { wait: 14, anim: 'read', label: 'reading the noticeboard' }; if (this.laws.length && this.chance(.35)) this.say(p, this.pick(['It\'s signed, so it must be true.', 'Who voted for that? Oh. I did.', '"By order." By order of WHOM?']), 3.5); },
  * shelter(p, id) { p.blown = null; p.act.to = id; yield* this.leave(p); const b = B[id]; yield { go: [b.door.x, b.door.z], run: 1 }; if (this.sealed(id)) return; yield* this.inn(p, id); const w = this.all.filter(q => q !== p && q.inside === id); const foe = w.find(q => this.like(p.id, q.id) < -28); this.say(p, foe ? this.pick(['Oh. It would be you.', 'Any door but this one. ANY door.', 'I\'m only here for the roof.']) : this.pick(['Shut the door! Shut the DOOR!', 'Any port in a storm.', 'Don\'t mind me. It\'s raining snow.', 'Budge up, it\'s all coming down.']), 4); yield { wait: 70 + this.rng() * 50, anim: 'warm', label: 'sheltering at ' + b.name }; },
  * onIce(p) { // every thaw, somebody has to find out
    p.cool['ice' + this.day] = 1; const e = POND, a = this.rng() * 6.3; yield* this.to(p, e.x + Math.cos(a) * 2.5, e.z + Math.sin(a) * 2.5); this.say(p, { tam: 'Bet you I can get across. Bet you a stick.', wilf: 'It\'s only making that noise because it\'s friendly.', gordon: 'There is no danger whatever. I shall demonstrate.', philpott: 'Alderman! Come off that ice! ...Alderman, I am coming ON the ice.', bet: 'I\'ve carried barrels over this. Course it\'ll hold.' }[p.id], 4); yield { wait: 9, anim: 'look', label: 'considering the ice' };
    for (const [r, b] of [[.9, a], [.4, a + 1.6], [1, a + 3]]) { yield { go: [e.x + Math.cos(b) * r, e.z + Math.sin(b) * r] }; if (this.chance(this.thin * .3) && !this.iceN) { this.throughIce(p); return; } if (this.chance(.5)) this.say(p, this.pick(['It creaked. It\'s allowed to creak.', 'See? Solid.', 'Nobody breathe.']), 3); yield { wait: 5, anim: 'idle', label: 'standing on the ice, in a thaw' }; }
    yield { go: [e.x - Math.cos(a) * 2.5, e.z - Math.sin(a) * 2.5] }; this.say(p, this.pick(['And THAT is how it\'s done.', 'Never in doubt.', 'I\'ll sit down now. My legs have gone.']), 4); p.mood += .3;
  },
  * skate(p) {
    const e = POND; yield* this.to(p, e.x - 1.6, e.z - .8); p.skating = true; p.act.off = () => { p.skating = false; }; let a = Math.atan2(p.z - e.z, p.x - e.x), k = 0; const s = this.rng() < .5 ? -1 : 1;
    this.say(p, this.pick(['Watch this. Don\'t watch this.', 'Wheeee.', 'I used to be good at this. Or I dreamt it.']), 3);
    yield { anim: 'skate', until: dt => { k += dt; a += s * dt * .1; const r = 1.55 + Math.sin(k * .13) * .3, x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r; p.a = Math.atan2(x - p.x, z - p.z); p.x = x; p.z = z; p.speed = 1; this.snow.press(x, z, .12, .1, .03); return k > 55 || this.thin > .5; }, max: 70 };
    p.skating = false; p.mood += .1; if (this.chance(.3 - p.t.light * .2)) { this.fact('fell', { a: p.id }, p); this.say(p, 'I meant to do that.', 3); yield { wait: 8, anim: 'sit' }; }
  },
  * bench(p) { yield* this.to(p, SPOTS.bench.x + (this.rng() - .5) * .8, SPOTS.bench.z); p.a = Math.atan2(POND.x - p.x, POND.z - p.z); yield { wait: 24 + this.rng() * 24, anim: 'sit', label: 'sitting by the pond' }; if (p.mood < -.25 && this.chance(.6)) { this.fact('wept', { a: p.id }, p); this.log(`${cap(p.c.short)} is sitting by the pond, not looking at anything.`, 2, [p.id]); yield { wait: 16, anim: 'cry' }; p.mood += .1; } },
  * stargaze(p) { yield* this.spot(p, this.pick(['hill', 'green', 'bench']), 1.2); if (this.chance(.4)) this.say(p, this.voice(p, 'theory'), 4); yield { wait: 30, anim: 'lookup', label: 'looking up' }; },
  * enjoy(p, o) {
    const x = o.x + (this.rng() - .5) * 1.4, z = o.z + .5 + this.rng() * .4; yield* this.to(p, isSolid(x, z) ? o.x : x, isSolid(x, z) ? o.z + .7 : z); p.a = Math.atan2(o.x - p.x, o.z - p.z);
    if (this.chance(.5)) this.say(p, { slide: 'Mind out below!', treat: 'Just the one lick.', game: 'My go. It\'s MY go.', table: 'Whose drink is this? Mine, then.', bench: 'All aboard.', pet: 'Who\'s a good enormous insect?', warm: 'Ooh, that\'s warm.', party: 'Happy birthday, whoever you are!', lookout: 'I can see my house from here. It\'s there.' }[o.fx], 3);
    yield { wait: 22, anim: o.fx === 'table' || o.fx === 'bench' ? 'sit' : o.fx === 'treat' ? 'eat' : 'cheer', label: 'at ' + o.plan }; p.mood += .12;
  },
  * drowning(p) {
    p.act.off = () => { p.inwater = false; }; yield { until: () => !p.inwater, max: 60, anim: 'drown' };
    if (p.inwater) { p.inwater = false; this.say(p, 'I\'m all right. I got out. Nobody came, but I\'m all right.', 5); p.mood -= .3; }
    const e = POND, a = Math.atan2(p.z - e.z, p.x - e.x); p.x = e.x + Math.cos(a) * 2.8; p.z = e.z + Math.sin(a) * 2.8; yield* this.warmUp(p);
  },
  * rescue(p, q) {
    this.say(p, this.pick(['Hold on! I\'m coming!', 'Don\'t move! Well, move a BIT!', 'Give me your hand! Not that one!']), 3); const a = Math.atan2(q.z - POND.z, q.x - POND.x); yield* this.to(p, q.x + Math.cos(a) * .6, q.z + Math.sin(a) * .6, { run: 1 });
    if (!q.inwater) return; yield { wait: 5, anim: 'dig' }; if (!q.inwater) return; q.inwater = false; this.fact('rescued', { a: p.id, b: q.id, range: 9 }, p); this.feel(q.id, p.id, 40, 'being pulled out of the pond'); this.feel(p.id, q.id, 12, 'having pulled them out of the pond');
    this.log(`${cap(p.c.short)} has pulled ${q.c.short} out of the pond.`, 4, [p.id, q.id]); this.say(q, 'I had it under control. Thank you. Thank you.', 4); yield { wait: 8, anim: 'hug' };
  },

  // ---- jobs ------------------------------------------------------------------------
  work(p, h, add) {
    const w = this, id = p.id; this.newWork(p, h, add);
    if (this.mayor === id && id !== 'gordon' && within(h, [10, 12])) add(34, 'mayoring', 'being mayor', () => w.mayoring(p));
    if (id === 'dorrie') { if (within(h, [4, 11])) add(46, 'bake', 'baking', () => w.bake(p)); if (within(h, [8, 9.5])) add(44, 'deliver', 'delivering the bread', () => w.round(p, 'a loaf', 'basket', 3)); if (within(h, [13, 16])) add(26, 'bake', 'baking', () => w.bake(p)); }
    if (id === 'len') {
      const lit = this.lamps.filter(Boolean).length, all = LAMPS.length, dim = this.flags.dim, need = (this.dark || this.law('lampsday')) && dim !== 'all';
      if (need && lit < (dim ? all - 1 : all)) add(112, 'lamps', 'lighting the lamps', () => w.lampRound(p, true)); if (!need && lit > 0) add(70, 'lamps', 'putting the lamps out', () => w.lampRound(p, false));
      if (need && within(h, [18, 7])) add(30, 'patrol', 'on his round', () => w.patrol(p));
      if (within(h, [5, 6.6]) && !this.couples.includes('len|ragna')) add(52, 'leave', 'leaving something at the lamp', () => w.leaveGift(p, 'ragna'));
    }
    if (id === 'philpott') { if (within(h, [8, 9])) add(40, 'pray', 'saying the morning office', () => w.pray(p)); if (within(h, [13, 15.5])) add(36, 'goosewalk', 'walking the goose', () => w.gooseWalk(p)); if (within(h, [9, 17])) add(22, 'parish', 'visiting parishioners', () => w.round(p, 'a word of comfort', 'book', 2)); if (within(h, [23.4, .4])) add(64, 'thirteen', 'climbing the bell stairs', () => w.midnightBell(p)); }
    if (id === 'nesta') { if (within(h, [7, 9.6])) add(56, 'post', 'delivering the post', () => w.post(p)); if (within(h, [10, 16])) add(26, 'sort', 'sorting the post', () => w.indoors(p, 'post', 'write', 30)); if (within(h, [1, 5]) || (within(h, [21, 23]) && this.chance(.4))) add(28, 'forge', 'writing, with her tongue out', () => w.forge(p)); }
    if (id === 'peverell') { if (within(h, [9, 17])) add(30, 'mend', 'mending a clock', () => w.indoors(p, 'clocks', 'write', 35)); if (!this.mild && within(h, [11, 15])) add(32, 'measure', 'measuring the snow', () => w.measure(p)); if (within(h, [21, 1])) add(36, 'attic', 'in the attic', () => w.attic(p)); }
    if (id === 'gordon' && this.mayor === 'gordon') { if (within(h, [9, 12])) add(30, 'office', 'in session, alone', () => w.indoors(p, 'hall', 'write', 40)); if (within(h, [10, 17])) add(30, 'speech', 'making a speech', () => w.speech(p)); }
    if (id === 'bet') { if (within(h, [11, 24])) add(h >= 17 ? 68 : 38, 'bar', 'behind the bar', () => w.indoors(p, 'pub', 'wipe', 40)); }
    if (id === 'halasz') { if (within(h, [9, 16])) add(26, 'surgery', 'in surgery', () => w.indoors(p, 'surgery', 'read', 35)); const s = this.all.find(q => q.ill > .15); if (s && s !== p && !p.cool['ill' + s.id + this.day]) add(72, 'housecall', 'on a house call', () => w.houseCall(p, s)); if (this.day % 2 && within(h, [15, 18.5]) && p.edgeDay !== this.day) add(58, 'edge', 'out for a walk', () => w.edge(p)); }
    if (id === 'joss') { if (within(h, [7, 18])) add(40, 'fish', 'fishing', () => w.fish(p)); if (within(h, [2.8, 4.3])) add(88, 'nightbake', 'letting himself in round the back', () => w.nightBake(p)); }
    if (id === 'ragna') { if (within(h, [6, 15])) add(42, 'chop', 'cutting wood', () => w.chop(p)); if (within(h, [12, 18])) add(32, 'logs', 'delivering logs', () => w.round(p, 'an armful of logs', 'logs', 2)); if (within(h, [17, 19]) && p.emptyDay !== this.day) add(56, 'logs13', 'leaving wood at the empty house', () => w.logs13(p)); if (within(h, [18.6, 20.4]) && p.lampDay !== this.day && !this.couples.includes('len|ragna')) add(62, 'leave', 'leaving something at the lamp', () => w.leaveGift(p, 'len')); }
    if (p.c.kid) {
      if (within(h, [8, 19.8])) { const pals = ['tam', 'wilf', 'juno'].map(i => this.people[i]).filter(q => q !== p && q.c.kid && !q.hidden), pal = pals.length > 1 ? this.pick(pals) : pals[0] || p; const free = pal !== p && !pal.asleep && !pal.chat && !pal.hidden;
        if (free) add(38, 'play', 'up to something', () => w.play(p, pal)); if (!this.mild) add(26, 'snowball', 'choosing a target', () => w.snowball(p)); add(22, 'spy', 'spying', () => w.spy(p));
        if (id === 'wilf') add(18, 'museum', 'dusting the museum', () => w.indoors(p, 'pub', 'write', 20)); }
      if (id === 'tam' && this.wantsToWrite()) add(66, 'stamp', 'treading something into the snow', () => w.stamp(p));
    }
    if (id === 'ida') { if (within(h, [16.5, 22])) add(38, 'lantern', 'walking people home', () => w.lanternWalk(p)); if (within(h, [9, 16])) add(24, 'visits', 'saying hello to everybody', () => w.round(p, 'a hello', null, 3)); }
  },
  * indoors(p, id, anim, n) { yield* this.inn(p, id); yield { wait: n * (.7 + this.rng() * .6), anim, label: p.act.label }; },
  * bake(p) { yield* this.inn(p, 'bakery'); yield { wait: 40, anim: 'knead', label: 'up to her elbows in dough' }; },
  * round(p, what, carry, n) { // call at a few doors
    const doors = this.all.filter(q => q !== p && q.c.home !== p.c.home).map(q => q.c.home).filter((v, i, a) => a.indexOf(v) === i).sort(() => this.rng() - .5).slice(0, n); p.act.off = () => { p.carry = null; };
    for (const d of doors) { p.carry = carry; const b = B[d]; yield* this.to(p, b.door.x, b.door.z); const q = this.all.find(q => q.inside === d && !q.asleep && !q.chat); yield { wait: 4, anim: 'knock' }; if (q) { if (this.chance(.6)) this.feel(q.id, p.id, 2, what); if (this.chance(.55)) yield* this.talkTo(p, q); } }
  },
  * lampRound(p, on) {
    p.carry = 'pole'; p.act.off = () => { p.carry = null; }; const first = 7, order = LAMPS.map((_, i) => i).filter(i => this.lamps[i] !== on && !(on && i === 3 && this.flags.dim)).sort((a, b) => a === first ? -1 : b === first ? 1 : 0); let cur = null;
    while (order.length) { // love first, then whatever is nearest
      let i = order[0]; if (i !== first || !on) { i = order.reduce((m, k) => dist(p.x, p.z, LAMPS[k].x, LAMPS[k].z) < dist(p.x, p.z, LAMPS[m].x, LAMPS[m].z) ? k : m, order[0]); } order.splice(order.indexOf(i), 1); cur = LAMPS[i];
      yield* this.to(p, cur.x + .3, cur.z + .3); p.a = Math.atan2(cur.x - p.x, cur.z - p.z); yield { wait: 2.2, anim: 'raise' }; this.lamps[i] = on; this.emit('lamp', { i, on });
    }
    if (on && this.chance(.5)) this.say(p, this.voice(p, 'happy'), 3);
  },
  * patrol(p) { p.carry = 'pole'; p.act.off = () => { p.carry = null; }; for (const i of [this.pick([0, 1, 2, 3]), this.pick([4, 5, 6, 7]), 11]) { const l = LAMPS[i]; yield* this.to(p, l.x + .4, l.z + .3); yield { wait: 14, anim: 'look', label: 'on his round' }; } },
  * leaveGift(p, to) { const l = LAMPS[7]; p.carry = 'parcel'; p.act.off = () => { p.carry = null; }; yield* this.to(p, l.x + .3, l.z); yield { wait: 5, anim: 'knock', label: 'leaving something on the lamp post' }; p.carry = null; p.lampDay = this.day; this.flags.lampgift = { from: p.id, what: p.id === 'len' ? 'a pear' : 'a small carved bird', t: this.abs }; this.court('len', 'ragna', 4); this.fact('s_love', { a: p.id, b: to, range: 3 }, p); yield { wait: 6, anim: 'lookaway' }; },
  * pray(p) { yield* this.inn(p, 'chapel'); this.emit('bell', { n: 3, h: this.hour }); yield { wait: 30, anim: 'pray', label: 'addressing an empty chapel' }; if (this.chance(.3)) this.fact('s_faith', { a: p.id, range: 2 }, p); },
  * gooseWalk(p) { this.goose.st = 'follow'; this.goose.who = p.id; this.goose.t = 120; p.act.off = () => { if (this.goose.who === p.id) { this.goose.st = 'idle'; this.goose.t = 4; } }; for (const k of ['green', 'bench', 'tree']) { yield* this.spot(p, k, 1); if (this.chance(.4)) this.say(p, this.pick(['Come along, Alderman.', 'We do not hiss at Miss Pugh.', 'I put it to the goose, and the goose had no answer.', 'Between ourselves, Alderman, I have doubts.']), 3.5); yield { wait: 12, anim: 'idle', label: 'walking the goose' }; } },
  * midnightBell(p) { yield* this.inn(p, 'chapel'); yield { until: () => this.hour < 1 && this.hour > .1, max: 60, anim: 'crank', label: 'at the bell rope, counting' }; this.fact('s_bell', { a: p.id, range: 1.5 }, p); yield { wait: 6 }; },
  * post(p) {
    p.carry = 'satchel'; p.act.off = () => { p.carry = null; }; const to = ['hut', 'surgery', ...['pub', 'hall', 'clocks', 'bakery', 'chapel', 'cabin'].sort(() => this.rng() - .5).slice(0, 2)];
    for (const d of to) { const b = B[d]; yield* this.to(p, b.door.x, b.door.z); yield { wait: 4, anim: 'knock', label: 'delivering the post' }; const q = this.all.find(q => q.c.home === d); if (q) { q.mood += .1; if (d === 'surgery') this.court('nesta', 'halasz', 2); } }
  },
  * forge(p) { yield* this.inn(p, 'post'); this.fact('s_letters', { a: p.id, range: 1.5 }, p); yield { wait: 40, anim: 'write', label: 'writing a letter in somebody else\'s handwriting' }; },
  * measure(p) { p.carry = 'stick'; p.act.off = () => { p.carry = null; }; for (const k of ['green', 'tree', 'bench']) { yield* this.spot(p, k, 1.4); yield { wait: 7, anim: 'dig', label: 'measuring the snow' }; const cm = Math.round(this.snow.at(p.x, p.z) * 130); if (this.chance(.6)) this.say(p, this.pick([`${cm} centimetres.`, `${cm}. It was ${cm + 1 + Math.floor(this.rng() * 4)} yesterday. Somebody has had some.`, `${cm} centimetres, and one goose.`]), 3); } },
  * attic(p) { yield* this.inn(p, 'clocks'); p.attic = true; p.act.off = () => { p.attic = false; }; this.fact('s_globe', { a: p.id, range: 1.5 }, p); yield { wait: 18, anim: 'look', label: 'in the attic, looking into something' }; if (this.chance(.35)) { this.emit('theirshake'); this.flags.theirshake = (this.flags.theirshake || 0) + 1; yield { wait: 4, anim: 'cheer' }; this.say(p, this.pick(['Oh. Oh, I am sorry.', 'It moved. The person moved.', 'I must stop doing that.']), 4); } yield { wait: 30, anim: 'write', label: 'writing it down' }; },
  * speech(p) { yield* this.spot(p, 'green', .8); p.a = 0; for (let i = 0; i < 3; i++) { this.say(p, this.fresh1('speech', ['Friends! Constituents! Goose!', 'I have a vision, and it is of gravel.', 'Some have asked, "What does the mayor DO?" I shall move on.', 'We will dig them on the green! We will dig them on the doorsteps!', 'Ask not what your village can do for you. The office is shut.', 'I promise fewer Upsets, or better ones.', 'I see a brighter tomorrow. It is Len, with a ladder.', 'Under my leadership the snow has remained white.', 'I will now take no questions.']), 4); yield { wait: 12, anim: 'point', label: 'making a speech' }; } const crowd = this.all.filter(q => q !== p && !q.inside && dist(q.x, q.z, p.x, p.z) < 3).length; p.mood += crowd ? .1 : -.1; },
  * mayoring(p) { yield* this.inn(p, 'hall'); this.say(p, this.pick(['I don\'t know what any of these forms are for.', 'Right. First order of business: biscuits.', 'It\'s a very big chair.']), 4); yield { wait: 40, anim: 'write', label: 'being mayor' }; },
  * houseCall(p, s) { p.cool['ill' + s.id + this.day] = 1; p.carry = 'bag'; p.act.off = () => { p.carry = null; }; yield* this.inn(p, s.c.home); yield { wait: 18, anim: 'read', label: 'seeing to ' + s.c.short }; if (s.ill) { s.ill = Math.max(.01, s.ill - .5); this.fact('cured', { a: p.id, b: s.id }, p); this.feel(s.id, p.id, 10, 'the house call'); this.say(p, this.pick(['Rest, soup, and no speeches.', 'It is a cold. It is an excellent example of one.', 'Say "ah". No, I believe you. Stop now.']), 4); } },
  * edge(p) {
    p.edgeDay = this.day; yield* this.spot(p, 'edge', .4); p.a = Math.atan2(SPOTS.edge.x, SPOTS.edge.z); p.atEdge = true; p.act.off = () => { p.atEdge = false; }; this.fact('s_edge', { a: p.id, range: 4 }, p); yield { wait: 14, anim: 'touch', label: 'with his hand flat on the edge of the world' };
    this.say(p, this.pick(['Still here.', 'Good evening. It is only me again.', 'If there is a door, I would use it politely.', 'Hello? ...No. Well. Same time next week.']), 5); yield { wait: 45, anim: 'touch', label: 'with his hand flat on the edge of the world' };
  },
  * fish(p) {
    yield* this.to(p, SPOTS.icehole.x - .2, SPOTS.icehole.z + .1); p.a = Math.PI / 2; p.carry = 'rod'; p.act.off = () => { p.carry = null; }; yield { wait: 50 + this.rng() * 50, anim: 'fish', label: 'fishing' };
    const sunk = this.objects.find(o => o.st === 'sunk'); if (sunk && this.chance(.5)) { sunk.st = 'lying'; sunk.x = p.x - .9; sunk.z = p.z + .4; sunk.found = this.abs; this.say(p, this.pick(['It\'s a big un! It\'s a... I don\'t know what it is.', 'That\'s no fish. That\'s a nice change.']), 5); this.log(`Joss has caught something. It's ${THINGS[sunk.type].a}.`, 3, ['joss']); }
    else if (this.chance(.25)) this.say(p, this.pick(['Nowt.', 'Nowt again.', 'Thought I had something. It was hope.']), 3);
  },
  * nightBake(p) { p.sneak = true; p.act.off = () => { p.sneak = false; }; yield* this.inn(p, 'bakery'); this.fact('s_bread', { a: p.id, range: 1.5 }, p); this.emit('nightbake'); yield { wait: 62, anim: 'knead', label: 'baking Dorrie\'s bread' }; this.court('joss', 'dorrie', 3); yield* this.inn(p, 'hut'); },
  * chop(p) { const l = TREES.filter(t => t.x < -3.5 && t.z > 3.2), t = this.pick(l); const a = this.rng() * 6; const x = t.x + Math.cos(a) * .6, z = t.z + Math.sin(a) * .6; yield* this.to(p, x, z); p.a = Math.atan2(t.x - p.x, t.z - p.z); p.carry = 'axe'; p.act.off = () => { p.carry = null; }; yield { wait: 30 + this.rng() * 20, anim: 'chop', label: 'cutting wood' }; },
  * logs13(p) { p.emptyDay = this.day; p.carry = 'logs'; p.act.off = () => { p.carry = null; }; const b = B.empty; yield* this.to(p, b.door.x, b.door.z); yield { wait: 6, anim: 'knock', label: 'leaving wood at the empty house' }; this.flags.logs = this.abs; p.carry = null; yield { wait: 6, anim: 'look' }; },
  * play(p, q) {
    if (!(yield* this.near(p, q))) return; if (q.act && ['meeting', 'dig', 'stamp', 'sleep'].includes(q.act.name)) return; const what = this.pick(this.mild ? ['chase', 'edge'] : ['snowman', 'snowman', 'chase', 'edge']);
    if (what === 'snowman') { // two of them, one snowman, possibly libellous
      const foe = this.rudeAbout(p); const k = this.pick(['green', 'board', 'tree', 'well', 'bench']); let x = 0, z = 0, ok = 0; for (let i = 0; i < 14 && !ok; i++) { x = SPOTS[k].x + (this.rng() - .5) * 3.4; z = SPOTS[k].z + (this.rng() - .5) * 2.6; ok = !isSolid(x, z) && dist(x, z, SPOTS.bench.x, SPOTS.bench.z) > .95 && !LAMPS.some(l => dist(l.x, l.z, x, z) < .5) && !this.snowmen.some(s => dist(s.x, s.z, x, z) < 1) && dist(x, z, POND.x, POND.z) > POND.r + .4 && !(Math.abs(x - GREEN.x) < 2.6 && Math.abs(z - GREEN.z) < 1.4); }
      if (!ok) return; const m = { x, z, g: 0, of: foe ? foe.id : null, t: this.abs, by: [p.id, q.id] }; this.start(q, 'play', 'helping', this.helpAt(q, x + .5, z + .2), 40); yield* this.to(p, x - .45, z + .2); this.snowmen.push(m); if (this.snowmen.length > 5) this.snowmen.shift();
      p.a = Math.PI / 2; yield { until: dt => { m.g = Math.min(1, m.g + dt / 40); return m.g >= 1; }, max: 60, anim: 'dig', label: 'building a snowman' };
      if (foe) { this.fact('rudesnowman', { a: p.id, b: foe.id }, p); this.log(`${cap(this.names([p, q].sort((a, b) => b.id === 'tam' ? 1 : a.id === 'tam' ? -1 : 0)))} have made a snowman of ${foe.c.short}. ${this.fresh1('snm', ['It is not flattering.', `They have got the chin exactly.`, 'It is leaning, and so, they say, does the original.', `${cap(foe.c.short)} has walked past it four times without mentioning it.`, 'It has been given a turnip, and nobody will say where.', 'It is the better listener, according to Tam.'])}`, 2, [p.id, foe.id]); } else this.fact('snowman', { a: p.id, b: q.id }, p); yield { wait: 8, anim: 'cheer' };
    } else if (what === 'chase') { this.start(q, 'play', 'running away', this.runAbout(q), 40); this.say(p, 'You\'re IT!', 2.5); yield* this.runAbout(p); }
    else { yield* this.talkTo(p, q, 'plot'); }
  },
  rudeAbout(p) { const l = this.all.filter(q => !q.c.kid && this.like(p.id, q.id) < 10); return l.length && this.chance(.55) ? this.pick(l) : null; },
  * helpAt(p, x, z) { yield* this.to(p, x, z, { run: 1 }); p.a = -Math.PI / 2; yield { wait: 42, anim: 'dig', label: 'helping with the snowman' }; },
  * runAbout(p) { for (let i = 0; i < 4; i++) yield* this.spot(p, this.pick(['green', 'tree', 'well', 'board', 'bench']), 1.4, { run: 1 }); },
  * snowball(p, foe) {
    const l = this.all.filter(q => q !== p && !q.inside && !q.asleep && dist(p.x, p.z, q.x, q.z) < 9); const q = foe || (l.length ? l.sort((a, b) => this.like(p.id, a.id) - this.like(p.id, b.id))[Math.floor(this.rng() * this.rng() * l.length)] : null); if (!q || q.inside) return;
    if (this.law('nosnowball') && this.chance(.5)) { this.say(p, 'There\'s a bylaw. ...I can\'t SEE a bylaw.', 3); }
    yield* this.leave(p); yield { go: [q.x, q.z], near: 2.6, run: 1 }; if (q.inside || dist(p.x, p.z, q.x, q.z) > 4.5) return; p.a = Math.atan2(q.x - p.x, q.z - p.z); yield { wait: 3, anim: 'throw', label: 'aiming' }; this.emit('snowball', { p, q }); yield { wait: 1.6 };
    this.fact('snowball', { a: p.id, b: q.id }, q); if (this.law('nosnowball')) this.breach(p, 'nosnowball'); const cross = q.t.temper * 14 - q.t.light * 14; this.feel(q.id, p.id, -cross, 'the snowball');
    if (!q.chat && !q.tum) { if (cross > 3) { this.say(q, this.pick(['Right. RIGHT.', 'Who threw that?', 'I am an ADULT.', 'That went down my neck.']), 3); if (this.chance(.5)) q.goals.push({ k: 'snowball', who: p.id, w: 58 + q.t.temper * 20, t: this.abs }); } else { this.say(q, this.pick(['Ha! Good arm.', 'You\'ll pay for that.', 'Got me.']), 3); q.mood += .05; if (this.chance(.6)) q.goals.push({ k: 'snowball', who: p.id, w: 60, t: this.abs }); } }
    if (this.chance(.4)) this.log(`${cap(p.c.short)} has hit ${q.c.short} with a snowball.${cross > 3 ? ' It was not well received.' : ''}`, 1, [p.id, q.id]); yield { wait: 4, anim: 'cheer' };
  },
  * spy(p) { const l = this.awake.filter(q => q !== p && !q.c.kid); if (!l.length) return; const q = this.pick(l); p.sneak = true; p.act.off = () => { p.sneak = false; }; p.label = 'following ' + q.c.short; for (let i = 0; i < 4; i++) { if (q.inside) { const b = B[q.inside]; yield* this.to(p, b.door.x + .5, b.door.z + .4); yield { wait: 14, anim: 'look', label: 'listening at ' + b.name }; const inn = this.all.filter(r => r.inside === b.id); if (inn.length > 1 && this.chance(.5)) { const k = Object.values(inn[0].know).filter(k => !p.know[k.f.root]).sort((a, c) => c.at - a.at)[0]; if (k) this.learn(p, k.f, inn[0].id); } return; } yield* this.to(p, q.x, q.z, { near: 2.2 }); yield { wait: 6, anim: 'sneak', label: 'following ' + q.c.short }; } },
  * lanternWalk(p) { p.carry = 'lantern'; p.act.off = () => { p.carry = null; }; for (const k of ['thirteen', 'green', 'tree', 'well']) { yield* this.spot(p, k, .8); yield { wait: 12, anim: 'look', label: 'out with the lantern' }; } },

  // ---- things people take it into their heads to do ------------------------------------
  goalTick() {
    for (const p of this.awake) {
      p.goals = p.goals.filter(g => this.abs - g.t < (g.k === 'inspect' ? 900 : 2600) && !g.done); if (p.goals.length > 6) p.goals.sort((a, b) => b.w - a.w).splice(6);
      const drown = this.all.find(q => q.inwater); if (drown && drown !== p && !p.inside && !p.tum && p.t.brave > .35 && !(p.act && p.act.name === 'rescue') && dist(p.x, p.z, drown.x, drown.z) < 11) { if (p.chat) this.endChat(p.chat); this.start(p, 'rescue', 'running', this.rescue(p, drown), 120); continue; }
      if (p.goals.length < 3 && this.chance(.022)) {
        const ids = Object.keys(p.rel).filter(i => !this.people[i].hidden && i !== p.id); const low = ids.filter(i => p.rel[i].v < -22 && !(p.cool['peace' + i] > this.abs)), high = ids.filter(i => p.rel[i].v > 34), t = p.t;
        const r = this.rng();
        if (low.length && r < .3 + t.temper * .2 && this.abs - (p.cool.row || -9999) > 1000 && (p.cool.row = this.abs)) { const w = this.pick(low); const k = this.mild ? 'row' : p.c.kid || t.light > .4 ? 'snowball' : t.temper > .6 ? 'row' : t.honest < .45 ? 'prank' : 'row'; p.goals.push({ k, who: w, w: 46 + t.temper * 18, t: this.abs }); }
        else if (low.length && r < .62 && t.warm + t.honest > 1.15 && this.abs - (p.cool.sorry || -9999) > 900) { const w = this.pick(low), l = p.rel[w].why.filter(y => y.d < 0).pop(); if (!l || this.abs - l.t > 700) { p.cool.sorry = this.abs; p.goals.push({ k: 'apologise', who: w, w: 44 + t.warm * 20, t: this.abs }); } }
        else if (high.length && t.warm > .35 && this.abs - (p.cool.gift || -9999) > 1300 && (p.cool.gift = this.abs)) p.goals.push({ k: 'gift', who: this.pick(high), w: 34 + t.warm * 14, t: this.abs });
      }
      if (this.chance(.03)) { const sad = this.all.find(q => q !== p && q.mood < -.3 && this.like(p.id, q.id) > 5 && this.knows(p.id, 'wept', f => f.a === q.id && this.abs - f.t < 900)); if (sad && !p.goals.some(g => g.k === 'comfort')) p.goals.push({ k: 'comfort', who: sad.id, w: 60 * p.t.warm + 12, t: this.abs }); }
    }
  },
  goalGen(p, g) {
    const q = g.who && this.people[g.who]; if (q && (q.hidden || q.inwater)) return null; if (q && q.asleep && g.k !== 'prank') return null; const n = q && q.c.short;
    switch (g.k) {
      case 'tale': return this.taleGoal(p);
      case 'trip': { const e = p.stories && p.stories.length ? this.awake.filter(q => q !== p && !q.chat && !q.tum).sort((a, b) => this.like(p.id, b.id) - this.like(p.id, a.id))[p.stories.length % 3] : null; return e ? ['telling everybody about it', () => this.trippers(p, e)] : null; }
      case 'confront': return ['off to have it out with ' + n, () => this.talkTo(p, q, 'confront', g.f)];
      case 'row': return this.abs - (this.rel(p.id, g.who).row || -9999) < 900 ? null : ['off to have words with ' + n, () => this.talkTo(p, q, 'row')];
      case 'apologise': return ['working up to an apology', () => this.talkTo(p, q, 'apologise')];
      case 'tell': return ['bursting to tell ' + n + ' something', () => this.talkTo(p, q, 'gossip', g.f)];
      case 'comfort': return ['going to sit with ' + n, () => this.talkTo(p, q, 'comfort')];
      case 'court': return ['on the way to see ' + n + ', casually', () => this.talkTo(p, q, 'court')];
      case 'hat': return p.hat === p.id ? (g.done = 1, null) : ['looking for the right hat', () => this.hatBack(p, q, g)];
      case 'snowball': return q.inside || this.bedtime(p) ? null : ['getting even', () => this.snowball(p, q)];
      case 'gift': return this.bedtime(p) ? null : ['taking something to ' + n, () => this.gift(p, q)];
      case 'prank': return this.hour < 21.5 && this.hour > 6 ? null : ['up to no good', () => this.prank(p, q)];
      case 'inspect': { const o = this.objects.find(o => o.id === g.o); return !o || o.st !== 'lying' || o.fall > 0 || (this.bedtime(p) && p.t.curious < .7) ? null : ['going to look at ' + THINGS[o.type].the, () => this.inspect(p, o)]; }
      case 'fetch': { const o = this.objects.find(o => o.id === g.o); return !o || (o.st !== 'lying') ? null : ['coming to take ' + THINGS[o.type].the, () => this.fetchThing(p, o, g.idea)]; }
      case 'steal': { const o = this.objects.find(o => o.id === g.o); return !o || o.st !== 'placed' || o.owner === p.id || !(this.hour > 22 || this.hour < 5) ? null : ['not going anywhere in particular', () => this.steal(p, o, g.idea)]; }
    }
    return null;
  },
  * trippers(p, q) { yield* this.talkTo(p, q, 'trip'); if (p.stories && p.stories.length) p.goals.push({ k: 'trip', w: 70, t: this.abs }); },
  * runGoal(p, g, gen) { g.live = 1; g.done = 1; const act = p.act; if (act) { const off = act.off; } yield* gen(); },
  * hatBack(p, q) { const other = this.all.find(r => r !== p && r.hat === p.id); if (!other) { p.hat = p.id; return; } if (!(yield* this.near(p, other))) return; if (other.chat || other.asleep) return; const h = p.hat; p.hat = p.id; other.hat = h === p.id ? other.id : h; this.say(p, this.pick(['I think you\'ll find that\'s mine.', 'Hat, please.', 'Swap?']), 3); if (!other.tum) this.say(other, this.pick(['I thought it felt clever.', 'I\'d got used to it.', 'Oh! Then whose is... oh.']), 4); if (other.hat === other.id) this.feel(p.id, other.id, 3, 'the hats'); else this.fact('hat', { a: other.id, b: other.hat }, p); yield { wait: 8 }; },
  * gift(p, q) { const g = this.pick(GIFTS[p.id]); p.carry = 'parcel'; p.act.off = () => { p.carry = null; }; if (!(yield* this.near(p, q))) return; yield { until: () => !q.chat && !q.tum, max: 25 }; if (q.chat || q.asleep || p.inside !== q.inside) return; p.carry = null; this.fact('gift', { a: p.id, b: q.id, gift: g }, p); const was = this.like(q.id, p.id); this.feel(q.id, p.id, 13, g); q.mood += .25; p.mood += .1; if (SPARKS.some(s => s.includes(p.id) && s.includes(q.id))) this.court(p.id, q.id, 8); this.log(`${cap(p.c.short)} has brought ${q.c.short} ${g}.`, was < 0 ? 2 : 1, [p.id, q.id]); const c = this.startChat(p, q, 'gift', g); if (c) yield { until: () => !p.chat, max: 200 }; },
  * prank(p, q) { const b = B[q.c.home]; p.sneak = true; p.act.off = () => { p.sneak = false; }; yield* this.to(p, b.door.x, b.door.z); yield { wait: 18, anim: 'dig', label: 'shovelling snow ON to a doorstep' }; this.snow.heap(b.door.x, b.door.z, .8, .42); this.fact('snubbed', { a: p.id, b: q.id, range: 5 }, p); this.log(`Somebody has shovelled snow up against ${q.c.short}'s door in the night. It was ${p.c.short}.`, 2, [p.id]); this.feel(p.id, q.id, 8, 'having got even'); },
};
