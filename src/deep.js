import * as THREE from 'three';
import { meshes, unpack } from './meshes.js';
import { kept } from './stage.js';
import { probe, probing } from './probe.js';
import { splitGently } from './split.js';
import { tank } from './sea/tank.js';
import { picture } from './mats.js';
import { DEEP_ZONES, DEEP } from './plan.js';
import { W } from './kit.js';

// The room under the hidden one, with the sea behind its glass. It is a place of its own, with its own light, that never changes with the hour, and it is only fetched once somebody is near it.
export const PART = 1.02; // how far each paper screen runs aside
export async function under(renderer, scene, common, got, { rest = async () => {}, turn = rest } = {}) { // got: { list, light }, from the tools; the app fetches it. rest, turn: there is a lot to make, while somebody is looking round the room above (src/gently.js)
  const p = got || await (async () => { const [p, light] = await Promise.all([unpack('shapes/deep.gz'), kept('light/deep.gz', rest)]); if (light.H !== p.H) throw new Error('That light does not fit'); return { ...p, light }; })();
  const T = (a) => { const t = new THREE.DataTexture(new Uint8Array(a.buffer), W, p.light.H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const tide = { value: 0 }, breath = { value: 0 }, ajar = { value: 1 }, expose = { value: 1.75 }, { group, zones } = await meshes(p.list, T(p.light.light), T(p.light.aim), null, DEEP_ZONES, { raw: common.raw, expose, tide, breath, ajar }, rest), sea = await tank(common.raw, await Promise.all([picture('assets/tex/asphalt_02_Diffuse.jpg', true), picture('assets/tex/asphalt_02_nor_gl.jpg')]), rest); if (!got) await splitGently(group, rest); group.add(sea.group); group.visible = !!got; scene.add(group); tide.value = sea.time.value;
  const of = (z) => group.children.filter((m) => m.userData.zone === z), doors = of('deepScreen').map((m) => { m.matrixAutoUpdate = false; return m; }), chair = of('deepSeat'), dim = new THREE.Vector3(1, 1, 1);
  for (const m of chair) { m.matrixAutoUpdate = false; m.material.uniforms.dusk = { value: dim }; }
  // The two screens are one shape, so each corner knows which way it goes: the left ones left, the right ones right
  for (const m of doors) { m.material.uniforms.part = { value: 0 }; m.material.vertexShader = `uniform float part;\n${m.material.vertexShader.replace('vec4(position, 1.)', `vec4(position + vec3(position.x < ${DEEP.x.toFixed(2)} ? -part : part, 0., 0.), 1.)`)}`; m.frustumCulled = false; }
  const seen = [renderer, scene, DEEP_ZONES.deep.eye, zones.deep.env, common], alone = (f) => { // f, with nothing in the picture but this room, and its screens open
    const was = renderer.xr.enabled, off = scene.children.filter((o) => o !== group && o.visible), shown = group.visible, k = me.open; renderer.xr.enabled = false; for (const o of off) o.visible = false; group.visible = true; me.part(1); try { return f(); } finally { me.part(k); group.visible = shown; for (const o of off) o.visible = true; renderer.xr.enabled = was; }
  };
  const me = { group, sea, zones, solid: p.solid, free: p.free, ready: false, open: 0, chairDown: true,
    part(k) { me.open = k; ajar.value = .12 + .88 * k; for (const m of doors) m.material.uniforms.part.value = PART * k; },
    seat(y, k) { for (const m of chair) { m.matrix.makeTranslation(0, y, 0); m.matrixWorldNeedsUpdate = true; } dim.setScalar(k); }, // y: how far above the floor. k: how well it is lit
    look() { for (let i = 0; i < 2; i++) { const old = zones.deep.env.value; alone(() => probe(...seen)); if (i) old.renderTarget?.dispose(); } me.ready = true; },
    // Makes the graphics chip ready for all of it, one thing at a time: its shader, its pictures and its corners, by drawing it on a scrap of a picture; and then what shiny things here reflect. Left to the first picture of the room, all of that is one long freeze
    async warm() {
      const cam = new THREE.PerspectiveCamera(60, 1, .04, 60), scraps = [new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), new THREE.WebGLRenderTarget(4, 4, { samples: 4 })]; /* one like what the reflections are drawn on, and one like what you see */ cam.position.set(...DEEP_ZONES.deep.eye); cam.updateMatrixWorld(true); group.updateMatrixWorld(true);
      for (const m of [...group.children, ...sea.group.children]) if (m !== sea.group) { await renderer.compileAsync(m, cam, scene).catch(() => {}); await turn(); const all = [m, ...m.children], culled = all.map((o) => o.frustumCulled), xr = renderer.xr.enabled; for (const o of all) o.frustumCulled = false; renderer.xr.enabled = false; const ask = renderer.debug.checkShaderErrors; renderer.debug.checkShaderErrors = false; /* asking takes longer than drawing */ for (const s of scraps) { renderer.setRenderTarget(s); renderer.render(m, cam); } renderer.setRenderTarget(null); renderer.xr.enabled = xr; renderer.debug.checkShaderErrors = ask; all.forEach((o, i) => { o.frustumCulled = culled[i]; }); await turn(); }
      for (const s of scraps) s.dispose(); for (let i = 0; i < 2; i++) { const old = zones.deep.env.value, it = probing(...seen); while (!alone(() => it.next()).done) await turn(); if (i) old.renderTarget?.dispose(); } me.ready = true;
    },
    // ---- the bowl, and the light that breathes with you after it: in for five and a half seconds, and out for as long
    calm: 0, on: false, at: 0, ring() { me.on = !me.on; if (me.on) me.at = 0; return me.on; }, get resting() { return !me.on && me.calm < .002; },
    tick(dt, still) { if (!still) sea.tick(dt); tide.value = sea.time.value; me.at += dt; me.calm += ((me.on ? 1 : 0) - me.calm) * Math.min(1, dt * .8); breath.value = me.calm * -Math.cos(me.at * Math.PI / 5.5); zones.deep.glows.value = 1 + .45 * breath.value; } };
  me.part(0); return me;
}
