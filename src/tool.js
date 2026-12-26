import * as THREE from 'three';
import { stage, kept, sky, rendering } from './stage.js';
import { shapes, averageOf } from './build.js';
import { squash, pack } from './squash.js';
import { W } from './kit.js';
import { fire } from './fire.js';
import { rain } from './rain.js';
// For the tools only: builds the place from its drawings, works out the light (?bake), and packs both for the app (tools/pack.py)
const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d), renderer = rendering(document.getElementById('view'), { keepDrawing: true });
const t0 = performance.now(), k = await shapes(num('density', 45)), air = await sky(); console.log(`shapes ${((performance.now() - t0) / 1000).toFixed(1)} s, sheet ${k.H} high, ${[...k.groups.values()].reduce((a, g) => a + g.idx.length / 3, 0)} triangles, ${k.groups.size} meshes`);
let light = null; if (q.has('bake')) { const { bake } = await import('./bake.js'); light = await bake(renderer, k, averageOf, air, { lampRays: num('lamps', 32), rays: (q.get('rays') || '48,64,96').split(',').map(Number) }); } else light = await kept('light/light.gz').catch((e) => { console.log(String(e)); return null; });
if (!light || light.H !== k.H) { console.log(`no light that fits (${light?.H} for ${k.H})`); const n = W * k.H * 4; light = { H: k.H, light: new Uint8ClampedArray(n).fill(165), aim: new Uint8ClampedArray(n).fill(128) }; }
const s = await stage(renderer, squash(k, light), light, air, { cut: false }), cam = new THREE.PerspectiveCamera(65, 1, .03, 220);
const flames = fire(), wet = rain(); s.scene.add(flames.group, wet.group);
const base64 = (b) => new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(b); });
window.app = { ...s, THREE, cam, light, k, async packed(send) { const b = await new Response(pack(k, light).stream().pipeThrough(new CompressionStream('gzip'))).blob(); for (let i = 0; i < b.size; i += 6e6) await send(await base64(b.slice(i, i + 6e6))); return { rows: k.dotRow, size: b.size }; },
  draw(p, to, { fov = 65, w = innerWidth, h = innerHeight, expose = 1.45, zones } = {}) { s.renderer.setPixelRatio(1); s.renderer.setSize(w, h, false); cam.fov = fov; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(...p); cam.lookAt(...to); s.common.expose.value = expose; s.show(zones); flames.group.visible = wet.group.visible = zones.includes('shop'); s.renderer.info.reset(); s.renderer.render(s.scene, cam); return { calls: s.renderer.info.render.calls, tris: s.renderer.info.render.triangles }; } };
document.body.dataset.ready = 1;
