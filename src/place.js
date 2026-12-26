import * as THREE from 'three';
import { SHOP, DOOR, BOOK, STAIRS, BAR, PAVE } from './plan.js';

// What the place knows about itself: where there is room to stand, what is in the way, where the seats are, which parts can be seen, and the door that is a bookcase.
const V = (...a) => new THREE.Vector3(...a);
// ry: which way somebody sitting there faces, turned from +z. y: the top of the seat
const seats = () => {
  const Z = BAR.z0, Y = BAR.y, list = [[.15, .45, -8.35, .75], [1.75, .45, -8.35, -.6], [-3.07, .46, -1.38, Math.PI / 2 + .1], [-1.65, .46, -1.72, -Math.PI / 2 + .35]];
  for (let i = 0; i < 6; i++) list.push([-1.62, Y + .74, -8.75 + .55 + i * .82, -Math.PI / 2, 'stool']);
  for (let i = 0; i < 3; i++) for (const [s, ry] of [[-1, 0], [1, Math.PI]]) list.push([BAR.x - .95, Y + .47, Z + 1.55 + i * 1.78 + s * .74, ry, 'booth']);
  for (const x of [-.42, .35, 1.12]) list.push([x, Y + .43, -4.62, 0, 'sofa']); list.push([-1.55, Y + .4, -3.35, 1.05], [2.35, Y + .4, -3.3, -1.0]);
  return list.map(([x, y, z, ry, kind = 'chair']) => ({ x, y, z, ry, kind, foot: y < -1 ? Y : 0 }));
};
export const SEATS = seats();
export const level = (y, z) => (z < -10.12 ? 'stairs' : y < -1.4 ? 'bar' : z < 0 ? 'shop' : 'street');

