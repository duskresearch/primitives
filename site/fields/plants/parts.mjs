// Objects shared by the Plants drawings. The plant is always the same one: a small sunflower, 44 cm tall when grown.
//   1. Growing, computed      tropic, plantAt, sizeAt, GOLDEN                          no drawing, only geometry
//   2. The seed and below     seed, root, soil, drop
//   3. The shoot              stem, cells, leaf with leafAt or bladeMap, seedLeaf, folded, bud, plant with holdLeaf (in a space)
//   4. Veins                  VEINS, veinFlow, veinPath
//   5. Up close               skin, stoma, guardCells, slice with sliceAt, chloroplast, molecule
//   6. The flower             head, floretAt
//   7. Light and movement     sunlight, flow, dive, viewOf
// Sizes: 10 units are 1 mm for the seed (132 long), a seedling (580 tall), a leaf (up to 2300 long), the grown plant and the flower (r 1300).
// Section 5 has its own size: use at and k. y grows down the page, angles are radians, light comes from the upper left.
// rot 0 points the root end of a seed down and the tip of a leaf to the right.
// A bending shoot:   const T = tropic({ from: [0, 0], heading: -Math.PI / 2, target: rad(-150), t: s.t, sense: 0.012 }); stem(g, look, T.pts, { hairs: 1 });
// A leaf on the page: leaf(g, look, leafAt({ at: [0, 0], rot: -0.3, L: 900 }), { water: s.water });
// A whole plant:     const w = space(g, { yaw: 0, pitch: 14, at: [0, 0] }), Q = plantAt({ age: s.age }); plant(w, look, Q, { buds: 1 }); w.done();
// Beads in its stem: flow(g, look, Q.path, { space: w, t, size: 40, gap: 300, speed: 300 }), before w.done().
import { P, TAU, add, along, arc, clamp, cubic, dist, dot, gauss, hash, length, lerp, mod, perp, polar, rad, range, smooth, smoother, spread, sub, through, turn, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, unit3 } from "../../engine/solid.mjs";
import { poses, room } from "../../engine/stage.mjs";

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const LIT = unit([-0.8, -0.6]);
/** What the reader can see now, [x0, y0, x1, y1], in the units being drawn in. Unlike env.view it is right inside g.with({ at, scale }) too. */
export function viewOf(g) {
  const M = g.ctx.getTransform(), W = g.ctx.canvas?.width ?? 1, H = g.ctx.canvas?.height ?? 1, D = M.a * M.d - M.b * M.c; if (Math.abs(D) < 1e-12 || W < 2 || (M.a === 1 && M.d === 1 && !M.e)) return g.env.view;
  const q = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => [(M.d * (x - M.e) - M.c * (y - M.f)) / D, (M.a * (y - M.f) - M.b * (x - M.e)) / D]), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
const seen = (V, p, m = 0) => p[0] > V[0] - m && p[0] < V[2] + m && p[1] > V[1] - m && p[1] < V[3] + m;

// ---- 1. Growing, computed
/** The turn from one leaf, petal or seed to the next, in radians: a whole turn cut by the golden ratio, 137.5 degrees. */
export const GOLDEN = TAU * (1 - 2 / (1 + Math.sqrt(5)));
/** How much of its full size something has reached, `age` steps after it began, if it takes `span` steps to finish. */
export const sizeAt = (age, span = 6) => smoother(clamp(age / span));

/** A root or shoot that turns as it grows. Only a zone behind the tip lengthens; there one side outgrows the other, by an amount that
 *  depends on how far that spot points away from `target` (radians on the page: 0 right, PI/2 down, -PI/2 up). Older parts stay as they are.
 *  from: [x, y]. heading: where the tip points at first (a number, or pts already grown). t: time, about 0 to 10. rate: units grown per step.
 *  sense: how strongly it turns (roots about 0.02, shoots 0.012). calm: how strongly it straightens itself, so it doesn't overshoot.
 *  target may be a function of time. Returns { pts, angles, zone (index where the growing part starts), tip, heading }. */
export function tropic({ from = [0, 0], heading = 0, target = Math.PI / 2, t = 1, rate = 60, zone = 120, start = 60, sense = 0.02, calm = 0.9, step = 4 } = {}) {
  let A = Array.isArray(heading) ? [...heading] : range(Math.max(2, start / step), () => heading);
  const dt = step / rate, n = Math.max(0, t / dt), aim = typeof target === "function" ? target : () => target;
  for (let k = 0; k < n; k++) {
    const part = Math.min(1, n - k), z = Math.max(1, A.length - Math.round(zone / step)), goal = aim(k * dt), B = A.slice();
    for (let i = z; i < A.length; i++) { const C = (A[i] - A[i - 1]) / step; B[i] = B[i - 1] + (C + (-sense * Math.sin(A[i] - goal) - calm * C) * dt * part) * step; }
    A = B; if (part > 0.5) A.push(A.at(-1));
  }
  const pts = [from]; A.forEach((a) => pts.push(add(pts.at(-1), [Math.cos(a), Math.sin(a)], step)));
  return { pts, angles: A, zone: Math.max(0, A.length - Math.round(zone / step)), tip: pts.at(-1), heading: A.at(-1) };
}

/** A whole shoot, `age` steps old. Every step the tip makes one more leaf, and every leaf then follows the same program, one step behind
 *  the leaf before it: stand up small at the tip, lengthen its piece of stem, fold out and grow. Nothing else is decided.
 *  age: may be a fraction. count: the most leaves it makes. leafMax: full length of the biggest leaf. gap: full length of the stem between two leaves.
 *  base: length of the first piece of stem, below the seed leaves. lean(s): degrees from upright, s units up the stem (negative is left). hook: 0 to 1,
 *  the bent neck of a seedling still in the soil. bow: length of that bent part. at: [x, y, z] of the foot. turn: the angle from one leaf to the next. from: angle of the first leaf.
 *  sizes(i): how big leaf i gets, 0 to 1, for another pattern. thick: how stout the stem is, 1 as it is. A side branch is one more plantAt that starts at a node n of the first:
 *  plantAt({ age: 4, at: n.at, base: 300, gap: 340, leafMax: 1150, lean: (s) => 58 - s / 20 }), put into the same space before w.done().
 *  Returns { path, radii, nodes, neck (where the seed leaves sit, with its direction), tip, up (direction of the tip), length }.
 *  A node is { i, age, at, az, L, stalk, up, droop, r, s }: where the leaf starts and how it is held. */
export function plantAt({ age = 0, count = 20, leafMax = 2300, gap = 560, base = 760, lean = () => 0, hook = 0, bow = 300, at = [0, 0, 0], turn: T = GOLDEN, from = 0.35, sizes, thick = 1 } = {}) {
  const born = range(Math.min(count, Math.ceil(age)), (i) => i), size = sizes ?? ((i) => lerp(0.46, 1, smooth(i / 5)) * lerp(1, 0.42, smooth((i - 7) / 11)));
  const gaps = born.map((i) => gap * lerp(0.42, 1, smooth(i / 4)) * lerp(1, 0.5, smooth((i - 9) / 9)) * sizeAt(age - i - 1.3, 6)), total = base + gaps.reduce((a, b) => a + b, 0);
  const path = [at], ss = [0], fine = Math.max(8, total / 260); let s = 0, a = 0; const nodes = [], stops = gaps.reduce((all, g) => [...all, all.at(-1) + g], [base]); let q = 0, neck = null;
  const headingAt = (s) => rad(lean(s)) + hook * Math.PI * 1.06 * smooth((s - base + bow) / (bow * 0.96)), walk = (to) => { while (s < to - 1e-6) { const d = Math.min(s < base ? 8 : fine, to - s); a = headingAt(s + d / 2); path.push(add3(path.at(-1), [Math.sin(a) * d, 0, Math.cos(a) * d])); s += d; ss.push(s); } };
  // thick at the foot, thin at the tip, and stouter every step
  const wide = (s) => { const old = Math.max(0, age - Math.max(0, (s - base) / Math.max(1, gap)) * 0.8); return thick * lerp(17, 13 + 2.5 * old, smooth(age / 2)); };
  for (const [j, stop] of stops.entries()) {
    walk(stop); const here = path.at(-1), dir = [Math.sin(a), 0, Math.cos(a)];
    if (!j) neck = { at: here, dir, s }; else { const i = j - 1, y = age - i, L = leafMax * size(i) * sizeAt(y + 0.9, 7.5); q = from + i * T; nodes.push({ i, age: y, at: here, az: q, L, stalk: L * 0.4, up: lerp(rad(86), rad(14), smooth((y - 0.6) / 5.5)), droop: lerp(-0.7, 0.85, smooth(y / 6)), r: wide(s), s, dir }); }
  }
  return { path, ss, radii: ss.map(wide), nodes, neck, tip: path.at(-1), up: [Math.sin(a), 0, Math.cos(a)], length: s, age };
}

// ---- 2. The seed and what is below the ground
const SEED = through([[0, 66], [7, 60], [15, 46], [24, 26], [31, 4], [34, -16], [31, -38], [21, -56], [9, -64.5], [0, -66]], 6), seedWide = (y) => { for (let i = 1; i < SEED.length; i++) if (SEED[i][1] <= y) { const [a, b] = [SEED[i - 1], SEED[i]]; return lerp(a[0], b[0], clamp((a[1] - y) / (a[1] - b[1] || 1))); } return 0; };
/** The outline of a seed around 0,0: 132 long, 68 wide, its pointed end (where the root comes out) at the bottom. */
export const seedShape = [...SEED, ...[...SEED].reverse().slice(1, -1).map(([x, y]) => [-x, y])];
/** A sunflower seed. at: its middle. rot: 0 has the pointed end down. The root leaves it at add(at, turn([0, 60 * k], rot)), heading rot + PI/2. k: size. roll: turns it about its long axis (radians).
 *  gape: 0 to 1, the coat splits from the pointed end. swell: 0 to 1, fat with water. cut: 0 to 1, the near half of the coat comes off and shows the
 *  folded seed leaves and the root in waiting. empty: the coat alone, for one that has been thrown off.
 *  inside: with empty, a function that draws what the coat still holds, in the seed's own units (its middle at 0,0, the pointed end at y 66). */
export function seed(g, look, { at = [0, 0], rot = 0, k = 1, roll = 0.25, gape = 0, swell = 0, cut = 0, empty = false, inside, alpha: A = 1, dim = 0 } = {}) {
  const fat = 1 + swell * 0.16, coat = mix(look.hull, look.ground, dim), pale = mix(look.root, look.ground, dim * 0.8), kern = mix(look.stem, look.root, 0.62), edge = look.edge;
  return g.with({ at, rot, scale: [k * fat, k * (1 + swell * 0.05)], alpha: A }, () => {
    const kernel = () => {
      g.poly(seedShape.map(([x, y]) => [x * 0.82, y * 0.9]), { fill: kern, stroke: edge, width: 1 }).poly([...SEED.map(([x, y]) => [x * 0.82, y * 0.9]), [4, -56], [6, 0], [3, 40]], { fill: shade(kern, -0.2) });
      g.line([[0, -58], [0, 24]], { stroke: shade(kern, -0.45), width: 1.1 }).poly(through([[0, 18], [7, 25], [6.5, 40], [0, 59], [-6.5, 40], [-7, 25]], 5, true), { fill: look.root, stroke: shade(kern, -0.45), width: 1.1 });
    };
    if (cut > 0) { g.poly(seedShape, { fill: shade(coat, 0.12), stroke: edge, width: 1.2 }); kernel(); if (cut >= 0.999) return; }
    const half = (sgn) => {
      g.poly([...SEED.map(([x, y]) => [x * sgn, y]), [0, 66]], { fill: sgn < 0 ? shade(coat, 0.1) : coat });
      const bands = []; for (let i = -4; i <= 4; i++) { const lon = i * 0.4 + roll * 0.6, w = 0.075 + 0.035 * hash(i + 9, 3); if (Math.abs(lon) > 1.5) continue; const L = [], R = [], y0 = -58 + 5 * hash(i, 4), y1 = 52 - 8 * hash(i, 5); for (let y = y0; y <= y1 + 0.1; y += (y1 - y0) / 14) { const u = (y - y0) / (y1 - y0), t = w * Math.sin(Math.PI * clamp(u * 0.93 + 0.05)) ** 0.6, W = seedWide(y); L.push([W * Math.sin(lon - t), y]); R.push([W * Math.sin(lon + t), y]); } bands.push([...L, ...R.reverse()]); }
      g.with({ clip: [[0, -80], [60 * sgn, -80], [60 * sgn, 80], [0, 80]] }, () => { g.poly(bands, { fill: sgn < 0 ? pale : shade(pale, -0.12) }); g.poly([...SEED.map(([x, y]) => [x * sgn, y]), ...[...SEED].reverse().map(([x, y]) => [x * sgn * 0.62 + sgn * 2, y])], { fill: edge, alpha: sgn > 0 ? 0.34 : 0.08 }); });
      if (sgn < 0) g.poly([...range(9, (i) => { const y = lerp(-46, 20, i / 8); return [-seedWide(y) * 0.66, y]; }), ...range(9, (i) => { const y = lerp(20, -46, i / 8); return [-seedWide(y) * (0.66 - 0.14 * Math.sin((Math.PI * i) / 8)), y]; })], { fill: shade(look.root, 0.8), alpha: 0.3 });
      g.line([...SEED.map(([x, y]) => [x * sgn, y])], { stroke: edge, width: 1.3 }); if (gape > 0.01) g.line([[0, 66], [0, -58]], { stroke: mix(coat, look.root, 0.5), width: 1.6 });
    };
    g.with({ alpha: 1 - cut }, () => {
      if (gape > 0.01) { const a = gape * 0.3; if (!empty && !cut) kernel(); else if (empty) g.poly(seedShape.map(([x, y]) => [x * (0.62 + 0.4 * gape), y * 0.94]), { fill: g.linear([0, 62], [0, -46], [[0, mix(coat, look.root, 0.42)], [0.45, mix(coat, look.root, 0.16)], [1, shade(coat, -0.45)]]), stroke: look.edge, width: 1 }); inside?.(); for (const q of [-1, 1]) g.with({ at: turn([0, 0], -a * q, [0, -62]), rot: -a * q }, () => half(q)); }
      else { half(-1); half(1); g.line([[0, 66], [0, 50]], { stroke: edge, width: 0.8, alpha: 0.6 }); }
    });
  });
}

