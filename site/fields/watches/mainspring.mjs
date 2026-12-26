import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, hash, lerp, mesh, mod, part, polar, rad, range, smooth, smoother, solve, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { BARREL, SPRING, TRAIN, arbor, barrel, circle, onPlane, postAngle, push, reach, slab, springPath, springTurns } from "./parts.mjs";

// One steel ribbon, 4,500 units (22 cm) long, followed from lying free to being packed around a post. Its length never changes:
// every shape is found by adding up the same short steps, and only the angle between one step and the next is blended.
const TURNS = springTurns(1) - springTurns(0), HOURS = 8 * TURNS, HOOK = rad(150), LONG = SPRING.long;
/** How sharply the free ribbon curves at u (0 inner end, 1 outer end), in radians per unit. It eases out of a small coil, runs straight, and curls the other way. */
const LIE = rad(140);
const free = (u) => -(1 - smoother(part(u, 0.42, 0.6))) / (30 + 215 * smooth(u / 0.4)) + smoother(part(u, 0.5, 0.74)) / lerp(235, 150, part(u, 0.7, 1));
function ribbonPath(coil, wind, per, hook) {
  const p = springPath(wind, hook, per); if (coil > 0.9995) return p;
  const n = p.length - 1, out = [p[0]]; let th = 0, was = 0, bare = 0, run = 0;
  for (let i = 0; i < n; i++) {
    const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], l = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (i) { let d = a - was; d -= TAU * Math.round(d / TAU); th += d; bare += free(run / LONG) * l; } else { th = a; bare = a + LIE; }
    was = a; run += l; const q = lerp(bare, th, coil); out.push([out[i][0] + l * Math.cos(q), out[i][1] + l * Math.sin(q)]);
  }
  return out;
}
/** The ribbon standing on its long edge: far walls first, then the bright top edge. */
const SIDE = {}, side = (c) => (SIDE[c] ??= [[0, 0.24], [0.05, 0.06], [0.2, 0.27], [0.32, 0.2], [0.52, 0], [0.72, -0.16], [0.9, -0.36], [1, -0.5]].map(([k, q]) => [k, shade(c, q)])); // polished steel: a light band near the top, dark toward the table
function ribbon(w, look, pts, z, o = {}) {
  const { g } = w, top = z + SPRING.high;
  w.paint([0, 0, top], () => {
    const P = pts.map((p) => w.p([...p, top])), D = [w.p([0, 0, 0])[0] - w.p([0, 0, SPRING.high])[0], w.p([0, 0, 0])[1] - w.p([0, 0, SPRING.high])[1]], v = g.env.view, m = 40, walls = [];
    if (o.cast > 0) for (const [k, a] of [[26, 0.1], [15, 0.14], [7, 0.2]]) g.line(P.map((p) => [p[0] + D[0] + 9, p[1] + D[1] + 5]), { stroke: look.shadow, thick: k, alpha: a * o.cast, join: "bevel" });
    if (Math.abs(D[1]) / g.px > 1) {
      for (let i = 1; i < P.length; i++) {
        const A = P[i - 1], B = P[i]; if (Math.max(A[0], B[0]) < v[0] - m || Math.min(A[0], B[0]) > v[2] + m || Math.max(A[1], B[1]) < v[1] - m || Math.min(A[1], B[1]) > v[3] + m) continue;
        const d = unit([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]), e = -d[1] * w.eye[0] + d[0] * w.eye[1] > 0 ? 1 : -1, n = [-d[1] * e, d[0] * e, 0], q = Math.round(Math.atan2(n[1], n[0]) * 16) / 16, c = w.tone([Math.cos(q), Math.sin(q), 0], shade(look.blue, -0.16), 0.75), last = walls.at(-1);
        if (last && last.i === i - 1 && last.c === c && last.P.length < 9) { last.P.push(B); last.i = i; last.y += (B[1] - last.y) / 4; } else walls.push({ y: (A[1] + B[1]) / 2, P: [A, B], c, i });
      }
      walls.sort((a, b) => a.y - b.y);
      for (const { P: L, c } of walls) {
        const at = (k) => L.map((p) => [p[0] + D[0] * k, p[1] + D[1] * k]), f = g.px * 0.6, end = L.at(-1), d = unit([end[0] - L[0][0], end[1] - L[0][1]]), a = L[0], h = D[1] * d[0] - D[0] * d[1];
        L[0] = add(L[0], d, -f); L[L.length - 1] = add(end, d, f);
        g.poly([...L, ...at(1).reverse()], { fill: Math.abs(h) > g.px ? g.linear(a, [a[0] - d[1] * h, a[1] + d[0] * h], side(c)) : c }); g.line(at(1), { stroke: look.edge, width: 1.2, cap: "butt" });
      }
    }
    onPlane(w, [0, 0, top], () => g.line(pts, { stroke: look.edge, thick: SPRING.thick + 1.1, alpha: o.deep ?? 1, cap: "butt", join: "bevel" }).line(pts, { stroke: look.edge, thick: SPRING.thick + Math.min(1.1, 3.2 * g.px), cap: "butt", join: "bevel" }).line(pts, { stroke: shade(look.blue, 0.16), thick: SPRING.thick, cap: "butt", join: "bevel" }).line(pts, { stroke: shade(look.blue, 0.72), thick: SPRING.thick * 0.26, alpha: 0.75, cap: "butt", join: "bevel" }));
  }, { layer: top });
}

