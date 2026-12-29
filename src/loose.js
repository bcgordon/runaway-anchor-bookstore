import * as THREE from 'three';
// What was drawn as part of a room and can still be picked up: the glasses and cups on the tables, the limes, a croissant, the two compasses, and what the singing bowl is struck with. Each is cut out of the room it was baked into and keeps the light it was baked with.
// [zone, x, y, z: the middle of its foot, how wide and how high to cut, how it is held, only these surfaces]. Their place in this list is their name, for a friend, so new ones go at the end
const G = 'glass', C = 'cup', S = 'stem', POUR = /^(flask|gloss|pane)$/, CHINA = /^(china|gloss)$/, glass = (z, x, y, w) => [z, x, y, w, .056, .1, G, POUR], stem = (z, x, y, w) => [z, x, y, w, .058, .145, S, POUR], mug = (z, x, y, w) => [z, x, y, w, .075, .1, G, CHINA], cup = (z, x, y, w) => [z, x, y, w, .083, .064, C, CHINA], lime = (x, z) => ['bar', x, -2.318, z, .028, .07, 'ball', /food_lime/];
export const LOOSE = [
  glass('bar', 3.08, -2.649, -11.85), stem('bar', 3.45, -2.649, -11.6), stem('bar', 3, -2.649, -10.1), glass('bar', 3.15, -2.649, -8.3), mug('bar', 3.51, -2.65, -9.8), glass('bar', .38, -2.718, -11.032), stem('bar', .77, -2.718, -11.052), stem('bar', .39, -2.718, -9.5), glass('bar', .78, -2.718, -9.46), glass('bar', .21, -2.819, -12.21), glass('bar', .15, -2.979, -6.48), stem('bar', .53, -2.979, -6.72), mug('bar', -2.292, -2.32, -8.15),
  ['bar', -2.433, -2.32, -10.19, .11, .11, 'keep', /seadogs_compass/], lime(-2.601, -8.602), lime(-2.552, -8.55), lime(-2.602, -8.499),
  cup('shop', 1.86, 1.047, -2.95), cup('shop', -2.51, .716, -1.42), cup('shop', -2.15, .716, -1.6), cup('shop', -1.84, .683, -3.83), cup('shop', -2.2, .683, -4.13), cup('shop', -.07, .683, -4.14), cup('shop', 1.47, .422, -7.28), cup('shop', 1.77, .422, -7.06), cup('shop', .56, .472, -8.6), cup('shop', .82, .458, -11.8), ['shop', -2.37, .717, -1.66, .09, .07, 'ball', /croissant/], ['shop', 3.53, 1.305, -6.844, .11, .1, 'keep', /seadogs_compass/],
  glass('den', -5.57, -2.917, -4.54), glass('den', -5.87, -2.917, -4.64), mug('den', -5.39, -2.58, -3.412), mug('den', -5.811, -2.66, -7.455),
  ['deep', -3.68, -7.673, -9.69, .046, .056, C, /^(china|gloss)$/], ['deep', -3.67, -7.673, -9.82, .046, .056, C, /^(china|gloss)$/], ['deep', -6.151, -7.79, -14.03, .11, .06, 'stick', /^mahog$/],
];
// Finds them all in one go: for each, where it stands and how big it is, and cut(g), which takes it out of its room and into g. Until somebody picks it up it stays part of the room, which costs nothing to draw.
// When it is cut out its triangles go from the room's own lists (src/split.js shares one among its pieces, so that is done once) into shapes of their own, that share the same corners and light, so another hour or other lamps change these too
export function findLoose(group, zones) {
  const list = LOOSE.map((it, i) => ({ i, it, min: new THREE.Vector3(1e9, 1e9, 1e9), max: new THREE.Vector3(-1e9, -1e9, -1e9), from: [], corners: [] })).filter((q) => zones.includes(q.it[0])), v = new THREE.Vector3();
  for (const m of group.children) {
    const here = m.geometry?.index ? list.filter(({ it }) => it[0] === m.userData.zone && it[7].test(m.userData.mat)) : []; if (!here.length) continue; const a = m.geometry.index.array, P = m.geometry.attributes.position.array, own = new Map();
    const inside = ([, x, y, z, r, h], c) => P[c + 1] > y - .006 && P[c + 1] < y + h && Math.hypot(P[c] - x, P[c + 2] - z) < r; for (let i = 0; i < a.length; i += 3) { const c = a[i] * 3; for (const q of here) { if (!inside(q.it, c) || !inside(q.it, a[i + 1] * 3) || !inside(q.it, a[i + 2] * 3)) continue; if (!own.has(q)) own.set(q, []); own.get(q).push(i); for (let k = 0; k < 3; k++) { v.fromArray(P, a[i + k] * 3); q.min.min(v); q.max.max(v); q.corners.push(v.clone()); } break; } }
    for (const [q, at] of own) q.from.push([m, at]);
  }
  return list.map(({ i, it, min, max, from, corners }) => { const foot = new THREE.Vector3((min.x + max.x) / 2, min.y, (min.z + max.z) / 2); return { i, zone: it[0], how: it[6], found: from.length > 0, foot, size: max.sub(min), corners, cut(g) {
    for (const [m, at] of from) { const I = m.geometry.index, a = I.array, mine = []; for (const i of at) { mine.push(a[i], a[i + 1], a[i + 2]); a[i + 1] = a[i + 2] = a[i]; } I.needsUpdate = true; const geo = new THREE.BufferGeometry(); for (const n in m.geometry.attributes) geo.setAttribute(n, m.geometry.attributes[n]); geo.setIndex(mine); const q = new THREE.Mesh(geo, m.material); q.renderOrder = m.renderOrder; q.frustumCulled = false; q.position.copy(foot).negate(); g.add(q); }
  } }; });
}
