// Paint, and the things that hold it, for the key exchange page.
import { TAU, along, clamp, lerp, mod, phase, polar, range, smooth, through, wobble } from "../../engine/math.mjs";
import { add3, turned } from "../../engine/solid.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

// ---- Mixing paint. Each pigment soaks up some light and scatters some back (Kubelka and Munk, 1931). In a mix those add up part by part,
// so the color depends on how many parts of each went in, and on nothing else: the order cannot matter.
const lin = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), gam = (v) => Math.round(255 * clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0");
const known = new Map();
/** stir([[color, parts], ...]) gives the color of the mix. */
export function stir(parts) {
  const id = parts.map(([c, n]) => c + n.toFixed(2)).sort().join(), have = known.get(id); if (have) return have;
  const all = parts.reduce((a, p) => a + p[1], 0) || 1, soak = parts.map(([c, n]) => [lin(c).map((r) => (1 - Math.max(0.015, r)) ** 2 / (2 * Math.max(0.015, r))), n / all]);
  const out = "#" + [0, 1, 2].map((i) => { const k = soak.reduce((a, [s, n]) => a + s[i] * n, 0); return gam(1 + k - Math.sqrt(k * k + 2 * k)); }).join(""); if (known.size > 5000) known.clear(); known.set(id, out); return out;
}

export const JAR = { r: 74, h: 196, part: 43, foot: 12 };
/** jar(w, look, { at: floor point (or above it), layers: [[color, parts], ...] from the bottom, stirred: 0 to 1, wind: how far the last layer has been wound into the rest, band: whose jar it is, open: 0 to 1 shows what went in through the side while the top keeps the color of the mix, k, layer, spin })
 *  The liquid is opaque paint in clear glass: its level is the number of parts in it. */
export function jar(w, look, s) {
  const { at, layers = [], stirred = 0, wind = null, band = look.navy, k = 1, layer = 0, spin = 0, pool = 1, shadow = true, open = 0, parts: tallest = 0 } = s, R = JAR.r * k, H = Math.max(JAR.h, tallest * JAR.part + 26) * k, se = w.eye[2], ce = Math.sqrt(1 - se * se), foot = JAR.foot * k;
  if (shadow) w.shadow([at[0] + 16 * k + at[2] * 0.4, at[1] - 16 * k - at[2] * 0.4, 0], R * 1.75, R * 1.75, 0.6 - 0.2 * clamp(at[2] / 140));
  const D = w.depth(at);
  w.cylinder({ at, r: R + 5 * k, h: foot, color: band, gloss: 0.4, layer, depth: D });
  return w.paint(at, () => {
    const g = w.g, o = w.p(add3(at, [0, 0, foot])), up = (z) => [o[0], o[1] - z * ce], full = layers.reduce((a, l) => a + l[1], 0), top = full * JAR.part * k, blend = full > 0 ? stir(layers) : look.paper, m = smooth(stirred) * (1 - open), top1 = smooth(stirred), glassy = mix(look.sky, look.paper, 0.55), Q = R * Math.min(1, Math.sqrt(full / 0.12)); // the first paint in is a puddle that spreads to the glass
    const wall = (z0, z1, r = Q) => [...range(33, (i) => [o[0] + r * Math.cos((i / 32) * Math.PI), o[1] - z0 * ce + r * se * Math.sin((i / 32) * Math.PI)]), ...range(33, (i) => [o[0] - r * Math.cos((i / 32) * Math.PI), o[1] - z1 * ce + r * se * Math.sin((i / 32) * Math.PI)])];
    const lit = (c) => g.linear([o[0] - R, 0], [o[0] + R, 0], [[0, shade(c, -0.2)], [0.16, shade(c, 0.1)], [0.4, shade(c, 0.02)], [0.75, shade(c, -0.2)], [1, shade(c, -0.36)]]);
    // the empty glass: far wall, then floor
    g.poly([...range(33, (i) => [o[0] + R * Math.cos((i / 32) * Math.PI), o[1] + R * se * Math.sin((i / 32) * Math.PI)]), ...range(33, (i) => [o[0] - R * Math.cos((i / 32) * Math.PI), o[1] - H * ce - R * se * Math.sin((i / 32) * Math.PI)])], { fill: g.linear([o[0] - R, 0], [o[0] + R, 0], [[0, alpha(glassy, 0.34)], [0.3, alpha(glassy, 0.16)], [0.7, alpha(glassy, 0.12)], [1, alpha(glassy, 0.3)]]) });
    g.ellipse(o, R * 0.97, R * se * 0.97, { fill: alpha(look.edge, 0.25), stroke: glassy, width: 0.9 });
    if (full > 0.0004) {
      let z = 0; const list = m < 1 ? layers : [];
      if (m >= 1) g.poly(wall(0, top), { fill: lit(blend) });
      list.forEach(([c, n]) => { if (n <= 0) return; const z1 = z + n * JAR.part * k; g.poly(wall(z, z1 + 0.5), { fill: lit(c) }); z = z1; });
      if (m < 1) { z = 0; g.with({ clip: wall(0, top) }, () => list.slice(0, -1).forEach(([, n], i) => { z += n * JAR.part * k; const c = mix(list[i][0], list[i + 1][0], 0.5), amp = 4 * k + 30 * k * m; g.line(range(49, (j) => { const a = (j / 48) * Math.PI; return [o[0] - Q * Math.cos(a), o[1] - z * ce + Q * se * Math.sin(a) + amp * 0.5 * wobble(j * 0.17 + i * 9 + spin, i + 3)]; }), { stroke: c, thick: (3 + 26 * m) * k, alpha: 0.85 }); })); }
      if (m > 0 && m < 1) g.poly(wall(0, top), { fill: lit(blend), alpha: m });
      g.line(range(49, (j) => { const a = (j / 48) * Math.PI; return [o[0] - Q * Math.cos(a), o[1] + Q * se * Math.sin(a)]; }), { stroke: look.edge, thick: 5 * k, alpha: 0.35 });
      // the surface: the last paint in, wound into the paint under it
      const c = up(top), under = layers.length > 1 ? stir(layers.slice(0, -1)) : layers[0][0], last = layers.at(-1), over = last[0], share = clamp(last[1] / full, 0.02, 1), mouth = range(64, (i) => [o[0] + R * Math.cos((i / 64) * TAU), up(H)[1] + R * se * Math.sin((i / 64) * TAU)]);
      const disc = range(72, (i) => [c[0] + Q * Math.cos((i / 72) * TAU), c[1] + Q * se * Math.sin((i / 72) * TAU)]), surface = () => {
        g.ellipse(c, Q, Q * se, { fill: layers.length > 1 ? under : over });
        g.with({ clip: disc }, () => g.with({ at: c, scale: [1, se] }, () => swirl(g, { r: Q, color: over, between: stir([[under, 1], [over, 1]]), share: layers.length > 1 ? 0.42 : 1, wind: wind ?? 0, spin, pool: layers.length > 1 ? pool : 0 })));
        if (top1 > 0) g.ellipse(c, Q, Q * se, { fill: blend, alpha: top1 });
        g.ellipse(c, Q, Q * se, { fill: g.linear([c[0] - R * 0.7, c[1] - R * 0.6], [c[0] + R * 0.7, c[1] + R * 0.6], [[0, alpha(look.paper, 0.26)], [0.4, alpha(look.paper, 0)], [0.75, alpha(look.edge, 0)], [1, alpha(look.edge, 0.22)]]) });
        g.with({ at: c, scale: [1, se] }, () => g.arc([0, 0], Q * 0.86, 3.5, 4.5, { stroke: look.paper, thick: 4.4 * k, alpha: 0.6 }).arc([0, 0], Q * 0.86, 4.62, 4.75, { stroke: look.paper, thick: 4.4 * k, alpha: 0.6 }));
        g.ellipse(c, Q, Q * se, { stroke: look.edge, width: 1.1 });
      };
      g.with({ clip: mouth }, surface);
      g.with({ clip: wall(top, H, R) }, () => { surface(); g.ellipse(c, Q, Q * se, { fill: alpha(glassy, 0.13) }); }); // seen through the near wall
    }
    // the near wall and the rim
    g.poly(wall(0, H, R), { fill: g.linear([o[0] - R, 0], [o[0] + R, 0], [[0, alpha(glassy, 0.32)], [0.1, alpha(glassy, 0.08)], [0.86, alpha(glassy, 0.03)], [1, alpha(glassy, 0.3)]]) });
    const streak = (x, wd, a, z0 = 0.05, z1 = 0.9) => { const s1 = Math.sqrt(1 - x * x) * R * se; g.line([[o[0] + x * R, o[1] + s1 - z0 * H * ce], [o[0] + x * R, o[1] + s1 - z1 * H * ce]], { stroke: look.paper, thick: wd * k, alpha: a }); };
    streak(-0.78, 7, 0.5); streak(-0.6, 2.4, 0.34, 0.2, 0.84); streak(0.86, 3, 0.26);
    const t = up(H); g.line([[[o[0] - R, o[1]], [t[0] - R, t[1]]], [[o[0] + R, o[1]], [t[0] + R, t[1]]]], { stroke: look.edge, width: 1.1 });
    g.ellipse(t, R, R * se, { stroke: look.edge, thick: 7 * k + 2 * g.px }).ellipse(t, R, R * se, { stroke: glassy, thick: 7 * k }).with({ at: t, scale: [1, se] }, () => g.arc([0, 0], R, 3.3, 5.2, { stroke: look.paper, thick: 3 * k, alpha: 0.9 }));
  }, { layer, nudge: -1 });
}
/** One paint wound into another. A whirl turns faster near its middle, so a blob is drawn out into arms that get thinner with every turn. */
function swirl(g, { r, color, between, share, wind, spin, pool }) {
  if (share >= 1) return;
  const arms = 2, w = clamp(wind, 0, 3) * 5.2, grown = clamp(wind * 4), at = (rho, a) => polar(r * rho, a + spin - w / (0.3 + rho) + 0.1 * Math.sin(rho * 9 + a) * grown), n = 90, wide = (TAU / arms) * share, spot = 0.62 * Math.sqrt(pool) * lerp(1, 0.36, grown), reach = lerp(spot, 1, smooth(grown)), open = smooth((grown - 0.45) / 0.55), rim = 1 - clamp((grown - 0.1) / 0.5);
  if (grown > 0.01) for (let i = 0; i < arms; i++) {
    const a0 = (i / arms) * TAU, edge = (side) => range(n + 1, (j) => { const rho = (j / n) * reach, half = (wide / 2) * (0.25 + 0.75 * Math.min(1, rho * 2.4)) * lerp(1 - smooth((j / n - 0.6) / 0.4), 1, open); return at(rho, a0 + side * half); });
    g.poly([...edge(-1), ...range(9, (j) => at(reach, a0 + (wide / 2) * open * (-1 + j / 4))), ...edge(1).reverse()], { fill: color, stroke: between, thick: r * 0.03, join: "round" });
  }
  if (rim > 0) g.circle([0, 0], r * (spot + 0.015 * rim), { fill: between });
  g.circle([0, 0], r * Math.max(0, spot - 0.015 * rim), { fill: color });
}

/** A stream of paint. It speeds up as it falls, so it gets thinner on the way down. head and tail: how far through the fall its front and its end have got. splash: the ring where it lands. */
export function pour(w, look, { from, to, color, wide = 11, head = 1, tail = 0, splash = 1, layer = 1 }) {
  const u0 = tail * tail, u1 = head * head; if (u1 - u0 < 0.002 && splash < 0.01) return w;
  return w.paint(to, () => {
    const g = w.g, a = w.p(from), b = w.p(to), n = 26, drop = Math.max(1, from[2] - to[2]), at = (u) => [a[0] + (b[0] - a[0]) * Math.sqrt(u), lerp(a[1], b[1], u)], half = (u) => ((wide * (1 + (196 * u * drop) / 9000) ** -0.25) / 2) * (1 + 0.35 * Math.max(0, 1 - (u * n) / 3)) + (head < 1 ? 0 : wide * 0.34 * splash * Math.max(0, (u - 0.955) / 0.045) ** 2.2), ring = (k, o) => g.ellipse(b, wide * 2.3 * k * splash, wide * 1.5 * k * splash, o);
    if (splash > 0.01) { ring(1, { fill: shade(color, 0.12) }); ring(1, { stroke: shade(color, -0.25), width: 1, alpha: 0.7 }); ring(0.58, { stroke: shade(color, -0.2), width: 0.9, alpha: 0.5 }); }
    if (u1 - u0 < 0.002) return;
    const u = [...range(n, (i) => lerp(u0, u1, (i / n) * 0.955)), ...range(8, (i) => lerp(u0, u1, 0.955 + (0.045 * i) / 7))], tip = at(u1), q = half(u1), deep = head < 1 ? 1.6 : 0.62, end = range(9, (i) => [tip[0] - q * Math.cos((i / 8) * Math.PI), tip[1] + q * deep * Math.sin((i / 8) * Math.PI)]), L = u.map((v) => [at(v)[0] - half(v), at(v)[1]]), Q = u.map((v) => [at(v)[0] + half(v), at(v)[1]]);
    const all = [...L, ...end, ...Q.slice().reverse()], foot = shade(color, 0.12);
    g.poly(all, { fill: g.linear([a[0] - wide / 2, 0], [a[0] + wide / 2, 0], [[0, shade(color, 0.12)], [0.35, shade(color, 0.3)], [0.6, color], [1, shade(color, -0.24)]]) }).line(head < 1 ? [all] : [L.slice(0, -6), Q.slice(0, -6)], { stroke: look.edge, width: 0.9 });
    if (head >= 1) g.poly(all, { fill: g.linear([0, tip[1] - wide * 1.5], [0, tip[1] - wide * 0.1], [[0, alpha(foot, 0)], [1, foot]]) }); // it melts into the paint it lands on
  }, { layer, nudge: -2 });
}
/** A small tin of one color. tip: 0 standing, 1 pouring. dir: 1 pours to the right, -1 to the left. `at` is the middle of its base, and `lip` is where the paint leaves it. */
export const TIN = { r: 40, h: 74 };
const lean = (tip, dir) => [["y", dir * 112 * tip], ["z", 24]];
export const lip = (at, dir = 1, k = 1, tip = 1) => add3(at, turned([dir * TIN.r * k * 0.94, 0, TIN.h * k], lean(tip, dir)));
export function tin(w, look, { at, color, case: skin = look.navy, tip = 0, dir = 1, k = 1, layer = 0, left = 1, shadow = 1 }) {
  const T = lean(tip, dir), r = TIN.r * k, h = TIN.h * k, on = (p) => add3(at, turned(p, T)), D = w.depth(on([0, 0, h / 2]));
  if (shadow > 0.02) w.shadow([at[0] + 6 + at[2] * 0.3, at[1] - 8 - at[2] * 0.3, 0], r * 1.7, r * 1.7, 0.5 * shadow);
  w.lathe({ at, turn: T, n: 72, profile: [[0, 0], [r * 0.94, 0], [r * 0.94, h * 0.06], [r, h * 0.1], [r, h * 0.94], [r * 1.05, h]], open: true, color: skin, inside: mix(shade(color, -0.15), color, clamp(tip * 2.5)), gloss: 0.35, depth: D, layer });
  w.lathe({ at, turn: T, n: 72, profile: [[r * 1.012, h * 0.3], [r * 1.012, h * 0.76]], color, gloss: 0.35, depth: D - 0.4, layer }); // a band of its own color round it, so you know what is in it
  const up = turned([0, 0, 1], T); if (up[0] * w.eye[0] + up[1] * w.eye[1] + up[2] * w.eye[2] <= 0.05) return w;
  const c = on([0, 0, h * lerp(0.82, 0.5, tip) * left]);
  return w.decal(c, turned([1, 0, 0], T), turned([0, -1, 0], T), (g) => { g.circle([0, 0], r * 0.97, { fill: color, stroke: look.edge, width: 0.8 }).arc([0, 0], r * 0.76, 3.4, 4.6, { stroke: look.paper, thick: 3 * k, alpha: 0.6 }); }, { nudge: D - 1 - w.depth(c), layer });
}
/** A folding screen along floor points. */
export function screen(w, look, pts, h = 150, layer = 0) {
  w.line(pts.map((p) => [p[0] + 16, p[1] - 14, 0]), { stroke: look.shadow, thick: 30, alpha: 0.32, layer: -1, join: "miter" });
  pts.slice(1).forEach((b, i) => {
    const a = pts[i], d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L], n = [-u[1] * 3.5, u[0] * 3.5], q = (p, s) => [p[0] + n[0] * s, p[1] + n[1] * s], side = n[0] * w.eye[0] + n[1] * w.eye[1] > 0 ? 1 : -1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], D = w.depth([...m.slice(0, 2), 0]);
    w.extrude({ shape: [q(a, -1), q(b, -1), q(b, 1), q(a, 1)], h, color: look.navy, top: look.brass, gloss: 0.1, layer, depth: D });
    const f = add3([a[0] + n[0] * side, a[1] + n[1] * side, h], [0, 0, 0]);
    w.decal(f, [u[0], u[1], 0], [0, 0, -1], (g) => { g.rect(9, 10, L - 18, h - 22, { r: 4, stroke: look.brass, thick: 1.8 }); g.rect(15, 16, L - 30, h - 34, { r: 2, fill: alpha(look.sky, 0.09) }); }, { layer, nudge: D - 1 - w.depth(f) });
  });
  return w;
}
/** The place where a jar belongs: a low round stand with a socket for the cable. */
export function stand(w, look, at, color, ports) {
  w.shadow([at[0] + 14, at[1] - 14, 0], 150, 150, 0.45);
  for (const a of ports) w.cylinder({ at: [at[0] + Math.cos((a * Math.PI) / 180) * 88, at[1] + Math.sin((a * Math.PI) / 180) * 88, 11], axis: "x", turn: [["z", a]], r: 11, h: 17, color: look.brass, n: 24, gloss: 0.4 });
  const D = w.depth(at) + 40; return w.cylinder({ at, r: 94, h: 9, color, gloss: 0.3, depth: D }).line(range(73, (i) => [at[0] + 86 * Math.cos((i / 72) * TAU), at[1] + 86 * Math.sin((i / 72) * TAU), 9]), { stroke: look.brass, thick: 2, depth: D - 1 });
}