// Both edges of a strip along points: side(1) is on the left hand of the way it runs on the page (up, when it runs right).
function edges(pts, r) {
  const n = pts.length, R = typeof r === "function" ? r : Array.isArray(r) ? (r.length === n ? (t, i) => r[i] : (t) => lerp(r[0], r[1], t)) : () => r;
  const N = pts.map((p, i) => { const d = unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); return [d[1], -d[0]]; }), w = pts.map((p, i) => R(i / Math.max(1, n - 1), i)), lit = N.map((v) => dot(v, LIT));
  return { N, w, lit, side: (k) => pts.map((p, i) => add(p, N[i], w[i] * (typeof k === "function" ? k(i) : k))) };
}
const band = (E, a, b) => [...E.side(a), ...E.side(b).reverse()];
// the same, in pieces: where the lit side changes hands on a bend, one piece ends and the next begins
const bands = (E, a, b) => { const A = E.side(a), B = E.side(b), out = []; for (let i = 0, from = 0; i < A.length; i++) if (i === A.length - 1 || Math.sign(E.lit[i]) !== Math.sign(E.lit[i + 1])) { if (i > from) out.push([...A.slice(from, i + 1), ...B.slice(from, i + 1).reverse()]); from = i + 1; } return out; };

/** A root through page points, from its foot to its tip. r: thickness (half width) at the foot, at the tip. side: the most side roots it makes. Each starts at its
 *  own fixed place, one every `gap` units from the foot, once the tip has moved on, and goes on growing. reach: their full length. hairs: 0 to 1, the fuzz of root hairs behind the tip. cap: the hard cap on the tip. */
export function root(g, look, pts, { r = [15, 9], side = 0, gap = 46, reach = 240, hairs = 0, cap = true, seed: sd = 1, color = look.root, sideR = 5 } = {}) {
  if (pts.length < 3) return g;
  const L = length(pts), E = edges(pts, (t) => lerp(r[0], r[1], smooth(t)) * Math.sqrt(clamp((1 - t) * L / (r[1] * 1.5) + 0.05))), tone = (k) => shade(color, k);
  for (let i = 0; i < side; i++) { // side roots break out behind the tip
    const s = gap * (i + 0.8 + 0.3 * spread(i, sd)), old = clamp((L - 90 - s) / (reach * 1.8)); if (old <= 0) break; const len = reach * smooth(old) * (0.5 + 0.6 * hash(i, sd + 3)); if (len < 8) continue;
    const q = along(pts, s / L), dir = i % 2 ? 1 : -1, a0 = Math.atan2(q.dir[1], q.dir[0]) + dir * rad(72 + 16 * spread(i, sd + 5)), n = 14; let p = q.p, a = a0; const line = [p];
    for (let j = 0; j < n; j++) { a += (0.045 * Math.sin(Math.PI / 2 - a)) + 0.34 * spread(i * 31 + j, sd + 8); p = add(p, [Math.cos(a), Math.sin(a)], len / n); line.push(p); }
    const F = edges(through(line, 4), (t) => sideR * (0.45 + 0.55 * old) * (1 - 0.82 * t)); g.poly(band(F, 1, -1), { fill: tone(-0.16), stroke: look.edge, width: 0.9 }).poly(band(F, (j) => 0.75 * Math.sign(F.lit[j]), (j) => 0.15 * Math.sign(F.lit[j])), { fill: tone(0.05), alpha: 0.8 });
  }
  if (hairs > 0) { const all = [], n = Math.round(clamp(L / 3.2, 10, 190)); for (let i = 0; i < n; i++) { const s = L - 46 - (i / n) * Math.min(230, L * 0.6), q = along(pts, s / L); if (s < 4) continue; for (const d of [1, -1]) { const h = (r[1] * (1.5 + 1.1 * hash(i, sd + d))) * hairs * smooth((L - 46 - s) / 60) * smooth(1 - (L - 46 - s) / 260 + 0.25), v = perp(q.dir), e = add(add(q.p, v, d * (r[1] + h)), q.dir, spread(i, 40 + d) * 5); all.push([add(q.p, v, d * r[1] * 0.8), e]); } } g.line(all, { stroke: color, width: 0.7, alpha: 0.36 * hairs }); }
  g.poly(band(E, 1, -1), { fill: color }).poly(bands(E, (i) => -Math.sign(E.lit[i]), (i) => -Math.sign(E.lit[i]) * (1 - 0.86 * Math.abs(E.lit[i]))), { fill: look.edge, alpha: 0.26 }).poly(bands(E, (i) => E.lit[i] * 0.86, (i) => E.lit[i] * 0.42), { fill: tone(0.5), alpha: 0.6 });
  g.line([E.side(1), E.side(-1)], { stroke: look.edge, width: 1.3 });
  if (cap) { const q = along(pts, 1 - (r[1] * 1.7) / L), m = pts.at(-1), v = perp(q.dir), w = r[1] * 1.02, c = [add(q.p, v, w), ...range(9, (i) => add(add(q.p, v, w * Math.cos((i / 8) * Math.PI)), q.dir, r[1] * 1.85 * Math.sin((i / 8) * Math.PI))), add(q.p, v, -w)]; g.poly(c, { fill: mix(color, look.soil, 0.34), stroke: look.edge, width: 1.1 }).line([add(add(q.p, v, w * 0.5), q.dir, r[1] * 0.4), add(m, q.dir, -r[1] * 0.1)], { stroke: tone(0.4), width: 1, alpha: 0.6 }); }
  return g;
}

/** Earth in section, filling everything below its surface. top: height of the surface on the page. rough: how uneven. cell: spacing of the stones.
 *  avoid(p) may return true where no stone should lie. Returns the surface as a function x => y. */
export function soil(g, look, { top = 0, rough = 7, cell = 118, stones = 1, avoid, seed: sd = 2, alpha: A = 1 } = {}) {
  const V = viewOf(g), skin = (x) => top + rough * (wobble(x / 74, sd) + 0.5 * wobble(x / 21, sd + 1)); if (V[3] < top - 40 || A <= 0) return skin;
  const px = g.px, step = Math.max(6, 5 * px), xs = range(Math.ceil((V[2] - V[0]) / step) + 3, (i) => (Math.floor(V[0] / step) - 1 + i) * step), line = xs.map((x) => [x, skin(x)]), low = Math.max(V[3], top) + 20;
  g.with({ alpha: A }, () => {
    g.poly([...line, [xs.at(-1), low], [xs[0], low]], { fill: g.linear([0, top], [0, top + 1100], [[0, shade(look.soil, -0.12)], [0.1, look.soil], [0.55, shade(look.soil, -0.22)], [1, shade(look.soil, -0.46)]]) });
    g.with({ clip: [...line, [xs.at(-1), low], [xs[0], low]] }, () => {
      const y0 = Math.max(top, V[1]), rows = [Math.floor((y0 - top) / cell) - 1, Math.ceil((V[3] - top) / cell)], cols = [Math.floor(V[0] / cell) - 1, Math.ceil(V[2] / cell) + 1];
      if (cell / px > 16) for (let j = Math.max(0, rows[0]); j <= rows[1]; j++) for (let i = cols[0]; i <= cols[1]; i++) {
        const id = i * 7919 + j * 104729, x = (i + 0.5 + 0.42 * spread(id, 1)) * cell, y = top + 14 + (j + 0.4 + 0.36 * spread(id, 2)) * cell;
        for (let c = 0; c < 9; c++) { const e = [(i + hash(id + c, 21)) * cell, top + (j + hash(id + c, 22)) * cell], z = 1.4 + 4.2 * hash(id + c, 23) ** 2; if (z > 0.7 * px) g.circle(e, z, { fill: shade(look.soil, hash(id + c, 24) > 0.45 ? 0.2 : -0.42), alpha: 0.75 }); }
        if (hash(id, 3) > 0.5 * stones) continue; const R = (7 + 25 * hash(id, 4) ** 1.6) * (1 + j * 0.03), rot = TAU * hash(id, 5); if (avoid?.([x, y], R)) continue;
        const ring = through(range(8, (n) => { const a = (n / 8) * TAU, q = polar(R * (1 + 0.16 * spread(id + n, 6)), a); return add([x, y], turn([q[0] * 1.25, q[1] * 0.82], rot)); }), 5, true), c = mix(look.soil, hash(id, 7) > 0.5 ? look.root : look.leaf, 0.16 + 0.2 * hash(id, 8));
        g.poly(ring, { fill: shade(c, -0.26), stroke: look.edge, width: 1, alpha: 0.95 }).poly(ring.map((q) => add(P([x, y], q, 0.8), LIT, R * 0.14)), { fill: c }).poly(ring.map((q) => add(P([x, y], q, 0.42), LIT, R * 0.36)), { fill: shade(c, 0.2), alpha: 0.7 });
      }
      g.line(line.map(([x, y]) => [x, y + 7]), { stroke: shade(look.soil, 0.2), thick: 5, alpha: 0.55 });
    });
    g.line(line, { stroke: look.edge, width: 1.5 });
    if (px < 1.4) for (let i = Math.floor(V[0] / 16); i < V[2] / 16; i++) { const x = (i + hash(i, 31)) * 16, r = 1.6 + 4.6 * hash(i, 32) ** 2; g.ellipse([x, skin(x) - r * 0.5], r * 1.2, r, { fill: shade(look.soil, 0.12 * spread(i, 33)), stroke: look.edge, width: 0.8 }); }
  });
  return skin;
}
/** One drop of water, hanging, with its round end down. r: its radius. rot: 0 hangs straight. */
export function drop(g, look, at, r = 10, { rot = 0, alpha: A = 1 } = {}) {
  const s = [...arc([0, 0], r, rad(-28), rad(208), 24), [-r * 0.36, -r * 1.02], [0, -r * 1.9], [r * 0.36, -r * 1.02]];
  return g.with({ at, rot, alpha: A }, () => g.poly(s, { fill: look.water, stroke: look.edge, width: 1.1 }).poly([...arc([0, 0], r, rad(-28), rad(120), 16), ...arc([-r * 0.25, -r * 0.15], r * 0.86, rad(115), rad(-20), 16)], { fill: shade(look.water, -0.24) }).ellipse([-r * 0.36, -r * 0.3], r * 0.17, r * 0.34, { fill: shade(look.water, 0.75) }, 0.5));
}

// ---- 3. The shoot
/** A stem, stalk or tendril through page points. r: half its width, a number, [foot, tip], or one for every point. hairs: 0 to 1, the fine bristles of a
 *  sunflower. fill: a paint, to change color along it. tint: [color, 0 to 1]. */
export function stem(g, look, pts, { r = 17, hairs = 0, color = look.stem, fill, tint, width = 1.3, alpha: A = 1, seed: sd = 1 } = {}) {
  if (pts.length < 2) return g;
  const E = edges(pts, r), c = tint ? mix(color, tint[0], tint[1]) : color, s = (i) => Math.sign(E.lit[i]) || 1, k = (i) => Math.abs(E.lit[i]), draw = () => {
    if (hairs > 0 && E.w[0] > 5 * g.px) { const L = length(pts), n = Math.min(520, Math.round(L / Math.max(E.w[0] * 0.16, 3.2 * g.px))), all = []; for (let i = 0; i < n; i++) { const q = along(pts, (i + hash(i, sd)) / n), w = E.w[Math.min(q.i, E.w.length - 1)], d = i % 2 ? 1 : -1, v = [q.dir[1] * d, -q.dir[0] * d], b = add(q.p, v, w); all.push([b, add(add(b, v, w * (0.07 + 0.3 * hash(i, sd + 2) ** 2)), q.dir, w * (0.03 + 0.12 * hash(i, sd + 3)))]); } g.line(all, { stroke: shade(c, 0.35), width: 0.8, alpha: 0.5 * hairs }); }
    const body = band(E, 1, -1);
    g.poly(body, { fill: fill ?? c }).poly(bands(E, (i) => -s(i), (i) => -s(i) * (1 - 0.86 * k(i))), { fill: look.edge, alpha: 0.28 }).poly(bands(E, (i) => E.lit[i] * 0.86, (i) => E.lit[i] * 0.42), { fill: shade(fill ? mix(look.root, look.stem, 0.12) : c, 0.5), alpha: 0.6 });
    g.line([E.side(1), E.side(-1)], { stroke: look.edge, width });
  };
  return A < 1 ? g.with({ alpha: A }, draw) : (draw(), g);
}
/** The cells inside a stem or root, drawn along the same page points, so a bend stretches the outer ones and squeezes the inner ones by their true amounts.
 *  r: half width of the stem. files: rows of cells across. size: length of a cell on the middle line. from, to: the part to show, in units along the points.
 *  grown: 0 to 1 tints cells by how much longer than the middle they are. Returns { inner, outer }: length of one cell on each side at the tightest bend. */
