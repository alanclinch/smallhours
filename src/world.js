// The ground everything stands on: terrain, buildings, paths, and the snow itself.
export const R = 11;            // radius of the land inside the glass
export const N = 160;           // snow grid is N x N
export const CELL = (R * 2) / N;

export function mulberry(seed) {
  let s = seed >>> 0;
  const f = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.state = () => s;
  f.set = v => { s = v >>> 0; };
  return f;
}
const hash2 = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

export const POND = { x: 5.1, z: 4.7, r: 2.4 };
export const GREEN = { x: -1.5, z: 3.1, w: 7.4, h: 4.2 };

const face = (x, z, tx = -0.8, tz = 1.5) => Math.atan2(tx - x, tz - z);
// w = width across the front, d = depth front to back
export const BUILDINGS = [
  { id: 'chapel', name: "St Ossip's", x: -0.5, z: -7.9, w: 1.9, d: 2.7, rot: 0, h: 1.5 },
  { id: 'clocks', name: 'the clock shop', x: 4.7, z: -6.9, w: 1.7, d: 1.6, rot: -0.35, h: 1.9 },
  { id: 'post', name: 'the post office', x: -5.3, z: -6.4, w: 1.9, d: 1.6, rot: 0.45, h: 1.25 },
  { id: 'hall', name: 'the council house', x: 8.0, z: -3.2, w: 2.0, d: 1.8, rot: -1.05, h: 1.5 },
  { id: 'bakery', name: 'the bakery', x: -2.6, z: -3.5, w: 2.0, d: 1.7, rot: 0.15, h: 1.25 },
  { id: 'surgery', name: 'the surgery', x: 3.2, z: -3.4, w: 1.8, d: 1.6, rot: -0.3, h: 1.25 },
  { id: 'pub', name: 'The Long Night', x: -7.7, z: -2.1, w: 2.5, d: 1.9, rot: 1.15, h: 1.35 },
  { id: 'lamps', name: "Len's cottage", x: -8.8, z: 1.9, w: 1.5, d: 1.4, rot: 1.6, h: 1.05 },
  { id: 'cabin', name: "Ragna's cabin", x: -6.3, z: 6.5, w: 1.7, d: 1.5, rot: 2.35, h: 1.05 },
  { id: 'hut', name: "Joss's hut", x: 8.9, z: 1.6, w: 1.4, d: 1.3, rot: -1.75, h: 0.95 },
  { id: 'empty', name: 'the empty house', x: 1.9, z: 8.8, w: 1.5, d: 1.4, rot: Math.PI + 0.25, h: 1.1 },
];
export const B = {};
for (const b of BUILDINGS) {
  B[b.id] = b;
  const s = Math.sin(b.rot), c = Math.cos(b.rot);
  b.door = { x: b.x + s * (b.d / 2 + 0.42), z: b.z + c * (b.d / 2 + 0.42) };
  b.sill = { x: b.x + s * (b.d / 2 - 0.1), z: b.z + c * (b.d / 2 - 0.1) };
  // places to stand inside, in building space (x across, z towards the door)
  const w = b.w / 2 - 0.35, d = b.d / 2 - 0.35;
  b.slots = [[-w, -d], [w, -d], [0, 0], [-w, d * 0.6], [w, d * 0.6], [0, -d], [-w, -d * 0.2], [w, -d * 0.2]]
    .map(([x, z]) => ({ x: b.x + x * c + z * s, z: b.z - x * s + z * c }));
}

export const SPOTS = {
  green: { x: -1.5, z: 3.0, name: 'the green' },
  tree: { x: 0.9, z: -0.7, name: 'the big tree' },
  well: { x: 3.1, z: 0.4, name: 'the well' },
  board: { x: -3.9, z: -0.6, name: 'the noticeboard' },
  bench: { x: 2.2, z: 3.6, name: 'the pond bench' },
  icehole: { x: 5.9, z: 4.1, name: 'the ice hole' },
  wood: { x: -8.0, z: 5.0, name: 'the wood' },
  edge: { x: -2.6, z: 9.7, name: 'the edge' },
  hill: { x: 1.9, z: -8.4, name: 'the top of the hill' },
  thirteen: { x: 0.9, z: 7.2, name: 'the lamp by the empty house' },
};
export const LAMPS = [
  [-1.9, -1.6], [2.0, -1.6], [-5.6, -0.6], [-5.2, -4.6], [1.4, -5.6], [5.6, -1.6],
  [-6.4, 2.6], [-4.6, 4.6], [2.6, 2.2], [7.4, 1.2], [-1.6, 5.9], [0.9, 7.2],
].map(([x, z], i) => ({ x, z, i, lit: false }));

