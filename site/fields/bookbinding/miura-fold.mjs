// A map folded into parallelograms that stay stiff and flat. The whole fold has one freedom, so one number (c, below) sets every crease.
// i counts across the straight creases, j up along them. a and b are the sides of one parallelogram.
import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, phase, range, rad, through, wobble, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

const COLS = 7, ROWS = 6, A = 46, B = 56, WIDE = COLS * B, HIGH = ROWS * A + 14;

/** The exact shape of the fold. lean: how far the zigzag creases lean, in degrees. c runs from 1 (flat) to 0 (shut). */
const cell = (lean, c) => { const t = 1 / Math.tan(rad(lean)), k = Math.sqrt(1 + c * c * t * t), n = Math.sqrt(1 - c * c) * Math.cos(rad(lean)); return { S: (B * c * t) / k, V: B / k, L: A * Math.sqrt(Math.max(0, 1 - n * n)), H: A * n }; };
const corner = (q) => [COLS * q.S, ROWS * q.L + (COLS % 2) * q.V];
/** pull: 0 shut to 1 flat, measured as the distance the far corner has traveled, so the corner moves evenly under a finger. */
const memo = new Map();
function track(lean) {
  const key = lean.toFixed(3); if (memo.has(key)) return memo.get(key);
  const list = range(241, (i) => { const c = (i / 240) ** 4; return { c, p: corner(cell(lean, c)), d: 0 }; });
  for (let i = 1; i < list.length; i++) list[i].d = list[i - 1].d + Math.hypot(list[i].p[0] - list[i - 1].p[0], list[i].p[1] - list[i - 1].p[1]);
  if (memo.size > 60) memo.clear(); memo.set(key, list); return list;
}
function shape(lean, pull) {
  const list = track(lean), d = list.at(-1).d * clamp(pull, 0.012, 1), i = Math.max(1, list.findIndex((q) => q.d >= d - 1e-9)), a = list[i - 1], b = list[i];
  return cell(lean, lerp(a.c, b.c, (d - a.d) / (b.d - a.d || 1)));
}
const node = (q, i, j, off = [0, 0]) => [off[0] + i * q.S, off[1] + j * q.L + (i % 2) * q.V, (j % 2) * q.H];