export function cells(g, look, pts, { r = 17, files = 6, size = 9, from = 0, to, grown = 1, color = look.stem, alpha: A = 1, seed: sd = 1, grains = 0 } = {}) {
  const L = length(pts), end = Math.min(to ?? L, L), n = 72, at = (s, o) => { const q = along(pts, s / L), a = along(pts, (s - size * 0.6) / L).p, b = along(pts, (s + size * 0.6) / L).p, d = unit(sub(b, a)); return [q.p[0] + d[1] * o, q.p[1] - d[0] * o]; }, V = viewOf(g), out = { inner: size, outer: size };
  g.with({ alpha: A }, () => {
    for (let f = 0; f < files; f++) {
      const o0 = lerp(-r, r, f / files), o1 = lerp(-r, r, (f + 1) / files), om = (o0 + o1) / 2, skinny = f === 0 || f === files - 1, shift = size * (f % 2 ? 0.5 : 0.06 + 0.1 * hash(f, sd));
      for (let k = -1; from + k * size < end; k++) {
        const j = (m) => shift + 0.2 * size * spread((k + m) * 97 + f, sd + 2), s0 = Math.max(from, from + k * size + j(0)), s1 = Math.min(end, from + (k + 1) * size + j(1)); if (s1 - s0 < size * 0.12) continue;
        const c = at((s0 + s1) / 2, om); if (!seen(V, c, size * 2)) continue;
        const A0 = range(5, (i) => at(lerp(s0, s1, i / 4), o0)), B0 = range(5, (i) => at(lerp(s0, s1, i / 4), o1)), m = (dist(A0[0], A0[4]) + dist(B0[0], B0[4])) / 2, stretch = m / (s1 - s0), ring = [...A0, ...B0.reverse()], w = size * 0.05;
        out.inner = Math.min(out.inner, stretch * size); out.outer = Math.max(out.outer, stretch * size);
        const hot = clamp((stretch - 1) * 4.6) * grown, cool = clamp((1 - stretch) * 2.4) * grown, base = mix(mix(color, look.leaf, skinny ? 0.12 : 0.34 + 0.12 * spread(k * 13 + f, sd)), look.coral, hot * 0.86), body = shade(base, -0.06 - 0.24 * cool), inset = (q) => P(c, q, 0.8);
        g.poly(ring, { fill: shade(body, -0.2), stroke: shade(mix(color, look.root, 0.5), 0.1), thick: w * 1.7, join: "round" }).poly(through(ring.filter((_, i) => i % 2 === 0).map(inset), 3, true), { fill: body });
        g.poly(through(ring.filter((_, i) => i % 2 === 0).map((q) => add(P(c, q, 0.58), LIT, size * 0.05)), 3, true), { fill: shade(body, 0.2), alpha: 0.5 });
        if (size > 14 * g.px) { const q = P(c, ring[(k + f) & 1 ? 1 : 6], 0.42); g.circle(q, size * 0.11, { fill: shade(body, -0.38), stroke: shade(body, -0.55), width: 0.8 }).circle(add(q, LIT, size * 0.03), size * 0.045, { fill: shade(body, 0.25) }); for (let u = 0; u < grains; u++) { const b = ring[Math.floor(hash(u + k * 7 + f * 31, 5) * ring.length)]; g.ellipse(P(c, b, 0.66), size * 0.075, size * 0.05, { fill: shade(look.leaf, -0.1), stroke: look.edge, width: 0.7 }, hash(u, 6) * 3); } }
      }
    }
  });
  return out;
}

// A sunflower leaf, one unit long from its base at [0, 0] to its tip at [1, 0]. The other half is the same with v turned over.
const HALF = (() => {
  const line = through([[0, 0], [-0.045, 0.05], [-0.078, 0.13], [-0.07, 0.22], [-0.012, 0.32], [0.09, 0.382], [0.22, 0.398], [0.36, 0.372], [0.5, 0.312], [0.64, 0.232], [0.77, 0.15], [0.89, 0.07], [1, 0]], 14), L = length(line), out = [], N = 17;
  const put = (s, k) => { const q = along(line, s); out.push(add(q.p, [-q.dir[1], q.dir[0]], -k)); };
  for (let i = 0; i < 9; i++) put((i / 9) * 0.13, 0);
  for (let i = 0; i < N; i++) for (const [f, k] of [[0, 0], [0.3, 0.2], [0.6, 0.62], [0.86, 1.02], [0.965, 0.55]]) put(0.13 + ((i + f) / N) * 0.8, -k * 0.0165 * (1 - 0.4 * (i / N)) * lerp(0.45, 1, i / 4 > 1 ? 1 : i / 4));
  for (let i = 0; i <= 5; i++) put(0.93 + 0.07 * (i / 5), 0);
  return out;
})();
const HALF_LOW = through([[0, 0], [-0.075, 0.12], [-0.03, 0.29], [0.12, 0.39], [0.34, 0.378], [0.6, 0.258], [0.85, 0.095], [1, 0]], 3), SEEDLEAF = through([[0, 0], [0.05, 0.05], [0.2, 0.15], [0.42, 0.215], [0.66, 0.22], [0.86, 0.15], [0.97, 0.06], [1, 0]], 5);
/** The outline of a leaf as [u, v] pairs: u runs from base to tip, v to either side (up to 0.4). */
export const leafShape = [...HALF, ...[...HALF].reverse().slice(1, -1).map(([u, v]) => [u, -v])];
/** Is this spot [u, v] on the leaf? */
export const onLeaf = ([u, v]) => { let s = false; for (let i = 0, j = leafShape.length - 1; i < leafShape.length; j = i++) { const a = leafShape[i], b = leafShape[j]; if (a[1] > v !== b[1] > v && u < ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]) + a[0]) s = !s; } return s; };

/** Places a leaf flat on the page. at: its base. rot: where the tip points. L: length. tilt: 0 to 1, turned edge-on about its middle vein. bend: radians its
 *  middle vein curls. A map is a function (u, v) => page point, and leaf() draws through it. */
export function leafAt({ at = [0, 0], rot = 0, L = 400, tilt = 0, bend = 0, wide = 1 } = {}) {
  const co = Math.cos(tilt * Math.PI / 2) * wide, m = (u, v) => { const a = rot + bend * u, c = Math.abs(bend) < 1e-3 ? [u * L * Math.cos(rot), u * L * Math.sin(rot)] : [((Math.sin(a) - Math.sin(rot)) / bend) * L, ((Math.cos(rot) - Math.cos(a)) / bend) * L]; return [at[0] + c[0] - Math.sin(a) * v * L * co, at[1] + c[1] + Math.cos(a) * v * L * co]; };
  return Object.assign(m, { L, tone: () => null, far: 1 });
}
/** Places a leaf in a space w. at: its base [x, y, z]. f: the way it points. n: the way its upper face points. droop: radians the tip hangs down.
 *  fold: how far the two halves lift, like an open book (radians). */
export function bladeMap(w, { at, f, n, L, droop = 0, fold = 0.28, wide = 1 }) {
  f = unit3(f); const l = unit3(cross(n, f)); n = unit3(cross(f, l));
  const D = Math.abs(droop) < 1e-3 ? 1e-3 : droop, cf = Math.cos(fold) * L * wide, sf = Math.sin(fold) * L * wide;
  const m3 = (u, v) => { const a = D * u, x = Math.sin(a) / D, y = (1 - Math.cos(a)) / D, V = Math.abs(v), nn = [0, 1, 2].map((i) => n[i] * Math.cos(a) + f[i] * Math.sin(a)); return [0, 1, 2].map((i) => at[i] + L * (f[i] * x - n[i] * y) + l[i] * v * cf + nn[i] * V * sf); };
  const normal = (u, s) => { const a = D * u, nn = [0, 1, 2].map((i) => n[i] * Math.cos(a) + f[i] * Math.sin(a)); return unit3([0, 1, 2].map((i) => nn[i] * Math.cos(fold) - l[i] * s * Math.sin(fold))); };
  // how lit a spot is, -1 to 1, whether we see its upper face, and how squarely, 0 to 1
  const tone = (u, s) => { const k = normal(u, s), e = dot3(k, w.eye), up = e > 0; return { k: (up ? 1 : -1) * dot3(k, w.light), up, square: Math.abs(e) }; };
  return Object.assign((u, v) => w.p(m3(u, v)), { L, m3, tone, far: dot3(l, w.eye) > 0 ? -1 : 1, away: (u, v) => -dot3(m3(u, v), w.eye) });
}

// ---- 4. Veins, one network in every leaf. Each spot wants the same water, and a vein's width cubed goes with what flows through it (Murray's law)
const SIDE = [[0, 0.15], [0.004, 0.265], [0.012, 0.4], [0.04, 0.57], [0.15, 0.665], [0.27, 0.745], [0.4, 0.81], [0.53, 0.867], [0.67, 0.918], [0.81, 0.962]].map(([u0, s], k) => { const line = HALF.filter((_, i) => i < 9 || (i - 9) % 5 === 0 || i >= HALF.length - 6), e = along(line, s).p, E = [lerp(u0, e[0], 0.965), e[1] * 0.965]; return cubic([u0, 0], k ? [u0 + 0.2 * (E[0] - u0), 0.4 * E[1]] : [-0.03, 0.05], k ? [u0 + 0.58 * (E[0] - u0), 0.84 * E[1]] : [-0.055, 0.13], E, 24); });
const strip = (s, k) => (s > 0 ? 0 : SIDE.length + 1) + k + 1; // the blade is cut into strips by its side veins; k -1 is the lobe at the foot
const sideAt = (k, f) => { const c = SIDE[k], x = clamp(f) * 24, i = Math.min(23, Math.floor(x)); return P(c[i], c[i + 1], x - i); };
/** The network itself. nodes: [{ u, v, side }], edges: [{ a, b, rank, w, len }], where a and b are nodes. rank: 1 the middle vein, 2 side veins, 3 the rungs between
 *  them, 4 the fine mesh. w: half the width, on a leaf one unit long. Node 0 is the foot of the leaf. */
export const VEINS = network();
function network() {
  const nodes = [], edges = [], ROWS = 13, put = (u, v, side) => nodes.push({ u, v, side, links: [] }) - 1, tie = (a, b, rank, strips) => { const len = Math.hypot(nodes[a].u - nodes[b].u, nodes[a].v - nodes[b].v); if (a === b || len < 1e-5) return; edges.push({ a, b, rank, len, w: 0, strips }); nodes[a].links.push(edges.length - 1); nodes[b].links.push(edges.length - 1); };
  const stops = [...new Set([0, ...SIDE.map((c) => c[0][0]), ...range(20, (i) => 0.03 + i * 0.05), 0.985])].sort((a, b) => a - b), mid = stops.map((u) => put(u, 0, 0)); for (let i = 1; i < mid.length; i++) { const k = SIDE.filter((c) => c[0][0] < (stops[i - 1] + stops[i]) / 2).length - 1; tie(mid[i - 1], mid[i], 1, [strip(1, k), strip(-1, k)]); }
  for (const s of [1, -1]) {
    const f = (j) => (j / ROWS) ** 0.92, rib = SIDE.map((c, k) => range(ROWS + 1, (j) => { if (!j) return mid[stops.indexOf(c[0][0])]; const p = sideAt(k, f(j)); return put(p[0], p[1] * s, s); }));
    rib.forEach((r, k) => r.forEach((q, j) => j && tie(r[j - 1], q, 2, [strip(s, k - 1), strip(s, k)])));
    for (let k = 0; k < SIDE.length - 1; k++) {
      const wide = (j) => dist(sideAt(k, f(j)), sideAt(k + 1, f(j))), rows = range(ROWS + 1, (j) => { const n = j ? Math.max(1, Math.round(wide(j) / 0.034)) : 1; return range(n + 1, (c) => { if (c === 0) return rib[k][j]; if (c === n) return rib[k + 1][j]; const id = k * 991 + j * 37 + c + (s > 0 ? 0 : 5003), p = clamp((c + 0.32 * spread(id, 3)) / n), q = P(sideAt(k, clamp(f(j) + 0.026 * spread(id, 4))), sideAt(k + 1, clamp(f(j) + 0.026 * spread(id, 5))), p); return put(q[0] + 0.008 * Math.sin(p * Math.PI), q[1] * s, s); }); });
      rows.forEach((row, j) => { if (!j) return; for (let c = 1; c < row.length; c++) tie(row[c - 1], row[c], j === ROWS || j % 3 === 1 ? 3 : 4, [strip(s, k)]); if (j > 1) { const old = rows[j - 1]; for (let c = 1; c < row.length - 1; c++) tie(row[c], old[clamp(Math.round((c / (row.length - 1)) * (old.length - 1)), 0, old.length - 1)], 4, [strip(s, k)]); } });
    }
    for (let j = 1; j < 4; j++) { const m = lerp(SIDE.at(-1)[0][0], 0.985, j / 4); tie(rib.at(-1)[Math.round((j / 4) * ROWS)], mid[stops.reduce((b, u, i) => (Math.abs(u - m) < Math.abs(stops[b] - m) ? i : b), 0)], 4, [strip(s, SIDE.length - 1)]); }
  }
  return { nodes, edges, foot: 0 };
}
/** Sends water from the leaf's foot to every spot by the easiest way that is left. cut(p) returns true where the leaf is damaged ([u, v]).
 *  Returns { far (distance to each node, Infinity if dry), prev (the edge it came by), flow (through each edge), most (the longest distance) }. */
