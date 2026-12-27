import * as THREE from 'three';
import * as paint from './paint.js';
import { OUTLOOK } from './plan.js';

// What everything is made of. tex: photographs of a real surface (colour, bumps, and shade/roughness). size: how many metres one picture covers. tint: mixed into the colour. rough: how blurred reflections are (times the picture's own). metal, bump: 0 to 1.
// draw: painted by paint.js instead. soft: how much sooner its fine lines run together as you step away, for things striped so finely that they would sparkle. print: a picture on a wall, which keeps the lamps off itself: no shine, and no bright patch under the lamp over it. All of it runs in one small shader, with light worked out ahead of time, which is what a Quest 3 can keep up with.
export const MATS = {
  brick: { tex: 'red_brick', size: 2, tint: [.6, .6, .6], bump: 1.1 }, brickOld: { tex: 'worn_brick_wall', size: 2.4, bump: 1.2, tint: [.8, .74, .68] }, brickDark: { tex: 'dark_brick_wall', size: 2, bump: 1 }, brickBar: { tex: 'red_brick', size: 2, tint: [.48, .47, .46], bump: 1.2 }, brickPale: { tex: 'red_brick', size: 2, tint: [1.25, 1.2, 1.1], bump: 1 },
  pave: { tex: 'concrete_pavement', size: 2.6, rough: .95, tint: [.8, .76, .69] }, road: { tex: 'asphalt_02', size: 3, rough: 1, tint: [.62, .62, .64], bump: 1 }, stone: { tex: 'marble_01', size: 2.2, rough: 1 }, slate: { tex: 'slate_floor_02', size: 2, rough: .7 },
  parquet: { tex: 'herringbone_parquet', size: 1.9, rough: .85, tint: [.62, .5, .42] }, planks: { tex: 'dark_wooden_planks', size: 2, rough: .62, tint: [.85, .8, .76] }, oldboards: { tex: 'old_wooden_floor_02', size: 2 },
  oak: { tex: 'oak_veneer_01', size: 1.2, rough: .8, tint: [.86, .78, .68], bump: .5 }, walnut: { tex: 'black_walnut_veneer_01', size: 1.2, rough: .62, bump: .5, tint: [.27, .19, .135] }, mahog: { tex: 'sapele_veneer', size: 1.2, rough: .4, bump: .35, tint: [.19, .17, .17] },
  green: { flat: [.018, .036, .03], rough: .38, bumpFrom: 'oak_veneer_01', bump: .35, size: 1.4 }, navy: { flat: [.018, .026, .044], rough: .4, bumpFrom: 'oak_veneer_01', bump: .35, size: 1.4 }, black: { flat: [.012, .012, .013], rough: .45 }, white: { flat: [.72, .7, .65], rough: .6 },
  plaster: { tex: 'white_plaster_02', size: 2.4, tint: [.17, .25, .2], bump: .6, rough: .9 }, plasterDark: { tex: 'white_plaster_02', size: 2.4, tint: [.16, .2, .2], bump: .8, rough: .9 },
  plasterStreet: { tex: 'white_plaster_02', size: 2.4, tint: [.82, .74, .6], bump: .7, rough: .95 }, stoneSill: { tex: 'white_plaster_02', size: 1.4, tint: [.62, .6, .56], bump: .8 }, mahogOut: { tex: 'sapele_veneer', size: 1.2, rough: .5, bump: .35, tint: [.16, .15, .15] }, bark: { tex: 'worn_brick_wall', size: .5, tint: [.16, .13, .11], bump: .6 },
  leather: { tex: 'brown_leather', size: .8, rough: .8 }, oxblood: { tex: 'leather_red_02', size: .7, rough: .78, tint: [.62, .5, .5] }, curtain: { tex: 'velour_velvet', size: .6, mono: true, tint: [.42, .045, .05], rough: 1.1, both: true }, firebrick: { tex: 'red_brick', size: 1.1, tint: [.3, .24, .21], bump: 1 }, slabDark: { tex: 'marble_01', size: 1.4, rough: .8, tint: [.09, .1, .095] }, velvet: { tex: 'velour_velvet', size: .6, mono: true, tint: [.18, .6, .58] }, linen: { tex: 'rough_linen', size: .5, mono: true, tint: [1.6, 1.42, 1.15] }, carpet: { tex: 'dirty_carpet', size: 1.2 }, tiles: { tex: 'long_white_tiles', size: 1.3, rough: .7, tint: [1, .97, .9] },
  brass: { flat: [.78, .55, .25], metal: 1, rough: .28 }, brassOld: { flat: [.5, .34, .15], metal: 1, rough: .42 }, steel: { flat: [.62, .62, .62], metal: 1, rough: .24 }, chrome: { flat: [.78, .78, .78], metal: 1, rough: .08 }, iron: { flat: [.05, .05, .052], metal: .3, rough: .5 }, copper: { flat: [.75, .38, .24], metal: 1, rough: .26 },
  plastic: { flat: [1, 1, 1], rough: .42 }, matt: { flat: [1, 1, 1], rough: .85 }, gloss: { flat: [1, 1, 1], rough: .12 }, china: { flat: [.8, .77, .72], rough: .16 }, paper: { flat: [.72, .66, .54], rough: .95 }, vinyl: { draw: 'vinyl', rough: .22, ownUV: true }, lit: { flat: [1, 1, 1], rough: 1 },
  books: { draw: 'books', rough: .62, soft: .6, ownUV: true }, covers: { draw: 'covers', rough: .4, ownUV: true }, sleeves: { draw: 'sleeves', rough: .55, ownUV: true }, cds: { draw: 'cds', rough: .18, ownUV: true }, signs: { draw: 'signs', rough: .6, ownUV: true }, labels: { draw: 'labels', rough: .7, ownUV: true }, rug: { draw: 'rug', rough: .95, ownUV: true }, tin: { draw: 'tin', drawBump: 'tin', tint: [.5, .44, .34], rough: .55, size: .61, bump: 1 }, facade: { draw: 'facade', rough: .8, ownUV: true }, stacks: { draw: 'stacks', rough: .6, soft: 1.7, ownUV: true }, rack: { print: true, draw: 'rack', rough: .5, ownUV: true, tint: [1.25, 1.25, 1.25] }, gallery: { print: true, draw: 'gallery', rough: .5, ownUV: true, tint: [1.3, 1.3, 1.3] }, runaway: { print: true, draw: 'runaway', rough: .5, ownUV: true, tint: [2.9, 2.8, 2.7] }, bartender: { print: true, draw: 'bartender', rough: .45, ownUV: true, tint: [1.1, 1.1, 1.1] }, nameplate: { print: true, draw: 'nameplate', rough: .4, ownUV: true }, petal: { flat: [1, 1, 1], rough: 1, both: true },
  hide: { tex: 'brown_leather', size: .6, rough: .8, bump: .7 }, tiffany: { draw: 'tiffany', rough: .22, tint: [.45, .45, .45], ownUV: true, own: true }, litOwn: { flat: [1, 1, 1], rough: 1, own: true }, // own: shines only as much as the lamp by the leather chairs is on
  yoga: { flat: [1, 1, 1], rough: .92, bumpFrom: 'rough_linen', bump: .5, size: .3 }, cork: { flat: [.42, .27, .15], rough: .95, bumpFrom: 'white_plaster_02', bump: 1, size: .5 }, brassBowl: { flat: [.62, .42, .18], metal: 1, rough: .3 }, litPaper: { flat: [1, 1, 1], rough: 1, bumpFrom: 'rough_linen', bump: .15, size: .5 }, // the room underneath
  drawer: { flat: [.02, .02, .022], rough: .36 }, // of the CD player, by itself, because it moves
  crest: { draw: 'crest', drawBump: 'crest', drawArm: 'crest', metalMap: 1, rough: 1, ownUV: true }, scotland: { print: true, draw: 'scotland', rough: .8, ownUV: true }, // carved and gilded; and ink on old paper
  brassLever: { flat: [.78, .55, .25], metal: 1, rough: .3 }, // the handles of the shop's door
  brassAnchor: { flat: [.5, .34, .15], metal: 1, rough: .42 }, // the one that turns, by itself
  cobble: { tex: 'worn_brick_wall', size: 1.9, tint: [.95, .82, .68], bump: 1.3 }, outlook: { kind: 'view', flat: [.02, .02, .02], ownUV: true }, moss: { tex: 'velour_velvet', size: .5, mono: true, tint: [.2, .3, .12] },
  petalFar: { flat: [1, 1, 1], rough: 1, both: true }, // the same, for the trees further off, so that they can be left out by themselves
  stucco: { flat: [1, 1, 1], bumpFrom: 'white_plaster_02', size: 2.4, bump: 1.1, rough: .95 }, paintwork: { flat: [1, 1, 1], rough: .5, bumpFrom: 'oak_veneer_01', bump: .25, size: 1.4 }, cloth: { flat: [1, 1, 1], rough: .95, both: true }, roof: { tex: 'slate_floor_02', size: 1.6, rough: .9, tint: [.62, .6, .62] }, grass: { tex: 'velour_velvet', size: 1.3, mono: true, tint: [.36, .58, .13], rough: 1.2 }, field: { flat: [1, 1, 1], rough: 1 }, ashlar: { draw: 'ashlar', size: 4.8, rough: .95, bumpFrom: 'white_plaster_02', bump: .5 }, hexes: { draw: 'hexes', size: 1.4, rough: 1, bumpFrom: 'white_plaster_02', bump: .7 }, blocks: { draw: 'blocks', rough: .8, size: 1, ownUV: true }, gravel: { flat: [.5, .41, .28], rough: 1 }, town: { draw: 'townSigns', rough: .75, ownUV: true }, peel: { draw: 'peel', rough: .95, size: 1.5 }, // the street
  pane: { kind: 'pane' }, flask: { kind: 'flask', flat: [1, 1, 1], rough: .06 }, liquid: { kind: 'flask', flat: [1, 1, 1], rough: .3 },
};
export const RANGE = 15, LOW = -10; // light is kept as how many doublings it is above 2^LOW

