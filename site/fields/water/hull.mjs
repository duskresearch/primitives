// One lump of steel, first as a block and then as a hull, beside a block of sea cut open. The amount of steel never changes: the block is C on
// every side, and the hull's walls are as thin as that same steel makes them. Everything is counted in blocks of water of the block's own size.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, part, phase, range, smooth, solve, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bubbles, wave } from "./parts.mjs";

const HULL = [[-150, -75], [65, -75], [150, 0], [65, 75], [-150, 75]], BLOCK = [[-28.1, -28.1], [28.1, -28.1], [28.1, 0], [28.1, 28.1], [-28.1, 28.1]];
const C = 56.2, STEEL = C ** 3, HEAVY = 7.85, SIDE = 80, D = 200, LX = 225, Y0 = -84, Y1 = 170, CREW = 6;
const areaOf = (q) => Math.abs(q.reduce((a, p, i) => { const b = q[(i + 1) % q.length]; return a + p[0] * b[1] - b[0] * p[1]; }, 0)) / 2, roundOf = (q) => q.reduce((a, p, i) => { const b = q[(i + 1) % q.length]; return a + Math.hypot(b[0] - p[0], b[1] - p[1]); }, 0);
const AREA = areaOf(HULL), DRAFT = (HEAVY * STEEL) / AREA, DEEPER = STEEL / AREA; // how deep the empty hull sits, and how much deeper each crate pushes it
const SITES = (tall) => [[0, 0], tall ? [262, -425] : [-235, -318], [-60, 10], [-900, -300], [0, 0]], PILED = (tall) => (tall ? [120, -440] : [-360, -350]);
const BARE = { look: { ink: "#000", edge: "#000" } }, view = (s, g, tall) => space(g ?? BARE, { yaw: s.yaw + (tall ? s.turn : 0), pitch: s.pitch });
/** A frame of w by h around a place in space, seen from yaw and pitch. */
const F = (yaw, pitch, p, w, h) => { const [x, y] = view({ yaw, pitch }).p(p); return [x - w / 2, y - h / 2, w, h]; };
const A0 = [-32, 24], A1 = [-34, 20], A3 = [-18, 60], A4 = [-40, 34], A6 = [-58, 17], A8 = [-22, 13];
const pose = ([yaw, pitch]) => ({ yaw, pitch }), T = (a, p, w, down = 0) => { const q = F(...a, p, w, w * 1.45); q[1] += down; return q; }; // T: a frame for a phone held upright