export function terrain(x, z) {
  let h = 1.55 * smooth(-0.5, -8.5, z) + 0.28 * smooth(3, 9, -x) + (noise(x * 0.35 + 9, z * 0.35 + 4) - 0.5) * 0.28;
  for (const b of BUILDINGS) {
    const d = dist(x, z, b.x, b.z);
    if (d < 2.3) h += (b.y - h) * (1 - smooth(1.2, 2.3, d));
  }
  const gd = Math.max(Math.abs(x - GREEN.x) / (GREEN.w / 2), Math.abs(z - GREEN.z) / (GREEN.h / 2));
  h += (0 - h) * (1 - smooth(0.85, 1.4, gd));
  const pd = dist(x, z, POND.x, POND.z);
  h += (-0.16 - h) * (1 - smooth(POND.r - 0.1, POND.r + 0.7, pd));
  return h;
}
for (const b of BUILDINGS) b.y = 0;
for (const b of BUILDINGS) { const y = terrain0(b.x, b.z); b.y0 = y; }
for (const b of BUILDINGS) b.y = b.y0;
function terrain0(x, z) {
  return 1.55 * smooth(-0.5, -8.5, z) + 0.28 * smooth(3, 9, -x) + (noise(x * 0.35 + 9, z * 0.35 + 4) - 0.5) * 0.28;
}

export const TREES = (() => {
  const r = mulberry(4211), out = [];
  const ok = (x, z, m) => {
    if (Math.hypot(x, z) > R - 0.55) return false;
    for (const b of BUILDINGS) if (dist(x, z, b.x, b.z) < 1.75 || dist(x, z, b.door.x, b.door.z) < 1.1) return false;
    if (dist(x, z, POND.x, POND.z) < POND.r + 0.5) return false;
    if (Math.abs(x - GREEN.x) < GREEN.w / 2 + 0.3 && Math.abs(z - GREEN.z) < GREEN.h / 2 + 0.3) return false;
    for (const l of LAMPS) if (dist(x, z, l.x, l.z) < 0.7) return false;
    for (const k in SPOTS) if (dist(x, z, SPOTS[k].x, SPOTS[k].z) < (k === 'wood' || k === 'edge' ? 0.7 : 1.1)) return false;
    for (const t of out) if (dist(x, z, t.x, t.z) < m) return false;
    return true;
  };
  for (let i = 0; i < 900 && out.length < 16; i++) { // the wood
    const a = r() * 7, d = Math.sqrt(r()) * 3.4, x = -7.2 + Math.cos(a) * d, z = 6.0 + Math.sin(a) * d;
    if (ok(x, z, 0.85)) out.push({ x, z, s: 0.8 + r() * 0.6, k: 0 });
  }
  for (let i = 0; i < 1500 && out.length < 44; i++) { // the rim
    const a = r() * 7, d = R - 0.6 - r() * r() * 3.2, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z > 6 && x > -3 && r() < 0.6) continue;
    if (ok(x, z, 1.0)) out.push({ x, z, s: 0.6 + r() * 0.7, k: r() < 0.22 ? 1 : 0 });
  }
  return out;
})();

export const ix = (x, z) => {
  const i = clamp(Math.floor((x + R) / CELL), 0, N - 1), j = clamp(Math.floor((z + R) / CELL), 0, N - 1);
  return j * N + i;
};

