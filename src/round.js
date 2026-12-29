import * as THREE from 'three';
import { grip } from './carry.js';
import { DRINKS } from './cards.js';

// Whatever either of you picks up, for two: what one of you takes is in their hand for the other as well, and stands where they put it. You can take a thing out of a friend's hand, and two glasses that touch, clink.
// Each of you has a copy of every thing. Only what happens to it is sent: which one it is, whose hand it is in or where it stands, and for a drink, its place on the menu. What was always here goes by its place in src/loose.js; what you order gets a name of its own.
const AGAIN = 500, MOST = 24, NEAR = .12, APART = .17, ID = /^(l-\d{1,3}|[a-z0-9]{3,6}-\d{1,4})$/; // MOST: how many things a friend may bring in. NEAR: how close two glasses have to be to clink, and APART how far before they can again
const fine = (v, most) => Number.isInteger(v) && v >= 0 && v < most, mm = (v) => Math.round(v * 1e3) / 1e3;
export function rounds({ M, things, order, theirs, clink }) { // order(d): one of those, not standing anywhere yet. theirs(i, p, q): where a friend's hand is, or null if they can't be seen
  const early = new Map(), tag = Math.random().toString(36).slice(2, 7).padEnd(3, '0'), v = new THREE.Vector3(), w = new THREE.Vector3(), palms = [0, 1].map(() => { const g = new THREE.Group(); things.root.add(g); return g; }); let count = 0, met = false, next = 0, touching = true, clinks = 0; // early: news of something that isn't here yet
  const find = (id) => things.things.find((t) => t.id === id), tell = (t, how) => M.send({ type: 'thing', id: t.id, n: t.n, how, ...(t.d !== undefined && (how === 'hold' || how === 'set') && { d: t.d }), ...(how === 'hold' && { h: t.side }), ...(how === 'set' && { at: [t.g.position.x, t.to ?? t.g.position.y, t.g.position.z, t.g.rotation.y].map(mm) }) });
  function apply(m) { // false: it isn't here yet, so later
    let t = find(m.id); if (t && (m.n < t.n || (m.n === t.n && M.role === 'host'))) return true; // of two at the same moment, the host's counts
    if (m.how === 'gone') { if (t && !t.home) things.remove(t, true); return true; } if (m.how === 'home') { if (!t) return false; things.goHome(t, true); t.n = m.n; return true; }
    if (!t) { if (m.id.startsWith('l-')) return false; if (!fine(m.d, DRINKS.length) || things.things.filter((q) => q.guest).length >= MOST) return true; t = order(m.d); t.id = m.id; t.guest = true; }
    if (m.how === 'set') things.rest(t, m.at); else { t.side = m.h; things.lend(t, m.h); } t.n = m.n; return true;
  }
  return {
    get clinks() { return clinks; }, find,
    told(t, how, side) { if (!t.id) { if (how === 'gone' || how === 'home') return; t.id = `${tag}-${++count}`; } t.n++; if (how === 'hold') t.side = side; if (met) tell(t, how); },
    heard(m) {
      if (typeof m.id !== 'string' || !ID.test(m.id) || !fine(m.n, 1e9) || !['hold', 'set', 'home', 'gone'].includes(m.how) || (m.how === 'hold' && !fine(m.h, 2)) || (m.how === 'set' && !(Array.isArray(m.at) && m.at.length === 4 && m.at.every((x) => Number.isFinite(x) && Math.abs(x) < 60)))) return;
      if (!apply(m)) { if (early.size < 100 || early.has(m.id)) early.set(m.id, m); } else early.delete(m.id);
    },
    grasp: (i) => { const t = things.things.find((q) => q.far === i); return t ? (t.r < .02 ? .85 : .42) : 0; }, // how far their fingers close round it
    left() { met = false; early.clear(); for (const t of [...things.things]) { if (t.far !== null) things.goHome(t, true); t.theirs = false; } }, // what they had in their hands goes with them, and the rest is yours to look after
    tick(mine) { // every frame, once they have been drawn. mine: what is in your own hands
      let near = false, apart = true; const touch = (a, b) => { a.g.getWorldPosition(v).y += a.tall * .6; const d = b.g.getWorldPosition(w).setY(w.y + b.tall * .6).distanceTo(v); if (d < NEAR) near = true; if (d < APART) apart = false; }, glassy = (t) => ['glass', 'stem', 'cup'].includes(t.how), own = mine.filter(glassy); if (own.length > 1) touch(own[0], own[1]);
      if (M.status === 'here' && M.last && M.knows('thing')) {
        if (!met) { met = true; for (const t of things.things) if (t.moved || t.d !== undefined) { if (!t.id) t.id = `${tag}-${++count}`; tell(t, things.held(t) ? 'hold' : 'set'); } } // how things stand here
        const now = performance.now(); if (now > next) { next = now + AGAIN; for (const m of [...early.values()]) if (apply(m)) early.delete(m.id); }
        const there = palms.map((g, i) => { const at = theirs(i, g.position, g.quaternion); g.updateMatrixWorld(true); return at; }); for (const t of things.things) if (t.far !== null) { t.shy = !there[t.far]; if (t.g.parent !== palms[t.far]) { palms[t.far].add(t.g); grip(t, t.far); } if (!t.shy && glassy(t)) for (const q of own) touch(q, t); } else t.shy = false;
      }
      if (near && !touching) { touching = true; clinks++; clink(.55); } else if (apart) touching = false;
    },
  };
}