// ---- The map itself, drawn once on the flat sheet: x to the right, y down from the top edge.
const blob = (cx, cy, rx, ry, seed, n = 26, k = 1) => through(range(n, (i) => { const t = (i / n) * TAU, r = 1 + 0.2 * wobble(3 + 1.9 * Math.cos(t) + seed, 4) + 0.16 * wobble(9 + 2.3 * Math.sin(t) - seed, 8) + 0.05 * (hash(i, seed) - 0.5); return [cx + rx * k * r * Math.cos(t), cy + ry * k * r * Math.sin(t)]; }), 5, true);
const box = (pts, m = 3) => { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]); return [Math.min(...x) - m, Math.min(...y) - m, Math.max(...x) + m, Math.max(...y) + m]; };
const ITEMS = (() => {
  const out = [], add = (pts, draw, m) => out.push({ box: box(pts, m), draw });
  const shores = [[338, 70, 30, 24, 5], [338, 222, 24, 30, 9], [44, 48, 20, 14, 12]];
  for (const k of [1.2, 1.11]) for (const [x, y, rx, ry, s] of shores) { const p = blob(x, y, rx + 60 * (k - 1), ry + 60 * (k - 1), s); add(p, (g, c) => g.poly(p, { stroke: c.coast, thick: 0.5, alpha: 0.55 })); }
  const main = through([[62, 128], [78, 102], [70, 82], [92, 66], [118, 72], [136, 54], [166, 48], [186, 60], [178, 78], [198, 84], [214, 62], [244, 58], [268, 74], [262, 94], [286, 108], [298, 134], [284, 150], [290, 172], [268, 190], [258, 214], [236, 208], [226, 226], [204, 240], [184, 230], [160, 236], [148, 218], [122, 224], [96, 212], [104, 192], [80, 184], [58, 162]], 6, true), mc = [178, 144];
  for (const [i, k] of [1.16, 1.085].entries()) { const p = main.map(([x, y], n) => [mc[0] + (x - mc[0]) * k + (hash(n >> 2, 3) - 0.5) * (1.6 - i), mc[1] + (y - mc[1]) * k]); add(p, (g, c) => g.poly(p, { stroke: c.coast, thick: 0.5, alpha: 0.55 })); }
  add(main, (g, c) => g.poly(main, { fill: c.land, stroke: c.ink, thick: 0.9 }));
  for (const [x, y, rx, ry, s] of shores) { const p = blob(x, y, rx, ry, s); add(p, (g, c) => g.poly(p, { fill: c.land, stroke: c.ink, thick: 0.9 })); }
  for (const [x, y, rx, ry, s, n] of [[134, 122, 46, 34, 21, 5], [226, 170, 36, 26, 33, 4], [336, 74, 20, 14, 41, 2]]) for (let k = 0; k < n; k++) { const p = blob(x, y, rx, ry, s, 18, 1 - (k * 0.8) / n); add(p, (g, c) => g.poly(p, { fill: c.hill, stroke: c.line, thick: 0.5 })); }
  const river = through([[142, 132], [160, 150], [158, 172], [178, 186], [180, 206], [196, 238]], 8), rail = through([[74, 156], [112, 176], [150, 164], [196, 142], [232, 112], [274, 112]], 8);
  add(river, (g, c) => g.line(river, { stroke: c.sea, thick: 3 }).line(river, { stroke: c.ink, thick: 0.4, alpha: 0.6 }));
  for (const r of [[[66, 150], [104, 150], [150, 152], [190, 128], [214, 98], [226, 66]], [[190, 128], [240, 134], [290, 146]], [[104, 150], [96, 182], [128, 218]], [[318, 80], [336, 88], [352, 74]], [[240, 134], [252, 176], [236, 206]]]) { const p = through(r, 8); add(p, (g, c) => g.line(p, { stroke: c.ink, thick: 3.4, cap: "round" }).line(p, { stroke: c.road, thick: 2.2, cap: "round" })); }
  add(rail, (g, c) => g.line(rail, { stroke: c.ink, thick: 0.7 }).line(rail, { stroke: c.ink, thick: 2.6, dash: [0.7, 3.4], cap: "butt" }));
  for (const [x, y, n] of [[190, 122, 26], [100, 146, 14], [244, 136, 10], [336, 86, 6]]) { const p = range(n, (i) => [x + (i % 6) * 4.6 - 12 + 1.4 * hash(i, x), y + Math.floor(i / 6) * 4.4 - 9 + 1.2 * hash(i, y), 2.2 + 1.4 * hash(i, 3)]); add(p, (g, c) => p.forEach(([u, v, k]) => g.rect(u, v, k, 2.6, { fill: c.ink })), 6); }
  const rose = [330, 146]; add([[rose[0] - 22, rose[1] - 26], [rose[0] + 22, rose[1] + 22]], (g, c) => { g.circle(rose, 15, { stroke: c.ink, thick: 0.6 }).circle(rose, 13.4, { stroke: c.ink, thick: 0.3 }); for (let k = 0; k < 8; k++) { const t = (k * TAU) / 8, r = k % 2 ? 9 : 19, u = [Math.sin(t), -Math.cos(t)], v = [Math.cos(t) * 2.6, Math.sin(t) * 2.6]; g.poly([rose, [rose[0] + u[0] * r * 0.24 + v[0], rose[1] + u[1] * r * 0.24 + v[1]], [rose[0] + u[0] * r, rose[1] + u[1] * r]], { fill: c.ink }).poly([rose, [rose[0] + u[0] * r * 0.24 - v[0], rose[1] + u[1] * r * 0.24 - v[1]], [rose[0] + u[0] * r, rose[1] + u[1] * r]], { fill: c.land, stroke: c.ink, thick: 0.4 }); } });
  const x1 = WIDE - 8, y1 = HIGH - 8;
  add([[0, 0], [WIDE, HIGH]], (g, c) => { g.rect(8, 8, x1 - 8, y1 - 8, { stroke: c.ink, thick: 1 }).rect(5.6, 5.6, x1 - 3.2, y1 - 3.2, { stroke: c.ink, thick: 0.4 }); for (let k = 1; k < 6; k++) g.line([[8 + (k * (x1 - 8)) / 6, 8], [8 + (k * (x1 - 8)) / 6, y1]], { stroke: c.ink, thick: 0.3, alpha: 0.5 }); for (let k = 1; k < 5; k++) g.line([[8, 8 + (k * (y1 - 8)) / 5], [x1, 8 + (k * (y1 - 8)) / 5]], { stroke: c.ink, thick: 0.3, alpha: 0.5 }); });
  "ABCDEF".split("").forEach((t, k) => { const x = 8 + ((k + 0.5) * (x1 - 8)) / 6; add([[x, 15]], (g, c) => g.type(t, [x, 15], 7, { fill: c.ink, weight: 600 }), 7); });
  "12345".split("").forEach((t, k) => { const y = 8 + ((k + 0.5) * (y1 - 8)) / 5; add([[14, y]], (g, c) => g.type(t, [14, y], 7, { fill: c.ink, weight: 600 }), 7); });
  add([[40, 250], [150, 280]], (g, c) => g.type("South Sound", [92, 264], 12, { fill: c.ink, italic: true, track: 1.5 }), 6);
  add([[160, 20], [330, 48]], (g, c) => g.type("The Narrows", [272, 34], 12, { fill: c.ink, italic: true, track: 1.5 }), 6);
  return out;
})();
const colors = (look, coral) => coral ? { sheet: look.sheet, sea: look.sheet, land: mix(look.sheet, look.paper, 0.72), hill: mix(look.sheet, look.paper, 0.56), line: shade(look.sheet, -0.12), coast: look.paper, road: look.paper, ink: look.print, back: mix(look.sheet, look.paper, 0.16) }
  : { sheet: look.paper, sea: mix(look.paper, look.cloth, 0.34), land: look.paper, hill: mix(look.paper, look.board, 0.28), line: mix(look.paper, look.board, 0.8), coast: look.paper, road: look.paper, ink: mix(look.print, look.paper, 0.12), back: shade(look.paper, -0.06) };

