// Shared objects of the Electricity field. Two rules hold everywhere:
//   1. The yellow beads are ELECTRONS. They leave the battery at minus and come back at plus.
//   2. `run` is always counted in beads that have gone by, never in distance. Wires in one loop get the same run, whatever their
//      size, and where a wire splits the runs add up. So equal current looks equal, and nothing is lost at a junction.
// g is the flat drawing surface, w is a space() from engine/solid.mjs, K is the palette. Space is x right, y away, z up.
import { TAU, add, clamp, dist, hash, lerp, mod, rad, range, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SANS, SERIF } from "../../engine/draw.mjs";

/** The view every object in the field is drawn from. space(g, { ...VIEW, at: [x, y] }) stands an object on the page at x, y. */
export const VIEW = { yaw: 0, pitch: 22 };
/** Wire is 13 thick with a bead every 20 or so. The lamp is 380 tall, the battery 400. */
export const WIRE = 13, GAP = 20;

const warmth = (K) => mix(K.charge, K.vermilion, 0.28); // the color of light around charge: plain yellow turns green on this ground
const scaleOf = (w) => Math.sqrt([[1, 0, 0], [0, 1, 0], [0, 0, 1]].reduce((s, v) => s + dist(w.p(v), w.p([0, 0, 0])) ** 2, 0) / 2);
const seen = (g, c, r) => { const v = g.env.view; return !v || (c[0] > v[0] - r && c[0] < v[2] + r && c[1] > v[1] - r && c[1] < v[3] + r); };
const at3 = (o, q) => [o[0] + q[0], o[1] + q[1], o[2] + (q[2] ?? 0)];
/** Lay a z-up shape along x instead. */
const laid = (axis) => (axis === "x" ? ([x, y, z]) => [z, y, -x] : axis === "y" ? ([x, y, z]) => [x, z, -y] : (q) => q);

// ---------------------------------------------------------------- charge

/** One electron at a page point. r in world units. Shows its minus sign when it is large enough on the screen. */
export function electron(g, K, c, r = 4.4, o = {}) {
  const { a = 1, glow = 1, sign = true } = o, R = r / g.px;
  if (r <= 0 || a <= 0) return;
  if (R < 1.5) return void g.circle(c, r * 1.15, { fill: K.charge, alpha: a });
  if (glow) R < 5.5 ? g.circle(c, r * 2.1, { fill: warmth(K), alpha: 0.14 * glow * a, blend: "screen" }) : g.glow(c, r * 3, warmth(K), 0.55 * glow * a);
  g.circle(c, r, { fill: R < 5 ? K.charge : g.radial(c, r, [[0, shade(K.charge, 0.65)], [0.45, K.charge], [1, shade(K.charge, -0.26)]], [c[0] - r * 0.35, c[1] - r * 0.4]), stroke: K.edge, width: R < 3 ? 0.7 : 1, alpha: a });
  if (sign && R > 9) g.line([[c[0] - r * 0.45, c[1]], [c[0] + r * 0.45, c[1]]], { stroke: K.edge, thick: r * 0.2, alpha: a * 0.85 });
}
/** The place of a missing electron: a hollow ring. Used on plus plates and in p-type silicon. */
export function hole(g, K, c, r = 4.4, o = {}) {
  const { a = 1 } = o; if (r <= 0 || a <= 0) return;
  g.circle(c, r, { fill: alpha(K.edge, 0.75), stroke: shade(K.vermilion, 0.45), width: Math.max(1, Math.min(2.4, (r * 0.22) / g.px)), alpha: a });
  if (r / g.px > 7) g.line([[[c[0] - r * 0.42, c[1]], [c[0] + r * 0.42, c[1]]], [[c[0], c[1] - r * 0.42], [c[0], c[1] + r * 0.42]]], { stroke: shade(K.vermilion, 0.45), thick: r * 0.17, alpha: a });
}
/** An atom of a metal, minus its loose electron. It stays put. color defaults to copper. hot (0 to 1) makes it glow. To show heat, move c a little each frame. */
export function ion(g, K, c, r = 16, o = {}) {
  const { a = 1, color = K.copper, hot = 0, sign = true } = o, m = mix(color, mix(K.vermilion, K.charge, 0.45), hot);
  g.circle(c, r, { fill: g.radial(c, r * 1.02, [[0, shade(m, 0.45)], [0.35, shade(m, 0.08)], [0.8, shade(m, -0.3)], [1, shade(m, -0.42)]], [c[0] - r * 0.36, c[1] - r * 0.42]), stroke: K.edge, width: 1, alpha: a });
  if (sign && r / g.px > 10) g.line([[[c[0] - r * 0.3, c[1]], [c[0] + r * 0.3, c[1]]], [[c[0], c[1] - r * 0.3], [c[0], c[1] + r * 0.3]]], { stroke: K.edge, thick: r * 0.11, alpha: a * 0.6 });
}

// ---------------------------------------------------------------- wire

