import { TAU, add, along, clamp, hash, lerp, mod, phase, polar, rad, range, smooth, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bee, cellAt, hexagon, mark, skin } from "./parts.mjs";

// Everything is life size in millimeters: a worker cell is 5.4 across, a bee 15 long. Only the wax walls are thicker than real ones.
// The comb hangs at the top. Honey and a chain of bees hang from it. Below them one cell is made, then many.
const W = 5.4, R = W / Math.sqrt(3), AREA = (W * W * Math.sqrt(3)) / 2, r0 = Math.sqrt(AREA / Math.PI), T = 0.34; // every cell on this page has the same area
const SQ = Math.sqrt(AREA), TR = Math.sqrt((4 * AREA) / Math.sqrt(3)), TH = (TR * Math.sqrt(3)) / 2;
const HEX = [14, 131], SQ0 = [-25, 131], TR0 = [57, 131], BALL = [14, 93.4], DROP = [-10, 88];
// the hanging comb: capped honey at the top, open honey below it, new empty cells at the rim
const half = (y) => 55 * Math.sqrt(clamp(1 - ((y + 84) / 120) ** 2.3));
const LOBE = range(23 * 27, (i) => ({ c: cellAt((i % 23) - 11, Math.floor(i / 23) - 17, R), i })).filter(({ c: [x, y] }) => Math.abs(x) < half(y + 3) + 1.5 && y < 33 && y > -84).map((q) => { const [x, y] = q.c, e = half(y) - Math.abs(x), n = 7 * spread(q.i, 3); return { ...q, kind: y < -36 + n * 1.4 - Math.abs(x) * 0.25 && e > 5 ? "cap" : e > 9 + n * 0.5 && y < 12 + n ? "honey" : "open" }; });
const of = (k) => LOBE.filter((q) => q.kind === k).map((q) => q.c), CAP = of("cap"), HON = of("honey"), OPEN = of("open"), ALL = LOBE.map((q) => hexagon(q.c, R * 1.015));
// the cluster of 37: rings around the first cell, each with the moment it arrives
const SPOTS = range(49, (i) => [(i % 7) - 3, Math.floor(i / 7) - 3]).filter(([a, b]) => Math.abs(a + b) <= 3).map(([a, b], i) => ({ u: [a + b / 2, (b * Math.sqrt(3)) / 2], d: Math.max(Math.abs(a), Math.abs(b), Math.abs(a + b)), i })).sort((p, q) => p.d - q.d || p.i - q.i);
const DIRS = [[0, R], [R * 0.866, -R / 2], [-R * 0.866, -R / 2]]; // where the three neighbors of the pulled corner are, from its resting place
const hold = (s) => { // the corner stays inside the triangle of its three neighbors
  let [x, y] = [s.jx, s.jy]; const w = DIRS.map((d) => 1 / 3 + (2 / 3) * ((x * d[0] + y * d[1]) / (R * R))), lo = Math.min(...w); if (lo < 0.05) { const k = (1 / 3 - 0.05) / (1 / 3 - lo); x *= k; y *= k; } return [x, y]; };
const extra = (j) => DIRS.reduce((n, d) => n + Math.hypot(d[0] - j[0], d[1] - j[1]), 0) / (3 * R) - 1;
const CORNER = add(HEX, polar(R, -Math.PI / 6)), ROUND = TAU * r0; // the wall of a round cell with the same honey in it
// one closed wall that can open out: 0 is the shape, 1 is a straight strip of the same length
function strip(sides, turn, len, at, head, k) { let p = at, h = rad(head); const out = [p]; for (let i = 0; i < sides; i++) { p = [p[0] + Math.cos(h) * len, p[1] + Math.sin(h) * len]; out.push(p); h += rad(turn) * (1 - k); } return out; }
const KINDS = [ // the three shapes: sides, length of a side, first corner, first direction, middle, where it waits and where it is measured
  { n: 3, len: TR, top: [0, -TH * (2 / 3)], head: 60, from: (q, t) => [t[0] - TR / 2, t[1] - TH + TH * (2 / 3)], at: [20.9, 177], tall: [14, 205], row: 172, up: 200 },
  { n: 4, len: SQ, top: [-SQ / 2, -SQ / 2], head: 0, from: (q) => [q[0] + SQ / 2, q[1] + SQ / 2], at: [11.4, 177], tall: [14, 214.6], row: 180, up: 216 },
  { n: 6, len: R, top: [0, -R], head: 30, from: () => HEX, at: [3, 177], tall: [14, 223.6], row: 188, up: 232 },
];
const poly = (K, c) => strip(K.n, 360 / K.n, K.len, add(c, K.top), K.head, 0).slice(0, -1);

