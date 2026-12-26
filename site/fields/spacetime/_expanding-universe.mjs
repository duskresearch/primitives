// A field of galaxies that can be watched from any one of them, and the brass pin that holds one still. Used by expanding-universe.mjs.
import { TAU, hash, lerp, mod, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { galaxy, tint } from "./parts.mjs";

export const SQ = 120, NOW = 13.8, SUN = 4.57; // one square of space today, then the ages of the universe and the Sun in billions of years
/** How big space is at an age in billions of years, with 1 for today. Measured: 67.7 km/s per megaparsec, 31% matter. */
export const size = (age) => 0.76586 * Math.sinh(0.086269 * Math.max(age, 0)) ** (2 / 3);
/** Our galaxy, and the one that is pinned next (on a page, on a phone). Each has a neighbor one square away and another three squares away. */
export const US = [0, 0], OTHER = [[7 * SQ, 2 * SQ], [2 * SQ, 5 * SQ]];
const FIXED = { "0,0": 56, "1,3": 44, "7,2": 44, "8,2": 27, "10,2": 33, "2,5": 44, "3,5": 27, "5,5": 33 }; // these stand in the middle of their squares

// Every square has one big galaxy in it and a few small ones, always the same ones
const CELLS = new Map(), wild = (n, k) => (Math.acos(hash(n, k)) * 180) / Math.PI;
export const cell = (i, j) => {
  const key = i * 8192 + j; let c = CELLS.get(key); if (c) return c;
  const n = (i + 900) * 1861 + j + 900, own = FIXED[`${i},${j}`], heart = (j + 1) % 4 === 0 && (i - 1 - (((j + 1) / 4) & 1 ? 2 : 0)) % 5 === 0, off = own ? 0 : 0.33 * SQ, dx = off * spread(n, 1), dy = off * spread(n, 2), r = own ?? (heart ? 34 : lerp(12, 30, hash(n, 3) ** 1.5));
  c = { x: i * SQ + dx, y: j * SQ + dy, dx, dy, r, turn: 360 * hash(n, 4), lean: own ? 24 : heart ? 20 + 25 * hash(n, 5) : Math.min(78, wild(n, 5)), seed: 1 + Math.floor(6 * hash(n, 6)) };
  c.wee = range(6, (k) => ({ x: (i + spread(n * 7 + k, 11) / 2) * SQ, y: (j + spread(n * 7 + k, 12) / 2) * SQ, r: lerp(1.7, 5, hash(n * 7 + k, 13) ** 2), rot: Math.PI * hash(n * 7 + k, 14), flat: lerp(0.35, 1, hash(n * 7 + k, 15)) })).filter((q) => Math.hypot(q.x - c.x, q.y - c.y) > r * 1.05 + 5 && !(Math.abs(q.x) < 60 && q.y < 0 && q.y > -112));
  CELLS.set(key, c); return c;
};
/** The big galaxy nearest to a place. */
export const nearest = (x, y) => { let best, far = 1e9; const I = Math.round(x / SQ), J = Math.round(y / SQ); for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) { const c = cell(i, j), d = Math.hypot(c.x - x, c.y - y); if (d < far) { far = d; best = c; } } return { c: best, d: far }; };
/** The galaxies we watch from when every place has its own view, and which of them is nearest to a point: [x, y, how clearly it is the nearest]. */
export const hub = (I, J) => cell(5 * I + (J & 1 ? 2 : 0) + 1, 4 * J - 1);
const watcher = (x, y) => { let a, d1 = 1e9, d2 = 1e9; const J0 = Math.round((y / SQ + 1) / 4), I0 = Math.round((x / SQ - 1) / 5); for (let J = J0 - 1; J <= J0 + 1; J++) for (let I = I0 - 1; I <= I0 + 1; I++) { const c = hub(I, J), d = Math.hypot(c.x - x, c.y - y); if (d < d1) { d2 = d1; d1 = d; a = c; } else if (d < d2) d2 = d; } return [a.x, a.y, smooth((d2 - d1) / 90)]; };

