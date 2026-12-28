// A small network that really learns: nine numbers on lacquered discs, a guess on a brass rule, and 21 knobs on the threads between them.
// Light runs forward and makes a guess. The miss runs back through the same threads, and its width on a thread is the blame that thread carries.
import { clamp, lerp, phase, range, smooth, polar, rad, add } from "../../engine/math.mjs";
import { mix, shade, alpha } from "../../engine/color.mjs";
import { board, dial, missBar } from "./parts.mjs";

// ---- The network: three numbers in, two rows of three, one guess. W[layer][to][from] is a knob.
const IN = [0.36, 0.99, 0.36], RATE = 0.6, ROUNDS = 14;
const START = [[[0.53, -0.75, 0.7], [0.67, -0.26, 0.95], [-0.99, 0.99, -0.85]], [[0.37, 0.28, -0.9], [-1.09, -0.42, 0.48], [0.67, 0.48, -0.85]], [[0.64, -0.39, 0.49]]];
/** Forward: every disc's number. Backward: every disc's blame. The guess is a chance, so its blame is the plain distance between guess and answer. */
function run(W, answer) {
  const A = [IN], B = [];
  W.forEach((M, l) => A.push(M.map((row) => { const z = row.reduce((s, k, i) => s + k * A[l][i], 0); return l < 2 ? Math.tanh(z) : 1 / (1 + Math.exp(-2 * z)); })));
  B[3] = [A[3][0] - answer];
  for (let l = 2; l >= 0; l--) B[l] = A[l].map((a, i) => W[l].reduce((s, row, j) => s + row[i] * B[l + 1][j], 0) * (l ? 1 - a * a : 1));
  return { A, B };
}
const step = (W, { A, B }) => W.map((M, l) => M.map((row, j) => row.map((k, i) => k - RATE * B[l + 1][j] * A[l][i])));
const between = (U, V, t) => U.map((M, l) => M.map((row, j) => row.map((k, i) => lerp(k, V[l][j][i], t))));
function rounds(n, answer) { let W = START; for (; n >= 1; n--) W = step(W, run(W, answer)); return n > 0 ? between(W, step(W, run(W, answer)), n) : W; }

/** How many rounds of learning the button has run so far. */
const taught = (env) => { const gone = env?.since?.learn ?? Infinity; return Number.isFinite(gone) ? ROUNDS * smooth(clamp(gone / 5)) ** 1.3 : 0; };

// ---- Where things are. On a phone held upright the whole drawing is turned, so the light climbs.
const GAP = 400, RULE = 1180, ROWS = 280, LONG = 620, KNOB = 27, xs = [0, GAP, GAP * 2, RULE];
const height = (p) => LONG / 2 - LONG * p, turned = (tall) => (tall ? ([x, y]) => [-y, -x] : (p) => p);
const spot = (l, i, guess) => [xs[l], l === 3 ? height(guess) : (i - 1) * ROWS];
const N = 30, curve = (a, b) => range(N + 1, (k) => { const u = k / N, v = 1 - u, m = (a[0] + b[0]) / 2, e = u * u * (3 - 2 * u); return [v ** 3 * a[0] + 3 * u * v * v * m + 3 * u * u * v * m + u ** 3 * b[0], lerp(a[1], b[1], e)]; });
const at = (pts, t) => { const f = clamp(t) * N, k = Math.min(N - 1, Math.floor(f)); return [lerp(pts[k][0], pts[k + 1][0], f - k), lerp(pts[k][1], pts[k + 1][1], f - k)]; };
const cut = (pts, a, b) => (b - a < 0.004 ? null : [at(pts, a), ...pts.filter((_, k) => k / N > a + 0.004 && k / N < b - 0.004), at(pts, b)]);
const PLACE = 0.3264; // here a thread has gone a quarter of the way across, so the nine knobs of a layer stand in one even column
const angle = (k) => clamp(k * 135, -158, 158);

