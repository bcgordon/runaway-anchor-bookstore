import * as THREE from 'three';
import * as t from '../things.js';
import { cases, washes, rugged } from './shop.js';
import { oil } from './parlour.js';
import { readingChair, sheet } from './leather.js';
import { NOOK, BAR, BACK } from '../plan.js';

// Two leather chairs under the books, against the wall with the way in, and a stained-glass lamp between them that is yours to set (src/lamp.js).
// What the lamp gives is worked out by itself (own: see src/bake.js) and laid over the rest, so it can be off, low or bright.
const PI = Math.PI, V = (...a) => new THREE.Vector3(...a), BRONZE = 'brassOld';
export function nook(k, r) {
  const { x, chairs, table: [tx, tz], high, wide } = NOOK, z0 = BAR.z0 + BACK, side = .68, a = x - wide / 2, b = x + wide / 2, y1 = 1.78, top = 2.46;
  k.at(0, 0, z0, 0, () => {
    for (const q of [a - side, b]) k.at(q, 0, 0, 0, () => cases(k, r, side, 1, { h: top })); k.at(a, 0, 0, 0, () => cases(k, r, wide, 3, { h: top, from: y1, foot: .04, rooms: [.29, .3] })); k.at(a - side, 0, 0, 0, () => washes(k, wide + side * 2, 3, top, .3, .62));
    // green panels between the books
    k.quad('green', [a, 0, .02], [wide, 0, 0], [0, y1, 0], { d: 1 }); k.box('green', a, 0, .02, b, .14, .05, { bevel: .006, skip: 'yz', grain: 'x' }); k.box('green', a, 1.03, .02, b, 1.08, .052, { bevel: .01, skip: 'z', grain: 'x' });
    const n = 5, w = wide / n; for (let i = 0; i < n; i++) for (const [c, d] of [[.22, .95], [1.16, 1.7]]) if (i !== 2 || c < 1) k.box('green', a + i * w + .06, c, .02, a + (i + 1) * w - .06, d, .036, { bevel: .012, skip: 'z', grain: 'y', d: .9 });
    k.at(0, 0, .016, 0, () => oil(k, 'flowers', x, 1.43, .3));
  });
  rugged(k, x, z0 + .78, 1.24, 2.5, PI / 2);
  for (const [cx, cz, ry] of chairs) k.at(cx, .011, cz + BACK, ry, () => readingChair((geo, at, c, mat, turn = [0, 0, 0]) => { // the folds are in its `tone`
    const T = geo.attributes.tone, A = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < A.length / 3; i++) for (let j = 0; j < 3; j++) A[i * 3 + j] = T ? T.getX(i) : 1; geo.setAttribute('color', new THREE.BufferAttribute(A, 3)); k.add(mat, geo, { at, r: turn, c });
  }));
  k.at(tx, 0, tz + BACK, 0, () => { // a round table on a turned column
    const R = .25; k.lathe('mahog', [[R - .012, high - .0015], [R - .006, high - .004], [R, high - .012], [R - .004, high - .022], [R - .03, high - .03], [.06, high - .036], [.05, high - .05], [.022, high - .07], [.03, high - .11], [.036, high - .17], [.024, high - .25], [.02, high - .29], [.034, high - .33], [.04, high - .38], [.028, high - .43], [0, high - .44]].reverse(), { n: 40 });
    const m = k.m; k.patch('mahog', (u, v) => { const q = u * 2 * PI, p = V(Math.cos(q) * (R - .012) * v, high - .0015, Math.sin(q) * (R - .012) * v).applyMatrix4(m); return [p.x, p.y, p.z, 0, 1, 0]; }, R * 4.4, R, 40, 5, { d: 1.8, uv: (u, v) => [Math.cos(u * 2 * PI) * R * v + .5, Math.sin(u * 2 * PI) * R * v + .5] }); for (let i = 0; i < 3; i++) { const q = i * 2 * PI / 3 + PI / 2, c = Math.cos(q), s = Math.sin(q); k.tube('mahog', [[c * .02, .2, s * .02], [c * .09, .185, s * .09], [c * .17, .09, s * .17], [c * .235, .03, s * .235]], .017, { n: 18, k: 10 }); k.add('brassOld', new THREE.SphereGeometry(.021, 12, 8), { at: [c * .238, .021, s * .238] }); }
    k.at(0, high, -.04, .3, () => glassLamp(k)); t.rocks(k, .16, high, .13); t.book(k, 14, [-.13, high + .001, .13], [-PI / 2, -.5, 0]);
  });
}

