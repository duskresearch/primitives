import { clamp, lerp, mod, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { dot } from "./parts.mjs";

// Thirteen drawings, twelve steps, one second. Each drawing is a strip of paper with the dot on it. Strips lie in one pile, or dealt out down the page.
// Animators work on a table lit from below. With the room dark and the lamp on, all thirteen show through the pile.
const N = 12, D = 800, X0 = 180, WIDE = 1160, PUSH = 4, GO = 1.15, REST = 0.65;
const X = (p) => X0 + p * D, size = (tall) => (tall ? { H: 118, r: 37, GAP: 300 } : { H: 80, r: 34, GAP: 235 });
/** Even push for half the time, even braking for the other half. */
const pushed = (u) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2);
const bez = (a, b, q) => 3 * (1 - q) ** 2 * q * a + 3 * (1 - q) * q * q * b + q ** 3;
/** Where the dot is at time u. The curve is the one web pages use: its two handles are [time, place]. */
function place(s, u) {
  let lo = 0, hi = 1; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; bez(s.t1, s.t2, m) < u ? (lo = m) : (hi = m); }
  return lerp(bez(s.p1, s.p2, (lo + hi) / 2), pushed(u), s.even);
}
/** There in a second or so, a rest, and back again. */
const clock = (t) => { const c = mod(t, 2 * (GO + REST)); return c < GO ? c / GO : c < GO + REST ? 1 : c < 2 * GO + REST ? 1 - (c - GO - REST) / GO : 0; };
const knob = (k) => (s, env) => [X(s[`p${k}`]), s[`t${k}`] * N * size(env.tall).H], pull = (k) => (p, s, env) => ({ [`p${k}`]: clamp((p[0] - X0) / D, -0.3, 1.3), [`t${k}`]: clamp(p[1] / (N * size(env.tall).H)) });
/** For somebody who can't see the drawing: how far the dot has come at time u. */
const far = (when, u) => (s) => { const p = Math.round(100 * place(s, u)); return `${when} the dot ${p < 0 ? `has backed up ${-p} percent of the way` : p > 100 ? `has run ${p - 100} percent past the end` : `is ${p} percent of the way across`}`; };
const SAME = { t1: 1 / 3, p1: 1 / 3, t2: 2 / 3, p2: 2 / 3, even: 0 };

