// What only the electromagnet page needs: nails, compasses, the iron dust on the card and the tiny magnets in the bar.
import { TAU, add, clamp, dist, hash, lerp, mod, phase, range, spread } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";

export const FOOT = 400, WOUND = 220, R = 80, TURNS = 12, BAR = { r: 40, z0: 340, z1: 680 }, TRAY = 16, LEN = 88;
const unit3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

// ---------------------------------------------------------------- nails

/** Where every nail hangs (from the bar, or from another nail) and where it lies on the tray. The far ends all have the same pole, so they push each other apart. */
export const NAILS = (() => {
  const out = [], hang = (from, a, tilt, parent, i) => { const d = [Math.sin(tilt) * Math.cos(a), Math.sin(tilt) * Math.sin(a), -Math.cos(tilt)]; out.push({ from, d, a, tilt, parent, i, up: hash(i, 3) > 0.45, to: from.map((v, j) => v + d[j] * LEN) }); };
  for (let i = 0; i < 17; i++) { const rim = i < 12, a = rim ? (i / 12) * TAU + 0.2 + spread(i, 5) * 0.1 : (i / 5) * TAU + 0.5, r = rim ? 35 : 15; hang([r * Math.cos(a), r * Math.sin(a), BAR.z0 + (rim ? 1 : 0)], a, rim ? 0.62 + 0.24 * hash(i, 1) : 0.2, null, i); }
  [0, 1, 3, 4, 5, 7, 8, 10, 11, 12, 14, 16].forEach((p, k) => { const m = out[p]; hang(m.to.map((v, j) => v - m.d[j] * 7), m.a + spread(k, 8) * 0.5, m.tilt * 0.62 + 0.05, p, 17 + k); });
  [17, 19, 20, 22, 25, 27].forEach((p, k) => { const m = out[p]; hang(m.to.map((v, j) => v - m.d[j] * 7), m.a + spread(k, 9) * 0.6, m.tilt * 0.6, p, 29 + k); });
  return out.map((n, i) => { const q = Math.sqrt((i + 0.6) / 35), a = i * 2.4, b = hash(i, 21) * TAU; return { ...n, late: 0.22 * hash(i, 4), mid: n.from.map((v, j) => (v + n.to[j]) / 2), lie: [138 * q * Math.cos(a), 62 * q * Math.sin(a), TRAY + 4 + (i % 3) * 1.5], flat: [Math.cos(b), Math.sin(b), 0] }; });
})();
/** fall 0 hangs, 1 lies on the tray. Falling is a real fall: the drop grows with the square of the time. */
export const nailAt = (n, fall) => {
  const u = clamp((fall * 1.22 - n.late) / 1), z = u * u, c = [lerp(n.mid[0], n.lie[0], u), lerp(n.mid[1], n.lie[1], u), lerp(n.mid[2], n.lie[2], z)], k = phase(u, 0.05, 1), d = unit3(n.d.map((v, j) => lerp(v, n.flat[j], k) + (j === 1 ? 0.35 * Math.sin(k * Math.PI) : 0)));
  const e = (s) => c.map((v, j) => v + (s * d[j] * LEN) / 2); return { c, head: e(n.up ? -1 : 1), tip: e(n.up ? 1 : -1) };
};
export function nail(g, K, A, B) {
  const L = dist(A, B), t = 4.3, iron = shade(K.iron, 0.2), round = Math.sqrt(Math.max(0, 1 - Math.min(1, L / LEN) ** 2)), x = Math.max(4, L - 15);
  g.with({ at: A, rot: Math.atan2(B[1] - A[1], B[0] - A[0]) }, () => {
    const lit = g.linear([0, -t], [0, t], [[0, shade(iron, 0.1)], [0.3, shade(iron, 0.5)], [0.6, shade(iron, -0.1)], [1, shade(iron, -0.5)]]);
    g.poly([[0, -t], [x, -t], [L, 0], [x, t], [0, t]], { fill: lit, stroke: K.edge, width: 1 }).line([[x, -t], [x + 3, 0], [x, t]], { stroke: K.edge, width: 0.7, alpha: 0.6 });
    if (L > 40) g.line([5, 8, 11, 14].map((q) => [[q, -t], [q, t]]), { stroke: K.edge, width: 0.8, alpha: 0.55 }); // the grip marks the machine leaves below the head
    g.ellipse([0, 0], Math.max(2.4, 10.5 * round), 10.5, { fill: shade(iron, 0.25), stroke: K.edge, width: 1 });
  });
}
export function nails(g, K, w, fall, back) {
  const list = NAILS.filter((n) => n.mid[1] > 6 === back).sort((a, b) => b.mid[1] - a.mid[1]).map((n) => nailAt(n, fall)); // the order never changes, so no nail jumps in front of another
  for (const n of list) nail(g, K, w.p(n.head), w.p(n.tip));
}
export function nailShadows(g, K, w, fall) {
  for (const n of NAILS) { const q = nailAt(n, fall), k = clamp(1 - (q.c[2] - TRAY) / 110); if (k > 0.02) g.line([q.head, q.tip].map(([x, y, z]) => w.p([x + 3 + (z - TRAY) * 0.16, y - 3, TRAY])), { stroke: K.shadow, thick: 7, alpha: 0.42 * k * k, cap: "round" }); }
}

