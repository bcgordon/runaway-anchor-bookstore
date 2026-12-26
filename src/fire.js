import * as THREE from 'three';


// The flames in the fireplace: two thin sheets of moving colour, one behind the other. The light they give is part of the light on everything else, so it never flickers.
const vertex = 'out vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const fragment = `precision highp float; in vec2 u; out vec4 o; uniform float time, seed;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
void main() {
  float x = u.x * 2. - 1., y = u.y, t = time * .85 + seed; float sway = (n(vec2(x * 1.6 + seed, y * 1.8 - t * 1.1)) - .5) * .55 * y;
  float a = n(vec2((x + sway) * 4.2 + seed * 3., y * 2.6 - t * 1.9)), b = n(vec2((x + sway) * 9. - seed, y * 5.5 - t * 3.1)), f = a * .68 + b * .32;
  float top = (1. - pow(abs(x), 2.2)) * (.48 + .4 * n(vec2(x * 3.4 + seed * 7., t * .75))), heat = (top - y) / max(top, .05) + (f - .5) * 1.25; heat *= smoothstep(0., .1, y) * smoothstep(1., .78, abs(x)) * smoothstep(1., .82, y);
  float k = smoothstep(.12, .62, heat); vec3 c = mix(vec3(.75, .13, .01), vec3(1., .47, .08), smoothstep(.15, .6, heat)); c = mix(c, vec3(1., .8, .38), smoothstep(.6, 1.15, heat)); o = vec4(c * k * .82, k * .35);
}`;
// at: the middle of the back of the hearth. ry: which way it faces
export function fire([x, y, z], ry) {
  const group = new THREE.Group(), time = { value: 3 };
  for (const [back, w, h, seed] of [[.15, .58, .5, 0], [.24, .46, .36, 5.3]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertex, fragmentShader: fragment, uniforms: { time, seed: { value: seed } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.position.set(x + Math.sin(ry) * back, y + .13 + h / 2, z + Math.cos(ry) * back); m.rotation.y = ry; m.renderOrder = 5; group.add(m); }
  return { group, tick(dt) { time.value += dt; }, how: (p) => { const d = Math.hypot(p.x - x, p.z - z); return 1 / (1 + d * d * .22); } }; // how: how well it can be heard from there
}