export default {
  ask: "Why does steady motion look wrong?",
  live: true, still: 0.32,
  // even: 1 is the push and brake, 0 follows the two handles. deal: 0 one pile, 1 dealt out. pair: the steady strip above. late: seconds added to the clock. lamp: 1 with the room dark and the table lit. gaps: how far each dot is from the blue line
  opening: { even: 1, t1: 0.45, p1: 0, t2: 0.55, p2: 1, deal: 1, pair: 0, push: 0, line: 0, late: 0, knobs: 0, track: 0, lamp: 0, gaps: 0 },
  frame: [-20, -70, 1200, 1100], tall: [100, -80, 960, 1560],
  title: { set: { late: 0.12 }, frame: [-137, -75, 900, 880], tall: [110, -60, 940, 1520], at: "l" },
  beats: [
    { say: "A dot crosses the page in one second, in twelve equal steps. It goes from nothing to full speed at once, and it stops dead.", at: "bl", flood: "edge", set: { ...SAME, deal: 0, lamp: 1 }, frame: [105, -130, 950, 260], tall: [430, -450, 300, 900] },
    { say: "The eased dot covers the same distance in the same second. Its drawings crowd together at both ends, so it gets going gradually and slows to a stop.", at: "bl", flood: "edge", set: { deal: 0, pair: 1, lamp: 1 }, frame: [105, -330, 950, 400], tall: [480, -500, 530, 950] },
    { say: "The arrows show the push. The steady dot needs one hard shove, all at the first drawing. A third of that push, kept up for half the trip, is enough for the eased dot.", at: "bl", flood: "edge", set: { deal: 0, pair: 1, push: 1, late: 0.1, lamp: 1 }, frame: [-110, -325, 560, 480], tall: [430, -680, 620, 660] },
    { say: "Stopping takes the same push the other way. The eased dot brakes all through the second half. The steady dot stops as if it hit a wall.", at: "br", flood: "edge", set: { deal: 0, pair: 1, push: 1, late: 0.62, lamp: 1 }, frame: [715, -325, 560, 480], tall: [430, -55, 560, 680] },
    { say: "Deal the drawings out, and the dots fall into a curve.", size: "l", at: "l", set: {}, frame: [-20, -70, 1200, 1100], tall: [100, -80, 960, 1560] },
    { say: "Equal steps would follow the straight blue line. The eased dot falls behind it at first, crosses it half way, and then runs ahead until the end.", at: "r", set: { line: 1, gaps: 1, late: 0.35 }, frame: [-20, -70, 1200, 1100], tall: [100, -80, 960, 1560] },
    { say: "Crowd the drawings at the end only, and the dot rushes in and settles. That suits a thing arriving on a screen.", at: "l", set: { even: 0, t1: 0.16, p1: 0.75, t2: 0.4, p2: 1, line: 1, gaps: 1, late: 0.1 }, frame: [-20, -70, 1200, 1100], tall: [100, -80, 960, 1560] },
    { say: "Nothing with weight can jump to full speed. It takes a push to get going and a push to stop. Crowded drawings show both pushes, so a dot of ink moves like something real.", at: "bl", flood: "edge", set: { deal: 0, pair: 1, push: 1, late: 0.3, lamp: 1 }, frame: [-125, -330, 1410, 450], tall: [430, -690, 540, 1380] },
  ],
  play: { say: "Drag the brass knobs to crowd the drawings where you like. Then find how to make the dot back up before it goes, or run past the end and come back.", at: "l", flood: "edge", set: { lamp: 1, push: 0, deal: 1, late: 0, even: 0, knobs: 1, pair: 1, track: 1, line: 1 }, frame: [-80, -240, 1320, 1260], tall: [-75, -290, 1310, 1790] },
  handles: [
    { keys: ["p1", "t1"], ranges: [[-0.3, 1.3], [0, 1]], label: ["Upper knob, left and right", "Upper knob, up and down"], from: 9, value: far("After a quarter of the time", 0.25), at: knob(1), drag: pull(1) },
    { keys: ["p2", "t2"], ranges: [[-0.3, 1.3], [0, 1]], label: ["Lower knob, left and right", "Lower knob, up and down"], from: 9, value: far("After three quarters of the time", 0.75), at: knob(2), drag: pull(2) },
  ],
  thumb: 0, strip: [1, 2, 3, 6],
  draw(g, s, env) {
    const { look } = env, { H, r, GAP } = size(env.tall), u = clock(env.t + s.late), xs = range(N + 1, (i) => place(s, i / N)), F = clamp(s.deal) * N, turned = env.tall ? 1 - phase(s.deal, 0, 0.45) : 0, n = s.lamp, down = 1 - 2 * turned, face = { rot: (-turned * Math.PI) / 2, shadow: 0.35 * (1 - turned) }, chalk = mix(look.ink, look.paper, n);
    g.flood(mix(look.ground, look.edge, n));
    // on a phone the strip stands upright until it is dealt out
    g.with({ at: [580, 0], rot: (turned * Math.PI) / 2 }, () => g.with({ at: [-580, 0] }, () => {
      const up = -GAP + s.track * (GAP - 150 - (env.tall ? 40 : 0)) - (1 - smooth(s.pair)) * 1500;
      // the dealt strips, then what is left of the pile on top
      const pile = F * H, deep = 1 - F / N;
      lamp(g, look, lerp(-H / 2, up - H / 2, s.track), pile + H / 2, n);
      stack(g, look, H, pile, deep, n, down); for (let i = 0; i <= N; i++) if (i < F - 1e-6) paper(g, look, H, i * H, i + 1, 1, n, down);
      paper(g, look, H, pile, Math.min(N, Math.ceil(F - 1e-6)) + 1, clamp(F), n, down);
      if (F > 0.2) g.line([0, 1].map((k) => [[X(k), -H / 2], [X(k), pile + H / 2]]), { stroke: look.cyan, width: 1.2, alpha: 0.75 * clamp(F) });
      const line = Math.min(s.line, s.deal); if (line > 0) g.line([[X(0), 0], [X(line), line * N * H]], { stroke: look.cyan, thick: 5 });
      // on each drawing, how far the dot is from where equal steps would have put it
      xs.forEach((x, i) => { const a = X(i / N), k = phase(s.gaps, 0.25 + 0.03 * i, 0.6 + 0.03 * i) * clamp(F - i + 1), d = X(x) - a; if (k > 0.01 && Math.abs(d) > r) g.line([[X(x) - Math.sign(d) * r, i * H], [lerp(X(x) - Math.sign(d) * r, a, k), i * H]], { stroke: look.cyan, thick: 5, alpha: 0.6 }); });
      const y = (i) => Math.min(i, F) * H, solid = phase(s.deal, 0, 1);
      const held = phase(s.knobs, 0.45, 1); if (held > 0) g.line(range(97, (i) => [X(place(s, i / 96)), Math.min((i / 96) * N, F) * H]), { stroke: look.black, width: 1.4, alpha: held * 0.7 });
      xs.forEach((x, i) => print(g, look, r, [X(x), y(i)], solid, n));
      if (F < 1) ticks(g, chalk, H, xs, 0, 1 - clamp(F));
      dot(g, look, [X(place(s, u)), Math.min(u * N, F) * H], r * 1.08, face);
      if (up > -1500) {
        const ys = range(N + 1, (i) => lerp(i / N, xs[i], s.track)); lamp(g, look, up - H / 2, up + H / 2, n * (1 - s.track)); stack(g, look, H, up, 1, n, down); paper(g, look, H, up, 0, 0, n, down); ys.forEach((x) => print(g, look, r, [X(x), up], 0, n)); ticks(g, chalk, H, ys, up, 1);
        dot(g, look, [X(lerp(u, place(s, u), s.track)), up], r * 1.08, face);
      }
      if (s.push > 0) { const c = mix(look.black, look.yellow, n); pushes(g, c, H, range(N + 1, (i) => i / N), [0, N], up, s.push, 1); pushes(g, c, H, xs, [2, 4, 8, 10], 0, s.push, 1 - clamp(F * 2)); }
      const name = (t, yy, a) => a > 0.01 && g.with({ at: [X(0) - r, yy], rot: (-turned * Math.PI) / 2, alpha: a }, () => g.type(t, [turned * 5, turned * 8], Math.max(25, 13 * g.px), { italic: true, font: "serif", anchor: "start", fill: chalk }));
      name("Steady", up - H / 2 - 14, smooth(s.pair) * (1 - s.track)); name("Eased", -H / 2 - 14, phase(s.pair, 0.6, 1) * (1 - s.track) * (1 - clamp(F)));
      if (held > 0) for (const k of [1, 2]) rod(g, look, [X(k - 1), (k - 1) * F * H], [X(s[`p${k}`]), s[`t${k}`] * F * H], held);
    }));
  },
  notes: {
    answer: "Because nothing with weight starts and stops like that. A real thing needs a push to get up to speed and another to stop, and both take time. Motion that starts at full speed and stops dead skips the pushes. Easing puts them back, with small steps at the ends and large ones in the middle.",
    meet: [["Your own hand", "Reach for a cup. Your hand gathers speed until about half way, then slows down until it touches."], ["Disney's animators", "They called it slow in and slow out, and made it one of their twelve basic principles. Assistants added the crowded drawings from a small chart of ticks."], ["Web pages", "Browsers describe easing with two handles on a curve. The four numbers in cubic-bezier(.45, 0, .55, 1) are the places of the two knobs on this page."], ["Elevators", "The motor eases the car in and out. Without that your knees would buckle at every floor."]],
    number: ["2×", "How fast the middle has to be. Speed up evenly to half way, slow down evenly after it, and the top speed is exactly twice the average."],
    wrong: ["Smooth motion means the same step in every drawing.", "Equal steps are steady, and steady looks like a machine. Motion looks smooth and natural when the steps grow as a thing speeds up and shrink as it slows down."],
    about: { name: "Easing function", wiki: "https://en.wikipedia.org/wiki/Easing_function" }, see: ["mathematics/bezier-curve", "motion/inertia", "design/pen-tool"],
  },
};
/** One strip of paper with its number and two peg holes, the way animation paper is punched. */
function paper(g, look, h, y, n, a, lit, down) {
  const x = 0; g.rect(x, y - h / 2 - 5, WIDE, 5, { fill: look.shadow, alpha: 0.16 * a }); if (lit < 1) for (const [d, k] of [[13, 0.1], [7, 0.12]]) g.rect(x + d * 0.5, y - h / 2 + d * down, WIDE, h, { fill: look.shadow, alpha: k * (1 - lit) * a });
  g.rect(x, y - h / 2, WIDE, h, { fill: g.linear([0, 0], [WIDE, 0], [[0, shade(look.paper, 0.12)], [0.6, look.paper], [1, shade(look.paper, -0.05)]]), stroke: look.edge, width: 1 });
  g.circle([42, y], 9, { fill: shade(look.ground, -0.3), stroke: look.edge, width: 1 }).rect(WIDE - 58, y - 7, 34, 14, { r: 7, fill: shade(look.ground, -0.3), stroke: look.edge, width: 1 });
  if (n && a > 0) g.type(String(n), [84, y + 2], 25, { fill: look.soft, anchor: "middle", alpha: a });
}
/** The drawings underneath: a pile of thirteen is thicker than one. */
function stack(g, look, h, y, deep, lit, down) {
  const d = 11 * deep; if (d < 0.6) return; if (lit < 1) for (const [q, k] of [[1.9, 0.1], [1.4, 0.12]]) g.rect(d * q * 0.5, y - h / 2 + d * q * down, WIDE, h, { fill: look.shadow, alpha: k * (1 - lit) });
  for (const k of [1, 0.66, 0.33]) g.rect(d * k * 0.35, y - h / 2 + d * k * down, WIDE, h, { fill: shade(look.paper, -0.1 - 0.12 * k), stroke: look.edge, width: 0.8 });
}
/** Lamplight that leaks out around the paper. */
function lamp(g, look, y0, y1, a) {
  if (a < 0.01) return; const c = mix(look.paper, look.ground, 0.45), d = 125, m = g.ctx.getTransform(), near = (k, o) => (v) => (Math.round(k * v + o) - o) / k; // on whole pixels, so the pieces meet without a line
  if (Math.abs(m.b) < 1e-6) { y0 = near(m.d, m.f)(y0); y1 = near(m.d, m.f)(y1); } else if (Math.abs(m.a) < 1e-6) { y0 = near(m.c, m.e)(y0); y1 = near(m.c, m.e)(y1); }
  g.rect(0, y0, WIDE, y1 - y0, { fill: c, alpha: 0.32 * a }); const fade = range(9, (i) => [i / 8, alpha(c, 0.5 * a * (1 - i / 8) ** 2.4)]);
  for (const [x, w, y, h, from, to] of [[0, WIDE, y0 - d, d, [0, y0], [0, y0 - d]], [0, WIDE, y1, d, [0, y1], [0, y1 + d]], [-d, d, y0, y1 - y0, [0, 0], [-d, 0]], [WIDE, d, y0, y1 - y0, [WIDE, 0], [WIDE + d, 0]]]) g.rect(x, y, w, h, { fill: g.linear(from, to, fade) });
  for (const [x, y, u, v] of [[0, y0, -1, -1], [WIDE, y0, 1, -1], [0, y1, -1, 1], [WIDE, y1, 1, 1]]) g.rect(Math.min(x, x + u * d), Math.min(y, y + v * d), d, d, { fill: g.radial([x, y], d, fade) });
}
/** The dot's print on one drawing. In the pile you see all thirteen through the paper, so crowded ones build up. */
const print = (g, look, r, p, solid, lit = 0) => g.circle(p, r, { fill: look.red, alpha: lerp(0.3 + 0.12 * lit, 1, solid) }).circle(p, r, { stroke: shade(look.red, -0.35), width: 1.1, alpha: lerp(0.9, 0.5, solid) });
/** The animator's chart: a tick for every drawing. */
const ticks = (g, color, H, xs, y, a) => g.line([[[X(xs[0]), y + H / 2 + 16], [X(xs.at(-1)), y + H / 2 + 16]], ...xs.map((x, i) => [[X(x), y + H / 2 + (i % N ? 9 : 4)], [X(x), y + H / 2 + (i % N ? 23 : 28)]])], { stroke: color, width: 1.3, alpha: a });
/** How much each step differs from the one before it is the push at that drawing. All arrows share one scale. */
function pushes(g, color, H, xs, which, y, a, show) {
  if (show <= 0) return;
  for (const i of which) { const f = ((xs[i + 1] ?? xs[i]) - 2 * xs[i] + (xs[i - 1] ?? xs[i])) * D * PUSH * a, to = X(xs[i]), yy = y + H / 2 + 52; if (Math.abs(f) > 16) g.arrow([to - f, yy], [to, yy], { stroke: color, thick: 11, alpha: show * phase(a, 0, 0.3) }); }
}
function rod(g, look, from, to, a) {
  const B = look.brass, k = [lerp(from[0], to[0], a), lerp(from[1], to[1], a)]; g.with({ alpha: phase(a, 0, 0.3) }, () => {
    g.line([from, k], { stroke: look.edge, thick: 8, cap: "round" }).line([from, k], { stroke: B, thick: 5, cap: "round" });
    g.rect(from[0] - 11, from[1] - 11, 22, 22, { fill: B, stroke: look.edge, width: 1.2 }).rect(from[0] - 7, from[1] - 7, 14, 5, { fill: shade(B, 0.5) });
    g.shadow([k[0] + 5, k[1] + 24], 24, 8, 0.35).circle(k, 24, { fill: g.radial(k, 24, [[0, shade(B, 0.55)], [0.5, B], [1, mix(B, look.edge, 0.45)]], [k[0] - 8, k[1] - 9]), stroke: look.edge, width: 1.3 });
  });
}
