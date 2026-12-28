import * as THREE from 'three';
import { panel, picture, clock, INK } from './panel.js';
import { plex, onPlex, signIn, cancel, signOut, wake, get, page, art, plain, fileUrl, piecesUrl, stopPieces, report, seen } from './plex.js';
import { material, RANGE, LOW } from './mats.js';
import { ROLL, HEAD } from './plan.js';
import { door } from './sounds.js';
import reel from './film/sunday.mp4?url';

// The big screen in the bar. It is hidden inside the last beam. Turn the marble head on the low bookcase to face it and it rolls down before the records, and shows videos from the visitor's own Plex, the same ones myStereo plays. Taken from the first Runaway Anchor (its wall, and the roller in its den).
// The beam and the head are part of the room (src/world/below.js). The rest is made here, so changing it needs no new light.
// `menu` is the big picture, `strip` the row of buttons under it, `film` the moving picture that sits just in front.
// While a film plays, its title and the buttons go dark by themselves, so that only the film is left. Move a pointer on the screen and they are back.
const REST = 4000, OUT = 700, IN = 180, SWAY = .035; // how long they stay after the last thing you did, and how long they take to go and to come back, in ms; and how far a hand that is only resting may sway, in radians
const NEXT = 10000, WATCHED = .9; // how long the card with the next episode is up before it starts, in ms; and how much of something you have to have seen for Plex to call it watched
const EDGE = .04, DOWN = 1900, UP = 1300, ease = (t) => t * t * (3 - 2 * t);
export const SAMPLE = { house: true, title: 'A Sunday at The Meadows', url: reel };

