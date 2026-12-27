import * as THREE from 'three';
import { W } from './kit.js';
import { models } from './mats.js';
import { SHOP, BAR, DEN, DEEP } from './plan.js';

// Makes the shapes small: what the headset needs of each corner, with its light, and nothing else. Used by the tools only; the app opens the result (src/meshes.js).
export function squash(k, light) {
  const half = THREE.DataUtils.toHalfFloat;
  return [...k.groups.values()].filter((g) => g.idx.length).map((g) => {
    const n = g.pos.length / 3, nor = new Int16Array(n * 4), tone = new Uint16Array(n * 4), out = { zone: g.zone, mat: g.mat, kind: g.kind, pos: new Float32Array(g.pos), nor, uv: new Float32Array(g.uv), tone, idx: new (n < 65536 ? Uint16Array : Uint32Array)(g.idx) };
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { nor[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, g.nor[i * 3 + j])) * 32767); tone[i * 4 + j] = half(g.col[i * 3 + j]); } tone[i * 4 + 3] = half(g.glow[i]); }
    if (g.kind === 'lm') { const l = out.luv = new Uint16Array(n * 2), H = light.rows || light.H; for (let i = 0; i < n; i++) { const [x, y] = k.spot(k.charts[g.chart[i]], g.cuv[i * 2], g.cuv[i * 2 + 1]); l[i * 2] = Math.round(x / W * 65535); l[i * 2 + 1] = Math.round(y / H * 65535); } }
    else { const a = out.lit = new Uint8Array(n * 4), b = out.aim = new Uint8Array(n * 4); g.dot.forEach((d, i) => { const q = (k.dotRow * W + d) * 4; for (let j = 0; j < 4; j++) { a[i * 4 + j] = light.light[q + j]; b[i * 4 + j] = light.aim[q + j]; } }); }
    if (g.kind === 'vx' && g.zone === 'bar' && light.own) { const a = out.own = new Uint8Array(n * 4); g.dot.forEach((d, i) => { const q = (k.dotRow * W + d) * 4; for (let j = 0; j < 4; j++) a[i * 4 + j] = light.own.light[q + j]; }); }
    if (g.mat === 'vinyl') { let best = 0, k0 = 0; for (let i = 0; i < n; i++) { if (g.nor[i * 3 + 1] < .9) continue; const s = out.lit[i * 4] + out.lit[i * 4 + 1] + out.lit[i * 4 + 2]; if (s > best) { best = s; k0 = i; } } for (let i = 0; i < n; i++) if (g.nor[i * 3 + 1] > .9) for (let j = 0; j < 4; j++) { out.lit[i * 4 + j] = out.lit[k0 * 4 + j]; out.aim[i * 4 + j] = out.aim[k0 * 4 + j]; if (out.own) out.own[i * 4 + j] = out.own[k0 * 4 + j]; } } // the record turns, so it is lit alike all round
    return out;
  });
}

