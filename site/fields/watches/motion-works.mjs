import { space } from "../../engine/solid.mjs";
import { TAU, add, lerp, mesh, mod, part, polar, rad, range, smooth, smoother } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { circle, crossings, crown, dial, onPlane, push, rounded, slab, wheel } from "./parts.mjs";

// One axis, straight up. From the bottom: a wheel with a post, a tube that grips the post and carries the minute hand, and around it a
// loose tube with the hour hand. The two tubes are joined by a detour through a side wheel: 12 teeth drive 36, then 10 drive 40.
const SIDE = 72; // the axles are 72 apart, because (12 + 36) x 3 / 2 and (10 + 40) x 2.88 / 2 are the same
const P = 12, STILL = 9, START = 16.6; // seconds for one hour on this page, and the time on the dial when the reader takes over
/** Every time the two hands lie on top of each other. */
const MEET = range(27, (k) => (k * 12) / 11);
const TOOTH = [[-1.35, 0.3], [-0.1, 0.265], [0.45, 0.225], [0.85, 0.14], [1.1, 0.04]], LEAF = [[-1.5, 0.17], [-0.4, 0.185], [0.25, 0.175], [0.6, 0.12], [0.78, 0.04]]; // the same tooth forms as in parts.mjs
const gear = (n, m, form) => range(n).flatMap((i) => [...form.map(([d, k]) => polar((n * m) / 2 + d * m, ((i - k) / n) * TAU)), ...[...form].reverse().map(([d, k]) => polar((n * m) / 2 + d * m, ((i + k) / n) * TAU))]);
const G12 = [gear(12, 3, LEAF), circle(5.2, 40)], G36 = [gear(36, 3, TOOTH), ...crossings(5, 15, 44, 8), circle(3.5, 24)], G10 = [gear(10, 2.88, LEAF), circle(3.5, 24)], G40 = [gear(40, 2.88, TOOTH), ...crossings(5, 21, 48, 8), circle(14, 48)], G18 = [gear(18, 3, TOOTH), circle(5, 24)];
/** A hand with a hole for its tube. */
const hand = (L, wide, bore, hub) => { const m = L * 0.71, q = wide * 1.5; return [rounded([...range(45, (i) => polar(hub, rad(18 + (i * 324) / 44))), [m - q, -wide * 0.36], ...range(13, (i) => polar(q, rad(-166 + (i * 146) / 12), [m, 0])), [m + q + 2, -wide * 0.42], [L, 0], [m + q + 2, wide * 0.42], ...range(13, (i) => polar(q, rad(20 + (i * 146) / 12), [m, 0])), [m - q, wide * 0.36]], 0.8), circle(q * 0.64, 24).map((p) => add(p, [m + q * 0.12, 0])), circle(bore, 36)]; };
const HOUR = hand(112, 8.6, 9.4, 19), MINUTE = hand(174, 7.4, 5, 14);

const eye = (at, yaw, pitch) => ({ fx: at[0], fy: at[1], fz: at[2], yaw, pitch });
const box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const at = (i, H) => H - (STILL + 0.7 * i) / P; // the setting that shows the time H when this page is printed
/** On a phone the side wheel swings around toward the reader (turn) and flat things are seen from higher up (tip), so they fill the taller page. */
const view = (s, g, tall) => { const o = { yaw: s.yaw - (tall ? 56 * s.set + s.turn : 0), pitch: s.pitch + (tall ? 8 * s.set + s.tip : 0) }, w = space(g ?? { look: { ink: "#000", edge: "#000" } }, o), q = w.p([s.fx, s.fy, s.fz]); return space(g ?? w.g, { ...o, at: [-q[0], -q[1]] }); };
/** The time in hours. It runs by itself until `run` is 0. After twelve hours every part is back where it began. */
const hours = (s, t) => s.h + s.run * (mod(t / P + 6, 12) - 6);
const clockwise = (turns) => TAU * (0.25 - turns), tip = (H) => polar(158, clockwise(H));

