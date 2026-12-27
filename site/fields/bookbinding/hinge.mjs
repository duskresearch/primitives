// A hardcover seen from its end. The board turns, the cloth and the coral paper have a fixed length, and the gap decides whether they reach.
// Section: x to the right, z up. [0, 0] is the top of the spine strip, where the cloth leaves it. The pages start one board thickness lower.
import { clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { weave } from "./parts.mjs";
import { soft } from "./_imposition.mjs";

const T = 4, GAP = 9, LONG = 95, DEEP = 36, LEAF = 1.125, FLOOR = -2 * T - DEEP, S = 2.6, BH = 74.5, PH = 70.5, A = [0.2, -T - 0.55]; // T: the board. S: strip and cloth together. A: the edge of the first page, by the spine
const NONE = { px: 1, look: {} }, hyp = Math.hypot;
/** How long the coral paper has to be to get from the pages to the board's inside corner at p, passing over the top of the strip. */
const path = (p) => (p[0] >= 0 || (p[1] > 0 && (-p[0] * T) / (p[1] + T) < 0.01) ? hyp(p[0], p[1] + T) : Math.min(1e9, hyp(p[0], p[1]) + T));
const held = new Map();
/** Where the board's end is for an angle and a gap. O: its outside corner, I: its inside corner, pull: how far the paper falls short.
 *  The cover is pulled outward by its own weight or a hand, as far as cloth and paper let it go. */
function best(deg, gap) {
  const key = deg.toFixed(2) + "/" + gap.toFixed(3); if (held.has(key)) return held.get(key);
  const f = rad(deg), e = [Math.cos(f), Math.sin(f)], n = [Math.sin(f), -Math.cos(f)], cloth = gap * 1.25, I = (o) => [o[0] + T * n[0], o[1] + T * n[1]];
  const inStrip = (p) => (p[1] < -0.02 && p[0] > -S && p[0] < 0 ? Math.min(p[0] + S, -p[1], -p[0] + 0.4) : 0), cost = (o) => { const i = I(o), m = [(o[0] + i[0]) / 2, (o[1] + i[1]) / 2]; return 30 * (Math.max(0, path(i) - gap) + Math.max(0, hyp(...o) - cloth) + Math.max(0, inStrip(i)) + Math.max(0, inStrip(o)) + Math.max(0, inStrip(m)) + (i[0] > 0 ? Math.max(0, -T - i[1]) : 0)) - (o[0] * e[0] + o[1] * e[1]); };
  let top = [0, 0], c = cost(top); for (let r = 1; r <= 8; r++) for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2, o = [(cloth * r * Math.cos(a)) / 8, (cloth * r * Math.sin(a)) / 8], v = cost(o); if (v < c) [top, c] = [o, v]; }
  for (let step = cloth / 8 + 0.02; step > 0.004; step *= 0.75) for (let q = 0; q < 4; q++) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, o = [top[0] + step * Math.cos(a), top[1] + step * Math.sin(a)], v = cost(o); if (v < c) [top, c] = [o, v]; }
  const i = I(top), out = { O: top, I: i, e, n, cloth, pull: Math.max(0, path(i) - gap - 0.03) }; if (held.size > 3000) held.clear(); held.set(key, out); return out;
}
/** The same, read from a table of exact answers every 3 degrees and every 1.5 of gap, so the board glides. */
function joint(deg, gap) {
  const f = rad(deg), n = [Math.sin(f), -Math.cos(f)], a = Math.floor(deg / 3), b = Math.floor(gap / 1.5), u = deg / 3 - a, v = gap / 1.5 - b, q = [[a, b, (1 - u) * (1 - v)], [a + 1, b, u * (1 - v)], [a, b + 1, (1 - u) * v], [a + 1, b + 1, u * v]].filter((c) => c[2] > 0).map(([i, j, k]) => [best(i * 3, j * 1.5), k]), O = [0, 1].map((i) => q.reduce((t, [c, k]) => t + c.O[i] * k, 0));
  return { O, I: [O[0] + T * n[0], O[1] + T * n[1]], e: [Math.cos(f), Math.sin(f)], n, pull: q.reduce((t, [c, k]) => t + c.pull * k, 0) };
}
/** A soft strip of a given length between two points, hanging to one side (n) when it has slack. */
const hung = (a, b, long, n, N = 12, give = 1) => { const d = hyp(b[0] - a[0], b[1] - a[1]), side = (b[0] - a[0]) * n[1] - (b[1] - a[1]) * n[0] > 0 ? 1 : -1, h = long > d ? Math.min(long * 0.5, Math.sqrt(0.375 * Math.max(0, long - d) * Math.max(d, 0.4 * long))) : 0, u = d > 1e-6 ? [(-(b[1] - a[1]) / d) * side, ((b[0] - a[0]) / d) * side] : n, soft = Math.min(1, 2.5 * Math.abs(u[0] * n[0] + u[1] * n[1])) * give; return range(N + 1, (i) => { const t = i / N, k = 4 * t * (1 - t) * h * soft; return [lerp(a[0], b[0], t) + u[0] * k, lerp(a[1], b[1], t) + u[1] * k]; }); };

