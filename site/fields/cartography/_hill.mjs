// The field's hill as smooth ground instead of slabs, read off the same grid as the contours in parts.mjs, so every line sits exactly on it.
import { P, clamp, dist, lerp, range, sub } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { SLAB, SLABS, TOP, contour, height, onMap, printed, slabTint, surface, trace, up } from "./parts.mjs";

const S = 7, X0 = -399, Y0 = -336, NX = 115, NY = 97, N = NX * NY;
let made = null;
/** Heights on the grid parts.mjs traces its contours from, the slope at each point, and how deep it lies below the land around it. */
const land = () => {
  if (made) return made;
  const v = new Float32Array(N), gx = new Float32Array(N), gy = new Float32Array(N), dent = new Float32Array(N), ends = [], at = (i, j) => Math.max(-12, v[clamp(j, 1, NY - 2) * NX + clamp(i, 1, NX - 2)]), Q = 4;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) v[j * NX + i] = i && j && i < NX - 1 && j < NY - 1 ? height([X0 + i * S, Y0 + j * S]) : -1e4;
  for (let j = 0; j < NY; j++) {
    let a = NX, b = -1;
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i; if (v[k] > -8) { a = Math.min(a, i); b = i; }
      gx[k] = (at(i + 2, j) - at(i - 2, j) + at(i + 1, j) - at(i - 1, j)) / (6 * S); gy[k] = (at(i, j + 2) - at(i, j - 2) + at(i, j + 1) - at(i, j - 1)) / (6 * S);
      if (v[k] > -8) { let sum = 0, n = 0; for (let y = -Q; y <= Q; y++) for (let x = -Q; x <= Q; x++) if (x * x + y * y <= Q * Q) { sum += at(i + x, j + y); n++; } dent[k] = clamp((sum / n - v[k]) / 11, -1, 1); }
    }
    ends.push([Math.max(0, a - 1), Math.min(NX - 1, b + 1)]);
  }
  return (made = { v, gx, gy, dent, ends });
};
const outlines = new Map();
/** Closed outlines of the ground at height z (drawing units, 0.4 to the meter). */
export const shore = (z) => { const k = Math.round(z * 8); if (!outlines.has(k)) { if (outlines.size > 260) outlines.clear(); outlines.set(k, trace({ v: land().v, step: S, x0: X0, y0: Y0, nx: NX, ny: NY }, k / 8)); } return outlines.get(k); };
/** The color of the ground: dark green at the foot, paper at the top. */
export const tint = (look, h) => mix(look.paper, slabTint(look, clamp(h / SLAB + 0.6, 1, SLABS)), 0.86);
/** Light from the left of the page, low enough to model the slopes. */
export const lamp = (w) => { const a = Math.atan2(-w.eye[0], -w.eye[1]), c = Math.cos(a), s = Math.sin(a), [x, y, z] = [-0.72, -0.24, 0.65]; return [x * c + y * s, -x * s + y * c, z]; };
/** Where a ground point lands on the page. It is linear in x, y and height, and the height never moves it sideways. */
const lens = (w, rise) => { const o = w.p([0, 0, 0]), a = w.p([1, 0, 0]), b = w.p([0, -1, 0]), c = w.p([0, 0, 1]), z = c[1] - o[1]; return { x: o[0], y: o[1], ax: a[0] - o[0], ay: a[1] - o[1], bx: b[0] - o[0], by: b[1] - o[1], z: z * rise }; };
const clip = (pts, z, sign) => { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ia = (a[2] - z) * sign >= 0, ib = (b[2] - z) * sign >= 0; if (ia) out.push(a); if (ia !== ib) { const t = (z - a[2]) / (b[2] - a[2]); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), z]); } } return out; };

/** Paints the ground between heights lo and hi in rows from north to south, so nearer ground covers what it hides, with a line where it turns out of sight.
 *  o: { lo, hi, color: (height) => color, light: 0-1 how strongly it is shaded, north: y or south: y (only the ground on that side of the line), rise: 1 (0 is flat, less is a hollow), edge: 1.5 (pen width, 0 for none) } */