// ---- what is solid, in small cubes, for pointing at things; and where there is room to stand
const CUBE = .05, CELL = .1, ROOM = .23;
const PARTS = ['street', 'front', 'old', 'shop', 'doorShut', 'doorOpen', 'entryShut', 'entryOpen', 'stairs', 'bar', 'den', 'denSeat', 'denShut', 'denOpen', 'denGap'];
export function solids(k, list = PARTS) {
  const out = []; for (const zone of list) {
    const gs = [...k.groups.values()].filter((g) => g.zone === zone && !['pane', 'field'].includes(g.mat)), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], most = ['street', 'front', 'old'].includes(zone) ? [[-24, -1, -.7], [19, 3.6, 27.5]] : [[-12, -9, -20], [9, 9, 9]];
    for (const g of gs) for (let i = 0; i < g.pos.length; i += 3) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], g.pos[i + j]); hi[j] = Math.max(hi[j], g.pos[i + j]); }
    const min = lo.map((v, j) => Math.max(v, most[0][j]) - .001), n = hi.map((v, j) => Math.ceil((Math.min(v, most[1][j]) - min[j]) / CUBE) + 1), bits = new Uint8Array(Math.ceil(n[0] * n[1] * n[2] / 8));
    const mark = (x, y, z) => { const a = Math.floor((x - min[0]) / CUBE), b = Math.floor((y - min[1]) / CUBE), c = Math.floor((z - min[2]) / CUBE); if (a < 0 || b < 0 || c < 0 || a >= n[0] || b >= n[1] || c >= n[2]) return; const i = (b * n[2] + c) * n[0] + a; bits[i >> 3] |= 1 << (i & 7); };
    const broad = (p, A, B, C) => { const side = (a, b, x, z) => (p[b] - p[a]) * (z - p[a + 2]) - (p[b + 2] - p[a + 2]) * (x - p[a]); for (let c = 0; c < n[2]; c++) for (let a = 0; a < n[0]; a++) { const x = min[0] + (a + .5) * CUBE, z = min[2] + (c + .5) * CUBE, q = [side(A, B, x, z), side(B, C, x, z), side(C, A, x, z)]; if (q.every((v) => v >= 0) || q.every((v) => v <= 0)) mark(x, p[A + 1], z); } }; // the road and the pavement: flat, and too long to go over dot by dot
    for (const g of gs) for (let t = 0; t < g.idx.length; t += 3) { const [A, B, C] = [0, 1, 2].map((q) => g.idx[t + q] * 3), p = g.pos, e = (a, b) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]), s = Math.max(1, Math.ceil(Math.max(e(A, B), e(B, C), e(C, A)) / (CUBE * .6))); if (s > 1500) { if (Math.max(p[A + 1], p[B + 1], p[C + 1]) - Math.min(p[A + 1], p[B + 1], p[C + 1]) < .01) broad(p, A, B, C); continue; } for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const u = i / s, v = j / s, w = 1 - u - v; mark(p[A] * w + p[B] * u + p[C] * v, p[A + 1] * w + p[B + 1] * u + p[C + 1] * v, p[A + 2] * w + p[B + 2] * u + p[C + 2] * v); } }
    out.push({ zone, min, n, cube: CUBE, bits });
  }
  return out;
}
const grid = (k, x0, z0, x1, z1, floor, zones) => {
  const w = Math.ceil((x1 - x0) / CELL), h = Math.ceil((z1 - z0) / CELL), a = new Uint8Array(w * h), b = new Uint8Array(w * h), R = Math.round(ROOM / CELL), I = (v, c, s) => Math.max(0, Math.min(s - 1, Math.floor((v - c) / CELL)));
  for (const g of k.groups.values()) { if (!zones.includes(g.zone)) continue; const p = g.pos, q = g.idx; for (let i = 0; i < q.length; i += 3) { const [m, n, o] = [q[i] * 3, q[i + 1] * 3, q[i + 2] * 3]; if (Math.max(p[m + 1], p[n + 1], p[o + 1]) < floor + .14 || Math.min(p[m + 1], p[n + 1], p[o + 1]) > floor + 1.8) continue; const X0 = Math.min(p[m], p[n], p[o]), X1 = Math.max(p[m], p[n], p[o]), Z0 = Math.min(p[m + 2], p[n + 2], p[o + 2]), Z1 = Math.max(p[m + 2], p[n + 2], p[o + 2]); if (X1 < x0 || X0 > x1 || Z1 < z0 || Z0 > z1) continue; for (let z = I(Z0, z0, h); z <= I(Z1, z0, h); z++) for (let x = I(X0, x0, w); x <= I(X1, x0, w); x++) a[z * w + x] = 1; } }
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { let hit = x < R || z < R || x >= w - R || z >= h - R; for (let j = -R; j <= R && !hit; j++) for (let i = -R; i <= R && !hit; i++) hit = a[(z + j) * w + x + i] === 1; b[z * w + x] = hit ? 1 : 0; }
  return { x0, z0, w, h, cell: CELL, a: b };
};
export const standing = (k) => ({ out: grid(k, -23, .3, 18.6, 27, 0, ['street', 'front', 'old']), shut: grid(k, -SHOP.x, SHOP.z, SHOP.x, -.05, 0, ['shop']), ajar: grid(k, -SHOP.x, SHOP.z, SHOP.x, -.05, 0, ['shop', 'doorOpen']), bar: grid(k, -BAR.x, BAR.z0, BAR.x, BAR.z1, BAR.y, ['bar', 'denShut']), den: grid(k, DEN.x0, DEN.z0, DEN.x1, DEN.z1, DEN.y, ['den', 'denSeat', 'denOpen']) });
export const standingBelow = (k) => { const { x, r, zc, y, bay } = DEEP, f = grid(k, x - r, zc - r, x + r, bay.back, y, ['deep', 'deepSeat']); for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) { const X = f.x0 + (i + .5) * f.cell - x, Z = f.z0 + (j + .5) * f.cell; if ((Z < zc && Math.hypot(X, Z - zc) > r - .62) || (Z > DEEP.front - .15 && Math.abs(X) > bay.w - .25)) f.a[j * f.w + i] = 1; } return { deep: f }; }; // the round room: not in the glass

const NAME = new Map([[Float32Array, 'f'], [Int16Array, 'i'], [Uint16Array, 'h'], [Uint8Array, 'b'], [Uint32Array, 'u']]);
export function pack(k, light, below = false) { // everything in one file. light: cut to the rows that hold pieces of the map, since the corners carry their own
  const parts = []; let at = 0; const put = (a) => { const r = [NAME.get(a.constructor), at, a.length]; parts.push(a); at += a.byteLength; const pad = (4 - at % 4) % 4; if (pad) { parts.push(new Uint8Array(pad)); at += pad; } return r; };
  const list = squash(k, { ...light, rows: k.dotRow }).map(({ zone, mat, kind, ...of }) => ({ zone, mat, kind, of: Object.fromEntries(Object.entries(of).map(([n, a]) => [n, put(a)])) }));
  const solid = solids(k, below ? ['deep', 'deepSeat', 'deepScreen'] : undefined).map((s) => ({ ...s, bits: put(s.bits) })), free = Object.fromEntries(Object.entries(below ? standingBelow(k) : standing(k)).map(([n, f]) => [n, { ...f, a: put(f.a) }])), src = (t) => (t ? new URL(t.image.src).pathname.slice(1) : undefined);
  const used = new Set(list.map((g) => g.mat)), kept = Object.fromEntries(Object.entries(models).filter(([n]) => used.has(n)).map(([n, m]) => [n, { ...m, map: src(m.map), bumps: src(m.bumps), arm: src(m.arm), flip: false }]));
  const head = new TextEncoder().encode(JSON.stringify({ H: k.dotRow, rows: k.rows, list, solid, free, models: kept })), top = new Uint8Array(4 + head.length + (4 - head.length % 4) % 4); new DataView(top.buffer).setUint32(0, head.length, true); top.set(head, 4); return new Blob([top, ...parts]);
}
