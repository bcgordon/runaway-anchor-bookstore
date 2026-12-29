import * as THREE from 'three';
import { MENUS, DRINKS } from './cards.js';
import { GLASS, makeDrink, lighting } from './drink.js';
import { findLoose } from './loose.js';
import { carry, grip } from './carry.js';
import { rounds } from './round.js';
import { panel } from './panel.js';
import { BAR, SHOP, DEEP } from './plan.js';
import { clink } from './sounds.js';

// The menus, and all that can be picked up. Press a menu card, on the bar or in a booth, or the chalkboard upstairs or the little card on its counter, and the menu stands up over it. Press a drink, and it is poured beside the card. src/carry.js is about picking things up, and src/round.js about sharing them with a friend.
const V = (...a) => new THREE.Vector3(...a), HOLDS = { mug: 'cup', cup: 'cup', demi: 'cup', coupe: 'stem' };
const COUNTER = [1.86, 1.045, -2.62], CARDS = [...[.9, 2.62, 4.2].map((q) => [-2.36, BAR.y + 1.081, BAR.z0 + 1.35 + q]), ...[0, 1, 2].map((i) => [BAR.x - .95, BAR.y + .751, BAR.z0 + 1.69 + i * 1.78])]; // where the printed cards lie: src/world/below.js
const PAPER = '#f3ead6', INKED = '#2a1a10', FAINT = '#7c6650', RUST = '#9a3a1e', LINE = '#d9c8a8';
export function serve({ scene, group, common, here, level, pals, below, eyes, say, redraw, chosen, cam, sideOf }) {
  const { M, env } = pals, light = lighting(common, env), zoneOf = (p) => level(p.y, p.z, p.x), page = new THREE.Group(), PAGE = { page: true }, hidden = new THREE.MeshBasicMaterial({ visible: false }); page.position.set(.17, -.15, -.46); cam.add(page);
  const things = carry({ scene, groups: () => [group, below()?.group].filter(Boolean), here, zoneOf, told: (t, how, hand) => round.told(t, how, hand === PAGE ? 1 : hand && sideOf(hand)), clink: (t, k) => { if (t.how !== 'ball' && t.how !== 'stick') clink(.12 + .3 * k); }, inHand(hand, t) { if (hand === PAGE) { page.add(t.g); grip(t, 1, true); } else { hand.hand.add(t.g); grip(t, sideOf(hand)); } }, palm: (hand, v) => hand.fist.getWorldPosition(v) });
  const order = (d) => { const pour = makeDrink(DRINKS[d], light), t = things.add({ g: pour.g, pour, d, hold: pour.hold, r: pour.r, wide: pour.wide, tall: pour.tall, how: HOLDS[DRINKS[d].glass] || 'glass' }); t.born = 0; return t; };
  const round = rounds({ M, things, order, clink, theirs(i, p, q) { const B = pals.other?.root.visible && pals.other.body; if (!B) return false; B.fist(i, p, q); return true; } });
  // ---- what was always here
  function loosen(from, zones) {
    for (const { i, zone, how, found, foot, size, corners, cut } of findLoose(from, zones)) {
      if (!found) { console.warn('not there', i, zone); continue; } const g = new THREE.Group(), wide = Math.max(size.x, size.z) / 2, t = { g, id: `l-${i}`, how, wide: how === 'stick' ? .05 : wide, tall: size.y, r: how === 'stem' ? .006 : how === 'ball' ? Math.min(wide, size.y / 2) : how === 'stick' ? .012 : Math.min(wide, .042), hold: how === 'stem' ? size.y * .4 : how === 'cup' ? size.y * .62 : size.y / 2, home: { p: foot.clone(), zone }, cut() { cut(g); delete t.cut; } };
      if (how === 'stick') { const far = V(), v = V(), mid = t.mid = V(0, size.y / 2, 0), all = corners.map((q) => q.sub(foot)); for (const q of all) if (v.copy(q).sub(mid).length() > far.length()) far.copy(v); t.along = far.clone().normalize(); t.long = far.length() * 2; const fat = (s) => Math.max(...all.map((q) => { v.copy(q).sub(mid); const k = v.dot(t.along) * s; return k > t.long * .2 ? v.addScaledVector(t.along, -k * s).length() : 0; })); if (fat(-1) > fat(1)) t.along.negate(); } // along: from its handle to its head
      corners.length = 0; g.position.copy(foot); things.add(t);
    }
  }
  loosen(group, ['shop', 'bar', 'den']); let deep = false;
  // ---- the menus
  const hit = (x, y, z, w, h, d, of, at) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hidden); m.position.set(x, y, z); m.userData = { kind: 'menu', of, at }; scene.add(m); m.updateMatrixWorld(true); return m; };
  const stand = (() => { const p = panel(300, 210, 2), g = new THREE.Group(); p.clear('#1d2b26'); p.box(8, 8, 284, 194, PAPER, 6); p.text('Coffee & Tea', 150, 92, { size: 42, weight: 900, color: INKED, align: 'center' }); p.text('Press to order', 150, 146, { size: 28, color: RUST, align: 'center' }); p.done(); const face = new THREE.Mesh(new THREE.PlaneGeometry(.15, .105), new THREE.MeshBasicMaterial({ map: p.map })), back = new THREE.Mesh(new THREE.BoxGeometry(.156, .111, .004), new THREE.MeshBasicMaterial({ color: 0x120a06 })); face.position.z = .0025; g.add(back, face); g.position.set(COUNTER[0] - .02, COUNTER[1] + .056, COUNTER[2]); g.rotation.set(-.2, -Math.PI / 2, 0, 'YXZ'); scene.add(g); g.updateMatrixWorld(true); return g; })();
  const cards = [...CARDS.map(([x, y, z], i) => hit(x, y + .012, z, i < 3 ? .27 : .19, .03, i < 3 ? .19 : .27, 'bar', [x, y, z])), hit(SHOP.x - .08, 2.7, -3.68, .06, 1, 2.3, 'shop', COUNTER), hit(COUNTER[0] - .02, COUNTER[1] + .06, COUNTER[2], .08, .13, .18, 'shop', COUNTER)];
  const W = 760, H = 1000, scr = panel(W, H, 1.35), size = [.46, .46 * H / W], sheet = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ map: scr.map })); sheet.userData = { kind: 'panel', rows: scr.rows, size }; sheet.visible = false; scene.add(sheet); let of = null, card = null, had = null;
  const shut = () => { sheet.visible = false; of = card = had = null; redraw(); };
  function draw() {
    const { title, season, drinks } = MENUS[of], mid = W / 2, d = had && DRINKS[had.d]; scr.clear('#23362f'); scr.box(12, 12, W - 24, H - 24, PAPER, 10); scr.box(26, 26, W - 52, H - 52, LINE, 6); scr.box(28, 28, W - 56, H - 56, PAPER, 5);
    const plain = (s, x, y, w, go) => { scr.box(x, y, w, 84, '#e6d8ba', 14); scr.text(s, x + w / 2, y + 55, { size: 34, color: INKED, align: 'center' }); scr.zone(x, y, w, 84, go); };
    if (d) { scr.text(d.name, mid, 150, { size: 54, weight: 900, color: INKED, align: 'center', max: W - 110 }); let y = scr.lines(d.with, mid, 225, W - 150, { size: 32, color: RUST, align: 'center' }) + 50; if (d.notes) y = scr.lines(d.notes, mid, y, W - 150, { size: 35, color: INKED, align: 'center', gap: 1.4 }) + 30; scr.lines('It is in front of you. Reach for it, or point at it, and hold.', mid, Math.max(y, 640), W - 200, { size: 29, color: FAINT, align: 'center' }); plain('Order another', 60, H - 260, W - 120, () => { had = null; draw(); }); plain('Clear the table', 60, H - 150, 310, () => { things.clearAway(zoneOf(eyes())); shut(); }); plain('Close', 390, H - 150, 310, shut); }
    else { scr.text(title, mid, 98, { size: 50, weight: 900, color: INKED, align: 'center' }); scr.text(season, mid, 140, { size: 28, color: RUST, align: 'center' }); drinks.forEach((q, i) => { const y = 164 + i * 88; scr.g.fillStyle = LINE; scr.g.fillRect(64, y, W - 128, 2); scr.text(q.name, 66, y + 41, { size: 34, weight: 700, color: INKED, max: W - 132 }); scr.text(q.with, 66, y + 72, { size: 23, weight: 400, color: '#5f4a36', max: W - 132 }); scr.zone(44, y + 3, W - 88, 84, () => pour(DRINKS.indexOf(q))); }); scr.text('Close', mid, H - 58, { size: 32, color: RUST, align: 'center' }); scr.zone(mid - 160, H - 118, 320, 84, shut); }
    scr.done(); redraw();
  }
  function open(m) { // it stands up over the card, turned to you, and never further off than you can read
    if (sheet.visible && card === m) { shut(); return; } of = m.userData.of; card = m; had = null; const e = eyes().clone(), [x, y, z] = m.userData.at, p = V(of === 'shop' ? x - .3 : x, y + size[1] / 2 + .16, of === 'shop' ? z - .1 : z), off = Math.hypot(e.x - p.x, e.z - p.z), k = (d) => { p.x = e.x + (p.x - e.x) * d / Math.max(off, .05); p.z = e.z + (p.z - e.z) * d / Math.max(off, .05); }; if (off > 1.15) { k(1.15); p.y = Math.max(p.y, e.y - .36); } else if (off < .5) k(.5); sheet.position.copy(p); sheet.rotation.set(Math.max(-.5, Math.min(.5, -Math.atan2(e.y - p.y, Math.max(.4, Math.hypot(e.x - p.x, e.z - p.z))) * .8)), Math.atan2(e.x - p.x, e.z - p.z), 0, 'YXZ'); sheet.visible = true; sheet.updateMatrixWorld(true); draw();
  }
  function pour(d) {
    const [x, y, z] = card.userData.at, p = V(x, y, z), s = GLASS[DRINKS[d].glass], e = eyes().clone(); things.tidy(); let to = things.room(p, s.wide, e); if (!to) { things.clearAway(zoneOf(p.clone().setY(y + .1))); to = things.room(p, s.wide, e) || p; } const t = order(d); t.g.position.copy(to); t.g.rotation.y = Math.atan2(e.x - to.x, e.z - to.z) - .6; t.zone = zoneOf(to.clone().setY(to.y + .1)); t.g.updateMatrixWorld(true); round.told(t, 'set'); clink(.3); had = t; draw(); return t;
  }
  // ---- the singing bowl, struck with what lies beside it
  let struck = true; const bowl = V(), tip = V(); function strike(chime) { const t = things.things.find((q) => q.how === 'stick'); if (!t || t.far !== null || !things.held(t) || !deep) return; t.g.getWorldPosition(tip); tip.add(bowl.copy(t.along).multiplyScalar(t.long / 2).add(t.mid).applyQuaternion(t.g.getWorldQuaternion(new THREE.Quaternion()))); const d = tip.distanceTo(bowl.set(DEEP.bowl[0], DEEP.bowl[1] + .06, DEEP.bowl[2])); if (d < .13 && !struck) { struck = true; chime(); } else if (d > .18) struck = false; }
  const mine = () => things.things.filter((t) => t.far === null && things.held(t));
  return {
    things, round, light, cards, sheet, open, shut, pour, order, PAGE, stand, get had() { return had; },
    hits(where) { return [...(sheet.visible ? [sheet] : []), ...cards.filter((m) => m.userData.of === where), ...things.hits(where)]; },
    deepened() { if (deep) return; deep = true; loosen(below().group, ['deep']); },
    take(t, hand) { const ok = things.take(t, hand); if (ok && sheet.visible) shut(); return ok; },
    tick(dt, on, where, chime) {
      stand.visible = on.has('shop'); { const k = { bright: .8, warm: .62, low: .36 }[chosen.shop] || .6; stand.children[1].material.color.setRGB(k, k * .92, k * .78); } { const k = where === 'shop' ? .9 : { bright: .9, warm: .8, low: .58, movie: .42 }[chosen.bar] || .8; sheet.material.color.setRGB(k, k * .93, k * .8); }
      if (sheet.visible && (sheet.position.distanceTo(eyes()) > 2.3 || where !== of)) shut(); if (had && !things.things.includes(had)) { had = null; if (sheet.visible) draw(); } const busy = things.tick(dt, on); round.tick(mine()); strike(chime); return busy || M.status === 'here';
    },
  };
}
