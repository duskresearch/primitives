import { add, clamp, hash, lerp, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R, SUN, choose, point, trail3 } from "./parts.mjs";

// Hexagonal towers, one for each number, and every height is the number itself: U units of height for each 1.
// Row n stands n steps away from the reader. Turned around and seen from above, it is the triangle in the books.
const S = 40, ROW = S * 0.866, U = 8, FLAT = 5, MID = 4.2, SIDE = S / Math.sqrt(3);
const HEX = (r) => range(6, (i) => polar(r, rad(30 + 60 * i))), TOP = HEX(SIDE - 0.9), LIP = HEX(SIDE - 3.4);
const place = (n, k) => [(k - n / 2) * S, (n - MID) * ROW];
/** Is the number k places along row n a multiple of the prime p? Compare their digits in base p (Lucas). For p = 2 this is the same as asking whether it is even. */
const multiple = (n, k, p) => { while (k > 0) { if (k % p > n % p) return true; n = Math.floor(n / p); k = Math.floor(k / p); } return false; };
/** Outer right edge of the finished triangle, r rows down: where the ball rolls. */
const EDGE = 25, edge = (r) => [-(r / 2) * S - EDGE * 0.9, (r - MID) * ROW - EDGE * 0.45, R];
/** Where the drawing sits: on the last screen a few rows are held close and many are held farther off, with the top tile always in one place. Turning around, the towers swing wide of the words, and while they climb they stay clear of the top. */
const TIP = -168, close = (s) => lerp(1, (32 / s.rows) ** 0.7, s.zoom);
const hold = (s, env) => {
  const z = close(s), swing = env.tall ? 0 : Math.sin(Math.PI * clamp((s.yaw - 16) / 164)), low = env.h < 480 && !env.tall && !env.thumb; // a phone held sideways has little height, so the tallest drawings shrink toward their feet
  const a = low ? 0.14 * s.perch : 0, b = low ? 0.07 * Math.max(s.zoom, part(s.rows, 16, 32)) : 0, k = 1 - a - b, y = TIP * (1 - z) - 34 * swing + 40 * s.tall * (1 - s.perch) * Math.sin(Math.PI * part(s.rows, 4.47, 8) ** 2);
  return { at: [62 * swing * k + 14 * a, y * k + 92 * a + 950 * b], scale: z * k };
};

