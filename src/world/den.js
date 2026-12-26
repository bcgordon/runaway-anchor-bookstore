import * as THREE from 'three';
import { put } from '../models.js';
import * as t from '../things.js';
import { dice } from '../kit.js';
import { cases, rugged } from './shop.js';
import { candle, readingLamp, oil } from './parlour.js';
import { records } from './below.js';
import { readingChair, sheet, studs } from './leather.js';
import { DEN, GATE, HEARTH, DESK, SILL } from '../plan.js';

// A small room nobody has told you about, beyond the wall of records: a fire, a seat in the window, and a desk with a big screen that can show your own computer.
const PI = Math.PI, V = (...a) => new THREE.Vector3(...a);

// ---- the wall of records. The middle of it is a door, drawn twice: as it stands shut, and as it stands open, further back and to the side
const LONG = 1.85, T = .026, D = .36, ROWS = [.09, .44, .79, 1.14, 1.49, 1.84, 2.19], TOP = 2.52, A = .475, B = 1.375; // A, B: where the door begins and ends
const sleeve = (i) => (u, v) => [(i % 8 + .003 + u * .994) / 8, 1 - (Math.floor(i / 8) + .997 - v * .994) / 4];
function bay(k, r, a, b, rows, foot, roof, seed) { // a stack of shelves between two uprights, full of records
  for (const [x, s] of [[a, 1], [b, -1]]) k.box('walnut', s > 0 ? x : x - T, foot, .01, s > 0 ? x + T : x, roof, D, { grain: 'y', d: .6, skip: 'yz' });
  for (const y of rows) k.box('walnut', a + T, y - T, .01, b - T, y, D, { grain: 'x', d: .6, skip: 'zxX' }); k.box('walnut', a, roof - T, .01, b, roof, D, { grain: 'x', d: .6, skip: 'z' });
  rows.forEach((y, j) => { if (roof - y < .314) return; if ((seed * 3 + j * 5) % 7 === 3) { for (let x = a + T + .012; x + .31 < b - T; x += .33) k.leaf('sleeves', [x + (b - a - 2 * T - .31 > .1 ? .05 : .03), y, D - .05], [.31, 0, 0], [0, .305, -.06], sleeve(Math.floor(r() * 32))); return; } records(k, r, a + T + .003, b - T - .004 - (r() < .3 ? r() * .12 : 0), y, D - .02); });
}
function leafOf(k, zone, x, z) { const old = k.zone, r = dice(91), a = A + T / 2 + .004, b = B - T / 2 - .004, m = (a + b) / 2, h = GATE.h - .006; k.zone = zone; k.at(x, 0, z, 0, () => {
  bay(k, r, a, m + T / 2, ROWS.slice(0, 6), .012, h, 2); bay(k, r, m - T / 2, b, ROWS.slice(0, 6), .012, h, 4); k.box('walnut', a, .012, .3, b, .065, D - .01, { skip: 'yz' });
  k.box('timber', a, .012, -.03, b, h, .01, { grain: 'y', bevel: .004, skip: 'Z' }); for (const [c, d] of [[.13, .86], [1.0, 2.02]]) k.box('timber', a + .1, c, -.042, b - .1, d, -.03, { grain: 'y', bevel: .01, skip: 'Z' }); // its back, which is a plain oak door
  k.tube('brass', [[b - .055, .84, -.03], [b - .055, .85, -.078], [b - .055, 1.03, -.078], [b - .055, 1.04, -.03]], .009);
}); k.zone = old; }
export function recordWall(k, r) {
  k.wall('walnut', [0, 0, .01], [LONG, 0, 0], [0, TOP, 0], [[A, 0, B, GATE.h]], { d: .5 }); bay(k, r, 0, A + T / 2, ROWS, 0, TOP, 0); bay(k, r, B - T / 2, LONG, ROWS, 0, TOP, 5); for (const [a, b] of [[0, A], [B, LONG]]) k.box('walnut', a, 0, .3, b, .065, D - .01, { skip: 'yz' });
  const m = (A + B) / 2; for (const [a, b] of [[A - T / 2, m + T / 2], [m - T / 2, B + T / 2]]) bay(k, r, a, b, [2.19], 2.164, TOP, 1);
  leafOf(k, 'denShut', 0, 0); leafOf(k, 'denOpen', GATE.side, -GATE.back);
  // the way through, which only shows once it is open
  const old = k.zone, z = -.14, d = D - z, a = A + T / 2 + .0015, b = B - T / 2 - .0015, h = GATE.h - .0015; k.zone = 'denGap'; k.quad('walnut', [a, 0, D], [0, 0, -d], [0, h, 0], { turn: true }); k.quad('walnut', [b, 0, z], [0, 0, d], [0, h, 0], { turn: true }); k.quad('walnut', [a, h, z], [b - a, 0, 0], [0, 0, d], {}); k.quad('oldboards', [a, .0025, D + .012], [b - a, 0, 0], [0, 0, -d - .03], { d: 1.2 }); k.box('brass', a, .001, .02, b, .006, .04, { skip: 'y' }); k.zone = old;
}

