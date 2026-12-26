// The cover of a hardcover is made flat and on its own: boards wrapped in cloth. On each side of the pages a folded coral sheet, with gauze under it, joins the two.
// Section, seen from the tail: x across the spine, z up. A board starts T0 out from the corner of the pages and turns about that corner.
import { clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { book, rest } from "./parts.mjs";

const H = 22.5, PH = 70.5, BH = 74.5, T0 = 9, T1 = 104, Q0 = 0.8, Q1 = 4.8, TURN = 15, CUT = 6; // TURN: cloth left over all round. CUT: how much stays at a corner, 1.5 times the board, so it covers the tip
const GAUZE = 24, GY = 62; // how far the gauze reaches onto a board, and half its length along the spine
const up = (h) => 30 * Math.sqrt(h); // heights above the case are kept as square roots, so the pages fall fast and land gently
const NONE = { px: 1, look: {} }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mid = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
const fit = (yaw, pitch, pts, [l, t, r, b] = [0, 0, 0, 0]) => { const w = space(NONE, { yaw, pitch }), q = pts.map((p) => w.p(p)), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs) - l, y = Math.min(...ys) - t; return [x, y, Math.max(...xs) + r - x, Math.max(...ys) + b - y]; };
const slab = (x0, y0, z0, x1, y1, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));

/** The two boards' angles: 0 lies flat, 90 stands against the pages, below 0 hangs down. */
const shut = (c) => 90 * clamp((c - 0.45) / 0.55), swing = ({ c, hang }) => (c < 1 ? [shut(c), shut(c)] : c < 2 ? [90 * (2 - c), 90] : [lerp(0, hang, Math.min(1, c - 2)), lerp(90, hang, Math.min(1, c - 2))]);
/** How far the spine strip drops below the pages when the book is held in the air: as far as the cloth beside it will let it. */
const drop = (deg) => { const b = rad(deg), x = 9 * Math.cos(b) + Q1 * Math.sin(b) - 1.4, z = 9 * Math.sin(b) - Q1 * Math.cos(b); return Math.max(0, -4.6 - z + Math.sqrt(Math.max(0, 9.6 ** 2 - x * x))); };

