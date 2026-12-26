// The back wall of the right eye seen through the pupil, and the same wall tipped back and cut where the nerve leaves.
// On the wall, 300 units run from the spot of sharpest sight (SHARP) to the middle of the hole (HOLE). In sight that is 15.4 degrees.
import { P, TAU, add, clamp, cubic, dist, hash, lerp, perp, polar, rad, range, smooth, sub, through, turn, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cone, coneColor, eye, eyeAt, light } from "./parts.mjs";

export const SHARP = [-150, 0], HOLE = [150, -30], RIM = 57;
const GAP = dist(SHARP, HOLE), LEAN = Math.atan2(HOLE[1] - SHARP[1], HOLE[0] - SHARP[0]), MID = [0, -12], EDGE = 560;
/** x runs from the spot of sharpest sight toward the hole, y across. */
const put = (p) => add(SHARP, turn(p, LEAN));

const box = (pts) => [Math.min(...pts.map((p) => p[0])) - 6, Math.min(...pts.map((p) => p[1])) - 6, Math.max(...pts.map((p) => p[0])) + 6, Math.max(...pts.map((p) => p[1])) + 6];
/** Many lines, a few at a time. One huge path takes far longer to paint. */
const strands = (g, lines, o, n = 1) => { for (let i = 0; i < lines.length; i += n) g.line(lines.slice(i, i + n), { cap: "butt", join: "bevel", ...o }); };
const meet = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
/** A line that thins from w0 to w1, as a shape. */
function taper(pts, w0, w1) {
  const n = pts.length - 1, off = (i, s) => { const d = unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])); return add(pts[i], perp(d), (s * lerp(w0, w1, i / n)) / 2); };
  return [...range(n + 1, (i) => off(i, 1)), ...range(n + 1, (i) => off(n - i, -1))];
}

/* The vessels: four pairs leave the hole and curve around the spot of sharpest sight, and each one branches again and again. */
const VESSELS = (() => {
  const out = [], line = (pts, w0, w1, red, stem) => { const all = pts.map(put), k = all.findIndex((q) => dist(q, MID) > EDGE - 1), p = k < 0 ? all : all.slice(0, k); if (p.length > 3) out.push({ pts: p, w0, w1, red, stem, box: box(p) }); };
  const grow = (p, a, w, len, depth, seed, red) => {
    const n = Math.max(5, Math.round(len / 13)), pts = [p], bend = (hash(seed, 1) - 0.5) * 0.1; let h = a;
    for (let i = 1; i <= n; i++) { const from = pts.at(-1), r = Math.hypot(...from), inward = -(from[0] * Math.cos(h) + from[1] * Math.sin(h)) / (r || 1); h += bend + (hash(seed, 9 + i) - 0.5) * 0.3 + (r < 150 && inward > 0 ? 0.12 * (hash(seed, 2) < 0.5 ? 1 : -1) : 0); const q = add(from, polar(len / n, h)); if (Math.hypot(...q) < 46) break; pts.push(q); }
    if (pts.length < 4) return; line(pts, w, w * 0.42, red); if (depth < 1) return;
    [0.3, 0.52, 0.74, 1].forEach((u, k) => { const i = Math.min(pts.length - 1, Math.round(u * (pts.length - 1))), d = sub(pts[i], pts[i - 1]), s = (k + (seed & 1)) % 2 ? 1 : -1; grow(pts[i], Math.atan2(d[1], d[0]) + s * (0.42 + 0.4 * hash(seed, 40 + k)), w * lerp(0.66, 0.42, u), len * (0.42 + 0.26 * hash(seed, 50 + k)), depth - 1, seed * 7 + k + 3, red); });
  };
  const main = [ // the first two points are inside the hole, where the vessel climbs out of the cup
    [[[GAP - 9, 7], [GAP - 7, -24], [GAP - 12, -58], [264, -112], [178, -186], [40, -214], [-120, -196], [-290, -226], [-470, -330]], 13, 0, 1], [[[GAP - 10, 1], [GAP - 12, 26], [GAP - 18, 60], [256, 116], [168, 188], [28, 222], [-132, 214], [-286, 262], [-420, 370]], 13, 0, 2],
    [[[GAP - 7, 7], [GAP + 8, -22], [GAP + 24, -52], [360, -106], [430, -178], [500, -292], [556, -420]], 11, 0, 3], [[[GAP - 7, 1], [GAP + 8, 24], [GAP + 26, 54], [368, 104], [448, 168], [528, 268], [580, 390]], 11, 0, 4],
    [[[GAP - 11, 6], [GAP - 20, -18], [GAP - 32, -44], [246, -78], [150, -142], [10, -160], [-140, -146], [-300, -160], [-480, -196]], 8.5, 1, 5], [[[GAP - 11, 2], [GAP - 23, 20], [GAP - 37, 44], [238, 88], [146, 148], [14, 172], [-128, 158], [-292, 186], [-470, 214]], 8.5, 1, 6],
    [[[GAP - 6, 6], [GAP + 20, -14], [GAP + 46, -34], [388, -64], [470, -106], [600, -170]], 7.5, 1, 7], [[[GAP - 6, 2], [GAP + 22, 16], [GAP + 48, 36], [386, 64], [470, 84], [610, 120]], 7.5, 1, 8],
  ];
  for (const [ctrl, w, red, id] of main) {
    const pts = through(ctrl, 12); line(pts, w, w * 0.4, red, 1);
    const short = id === 3 || id === 4 || id > 6;
    (short ? [0.36, 0.5, 0.64, 0.8] : [0.27, 0.36, 0.45, 0.54, 0.64, 0.74, 0.84, 0.93]).forEach((u, k) => {
      const i = Math.round(u * (pts.length - 1)), d = unit(sub(pts[i], pts[i - 1])), n = perp(d), away = n[0] * pts[i][0] + n[1] * pts[i][1] > 0 ? 1 : -1, s = (k + id) % 3 ? away : -away, inward = s !== away && id !== 3 && id !== 4 && id < 7;
      grow(pts[i], Math.atan2(d[1], d[0]) + (s * (Math.atan2(n[1], n[0]) - Math.atan2(d[1], d[0]) > 0 ? 1 : -1)) * (0.6 + 0.35 * hash(id, k)), w * lerp(0.56, 0.3, u), inward ? 95 + 40 * hash(id, 60 + k) : 150 + 90 * hash(id, 70 + k), inward || short ? 1 : 2, id * 31 + k * 5, red);
    });
  }
  return out;
})();

