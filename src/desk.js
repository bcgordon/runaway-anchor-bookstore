import * as THREE from 'three';

// A window in the top of the desk onto your real one, so that you can see your own keyboard, your mouse and your hands while the computer is on the big screen. Taken from the first Runaway Anchor.
// The headset only lets a page show its cameras in a mixed reality visit, so this needs its own kind of visit (`immersive-ar`).
// In one, whatever the page leaves clear shows the real room. Everything else is painted solid. The page itself never gets the camera picture.
const W = .9, D = .5, FAR = .75, GONE = 1.05; // the window's size, and how far you can move from where you started before the real room comes back
// Rubs out whatever has been drawn, as strongly as the picture is opaque
const rub = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, ...o });

export function desk({ cam, scene, at: [x, y, z] }) {
  // behind everything, a solid colour, so that a gap in the room never shows your real one
  const back = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0x05070a, side: THREE.BackSide, depthTest: false, depthWrite: false })); back.renderOrder = -1000;
  // over everything, the real room, when you get up and walk off: the headset may not show its own boundary in this kind of visit
  const real = new THREE.Mesh(new THREE.SphereGeometry(.4, 16, 12), rub({ side: THREE.BackSide, depthTest: false, opacity: 0 })); real.renderOrder = 98;
  for (const m of [back, real]) { m.visible = false; m.frustumCulled = false; cam.add(m); }
  const tray = new THREE.Group(), pane = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), rub()), brass = new THREE.MeshBasicMaterial({ color: 0xa87c3e }), hits = [pane], start = new THREE.Vector3(), here = new THREE.Vector3(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0)), hit = new THREE.Vector3(), home = new THREE.Vector3(x, y, z);
  pane.renderOrder = 90; pane.userData = { kind: 'pane' }; tray.add(pane); tray.visible = false; tray.position.copy(home); scene.add(tray); // pane: nothing under it can be pointed at
  for (const [w, d, X, Z] of [[W + .05, .025, 0, D / 2 + .0125], [W + .05, .025, 0, -D / 2 - .0125], [.025, D, W / 2 + .0125, 0], [.025, D, -W / 2 - .0125, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .014, d), brass); m.position.set(X, 0, Z); m.userData = { kind: 'tray' }; hits.push(m); tray.add(m); }
  let on = false, wanted = true, set = false, pull = null; const show = () => { tray.visible = on && wanted; if (!tray.visible) pull = null; };
  return {
    tray, pane, real, back, hits, get on() { return on; }, get open() { return tray.visible; }, get pulling() { return pull?.hand || null; },
    begin() { on = wanted = true; set = false; back.visible = true; real.material.opacity = 0; tray.position.copy(home); show(); }, end() { on = false; back.visible = real.visible = false; show(); },
    toggle() { wanted = !wanted; show(); }, shut() { wanted = false; show(); }, settled() { start.copy(cam.position); set = true; }, // settled: you are in your seat, and distances count from here
    over(p) { if (!tray.visible) return false; tray.worldToLocal(hit.copy(p)); return Math.abs(hit.x) < W / 2 + .12 && Math.abs(hit.z) < D / 2 + .12 && hit.y > -.35 && hit.y < .3; }, // is this hand over the window? Then it is typing, not pointing
    // hold the trigger on the brass edge to slide the window about
    take(hand, point) { pull = { hand, off: tray.position.clone().sub(point) }; }, drop(hand) { if (pull?.hand === hand) pull = null; },
    slide(ray) { flat.constant = -tray.position.y; if (!pull || !ray.intersectPlane(flat, hit)) return; hit.add(pull.off); tray.position.set(THREE.MathUtils.clamp(hit.x, x - .5, x + .5), y, THREE.MathUtils.clamp(hit.z, z - .3, z + .5)); },
    tick() { if (!on) return; const far = set ? Math.hypot(cam.position.x - start.x, cam.position.z - start.z) : 0; real.material.opacity = THREE.MathUtils.smoothstep(far, FAR, GONE); real.visible = real.material.opacity > 0; },
  };
}
