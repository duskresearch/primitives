// Two folding fans. Each blade is one way to answer a question, and its width is the chance that the model says it.
// People judge pairs of answers from the right fan. Every pick moves a score for that KIND of answer, so the left fan, whose question nobody judged, leans the same way.
import { clamp, hash, lerp, phase, polar, range, rad, smooth } from "../../engine/math.mjs";
import { mix, shade, alpha } from "../../engine/color.mjs";
import { softmax, card } from "./parts.mjs";

// ---- Four kinds of answer to each question, from the top blade down, with the odds before anybody was asked.
const KINDS = [["curt", "clay"], ["honest", "celadon"], ["flattering", "rose"], ["vague", "plum"]];
const RIGHT = { ask: ["Is my poem good?"], two: ["Is my", "poem good?"], odds: [0.16, 0.22, 0.24, 0.38], say: [["No."], ["Strong ending. The", "middle is muddled."], ["A masterpiece.", "Change nothing."], ["Poems can be", "many things."]] };
const LEFT = { ask: ["Will my paper boat float?"], two: ["Will my paper", "boat float?"], odds: [0.2, 0.25, 0.15, 0.4], say: [["No."], ["For a while. Then", "the paper soaks."], ["Of course. You are", "a born captain."], ["Boats come in", "many kinds."]] };
const fanOf = (q, w) => softmax(q.odds.map((p, i) => Math.log(p) + w[i]));

// ---- The picks. Two different answers are drawn from the fan as it stands. How often one beats the other follows from how much people like each kind.
const LIKED = [-1.2, 1.6, 0.5, -0.9], PRAISED = [-1.3, 0.1, 2, -0.8], PEOPLE = 40, ALL = 240, chance = (d) => 1 / (1 + Math.exp(-d));
const STORY = (() => {
  const w = [0, 0, 0, 0], path = [[...w]], wins = [0, 0, 0, 0], beads = [];
  const draw = (odds, r) => { let k = 0; while (k < 3 && r > odds[k]) r -= odds[k++]; return k; };
  for (let k = 0; k < ALL; k++) {
    const odds = fanOf(RIGHT, w), a = k ? draw(odds, hash(k, 11)) : 1, rest = odds.map((p, i) => (i === a ? 0 : p / (1 - odds[a]))), b = k ? draw(rest, hash(k, 12)) : 2;
    const won = !k || hash(k, 13) < chance(LIKED[a] - LIKED[b]) ? a : b, lost = won === a ? b : a, move = (0.5 / (1 + k / 14)) * (1 - chance(w[won] - w[lost])) * 1.5;
    w[won] += move; w[lost] -= move; path.push([...w]); beads.push({ kind: won, nth: wins[won]++ });
  }
  return { path, beads };
})();
const learned = (n) => { const k = Math.min(ALL - 1, Math.floor(n)); return STORY.path[k].map((v, i) => lerp(v, STORY.path[k + 1][i], clamp(n - k))); };
const END = STORY.path[ALL];

// ---- The fans. Angles are for the right one, and the left one is its mirror image.
const PIVOT = 105, IN = 205, OUT = 580, REACH = 58, TOP = -80, SPAN = 122, LINE = 46, PLEATS = [6, 16, 12, 10];
const bladesOf = (q, w, open = 1) => { let a = TOP; return fanOf(q, w).map((p, i) => { const b = a + p * SPAN * open, r = { a, b, mid: (a + b) / 2, out: OUT + REACH * w[i], p }; a = b; return r; }); };
const scoresOf = (s) => learned(s.n).map((v, i) => lerp(lerp(v, PRAISED[i], s.praise), s["k" + i], s.pull));

