import * as THREE from 'three';
import { CDS, CDS2, CDS3, VINYL, CRATE } from './plan.js';
import { canvas, texture } from './canvas.js';
import { picture, square, clock } from './panel.js';
import { TUNES } from './tunes.js';
import { crate as makeCrate, idOf } from './crate.js';
import { door } from './sounds.js';

// The things that play: a CD player with the myStereo screen over it, in the shop and again in the room behind the bar, and the turntable in the bar, with a crate of records beside it. They all work the one music in src/music.js.
// Neither starts by itself: the disc goes in and the drawer shuts first, and it opens and shuts again between songs. Downstairs the record comes out of its sleeve. music.ritual waits for them.
const V = (...a) => new THREE.Vector3(...a), ease = (t) => t * t * (3 - 2 * t), DRAWER = 950, SWAP = 520, READ = 420, BACK = 750, OUT = 1050; // in ms: the drawer, one way; one disc for another; finding the first song; a record into its sleeve, and out of one
export function players(scene, group, music, { over }) {
  const plain = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o }), stands = ({ at, ry }, zone) => { const g = new THREE.Group(); g.position.set(...at); g.rotation.y = ry; g.userData.zone = zone; scene.add(g); return g; }, bar = stands(VINYL, 'bar'), hits = [];
  const screen = (to, w, h, y, x, z, tip, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plain(music.ui.map)); m.position.set(x, y, z); m.rotation.set(tip, ry, 0, 'YXZ'); m.userData = { kind: 'panel', rows: music.ui.rows, size: [w, h] }; to.add(m); hits.push(m); return m; };
  // ---- a CD player: the screen on its stand, and the green window on the player
  const discOf = (m) => (m.house ? 'house' : String(m.parentRatingKey || m.ratingKey));
  function cdPlayer(spec, zone, group) {
  const root = stands(spec, zone);
  { const { screen: { p: [x, y, z], w, tip, ry } } = spec, h = w * .6875; root.screen = screen(root, w, h, y + h / 2 + .05, x, z, tip, ry); root.screen.translateZ(.004); }
  const [dc, dg] = canvas(480, 144), dm = texture(dc), disp = new THREE.Mesh(new THREE.PlaneGeometry(spec.display.w, spec.display.h), plain(dm)); disp.position.set(...spec.display.p); root.add(disp); let said = '';
  const show = (track, time) => { const s = `${track} ${time}`; if (s === said) return; said = s; const g = dg; g.shadowBlur = 0; g.fillStyle = '#04140e'; g.fillRect(0, 0, 480, 144); g.fillStyle = '#5affb0'; g.shadowColor = '#2affa0'; g.shadowBlur = 12; g.font = '700 28px Lato'; g.fillText('TRACK', 24, 44); g.fillText('DISC', 250, 44); g.font = '900 76px Lato'; g.fillText(track, 24, 120); g.fillText(time, 250, 120); dm.needsUpdate = true; };
  // its drawer, and the disc in it, which wears the cover of what it is
  const drawer = group.children.filter((m) => m.userData.zone === zone && m.userData.mat === 'drawer'), [lc, lg] = canvas(384, 384), lm = texture(lc), disc = new THREE.Mesh(new THREE.CircleGeometry(.0595, 48).rotateX(-Math.PI / 2), plain(lm, { transparent: true, color: 0xe8dcc8 })), DM = new THREE.Matrix4(), IN = V(0, 0, -1).applyAxisAngle(V(0, 1, 0), spec.ry); for (const m of drawer) m.matrixAutoUpdate = false; root.add(disc);
  let out = 1, up = 0, loads = 0, wearing = '', state = 'open'; // out: 1 is all the way open, with the disc in reach. up: how far the disc is lifted out
  function drawn() { const { p, far } = spec.drawer, x = (1 - out) * far; DM.makeTranslation(IN.x * x, 0, IN.z * x); for (const m of drawer) { m.matrix.copy(DM); m.matrixWorldNeedsUpdate = true; } disc.position.set(p[0], p[1] + up * .13, p[2] - x); disc.visible = out > .02; disc.material.opacity = 1 - up; }
  function label(m) { // the printed side of a disc
    const g = lg, key = m ? discOf(m) : 'house', c = 192, round = (r) => { g.beginPath(); g.arc(c, c, r, 0, 7); }; wearing = key; const print = (i) => { g.clearRect(0, 0, 384, 384); g.fillStyle = '#c9ccd0'; round(191); g.fill(); g.save(); round(181); g.clip(); if (i) square(g, i, 11, 11, 362); else { g.fillStyle = '#1d3a30'; g.fillRect(0, 0, 384, 384); g.strokeStyle = '#d9b266'; g.lineWidth = 3; round(166); g.stroke(); g.fillStyle = '#e9c983'; g.textAlign = 'center'; g.font = '900 34px Lato'; g.fillText(m?.house || !m ? 'House tunes' : String(m.parentTitle || m.title).slice(0, 18), c, 108); g.font = '400 24px Lato'; g.fillText(m?.house || !m ? 'The Meadows' : String(m.grandparentTitle || '').slice(0, 22), c, 300); } g.restore(); g.fillStyle = '#d8dbde'; round(46); g.fill(); g.fillStyle = '#9a9da2'; round(34); g.fill(); g.globalCompositeOperation = 'destination-out'; round(23); g.fill(); g.globalCompositeOperation = 'source-over'; lm.needsUpdate = true; };
    const url = m && !m.house && music.coverOf(m, 384), come = () => { if (wearing !== key) return; const i = picture(url, come); if (i) try { print(i); } catch { /* a picture it may not read */ } }; print(null); if (url) come();
  }
  async function load(m) { // open, the right disc in, shut
    const mine = ++loads, on = () => mine === loads, slide = async (to) => { if (Math.abs(out - to) < .01) return; const from = out, part = Math.abs(to - from); state = to ? 'open' : 'shut'; if (music.place === zone) door(to ? 'draw' : 'drawin', .34, DRAWER / 1000 * part); await over(DRAWER * part, (t) => { if (on()) { out = from + (to - from) * ease(t); drawn(); } }); };
    await slide(1); if (!on()) return; if (up > 0 || wearing !== discOf(m)) { const from = up; if (wearing !== discOf(m)) { await over(SWAP / 2 * (1 - from), (t) => { if (on()) { up = from + (1 - from) * ease(t); drawn(); } }); if (!on()) return; up = 1; label(m); } const high = up; await over(SWAP, (t) => { if (on()) { up = high * (1 - ease(t)); drawn(); } }); } else await over(180, () => {}); if (!on()) return;
    await slide(0); if (!on()) return; state = 'read'; await over(READ, () => {}); if (on()) state = '';
  }
  root.updateMatrixWorld(true); show('--', '-:--'); label(null); drawn();
  return {
    root, disc, get says() { return said; }, get drawer() { return out; }, get lifted() { return up; }, get wears() { return wearing; },
    dress(m) { if (wearing === discOf(m)) label(m); }, // its picture has come
    ritual(m) { if (music.place === zone) return load(m); loads++; out = up = 0; state = ''; if (wearing !== discOf(m)) label(m); drawn(); return null; },
    tick(on) { root.visible = on; const cd = music.home === zone && music.song; if (!cd && out < 1 && state === '') { state = 'open'; loads++; out = 1; up = 0; drawn(); } // the music has moved to another player, so this one is waiting again
      if (on) show(cd ? String(music.number).padStart(2, '0') : '--', cd ? (state === 'open' ? 'OPEN' : state ? 'READ' : clock(music.time)) : '-:--'); },
  };
  }
  const cds = { shop: cdPlayer(CDS, 'shop', group), den: cdPlayer(CDS2, 'den', group) }; // and one in the room underneath, once that has come: below()
  // ---- the bar: the record goes round, the sleeve of what is on stands beside it, and a screen stands behind it while you choose
  const record = group.children.find((m) => m.userData.zone === 'bar' && m.userData.mat === 'vinyl'), mid = bar.localToWorld(V(...VINYL.disc)), M = new THREE.Matrix4(), R = new THREE.Matrix4(); if (record) record.matrixAutoUpdate = false; let turn = 0, spin = 0, away = 0, puts = 0, onDeck = '', busy = false; // away: 0 on the turntable, 1 in the sleeve
  const [sc, sg] = canvas(512, 512), sm = texture(sc), { p: sp, w: sw, h: sh, tip: st } = VINYL.sleeve, sleeve = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), plain(sm, { color: 0xd8b48c })); sleeve.position.set(...sp); sleeve.rotation.x = st; sleeve.translateZ(.004); bar.add(sleeve); sleeve.visible = false; sleeve.userData = { kind: 'deck', size: [sw, sh] };
  const list = new THREE.Group(); { const w = .62, h = w * .6875, f = new THREE.Mesh(new THREE.BoxGeometry(w + .03, h + .03, .016), new THREE.MeshBasicMaterial({ color: 0x0b0806 })); f.position.z = -.011; list.add(f); list.screen = screen(list, w, h, 0, 0, 0, 0); list.position.set(.075, 1.06, .1); list.rotation.x = -.1; bar.add(list); list.visible = false; }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(.5, .16, .4), new THREE.MeshBasicMaterial({ visible: false })); deck.position.set(...VINYL.deck); deck.userData = { kind: 'deck', size: [.5, .16, .4] }; bar.add(deck); hits.push(deck, sleeve); let art = '', from = null; // from: what was taken out of the crate, until something else is on
  function dress() { // the sleeve of what is on
    const m = music.song, own = m?.house && from && !from.album ? from : null, url = own ? '' : music.cover(512), key = `${own ? idOf(own) : m?.house ? 'house' : m?.parentRatingKey || m?.ratingKey} ${url}`; if (key === art || busy) return; art = key; sleeve.visible = false; if (!m || (m.house && !own)) return;
    if (own) { sg.drawImage(crate.cover(own).image, 0, 0, 512, 512); sm.needsUpdate = true; sleeve.visible = true; return; } const done = () => { const i = url && picture(url, done); if (!i || key !== art) return; try { square(sg, i, 0, 0, 512); sm.needsUpdate = true; sleeve.visible = true; } catch { /* a picture it may not read */ } }; done();
  }
  const nest = bar.localToWorld(V(sp[0], sp[1] + .005, sp[2] - .012)), pos = V(), tilt = new THREE.Matrix4(), aside = new THREE.Matrix4().makeRotationY(VINYL.ry), asideBack = new THREE.Matrix4().makeRotationY(-VINYL.ry);
  const gloss = record?.material.uniforms?.rough, dull = gloss?.value;
  function lay() { if (!record) return; const e = ease(away); pos.lerpVectors(mid, nest, e); pos.y += Math.sin(e * Math.PI) * .14; tilt.copy(aside).multiply(R.makeRotationX(e * (Math.PI / 2 + st))).multiply(asideBack); record.matrix.copy(M.makeTranslation(pos)).multiply(tilt).multiply(R.makeRotationY(turn)).multiply(R.makeTranslation(-mid.x, -mid.y, -mid.z)); record.matrixWorldNeedsUpdate = true; if (gloss) gloss.value = dull + (1 - dull) * Math.min(1, e * 4); } // in the air it would catch every lamp at once, so it is duller there
  const flyer = new THREE.Mesh(new THREE.PlaneGeometry(.305, .305), plain(null, { color: 0xe0c09a, side: THREE.DoubleSide })); flyer.visible = false; bar.add(flyer);
  const crate = makeCrate(bar, { over, play(it) { if (onDeck === idOf(it) && music.song && music.home === 'bar') { music.toggle(); return; } door('sleeve', .3); const take = { ...it, fresh: true }; from = take; if (it.album) music.playAlbum(it.album); else music.playHouse(TUNES[it.n % TUNES.length]); } }); hits.push(...crate.hits);
  async function change(m) { // the old one back in its sleeve, the new sleeve up beside it, and its record out and down
    const mine = ++puts, on = () => mine === puts, picked = from?.fresh ? from : null; if (picked) picked.fresh = false; else from = null; onDeck = picked ? idOf(picked) : discOf(m); busy = true; const was = away; if (music.place === 'bar') door('sleeve', .22);
    const carry = async () => { if (!picked) return; const a = V(...CRATE.at).add(V(0, .19, .0)), b = V(sp[0], sp[1], sp[2] + .012); flyer.material.map = crate.cover(picked); flyer.material.needsUpdate = true; flyer.visible = true; crate.take(); await over(BACK, (t) => { if (!on()) return; const e = ease(t); flyer.position.lerpVectors(a, b, e); flyer.position.y += Math.sin(e * Math.PI) * .2; flyer.position.z += Math.sin(e * Math.PI) * .12; flyer.rotation.x = CRATE.tip + (st - CRATE.tip) * e; }); };
    await Promise.all([over(BACK, (t) => { if (on()) { away = was + (1 - was) * t; lay(); } }), carry()]); if (!on()) return; away = 1; lay(); busy = false; dress(); setTimeout(() => { if (on()) flyer.visible = false; }, 60); busy = true; await over(140, () => {}); if (!on()) return; if (music.place === 'bar') door('sleeve', .22);
    await over(OUT, (t) => { if (on()) { away = 1 - t; lay(); } }); if (!on()) return; away = 0; lay(); busy = false; if (music.place === 'bar') door('needle', .3); await over(500, () => {});
  }
  music.ritual = (m, home) => { // what has to happen before this can be heard: a promise, or nothing
    if (cds[home]) return cds[home].ritual(m);
    const fresh = from?.fresh, same = !fresh && (onDeck === discOf(m) || (m.house && onDeck.startsWith('made-')) || (from?.album && String(from.album.ratingKey) === discOf(m))); if (same) return null; if (music.place !== 'bar') { onDeck = discOf(m); from = null; return null; } return change(m);
  };
  music.arrive = (t, sleeveOnly) => { // the same, for what a friend put on. Nothing waits for it: it is only to be seen
    const m = t.song, z = t.home; if (sleeveOnly) { cds[z]?.dress(m); return; } if (cds[z]) { cds[z].ritual(m); return; } if (z !== 'bar') return; const it = Number.isInteger(t.made) ? { n: t.made, title: '', by: '' } : null, id = it ? idOf(it) : discOf(m); if (id === onDeck) return; from = it && { ...it, fresh: music.place === 'bar' }; if (music.place === 'bar') change(m); else onDeck = id;
  };
  bar.updateMatrixWorld(true); lay();
  return {
    hits, cds, below(g) { cds.deep ||= cdPlayer(CDS3, 'deep', g); return cds.deep.root.screen; }, list, record, deck, sleeve, shop: cds.shop.root, bar, crate, disc: cds.shop.disc, flyer, get spin() { return spin; }, get says() { return cds.shop.says; }, get drawer() { return cds.shop.drawer; }, get lifted() { return cds.shop.lifted; }, get wears() { return cds.shop.wears; }, get away() { return away; }, get onDeck() { return onDeck; }, get made() { return music.home === 'bar' && from && !from.album ? from.n : null; }, get changing() { return busy; },
    press() { list.visible = !list.visible; return list.visible; }, // the turntable
    tick(dt, on, pointed) { for (const z in cds) cds[z].tick(on.has(z)); bar.visible = on.has('bar'); if (bar.visible) { crate.wake(); crate.tick(dt, pointed); } const go = music.sounding && music.home === 'bar' && !busy; spin += ((go ? 1 : 0) - spin) * Math.min(1, dt * (busy ? 5 : 1.4)); if (record && bar.visible && spin > .002) { turn = (turn - spin * dt * 3.49) % (Math.PI * 2); lay(); } // 33 and a third
      if (bar.visible) dress(); },
    open: (m) => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; }, TUNES,
  };
}
