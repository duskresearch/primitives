// What the green screen page needs of its own: the other film (a town at night), a way to turn a drawing into real pixels,
// and the test itself. Every pixel on the page is sampled from the drawings and keyed by its own three numbers.
import { hash, lerp } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SET, GROUND } from "./parts.mjs";

export const rgb = (c) => { if (c[0] === "#") return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return c.match(/[\d.]+/g).map(Number); };
/** How much greener a pixel is than it is anything else: green minus the larger of red and blue. */
export const greenness = (p) => p[1] - Math.max(p[0], p[2]);
export const isGreen = (c) => { if (typeof c !== "string") return false; const p = rgb(c); return greenness(p) > 0.2 * p[1] && greenness(p) > 3; };

/** The other film: the same street as everywhere in the field, sliding by as she walks. x across, y down, her feet at y 95. */
export function town(g, look, { along = 0, span = [-220, 220], frame = 0 } = {}) {
  const [a, b] = span, lay = (name, d, o = {}) => { const k = 450 / d; g.with({ scale: k }, () => SET[name](g, look, { span: [a / k, b / k], ...o })); };
  g.rect(a, -420, b - a, 292, { fill: shade(look.night, -0.42) });
  g.with({ scale: 0.346 }, () => SET.sky(g, look, { span: [a / 0.346, b / 0.346] }));
  lay("moon", 1200, { at: [215, -178] }); lay("town", 1050, { along });
  const top = (GROUND * 450) / 1050;
  g.rect(a, top, b - a, 330, { fill: g.linear([0, top], [0, 215], [[0, mix(look.night, look.velvet, 0.5)], [0.3, shade(mix(look.night, look.velvet, 0.4), -0.3)], [1, shade(look.night, -0.52)]]) });
  const boards = []; for (let i = Math.floor((along - 560) / 48); i <= (along + 560) / 48; i++) boards.push([[((i * 48 - along) * 450) / 1050, top], [((i * 48 - along) * 450) / 130, (GROUND * 450) / 130]]);
  g.line(boards, { stroke: look.edge, width: 0.9, alpha: 0.42 });
  lay("post", 600, { along }); lay("rain", 400, { frame });
}

// ---- A pretend page that writes down every filled shape, in page units
const flatten = (pts) => (Array.isArray(pts[0]?.[0]) ? pts : [pts]);
const ringOf = (c, rx, ry = rx, n = 16, t = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a); return [c[0] + x * Math.cos(t) - y * Math.sin(t), c[1] + x * Math.sin(t) + y * Math.cos(t)]; });
const area = (p) => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0);
/** A thick line as outlines that all turn the same way, so together they make one shape. */
export function capsule(pts, thick) {
  const h = thick / 2, out = []; for (const l of flatten(pts)) l.forEach((p, i) => { out.push(ringOf(p, h, h, 12)); const q = l[i + 1]; if (!q) return; const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(-(q[1] - p[1]) / d) * h, ((q[0] - p[0]) / d) * h], r = [[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]]; out.push(area(r) > 0 ? r : r.reverse()); });
  return out;
}
export function record(look, draw) {
  const ops = []; let M = [1, 0, 0, 1, 0, 0], A = 1;
  const T = ([x, y]) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]], size = () => Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]));
  const add = (c, paint, a = 1) => { if (paint && a > 0.02) ops.push({ c: c.map((l) => l.map(T)), paint: typeof paint === "string" ? { flat: rgb(paint) } : paint, a: a * A }); return g; };
  const stops = (l) => l.map(([t, c]) => [t, rgb(c)]);
  const g = {
    look, px: 0.4, ink: look.ink,
    with(o, fn) { const m = M, a = A, s = o.scale ?? 1, [sx, sy] = Array.isArray(s) ? s : [s, s], r = o.rot ?? 0, c = Math.cos(r), n = Math.sin(r), at = T(o.at ?? [0, 0]); M = [(m[0] * c + m[2] * n) * sx, (m[1] * c + m[3] * n) * sx, (m[2] * c - m[0] * n) * sy, (m[3] * c - m[1] * n) * sy, ...at]; A *= o.alpha ?? 1; fn(); M = m; A = a; return g; },
    poly: (p, o = {}) => add(flatten(p), o.fill, o.alpha), circle: (c, r, o = {}) => add([ringOf(c, r)], o.fill, o.alpha), ellipse: (c, x, y, o = {}, t = 0) => add([ringOf(c, x, y, 16, t)], o.fill, o.alpha),
    rect: (x, y, w, h, o = {}) => add([[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]], o.fill, o.alpha),
    line: (p, o = {}) => (o.thick ? add(capsule(p, o.thick), o.stroke, o.alpha) : g),
    glow: (c, r, color, k = 1) => add([ringOf(c, r, r, 24)], { mid: T(c), r: r * size(), stops: stops([[0, color], [1, color]]), fade: k * 0.55 }),
    linear: (a, b, l) => ({ a: T(a), b: T(b), stops: stops(l) }), radial: (c, r, l) => ({ mid: T(c), r: r * size(), stops: stops(l) }), shadow: () => g, dot: () => g, label: () => g, type: () => g,
  };
  draw(g); return ops;
}
function tint(paint, x, y) {
  if (paint.flat) return paint.flat;
  const t = paint.a ? ((x - paint.a[0]) * (paint.b[0] - paint.a[0]) + (y - paint.a[1]) * (paint.b[1] - paint.a[1])) / ((paint.b[0] - paint.a[0]) ** 2 + (paint.b[1] - paint.a[1]) ** 2) : Math.hypot(x - paint.mid[0], y - paint.mid[1]) / paint.r, s = paint.stops;
  if (paint.fade) return [...s[0][1].slice(0, 3), paint.fade * Math.max(0, 1 - t) ** 2];
  if (t <= s[0][0]) return s[0][1]; for (let i = 1; i < s.length; i++) if (t <= s[i][0]) { const k = (t - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return [0, 1, 2].map((j) => lerp(s[i - 1][1][j], s[i][1][j], k)); } return s[s.length - 1][1];
}
/** Turn recorded shapes into pixels: nx by ny squares of size c from x0, y0. Each is the mean of four samples. Returns [r, g, b] per pixel. */
export function raster(ops, x0, y0, nx, ny, c, bg) {
  const W = nx * 2, H = ny * 2, h = c / 2, buf = new Float32Array(W * H * 3); for (let i = 0; i < W * H; i++) buf.set(bg(x0 + (i % W + 0.5) * h, y0 + (Math.floor(i / W) + 0.5) * h), i * 3);
  const mark = new Uint8Array(W);
  for (const o of ops) {
    let lo = Infinity, hi = -Infinity; for (const l of o.c) for (const p of l) { if (p[1] < lo) lo = p[1]; if (p[1] > hi) hi = p[1]; }
    for (let j = Math.max(0, Math.ceil((lo - y0) / h - 0.5)); j < H; j++) {
      const y = y0 + (j + 0.5) * h; if (y > hi) break; let any = false;
      for (const l of o.c) { const xs = []; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; if (p[1] > y !== q[1] > y) xs.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])); } if (!xs.length) continue; xs.sort((m, n) => m - n);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let k = Math.max(0, Math.ceil((xs[i] - x0) / h - 0.5)); k < W && x0 + (k + 0.5) * h < xs[i + 1]; k++) { mark[k] = 1; any = true; } }
      if (!any) continue;
      for (let k = 0; k < W; k++) if (mark[k]) { mark[k] = 0; const t = tint(o.paint, x0 + (k + 0.5) * h, y), a = o.a * (t[3] ?? 1), q = (j * W + k) * 3; for (let m = 0; m < 3; m++) buf[q + m] += (t[m] - buf[q + m]) * a; }
    }
  }
  return (i, j) => { const out = [0, 0, 0]; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = ((j * 2 + v) * W + i * 2 + u) * 3; for (let m = 0; m < 3; m++) out[m] += buf[q + m] / 4; } return out; };
}

