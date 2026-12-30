import * as THREE from 'three';
import { GLASS } from './plan.js';

// The stained-glass lamp between the leather chairs in the bar. Point at it and press: low, bright, off. It comes up and goes down softly, stays the way you left it, and is the same for a friend.
// Its light was worked out by itself (own in src/bake.js), so all this does is say how much of it there is.
export const LEVELS = [0, .28, 1], SAID = ['off', 'low', 'bright'], KEY = 'meadows-lamp';
export function glassLamp(scene, common, { over }) {
  const hit = new THREE.Mesh(new THREE.BoxGeometry(.54, .68, .54), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(GLASS.at[0], GLASS.at[1] - .08, GLASS.at[2]); hit.userData = { kind: 'lamp', size: [.54, .68, .54] }; scene.add(hit); hit.updateMatrixWorld(true);
  let step = 1, turns = 0; try { const v = Number(localStorage.getItem(KEY) ?? 1); if (LEVELS[v] !== undefined) step = v; } catch { /* it starts low */ } common.ownOn.value = LEVELS[step];
  function set(n) { step = n; try { localStorage.setItem(KEY, n); } catch { /* it is that way until you leave */ } const from = common.ownOn.value, to = LEVELS[n], mine = ++turns; return over(450, (t) => { if (mine === turns) common.ownOn.value = from + (to - from) * t * t * (3 - 2 * t); }); }
  return { hit, set, next: () => set((step + 1) % LEVELS.length), get step() { return step; }, get says() { return SAID[step]; }, say(w) { const n = SAID.indexOf(w); if (n >= 0 && n !== step) set(n); } };
}