export default {
  ask: "How does one turning post move two hands at two speeds?",
  live: true, still: STILL,
  opening: { ...eye([0, 0, 20], 0, 20), h: at(0, 10.15), run: 1, ex: 0, base: 0, in: 1, side: 1, out: 1, hands: 1, dial: 0, open: 0, cut: 0, path: 0, sweep: 0, set: 0, mark: 0, foot: -60, dim: 0, turn: 0, tip: 0 },
  frame: box(300, 240), tall: box(220, 300),
  title: { set: { ...eye([0, 0, 90], 0, 19), ex: 1, base: 1, dial: 1 }, room: [0, 0, 1, 1], frame: [-488, -236, 706, 441], tall: box(326, 470, 4, -16), at: "bl" },
  beats: [
    { say: "Both hands turn around the same point. The long one goes around once an hour. The short one takes twelve hours.", hint: "Here an hour passes in twelve seconds.", at: "l", set: { ...eye([0, 0, 40], 0, 84), h: at(1, 11.16), base: 1, dial: 1 }, frame: box(390, 376, -14, 0), tall: box(418, 450) },
    { say: "Under the dial stands a single post. A wheel at its foot turns it once an hour.", at: "r", set: { ...eye([0, 0, -2], 0, 27), h: at(2, 11.4), base: 1, in: 0, side: 0, out: 0, hands: 0, tip: 15 }, frame: box(216, 170), tall: box(204, 280) },
    { say: "A tube slides down over the post, and a small pinch makes it grip. The minute hand is pressed onto this tube, so it goes around once an hour too.", at: "br", set: { ...eye([0, 0, 42], 0, 15), h: at(3, 12.12), side: 0, out: 0, cut: 1 }, frame: box(84, 88, 14, 0), tall: box(64, 92) },
    { say: "The hour hand must go twelve times slower, so its turning takes a detour. Twelve teeth on the tube drive a side wheel with thirty-six, three times slower.", at: "r", set: { ...eye([48, 0, 4], 0, 62), h: at(4, 12.7), out: 0, hands: 0, mark: 1, foot: -26, turn: 56 }, frame: box(172, 128), tall: box(130, 175, 11, 0) },
    { say: "A small gear with ten teeth rides on the side wheel. It drives a wheel with forty, four times slower again. Three times four is twelve.", at: "l", set: { ...eye([32, 0, 20], -18, 38), h: at(5, 13.3), hands: 0, mark: 1, foot: -26, turn: 40, tip: 10 }, frame: box(196, 150), tall: box(162, 220) },
    { say: "That last wheel has a tube of its own. It fits loosely over the first one and carries the hour hand.", at: "br", set: { ...eye([30, 0, 38], 0, 15), h: at(6, 13.95), cut: 1 }, frame: box(190, 104), tall: box(104, 160, -20, 0) },
    { say: "The turning goes out sideways and comes back twelve times slower.", size: "l", at: "br", set: { ...eye([34, 0, 32], 0, 14), h: at(7, 15.07), cut: 1, path: 1 }, frame: box(250, 148, 30, 0), tall: box(180, 250) },
    { say: "The hour hand never jumps. While the long hand goes all the way around, the short one creeps from one number to the next. At half past, it is halfway there.", at: "r", set: { ...eye([0, 0, 43], 0, 88), h: at(8, 15.5), base: 1, dial: 1, sweep: 1 }, frame: box(270, 412, 146, -4), tall: box(290, 400, 52, 0) },
    { say: "To set the time, the crown drives the side wheel. The tube slips on its post, so the hands go around and the rest of the watch keeps its own pace.", at: "bl", set: { ...eye([92, 0, 14], 0, 32), h: at(9, 16.2), base: 1, set: 1 }, frame: box(430, 226), tall: box(272, 380) },
  ],
  play: { say: "Pull the long hand around and find all eleven places where the two hands meet. A dot marks each one.", at: "l", set: { ...eye([0, 0, 43], 0, 88), h: START, run: 0, dim: 1, set: 0, dial: 1, open: 1, mark: 1 }, frame: box(420, 412, 0, -6), tall: box(400, 520) },
  handles: [{ key: "h", min: 4, max: 28.6, label: "Time, in hours", from: 10, value: (s) => { const m = Math.round(s.h * 60), a = mod(s.h * 330, 360); return `The hands show ${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, "0")}, ${Math.round(Math.min(a, 360 - a))} degrees apart. They have met ${Math.min(11, MEET.filter((T) => (T - START) * (T - s.h) < 0).length)} of 11 times`; }, at: (s, env) => view(s).p([...tip(hours(s, env.t)), 78]), drag: (p, s) => { const c = view(s).p([0, 0, 78]), a = Math.atan2(p[0] - c[0], c[1] - p[1]) / TAU; return s.h + mod(a - s.h + 0.5, 1) - 0.5; } }],
  strip: [1, 4, 6, 9],
  draw(g, s, env) {
    const { look: K, t } = env, w = view(s, g, env.tall), H = hours(s, t);
    // ---- the angle of every part, from the time
    const A = -TAU * H, side = mesh(A, 12, 36, 0), last = mesh(side, 10, 40, Math.PI);
    const ran = H - s.h, still = (s.h - (s.h < 15.6 ? 14.4 : START) + ran - Math.round(ran * 5) / 5) * (1 - smooth(part(s.set, 0, 0.12))); // the big wheel looks the same after a fifth of a turn. While the time is set it stands still with its post
    // ---- the place of every part. What a screen does not need waits off the page: above it, below it or to the right. The dial goes on under the hands, so they rise and come down again with it.
    const c = -62 * (1 - s.cut), lid = off(s.dial, 0.4), up = Math.max(Math.min(lid, smoother(part(s.dial, 0, 0.4))), off(s.hands, 0.4)), X = SIDE + 260 * off(s.side);
    const Z = { in: 10 * s.ex + 480 * off(s.in, 0, 0.7), out: 70 * s.ex + 480 * off(s.out, 0.2, 0.85), side: 6 * s.ex, base: -46 - 40 * s.ex - 300 * off(s.base) };
    const fly = (z, h, k, draw) => ({ z: z + 420 * k, y: 500 * k * k, h, on: k < 0.999, draw }), blue = (rings, v, cast) => (at, layer) => slab(w, K, rings, { at, h: 2, color: K.blue, angle: clockwise(v), shine: 0.7, layer, cast: cast * part(s.dial, 0.4, 1) * (1 - s.ex) });
    const flats = [
      { z: Z.base, y: 0, h: 7, on: s.base > 0.001, draw: (at, layer) => wheel(w, K, { at, teeth: 80, m: 2.4, angle: -TAU * still, color: mix(K.brass, K.ground, 0.5 * s.dim), layer }) },
      fly(38 + 150 * s.ex, 5, lid, (at, layer) => face(w, K, s, H, at, layer, env.hands)),
      fly(56 + 162 * s.ex + 480 * off(s.out, 0, 0.2), 2, up, blue(HOUR, H / 12, 6)),
      fly(Z.in + 74 + 162 * s.ex, 2, up, blue(MINUTE, H, 9)),
    ].filter((f) => f.on).sort((a, b) => a.z - b.z);

    // ---- painted from the bottom up. Between two flat parts, first the back of everything around the axis, then the post, then the front.
    let L = 0, from = -1000; const l = () => (L += 0.1), rod = (x, a, b, r, o) => shaft(w, K, x, a, b, r, { ...o, layer: l() });
    const level = (lo, hi) => {
      const flat = (on, rings, x, z, h, o) => on > 0.001 && z >= lo && z < hi && piece(w, K, rings, { at: [x, 0, z], h, c, mark: s.mark, ...o }), pipe = (on, r0, r1, a, b, o) => on > 0.001 && tube(w, K, { r0, r1, a, b, lo, hi, c, ...o });
      const g36 = flat(s.side, G36, X, Z.side + 2, 6, { angle: side, slope: -1 }), g10 = flat(s.side, G10, X, Z.side + 8, 24, { angle: side, color: K.steel, slope: 1 });
      const g12 = flat(s.in, G12, 0, Z.in, 16, { angle: A, color: K.steel, slope: -1, halves: true }), g40 = flat(s.out, G40, 0, Z.out + 20, 6, { angle: last, slope: 1, halves: true });
      const inner = pipe(s.in, 5.2, 9, Z.in + 16, Z.in + 74, { color: K.steel, slope: -1, pinch: Z.in + 40 }), outer = pipe(s.out, 9.8, 14, Z.out + 20, Z.out + 56, { color: K.brass, slope: 1, foot: true });
      const go = (k, list) => list.forEach((p) => p && p(k, l()));
      if (g36) rod(X, Z.side - 14, Z.side + 2, 3.4, { foot: true });
      go(1, [g36, g12, g40, outer, inner]);
      const top = 70 - 40 * s.ex, foot = s.foot - 40 * s.ex;
      for (const [a, b, r] of [[foot, Math.min(top, 36), 5], [36, 44, 3.9], [44, top, 5]]) rod(0, Math.max(a, lo), Math.min(b, hi), r, { foot: a === foot && a >= lo, top: b <= hi && r === 5 });
      go(1, [g10]); if (g36) rod(X, Z.side + 2, Z.side + 40, 3.4, { top: true });
      go(-1, [g36, g12, inner, g40, outer, g10]); if (g36) rod(X, Z.side + 32, Z.side + 40, 3.4, { top: true });
    };
    for (const f of [...flats, { z: 4000, h: 0 }]) { level(from, f.z + f.h); f.draw?.([0, f.y, f.z], l()); from = f.z + f.h; if (f.z === Z.base && s.set > 0.001) setting(w, K, s, H, side); }
    detour(w, K, s, t, H);
    w.done();
  },
  notes: {
    answer: "The post turns a tube that carries the minute hand. Twelve teeth on that tube drive a side wheel with thirty-six, and ten teeth on the side wheel drive a wheel with forty. Three times four is twelve, so the wheel that carries the hour hand turns twelve times slower. These wheels are called the motion works.",
    meet: [
      ["Setting a clock", "Push the minute hand of a wall clock around and the hour hand comes along. The same four gears join them."],
      ["Clock towers", "Behind each face of a clock tower sits a large set of these gears, so one shaft from the clock can turn both hands."],
      ["24-hour dials", "Some watches show all twenty-four hours on one dial. Their gears make the hour hand go twenty-four times slower."],
    ],
    number: ["11", "How many times the two hands meet in twelve hours. They line up about every 65 and a half minutes, because the hour hand has moved on each time."],
    wrong: ["At a quarter past three both hands point at the three.", "By then the hour hand has crept a quarter of the way to the four. The gap between the hands is 7.5 degrees."],
    about: { name: "Motion work", wiki: "https://en.wikipedia.org/wiki/Motion_work" }, see: ["mechanics/gear-ratio", "watches/gear-train", "mechanics/wheel-and-axle"],
  },
};

