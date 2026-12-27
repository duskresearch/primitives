// The spine faces us. Along it runs y, up it goes z, and `out` is how far a thread stands off the paper toward the viewer (so x = -out).
// Everything is laid out for closed gatherings first, and lift() then carries it to wherever the gatherings really are.
import { space, unit3, add3 } from "../../engine/solid.mjs";
import { P, add, clamp, dist, lerp, perp, phase, part, range, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { block, holes, slack, GATHER } from "./parts.mjs";

const G = GATHER, HOLES = holes(), END = 58, R = 0.8, LEN = 17, FIRST = 2.95;

// The knot at the end of gathering 2: [along the spine, away from the middle; height; out]. Three shapes of one thread with the same points.
const LOOSE = [[0, 22.5, 0], [-3.4, 23.2, 2.8], [-9.6, 20, 5], [-10.4, 13, 4.6], [-5.6, 8.9, 2.1], [0, 8.5, 0.8], [5.4, 9.2, 2.4], [6.2, 13.4, 3.3], [1.6, 17.6, 2.3], [-4.2, 20.6, 0.9], [-6, 25.5, 1.7], [-4.4, 31, 4.4], [-2.6, 37, 6]];
const TIGHT = [[0, 22.5, 0], [-1.6, 21.6, 1.7], [-2.7, 17.8, 2.1], [-2.5, 12.6, 1.9], [-1.7, 9.6, 1.3], [0, 8.8, 0.7], [1.8, 9.7, 1.7], [2, 13, 2.1], [0.8, 17, 1.7], [-1.2, 20.4, 0.7], [-1.7, 24, 1.3], [-1.6, 34, 4], [-1.4, 45, 6]];
const DONE = [...TIGHT.slice(0, 11), [-0.8, 28, 2], [0, 31.5, 0]];
const CLIMB = (z) => [[0, z, 0], [1, z + 1.6, 1.8], [1.2, z + G / 2, 2.2], [1, z + G - 1.6, 1.8], [0, z + G, 0]];
const mid = (z) => (z + 0.5) * G;

/** Where the gatherings are. gap(m): how far gathering m has come away from the one below, at its loose end. */
function pile(s) {
  const kn = phase(s.kettle, 0.5, 1), tight = phase(s.u, 0.62, 0.86), rows = [{ a: mid(0), b: 0 }];
  for (let k = 1; k < 9; k++) {
    const q = rows[k - 1], gap = 8.5 * s.apart + (k === 2 ? 7 * kn * (1 - tight) : 0), high = 230 * (1 - phase(s.n, k, k + 1));
    rows.push({ a: q.a + G + gap / 2 + high * (k > 2 ? 1 : 0), b: q.b + (k % 2 ? -1 : 1) * (gap / 2) });
  }
  return rows;
}
const height = (rows, k, y) => rows[k].a + (rows[k].b * y) / END;
const lift = (rows, y, z) => { const f = z / G - 0.5, k = clamp(Math.floor(f), 0, 7); return lerp(height(rows, k, y), height(rows, k + 1, y), f - k); };
const place = (rows, sg, up = 0, top = 9) => ([a, z, out]) => { const y = sg * (END + a); return [-out, y, z + up > mid(top) ? height(rows, top, y) + z + up - mid(top) : lift(rows, y, z + up)]; };

/** The needle and the working thread for one value of u: out of the hole, down behind the link, up through its own loop, tight, and in. */
function working(s, rows) {
  const go = part(s.u, 0, 0.62), tight = phase(s.u, 0.62, 0.86), into = part(s.u, 0.88, 1), i1 = phase(into, 0, 0.55), i2 = phase(into, 0.5, 1);
  const eye = [lerp(TIGHT[12][0], 0, i1), lerp(TIGHT[12][1], 31.5, i1), lerp(lerp(TIGHT[12][2], LEN + 1, i1), 0, i2)];
  const pts = LOOSE.map((p, i) => p.map((v, j) => lerp(lerp(v, TIGHT[i][j], tight), i === 12 ? eye[j] : DONE[i][j], into > 0 ? i1 : 0))), to = place(rows, 1, 0, 3), path = slack(pts.map(to), 9);
  const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(...path[i].map((v, j) => v - path[i - 1][j])));
  const spot = (d) => { const i = Math.max(1, L.findIndex((v) => v >= d)), k = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1)); return path[i].map((v, j) => lerp(path[i - 1][j], v, k)); };
  const d = L.at(-1) * lerp(0.015, 1, go), tail = [path[0], ...path.filter((_, i) => i > 0 && L[i] < d), spot(d)], here = tail.at(-1);
  // it points where the thread is about to go, and turns to face the paper for the last push
  const ahead = d + 9 < L.at(-1) ? spot(d + 9) : null, up = [-0.12, -0.05, 1], f = clamp((L.at(-1) - d) / 9), aim = ahead ? unit3(ahead.map((v, j) => v - here[j])) : unit3(up.map((v, j) => lerp(v, unit3(sub3(spot(L.at(-1)), spot(L.at(-1) - 9)))[j], f)));
  const dir = unit3([lerp(aim[0] * 0.5, 1, i1), lerp(aim[1], 0, i1), lerp(aim[2], 0, i1)]), out = -here[0];
  return { tail, eye: here, dir, seen: i1 > 0.98 ? clamp(out / LEN) : 1 };
}
/** Linen thread seen this close: one smooth contour, light on the upper left, dark on the lower right. Short lengths, so it can pass over and under itself. */
function yarn(w, look, pts, nudge = 0) {
  const g = w.g, M = 4, q = pts.map(w.p), rim = mix(look.edge, look.thread, 0.12);
  for (let i = 0; i < pts.length - 1; i += M) {
    const j = Math.min(pts.length - 1, i + M), run = q.slice(i, j + 1), wide = [...(i ? [P(q[i], q[i - 1], 0.5)] : []), ...run, ...(j < q.length - 1 ? [P(q[j], q[j + 1], 0.5)] : [])], side = (d) => wide.map(([x, y]) => [x + d, y + d]);
    w.paint(pts[Math.round((i + j) / 2)], () => {
      g.line(run, { stroke: rim, thick: 2 * R + 2.6 * g.px, cap: "butt", join: "round" }).line(wide, { stroke: shade(look.thread, -0.24), thick: 2 * R, cap: "butt", join: "round" });
      g.line(side(-0.13 * R), { stroke: look.thread, thick: 1.62 * R, cap: "butt", join: "round" }).line(side(-0.38 * R), { stroke: shade(look.thread, 0.42), thick: 0.34 * R, cap: "butt", join: "round" });
      for (let k = i; k < j; k += 2) { const a = q[k], b = q[k + 1], l = dist(a, b); if (l < 0.05) continue; const u = unit(sub(b, a)), n = perp(u), m = P(a, b, 0.5); g.line([add(add(m, n, R * 0.8), u, R * 0.55), add(add(m, n, -R * 0.8), u, -R * 0.55)], { stroke: rim, width: 0.9, alpha: 0.4 }); }
    }, { layer: 1, nudge });
  }
}
/** The shadow under the pile: soft, and falling to the right and away, because the light comes from the upper left. */
function under(w, yaw) {
  const c = Math.cos((yaw * Math.PI) / 180), n = Math.sin((yaw * Math.PI) / 180), at = [13 * c + 5 * n, -13 * n + 5 * c], N = 26;
  w.paint([0, 0, 0], () => { for (let i = 0; i < N; i++) { const e = lerp(17, -9, i / (N - 1)), r = 10 + Math.max(0, e), x0 = 2 - e + at[0], x1 = 100 + e + at[0], y0 = -70 - e + at[1], y1 = 70 + e + at[1], q = []; for (const [cx, cy, f] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]]) for (let k = 0; k <= 8; k++) { const t = (Math.PI / 2) * (f + k / 8); q.push(w.p([cx + r * Math.cos(t), cy + r * Math.sin(t), 0])); } w.g.poly(q, { fill: w.g.look.shadow, alpha: 0.034 }); } }, { layer: -2 });
}
const sub3 = (a, b) => a.map((v, i) => v - b[i]);
const tip = (n) => add3(n.eye, n.dir, LEN * 0.94 * n.seen);