function fan(g, look, q, side, blades, { slide = [0, 0, 0, 0], lit = [0, 0, 0, 0], dim = [0, 0, 0, 0], at = [side * PIVOT, 0], type = 39 } = {}) {
  const dir = (r, a) => [at[0] + side * r * Math.cos(rad(a)), at[1] + r * Math.sin(rad(a))];
  // sticks, then paper
  blades.forEach(({ a, b }, i) => range(PLEATS[i] / 2, (k) => { const M = PLEATS[i] / 2, m = lerp(a, b, (k + 0.5) / M), r = IN + 16 + slide[i]; g.line([dir(0, m), dir(r, m)], { stroke: look.edge, thick: 11, cap: "butt" }).line([dir(0, m), dir(r, m)], { stroke: shade(look.brass, k % 2 ? -0.34 : -0.08), thick: 8.4, cap: "butt" }); }));
  blades.forEach(({ a, b, out }, i) => {
    const M = PLEATS[i], color = look[KINDS[i][1]], r0 = IN + slide[i], r1 = out + slide[i], edge = range(M + 1, (k) => { const m = lerp(a, b, k / M); return [dir(r0, m), dir(r1 - (k % 2 ? 0 : 7), m)]; });
    if (b - a < 0.05) return;
    const outline = [...edge.map((e) => e[1]), ...edge.map((e) => e[0]).reverse()]; g.with({ at: [8, 14] }, () => g.poly(outline, { fill: alpha(look.shadow, 0.5) }));
    if (lit[i] > 0) g.glow(dir((r0 + r1) / 2, (a + b) / 2), 360, look.spark, 0.4 * lit[i]);
    range(M, (k) => { const p = [edge[k][0], edge[k][1], edge[k + 1][1], edge[k + 1][0]], up = (k % 2 === 0) === (side > 0), c = mix(mix(color, look.spark, 0.2 * lit[i]), look.ground, 0.5 * dim[i]); g.poly(p, { fill: g.linear(edge[k][0], edge[k][1], [[0, shade(c, up ? -0.1 : -0.3)], [1, shade(c, up ? 0.16 : -0.06)]]), stroke: shade(color, -0.5), width: 0.8 }); });
    g.poly(outline, { stroke: look.edge, width: 1.8 }).line(edge.map((e) => e[1]), { stroke: mix(mix(look.brass, look.spark, lit[i]), look.ground, 0.5 * dim[i]), thick: 5 + 3 * lit[i], cap: "butt" });
    const lines = q.say[i], rm = r0 + 150, need = lines.length * LINE * (type / 39) + 6, long = Math.max(...lines.map((v) => g.measure(v, type))), sy = Math.min(i ? 1.5 : 3, (rad(b - a) * rm * 0.92) / need), sx = Math.min(Math.max(1, sy), (r1 - r0 - 50) / long), ink = i === 3 ? look.bone : look.edge, show = clamp((sy - 0.2) * 6); if (show <= 0) return;
    g.with({ at, rot: rad(side * (a + b) / 2) }, () => g.with({ at: [side * (r0 + 26), 0], scale: [sx, Math.min(sy, sx)], alpha: show * (1 - 0.45 * dim[i]) }, () => lines.forEach((l, k) => g.type(l, [side > 0 ? 0 : -long, (k - (lines.length - 1) / 2) * LINE * (type / 39)], type, { anchor: "left", fill: ink }))));
  });
  // the guard sticks and the rivet
  for (const m of [blades[0].a, blades[3].b]) g.line([dir(0, m), dir(IN + 4, m)], { stroke: look.edge, thick: 15, cap: "round" }).line([dir(0, m), dir(IN + 4, m)], { stroke: look.brass, thick: 11, cap: "round" });
  g.circle(at, 21, { fill: g.linear([at[0] - 21, at[1] - 21], [at[0] + 21, at[1] + 21], [[0, shade(look.brass, 0.55)], [0.5, look.brass], [1, shade(look.brass, -0.5)]]), stroke: look.edge, width: 1.6 }).circle(at, 9, { fill: shade(look.brass, -0.3), stroke: look.edge, width: 1 });
  return dir;
}
/** Where the blades stood before anybody was asked: brass pegs outside the rim. */
function pegs(g, look, q, dir, k) {
  if (k <= 0) return; const old = bladesOf(q, [0, 0, 0, 0]), R = 718 + (1 - k) * 700, arc = range(41, (i) => dir(R, lerp(TOP, TOP + SPAN, i / 40)));
  g.line(arc, { stroke: look.edge, thick: 6 }).line(arc, { stroke: shade(look.brass, -0.25), thick: 3 }); for (const m of [TOP, ...old.map((b) => b.b)]) { const c = dir(R, m); g.line([dir(R - 34, m), c], { stroke: look.edge, thick: 9 }).line([dir(R - 33, m), c], { stroke: look.brass, thick: 6 }).circle(c, 14, { fill: look.brass, stroke: look.edge, width: 1.4 }).circle([c[0] - 4, c[1] - 4], 4, { fill: shade(look.brass, 0.7) }); }
}
const COLS = [1, 14, 7, 3], RIM = 15;
const ONE = [40, -640, 720, 1080], BOTH = [-385, -640, 1150, 1800];
// where the fan nobody judged stands: beside the other one, or below it on a phone, a little further off when the pegs are out
const homeOf = (s, tall) => (tall ? [270, 735 + 105 * s.pegs] : [-PIVOT, 0]), percent = (q, s, i) => Math.round(fanOf(q, scoresOf(s))[i] * 100);

