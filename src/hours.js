import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { HOURS } from './plan.js';
import { TIMES, ORDER } from './times.js';

// The brass plates by the door, one outside and one in, with three buttons: a sun, a setting sun and a moon. Press one and it is that time of day.
export function hours(scene, { choose, now }) {
  const [{ w, h }] = HOURS, W = 260, H = W * h / w, ui = panel(W, H, 1.5), group = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: ui.map }), D = H / 3; let busy = null; scene.add(group);
  const hits = HOURS.map(({ at, ry }) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), out = .0075; m.position.set(at[0] + Math.sin(ry) * out, at[1], at[2] + Math.cos(ry) * out); m.rotation.y = ry; m.userData = { kind: 'panel', rows: ui.rows, size: [w, h] }; group.add(m); return m; });
  const sun = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45); g.lineTo(x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2); g.stroke(); } };
  const icon = { day: (g, x, y) => sun(g, x, y, 25), evening: (g, x, y) => { g.save(); g.beginPath(); g.rect(x - 70, y - 70, 140, 84); g.clip(); sun(g, x, y + 14, 25); g.restore(); g.beginPath(); g.moveTo(x - 50, y + 25); g.lineTo(x + 50, y + 25); g.stroke(); }, night: (g, x, y) => { g.beginPath(); g.arc(x, y, 42, .65, 5.0); g.arc(x + 19, y - 15, 33, 4.62, 1.05, true); g.closePath(); g.fill(); } };
  function draw() {
    const { g } = ui; ui.clear('#8a6a34'); const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, '#a98548'); f.addColorStop(.5, '#7d5e2c'); f.addColorStop(1, '#94723a'); g.fillStyle = f; g.fillRect(0, 0, W, H); g.strokeStyle = '#4b371a'; g.lineWidth = 3; g.strokeRect(9, 9, W - 18, H - 18);
    ORDER.forEach((n, i) => { const y = D * (i + .5), on = (busy || now()) === n; g.fillStyle = '#4b371a'; g.beginPath(); g.arc(W / 2, y, 92, 0, 7); g.fill(); g.fillStyle = on ? INK.gold : INK.deep; g.beginPath(); g.arc(W / 2, y, 86, 0, 7); g.fill(); g.fillStyle = g.strokeStyle = on ? INK.deep : INK.gold; g.lineWidth = 8; g.lineCap = 'round'; icon[n](g, W / 2, y); ui.zone(12, D * i + 6, W - 24, D - 12, () => choose(n)); }); ui.done();
  }
  draw(); const v = new THREE.Vector3();
  return { hits, group, draw, wait(n) { busy = n; draw(); }, tick(where, eye) { hits.forEach((m, i) => { m.visible = where === (i ? 'shop' : 'street') && m.getWorldPosition(v).distanceTo(eye) < 7; }); mat.color.setScalar(where === 'shop' ? .62 : { day: 1.1, evening: .75, night: .6 }[now()]); }, next: () => ORDER[(ORDER.indexOf(now()) + 1) % ORDER.length], name: (n) => TIMES[n].name };
}
