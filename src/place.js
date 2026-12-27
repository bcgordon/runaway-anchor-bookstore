import * as THREE from 'three';
import { SHOP, DOOR, BOOK, STAIRS, BAR, PAVE, BACK, PAIRS, NOOK, GATE, DESK, SILL, DEEP } from './plan.js';

// What the place knows about itself: where there is room to stand, what is in the way, where the seats are, which parts can be seen, and the door that is a bookcase.
const BEHIND = SHOP.z - .12, MID = (STAIRS.z0 + STAIRS.z1) / 2; // behind the back wall; the middle of the stairs
const LOWEST = -4.55, V = (...a) => new THREE.Vector3(...a); // LOWEST: under this it is the room underneath
// ry: which way somebody sitting there faces, turned from +z. y: the top of the seat. node tools/seats.mjs measures them against the furniture
const seats = () => {
  const Z = BAR.z0, Y = BAR.y, list = [[.15, .47, -11.55, .75], [1.75, .47, -11.55, -.6], [2.3, .47, -6.15, 2.68], [2.3, .47, -8.65, .46], [-2.72, .44, -4.0, Math.PI / 2], [-1.28, .44, -4.0, -Math.PI / 2], [.1, .44, -5.02, 0], [.1, .44, -3.58, Math.PI], [-3.07, .44, -1.38, Math.PI / 2 + .1], [-1.65, .44, -1.72, -Math.PI / 2 + .35]];
  for (const z of [-7.915, -7.4, -6.885]) list.push([.62, .5, z, Math.PI / 2, 'sofa']);
  for (const [x, z, ry] of NOOK.chairs) list.push([x + Math.sin(ry) * .06, Y + .49, z + Math.cos(ry) * .06, ry, 'club']);
  for (let i = 0; i < 6; i++) list.push([-1.62, Y + .69, Z + 1.35 + .55 + i * .82, -Math.PI / 2, 'stool']);
  for (let i = 0; i < 3; i++) for (const [s, ry] of [[-1, 0], [1, Math.PI]]) list.push([BAR.x - .95, Y + .47, Z + 1.55 + i * 1.78 + s * .56, ry, 'booth']);
  for (const x of [-.165, .35, .865]) list.push([x, Y + .5, -4.51 - BACK, 0, 'sofa']); list.push([-1.02, Y + .47, -3.36 - BACK, 1.05], [2.15, Y + .47, -3.72 - BACK, -.95]); for (const [x, z] of PAIRS.at) for (const [a, b, ry] of PAIRS.chairs) list.push([x + a, Y + .44, z + b, ry]);
  list.push([DESK.x, Y + .475, DESK.chair - .06, Math.PI, 'desk'], [-6.35, Y + .47, -4.86, -Math.PI / 2 - .42]); for (const x of [-6.75, -5.85]) list.push([x, Y + SILL.seat + .015, -3.72, Math.PI, 'bench']); // the hidden room
  list.push([DESK.x, DEEP.y + .476, DESK.chair - .06, Math.PI, 'lift']); for (const x of DEEP.mats) list.push([x, DEEP.y + .142, DEEP.matz + .63, Math.PI, 'mat']); // the room underneath: the same chair, and a cushion on each mat
  return list.map(([x, y, z, ry, kind = 'chair']) => ({ x, y, z, ry, kind, low: kind === 'mat', foot: y < LOWEST ? DEEP.y : y < -1 ? Y : 0 }));
};
export const SEATS = seats();
export const level = (y, z, x = 0) => (y < LOWEST ? 'deep' : y < -1.4 && x < -4.07 ? 'den' : z < BEHIND ? 'stairs' : y < -1.4 ? 'bar' : z < 0 ? 'shop' : 'street');

