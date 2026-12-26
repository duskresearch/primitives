import { clamp, hash, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, sheet } from "./parts.mjs";

// A bakery with a stepped Dutch gable, cut into equal blocks: 8 rows of ten, then 8, 6, 4 and 2, which makes 100 in front, and ten deep.
// Every face is a flap. One side is painted as a piece of the bakery, the other shows the price of a share.
export const C = 24, DEEP = 10, ROWS = 12;
export const has = (c, r) => r >= 0 && r < ROWS && (r < 8 ? c >= 0 && c < 10 : c >= r - 7 && c <= 16 - r);
export const SHARES = range(ROWS, (r) => range(10, (c) => (has(c, r) ? DEEP : 0))).flat().reduce((a, b) => a + b, 0);
export const worth = (price) => (SHARES * price).toLocaleString("en-US");
const xOf = (c) => (c - 5) * C, edges = (r) => (r < 8 ? [0, 9] : [r - 7, 16 - r]);
export const HOUSE = [0, DEEP * C].flatMap((y) => [[-120, y, 0], [120, y, 0], [-120, y, 192], [120, y, 192], [-24, y, 288], [24, y, 288]]);
// The blocks of the top row that people carry around: [column, depth]. The bakery itself leaves their places empty.
export const LOOSE = [[5, 0], [4, 0], [5, 1], [4, 1], [5, 2]], GONE = { 4: 2, 5: 3 };
export const slot = (i) => [xOf(LOOSE[i][0]) + C / 2, LOOSE[i][1] * C + C / 2, 11.5 * C];

const lens = (w) => (w.lens ??= (() => { const o = w.p([0, 0, 0]), d = (v) => { const q = w.p(v); return [q[0] - o[0], q[1] - o[1]]; }, a = d([1, 0, 0]), b = d([0, 1, 0]), c = d([0, 0, 1]), V = ([x, y, z]) => [a[0] * x + b[0] * y + c[0] * z, a[1] * x + b[1] * y + c[1] * z]; return { V, P: (v) => { const q = V(v); return [q[0] + o[0], q[1] + o[1]]; }, k: Math.hypot(a[0], b[0]) }; })());

/** One face of a block. c: its middle, u v n: right, up and outward. At turn 0 it shows side a. It turns about its middle like a flap on a station board, and at turn 1 shows side b. */
function panel(w, { c, u, v, n, hu = C / 2, hv = C / 2, a, b, turn = 0, seam }) {
  const g = w.g, L = lens(w), q = (C * L.k) / g.px, m = L.P(c), U = L.V(u), up = L.V(v), moving = turn > 0.001 && turn < 0.999, gap = q < 30 ? 0 : Math.max(0.22, 0.5 * g.px), edge = g.look.edge;
  const quad = (h, k0, k1, V) => [[-h, k0], [h, k0], [h, k1], [-h, k1]].map(([i, j]) => [m[0] + U[0] * i + V[0] * j, m[1] + U[1] * i + V[1] * j]);
  if (!moving) return side(turn < 0.5 ? a : b, up, n);
  // which side faces the reader depends on where the reader stands, so it changes exactly when the flap is edge-on
  const th = turn * Math.PI, cs = Math.cos(th), sn = Math.sin(th), nn = n.map((x, i) => x * cs - v[i] * sn), vv = v.map((x, i) => x * cs + n[i] * sn), k = nn[0] * w.eye[0] + nn[1] * w.eye[1] + nn[2] * w.eye[2] > 0 ? 1 : -1, W = L.V(vv.map((x) => x * k)), N = nn.map((x) => x * k), box = quad(hu, hv, -hv, up), show = k > 0 ? a : b, hole = mix(w.tone(n, show.color), edge, 0.62);
  g.poly(box, { fill: hole, stroke: edge, width: 0.8 });
  g.with({ clip: box }, () => side(show, W, N, true)); // the half that swings in is seen through the opening, the half that swings out is in front of everything
  g.with({ clip: quad(hu + g.px, 0, k * (hv + g.px), W) }, () => side(show, W, N, true));
  function side(s, V, nrm, flap) {
    const T = flap ? (col) => mix(w.tone(nrm, col), edge, 0.1) : (col) => w.tone(nrm, col), f = quad(hu - gap, hv - gap, gap - hv, V), col = T(s.color), open = Math.abs(U[0] * V[1] - U[1] * V[0]) / Math.abs(U[0] * up[1] - U[1] * up[0]);
    g.poly(f, { fill: col, stroke: edge, width: flap ? 1 : 0.5 });
    if (q > 26 && open > 0.3) { const e = quad(hu - gap - 0.7, hv - gap - 0.7, gap + 0.7 - hv, V); g.line([e[3], e[0], e[1]], { stroke: shade(col, 0.4), width: 1, alpha: 0.7 }).line([e[1], e[2], e[3]], { stroke: shade(col, -0.35), width: 1, alpha: 0.6 }); }
    if (open < 0.06 || q < 7) return;
    const x = g.ctx; x.save(); x.transform(U[0], U[1], -V[0], -V[1], m[0], m[1]);
    if (q > 80 && s.grain != null) g.line(range(6, (i) => { const y = -9.5 + 3.6 * i + 2.4 * hash(i, s.grain), b = 3.2 * (hash(i, s.grain + 5) - 0.5), o = 6 * (hash(i, s.grain + 9) - 0.5); return range(13, (j) => { const X = -11 + (22 * j) / 12; return [X, clamp(y + b * Math.exp(-(((X - o) / 5) ** 2)), -11, 11)]; }); }), { stroke: shade(col, -0.3), width: 0.9, alpha: 0.28 });
    s.pic?.(g, T); if (s.text) g.type(s.text, [0, (s.size ?? 14) * 0.06], s.size ?? 14, { fill: T(s.ink), weight: 600 }); x.restore();
    if (seam && !flap) g.line([[m[0] - U[0] * hu, m[1] - U[1] * hu], [m[0] + U[0] * hu, m[1] + U[1] * hu]], { stroke: edge, width: 1.1, alpha: 0.8 });
  }
}