export default {
  ask: "How can plain adding draw triangles inside triangles?",
  opening: { yaw: 16, pitch: 33, tall: 1, rows: 8, share: 0, dye: 0, perch: 1, line: 1, pairs: 0, zoom: 0, m3: 0, m5: 0 },
  frame: [-190, -330, 400, 460], tall: [-185, -330, 370, 470],
  thumb: 0, strip: [2, 4, 6, 9],
  title: { set: { dye: 1, line: 0 }, room: [0.31, 0.03, 0.99, 0.985], frame: [-172, -338, 372, 430], tall: [-182, -332, 372, 440], tallRoom: [0.02, 0.09, 1, 0.82] },
  beats: [
    { say: "Start with one block. Then build rows of towers behind it.", at: "l", set: { rows: 3, perch: 0 }, frame: [-88, 2, 176, 112], tall: [-88, -44, 176, 178] },
    { say: "Each new tower is as tall as the two in front of it, stacked. A three and a three make a six.", at: "l", set: { rows: 4.47, share: 1, perch: 0 }, frame: [-92, -80, 164, 138], tall: [-84, -110, 166, 210] },
    { say: "That is the only rule. A tower at the end has one in front of it, and nothing to add. So the ends stay at 1 while the middle climbs.", at: "r", set: { perch: 0 }, frame: [-180, -318, 380, 424], tall: [-182, -330, 366, 450], tallRoom: [0.02, 0.08, 1, 0.86] },
    { say: "Turn it around and look straight down. This is Pascal's triangle, and each number is the sum of the two above it.", at: "l", set: { yaw: 180, pitch: 84, tall: 0, perch: 0 }, frame: [-180, -170, 360, 300], tall: [-178, -330, 356, 484], tallRoom: [0.04, 0.08, 0.96, 0.85] },
    { say: "Paint every odd number dark, and a triangle opens in the middle.", size: "l", at: "tl", room: [0.36, 0.07, 0.965, 0.965], tallRoom: [0.04, 0.1, 0.96, 0.95], set: { yaw: 180, pitch: 84, tall: 0, perch: 0, dye: 1 } },
    { say: "Sort an odd number into pairs and one is left over. Add two odd numbers and their leftovers pair up, so the sum is even. Two alike always make light. Two different make dark.", at: "r", set: { yaw: 180, pitch: 84, tall: 0, perch: 0, dye: 1, pairs: 1 }, frame: [-18, -62, 184, 146], tall: [0, -140, 182, 280], tallRoom: [0, 0, 1, 0.84] },
    { say: "The row that starts 1, 7 is dark from end to end. Every pair in it is alike, so the row below is all light, except at its two ends.", at: "bl", set: { yaw: 180, pitch: 84, tall: 0, perch: 0, dye: 1, rows: 9 }, frame: [-205, 14, 410, 150], tall: [-195, -300, 390, 480], tallRoom: [0.03, 0.08, 0.97, 0.85] },
    { say: "Light beside light makes light. Seven light tiles in a row make six pairs, so there are six light tiles below them, then five, and so on down to a point.", at: "l", set: { yaw: 180, pitch: 84, tall: 0, perch: 0, dye: 1, rows: 16 }, frame: [-335, -186, 680, 600], tall: [-342, -500, 684, 920], tallRoom: [0.03, 0.08, 0.97, 0.85] },
    { say: "The dark tile at each end has nothing dark beside it, like the very first tile. Each one starts the triangle again, until the two copies meet in a dark row. Then it all repeats, twice as large.", at: "l", room: [0.36, 0.1, 0.965, 0.965], set: { yaw: 180, pitch: 84, tall: 0, perch: 0, dye: 1, rows: 32 }, frame: [-660, -176, 1330, 1126], tall: [-665, -820, 1330, 1790], tallRoom: [0.03, 0.08, 0.97, 0.83] },
  ],
  play: { say: "Pull the ball down until the big light triangle closes to a point. Then leave the multiples of 3 or 5 light instead, and find the rows that are dark from end to end.", at: "l", room: [0.36, 0.115, 0.965, 0.885], set: { yaw: 180, pitch: 84, tall: 0, perch: 0, dye: 1, rows: 27, zoom: 1 }, frame: [-650, -176, 1300, 1126], tall: [-665, -960, 1330, 1900], tallRoom: [0.03, 0.08, 0.97, 0.74] },
  handles: [{ key: "rows", min: 4, max: 32, label: "Rows", value: (s) => tally(s), from: 10, keeps: true, at: (s, env) => grip(s, env), drag: (p, s, env) => { let a = 4, b = 32; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; grip({ ...s, rows: m }, env)[1] < p[1] ? (a = m) : (b = m); } return a; } }],
  choices: true, buttons: [
    { name: "two", label: "Evens", from: 10, lasts: 1, set: { m3: 0, m5: 0 } },
    { name: "three", label: "Threes", from: 10, lasts: 1, set: { m3: 1, m5: 0 } },
    { name: "five", label: "Fives", from: 10, lasts: 1, set: { m3: 0, m5: 1 } },
  ],
  draw(g, s, env) {
    const { look } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), q = ballAt(s), h = hold(s, env), laid = smooth(part(s.line, 0.4, 1)), A = edge(0), B = edge(s.rows - 1); // the line is laid out along the edge to meet the ball
    g.with(h, () => {
      s.tall > 0.002 ? towers(g, w, look, s) : floor(g, w, look, s, env.view.map((v, i) => (v - h.at[i % 2]) / h.scale));
      if (laid > 0.01) trail3(w, look, [A, A.map((v, i) => lerp(v, B[i], laid))], { layer: 5, step: 99, thick: 4 });
      point(w, look, q, { layer: 6, floor: s.perch > 0.98 ? q[2] - R : 0 });
      w.done();
    });
  },
  notes: {
    answer: "Each number is the sum of the two above it. Two even numbers, or two odd ones, always add up to an even number. So once a whole row is odd, the next is all even between its ends. That run of evens shrinks by one each row into a triangle, and the odd tile at each end starts the pattern over.",
    meet: [
      ["Choosing a team", "The numbers count choices. From five friends there are 10 ways to pick two, and 10 is in the row that begins 1, 5."],
      ["Tossing coins", "Toss four coins. There are 16 results: 1 with no heads, 4 with one, 6 with two, 4 with three and 1 with all four. That is a row of the triangle."],
      ["Long before Pascal", "Yang Hui drew it in China in 1261, about four hundred years before Blaise Pascal wrote about it in France."],
      ["Powers of 11", "The first rows, read as whole numbers, are 1, 11, 121, 1331 and 14641. Each is 11 times the one before."],
    ],
    number: ["2×", "Add up any row and you get twice the row before it, because every number is used two times in the row below."],
    about: { name: "Pascal's triangle", wiki: "https://en.wikipedia.org/wiki/Pascal%27s_triangle" }, see: ["mathematics/galton-board", "computing/parity-bit"],
  },
};

