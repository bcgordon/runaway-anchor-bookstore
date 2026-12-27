import * as THREE from 'three';
import { meshes, unpack, unzip, W } from './meshes.js';
import { ZONES } from './plan.js';
import { probe } from './probe.js';
import { split } from './split.js';
import { sky } from './sky.js';
import { TIMES, FIRST, OUTSIDE } from './times.js';

// The light on everything, worked out ahead of time: how much, and where most of it comes from. Row for row, three numbers a dot
export async function kept(url) {
  const buf = new Uint8Array(await unzip(url)), H = new DataView(buf.buffer).getUint32(0, true), n = W * H * 3;
  const open = (o) => { const a = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) a[i * 4 + k] = buf[4 + o + i * 3 + k]; a[i * 4 + 3] = 255; } return a; }; return { H, light: open(0), aim: open(n), rest: buf.subarray(4 + 2 * n) }; // rest: the light on the corners of small things, where it differs from what the shapes came with
}
// What the lamp by the leather chairs adds in the bar: only how much, and only the rows the bar is on
export async function lone() { const buf = new Uint8Array(await unzip('light/lamp.gz')), H = new DataView(buf.buffer).getUint32(0, true), a = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) a[i * 4 + k] = buf[4 + i * 3 + k]; a[i * 4 + 3] = 255; } return { H, light: a }; }
export function rendering(canvas, { keepDrawing = false } = {}) { const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: keepDrawing }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x05070a, 1); return r; }
export async function stage(renderer, list, light, air, { cut = true, first = FIRST } = {}) {
  const T = (a, H = light.H) => { const t = new THREE.DataTexture(new Uint8Array(a.buffer), W, H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, sheet = T(light.light), aimed = T(light.aim), alone = light.own && { sheet: T(light.own.light, light.own.H), rows: light.H / light.own.H };
  const scene = new THREE.Scene(), { group, zones, common } = await meshes(list, sheet, aimed, alone); scene.add(group); const s = air.mesh(common); group.add(s); if (cut) split(group);
  const show = (which) => { for (const m of group.children) m.visible = which.includes(m.userData.zone); };
  // What shiny things reflect, seen from the middle of each room. which: the rooms to look at again
  const look = (which) => { const was = renderer.xr.enabled, stirred = common.awake.value, off = scene.children.filter((o) => o !== group && o.visible); renderer.xr.enabled = false; common.awake.value = 1; for (const o of off) o.visible = false; group.traverse((o) => { if (o.userData.piece) o.visible = true; }); for (let round = 0; round < 2; round++) for (const n of which) { show(n === 'den' ? ['den', 'denShut'] : n === 'bar' || n === 'stairs' ? ['bar', 'stairs', 'doorOpen', 'denShut'] : ['street', 'front', 'shop', 'doorShut']); const old = zones[n].env.value; probe(renderer, scene, ZONES[n].eye, zones[n].env, common); if (zones[n].made) old.renderTarget?.dispose(); zones[n].made = true; } for (const o of off) o.visible = true; renderer.xr.enabled = was; common.awake.value = stirred; };
  // ---- the time of day. bring() fetches its light, and gives back what puts it in place: quick, but a moment's work, so do it while the eyes are shut
  const small = group.children.filter((m) => OUTSIDE.includes(m.userData.zone) && m.geometry.attributes.lit); let time = first, own = null;
  const dress = () => { const T = TIMES[time]; zones.street.fog.value.set(...T.fog); zones.street.haze.value = T.haze; zones.street.glows.value = T.lamps; };
  const corners = (rest) => { let o = 0; own ||= small.map((m) => ['lit', 'aim'].map((n) => m.geometry.attributes[n].array.slice())); small.forEach((m, j) => ['lit', 'aim'].forEach((n, q) => { const at = m.geometry.attributes[n]; if (rest.length) { for (let i = 0; i < at.count; i++, o += 3) { at.array[i * 4] = rest[o]; at.array[i * 4 + 1] = rest[o + 1]; at.array[i * 4 + 2] = rest[o + 2]; } } else at.array.set(own[j][q]); at.needsUpdate = true; })); };
  async function bring(name) { const [l] = await Promise.all([kept(`light/${name}.gz`), air.load(name)]); if (l.H !== light.H) throw new Error('That light does not fit'); return () => { time = name; for (const [t, a] of [[sheet, l.light], [aimed, l.aim]]) { t.image.data.set(a); t.needsUpdate = true; } corners(l.rest); air.set(name); dress(); look(['street', 'shop']); }; }
  dress(); if (light.rest?.length) corners(light.rest); look(Object.keys(ZONES).filter((n) => !ZONES[n].as));
  return { renderer, scene, group, zones, common, show, bring, time: () => time };
}
export async function openPlace(renderer, first = FIRST) { // what a visitor gets: everything ready made
  const [p, light, air, own] = await Promise.all([unpack('shapes/shapes.gz'), kept(`light/${first}.gz`), sky(renderer, first), lone()]); light.own = own; if (light?.H !== p.H) throw new Error(`The light (${light?.H}) doesn't fit the shapes (${p.H})`); const s = await stage(renderer, p.list, light, air, { first }); return { ...s, solid: p.solid, free: p.free };
}