export function veinFlow(cut = () => false) {
  const { nodes, edges } = VEINS, n = nodes.length, far = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = Array(n).fill(false), flow = Array(edges.length).fill(0), cost = [0, 0.3, 0.45, 1, 1.7, 3], dead = nodes.map((q) => cut([q.u, q.v])), order = []; if (!dead[0]) far[0] = 0;
  for (;;) { let b = -1; for (let i = 0; i < n; i++) if (!done[i] && far[i] < Infinity && (b < 0 || far[i] < far[b])) b = i; if (b < 0) break; done[b] = true; order.push(b); for (const e of nodes[b].links) { const E = edges[e], c = E.a === b ? E.b : E.a; if (dead[c] || done[c]) continue; const d = far[b] + E.len * cost[E.rank]; if (d < far[c]) { far[c] = d; prev[c] = e; } } }
  for (let i = order.length - 1; i > 0; i--) { const c = order[i], e = prev[c], E = edges[e], p = E.a === c ? E.b : E.a; nodes[c].sum = (nodes[c].sum ?? 0) + 1; flow[e] = nodes[c].sum; nodes[p].sum = (nodes[p].sum ?? 0) + nodes[c].sum; } nodes.forEach((q) => delete q.sum);
  return { far, prev, flow, dead, most: Math.max(...far.filter(Number.isFinite)) };
}
const WHOLE = veinFlow(); VEINS.edges.forEach((e, i) => (e.w = 0.00095 * Math.max(0.55, WHOLE.flow[i]) ** (1 / 3) * (e.rank === 1 ? 1.12 : 1)));
VEINS.nodes.forEach((q, i) => (q.far = WHOLE.far[i] / WHOLE.most));
// the middle vein and each side vein, as a run of edges from its thick end to its thin one
const CHAINS = VEINS.edges.reduce((all, e, i) => { if (e.rank > 2) return all; const c = all.at(-1); if (c && VEINS.edges[c.at(-1)].b === e.a) c.push(i); else all.push([i]); return all; }, []);
/** The way water takes from the foot of the leaf to node i of VEINS, as [u, v] pairs. F: a flow from veinFlow, for a damaged leaf. Put them through the leaf's map to
 *  get page points for flow(). */
export function veinPath(i, F = WHOLE) { const out = []; for (let k = 0; i >= 0 && k < 400; k++) { const q = VEINS.nodes[i], n = F.prev[i]; out.push([q.u, q.v]); if (n < 0) break; const e = VEINS.edges[n], back = e.a === i, p = bowed(n); for (const t of [0.25, 0.5, 0.75]) out.push(p(back ? t : 1 - t)); i = back ? e.b : e.a; } return out.reverse(); }
// no vein is quite straight: each piece bows a little to one side
const bowed = (n) => { const e = VEINS.edges[n], a = VEINS.nodes[e.a], b = VEINS.nodes[e.b], h = (e.rank < 3 ? 0.018 : 0.1) * spread(n, 14); return (t) => { const k = h * Math.sin(Math.PI * t); return [lerp(a.u, b.u, t) - (b.v - a.v) * k, lerp(a.v, b.v, t) + (b.u - a.u) * k]; }; };

const under = (b) => b.map(([u, v], i) => [u + 0.014 * (1 - (i / (b.length - 1)) ** 5), v]); // each strip of the blade runs a little way under the next, so no seam can show
const PANELS = SIDE.map((c, k) => { const next = SIDE[k + 1], a = c, b = next ?? [[c[0][0], 0], [1, 0]], near = (p) => HALF.reduce((m, q, i) => (dist(q, p) < dist(HALF[m], p) ? i : m), 0), i0 = near(a.at(-1)), i1 = next ? near(b.at(-1)) : HALF.length - 1, rim = HALF.slice(i0, i1 + 1), mid = [...a].map((p, i) => P(p, next ? b[i] : [lerp(b[0][0], 1, i / 24), 0], 0.4)); return { ring: [...a, ...rim, ...(next ? under(b) : [...b]).reverse()], dark: [...a, ...rim.slice(0, Math.ceil(rim.length * 0.4)), ...[...mid].reverse()], c: P(mid[12], a[12], 0.2), rim, own: [...a, ...rim, ...[...b].reverse()] }; });
const FOOT = HALF.slice(0, HALF.reduce((m, q, i) => (dist(q, SIDE[0].at(-1)) < dist(HALF[m], SIDE[0].at(-1)) ? i : m), 0) + 1), LOBE = [...FOOT, ...under(SIDE[0]).reverse()];
// the same strips cut exactly, on both halves, each with the veins that lie on it: for a leaf that has to be built from back to front
const EVERY = VEINS.edges.map((_, i) => i), STRIPS = [1, -1].flatMap((s) => [{ own: [...FOOT, ...[...SIDE[0]].reverse()], rim: FOOT, c: [-0.01, 0.15] }, ...PANELS].map((q) => ({ ...q, s })));
STRIPS.forEach((q, i) => (q.veins = EVERY.filter((j) => VEINS.edges[j].rank > 1 && VEINS.edges[j].strips.includes(i))));
const RIB = SIDE.map((_, k) => { const veins = EVERY.filter((j) => VEINS.edges[j].rank === 1 && VEINS.edges[j].strips[0] === k + 1); return { veins, s: 1, c: [VEINS.nodes[VEINS.edges[veins[veins.length >> 1]].a].u, 0] }; });

/** Draws a sunflower leaf through a map from leafAt or bladeMap. veins: 0 to 4, the finest rank to show (left out, it follows the size on screen).
 *  water: 0 to 1, how far water has come along the veins. wet: 0 to 1, how blue it looks. flow: from veinFlow, to color a damaged leaf (dry parts turn). fog: 0 to 1, sinks it into the page.
 *  old: 0 to 1, yellowing. torn: a list of [u, v] outlines cut out of it. */
export function leaf(g, look, m, { veins, water = 0, wet: W = 1, flow: F, fog = 0, old = 0, color = look.leaf, alpha: A = 1, width = 1.2, torn = [], gloss = 1, veinColor } = {}) {
  const px = m.L / g.px; if (px < 1.5 || A <= 0) return g;
  const sink = (c) => (fog ? mix(c, look.ground, fog) : c), base = mix(color, look.petal, old * 0.5), small = px < 90, H = px < 46 ? HALF_LOW : HALF, on = (s) => ([u, v]) => m(u, v * s);
  const paint = (u, s) => { const t = m.tone(u, s); if (!t) return s > 0 ? shade(base, -0.15) : shade(base, 0.06); const c = t.up ? base : mix(base, look.root, 0.2); return shade(c, lerp(-0.42, 0.2, clamp((t.k + 0.25) / 1.15)) - (t.up ? 0 : 0.12)); };
  const order = m.far > 0 ? [-1, 1] : [1, -1], plain = small || fog > 0.72;
  // a leaf that bends over itself is built strip by strip, the farthest first, each with its own veins, so nothing shows through it
  const bent = m.away && px > 46 && STRIPS.some((q) => m.tone(q.c[0], q.s).up !== m.tone(0.4, 1).up);
  const body = () => {
    if (!bent) { order.forEach(half); vessels(); return; } const depth = (q) => (q.own ? [q.c, q.rim[q.rim.length >> 1], q.own[0]].reduce((a, [u, v]) => a + m.away(u, v * q.s) / 3, 0) : m.away(q.c[0], 0) - m.L * 0.06);
    for (const [, q] of [...STRIPS, ...RIB].map((q) => [depth(q), q]).sort((a, b) => b[0] - a[0])) { if (q.own) piece(q); vessels(q); }
  };
  const piece = (q) => {
    const to = on(q.s), c = sink(paint(plain ? 0.4 : q.c[0], q.s)); g.poly(q.own.map(to), { fill: c, stroke: c, width: 0.9 });
    if (!small && q.dark) g.poly(q.dark.map(to), { fill: alpha(look.edge, 0.12 * gloss * (1 - 0.5 * fog)) }); g.line(q.rim.map(to), { stroke: look.edge, width: small ? Math.min(width, 1) : width, alpha: small ? 0.8 : 1 });
  };
  const half = (s) => {
    const to = on(s);
    if (plain) { const c = sink(paint(0.4, s)); g.poly(H.map(to), { fill: c, stroke: small ? c : undefined, width: 0.7 }); }
    else { g.poly(LOBE.map(to), { fill: sink(paint(0.05, s)) }); for (const p of PANELS) g.poly(p.ring.map(to), { fill: sink(paint(p.c[0], s)) }); }
    if (!small) for (const p of PANELS) g.poly(p.dark.map(to), { fill: alpha(look.edge, 0.12 * gloss * (1 - 0.5 * fog)) });
    g.line(H.map(to), { stroke: look.edge, width: small ? Math.min(width, 1) : width, alpha: small ? 0.8 : 1 });
  };
  const slim = (u, s) => clamp((m.tone(u, s)?.square ?? 1) * 3.2); // veins on a face seen almost edge on get thin and faint, like everything on it
  let pts; const vessels = (some) => {
    const top = veins ?? (px < 40 ? 1 : px < 130 ? 2 : px < 520 ? 3 : 4);
    if (!top) return;
    pts ??= VEINS.nodes.map((q) => m(q.u, q.v)); const V = viewOf(g), pale = veinColor ?? mix(base, look.root, 0.62), groups = new Map(), near = m.L * 0.1, wet = water * 1.02, close = pts.some((p) => !seen(V, p, near)), big = new Set(), narrow = some ? [slim(some.c[0], some.s)] : [slim(0.4, 1), slim(0.4, -1)];
    const wide = (i) => (F ? 0.00095 * Math.max(0.55, F.flow[i]) ** (1 / 3) * (VEINS.edges[i].rank === 1 ? 1.12 : 1) : VEINS.edges[i].w) * m.L, here = (e) => !close || seen(V, pts[e.a], near) || seen(V, pts[e.b], near);
    const kind = (e) => (F && !Number.isFinite(F.far[e.b]) ? 2 : water > 0 && Math.max(VEINS.nodes[e.a].far, VEINS.nodes[e.b].far) < wet ? 1 : 0), tint = [pale, mix(pale, look.water, W), shade(look.soil, 0.1)].map(sink), dark = (k) => alpha(look.edge, k * (1 - 0.4 * fog)), bodies = [];
    if (!some) for (const c of CHAINS) { // up close the middle vein and the side veins are drawn as solid things that taper, with a dark side and a light one
      if (VEINS.edges[c[0]].rank > top || Math.max(...c.map(wide)) < (fog > 0.8 ? 6 : 2.4) * g.px) continue; let run = null; c.forEach((i) => big.add(i));
      c.forEach((i, j) => { const e = VEINS.edges[i], k = kind(e); if (!here(e)) { run = null; return; } if (run?.k !== k) bodies.push((run = { k, p: [pts[e.a]], w: [j ? (wide(c[j - 1]) + wide(i)) / 2 : wide(i)] })); run.p.push(pts[e.b]); run.w.push(j < c.length - 1 ? (wide(i) + wide(c[j + 1])) / 2 : wide(i) * 0.8); });
    }
    (some?.veins ?? EVERY).forEach((i) => {
      const e = VEINS.edges[i]; if (e.rank > top || big.has(i) || !here(e)) return; const h = e.rank < 2 ? 1 : narrow[some || (VEINS.nodes[e.b].side || VEINS.nodes[e.a].side) > 0 ? 0 : 1], t = Math.max(wide(i) * 2 * lerp(0.3, 1, h), 0.5 * g.px), k = kind(e), key = Math.round(Math.log(t) * 5) + k * 1000 + (e.rank > 3 ? 4000 : 0) + Math.round(h * 9) * 1e4;
      if (!groups.has(key)) groups.set(key, { t, k, h, fine: e.rank > 3, lines: [] }); const p = pts[e.a], q = pts[e.b], far = dist(p, q) > 34 * g.px, at = far && bowed(i); groups.get(key).lines.push(far ? [p, ...[1, 2, 3, 4, 5].map((k) => m(...at(k / 6))), q] : [p, q]);
    });
    const thin = [...groups.values()].sort((a, b) => a.t - b.t), round = (q) => smooth((q.t / g.px - 8) / 6), moved = (q, k) => q.lines.map((l) => l.map((p) => add(p, LIT, q.t * k)));
    for (const q of thin) if (round(q) > 0) g.line(moved(q, -0.22), { stroke: dark(0.3 * round(q)), thick: q.t, cap: "butt" });
    for (const q of thin) g.line(q.lines, { stroke: tint[q.k], thick: q.t, alpha: (q.k === 1 ? 1 : q.fine ? 0.5 : 0.92) * lerp(0.35, 1, q.h) });
    for (const q of thin) if (round(q) > 0) g.line(moved(q, 0.2), { stroke: alpha(shade(tint[q.k], 0.5), 0.6 * round(q)), thick: q.t * 0.2, cap: "butt" });
    for (const { k, p, w } of bodies.reverse()) {
      const n = 4, line = through(p, n), E = edges(line, (t, i) => lerp(w[Math.floor(i / n)], w[Math.min(w.length - 1, Math.floor(i / n) + 1)], (i % n) / n)), s = (i) => Math.sign(E.lit[i]) || 1, fat = smooth((Math.max(...w) / g.px - 2.4) / 3);
      g.poly(band(E, 1, -1).map((q) => add(q, LIT, -w[0] * 0.5)), { fill: dark(0.26 * fat) }).poly(band(E, 1, -1), { fill: tint[k] }).poly(bands(E, (i) => -s(i), (i) => -s(i) * (1 - 0.8 * Math.abs(E.lit[i]))), { fill: dark(0.24 * fat) }).poly(bands(E, (i) => E.lit[i] * 0.8, (i) => E.lit[i] * 0.4), { fill: alpha(shade(tint[k], 0.5), 0.6 * fat) });
    }
  };
  const cut = torn.length ? { clip: [[[-1e5, -1e5], [1e5, -1e5], [1e5, 1e5], [-1e5, 1e5]], ...torn.map((t) => t.map(([u, v]) => m(u, v)))], rule: "evenodd" } : null;
  g.with({ alpha: A, ...(cut ?? {}) }, body); for (const t of torn) g.line([...t, t[0]].map(([u, v]) => m(u, v)), { stroke: mix(look.soil, look.edge, 0.3), width: 2.4 });
  return g;
}
/** One of the two fat first leaves, through a map from leafAt or bladeMap. deep: how thick it looks, in units. */
export function seedLeaf(g, look, m, { deep = 7, green = 1, fog = 0, alpha: A = 1 } = {}) {
  const base = mix(mix(look.root, look.stem, 0.5), mix(look.stem, look.leaf, 0.42), green), c = fog ? mix(base, look.ground, fog) : base, all = [...SEEDLEAF, ...[...SEEDLEAF].reverse().map(([u, v]) => [u, -v])], tn = (s) => { const t = m.tone(0.5, s); return shade(c, (t ? lerp(-0.34, 0.2, clamp((t.k + 0.25) / 1.15)) : 0) + (s * (m.far > 0 ? 1 : -1) > 0 ? -0.13 : 0.06)); };
  return g.with({ alpha: A }, () => {
    const low = all.map(([u, v]) => add(m(u, v), [0, deep])); g.poly(low, { fill: shade(c, -0.42), stroke: look.edge, width: 1.3 });
    for (const s of m.far > 0 ? [-1, 1] : [1, -1]) g.poly(SEEDLEAF.map(([u, v]) => m(u, v * s)), { fill: tn(s), stroke: tn(s), width: 0.6 });
    g.poly(all.map(([u, v]) => m(u, v)), { stroke: look.edge, width: 1.2 }).line(range(12, (i) => m(0.03 + (i / 11) * 0.8, 0)), { stroke: shade(c, 0.4), width: 1.5, alpha: 0.8 });
    for (const s of [1, -1]) g.line(range(9, (i) => { const u = 0.1 + (i / 8) * 0.6; return m(u, s * 0.105 * Math.sin((u - 0.02) * 2.6)); }), { stroke: shade(c, 0.3), width: 0.9, alpha: 0.6 });
  });
}
/** The two seed leaves still folded together, seen from their edge, as they are drawn out of the seed coat. at: where they join the stem. rot: 0 has them
 *  pointing up. L: length. fat: how thick the pair is. neck: how thick the stem is there. green: 0 to 1. part: 0 to 1, how far they have come apart. */