function walls(g, look, lines, o = {}) { const wax = o.color ?? mix(look.honey, look.bone, 0.62), k = o.thick ?? T; g.line(lines, { stroke: look.edge, thick: k + 2.2 * g.px, cap: "round", join: "round", alpha: 0.9 }).line(lines, { stroke: wax, thick: k, cap: "round", join: "round" }).line(lines.map((l) => l.map((p) => [p[0] - k * 0.16, p[1] - k * 0.18])), { stroke: look.bone, thick: k * 0.3, alpha: 0.85, cap: "round", join: "round" }); }
function honey(g, look, shapes, mids, k = 1) { // honey in cells: a dark side under the upper left wall, light through the lower right, one glint
  g.poly(shapes, { fill: look.honey });
  const inn = (dx, dy, z) => shapes.map((q, i) => q.map((p) => [mids[i][0] + (p[0] - mids[i][0]) * z + dx, mids[i][1] + (p[1] - mids[i][1]) * z + dy]));
  g.poly(shapes, { fill: shade(look.honey, -0.2) }).poly(inn(0.16, 0.2, 0.88), { fill: look.honey }).poly(inn(0.5, 0.56, 0.58), { fill: shade(look.honey, 0.13) });
  g.poly(mids.map(([x, y]) => mark([[x - 1.4, y - 0.1], [x - 1.12, y - 1.0], [x - 0.3, y - 1.5]], 0.17)), { fill: look.bone, alpha: 0.85 * k });
}