/** The sheet as it lies on the page: where a point goes, and which squares can be seen while `held` stands still and space has size a. */
const lie = (w, held, a) => {
  const o = w.p([0, 0, 0]), ex = w.p([1, 0, 0]), ey = w.p([0, 1, 0]), A = ex[0] - o[0], B = ex[1] - o[1], C = ey[0] - o[0], D = ey[1] - o[1], det = A * D - B * C, [x0, y0, x1, y1] = w.g.env.view, I = [], J = [];
  for (const [X, Y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) { const u = X - o[0], v = Y - o[1]; I.push((held[0] + ((u * D - v * C) / det - held[0]) / a) / SQ); J.push((held[1] + ((v * A - u * B) / det - held[1]) / a) / SQ); }
  const pad = 0.8 + 0.5 / Math.max(a, 0.02); // a universe of no size would need squares without end
  return { o, A, B, C, D, X: (x, y) => o[0] + x * A + y * C, Y: (x, y) => o[1] + x * B + y * D, i0: Math.floor(Math.min(...I) - pad), i1: Math.ceil(Math.max(...I) + pad), j0: Math.floor(Math.min(...J) - pad), j1: Math.ceil(Math.max(...J) + pad) };
};

const ARMS = range(7, (seed) => { const b = (2.1 + hash(seed, 71) * 1.3) * 1.25, at = (u, k, s) => { const q = b * Math.log(u + 0.09) + k * Math.PI, m = u + s * 0.085 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12)); return [m * Math.cos(q), m * Math.sin(q)]; }; return [0, 1].map((k) => [...range(13, (i) => at(0.12 + (0.86 * i) / 12, k, 1)), ...range(13, (i) => at(0.98 - (0.86 * i) / 12, k, -1))]); });
const BINS = 8, TOP = 1.2, STRETCH = 0.0009; // eight colors of light, from not stretched to stretched 2.3 times. One square is about 1.4 billion light-years
/** All the galaxies in sight, each with the streak it has left since space had size `was`.
 *  o: { held (the point that stands still), a, was, many (0: seen from `held`, 1: every place seen from its own galaxy), rest (galaxies keep their place in the old part of their square), calm (0-1: fewer small ones), dim (0-1), keep(i, j) (true for galaxies that are not dimmed), alpha } */
