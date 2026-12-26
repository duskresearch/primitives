// The Moon, from the real places of its seas and craters, for the telescope page.
import { add, clamp, hash, lerp, phase, polar, rad, range, TAU, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { irisFace } from "./_eye.mjs";
import { turned } from "./parts.mjs";

// ---- A map. Longitude (east is right), latitude, half-width in degrees, and how far it stretches from west to east.
const SEAS = [[-15.6, 33, 18, 1.05], [17.5, 28, 10.5, 1.05], [31, 8.5, 12.5, 1.2], [24, 0, 7, 1], [59.1, 17, 7, 1.25], [51.3, -5, 9, 0.8], [53, -13, 6, 0.8], [34.6, -15.2, 5.4, 1], [-16.6, -20.5, 9.5, 1.1], [-38.6, -24.4, 6.4, 1], [-23, -10, 6, 1.2],
  [-57, 20, 14, 1], [-50, 5, 13, 1], [-57, 37, 11, 1.1], [-45, -4, 10, 1], [-62, 48, 8, 1.3], [-39, 15, 9, 1], [-30.9, 5, 8, 1.2], [3.6, 13.3, 4, 1.3], [1.7, 1.6, 3.4, 1.3], [-22, 57, 3.6, 3.3], [18, 56, 3.4, 3.4], [-31.5, 44.6, 4.2, 1], [81, 56, 4, 1], [86, 13, 5, 0.9], [87, -2, 5, 0.8], [-9.4, 51.6, 1.6, 1.1], [27, 38, 3.4, 1.6]];
// Craters: longitude, latitude, width in kilometers. One degree is 30 kilometers.
const CRATERS = [[-11.2, -43.3, 85], [-20.1, 9.6, 93], [-14.4, -58.4, 225], [-1.9, -9.3, 154], [-2.8, -13.4, 119], [-1.9, -18.2, 97], [26.4, -11.4, 110], [24, -13.2, 98], [23.4, -18.1, 100], [29.9, 31.8, 95], [61.1, -8.9, 132], [60.4, -25.1, 177], [4.3, -11.7, 129], [5.2, -5.1, 138], [1, -33.1, 128], [14, -42, 114], [6, -41.1, 126], [-11.3, 14.5, 58], [-4, 29.7, 82], [1.2, 33.9, 55], [1.5, 30.7, 39], [17.4, 50.2, 87], [16.3, 44.3, 67], [44.4, 46.7, 87], [39.1, 46.7, 69], [56, 27.7, 126], [54.2, -32.5, 74], [-6.3, -50.5, 194], [-21.8, -49.6, 157], [-22.2, -20.7, 60], [-2.3, -25.5, 115], [-1, -28.3, 108], [-13.5, -29.9, 106], [-9.4, 51.6, 101], [46.8, 16.1, 28], [40, -29.7, 88], [32.2, -29.7, 125], [60.6, -36.1, 125], [9.1, -21.5, 100], [14.1, -16.4, 48], [26, -30, 80], [20, -35, 70], [40, -40, 110], [32, -47, 90], [22, -52, 80], [8, -53, 100], [16.7, 21.4, 27], [-31, -30, 60], [10.7, 6.2, 27], [63, 5, 70], [45, 5.6, 25], [30, 60, 90], [60, 45, 100], [-28, -40, 90]];
const SUN = 55, EDGE = SUN - 90; // the Sun stands over 55 degrees east, so night begins at 35 degrees west
const vec = (lon, lat) => [Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat)), Math.cos(rad(lat)) * Math.cos(rad(lon))];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/** The page point that lies `deg` degrees from c, in the direction p cos + q sin. Points past the edge are held on it. */
const off = (c, p, q, a, deg) => { const s = Math.sin(rad(deg)), k = Math.cos(rad(deg)), x = Math.cos(a) * s, y = Math.sin(a) * s, v = [0, 1, 2].map((i) => c[i] * k + p[i] * x + q[i] * y); if (v[2] >= 0) return [v[0], -v[1]]; const l = Math.hypot(v[0], v[1]); return [v[0] / l, -v[1] / l]; };
const S = vec(SUN, 0), N = 90;
const seas = SEAS.map(([lon, lat, r, wide], i) => { const c = vec(lon, lat), e = [Math.cos(rad(lon)), 0, -Math.sin(rad(lon))], n = cross(c, e), h = (k) => hash(i, k) * TAU;
  return { c, r, e, n, rho: range(N, (j) => { const a = (j / N) * TAU, w = 1 + 0.075 * Math.sin(2 * a + h(1)) + 0.065 * Math.sin(3 * a + h(2)) + 0.055 * Math.sin(5 * a + h(3)) + 0.036 * Math.sin(8 * a + h(4)) + 0.022 * Math.sin(13 * a + h(5)); return (r * w) / Math.hypot(Math.cos(a) / wide, Math.sin(a)); }) }; });