export function ground(w, look, o = {}) {
  const { g } = w, c = g.ctx, { lo = 0, hi = 1e4, color = (h) => tint(look, h), light = 1, north = 1e9, south = -1e9, rise = 1, edge = 1.5 } = o, { v, gx, gy, dent, ends } = land(), M = lens(w, rise), L = lamp(w), [vx0, vy0, vx1, vy1] = g.env.view, over = 0.7 * g.px, deep = Math.max(0, -rise) * 0.0016, steps = clamp(Math.ceil((S * 1.1) / (5.4 * g.px)), 1, 6), hop = (S * M.ax) / g.px < 10 ? 2 : 1, bend = clamp(rise, -1, 1);
  const lit = new Float32Array(N); if (light > 0.004) for (let j = 0; j < NY; j++) for (let i = ends[j][0]; i <= ends[j][1]; i++) { const k = j * NX + i, x = gx[k] * bend, y = gy[k] * bend, q = (-x * L[0] + y * L[1] + L[2]) / Math.sqrt(x * x + y * y + 1); lit[k] = light * ((q < 0.65 ? lerp(-0.6, 0, clamp(q / 0.65) ** 0.92) : ((q - 0.65) / 0.35) * 0.32) - 0.16 * dent[k] * bend) * clamp(v[k] / 15) - deep * Math.max(0, v[k]); }
  const inks = [], ink = (h, k) => { const n = (h < 0 ? 0 : Math.round(h / 3)) * 72 + clamp(Math.round((k + 0.8) * 55), 0, 71); return (inks[n] ??= shade(color(((n / 72) | 0) * 3), (n % 72) / 55 - 0.8)); };
  const za = new Float32Array(NX), zb = new Float32Array(NX), X = new Float32Array(NX), Y = new Float32Array(NX); for (let i = 0; i < NX; i++) { X[i] = M.x + (X0 + i * S) * M.ax; Y[i] = M.y + (X0 + i * S) * M.ay; }
  for (let j = 0; j < NY - 1; j++) {
    const y0 = Y0 + j * S, A = Math.min(ends[j][0], ends[j + 1][0]), B = Math.max(ends[j][1], ends[j + 1][1]); if (y0 >= north || y0 + S <= south || B <= A) continue;
    for (let m = 0; m < steps; m++) {
      const t0 = Math.max(m / steps, (south - y0) / S), t1 = Math.min((m + 1) / steps, (north - y0) / S); if (t1 - t0 < 1e-4) continue;
      const ya = y0 + t0 * S, yb = y0 + t1 * S, xa = ya * M.bx, xb = yb * M.bx, xm = (xa + xb) / 2, da = ya * M.by, db = yb * M.by, tm = (t0 + t1) / 2, col = (q) => ((q - xm - M.x) / M.ax - X0) / S, from = Math.max(A, Math.floor(col(vx0) - 1)) & ~1, to = Math.min(NX - 1, (Math.min(B, Math.ceil(col(vx1) + 1)) + 1) & ~1); if (to <= from) continue;
      let high = 1e9, low = -1e9;
      for (let i = from; i <= to; i++) { const p = v[j * NX + i], q = v[(j + 1) * NX + i], P = (za[i] = p + (q - p) * t0), Q = (zb[i] = p + (q - p) * t1); if (P > lo || Q > lo) { const e = Y[i] + da + P * M.z, f = Y[i] + db + Q * M.z; high = Math.min(high, e, f); low = Math.max(low, e, f); } }
      if (high > vy1 + 4 * g.px || low < vy0 - 4 * g.px) continue;
      c.beginPath(); let open = -1, i0 = to, i1 = from;
      const keeps = (i, p, q) => hop === 1 || !(i & 1) || i === p || i === q, run = (p, q) => { c.moveTo(X[p] + xa, Y[p] + da + za[p] * M.z); for (let i = p + 1; i <= q; i++) if (keeps(i, p, q)) c.lineTo(X[i] + xa, Y[i] + da + za[i] * M.z); for (let i = q; i >= p; i--) if (keeps(i, p, q)) c.lineTo(X[i] + xb, Y[i] + db + zb[i] * M.z + over); c.closePath(); };
      for (let i = from; i < to; i++) {
        const p = za[i], q = za[i + 1], r = zb[i + 1], s = zb[i], top = Math.max(p, q, r, s), bot = Math.min(p, q, r, s);
        if (bot >= lo && top <= hi) { if (open < 0) open = i; if (i < i0) i0 = i; i1 = i + 1; continue; }
        if (open >= 0) { run(open, i); open = -1; } if (top <= lo || bot >= hi) continue;
        let f = [[i, ya, p], [i + 1, ya, q], [i + 1, yb, r], [i, yb, s]]; if (bot < lo) f = clip(f, lo, 1); if (top > hi) f = clip(f, hi, -1); if (f.length < 3) continue; if (i < i0) i0 = i; i1 = i + 1;
        f.forEach(([x, y, z], n) => { const e = M.x + (X0 + x * S) * M.ax + y * M.bx, u = M.y + (X0 + x * S) * M.ay + y * M.by + z * M.z + (y === yb ? over : 0); n ? c.lineTo(e, u) : c.moveTo(e, u); }); c.closePath();
      }
      if (open >= 0) run(open, to); if (i1 <= i0) continue;
      const paint = c.createLinearGradient(X[i0] + xm, 0, X[i1] + xm, 0), stop = (i) => { const k = j * NX + i, l = lit[k]; paint.addColorStop((i - i0) / (i1 - i0), ink(clamp((za[i] + zb[i]) / 2, lo, hi), l + (lit[k + NX] - l) * tm)); }; for (let i = i0; i < i1; i += hop) stop(i); stop(i1);
      c.fillStyle = paint; c.fill();
    }
  }
  if (edge && rise) { const r = crests(M, g, lo, north, south); if (r.length) g.line(r, { stroke: look.edge, width: edge }); }
  return w;
}
/** Lines where the ground turns out of sight: on each upright line of the page, walk away from the viewer and note where the way is blocked. */
function crests(M, g, lo, north, south) {
  const { v } = land(), [vx0, , vx1] = g.env.view, step = 3 * g.px, near = Math.min(north, Y0 + (NY - 2) * S), far = Math.max(south, Y0 + S), dy = 5, n = Math.floor((near - far) / dy), row = new Float32Array(n + 1), done = []; let live = [];
  const at = (x, y) => { const p = (x - X0) / S, q = (y - Y0) / S, i = Math.floor(p), j = Math.floor(q); if (i < 1 || j < 1 || i > NX - 3 || j > NY - 3) return -12; const k = j * NX + i, f = p - i, a = v[k] + (v[k + 1] - v[k]) * f, b = v[k + NX] + (v[k + NX + 1] - v[k + NX]) * f; return a + (b - a) * (q - j); };
  const side = Math.abs(M.bx) * 340, x0 = Math.max(vx0, M.x + X0 * M.ax - side), x1 = Math.min(vx1, M.x + (X0 + NX * S) * M.ax + side);
  for (let X = Math.ceil(x0 / step) * step; X < x1; X += step) {
    let best = 1e9, i = -1, on = false, blocked = false; const found = [];
    for (let m = 0; m <= n; m++) {
      const y = near - m * dy, x = (X - M.x - y * M.bx) / M.ax, h = at(x, y), Y = (row[m] = M.y + x * M.ay + y * M.by + Math.max(h, lo) * M.z);
      if (Y < best) { best = Y; i = m; on = h > lo + 0.4; blocked = false; } else if (!blocked && Y > best + 0.7 * g.px) { blocked = true; if (on) { const p = row[Math.max(0, i - 1)], q = row[i + 1], s = p - 2 * best + q; found.push(best - (i && s > 1e-6 ? (p - q) ** 2 / (8 * s) : 0)); } }
    }
    const next = []; for (const Y of found) { let b = null; for (const l of live) if (!l.used && Math.abs(l.y - Y) < (b ? Math.abs(b.y - Y) : 10 * g.px)) b = l; if (b) { b.used = true; b.pts.push([X, Y]); b.y = Y; next.push(b); } else next.push({ pts: [[X, Y]], y: Y, used: true }); }
    for (const l of live) if (!l.used) done.push(l); live = next; for (const l of live) l.used = false;
  }
  return [...done, ...live].filter((l) => l.pts.length > 18).map((l) => l.pts);
}
/** Is the ground point q, at height z, in plain view, or is ground in the way? cut: the ground south of this line is gone. rise: as in ground(). */
export function open(w, [x, y], z, cut = 1e9, rise = 1) {
  const [ex, ey, ez] = w.eye, m = Math.hypot(ex, ey), up1 = ez / (m || 1e-9) / Math.max(1e-3, Math.abs(rise)), sg = rise < 0 ? -1 : 1; if (ez > 0.995) return true;
  for (let t = 9; t < 640;) { const h = z + sg * up1 * t, b = y - (ey / m) * t; if (h > 242 || h < 0 || b >= cut) return true; const gap = (h - surface([x + (ex / m) * t, b])) * sg; if (gap < -1.6) return false; t += Math.max(7, gap / (up1 + 2.4)); } return true; // no slope here is steeper than 2.4
}
const round = (r) => r.flatMap((a, i) => { const b = r[(i + 1) % r.length]; return [[lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)], [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]]; }), smoothed = [];
const relax = (r, n = r.length) => r.map((_, i) => { let x = 0, y = 0; for (const [d, k] of [[-2, 1], [-1, 2], [0, 3], [1, 2], [2, 1]]) { const p = r[(i + d + n) % n]; x += p[0] * k; y += p[1] * k; } return [x / 9, y / 9]; });
/** A closed outline without the small corners its grid leaves in it. */
export const eased = (r) => round(relax(r));
/** Contour number k as closed outlines without the small corners the grid leaves in them, for looking at them up close. */
export const rings = (k) => (smoothed[k] ??= contour(k).map(eased));
/** The pieces of a ground outline at height z that can be seen, as page points. front: leave out the far side, where the ground climbs toward the viewer. */
export function seen(w, ring, z, closed = true, cut = 1e9, rise = 1, front = false) {
  const pts = closed ? [...ring, ring[0]] : ring, runs = [], [ex, ey] = w.eye; let cur = null;
  for (const q of pts) { if ((!front || surface([q[0] + ex * 6, q[1] - ey * 6]) < surface(q) + 4) && open(w, q, z, cut, rise)) { if (!cur) runs.push((cur = [])); cur.push(w.p(up(q, z * rise))); } else cur = null; }
  return runs.filter((r) => r.length > 1);
}
/** How far the lamp throws a shadow over the ground for each unit of height. */
export const fall = (w) => { const L = lamp(w); return [-L[0] / L[2], L[1] / L[2]]; };
/** The shadow the hill throws on flat ground, worked out from its level outlines and the lamp. The edge is softer farther from the hill. */
export function cast(w, look, o = {}) {
  const { g } = w, { from = 0, to = 236, rise = 1, z = 0, strength = 0.34, north = 1e9, south = -1e9, clear = 0 } = o, [dx, dy] = fall(w); if (rise * strength <= 0.004) return w;
  for (const soft of [0.88, 1, 1.12]) { const all = []; for (let h = Math.max(from, 0.5); h <= to; h += 8) for (const r of shore(h)) all.push(r.filter((_, i) => i % 3 === 0).map(([x, y]) => { const d = (h - from) * rise * soft + clear; return w.p(up([x + dx * d, clamp(y, south, north) + dy * d], z)); })); g.poly(all, { fill: look.shadow, alpha: strength / 3 }); }
  return w;
}
/** The model stands on a thin upright foot, so its edge has a real thickness. BASE is the height where the ground starts. o: { color, level: BASE, rise, north, south } */
export const BASE = 13;
const keep = (a, b, north, south) => { const y = clamp(a[1], south, north), t = Math.abs(b[1] - a[1]) < 1e-6 ? 0 : (y - a[1]) / (b[1] - a[1]); return [lerp(a[0], b[0], t), y]; };
export function foot(w, look, o = {}) {
  const { g } = w, { color = shade(tint(look, 0), -0.1), level = BASE, rise = 1, north = 1e9, south = -1e9 } = o, L = lamp(w), way = rise < 0 ? -1 : 1, z = level * rise; if (w.eye[2] > 0.998 || Math.abs(z) < 0.05) return w;
  for (const r of shore(level).map(eased)) {
    const n = r.length, quads = [];
    for (let i = 0; i < n; i += 2) { let a = r[i], b = r[(i + 2) % n]; if ((a[1] >= north && b[1] >= north) || (a[1] <= south && b[1] <= south)) continue; [a, b] = [keep(a, b, north, south), keep(b, a, north, south)]; const out = (p, q) => { const d = dist(p, q) || 1; return [((q[1] - p[1]) / d) * way, ((q[0] - p[0]) / d) * way]; }, e = out(a, b); if (e[0] * w.eye[0] + e[1] * w.eye[1] <= 0) continue; const m = out(r[(i + n - 14) % n], r[(i + 16) % n]); quads.push([[w.p(up(a, 0)), w.p(up(b, 0)), w.p(up(b, z)), w.p(up(a, z))], shade(color, lerp(-0.42, -0.06, clamp(m[0] * L[0] + m[1] * L[1] + 0.45)))]); }
    g.poly(quads.map((q) => q[0]), { stroke: look.edge, width: 2.4 }); for (const [q, c] of quads) g.poly(q, { fill: c, stroke: c, width: 0.8 });
  }
  return w;
}