export function field(w, look, { held, a, was, many = 0, rest = 0, calm = 0, dim = 0, keep = () => false, alpha: al = 1 }) {
  if (al <= 0.01) return;
  const { g } = w, cx = g.ctx, px = g.px, L = lie(w, held, a), det = L.A * L.D - L.B * L.C, cp = Math.sqrt(1 - w.eye[2] ** 2), crowd = a < 0.4, grown = smooth((a - 0.4) / 0.1), small = smooth((a - 0.5) / 0.2) * (1 - calm), near = [], gone = a - was > 0.002;
  const empty = () => range(BINS, () => ({ long: [], thin: [], discs: [], arms: [], dots: [] })), bins = empty(), kept = empty(); let X, Y, k;
  const put = (x, y, r, set, up = 0) => { // where a galaxy is now, and the streak behind it as seen from whoever is watching
    let ox = held[0], oy = held[1], see = 1; if (many > 0.01) { const [hx, hy, q] = watcher(x, y); ox += (hx - ox) * many; oy += (hy - oy) * many; see += (q - 1) * many; }
    const dx = x - ox, dy = y - oy, hx = held[0] + a * (x - held[0]), hy = held[1] + a * (y - held[1]), back = a - was; k = 1 + Math.sqrt(dx * dx + dy * dy) * STRETCH; const b = set[Math.min(BINS - 1, Math.floor((Math.log2(k) / TOP) * BINS))]; X = L.X(hx, hy); Y = L.Y(hx, hy);
    if (gone && see > 0.05) (r / px > 3.2 ? b.long : b.thin).push(L.X(hx - back * dx, hy - back * dy), L.Y(hx - back * dx, hy - back * dy), X, Y - up, r * see);
    return b;
  };
  for (let i = L.i0; i <= L.i1; i++) for (let j = L.j0; j <= L.j1; j++) {
    const c = cell(i, j), f = lerp(1, was / a, rest), set = dim > 0.01 && keep(i, j) ? kept : bins, r = c.r, l = (c.lean * Math.PI) / 180, C = Math.cos(l), S = Math.sin(l), z = S * r * 0.8, b = put(i * SQ + c.dx * f, j * SQ + c.dy * f, r, set, z * cp); // z lifts a tilted galaxy clear of the sheet
    const t = (c.turn * Math.PI) / 180, st = Math.sin(t), ct = Math.cos(t), full = crowd ? 0 : grown * smooth((r / px - lerp(38, 24, smooth((a - 0.5) / 0.25))) / 12);
    const q = [(ct * L.A + st * C * L.C) * r, (ct * L.B + st * C * L.D - st * S * cp) * r, (st * L.A - ct * C * L.C) * r, (st * L.B - ct * C * L.D + ct * S * cp) * r, X, Y - z * cp, 1 - full, c.seed]; b.discs.push(q); if (r / px > 6 && !crowd) b.arms.push(q);
    if (full > 0) { const u = X - L.o[0], v = Y - L.o[1]; near.push([[(u * L.D - v * L.C) / det, (v * L.A - u * L.B) / det, z], c, k, full * (set === kept ? 1 : 1 - dim)]); }
    if (small > 0.01) for (const e of c.wee) { const bb = put(e.x, e.y, e.r, bins); if (e.r / px > 3.2) { const m = e.r * 1.7, cr = Math.cos(e.rot), sr = Math.sin(e.rot); bb.discs.push([cr * m, sr * m, -sr * m * e.flat, cr * m * e.flat, X, Y, small, 0]); } else bb.dots.push(X, Y, Math.max(e.r, px * 0.9), e.flat, e.rot); }
  }
  // one shape at a time: a single path with thousands of streaks in it takes ten times as long to fill
  const streak = (x0, y0, x1, y1, h) => { const q = Math.atan2(y1 - y0, x1 - x0), sx = Math.sin(q) * h, sy = Math.cos(q) * h; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1 - sx, y1 + sy); if (h > 1.2 * px) cx.arc(x1, y1, h, q + Math.PI / 2, q - Math.PI / 2, true); else cx.lineTo(x1 + sx, y1 - sy); cx.fill(); };
  const paint = (set, q) => set.forEach((b, n) => {
    const c = tint(look, 2 ** (((n + 0.5) / BINS) * TOP)), hot = mix(c, look.ink, 0.5), base = cx.globalAlpha * q, clear = alpha(c, 0), low = alpha(c, 0.08), mid = alpha(c, 0.34), high = alpha(c, 0.56), each = (list, step, fn) => { for (let m = 0; m < list.length; m += step) fn(list[m], list[m + 1], list[m + 2], list[m + 3], list[m + 4]); };
    each(b.long, 5, (x0, y0, x1, y1, r) => {
      const long = Math.hypot(x1 - x0, y1 - y0); if (long < 2 * px) return;
      if (r / px > 7) { const e = 1 - Math.min(0.55, (0.5 * r) / long), f = cx.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, low); f.addColorStop(e * 0.6, mid); f.addColorStop(e, high); f.addColorStop(1, clear); cx.fillStyle = f; cx.globalAlpha = base; streak(x0, y0, x1, y1, r * 0.2); cx.globalAlpha = base * 0.75; streak(x0, y0, x1, y1, r * 0.075); }
      else { cx.fillStyle = c; cx.globalAlpha = base * 0.3; streak(x0, y0, x1, y1, r * 0.27); cx.globalAlpha = base * 0.42; streak(lerp(x0, x1, 0.4), lerp(y0, y1, 0.4), x1, y1, r * 0.15); }
    });
    cx.fillStyle = c; if (small > 0.01) { cx.globalAlpha = base * 0.44 * small; each(b.thin, 5, (x0, y0, x1, y1, r) => streak(x0, y0, x1, y1, Math.max(r * 0.3, px * 0.85))); cx.globalAlpha = base * 0.4 * small; each(b.thin, 5, (x0, y0, x1, y1, r) => streak(lerp(x0, x1, 0.5), lerp(y0, y1, 0.5), x1, y1, Math.max(r * 0.2, px * 0.7))); }
    if (b.dots.length) { cx.globalAlpha = base * 0.85 * small; cx.beginPath(); each(b.dots, 5, (x, y, r, flat, rot) => { cx.moveTo(x + r * Math.cos(rot), y + r * Math.sin(rot)); cx.ellipse(x, y, r, r * flat, rot, 0, TAU); }); cx.fill(); }
    const soft = cx.createRadialGradient(0, 0, 0, 0, 0, 1.25); for (const [e, col, v] of [[0, hot, 1], [0.1, hot, 0.92], [0.2, c, 0.6], [0.42, c, 0.3], [0.7, c, 0.12], [1, c, 0]]) soft.addColorStop(e, alpha(col, v)); cx.fillStyle = soft;
    for (const d of b.discs) { if (d[6] < 0.01) continue; cx.save(); cx.transform(d[0], d[1], d[2], d[3], d[4], d[5]); cx.globalAlpha = base * d[6]; cx.beginPath(); cx.arc(0, 0, 1.25, 0, TAU); cx.fill(); cx.restore(); }
    cx.fillStyle = c; cx.globalAlpha = base * 0.5 * grown; for (const d of b.arms) if (d[6] > 0.5) { cx.save(); cx.transform(d[0], d[1], d[2], d[3], d[4], d[5]); cx.beginPath(); for (const p of ARMS[d[7]]) { cx.moveTo(p[0][0], p[0][1]); for (let m = 1; m < p.length; m++) cx.lineTo(p[m][0], p[m][1]); } cx.fill(); cx.restore(); }
    cx.globalAlpha = base / (q || 1);
  });
  g.with({ alpha: al }, () => { paint(bins, 1 - dim); if (dim > 0.01) paint(kept, 1); });
  for (const [at, c, m, v] of near) galaxy(w, look, { at, r: c.r, turn: c.turn, lean: c.lean, seed: c.seed, stretch: m, alpha: al * v });
}

