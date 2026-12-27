import * as THREE from 'three';
import { panel, INK } from './panel.js';

// A small brass plate with a row of round buttons, one of them lit. at: the plates that show the same thing: { at, ry, tip, w, h }. A plate wider than it is high has its buttons side by side
export const sun = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45); g.lineTo(x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2); g.stroke(); } };
export function brass(group, at, { list, icon, lit, choose }) {
  const [{ w, h }] = at, across = w > h, W = across ? 260 * list.length : 260, H = W * h / w, ui = panel(W, H, across ? .8 : 1.5), mat = new THREE.MeshBasicMaterial({ map: ui.map }), D = (across ? W : H) / list.length;
  const plates = at.map(({ at, ry, tip = 0 }) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), out = .0075; m.rotation.set(tip, ry, 0, 'YXZ'); m.position.set(0, 0, out).applyEuler(m.rotation); m.position.add(new THREE.Vector3(...at)); m.userData = { kind: 'panel', rows: ui.rows, size: [w, h] }; group.add(m); return m; });
  function draw() {
    const { g } = ui; ui.clear('#8a6a34'); const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, '#a98548'); f.addColorStop(.5, '#7d5e2c'); f.addColorStop(1, '#94723a'); g.fillStyle = f; g.fillRect(0, 0, W, H); g.strokeStyle = '#4b371a'; g.lineWidth = 3; g.strokeRect(9, 9, W - 18, H - 18);
    list.forEach((n, i) => { const c = D * (i + .5), [x, y] = across ? [c, H / 2] : [W / 2, c], on = lit() === n; g.fillStyle = '#4b371a'; g.beginPath(); g.arc(x, y, 92, 0, 7); g.fill(); g.fillStyle = on ? INK.gold : INK.deep; g.beginPath(); g.arc(x, y, 86, 0, 7); g.fill(); g.fillStyle = g.strokeStyle = on ? INK.deep : INK.gold; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; icon[n](g, x, y); if (across) ui.zone(D * i + 6, 12, D - 12, H - 24, () => choose(n)); else ui.zone(12, D * i + 6, W - 24, D - 12, () => choose(n)); }); ui.done();
  }
  return { draw, mat, plates };
}
