import * as THREE from 'three';
import { brass } from './brass.js';
import { SWITCHES } from './plan.js';
import { CHOICES, LIGHTS, roomOf } from './lights.js';

// The brass plates that set the lamps of a room: a bulb for bright, a shade for warm, a flame for candlelight. chosen: { shop, bar }, which light each has
const icon = {
  bright: (g, x, y) => { g.beginPath(); g.arc(x, y - 6, 27, 2.25, .89); g.lineTo(x + 12, y + 32); g.lineTo(x - 12, y + 32); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x - 10, y + 44); g.lineTo(x + 10, y + 44); g.stroke(); for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * 42, y - 6 + Math.sin(a) * 42); g.lineTo(x + Math.cos(a) * 56, y - 6 + Math.sin(a) * 56); g.stroke(); } },
  warm: (g, x, y) => { g.beginPath(); g.moveTo(x - 20, y - 42); g.lineTo(x + 20, y - 42); g.lineTo(x + 44, y + 6); g.lineTo(x - 44, y + 6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, y + 42); g.moveTo(x - 24, y + 44); g.lineTo(x + 24, y + 44); g.stroke(); },
  low: (g, x, y) => { g.beginPath(); g.moveTo(x, y - 56); g.bezierCurveTo(x + 32, y - 18, x + 20, y + 6, x, y + 6); g.bezierCurveTo(x - 20, y + 6, x - 32, y - 18, x, y - 56); g.fill(); g.fillRect(x - 15, y + 18, 30, 36); },
};
export function switches(scene, { choose, chosen }) {
  const group = new THREE.Group(), v = new THREE.Vector3(), busy = {}; scene.add(group);
  const sets = ['shop', 'bar', 'table'].map((id) => { const spots = SWITCHES.filter((s) => (s.w > s.h ? 'table' : s.room === 'den' ? 'bar' : s.room) === id), room = id === 'shop' ? 'shop' : 'bar'; return { room, spots, ...brass(group, spots, { list: CHOICES, icon, lit: () => busy[room] || chosen[room], choose: (n) => choose(room, n) }) }; }), draw = () => sets.forEach((s) => s.draw()); draw();
  return { hits: sets.flatMap((s) => s.plates), draw, wait(room, n) { busy[room] = n; draw(); }, tick(where, eye) { for (const { room, spots, plates, mat } of sets) { plates.forEach((m, i) => { m.visible = where === spots[i].room && m.getWorldPosition(v).distanceTo(eye) < (spots[i].w > spots[i].h ? 2.5 : 7); }); mat.color.setScalar({ bright: .8, warm: .6, low: .34 }[chosen[room]]); } }, next: (where) => { const r = roomOf(where); return r && [r, CHOICES[(CHOICES.indexOf(chosen[r]) + 1) % CHOICES.length]]; }, name: (n) => LIGHTS[n].name };
}