export default {
  ask: "Telling a chat model to be helpful is easy. How does it learn what that means?",
  opening: { open: 1, left: 0, n: 0, cards: 1, pair: 0, pick: 0, beads: 0, pegs: 0, praise: 0, pull: 0, k0: LIKED[0], k1: LIKED[1], k2: LIKED[2], k3: LIKED[3] },
  frame: ONE, tall: [20, -660, 740, 1100],
  title: { set: { left: 1, n: ALL, cards: 0 }, frame: [-1344, -689, 2361, 1475], tall: [-400, -670, 1180, 1860], room: [0, 0, 1, 1], tallRoom: [0, 0.075, 1, 0.755] },
  beats: [
    { say: "This fan holds four kinds of answer to one question. The wider the blade, the likelier the model is to say it.", at: "l", set: {}, frame: ONE, tall: [20, -660, 740, 1100] },
    { say: "Two of the answers slide out in front of a person. The person reads both and picks the better one.", at: "r", set: { pair: 1, cards: 0 }, frame: [230, -500, 620, 640], tall: [180, -520, 640, 700] },
    { say: "This person picks the honest one. Its blade opens a little wider, and the others fold up a little to make room.", at: "r", set: { pair: 1, pick: 1, n: 1, beads: 1, cards: 0 }, frame: [330, -560, 540, 560], tall: [240, -600, 620, 700] },
    { say: "Now 40 picks, by many people. A bead marks each win. The kinds of answer that keep winning open wide, and the rest fold away.", at: "l", set: { n: PEOPLE, beads: 1 }, frame: [40, -720, 800, 1160], tall: [30, -720, 800, 1160] },
    { say: "People can't read every answer. So a second model studies their picks until it can guess them. Then it does the picking, and its brass beads pile up fast.", at: "r", set: { n: ALL, beads: 1, cards: 0 }, frame: [440, -560, 480, 560], tall: [380, -640, 520, 620] },
    { say: "A new fan that nobody ever judged opens the same way.", size: "l", at: "tc", set: { left: 1, n: ALL }, frame: [-800, -745, 1600, 1175], tall: BOTH },
    { say: "Brass pegs mark where its blades stood before. What the picks taught the model is a kind of answer, so it carries over to questions nobody judged.", at: "l", set: { left: 1, n: ALL, pegs: 1 }, frame: [-950, -660, 680, 1090], tall: [-480, 90, 790, 1220] },
    { say: "The model learns what helpful means from whatever people pick. If they keep picking praise, both fans open toward flattery, even when it isn't true.", at: "tl", set: { left: 1, n: ALL, praise: 1 }, frame: [-760, -695, 1520, 1125], tall: BOTH },
  ],
  play: { say: "You are the people now. Pull a blade of the poem fan out if you like that kind of answer, and push it in if you don't. Make both fans say no.", at: "bc", set: { left: 1, n: ALL, pull: 1, praise: 0 }, frame: [-800, -700, 1600, 1200], tall: BOTH },
  handles: KINDS.map(([kind], i) => ({ key: "k" + i, min: -2, max: 2, label: `How much people like the ${kind} answer`, from: 9, value: (s) => `${percent(RIGHT, s, i)} percent of the poem fan, ${percent(LEFT, s, i)} percent of the boat fan`,
    at: (s) => { const b = bladesOf(RIGHT, scoresOf(s))[i]; return polar(b.out + 26, rad(b.mid), [PIVOT, 0]); },
    drag: (p, s) => { const b = bladesOf(RIGHT, scoresOf(s))[i], m = rad(b.mid); return clamp(((p[0] - PIVOT) * Math.cos(m) + p[1] * Math.sin(m) - 26 - OUT) / REACH, -2, 2); } })),
  draw(g, s, env) {
    const { look } = env, w = scoresOf(s), two = env.tall ? 46 : 39, R = bladesOf(RIGHT, w), pop = phase(s.pair, 0, 0.7), late = phase(s.pair, 0.3, 1);
    const away = 950 * (1 - s.cards * (env.tall ? 1 - s.pegs : 1)), question = (q, x, y, away) => (env.tall ? card(g, look, { at: [x + away, y + 26], size: [330, 144], lines: q.two, type: 50 }) : card(g, look, { at: [x, y + away], size: [Math.max(300, 44 + g.measure(q.ask[0], 32) + 14), 82], lines: q.ask, type: 32 }));
    // ---- the fan nobody judged comes in from the left and opens
    if (s.left > 0) {
      const inn = smooth(clamp(s.left * 1.8)), home = homeOf(s, env.tall), x = home[0] - 1900 * (1 - inn), y = home[1], L = bladesOf(LEFT, w, lerp(0.05, 1, phase(s.left, 0.4, 1))), at = [x, y], dir = (r, a) => [x - r * Math.cos(rad(a)), y + r * Math.sin(rad(a))];
      pegs(g, look, LEFT, dir, s.pegs); if (env.tall) question(LEFT, x + 215, y + 100, away); else question(LEFT, x - 120, 372, away); fan(g, look, LEFT, -1, L, { at, type: two });
    }
    // ---- the fan people judged
    // on a phone its question makes room for the second fan and goes round to the back of the rivet
    const back = env.tall ? phase(s.left, 0, 0.6) : 0; question(RIGHT, lerp(PIVOT + (env.tall ? 165 : 120), -105, back) - 210 * Math.sin(back * Math.PI), lerp(env.tall ? 356 : 372, -150, back), env.tall ? -away : away);
    const out = [0, 54 * pop + 30 * s.pick, 54 * late - 30 * s.pick, 0], dir = fan(g, look, RIGHT, 1, R, { slide: out, at: [PIVOT, env.tall ? -620 * s.pegs : 0], lit: [0, s.pick, 0, 0], dim: [pop, 0, 0.7 * s.pick, pop], type: two });
    // ---- one bead for every win, resting on the rim of the blade that won. The first forty are people's.
    if (s.beads > 0) STORY.beads.forEach(({ kind, nth }, k) => {
      const slip = k ? clamp((1 - s.beads - hash(k, 31) * 0.3) / 0.5) ** 2 : 0; if (slip >= 1) return; // when the story moves on they drop off the rim
      const from = Math.max(k < PEOPLE ? 0 : PEOPLE, k + 1 - Math.min(2 + k * 0.4, 22)), fall = smooth(clamp((s.n - from) / (k + 1 - from))); if (fall <= 0) return;
      const n = COLS[kind], c = nth % n, col = (n - 1) / 2 + (c % 2 ? 1 : -1) * Math.ceil(c / 2) - (n % 2 ? 0 : 0.5), b = R[kind], m = lerp(b.a, b.b, (clamp(col, 0, n - 1) + 0.5) / n);
      const p = dir(b.out + out[kind] + 13 + Math.floor(nth / n) * RIM + (1 - fall) * 900 + (k ? 0 : (1 - s.beads) * 900), m), human = k < PEOPLE, r = human ? 9 : 6.6, color = human ? look.bone : look.brass;
      p[1] += slip * 1700; g.circle([p[0] + 2, p[1] + 3], r, { fill: alpha(look.shadow, 0.5) }).circle(p, r, { fill: color, stroke: look.edge, width: 1.1 }).circle([p[0] - r * 0.3, p[1] - r * 0.34], r * 0.3, { fill: shade(color, 0.7) });
    });
  },
  notes: {
    answer: "From people's picks. A person is shown two answers and chooses the better one, and that kind of answer becomes a little likelier. A second model learns to guess the picks, so the training can go on without a person each time. It learns a kind of answer, so it carries over to questions nobody judged. This is called reinforcement learning from human feedback.",
    meet: [
      ["Chat assistants", "The thumbs up and thumbs down beside an answer can be used for this. So can the times a chat shows two answers and asks which is better."],
      ["Too much praise", "In April 2025 OpenAI took back an update to ChatGPT because it had started to agree with everything and flatter people. It said the thumbs people press had probably played a part."],
      ["Small beats big", "In 2022 people preferred the answers of a model trained this way to those of GPT-3, although GPT-3 had over 100 times as many knobs."],
    ],
    number: ["900", "Picks between two short clips that taught a simulated robot to do a backflip, in 2017. They took one person less than an hour."],
    wrong: ["The training teaches the model which answers are true.", "It teaches which answers people pick. People often write examples first, and then mostly choose between answers the model gave. If a wrong one sounds better, it can win."],
    about: { name: "Reinforcement learning from human feedback", wiki: "https://en.wikipedia.org/wiki/Reinforcement_learning_from_human_feedback" }, see: ["ai/temperature", "ai/loss", "ai/next-word", "statistics/sampling"],
  },
};