/** The ways the two jars go: out to the middle, on to the other side, and later back again to stand side by side. In a wide world they are carried around the near end of each screen, in a tall one they are lifted over it. */
export function journeys(L, F) {
  const legs = L.paths.map((ways) => ways.map((pts) => { const c = through(pts.map((p) => F(...p).slice(0, 2)), 24); return (t) => along(c, t).p; }));
  return (i, d) => {
    const a = phase(d, 2.62, 2.96), b = phase(d, 3.12, 3.62), c = phase(d, 6.12, 6.62) * (1 - phase(d, 7.08, 7.5)), [out, on, back] = legs[i], [p, q, home] = c > 0 ? [back(c), c, 1 - c] : b > 0 ? [on(b), b, b] : [out(a), a, 1 - a];
    return [...p, 9 * home + L.lift * Math.sin(Math.PI * q) ** 0.6];
  };
}

/** A key is cut from a color. The same color always cuts the same five teeth, and another color, however close, cuts others. Returned so that key() can use it as its word. */
const chop = (color) => { let h = 2166136261; for (const c of color) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return range(5, (i) => Math.floor(h / 26 ** i) % 26); };
export function cutFrom(color, from, word) { const a = chop(color), b = chop(from); return a.map((n, i) => mod(n - b[i] + word.charCodeAt(i) - 97, 26)); }
export const teeth = (cuts) => cuts.map((n) => ({ charCodeAt: () => 97 + n }));
