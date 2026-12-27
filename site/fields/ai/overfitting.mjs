// Ten days at a lemonade stand, each a stack of the paper cups it sold: warmer days to the right, more cups higher up. The model is a wire that has to guess every day in between.
// Slack, the wire touches all ten balls and dives below zero. Pulled tight it is a straight line. The fit is computed: least squares with a price on every bend.
import { clamp, lerp, phase, range, smooth, plot } from "../../engine/math.mjs";
import { mix, shade, alpha } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { rod } from "./parts.mjs";

// ---- The days: degrees, cups sold. What heat alone would sell rises to 28 degrees and falls when people stay indoors. The rest is luck.
const HEAT = (t) => 25 + 125 * Math.exp(-(((t - 28.2) / (t < 28.2 ? 6.2 : 4.6)) ** 2) / 1.6);
const DAYS = [16, 17.4, 19.7, 21.1, 24, 25.3, 28.2, 30.5, 32.7, 34], CUPS = [45, 27, 49, 105, 94, 156, 141, 110, 100, 61];
const LATER = [16.7, 18.4, 20.4, 22.4, 24.7, 26.6, 27.4, 29.4, 31.6, 33.4], LUCK = [-6, 9, -11, 8, 10, -12, 7, -9, 11, -5], SOLD = LATER.map((t, i) => Math.round(HEAT(t) + LUCK[i]));

// ---- The wire: a curve that may bend nine times. price is what each bend costs. At 0 it goes through every ball.
const wave = (k, t) => { const x = (t - 25) / 9.5; let a = 1, b = x; if (!k) return 1; for (let i = 1; i < k; i++) [a, b] = [b, 2 * x * b - a]; return b; };
const GRID = DAYS.map((_, i) => DAYS.map((__, j) => DAYS.reduce((s, t) => s + wave(i, t) * wave(j, t), 0))), AIM = DAYS.map((_, i) => DAYS.reduce((s, t, k) => s + wave(i, t) * CUPS[k], 0));
function fit(pull) {
  const price = pull < 0.004 ? 0 : 10 ** lerp(-5, 3.4, pull), n = 10, A = GRID.map((r, i) => r.map((v, j) => v + (i === j && i > 1 ? (price * i ** 4) / 16 : 0))), b = [...AIM], w = [];
  for (let i = 0; i < n; i++) { let p = i; for (let r = i; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = i + 1; r < n; r++) { const m = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= m * A[i][c]; b[r] -= m * b[i]; } }
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * w[c]; w[i] = s / A[i][i]; }
  return (t) => w.reduce((s, v, k) => s + v * wave(k, t), 0);
}
const average = (f, days, cups) => days.reduce((s, t, i) => s + Math.abs(f(t) - cups[i]), 0) / days.length;

