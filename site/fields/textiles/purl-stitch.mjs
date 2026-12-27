// A purl and a knit stitch are one loop seen from two sides. The cloth here has real depth: every loop is a path in space, so turning it over turns bumps into Vs by itself.
import { clamp, lerp, phase, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { R } from "./parts.mjs";
import { slices } from "./_purl-stitch.mjs";
import { ropes } from "./_rope.mjs";

const W = 54, UP = 40, H = UP * 0.86, D = R * 1.04, COLS = 11, ROWS = 28, FAR = 2400, N = 14; // a stitch across, a row up, the height and depth of a loop
const BLUE = 4, AGAIN = 18, GEM = 20; // the blue row the story follows, the one that crosses the diamond higher up, and the middle of the diamond
/** Loops pushed to the front on this side. Everywhere else they are pushed to the back. Together they make a diamond. */
const front = (c, r) => Math.abs(c - 5) + Math.abs(r - GEM) * 0.73 <= 4.2;
const sign = (c, r) => (c >= 0 && c < COLS && r < ROWS && front(c, r) ? -1 : 1);

/** One stitch, t from 0 to 1, in the space of the cloth: [x across, y down, z toward the reader, whether it is a foot, which way its loop was pushed]. made says how far the blue loops have been pushed through. */
function stitch(c, r, t, made) {
  const q = t * TAU, k = sign(c, r), next = sign(t < 0.5 ? c - 1 : c + 1, r), own = k === next ? k : lerp((k + next) / 2, k, smooth(Math.min(t, 1 - t) * 7)), above = r + 1 < ROWS ? sign(c, r + 1) : k, side = above === k ? own : lerp(own, above, smooth(clamp((0.26 - Math.abs(t - 0.5)) / 0.16))), low = Math.max(0, Math.cos(q)); // the top of a loop lies where the loop above it pulls it
  if (r !== BLUE) return [(c + t - COLS / 2) * W + 0.215 * W * Math.sin(2 * q), -(r * UP + H * (1 - Math.cos(q))), side * D * Math.cos(2 * q) * (1 + 0.18 * low), low, side];
  const g = smooth(clamp(made - (COLS - 1 - c))), e = g * (1 - Math.cos(q)), done = phase(g, 0.72, 1), wait = smooth(clamp(COLS - made - (c + t) + 0.5)); // e: how high this bit of yarn stands, in loop heights
  const z = lerp(D * Math.cos(Math.PI * Math.min(e, 1)) - 17 * Math.sin(Math.PI * g) * smooth(e - 0.3), D * Math.cos(2 * q), done);
  return [(c + t - COLS / 2) * W + 0.215 * W * Math.sin(2 * q) * g, -(r * UP + H * e), (z + wait * 9) * (1 + 0.18 * low), low, side]; // the feet lie a little further forward than the tops
}
const row = (r, made) => { const p = []; for (let c = 0; c < COLS; c++) for (let i = 0; i < N; i++) p.push(stitch(c, r, i / N, made)); p.push(stitch(COLS - 1, r, 1, made)); return r % 2 ? p.reverse() : p; };
const rows = (a, b) => { const out = []; for (let r = a; r <= b; r++) { const l = row(r, 0); if (out.length) { const p = out.at(-1), q = l[0], e = r % 2 ? 1 : -1; for (let i = 1; i < 6; i++) { const u = i / 6; out.push([lerp(p[0], q[0], u) + e * W * 0.32 * Math.sin(u * Math.PI), lerp(p[1], q[1], u), lerp(p[2], q[2], u), 0, p[4]]); } } out.push(...l); } return out; };
const upto = (p, k) => { const i = Math.floor(k); if (i >= p.length - 1) return p; const f = k - i; return [...p.slice(0, i + 1), range(5, (j) => lerp(p[i][j], p[i + 1][j], f))]; };
const PER = COLS * N + 6, flat = (p) => p.reduce((l, q, i) => l + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0), LONG = flat(rows(0, 1)) - flat(row(1, 0)); // points and yarn in one row and its turn

/** How far the cloth is turned at this height, in degrees. Halfway over, its top is ahead and its bottom behind, so it twists like a ribbon and shows both sides. */
const core = (s) => lerp(-275, -838, phase(s.up, 7, 23)), turned = (s, y) => s.turn + 75 * Math.max(0, Math.sin(rad(s.turn))) * Math.sin((clamp((core(s) - y) / 230, -1, 1) * Math.PI) / 2);
/** From the cloth to the page: turned, tipped toward the reader, and a little larger where it is near. Gives [x, y, how near]. */
const eye = (s, cy) => { const b = rad(s.tip), cb = Math.cos(b), sb = Math.sin(b); return ([x, y, z]) => { const a = rad(turned(s, y)), ca = Math.cos(a), sa = Math.sin(a), X = x * ca + z * sa, Z = z * ca - x * sa, dy = y - cy, Y = dy * cb + Z * sb, Q = Z * cb - dy * sb, k = FAR / (FAR - Q); return [X * k, cy + Y * k, Q]; }; };
const mid = (env) => (env.view[1] + env.view[3]) / 2;
let kept = {};
function fabric(s, look, view, cy) {
  const lo = clamp(Math.floor((-view[3] - 110) / UP), 0, ROWS), from = lo < 4 ? 0 : lo, hi = clamp(Math.ceil((-view[1] + 40) / UP), 0, ROWS - 1), key = [s.turn, s.tip, s.shade, s.made, s.up, s.tail, cy, lo, hi].map((v) => v.toFixed(3)).join();
  if (kept.key === key) return kept.list;
  const to = eye(s, cy), list = [], put = (pts, color, start) => { // bumps lie in their own shade, and cloth that turns away from the light on the left gets darker
    const tones = pts.map((p) => { const a = rad(turned(s, p[1])), c = Math.cos(a), f = clamp(c * 5, -1, 1); return 0.02 - 0.1 * s.shade * (p[4] ?? 0) * f - 0.42 * Math.max(0, Math.sin(a)) * f; }); list.push({ pts: pts.map(to), color, start, tone: (i) => { const k = Math.min(tones.length - 2, Math.floor(i)); return lerp(tones[k], tones[k + 1], i - k); } });
  };
  const wool = (a, b) => { const c = Math.max(a, from), d = Math.min(b, hi), n = (BLUE + 1 + s.up - c) * PER; if (c <= d && (a < BLUE || n > 1)) put(a < BLUE ? rows(c, d) : upto(rows(c, d), n), look.wool, c * LONG); };
  const blue = (r, made, tail) => { if (r < lo || r > hi || (r > BLUE && BLUE + s.up < r + 1)) return; const l = row(r, made), p = l[0], q = l.at(-1), m = r % 2 ? 1 : -1, end = (e, d) => range(12, (i) => { const u = (i + 1) / 12; return [e[0] + d * tail * u, e[1] + 0.004 * clamp((300 - tail) / 240) * (tail * u) ** 2, lerp(e[2], 0, i / 11), 0, 0]; }); put([...end(p, m).reverse(), ...l, ...end(q, -m)], look.yarn, 0); };
  wool(0, BLUE - 1); wool(BLUE + 1, AGAIN - 1); wool(AGAIN + 1, ROWS - 1); blue(BLUE, s.made, s.tail); blue(AGAIN, COLS, 60);
  kept = { key, list }; return list;
}

const curve = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))), frames = new WeakMap(), near = {};
/** Close up, every yarn is drawn round, with its strands winding along it. Only the stretches in sight are worked out. */
function round(g, look, list, many) {
  const v = g.env.view.map((e, i) => (i < 2 ? Math.floor(e / 30) : Math.ceil(e / 30)) * 30), m = R * 4, key = v.join(), was = near[many]; if (was?.list === list && was.key === key) return ropes(g, look, was.out, { shadow: 7, many });
  const out = []; for (const y of list) {
    const P = y.pts, n = P.length; let W = frames.get(P); if (!W) { // how the winding turns along the whole yarn, so that it stays put while the page moves
      const run = [0], F = []; let f = [0, 0, 1]; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], t = [0, 1, 2].map((d) => b[d] - a[d]), l = Math.hypot(...t) || 1, k = (f[0] * t[0] + f[1] * t[1] + f[2] * t[2]) / (l * l), q = f.map((e, d) => e - k * t[d]), w = Math.hypot(...q) || 1; f = q.map((e) => e / w); F.push(f); if (i) run.push(run[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); }
      frames.set(P, (W = { run, F })); }
    const on = P.map((p) => p[0] > v[0] - m && p[0] < v[2] + m && p[1] > v[1] - m && p[1] < v[3] + m);
    for (let i = 0; i < n - 1; i++) { if (!on[i] && !on[i + 1]) continue; let j = i; while (j < n - 1 && (on[j] || on[j + 1])) j++;
      const pts = [], start = W.run[i], per = (W.run[j] - start) / (j - i); for (let k = i; k < j; k++) for (let u = 0; u < 4; u++) pts.push([0, 1, 2].map((e) => curve(P[Math.max(0, k - 1)][e], P[k][e], P[k + 1][e], P[Math.min(n - 1, k + 2)][e], u / 4))); pts.push(P[j]);
      const i0 = i; out.push({ pts, color: y.color, first: W.F[i], start: y.start + start, tone: (s) => y.tone(clamp(i0 + s / per, 0, n - 1)) }); i = j; }
  }
  near[many] = { list, key, out }; return ropes(g, look, out, { shadow: 7, many });
}

