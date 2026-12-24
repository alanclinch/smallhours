// The bits and pieces that belong to the puzzles, and that stay put once you've solved them.
import * as T from 'three';
import { Kit } from './gfx.js';
import { SPOTS } from './world.js';
const S = f => { const k = new Kit(); f(k); return k.mesh({ smooth: 1 }); };
const TOP = { x: SPOTS.tree.x - .42, y: 2.35, z: SPOTS.tree.z + .05 }, PEG = { x: -4.1, z: 3.4 };
export class Props {
  constructor(g, floor) { this.g = g; this.floor = floor; }
  kite() {
    const o = new T.Group(), sh = new T.Shape(); sh.moveTo(0, .62); sh.lineTo(.4, .12); sh.lineTo(0, -.6); sh.lineTo(-.4, .12); sh.closePath(); const sail = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshLambertMaterial({ color: '#e8b04c', emissive: '#5a3a08', side: T.DoubleSide })); sail.castShadow = true;
    o.add(sail, S(k => { k.box('#7a2a22', .035, 1.22, .03, 0, .01, .015); k.box('#7a2a22', .8, .035, .03, 0, .12, .015); k.ball('#c8403a', .07, .14, -.12, .02, 1, 1, .4, 8); k.ball('#c8403a', .07, -.14, -.12, .02, 1, 1, .4, 8); })); this.tail = []; for (let i = 0; i < 6; i++) { const b = S(k => { k.box(i % 2 ? '#4f8fb0' : '#c8403a', .17, .06, .02, 0, 0, 0, 0, 0, .35); k.box(i % 2 ? '#4f8fb0' : '#c8403a', .17, .06, .02, 0, 0, 0, 0, 0, -.35); }); b.position.y = -.74 - i * .15; o.add(b); this.tail.push(b); }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(36), 3)); this.line = new T.Line(lg, new T.LineBasicMaterial({ color: '#fff3d6', transparent: true, opacity: .55 })); this.line.frustumCulled = false; this.peg = S(k => { k.cyl('#5b3d28', .035, .045, .5, 0, .2, 0); k.ball('#c8403a', .06, 0, .46, 0, 1, 1, 1, 8); }); this.g.add(o, this.line, this.peg); return o;
  }
  steps(sim) { // hers, on the first night
    const l = sim.flags.walked, n = l ? Math.min(l.n, l.at.length) : 0; if (!n) { if (this.P) this.P.visible = false; return; }
    if (!this.P) { const g = new T.CircleGeometry(.085, 12); g.rotateX(-Math.PI / 2); g.scale(.72, 1, 1.35); this.P = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: '#25305c', transparent: true, opacity: .62, depthWrite: false }), 40); this.P.frustumCulled = false; this.g.add(this.P); }
    this.P.visible = true; this.P.count = n; const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1); q.setFromAxisAngle(up, l.a); for (let i = 0; i < n; i++) { const [x, z] = l.at[i]; m.compose(new T.Vector3(x, this.floor(x, z) + .03, z), q, one); this.P.setMatrixAt(i, m); } this.P.instanceMatrix.needsUpdate = true;
  }
  update(sim, t, dt) {
    this.steps(sim);
    const F = sim.flags; if (!F.kite) { if (this.K) this.K.visible = this.line.visible = this.peg.visible = false; return; } const K = this.K || (this.K = this.kite()); K.visible = true; const up = F.kite === 'fly'; this.line.visible = this.peg.visible = up;
    if (F.kite === 'tree') { K.position.set(TOP.x, TOP.y, TOP.z); K.rotation.set(-.5, -.35, 2.5 + Math.sin(t * 1.7) * .07); K.scale.setScalar(.95); this.ft = 0; }
    else if (F.kite === 'down') { this.ft += dt; const k = Math.min(1, this.ft / 1.5), y = this.floor(TOP.x - k * 1.2, TOP.z + k * 2.6); K.position.set(TOP.x - k * 1.2, y + .1 + (TOP.y - y) * (1 - k * k) + Math.sin(k * 3.14) * .9, TOP.z + k * 2.6); K.rotation.set(-.5 - k * 1.02, 0, 2.5 + k * 6.5); }
    else { const a = Math.sin(t * .5) * .5, x = PEG.x + 1.5 + a, y = 4.2 + Math.sin(t * .83) * .3, z = PEG.z - 1.6 + Math.cos(t * .6) * .35; if (this.ft > 0 && this.ft < 90) { const p = K.position, k = Math.min(1, dt * 1.1); p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.z += (z - p.z) * k; } else K.position.set(x, y, z); K.rotation.set(-.35, Math.sin(t * .4) * .3, -.25 + Math.sin(t * 1.3) * .16); const w = this.floor(PEG.x, PEG.z), q = this.line.geometry.attributes.position, P = K.position; this.peg.position.set(PEG.x, w, PEG.z); for (let i = 0; i < 12; i++) { const k = i / 11; q.setXYZ(i, PEG.x + (P.x - PEG.x) * k, w + .44 + (P.y - w - .44) * k - Math.sin(k * 3.14) * .35, PEG.z + (P.z - PEG.z) * k); } q.needsUpdate = true; }
    this.tail.forEach((b, i) => { b.position.x = Math.sin(t * 3 - i * .7) * (.03 + i * .025) * (up ? 1.6 : .5); });
  }
}