export function folded(g, look, { at = [0, 0], rot = 0, L = 130, fat = 54, neck = 44, green = 0.4, part = 0, alpha: A = 1 } = {}) {
  const c = mix(mix(look.stem, look.root, 0.55), mix(look.stem, look.leaf, 0.3), green), one = (s) => through([[0, 9], [neck * 0.26 * s, 6], [neck * 0.45 * s, -4], [(fat / 2) * 0.94 * s, -L * 0.2], [(fat / 2) * s, -L * 0.45], [(fat / 2) * 0.8 * s, -L * 0.75], [(fat / 2) * 0.32 * s, -L * 0.97], [0, -L]], 6);
  return g.with({ at, rot, alpha: A }, () => {
    for (const s of [-1, 1]) g.with({ rot: s * part * 0.5 }, () => { const o = one(s); g.poly(o, { fill: shade(c, s < 0 ? 0.08 : -0.12) }).poly([...o, ...[...o].reverse().map(([x, y]) => [x * 0.55, y])], { fill: s < 0 ? shade(c, 0.4) : look.edge, alpha: s < 0 ? 0.4 : 0.22 }).line(o, { stroke: look.edge, width: 1.3 }).line([[0, 9], [0, -L]], { stroke: shade(c, -0.5), width: 1.1 }); });
  });
}
/** A side bud, waiting in the corner above a leaf stalk. at: its foot on the page. rot: where it points. r: size. awake: 0 to 1. */
export function bud(g, look, at, r = 20, { rot = -Math.PI / 2, awake = 1, alpha: A = 1 } = {}) {
  const c = mix(mix(look.stem, look.leaf, 0.25), look.coral, awake), leafy = (a, k, t) => { const s = through([[0, -0.34 * k], [0.55, -0.62 * k], [1.3, -0.42 * k], [2, 0], [1.3, 0.3 * k], [0.55, 0.36 * k], [0, 0.3 * k]].map(([x, y]) => turn([x * r * t, y * r], a)), 4, true); return s; };
  return g.with({ at, rot, alpha: A }, () => { g.poly(leafy(0.34, 0.9, 0.86), { fill: shade(c, -0.26), stroke: look.edge, width: 1 }).poly(leafy(-0.3, 0.9, 0.88), { fill: shade(c, 0.12), stroke: look.edge, width: 1 }).poly(leafy(0, 1.05, 1), { fill: c, stroke: look.edge, width: 1.1 }).line([[r * 0.35, -r * 0.08], [r * 1.6, 0]], { stroke: shade(c, 0.5), width: 1, alpha: 0.7 }); });
}
/** How leaf n of a shoot is held in a space, without drawing it. n is one of plantAt's nodes. Adds to it, and returns: { stalk3 (points of its stalk in space),
 *  end (where the leaf starts), map (u, v) => page point, axil (the page point of its side bud), out }. plant() does this for every leaf it draws. */
export function holdLeaf(w, n) {
  const out = [Math.cos(n.az), Math.sin(n.az), 0], ray = (a) => [out[0] * Math.cos(a), out[1] * Math.cos(a), Math.sin(a)], s0 = add3(n.at, out, n.r * 0.85), mid = add3(s0, ray(n.up + 0.32), n.stalk * 0.55), end = add3(mid, ray(n.up), n.stalk * 0.5);
  const stalk = range(9, (i) => { const t = i / 8; return [0, 1, 2].map((k) => (1 - t) ** 2 * s0[k] + 2 * t * (1 - t) * mid[k] + t * t * end[k]); }), a = n.up - 0.12;
  return Object.assign(n, { stalk3: stalk, end, out, map: bladeMap(w, { at: end, f: ray(a), n: ray(a + Math.PI / 2), L: n.L, droop: n.droop, fold: lerp(0.6, 0.2, smooth(n.age / 6)) }), axil: w.p(add3(add3(n.at, out, n.r), [0, 0, 1], n.r * 0.9)) });
}
/** Puts a whole shoot from plantAt into a space, so it can be turned and seen from above: const w = space(g, { yaw, pitch }); plant(w, look, P); w.done().
 *  buds: 0 to 1, shows the side buds; awake(node) says how far each has started. tip: size of the coral bud at the growing tip, 1 as it is, 0 for none. fog: 0 to 1, lower leaves sink into the page (for a view from above). water: 0 to 1, along the veins.
 *  seedLeaves: { open (degrees from the stem), L, green, az, face (degrees their upper sides turn toward the reader) } or null. skip: [i] leaves to leave out. leafStyle(node) returns extra options for leaf(). foot: a paint for the lowest piece of stem. tint: [color, 0 to 1] over the whole stem. */
export function plant(w, look, Q, { buds = 0, fog = 0, water = 0, seedLeaves, skip = [], leafStyle, hairs = 0.8, awake, foot, tint, tip = 1 } = {}) {
  const { g } = w, V = viewOf(g), high = Q.tip[2], tall = Math.max(1, high), dim = (z) => (fog ? fog * smooth((high - z) / (tall * 1.02)) : 0), sink = (c, k) => (k ? mix(c, look.ground, k) : c);
  // the stem, one piece from leaf to leaf, so leaves can pass in front of it and behind it
  const cuts = [0, ...(Q.nodes.length ? [Q.neck, ...Q.nodes].map((n) => Q.ss.findIndex((s) => s >= n.s - 1e-6)) : []), Q.path.length - 1].filter((v, i, a) => v >= 0 && (!i || v > a[i - 1]));
  for (let i = 1; i < cuts.length; i++) { const a = cuts[i - 1], b = cuts[i], pts = Q.path.slice(a, Math.min(Q.path.length, b + 2)).map(w.p), mid = Q.path[(a + b) >> 1]; w.paint(mid, () => { if (length(pts) > 0.5 * g.px) stem(g, look, pts, { r: Q.radii.slice(a, Math.min(Q.path.length, b + 2)), hairs, color: sink(look.stem, dim(mid[2])), fill: i === 1 ? foot : undefined, seed: i, tint }); }); }
  if (tip > 0) { // the growing tip, a few leaves still folded round the point where new ones start
    const at = w.p(Q.tip), up = w.p(add3(Q.tip, Q.up, 50)), r = Q.radii.at(-1) * 0.92 * tip, above = w.eye[2] > 0.8, last = Q.nodes.length ? Q.nodes.at(-1).az : 0;
    w.paint(add3(Q.tip, Q.up, r), () => {
      if (!above) bud(g, look, at, r, { rot: Math.atan2(up[1] - at[1], up[0] - at[0]), awake: 1 });
      else { for (let i = 5; i >= 0; i--) { const a = -(last + (6 - i) * GOLDEN), k = r * (0.26 + 0.1 * i), c = shade(mix(look.coral, look.stem, 0.12 * i), 0.14 * dot(polar(1, a), LIT)); g.poly(through([[0, -0.3], [0.7, -0.52], [1.5, -0.3], [2, 0], [1.5, 0.3], [0.7, 0.52], [0, 0.3]].map((q) => add(at, turn([q[0] * k, q[1] * k * 1.2], a))), 4, true), { fill: c, stroke: look.edge, width: 1 }); } }
    }, { layer: above ? 1 : 0 });
  }
  const ends = Q.ss.at(-1) - Q.neck.s < Q.radii[0] * 1.5; // nothing above the seed leaves yet
  if (seedLeaves && ends) w.paint(add3(Q.neck.at, Q.neck.dir, -1), () => { const i = Q.ss.findIndex((v) => v >= Q.neck.s - 1e-6), r = Q.radii[i] ?? 10, c = sink(look.stem, dim(Q.neck.at[2])), p = w.p(Q.neck.at); const q = w.p(add3(Q.neck.at, Q.neck.dir, 50)), a = Math.atan2(q[1] - p[1], q[0] - p[0]), cap = arc(p, r, a - Math.PI / 2, a + Math.PI / 2, 12); g.poly(cap, { fill: c }).line(cap, { stroke: look.edge, width: 1.3 }); });
  if (seedLeaves && seedLeaves.L > 1) { const { open = 70, L, green = 1, az = 0.3, deep = L * 0.035, fold = 0.12, face = 0, alpha: A = 1 } = seedLeaves, d = unit3(add3(Q.neck.dir, w.eye, Math.tan(rad(face)))), e1 = unit3([d[2], 0, -d[0]]), e2 = cross(d, e1), side = unit3([0, 1, 2].map((i) => e1[i] * Math.cos(az) + e2[i] * Math.sin(az))); for (const s of [1, -1]) { const o = rad(open), f = [0, 1, 2].map((i) => d[i] * Math.cos(o) + side[i] * s * Math.sin(o)), n = [0, 1, 2].map((i) => d[i] * Math.sin(o) - side[i] * s * Math.cos(o)), m = bladeMap(w, { at: Q.neck.at, f, n, L, droop: 0.25 * Math.sin(o), fold }); w.paint(m.m3(0.5, 0), () => seedLeaf(g, look, m, { deep: deep * Math.abs(w.eye[2] < 0.9 ? 1 : 0.3), green, alpha: A, fog: dim(Q.neck.at[2]) }), { nudge: ends ? 0 : Q.radii[0] * 12 }); } }
  for (const n of Q.nodes) {
    if (n.L < 2 * g.px || skip.includes(n.i)) continue;
    const { stalk3: stalk, map: m, out } = holdLeaf(w, n), style = leafStyle?.(n) ?? {}, k = style.fog ?? dim(n.at[2]);
    const box = [w.p(n.at), ...[[0, 0], [1, 0], [0.3, 0.4], [0.3, -0.4], [0.5, 0]].map(([u, v]) => m(u, v))], out4 = (i, lo, hi) => box.every((q) => q[i] < lo) || box.every((q) => q[i] > hi), rim = n.L * 0.15; if (out4(0, V[0] - rim, V[2] + rim) || out4(1, V[1] - rim, V[3] + rim)) continue;
    const toUs = out[0] * w.eye[0] + out[1] * w.eye[1]; // a stalk that points at us shows its round foot on the stem, one that points away starts behind it
    w.paint(stalk[4], () => { const c = sink(mix(look.stem, look.leaf, 0.2), k), r = Math.max(3, n.L * 0.0125); if (toUs > 0.25 && k < 0.4) g.circle(w.p(stalk[0]), r * 1.25, { fill: shade(c, -0.08), stroke: look.edge, width: 1.1 }); stem(g, look, stalk.map(w.p), { r: [r * 1.12, Math.max(2, n.L * 0.0085)], color: c, width: 1.1, hairs: hairs * 0.6 }); }, { nudge: toUs < -0.1 ? n.r * 4 : 0 });
    w.paint(m.m3(0.4, 0), () => leaf(g, look, m, { fog: k, water, ...style }));
    if (buds > 0 && n.age > 1.5) { const r = Math.min(n.r * 0.95, 60) * smooth((n.age - 1.5) / 3); w.paint(n.at, () => bud(g, look, n.axil, r * buds, { rot: -Math.PI / 2 + Math.sign(out[0] * w.p([1, 0, 0])[0] - 0) * 0.45, awake: awake?.(n) ?? 0.8 }), { nudge: -n.r * 3 }); }
  }
  return w;
}

