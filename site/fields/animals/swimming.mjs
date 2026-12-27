import { P, TAU, add, clamp, dist, hash, lerp, mod, perp, phase, range, smooth, spread, sub, through, turn, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { mark, skin } from "./parts.mjs";

// Seen from above. The fish lies along x with its nose at +x, 1 unit is 1 cm. On a phone the same water is turned so that it swims up the screen.
const RATE = 0.5, GAIN = 0.67; // beats a second (slowed), body lengths moved forward in one beat
const KOI = { L: 60, A: 0.1, waves: 1, env: (u) => 0.12 + 0.1 * u + 0.78 * u * u, wide: [[0, 0.004], [0.012, 0.03], [0.05, 0.055], [0.13, 0.074], [0.3, 0.09], [0.46, 0.085], [0.64, 0.06], [0.8, 0.034], [0.92, 0.02]] };
const EEL = { L: 96, A: 0.075, waves: 1.65, env: (u) => 0.3 + 0.7 * u, nose: 0.022, wide: [[0, 0.013], [0.03, 0.0165], [0.08, 0.021], [0.17, 0.0245], [0.45, 0.026], [0.75, 0.018], [0.92, 0.007]] };
const TUNA = { L: 88, A: 0.105, waves: 0.8, env: (u) => 0.05 + 0.95 * u ** 3.4, nose: 0.035, wide: [[0, 0.017], [0.05, 0.037], [0.12, 0.063], [0.22, 0.088], [0.34, 0.098], [0.5, 0.088], [0.68, 0.052], [0.82, 0.018], [0.92, 0.0105]] };
// the eel and the tuna have a smooth outline and a rounded nose
for (const F of [EEL, TUNA]) { const c = through(F.wide, 10); F.half = (u) => { let i = 1; while (i < c.length - 1 && u > c[i][0]) i++; const a = c[i - 1], b = c[i]; return F.L * lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0]))) * Math.sqrt(1 - (1 - clamp(u / F.nose)) ** 2); }; }
const END = 0.92, at = (F, u) => F.L * (0.5 - u), sway = (F, u, ph) => F.L * F.A * F.env(u) * Math.sin(TAU * (ph - u * F.waves));
const warp = (s, t) => { const T = t * RATE, d = mod(T + 0.5, 1) - 0.5; return { ph: s.ph + 0.5 * Math.sign(d) * Math.abs(2 * d) ** (1 / Math.max(1e-4, 1 - s.hold)), n: T - d }; };
const frameOf = (s, env) => { const a = (env.tall ? -Math.PI / 2 : 0) + (s.rot * Math.PI) / 180; return (p) => turn(p, a); };
const slideOf = (s, ph) => s.free * GAIN * KOI.L * (ph - 0.8);
const up = (x, y, w, h) => [y, -(x + w), h, w]; // a frame for a phone, given in the fish's own water