/* How the wires turn down into the hole, as distance from its middle and depth. The outer line hugs the wall. Wires from far away lie
   deepest and stay outermost, as in a real nerve. OUT and IN are the two limits and every wire runs between them. */
const FAR = 712, RC = 41, run = (a, b, c) => [[FAR, a], ...through(b, 6), c]; // straight, then the curve, then straight again
const OUT = run(7, [[RIM + 120, 7.3], [RIM + 80, 7.8], [RIM + 40, 9.4], [RIM + 16, 12.6], [RIM + 2, 21], [RIM - 6, 36], [RC + 2, 60], [RC, 84], [RC + 1, 116], [RC + 5, 144], [RC + 9, 176], [RC + 10, 210]], [RC + 10, 440]);
const IN = run(0, [[RIM + 120, 0], [RIM + 80, 0], [RIM + 40, 0], [RIM + 15, 0.6], [RIM - 4, 6], [RIM - 20, 20], [15, 46], [3, 72], [0, 116], [0, 144], [0, 176], [0, 210]], [0, 440]);
const dive = (u) => OUT.map((p, i) => P(p, IN[i], u)), pour = (u) => IN.map((p, i) => P(p, P(OUT[i], p, u), smooth(clamp((i - 18) / 18)))); // on the far side the wires stay on the surface until they are over the rim

/* The wires. Each runs from its cell to the hole along a line of flow: a drain at the hole, fed from a seam that starts at the spot of
   sharpest sight and runs away from the hole. Taking the square root of the plane opens that seam, and there the lines are circles. */
const WIRES = (() => {
  const w0 = Math.sqrt(GAP), out = [], wide = range(900, (i) => sub(add(MID, polar(EDGE * 0.985 * Math.sqrt((i + 0.5) / 900), i * 2.39996)), SHARP)).filter((_, i) => (i * 7) % 15 <= 5), middle = range(66, (i) => polar(30 + 105 * Math.sqrt((i + 0.5) / 66), i * 2.39996));
  [...wide, ...middle].forEach((q, i) => {
    const [x, y] = turn(q, -LEAN), r = Math.hypot(x, y); if (r < 30 || Math.hypot(x - GAP, y) < RIM + 26 || Math.abs(y) < 1) return;
    const s = Math.sign(y), wx = Math.sqrt((r + x) / 2), wy = Math.sqrt((r - x) / 2), k = (r - GAP) / (2 * wy), R = Math.hypot(w0, k), a = Math.atan2(wy - k, wx), b = Math.atan2(-k, w0);
    const at = (w) => { const t = lerp(a, b, 1 - (1 - w) ** 1.5), u = R * Math.cos(t), v = k + R * Math.sin(t); return [u * u - v * v - GAP, s * 2 * u * v]; }, pts = range(26, (j) => at(j / 25)).filter((p) => Math.hypot(...p) > RIM + 6), end = Math.hypot(...pts.at(-1)), u = hash(i, 8);
    // inside the rim it goes on along the same curve, seen from above, while it sinks
    const inner = range(41, (j) => at(lerp(0.6, 0.995, j / 40))).filter((p) => Math.hypot(...p) < end + 9), way = (d) => { const j = inner.findIndex((p) => Math.hypot(...p) <= d), p = inner[j < 0 ? inner.length - 1 : j]; return Math.atan2(p[1], p[0]) + LEAN; };
    const flat = pts.map(([p, q]) => put([p + GAP, q])), fall = pour(u).slice(18, 56).filter((p) => p[0] < end - 2).map(([d, z]) => { const h = way(Math.max(d, 4)); return [d * Math.cos(h), d * Math.sin(h), z]; });
    out.push({ pts: flat, box: box(flat), fall: [...flat.slice(-2).map((p) => [...sub(p, HOLE), 0]), ...fall], long: flat.reduce((l, p, j) => (j ? l + dist(p, flat[j - 1]) : 0), 0), speed: 0.8 + 0.4 * hash(i, 5), wait: hash(i, 6), a: way(end), u });
  });
  return out;
})();
const spotOn = ({ pts, long }, u) => { let d = u * long; for (let i = 1; i < pts.length; i++) { const l = dist(pts[i], pts[i - 1]); if (d <= l) return P(pts[i - 1], pts[i], d / l); d -= l; } return pts.at(-1); };

