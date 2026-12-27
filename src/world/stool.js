import * as THREE from 'three';
import { sheet } from './leather.js';

// A bar stool to stay on: a thick round cushion and a low padded back that curves round you, both in dark brown leather, on dark wooden legs with a brass ring for your feet. The front faces +z.
const PI = Math.PI, HIDE = [.36, .29, .26], WOOD = [1.9, 1.55, 1.4], soft = (v, p) => Math.sign(v) * Math.abs(v) ** p, near = (d, w) => Math.exp(-((d / w) ** 2));
const hide = (k, geo, c = HIDE) => { const T = geo.attributes.tone, A = new Float32Array(T.count * 3).fill(1).map((_, i) => T.getX(Math.floor(i / 3))); geo.setAttribute('color', new THREE.BufferAttribute(A, 3)); k.add('hide', geo, { c }); };
const EDGE = [[.0, .7], [.03, .7], [.07, .699], [.11, .697], [.15, .691], [.18, .682], [.2, .666], [.208, .645], [.207, .625], [.196, .606], [.17, .6]]; // the cushion from its middle outwards: how far out, how high
export function barStool(k, x, z, ry) { k.at(x, 0, z, ry, () => {
  // the cushion, drawn in by a button in the middle, with eight soft folds running out from it
  hide(k, sheet(64, EDGE.length - 1, (i, j) => { const a = i / 64 * 2 * PI, [r, y] = EDGE[j], q = Math.asin(Math.abs(Math.sin(a * 4))) / 4 * r, fold = r < .19 ? near(q, .007 + r * .03) * Math.min(1, r / .04) * (1 - Math.max(0, r - .1) / .1) : 0, dip = near(r, .035); return [Math.cos(a) * r, y - fold * .007 - dip * .012, Math.sin(a) * r, 1.05 - fold * .45 - dip * .35]; }, [0, 1, 0]));
  k.add('hide', new THREE.SphereGeometry(.013, 14, 8), { at: [0, .692, 0], s: [1, .5, 1], c: HIDE });
  // the back: fluted on the side you lean on
  const N = 60, M = 18, R = .212, turn = 1.22; hide(k, sheet(N, M, (i, j) => { const s = i / N * 2 - 1, a = s * turn, e = Math.sqrt(Math.max(0, 1 - Math.abs(s) ** 9)), p = j / M * 2 * PI, c = Math.cos(p), flute = Math.abs(Math.cos(s * PI * 4.5)), inner = c < 0 ? -c : 0, r = R + soft(c, .75) * .029 * e * (1 - inner * .32 * (1 - Math.sqrt(flute))), y = .885 + .012 * Math.cos(s * PI / 2) + soft(Math.sin(p), .7) * .1 * (.62 + .38 * e) * (1 - .12 * s * s); return [Math.sin(a) * r, y, -Math.cos(a) * r, 1.05 - inner * .5 * near(flute, .22)]; }, [0, 0, 1]));
  for (const q of [-.55, .55]) k.tube('brassOld', [[Math.sin(q) * .15, .594, -Math.cos(q) * .15], [Math.sin(q) * .205, .6, -Math.cos(q) * .205], [Math.sin(q) * .234, .64, -Math.cos(q) * .234], [Math.sin(q) * .236, .74, -Math.cos(q) * .236], [Math.sin(q) * .228, .86, -Math.cos(q) * .228]], .0085, { n: 22, k: 10 });
  // under it: a turned ring, four legs that lean out, and the ring for your feet
  k.lathe('mahog', [[.0, .56], [.165, .56], [.182, .568], [.186, .582], [.186, .594], [.178, .602], [.0, .602]], { n: 40, c: WOOD });
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, c = Math.cos(a), s = Math.sin(a), P = new THREE.Vector3(c * .147, .565, s * .147), Q = new THREE.Vector3(c * .218, 0, s * .218), g = new THREE.CylinderGeometry(.0195, .014, P.distanceTo(Q), 14, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), P.clone().sub(Q).normalize())); k.add('mahog', g, { at: P.add(Q).multiplyScalar(.5).toArray(), c: WOOD }); }
  k.add('brassOld', new THREE.TorusGeometry(.196, .0095, 10, 48), { at: [0, .21, 0], r: [PI / 2, 0, 0] });
}); }
