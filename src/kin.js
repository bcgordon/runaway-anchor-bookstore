import { plex, servers, via } from './plex.js';

// Which Plex servers both of you can get to: the same one, or one of yours that is shared with them. What is played from such a one, each fetches with their own sign-in, and nothing big has to go from one to the other.
// Neither says which servers they have, or how many. Each makes up some salt for the visit, and sends it along with a print of the two together for every server, which can only be compared, not read, and with made-up prints among them, so that there are always as many.
const MANY = 16, hex = (b) => [...b].map((n) => n.toString(16).padStart(2, '0')).join(''), print = async (salt, id) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${id}`)))), good = (m) => typeof m === 'string' && /^[0-9a-f]{64}$/.test(m);

export function kin({ friends }) {
  let salt = '', told = null, theirs = null, turn = 0, mine = new Map(), ours = new Map(); // mine: the print of each of my servers, as I told it. ours: the servers both have, by the print the friend told
  const ids = () => { const l = servers(), at = plex.server?.id; return (at ? [at, ...l.filter((i) => i !== at)] : l).slice(0, MANY); }; // the one you look around in is always among them
  async function compare() { const now = ++turn, m = theirs, both = new Map(); if (m) for (const i of ids()) { const p = await print(m.salt, i); if (m.marks.has(p)) both.set(p, i); } if (now !== turn) return; ours = both; for (const i of both.values()) via(i); } // and the way in is looked for straight away, so that nothing has to wait for it later
  async function tell(key) { const own = new Map(); for (const i of ids()) own.set(i, await print(salt, i)); if (told !== key) return; mine = own; const marks = [...own.values()]; while (marks.length < MANY) marks.push(hex(crypto.getRandomValues(new Uint8Array(32)))); friends.send({ type: 'plex', salt, marks: marks.sort() }); }
  return {
    get same() { return !!plex.server?.id && [...ours.values()].includes(plex.server.id); }, get mark() { return mine.get(plex.server?.id) || ''; }, // same: whether the friend can get to the one you play from. mark: how to say which one that is
    find(mark) { return ours.get(mark) || ''; }, // the server the friend means, if you can get to it as well
    heard(m) { theirs = Array.isArray(m.marks) && m.marks.length <= MANY && m.marks.every(good) && typeof m.salt === 'string' && m.salt.length < 80 ? { marks: new Set(m.marks), salt: m.salt } : null; compare(); },
    tick() { if (friends.status !== 'here' || !friends.last || !friends.knows('song')) return; const key = ids().join(); if (key === told) return; told = key; salt ||= crypto.randomUUID?.() || String(Math.random()); tell(key); compare(); },
    left() { told = null; theirs = null; salt = ''; mine = new Map(); ours = new Map(); turn++; },
  };
}
