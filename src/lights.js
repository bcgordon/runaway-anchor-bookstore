import { RANGE, LOW } from './mats.js';

// Ways to light a room: everything up, the way it was made, or only the fire, the candles and the small lamps; and, where there is a screen, everything turned very low for a film. The shop has its own choice; the bar and the room behind it share one.
// All of it was worked out ahead of time, twice: with every lamp, and with only the small ones (rest in src/bake.js). Any other light is a mix of the two, so the headset has nothing more to do for it.
// lift: the colour the deepest shadows stop at, 0 to 1. dusk: how much of each colour your eyes let in: the less light, the warmer. on: how much the lamps on the walls and the ceiling give, in red, green and blue. eye: how wide your eyes open for it
export const LIGHTS = {
  bright: { name: 'Bright', on: [2.4, 2.7, 3.3], eye: 1.05 },
  warm: { name: 'Warm', on: [1, 1, 1], eye: 1 },
  low: { name: 'Candlelight', on: [.2, .165, .13], eye: 1.65, lift: [.05, .033, .017], dusk: [1.02, .97, .84] },
  movie: { name: 'Movie', on: [.36, .3, .24], eye: .72, lift: [.066, .043, .022], dusk: [1.05, .96, .76], only: 'bar' }, // very dim, never pitch black
};
export const CHOICES = Object.keys(LIGHTS), ROOMS = { shop: ['shop'], bar: ['bar', 'den'] }; // ROOMS: which parts of the sheet (GROUPS in src/kit.js) go with each choice
export const choicesOf = (room) => CHOICES.filter((n) => !LIGHTS[n].only || LIGHTS[n].only === room);
export const roomOf = (where) => (where === 'shop' ? 'shop' : ['bar', 'den', 'stairs'].includes(where) ? 'bar' : null);

const open = Float32Array.from({ length: 256 }, (_, i) => Math.max(0, 2 ** (i / 255 * RANGE + LOW) - 2 ** LOW)), shut = (v) => Math.round((Math.log2(v + 2 ** LOW) - LOW) / RANGE * 255), made = {};
// For every pair of steps, all lamps and small lamps only: the step their mix is on, and how much of it comes from the first
function table(on) { return made[on] ||= (() => { const a = new Uint8Array(65536), part = new Float32Array(65536); for (let t = 0; t < 256; t++) for (let r = 0; r < 256; r++) { const x = open[t] * on, y = open[r] * (1 - on), v = Math.max(x + y, Math.min(open[t], open[r]) * .5); a[t << 8 | r] = Math.min(255, Math.max(0, shut(v))); part[t << 8 | r] = v > 1e-6 ? Math.min(1.6, Math.max(0, x / v)) : 1; } return { a, part }; })(); }
// all, few: { l, a, s }: how much light, where from, and how many numbers a dot takes. n dots of them, from `from` on, into the sheets L and A, four numbers a dot
export function mix(which, all, few, L, A, from, n, to = from) {
  const { on } = LIGHTS[which], { l, a, s } = all; if (which === 'warm' || !few) { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { L[(to + i) * 4 + k] = l[(from + i) * s + k]; A[(to + i) * 4 + k] = a[(from + i) * s + k]; } return; }
  const T = on.map(table), P = T[1].part, { l: l2, a: a2, s: s2 } = few, c8 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let i = 0; i < n; i++) { const p = (from + i) * s, q = (from + i - (few.from || 0)) * s2, o = (to + i) * 4, w = P[l[p + 1] << 8 | l2[q + 1]]; for (let k = 0; k < 3; k++) { L[o + k] = T[k].a[l[p + k] << 8 | l2[q + k]]; A[o + k] = c8(127.5 + (a[p + k] - 127.5) * w + (a2[q + k] - 127.5) * (1 - w)); } }
}