function solve(s) {
  const j = joint(s.open, s.gap), at = (t, q) => [j.O[0] + j.e[0] * t + j.n[0] * q, j.O[1] + j.e[1] * t + j.n[1] * q]; // t along the board, q from its cloth side inward
  const dx = j.I[0] - A[0], dz = j.I[1] - A[1], l = hyp(dx, dz) || 1, tug = [(dx / l) * j.pull, (dz / l) * j.pull];
  const warp = ([x, z]) => { const k = Math.exp(-Math.max(0, x) / 17) * Math.exp(-Math.max(0, -T - z) / 6.5); return [x + tug[0] * k, z + tug[1] * k]; };
  const fall = phase(s.open, 80, 130), tight = 1 - phase(s.gap, 0, 2.5), gapCloth = hung([lerp(-0.7, -1.9, tight), 0.45], at(lerp(-0.1, 2, tight), -0.45), Math.max(s.gap * 1.25, 0.2) + 0.55 * (1 - tight), [j.n[0] * (1 - fall), lerp(j.n[1], -1, fall)]), a = warp(A), end = at(0, T + 0.5), C1 = [-0.2, 0.95], C2 = [-2.5, 0.95], high = (p, q, x) => lerp(p[1], q[1], (x - p[0]) / (q[0] - p[0]));
  const taut = [a]; let clear = 9; for (const c of [C1, C2]) { const p = taut.at(-1); if (end[0] < c[0] - 1e-3) { const h = high(p, end, c[0]) - c[1]; clear = Math.min(clear, Math.max(h, 0)); if (h < 0) taut.push(c); } else clear = Math.min(clear, Math.max(0, hyp(end[0] - c[0], end[1] - c[1]) - 0.2)); }
  const paper = taut.length > 1 ? [...taut, end] : hung(a, end, Math.max(0, s.gap - 0.2), [-j.n[0], -j.n[1]], 12, clamp(clear / 3)); // pulled tight over the top of the strip when the board is past it
  return { ...j, at, warp, gapCloth, paper };
}
const flat = ([x, z]) => [x, -z];