/** How far a part still is from its place: 1 off the page, 0 there. a and b choose when it moves, so that parts arrive one after another. */
const off = (p, a = 0, b = 1) => 1 - smoother(part(p, a, b));
const METAL = (color) => [[0, shade(color, -0.3)], [0.2, shade(color, 0.12)], [0.34, shade(color, 0.6)], [0.46, color], [0.8, shade(color, -0.48)], [1, shade(color, -0.36)]];
/** The directions of the left and the right edge of something round, as the reader sees it. */
const edges = (w) => { const to = Math.atan2(w.eye[1], w.eye[0]); return [to - Math.PI / 2, to + Math.PI / 2]; };

/** A stretch of a round steel shaft at x, from height a to b. */
function shaft(w, K, x, a, b, r, o) {
  if (b - a < 0.01) return; const { g } = w, color = shade(K.steel, -0.12), [u, v] = edges(w), ring = (z) => range(17, (i) => w.p([x + r * Math.cos(lerp(u, v, i / 16)), r * Math.sin(lerp(u, v, i / 16)), z]));
  w.paint([x, 0, a], () => {
    const low = ring(a), high = ring(b);
    g.poly([...low, ...[...high].reverse()], { fill: g.linear(low[0], low[16], METAL(color)) }).line([[low[0], high[0]], [low[16], high[16]], ...(o.foot ? [low] : [])], { stroke: K.edge, width: 1.1, cap: "butt" });
    if (o.top) onPlane(w, [x, 0, b], () => g.circle([0, 0], r, { fill: shade(color, 0.3), stroke: K.edge, width: 1.1 }));
  }, { layer: o.layer });
}

