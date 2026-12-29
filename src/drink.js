import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { floorOf, HIGH } from './glow.js';
import { lit, brighten } from './crystal.js';

// A poured drink, for any entry in src/cards.js: real glass or china, in the light of wherever it stands or is carried, reflecting the room it is in. Two draws: what is solid, and the glass.
const N = 44, V = (x, y) => new THREE.Vector2(x, y), lathe = (pts, n = N) => new THREE.LatheGeometry(pts.map(([r, y]) => V(r, y)), n);
// hold: how far up a hand takes it. r: how wide it is there. wide: at its widest. tall: all of it. wall: the outside, from the foot up. fill: what is in it, up to top
export const GLASS = {
  coupe: { hold: .052, r: .006, wide: .052, tall: .14, wall: [[.036, 0], [.036, .0025], [.02, .005], [.0055, .012], [.0042, .03], [.0042, .08], [.008, .088], [.022, .0935], [.038, .104], [.0475, .12], [.0515, .14]], fill: [[0, .0945], [.021, .0955], [.0365, .1055], [.0455, .12], [.0483, .131]], top: .131, rim: .0483 },
  rocks: { hold: .046, r: .04, wide: .043, tall: .095, wall: [[0, .0005], [.034, .0005], [.0375, .003], [.0405, .05], [.0428, .095]], fill: [[0, .012], [.034, .012], [.0365, .016], [.0385, .06]], top: .06, rim: .0385 },
  tumbler: { hold: .042, r: .034, wide: .036, tall: .086, wall: [[0, .0005], [.027, .0005], [.03, .003], [.0355, .086]], fill: [[0, .008], [.027, .008], [.0285, .012], [.0325, .066]], top: .066, rim: .0325 },
  toddy: { hold: .08, r: .037, wide: .042, tall: .135, wall: [[.034, 0], [.034, .003], [.016, .008], [.011, .014], [.012, .024], [.026, .031], [.0345, .042], [.041, .135]], fill: [[0, .035], [.024, .037], [.033, .046], [.0385, .116]], top: .116, rim: .0385, loop: [.04, .083, .026] },
  mug: { hold: .05, r: .042, wide: .043, tall: .095, china: [[0, .002], [.034, .002], [.036, 0], [.04, .001], [.042, .006], [.0425, .092], [.0415, .095], [.0395, .0935], [.0385, .08]], fill: null, top: .083, rim: .0388, loop: [.044, .05, .026] },
  cup: { hold: .036, r: .038, wide: .045, tall: .062, china: [[0, .002], [.02, .002], [.021, 0], [.024, .001], [.026, .005], [.036, .018], [.0425, .038], [.0445, .06], [.0435, .062], [.042, .0605], [.04, .044]], fill: null, top: .052, rim: .0415, loop: [.043, .036, .017] },
  demi: { hold: .03, r: .028, wide: .032, tall: .052, china: [[0, .002], [.016, .002], [.017, 0], [.02, .001], [.022, .005], [.028, .018], [.0305, .05], [.0295, .052], [.028, .0505], [.027, .038]], fill: null, top: .042, rim: .028, loop: [.029, .03, .012] },
};
// of: what a corner is made of: 0 china, 1 what you drink, 2 its top, 3 fruit and spice, 4 ice, 5 glass
const VERT = 'in vec3 tone; in float of; out vec3 vAt, vN, vTone; out float vUp, vR; flat out int vOf; uniform float bottom; void main() { vOf = int(of + .5); vTone = pow(tone, vec3(2.2)); vUp = position.y; vR = length(position.xz); vec4 q = modelMatrix * vec4(position, 1.); vAt = q.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * q; }';
const FRAG = `precision highp float; in vec3 vAt, vN, vTone; in float vUp, vR; flat in int vOf; out vec4 colour; uniform samplerCube env; uniform vec3 boxMin, boxMax, eye, lift, dusk, sh[18]; uniform float expose, foot;
vec3 toWall(vec3 r) { vec3 d = max((boxMax - vAt) / r, (boxMin - vAt) / r); return vAt + r * max(0., min(d.x, min(d.y, d.z))) - eye; }
vec3 film(vec3 c) { c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c * .78; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); c = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c; return clamp(c, 0., 1.); }
vec3 nine(int o, vec3 n) { return max(sh[o] + sh[o + 1] * n.y + sh[o + 2] * n.z + sh[o + 3] * n.x + sh[o + 4] * n.x * n.y + sh[o + 5] * n.y * n.z + sh[o + 6] * (3. * n.z * n.z - 1.) + sh[o + 7] * n.x * n.z + sh[o + 8] * (n.x * n.x - n.y * n.y), sh[o] * .3); }
vec3 seen(vec3 r, float rough) { return min(textureLod(env, toWall(r), rough * (1.7 - .7 * rough) * 6.).rgb, 6.); }
void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vAt); if (dot(N, V) < 0.) N = -N; vec3 dx = dFdx(vN), dy = dFdy(vN); float edge = min(.6, .7 * (dot(dx, dx) + dot(dy, dy))), nv = clamp(dot(N, V), .02, 1.), f = .04 + .96 * pow(1. - nv, 5.), k = clamp((vAt.y - foot - ${HIGH[0].toFixed(2)}) / ${(HIGH[1] - HIGH[0]).toFixed(2)}, 0., 1.); vec3 E = mix(nine(0, N), nine(9, N), k), all = mix(sh[0], sh[9], k), R = reflect(-V, N), c; float a = 1.;
  if (vOf == 5) { float r = sqrt(sqrt(.004 + edge)); vec3 m = seen(R, r); f = .035 + .75 * pow(1. - nv, 3.5); a = clamp(.05 + f * .75, 0., .8); c = (m * f + all * (.02 + .1 * pow(1. - nv, 2.))) / a; } // soft enough that a thin bright rim doesn't flicker
  else if (vOf == 1) { vec3 through = seen(refract(-V, N, .75), .45); c = vTone * (all * .34 + through * .5 + E * .16) + seen(R, .3) * f * .6; }
  else if (vOf == 2) c = vTone * (E * .58 + all * .1) + seen(R, .22) * f * .9;
  else if (vOf == 4) { c = (seen(refract(-V, N, .76), .35) * .7 + all * .35) * vTone + seen(R, .2) * f; }
  else c = vTone * E * .72 + seen(R, vOf == 0 ? sqrt(sqrt(.003 + edge)) : .6) * f * (vOf == 0 ? .8 : .3);
  c = pow(film(c * dusk * expose), vec3(1. / 2.2)); c += lift * (1. - c) * (1. - c); colour = vec4(c, a); }`;