export default {
  ask: "Why do bees build in hexagons?",
  live: true, still: 0.6,
  opening: { side: 0, ring: 0, full: 0, pack: 0, press: 0, gap: 0, out: 0, corner: 0, unroll: 0, jx: 0, jy: 0, pull: 0 },
  frame: [-104, -64, 170, 112], tall: [-58, -80, 116, 128],
  title: { set: {}, frame: [-112, -62, 172, 104], tall: [-54, -78, 108, 124] },
  beats: [
    { say: "Honeybees make wax from honey. They eat about eight grams of honey to make one gram of wax, so they use it carefully.", at: "r", set: {}, frame: [-30, 47.5, 58, 55], tall: [-27, 38, 54, 66] },
    { say: "One cell by itself would be round. No other shape holds as much honey inside so little wall.", at: "l", set: { ring: 1, full: 1 }, frame: [9.4, 126.4, 9.2, 9.2], tall: [9.4, 125.4, 9.2, 11.4] },
    { say: "A hive needs thousands. Round cells leave gaps, in red, and each cell has to have a whole wall of its own.", at: "bl", room: [0, 0, 1, 1], set: { ring: 1, full: 1, pack: 1, gap: 1 }, frame: [2, 122, 24, 15], tall: [5, 120, 18, 25] },
    { say: "Push them together, and each wall does the work of two.", size: "l", at: "tl", set: { ring: 1, full: 1, pack: 1, press: 1 }, frame: [-29, 113.5, 57, 35.5], tall: [2, 116, 24, 32] },
    { say: "That saves about half the wax. Squares and triangles share walls too, and leave no gaps. Every cell here holds the same amount of honey.", at: "bl", set: { side: 1, ring: 1, full: 1, pack: 1, press: 1 }, frame: [-42, 106, 121, 50], tall: [-13, 76, 54, 104] },
    { say: "The difference is in the corners. A sharp corner takes a lot of wall to hold a little honey. The hexagon has the widest corners.", at: "tl", set: { side: 1, ring: 1, full: 1, pack: 1, press: 1, out: 1, corner: 1 }, frame: [-1.4, 171.2, 27.6, 11], tall: [8.4, 199.4, 11.2, 28.4] },
    { say: "Unroll the walls. The red part is what the corners cost. Of the shapes that leave no gaps, the hexagon is the closest to round, so the same honey takes the least wax.", at: "r", set: { side: 1, ring: 1, full: 1, pack: 1, press: 1, out: 1, corner: 1, unroll: 1 }, frame: [-5.2, 166.6, 35, 26.6], tall: [-4.6, 193, 34, 50] },
  ],
  play: { say: "Wherever you pull this corner, every cell still holds the same honey. Find the spot that takes the least wax.", at: "l", set: { side: 0, out: 1, corner: 1, unroll: 1, ring: 1, full: 1, pack: 1, press: 1, pull: 1, jx: 1.15, jy: 0.75 }, frame: [-6.4, 119, 32, 24], tall: [7, 117, 18, 25] },
  handles: [{ keys: ["jx", "jy"], ranges: [[-2.4, 2.4], [-1.5, 2.9]], label: ["Corner, left and right", "Corner, up and down"], value: (s) => { const m = extra(hold(s)); return m < 0.004 ? "The least wax. All three angles are 120 degrees" : `${Math.max(1, Math.round(m * 100))} percent more wax than the best corner`; }, from: 8, at: (s) => add(CORNER, hold(s)), drag: (p) => { const [x, y] = hold({ jx: p[0] - CORNER[0], jy: p[1] - CORNER[1] }); return { jx: x, jy: y }; } }],
  draw(g, s, { look, t, view, tall }) {
    const wax = mix(look.honey, look.bone, 0.52), [, y0, , y1] = view;
    // the bees let the ball down while they draw the first cell from it. Then the comb and all that hangs from it goes up, out of the way
    const down = 20 * s.ring - 95 * phase(s.pack, 0, 0.7), ball = BALL[1] + down, SQ1 = tall ? [14, 93] : SQ0, TR1 = tall ? [14, 165] : TR0, away = tall && s.pull > 0 ? 0 : (1 - s.side) * (tall ? 130 : 80);
    if (y0 - down < 108) g.with({ at: [0, down] }, () => hanging(g, look, s, t, wax));
    if (y1 < 98) return;
    const j = hold(s), more = extra(j), pitch = lerp(2 * r0 + T, W, s.press);
    // 1. a thread of wax runs down from the ball, goes once round, and lets go of the ball
    const came = SPOTS.map((q, i) => (i ? phase(s.pack, (i / 37) * 0.5, (i / 37) * 0.5 + 0.4) : 1)), centers = SPOTS.map((q, i) => { const k = came[i]; return add(HEX, [q.u[0] * pitch + (1 - k) * spread(i, 5) * 5, q.u[1] * pitch + (1 - k) * (62 + 20 * hash(i, 4))]); });
    const shape = (c, z) => range(z ? 48 : 96, (i) => { const a = (i / (z ? 48 : 96)) * TAU, f = mod(a / TAU * 6 - 0.5, 6), n = Math.floor(f), phi = (f - n - 0.5) * (TAU / 6), h = W / 2 / Math.cos(phi), v = 0.5 + Math.tan(phi) / Math.tan(TAU / 12) / 2, b = n % 2 ? 1 - v : v; const p = polar(lerp(r0, h, s.press), a, c); return [p[0] + j[0] * b, p[1] + j[1] * b]; });
    // the gaps between round cells
    if (s.gap > 0 && s.press < 1) { const P = 1 / Math.sqrt(3), tri = []; for (const q of SPOTS) for (const [a, b] of [[[1, 0], [0.5, 0.866]], [[1, 0], [0.5, -0.866]]]) { const f = (o) => SPOTS.findIndex((w) => Math.hypot(w.u[0] - q.u[0] - o[0], w.u[1] - q.u[1] - o[1]) < 0.05), m = f(a), n = f(b); const z = SPOTS.indexOf(q); if (m >= 0 && n >= 0) tri.push([Math.min(came[z], came[m], came[n]), [centers[z], centers[m], centers[n]]]); } for (const [k, q] of tri) if (k > 0.94) g.poly(q, { fill: look.carmine, alpha: s.gap * (k - 0.94) / 0.06, stroke: look.carmine, width: 1 }); }
    const cells = centers.map(shape), later = cells.slice(1), done = s.ring >= 1;
    const level = phase(s.full, 0.8, 1); g.poly(cells[0].map((p) => [p[0] + 0.5, p[1] + 0.7]), { fill: look.shadow, alpha: 0.35 * phase(level, 0.4, 1) });
    if (s.pack > 0) g.poly(later.map((q) => q.map((p) => [p[0] + 0.5, p[1] + 0.7])), { fill: look.shadow, alpha: 0.35 });
    const close = (q) => [...q, q[0], q[1]], flying = range(36, (i) => i + 1).filter((i) => came[i] < 1), set = range(36, (i) => i + 1).filter((i) => came[i] >= 1);
    honey(g, look, set.map((i) => cells[i]), set.map((i) => centers[i]));
    if (level > 0) { const c = centers[0], q = cells[0], top = lerp(c[1] + 3.4, c[1] - 3.4, level); g.with({ clip: [[c[0] - 5, top], [c[0] + 5, top], [c[0] + 5, c[1] + 5], [c[0] - 5, c[1] + 5]] }, () => honey(g, look, [q], [c], phase(level, 0.7, 1))); }
    const warm = mix(mix(look.honey, look.bone, 0.62), look.carmine, clamp(more / 0.15) * 0.75);
    if (!done && s.ring > 0) { const x = HEX[0] + r0, y = ball + 5.6, low = lerp(y, HEX[1], phase(s.ring, 0, 0.46)), high = lerp(y, HEX[1], phase(s.ring, 0.8, 0.98)), round = TAU * phase(s.ring, 0.42, 0.84); walls(g, look, [[...range(12, (n) => [x, lerp(high, low, n / 11)]), ...(round > 0 ? range(61, (n) => polar(r0, (n / 60) * round, HEX)) : [])]]); }
    walls(g, look, [...(done ? [cells[0]] : []), ...set.map((i) => cells[i])].map(close), { color: s.pull ? mix(mix(look.honey, look.bone, 0.62), warm, s.pull) : undefined });
    if (s.pack > 0) for (const i of [...flying].reverse()) { honey(g, look, [cells[i]], [centers[i]]); walls(g, look, [close(cells[i])]); }
    // 2. the two other shapes that fit together, in from the sides
    const SQS = [SQ1[0] - away, SQ1[1]], TRS = [TR1[0] + away, TR1[1]];
    const squares = range(36, (i) => [SQS[0] + ((i % 6) - 2.5) * SQ, SQS[1] + (Math.floor(i / 6) - 2.5) * SQ]), tris = range(36, (i) => { const c = i % 9, r = Math.floor(i / 9), up = (c + r) % 2 === 0; return { up, c: [TRS[0] + (c - 4) * (TR / 2), TRS[1] + (r - 2) * TH + (up ? TH * (2 / 3) : TH / 3)] }; });
    const sq = squares.map((c) => poly(KINDS[1], c)), tr = tris.map(({ up, c }) => { const q = poly(KINDS[0], [0, 0]); return q.map(([x, y]) => [c[0] + x, c[1] + (up ? y : -y)]); });
    for (const [shapes, mids] of [[sq, squares], [tr, tris.map((q) => q.c)]]) { g.poly(shapes.map((q) => q.map((p) => [p[0] + 0.5, p[1] + 0.7])), { fill: look.shadow, alpha: 0.35 }); honey(g, look, shapes, mids); walls(g, look, shapes.map(close)); }
    sit(g, look, [SQS[0] - (tall ? 13 : 9), SQS[1] - (tall ? 5 : 17.5)], 0.8 + 0.05 * Math.sin(t), { walk: 0.1 * Math.sin(t * 0.8) }); sit(g, look, [TRS[0] + 14, TRS[1] + (tall ? 1 : 14)], -2.3 + 0.05 * Math.sin(t * 0.9), {});
    // 3. one of each, set side by side, then with its wall unrolled
    if (s.out > 0) KINDS.forEach((K, i) => {
      const go = phase(s.out, (2 - i) * 0.12, 0.76 + (2 - i) * 0.12), un = phase(s.unroll, (2 - i) * 0.17, 0.62 + (2 - i) * 0.17), from = K.from(SQ1, TR1), rest = tall ? K.tall : K.at, row = tall ? K.up : K.row, mid = [lerp(lerp(from[0], rest[0], go), 0, phase(un, 0, 0.6)), lerp(lerp(from[1], rest[1], smooth(go)), row + (K.n === 3 ? 0.6 : 0), phase(un, 0, 0.6))], q = poly(K, mid), on = phase(s.corner, 0.2 + (2 - i) * 0.2, 0.6 + (2 - i) * 0.2) * phase(go, 0.8, 1);
      g.poly(q.map((p) => [p[0] + 0.6, p[1] + 0.9]), { fill: look.shadow, alpha: 0.35 * go }); honey(g, look, [q], [mid], 1);
      if (on > 0) { const ring = range(60, (n) => polar(r0, (n / 60) * TAU, mid)); g.poly([q, ring], { fill: look.carmine, alpha: 0.92 * on, rule: "evenodd" }); g.with({ clip: ring }, () => { g.poly(ring, { fill: mix(look.honey, look.ground, 0), alpha: on }); honey(g, look, [q], [mid], 1); }); }
      const start = [lerp(add(mid, K.top)[0], 6, un), lerp(add(mid, K.top)[1], row, un)], line = strip(K.n, 360 / K.n, K.len, start, K.head * (1 - un), un);
      if (on > 0) g.arc(mid, r0, -Math.PI / 2, -Math.PI / 2 + TAU * on, { stroke: look.carmine, width: 2 });
      g.line(line.map((p) => [p[0] + 0.3, p[1] + 0.5]), { stroke: look.shadow, thick: T, alpha: 0.35 * un }); walls(g, look, [un > 0 ? line : [...line, line[1]]], { thick: lerp(T, 1.3, un) });
      // what is longer than the wall of a circle that holds the same honey
      const len = K.n * K.len, more = (len - ROUND) * phase(s.unroll, 0.8, 1); if (more > 0) { const cut = range(13, (n) => along(line, (ROUND + (more * n) / 12) / len).p), e = cut.at(-1); g.line(cut, { stroke: look.carmine, thick: 1.24, cap: "butt" }).circle(e, 0.62 * Math.min(1, more * 4), { fill: look.carmine }).line(cut.map((p) => [p[0], p[1] - 0.26]), { stroke: mix(look.carmine, look.bone, 0.4), thick: 0.2, cap: "round" }); }
      if (un > 0) g.line(line.slice(1, -1).map((p) => [[p[0], p[1] - 0.65], [p[0], p[1] + 0.65]]), { stroke: look.edge, width: 1.2, alpha: 0.7 * phase(un, 0.7, 1) });
      g.label(`${(K.n * K.len).toFixed(1)} mm`, [5.8, row - 1.6], { size: 16, bold: true, anchor: "start", alpha: phase(un, 0.8, 1) });
    });
    if (s.unroll > 0.8) { const [a, z] = tall ? [KINDS[0].up, KINDS[2].up] : [KINDS[0].row, KINDS[2].row], x = 6 + ROUND, k = phase(s.unroll, 0.8, 1); g.line([[x, a - 1.6], [x, lerp(a - 1.6, z + 2.2, k)]], { stroke: look.ink, width: 1.4, dash: [4, 4] }); g.label("a circle needs this much", [x + 0.6, z + 3.2], { size: 15, anchor: "end", alpha: phase(k, 0.6, 1) }); }
    if (s.pull > 0) { const c = add(CORNER, j), three = DIRS.map((d) => [c, add(CORNER, d)]); g.line(three, { stroke: look.carmine, thick: T * 0.62, cap: "round", alpha: s.pull }); const best = clamp(1 - more / 0.006), room = [Math.max(HEX[0] + W + j[0] / 2, tall ? -1e9 : c[0] + 56 * g.px), HEX[1] + j[1] / 2]; g.label(`${more < 0.004 ? 0 : Math.max(1, Math.round(more * 100))}%`, [room[0], room[1] - 13 * g.px], { size: 34, serif: true, alpha: s.pull }).label("more wax", [room[0], room[1] + 19 * g.px], { size: 15, bold: true, alpha: s.pull }); if (best > 0) for (const d of tall ? [DIRS[0], DIRS[1]] : DIRS) g.label("120°", [CORNER[0] - (d[0] / R) * (tall ? 1.7 : 1.3), CORNER[1] - (d[1] / R) * (tall ? 1.7 : 1.3)], { size: 14, bold: true, alpha: best * s.pull }); }
  },
  notes: {
    answer: "A hexagon holds the most honey for the least wax. Round cells would need the shortest wall each, but they leave gaps and share nothing. Triangles, squares and hexagons fit with no gaps, so one wall serves two cells. Of those three, the hexagon has the widest corners and the shortest wall.",
    meet: [["Honey in the comb", "Look at a piece from the side. The cells tilt up by about 13 degrees. People thought that kept the honey in, but bees fill upside-down combs too, and nothing leaks. Honey clings to the wax."], ["Bubbles between glass", "Squeeze soap bubbles into one flat layer and they meet three at a time, at angles of 120 degrees. Soap film pulls itself as short as it can."], ["Light, stiff doors", "Many doors and airplane floors have a honeycomb of paper or metal inside. It takes little material to hold two sheets apart."], ["A very old guess", "The Roman writer Varro wrote about the idea more than 2,000 years ago. Thomas Hales proved it in 1999."]],
    number: ["120°", "The angle at every corner of a honeycomb. Three walls meet there at even angles."],
    wrong: ["Hexagons win because they are the only shape that leaves no gaps.", "Squares and triangles leave none either. For the same honey, squares need 7 percent more wax and triangles 22 percent more."],
    about: { name: "Honeycomb", wiki: "https://en.wikipedia.org/wiki/Honeycomb" }, see: ["animals/waggle-dance"],
  },
};
function sit(g, look, at, rot, o) { g.ellipse([at[0] + 0.9, at[1] + 1.3], 7.4, 3.6, { fill: look.shadow, alpha: 0.4 }, rot); bee(g, look, { at, rot, ...o }); }