/** The back wall, laid flat. wires 0-1: how far the wires have run toward the hole. beads 0-1: signals on their way. seen: what part is on the page. */
function sheet(g, look, { t, wires, beads, seen, cup = 1 }) {
  const red = look.enamel, base = (k, d) => shade(mix(look.ground, red, k), d);
  g.circle(MID, EDGE, { fill: g.radial(MID, EDGE, [[0, base(0.84, -0.02)], [0.35, base(0.8, -0.08)], [0.62, base(0.66, -0.14)], [0.84, base(0.42, -0.24)], [0.95, base(0.22, -0.4)], [1, base(0.1, -0.5)]], add(MID, [60, -70])) });
    // faint mottling, then the warm glow around the hole and the darker patch of sharpest sight
    if (cup) for (let i = 0; i < 15; i++) { const p = add(MID, polar(EDGE * 0.72 * Math.sqrt((i + 0.5) / 15), i * 2.39996)), r = 80 + 60 * hash(i, 81), c = i % 2 ? shade(red, -0.5) : mix(red, look.light, 0.3); if (meet([p[0] - r, p[1] - r, p[0] + r, p[1] + r], seen)) g.circle(p, r, { fill: g.radial(p, r, [[0, alpha(c, 0.1)], [1, alpha(c, 0)]]) }); }
    g.circle(HOLE, 210, { fill: g.radial(HOLE, 210, [[0, alpha(mix(red, look.light, 0.5), 0.5)], [0.4, alpha(mix(red, look.light, 0.4), 0.22)], [1, alpha(red, 0)]]) });
    if (seen[0] < 0) g.circle(SHARP, 150, { fill: g.radial(SHARP, 150, [[0, alpha(shade(red, -0.72), 0.78)], [0.3, alpha(shade(red, -0.66), 0.5)], [0.7, alpha(shade(red, -0.6), 0.16)], [1, alpha(shade(red, -0.6), 0)]]) });
    if (cup > 0) disc(g, look, cup);
    const dim = 1 - 0.55 * wires, dark = [shade(red, -0.62), shade(red, -0.36)], part = (v) => (v.stem && cup < 1 ? v.pts.slice(17) : v.pts), here = VESSELS.filter((v) => meet(v.box, seen));
    for (const v of here) g.poly(taper(part(v), v.w0, v.w1), { fill: dark[v.red], alpha: 0.84 * dim });
    g.line(here.filter((v) => v.stem).map((v) => part(v).slice(5)), { stroke: mix(red, look.light, 0.42), thick: 1.4, alpha: 0.4 * dim });
    // the edge of the wall falls into shadow, and the vessels with it
    if (Math.max(dist([seen[0], seen[1]], MID), dist([seen[2], seen[1]], MID), dist([seen[0], seen[3]], MID)) > EDGE * 0.72) g.circle(MID, EDGE + 1, { fill: g.radial(MID, EDGE + 1, [[0.66, alpha(look.shadow, 0)], [0.82, alpha(look.shadow, 0.16)], [0.93, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0.8)]]) });
    if (wires <= 0) return;
    const c = mix(look.light, look.ink, 0.45), grown = WIRES.filter((w) => meet(w.box, seen)).map((w) => [w, smooth(clamp((wires * 1.5 - 0.5 * w.wait) * 1.02))]);
    for (const m of [0, 1, 2]) strands(g, grown.filter((_, i) => i % 3 === m).map(([w, u]) => upto(w.pts, u)).filter((p) => p.length > 1), { stroke: c, thick: [1, 1.5, 2.1][m], alpha: [0.5, 0.46, 0.4][m] });
    // they brighten as they crowd in at the rim
    const near = smooth(clamp((wires - 0.72) / 0.28)), band = (lo, hi) => grown.map(([w]) => w.pts.filter((p, i) => dist(w.pts[Math.min(i + 1, w.pts.length - 1)], HOLE) < hi && dist(p, HOLE) >= lo)).filter((p) => p.length > 1);
    if (near > 0) for (const [lo, hi, k] of [[RIM + 62, RIM + 110, 0.16], [RIM + 28, RIM + 68, 0.36], [0, RIM + 34, 0.66]]) g.line(band(lo, hi), { stroke: c, thick: 1.7, alpha: k * near, cap: "butt" });
    for (const [w, u] of grown) if (u > 0) g.circle(w.pts[0], 3 * clamp(u * 8), { fill: c, alpha: 0.85 });
    if (beads > 0) g.line(WIRES.filter((_, i) => i % 3 === 0).map((w) => { const u = ((t * 150 * w.speed) / w.long + w.wait) % 1; return [spotOn(w, Math.max(0, u - 20 / w.long)), spotOn(w, u)]; }), { stroke: look.ink, thick: 3.6, alpha: 0.9 * beads });
}
/** Where the nerve leaves, seen head-on: a pale well. */
function disc(g, look, a) {
  const pale = mix(look.light, look.bone, 0.45), warm = mix(look.enamel, look.light, 0.55), oval = (k, n = 72) => range(n, (i) => { const q = (i / n) * TAU; return add(HOLE, [RIM * 0.95 * k * Math.cos(q), RIM * 1.05 * k * Math.sin(q)]); });
  g.poly(oval(1.1), { fill: shade(look.enamel, -0.3), alpha: 0.55 * a });
  g.poly(oval(1), { fill: g.radial(HOLE, RIM * 1.06, [[0, mix(pale, look.ink, 0.4)], [0.3, pale], [0.46, mix(pale, warm, 0.4)], [0.88, mix(pale, warm, 0.8)], [1, warm]], add(HOLE, [-9, 5])), alpha: a });
}