const seaAt = (grow, seed = 0) => seas.map((s, i) => (s.r + grow > 0.2 ? s.rho.map((v, j) => { const a = (j / N) * TAU, frayed = 0.36 * Math.sin(11 * a + seed * 2.4 + i) + 0.3 * Math.sin(19 * a - seed * 1.7 + 3 * i) + 0.22 * Math.sin(31 * a + seed * 4.1); return off(s.c, s.e, s.n, a, Math.max(0.05, v + grow + frayed)); }) : null)).filter(Boolean); // every sheet has a slightly different shore, so the edge is soft and ragged
const inSea = (c) => seas.some((s) => dot(c, s.c) > Math.cos(rad(s.r * 1.04)));
// every crater as three slivers: the wall in shadow, the wall in the light, the slope outside. Sorted by size and by how low the Sun stands there.
const bins = new Map();
const tiny = range(1500, (i) => { const y = hash(i, 11) * 2 - 1, a = (hash(i, 12) - 0.5) * Math.PI; return [(a * 180) / Math.PI, (Math.asin(y) * 180) / Math.PI, 26 + 60 * hash(i, 13) ** 5]; }).filter(([a, b], i) => !inSea(vec(a, b)) || hash(i, 14) > 0.93);
for (const [lon, lat, km] of [...CRATERS, ...tiny]) {
  const c = vec(lon, lat), mu = dot(c, S), r = km / 60.6; if (c[2] < 0.1 || mu < 0.015) continue;
  const t = unit(S.map((v, i) => v - c[i] * mu)), b = cross(c, t), low = clamp(1 - mu), far = 0.1 + 0.62 * low ** 2.4, n = r > 1.1 ? 12 : 7;
  const arc = (mid, half, k) => range(n + 1, (i) => { const a = lerp(-half, half, i / n), f = k(Math.cos(a)); return off(c, t, b, mid + a + (f < 0 ? Math.PI : 0), r * Math.abs(f)); });
  const key = (r > 1.3 ? 0 : r > 0.6 ? 1 : 2) * 3 + (low > 0.72 ? 0 : low > 0.4 ? 1 : 2), bin = bins.get(key) ?? { dark: [], lit: [], slope: [], size: [1.7, 0.9, 0.5][Math.floor(key / 3)], low: [0.86, 0.56, 0.26][key % 3] };
  bin.dark.push([...arc(0, 1.75, () => 1), ...arc(0, 1.75, (k) => 1 - 2 * far * Math.max(0, k)).reverse()]);
  bin.lit.push([...arc(Math.PI, 1.5, () => 1), ...arc(Math.PI, 1.5, (k) => 1 - 0.42 * Math.max(0, k)).reverse()]);
  if (r > 0.9) bin.slope.push([...arc(0, 1.4, () => 1), ...arc(0, 1.4, (k) => 1 + 0.3 * Math.max(0, k)).reverse()]);
  bins.set(key, bin);
}
// bright dust thrown out by young craters. The longest streaks come from Tycho, in the south.
const streaks = (lon, lat, n, r0, short, long, wide, seed) => { const c = vec(lon, lat), e = [Math.cos(rad(lon)), 0, -Math.sin(rad(lon))], q = cross(c, e); return range(n, (i) => { const a = ((i + 0.7 * hash(i, seed)) / n) * TAU, L = lerp(short, long, hash(i, seed + 1) ** 2), w = wide * (0.5 + hash(i, seed + 2)); const side = (s) => range(9, (k) => { const d = lerp(r0, L, k / 8); return off(c, e, q, a + (s * w * (0.5 + 0.5 * Math.sin((k / 8) * Math.PI))) / Math.max(1.2, d), d); }); return [...side(-1), ...side(1).reverse()]; }); };
const RAYS = [...streaks(-11.2, -43.3, 17, 2.4, 9, 62, 0.75, 21), ...streaks(-20.1, 9.6, 22, 1.8, 4, 13, 0.5, 31), ...streaks(-38, 8.1, 14, 0.7, 3, 9, 0.45, 41), ...streaks(46.8, 16.1, 9, 0.6, 3, 8, 0.4, 51), ...streaks(54.2, -32.5, 10, 1.2, 3, 9, 0.5, 61), ...streaks(61.1, -8.9, 9, 2, 4, 9, 0.5, 71)];
const patches = [1.3, 1.1, 0.9, 0.68].map((big) => range(70, (i) => { const y = hash(i, 81) * 1.8 - 0.9, c = vec((hash(i, 82) - 0.5) * 170, (Math.asin(y) * 180) / Math.PI), e = unit(cross([0, 1, 0], c)), n = cross(c, e), r = 2.5 + 7 * hash(i, 83); return range(18, (j) => { const a = (j / 18) * TAU; return off(c, e, n, a, big * r * (1 + 0.25 * Math.sin(2 * a + i) + 0.2 * Math.sin(3 * a + 2 * i))); }); }));
const disc = (r) => range(72, (i) => [r * Math.cos((i / 72) * TAU), r * Math.sin((i / 72) * TAU)]);

