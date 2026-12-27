import * as THREE from 'three';
import { meshes, unpack } from './meshes.js';
import { kept } from './stage.js';
import { probe } from './probe.js';
import { split } from './split.js';
import { tank } from './sea/tank.js';
import { picture } from './mats.js';
import { DEEP_ZONES, DEEP } from './plan.js';
import { W } from './kit.js';

// The room under the hidden one, with the sea behind its glass. It is a place of its own, with its own light, that never changes with the hour, and it is only fetched once somebody is near it.
export const PART = 1.02; // how far each paper screen runs aside
export async function under(renderer, scene, common, got, cut = true) { // got: { list, light }, from the tools; the app fetches it
  const p = got || await (async () => { const [p, light] = await Promise.all([unpack('shapes/deep.gz'), kept('light/deep.gz')]); if (light.H !== p.H) throw new Error('That light does not fit'); return { ...p, light }; })();
  const T = (a) => { const t = new THREE.DataTexture(new Uint8Array(a.buffer), W, p.light.H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const tide = { value: 0 }, breath = { value: 0 }, ajar = { value: 1 }, expose = { value: 1.75 }, { group, zones } = await meshes(p.list, T(p.light.light), T(p.light.aim), null, DEEP_ZONES, { raw: common.raw, expose, tide, breath, ajar }), sea = tank(common.raw, await Promise.all([picture('assets/tex/asphalt_02_Diffuse.jpg', true), picture('assets/tex/asphalt_02_nor_gl.jpg')])); if (cut) split(group); group.add(sea.group); scene.add(group); tide.value = sea.time.value;
  const of = (z) => group.children.filter((m) => m.userData.zone === z), doors = of('deepScreen').map((m) => { m.matrixAutoUpdate = false; return m; }), chair = of('deepSeat'), dim = new THREE.Vector3(1, 1, 1);
  for (const m of chair) { m.matrixAutoUpdate = false; m.material.uniforms.dusk = { value: dim }; }
  // The two screens are one shape, so each corner knows which way it goes: the left ones left, the right ones right
  for (const m of doors) { m.material.uniforms.part = { value: 0 }; m.material.vertexShader = `uniform float part;\n${m.material.vertexShader.replace('vec4(position, 1.)', `vec4(position + vec3(position.x < ${DEEP.x.toFixed(2)} ? -part : part, 0., 0.), 1.)`)}`; m.frustumCulled = false; }
  const me = { group, sea, zones, solid: p.solid, free: p.free, ready: false, open: 0, chairDown: true,
    part(k) { me.open = k; ajar.value = .12 + .88 * k; for (const m of doors) m.material.uniforms.part.value = PART * k; },
    seat(y, k) { for (const m of chair) { m.matrix.makeTranslation(0, y, 0); m.matrixWorldNeedsUpdate = true; } dim.setScalar(k); }, // y: how far above the floor. k: how well it is lit
    look() { const was = renderer.xr.enabled, off = scene.children.filter((o) => o !== group && o.visible), shown = group.visible, k = me.open; renderer.xr.enabled = false; for (const o of off) o.visible = false; group.visible = true; me.part(1); for (let i = 0; i < 2; i++) { const old = zones.deep.env.value; probe(renderer, scene, DEEP_ZONES.deep.eye, zones.deep.env, common); if (i) old.renderTarget?.dispose(); } me.part(k); group.visible = shown; for (const o of off) o.visible = true; renderer.xr.enabled = was; me.ready = true; },
    // ---- the bowl, and the light that breathes with you after it: in for five and a half seconds, and out for as long
    calm: 0, on: false, at: 0, ring() { me.on = !me.on; if (me.on) me.at = 0; return me.on; }, get resting() { return !me.on && me.calm < .002; },
    tick(dt, still) { if (!still) sea.tick(dt); tide.value = sea.time.value; me.at += dt; me.calm += ((me.on ? 1 : 0) - me.calm) * Math.min(1, dt * .8); breath.value = me.calm * -Math.cos(me.at * Math.PI / 5.5); zones.deep.glows.value = 1 + .45 * breath.value; } };
  me.part(0); return me;
}