/** The wall with everything on it. tilt 0-1: tipped back and cut in two at the hole. beam: where a moonbeam lands, from the middle of the hole. lit 0-1. */
export function wall(g, look, { t = 0, wires = 0, tilt = 0, beam = 0, lit = 0, dim = 0 } = {}) {
  const th = rad(63) * smooth(tilt), c = Math.cos(th), z = Math.sin(th), hy = HOLE[1], [x0, y0, x1, y1] = g.env.view, pad = 20, cup = 1 - smooth(clamp(tilt * 5));
  const flat = (fn) => g.with({ at: [0, hy * (1 - c)], scale: [1, c] }, fn), draw = (cup, a = y0, b = y1) => flat(() => sheet(g, look, { t, wires, beads: wires * (1 - clamp(tilt * 3)), cup, seen: [x0, hy + (a - hy) / c, x1, hy + (b - hy) / c] }));
  if (tilt < 0.02) { g.glow(MID, EDGE * 1.32, look.enamel, 0.2); draw(1); falls(g, look, wires, 1, 0, 1); if (dim > 0) g.circle(MID, EDGE + 1, { fill: look.ground, alpha: 0.2 * dim }); return; }
  g.with({ clip: [[x0 - pad, y0 - pad], [x1 + pad, y0 - pad], [x1 + pad, hy], [x0 - pad, hy]] }, () => draw(cup, y0, hy));
  // the far side of the hole, with the wires pouring over its rim
  const rim = range(41, (i) => polar(RIM + 7, Math.PI + (i / 40) * Math.PI)).map(([x, y]) => [HOLE[0] + x, hy + y * c]), deep = (k) => hy + k * z;
  g.poly([[HOLE[0] - RIM - 18, hy], ...rim, [HOLE[0] + RIM + 18, hy], [HOLE[0] + RIM, deep(120)], [HOLE[0] - RIM, deep(120)]], { fill: g.linear([0, hy - RIM * c], [0, deep(90)], [[0, mix(look.brass, look.light, 0.3)], [0.4, shade(look.brass, -0.35)], [1, shade(look.brass, -0.7)]]) });
  falls(g, look, wires, c, z, 0);
  g.with({ at: HOLE, scale: [1, z] }, () => slice(g, look, { t, beam, lit, z, view: [x0 - HOLE[0], (y0 - hy) / z, x1 - HOLE[0], (y1 - hy) / z] }));
  g.line([[Math.max(x0, MID[0] - EDGE), hy], [HOLE[0] - RIM - 10, hy]], { stroke: mix(look.light, look.ink, 0.5), width: 1.2, alpha: 0.7 * tilt }).line([[HOLE[0] + RIM + 10, hy], [Math.min(x1, MID[0] + EDGE), hy]], { stroke: mix(look.light, look.ink, 0.5), width: 1.2, alpha: 0.7 * tilt });
  if (lit > 0) moonbeam(g, look, beam, lit, z, y0);
  // the near half slides out of the way
  const gone = 900 * tilt * tilt * c; if (hy + gone < y1) g.with({ at: [0, gone] }, () => g.with({ clip: [[x0 - pad, hy], [x1 + pad, hy], [x1 + pad, y1 + pad], [x0 - pad, y1 + pad]] }, () => draw(1, hy, y1 - gone)));
}
/** The wires from the rim down. c, z: how much the wall's plane and its depth show from here. all: both halves. */
function falls(g, look, wires, c, z, all) {
  const a = smooth(clamp((wires - 0.72) / 0.28)); if (a <= 0) return;
  const hy = HOLE[1], top = hy - (RIM + 8) * c, gold = mix(look.light, look.ink, 0.45), low = mix(gold, shade(look.brass, -0.45), z), paint = g.linear([0, top], [0, top + 60 + 90 * z], [[0, gold], [0.35, mix(gold, look.brass, 0.35 * z)], [1, low]]);
  const near = WIRES.filter((w) => all || Math.sin(w.a) < 0.02).sort((p, q) => p.u - q.u), n = near.length;
  if (all) return g.line(near.map((w) => w.fall.slice(0, 27).map(([x, y]) => [HOLE[0] + x, hy + y])), { stroke: paint, thick: 1.4, alpha: a * 0.5 });
  // the ones that lie under the others stop where they are out of sight
  near.forEach((w, i) => g.poly(taper(w.fall.slice(0, i < n * 0.4 ? 17 : i < n * 0.7 ? 25 : 60).map(([x, y, d]) => [HOLE[0] + x, hy + y * c + d * z]), (1.7 * c) / Math.hypot(Math.cos(w.a), c * Math.sin(w.a)), 2), { fill: paint, alpha: a * lerp(0.6, 0.94, i / n) }));
}
/** Light from the moon: a soft column that lands on the cells, or falls in the hole. */
function moonbeam(g, look, at, a, z, top) {
  const x = HOLE[0] + at, hit = smooth(clamp((Math.abs(at) - RIM + 6) / 18)), y = HOLE[1] + lerp(58, 74, hit) * z, col = mix(look.ink, look.glass, 0.25);
  g.with({ blend: "screen" }, () => { for (let i = 0; i < 9; i++) { const w = 25 - i * 2.2, k = 0.085; g.poly([[x - w * 1.5, top], [x + w * 1.5, top], [x + w, y], [x - w, y]], { fill: g.linear([0, top], [0, y], [[0, alpha(col, 0.25 * k * a)], [0.5, alpha(col, k * a)], [0.86, alpha(col, k * a * lerp(0.8, 0.9, hit))], [1, alpha(col, 0)]]) }); } });
}

