import * as THREE from 'three';

// Builds the whole place out of two kinds of shapes.
// Big plain ones (walls, floors, shelves, counters) are patches: each has its own piece of the light map, so shadows on it are as sharp as the map allows.
// Small or fancy ones (books, bottles, chairs) keep their light at their corners.
// Everything that catches light has a place in one big sheet, W wide: pieces of the map first, then one dot for each corner.
export const W = 4096;
const POWER = { street: 2.2, front: 2.2, old: 2.2, shop: 1, stairs: 1.6, bar: 3.4, den: 3.4, denSeat: 3.4, deep: 3.6, deepSeat: 3.6 }; // how strong the lamps are in each part, all together
// The parts in the order they lie on the sheet, and in groups, each on rows of its own: the light in a group can be set by itself (src/lights.js)
export const GROUPS = { bar: ['bar', 'stairs', 'denShut', 'denOpen', 'denGap'], den: ['den', 'denSeat'], shop: ['doorOpen', 'shop', 'doorShut', 'entryOpen'], out: ['front', 'old', 'street', 'entryShut'], deep: ['deep', 'deepSeat', 'deepScreen'] };
const ZONE = Object.values(GROUPS).flat(), GROUP = Object.fromEntries(Object.entries(GROUPS).flatMap(([g, l]) => l.map((z) => [z, g])));
const V = (...a) => new THREE.Vector3(...a);
const _c = new THREE.Color();
const rgb = (c) => { if (Array.isArray(c)) return c; _c.set(c ?? 0xffffff); return [_c.r, _c.g, _c.b]; };

export class Kit {
  constructor(density = 60) { this.density = density; this.groups = new Map(); this.charts = []; this.dots = 0; this.lamps = []; this.zone = 'shop'; this.scale = 1; this.sign = 1; }

  // Lamps up on the wall and the ceiling, as against a fire, a candle or a lamp on a table: the ones that go up and down when you choose another light. Not on the stairs, where you have to see your step. How much they shine is kept below zero, which is how everything else knows them
  main(f) { const was = this.sign; if (!['stairs', 'street', 'front', 'old'].includes(this.zone)) this.sign = -1; f(this); this.sign = was; }

  group(mat, kind) { const key = `${this.zone}|${mat}|${kind}`; let g = this.groups.get(key); if (!g) this.groups.set(key, g = { key, zone: this.zone, mat, kind, pos: [], nor: [], uv: [], col: [], glow: [], idx: [], chart: [], cuv: [], dot: [] }); return g; }