// ---- What is painted on each face. color and pic: the bakery. tint and ink: the same place once it shows a price.
const loafOn = (g, T, look, y) => { g.poly([...range(15, (i) => [8.4 * Math.cos(Math.PI + (i / 14) * Math.PI), y + 8 * Math.sin(Math.PI + (i / 14) * Math.PI)])], { fill: T(shade(look.wheat, 0.1)), stroke: look.edge, width: 0.8 }).line([-3.6, 0, 3.6].map((a) => [[a - 1.2, y - 2.6], [a + 1.2, y - 6]]), { stroke: T(shade(look.paper, 0.2)), thick: 1.1 }).line([[-12, y + 0.7], [12, y + 0.7]], { stroke: T(shade(look.wood, 0.15)), thick: 1.5 }); };
const frame = (g, T, look, l, r, t, b) => { const o = { stroke: T(shade(look.paper, 0.16)), cap: "butt" }; g.line([[[-11.4, -12], [-11.4, 12]], l ? null : 0].filter(Boolean), { ...o, thick: l ? 3 : 1.1 }).line([[[11.4, -12], [11.4, 12]]], { ...o, thick: r ? 3 : 1.1 }).line([[[-12, -11.4], [12, -11.4]]], { ...o, thick: t ? 3 : 1.1 }).line([[[-12, 11.4], [12, 11.4]]], { ...o, thick: b ? 3 : 1.1 }); };
export function front(look, c, r) {
  const pale = shade(look.paper, 0.12), glass = mix(look.blue, look.edge, 0.4), wall = shade(look.paper, 0.05 - 0.09 * hash(c * 17 + r, 5)), left = c === 1 || c === 4 || c === 7, on = [1, 2, 7, 8].includes(c);
  if (r < 4 && (c === 4 || c === 5)) return { kind: "door", color: look.blue, tint: look.blue, ink: pale, pic: (g, T) => { if (r === 3) g.rect(-8, -7, 16, 15, { fill: T(shade(look.wheat, 0.25)), stroke: look.edge, width: 0.9 }).line([[0, -7], [0, 8]], { stroke: T(look.blue), thick: 1.4 }); else g.rect(-7.6, -9, 15.2, 18, { stroke: T(shade(look.blue, -0.4)), thick: 1.2 }).line([[-6.6, 8], [-6.6, -8], [6.6, -8]], { stroke: T(shade(look.blue, 0.3)), thick: 0.7 }); if (r === 1 && c === 5) g.circle([-8.6, -9.4], 2.1, { fill: T(shade(look.wheat, 0.25)), stroke: look.edge, width: 0.8 }); } };
  if (r > 0 && r < 4 && on) return { kind: "glass", color: glass, tint: glass, ink: pale, pic: (g, T) => { if (r < 3) loafOn(g, T, look, r === 1 ? 8.4 : 9.6); else g.line([[[-7, 8], [5, -8]], [[-2, 9], [8, -4]]], { stroke: T(pale), thick: 1, alpha: 0.35 }); frame(g, T, look, left, !left, r === 3, r === 1); } };
  if (r === 4) { const s = c % 2 ? pale : look.red; return { kind: "awning", color: shade(look.paper, -0.4), tint: s, ink: c % 2 ? look.edge : pale, pic: (g, T) => { g.poly([[-12, -12], [12, -12], ...range(13, (i) => [12 * Math.cos((i / 12) * Math.PI), 1.5 + 8.5 * Math.sin((i / 12) * Math.PI)])], { fill: T(s), stroke: look.edge, width: 0.9 }).line([[-12, 1.5], [12, 1.5]], { stroke: T(shade(s, -0.35)), thick: 0.8 }); } }; }
  if ((r === 6 || r === 7) && (on || c === 4 || c === 5)) return { kind: "glass", color: glass, tint: glass, ink: pale, pic: (g, T) => { const k = left ? 1 : -1; if (r === 7) g.poly([[-12 * k, -12], [10 * k, -12], [-2 * k, -4], [-7 * k, 5], [-12 * k, 11]], { fill: T(shade(look.paper, -0.1)), stroke: look.edge, width: 0.7 }); else g.line([[-6, 8], [6, -8]], { stroke: T(pale), thick: 1, alpha: 0.3 }); frame(g, T, look, left, !left, r === 7, r === 6); } };
  if (r === 9 && (c === 4 || c === 5)) return { kind: "wood", color: look.wood, tint: look.wood, ink: pale, pic: (g, T) => g.line([-6, 0, 6].map((x) => [[x, -11], [x, 11]]), { stroke: T(shade(look.wood, -0.4)), thick: 0.9 }).line([[c === 4 ? -11 : 11, -5], [c === 4 ? 5 : -5, -5]], { stroke: look.edge, thick: 2 }) };
  if (r === 0) { const s = mix(look.paper, look.wood, 0.34 + 0.08 * hash(c, 8)); return { kind: "stone", color: s, tint: s, ink: look.edge, grain: c }; }
  return { kind: "wall", color: wall, tint: wall, ink: look.edge, grain: c * 12 + r, pic: r === 10 && (c === 4 || c === 5) ? (g, T) => g.type(c === 4 ? "16" : "02", [0, 1], 15, { fill: mix(look.edge, look.blue, 0.25), weight: 600 }) : null };
}
const flank = (look, d, r) => {
  const pale = shade(look.paper, 0.12), glass = mix(look.blue, look.edge, 0.4), wall = shade(look.paper, 0.03 - 0.09 * hash(d * 11 + r, 9));
  if ([2, 3, 6, 7].includes(d) && [2, 3, 5, 6].includes(r)) return { kind: "glass", color: glass, tint: glass, ink: pale, pic: (g, T) => frame(g, T, look, d % 4 === 2, d % 4 === 3, r === 3 || r === 6, r === 2 || r === 5) };
  const s = r ? wall : mix(look.paper, look.wood, 0.34 + 0.08 * hash(d, 3)); return { kind: r ? "wall" : "stone", color: s, tint: s, ink: look.edge, grain: d * 7 + r };
};
export const roof = (look, c, d) => { const s = shade(mix(look.red, look.wood, 0.42), 0.06 - 0.12 * hash(c * 7 + d, 4)); return { kind: "roof", color: s, tint: s, ink: shade(look.paper, 0.12), grain: c + d * 13 }; };