/** A fish's skeleton for this moment: a skin to paint on. on(u, k): u from nose 0 to tail 1, k across, +1 is the side toward smaller y. */
function body(F, ph, M, x0 = 0, y0 = 0) {
  const pt = (u) => M([x0 + at(F, u), y0 + sway(F, u, ph)]), N = F.half ? 160 : 60, wide = F.half ?? ((u) => { let i = 1; while (i < F.wide.length - 1 && u > F.wide[i][0]) i++; const a = F.wide[i - 1], b = F.wide[i]; return F.L * lerp(a[1], b[1], i < 4 ? Math.sqrt(clamp((u - a[0]) / (b[0] - a[0]))) : smooth((u - a[0]) / (b[0] - a[0])) * 0.5 + 0.5 * clamp((u - a[0]) / (b[0] - a[0]))); });
  const S = skin(range(N + 1, (i) => pt((i / N) * END)), (t) => wide(t * END) * Math.sqrt(1 - clamp((t - 0.945) / 0.055) ** 2)), tail = skin(range(19, (i) => pt(lerp(END - 0.07, 1.1, i / 18))), (t) => F.L * (0.011 + 0.018 * Math.sin(Math.PI * clamp(t * 1.1 - 0.1)) ** 0.8) * Math.sqrt(1 - clamp((t - 0.9) / 0.1) ** 2));
  return { S, tail, pt, on: (u, k) => S.at(u / END, k) };
}
/** Turned so that every outline runs the same way around, and shapes that overlap make one shadow. */
const oneWay = (r) => (r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0) > 0 ? r : [...r].reverse());
/** A fin: rays that fan out from a point on the body. */
function fin(B, u, side, long, open, sweep) { const b = B.on(u, side * 0.8), dir = unit(sub(B.pt(u + 0.03), B.pt(u))), out = perp(dir), n = 7, rays = range(n, (i) => { const a = sweep + ((i / (n - 1)) - 0.5) * open, l = long * (0.72 + 0.28 * Math.sin(Math.PI * (0.25 + 0.6 * (i / (n - 1))))); return add(add(b, dir, Math.cos(a) * l), out, side * Math.sin(a) * l); }); return { b, rays, outline: through([add(b, dir, long * 0.12), ...rays, add(b, dir, -long * 0.08)], 5, true) }; }

