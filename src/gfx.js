// Small tools for making a toy village out of boxes and cones.
import * as T from 'three';
export const LMAX = 28;
export const U = { uL: { value: Array.from({ length: LMAX }, () => new T.Vector4(0, -50, 0, 0)) }, uLC: { value: Array.from({ length: LMAX }, () => new T.Color(1, .7, .35)) }, uTime: { value: 0 } };
// Lamplight is worked out per vertex, which is cheap enough for a small computer and suits the look.
export function lampify(mat, extra) {
  mat.onBeforeCompile = s => {
    s.uniforms.uL = U.uL; s.uniforms.uLC = U.uLC; s.uniforms.uTime = U.uTime; if (extra && extra.uniforms) Object.assign(s.uniforms, extra.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec4 uL[${LMAX}]; uniform vec3 uLC[${LMAX}]; varying vec3 vLamp;\n` + (extra && extra.vhead || '')).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp4 = modelMatrix * vec4(transformed, 1.); vec3 wn = normalize(mat3(modelMatrix) * objectNormal); vec3 acc = vec3(0.);
        for (int i = 0; i < ${LMAX}; i++) { vec3 d = uL[i].xyz - wp4.xyz; float r2 = dot(d, d); if (uL[i].w > .001 && r2 < 30.) { float nl = .45 + .55 * max(0., dot(wn, d) / sqrt(r2 + .01)); float f = max(0., 1. - r2 / 30.); acc += uLC[i] * uL[i].w * nl * f * f / (1. + r2 * 1.5); } } vLamp = acc; }` + (extra && extra.vmain || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLamp;\n' + (extra && extra.fhead || '')).replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * vLamp; ${extra && extra.fmain || ''}\n#include <opaque_fragment>`);
  }; mat.customProgramCacheKey = () => 'lamp' + (extra ? extra.key : ''); return mat;
}
export const MAT = lampify(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
export const MATS = lampify(new T.MeshLambertMaterial({ vertexColors: true }));
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color();
export class Kit { // piles up shapes and hands back one mesh
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, vary = 0) {
    if (g.index) g = g.toNonIndexed(); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); if (this.base) _m.premultiply(this.base); const n3 = new T.Matrix3().getNormalMatrix(_m), P = g.attributes.position, No = g.attributes.normal, v = new T.Vector3(); _c.set(color);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(_m); this.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(No, i).applyMatrix3(n3).normalize(); this.nor.push(v.x, v.y, v.z); const k = vary ? 1 + (((Math.sin((i / 3 | 0) * 12.9 + x * 7 + y * 3) * 43758.5) % 1 + 1) % 1 - .5) * vary : 1; this.col.push(_c.r * k, _c.g * k, _c.b * k); } return this;
  }
  box(c, w, h, d, x, y, z, rx, ry, rz, vary) { return this.add(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz, 1, 1, 1, vary); }
  cyl(c, r1, r2, h, x, y, z, rx, ry, rz, n = 10) { return this.add(new T.CylinderGeometry(r1, r2, h, n), c, x, y, z, rx, ry, rz); }
  ball(c, r, x, y, z, sx = 1, sy = 1, sz = 1, n = 12) { return this.add(new T.SphereGeometry(r, n, Math.max(6, n * .7 | 0)), c, x, y, z, 0, 0, 0, sx, sy, sz); }
  cone(c, r, h, x, y, z, rx, ry, rz, n = 10) { return this.add(new T.ConeGeometry(r, h, n), c, x, y, z, rx, ry, rz); }
  tor(c, r, t, x, y, z, rx, ry, rz, arc = Math.PI * 2, n = 18) { return this.add(new T.TorusGeometry(r, t, 7, n, arc), c, x, y, z, rx, ry, rz); }
  lathe(c, pts, x = 0, y = 0, z = 0, n = 24) { return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n), c, x, y, z); }
  prism(c, w, h, d, x, y, z, ry = 0) { // a pitched roof, ridge along z
    const a = w / 2, b = d / 2, P = [[-a, 0, b], [a, 0, b], [0, h, b], [a, 0, -b], [-a, 0, -b], [0, h, -b], [a, 0, b], [a, 0, -b], [0, h, -b], [a, 0, b], [0, h, -b], [0, h, b], [-a, 0, -b], [-a, 0, b], [0, h, b], [-a, 0, -b], [0, h, b], [0, h, -b]]; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3)); g.computeVertexNormals(); return this.add(g, c, x, y, z, 0, ry, 0);
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3)); return g; }
  mesh(o = {}) { const m = new T.Mesh(this.geo(), o.mat || (o.smooth ? MATS : MAT)); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; return m; }
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