// ---- The price on a face. It spreads out from the place of the sale. st: { tags, wave, from, to, spot }. Gives the two sides of the flap and how far it has turned.
const price = (look, base, n) => ({ color: base.tint, ink: base.ink, text: String(n), grain: base.grain }), spread = (t, far) => { const a = clamp(far) * 0.82; return smooth(part(t, a, a + 0.18)); };
export function faceNow(look, base, st, [x, y, z]) {
  const far = Math.hypot(x - st.spot, z * 1.1, y * 0.75) / 400 + hash(x * 3 + z, y) * 0.05, a = spread(st.tags, far), b = spread(st.wave, far), lo = Math.floor(st.to + 1e-6), f = spread(st.to - lo, far * 0.5);
  if (a + b < 1) return { a: base, b: price(look, base, st.from), turn: a + b };
  if (a + b < 1.999) return { a: price(look, base, st.from), b: price(look, base, Math.round(st.to)), turn: a + b - 1 };
  return { a: price(look, base, lo), b: price(look, base, lo + 1), turn: f };
}

export function bakery(w, look, st) {
  cast(w, HOUSE);
  return w.paint([0, 0, 0], () => {
    const g = w.g, L = lens(w), right = w.eye[0] > 0, V3 = [0, 0, 1], S = right ? [0, 1, 0] : [0, -1, 0], nS = [right ? 1 : -1, 0, 0], l = w.light, sx = clamp((-l[0] / l[2]) * 0.62 * C, -C, C), sy = (-l[1] / l[2]) * 0.62 * C, P = (...v) => L.P(v), dark = (pts, a = 1, col = look.edge) => g.poly(pts, { fill: col, alpha: a, stroke: a === 1 ? look.edge : null, width: 1.6 });
    for (let r = 0; r < ROWS; r++) {
      const [c0, c1] = edges(r), z = r * C, cols = range(c1 - c0 + 1, (i) => (right ? c0 + i : c1 - i)), back = (c) => (r === 11 ? GONE[c] : 0), near = right ? c1 : c0;
      for (const c of cols) {
        const X = xOf(c), y0 = back(c) * C, side = c === near ? DEEP : back(c + (right ? 1 : -1)), xs = right ? X + C : X;
        if (r === 11 || c === cols[0]) { const x0 = r === 11 ? X : xOf(c0), x1 = r === 11 ? X + C : xOf(c1) + C; dark([P(x0, y0, z), P(x1, y0, z), P(x1, y0, z + C), P(x0, y0, z + C)]); }
        if (side > back(c)) { dark([P(xs, y0, z), P(xs, side * C, z), P(xs, side * C, z + C), P(xs, y0, z + C)]); for (let d = side - 1; d >= back(c); d--) { const m = [xs, d * C + C / 2, z + C / 2]; panel(w, { c: m, u: S, v: V3, n: nS, ...faceNow(look, flank(look, d, r), st, m) }); } }
        const m = [X + C / 2, y0, z + C / 2]; if (!(r === 5 && c > 1 && c < 8)) panel(w, { c: m, u: [1, 0, 0], v: V3, n: [0, -1, 0], ...faceNow(look, front(look, c, r), st, m) });
      }
      for (const c of cols) if (!has(c, r + 1) || r === 10) { const X = xOf(c), y0 = back(c), end = has(c, r + 1) ? 3 : DEEP; dark([P(X, y0 * C, z + C), P(X + C, y0 * C, z + C), P(X + C, end * C, z + C), P(X, end * C, z + C)]); for (let d = end - 1; d >= y0; d--) { const m = [X + C / 2, d * C + C / 2, z + C]; panel(w, { c: m, u: [1, 0, 0], v: [0, 1, 0], n: V3, ...faceNow(look, roof(look, c + r, d), st, m) }); } }
      if (r > 6 && r < 11) { const [a0, a1] = edges(r + 1), x = sx > 0 ? xOf(a1) + C : xOf(a0), e = DEEP * C; dark([P(x, 0, z + C), P(x + sx, Math.max(0, sy), z + C), P(x + sx, e, z + C), P(x, e, z + C)], 0.36, look.shadow); }
      if (r === 6) board(w, look, st);
    }
  }, { layer: -0.5 });
}
// The sign over the door: six flaps, which hold BAKERY or what the whole bakery is worth.
function board(w, look, st) {
  const g = w.g, L = lens(w), P = (...v) => L.P(v), right = w.eye[0] > 0, l = w.light, h = 7, [x0, x1, z0, z1] = [-90, 90, 119, 155], q = (dx, dz, y) => [P(x0 + dx, y, z0 + dz), P(x1 + dx, y, z0 + dz), P(x1 + dx, y, z1 + dz), P(x0 + dx, y, z1 + dz)], xs = right ? x1 : x0;
  g.poly(q((l[0] / l[1]) * h * 1.3, (l[2] / l[1]) * h * 0.9, 0), { fill: look.shadow, alpha: 0.5 });
  g.poly([P(xs, -h, z0), P(xs, 0, z0), P(xs, 0, z1), P(xs, -h, z1)], { fill: w.tone([right ? 1 : -1, 0, 0], look.wood), stroke: look.edge, width: 1.1 }).poly([P(x0, -h, z1), P(x1, -h, z1), P(x1, 0, z1), P(x0, 0, z1)], { fill: w.tone([0, 0, 1], look.wood), stroke: look.edge, width: 1.1 }).poly(q(0, 0, -h), { fill: w.tone([0, -1, 0], look.wood), stroke: look.edge, width: 1.3 });
  const color = mix(look.edge, look.ground, 0.35), of = (t) => [...t.padStart(6)].map((c) => ({ color, ink: look.ink, text: c.trim(), size: 26 })), name = of("BAKERY"), a = of(worth(st.from)), b = of(worth(Math.round(st.to))), lo = Math.floor(st.to + 1e-6), c = of(worth(lo)), d = of(worth(lo + 1));
  range(6, (i) => { const s = smooth(part(st.sum, i * 0.1, 0.5 + i * 0.1)), t = smooth(part(st.wave, 0.2 + i * 0.04, 0.42 + i * 0.04)), f = smooth(part(st.to - lo, i * 0.08, 0.6 + i * 0.08)), side = s < 0.999 ? { a: name[i], b: t > 0.5 ? b[i] : a[i], turn: s } : t < 0.999 ? { a: a[i], b: b[i], turn: t } : { a: c[i], b: d[i], turn: f }; if (side.a.text === side.b.text) side.turn = 0; panel(w, { c: [-71.25 + 28.5 * i, -h - 0.2, 137], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], hu: 13.4, hv: 14.8, seam: true, ...side }); });
}