const BLOTCH = [[0.06, 0.1, 0.075, 0.95, 0], [0.3, -0.35, 0.1, 0.95, 0], [0.44, 0.7, 0.07, 0.75, 0], [0.63, 0, 0.075, 1.1, 0], [0.86, 0.1, 0.04, 1, 0], [0.215, 0.66, 0.035, 0.36, 1], [0.375, -0.75, 0.032, 0.42, 1], [0.53, -0.5, 0.04, 0.4, 1], [0.74, 0.55, 0.03, 0.5, 1]];
function koi(g, look, B, ph, o = {}) {
  const O = { stroke: look.edge, width: 1.3 }, L = KOI.L, coat = shade(look.bone, 0.1), flap = 0.16 * Math.sin(TAU * ph), fins = [fin(B, 0.2, 1, L * 0.17, 1.15, 0.95 + flap), fin(B, 0.2, -1, L * 0.17, 1.15, 0.95 - flap), fin(B, 0.52, 1, L * 0.09, 0.9, 0.7), fin(B, 0.52, -1, L * 0.09, 0.9, 0.7)];
  g.poly([B.S.outline, B.tail.outline, ...fins.map((f) => f.outline)].map((r) => oneWay(r).map((p) => add(p, [L * 0.07, L * 0.12]))), { fill: look.night, alpha: 0.34 });
  for (const f of fins) g.poly(f.outline, { fill: mix(look.bone, look.river, 0.24), ...O, width: 1 }).line(f.rays.map((r) => [P(f.b, r, 0.2), P(f.b, r, 0.97)]), { stroke: look.edge, width: 0.7, alpha: 0.45 });
  g.poly(B.tail.outline, { fill: mix(look.bone, look.river, 0.2), ...O, width: 1 }).line([-0.5, 0, 0.5].map((k) => range(9, (i) => B.tail.at(0.15 + i * 0.1, k))), { stroke: look.edge, width: 0.7, alpha: 0.45 });
  g.poly(B.S.outline, { fill: coat, ...O, width: 1.7 });
  g.with({ clip: B.S.outline }, () => {
    for (const [u, k, ru, rk, c] of BLOTCH) g.poly(through(range(13, (i) => { const a = (i / 13) * TAU, r = 1 + 0.24 * spread(i, u * 100); return B.on(clamp(u + Math.cos(a) * ru * r, 0, END), k + Math.sin(a) * rk * r); }), 4, true), { fill: c ? look.coal : look.ember });
    const rows = []; for (let i = 0; i < 25; i++) for (let j = -2; j <= 2; j++) { const u = 0.2 + i * 0.0285, k = (j + (i % 2) * 0.5) * 0.4; rows.push(range(9, (q) => { const a = (q / 8 - 0.5) * 2; return B.on(u + 0.0145 * (1 - a * a), k + a * 0.2); })); }
    g.line(rows, { stroke: look.edge, width: 0.8, alpha: 0.26 });
    g.poly([...range(31, (i) => B.on((i / 30) * END, o.shadeSide * 0.42)), ...range(31, (i) => B.on((1 - i / 30) * END, o.shadeSide * 1.2))], { fill: look.night, alpha: 0.2 });
    g.line([1, -1].map((k) => range(7, (i) => B.on(0.15 + 0.022 * Math.sin((Math.PI * i) / 6), k * (0.18 + i * 0.14)))), { stroke: look.edge, width: 1.1, alpha: 0.6 });
  });
  if (o.inside > 0) flesh(g, look, B, ph, o.inside);
  const ridge = skin(range(15, (i) => B.on(0.33 + i * 0.022, 0.16 * Math.sin(i * 0.35))), (t) => L * 0.012 * Math.sin(Math.PI * t) ** 0.6); if (o.inside < 1) g.with({ alpha: 1 - o.inside }, () => g.poly(ridge.outline, { fill: mix(look.bone, look.river, 0.16), ...O, width: 0.9 }).line(range(6, (i) => [ridge.at(0.1 + i * 0.14, -0.9), ridge.at(0.2 + i * 0.14, 0.9)]), { stroke: look.edge, width: 0.6, alpha: 0.5 }));
  for (const k of [1, -1]) { g.circle(B.on(0.075, k * 0.8), L * 0.0135, { fill: look.coal, stroke: look.edge, width: 1 }).circle(add(B.on(0.075, k * 0.8), [-L * 0.004, -L * 0.004]), L * 0.0038, { fill: look.bone }); g.circle(B.on(0.028, k * 0.42), L * 0.004, { fill: look.edge }); g.line(through([B.on(0.012, k * 0.8), add(B.on(0.006, k * 1.9), [0, 0]), B.on(0.035, k * 1.55)], 5), { stroke: coat, thick: L * 0.007, cap: "round" }); }
}
/** Under the skin: the backbone and the two rows of folded muscle. A block is reddest when it is pulling itself short. The skin is drawn back from head to tail. */
function flesh(g, look, B, ph, open) {
  const a = 0.17, b = 0.9, end = lerp(a, b, open), edge = [...range(31, (i) => B.on(lerp(a, end, i / 30), 1)), ...range(31, (i) => B.on(lerp(end, a, i / 30), -1))];
  g.with({ clip: edge }, () => {
    g.poly(edge, { fill: mix(look.carmine, look.bone, 0.6) });
    for (const side of [1, -1]) for (let i = -2; i < 29; i++) {
      const u = a + ((b - a) * i) / 28, w = (b - a) / 28, zig = [[0.1, 0.012], [0.32, -0.012], [0.62, 0.016], [0.96, -0.008]], pull = clamp(0.5 + 0.62 * side * Math.sin(TAU * (ph - u))), col = mix(mix(look.carmine, look.bone, 0.62), look.carmine, smooth(pull));
      g.poly([...zig.map(([k, z]) => B.on(clamp(u + z, 0.02, END), side * k * 0.95)), ...[...zig].reverse().map(([k, z]) => B.on(clamp(u + z + w, 0.02, END), side * k * 0.95))], { fill: col, stroke: mix(look.carmine, look.edge, 0.55), width: 0.9 });
    }
    g.line(range(40, (i) => B.on(lerp(a, b, i / 39), 0)), { stroke: look.edge, thick: 1.5 }); for (let i = 0; i < 34; i++) { const u = a + ((b - a) * i) / 33; g.poly([B.on(u - 0.008, 0.1 * (1 + u)), B.on(u + 0.008, 0.1 * (1 + u)), B.on(u + 0.008, -0.1 * (1 + u)), B.on(u - 0.008, -0.1 * (1 + u))], { fill: look.bone, stroke: look.edge, width: 0.7 }); }
  });
  g.line([range(31, (i) => B.on(lerp(a, end, i / 30), 1)), range(31, (i) => B.on(lerp(a, end, i / 30), -1))], { stroke: look.edge, width: 1.7 }).line([a, end].map((u) => range(9, (i) => B.on(u, 1 - i / 4))), { stroke: look.edge, width: 1.3 });
}
function eel(g, look, B) {
  const c = mix(look.coal, look.tawny, 0.5), F = skin(range(60, (i) => B.pt(lerp(0.3, 1.03, i / 59))), (t) => EEL.L * (0.021 - 0.011 * t) * Math.sqrt(1 - clamp((t - 0.78) / 0.22) ** 2)); g.poly([B.S.outline, F.outline].map(oneWay).map((r) => r.map((p) => add(p, [5, 8]))), { fill: look.night, alpha: 0.34 });
  g.poly(F.outline, { fill: shade(c, -0.25), stroke: look.edge, width: 1 }); for (const k of [1, -1]) { const f = fin(B, 0.13, k, 4.4, 1.1, 0.75); g.poly(f.outline, { fill: shade(c, -0.1), stroke: look.edge, width: 1 }); }
  g.poly(B.S.outline, { fill: c, stroke: look.edge, width: 1.6 }); g.line(range(50, (i) => B.on(0.04 + i * 0.0172, 0.25)), { stroke: mix(c, look.bone, 0.4), thick: 0.9, alpha: 0.55 }); for (const k of [1, -1]) g.circle(B.on(0.035, k * 0.62), 0.55, { fill: look.coal, stroke: look.honey, width: 1.2 });
}
function tuna(g, look, B) {
  const c = mix(look.night, look.river, 0.28), O = { stroke: look.edge, width: 1.1 }, tail = skin(range(25, (i) => B.pt(lerp(0.88, 1.08, i / 24))), (t) => TUNA.L * (0.009 + 0.007 * Math.sin(Math.PI * clamp(t * 1.15))) * Math.sqrt(1 - clamp((t - 0.6) / 0.4) ** 2)).outline;
  const fins = [1, -1].map((k) => { const b = B.on(0.3, k * 0.86), d = unit(sub(B.pt(0.34), B.pt(0.3))), n = perp(d); return through([b, add(add(b, d, 6), n, k * 4.4), add(add(b, d, 13), n, k * 7), add(add(b, d, 19), n, k * 8), add(add(b, d, 18), n, k * 6.6), add(add(b, d, 10), n, k * 2), add(b, d, 5)], 5, true); });
  g.poly([B.S.outline, tail, ...fins].map(oneWay).map((r) => r.map((p) => add(p, [6, 10]))), { fill: look.night, alpha: 0.34 });
  for (const f of fins) g.poly(f, { fill: shade(c, -0.12), ...O }); g.poly(tail, { fill: shade(c, -0.2), ...O }); g.poly(B.S.outline, { fill: c, ...O, width: 1.6 });
  g.with({ clip: B.S.outline }, () => { for (const k of [1, -1]) g.poly([...range(31, (i) => B.on((i / 30) * END, k * 0.66)), ...range(31, (i) => B.on((1 - i / 30) * END, k * 1.2))], { fill: mix(look.river, look.bone, k > 0 ? 0.62 : 0.4) }); });
  g.poly(skin(range(9, (i) => B.pt(0.3 + i * 0.02)), (t) => 0.9 * Math.sin(Math.PI * (0.05 + 0.9 * t))).outline, { fill: shade(c, -0.3), ...O }); g.poly(range(8, (i) => mark(range(5, (j) => B.pt(0.555 + i * 0.043 + j * 0.0075)), 0.62 - 0.03 * i, 3)), { fill: look.honey, ...O, width: 0.8 }); // the row of small yellow fins every tuna has, thin from above
  for (const k of [1, -1]) g.circle(B.on(0.085, k * 0.86), 1, { fill: look.coal, stroke: look.bone, width: 1 });
}

