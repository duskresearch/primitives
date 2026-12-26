// Light for the redshift page: a pleated ribbon, and the same light sorted by color.
// One unit on the page is NM nanometers, so every wave is drawn to scale and wears its true color.
import { P as between, TAU, add, clamp, dist, hash, lerp, perp, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";

export const NM = 8;
const CREAM = "#fffaf0";
/** The color of light of this wavelength in nanometers. Beyond both ends of the rainbow it goes dark, as it does for our eyes. */
export const hue = (look, nm) => { const c = mix(wavelength(nm), look.bone, 0.08), out = nm > 690 ? smooth((nm - 690) / 75) : nm < 405 ? smooth((405 - nm) / 40) : 0; return out > 0 ? mix(c, look.ground, out * 0.85) : c; };
/** How light stretches along its way: it starts `nm` long, and grows by `grow` of that for every unit of distance. Space that grows steadily does exactly this.
 *  q(d): how many waves fit between the start and d. d(q): the same backward. nm(d): the wavelength there. */
export const way = (nm, grow = 0) => { const L = nm / NM, H = Math.max(grow, 1e-7); return { q: (d) => Math.log(1 + H * d) / (H * L), d: (q) => (Math.exp(H * L * q) - 1) / H, nm: (d) => nm * (1 + H * d) }; };

/** Light traveling along x as a pleated ribbon. o: { W (a way), from, to (distances from where it starts), at (the start), flip (-1 sends it left), half(d) (half the width of the ribbon),
 *  amp(d) (how tall the wave stands), flow (waves that have left so far), glow, alpha, layer } */
export function ribbon(w, look, { W, from = 0, to = 800, at = [0, 0, 0], flip = 1, half = () => 30, amp = () => 40, flow = 0, glow = 1, alpha: a = 1, layer = 0 }) {
  if (a <= 0.01 || to - from < 1) return w;
  const { g } = w, O = w.p(at), ax = (v) => w.p([at[0] + v[0], at[1] + v[1], at[2] + v[2]]).map((q, i) => q - O[i]), ex = ax([1, 0, 0]), ey = ax([0, 1, 0]), ez = ax([0, 0, 1]), S = 28, [Ex, , Ez] = w.eye, [vx0, vy0, vx1, vy1] = g.env.view;
  const P = (x, y, z) => [O[0] + x * ex[0] + y * ey[0] + z * ez[0], O[1] + x * ex[1] + y * ey[1] + z * ez[1]];
  const m0 = Math.ceil((W.q(from) - flow) * S), m1 = Math.floor((W.q(to) - flow) * S), ds = [from, ...range(m1 - m0 + 1, (i) => W.d((m0 + i) / S + flow)), to];
  const pts = ds.map((d) => { const z = amp(d) * Math.cos((W.q(d) - flow) * TAU), x = flip * d, h = half(d); return { d, x, z, a: P(x, -h, z), b: P(x, h, z) }; });
  if (flip * Ex < 0) pts.reverse(); // the part nearest to the eye is painted last
  return w.paint(at, () => g.with({ alpha: a }, () => {
    if (glow) for (let i = 0, n = Math.ceil((to - from) / 60); i <= n; i++) { const d = lerp(from, to, i / n), c = P(flip * d, 0, 0); if (c[0] > vx0 - 200 && c[0] < vx1 + 200) g.glow(c, amp(d) * 3 + half(d) * 0.8 + 1, hue(look, W.nm(d)), 0.2 * glow); }
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], dx = q.x - p.x; if (Math.abs(dx) < 1e-6 || Math.max(p.a[0], q.b[0], p.b[0]) < vx0 - 9 || Math.min(p.a[0], q.b[0], q.a[0]) > vx1 + 9 || Math.max(p.a[1], q.a[1]) < vy0 - 9 || Math.min(p.b[1], q.b[1]) > vy1 + 9) continue;
      const s = (q.z - p.z) / dx, l = Math.sqrt(1 + s * s), f = (Ez - s * Ex) / l, top = f > 0, lit = ((top ? 1 : -1) * (0.76 - 0.42 * s)) / l, c = hue(look, W.nm((p.d + q.d) / 2));
      const fill = top ? (lit > 0.5 ? mix(shade(c, 0.1), CREAM, clamp((lit - 0.5) * 0.9)) : mix(c, look.ground, clamp((0.5 - lit) * 0.5))) : mix(shade(c, -0.3), look.ground, lerp(0.62, 0.42, clamp(-f)));
      g.poly([p.a, q.a, q.b, p.b], { fill, stroke: fill, width: 0.7 });
      if (i % 2) g.line([p.a, p.b], { stroke: top ? mix(c, CREAM, 0.45) : c, width: 0.7, alpha: 0.28, cap: "butt" });
      const rim = mix(c, CREAM, 0.55); if (top && f > 0.04) g.line([p.b, q.b], { stroke: rim, thick: 1.4 * smooth(f / 0.34) }); g.line([p.a, q.a], { stroke: rim, thick: 2 });
    }
  }), { layer });
}

