import * as THREE from 'three';
import { CRATE } from './plan.js';
import { canvas, texture } from './canvas.js';
import { panel, picture, square, INK } from './panel.js';
import { plex, onPlex, get, page, art, hasArt } from './plex.js';
import { RECORDS, BANDS } from './madeup.js';
import { TUNES } from './tunes.js';
import { door } from './sounds.js';

// The crate of records beside the turntable. Flip through it, and press the one in front to play it.
// Signed in to Plex, they are the visitor's own albums, the most played first. Until then they are made up, and play the house tunes. The way it flips is from the first Runaway Anchor (its records.js).
// The crate and most of what is in it are part of the room (src/world/below.js). The two sleeves at the front and the card behind them are made here.
const S = .305, MANY = 32, ease = (t) => t * t * (3 - 2 * t), LIT = 0xe0c09a, LAZY = 420, QUICK = 210;
const made = (n) => ({ n, title: RECORDS[(n * 7 + 3) % RECORDS.length], by: BANDS[(n * 5) % BANDS.length] }); // as painted on the sleeves: fronts() in src/paint.js
export const idOf = (it) => (it.album ? String(it.album.ratingKey) : `made-${it.n}`);
export function crate(to, { over, play }) {
  const root = new THREE.Group(); root.position.set(...CRATE.at); to.add(root); const basic = (o) => new THREE.MeshBasicMaterial(o), covers = new Map(), sheet = new Image(); let painted = false; sheet.src = 'assets/painted/sleeves.jpg'; sheet.onload = () => { painted = true; for (const c of covers.values()) c.again?.(); };
  let library = null, total = 0, asked = 0, at = 0, moving = false, near = false, up = 0, awake = false, load = null; const want = new Set();
  function fit(g, s, x, y, max) { let q = s; while (q && g.measureText(q).width > max) q = q.slice(0, -1); g.fillText(q === s ? s : `${q.trimEnd()}…`, x, y); }
  function cover(it) { // a square picture of the front. An album's own comes in when it has loaded
    const k = idOf(it); let c = covers.get(k); if (c) { covers.delete(k); covers.set(k, c); return c.map; } const [cv, g] = canvas(512, 512), map = texture(cv); c = { map }; covers.set(k, c); if (covers.size > 24) { const [old, o] = covers.entries().next().value; covers.delete(old); o.map.dispose(); }
    const paint = c.again = () => {
      if (!it.album) { if (painted) { g.drawImage(sheet, it.n % 8 * 256, Math.floor(it.n / 8) * 256, 256, 256, 0, 0, 512, 512); map.needsUpdate = true; } return; }
      const thumb = it.album.thumb || it.album.parentThumb, i = hasArt(thumb) && picture(art(thumb, 512, 512), paint); try { if (i) { square(g, i, 0, 0, 512); map.needsUpdate = true; } } catch { /* a picture it may not read */ }
    }; g.fillStyle = INK.lift; g.fillRect(0, 0, 512, 512); if (it.album) { g.fillStyle = INK.cream; g.font = '900 48px Lato'; fit(g, it.album.title, 36, 236, 440); g.font = '400 38px Lato'; fit(g, it.album.parentTitle || '', 36, 296, 440); } paint(); return map;
  }
  const card = new THREE.BoxGeometry(S, S, .004), face = new THREE.PlaneGeometry(S, S);
  function sleeve(parent) { const g = new THREE.Group(), edge = new THREE.Mesh(card, basic({ color: 0x9c8a6c, transparent: true })), front = new THREE.Mesh(face, basic({ color: LIT, transparent: true })), back = new THREE.Mesh(face, basic({ color: 0x7d6c52, transparent: true })); front.position.z = .0026; back.position.z = -.0026; back.rotation.y = Math.PI; g.add(edge, front, back); parent.add(g); return { g, front, clear(v) { for (const m of g.children) m.material.opacity = v; g.visible = v > .01; } }; }
  const dress = (s, it) => { s.front.material.map = cover(it); s.front.material.needsUpdate = true; };
  // ---- what is in it. The front one, and the one that shows when that has gone
  const item = (i) => { if (!library) return made(((i % MANY) + MANY) % MANY); const j = ((i % total) + total) % total; if (!library[j]) more(j); return library[j] ? { album: library[j] } : null; }, two = [0, 1].map((j) => { const lean = new THREE.Group(); lean.position.set(0, 0, j * -.014); root.add(lean); const s = sleeve(lean); s.g.position.y = S / 2; return { lean, ...s }; });
  const words = (it) => (it?.album ? [it.album.title, it.album.parentTitle || ''] : it ? [it.title, it.by] : ['…', '']);
  const pose = (t) => { const { lean, clear } = two[0], e = ease(t); lean.rotation.x = CRATE.tip + 1.45 * e; lean.position.y = .15 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) + up * .045; lean.position.z = .1 * e; clear(1 - Math.max(0, (t - .55) / .45)); };
  // the card behind them: what is in front, and the arrows
  const W = 1000, H = 250, ui = panel(W, H, .75), sign = new THREE.Group(), glass = new THREE.Mesh(new THREE.PlaneGeometry(CRATE.card.w, CRATE.card.w * H / W), basic({ map: ui.map })); sign.position.set(...CRATE.card.p); sign.rotation.x = CRATE.card.tip; { const h = CRATE.card.w * H / W, f = new THREE.Mesh(new THREE.BoxGeometry(CRATE.card.w + .014, h + .014, .008), basic({ color: 0x5a3d1c })); f.position.z = -.006; sign.add(f, glass); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.0035, .0035, .34, 8), basic({ color: 0x4a3216 })); p.position.set(s * .13, -h / 2 - .16, -.01); sign.add(p); } }
  glass.userData = { kind: 'panel', rows: ui.rows, size: [CRATE.card.w, CRATE.card.w * H / W] }; root.add(sign);
  const grab = new THREE.Mesh(new THREE.BoxGeometry(S + .04, S + .06, .16), basic({ visible: false })); grab.position.set(0, S / 2 + .02, -.01); grab.userData = { kind: 'crate' }; root.add(grab);
  function write() { const it = item(at), [a, b] = words(it); ui.clear(INK.deep); ui.button('', 14, 40, 150, 170, () => flip(-1), { icon: 'last' }); ui.button('', W - 164, 40, 150, 170, () => flip(1), { icon: 'next' }); ui.text(a, W / 2, 118, { size: 60, weight: 900, align: 'center', max: 620, color: INK.gold }); ui.text(b, W / 2, 188, { size: 48, weight: 400, align: 'center', max: 620 }); ui.done(); }
  function draw() { two.forEach((s, j) => { const it = item(at + j); s.clear(it ? 1 : 0); if (it) dress(s, it); }); two[1].lean.rotation.x = CRATE.tip; pose(0); if (!item(at)) two[0].clear(0); write(); me.changed(); }
  let next = 0; async function flip(d, quick = false) { // one more pressed while it is turning is done straight after
    if (moving) { next = d; return; } moving = true; door('flick', quick ? .22 : .3); if (d < 0) { at--; draw(); pose(1); } await over(quick ? QUICK : LAZY, (t) => pose(d > 0 ? t : 1 - t)); if (d > 0) at++; moving = false; draw(); if (next) { const n = next; next = 0; flip(n, true); }
  }
  // ---- whose records these are
  const more = (j) => { const from = Math.floor(j / 40) * 40; if (want.has(from) || !load) return; want.add(from); const mine = asked; load(from, 40).then((r) => { if (mine !== asked) return; total = r.total; library ||= []; r.items.forEach((a, i) => { library[from + i] = a; }); if (!moving) draw(); }).catch(() => want.delete(from)); };
  async function mine() { const run = ++asked; want.clear(); try { const lib = ((await get('/library/sections')).Directory || []).find((d) => d.type === 'artist'); if (!lib || run !== asked) return; load = page(`/library/sections/${lib.key}/all`, { type: 9, sort: 'viewCount:desc' }); const r = await load(0, 40); if (run !== asked || !r.total) return; want.add(0); library = r.items; total = r.total; at = 0; if (!moving) draw(); } catch { /* the made-up ones stay */ } }
  function wake() { if (awake) return; awake = true; let was = ''; const look = () => { if (plex.status === was) return; const before = was; was = plex.status; if (was === 'in') mine(); else if (before === 'in') { asked++; library = null; load = null; total = 0; at = 0; draw(); } }; onPlex(look); look(); } // nothing is asked for until you are down there
  const me = { hits: [grab, glass], root, grab, glass, flip, wake, cover, changed() {}, front: two[0].front, play() { const it = item(at); if (it && !moving) play(it); }, take() { up = 0; flip(1); }, get item() { return item(at); }, get at() { return at; }, get total() { return total; }, get moving() { return moving; }, words: () => words(item(at)),
    tick(dt, pointed) { near = pointed; const to = near && !moving ? 1 : 0; if (up !== to) { up = to ? Math.min(1, up + dt * 7) : Math.max(0, up - dt * 7); if (!moving && item(at)) pose(0); me.changed(); } } }; // the front one lifts a little when you point at it
  draw(); return me;
}
