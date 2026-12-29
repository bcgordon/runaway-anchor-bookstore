import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, texture } from './canvas.js';

// The wristwatch on your left arm, in a headset, worn over the sleeve and showing your own time. Poke it with a finger of your other hand and the plan of the shop opens over it (src/chart.js). Poke it again and that folds up. Taken from the first Runaway Anchor, with a dial of its own.
// Its own measures: the middle of the dial is at 0, twelve o'clock is up, and you look at it from +z. ON puts it on the back of the left forearm, in the hand's own shape (tools/hands.mjs): the fingers are to the right of the dial.
const R = .019, V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2, BRASS = 0xc9a25a, LEATHER = 0x5a3320, INK = 0x1d2b26, RUST = 0x9a3a1e;
// When you are looking at it: how near it is, in metres; how squarely it faces your eyes, and how straight you look at it, both as cosines. Hands that brush past each other while you look elsewhere are no poke
const READ = { near: .08, far: .75, face: .2, gaze: .6 };
// A poke, in metres: a fingertip comes from outside to within `over` of the glass or as deep as `under`, no further than `wide` from the middle. It has to be `back` away again before the next one counts
const POKE = { over: .01, under: .03, wide: .034, back: .03 };
const LIGHT = { street: [.62, .64, .72], shop: [1, .9, .76], stairs: [.6, .46, .34], bar: [.72, .56, .42], den: [.86, .7, .52], deep: [.5, .72, .68] }; // the light on it, in each room

function heap() { // painted shapes in one mesh, lit once from above
  const all = [], n = V(), LAMP = V(-.35, .85, .4).normalize(); return { add(geo, color, at) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (at) g.applyMatrix4(at); const N = g.attributes.normal, c = new THREE.Color(color).convertLinearToSRGB(), out = new Float32Array(N.count * 3); for (let i = 0; i < N.count; i++) { n.fromBufferAttribute(N, i); const l = .46 + .3 * Math.max(0, n.y) + .5 * Math.max(0, n.dot(LAMP)); out.set([c.r * l, c.g * l, c.b * l], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(out, 3)); g.deleteAttribute('uv'); all.push(g); }, mesh: () => new THREE.Mesh(mergeGeometries(all), new THREE.MeshBasicMaterial({ vertexColors: true })) };
}
function dial() {
  const [c, g] = canvas(256, 256); g.translate(128, 128); g.fillStyle = '#f3ead6'; g.fillRect(-128, -128, 256, 256); const round = (n, f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); f(i); g.restore(); } };
  g.strokeStyle = '#c9b387'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 78, 0, TAU); g.stroke(); g.fillStyle = '#5a4632'; round(60, (i) => { if (i % 5) g.fillRect(-1.5, -119, 3, 8); }); g.fillStyle = '#1d2b26'; round(12, (i) => { if (i % 3) g.fillRect(-4, -117, 8, 24); });
  g.font = '900 38px Lato, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [s, x, y] of [['12', 0, -98], ['3', 100, 2], ['6', 0, 100], ['9', -100, 2]]) g.fillText(s, x, y); return texture(c);
}
function hand(l, w, tail, color, z, pin) { const s = new THREE.Shape(), h = heap(); s.moveTo(-w * .5, -tail); s.lineTo(-w * .45, l * .35); s.quadraticCurveTo(-w * 1.5, l * .66, 0, l); s.quadraticCurveTo(w * 1.5, l * .66, w * .45, l * .35); s.lineTo(w * .5, -tail); s.closePath(); h.add(new THREE.ShapeGeometry(s, 8), color); if (pin) h.add(new THREE.CircleGeometry(pin, 14), BRASS, new THREE.Matrix4().makeTranslation(0, 0, .0003)); const m = h.mesh(); m.position.z = z; return m; } // pointing at twelve: a slim leaf with a tail

