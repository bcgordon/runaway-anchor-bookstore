import * as THREE from 'three';
import { put } from '../models.js';
import * as t from '../things.js';
import { sign, STACKS } from '../paint.js';
import { dice } from '../kit.js';
import { rugged, cases, washes, palm } from './shop.js';
import { candle, readingLamp, curtain, cafeTable, lowTable, oil } from './parlour.js';
import { nook } from './nook.js';
import { recordWall } from './den.js';
import { barStool } from './stool.js';
import { couch, upholster } from './leather.js';
import shield from '../crest.json';
import * as plan from '../plan.js';
const fore = (o) => ({ ...o, ...Object.fromEntries(['z', 'z0', 'z1'].filter((k) => k in o).map((k) => [k, +(o[k] + plan.BACK).toFixed(4)])) }), { DOOR } = plan, SHOP = fore(plan.SHOP), STAIRS = fore(plan.STAIRS), BAR = fore(plan.BAR), ROLL = fore(plan.ROLL); // see BACK in src/plan.js

// Behind the shelf: a landing, the stairs, and the speakeasy, which lies under the shop.
const bottomX = STAIRS.land + (STAIRS.n - 1) * STAIRS.tread;

export function stairs(k) {
  k.zone = 'stairs'; const r = dice(31), { x0, land, n, tread, rise, z0, z1 } = STAIRS, Y = BAR.y, end = 3.45, H = 2.55; k.rnd = r;
  k.quad('planks', [x0, 0, z1], [land - x0, 0, 0], [0, 0, z0 - z1], {}); k.quad('planks', [DOOR.x0, .0, SHOP.z + .02], [DOOR.x1 - DOOR.x0, 0, 0], [0, 0, z1 - SHOP.z - .02], {});
  for (const [x, s] of [[DOOR.x0, 1], [DOOR.x1, -1]]) k.quad('mahog', s > 0 ? [x, 0, SHOP.z] : [x, 0, z1], [0, 0, s > 0 ? z1 - SHOP.z : SHOP.z - z1], [0, DOOR.h, 0], { turn: true }); k.quad('mahog', [DOOR.x0, DOOR.h, z1], [DOOR.x1 - DOOR.x0, 0, 0], [0, 0, SHOP.z - z1]);
  const brick = 'brickBar'; k.wall(brick, [end, Y, z1], [x0 - end, 0, 0], [0, H - Y, 0], [[end - DOOR.x1, -Y, end - DOOR.x0, DOOR.h - Y], [end - BAR.door[1], 0, end - BAR.door[0], BAR.door[2]]], { d: .9 }); k.quad(brick, [x0, Y, z0], [end - x0, 0, 0], [0, H - Y, 0], { d: .9 }); k.quad(brick, [x0, 0, z1], [0, 0, z0 - z1], [0, H, 0], {}); k.quad(brick, [end, Y, z0], [0, 0, z1 - z0], [0, H - Y, 0], {});
  for (let i = 0; i < n; i++) { const x = land + (i - 1) * tread, y = -i * rise; k.quad('mahog', [land + i * tread, y, z0], [0, 0, z1 - z0], [0, -rise, 0].map((v, q) => (q === 1 ? v : 0)), {}); if (i > 0) { k.box('planks', x, y - .03, z0, x + tread + .025, y, z1, { bevel: .008, grain: 'z', d: 1.2, skip: 'zZx' }); k.leaf('brass', [x + tread + .002, y + .0012, z1 - .1], [.02, 0, 0], [0, 0, z0 - z1 + .2]); } }
  k.quad('planks', [bottomX, Y, z1], [end - bottomX, 0, 0], [0, 0, z0 - z1], {}); // the bottom
  k.quad('plasterDark', [x0, H, z0], [land - x0 + .4, 0, 0], [0, 0, z1 - z0], {}); { const a = land + .4, b = 1.9, yb = Y + 2.45; k.quad('plasterDark', [a, H, z0], [b - a, yb - H, 0], [0, 0, z1 - z0], { d: .7 }); k.quad('plasterDark', [b, yb, z0], [end - b, 0, 0], [0, 0, z1 - z0], {}); }
  // a rail each side, and lamps that lead you down
  for (const z of [z0 + .07, z1 - .07]) { k.tube('brass', [[land - .15, .92, z], [land, .9, z], [bottomX, Y + .9 + rise * .4, z], [bottomX + .25, Y + .92, z]], .019, { n: 50, k: 12, tension: .02 }); for (let i = 0; i < 6; i++) { const q = .06 + i * .175, x = land + (bottomX - land) * q, y = .9 + (Y + rise * .4) * q; k.tube('brass', [[x, y - .015, z], [x, y - .06, z], [x, y - .07, z + (z < -11 ? -.07 : .07)]], .007); } }
  t.sconce(k, x0 + .001, 1.62, -10.95, Math.PI / 2, { power: 1.1 }); for (const [q, z, ry] of [[.18, z0, 0], [.5, z1, Math.PI], [.82, z0, 0]]) t.sconce(k, land + (bottomX - land) * q, 1.72 + Y * q, z, ry, { power: 1.15 }); t.sconce(k, end, Y + 1.7, -10.95, -Math.PI / 2, { power: 1.0 });
  for (const [i, q] of [['irises', .3], ['plum', .42], ['snow', .62], ['fireworks', .74]]) t.frame(k, i, land + (bottomX - land) * q, 1.65 + Y * q, z0, 0, .34, 'brassOld');
}

