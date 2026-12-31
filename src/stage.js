import * as THREE from 'three';
import { meshes, unpack, unzip, W } from './meshes.js';
import { ZONES } from './plan.js';
import { probe } from './probe.js';
import { split } from './split.js';
import { sky } from './sky.js';
import { TIMES, ORDER, FIRST, OUTSIDE } from './times.js';
import { GROUPS } from './kit.js';
import { LIGHTS, ROOMS, mix } from './lights.js';
import { picture } from './mats.js';

// The light on everything, worked out ahead of time: how much, and where most of it comes from. Row for row, three numbers a dot
export async function kept(url, rest) { // rest: only when there is something to look at meanwhile (src/gently.js)
  const buf = new Uint8Array(await unzip(url)), H = new DataView(buf.buffer).getUint32(0, true), n = W * H * 3;
  const open = async (o) => { const a = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { if (rest && !(i & 32767)) await rest(); for (let k = 0; k < 3; k++) a[i * 4 + k] = buf[4 + o + i * 3 + k]; a[i * 4 + 3] = 255; } return a; }; return { H, light: await open(0), aim: await open(n), whole: { l: buf.subarray(4, 4 + n), a: buf.subarray(4 + n, 4 + 2 * n), s: 3 }, rest: buf.subarray(4 + 2 * n) }; // rest: the light on the corners of small things, where it differs from what the shapes came with
}
// What the lamp by the leather chairs adds in the bar: only how much, and only the rows the bar is on
export async function lone() { const buf = new Uint8Array(await unzip('light/lamp.gz')), H = new DataView(buf.buffer).getUint32(0, true), a = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) a[i * 4 + k] = buf[4 + i * 3 + k]; a[i * 4 + 3] = 255; } return { H, light: a }; }
// The rooms with only their small lamps on: the rows they are on, and then their corners. which: 'bar', or a time of day for the shop and the hidden room
export async function few(which) { const buf = new Uint8Array(await unzip(`light/${which}-few.gz`)), D = new DataView(buf.buffer), from = D.getUint32(0, true) * W, n = D.getUint32(4, true) * W * 3; return { l: buf.subarray(8, 8 + n), a: buf.subarray(8 + n, 8 + 2 * n), s: 3, from, corners: buf.subarray(8 + 2 * n) }; }
const FEW = { bar: ['bar'], hour: ['den', 'shop'] }; // which parts lie in which of those files
export function rendering(canvas, { keepDrawing = false } = {}) { const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: keepDrawing }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x060403, 1); return r; }
export async function stage(renderer, list, light, air, { cut = true, first = FIRST, rows, fetchFew = few, lights = {} } = {}) {
  const T = (a, H = light.H) => { const t = new THREE.DataTexture(new Uint8Array(a.buffer), W, H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, sheet = T(light.light), aimed = T(light.aim); let whole = light.whole || { l: light.light.slice(), a: light.aim.slice(), s: 4 }; const alone = light.own && { sheet: T(light.own.light, light.own.H), rows: light.H / light.own.H };
  const scene = new THREE.Scene(), { group, zones, common } = await meshes(list, sheet, aimed, alone); scene.add(group); const s = air.mesh(common); group.add(s); if (cut) split(group);
  const show = (which) => { for (const m of group.children) m.visible = which.includes(m.userData.zone); };
  // What shiny things reflect, seen from the middle of each room. which: the rooms to look at again
  const look = (which) => { const was = renderer.xr.enabled, stirred = common.awake.value, off = scene.children.filter((o) => o !== group && o.visible); renderer.xr.enabled = false; common.awake.value = 1; for (const o of off) o.visible = false; group.traverse((o) => { if (o.userData.piece) o.visible = true; }); for (let round = 0; round < 2; round++) for (const n of which) { show(n === 'den' ? ['den', 'denSeat', 'denShut'] : n === 'bar' || n === 'stairs' ? ['bar', 'stairs', 'doorOpen', 'denShut'] : ['street', 'front', 'entryShut', 'shop', 'doorShut']); const old = zones[n].env.value; probe(renderer, scene, ZONES[n].eye, zones[n].env, common); if (zones[n].made) old.renderTarget?.dispose(); zones[n].made = true; } for (const o of off) o.visible = true; renderer.xr.enabled = was; common.awake.value = stirred; };
  // ---- the time of day. bring() fetches its light, and gives back what puts it in place: quick, but a moment's work, so do it while the eyes are shut
  const tiny = group.children.filter((m) => m.geometry.attributes.lit), small = tiny.filter((m) => OUTSIDE.includes(m.userData.zone)), copy = (m) => ['lit', 'aim'].map((n) => m.geometry.attributes[n].array.slice()), asMade = new Map(tiny.map((m) => [m, copy(m)])), now = new Map(asMade); let time = first; const chosen = { shop: 'warm', bar: 'warm', ...lights };
  const dress = () => { const T = TIMES[time]; zones.street.fog.value.set(...T.fog); zones.street.haze.value = T.haze; zones.street.glows.value = T.lamps; common.view.value = views[time] || common.view.value; };
  const views = {}, view = async (name) => { views[name] ||= await picture(`assets/view/${name}.jpg`, true); };
  const corners = (rest) => { let o = 0; for (const m of small) { if (!rest?.length) { now.set(m, asMade.get(m)); continue; } const q = copy(m); for (const a of q) for (let i = 0; i < a.length; i += 4, o += 3) { a[i] = rest[o]; a[i + 1] = rest[o + 1]; a[i + 2] = rest[o + 2]; } now.set(m, q); } };
  // ---- which lamps are on in a room (src/lights.js). `fews`: its light with only the small ones, fetched the first time it is needed
  const asked = {}, fews = {}, fetched = async (name) => { const f = await fetchFew(name); let o = 0; const zoned = FEW[name === 'bar' ? 'bar' : 'hour'].flatMap((g) => GROUPS[g]); f.at = new Map(tiny.filter((m) => zoned.includes(m.userData.zone)).map((m) => { const n = m.geometry.attributes.lit.count * 3, at = o; o += n * 2; return [m, { l: f.corners.subarray(at, at + n), a: f.corners.subarray(at + n, at + n * 2), s: 3 }]; })); fews[name] = f; };
  const need = (room, which, name) => (which === 'warm' ? null : Promise.all([name, ...(room === 'bar' ? ['bar'] : [])].map((n) => (asked[n] ||= fetched(n).catch((e) => { delete asked[n]; throw e; })))));
  function mixed(room, fresh = false) { const which = chosen[room]; // fresh: the big sheet has just been filled with all the lamps on
    for (const g of ROOMS[room]) { const f = which === 'warm' ? null : fews[g === 'bar' ? 'bar' : time]; if (rows && !(fresh && which === 'warm')) mix(which, whole, f, sheet.image.data, aimed.image.data, rows[g][0] * W, (rows[g][1] - rows[g][0]) * W);
      for (const m of tiny) { if (!GROUPS[g].includes(m.userData.zone)) continue; const { lit, aim } = m.geometry.attributes, [l, a] = now.get(m); mix(which, { l, a, s: 4 }, f?.at.get(m), lit.array, aim.array, 0, lit.count); lit.needsUpdate = aim.needsUpdate = true; } }
    for (const n of room === 'shop' ? ['shop'] : ['bar', 'stairs', 'den']) { zones[n].mains.value.set(...LIGHTS[which].on); zones[n].lift.value.set(...LIGHTS[which].lift || [0, 0, 0]); zones[n].dusk.value.set(...LIGHTS[which].dusk || [1, 1, 1]); } }
  const LOOK = { shop: ['street', 'shop'], bar: ['bar', 'stairs', 'den'] };
  async function choose(room, which) { await need(room, which, time); return () => { chosen[room] = which; mixed(room); sheet.needsUpdate = aimed.needsUpdate = true; look(LOOK[room]); }; }
  async function bring(name) { const [l] = await Promise.all([kept(`light/${name}.gz`), air.load(name), view(name), need('shop', chosen.shop, name), need('bar', chosen.bar, name)]); if (l.H !== light.H) throw new Error('That light does not fit'); return () => { time = name; whole = l.whole; for (const [t, a] of [[sheet, l.light], [aimed, l.aim]]) { t.image.data.set(a); t.needsUpdate = true; } corners(l.rest); outside(); for (const r in chosen) mixed(r, true); for (const n of ORDER) if (n !== time) { delete asked[n]; delete fews[n]; } air.set(name); dress(); look(['street', 'shop', 'den']); }; }
  const outside = () => { for (const m of small) if (GROUPS.out.includes(m.userData.zone)) { const { lit, aim } = m.geometry.attributes, [l, a] = now.get(m); lit.array.set(l); aim.array.set(a); lit.needsUpdate = aim.needsUpdate = true; } };
  await Promise.all([view(first), ...Object.entries(chosen).map(([r, c]) => need(r, c, first))]); dress(); if (light.rest?.length) { corners(light.rest); outside(); } for (const r in chosen) if (chosen[r] !== 'warm' || light.rest?.length) mixed(r, true); look(Object.keys(ZONES).filter((n) => !ZONES[n].as));
  return { renderer, scene, group, zones, common, show, bring, light: choose, chosen, rows, time: () => time };
}
export async function openPlace(renderer, first = FIRST, lights) { // what a visitor gets: everything ready made
  const [p, light, air, own] = await Promise.all([unpack('shapes/shapes.gz'), kept(`light/${first}.gz`), sky(renderer, first), lone()]); light.own = own; if (light?.H !== p.H) throw new Error(`The light (${light?.H}) doesn't fit the shapes (${p.H})`); const s = await stage(renderer, p.list, light, air, { first, rows: p.rows, lights }); return { ...s, solid: p.solid, free: p.free };
}
