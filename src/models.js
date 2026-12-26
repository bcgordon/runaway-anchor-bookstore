import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { models } from './mats.js';
import { fewer } from './fewer.js';

// How many triangles each may have, all its pieces together. What a headset can draw is counted in these.
const MOST = { calathea_orbifolia_01: 3000, street_lamp_01: 4500, bar_chair_round_01: 3800, potted_plant_04: 3400, food_lime_01: 500, covered_car: 5500, dining_chair_02: 4800, lifebuoy: 3000, carrot_cake: 2600, planter_box_01: 2400, seadogs_compass: 3200, water_manhole_cover: 2200, croissant: 800, tea_set_01: 11000, CashRegister_01: 5200, wine_bottles_01: 7000, round_wooden_table_01: 3600, bronze_whale_statue: 1800, mid_century_lounge_chair: 4500, Ottoman_01: 2000, metal_trash_can: 4500, lantern_chandelier_01: 4200, marble_bust_01: 5000, wall_clock: 1600, sofa_03: 6500, ArmChair_01: 5000 };

// Chairs, plants, croissants: free objects from Poly Haven (CC0). Each is loaded once and can stand in many places.
const got = {}, L = new GLTFLoader(); L.register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'plain pictures' }; }); // a page on claude.ai may show a picture out of a model, but not fetch it
// How each looks different from how it came. tint: mixed into its colour
const CHANGE = { ArmChair_01: { mono: true, tint: [.16, .3, .22] }, sofa_03: { tint: [1.7, 1.35, 1.15] } };
export async function load(names) {
  await Promise.all(names.map(async (n) => {
    if (got[n]) return; const { scene } = await L.loadAsync(import.meta.env.PROD ? `assets/models/${n}.glb` : `assets/models/${n}/${n}.gltf`); scene.updateMatrixWorld(true); let all = 0; scene.traverse((o) => { if (o.isMesh) all += o.geometry.index.count / 3; }); const keep = Math.min(1, (MOST[n] || 1e9) / all); const list = []; got[n] = list;
    scene.traverse((o) => { if (!o.isMesh) return; const m = o.material, cut = m.alphaTest > 0 || m.transparent, leaf = cut && /leaves|calathea/.test(o.name), key = `${leaf ? 'leaf:' : 'gltf:'}${n}:${m.name}`; for (const t of [m.map, m.normalMap, m.metalnessMap]) if (t) t.anisotropy = 4;
      models[key] ||= { map: m.map, bumps: m.normalMap, arm: m.metalnessMap, metalMap: m.metalnessMap ? m.metalness : 0, metal: m.metalnessMap ? 0 : m.metalness, flat: [m.color.r, m.color.g, m.color.b], rough: m.roughness, bump: .9, ownUV: true, cut, both: m.side === THREE.DoubleSide || cut, see: m.transparent && !leaf, ...CHANGE[n] };
      let g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (keep < .95) g = fewer(g, Math.round(g.index.count / 3 * keep)); list.push({ name: o.name, key, g }); });
  }));
}
// Puts one down. fine: cut its faces up until no edge is longer than this, for big plain ones, which are lit at their corners. only: a test on the names of its pieces. from: the point of the model that should stand at `at`. glow: { piece: how much it shines }
export function put(kit, n, at, ry = 0, s = 1, { only, fine, from = [0, 0, 0], glow = {}, tones = {}, c, r, swap = {} } = {}) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(r?.[0] || 0, ry, r?.[2] || 0, 'YXZ')), new THREE.Vector3(s, s, s)).multiply(new THREE.Matrix4().makeTranslation(-from[0], -from[1], -from[2]));
  for (const p of got[n]) { if (only && !only(p.name)) continue; if (swap[p.name] === null) continue; kit.add(swap[p.name] || p.key, fine ? new TessellateModifier(fine, 5).modify(p.g) : p.g, { m, c: tones[p.name] || c, glow: glow[p.name] }); }
}