/** A resting cell with the shape and colors of the part `cone`, built once and stamped many times. */
const BODY = [0, 1].map((rod) => { const q = through([[0, 8.5], [3, 9.5], [8, 8], [15, 3], [24, 2.3], [40, 2.3], [50, 6], [58, 9.6], [67, 10.4], [76, 8.4], [84, 5.4], [92, rod ? 5 : 7.6], [102, rod ? 5.4 : 9], [112, rod ? 5 : 7.8], [119, 4]], 3); return [...q, ...[...q].reverse().map(([x, y]) => [x, -y])]; });
const TIP = [[[124, 7], [128, 7.5], [143, 4.6], [147, 3.4], [150, 0.6]], [[124, 4.6], [126, 5], [160, 5], [163, 4.3], [166, 0.8]]].map((q) => [...q, ...[...q].reverse().map(([x, y]) => [x, -y])]);
function stamps(g, look) {
  const round = (c) => g.linear([0, 10], [0, -10], [[0, shade(c, -0.18)], [0.3, shade(c, 0.12)], [0.55, c], [1, shade(c, -0.55)]]), kit = {};
  for (const kind of ["rod", "L", "M"]) { const c = coneColor(look, kind), rod = +(kind === "rod"); kit[kind] = [BODY[rod], round(mix(mix(look.bone, look.glass, 0.4), c, 0.16)), TIP[rod], round(mix(c, look.bone, rod ? 0 : 0.46)), mix(look.iron, c, 0.25), rod]; }
  return (at, len, kind) => { const [body, skin, tip, pig, core, rod] = kit[kind]; g.with({ at, rot: Math.PI / 2, scale: len / 150 }, () => { g.poly(body, { fill: skin, stroke: look.edge, width: 1 }).ellipse([66, 0], 8, 6.6, { fill: core, stroke: look.edge, width: 0.8 }).poly([[118, 2], [125, 2], [125, -2], [118, -2]], { fill: core }).poly(tip, { fill: pig, stroke: look.edge, width: 1 }); g.line(range(rod ? 9 : 5, (i) => { const x = 129 + i * 3.6, w = rod ? 5 : 7.4 - (x - 126) * 0.2; return [[x, -w], [x, w]]; }), { stroke: look.edge, width: 0.7, alpha: 0.5, cap: "butt" }); }); };
}

