// A nerve fiber cut open from top to bottom. Gates in its wall let sodium in, which opens the next gates: a wave that is made again at every step.
import { clamp, hash, lerp, mod, phase, range, smooth, TAU, through, unlerp } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { near, ribbon, track, wax } from "./parts.mjs";

// ---- One patch of nerve wall, solved with the equations Hodgkin and Huxley published in 1952. Everything that moves on this page reads from this table.
// v: charge inside, 0 at rest to 1 at the peak. m: sodium gates open. h: how locked they are. n: potassium gates open. Time in milliseconds.
const STEP = 0.05, WAVE = (() => {
  let V = -65, m = 0.053, h = 0.596, n = 0.318; const all = [], dt = 0.01, x = (u) => (Math.abs(u) < 1e-6 ? 1 : u / (1 - Math.exp(-u)));
  for (let i = 0; i < 2400; i++) {
    const t = i * dt, I = t < 0.6 ? 24 : 0;
    if (i % 5 === 0) all.push([V, m ** 3, h, n ** 4]);
    const am = x((V + 40) / 10), bm = 4 * Math.exp(-(V + 65) / 18), ah = 0.07 * Math.exp(-(V + 65) / 20), bh = 1 / (1 + Math.exp(-(V + 35) / 10)), an = 0.1 * x((V + 55) / 10), bn = 0.125 * Math.exp(-(V + 65) / 80);
    V += dt * (I - 120 * m ** 3 * h * (V - 50) - 36 * n ** 4 * (V + 77) - 0.3 * (V + 54.4)); m += dt * (am * (1 - m) - bm * m); h += dt * (ah * (1 - h) - bh * h); n += dt * (an * (1 - n) - bn * n);
  }
  const peak = Math.max(...all.map((r) => r[0])), pn = Math.max(...all.map((r) => r[3]));
  return all.map(([V, m3, h, n4]) => [(V + 65) / (peak + 65), clamp(m3 / 0.7), clamp((0.5 - h) / 0.38), clamp((n4 - 0.02) / (pn - 0.02))]);
})();
const REST = [0, 0, 0, 0], state = (ms) => { if (!(ms > 0)) return REST; const k = ms / STEP, i = Math.floor(k); return i >= WAVE.length - 1 ? REST : WAVE[i].map((a, j) => lerp(a, WAVE[i + 1][j], k - i)); };

// ---- The fiber, in its own small units. y runs down, so a wave from the toe climbs toward smaller y. One millisecond of the wave is MS units long.
const R = 150, T = 30, MS = 112, LOOP = 1330, PACE = 320, SET = 252, DONE = 11.6;
/** Milliseconds since the wave reached height y. A train of waves runs up by itself. None has got higher than s.limit yet. In play, the reader starts them. */
function since(y, s, env) {
  let ms = Infinity;
  if (y > s.limit) ms = Math.min(mod(y + PACE * env.t + s.off, LOOP), y - s.limit) / MS;
  if (env.hands) {
    const v = 430, ta = env.since?.below ?? Infinity, tb = env.since?.above ?? Infinity, A = Number.isFinite(ta) ? ta - Math.abs(END - y) / v : -1, B = Number.isFinite(tb) ? tb - Math.abs(y + END) / v : -1;
    let a = A, b = B;
    if (Number.isFinite(ta) && Number.isFinite(tb)) { const meet = ((tb - ta) * v) / 2; if (Math.abs(meet) < END) { if (y < meet) a = -1; else b = -1; } else if (Math.abs(ta - tb) - (2 * END) / v < (8 * MS) / v) { if (ta > tb) b = -1; else a = -1; } }
    const got = [a, b].filter((u) => u > 0); if (got.length) ms = (Math.min(...got) * v) / MS;
  }
  return ms;
}
const END = 410; // where the two needles stand in play
const oval = (c, rx, ry, n = 10) => range(n, (i) => [c[0] + rx * Math.cos((i / n) * TAU), c[1] + ry * Math.sin((i / n) * TAU)]);