/** Corner points in, bent wire out: straight runs with round corners of radius r. */
export function route(pts, r = 34) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], u = unit(sub(a, b)), v = unit(sub(c, b)), k = Math.min(r, dist(a, b) * 0.499, dist(b, c) * 0.499), p = add(b, u, k), q = add(b, v, k);
    for (let j = 0; j <= 10; j++) { const t = j / 10, s = 1 - t, h = 0.4477; const P1 = add(b, u, k * h), P2 = add(b, v, k * h); out.push([0, 1].map((n) => s * s * s * p[n] + 3 * s * s * t * P1[n] + 3 * s * t * t * P2[n] + t * t * t * q[n])); }
  }
  out.push(pts.at(-1)); return out;
}
/** Beads along a flat line. run is in beads. gap is rounded so a whole number fits, which keeps junctions in step. */
export function beads(g, K, pts, o = {}) {
  const { run = 0, gap = GAP, r = 4.4, a = 1, glow = 1 } = o; let L = 0; const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push((L += dist(pts[i - 1], pts[i])));
  const n = Math.max(1, Math.round(L / gap)), step = L / n; let i = 1;
  for (let k = 0; k < n; k++) {
    const s = (k + mod(run, 1)) * step; while (i < pts.length - 1 && cum[i] < s) i++;
    const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), c = [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)];
    if (seen(g, c, r * 2)) electron(g, K, c, r, { a, glow });
  }
}
/** Bent copper wire lying flat on the page, with charge in it. Leave run out for a bare wire. color: K.teal or K.vermilion makes it covered wire. */
export function wire(g, K, pts, o = {}) {
  const { thick = WIRE, color = K.copper, a = 1 } = o, by = (k) => pts.map(([x, y]) => [x - thick * 0.8 * k, y - thick * k]), cap = o.cap ?? "butt";
  g.with({ alpha: a }, () => {
    g.line(pts, { stroke: K.edge, thick: thick + 2.4 * g.px, cap }).line(pts, { stroke: shade(color, -0.4), thick, cap }).line(by(0.09), { stroke: shade(color, -0.12), thick: thick * 0.72, cap }).line(by(0.2), { stroke: shade(color, 0.3), thick: thick * 0.16, cap });
  });
  if (o.run != null) beads(g, K, pts, { ...o, r: o.r ?? thick * 0.34, a: (o.a ?? 1) * (o.lit ?? 1) });
  return pts;
}
/** The same wire through points in space, sorted with the solids around it. normal(point) leaves out beads that face away, for wire on a solid former. */
export function lead(w, K, pts, o = {}) {
  const { thick = WIRE, color = K.copper, run, gap = GAP, r = thick * 0.34, layer, normal, a = 1 } = o, g = w.g, k = scaleOf(w);
  w.tube({ points: pts, r: thick / 2, color, layer, width: 1, alpha: a });
  if (run == null) return pts;
  const cum = [0]; let L = 0; for (let i = 1; i < pts.length; i++) cum.push((L += Math.hypot(...pts[i].map((v, j) => v - pts[i - 1][j]))));
  const n = Math.max(1, Math.round(L / gap)), step = L / n; let i = 1;
  for (let m = 0; m < n; m++) {
    const s = (m + mod(run, 1)) * step; while (i < pts.length - 1 && cum[i] < s) i++;
    const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), q = pts[i].map((v, j) => lerp(pts[i - 1][j], v, u)); if (normal && !w.faces(normal(q))) continue;
    const c = w.p(at3(q, w.eye.map((v) => v * thick * 0.2))); if (seen(g, c, r * k * 2)) w.paint(q, () => electron(g, K, c, r * k, { a, glow: 0.45 }), { nudge: -thick * 1.1, layer });
  }
  return pts;
}
/** A porcelain slab with round corners, to stand things on. size: [wide, deep, high]. */
export const slab = (w, { size: [x, y, h], r = 18, ...o }) => w.extrude({ shape: [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => range(13, (i) => { const t = (q + i / 12) * (Math.PI / 2); return [a * (x / 2 - r) + r * Math.cos(t), b * (y / 2 - r) + r * Math.sin(t)]; })), h, smooth: true, ...o });
/** Brass binding post. A wire ends at tie(at). */
export function post(w, K, { at, r = 11, h = 26, layer } = {}) {
  w.cylinder({ at, r: r * 0.95, h: h * 0.22, n: 6, color: K.brass, layer }).cylinder({ at: at3(at, [0, 0, h * 0.22]), r: r * 0.42, h: h * 0.34, n: 20, color: K.brass, layer }).cylinder({ at: at3(at, [0, 0, h * 0.52]), r, h: h * 0.48, n: 28, color: K.brass, lines: 2, layer });
}
export const tie = (at, h = 26) => at3(at, [0, 0, h * 0.38]);
/** A jagged spark between two page points. seed changes its shape: step it a few times a second. k is brightness, 0 to 1. */
export function spark(g, K, a, b, { k = 1, seed = 0, wild = 0.3, thick = 1.8 } = {}) {
  if (k <= 0.01) return; const L = dist(a, b), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
  // uneven steps, widest in the middle, so it reads as a bolt and not as a spring
  const bolt = (s, z, N = 7) => range(N + 1, (i) => { const u = i === 0 || i === N ? i / N : (i + (hash(i, s + 3) - 0.5) * 0.9) / N; return add([lerp(a[0], b[0], u), lerp(a[1], b[1], u)], n, i % N ? (hash(i, s) - 0.5) * L * z * (0.5 + Math.sin(Math.PI * u)) : 0); });
  g.glow([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L * 1.7, warmth(K), 0.7 * k);
  const main = bolt(seed, wild), fork = main[2 + (seed & 1)], out = add(add(fork, sub(b, a), 0.3), n, (hash(1, seed) > 0.5 ? 1 : -1) * L * wild * 0.8);
  g.beam([fork, [lerp(fork[0], out[0], 0.55) + (hash(4, seed) - 0.5) * L * 0.12, lerp(fork[1], out[1], 0.45)], out], K.charge, { thick: thick * 0.45, alpha: k * 0.8 }).beam(main, K.charge, { thick, alpha: k });
}

// ---------------------------------------------------------------- glass

/** Outline, on the page, of any turned shape: profile [[radius, z], ...] from bottom to top. */
export function contour(w, at, profile) {
  const se = w.eye[2], ce = Math.hypot(w.eye[0], w.eye[1]) || 1e-6, sa = -w.eye[0] / ce, ca = -w.eye[1] / ce, L = [], R = [], P = (r, z, th, s) => w.p(at3(at, [s * r * Math.cos(th) * ca + r * Math.sin(th) * sa, -s * r * Math.cos(th) * sa + r * Math.sin(th) * ca, z]));
  const slope = profile.map((_, i) => { const p = profile[Math.max(0, i - 1)], q = profile[Math.min(profile.length - 1, i + 1)]; return ((q[0] - p[0]) / (q[1] - p[1] || 1e-6)) * (se / ce); });
  const mark = (r, z, m) => { const th = Math.asin(clamp(-m, -1, 1)); L.push(P(r, z, th, -1)); R.push(P(r, z, th, 1)); };
  profile.forEach(([r, z], i) => { const m = slope[i], b = slope[i - 1]; if (i && Math.abs(b) <= 1 && Math.abs(m) > 1) for (let k = 1; k <= 6; k++) { const v = lerp(b, Math.sign(m), 1 - (1 - k / 6) ** 2), u = (v - b) / (m - b); mark(lerp(profile[i - 1][0], r, u), lerp(profile[i - 1][1], z, u), v); } if (Math.abs(m) <= 1) mark(r, z, m); });
  const [r0, z0] = profile[0], foot = range(25, (i) => P(r0, z0, -Math.PI * (i / 24), 1)), [r1, z1] = profile.at(-1), head = r1 > 2 ? range(25, (i) => P(r1, z1, Math.PI * (1 - i / 24), 1)) : [];
  return { shape: [...L, ...head, ...R.reverse(), ...foot], left: L, right: R };
}
/** Clear blown glass: a bulb, a jar, a tube. warm (0 to 1) tints it with the light inside. shine (0 to 1) is how strong the reflections are. */
export function glass(w, K, { at = [0, 0, 0], profile, warm = 0, shine = 1, layer, nudge = 0, body = 1 }) {
  const g = w.g, C = contour(w, at, profile), wide = profile.reduce((m, q) => (q[0] > m[0] ? q : m)), c = w.p(at3(at, [0, 0, wide[1]])), R = wide[0] * scaleOf(w), tint = mix(K.glass, mix(K.vermilion, K.charge, 0.62), warm * 0.8);
  w.paint(at3(at, [0, 0, wide[1]]), () => {
    const far = R * (1 + (profile[0][1] < wide[1] ? 0.5 : 0));
    g.poly(C.shape, { fill: g.radial(c, far, [[0, alpha(tint, (0.02 + 0.16 * warm) * body)], [0.4, alpha(tint, (0.05 + 0.05 * warm) * body)], [0.62, alpha(tint, 0.15 * body)], [0.7, alpha(tint, 0.26 * body)], [1, alpha(tint, 0.3 * body)]]), stroke: mix(tint, K.ink, 0.35), width: 1.3 });
    if (shine < 0.02 || C.left.length < 8) return;
    // a tall window, bent by the left side, and a thin rim of light down the right
    const slice = (side, a, b, k0, k1) => { const s = side.slice(Math.floor(side.length * a), Math.ceil(side.length * b)), n = s.length - 1, to = (q, k) => [lerp(q[0], c[0], k), lerp(q[1], c[1], k * 0.55)]; return [...s.map((q, i) => to(q, k0 + 0.03 * (1 - Math.sin((Math.PI * i) / n)))), ...s.map((q, i) => to(q, k0 + 0.03 + (k1 - k0 - 0.03) * Math.sin((Math.PI * i) / n))).reverse()]; };
    g.poly(slice(C.left, 0.42, 0.86, 0.13, 0.32), { fill: K.ink, alpha: 0.26 * shine }).poly(slice(C.left, 0.3, 0.39, 0.13, 0.24), { fill: K.ink, alpha: 0.18 * shine }).poly(slice(C.right, 0.36, 0.72, 0.09, 0.14), { fill: K.ink, alpha: 0.24 * shine });
  }, { layer, nudge });
}

// ---------------------------------------------------------------- lamp

const BULB = [...through([[37, 104], [37.5, 120], [47, 146], [68, 176], [95, 208], [113, 238], [118, 264]], 5), ...range(27, (i) => [118 * Math.cos((i + 1) / 27 * Math.PI / 2), 264 + 118 * Math.sin((i + 1) / 27 * Math.PI / 2)])];
const THREAD = range(34, (i) => [40.5 + 2.6 * Math.sin((i / 33) * 5.5 * TAU), 40 + (i / 33) * 72]);
const HOT = through([[-48, 238], [-44.5, 256], [-41, 274], [-37.5, 290], [-27, 301], [-16.5, 290], [-12.5, 276], [-8.5, 262], [0, 253], [8.5, 262], [12.5, 276], [16.5, 290], [27, 301], [37.5, 290], [41, 274], [44.5, 256], [48, 238]], 8);
/** Where the two wires join the lamp, and the middle of its filament, measured from `at`. */
export const LAMP = { minus: tie([-90, 0, 44]), plus: tie([90, 0, 44]), heart: [0, 0, 272], glass: [0, 0, 264], r: 118, high: 382 };
/** Color of a hot filament. lit 0 is cold gray tungsten, 0.3 dull red, 1 full light. */
export const ember = (K, lit) => (lit < 0.3 ? mix(shade(K.iron, -0.2), shade(K.vermilion, -0.1), lit / 0.3) : mix(shade(K.vermilion, -0.1), shade(mix(K.vermilion, K.charge, 0.66), 0.3), (lit - 0.3) / 0.7));
/** The tungsten coil by itself: a tight coil that follows `path` (points in space). r is the coil's radius, thick the wire. */
export function filament(w, K, { path, r = 6.2, thick = 2.2, pitch = 4.6, lit = 1, run, gap = 15.6, layer }) {
  const g = w.g, k = scaleOf(w), cum = [0]; let L = 0; for (let i = 1; i < path.length; i++) cum.push((L += Math.hypot(...path[i].map((v, j) => v - path[i - 1][j]))));
  const turns = Math.round(L / pitch), per = 2 * Math.round(clamp((r * k) / g.px, 14, 44) / 2), N = turns * per, e = w.eye, q = [], near = []; let i = 1; // rounder turns when the camera is close
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const dirs = path.map((_, m) => norm(path[Math.min(path.length - 1, m + 1)].map((v, j) => v - path[Math.max(0, m - 1)][j])));
  for (let m = 0; m <= N; m++) {
    const s = (m / N) * L; while (i < path.length - 1 && cum[i] < s) i++;
    const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), T = norm(dirs[i].map((v, j) => lerp(dirs[i - 1][j], v, u))), n = norm(cross(T, e)), b = cross(n, T), a = (m / per) * TAU, c = Math.cos(a) * r, z = Math.sin(a) * r;
    q.push(w.p([0, 1, 2].map((j) => lerp(path[i - 1][j], path[i][j], u) + c * n[j] + z * b[j]))); near.push(Math.sin(a) > -0.02);
  }
  const runs = (side) => { const out = []; let cur = []; q.forEach((p, m) => { if (near[m] === side) cur.push(p); else if (cur.length) { cur.push(p); out.push(cur); cur = []; } }); if (cur.length > 1) out.push(cur); return out.filter((l) => l.some((p) => seen(g, p, r * k * 3))); };
  const hot = ember(K, lit), T = thick * k, far = shade(mix(hot, K.vermilion, 0.62 * lit), -0.12), rows = [[runs(false), far, 0.45], [runs(true), hot, 1]];
  w.paint(path[path.length >> 1], () => {
    const close = clamp((k / g.px - 2.4) / 5), M = close > 0.5 ? 6 : 8;
    if (lit > 0.05) for (let m = 0; m <= M; m++) { const p = path[Math.round((m / M) * (path.length - 1))]; g.glow(w.p(p), r * k * lerp(9, 4.6, close), mix(K.vermilion, K.charge, 0.36), lerp(0.13, 0.4, close) * lit); }
    for (const [l, c, m] of rows) g.line(l, { stroke: K.edge, thick: T + 1.6 * g.px, alpha: 0.75, cap: "butt" }).line(l, { stroke: shade(c, -0.14), thick: T }).line(l, { stroke: c, thick: T * 0.74 }).line(l, { stroke: shade(c, 0.38), thick: T * 0.46, alpha: m * (0.3 + 0.7 * lit) }).line(l, { stroke: shade(c, 0.8), thick: T * 0.2, alpha: m * lit });
    if (run != null && (thick * 0.7 * k) / g.px > 5) { const all = Math.round((turns * TAU * r) / gap); for (let j = 0; j < all; j++) { const s = ((j + mod(run, 1)) / all) * N, a = Math.floor(s), b = Math.min(N, a + 1); if (!near[a]) continue; const c = [lerp(q[a][0], q[b][0], s - a), lerp(q[a][1], q[b][1], s - a)]; if (seen(g, c, 20)) electron(g, K, c, thick * 0.7 * k); } }
  }, { layer, nudge: -45 });
}
/** The lamp: porcelain base with two posts, brass thread, filament, glass. lit 0 to 1. run (in beads) sends charge up one lead and down the other.
 *  halo: false leaves out the pool of light around it. Wires join at LAMP.minus and LAMP.plus. */
