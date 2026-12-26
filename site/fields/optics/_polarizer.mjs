// A pond with koi in it, seen from the bank, and the round filter you hold up to it.
import { TAU, add, arc, clamp, hash, lerp, polar, rad, range, ring, smooth, spread, through, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

export const R = 122, INNER = 106, DIM = 0.16; // the filter's brass ring
const FISH = [ // where each koi swims, which way it points (degrees), how long it is, its coat
  { at: [64, -66], dir: 158, len: 178, coat: 0 }, { at: [150, 38], dir: 205, len: 158, coat: 1 }, { at: [-6, 30], dir: 28, len: 128, coat: 2 },
  { at: [-164, -126], dir: 8, len: 162, coat: 3 }, { at: [-316, 34], dir: -22, len: 146, coat: 0 }, { at: [330, -150], dir: 192, len: 166, coat: 2 }, { at: [372, 50], dir: 150, len: 150, coat: 3 },
  { at: [-60, -226], dir: 10, len: 160, coat: 1, wide: true }, { at: [120, -330], dir: 170, len: 168, coat: 3 }, { at: [-110, -420], dir: 24, len: 158, coat: 0 }, { at: [-460, -190], dir: 40, len: 160, coat: 1 },
  { at: [-46, 176], dir: 196, len: 150, coat: 3, low: true }, { at: [120, 214], dir: 160, len: 140, coat: 0, low: true },
];
const PADS = [[-108, -30, 44, 20], [-150, 34, 30, 200], [236, -44, 40, 110], [262, 34, 26, 300], [-268, -196, 46, 60], [204, -232, 44, 150], [-436, 66, 38, 10], [440, -60, 44, 240], [-20, -330, 38, 80], [-150, -520, 46, 320], [460, 120, 34, 20], [150, 128, 36, 200, true], [-112, 236, 40, 330, true]];
const TURTLE = [-286, -80], NEAR = [-70, -204]; // where the turtle rests, on a wide page and on a phone
const LIE = 0.8; // the pond is seen at a slant, so things lying flat look a little shorter

/** One koi from above. The spine bends as it swims, and everything else hangs on the spine. */
function koi(g, look, { at, dir, len, coat }, i, t) {
  const drift = 9 * Math.sin(t * 0.35 + i * 1.7), a0 = rad(dir) + 0.05 * Math.sin(t * 0.4 + i), bend = 0.5 * spread(i, 9), N = 22, spine = [[0, 0]], way = [];
  for (let k = 0; k <= N; k++) { const q = k / N, a = a0 + Math.PI + bend * (q - 0.4) + (0.08 + 0.5 * q * q) * Math.sin(TAU * q * 0.9 - t * 2.1 + i * 2); way.push(a); if (k < N) spine.push(polar(len / N, a, spine[k])); }
  const m = spine[9], o = polar(drift, a0, at), put = ([x, y]) => [o[0] + x - m[0], o[1] + (y - m[1]) * LIE];
  const w = (q) => len * 0.118 * Math.min(1, Math.sqrt(q / 0.1) * 0.86 + q * 0.4) * (1 - 0.86 * smooth((q - 0.34) / 0.52)), P = (q, side = 0) => { const k = clamp(q * N, 0, N), j = Math.min(N - 1, Math.floor(k)), f = k - j, c = [lerp(spine[j][0], spine[j + 1][0], f), lerp(spine[j][1], spine[j + 1][1], f)]; return put(polar(side, way[j] - Math.PI / 2, c)); };
  const body = [...range(23, (k) => P((k / 22) * 0.88, w((k / 22) * 0.88))), ...range(23, (k) => P((1 - k / 22) * 0.88, -w((1 - k / 22) * 0.88)))];
  const pen = { stroke: look.edge, width: 1.1 }, base = [look.bone, look.brass, look.enamel, look.bone][coat], fin = mix(base, look.deep, 0.35), F = (l) => through(l.map(([q, s]) => P(q, s * len)), 6, true);
  g.with({ at: [10, 20], alpha: 0.4 }, () => g.poly(body, { fill: look.shadow }));
  // tail and side fins, thin enough to see the water through
  const tail = [[0.84, 0.012], [0.93, 0.075], [1.0, 0.1], [0.955, 0.02], [0.96, 0], [0.955, -0.02], [1.0, -0.1], [0.93, -0.075], [0.84, -0.012]].map(([q, s]) => { const e = Math.max(0, q - 0.98) * len; return add(P(Math.min(q, 1), s * len), [Math.cos(way[N]) * e * 3, Math.sin(way[N]) * e * 3 * LIE]); });
  g.poly(through(tail, 4, true), { fill: fin, alpha: 0.86, ...pen });
  const flap = 0.02 * Math.sin(t * 1.6 + i);
  for (const s of [-1, 1]) { g.poly(F([[0.24, s * 0.085], [0.31, s * (0.19 + flap)], [0.42, s * (0.2 + flap)], [0.36, s * 0.09]]), { fill: fin, alpha: 0.82, ...pen }).poly(F([[0.56, s * 0.05], [0.62, s * 0.105], [0.69, s * 0.1], [0.64, s * 0.04]]), { fill: fin, alpha: 0.82, ...pen }); }
  g.poly(body, { fill: base });
  g.with({ clip: body }, () => {
    const blot = (q, s, rq, rs, c, seed) => g.poly(through(range(9, (k) => { const a = (k / 9) * TAU, r = 1 + 0.26 * spread(k, seed); return P(clamp(q + rq * r * Math.cos(a), 0, 0.9), (s + rs * r * Math.sin(a)) * len); }), 5, true), { fill: c });
    const red = coat === 1 ? shade(look.enamel, -0.05) : look.enamel, ink = mix(look.edge, look.iron, 0.12);
    if (coat === 0) { blot(0.12, 0.01, 0.075, 0.075, red, 3 + i); blot(0.4, -0.03, 0.13, 0.12, red, 5 + i); blot(0.7, 0.01, 0.07, 0.06, red, 8 + i); }
    if (coat === 1) { blot(0.3, 0.06, 0.12, 0.06, red, 4 + i); blot(0.56, -0.04, 0.1, 0.06, red, 6 + i); }
    if (coat === 2) { blot(0.2, -0.05, 0.05, 0.03, mix(look.enamel, look.bone, 0.5), 4 + i); }
    if (coat === 3) { blot(0.26, 0.03, 0.12, 0.1, red, 3 + i); blot(0.62, -0.02, 0.1, 0.08, red, 7 + i); blot(0.1, 0.05, 0.05, 0.03, ink, 2 + i); blot(0.44, -0.06, 0.07, 0.05, ink, 9 + i); blot(0.5, 0.07, 0.05, 0.03, ink, 12 + i); blot(0.78, 0.02, 0.05, 0.03, ink, 13 + i); }
    // rows of scales, and the shaded side
    g.line(range(13, (k) => range(9, (j) => { const q = 0.24 + k * 0.045, v = -1 + j / 4; return P(q + 0.014 * (1 - v * v), v * w(q)); })), { stroke: look.edge, width: 0.8, alpha: 0.2 });
    g.poly([...range(23, (k) => P((k / 22) * 0.88, 0.35 * w((k / 22) * 0.88) * (Math.sin(way[8]) > 0 ? -1 : 1) * -1)), ...range(23, (k) => P((1 - k / 22) * 0.88, 1.2 * w((1 - k / 22) * 0.88) * (Math.cos(way[8]) > 0 ? 1 : -1)))], { fill: look.edge, alpha: 0.13 });
  });
  g.poly(body, pen).poly(F([[0.33, 0], [0.42, 0.018], [0.6, 0.008], [0.6, -0.008], [0.42, -0.012]]), { fill: fin, ...pen, width: 0.9 });
  for (const s of [-1, 1]) g.circle(P(0.075, s * w(0.075) * 0.82), len * 0.012, { fill: look.edge }).line([P(0.012, s * 0.016 * len), P(-0.0, s * 0.05 * len)], { stroke: fin, width: 1.2 });
}

function turtle(g, look, t, tall) {
  const [x, y] = tall ? NEAR : TURTLE, paddle = 0.16 * Math.sin(t * 1.4), shell = mix(look.iron, look.brass, 0.42), skin = mix(look.glass, look.iron, 0.55), pen = { stroke: look.edge, width: 1.1 };
  g.with({ at: [x + 8, y + 16], alpha: 0.4 }, () => g.ellipse([0, 0], 40, 30, { fill: look.shadow }));
  g.with({ at: [x, y], rot: -0.42 }, () => {
    for (const [px, py, a, l] of [[24, -22, -0.9 + paddle, 27], [24, 22, 0.9 - paddle, 27], [-26, -17, -2.5 - paddle, 19], [-26, 17, 2.5 + paddle, 19]]) g.with({ at: [px, py], rot: a }, () => g.poly(through([[-6, -6], [l * 0.6, -8], [l, 1], [l * 0.55, 7], [-6, 6]], 6, true), { fill: skin, ...pen }).line([[2, -3], [l * 0.7, -1]], { stroke: look.light, width: 1.1, alpha: 0.6 }));
    g.poly(through([[34, -8], [50, -9], [57, 0], [50, 9], [34, 8]], 6, true), { fill: skin, ...pen }).line([[[40, -5], [53, -4]], [[40, 5], [53, 4]]], { stroke: look.enamel, width: 2 }).circle([51, -6], 1.7, { fill: look.edge }).circle([51, 6], 1.7, { fill: look.edge });
    g.ellipse([0, 0], 39, 31, { fill: g.radial([0, 0], 40, [[0, shade(shell, 0.14)], [0.7, shell], [1, shade(shell, -0.3)]], [-10, -12]), ...pen, width: 1.3 });
    const hex = [-20, 0, 20].map((c) => [[c - 10, -6], [c - 5, -13], [c + 5, -13], [c + 10, -6], [c + 10, 6], [c + 5, 13], [c - 5, 13], [c - 10, 6]]);
    g.line(hex.map((h) => [...h, h[0]]), { stroke: look.edge, width: 1.1, alpha: 0.8 }).line(range(12, (k) => { const a = (k / 12) * TAU + 0.26; return [[Math.cos(a) * (Math.abs(Math.cos(a)) > 0.6 ? 30 : 22), Math.sin(a) * 15], [Math.cos(a) * 38, Math.sin(a) * 30]]; }), { stroke: look.edge, width: 0.9, alpha: 0.7 });
  });
}

// A phone shows more of the pond toward the reader, so there the bank's shadow starts lower: low is how much.
const LOW = 150;
/** Everything under the surface. */
function below(g, look, t, tall) {
  const X = 1100, low = tall ? LOW : 0;
  g.rect(-X, -760, 2 * X, 1100 + low, { fill: g.linear([0, -500], [0, 260 + low], [[0, mix(look.deep, look.iron, 0.34)], [0.6, mix(look.deep, look.iron, 0.16)], [1, look.ground]]) });
  for (let i = 0; i < 90; i++) { const x = lerp(-620, 620, hash(i, 21)), y = lerp(-600, 200 + low, hash(i, 22)), r = 7 + 19 * hash(i, 23), c = mix(look.deep, [look.iron, look.bone, look.brass][i % 3], 0.13 + 0.12 * hash(i, 24)); g.ellipse([x, y], r, r * 0.66, { fill: c, stroke: look.edge, width: 0.7, alpha: 0.75 * clamp((230 + low - y) / 160) }, spread(i, 25) * 0.4); }
  turtle(g, look, t, tall); FISH.forEach((f, i) => (f.low && !tall) || ((f.wide || Math.abs(f.at[0]) > 300) && tall) || koi(g, look, f, i, t));
  g.rect(-X, 60 + low, 2 * X, 280, { fill: g.linear([0, 60 + low], [0, 230 + low], [[0, alpha(look.ground, 0)], [1, look.ground]]) });
}

const STREAKS = range(230, (i) => ({ x: spread(i, 31) * 680, y: hash(i, 32) ** 0.8, w: 26 + 96 * hash(i, 33) ** 2, s: hash(i, 34), h: 0.6 + hash(i, 35) }));
/** The shine of the sky on the water. k: how much of it reaches you. */
function glare(g, look, t, k, tall) {
  if (k < 0.004) return;
  const sky = mix(look.glass, look.ink, 0.62), X = 1100, low = tall ? LOW : 0;
  g.rect(-X, -760, 2 * X, 1100 + low, { fill: g.linear([0, -420], [0, 176 + low], [[0, alpha(sky, 0.84 * k)], [0.55, alpha(sky, 0.66 * k)], [0.8, alpha(sky, 0.36 * k)], [1, alpha(sky, 0)]]) });
  for (const side of [0, 1]) g.poly(STREAKS.filter((_, i) => (i % 5 === 0) === (side === 1)).map((q) => { const x = q.x + 12 * Math.sin(t * 0.5 + q.s * 9), y0 = lerp(-620, 168 + low, q.y), y = y0 + 2.4 * Math.sin(t * 0.8 + q.s * 20), h = (2.4 + 3.4 * q.h) * lerp(0.7, 1.35, clamp((y0 + 500) / 660)), w = q.w * (0.86 + 0.14 * Math.sin(t * 0.9 + q.s * 30)); return [...range(9, (j) => [x - w + (j / 4) * w, y - h * Math.sin((j / 8) * Math.PI) + 1.6 * wobble(j * 0.8 + q.s * 40, 3)]), ...range(9, (j) => [x + w - (j / 4) * w, y + h * 0.8 * Math.sin((j / 8) * Math.PI) + 1.6 * wobble((8 - j) * 0.8 + q.s * 40, 3)])]; }), { fill: ((c, a) => g.linear([0, 40 + low], [0, 165 + low], [[0, alpha(c, a * k)], [1, alpha(c, 0)]]))(side ? mix(look.deep, look.iron, 0.4) : mix(look.ink, look.bone, 0.2), side ? 0.3 : 0.62) });
}

/** Lily pads and one flower, on top of the water. Their wax shines with sky light too, so k matters here as well. dim: how much darker the leaves look. */
function pads(g, look, t, k, tall, dim = 0) {
  for (const [i, [x, y, r, a, low]] of PADS.entries()) if (!low || tall) g.with({ at: [x + 2 * Math.sin(t * 0.4 + i), y], scale: [1, LIE * 0.92] }, () => {
    const b = rad(a) + 0.04 * Math.sin(t * 0.3 + i), leaf = [[0, 0], ...arc([0, 0], r, b + 0.2, b + TAU - 0.2, 44)], green = mix(look.iron, look.glass, 0.18 + 0.2 * hash(i, 41));
    g.with({ at: [6, 10], alpha: 0.35 }, () => g.poly(leaf, { fill: look.shadow }));
    g.poly(leaf, { fill: g.radial([0, 0], r, [[0, shade(green, 0.12)], [0.75, green], [1, shade(green, -0.2)]], [-r * 0.3, -r * 0.3]), stroke: look.edge, width: 1.2 }).line(range(11, (j) => { const q = b + 0.45 + (j / 10) * (TAU - 0.9); return [polar(r * 0.1, q), polar(r * 0.9, q + 0.03 * spread(j, i))]; }), { stroke: shade(green, 0.34), width: 0.9, alpha: 0.75 });
    if (dim) g.poly(leaf, { fill: look.edge, alpha: dim });
    if (k > 0.004) g.with({ clip: leaf }, () => g.rect(-r, -r, 2 * r, 2 * r, { fill: g.linear([-r * 0.4, -r], [r * 0.3, r], [[0, alpha(look.ink, 0.7 * k)], [0.5, alpha(look.ink, 0.42 * k)], [1, alpha(look.ink, 0.12 * k)]]) }));
  });
  const [x, y] = [-112, -44], petal = (a, l, w, c) => g.with({ at: [x, y], scale: [1, 0.82], rot: 0 }, () => g.poly(through([[0, 0], polar(l * 0.55, a - w), polar(l, a), polar(l * 0.55, a + w)], 6, true), { fill: c, stroke: look.edge, width: 1 }));
  for (let j = 0; j < 9; j++) petal((j / 9) * TAU + 0.2, 31, 0.36, shade(mix(look.enamel, look.bone, 0.52), -dim)); for (let j = 0; j < 7; j++) petal((j / 7) * TAU, 21, 0.4, shade(mix(look.enamel, look.bone, 0.74), -dim)); g.circle([x, y], 6.5, { fill: look.light, stroke: look.edge, width: 1 }).circle([x, y], 2.4, { fill: look.brass });
}

/** Where the middle of the filter is. A phone shows a narrower, taller piece of the pond, so the ring's reach is fitted to it. */
export const where = (s, tall) => (tall ? [15 + (s.rx - 15) * 0.32, -20 + (s.ry + 20) * 1.65] : [s.rx, s.ry]), back = ([x, y], tall) => (tall ? { rx: 15 + (x - 15) / 0.32, ry: -20 + (y + 20) / 1.65 } : { rx: x, ry: y });
/** The pond through the filter. turn: degrees away from the setting that stops the glare. */
export function pond(g, look, t, s, tall) {
  const c = where(s, tall), a = rad(s.turn) - Math.PI / 2, pass = Math.sin(rad(s.turn)) ** 2;
  below(g, look, t, tall); glare(g, look, t, 1, tall); pads(g, look, t, 1, tall);
  g.with({ at: [14, 26], alpha: 0.34 }, () => g.poly([ring(c, R + 3), ring(c, INNER).reverse()], { fill: look.shadow, rule: "evenodd" }));
  // Half of the light from the fish gets through whichever way the filter is turned, and the eye makes up for most of the loss.
  g.with({ clip: ring(c, INNER + 2, 90) }, () => { below(g, look, t, tall); g.circle(c, INNER + 2, { fill: look.edge, alpha: DIM }); glare(g, look, t, pass, tall); pads(g, look, t, pass, tall, DIM); g.circle(c, INNER + 2, { fill: g.linear(add(c, [-INNER, -INNER]), add(c, [INNER * 0.4, INNER * 0.5]), [[0, alpha(look.glass, 0.22)], [0.32, alpha(look.glass, 0.05)], [0.33, alpha(look.glass, 0)], [1, alpha(look.glass, 0)]]) }); });
  const lit = g.linear(add(c, [-R * 0.7, -R * 0.8]), add(c, [R * 0.7, R * 0.8]), [[0, shade(look.brass, 0.42)], [0.3, look.brass], [0.72, shade(look.brass, -0.3)], [1, shade(look.brass, -0.05)]]), pen = { stroke: look.edge, width: 1.2 };
  // the tab you turn it by points along the direction the filter lets through
  for (const [q, l] of [[a, 34], [a + Math.PI, 9]]) g.with({ at: c, rot: q }, () => { g.poly([[R - 4, -9], [R + l - 9, -6], [R + l - 9, 6], [R - 4, 9]], { fill: shade(look.brass, -0.12), ...pen }); if (l > 20) g.circle([R + l - 6, 0], 11, { fill: g.radial([R + l - 6, 0], 11, [[0, shade(look.brass, 0.5)], [0.6, look.brass], [1, shade(look.brass, -0.3)]], polar(5, -rad(s.turn) - 0.6, [R + l - 6, 0])), ...pen }); });
  g.poly([ring(c, R, 96), ring(c, INNER, 96).reverse()], { fill: lit, rule: "evenodd", ...pen });
  g.line(range(90, (i) => { const q = a + (i / 90) * TAU; return [polar(R - 1, q, c), polar(R - 5.5, q, c)]; }), { stroke: look.edge, width: 1, alpha: 0.55 }).circle(c, R - 7, { stroke: shade(look.brass, -0.4), width: 0.9 }).circle(c, INNER + 3, { stroke: shade(look.brass, 0.4), width: 1.1, alpha: 0.8 });
  for (const q of [a, a + Math.PI]) g.line([polar(INNER + 1, q, c), polar(R - 7, q, c)], { stroke: look.edge, width: 2.4 });
}