/** A gate: two halves in the wall. open slides them apart. lock closes them again and swings a latch up across the seam from the inside. */
function gate(g, look, side, y, color, open, lock) {
  const x = side * (R + T / 2), w = T / 2 + 11, shut = lock == null ? 0 : smooth(clamp((lock - 0.35) / 0.5)), gap = 1.5 + 13 * open * (1 - shut);
  g.rect(x - T / 2, y - 37, T, 74, { fill: look.deep });
  for (const k of [-1, 1]) { const a = y + k * gap, b = y + k * (gap + 25); wax(g, through([[x - w, a + k * 5], [x - w + 7, a], [x + w - 7, a], [x + w, a + k * 5], [x + w - 2, b - k * 5], [x + w - 9, b], [x - w + 9, b], [x - w + 2, b - k * 5]], 4, true), color, { depth: 7, width: 1.3 }); }
  if (lock != null) { const a = 2.45 * (1 - shut), hip = [x - side * (w + 5), y + 20], tip = [hip[0] - side * 37 * Math.sin(a), hip[1] - 37 * Math.cos(a)], c = mix(color, look.muscle, 0.75); wax(g, ribbon([hip, tip], (u) => 6 + 2.4 * u, true), c, { depth: 5, width: 1.2 }); wax(g, oval(hip, 8.4, 8.4, 16), shade(c, -0.12), { depth: 4, width: 1.2 }); g.circle(hip, 2.6, { fill: look.edge }); }
}
/** The pump that puts everything back after a wave, one bit at a time: a round body with a narrow way through. */
function pump(g, look, side, y) {
  const x = side * (R + T / 2), c = mix(look.bone, look.muscle, 0.12);
  g.rect(x - T / 2, y - 27, T, 54, { fill: look.deep });
  for (const k of [-1, 1]) wax(g, through([[x - 22, y + k * 7], [x, y + k * 11], [x + 22, y + k * 7], [x + 23, y + k * 15], [x + 13, y + k * 23], [x - 13, y + k * 23], [x - 23, y + k * 15]], 5, true), c, { depth: 6, width: 1.2 });
}
/** Where an ion is: at home until u leaves 0, through the hole at `hole`, and at its place on the other side when u is 1. */
const pass = (home, hole, far, side, out, u) => { const a = [side * (R + (out ? -16 : T + 16)), hole], b = [side * (R + (out ? T + 16 : -16)), hole], L = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; return u < 0.35 ? L(home, a, smooth(u / 0.35)) : u < 0.6 ? L(a, b, (u - 0.35) / 0.25) : L(b, far, 1 - (1 - (u - 0.6) / 0.4) ** 2); };