// me: { head: the marble one, a list of meshes, say, over, still(): somebody would rather things didn't move, quietMusic, common, zones, clear(solid): get whoever stands there out of the way, ask(what): a word to a friend whose film it is (src/matinee.js), along(): how to go back to it, if you turned away }
export function screen(scene, { head, say, over, still, quietMusic, common, zones, clear, ask = () => {}, along = () => null }) {
  const { w } = ROLL, high = w * 1800 / 2600, low = w * 191 / 2600, long = high + low + EDGE * 2, root = new THREE.Group(), hits = []; root.name = 'screen'; root.position.set(ROLL.x, ROLL.y, ROLL.z); root.rotation.y = Math.PI; scene.add(root);
  const flat = (W, H, z, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial(o)); m.position.z = z; root.add(m); return m; };
  const show = (W, H, at) => { const m = flat(W, H, .006, {}); m.position.y = -EDGE - at; m.visible = false; return m; }, menu = show(w, high, high / 2), strip = show(w, low, high + low / 2), film = show(w, w * 9 / 16, (high + low) / 2); film.position.z = .012;
  const cloth = new THREE.Group(); root.add(cloth); for (const [W, z, c, back] of [[w + EDGE * 2, -.004, 0x0c0b0a], [w - .02, 0, 0x8d7a5e], [w + EDGE * 2, -.008, 0x14110e, true]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, 1).translate(0, -.5, z), new THREE.MeshBasicMaterial({ color: c })); if (back) m.geometry.rotateY(Math.PI).translate(0, 0, 2 * z); cloth.add(m); } // one metre long here, and stretched to how far it is out
  const shade = flat(w, high + low, .009, { color: 0, transparent: true, opacity: 0, depthWrite: false }); shade.position.y = -EDGE - (high + low) / 2; shade.visible = false; shade.renderOrder = 1; // a black sheet between the film and everything else. Fading it costs nothing; painting the buttons again and again would
  // the batten at its foot. Rolled up, it fills the slot in the beam, so that nothing of the screen shows
  const hem = new THREE.Group(); root.add(hem); { const g = new THREE.BoxGeometry(w + EDGE * 2 + .02, .03, .031), n = g.attributes.position.count, code = (v) => (Math.log2(v + 2 ** LOW) - LOW) / RANGE, fill = (name, f) => { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(f, i * 4); g.setAttribute(name, new THREE.BufferAttribute(a, 4)); }; const uv = g.attributes.uv; for (let i = 0; i < n; i++) uv.setXY(i, uv.getY(i) * .03, uv.getX(i) * 2.2);
    fill('tone', [1, 1, 1, 0]); fill('lit', [.5, .3, .16].map(code).concat(1)); fill('aim', [.5, .7, .6, 1]); material('walnut', 'v', zones.bar, common).then((mat) => { const m = new THREE.Mesh(g, mat); m.position.y = .0155; hem.add(m); }).catch(console.error); }
  // the head turns about its own middle, with the light it has at rest
  const TURN = new THREE.Matrix4(), R = new THREE.Matrix4(); for (const m of head) m.matrixAutoUpdate = false;
  let faced = 0; const face = (t) => { faced = t; TURN.makeTranslation(...HEAD.at).multiply(R.makeRotationY(t * HEAD.turn)).multiply(R.makeTranslation(-HEAD.at[0], -HEAD.at[1], -HEAD.at[2])); for (const m of head) { m.matrix.copy(TURN); m.matrixWorldNeedsUpdate = true; } };
  const box = (W, H, D, kind) => { const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial({ visible: false })); m.userData = { kind, size: [W, H, D] }; root.add(m); return m; }, bust = box(.4, .62, .4, 'roll'), front = box(w + EDGE * 2, long, .02, 'wall'); scene.add(bust); bust.position.set(HEAD.at[0], HEAD.at[1] + .29, HEAD.at[2]); front.position.set(0, -long / 2, -.02);
  menu.userData = { kind: 'panel', size: [w, high] }; strip.userData = { kind: 'panel', size: [w, low] }; hits.push(bust);

  const ui = panel(2600, 1800, .75), keys = panel(2600, 191, .8), el = document.createElement('video'); el.crossOrigin = 'anonymous'; el.playsInline = true; el.disableRemotePlayback = true; el.preload = 'auto';
  const moving = new THREE.VideoTexture(el); menu.material.map = ui.map; strip.material.map = keys.map; film.material.map = moving; menu.userData.rows = ui.rows; strip.userData.rows = keys.rows;
  let now = null, hls = null, session = '', pieces = false, resume = 0, told = 0, trouble = '', near = 1, muted = false; // now: the film being shown
  let bare = false, dusk = 0, last = 0, begun = false, before = 0; const spots = [], asleep = [{ left: 0, right: 1, top: 0, bottom: 1, plain: true, go: () => stir() }]; // bare: only the film is showing. dusk: how far the rest has gone dark. last: when you last did something. begun: there is a picture. spots: where each pointer was on the screen. asleep: what the buttons are while you can't see them
  let away = false; const own = () => !!now && !now.house && !now.guest, stir = () => { last = performance.now(); }; // own: whether it comes from your Plex
  let tabs = [], tab = 0, trail = [], list = null, asked = 0, soon = 0, late = 0;
  let after = null, up = null; // after: the episode that follows the one that is on. up: the card that offers it, { at: when it starts by itself, left: the seconds until then }
  const fit = () => { const a = el.videoWidth / el.videoHeight || 16 / 9, A = 16 / 9; film.scale.set(Math.min(1, a / A), Math.min(1, A / a), 1); };

  // ---- rolling it down and up
  let k = 0, turned = 0, goal = false, busy = false;
  const swap = (q, on) => { const i = hits.indexOf(q); if (on && i < 0) hits.push(q); if (!on && i >= 0) hits.splice(i, 1); };
  function set(to) { // how far out it is. All the way, there is a picture on it
    k = to; cloth.visible = k > .002; cloth.scale.y = Math.max(.002, k * long); hem.position.y = -k * long; swap(front, k > .05); for (const m of [menu, strip]) { m.visible = k === 1; swap(m, k === 1); } if (k < 1) film.visible = shade.visible = false;
  }
  async function roll(down = !goal, seen = true) { // seen: you are where it can be seen, and not a friend's hand turning it out of your sight
    if (busy || down === goal) return; const mine = ++turned, on = () => mine === turned; busy = true; if (down) await clear(); else { pause(); } goal = down; if (seen) say(down ? 'The big screen comes down.' : 'The big screen goes back up.');
    const quick = still(); const was = faced; await over(quick ? 60 : 900, (t) => { if (on()) face(was + ((down ? 1 : 0) - was) * ease(t)); }); await over(quick ? 30 : 250, () => {}); if (!down) set(.999); if (seen) door(down ? 'unroll' : 'rollup', .4, (down ? DOWN : UP) / 1000);
    await over(quick ? 60 : down ? DOWN : UP, (t) => { if (on()) set(down ? Math.min(.999, ease(t)) : .999 * (1 - ease(t))); }); set(down ? 1 : 0); busy = false; if (down) begin();
  }

  // ---- choosing something to watch
  const unseen = (m) => (m.leafCount || 0) - (m.viewedLeafCount || 0), done = (m) => (m.leafCount ? unseen(m) <= 0 : !!m.viewCount && !m.viewOffset); // unseen: how many episodes of a show or a season you haven't seen
  const code = (m) => (m.parentIndex != null && m.index != null ? `S${m.parentIndex} E${m.index}` : ''), spelled = (m) => [m.parentIndex ? `Season ${m.parentIndex}` : m.parentIndex === 0 && 'Specials', m.index != null && `episode ${m.index}`].filter(Boolean).join(', ');
  const name = (m) => (m.type === 'episode' && list?.mixed ? m.grandparentTitle : m.type === 'episode' && m.index != null ? `${m.index}. ${m.title}` : m.title);
  const under = (m) => {
    if (m.type === 'episode') return list?.mixed ? [code(m), m.title].filter(Boolean).join(': ') : m.duration ? `${Math.round(m.duration / 60000)} min` : '';
    if (m.type === 'season') return done(m) ? 'All watched' : m.viewedLeafCount ? `${unseen(m)} of ${m.leafCount} left` : `${m.leafCount || 0} episode${m.leafCount === 1 ? '' : 's'}`;
    return [m.year, m.type === 'show' && m.viewedLeafCount > 0 && !done(m) && `${unseen(m)} left`].filter(Boolean).join(', ');
  };
  function open(l) { list = { page: 0, items: null, total: 0, ...l }; turn(list.page); if (list.type) spell(list); }
  async function turn(n) {
    const l = list, size = l.wide ? 6 : 12, mine = ++asked; l.page = n; l.items = null; l.note = ''; l.spelling = false; draw();
    try {
      const r = await l.load(n * size, size); if (mine !== asked) return; if (!r.items.length && n) { turn(0); return; }
      if (l.of && !l.wide && r.total === 1) { open(season(r.items[0], l.of)); return; } // only one season, so straight to its episodes
      l.items = r.items; l.total = r.total; if (!r.items.length) l.note = 'Nothing here yet.';
    } catch (e) { if (mine !== asked) return; l.items = []; l.note = e.say || 'That did not load. Try again.'; } draw();
  }
  // How many there are under each letter, for A to Z. As in src/music.js, it is left out if the counts don't add up to the list.
  async function spell(l) { try { const all = (await get(`/library/sections/${l.section}/firstCharacter`, { type: l.type })).Directory || []; let n = 0; l.letters = all.map((d) => { const at = n; n += Number(d.size); return { title: d.title, at }; }); l.counted = n; if (l === list && !now) draw(); } catch { /* the list works without it */ } }
  const pickTab = (i, n = tabs[i].at || 0) => { tab = i; tabs[i].at = n; trail = []; open(tabs[i].lists[n]); };
  const into = (l) => { trail.push(list); open(l); };
  const kids = async (key) => ((await get(`/library/metadata/${key}/children`, { excludeAllLeaves: 1 })).Metadata || []).filter((m) => m.ratingKey); // all of them. Without the 1, Plex puts an "All episodes" among the seasons
  const inside = (key) => page(`/library/metadata/${key}/children`, { excludeAllLeaves: 1 });
  const season = (m, of) => ({ title: `${m.parentTitle || of.show.title}: ${m.title}`, wide: true, of, load: inside(m.ratingKey), page: of.next?.parentRatingKey === m.ratingKey ? Math.max(0, Math.floor((of.next.index - 1) / 6)) : 0 }); // it opens where you are in it
  async function reach(of) { try { const m = (await get(`/library/metadata/${of.show.ratingKey}`, { includeOnDeck: 1 })).Metadata?.[0]; of.next = [m?.OnDeck?.Metadata || []].flat()[0] || null; if (list?.of === of && !now) draw(); } catch { /* you can still choose one yourself */ } } // the episode you have got to
  async function follows(m) { // the episode after this one, in the same season or the next
    const all = await kids(m.parentRatingKey), i = all.findIndex((x) => x.ratingKey === m.ratingKey); if (i < 0) return null; if (all[i + 1]) return all[i + 1]; if (!m.parentIndex) return null; // nothing comes after the specials
    const more = (await kids(m.grandparentRatingKey)).filter((x) => x.index > m.parentIndex).sort((a, b) => a.index - b.index)[0]; return more ? (await kids(more.ratingKey))[0] || null : null;
  }
  function choose(m) {
    if (m.type === 'show') { const of = { show: m, next: null }; into({ title: m.title, of, load: inside(m.ratingKey) }); reach(of); }
    else if (m.type === 'season') into(season(m, list.of));
    else play(m);
  }
  async function shelves() { // shows first, then movies. A kind with more than one library has a button for each, the biggest first
    try {
      const libs = ((await get('/library/sections')).Directory || []).flatMap((d) => { const type = { movie: 1, show: 2 }[d.type]; return type ? [{ title: d.title, section: d.key, type, load: page(`/library/sections/${d.key}/all`, { type, sort: 'titleSort' }) }] : []; }), count = new Map();
      await Promise.all(libs.map(async (l) => count.set(l, await l.load(0, 0).then((r) => r.total, () => 0))));
      tabs = [...[['Shows', 2], ['Movies', 1]].map(([title, type]) => ({ title, lists: libs.filter((l) => l.type === type).sort((a, b) => count.get(b) - count.get(a)).slice(0, 8) })).filter((t) => t.lists.length), { title: 'Continue Watching', lists: [{ title: 'Continue Watching', mixed: true, load: page('/library/onDeck') }] }]; pickTab(0);
    } catch (e) { list = { title: 'Videos', items: [], note: e.say || 'Your videos did not load. Try again.', load: async () => ({ items: [], total: 0 }) }; tabs = []; draw(); }
  }
  function mark(m, at, length) { // how far you got, on what is on the screen already. Plex hears it from `report`
    const all = length > 0 && at / length > WATCHED, first = all && !m.viewCount, o = all ? { viewOffset: 0, viewCount: (m.viewCount || 0) + (first ? 1 : 0) } : { viewOffset: Math.round(at * 1000) };
    for (const l of [list, ...trail]) for (const x of l?.items || []) { if (x.ratingKey === m.ratingKey) Object.assign(x, o); else if (first && [m.parentRatingKey, m.grandparentRatingKey].includes(x.ratingKey) && x.leafCount) x.viewedLeafCount = (x.viewedLeafCount || 0) + 1; } Object.assign(m, o);
    clearTimeout(late); late = setTimeout(() => { if (now || !list || plex.status !== 'in') return; if (list.mixed) turn(list.page); else if (list.of) reach(list.of); }, 1000); // Plex needs a moment before it can say what comes next
  }
  const begin = () => { wake(); if (plex.status === 'in' && !tabs.length) shelves(); draw(); };
  onPlex(() => { if (plex.status !== 'in') { tabs = []; list = null; trail = []; if (own()) stop(); } else if (goal && !tabs.length) shelves(); draw(); });

  // ---- playing it. What a browser can't play as it is, Plex sends in short pieces, and hls.js puts them together; it is only fetched when it is needed
  let Hls = null; const source = async () => {
    hls?.destroy(); hls = null; begun = false; if (now.house) { el.src = now.url; return; } const m = now; if (now.guest && !now.meta) { el.removeAttribute('src'); const h = await now.reel(el, () => { if (now === m) fail(); }, () => now === m && !m.meta); if (now === m) hls = h; else h?.destroy(); return; } if (!pieces) { el.src = fileUrl(now.meta || now); return; } const url = piecesUrl(now.meta || now, session); el.removeAttribute('src');
    try { Hls ||= (await import('hls.js/light')).default; } catch { if (now === m) fail(); return; } if (now !== m) return; if (Hls.isSupported()) { hls = new Hls({ maxBufferLength: 40 }); hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); }); hls.loadSource(url); hls.attachMedia(el); } else el.src = url;
  };
  function play(m, same = false) { // same: the next episode, which stays silent if the one before it was
    if (now) stop(false); now = m; trouble = ''; pieces = !m.house && (m.meta ? !plain(m.meta) : !m.guest && !plain(m)); session = `${Date.now()}-${m.ratingKey}`; resume = (m.viewOffset || 0) / 1000; told = 0; muted = same && muted; el.playbackRate = 1; if (!muted && !m.guest) quietMusic(); source().then(go); if (!pieces) go(); film.visible = k === 1; if (!m.guest) say(`Now showing: ${m.type === 'episode' ? `${m.grandparentTitle}: ` : ''}${m.title}.`); draw();
    if (own() && m.type === 'episode') follows(m).then((n) => { if (now !== m) return; after = n; if (!bare) drawKeys(); }).catch(() => {});
  }
  const advance = () => { stir(); if (after) play(after, true); }, hold = () => { if (up) { up.at = Infinity; up.left = 0; drawKeys(); } }, pause = () => { if (now?.guest) return; if (now && !el.paused) el.pause(); hold(); }; // hold: the next episode waits until you press play
  const go = () => { if (now && el.getAttribute('src') || hls) el.play().catch((e) => { if (e.name === 'NotAllowedError') { trouble = 'Press play to start.'; draw(); } }); };
  function stop(redraw = true) { if (!now) return; if (own() && el.currentTime > 0) mark(now, el.currentTime, el.duration); if (own() && plex.server) { report(now, 'stopped', el.currentTime, el.duration, session); if (pieces) stopPieces(session); } if (now.meta && pieces) stopPieces(session, null, now.meta); now = after = up = null; hls?.destroy(); hls = null; el.pause(); el.removeAttribute('src'); el.load(); film.visible = false; if (redraw) draw(); }
  function fail() { if (!now) return;
    if (now.meta) { if (pieces) stopPieces(session, null, now.meta); if (pieces && ++now.tries > 1) { now.meta = null; now.tries = 0; pieces = false; } else { pieces = true; session = `${Date.now()}-${now.meta.ratingKey}`; } } // a friend's, from your own Plex: as it is, then in pieces, and then from them
    else if (now.guest && !now.house && ++now.tries < 4) { /* once more */ } else now.over = true; if (now.guest && !now.house && !now.over) { const m = now; setTimeout(() => { if (now === m) source().then(go); }, now.meta ? 300 : 1500); return; }
    if (own() && !pieces) { pieces = true; resume = el.currentTime || resume; source().then(go); return; } trouble = now.house ? 'The sample can’t play in this window.' : `This one won’t play here${now.guest && now.why ? `: your friend’s Plex would not make a second copy of it (${now.why})` : ''}.`; film.visible = false; draw(); }
  const skip = (s) => { stir(); if (now?.guest) { ask(s < 0 ? 'back' : 'ahead'); return; } if (up && s > 0) { advance(); return; } if (isFinite(el.duration)) { el.currentTime = Math.max(0, Math.min(el.duration - 1, el.currentTime + s)); if (up) { up = null; go(); draw(); } else drawKeys(); } };
  const toggle = () => { stir(); if (now?.guest && !trouble) { ask(el.paused ? 'play' : 'pause'); return; } if (up) { advance(); return; } trouble = ''; if (el.paused) go(); else el.pause(); };
  function sound(yes) { stir(); muted = !yes; if (yes) quietMusic(); drawKeys(); }
  el.addEventListener('loadedmetadata', () => { if (resume > 30 && resume < el.duration - 30) el.currentTime = resume; resume = 0; fit(); drawKeys(); });
  el.addEventListener('error', () => { if (now && el.getAttribute('src')) fail(); });
  for (const e of ['play', 'pause']) el.addEventListener(e, () => { if (!now) return; stir(); if (e === 'play') { trouble = ''; if (!muted && !now.guest) quietMusic(); } if (own()) report(now, e === 'play' ? 'playing' : 'paused', el.currentTime, el.duration, session); draw(); });
  el.addEventListener('ended', () => { if (!now || now.guest) return; if (own()) seen(now); if (!after) { stop(); return; } mark(now, 1, 1); up = { at: performance.now() + NEXT, left: 0 }; draw(); });

  // ---- drawing
  function drawKeys() {
    keys.clear(now ? '#000' : INK.deep); keys.button('Roll it up', 30, 22, 400, 147, () => roll(false), { size: 70 }); if (now) keys.button('Videos', 460, 22, 400, 147, () => { stop(); begin(); }, { size: 76 });
    if (now) { keys.button('', 1000, 22, 200, 147, toggle, { icon: el.paused ? 'play' : 'pause' }); keys.button('Back 10', 1225, 22, 290, 147, () => skip(-10), { size: 62 }); keys.button('Ahead 30', 1540, 22, 310, 147, () => skip(30), { size: 62 }); if (after) keys.button('Next', 1875, 22, 170, 147, advance, { size: 56 });
      keys.button(muted ? 'Sound off' : 'Sound on', after ? 2065 : 1875, 22, after ? 290 : 330, 147, () => sound(muted), { size: after ? 56 : 62, on: !muted }); keys.text(up ? (up.left ? `in ${up.left}` : '') : clock(el.currentTime), 2560, 118, { size: after ? 56 : 68, align: 'right' }); }
    else if (along()) keys.button('Back to the film together', 460, 22, 900, 147, () => along()?.(), { size: 66, on: true }); if (!now) keys.text(plex.status === 'in' ? plex.server.name : '', 2560, 118, { size: 60, weight: 400, align: 'right', color: INK.soft, max: 1500 });
    keys.done(); changed = true;
  }
  function draw() {
    drawKeys(); film.visible = !!now && !up && !trouble && k === 1; const { W, H } = ui;
    if (up) { drawNext(); ui.done(); return; }
    if (now) {
      ui.clear('#000'); ui.zone(0, 0, W, H, toggle, { plain: true }); if (trouble) ui.text(trouble, W / 2, 1020, { size: 90, align: 'center' }); // the film is in the middle, with the title over it and the buttons under it
      ui.text(now.type === 'episode' ? `${now.grandparentTitle}: ${now.title}` : now.title, 60, 130, { size: 92, weight: 900, max: W - 120 }); ui.text(now.guest ? `From ${now.who === 'Your friend' ? 'your friend' : now.who}` : now.house ? 'A sample made for this screen' : [now.type === 'episode' ? spelled(now) : now.year, now.duration && `${Math.round(now.duration / 60000)} min`].filter(Boolean).join(', '), 60, 215, { size: 60, weight: 400, color: INK.soft });
      ui.done(); return;
    }
    ui.clear();
    if (plex.status !== 'in') { drawDoor(); ui.done(); return; }
    const libs = trail.length ? [] : tabs[tab]?.lists || [], two = libs.length > 1, top = two ? 325 : 205; // two: a second row of buttons, one for each library of this kind
    if (trail.length) { const n = list.of?.next; ui.button('Back', 50, 40, 260, 130, () => { asked++; list = trail.pop(); if (list.items) draw(); else turn(list.page); }, { size: 64 }); ui.text(list.title, 350, 128, { size: 80, weight: 900, max: n ? 1130 : 2150 }); if (n) ui.button(`${n.viewOffset ? 'Go on with' : 'Play'} ${[code(n), n.title].filter(Boolean).join(': ')}`, 1520, 40, 1030, 130, () => play(n), { size: 54, on: true }); }
    else { let x = 50; const bw = Math.min(560, (2120 - 25 * tabs.length) / Math.max(1, tabs.length)); tabs.forEach((t, i) => { ui.button(t.title, x, 40, bw, 130, () => pickTab(i), { on: i === tab, size: 58 }); x += bw + 25; }); ui.button('Sign out', 2270, 40, 280, 130, signOut, { size: 54 }); }
    if (two) { const bw = Math.min(480, (2500 - 20 * (libs.length - 1)) / libs.length); libs.forEach((l, i) => ui.button(l.title, 50 + i * (bw + 20), 195, bw, 100, () => pickTab(tab, i), { on: i === (tabs[tab].at || 0), size: 48 })); }
    if (!list?.items) ui.text('Loading…', W / 2, 900, { size: 90, align: 'center', color: INK.soft });
    else if (list.note) ui.lines(list.note, W / 2, 880, 1900, { size: 84, align: 'center' });
    else {
      const cols = list.wide ? 3 : 6, size = cols * 2, n = Math.ceil(list.total / size), az = list.letters?.length > 1 && list.counted === list.total;
      if (list.spelling) list.letters.slice(0, 36).forEach((c, i) => ui.button(c.title, 50 + i % 9 * 280, top + 60 + Math.floor(i / 9) * 300, 260, 270, () => turn(Math.floor(c.at / size)), { size: 120 }));
      else {
        const cw = 2500 / cols, ch = (1635 - top) / 2, ph = list.wide ? 455 : two ? 500 : 560, pw = list.wide ? 795 : Math.round(ph * .667), again = () => { clearTimeout(soon); soon = setTimeout(draw, 150); };
        list.items.slice(0, size).forEach((m, i) => { const x = 50 + (i % cols) * cw + (cw - pw) / 2, y = top + Math.floor(i / cols) * ch, t = m.type === 'episode' && list.mixed ? m.grandparentThumb || m.thumb : m.thumb || m.parentThumb || m.grandparentThumb; poster(m, t, x, y, pw, ph, again);
          if (done(m)) { ui.box(x + pw - 84, y + 14, 70, 70, INK.gold, 35); ui.g.strokeStyle = INK.navy; ui.g.lineWidth = 11; ui.g.beginPath(); ui.g.moveTo(x + pw - 67, y + 50); ui.g.lineTo(x + pw - 54, y + 64); ui.g.lineTo(x + pw - 31, y + 35); ui.g.stroke(); } // seen it
          if (m.viewOffset && m.duration) { ui.box(x, y + ph - 16, pw, 16, '#00000088', 0); ui.box(x, y + ph - 16, pw * m.viewOffset / m.duration, 16, INK.gold, 0); }
          ui.text(name(m), x, y + ph + 58, { size: 50, max: pw }); ui.text(under(m), x, y + ph + 114, { size: 44, weight: 400, color: INK.soft, max: pw }); ui.zone(x - 10, y - 10, pw + 20, ch - 20, () => choose(m)); });
      }
      if (n > 1) { if (list.page && !list.spelling) ui.button('Previous', 50, 1665, 420, 115, () => turn(list.page - 1), { size: 60 }); ui.text(`${list.page + 1} of ${n}`, az ? 1080 : W / 2, 1745, { size: 60, align: 'center', color: INK.soft }); if (az) ui.button('A to Z', 1240, 1665, 360, 115, () => { list.spelling = !list.spelling; draw(); }, { size: 60, on: list.spelling }); if (list.page < n - 1 && !list.spelling) ui.button('Next', W - 470, 1665, 420, 115, () => turn(list.page + 1), { size: 60 }); }
    }
    ui.done();
  }
  function poster(m, t, x, y, pw, ph, again) { // its picture, or its name until there is one
    const img = t && picture(art(t, Math.round(pw), ph), again); ui.box(x, y, pw, ph, INK.lift, 10); if (!img) { ui.lines(m.title, x + pw / 2, y + ph * .42, pw - 50, { size: 54, weight: 700, align: 'center', color: INK.soft }); return; }
    const s = Math.max(pw / img.width, ph / img.height), a = pw / s, b = ph / s; ui.g.drawImage(img, (img.width - a) / 2, (img.height - b) / 2, a, b, x, y, pw, ph);
  }
  function drawNext() { // an episode has ended, and this is the one after it
    const { W } = ui, m = after; ui.clear('#000'); ui.text('Next episode', W / 2, 250, { size: 80, weight: 900, align: 'center', color: INK.gold }); poster(m, m.thumb || m.grandparentThumb, W / 2 - 530, 330, 1060, 600, () => { if (up) draw(); });
    ui.text(`${m.grandparentTitle}: ${m.title}`, W / 2, 1070, { size: 92, weight: 900, align: 'center', max: W - 200 }); ui.text(spelled(m), W / 2, 1160, { size: 60, weight: 400, align: 'center', color: INK.soft }); ui.button('Play it now', W / 2 - 630, 1270, 610, 190, advance, { size: 84, on: true }); ui.button('Stop here', W / 2 + 20, 1270, 610, 190, () => stop(), { size: 84 });
  }
  function drawDoor() { // before signing in
    const { W } = ui; ui.text('Videos', 90, 190, { size: 130, weight: 900, color: INK.gold });
    ui.lines('Your own movies and shows, from the same Plex that myStereo uses.', 90, 300, 2400, { size: 74 });
    if (plex.status === 'code') { ui.lines('On your phone or computer, go to plex.tv/link and type:', 90, 560, 2400, { size: 84, weight: 700 }); ui.box(650, 650, 1300, 440, INK.deep, 40); ui.text(plex.code.toUpperCase().split('').join(' '), W / 2, 965, { size: 280, weight: 900, color: INK.gold, align: 'center' }); ui.text('It signs in by itself once you’ve done that.', W / 2, 1230, { size: 70, weight: 400, align: 'center', color: INK.soft }); ui.button('Cancel', W / 2 - 230, 1330, 460, 150, cancel, { size: 72 }); return; }
    if (plex.status !== 'out') { ui.text(plex.status === 'asking' ? 'Asking Plex for a code…' : 'Finding your Plex server…', W / 2, 900, { size: 96, align: 'center' }); return; }
    ui.button('Sign in to Plex', 90, 480, 1180, 300, signIn, { size: 120, on: true }); ui.button('Play the sample', 1330, 480, 1180, 300, () => play(SAMPLE), { size: 120 });
    ui.lines(plex.note || 'You get a short code to type on your phone. The sign-in stays on this device.', 90, 900, 1160, { size: 64, color: plex.note ? INK.gold : INK.soft }); ui.lines('A short film of a Sunday in the shop upstairs, to show the screen working without Plex.', 1330, 900, 1160, { size: 64, color: INK.soft });
  }

  // ---- with a friend (src/matinee.js)
  function follow(m) { if (m) { m.over = false; play(m); } else if (now?.guest) { stop(false); if (goal) begin(); else draw(); } } // their film, or nothing once it is over or you have gone
  const cue = (what) => { if (!now || now.guest) return; if (what === 'play' && el.paused) toggle(); if (what === 'pause' && !el.paused) toggle(); if (what === 'back') skip(-10); if (what === 'ahead') skip(30); }; // they pressed a button on what is playing from here
  let then = 0, changed = true; const V = new THREE.Vector3(); set(0); draw();
  return {
    SAMPLE, toggle, skip, follow, cue, go, redraw: drawKeys, get blocked() { return !!trouble; }, set away(v) { away = v; el.muted = muted || v; }, // away: you have gone, and it plays on for your friend
    el, hits, root, bust, menu, strip, film, roll, play, choose, begin, pause, stop: () => stop(), ui, keys, get out() { return k; }, get faced() { return faced; }, get down() { return goal; }, get busy() { return busy; }, get showing() { return now; }, get list() { return list; }, get tabs() { return tabs; }, get next() { return up && after; }, get muted() { return muted; }, get bare() { return bare && dusk === 1; },
    get dark() { return !!now && !el.paused && !up && k === 1; }, // a film is running, so the lamps go low
    get fresh() { const c = changed || !!now && !el.paused || dusk > 0 && dusk < 1; changed = false; return c; }, // something on it has changed since it was last asked
    hush() { hold(); if (now && !muted) { muted = true; drawKeys(); } }, // the music was turned on, so the picture carries on without sound
    point(found) { // where the pointers are, every frame. One that comes onto the screen, or moves on it, brings the buttons back; a hand that only rests there doesn't
      const t = performance.now(); found.forEach((f, i) => { const s = spots[i], o = f?.on; if (o !== menu && o !== strip) { if (s && t - s.t > 1500) spots[i] = null; return; } if (!s || s.p.distanceTo(f.p) > f.t * SWAY) { stir(); spots[i] = { p: f.p.clone(), t }; } else { s.p.lerp(f.p, Math.min(1, (t - s.t) / 3000)); s.t = t; } });
    },
    tick(on, head) { // on: whether the bar can be seen from here
      root.visible = on; const ms = performance.now(), dt = Math.min(100, ms - before); before = ms; if (!begun && now && !el.paused) { stir(); begun = el.readyState > 2; } const rest = !!now && !el.paused && !trouble && ms - last > REST;
      if (rest !== bare) { bare = rest; strip.userData.rows = bare ? asleep : keys.rows; if (!bare) drawKeys(); } const was = dusk; dusk = Math.max(0, Math.min(1, dusk + (bare ? dt / OUT : -dt / IN))); if (dusk !== was) { shade.visible = dusk > 0 && k === 1; shade.material.opacity = dusk; changed = true; }
      if (!now || ms - then < 250) return; then = ms; if (up && up.at < Infinity) { const s = Math.ceil((up.at - ms) / 1000); if (s < 1) { advance(); return; } if (s !== up.left) { up.left = s; drawKeys(); } } near = Math.max(.35, Math.min(1, 1.2 - head.distanceTo(V.set(ROLL.x, ROLL.y - long / 2, ROLL.z)) / 11)); el.muted = muted || away; el.volume = near; const s = Math.floor(el.currentTime); if (s !== told) { told = s; if (!bare) drawKeys(); if (s % 10 === 0 && !el.paused && own()) report(now, 'playing', s, el.duration, session); } },
  };
}
