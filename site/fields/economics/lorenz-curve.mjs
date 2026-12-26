// Ten people, 100 coins and one cord. The row of people turns to face the reader and becomes a chart: the cord over their piles is the Lorenz curve.
import { clamp, length, lerp, phase, range, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cast, person } from "./parts.mjs";
import { tower } from "./_lorenz-curve.mjs";

// Ten people and 100 coins. World Inequality Report 2026: of the world's wealth the poorer half owns 2%, the next four tenths 23%, the top tenth 75%.
// Of a year's income they get 8%, 38% and 53%. The split inside each group is illustrative.
const EVEN = Array(10).fill(10), INCOME = [1, 1, 2, 2, 2, 5, 7, 10, 17, 53], WEALTH = [0, 0, 0, 1, 1, 2, 4, 6, 11, 75], ONE = [0, 0, 0, 0, 0, 0, 0, 0, 0, 100];
/** Who has what, for any number of coins held by the richest of the ten: a mix of the two known sharings on either side. */
const share = (last) => { const S = [EVEN, INCOME, WEALTH, ONE], k = last < 53 ? 0 : last < 75 ? 1 : 2, u = clamp((last - S[k][9]) / (S[k + 1][9] - S[k][9])); return S[k].map((v, i) => lerp(v, S[k + 1][i], u)); };
const totals = (a) => a.reduce((o, v) => [...o, o.at(-1) + v], [0]);
const COATS = ["blue", "wheat", "red", "paper", "blue", "red", "wheat", "blue", "red", "wood"], HAT = ["none", "scarf", "none", "straw", "none", "scarf", "none", "none", "straw", "bowler"];