/** Everything on the cut, in the plane of the end of the book. what: "pages" or "cover", which end a few millimeters apart. */
function section(g, look, s, m, what) {
  const line = (pts, thick, color) => g.line(pts.map(flat), { stroke: look.edge, thick: thick + 2 * g.px, cap: "butt", join: "round" }).line(pts.map(flat), { stroke: color, thick, cap: "butt", join: "round" }), xs = [...range(24, (i) => 4.5 + i * 1.6), 46, 56, 70, 100], fly = [[0.1, -T - 0.55], ...xs.map((x) => [x, -T - 0.55])].map(m.warp);
  if (what === "pages") {
    for (let q = 3; q >= 0; q--) { // four gatherings, each eight leaves folded round one another
      const top = -T - 1.1 - q * 8 * LEAF * 0.97, r = 4 * LEAF * 0.97, z = top - r, arc = (k, dir) => range(25, (i) => { const a = Math.PI / 2 + (Math.PI * i) / 24; return [4.5 + r * k * Math.cos(a), z + r * k * Math.sin(a)]; }), loop = (k) => [...xs.slice(1).reverse().map((x) => [x, z + r * k]), ...arc(k), ...xs.slice(1).map((x) => [x, z - r * k])].map((p) => flat(m.warp(p)));
      g.poly(loop(1), { fill: g.linear([0, 0], [14, 0], [[0, shade(look.paper, -0.16)], [0.5, look.paper]]), stroke: look.edge, width: 1.1 });
      g.line([0.75, 0.5, 0.25, 0].map((k) => (k ? loop(k) : xs.map((x) => flat(m.warp([x, z]))))), { stroke: shade(look.paper, -0.42), width: 0.8 });
      g.circle(flat(m.warp([5.3, z])), 0.55, { fill: look.thread, stroke: look.edge, width: 0.8 }); // the sewing thread, end on, inside the fold
    }
    line(range(2, (i) => (i ? [0, FLOOR + T + 0.5] : [100, FLOOR + T + 0.5])), 1, look.paper);
    line(fly, 1.1, look.sheet);
    return;
  }
  const board = (at, k) => { const c = [at(0, 0), at(LONG, 0), at(LONG, T), at(0, T)].map(flat); g.poly(c, { fill: look.board, stroke: look.edge, width: 1.1 }); g.with({ clip: c }, () => { const L = []; for (let i = -4; i < LONG; i += 2.1) L.push([at(i, 0), at(i + 3, T)].map(flat)); g.line(L, { stroke: shade(look.board, -0.32), width: 0.9, alpha: 0.7 }); }); };
  const wrap = (at) => [at(LONG + 0.45, -0.45), at(LONG + 0.45, T + 0.45), at(LONG - 11, T + 0.45)];
  // the back cover, lying on the table
  const G2 = GAP, back = (t, q) => [G2 + t, FLOOR + q], zb = FLOOR; board(back);
  // the strip of card, and the cloth that goes round everything
  g.poly([[-0.4, 0], [-S + 0.9, 0], [-S + 0.9, zb], [-0.4, zb]].map(flat), { fill: shade(look.board, 0.12), stroke: look.edge, width: 1.1 });
  line([[G2 + LONG - 11, zb + T + 0.45], [G2 + LONG + 0.45, zb + T + 0.45], [G2 + LONG + 0.45, zb - 0.45], [G2, zb - 0.45], ...hung([G2, zb - 0.45], [-0.7, zb - 0.45], 1.25 * G2, [0, 1]).slice(1), [-S + 0.45, zb - 0.45], [-S + 0.45, 0.45], ...m.gapCloth, ...wrap(m.at)], 0.9, look.cloth);
  board(m.at);
  line([...(s.pitch < 0.5 ? [...fly].reverse().slice(0, -1) : []), ...m.paper, m.at(0.5, T + 0.5), m.at(LONG - 4, T + 0.5)], 1, look.sheet);
}

const O = { yaw: 44, pitch: 30, open: 24, gap: GAP, desk: 0 };
const fit = (yaw, pitch, pts, [l, t, r, b] = [0, 0, 0, 0]) => { const w = space(NONE, { yaw, pitch }), q = pts.map((p) => w.p(p)), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs) - l, y = Math.min(...ys) - t; return [x, y, Math.max(...xs) + r - x, Math.max(...ys) + b - y]; };
const slab = (x0, y0, z0, x1, y1, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z]))), box = (x0, z1, x1, z0) => [x0, -z1, x1 - x0, z1 - z0];
const lies = (s) => (joint(s.open, s.gap).pull > 0.45 ? "the first pages are lifting" : "the pages lie flat");
const grip = (s, t) => { const m = solve(s); return flat(m.at(t, T / 2)); };