// ---- The bench. x is degrees, z is cups.
const DEEP = 170, FRONT = -DEEP / 2, LINE = FRONT + 12, MORE = 96;
const wide = (tall) => (tall ? 32 : 52), X = (t, tall) => (t - 25) * wide(tall), Z = (c, tall) => c * (tall ? 5.1 : 2.5), eye = (tall) => ({ yaw: tall ? -9 : -14, pitch: 13 });
const ends = (tall) => { const e = tall ? 46 : 78; return [X(16, tall) - e, X(34, tall) + e]; };
const grip = (s, tall) => ends(tall)[1] + (tall ? 34 : 60) + s.pull * MORE * (tall ? 0.7 : 1);
/** Paper cups nested in a stack, from cup a to cup b. The lowest cup shows its whole side, every other one only its rim. */
function cups(g, look, at, H, a, b, r, color) {
  const lo = at(H(a)), hi = at(H(b)), e = r * 0.23, first = a > 0 ? 0 : Math.min(20, (lo[1] - hi[1]) * 0.8), y1 = lo[1] - first, low = a > 0 ? r : r * 0.72; if (lo[1] - hi[1] < 1) return;
  const half = (x, y, k, n = 8) => range(n + 1, (i) => { const u = (Math.PI * i) / n; return [x + Math.cos(u) * k, y + Math.sin(u) * k * 0.23]; });
  g.poly([[hi[0] - r, hi[1]], [hi[0] - r, y1], ...half(lo[0], lo[1], low).reverse(), [hi[0] + r, y1], [hi[0] + r, hi[1]]], { fill: g.linear([hi[0] - r, 0], [hi[0] + r, 0], [[0, shade(color, -0.12)], [0.26, shade(color, 0.42)], [0.58, color], [1, shade(color, -0.5)]]), stroke: look.edge, width: 1.3 });
  const step = lo[1] - at(H(a + 1))[1], rims = range(Math.max(0, Math.floor((y1 - hi[1]) / step)), (i) => half(hi[0], hi[1] + i * step, r, 6));
  if (rims.length) g.line(rims, { stroke: shade(color, -0.62), thick: step * 0.3, alpha: 0.6, cap: "butt" });
  g.ellipse(hi, r, e, { fill: shade(color, -0.55), stroke: shade(color, 0.4), width: 1.1 });
}
/** The whole wire in the plane of the posts: from the peg on the left, through the days, through the eye on the right and on to the handle. */
function wire(f, s, tall) {
  const [l, r] = ends(tall), W = wide(tall), bend = (x0, z0, m0, x1, z1, m1) => range(14, (i) => { const u = (i + 1) / 14, d = x1 - x0, h = u * u; return [lerp(x0, x1, u), (2 * h * u - 3 * h + 1) * z0 + (h * u - 2 * h + u) * d * m0 + (3 * h - 2 * h * u) * z1 + (h * u - h) * d * m1]; });
  const a = Z(f(16), tall), b = Z(f(34), tall), ma = clamp((Z(f(16.1), tall) - a) / (0.1 * W), -3, 3), mb = clamp((b - Z(f(33.9), tall)) / (0.1 * W), -3, 3);
  return [[l, a], ...bend(l, a, 0, X(16, tall), a, ma), ...plot((t) => Z(f(t), tall), 16, 34, 340).slice(1).map(([t, z]) => [X(t, tall), z]), ...bend(X(34, tall), b, mb, r, b, 0), [grip(s, tall), b]];
}
const upTo = (pts, x) => { const k = pts.findIndex((p) => p[0] > x); if (k < 0) return pts; if (k < 1) return []; const a = pts[k - 1], b = pts[k], u = (x - a[0]) / (b[0] - a[0]); return [...pts.slice(0, k), [x, lerp(a[1], b[1], u)]]; };
const flat = (tall) => space({ look: { ink: "#000", edge: "#000" } }, eye(tall));

const WIDE = [-560, -480, 1190, 690], UP = [-352, -1060, 730, 1370], LOW = [0, 0.21, 1, 1.05];