/** What the triangle holds now, in one sentence. */
const tally = (s) => { const n = Math.round(s.rows), p = s.m5 > 0.5 ? 5 : s.m3 > 0.5 ? 3 : 2, all = (n * (n + 1)) / 2, d = range(n, (r) => range(r + 1, (k) => +!multiple(r, k, p))).flat().reduce((a, b) => a + b, 0), full = range(n, (k) => k).every((k) => !multiple(n - 1, k, p)); return `${n} rows, with ${d} of ${all} tiles dark${full ? " and the last row dark from end to end" : ""}`; };
const grip = (s, env) => { const q = space(env.g ?? { look: env.look }, { yaw: s.yaw, pitch: s.pitch }).p(ballAt(s)), h = hold(s, env); return [h.at[0] + q[0] * h.scale, h.at[1] + q[1] * h.scale]; };
/** The ball sits on the tallest tower, or rolls down the outer edge as rows are added. */
function ballAt(s) {
  const e = edge(s.rows - 1), n = Math.min(7, Math.max(0, Math.ceil(s.rows) - 1)), k = Math.floor(n / 2), t = [...add(place(n, k), [0, 15]), heightOf(s, choose(n, k)) + R];
  if (s.perch >= 1) return t; const u = smooth(s.perch);
  return [lerp(e[0], t[0], u), lerp(e[1], t[1], u), lerp(e[2], t[2], u) + 90 * Math.sin(Math.PI * u)];
}
const heightOf = (s, c) => lerp(FLAT, c * U, s.tall);
/** How dark a tile is, 0 to 1. The paint runs down from the top. */
const dark = (s, n, k) => (s.dye <= 0 ? 0 : smooth(part(s.dye, Math.min(n / 9, 1) * 0.55, Math.min(n / 9, 1) * 0.55 + 0.45)) * clamp((1 - s.m3 - s.m5) * !multiple(n, k, 2) + s.m3 * !multiple(n, k, 3) + s.m5 * !multiple(n, k, 5)));
const paint = (look, d, i) => { const c = mix(look.plaster, look.indigo, d); return shade(c, Math.round((hash(i, 5) - 0.5) * 4) * 0.022); };