/** Space ruled into squares. o: { held, a, was, open (0 only lines, 1 the part each square has gained is painted as a strip of light), reach (how far from `held` the ruling has got), row ([i, j], the first of four squares with bright strips between them), before (squares that also show the outline they had when space had size `was`) and show (how clearly, 0-1), alpha } */
export function squares(w, look, { held, a, was, open = 0, reach = 1e4, row, before = [], show = 0, alpha: al = 1 }) {
  if (al <= 0.01) return;
  const { g } = w, cx = g.ctx, L = lie(w, held, a), strip = open * (a - was) * SQ, h = (a * SQ - strip) / 2, deep = 11 * open, dz = w.p([0, 0, -deep])[1] - w.p([0, 0, 0])[1], shown = range(10, () => []), box = (c, u, v) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => [c[0] + i * u * L.A + j * v * L.C, c[1] + i * u * L.B + j * v * L.D]);
  const mid = (i, j, k = a) => { const x = held[0] + k * (i * SQ - held[0]), y = held[1] + k * (j * SQ - held[1]); return [L.X(x, y), L.Y(x, y), Math.hypot(x - held[0], y - held[1])]; }, corner = box([0, 0], h, h);
  for (let i = L.i0; i <= L.i1; i++) for (let j = L.j0; j <= L.j1; j++) { const m = mid(i, j), k = smooth((reach - m[2]) / 260); if (k > 0.02) shown[Math.min(9, Math.floor(k * 10))].push(m); }
  const all = (list, fn) => { cx.beginPath(); for (const m of list) fn(m); };
  const top = (m) => corner.forEach((q, n) => (n ? cx.lineTo(m[0] + q[0], m[1] + q[1]) : cx.moveTo(m[0] + q[0], m[1] + q[1])));
  const side = (m) => corner.forEach((p, n) => { const q = corner[(n + 1) % 4]; if (q[0] < p[0]) { cx.moveTo(m[0] + p[0], m[1] + p[1]); cx.lineTo(m[0] + p[0], m[1] + p[1] + dz); cx.lineTo(m[0] + q[0], m[1] + q[1] + dz); cx.lineTo(m[0] + q[0], m[1] + q[1]); } });
  const [x0, y0, x1, y1] = g.env.view, face = g.linear([x0, y0], [x1, y1], [[0, mix(look.ground, look.web, 0.42)], [1, mix(look.ground, look.web, 0.2)]]);
  g.with({ alpha: al }, () => {
    if (open > 0.01 && row) { // the light in the row's strips falls off to both sides of the row
      const m = mid(row[0] + 1.5, row[1]), n = Math.hypot(L.A, L.B), c = [(-L.B / n) * SQ * 3, (L.A / n) * SQ * 3], far = mix(look.ground, look.ember, 0.16), warm = mix(shade(look.brass, -0.42), look.ember, 0.2);
      g.flood(g.linear([m[0] - c[0], m[1] - c[1]], [m[0] + c[0], m[1] + c[1]], [[0, far], [0.27, warm], [0.42, mix(look.brass, look.ember, 0.14)], [0.58, mix(look.brass, look.ember, 0.14)], [0.73, warm], [1, far]]), { alpha: open });
      for (const e of [0.5, 1.5, 2.5]) { const p = mid(row[0] + e, row[1]); p[1] += dz; g.poly(box(p, strip / 2 + 2, h), { fill: mix(look.light, look.ink, 0.35), alpha: open }).glow(p, SQ * 0.8, look.light, 0.5 * open); }
    }
    const base = cx.globalAlpha;
    shown.forEach((list, n) => { if (!list.length) return; cx.globalAlpha = (base * (n + 1)) / 10; if (open > 0.01) { all(list, side); cx.fillStyle = mix(look.web, look.light, 0.32); cx.fill(); } all(list, top); cx.fillStyle = face; cx.fill(); cx.lineWidth = 1.2 * g.px; cx.lineJoin = "miter"; cx.strokeStyle = mix(look.web, look.ink, 0.28); cx.stroke(); });
    cx.globalAlpha = base * show; if (a - was > 0.004 && show > 0.01) for (const [i, j] of before) { // the same square when the Sun was born, and the way its corners have come
      const old = box(mid(i, j, was), (was * SQ) / 2, (was * SQ) / 2), now = box(mid(i, j), (a * SQ) / 2, (a * SQ) / 2);
      g.poly(now, { fill: look.light, alpha: 0.13 }).line(old.map((p, n) => [p, now[n]]), { stroke: look.light, width: 1, alpha: 0.5 }).poly(old, { stroke: look.light, width: 1.4, dash: [5, 4], alpha: 0.9 }).poly(now, { stroke: look.light, width: 2 });
    }
    cx.globalAlpha = base;
  });
}

