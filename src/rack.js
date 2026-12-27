import * as THREE from 'three';
import { CDS, RACK } from './plan.js';
import { plex, onPlex, get, page, art, hasArt } from './plex.js';
import { TUNES } from './tunes.js';
import { door } from './sounds.js';

// The two shelves over the CD player in the shop, with an album standing in every place, and the button under them that shuffles them. Press an album to play it.
// Signed in to Plex, they are the visitor's own, picked at random from the library that myStereo uses. Until then they are made up, and play the house tunes.
// They are part of the room (src/world/shop.js), so its lamps light them like everything else. Only what is printed on them changes, and all of it is one picture.
const { size, gap, from, across, up, z, lean, sheet: [COLS, ROWS, DOTS], plate } = RACK, N = across * up.length, SLOW = 5000, FADE = 380, DIM = .1; // SLOW: how long to wait for the covers, in ms
const paper = '#27443b', ink = '#f6eedd', mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function rack(scene, group, music, { over, say }) {
  const mat = group.children.find((m) => m.userData.mat === 'rack').material, { map, tint } = mat.uniforms, made = map.value, full = tint.value.clone(), root = new THREE.Group(), hits = []; root.position.set(...CDS.at); root.rotation.y = CDS.ry; scene.add(root);
  let list = Array.from({ length: N }, (_, n) => ({ n })), any = null, busy = false, asked = 0, awake = false, light = 1; // any: asks for so many albums, in any order, once we know whose
  const id = (it) => (it.album ? String(it.album.ratingKey) : `made-${it.n}`), dim = (to) => { const was = light; return over(FADE, (t) => { light = was + (to - was) * t; tint.value.copy(full).multiplyScalar(light); }); };
  // ---- one picture of all of them: `ready` once every cover is on it
  function print(items) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = COLS * DOTS; c.height = ROWS * DOTS; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let later = 0; const line = (s, x, y, max) => { let q = String(s || ''); if (g.measureText(q).width > max) { while (q && g.measureText(`${q}…`).width > max) q = q.slice(0, -1); q = `${q.trimEnd()}…`; } g.fillText(q, x, y); };
    const ready = Promise.all(items.map((it, i) => { const x = i % COLS * DOTS, y = Math.floor(i / COLS) * DOTS;
      if (!it.album) { const k = made.image.width / COLS; g.drawImage(made.image, it.n % COLS * k, Math.floor(it.n / COLS) * k, k, k, x, y, DOTS, DOTS); return null; }
      g.fillStyle = paper; g.fillRect(x, y, DOTS, DOTS); g.fillStyle = ink; g.font = '900 32px Lato'; line(it.album.title, x + 22, y + 148, DOTS - 44); g.font = '400 25px Lato'; line(it.album.parentTitle, x + 22, y + 188, DOTS - 44); const thumb = it.album.thumb || it.album.parentThumb; if (!hasArt(thumb)) return null;
      return new Promise((ok) => { const p = new Image(); p.crossOrigin = 'anonymous'; p.onerror = ok; p.onload = () => { const m = Math.min(p.naturalWidth, p.naturalHeight); if (m) g.drawImage(p, (p.naturalWidth - m) / 2, (p.naturalHeight - m) / 2, m, m, x, y, DOTS, DOTS); ok(); if (map.value === t) { clearTimeout(later); later = setTimeout(() => { if (map.value === t) { t.needsUpdate = true; over(1, () => {}); } }, 300); } }; p.src = art(thumb, DOTS, DOTS); }); }));
    return { t, ready };
  }
  async function hang(items, run) { // the light on them goes down, and comes up on the new ones
    const next = items ? print(items) : { t: made }; await Promise.race([next.ready, new Promise((ok) => setTimeout(ok, SLOW))]); const gone = () => run !== asked; if (gone()) { next.t.dispose(); return; }
    await dim(DIM); if (gone()) { next.t.dispose(); return; } if (map.value !== made && map.value !== next.t) map.value.dispose(); map.value = next.t; list = items || Array.from({ length: N }, (_, n) => ({ n })); await dim(1);
  }
  const change = async (what, sorry) => { const run = ++asked; busy = true; try { const items = await what(); if (run === asked) await hang(items, run); } catch { if (run === asked) { say?.(sorry); await dim(1); } } finally { if (run === asked) busy = false; } };
  const albums = async () => { const { items } = await any(0, N); if (!items.length) throw new Error('no albums'); return Array.from({ length: N }, (_, i) => ({ album: items[i % items.length] })); };
  function shuffle() { if (busy) return null; door('flick', .3); return change(() => { dim(.45); return any ? albums() : mix(list); }, 'Your albums didn’t answer just now. Try again in a moment.'); }
  async function mine() { await change(async () => { const lib = ((await get('/library/sections')).Directory || []).find((d) => d.type === 'artist'); if (!lib) throw new Error('no music'); any = page(`/library/sections/${lib.key}/all`, { type: 9, sort: 'random' }); return albums(); }, 'Your albums didn’t load. Press Shuffle to try again.'); }
  function wake() { if (awake) return; awake = true; let was = ''; const look = () => { if (plex.status === was) return; const before = was; was = plex.status; if (was === 'in') mine(); else if (before === 'in') { any = null; change(() => null); } }; onPlex(look); look(); } // nothing is asked for until you are near the shop
  function play(i) { const it = list[i], on = music.song; if (on && music.home === 'shop' && (it.album ? String(on.parentRatingKey) === id(it) : on.house && on === TUNES[it.n % TUNES.length])) { music.toggle(); return; } if (it.album) music.playAlbum(it.album); else music.playHouse(TUNES[it.n % TUNES.length]); }
  // ---- what you point at: one shelf, the other, and the button
  const sheer = new THREE.MeshBasicMaterial({ visible: false }), pane = (w, h, rows) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sheer); m.userData = { kind: 'panel', rows, size: [w, h] }; root.add(m); hits.push(m); return m; }, wide = (across - 1) * gap + size;
  up.forEach((y, k) => { const m = pane(wide, size, Array.from({ length: across }, (_, i) => ({ left: i * gap / wide, right: (i * gap + size) / wide, top: 0, bottom: 1, go: () => play(k * across + i) }))); m.position.set(from + (across - 1) * gap / 2, y + Math.cos(lean) * size / 2, z - Math.sin(lean) * size / 2 + .003); m.rotation.x = -lean; });
  { const m = pane(plate.w, plate.h, [{ left: 0, right: 1, top: 0, bottom: 1, go: shuffle }]); m.position.set(plate.at[0], plate.at[1], plate.at[2] + .009); } root.updateMatrixWorld(true);
  return { hits, wake, shuffle, play, get list() { return list; }, get own() { return !!any; }, get busy() { return busy; }, get light() { return light; } };
}