/** The cut face, in distance from the hole and depth. Light comes from above and is caught at the lower end of the cells. */
function slice(g, look, { t, beam, lit, z, view: [vx0, , vx1, vy1] }) {
  const flesh = mix(look.ground, look.enamel, 0.24), gold = mix(look.light, look.ink, 0.35), X = Math.max(-vx0, vx1) + 30, hot = (x) => lit * smooth(clamp((24 - Math.abs(x - beam)) / 9)), stamp = stamps(g, look), end = (m) => EDGE + m * (MID[0] - HOLE[0]), on = (m) => ([x, d]) => [m * Math.min(x, end(m)), d];
  for (const m of [-1, 1]) {
    const lim = Math.min(end(m) - 4, m < 0 ? -vx0 + 20 : vx1 + 20); if (lim < RC) continue; const W = Math.min(X + 60, end(m)), sq = (a, b, o) => g.rect(Math.min(m * (RC - 3), m * W), a, W + 3 - RC, b - a, o);
    // flesh, a layer of blood, the white of the eye
    g.poly([[m * W, 7], ...OUT.filter((p) => p[1] <= 81 && p[0] < W).map(([x, d]) => [m * x, d]), [m * W, 81]], { fill: g.linear([0, 8], [0, 80], [[0, mix(flesh, look.enamel, 0.22)], [0.4, flesh], [1, shade(flesh, -0.3)]]) });
    sq(97, 126, { fill: g.linear([0, 97], [0, 126], [[0, shade(look.bone, -0.14)], [0.4, look.bone], [1, shade(look.bone, -0.32)]]) });
    g.line(range(9, (i) => range(Math.ceil((Math.min(X, W) - 20) / 16) + 1, (j) => [m * Math.min(W, RC + j * 16), 99.5 + i * 3 + 1.1 * Math.sin(j * 0.9 + i * 2.1)])), { stroke: shade(look.bone, -0.42), width: 0.8, alpha: 0.5 });
    sq(80, 97.5, { fill: g.linear([0, 80], [0, 97], [[0, shade(look.enamel, -0.42)], [0.5, shade(look.enamel, -0.26)], [1, shade(look.enamel, -0.5)]]) });
    for (let i = 0; i < X / 15; i++) { const p = [m * (RC + 14 + i * 15 + 4 * hash(i, 3 + m)), 88.6 + 2 * hash(i, 9)], r = 3.6 + 2.6 * hash(i, 5); if (Math.abs(p[0]) < lim) g.ellipse(p, r * 1.35, r, { fill: shade(look.enamel, i % 3 ? -0.62 : -0.1), stroke: shade(look.enamel, 0.16), width: 0.9 }); }
    // the dark layer: small cells full of pigment
    for (let i = 0; i < (X - 30) / 6.4; i++) { const x = m * (RC + 1 + i * 6.4); if (Math.abs(x) < lim) g.rect(x - 3, 73, 6, 7.4, { r: 1.6, fill: shade(mix(look.brass, look.ground, 0.72), -0.1), stroke: look.edge, width: 0.8 }); }
    // the cells that catch light, and the small ones that pass the news up to the wires
    for (let i = 0; i < (X - RIM) / 6.3; i++) {
      const x = m * (RIM + 6 + i * 6.3), k = i % 5 === 2 ? (hash(i, 31 + m) < 0.62 ? "L" : "M") : "rod", f = hot(x); if (Math.abs(x) > lim) continue;
      g.ellipse([x + 1.5, 23.4 + 2 * hash(i, 7)], 1.7, 3, { fill: mix(mix(look.bone, look.enamel, 0.45), look.light, f), alpha: 0.75 });
      const at = [x, 28 + 1.6 * hash(i, 4)], len = k === "rod" ? 41 : 44; f > 0.02 ? cone(g, look, { at, rot: Math.PI / 2, len, kind: k, fire: 0.9 * f, tired: 0.46 * (1 - f) }) : stamp(at, len, k);
    }
  }
  // the wires in the cut, and the nerve they make, in a sleeve that grows out of the white of the eye
  const sleeve = [...cubic([RC + 84, 125.7], [RC + 44, 125.7], [RC + 23, 134], [RC + 23, 178], 18), [RC + 23, 440]], below = OUT.filter((p) => p[1] > 124.9);
  for (const m of [-1, 1]) { const shape = [...sleeve, ...[...below].reverse()].map(([x, d]) => [m * x, d]); g.poly(shape, { fill: g.linear([0, 124], [0, 172], [[0, shade(look.bone, -0.32)], [1, shade(look.bone, -0.04)]]) }); for (const [pts, off, w, k] of [...range(6, (i) => [below, 0.5, 17 - i * 2.8, 0.11]), ...(m > 0 ? range(5, (i) => [sleeve, -6.5 + i * 1.2, 13 - i * 2.4, 0.075]) : [])]) g.line(pts.map(([x, d]) => [m * (x + off), d]), { stroke: g.linear([0, 128], [0, 166], [[0, alpha(look.edge, 0)], [1, alpha(look.edge, k)]]), thick: w, cap: "butt" }); g.line(sleeve.map(([x, d]) => [m * x, d]), { stroke: look.edge, width: 1.2 }); }
  const tone = g.linear([0, 0], [0, 170], [[0, mix(look.light, look.bone, 0.35)], [0.12, mix(look.brass, look.light, 0.5)], [0.4, shade(mix(look.brass, look.light, 0.1), -0.1)], [1, shade(look.brass, -0.2)]]);
  for (const m of [-1, 1]) g.poly([...OUT, ...[...IN].reverse()].map(on(m)), { fill: tone });
  const N = 27, all = []; for (const m of [-1, 1]) for (let k = 0; k < N; k++) {
    const u = (k + 0.5) / N, path = dive(u), start = k < 8 ? Infinity : RIM + 22 + (N - 1 - k) * 11.5, d0 = lerp(7.8, 0.2, u);
    const pts = (start === Infinity ? path : [...cubic([start, 15], [start, d0 + 3], [start - 3, d0], [start - 10, d0], 6), ...path.filter((p) => p[0] < start - 10)]).map(on(m));
    all.push({ pts, m, start });
    if (start < Infinity && Math.abs(m * start) < (m < 0 ? -vx0 : vx1) + 10) { const f = hot(m * start), p = [m * start, 16.6]; if (f > 0) g.glow(p, 12, look.light, 0.6 * f); g.circle(p, 3.3, { fill: mix(mix(look.brass, look.light, 0.5), look.ink, 0.6 * f), stroke: look.edge, width: 0.9 }); }
  }
  g.line(all.map((w) => w.pts), { stroke: g.linear([0, 0], [0, 170], [[0, gold], [0.3, mix(look.brass, look.light, 0.72)], [1, mix(look.brass, look.light, 0.5)]]), thick: 0.72 });
  const fade = g.linear([0, 10], [0, 78], [[0, alpha(shade(look.brass, -0.3), 0.6)], [1, alpha(shade(look.brass, -0.3), 0)]]);
  g.line([-1, 1].flatMap((m) => [0.16, 0.38, 0.6, 0.8].map((u) => dive(u).slice(0, 34).map(on(m)))), { stroke: fade, width: 1 }).line([-1, 1].map((m) => OUT.map(on(m))), { stroke: look.edge, width: 1.4 });
  // both ends of the cut fall into shadow, as the wall does
  for (const m of [-1, 1]) if ((m < 0 ? -vx0 : vx1) > end(m) - 200) g.rect(Math.min(m * (end(m) - 200), m * (end(m) + 1)), -1, 201, 128, { fill: g.linear([m * (end(m) - 200), 0], [m * end(m), 0], [[0, alpha(look.shadow, 0)], [0.6, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0.85)]]) });
  // news from the lit cells runs along their wires and out
  for (const w of all) { const f = hot(w.m * w.start); if (!(f > 0.02)) continue; const long = w.pts.reduce((l, p, j) => (j ? l + dist(p, w.pts[j - 1]) : 0), 0); for (let j = 0; j < 9; j++) { const u = ((t * 70) / long + j / 9 + hash(w.start, 3)) % 1, p = spotOn({ pts: w.pts, long }, u); if (p[1] < vy1 + 8) g.glow(p, 7, look.light, 0.8 * f).circle(p, 1.9, { fill: look.ink, alpha: f }); } }
}