export function placed({ group, solid, free }) {
  const s = { open: 0, moving: false, found: false }, parts = Object.fromEntries(solid.map((q) => [q.zone, q]));
  // ---- where there is room to stand
  const find = (f) => (x, z, far = 1.5) => { let best = null, d = far; for (let j = 0; j < f.h; j++) { const Z = f.z0 + (j + .5) * f.cell; if (Math.abs(Z - z) > d) continue; for (let i = 0; i < f.w; i++) { if (f.a[j * f.w + i]) continue; const X = f.x0 + (i + .5) * f.cell, e = Math.hypot(X - x, Z - z); if (e < d) { d = e; best = [X, Z]; } } } return best; };
  const at = Object.fromEntries(Object.entries(free).map(([n, f]) => [n, find(f)])), step = (x) => -Math.max(0, Math.min(STAIRS.n, Math.floor((x - STAIRS.land) / STAIRS.tread) + 1)) * STAIRS.rise;
  // the nearest place to a point where somebody could stand: [x, floor, z], or null
  function stand(x, y, z) {
    if (z < -10.12 && !(y < -2.9 && z > -10.1)) { const X = Math.max(-3.15, Math.min(3.1, x)); return [X, step(X), -10.95]; }
    const down = y < -1, p = (down ? at.bar : z < 0 ? (s.open ? at.ajar : at.shut) : at.out)(x, z); return p && [p[0], down ? BAR.y : p[1] > 3.35 && p[1] < 10.25 ? PAVE : 0, p[1]];
  }
  const floorAt = (x, y, z) => (z < -10.12 ? step(x) : y < -1.4 ? BAR.y : z > 3.35 && z < 10.25 ? PAVE : 0);
  // ---- the first solid thing along a line, in cubes of 5 cm
  const walls = () => ['street', 'shop', s.open ? 'doorOpen' : 'doorShut', 'stairs', 'bar'];
  function march(o, d, far = 30) {
    let best = null, reach = far;
    for (const zone of walls()) {
      const g = parts[zone], [nx, ny, nz] = g.n, n = [nx, ny, nz], O = [o.x, o.y, o.z], D = [d.x, d.y, d.z]; let t0 = 0, t1 = reach;
      for (let a = 0; a < 3; a++) { const lo = g.min[a], hi = lo + n[a] * g.cube; if (Math.abs(D[a]) < 1e-9) { if (O[a] < lo || O[a] > hi) t1 = -1; continue; } const p = (lo - O[a]) / D[a], q = (hi - O[a]) / D[a]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 >= t1) continue;
      const c = [], go = [], next = [], per = []; let t = t0 + 1e-6; for (let a = 0; a < 3; a++) { const p = (O[a] + D[a] * t - g.min[a]) / g.cube; c[a] = Math.max(0, Math.min(n[a] - 1, Math.floor(p))); go[a] = D[a] > 0 ? 1 : -1; per[a] = Math.abs(D[a]) < 1e-9 ? 1e9 : g.cube / Math.abs(D[a]); next[a] = Math.abs(D[a]) < 1e-9 ? 1e9 : t + (g.min[a] + (c[a] + (D[a] > 0 ? 1 : 0)) * g.cube - (O[a] + D[a] * t)) / D[a]; }
      while (t < t1) { const i = (c[1] * nz + c[2]) * nx + c[0]; if (t > .06 && g.bits[i >> 3] >> (i & 7) & 1) { best = { t, zone }; reach = t; break; } const a = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2; t = next[a]; next[a] += per[a]; c[a] += go[a]; if (c[a] < 0 || c[a] >= n[a]) break; }
    }
    return best && { ...best, p: o.clone().addScaledVector(d, best.t) };
  }
  // ---- what a line from o along d points at
  function resolve(h, o, d) { // h: what it met
    const from = level(o.y, o.z), p = h.p.clone(), upstairs = o.y > -.6; let floor = floorAt(p.x, p.y, p.z);
    if (h.zone === 'doorOpen' && from === 'shop' && s.open === 1) return { kind: 'leaf', p };
    if (s.open === 1 && from === 'shop' && p.z < -9.62 && p.x > DOOR.x0 - .02 && p.x < DOOR.x1 + .04 && p.y < DOOR.h) { const to = stand(-2.75, 0, -10.95); return { kind: 'floor', to, p: V(...to), way: true }; }
    if (!s.open && (from === 'shop' || from === 'street') && p.z < -10.02) return null;
    if (Math.abs(p.z) < .22 && Math.abs(p.x) < .56 && p.y < 2.25 && upstairs && (from === 'shop' || from === 'street')) { const to = stand(0, 0, from === 'shop' ? 1.2 : -.9); return { kind: 'floor', to, p: V(...to), way: true }; } // the glass door: you go through it
    let best = null, near = .5; for (const q of SEATS) { if ((q.foot < -1) !== (p.y < -1)) continue; const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < near && p.y > q.foot + .2 && p.y < q.y + .75) { near = e; best = q; } } if (best) return { kind: 'seat', seat: best, p: V(best.x, best.y + .02, best.z) };
    const flat = p.y - floor < .11 && d.y < 0; if (flat) { const t = (floor - o.y) / d.y; if (t < h.t + .6) p.copy(o).addScaledVector(d, t); } else p.addScaledVector(V(d.x, 0, d.z).normalize(), -.45);
    const to = stand(p.x, p.y < -1 || (!upstairs && p.z > -10.1) ? -3 : 0, p.z); if (!to) return null; return { kind: flat && Math.hypot(to[0] - p.x, to[2] - p.z) < .5 ? 'floor' : 'near', to, p: V(...to) };
  }
  const q = V(), book = V(); // the book answers to anything close beside it, a little more so from further off
  function atBook(o, d, slack = 1) { if (s.open || s.moving || level(o.y, o.z) !== 'shop') return false; let near = 1e9; for (const y of [BOOK.y[0] + .03, (BOOK.y[0] + BOOK.y[1]) / 2, BOOK.y[1] - .03]) { book.set(BOOK.x, y, BOOK.z); const t = q.copy(book).sub(o).dot(d); if (t < 0 || t > 6) continue; near = Math.min(near, q.copy(o).addScaledVector(d, t).distanceTo(book) - (.045 + .012 * t) * slack); } if (near > 0) return false; const h = march(o, d, 7); return !h || h.zone === 'doorShut' || h.t > book.distanceTo(o) - .35; }
  function aim(o, d, far = 24) { if (atBook(o, d)) return { kind: 'book', p: V(BOOK.x, (BOOK.y[0] + BOOK.y[1]) / 2, BOOK.z) }; const h = march(o, d, far); return h && { ...resolve(h, o, d), t: h.t, hit: h.p }; }

  // ---- the shelf. There are two of it, one lit as it stands shut and one as it stands open
  const of = (zone) => group.children.filter((m) => m.userData.zone === zone), leaf = of('doorShut'), wide = of('doorOpen'), hinge = V(DOOR.x0 + .006, 0, SHOP.z + .32), M = new THREE.Matrix4(), R = new THREE.Matrix4(); let early = true; for (const m of [...leaf, ...wide]) m.matrixAutoUpdate = false;
  function swing(k) { const a = k * DOOR.open; early = k < .24; for (const [set, by] of [[leaf, a], [wide, a - DOOR.open]]) { M.makeTranslation(hinge).multiply(R.makeRotationY(-by)).multiply(R.makeTranslation(-hinge.x, -hinge.y, -hinge.z)); for (const m of set) { m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; } } }
  const inSweep = (x, z) => Math.hypot(x - hinge.x, z - hinge.z) < 1.35 && z > SHOP.z; // where it would brush past you

  // ---- which parts are worth drawing from here: a room you can only see through a doorway or a window counts only while that is in view
  const PANES = [-3.4, -2.6, -1.8, -1.1, -.4, .4, 1.1, 1.8, 2.6, 3.4].flatMap((x) => [V(x, .7, 0), V(x, 2.6, 0)]), across = (p, z) => eye.x + (p.x - eye.x) * (z - eye.z) / (p.z - eye.z), glimpse = () => PANES.some((p) => { const a = across(p, -10.35), b = across(p, -9.7); return Math.min(a, b) > DOOR.x0 - .15 && Math.max(a, b) < DOOR.x1 + .15 && frustum.containsPoint(p); }); // the street, from the stairs: through the shelf's doorway and then the front windows
  const box = (a, b) => new THREE.Box3(V(...a), V(...b)), gap = box([DOOR.x0 - .3, -.1, -10.4], [DOOR.x1 + .3, DOOR.h + .1, -9.5]), front = box([-3.7, 0, -.3], [3.7, 2.8, .3]), arch = box([BAR.door[0] - .3, BAR.y, -10.5], [BAR.door[1] + .3, BAR.y + 2.3, -10]), frustum = new THREE.Frustum(), P = new THREE.Matrix4(), eye = V();
  function see(cam, wide1 = 1) { // wide1: how much wider than the picture to look, in a headset, where the head has moved on by the time it is drawn
    eye.setFromMatrixPosition(cam.matrixWorld); P.copy(cam.projectionMatrix); if (wide1 !== 1) { P.elements[0] /= wide1; P.elements[5] /= wide1; } frustum.setFromProjectionMatrix(P.multiply(cam.matrixWorldInverse)); const sees = (b, near = 1.2) => b.distanceToPoint(eye) < near || frustum.intersectsBox(b), on = new Set(), w = level(eye.y, eye.z);
    if (w === 'street') { on.add('street'); if (sees(front)) { on.add('shop').add('door'); if (s.open && sees(gap)) on.add('stairs'); } }
    if (w === 'shop') { on.add('shop').add('door'); if (sees(front)) on.add('street'); if (s.open && sees(gap)) on.add('stairs'); }
    if (w === 'stairs') { on.add('stairs'); if (sees(arch) && BAR.door[0] - eye.x < 4.2 * (STAIRS.z1 - eye.z) + .15) on.add('bar'); // from higher up you only see the side of the doorway, not through it
      if (eye.y > -.6 && sees(gap, .8)) { on.add('door').add('shop'); if (eye.y > .3 && glimpse()) on.add('street'); } }
    if (w === 'bar') { on.add('bar'); if (sees(arch)) on.add('stairs'); }
    for (const m of group.children) { const z = m.userData.zone; m.visible = z === 'doorShut' ? on.has('door') && (s.moving ? early : !s.open) : z === 'doorOpen' ? on.has('door') && (s.moving ? !early : !!s.open) : on.has(z); }
    return on;
  }
  swing(0);
  return { state: s, stand, floorAt, march, resolve, aim, atBook, swing, inSweep, see, set(open) { s.open = open; s.moving = false; swing(open); } };
}