export default {
  ask: "A block of steel sinks. Why does a ship made of steel float?",
  live: true, still: 2,
  opening: { ...pose(A0), site: 0, make: 1, weld: 1, load: 0, one: 0, more: 0, extra: 0, cut: LX, turn: 0, dip: 0, rim: SIDE, air: 0 },
  frame: F(...A0, [0, 43, -70], 560, 420), tall: T(A0, [0, 0, 0], 345, 25),
  title: { set: { load: 1 }, frame: F(...A0, [0, 43, -68], 520, 400), tall: T(A0, [0, 0, 0], 345, 25), room: [0.33, 0.06, 1.0, 0.97], at: "bl" },
  beats: [
    { say: "Press all the steel in this ship into one block. It is no bigger than a crate, and it weighs as much as almost eight blocks of water.", at: "l", set: { ...pose(A1), site: 1, make: 0, one: 1, more: 1 }, frame: F(...A1, [-288, -330, -128], 290, 216), tall: T(A1, [180, -432, -110], 270) },
    { say: "In the sea the block pushes aside only one block of water. That is not nearly enough to hold it up, so it sinks.", at: "bl", set: { site: 2, make: 0, one: 1 }, frame: F(...A0, [-110, -80, -90], 830, 400), tall: T(A0, [0, 0, 0], 425, 88) },
    { say: "Now lift it out and roll it flat. Not a crumb of steel is added or lost.", at: "r", set: { ...pose(A3), site: 3, make: 0.35, turn: -55 }, frame: F(...A3, [-900, -300, -200], 580, 440), tall: T([-73, 60], [-885, -300, -200], 440), room: [0.02, 0.08, 0.67, 0.96] },
    { say: "Fold up the sides and weld the corners. The same steel is now a thin wall around a lot of air.", at: "l", set: { ...pose(A4), site: 3, make: 1, weld: 0.72, turn: -22 }, frame: F(...A4, [-885, -310, -160], 330, 290), tall: T([-62, 34], [-890, -300, -175], 288) },
    { say: "The same steel now pushes aside eight times the water, and floats.", at: "bl", size: "l", set: { site: 4, one: 1, more: 1 }, frame: F(...A0, [-110, -80, -90], 830, 400), tall: T(A0, [0, 0, 0], 425, 88) },
    { say: "That water weighs as much as the ship, so the ship sinks no deeper. Cut it in two. The steel is a thin skin, and nearly all of the hole in the water is air.", at: "r", set: { ...pose(A6), site: 4, one: 1, more: 1, cut: 20, air: 1 }, frame: F(...A6, [20, -12, -30], 318, 232), tall: T(A6, [20, 0, -60], 215) },
    { say: "Load a crate, and the ship sinks in until it has pushed aside one more block of water. Six crates, six more blocks.", at: "bl", set: { yaw: -27, pitch: 30, site: 4, one: 1, more: 1, extra: 1, load: 1 }, frame: F(-27, 30, [-120, -80, -80], 830, 450), tall: T([-27, 30], [0, 0, 0], 425, 112) },
    { say: "Let the water in and the air gets out. The steel pushes aside only its own size again, and it sinks like the block. Without the air, its hole in the sea is too small to hold it up.", at: "bl", set: { ...pose(A8), site: 4, dip: 1, one: 1 }, frame: F(...A8, [0, 20, -93], 440, 304), tall: T(A8, [0, 20, -100], 356) },
  ],
  play: { say: "Pull the edge of the hull up or down. It is the same steel every time, so tall walls are thin walls. Find the lowest edge that still keeps the sea out.", at: "bl", set: { ...pose(A0), site: 4, dip: 0, one: 1, more: 1, rim: 62 }, frame: F(...A0, [-110, -80, -75], 830, 440), tall: T(A0, [0, 0, 0], 425, 75) },
  handles: [{ key: "rim", min: 3, max: 112, label: "Height of the hull's walls", from: 9, value: (s) => (s.rim < DRAFT + 1 ? "The walls are too low, so the sea comes in and the steel sinks" : `The hull floats, and the sea reaches ${Math.round((100 * DRAFT) / s.rim)} percent of the way up its walls`), at: (s, env) => { const o = steelAt(s, env?.tall); return view(s, null, env?.tall).p([-40, -75, o.at[2] + o.h]); } }],
  strip: [1, 4, 5, 6],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, w = view(s, g, env.tall), S = steelAt(s, env.tall), [X, Y, Z] = S.at, V = env.view, x1 = s.cut, over = Math.abs(X) < 200 && Math.abs(Y - 43) < 125, top = Z + (S.h > 0.5 ? S.h : S.t);
    const seaOn = V[2] > Math.min(w.p([-LX, Y1, 0])[0], w.p([-LX, Y0, 0])[0]) - 60, crates = () => load(g, w, look, S, s.load), extra = { weld: s.weld, t, mark: phase(s.make, 0.75, 1) * (s.rim === SIDE ? 1 : clamp(1 - Math.abs(s.rim - SIDE) / 8)) };
    const flood = () => { const deep = -DRAFT - (Z + S.t); if (deep > 0 && S.dip > 0) g.poly(S.poly.map(([x, y]) => w.p([X + x, Y + y, -DRAFT])), { fill: mix(look.water, look.deep, 0.3), stroke: look.foam, width: 1.2, alpha: clamp(deep / 6) * clamp(S.dip / 0.08) }); };
    if (seaOn) {
      const cast = [[-LX, Y0], [x1, Y0], [x1, Y1]].map(([x, y]) => w.p([x, y, -D])), far = [[x1 + 80, Y1 - 16], [x1 + 80, Y0 - 22], [-LX + 80, Y0 - 22]].map(([x, y]) => w.p([x, y, -D]));
      g.poly([...cast, ...far], { fill: look.edge, alpha: 0.35 });
      sea(g, w, look, x1, t, 0);
      if (over && Z < 0) steel(g, w, look, S, { ...extra, inside: crates });
      if (S.dip > 0.02 || (s.site > 1.2 && s.site < 2.8)) { const c = w.p([X, Y - 20, Math.min(-10, top)]), q = w.p([X, Y - 20, 0]), r = S.h > 1 ? 90 : 20; bubbles(g, look, [c[0] - r, q[1] + 8, c[0] + r, c[1]], { n: S.h > 1 ? 26 : 9, t: t * 2.2, r: 3, alpha: 0.9 * clamp(-top / 40) }); }
      sea(g, w, look, x1, t, 1);
      if (over && Z < 0 && top > 0) { g.with({ alpha: clamp(top / 5) }, () => { steel(g, w, look, S, { ...extra, zmin: -Z, dry: true, inside: () => { flood(); crates(); } }); lap(g, w, look, S, t); }); if (S.open >= 0) section(g, w, look, S); }
      if (s.air > 0) g.label("air", w.p([x1, 4, 6]), { size: 46, color: look.ink, serif: true, italic: true, alpha: smooth(s.air) });
    }
    tally(g, w, look, s, S.dip, PILED(env.tall));
    if (!over || Z >= 0) { if (Z < -D + 120) ground(g, w, look, S); steel(g, w, look, S, { ...extra, inside: crates }); }
  },
  notes: {
    answer: "A block of steel pushes aside only its own size in water, about an eighth of its weight, so it sinks. Shaped into a hull, the same steel makes a far bigger hole in the water, filled mostly with air. The hull settles until the water it pushes aside weighs as much as the ship. Then it floats.",
    meet: [
      ["The mark on the side", "Cargo ships carry a painted circle with a line through it. In summer seas, the ship may be loaded until the water reaches the line, and no deeper. Other lines beside it show the limits for winter and for fresh water."],
      ["Concrete canoes", "Engineering students race canoes made of concrete. A thin shell around enough air floats, whatever the shell is made of."],
      ["Submarines", "A submarine sinks by letting sea water into its tanks. To come up, it blows the water out again with air."],
      ["The kitchen sink", "Set a steel bowl on the water and it floats. Press its edge under, and it fills and goes straight to the bottom."],
    ],
    number: ["8 ×", "Steel weighs almost eight times as much as the same size of water. So a hull has to push aside eight times the size of its steel."],
    wrong: ["Ships float because there is so much water under them.", "The depth below makes no difference. A ship floats as soon as the water is deep enough to cover the part of its hull below the waterline."],
    about: { name: "Hull (watercraft)", wiki: "https://en.wikipedia.org/wiki/Hull_(watercraft)" }, see: ["water/buoyancy", "water/stability"],
  },
};

