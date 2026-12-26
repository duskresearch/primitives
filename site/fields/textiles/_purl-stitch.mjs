// Draws a whole cloth of yarn at middle distance, fast and clean. Every yarn is cut into slices that fit edge to edge.
// The slices are sorted by how near they are, and all that lie equally near are painted together in a few strokes.
import { TAU, clamp } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, dusk } from "./parts.mjs";

const LX = -0.5, LY = -0.866, SP = R * 3, HALF = R * 4.5, STEP = 1.1; // where the light is, from one strand to the next, half a turn of a strand, how much nearer the next layer is
const curve = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const colors = new Map(), toned = (look, c, k) => { const key = c + k; let v = colors.get(key); if (!v) colors.set(key, (v = k < 0 ? dusk(look, c, -k / 14) : shade(c, k / 14))); return v; };

/** list: [{ pts: [[x, y, how near], ...], color, start (yarn before it, so its twist stays put), tone(i) -> -1 to 1 }] */
export function slices(g, look, list) {
  const px = g.px, q = R / px, v = g.env.view, m = R * 3, c = g.ctx, base = c.globalAlpha, sub = q > 5 ? 2 : 1, rim = clamp(q * 0.16, 0.8, 1.8) * px, lap = 0.6 * px, layers = new Map(), under = [];
  for (const y of list) {
    const P = y.pts, n = P.length, N = (n - 1) * sub + 1, X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N), nx = new Float64Array(N), ny = new Float64Array(N), run = new Float64Array(N), Q = { y, X, Y, Z, nx, ny, run, N };
    for (let k = 0, i = 0; k < n; k++) for (let u = 0; u < (k < n - 1 ? sub : 1); u++, i++) { const p = P[k]; if (!u) { X[i] = p[0]; Y[i] = p[1]; Z[i] = p[2]; } else { const a = P[Math.max(0, k - 1)], b = P[k + 1], d = P[Math.min(n - 1, k + 2)]; X[i] = curve(a[0], p[0], b[0], d[0], u / sub); Y[i] = curve(a[1], p[1], b[1], d[1], u / sub); Z[i] = curve(a[2], p[2], b[2], d[2], u / sub); } }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy); if (l > R * 0.12) { nx[i] = -dy / l; ny[i] = dx / l; } else if (i) { nx[i] = nx[i - 1]; ny[i] = ny[i - 1]; } else ny[i] = 1; run[i] = i ? run[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1], Z[i] - Z[i - 1]) : y.start ?? 0; }
    let line = null; for (let i = 0; i < N - 1; i++) {
      if (X[i] < v[0] - m || X[i] > v[2] + m || Y[i] < v[1] - m || Y[i] > v[3] + m) { line = null; continue; } if (!line) under.push((line = [Q, i, i])); line[2] = i + 1;
      const k = Math.round((Z[i] + Z[i + 1]) / 2 / STEP), t = Math.round(clamp(y.tone ? y.tone((i + 0.5) / sub) : 0, -1, 1) * 14); let l = layers.get(k); if (!l) layers.set(k, (l = { k, all: [], body: new Map(), seam: new Map() })); const s = [Q, i]; l.all.push(s);
      const key = toned(look, y.color, t); let b = l.body.get(key); if (!b) l.body.set(key, (b = [])); b.push(s); let e = l.seam.get(y.color); if (!e) l.seam.set(y.color, (e = [])); e.push(s);
    }
  }
  const quad = ([{ X, Y, nx, ny }, i], a, b, e = 0) => { const j = i + 1, dx = X[j] - X[i], dy = Y[j] - Y[i], l = Math.hypot(dx, dy) || 1, ex = (dx / l) * e, ey = (dy / l) * e; c.moveTo(X[i] + nx[i] * a - ex, Y[i] + ny[i] * a - ey); c.lineTo(X[j] + nx[j] * a + ex, Y[j] + ny[j] * a + ey); c.lineTo(X[j] + nx[j] * b + ex, Y[j] + ny[j] * b + ey); c.lineTo(X[i] + nx[i] * b - ex, Y[i] + ny[i] * b - ey); c.closePath(); };
  const steep = ([{ X, Y, Z }, i]) => Math.abs(Z[i + 1] - Z[i]) > 3 * Math.hypot(X[i + 1] - X[i], Y[i + 1] - Y[i]), disc = ([{ X, Y }, i], r) => { const x = (X[i] + X[i + 1]) / 2, y = (Y[i] + Y[i + 1]) / 2; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
  const fill = (color, a) => { c.globalAlpha = base * a; c.fillStyle = color; c.fill(); }, stroke = (color, w, a) => { c.globalAlpha = base * a; c.strokeStyle = color; c.lineWidth = w; c.stroke(); };
  c.save(); c.lineJoin = "round"; c.lineCap = "butt"; c.setLineDash([]);
  c.beginPath(); for (const [{ X, Y }, a, b] of under) { c.moveTo(X[a] + 3.9, Y[a] + 6); for (let i = a + 1; i <= b; i++) c.lineTo(X[i] + 3.9, Y[i] + 6); } stroke(look.shadow, R * 2.5, 0.2); // the shadow on the page
  const lit = ([{ nx, ny }, i]) => nx[i] * LX + ny[i] * LY, edge = new Map(list.map((y) => [y.color, mix(look.edge, y.color, 0.12)]));
  for (const l of [...layers.values()].sort((a, b) => a.k - b.k)) {
    const ends = l.all.map(steep);
    c.beginPath(); for (const s of l.all) quad(s, -R * 1.62, R * 1.62); fill(look.shadow, 0.15); // what lies underneath gets darker beside it
    c.beginPath(); l.all.forEach((s, i) => { quad(s, -R - rim, R + rim, lap * 0.5); if (ends[i]) disc(s, R + rim); }); fill(edge.values().next().value, 1);
    for (const [color, S] of l.body) { c.beginPath(); for (const s of S) { quad(s, -R, R, lap); if (steep(s)) disc(s, R); } fill(color, 1); }
    c.beginPath(); for (const s of l.all) { const f = lit(s), d = f > 0 ? -1 : 1, w = Math.abs(f); if (w > 0.08) quad(s, d * R, d * R * (1 - 0.95 * w)); } fill(look.shadow, 0.15);
    c.beginPath(); for (const s of l.all) { const f = lit(s), d = f > 0 ? -1 : 1, w = Math.abs(f); if (w > 0.08) quad(s, d * R, d * R * (1 - 0.5 * w)); } fill(look.shadow, 0.2);
    for (const [color, S] of l.seam) {
      if (q > 3) { c.beginPath(); for (const s of S) { const f = lit(s), d = f > 0 ? 1 : -1, w = Math.abs(f); if (w > 0.35) quad(s, d * R * 0.66, d * R * 0.3); } fill(shade(color, 0.6), color === look.wool ? 0.4 : 0.2); }
      c.beginPath(); for (const [{ X, Y, nx, ny, run }, i] of S) { // the strands wind around it: each line starts on one edge and ends on the other, half a turn further on
        const j = i + 1, a = run[i], b = run[j]; for (let k = Math.ceil((a - HALF) / SP); k * SP < b; k++) { const s0 = Math.max(a, k * SP), s1 = Math.min(b, k * SP + HALF); if (s1 <= s0) continue; for (const s of [s0, s1]) { const u = (s - a) / (b - a || 1), w = -Math.cos(((s - k * SP) / HALF) * Math.PI) * R * 0.97, x = X[i] + (X[j] - X[i]) * u + (nx[i] + (nx[j] - nx[i]) * u) * w, y = Y[i] + (Y[j] - Y[i]) * u + (ny[i] + (ny[j] - ny[i]) * u) * w; if (s === s0) c.moveTo(x, y); else c.lineTo(x, y); } } }
      stroke(dusk(look, color, 0.62), Math.max(R * 0.09, px * 0.7), clamp(q / 6, 0.35, 0.85));
    }
  }
  c.restore(); return g;
}
