import { TAU, clamp, easeIn, gauss, lerp, part, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { ALONE, CHOICES, ODDS, SENTENCE, attend, blend, block, dot, miss, missBar, softmax, wordWidth } from "./parts.mjs";

// A horn whose half width at depth d is R e^(-d/D). A disc as wide as its share of the guess stops where it no longer fits,
// at depth D times -ln(share): the loss itself. Nothing here is posed, the horn does the sum.
const R = 230, D = 130, TILT = 0.2, HALF = Math.log(2), wide = (d) => R * Math.exp(-d / D), MOON = CHOICES.indexOf("moon");
const wall = (d) => 4 + 9 * Math.exp(-d / 260);
const ORDER = ["coin", "cloud", "star", "moon", "mist", "sun", "spoon"].map((w) => CHOICES.indexOf(w)), COATS = { coin: "brass", cloud: "smoke", star: "rose", moon: "bone", mist: "celadon", sun: "clay", spoon: "plum" };

// Six guesses, one for each word of the line after the first, by a very small model that really learns here.
// It has 13 words, 12 numbers in, and settings that start out random. Each step turns every setting a little toward a smaller loss.
const LINE = [...SENTENCE.map((w) => w.toLowerCase()), "moon"], VOCAB = [...new Set([...LINE, ...CHOICES])];
const STATES = range(6, (i) => { const seen = LINE.slice(0, i + 1); return blend(seen.at(-1), seen, attend(seen)); });
const STEPS = 40, TRAINED = (() => {
  const M = VOCAB.map((_, v) => range(12, (j) => gauss(v * 12 + j, 8) * 1.25)), log = [];
  for (let n = 0; n <= STEPS; n++) {
    const odds = STATES.map((x) => softmax(M.map((row) => dot(row, x)))); log.push(odds.map((o, i) => miss(o[VOCAB.indexOf(LINE[i + 1])])));
    M.forEach((row, v) => row.forEach((_, j) => { row[j] -= 0.55 * STATES.reduce((a, x, i) => a + (odds[i][v] - (VOCAB[v] === LINE[i + 1] ? 1 : 0)) * x[j], 0) / 6 * 3; }));
  }
  return log;
})();
const learned = (i, k) => { const n = clamp(k) * STEPS, a = Math.min(STEPS - 1, Math.floor(n)); return lerp(TRAINED[a][i], TRAINED[a + 1][i], n - a); };
const average = (k) => range(6, (i) => learned(i, k)).reduce((a, b) => a + b, 0) / 6;
const seat = (i, tall) => (tall ? [(i % 3 - 2) * 560, (Math.floor(i / 3) - 1) * 1180] : [(i - 5) * 540, 0]);

const arcs = (y, r, a, b, n = 44) => range(n + 1, (i) => { const u = lerp(a, b, i / n); return [Math.cos(u) * r, y + Math.sin(u) * r * TILT]; });
const back = (y, r) => arcs(y, r, Math.PI, TAU);
// lathe lines, closer together where the horn is thinner
const RINGS = (() => { const out = []; for (let d = 9; d < 940; d += Math.max(1.6, wide(d) * 0.085)) out.push(d); return out; })();
/** The horn, cut in half from top to bottom. We see the inside of the far half and the cut edge of the brass. */
function horn(g, look, { depth = 7.2, slices = 46, fine = true, hot = 0, marks = 1 }) {
  const cut = (i) => (i / slices) ** 1.25 * depth * D, dark = mix(shade(look.brass, -0.62), look.ground, 0.25);
  for (let i = 0; i < slices; i++) {
    const a = cut(i), b = cut(i + 1), ra = wide(a), rb = wide(b), k = 0.92 - 0.35 * (i / slices), c = (v) => mix(dark, shade(look.brass, v), k);
    const paint = g.linear([-ra, 0], [ra, 0], [[0, shade(dark, -0.45)], [0.22, dark], [0.5, c(-0.42)], [0.72, c(-0.05)], [0.8, c(0.32)], [0.88, c(-0.06)], [1, c(-0.4)]]);
    g.poly([...back(a, ra), ...back(b + 0.8, rb).reverse()], { fill: paint, stroke: paint, width: 0.8 });
  }
  // fine lines left by the lathe, and one engraved line at every halving
  const rings = RINGS.filter((d, i) => (fine ? d < depth * D : d < 330 && i % 2));
  g.line(rings.map((d) => back(d, wide(d))), { stroke: look.edge, width: 0.7, alpha: 0.28 });
  for (let n = 1; n * HALF < depth && marks > 0; n++) { const d = n * HALF * D, r = wide(d); g.line(back(d, r), { stroke: look.edge, width: 1.9, alpha: 0.8 * marks }).line(back(d + 1.6 * Math.min(1, r / 60), r), { stroke: shade(look.brass, 0.75), width: 1, alpha: 0.85 * marks }); }
  if (hot > 0) g.with({ clip: [[-R, -R * TILT], [R, -R * TILT], ...range(40, (i) => [wide(i * 20), i * 20]), ...range(40, (i) => [-wide((39 - i) * 20), (39 - i) * 20])] }, () => g.glow([0, D * hot * 0.5], 90 + D * hot * 0.7, look.ember, 0.34));
  // the cut brass, bright, with file marks across it
  const N = fine ? 69 : 26, ds = range(N + 1, (i) => (i / N) ** 1.2 * depth * D);
  for (const e of [-1, 1]) {
    const edge = [...ds.map((d) => [e * wide(d), d]), ...[...ds].reverse().map((d) => [e * (wide(d) + wall(d)), d])];
    for (let i = 0; i < N; i++) { const a = ds[i], b = ds[i + 1] + 0.4, p = g.linear([e * wide(a), 0], [e * (wide(a) + wall(a)), 0], [[0, shade(look.brass, e < 0 ? 0.62 : 0.3)], [0.18, shade(look.brass, e < 0 ? 0.3 : 0.06)], [1, shade(look.brass, e < 0 ? 0.02 : -0.3)]]); g.poly([[e * wide(a), a], [e * (wide(a) + wall(a)), a], [e * (wide(b) + wall(b)), b], [e * wide(b), b]], { fill: p, stroke: p, width: 0.6 }); }
    if (fine) g.hatch(edge, { gap: 2.6, slope: 1, stroke: shade(look.brass, -0.6), width: 0.6, alpha: 0.4 }); g.poly(edge, { stroke: look.edge, width: 1.3 });
    const c = [e * (R + 9), -5]; g.circle(c, 13, { fill: g.radial([c[0] - 4, c[1] - 5], 17, [[0, shade(look.brass, 0.75)], [0.5, look.brass], [1, shade(look.brass, -0.5)]]), stroke: look.edge, width: 1.2 });
  }
}
/** The far half of the rolled rim, behind everything that stands in the mouth. */
const lip = (g, look) => { const l = back(-5, R + 9); g.line(l, { stroke: look.edge, thick: 24 }).line(l, { stroke: g.linear([-R, 0], [R, 0], [[0, shade(look.brass, 0.2)], [0.3, shade(look.brass, 0.5)], [0.6, look.brass], [1, shade(look.brass, -0.4)]]), thick: 21 }).line(l.map(([x, y]) => [x, y - 5]), { stroke: shade(look.brass, 0.85), thick: 2.2, alpha: 0.8 }); };
const thickOf = (r) => clamp(r * 0.26, 0.5, 17);
/** A turned, lacquered disc. y is the level of its widest line, where it touches the horn. */
function puck(g, look, x, y, r, color, lit = 0, a = 1) {
  if (a <= 0 || r < 0.02) return; const h = thickOf(r), c = mix(color, look.spark, lit * 0.92), top = y - h * 0.75, low = y + h * 0.25, q = r - Math.min(r * 0.06, 2.6);
  g.with({ at: [x, 0], alpha: a }, () => {
    if (lit > 0) g.glow([0, top], r * 1.5 + 14, look.spark, 0.4 * lit);
    g.poly([...arcs(low, q, 0, Math.PI), [-r, y - h * 0.2], ...arcs(top, q, Math.PI, 0), [r, y - h * 0.2]], { fill: g.linear([-r, 0], [r, 0], [[0, shade(c, -0.25)], [0.2, shade(c, 0.12)], [0.3, shade(c, 0.45)], [0.42, shade(c, 0.05)], [1, shade(c, -0.52)]]), stroke: look.edge, width: 1.2 });
    g.with({ at: [0, top], scale: [1, TILT] }, () => { g.circle([0, 0], q, { fill: g.linear([-q, -q], [q, q], [[0, shade(c, 0.42)], [0.55, shade(c, 0.1)], [1, shade(c, -0.18)]]), stroke: shade(c, 0.6), width: 0.8 }); if (r > 14) g.circle([0, 0], q * 0.84, { stroke: shade(c, -0.45), width: 0.9, alpha: 0.55 }).circle([0, 0], q * 0.82, { stroke: shade(c, 0.7), width: 0.7, alpha: 0.5 }); if (lit) g.circle([0, 0], q, { fill: g.radial([0, 0], q, [[0, look.flare], [0.35, alpha(look.spark, 0.7)], [1, alpha(look.spark, 0)]]), alpha: lit * 0.8, blend: "screen" }); });
  });
}
const says = (p) => (p >= 0.2 ? `${Math.round(p * 100)}%` : p >= 0.01 ? `${(p * 100).toFixed(1).replace(".0", "")}%` : `${(p * 100).toPrecision(1)}%`), TRAY = -128;
const pressed = (env) => { let best = null; for (const n of ["moon", "mist", "spoon"]) { const t = env.since?.[n] ?? Infinity; if (t < 60 && (!best || t < best.t)) best = { word: n, t }; } return env.hands ? best : null; };

export default {
  ask: "How can one number say how wrong a guess was?",
  opening: { deep: miss(ODDS[MOON]), sure: 0, tray: 1, open: 1, away: 1, fall: 1, bar: 1, row: 0, train: 0, tags: 1 },
  frame: [-330, -190, 660, 560], tall: [-290, -230, 580, 700],
  title: { set: { deep: HALF * 2.5, tags: 0 }, frame: [-290, -110, 610, 480], tall: [-262, -150, 524, 640], at: "bl" },
  beats: [
    { say: "“Over the sea rose a silver ...” A model shares out its guess for the next word. The wider the disc, the likelier the word.", at: "tl", set: { open: 0, away: 0, fall: 0, bar: 0, tags: 0 }, frame: [-350, -222, 700, 350], tall: [-262, -190, 524, 780] },
    { say: "The real next word was moon. The other discs are moved aside, and moon drops into a horn.", at: "r", set: { away: 0, bar: 0, tags: 0 }, frame: [-480, -220, 960, 620], tall: [-330, -260, 660, 760] },
    { say: "The horn narrows, so the disc stops where it no longer fits. How far it fell is one number, called the loss. The horn is the rule that gives it, the loss function.", at: "r", set: {}, frame: [-330, -80, 560, 330], tall: [-262, -110, 524, 420] },
    { say: "A disc half as wide as the mouth stops at the first line. Halve it, and it sinks to the next. Halve it again, and it sinks by the same step.", at: "l", set: { deep: HALF * 3 }, frame: [-330, -80, 640, 560], tall: [-290, -110, 580, 640] },
    { say: "Here the model put most of its guess on coin. Moon was left with a sliver, and falls a long way.", at: "l", set: { sure: 1, away: 0.08, deep: miss(ALONE[MOON]) }, frame: [-552, -230, 1112, 800], tall: [-420, -260, 840, 1000] },
    { say: "Below it the horn keeps narrowing and never closes. A word given no chance at all would fall forever.", at: "r", set: { sure: 1, deep: miss(ALONE[MOON]), tags: 1 }, frame: [-50, 418, 100, 128], tall: [-34, 420, 68, 120] },
    { say: "Being sure and wrong costs the most.", size: "l", at: "bl", room: [0.54, 0.07, 0.97, 0.96], set: { deep: Math.log(1000) }, frame: [-330, -110, 660, 1050], tall: [-290, -110, 580, 1070] },
    { say: "A model guesses every word of a text this way. Add up the falls, divide by the number of words, and one number is left for the whole text.", at: "tl", set: { deep: TRAINED[0][5], row: 1, tags: 0 }, frame: [-2960, -190, 3240, 930], tall: [-1400, -1420, 1680, 2130] },
    { say: "Training turns the model's knobs to lift that line. The more of its guess goes to the right word, the wider the disc, and the shorter the fall. A perfect guess would not fall at all.", at: "tl", set: { deep: TRAINED[STEPS][5], row: 1, train: 1, tags: 0 }, frame: [-1350, -235, 1620, 640], tall: [-1400, -1420, 1680, 2130] },
  ],
  play: { say: "Drag the disc to the one place where nothing is lost. Or keep the guess as it was, and find the word that costs the model the most.", at: "l", set: { deep: HALF * 1.6, sure: 0, open: 1, away: 1, fall: 1, bar: 1, row: 0, train: 0, tags: 1 }, frame: [-330, -230, 660, 1110], tall: [-300, -230, 600, 1090] },
  choices: true, buttons: ["moon", "mist", "spoon"].map((name) => ({ name, label: `It was ${name}`, from: 10, lasts: 2.6, set: { deep: miss(ODDS[CHOICES.indexOf(name)]) } })),
  handles: [{ key: "deep", min: 0, max: 6.6, label: "The loss: how far the disc has fallen", from: 10, value: (s) => `A loss of ${s.deep.toFixed(2)}, for a word that got ${says(Math.exp(-s.deep))} of the guess`, at: (s) => [Math.max(wide(s.deep * D) * 0.72, 0), s.deep * D - 2], drag: (p) => p[1] / D }],
  draw(g, s, env) {
    const { look, view, px } = env, press = pressed(env), t = press?.t ?? 9, name = press ? press.word : "moon", pick = CHOICES.indexOf(name);
    const open = press ? phase(t, 0.55, 1.15) : s.open, away = press ? phase(t, 0.7, 1.5) : s.away, goal = press ? miss(ODDS[pick]) : s.deep;
    // a real fall: the drop takes longer the deeper it goes
    const odds = CHOICES.map((_, i) => lerp(ODDS[i], ALONE[i], s.sure)), drop = press ? clamp(((t - 0.95) / (0.32 + 0.13 * Math.sqrt(goal))) ** 2 * (t > 0.95)) : easeIn(part(s.fall, 0.66, 1)), bar = press ? phase(t, 1.5, 2.3) : s.bar;
    const deep5 = lerp(goal, learned(5, s.train), s.row);
    // the bench behind the horns
    const benchAt = (y) => { const x0 = view[0] - 20, x1 = view[2] + 20, c = mix(look.plum, look.night, 0.5); g.rect(x0, y - 78, x1 - x0, 22, { fill: shade(c, 0.16) }).rect(x0, y - 57, x1 - x0, 44, { fill: g.linear([0, y - 57], [0, y - 13], [[0, shade(c, 0.02)], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1 }).rect(x0, y - 22, x1 - x0, 2, { fill: look.brass, alpha: 0.7 }); };
    for (let i = 5; i >= 0; i--) {
      const [x, y] = seat(i, env.tall), off = i === 5 ? 0 : (1 - s.row) * -2600; if (i === 5 || (i === 2 && env.tall && s.row > 0)) g.with({ at: [i === 2 ? off : 0, 0] }, () => benchAt(y));
    }
    for (let i = 0; i < 6; i++) {
      const [sx, sy] = seat(i, env.tall), x = sx + (i === 5 ? 0 : (1 - s.row) * -2600); if (x + R + 40 < view[0] || x - R - 40 > view[2]) continue;
      const d = i === 5 ? deep5 : learned(i, s.train), own = i === 5 && !(s.row > 0.98), r = own ? R * Math.exp(-goal) : R * Math.exp(-d);
      g.with({ at: [x, sy] }, () => {
        if (s.row > 0) { const w = space(g, { yaw: 0, pitch: 12 }), rise = i === 5 ? (1 - s.row) * 500 : 0; block(w, look, { at: [0, 0, 66 + rise], text: LINE[i + 1], size: [220, 70, 92], type: 84, lit: 0 }).done(); }
        lip(g, look); horn(g, look, { slices: i < 5 ? 22 : 46, fine: i === 5 && s.row < 1, hot: bar * d * (i === 5 ? drop : 1), marks: 1 - 0.7 * s.row });
        const rowX = own ? places(odds)[pick].x : 0, yy = lerp(TRAY - 4, d * D, i === 5 ? drop : 1), xx = lerp(rowX, 0, i === 5 ? phase(drop, 0, 0.3) : 1), shown = own ? lerp(R * odds[pick], r, drop) : r;
        if (!(own && drop === 0)) puck(g, look, xx, yy, shown, own ? look[COATS[name]] : look.bone, own ? Math.max(phase(open, 0, 0.3), s.row) : 1);
        // the disc from the time before is lifted out first
        if (own && press && t < 0.34) { const y0 = s.deep * D; puck(g, look, 0, lerp(y0, -760, (t / 0.34) ** 2), wide(y0), look.bone, 1); }
        // the rim, level with a perfect guess
        g.line([[-R, 0], [R, 0]], { stroke: look.ink, width: 1.1, alpha: 0.55 * bar, dash: [2, 5] });
        const top = yy - thickOf(shown) * 0.75, thick = lerp(Math.max(clamp(shown * 0.42, 0.3, 13), Math.min(2.6 * px, shown * 1.1)), 13, s.row), k = thick / 14; if (top > 1) g.with({ scale: k }, () => missBar(g, look, [0, 0], [0, top / k], { grow: bar, thick: 14, glow: 0 }));
        // a notch in the bar at every halving
        if (own && bar > 0) g.line(range(9, (n) => (n + 1) * HALF * D).filter((m) => m < top * bar - 6).map((m) => [[-thick / 2, m], [thick / 2, m]]), { stroke: look.edge, thick: Math.min(3, thick * 0.3), alpha: s.tags * (1 - s.row) });
      });
    }
    // the average fall of all six
    if (s.row > 0) { const h = average(s.train) * D, a = phase(s.row, 0.7, 1); for (const [x0, x1, y] of env.tall ? [[-1360, 240, 0], [-1360, 240, -1180]] : [[-2940, 250, 0]]) { const l = [[lerp(x1, x0, a), y + h], [x1, y + h]]; g.line(l, { stroke: look.edge, width: 5, alpha: a }).line(l, { stroke: look.ink, width: 2.2, alpha: a }); if (!y) { const x = env.tall ? -280 : -270, big = env.tall ? 26 : 38; g.label(average(s.train).toFixed(1), [x, y + h + big * 0.72 * px], { size: big, serif: true, color: look.ember, alpha: a }).label("average", [x, y + h + (big * 1.42 + 13) * px], { size: env.tall ? 13 : 17, serif: true, italic: true, alpha: a }); } } }
    // the tray: as long as the horn is wide, it holds one whole guess and parts in the middle
    if (away < 1 && s.row < 1) g.with({ at: [0, press ? -420 * (1 - phase(t, 0.18, 0.55)) : 0] }, () => {
      const spots = places(odds), mine = spots[pick], gap = open * 240 + away * 520, a = 1 - phase(away, 0.55, 1);
      for (const e of [-1, 1]) {
        const x0 = e < 0 ? -R : mine.x, x1 = e < 0 ? mine.x : R;
        g.with({ at: [e * gap, 0], alpha: a }, () => {
          g.rect(x0, TRAY - 36, x1 - x0, 70, { fill: g.linear([-R, TRAY - 36], [R, TRAY + 34], [[0, mix(look.smoke, look.night, 0.42)], [1, mix(look.smoke, look.night, 0.72)]]), stroke: look.edge, width: 1.1 }).rect(x0, TRAY + 34, x1 - x0, 11, { fill: g.linear([0, TRAY + 34], [0, TRAY + 45], [[0, shade(look.smoke, 0.35)], [0.3, mix(look.smoke, look.night, 0.3)], [1, mix(look.smoke, look.night, 0.75)]]), stroke: look.edge, width: 1.1 });
          for (const i of ORDER) if (i !== pick && Math.sign(spots[i].x - mine.x) === e) g.shadow([spots[i].x + 3, TRAY + 3], R * odds[i] * 1.06, R * odds[i] * 0.24, 0.5);
          for (const i of ORDER) if (i !== pick && Math.sign(spots[i].x - mine.x) === e) puck(g, look, spots[i].x, TRAY - 4, R * odds[i], look[COATS[CHOICES[i]]]);
        });
        for (const i of ORDER) if (i !== pick && Math.sign(spots[i].x - mine.x) === e) if (!(env.tall && s.sure > 0.4 && CHOICES[i] === "spoon")) name1(g, look, i, spots[i].x + e * gap, odds, a);
      }
      if (drop === 0) { g.shadow([mine.x + 3, TRAY + 3], R * odds[pick] * 1.05, R * odds[pick] * 0.23, 0.45 * (1 - open)); puck(g, look, mine.x, TRAY - 4, R * odds[pick], look[COATS[name]], phase(open, 0, 0.3)); }
      name1(g, look, pick, mine.x, odds, (1 - phase(drop, 0, 0.06)) * a);
    });
    // the two numbers beside the disc: its share, and its loss
    const show = press ? phase(t, 1.9, 2.4) : s.tags; if (show > 0 && s.row < 0.3) {
      const a = show * (1 - phase(s.row, 0, 0.3)), y = goal * D, out = wide(y) + wall(y), z = 14 * px;
      const v = 1; for (let n = 1; n < 10; n++) { const m = n * HALF * D, c = wide(m) + wall(m), near = clamp(Math.abs(m - y) / (16 * px) - 1) * clamp((y + 4.6 * HALF * D - m) / 40); g.line([[c + 5 * px, m], [c + 13 * px, m]], { stroke: look.soft, width: 1.2, alpha: a * near }).label(["50%", "25%", "12.5%", "6%", "3%", "1.6%", "0.8%", "0.4%", "0.2%"][n - 1], [c + 18 * px, m], { anchor: "start", size: 13, color: look.soft, alpha: a * near * v }); }
      g.label(says(Math.exp(-goal)), [out + z, y], { anchor: "start", size: 24, serif: true, color: look.spark, alpha: a }).label(goal.toFixed(2), [-out - z, y], { anchor: "end", size: 30, serif: true, color: look.ember, alpha: a });
    }
  },
  notes: {
    answer: "Look only at the word that turned out to be right, and at how large a share of the guess it got. A full share is a loss of zero. Each time that share is cut in half, the loss grows by the same amount, so being sure and wrong costs the most.",
    meet: [["Every chatbot", "A language model is trained by lowering this one number, averaged over a huge pile of text. Nobody tells it the rules of grammar."], ["Weather forecasts", "Forecasters can be scored the same way. Saying there is a 1% chance of rain on a day it rains costs far more than saying 40%."], ["Surprise", "Engineers use the same sum to measure how surprising a message is. One halving is one bit, so a fair coin flip carries exactly one bit."]],
    number: ["0.69", "What the loss grows by each time the right word's share is cut in half. It is the natural logarithm of 2."],
    wrong: ["A guess is right or wrong, so the loss counts mistakes.", "It never counts. Moon can be the top choice and still have a loss, because the model held back part of its guess for other words."],
    about: { name: "Cross-entropy", wiki: "https://en.wikipedia.org/wiki/Cross-entropy" }, see: ["ai/next-word", "ai/backpropagation"],
  },
};
/** Seven discs side by side: together they are as wide as the mouth of the horn. */
function places(odds) { let x = -R; const out = []; for (const i of ORDER) { out[i] = { x: x + R * odds[i] }; x += 2 * R * odds[i]; } return out; }
function name1(g, look, i, x, odds, a) {
  const r = R * odds[i], size = lerp(17, 27, clamp((r / g.px - 45) / 70)), y = TRAY - 6 - thickOf(r) - Math.max(r * TILT, 38) - (size * 0.55) * g.px, room = clamp(((2 * r) / g.px - wordWidth(CHOICES[i], size) + 0.5) / 2) * clamp((g.env.view[2] - x) / g.px / 9 - 1.5) * clamp((x - g.env.view[0]) / g.px / 9 - 1.5); if (a * room <= 0) return;
  g.label(CHOICES[i], [x, y], { size, serif: true, alpha: a * room });
}
