import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { meshes, unpack, unzip, W } from './meshes.js';
import { ZONES } from './plan.js';
import { probe } from './probe.js';
import { split } from './split.js';

// The sky over the street: a low grey one, late on a wet Sunday. The clouds are photographed; the colour is taken out of them, and the last of the sunset with it
const OVERCAST = 2.6; // how bright
export async function sky() {
  const tex = await new HDRLoader().loadAsync('assets/sky/qwantani_dusk_2_puresky.hdr'); tex.wrapS = THREE.RepeatWrapping; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true; const gain = 1, tint = [.86, .96, 1.1];
  { const { DataUtils: D } = THREE, a = tex.image.data, w = tex.image.width, h = tex.image.height, half = a instanceof Uint16Array, get = (i) => (half ? D.fromHalfFloat(a[i]) : a[i]); const L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { L[i] = Math.min(8, get(i * 4) * .3 + get(i * 4 + 1) * .6 + get(i * 4 + 2) * .1); } const row = Array.from({ length: h }, (_, y) => { let s = 0; for (let x = 0; x < w; x++) s += L[y * w + x]; return s / w; });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, up = Math.abs(1 - 2 * y / h), cloud = Math.min(1.5, Math.max(.6, L[i] / Math.max(row[y], 1e-4))), v = OVERCAST * (.72 + .5 * up) * (.45 + .55 * cloud); for (let k = 0; k < 3; k++) a[i * 4 + k] = half ? D.toHalfFloat(v) : v; } }
  const mesh = (common) => { const m = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: { map: { value: tex }, gain: { value: gain }, tint: { value: new THREE.Vector3(...tint) }, ...common }, vertexShader: 'out vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; in vec3 d; out vec4 o; uniform sampler2D map; uniform float gain, expose, raw; uniform vec3 tint; void main() { vec3 n = normalize(d); n.y = max(n.y, .01); vec3 c = textureLod(map, vec2(atan(n.z, n.x) / 6.2831853 + .5, asin(n.y) / 3.14159265 + .5), 0.).rgb * gain * tint; if (raw > .5) { o = vec4(c, 1.); return; } c *= expose * .45; c = c / (1. + c * .8); o = vec4(pow(c, vec3(1. / 2.2)), 1.); }` })); m.renderOrder = -1; m.name = 'sky'; m.userData.zone = 'street'; return m; };
  return { tex, gain, tint, mesh };
}
// The light on everything, worked out ahead of time: how much, and where most of it comes from. Row for row, three numbers a dot
export async function kept(url) {
  const buf = new Uint8Array(await unzip(url)), H = new DataView(buf.buffer).getUint32(0, true), n = W * H * 3;
  const open = (o) => { const a = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) a[i * 4 + k] = buf[4 + o + i * 3 + k]; a[i * 4 + 3] = 255; } return a; }; return { H, light: open(0), aim: open(n) };
}
export function rendering(canvas, { keepDrawing = false } = {}) { const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: keepDrawing }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x05070a); return r; }
export async function stage(renderer, list, light, air, { cut = true } = {}) {
  const T = (a) => { const t = new THREE.DataTexture(new Uint8Array(a.buffer), W, light.H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, sheet = T(light.light), aimed = T(light.aim);
  const scene = new THREE.Scene(), { group, zones, common } = await meshes(list, sheet, aimed); scene.add(group); const s = air.mesh(common); group.add(s); if (cut) split(group);
  const show = (which) => { for (const m of group.children) m.visible = which.includes(m.userData.zone); };
  for (let round = 0; round < 2; round++) for (const [n, z] of Object.entries(ZONES)) { if (z.as) continue; show(n === 'bar' || n === 'stairs' ? ['bar', 'stairs', 'doorOpen'] : ['street', 'shop', 'doorShut']); probe(renderer, scene, z.eye, zones[n].env, common); }
  return { renderer, scene, group, zones, common, show };
}
export async function openPlace(renderer) { // what a visitor gets: everything ready made
  const [p, light, air] = await Promise.all([unpack('shapes/shapes.gz'), kept('light/light.gz'), sky()]); if (light?.H !== p.H) throw new Error(`The light (${light?.H}) doesn't fit the shapes (${p.H})`); const s = await stage(renderer, p.list, light, air); return { ...s, solid: p.solid, free: p.free };
}