/** The outline around a handful of points. */
const around = (pts) => { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), side = (l) => { const o = []; for (const p of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) <= (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0])) o.pop(); o.push(p); } return o.slice(0, -1); }; return [...side(s), ...side(s.reverse())]; };
/** One folded map. marks: 0 to 1 lights up the zigzag creases, straight: the straight ones. */
function map(w, look, env, { lean, pull, off, coral, marks = 0, straight = 0, dots = 0 }) {
  const g = w.g, q = shape(lean, pull), c = colors(look, coral), Sf = B * Math.cos(rad(lean)), Vf = B * Math.sin(rad(lean)), v = env.view, far = 40;
  const P = range(COLS + 1, (i) => range(ROWS + 1, (j) => node(q, i, j, off))), Q = P.map((r) => r.map(w.p));
  const xs = Q.flat().map((p) => p[0]), ys = Q.flat().map((p) => p[1]); if (v && (Math.max(...xs) < v[0] - far || Math.min(...xs) > v[2] + far || Math.max(...ys) < v[1] - far || Math.min(...ys) > v[3] + far)) return;
  if (dots > 0.01) for (let j = 1; j < ROWS; j += 2) for (let i = 1; i < COLS; i++) w.paint(P[i][j], () => g.circle(Q[i][j], 3.1 * dots, { fill: look.thread, stroke: look.edge, width: 1.2 }), { nudge: -4 });
  const LS = [w.light[0] / w.light[2], w.light[1] / w.light[2]];
  for (const k of [0.4, 0.75, 1.15]) w.paint([0, 0, 0], () => { const e = 6 + q.H * 0.5; const foot = [node(q, 0, 0, off), node(q, COLS, 0, off), node(q, COLS, ROWS, off), node(q, 0, ROWS, off)]; g.poly(around([0, e * k].flatMap((d) => foot.map(([x, y], i) => w.p([x - LS[0] * d + (i === 1 || i === 2 ? 2 : -2), y - LS[1] * d, 0])))), { fill: look.shadow, alpha: 0.24 }); }, { layer: -2 });
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) {
    const a = P[i][j], b = P[i + 1][j], d = P[i][j + 1], e = P[i + 1][j + 1], quad = [Q[i][j], Q[i + 1][j], Q[i + 1][j + 1], Q[i][j + 1]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]; const nl = Math.hypot(...n) || 1; n = n.map((k) => k / nl);
    const front = w.faces(n), m = n.map((k) => (front ? k : -k)), lit = m[0] * w.light[0] + m[1] * w.light[1] + m[2] * w.light[2], mid = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + d[2]) / 2];
    w.paint(mid, () => {
      g.poly(quad, { fill: front ? c.sheet : c.back, stroke: front ? c.sheet : c.back, width: 0.8 });
      if (front) {
        // where this parallelogram's piece of the flat map lands: x' and y' of the flat sheet, carried onto the page
        const cy = [(quad[3][0] - quad[0][0]) / A, (quad[3][1] - quad[0][1]) / A], s = i % 2 ? -Vf : Vf, cx = [(quad[1][0] - quad[0][0] - s * cy[0]) / Sf, (quad[1][1] - quad[0][1] - s * cy[1]) / Sf], area = Math.abs(cx[0] * cy[1] - cx[1] * cy[0]);
        if (area > 4e-3) {
          const x0 = i * Sf, y0 = j * A + (i % 2) * Vf, top = ROWS * A + Vf, X = Sf * COLS / WIDE, lo = Math.min(y0, y0 + s), hi = Math.max(y0, y0 + s) + A;
          g.with({ clip: quad }, () => { const px = g.px; g.ctx.transform(cx[0] * X, cx[1] * X, -cy[0], -cy[1], quad[0][0] - x0 * cx[0] + (top - y0) * cy[0], quad[0][1] - x0 * cx[1] + (top - y0) * cy[1]); g.px = px / Math.sqrt(area); const bx = [x0 / X, top - hi, (x0 + Sf) / X, top - lo]; if (!coral) g.rect(8, 8, WIDE - 16, HIGH - 16, { fill: c.sea }); for (const it of ITEMS) if (it.box[0] < bx[2] && it.box[2] > bx[0] && it.box[1] < bx[3] && it.box[3] > bx[1]) it.draw(g, c); g.px = px; });
        }
      }
      const k = clamp((lit + 0.35) / 1.35), sh = lerp(-0.46, 0.2, k);
      g.poly(quad, { fill: sh < 0 ? look.shadow : look.paper, alpha: sh < 0 ? -sh * (coral ? 1.3 : 0.85) : sh * 0.7 });
      const ed = [[quad[0], quad[1], j], [quad[3], quad[2], j + 1]], es = [[quad[0], quad[3], i], [quad[1], quad[2], i + 1]];
      for (const [p, r, z] of ed) { g.line([p, r], { stroke: look.edge, width: z === 0 || z === ROWS ? 1.3 : 0.9, alpha: z === 0 || z === ROWS ? 1 : 0.75 }); if (marks > 0.01 && z > 0 && z < ROWS) g.line([p, r], { stroke: look.edge, thick: 3.6, alpha: marks * 0.8 }).line([p, r], { stroke: look.thread, thick: 2.4, alpha: marks }); }
      for (const [p, r, z] of es) { g.line([p, r], { stroke: look.edge, width: z === 0 || z === COLS ? 1.3 : 0.9, alpha: z === 0 || z === COLS ? 1 : 0.75 }); if (straight > 0.01 && z > 0 && z < COLS) g.line([p, r], { stroke: look.edge, thick: 2.6, alpha: straight * 0.8 }).line([p, r], { stroke: look.ink, thick: 1.5, alpha: straight }); }
    });
  }
}
/** A frame whose left edge is the left side of the sheet. */
const fromLeft = (set, up, [wide, high]) => { const s = { ...opening, ...set }, w = view(s, false), q = shape(s.lean, s.pull), x = Math.min(...range(ROWS + 1, (j) => w.p(node(q, 0, j))[0])), y = w.p(node(q, 3, up))[1]; return [x - 3, y - high / 2, wide, high]; };
/** The path the far corner takes over the table, dotted ahead of the sheet, which covers the part already done. */
function trail(w, look, lean, off, show) {
  if (show < 0.01) return;
  const q = track(lean).map((k) => [off[0] + k.p[0], off[1] + k.p[1], 0]);
  w.paint([0, 0, 0], () => { const p = q.map(w.p), g = w.g; g.line(p, { stroke: look.thread, thick: 2.6, dash: [0.1, 7], cap: "round", alpha: show }); const e = p.at(-1), b = p.at(-8), l = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, u = [(e[0] - b[0]) / l, (e[1] - b[1]) / l]; g.poly([[e[0] + u[0] * 5, e[1] + u[1] * 5], [e[0] - u[0] * 8 - u[1] * 6, e[1] - u[1] * 8 + u[0] * 6], [e[0] - u[0] * 8 + u[1] * 6, e[1] - u[1] * 8 - u[0] * 6]], { fill: look.thread, alpha: show }); }, { layer: -1 });
}