/* Outside the eye: a star to look at, a moon to lose, and the sea under them. The moon is a little lower than the star, as the hole asks. */
export const MOON = [150, 30], SEA = 112, BALL = 27;
export function star(g, look, at, { k = 1, a = 1 } = {}) {
  g.with({ at, scale: k, alpha: a }, () => g.glow([0, 0], 40, look.light, 0.5).poly([[0, -22], [2.6, -2.6], [15, 0], [2.6, 2.6], [0, 22], [-2.6, 2.6], [-15, 0], [-2.6, -2.6]], { fill: mix(look.light, look.ink, 0.6) }).circle([0, 0], 4.4, { fill: look.ink }));
}
/** The Moon with its real seas, roughly placed. gone 0-1: how much of it has slid into the hole, whose edge comes from the far side. */
export function moon(g, look, at, r = BALL, a = 1, gone = 0) {
  if (gone >= 1) return; const dark = mix(look.iron, look.bone, 0.42), edge = lerp(30, -28, gone), left = range(25, (i) => polar(70, Math.PI / 2 + (i / 24) * Math.PI, [edge + 70, 0]));
  g.with({ at, scale: r / 27, alpha: a }, () => g.with({ clip: gone > 0 ? [[-80, 70], ...left, [-80, -70]] : undefined }, () => {
    g.glow([0, 0], 44, look.bone, 0.34 * (1 - gone)).circle([0, 0], 27, { fill: g.radial([0, 0], 27, [[0, mix(look.ink, look.light, 0.12)], [0.75, look.bone], [1, shade(look.bone, -0.16)]], [-7, -8]) });
    g.with({ clip: range(48, (i) => polar(26.6, (i / 48) * TAU)) }, () => {
      g.poly([[-8, -11, 7.6, 6.4, 0], [4.4, -9.6, 4.6, 4, 0.2], [10, -3.4, 5.6, 4.4, 0.5], [17.4, -9.6, 2.7, 2.1, 0.5], [15.6, 2.6, 3, 4.4, 0.3], [11, 4.6, 2.5, 2.7, 0], [-17.6, -2, 5.4, 11, 0.12], [-9.6, 6, 6.6, 4, 0.3], [-14.6, 11, 2.7, 2.7, 0], [-4, 9.6, 4.6, 3, 0.2]].map(([x, y, p, q, w], j) => range(26, (i) => { const a = (i / 26) * TAU, k = 1 + 0.09 * Math.sin(3 * a + j) + 0.05 * Math.sin(5 * a + 2 * j); return add([x, y], turn([p * k * Math.cos(a), q * k * Math.sin(a)], w)); })), { fill: dark, alpha: 0.42 });
      g.circle([-3, 19], 1.5, { fill: look.ink, alpha: 0.9 }).line(range(9, (i) => [polar(2.4, i * 0.7 + 0.2, [-3, 19]), polar(6 + 5 * hash(i, 4), i * 0.7 + 0.2, [-3, 19])]), { stroke: look.ink, width: 0.7, alpha: 0.4 });
    });
  }));
}
/** Where the horizon is. sea 0-1: how far the water has come up. */
const horizon = (sea, y1) => lerp(y1 + 60, SEA, smooth(sea));
/** The sky. lines 0-1: stripes drawn across it. fill 0-1: how much of the gap the brain has filled in. */
export function sky(g, look, { sea = 0, lines = 0, fill = 0 }, [x0, y0, x1, y1]) {
  const H = horizon(sea, y1); if (sea > 0) g.rect(x0 - 9, H - 120, x1 - x0 + 18, 121, { fill: g.linear([0, H - 120], [0, H], [[0, alpha(look.glass, 0)], [1, alpha(look.glass, 0.16)]]), alpha: 1 - lines });
  if (lines <= 0) return;
  const c = mix(look.glass, look.ground, 0.32), all = []; for (let y = 10 + 20 * Math.floor((y0 - 20) / 20); y < SEA - 10; y += 20) { const u = smooth(clamp(lines * 1.7 - 0.7 * hash(Math.round(y), 3))); if (u > 0) all.push([[lerp(x1 + 20, x0 - 20, u), y], [x1 + 20, y]]); }
  g.line(all, { stroke: c, thick: 6.4, cap: "butt" }).circle(MOON, BALL + 4, { fill: look.ground, alpha: smooth(clamp(lines * 3 - 2)) });
  if (fill <= 0) return;
  g.line([10, 30, 50].flatMap((y) => { const h = Math.sqrt(Math.max(0, (BALL + 4) ** 2 - (y - MOON[1]) ** 2)) + 0.5, u = smooth(clamp(fill * 1.9 - 0.9)) * h; return [[[MOON[0] - h, y], [MOON[0] - h + u, y]], [[MOON[0] + h, y], [MOON[0] + h - u, y]]]; }), { stroke: look.enamel, thick: 6.4, cap: "butt" });
  g.circle(MOON, BALL + 4, { stroke: look.ink, width: 1.4, dash: [4, 5], alpha: 0.8 * clamp(fill * 2 - 0.4) });
}
/** The sea, with the light of the moon and the star on it. */
export function water(g, look, { sea = 0, t, view: [x0, , x1, y1] }) {
  const H = horizon(sea, y1), wet = mix(look.ground, look.glass, 0.2); if (sea <= 0 || H > y1) return;
  g.rect(x0 - 9, H, x1 - x0 + 18, y1 - H + 9, { fill: g.linear([0, H], [0, H + 230], [[0, wet], [0.2, mix(look.ground, look.glass, 0.1)], [1, shade(look.ground, -0.3)]]) });
  g.line([[x0 - 9, H], [x1 + 9, H]], { stroke: mix(look.glass, look.ground, 0.3), width: 1.2 });
  // long low swells, wider apart as they come nearer
  const rows = range(60, (i) => 3 + 2 * i ** 1.42).filter((d) => H + d < y1 + 6), sets = [[], [], []];
  rows.forEach((d, i) => { for (let j = 0; j < 7; j++) { const w = 30 + d * 1.5 * (0.5 + hash(i, j + 20)), x = -760 + ((hash(i, j) * 1500 + t * (3 + d * 0.03) * (i % 2 ? 1 : -1) + 3000) % 1500); if (x + w > x0 && x - w < x1) sets[(i + j) % 3].push(range(9, (k) => [x + w * (k / 4 - 1), H + d + (0.4 + d * 0.012) * Math.sin(k * 1.1 + i)])); } });
  sets.forEach((l, k) => l.length && g.line(l, { stroke: mix(look.glass, look.ground, 0.4), width: 1, alpha: [0.16, 0.24, 0.32][k] }));
  // the moon's road, and a thin one under the star
  for (const [x, k] of [[MOON[0], 1], [SHARP[0], 0.25]]) g.with({ blend: "screen" }, () => rows.forEach((d, i) => { for (let j = 0; j < 4; j++) { const wide = (7 + d * 0.3) * k ** 0.5, off = (hash(i, j + 40) * 2 - 1) * wide, f = clamp(0.62 + 0.6 * Math.sin(t * (0.9 + 1.3 * hash(i, j + 60)) + 6.3 * hash(i, j + 50))) * k * (1 - 0.55 * Math.abs(off / wide)), l = (3 + d * 0.13) * (0.5 + hash(i, j + 70)); if (f > 0.02) g.line([[x + off - l, H + d + j * 0.4], [x + off + l, H + d + j * 0.4]], { stroke: mix(look.bone, look.light, 0.4), thick: 0.9 + d * 0.018, alpha: 0.85 * f * clamp(1.25 - d / 420) }); } }));
}