export function lamp(w, K, { at = [0, 0, 0], lit = 1, run, halo = true, posts = true }) {
  const g = w.g, k = scaleOf(w), A = (q) => at3(at, q), warm = mix(K.vermilion, K.charge, 0.52), heart = w.p(A(LAMP.heart)), near = lerp(1, 0.08, clamp((k / g.px - 2.4) / 5)); // haze thins out as the camera goes in
  if (halo && lit > 0.02) w.paint(at, () => { if (near > 0.3) g.glow(heart, 620 * k, warm, 0.3 * lit * near); g.glow(heart, lerp(80, 260, near) * k, warm, lerp(0.42, 0.34, near) * lit); }, { layer: -2 });
  const low = !g.env.view || g.env.view[3] > w.p(A([0, 0, 128]))[1] - 60 * k; // the base and thread, only when they are in view
  if (low) w.lathe({ at, profile: [[104, 0], [112, 5], [112, 24], [106, 34], [96, 40], [58, 44], [54, 52], [50, 52]], color: mix(shade(K.porcelain, -0.1), mix(K.porcelain, K.charge, 0.25), lit), n: 120, gloss: 0, creases: [1, 3, 5] });
  if (posts && low) for (const x of [-90, 90]) post(w, K, { at: A([x, 0, 38]) });
  if (low) w.lathe({ at, profile: THREAD, color: mix(K.brass, shade(mix(K.brass, K.charge, 0.3), 0.1), lit), n: 72, gloss: 0.5, edge: shade(K.brass, -0.62), width: 0.8 });
  // inside: a glass stem, two stiff leads, a rod with hooks that hold the filament up
  const hooks = [-1, 1].map((s) => through([[0, 284], [10 * s, 287], [20 * s, 293], [27 * s, 302]], 6).map(([x, z]) => w.p(A([x, 0, z])))), rod = mix(K.iron, warm, 0.35 * lit), up = (s) => through([[14 * s, 112], [14 * s, 160], [24 * s, 196], [48 * s, 238]], 8).map(([x, z]) => A([x, 0, z]));
  w.paint(A([0, 0, 150]), () => {
    const st = contour(w, at, through([[30, 112], [22, 130], [17, 152], [13, 172], [4, 182]], 5)); g.poly(st.shape, { fill: alpha(mix(K.glass, warm, 0.5 * lit), 0.24), stroke: mix(K.glass, warm, 0.5 * lit), width: 0.9, alpha: 0.9 });
    g.line([A([0, 0, 180]), A([0, 0, 286])].map(w.p), { stroke: mix(K.glass, warm, 0.6 * lit), thick: 4 * k, alpha: 0.5 }).circle(w.p(A([0, 0, 288])), 5.5 * k, { fill: g.radial(w.p(A([0, 0, 288])), 5.5 * k, [[0, alpha(mix(K.glass, warm, 0.5 * lit), 0.35)], [0.75, alpha(mix(K.glass, warm, 0.5 * lit), 0.55)], [1, alpha(K.ink, 0.8)]]) });
    g.line(hooks, { stroke: K.edge, thick: 1.5 * k + 1.6 * g.px }).line(hooks, { stroke: rod, thick: 1.5 * k });
    for (const s of [-1, 1]) { const l = up(s).map(w.p); g.line(l, { stroke: K.edge, thick: 5.4 * k + 2 * g.px }).line(l, { stroke: rod, thick: 5.4 * k }).line(l.map(([x, y]) => [x - 1.1 * k, y]), { stroke: shade(rod, 0.4), thick: 1.1 * k }); if (run != null) beads(g, K, s < 0 ? l : [...l].reverse(), { run, gap: 13 * k, r: 2.5 * k }); }
  }, { nudge: -40 });
  filament(w, K, { path: HOT.map(([x, z]) => A([x, 0, z])), lit, run });
  glass(w, K, { at, profile: BULB, warm: lit * near, body: lerp(0.35, 1, near), shine: near, nudge: -60 });
  if (lit > 0.02 && near > 0.1) w.paint(at, () => g.glow(heart, 135 * k, shade(warm, 0.35), 0.5 * lit * near), { layer: 1 });
}