// the ordinary map lies beside the other one, close by at first and a little farther off once it is open. The T's are for a phone, where the long side runs down the page.
const OLD0 = [-570, -170], OLD = [-660, -170], OLD0T = [-50, -260], OLDT = [-50, -450], NEW = [0, 0], SQUARE = 0.35;
/** Where a point of the table must lie to appear [dx, dy] away from the middle on the page. */
const beside = (set, tall, d) => { const w = view({ ...opening, ...set }, tall), o = w.p([0, 0, 0]), [u, v] = [[1, 0, 0], [0, 1, 0]].map((q) => w.p(q).map((k, i) => k - o[i])), k = u[0] * v[1] - u[1] * v[0]; return [(d[0] * v[1] - d[1] * v[0]) / k, (u[0] * d[1] - u[1] * d[0]) / k]; };
const view = (s, tall, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: tall ? s.yt : s.yaw, pitch: tall ? s.pt : s.pitch });
const opening = { pull: 0.6, lean: 14, old: 0.4, yaw: -28, pitch: 42, yt: -72, pt: 50, path: 0, po: 0, ox: OLD0[0], oy: OLD0[1], oxt: OLD0T[0], oyt: OLD0T[1], marks: 0, straight: 0, dots: 0 };
const fit = (set, tall, pad, { off = NEW, old = off !== NEW, pulls } = {}) => {
  const s = { ...opening, ...set }, w = view(s, tall), pts = (pulls ?? [old ? s.old : s.pull]).flatMap((k) => { const q = shape(old ? SQUARE : s.lean, k); return range(COLS + 1, (i) => range(ROWS + 1, (j) => w.p(node(q, i, j, off)))).flat(); });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x = Math.min(...xs) - pad, y = Math.min(...ys) - pad; return [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y];
};
/** A frame of a given size around one crossing of the folded sheet. */
const at = (set, tall, [i, j], [wide, high], off = NEW) => { const s = { ...opening, ...set }, w = view(s, tall), p = w.p(node(shape(off === OLD ? SQUARE : s.lean, off === OLD ? s.old : s.pull), i, j, off)); return [p[0] - wide / 2, p[1] - high / 2, wide, high]; };
// the two maps shut, next to each other: the ordinary one to the left, or above on a phone
const SHUT0 = { pull: 0.075, old: 0.016, dots: 1, yaw: 38, pitch: 30, yt: 40, pt: 34 }, PAIR = [false, true].map((tall) => { const n = fit(SHUT0, tall, 0), o = fit(SHUT0, tall, 0, { old: true }), off = beside(SHUT0, tall, tall ? [n[0] - o[0] + 8, n[1] - 34 - o[1] - o[3]] : [n[0] - 62 - o[0] - o[2], n[1] + n[3] - 26 - o[1] - o[3]]), q = fit(SHUT0, tall, 0, { old: true, off }), x = Math.min(n[0], q[0]), y = Math.min(n[1], q[1]), pad = tall ? 10 : 16; return { off, frame: [x - pad, y - pad, Math.max(n[0] + n[2], q[0] + q[2]) - x + 2 * pad, Math.max(n[1] + n[3], q[1] + q[3]) - y + 2 * pad] }; });
const SHUT = { ...SHUT0, ox: PAIR[0].off[0], oy: PAIR[0].off[1], oxt: PAIR[1].off[0], oyt: PAIR[1].off[1] };
const AWAY = { oxt: 5 * SHUT.oxt, oyt: 5 * SHUT.oyt }; // on a phone it comes in from the top and leaves the same way, clear of the other map
const T = { pull: 0.66, yaw: -30, pitch: 38, yt: -70, pt: 48 }, O1 = { old: 0.44, po: 1, yt: -74, pt: 48 }, FAR = { ox: OLD[0], oy: OLD[1], oxt: OLDT[0], oyt: OLDT[1] }, O2 = { ...FAR, old: 0.8, po: 1, yt: -74, pt: 50 }, M1 = { ...FAR, pull: 0.42, path: 1, po: 1, yaw: -20, pitch: 50, yt: -72, pt: 50 }, FLAT = { oxt: -900, oyt: 300, pull: 0.97, yaw: 0, pitch: 80, yt: 0, pt: 80, marks: 1 }, HINGE = { ...AWAY, pull: 0.6, yaw: -34, pitch: 36, yt: -40, pt: 42, marks: 1, straight: 1 }, END = { ...AWAY, pull: 0.82, yaw: 24, pitch: 40, yt: -68, pt: 52 }, HAND = { ...AWAY, pull: 0.56, path: 1, yaw: -16, pitch: 52, yt: -74, pt: 54 };