function build(w, look, s) {
  const g = w.g, eye = w.eye, [aL, aR] = swing(s), sag = s.air * Math.min(drop(aL), drop(aR));
  const seen = (n) => dot(n, eye) > 0;
  /** One flat piece, lit whichever side of it shows, with its weave or print. */
  const face = (pts, color, layer, { out, weave, print, edge = look.edge, width = 1, alpha = 1 } = {}) => {
    if (out && !seen(out)) return;
    w.paint(pts[0], () => {
      let n = out ?? cross(sub(pts[1], pts[0]), sub(pts.at(-1), pts[0])); const l = Math.hypot(...n) || 1; n = n.map((v) => v / l); if (!seen(n)) n = n.map((v) => -v);
      const fill = w.tone(n, color); g.poly(pts.map((p) => w.p(p)), { fill, stroke: edge ?? fill, width, alpha });
      if (weave) { const [p0, p1, p2, p3] = [pts[0], pts[1], pts.at(-2), pts.at(-1)], gap = 1.7, m = Math.round(Math.hypot(...sub(p1, p0)) / gap), k = Math.round(Math.hypot(...sub(p3, p0)) / gap);
        g.line(range(Math.max(0, m - 1), (i) => [mid(p0, p1, (i + 1) / m), mid(p3, p2, (i + 1) / m)].map((p) => w.p(p))), { stroke: shade(fill, -0.45), width: 0.6, alpha: 0.32 * alpha, cap: "butt" }).line(range(Math.max(0, k - 1), (i) => [mid(p0, p3, (i + 1) / k), mid(p1, p2, (i + 1) / k)].map((p) => w.p(p))), { stroke: shade(fill, 0.55), width: 0.6, alpha: 0.4 * alpha, cap: "butt" }); }
      print?.(fill);
    }, { layer });
  };
  const fold = clamp((s.fold - 0.12) / 0.88), fh = phase(fold, 0, 0.62), fs = phase(fold, 0.42, 1), done = s.fold > 0.999;
  // a turned-over edge: d along the cloth from the board's bottom edge, h the height it has to climb. Returns how far out it is and how far up.
  const over = (d, f, h) => { const a = rad(90 * phase(f, 0, 0.6)), b = a + rad(90 * phase(f, 0.4, 1)); return d <= h ? [d * Math.cos(a), d * Math.sin(a)] : [h * Math.cos(a) + (d - h) * Math.cos(b), h * Math.sin(a) + (d - h) * Math.sin(b)]; };
  const beyond = (d) => (CUT - d > 0 ? (CUT - d) * (1 - phase(fh, 0.55, 1)) : CUT - d);

  for (const sd of [-1, 1]) {
    const near = sd < 0, b = rad(near ? aL : aR), dx = Math.cos(b), dz = Math.sin(b), pt = (t, q, y) => [sd * (H + dx * t + dz * q), y, dz * t - dx * q], out = [sd * dz, 0, -dx], along = [sd * dx, 0, dz], inside = !seen(out), low = near && s.lift < 0.5, L = near ? (low ? 3 : 1.4) : 1;
    // ---- the gap: cloth and nothing else
    const p0 = [H + 1.4, -4.6 - sag], p2 = [H + dx * T0 + dz * Q1, dz * T0 - dx * Q1], k = Math.max(0, dz), m = [lerp((p0[0] + p2[0]) / 2, H + 0.6, k), lerp((p0[1] + p2[1]) / 2, 2, k)], J = range(9, (i) => { const u = i / 8; return [(1 - u) ** 2 * p0[0] + 2 * u * (1 - u) * m[0] + u * u * p2[0], (1 - u) ** 2 * p0[1] + 2 * u * (1 - u) * m[1] + u * u * p2[1]]; });
    const LG = low ? (inside ? 2.95 : 3.095) : inside ? 0.05 : 1.095;
    for (let i = 0; i < 8; i++) face([[sd * J[i][0], -BH, J[i][1]], [sd * J[i + 1][0], -BH, J[i + 1][1]], [sd * J[i + 1][0], BH, J[i + 1][1]], [sd * J[i][0], BH, J[i][1]]], look.cloth, LG, { edge: null, width: 0.6 });
    w.paint([0, 0, 0], () => g.line([0, 8].map((i) => [-BH, BH].map((y) => w.p([sd * J[i][0], y, J[i][1]]))), { stroke: shade(look.cloth, -0.6), width: 1 }), { layer: LG + 0.005 });
    for (const y of [-1, 1]) {
      const q = (i, d) => { const [e, u] = over(d, fh, 0.4), i0 = Math.max(0, i - 1), i1 = Math.min(8, i + 1), tx = J[i1][0] - J[i0][0], tz = J[i1][1] - J[i0][1], l = Math.hypot(tx, tz); return [sd * (J[i][0] - (tz / l) * u), y * (BH + e), J[i][1] + (tx / l) * u]; };
      for (let i = 0; i < 8; i++) if (inside || !done) face([q(i, 0), q(i + 1, 0), q(i + 1, TURN), q(i, TURN)], look.cloth, LG + 0.01, { edge: null, width: 0.6 });
      if (inside || !done) w.paint(q(4, TURN), () => g.line(range(9, (i) => w.p(q(i, TURN))), { stroke: shade(look.cloth, -0.5), width: 1 }), { layer: LG + 0.02 });
      w.paint(q(4, 0), () => g.line(range(9, (i) => w.p(q(i, 0))), { stroke: look.edge, width: 1.1 }), { layer: LG + 0.021 });
    }
    // ---- the board, coming down on the cloth
    const air = 330 * (1 - phase(s.lay, near ? 0 : 0.4, near ? 0.62 : 1)), up = (p) => [p[0], p[1], p[2] + air], tag = (o) => L + (inside ? o : 0.09 - o);
    const edgeY = (y, d) => (t) => { const [e, u] = over(d, fh, 4); return pt(t, Q1 - u, y * (BH + e)); }, edgeT = (y, d) => { const [e, u] = over(d, fs, 4); return pt(T1 + e, Q1 - u, y); };
    face([pt(T0, Q1, -BH), pt(T1, Q1, -BH), pt(T1, Q1, BH), pt(T0, Q1, BH)], look.cloth, tag(0), { weave: true, edge: done ? look.edge : shade(look.cloth, -0.3), print: () => { if (!inside) { const r = (a, o) => g.poly([[T0 + a, -BH + a], [T1 - a, -BH + a], [T1 - a, BH - a], [T0 + a, BH - a]].map(([t, y]) => w.p(pt(t, Q1, y))), o); r(9, { stroke: look.thread, thick: 1 }); r(12, { stroke: look.thread, thick: 0.4 }); } } });
    for (const y of [-1, 1]) {
      const far = y > 0, a = edgeY(y, 0), c = edgeY(y, 4), e = edgeY(y, 6), f = edgeY(y, TURN), nY = done ? [0, y, 0] : undefined;
      face([a(T0), a(T1 + beyond(0)), c(T1 + beyond(4)), c(T0)], look.cloth, tag(far ? 0.01 : 0.03), { weave: !far, out: nY, edge: done ? look.edge : shade(look.cloth, -0.3) });
      if (inside || !done) face([c(T0), c(T1 + beyond(4)), e(T1), f(T1 + beyond(TURN)), f(T0)], look.cloth, tag(0.04), { weave: true, edge: shade(look.cloth, -0.5) });
      if (s.trim < 1) { // the corner of the cloth, snipped off
        const v = s.trim, o = 150 * v * v, q = (x, yy) => { const cx = 6 + o, r = v * 1.4, X = x - 6, Y = yy - 6; return pt(T1 + cx + X * Math.cos(r) - Y * Math.sin(r), Q1 - 24 * Math.sin(Math.PI * Math.min(1, v * 1.5)) * v, y * (BH + cx + X * Math.sin(r) + Y * Math.cos(r))); };
        face([q(TURN, CUT - TURN), q(TURN, TURN), q(CUT - TURN, TURN)], look.cloth, v > 0 ? L + 0.08 : tag(0.02), { edge: shade(look.cloth, -0.5), alpha: 1 - phase(v, 0.75, 1) });
      }
    }
    const S = (d) => { const e = beyond(d); return [edgeT(-BH - e, d), edgeT(BH + e, d)]; }, [a0, a1] = S(0), [c0, c1] = S(4), [e0, e1] = [edgeT(-BH, 6), edgeT(BH, 6)], [f0, f1] = S(TURN);
    face([a0, a1, c1, c0], look.cloth, tag(near ? 0.031 : 0.011), { weave: near, out: done ? along : undefined, edge: done ? look.edge : shade(look.cloth, -0.3) });
    if (inside || !done) face([c0, e0, f0, f1, e1, c1], look.cloth, tag(0.05), { edge: shade(look.cloth, -0.5) });
    if (inside) {
      if (air > 0 && air < 200) face([pt(T0, Q1, -BH), pt(T1, Q1, -BH), pt(T1, Q1, BH), pt(T0, Q1, BH)], look.shadow, tag(0.005), { edge: null, alpha: 0.4 * (1 - air / 200) });
      const B = (t, q, y) => up(pt(t, q, y)), l = tag(0.02);
      face([B(T0, Q0, -BH), B(T0, Q1, -BH), B(T0, Q1, BH), B(T0, Q0, BH)], look.board, l, { out: along.map((v) => -v) }); face([B(T1, Q0, -BH), B(T1, Q1, -BH), B(T1, Q1, BH), B(T1, Q0, BH)], look.board, l, { out: along });
      face([B(T0, Q0, -BH), B(T1, Q0, -BH), B(T1, Q1, -BH), B(T0, Q1, -BH)], look.board, l, { out: [0, -1, 0] });
      face([B(T0, Q0, -BH), B(T1, Q0, -BH), B(T1, Q0, BH), B(T0, Q0, BH)], look.board, l + 0.001, { width: 1.2, print: (fill) => { for (let i = 0; i < 70; i++) { const x = T0 + 3 + ((i * 37.7) % 88), y = -BH + 3 + ((i * 61.3) % 140); g.line([w.p(B(x, Q0, y)), w.p(B(x + 1.6 + (i % 3), Q0, y + 0.7 * ((i % 5) - 2)))], { stroke: shade(fill, i % 2 ? -0.25 : 0.25), width: 0.8, alpha: 0.6 }); } } });
    }
    // ---- the coral sheet: folded at the corner of the pages, one half on the pages, one half for the board
    const stuck = s.c >= 1;
    if (s.lift < 880 && s.ends > 0) {
      const slide = 330 * (1 - phase(s.ends, near ? 0 : 0.3, near ? 0.62 : 0.66)), lean = stuck ? b : rad(90 - 26 * Math.sin(Math.PI * clamp(slide / 330)) - (slide > 0 ? 6 * clamp(slide / 60) : 0)), P = (t, y, r, o) => [sd * (H + 0.6 + slide + Math.cos(r) * t + Math.sin(r) * o), y, s.lift + Math.sin(r) * t - Math.cos(r) * o];
      const sprig = (r, o) => (fill) => { const L2 = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const t = 17 + i * 15.2, y = -PH + 8 + j * 15.6 + (i % 2) * 7.8 - 3.9; if (Math.abs(y) < PH - 4) L2.push([P(t - 3, y, r, o), P(t + 3.4, y, r, o)], [P(t + 3, y - 3, r, o), P(t + 0.6, y - 2.2, r, o), P(t - 1.4, y, r, o)], [P(t + 3, y + 3, r, o), P(t + 0.6, y + 2.2, r, o), P(t - 1.4, y, r, o)]); } g.line(L2.map((l) => l.map((p) => w.p(p))), { stroke: shade(fill, 0.38), thick: 0.75, alpha: 0.8 }); };
      const quad = (r, o) => [P(0, -PH, r, o), P(100, -PH, r, o), P(100, PH, r, o), P(0, PH, r, o)], LB = near ? 2.6 : 1.6;
      if (near || slide > 0) face(quad(rad(90), 0), look.sheet, LB, { print: sprig(rad(90), 0) });
      w.paint([0, 0, 0], () => { const e = [P(0, -PH, rad(90), 0), P(100, -PH, rad(90), 0), P(100, PH, rad(90), 0)].map((p) => w.p(p)); g.line(e, { stroke: look.edge, thick: 1.4 + 2 * g.px }).line(e, { stroke: look.sheet, thick: 1.4 }); }, { layer: 2.61 });
      const LE = stuck ? (inside ? L + 0.07 : L - 0.01) : LB + 0.05;
      face(quad(lean, -0.3), look.sheet, LE, { print: stuck && !inside ? undefined : sprig(lean, -0.3) });
      if (stuck && inside) w.paint([0, 0, 0], () => { const at = (t, y) => w.p(P(t, y, lean, -0.35)); g.poly([at(0, -PH), at(0, PH), at(9, PH), at(9, -PH)], { fill: g.linear(at(0, 0), at(11, 0), [[0, look.edge], [0.5, shade(look.sheet, -0.35)], [1, look.sheet]]), alpha: 0.42 }); for (const [o, k, a] of [[0, -0.4, 0.55], [0.8, 0.4, 0.5]]) g.line([at(10, -GY - o), at(GAUZE + o, -GY - o), at(GAUZE + o, GY + o), at(10, GY + o)], { stroke: shade(look.sheet, k), thick: 0.5, alpha: a, join: "round" }); }, { layer: LE + 0.001 }); // the edge of the gauze shows through the paper
    }
  }
  // ---- the gauze. Once the coral sheets are on it slides in from the front and is glued over the sewing. Its two flaps hang down, and are then folded up against the sheets
  const far = -420 * (1 - phase(s.ends, 0.54, 0.72)), net = (F, T, layer) => w.paint([0, 0, 0], () => {
    const p = F(0, -GY), q = F(0, GY), r = F(T, -GY), area = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])), n = Math.round(T / 2.8), thin = (side, m) => Math.min(0.62, (0.3 * area) / (Math.hypot(side[0] - p[0], side[1] - p[1]) * m)); // seen at a slant its threads are thinner, or they would close up
    g.poly([p, r, F(T, GY), q], { fill: look.paper, alpha: 0.24 }).line(range(46, (i) => { const y = -GY + (2 * GY * i) / 45; return [F(0, y), F(T + 1.6, y)]; }), { stroke: look.paper, thick: thin(r, 45), cap: "butt" }).line(range(n + 1, (i) => [F((T * i) / n, -GY - 1), F((T * i) / n, GY + 1)]), { stroke: look.paper, thick: thin(q, n), cap: "butt" });
  }, { layer });
  if (far < 0 && far > -400) net((t, y) => w.p([-H - 0.7 + t, y + far, s.lift - 0.3]), 2 * H, 1.52);
  if (s.lift < 880 && far > -400) for (const sd of [-1, 1]) {
    const near = sd < 0, b = rad(near ? aL : aR), stuck = s.c >= 1, hold = phase(s.ends, near ? 0.8 : 0.84, near ? 0.94 : 0.97), h = stuck ? b : Math.max(rad(lerp(-52, 90, hold)), -Math.asin(Math.min(1, s.lift / GAUZE)), b - s.lift / 12); // it can't sink into the board below it
    if (stuck ? !seen([sd * Math.sin(b), 0, -Math.cos(b)]) : !near && hold > 0.99) continue;
    const F = (t, y) => w.p([sd * (H + 0.7 + Math.cos(h) * t + Math.sin(h) * 0.8), y + far, s.lift + Math.sin(h) * t - Math.cos(h) * 0.8]), low = near && s.lift < 0.5, L = near ? (low ? 3 : 1.4) : 1, over = !seen([sd * Math.sin(b), 0, -Math.cos(b)]);
    net(F, GAUZE, stuck ? L - 0.005 : low && over ? 3.09 : near ? (hold < 0.02 ? 2.3 : 2.66) : 1.5);
  }
  // ---- the thin strip for the spine
  const zb = -4.6 - sag, air = 330 * (1 - phase(s.lay, 0.2, 0.8)), W = H + 1.4;
  face([[-W, -BH, zb], [W, -BH, zb], [W, BH, zb], [-W, BH, zb]], look.cloth, 0.1, { weave: true, edge: null });
  const zt = zb + 3 + air; face([[-H, -BH, zt], [H, -BH, zt], [H, -BH, zb + air], [-H, -BH, zb + air]], look.board, 0.2, { out: [0, -1, 0] }); face([[-H, -BH, zt], [-H, BH, zt], [-H, BH, zb + air], [-H, -BH, zb + air]], look.board, 0.2, { out: [-1, 0, 0] });
  face([[-H, -BH, zt], [H, -BH, zt], [H, BH, zt], [-H, BH, zt]], look.board, 0.21);
  for (const y of [1, -1]) { const q = (x, d) => { const [e, u] = over(d, fh, 3); return [x, y * (BH + e), zb + u]; }; face([q(-W, 0), q(W, 0), q(W, 3), q(-W, 3)], look.cloth, y > 0 ? 0.15 : 0.3, { weave: y < 0, edge: shade(look.cloth, -0.4) }); face([q(-W, 3), q(W, 3), q(W, TURN), q(-W, TURN)], look.cloth, 0.31, { weave: true, edge: shade(look.cloth, -0.5) }); }
}