// ---- 5. Up close. These have their own size: a pair of guard cells is 96 long at k 1, a leaf slice is 330 deep.
/** The two cells around a pore, as outlines around 0,0 with the pore running up and down. open: 0 to 1. Their ends stay joined and their inner walls are
 *  thick, so as they swell with water they can only bow outward. Returns { left, right, pore, inner (points of the right inner wall), half (length / 2), gap }. */
export function guardCells(open = 1) {
  if (lastPair.open === open) return lastPair.G;
  const half = 48, gap = 13.5 * clamp(open), body = 21 + 5.5 * clamp(open), ys = range(29, (i) => -Math.cos((i / 28) * Math.PI)), inner = ys.map((y) => [gap * Math.max(0, 1 - (y / 0.68) ** 2) ** 0.8, y * half]), outer = ys.map((y) => [(body + gap * 0.92) * Math.max(0, 1 - y * y) ** 0.44, y * half]);
  const right = [...inner, ...[...outer].reverse()], flip = (r) => r.map(([x, y]) => [-x, y]);
  lastPair = { open, G: { right, left: flip(right), inner, outer, pore: [...inner, ...flip([...inner].reverse())], both: [...outer, ...flip([...outer].reverse())], shine: [...flip(outer), ...[...outer].reverse().map(([x, y]) => [-x * 0.45, y])], half, gap, body } }; const G = lastPair.G, few = (l) => l.filter((_, i) => i % 3 === 0 || i === l.length - 1), lips = inner.map(([x, y]) => [x + 1.8, y]);
  G.tiny = { both: few(G.both), shine: few(G.shine), pore: few(G.pore), lips: few([...lips, ...flip([...lips].reverse())]) }; return G;
}
let lastPair = {};
/** A stoma seen from above: two guard cells and the pore between them. k: size. open: 0 to 1. lit: how green and bright. bands: the stiff hoops that let a cell
 *  grow longer and not fatter. */
export function stoma(g, look, { at = [0, 0], k = 1, rot = 0, open = 1, lit = 1, bands = 1, alpha: A = 1, seed: sd = 1 } = {}) {
  const G = guardCells(open), fine = smooth((48 * k / g.px - 62) / 30), c = mix(mix(look.leaf, look.ground, 0.35), look.stem, 0.42 * lit + 0.12 * open);
  return g.with({ at, rot, scale: k, alpha: A }, () => {
    if (48 / g.px < 30) { const e = g.px * (48 / g.px < 8 ? 0.6 : 1), T = G.tiny; g.poly(T.both.map(([x, y]) => [x * (1 + e / 34), y * (1 + e / 48)]), { fill: look.edge }).poly(T.both, { fill: shade(c, -0.08) }).poly(T.shine, { fill: shade(c, 0.14) }).poly(T.lips, { fill: shade(look.root, 0.05) }); if (G.gap > 0.2) g.poly(T.pore, { fill: shade(look.ground, -0.55) }); return; }
    if (G.gap > 0.2) g.poly(G.pore, { fill: look.shadow }).poly(G.pore.map(([x, y]) => [x * 0.62 + 0.8, y * 0.78 + 2]), { fill: shade(look.ground, -0.45) });
    for (const s of [-1, 1]) {
      const ring = s < 0 ? G.left : G.right, n = G.inner.length;
      g.poly(ring, { fill: shade(c, s < 0 ? 0.04 : -0.1), stroke: look.edge, width: 1.3 });
      g.with({ clip: ring }, () => {
        g.poly([...G.outer.map(([x, y]) => [x * s, y]), ...[...G.outer].reverse().map(([x, y]) => [x * s * 0.72, y * 0.96])], { fill: shade(c, s < 0 ? 0.3 : -0.32), alpha: 0.55 });
        if (bands && fine > 0) g.line(range(13, (i) => { const j = 4 + Math.round((i / 12) * (n - 9)), a = G.inner[j], b = G.outer[clamp(Math.round(n / 2 + (j - n / 2) * 1.12), 0, n - 1)]; return [[a[0] * s, a[1]], [b[0] * s, b[1]]]; }), { stroke: shade(c, 0.36), width: 0.9, alpha: 0.55 * bands * fine });
        if (fine > 0) g.with({ alpha: fine }, () => { for (let i = 0; i < 15; i++) { const j = 5 + Math.floor(hash(i, sd + (s > 0 ? 4 : 9)) * (n - 10)), q = add(P(G.inner[j], G.outer[j], 0.34 + 0.4 * hash(i, sd + 2)), [0, 3 * spread(i, sd)]), z = 3.1 + 1.2 * hash(i, sd + 3); g.ellipse([q[0] * s, q[1]], z * 1.15, z * 0.85, { fill: shade(look.leaf, -0.14), stroke: look.edge, width: 0.7 }, hash(i, 5) * 3).ellipse([q[0] * s - z * 0.3, q[1] - z * 0.3], z * 0.4, z * 0.28, { fill: shade(look.stem, 0.2), alpha: 0.8 }); } });
      });
      g.line(G.inner.slice(3, -3).map(([x, y]) => [x * s + s * 1.3, y]), { stroke: shade(look.root, 0.05), thick: 2.8, alpha: 0.9 });
    }
    g.line([G.left, G.right].map((r) => r.slice(28)), { stroke: look.edge, width: 1.3 });
  });
}
const HEX = 58, corner = (q, r, i) => { const x = Math.sqrt(3) * HEX * (q + r / 2), y = 1.5 * HEX * r, a = rad(60 * i - 30), p = [x + HEX * Math.cos(a), y + HEX * Math.sin(a)], id = Math.round(p[0] * 3.1) * 7919 + Math.round(p[1] * 3.1) * 104729; return [p[0] + 13 * spread(id, 1), p[1] + 13 * spread(id, 2)]; };
const seam = (a, b) => { const swap = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]), [p, q] = swap ? [b, a] : [a, b], d = sub(q, p), L = Math.hypot(...d) || 1, n = [-d[1] / L, d[0] / L], id = Math.round(p[0] * 13 + q[1] * 29), w = (hash(id, 6) > 0.5 ? 1 : -1) * (6.5 + 4 * hash(id, 7)), pts = range(13, (i) => add(P(p, q, i / 12), n, w * Math.sin((i / 12) * TAU * 1.5) * Math.sin((i / 12) * Math.PI) ** 0.5)); return swap ? pts.reverse() : pts; };
const hole = (q, r) => mod(q - r, 3) === 0 && (q === 0 && r === 0 ? true : hash(q * 131 + r * 7, 3) > 0.42);
/** The skin of a leaf from above: flat cells that lock like a jigsaw, with pores that always leave at least one cell between them. One pore is always at `at`.
 *  k: size (at k 1 a skin cell is about 100 across). reach: how far to draw, in the same units, fading at the edge. open: 0 to 1, or a function (i) => 0 to 1.
 *  lit: 0 to 1, brightness. */
export function skin(g, look, { at = [0, 0], k = 1, rot = 0, open = 1, reach = 900, lit = 0.5, alpha: A = 1 } = {}) {
  const base = mix(look.ground, look.leaf, 0.2 + 0.36 * lit), pores = [];
  return g.with({ at, rot, scale: k, alpha: A }, () => {
    const V = viewOf(g), R = Math.ceil(reach / HEX / 1.5), walls = new Map(), size = HEX / g.px, close = smooth((size - 33) / 18), full = smooth((size - 48) / 24), low = size < 54 ? 1 : 0;
    for (let r = -R; r <= R; r++) for (let q = -R * 2; q <= R * 2; q++) {
      const c = [Math.sqrt(3) * HEX * (q + r / 2), 1.5 * HEX * r], far = Math.hypot(...c); if (far > reach || !seen(V, c, HEX * 1.7)) continue;
      const cell = cellAt(q, r), fade = smooth((reach - far) / (reach * 0.3)), c0 = shade(base, 0.09 * spread(cell.id, 8));
      if (close > 0) for (const [key, s] of cell.sides) walls.set(key, [s[low], Math.ceil(fade * 8) / 8]);
      if (full > 0) g.poly(cell.ring, { fill: alpha(shade(c0, -0.14), fade * full) }); if (close > 0) g.poly(cell.inner[low], { fill: alpha(c0, fade * close) }); if (full > 0) g.poly(cell.light, { fill: alpha(shade(c0, 0.2), 0.32 * fade * full) });
      if (hole(q, r)) pores.push({ c: q || r ? cell.center : [0, 0], id: cell.id, fade, turn: q || r ? Math.PI * spread(cell.id, 9) * 0.8 : 0 }); else if (full > 0) { const n = add(cell.center, [16 * spread(cell.id, 10), 14 * spread(cell.id, 11)]); g.circle(n, 8, { fill: alpha(shade(c0, -0.24), 0.8 * fade * full) }).circle(add(n, LIT, 2.4), 3, { fill: alpha(shade(c0, 0.2), 0.7 * fade * full) }); }
    }
    const by = new Map(); for (const [s, f] of walls.values()) by.set(f, [...(by.get(f) ?? []), s]); // each wall once, a handful at a time
    for (const [f, all] of by) for (let i = 0; i < all.length; i += 16) g.line(all.slice(i, i + 16), { stroke: alpha(mix(base, look.stem, 0.5), f * close), thick: 3.4 });
    pores.forEach((p, i) => stoma(g, look, { at: p.c, rot: p.turn, open: typeof open === "function" ? open(p.id === 0 ? 0 : p.id) : open, lit: 0.45 + 0.55 * lit, alpha: p.fade, seed: i }));
  });
}
const CELLS = new Map(), cellAt = (q, r) => {
  const key = q * 4099 + r; if (CELLS.has(key)) return CELLS.get(key); if (CELLS.size > 6000) CELLS.clear();
  const cs = range(6, (i) => corner(q, r, i)), center = [0, 1].map((i) => cs.reduce((a, p) => a + p[i], 0) / 6), third = (l) => l.filter((_, i) => i % 3 === 0), all = range(6, (i) => seam(cs[i], cs[(i + 1) % 6])), ring = all.flatMap((s) => s.slice(0, -1)), inner = ring.map((p) => add(P(center, p, 0.84), LIT, 2.4));
  const cell = { id: q * 57 + r * 131, center, ring, inner: [inner, third(inner)], light: through(ring.filter((_, i) => i % 12 === 0).map((p) => add(P(center, p, 0.55), LIT, 9)), 6, true), sides: all.map((s) => [`${Math.round(s[0][0] + s[12][0])},${Math.round(s[0][1] + s[12][1])}`, [s, third(s)]]) };
  CELLS.set(key, cell); return cell;
};

/** Where things are in a slice of leaf: { top, bottom, columns: [{ x, y0, y1, w }], pore: [x, y], air(t) (path from the pore up into the leaf, t 0 to 1),
 *  vein: [x, y], pipe (where water arrives), sieve (where sugar leaves), grains: [{ at, column }] }. The slice repeats every 640 units. */
export function sliceAt({ x = 0, y = 0 } = {}) {
  const columns = range(12, (i) => ({ x: x - 293.3 + i * 53.33, y0: y - 124, y1: y - 124 + 118 + 12 * spread(i, 41), w: 42 })), pore = [x, y + 146], vein = [x + 238, y + 40];
  return { x, y, top: y - 165, bottom: y + 165, columns, pore, vein, pipe: add(vein, [0, -24]), sieve: add(vein, [0, 30]), air: (t, side = 1) => { const q = cubic([x, y + 176], [x + side * 4, y + 96], [x + side * 46, y + 58], [x + side * 26 * (1 + 0.6 * side), y + 2], 24), u = clamp(t) * 24, i = Math.min(23, Math.floor(u)); return P(q[i], q[i + 1], u - i); }, grains: columns.flatMap((c, k) => range(12, (i) => { const s = i % 2 ? 1 : -1, t = (Math.floor(i / 2) + 0.5) / 6; return { at: [c.x + s * (c.w / 2 - 9.5), lerp(c.y0 + 13, c.y1 - 13, t) + 3 * spread(k * 20 + i, 3)], column: k }; })) };
}
const SPONGE = [[-268, 48, 34, 26], [-214, 28, 28, 22], [-196, 84, 36, 24], [-140, 40, 30, 27], [-112, 92, 33, 22], [-86, 26, 27, 20], [-58, 74, 22, 27], [76, 80, 25, 27], [92, 28, 30, 21], [142, 88, 33, 22], [146, 38, 24, 25], [300, 96, 34, 22], [190, 98, 22, 18], [-306, 96, 28, 20], [306, 30, 22, 22]];
/** A leaf cut across and seen from the side: skin on top, tall cells that catch the light, loose cells with air between them, a vein, and a pore below.
 *  open: 0 to 1, the pore. x, y: the middle. grains: 0 to 1, the green grains. light: 0 to 1, brightens the tall cells. reach: how far it runs on each side. */