/** The faces where a part is cut through, from x to x at y = c, with fine section lines. lines: which edges to draw, 0 to 3 from the lower left. */
function section(w, K, spans, c, z0, z1, color, slope, lines) {
  const { g } = w; for (const [a, b] of spans) { const p = [[a, c, z0], [b, c, z0], [b, c, z1], [a, c, z1]].map((v) => w.p(v)); g.poly(p, { fill: shade(color, 0.42) }); const fine = 0.6 * smooth(part(2.4 / g.px, 4, 9)); if (fine > 0.01) g.hatch(p, { gap: 2.4, slope: (slope * Math.PI) / 4, stroke: shade(color, -0.4), width: 0.9, alpha: fine }); g.line(lines.map((l) => l.map((i) => p[i])), { stroke: K.edge, width: 1.2, cap: "butt" }); }
}

/** A flat part. Everything in front of the plane y = c is cut off. It comes in two halves, k = 1 behind the axle and k = -1 in front of it, so that whatever runs through its hole is painted in between. */
function piece(w, K, rings, { at: [x, y, z], h, color = K.brass, angle = 0, c, slope, mark, halves }) {
  const { g } = w, up = z + h, bore = Math.hypot(...rings.at(-1)[0]), rim = Math.max(...rings[0].slice(0, 10).map((p) => Math.hypot(...p)));
  const stripe = () => { if (mark > 0.01) onPlane(w, [x, y, up], () => g.line([polar(bore + 2, angle), polar(lerp(bore + 2, rim - 1, mark), angle)], { stroke: K.enamel, thick: rim * 0.03 + 1.7 })); };
  if (c <= -rim && !halves) return (k, layer) => { if (k < 0) { slab(w, K, rings, { at: [x, y, z], h, color, angle, layer }); w.paint([x, y, up], stripe, { layer: layer + 0.01 }); } };
  const R = keepTurned(rings, angle), at = ([a, b], q) => w.p([x + a, y + b, q]), dim = shade(color, -0.1);
  return (k, layer) => w.paint([x, y, up], () => {
    const y0 = k > 0 ? 0 : c, y1 = k > 0 ? 999 : 0, walls = [];
    if (y1 - y0 > 0.01) {
      R.forEach((r, i) => r.forEach((p, j) => {
        const q = r[(j + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = i ? -1 : 1, n = [(e * (q[1] - p[1])) / l, (-e * (q[0] - p[0])) / l]; if (n[0] * w.eye[0] + n[1] * w.eye[1] <= 0.001) return;
        const s = q[1] === p[1] ? (p[1] >= y0 && p[1] <= y1 ? [0, 1] : [1, 0]) : [(y0 - p[1]) / (q[1] - p[1]), (y1 - p[1]) / (q[1] - p[1])].sort((m, v) => m - v), a = Math.max(0, s[0]), b = Math.min(1, s[1]); if (b - a < 1e-6) return;
        const A = [lerp(p[0], q[0], a), lerp(p[1], q[1], a)], B = [lerp(p[0], q[0], b), lerp(p[1], q[1], b)], f = Math.round(Math.atan2(n[1], n[0]) * 9) / 9; walls.push([A[1] + B[1], [at(A, up), at(B, up), at(B, z), at(A, z)], w.tone([Math.cos(f), Math.sin(f), 0], dim, 0.2)]);
      }));
      for (const [, q, f] of walls.sort((a, b) => b[0] - a[0])) g.poly(q, { fill: f, stroke: f, width: 0.6 }).line([q[3], q[2]], { stroke: K.edge, width: 0.9 });
      const now = { ...w, paint: (_, fn) => (fn(), now) };
      g.with({ clip: [[-400, y0 - (k > 0 ? 0.3 : 0)], [400, y0 - (k > 0 ? 0.3 : 0)], [400, y1], [-400, y1]].map((p) => at(p, up)) }, () => { slab(now, K, rings, { at: [x, y, up - 0.001], h: 0.001, color, angle }); stripe(); });
    }
    if (k > 0) return;
    const xs = R.flatMap((r) => r.flatMap((p, j) => { const q = r[(j + 1) % r.length]; return p[1] > c !== q[1] > c ? [x + lerp(p[0], q[0], (c - p[1]) / (q[1] - p[1]))] : []; })).sort((a, b) => a - b);
    section(w, K, range(xs.length / 2, (i) => [xs[2 * i], xs[2 * i + 1]]), y + c, z, up, color, slope, [[0, 1, 2, 3, 0]]);
  }, { layer });
}
const keepTurned = (rings, angle) => { const c = Math.cos(angle), n = Math.sin(angle); return rings.map((r) => r.map(([a, b]) => [a * c - b * n, a * n + b * c])); };

/** A stretch of tube on the axis, in the same two halves: k = 1 its inside, k = -1 its outside and the walls the plane has cut. */
function tube(w, K, { r0, r1, a, b, lo, hi, c: plane, color, slope, pinch, foot }) {
  const { g } = w, z0 = Math.max(a, lo), z1 = Math.min(b, hi), top = b <= hi, c = Math.max(plane, -r1), x0 = Math.sqrt(Math.max(0, r0 * r0 - c * c)), x1 = Math.sqrt(Math.max(0, r1 * r1 - c * c)), open = Math.asin(Math.min(1, -c / r1)), [u, v] = edges(w); if (z1 - z0 < 0.01) return null;
  const rim = (y0, y1) => { if (top && y1 - y0 > 0.01) g.with({ clip: [[-60, y0], [60, y0], [60, y1], [-60, y1]].map((p) => w.p([...p, b])) }, () => onPlane(w, [0, 0, b], () => g.poly([circle(r1, 64), circle(r0, 64)], { fill: shade(color, 0.16), stroke: K.edge, width: 1.1, rule: "evenodd" }))); };
  const skin = (from, to) => { if (to - from < 0.001) return; const ring = (z) => range(17, (i) => w.p([...polar(r1, lerp(from, to, i / 16)), z])), low = ring(z0), high = ring(z1); g.poly([...low, ...[...high].reverse()], { fill: g.linear(w.p([...polar(r1, u), z0]), w.p([...polar(r1, v), z0]), METAL(color)) }).line([...(from === u || x1 > 0.05 ? [[low[0], high[0]]] : []), ...(to === v || x1 > 0.05 ? [[low[16], high[16]]] : []), ...(a >= lo ? [low] : [])], { stroke: K.edge, width: 1.1, cap: "butt" }); };
  return (k, layer) => w.paint([0, 0, z1], () => {
    if (k > 0) { const l = w.p([-r0, 0, z0]), r = w.p([r0, 0, z0]); g.poly([l, r, ...range(25, (i) => w.p([...polar(r0, (i / 24) * Math.PI), z1]))], { fill: g.linear(l, r, [[0, shade(color, -0.62)], [0.5, shade(color, -0.3)], [0.8, shade(color, -0.05)], [1, shade(color, -0.4)]]) }); return rim(-0.3, 60); }
    skin(u, open - Math.PI); skin(-open, v); rim(c, 0);
    if (x1 < 0.05) return;
    section(w, K, x0 > 0.01 ? [[-x1, -x0], [x0, x1]] : [[-x1, x1]], c, z0, z1, color, slope, [[0, 3], [1, 2], ...(top ? [[2, 3]] : []), ...(foot ? [[0, 1]] : [])]);
    if (pinch > z0 && pinch < z1 && c > -4) for (const m of [-1, 1]) g.poly(range(13, (i) => w.p([m * (x0 - 1.3 * smooth(1 + c / 4) * Math.sin((i / 12) * Math.PI)), c, pinch - 3.5 + (i / 12) * 7])), { fill: shade(color, 0.42), stroke: K.edge, width: 1.2 });
  }, { layer });
}

/** The crown on its stem, with the small gold wheel that joins it to the side wheel. */
function setting(w, K, s, H, side) {
  const x = SIDE + 81 + 520 * off(s.set);
  slab(w, K, G18, { at: [x, 0, 2], h: 6, color: K.gold, angle: mesh(side, 36, 18, 0), layer: 0.96 }); shaft(w, K, x, 8, 16, 4.8, { top: true, layer: 0.97 });
  crown(w, K, { at: [x + 33, 0, 8], stem: 58, angle: -H * TAU * 1.2, layer: 2 });
}

/** The dial. For the reader's turn it is a ring that shows the wheels, with a dot for every place where the hands have met since then. The blue washes are the ground each hand has covered since the hour struck. */
function face(w, K, s, H, at, layer, turn) {
  const { g } = w, z = at[2], f = mod(H, 1), h = Math.floor(H) / 12, wash = (from, by, k) => g.wedge([0, 0], 183, rad(-90) + TAU * from, rad(-90) + TAU * (from + by * s.sweep), { fill: K.blue, alpha: k * (1 - smooth(part(f, 0.93, 1))) }), ring = s.open > 0.4;
  const v = { ...w, paint: (p, fn, o) => (w.paint(p, fn, { ...o, layer: layer + (o.layer - z) / 100 }), v) };
  dial(v, K, { at, r: 200, inner: ring ? 134 : 0 });
  v.paint([at[0], at[1], z + 5], () => onPlane(w, [at[0], at[1], z + 5], () => {
    if (s.sweep > 0.002) { wash(0, f, 0.2); wash(h, f / 12, 0.62); }
    if (!ring) g.circle([0, 0], 15, { fill: K.edge });
    if (turn && !s.run) MEET.forEach((T) => { const d = Math.min(Math.abs(s.h - T), 0.1); if ((T - START) * (T - s.h) < 0) g.circle(polar(187, TAU * (T / 12 - 0.25)), 5.2 * smooth(d / 0.1), { fill: K.blue, stroke: K.edge, width: 1 }); });
  }, true), { layer: z + 5.3 });
}

/** The way the turning takes, drawn as light: up the post, across the pinch, then up to one hand and by the detour to the other. */
function detour(w, K, s, t, H) {
  const p = s.path * (1 - smooth(part(s.dial, 0, 0.35))), { g } = w; if (p < 0.005) return;
  w.paint([0, 0, 0], () => g.flood(K.ground, { alpha: 0.32 * p }), { layer: 299 }); // the metal steps back so the light stands out
  const go = (a, b, pts, k, l) => { const q = part(p, a, b); if (q > 0.01) push(w, K, walk(rounded3(pts, 4), q), { thick: 2.1 * Math.min(1, q * 8), run: t * 30 * k, gap: 44, glow: 0.6, layer: 300 + l }); }, m = polar(150, clockwise(H)), h = polar(96, clockwise(H / 12));
  go(0, 0.6, [[0, 0, -62], [0, 0, 40], [-7, 0, 40], [-7, 0, 76], [...m, 76]], 1, 1);
  go(0.3, 0.5, [[0, 0, 40], [7, 0, 40], [7, 0, 5], [SIDE - 54, 0, 5]], 1, 2); go(0.5, 0.72, [[SIDE - 54, 0, 5], [SIDE, 0, 5], [SIDE, 0, 23], [57, 0, 23]], 1 / 3, 3); go(0.72, 1, [[57, 0, 23], [12, 0, 23], [12, 0, 58], [...h, 58]], 1 / 12, 4);
  const notes = g.env.tall || g.px > 0.5 ? [["1 hour", [-20, 0, -2], -6, g.env.tall ? 11 : 27], ["12 hours", [-40, 0, 18], 0, 14], ["3 hours", [SIDE + 27, 0, 0], 0, 14]] : [["turns in 1 hour", [-20, 0, 2], -8, 0], ["turns in 12 hours", [-34, 0, 17], -8, 12], ["turns in 3 hours", [SIDE + 28, 0, -1], 8, 12]];
  for (const [text, q, dx, dy] of notes) w.paint(q, () => g.label(text, add(w.p(q), [dx, dy], g.px), { size: 15, anchor: dx < 0 ? "end" : dx ? "start" : "middle", alpha: part(p, 0.8, 1) }), { layer: 400 });
}
/** Round the corners of a path in space. */
const rounded3 = (pts, by) => pts.flatMap((p, i) => {
  if (!i || i === pts.length - 1) return [p];
  const to = (q) => { const l = Math.hypot(...q.map((v, k) => v - p[k])), k = Math.min(by, l / 2) / l; return p.map((v, j) => v + (q[j] - v) * k); }, a = to(pts[i - 1]), b = to(pts[i + 1]);
  return range(9, (j) => { const u = j / 8; return p.map((v, k) => (1 - u) ** 2 * a[k] + 2 * u * (1 - u) * v + u * u * b[k]); });
});
/** 160 points along the first part of a path, up to the share k of its length. */
const walk = (pts, k) => { const at = [0]; pts.forEach((p, i) => i && at.push(at[i - 1] + Math.hypot(...p.map((v, j) => v - pts[i - 1][j])))); let i = 1; return range(160, (n) => { const d = (n / 159) * k * at.at(-1); while (i < pts.length - 1 && at[i] < d) i++; const u = (d - at[i - 1]) / (at[i] - at[i - 1] || 1); return pts[i].map((v, j) => lerp(pts[i - 1][j], v, u)); }); };