// One short piece of the ribbon is followed up close. It sits where the free ribbon runs straight.
const PIECE = solve(free, 0.42, 0.7), SPAN = 58, MARK = 2.9;
/** Points at the lengths `at` along a path, with the direction across the ribbon and how sharply it bends there. */
function sample(path, lens) {
  const out = []; let i = 1, run = 0, L = Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1]);
  for (const want of lens) { while (run + L < want && i < path.length - 2) { run += L; i++; L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); } const u = (want - run) / L, a = path[i - 1], b = path[i], c = path[i + 1], z = path[Math.max(0, i - 2)], d = unit([lerp(b[0] - z[0], c[0] - a[0], u), lerp(b[1] - z[1], c[1] - a[1], u)]); out.push({ p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], d, n: [-d[1], d[0]] }); }
  return out;
}
/** Up close the side of the ribbon shows the long, fine scratches of the rollers that made it. */
function brushed(w, look, path, a) {
  const { g } = w, top = 36, D = [0, w.p([0, 0, 0])[1] - w.p([0, 0, SPRING.high])[1]], N = 150, S = sample(path, range(N, (i) => PIECE * LONG + (i / N - 0.5) * 70)), c = shade(look.blue, -0.16);
  w.paint([0, 0, top], () => { for (let i = 0; i < 2 * N; i++) { const q = S[i % N], k = 0.03 + 0.94 * hash(i, 3), l = 1 + 10 * hash(i, 5) ** 2, p = w.p([...q.p, top]), e = w.p([...add(q.p, q.d, l), top]); g.line([add(p, D, k), add(e, D, k)], { stroke: shade(c, i % 2 ? 0.6 : -0.6), width: 0.7 + hash(i, 7), alpha: a * (0.1 + 0.22 * hash(i, 9)), cap: "butt" }); } }, { layer: 36.05 });
}
const KNOB = 96, KEYZ = 58;
/** Yaw and pitch for the page or the phone, where the long ribbon hangs down the screen and round things are seen from higher up. */
const seen = (s, env, coil = smoother(s.coil)) => (env?.tall ? { yaw: lerp(70, s.yaw, coil), pitch: lerp(Math.max(46, s.pitch - 14 * s.close), lerp(s.pitch, 90, 0.4), coil) } : { yaw: s.yaw, pitch: s.pitch });
/** The place on the table under a point of the page. */
const ground = (p, { yaw, pitch }) => { const k = rad(yaw), Y = -p[1] / Math.sin(rad(pitch)); return [p[0] * Math.cos(k) + Y * Math.sin(k), Y * Math.cos(k) - p[0] * Math.sin(k)]; };
/** The angle around the post of a point on the page, at height z. */
const aim = (p, view, z) => { const [x, y] = ground([p[0], p[1] + z * Math.cos(rad(view.pitch))], view); return Math.atan2(y, x); };
/** The winding key: a gold arm on the square of the post, with a turned knob to hold. */
const ARM = [[...range(23, (i) => polar(21, rad(24 + i * 14.2))), ...range(15, (i) => add([KNOB, 0], polar(11, rad(-100 + i * 14.3))))], [[-10.6, 10.6], [10.6, 10.6], [10.6, -10.6], [-10.6, -10.6]]];
function key(w, look, angle, up) {
  const z = KEYZ + up, k = polar(KNOB, angle);
  slab(w, look, ARM, { at: [0, 0, z], h: 8, color: look.gold, angle, cast: 16 });
  slab(w, look, [circle(5, 28)], { at: [...k, z + 8], h: 7, color: look.steel }); slab(w, look, [circle(10.5, 48)], { at: [...k, z + 15], h: 15, color: look.brass, grooves: [8.4, 3.4] });
}
/** An enamel ring marked with the hours of running left, a blue pointer that reads them, and the first wheel of the watch: its small gear comes up through the ring and meets the teeth of the drum. All of it slides in from below as one. */
const SWEEP = rad(312), hourAt = (h) => rad(-90) - (TAU - SWEEP) / 2 - (h / HOURS) * SWEEP;
const NEXT = reach(TRAIN.barrel, TRAIN.center);
function gauge(w, look, wind, k, view, hook) {
  const [x, y] = ground([0, 700 * (1 - smoother(k))], view), z = -7, ink = mix(look.edge, look.nickel, 0.18), turn = mesh(hook, 80, 10, -Math.PI / 2);
  arbor(w, look, { at: [x, y - NEXT], top: -4, z: -30, part: TRAIN.center, angle: turn, pinionAngle: turn });
  slab(w, look, [circle(194, 140), circle(131, 120)], { at: [x, y, z], h: 6, color: look.enamel, shine: 0.16, cast: 16 });
  w.paint([x, y, z + 6], () => onPlane(w, [x, y, z + 6], (q) => {
    const tick = (h, a, b) => [polar(a, -hourAt(h)), polar(b, -hourAt(h))];
    q.arc([0, 0], 187, -hourAt(0), -hourAt(HOURS), { stroke: ink, width: 1 }).arc([0, 0], 177, -hourAt(0), -hourAt(HOURS), { stroke: ink, width: 1 });
    q.line(range(37, (i) => tick(i, 177, 187)), { stroke: ink, width: 1, cap: "butt" }).line(range(7, (i) => tick(i * 6, 173, 187)), { stroke: ink, thick: 2.2, cap: "butt" });
    range(7, (i) => q.type(String(i * 6), polar(161, -hourAt(i * 6)), 20, { italic: true, fill: ink })); q.type("hours", [0, 180], 15, { italic: true, fill: ink });
  }, true), { layer: z + 6.1 });
  const a = hourAt(wind * HOURS);
  slab(w, look, [circle(134.5, 120), circle(127.5, 120)], { at: [x, y, z + 6], h: 4, color: look.gold });
  w.paint([x, y, z + 10], () => onPlane(w, [x, y, z + 10], (q) => q.circle([0, NEXT], 20.5, { fill: shade(look.edge, 0.04), stroke: look.edge, width: 1.2 }), true), { layer: z + 10.2 });
  slab(w, look, [[[131, -7], [134, -7.6], [149, 0], [134, 7.6], [131, 7]]], { at: [x, y, z + 9], h: 2.4, color: look.blue, angle: a, cast: 3, shine: 0.7 });
}