// ---- the steel
const aboard = (load, j) => smooth(part(load, 0.6 + j * 0.05, 0.75 + j * 0.05));
/** The steel as it is now: its base, its walls, how thick it is, how far the walls are folded, and where it is. Its volume is always STEEL. */
function steelAt(s, tall) {
  const S = SITES(tall), flat = lerp(C, STEEL / AREA, smooth(part(s.make, 0.07, 0.27))), at0 = (r) => BLOCK.map((p, i) => [lerp(p[0], HULL[i][0], r), lerp(p[1], HULL[i][1], r)]), roll = flat > C - 0.01 ? 0 : solve((r) => areaOf(at0(r)) - STEEL / flat, 0, 1), grow = smooth(part(s.make, 0.22, 0.35)), base = at0(roll), h = s.rim * grow, phi = (Math.PI / 2) * smooth(part(s.make, 0.35, 0.62)), t = STEEL / (areaOf(base) + roundOf(base) * h);
  const k = Math.min(3, Math.floor(s.site)), f = s.site - k, u = smooth(part(f, 0.2, 0.8)), sunk = Math.max(smooth(part(s.dip, 0.38, 1)), smooth(clamp((DRAFT + 1 - s.rim) / 7))), low = DRAFT + DEEPER * range(CREW, (j) => aboard(s.load, j)).reduce((a, b) => a + b, 0);
  const z = (i) => (i === 0 || i === 4 ? lerp(-low, -D, sunk) : -D), at = [lerp(S[k][0], S[k + 1][0], u), lerp(S[k][1], S[k + 1][1], u), lerp(z(k), z(k + 1), smooth(f)) + [260, 260, 260, 190][k] * Math.sin(Math.PI * f)];
  let poly = roll > 0.004 ? base : base.filter((_, i) => i !== 2), open = -1; const c = s.cut - at[0]; // the slice through ship and sea
  if (c < 150 && phi > 1.5) { poly = []; base.forEach((a, i) => { const b = base[(i + 1) % 5]; if (a[0] <= c) poly.push(a); if (a[0] <= c !== b[0] <= c) { if (a[0] <= c) open = poly.length; const q = (c - a[0]) / (b[0] - a[0]); poly.push([c, lerp(a[1], b[1], q)]); } }); }
  return { poly, open, h, t, phi, at, dip: sunk };
}
const primer = (look) => mix(look.dye, look.iron, 0.2);
/** Draws the steel. zmin: only what is above this height of the near walls. dry: the inside, as far as the near walls let you see it. */
function steel(g, w, look, S, o = {}) {
  const { poly, open, h, t, phi, at: [X, Y, Z] } = S, { zmin = 0, dry = false, inside, weld = 1, mark = 0 } = o, c = Math.cos(phi), q = Math.sin(phi), R = primer(look), bare = mix(look.iron, look.foam, 0.45), z0 = Math.max(0, zmin);
  const p = ([x, y, z]) => w.p([X + x, Y + y, Z + z]), face = (pts, n, col = R, width = 1.2) => { if (w.faces(n)) g.poly(pts.map(p), { fill: w.tone(n, col, 0.1), stroke: look.edge, width, join: "round" }); return w.faces(n); };
  const edges = poly.map((A, i) => { const B = poly[(i + 1) % poly.length], d = unit(sub(B, A)); return { A, B, d, n: [d[1], -d[0], 0], open: i === open }; }), near = edges.filter((e) => w.faces(e.n)), far = edges.filter((e) => !w.faces(e.n));
  if (h < 0.5) { near.forEach((e) => face([[...e.A, z0], [...e.B, z0], [...e.B, t], [...e.A, t]], e.n)); face(poly.map((a) => [...a, t]), [0, 0, 1]); const m = poly.map(([x, y]) => [x * 0.82, y * 0.82, t]).map(p); return g.line([...m, m[0]], { stroke: shade(R, 0.4), width: 0.9, alpha: 0.5 * clamp((t - 20) / 20) }); }
  const wall = (e) => {
    if (e.open) return; const d = [e.n[0] * c, e.n[1] * c, q], m = [-e.n[0] * q, -e.n[1] * q, c], up = (a, k, i) => [a[0] + d[0] * k + m[0] * t * i, a[1] + d[1] * k + m[1] * t * i, d[2] * k + m[2] * t * i], lo = phi > 1.56 ? z0 : 0, L = Math.hypot(e.B[0] - e.A[0], e.B[1] - e.A[1]), n = Math.round(L / 43);
    const seams = (i) => g.line(range(n - 1, (j) => { const a = [lerp(e.A[0], e.B[0], (j + 1) / n), lerp(e.A[1], e.B[1], (j + 1) / n)]; return [p(up(a, i ? 0 : lo, i)), p(up(a, h, i))]; }), { stroke: look.edge, width: 0.8, alpha: 0.3 });
    face([up(e.A, 0, 0), up(e.A, h, 0), up(e.A, h, 1), up(e.A, 0, 1)], [-e.d[0], -e.d[1], 0], bare); face([up(e.B, 0, 0), up(e.B, h, 0), up(e.B, h, 1), up(e.B, 0, 1)], [e.d[0], e.d[1], 0], bare);
    if (face([up(e.A, 0, 1), up(e.B, 0, 1), up(e.B, h, 1), up(e.A, h, 1)], m)) seams(1);
    if (face([up(e.A, lo, 0), up(e.B, lo, 0), up(e.B, h, 0), up(e.A, h, 0)], [-m[0], -m[1], -m[2]])) { seams(0); if (mark > 0 && e.n[1] < -0.99) marks(g, look, (x, z) => p([x, -75, z]), lo, h, mark, e.B[0]); }
    face([up(e.A, h, 0), up(e.B, h, 0), up(e.B, h, 1), up(e.A, h, 1)], d, bare, 1);
  };
  // the corners: a bead of weld, with the torch still on it. behind: only the ones on the far side, before anything that stands in front of them
  const corners = (behind) => { if (phi > 1.5 && weld > 0) poly.forEach((a, i) => {
    const e = edges[i], b = edges[(i + poly.length - 1) % poly.length], hid = !near.includes(e) && !near.includes(b); if (e.open || b.open || hid !== behind) return;
    const lo = hid ? t : z0, up = Math.max(lo, h * weld), v = p([...a, up]); g.line([p([...a, lo]), v], { stroke: look.edge, thick: 3.6 }).line([p([...a, lo]), v], { stroke: shade(bare, 0.1), thick: 2 }); if (weld >= 1) return;
    const k = Math.sin(Math.PI * weld) ** 0.5; g.line([p([...a, Math.max(lo, up - 26)]), v], { stroke: look.brass, thick: 2.6, alpha: k }).glow(v, 34 * k, look.brass, 0.9 * k).glow(v, 12 * k, look.foam, k);
    for (let j = 0; j < 9; j++) { const u = (hash(j, i) + (o.t ?? 0) * 1.7) % 1, r = -2.4 + 1.7 * hash(j, i + 9); g.dot([v[0] + Math.cos(r) * 46 * u, v[1] + Math.sin(r) * 40 * u + 52 * u * u], 1.8, mix(look.foam, look.brass, u), { alpha: k * (1 - u) }); }
  }); };
  const back = () => { if (face(poly.map((a) => [...a, t]), [0, 0, 1])) g.line([-107, -64, -21, 22, 65].filter((x) => x < Math.max(...poly.map((a) => a[0])) - 4).map((x) => [p([x, -75, t]), p([x, 75, t])]), { stroke: look.edge, width: 0.8, alpha: 0.3 * clamp((40 - t) / 30) }); far.forEach(wall);
    // the names the yard paints on the steel, and the shine the rollers leave
    if (h > 40) for (const [n, i, word, size] of [[4, 0.42, "STERN", 22], [2, 0.5, "BOW", 22]]) { const e = edges[n]; if (poly.length < 5 || open >= 0) continue; const m = [-e.n[0] * q, -e.n[1] * q, c], d = [e.n[0] * c, e.n[1] * c, q], b = [lerp(e.A[0], e.B[0], i), lerp(e.A[1], e.B[1], i)]; if (!w.faces(m)) continue; w.decal([X + b[0] + d[0] * h * 0.58 + m[0] * t, Y + b[1] + d[1] * h * 0.58 + m[1] * t, Z + d[2] * h * 0.58 + m[2] * t], [e.n[1], -e.n[0], 0], d.map((v) => -v), (k) => k.type(word, [0, 0], size, { weight: 700, fill: look.porcelain, anchor: "middle", alpha: 0.85 * clamp((h - 40) / 30), track: 2 })); w.done(); }
    corners(true); inside?.(); };
  if (dry) { const rim = near.flatMap((e) => (e.open ? [[...e.A, h], [...e.A, 0], [...e.B, 0], [...e.B, h]] : [[...e.A, h], [...e.B, h]])).map(p); g.with({ clip: [...rim, [rim.at(-1)[0], rim.at(-1)[1] - 3000], [rim[0][0], rim[0][1] - 3000]] }, back); } else back();
  near.forEach(wall); corners(false);
  if (phi < 1.4 && h > 1) { const all = [poly.map((v) => p([...v, t])), ...edges.map((e) => { const o2 = [e.n[0] * c * h, e.n[1] * c * h, q * h]; return [p([...e.A, t]), p([...e.B, t]), p([e.B[0] + o2[0], e.B[1] + o2[1], t + o2[2]]), p([e.A[0] + o2[0], e.A[1] + o2[1], t + o2[2]])]; })], k = 1 - phi / 1.4, xs = all.flat().map((v) => v[0]), ys = all.flat().map((v) => v[1]); for (const r of all) g.poly(r, { fill: g.linear([Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)], [[0, alpha(look.foam, 0.3 * k)], [0.3, alpha(look.foam, 0.02 * k)], [0.42, alpha(look.foam, 0.2 * k)], [0.55, alpha(look.edge, 0.02 * k)], [1, alpha(look.edge, 0.26 * k)]]) }); }
  return g;
}
/** The shadow of the steel on the ground, from its own corners. */
function ground(g, w, look, { poly, h, t, phi, at: [X, Y, Z] }) {
  const k = Z + D, q = (x, y, z) => w.p([X + x + (z + k) * 0.75 + 3, Y + y - (z + k) * 0.3 - 4, -D]), c = Math.cos(phi) * h, n = Math.sin(phi) * h;
  const parts = [poly.map(([x, y]) => q(x, y, t)), ...poly.map((a, i) => { const b = poly[(i + 1) % poly.length], d = unit(sub(b, a)), m = [d[1] * c, -d[0] * c], z = h > 0.5 ? n : t; return [q(...a, 0), q(...b, 0), q(b[0] + m[0], b[1] + m[1], z), q(a[0] + m[0], a[1] + m[1], z)]; })].map((r) => (r.reduce((s, p, i) => { const b = r[(i + 1) % r.length]; return s + p[0] * b[1] - b[0] * p[1]; }, 0) < 0 ? r.reverse() : r));
  g.poly(parts, { fill: look.edge, alpha: 0.55 * clamp(1 - k / 120) });
}
/** The painted circle with a line through it, and the depth marks, on the side of the hull. The line is where the sea may reach. */
function marks(g, look, p, lo, h, a, end) {
  const z = DRAFT + CREW * DEEPER, c = { stroke: look.porcelain, thick: 2, alpha: a };
  g.with({ clip: [[-150, lo], [end, lo], [end, h], [-150, h]].map(([x, y]) => p(x, y)) }, () => { g.line(range(33, (i) => p(-20 + 9 * Math.cos((i / 32) * TAU), z + 9 * Math.sin((i / 32) * TAU))), c).line([p(-34, z), p(-6, z)], c); g.line(range(8, (i) => [p(52, 8 + i * 9), p(i % 2 ? 57 : 60, 8 + i * 9)]), { ...c, thick: 1.6 }); });
}
/** Where the slice goes through the steel, bright, the way a saw leaves it. */
function section(g, w, look, S) {
  const { poly, open, h, t, at: [X, Y, Z] } = S, [x, a] = poly[open], b = poly[(open + 1) % poly.length][1], p = (y, z) => w.p([X + x, Y + y, Z + z]), q = [p(a, h), p(a, 0), p(b, 0), p(b, h), p(b - t, h), p(b - t, t), p(a + t, t), p(a + t, h)];
  g.poly(q, { fill: look.foam, stroke: look.foam, width: 1.6 });
}
const PILE = [[-95, 31, 0], [-34, 31, 0], [-95, -31, 0], [-34, -31, 0], [-64, 31, 1], [-64, -31, 1]];
function load(g, w, look, S, k) {
  if (k < 0.6) return; const c = [look.timber, look.porcelain, look.brass, look.timber, look.brass, look.porcelain];
  PILE.forEach(([x, y, r], j) => { const u = aboard(k, j); if (u <= 0) return; const z = S.at[2] + S.t + r * C + 640 * (1 - u); w.box({ at: [S.at[0] + x, S.at[1] + y, z], size: [C, C, C], color: c[j], width: 1.3 }); w.done(); const f = [S.at[0] + x, S.at[1] + y - C / 2, z]; g.line([0.14, 0.86].map((v) => [w.p([f[0] - C / 2, f[1], f[2] + C * v]), w.p([f[0] + C / 2, f[1], f[2] + C * v])]), { stroke: look.edge, width: 0.9, alpha: 0.5 }); });
}