function fiber(g, look, s, env, y0, y1) {
  const wall = mix(look.bone, look.muscle, 0.42), at = (y) => state(since(y, s, env)), n = clamp(Math.ceil((y1 - y0) / 22), 24, 170), inside = shade(look.deep, 0.02), hot = shade(look.nerve, 0.04), px = g.px;
  const col = range(n + 1, (i) => at(lerp(y0, y1, i / n))[0]);
  g.rect(-R, y0, 2 * R, y1 - y0, { fill: g.linear([0, y0], [0, y1], col.map((v, i) => [i / n, mix(inside, hot, clamp(v) * 0.92)])) });
  g.rect(-R, y0, 2 * R, y1 - y0, { fill: g.linear([-R, 0], [R, 0], [[0, alpha(look.deep, 0.72)], [0.3, alpha(look.deep, 0.1)], [0.62, alpha(look.deep, 0)], [1, alpha(look.deep, 0.62)]]) }); // it is round, so the sides fall into shade
  // every wave carries its own light, also the ones that are a little way off the page
  const far = R * 2.5, d = 20, up = range(Math.ceil((y1 - y0 + 2 * far) / d) + 3, (i) => at(y0 - far + (i - 1) * d)[0]);
  for (let i = 1; i < up.length - 1; i++) { const [a, b, c] = [up[i - 1], up[i], up[i + 1]]; if (b > 0.3 && b > a && b >= c) g.glow([0, y0 - far + (i - 1 + (0.5 * (a - c)) / (a - 2 * b + c)) * d], far, look.nerve, 0.42 * clamp((b - 0.3) * 2)); }
  // the wall: two rows of fat, heads out and tails in
  const sharp = 1 - phase(px, 3.4, 5.4), fine = sharp > 0, holes = (y, side) => { const u = mod(y - (side > 0 ? 0 : SET / 2), SET); return u < 40 || u > SET - 40 || (u > 40 && u < SET / 2 + 40); };
  for (const side of [-1, 1]) {
    const a = side * R, b = side * (R + T); g.rect(Math.min(a, b), y0, T, y1 - y0, { fill: shade(wall, lerp(-0.12, -0.5, sharp)) });
    if (fine) g.with({ alpha: sharp }, () => { const heads = [], tails = [], d = 14, m = px < 0.9 ? 22 : 10; for (let y = Math.floor(y0 / d) * d; y < y1 + d; y += d) if (!holes(y, side)) { heads.push(oval([a + side * 3, y], 6.6, 6.6, m), oval([b - side * 3, y], 6.6, 6.6, m)); for (const e of [-3, 3]) tails.push([[a + side * 8, y + e * 0.7], [a + side * 14, y + e]], [[b - side * 8, y + e * 0.7], [b - side * 14, y + e]]); } if (heads.length) g.line(tails, { stroke: shade(wall, 0.05), width: 1, alpha: 0.8 }).poly(heads, { fill: wall, stroke: look.edge, width: 0.9 }); });
    if (sharp < 1) g.line([[[a, y0], [a, y1]], [[b, y0], [b, y1]]], { stroke: look.edge, width: 1.2, alpha: 1 - sharp });
  }
  if (fine) g.with({ alpha: sharp }, () => details(g, look, s, env, y0, y1, at));
}
function details(g, look, s, env, y0, y1, at) {
  // the charge along the inside of the wall. A minus grows an upright and becomes a plus as the wave comes by
  const bars = [], ups = []; for (let y = Math.floor(y0 / 42) * 42; y < y1 + 42; y += 42) for (const side of [-1, 1]) { const x = side * (R - 58), v = clamp(at(y)[0] * 1.6 - 0.2); bars.push([[x - 8, y], [x + 8, y]]); if (v > 0.04) ups.push([[x, y - 8 * v], [x, y + 8 * v]]); }
  g.line(bars, { stroke: look.ink, width: 2, alpha: 0.75 }); if (ups.length) g.line(ups, { stroke: look.ink, width: 2, alpha: 0.75 });
  // gates and what goes through them, one set after another up both walls
  const gold = shade(look.nerve, 0.22), gray = mix(look.vein, look.bone, 0.18), salt = [], pots = [];
  for (let k = Math.floor(y0 / SET) - 1; k <= y1 / SET + 1; k++) for (const side of [-1, 1]) {
    const y = k * SET + (side > 0 ? 0 : SET / 2); if (y < y0 - 260 || y > y1 + 260 || Math.abs(y) > H) continue; const id = k * 2 + (side > 0 ? 1 : 0) + 400, ms = since(y, s, env), [, open, lock] = state(ms), yp = y + SET / 4, yk = y + SET / 2, mk = since(yk, s, env), jig = (i, w) => w * Math.sin(env.t * (1.1 + hash(i, 4)) + hash(i, 5) * 9);
    gate(g, look, side, y, look.nerve, open, lock); pump(g, look, side, yp); gate(g, look, side, yk, look.vein, state(mk)[3], null);
    for (let j = 0; j < 13; j++) { // sodium: eight of thirteen go in, and long after the wave a pump puts them back out
      const i = id * 13 + j, home = [side * (R + T + 34 + 128 * hash(i, 1)), y + (hash(i, 2) - 0.5) * SET * 1.05], far = [side * (R - 26 - 116 * hash(i, 3)), y + (hash(i, 6) - 0.6) * 190], go = j < 8 ? unlerp(1.06 + j * 0.05, 1.78 + j * 0.05, ms) : 0, back = unlerp(5.6 + j * 0.4, 8 + j * 0.4, ms);
      const p = ms < DONE && go > 0 ? (back > 0 ? pass(far, yp, home, side, true, clamp(back)) : pass(home, y, far, side, false, clamp(go))) : home; salt.push([p[0] + jig(i, 3), p[1] + jig(i + 7, 3)]);
    }
    pots.push([side * (R + T + 30 + 60 * hash(id, 21)) + jig(id, 4), yk + 34 * (hash(id, 22) - 0.5) + jig(id + 3, 4)]); // a little has always leaked out
    for (let j = 0; j < 6; j++) { const i = id * 17 + j, home = [side * (R - 24 - 112 * hash(i, 8)), yk + (hash(i, 9) - 0.5) * 210], far = [side * (R + T + 36 + 90 * hash(i, 10)), yk + (hash(i, 11) - 0.6) * 90], go = j < 4 ? unlerp(1.9 + j * 0.3, 3.1 + j * 0.3, mk) : 0, back = unlerp(6.4 + j * 0.6, 8.8 + j * 0.6, mk); const p = mk < DONE && go > 0 ? (back > 0 ? pass(far, yp, home, side, false, clamp(back)) : pass(home, yk, far, side, true, clamp(go))) : home; pots.push([p[0] + jig(i, 3), p[1] + jig(i + 7, 3)]); }
  }
  for (const [list, c, r] of [[pots, gray, 10], [salt, gold, 9]]) g.poly(list.map((p) => oval([p[0] + 1, p[1] + 1.6], r + 1.4, r + 1.4, g.px < 0.9 ? 30 : 14)), { fill: look.edge }).poly(list.map((p) => oval(p, r, r, g.px < 0.9 ? 30 : 14)), { fill: c }).poly(list.map((p) => oval([p[0] - r * 0.28, p[1] - r * 0.34], r * 0.34, r * 0.26, 8)), { fill: shade(c, 0.6) }).line(list.flatMap((p) => [[[p[0] - r * 0.5, p[1] + r * 0.1], [p[0] + r * 0.5, p[1] + r * 0.1]], [[p[0], p[1] - r * 0.4], [p[0], p[1] + r * 0.6]]]), { stroke: look.edge, width: 1.3, alpha: 0.85 });
}
/** A glass needle, its tip on the wall. */
function needle(g, look, y, k, t) {
  const poke = t < 0.35 ? Math.sin((t / 0.35) * Math.PI) * 16 : 0, tip = R + T + 4 - poke + (1 - k) * 900, glass = mix(look.vein, look.bone, 0.35);
  g.poly([[tip, y - 3], [tip + 150, y - 17], [tip + 3200, y - 60], [tip + 3200, y + 60], [tip + 150, y + 17], [tip, y + 3]], { fill: alpha(glass, 0.34), stroke: glass, width: 1.6 }).line([[tip + 14, y - 1.6], [tip + 150, y - 9], [tip + 3200, y - 40]], { stroke: shade(glass, 0.6), width: 2.2 });
}