// ---- walking ---------------------------------------------------------------
const M = 80, MC = (R * 2) / M;
const solid = new Uint8Array(M * M);
const near = new Float32Array(M * M);
for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
  const x = -R + (i + 0.5) * MC, z = -R + (j + 0.5) * MC, k = j * M + i;
  if (Math.hypot(x, z) > R - 0.35) solid[k] = 1;
  for (const b of BUILDINGS) {
    const s = Math.sin(b.rot), c = Math.cos(b.rot), dx = x - b.x, dz = z - b.z;
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (Math.abs(lx) < b.w / 2 + 0.22 && Math.abs(lz) < b.d / 2 + 0.22) solid[k] = 1;
  }
  for (const t of TREES) if (dist(x, z, t.x, t.z) < 0.32) solid[k] = 1;
  if (dist(x, z, SPOTS.tree.x, SPOTS.tree.z - 0.6) < 0.6) solid[k] = 1;
  if (dist(x, z, SPOTS.well.x, SPOTS.well.z - 0.55) < 0.42) solid[k] = 1;
  if (dist(x, z, SPOTS.icehole.x + 0.35, SPOTS.icehole.z) < 0.22) solid[k] = 1;
}
// In the warm months the pond is water, and there's only the jetty to stand on.
export const JETTY = [[7.35, 3.0], [5.65, 4.28]]; const dry = solid.slice(); export const HIVES = [[-2.95, 7.9], [-2.2, 8.05], [-1.5, 7.85]];
export function setWater(on, bees) {
  solid.set(dry); if (bees) for (const [x, z] of HIVES) { const i = Math.floor((x + R) / MC), j = Math.floor((z + R) / MC); solid[j * M + i] = 1; }
  if (!on) return; const [a, b] = JETTY, L = dist(...a, ...b), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = -R + (i + 0.5) * MC, z = -R + (j + 0.5) * MC; if (dist(x, z, POND.x, POND.z) > POND.r - 0.1) continue; const t = clamp((x - a[0]) * ux + (z - a[1]) * uz, 0, L); solid[j * M + i] = dist(x, z, a[0] + ux * t, a[1] + uz * t) < 0.3 ? 0 : 1; }
}
export const isSolid = (x, z) => {
  const i = Math.floor((x + R) / MC), j = Math.floor((z + R) / MC);
  return i < 0 || j < 0 || i >= M || j >= M || solid[j * M + i] === 1;
};
const G = new Float32Array(M * M), from = new Int32Array(M * M), closed = new Uint8Array(M * M);
export function findPath(x0, z0, x1, z1, snow) {
  const cl = v => clamp(Math.floor((v + R) / MC), 0, M - 1);
  let s = cl(z0) * M + cl(x0), t = cl(z1) * M + cl(x1);
  if (solid[t]) t = nearestFree(t); if (solid[s]) s = nearestFree(s);
  G.fill(1e9); closed.fill(0); from.fill(-1);
  const hx = t % M, hz = (t / M) | 0, heap = [[0, s]];
  const push = (f, k) => { let i = heap.push([f, k]) - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
  G[s] = 0;
  while (heap.length) {
    const [, k] = pop(); if (closed[k]) continue; closed[k] = 1; if (k === t) break;
    const i = k % M, j = (k / M) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= M || b >= M) continue;
      const q = b * M + a; if (solid[q] || closed[q]) continue;
      if (di && dj && (solid[j * M + a] || solid[b * M + i])) continue;
      const x = -R + (a + 0.5) * MC, z = -R + (b + 0.5) * MC;
      const g = G[k] + (di && dj ? 1.414 : 1) * (1 + snow[ix(x, z)] * 3.2);
      if (g < G[q]) { G[q] = g; from[q] = k; push(g + Math.hypot(a - hx, b - hz), q); }
    }
  }
  if (from[t] < 0) return [{ x: x1, z: z1 }];
  const out = []; for (let k = t; k !== s && k >= 0; k = from[k]) out.push({ x: -R + (k % M + 0.5) * MC, z: -R + (((k / M) | 0) + 0.5) * MC });
  out.reverse(); if (out.length) out[out.length - 1] = isSolid(x1, z1) ? out[out.length - 1] : { x: x1, z: z1 };
  // drop the middle points of straight runs so people don't walk like chess pieces
  const res = []; for (let i = 0; i < out.length; i++) if (i % 2 === 0 || i === out.length - 1) res.push(out[i]);
  return res.length ? res : [{ x: x1, z: z1 }];
}
function nearestFree(k) {
  const i = k % M, j = (k / M) | 0;
  for (let r = 1; r < 14; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < M && b < M && !solid[b * M + a]) return b * M + a;
  } return k;
}