const O = { yaw: 34, pitch: 30, ty: 0, tp: 0, lay: 1, trim: 1, fold: 0.5, lift: up(74), ends: 1, c: 0, hang: -46, air: 0 }, ALL = slab(-H - 104, -BH, -4, H + 104, BH, 0), BLOCK = (z) => slab(-H, -PH, z, H, PH, z + 100), CORNER = [-H - T1, -BH, -2];
const point = (c, r, yaw, pitch, k = 1) => { const [x, y] = space(NONE, { yaw, pitch }).p(c); return [x - r, y - r * k, 2 * r, 2 * r * k]; };

const cam = (s, tall) => ({ yaw: s.yaw + (tall ? s.ty : 0), pitch: s.pitch + (tall ? s.tp : 0) });

export default {
  ask: "What holds the pages of a hardcover inside its cover?",
  opening: O,
  frame: fit(34, 30, [...ALL, ...BLOCK(74)]), tall: fit(34, 30, [...ALL, ...BLOCK(74)]),
  title: { at: "tl", set: {}, frame: fit(34, 30, [...ALL, ...BLOCK(74)], [0, 4, 0, 0]), tall: [-86, -192, 172, 262], room: [0.13, 0.05, 1.13, 1], tallRoom: [0, 0.33, 1, 1.03] },
  beats: [
    { say: "The cover starts as a flat sheet of cloth. Two stiff boards and a thin strip for the spine are glued down on it, with a gap on each side of the strip.", at: "tl", set: { yaw: 22, pitch: 58, fold: 0, trim: 0, lift: up(900), ends: 0 }, room: [0.1, 0.16, 1.06, 1.12], frame: fit(22, 58, ALL, [6, 6, 6, 6]), tall: fit(22, 58, slab(-60, -BH, -4, 60, BH, 0)) },
    { say: "Snip off the corners, and the cloth folds up over the boards.", at: "r", set: { yaw: 30, pitch: 46, fold: 0.48, trim: 0.5, lift: up(900), ends: 0 }, frame: point([-H - 80, -BH + 6, 0], 54, 30, 46, 0.7), tall: point([-H - 80, -BH + 12, 0], 40, 30, 46, 1) },
    { say: "That is the whole cover, and bookbinders call it a case. It is easy to wrap and to stamp while it lies flat, so it is made with no pages near it.", at: "tl", set: { yaw: 20, pitch: 34, ty: 34, tp: 24, fold: 1, lift: up(900), ends: 0 }, room: [0, 0.2, 1, 1], frame: fit(20, 34, slab(-H - 104, -BH, -4, 84, BH, 0), [6, 0, 0, 6]), tall: fit(54, 58, ALL) },
    { say: "The pages are sewn on their own. Then a folded sheet of strong paper is glued to each side, along the edge by the spine.", at: "l", set: { yaw: 40, pitch: 24, fold: 1, lift: up(60), ends: 0.46 }, frame: fit(40, 24, BLOCK(60), [92, 14, 6, 14]), tall: fit(40, 24, BLOCK(60), [26, 20, 6, 20]) },
    { say: "Gauze is glued over the sewing and folds up on both sides. The pages stand in the middle of the case. Paste goes over the gauze and the coral sheets, and the boards close against them.", at: "r", set: { yaw: 26, pitch: 27, fold: 1, lift: up(0), c: 0.81 }, frame: fit(26, 27, [...BLOCK(0), ...slab(-72, -BH, 0, 72, BH, 84)], [4, 10, 4, 10]), tall: fit(26, 27, [...BLOCK(0), ...slab(-54, -BH, 0, 54, BH, 84)]) },
    { say: "Open the front cover. The coral sheet is stuck to the board, runs across the gap and folds up beside the pages. The gauze lies under it, and its edge shows through the paper.", at: "r", room: [-0.1, 0, 0.6, 1], set: { yaw: 42, pitch: 36, fold: 1, lift: up(0), c: 2 }, frame: fit(42, 36, slab(-84, -76, -4, -6, 0, 34), [0, 0, 20, 0]), tall: fit(42, 36, slab(-76, -76, -4, 16, 20, 60), [0, 40, 0, 0]) },
    { say: "Lift the pages and the spine strip drops away. It was never glued to them.", size: "l", at: "bl", room: [0, 0, 1, 0.75], set: { yaw: 17, pitch: 11, fold: 1, lift: up(0), c: 3, air: 1, hang: -12 }, frame: fit(17, 11, slab(-64, -BH, -26, 64, -40, 44)), tall: fit(17, 11, slab(-42, -BH, -34, 42, -40, 100), [0, 20, 0, -12]) },
    { say: "On each side, the coral paper and the gauze are glued to the pages along one edge and to a board beyond it. Those two joints carry the whole book.", at: "r", set: { yaw: 25, pitch: 12, fold: 1, lift: up(0), c: 3, air: 1, hang: -50 }, frame: fit(25, 12, slab(-84, -BH, -84, 84, 20, 100)), tall: fit(25, 12, slab(-66, -BH, -78, 66, 20, 104)) },
  ],
  play: { say: "Swing the covers up by the corner. Find how high they go before the strip touches the pages again.", at: "bl", set: { yaw: 24, pitch: 15, fold: 1, lift: up(0), c: 3, air: 1, hang: -16 }, frame: fit(24, 15, slab(-108, -BH, -66, 104, 30, 98)), tall: fit(24, 15, slab(-86, -BH, -62, 84, 20, 104)) },
  handles: [{ key: "hang", min: -36, max: 89, label: "How far the covers are closed, in degrees", value: (s) => { const a = Math.round(s.hang), b = drop(s.hang) > 0.15; return a > 84 ? "The covers are closed, and the strip touches the pages" : `The covers are ${a ? `${Math.abs(a)} degrees ${a < 0 ? "below" : "above"} level` : "level"}, and the strip ${b ? "hangs clear of" : "touches"} the pages`; }, from: 9, at: (s, env) => { const b = rad(swing(s)[0]); return space(NONE, cam(s, env?.tall)).p([-H - Math.cos(b) * 96, -BH + 6, Math.sin(b) * 96]); } }],
  thumb: 0, strip: [1, 4, 6, 8],
  draw(g, s0, env) {
    const s = { ...s0, lift: (s0.lift ** 2 / 900) * (1 - phase(s0.c, 0.36, 0.52)) }; // the pages wait for their gauze, and land before the boards rise
    const { look } = env, w = space(g, cam(s, env.tall)), [aL, aR] = swing(s), reach = (a) => H + 12 + 98 * Math.max(0, Math.cos(rad(a)));
    if (s.air < 1) rest(w, look, [-reach(aL), -BH - 4, reach(aR), BH + 4], -5, { soft: 26, strength: 0.55 * (1 - s.air) });
    if (s.lift < 160 && s.air < 1) rest(w, look, [-H, -PH, H, PH], 0, { soft: 22, strength: 0.42 * (1 - s.lift / 160) * (1 - s.air), layer: 1.6 });
    build(w, look, s);
    if (s.lift < 880) book(w, look, { cover: false, pages: 90, mark: -1, first: null, lift: s.lift, layer: 2 });
    w.done();
  },
  notes: {
    answer: "Two folded sheets of strong paper with gauze under them, one at the front and one at the back. Each is glued to the pages along its fold and pasted to the inside of a board. The spine of the cover is usually not glued to the pages at all. The cover, made flat and on its own, is called a case.",
    meet: [
      ["Old hardcovers", "When a cover comes loose, the paper and gauze have usually split along the gap. The boards and the pages are still sound, so a bookbinder can join them again."],
      ["The first blank pages", "The paper stuck inside the cover and the loose leaf facing it are one sheet. It is often colored, marbled or printed with a map."],
      ["Dust jackets", "Publishers first wrapped cloth covers in paper to keep them clean on the way to the shop. Most buyers threw the wrapper away."],
      ["Library books", "Libraries often send worn books to be recased. The pages get a new cover, made flat like the first one."],
    ],
    number: ["2", "joints hold a hardcover together, one on each side of the pages. Each is folded paper over gauze."],
    wrong: ["The pages are glued to the spine of the cover.", "In most hardcovers they are not. Open one wide, look down the back from the top, and you can see daylight."],
    about: { name: "Hardcover", wiki: "https://en.wikipedia.org/wiki/Hardcover" }, see: ["bookbinding/hinge", "joinery/frame-and-panel", "textiles/plain-weave"],
  },
};