export default {
  ask: "How can a model get every example right and still give terrible answers?",
  opening: { wire: 1, pull: 0, later: 0, luck: 0, tell: 0, spot: 0, old: 1 },
  frame: WIDE, tall: UP,
  title: { set: {}, frame: [-560, -500, 1150, 640], tall: [-330, -1040, 660, 1340], at: "tl", room: [0, 0.23, 1, 1.05], tallRoom: [0, 0.25, 1, 1.04] },
  beats: [
    { say: "Ten days at a lemonade stand, with a cup on the stack for every cup it sold. Warmer days stand farther right. More heat sold more cups, until it got so hot that people stayed home.", at: "tl", set: { wire: 0 }, frame: WIDE, tall: [-352, -850, 730, 1160], room: LOW },
    { say: "A model runs a wire past those days to guess the ones in between. This wire may bend as much as it likes, and it touches the ball on every stack. Not one miss.", at: "tl", set: { tell: 1 }, frame: WIDE, tall: UP, room: LOW },
    { say: "Then comes a day of 18 degrees, or 64 Fahrenheit. The wire says the stand will sell minus 26 cups.", at: "br", set: { spot: 1 }, frame: [-516, -226, 470, 380], tall: [-335, -300, 270, 520], room: undefined },
    { say: "Every day is part heat and part luck. The dotted line is heat alone. A fair next door sold 25 extra cups, and rain at noon lost 25. The wire bent to fit the luck too.", at: "tl", set: { luck: 1 }, frame: [-420, -480, 620, 400], tall: [-262, -960, 330, 600], room: undefined },
    { say: "Pull the wire tighter and it can't bend so sharply. Now it misses most of the balls, but it keeps the shape they share.", at: "tl", set: { pull: 0.46 }, frame: [-270, -450, 660, 420], tall: [-235, -960, 330, 600], room: undefined },
    { say: "Then come ten new days it has never seen.", size: "l", at: "tl", set: { later: 1, pull: 0.46, old: 0 }, frame: WIDE, tall: UP, room: LOW },
    { say: "Go back to the wire that touched every ball. It misses the new days by 46 cups on average.", at: "tl", set: { later: 1, tell: 1, old: 1 }, frame: WIDE, tall: UP, room: LOW },
    { say: "The tighter wire misses them by only 10. New days bring the same heat but different luck. A model that learns the luck by heart is ready for days that never come back.", at: "tl", set: { later: 1, tell: 1, old: 1, pull: 0.46 }, frame: WIDE, tall: UP, room: LOW },
  ],
  play: { say: "Pull the handle to tighten the wire, or let it go slack. Find the spot where the new days are missed least. Too tight, and it can't follow the heat either.", at: "tl", set: { later: 1, tell: 1, pull: 0.2, old: 1 }, frame: [-590, -480, 1350, 690], tall: [-352, -1060, 790, 1370], room: LOW },
  handles: [{ key: "pull", min: 0, max: 1, label: "How tight the wire is", from: 9, value: (s) => { const f = fit(s.pull); return `The wire misses the old days by ${Math.round(average(f, DAYS, CUPS))} cups and the new days by ${Math.round(average(f, LATER, SOLD))}`; }, at: (s, env) => flat(env.tall).p([grip(s, env.tall) + 18, LINE, Z(fit(s.pull)(34), env.tall)]), drag: (p, s, env) => { const w = flat(env.tall), at = (k) => w.p([grip({ pull: k }, env.tall) + 18, LINE, 0])[0]; return clamp((p[0] - at(0)) / (at(1) - at(0))); } }],
  draw(g, s, env) {
    const { look } = env, tall = env.tall, f = fit(s.pull), [xl, xr] = ends(tall), H = (c) => Z(c, tall), REST = [H(f(16)), H(f(34))], BASE = tall ? 250 : 150, w = space(g, eye(tall)), pg = (x, z, y = LINE) => w.p([x, y, z]), end = xr + 60 + (tall ? 16 : 40), from = xl - (tall ? 24 : 40);
    const run0 = upTo(wire(f, s, tall), lerp(xl - 1, grip(s, tall) + 2, s.wire)), clear = (x) => { let d = 99; for (const p of run0) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(p[0] - x - 3) - (tall ? 20 : 17)), Math.max(0, Math.abs(p[1] + 31) - 10))); return smooth(clamp((d - 4) / 12)); };
    const lac = mix(look.plum, look.night, 0.42), size = [end - from, DEEP, BASE], mid = (end + from) / 2, u = (i) => 1 - smooth(clamp(s.later * 1.9 - i * 0.09)) , lift = (i) => 1000 * u(i);
    // ---- the bench, with degrees cut into its front edge
    const far = w.p([mid, 0, -BASE]); g.shadow([far[0] + 20, far[1] + 34], size[0] * 0.56, 60, 0.7);
    w.box({ at: [mid, 0, -BASE], size, color: lac });
    w.decal([0, FRONT, 0], [1, 0, 0], [0, 0, -1], (q) => {
      q.rect(from + 8, 46, size[0] - 16, 1.8, { fill: look.brass, alpha: 0.7 }).line([[from + 2, 1.4], [end - 2, 1.4]], { stroke: shade(lac, 0.7), width: 1.3 });
      range(19, (i) => { const t = 16 + i, big = i % (tall ? 3 : 2) === 0; q.rect(X(t, tall) - 1, 4, 2, big ? 11 : 6, { fill: look.brass }); if (big) q.type(t + "°", [X(t, tall) + 3, 31], tall ? 27 : 21, { fill: look.bone, alpha: clear(X(t, tall)) * (t === 18 ? 1 - s.spot : 1) }); });
      if (s.spot > 0) { const v = f(18), a = phase(s.spot, 0.6, 1), x = X(18, tall) + (tall ? 34 : 50), y = -H(v) + (tall ? 6 : 18), k = 1; q.type("−" + Math.abs(Math.round(v)) + " cups", [x, y], 34 * k, { anchor: "left", fill: look.ink, weight: 600, alpha: a }).type("at 18°", [x, y + 29 * k], 22 * k, { anchor: "left", italic: true, fill: look.ink, alpha: a }); }
      const k = phase(s.tell, 0.2, 1), x0 = tall ? 100 : 60, unit = tall ? 2.4 : 5; if (k > 0) [["old days, missed by", average(f, DAYS, CUPS), 1, look.bone], ["new days, missed by", average(f, LATER, SOLD), clamp(s.later * 2 - 1), look.celadon]].forEach(([text, m, a, color], i) => {
        if (a <= 0) return; const y = tall ? 105 + i * 66 : 74 + i * 42, L = Math.max(1.5, m * unit * k * a);
        q.type(text, [x0 - 14, y], tall ? 36 : 25, { anchor: "right", fill: color, alpha: k * a }); q.rect(x0, y - 9, L, 18, { fill: look.ember, stroke: look.edge, width: 1, alpha: Math.min(1, a * 4) }); q.type(Math.round(m) + (Math.round(m) === 1 ? " cup" : " cups"), [x0 + L + 12, y], tall ? 36 : 25, { anchor: "left", fill: look.ember, weight: 600, alpha: k * a });
      });
    });
    // ---- the pegs that hold the wire, and a post for every day
    const post = (x, z, r, color, up = 0) => { if (up > 990) return; w.shadow([x + 6, LINE + 4, 0.5], 17, 8, 0.5 * (1 - up / 1000)); w.cylinder({ at: [x, LINE, up], r, h: Math.max(4, z), color, layer: 1 }); w.cylinder({ at: [x, LINE, up], r: r + 6, h: 5, color: shade(color, -0.1), layer: 1 }); };
    post(xl, REST[0] + 9, 7, look.brass); post(xr, REST[1] - 13, 7, look.brass);
    [...DAYS.map((t) => [t, 0]), ...LATER.map((t, i) => [t, lift(i)])].forEach(([t, up]) => { if (up < 990) w.shadow([X(t, tall) + 7, LINE + 4, 0.5], 19, 9, 0.55 * (1 - up / 1000)); });
    w.done();
    // ---- a stack of paper cups for every day, one rim for each cup. Coldest first, so a warmer day stands in front.
    const cup = mix(look.bone, look.plum, 0.24), fresh = mix(look.celadon, look.ground, 0.22), R = tall ? 8.6 : 10.5;
    [...DAYS.map((t, i) => [t, CUPS[i], cup, 0, i]), ...LATER.map((t, i) => [t, SOLD[i], fresh, lift(i), -1])].sort((a, b) => a[0] - b[0]).forEach(([t, n, color, up, i]) => {
      if (up > 990) return; const x = X(t, tall); cups(g, look, (z) => pg(x, z + up), H, 0, n - (tall ? 5 : 9), R, color);
      if (i === 3 && s.luck > 0) cups(g, look, (z) => pg(x, z), H, lerp(n - 9, HEAT(t), smooth(clamp(s.luck * 1.5 - 0.5))), n - (tall ? 5 : 9), R, look.rose);
    });
    // ---- what heat alone would sell
    if (s.luck > 0) { const p = plot((t) => H(HEAT(t)), 16, 34, 90).map(([t, z]) => pg(X(t, tall), z)); g.line(p.slice(0, Math.max(2, Math.round(p.length * smooth(clamp(s.luck * 1.4))))), { stroke: look.rose, thick: 5, dash: [1, 12], cap: "round" }); }
    // ---- the misses stand on the posts, from each ball to the wire
    const miss = (t, c, grow, a, up = 0) => { if (grow <= 0) return; const p = pg(X(t, tall), H(c) + up), q = pg(X(t, tall), H(f(t))); if (Math.abs(p[1] - q[1]) > 2) { const e = [lerp(p[0], q[0], grow), lerp(p[1], q[1], grow)]; g.line([p, e], { stroke: look.edge, thick: 12, cap: "butt", alpha: a }).line([p, e], { stroke: look.ember, thick: 9, cap: "butt", alpha: a }).glow([(p[0] + e[0]) / 2, (p[1] + e[1]) / 2], 24 + Math.abs(p[1] - e[1]) * 0.6, look.ember, 0.12 * a); } };
    const shown = clamp(s.wire * 1.5 - 0.5) * (1 - s.luck); DAYS.forEach((t, i) => miss(t, CUPS[i], shown, s.old)); LATER.forEach((t, i) => miss(t, SOLD[i], phase(s.later, 0.72 + i * 0.02, 0.8 + i * 0.02) * phase(s.tell, 0.05 + i * 0.04, 0.5 + i * 0.05), 1));
    // ---- the wire, its eye and its handle
    const all = wire(f, s, tall), run = upTo(all, lerp(xl - 1, grip(s, tall) + 2, s.wire)).map(([x, z]) => pg(x, z)), cap = (x, z, r) => { const c = pg(x, z); g.circle(c, r, { fill: g.linear([c[0] - r, c[1] - r], [c[0] + r, c[1] + r], [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.45)]]), stroke: look.edge, width: 1.4 }); return c; };
    cap(xl, REST[0], 12); const hole = pg(xr, REST[1]); g.circle(hole, 15, { stroke: look.edge, thick: 9.5 }).circle(hole, 15, { stroke: look.brass, thick: 7 });
    if (run.length > 1) rod(g, look, run, { thick: 6.5 });
    g.arc(hole, 15, -0.5, 2.4, { stroke: look.brass, thick: 7, cap: "butt" }).circle(pg(xl, REST[0]), 5, { fill: shade(look.brass, -0.4), stroke: look.edge, width: 1 });
    if (s.wire > 0.98) { const c = pg(grip(s, tall), REST[1]), k = clamp((s.wire - 0.98) * 50); g.with({ at: c, scale: [k, 1] }, () => { g.rect(0, -11, 52, 22, { r: 9, fill: g.linear([0, -11], [0, 11], [[0, shade(look.bone, 0.4)], [0.45, look.bone], [1, shade(look.bone, -0.45)]]), stroke: look.edge, width: 1.4 }).rect(-4, -8, 9, 16, { r: 2, fill: look.brass, stroke: look.edge, width: 1.1 }); for (const x of [18, 26, 34]) g.line([[x, -10], [x, 10]], { stroke: shade(look.bone, -0.5), width: 1 }); }); }
    // ---- the days themselves: lacquered balls the wire runs through
    const b = space(g, eye(tall)); DAYS.forEach((t, i) => b.sphere({ at: [X(t, tall), LINE, H(CUPS[i]) - 15], r: 15, color: look.bone, gloss: 0.7 })); LATER.forEach((t, i) => u(i) < 0.99 && b.sphere({ at: [X(t, tall), LINE, H(SOLD[i]) - 13 + lift(i)], r: 13, color: look.celadon, gloss: 0.7 })); b.done();
    // ---- one absurd guess, and two lucky and unlucky days
    if (s.spot > 0) { const t = 18, v = f(t), c = pg(X(t, tall), H(v)), o = pg(X(t, tall), 0), k = smooth(clamp(s.spot * 1.6 - 0.6)); g.line([o, [lerp(o[0], c[0], k), lerp(o[1], c[1], k)]], { stroke: look.edge, thick: 9 * k, cap: "butt" }).line([o, [lerp(o[0], c[0], k), lerp(o[1], c[1], k)]], { stroke: look.ember, thick: 6 * k, cap: "butt" }); g.circle(c, 12 * k, { fill: g.radial([c[0] - 4, c[1] - 4], 20, [[0, shade(look.ember, 0.5)], [0.5, look.ember], [1, shade(look.ember, -0.4)]]), stroke: look.edge, width: 1.4 }); }
    if (s.luck > 0) for (const [i, text, side] of [[3, "a fair\nnext door", -1], [4, "rain\nat noon", 1]]) { const p = pg(X(DAYS[i], tall), H(CUPS[i])), q = pg(X(DAYS[i], tall), H(HEAT(DAYS[i]))), k = phase(s.luck, 0.45, 0.85); if (side > 0) g.line([[-1, 0], [1, 0]].map(([m]) => m).flatMap((m) => [[[p[0] + m * R, p[1] - 14], [p[0] + m * R, lerp(p[1] - 14, q[1], k)]]]), { stroke: look.rose, thick: 2.4, dash: [5, 5], cap: "butt" }).ellipse([p[0], lerp(p[1] - 14, q[1], k)], R, R * 0.23, { stroke: look.rose, thick: 2.4 }); text.split("\n").forEach((l, j) => g.type(l, side < 0 ? [p[0] - 26, p[1] - 28 + j * 25] : [p[0] - 20, q[1] - 46 + j * 25], 25, { anchor: "right", italic: true, fill: look.ink, alpha: phase(s.luck, 0.6, 1) })); }
  },
  notes: {
    answer: "It can memorize them. With enough freedom a model bends to fit every detail of its examples, including the accidents. Those accidents don't happen again, so on something new its answers can go wild. That is overfitting. A model that is held back a little misses most of its examples, but it keeps the shape they share.",
    meet: [
      ["Testing a model", "People who train models hide some of their examples and never train on them. If the misses keep falling on the rest but rise on the hidden ones, the model has started to memorize."],
      ["Old exam papers", "A student who learns last year's answers by heart gets full marks on last year's exam, and is lost when the numbers change."],
      ["Stock market recipes", "Try enough rules on old prices and one of them would have made a fortune. It fitted the luck of those years."],
    ],
    number: ["0", "The miss on examples that were learned by heart. It says nothing about the next one."],
    wrong: ["The best model makes no mistakes on its examples.", "A perfect score on the examples can be a warning. What counts is the score on examples it has never seen."],
    about: { name: "Overfitting", wiki: "https://en.wikipedia.org/wiki/Overfitting" }, see: ["statistics/correlation", "statistics/sampling", "statistics/regression-to-the-mean", "ai/loss"],
  },
};