const kindred = (geo, color, of) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace), t = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(t, i * 3); g.deleteAttribute('uv'); g.setAttribute('tone', new THREE.BufferAttribute(t, 3)); g.setAttribute('of', new THREE.BufferAttribute(new Float32Array(n).fill(of), 1)); return g; };
const moved = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
const handle = ([x, y, r], thick) => new THREE.TorusGeometry(r, thick, 10, 28, Math.PI).applyMatrix4(new THREE.Matrix4().makeRotationZ(-Math.PI / 2).setPosition(x, y, 0));
let blob = null; const shade = () => (blob ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; void main() { float d = length(q) / .075; gl_FragColor = vec4(0., 0., 0., .5 * exp(-d * d * 3.2) * (1. - smoothstep(.8, 1., d))); }' }));

// The light somewhere, for what is not part of the baked rooms. env: as src/crystal.js has it. put(uniforms, at): fills them in for that place, and gives back which room it is
export function lighting(common, { zoneOf, keyOf, level }) {
  let light = null; lit().then((f) => { light = f; }, console.warn); const v = new Float32Array(54), ONE = new THREE.Vector3(1, 1, 1), NIL = new THREE.Vector3();
  return { get ready() { return !!light; }, uniforms: () => ({ env: { value: null }, boxMin: { value: new THREE.Vector3() }, boxMax: { value: new THREE.Vector3() }, eye: { value: new THREE.Vector3() }, lift: { value: NIL }, dusk: { value: ONE }, sh: { value: Array.from({ length: 18 }, () => new THREE.Vector3()) }, expose: { value: 1 }, foot: { value: 0 } }),
    put(u, at, was) { // was: { key, p }, which remembers what is there already
      const zone = level(at.y, at.z, at.x), z = zoneOf(zone); if (!z || !light) return null; for (const n of ['env', 'boxMin', 'boxMax', 'eye']) u[n].value = z[n].value; u.lift.value = z.lift?.value || NIL; u.dusk.value = zone === 'deep' ? ONE : z.dusk.value; u.expose.value = zone === 'deep' ? z.expose?.value ?? 1.75 : common.expose.value;
      const foot = floorOf(zone, 0), key = `${zone}|${keyOf(zone)}`; u.foot.value = foot; if (key === was.key && was.p.distanceToSquared(at) < .0009) return zone; was.key = key; was.p.copy(at); if (light(zone, keyOf(zone), at.x, at.z, v)) { brighten(zone, v); for (let i = 0; i < 18; i++) u.sh.value[i].fromArray(v, i * 3); } return zone; } };
}
export function makeDrink(d, light) {
  const s = GLASS[d.glass], solid = [], glass = [], g = new THREE.Group(), china = d.china || '#e9e2d4', top = new THREE.Color(d.liquid), pale = d.foam ? '#efe0c8' : `#${top.clone().lerp(new THREE.Color('#ffffff'), .06).getHexString()}`; g.name = d.name;
  if (s.china) solid.push(kindred(lathe(s.china), china, 0)); else glass.push(kindred(lathe(s.wall), '#ffffff', 5)); if (s.fill) solid.push(kindred(lathe(s.fill), d.liquid, 1));
  solid.push(kindred(moved(new THREE.CircleGeometry(s.rim, N), 0, s.top, 0, -Math.PI / 2), pale, 2)); if (d.foam) solid.push(kindred(moved(new THREE.CircleGeometry(s.rim * .5, 26), .002, s.top + .0006, .001, -Math.PI / 2), d.liquid, 2), kindred(moved(new THREE.CircleGeometry(s.rim * .3, 22), .003, s.top + .0011, .001, -Math.PI / 2), '#efe0c8', 2)); // a little pattern in the milk
  if (s.loop) (s.china ? solid : glass).push(kindred(handle(s.loop, s.china ? .0052 * Math.min(1, s.loop[2] / .02) : .0045), s.china ? china : '#ffffff', s.china ? 0 : 5));
  const bit = (geo, c, ...at) => solid.push(kindred(moved(geo, ...at), c, 3)), y = s.tall;
  if (d.garnish === 'cherry') { bit(new THREE.SphereGeometry(.0095, 18, 14), '#5e0a18', .014, s.top + .004, .01); bit(new THREE.CylinderGeometry(.0009, .0009, .036, 6), '#4c5a2a', .019, s.top + .026, .01, 0, 0, -.3); }
  if (d.garnish === 'stick') for (const q of [-1, 1]) bit(new THREE.CylinderGeometry(.0042, .0042, .125, 10), q > 0 ? '#7a3e1c' : '#8a4a24', .012 + q * .0036, s.top + .014, -.006, .12, 0, -.3); // a curl of cinnamon
  if (d.garnish === 'lime' || d.garnish === 'lemon') { const lime = d.garnish === 'lime', x = -s.wide * .97; bit(new THREE.CylinderGeometry(.018, .018, .0034, 30), lime ? '#3f7a28' : '#dba51c', x, y + .004, 0, Math.PI / 2); bit(new THREE.CylinderGeometry(.0158, .0158, .0038, 30), lime ? '#c5dc8a' : '#f4e07a', x, y + .004, 0, Math.PI / 2); }
  if (d.glass === 'rocks') solid.push(kindred(moved(new THREE.BoxGeometry(.034, .034, .034), -.004, s.top - .008, -.003, .16, .5, .1), '#f6ead8', 4));
  const u = light.uniforms(), was = { key: '', p: new THREE.Vector3(1e3, 0, 0) }, mat = (o) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: THREE.DoubleSide, ...o }), draw = (list, m, order) => { const q = new THREE.Mesh(mergeGeometries(list), m); q.renderOrder = order; g.add(q); };
  draw(solid, mat({}), 0); if (glass.length) draw(glass, mat({ transparent: true, depthWrite: false }), 4); const p = new THREE.Vector3();
  return { g, hold: s.hold, r: s.r, wide: s.wide, tall: s.tall, light() { g.getWorldPosition(p).y += s.tall / 2; return light.put(u, p, was); }, dispose() { for (const m of g.children) if (m.geometry !== spread) { m.geometry.dispose(); m.material.dispose(); } } };
}
const spread = new THREE.PlaneGeometry(.17, .17).rotateX(-Math.PI / 2); export function shadow() { const m = new THREE.Mesh(spread, shade()); m.position.y = .0015; m.renderOrder = 1; return m; }
