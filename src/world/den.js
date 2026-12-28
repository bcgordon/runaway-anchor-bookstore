import * as THREE from 'three';
import { put } from '../models.js';
import * as t from '../things.js';
import { dice } from '../kit.js';
import { cases, rugged, washes } from './shop.js';
import { candle, readingLamp, oil, curtain } from './parlour.js';
import { records, panelling } from './below.js';
import { glassLamp } from './nook.js';
import { wingChair, upholster } from './leather.js';
import { HATCH, DEN, GATE, HEARTH, DESK, SILL, CASE, CDS2, COMPANY } from '../plan.js';

// A small room nobody has told you about, beyond the wall of records: a fire, a seat in the window, and a desk with a big screen that can show your own computer. It is made of what the bar is made of: green plaster over walnut, dark brick, brass and leather.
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
  k.box('mahog', a, .012, -.03, b, h, .01, { grain: 'y', bevel: .004, skip: 'Z' }); for (const [c, d] of [[.13, .86], [1.0, 2.02]]) k.box('mahog', a + .1, c, -.042, b - .1, d, -.03, { grain: 'y', bevel: .01, skip: 'Z' }); // its back, which is a plain panelled door
  k.tube('brass', [[b - .055, .84, -.03], [b - .055, .85, -.078], [b - .055, 1.03, -.078], [b - .055, 1.04, -.03]], .009);
}); k.zone = old; }
export function recordWall(k, r) {
  k.wall('walnut', [0, 0, .01], [LONG, 0, 0], [0, TOP, 0], [[A, 0, B, GATE.h]], { d: .5 }); bay(k, r, 0, A + T / 2, ROWS, 0, TOP, 0); bay(k, r, B - T / 2, LONG, ROWS, 0, TOP, 5); for (const [a, b] of [[0, A], [B, LONG]]) k.box('walnut', a, 0, .3, b, .065, D - .01, { skip: 'yz' });
  const m = (A + B) / 2; for (const [a, b] of [[A - T / 2, m + T / 2], [m - T / 2, B + T / 2]]) bay(k, r, a, b, [2.19], 2.164, TOP, 1);
  { const old = k.zone; k.zone = 'denShut'; k.quad('walnut', [A, 0, .0115], [B - A, 0, 0], [0, GATE.h, 0], { d: .5 }); k.zone = old; } // behind the records in the door, and across the crack round it, so nothing shows through
  leafOf(k, 'denShut', 0, 0); leafOf(k, 'denOpen', GATE.side, -GATE.back);
  // the way through, which only shows once it is open
  const old = k.zone, z = -.14, d = D - z, a = A + T / 2 + .0015, b = B - T / 2 - .0015, h = GATE.h - .0015; k.zone = 'denGap'; k.quad('walnut', [a, 0, D], [0, 0, -d], [0, h, 0], { turn: true }); k.quad('walnut', [b, 0, z], [0, 0, d], [0, h, 0], { turn: true }); k.quad('walnut', [a, h, z], [b - a, 0, 0], [0, 0, d], {}); k.quad('oldboards', [a, .0025, D + .012], [b - a, 0, 0], [0, 0, -d - .03], { d: 1.2 }); k.box('brass', a, .001, .02, b, .006, .04, { skip: 'y' }); k.zone = old;
}

