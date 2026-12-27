import * as THREE from 'three';

// The buttoned leather chair from the office upstairs in the first Runaway Anchor, brought over: brass studs, wings, scrolled arms and carved feet. 89 cm wide and 1.12 m tall, front towards +z.
// p(shape, place, colour, surface) puts a shape into the room. The folds are darker by their `tone`, and the light on every corner does the rest.
const PI = Math.PI, V = (...a) => new THREE.Vector3(...a), lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v));
const HIDE = [1, 1, 1], SEAT = [1.12, 1.1, 1.06], PLUM = [.74, .7, .7], DEEP = [1.2, 1.1, 1.05], LEATHER = 'hide', BR = 'brassOld', WHITE = [1, 1, 1];
const round = (d, r) => { const t = 1 - clamp(d / r); return Math.sqrt(1 - t * t); }; // 0 at an edge, 1 a distance r in from it: how a padded edge turns

// ---- shapes
// A sheet of (nu + 1) by (nv + 1) points. at(i, j) gives x, y, z and how dark the leather is there. `out` is roughly which way its middle faces.
export function sheet(nu, nv, at, out, across) {
  const pos = [], tone = [], idx = [], uv = [], n = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [x, y, z, t = 1] = at(i, j); pos.push(x, y, z); tone.push(t); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * n + j, b = a + n; if (across?.(i, j)) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, b, b + 1, a, b + 1, a + 1); }
  const far = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]), across0 = [0], mid = nv >> 1; for (let i = 1; i <= nu; i++) across0.push(across0[i - 1] + far(i * n + mid, (i - 1) * n + mid)); // the grain of the leather, laid along the sheet without stretching
  for (let i = 0; i <= nu; i++) for (let j = 0, l = 0; j <= nv; j++) { if (j) l += far(i * n + j, i * n + j - 1); uv.push(across0[i], l); }
  return finish(pos, tone, idx, out && [(nu >> 1) * n + (nv >> 1), out], uv);
}
function finish(pos, tone, idx, facing, uv) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1)); g.setIndex(idx); g.computeVertexNormals();
  if (facing) { const [k, d] = facing, N = g.attributes.normal; if (N.getX(k) * d[0] + N.getY(k) * d[1] + N.getZ(k) * d[2] < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } }
  if (!uv) { uv = []; const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) uv.push(P.getX(i) - N.getX(i) * P.getY(i), P.getZ(i) - N.getZ(i) * P.getY(i)); } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); // a cushion: laid over the top and down the sides
  return g;
}
// Diamond buttoning, counted in steps: a diamond is 2n steps wide and 2n high, so its folds run along the edges of the triangles.
const diamonds = (n) => ({
  puff(i, j) { const a = (i + j) / (2 * n), b = (i - j) / (2 * n), d = Math.hypot(a - Math.round(a), b - Math.round(b)); return .72 * Math.sqrt(Math.abs(Math.sin(PI * a) * Math.sin(PI * b))) + .28 * (1 - Math.exp(-((d / .2) ** 2))); },
  button: (i, j) => i % n === 0 && j % n === 0 && (i / n + j / n) % 2 === 0, across: (i, j) => (i + j + 1) % (2 * n) === 0 || ((i - j) % (2 * n) !== 0 && ((Math.floor((i + j) / (2 * n)) + Math.floor((i - j) / (2 * n))) % 2 !== 0)),
});
const shade = (h) => .42 + .7 * h; // folds are darker than the tops, where the leather is rubbed