/** Draw something, but wherever its own color passes the green test, show `behind` instead. top(x) is how far up the change has come; null for all of it. */
export function keyed(g, draw, behind, wave) {
  const base = g.ctx.getTransform(), tag = new WeakMap(); let self;
  const hole = (shape, local) => { const paint = () => { g.ctx.save(); g.ctx.setTransform(base); wave ? g.with({ clip: wave }, behind) : behind(); g.ctx.restore(); }; g.with({ clip: shape }, paint); };
  const green = (c) => (typeof c === "string" ? isGreen(c) : c && typeof c === "object" ? tag.get(c) : false);
  const over = {
    linear: (a, b, l) => { const p = g.linear(a, b, l); if (p && typeof p === "object") tag.set(p, isGreen(l[Math.min(1, l.length - 1)][1])); return p; },
    poly: (p, o = {}) => { if (green(o.fill)) { if (wave) g.poly(p, o); hole(p); } else g.poly(p, o); return self; },
    circle: (c, r, o = {}) => { if (green(o.fill)) { if (wave) g.circle(c, r, o); hole(ringOf(c, r)); } else g.circle(c, r, o); return self; },
    line: (p, o = {}) => { const sleeve = o.thick === 7.4; if (green(o.stroke) || sleeve) { if (wave) g.line(p, o); if (o.thick) hole(capsule(p, o.thick + (sleeve ? 0.4 : 0))); } else g.line(p, o); return self; },
  };
  self = new Proxy(g, { get(t, k) { if (over[k]) return over[k]; const v = t[k]; return typeof v === "function" ? (...a) => { const r = v.apply(t, a); return r === t ? self : r; } : v; } });
  draw(self);
}

/** The studio wall behind the cloth: old brick, a ladder, a wooden floor. */
export function studio(g, look, { span = [-220, 220], base = 67.5 } = {}) {
  const [a, b] = span, brick = mix(look.velvet, look.film, 0.3), rows = [], posts = [];
  g.rect(a, -420, b - a, base + 420, { fill: g.linear([a, 0], [b, 0], [[0, shade(brick, -0.28)], [0.35, shade(brick, -0.4)], [1, shade(brick, -0.6)]]) });
  for (let i = 0; base - i * 11 > -420; i++) { const y = base - i * 11; rows.push([[a, y], [b, y]]); for (let x = Math.floor(a / 26) * 26 + (i % 2) * 13; x < b; x += 26) { posts.push([[x, y], [x, y - 11]]); const h = hash(i * 57 + Math.round(x / 13), 5); if (h > 0.8) g.rect(x, y - 11, 26, 11, { fill: shade(brick, h > 0.9 ? -0.1 : -0.62), alpha: 0.35 }); } }
  g.line([...rows, ...posts], { stroke: look.edge, width: 0.9, alpha: 0.6 });
  g.rect(a, base, b - a, 330, { fill: g.linear([0, base], [0, 200], [[0, shade(look.wood, -0.55)], [1, shade(look.wood, -0.35)]]) });
  const boards = []; for (let i = -12; i <= 12; i++) boards.push([[i * 24, base], [i * 24 * 2.6, base + 220]]); g.line(boards, { stroke: look.edge, width: 0.9, alpha: 0.6 }).line([[a, base], [b, base]], { stroke: look.edge, width: 1.6 });
  g.rect(a, base - 9, b - a, 9, { fill: shade(look.wood, -0.5), stroke: look.edge, width: 1 });
}
export { alpha };