// ---- the room
const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H } = DEN, W = X1 - X0, L = Z1 - Z0;
export function den(k) {
  const r = dice(64); k.zone = 'den'; k.rnd = r;
  k.at(0, DEN.y, 0, 0, () => {
    const { a, b, deep, top } = SILL, hood = 2.12, back = Z1 + deep, P = { d: .9 };
    k.wall('oldboards', [X0, 0, Z1], [W, 0, 0], [0, 0, -L], [[HATCH.x0 - X0, Z1 - HATCH.z1, HATCH.x1 - X0, Z1 - HATCH.z0]], { d: 1.2 }); pit(k); k.quad('plasterDark', [X0, H, Z0], [W, 0, 0], [0, 0, L], { d: .7 }); k.quad('plaster', [X0, 0, Z1], [0, 0, -L], [0, H, 0], P); k.quad('plaster', [X0, 0, Z0], [W, 0, 0], [0, H, 0], P);
    k.wall('plaster', [X1, 0, Z0], [0, 0, L], [0, H, 0], [[GATE.z0 - Z0, 0, GATE.z1 - Z0, GATE.h]], P); k.wall('plaster', [X1, 0, Z1], [-W, 0, 0], [0, H, 0], [[X1 - b, 0, X1 - a, hood]], P);
    // the window's own little room, in the brick of the bar
    k.quad('brickBar', [a, 0, back], [0, 0, -deep], [0, hood, 0], {}); k.quad('brickBar', [b, 0, Z1], [0, 0, deep], [0, hood, 0], {}); k.quad('walnut', [a, hood, Z1], [b - a, 0, 0], [0, 0, deep], {}); const w0 = .24, wide = b - a; k.wall('brickBar', [b, 0, back], [-wide, 0, 0], [0, hood, 0], [[w0, SILL.foot, wide - w0, top]], {});
    // walnut panels, and beams overhead
    panelling(k, [X0, 0, Z0], 0, W); const h0 = HEARTH.z - .86, h1 = HEARTH.z + .86; panelling(k, [X0, 0, h0], PI / 2, h0 - Z0); panelling(k, [X0, 0, Z1], PI / 2, Z1 - h1); panelling(k, [X1, 0, GATE.z1 + .11], -PI / 2, Z1 - GATE.z1 - .11); woodwork(k); outlook(k, a + w0, b - w0, back); seat(k, r);
    fireplace(k, r); desk(k, r); listening(k, r);
    // books either side of the window, with a brass light over each, and velvet drawn back from it
    for (const [x, w] of [[a - .06, a - .08 - X0], [X1 - .06, X1 - .12 - b]]) k.at(x, 0, Z1, PI, () => { cases(k, r, w, 1, { h: 2.12, cornice: false, deep: .28 }); washes(k, w, 1, 2.12, .28, .8); });
    for (const [p, q] of [[a + .02, a + .36], [b - .36, b - .02]]) curtain(k, p, q, Z1 + .1, .02, hood - .07); k.cyl('brassOld', .012, .012, wide - .01, { at: [(a + b) / 2, hood - .055, Z1 + .1], r: [0, 0, PI / 2], n: 12 });
    // two chairs by the fire to sit and talk in, a small table between them with a stained-glass lamp like the one in the bar, a rug
    rugged(k, -6.05, -5.35, 1.7, 2.45, PI / 2); for (const [x, z, ry] of COMPANY.chairs) k.at(x, .012, z, ry, () => wingChair(upholster(k, [.74, .62, .56]))); { const [x, z] = COMPANY.table; put(k, 'side_table_01', [x, .012, z], .2, .85, { c: [.34, .26, .22] }); k.at(x - .01, .482, z - .03, .4, () => glassLamp(k, { S: .92, own: false, power: .2 })); t.rocks(k, x + .13, .482, z + .12); t.rocks(k, x - .17, .482, z + .02); t.book(k, 14, [x - .06, .483, z + .15], [-PI / 2, .5, 0]); }
    // the corner by the desk: a low bookcase with a lamp and leaves on it, and a tall plant in the other
    k.at(X0 + .02, 0, Z0 + .05, 0, () => cases(k, r, .8, 1, { h: .92, cornice: false, rooms: [.36, .33], lid: .04, deep: .3 })); put(k, 'calathea_orbifolia_01', [X0 + .28, 1.045, Z0 + .25], .4, .78, { only: (n) => n.endsWith('_a'), from: [-.998, 0, 0] }); k.lathe('brassOld', [[0, 0], [.07, 0], [.095, .13], [.1, .14], [.09, .14], [.085, .12], [0, .12]], { at: [X0 + .28, .92, Z0 + .25], n: 24 }); t.tableLamp(k, X0 + .64, .92, Z0 + .2, { power: 1.2, h: .36 });
    pot(k, -7.89, -7.08); t.sconce(k, X0, 1.72, -4.34, PI / 2, { power: 1.2 }); t.sconce(k, X1, 1.72, -7.45, -PI / 2, { power: 1.2 });
    // paintings, each under its own brass lamp
    for (const [x, y, i, w] of [[-7.66, 1.86, 'garden', .4], [-4.78, 1.78, 'bedroom', .46]]) { k.at(0, 0, Z0, 0, () => oil(k, i, x, y, w)); k.at(x - .3, 0, Z0, 0, () => washes(k, .6, 1, 2.2, -.04, .42)); }
  });
}
function pot(k, x, z) { // in the file the two halves of the plant stand a step apart: `from` brings each over the pot
  k.lathe('brassOld', [[0, 0], [.13, 0], [.17, .26], [.18, .28], [.165, .28], [.155, .25], [0, .25]], { at: [x, 0, z], n: 28 }); for (const [n, s, ry, dx, dz, X] of [['_a', 1.16, 1.2, 0, 0, -.998], ['_b', 1.25, 4, .03, -.03, 0]]) put(k, 'calathea_orbifolia_01', [x + dx, .26, z + dz], ry, s, { only: (q) => q.endsWith(n), from: [X, 0, 0] }); }

