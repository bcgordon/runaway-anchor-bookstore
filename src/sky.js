import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { TIMES } from './times.js';

// The sky over the street. In the evening it is a photograph of a real one, just after sunset, turned so the glow is over the far side of the park. By day and by night it is painted here: blue with a few soft clouds, or dark with stars.
const TURN = -.13, W = 2048, H = 1024;
const noise = /* glsl */`float h(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h(vec3(i, 1.)), h(vec3(i + vec2(1., 0.), 1.)), f.x), mix(h(vec3(i + vec2(0., 1.), 1.)), h(vec3(i + 1., 1.)), f.x), f.y); }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 7; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }`;
const paint = /* glsl */`precision highp float; in vec2 u; out vec4 o; uniform sampler2D photo; uniform int time; uniform vec3 sun; ${noise}
void main() { float a = (u.x - .5) * 6.2831853, e = (u.y - .5) * 3.14159265; vec3 d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e)), c; float up = max(d.y, 0.);
  if (time == 1) { c = texture(photo, vec2(u.x + ${TURN.toFixed(3)}, max(u.y, .505))).rgb; float l = dot(c, vec3(.3, .6, .1)); c = max(vec3(0.), mix(vec3(l), c, 1.7)); }
  else if (time == 0) { float near = max(dot(d, normalize(sun)), 0.); c = mix(vec3(2.1, 2.5, 2.9), vec3(.42, .86, 1.95), pow(up, .5)); c += vec3(1., .92, .8) * (pow(near, 8.) * .35 + pow(near, 90.) * 1.2);
    vec2 p = d.xz / (up + .16) * 1.15 + 4.3; float k = fbm(p + .35 * vec2(fbm(p * 1.7), fbm(p * 1.7 + 9.))), thick = smoothstep(.5, .74, k), lit = clamp(.5 + 2.6 * (k - fbm(p + normalize(sun.xz) * .16)), 0., 1.); vec3 cloud = mix(vec3(1.75, 1.95, 2.25), vec3(3.9, 3.8, 3.6), lit); c = mix(c, cloud, thick * .9 * smoothstep(0., .16, up)); }
  else { c = mix(vec3(.05, .052, .07), vec3(.012, .019, .042), pow(up, .45)); vec2 p = d.xz / (up + .2) * .8 + 1.7; c += vec3(.02, .021, .026) * smoothstep(.5, .85, fbm(p)) * smoothstep(0., .2, up); }
  o = vec4(c, 1.); }`;
const dome = /* glsl */`precision highp float; in vec3 d; out vec4 o; uniform sampler2D map; uniform float gain, expose, raw; uniform int time; uniform vec3 sun, moon; ${noise}
void main() { vec3 w = normalize(d); w.y = max(w.y, .01); float a = atan(w.z, w.x) / 6.2831853 + .5; vec3 c = textureLod(map, vec2(a, asin(w.y) / 3.14159265 + .5), 0.).rgb * gain; float px = length(fwidth(w));
  if (time == 0) { float s = acos(min(1., dot(w, normalize(sun)))); c += vec3(60., 54., 44.) * smoothstep(.014, .009, s); }
  if (time == 2) { vec3 m = abs(w), q = w * 46. / max(m.x, max(m.y, m.z)), i = floor(q + .5); float k = h(i + 40.); if (k > .955 && raw < .5) { vec3 at = normalize(i + (vec3(h(i + 1.), h(i + 2.), h(i + 3.)) - .5) * .5); float r = max(.0011, px * .75), b = (k - .955) / .045; c += mix(vec3(1., .86, .7), vec3(.75, .87, 1.), h(i + 7.)) * (.04 + .5 * b * b * b) * smoothstep(r * 1.7, r * .3, distance(w, at)) * min(1., .0011 / r + .35) * smoothstep(.05, .4, w.y); }
    vec3 M = normalize(moon), X = normalize(cross(vec3(0., 1., 0.), M)), Y = cross(M, X); vec2 p = vec2(dot(w, X), dot(w, Y)) / .0165; float r = length(p); if (dot(w, M) > 0.) { float disc = smoothstep(1., .94, r); vec3 g = normalize(vec3(p, sqrt(max(0., 1. - r * r)))); float day = smoothstep(-.05, .35, dot(g, normalize(vec3(.75, .25, .5)))); c = mix(c, vec3(1.5, 1.42, 1.25) * (.02 + day * (.62 + .5 * n(p * 2.3 + 5.))), disc); c += vec3(.06, .065, .08) * exp(-max(0., r - 1.) * .5); } }
  if (raw > .5) { o = vec4(c, 1.); return; } c *= expose * .8; c = c / (1. + c * .55); c = pow(c, vec3(1. / 2.2)); o = vec4(c + (h(vec3(gl_FragCoord.xy, 3.)) - .5) / 255., 1.); }`;
export async function sky(renderer, first) {
  const photo = { value: null }, target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), none = [0, 1, 0], v = (a) => new THREE.Vector3(...(a || none));
  const u = { map: { value: target.texture }, gain: { value: 1 }, time: { value: 1 }, sun: { value: v() }, moon: { value: v() } }, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, uniforms: { photo, time: u.time, sun: u.sun }, vertexShader: 'out vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: paint }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), c = new THREE.Camera(); q.frustumCulled = false; s.add(q);
  const air = { tex: target.texture, gain: 1, tint: [1, 1, 1],
    async load(name) { if (name === 'evening' && !photo.value) { const t = await new HDRLoader().loadAsync('assets/sky/qwantani_dusk_2_puresky.hdr'); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; photo.value = t; } },
    set(name) { const T = TIMES[name]; u.time.value = Object.keys(TIMES).indexOf(name); u.gain.value = T.sky; air.gain = T.fill; air.tint = T.tint || [1, 1, 1]; u.sun.value = v(T.sun?.dir); u.moon.value = v(T.moon); const was = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setRenderTarget(target); renderer.render(s, c); renderer.setRenderTarget(null); renderer.xr.enabled = was; },
    mesh(common) { const o = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: { ...u, ...common }, vertexShader: 'out vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: dome })); o.renderOrder = -1; o.name = 'sky'; o.userData.zone = 'street'; return o; } };
  await air.load(first); air.set(first); return air;
}