export default {
  ask: "Why does a hardcover have a groove beside its spine?",
  opening: O,
  frame: fit(44, 30, slab(-S, -BH, FLOOR, 90, BH, 30)), tall: fit(44, 30, slab(-S, -BH, FLOOR, 60, 40, 30)),
  title: { set: {}, frame: fit(44, 30, slab(-S, -BH, FLOOR, 80, 60, 26)), tall: fit(44, 30, slab(-S, -BH, FLOOR, 44, 30, 26), [0, 10, 0, 0]), room: [0.24, 0.1, 1.12, 0.98] },
  beats: [
    { say: "Run a finger along the cover, close to the spine, and it drops into a groove. The groove runs the whole length of the book.", at: "bl", room: [0, 0, 1, 1], set: { yaw: 60, pitch: 46, open: 0 }, frame: fit(60, 46, slab(-S, -BH, -30, 26, 0, 4), [0, 0, 0, 44]), tall: fit(58, 44, slab(-S, -BH, -30, 30, -10, 4)) },
    { say: "From the end, the cover is a stiff board in cloth. At the groove the board stops, and only cloth and paper cross the gap.", at: "tl", room: [0, 0.2, 1, 1], set: { yaw: 0, pitch: 0, open: 0 }, frame: box(-18, 3, 34, -22), tall: box(-7, 6, 24, -40) },
    { say: "The board can't bend, but the cloth in the gap can.", size: "l", at: "r", set: { yaw: 0, pitch: 0, open: 68 }, frame: box(-24, 62, 62, -26), tall: box(-22, 62, 44, -30) },
    { say: "The cover goes all the way over, until its edge rests on the table. The coral page beside it has not moved.", at: "tl", set: { yaw: 0, pitch: 0, open: 204, desk: 1 }, frame: box(-97, 30, 72, -56), tall: box(-92, 74, 20, -60) },
    { say: "Now take the gap away. The board sits tight against the spine, and there is no groove.", at: "tl", room: [0, 0.2, 1, 1], set: { yaw: 0, pitch: 0, open: 0, gap: 0 }, frame: box(-18, 3, 34, -22), tall: box(-7, 6, 24, -40) },
    { say: "The board is thick, so its inside corner swings up as it turns. The paper stuck to it has no slack, and it drags the first pages up.", at: "tr", room: [0, 0, 1, 1], set: { yaw: 0, pitch: 0, open: 152, gap: 0 }, frame: box(-32, 23, 32, -17), tall: box(-22, 26, 22, -26) },
    { say: "Put the gap back and the cloth and paper have length to spare. The corner makes the same swing, and the pages stay flat.", at: "l", set: { yaw: 0, pitch: 0, open: 152 }, frame: box(-34, 22, 34, -20), tall: box(-24, 26, 22, -26) },
  ],
  play: { say: "Slide the board toward the spine. Find the smallest gap that lets the cover open all the way without lifting a page.", at: "bl", on: "edge", set: { yaw: 0, pitch: 0, open: 112, gap: GAP, desk: 1 }, frame: box(-66, 62, 104, -56), tall: box(-50, 84, 50, -62) },
  handles: [
    { key: "open", min: 0, max: 204, label: "How far the cover is open, in degrees", value: (s) => `${s.open < 1 ? "Shut" : `Open ${Math.round(s.open)} degrees`}, and ${lies(s)}`, from: 8, at: (s) => grip(s, 46) },
    { key: "gap", min: 0, max: 12, label: "The gap between the board and the spine", value: (s) => `${s.gap < 0.2 ? "No gap" : `A gap ${Math.abs(s.gap / T - 1) < 0.05 ? "as" : `${(s.gap / T).toFixed(1)} times as`} wide as the board is thick`}, and ${lies(s)}`, from: 8, at: (s) => grip(s, 13), drag: (p, s) => { let b = s.gap, d = 1e9; for (let v = 0; v <= 12; v += 0.25) { const q = grip({ ...s, gap: v }, 13), e = hyp(q[0] - p[0], q[1] - p[1]); if (e < d) [b, d] = [v, e]; } return b; } },
  ],
  thumb: 0, strip: [2, 4, 6, 7],
  draw(g, s, env) {
    const { look } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), m = solve(s), P3 = ([x, z], y) => [x, y, z], solid = phase(s.pitch, 0, 10), table = 1 - phase(s.pitch, 0, 16);
    if (table > 0) { const [x0, , x1, y1] = env.view; const top = -FLOOR + 0.9 + 110 * (1 - phase(s.desk, 0, 1)); g.rect(x0 - 5, top, x1 - x0 + 10, Math.max(1, y1 - top + 40), { fill: look.edge, alpha: table }); g.shadow([46, -FLOOR + 1.6], 70, 3, 0.7 * table * phase(s.desk, 0.7, 1)); } // the table comes up from below when the book needs it
    if (solid > 0) soft(w, look, [-S, -BH, LONG + GAP, BH], FLOOR - 1, { soft: 26, strength: 0.6 * solid });
    const cap = (y, what, layer) => w.decal([0, y, 0], [1, 0, 0], [0, 0, -1], () => section(g, look, s, m, what), { layer });
    if (solid > 0) {
      const quad = (pts, n, color, layer, art) => w.paint(pts[0], () => { const fill = w.tone(n, color); g.poly(pts.map((p) => w.p(p)), { fill, stroke: look.edge, width: 1.1 }); art?.(fill); }, { layer });
      quad([P3([0, -T], -PH), P3([100, -T], -PH), P3([100, -T], PH), P3([0, -T], PH)], [0, 0, 1], shade(look.sheet, -0.2), 0.5); // the first page, in the shade of the cover
      quad([P3([GAP, FLOOR + T], -BH), P3([GAP + LONG, FLOOR + T], -BH), P3([GAP + LONG, FLOOR + T], BH), P3([GAP, FLOOR + T], BH)], [0, 0, 1], look.cloth, 0.2);
      const C = [[-S, 0.4], ...m.gapCloth.map(([x, z]) => [x + 0.45 * -m.n[0], z + 0.45 * -m.n[1]])], bow = C.map((c, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l]; });
      // the outside: spine, groove, cover
      quad([[-S, -BH, FLOOR - 0.9], [-S, -BH, 0.4], [-S, BH, 0.4], [-S, BH, FLOOR - 0.9]], [-1, 0, 0], look.cloth, 2);
      w.decal([-S, 0, FLOOR / 2], [0, -1, 0], [0, 0, -1], () => { weave(g, look, [-BH, FLOOR / 2, BH, -FLOOR / 2], { color: look.cloth }); const z = -FLOOR / 2; g.line([[[-BH + 9, -z], [-BH + 9, z]], [[-BH + 12, -z], [-BH + 12, z]], [[BH - 9, -z], [BH - 9, z]], [[BH - 12, -z], [BH - 12, z]]], { stroke: shade(look.thread, -0.05), thick: 0.9, cap: "butt" }); g.type("BOOKBINDING", [0, 5.4], 15, { fill: shade(look.thread, -0.05), weight: 600, track: 0.08, anchor: "middle" }); }, { layer: 2.01 });
      w.paint([0, 0, 0], () => { for (let i = C.length - 2; i >= 0; i--) { const n = bow[i].map((v, k) => (v + bow[i + 1][k]) / 2), fill = w.tone(n, look.cloth), q = [P3(C[i], -BH), P3(C[i + 1], -BH), P3(C[i + 1], BH), P3(C[i], BH)].map((p) => w.p(p)); if (n[0] * w.eye[0] + n[2] * w.eye[2] > -0.02) g.poly(q, { fill: n[0] > 0.1 ? shade(fill, -0.5 * n[0]) : fill, stroke: n[0] > 0.1 ? shade(fill, -0.5 * n[0]) : fill, width: 0.8 }).line(range(1, () => [q[0], q[3]]), { stroke: shade(fill, -0.4), width: 0.6, alpha: 0.4 }); } }, { layer: 2.1 });
      const M = (t, y) => P3(m.at(t, -0.9), y); quad([M(0, -BH), M(LONG + 0.9, -BH), M(LONG + 0.9, BH), M(0, BH)], [-m.n[0], 0, -m.n[1]], look.cloth, 2.2);
      w.decal(M(LONG / 2, 0), [m.e[0], 0, m.e[1]], [0, -1, 0], () => { const h = LONG / 2; weave(g, look, [-h, -BH, h, BH], { color: look.cloth }); g.rect(-h + 9, -BH + 9, 2 * h - 18, 2 * BH - 18, { stroke: shade(look.thread, -0.05), thick: 1 }).rect(-h + 12, -BH + 12, 2 * h - 24, 2 * BH - 24, { stroke: shade(look.thread, -0.05), thick: 0.4 }); }, { layer: 2.21 });
    }
    cap(-PH, "pages", 1); cap(-BH, "cover", 3);
    w.done();
  },
  notes: {
    answer: "The groove is a gap with no board in it. A cover board is stiff and thick, so it cannot fold. The cloth and paper in the gap can, and they give the board room to swing over. Without the gap, opening the cover would drag on the first pages and could tear them from the spine.",
    meet: [
      ["Cracked hinges", "Booksellers use the words for a book whose paper has split along the inside of this gap. It is one of the first things a buyer looks for."],
      ["Pizza boxes", "The lid of a cardboard box turns on a crushed line, where the board is thin enough to bend. A hardcover leaves the board out completely."],
      ["New hardcovers", "Open both covers before you start reading, then a few pages at a time from each end. It loosens the cloth and glue little by little."],
      ["Ring binders", "Many have the same build: three stiff panels in one plastic skin, with two bare strips of plastic where it folds."],
    ],
    number: ["6 mm", "A common width for the gap, about a quarter of an inch. Thicker boards need a wider one."],
    wrong: ["The groove is there for decoration.", "It is the only part of the cover that can bend. Fill it with board and the book fights you every time you open it."],
    about: { name: "Bookbinding", wiki: "https://en.wikipedia.org/wiki/Bookbinding" }, see: ["bookbinding/case", "objects/door-latch", "body/joints", "mechanics/leverage"],
  },
};