/** The Moon a few days before full. r: its radius. rot: how far it is turned (it stands upright at 0). blur: how far out of focus, as a
 *  share of its radius. dim 0-1: how much of its light is missing. */
export function moon(g, look, { at, r, rot = 0, blur = 0, dim = 0, night = look.edge }) {
  const R = r / g.px; if (R < 0.7) return g;
  const B = blur * 57, land = mix(look.bone, look.ink, 0.4), sea = mix(mix(look.bone, look.iron, 0.25), look.edge, 0.36), dark = mix(night, look.iron, 0.07 * clamp(1 - blur * 7));
  const even = (n, total, i) => total / n / (1 - (total * i) / n); // the alpha that makes n sheets add up evenly
  g.with({ at, rot, scale: r }, () => {
    if (blur > 0.012) { const O = 1 + blur, I = Math.max(0, 1 - blur); g.circle([0, 0], O, { fill: g.radial([0, 0], O, [[0, land], ...range(15, (i) => { const q = i / 14; return [lerp(I, O, q) / O, alpha(land, 1 - q * q * (3 - 2 * q))]; })]) }); } else g.poly(disc(1), { fill: land });
    if (R < 5) { g.poly(seaAt(0), { fill: sea, alpha: 0.5 }); }
    else g.with({ clip: disc(1 + blur * 0.8) }, () => {
      const m = blur > 0.012 ? 10 : R > 120 ? 11 : 5, fine = clamp(1 - blur * 14);
      if (fine > 0 && R > 30) for (const q of patches) g.poly(q.slice(0, 40), { fill: look.ink, alpha: 0.05 * fine }).poly(q.slice(40), { fill: look.iron, alpha: 0.035 * fine });
      range(m, (i) => g.poly(seaAt((1.1 + B) * (1 - (2 * (i + 0.5)) / m), i), { fill: sea, alpha: even(m, 0.8, i) }));
      if (R > 30 && fine > 0) for (const [i, d] of [-2.2, -3.2, -4.2, -5.4, -6.8].entries()) g.poly(seaAt(d, i + 20), { fill: look.edge, alpha: 0.04 * fine });
      if (R > 30) { const k = clamp(1 - blur * 5); if (k > 0) g.poly(RAYS, { fill: look.ink, alpha: 0.2 * k }); if (fine > 0) for (const q of patches) g.poly(q.slice(24, 60), { fill: look.ink, alpha: 0.035 * fine }); }
      for (const b of bins.values()) { const k = clamp((R * b.size * 0.0175 - 0.45) / 1.1) * clamp(1.25 - (B / b.size) * 0.8); if (k <= 0) continue;
        g.poly(b.dark, { fill: dark, alpha: k * (0.12 + 0.8 * b.low ** 1.5) }).poly(b.lit, { fill: look.ink, alpha: k * (0.3 + 0.45 * b.low) }); if (b.slope.length) g.poly(b.slope, { fill: look.ink, alpha: k * 0.3 }); }
    });
    // evening: the ground darkens as the Sun gets lower, then night
    const up = range(25, (i) => (i / 24) * Math.PI - Math.PI / 2), O = 1.006 + blur * 1.07, west = (deg) => { const x = Math.sin(rad(clamp(deg, -90, 89))); return [...up.map((v) => [x * O * Math.cos(v), O * Math.sin(v)]), ...up.map((v) => [-O * Math.cos(v), O * Math.sin(v)]).reverse()]; };
    const M = R < 20 ? 14 : blur > 0.1 ? 30 : 44, shadeAt = (q) => clamp(q) ** 2.3; let had = 0; range(M, (i) => { const q = (i + 1) / M, d = lerp(40, -2.5, Math.sqrt(q)), want = shadeAt(q) * 0.985, k = (want - had) / (1 - had); had = want; g.poly(west(EDGE + d * (1 + B / 16) - B * 0.2), { fill: dark, alpha: k }); });
    if (dim > 0) g.poly(disc(1.04 + blur), { fill: night, alpha: dim });
    if (blur > 0) g.with({ blend: "lighten", alpha: clamp(blur * 8) }, () => g.poly(disc(1.08 + blur * 1.1), { fill: night })); // many thin sheets add up a little too dark, so nothing may end darker than the field
  });
  return g;
}