// ---- snow ------------------------------------------------------------------
export class Snow {
  constructor() {
    this.d = new Float32Array(N * N);      // depth
    this.ink = new Float32Array(N * N);    // how trodden it looks
    this.air = 0;                          // snow currently in the air
    this.goal = new Float32Array(N * N);   // where the airborne snow wants to land
    this.base = new Float32Array(N * N);
    this.roof = 1;
    this.inside = new Uint8Array(N * N);
    let n = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -R + (i + 0.5) * CELL, z = -R + (j + 0.5) * CELL, k = j * N + i;
      if (Math.hypot(x, z) < R) { this.inside[k] = 1; n++; }
      this.base[k] = terrain(x, z);
      this.d[k] = this.inside[k] ? 0.2 + noise(x * 1.1, z * 1.1) * 0.13 : 0.2;
    }
    this.count = n; this.settleDrift(0.6, 0.8);
  }
  at(x, z) { return this.d[ix(x, z)]; }
  settleDrift(dx, dz) { // work out where the wind would leave it
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; this.dx = dx; this.dz = dz;
    const ph = Math.random() * 100; let sum = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i; if (!this.inside[k]) { this.goal[k] = 0; continue; }
      const x = -R + (i + 0.5) * CELL, z = -R + (j + 0.5) * CELL;
      let g = 0.45 + noise(x * 0.8 + ph, z * 0.8) * 0.9;
      for (const b of BUILDINGS) {
        const ex = x - b.x, ez = z - b.z, d = Math.hypot(ex, ez);
        if (d < 2.4 && d > 0.3) { // piles against the side facing the drift
          const facing = -(ex * dx + ez * dz) / d;
          g += Math.max(0, facing) ** 1.5 * 3.4 * (1 - smooth(1.1, 2.4, d));
          g -= Math.max(0, -facing) * 0.35 * (1 - smooth(1.1, 2.4, d));
        }
      }
      if (dist(x, z, POND.x, POND.z) < POND.r) g *= 0.45;
      this.goal[k] = Math.max(0.05, g); sum += this.goal[k];
    }
    const s = this.count / sum; for (let k = 0; k < N * N; k++) this.goal[k] *= s;
  }
  lift(p) { // shake: snow leaves the ground
    let up = 0;
    for (let k = 0; k < N * N; k++) if (this.inside[k]) { const t = this.d[k] * p; this.d[k] -= t; up += t; this.ink[k] *= 1 - p; }
    this.air += up / this.count; this.roof = Math.max(0, this.roof - p);
  }
  settle(dt, rate = 0.012) { // dt in village minutes
    if (this.air > 0.0004) {
      const a = Math.min(this.air, this.air * rate * dt * 2.2 + 0.0006 * dt); this.air -= a;
      for (let k = 0; k < N * N; k++) if (this.inside[k]) { this.d[k] += a * this.goal[k]; this.ink[k] *= 1 - Math.min(1, a * 9); }
      this.roof = Math.min(1.35, this.roof + a * 3.4);
    }
  }
  add(a) { // plain snowfall (or thaw, when negative)
    for (let k = 0; k < N * N; k++) if (this.inside[k]) {
      const t = a > 0 ? a * (0.6 + 0.4 * this.goal[k]) : a;
      this.d[k] = clamp(this.d[k] + t, 0.015, 1.4); if (a > 0) this.ink[k] *= 1 - Math.min(1, a * 9);
    }
    this.roof = clamp(this.roof + a * 3, 0, 1.4);
  }
  relax() { // deep snow slumps, so nothing piles up for ever
    const d = this.d;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i; if (!this.inside[k]) continue;
      if (d[k] > 0.34) d[k] -= (d[k] - 0.34) * 0.012;
      const m = (d[k - 1] + d[k + 1] + d[k - N] + d[k + N]) / 4;
      if (this.ink[k] < .12 && m > .12) d[k] += (m - d[k]) * .045;
      if (Math.abs(m - d[k]) > 0.16) d[k] += (m - d[k]) * 0.2;
    }
  }
  press(x, z, r, amt, floor = 0.05) {
    const c = Math.ceil(r / CELL), i0 = Math.floor((x + R) / CELL), j0 = Math.floor((z + R) / CELL);
    for (let j = j0 - c; j <= j0 + c; j++) for (let i = i0 - c; i <= i0 + c; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const q = Math.hypot(-R + (i + 0.5) * CELL - x, -R + (j + 0.5) * CELL - z); if (q > r) continue;
      const k = j * N + i, f = 1 - (q / r) ** 2;
      if (this.d[k] > floor) this.d[k] += (floor - this.d[k]) * Math.min(1, amt * f * 1.4);
      this.ink[k] = Math.min(1, this.ink[k] + amt * f);
    }
  }
  heap(x, z, r, amt) {
    const c = Math.ceil(r / CELL), i0 = Math.floor((x + R) / CELL), j0 = Math.floor((z + R) / CELL);
    for (let j = j0 - c; j <= j0 + c; j++) for (let i = i0 - c; i <= i0 + c; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const q = Math.hypot(-R + (i + 0.5) * CELL - x, -R + (j + 0.5) * CELL - z); if (q > r) continue;
      this.d[j * N + i] += amt * (1 - (q / r) ** 2); this.ink[j * N + i] *= 0.3;
    }
  }
  bury(x, z, r, h) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (!this.inside[k]) continue; const d = Math.hypot(-R + (i + .5) * CELL - x, -R + (j + .5) * CELL - z); if (d < r) { this.d[k] = Math.min(1.3, this.d[k] + h * (1 - (d / r) ** 3)); this.ink[k] *= .2; } } }
  doorDepth(b) { let s = 0; for (const [a, c] of [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]]) s += this.at(b.door.x + a, b.door.z + c); return s / 5; }
}