// ---------------------------------------------------------------- battery

/** Print that runs around a standing cylinder. angle 0 faces the reader. */
export function around(w, K, text, { at = [0, 0, 0], r, z, size, fill = K.ink, font = SERIF, weight = 500, track = 0, angle = 0, layer }) {
  const g = w.g, ch = [...text], ws = ch.map((c) => g.measure(c, size, { font, weight }) + track), W = ws.reduce((a, b) => a + b, 0) - track; let s = -W / 2;
  ch.forEach((c, i) => { const th = angle + (s + (ws[i] - track) / 2) / r; s += ws[i]; const o = at3(at, [r * Math.sin(th), -r * Math.cos(th), z]); if (w.faces([Math.sin(th), -Math.cos(th), 0])) w.decal(o, [Math.cos(th), Math.sin(th), 0], [0, 0, -1], () => g.type(c, [0, 0], size, { font, weight, fill }), { layer, nudge: -r }); });
}
/** Where the wires join the battery, measured from `at`: plus in the middle, minus on the rim. */
export const CELL = { plus: tie([0, 0, 398]), minus: tie([60, -14, 380]), r: 92, high: 424 };
/** A tall dry cell, the kind that ran doorbells and telephones. posts: false leaves out the two brass posts, for when page wires must run under them. */
export function cell(w, K, { at = [0, 0, 0], posts = true, layer } = {}) {
  const A = (q) => at3(at, q), red = K.vermilion, cream = K.porcelain;
  w.cylinder({ at, r: 92, h: 10, color: K.iron, layer }).cylinder({ at: A([0, 0, 10]), r: 91, h: 92, color: red, layer }).cylinder({ at: A([0, 0, 102]), r: 91.4, h: 150, color: cream, layer }).cylinder({ at: A([0, 0, 252]), r: 91, h: 116, color: red, layer });
  w.cylinder({ at: A([0, 0, 368]), r: 92, h: 12, color: K.iron, top: shade(K.iron, -0.62), rim: 0.1, layer });
  const band = (z, c, width) => w.line(range(41, (i) => { const a = lerp(-0.1, 0.1 - Math.PI, i / 40); return A([91 * Math.cos(a), 91 * Math.sin(a), z]); }), { stroke: c, width, depth: w.depth(A([0, -91, z])) - 91, layer });
  band(112, red, 2.2); band(242, red, 2.2); band(28, cream, 1.4); band(350, cream, 1.4);
  around(w, K, "1\u00bd", { at, r: 92, z: 186, size: 104, fill: red, layer }); around(w, K, "VOLTS", { at, r: 92, z: 127, size: 19, fill: red, font: SANS, weight: 600, track: 6, layer });
  around(w, K, "DRY CELL", { at, r: 92, z: 300, size: 33, fill: cream, track: 3, layer }); around(w, K, "KEEP COOL", { at, r: 92, z: 62, size: 15, fill: cream, font: SANS, weight: 600, track: 4, layer });
  w.cylinder({ at: A([0, 0, 380]), r: 21, h: 18, color: shade(K.iron, -0.55), n: 40, layer });
  if (posts) { post(w, K, { at: A([0, 0, 398]), layer }); post(w, K, { at: A([60, -14, 380]), layer }); }
}

