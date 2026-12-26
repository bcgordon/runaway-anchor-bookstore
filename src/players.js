import * as THREE from 'three';
import { CDS, VINYL } from './plan.js';
import { canvas, texture } from './canvas.js';
import { art as _art } from './plex.js';
import { picture, square, clock } from './panel.js';
import { TUNES } from './tunes.js';

// The two things that play: the CD player in the shop, with the myStereo screen over it, and the turntable in the bar. Both work the one music in src/music.js.
void _art; const V = (...a) => new THREE.Vector3(...a);
export function players(scene, group, music) {
  const plain = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o }), stands = ({ at, ry }, zone) => { const g = new THREE.Group(); g.position.set(...at); g.rotation.y = ry; g.userData.zone = zone; scene.add(g); return g; }, shop = stands(CDS, 'shop'), bar = stands(VINYL, 'bar'), hits = [];
  const screen = (to, w, h, y, x, z, tip) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plain(music.ui.map)); m.position.set(x, y, z); m.rotation.x = tip; m.userData = { kind: 'panel', rows: music.ui.rows, size: [w, h] }; to.add(m); hits.push(m); return m; };
  // ---- the shop: the screen on its stand, and the green window on the player
  { const { screen: { p: [x, y, z], w, tip } } = CDS, h = w * .6875; shop.screen = screen(shop, w, h, y + h / 2 + .05, x, z, tip); shop.screen.translateZ(.004); }
  const [dc, dg] = canvas(480, 144), dm = texture(dc), disp = new THREE.Mesh(new THREE.PlaneGeometry(CDS.display.w, CDS.display.h), plain(dm)); disp.position.set(...CDS.display.p); shop.add(disp); let said = '';
  const show = (track, time) => { const s = `${track} ${time}`; if (s === said) return; said = s; const g = dg; g.shadowBlur = 0; g.fillStyle = '#04140e'; g.fillRect(0, 0, 480, 144); g.fillStyle = '#5affb0'; g.shadowColor = '#2affa0'; g.shadowBlur = 12; g.font = '700 28px Lato'; g.fillText('TRACK', 24, 44); g.fillText('DISC', 250, 44); g.font = '900 76px Lato'; g.fillText(track, 24, 120); g.fillText(time, 250, 120); dm.needsUpdate = true; };
  // ---- the bar: the record goes round, the sleeve of what is on stands beside it, and a screen stands behind it while you choose
  const record = group.children.find((m) => m.userData.zone === 'bar' && m.userData.mat === 'vinyl'), mid = bar.localToWorld(V(...VINYL.disc)), M = new THREE.Matrix4(), R = new THREE.Matrix4(); if (record) record.matrixAutoUpdate = false; let turn = 0, spin = 0;
  const [sc, sg] = canvas(512, 512), sm = texture(sc), { p: sp, w: sw, h: sh, tip: st } = VINYL.sleeve, sleeve = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), plain(sm, { color: 0xd8b48c })); sleeve.position.set(...sp); sleeve.rotation.x = st; sleeve.translateZ(.004); bar.add(sleeve); sleeve.visible = false; sleeve.userData = { kind: 'deck', size: [sw, sh] };
  const list = new THREE.Group(); { const w = .62, h = w * .6875, f = new THREE.Mesh(new THREE.BoxGeometry(w + .03, h + .03, .016), new THREE.MeshBasicMaterial({ color: 0x0b0806 })); f.position.z = -.011; list.add(f); list.screen = screen(list, w, h, 0, 0, 0, 0); list.position.set(.02, 1.06, .1); list.rotation.x = -.1; bar.add(list); list.visible = false; }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(.5, .16, .4), new THREE.MeshBasicMaterial({ visible: false })); deck.position.set(...VINYL.deck); deck.userData = { kind: 'deck', size: [.5, .16, .4] }; bar.add(deck); hits.push(deck, sleeve); let art = '';
  function dress() { // the sleeve of what is on
    const m = music.song, url = music.cover(512), key = `${m?.ratingKey} ${url}`; if (key === art) return; art = key; sleeve.visible = false; if (!m || m.house) return; const done = () => { const i = url && picture(url, done); if (!i || key !== art) return; try { square(sg, i, 0, 0, 512); sm.needsUpdate = true; sleeve.visible = true; } catch { /* a picture it may not read */ } }; done();
  }
  for (const g of [shop, bar]) g.updateMatrixWorld(true); show('--', '-:--');
  return {
    hits, list, record, deck, sleeve, shop, bar, get spin() { return spin; }, get says() { return said; },
    press() { list.visible = !list.visible; return list.visible; }, // the turntable
    tick(dt, on) { shop.visible = on.has('shop'); bar.visible = on.has('bar'); const go = music.playing && music.home === 'bar'; spin += ((go ? 1 : 0) - spin) * Math.min(1, dt * 1.4); if (record && bar.visible && spin > .002) { turn = (turn - spin * dt * 3.49) % (Math.PI * 2); record.matrix.copy(M.makeTranslation(mid).multiply(R.makeRotationY(turn)).multiply(R.makeTranslation(-mid.x, -mid.y, -mid.z))); record.matrixWorldNeedsUpdate = true; } // 33 and a third
      const cd = music.home === 'shop' && music.song; if (shop.visible) show(cd ? String(music.number).padStart(2, '0') : '--', cd ? clock(music.time) : '-:--'); if (bar.visible) dress(); },
    open: (m) => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; }, TUNES,
  };
}