function needle(w, look, n, away) {
  if (n.seen < 0.02) return;
  const g = w.g, off = [-40 * away, 120 * away, 90 * away], E = add3(add3(n.eye, n.dir, -LEN * 0.07), off), F = add3(add3(n.eye, n.dir, LEN * 0.93 * n.seen), off), m = E.map((v, i) => (v + F[i]) / 2);
  w.paint(m, () => {
    const a = w.p(E), b = w.p(F), l = dist(a, b); if (l < 0.4) return;
    const u = unit(sub(b, a)), k = perp(u), top = k[1] > 0 ? -1 : 1, prof = [[0, 0.25], [0.008, 0.5], [0.022, 0.72], [0.045, 0.88], [0.09, 0.95], [0.16, 0.8], [0.4, 0.72], [0.75, 0.55], [0.93, 0.25], [1, 0.03]].map(([t, h]) => [t, h * 0.92]).filter(([t]) => t <= n.seen + 1e-6 || n.seen >= 1), cutAt = n.seen < 1 ? [[n.seen, 0.6]] : [], R2 = [...prof, ...cutAt], edge = (sg) => R2.map(([t, h]) => add(P(a, b, t / n.seen), k, h * sg));
    g.poly([...edge(1), ...edge(-1).reverse()], { fill: look.steel, stroke: look.edge, width: 1.2 });
    g.line(R2.slice(2, -1).map(([t, h]) => add(P(a, b, t / n.seen), k, top * h * 0.42)), { stroke: shade(look.steel, 0.75), thick: 0.24 });
    g.line([P(a, b, 0.05), P(a, b, 0.105)], { stroke: look.edge, thick: 0.6, cap: "round" }).line([P(a, b, 0.055), P(a, b, 0.085)], { stroke: look.thread, thick: 0.42, cap: "round" });
  }, { layer: 1 });
}