// sleeve: where the cuff is, in the shape of the left hand: its middle (x, z), how thick it is each way (rx, rz), and how far up the arm the watch sits (y)
export function wristwatch(sleeve) {
  const g = new THREE.Group(), own = [], base = [], h = heap(), at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), drum = (r0, r1, z0, z1, c) => h.add(new THREE.CylinderGeometry(r1, r0, z1 - z0, 36, 1, true).rotateX(Math.PI / 2), c, at(0, 0, (z0 + z1) / 2)), flat = (r0, r1, z, c) => h.add(new THREE.RingGeometry(r0, r1, 36), c, at(0, 0, z)), add = (m, k = 0) => { own.push(m); base.push(k); g.add(m); return m; }; // k: how much of its own light it keeps in the dark
  const ON = new THREE.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0)).setPosition(sleeve.x - sleeve.rx - .0085, sleeve.y, sleeve.z);
  { const w = .0085, band = new THREE.LatheGeometry([[1, -w], [1.06, -w], [1.06, w], [1, w]].map(([r, y]) => new THREE.Vector2(r, y)), 28).scale(sleeve.rx, 1, sleeve.rz); h.add(band, LEATHER, ON.clone().invert().multiply(at(sleeve.x, sleeve.y, sleeve.z))); } // all the way round the arm
  drum(R + .0028, R + .0034, -.009, -.002, BRASS); flat(R - .001, R + .0034, -.002, BRASS); drum(R + .0034, R + .0016, -.002, -.0006, BRASS); flat(R - .0002, R + .0016, -.0006, BRASS); h.add(new THREE.CylinderGeometry(.0024, .0024, .0045, 12).rotateZ(Math.PI / 2), BRASS, at(R + .0056, 0, -.0052)); // the case, and the crown
  add(h.mesh()).name = 'watch'; add(new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshBasicMaterial({ map: dial() })), .3).position.z = -.0018;
  const hands = { hour: hand(R * .52, R * .085, R * .12, INK, -.0013), minute: hand(R * .82, R * .06, R * .14, INK, -.0009), second: hand(R * .88, R * .02, R * .24, RUST, -.0005, R * .075) }; for (const m of Object.values(hands)) add(m, .3);
  for (const m of own) m.renderOrder = 7; g.applyMatrix4(ON); g.visible = false;

  const eye = V(), p = V(), to = V(), ahead = V(), q = new THREE.Quaternion(), e = new THREE.Quaternion(), tone = new THREE.Color(1, 1, 1), want = new THREE.Color(), white = new THREE.Color(1, 1, 1), tip = V(), last = []; let was = 0, ready = false; // last: where each fingertip was. ready: they have all been away since the last poke
  const me = {
    g, hands,
    tick(dt, where, now = new Date()) { want.setRGB(...(LIGHT[where] || LIGHT.shop)); tone.lerp(want, Math.min(1, dt * 3)); own.forEach((m, i) => m.material.color.copy(tone).lerp(white, base[i])); const s = Math.floor(now / 1000); if (s === was) return; was = s; const m = now.getMinutes() + now.getSeconds() / 60; hands.hour.rotation.z = -(now.getHours() % 12 + m / 60) / 12 * TAU; hands.minute.rotation.z = -m / 60 * TAU; hands.second.rotation.z = -now.getSeconds() / 60 * TAU; },
    get at() { return g.getWorldPosition(p); },
    // every frame: has one of these fingertips just come down on the glass? A quick one can be through it between two frames, so the way it came counts too
    poked(tips) {
      if (!g.visible || !tips.length) { ready = false; last.length = 0; return false; } g.updateWorldMatrix(true, false); let hit = false, clear = true;
      tips.forEach((t, i) => { g.worldToLocal(tip.copy(t)); const far = Math.hypot(tip.x, tip.y), was = last[i]; if (far < POKE.wide && tip.z < POKE.over && (tip.z > -POKE.under || (was > POKE.over && tip.z > -.12))) hit = true; if (far < POKE.wide + .02 && tip.z < POKE.back && tip.z > -POKE.under - .02) clear = false; last[i] = far < POKE.wide + .02 ? tip.z : NaN; }); last.length = tips.length;
      if (hit && ready) { ready = false; return true; } if (clear) ready = true; return false;
    },
    looked(camera) { // are you looking at it?
      if (!g.visible) return false; g.updateWorldMatrix(true, false); g.getWorldPosition(p); g.getWorldQuaternion(q); camera.getWorldPosition(eye); camera.getWorldQuaternion(e); to.copy(eye).sub(p); const d = to.length(); if (d < READ.near || d > READ.far) return false; to.divideScalar(d);
      return ahead.set(0, 0, 1).applyQuaternion(q).dot(to) > READ.face && -ahead.set(0, 0, -1).applyQuaternion(e).dot(to) > READ.gaze;
    },
  };
  return me;
}