// ---- The leg, side view, in units of about 0.7 mm. The nerve runs dead straight past y = 210, and that is where we look inside.
const K = 1 / 34, SPOT = 210, WATER = 640, H = 118 / K;
const NERVE = [...through([[134, 652], [120, 622], [88, 566], [50, 498], [20, 436], [3, 384], [0, 350], [0, 330]], 9), [0, 210], ...through([[0, 90], [0, 70], [-8, 0], [-26, -80], [-34, -220], [-34, -420], [-34, -640], [-34, -860]], 9)], PATH = track(NERVE);
const LEG = through([[112, -900], [122, -620], [112, -380], [92, -190], [92, -110], [84, -50], [62, 20], [60, 130], [48, 270], [42, 352], [58, 420], [90, 486], [120, 546], [140, 596], [153, 632], [159, 660], [152, 680], [136, 686], [120, 674], [108, 650], [94, 634], [74, 624], [52, 600], [30, 560], [4, 524], [-28, 500], [-52, 476], [-60, 448], [-48, 408], [-34, 360], [-42, 290], [-74, 160], [-74, 60], [-52, -40], [-66, -160], [-108, -380], [-132, -640], [-134, -900]], 8, true);
const NEXT = through([[126, 560], [150, 604], [170, 640], [173, 660], [161, 668], [146, 650]], 6, true), NAIL = through([[146, 632], [153, 642], [158, 658], [156, 668], [149, 660], [144, 646]], 6, true);
const ENDS = [[[134, 652], [141, 662], [150, 668]], [[134, 652], [138, 667], [139, 679]], [[132, 648], [128, 663], [128, 675]], [[128, 638], [138, 644], [147, 650]], [[126, 634], [120, 648], [118, 660]]].map((q) => through(q, 5));
function foot(g, look, rim) {
  wax(g, NEXT, shade(look.body, -0.14), { depth: 9, steps: 4, width: 1.6, edge: rim, light: 0.6 }); wax(g, LEG, look.body, { depth: 26, steps: 6, width: 2, edge: rim, light: 0.55, dark: 0.8 });
  g.line([[[126, 598], [136, 610], [142, 624]], [[104, 634], [112, 626], [116, 614]], [[-26, 446], [-14, 446], [-5, 434]] ].map((q) => through(q, 6)), { stroke: rim, width: 1.4, alpha: 0.8 });
  g.poly(NAIL, { fill: mix(look.body, look.bone, 0.34), stroke: rim, width: 1 });
}
function leg(g, look, s, env, far) {
  const rim = mix(look.body, look.muscle, 0.5), t = env.t, [x0, , x1, y1] = env.view, wet = y1 > WATER - 110, sheen = mix(look.vein, look.bone, 0.45), C = [138, WATER], under = [[x0 - 10, WATER], [99, WATER], [109, WATER + 4], [130, WATER + 7], [153, WATER + 5], [171, WATER], [x1 + 10, WATER], [x1 + 10, y1 + 400], [x0 - 10, y1 + 400]];
  const cord = (a = 1) => { const P = (d) => NERVE.map(([x, y]) => [x - d, y]); g.with({ alpha: a }, () => { g.line([NERVE, ...ENDS], { stroke: look.edge, thick: 2.2 + 2 * g.px, cap: "round" }).line(NERVE, { stroke: look.edge, thick: 10.6 + 2 * g.px, cap: "round" }); for (const [d, w, c] of [[0, 10.6, -0.42], [0.8, 8.8, -0.24], [1.5, 6.6, -0.08], [2.2, 4.2, 0.1], [2.8, 1.5, 0.45]]) g.line(P(d), { stroke: shade(look.nerve, c), thick: w, cap: "round" }); g.line(ENDS, { stroke: shade(look.nerve, 0.05), thick: 2.2, cap: "round" }); }); };
  if (wet) {
    // still water, seen from just above it: it takes the light in the distance and goes dark toward us
    const far0 = WATER - 74; g.rect(x0 - 10, far0, x1 - x0 + 20, y1 - far0 + 20, { fill: g.linear([0, far0], [0, WATER + 200], [[0, alpha(look.vein, 0)], [0.2, alpha(look.vein, 0.26)], [0.42, alpha(look.vein, 0.2)], [1, alpha(look.vein, 0.06)]]) });
    g.with({ clip: under }, () => {
      g.with({ alpha: 0.42 }, () => g.with({ at: [0, 2 * WATER + 4], scale: [1, -1] }, () => { foot(g, look, rim); cord(0.7); }));
      g.rect(x0 - 10, WATER, x1 - x0 + 20, y1 - WATER + 420, { fill: g.linear([0, WATER], [0, WATER + 190], [[0, alpha(look.ground, 0.1)], [1, look.ground]]) });
      g.with({ alpha: 0.5 }, () => foot(g, look, rim));
    });
    const rings = []; for (let i = 0; i < 5; i++) { const u = mod(i / 5 + t * 0.08, 1), r = 24 + 300 * u ** 0.85; rings.push([C[1] + 1, r, 0.8 * Math.sin(Math.PI * u) ** 0.8]); }
    for (const [y, r, a] of rings) g.ellipse([C[0], y + 2.6], r, r * 0.19, { stroke: look.deep, thick: 2.6, alpha: a * 0.7 }).ellipse([C[0], y], r, r * 0.19, { stroke: sheen, thick: 1.5, alpha: a });
  }
  const dry = () => foot(g, look, rim);
  if (wet) { g.with({ clip: [[x0 - 10, -4000], [x1 + 10, -4000], [x1 + 10, WATER], ...under.slice(1, 6).reverse(), [x0 - 10, WATER]] }, dry); g.line(through(under.slice(1, 6), 5), { stroke: sheen, thick: 1.3, cap: "round", alpha: 0.6 }); } else dry();
  cord();
  if (far > 0.01) for (let k = 0; k < 4; k++) { // the waves, all the same size wherever they are
    const d = mod(t * 190 + 40 + (k * PATH.L) / 4, PATH.L), seg = range(13, (i) => PATH.at(d - 34 + i * 5.6).p), a = far;
    g.glow(PATH.at(d).p, 78, look.nerve, 0.75 * a); for (let i = 7; i > 0; i--) g.line(seg, { stroke: look.nerve, thick: 8 + i * 4, alpha: 0.06 * a, blend: "screen" }); g.line(seg, { stroke: shade(look.nerve, 0.72), thick: 9, alpha: a });
  }
}
const f = (x, y, w, h) => [x * K, SPOT + y * K, w * K, h * K];

