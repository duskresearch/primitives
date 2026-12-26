// Coins that lie flat all catch the light the same way, so a frame mixes their paints once and then stamps them.
// The same coin as coin() and stack() in parts.mjs, about four times quicker, for the screens that show hundreds of them.
import { TAU, add, hash, polar, rad, range, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { H, R, cam, cast, hoop } from "./parts.mjs";

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const EAR = (() => { const g = [], leaf = (b, a, L, W) => range(13, (i) => { const u = i / 6, s = u <= 1 ? 1 : -1, v = u <= 1 ? u : 2 - u; return add(add(b, [Math.cos(a), Math.sin(a)], v * L), [-Math.sin(a), Math.cos(a)], s * W * Math.sin(Math.PI * v ** 0.8)); }); for (let i = 0; i < 10; i++) { const a = rad(118 + i * 11.4), b = polar(0.5, a), t = a + Math.PI / 2; for (const s of [-1, 1]) g.push(leaf(add(b, [Math.cos(a), Math.sin(a)], s * 0.016), t + s * 0.42, 0.125 - i * 0.002, 0.03)); } g.push(leaf(polar(0.5, rad(232)), rad(232 + 92), 0.12, 0.028)); return [...g, ...g.map((l) => l.map(([x, y]) => [-x, y]))]; })();
const DOTS = range(64, (i) => polar(0.835, (i / 64) * TAU));
const trace = (p) => { for (const l of EAR) { p.moveTo(...l[0]); for (const q of l) p.lineTo(...q); p.closePath(); } for (const s of [1, -1]) range(15, (i) => { const q = polar(0.5, rad(92 + i * 2.6)); i ? p.lineTo(q[0] * s, q[1]) : p.moveTo(q[0] * s, q[1]); }); return p; };
const beads = (p) => { for (const [x, y] of DOTS) { p.moveTo(x + 0.017, y); p.arc(x, y, 0.017, 0, TAU); } return p; };
const stamp = (make) => { let path; return (x) => { if (typeof Path2D === "undefined") { x.beginPath(); make(x); return []; } return [(path ??= make(new Path2D()))]; }; }, LAUREL = stamp(trace), BEADS = stamp(beads);

/** Where coin i of a pile sits: a little to the side of the bottom coin, and turned a little. The same untidiness as stack() with this seed. */
export const slip = (i, seed, loose = 0.7) => [(hash(i, seed + 3) - 0.5) * 3.4 * loose, (hash(i, seed + 9) - 0.5) * 3.4 * loose], spin = (i, seed) => (hash(i + 1, seed) - 0.5) * 50;
export const seat = (i, seed) => { const a = slip(i, seed), b = slip(0, seed); return { at: [a[0] - b[0], a[1] - b[1]], turn: spin(i, seed) }; };

export function mint(w, look) {
  const g = w.g, x = g.ctx, c = cam(w), px = g.px, r = R * c.k, ry = r * c.se, hh = H * c.k * Math.sqrt(1 - c.se * c.se), q = r / px, made = new Map();
  const lit = unit([dot3(w.light, c.right), -dot3(w.light, c.away)]), a0 = Math.atan2(lit[1], lit[0]), n = q > 60 ? 48 : q > 20 ? 24 : 14, tick = q > 14 ? range(q > 40 ? 40 : 22, (i, m = q > 40 ? 40 : 22) => ((i + 0.5) / m) * Math.PI) : [];
  const paints = (m) => {
    if (made.has(m)) return made.get(m);
    const hi = shade(m, 0.72), lo = shade(m, -0.44), ramp = (a, b) => g.linear(lit, lit.map((v) => -v), [[0, a], [0.5, mix(a, b, 0.5)], [1, b]]);
    const rim = (k) => g.linear([-r, 0], [r, 0], range(15, (i) => { const a = Math.PI * (1 - i / 14), at = c.right.map((v, j) => v * Math.cos(a) - c.away[j] * Math.sin(a)); return [(Math.cos(a) + 1) / 2, shade(w.tone(at, m, 0.4), k)]; }));
    const rays = x.createConicGradient ? x.createConicGradient(0, 0, 0) : null;
    if (rays) for (let i = 0; i <= 72; i++) { const a = (i / 72) * TAU - a0 - 0.35, k = Math.cos(a), b = Math.abs(k) ** 9, d = Math.abs(Math.sin(a)) ** 9; rays.addColorStop(i / 72, b > d ? alpha(hi, b * (k > 0 ? 0.55 : 0.4)) : alpha(lo, d * 0.2)); }
    const v = { hi, lo, rays, light: rim(0.14), dark: rim(-0.2), top: shade(m, 0.16), well: shade(m, -0.1), rim: ramp(hi, shade(m, -0.2)), step: ramp(lo, hi), leaf: shade(m, 0.12), bead: shade(m, 0.3), one: shade(m, 0.2), sliver: shade(m, 0.2), tick: shade(m, -0.6), side: g.linear([-r, 0], [r, 0], [[0, shade(m, -0.05)], [0.16, shade(m, 0.24)], [0.3, shade(m, 0.52)], [0.42, shade(m, 0.1)], [0.75, shade(m, -0.3)], [1, shade(m, -0.5)]]) };
    made.set(m, v); return v;
  };
  const disc = (k) => { x.beginPath(); x.arc(0, 0, k, 0, TAU); };
  /** One coin with the middle of its upper face at p on the page. */
  const press = (p, m, turn = 0) => {
    const v = paints(m); x.save(); x.translate(p[0], p[1]);
    x.beginPath(); x.ellipse(0, hh, r, ry, 0, 0, Math.PI); x.ellipse(0, 0, r, ry, 0, Math.PI, TAU); x.closePath(); x.strokeStyle = look.edge; x.lineWidth = 2.2 * px; x.stroke(); x.fillStyle = v.light; x.fill();
    x.beginPath(); for (let i = 0; i < n; i += 2) { const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI, A = [r * Math.cos(a), ry * Math.sin(a)], B = [r * Math.cos(b), ry * Math.sin(b)]; x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.lineTo(B[0], B[1] + hh); x.lineTo(A[0], A[1] + hh); x.closePath(); } x.fillStyle = v.dark; x.fill();
    x.beginPath(); x.ellipse(0, 0, r, ry, 0, 0, TAU); x.fillStyle = v.top; x.fill(); x.lineWidth = (q > 40 ? 1 : 0.7) * px; x.stroke();
    x.scale(r, ry); disc(0.975); x.strokeStyle = v.rim; x.lineWidth = 0.035; x.stroke(); disc(0.89); x.fillStyle = v.well; x.fill(); if (v.rays && q > 16) { x.fillStyle = v.rays; x.fill(); } x.strokeStyle = v.step; x.lineWidth = 0.03; x.stroke();
    const t = rad(turn), F = [Math.cos(t), Math.sin(t), 0], f = Math.atan2(-dot3(F, c.away), dot3(F, c.right)), l = [lit[0] * Math.cos(f) + lit[1] * Math.sin(f), -lit[0] * Math.sin(f) + lit[1] * Math.cos(f)]; x.rotate(f);
    const raise = (d, body, draw) => { for (const [k, col] of [[-d, v.lo], [d, v.hi], [0, body]]) { x.translate(l[0] * k, l[1] * k); draw(col); x.translate(-l[0] * k, -l[1] * k); } };
    if (q > 46) raise(0.007, v.bead, (col) => { x.fillStyle = col; x.fill(...BEADS(x)); });
    if (q > 24) raise(0.011, v.leaf, (col) => { x.fillStyle = col; x.fill(...LAUREL(x)); });
    x.scale(1 / R, 1 / R); raise(0.016 * R, v.one, (col) => g.type("1", [0, R * 0.045], R * 0.98, { weight: 600, fill: col })); x.restore();
  };
  const top = (at) => w.p([at[0], at[1], at[2] + H]);
  return {
    /** A coin lying with its underside at height z. */
    lie(at, m, turn, o = {}) { cast(w, [...hoop(at, R, 22), ...hoop([at[0], at[1], at[2] + H], R, 22)]); return w.paint([at[0], at[1], at[2] + H / 2], () => press(top(at), m, turn), o); },
    /** A pile of coins. of(i) gives the metal of the coin in place i, from the bottom. With a fraction in n the last coin is on its way down. */
    pile({ at: [X, Y], n: count, of, seed = 0, layer = 0 }) {
      const N = Math.floor(count + 1e-6), left = count - N, off = (i) => seat(i, seed).at;
      if (left > 0.001) { const [dx, dy] = off(N), z = N * H + 90 * (1 - left) ** 2; cast(w, [...hoop([X + dx, Y + dy, z], R, 22), ...hoop([X + dx, Y + dy, z + H], R, 22)]); w.paint([X, Y, z + H], () => press(w.p([X + dx, Y + dy, z + H]), of(N), spin(N, seed)), { nudge: 0.01, layer }); }
      if (N < 1) return; cast(w, [...hoop([X, Y, 0], R, 22), ...hoop([X, Y, N * H], R, 22)]);
      w.paint([X, Y, 0], () => {
        const o = w.p([X, Y, 0])[0], V = g.env.view, runs = new Map(); x.save(); x.translate(o, 0);
        for (let i = 0; i < N - 1; i++) {
          const [dx, dy] = off(i), b = w.p([X + dx, Y + dy, (i + 1) * H]), X0 = b[0] - o, y1 = b[1], y0 = y1 + hh; if (y0 < V[1] - r || y1 > V[3] + r) continue;
          const v = paints(of(i)), body = (e) => { x.beginPath(); x.ellipse(X0, y0, r + e, ry + e, 0, 0, Math.PI); x.ellipse(X0, y1, r + e, ry + e, 0, Math.PI, TAU); x.closePath(); };
          x.fillStyle = look.edge; body(1.1 * px); x.fill(); x.fillStyle = v.side; body(0); x.fill();
          x.beginPath(); x.ellipse(X0, y1, r, ry, 0, 0, TAU); x.fillStyle = v.sliver; x.fill(); x.strokeStyle = look.edge; x.lineWidth = 0.7 * px; x.stroke();
          if (!runs.has(v)) runs.set(v, []); runs.get(v).push([X0, y0, y1]);
        }
        x.lineWidth = 0.8 * px; x.lineCap = "butt"; x.globalAlpha *= 0.42; for (const [v, l] of runs) { x.beginPath(); for (const [X0, y0, y1] of l) for (const t of tick) { const u = X0 + r * Math.cos(t), s = ry * Math.sin(t); x.moveTo(u, y0 + s - px * 0.6); x.lineTo(u, y1 + s + px * 1.2); } x.strokeStyle = v.tick; x.stroke(); }
        x.restore(); const [dx, dy] = off(N - 1); press(w.p([X + dx, Y + dy, N * H]), of(N - 1), spin(N - 1, seed));
      }, { layer });
    },
  };
}
