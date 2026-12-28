import * as THREE from 'three';
import { DEEP, BAR, STAIRS } from './plan.js';
import { unzip } from './meshes.js';
// How the light falls on somebody, wherever they stand. Worked out ahead of time (tools/glow.mjs) at spots a step apart, at two heights, for each time of day and each choice of lamps; in between, it is a mix of the four nearest.
export const HIGH = [.5, 1.5], MID = (STAIRS.z0 + STAIRS.z1) / 2; // the two heights over the floor
// x0, z0: the first spot. cell: from one to the next. w, h: how many. by: what it depends on
export const AREAS = {
  street: { x0: -17, z0: .8, cell: 1.7, w: 21, h: 14, by: ['hour'] }, shop: { x0: -3.6, z0: -12.7, cell: .95, w: 9, h: 14, by: ['hour', 'shop'] }, stairs: { x0: -3, z0: MID, cell: .75, w: 9, h: 1, by: ['bar'] },
  bar: { x0: -3.7, z0: -13, cell: .95, w: 9, h: 10, by: ['bar'] }, den: { x0: -8, z0: -7.8, cell: .95, w: 5, h: 5, by: ['hour', 'bar'] }, deep: { x0: DEEP.x - 4.4, z0: -16.4, cell: 1.1, w: 9, h: 10, by: [] },
};
export const floorOf = (zone, y) => ({ deep: DEEP.y, bar: BAR.y, den: BAR.y })[zone] ?? y;
export async function glow() {
  const b = await unzip('person/light.gz'), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), all = new Uint16Array(b, 4 + n), num = Float32Array.from(all, (v) => THREE.DataUtils.fromHalfFloat(v)), at = {}; for (const [k, [from, good]] of Object.entries(head.at)) at[k] = { from: from / 1, good };
  // zone, x, z: where. key: such as 'day|warm'. out: eighteen colours, nine at each height
  return (zone, key, x, z, out) => { const A = AREAS[zone], s = at[`${zone}|${key}`] || at[`${zone}|${head.first[zone]}`]; if (!s) return false; const u = Math.max(0, Math.min(A.w - 1, (x - A.x0) / A.cell)), v = Math.max(0, Math.min(A.h - 1, (z - A.z0) / A.cell)), i = Math.min(A.w - 2, Math.floor(u)), j = Math.max(0, Math.min(A.h - 2, Math.floor(v))), mix = []; let sum = 0;
    for (const [a, b, w] of [[0, 0, (1 - u + i) * (1 - v + j)], [1, 0, (u - i) * (1 - v + j)], [0, 1, (1 - u + i) * (v - j)], [1, 1, (u - i) * (v - j)]]) { const k = s.good[(j + b) * A.w + i + a]; if (k >= 0 && w > 1e-4) { mix.push([s.from + k * 54, w]); sum += w; } }
    if (sum < .02) { let d = 1e9, k = -1; s.good.forEach((g, q) => { if (g < 0) return; const e = Math.hypot(q % A.w - u, Math.floor(q / A.w) - v); if (e < d) { d = e; k = g; } }); mix.length = 0; mix.push([s.from + k * 54, 1]); sum = 1; }
    for (let c = 0; c < 54; c++) { let t = 0; for (const [o, w] of mix) t += num[o + c] * w; out[c] = t / sum; } return true; };
}
