// Hands on the glass: rapping it, picking it up and rattling it, shaking the phone, and dropping things in off the end of a finger.
const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TOUCH = matchMedia('(pointer:coarse)').matches;
const get = k => { try { return localStorage.getItem('smallhours.' + k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem('smallhours.' + k, v); } catch (e) { /* a private window */ } };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const LIFT = 46; // the thing hangs this far above the finger, so that you can see where it's going
const PHONE = '<svg viewBox="0 0 60 44" aria-hidden="true"><g><rect x="19" y="3" width="22" height="38" rx="4"/><circle cx="30" cy="20" r="6.500"/><path d="M25.500 30h9l-1.400-4h-6.200z"/></g><path class="w" d="M12 13q-4 9 0 18M5 9q-6 13 0 26M48 13q4 9 0 18M55 9q6 13 0 26"/></svg>';
export class Hands {
  constructor(app) {
    this.app = app; this.touch = TOUCH; this.buttons = !TOUCH || get('buttons') === '1'; this.mode(); this.box = $('#coach'); if (!TOUCH || !('DeviceMotionEvent' in window)) return;
    this.sense = 1; this.askFor = typeof DeviceMotionEvent.requestPermission === 'function' ? DeviceMotionEvent.requestPermission.bind(DeviceMotionEvent) : null; this.allowed = !this.askFor; addEventListener('devicemotion', e => this.felt(e));
  }
  mode() { document.body.classList.toggle('hands', !this.buttons); document.body.classList.toggle('calm', TOUCH); }
  // ---- what there is to press, which turns up as they need it ----
  dock() {
    const b = document.body.classList, set = k => { for (const [c, i] of [['hand', '#d-hand'], ['book', '#d-book']]) { b.toggle(c, c === k); $(i).setAttribute('aria-expanded', c === k); } if (k) this.hush(); }; this.fold = () => { if (b.contains('hand') || b.contains('book')) set(null); $('#d-hand').setAttribute('aria-expanded', !!this.app.ui.open); };
    $('#d-hand').addEventListener('click', () => { $('#d-hand').classList.remove('new'); this.app.snd.clack(); if (this.app.ui.open) { this.app.ui.tray(null); this.fold(); } else set(b.contains('hand') ? null : 'hand'); }); $('#d-book').addEventListener('click', () => { $('#d-book').classList.remove('new'); this.app.snd.clack(); if (this.app.ui.open) this.app.ui.tray(null); set(b.contains('book') ? null : 'book'); });
    if (TOUCH) { $('#top').prepend($('#b-post')); $('#top').append($('#b-sound')); $('#top').addEventListener('click', e => { if (e.target.id !== 'b-sound') this.fold(); }); for (const i of ['pockets', 'write', 'weather']) $('#b-' + i).addEventListener('click', () => { $('#b-' + i).classList.remove('new'); this.fold(); }); } this.tools();
  }
  tools() { const t = this.app.sim.flags.tools; for (const k of ['pockets', 'write', 'weather', 'clock', 'book']) document.body.classList.toggle('no-' + k, !!t && !t[k]); }
  has(k) { const t = this.app.sim.flags.tools; return !t || !!t[k]; }
  give(k, say) { // here's another thing you can do
    const t = this.app.sim.flags.tools; if (!t || t[k]) return false; t[k] = 1; this.tools(); const b = $(k === 'book' ? '#d-book' : '#d-hand'); if (say) { b.classList.add('new'); $({ clock: '#dial', book: '#b-notes' }[k] || '#b-' + k).classList.toggle('new', k !== 'book' && k !== 'clock'); } return true;
  }
  giveAll() { let n = 0; for (const k of ['pockets', 'write', 'weather', 'clock', 'book']) if (this.give(k)) n++; return n; }
  setButtons(on) { this.buttons = on; put('buttons', on ? '1' : '0'); this.mode(); }
  buzz(n) { if (TOUCH && navigator.vibrate) navigator.vibrate(n); }
  // ---- shaking the phone ----
  get needsAsk() { return !!this.sense && !this.allowed; }
  allow() { // iPhones want asking, only from a press, and again every time Safari starts afresh
    if (!this.needsAsk) return Promise.resolve(true); return this.askFor().then(r => { this.allowed = r === 'granted'; put('motion', this.allowed ? 'yes' : 'no'); return this.allowed; }).catch(() => false);
  }
  again() { if (this.needsAsk && get('motion') === 'yes') this.allow(); }
  felt(e) {
    let a = e.acceleration; if (!a || a.x === null) { const g = e.accelerationIncludingGravity; if (!g || g.x === null) return; const r = this.rest || (this.rest = { x: g.x, y: g.y, z: g.z }); for (const k of ['x', 'y', 'z']) r[k] += (g[k] - r[k]) * .08; a = { x: g.x - r.x, y: g.y - r.y, z: g.z - r.z }; }
    this.allowed = true; const app = this.app, m = Math.hypot(a.x, a.y, a.z); if (!app.started || document.hidden || !$('#modal').hidden || app.ui.open === 'write') return; if (m > 4) { const k = .05, V = app.G.shakeV; V.x += clamp(a.x, -25, 25) * k; V.y += clamp(a.y, -25, 25) * k * .7; V.z += clamp(a.z, -25, 25) * k * .5; app.G.off.clampLength(0, 5); }
    const n = performance.now(); if (m < 11 || n - (this.fAt || 0) < 60) return; const p = this.fp; if (p && n - this.fAt < 600 && a.x * p.x + a.y * p.y + a.z * p.z > 0) { this.fp = a; return; } this.fp = a; this.fAt = n; this.rattle(clamp((m - 7) / 18, .2, 1), clamp(a.x / 20, -1, 1), clamp(a.y / 20, -1, 1), 'phone');
  }
  // ---- there, and back, and there, and back ----
  rattle(v, dx, dz, how) { // one swing of it. Three or more in a row is a shake, and it gets bigger the longer you go on
    const app = this.app, r = this.rat || (this.rat = { n: 0, v: 0 }); r.n++; r.v += v; r.dx = dx; r.dz = dz; r.how = how; app.snd.start(); app.snd.slosh(v); if (r.n > 1) { app.G.burst(v * .3, dx * .3, dz * .3); this.buzz(Math.round(6 + v * 12)); } clearTimeout(this.ratT); if (r.n > 7) this.rattled(); else this.ratT = setTimeout(() => this.rattled(), 280);
  }
  rattled() { clearTimeout(this.ratT); const r = this.rat; this.rat = null; if (!r || r.n < 3 || !this.app.started) return; const p = clamp(r.v / r.n * (.4 + r.n * .11), .22, 1); this.app.doShake(p, r.dx, r.dz); if (r.how === 'finger') this.offer(); }
  swing(x, y, dt, n) { // a finger going back and forth. True once it's plainly a rattle and not somebody looking round
    const w = this.sw; if (!w) { this.sw = { x, y, x0: x, y0: y, t: n, dx: 0, dy: 0, turns: 0, last: n }; return false; } const dx = x - w.x, dy = y - w.y; w.x = x; w.y = y; if (n - w.last > 600) w.turns = 0;
    if (dx * w.dx + dy * w.dy < 0 && Math.abs(dx) + Math.abs(dy) > 1) { const l = Math.hypot(w.dx, w.dy), t = Math.max(8, n - w.t), sp = l / t; if (l > 24 && t < 330 && sp > .32) { w.turns++; w.last = n; const a = this.app.yaw, v = clamp((sp - .2) / 1.3, .2, 1); if (w.turns > 1) this.rattle(v, w.dx / l * Math.cos(a), -w.dx / l * Math.sin(a) - w.dy / l * .3, 'finger'); } else if (l > 10) w.turns = 0; w.dx = dx; w.dy = dy; w.t = n; } else { w.dx += dx; w.dy += dy; }
    return w.turns > 1;
  }
  still() { this.sw = null; }
  offer() { // they've got the idea; on an iPhone, the phone itself can do it if they say so. Asked once.
    if (!this.needsAsk || get('motion') || this.app.intro.on) return; put('motion', 'asked'); setTimeout(() => this.coach('You can shake the phone itself, too.', 'Your phone will ask if that\'s all right.', [['Let me shake it', () => this.allow()], ['No thanks', null]]), 4500);
  }
  // ---- rapping ----
  ripple(x, y, n) { const r = el('i', 'rip'); r.style.left = x + 'px'; r.style.top = y + 'px'; if (n > 1) r.append(el('b', '', String(n))); document.body.append(r); setTimeout(() => r.remove(), 900); this.buzz(14); }
  // ---- out of your pocket, and in ----
  carry(b, id, i, src, pick) { // drag it, or just tap it. Taps are taken here too, because some phones lose the click after a drag
    b.addEventListener('click', () => { if (performance.now() - (this.putDown || -1e4) > 500) pick(); });
    b.addEventListener('pointerdown', e => { if (e.button > 0 || this.held) return; this.held = { x: e.clientX, y: e.clientY, p: e.pointerId, id, i, src, b, pick }; });
    b.addEventListener('pointermove', e => { const h = this.held; if (!h || h.p !== e.pointerId) return; if (!h.g) { if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < 10) return; this.lift(h, e); } this.over(e.clientX, e.clientY); });
    b.addEventListener('pointerup', e => this.let(e, true)); b.addEventListener('pointercancel', e => this.let(e, false)); b.addEventListener('dragstart', e => e.preventDefault());
  }
  lift(h, e) { try { h.b.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } h.g = el('img', 'carried'); h.g.src = h.src; h.g.alt = ''; document.body.append(h.g); document.body.classList.add('carrying'); this.app.arm(h.id, h.i); this.app.snd.pop(620); this.buzz(10); }
  over(x, y) { const h = this.held, a = this.app; h.g.style.transform = `translate(${x - 36}px,${y - LIFT - 62}px)`; a.mx = x; a.my = y - LIFT; h.g.classList.toggle('no', !a.ground(a.mx, a.my)); }
  let(e, ok) {
    const h = this.held; if (!h || h.p !== e.pointerId) return; this.held = null; if (!h.g) { if (ok) { this.putDown = performance.now(); h.pick(); } return; } h.g.remove(); document.body.classList.remove('carrying'); this.putDown = performance.now(); const a = this.app, g = ok && a.ground(e.clientX, e.clientY - LIFT); a.mx = null;
    if (g) { a.dropAt(g.x, g.z); this.buzz(18); if (a.ui.open === 'pockets') a.ui.tray(null); } else { a.arm(null); a.ui.pockets(); }
  }
  // ---- showing how ----
  coach(t, sub, btns = [], pic = 'phone') {
    if (this.sticky) return; this.box.classList.remove('small', 'has');
    const c = this.box; c.textContent = ''; if (pic) { const p = el('div', 'pic'); if (pic === 'phone') p.innerHTML = PHONE; else { p.classList.add('finger', pic); p.append(el('i')); if (pic === 'pinch') p.append(el('i')); } c.append(p); } c.append(el('b', '', t)); if (sub) c.append(el('span', '', sub)); if (btns.length) { const r = el('div', 'row'); for (const [n, f] of btns) { const b = el('button', f ? '' : 'two', n); b.addEventListener('click', () => { this.hush(); if (f) f(); }); r.append(b); } c.append(r); } c.hidden = false; this.boxAt = performance.now();
  }
  aside() { if (!this.sticky && !this.app.intro.on && !this.box.hidden && performance.now() - this.boxAt > 2500) this.hush(); } // read, and got on with something else
  hush() { this.box.hidden = true; }
  kite(stage) { // the first shake anybody does. Stage 1 says how, stage 2 will do it for them
    if (this.buttons) return; const b = []; if (this.needsAsk && get('motion') !== 'no') b.push(['Let me shake the phone', () => { this.allow().then(() => this.app.intro.stuck && this.kite(stage)); }]); if (stage > 1) b.push(['Do it for me', () => this.app.doShake(.7, 1, .2)]);
    this.coach('Shake it!', this.needsAsk ? 'Rub the glass quickly from side to side.' : this.sense ? 'Shake your phone. Or rub the glass quickly from side to side.' : 'Rub the glass quickly from side to side.', b);
  }
  moved() { // for somebody who had the buttons last time
    if (!TOUCH || get('tidy')) return; const old = get('hands'); put('tidy', '1'); put('hands', '1'); if (!this.app.returning) return; const go = () => { if (!$('#modal').hidden || this.app.ui.sel || this.sticky) return setTimeout(go, 1500); const tidy = 'Pockets, writing, the weather and the clock are behind the hand. The notebook and the paper are behind the book.';
      if (old || this.buttons) this.coach('We\'ve tidied up.', tidy, [['All right', () => {}]], 'tap'); else this.coach('We\'ve tidied up.', tidy + ' To shake it, ' + (this.needsAsk ? '' : 'shake your phone, or ') + 'rub the glass quickly from side to side. To knock, rap on it twice.', this.needsAsk ? [['Let me shake the phone', () => this.allow()], ['All right', null]] : [['All right', () => {}]]); }; setTimeout(go, 2600);
  }
  settings() { // at the back of the notebook
    if (!TOUCH) return null; const d = el('div', 'hset'); if (this.needsAsk) { const a = el('button', 'quiet', 'Let me shake the phone'); a.addEventListener('click', () => this.allow().then(ok => { a.textContent = ok ? 'Done. Give it a shake.' : 'Your phone said no. Close the browser and open this again if you change your mind.'; })); d.append(a); }
    const b = el('button', 'quiet'), t = () => { b.textContent = this.buttons ? 'Hide the Shake and Tap buttons' : 'Show Shake and Tap as buttons'; }; t(); b.addEventListener('click', () => { this.setButtons(!this.buttons); t(); }); d.append(b); return d;
  }
}