// ---- A share on its own: one block. Its front flap turns over and shows the whole bakery.
const tiny = (look) => ({ color: look.blue, pic: (g, T) => {
  const f = 0.0735, q = ([x, z]) => [x * f, 9.7 - z * f], fine = (C * f * g.ctx.getTransform().a) > 5; g.rect(-11.6, 9.7, 23.2, 2, { fill: T(look.grass) });
  const outline = [[-120, 0], [-120, 192], [-96, 192], [-96, 216], [-72, 216], [-72, 240], [-48, 240], [-48, 264], [-24, 264], [-24, 288], [24, 288], [24, 264], [48, 264], [48, 240], [72, 240], [72, 216], [96, 216], [96, 192], [120, 192], [120, 0]].map(q);
  g.poly(outline, { fill: T(shade(look.paper, 0.1)), stroke: look.edge, width: 1.1 }); const by = new Map(); for (let r = 0; r < ROWS; r++) for (let c = 0; c < 10; c++) if (has(c, r)) { const p = front(look, c, r); if (p.kind === "wall") continue; const [x, y] = q([xOf(c), (r + 1) * C]), k = C * f, l = by.get(p.tint) ?? []; l.push([[x, y], [x + k, y], [x + k, y + k], [x, y + k]]); by.set(p.tint, l); }
  for (const [col, l] of by) g.poly(l, { fill: T(col) }); const [bx, bz] = q([-90, 155]); g.rect(bx, bz, 180 * f, 34 * f, { fill: T(look.wood), stroke: look.edge, width: 0.6 });
  if (fine) { g.line([...range(9, (i) => { const x = -96 + i * C, top = 192 + Math.max(0, Math.min(i + 1, 9 - i)) * C; return [q([x, 0]), q([x, Math.min(288, top)])]; }), ...range(11, (i) => { const [a, b] = edges(i + 1); return [q([xOf(a), (i + 1) * C]), q([xOf(b) + C, (i + 1) * C])]; })], { stroke: look.edge, width: 0.6, alpha: 0.45 }); g.type("BAKERY", [0, bz + 17.6 * f], 26 * f, { fill: look.ink, weight: 600, track: 3 * f }); }
} });
/** at: its middle. spin: degrees about the upright, tip: degrees leaning back, open: 0 the piece of the bakery, 1 the little picture, side: what its front showed before */
export function share(w, look, i, { at, spin = 0, tip = 0, open = 0, now }) {
  const a = (spin * Math.PI) / 180, t = (tip * Math.PI) / 180, u = [Math.cos(a), Math.sin(a), 0], n0 = [Math.sin(a), -Math.cos(a), 0], n = n0.map((v, j) => v * Math.cos(t) + (j === 2 ? Math.sin(t) : 0)), v = n0.map((q, j) => -q * Math.sin(t) + (j === 2 ? Math.cos(t) : 0)), h = C / 2, go = (...m) => at.map((p, j) => p + u[j] * m[0] * h + v[j] * m[1] * h + n[j] * m[2] * h), neg = (q) => q.map((x) => -x), [c, d] = LOOSE[i];
  cast(w, [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => go(x, y, z)))));
  return w.paint(at, () => {
    const L = lens(w), sees = (q) => q[0] * w.eye[0] + q[1] * w.eye[1] + q[2] * w.eye[2] > 0, side = { ...flank(look, d, 11) }, back = (m, e, f, q) => { const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => L.P(m.map((p, j) => p + (e[j] * x + f[j] * y) * h))); w.g.poly(s, { fill: look.edge, stroke: look.edge, width: 1.8 }); };
    const list = [[go(0, 0, 1), u, v, n, 0], [go(1, 0, 0), neg(n), v, u, 1], [go(-1, 0, 0), n, v, neg(u), 1], [go(0, 1, 0), u, neg(n), v, 2], [go(0, -1, 0), u, n, neg(v), 1], [go(0, 0, -1), neg(u), v, neg(n), 1]].filter((f) => sees(f[3]));
    for (const f of list) back(...f); for (const [m, e, f, q, k] of list) { const base = k === 0 ? front(look, c, 11) : k === 2 ? roof(look, c + 11, d) : side, was = now(base, slot(i)); panel(w, k === 0 && open > 0 ? { c: m, u: e, v: f, n: q, a: was.turn > 0.5 ? was.b : was.a, b: tiny(look), turn: open } : { c: m, u: e, v: f, n: q, ...was }); }
  });
}