export default {
  ask: "How can a strip of steel run a watch for a day and a half?",
  live: true, still: 0.4,
  opening: { yaw: -8, pitch: 38, coil: 0, wind: 0, box: 0, drum: 0, close: 0, push: 0, gauge: 0, key: 0, roll: 0 }, // roll: how many turns the drum has made
  frame: [-906, -190, 1210, 520], tall: [-190, -230, 560, 860],
  title: { set: { yaw: -10, pitch: 44 }, frame: [-646, -200, 940, 590], tall: [-170, -250, 440, 660] },
  beats: [
    { say: "This is the spring from inside an old watch, lying free. It is a steel ribbon 22 centimeters long, about as thick as two hairs, and it has to fit in a drum the size of a shirt button.", at: "bl", set: { box: 1 } },
    { say: "Look closely at one short piece, where the ribbon lies straight. The marks are the same distance apart along both edges.", at: "bl", set: { close: 1, pitch: 76 }, frame: [-14, -5, 28, 14], tall: [-7, -4, 14, 18] },
    { say: "Bend it, and its outside is stretched while its inside is squeezed. Steel resists both, so the piece pushes to lie straight again.", at: "bl", set: { close: 1, pitch: 66, coil: 1, wind: 1 }, frame: [-33, -20, 66, 34], tall: [-19, -25, 38, 50] },
    { say: "Coiled around a post, all 22 centimeters push to lie straight again.", size: "l", at: "l", set: { coil: 1, wind: 1, drum: 1, pitch: 58, push: 1 }, frame: [-120, -112, 236, 210], tall: [-96, -138, 192, 272] },
    { say: "The teeth of the drum push the wheels of the watch. The last of those wheels is let go one tooth at a time, so the ribbon opens only one turn in eight hours.", at: "r", set: { coil: 1, wind: 1 - 1 / TURNS, drum: 1, pitch: 74, gauge: 1, roll: 1 }, frame: [-196, -192, 392, 424], tall: [-197, -200, 394, 440] },
    { say: "Four and a half turns take 36 hours. By then the coils lie against the wall of the drum, with no room left to open.", at: "l", set: { yaw: -14, coil: 1, wind: 0, drum: 1, pitch: 50, gauge: 1, roll: TURNS }, frame: [-198, -56, 236, 206], tall: [-160, -90, 200, 270] },
  ],
  play: { say: "Wind until the pointer reaches 36 and the key stops. Then let go.", at: "l", set: { yaw: -8, coil: 1, wind: 0.3, drum: 1, pitch: 56, gauge: 1, key: 1, roll: 5 }, frame: [-196, -176, 392, 366], tall: [-197, -200, 394, 440] },
  handles: [{ key: "wind", min: 0, max: 1, label: "How far the spring is wound", from: 7, value: (s) => `The spring is wound ${(s.wind * TURNS).toFixed(1)} turns and will run for ${Math.round(s.wind * HOURS)} hours${s.wind > 0.999 ? ". The key stops" : ""}`, at: (s, env) => space({ look: {} }, seen(s, env)).p([...polar(KNOB, postAngle(s.wind, HOOK)), KEYZ + 30]), drag: (p, s, env) => s.wind + (mod(aim(p, seen(s, env), KEYZ + 30) - postAngle(s.wind, HOOK) + Math.PI, TAU) - Math.PI) / TAU / TURNS }],
  buttons: [{ name: "go", label: "Let go", from: 7, lasts: 2, set: { wind: 0 } }],
  thumb: 5, strip: [0, 3, 4, 5],
  draw(g, s, env) {
    const { look, t } = env, hook = HOOK + TAU * s.roll, coil = smoother(part(s.coil, 0, 1)), near = smooth(s.close), pan = smooth(part(s.close, 0, 0.6)), zoomed = g.px < 0.09, view = seen(s, env, coil);
    const path = ribbonPath(coil, s.wind, zoomed ? 240 : clamp(Math.round(26 / g.px), 56, 90), hook), mid = sample(path, [PIECE * LONG])[0];
    // up close the view turns and moves with the piece, so that the piece holds still while it bends
    const want = Math.PI - Math.atan2(mid.d[1], mid.d[0]), yaw = view.yaw + pan * ((mod(want - rad(view.yaw) + Math.PI, TAU) - Math.PI) * 360) / TAU;
    const o = space(g, { yaw, pitch: view.pitch }).p([...mid.p, 36]), w = space(g, { yaw, pitch: view.pitch, at: [0, 1].map((i) => { const c = (env.tall ? [90, 200] : [-301, 70])[i] * (1 - coil); return c * (1 - s.close) + (o[i] - c) * (1 - pan) - o[i]; }) }); // the piece moves to the middle of the page first, then the page closes in on it
    const rise = smoother(part(s.drum, 0.3, 1)), z = -1100 * (1 - rise), away = 1 - smooth(s.box);
    if (s.gauge > 0.004) gauge(w, look, s.wind, s.gauge, view, hook);
    if (s.box > 0.004) { const at = ground(env.tall ? [306 + 460 * away, 258 + 90 * away] : [-262 + 420 * away, 258 + 480 * away], view); drum(w, look, { at: [...at, 0], wind: 0, cast: 14 }); }
    if (s.drum > 0.3) drum(w, look, { at: [0, 0, z], angle: hook, wind: s.wind, post: lerp(14, 26, smooth(s.key)), cast: 14 * s.gauge });
    ribbon(w, look, path, 10, { cast: (1 - rise) * (1 - near), deep: coil });
    if (near * (1 - coil) > 0.3) brushed(w, look, path, part(near * (1 - coil), 0.3, 1));
    if (near > 0.3) { const k = part(near, 0.3, 1); w.paint([0, 0, 36], () => g.flood(look.ground, { alpha: 0.62 * k * coil }), { layer: 36.1 }); piece(w, look, path, k); }
    if (s.push > 0.004) push(w, look, path.filter((_, i) => i % 2 === 0 || i > path.length - 3).map((p) => [...p, 36.5]), { thick: 1.9, run: -t * 26, gap: 150, alpha: s.push, layer: 36.05, glow: 0.8 });
    if (s.key > 0.004) key(w, look, postAngle(s.wind, hook), 1000 * (1 - smoother(s.key)));
    w.done();
  },
  notes: {
    answer: "Winding bends a long steel ribbon, the mainspring, tightly around a post. Bent steel pushes to straighten, because its outside is stretched and its inside is squeezed. The watch's wheels hold that push back, so the ribbon opens only one turn in eight hours. Four and a half turns last 36 hours.",
    meet: [
      ["Wind-up toys", "The key bends a ribbon like this one. With only a few loose wheels to slow it, the ribbon opens in seconds."],
      ["New watches", "Until the 1960s a snapped spring was the most common repair. Springs made today are often a tougher mix of cobalt, nickel and chromium, and they rarely break."],
      ["Old clocks", "Coiled springs were driving clocks by the 1400s. A clock that runs on falling weights has to stay put. A clock that runs on a spring can be carried."],
      ["A tape measure", "The tape runs back into its case because a flat spring inside was wound up as you pulled the tape out."],
    ],
    number: ["36 hours", "How long this spring runs on four and a half turns. That is a day and a half, so a watch wound every morning has twelve hours to spare."],
    wrong: ["Winding a watch stretches the spring.", "The ribbon stays the same length. Winding only bends it more tightly, and the push comes from the bending."],
    about: { name: "Mainspring", wiki: "https://en.wikipedia.org/wiki/Mainspring" }, see: ["watches/barrel", "watches/ratchet", "watches/escapement"],
  },
};
/** The drum, with the whole of its post: when the spring has opened, the side of the post shows. */
function drum(w, look, o) { const [x, y, z] = o.at; barrel(w, look, { angle: HOOK, spring: false, post: 14, ...o }); w.paint([x, y, z + 9], () => {
    const { g } = w, r = BARREL.post, arc = (h) => { const c = w.p([x, y, h]); return range(25, (i) => [c[0] - r * Math.cos((i / 24) * Math.PI), c[1] + r * w.eye[2] * Math.sin((i / 24) * Math.PI)]); }, low = arc(z + 9), high = arc(z + 36), m = look.steel;
    g.poly([...low, ...[...high].reverse()], { fill: g.linear(low[0], low[24], [[0, shade(m, -0.34)], [0.16, shade(m, 0.02)], [0.3, shade(m, 0.5)], [0.42, shade(m, 0.08)], [0.72, shade(m, -0.4)], [0.92, shade(m, -0.6)], [1, shade(m, -0.46)]]), stroke: look.edge, width: 1.2 });
  }, { layer: z + 9.7 }); }