/** How one patch of skin shoves the water at this moment: which side, which way, how hard. The patch moves across at `v`, and it is slanted by `slope`. */
function shove(ph, u) { const e = 0.002, slope = (sway(KOI, u + e, ph) - sway(KOI, u - e, ph)) / (2 * e * KOI.L), v = (sway(KOI, u, ph + e) - sway(KOI, u, ph - e)) / (2 * e) + GAIN * KOI.L * slope, k = Math.sign(v) || 1, n = unit([slope, 1]); return { side: k, f: [n[0] * v, n[1] * v] }; }
function force(g, a, b, color, thick, edge) { const l = dist(a, b); if (l < 0.08) return; const d = unit(sub(b, a)), n = perp(d), h = Math.min(thick * 2.8, l * 0.55), w = Math.min(thick, l * 0.3) / 2, m = add(b, d, -h), alpha = smooth(l - 0.4); if (alpha > 0) g.poly([add(a, n, w), add(m, n, w), add(m, n, w * 2.6), b, add(m, n, -w * 2.6), add(m, n, -w), add(a, n, -w)], { fill: color, stroke: edge, width: 1.2, join: "round", alpha }); }

const PADS = [[62, -30, 13, 0.6], [-6, -46, 16, 2.4], [-78, -34, 11, 4.4], [104, 38, 15, 1.2], [18, 40, 12, 3.6], [-52, 46, 17, 5.3], [-118, 34, 12, 0.2], [142, -42, 17, 3], [-140, -44, 15, 1.7]], REST = [[30, -29, 12, 0.6], [-34, -33, 15, 2.6], [36, 31, 14, 1.1], [60, 25, 8, 3]], W = 300;
function pad(g, look, M, [x, y, r, a], flower) {
  const c = M([x, y]), leaf = mix(look.river, look.honey, 0.47), ring = (k, s = [0, 0]) => [add(c, turn([r * 0.12 * k, 0], a)), ...range(33, (i) => { const q = 0.17 + (i / 32) * (TAU - 0.34); return add(add(c, s), turn([Math.cos(q) * r * k * (1 + 0.012 * Math.sin(q * 9)), Math.sin(q) * r * k], a)); })];
  g.poly(ring(1, [r * 0.1, r * 0.14]), { fill: look.night, alpha: 0.32 }).poly(ring(1), { fill: leaf, stroke: look.edge, width: 1.3 }).line(range(11, (i) => { const q = a + 0.42 + i * 0.545; return through([add(c, [Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12]), [c[0] + Math.cos(q) * r * 0.55, c[1] + Math.sin(q) * r * 0.55], [c[0] + Math.cos(q + 0.05) * r * 0.93, c[1] + Math.sin(q + 0.05) * r * 0.93]], 3); }), { stroke: shade(leaf, 0.28), width: 1.1, alpha: 0.7 });
  if (flower) for (const [n, l, k] of [[9, 0.5, 0.86], [7, 0.34, 1]]) g.poly(range(n, (i) => { const q = a + (i / n) * TAU + l, e = add(c, [Math.cos(q) * r * l, Math.sin(q) * r * l]); return mark([c, P(c, e, 0.5), e], r * 0.13, 4); }), { fill: mix(look.carmine, look.bone, k), stroke: look.edge, width: 0.8 }); if (flower) g.circle(c, r * 0.09, { fill: look.honey, stroke: look.edge, width: 0.8 });
}
/** What the tail leaves in the water: a swirl each time it turns back, on alternate sides, and a stream running backward between them. */
function wake(g, look, M, s, ph, x0) {
  const tail = 1.06, rows = KOI.L * KOI.A * 1.05, first = Math.floor((ph - tail - 0.25) * 2);
  for (let m = first; m > first - 9; m--) { const when = m / 2 + tail + 0.25, age = ph - when, side = mod(m, 2) < 0.5 ? 1 : -1, r = lerp(1.6, 5.2, 1 - Math.exp(-age * 1.5)), c = [x0 + at(KOI, tail) - GAIN * KOI.L * age, side * rows * 1.2], a = clamp(age * 5) * clamp((4.4 - age) / 2.4) * s.wake; if (a <= 0) continue;
    for (const arm of [0, 1, 2]) g.poly(mark(range(12, (i) => { const k = i / 11, q = (arm / 3) * TAU + side * (k * 4 - age * 5); return M([c[0] + Math.cos(q) * r * (0.12 + 0.88 * k), c[1] + Math.sin(q) * r * (0.12 + 0.88 * k)]); }), r * 0.085, 2), { fill: look.bone, alpha: a * 0.9 });
    const j = age + 0.25, jet = (q) => M([x0 + at(KOI, tail) - GAIN * KOI.L * q, -rows * 0.5 * Math.sin(TAU * (ph - q - tail))]), J = range(12, (i) => jet(j - 0.2 + i * 0.036)), e = J.at(-1), d = unit(sub(e, J.at(-3))), n = perp(d); g.with({ alpha: a }, () => g.poly(skin(J, (t) => 0.3 + 0.75 * t).outline, { fill: look.bone }).poly([add(e, n, 2.4), add(e, d, 4.4), add(e, n, -2.4)], { fill: look.bone })); }
}

