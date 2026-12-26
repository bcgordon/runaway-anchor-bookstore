import * as THREE from 'three';
import { BOOK, SHOP, ROLL } from './plan.js';
import { level, SEATS } from './place.js';
import { music as makeMusic } from './music.js';
import { players } from './players.js';
import { screen as makeScreen } from './screen.js';
import { glassLamp } from './lamp.js';
import { hands as makeHands } from './hands.js';
import { fire as makeFire } from './fire.js';
import { hours } from './hours.js';
import { TIMES, ORDER, DOWN as BELOW } from './times.js';
import { speedometer } from './speed.js';
import { door as doorSound, press, shopBell, ambience, wakeSound } from './sounds.js';

// Somebody visiting: on a page, with a finger or a mouse, or in a headset. Wherever you point, you are there after a blink, so nothing ever slides past you. The way down stays a secret until somebody finds it.
const EYE = 1.62, SEATED = .77, REACH = Math.PI / 2 - .12, SWING = 2800, V = (...a) => new THREE.Vector3(...a); // EYE, SEATED: how high your eyes are, standing, and over the top of a seat
const UP = { Street: [[-4.2, 7.9], [.6, 2.0, 0]], Window: [[.9, 3.0], [-.6, 1.55, -3]], Shop: [[-.5, -.75], [-.6, 1.4, -8]], Coffee: [[-.9, -5.4], [2.8, 1.2, -2.4]], Fire: [[-.35, -5.6], [3.2, .85, -7.7]], CDs: [[2.95, -10.4], [3.9, 1.05, -10.5]], Reading: [[-.35, -8.6], [1.1, .8, -12.4]], Shelves: [[-1.35, -10.9], [-3.1, 1.35, -13.1]] };
const DOWN = { Stairs: [[-2.75, -14.15], [1.6, -2.3, -14.15]], Bar: [[-.75, -8.6], [-3.4, -2.1, -10.4]], Chairs: [[-.68, -12.6]], Tables: [[1.9, -11.6], [-.3, -2.6, -9.3]], Booth: [[1.75, -9.6], [4, -2.4, -11.1]], Movies: [[.35, -7.8]], Vinyl: [[.18, -5.65], [.18, -2.4, -4.6]] };
const FACE = { land: [1.6, -2.3, -14.15], up: [-2.3, .9, -14.15], bar: [-1.6, -2.4, -7.7], shop: [-.4, 1.3, -7.7] }; // through a doorway you come out facing the way on