/** A solid arrow with an outline, for a push. */
function dart(g, look, a, b, thick) { const d = unit([b[0] - a[0], b[1] - a[1]]), n = [-d[1], d[0]], k = thick * 2.9, m = add(b, d, -Math.min(k, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.8)), h = thick / 2; g.poly([add(a, n, h), add(m, n, h), add(m, n, h * 3), b, add(m, n, -h * 3), add(m, n, -h), add(a, n, -h)], { fill: look.wind, stroke: look.edge, width: 2.2 * clamp(thick / 0.7), join: "miter" }); }
/** The marked piece. Each layer of the steel is colored by how much longer or shorter it is than when the ribbon lay free. */
function piece(w, look, path, a) {
  const L0 = PIECE * LONG - SPAN / 2, n = Math.round(SPAN / MARK), P = sample(path, range(n * 4 + 1, (i) => L0 + (i / 4) * MARK)), T = SPRING.thick, z = 36;
  const turnOf = (i) => { const A = P[Math.max(0, i - 4)], B = P[Math.min(P.length - 1, i + 4)], m = (Math.min(P.length - 1, i + 4) - Math.max(0, i - 4)) * MARK / 4; return (A.d[0] * B.d[1] - A.d[1] * B.d[0]) / m; };
  w.paint([0, 0, z + 1], (g = w.g) => g.with({ alpha: a }, () => {
    const at = (q, y) => w.p([q.p[0] + q.n[0] * y, q.p[1] + q.n[1] * y, z]), bend = turnOf(P.length >> 1), out = -Math.sign(bend) || 1;
    const N = 24; for (let k = 0; k < N; k++) { const y0 = lerp(-T / 2, T / 2, k / N), y1 = lerp(-T / 2, T / 2, (k + 1) / N), e = clamp((-bend * (y0 + y1)) / 2 / 0.024, -1, 1), c = e > 0 ? mix(look.blue, look.wind, e) : shade(look.blue, e * 0.7); g.poly([...P.map((q) => at(q, y0)), ...[...P].reverse().map((q) => at(q, y1))], { fill: c, stroke: c, width: 0.6 }); }
    const far = Math.min(SPAN / 2, (g.env.view[2] - g.env.view[0]) * 0.36), push1 = clamp(-bend * 60); // its push to straighten, as long as the bend is tight
    if (push1 > 0.02) for (const k of [-1, 1]) { const q = P[Math.round((0.5 + (k * far) / SPAN) * (P.length - 1))], s = T * 0.9, e = T * (0.9 + 3.4 * push1); dart(g, look, at(q, s * out), at(q, e * out), 1.1 * smooth(clamp(push1 * 2))); }
    if (push1 < 1) { // the edge was cut and polished across, so it is finely scratched, and it mirrors the window until it bends
      const ends = [at(P[0], 0), at(P.at(-1), 0)]; g.poly([...P.map((q) => at(q, -T / 2)), ...[...P].reverse().map((q) => at(q, T / 2))], { fill: g.linear(add(ends[0], [0, 1.4]), add(ends[1], [0, -1.4]), [[0.3, alpha(look.wind, 0)], [0.4, alpha(look.wind, 0.5)], [0.47, alpha(look.wind, 0.12)], [0.5, alpha(look.wind, 0.42)], [0.62, alpha(look.wind, 0)]]), alpha: 1 - push1 });
      for (let i = 0; i < 90; i++) { const q = P[Math.floor(hash(i, 2) * (P.length - 1))], y = (hash(i, 4) - 0.5) * T * 0.94, e = { ...q, p: add(q.p, q.d, 0.6 + 3 * hash(i, 6)) }; g.line([at(q, y), at(e, y)], { stroke: i % 2 ? look.wind : shade(look.blue, -0.5), width: 0.8, alpha: (0.12 + 0.2 * hash(i, 8)) * (1 - push1) }); }
    }
    const cuts = (k) => range(n + 1, (i) => { const q = P[i * 4], e = { ...q, p: add(q.p, q.d, k * g.px) }; return [at(e, -T / 2), at(e, T / 2)]; });
    g.line(cuts(1.7), { stroke: look.wind, width: 1.2, alpha: 0.5, cap: "butt" }).line(cuts(0), { stroke: look.edge, width: 1.9, cap: "butt" });
    g.line([P.map((q) => at(q, -T / 2)), P.map((q) => at(q, T / 2))], { stroke: look.edge, width: 1.3 });
  }), { layer: 36.2 });
}