export default {
  ask: "A signal from your toe runs a meter up your leg without fading. What keeps it going?",
  live: true, still: 1.6,
  opening: { off: 0, limit: -2600, needles: 0 },
  frame: f(-330, -400, 660, 800), tall: f(-330, -430, 660, 860),
  title: { set: { off: -190 }, frame: f(-340, -330, 680, 660), tall: f(-340, -400, 680, 800), at: "bl", room: [0.53, 0, 1.03, 1] },
  beats: [
    { say: "Your toe touches cold water. A signal starts in a nerve fiber, a living thread thinner than a hair, and runs up the leg.", at: "l", set: { off: 110 }, frame: [-120, 336, 330, 400], tall: [-116, 270, 320, 460] },
    { say: "Cut the fiber open. Sodium, one half of table salt, crowds outside with its plus charge, and its gates are shut. Gray bits of potassium leak out and take their plus with them, so the inside is left minus.", at: "l", set: { limit: 1100 }, frame: f(-340, -330, 680, 660), tall: f(-330, -430, 660, 860) },
    { say: "When a signal comes, a gate opens and sodium rushes in. That stretch of the inside flips from minus to plus.", at: "r", set: { off: 322 }, frame: f(20, -150, 330, 300), tall: f(6, -250, 344, 500) },
    { say: "That plus charge pulls the next gates open, and sodium rushes in there too. Each stretch sets off the next with its own sodium, like a row of dominoes.", at: "r", set: { off: 390 }, frame: f(-370, -480, 740, 960), tall: f(-360, -540, 720, 1080) },
    { say: "Behind the wave, a latch holds each gate shut for a moment, so the wave can't turn back. Potassium leaves through blue gates of its own, and the inside is minus again.", at: "l", set: { off: 560 }, frame: f(-345, -650, 330, 300), tall: f(-350, -750, 344, 500) },
    { say: "Every stretch makes the wave again, so it arrives at full strength.", size: "l", at: "r", room: [0, 0, 1, 1], set: { limit: 2600 }, frame: [-230, -440, 460, 1300], tall: [-200, -440, 480, 1260] },
  ],
  play: { say: "Poke both ends, and try to get two waves past each other. Behind each one, the gates are latched.", at: "l", set: { limit: 2600, needles: 1 }, room: [0.33, 0, 0.75, 1], frame: f(-340, -620, 680, 1240), tall: f(-330, -640, 680, 1280) },
  buttons: [{ name: "below", label: "Poke the lower end", from: 7, lasts: 8, says: "A wave runs up from the lower end. If it meets another, both stop" }, { name: "above", label: "Poke the upper end", from: 7, lasts: 8, says: "A wave runs down from the upper end. If it meets another, both stop" }],
  strip: [1, 3, 4, 6],
  draw(g, s, env) {
    const { look } = env, zoom = env.px / K, far = phase(zoom, 6, 20);
    leg(g, look, s, env, far);
    if (zoom < 5.6 && near(env, -14, SPOT - 118, 14, SPOT + 118)) {
      const y0 = Math.max(-H, (env.view[1] - SPOT) / K - 40), y1 = Math.min(H, (env.view[3] - SPOT) / K + 40);
      g.with({ alpha: 1 - phase(zoom, 3.6, 5.6) }, () => {
        // close to the fiber we are inside the leg, where all is dark
        g.rect(env.view[0] - 1, env.view[1] - 1, env.view[2] - env.view[0] + 2, env.view[3] - env.view[1] + 2, { fill: look.ground, alpha: 1 - phase(zoom, 3.5, 5.2) });
        g.with({ at: [0, SPOT], scale: K }, () => { fiber(g, look, s, env, y0, y1); if (s.needles > 0.01) { needle(g, look, END, phase(s.needles, 0.5, 1), env.since?.below ?? 9); needle(g, look, -END, phase(s.needles, 0.6, 1), env.since?.above ?? 9); } });
      });
    }
  },
  notes: {
    answer: "The fiber makes it again at every step. Gates in its wall let sodium rush in, and that charge opens the next gates along. Each stretch uses its own store of sodium, the way each domino falls with its own weight. So the wave arrives at full size, however far it has come. The wave is called a nerve impulse, or an action potential.",
    meet: [
      ["A stubbed toe", "You feel the bump first and the pain about a second later. Touch travels in fast, wrapped fibers. Much of the pain comes in bare ones, at about 1 meter per second."],
      ["The dentist", "A numbing shot plugs the sodium gates, so the wave stops at the numb stretch. Pufferfish poison plugs them too, and a very small amount can stop the nerves that work the breathing muscles."],
      ["A hungry brain", "The cream-colored parts of the wall are pumps. After each wave they put the sodium back outside, and that takes a large share of the energy your brain uses."],
      ["Squid", "One of its nerve fibers can be a millimeter thick. Alan Hodgkin and Andrew Huxley worked out the wave on it and published it in 1952. This page runs on their equations."],
    ],
    number: ["120 m/s", "About the top speed of a nerve signal, in fibers wrapped in fat. The wave in them jumps from gap to gap. A real wave is far longer for its width than the one drawn here."],
    wrong: ["A nerve carries a signal the way a copper wire carries electricity.", "A signal sent down a long wire gets weaker as it goes. In a nerve the charge crosses the wall in place, step after step, and the signal is rebuilt each time."],
    about: { name: "Action potential", wiki: "https://en.wikipedia.org/wiki/Action_potential" }, see: ["body/synapse", "body/reflex", "electricity/circuit", "electricity/battery"],
  },
};