  // f(u, v) gives [x, y, z, nx, ny, nz]. w, h: how big it is, in metres. n: into how many pieces it is cut. o.uv: [across, along] in metres for the picture on it
  patch(mat, f, w, h, nu = 1, nv = 1, o = {}) {
    const g = this.group(mat, 'lm'), base = g.pos.length / 3, d = this.density * (o.d ?? 1) * this.scale, cw = Math.max(2, Math.ceil(w * d) + 1), ch = Math.max(2, Math.ceil(h * d) + 1), id = this.charts.length, c = rgb(o.c), e = (o.glow || 0) * this.sign;
    this.charts.push({ id, zone: this.zone, f, w: Math.min(cw, W), h: Math.min(ch, 2048), flip: false });
    const [ou, ov] = o.at || [0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v); g.pos.push(p[0], p[1], p[2]); g.nor.push(p[3], p[4], p[5]);
      const t = o.uv ? o.uv(u, v) : [ou + u * w, ov + v * h]; g.uv.push(t[0], t[1]); g.col.push(...c); g.glow.push(e); g.chart.push(id); g.cuv.push(u, v);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, k = a + nu + 1, m = k + 1; g.idx.push(a, b, m, a, m, k); }
  }

  // A flat piece: a corner P and two sides U and V. It faces U x V.
  quad(mat, P, U, Vv, o = {}) {
    const p = V(...P), u = V(...U), v = V(...Vv), n = V().crossVectors(u, v).normalize(), w = u.length(), h = v.length(), m = this.m; if (m) { p.applyMatrix4(m); u.transformDirection(m).multiplyScalar(w); v.transformDirection(m).multiplyScalar(h); n.transformDirection(m); }
    const [ou, ov] = o.at || [0, 0], uv = o.uv || (o.turn ? (a, b) => [ou + b * h, ov + a * w] : (a, b) => [ou + a * w, ov + b * h]);
    this.patch(mat, (a, b) => [p.x + u.x * a + v.x * b, p.y + u.y * a + v.y * b, p.z + u.z * a + v.z * b, n.x, n.y, n.z], w, h, 1, 1, { ...o, uv });
  }

  // A wall with openings: a flat piece as above, w long and h high, with holes [x0, y0, x1, y1]
  wall(mat, P, U, Vv, holes = [], o = {}) {
    const u = V(...U), v = V(...Vv), w = u.length(), h = v.length(); u.normalize(); v.normalize(); const xs = [...new Set([0, w, ...holes.flatMap((q) => [q[0], q[2]])])].sort((a, b) => a - b), [ou, ov] = o.at || [0, 0];
    for (let i = 1; i < xs.length; i++) { const a = xs[i - 1], b = xs[i], hs = holes.filter((q) => q[0] < b - 1e-6 && q[2] > a + 1e-6).sort((p, q) => p[1] - q[1]); let y = 0; const put = (y0, y1) => { if (y1 - y0 > 1e-4) this.quad(mat, V(...P).addScaledVector(u, a).addScaledVector(v, y0).toArray(), u.clone().multiplyScalar(b - a).toArray(), v.clone().multiplyScalar(y1 - y0).toArray(), { ...o, at: [ou + a, ov + y0] }); }; for (const q of hs) { put(y, q[1]); y = q[3]; } put(y, h); }
  }

  // A box by its two far corners. bevel: how much its edges are rounded, which is what catches the light. skip: faces nobody sees, out of 'xXyYzZ' (small letter: the low side)
  box(mat, x0, y0, z0, x1, y1, z1, o = {}) {
    const b = Math.min(o.bevel ?? 0, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01), skip = o.skip || '', S = [x1 - x0, y1 - y0, z1 - z0], long = o.grain ? 'xyz'.indexOf(o.grain) : S.indexOf(Math.max(...S)), r = this.rnd ? this.rnd() : 0, at = o.at || (o.still ? [0, 0] : [r * 3, r * 7 % 3]);
    const lo = [x0, y0, z0], hi = [x1, y1, z1];
    for (let a = 0; a < 3; a++) for (const s of [0, 1]) {
      if (skip.includes('xXyYzZ'[a * 2 + s])) continue; const i = (a + 1) % 3, j = (a + 2) % 3, P = [0, 0, 0], U = [0, 0, 0], Q = [0, 0, 0]; P[a] = s ? hi[a] : lo[a]; const [p, q] = s ? [i, j] : [j, i]; P[p] = lo[p] + b; P[q] = lo[q] + b; U[p] = S[p] - 2 * b; Q[q] = S[q] - 2 * b;
      this.quad(mat, P, U, Q, { ...o, at, turn: q === long }); // the picture's long way runs along the longest side
    }
    if (b > 0) for (let a = 0; a < 3; a++) for (const s of [0, 1]) for (const t of [0, 1]) { // the twelve edges
      const i = (a + 1) % 3, j = (a + 2) % 3; if (skip.includes('xXyYzZ'[i * 2 + s]) || skip.includes('xXyYzZ'[j * 2 + t])) continue;
      const E = (k, w) => { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = lo[a] + b + (S[a] - 2 * b) * w; const q = k * Math.PI / 2; n[i] = (s ? 1 : -1) * Math.cos(q); n[j] = (t ? 1 : -1) * Math.sin(q); p[i] = (s ? hi[i] - b : lo[i] + b) + n[i] * b; p[j] = (t ? hi[j] - b : lo[j] + b) + n[j] * b; return [p, n]; };
      const M = this.m?.clone(), at3 = (u, v) => { const [p, n] = E(u, v), P = V(...p), N = V(...n); if (M) { P.applyMatrix4(M); N.transformDirection(M); } return [P.x, P.y, P.z, N.x, N.y, N.z]; };
      const A = at3(0, 0), B = at3(1, 0), C = at3(0, 1), flip = V(B[0] - A[0], B[1] - A[1], B[2] - A[2]).cross(V(C[0] - A[0], C[1] - A[1], C[2] - A[2])).dot(V(A[3] + B[3], A[4] + B[4], A[5] + B[5])) < 0;
      this.patch(mat, (u, v) => at3(flip ? 1 - u : u, v), b * 1.5, S[a] - 2 * b, o.fine || 1, 1, { ...o, uv: (u, v) => [at[0] + u * b, at[1] + v * S[a]] });
    }
  }

  // A shape turned round an upright line, or anything else three.js can make, lit at its corners. c: its colour. glow: how much it shines by itself
  add(mat, geo, o = {}) {
    if (!geo.index) { const n = geo.attributes.position.count; geo.setIndex(Array.from({ length: n }, (_, i) => i)); }
    const m = new THREE.Matrix4(); if (o.m) m.copy(o.m); else m.compose(V(...(o.at || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]), 'YXZ')), typeof o.s === 'number' ? V(o.s, o.s, o.s) : V(...(o.s || [1, 1, 1]))); if (this.m) m.premultiply(this.m);
    const g = this.group(mat, 'vx'), base = g.pos.length / 3, P = geo.attributes.position, N = geo.attributes.normal, T = geo.attributes.uv, C = geo.attributes.color, nm = new THREE.Matrix3().getNormalMatrix(m), p = V(), n = V(), c = rgb(o.c), mirror = m.determinant() < 0;
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); g.pos.push(p.x, p.y, p.z); g.nor.push(n.x, n.y, n.z); const t = T ? (o.uv ? o.uv(T.getX(i), T.getY(i)) : [T.getX(i), T.getY(i)]) : [0, 0]; g.uv.push(t[0], t[1]); g.col.push(c[0] * (C ? C.getX(i) : 1), c[1] * (C ? C.getY(i) : 1), c[2] * (C ? C.getZ(i) : 1)); g.glow.push((o.glow || 0) * this.sign); g.dot.push(this.dots++); }
    const I = geo.index.array; for (let i = 0; i < I.length; i += 3) mirror ? g.idx.push(base + I[i], base + I[i + 2], base + I[i + 1]) : g.idx.push(base + I[i], base + I[i + 1], base + I[i + 2]);
  }
  // a small flat piece lit at its four corners: the back of a book, a label
  leaf(mat, P, U, Q, uv = (u, v) => [u, v], c, glow = 0) {
    const p = V(...P), u = V(...U), v = V(...Q), n = V().crossVectors(u, v).normalize(), M = this.m, g = this.group(mat, 'vx'), base = g.pos.length / 3, col = rgb(c);
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = V().copy(p).addScaledVector(u, a).addScaledVector(v, b), m = V().copy(n); if (M) { q.applyMatrix4(M); m.transformDirection(M); } g.pos.push(q.x, q.y, q.z); g.nor.push(m.x, m.y, m.z); g.uv.push(...uv(a, b)); g.col.push(...col); g.glow.push(glow * this.sign); g.dot.push(this.dots++); }
    g.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  lathe(mat, pts, o = {}) { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-5), y)), o.n || 24); this.add(mat, g, o); }
  tube(mat, pts, r, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), !!o.closed, 'catmullrom', o.tension ?? .5); this.add(mat, new THREE.TubeGeometry(c, o.n || pts.length * 5, r, o.k || 8, !!o.closed), o); }
  cyl(mat, r0, r1, h, o = {}) { this.add(mat, new THREE.CylinderGeometry(r0, r1, h, o.n || 20, 1, !!o.open), o); }
  // a strip with a shape, such as a cornice: prof is [out, up] points; it runs from A along U and leans out towards N
  strip(mat, prof, A, U, N, o = {}) {
    const a = V(...A), u = V(...U), n = V(...N).normalize(), len = u.length(); let s = 0;
    for (let i = 1; i < prof.length; i++) { const [x0, y0] = prof[i - 1], [x1, y1] = prof[i], h = Math.hypot(x1 - x0, y1 - y0); if (h < 1e-5) continue; const q = V().copy(n).multiplyScalar(x1 - x0).add(V(0, y1 - y0, 0)), P = V().copy(a).addScaledVector(n, x0).add(V(0, y0, 0)), dir = V().crossVectors(u, q); const out = V().copy(n).multiplyScalar(y1 - y0).add(V(0, -(x1 - x0), 0)); const at = [s, 0]; if (dir.dot(out) * (o.inside ? -1 : 1) >= 0) this.quad(mat, P.toArray(), u.toArray(), q.toArray(), { ...o, at: [0, s] }); else this.quad(mat, P.clone().add(u).toArray(), u.clone().negate().toArray(), q.toArray(), { ...o, at: [0, s] }); s += h; void at; }
  }
  at(x, y, z, ry, f) { const old = this.m; this.m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); if (old) this.m.premultiply(old); f(this); this.m = old; }
  // by: its colour at each time of day, for one that stands for a window. own: one you can turn off, whose light is kept apart. light: a ball at p of size r. c: its colour times its strength. down: only shines in a cone round `dir`. A lamp's zones: where it can reach, to save time
  lamp(p, c, k, o = {}) { k *= POWER[this.zone] || 1; const q = V(...p), dir = V(...(o.dir || [0, -1, 0])).normalize(); if (this.m) { q.applyMatrix4(this.m); dir.transformDirection(this.m); } const [r, g, b] = rgb(c); this.lamps.push({ p: q.toArray(), c: [r * k, g * k, b * k], r: o.r ?? .05, clear: o.clear ?? o.r ?? .05, dir: dir.toArray(), cone: o.cone ?? -1, soft: o.soft ?? .3, size: o.size, far: o.far || 12, own: !!o.own, by: o.by, main: this.sign < 0, zone: this.zone }); }

  // Finds every piece its place on the sheet.
  pack() {
    for (const c of this.charts) if (c.h > c.w) { c.flip = true; [c.w, c.h] = [c.h, c.w]; }
    const list = [...this.charts].sort((a, b) => ZONE.indexOf(a.zone) - ZONE.indexOf(b.zone) || b.h - a.h || b.w - a.w), sky = [{ x: 0, y: 0, w: W }]; let y = 0, now = GROUP[list[0].zone]; this.rows = { [now]: [0, 0] }; // the skyline: how high the sheet is filled at each place. Each piece goes where it sits lowest
    for (const c of list) { const g = GROUP[c.zone]; if (g !== now) { this.rows[now][1] = y; now = g; this.rows[g] = [y, y]; sky.splice(0, sky.length, { x: 0, y, w: W }); } let best = null; for (let i = 0; i < sky.length; i++) { const x = sky[i].x; if (x + c.w > W) break; let top = 0, w = c.w; for (let j = i; w > 0; j++) { top = Math.max(top, sky[j].y); w -= sky[j].w; if (best && top >= best.top) break; } if (w <= 0 && (!best || top < best.top)) best = { top, i, x }; }
      c.x = best.x; c.y = best.top; y = Math.max(y, best.top + c.h); const end = c.x + c.w; let i = best.i; while (i < sky.length && sky[i].x < end) { const s = sky[i]; if (s.x + s.w <= end) sky.splice(i, 1); else { s.w -= end - s.x; s.x = end; break; } } sky.splice(best.i, 0, { x: c.x, y: c.y + c.h, w: c.w }); for (let q = Math.max(1, best.i - 1); q < Math.min(sky.length, best.i + 3); q++) if (sky[q].y === sky[q - 1].y) { sky[q - 1].w += sky[q].w; sky.splice(q--, 1); } }
    this.rows[now][1] = y; this.dotRow = y; this.H = y + Math.ceil(this.dots / W); return this;
  }
  // where a spot on a piece is on the sheet, in dots
  spot(c, u, v) { return c.flip ? [c.x + .5 + v * (c.w - 1), c.y + .5 + u * (c.h - 1)] : [c.x + .5 + u * (c.w - 1), c.y + .5 + v * (c.h - 1)]; }
  // Every dot's place and which way it faces, for the bake
  sheet() {
    const n = W * this.H, pos = new Float32Array(n * 4), nor = new Float32Array(n * 4);
    for (const c of this.charts) for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) { let a = i / (c.w - 1), b = j / (c.h - 1); const ia = .3 / (c.w - 1), ib = .3 / (c.h - 1); a = Math.min(1 - ia, Math.max(ia, a)); b = Math.min(1 - ib, Math.max(ib, b)); const p = c.flip ? c.f(b, a) : c.f(a, b), k = ((c.y + j) * W + c.x + i) * 4; pos[k] = p[0]; pos[k + 1] = p[1]; pos[k + 2] = p[2]; pos[k + 3] = 1; nor[k] = p[3]; nor[k + 1] = p[4]; nor[k + 2] = p[5]; }
    for (const g of this.groups.values()) if (g.kind === 'vx') g.dot.forEach((d, i) => { const k = (this.dotRow * W + d) * 4; for (let q = 0; q < 3; q++) { pos[k + q] = g.pos[i * 3 + q]; nor[k + q] = g.nor[i * 3 + q]; } pos[k + 3] = 2; });
    return { pos, nor };
  }
}
export function dice(s = 7) { return () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