const SOFA = { x: .35, y: -2.95, z: -7.71, ry: 0, foot: -3.4 }, LOW = .42; // where you sit for a film, and how low the lamps go while it runs
export function visit({ renderer, scene, group, common, zones, bring, time }, here, ui) {
  // open: how wide your eyes are, where you are now
  const canvas = renderer.domElement, cam = new THREE.PerspectiveCamera(66, 1, .04, 220), rig = new THREE.Group(), still = matchMedia('(prefers-reduced-motion: reduce)'), xr = () => renderer.xr.isPresenting; rig.add(cam); scene.add(rig); const open = () => (where === 'street' ? TIMES[time()].out : where === 'shop' ? TIMES[time()].in : BELOW); common.expose.value = TIMES[time()].out; const hearth = makeFire(); scene.add(hearth.group); let flick = 0;
  if (innerWidth < innerHeight) UP.Shelves = [[-2.45, -11.7], [-2.78, 1.3, -12.9]];
  let now = 'Street', yaw = 0, pitch = 0, fov = 66, dirty = true, busy = false, seat = null, where = 'street', last = 0, fresh = false, on = new Set(); const at = V(), head = V(), dir = V(), ray = new THREE.Raycaster(), jobs = new Set(), st = here.state;
  const wait = (t) => new Promise((ok) => setTimeout(ok, t)), ease = (t) => t * t * (3 - 2 * t), over = (ms, f) => new Promise((ok) => { jobs.add({ t: 0, ms: still.matches ? Math.min(ms, 60) : ms, f, ok }); });
  const music = makeMusic({ say: (m) => ui.say(m), hushVideo: () => film.hush() }), film = makeScreen(scene, { head: group.children.filter((m) => m.userData.zone === 'bar' && m.userData.mat.includes('marble_bust')), say: (m) => ui.say(m), over, still: () => still.matches, quietMusic: () => music.quiet(), common, zones, clear }), lamp = glassLamp(scene, common, { over }), plates = hours(scene, { choose: (n) => hour(n), now: time }), deck = players(scene, group, music), speed = speedometer({ renderer, camera: cam, where: () => where, session: () => renderer.xr.getSession() });
  const dark = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); dark.renderOrder = 99; dark.visible = false; cam.add(dark);
  const fade = async (to, ms) => { if (!xr()) { ui.lid.classList.toggle('shut', !!to); await wait(to ? 130 : 0); return; } const from = dark.material.opacity; dark.visible = true; await over(ms, (t) => { dark.material.opacity = from + (to - from) * t; if (t === 1 && !to) dark.visible = false; }); };

  // ---- where you are. On a page, `at` is your eyes. In a headset the room is moved under you, so that your head is over the spot
  const headYaw = () => { cam.getWorldDirection(dir); return Math.atan2(-dir.x, -dir.z); }, eyes = (v = head) => (xr() ? cam.getWorldPosition(v) : v.copy(at));
  function turn(a) { cam.getWorldPosition(head); const v = rig.position.clone().sub(head).applyAxisAngle(V(0, 1, 0), a); rig.position.set(head.x + v.x, rig.position.y, head.z + v.z); rig.rotation.y += a; rig.updateMatrixWorld(true); }
  function put([x, foot, z], { face, tall = EYE, look } = {}) { // face: which way to turn. look: what to look at
    const eye = V(x, foot + tall, z); if (look) { const d = V(...look).sub(eye); face = Math.atan2(-d.x, -d.z); if (!xr()) pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); }
    if (xr()) { if (face !== undefined) turn(face - headYaw()); cam.getWorldPosition(head); rig.position.x += x - head.x; rig.position.z += z - head.z; rig.position.y = tall === EYE ? foot : rig.position.y + eye.y - head.y; rig.updateMatrixWorld(true); } else { if (face !== undefined) yaw = face; } at.copy(eye); arrived(); dirty = true;
  }
  function arrived() { eyes(); const w = level(head.y, head.z); if (w === where) return; if ((w === 'shop' && where === 'street') || (w === 'street' && where === 'shop')) shopBell(); where = w; music.move(w); if (w !== 'bar') film.pause(); }
  async function clear() { eyes(); if (where !== 'bar' || head.z < ROLL.z - .6 || Math.abs(head.x - ROLL.x) > ROLL.w / 2 + .5) return; const to = here.stand(1.9, -3, -8.4); await blink(() => { seat = null; put(to, { look: [ROLL.x, -1.8, ROLL.z] }); }); } // somebody standing where the screen comes down is stood behind the sofa first
  const sit = (s) => { seat = s; put([s.x + Math.sin(s.ry) * .06, s.foot, s.z + Math.cos(s.ry) * .06], { face: s.ry + Math.PI, tall: s.y - s.foot + SEATED }); if (!xr()) pitch = -.1; };
  async function blink(f, name = '') { if (busy) return; busy = true; now = name; await fade(1, 150); await f(); await wait(30); await fade(0, 200); busy = false; ui.here(now); }
  function go(to, look, name) { if (!to || busy) return; eyes(); const a = level(head.y, head.z), b = level(to[1] + EYE, to[2]); if (!look && a !== b) look = b === 'stairs' ? (to[1] > -1 ? FACE.land : FACE.up) : b === 'bar' ? FACE.bar : a === 'stairs' ? FACE.shop : null; return blink(() => { seat = null; put(to, { look }); }, name); }
  // ---- the time of day: its light is fetched first, and then it is that hour after a blink
  let turning = null; async function hour(name) {
    if (turning || name === time() || !TIMES[name]) return; turning = name; plates.wait(name); ui.hour(name); dirty = true; try { const put = await bring(name); while (busy || st.moving) await wait(60); await blink(() => { put(); common.expose.value = open(); }, now); try { localStorage.setItem('meadows-hour', name); } catch { /* it is that hour until you leave */ } } catch (e) { console.warn(e); ui.say('That did not load. Try again.'); }
    turning = null; plates.wait(null); ui.hour(time()); dirty = true;
  }
  // ---- the shelf
  let shut = null; async function pull() {
    if (st.moving || busy) return; const to = st.open ? 0 : 1; eyes(); st.moving = true; press(.3); if (here.inSweep(head.x, head.z) && head.y > 0 && level(head.y, head.z) === 'shop') { const was = st.open; st.open = 1; const spot = here.stand(-1.45, 0, -11.35); st.open = was; await blink(() => { seat = null; put(spot, { look: [-2.75, 1.3, -13.1] }); }); await wait(200); }
    const from = to ? 0 : 1; st.open = .5; doorSound(to ? 'open' : 'shut', .45, SWING / 1000); await over(SWING, (t) => { here.swing(from + (to - from) * ease(t)); dirty = true; }); here.set(to); dirty = true; if (to && !st.found) { st.found = true; chips(); ui.say('You found it.'); }
  }
  void shut;
  // ---- pointing at things
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: .26, depthWrite: false })); glow.renderOrder = 6; glow.visible = false;
  const ring = new THREE.Mesh(new THREE.RingGeometry(.15, .175, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0d9a8, transparent: true, opacity: .75, depthWrite: false })); ring.visible = false; ring.renderOrder = 9; scene.add(ring);
  function find(o, d) { // what is there, from o along d
    ray.set(o, d); ray.near = .01; ray.far = 24; const h = ray.intersectObjects([...deck.hits.filter(deck.open), ...plates.hits.filter((m) => m.visible), ...(where === 'bar' ? [lamp.hit] : []), ...(film.root.visible ? film.hits : [])], false)[0], m = here.march(o, d, 24); if (h && (!m || h.distance < m.t + .09)) { const u = h.object.userData; if (u.kind === 'panel') { const t = 1 - h.uv.y, row = u.rows.find((r) => t >= r.top && t <= r.bottom && h.uv.x >= r.left && h.uv.x <= r.right); return { kind: row ? 'row' : 'glass', row, on: h.object, p: h.point, t: h.distance }; } return { kind: { roll: 'roll', lamp: 'lamp', wall: 'glass' }[u.kind] || 'deck', on: h.object, p: h.point, t: h.distance }; }
    if (here.atBook(o, d)) return { kind: 'book', p: V(BOOK.x, (BOOK.y[0] + BOOK.y[1]) / 2, BOOK.z), t: o.distanceTo(V(BOOK.x, 1.24, BOOK.z)) }; return m && { ...here.resolve(m, o, d), t: m.t, hit: m.p };
  }
  function act(f) {
    wakeSound(); if (f?.kind !== 'row') music.deaf(); if (!f || busy) return; if (f.kind === 'row') { press(.18); f.row.go(); } if (f.kind === 'deck') { press(.25); deck.press(); } if (f.kind === 'lamp') { press(.14); lamp.next(); } if (f.kind === 'roll') { press(.2); film.roll().then(() => { if (!xr() && seat === SOFA && film.out === 1) blink(() => watch()); }); } if (f.kind === 'book' || f.kind === 'leaf') pull(); if (f.kind === 'seat') blink(() => sit(f.seat)); if (f.kind === 'floor' || f.kind === 'near') go(f.to); dirty = true;
  }
  function show(list) { ring.visible = glow.visible = false; for (const f of list) { if (f?.kind === 'floor' || f?.kind === 'seat') { ring.visible = true; ring.position.copy(f.p).y += .018; } if (f?.kind === 'row' && !f.row.plain) { const [w, h] = f.on.userData.size, r = f.row; f.on.add(glow); glow.visible = true; glow.scale.set(w * (r.right - r.left), h * (r.bottom - r.top), 1); glow.position.set(((r.left + r.right) / 2 - .5) * w, (.5 - (r.top + r.bottom) / 2) * h, .003); } } }

  // ---- on a page: drag to look, tap to go, two fingers or the wheel to look closer, arrow keys or WASD to step
  const held = new Map(); let gone = 0, gap = 0, spotAt = 0; const toward = (x, y) => { const r = canvas.getBoundingClientRect(); cam.updateMatrixWorld(true); ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), cam); return ray.ray.direction.clone(); };
  const px = (v) => { const r = canvas.getBoundingClientRect(), p = v.clone().project(cam); return p.z > 1 ? null : [(p.x + 1) / 2 * r.width + r.left, (1 - p.y) / 2 * r.height + r.top]; };
  const nearBook = (x, y) => { if (st.open || st.moving || where !== 'shop' || at.distanceTo(V(BOOK.x, 1.24, BOOK.z)) > 6) return false; const a = px(V(BOOK.x, BOOK.y[0], BOOK.z)), b = px(V(BOOK.x, BOOK.y[1], BOOK.z)); if (!a || !b || Math.abs(x - (a[0] + b[0]) / 2) > 24 || y < b[1] - 14 || y > a[1] + 14) return false; const d = V(BOOK.x, 1.24, BOOK.z).sub(at).normalize(); return here.atBook(at, d); }; // a finger is wide
  const pointed = (e) => (nearBook(e.clientX, e.clientY) ? { kind: 'book' } : find(at, toward(e.clientX, e.clientY)));
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.clientX, e.clientY]); gone = held.size === 1 ? 0 : 99; ui.hush(); });
  canvas.addEventListener('pointermove', (e) => { const was = held.get(e.pointerId); if (!was) { if (e.pointerType !== 'mouse' || busy) return; const t = performance.now(); if (t - spotAt < 40) return; spotAt = t; const f = pointed(e); show([f]); film.point([f]); canvas.style.cursor = f && ['row', 'deck', 'roll', 'lamp', 'book', 'leaf', 'seat', 'floor'].includes(f.kind) ? 'pointer' : 'grab'; dirty = true; return; } const dx = e.clientX - was[0], dy = e.clientY - was[1]; held.set(e.pointerId, [e.clientX, e.clientY]); if (held.size > 1) { const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) { fov = Math.max(30, Math.min(80, fov * gap / d)); dirty = true; } gap = d; return; } gone += Math.hypot(dx, dy); if (gone < 6) return; const s = cam.fov / canvas.clientHeight * Math.PI / 180; yaw += dx * s; pitch = Math.max(-REACH, Math.min(REACH, pitch + dy * s)); show([]); dirty = true; });
  const up = (e) => { if (!held.delete(e.pointerId)) return; gap = 0; if (gone < 6 && e.type === 'pointerup' && !held.size) act(pointed(e)); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { show([]); dirty = true; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); fov = Math.max(30, Math.min(80, fov + e.deltaY * .03)); dirty = true; }, { passive: false });
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || xr()) return; if (music.typed(e.key)) { e.preventDefault(); dirty = true; return; } const K = e.key.toLowerCase(), t = { arrowleft: 1, q: 1, arrowright: -1, e: -1 }[K]; if (K === 'p') { speed.toggle(); dirty = true; } if (K === 't') hour(plates.next()); if (t) { yaw += t * Math.PI / 8; dirty = true; e.preventDefault(); return; } const w = { arrowup: 0, w: 0, arrowdown: Math.PI, s: Math.PI, a: Math.PI / 2, d: -Math.PI / 2 }[K]; if (w === undefined) return; e.preventDefault(); wakeSound(); stepTo(yaw + w); });
  function stepTo(a) { const dx = -Math.sin(a), dz = -Math.cos(a); if (where === 'stairs') { if (dz > .75 && at.x < -2.2) return go(here.stand(-2.6, 0, -12.2)); if (at.x > 2.2 && (dz > .5 || dx > 0)) return go(here.stand(2.8, -3, -12.7)); if (Math.abs(dx) > .3) go(here.stand(at.x + Math.sign(dx) * .78, 0, -14.15)); return; } const f = find(V(at.x, here.floorAt(at.x, at.y, at.z) + EYE, at.z), V(dx, -EYE, dz).normalize()); if (f && (f.kind === 'floor' || (f.kind === 'near' && f.t < 3))) go(f.to); }

  // ---- in a headset. Either thumbstick: left and right turn you, 12 o'clock aims a jump and letting go makes it. Or point and pull the trigger, or pinch
  const mine = makeHands(), mats = { line: new THREE.MeshBasicMaterial({ color: 0xf0d9a8, transparent: true, opacity: .55 }), dot: new THREE.MeshBasicMaterial({ color: 0xf0d9a8 }) }, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.0085, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 }), 40), GOLD = new THREE.Color(0xf0d9a8), NO = new THREE.Color(0xc8563f), M = new THREE.Matrix4(); dots.frustumCulled = false; dots.visible = false; scene.add(dots);
  const pads = [0, 1].map((i) => {
    const c = renderer.xr.getController(i), fist = renderer.xr.getControllerGrip(i), line = new THREE.Mesh(new THREE.CylinderGeometry(.0014, .0014, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, -.5), mats.line), dot = new THREE.Mesh(new THREE.SphereGeometry(.008, 12, 8), mats.dot); c.add(line); scene.add(dot); rig.add(c, fist); c.visible = dot.visible = false; const h = { c, fist, line, dot, src: null, found: null, arc: null, turned: false, aim: null, pinch: false, rest: 0, p: V(), q: new THREE.Quaternion() };
    c.addEventListener('connected', (e) => { h.src = e.data; h.pinch = false; mine.join(h); }); c.addEventListener('disconnected', () => { h.src = null; h.arc = null; });
    const reach = () => !st.open && where === 'shop' && c.getWorldPosition(head).distanceTo(V(BOOK.x, 1.24, BOOK.z)) < .2, buzz = () => h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.3, 40);
    c.addEventListener('selectstart', () => { h.pinch = true; h.rest = performance.now(); point(h); if (h.found && ['row', 'deck', 'roll', 'lamp', 'book', 'leaf'].includes(h.found.kind)) buzz(); act(h.found); }); c.addEventListener('selectend', () => { h.pinch = false; }); c.addEventListener('squeezestart', () => { if (reach()) { buzz(); act({ kind: 'book' }); } }); return h;
  });
  function point(h) { // a controller that has been put down stops pointing until it is picked up again
    const t = performance.now(), pad = h.src?.gamepad; if (h.p.distanceTo(h.c.position) > .025 || h.q.angleTo(h.c.quaternion) > .09 || pad?.buttons.some((b) => b.pressed || b.touched) || pad?.axes.some((a) => Math.abs(a) > .2)) { h.p.copy(h.c.position); h.q.copy(h.c.quaternion); h.rest = t; }
    h.found = null; h.dot.visible = h.line.visible = false; if (!h.src || !h.c.visible || h.arc || busy || t - h.rest > 4000) return; h.c.updateWorldMatrix(true, false); const o = h.c.getWorldPosition(V()), d = V(0, 0, -1).transformDirection(h.c.matrixWorld), f = h.found = find(o, d), far = f?.t ?? 3; h.line.visible = true; h.line.scale.z = Math.min(far, 5); if (f) { h.dot.visible = true; h.dot.position.copy(o).addScaledVector(d, far - .004); }
  }
  function steady(h, dt) { // where the hand is aiming, without its tremble: slow to follow a small movement, quick to follow a big one
    const { position: p, quaternion: q } = h.c; if (!h.arc || !h.aim) { h.aim = { p: p.clone(), q: q.clone() }; return; } const far = h.aim.q.angleTo(q) + h.aim.p.distanceTo(p) * 2, k = 1 - Math.exp(-dt * (5 + 130 * far)); h.aim.p.lerp(p, k); h.aim.q.slerp(q, k);
  }
  function settled(h, arc, dt) { // at the edge of a table the landing can flicker between two places: a new one a step away has to last a moment before it counts
    const a = h.arc.to, b = arc.to, same = a && b ? a.p.distanceTo(b.p) < .14 && a.seat === b.seat : a === b; h.wait = same ? 0 : (h.wait || 0) + dt; if (!same && h.wait < .13) arc.to = a; else h.wait = 0; return arc;
  }
  function toss(h) { // the way a ball would go if you tossed it from your hand, until it meets something
    const { p: hand, q: way } = h.aim, p = rig.localToWorld(hand.clone()), v = V(0, 0, -6.6).applyQuaternion(way).applyQuaternion(rig.getWorldQuaternion(new THREE.Quaternion())), held = h.arc?.to?.seat, path = [], dt = .035, a = V(), d = V(); let to = null; for (let i = 0; i < 40; i++) { path.push(p.clone()); v.y -= 9.8 * dt; a.copy(p); const far = d.copy(v).multiplyScalar(dt).length(); d.normalize(); const m = here.march(a, d, far + .03); if (m && m.t < far + .03) { const f = here.resolve(m, a, d, held); if (f && ['floor', 'near', 'seat'].includes(f.kind) && f.p.distanceTo(m.p) < 1.1) to = f; break; } p.addScaledVector(v, dt); if (st.open === 1 && where === 'shop' && p.z < SHOP.z - .05) { to = here.resolve({ zone: 'stairs', p: p.clone(), t: 0 }, V(p.x, 1.5, SHOP.z + 1), d); break; } } return { path, to };
  }
  let clicked = false, turned = false; function sticks(dt) {
    { const both = pads.every((h) => h.src?.gamepad?.buttons[3]?.pressed); if (both && !clicked) speed.toggle(); clicked = both; } { const b = pads.some((h) => !h.src?.hand && h.src?.gamepad?.buttons[5]?.pressed); if (b && !turned) hour(plates.next()); turned = b; } // B or Y: on to the next time of day // both thumbsticks pressed in: how the headset is keeping up
    for (const h of pads) { const a = h.src?.gamepad?.axes; if (!a || a.length < 4 || h.src.hand) { h.arc = null; continue; } steady(h, dt); const x = a[2], y = a[3], far = Math.hypot(x, y); if (h.arc) { if (busy) h.arc = null; else if (far < .45) { const { to } = h.arc; h.arc = null; h.turned = false; if (to) act(to); } else h.arc = settled(h, toss(h), dt); continue; } if (far < .4) h.turned = false; if (h.turned || busy) continue; if (y < -.65 && Math.abs(x) < -y * .7) { h.turned = true; h.arc = toss(h); } else if (Math.abs(x) > .7 && Math.abs(x) > Math.abs(y)) { turn(-Math.sign(x) * Math.PI / 6); h.turned = true; } }
    const arc = pads.find((h) => h.arc)?.arc; dots.visible = !!arc; if (!arc) return; arc.path.forEach((p, i) => dots.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z))); dots.count = arc.path.length; dots.instanceMatrix.needsUpdate = true; dots.material.color.copy(arc.to ? GOLD : NO);
  }
  let off = 0; function settle(dt) { // if you get up and walk away from a seat, or down where there is none, you are standing again
    if (!seat || busy) return; cam.getWorldPosition(head); off = head.y - seat.y - SEATED > .4 || Math.hypot(head.x - seat.x, head.z - seat.z) > .85 ? off + dt : 0; if (off < .9) return; off = 0; const p = here.stand(head.x, seat.foot, head.z); go(p || [seat.x, seat.foot, seat.z]);
  }
  renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1);
  async function enter() { wakeSound(); try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); await renderer.xr.setSession(s); fresh = true; speed.pause(); s.addEventListener('end', () => { eyes(); const y = headYaw(), foot = here.floorAt(at.x, at.y, at.z); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); yaw = y; pitch = 0; at.y = seat ? seat.y + SEATED : foot + EYE; setTimeout(() => { fit(); dirty = true; }, 50); speed.pause(); }); } catch (e) { console.error(e); ui.say('The headset did not open. Try again.'); } }
  navigator.xr?.isSessionSupported('immersive-vr').then((ok) => { ui.enter.hidden = !ok; }).catch(() => {}); ui.enter.onclick = enter;

  // On the sofa, looking at the big screen. While that is still up in its beam, look far enough to the left to have the marble head in view as well
  function watch(aside = false) { sit(SOFA); if (xr()) return; pitch = .14; if (aside) { pitch = 0; yaw += Math.max(0, 1.01 + .16 - Math.atan(Math.tan(fov * Math.PI / 360) * innerWidth / innerHeight)); } }

  // In the leather chair by the way in, with the lamp at your elbow and the whole room before you
  function rest() { sit(SEATS.find((q) => q.kind === 'club')); if (!xr()) { yaw += Math.max(0, 1.2 + .2 - Math.atan(Math.tan(fov * Math.PI / 360) * innerWidth / innerHeight)); pitch = -.12; } }

  // ---- places to jump to, on the page
  const goTo = (name) => { const [p, look] = UP[name] || DOWN[name], down = !!DOWN[name]; if (busy || st.moving) return; if (down && !st.open) here.set(1); if (name === 'Movies') { blink(() => watch(!film.down), name).then(() => { if (!film.down) ui.say('Turn the marble head on the bookcase to face the wall, and see what comes down.'); }); return; } if (name === 'Chairs') { blink(() => rest(), name); return; } if (name === 'Vinyl') film.roll(false); go(here.stand(p[0], name === 'Stairs' || !down ? 0 : -3, p[1]), look, name); if (name === 'Vinyl') deck.list.visible = true; };
  function chips() { ui.places([...Object.keys(UP), ...(st.found ? Object.keys(DOWN) : [])], (n) => { wakeSound(); ui.hush(); goTo(n); }); ui.here(now); }
  const fit = () => { if (xr()) return; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight, false); dirty = true; }; addEventListener('resize', fit); fit(); chips(); put(here.stand(UP.Street[0][0], 0, UP.Street[0][1]), { look: UP.Street[1] });

  // ---- every frame. On a page it only draws when something has changed
  let ticked = 0; function frame(t) {
    const t0 = performance.now(), dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; for (const j of [...jobs]) { dirty = true; j.t = Math.min(1, j.t + dt * 1000 / j.ms); j.f(j.t); if (j.t === 1) { jobs.delete(j); j.ok(); } } if (t - ticked > 200) { ticked = t; ambience(where, where === 'shop' ? hearth.how(at) : 0, time() === 'day'); } hearth.group.visible = where === 'shop' || where === 'street'; if (hearth.group.visible && !still.matches) { hearth.tick(dt); if (t - flick > 40) { flick = t; dirty = true; } } if (music.playing || deck.spin > .01) dirty = true; { const want = open() * (film.dark && where === 'bar' ? LOW : 1), v = common.expose.value; if (v !== want) { common.expose.value = Math.abs(v - want) < .004 ? want : v + (want - v) * Math.min(1, dt * 1.8); dirty = true; } } film.tick(on.has('bar'), eyes()); plates.tick(where, eyes()); if (film.root.visible && film.fresh) dirty = true; if (deck.shop && music.ui.map.version !== frame.seen) { frame.seen = music.ui.map.version; dirty = true; }
    if (xr()) {
      if (fresh && cam.position.y > .3) { fresh = false; if (seat) sit(seat); else { const f = yaw; put([at.x, here.floorAt(at.x, at.y, at.z), at.z], { face: f }); } } sticks(dt); settle(dt); for (const h of pads) { point(h); mine.pose(h, h.pinch || !!h.src?.gamepad?.buttons.some((b, i) => i < 2 && b.pressed), true); } show(pads.map((h) => h.found)); film.point(pads.map((h) => h.found)); const to = pads.find((h) => h.arc)?.arc.to; if (to) { const p = V().copy(to.p); p.y += .018; if (ring.visible && ring.position.distanceTo(p) < .6) ring.position.lerp(p, 1 - Math.exp(-dt * 22)); else ring.position.copy(p); ring.visible = true; } else ring.visible = false; arrived(); mine.tick(dt, where); const x = renderer.xr.getCamera(); on = here.see(x.cameras.length ? x : cam, 1.25);
    } else { if (!dirty) return; dirty = false; cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? Math.min(88, fov * 1.22) : fov; cam.updateProjectionMatrix(); cam.position.copy(at); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld(true); on = here.see(cam); }
    deck.tick(dt, on); renderer.render(scene, cam); speed.tick(performance.now() - t0); if (speed.on && !xr()) dirty = true;
  }
  renderer.setAnimationLoop(frame);
  ui.hours?.(ORDER.map((n) => [n, TIMES[n].name]), (n) => { wakeSound(); ui.hush(); hour(n); }); ui.hour(time());
  return { goTo, hour, plates, go, act, find, pull, sit, put, music, deck, film, lamp, speed, pads, cam, rig, at, enter, stepTo, state: () => ({ hour: time(), turning, at: eyes(V()).toArray(), open: st.open, moving: st.moving, found: st.found, yaw: xr() ? headYaw() : yaw, pitch, where, busy, seat: !!seat, on: [...on] }) };
}