// ---------------------------------------------------------------- compasses

/** A brass compass seen face on. Red end is north. */
export function face(g, K, r, angle) {
  g.circle([0, 0], r, { fill: K.brass, stroke: K.edge, width: 1.2 }).circle([0, 0], r * 0.86, { fill: g.linear([-r, -r], [r, r], [[0, shade(K.teal, -0.78)], [1, shade(K.teal, -0.58)]]), stroke: K.edge, width: 1 });
  g.line(range(24, (i) => { const a = (i / 24) * TAU, q = r * (i % 6 ? 0.76 : 0.68); return [[q * Math.cos(a), q * Math.sin(a)], [r * 0.81 * Math.cos(a), r * 0.81 * Math.sin(a)]]; }), { stroke: K.porcelain, width: 0.8, alpha: 0.65 });
  dart(g, K, [0, 0], r * 1.3, angle);
  g.circle([0, 0], r * 0.08, { fill: K.brass, stroke: K.edge, width: 0.8 }).arc([0, 0], r * 0.8, -2.7, -1.9, { stroke: K.porcelain, width: 1.4, alpha: 0.35 });
}
/** The same two-colored needle as the field's compasses, small enough to fill a bar with. */
export function dart(g, K, c, len, angle) {
  const h = len / 2, t = len * 0.13;
  g.with({ at: c, rot: angle }, () => g.poly([[h, 0], [0, t], [0, -t]], { fill: shade(K.vermilion, 0.06), stroke: K.edge, width: 0.8 }).poly([[-h, 0], [0, t], [0, -t]], { fill: shade(K.porcelain, 0.12), stroke: K.edge, width: 0.8 }));
}
export const nearest = (a, b) => mod(b - a + Math.PI, TAU) - Math.PI;

// ---------------------------------------------------------------- iron dust on a card, following the real field

