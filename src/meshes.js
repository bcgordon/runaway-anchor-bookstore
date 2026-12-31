import * as THREE from 'three';
import { material, models, picture } from './mats.js';
import { ZONES as HERE, GLASS } from './plan.js';

// The whole place as three.js meshes: one for each surface in each part of it. list: what src/squash.js made of the shapes
export const W = 4096;
export async function meshes(list, sheet, aimed, own, ZONES = HERE, shared, rest) { // rest: somebody is looking on, so not all at once (src/gently.js). own: what the lamp by the leather chairs adds, on a sheet of its own. shared: what the room underneath has in common with the rest
  const common = { sheet: { value: sheet }, aimed: { value: aimed }, expose: { value: 1.45 }, raw: { value: 0 }, ownSheet: { value: own?.sheet || null }, ownRows: { value: own?.rows || 1 }, ownOn: { value: 0 }, awake: { value: 1 }, view: { value: new THREE.DataTexture(new Uint8Array([40, 44, 52, 255]), 1, 1) },  ownAt: { value: new THREE.Vector3(...GLASS.at) }, ...shared }, group = new THREE.Group(), zones = {}, blackCube = new THREE.WebGLCubeRenderTarget(1).texture;
  for (const [n, z] of Object.entries(ZONES)) if (!z.as) zones[n] = { env: { value: blackCube }, boxMin: { value: new THREE.Vector3(...z.box[0]) }, boxMax: { value: new THREE.Vector3(...z.box[1]) }, eye: { value: new THREE.Vector3(...z.eye) }, room: { value: z.room }, glows: { value: 1 }, mains: { value: new THREE.Vector3(1, 1, 1) }, lift: { value: new THREE.Vector3() }, dusk: { value: new THREE.Vector3(1, 1, 1) }, fog: { value: new THREE.Vector3() }, haze: { value: n === 'street' ? .012 : 0 }, own: { value: n === 'bar' ? 1 : 0 } };
  for (const g of list) {
    const geo = new THREE.BufferGeometry(), F = (name, a, s, norm, T = THREE.BufferAttribute) => geo.setAttribute(name, new T(a, s, norm)); F('position', g.pos, 3); F('normal', g.nor, 4, true); F('uv', g.uv, 2); F('tone', g.tone, 4, false, THREE.Float16BufferAttribute);
    if (g.kind === 'lm') F('luv', g.luv, 2, true); else { F('lit', g.lit, 4, true); F('aim', g.aim, 4, true); if (g.own) F('own', g.own, 4, true); }
    geo.setIndex(new THREE.BufferAttribute(g.idx, 1)); const m = new THREE.Mesh(geo, await material(g.mat, g.kind, zones[ZONES[g.zone].as || g.zone], common, { front: 1, entryShut: 1, old: -1 }[g.zone])); m.name = `${g.zone}|${g.mat}|${g.kind}`; m.userData = { zone: g.zone, mat: g.mat }; if (g.mat === 'pane') m.renderOrder = 5; geo.computeBoundingSphere(); group.add(m); if (rest) await rest();
  }
  return { group, zones, common };
}

// ---- the packed file: a line of JSON that says what is where, then the numbers
// Opened here or by the browser on the way: some servers say a .gz is packed, and then it arrives unpacked
export async function unzip(url) { const r = await fetch(url); if (!r.ok || r.headers.get('content-type')?.includes('html')) throw new Error(`${url}: ${r.status}`); const b = await r.blob(), h = new Uint8Array(await b.slice(0, 2).arrayBuffer()); return h[0] === 31 && h[1] === 139 ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.arrayBuffer(); }
const KINDS = { f: Float32Array, i: Int16Array, h: Uint16Array, b: Uint8Array, u: Uint32Array };
export async function unpack(url) {
  const buf = await unzip(url), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n + (4 - n % 4) % 4;
  const get = ([k, at, len]) => new KINDS[k](buf, base + at, len), list = head.list.map((g) => ({ ...g, ...Object.fromEntries(Object.entries(g.of).map(([k, q]) => [k, get(q)])) }));
  const solid = head.solid.map((s) => ({ ...s, bits: get(s.bits) })), free = Object.fromEntries(Object.entries(head.free).map(([k, f]) => [k, { ...f, a: get(f.a) }]));
  await Promise.all(Object.entries(head.models).map(async ([k, m]) => { const [map, bumps, arm] = await Promise.all([m.map && picture(m.map, true, m.flip), m.bumps && picture(m.bumps, false, m.flip), m.arm && picture(m.arm, false, m.flip)]); models[k] = { ...m, map, bumps, arm }; }));
  return { list, solid, free, H: head.H, rows: head.rows };
}