const view = (s, tall, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: tall ? s.pt : s.pitch });
function scene(g, s0, env) {
  const { look } = env, w = view(s0, env.tall, g), hook = s0.kettle >= 0.5, over = hook ? phase(s0.n, 4, 4.5) : 0;
  const s = { ...s0, u: hook ? lerp(s0.u * phase(s0.kettle, 0.5, 1), 1, over) : 0 }, rows = pile({ ...s, kettle: s0.kettle });
  // paper
  under(w, s.yaw);
  for (let k = 0; k < 9; k++) {
    if (phase(s.n, k, k + 1) < 0.005) continue;
    const deg = Math.atan(rows[k].b / END), c = mid(k); // a loose gathering tips about its middle
    block(w, look, { count: k + 1, from: k, mark: 2, turn: [["x", (deg * 180) / Math.PI]], at: [0, c * Math.sin(deg), rows[k].a - c * Math.cos(deg)] });
    // the step mark a printer puts on the fold, one place lower on each gathering, so a missing one shows
    const y0 = 27 - k * 2.3, bar = range(7, (i) => { const f = ((i - 3) / 3) * 0.36; return [4.15 * (1 - Math.cos(f)) - 0.06, 4.15 * Math.sin(f)]; });
    w.paint([-0.2, y0, height(rows, k, y0)], () => g.poly([...bar.map(([x, z]) => [x, y0, height(rows, k, y0) + z]), ...bar.map(([x, z]) => [x, y0 + 2.6, height(rows, k, y0 + 2.6) + z]).reverse()].map(w.p), { fill: look.print }), { layer: 0.5 });
  }
  // thread already sewn: in and out along each gathering, then up to the next
  const done = hook ? (s.n > 4 ? FIRST + (9 - FIRST) * part(s.n, 4.3, 9) ** 1.25 : FIRST) : lerp(6, FIRST, phase(s0.kettle, 0, 0.2));
  const sew = (pts, k, u = 1) => { if (u <= 0.02) return; const c = slack(pts, 7); yarn(w, look, c.slice(0, Math.max(2, Math.round(c.length * u))), k === 0 ? -9 : 0); };
  for (let k = 0; k < 9 && k < done; k++) {
    const sg = k % 2 ? -1 : 1, prog = (done - k) * 8, z = mid(k), to = (y, out) => [-out, y, lift(rows, y, z)];
    for (const y of HOLES) if (prog > 0) w.paint(to(y, 0), () => g.ellipse(w.p(to(y, 0.05)), 1.15, 0.75, { fill: look.edge }), { layer: 0.6 });
    for (const i of [1, 3, 5]) { const a = sg * HOLES[i], b = sg * HOLES[i + 1]; sew([to(a, 0), to(a + sg * 0.9, 1.3), to((a + b) / 2, 1.5), to(b - sg * 0.9, 1.3), to(b, 0)], k, clamp(prog - i)); }
    const u = clamp(prog - 7), pt = place(rows, sg, hook && k > 1 ? G * (k - 2) : 0);
    if (k === 8 || (k === 5 && !hook)) continue;
    if (hook && k >= 2) { if (k > 2) sew(DONE.map(pt), k, u); } else sew(CLIMB(z).map(pt), k, u);
  }
  // the loose end the sewing started with. Once two gatherings are on, it is tied to the working thread
  const tie = phase(s0.kettle, 0.5, 1), p1 = place(rows, -1);
  sew([[0, 4.5, 0], [1.4, 3, 2], [2.4, -0.6, 2.8], [3.4, -2.6, 3]].map((q, i) => { const r = CLIMB(4.5)[Math.min(4, Math.round((i * 4) / 3))]; return p1(q.map((v, j) => lerp(v, r[j], tie))); }), 0);
  if (hook) {
    const n = working(s, rows);
    if (s.u > 0.005 && n.tail.length > 1) yarn(w, look, n.tail);
    needle(w, look, n, 1 - phase(s0.kettle, 0.5, 0.95));
  }
  w.done();
}

