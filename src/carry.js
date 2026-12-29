import * as THREE from 'three';
import { shadow } from './drink.js';

// Things you can pick up, in a headset: what you order (src/drink.js), and what lies about (src/loose.js). Reach for one, or point at it, and hold the trigger or the grip; let go to put it down on whatever is underneath.
// One thing: { g, zone, home, how, hold, r, wide, tall, d, id }. home: where it goes back to, if it was always here. d: which drink it is, if it was ordered. how: the way it is held
// far: which hand of a friend's it is in, 0 for the left one, or null. theirs: they touched it last, so it is their side that puts it back
const REACH = .13, DROP = .45, KEEP = 8, FLOOR = 3, AWAY = 45; // REACH: how near a hand has to be to take something without pointing. DROP: how far down still counts as putting it on a table. KEEP: how many drinks may stand about before the oldest is cleared. FLOOR, AWAY: how long something stays on the floor, or away from its own place, in seconds
export const FIST = { cup: [-.038, -.031], stem: [-.014, -.018] }; // the middle of what a right hand holds, across from its back and towards its fingers, for something 8 cm wide, and for something thin
const UP = new THREE.Vector3(0, 1, 0), STAND = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2); // up, along the thumb
const EASY = Math.PI / 4, W = new THREE.Quaternion(), U = new THREE.Vector3(), A = new THREE.Quaternion(), B = new THREE.Quaternion(); // EASY: how far a hand may tip a glass before the glass tips too
const turnTo = (i) => STAND.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, i ? Math.PI * .84 : .5));
// Where a thing sits in a hand, 0 for the left one: measured from the middle of the fist
export function grip(t, side, page = false) { // page: held before you, by somebody who has no hands there
  const s = side ? 1 : -1, k = Math.min(1, Math.max(0, (t.r - .008) / .033)), [a, b] = FIST.stem, [c, d] = FIST.cup, x = a + (c - a) * k, y = b + (d - b) * k; t.keel = null; if (page) { t.keel = { c: new THREE.Vector3(), q: new THREE.Quaternion() }; if (t.how === 'stick') { t.keel = null; t.g.quaternion.setFromUnitVectors(t.along, new THREE.Vector3(-.3, .5, -.6).normalize()); t.g.position.set(0, 0, 0); } else upright(t); return; } if (t.how === 'stick') { t.g.quaternion.setFromUnitVectors(t.along, new THREE.Vector3(0, -.35, -1).normalize()); t.g.position.set(s * x, y, 0).sub(new THREE.Vector3(0, t.tall / 2, 0).applyQuaternion(t.g.quaternion)).add(new THREE.Vector3(0, -.12, -.35).normalize().multiplyScalar(t.long * .28)); return; }
  t.g.quaternion.copy(turnTo(side)); t.g.position.set(s * x, y, t.hold); if (t.how === 'keep') { t.g.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2 + .75, 0, 0)); t.g.position.set(s * -.05, -.05, -.03); return; } t.keel = { c: new THREE.Vector3(s * x, y, 0), q: t.g.quaternion.clone() }; upright(t);
}
// A glass in a hand stays level, as far as a wrist would see to that
export function upright(t) {
  if (!t.keel || !t.g.parent) return; const { c, q } = t.keel; t.g.parent.getWorldQuaternion(W); A.copy(W).multiply(q); U.copy(UP).applyQuaternion(A); const far = U.angleTo(UP); if (far > 1e-4) A.premultiply(B.setFromUnitVectors(U, UP).slerp(NONE, 1 - Math.min(1, EASY / far))); t.g.quaternion.copy(W.invert()).multiply(A); t.g.position.copy(c).sub(U.set(0, t.hold, 0).applyQuaternion(t.g.quaternion));
}
const NONE = new THREE.Quaternion();
export function carry({ scene, groups, here, zoneOf, told = () => {}, clink = () => {}, inHand, palm }) {
  const things = [], hands = new Map(), v = new THREE.Vector3(), w = new THREE.Vector3(), fwd = new THREE.Vector3(), root = new THREE.Group(); root.name = 'things'; scene.add(root);
  function add(t) { // t: { g, r, wide, tall, hold, how } and where it stands
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(t.wide + .022, t.wide + .022, t.tall + .03, 10).translate(0, t.tall / 2, 0), new THREE.MeshBasicMaterial({ visible: false })); hit.userData = { kind: 'take', thing: t }; t.hit = hit; t.g.add(hit); if (t.pour) { t.dark = shadow(); t.g.add(t.dark); } Object.assign(t, { far: null, theirs: false, idle: 0, moved: false, to: null, n: 0 }); root.add(t.g); t.g.updateMatrixWorld(true); t.zone = zoneOf(t.g.getWorldPosition(v)); things.push(t); return t;
  }
  const held = (t) => t.far !== null || [...hands.values()].includes(t), letGo = (t) => { for (const [h, x] of hands) if (x === t) hands.delete(h); };
  function remove(t, quiet) { if (!quiet) told(t, 'gone'); letGo(t); t.g.removeFromParent(); t.pour?.dispose(); t.hit.geometry.dispose(); const i = things.indexOf(t); if (i >= 0) things.splice(i, 1); }
  function goHome(t, quiet) { if (!t.home) { remove(t, quiet); return; } const news = t.moved; letGo(t); t.far = null; t.theirs = t.moved = false; t.idle = 0; t.to = null; root.add(t.g); t.g.position.copy(t.home.p); t.g.rotation.set(0, 0, 0); t.g.updateMatrixWorld(true); t.zone = t.home.zone; if (news && !quiet) told(t, 'home'); }
  function lift(t) { t.cut?.(); letGo(t); t.to = null; t.moved = true; t.idle = 0; if (t.dark) t.dark.visible = false; }
  function take(t, hand) { if (hands.has(hand)) return false; lift(t); t.far = null; t.theirs = false; hands.set(hand, t); inHand(hand, t); told(t, 'hold', hand); return true; }
  // ---- what is under a point. gather(): the flat faces round about; the highest one there that is not above `top`
  const ray = new THREE.Box3(), box = new THREE.Box3(), LEAVE = /leaves|leaf|^green$|^lit|^signs$|petal|^moss$|curtain/;
  function gather(p, wide, top, low) {
    const near = [], x0 = p.x - wide, x1 = p.x + wide, z0 = p.z - wide, z1 = p.z + wide; ray.min.set(x0, low, z0); ray.max.set(x1, top, z1);
    for (const G of groups()) for (const m of G.children) { if (!m.visible || !m.geometry?.index || LEAVE.test(m.userData.mat || '')) continue; for (const c of m.children.length ? m.children : [m]) { const g = c.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (!box.copy(g.boundingBox).intersectsBox(ray)) continue; const I = g.index.array, P = g.attributes.position.array, from = g.drawRange.start, to = Math.min(I.length, from + g.drawRange.count);
      for (let i = from; i < to; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, k = I[i + 2] * 3; if (a === b) continue; const ax = P[a], bx = P[b], cx = P[k]; if ((ax < x0 && bx < x0 && cx < x0) || (ax > x1 && bx > x1 && cx > x1)) continue; const az = P[a + 2], bz = P[b + 2], cz = P[k + 2]; if ((az < z0 && bz < z0 && cz < z0) || (az > z1 && bz > z1 && cz > z1)) continue; const ay = P[a + 1], by = P[b + 1], cy = P[k + 1]; if (Math.min(ay, by, cy) > top || Math.max(ay, by, cy) < low) continue;
        const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az); if (ny <= 1e-10) continue; const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (ny * ny < .8 * (nx * nx + ny * ny + nz * nz)) continue; near.push(ax, az, ay, bx, bz, by, cx, cz, cy); } } }
    return (x, z) => { let y = -1e9; for (let i = 0; i < near.length; i += 9) { const ax = near[i], az = near[i + 1], bx = near[i + 3], bz = near[i + 4], cx = near[i + 6], cz = near[i + 7], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), s = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, t = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue; const q = s * near[i + 2] + t * near[i + 5] + (1 - s - t) * near[i + 8]; if (q > y && q <= top) y = q; } return y; };
  }
  function surface(p, r) { // try just beside it too, so letting go at a table's edge still finds the table
    const low = p.y - DROP, at = gather(p, .42, p.y + .1, low), y = at(p.x, p.z), firm = (x, z, y) => [0, 1, 2, 3].every((i) => Math.abs(at(x + Math.sin(i * Math.PI / 2) * r * .8, z + Math.cos(i * Math.PI / 2) * r * .8) - y) < .012); if (y > low && firm(p.x, p.z, y)) return { x: p.x, y, z: p.z };
    for (const d of [.05, .1, .15, .2, .25, .3]) for (let i = 0; i < 12; i++) { const x = p.x + Math.sin(i * Math.PI / 6) * d, z = p.z + Math.cos(i * Math.PI / 6) * d, q = at(x, z); if (q > low && firm(x, z, q)) return { x, y: q, z }; } return y > low ? { x: p.x, y, z: p.z } : null;
  }
  const clear = (x, y, z, r, but) => things.every((t) => t === but || t.g.parent !== root || Math.abs((t.to ?? t.g.position.y) - y) > .2 || Math.hypot(t.g.position.x - x, t.g.position.z - z) > t.wide + r + .012);
  // Room for something near p, at that height, or null. from: where the one who asked is, so that it stands on their side
  function room(p, r, from, far = .5) {
    const at = gather(p, far + .1, p.y + .04, p.y - .04), a = Math.atan2(from.x - p.x, from.z - p.z), list = []; for (const d of [.17, .23, .3, .38, .47]) for (const g of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1]) if (d <= far) list.push([d, g]); list.sort((q, k) => q[0] + Math.abs(q[1]) * .22 - k[0] - Math.abs(k[1]) * .22);
    for (const [d, g] of list) { const x = p.x + Math.sin(a + g) * d, z = p.z + Math.cos(a + g) * d; if (clear(x, p.y, z, r) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => Math.abs(at(x + i * (r + .012), z + j * (r + .012)) - p.y) < .008)) return new THREE.Vector3(x, at(x, z), z); } return null;
  }
  function drop(hand, on) { // on: put it there, wherever it was
    const t = hands.get(hand); if (!t) return null; hands.delete(hand); t.g.getWorldPosition(v); t.g.getWorldDirection(fwd); if (on) v.copy(on); root.add(t.g); const at = v.clone(), ry = Math.atan2(fwd.x, fwd.z), s = surface(at, t.r < .02 ? .03 : t.wide), y = s ? s.y : here.floorAt(at.x, at.y + .3, at.z), p = s || (([x, , z]) => ({ x, z }))(here.stand(at.x, at.y < -1 ? here.floorAt(at.x, at.y + .3, at.z) + .1 : 0, at.z) || [at.x, 0, at.z]);
    t.zone = zoneOf(at); t.g.rotation.set(0, ry, 0); t.g.position.set(p.x, Math.max(at.y, y), p.z); t.to = y; t.fall = 0; t.low = !s; t.idle = 0; if (t.dark) t.dark.visible = true; told(t, 'set'); return t;
  }
  // ---- what a friend does with one: it is in this hand of theirs, or they have let it go there: [x, y, z, how far it is turned]
  function lend(t, far) { lift(t); t.far = far; t.theirs = true; root.add(t.g); }
  function rest(t, [x, y, z, ry]) { const was = t.g.getWorldPosition(new THREE.Vector3()).y; lift(t); t.far = null; t.theirs = true; root.add(t.g); t.g.position.set(x, was > y && was < y + 1.8 ? was : y, z); t.g.rotation.set(0, ry, 0); t.to = y; t.fall = 0; t.low = y - here.floorAt(x, y + .5, z) < .05; t.zone = zoneOf(v.set(x, y + .1, z)); if (t.dark) t.dark.visible = true; }
  return {
    things, root, add, remove, take, drop, goHome, lend, rest, held, room, surface, of: (hand) => hands.get(hand), hits: (zone) => things.filter((t) => t.zone === zone && !held(t)).map((t) => t.hit),
    tidy() { const old = things.filter((t) => t.d !== undefined && !held(t)); if (old.length >= KEEP) remove(old[0]); }, clearAway(zone) { let n = 0; for (const t of [...things]) if (!held(t) && t.zone === zone && (t.d !== undefined || t.moved)) { goHome(t); n++; } return n; },
    near(hand) { palm(hand, v); let best = null, d = REACH; for (const t of things) { if ([...hands.values()].includes(t) || !t.g.visible) continue; t.g.getWorldPosition(w); w.y += Math.min(t.tall, Math.max(0, v.y - w.y)); const q = w.distanceTo(v) - t.wide; if (q < d - .05) { d = q + .05; best = t; } } return best; },
    tick(dt, on) { // on: the rooms in view. Gives back whether something is moving
      let busy = hands.size > 0;
      for (const t of [...things]) { if (t.to !== null) { t.fall += dt * 9.8; const y = t.g.position.y - t.fall * dt; if (y <= t.to) { t.g.position.y = t.to; if (t.fall > .35) clink(t, Math.min(1, t.fall / 3)); t.to = null; } else t.g.position.y = y; busy = true; }
        if (!held(t) && !t.theirs && t.moved) { t.idle += dt; if (t.idle > (t.low ? FLOOR : t.home ? AWAY : 1e9)) { goHome(t); continue; } }
        if (held(t)) t.zone = zoneOf(t.g.getWorldPosition(v)); t.g.visible = on.has(t.zone) && t.shy !== true; if (!t.g.visible) continue; if (held(t)) upright(t); if (t.born !== undefined) { t.born = Math.min(1, t.born + dt * 4); t.g.scale.setScalar(.3 + .7 * t.born * (2 - t.born)); if (t.born === 1) delete t.born; } if (t.pour) t.pour.light(); if (t.born !== undefined) busy = true; } return busy;
    },
  };
}