function glowing(g, look, pts, color, thick, t, back) {
  const n = clamp(Math.round(9 / g.px), 5, 18); for (let i = 0; i < n; i++) g.line(pts, { stroke: color, thick: thick + 3 + 40 * ((i + 0.5) / n) ** 1.8, alpha: 0.25 / n, blend: "screen", cap: "butt" });
  g.line(pts, { stroke: shade(color, -0.45), thick: thick + 2.4, cap: "butt" }).line(pts, { stroke: color, thick, cap: "butt" }).line(pts, { stroke: look.flare, thick: thick * 0.3, alpha: 0.6, cap: "butt" });
  if (thick > 4) g.line(pts, { stroke: look.flare, thick: thick * 0.62, alpha: 0.75, dash: [16, 104], dashAt: (back ? 1 : -1) * t * 60, cap: "round" });
}
/** A turned disc seen from above, as wide as its number. lit and hot are the lamp inside it. */
function disc(g, look, c, r, color, lit, hot) {
  const k = Math.max(lit, hot), lamp = mix(look.spark, look.ember, smooth(clamp((hot - lit) * 4 + 0.5)));
  g.circle(add(c, [r * 0.12 + 5, r * 0.16 + 8]), r * 1.03, { fill: alpha(look.shadow, 0.55) }); if (k > 0) g.glow(c, r * 2.1, lamp, 0.45 * k);
  g.circle(c, r, { fill: g.linear(add(c, [-r, -r], 0.7), add(c, [r, r], 0.7), [[0, shade(color, 0.42)], [0.45, color], [1, shade(color, -0.5)]]), stroke: look.edge, width: 1.7 });
  for (const q of [0.88, 0.62]) g.circle(c, r * q, { stroke: shade(color, -0.45), width: 1 }).arc(c, r * q - 1.6, rad(185), rad(275), { stroke: shade(color, 0.6), width: 1, alpha: 0.7 });
  if (k > 0) g.circle(c, r * 0.97, { fill: g.radial(c, r * 0.97, [[0, alpha(look.flare, k)], [0.24, alpha(lamp, 0.95 * k)], [0.6, alpha(lamp, 0.5 * k)], [1, alpha(lamp, 0)]]) });
  g.circle(c, 7, { fill: mix(shade(look.brass, 0.1), look.flare, k * 0.8), stroke: look.edge, width: 1 });
}
// It is all let into one long lacquered board. The board runs off the page on three sides, and its near edge is a shelf over the words.
const PANEL = [-3400, -1900, 8000, 2290], STOOD = [-1100, -2600, 2200, 2756], WIDE = [-215, -372, 1590, 775], CLIMB = [-385, -1345, 770, 1515];
const DONE = { fwd: 1, miss: 1, back: 1 };

