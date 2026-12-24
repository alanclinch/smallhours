// The boxes that words come in. Everybody has an edge of their own, cut to suit them, and signs that tell YOU something are made of wood.
import { CAST } from './people.js';
import { SIGNS, svg } from './puzzles.js';
const INK = '#2a1d14', PAPER = '#fffaf0', S = 90, IN = 11, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const rough = [0, .5, 2.4, 3, 1.2, .3, 1.6, 3.4, 2.2, .6, 0, 1, 2.8, 2, .4];
// how far the edge sticks out, along a tile thirty long that joins up with the next one
const CUT = {
  zig: s => 5.5 * (1 - Math.abs((s % 10) / 5 - 1)), cog: s => { const q = s % 15; return q < 3 ? 0 : q < 5 ? (q - 3) * 2.75 : q < 11 ? 5.5 : q < 13 ? (13 - q) * 2.75 : 0; }, scallop: s => 6 * Math.sqrt(Math.max(0, 1 - ((s % 15) / 7.5 - 1) ** 2)) , crimp: s => 4.5 * Math.sqrt(Math.max(0, 1 - ((s % 7.5) / 3.75 - 1) ** 2)), wave: s => 2.6 + 2.6 * Math.sin(s / 15 * 6.2832), rough: s => rough[Math.floor(s / 2) % 15], flat: () => 2,
};
const TRIM = { // what's sewn, strung or painted along it. Drawn along the top, and turned for the other sides
  bulbs: () => { let d = ''; for (let i = 0; i < 3; i++) d += `<path d="M${i * 30} 9q15 7 30 0" fill="none" stroke="${INK}" stroke-width="1.3"/><circle cx="${15 + i * 30}" cy="14" r="3.4" fill="#ffc93d" stroke="${INK}" stroke-width="1.1"/><circle cx="${30 + i * 30}" cy="10" r="3" fill="#e2654a" stroke="${INK}" stroke-width="1.1"/>`; return d; },
  air: () => { let d = ''; for (let i = -1; i < 7; i++) d += `<path d="M${i * 15 + 4} 17l4-7h7l-4 7z" fill="${i % 2 ? '#c8553d' : '#3c6f9c'}"/>`; return d; },
  sew: c => { let d = ''; for (let i = 0; i < 9; i++) d += `<path d="M${i * 10 + 2} 17h6" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`; return d; },
  cross: c => { let d = ''; for (let i = 0; i < 6; i++) d += `<path d="M${i * 15 + 4} 13l6 6m0-6l-6 6" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`; return d; },
  line: c => `<path d="M0 16.500H90" stroke="${c}" stroke-width="2.4"/>`, two: c => `<path d="M0 15H90M0 19H90" stroke="${c}" stroke-width="1.5"/>`,
};
function frame(cut, trim, c, fill = PAPER, ink = INK) { // a picture of a box, to be cut in nine and stretched round any words
  const f = CUT[cut], P = [], R = 11, side = (turn) => { const pt = (s, o) => { let x = s, y = IN - o; for (let k = 0; k < turn; k++) [x, y] = [S - y, x]; P.push(`${x.toFixed(1)} ${y.toFixed(1)}`); }; for (let a = 0; a <= 4; a++) { const t = Math.PI + a / 4 * Math.PI / 2; let x = IN + R + Math.cos(t) * R, y = IN + R + Math.sin(t) * R; for (let k = 0; k < turn; k++) [x, y] = [S - y, x]; if (a) P.push(`${x.toFixed(1)} ${y.toFixed(1)}`); } const st = cut === 'cog' || cut === 'rough' ? 1 : cut === 'zig' ? 5 : 1.25; for (let s = 25; s <= 65.01; s += st) pt(s, f(s)); };
  for (let k = 0; k < 4; k++) side(k); const body = `<path d="M${P.join('L')}Z" fill="${fill}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>`; let t = ''; if (trim) { const d = TRIM[trim](c); for (let k = 0; k < 4; k++) t += `<g transform="rotate(${k * 90} 45 45)"><g clip-path="url(#k)">${d}</g></g>`; }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90" viewBox="0 0 90 90"><clipPath id="k"><rect x="24" y="0" width="42" height="30"/></clipPath>${body}${t}</svg>`)}")`;
}
const EDGE = { tam: ['zig', 'sew', '#a8324a', 'eye'], peverell: ['cog', 'line', '#8d7ab0', 'clock'], len: ['flat', 'bulbs', '#3f4a63', 'lamp'], philpott: ['scallop', 'two', '#7a2f45', 'book'], dorrie: ['crimp', 'line', '#d99a4e', 'loaf'], gordon: ['flat', 'two', '#c79a2e', 'hat'], nesta: ['flat', 'air', '#2f6b5e', 'letter'], bet: ['flat', 'cross', '#3b5d3a', 'mug'], wilf: ['zig', 'cross', '#d08a2e', 'kite'], halasz: ['wave', 'cross', '#5f8aa0', 'bottle'], joss: ['wave', 'two', '#4d6b7a', 'fish'], ragna: ['rough', 'sew', '#7a5a3a', 'axe'], ida: ['scallop', 'sew', '#c79a2e', 'key'], goose: ['crimp', null, '#f08a2e', null] };
const other = ['wave', 'sew', '#8a6a4a', null];
export const edgeOf = id => `var(--e-${EDGE[id] ? id : 'other'})`, inkOf = id => id === 'ida' ? '#4f86a3' : CAST[id] ? CAST[id].look.coat : '#8a6a4a';
export function cutPaper() { // once, at the start
  const r = document.documentElement.style; for (const i in EDGE) r.setProperty('--e-' + i, frame(EDGE[i][0], EDGE[i][1], EDGE[i][2])); r.setProperty('--e-other', frame(...other.slice(0, 3)));
  r.setProperty('--wood', frame('rough', 'line', '#8f5f38', '#6b4226', '#23130a')); r.setProperty('--page', frame('scallop', 'sew', '#c9a45a', '#f6ecd6')); r.setProperty('--note', frame('flat', 'sew', '#c9a45a', '#fff6d8')); r.setProperty('--medal', frame('crimp', 'line', '#a8324a', '#fff6d8'));
}
export function wallpaper(id) { const k = (EDGE[id] || other)[3]; if (!k) return 'none'; const g = svg('svg', { xmlns: 'http://www.w3.org/2000/svg', width: 150, height: 150, viewBox: '0 0 150 150' }, svg('g', { opacity: .1 }, svg('g', { transform: 'translate(38 38) rotate(-14)' }, ...SIGNS[k]()), svg('g', { transform: 'translate(113 113) rotate(12)' }, ...SIGNS[k]()))); return `url("data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(g))}")`; }
const LOUD = /^[^a-z]*[A-Z][A-Z'’]*[A-Z][^a-z]*$/;
// Words, with the shouted ones jumping about. With letters on, they come back as a list to be let out one at a time.
export function tell(node, text, letters) {
  node.textContent = ''; const out = []; text.split(' ').forEach((w, i) => {
    if (i) node.append(' '); const loud = LOUD.test(w); if (!letters) { if (!loud) node.append(w); else node.append(el('em', 'loud', w)); return; }
    const b = el('span', loud ? 'w loud' : 'w'); [...w].forEach((c, n) => { const s = el('span', 'c', c); if (loud) s.style.setProperty('--n', n); b.append(s); out.push(s); }); node.append(b); if (i || 1) out.push(null);
  }); return out;
}
export const beat = c => !c ? 1 : /[.!?]/.test(c.textContent) ? 9 : /[,:;]/.test(c.textContent) ? 5 : 1; // how long to wait after a letter
export function medallion(app, id, c = '') { const f = el('span', 'face ' + c), u = app.face(id); f.style.setProperty('--c', inkOf(id)); if (u) { const i = el('img'); i.src = u; i.alt = ''; i.draggable = false; f.append(i); } return f; }
export const BELL = '<svg viewBox="-24 -32 48 60"><path d="M-4-28h8M0-28v6M-20 14c5-6 4-14 5-22 1-9 7-14 15-14s14 5 15 14c1 8 0 16 5 22z" fill="#e8b84e" stroke="#2a1d14" stroke-width="3" stroke-linejoin="round"/><circle cy="20" r="5" fill="#2a1d14"/></svg>';
export function snow(box, n = 26) { const w = el('div', 'party'); for (let i = 0; i < n; i++) { const s = el('i'); s.style.cssText = `--x:${(Math.random() * 2 - 1).toFixed(2)};--y:${(Math.random() * .8 + .3).toFixed(2)};--r:${Math.random() * 900 - 450 | 0}deg;--d:${(Math.random() * .25).toFixed(2)}s;background:${['#e8b04c', '#a8324a', '#5f8aa0', '#6f8f55', '#fff', '#8d7ab0'][i % 6]};border-radius:${i % 3 ? 2 : 50}${i % 3 ? 'px' : '%'}`; w.append(s); } box.append(w); setTimeout(() => w.remove(), 2600); }