// Beams, a cornice, and the frames of the door and the window
function woodwork(k) {
  for (const z of [-7.35, -6.0, -4.65]) k.box('walnut', X0, H - .16, z - .085, X1, H, z + .085, { grain: 'x', bevel: .01, d: .8, skip: 'xXY' });
  for (const [P, U, N] of [[[X0, 0, Z0], [W, 0, 0], [0, 0, 1]], [[X0, 0, Z1], [W, 0, 0], [0, 0, -1]], [[X1, 0, Z0], [0, 0, L], [-1, 0, 0]], [[X0, 0, Z0], [0, 0, L], [1, 0, 0]]]) k.strip('walnut', [[0, H - .15], [.012, H - .15], [.018, H - .12], [.045, H - .09], [.07, H - .05], [.105, H - .035], [.11, H]], P, U, N, { d: .6 });
  for (const [a, b, c, d] of [[GATE.z0 - .1, 0, GATE.z0, GATE.h + .1], [GATE.z1, 0, GATE.z1 + .1, GATE.h + .1], [GATE.z0, GATE.h, GATE.z1, GATE.h + .1]]) k.box('mahog', X1 - .02, b, a, X1, d, c, { grain: b ? 'z' : 'y', bevel: .006, skip: 'X' }); // round the door
  { const T = .14, h = GATE.h; k.quad('mahog', [X1, 0, GATE.z1], [T, 0, 0], [0, h, 0], { turn: true, d: .8 }); k.quad('mahog', [X1 + T, 0, GATE.z0], [-T, 0, 0], [0, h, 0], { turn: true, d: .8 }); k.quad('mahog', [X1, h, GATE.z0], [T, 0, 0], [0, 0, GATE.z1 - GATE.z0], { turn: true, d: .8 }); k.quad('oldboards', [X1, .001, GATE.z1], [T, 0, 0], [0, 0, GATE.z0 - GATE.z1], {}); } // how thick the wall is
  k.box('brass', X1 - .32, 0, GATE.z0 - GATE.side - .02, X1 - .3, .006, GATE.z1, { skip: 'y', d: .6 }); // what the door runs on
  { const e = GATE.z0 - .1; k.quad('walnut', [X1 - .012, 0, Z0], [0, 0, e - Z0], [0, 1.02, 0], { d: .8 }); k.box('walnut', X1 - .018, 1.02, Z0, X1, 1.05, e, { grain: 'z', bevel: .004, skip: 'X' }); } // flat boards where the door runs aside
  { const { a, b } = SILL, y = 2.12; k.box('mahog', a - .1, y, Z1 - .035, b + .1, y + .12, Z1 + .01, { grain: 'x', bevel: .01, skip: 'Z' }); for (const x of [a - .035, b + .035]) k.box('mahog', x - .045, 0, Z1 - .034, x + .045, y, Z1 + .02, { grain: 'y', bevel: .008, skip: 'yYZ' }); } // round the window
}
// A tall window of dark wood and small panes, and Fifth Avenue outside, over the trees of the park, at whatever hour it is up there. What you see is looked up by the way you look (VIEW in src/mats.js)
const HOUR = { day: [1.6, 1.7, 1.8], evening: [.62, .38, .34], night: [.06, .085, .15] };
function outlook(k, a, b, z) {
  const { foot, top } = SILL, w = b - a, h = top - foot, rim = .14, F = .05, y0 = foot + F, y1 = top - F; k.quad('outlook', [b, foot, z + rim], [-w, 0, 0], [0, h, 0], { d: .2 });
  for (const [P, U, Q] of [[[a, foot, z + rim], [w, 0, 0], [0, 0, -rim]], [[a, top, z], [w, 0, 0], [0, 0, rim]], [[a, foot, z + rim], [0, 0, -rim], [0, h, 0]], [[b, foot, z], [0, 0, rim], [0, h, 0]]]) k.quad('ashlar', P, U, Q, { d: .7 });
  const bar = (p, q, s, u, n, m) => k.box('walnut', p, q, z + n, s, u, z + m, { grain: s - p > u - q ? 'x' : 'y', bevel: .005, d: .8, skip: 'Z' }); bar(a, foot, b, y0, -.02, .05); bar(a, y1, b, top, -.02, .05); const c = (w - F) / 3; for (let i = 0; i <= 3; i++) bar(a + c * i, y0, a + c * i + F, y1, -.02, .05);
  for (let i = 0; i < 3; i++) { const p = a + c * i + F, q = a + c * (i + 1), m = (p + q) / 2; bar(m - .009, y0, m + .009, y1, .004, .03); for (const t of [1 / 3, 2 / 3]) bar(p, y0 + (y1 - y0) * t - .009, q, y0 + (y1 - y0) * t + .009, .006, .028); k.leaf('pane', [q, y0, z + .02], [p - q, 0, 0], [0, y1 - y0, 0]); }
  k.box('mahog', a - .1, foot - .05, z - .1, b + .1, foot, z + .01, { grain: 'x', bevel: .01, skip: 'Z' });
  k.lamp([(a + b) / 2, (foot + top) / 2 + .1, z + rim - .015], [1, 1, 1], 5, { size: [[w - .04, 0, 0], [0, h - .04, 0]], dir: [0, -.3, -1], far: 7, by: HOUR });
}
function seat(k, r) {
  const { a, b, deep, seat: S } = SILL, z = Z1 + deep; k.box('walnut', a, 0, Z1 + .02, b, S - .09, Z1 + .05, { grain: 'x', d: .9, skip: 'xXyZ' }); for (let i = 0; i < 3; i++) { const w = (b - a - .14) / 3; k.box('walnut', a + .1 + i * w, .08, Z1 + .008, a + .04 + (i + 1) * w, S - .14, Z1 + .02, { grain: 'x', bevel: .008, skip: 'Z' }); } k.box('walnut', a, S - .1, Z1 - .02, b, S - .07, z, { grain: 'x', bevel: .008, skip: 'xXZ' });
  k.add('oxblood', t.RB(b - a - .03, .1, deep - .05, .035, 4), { at: [(a + b) / 2, S - .035, Z1 + deep / 2 - .01], uv: (u, v) => [u * 2, v * .6] });
  for (const [x, c, tilt, turn] of [[a + .24, 0x1f4a38, -.32, .5], [a + .55, 0x7a1f1f, -.36, .12], [b - .26, 0x8a6426, -.34, -.45], [b - .6, 0x1f4a38, -.38, -.1]]) { const g = new THREE.SphereGeometry(.5, 22, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const f = (v) => Math.sign(v) * Math.abs(v * 2) ** .45 / 2; P.setXYZ(i, f(P.getX(i)), f(P.getY(i)), P.getZ(i) * (1 - .55 * Math.max(Math.abs(f(P.getX(i))), Math.abs(f(P.getY(i)))) ** 2 * 3)); } g.computeVertexNormals(); k.add('linen', g, { at: [x, S + .2, z - .13], r: [-tilt, turn, 0], s: [.4, .38, .15], c, uv: (u, v) => [u * 1.4, v * .8] }); } // cushions
  t.book(k, 27, [-6.3, S + .018, Z1 + .2], [-PI / 2, .7, 0]); t.mug(k, b - .14, SILL.foot, z - .05, 0x2c4a3e, 2); void r;
}
function fireplace(k, r) {
  const { z, w, h: top, deep: d } = HEARTH, w2 = w / 2, f = .06, hw = .86; k.at(X0, 0, z, PI / 2, () => { // from here +x runs away from the window, and +z into the room
    k.wall('brickBar', [-hw, 0, d], [2 * hw, 0, 0], [0, H, 0], [[hw - w2, f, hw + w2, f + top]], { d: 1.1 }); k.quad('brickBar', [-hw, 0, 0], [0, 0, d], [0, H, 0], {}); k.quad('brickBar', [hw, 0, d], [0, 0, -d], [0, H, 0], {});
    k.box('slabDark', -hw - .08, 0, d, hw + .08, f, d + .46, { bevel: .012, skip: 'yz', d: 1.2 }); k.box('mahog', -hw - .1, 1.13, d - .02, hw + .1, 1.29, d + .19, { grain: 'x', bevel: .022, fine: 3, skip: 'z', d: 1.3 }); for (const s of [-1, 1]) k.box('mahog', s * (hw - .16) - .06, .93, d, s * (hw - .16) + .06, 1.13, d + .13, { grain: 'y', bevel: .02, skip: 'zY' });
    k.box('slabDark', -w2 - .1, f + top, d, w2 + .1, f + top + .15, d + .025, { bevel: .01, skip: 'z' });
    const b0 = .04; k.quad('firebrick', [-w2, f, b0], [w, 0, 0], [0, top, 0], { d: 1.2 }); k.quad('firebrick', [-w2, f, d], [0, 0, b0 - d], [0, top, 0], { d: 1.2 }); k.quad('firebrick', [w2, f, b0], [0, 0, d - b0], [0, top, 0], { d: 1.2 }); k.quad('slabDark', [-w2, f, d], [w, 0, 0], [0, 0, b0 - d], {}); k.quad('iron', [-w2, f + top, b0], [w, 0, 0], [0, 0, d - b0], { d: .8 });
    for (const x of [-.24, -.12, 0, .12, .24]) k.tube('iron', [[x, f + .17, d - .05], [x, f + .085, d - .07], [x, f + .08, .1]], .008, { n: 14 }); for (const x of [-.27, .27]) { k.cyl('iron', .011, .011, .24, { at: [x, f + .12, d - .05], n: 10 }); k.add('iron', new THREE.SphereGeometry(.022, 14, 10), { at: [x, f + .25, d - .05] }); }
    const log = (x, y, zz, l, R, a, b) => k.add('bark', new THREE.CylinderGeometry(R, R * .9, l, 12, 3), { at: [x, y, zz], r: [b, a, PI / 2], c: [.35, .3, .27] }); log(-.02, f + .125, .15, .5, .042, .08, 0); log(.03, f + .13, .26, .46, .038, -.12, 0); log(0, f + .195, .2, .42, .036, .35, .05); for (let i = 0; i < 26; i++) k.add('lit', new THREE.IcosahedronGeometry(.009 + r() * .013, 0), { at: [(r() - .5) * .44, f + .088 + r() * .02 + (i % 3 ? 0 : .06), .11 + r() * .17], r: [r() * 3, r() * 3, 0], c: [1, .22 + r() * .14, .04], glow: 1.2 + r() * 2.6 });
    k.lamp([0, f + .28, .26], [1, .42, .14], 1.35, { r: .1, clear: .13, far: 7 }); k.lamp([0, f + .14, d + .08], [1, .4, .13], .34, { r: .07, clear: .12, far: 5 });
    // a stack of logs on the hearth
    for (const [i, [x, y]] of [[0, 0], [.1, 0], [.2, 0], [.05, .085], [.15, .085], [.1, .17]].entries()) k.add('bark', new THREE.CylinderGeometry(.047, .047, .3, 11, 2), { at: [-hw + .04 + x, f + .048 + y, d + .24], r: [PI / 2 + (i % 2) * .05, 0, 0], c: [.75, .6, .48] });
    // on the beam: a cottage you might have built, under glass, and a few candles
    const y = 1.29, zz = d + .08; k.at(.02, y, zz, .35, () => cottage(k)); candle(k, -.52, y, zz, .17); candle(k, -.42, y, zz + .03, .11); candle(k, .5, y, zz + .02, .14); t.pile(k, r, .72, y, zz - .02, 3); put(k, 'potted_plant_04', [-.76, y, zz - .01], 1, .62); for (const x of [-.62, .62]) t.sconce(k, x, 1.86, d, 0, { power: 1.5 });
    k.at(0, 0, d - .012, 0, () => oil(k, 'wheat', 0, 1.9, .74));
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
// ---- a low cabinet of discs by the desk, with a CD player on it, the myStereo screen turned to the chair, and a speaker either side
function listening(k, r) {
  const { at, wide, deep: d, high: h, screen: s } = CDS2, w = wide / 2; k.at(at[0], 0, at[2], 0, () => {
    k.box('black', -w + .02, 0, 0, w - .02, .07, d - .05, { d: .5, skip: 'yYz' }); k.box('walnut', -w, .07, 0, w, h - .04, d, { grain: 'y', d: .8, skip: 'yYzZ' }); k.box('mahog', -w - .015, h - .04, 0, w + .015, h, d + .02, { bevel: .008, grain: 'x', d: 1.4, skip: 'z' }); k.quad('walnut', [-w, .07, .2], [wide, 0, 0], [0, h - .11, 0], { d: .5 });
    for (const x of [-w, -.01, w - .02]) k.box('walnut', x, .07, .2, x + .02, h - .04, d, { grain: 'y', d: .6, skip: 'yYz' }); for (const y of [.09, .3, .51]) { k.box('walnut', -w, y - .02, .2, w, y, d - .002, { grain: 'x', d: .5, skip: 'xXz' }); for (const x of [-w, 0]) t.cdRow(k, r, x + .024, x + w - .024 - r() * .1, y, d - .02); }
    t.cdDeck(k, 0, h, .25, 0); for (const q of [-1, 1]) t.speaker(k, q * .42, h, .17, -.12 - q * .1, .21); t.screen(k, ...s.p, s.ry, s.w, s.tip);
  });
}
// ---- the desk: dark mahogany, a big screen on the wall over it, and a chair low enough to see the room over
function desk(k, r) {
  const { x, z, w, h, screen: s } = DESK, a = x - w / 2, b = x + w / 2, back = Z0 + .03; k.box('mahog', a, h - .05, back, b, h, z, { grain: 'x', bevel: .014, fine: 3, d: 1.6, skip: 'z' }); k.box('mahog', a + .05, h - .16, back, b - .05, h - .05, z - .05, { grain: 'x', d: .8, skip: 'zY' });
  for (const [p, q] of [[a + .04, a + .46], [b - .46, b - .04]]) { k.box('mahog', p, .05, back, q, h - .05, z - .05, { grain: 'y', d: .8, skip: 'zY' }); for (let i = 0; i < 3; i++) { const y = .1 + i * .195; k.box('mahog', p + .025, y, z - .05, q - .025, y + .175, z - .036, { grain: 'x', bevel: .007, skip: 'z' }); k.add('brass', new THREE.SphereGeometry(.012, 12, 8), { at: [(p + q) / 2, y + .09, z - .024] }); } }
  k.quad('oxblood', [x - .44, h + .002, z - .06], [.88, 0, 0], [0, 0, -.4], { d: 1.4, c: [.7, .7, .7] });
  // a keyboard and a mouse, for when you can't see your own
  k.at(x - .06, h + .003, z - .235, 0, () => { k.add('black', t.RB(.4, .018, .14, .005, 2), { at: [0, .009, 0] }); for (let j = 0; j < 5; j++) { const n = [14, 14, 13, 12, 7][j]; for (let i = 0; i < n; i++) { const kw = .38 / n; k.box('china', -.19 + i * kw + .0015, .018, -.06 + j * .0245, -.19 + (i + 1) * kw - .0015, .0245, -.06 + j * .0245 + .021, { d: .3, still: true, skip: 'y', c: j === 2 && i > 0 && i < 12 ? [.55, .5, .42] : [.32, .36, .3] }); } } });
  k.add('china', new THREE.SphereGeometry(.5, 20, 12, 0, 2 * PI, 0, PI / 2), { at: [x + .28, h + .003, z - .23], s: [.062, .07, .11], c: [.3, .34, .28] });
  { // the computer, wired to the screen, the keyboard and the mouse. The light on it is src/computer.js
    const [cx, cy, cz] = CASE.at, [cw, ch, cd] = CASE.size, f = cz + cd / 2, y = h + .005; k.add('black', t.RB(cw, ch - .006, cd, .008, 3), { at: [cx, cy + .006 + (ch - .006) / 2, cz] }); k.add('brassOld', t.RB(cw - .03, ch - .022, .004, .0015, 1), { at: [cx, cy + .006 + (ch - .006) / 2, f + .0005] }); for (let i = 0; i < 9; i++) k.box('black', cx - .12 + i * .02, cy + .02, f + .002, cx - .112 + i * .02, cy + .042, f + .0032, { skip: 'z', d: .3 }); for (const s of [-1, 1]) k.box('black', cx + s * .12 - .015, cy, cz - .06, cx + s * .12 + .015, cy + .007, cz + .06, { d: .3, skip: 'yY' });
    const wire = (p, R = .0028) => k.tube('black', p, R, { n: 22 }); wire([[x - .08, y + .004, z - .3], [x - .1, y, z - .37], [x - .19, y, z - .47], [cx - cw / 2 - .035, y, cz + .06], [cx - cw / 2 - .03, y + .006, cz - .02], [cx - cw / 2 + .004, cy + .028, cz - .03]]); wire([[x + .28, y + .006, z - .284], [x + .27, y, z - .36], [x + .2, y, z - .47], [cx + cw / 2 + .04, y, cz + .06], [cx + cw / 2 + .03, y + .006, cz - .01], [cx + cw / 2 - .004, cy + .024, cz - .02]]);
    wire([[cx + cw / 2 - .004, cy + .034, cz - .06], [cx + cw / 2 + .05, cy + .03, cz - .062], [cx + cw / 2 + .1, y + .004, cz - .07], [cx + cw / 2 + .15, y + .01, cz - .1], [cx + cw / 2 + .16, cy + .06, cz - .118], [cx + cw / 2 + .16, cy + .12, cz - .122]], .0042);
  }
  readingLamp(k, a + .2, h, back + .3, .5, { power: 1.5 }); t.headphones(k, b - .2, h, back + .24, -.5); t.mug(k, b - .42, h, z - .3, 0x2c4a3e, .7); put(k, 'potted_plant_04', [b - .42, h, back + .14], 2, .6); t.pile(k, r, a + .5, h, back + .1, 3); candle(k, a + .42, h, z - .2, .07);
  // the frame of the screen (the picture itself is src/computer.js), and a soft light behind it
  const e = .022, x0 = x - s.w / 2, x1 = x + s.w / 2, yy = s.y - DEN.y, y0 = yy - s.h / 2, y1 = yy + s.h / 2, f0 = s.z - .02, f1 = s.z + .012; k.at(0, 0, 0, 0, () => { for (const [p, q, u, v] of [[x0 - e, y0 - e, x1 + e, y0], [x0 - e, y1, x1 + e, y1 + e], [x0 - e, y0, x0, y1], [x1, y0, x1 + e, y1]]) k.box('black', p, q, f0, u, v, f1, { bevel: .004, d: .6, skip: 'z' }); k.quad('black', [x0, y0, s.z - .004], [s.w, 0, 0], [0, s.h, 0], { d: .2 }); });
  k.lamp([x, y1 + .05, Z0 + .04], [1, .7, .42], .3, { size: [[s.w - .1, 0, 0], [0, 0, .02]], dir: [0, 1, .25], far: 3 }); for (const q of [-1, 1]) k.lamp([x + q * (s.w / 2 + .05), yy, Z0 + .04], [1, .7, .42], .16, { size: [[0, s.h - .1, 0], [0, 0, .02]], dir: [q, 0, .25], far: 3 });
  { const old = k.zone; k.zone = 'denSeat'; liftSeat(k, [HATCH.x0 - X0, Z1 - HATCH.z1]); k.zone = old; }
  jewel(k, HATCH.jewel[0], h, HATCH.jewel[2]);
}
// The desk chair, on the square of floor that it stands on, which can sink (src/visit.js). at: where on the boards that square was cut from. The same one stands in the room below
export function liftSeat(k, at) {
  const { x0, x1, z0, z1 } = HATCH, g = .004, w = x1 - x0 - 2 * g, d = z1 - z0 - 2 * g, b = .012; k.quad('oldboards', [x0 + g + b, 0, z1 - g - b], [w - 2 * b, 0, 0], [0, 0, 2 * b - d], { d: 1.2, at });
  for (const [a, c, e, f] of [[x0 + g, z0 + g, x1 - g, z0 + g + b], [x0 + g, z1 - g - b, x1 - g, z1 - g], [x0 + g, z0 + g + b, x0 + g + b, z1 - g - b], [x1 - g - b, z0 + g + b, x1 - g, z1 - g - b]]) k.box('brassOld', a, -.05, c, e, .001, f, { d: .6, skip: 'y' }); // a thin brass line round it
  k.at(DESK.x, .002, DESK.chair, PI, () => wingChair(upholster(k, [.74, .62, .56])));
}
// What you see of the way down: the thickness of the floor, and then dark wood
function pit(k) { const { x0, x1, z0, z1 } = HATCH, D = 1.1; for (const [P, U] of [[[x0, 0, z0], [x1 - x0, 0, 0]], [[x1, 0, z1], [x0 - x1, 0, 0]], [[x0, 0, z1], [0, 0, z0 - z1]], [[x1, 0, z0], [0, 0, z1 - z0]]]) { k.quad('walnut', P.map((v, i) => (i === 1 ? -.06 : v)), U, [0, .06, 0], { d: .5 }); k.quad('black', P.map((v, i) => (i === 1 ? -D : v)), U, [0, D - .06, 0], { d: .3 }); } }
// A small stone the colour of deep water, in a brass ring: the button
export function jewel(k, x, y, z, tip = 0) { k.at(x, y, z, 0, () => { if (tip) k.m.multiply(new THREE.Matrix4().makeRotationX(tip)); k.lathe('brass', [[.0125, .002], [.0135, .0055], [.0165, .0055], [.019, .003], [.0195, 0]].reverse(), { n: 28 }); k.lathe('gloss', [[0, .0095], [.005, .0088], [.0095, .0062], [.0125, .002]].reverse(), { n: 24, c: [.01, .2, .2], glow: .25 }); }); }
