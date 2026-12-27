// Five wooden people stand on a light plank at the money they make. The brass support finds the mean, and the red head is the median.
import { clamp, lerp, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { STEP as WIDE, beam, mean, median, person, sum, wedge } from "./parts.mjs";

// One step is ten thousand dollars. Four people never move. The fifth starts at 90,000 and gets rich.
const FOUR = [1, 3, 5, 7], BILLION = 1e5, S = Math.sin(rad(24));
// a phone gets shorter steps and a taller support, so the long plank still fills the screen
const sizes = (env) => (env.tall ? { step: 14.5, h: 84, high: 104, pad: 34 } : { step: WIDE, h: 96, high: 58, pad: 33 });
const dollars = (v) => "$" + String(Math.round(v * 1e4)).replace(/\B(?=(\d{3})+$)/g, ",");

/** Everything the picture needs, worked out from where she stands. */
function scene(s, env) {
  const { step: STEP, high, pad } = sizes(env), rich = s.far > 0 ? s.rich * (BILLION / s.rich) ** smooth(phase(s.far, 0.25, 1)) : s.rich, all = [...FOUR, rich], m = mean(all), pivot = lerp(5, m, s.even);
  // which value stands at the middle of the picture: 5, or the support when we go after it
  const go = phase(s.far, 0, 0.3) * (1 - s.home ** 3 * (4 - 3 * s.home)), k = Math.log(Math.max(2, pivot - 4)), eye = 5 + (pivot - 5) * (go >= 1 ? 1 : go <= 0 ? 0 : (Math.exp(k * go) - 1) / (Math.exp(k) - 1));
  const at = [(pivot - eye) * STEP, 0], to = Math.max(s.len, rich + 1), pull = sum(all.map((v) => v - pivot)), end = (pull > 0 ? to - pivot : pivot) * STEP + pad;
  // a plank that is not balanced tips until its end meets the floor
  const tilt = ((Math.sign(pull) * Math.asin(Math.min(0.5, (high + 12) / end)) * 180) / Math.PI) * smooth(Math.abs(pull) / 3);
  return { high, rich, all, m, mid: median(all), pivot, eye, to, b: { at, pivot, tilt, step: STEP, pad, every: 0 } };
}
/** The page point under somebody's feet. deep: 0 is the front edge of the plank, 30 the back. */
function feet(b, v, deep = 17) {
  const t = rad(b.tilt), x = (v - b.pivot) * b.step;
  return [b.at[0] + x * Math.cos(t) + 18 * Math.sin(t), b.at[1] + x * Math.sin(t) - 18 * Math.cos(t) - deep * S];
}
/** Painted strips on the floor, one for each person: how many steps they stand from the support, laid end to end.
 *  Wide screens lay them left and right of the support. A phone lays the left side above the right side, both starting at one brass stop. */
function strips(g, look, c, a) {
  const STEP = c.b.step, tall = STEP < WIDE, k = tall ? 1.9 : 1, h = 18 * k, long = sum(c.all.map((v) => Math.max(0, v - c.pivot))) * STEP, x0 = c.b.at[0] - (tall ? long / 2 : 0), top = c.high + 54;
  g.with({ alpha: a }, () => { for (const right of [-1, 1]) {
    const side = tall ? 1 : right, y = top + (tall && right > 0 ? h + 11 : 0); let x = x0 + side * 2;
    for (const [v, color] of c.all.map((v, i) => [v, i === 4 && v > 9 ? look.brass : tint(look, v, c.mid, 1)]).filter(([v]) => (v - c.pivot) * right > 0.01).sort((p, q) => Math.abs(p[0] - c.pivot) - Math.abs(q[0] - c.pivot))) {
      const n = Math.abs(v - c.pivot), w = n * STEP, l = side < 0 ? x - w : x;
      g.shadow([l + w / 2 + 2, y + h + 2], w * 0.56, 5, 0.4).rect(l, y, w, h, { fill: color, stroke: look.edge, width: 1.2 }).rect(l, y, w, 3.4, { fill: shade(color, 0.4) });
      g.line(range(Math.ceil(n - 0.001) - 1, (i) => { const q = x + side * (i + 1) * STEP; return [[q, y + h - 4.5], [q, y + h]]; }), { stroke: look.edge, width: 1, alpha: 0.7 });
      if (w > 8 * k - 1) g.type(String(Math.round(n * 10) / 10), [l + w / 2, y + h / 2 + 0.2], 13 * k, { fill: shade(color, 0.93), weight: 600 });
      x += side * w;
    }
  } const stop = [[x0, top - 7], [x0, top + h + 7 + (tall ? h + 11 : 0)]]; g.line(stop, { stroke: look.edge, thick: 4 + 2 * g.px, cap: "butt" }).line(stop, { stroke: look.brass, thick: 4, cap: "butt" }); });
}
/** How deep on the plank she stands: 20 is in line, 5 is in front of a person she is passing. */
const front = (v) => lerp(5, 20, phase(Math.min(...FOUR.map((f) => Math.abs(v - f))), 1.2, 1.9));
/** Heads: red for the one in the middle, blue below, ochre above. on = 0 leaves them plain wood. */
const tint = (look, v, mid, on) => { const t = smooth(Math.abs(v - mid) / 0.4); return mix(look.wood, mix(look.red, v < mid ? look.blue : look.ochre, t), on); };

export default {
  ask: "How can the average leap when only one person got richer?",
  opening: { rich: 9, len: 10, even: 1, heads: 0, gold: 0, sum: 0, far: 0, home: 0 },
  frame: [-150, -138, 300, 238], tall: [-108, -136, 216, 290],
  title: { set: { rich: 16, len: 17, even: 0, heads: 1, gold: 1 }, frame: [-128, -160, 420, 250], tall: [-106, -170, 304, 340] },
  beats: [
    { say: "Five people stand on a very light plank, each at the money they make in a year. One step is ten thousand dollars.", set: {} },
    { say: "It balances here, because the steps on the left match the steps on the right. This point is the mean. Share all the money equally and each person gets this much.", at: "l", set: { sum: 1 }, frame: [-150, -138, 300, 276], tall: [-98, -122, 196, 360] },
    { say: "Now count in from both ends. Two on the left, two on the right, and one person left over. That person is the median.", at: "r", set: { heads: 1 }, frame: [-146, -140, 292, 238], tall: [-100, -136, 200, 280] },
    { say: "One of them gets rich and walks out along the plank. The farther she goes, the harder she pulls it down.", at: "bl", set: { heads: 1, gold: 1, rich: 24, len: 25, even: 0 }, frame: [-150, -140, 620, 240], tall: [-90, -235, 386, 430] },
    { say: "To hold her, the support has to slide to eighty thousand dollars. That is the new mean, and four of the five make less.", at: "bl", set: { heads: 1, gold: 1, rich: 24, len: 25, sum: 1 }, frame: [-306, -140, 760, 276], tall: [-84, -155, 386, 430] },
    { say: "The middle person has not moved. Two people still stand on the left and two on the right, however far away one of them is.", at: "r", set: { heads: 1, gold: 1, rich: 24, len: 25 }, frame: [-114, -124, 184, 140], tall: [-68, -143, 152, 235] },
    { say: "Pay her a billion, and the five make about 200 million on average.", size: "l", at: "l", flood: "blue", set: { heads: 1, gold: 1, rich: 24, len: 25, far: 1 }, frame: [-72, -37, 144, 140], tall: [-80, -120, 160, 230] },
    { say: "At one centimeter a step she is now a kilometer away, and the median is still fifty thousand. The mean counts every step she takes. The median only counts how many people stand on each side.", at: "tl", set: { heads: 1, gold: 1, rich: 24, len: 25, far: 1, home: 1 }, frame: [-160, -150, 420, 190], tall: [-88, -150, 176, 250] },
  ],
  play: { say: "Walk her back along the plank. In two places the support ends up right under the red head. Find both.", at: "bl", set: { heads: 1, gold: 1, rich: 24, len: 25, far: 0, home: 0 }, frame: [-150, -140, 620, 240], tall: [-84, -190, 386, 405] },
  handles: [{ key: "rich", min: 0, max: 24, label: "Her pay, in steps of ten thousand dollars", value: (s, env) => { const c = scene(s, env), d = (v) => dollars(Math.round(v * 10) / 10); return `She makes ${d(c.rich)}. The mean is ${d(c.m)} and the median is ${d(c.mid)}`; }, from: 9, at: (s, env) => { const c = scene(s, env), p = feet(c.b, c.rich, front(c.rich)); return [p[0], p[1] - sizes(env).h * 0.36]; } }],
  draw(g, s, env) {
    const { look, view } = env, c = scene(s, env), { b } = c, STEP = b.step, night = phase(s.far, 0.3, 0.8) * (1 - phase(s.home, 0.1, 0.5)), near = (x) => x > view[0] - 80 && x < view[2] + 80;
    if (night > 0) g.flood(look.blue, { alpha: night });
    if (near(b.at[0])) wedge(g, look, b.at, { h: c.high, w: env.tall ? 70 : 58 });
    // only the part of the plank in view is drawn
    const v0 = c.eye + view[0] / STEP - 4, v1 = c.eye + view[2] / STEP + 4, from = Math.max(0, Math.floor(v0 / 5) * 5), to = Math.min(c.to, Math.ceil(v1 / 5) * 5);
    if (Math.abs(b.tilt) > 0.5) { const k = Math.sign(b.tilt), l = ((k > 0 ? to - b.pivot : b.pivot) * STEP + b.pad) * Math.cos(rad(b.tilt)); g.shadow([b.at[0] + k * (l - 34), c.high + 15], 74, 11, 0.55 * phase(Math.abs(b.tilt), 0.5, 4)); }
    beam(g, look, { ...b, from, to });
    const t = rad(b.tilt);
    for (let v = from; v <= to; v += 5) { const p = feet(b, v, 0), q = [p[0] - 12.6 * Math.sin(t), p[1] + 12.2 * Math.cos(t)]; g.line([p, [p[0] - 5 * Math.sin(t), p[1] + 5 * Math.cos(t)]], { stroke: look.edge, width: 1.6 }); g.type(dollars(v), q, env.tall ? (v < 1000 ? 13 : 11) : 9.5, { fill: look.edge, weight: 600, rot: t }); }
    if (s.sum > 0) strips(g, look, c, phase(s.sum, 0.5, 0.9));
    const peg = (v, deep, body) => { const p = feet(b, v, deep); if (near(p[0])) g.with({ at: p, rot: t }, () => person(g, look, [0, 0], { h: sizes(env).h, color: tint(look, v, c.mid, s.heads), body })); };
    for (const v of FOUR) peg(v, 20, look.cream);
    // she stands in line with the others, and steps to the front edge to walk past somebody
    peg(c.rich, front(c.rich), mix(look.cream, shade(look.brass, 0.16), s.gold));
  },
  notes: {
    answer: "The mean adds up every dollar and shares the total equally, so one huge income pulls it far from everyone else. The median is the person in the middle of the line. It depends only on how many people stand on each side, so the richest can get as rich as they like and it stays put.",
    meet: [
      ["House prices", "In the United States, reports on home sales usually give the median, so that a few mansions don't make a town look more expensive than it is."],
      ["Legs", "Almost everybody has more than the mean number of legs. Some people have one or none and hardly anyone has ever had three, so the mean is a little under two."],
      ["Pay", "When a company says what its people make on average, ask which average. A few very large salaries lift the mean and barely touch the median."],
    ],
    number: ["$200M", "About the mean yearly pay of five people when one of them makes a billion dollars. The median of the same five is $50,000."],
    wrong: ["Half of all people are below average.", "At least half are at the median or below it. The share below the mean can be far bigger or smaller. In this story it is four people out of five."],
    about: { name: "Median", wiki: "https://en.wikipedia.org/wiki/Median" }, see: ["statistics/percentile", "statistics/standard-deviation", "mechanics/leverage"],
  },
};