const opening = { u: 0.4, kettle: 1, n: 4, apart: 0, yaw: 112, pitch: 14, pt: 16 };
/** A frame whose left (or right) side is where the far end of the pile ends, so the words beside it have clear ground. */
const edge = (s, side, z, [wide, high]) => { const w = view({ ...opening, ...s }), xs = [0, 100].flatMap((x) => [-70.5, 70.5].map((y) => w.p([x, y, 0])[0])), c = w.p([0, side * END, z]); return [side > 0 ? Math.min(...xs) - 2 : Math.max(...xs) + 2 - wide, c[1] - high / 2, wide, high]; };
const near = (s, tall, [y, z], [wide, high]) => { const c = view({ ...opening, ...s }, tall).p([0, y, z]); return [c[0] - wide / 2, c[1] - high / 2, wide, high]; };
const T = { u: 0.36, yaw: 118, pitch: 20, pt: 22 }, ALL = { kettle: 0, n: 6, yaw: 62, pitch: 26, pt: 34 }, GAPE = { kettle: 0, n: 6, apart: 1, yaw: 86, pitch: 1.5, pt: 1.5 }, DOWN = { u: 0.27, yaw: 97, pitch: 10, pt: 12 }, LOOP = { u: 0.53, yaw: 94, pitch: 8, pt: 10 }, SHUT = { u: 0.86, yaw: 98, pitch: 13, pt: 12 }, MORE = { u: 1, n: 9, yaw: 122, pitch: 24, pt: 30 }, CHAIN = { u: 1, n: 9, yaw: 80, pitch: 8, pt: 8 }, HAND = { u: 0.12, yaw: 97, pitch: 12, pt: 14 };