function hanging(g, look, s, t, wax) {
  // the bar it hangs from
  g.rect(-190, -98, 380, 14, { fill: look.tawny, stroke: look.edge, width: 1.4 }).rect(-190, -98, 380, 4, { fill: shade(look.tawny, 0.16) }).line(range(4, (i) => range(20, (n) => [-190 + n * 20, -92 + i * 2 + 0.5 * Math.sin(n * 1.3 + i * 2)])), { stroke: shade(look.tawny, -0.3), width: 0.9, alpha: 0.6 });
  const off = (d) => ALL.map((q) => q.map((p) => add(p, d)));
  g.poly(off([4, 6]), { fill: look.shadow, alpha: 0.24 }).poly(off([1.1, 1.8]), { fill: shade(look.tawny, -0.35), stroke: look.edge, width: 2 }).poly(ALL, { stroke: look.edge, width: 2.4 }).poly(ALL, { fill: wax });
  const hx = (L, k, d = [0, 0]) => L.map((c) => hexagon(add(c, d), R * k)), facets = (L, tone, deep) => { for (const [i, v] of [[0, 0.02], [1, 0], [2, -0.1], [3, -0.34], [4, -0.4], [5, -0.2]]) g.poly(L.map((c) => { const a = hexagon(c, R * 0.9), b = hexagon(add(c, [0.1, 0.25]), R * deep); return [a[i], a[(i + 1) % 6], b[(i + 1) % 6], b[i]]; }), { fill: shade(tone, v) }); };
  g.poly(hx(CAP, 0.93), { fill: shade(wax, -0.2) }).poly(hx(CAP, 0.8, [-0.12, -0.14]), { fill: shade(wax, 0.04) }).poly(hx(CAP, 0.42, [-0.5, -0.55]), { fill: shade(wax, 0.24) });
  facets(HON, look.honey, 0.7); g.poly(hx(HON, 0.72, [0.1, 0.25]), { fill: look.honey }).poly(hx(HON, 0.46, [0.42, 0.62]), { fill: shade(look.honey, 0.16) }).poly(HON.map(([x, y]) => mark([[x - 1.3, y - 0.1], [x - 1.05, y - 0.95], [x - 0.3, y - 1.4]], 0.2)), { fill: look.bone, alpha: 0.85 });
  facets(OPEN, mix(look.honey, look.bone, 0.22), 0.6); g.poly(hx(OPEN, 0.61, [0.1, 0.25]), { fill: shade(look.honey, -0.44) }).line(OPEN.flatMap((c) => { const d = hexagon(add(c, [0.1, 0.25]), R * 0.6); return [0, 2, 4].map((i) => [add(c, [0.1, 0.25]), d[i]]); }), { stroke: shade(look.honey, -0.14), width: 0.9, alpha: 0.8 });
  // honey runs from the lowest cells and ends in a drop of eight grams
  const V = 5.6, rd = 10 * Math.cbrt((3 * V) / (4 * Math.PI)), [dx, dy] = DROP, sw = 0.5 * Math.sin(t * 0.8), D = [dx + sw, dy];
  const L = [], Q = []; for (let i = 0; i <= 60; i++) { const u = i / 60, y = lerp(27, dy - rd * Math.cos(0.7), u), w = 0.5 + 1.9 * (1 - u) ** 6 + (rd * Math.sin(0.7) - 0.5) * u ** 10, x = dx + sw * u; L.push([x - w, y]); Q.unshift([x + w, y]); }
  const drop = [...L, ...range(81, (i) => polar(rd, -Math.PI / 2 - 0.7 - (i / 80) * (TAU - 1.4), D)), ...Q];
  g.poly(drop, { fill: g.radial([D[0] + 3, D[1] + 4], rd * 1.25, [[0, shade(look.honey, 0.24)], [0.5, look.honey], [1, shade(look.honey, -0.3)]]), stroke: shade(look.honey, -0.6), width: 1.6 });
  g.poly(mark(range(7, (i) => polar(rd * 0.76, 3.3 + i * 0.17, D)), 1.1), { fill: look.bone, alpha: 0.92 }).ellipse(polar(rd * 0.74, 4.75, D), 0.9, 0.6, { fill: look.bone, alpha: 0.9 }).line(range(12, (i) => polar(rd * 0.84, 0.3 + i * 0.09, D)), { stroke: shade(look.honey, 0.42), thick: 0.7, alpha: 0.8, cap: "round" }).line([[dx + sw * 0.1 - 0.2, 34], [dx + sw * 0.8 - 0.2, 70]], { stroke: look.bone, thick: 0.28, alpha: 0.7 });
  // bees making wax hang in a chain, leg to leg. The last one holds the ball
  const cx = (y) => 14 + 0.9 * Math.sin(t * 0.7) * ((y - 34) / 60);
  const rb = 10 * Math.cbrt((3 * 1.04) / (4 * Math.PI)), B = [cx(BALL[1]), BALL[1]];
  g.circle(B, rb, { fill: g.radial(B, rb, [[0, shade(wax, 0.26)], [0.6, wax], [1, shade(wax, -0.3)]], add(B, [-2.2, -2.4])), stroke: look.edge, width: 1.6 }).line(range(8, (i) => polar(rb * 0.55, 0.2 + i * 0.16, B)), { stroke: shade(wax, -0.2), thick: 0.3, alpha: 0.6, cap: "round" });
  for (let i = 3; i >= 0; i--) { const y = 36 + i * 14; bee(g, look, { at: [cx(y) + (i % 2 ? 0.8 : -0.8), y], rot: (i === 3 ? 1 : -1) * Math.PI / 2 + (i % 2 ? 0.1 : -0.08) + 0.03 * Math.sin(t + i), walk: 0.12 * i, wings: 0.1 }); }
  // the others at work on the comb
  [[-26, -20, 0.5], [18, -34, 2.7], [30, 0, 1.9], [-8, 8, -0.7], [-38, -46, -2.4], [2, -58, 0.2]].forEach(([x, y, a], i) => { const w = Math.sin(t * 0.35 + i * 1.7); sit(g, look, [x + w * 1.8 * Math.cos(a), y + w * 1.8 * Math.sin(a)], a, { walk: w * 0.9, wings: 0.12 + 0.05 * (i % 3) }); });
}