/* Both eyes from above, looking at the star. Each ray is traced, and the hole of each eye sits toward the nose. */
const APART = 190, BACK = 486, BIG = 1.25;
const eyes = (m) => { const at = [SHARP[0] + m * APART, BACK]; return eyeAt({ at, dir: Math.atan2(SHARP[1] - at[1], SHARP[0] - at[0]), k: BIG, sees: dist(at, SHARP) - 132 * BIG, pupil: 5, nerve: -m }); };
/** How far from the middle of the hole a light lands, as an angle around the ball. */
const miss = (E, p) => { const q = turn(sub(p, E.at), -E.dir); return ((Math.atan2(q[1], q[0]) - E.discAngle + 3 * Math.PI) % TAU) - Math.PI; };
/** Where the moon must be, sideways from the star, for its light to fall in the middle of the right eye's hole. Found by tracing. */
export const LOST = (() => { const E = eyes(1); let lo = 60, hi = 240; for (let i = 0; i < 24; i++) { const x = (lo + hi) / 2, off = miss(E, E.look([SHARP[0] + x, MOON[1]], 1)[0].at(-1)); if (off > 0) hi = x; else lo = x; } return (lo + hi) / 2; })();
/** Which eyes have lost the moon when it hangs mx to the side of the star: [left, right]. */
export const losing = (mx) => [-1, 1].map((m) => { const E = eyes(m); return Math.abs(miss(E, E.look([SHARP[0] + mx, MOON[1]], 1)[0].at(-1))) < rad(5.1); });
export function pair(g, look, { mx, up, arrive = 1 }) {
  const S = SHARP, M = [S[0] + mx, MOON[1]], dy = (1 - smooth(up)) * 820, pale = mix(look.ink, look.glass, 0.35), U = 10 * BIG;
  g.with({ at: [0, dy] }, () => {
    // the head, seen from above, with the nose between the eyes
    const face = through([[-520, 1200], [-476, 730], [-404, 488], [-296, 372], [-170, 340], [-78, 336], [-50, 270], [0, 222], [50, 270], [78, 336], [170, 340], [296, 372], [404, 488], [476, 730], [520, 1200]], 10).map(([x, y]) => [S[0] + x, y]);
    g.poly(face, { fill: g.linear([0, 260], [0, 860], [[0, mix(look.ground, look.glass, 0.2)], [1, look.deep]]), stroke: mix(look.ground, look.glass, 0.42), width: 1.3 });
    const sides = [-1, 1].map((m) => { const E = eyes(m), rays = E.look(M, 9), p = rays[4].at(-1); return { E, rays, p, lost: smooth(clamp((rad(5.9) - Math.abs(miss(E, p))) / rad(1.6))) }; });
    // each nerve runs on toward the brain, bending to the middle where the two meet
    const nerve = (E, m) => {
      const a = E.mm(-12 * Math.cos(rad(23.5)) - 8.2, E.side * (12 * Math.sin(rad(23.5)) + 2.12)), d = unit(sub(E.mm(-4.4, 0.9 * E.side), E.mm(0, 0))), way = cubic(add(a, d, -4), add(a, d, 130), [S[0] + m * 176, a[1] + 330], [S[0] + m * 14, a[1] + 640], 30);
      const side = (w) => way.map((p, j) => add(p, perp(unit(sub(way[Math.min(30, j + 1)], way[Math.max(0, j - 1)]))), w)), band = (w, fill, line) => g.poly([...side(w), ...side(-w).reverse()], { fill }).line([side(w), side(-w)], line);
      band(2.4 * U, look.bone, { stroke: look.edge, width: 1.2 }); band(1.85 * U, mix(look.bone, look.light, 0.45), { stroke: shade(look.bone, -0.42), width: 0.9, alpha: 0.8 }); g.line([-0.72, -0.36, 0, 0.36, 0.72].map((w) => side(1.85 * U * w)), { stroke: shade(look.bone, -0.42), width: 0.9, alpha: 0.8 });
    };
    for (const { E, rays, p, lost } of sides) {
      eye(g, look, E, { part: "back" });
      if (arrive > 0 && dy < 1) {
        const reach = arrive >= 1 ? Infinity : arrive * 900; light(g, look, E.look(S, 9), { reach, lines: 0.4, halo: 26, strength: 0.8 }); light(g, look, rays, { reach, color: pale, lines: 0.5, halo: 26, strength: 0.8 - 0.5 * lost });
        const seen = smooth(clamp(arrive * 4 - 3)); g.glow(E.fovea, 26, look.light, 0.8 * seen).circle(E.fovea, 4, { fill: look.ink, alpha: seen }); g.glow(p, 30, look.ink, 0.9 * seen * (1 - lost)).circle(p, 7, { fill: look.ink, alpha: seen * (1 - lost) });
      }
      eye(g, look, E, { part: "front" }); nerve(E, E.at[0] < S[0] ? -1 : 1);
    }
  });
}