export function panelling(k, P, ry, len) { k.at(...P, ry, () => { k.box('walnut', 0, 0, 0, len, 1.02, .03, { skip: 'yz', grain: 'x', d: .8 }); k.box('walnut', 0, 1.02, 0, len, 1.06, .06, { bevel: .01, skip: 'z', grain: 'x' }); k.box('walnut', 0, 0, .03, len, .16, .046, { bevel: .006, skip: 'yz', grain: 'x' }); const n = Math.max(1, Math.round(len / .62)), w = len / n; for (let i = 0; i < n; i++) k.box('walnut', i * w + .07, .24, .03, (i + 1) * w - .07, .93, .044, { bevel: .012, skip: 'z', grain: 'y', d: .8 }); }); }
export function bar(k) {
  k.zone = 'bar'; const r = dice(52), { x: X, y: Y, z0, z1, h: H, door } = BAR; k.rnd = r;
  k.at(0, Y, 0, 0, () => {
    const L = z1 - z0; k.quad('oldboards', [-X, 0, z1], [2 * X, 0, 0], [0, 0, -L], { d: 1.25, turn: true }); k.quad('plasterDark', [-X, H, z0], [2 * X, 0, 0], [0, 0, L], { d: .7 });
    k.wall('brickBar', [-X, 0, z1], [0, 0, -L], [0, H, 0], [[fore(plan.BAR).z1 - plan.GATE.z1 - plan.BACK, 0, fore(plan.BAR).z1 - plan.GATE.z0 - plan.BACK, plan.GATE.h]], { d: .9 }); k.quad('plaster', [X, 0, z0], [0, 0, L], [0, H, 0], { d: 1 }); k.wall('brickBar', [-X, 0, z0], [2 * X, 0, 0], [0, H, 0], [[door[0] + X, 0, door[1] + X, door[2]]], { d: .9 }); k.quad('plaster', [X, 0, z1], [-2 * X, 0, 0], [0, H, 0], { d: 1 });
    for (const [x, s] of [[door[0], 1], [door[1], -1]]) k.quad('mahog', s > 0 ? [x, 0, z0] : [x, 0, z0 - .26], [0, 0, s > 0 ? -.26 : .26], [0, door[2], 0], { turn: true }); k.quad('mahog', [door[0], door[2], z0 - .26], [door[1] - door[0], 0, 0], [0, 0, .26]); k.quad('oldboards', [door[0], .001, z0], [1, 0, 0], [0, 0, -.27]);
    for (const [a, b, c, d] of [[door[0] - .1, 0, door[0], door[2] + .1], [door[1], 0, door[1] + .1, door[2] + .1], [door[0], door[2], door[1], door[2] + .1]]) k.box('mahog', a, b, z0, c, d, z0 + .03, { bevel: .008, skip: 'z' });
    for (let i = 0; i < 6; i++) { const z = z0 + .75 + i * 1.44, beam = (a, b, c, d) => k.box('walnut', a, H - .2, z + c, b, H, z + d, { bevel: .01, grain: 'x', skip: 'Yx', d: .8 }); if (i < 5) { beam(-X, X, -.09, .09); continue; }
      const [long, wide] = ROLL.slot, a = ROLL.x - long / 2, b = ROLL.x + long / 2; beam(-X, X, -.09, -wide / 2); beam(-X, X, wide / 2, .09); for (const [c, d] of [[-X, a], [b, X]]) k.box('walnut', c, H - .199, z - wide / 2, d, H - .16, z + wide / 2, { grain: 'x', d: .8, skip: 'zZY' }); } // the last has the big screen in it (src/screen.js), and a slot for it to come out of, filled in on either side of it
    // panelling round the walls that show
    const panel = (P, ry, len) => panelling(k, P, ry, len);
    panel([X, 0, z0], -Math.PI / 2, 0.55); panel([-X, 0, z0], 0, 1.95); panel([door[1] + .1, 0, z0], 0, X - door[1] - .1); panel([X, 0, z1], Math.PI, 2 * X); panel([-X, 0, z1], Math.PI / 2, .05);

    for (const [P, U, N] of [[[-X, 0, z0], [2 * X, 0, 0], [0, 0, 1]], [[-X, 0, z1], [2 * X, 0, 0], [0, 0, -1]], [[X, 0, z0], [0, 0, L], [-1, 0, 0]], [[-X, 0, z0], [0, 0, L], [1, 0, 0]]]) k.strip('walnut', [[0, H - .17], [.012, H - .17], [.018, H - .14], [.05, H - .11], [.075, H - .06], [.12, H - .04], [.125, H]], P, U, N, { d: .6 });
    backbar(k, r); counter(k, r);
    // ---- three booths down the right
    for (let i = 0; i < 3; i++) { const z = z0 + 1.55 + i * 1.78; t.banquette(k, X - .72, 0, z - .82, 0, 1.4); t.banquette(k, X - .72, 0, z + .82, Math.PI, 1.4); t.pedestal(k, X - .68, 0, z, 1.16, .68); readingLamp(k, X - .2, .75, z, Math.PI / 2, { power: 1.6 }); candle(k, X - .42, .75, z + .16, .1); k.at(X, 0, z, -Math.PI / 2, () => oil(k, ['cliff', 'lilies', 'bay'][i], 0, 1.72, .56)); for (const q of [0]) { k.tube('brass', [[X - .01, 2.24, z + q], [X - .08, 2.29, z + q], [X - .17, 2.26, z + q]], .006); k.cyl('brass', .017, .017, .3, { at: [X - .17, 2.25, z], r: [Math.PI / 2, 0, 0], n: 14 }); k.main(() => { k.leaf('lit', [X - .182, 2.2325, z + .14], [0, 0, -.28], [.024, 0, 0], undefined, [1, .7, .42], 4); k.lamp([X - .17, 2.22, z], [1, .6, .3], .55, { size: [[0, 0, .28], [.03, 0, 0]], dir: [.35, -1, 0], far: 3 }); }); } menuCard(k, X - .95, .751, z + .14, .4); }
    t.rocks(k, X - .92, .75, z0 + 1.45); t.coupe(k, X - .55, .75, z0 + 1.7); t.coupe(k, X - 1.0, .75, z0 + 3.2, [.5, .2, .05]); t.mug(k, X - .5, .75, z0 + 3.5); t.rocks(k, X - .85, .75, z0 + 5.0); 
    listening(k, r); library(k, r);
    // iron lanterns: one over the tables, and one either side of the sofa, out of the way of the screen
    for (const [x, z, p] of [[.45, z0 + 3.63, 2.3], [-1.62, z0 + 6.51, 1.5], [2.45, z0 + 6.51, 1.5]]) k.main(() => { put(k, 'lantern_chandelier_01', [x, H - .2, z], .4, .82, { glow: { Plane001_1: .5, Plane001_2: 2.4 }, tones: { Plane001_2: [1, .62, .3] }, swap: { Plane001_1: null, Plane001_2: 'lit' } }); k.lamp([x, H - .2 - .46, z], [1, .58, .27], p, { r: .07, clear: .42, far: 8 }); });
    k.at(0, 0, z0, 0, () => headBartender(k, -3.0, 1.74)); t.sconce(k, -2.2, 1.75, z0, 0, { power: .8 });
    k.at(-X, 0, -9.43, Math.PI / 2, () => crest(k, 0, 1.74));
  });
}
// The Head Bartender, in a dark wood frame with a brass label and a lamp over it. The same photograph hangs in the first Runaway Anchor, and it is shown exactly as it is
function headBartender(k, x, y) {
  const s = .6, m = .055, foot = .12, rail = .045, w = s / 2 + m, y0 = -s / 2 - foot, y1 = s / 2 + m; k.at(x, y, .004, 0, () => {
    for (const [a, b, c, d] of [[-w - rail, y0 - rail, w + rail, y0], [-w - rail, y1, w + rail, y1 + rail], [-w - rail, y0, -w, y1], [w, y0, w + rail, y1]]) k.box('mahog', a, b, 0, c, d, .038, { bevel: .007, d: 1, skip: 'z', grain: c - a > d - b ? 'x' : 'y' });
    for (const [a, b, c, d] of [[-w, y0, w, y0 + .006], [-w, y1 - .006, w, y1], [-w, y0, -w + .006, y1], [w - .006, y0, w, y1]]) k.box('brassOld', a, b, .01, c, d, .024, { d: .8, skip: 'z' });
    k.quad('paper', [-w, y0, .012], [2 * w, 0, 0], [0, y1 - y0, 0], { d: 1.2, c: 0x9a8468 }); k.quad('bartender', [-s / 2, -s / 2, .0145], [s, 0, 0], [0, s, 0], { uv: (u, v) => [u, v], d: 1.6 }); k.box('brassOld', -.205, y0 + .024, .012, .205, y0 + .098, .0185, { bevel: .003, d: 1, skip: 'z' }); k.leaf('nameplate', [-.2, y0 + .028, .0192], [.4, 0, 0], [0, .066, 0]);
    k.tube('brass', [[0, y1 + .03, .03], [0, y1 + .09, .06], [0, y1 + .12, .13], [0, y1 + .11, .17]], .0065); k.cyl('brass', .017, .017, .36, { at: [0, y1 + .1, .175], r: [0, 0, Math.PI / 2], n: 16 }); k.main(() => { k.leaf('lit', [-.165, y1 + .0825, .164], [.33, 0, 0], [0, 0, .024], undefined, [1, .72, .44], 4); k.lamp([0, y1 + .075, .17], [1, .7, .44], .3, { size: [[.32, 0, 0], [0, 0, .03]], dir: [0, -1, -.3], far: 4 }); });
  });
}
// The Gordon crest, carved out of wood and gilded, on a shield. How high every part of it stands is in src/crest.json, and the finer cuts are in its pictures (tools/crest.mjs)
function crest(k, x, y) {
  const w = .62, h = .8, { nx, ny, half, h: H } = shield, back = .028, deep = .016, at = (v, a) => { const q = v * ny, i = Math.min(ny - 1, Math.floor(q)); return a[i] + (a[i + 1] - a[i]) * (q - i); }, wide = (t) => at(t, half) * w / 2, rise = (i, j) => H[j * (nx + 1) + i] / 1000;
  k.at(x, y, 0, 0, () => { const N = k.m.clone(), put = (p, n) => { const a = new THREE.Vector3(...p).applyMatrix4(N), b = new THREE.Vector3(...n).transformDirection(N); return [a.x, a.y, a.z, b.x, b.y, b.z]; };
    k.patch('crest', (u, v) => { const t = 1 - v, i = Math.round(u * nx), j = Math.round(t * ny); return put([(u * 2 - 1) * wide(t), h / 2 - t * h, back + deep * rise(i, j)], [0, 0, 1]); }, w, h, nx, ny, { d: 1.6, uv: (u, v) => [.5 + (u - .5) * at(1 - v, half) * .998, v] });
    for (const s of [-1, 1]) k.patch('walnut', (u, v) => { const t = s < 0 ? 1 - u : u, j = Math.round(t * ny), e = .004, sl = (wide(Math.min(1, t + e)) - wide(Math.max(0, t - e))) / (h * 2 * e), l = Math.hypot(1, sl); return put([s * wide(t), h / 2 - t * h, v * (back + deep * rise(s < 0 ? 0 : nx, j))], [s / l, sl / l, 0]); }, h, back + deep * .3, ny, 1, { d: .7 }); k.quad('walnut', [-w / 2, h / 2, back + deep * .3], [w, 0, 0], [0, 0, -back - deep * .3], { d: .6 });
    const y1 = h / 2 + .02; k.tube('brass', [[0, y1 + .03, .004], [0, y1 + .09, .05], [0, y1 + .12, .13], [0, y1 + .11, .19]], .0065); k.cyl('brass', .017, .017, .36, { at: [0, y1 + .1, .2], r: [0, 0, Math.PI / 2], n: 16 }); k.main(() => { k.leaf('lit', [-.165, y1 + .0825, .189], [.33, 0, 0], [0, 0, .024], undefined, [1, .72, .44], 4); k.lamp([0, y1 + .075, .195], [1, .7, .44], .42, { size: [[.32, 0, 0], [0, 0, .03]], dir: [0, -1, -.36], far: 4 }); });
  });
}
function menuCard(k, x, y, z, ry) { k.at(x, y, z, ry, () => k.leaf('signs', [-.085, .001, .12], [.17, 0, 0], [0, 0, -.243], sign('card'), 0x9a9284)); }