// ---- What the map has printed on the hill
/** A line lying on the ground, lifted with it, in the pieces that can be seen. */
export const drape = (w, pts, r = 1) => { const runs = []; let c = null; for (const q of pts) { const h = surface(q); if (open(w, q, h, 1e9, r)) { if (!c) runs.push((c = [])); c.push(w.p(up(q, h * r))); } else c = null; } return runs.filter((l) => l.length > 1); };
/** What the sheet has printed where the hill will stand: the head of the river, some trees, the grid. Read off the sheet by printing it once onto a list. */
let stock = null;
const onHill = (look) => {
  if (stock) return stock; const list = [], rec = { with: (_, f) => (f(), rec), rect: () => rec, poly: () => rec, type: () => rec, circle: (p, r, o) => { if (range(9, (i) => (i ? [p[0] + r * Math.cos(i), p[1] + r * Math.sin(i)] : p)).some((q) => surface(q) > 0)) list.push({ p, r, o }); return rec; },
    line: (pts, o) => { for (const l of Array.isArray(pts[0][0]) ? pts : [pts]) { let run = null, last = l[0]; for (const q of l.slice(1).flatMap((b, i) => { const n = Math.ceil(dist(l[i], b) / 5); return range(n, (k) => P(l[i], b, (k + 1) / n)); })) { if (surface(q) > 0) { if (!run) list.push({ l: (run = [last]), o: { ...o, cap: "butt" } }); run.push(q); } else { run?.push(q); run = null; } last = q; } } return rec; } };
  printed(rec, look, { grid: 0.7 }); return (stock = list);
};
/** A band of the right width lying on the ground, for water and roads. */
const ribbon = (w, pts, r, { stroke, thick, alpha }) => { const at = (q, a, b, d) => { const n = dist(a, b) || 1, e = [q[0] - ((b[1] - a[1]) / n) * d, q[1] + ((b[0] - a[0]) / n) * d]; return w.p(up(e, surface(q) * r)); }; let one = [], two = []; const flush = () => { if (one.length > 1) w.g.poly([...one, ...two.reverse()], { fill: stroke, alpha }); one = []; two = []; }; pts.forEach((q, i) => { if (!open(w, q, surface(q), 1e9, r)) return flush(); const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; one.push(at(q, a, b, thick / 2)); two.push(at(q, a, b, -thick / 2)); }); flush(); };
/** Draws it at rise r. end: the roll at the front of the sheet hides what lies beyond this line. */
export function climb(w, look, r, end = 1e9) { const { g } = w; for (const { p, r: size, l, o } of onHill(look)) if ((p ?? l[0])[1] > end + 12) continue; else if (l) { const pts = l.filter((q) => q[1] < end + 8); if (o.thick > 1) ribbon(w, pts, r, o); else { const runs = drape(w, pts, r); if (runs.length) g.line(runs, o); } } else { const h = surface(p); if (open(w, p, h + 2, 1e9, r)) g.ellipse(w.p(up(p, h * r)), size, size * w.eye[2], o); } }
/** Heights printed on their lines, once on each side of the top. In a hollow they count down. */
export function numbers(w, look, a, r) {
  const { g } = w, size = Math.max(14, 12.5 * g.px);
  for (const k of [2, 4, 6, 8, 10]) for (const side of [1, -1]) {
    const show = a * (side * r >= 0 ? 1 : 1 - clamp(-side * r * 4)); if (show < 0.01) continue;
    const c = rings(k)[0], n = c.length, off = ([x, y]) => ((y - TOP[1]) * side > 0 ? 0 : 900) + Math.abs(x - TOP[0] - (y - TOP[1]) * 0.42), i = c.reduce((b, q, j) => (off(q) < off(c[b]) ? j : b), 0), d = sub(c[(i + 9) % n], c[(i + n - 9) % n]), t = Math.atan2(d[1], d[0]), rot = Math.abs(t) > Math.PI / 2 ? t + Math.PI : t, text = (r < -0.02 ? "\u2212" : "") + k * 50; if (!open(w, c[i], k * SLAB, 1e9, r)) continue;
    onMap(w, () => g.with({ at: c[i], rot, alpha: show }, () => g.type(text, [0, 0.5], size, { stroke: tint(look, k * SLAB), width: 5, fill: null, weight: 700 }).type(text, [0, 0.5], size, { fill: shade(look.wood, -0.35), weight: 700 })), k * SLAB * r); w.done();
  }
}
/** The roll at the front of a sheet opened as far as y: how thick it is, and the line on the paper where it starts to hide what is printed. */
export const rolled = (y, pitch) => { const r = y < 699 ? Math.sqrt(64 + ((700 - y) * 8.5) / Math.PI) : 0; return [r, y + 0.4 * r - r / Math.tan((pitch * Math.PI) / 360)]; };