const vert = /* glsl */`
in vec4 tone;
#ifdef MAPPED
in vec2 luv;
#else
in vec4 lit; in vec4 aim;
#ifdef OWN
in vec4 own; centroid out vec3 vOwn;
#endif
#endif
out vec3 vAt; centroid out vec3 vN; out vec2 vUv; centroid out vec2 vL; centroid out vec3 vTone; centroid out float vGlow; centroid out vec3 vLit, vAim;
void main() { vec4 p = modelMatrix * vec4(position, 1.); vAt = p.xyz; vN = mat3(modelMatrix) * normal; vUv = uv; vTone = tone.rgb; vGlow = tone.a;
#ifdef MAPPED
  vL = luv;
#else
  vLit = lit.rgb; vAim = aim.xyz * 2. - 1.;
#ifdef OWN
  vOwn = own.rgb;
#endif
#endif
  gl_Position = projectionMatrix * viewMatrix * p; }`;
const frag = /* glsl */`
#ifdef LAMP
#define GLOWS (.5 + .5 * nv)
#else
#define GLOWS 1.
#endif
#ifdef MINE
#define SHARE pow(ownOn, .7)
#else
#define SHARE 1.
#endif
precision highp float; precision highp sampler2D;
in vec3 vAt; centroid in vec3 vN; in vec2 vUv; centroid in vec2 vL; centroid in vec3 vTone; centroid in float vGlow; centroid in vec3 vLit, vAim; out vec4 colour;
#ifdef OWN
centroid in vec3 vOwn; uniform sampler2D ownSheet; uniform vec3 ownAt; uniform float ownOn, ownRows;
#endif
uniform sampler2D map, bumps, arm, sheet, aimed; uniform samplerCube env; 
#ifdef VIEW
uniform sampler2D view;
#endif
uniform vec3 mains, boxMin, boxMax, eye, flat3, tint, fog; uniform float rough, metal, bump, size, expose, room, raw, haze, glows, mono, metalMap; uniform vec3 lift, dusk;
vec3 light(vec3 v) { return exp2(v * ${RANGE.toFixed(1)} + ${LOW.toFixed(1)}) - ${(2 ** LOW).toFixed(6)}; }
vec3 toWall(vec3 r) { vec3 d = max((boxMax - vAt) / r, (boxMin - vAt) / r); return vAt + r * max(0., min(d.x, min(d.y, d.z))) - eye; }
vec3 film(vec3 c) { // the Hill fit of ACES, held back a little so that warm light keeps its colour
  c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c * .78; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
  c = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c; return clamp(c, 0., 1.); }
#ifdef VEIL // our shop from outside is here twice, forgotten and alive. awake: how far it has come from the one to the other, 0 to 1. It spreads from the door, in small patches with a warm edge
uniform float awake;
float speck(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float cloud(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 o = vec2(0., 1.); return mix(mix(mix(speck(i), speck(i + o.yxx), f.x), mix(speck(i + o.xyx), speck(i + o.yyx), f.x), f.y), mix(mix(speck(i + o.xxy), speck(i + o.yxy), f.x), mix(speck(i + o.xyy), speck(i + o.yyy), f.x), f.y), f.z); }
#endif
#ifdef TIDE // the room under the sea: the light that comes in through the water moves, a little, and the light of the lamps can breathe
uniform float tide, breath, ajar;
float ripple(vec2 g) { g += vec2(sin(g.y * 1.3 + tide * .31), sin(g.x * 1.1 - tide * .27)) * .6; float a = 1. - abs(sin(g.x + sin(g.y * .8 + tide * .22))), b = 1. - abs(sin(g.y * 1.2 + sin(g.x * .7 - tide * .2))); return pow(max(a, b), 4.) + a * b * .5; }
#endif
void main() {
#ifdef VEIL
  float turn = .01 + .58 * min(1., distance(vAt, vec3(0., 1.2, .2)) / 12.) + .4 * (.65 * cloud(vAt * 2.1 + 40.) + .35 * cloud(vAt * 9. + 90.)); if (VEIL > 0 ? turn > awake : turn <= awake) discard;
#endif
  vec3 N = normalize(vN), G, V = normalize(cameraPosition - vAt); if (dot(N, V) < 0. && !gl_FrontFacing) N = -N; G = N;
#ifdef VIEW // the window of the hidden room: what is outside is far away, so it is looked up by the way you look, and it moves as far things do when you move
  { vec3 d = -V; vec3 c = texture(view, vec2(.5 + atan(-d.x, d.z) / ${(OUTLOOK.wide * Math.PI / 180).toFixed(5)}, (asin(clamp(d.y, -1., 1.)) - ${(OUTLOOK.low * Math.PI / 180).toFixed(5)}) / ${((OUTLOOK.high - OUTLOOK.low) * Math.PI / 180).toFixed(5)})).rgb; colour = vec4(raw > .5 ? c * 1.3 : pow(c, vec3(1. / 2.2)), 1.); return; }
#endif
  vec2 q = vUv / size; vec3 base = flat3 * tint * vTone; float ao = 1., r = rough, m = metal;
#ifdef MAP
  vec4 tx = texture(map, q, SOFT);
#ifdef CUT
  if (tx.a < .45) discard;
#endif
  base = mix(tx.rgb, vec3(dot(tx.rgb, vec3(.3, .6, .1))), mono) * tint * vTone;
#endif
#ifdef ARM
  vec3 a = texture(arm, q).rgb; ao = a.r; r *= a.g; m = max(m, a.b * metalMap);
#endif
#ifdef BUMPS
  { vec3 t = texture(bumps, q).xyz * 2. - 1.; t.xy *= bump; vec3 dp1 = dFdx(vAt), dp2 = dFdy(vAt), p2 = cross(dp2, G), p1 = cross(G, dp1); vec2 d1 = dFdx(q), d2 = dFdy(q); vec3 T = p2 * d1.x + p1 * d2.x, B = p2 * d1.y + p1 * d2.y; float s = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); N = normalize(T * s * t.x + B * s * t.y + G * t.z); }
#endif
#ifdef MAPPED
  vec3 E = light(texture(sheet, vL).rgb), A = texture(aimed, vL).xyz * 2. - 1.;
#else
  vec3 E = light(vLit), A = vAim;
#endif
#ifdef LAMP
  if (vGlow < 0.) E = min(E, 3. * mains); // the glass of a lamp that is off is not lit by itself
#endif
#ifdef TIDE
  { float wet = clamp((E.g - E.r) / max(E.g, 1e-4) * 1.6, 0., 1.), w = ripple(vAt.xz * 1.7 + vAt.y * vec2(.9, 1.4)); E *= mix(1. + .4 * breath, (.72 + .55 * w) * (vAt.z > -7.8 ? ajar : 1.), wet); }
#endif
  float co = min(length(A), 1.); vec3 D = A / max(co, 1e-3);
#ifdef BUMPS
  E *= mix(1., clamp(max(dot(N, D), 0.) / max(dot(G, D), .3), 0., 1.8), co);
#endif
#ifdef OWN // the lamp by the leather chairs, over everything else: its light was worked out alone
#ifdef MAPPED
  vec3 E2 = light(texture(ownSheet, vL * vec2(1., ownRows)).rgb) * ownOn, D2 = normalize(ownAt - vAt);
#else
  vec3 E2 = light(vOwn) * ownOn, D2 = normalize(ownAt - vAt);
#endif
#ifdef BUMPS
  E2 *= mix(1., clamp(max(dot(N, D2), 0.) / max(dot(G, D2), .3), 0., 1.8), .75);
#endif
  E += E2;
#endif
#ifdef PRINT
  { float hot = dot(E, vec3(.3, .6, .1)) / (room * .8); if (hot > 1.) E *= pow(hot, -.6); }
#endif
  float lum = dot(E, vec3(.3, .6, .1));
  { vec3 u = dFdx(vN), w = dFdy(vN); r = sqrt(sqrt(min(1., r * r * r * r + min(.6, .7 * (dot(u, u) + dot(w, w)))))); } // thin edges far away get softer reflections, so they don't sparkle
  r = clamp(r, .05, 1.);
  float nv = clamp(dot(N, V), .02, 1.); vec3 R = reflect(-V, N), F0 = mix(vec3(.04), base, m);
#ifdef PANE
  { float f = .04 + .96 * pow(1. - nv, 5.);
#ifdef TIDE
    f *= .3;
#endif
    vec3 e = textureLod(env, toWall(R), .6).rgb; vec3 c = e * f * 1.6 * expose; colour = vec4(pow(film(c), vec3(1. / 2.2)) - pow(film(vec3(0.)), vec3(1. / 2.2)), f * .5 + .03); return; }
#endif
  vec4 k = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a4 = min(k.x * k.x, exp2(-9.28 * nv)) * k.x + k.y; vec2 ab = vec2(-1.04, 1.04) * a4 + k.zw;
  vec3 e = textureLod(env, toWall(R), r * (1.7 - .7 * r) * 6.).rgb; float so = clamp(lum / room, 0., 1.); so = mix(sqrt(so), 1., m * .35) * mix(1., ao, .6);
  vec3 spec = e * (F0 * ab.x + ab.y) * so;
  { vec3 H = normalize(D + V); float nh = max(dot(N, H), 0.), a2 = max(r * r * r * r, .003), d = nh * nh * (a2 - 1.) + 1.;
#ifdef OWN
    spec += (E - E2) * co * F0 * min(a2 / (d * d), 24.) * .25 * max(dot(N, D), 0.); H = normalize(D2 + V); nh = max(dot(N, H), 0.); d = nh * nh * (a2 - 1.) + 1.; spec += E2 * .75 * F0 * min(a2 / (d * d), 24.) * .25 * max(dot(N, D2), 0.); }
#else
    spec += E * co * F0 * min(a2 / (d * d), 24.) * .25 * max(dot(N, D), 0.); }
#endif
#ifdef PRINT
  spec *= .05;
#endif
#ifdef FLASK
  vec3 t = refract(-V, N, .7); t.y = -t.y; float full = smoothstep(.62, .6, vUv.y), rim = pow(1. - nv, 2.5); vec3 through = textureLod(env, toWall(t), 1. + r * 3.).rgb, ink = mix(mix(vTone, vec3(.7), .35) * .55, vTone * vTone * 1.5, full);
  vec3 c = through * ink * (.2 + 1.1 * nv * nv) + E * vTone * .05 + e * rim * .5 * so + spec * 2. + vTone * vTone * vGlow * nv * 2. * full;
#else
#ifdef LAMP
  spec *= .0;
#endif
  vec3 c = base * (1. - m) * E * ao + spec + base * (vGlow < 0. ? -vGlow * mains : vec3(vGlow)) * GLOWS * glows * SHARE;
#endif
  if (haze > 0.) c = mix(c, fog, 1. - exp(-haze * max(0., distance(cameraPosition, vAt) - 6.)));
  if (raw > .5) { colour = vec4(c, 1.); return; }
  c = pow(film(c * dusk * expose), vec3(1. / 2.2)); c += lift * (1. - c) * (1. - c); // the darkest a headset's screen can go is a bluish grey: in a dim room the shadows are kept a little above that, and warm
#ifdef VEIL
  if (awake > 0. && awake < 1.) c += vec3(1., .74, .36) * .6 * smoothstep(.05, 0., abs(turn - awake));
#endif
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; colour = vec4(c, 1.);
}`;