// ---- the empty middle: two tables for two on a rug, square to the bar. And beside the way in, two leather chairs under the books
function library(k, r) {
  const C = plan.PAIRS.at.map(([x, z]) => [x, z + plan.BACK]); rugged(k, C[0][0], (C[0][1] + C[1][1]) / 2, 2.5, 3.1);
  cafeTable(k, ...C[0], 0, 4, { turn: 0, chairs: plan.PAIRS.chairs, fine: .09, dress(k, y) { readingLamp(k, 0, y, .12, 0, { power: 1.5 }); t.rocks(k, -.2, y, -.06); t.coupe(k, .19, y, -.08, [.5, .2, .05]); t.book(k, 20, [.0, y + .001, -.14], [-Math.PI / 2, .35, 0]); candle(k, -.2, y, .14, .09); } });
  cafeTable(k, ...C[1], 0, 9, { turn: 0, chairs: plan.PAIRS.chairs, fine: .09, dress(k, y) { for (const [a, b, h] of [[0, .1, .2], [.075, .16, .13], [-.07, .17, .09]]) candle(k, a, y, b, h); t.coupe(k, -.19, y, -.08); t.rocks(k, .2, y, -.04); t.pile(k, r, .02, y, -.17, 2); } });
  nook(k, r);
}
// ---- behind the bar: a dark wood front with lit glass shelves of bottles, and a mirror
const Z0 = -8.75, Z1 = -3.55;
function backbar(k, r) {
  const X = BAR.x, L = Z1 - Z0; k.at(-X, 0, Z1, Math.PI / 2, () => { k.box('mahog', 0, 0, 0, L, .92, .46, { skip: 'yz', grain: 'x', d: .8 }); k.box('walnut', -.02, .92, 0, L + .02, .965, .5, { bevel: .008, grain: 'x', d: 1.2 }); const n = 6, w = L / n; for (let i = 0; i < n; i++) { k.box('mahog', i * w + .05, .1, .46, (i + 1) * w - .05, .86, .476, { bevel: .008, skip: 'z', grain: 'y' }); k.add('brass', t.RB(.012, .08, .018, .005), { at: [(i + (i % 2 ? .12 : .88)) * w, .55, .484] }); }
    const T = 2.52, P = .11; for (let i = 0; i <= 3; i++) { const x = i * (L - P) / 3; k.box('mahog', x, .965, 0, x + P, T, .3, { bevel: .008, grain: 'y', skip: 'yz' }); k.box('mahog', x - .012, T - .14, 0, x + P + .012, T, .325, { bevel: .01, skip: 'z' }); k.box('mahog', x - .012, .965, 0, x + P + .012, 1.06, .325, { bevel: .01, skip: 'yz' }); }
    k.box('mahog', -.02, T, 0, L + .02, T + .16, .33, { grain: 'x', skip: 'z', bevel: .004 }); k.strip('mahog', [[.33, T + .16], [.345, T + .175], [.36, T + .19], [.4, T + .23], [.42, T + .25], [.42, T + .275], [0, T + .275]], [-.02, 0, 0], [L + .04, 0, 0], [0, 0, 1], { d: 1.2 });
    for (let i = 0; i < 3; i++) { const a = i * (L - P) / 3 + P, b = (i + 1) * (L - P) / 3; k.quad('mahog', [a, .97, .02], [b - a, 0, 0], [0, T - .97, 0], { d: 1 });
      for (const [j, y] of [.985, 1.36, 1.72, 2.08].entries()) { if (j) { k.box('white', a, y - .012, .03, b, y, .25, { d: .8, c: [.75, .8, .78] }); k.leaf('lit', [a, y - .0135, .235], [0, 0, -.012], [b - a, 0, 0], undefined, [1, .66, .34], 4); k.lamp([(a + b) / 2, y - .02, .225], [1, .56, .24], .2, { size: [[b - a - .05, 0, 0], [0, 0, .012]], dir: [0, -1, -.15], far: 2.5 }); } for (const row of [.09, .19]) { let x = a + .06; while (x < b - .05) { if (r() < .94) t.bottle(k, r, x, y, row + (r() - .5) * .012, { s: j === 3 ? .92 : 1, ry: (r() - .5) * .5, glow: row < .1 ? .05 : .02 }); x += .098 + r() * .02; } } }
      k.leaf('lit', [a, T - .003, .27], [0, 0, -.012], [b - a, 0, 0], undefined, [1, .66, .34], 4); k.lamp([(a + b) / 2, T - .015, .255], [1, .56, .24], .2, { size: [[b - a - .05, 0, 0], [0, 0, .012]], dir: [0, -1, -.15], far: 2.5 }); }
    put(k, 'bronze_whale_statue', [L * .5, T + .275, .2], -Math.PI / 2, .2); // on top
    for (const q of [.16, .5, .84]) { void q; } t.tableLamp(k, .3, .965, .3, { power: 1.0, h: .4 }); t.tableLamp(k, L - .3, .965, .3, { power: 1.0, h: .4 }); });
}
function counter(k, r) {
  const a = -2.72, b = -2.1, y = 1.08; k.box('mahog', a + .06, 0, Z0 + .04, b - .05, y - .05, Z1 - .04, { skip: 'yY', grain: 'z', d: 1 }); k.box('walnut', a, y - .05, Z0, b + .06, y, Z1, { bevel: .02, fine: 4, grain: 'z', d: 1.6 }); k.box('mahog', b - .05, 0, Z0 + .05, b - .03, .14, Z1 - .05, { skip: 'xy', bevel: .005 }); const n = 8, w = (Z1 - Z0 - .1) / n; for (let i = 0; i < n; i++) { const q = Z0 + .05 + i * w; k.box('mahog', b - .05, .2, q + .05, b - .034, .94, q + w - .05, { bevel: .007, skip: 'x', grain: 'y', d: 1 }); k.box('mahog', b - .034, .29, q + .13, b - .024, .85, q + w - .13, { bevel: .008, skip: 'x', grain: 'y', d: 1 }); }
  k.cyl('brass', .022, .022, Z1 - Z0 - .1, { at: [b + .1, .2, (Z0 + Z1) / 2], r: [Math.PI / 2, 0, 0], n: 18 }); for (let i = 0; i < 6; i++) k.tube('brass', [[b + .1, .2, Z0 + .3 + i * .92], [b + .03, .17, Z0 + .3 + i * .92], [b - .04, .17, Z0 + .3 + i * .92]], .01); k.leaf('lit', [b + .035, y - .052, Z0 + .1], [0, 0, Z1 - Z0 - .2], [-.012, 0, 0].map((v) => -v), undefined, [1, .6, .3], 0); for (let i = 0; i < 6; i++) k.lamp([b + .035, y - .07, Z0 + .15 + (i + .5) * (Z1 - Z0 - .3) / 6], [1, .52, .22], .075, { size: [[0, 0, (Z1 - Z0 - .3) / 6], [.03, 0, 0]], dir: [-.1, -1, 0], far: 2 });
  for (let i = 0; i < 6; i++) barStool(k, -1.62, Z0 + .55 + i * .82, -Math.PI / 2 + [.06, -.1, .03, .14, -.06, .08][i]);
  t.mug(k, -2.3, y, Z0 + 3.8, 0x2c4a3e, .4); for (const q of [.9, 2.62, 4.2]) menuCard(k, -2.36, y + .001, Z0 + q, Math.PI / 2); for (const q of [.42, 4.78]) readingLamp(k, -2.5, y, Z0 + q, Math.PI / 2, { power: 1.5 }); for (const [q, h] of [[2.45, .16], [2.53, .1]]) candle(k, -2.55, y, Z0 + q, h); put(k, 'seadogs_compass', [-2.42, y, Z0 + 1.75], Math.PI / 2 + .5, 1.2); for (let i = 0; i < 3; i++) put(k, 'food_lime_01', [-2.6 + i % 2 * .05, y, Z0 + 3.35 + i * .05], i, .9); // no bottles and no glasses on it: thin bright edges shimmer in the headset
  // three shaded lamps over the counter
  for (const q of [.9, 2.6, 4.3]) { const z = Z0 + q, x = -2.36, h = 1.98; k.lathe('copper', [[.028, .21], [.04, .18], [.06, .14], [.15, .05], [.165, 0]], { at: [x, h, z], n: 36 }); k.lathe('brass', [[.03, .18], [.056, .14], [.146, .05], [.162, 0]].reverse(), { at: [x, h - .001, z], n: 36 }); k.main(() => { k.add('lit', new THREE.SphereGeometry(.036, 16, 12), { at: [x, h + .06, z], c: [1, .66, .36], glow: 7 }); k.lamp([x, h + .045, z], [1, .57, .26], 1.15, { r: .045, cone: .1, soft: .5, far: 5 }); }); k.cyl('brass', .02, .026, .06, { at: [x, h + .24, z], n: 18 }); k.cyl('black', .004, .004, BAR.h - h - .27, { at: [x, (BAR.h + h + .27) / 2, z], n: 6 }); }
}