// ---- the sea
const swell = (x, y, t) => wave(x * 0.8 + y * 0.5, t, 2.6);
/** A block of sea, cut on every side. stage 0 paints the water behind things, stage 1 the water in front of them. */
function sea(g, w, look, x1, t, stage) {
  const a = stage ? 0.33 : 1, line = (p, q, n = 40) => range(n + 1, (i) => { const x = lerp(p[0], q[0], i / n), y = lerp(p[1], q[1], i / n); return w.p([x, y, swell(x, y, t)]); }), P = [[-LX, Y0], [x1, Y0], [x1, Y1], [-LX, Y1]], low = P.map((p) => w.p([...p, -D]));
  const paint = (i, k) => { const p = w.p([...P[i], 0]), q = w.p([...P[i + 1], 0]), e = unit(sub(q, p)), n = [-e[1], e[0]], d = (low[i][0] - p[0]) * n[0] + (low[i][1] - p[1]) * n[1]; return g.linear(p, [p[0] + n[0] * d, p[1] + n[1] * d], [[0, alpha(shade(look.water, 0.1 + k), a * 0.8)], [0.18, alpha(shade(look.water, k), a)], [0.62, alpha(shade(mix(look.water, look.deep, 0.72), k), a)], [1, alpha(shade(look.deep, k - 0.14), a)]]); };
  const front = line(P[0], P[1]), right = line(P[1], P[2], 24), back = line(P[2], P[3]), left = line(P[3], P[0], 24), up = [...front, ...right, ...back, ...left];
  if (w.faces([0, -1, 0])) g.poly([...front, low[1], low[0]], { fill: paint(0, 0) });
  if (w.faces([1, 0, 0])) g.poly([...right, low[2], low[1]], { fill: paint(1, -0.2) });
  const m = w.p([0, Y1, 0]), n = w.p([0, Y0, 0]); g.poly(up, { fill: g.linear(m, n, [[0, alpha(mix(look.water, look.foam, 0.34), stage ? 0.28 : 1)], [1, alpha(shade(look.water, 0.06), stage ? 0.28 : 1)]]) });
  if (!stage) return g.line([[w.p([-LX, Y1, -D]), low[0]], [w.p([-LX, Y1, -D]), low[2]]], { stroke: look.foam, width: 1, alpha: 0.12 });
  g.with({ clip: up }, () => { for (let i = 0; i < 46; i++) { const x = lerp(-LX, LX, hash(i, 31)), y = lerp(Y0 + 8, Y1 - 8, hash(i, 32)), l = 9 + 24 * hash(i, 33); if (x + l > x1) continue; g.line(range(9, (k) => { const u = x + (k / 8 - 0.5) * 2 * l; return w.p([u, y + 2.4 * Math.sin(k * 0.9 + t * 0.8 + i), swell(u, y, t)]); }), { stroke: look.foam, width: 1.2, alpha: 0.42 }); } });
  g.line([...front, ...right], { stroke: look.foam, thick: 2.4, join: "round" }).line([...back, ...left], { stroke: look.foam, width: 1.2, alpha: 0.7 });
  g.line([low[0], low[1], low[2]], { stroke: look.edge, width: 1.6 }).line([[w.p([...P[0], 0]), low[0]], [w.p([...P[2], 0]), low[2]]], { stroke: look.edge, width: 1.3 }).line([w.p([...P[1], 0]), low[1]], { stroke: look.foam, width: 1.4, alpha: 0.5 });
}
/** Foam where the sea meets the hull. */
function lap(g, w, look, S, t) {
  const { poly, open, at: [X, Y] } = S; poly.forEach((A, i) => { const B = poly[(i + 1) % poly.length], d = unit(sub(B, A)); if (i === open || i === 0 || !w.faces([d[1], -d[0], 0])) return; g.line(range(21, (k) => { const x = X + lerp(A[0], B[0], k / 20), y = Y + lerp(A[1], B[1], k / 20); return w.p([x, y, 0.6 + 0.5 * swell(x, y, t)]); }), { stroke: look.foam, thick: 2.6, alpha: 0.9 }); });
}
/** The water that was pushed aside, in blocks the size of the block of steel, stacked beside the sea. In the sea nothing shows of them. */
function tally(g, w, look, s, sunk, [px, py]) {
  const more = s.more * (1 - sunk), list = range(14, (i) => { const u = i === 0 ? s.one : i < 8 ? part(more, (i - 1) * 0.08, (i - 1) * 0.08 + 0.5) : part(s.extra, 0.3 + (i - 8) * 0.09, 0.3 + (i - 8) * 0.09 + 0.25), k = smooth(part(u, 0.2, 0.82)), layer = i >> 2; return { i, u, x: lerp(-150 + (i % 4) * 40, px - 31 + (i % 2) * 61, k), y: lerp(-30, i % 4 < 2 ? py + 31 : py - 30, k), z: lerp(-64, -D + layer * (C + 2.5), smooth(u)) + 260 * Math.sin(Math.PI * u) }; });
  const total = HEAVY + list.slice(8).reduce((a, b) => a + b.u, 0), A = look.water;
  if (list[0].u > 0.98) { const m = more > 0.9 ? 62 : 31, r = [[px - 60, py - 60 + (62 - m) * 1.9], [px - 60 + m * 2, py - 60 + (62 - m) * 1.9], [px - 60 + m * 2, py + 60]].map(([x, y]) => w.p([x, y, -D])), f = [[px - 60 + m * 2 + 42, py + 44], [px - 60 + m * 2 + 42, py - 78 + (62 - m) * 1.9], [px - 18, py - 78 + (62 - m) * 1.9]].map(([x, y]) => w.p([x, y, -D])); g.poly([...r, ...f], { fill: look.edge, alpha: 0.4 }); }
  list.filter((b) => b.u > 0.001).forEach(({ i, x, y, z, u }) => {
    const h = C * clamp(total - i), lo = u < 0.5 ? Math.max(z, 0) : z, r = C / 2, hi = z + h; if (hi <= lo + 0.2) return; const p = (dx, dy, dz) => w.p([x + dx * r, y + dy * r, dz]), line = { stroke: mix(A, look.foam, 0.75), width: 1.5, join: "round" };
    g.poly([p(-1, -1, lo), p(1, -1, lo), p(1, -1, hi), p(-1, -1, hi)], { fill: g.linear(p(-1, -1, hi), p(1, -1, lo), [[0, mix(A, look.foam, 0.2)], [0.5, A], [1, mix(A, look.deep, 0.6)]]), ...line });
    g.poly([p(1, -1, lo), p(1, 1, lo), p(1, 1, hi), p(1, -1, hi)], { fill: g.linear(p(1, -1, hi), p(1, 1, lo), [[0, mix(A, look.deep, 0.5)], [1, mix(A, look.deep, 0.95)]]), ...line });
    g.poly([p(-1, -1, hi), p(1, -1, hi), p(1, 1, hi), p(-1, 1, hi)], { fill: mix(A, look.foam, 0.52), ...line });
    if (hi - lo > 24) g.line([p(-0.76, -1, hi - 9), p(-0.76, -1, lo + 14)], { stroke: look.foam, thick: 3.4, alpha: 0.6 });
  });
}