const wide = { frame: [-46, -23, 92, 46], tall: up(-46, -22, 88, 44) };
export default {
  ask: "What does a fish push against?",
  live: true, still: 0,
  opening: { ph: 0.62, hold: 0, rot: 0, mark: 0, inside: 0, patch: 0, all: 0, cancel: 0, wake: 0, trio: 0, free: 0, ahead: 0, net: 0, north: 1, south: 0 },
  ...wide,
  title: { set: { rot: 17, ph: 0.55 }, flood: "river", room: [0.03, 0.06, 0.97, 0.88], frame: [-37, -21, 70, 45], tall: [-21, -36, 44, 72], at: "bl" },
  beats: [
    { say: "A fish swims by bending. Follow one bend, marked in red, as it runs from the head down to the tail.", at: "bl", flood: "river", set: { mark: 1, ph: 0.72 }, ...wide },
    { say: "Muscles do this. Under the skin lie two long rows, one down each side. One side squeezes short, then the other, and each squeeze travels toward the tail.", at: "tl", flood: "river", set: { inside: 1, ph: 0.72, north: 0, south: 1 }, frame: [-38, -14, 74, 30], tall: up(-36, -14, 72, 28) },
    { say: "Now take one patch of skin. As the bend goes by, the patch swings sideways. It is also slanted, so it shoves the water sideways and back.", at: "bl", flood: "river", set: { patch: 1, ph: 0.72, hold: 0.6 }, frame: [-38, -13, 40, 30], tall: up(-35, -15, 34, 31) },
    { say: "Every patch does the same, along the whole body, first on one side and then on the other.", at: "bl", flood: "river", set: { all: 1, ph: 0.72 }, ...wide },
    { say: "The sideways shoves take turns, left then right, and undo each other. The backward ones add up.", at: "tl", flood: "river", set: { all: 1, cancel: 1, net: 1, ph: 0.72, north: 0, south: 1 }, frame: [-58, -21, 100, 42], tall: up(-58, -22, 100, 44) },
    { say: "The fish shoves water back, and the water shoves the fish ahead.", at: "bl", size: "l", flood: "river", set: { wake: 1, ahead: 1, ph: 0.72 }, frame: [-108, -24, 156, 50], tall: up(-92, -32, 142, 64) },
    { say: "An eel bends its whole body. A tuna holds its body stiff and sweeps only its tail. In every one the bend runs back, so the water goes back and the fish goes forward.", at: "l", flood: "river", set: { trio: 1, ph: 0.72 }, frame: [-52, -42, 104, 88], tall: up(-52, -39, 104, 86) },
  ],
  play: { say: "Slide the red bend toward the tail and the fish moves ahead. Now make it swim backward. Real eels can.", at: "bl", flood: "river", set: { ph: 0.66, hold: 1, mark: 1, free: 1, wake: 1, trio: 0 }, frame: [-54, -27, 108, 54], tall: up(-52, -25, 104, 50) },
  handles: [{ key: "ph", min: 0.42, max: 1.18, from: 8, label: "Where the bend is, from head to tail", value: (s) => { const d = Math.round(GAIN * KOI.L * (s.ph - 0.66)); return `The bend is ${Math.round((s.ph - 0.25) * 100)} percent of the way to the tail. The fish is ${Math.abs(d)} centimeters ${d < 0 ? "behind" : "ahead of"} where it began.`; }, at: (s, env) => { const u = s.ph - 0.25; return frameOf(s, env)([slideOf(s, s.ph) + at(KOI, u), sway(KOI, u, s.ph) + KOI.L * 0.045]); } }],
  thumb: 0, strip: [1, 2, 5, 7],
  draw(g, s, env) {
    const { look } = env, { ph, n } = warp(s, env.t ?? 0), M = frameOf(s, env), x0 = slideOf(s, ph), B = body(KOI, ph, M, x0), drift = GAIN * KOI.L * (n + ph - s.ph), dark = M([0, 1]), shadeSide = dark[1] - dark[0] * 0.2 > 0 || dark[0] > 0.5 ? -1 : 1;
    g.flood(look.river);
    const bed = (off, alpha) => alpha > 0 && g.with({ alpha }, () => { for (let i = 0; i < 90; i++) { const x = mod(hash(i, 1) * W - off + W / 2, W) - W / 2, y = (hash(i, 2) - 0.5) * 230, r = 0.8 + 3.4 * hash(i, 3) ** 2; g.ellipse(M([x, y]), r * 1.3, r, { fill: shade(look.river, hash(i, 5) > 0.5 ? -0.13 : 0.07) }, hash(i, 6) * 3); } });
    bed(drift, 1 - s.free); bed(0, s.free);
    if (s.trio > 0) { eel(g, look, body(EEL, ph + 0.2, M, -240 * (1 - phase(s.trio, 0, 0.85)), -30)); tuna(g, look, body(TUNA, ph + 0.55, M, -260 * (1 - phase(s.trio, 0.15, 1)), 31)); }
    if (s.wake > 0) wake(g, look, M, s, ph, x0);
    koi(g, look, B, ph, { inside: s.inside, shadeSide });
    if (s.mark > 0) for (let m = -1; m <= 1; m++) { const u = ph - 0.25 - Math.floor(ph - 0.25) + m, size = Math.sin(Math.PI * clamp((u - 0.03) / 0.98)) ** 0.7 * s.mark; if (u > 0.03 && u < 1.01 && size > 0.01) g.poly(mark(range(9, (i) => { const v = u + (i / 8 - 0.5) * 0.2 * size, e = Math.min(v, END); return v <= END ? B.on(Math.max(0.01, e), -1.12) : add(B.pt(v), M([0, 1]), 1.5); }), 1.25 * size, 4), { fill: look.carmine, stroke: look.edge, width: 1.3 }); }
    const U = range(14, (i) => 0.12 + i * 0.071), start = (u, side) => (u <= END ? B.on(u, -side) : add(B.pt(u), M([0, side]), 1.4));
    if (s.all > 0) U.forEach((u, i) => { const q = shove(ph, u), a = start(u, q.side), grow = smooth(s.all * 4 - (3 * i) / 14); const o = add(a, M([0, q.side * 2.2 * s.cancel])); force(g, o, add(o, M([q.f[0] * grow, q.f[1] * grow * (1 - s.cancel)])), look.bone, 1.35, look.edge); });
    if (s.patch > 0) {
      const u = 0.77, q = shove(ph, u), hard = Math.min(1, Math.hypot(...q.f) / 3) * s.patch, a = start(u, q.side), k = 1.6 * s.patch, b = add(a, M([q.f[0] * k, q.f[1] * k]));
      g.poly(mark(range(9, (i) => B.on(u + (i / 8 - 0.5) * 0.12, -q.side * 1.02)), 0.75 * hard, 3), { fill: look.carmine, stroke: look.edge, width: 1.3 });
      const back = add(a, M([q.f[0] * k, 0])), out = add(a, M([0, q.f[1] * k])); g.line([[back, b], [out, b]], { stroke: look.bone, width: 1.2, dash: [4, 4], alpha: hard }); force(g, a, out, mix(look.river, look.bone, 0.5), 0.8, look.edge); force(g, a, b, look.bone, 1.1, look.edge); force(g, a, back, look.honey, 1, look.edge);
      if (hard > 0.3) { const L = smooth(hard * 2 - 0.8), d = unit(sub(back, a)), o = unit(sub(out, a)); g.label("back", add(add(back, d, 1.8), o, 0), { size: 15, color: look.bone, alpha: L, anchor: env.tall ? "middle" : "end" }); g.label("sideways", env.tall ? add(P(a, out, 0.62), d, -1.6) : add(out, o, 1.7), { size: 15, color: look.bone, alpha: L, anchor: "middle" }); }
    }
    if (s.net > 0) { const a = M([-38, 0]); force(g, a, add(a, M([-SUM * phase(s.net, 0.5, 1), 0])), look.honey, 2.8, look.edge); }
    if (s.ahead > 0) { const a = M([x0 + 33, 0]); force(g, a, add(a, M([SUM * s.ahead, 0])), look.carmine, 2.8, look.bone); }
    const show = (list, off, out) => list.forEach(([x, y, r, a], i) => { const X = off === null ? x : mod(x - off + W / 2, W) - W / 2; const k = off === null ? out : Math.max(out, 1 - (y < 0 ? s.north : s.south)); if (k < 1) pad(g, look, M, [X, y + Math.sign(y) * k * 150, r, a], i % 4 === 1); });
    if (s.free < 1) show(PADS, drift, Math.max(s.free, s.trio)); if (s.free > 0) show(REST, null, 1 - s.free);
  },
  notes: {
    answer: "A swimming fish pushes against the water itself. In most fish, muscles send a bend from head to tail. As it passes, each slanted patch of skin shoves water sideways and back. The sideways shoves take turns and undo each other, the backward ones add up, and the water shoves the fish forward by the same amount.",
    meet: [
      ["Dolphins and whales", "They bend up and down where fish bend side to side. Their ancestors ran on land, and running mammals bend their backs up and down."],
      ["Behind a boat or a fish", "The water that was shoved keeps going. Behind a tail it runs back as a stream between two rows of swirls, one left by each stroke."],
      ["Sea snakes", "They swim with a wave too, and their tails are flattened into a paddle that shoves more water."],
      ["Fish robots", "Engineers build robot fish that bend instead of using propellers, because they stir up less mud and disturb animals less."],
    ],
    number: ["0.3", "The width of the tail's swing times beats per second, divided by speed. Cruising fish and dolphins land near this number, and so do the wings of bats and birds."],
    wrong: ["A fish rows with its fins.", "In most fish the body and tail do the pushing. The side fins are mostly for steering, stopping and holding still."],
    about: { name: "Fish locomotion", wiki: "https://en.wikipedia.org/wiki/Fish_locomotion" }, see: ["animals/slithering", "animals/wingbeat", "music/sound-wave"],
  },
};
// all the backward shoves at one moment laid end to end, averaged over a beat, on the same scale as the small arrows
const SUM = range(20, (i) => range(14, (j) => -shove(i / 20, 0.12 + j * 0.071).f[0]).reduce((a, b) => a + b, 0)).reduce((a, b) => a + b, 0) / 20;
