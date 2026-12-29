import * as THREE from 'three';
// Pointing, and a thumbs up. A controller feels where your fingers rest: close your hand on the grip, and a finger lifted off the trigger points; leave that one and lift your thumb instead, and it is a thumbs up. Bare hands just do it.
export const SIGNS = { point: 2, up: 3 }, signOf = (n) => (n === 2 ? 'point' : n === 3 ? 'up' : null); // as numbers, for a friend to see: 0 is an open hand and 1 a closed one
const HELD = 90, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); // HELD: how long, in ms, before it counts, so that a hand that is only closing doesn't point on its way
export function felt(buttons) { if (!buttons?.[1]?.pressed) return null; const on = (i) => !!buttons[i] && (buttons[i].touched || buttons[i].pressed); return !on(0) ? 'point' : [3, 4, 5, 6].some(on) ? null : 'up'; }
export function shaped(at) { // at(name): where that joint is, or null. How far each finger reaches from the wrist, next to where it starts
  const w = at('wrist'); if (!w) return null; a.copy(w); const long = {}; for (const f of ['index', 'middle', 'ring', 'pinky']) { const p = at(`${f}-finger-phalanx-proximal`); if (!p) return null; b.copy(p); const t = at(`${f}-finger-tip`); if (!t) return null; long[f] = c.copy(t).distanceTo(a) / Math.max(.01, b.distanceTo(a)); }
  if (Math.max(long.middle, long.ring, long.pinky) > 1.4) return null; if (long.index > 1.6) return 'point'; if (long.index > 1.4) return null;
  const t = at('thumb-tip'); if (!t) return null; b.copy(t); const k = at('index-finger-phalanx-proximal'); if (!k) return null; c.copy(k); const far = b.distanceTo(c), size = c.distanceTo(a); return far / size > .72 ? 'up' : null; // a thumb folded over the fingers stays close to the first knuckle
}
export function signs(xr) { // xr: three's
  const v = new THREE.Vector3(); return (h, busy) => { // busy: this hand holds something, or is asleep
    let s = null; if (!busy && h.src) { const hand = h.src.hand; if (hand) { const f = xr.getFrame(), space = xr.getReferenceSpace(); if (f?.getJointPose && space) s = shaped((n) => { const j = hand.get(n), p = j && f.getJointPose(j, space); return p ? v.copy(p.transform.position) : null; }); } else s = felt(h.src.gamepad?.buttons); }
    const t = performance.now(); if (s !== h.meant) { h.meant = s; h.since = t; } if (!s) h.sign = null; else if (t - h.since >= HELD) h.sign = s; return h.sign ||= null; };
}