const AXIS = [0.38, 0.46, 0.8], CAST = [0.6, -0.76]; // the pin leans right (or left), away and up. A shadow falls this far for every unit of height
const stand = (w, held, { size: s, out = 0 }) => { const sp = w.eye[2], cp = Math.sqrt(1 - sp * sp), o = w.p([...held, 0]), q = (r, away, up) => [o[0] + r + out * 520, o[1] - ((away + out * 1500) * sp + up * cp)]; return { q, l: 128 * s, R: 20 * s }; };
/** The middle of the pin's head on the page. */
export const headOf = (w, held, o) => { const { q, l } = stand(w, held, o); return q((o.side ?? 1) * AXIS[0] * l, AXIS[1] * l, AXIS[2] * l + (o.lift ?? 0)); };
/** A brass pin stuck in the sheet. o: { size, side (1 leans right, -1 left), lift (how high its point hangs above the sheet), out (0-1: it leaves over the top of the page) } */
export function pin(g, w, look, held, o) {
  if ((o.out ?? 0) > 0.99) return;
  const { lift = 0, side = 1, size: s } = o, { q, l, R } = stand(w, held, o), H = headOf(w, held, o), T = q(0, 0, lift), S = (k) => q(side * AXIS[0] * l * k + CAST[0] * (AXIS[2] * l * k + lift), AXIS[1] * l * k + CAST[1] * (AXIS[2] * l * k + lift), 0), d = [H[0] - T[0], H[1] - T[1]], n = Math.hypot(...d) || 1, u = [d[0] / n, d[1] / n], v = [-u[1], u[0]], P = (k, x) => [T[0] + d[0] * k + v[0] * x, T[1] + d[1] * k + v[1] * x], { brass, steel, shadow, edge } = look;
  const dark = 1 / (1 + lift / 160), a = S(0), b = S(1), m = [b[0] - a[0], b[1] - a[1]], ml = Math.hypot(...m) || 1, e = [(-m[1] / ml) * 2.6 * s, (m[0] / ml) * 2.6 * s];
  g.poly([a, [b[0] + e[0], b[1] + e[1]], [b[0] - e[0], b[1] - e[1]]], { fill: g.linear(a, b, [[0, alpha(shadow, 0.6 * dark)], [Math.max(0.1, 1 - (1.7 * R) / ml), alpha(shadow, 0.5 * dark)], [1, alpha(shadow, 0)]]) });
  g.with({ at: b, rot: Math.atan2(m[1], m[0]), scale: [1.12, 0.92] }, () => g.circle([0, 0], R * 1.35, { fill: g.radial([0, 0], R * 1.35, [[0, alpha(shadow, 0.62 * dark)], [0.5, alpha(shadow, 0.52 * dark)], [0.75, alpha(shadow, 0.24 * dark)], [1, alpha(shadow, 0)]]) }));
  g.poly([P(0, 0), P(0.12, 1.1 * s), P(1, 1.9 * s), P(1, -1.9 * s), P(0.12, -1.1 * s)], { fill: shade(steel, -0.3), stroke: edge, width: 1.1 }).line([P(0.03, 0), P(0.12, -0.45 * s), P(0.9, -0.85 * s)], { stroke: shade(steel, 0.7), thick: 0.9 * s });
  const c = 1 - (R * 1.08) / n; g.poly([P(c - 0.07, 3.6 * s), P(c, 6.6 * s), P(c + 0.06, 7.4 * s), P(c + 0.06, -7.4 * s), P(c, -6.6 * s), P(c - 0.07, -3.6 * s)], { fill: g.linear(P(c, -7 * s), P(c, 7 * s), [[0, shade(brass, 0.1)], [0.3, shade(brass, 0.5)], [0.62, shade(brass, -0.2)], [1, shade(brass, -0.6)]]), stroke: edge, width: 1.1 });
  // the head is a polished ball: a window high on the left, a dark belt, and near the edge the glowing galaxy under it, mirrored small
  const glow = [H[0] - u[0] * R * 0.9, H[1] - u[1] * R * 0.9], lit = 0.35 + 0.65 * dark, tone = (list) => list.map(([k, v]) => [k, shade(brass, v)]);
  g.circle(H, R, { fill: g.radial(H, R, tone([[0, 0.5], [0.28, 0.22], [0.52, -0.1], [0.7, -0.46], [0.79, -0.6], [0.88, -0.42], [0.96, -0.22], [1, -0.36]]), [H[0] - R * 0.3, H[1] - R * 0.34]), stroke: edge, width: 1.6 });
  g.circle(H, R, { fill: g.radial(glow, R * 0.95, [[0, alpha(look.light, 0.8 * lit)], [0.2, alpha(look.light, 0.42 * lit)], [0.5, alpha(look.light, 0.12 * lit)], [1, alpha(look.light, 0)]]) });
  g.with({ at: [H[0] - R * 0.33, H[1] - R * 0.37], rot: -0.78 }, () => g.ellipse([0, 0], R * 0.23, R * 0.135, { fill: mix(look.light, look.ink, 0.6), alpha: 0.95 }));
}