const loader = new THREE.TextureLoader(), blank = (v) => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1); t.needsUpdate = true; return t; };
const cache = new Map();
export async function picture(url, srgb, flip = true) { if (!cache.has(url)) cache.set(url, loader.loadAsync(url).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.flipY = flip; return t; }).catch(() => null)); return cache.get(url); }
function average(img) { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += (d[i + k] / 255) ** 2.2 / 256; return s; }

// Loads what a surface needs. Gives back its pictures and its average colour, which is what it throws onto things near it.
const parts = {};
export function surface(name) {
  return parts[name] ||= (async () => {
    const own = models[name] || MATS[name]; if (!own) throw new Error(`No surface called ${name}`); const s = { size: 1, tint: [1, 1, 1], flat: [1, 1, 1], rough: 1, metal: 0, bump: 1, ...own };
    if (s.tex) { const colour = s.tex === 'leather_red_02' ? 'coll1' : 'Diffuse'; [s.map, s.bumps, s.arm] = await Promise.all([picture(`assets/tex/${s.tex}_${colour}.jpg`, true), picture(`assets/tex/${s.tex}_nor_gl.jpg`), picture(`assets/tex/${s.tex}_arm.jpg`)]); if (!s.map) { s.map = null; s.flat = paint.GUESS[s.tex] || [.4, .35, .3]; s.rough *= .7; } }
    if (s.bumpFrom) s.bumps = await picture(`assets/tex/${s.bumpFrom}_nor_gl.jpg`);
    if (s.draw) { s.map = await paint[s.draw](); if (s.drawBump) s.bumps = await paint[`${s.drawBump}Bump`](); if (s.drawArm) s.arm = await paint[`${s.drawArm}Arm`](); }
    s.avg = s.map ? average(s.map.image) : s.flat; if (s.mono) s.avg = Array(3).fill(.3 * s.avg[0] + .6 * s.avg[1] + .1 * s.avg[2]); s.avg = s.avg.map((v, i) => v * s.tint[i]); return s;
  })();
}
export const models = {}; // surfaces that came with a model: models.js