// ---- The row runs along x, the people stand behind their coins. A phone gets thicker coins, so that the stair fills it from top to bottom
const step = (T) => (T ? 43 : 50), thick = (T) => (T ? 7 : 5), FRONT = -44, BACK = 60, DROP = 19;
const sight = (s, T) => (T ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch }), cam = (yaw, pitch, yawT = yaw, pitchT = pitch) => ({ yaw, pitch, yawT, pitchT });
const box = (c, T, pts, [a, b, d, e]) => { const w = space({ look: {} }, sight(c, T)), q = pts(step(T), thick(T)).map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), l = Math.min(...x) - e, t = Math.min(...y) - a; return [l, t, Math.max(...x) + b - l, Math.max(...y) + d - t]; };
const see = (c, pts, pad = [8, 6, 8, 6], ptsT = pts, padT = pad) => ({ frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
/** Everything on the bench from place a to place b, up to n coins on the last pile. */
const row = (a, b, n) => (d, h) => [a * d - 24, b * d + (b === 10 ? 68 : 0)].flatMap((x) => [[x, FRONT, -DROP], [x, BACK, 0], [x, 42, 84]]).concat([[b * d, 0, n * h]]);
const CHART = cam(0, 10), TITLE = cam(-23, 19, -20, 20), ROW = cam(-31, 33, -60, 42), WORLD = cam(20, 25, 22, 25), SIDE = [0.34, 0.09, 0.985, 0.985];

export default {
  ask: "How can one line show how evenly money is shared?",
  opening: { ...CHART, last: 10, cum: 0, line: 0, gap: 0, num: 0, marks: 0, half: 0, even: 1 },
  ...see(CHART, row(0, 10, 101)),
  title: { set: { ...TITLE, last: 75, cum: 1, line: 1, even: 0 }, ...see(TITLE, row(0, 10, 101)), at: "tl", room: [0.3, 0.1, 0.985, 0.99], tallRoom: [0, 0.2, 1, 0.99] },
  beats: [
    { say: "Ten people share 100 coins. Shared evenly, everyone has 10.", at: "bl", set: { ...ROW }, ...see(ROW, row(0.4, 10, 10), undefined, row(3, 10, 10)), room: [0.02, 0.06, 0.99, 0.95] },
    { say: "Add the coins up along the row. Under each person's own goes a silver one for every coin counted before. The tops climb in even steps to 100.", at: "l", set: { cum: 1 }, ...see(CHART, row(0, 10, 101)), room: SIDE },
    { say: "Tie a cord along the tops, and it is straight.", size: "l", at: "tl", room: [0.36, 0.08, 1, 0.98], set: { cum: 1, line: 1 } },
    { say: "Now share the coins the way the world shares its wealth, from the person with least to the person with most. The five on the left have 2 coins between them. The last one has 75.", at: "l", set: { ...WORLD, last: 75, num: 1 }, ...see(WORLD, row(0.3, 10, 81)) },
    { say: "Add them up again. Nine people together get to 25. The last one jumps from there to 100.", at: "l", set: { last: 75, cum: 1 }, ...see(CHART, row(0, 10, 101)), room: SIDE },
    { say: "This time the cord sags. The more of the money sits at the far end, the deeper it hangs below the straight line. This is called a Lorenz curve.", at: "l", set: { last: 75, cum: 1, line: 1, gap: 1 }, room: SIDE },
    { say: "Read it at any person. At the fifth one the cord is 2 coins high, so the poorer half of the row owns 2 of the 100 coins.", at: "br", set: { last: 75, cum: 1, line: 1, half: 1, even: 0 }, ...see(CHART, (d) => [[2.6 * d, FRONT, -DROP], [7.6 * d, 42, 92]], [0, 0, 0, 0], (d) => [[3.5 * d, FRONT, -DROP], [6.5 * d, 42, 96]]), room: [0, 0.06, 1, 0.765] },
    { say: "What people earn in a year is shared more evenly than what they own. The poorer half gets 8 of every 100 coins. Each coin that moves from the rich end toward the poor end lifts the cord.", at: "l", set: { last: 53, cum: 1, line: 1, gap: 1 }, ...see(CHART, row(0, 10, 101)), room: SIDE },
  ],
  play: { say: "Pull the cord at the ninth person until it lies on the dashed line for the world's income, then on the one for its wealth. Every coin the others lose lands on the last pile.", at: "l", ...see(CHART, row(0, 10, 101), [8, 34, 8, 6], undefined, [8, 40, 8, 4]), set: { last: 30, cum: 1, line: 1, gap: 1, marks: 1 }, room: SIDE },
  handles: [{ key: "last", min: 10, max: 100, from: 9, label: "Coins held by the richest of the ten", value: (s) => `The richest has ${Math.round(s.last)} of the 100 coins, and the poorer half of the row has ${Math.round(totals(share(s.last))[5])}`, at: (s, env) => space(env, sight(s, env.tall)).p([9 * step(env.tall), 0, (100 - s.last) * thick(env.tall)]) }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look } = env, T = env.tall, d = step(T), h = thick(T), X = (i) => i * d, W = X(10), w = space(g, sight(s, T)), has = share(s.last), sum = totals(has), tied = phase(s.line, 0.55, 0.98), old = mix(look.silver, look.ground, 0.12);
    // the bench they stand on, with their places cut into it. Shadows fall on it, and past its edge onto the cloth
    const x0 = -24, x1 = W + 68, y0 = FRONT, y1 = BACK, corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], L = w.light, fall = (0.62 / L[2]) * DROP, o = w.p([0, 0, 0]), low = w.p([-L[0] * fall, -L[1] * fall, -DROP]).map((v, i) => v - o[i]);
    w.casts = [[[0, 0]]]; cast(w, corners.flatMap(([x, y]) => [[x, y, 0], [x, y, -DROP]]), { on: -DROP }); const under = w.casts, falls = [[[0, 0]]]; w.casts = falls;
    w.box({ at: [(x0 + x1) / 2, (y0 + y1) / 2, -DROP], size: [x1 - x0, y1 - y0, DROP], color: look.wood, layer: -4 });
    w.decal([0, y0, 0], [1, 0, 0], [0, 0, -1], () => { g.line([5.5, 11, 14.5].map((y, k) => range(40, (i) => [x0 + 4 + (i / 39) * (x1 - x0 - 8), y + Math.sin(i * 0.5 + k * 2) * 0.5])), { stroke: shade(look.wood, -0.35), width: 0.8, alpha: 0.7 }); for (let i = 1; i <= 10; i++) g.type(String(i), [X(i), 9.6], 13, { fill: look.paper, weight: 600 }); }, { layer: -3 });
    range(10, (i) => {
      const before = sum[i] * phase(s.cum, i * 0.035, 0.66 + i * 0.035), x = X(i + 1), rich = i === 9;
      person(w, look, { at: rich ? [x + 47, 4] : [x, 42], coat: COATS[i] === "wood" ? mix(look.red, look.edge, 0.45) : look[COATS[i]], hat: HAT[i], hatColor: HAT[i] === "scarf" ? look.paper : undefined, face: rich ? -110 : -90 });
      tower(w, look, [x, 0], [[before, old], [has[i], look.copper]], h);
      if (s.num > 0) w.label(String(Math.round(has[i])), rich ? [x, 0, has[i] * h] : [x, 42, 97], { shift: [0, rich ? -28 : -13], size: rich ? 30 : T ? 17 : 21, serif: true, alpha: phase(s.num, 0.45 + i * 0.03, 0.7 + i * 0.03) * (1 - phase(s.cum, 0, 0.2)), layer: 6 });
    });
    w.paint([0, 0, -DROP], () => g.poly([...under, ...falls.map((q) => q.map((p) => [p[0] + low[0], p[1] + low[1]]))], { fill: look.shadow, alpha: 0.46 }), { layer: -5 });
    w.paint([0, 0, 0], () => g.with({ clip: corners.map((c) => w.p([...c, 0])) }, () => g.poly(falls, { fill: look.shadow, alpha: 0.46 })), { layer: -1 });

    // the even sharing as a plain string, the real one as a gold cord through the tops
    const on = (x, n) => w.p([x, 0, n * h]), cord = range(11, (i) => on(X(i), sum[i])), string = [on(0, 0), on(W, 100)], mid = (x) => { const k = Math.min(9, Math.floor(x / d + 1e-9)); return lerp(sum[k], sum[k + 1], x / d - k); };
    if (s.gap > 0) w.paint([0, 90, 0], () => { const n = 60; range(n - 1, (j) => { const x = ((j + 1) / n) * W, a = (x / W) * 100, b = mid(x), u = phase(s.gap, 0.74 + (j / n) * 0.16, 0.84 + (j / n) * 0.16); if (u > 0 && a - b > 0.2) g.line([on(x, a), on(x, lerp(a, b, u))], { stroke: look.gold, width: j % 6 === 5 ? 1.5 : 0.9, alpha: 0.62 }); }); }, { layer: -2 });
    if (s.marks > 0) w.paint([0, -60, 0], () => [[INCOME, "Income"], [WEALTH, "Wealth"]].forEach(([a, name], k) => { const t = totals(a), pts = range(11, (i) => on(X(i), t[i])), end = on(X(9), t[9]), far = [on(W, 0)[0] + 30, end[1]]; for (const l of [pts, [end, far]]) g.line(l, { stroke: look.edge, width: 4.4, alpha: 0.6 * s.marks }).line(l, { stroke: look.ink, width: 2, dash: [6, 5], alpha: s.marks }); g.label(name, [far[0] + 5, far[1]], { anchor: "start", size: 15, alpha: s.marks }); }), { layer: 5 });
    if (tied > 0) w.paint([0, -50, 0], () => {
      const run = tied * length(cord), plain = upto(string, tied); if (s.even > 0) g.line(plain, { stroke: look.edge, thick: 2.6 + 2 * g.px, alpha: s.even }).line(plain, { stroke: look.paper, thick: 2.2, alpha: s.even });
      const pts = upto(cord, tied); g.line(pts.map(([x, y]) => [x + 2, y + 4]), { stroke: look.shadow, thick: 5, alpha: 0.35, join: "round" }); g.cord(pts, 5.4, look.gold, { twist: 7 });
      let far = 0; cord.forEach((p, i) => { if (i) far += Math.hypot(p[0] - cord[i - 1][0], p[1] - cord[i - 1][1]); const k = clamp((run - far) / 14 + (tied >= 1 ? 1 : 0)); if (k > 0) g.circle(p, 6.4, { fill: g.radial(p, 7, [[0, shade(look.gold, 0.55)], [0.5, look.gold], [1, shade(look.gold, -0.35)]], [p[0] - 2, p[1] - 2.6]), stroke: look.edge, width: 1.1, alpha: k }); });
    }, { layer: 6 });
    w.done();
    if (s.half > 0) { const p = cord[5]; g.label("2 coins", [p[0], p[1] - 17], { size: 22, serif: true, alpha: phase(s.half, 0.6, 1) }); }
  },
  notes: {
    answer: "Line people up from poorest to richest and add up their money along the way. A line through the running totals is straight if everyone has the same. If most of the money belongs to a few, the line stays low for a long time and then shoots up. The deeper it sags, the less even the sharing.",
    meet: [["Wisconsin, 1905", "Max Lorenz published the curve while he was a student. He wanted to compare how evenly countries share their wealth, whatever their size."], ["The Gini number", "News reports often give one number for inequality. It is the share of the space under the straight line that the sag takes up: 0 when all have the same, close to 1 when one person has everything."], ["A field of plants", "Ecologists draw the same curve for the sizes of plants, to see how much of a field belongs to a few big ones."]],
    number: ["75%", "Share of the world's wealth owned by the richest tenth of adults, from the World Inequality Report 2026. The poorer half owns about 2%. How the coins split inside each group is our own sketch."],
    wrong: ["The average tells you how people are doing.", "Ten coins each and 100 coins for one person have the same average, 10. The curve tells them apart at a glance."],
    about: { name: "Lorenz curve", wiki: "https://en.wikipedia.org/wiki/Lorenz_curve" }, see: ["economics/tragedy-of-the-commons", "economics/compound-interest"],
  },
};