// ---- where the records play: a cabinet with the turntable, a wall of records, and the sofa
function listening(k, r) {
  const Z = BAR.z1, w = 2.1; k.at(.2, 0, Z, Math.PI, () => { // facing into the room
    k.box('walnut', -w / 2, .1, .03, w / 2, .62, .5, { grain: 'x', d: .8, skip: 'yzZ' }); k.quad('walnut', [-w / 2, .1, .12], [w, 0, 0], [0, .52, 0], { d: .5 }); k.box('walnut', -w / 2 - .02, .62, .02, w / 2 + .02, .66, .53, { bevel: .007, grain: 'x', d: 1.4 }); for (let i = 0; i <= 4; i++) { const x = -w / 2 + i * w / 4; k.box('walnut', Math.max(-w / 2, x - .013), .1, .12, Math.min(w / 2, x + .013), .62, .5, { grain: 'y', d: .6, skip: 'yYz' }); } for (const s of [-1, 1]) for (const q of [.1, .42]) k.cyl('brassOld', .014, .01, .1, { at: [s * (w / 2 - .1), .05, q], n: 12 });
    for (let i = 0; i < 4; i++) records(k, r, -w / 2 + i * w / 4 + .02, -w / 2 + (i + 1) * w / 4 - .03 - r() * .08, .105, .47);
    t.turntable(k, .02, .66, .27, 0); k.add('steel', t.RB(.4, .11, .32, .008), { at: [-.845, .73, .26] }); for (const [q, s] of [[-.975, .02], [-.905, .02], [-.725, .03]]) k.cyl('chrome', s, s, .02, { at: [q, .73, .43], r: [Math.PI / 2, 0, 0], n: 24 }); for (let i = 0; i < 3; i++) k.add('lit', new THREE.SphereGeometry(.02, 12, 10), { at: [-.945 + i * .1, .83, .24], s: [1, 1.9, 1], c: [1, .45, .15], glow: 1.8 }); k.lamp([-.845, .87, .3], [1, .45, .16], .05, { r: .06, far: 1.5 });
    { const [x, , z] = plan.CRATE.at, y = .66, a = x - .182, b = x + .182, z0 = z - .325, z1 = z + .1; k.box('walnut', a, y, z0, b, y + .012, z1, { d: .8 }); for (const s of [a, b - .012]) k.box('walnut', s, y + .012, z0, s + .012, y + .21, z1, { bevel: .003, grain: 'z', d: 1 }); k.box('walnut', a + .012, y + .012, z0, b - .012, y + .21, z0 + .012, { grain: 'x', d: 1 }); k.box('walnut', a + .012, y + .012, z1 - .012, b - .012, y + .135, z1, { bevel: .003, grain: 'x', d: 1 }); k.box('brassOld', x - .035, y + .06, z1, x + .035, y + .085, z1 + .003, {}); t.flick(k, r, 'sleeves', x, plan.CRATE.at[1], z - .165, .305, 14, .25); } // the crate to flip through: src/crate.js has the front two
    const f = cellOf(5); k.leaf('sleeves', [.42, .665, .2], [.31, 0, 0], [0, .3, -.08], f);
    t.tableLamp(k, .9, .66, .25, { power: 1.6, h: .46 }); t.speaker(k, -1.5, 0, .32, .12, .95); t.speaker(k, 1.52, 0, .32, -.12, .95); t.bigAnchor(k, 0, 1.92, .09, 0, .52, 'brassAnchor'); k.tube('brass', [[0, 2.66, 0], [0, 2.72, .1], [0, 2.7, .3]], .007); k.cyl('brass', .021, .021, .5, { at: [0, 2.69, .32], r: [0, 0, Math.PI / 2], n: 18 }); k.main(() => { k.leaf('lit', [-.24, 2.6685, .305], [.48, 0, 0], [0, 0, .03], undefined, [1, .74, .46], 5); k.lamp([0, 2.66, .31], [1, .62, .32], 1.7, { size: [[.46, 0, 0], [0, 0, .04]], dir: [0, -1, -.5], far: 5 }); });
    for (const [x, i] of [[-1.62, 'grapes'], [1.62, 'beach']]) { oil(k, i, x, 1.8, .64); k.at(x - .45, 0, 0, 0, () => washes(k, .9, 1, 2.26, 0, .24)); } });
  // velvet either side of where the big screen comes down (src/screen.js)
  for (const [a, b] of [[-2.72, -2.12], [2.5, 3.1]]) { curtain(k, a, b, Z - .1, .03, 2.66); k.cyl('brassOld', .014, .014, b - a + .1, { at: [(a + b) / 2, 2.68, Z - .1], r: [0, 0, Math.PI / 2], n: 12 }); for (const x of [a - .05, b + .05]) k.add('brassOld', new THREE.SphereGeometry(.026, 14, 10), { at: [x, 2.68, Z - .1] }); }
  // records from floor to ceiling, on the left wall of this corner. The middle of them is a door (src/world/den.js)
  k.at(-BAR.x, 0, -1.45, Math.PI / 2, () => recordWall(k, r));
  rugged(k, .3, -3.6, 2.4, 3.6, Math.PI / 2); k.at(.35, .012, -4.6, 0, () => couch(upholster(k, [.74, .62, .56]))); put(k, 'ArmChair_01', [-1.02, .012, -3.36], 1.05, .95); put(k, 'ArmChair_01', [2.15, .012, -3.72], -.95, .95);
  lowTable(k, r, .35, -3.42, Math.PI / 2, (h) => { t.rocks(k, -.14, h, -.2); t.coupe(k, .1, h, .18); t.pile(k, r, .02, h, -.38, 3); for (const [a, b, c] of [[.04, .4, .14], [-.05, .45, .09]]) candle(k, a, h, b, c); });
  // a low bookcase along the wall to the right of the sofa, with things on it and a picture over it
  k.at(BAR.x, 0, -3.92, -Math.PI / 2, () => { const T = 1.16; cases(k, r, 1.9, 2, { h: T, cornice: false, rooms: [.36, .32, .3], lid: .04 }); t.tableLamp(k, .3, T, .17, { power: 1.5 }); put(k, 'marble_bust_01', [1.5, T, .17], plan.HEAD.ry + Math.PI / 2, plan.HEAD.s); candle(k, 1.16, T, .2, .18); candle(k, 1.07, T, .15, .11); t.pile(k, r, .72, T, .16, 4); oil(k, 'scotland', .95, 1.84, .76, 1.25); k.at(.5, 0, 0, 0, () => washes(k, .9, 1, 2.46, 0, .6)); });
  palm(k, 3.5, 0, -1.72, .95, 'a');
}
const cellOf = (i) => (u, v) => [(i % 8 + .003 + u * .994) / 8, 1 - (Math.floor(i / 8) + .997 - v * .994) / 4];
// Records side by side, x0 to x1. Each is thinner than a dot of the headset's picture from across the room, so they aren't separate shapes, which would shimmer: they are painted side by side on a sheet (stacks in src/paint.js), which blurs evenly as it gets smaller
export function records(k, r, x0, x1, y, z) {
  let x = x0; while (x < x1) { r(); const w = .0032 + r() * .0022; r(); r(); r(); r(); x += w + .0004 + (r() < .06 ? .004 : 0); } // so that all that comes after stays where it was
  const w = x1 - x0, { wide, high, rows } = STACKS, row = Math.floor(Math.abs(x0 * 37 + y * 11 + z * 5) % rows), u0 = Math.abs(x0 * 7.3 + y * 3.1) % 1, front = z - .006; k.quad('stacks', [x0, y, front], [w, 0, 0], [0, high, 0], { uv: (u, v) => [u0 + u * w / wide, 1 - (row + 1 - (.006 + v * .988)) / rows] });
  k.quad('matt', [x0, y + high - .004, front], [w, 0, 0], [0, 0, -.29], { c: 0x5a5346 }); k.quad('matt', [x1, y, front], [0, 0, -.29], [0, high - .004, 0], { c: 0x4a4034 });
}