export async function material(name, kind, zone, common, veil) { // veil: 1 for our shop as it is, -1 for it forgotten
  const s = await surface(name), D = {}; if (kind === 'lm') D.MAPPED = 1; if (s.map) { D.MAP = 1; D.SOFT = (s.soft || 0).toFixed(1); } if (s.arm) D.ARM = 1; if (s.bumps && s.bump) D.BUMPS = 1; if (s.kind === 'pane') D.PANE = 1; if (s.kind === 'flask') D.FLASK = 1; if (name.startsWith('lit')) D.LAMP = 1; if (s.kind === 'view') D.VIEW = 1; if (s.print) D.PRINT = 1; if (veil) D.VEIL = veil; if (common.ownSheet?.value && zone.own?.value) { D.OWN = 1; if (s.own) D.MINE = 1; }
  const none = blank([255, 255, 255, 255]), v = (a) => new THREE.Vector3(...a), m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, defines: D, uniforms: {
    map: { value: s.map || none }, bumps: { value: s.bumps || none }, arm: { value: s.arm || none }, flat3: { value: v(s.flat) }, tint: { value: v(s.tint) }, rough: { value: s.rough }, metal: { value: s.metal }, bump: { value: s.bump }, size: { value: s.ownUV ? 1 : s.size }, mono: { value: s.mono ? 1 : 0 }, metalMap: { value: s.metalMap || 0 },
    ...common, ...zone } });
  if (common.tide) m.defines.TIDE = 1; if (s.kind === 'pane') { m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.side = THREE.DoubleSide; } if (s.both) m.side = THREE.DoubleSide; if (s.cut) { m.defines.CUT = 1; } m.name = name; return m;
}