// ---- the lamp, 57 cm tall: poppies on honey glass over a bronze foot. The glass is one picture, three times round the shade, and its rim dips a little under each flower
export function glassLamp(k, { S = 1.12, own = true, power = 1 } = {}) { // own: yours to set
  const TIMES = 3, r = .19, h = .145, rim = .33, turned = (y, turns, n = 24) => k.lathe(BRONZE, turns.map(([a, b]) => [a * S, b * S]), { at: [0, y * S, 0], n });
  turned(0, [[.088, 0], [.093, .01], [.08, .022], [.045, .036], [.03, .055], [.042, .09], [.046, .115], [.034, .15], [.016, .18], [.011, .2], [.009, .4], [0, .46]]);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + .3; k.tube(BRONZE, [[.084, .018], [.046, .04], [.034, .06], [.045, .09], [.049, .115], [.036, .15], [.018, .185]].map(([q, y]) => [Math.cos(a) * q * S, y * S, Math.sin(a) * q * S]), .0045 * S, { n: 12, k: 5 }); }
  for (const s of [-1, 1]) { const q = s * .05 * S, y = .365 * S; k.add('litOwn', new THREE.SphereGeometry(.024 * S, 14, 10), { at: [q, y, 0], s: [1, 1.25, 1], c: [1, .72, .42], glow: 6 }); k.cyl(BRONZE, .013 * S, .013 * S, .034 * S, { at: [q, y + .04 * S, 0], n: 10 }); k.cyl(BRONZE, .0013, .0013, .13 * S, { at: [q + s * .022 * S, y - .03 * S, .012], n: 4 }); k.add(BRONZE, new THREE.SphereGeometry(.007 * S, 8, 6), { at: [q + s * .022 * S, y - .1 * S, .012] }); }
  const nu = 72, nv = 9, dip = (i) => .02 * r / .27 * Math.abs(Math.sin(i / nu * PI * TIMES * 3)), at = (i, j, m = 1) => { const a = i / nu * 2 * PI, q = j / nv, e = q * PI * .47, R = r * (.17 + .83 * Math.cos(e) ** .85) * m; return [Math.cos(a) * R * S, (rim + h * Math.sin(e) * m - dip(i) * (1 - q) ** 3) * S, -Math.sin(a) * R * S]; };
  const wall = (m, out) => { const g = sheet(nu, nv, (i, j) => at(i, j, m), [-out, 0, 0]), uv = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) uv.push(i / nu * TIMES, .004 + .992 * j / nv); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }; k.add('tiffany', wall(1, 1), { glow: 2.8 }); k.add('tiffany', wall(.975, -1), { glow: 3.7 });
  k.add(BRONZE, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: nu }, (_, i) => V(...at(i, 0))), true), nu, .0032 * S, 5, true)); const up = at(0, nv), c = up[0] / S; turned(up[1] / S - .006, [[c + .004, 0], [c + .003, .008], [c * .7, .02], [.012, .028], [.008, .04], [.016, .052], [.012, .066], [0, .074]], 20);
  // what it gives: warm underneath and out of the top, and a little of the glass's own colours all round
  k.lamp([0, (rim + .02) * S, 0], [1, .62, .3], 1.7 * power, { r: .05, clear: .1, far: 9, own }); k.lamp([0, (rim + h + .1) * S, 0], [1, .6, .3], .4 * power, { r: .05, clear: .06, far: 6, own });
  for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .5, q = (r + .06) * S; k.lamp([Math.cos(a) * q, (rim + .07) * S, Math.sin(a) * q], [[1, .5, .12], [.3, .7, .3], [1, .28, .12]][i % 3], .06 * power, { r: .04, clear: .05, far: 5, own }); }
}
