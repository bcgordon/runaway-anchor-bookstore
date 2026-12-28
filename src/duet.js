import { picture, square } from './panel.js'; import { canvas } from './canvas.js'; import { art, hasArt, plex, tapeUrl } from './plex.js'; import { TUNES } from './tunes.js'; import { tape } from './tape.js';

// One music for the two of you. What either of you plays, both hear, each as loud as it is where they are. Whoever pressed play last has it, and the other's stops.
// What goes to the other side is which song it is and how far along, with the names and a small picture of the sleeve. The song itself is played over there too, in step (src/tape.js): from the same Plex if they can get to it too, or handed on ahead of time, in pieces. Its address, the Plex sign-in and the library never are.
// It is one side's music all the same. Pause and skip on the other are asked for with a word, which that side follows. Taken from the first Runaway Anchor, where sending the sound as it played was tried first, and stuttered.
const DRIFT = .15, PIC = 256, MOST = 90000, HOMES = ['shop', 'bar', 'den', 'deep']; // DRIFT: how far off the time may run before it is told again. In seconds. MOST: the longest the picture may be, as text
const num = (v, most = 1e6) => (Number.isFinite(v) && v >= 0 && v <= most ? v : 0), words = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 160), BASE = /^[A-Za-z0-9+/]+={0,2}$/;
export function duet({ friends, music, made, say, parcel, kin }) { // made: which of the made-up records it came off, if it did
  let turn = 0, mine = false, sent = null, late = 0, told = 0, named = ''; const pics = new Map(), ids = new Map(), give = new Map(), who = () => friends.friend?.name || 'Your friend'; // turn: counts who took over, so that of two at once only one wins. mine: it is playing from here. pics: the friend's sleeves. give: the songs that may be asked for: the one that is on, and the next
  const far = tape({ parcel, lost: () => music.trouble('This one can’t play on your side.') });
  const id = (k) => { if (!ids.has(k)) ids.set(k, ids.size + 1); return ids.get(k); }; // our own numbers for songs and albums, not Plex's
  const same = (a, b) => ['on', 'home', 's', 'i', 'n', 'd', 'x', 'r', 'q', 'made'].every((k) => a[k] === b[k]) && Math.abs(a.t + (a.on ? (b.at - a.at) / 1000 : 0) - b.t) < DRIFT;
  function now() { // what is playing here, as it is told. While the disc is still going in, it is told already, so that theirs goes in too and the song is there in time
    const m = music.song, h = TUNES.indexOf(m), a = m.house ? 0 : id(`album ${m.parentRatingKey || m.ratingKey}`), after = music.after, x = after && !after.house && !m.house ? id(after.ratingKey) : 0, n = made(); give.clear(); if (!m.house) give.set(id(m.ratingKey), m); if (x) give.set(x, after);
    return { on: music.sounding, home: music.home, t: Math.round(music.time * 100) / 100, d: music.waiting ? 0 : num(music.el.duration, 1e5), i: music.number - 1, n: music.queue.length, s: id(m.house ? m.url : m.ratingKey), title: words(m.title), ...(h >= 0 ? { tune: h, ...(n !== null && { made: n }) } : { by: words(m.originalTitle || m.grandparentTitle), album: words(m.parentTitle), a, ...(x && { x }), ...(kin.same && { r: String(m.ratingKey), q: kin.mark }) }) };
  }
  function sleeve(m, s) { // its picture, once
    const thumb = m.parentThumb || m.thumb || m.grandparentThumb; if (!s.a || told === s.a || !hasArt(thumb)) return; const i = picture(art(thumb, PIC, PIC), () => {}); if (!i) return; told = s.a; try { const [c, g] = canvas(PIC, PIC); square(g, i, 0, 0, PIC); const pic = c.toDataURL('image/jpeg', .8); if (pic.length < MOST) friends.send({ type: 'sleeve', a: s.a, pic }); } catch { /* a picture it may not read: then only the name */ }
  }
  const over = () => { mine = false; sent = null; told = 0; give.clear(); };
  return {
    get mine() { return mine; }, get far() { return far; }, ask(what) { friends.send({ type: 'turn', do: what, home: music.at }); },
    heard(m) {
      if (m.type === 'song') { const k = mine && plex.server && give.get(num(m.s)); if (Number.isInteger(m.id)) parcel.pour(m.id, k ? fetch(tapeUrl(k)) : Promise.reject(new Error('no such song'))); return; }
      if (m.type === 'turn') { if (mine && ['play', 'pause', 'next', 'last'].includes(m.do)) music.turned(m.do, HOMES.includes(m.home) ? m.home : ''); return; }
      if (m.type === 'sleeve') { if (typeof m.pic === 'string' && m.pic.length < MOST && m.pic.startsWith('data:image/jpeg;base64,') && BASE.test(m.pic.slice(23))) { pics.set(num(m.a), m.pic); if (pics.size > 30) pics.delete(pics.keys().next().value); music.guestSleeve(num(m.a), m.pic); } return; }
      const c = num(m.c); if (mine && (c < turn || (c === turn && friends.role === 'host'))) return; turn = Math.max(turn, c); if (mine) over(); // both at once: the host's counts
      const h = Number.isInteger(m.tune) ? TUNES[m.tune] : null, a = num(m.a), n = Math.max(1, num(m.n)), key = `theirs-${num(m.s)}`;
      const song = h || { ratingKey: key, type: 'track', guest: true, title: words(m.title) || 'A song', grandparentTitle: words(m.by), parentTitle: words(m.album), parentRatingKey: `theirs-album-${a}`, parentThumb: pics.get(a) };
      music.theirs({ key, who: who(), song, on: m.on === true, home: HOMES.includes(m.home) ? m.home : 'shop', a, s: num(m.s), x: num(m.x), r: typeof m.r === 'string' && /^\d{1,12}$/.test(m.r) && kin.find(m.q) ? m.r : '', q: kin.find(m.q), house: h, t: num(m.t, 1e5) + (m.on === true ? friends.ago(m.w) : 0), d: num(m.d, 1e5), i: Math.min(n - 1, num(m.i)), n, at: performance.now(), made: h && Number.isInteger(m.made) && m.made >= 0 && m.made < 32 ? m.made : null });
      if (m.on === true && named !== key) { named = key; if (music.level > 0) say(`${who()} put on ${song.title}${song.house || !song.grandparentTitle ? '' : `, ${song.grandparentTitle}`}.`); }
    },
    left() { far.stop(); over(); turn = 0; named = ''; pics.clear(); if (music.guest) music.theirs(null); },
    tick() { // every frame
      const g = music.guest; if (g) far.play({ key: g.key, s: g.s, r: g.r, q: g.q, house: g.house, next: g.x, on: g.on, to: music.time, level: music.level }); else far.stop(); if (friends.status !== 'here' || !friends.knows('song')) return; // your friend's, from here
      if (!mine) { if (g || !music.playing) return; mine = true; turn++; sent = null; } // you pressed play
      const at = performance.now(), m = music.song; if (!m) { if (sent) { const { at: _, ...tell } = sent; friends.send({ type: 'tune', c: turn, ...tell, on: false }); } over(); return; } // signed out of Plex
      const s = { ...now(), at }; if (sent && same(sent, s)) { if (at > late) { late = at + 250; sleeve(m, s); } return; } sent = s; const { at: _, ...tell } = s; friends.send({ type: 'tune', c: turn, ...tell, w: Math.round(at) });
    },
  };
}
