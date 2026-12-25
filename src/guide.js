// The next thing to do, one thing at a time, with a finger pointing at it. For anybody who doesn't know what a ? means, and doesn't read small print.
import { B, GREEN, POND, dist, inView } from './world.js';
import { CAST } from './people.js';
import { THINGS } from './things.js';
import { HIDES } from './favours.js';
import { DOORS } from './chapter.js';
import { medallion } from './paper.js';
const $ = s => document.querySelector(s), cap = s => s[0].toUpperCase() + s.slice(1), up = i => !$(i).hidden;
const HAND = '<i></i><svg viewBox="0 0 24 24"><path d="M9 11V3.700a1.700 1.700 0 0 1 3.400 0V9l5 1.100c1.300.3 2.100 1.300 2 2.600l-.4 4.300c-.2 2.700-2.200 4.500-4.900 4.500h-1.600c-1.700 0-3.100-.7-4.100-2.100L4.600 14.700c-.6-.9-.4-1.900.4-2.500.8-.5 1.700-.3 2.400.4z"/></svg>';
const long = (s, F) => s.abs - (F.at || 0) > 300; // two minutes at it
export class Guide {
  constructor(app) { this.app = app; this.s = app.sim; this.el = $('#point'); this.el.innerHTML = HAND; this.k = null; this.t = 0; this.age = 0; this.still = 0; this.quiet = 0; this.v = app.cam.position.clone(); }
  // ---- where things are ----
  who(id) { const d = this.app.F.d[id], p = this.s.people[id], roof = p.inside && this.app.openHouse !== p.inside; return { x: d.x, y: d.y + (roof ? B[p.inside].h + 1 : 1.02 * d.h), z: d.z, up: this.app.intro.on ? 0 : 34 }; }
  on(x, z, y = .2) { return { x, z, y: this.app.G.height(x, z) + y }; }
  screen(o) { if (typeof o === 'string') { const e = $(o), r = e && e.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; } if (o.px) return [this.app.W * o.px, this.app.H * o.py]; const a = this.app, v = this.v.set(o.x, o.y, o.z).add(a.G.off).project(a.cam); return v.z > 1 ? null : [(v.x + 1) / 2 * a.W, (1 - v.y) / 2 * a.H - (o.up || 0)]; }
  // ---- what comes next ----
  step() {
    const a = this.app, s = this.s, I = a.intro, H = a.hands, b = document.body.classList, F = s.fav, C = s.riddle, calm = b.contains('calm'), T = calm ? 'Tap' : 'Click'; if (!a.started || a.ch.busy || up('#modal') || b.contains('toll') || $('#won').classList.contains('on') || $('#eyes').classList.contains('on')) return null;
    if (I.on) return null;
    if (s.question || a.tillH || b.contains('book') || a.ui.open === 'write') return null; if (a.ui.sel) { const q = a.ui.sel; if (this.sel !== q) { this.sel = q; this.selT = this.t; } if (this.t - this.selT < 14 || F && F.st === 'offer' && q.id === s.favDef.who) return null; } const G = !!s.flags.tools;
    if (this.asks()) { const n = this.door(), D = DOORS[n], h = D.spot || B[D.house]; return { k: 'door' + n, who: D.who, t: D.t + '.', sub: `${T} on ${D.on}.`, at: { x: h.x, z: h.z, y: h.y + 1.2 }, wide: 1, btns: [[D.into ? 'Join them' : 'Go in', () => a.ch.enter(n)]] }; }
    if (G && C && C.bell && !s.pieces && s.marks.length && !(F && F.st === 'on')) { const i = s.marks[0]; return { k: 'q' + i, who: i, t: `${cap(CAST[i].short)} knows something about the bell.`, sub: `${T} on ${CAST[i].them}, to hear what ${CAST[i].they}'s thinking.`, at: this.who(i), wide: 1 }; }
    if (!F) return null; const f = s.favDef, w = CAST[f.who]; if (F.st === 'offer') return G ? { k: F.id + '?', who: f.who, t: `${cap(w.short)} needs your help.`, sub: `${T} on ${w.them}.`, at: this.who(f.who), wide: 1 } : null;
    return G && this[F.id] ? this[F.id](F.v, s, a, H, calm, T) : this.stuck(F, f, s);
  }
  open(item, t, sub, k) { // whatever has to be pressed to get to something behind the hand button
    const b = document.body.classList, calm = b.contains('calm'); return calm && !b.contains('hand') ? { k: k + 1, t, sub: 'Press the hand.', at: '#d-hand', wide: 1 } : { k: k + 2, t, sub, at: item };
  }
  asks() { const n = this.door(), F = this.s.fav; return n && (!(F && F.st === 'on') || long(this.s, F) && this.shut !== 'door' + n) ? n : 0; } // a favour goes first, but not for ever. Put the story off and the favour comes back
  door() { return this.app.started && !this.app.intro.on && this.app.ch.due || 0; } // a chapter that's waiting to be played
  hide(v, s, a, H, calm, T) {
    if (!v.ready || !v.at) return null; const n = i => HIDES[v.at[i]].n; if (!v.got.includes('wilf')) return { k: 'wilf', t: `Wilf is behind ${n('wilf')}.`, sub: `${T} on him.`, at: this.who('wilf') };
    return inView(s.people.tam.x, s.people.tam.z, a.cam.position) ? { k: 'tam!', t: 'There she is!', sub: `${T} on Tam.`, at: this.who('tam') } : { k: 'tam', t: `Tam is behind ${n('tam')}.`, sub: calm ? 'Slide your finger sideways to turn the globe.' : 'Drag sideways to turn the globe.', at: { px: .5, py: .62 }, g: 'side' };
  }
  goose(v, s, a, H, calm, T) {
    if (v.to) return { k: 'g5', t: 'Here it comes.' }; if (a.ui.open !== 'pockets') return this.open('#b-pockets', 'That goose likes shiny things.', 'Open your pockets.', 'g');
    const spot = this.on(GREEN.x + .6, GREEN.z); if (H.held && H.held.g) return { k: 'g4', t: 'Now let go, over the snow.', at: spot }; if (a.armed) return { k: 'g4b', t: `Now ${T.toLowerCase()} on the snow.`, at: spot };
    const i = a.drawer().items.findIndex(i => THINGS[i].tags.some(t => ['metal', 'shiny'].includes(t))); return { k: 'g3', t: `Drag ${i < 0 ? 'something shiny' : THINGS[a.drawer().items[i]].the} out onto the snow.`, at: i < 0 ? null : `.thing:nth-child(${i + 1})`, g: 'up' };
  }
  hymn(v, s, a, H, calm) {
    const sky = { px: .5, py: calm ? .36 : .3 }; const more = t => [[t, () => { v.help = (v.help || 0) + 1; }]]; if (!v.help) return { k: 'h1', who: 'philpott', t: 'What number is the hymn?', sub: 'Every child, twice over, and one for the goose. Knock that many times on the glass.', btns: more('Give me a hint') }; if (v.help < 2) return { k: 'h2', who: 'philpott', t: 'There are two children: Tam and Wilf.', sub: 'So what\'s twice that, and one more for the goose?', btns: more('Just tell me') };
    return { k: 'h3', t: 'Knock five times.', sub: calm ? 'Quickly, one after another, on the glass.' : 'Quickly, one after another. Click on the glass, or press Tap.', at: sky };
  }
  specs(v, s, a) {
    const dark = s.hour >= 17.5 || s.hour < 6; if (!dark) return this.open('#dial', 'His spectacles only shine in the dark.', 'Drag the hands of the clock round to night.', 's'); if (document.body.classList.contains('hand')) return { k: 's3', t: 'That\'s dark enough.', sub: 'Tap on the globe to go back to it.' };
    if (this.long('specs-dark') < 25) return { k: 's4', t: 'Look for a twinkle in the snow, by a lamp.', sub: `They're near ${v.near}. Go in close, and tap on them.` }; return { k: 's5', t: 'There they are.', sub: 'Tap on them.', at: this.on(v.x, v.z), close: v };
  }
  snowed(v, s, a, H, calm) { return v.shut ? null : !v.help ? { k: 'sn0', t: 'The snow won\'t let them out.', sub: 'What would get it off the roof?', btns: [['Give me a hint', () => { v.help = 1; }]] } : { k: 'sn', t: 'Give it one really BIG shake.', sub: !calm ? 'Hold the Shake button down, then let go.' : H.needsAsk ? 'Rub the glass hard and fast, and keep going.' : 'Shake your phone hard. Or rub the glass hard and fast, and keep going.', at: calm ? { px: .5, py: .6 } : '#b-shake', g: calm ? 'shake' : 0, btns: H.needsAsk && calm ? [['Let me shake the phone', () => H.allow()]] : [] }; }
  brass(v, s, a) {
    if (s.thin > .8) { const P = { x: POND.x, z: POND.z }; if (this.k !== 'br5' && dist(a.want.tx, a.want.tz, P.x, P.z) > 2) Object.assign(a.want, { tx: P.x, tz: P.z, ty: .1, dist: 10, pitch: .85 }); return { k: 'br5', t: 'You can see it now.' }; } if (s.weather.kind === 'thaw') return { k: 'br4', t: 'The ice is melting.', sub: 'Give it a minute.' };
    return a.ui.open === 'weather' ? { k: 'br3', t: 'Choose a thaw.', at: '[data-w=thaw]' } : this.open('#b-weather', 'The ice is in the way. Melt it.', 'Change the weather.', 'br');
  }
  long(k) { if (this.lk !== k) { this.lk = k; this.lt = this.t; } return this.t - this.lt; } // seconds spent on it
  stuck(F, f, s) { // a real puzzle. Leave them to it, and then offer
    const j = F.id + F.heard.length + JSON.stringify(F.v) + F.hint; if (j !== this.j) { this.j = j; this.still = this.t; } if (this.hinted === F.id + F.hint) return { k: 'hint' + F.hint, t: s.favHints()[F.hint - 1], small: 1, x: () => { this.hinted = 0; } };
    if (this.t - this.still < 75 || F.hint >= f.hints.length || F.id === 'hide' && !F.v.ready) return null; return { k: 'stuck' + F.hint, t: 'Stuck?', btns: [['Give me a hint', () => { s.favHint(); this.hinted = F.id + F.hint; }], ['No, I\'m all right', () => { this.still = this.t + 240; }]] };
  }
  // ---- showing it ----
  tick(dt) {
    this.t += dt; const a = this.app, H = a.hands, b = document.body.classList; let n = this.step(); if (n && (this.off === n.k || this.shut === n.k)) n = null; const k = n && n.k;
    if (k !== this.k) { const had = this.k; this.k = k; this.age = 0; if (n) { this.show(n); if (n.wide && !(had || '').startsWith(k.slice(0, 1) + '#')) a.home(); if (n.close) a.flyTo(n.close); } else if (had) { H.sticky = 0; H.hush(); this.el.hidden = true; } } else if (n && H.box.hidden) this.show(n); this.age += dt; b.toggle('led', !!n);
    if (k === 'tam' && this.age > 9 && !a.dragging) a.want.yaw += dt * .32; // it'll turn itself, if you don't
    const at = n && n.at && this.screen(n.at); if (!at) { this.el.hidden = true; return; } const g = n.g || 'tap'; if (this.el.className !== g) this.el.className = g; const x = Math.max(24, Math.min(a.W - 24, at[0])), y = Math.max(24, Math.min(a.H - 24, at[1])); this.el.hidden = false; this.el.style.transform = `translate(${x}px,${y}px)`; this.xy = [x, y];
  }
  show(n) { const H = this.app.hands; H.sticky = 0; H.coach(n.t, n.sub, n.btns || [], null); H.sticky = 1; if (n.who) { H.box.prepend(medallion(this.app, n.who)); H.box.classList.add('has'); } H.box.classList.toggle('small', !!n.small); const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Leave it for now'); x.addEventListener('click', () => { if (n.x) n.x(); else if (n.k.startsWith('door')) this.shut = n.k; else this.off = n.k; }); H.box.append(x); }
  atSpot(x, y) { return !!(this.xy && !this.el.hidden && DOORS[this.door()].spot && String(this.k).startsWith('door') && Math.hypot(x - this.xy[0], y - this.xy[1]) < 60); }
  near(x, y) { return this.xy && !this.el.hidden && ['wilf', 'tam!'].includes(this.k) && Math.hypot(x - this.xy[0], y - this.xy[1]) < 85 ? this.k.slice(0, 4).replace('!', '') : null; }
}