// ---------------------------------------------------------------- magnets

/** Magnetic field at a page point from a list of poles [{ at: [x, y], q }]: q > 0 is north. rest is the steady field of the Earth. */
export function fieldAt(p, poles, rest = [0, 0]) { let x = rest[0], y = rest[1]; for (const m of poles) { const d = sub(p, m.at), l = Math.hypot(d[0], d[1], m.soft ?? 14); x += (m.q * d[0]) / l ** 3; y += (m.q * d[1]) / l ** 3; } return [x, y]; }
/** A field line from a page point, followed until it reaches a south pole or leaves. */
export function fieldLine(p, poles, { step = 6, n = 400, within = 1e4 } = {}) { const out = [p]; for (let i = 0; i < n; i++) { const a = unit(fieldAt(p, poles)), b = unit(fieldAt(add(p, a, step / 2), poles)); p = add(p, b, step); out.push(p); if (Math.hypot(...p) > within || poles.some((m) => m.q < 0 && dist(m.at, p) < step * 1.5)) break; } return out; }
/** A compass needle on a page point: red end north, pale end south, brass pin. angle in radians, 0 points right. */
export function needle(g, K, c, len, angle, { a = 1 } = {}) {
  if (!seen(g, c, len)) return; const h = len / 2, t = len * 0.115, S = len * 0.045;
  g.with({ at: [c[0] + S, c[1] + S * 1.6], rot: angle, alpha: a }, () => g.poly([[h, 0], [0, t], [-h, 0], [0, -t]], { fill: K.shadow, alpha: 0.6 }));
  g.with({ at: c, rot: angle, alpha: a }, () => {
    const lit = Math.cos(angle) > 0 ? -1 : 1; // the facet that looks up catches the light
    g.poly([[h, 0], [0, t], [0, -t]], { fill: K.vermilion, stroke: K.edge, width: 0.9 }).poly([[-h, 0], [0, t], [0, -t]], { fill: shade(K.porcelain, -0.14), stroke: K.edge, width: 0.9 });
    g.poly([[h, 0], [0, lit * t], [0, 0]], { fill: shade(K.vermilion, 0.24) }).poly([[-h, 0], [0, lit * t], [0, 0]], { fill: shade(K.porcelain, 0.3) });
    g.circle([0, 0], len * 0.05, { fill: K.brass, stroke: K.edge, width: 0.8 });
  });
}
/** Winding points around z, for a lead() with no spool: from the left side at the top, front first, down to the left side at the bottom. hand -1 winds the other way. */
export const winding = ({ r, h, turns, hand = 1, down = true }) => range(turns * 30 + 1, (i) => { const u = i / (turns * 30), a = Math.PI + hand * u * turns * TAU; return [r * Math.cos(a), r * Math.sin(a), down ? h * (1 - u) : h * u]; });
/** A coil on a spool. Its foot is at `at`, h is the wound length, axis "z" stands up, "x" and "y" lie down. run sends charge along it.
 *  core: null for air, or { r, from, to, color } for an iron bar through it (measured along the axis from the foot). ends: false leaves out the porcelain cheeks.
 *  hand: 1 with charge entering at the top gives a north pole at the FOOT. Its two wire ends are coilEnds(sameOptions). */
