import { panel, picture, square, clock, INK } from './panel.js';
import { plex, onPlex, signIn, cancel, wake, get, page, art, hasArt, songUrl } from './plex.js';
import { TUNES } from './tunes.js';

// One music for the whole place, started from a CD player or from the turntable in the bar, and heard from where it was started.
// It plays the house tunes, or the visitor's own Plex music, which is the same library myStereo uses. Taken from the first Runaway Anchor.
const HEARD = { shop: { shop: 1, street: .1, stairs: .32, bar: .06, den: 0, deep: 0 }, deep: { deep: 1, den: .12, bar: 0, stairs: 0, shop: 0, street: 0 }, bar: { bar: 1, deep: .07, stairs: .4, shop: 0, street: 0, den: .28 }, den: { den: 1, deep: .2, bar: .28, stairs: .08, shop: 0, street: 0 } }; // how much of it reaches where you are. Nothing of the bar comes through the shelf: that would give it away
export function music({ say, hushVideo, ask = () => {} }) { // ask: a word to a friend whose music it is (src/duet.js)
  const ui = panel(1500, 1020), el = new Audio(); el.preload = 'auto';
  const house = { title: 'House tunes', songs: true, load: async (s, n) => ({ items: TUNES.slice(s, s + n), total: TUNES.length }) };
  let picks = 0, tabs = [house], tab = 0, trail = [], list = null, asked = 0, soon = 0, queue = [], at = -1, converted = false, loud = .7, place = 'street', home = 'shop', note = '', missed = 0, waiting = false, turns = 0; // waiting: the disc is still on its way in
  let shelf = null, q = '', found = null, hunt = 0, pause = 0, listening = false; // shelf: the music library in their Plex. q: what is being searched for. found: what that turned up. listening: a real keyboard types into the search
  const here = () => { home = HEARD[place] ? place : home; level(); }; // it plays from wherever you last pressed play
  let theirs = null; // what a friend who is here has put on, if it is theirs that plays: { key, who, song, on, home, t, d, i, n, at }
  const own = () => queue[at], song = () => (theirs ? theirs.song : own()), playing = () => (theirs ? theirs.on : waiting || !el.paused), time = () => (theirs ? Math.min(theirs.d || 1e9, theirs.t + (theirs.on ? (performance.now() - theirs.at) / 1000 : 0)) : waiting ? 0 : el.currentTime), homeNow = () => (theirs ? theirs.home : home), cover = (m) => (m.house ? null : m.thumb || m.composite || m.parentThumb || m.grandparentThumb);
  const who = (m) => (m.house ? m.by : m.type === 'track' ? m.originalTitle || m.grandparentTitle : m.type === 'album' ? m.parentTitle : m.type === 'playlist' ? `${m.leafCount || 0} songs` : '');

  // ---- a list is one of four kinds: rows, covers (grid), one album with its songs (album), or the search
  function open(l) { list = { page: 0, items: null, total: 0, size: l.grid ? 8 : l.album ? 6 : 5, ...l }; if (list.search) { asked++; draw(); return; } turn(0); if (list.type) spell(list); }
  async function turn(n) { const l = list, mine = ++asked; l.page = n; l.items = null; l.note = ''; l.spelling = false; draw(); try { const r = await l.load(n * l.size, l.size); if (mine !== asked) return; l.items = r.items; l.total = r.total; if (!r.items.length) l.note = 'Nothing here yet.'; } catch (e) { if (mine !== asked) return; l.items = []; l.note = e.say || 'That did not load. Try again.'; } draw(); }
  const pickTab = (i) => { tab = i; trail = []; open(tabs[i]); }, into = (l) => { trail.push(list); open(l); }, back = () => { asked++; list = trail.pop(); if (list.search || list.items) draw(); else turn(list.page); };
  // How many there are under each letter, so A to Z can jump to one. Left out if the counts don't add up to the list, because then it would land in the wrong place.
  async function spell(l) { try { const all = (await get(`/library/sections/${shelf}/firstCharacter`, { type: l.type })).Directory || []; let n = 0; l.letters = all.map((d) => { const at = n; n += Number(d.size); return { title: d.title, at }; }); l.counted = n; if (l === list) draw(); } catch { /* the list works without it */ } }
  const inAlbum = (m) => into({ title: m.title, album: m, songs: true, load: page(`/library/metadata/${m.ratingKey}/children`) });
  async function choose(m, l = list, n = 0) { // n: how far down the list it is
    if (m.type === 'artist') into({ title: m.title, grid: true, load: page(`/library/metadata/${m.ratingKey}/children`) }); else if (m.type === 'album') inAlbum(m); else if (m.type === 'playlist') into({ title: m.title, songs: true, load: page(`/playlists/${m.ratingKey}/items`) });
    else { // start it now, while the press still counts, then line up the rest of the list behind it
      here(); picks++; queue = [m]; at = 0; missed = 0; start(); try { const r = await l.load(0, 500), k = r.items.findIndex((x, j) => j >= n && (x.ratingKey === m.ratingKey)); if (own() === m && k >= 0) { queue = r.items; queue[k] = m; at = k; draw(); } } catch { /* it still plays the one song */ }
    }
  }
  function albumOf(m) { if (!m || m.house || !m.parentRatingKey || String(list?.album?.ratingKey) === String(m.parentRatingKey)) return; listening = false; inAlbum({ type: 'album', ratingKey: m.parentRatingKey, title: m.parentTitle, parentTitle: m.grandparentTitle, thumb: m.parentThumb || m.grandparentThumb, year: m.parentYear }); }

  // ---- searching: artists, albums and songs with those letters in the name, the most played first
  const KINDS = [['artist', 8, 'Artist', 'artists'], ['album', 9, 'Album', 'albums'], ['track', 10, 'Song', 'songs']], named = (type, words) => page(`/library/sections/${shelf}/all`, { type, title: words, sort: 'viewCount:desc' });
  const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^the /, ''), near = (m, w) => { const t = plain(m.title); return t === w ? 0 : t.startsWith(w) ? 1 : ` ${t}`.includes(` ${w}`) ? 2 : 3; };
  function type(k) { listening = true; q = k === 'Clear' ? '' : k === 'Delete' ? q.slice(0, -1) : (q + k).replace(/^\s+|(\s)\s+/g, '$1').slice(0, 40); clearTimeout(pause); hunt++; if (q.trim().length < 2) found = null; else pause = setTimeout(look, 300); draw(); }
  async function look() {
    const mine = ++hunt, words = q.trim(), w = plain(words); let got;
    try { got = { words, kinds: (await Promise.all(KINDS.map(([, type]) => named(type, words)(0, 20)))).map((r, i) => ({ kind: KINDS[i], total: r.total, best: r.items.slice().sort((a, b) => near(a, w) - near(b, w))[0] })).filter((k) => k.best) }; } catch (e) { got = { words, kinds: [], note: e.say || 'That did not load. Try again.' }; } if (mine === hunt) { found = got; draw(); }
  }
  function typed(key) { // a real keyboard, on a computer or paired with the headset. True if the search used it
    if (!listening || !list?.search) return false; if (key === 'Escape') { listening = false; back(); return true; } if (key === 'Backspace') type('Delete'); else if (key.length === 1) type(key); else return false; return true;
  }
  async function playAll(mixed) { const l = list, mine = ++picks; try { const all = (await l.load(0, 500)).items.slice(); if (mine !== picks) return; if (mixed) for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } if (all.length) { here(); queue = all; at = 0; missed = 0; start(); } } catch (e) { note = e.say; draw(); } }
  async function shelves() {
    try { const lib = ((await get('/library/sections')).Directory || []).find((d) => d.type === 'artist'), of = (type) => ({ type, grid: true, load: page(`/library/sections/${lib.key}/all`, { type, sort: 'titleSort' }) }); shelf = lib?.key;
      tabs = [house, { title: 'Playlists', load: page('/playlists', { playlistType: 'audio' }) }, ...(lib ? [{ title: 'Albums', ...of(9) }, { title: 'Artists', ...of(8) }] : [])]; pickTab(1);
    } catch (e) { note = e.say || 'Your music did not load.'; draw(); }
  }
  onPlex(() => { if (plex.status === 'in') { if (tabs.length === 1) shelves(); } else if (tabs.length > 1) { tabs = [house]; shelf = null; hunt++; clearTimeout(pause); q = ''; found = null; listening = false; if (own() && !own().house) { turns++; waiting = false; el.pause(); el.removeAttribute('src'); queue = []; at = -1; } pickTab(0); } draw(); });

  const refused = (e) => { if (e.name === 'NotAllowedError') { note = 'Press play to start.'; draw(); } }, halt = () => { turns++; waiting = false; el.pause(); level(); draw(); };
  function ready(then) { const first = me.ritual?.(own(), home), mine = ++turns; waiting = !!first; first?.then(() => { if (mine !== turns) return; waiting = false; level(); then?.(); el.play().catch(refused); draw(); }); return waiting; } // the disc goes in, or the record on, before it can be heard
  function start(convert = false, open = false) { // open: without asking leave to pass the sound on, for a server that gives none
    const m = own(); if (!m) return; theirs = null; if (!convert && !open) { ready(() => { try { el.currentTime = 0; } catch { /* it starts where it is */ } }); } converted = convert; note = ''; level(); // it is fetched, and allowed to play, while you still have your finger on it, and then waits
    if (open) el.removeAttribute('crossorigin'); else el.crossOrigin = 'anonymous'; el.src = m.house ? m.url : songUrl(m, convert); el.play().then(() => { if (waiting) el.pause(); }).catch(refused); if (!convert && !open) say(`Playing ${m.title}${who(m) ? `, ${who(m)}` : ''}.`); draw(); }
  async function playAlbum(m) { here(); const mine = ++picks; try { const r = await page(`/library/metadata/${m.ratingKey}/children`)(0, 300); if (mine !== picks) return; if (!r.items.length) throw Object.assign(new Error(), { say: `${m.title} has no songs on it.` }); queue = r.items; at = 0; missed = 0; start(); } catch (e) { if (mine !== picks) return; note = e.say || `${m.title} won’t play here.`; say(note); draw(); } }
  function playHouse(m) { here(); picks++; const k = TUNES.indexOf(m); queue = [...TUNES.slice(k), ...TUNES.slice(0, k)]; at = 0; missed = 0; start(); }
  function step(d) { if (theirs) { ask(d > 0 ? 'next' : 'last'); return; } if (!queue.length) return; at = (at + d + queue.length) % queue.length; start(); }
  const toggle = () => { if (theirs) { ask(theirs.on ? 'pause' : 'play'); return; } const was = home; if (el.paused && !waiting) here(); if (!own()) { queue = home === 'deep' ? [...TUNES.slice(-1), ...TUNES.slice(0, -1)] : TUNES.slice(); /* under the sea the slow one is first */ at = 0; missed = 0; start(); } else if (waiting) halt(); else if (el.paused) { if (home !== was && ready()) { level(); draw(); } else el.play().catch(() => {}); } else el.pause(); }; // carried on from another player, it has to go into this one first
  const louder = (d) => { loud = Math.max(0, Math.min(1, Math.round((loud + d) * 10) / 10)); level(); draw(); }, loudness = () => loud * (HEARD[homeNow()][place] || 0), level = () => { const v = waiting ? 0 : loud * (HEARD[home][place] || 0); el.volume = v; el.muted = !v; };
  el.addEventListener('ended', () => step(1)); el.addEventListener('play', () => { if (place === 'bar') hushVideo?.(); draw(); }); el.addEventListener('pause', draw); el.addEventListener('playing', () => { missed = 0; });
  el.addEventListener('error', () => { const m = own(); if (!m || !el.getAttribute('src')) return; if (!m.house && !converted) { start(true, !el.crossOrigin); return; } if (!m.house && el.crossOrigin) { start(false, true); return; } note = m.house ? 'The house tunes can’t play in this window.' : `${m.title} won’t play here.`; draw(); if (!m.house && ++missed < 3 && queue.length > 1) setTimeout(() => step(1), 1200); });

  // ---- drawing
  const soonDraw = () => { clearTimeout(soon); soon = setTimeout(draw, 150); }, isOn = (m) => song() && (m === song() || (m.ratingKey && m.ratingKey === song().ratingKey));
  function sleeve(m, x, y, s, on) { const t = cover(m), px = s > 300 ? 400 : s > 120 ? 220 : 110, img = hasArt(t) && picture(art(t, px, px), soonDraw); if (img) square(ui.g, img, x, y, s); else if (s < 120) ui.icon('play', x + s / 2, y + s / 2, s * .23, on ? INK.gold : INK.soft); else { ui.box(x, y, s, s, INK.navy, 8); ui.icon('record', x + s / 2, y + s / 2, s * .34, INK.lift); } }
  function row(m, y, w, go, under = who(m)) { const on = isOn(m); ui.box(30, y, w, 110, on ? INK.lift : INK.deep, 14); sleeve(m, 38, y + 8, 94, on); ui.text(m.title, 156, under ? y + 52 : y + 70, { size: 46, color: on ? INK.gold : INK.cream, max: w - 150 }); if (under) ui.text(under, 156, y + 95, { size: 36, weight: 400, color: INK.soft, max: w - 150 }); ui.zone(30, y, w, 110, go); }
  function drawTop() {
    if (trail.length) { ui.button('Back', 30, 28, 180, 100, back, { size: 46 }); ui.text(list.title, 236, 95, { size: 54, weight: 900, max: 930 }); }
    else if (tabs.length === 1) ui.button(house.title, 30, 28, 420, 100, () => pickTab(0), { on: true, size: 48 });
    else { let x = 30; tabs.forEach((t, i) => { const w = [260, 212, 190, 190][i]; ui.button(t.title, x, 28, w, 100, () => pickTab(i), { on: i === tab, size: 40 }); x += w + 14; }); if (shelf) ui.button('Search', x, 28, 200, 100, () => { listening = true; into({ search: true, title: 'Search' }); }, { size: 40 }); }
    if (plex.status === 'out') ui.button('Sign in to Plex', ui.W - 460, 28, 430, 100, signIn, { size: 48 }); else if (list?.songs && list.items?.length) ui.button('Shuffle', ui.W - 270, 28, 240, 100, () => playAll(true), { size: 46 });
  }
  function drawSearch() { // the best artist, album and song above, and the letters below, where the play buttons are otherwise
    ui.button('Back', 30, 28, 180, 100, back, { size: 46 }); ui.box(226, 28, 1024, 100, INK.cream, 20); ui.button('Clear', 1266, 28, 204, 100, () => type('Clear'), { size: 46 });
    let shown = q; ui.g.font = '700 58px Lato'; while (ui.g.measureText(shown).width > 940) shown = shown.slice(1); const end = ui.text(shown, 256, 98, { size: 58, color: INK.navy }); ui.box(260 + end, 48, 5, 60, INK.red, 2);
    const fresh = found?.words === q.trim(); if (!found) ui.text(q.trim().length < 2 ? 'Type an artist, an album or a song' : 'Looking…', ui.W / 2, 350, { size: 52, weight: 400, align: 'center', color: INK.soft }); else if (!found.kinds.length) ui.lines(fresh ? found.note || `Nothing called “${found.words}”` : 'Looking…', ui.W / 2, 330, 1200, { size: 52, align: 'center' });
    else found.kinds.forEach(({ kind: [k, type, one, many], total, best }, i) => { const y = 146 + i * 122, l = { title: `${one}s: “${found.words}”`, grid: k !== 'track', songs: k === 'track', load: named(type, found.words) }, more = total > 1, by = who(best); row(best, y, more ? 1100 : ui.W - 60, () => choose(best, l), by ? `${one} by ${by}` : one); if (more) ui.button(`All ${total} ${many}`, 1146, y, 324, 110, () => into(l), { size: 40 }); });
    ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((r, i) => { const y = 536 + i * 119, key = (label, c, n, k) => ui.button(label, 30 + c * 144.4, y, n * 144.4 - 10, 109, () => type(k), { size: n > 1 ? 46 : label.length > 1 ? 34 : 60 }); [...r].forEach((c, j) => key(c, j, 1, c.toLowerCase())); if (i === 2) key('Delete', 9, 1, 'Delete'); if (i === 3) key('Space', 7, 3, ' '); });
  }
  function drawPages(n) { // up and down, and A to Z where there is one
    const x = ui.W - 210, l = list, az = l.letters?.length > 1 && l.counted === l.total; if (l.page) ui.button('Up', x, 150, 180, 176, () => turn(l.page - 1), { size: 50 }); ui.text(`${l.page + 1} of ${n}`, x + 90, az ? 378 : 462, { size: 40, align: 'center', color: INK.soft, max: 180 }); if (az) ui.button('A to Z', x, 406, 180, 110, () => { l.spelling = true; draw(); }, { size: 44 }); if (l.page < n - 1) ui.button('Down', x, 570, 180, 176, () => turn(l.page + 1), { size: 50 });
  }
  function drawList() {
    const l = list, n = Math.ceil(l.total / l.size), w = n > 1 ? 1230 : ui.W - 60, first = l.page * l.size, items = l.items.slice(0, l.size);
    if (l.spelling) { l.letters.slice(0, 36).forEach((c, i) => ui.button(c.title, 30 + i % 9 * 160.5, 150 + Math.floor(i / 9) * 151, 146, 139, () => turn(Math.floor(c.at / l.size)), { size: 64 })); return; }
    if (l.album) {
      const a = l.album; sleeve({ ...a, thumb: a.thumb || items[0]?.parentThumb }, 30, 150, 400); ui.text(a.parentTitle || items[0]?.grandparentTitle, 30, 602, { size: 42, max: 400 }); ui.text([a.year || items[0]?.parentYear, `${l.total} song${l.total === 1 ? '' : 's'}`].filter(Boolean).join(', '), 30, 648, { size: 36, weight: 400, color: INK.soft, max: 400 }); ui.button('Play album', 30, 666, 400, 96, () => playAll(false), { size: 46 });
      const W = w - 430; items.forEach((m, i) => { const y = 150 + i * 102, on = isOn(m), by = m.originalTitle && m.originalTitle !== m.grandparentTitle ? m.originalTitle : ''; ui.box(460, y, W, 92, on ? INK.lift : INK.deep, 14); if (on) ui.icon('play', 504, y + 46, 20, INK.gold); else ui.text(m.index ?? first + i + 1, 504, y + 60, { size: 38, weight: 400, align: 'center', color: INK.soft }); ui.text(m.title, 556, y + (by ? 44 : 60), { size: by ? 38 : 42, color: on ? INK.gold : INK.cream, max: W - 230 }); if (by) ui.text(by, 556, y + 80, { size: 30, weight: 400, color: INK.soft, max: W - 230 }); if (m.duration) ui.text(clock(m.duration / 1000), 460 + W - 22, y + 60, { size: 36, weight: 400, align: 'right', color: INK.soft }); ui.zone(460, y, W, 92, () => choose(m, l, first + i)); });
    } else if (l.grid) items.forEach((m, i) => { const cw = (w + 14) / 4, x = 30 + i % 4 * cw, y = 150 + Math.floor(i / 4) * 306, on = m.ratingKey === song()?.parentRatingKey, by = who(m); ui.box(x, y, cw - 14, 294, on ? INK.lift : INK.deep, 14); const s = by ? 196 : 226; sleeve(m, x + (cw - 14 - s) / 2, y + 10, s); ui.text(m.title, x + (cw - 14) / 2, y + (by ? 246 : 276), { size: 36, align: 'center', color: on ? INK.gold : INK.cream, max: cw - 34 }); if (by) ui.text(by, x + (cw - 14) / 2, y + 282, { size: 30, weight: 400, align: 'center', color: INK.soft, max: cw - 34 }); ui.zone(x, y, cw - 14, 294, () => choose(m)); });
    else items.forEach((m, i) => row(m, 150 + i * 120, w, () => choose(m, l, first + i)));
    if (n > 1) drawPages(n);
  }
  function drawPlayer() {
    ui.box(0, 780, ui.W, 240, INK.deep, 0); const m = song(), pic = m && !note && cover(m), x = pic ? 200 : 40, max = 680 - x; if (pic) { sleeve(m, 30, 823, 146); if (m.parentRatingKey && !theirs) ui.zone(30, 805, 660, 180, () => albumOf(m)); } // press what is playing to open its album
    ui.text(note || (m ? m.title : plex.note || 'Nothing playing'), x, 890, { size: 50, weight: 900, color: note ? INK.gold : INK.cream, max }); if (m && !note) ui.text(theirs ? [who(m), `from ${theirs.who === 'Your friend' ? 'your friend' : theirs.who}`].filter(Boolean).join(', ') : who(m), x, 950, { size: 40, weight: 400, color: INK.soft, max });
    ui.button('', 710, 805, 130, 180, () => { if (!theirs) here(); step(-1); }, { icon: 'last' }); ui.button('', 856, 805, 170, 180, toggle, { icon: playing() ? 'pause' : 'play', on: playing() }); ui.button('', 1042, 805, 130, 180, () => { if (!theirs) here(); step(1); }, { icon: 'next' }); ui.button('–', 1182, 805, 80, 180, () => louder(-.1), { size: 80 }); ui.text(Math.round(loud * 10), 1299, 915, { size: 62, align: 'center' }); ui.button('+', 1336, 805, 80, 180, () => louder(.1), { size: 80 });
  }
  function draw() {
    const { W } = ui; ui.clear(); if (list?.search && plex.status === 'in') { drawSearch(); ui.done(); return; } drawTop();
    if (plex.status === 'code') { ui.box(30, 150, W - 60, 600, INK.deep); ui.lines('On your phone or computer, go to plex.tv/link and type:', 80, 235, 1300, { size: 54, weight: 700 }); ui.text(plex.code.toUpperCase().split('').join(' '), W / 2, 500, { size: 190, weight: 900, color: INK.gold, align: 'center' }); ui.button('Cancel', W / 2 - 150, 600, 300, 110, cancel, { size: 50 }); }
    else if (plex.status === 'asking' || plex.status === 'finding') ui.text(plex.status === 'asking' ? 'Asking Plex for a code…' : 'Finding your Plex server…', W / 2, 440, { size: 60, align: 'center' });
    else if (!list?.items) ui.text('Loading…', W / 2, 440, { size: 60, align: 'center', color: INK.soft });
    else if (list.note) ui.lines(list.note, W / 2, 430, 1200, { size: 56, align: 'center' });
    else drawList();
    drawPlayer(); ui.done();
  }
  pickTab(0); level();
  const me = { ritual: null, tunes: TUNES, el, ui, toggle, step, typed, deaf() { listening = false; }, quiet() { if (waiting) halt(); else if (!el.paused) el.pause(); if (theirs?.on && HEARD[theirs.home][place] === 1) ask('pause'); }, move(to) { if (to === place) return; place = to; listening = false; level(); if (HEARD[to]) wake(); }, playAlbum, playHouse,
    coverOf: (m, px) => { const t = cover(m); return t && hasArt(t) ? art(t, px, px) : null; }, get waiting() { return waiting; }, get sounding() { return theirs ? theirs.on : !waiting && !el.paused; },
    cover: (px) => { const m = song(), t = m && cover(m); return t && hasArt(t) ? art(t, px, px) : null; },
    get song() { return song(); }, get playing() { return playing(); }, get time() { return time(); }, get number() { return (theirs ? theirs.i : at) + 1; }, get list() { return list; }, get queue() { return queue; }, get home() { return homeNow(); }, get place() { return place; },
    // with a friend: see src/duet.js. arrive: puts their disc in or their record on, over here
    arrive: null, get guest() { return theirs; }, get level() { return loudness(); }, get at() { return HEARD[place] ? place : home; }, get after() { return queue.length > 1 ? queue[(at + 1) % queue.length] : null; }, trouble(s) { note = s; draw(); },
    theirs(t) { // they put something on, or paused it, or they have left
      const was = theirs?.key; if (t && !HEARD[t.home]) t.home = 'shop'; if (t && (waiting || !el.paused)) halt(); theirs = t; if (!t) { level(); draw(); return; } if (was !== t.key) { note = ''; me.arrive?.(t); } if (t.on && was !== t.key && place === 'bar' && t.home === 'bar') hushVideo?.(); draw();
    },
    guestSleeve(a, pic) { if (theirs?.a !== a || theirs.song.house) return; theirs.song.parentThumb = pic; me.arrive?.(theirs, true); draw(); },
    turned(what, to) { // they pressed a button on what is playing from here
      if (theirs || !own()) return; if (what === 'pause') { halt(); return; } if (HEARD[to] && el.paused && !waiting) { home = to; level(); } if (what === 'play') { if (!waiting) el.play().catch(refused); } else step(what === 'next' ? 1 : -1);
    } };
  return me;
}