/** The front of the telescope seen from where the light comes, and an eye at the same scale, a millimeter to a unit. Moonlight falls evenly on both. Every
 *  bright spot stands for the light that goes in at a 7 millimeter pupil: the pupil gets one, and a lens 80 millimeters across gets (80 / 7) x (80 / 7) = 130. */
const SPOTS = range(130, (i) => polar(40 * Math.sqrt((i + 0.5) / 130) * 0.94, i * 2.39996));
export function facing(g, look, c, at, v, skin) {
  const a = rad(38), e = [Math.cos(a), Math.sin(a)], brass = look.brass, iron = look.iron, IN = 48, W = 51.5, L = add(c, e, 4), on = (i) => phase(v, 0.36 + 0.5 * i, 0.46 + 0.5 * i);
  const spot = (p, k) => { if (k <= 0) return; g.glow(p, 5.6, look.light, 0.42 * k); g.circle(p, 2.9, { fill: g.radial(p, 2.9, [[0, look.ink], [0.42, mix(look.ink, look.light, 0.3)], [0.66, alpha(look.light, 0.8)], [0.84, alpha(look.light, 0.2)], [1, alpha(look.light, 0)]]), alpha: k }); };
  // the tube, going away from us, and the hood around the lens
  const far = 34, round = (x, r) => range(41, (i) => polar(r, lerp(-Math.PI / 2, Math.PI / 2, i / 40), [x, 0])), hood = [...round(far, W), ...range(41, (i) => polar(W, lerp(Math.PI / 2, 1.5 * Math.PI, i / 40)))];
  g.with({ at: c, rot: a }, () => {
    turned(g, look, [[24, 44], [470, 44]], brass, { rot: a }); g.line([round(64, 44), round(67, 44)], { stroke: look.edge, width: 1, alpha: 0.6 });
    g.with({ clip: [[24, -44], [200, -44], [200, 44], [24, 44]] }, () => { for (const d of [3, 5.5, 8.5]) g.poly([...round(far + d, W), [0, W], [0, -W]], { fill: look.edge, alpha: 0.17 }); });
    g.with({ clip: hood }, () => turned(g, look, [[-W - 4, W], [far + W + 4, W]], iron, { rot: a })); g.poly(hood, { stroke: look.edge, width: 1.5 }).line(round(far - 3, W), { stroke: look.edge, width: 0.9, alpha: 0.5 });
  });
  g.circle(c, W, { fill: g.linear(add(c, [-W * 0.7, -W * 0.7]), add(c, [W * 0.7, W * 0.7]), [[0, shade(iron, 0.34)], [0.5, shade(iron, -0.08)], [1, shade(iron, -0.45)]]), stroke: look.edge, width: 1.6 }).circle(c, W - 0.9, { stroke: look.ink, width: 1, alpha: 0.25 });
  g.circle(c, IN, { fill: g.linear(add(c, [-34, -34]), add(c, [34, 34]), [[0, mix(look.edge, iron, 0.08)], [1, mix(look.edge, iron, 0.5)]]), stroke: look.edge, width: 1.3 });
  g.with({ clip: range(90, (i) => polar(IN, (i / 90) * TAU, c)) }, () => {
    // the ring that holds the glass, with its measures cut into it, as makers do
    g.circle(L, 46.4, { fill: g.linear(add(L, [-32, -32]), add(L, [32, 32]), [[0, shade(brass, 0.22)], [0.5, shade(brass, -0.12)], [1, shade(brass, -0.42)]]), stroke: look.edge, width: 1.3 });
    for (const q of [200, 270, 340]) { const p = polar(43.4, rad(q), L); g.circle(p, 1.25, { fill: shade(brass, -0.2), stroke: look.edge, width: 1 }).line([polar(1, rad(q + 50), p), polar(-1, rad(q + 50), p)], { stroke: look.edge, width: 1.2 }); }
    const size = 3.7, text = [..."D 80 mm   f 900 mm"], w = text.map((ch) => (ch === " " ? 1.2 : g.measure(ch, size, { weight: 600 }) + 0.25)), all = w.reduce((p, q) => p + q, 0); let x = -all / 2;
    text.forEach((ch, i) => { const q = Math.PI / 2 - (x + w[i] / 2) / 43.3; x += w[i]; if (ch !== " ") g.type(ch, polar(43.3, q, L), size, { rot: q - Math.PI / 2, fill: look.edge, weight: 600, alpha: 0.85 }); });
    g.circle(L, 40.4, { fill: g.radial(add(L, [-8, -10]), 54, [[0, mix(look.edge, look.glass, 0.1)], [0.6, mix(look.edge, look.glass, 0.2)], [1, mix(look.edge, look.glass, 0.42)]]), stroke: look.edge, width: 1.4 }).circle(L, 39.7, { stroke: look.glass, width: 1.2, alpha: 0.6 });
    if (v > 0.3) g.glow(L, 46, look.light, 0.24 * phase(v, 0.36, 0.95));
    SPOTS.forEach((p, i) => spot(add(L, p), on(i / 129)));
    g.arc(L, 38.4, rad(196), rad(238), { stroke: look.ink, thick: 0.7, alpha: 0.4, cap: "round" });
  });
  // the eye, wide open in the dark
  g.with({ at }, () => {
    g.with({ scale: [1, 0.74] }, () => g.circle([0, 0], 31, { fill: g.radial([0, 0], 31, [[0, alpha(shade(skin, -0.38), 1)], [0.45, alpha(shade(skin, -0.48), 0.96)], [0.62, alpha(shade(skin, -0.58), 0.74)], [0.8, alpha(shade(skin, -0.68), 0.32)], [0.92, alpha(shade(skin, -0.75), 0.08)], [1, alpha(shade(skin, -0.75), 0)]]) }));
    const top = through([[-15.6, 2.2], [-12.4, -1.6], [-6.4, -5.3], [0.6, -6.5], [7.6, -5.1], [12.8, -1.8], [16, 0.9]], 8), low = through([[16, 0.9], [11.6, 3.9], [5.6, 5.9], [-0.8, 6.2], [-7.4, 5.2], [-12.6, 3.3], [-15.6, 2.2]], 8), shape = [...top, ...low.slice(1, -1)], hair = (list, i, l, lean) => { const p = list[i], q = clamp((p[0] + 15) / 31); return through([p, add(p, [lerp(-0.3, 0.45, q) * l, lean * l * 0.5]), add(p, [lerp(-0.72, 1.05, q) * l, lean * l * 0.8])], 5); };
    g.line(through([[-14, -3.6], [-7.6, -8.6], [0.4, -10.2], [8.6, -8.6], [15.6, -3.6]], 10), { stroke: shade(skin, -0.76), thick: 0.55, alpha: 0.75, cap: "round" }).line(through([[-11, 6.9], [-1, 9.4], [10.4, 6.6]], 10), { stroke: shade(skin, -0.76), thick: 0.4, alpha: 0.35, cap: "round" });
    g.poly(shape, { fill: mix(look.bone, iron, 0.2) });
    g.with({ clip: shape }, () => {
      g.circle([-15.2, 2.1], 2.6, { fill: mix(look.enamel, look.bone, 0.35) }).circle([0, 0], 17, { fill: g.radial([0, 0], 17, [[0, alpha(look.edge, 0)], [0.5, alpha(look.edge, 0.05)], [1, alpha(look.edge, 0.55)]]) });
      g.with({ scale: 0.1 }, () => irisFace(g, look, 60, 35)); g.circle([0, 0], 6, { stroke: look.edge, width: 1, alpha: 0.7 });
      g.line(top.map(([x, y]) => [x, y + 0.9]), { stroke: look.edge, thick: 2.6, alpha: 0.4 });
    });
    spot([0, 0], phase(v, 0.3, 0.42));
    g.line(low, { stroke: shade(skin, -0.62), thick: 0.6 }).line(top, { stroke: look.edge, thick: 1, cap: "round" });
    g.line(range(39, (i) => hair(top, 5 + Math.round((i / 38) * (top.length - 7)), 2 + 1.1 * hash(i, 91), -1)), { stroke: look.edge, thick: 0.2, alpha: 0.9, cap: "round" }).line(range(20, (i) => hair(low, 4 + Math.round((i / 19) * (low.length - 14)), 0.9 + 0.5 * hash(i, 92), 1)), { stroke: look.edge, thick: 0.13, alpha: 0.6, cap: "round" });
  });
  return g;
}