export function slice(g, look, { x = 0, y = 0, open = 1, grains = 1, light = 0.6, reach = 960, alpha: A = 1, back = true } = {}) {
  const V = viewOf(g), wall = mix(look.stem, look.root, 0.5), flesh = mix(look.leaf, look.stem, 0.42), pale = mix(look.stem, look.root, 0.45), deep = mix(look.ground, look.shadow, 0.55), cell = (ring, c, w = 1.2) => { const m = [0, 1].map((i) => ring.reduce((a, p) => a + p[i], 0) / ring.length); g.poly(ring, { fill: shade(c, -0.24), stroke: look.edge, width: w }).poly(ring.map((p) => add(P(m, p, 0.86), LIT, 2)), { fill: c }).poly(ring.map((p) => add(P(m, p, 0.5), LIT, 7)), { fill: shade(c, 0.24), alpha: 0.5 }); };
  const box = (x0, y0, x1, y1, r = 12) => { r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2); return [...arc([x0 + r, y0 + r], r, Math.PI, 1.5 * Math.PI, 5), ...arc([x1 - r, y0 + r], r, -Math.PI / 2, 0, 5), ...arc([x1 - r, y1 - r], r, 0, Math.PI / 2, 5), ...arc([x0 + r, y1 - r], r, Math.PI / 2, Math.PI, 5)]; };
  const grain = (p, r, rot, k = 1) => g.ellipse(p, r, r * 0.68, { fill: shade(look.leaf, -0.2 + 0.16 * light * k), stroke: look.edge, width: 0.9 }, rot).ellipse(add(p, LIT, r * 0.24), r * 0.5, r * 0.26, { fill: shade(look.stem, 0.1), alpha: 0.65 }, rot);
  return g.with({ alpha: A }, () => {
    const first = Math.ceil((-reach - 320) / 640), last = Math.floor((reach + 320) / 640);
    if (back) g.rect(x - reach, y - 150, reach * 2, 300, { fill: g.linear([0, y - 150], [0, y + 150], [[0, shade(deep, 0.08)], [1, deep]]) });
    for (let t = first; t <= last; t++) {
      const S = sliceAt({ x: x + t * 640, y }), X = S.x; if (X + 340 < V[0] || X - 340 > V[2]) continue;
      for (const [k, [a, b, rx, ry]] of SPONGE.entries()) { const ring = through(range(9, (i) => { const q = (i / 9) * TAU, z = 1 + 0.2 * Math.sin(q * 3 + k) + 0.08 * spread(k * 9 + i, 12); return [X + a + rx * z * Math.cos(q), y + b + ry * z * Math.sin(q)]; }), 4, true); cell(ring, flesh); if (grains) for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU + k; grain([X + a + rx * 0.68 * Math.cos(q), y + b + ry * 0.64 * Math.sin(q)], 7.4 * grains, q + Math.PI / 2, 0.5); } }
      for (const c of S.columns) cell(box(c.x - c.w / 2, c.y0, c.x + c.w / 2, c.y1, 17), mix(flesh, look.stem, 0.18 * light));
      if (grains) S.grains.forEach((q, i) => grain(q.at, 8.6 * grains, Math.PI / 2 + 0.3 * spread(i, 14)));
      range(8, (i) => cell(box(X - 320 + i * 80 + 1, y - 158, X - 320 + (i + 1) * 80 - 1, y - 126, 11), pale)); // upper skin
      for (const i of range(8)) { const x0 = X - 320 + i * 80 + 1 + 40, x1 = x0 + 78; if (i === 3) continue; const cut = (v) => (i === 2 ? Math.min(v, X - 34) : i === 4 ? v : v); cell(box(x0, y + 122, cut(i === 2 ? x1 : x1), y + 154, 11), pale); }
      const gp = 2 + 13 * open; for (const s of [-1, 1]) { const c = [X + s * (gp + 15), y + 140], ring = through(range(8, (i) => { const q = (i / 8) * TAU; return [c[0] + (16 + 2 * open) * Math.cos(q), c[1] + (17 + (Math.cos(q) * s < 0 ? -3 : 2)) * Math.sin(q)]; }), 4, true); cell(ring, mix(look.leaf, look.stem, 0.55)); for (const d of [-6, 6]) grain([c[0] + s * 2, c[1] + d], 5, 0.4); }
      // the vein: a ring of cells around the pipes that bring water (above) and the ones that carry sugar away (below)
      const [vx, vy] = S.vein; for (let i = 0; i < 14; i++) { const q = (i / 14) * TAU, c = [vx + 60 * Math.cos(q), vy + 62 * Math.sin(q)]; cell(ring12(c, 15), mix(look.stem, look.root, 0.3)); } g.circle([vx, vy], 48, { fill: shade(look.stem, -0.35), stroke: look.edge, width: 1 });
      for (const [a, b, r] of [[-20, -20, 12], [2, -28, 13.5], [24, -18, 11], [-6, -5, 9], [13, -2, 8]]) g.circle([vx + a, vy + b], r, { fill: shade(look.water, -0.12), stroke: look.root, thick: 3.2 }).circle([vx + a - r * 0.25, vy + b - r * 0.3], r * 0.34, { fill: shade(look.water, 0.5), alpha: 0.8 });
      for (const [a, b, r] of [[-22, 18, 8], [-6, 20, 9], [11, 18, 8], [26, 15, 6.5], [-13, 34, 7.5], [4, 36, 8], [19, 32, 7]]) g.circle([vx + a, vy + b], r, { fill: mix(look.petal, look.stem, 0.35), stroke: look.edge, width: 0.9 });
    }
    g.poly([[x - reach, y - 163], [x + reach, y - 163], [x + reach, y - 156], [x - reach, y - 156]], { fill: wall, stroke: look.edge, width: 1 }); // the wax on top
    for (let t = first; t <= last; t++) { const X = x + t * 640; for (const [a, b] of [[-320, -34 - 12 * open], [34 + 12 * open, 320]]) g.poly([[X + a, y + 156], [X + b, y + 156], [X + b, y + 161], [X + a, y + 161]], { fill: wall, stroke: look.edge, width: 0.9 }); }
  });
}
const ring12 = (c, r) => arc(c, r, 0, TAU * (11 / 12), 11);
const STACKS = [[-96, 6, 6], [-56, -20, 8], [-52, 34, 5], [-8, 4, 9], [36, -28, 6], [40, 24, 7], [84, -2, 8]].map(([x, y, discs]) => ({ at: [x, y], discs, w: 32 }));
/** The green grain where sugar is made, cut open. 300 long at k 1. light: 0 to 1, how much light its stacks are catching. Returns the stacks, in its own units:
 *  [{ at, discs, w }]. */
export function chloroplast(g, look, { at = [0, 0], rot = 0, k = 1, light = 0.5, alpha: A = 1 } = {}) {
  const oval = (a, b) => range(64, (i) => { const q = (i / 64) * TAU, c = Math.cos(q), s = Math.sin(q); return [a * Math.sign(c) * Math.abs(c) ** 0.86, b * Math.sign(s) * Math.abs(s) ** 0.9]; }), dark = mix(look.leaf, look.ground, 0.55), disc = mix(shade(look.leaf, 0.04), look.stem, 0.5 * light);
  g.with({ at, rot, scale: k, alpha: A }, () => {
    g.poly(oval(150, 84), { fill: mix(look.leaf, look.stem, 0.35), stroke: look.edge, width: 1.4 }).poly(oval(143, 77), { fill: shade(look.leaf, -0.3), stroke: look.edge, width: 0.9 }).poly(oval(136, 70), { fill: dark });
    g.line([[STACKS[0].at, STACKS[1].at], [STACKS[0].at, STACKS[2].at], [STACKS[1].at, STACKS[3].at], [STACKS[2].at, STACKS[3].at], [STACKS[3].at, STACKS[4].at], [STACKS[3].at, STACKS[5].at], [STACKS[4].at, STACKS[6].at], [STACKS[5].at, STACKS[6].at]], { stroke: shade(look.leaf, -0.1), thick: 3.4 });
    for (const s of STACKS) for (let i = s.discs - 1; i >= 0; i--) { const y = s.at[1] + (i - (s.discs - 1) / 2) * 6.6; g.rect(s.at[0] - s.w / 2, y - 2.7, s.w, 5.4, { r: 2.7, fill: disc, stroke: look.edge, width: 0.9 }).line([[s.at[0] - s.w * 0.36, y - 1.1], [s.at[0] + s.w * 0.1, y - 1.1]], { stroke: shade(disc, 0.45), thick: 1.3, alpha: 0.8 }); }
    g.line(oval(150, 84).slice(34, 50).map((p) => P([0, 0], p, 0.975)), { stroke: shade(look.stem, 0.5), thick: 2.2, alpha: 0.7 });
  });
  return STACKS;
}
const ATOM = { C: [15, "hull"], O: [14, "coral"], H: [8.5, "root"] };
const MOLECULES = {
  water: { atoms: [["O", 0, 0], ["H", -13, 11], ["H", 13, 11]] }, carbon: { atoms: [["O", -23, 0], ["O", 23, 0], ["C", 0, 0]] }, oxygen: { atoms: [["O", -10, 0], ["O", 10, 0]] },
  sugar: { atoms: (() => { const out = [], r = 27; for (let i = 0; i < 6; i++) { const a = rad(60 * i - 90), out2 = polar(r + 22, a + 0.1), h = polar(r + 34, a + 0.32); out.push(["H", ...polar(r + 13, a - 0.52)]); if (i) out.push(["H", ...h], ["O", ...out2]); out.push([i ? "C" : "O", ...polar(r, a)]); } out.push(["C", ...polar(r + 22, rad(-138))], ["H", ...polar(r + 36, rad(-148))], ["O", ...polar(r + 40, rad(-128))], ["H", ...polar(r + 54, rad(-124))]); return out; })() },
};
/** A molecule as touching balls. kind: "water", "carbon" (carbon dioxide), "oxygen", "sugar" (one ring of glucose). k: size (a water is 34 across).
 *  o: a color for its oxygen, so one oxygen can be followed: look.water marks oxygen that came in as water. */
export function molecule(g, look, kind, { at = [0, 0], k = 1, rot = 0, o = kind === "water" || kind === "oxygen" ? look.water : look.coral, alpha: A = 1 } = {}) {
  return g.with({ at, rot, scale: k, alpha: A }, () => { for (const [e, x, y] of MOLECULES[kind].atoms) { const [r, name] = ATOM[e], c = e === "O" ? o : e === "C" ? mix(look.hull, look.root, 0.2) : look[name], q = turn(LIT, -rot); g.circle([x, y], r, { fill: shade(c, -0.24), stroke: look.edge, width: 1.1 }).circle(add([x, y], q, r * 0.14), r * 0.84, { fill: c }).circle(add([x, y], q, r * 0.42), r * 0.26, { fill: shade(c, 0.6), alpha: 0.85 }); } });
}

// ---- 6. The flower
/** Where seed i of n sits in a flower whose middle has radius r: each one golden turn on from the last, and as far out as it takes to give every seed equal room. */
export const floretAt = (i, n, r, turnBy = GOLDEN) => polar(r * Math.sqrt((i + 0.5) / n), i * turnBy);
const PETAL = through([[0, -0.05], [0.18, -0.088], [0.45, -0.108], [0.72, -0.082], [0.9, -0.036], [1, 0]], 5), PETAL_RING = [...PETAL, ...[...PETAL].reverse().map(([x, y]) => [x, -y])];
const BRACT = through([[0, -0.2], [0.24, -0.27], [0.48, -0.255], [0.68, -0.15], [0.82, -0.05], [0.92, -0.014], [1, 0]], 6), BRACT_RING = [...BRACT, ...[...BRACT].reverse().map(([x, y]) => [x, -y])];
/** The flower from the front. r: half its width with petals. bloom: 0 to 1, from a shut green bud to wide open. ripe: 0 to 1, the middle turns from tiny
 *  flowers into striped seeds. wilt: 0 to 1, the petals shrivel and are gone. sink: 0 to 1, the green collar fades into the page. count: seeds in the middle. gone: a list of seeds that have left. turnBy: the angle between seeds, to try others. petals: how many.
 *  shown: how many seeds are there so far. Returns { disc (radius of the middle), spot(i) (where seed i sits), cell (how wide each place is) }. */