// ---- the room
const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H } = DEN, W = X1 - X0, L = Z1 - Z0, WARM = [1, .6, .3];
export function den(k) {
  const r = dice(64); k.zone = 'den'; k.rnd = r;
  k.at(0, DEN.y, 0, 0, () => {
    const { a, b, deep, top } = SILL, hood = 2.12, back = Z1 + deep;
    k.quad('oldboards', [X0, 0, Z1], [W, 0, 0], [0, 0, -L], { d: 1.2 }); k.quad('cream', [X0, H, Z0], [W, 0, 0], [0, 0, L], { d: .7 }); k.quad('cream', [X0, 0, Z1], [0, 0, -L], [0, H, 0], { d: .9 }); k.quad('cream', [X0, 0, Z0], [W, 0, 0], [0, H, 0], { d: .9 });
    k.wall('cream', [X1, 0, Z0], [0, 0, L], [0, H, 0], [[GATE.z0 - Z0, 0, GATE.z1 - Z0, GATE.h]], { d: .9 }); k.wall('cream', [X1, 0, Z1], [-W, 0, 0], [0, H, 0], [[X1 - b, 0, X1 - a, hood]], { d: .9 });
    // the window's own little room, in old brick
    k.quad('cobble', [a, 0, back], [0, 0, -deep], [0, hood, 0], {}); k.quad('cobble', [b, 0, Z1], [0, 0, deep], [0, hood, 0], {}); k.quad('timber', [a, hood, Z1], [b - a, 0, 0], [0, 0, deep], {}); const w0 = .24, wide = b - a; k.wall('cobble', [b, 0, back], [-wide, 0, 0], [0, hood, 0], [[w0, SILL.foot, wide - w0, top]], {});
    timbers(k); window(k, a + w0, b - w0, back); seat(k, r);
    fireplace(k, r); desk(k, r);
    // books either side of the window
    k.at(a - .06, 0, Z1, PI, () => cases(k, r, a - .06 - X0 - .02, 1, { h: 2.12, wood: 'timber', cornice: false, deep: .28 })); k.at(X1 - .06, 0, Z1, PI, () => cases(k, r, X1 - .12 - b, 1, { h: 2.12, wood: 'timber', cornice: false, deep: .28 }));
    // an armchair by the fire, a small table with a lamp, a rug
    rugged(k, -6.05, -5.35, 1.7, 2.45, PI / 2); put(k, 'ArmChair_01', [-6.35, .012, -4.86], -PI / 2 - .42, .95); put(k, 'side_table_01', [-5.62, .012, -4.62], .2, .85, { c: [.5, .4, .35] }); t.tableLamp(k, -5.64, .482, -4.66, { power: 1.5, h: .42 }); t.mug(k, -5.5, .482, -4.52, 0x8a4a2c, .6); t.book(k, 3, [-5.76, .483, -4.48], [-PI / 2, .5, 0]);
    // the corner by the desk: a low bookcase with a lamp and leaves on it, and a tree in a pot in the other
    k.at(X0 + .02, 0, Z0, 0, () => cases(k, r, .8, 1, { h: .92, wood: 'timber', cornice: false, rooms: [.36, .33], lid: .04, deep: .3 })); put(k, 'calathea_orbifolia_01', [X0 + .28, 1.045, Z0 + .19], .4, 1.0, { only: (n) => n.endsWith('_a') }); k.lathe('matt', [[0, 0], [.07, 0], [.095, .13], [.1, .14], [.09, .14], [.085, .12], [0, .12]], { at: [X0 + .28, .92, Z0 + .19], n: 24, c: [.42, .19, .1] }); t.tableLamp(k, X0 + .64, .92, Z0 + .16, { power: 1.2, h: .36 });
    k.at(0, 0, 0, 0, () => pot(k, -4.62, -7.6));
    // pictures by the door
    k.at(X1, 0, -4.52, -PI / 2, () => { t.frame(k, 2, -.02, 1.66, .003, 0, .34, 'timber'); }); for (const [x, y, i, w] of [[-7.66, 1.62, 3, .26], [-4.86, 1.7, 1, .34]]) t.frame(k, i, x, y, Z0 + .003, 0, w, 'timber');
    lights(k);
  });
}
function pot(k, x, z) { k.lathe('matt', [[0, 0], [.13, 0], [.17, .26], [.18, .28], [.165, .28], [.155, .25], [0, .25]], { at: [x, 0, z], n: 28, c: [.42, .19, .1] }); for (const [n, s, ry, dx, dz] of [['_a', 1.5, 1.2, 0, 0], ['_b', 1.5, 4, .03, -.03]]) put(k, 'calathea_orbifolia_01', [x + dx, .26, z + dz], ry, s, { only: (q) => q.endsWith(n) }); }