export default {
  ask: "What keeps the ends of a sewn book from coming apart?",
  opening,
  frame: [-100, -80, 200, 130], tall: [-60, -80, 120, 140],
  title: { set: T, frame: near(T, false, [46, 24], [104, 70]), tall: near(T, true, [52, 22], [60, 76]), room: [0.24, -0.06, 1, 0.86] },
  beats: [
    { say: "A book is sewn from small folded bundles of pages, called gatherings. One thread goes in and out through each fold, then climbs to the next.", set: ALL, frame: near(ALL, false, [0, 26], [176, 116]), tall: near(ALL, true, [16, 26], [112, 128]), at: "bl" },
    { say: "If the thread only climbed, every gathering would hang loose at one end.", size: "l", room: [0, 0.27, 1, 1], set: GAPE, frame: near(GAPE, false, [0, 35], [156, 104]), tall: near(GAPE, true, [-24, 36], [100, 120]), at: "tl" },
    { say: "So before it climbs, the needle goes back down. It slips behind the stitch that ties the two gatherings below.", set: DOWN, frame: edge(DOWN, 1, 19, [66, 48]), tall: near(DOWN, true, [57, 18], [38, 48]), at: "l" },
    { say: "Then it comes up through its own loop.", set: LOOP, frame: edge(LOOP, 1, 21, [46, 34]), tall: near(LOOP, true, [56, 20], [30, 40]), at: "l" },
    { say: "Pull, and the loop closes into a small knot. The coral gathering comes down tight against the others.", set: SHUT, frame: edge(SHUT, 1, 27, [92, 62]), tall: near(SHUT, true, [54, 26], [48, 64]), at: "l" },
    { say: "Now the needle goes into the next gathering, runs in and out along the fold, and makes the same knot at the far end.", set: MORE, frame: edge(MORE, 1, 44, [184, 128]), tall: near(MORE, true, [20, 38], [140, 140]), at: "l" },
    { say: "Each knot hangs on the one below, so a chain climbs both ends of the spine. No gathering has a loose end left.", set: CHAIN, frame: edge(CHAIN, -1, 40, [88, 74]), tall: near(CHAIN, true, [-54, 42], [50, 80]), at: "r" },
  ],
  play: { say: "Lead the needle down, behind the stitch and up through its own loop. Then pull until the gap shuts.", set: { ...opening, ...HAND }, frame: edge(HAND, 1, 29, [84, 70]), tall: near(HAND, true, [55, 28], [42, 72]), at: "l" },
  handles: [{ key: "u", min: 0.02, max: 1, label: "How far the needle has gone, from 0 to 1", value: (s) => (s.u < 0.2 ? "The needle is on its way down, and the gap is wide open" : s.u < 0.38 ? "The needle is behind the stitch below, and the gap is wide open" : s.u < 0.63 ? "The needle is up through its own loop, and the gap is wide open" : s.u < 0.855 ? `The loop is closing, with ${Math.round(100 * (1 - phase(s.u, 0.62, 0.86)))} percent of the gap left` : s.u < 0.97 ? "The knot is tight and the gap is shut" : "The knot is tight, and the needle is inside the next gathering"), from: 8, at: (s, env) => { const n = working(s, pile(s)); return view(s, env?.tall).p(tip(n)); } }],
  strip: [2, 3, 4, 7],
  draw: scene,
  notes: {
    answer: "Kettle stitches hold them. At the end of each gathering the needle drops back, slips behind the stitch that joins the two gatherings below, and comes up through its own loop. Pulled tight, that makes a small knot. Without it each gathering would be tied to its neighbor at one end only, and the other end would gape.",
    meet: [
      ["Sewn hardbacks", "Look down on the top of the spine. The folded gatherings show as a row of small arches. The knots are near each end, usually hidden under a glued strip of cloth and paper."],
      ["Early books from Egypt", "Coptic binders joined whole books with linked stitches like this one, with no tapes or cords behind them. The spine is covered in small chains."],
      ["The odd name", "Nobody is certain where it comes from. Some say it is from Kette, the German for chain. Joseph Zaehnsdorf, a London binder, believed it was a worn-down form of \"catch-up stitch\"."],
      ["Black steps on the folds", "Printers put a mark on the fold of each gathering, one step lower every time. If a gathering is missing or out of place, the steps break."],
    ],
    number: ["1 thread", "It can sew a whole book. When a length runs out, the binder knots on another and carries on."],
    about: { name: "Bookbinding", wiki: "https://en.wikipedia.org/wiki/Bookbinding" },
    see: ["textiles/chain-stitch", "bookbinding/gathering", "bookbinding/case", "textiles/lockstitch"],
  },
};