/** What the lifted share shades: the ridge of the roof under it, and the step below the ridge. */
export function roofShadow(w, look, at, spin, k) {
  const a = (spin * Math.PI) / 180, h = C / 2, [lx, ly, lz] = w.light, ring = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, y]) => [at[0] + x * Math.cos(a) - y * Math.sin(a), at[1] + x * Math.sin(a) + y * Math.cos(a)]);
  w.paint(at.map((v, j) => v - w.eye[j] * 3), () => {
    for (const [z, x0, x1, y0] of [[12 * C, 0, C, C], [12 * C, -C, 0, 0], [11 * C, C, 2 * C, 0], [11 * C, 0, C, 0]]) {
      const drop = (e) => ring.map(([x, y]) => { const n = ((at[2] + e - z) * 0.62) / lz; return w.p([x - lx * n, y - ly * n, z]); }), lo = drop(-h), hi = drop(h), area = (q) => q.reduce((s, p, i) => { const r = q[(i + 1) % q.length]; return s + p[0] * r[1] - r[0] * p[1]; }, 0), parts = [lo, hi, ...lo.map((p, i) => [p, lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]])].map((q) => (area(q) < 0 ? [...q].reverse() : q));
      w.g.with({ clip: [[x0, y0], [x1, y0], [x1, DEEP * C], [x0, DEEP * C]].map(([x, y]) => w.p([x, z === 11 * C && x0 === 0 && y > C ? C : y, z])) }, () => w.g.poly(parts, { fill: look.shadow, alpha: 0.42 * k }));
    }
  });
}

