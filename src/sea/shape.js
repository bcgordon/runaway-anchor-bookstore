// Solid sea creatures: shapes are lofted from profiles, painted once onto a small texture, and swum by the graphics chip.
// Everything points along +x, is about one unit long and has its back to +y.
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, sstep = THREE.MathUtils.smoothstep;
export const curve = (pts) => (s) => { // a smooth line through a few points
  let i = 0; while (i < pts.length - 2 && s > pts[i + 1][0]) i++; const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = x1 - x0, a = pts[i - 1], b = pts[i + 2], m0 = a ? (y1 - a[1]) / (x1 - a[0]) : (y1 - y0) / h, m1 = b ? (b[1] - y0) / (b[0] - x0) : (y1 - y0) / h, t = clamp((s - x0) / h, 0, 1), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1; };
export const rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
export const WHITE = [.97, .035];

export class Shape {
  constructor() { this.parts = []; }
  // P: rows of points. o.uv(r, c), o.flap(r, c, p) = [how much, how late, slope], o.color, o.wrap: columns join up
  grid(P, o = {}) { const R = P.length, C = P[0].length, pos = [], uv = [], flap = [], col = [], idx = [], k = new THREE.Color(o.color ?? 0xffffff); for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const p = P[r][c]; pos.push(p.x, p.y, p.z); uv.push(...(o.uv ? o.uv(r, c) : WHITE)); flap.push(...(o.flap ? o.flap(r, c, p) : [0, 0, 0])); const q = o.tint ? new THREE.Color(o.tint(r, c, p)) : k; col.push(q.r, q.g, q.b); }
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < (o.wrap ? C : C - 1); c++) { const a = r * C + c, b = r * C + (c + 1) % C, d = a + C, e = b + C; idx.push(...(o.flip ? [a, b, d, b, e, d] : [a, d, b, b, d, e])); } return this.push(pos, uv, flap, col, idx); }
  geo(g, o = {}) { const p = g.attributes.position, k = new THREE.Color(o.color ?? 0xffffff), pos = [], uv = [], flap = [], col = [], v = V(), I = g.index ? [...g.index.array] : [...Array(p.count).keys()]; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (o.M) v.applyMatrix4(o.M); pos.push(v.x, v.y, v.z); uv.push(...(o.uvAt ? o.uvAt(v) : WHITE)); flap.push(...(o.flapAt ? o.flapAt(v) : [0, 0, 0])); const q = o.tintAt ? new THREE.Color(o.tintAt(v)) : k; col.push(q.r, q.g, q.b); } return this.push(pos, uv, flap, col, I); }
  push(pos, uv, flap, col, idx) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('flap', new THREE.Float32BufferAttribute(flap, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    g.computeVertexNormals(); this.parts.push(g); return this; }
  // a tube with oval sections through the points: a = half height, b = half width
  limb(pts, a, b, n, o = {}) { const N = pts.length, up = o.up || V(0, 1, 0), P = pts.map((p, i) => { const d = V().subVectors(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(), s = V().crossVectors(d, up).normalize(), u = V().crossVectors(s, d); return Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2; return p.clone().addScaledVector(u, Math.cos(t) * a[i]).addScaledVector(s, Math.sin(t) * b[i]); }); }); return this.grid(P, { ...o, wrap: true }); }
  eye(p, out, r, { iris = 0x5a4a30, lid = 0x1c1816, lo = false } = {}) { // small, dark and set into the head: a real fish's eye is nearly all pupil, with no white to it
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), out.clone().normalize()), put = (rad, k, push, c) => this.geo(new THREE.SphereGeometry(rad, lo ? 7 : 14, lo ? 2 : 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, k), { M: new THREE.Matrix4().compose(p.clone().addScaledVector(out, push), q, V(1, 1, 1)), color: c }); if (!lo) put(r * 1.16, .3, 0, lid); put(r, .42, r * .04, iris); put(r * .78, .4, r * .24, 0x07090c); }
  done() { const keys = ['position', 'normal', 'uv', 'flap', 'color'], out = new THREE.BufferGeometry(); let n = 0; const all = this.parts, idx = []; for (const g of all) { const I = g.index ? g.index.array : null, c = g.attributes.position.count; if (I) for (const i of I) idx.push(i + n); else for (let i = 0; i < c; i++) idx.push(i + n); n += c; } for (const k of keys) { const s = all[0].attributes[k].itemSize, a = new Float32Array(n * s); let at = 0; for (const g of all) { a.set(g.attributes[k].array, at); at += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); } out.setIndex(idx); out.computeBoundingSphere(); return out; }
}