/** Field of the coil at (x, z) in the plane that cuts it in half: every turn is a ring of current, added up piece by piece. Down through the middle. */
function ringField(x, z, zc) {
  let bx = 0, bz = 0; const n = 24, Z = z - zc;
  for (let i = 0; i < n; i++) { const p = (i / n) * TAU, c = Math.cos(p), s = Math.sin(p), rx = x - R * c, ry = -R * s, q = Math.hypot(rx, ry, Z) ** 3 + 900; bx += (c * Z) / q / 0.6; bz += (-s * ry - c * rx) / q / 0.6; }
  return [-bx, -bz];
}
let dust;
const grains = () => (dust ??= (() => {
  const out = [], gap = 12.5;
  for (let j = 0; j < 66; j++) for (let i = 0; i < 66; i++) {
    const x = -200 + (i + 0.5 + spread(i + j * 40, 1) * 0.55) * gap, z = -45 + (j + 0.5 + spread(i + j * 40, 2) * 0.55) * gap; if (x < -194 || (x > 194 && x < 206)) continue; // the part past 200 shows only while the card slides in
    let b = [0, 0]; for (let k = 0; k < TURNS; k++) { const f = ringField(x, z, FOOT + ((k + 0.5) / TURNS) * WOUND); b = [b[0] + f[0], b[1] + f[1]]; }
    const m = [[BAR.z0, 1], [BAR.z1, -1]].reduce((a, [zp, q]) => { const l = Math.hypot(x, z - zp, 30) ** 3; return [a[0] + (q * x) / l, a[1] + (q * (z - zp)) / l]; }, [0, 0]);
    out.push({ x, z, b: b.map((v) => v * 24), m: m.map((v) => v * 5200), a: hash(i + j * 40, 6) * Math.PI, l: 0.75 + 0.5 * hash(i + j * 40, 7) });
  }
  return out;
})());
export function filings(g, K, P, amp, iron, inView) {
  const rows = range(6, () => []);
  for (const f of grains()) {
    const p = P(f.x, f.z); if (!inView(p)) continue;
    const bx = f.b[0] + f.m[0] * iron, bz = f.b[1] + f.m[1] * iron, m = Math.hypot(bx, bz) * amp, k = clamp(2.1 * Math.sqrt(m) - 0.12), t = Math.atan2(-bz, bx), a = f.a + (mod(t - f.a + Math.PI / 2, Math.PI) - Math.PI / 2) * k, l = (3.4 + 4.6 * clamp(m * 1.1)) * f.l;
    rows[Math.min(5, Math.floor(clamp(m * 0.9) * 5.99))].push([[p[0] - l * Math.cos(a), p[1] - l * Math.sin(a)], [p[0] + l * Math.cos(a), p[1] + l * Math.sin(a)]]);
  }
  rows.forEach((r, i) => r.length && g.line(r, { stroke: shade(K.iron, -0.72), thick: 1.5 + i * 0.32, alpha: 0.34 + i * 0.125, cap: "round" }));
}

// ---------------------------------------------------------------- the bar, sliced open

let cells;
/** Grains of iron: every point belongs to its nearest seed. */
const iron = () => (cells ??= (() => {
  const nx = 5, nz = 20, W = BAR.r * 2, H = BAR.z1 - BAR.z0, seeds = range(nx * nz, (n) => { const i = n % nx, j = Math.floor(n / nx); return [-BAR.r + ((i + 0.5 + spread(n, 31) * 0.27) * W) / nx, ((j + 0.5 + spread(n, 32) * 0.27) * H) / nz]; });
  return seeds.map((s, n) => {
    let poly = [[-BAR.r, 0], [BAR.r, 0], [BAR.r, H], [-BAR.r, H]];
    seeds.forEach((q, m) => { if (m === n || dist(s, q) > 60) return; const mid = [(s[0] + q[0]) / 2, (s[1] + q[1]) / 2], d = [q[0] - s[0], q[1] - s[1]], side = (p) => (p[0] - mid[0]) * d[0] + (p[1] - mid[1]) * d[1], out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], x = side(a), y = side(b); if (x <= 0) out.push(a); if (x < 0 !== y < 0 && x !== y) out.push([a[0] + ((b[0] - a[0]) * x) / (x - y), a[1] + ((b[1] - a[1]) * x) / (x - y)]); }); poly = out; });
    const c = poly.reduce((a, p) => add(a, p, 1 / poly.length), [0, 0]); return { poly, c, wild: hash(n, 41) * TAU, lean: spread(n, 42) * 0.13, lag: hash(n, 43) * 0.45 };
  });
})());
/** The cut face of the bar with its foot at height z. line 0: tiny magnets point every way. 1: red ends all point down. */
export function slice(g, K, P, z, line, inView) {
  const at = ([x, h]) => P(x, z + h);
  g.poly([[-BAR.r, 0], [BAR.r, 0], [BAR.r, BAR.z1 - BAR.z0], [-BAR.r, BAR.z1 - BAR.z0]].map(at), { fill: K.iron, stroke: K.edge, width: 2 });
  for (const q of iron()) {
    const c = at(q.c); if (!inView(c, 24)) continue;
    const k = phase(line, q.lag, q.lag + 0.55), a = q.wild + nearest(q.wild, Math.PI / 2 + q.lean) * k;
    g.poly(q.poly.map(at), { fill: shade(K.iron, -0.3 - 0.17 * Math.cos(a - 0.9)), stroke: shade(K.iron, -0.78), width: 1 }); dart(g, K, c, 13.5, a);
  }
  g.line([at([-BAR.r, 0]), at([-BAR.r, BAR.z1 - BAR.z0])], { stroke: alpha(K.porcelain, 0.5), width: 1.4 });
}