const TILE = 48, GRID = 96, STEPS = [0.3, 0.65, 1.05, 1.5, 2], SEED = 41; let spots; // the first light's pattern repeats after 48 squares, and with this seed no outline runs all the way around
/** The outlines of the hotter and cooler places, from the widest to the tightest: { tone (-5 to 5), path, box } in squares. Waves run through the gas in every direction, most of them about equally long,
 *  so the spots have one usual size with finer ones between them. The real map of this light looks like that for the same reason. */
export const outlines = (seed = SEED) => {
  if (spots && seed === SEED) return spots;
  const F = new Float64Array(GRID * GRID), list = [];
  for (let n = 0; n < 64; n++) {
    const fine = n % 3 === 2, m = fine ? lerp(15, 22, hash(n, seed)) : lerp(6, 11.5, hash(n, seed)), q = TAU * hash(n, seed + 1), u = Math.round(m * Math.cos(q)), v = Math.round(m * Math.sin(q)), e = TAU * hash(n, seed + 2), s = fine ? 0.4 : 1, wave = (f, k, o) => range(GRID, (i) => f((TAU * k * i) / GRID + o)), cu = wave(Math.cos, u, e), su = wave(Math.sin, u, e), cv = wave(Math.cos, v, 0), sv = wave(Math.sin, v, 0);
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) F[j * GRID + i] += s * (cu[i] * cv[j] - su[i] * sv[j]);
  }
  let sum = 0; for (let n = 0; n < F.length; n++) sum += F[n] * F[n];
  const rms = Math.sqrt(sum / F.length), U = [0, 1, 1, 0], V = [0, 0, 1, 1];
  for (const sign of [1, -1]) STEPS.forEach((level, step) => {
    const edge = level * rms, at = (i, j, c) => sign * F[((j + V[c & 3] + 4 * GRID) % GRID) * GRID + ((i + U[c & 3] + 4 * GRID) % GRID)] - edge, seen = new Uint8Array(F.length), loops = [];
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { // follow the line where the gas is exactly this hot, from one little cell to the next. Every line crosses the lower side of some cell from hot to cool
      if (sign * F[j * GRID + i] <= edge || seen[j * GRID + i] || at(i, j, 1) > 0) continue;
      let I = i, J = j, E = 0, area = 0; const path = [];
      do {
        if (E === 0) seen[mod(J, GRID) * GRID + mod(I, GRID)] = 1;
        const p = at(I, J, E), k = p / (p - at(I, J, E + 1)), n = (E + 1) & 3; path.push([((I + lerp(U[E], U[n], k)) * TILE) / GRID, ((J + lerp(V[E], V[n], k)) * TILE) / GRID]);
        let o = n; while (at(I, J, o) > 0 || at(I, J, o + 1) <= 0) o = (o + 1) & 3;
        I += [0, 1, 0, -1][o]; J += [-1, 0, 1, 0][o]; E = (o + 2) & 3;
      } while (E !== 0 || mod(I - i, GRID) || mod(J - j, GRID));
      path.forEach((p, n) => { const q = path[(n + 1) % path.length]; area += (p[0] * q[1] - q[0] * p[1]) / 2; });
      const xs = path.map((p) => p[0]), ys = path.map((p) => p[1]); loops.push({ tone: sign * (step + (area > 0 ? 1 : 0)), path, size: Math.abs(area), around: I !== i || J !== j, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
    }
    list.push(...loops.filter((q) => q.size > 0.12).sort((p, q) => q.size - p.size));
  });
  if (seed === SEED) spots = list; return list;
};
/** The first light: space packed with hot gas, a little denser in some places than in others. Going back in time (k from 0 to 1) it warms from dark red to white hot, and each place has the color of its own heat. */
export function firstLight(w, look, held, a, k, t = 0) {
  if (k <= 0.01) return; const { g } = w, cx = g.ctx, L = lie(w, held, a), z = a * SQ, base = cx.globalAlpha * smooth(k * 2.5), heat = (q) => ramp([look.ground, mix(look.ground, look.ember, 0.62), mix(look.ember, look.light, 0.24), look.light, shade(look.light, 1)], Math.max(0, Math.min(1, 0.75 * q))), mid = k * (1 - 0.09 * k);
  g.flood(heat(mid), { alpha: Math.min(1, k * 4) });
  const tones = range(11, (i) => heat(mid + (i - 5) * (i > 5 ? 0.082 : 0.052) * (0.4 + 0.6 * k)));
  cx.save(); cx.transform(z * L.A, z * L.B, z * L.C, z * L.D, L.X(held[0] * (1 - a), held[1] * (1 - a)), L.Y(held[0] * (1 - a), held[1] * (1 - a)));
  for (const { tone, path, box } of outlines()) for (let I = Math.ceil((L.i0 - box[2]) / TILE); I * TILE + box[0] <= L.i1; I++) for (let J = Math.ceil((L.j0 - box[3]) / TILE); J * TILE + box[1] <= L.j1; J++) {
    const n = path.length, x = I * TILE, y = J * TILE; cx.fillStyle = tones[5 + tone]; cx.globalAlpha = base * (0.8 + 0.2 * Math.sin(1.1 * t + 9 * (I + J) + box[0] + 1.7 * box[1])); // the spots glow brighter and dimmer, each in its own time
    cx.beginPath(); cx.moveTo(x + (path[n - 1][0] + path[0][0]) / 2, y + (path[n - 1][1] + path[0][1]) / 2);
    for (let m = 0; m < n; m++) { const p = path[m], q = path[(m + 1) % n]; cx.quadraticCurveTo(x + p[0], y + p[1], x + (p[0] + q[0]) / 2, y + (p[1] + q[1]) / 2); } cx.fill();
  }
  cx.restore();
}