// ---- Standing up: every tower is painted whole, the farthest first
function towers(g, w, look, s) {
  const list = [], N = Math.ceil(s.rows - 1e-6), whole = Math.floor(s.rows + 1e-6), f = s.rows - whole, right = [w.p([1, 0, 0])[0] - w.p([0, 0, 0])[0], 0], yaw = rad(s.yaw), page = [Math.cos(yaw), -Math.sin(yaw)];
  const A = mix(look.plaster, look.rose, s.share), B = mix(look.plaster, look.indigo, s.share * 0.92);
  const three = (n, k) => n === 3 && s.share > 0 && (k === 1 || k === 2), skin = (n, k) => (three(n, k) ? (k === 1 ? A : B) : paint(look, dark(s, n, k), n * 20 + k)), tone = (n, k) => (three(n, k) ? (k === 2 ? s.share : 0) : dark(s, n, k)); // the color of a tower, and how dark it is
  for (let n = 0; n < Math.min(N, 9); n++) for (let k = 0; k <= n; k++) {
    const [x, y] = place(n, k), c = choose(n, k), a = k ? choose(n - 1, k - 1) : 0, b = k < n ? choose(n - 1, k) : 0, base = skin(n, k), h = heightOf(s, c), cut = c ? (a / c) * h : 0;
    const both = n === 4 && k === 2 && s.share > 0; // the six that the two threes make
    if (n < whole) list.push({ x, y, z: 0, c, h, bands: both ? [[0, cut, A], [cut, h, B]] : [[0, h, base]], top: both ? B : base, d: both ? s.share : tone(n, k) });
    else for (const [from, val, z1, q, late] of [[k - 1, a, 0, both ? A : base, 0], [k, b, a * U * s.tall, both ? B : base, 0.1]]) if (val) { // a copy of each tower in front, on its way over
      const u = part(n === 4 ? (both ? part(f, 0, 0.6) : part(f, 0.5, 1)) : f, late, 0.9 + late), [x0, y0] = place(n - 1, from), hop = smooth(part(u, 0.18, 0.82)), up = smooth(part(u, 0, 0.36)), down = smooth(part(u, 0.62, 1)), high = lerp(FLAT, val * U, s.tall);
      const six = n === 5 && from === 2 && s.share > 0, coat = mix(six ? B : skin(n - 1, from), q, hop), sock = six ? mix(A, q, hop) : coat; // it leaves in the color of the tower it was copied from
      if (u > 0) list.push({ x: lerp(x0, x, hop), y: lerp(y0, y, hop), z: lerp(lerp(0, high + 14, up), z1, down) + (z1 ? 10 * up * (1 - down) : 0), c: val, h: high, bands: six ? [[0, high / 2, sock], [high / 2, high, coat]] : [[0, high, coat]], top: coat, d: lerp(six ? s.share : tone(n - 1, from), both ? (q === B ? s.share : 0) : tone(n, k), hop), fly: true });
    }
  }
  // shadows, all in one shape so they never double up
  const rings = [], ccw = (r) => { let q = 0; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; q += a[0] * b[1] - b[0] * a[1]; }); return q > 0 ? r : [...r].reverse(); };
  for (const t of list) { const lo = SUN * t.z, hi = SUN * (t.z + t.h), at = (e) => TOP.map(([a, b]) => [t.x + a + page[0] * e, t.y + b + page[1] * e]), P = at(lo), Q = at(hi); for (const r of [P, Q, ...P.map((p, i) => [p, P[(i + 1) % 6], Q[(i + 1) % 6], Q[i]])]) rings.push(ccw(r.map((q) => w.p([q[0], q[1], 0])))); }
  w.paint([0, 0, 0], () => g.poly(rings, { fill: alpha(look.shadow, 0.3) }), { layer: -3 });
  for (const t of list) w.paint([t.x, t.y, 0], () => tower(g, w, look, t, yaw), { nudge: t.fly ? -6 - t.z * 0.02 : 0 });
}
const FACES = range(6, (i) => { const a = TOP[(i + 5) % 6], b = TOP[i], m = rad(60 * i); return { a, b, n: [Math.cos(m), Math.sin(m), 0] }; });
function tower(g, w, look, t, yaw) {
  const p = (q, z) => w.p([t.x + q[0], t.y + q[1], t.z + z]), seen = FACES.filter((f) => w.faces(f.n)).sort((f, h) => w.depth([...h.a, 0]) + w.depth([...h.b, 0]) - w.depth([...f.a, 0]) - w.depth([...f.b, 0]));
  for (const f of seen) for (const [z0, z1, c] of t.bands) if (z1 - z0 > 0.01) { const k = w.tone(f.n, c), q = [p(f.a, z0), p(f.b, z0), p(f.b, z1), p(f.a, z1)]; g.poly(q, { fill: z0 < 1 && !t.fly ? g.linear(p(f.a, 0), p(f.a, Math.min(z1, 90)), [[0, shade(k, -0.2)], [1, k]]) : k, stroke: k, width: 0.6 }); }
  const across = (z) => [p(seen[0].a, z), ...[...seen].sort((a, b) => p(a.a, 0)[0] - p(b.a, 0)[0]).flatMap((f) => [p(f.a, z), p(f.b, z)])].sort((a, b) => a[0] - b[0]);
  if (t.h > FLAT * 1.2) { // one engraved line for each 1
    const units = Math.round(t.c), step = t.h / units; for (const [z0, z1, c] of t.bands) { const l = range(units - 1, (i) => (i + 1) * step).filter((z) => z > z0 + 0.1 && z < z1 - 0.1).map(across); if (l.length) g.line(l, { stroke: shade(c, -0.5), width: 0.75, alpha: 0.5, cap: "butt" }); }
    if (t.bands.length > 1 && t.bands[1][0] > 0.1 && t.bands[1][0] < t.h - 0.1) g.line(across(t.bands[1][0]), { stroke: look.edge, width: 1.1, cap: "butt" });
  }
  g.line([...seen.flatMap((f) => [[p(f.a, 0), p(f.a, t.h)], [p(f.b, 0), p(f.b, t.h)], [p(f.a, 0), p(f.b, 0)]])], { stroke: look.edge, width: 1 });
  const up = w.tone([0, 0, 1], t.top);
  g.poly(TOP.map((q) => p(q, t.h)), { fill: up, stroke: look.edge, width: 1.1 }).poly(LIP.map((q) => p(q, t.h)), { stroke: shade(up, 0.6), width: 1, alpha: 0.7 });
  numeral(g, w, look, [t.x, t.y, t.z + t.h], t.c, t.d, yaw);
}
/** The number, printed on top and always the right way up for the reader. */
function numeral(g, w, look, at, c, d, yaw, a = 1) {
  const o = w.p(at), u = w.p([at[0] + Math.cos(yaw), at[1] - Math.sin(yaw), at[2]]), v = w.p([at[0] - Math.sin(yaw), at[1] - Math.cos(yaw), at[2]]), text = String(c), size = [23, 21, 16, 12.5, 10][text.length - 1] ?? 9;
  g.ctx.save(); g.ctx.transform(u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]); g.type(text, [0, size * 0.05], size, { fill: d > 0.5 ? look.plaster : look.indigo, alpha: a, weight: 600 }); g.ctx.restore();
}