const COIL = { r: 80, h: 220, turns: 12, thick: WIRE, hand: 1, axis: "z" };
export const coilEnds = (o = {}) => { const { r, h, axis, at = [0, 0, 0] } = { ...COIL, ...o }, M = laid(axis); return { top: at3(at, M([-r, 0, h])), foot: at3(at, M([-r, 0, 0])) }; };
export function coil(w, K, o = {}) {
  const { at = [0, 0, 0], r, h, turns, thick, hand, axis, run, gap, core = null, ends = true, color = K.copper, layer } = { ...COIL, ...o }, M = laid(axis), T = (q) => at3(at, M(q)), al = axis === "z" ? {} : { axis }, bar = (z, L, rr, c, more = {}) => w.cylinder({ at: axis === "y" ? at3(at, [0, z, 0]) : T([0, 0, z]), r: rr, h: L, color: c, ...al, ...more, layer });
  const e = 12, over = thick * 0.7;
  bar(-over, h + 2 * over, r - thick * 0.55, shade(K.porcelain, -0.35), { depth: w.depth(T([0, 0, h / 2])) });
  if (ends) { bar(-over - e, e, r + 26, K.porcelain, { rim: 0.12, inner: core ? core.r + 2 : 0 }); bar(h + over, e, r + 26, K.porcelain, { rim: 0.12 }); }
  if (core) { if (core.from < -over - e) bar(core.from, -over - e - core.from, core.r, core.color ?? K.iron, {}); if (core.to > h + over + e) bar(h + over + e, core.to - h - over - e, core.r, core.color ?? K.iron, {}); }
  const g = w.g, k = scaleOf(w), S = 60, pts = range(turns * S + 1, (i) => { const u = i / (turns * S), t = Math.PI + hand * u * turns * TAU, c = Math.cos(t), s = Math.sin(t), n = M([c, s, 0]), q = T([r * c, r * s, h * (1 - u)]); return { q, p: w.p(q), f: n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2] }; });
  const strands = (ok) => { const out = []; let cur = []; for (const x of pts) if (ok(x.f)) cur.push(x); else { if (cur.length > 1) out.push(cur); cur = []; } if (cur.length > 1) out.push(cur); return out.map((l) => ({ l, d: w.depth(l[l.length >> 1].q) })).sort((x, y) => y.d - x.d).map((x) => x.l); };
  const m = w.p(T([0, 0, h / 2])), e0 = w.p(T([0, 0, 0])), e1 = w.p(T([0, 0, h])), l = dist(e0, e1) || 1, d = [-(e1[1] - e0[1]) / l, (e1[0] - e0[0]) / l].map((v, _, z) => (z[0] + z[1] * 0.6 < 0 ? -v : v)), R = (r + thick / 2) * k, tone = (list) => g.linear(add(m, d, -R), add(m, d, R), list.map(([t, v]) => [t, shade(color, v)]));
  const skins = [[1, 0, tone([[0, -0.45], [0.3, -0.24], [0.7, -0.38], [1, -0.62]])], [0.74, 0.08, tone([[0, -0.22], [0.3, 0.06], [0.65, -0.08], [1, -0.42]])], [0.2, 0.2, tone([[0, 0], [0.3, 0.5], [0.6, 0.28], [1, -0.2]])]];
  const lay = (x) => { const q = x.map((v) => v.p); g.line(q, { stroke: K.edge, thick: thick * k + 2.2 * g.px, cap: "butt" }); for (const [f, o, c] of skins) g.line(q.map(([x, y]) => [x, y - thick * k * o]), { stroke: c, thick: thick * k * f, cap: "butt" }); };
  const L = turns * TAU * r, n = Math.round(L / (gap ?? GAP));
  w.paint(T([0, 0, h / 2]), () => strands((f) => f < 0.02).forEach(lay), { nudge: r * 0.5, layer });
  w.paint(T([0, 0, h / 2]), () => { strands((f) => f > -0.16).forEach(lay); if (run != null) for (let j = 0; j < n; j++) { const i = ((j + mod(run, 1)) / n) * turns * S, x = pts[Math.floor(i)], y = pts[Math.min(pts.length - 1, Math.floor(i) + 1)], u = i % 1; if (x.f > 0.03) { const c = [lerp(x.p[0], y.p[0], u), lerp(x.p[1], y.p[1], u)]; if (seen(g, c, 12 * k)) electron(g, K, c, thick * 0.34 * k * lerp(0.7, 1, clamp(x.f * 3)), { glow: 0.45 }); } } }, { nudge: -r * 0.5, layer });
}
/** A bar magnet lying along x (turn it with turn: [["z", 30]]). Red half is north and points along +x. */
export function barMagnet(w, K, { at = [0, 0, 0], size = [220, 56, 34], turn = [], letters = true, layer } = {}) {
  const [L, W, H] = size, o = { at, turn, layer }, spun = (q) => { for (const [ax, d] of turn) if (ax === "z") { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); q = [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; } return q; };
  w.extrude({ shape: [[0, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [0, W / 2]], h: H, color: K.vermilion, ...o }).extrude({ shape: [[-L / 2, -W / 2], [0, -W / 2], [0, W / 2], [-L / 2, W / 2]], h: H, color: K.teal, ...o });
  const top = w.eye[2] > 0.6, f = w.faces(spun([0, -1, 0])) ? -1 : 1; // letters go on top when seen from above, on the side when seen level
  if (letters) for (const [t, x] of [["N", L * 0.38], ["S", -L * 0.38]]) w.decal(at3(at, spun(top ? [x, 0, H] : [x, (f * W) / 2, H / 2])), spun([top ? 1 : -f, 0, 0]), top ? spun([0, -1, 0]) : [0, 0, -1], () => w.g.type(t, [0, 0], top ? W * 0.62 : H * 0.72, { fill: K.porcelain, weight: 600, font: SANS }), { nudge: -L, layer });
}
/** The field magnet of a motor or generator: two curved shoes facing each other across a round gap of radius r, north (red) on the left.
 *  The coil turns on the y axis through `at`. long is its depth along y. Drawn in two pieces, so the coil sorts between them. */
export function shoes(w, K, { at = [0, 0, 0], r = 110, wide = 74, tall = 170, long = 150, letters = true } = {}) {
  for (const s of [-1, 1]) {
    const half = Math.asin(tall / 2 / (r + 10)), curve = range(19, (i) => { const a = lerp(-half, half, i / 18); return [s * r * Math.cos(a), r * Math.sin(a)]; }), H = curve[18][1], X = s * (r + wide);
    w.extrude({ shape: [...curve, [X, H], [X, -H]], h: long, axis: "y", at: at3(at, [0, -long / 2, 0]), color: s < 0 ? K.vermilion : K.teal, smooth: true, depth: w.depth(at3(at, [X, 0, 0])) });
    w.box({ at: at3(at, [(curve[18][0] + X) / 2, 0, H - 0.4]), size: [Math.abs(X - curve[18][0]), long, 0.4], color: s < 0 ? K.vermilion : K.teal, depth: w.depth(at3(at, [X, 0, 0])) - 0.5 });
    if (letters) w.decal(at3(at, [s * (r + wide * 0.56), -long / 2, 0]), [1, 0, 0], [0, 0, -1], () => w.g.type(s < 0 ? "N" : "S", [0, 0], 46, { fill: K.porcelain, weight: 600, font: SANS }), { nudge: -long });
  }
}
/** The turning coil between the shoes: flat rectangular turns on the y axis. angle in degrees, 0 lies flat. Ends at two points near the front, returned.
 *  run sends charge around it. */
export function rotor(w, K, { at = [0, 0, 0], half = 70, long = 190, turns = 3, angle = 0, thick = 9, run, front = 54 } = {}) {
  const c = Math.cos(rad(angle)), s = Math.sin(rad(angle)), P = [], f = -long / 2;
  P.push([-9, f - front], [-9, f]);
  for (let i = 0; i < turns; i++) { const y0 = f - (i - (turns - 1) / 2) * thick * 1.15, x = half - i * thick * 1.15; P.push([-x, y0], [-x, long / 2 - i * thick * 1.15], [x, long / 2 - i * thick * 1.15], [x, i === turns - 1 ? f : y0 - thick * 1.15]); }
  P.push([9, f], [9, f - front]);
  const pts = route(P, 12).map(([x, y]) => at3(at, [x * c, y, -x * s])); lead(w, K, pts, { thick, run, gap: 24 });
  return [pts[0], pts.at(-1)];
}
/** The split ring that swaps a motor coil's connections every half turn. Two copper halves on a porcelain drum, axis y, front face at y = at[1].
 *  whole: true makes two full slip rings instead, as on an AC generator. brushes: true adds the two carbon blocks that rub on it. */
export function commutator(w, K, { at = [0, 0, 0], r = 25, long = 34, angle = 0, whole = false, brushes = true } = {}) {
  const half = (a0, a1) => [...range(17, (i) => { const a = lerp(a0, a1, i / 16); return [r * Math.cos(a), r * Math.sin(a)]; }), ...range(17, (i) => { const a = lerp(a1, a0, i / 16); return [r * 0.66 * Math.cos(a), r * 0.66 * Math.sin(a)]; })], t = rad(angle), gap = 0.16;
  w.cylinder({ at, r: r * 0.66, h: long, axis: "y", color: K.porcelain, n: 40 });
  if (whole) for (const y of [0, long * 0.56]) w.cylinder({ at: at3(at, [0, y, 0]), r, inner: r * 0.66, h: long * 0.42, axis: "y", color: K.copper, n: 48 });
  else for (const a of [0, Math.PI]) w.extrude({ at, shape: half(a + gap + t - Math.PI / 2, a + Math.PI - gap + t - Math.PI / 2), h: long, axis: "y", color: K.copper, smooth: true, depth: w.depth(at3(at, [0, long / 2, 0])) - 1 });
  if (brushes) for (const s of [-1, 1]) w.box({ at: at3(at, [s * (r + 11), long * (whole ? (s < 0 ? 0.21 : 0.77) : 0.5), -9]), size: [22, whole ? 12 : 20, 18], color: shade(K.iron, -0.45) });
}

// ---------------------------------------------------------------- storing

/** Two round metal plates, one above the other. n is how many extra electrons sit on the minus plate (may be a fraction), out of `full` places.
 *  The same number of holes shows around the rim of the plus plate. minus: "foot" or "top". gap is the space between them. Wires join at PLATES(at, gap). */
export const PLATES = (at = [0, 0, 0], gap = 120) => ({ foot: at3(at, [0, 0, -2]), top: at3(at, [0, 0, gap + 32]) });
export function plates(w, K, { at = [0, 0, 0], r = 140, gap = 120, n = 0, full = 18, minus = "foot", rods = true, field = 0, layer } = {}) {
  const g = w.g, k = scaleOf(w), T = 15, A = (q) => at3(at, q), spot = (i) => { const q = r * 0.86 * Math.sqrt((i + 0.6) / full), a = i * 2.39996; return [q * Math.cos(a), q * Math.sin(a)]; };
  const metal = (z) => w.cylinder({ at: A([0, 0, z]), r, h: T, color: K.iron, rim: 0.05, n: 96, layer });
  const sheen = (z, d) => w.paint(A([0, 0, z]), () => { const c = w.p(A([0, 0, z])), se = w.eye[2] * k; g.ellipse(c, r * k - g.px, r * se - g.px, { fill: g.linear([c[0] - r * k, c[1] - r * se], [c[0] + r * k, c[1] + r * se], [[0, alpha(K.ink, 0.2)], [0.42, alpha(K.ink, 0.02)], [0.5, alpha(K.ink, 0.16)], [0.58, alpha(K.edge, 0)], [1, alpha(K.edge, 0.34)]]) }); for (const q of [0.3, 0.52, 0.74]) g.ellipse(c, r * k * q, r * se * q, { stroke: K.edge, width: 0.7, alpha: 0.2 }); }, { nudge: d, layer });
  const crowd = (z, d) => w.paint(A([0, 0, z]), () => { for (let i = 0; i < Math.ceil(n); i++) { const c = w.p(A([...spot(i), z + 5])), s = clamp(n - i); g.ellipse([c[0] + 2 * k, c[1] + 6 * k], 8 * k, 3.4 * k, { fill: K.edge, alpha: 0.4 * s }); electron(g, K, c, 7.6 * k * (0.4 + 0.6 * s), { a: s }); } }, { nudge: d, layer });
  const holes = (z, d) => w.paint(A([0, 0, z]), () => { const m = 2 * Math.ceil(full / 2) - 1; for (let i = 0; i < m; i++) { const j = i % 2 ? (m - 1) / 2 + (i + 1) / 2 : (m - 1) / 2 - i / 2, a = Math.PI * lerp(1.1, 1.9, j / (m - 1)), s = clamp(n * (m / full) - i); if (s > 0) hole(g, K, w.p(A([r * Math.cos(a), r * Math.sin(a), z + T / 2])), 5 * k * s, { a: s }); } }, { nudge: d, layer });
  metal(0); sheen(T, -r * 0.9); if (minus === "foot") crowd(T, -r); else holes(0, -r * 1.6);
  if (field) w.paint(A([0, 0, T + 1]), () => g.line(range(Math.min(full, Math.ceil(n)), (i) => [0, 1].map((e) => w.p(A([...spot(i), e ? gap + T : T + 14])))), { stroke: K.ink, width: 0.8, alpha: 0.3 * field, dash: [2, 5] }), { nudge: -r - 1, layer });
  if (rods) for (const a of [200, 340]) { const x = r * 0.93 * Math.cos(rad(a)), y = r * 0.93 * Math.sin(rad(a)); w.paint(A([x, y, gap / 2]), () => { const p = w.p(A([x, y, T])), q = w.p(A([x, y, gap + T])); g.line([p, q], { stroke: mix(K.glass, K.ink, 0.2), thick: 9 * k, alpha: 0.4, cap: "butt" }).line([p, q].map(([a, b]) => [a - 2 * k, b]), { stroke: K.ink, thick: 1.6 * k, alpha: 0.5, cap: "butt" }); }, { nudge: -r - 2, layer }); }
  w.cylinder({ at: A([0, 0, gap + T]), r, h: T, color: K.iron, rim: 0.05, n: 96, depth: w.depth(A([0, 0, gap + T])) - r * 1.2, layer });
  if (minus === "foot") holes(gap + T, -r * 1.2 - 60);
  sheen(gap + 2 * T, -r * 1.25); if (minus !== "foot") crowd(gap + 2 * T, -r * 1.28); w.cylinder({ at: A([0, 0, gap + 2 * T]), r: 12, h: 6, color: K.brass, n: 6, depth: w.depth(A([0, 0, gap])) - r * 1.3, layer });
}

// ---------------------------------------------------------------- switching

/** Knife switch on a porcelain block: a copper blade that swings down into brass jaws. open 0 to 1. Wires join at KNIFE.left and KNIFE.right.
 *  run shows charge crossing the blade when it is shut. */
export const KNIFE = { left: tie([-128, 0, 22]), right: tie([128, 0, 22]), tip: (open, at = [0, 0, 0]) => { const a = rad(open * 62); return at3(at, [-78 + 236 * Math.cos(a), 0, 52 + 236 * Math.sin(a)]); } };
export function knife(w, K, { at = [0, 0, 0], open = 0, run } = {}) {
  const A = (q) => at3(at, q), a = rad(open * 62), B = (d, z = 0) => A([-78 + d * Math.cos(a) - z * Math.sin(a), 0, 52 + d * Math.sin(a) + z * Math.cos(a)]);
  slab(w, { at, size: [334, 104, 8], r: 20, color: shade(K.porcelain, -0.1) }); slab(w, { at: A([0, 0, 8]), size: [320, 92, 14], r: 15, color: K.porcelain });
  for (const x of [-128, 128]) post(w, K, { at: A([x, 0, 22]) });
  for (const x of [-78, 78]) { w.box({ at: A([x, 0, 22]), size: [34, 40, 8], color: K.brass }); w.box({ at: A([x, 12, 30]), size: [24, 6, 34], color: K.brass }); w.box({ at: A([x, -12, 30]), size: [24, 6, 34], color: K.brass, layer: 1 }); }
  w.extrude({ at: B(0), shape: [[-12, -9], [176, -9], [176, 9], [-12, 9]], h: 8, axis: "y", turn: [["y", -open * 62]], color: K.copper, layer: 0.5 });
  if (run != null && open < 0.02) w.paint(at, () => beads(w.g, K, [B(0), B(156)].map(w.p), { run }), { layer: 0.6 });
  w.lathe({ at: B(170, 0), axis: "x", turn: [["y", -open * 62]], profile: [[7, 0], [12, 4], [9, 16], [13, 34], [14, 54], [8, 66], [0, 68]], color: K.vermilion, layer: 1.2 });
}
/** The switch inside a relay: a copper bridge resting on two brass contacts. lift 0 is closed, 1 is open. rod: how high the pushrod above it goes (0 for none).
 *  Wires join at BRIDGE.left and BRIDGE.right. run moves the electrons in the bridge. Hold it still while the bridge is up.
 *  With flat page wires, draw part: "block", then the wires, then part: "works", so they run over the porcelain and under the brass. */
export const BRIDGE = { left: [-95, 0, 34], right: [95, 0, 34], rise: 46, top: 87 };
export function bridge(w, K, { at = [0, 0, 0], lift = 0, rod = 0, run, part } = {}) {
  const A = (q) => at3(at, q), z = 75 + BRIDGE.rise * lift;
  if (part !== "works") {
    slab(w, { at, size: [310, 104, 8], r: 22, color: shade(K.porcelain, -0.1) }); slab(w, { at: A([0, 0, 8]), size: [296, 92, 12], r: 17, color: K.porcelain, rim: 0.05 });
    w.paint(at, () => { for (const x of [-30, 30]) { const c = w.p(A([x, -14, 20])), k = scaleOf(w), e = w.eye[2]; w.g.ellipse(c, 11 * k, 11 * k * e, { fill: shade(K.porcelain, -0.34), stroke: K.edge, width: 1 }).ellipse(c, 7.5 * k, 7.5 * k * e, { fill: K.brass, stroke: K.edge, width: 0.8 }).line([[c[0] - 5 * k, c[1] + 1.4 * k], [c[0] + 5 * k, c[1] - 1.4 * k]], { stroke: K.edge, thick: 1.6 * k }); } }, { nudge: -40 });
  }
  if (part === "block") return;
  for (const x of [-95, 95]) { w.cylinder({ at: A([x, 0, 20]), r: 20, h: 8, color: K.brass, n: 6 }).cylinder({ at: A([x, 0, 28]), r: 13, h: 30, color: K.brass, n: 90 }).cylinder({ at: A([x, 0, 58]), r: 17, h: 8, color: shade(K.iron, 0.25), n: 90 }); }
  for (const x of [-95, 95]) w.cylinder({ at: A([x, 0, z - 9]), r: 15, h: 9, color: shade(K.iron, 0.25), n: 72, layer: 0.9 });
  w.extrude({ at: A([0, 0, z]), shape: [1, -1].flatMap((s) => range(25, (i) => { const a = -Math.PI / 2 + (i / 24) * Math.PI; return [s * (108 + 19 * Math.cos(a)), s * 19 * Math.sin(a)]; })), h: 12, smooth: true, color: K.copper, layer: 1 });
  if (run != null) w.paint(at, () => beads(w.g, K, [A([-95, 0, z + 12]), A([95, 0, z + 12])].map(w.p), { run }), { layer: 1.1 });
  w.cylinder({ at: A([0, 0, z + 12]), r: 15, h: 26, color: K.porcelain, n: 90, layer: 1.2 });
  if (rod) w.cylinder({ at: A([0, 0, z + 38]), r: 6.5, h: rod, color: K.brass, n: 24, layer: 1.2 });
}

// ---------------------------------------------------------------- measuring

/** A moving-needle meter facing the reader, center zero. value -1 to 1. Standing on `at`, 2r wide. unit is printed on the dial. Its posts are at METER.left and METER.right. */
export const METER = { left: tie([-62, -34, 26]), right: tie([62, -34, 26]) };
export function meter(w, K, { at = [0, 0, 0], r = 96, value = 0, unit = "mA", marks = ["\u2212", "0", "+"] } = {}) {
  const A = (q) => at3(at, q), g = w.g, c = [0, -30, r + 40], sweep = rad(48), v = clamp(value, -1.06, 1.06) * sweep;
  slab(w, { at, size: [r * 1.9, 98, 26], r: 18, color: K.porcelain }); for (const x of [-62, 62]) post(w, K, { at: A([x, -34, 26]), layer: 2 });
  w.cylinder({ at: A([0, -30, r + 40]), r, h: 58, axis: "y", color: K.brass, n: 96 });
  w.decal(A([c[0], c[1] - 0.5, c[2]]), [1, 0, 0], [0, 0, -1], () => {
    const R = r * 0.86, o = [0, R * 0.42], arm = R * 1.12, tip = (a, q) => [o[0] + q * Math.sin(a), o[1] - q * Math.cos(a)];
    g.circle([0, 0], R, { fill: K.porcelain, stroke: K.edge, width: 1.2 }).circle([0, 0], R, { fill: g.linear([-R, -R], [R * 0.4, R], [[0, alpha(K.edge, 0.3)], [0.35, alpha(K.edge, 0.04)], [1, alpha(K.edge, 0)]]) });
    g.with({ clip: range(60, (i) => [R * Math.cos((i / 60) * TAU), R * Math.sin((i / 60) * TAU)]) }, () => {
      g.arc(o, arm, -Math.PI / 2 - sweep, -Math.PI / 2 + sweep, { stroke: K.edge, width: 1.2 }); g.line(range(21, (i) => { const a = lerp(-sweep, sweep, i / 20); return [tip(a, arm), tip(a, arm * (i % 5 ? 1.05 : 1.1))]; }), { stroke: K.edge, width: 1 });
      marks.forEach((m, i) => g.type(m, tip(lerp(-sweep, sweep, i / (marks.length - 1)), arm * 0.86), R * 0.2, { fill: K.edge, font: SANS })); g.type(unit, [0, R * 0.08], R * 0.17, { fill: shade(K.porcelain, -0.6), italic: true });
      g.line([tip(v, -R * 0.12), tip(v, arm * 1.03)], { stroke: K.edge, thick: 5.4 }).line([tip(v, -R * 0.12), tip(v, arm * 1.03)], { stroke: K.vermilion, thick: 3.6 }); g.poly([[-R, o[1] + R * 0.06], [R, o[1] + R * 0.06], [R, R], [-R, R]], { fill: K.teal, stroke: K.edge, width: 1 });
    });
    g.circle(o, R * 0.09, { fill: K.brass, stroke: K.edge, width: 1 });
  }, { nudge: -60 });
}