/** The colors hydrogen takes out of light, in nanometers (the Balmer series), longest first. */
export const HYDROGEN = range(8, (i) => { const n = i + 3; return (364.6 * n * n) / (n * n - 4); });
export const FROM = 380, TO = 750, spot = (nm, wide) => ((nm - FROM) / (TO - FROM)) * wide;
/** A soft haze of the same colors behind sorted light. */
export function haze(g, look, { at: [x, y] = [0, 0], wide = 740, high = 120, strength = 1 }) { const r = high / 2 + 168, m = Math.ceil(wide / (r * 0.46)); for (let i = 0; i <= m; i++) g.glow([x + (i / m) * wide, y + high / 2], r, hue(look, lerp(FROM, TO, i / m)), 0.27 * strength); }
/** Light sorted by color, short waves on the left. o: { at (top left corner), wide, high, k (how much every wave has been stretched on the way), rails 0-1 (a brass scale above and below), alpha } */
export function sorted(g, look, { at = [0, 0], wide = 740, high = 120, k = 1, rails = 0, alpha: a = 1 }) {
  if (a <= 0.01) return g; const [x, y] = at, U = wide / (TO - FROM), n = 37, col = range(n + 1, (i) => hue(look, lerp(FROM, TO, i / n)));
  return g.with({ alpha: a }, () => {
    g.rect(x, y, wide, high, { fill: g.linear([x, 0], [x + wide, 0], col.map((c, i) => [i / n, c])) });
    g.with({ clip: [[x, y], [x + wide, y], [x + wide, y + high], [x, y + high]] }, () => {
      g.rect(x, y, wide, high, { fill: g.linear([0, y], [0, y + high], [[0, alpha(CREAM, 0.2)], [0.12, alpha(CREAM, 0.03)], [0.8, alpha(look.edge, 0)], [1, alpha(look.edge, 0.3)]]) });
      for (let i = 0; i < 90; i++) { const nm = lerp(300, 760, hash(i, 41)) * k; if (nm > FROM && nm < TO) g.line([[x + spot(nm, wide), y], [x + spot(nm, wide), y + high]], { stroke: look.edge, thick: U * lerp(0.4, 1.3, hash(i, 42)), alpha: lerp(0.06, 0.26, hash(i, 43)), cap: "butt" }); }
      HYDROGEN.forEach((h, i) => { const X = x + spot(h * k, wide), t = U * [4.6, 4.8, 4.4, 4, 3.4, 2.8, 2.3, 1.9][i]; if (h * k < FROM - 5 || h * k > TO + 5) return; g.rect(X - t * 1.6, y, t * 3.2, high, { fill: g.linear([X - t * 1.6, 0], [X + t * 1.6, 0], [[0, alpha(look.edge, 0)], [0.5, alpha(look.edge, 0.55)], [1, alpha(look.edge, 0)]]) }).rect(X - t / 2, y, t, high, { fill: look.edge, alpha: 0.88 }); });
    });
    g.rect(x, y, wide, high, { stroke: look.edge, width: 1.2 });
    if (rails > 0.01) g.with({ alpha: rails }, () => { const H = high * 0.13; for (const [yy, dir] of [[y - H, -1], [y + high, 1]]) { g.rect(x - H, yy, wide + 2 * H, H, { fill: g.linear([0, yy], [0, yy + H], [[0, shade(look.brass, 0.34)], [0.4, look.brass], [1, shade(look.brass, -0.38)]]), stroke: look.edge, width: 1.1 }); g.line(range(38, (i) => { const X = x + spot(FROM + i * 10, wide), long = (FROM + i * 10) % 50 ? 0.34 : 0.62, y0 = dir < 0 ? yy + H : yy; return [[X, y0], [X, y0 + dir * H * long]]; }), { stroke: look.edge, thick: U * 0.7, cap: "butt" }); } });
  });
}