// ---- The same house seen from far away, for a whole city of them. Every face still shows its price.
const eight = (m, L, e, f) => range(13, (i) => { const t = (i / 12) * Math.PI * 2; return L.P(m.map((p, j) => p + e[j] * 3.1 * Math.sin(2 * t) + f[j] * 5.6 * Math.cos(t))); });
export function farHouse(w, look, [x, y]) {
  cast(w, HOUSE.map((p) => [p[0] + x, p[1] + y, p[2]]));
  return w.paint([x, y, 0], () => {
    const g = w.g, L = lens(w), right = w.eye[0] > 0, S = right ? [0, 1, 0] : [0, -1, 0], q = (C * L.k) / g.px, sets = [new Map(), new Map(), new Map()], marks = [[], []], put = (k, col, m, e, f, ink) => { const l = sets[k].get(col) ?? []; l.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => L.P(m.map((p, n) => p + (e[n] * i + f[n] * j) * (C / 2))))); sets[k].set(col, l); if (q > 6) marks[ink === look.edge ? 0 : 1].push(eight(m, L, e, f)); };
    const N = [[0, 0, 1], [right ? 1 : -1, 0, 0], [0, -1, 0]], flat = shade(look.paper, 0.01), tile = mix(look.red, look.wood, 0.42), tint = (p) => (p.kind === "wall" ? flat : p.kind === "stone" ? mix(look.paper, look.wood, 0.38) : p.kind === "roof" ? tile : p.tint);
    for (let r = 0; r < ROWS; r++) { const [c0, c1] = edges(r), z = r * C; for (let c = c0; c <= c1; c++) { const X = x + xOf(c) + C / 2, p = front(look, c, r); put(2, w.tone(N[2], tint(p)), [X, y, z + C / 2], [1, 0, 0], [0, 0, 1], p.ink); if (!has(c, r + 1)) for (let d = 0; d < DEEP; d++) put(0, w.tone(N[0], tile), [X, y + d * C + C / 2, z + C], [1, 0, 0], [0, 1, 0], look.paper); } for (let d = 0; d < DEEP; d++) { const p = flank(look, d, r); put(1, w.tone(N[1], tint(p)), [x + xOf(right ? c1 : c0) + (right ? C : 0), y + d * C + C / 2, z + C / 2], S, [0, 0, 1], p.ink); } }
    sets.forEach((s) => { for (const [col, l] of s) g.poly(l, { fill: col, stroke: look.edge, width: 0.5 }); }); if (marks[0].length) g.line(marks[0], { stroke: look.edge, width: 0.8, alpha: 0.8 }).line(marks[1], { stroke: shade(look.paper, 0.12), width: 0.8, alpha: 0.9 });
  }, { layer: -0.5 });
}