export default {
  ask: "How can a folded map spring open with one pull?",
  opening,
  frame: [-60, -330, 520, 380], tall: [-60, -330, 420, 420],
  title: { set: T, frame: fit(T, false, 4), tall: fit(T, true, 2), room: [0.22, 0.03, 1.02, 0.86] },
  beats: [
    { say: "The creases on an ordinary map cross at right angles. First you pull it open one way.", set: O1, frame: fit(O1, false, 14, { off: OLD0, pulls: [0.03, 0.68] }), tall: fit(O1, true, 8, { off: OLD0T, pulls: [0.03, 0.7] }), at: "tl" },
    { say: "Then you pull it open the other way. That makes two pulls, and two more to put it away.", set: O2, frame: fit(O2, false, 14, { off: OLD, pulls: [0.03, 1] }), tall: fit(O2, true, 8, { off: OLDT, pulls: [0.03, 1] }), at: "tl" },
    { say: "One pull opens this map both ways at once.", size: "l", set: M1, frame: fit(M1, false, 40, { pulls: [0.42, 0.7] }), tall: fit(M1, true, 8, { pulls: [0.42, 0.62] }), room: [0, 0.08, 1, 0.84], at: "br" },
    { say: "Look at its creases from above. The yellow ones zigzag. Each piece leans a little, first one way and then the other.", set: FLAT, frame: fromLeft(FLAT, 3, [236, 190]), tall: at(FLAT, true, [3, 3], [170, 210]), at: "l" },
    { say: "A crease can swing like a hinge only if it is straight. A zigzag has to bend at every crossing too, and that folds the white creases along with it.", set: HINGE, frame: at(HINGE, false, [4, 3], [240, 150]), tall: at(HINGE, true, [4, 3], [140, 180]), room: [0.1, -0.02, 1, 0.7], at: "bl" },
    { say: "The lean helps when the map is shut, too. An ordinary map piles its crossings on the same corners, and that is where it tears. Here they land side by side.", set: SHUT, frame: PAIR[0].frame, tall: PAIR[1].frame, at: "bl" },
    { say: "The lean ties every crease to its neighbors. Pull one open and they all have to open. Push, and they all shut.", set: END, frame: fit(END, false, 12), tall: fit(END, true, 6), room: [0, 0.1, 1, 0.98], at: "tl" },
  ],
  play: { say: "Open the map with one pull along the dots. Then square up the creases and try that again.", set: { ...opening, ...HAND }, frame: fit(HAND, false, 14, { pulls: [0.02, 1] }), tall: fit(HAND, true, 1, { pulls: [0.02, 1] }), at: "bl" },
  handles: [{ key: "pull", min: 0.05, max: 1, label: "How far the map is open", value: (s) => `${Math.round(100 * s.pull)} percent open, with ${s.lean > 5 ? "leaning" : "square"} creases`, from: 8, keeps: true, at: (s, env) => view(s, env?.tall).p(node(shape(s.lean, s.pull), COLS, ROWS)) }],
  choices: true, buttons: [{ name: "square", label: "Square creases", from: 8, lasts: 1.2, set: { lean: SQUARE } }, { name: "leaning", label: "Leaning creases", from: 8, lasts: 1.2, set: { lean: 14 } }],
  strip: [2, 3, 5, 7],
  draw(g, s, env) {
    const w = view(s, env.tall, g), { look } = env;
    const old = env.tall ? [s.oxt, s.oyt] : [s.ox, s.oy];
    trail(w, look, SQUARE, old, env.tall ? phase(s.po, 0.75, 1) : s.po); trail(w, look, s.lean, NEW, s.path);
    map(w, look, env, { lean: SQUARE, pull: s.old, off: old, coral: false, dots: s.dots });
    map(w, look, env, { lean: s.lean, pull: s.pull, off: NEW, coral: true, marks: s.marks, straight: s.straight, dots: s.dots });
    w.done();
  },
  notes: {
    answer: "In a Miura fold the creases one way are straight and the creases the other way zigzag at a slight angle. A zigzag can't swing like a hinge, so no crease can fold without folding its neighbors. The whole sheet moves as one, and a single pull on a corner opens it.",
    meet: [
      ["Solar panels in space", "Koryo Miura, a Japanese space engineer, worked it out for large sheets carried by rockets. A Japanese satellite launched in 1995 opened a solar array folded this way."],
      ["Pocket maps", "Some city and road maps, mostly in Japan, have been sold with this fold. Two thick covers are glued to opposite corners, and you pull those."],
      ["Stiff materials", "Every parallelogram stays flat while the creases move, so the same pattern works for panels that can't bend at all."],
    ],
    number: ["6°", "About this much lean is enough on a paper map. Here it is drawn larger, at 14°, so that you can see it."],
    about: { name: "Miura fold", wiki: "https://en.wikipedia.org/wiki/Miura_fold" },
    see: ["bookbinding/accordion-fold", "bookbinding/folio", "bookbinding/paper-grain"],
  },
};
