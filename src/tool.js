import * as THREE from 'three';
import { stage, kept, lone, rendering } from './stage.js';
import { sky } from './sky.js';
import { TIMES, FIRST, OUTSIDE, DOWN } from './times.js';
import { shapes, averageOf } from './build.js';
import { squash, pack } from './squash.js';
import { W } from './kit.js';
import { fire } from './fire.js';
import { HEARTHS } from './plan.js';
// For the tools only: builds the place from its drawings, works out the light (?bake), and packs both for the app (tools/pack.py)
const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d), renderer = rendering(document.getElementById('view'), { keepDrawing: true });
const t0 = performance.now(), k = await shapes(num('density', 45)), time = q.get('time') || FIRST, air = await sky(renderer, time); console.log(`shapes ${((performance.now() - t0) / 1000).toFixed(1)} s, sheet ${k.H} high, ${[...k.groups.values()].reduce((a, g) => a + g.idx.length / 3, 0)} triangles, ${k.groups.size} meshes`);
let light = null; if (q.has('bake')) { const { bake } = await import('./bake.js'), how = { time, lampRays: num('lamps', 32), rays: (q.get('rays') || '48,64,96').split(',').map(Number) }; light = await bake(renderer, k, averageOf, air, { ...how, base: time === FIRST || q.has('alone') ? null : await kept(`light/${FIRST}.gz`) }); if (time === FIRST) light.own = await bake(renderer, k, averageOf, air, { ...how, own: true }); } else light = await kept(`light/${time}.gz`).catch((e) => { console.log(String(e)); return null; }); if (light && !light.own) light.own = await lone().catch(() => null); if (light?.own && light.own.H !== k.H) light.own = null;
if (!light || light.H !== k.H) { console.log(`no light that fits (${light?.H} for ${k.H})`); const n = W * k.H * 4; light = { H: k.H, light: new Uint8ClampedArray(n).fill(165), aim: new Uint8ClampedArray(n).fill(128) }; }
const s = await stage(renderer, squash(k, light), light, air, { cut: false, first: time }), cam = new THREE.PerspectiveCamera(65, 1, .03, 220);
const flames = fire(...HEARTHS.shop), flames2 = fire(...HEARTHS.den); s.scene.add(flames.group, flames2.group);
const base64 = (b) => new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(b); });
window.app = { ...s, THREE, cam, light, k, flames, async packed(send) { const b = await new Response(pack(k, light).stream().pipeThrough(new CompressionStream('gzip'))).blob(); for (let i = 0; i < b.size; i += 6e6) await send(await base64(b.slice(i, i + 6e6))); return { rows: k.dotRow, size: b.size }; },
  rows: () => k.charts.reduce((a, c) => (c.zone === 'bar' ? Math.max(a, c.y + c.h) : a), 0),
  corners() { const list = squash(k, { ...light, rows: k.dotRow }).filter((g) => g.lit && OUTSIDE.includes(g.zone)), out = new Uint8Array(list.reduce((n, g) => n + g.lit.length / 4 * 6, 0)); let o = 0; for (const g of list) for (const a of [g.lit, g.aim]) for (let i = 0; i < a.length; i += 4) { out[o++] = a[i]; out[o++] = a[i + 1]; out[o++] = a[i + 2]; } return base64(new Blob([out])); },
  draw(p, to, { fov = 65, w = innerWidth, h = innerHeight, expose = 1, zones, lamp = .34 } = {}) { s.common.ownOn.value = lamp; s.renderer.setPixelRatio(1); s.renderer.setSize(w, h, false); cam.fov = fov; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(...p); cam.lookAt(...to); s.common.expose.value = expose * (p[1] < -1 || p[2] < -13.3 ? DOWN : p[2] < 0 ? TIMES[time].in : TIMES[time].out); s.show(zones); s.common.awake.value = zones.includes('old') ? (zones.includes('front') ? .5 : 0) : 1; flames.group.visible = zones.includes('shop'); flames2.group.visible = zones.includes('den'); s.renderer.info.reset(); s.renderer.render(s.scene, cam); return { calls: s.renderer.info.render.calls, tris: s.renderer.info.render.triangles }; } };
document.body.dataset.ready = 1;