// Oak posts and beams, the way an old cottage is held up
function timbers(k) {
  const o = { grain: 'x', bevel: .012, d: .8 }; for (const z of [-7.35, -6.45, -4.72]) k.box('timber', X0, H - .17, z - .085, X1, H, z + .085, { ...o, skip: 'xXY' }); k.box('timber', X0, H - .1, Z0, X1, H, Z0 + .06, { ...o, skip: 'xXYz' }); k.box('timber', X0, H - .1, Z1 - .06, X1, H, Z1, { ...o, skip: 'xXYZ' });
  const up = { grain: 'y', bevel: .01, d: .8, skip: 'yY' }, P = .028; for (const z of [Z0 + .07, -7.35, -6.6, -4.55, Z1 - .07]) k.box('timber', X0, 0, z - .07, X0 + P, H - .1, z + .07, up); for (const x of [-7.4, -5.3]) k.box('timber', x - .07, 0, Z0, x + .07, H - .1, Z0 + P, up); for (const z of [-7.35, Z1 - .07]) k.box('timber', X1 - .02, 0, z - .07, X1, H - .1, z + .07, up);
  k.box('timber', X0, 1.02, -7.28, X0 + P, 1.14, -6.67, { grain: 'z', bevel: .01, skip: 'zZ' }); // a rail between two of the posts
  for (const [a, b, c, d] of [[GATE.z0 - .12, 0, GATE.z0, GATE.h + .12], [GATE.z1, 0, GATE.z1 + .12, GATE.h + .12], [GATE.z0, GATE.h, GATE.z1, GATE.h + .12]]) k.box('timber', X1 - .02, b, a, X1, d, c, { grain: b ? 'z' : 'y', bevel: .006, skip: 'X' }); // round the door
  { const T = .14, h = GATE.h; k.quad('timber', [X1, 0, GATE.z1], [T, 0, 0], [0, h, 0], { turn: true, d: .8 }); k.quad('timber', [X1 + T, 0, GATE.z0], [-T, 0, 0], [0, h, 0], { turn: true, d: .8 }); k.quad('timber', [X1, h, GATE.z0], [T, 0, 0], [0, 0, GATE.z1 - GATE.z0], { turn: true, d: .8 }); k.quad('oldboards', [X1, .001, GATE.z1], [T, 0, 0], [0, 0, GATE.z0 - GATE.z1], {}); } // how thick the wall is
  k.box('brass', X1 - .32, 0, GATE.z0 - GATE.side - .02, X1 - .3, .006, GATE.z1, { skip: 'y', d: .6 }); // what the door runs on
  { const { a, b } = SILL, y = 2.12; k.box('timber', a - .16, y, Z1 - .05, b + .16, y + .19, Z1 + .01, { grain: 'x', bevel: .014, skip: 'Z' }); for (const x of [a, b]) k.box('timber', x - .055, 0, Z1 - .034, x + .055, y, Z1 + .02, { grain: 'y', bevel: .01, skip: 'yYZ' }); } // round the window
}
// Leaded glass, and a summer evening behind it that never ends: a painting, with a lamp to match
function window(k, a, b, z) {
  const { foot, top } = SILL, w = b - a, h = top - foot, far = 1, rim = .12, m = 1.25, n = .75, x0 = a - m, x1 = b + m, y0 = foot - n, y1 = top + n, zz = z + far, o = { d: .4, glow: .8 }, W0 = x1 - x0, H0 = y1 - y0;
  k.quad('meadow', [x1, y0, zz], [-W0, 0, 0], [0, H0, 0], { ...o, uv: (u, v) => [u, v] }); // and its edges, carried on towards you, so that you can't see past it
  k.quad('meadow', [x0, y0, zz], [0, 0, -far + .02], [0, H0, 0], { ...o, uv: (u, v) => [.999, v] }); k.quad('meadow', [x1, y0, z + .02], [0, 0, far - .02], [0, H0, 0], { ...o, uv: (u, v) => [.001, v] }); k.quad('meadow', [x0, y1, z + .02], [W0, 0, 0], [0, 0, far - .02], { ...o, uv: (u) => [1 - u, .999] }); k.quad('meadow', [x0, y0, zz], [W0, 0, 0], [0, 0, -far + .02], { ...o, uv: (u) => [1 - u, .001] });
  for (const [P, U, Q] of [[[a, foot, z + rim], [w, 0, 0], [0, 0, -rim]], [[a, top, z], [w, 0, 0], [0, 0, rim]], [[a, foot, z + rim], [0, 0, -rim], [0, h, 0]], [[b, foot, z], [0, 0, rim], [0, h, 0]]]) k.quad('cobble', P, U, Q, { d: .6 });
  const F = .045, bar = (x0, y0, x1, y1) => k.box('timber', x0, y0, z - .02, x1, y1, z + .05, { grain: x1 - x0 > y1 - y0 ? 'x' : 'y', bevel: .006, d: .8, skip: 'Z' }); bar(a, foot, b, foot + F); bar(a, top - F, b, top); for (let i = 0; i <= 3; i++) { const x = a + (w - F) * i / 3; bar(x, foot + F, x + F, top - F); } k.box('timber', a - .1, foot - .05, z - .1, b + .1, foot, z + .01, { grain: 'x', bevel: .01, skip: 'Z' });
  for (let i = 0; i < 3; i++) { const x0 = a + (w - F) * i / 3 + F, x1 = a + (w - F) * (i + 1) / 3, y0 = foot + F, y1 = top - F, cx = (x1 - x0) / 3, cy = (y1 - y0) / 5, wide = .007; for (const s of [1, -1]) for (let q = -5; q < 4; q++) { // lead, crossing in diamonds, cut off at the frame
    const at = (u) => (s > 0 ? x0 + (q + u) * cx : x1 - (q + u) * cx), lo = Math.max(0, -q), hi = Math.min(5, 3 - q); if (hi <= lo) continue; const p = V(at(lo), y0 + lo * cy, z + .012), e = V(at(hi), y0 + hi * cy, z + .012), d = e.clone().sub(p), n = V(-d.y, d.x, 0).normalize().multiplyScalar(wide); if (n.x < 0) n.negate(); k.leaf('iron', [p.x + n.x / 2, p.y + n.y / 2, p.z], [-n.x, -n.y, 0], d.toArray()); }
    k.leaf('pane', [x1, y0, z + .02], [x0 - x1, 0, 0], [0, y1 - y0, 0]); }
  k.lamp([(a + b) / 2, (foot + top) / 2 + .1, z - .03], [1, .66, .36], 1.5, { size: [[w - .1, 0, 0], [0, h - .1, 0]], dir: [0, -.3, -1], far: 7 });
}
function seat(k, r) {
  const { a, b, deep, seat: S } = SILL, z = Z1 + deep; k.box('timber', a, 0, Z1 + .02, b, S - .09, Z1 + .05, { grain: 'x', d: .9, skip: 'xXyZ' }); for (let i = 0; i < 3; i++) { const w = (b - a - .14) / 3; k.box('timber', a + .1 + i * w, .08, Z1 + .008, a + .04 + (i + 1) * w, S - .14, Z1 + .02, { grain: 'x', bevel: .008, skip: 'Z' }); } k.box('timber', a, S - .1, Z1 - .02, b, S - .07, z, { grain: 'x', bevel: .008, skip: 'xXZ' });
  k.add('moss', t.RB(b - a - .03, .1, deep - .05, .035, 4), { at: [(a + b) / 2, S - .035, Z1 + deep / 2 - .01], uv: (u, v) => [u * 2, v * .6] });
  for (const [x, c, tilt, turn] of [[a + .24, 0xb4552f, -.32, .5], [a + .55, 0xc9a35c, -.36, .12], [b - .26, 0x5c6f3c, -.34, -.45], [b - .6, 0xa8483a, -.38, -.1]]) { const g = new THREE.SphereGeometry(.5, 22, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const f = (v) => Math.sign(v) * Math.abs(v * 2) ** .45 / 2; P.setXYZ(i, f(P.getX(i)), f(P.getY(i)), P.getZ(i) * (1 - .55 * Math.max(Math.abs(f(P.getX(i))), Math.abs(f(P.getY(i)))) ** 2 * 3)); } g.computeVertexNormals(); k.add('linen', g, { at: [x, S + .2, z - .13], r: [-tilt, turn, 0], s: [.4, .38, .15], c, uv: (u, v) => [u * 1.4, v * .8] }); } // cushions
  t.book(k, 27, [-6.3, S + .018, Z1 + .2], [-PI / 2, .7, 0]); t.mug(k, b - .14, SILL.foot, z - .05, 0x39503c, 2); void r;
}
function fireplace(k, r) {
  const { z, w, h: top, deep: d } = HEARTH, w2 = w / 2, f = .06, hw = .86; k.at(X0, 0, z, PI / 2, () => { // from here +x runs away from the window, and +z into the room
    k.wall('cobble', [-hw, 0, d], [2 * hw, 0, 0], [0, H, 0], [[hw - w2, f, hw + w2, f + top]], { d: 1.1 }); k.quad('cobble', [-hw, 0, 0], [0, 0, d], [0, H, 0], {}); k.quad('cobble', [hw, 0, d], [0, 0, -d], [0, H, 0], {});
    k.box('stone', -hw - .08, 0, d, hw + .08, f, d + .46, { bevel: .012, skip: 'yz', d: 1.2, c: [.62, .55, .46] }); k.box('timber', -hw - .1, 1.13, d - .02, hw + .1, 1.29, d + .19, { grain: 'x', bevel: .022, fine: 3, skip: 'z', d: 1.3 }); for (const s of [-1, 1]) k.box('timber', s * (hw - .16) - .06, .93, d, s * (hw - .16) + .06, 1.13, d + .13, { grain: 'y', bevel: .02, skip: 'zY' });
    k.box('stone', -w2 - .1, f + top, d, w2 + .1, f + top + .15, d + .025, { bevel: .01, skip: 'z', c: [.62, .55, .46] });
    const b0 = .04; k.quad('firebrick', [-w2, f, b0], [w, 0, 0], [0, top, 0], { d: 1.2 }); k.quad('firebrick', [-w2, f, d], [0, 0, b0 - d], [0, top, 0], { d: 1.2 }); k.quad('firebrick', [w2, f, b0], [0, 0, d - b0], [0, top, 0], { d: 1.2 }); k.quad('slabDark', [-w2, f, d], [w, 0, 0], [0, 0, b0 - d], {}); k.quad('iron', [-w2, f + top, b0], [w, 0, 0], [0, 0, d - b0], { d: .8 });
    for (const x of [-.24, -.12, 0, .12, .24]) k.tube('iron', [[x, f + .17, d - .05], [x, f + .085, d - .07], [x, f + .08, .1]], .008, { n: 14 }); for (const x of [-.27, .27]) { k.cyl('iron', .011, .011, .24, { at: [x, f + .12, d - .05], n: 10 }); k.add('iron', new THREE.SphereGeometry(.022, 14, 10), { at: [x, f + .25, d - .05] }); }
    const log = (x, y, zz, l, R, a, b) => k.add('bark', new THREE.CylinderGeometry(R, R * .9, l, 12, 3), { at: [x, y, zz], r: [b, a, PI / 2], c: [.35, .3, .27] }); log(-.02, f + .125, .15, .5, .042, .08, 0); log(.03, f + .13, .26, .46, .038, -.12, 0); log(0, f + .195, .2, .42, .036, .35, .05); for (let i = 0; i < 26; i++) k.add('lit', new THREE.IcosahedronGeometry(.009 + r() * .013, 0), { at: [(r() - .5) * .44, f + .088 + r() * .02 + (i % 3 ? 0 : .06), .11 + r() * .17], r: [r() * 3, r() * 3, 0], c: [1, .22 + r() * .14, .04], glow: 1.2 + r() * 2.6 });
    k.lamp([0, f + .28, .26], [1, .42, .14], 1.35, { r: .1, clear: .13, far: 7 }); k.lamp([0, f + .14, d + .08], [1, .4, .13], .34, { r: .07, clear: .12, far: 5 });
    // a stack of logs on the hearth
    for (const [i, [x, y]] of [[0, 0], [.1, 0], [.2, 0], [.05, .085], [.15, .085], [.1, .17]].entries()) k.add('bark', new THREE.CylinderGeometry(.047, .047, .3, 11, 2), { at: [-hw + .04 + x, f + .048 + y, d + .24], r: [PI / 2 + (i % 2) * .05, 0, 0], c: [.75, .6, .48] });
    // on the beam: a cottage you might have built, under glass, and a few candles
    const y = 1.29, zz = d + .08; k.at(.02, y, zz, .35, () => cottage(k)); candle(k, -.52, y, zz, .17); candle(k, -.42, y, zz + .03, .11); candle(k, .5, y, zz + .02, .14); t.pile(k, r, .72, y, zz - .02, 3); put(k, 'potted_plant_04', [-.76, y, zz - .01], 1, .62);
    k.at(0, 0, d - .012, 0, () => oil(k, 6, 0, 1.94, .74, .62));
  });
}
// A stone cottage and a round tower on a green mound, a hand high, with somebody at home
function cottage(k) {
  k.lathe('mahog', [[0, .022], [.118, .022], [.128, .012], [.13, 0]].reverse(), { n: 36 }); k.lathe('pane', [[.112, .022], [.114, .14], [.1, .2], [.065, .243], [.02, .26], [0, .262]], { n: 32 }); k.add('brassOld', new THREE.SphereGeometry(.009, 10, 8), { at: [0, .27, 0] });
  const g = 0x5f7a34, roof = [.24, .085, .05], wall = [.62, .53, .41]; k.lathe('moss', [[0, .043], [.075, .042], [.095, .034], [.106, .022]].reverse(), { n: 26, c: [1.6, 1.7, 1.2] });
  const house = (x, z, w, d, h, ry) => k.at(x, .0435, z, ry, () => { k.add('matt', new THREE.BoxGeometry(w, h, d, 2, 4, 2), { at: [0, h / 2, 0], c: wall }); const e = .006, up = w * .62, P = (a, b, c) => V(a, b, c); for (const s of [-1, 1]) { const p = P(s * (w / 2 + e), h - .004, s * (d / 2 + e)), q = P(0, 0, -s * (d + 2 * e)), v = P(-s * (w / 2 + e), up, 0); k.leaf('matt', p.toArray(), q.toArray(), v.toArray(), undefined, roof); const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-s * w / 2, h, s * d / 2, s * w / 2, h, s * d / 2, 0, h + up - .003, s * d / 2], 3)); tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, s, 0, 0, s, 0, 0, s], 3)); k.add('matt', tri, { c: wall }); }
    k.leaf('lit', [-.007, .012, d / 2 + .0006], [.014, 0, 0], [0, .02, 0], undefined, [1, .5, .16], 1); k.leaf('matt', [w / 2 - .02, 0, d / 2 + .0006], [.012, 0, 0], [0, .026, 0], undefined, [.16, .08, .04]); for (const q of [-.016, .01]) k.leaf('lit', [w / 2 + .0006, .014, q + .01], [0, 0, -.012], [0, .016, 0], undefined, [1, .5, .16], 1); k.add('matt', new THREE.BoxGeometry(.012, .04, .012), { at: [-w / 4, h + up * .7, -d / 5], c: wall }); });
  house(.012, .004, .062, .08, .042, .3); house(.052, -.034, .044, .05, .03, -.5); k.at(-.046, .0435, -.012, 0, () => { k.lathe('matt', [[.024, 0], [.0232, .02], [.0224, .045], [.0217, .068], [.0212, .08], [.021, .0885]], { n: 18, c: wall }); k.add('matt', new THREE.ConeGeometry(.031, .05, 18), { at: [0, .112, 0], c: roof }); for (const [a, y] of [[.5, .058], [1.6, .03], [-.6, .062]]) k.at(0, y, 0, a, () => k.leaf('lit', [-.005, 0, .0236], [.01, 0, 0], [0, .015, 0], undefined, [1, .5, .16], 1)); });
  for (const [x, z, s] of [[-.02, .058, .014], [.07, .03, .012], [-.075, .03, .015], [-.01, -.07, .017], [.03, -.075, .012], [-.066, -.05, .012]]) { k.cyl('matt', .002, .003, .02, { at: [x, .042, z], n: 5, c: [.2, .12, .06] }); k.add('petal', new THREE.IcosahedronGeometry(s, 1), { at: [x, .05 + s, z], c: new THREE.Color(g).multiplyScalar(.8 + s * 20) }); }
}
// ---- the desk: old oak, a big screen on the wall over it, and a buttoned chair
function desk(k, r) {
  const { x, z, w, h, screen: s } = DESK, a = x - w / 2, b = x + w / 2, back = Z0 + .03; k.box('timber', a, h - .05, back, b, h, z, { grain: 'x', bevel: .014, fine: 3, d: 1.6, skip: 'z' }); k.box('timber', a + .05, h - .16, back, b - .05, h - .05, z - .05, { grain: 'x', d: .8, skip: 'zY' });
  for (const [p, q] of [[a + .04, a + .46], [b - .46, b - .04]]) { k.box('timber', p, .05, back, q, h - .05, z - .05, { grain: 'y', d: .8, skip: 'zY' }); for (let i = 0; i < 3; i++) { const y = .1 + i * .195; k.box('timber', p + .025, y, z - .05, q - .025, y + .175, z - .036, { grain: 'x', bevel: .007, skip: 'z' }); k.add('brass', new THREE.SphereGeometry(.012, 12, 8), { at: [(p + q) / 2, y + .09, z - .024] }); } }
  k.quad('oxblood', [x - .44, h + .002, z - .06], [.88, 0, 0], [0, 0, -.4], { d: 1.4, c: [.7, .7, .7] });
  // a keyboard and a mouse, for when you can't see your own
  k.at(x - .06, h + .003, z - .235, 0, () => { k.add('black', t.RB(.4, .018, .14, .005, 2), { at: [0, .009, 0] }); for (let j = 0; j < 5; j++) { const n = [14, 14, 13, 12, 7][j]; for (let i = 0; i < n; i++) { const kw = .38 / n; k.box('china', -.19 + i * kw + .0015, .018, -.06 + j * .0245, -.19 + (i + 1) * kw - .0015, .0245, -.06 + j * .0245 + .021, { d: .3, still: true, skip: 'y', c: j === 2 && i > 0 && i < 12 ? [.55, .5, .42] : [.32, .36, .3] }); } } });
  k.add('china', new THREE.SphereGeometry(.5, 20, 12, 0, 2 * PI, 0, PI / 2), { at: [x + .28, h + .003, z - .23], s: [.062, .07, .11], c: [.3, .34, .28] });
  readingLamp(k, a + .2, h, back + .3, .5, { power: 1.5 }); t.headphones(k, b - .2, h, back + .24, -.5); t.mug(k, b - .42, h, z - .3, 0x8a4a2c, .7); put(k, 'potted_plant_04', [b - .42, h, back + .14], 2, .6); t.pile(k, r, a + .5, h, back + .1, 3); candle(k, a + .42, h, z - .2, .07);
  // the frame of the screen (the picture itself is src/computer.js), and a soft light behind it
  const e = .022, x0 = x - s.w / 2, x1 = x + s.w / 2, yy = s.y - DEN.y, y0 = yy - s.h / 2, y1 = yy + s.h / 2, f0 = s.z - .02, f1 = s.z + .012; k.at(0, 0, 0, 0, () => { for (const [p, q, u, v] of [[x0 - e, y0 - e, x1 + e, y0], [x0 - e, y1, x1 + e, y1 + e], [x0 - e, y0, x0, y1], [x1, y0, x1 + e, y1]]) k.box('black', p, q, f0, u, v, f1, { bevel: .004, d: .6, skip: 'z' }); k.quad('black', [x0, y0, s.z - .004], [s.w, 0, 0], [0, s.h, 0], { d: .2 }); });
  k.lamp([x, y1 + .05, Z0 + .04], [1, .7, .42], .3, { size: [[s.w - .1, 0, 0], [0, 0, .02]], dir: [0, 1, .25], far: 3 }); for (const q of [-1, 1]) k.lamp([x + q * (s.w / 2 + .05), yy, Z0 + .04], [1, .7, .42], .16, { size: [[0, s.h - .1, 0], [0, 0, .02]], dir: [q, 0, .25], far: 3 });
  const lay = (geo, at, c, mat, turn = [0, 0, 0]) => { const tone = geo.attributes.tone, C = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < C.length / 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = tone ? tone.getX(i) : 1; geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); k.add(mat, geo, { at, r: turn, c }); }; k.at(DESK.x, .011, DESK.chair, PI, () => { readingChair(lay); backing(lay); });
}
// These chairs were made to stand against a wall. This one can be walked round, so it has a leather back, drawn tight round the frame and nailed down
function backing(lay) {
  const half = [[0, -.462], [.2, -.461], [.36, -.458], [.415, -.446], [.445, -.415], [.456, -.37], [.458, -.28], [.458, -.19], [.45, -.172], [.4, -.166]], path = [...half.slice(1).reverse().map(([x, z]) => [-x, z]), ...half], ys = [.165, .17, .4, .65, .9, .985, 1.015, 1.03, 1.03], tuck = [.02, 0, -.004, -.008, -.004, 0, .012, .035, .09], n = path.length - 1;
  lay(sheet(n, ys.length - 1, (i, j) => { const [x, z] = path[i], q = tuck[j]; return [x * (1 - q * 1.6), ys[j], z + q * (z < -.3 ? 1 : 0), .8 + .2 * Math.min(1, (ys[j] - .16) * 4)]; }, [0, 0, -1]), [0, 0, 0], [.92, .88, .86], 'hide');
  const list = []; for (const s of [-1, 1]) for (let y = .2; y < 1; y += .034) list.push([s * .4595, y, -.2, s, 0, 0, .0062]); for (let x = -.4; x <= .401; x += .036) list.push([x, .19, -.463 + (Math.abs(x) > .37 ? .008 : 0), 0, 0, -1, .0062]); lay(studs(list), [0, 0, 0], [1, 1, 1], 'brassOld');
}
// ---- small lights on a string from beam to beam, and ivy along the oak
function lights(k) {
  const r = dice(8), string = (a, b, sag, n) => { const A = V(...a), B = V(...b), at = (q) => A.clone().lerp(B, q).add(V(0, -sag * 4 * q * (1 - q), 0)), P = Array.from({ length: 13 }, (_, i) => at(i / 12).toArray()); k.tube('black', P, .0028, { n: 24, k: 4 }); for (let i = 0; i < n; i++) { const p = at((i + .5) / n); k.cyl('black', .005, .005, .016, { at: [p.x, p.y - .006, p.z], n: 6 }); k.add('lit', new THREE.SphereGeometry(.0115, 8, 6), { at: [p.x, p.y - .025, p.z], s: [1, 1.35, 1], c: [1, .52, .18], glow: 1.25 }); } k.lamp(at(.5).add(V(0, -.04, 0)).toArray(), WARM, .2, { r: .12, far: 5 }); };
  const y = H - .16, n = 13; string([X0 + .45, y, -7.35], [-6.9, y, -6.45], .14, n); string([-6.9, y, -6.45], [-5.2, y, -7.35], .16, n); string([-5.2, y, -7.35], [X1 - .1, y, -6.45], .12, 9); string([X0 + .5, y, -4.72], [-6.7, y, -6.45], .16, n); string([-6.7, y, -6.45], [-5.1, y, -4.72], .17, n); string([-5.1, y, -4.72], [X1 - .1, y, -6.3], .14, n);
  const shape = [[0, 0], [.32, -.12], [.5, .2], [.24, .38], [.3, .72], [0, 1], [-.3, .72], [-.24, .38], [-.5, .2], [-.32, -.12]], leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute([[0, .35], ...shape].flatMap(([a, b]) => [a, b, -.25 * a * a]), 3)); leaf.setIndex(shape.flatMap((_, i) => [0, i + 1, (i + 1) % 10 + 1])); leaf.computeVertexNormals();
  const ivy = (pts, n, out) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))); k.tube('petal', pts, .004, { n: pts.length * 6, k: 5, c: [.12, .08, .035] }); for (let i = 0; i < n; i++) { const p = c.getPoint((i + r()) / n), s = .035 + r() * .035; k.add('petal', leaf, { at: [p.x + (r() - .5) * .07 + out[0] * r() * .05, p.y + (r() - .6) * .08, p.z + (r() - .5) * .07 + out[2] * r() * .05], r: [-.5 + r() * .9, Math.atan2(out[0], out[2]) + (r() - .5) * 1.9, PI + (r() - .5) * 1.6], s, c: [.07 + r() * .07, .17 + r() * .13, .035 + r() * .03] }); } };
  const { a, b } = SILL, q = Z1 - .07; ivy([[a - .12, 1.3, q + .02], [a - .1, 1.8, q], [a - .02, 2.2, q], [a + .5, 2.32, q], [-6.3, 2.25, q], [b - .5, 2.33, q], [b + .05, 2.2, q], [b + .1, 1.6, q + .01]], 150, [0, 0, -1]);
  const x = X0 + HEARTH.deep + .2; ivy([[x - .03, 1.32, HEARTH.z - .95], [x, 1.27, HEARTH.z - .55], [x + .01, 1.22, HEARTH.z - .1], [x, 1.26, HEARTH.z + .4], [x - .01, 1.28, HEARTH.z + .7], [x - .02, 1.0, HEARTH.z + .96]], 80, [1, 0, 0]);
}