export default {
  ask: "Why is one side of a sweater smooth and the other side bumpy?",
  opening: { turn: 0, tip: 0, shade: 0, made: COLS, up: 7, tail: 60 },
  frame: [-280, -440, 560, 450], tall: [-215, -440, 430, 450],
  title: { set: { up: 23, tail: 700 }, frame: [-297, -300, 250, 200], tall: [-300, -390, 230, 380], room: [0.575, 0, 1.03, 1], at: "bl" },
  beats: [
    { say: "Blue yarn lies across a row of open loops, in front of the next one.", at: "tl", set: { made: 5, up: 0, tail: 700 }, frame: [-118, -240, 236, 126], tall: [-70, -240, 140, 170] },
    { say: "Push a bend of it through that loop, from the front to the back. It comes up behind.", at: "tl", set: { made: 5.6, up: 0, tail: 700, turn: -24, tip: 38 }, frame: [-74, -244, 150, 94], tall: [-58, -246, 116, 140] },
    { say: "The pale loop's top stays in front, and so does the blue yarn below it. Together they stick out as a bump, called a purl.", at: "tr", set: { up: 0, tail: 700 }, frame: [-90, -240, 180, 104], tall: [-60, -240, 120, 150] },
    { say: "Row after row, the bumps line up in ridges.", at: "l", set: {}, frame: [-318, -530, 500, 420], tall: [-190, -530, 380, 520] },
    { say: "Twist the cloth.\nEvery bump is\nthe back of a V.", at: "r", size: "l", set: { turn: 90 }, frame: [-300, -540, 600, 560], tall: [-285, -560, 570, 620] },
    { say: "On this side the loops come toward you, and each one shows its two smooth sides as a V. From here it is called a knit stitch.", at: "r", set: { turn: 180 }, frame: [-12, -322, 350, 262], tall: [-140, -400, 280, 390] },
    { say: "When all the loops are pushed to one side, that side shows only Vs and the other only bumps. Push some the other way, as the blue yarn does here, and bumps draw a diamond.", at: "l", set: { turn: 180, up: 23, shade: 1 }, frame: [-325, -1170, 650, 660], tall: [-300, -1175, 600, 720] },
  ],
  play: { say: "Turn the cloth until the diamond is smooth and everything around it is bumpy.", at: "r", set: { turn: 104, up: 23, shade: 1 }, frame: [-325, -1170, 650, 660], tall: [-290, -1250, 580, 640] },
  handles: [{ key: "turn", min: 0, max: 180, label: "How far the cloth is turned, in degrees", from: 8, value: (s) => `Turned ${Math.round(s.turn)} degrees. ${s.turn < 60 ? "The bumpy side faces you, and the diamond in it is smooth" : s.turn > 120 ? "The smooth side faces you, and the diamond in it is bumpy" : "The cloth is twisted and shows some of both sides"}`, at: (s, env) => eye(s, mid(env))([(-COLS / 2) * W - 8, core(s), 0]).slice(0, 2) }],
  draw(g, s, env) {
    const { look } = env, list = fabric(s, look, env.view, mid(env)), q = R / g.px, a = smooth(clamp((q - 12) / 2.4)), b = smooth(clamp((q - 34.5) / 3)); // the nearer, the more care. On the way in, one way of drawing melts into the next
    if (a < 1) slices(g, look, list); if (a > 0 && b < 1) g.with({ alpha: a }, () => round(g, look, list, true)); if (b > 0) g.with({ alpha: b }, () => round(g, look, list, false));
  },
  notes: {
    answer: "Both sides show the same loops. When a loop is pushed through the one below it from front to back, the old loop's top stays in front, with the new yarn below it. Together they make a bump, called a purl. From behind, the new loop comes toward you and shows its two sides as a V, called a knit stitch.",
    meet: [
      ["Inside a T-shirt", "T-shirt cloth is knitted too. With a magnifying glass you can see tiny Vs on the outside and rows of purl bumps on the inside."],
      ["A beginner's scarf", "Knit every row and both sides come out in ridges. The work is turned around after each row, so every second row shows its back."],
      ["Fishermen's sweaters", "The ganseys of the British coast are often a single dark blue. Their ladders, zigzags and diamonds are drawn only with knit and purl."],
    ],
    number: ["180°", "How far you have to turn a purl stitch to make it a knit stitch."],
    wrong: ["Purl is a different stitch, with its own kind of loop.", "It is the knit stitch seen from behind. One pull of yarn makes both at once, one on each side of the cloth."],
    about: { name: "Purl stitch", wiki: "https://en.wikipedia.org/wiki/Purl_stitch" }, see: ["textiles/knit-stitch", "textiles/rib", "textiles/ladder"],
  },
};