export default {
  ask: "A model has billions of knobs. How does it find out which ones caused a mistake?",
  live: true, still: 0.6,
  opening: { fwd: 1, miss: 0, back: 0, turn: 0, plan: 0, arc: 0, again: 0, one: 0, ans: 1, tag: 1 },
  frame: WIDE, tall: CLIMB,
  title: { size: "long", set: { miss: 1, back: 0.54, tag: 0 }, frame: [-140, -400, 1480, 800], tall: CLIMB, room: [0, 0.03, 1, 0.703], tallRoom: [0, 0.07, 1, 0.765] },
  beats: [
    { say: "Three numbers go in at one end. They run along threads, meet, and come out at the other end as one guess. A thicker light is a larger number.", at: "bl", set: {}, frame: WIDE, tall: CLIMB },
    { say: "Every thread has a knob, and the knob sets how much that number counts. Turned right, the number is added. Turned left, it is taken away.", at: "l", set: { tag: 0 }, frame: [-72, -350, 330, 300], tall: [30, -330, 330, 400] },
    { say: "The sentence was Over the sea rose a silver moon. The model gave moon a chance of only 29%. The red bar is the miss, all the way up to 100%.", at: "r", set: { miss: 1 }, frame: [840, -365, 470, 730], tall: [-385, -1335, 770, 900] },
    { say: "Turn one knob a little and the miss changes a little. But a big model has billions of knobs. Trying them one at a time could take years.", at: "bl", set: { miss: 1, one: 1 }, frame: WIDE, tall: CLIMB },
    { say: "So the miss goes back the way the guess came. It splits among the last threads. A thread that counted for more takes more of the blame.", at: "r", set: { miss: 1, back: 0.36 }, frame: [770, -310, 470, 540], tall: [-300, -1250, 600, 560] },
    { say: "Where threads meet, their blame adds up, and the sum travels on.", at: "bl", set: { miss: 1, back: 0.863 }, frame: [70, -45, 800, 445], tall: [-370, -860, 560, 660] },
    { say: "One trip back gives every knob in the model its own share.", size: "l", at: "tl", set: DONE, frame: [-215, -382, 1590, 785], tall: CLIMB },
    { say: "Now every knob turns a little, all at once. Its share says how far to turn, and which way makes the miss smaller.", at: "l", set: { ...DONE, turn: 1, arc: 1, tag: 0 }, frame: [-90, -335, 440, 400], tall: [-60, -400, 400, 500] },
    { say: "The same sentence goes through again, and moon gets 72%. The blame came back along the very threads that made the guess, so it reached the knobs that caused the miss.", at: "r", set: { miss: 1, turn: 1, again: 1 }, frame: [840, -365, 470, 730], tall: [-385, -1335, 770, 1000] },
  ],
  play: { say: "Drag the right answer along the rule until no blame is left. Go past that point and every knob turns the other way. Then press Learn.", at: "bl", set: { ...DONE, plan: 1, arc: 1, turn: 0, again: 0 }, frame: WIDE, tall: CLIMB },
  handles: [{ key: "ans", min: 0, max: 1, label: "The right answer, as a chance for moon", from: 10, value: (s, env) => { const p = run(rounds(taught(env), s.ans), 1).A[3][0], d = Math.round((s.ans - p) * 100); return `The guess is ${Math.round(p * 100)} percent, the right answer ${Math.round(s.ans * 100)}. ${d ? `The miss is ${Math.abs(d)}, and the knobs turn to push the guess ${d > 0 ? "up" : "down"}` : "No blame is left"}`; }, at: (s, env) => turned(env.tall)([RULE, height(s.ans)]), drag: (p, s, env) => clamp((LONG / 2 - (env.tall ? -p[0] : p[1])) / LONG) }],
  buttons: [{ name: "learn", label: "Learn", from: 10, lasts: 5 }],
  draw(g, s, env) {
    const { look } = env, T = turned(env.tall), t = env.t ?? 0, n = taught(env);
    const base = rounds(n, s.ans), first = run(base, s.ans), next = step(base, first), knobs = between(base, next, s.turn);
    if (s.one > 0) knobs[1][0][2] += 0.6 * s.one; // the one knob that is tried by hand
    const { A, B } = run(s.one > 0 ? knobs : between(base, next, s.again), s.ans), guess = A[3][0], front = lerp(-40, RULE, s.fwd), behind = lerp(RULE + 20, -40, s.back);
    const strong = Math.max(0.02, ...first.B.slice(1).flatMap((b, l) => b.flatMap((v) => first.A[l].map((a) => Math.abs(v * a))))), on = env.hands ? clamp(Math.abs(guess - s.ans) * 5) : 1;
    const threads = knobs.flatMap((M, l) => M.flatMap((row, j) => row.map((k, i) => ({ l, i, j, k, pts: curve(spot(l, i, guess), spot(l + 1, j, guess)), away: s.one * (l === 1 && i === 2 && j === 0 ? 0 : l === 2 && i === 0 ? 0 : 1) }))));
    board(g, look, env.tall ? STOOD : PANEL);
    // ---- the threads: a groove cut in the board, brass wire in it, then light as far as it has run, then blame as far as it has come back
    const cutIn = mix(look.plum, look.night, 0.72); for (const { pts } of threads) { const p = pts.map(T); g.line(p.map((q) => add(q, [1.5, 2.5])), { stroke: shade(cutIn, 0.22), thick: 11, cap: "butt" }).line(p, { stroke: shade(cutIn, -0.55), thick: 10.5, cap: "butt" }).line(p, { stroke: shade(look.brass, -0.3), thick: 3 }); }
    threads.map((h) => ({ ...h, light: Math.abs(A[h.l][h.i] * h.k), blame: Math.abs(B[h.l + 1][h.j] * h.k) })).sort((p, q) => q.away - p.away || p.light - q.light).forEach(({ l, pts, light, blame, away }) => {
      const x0 = xs[l], x1 = xs[l + 1], a = clamp((front - x0) / (x1 - x0)), b = clamp((behind - x0) / (x1 - x0)), lit = cut(pts, 0, Math.min(a, b)), red = cut(pts, b, 1);
      if (lit) g.with({ alpha: 1 - 0.86 * away }, () => glowing(g, look, lit.map(T), look.spark, 1.6 + 21 * light, t, false));
      if (red && on < 0.98) g.with({ alpha: 1 - on }, () => glowing(g, look, red.map(T), look.spark, 1.6 + 21 * light, t, false)); // no blame left: the light of the guess shows again
      if (red && blame > 0.002) { const thick = 1.6 * on + 32 * blame; g.with({ alpha: clamp(on * 1.6) }, () => glowing(g, look, red.map(T), look.ember, thick, t, true)); if (b > 0.003 && b < 0.997) { const q = T(at(pts, b)), k = clamp(b * 14) * clamp((1 - b) * 14) * on; g.glow(q, 34 + thick * 1.6, look.ember, 0.95 * k).glow(q, 12 + thick, look.flare, 0.9 * k); } } // a bright head on the blame while it travels
    });
    // ---- the knobs
    for (const { l, i, j, k, pts, away } of [...threads].sort((p, q) => q.away - p.away)) {
      const mine = l === 1 && i === 2 && j === 0 ? s.one : 0, size = KNOB * (1 + 0.75 * mine), c = T(at(pts, PLACE)), was = angle(base[l][j][i]), to = mine ? angle(k) : angle(lerp(base[l][j][i], next[l][j][i], Math.max(s.turn, s.plan))), x = at(pts, PLACE)[0], here = clamp((x - behind) / 70 + 0.5) * s.miss * on, share = Math.abs(first.B[l + 1][j] * first.A[l][i]) / strong;
      dial(g, look, c, size, angle(k), { hot: here * (0.25 + 0.75 * share) * 0.85, dim: 0.45 * away });
      const turnBy = to - was, seen = Math.max(s.arc, mine) * phase(Math.abs(turnBy), 1, 7); if (seen > 0.01) { // where the pointer was, the ground it covers, and an arrow round the rim
        const R = size * 1.21, a0 = rad(was - 90), a1 = rad(to - 90), d = Math.sign(turnBy), lo = Math.min(a0, a1), hi = Math.max(a0, a1), tip = Math.min(0.42, Math.abs(turnBy) * 0.012 + 0.16);
        g.wedge(c, size * 0.74, lo, hi, { fill: look.ember, alpha: 0.7 * seen }).line([polar(size * 0.13, rad(angle(k) - 90), c), polar(size * 0.7, rad(angle(k) - 90), c)], { stroke: look.edge, thick: size * 0.14, cap: "round", alpha: seen });
        g.arc(c, R, lo, hi, { stroke: look.edge, thick: size * 0.2, alpha: seen * 0.8, cap: "butt" }).arc(c, R, lo, hi, { stroke: look.flare, thick: size * 0.11, alpha: seen, cap: "butt" }).poly([polar(R + size * 0.17, a1, c), polar(R, a1 + d * tip, c), polar(R - size * 0.17, a1, c)], { fill: look.flare, stroke: look.edge, width: 1, alpha: seen });
      }
    }
    // ---- the numbers
    const coats = [["rose", "celadon", "clay"], ["celadon", "bone", "plum"], ["plum", "clay", "celadon"]];
    range(3, (l) => range(3, (i) => { const x = xs[l], hot = clamp((x - behind) / 60 + 0.5) * on * clamp(0.35 + Math.abs(B[l][i])), lit = clamp((front - x) / 60 + 0.5) * Math.max(1 - on, clamp((behind - x) / 60 + 0.5)) * clamp(0.35 + 0.65 * Math.abs(A[l][i])); disc(g, look, T(spot(l, i)), 26 + 50 * Math.abs(A[l][i]), look[coats[l][i]], lit * (1 - 0.6 * s.one * ((l === 1 && i === 2) || (l === 2 && i === 0) ? 0 : 1)), hot); }));
    // ---- the rule, the miss and the guess
    const box = (x0, y0, x1, y1, o) => g.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(T), o), H = LONG / 2;
    box(RULE - 12, -H - 26, RULE + 26, H + 26, { fill: alpha(look.shadow, 0.5) });
    box(RULE - 17, -H - 30, RULE + 17, H + 30, { fill: g.linear(T([RULE - 17, 0]), T([RULE + 17, 0]), [[0, shade(look.brass, 0.35)], [0.3, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.5 });
    range(21, (k) => g.line([[RULE + 17, height(k / 20)], [RULE + (k % 10 ? (k % 2 ? 9 : 5) : -4), height(k / 20)]].map(T), { stroke: look.edge, thick: k % 10 ? 1.8 : 3 }));
    for (const [p, text] of [[0, "0%"], [1, "100%"]]) g.type(text, T([RULE + (env.tall ? 62 : 46), height(p)]), 30, { fill: mix(look.soft, look.ink, 0.4), anchor: env.tall && p ? "end" : "start", alpha: phase(Math.abs(guess - p) * LONG, 40, 80) });
    missBar(g, look, T([RULE, height(s.ans)]), T([RULE, height(guess)]), { grow: s.miss, thick: 24 });
    if (s.one > 0) { const y = height(run(START, 1).A[3][0]); g.line([[RULE - 30, y], [RULE + 30, y]].map(T), { stroke: look.edge, thick: 9 }).line([[RULE - 29, y], [RULE + 29, y]].map(T), { stroke: look.bone, thick: 5 * s.one }); }
    const c = T([RULE, height(guess)]), back = clamp((RULE - behind) / 40 + 0.4) * s.back ** 0.2 * on; disc(g, look, c, 50, look.bone, 0, 0);
    g.circle(c, 43, { fill: g.radial(c, 43, [[0, look.flare], [0.5, mix(look.spark, look.ember, back * 0.55)], [1, mix(look.spark, look.ember, back)]]) }).glow(c, 130, mix(look.spark, look.ember, back), 0.4).type(Math.round(guess * 100) + "%", add(c, [0, 1]), 32, { fill: look.edge, weight: 600 });
const call = { fill: look.ink, italic: true }; g.type("moon", T([RULE + (env.tall ? 100 : 68), height(guess)]), 50, { ...call, anchor: env.tall ? "middle" : "start", alpha: clamp((front - RULE) / 60 + 1) });
    g.type("silver", T(env.tall ? [-112, 0] : [-96, 0]), 44, { ...call, fill: look.bone, anchor: env.tall ? "middle" : "end", alpha: 0.85 * s.tag });
  },
  notes: {
    answer: "It sends the mistake backward. After a guess, the miss travels back through the network along the same connections that made it, splitting by how much each one counted. One trip gives every knob its share of the blame and a direction. A second step then turns each knob a little, and the next miss is usually smaller. Sending blame backward is called backpropagation.",
    meet: [
      ["Chat assistants", "Most of what a language model knows was learned this way: guess the next word, send the miss back, turn all the knobs, and go on to the next stretch of text. Then people's picks turn the knobs a little more."],
      ["Checks and mail", "In 1989 a team at Bell Labs used it to teach a network to read handwritten zip codes on real mail."],
      ["Faces in your photos", "A phone that groups pictures of one person uses a network trained by blame sent back through dozens of layers."],
    ],
    number: ["1 trip", "One trip back finds the share of every knob, whether the model has 21 of them, as here, or billions."],
    wrong: ["Engineers go in and fix the knobs that are wrong.", "Nobody sets them by hand. There are far too many, and most of them mean nothing to a person. The miss itself says how each one should turn."],
    about: { name: "Backpropagation", wiki: "https://en.wikipedia.org/wiki/Backpropagation" }, see: ["computing/neural-network", "computing/gradient-descent", "ai/loss", "ai/overfitting"],
  },
};
