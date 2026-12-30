import { clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { MOVES, TREE, box, cast, moved, prism, ringLine, timbers } from "./parts.mjs";
import { cam, shot, trim } from "./_grain.mjs";

// One cherry log, 250 across. Outlines are [y, z] as seen from its end. Fresh wood dries from about 30 to 8 percent water: 22 points.
const BARK = ringLine(TREE, TREE.bark, 0, 44), CLEAR = ringLine(TREE, 113, 0, 52), LEN = 400, PITCH = 27, HALF = 12, STICK = 22, FLOOR = -157, POINTS = -22, TIMES = 3;
const slab = (poly, a, b) => trim(trim(poly, 0, 1, b), 0, -1, -a), upright = (poly, a, b) => trim(trim(poly, 1, 0, b), -1, 0, -a);
/** A board as thin columns, so that it can bend. */
const columns = (poly, x0, x1, n = 12) => { const ys = poly.map((p) => p[0]), lo = Math.min(...ys), hi = Math.max(...ys); return range(n, (i) => upright(poly, lerp(lo, hi, i / n), lerp(lo, hi, (i + 1) / n))).filter((q) => q.length > 2).map((q) => prism(q, "x", x0, x1)); };
/** How a board whose middle was z0 above the heart shrinks and bends. Through the heart itself the two sides bend opposite ways and cancel. */
const dried = (z0, k, times = TIMES) => {
  if (k < 0.002) return undefined;
  const M = (z) => moved(POINTS * k, { rings: TREE, hold: [0, z], times }); if (Math.abs(z0) >= 40) return M(z0);
  const A = M(40), B = M(-40), t = (z0 + 40) / 80; return ([x, y, z]) => { const a = A([x, y, z - z0 + 40]), b = B([x, y, z - z0 - 40]); return [x, lerp(b[1], a[1], t), z0 + lerp(b[2] + 40, a[2] - 40, t)]; };
};
const SHAPES = range(9, (n) => slab(BARK, (n - 4) * PITCH - HALF - (n ? 0 : 9), (n - 4) * PITCH + HALF + (n === 8 ? 9 : 0))), BOARDS = SHAPES.map((q, n) => ({ blocks: columns(q, 0, LEN, n % 8 ? 9 : 6), rings: TREE }));
const cross = (x, y0, y1, z0, z1) => [prism([[y0, z0], [y1, z0], [y1, z1], [y0, z1]], "x", x, x + 24)], STICKS = range(8, () => [30, 330].map((x) => ({ blocks: cross(x, -64, 64, 0, STICK), wood: "maple" }))), BEARERS = [24, 324].map((x) => ({ blocks: [box(x, x + 36, -96, 96, FLOOR, -125)], wood: "walnut" }));
const lift = (n, cuts) => range(n, (b) => b).reduce((z, b) => z - 3 + (STICK + 3) * phase(cuts, 7 - b, 7.5 - b), 0);

const FINE = ringLine(TREE, TREE.bark, 0, 96), DISC_Y = -660, PIES = range(24, (i) => { const a = Math.PI / 2 + (i / 24) * 2 * Math.PI + (i ? 0 : 2e-4), b = Math.PI / 2 + ((i + 1) / 24) * 2 * Math.PI - (i === 23 ? 2e-4 : 0); return prism(trim(trim(FINE, Math.sin(a), -Math.cos(a), 0), -Math.sin(b), Math.cos(b), 0), "x", 0, 36); }), ROUND = [prism(FINE, "x", 0, 36)], DISC = { blocks: PIES, rings: TREE, at: [0, DISC_Y, FLOOR + 126] };
const CHOCKS = [1, -1].map((k) => ({ blocks: [prism([[k * 34, FLOOR], [k * 92, FLOOR], [k * 92, FLOOR + 32]], "x", 2, 34)], wood: "walnut", at: [0, DISC_Y, 0] }));
const QY = 640, TALLQ = 150, QUARTERS = [[1, 1], [1, -1], [-1, -1], [-1, 1]].flatMap(([a, b]) => { const e = [a * Math.SQRT1_2, b * Math.SQRT1_2], n = [-e[1], e[0]], q = trim(trim(BARK, -a, 0, -1.5), 0, -b, -1.5); return range(7, (i) => i - 3).map((k) => { const p = trim(trim(q, ...n, k * PITCH + HALF), -n[0], -n[1], -(k * PITCH - HALF)); if (p.length < 3) return null; const m = [0, 1].map((i) => p.reduce((s, v) => s + v[i], 0) / p.length); return { k, e, n, m, piece: { blocks: [prism(p, "x", 0, TALLQ)], rings: TREE } }; }).filter(Boolean); });
const FY = 1150, FLAT = { blocks: columns(upright(slab(BARK, 69, 93), -51, 51), 0, LEN), rings: TREE }, QUART = { blocks: columns(upright(slab(BARK, -12, 12), 14, 116), 0, LEN, 6), rings: TREE };
const PY = 1680, WHOLE = { blocks: [prism(FINE, "x", 0, 300)], rings: TREE, at: [0, PY, FLOOR + 127] }, OUT = -165, cutAt = new Map(), snapTo = (z) => Math.round(z / 2) * 2;
const boardAt = (z) => { if (!cutAt.has(z)) { const q = slab(CLEAR, z - 11, z + 11); cutAt.set(z, { q, piece: { blocks: columns(q, OUT, 0), rings: TREE } }); } return cutAt.get(z); };

const O = { yaw: 62, pitch: 17, px: 0, py: 0, pz: 88, cuts: 8, dry: 1, band: 0, crack: 0, b3: 0, b0: 0, quart: 0, face: 0, z0: 58 };
const see = (set, pts, pad, tallPts, tallPad, more) => ({ ...more, set, frame: shot({ ...O, ...set }, pts, pad), tall: shot({ ...O, ...set }, tallPts ?? pts, tallPad ?? pad) });
const stack = [[0, -125, -150], [0, 125, -150], [0, -125, 312], [0, 125, 312]], end = { yaw: 78, pitch: 12 }, ends = (z, h, r) => [[0, -r, z - h], [0, r, z - h], [0, r, z + h]];

export default {
  ask: "Why do some boards warp while others stay flat?",
  opening: O,
  title: see({}, [[0, 125, -60], [0, -125, -60], [0, 0, 330], [230, -125, 100]], [0, 26, 0, 0], [[0, 118, -60], [0, -125, -60], [0, 0, 330]], [0, 90, 20, 0], { at: "bl", room: [0.44, 0.06, 1, 1] }),
  beats: [
    see({ ...end, cuts: 3, dry: 0, band: 1, pz: 30 }, [[0, 125, -157], [0, -125, -157], [0, 0, 210]], [40, 10, 40, 6], [[0, 118, -157], [0, -108, -157], [0, 0, 260]], [4, 30, 0, 6], { say: "A saw runs straight through the log, slice after slice.", at: "r" }),
    see({ ...end, yaw: 70, pitch: 14 }, stack, [0, 40, 170, 0], stack, [14, 40, 50, 10], { say: "Fresh wood is more than a third water. Stacked with sticks between them, the boards dry and bend, all but the middle one. The bend is drawn three times too big.", at: "l" }),
    see({ yaw: 76, pitch: 12, py: DISC_Y, pz: -30 }, [[0, DISC_Y + 125, -157], [0, DISC_Y - 125, -157], [0, DISC_Y, 98]], [20, 14, 20, 0], [[0, DISC_Y + 112, -157], [0, DISC_Y - 108, -157], [0, DISC_Y, 98]], [0, 50, 0, 0], { say: "Drying wood shrinks about twice as much along its rings as across them.", size: "l", at: "r" }),
    see({ yaw: 72, pitch: 14, py: DISC_Y, pz: -30, crack: 1 }, [[0, DISC_Y + 125, -157], [0, DISC_Y - 125, -157], [0, DISC_Y, 98]], [30, 24, 30, 12], [[0, DISC_Y + 126, -157], [0, DISC_Y - 100, -157], [0, DISC_Y, 98]], [4, 50, 0, 0], { say: "The rim of a whole slice gets too short to reach around, so it splits. The gap is drawn at its true size.", at: "r" }),
    see({ yaw: 80, pitch: 11, pz: 235, b3: 1 }, ends(235, 20, 104), [14, 40, 0, 40], ends(235, 40, 98), [0, 30, 0, 10], { say: "Above the heart, a board's upper face follows the rings more closely than its lower face, so it shrinks more. The shorter face pulls the edges up. The blue line is the same board, fresh.", at: "l" }),
    see({ yaw: 80, pitch: 11, pz: 88, b0: 1 }, ends(88, 20, 128), [14, 60, 0, 50], ends(88, 40, 80), [0, 30, 0, 10], { say: "In the middle board the rings stand on edge. Both faces cut across them, so both shrink by the same small amount, and the board stays flat.", at: "l" }),
    see({ yaw: 74, pitch: 60, py: QY, pz: -10, quart: 1 }, [[-190, QY, -7], [190, QY, -7], [0, QY - 190, -7], [0, QY + 190, -7]], [50, 40, 10, 50], [[-165, QY, -7], [165, QY, -7], [0, QY - 165, -7], [0, QY + 165, -7]], [0, 26, 0, 36], { say: "To get more boards like that one, split the log in quarters and saw each quarter toward the heart. It takes longer and wastes more wood, so these boards cost more.", at: "l" }),
    see({ yaw: 74, pitch: 24, py: FY, pz: 60, quart: 1, face: 1 }, [[0, FY + 122, FLOOR], [0, FY - 122, FLOOR], [0, FY, FLOOR + LEN]], [20, 30, 40, 16], undefined, [10, 50, 30, 20], { say: "The face of a board tells you how it will dry. Pointed flames mean the rings lie flat, so one face shrinks more and the board curls. Straight lines mean the rings stand on edge, so both faces shrink alike.", at: "r" }),
  ],
  play: see({ yaw: 64, pitch: 16, py: PY, pz: -30, quart: 1, face: 1 }, [[0, PY + 125, -157], [0, PY - 125, -157], [0, PY, 98], [OUT, PY + 100, -100]], [40, 20, 60, 10], [[0, PY + 108, -157], [0, PY - 88, -157], [0, PY, 98]], [30, 60, 0, 0], { say: "Slide the board up and down the log. Find the one height where it dries flat.", at: "l" }),
  handles: [{ key: "z0", min: -92, max: 92, label: "Where the board is cut, in millimeters above the heart", from: 9, value: (s) => { const z = snapTo(s.z0); return Math.abs(z) < 6 ? "The board goes through the heart, and it stays flat" : `${Math.abs(z)} millimeters ${z > 0 ? "above the heart, and the edges curl up" : "below the heart, and the edges curl down"}`; }, at: (s, env) => cam({ look: env.look }, s).p([OUT, PY, FLOOR + 127 + s.z0]) }],
  buttons: [{ name: "dry", label: "Dry it again", from: 9, lasts: 2.4 }],
  thumb: 0, strip: [2, 4, 5, 8],
  draw(g, s, env) {
    const { look, view, since } = env; let w = cam(g, s); const on = (y) => { const a = w.p([0, y + 330, 0])[0], b = w.p([420, y - 330, 0])[0]; return b > view[0] && a < view[2]; }, ring = (q, x, at, a = 1) => g.poly(q.map(([y, z]) => w.p([x + at[0], y + at[1], z + at[2]])), { stroke: look.chalk, width: 2.4, alpha: a }), blue = (q, x, at) => g.poly(q.map(([y, z]) => w.p([x + at[0], y + at[1], z + at[2]])), { fill: look.chalk, stroke: shade(look.chalk, -0.35), width: 1 });
    if (on(0)) {
      const boards = BOARDS.map((b, n) => { const z = (n - 4) * PITCH; return { ...b, at: [0, 0, lift(n, s.cuts)], warp: dried(z, s.dry * phase(s.dry, 0.06 * Math.abs(n - 4), 0.76 + 0.06 * Math.abs(n - 4))) }; });
      const sticks = STICKS.flatMap((two, b) => { const k = phase(s.cuts, 7.5 - b, 8 - b), open = phase(s.cuts, 7 - b, 7.5 - b); return k <= 0 ? [] : two.map((t) => ({ ...t, at: [0, -900 * (1 - k), (b - 3.5) * PITCH + lift(b, s.cuts) - STICK / 2 + STICK / 2 * open], gap: b })); });
      const z3 = lift(7, s.cuts), z0 = lift(4, s.cuts);
      cast(w, look, [...BEARERS, BOARDS[0], ...boards.slice(3, 6)], FLOOR, { soft: 30 }).done();
      if (s.b3 > 0) g.with({ alpha: s.b3 }, () => blue(SHAPES[7], 0, [0, 0, z3])); if (s.b0 > 0) g.with({ alpha: s.b0 }, () => blue(SHAPES[4], 0, [0, 0, z0]));
      boards.forEach((b, n) => { if (n && n < 5) b.over = sticks.filter((t) => t.gap === n - 1); });
      timbers(w, look, [...BEARERS, ...boards, ...sticks]).done();
      if (s.b3 > 0) ring(SHAPES[7], 0, [0, 0, z3], s.b3); if (s.b0 > 0) ring(SHAPES[4], 0, [0, 0, z0], s.b0);
      if (s.band > 0) bandsaw(w, look, 12.8 + lift(4, s.cuts), 2600 * (1 - s.band) ** 1.5, g);
    }
    if (on(DISC_Y)) {
      const pieces = [{ ...DISC, blocks: s.crack > 0.002 ? PIES : ROUND, warp: s.crack > 0.002 ? moved(POINTS * s.crack, { rings: TREE, hold: [0, -126] }) : undefined }, ...CHOCKS];
      cast(w, look, pieces, FLOOR, { soft: 18 }).done(); if (s.crack > 0.002) blue(FINE, 0.2, DISC.at); timbers(w, look, pieces).done(); if (s.crack > 0.002) { split(w, look, DISC.at, pieces[0].warp, g); ring(FINE, 0, DISC.at, clamp(s.crack * 8)); }
      pulls(w, look, DISC.at, g);
    }
    w = cam(g, { ...s, py: s.py + 260 * s.face }); // the quarters move off as the two boards arrive
    if (s.quart > 0 && on(QY)) {
      const a = phase(s.quart, 0.35, 0.8), b = phase(s.quart, 0.6, 1), list = QUARTERS.map(({ k, e, n, m, piece }) => { const y = e[0] * 58 * a + n[0] * 5 * k * b, z = e[1] * 58 * a + n[1] * 5 * k * b; return { ...piece, at: [-z, QY + y, FLOOR], turn: [["y", -90]], warp: b > 0.002 ? moved(POINTS * b, { rings: TREE, hold: m, times: TIMES }) : undefined }; });
      cast(w, look, list, FLOOR, { soft: 16 }).done(); timbers(w, look, list).done();
    }
    w = cam(g, { ...s, py: s.py - 200 * (1 - s.face) });
    if (s.quart > 0 && on(FY)) {
      const list = [{ ...FLAT, at: [81, FY + 64, FLOOR], turn: [["y", -90]], warp: dried(81, 1) }, { ...QUART, at: [0, FY - 129, FLOOR], turn: [["y", -90]], warp: moved(POINTS, { rings: TREE, hold: [65, 0], times: TIMES }) }];
      cast(w, look, list, FLOOR, { soft: 26, strength: 0.34 * phase(s.face, 0.15, 0.7) }).done(); timbers(w, look, list).done();
    }
    w = cam(g, s);
    if (s.quart > 0 && on(PY)) {
      const z = snapTo(s.z0), k = smooth(clamp((since?.dry ?? 9) / 2.2)), { q, piece } = boardAt(z), at = WHOLE.at, board = { ...piece, at, warp: dried(z, k) };
      cast(w, look, [WHOLE, board], FLOOR, { soft: 26, strength: 0.34 * phase((s.py - FY) / (PY - FY), 0.05, 0.45) }).done(); timbers(w, look, [WHOLE]).done();
      const hole = q.map(([y, h]) => w.p([-0.3, y + at[1], h + at[2]])); g.poly(hole, { fill: mix(look.walnut, look.edge, 0.72), stroke: look.edge, width: 1.3 });
      blue(q, OUT, at); timbers(w, look, [board]).done(); if (k > 0.01) ring(q, OUT, at, clamp(k * 8));
    }
  },
  notes: {
    answer: "Drying wood shrinks about twice as much along its growth rings as across them. In a flatsawn board, cut from the side of a log, one face follows the rings more closely than the other, so it shrinks more and the board curls. In a quartersawn board, cut through the heart, the rings stand on edge, both faces shrink alike, and it stays flat.",
    meet: [["Violins and guitars", "The thin spruce top is cut with the rings standing on edge, so it keeps its shape and stays stiff. Look for fine, straight lines a millimeter or two apart."], ["Oak furniture", "Oak sawn toward the heart shows silvery flecks. They are the rays, sheets of cells that run from the heart to the bark."], ["Wine barrels", "Oak staves are split or sawn toward the heart. The rays then lie across the wine's way out and help the barrel hold."], ["Firewood", "The cracks in the end of a dry log all point at the heart, because the rim shrank more than the middle would let it."]],
    number: ["2×", "How much more cherry shrinks along its rings than across them: about 7 percent against 4, from fresh to fully dry."],
    wrong: ["A board warps because it got wet.", "It warps as it dries, too. Even a well-cut board curls if its rings lie flat, because one face shrinks more than the other."],
    about: { name: "Quarter sawing", wiki: "https://en.wikipedia.org/wiki/Quarter_sawing" }, see: ["joinery/wood-movement", "joinery/breadboard-end", "joinery/frame-and-panel"],
  },
};

/** The split in the slice, filled with chalk: its far wall, seen at a slant, is darker. */
function split(w, look, at, warp, g) {
  const rim = Math.hypot(...FINE.reduce((a, b) => (Math.abs(Math.atan2(a[1], a[0]) - Math.PI / 2) < Math.abs(Math.atan2(b[1], b[0]) - Math.PI / 2) ? a : b))), P = (r, e, x) => { const a = Math.PI / 2 + e * 3e-4, q = warp([x, r * Math.cos(a), r * Math.sin(a)]); return w.p(q.map((v, i) => v + at[i])); }, along = (e, x) => range(15, (i) => P((rim * i) / 14, e, x));
  const left = along(-1, 0), right = along(1, 0), open = [...left, ...[...right].reverse()];
  g.poly(open, { fill: look.chalk }).with({ clip: open }, () => g.poly([...left, ...along(-1, 36).reverse()], { fill: mix(look.chalk, look.edge, 0.2), stroke: look.edge, width: 1 })).line([left, right], { stroke: look.edge, width: 1.3 });
}
/** How much the wood shrinks along a ring and across the rings: two pairs of arrows, their lengths in the true proportion. */
function pulls(w, look, at, g) {
  const R = 76, long = 50, short = (long * MOVES.cherry.r) / MOVES.cherry.t, P = (q, a) => w.p([at[0] - 0.5, at[1] + q * Math.cos(a), at[2] + q * Math.sin(a)]), side = Math.PI;
  const both = (pts) => { for (const [stroke, thick] of [[look.glue, 9.5], [look.chalk, 5.5]]) { const n = pts.length, a = pts[n - 2], b = pts[n - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], x = (thick - 5.5) / 2, H = 12 + 2.2 * x, W = 8.5 + 1.5 * x, t = [b[0] + u[0] * x * 1.6, b[1] + u[1] * x * 1.6], c = [t[0] - u[0] * H, t[1] - u[1] * H]; g.line([...pts.slice(0, -Math.ceil(n * 0.2)), [c[0] + u[0] * 4, c[1] + u[1] * 4]], { stroke, thick, cap: "butt" }).poly([t, [c[0] - u[1] * W, c[1] + u[0] * W], [c[0] + u[1] * W, c[1] - u[0] * W]], { fill: stroke }); } };
  for (const e of [-1, 1]) { both(range(21, (i) => P(R, side + e * (5 + (1 - i / 20) * long) / R))); both(range(6, (i) => P(60 + e * (5 + (1 - i / 5) * short), 0))); }
}
/** The blade of a band saw, lying flat, about to enter the end of the log. It runs off both sides of the page. */
function bandsaw(w, look, z, off, g) {
  const x0 = -46, x1 = -7, y0 = -1300 - off, y1 = 1300 - off, steel = mix(look.steel, look.sapwood, 0.1), T = 14, n = Math.round((y1 - y0) / T);
  const teeth = range(n, (i) => { const y = y0 + i * T; return [[x1 + 7, y, z], [x1, y + 3, z], [x1, y + T, z]]; }).flat();
  w.paint([x0, 0, z], () => { const p = [[x0, y1, z], [x0, y0, z], ...teeth].map(w.p); g.poly(p, { fill: g.linear(w.p([x0, 0, z]), w.p([x1 + 7, 0, z]), [[0, shade(steel, -0.1)], [0.4, shade(steel, 0.35)], [1, steel]]), stroke: look.edge, width: 1.1 }); g.poly([[x0, y0, z], [x0, y1, z], [x0, y1, z - 1.8], [x0, y0, z - 1.8]].map(w.p), { fill: shade(steel, -0.35), stroke: look.edge, width: 0.9 }); }).done();
}