/** A brass telescope lying along x: light comes in at [0, 0], and the eyepiece ends at [150, 0]. */
export function telescope(g, look, { at = [0, 0], rot = 0, alpha: a = 1 }) {
  const tube = (x0, x1, r, c, o = {}) => g.rect(x0, -r, x1 - x0, 2 * r, { fill: g.linear([0, -r], [0, r], [[0, shade(c, 0.1)], [0.22, shade(c, 0.5)], [0.5, c], [1, shade(c, -0.5)]]), stroke: look.edge, width: 1.2, r: o.r ?? 1 });
  return g.with({ at, rot, alpha: a }, () => {
    tube(136, 150, 4, shade(look.edge, 0.2)); tube(116, 138, 6.4, look.brass); tube(104, 120, 9, look.steel); tube(30, 108, 11, look.bone); tube(0, 36, 14, look.brass, { r: 2 });
    for (const [x, r] of [[34, 12.6], [56, 11.8], [92, 11.8]]) tube(x, x + 5, r, look.brass);
    g.ellipse([0, 0], 3.4, 13, { fill: g.linear([0, -13], [0, 13], [[0, mix(look.sea, look.ink, 0.5)], [1, look.sea]]), stroke: look.edge, width: 1 });
  });
}

/** Brass dividers standing with their points on a and b (points on the page). leg: how long each leg is. */
export function dividers(g, look, a, b, { leg = 62, alpha: k = 1 } = {}) {
  const m = between(a, b, 0.5), h = dist(a, b) / 2, up = unit([b[1] - a[1], a[0] - b[0]]), H = add(m, up, Math.sqrt(Math.max(1, leg * leg - h * h)));
  return g.with({ alpha: k }, () => {
    for (const [q, dark] of [[b, 0.26], [a, 0]]) {
      const u = unit(sub(q, H)), n = perp(u), P = (d, e) => add(add(H, u, d * leg), n, e), side = (o) => [P(o[0][0], -o[0][1]), ...o.slice(1).map(([d, e]) => P(d, -e)), ...o.toReversed().map(([d, e]) => P(d, e))];
      const c = shade(look.brass, -dark), metal = (c) => g.linear(P(0, -3), P(0, 3), [[0, shade(c, 0.42)], [0.45, c], [1, shade(c, -0.42)]]);
      g.poly(side([[0.7, 1.7], [0.8, 1.5], [1, 0.2]]), { fill: metal(shade(look.steel, -dark)), stroke: look.edge, width: 1.1 });
      g.poly(side([[0, 2.2], [0.16, 3], [0.6, 2.5], [0.68, 2.9], [0.73, 2.3]]), { fill: metal(c), stroke: look.edge, width: 1.2 });
    }
    const cap = add(H, up, 13); g.line([H, cap], { stroke: look.edge, thick: 5.4 }).line([H, cap], { stroke: look.brass, thick: 3.6 }).line([add(H, up, 9), add(H, up, 9.6)], { stroke: shade(look.brass, -0.5), thick: 5, cap: "butt" });
    g.circle(H, 6, { fill: g.radial(H, 7, [[0, shade(look.brass, 0.5)], [0.55, look.brass], [1, shade(look.brass, -0.4)]], add(H, [-2, -2.4])), stroke: look.edge, width: 1.2 }).circle(H, 1.9, { fill: shade(look.brass, -0.45), stroke: look.edge, width: 0.8 });
  });
}

/** Light leaving a glass prism at E and falling on an upright screen at x = X, from violet at y0 to red at y1. The colors hydrogen took are missing from the fan too. */
export function fan(g, look, { E, X, y0, y1, k = 1, alpha: a = 1 }) {
  const y = (nm) => y0 + spot(nm, y1 - y0), R = Math.max(dist(E, [X, y0]), dist(E, [X, y1])), n = 74;
  return g.with({ alpha: a }, () => {
    for (let i = 0; i < n; i++) { const nm = lerp(FROM, TO, i / n), c = hue(look, nm); g.poly([E, [X, y(nm)], [X, y(lerp(FROM, TO, (i + 1) / n))]], { fill: g.radial(E, R, [[0, alpha(c, 0.62)], [0.3, alpha(c, 0.4)], [1, alpha(c, 0.24)]]) }); }
    HYDROGEN.forEach((h, i) => { const nm = h * k, t = [2.6, 2.6, 2.3, 2, 1.7, 1.4, 1.2, 1][i]; if (nm > FROM && nm < TO) g.poly([E, [X, y(nm - t)], [X, y(nm + t)]], { fill: look.ground, alpha: 0.72 }); });
    const S = [[-9, 8], [9, 8], [0, -9]].map((q) => add(E, q)); g.poly(S, { fill: g.linear(S[0], S[2], [[0, alpha(look.steel, 0.95)], [1, alpha(CREAM, 0.95)]]), stroke: look.edge, width: 1.2 }).line([S[0], S[2]], { stroke: CREAM, width: 1.2, alpha: 0.9 });
  });
}