export function placed({ group, solid, free }) {
  const s = { open: 0, moving: false, found: false, den: 0, gliding: false, denFound: false, awake: 0, sunk: false, screens: 0 }, parts = Object.fromEntries(solid.map((q) => [q.zone, q]));
  // ---- where there is room to stand. The road, a kerb lower than the rest, runs from z 5.2 to 15.2
  const find = (f) => (x, z, far = 1.5) => { let best = null, d = far; for (let j = 0; j < f.h; j++) { const Z = f.z0 + (j + .5) * f.cell; if (Math.abs(Z - z) - f.cell / 2 > d) continue; for (let i = 0; i < f.w; i++) { if (f.a[j * f.w + i]) continue; const X = f.x0 + (i + .5) * f.cell, e = Math.hypot(Math.max(0, Math.abs(X - x) - f.cell / 2), Math.max(0, Math.abs(Z - z) - f.cell / 2)); if (e < d) { d = e; best = [Math.max(X - f.cell / 2, Math.min(X + f.cell / 2, x)), Math.max(Z - f.cell / 2, Math.min(Z + f.cell / 2, z))]; } } } return best; }; // the very spot if it is free, or else the nearest edge of what is
  const at = Object.fromEntries(Object.entries(free).map(([n, f]) => [n, find(f)])), step = (x) => -Math.max(0, Math.min(STAIRS.n, Math.floor((x - STAIRS.land) / STAIRS.tread) + 1)) * STAIRS.rise;
  // the nearest place to a point where somebody could stand: [x, floor, z], or null
  function stand(x, y, z) {
    if (y < LOWEST) { const p = at.deep?.(x, z); return p && [p[0], DEEP.y, p[1]]; }
    if (z < BEHIND && !(y < -2.9 && z > BAR.z0)) { const X = Math.max(-3.15, Math.min(3.1, x)); return [X, step(X), MID]; }
    const down = y < -1, p = (down ? (x < -4.07 ? at.den : at.bar) : z < 0 ? (s.open ? at.ajar : at.shut) : at.out)(x, z); return p && [p[0], down ? BAR.y : p[1] > 5.22 && p[1] < 15.18 ? PAVE : 0, p[1]];
  }
  const floorAt = (x, y, z) => (y < LOWEST ? DEEP.y : z < BEHIND ? step(x) : y < -1.4 ? BAR.y : z > 5.22 && z < 15.18 ? PAVE : 0);
  // ---- the first solid thing along a line, in cubes of 5 cm
  const walls = (y) => (y < LOWEST ? ['deep', 'deepSeat', ...(s.screens > .9 ? [] : ['deepScreen'])].filter((n) => parts[n]) : ['street', s.awake > .5 ? 'front' : 'old', 'shop', s.open ? 'doorOpen' : 'doorShut', 'stairs', 'bar', 'den', ...(s.sunk ? [] : ['denSeat']), ...(s.den ? ['denOpen', 'denGap'] : ['denShut'])].filter((n) => parts[n]));
  function march(o, d, far = 30) {
    let best = null, reach = far;
    for (const zone of walls(o.y)) {
      const g = parts[zone], [nx, ny, nz] = g.n, n = [nx, ny, nz], O = [o.x, o.y, o.z], D = [d.x, d.y, d.z]; let t0 = 0, t1 = reach;
      for (let a = 0; a < 3; a++) { const lo = g.min[a], hi = lo + n[a] * g.cube; if (Math.abs(D[a]) < 1e-9) { if (O[a] < lo || O[a] > hi) t1 = -1; continue; } const p = (lo - O[a]) / D[a], q = (hi - O[a]) / D[a]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 >= t1) continue;
      const c = [], go = [], next = [], per = []; let t = t0 + 1e-6; for (let a = 0; a < 3; a++) { const p = (O[a] + D[a] * t - g.min[a]) / g.cube; c[a] = Math.max(0, Math.min(n[a] - 1, Math.floor(p))); go[a] = D[a] > 0 ? 1 : -1; per[a] = Math.abs(D[a]) < 1e-9 ? 1e9 : g.cube / Math.abs(D[a]); next[a] = Math.abs(D[a]) < 1e-9 ? 1e9 : t + (g.min[a] + (c[a] + (D[a] > 0 ? 1 : 0)) * g.cube - (O[a] + D[a] * t)) / D[a]; }
      while (t < t1) { const i = (c[1] * nz + c[2]) * nx + c[0]; if (t > .06 && g.bits[i >> 3] >> (i & 7) & 1) { best = { t, zone }; reach = t; break; } const a = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2; t = next[a]; next[a] += per[a]; c[a] += go[a]; if (c[a] < 0 || c[a] >= n[a]) break; }
    }
    return best && { ...best, p: o.clone().addScaledVector(d, best.t) };
  }
  // ---- what a line from o along d points at
  function resolve(h, o, d, held) { // h: what it met. held: the seat it was on a moment ago, which it lets go of a little later, so that it doesn't flicker between two
    const from = level(o.y, o.z, o.x), p = h.p.clone(), upstairs = o.y > -.6; let floor = floorAt(p.x, p.y, p.z);
    if (from === 'den' && (h.zone === 'denShut' || h.zone === 'denOpen')) return { kind: 'gate', p };
    if (s.den && (from === 'bar' || from === 'den') && p.x > GATE.x0 - .06 && p.x < GATE.x1 + .04 && p.z > GATE.z0 - .03 && p.z < GATE.z1 + .03 && p.y < BAR.y + GATE.h) { const to = from === 'den' ? stand(-3.05, -3, -5.6) : stand(-4.9, -3, -5.5); return to && { kind: 'floor', to, p: V(...to), way: true }; } // between the records
    if (h.zone === 'doorOpen' && from === 'shop' && s.open === 1) return { kind: 'leaf', p };
    if (s.open === 1 && from === 'shop' && p.z < SHOP.z + .38 && p.x > DOOR.x0 - .02 && p.x < DOOR.x1 + .04 && p.y < DOOR.h) { const to = stand(-2.75, 0, MID); return { kind: 'floor', to, p: V(...to), way: true }; }
    if (!s.open && (from === 'shop' || from === 'street') && p.z < SHOP.z - .02) return null;
    if (Math.abs(p.z) < .22 && Math.abs(p.x) < .56 && p.y < 2.25 && upstairs && (from === 'shop' || (from === 'street' && s.awake > .1))) { const to = stand(0, 0, from === 'shop' ? 1.2 : -.9); return { kind: 'floor', to, p: V(...to), way: true }; } // the glass door: you go through it
    let best = null, near = .5; for (const q of SEATS) { if ((q.foot < -1) !== (p.y < -1) || (q.x < -4.07) !== (p.x < -4.07)) continue; const e = Math.hypot(q.x - p.x, q.z - p.z) - (q === held ? .12 : 0); if (e < near && p.y > q.foot + (q.low ? -.03 : .2) && p.y < q.y + .75) { near = e; best = q; } } if (best) return { kind: 'seat', seat: best, p: V(best.x, best.y + .02, best.z) };
    const flat = p.y - floor < .11 && d.y < 0; if (flat) { const t = (floor - o.y) / d.y; if (t < h.t + .6) p.copy(o).addScaledVector(d, t); } else p.addScaledVector(V(d.x, 0, d.z).normalize(), -.45);
    const to = stand(p.x, p.y < LOWEST ? p.y : p.y < -1 || (!upstairs && p.z > BAR.z0) ? -3 : 0, p.z); if (!to) return null; return { kind: flat && Math.hypot(to[0] - p.x, to[2] - p.z) < .5 ? 'floor' : 'near', to, p: V(...to) };
  }
  const q = V(), book = V(); // the book answers to anything close beside it, a little more so from further off
  function atBook(o, d, slack = 1) { if (s.open || s.moving || level(o.y, o.z, o.x) !== 'shop') return false; let near = 1e9; for (const y of [BOOK.y[0] + .03, (BOOK.y[0] + BOOK.y[1]) / 2, BOOK.y[1] - .03]) { book.set(BOOK.x, y, BOOK.z); const t = q.copy(book).sub(o).dot(d); if (t < 0 || t > 6) continue; near = Math.min(near, q.copy(o).addScaledVector(d, t).distanceTo(book) - (.045 + .012 * t) * slack); } if (near > 0) return false; const h = march(o, d, 7); return !h || h.zone === 'doorShut' || h.t > book.distanceTo(o) - .35; }
  function aim(o, d, far = 24) { if (atBook(o, d)) return { kind: 'book', p: V(BOOK.x, (BOOK.y[0] + BOOK.y[1]) / 2, BOOK.z) }; const h = march(o, d, far); return h && { ...resolve(h, o, d), t: h.t, hit: h.p }; }

  // ---- the shelf. There are two of it, one lit as it stands shut and one as it stands open
  const of = (zone) => group.children.filter((m) => m.userData.zone === zone), leaf = of('doorShut'), wide = of('doorOpen'), hinge = V(DOOR.x0 + .006, 0, SHOP.z + .32), M = new THREE.Matrix4(), R = new THREE.Matrix4(); let early = true; for (const m of [...leaf, ...wide]) m.matrixAutoUpdate = false;
  function swing(k) { const a = k * DOOR.open; early = k < .24; for (const [set, by] of [[leaf, a], [wide, a - DOOR.open]]) { M.makeTranslation(hinge).multiply(R.makeRotationY(-by)).multiply(R.makeTranslation(-hinge.x, -hinge.y, -hinge.z)); for (const m of set) { m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; } } }
  const inSweep = (x, z) => Math.hypot(x - hinge.x, z - hinge.z) < 1.35 && z > SHOP.z; // where it would brush past you

  // ---- the middle of the wall of records. It sinks back until it is clear of the wall, then runs aside. Two of it as well
  const plug = of('denShut'), gone = of('denOpen'); let soon = true; for (const m of [...plug, ...gone]) m.matrixAutoUpdate = false; const soft = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
  function glide(k) { soon = k < .5; const x = -GATE.back * soft(k / .42), z = -GATE.side * soft((k - .36) / .64); for (const [set, a, b] of [[plug, x, z], [gone, x + GATE.back, z + GATE.side]]) { M.makeTranslation(a, 0, b); for (const m of set) { m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; } } }
  const inGlide = (x, y, z) => y < -1.4 && x < -3.6 && x > -5.0 && z > -7.4 && z < -4.75; // where it would push you

  // ---- which parts are worth drawing from here: a room you can only see through a doorway or a window counts only while that is in view
  const PANES = [-3.4, -2.6, -1.8, -1.1, -.4, .4, 1.1, 1.8, 2.6, 3.4].flatMap((x) => [V(x, .7, 0), V(x, 2.6, 0)]), across = (p, z) => eye.x + (p.x - eye.x) * (z - eye.z) / (p.z - eye.z), glimpse = () => PANES.some((p) => { const a = across(p, STAIRS.z1), b = across(p, SHOP.z + .3); return Math.min(a, b) > DOOR.x0 - .15 && Math.max(a, b) < DOOR.x1 + .15 && frustum.containsPoint(p); }); // the street, from the stairs: through the shelf's doorway and then the front windows
  const box = (a, b) => new THREE.Box3(V(...a), V(...b)), gap = box([DOOR.x0 - .3, -.1, SHOP.z - .4], [DOOR.x1 + .3, DOOR.h + .1, SHOP.z + .5]), front = box([-3.7, 0, -.3], [3.7, 2.8, .3]), arch = box([BAR.door[0] - .3, BAR.y, BAR.z0 - .4], [BAR.door[1] + .3, BAR.y + 2.3, BAR.z0 + .1]), frustum = new THREE.Frustum(), P = new THREE.Matrix4(), eye = V();
  const den = box([GATE.x0 - .05, BAR.y, GATE.z0], [GATE.x1 + .05, BAR.y + GATE.h, GATE.z1]), SLOT = [GATE.z0 - .12, BAR.y - .12, GATE.z1 + .12, BAR.y + GATE.h + .12, (GATE.x0 + GATE.x1) / 2, 1]; // the last: it is an opening in a wall that runs the other way, so for x read z
  // What lies beyond an opening is only worth drawing if it can be seen through it: [left, bottom, right, top, z] of the opening, a hand's width bigger all round
  const GAP = [DOOR.x0 - .12, -.12, DOOR.x1 + .12, DOOR.h + .12, SHOP.z], GLASS = [[-3.65, .5, -.95, 2.84, 0], [-.64, -.12, .64, 2.84, 0], [.95, .5, 3.65, 2.84, 0]], BEYOND = { bar: { den: SLOT }, den: { bar: SLOT }, stairs: { shop: GAP, doorOpen: GAP, street: GAP, front: GAP }, shop: { street: GLASS, front: GLASS, stairs: GAP }, street: { shop: GLASS, doorShut: GLASS, doorOpen: GLASS, stairs: GLASS } };
  const FAINT = /^shop\|(china|gltf:(croissant|potted_plant_04|carrot_cake|seadogs_compass|wall_clock|tea_set_01))/;
  // One box round a scattered thing (every lamp post on the street, say) is mostly air, so each has a handful of small ones, round what is really there. It is worth drawing if any of those can be seen
  const boxes = new WeakMap(), bits = (m) => { let list = boxes.get(m); if (list) return list; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const B = g.boundingBox, I = g.index?.array, P = g.attributes.position, n = I ? Math.min(I.length, g.drawRange.count) : 0; if (n < 900 || m.isInstancedMesh) list = [B]; else {
    const size = B.getSize(V()), k = [size.x, size.y, size.z].map((l, i) => Math.max(1, Math.min(i ? 8 : 24, Math.round(l / 2)))), lo = B.min, of = new Map(), f = g.drawRange.start, v = V(); for (let t = f; t < f + n; t += 3) { let c = 0; for (const [a, x] of ['x', 'y', 'z'].entries()) { let mid = 0; for (let j = 0; j < 3; j++) mid += P.getComponent(I[t + j], a); c = c * 32 + Math.min(k[a] - 1, Math.max(0, Math.floor((mid / 3 - lo[x]) / (size[x] || 1) * k[a]))); } let b = of.get(c); if (!b) of.set(c, b = new THREE.Box3()); for (let j = 0; j < 3; j++) b.expandByPoint(v.fromBufferAttribute(P, I[t + j])); } list = [...of.values()]; } boxes.set(m, list); return list; };
  for (const m of group.children) if (['street', 'front', 'old', 'shop', 'stairs'].includes(m.userData.zone)) for (const c of m.children.length ? m.children : [m]) if (c.geometry) bits(c);
  const by = (b, hole) => (hole[0].length ? hole.some((h) => past(b, h)) : past(b, hole)), through = (m, hole) => bits(m).some((b) => by(b, hole)), inView = (m, hole) => bits(m).some((b) => frustum.intersectsBox(b) && (!hole || by(b, hole))), past = (it, [x0, y0, x1, y1, z, turned]) => { const X = turned ? 'z' : 'x', Z = turned ? 'x' : 'z', d = Math.abs(z - eye[Z]), side = Math.sign(z - eye[Z]); if (d < .35) return true; const { min, max } = it, a = Math.max(d, side * ((side > 0 ? min[Z] : max[Z]) - eye[Z])), b = Math.max(d, side * ((side > 0 ? max[Z] : min[Z]) - eye[Z])), out = (far, edge) => far * d - edge * a < 0 && far * d - edge * b < 0; return !(out(max[X] - eye[X], x0 - eye[X]) || out(eye[X] - min[X], eye[X] - x1) || out(max.y - eye.y, y0 - eye.y) || out(eye.y - min.y, eye.y - y1)); };
  function see(cam, wide1 = 1) { // wide1: how much wider than the picture to look, in a headset, where the head has moved on by the time it is drawn
    eye.setFromMatrixPosition(cam.matrixWorld); P.copy(cam.projectionMatrix); if (wide1 !== 1) { P.elements[0] /= wide1; P.elements[5] /= wide1; } frustum.setFromProjectionMatrix(P.multiply(cam.matrixWorldInverse)); const sees = (b, near = 1.2) => b.distanceToPoint(eye) < near || frustum.intersectsBox(b), on = new Set(), w = level(eye.y, eye.z, eye.x), ajar = s.den || s.gliding;
    if (w === 'street') { on.add('street'); if (s.awake > 0 && sees(front)) { on.add('shop').add('door'); if (s.open && sees(gap)) on.add('stairs'); } }
    if (w === 'shop') { on.add('shop').add('door'); if (sees(front)) on.add('street'); if (s.open && sees(gap)) on.add('stairs'); }
    if (w === 'stairs') { on.add('stairs'); if (sees(arch) && BAR.door[0] - eye.x < 4.2 * (STAIRS.z1 - eye.z) + .15) on.add('bar'); // from higher up you only see the side of the doorway, not through it
      if (eye.y > -.6 && sees(gap, .8)) { on.add('door').add('shop'); if (eye.y > .3 && glimpse()) on.add('street'); } }
    if (w === 'bar') { on.add('bar'); if (sees(arch)) on.add('stairs'); if (sees(den)) { on.add('leaf'); if (ajar) on.add('den'); } }
    if (w === 'den') { on.add('den').add('leaf'); if (ajar && sees(den, .6)) on.add('bar'); }
    const far = w === 'street' && (eye.z > 4.6 || s.awake < 1); // from the road, or while the shop is still waking, the cups and the plants on the shelves inside are a speck or two each
    // from the stairs the street shows only through the shelf's doorway and, beyond it, the windows: as much of each pane as the doorway leaves
    const slit = w === 'stairs' && on.has('street') ? GLASS.map(([a, b, c, d, z]) => { const k = (z - eye.z) / Math.max(.05, GAP[4] - eye.z), X = (v) => eye.x + (v - eye.x) * k, Y = (v) => eye.y + (v - eye.y) * k; return [Math.max(a, X(GAP[0])), Math.max(b, Y(GAP[1])), Math.min(c, X(GAP[2])), Math.min(d, Y(GAP[3])), z]; }).filter(([a, b, c, d]) => a < c && b < d) : null; if (slit && !slit.length) on.delete('street');
    for (const m of group.children) { const z = m.userData.zone; m.visible = z === 'front' ? on.has('street') && s.awake > 0 : z === 'old' ? on.has('street') && s.awake < 1 : z === 'doorShut' ? on.has('door') && (s.moving ? early : !s.open) : z === 'doorOpen' ? on.has('door') && (s.moving ? !early : !!s.open) : z === 'denShut' ? on.has('leaf') && (s.gliding ? soon : !s.den) : z === 'denOpen' ? on.has('leaf') && (s.gliding ? !soon : !!s.den) : z === 'denGap' ? on.has('leaf') && !!ajar : z === 'denSeat' ? on.has('den') && !s.sunk : on.has(z); if (!m.visible || z === undefined || m.name === 'sky') continue; const hole = slit && (z === 'street' || z === 'front' || z === 'old') ? slit : BEYOND[w]?.[z], deep = w === 'street' && z === 'stairs'; if (deep && !m.name.endsWith('lm')) { m.visible = false; continue; } // from the street, the shelf's doorway is a brick wall far away and nothing more
      if (z === 'street' || z === 'front' || z === 'old') { let any = false; for (const c of m.children.length ? m.children : [m]) { const g = c.geometry; c.visible = inView(c, hole) && !(z === 'street' && w === 'shop' && eye.z < -4.5 && g.boundingBox.max.z < .5); any ||= c.visible; } if (m.children.length) m.visible = any; if (!any) continue; const ball = m.geometry.boundingSphere; if (!m.children.length && ball && ball.radius < (w === 'street' ? .008 : .025) * ball.center.distanceTo(eye)) m.visible = false; continue; } // out here things are long and thin: a box round each tells more than a ball does
      if (far && z === 'shop' && FAINT.test(m.name)) { m.visible = false; continue; } if (m.children.length) for (const c of m.children) c.visible = z === 'shop' ? inView(c, hole) : !hole || (through(c, hole) && (!deep || through(c, GAP))); else { const ball = m.geometry.boundingSphere; if (ball && ball.radius < (w === 'street' && s.awake < 1 ? .03 : .008) * ball.center.distanceTo(eye)) m.visible = false; else if (hole) m.visible = through(m, hole) && (!deep || through(m, GAP)); else if (z === 'shop' && bits(m).length > 1) m.visible = inView(m); } } // a whole kind of thing that is smaller than a fingernail at arm's length can go
    return on;
  }
  swing(0); glide(0);
  return { below(u) { for (const q of u.solid) parts[q.zone] = q; for (const [n, f] of Object.entries(u.free)) at[n] = find(f); }, state: s, stand, floorAt, march, resolve, aim, atBook, swing, inSweep, glide, inGlide, see, slide(open) { s.den = open; s.gliding = false; glide(open); }, set(open) { s.open = open; s.moving = false; swing(open); } };
}