// 5x7 letters, for treading into the snow
export const FONT = {};
const F = `A01110100011000111111100011000110001B11110100011000111110100011000111110C01110100011000010000100001000101110D11110100011000110001100011000111110E11111100001000011110100001000011111F11111100001000011110100001000010000G01110100011000010111100011000101111H10001100011000111111100011000110001I01110001000010000100001000010001110J00111000100001000010000101001001100K10001100101010011000101001001010001L10000100001000010000100001000011111M10001110111010110101100011000110001N10001110011010110011100011000110001O01110100011000110001100011000101110P11110100011000111110100001000010000Q01110100011000110001101011001001101R11110100011000111110101001001010001S01111100001000001110000010000111110T11111001000010000100001000010000100U10001100011000110001100011000101110V10001100011000110001100010101000100W10001100011000110101101011101110001X10001100010101000100010101000110001Y10001100010101000100001000010000100Z11111000010001000100010001000011111?01110100010000100010001000000000100!00100001000010000100001000000000100.00000000000000000000000000000000100'00100001000000000000000000000000000001110100011001110101110011000101110100100011000010000100001000010001110201110100010000100010001000100011111301110100010000100110000011000101110400010001100101010010111110001000010511111100001111000001000011000101110601110100001000011110100011000101110711111000010001000100001000010000100801110100011000101110100011000101110901110100011000101111000010000101110`;
for (let i = 0; i + 36 <= F.length; i += 36) FONT[F[i]] = F.slice(i + 1, i + 36);
export function writePoints(text) { // the footsteps needed to write something on the green
  const lines = text.toUpperCase().split('\n'), pts = [];
  const cols = Math.max(...lines.map(l => l.length)), lh = lines.length > 1 ? 9 : 7;
  const u = Math.min(GREEN.w / (cols * 6 - 1), GREEN.h / (lines.length * lh), 0.24);
  const H = (lines.length * lh - (lines.length > 1 ? 2 : 0)) * u;
  lines.forEach((l, li) => {
    const W = (l.length * 6 - 1) * u;
    for (let c = 0; c < l.length; c++) {
      const g = FONT[l[c]]; if (!g) continue;
      for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) { const qq = r % 2 ? 4 - q : q;
        if (g[r * 5 + qq] === '1') pts.push({ x: GREEN.x - W / 2 + (c * 6 + qq + 0.5) * u, z: GREEN.z - H / 2 + (li * lh + r + 0.5) * u, u }); }
    }
  });
  return pts;
}

// ---- can you see them from there? For hide and seek --------------------------------------------
const FIRS = [...TREES.filter(t => !t.k).map(t => [t.x, t.z, .62 * t.s, 2.1 * t.s]), [SPOTS.tree.x, SPOTS.tree.z - .6, 1, 3.2]];
const inWay = (x, y, z) => {
  for (const b of BUILDINGS) { const s = Math.sin(b.rot), c = Math.cos(b.rot), dx = x - b.x, dz = z - b.z, lx = Math.abs(dx * c - dz * s), lz = Math.abs(dx * s + dz * c), w = b.w / 2; if (lx < w && lz < b.d / 2 && y < b.y + b.h + .7 * (1 - lx / w)) return true; }
  for (const [tx, tz, r, h] of FIRS) { const d = dist(x, z, tx, tz); if (d < r) { const k = y - terrain(tx, tz); if (k > .15 && k < h && d < r * (1 - k / h)) return true; } }
  const b = SPOTS.board; if (Math.abs(x - b.x) < .47 && Math.abs(z - b.z + .55) < .06) { const k = y - terrain(b.x, b.z - .55); if (k > .48 && k < 1.12) return true; }
  return dist(x, z, SPOTS.well.x, SPOTS.well.z - .55) < .34 && y - terrain(SPOTS.well.x, SPOTS.well.z - .55) < .38;
};
export const inView = (x, z, cam) => { // any bit of a child: boots, middle, hat, or either side
  const y0 = terrain(x, z); for (const [h, k] of [[.15, 0], [.4, 0], [.62, 0], [.35, .17], [.35, -.17]]) { const D = Math.hypot(cam.x - x, cam.z - z) || 1, px = x + (cam.z - z) / D * k, pz = z - (cam.x - x) / D * k, L = Math.hypot(D, cam.y - y0 - h); let ok = true; for (let s = .12; s < L && ok; s += .07) if (inWay(px + (cam.x - px) * s / L, y0 + h + (cam.y - y0 - h) * s / L, pz + (cam.z - pz) * s / L)) ok = false; if (ok) return true; } return false;
};
