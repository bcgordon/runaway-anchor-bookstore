import * as THREE from 'three';
import { brass, sun } from './brass.js';
import { HOURS } from './plan.js';
import { TIMES, ORDER } from './times.js';

// The brass plates by the door, one outside and one in, with three buttons: a sun, a setting sun and a moon. Press one and it is that time of day.
export function hours(scene, { choose, now }) {
  let busy = null; const group = new THREE.Group(); scene.add(group);
  const icon = { day: (g, x, y) => sun(g, x, y, 25), evening: (g, x, y) => { g.save(); g.beginPath(); g.rect(x - 70, y - 70, 140, 84); g.clip(); sun(g, x, y + 14, 25); g.restore(); g.beginPath(); g.moveTo(x - 50, y + 25); g.lineTo(x + 50, y + 25); g.stroke(); }, night: (g, x, y) => { g.beginPath(); g.arc(x, y, 42, .65, 5.0); g.arc(x + 19, y - 15, 33, 4.62, 1.05, true); g.closePath(); g.fill(); } };
  const { draw, mat, plates } = brass(group, HOURS, { list: ORDER, icon, lit: () => busy || now(), choose }), v = new THREE.Vector3(); draw();
  return { hits: plates, group, draw, wait(n) { busy = n; draw(); }, tick(where, eye) { plates.forEach((m, i) => { m.visible = where === (i ? 'shop' : 'street') && m.getWorldPosition(v).distanceTo(eye) < 7; }); mat.color.setScalar(where === 'shop' ? .62 : { day: 1.1, evening: .75, night: .6 }[now()]); }, next: () => ORDER[(ORDER.indexOf(now()) + 1) % ORDER.length], name: (n) => TIMES[n].name };
}