/** The newspaper with the bad news. */
export function newspaper(w, look, at, turn) {
  const ink = mix(look.edge, look.wood, 0.12), k = 1.3;
  sheet(w, look, { at, size: [190 * k, 132 * k], turn }, (page) => page.with({ scale: k }, () => { const g = page;
    g.type("THE DAILY LOAF", [0, -51], 17, { fill: ink, weight: 600, track: 1.6 }).line([[[-87, -41], [87, -41]], [[-87, -38.6], [87, -38.6]]], { stroke: ink, thick: 0.7 });
    g.type("SECOND BAKERY", [0, -21], 20, { fill: ink, weight: 700 }).type("OPENS NEXT DOOR", [0, 0], 16.5, { fill: ink, weight: 600 });
    g.line(range(8, (i) => [[18, 15 + i * 6.2], [i === 7 ? 56 : 86, 15 + i * 6.2]]), { stroke: ink, thick: 1.3, alpha: 0.55 }).rect(-86, 12, 96, 48, { fill: mix(look.paper, look.blue, 0.35), stroke: ink, thick: 0.8 });
    for (const [x, c] of [[-58, look.paper], [-18, look.red]]) { const k = 0.142, at = ([a, b]) => [x + a * k, 60 - b * k], s = [[-120, 0], [-120, 192], [-96, 192], [-96, 216], [-72, 216], [-72, 240], [-48, 240], [-48, 264], [-24, 264], [-24, 288], [24, 288], [24, 264], [48, 264], [48, 240], [72, 240], [72, 216], [96, 216], [96, 192], [120, 192], [120, 0]].map(at); g.poly(s, { fill: shade(c, 0.05), stroke: ink, thick: 0.9 }).rect(x - 3.4, 60 - 13.6, 6.8, 13.6, { fill: ink }).rect(x - 14, 60 - 21, 28, 4, { fill: mix(look.red, look.edge, c === look.red ? 0.5 : 0.1) }).rect(x - 13.4, 60 - 11, 7, 8, { fill: ink, alpha: 0.75 }).rect(x + 6.4, 60 - 11, 7, 8, { fill: ink, alpha: 0.75 }); }
  }));
}