// ---- Lying flat: thousands of tiles, painted color by color
function floor(g, w, look, s, [vx0, vy0, vx1, vy1]) {
  const N = Math.ceil(s.rows - 1e-6), yaw = rad(s.yaw), wide = S / g.px, fine = clamp((wide - 9) / 8), text = clamp((wide - 28) / 8) * (1 - part(s.rows, 16, 17)), tops = new Map(), sides = [], lips = [], nums = [], se = Math.sin(rad(s.pitch)), drop = FLAT * Math.cos(rad(s.pitch));
  for (let n = 0; n < N; n++) { const e = smooth(part(s.rows, n, n + 1)); for (let k = 0; k <= n; k++) {
    const [x, y] = place(n, k), c = w.p([x, y, FLAT]); if (c[0] < vx0 - S || c[0] > vx1 + S || c[1] < vy0 - S || c[1] > vy1 + S) continue;
    const d = dark(s, n, k), col = shade(paint(look, d, n * 70 + k), 0.06), r = e < 1 ? 0.35 + 0.65 * e : 1, oy = c[1] - (1 - e) * ROW * 0.9, ring = TOP.map(([a, b]) => [c[0] + a * r, oy - b * r * se]);
    if (e <= 0.02) continue; if (!tops.has(col)) tops.set(col, []); tops.get(col).push(ring); sides.push(ring.map(([a, b]) => [a, b + drop]));
    if (fine > 0) lips.push(LIP.map(([a, b]) => [c[0] + a * r, oy - b * r * se])); if (text > 0 && n < 17 && e > 0.6) nums.push([[x, y, FLAT], choose(n, k), d]);
  } }
  w.paint([0, 0, 0], () => {
    const off = [SUN * FLAT * 1.5, 3]; g.poly(sides.map((r) => r.map((q) => [q[0] + off[0], q[1] + off[1]])), { fill: alpha(look.shadow, 0.34) });
    g.poly(sides, { fill: shade(look.edge, 0.12) });
    for (const [c, rings] of tops) g.poly(rings, { fill: c });
    if (lips.length) g.poly(lips, { stroke: shade(look.plaster, 0.3), width: 0.9, alpha: 0.4 * fine });
    for (const list of tops.values()) g.poly(list, { stroke: look.edge, width: lerp(0.35, 1, fine) });
    for (const [at, c, d] of nums) numeral(g, w, look, at, c, d, yaw, text);
    // three sums picked out: a light pair, a mixed pair and a dark pair
    if (s.pairs > 0) for (const [n, k] of [[5, 2], [5, 1], [6, 1]]) for (const f of [k - 1, k]) { const [ax, ay] = place(n - 1, f), [bx, by] = place(n, k), a = w.p([ax, ay, FLAT]), b = w.p([bx, by, FLAT]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], u = [(b[0] - a[0]) / S, (b[1] - a[1]) / S], q = (e, o) => [m[0] + u[0] * e - u[1] * o, m[1] + u[1] * e + u[0] * o], grow = smooth(s.pairs);
      const arrow = [q(5.6, 0), q(-1, 5.4), q(-1, 2), q(-5.4, 2), q(-5.4, -2), q(-1, -2), q(-1, -5.4)].map(([x, y]) => [m[0] + (x - m[0]) * grow, m[1] + (y - m[1]) * grow]);
      g.poly(arrow.map(([x, y]) => [x + 1.4, y + 1.2]), { fill: alpha(look.shadow, 0.5) }).poly(arrow, { fill: g.linear(q(0, -5), q(0, 5), [[0, shade(look.brass, 0.4)], [1, shade(look.brass, -0.12)]]), stroke: look.edge, width: 1.1 }); }
  }, { layer: -1 });
}