// Brass studs, all in one shape: [x, y, z, nx, ny, nz, radius]. sides: 6 for a nail, more for a button.
export function studs(list, sides = 6, tall = .62) {
  const pos = [], nor = [], idx = [], N = V(), T = V(), U = V(), q = V();
  for (const [x, y, z, nx, ny, nz, r] of list) {
    N.set(nx, ny, nz).normalize(); T.set(0, 1, 0); if (Math.abs(N.y) > .9) T.set(1, 0, 0); U.crossVectors(N, T).normalize(); T.crossVectors(U, N); const s = pos.length / 3, rings = sides > 6 ? [[1, 0, .35], [.72, .7, 1]] : [[1, 0, .5]];
    for (const [w, h, up] of rings) for (let k = 0; k < sides; k++) { const a = k / sides * 2 * PI; q.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(T, Math.sin(a)); pos.push(x + q.x * r * w + N.x * h * tall * r, y + q.y * r * w + N.y * h * tall * r, z + q.z * r * w + N.z * h * tall * r); q.addScaledVector(N, up).normalize(); nor.push(q.x, q.y, q.z); }
    pos.push(x + N.x * r * tall, y + N.y * r * tall, z + N.z * r * tall); nor.push(N.x, N.y, N.z); const top = s + sides * rings.length;
    for (let m = 0; m < rings.length; m++) for (let k = 0; k < sides; k++) { const a = s + m * sides + k, b = s + m * sides + (k + 1) % sides; if (m === rings.length - 1) idx.push(b, a, top); else idx.push(b, a, a + sides, b + sides, b, a + sides); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
// Points an even step apart along a line of points.
function paced(line, step) { const L = [0]; for (let i = 1; i < line.length; i++) L.push(L[i - 1] + Math.hypot(...line[i].map((v, k) => v - line[i - 1][k]))); const all = L.at(-1), n = Math.max(1, Math.round(all / step)), out = []; let k = 1; for (let i = 0; i <= n; i++) { const d = all * i / n; while (k < line.length - 1 && L[k] < d) k++; const t = (d - L[k - 1]) / (L[k] - L[k - 1] || 1); out.push(line[k].map((v, m) => lerp(line[k - 1][m], v, t))); } return out; }

// A stuffed cushion, bottom at y 0. lift(i, j) raises its top and shades it: [height, tone].
function cushion(w, h, d, r, nx, nz, lift = () => [0, 1], across) {
  const pos = [], tone = [], idx = [], iw = w / 2 - r, id = d / 2 - r, at = (i, j) => i * (nz + 1) + j, rim = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const [y, t] = lift(i, j); pos.push(lerp(-iw, iw, i / nx), h + y, lerp(-id, id, j / nz)); tone.push(t); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = at(i, j), b = at(i + 1, j); if (across?.(i, j)) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b + 1, b, a, a + 1, b + 1); }
  const corner = (i, j, a) => { for (let k = 0; k <= 3; k++) rim.push([at(i, j), a + k * PI / 6]); }; // once round, seen from above
  for (let j = 1; j < nz; j++) rim.push([at(nx, nz - j), 0]); corner(nx, 0, 0); for (let i = 1; i < nx; i++) rim.push([at(nx - i, 0), PI / 2]); corner(0, 0, PI / 2); for (let j = 1; j < nz; j++) rim.push([at(0, j), PI]); corner(0, nz, PI); for (let i = 1; i < nx; i++) rim.push([at(i, nz), PI * 1.5]); corner(nx, nz, PI * 1.5);
  const n = rim.length, ring = [...(r > .025 ? [[.5, .866, 0], [.866, .5, 0]] : r > .01 ? [[.7, .7, 0]] : []), [1, 0, 0], ...(h > .1 ? [[1, 0, .5]] : []), [1, 0, 1], [.4, -.8, 1]], f = Math.min(r, h * .45), low = Math.min(.012, r); let was = rim.map(([k]) => k);
  for (const [o, u, v] of ring) { const s = pos.length / 3; for (const [k, a] of rim) { const y0 = pos[k * 3 + 1] - h, y = u >= 0 && v === 0 ? h - f + f * u + y0 * u : u === 0 ? lerp(h - f, low, v) : low + low * u, rr = u < 0 ? r - low * (1 - o) : r * o; pos.push(pos[k * 3] + Math.cos(a) * rr, y, pos[k * 3 + 2] - Math.sin(a) * rr); tone.push(1); } for (let i = 0; i < n; i++) { const m = (i + 1) % n; idx.push(was[i], s + i, s + m, was[i], s + m, was[m]); } was = rim.map((_, i) => s + i); }
  return finish(pos, tone, idx, [at(nx >> 1, nz >> 1), [0, 1, 0]]);
}

// A short carved leg, fluted, with a brass shoe. It kicks out a little towards (kx, kz).
function claw(p, x, z, h, r, kx, kz) {
  const n = 20, leg = [[.24, .5], [.36, .46], [.55, .62], [.78, .98], [.92, 1.04], [1, .92]], out = (y) => .3 * r * (1 - y) ** 2;
  const g = sheet(n, leg.length - 1, (i, j) => { const [y, w] = leg[j], a = i / n * 2 * PI, f = i % 2 ? .86 : 1.05, k = r * w * (j ? f : 1); return [Math.cos(a) * k + kx * out(y), y * h, Math.sin(a) * k + kz * out(y), i % 2 ? .6 : 1.1]; }, [-1, 0, 0]); p(g, [x, 0, z], DEEP, 'mahog');
  p(new THREE.LatheGeometry([[0, 0], [.5, 0], [.56, .05], [.5, .24], [.52, .27], [.4, .28]].map(([w, y]) => new THREE.Vector2(w * r, y * h)), 12), [x + kx * out(.1), 0, z + kz * out(.1)], WHITE, BR);
}
// Turned on a lathe, like a table leg or a post. turns: [radius, height].
export const turned = (p, x, y, z, turns, color = WHITE, o = 'mahog', n = 12) => p(new THREE.LatheGeometry(turns.map(([r, h]) => new THREE.Vector2(r, h)), n), [x, y, z], color, o);
// ---- the chair
// E: how much wider on either side, for a sofa of three cushions. low: a back no higher than its arms, without wings (couch, below)
export function readingChair(p, E = 0, low = false) {
  const LEVEL = 1.115, nails = [], buttons = [], leather = (g, c = HIDE) => p(g, [0, 0, 0], c, LEATHER); // LEVEL: how high the back and the wings both are
  // the back: buttoned, level along the top, over it and down behind. Its roll is about 7 cm high, and ends level with the wings
  if (low) lowBack(p, E, buttons); else { const n = 4, Q = diamonds(n), nu = 40 + 16 * Math.round(E / .135), T = 32, P = 4, A = 6, B = 4, r = .045, wide = (y) => E + .285 + .075 * clamp((y - .5) / .55);
    const point = (i, k) => { const c = i - nu / 2, u = c / (nu / 2), up = LEVEL - .07, pleat = Math.sqrt(Math.abs(Math.sin(PI * c / (2 * n)))), v = Math.min(1, k / (T + P)), y = lerp(.44, up, v), x = u * wide(y), z = lerp(-.19, -.3, v) + .035 * u * u;
      const h = k <= T ? Q.puff(c, k) : lerp(Q.puff(c, T), pleat, clamp((k - T) / 2)), D = .034 * h; if (k <= T + P) return [x, y + D * .17, z + D * .98, shade(h)];
      if (k <= T + P + A) { const q = (k - T - P) / A, a = q * PI, R = r + .034 * lerp(h, .5, q); return [x, up + Math.sin(a) * R, z - r + Math.cos(a) * R, lerp(shade(h), 1, q)]; }
      const q = (k - T - P - A) / B; return [lerp(x, u * (.4 + E), q), lerp(up, .165, q), lerp(z - 2 * r - .017, -.42, Math.sqrt(q)), 1]; };
    leather(sheet(nu, T + P + A + B, point, [0, 0, 1], (i, j) => j < T && Q.across(i - nu / 2, j))); for (let i = n; i < nu; i += n) for (let k = n; k <= T; k += n) if (Q.button(i - nu / 2, k)) { const [x, y, z] = point(i, k); buttons.push([x, y, z + .002, 0, .17, 1, .0115]); } }

  // the wings
  for (const s of low ? [] : [-1, 1]) { const n0 = nails.length, leather = (g, c = HIDE) => p(g, [s * E, 0, 0], c, LEATHER);
    const mid = (y) => .315 + .085 * (y - .55) / .55, front = (y) => -.035 + .06 * (y - .5) / .6, top = (z, y = 1.1) => { const d = front(y) - z, R = .11; return LEVEL - (d < R ? R - Math.sqrt(Math.max(0, R * R - (R - d) ** 2)) : 0); }, fat = (y, z) => .043 * round(front(y) - z, .045) * round(top(z) - y, .045) * round(z + .425, .03);
    const zs = [.39, .33, .28, .24, .2, .165, .135, .105, .06, .036, .018, .006, 0], ys = [0, .15, .28, .33, .38, .44, .56, .68, .79, .88, .93, .965, .988, 1], m = zs.length;
    leather(sheet(2 * m - 2, ys.length - 1, (i, j) => { const inner = i < m, d = zs[inner ? i : 2 * m - 2 - i]; let y = .5, z = 0; for (let k = 0; k < 3; k++) { z = front(y) - d * (d > .38 ? (front(y) + .425) / .39 : 1); y = lerp(.5, top(z), ys[j]); } return [s * (mid(y) + (inner ? -1 : 1) * fat(y, z)), y, z]; }, [0, 0, 1]));
    const line = [], e = .017; for (let y = .69; y < 1.0; y += .02) line.push([y, front(y) - e]); for (let a = 0; a <= PI / 2; a += .1) line.push([LEVEL - .11 + Math.sin(a) * (.11 - e), front(1.1) - .11 + Math.cos(a) * (.11 - e)]); line.push([LEVEL - e, -.36]);
    for (const [y, z] of paced(line, .0205)) for (const side of [-1, 1]) { const q = .002, ty = (fat(y + q, z) - fat(y - q, z)) / (2 * q), tz = (fat(y, z + q) - fat(y, z - q)) / (2 * q); nails.push([s * (mid(y) + side * fat(y, z)), y, z, s * side, -ty - side * .155, -tz, .0062]); }
    for (let i = n0; i < nails.length; i++) nails[i][0] += s * E;
  }

  // the arms: buttoned inside and over the top, rolled under, and plain down the side
  for (const s of [-1, 1]) { const n0 = nails.length, b0 = buttons.length, leather = (g, c = HIDE) => p(g, [s * E, 0, 0], c, LEATHER);
    const n = 3, Q = diamonds(n), cx = .355, cy = .6, R = .088, J = 18, line = [[.272, .165, -1, 0], [.271, .3, -1, 0]], step = (.16 + R * PI * 150 / 180) / J; // the outline seen from the front, from the seat over the top to the floor: x, y and which way it faces
    for (let j = 0; j <= J; j++) { const l = j * step; if (l < .16) line.push([cx - R, .44 + l, -1, 0, j]); else { const a = PI - (l - .16) / R; line.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R, Math.cos(a), Math.sin(a), j]); } } for (const a of [10, -12, -34, -55, -74]) { const t = a * PI / 180; line.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R, Math.cos(t), Math.sin(t)]); } line.push([.396, .492, 1, -.3], [.4, .46, 1, 0], [.4, .36, 1, 0], [.4, .26, 1, 0], [.4, .165, 1, 0]);
    const zs = [[-.42], [-.33]]; for (let i = 0; i <= 24; i++) zs.push([-.24 + i * .56 / 24, 0, i]); for (const a of [0, .5, 1, PI / 2]) zs.push([.337 + .03 * Math.sin(a), .03 * (1 - Math.cos(a))]);
    leather(sheet(zs.length - 1, line.length - 1, (i, j) => { const [z, inset = 0, c] = zs[i], [x, y, nx, ny, k] = line[j], quilt = k !== undefined, e = quilt && c !== undefined ? clamp((24 - c) / 3) * clamp((J - k) / 3) : 0, h = quilt && c !== undefined ? Q.puff(c, k) : 0, d = (quilt ? .026 * lerp(.45, h, e) : 0) - inset; return [s * (x + nx * d), y + ny * d, z, lerp(1, shade(h), e)]; }, [0, 1, 0], (i, j) => { const k = j - 2, c = i - 2; return Q.across(c, k); }));
    leather(sheet(24, 5, (i, j) => { const a = i / 24 * 2 * PI, q = j / 4; if (j === 5) return [s * (cx + Math.cos(a) * .088), cy + Math.sin(a) * .088, .335]; return [s * (cx + Math.cos(a) * .084 * q), cy + Math.sin(a) * .084 * q, .362 + .012 * (1 - q * q)]; }, [0, 0, 1]), PLUM);
    leather(sheet(4, 9, (i, j) => { const u = i / 2 - 1; return [s * (.336 + u * .052), lerp(.165, .575, j / 9), .361 + .005 * (1 - u * u)]; }, [0, 0, 1]), PLUM);
    // studs up the inside, round and into the middle of the scroll; up the outside; and a line of bigger ones between
    const curl = []; for (let y = .185; y < .6; y += .02) curl.push([.296, y]); for (let a = PI; a > -2.1 * PI; a -= .12) { const t = (PI - a) / (3.1 * PI), q = lerp(.06, .024, t); curl.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
    for (const [x, y] of paced(curl, .0185)) nails.push([s * x, y, .366 + .008 * clamp(1 - Math.hypot(x - cx, y - cy) / .084), 0, 0, 1, .0058]); for (const [, y] of paced([[0, .185], [0, .525]], .0185)) nails.push([s * .378, y, .363, 0, 0, 1, .0058]); for (const [, y] of paced([[0, .19], [0, .5]], .031)) buttons.push([s * .337, y, .366, 0, 0, 1, .0085]);
    buttons.push([s * cx, cy, .374, 0, 0, 1, .014]); for (const [z] of paced([[-.4], [.345]], .0205)) nails.push([s * .4005, .192, z, s, 0, 0, .0062]);
    for (let i = n0; i < nails.length; i++) nails[i][0] += s * E; for (let i = b0; i < buttons.length; i++) buttons[i][0] += s * E;
  }

  // the seat cushion, piped round its top edge
  for (const x0 of E ? [-1, 0, 1].map((k) => k * (.545 + 2 * E) / 3) : [0]) { const w = E ? (.545 + 2 * E) / 3 - .006 : .535, d = .585, h = .15, y = .335, z = .0725; p(cushion(w, h, d, .028, 10, 10, (i, j) => { const u = i / 5 - 1, v = j / 5 - 1; return [.02 * (1 - u * u) * (1 - v * v), 1 + .12 * (1 - Math.hypot(u, v) * .7)]; }), [x0, y, z], SEAT, LEATHER);
    const pipe = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, PI * 1.5]]) for (const a of [0, PI / 4, PI / 2]) pipe.push(V(sx * (w / 2 - .028) + Math.cos(a0 + a) * .0268, 0, sz * (d / 2 - .028) + Math.sin(a0 + a) * .0268)); for (const yy of [y + h - .0212, y + .03]) p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipe, true, 'catmullrom', .1), low ? 28 : 44, .005, low ? 4 : 5, true), [x0, yy, z], PLUM, LEATHER); }
  // the rail under it, with a row of buttons and a brass knob
  { const H = .2755 + E, spots = E ? Array.from({ length: 2 * Math.floor(H / .0725) }, (_, i, n = Math.floor(H / .0725)) => (i - n + .5) * .0725) : [-.215, -.145, -.0725, .0725, .145, .215], y0 = .165, y1 = .34, at = (x, y) => { let z = .345 + .014 * Math.sqrt(1 - Math.min(1, Math.abs((y - y0) / (y1 - y0) * 2 - 1)) ** 4), t = 1; for (const q of spots) { const f = Math.exp(-(((x - q) / .017) ** 2 + ((y - .236) / .02) ** 2)); z -= .013 * f; t -= .4 * f; } return [x, y, z, t]; };
    { const nx = low ? 72 : 38 + Math.round(E * 138), ny = low ? 8 : 12; leather(sheet(nx, ny, (i, j) => at(lerp(-H, H, i / nx), lerp(y0, y1, j / ny)), [0, 0, 1])); }; for (const q of spots) buttons.push([...at(q, .236).slice(0, 3), 0, 0, 1, .008]); for (const y of low ? [.188, .308] : [.186, .292, .312]) for (const [x] of paced([[.0135 - H], [H - .0135]], low ? .034 : .0187)) nails.push([x, y, at(x, y)[2], 0, 0, 1, low ? .0075 : .0058]); p(new THREE.SphereGeometry(.021, 16, 10), [0, .236, .372], WHITE, BR); buttons.push([0, .236, .358, 0, 0, 1, .026]); }
  p(studs(nails), [0, 0, 0], WHITE, BR); p(studs(buttons, low ? 6 : 9, .7), [0, 0, 0], WHITE, BR);
  slab(p, .834 + 2 * E, .022, .812, .154, -.0245); for (const sx of [-1, 1]) for (const [z, kz] of [[.31, 1], [-.355, -1]]) claw(p, sx * (.345 + E), z, .145, .06, sx, kz); if (E) for (const [z, kz] of [[.31, 1], [-.355, -1]]) claw(p, 0, z, .145, .06, 0, kz);
}
// a thin brass band all round, with a board inside it
function slab(p, w, h, d, y, z = 0) { p(cushion(w, h, d, .006, Math.round(w / .1), Math.round(d / .1)), [0, y - h / 2, z], WHITE, BR); }
// ---- a Chesterfield couch, from the same workshop as the chair: buttoned leather, a low rolled back that you can see the room over, and three loose cushions. About 1.95 m wide, the front towards +z
const WIDER = .5, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export function couch(p) { readingChair(p, WIDER, true); const list = []; behind(p, WIDER, list); p(studs(list), [0, 0, 0], WHITE, BR); }
function lowBack(p, E, buttons) {
  const n = 4, Q = diamonds(n), nu = 40 + 16 * Math.round(E / .135), T = 16, P = 3, A = 7, B = 1, r = .05, up = .725, wide = (y) => E + .275 + .13 * ease((y - .6) / .1); // over the arms it spreads out to their full width
  const point = (i, k) => { const c = i - nu / 2, u = c / (nu / 2), pleat = Math.sqrt(Math.abs(Math.sin(PI * c / (2 * n)))), v = Math.min(1, k / (T + P)), y = lerp(.43, up, v), W = wide(y), x = u * W, e = round((1 - Math.abs(u)) * W, .055), z = lerp(-.215, -.285, v), mid = z - r;
    const h = k <= T ? Q.puff(c, k) : lerp(Q.puff(c, T), pleat, clamp((k - T) / 2)), D = .034 * h; if (k <= T + P) return [x, y + D * .17, lerp(mid, z + D * .98, e), shade(h)];
    if (k <= T + P + A) { const q = (k - T - P) / A, a = q * PI, R = (r + .034 * lerp(h, .5, q)) * e; return [x, up + Math.sin(a) * R, mid + Math.cos(a) * R, lerp(shade(h), 1, q)]; }
    const q = (k - T - P - A) / B; return [lerp(x, u * (E + .4), q), lerp(up, .165, q), lerp(mid - (r + .017) * e, -.42, Math.sqrt(q)), 1]; };
  p(sheet(nu, T + P + A + B, point, [0, 0, 1], (i, j) => j < T && Q.across(i - nu / 2, j)), [0, 0, 0], HIDE, LEATHER); for (let i = n; i < nu; i += n) for (let k = n; k <= T; k += n) if (Q.button(i - nu / 2, k)) { const [x, y, z] = point(i, k); buttons.push([x, y, z + .002, 0, .17, 1, .0115]); }
}
// What you see of it from the tables: plain leather drawn tight round the frame, and nailed down
function behind(p, E, list) {
  const half = [[0, -.45], [E * .5 + .1, -.449], [E + .3, -.446], [E + .39, -.436], [E + .435, -.41], [E + .452, -.37], [E + .455, -.3], [E + .447, -.285], [E + .4, -.28]], path = [...half.slice(1).reverse().map(([x, z]) => [-x, z]), ...half], ys = [.165, .17, .35, .54, .62, .665, .692, .704, .704], tuck = [.02, 0, -.004, -.004, 0, .01, .03, .055, .12], n = path.length - 1;
  p(sheet(n, ys.length - 1, (i, j) => { const [x, z] = path[i], q = tuck[j]; return [x - Math.sign(x) * q * .8 * clamp((Math.abs(x) - E) / .4), ys[j], z + q * (z < -.33 ? 1 : 0), .82 + .18 * Math.min(1, (ys[j] - .16) * 4)]; }, [0, 0, -1]), [0, 0, 0], HIDE, LEATHER);
  for (const [x] of paced([[-E - .38], [E + .38]], .036)) list.push([x, .19, -.4515 + (Math.abs(x) > E + .31 ? .006 : 0), 0, 0, -1, .0075]);
}
// ---- a small wingback, for the desk in the cozy room: slim arms, short wings and a buttoned back, on four plain wooden legs. 66 cm wide and 97 cm tall, the front towards +z
export function wingChair(p) {
  const nails = [], buttons = [], LEVEL = .97, UP = .925, leather = (g, c = HIDE) => p(g, [0, 0, 0], c, LEATHER);
  { const n = 4, Q = diamonds(n), nu = 32, T = 28, P = 3, A = 6, B = 4, r = .032, wide = (y) => .25 + .022 * ease((y - .6) / .3); // the back: buttoned, rolled over the top and plain behind
    const point = (i, k) => { const c = i - nu / 2, u = c / (nu / 2), pleat = Math.sqrt(Math.abs(Math.sin(PI * c / (2 * n)))), v = Math.min(1, k / (T + P)), crown = .018 * (1 - u * u), y = lerp(.4, UP - .03 + crown, v), x = u * wide(y), z = lerp(-.185, -.285, v) + .03 * u * u;
      const h = k <= T ? Q.puff(c, k) : lerp(Q.puff(c, T), pleat, clamp((k - T) / 2)), D = .026 * h; if (k <= T + P) return [x, y + D * .17, z + D * .98, shade(h)];
      if (k <= T + P + A) { const q = (k - T - P) / A, a = q * PI, R = r + .026 * lerp(h, .4, q); return [x, y + Math.sin(a) * R, z - r + Math.cos(a) * R, lerp(shade(h), 1, q)]; }
      const q = (k - T - P - A) / B; return [lerp(x, u * .285, q), lerp(y, .165, q), lerp(z - 2 * r - .01, -.345, q), 1]; };
    leather(sheet(nu, T + P + A + B, point, [0, 0, 1], (i, j) => j < T && Q.across(i - nu / 2, j))); for (let i = n; i < nu; i += n) for (let k = n; k <= T; k += n) if (Q.button(i - nu / 2, k)) { const [x, y, z] = point(i, k); buttons.push([x, y, z + .002, 0, .17, 1, .0095]); } }
  // each side is one padded piece: a wing beside your head that sweeps down into the arm
  const F = .3, BACK = -.375, ARM = .632, top = (z) => lerp(ARM, LEVEL, ease((-.035 - z) / .2)) - .02 * (1 - round(F - z, .06)) - .012 * ease((-.24 - z) / .13), slope = (z) => (top(z + .002) - top(z - .002)) / .004, mid = (y, z) => .284 + .03 * ease((y - .62) / .3) * ease((z - BACK) / .2);
  const fat = (y, z) => .034 * round(F - z, .034) * round((top(z) - y) / Math.hypot(1, slope(z)), .034) * round(z - BACK, .03), zs = [F, F - .003, F - .01, F - .021, F - .034, .21, .14, .07, .02, -.02, -.045, -.07, -.095, -.12, -.145, -.17, -.195, -.22, -.25, -.29, -.33, BACK + .03, BACK + .015, BACK + .005, BACK], m = zs.length, ys = [0, .2, .4, .58, .72, .82, .89, .935, .965, .985, .996, 1];
  for (const s of [-1, 1]) {
    leather(sheet(2 * m - 1, ys.length - 1, (i, j) => { const inner = i < m, z = zs[inner ? m - 1 - i : i - m], y = lerp(.165, top(z), ys[j]); return [s * (mid(y, z) + (inner ? -1 : 1) * fat(y, z)), y, z, inner ? .92 : 1]; }, [0, 0, 1]));
    const line = []; for (let y = .185; y < ARM - .05; y += .02) line.push([y, F - .03]); for (let z = F - .045; z > BACK + .03; z -= .008) line.push([top(z) - .03 * Math.hypot(1, slope(z)), z]); // brass nails along the edge, outside
    for (const [y, z] of paced(line, .021)) nails.push([s * (mid(y, z) + fat(y, z)), y, z, s, 0, 0, .0054]);
  }
  // the seat: one loose cushion, on a frame nailed along the front
  p(cushion(.505, .125, .53, .026, 10, 10, (i, j) => { const u = i / 5 - 1, v = j / 5 - 1; return [.018 * (1 - u * u) * (1 - v * v), 1 + .1 * (1 - Math.hypot(u, v) * .7)]; }), [0, .332, .05], SEAT, LEATHER); p(cushion(.57, .172, .625, .012, 6, 6), [0, .163, -.028], PLUM, LEATHER); for (const [x] of paced([[-.245], [.245]], .0245)) nails.push([x, .186, .2855, 0, 0, 1, .0054]);
  p(studs(nails), [0, 0, 0], WHITE, BR); p(studs(buttons, 9, .7), [0, 0, 0], WHITE, BR);
  for (const s of [-1, 1]) { turned(p, s * .262, 0, .25, [[0, 0], [.0125, 0], [.0145, .02], [.021, .13], [.0225, .166]], DEEP); turned(p, s * .262, 0, -.315, [[0, 0], [.0125, 0], [.0145, .02], [.021, .13], [.0225, .166]], DEEP); }
}
// Puts these shapes into the room, k (src/kit.js): the folds are in their `tone`. dye: what the leather is dyed with
export const upholster = (k, dye = [1, 1, 1]) => (geo, at, c, mat, turn = [0, 0, 0]) => { const T = geo.attributes.tone, A = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < A.length / 3; i++) for (let j = 0; j < 3; j++) A[i * 3 + j] = T ? T.getX(i) : 1; geo.setAttribute('color', new THREE.BufferAttribute(A, 3)); k.add(mat, geo, { at, r: turn, c: mat === LEATHER ? c.map((v, i) => v * dye[i]) : c }); };