export function head(g, look, { at = [0, 0], r = 1100, bloom = 1, ripe = 0, count = 610, petals = 34, wilt = 0, sink = 0, rot = 0, turnBy = GOLDEN, gone = [], shown = count, alpha: A = 1, green = 1 } = {}) {
  const disc = r * 0.44, D = disc * lerp(0.62, 1, smooth(bloom)), V = viewOf(g), spot = (i) => add(at, turn(floretAt(i, count, D, turnBy), rot)), px = g.px, open = smooth((bloom - 0.12) / 0.88);
  g.with({ alpha: A }, () => {
    const petal = (a, L, w, c, lit, base) => g.with({ at, rot: a }, () => {
      const x0 = base, map = ([x, y]) => [x0 + x * L, y * L * w]; if (L < 3 * px) return; const tone = shade(c, lit); g.poly(PETAL_RING.map(map), { fill: g.linear([x0, 0], [x0 + L, 0], [[0, mix(tone, look.coral, 0.42)], [0.34, tone], [1, shade(tone, 0.22)]]), stroke: look.edge, width: 1.1 });
      g.poly([...PETAL.map(([x, y]) => map([x, -y])), map([0, 0])], { fill: look.coral, alpha: 0.2 }); if (L > 60 * px) g.line([-0.05, 0, 0.05].map((v) => range(7, (i) => { const x = 0.05 + (i / 6) * (0.86 - Math.abs(v) * 2.4); return map([x, v * Math.sin(Math.PI * (0.25 + x * 0.68))]); })), { stroke: mix(tone, look.coral, 0.55), width: 0.9, alpha: 0.6 });
    });
    const sees = V[2] - V[0] > D * 1.3 || Math.hypot((V[0] + V[2]) / 2 - at[0], (V[1] + V[3]) / 2 - at[1]) > D * 0.4;
    if (sees) {
      if (green && (open < 0.97 || wilt > 0.01)) for (let i = 33; i >= 0; i--) { const a = rot + i * GOLDEN + 1, L = r * lerp(0.6, 0.66, open) * (0.86 + 0.2 * hash(i, 2)), c = mix(mix(mix(look.leaf, look.stem, 0.3 * hash(i, 3)), look.soil, wilt * 0.35), look.ground, sink), lit = 0.16 * dot(polar(1, a), LIT); g.with({ at, rot: a }, () => { const M = ([x, y]) => [x * L, y * L]; g.poly(BRACT_RING.map(M), { fill: shade(c, lit - 0.14), stroke: look.edge, width: 1.1 }).poly([...BRACT.map(([x, y]) => M([x, -y])), [0, 0]], { fill: look.edge, alpha: 0.16 }); if (L > 90 * px) g.line([-0.13, -0.065, 0, 0.065, 0.13].map((v) => range(8, (k) => { const x = 0.3 + (k / 7) * (0.62 - Math.abs(v) * 1.5); return M([x, v * Math.sin(Math.PI * clamp(0.3 + x * 0.68))]); })), { stroke: shade(c, 0.2), width: 1, alpha: 0.5 }); }); }
      const N = petals; for (const layer of [0, 1]) for (let i = 0; i < N; i++) if ((i * 13) % N % 2 === layer) { const a = rot + (count + i) * GOLDEN, L = (r - disc * 0.86) * (0.9 + 0.12 * hash(i, 7) - (layer ? 0.03 : -0.02)) * lerp(0.1, 1, open) * (1 - smooth(wilt * 1.25 - 0.25 * hash(i, 9))); petal(a, L, lerp(0.8, 1.42, open) * (1 - 0.4 * wilt), mix(mix(look.stem, look.petal, smooth(open * 1.8)), look.soil, wilt * 0.6), 0.12 * dot(polar(1, a), LIT) - (layer ? 0 : 0.13), D * 0.86); }
    }
    g.circle(at, D * 1.025, { fill: shade(look.soil, -0.45), stroke: look.edge, width: 1.3 });
    const cell = D * Math.sqrt(Math.PI / count), lost = new Set(gone), big = cell > 11 * px, bud0 = mix(look.leaf, look.soil, 0.3), rows = [], coats = range(5, (k) => shade(look.hull, 0.05 + 0.035 * (k - 2))), pales = range(5, (k) => shade(look.root, -0.04 + 0.03 * (k - 2)));
    for (let i = Math.min(count, Math.ceil(shown)) - 1; i >= 0; i--) { const p = spot(i); if (seen(V, p, cell)) rows.push([i, p]); }
    for (const [i, p] of rows) {
      const q = Math.sqrt((i + 0.5) / count), a = Math.atan2(p[1] - at[1], p[0] - at[0]), late = clamp((ripe * 1.75 - (1 - q) * 0.75 - 0.1 * hash(i, 12)) / 0.25), grow = clamp(shown - i), lit = 0.1 * spread(i, 4), w = cell * 0.5 * grow;
      if (lost.has(i)) { g.with({ at: p, rot: a }, () => g.ellipse([0, 0], w * 1.02, w * 0.84, { fill: shade(look.hull, -0.4), stroke: mix(look.soil, look.petal, 0.3), width: 1 })); continue; }
      if (late >= 0.4) { seedTop(g, look, p, a, w * lerp(0.9, 1.2, smooth((late - 0.4) / 0.6)), i, coats, pales); continue; }
      const opened = smooth((q - 0.62 + 0.25 * (bloom - 1)) / 0.12), c = mix(mix(bud0, mix(look.soil, look.coral, 0.32), smooth(q * 1.9)), look.petal, opened * 0.9);
      g.with({ at: p, rot: a }, () => {
        if (!big) { g.circle([0, 0], w * 0.9, { fill: shade(c, lit) }); return; }
        g.circle([0, 0], w * 1.04, { fill: shade(c, -0.36) }).circle([-w * 0.1, 0], w * 0.76, { fill: shade(c, lit) });
        if (opened > 0.3) g.poly(range(10, (k) => polar(w * (k % 2 ? 0.34 : 0.92), (k / 10) * TAU)), { fill: shade(look.petal, 0.3), stroke: mix(look.petal, look.soil, 0.55), width: 0.7 }).circle([0, 0], w * 0.24, { fill: look.soil }); else g.circle(turn([-w * 0.24, -w * 0.24], -a), w * 0.24, { fill: shade(c, 0.36), alpha: 0.8 });
      });
    }
  });
  return { disc: D, spot, cell: D * Math.sqrt(Math.PI / count) };
}
// A seed still packed in the flower, seen end on: the same coat and stripes as seed(). Eight of them are worked out once, one unit in half length.
const TOP = through([[-1.02, 0], [-0.52, -0.66], [0.32, -0.78], [1, -0.24], [1, 0.24], [0.32, 0.78], [-0.52, 0.66]], 4, true), topWide = (x) => { let y = 0; for (let i = 0; i < TOP.length; i++) { const [a, b] = [TOP[i], TOP[(i + 1) % TOP.length]]; if (a[1] <= 0 && (a[0] <= x) !== (b[0] <= x)) y = Math.max(y, -lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))); } return y; };
const TOPS = range(8, (n) => [-0.72, -0.44, -0.14, 0.18, 0.5].map((v0, j) => { const v = v0 + 0.07 * spread(n * 7 + j, 8), t = 0.06 + 0.055 * hash(n * 5 + j, 9), x0 = -0.86 + 0.14 * hash(n + j * 3, 10), x1 = 0.9 - 0.12 * hash(n + j * 5, 11), side = (s) => range(8, (k) => { const u = k / 7, x = lerp(x0, x1, u); return [x, (v + s * t * Math.sin(Math.PI * clamp(u * 0.94 + 0.03)) ** 0.7) * topWide(x) * 0.96]; }); return [...side(-1), ...side(1).reverse()]; })), few = (r, list) => list.map((i) => r[i]), TOP_FEW = few(TOP, range(14, (i) => i * 2)), TOPS_FEW = TOPS.map((t) => [0, 2, 4].map((j) => few(t[j], [0, 2, 5, 7, 8, 10, 13, 15])));
// Hundreds of these are on the page at once: no strokes and no transforms, which is what makes them quick.
function seedTop(g, look, p, a, w, i, coats, pales) {
  const c = Math.cos(a), s = Math.sin(a), put = (r, z) => r.map(([x, y]) => [p[0] + (x * c - y * s) * z, p[1] + (x * s + y * c) * z]), px = g.px, small = w < 9 * px, body = small ? TOP_FEW : TOP;
  g.poly(put(body, w + px), { fill: look.edge }).poly(put(body, w), { fill: coats[Math.floor(hash(i, 6) * 5)] }); if (w < 3 * px) return;
  g.poly((small ? TOPS_FEW : TOPS)[Math.floor(hash(i, 7) * 8)].map((r) => put(r, w)), { fill: pales[Math.floor(hash(i, 8) * 5)] });
  if (w > 17 * px) g.poly(through(range(6, (k) => add(add(p, LIT, w * 0.42), polar(w * 0.2, (k / 6) * TAU))), 3, true), { fill: shade(look.root, 0.8), alpha: 0.2 * smooth((w / px - 17) / 8) });
}

// ---- 7. Light and movement
/** Shafts of sunlight. from: where they come in. to: where they fade out. wide: across the whole bundle. t: seconds, for a slow drift. */
export function sunlight(g, look, { from, to, wide = 400, strength = 0.5, shafts = 6, t = 0 } = {}) {
  if (strength <= 0.01) return g; const L = dist(from, to), c = mix(look.petal, look.ink, 0.35), a = strength * 0.34;
  // each shaft is one round pool of light pulled out long, so it has no edge anywhere
  const pool = (x, y, rx, ry, k) => g.with({ at: [x, y], scale: [1, ry / rx] }, () => g.circle([0, 0], rx, { fill: g.radial([0, 0], rx, [[0, alpha(c, a * k)], [0.3, alpha(c, a * k * 0.66)], [0.62, alpha(c, a * k * 0.24)], [1, alpha(c, 0)]]) }));
  return g.with({ at: from, rot: Math.atan2(to[1] - from[1], to[0] - from[0]), blend: "screen" }, () => {
    pool(L * 0.2, 0, L * 0.86, wide * 0.95, 0.62);
    for (let i = 0; i < shafts; i++) { const y = lerp(-0.5, 0.5, (i + 0.5) / shafts) * wide + wide * 0.03 * Math.sin(t * 0.35 + i * 2.1); pool(L * (0.3 + 0.1 * spread(i, 10)), y, L * (0.62 + 0.2 * hash(i, 13)), (wide / shafts) * (0.26 + 0.42 * hash(i, 11)), (0.45 + 0.5 * hash(i, 12)) * (0.88 + 0.12 * Math.sin(t * 0.5 + i * 1.7))); }
  });
}
/** Small beads moving along a path of page points, without a jump when the loop comes round. t: seconds. speed: units a second. gap: units between beads.
 *  size: radius in units. reach: 0 to 1, how much of the path is running. taper: fades them at the ends. back: true runs the other way.
 *  space: a space w. Then pts are points in it, along a stem, and leaves in front hide the beads. Call it before w.done(). */
export function flow(g, look, pts, { t = 0, speed = 120, gap = 60, size = 5, color = look.water, reach = 1, alpha: A = 1, taper = 0.08, back = false, space: w } = {}) {
  const line = w ? pts.map(w.p) : pts, L = length(line); if (L < 1 || A <= 0) return g; const n = Math.max(1, Math.round(L / gap)), step = L / n;
  for (let i = 0; i < n; i++) { let u = mod(i * step + t * speed, L) / L; if (u > reach) continue; const a = A * smooth(Math.min(u, reach - u + 0.001) / taper), { p, i: j } = along(line, back ? 1 - u : u), bead = () => g.circle(p, size, { fill: color, stroke: look.edge, width: 0.8, alpha: a }).circle(add(p, LIT, size * 0.36), size * 0.3, { fill: shade(color, 0.7), alpha: a * 0.9 });
    if (!w) bead(); else { const k = dist(line[j - 1], p) / (dist(line[j - 1], line[j]) || 1); w.paint(pts[j].map((v, q) => lerp(pts[j - 1][q], v, k)), bead, { nudge: -Math.max(120, size * 2) }); }
  }
  return g;
}
/** For a deep zoom. Between two poses the camera slides in a straight line, so when it also zooms a hundred times it would pass over empty page.
 *  dive(study, env) returns the [x, y] to move the whole drawing by so that it zooms straight at its target instead, and { view } to cull with.
 *  const go = dive(study, env); g.with({ at: go.by }, () => { env.view = go.view; ... }). It is [0, 0] at every pose, so frames mean what they say. */
export function dive(study, env) {
  const list = poses(study), n = list.length - 1, none = { by: [0, 0], view: env.view }; if (env.thumb || env.pos == null || n < 1) return none;
  const i = clamp(Math.floor(env.pos), 0, n - 1), f = clamp(env.pos - i), { w, h, tall, view: V } = env, m = clamp(w * 0.034, 20, 52); if (f <= 0 || f >= 1) return none;
  const fit = (p) => { const [x, y, fw, fh] = tall ? p.tall : p.frame, q = study.flow && p.kind === "beat" ? { ...p, kind: "stop" } : p, S = room(q, w, h, m, tall), k = Math.min(S[2] / fw, S[3] / fh); return { k, x: x + fw / 2 + (w / 2 - (S[0] + S[2] / 2)) / k, y: y + fh / 2 + (h / 2 - (S[1] + S[3] / 2)) / k }; };
  const a = fit(list[i]), b = fit(list[i + 1]), u = study.flow ? smooth(f) * 0.5 + f * 0.5 : smooth(clamp((f - 0.16) / 0.68)), k = Math.exp(lerp(Math.log(a.k), Math.log(b.k), u)), big = clamp((Math.abs(Math.log(b.k / a.k)) - 0.5) / 0.8);
  if (!big) return none; const v = lerp(u, (1 / k - 1 / a.k) / (1 / b.k - 1 / a.k), big), by = [(b.x - a.x) * (u - v), (b.y - a.y) * (u - v)];
  return { by, view: [V[0] - by[0], V[1] - by[1], V[2] - by[0], V[3] - by[1]] };
}
