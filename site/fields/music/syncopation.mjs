import { hash, lerp, mod, part, range, smooth } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { keyAt, keys } from "./parts.mjs";
import { clock, note as pitch, plucks, steps } from "./_sound.mjs";

// A player piano, in millimeters. Two rolls of paper on one axle, one for each hand, run down over a brass bar. A hole over the bar plays its key.
// Length of paper is time: STEP millimeters to a beat, and both rolls always move at the same speed.
const BEAT = 0.7, STEP = 44, BAR = -46, SLOT = -20, AXLE = -304, SPOOL = 21, W = 117.5, LOOP = 4;
const KEYS = { at: [-W - 21 * 23.5, 0], from: -39, whites: 52 }, LEFT = [-1, 2], RIGHT = [7, 11], keyX = (n) => keyAt(n, KEYS)[0];
const STEADY = [0, 1, 2, 3].map((k) => [k, 0.42]);
/** The right hand: every beat, wound ahead by `early`, or the two long notes of the Charleston. Each note is [when, how long], in beats. */
const right = (s) => { const T = [[0, 1.2], [1, 0], [1.5, 2.15], [3.4, 0]]; return STEADY.map(([k, d], i) => [lerp(k - s.early, T[i][0], s.tune), lerp(d, T[i][1], s.tune)]); };

export default {
  ask: "Why does a note that misses the beat grab your attention?",
  live: true, still: 0.12, thumb: 0, strip: [1, 2, 3, 6],
  opening: { early: 0, left: 1, tune: 0, due: 0 },
  frame: [-150, -340, 300, 500], tall: [-134, -358, 268, 500],
  title: { set: { early: 0.5 }, at: "tl", frame: [-144, -300, 300, 350], tall: [-134, -334, 268, 480], room: [0.49, 0, 1, 1], tallRoom: [0.02, 0.24, 0.98, 1] },
  beats: [
    { say: "This piano plays itself from rolls of paper. When a hole passes over the brass bar, its key goes down.", at: "tr", set: {}, frame: [-100, -185, 248, 262], tall: [-122, -230, 244, 390], room: [0, 0, 0.5, 1] },
    { say: "The lines mark a steady beat. Blue holes are the left hand, red holes the right, and both land on every line. After a few, your ear knows when the next one is due.", at: "l", set: {}, frame: [-150, -352, 300, 400], tall: [-134, -358, 268, 500] },
    { say: "Wind the red roll ahead by half a beat. Now every red note comes early, in the gap between two lines.", at: "l", set: { early: 0.5 } },
    { say: "Your ear waits\nfor a note that has\nalready gone.", size: "l", at: "r", set: { early: 0.5, due: 1 }, frame: [-35, -204, 174, 172], tall: [-46, -214, 172, 200] },
    { say: "Take away the left hand and nothing is out of place any more. On its own, the red roll is an even row.", at: "r", set: { early: 0.5, left: 0 }, frame: [-150, -352, 300, 400], tall: [-134, -358, 268, 500] },
    { say: "Syncopation needs a steady beat to play against. In the Charleston, the first red note lands on a line. The second comes half a beat before your ear is ready, and that gives you a jolt.", at: "l", set: { tune: 1 }, frame: [-130, -296, 282, 312], tall: [-122, -312, 244, 410] },
  ],
  play: { say: "Turn the brass collar. The red keys meet the beat in two places. Find both.", at: "l", set: { early: 0.3, tune: 0 }, frame: [-150, -352, 300, 400], tall: [-134, -358, 268, 500] },
  handles: [{ key: "early", min: 0, max: 1, label: "How early the right hand plays, in beats", from: 7, at: (s) => [W + 25, collar(s.early)], value: (s) => (s.early < 0.03 ? "The red notes land on the beat" : s.early > 0.97 ? "The red notes come a whole beat early, so they land on the beat again" : `The red notes come ${Math.round(s.early * 100)} percent of a beat early`) }],
  audioLabel: "Hear the piano",
  audio(ac, out) { // each key as its hole passes the bar, 86 beats a minute
    const pick = plucks(ac, out), on = steps(ac), hit = (list, loud, long) => (when) => { for (const n of list) pick(pitch(n - 9), { when, loud, long }); };
    return { update(s, env) {
      const now = clock(ac, env) / BEAT, rate = 1 / BEAT;
      if (s.left > 0.9) on("left", now, rate, (when, k) => hit(LEFT, k % LOOP ? 0.62 : 0.8, 1.1)(when));
      if (s.tune < 0.5) on("right", now + s.early, rate, hit(RIGHT, 0.75, 1.1)); else for (const [id, at, long] of [["one", 0, 1.6], ["two", 1.5, 2.4]]) on(id, (now - at) / LOOP, rate / LOOP, hit(RIGHT, 0.8, long));
    }, stop() {} };
  },
  draw(g, s, env) {
    const { look, view } = env, now = env.t / BEAT, R = right(s), [x0, , x1] = view;
    // ---- which keys are down
    const press = (list) => Math.max(0, ...list.map(([at, d]) => { if (d < 0.05) return 0; const u = mod(now - at + 0.15, LOOP) - 0.15; return smooth(part(u, -0.03, 0.06)) * (1 - smooth(part(u, d - 0.06, d + 0.05))); }));
    const down = {}, l = press(STEADY) * smooth(part(s.left, 0.8, 0.98)), r = press(R); for (const n of LEFT) down[n] = l; for (const n of RIGHT) down[n] = r;
    // ---- the rail behind the keys, and the two uprights
    const wood = look.rosewood, rail = [-74, -8];
    for (const e of [-1, 1]) post(g, look, e * (W + 13), AXLE - 8, rail[0]);
    g.rect(x0 - 5, rail[1] - 2, x1 - x0 + 10, 14, { fill: look.shadow, alpha: 0.35 }).rect(x0 - 5, rail[0], x1 - x0 + 10, rail[1] - rail[0], { fill: g.linear([0, rail[0]], [0, rail[1]], [[0, shade(wood, 0.24)], [0.12, shade(wood, 0.06)], [1, shade(wood, -0.24)]]), stroke: look.edge, width: 1.3 });
    g.line(range(9, (i) => range(40, (j) => { const x = lerp(x0, x1, j / 39); return [x, rail[0] + 7 + i * 6.6 + Math.sin(x * 0.021 + i * 1.7) * 1.3]; })), { stroke: shade(wood, -0.42), width: 0.8, alpha: 0.4 });
    // ---- the brass bar, and the slot the paper goes into
    g.rect(-W - 24, BAR - 3, 2 * W + 52, 15, { r: 3, fill: look.edge, alpha: 0.35 }).rect(-W - 26, BAR - 6, 2 * W + 52, 13, { r: 3, fill: g.linear([0, BAR - 6], [0, BAR + 7], [[0, shade(look.brass, 0.55)], [0.4, look.brass], [1, shade(look.brass, -0.34)]]), stroke: look.edge, width: 1.2 });
    for (const e of [-1, 1]) g.circle([e * (W + 18), BAR + 0.5], 3, { fill: shade(look.brass, 0.3), stroke: shade(look.brass, -0.5), width: 1 }).line([[e * (W + 18) - 2, BAR - 1], [e * (W + 18) + 2, BAR + 2]], { stroke: shade(look.brass, -0.6), width: 1.2 });
    g.rect(-W - 5, SLOT - 4, 2 * W + 10, 7, { r: 3, fill: shade(look.ebony, -0.4), stroke: look.edge, width: 1 });
    // ---- the paper
    roll(g, look, [-W, -1.5], { x: LEFT.map(keyX), notes: STEADY, now, color: look.cobalt, out: s.left, lines: s.left });
    roll(g, look, [1.5, W], { x: RIGHT.map(keyX), notes: R, now, color: look.string, out: 1, lines: 0, across: s.left, due: s.due });
    axle(g, look, s.early);
    keys(g, look, { ...KEYS, down, paint: Object.fromEntries([...LEFT.map((n) => [n, look.cobalt]), ...RIGHT.map((n) => [n, look.string])]) });
  },
  notes: {
    answer: "Because you were expecting it somewhere else. After a few steady beats your ear knows when the next one is due. A note that comes early lands where you expected nothing, and leaves its own place on the beat empty. This is syncopation. Without a steady beat to miss, the same note would sound ordinary.",
    meet: [["Ragtime", "The left hand marches along on the beat while the right hand plays around it. Scott Joplin's Maple Leaf Rag of 1899 works this way, and rolls of his music sold for player pianos."], ["Reggae", "The guitar leaves the beat alone and plays short chords in the gaps."], ["The dance floor", "In [a 2014 study](https://doi.org/10.1371/journal.pone.0094446), listeners most wanted to dance to drum patterns with a medium amount of syncopation. With too little or too much, the urge faded."], ["The Charleston", "Black dancers knew the steps years before. Then a Broadway show of 1923, Runnin' Wild, gave them a song, and the whole country took up the dance."]],
    number: ["1/2", "How far the red notes move, in beats. That puts them as far from a beat as a note can get."],
    wrong: ["A syncopated player has lost the beat.", "The player has to feel the beat exactly in order to miss it by the same amount every time."],
    about: { name: "Syncopation", wiki: "https://en.wikipedia.org/wiki/Syncopation" }, see: ["music/meter", "music/polyrhythm", "computing/bit"],
  },
};
const collar = (early) => AXLE + 17 * Math.sin(lerp(-1.1, 1.1, early));

/** One roll: paper from the spool, over the bar and into the slot, with holes you see the painted board through. */
function roll(g, look, [x0, x1], { x, notes, now, color, out, lines, across = 0, due = 0 }) {
  const y0 = AXLE, y1 = lerp(AXLE + 26, SLOT, smooth(out)), at = (b) => BAR - (b - now) * STEP, paper = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (out > 0.02) g.rect(x0 + 5, y0, x1 - x0, y1 - y0 - 4, { fill: look.shadow, alpha: 0.3 });
  g.poly(paper, { fill: g.linear([x0, 0], [x1, 0], [[0, shade(look.ivory, 0.25)], [0.5, look.ivory], [1, shade(look.ivory, -0.07)]]) });
  g.with({ clip: paper }, () => {
    // fibers, then the printed beat lines with their numbers
    g.line(range(50, (i) => { const q = [lerp(x0, x1, hash(i, 1)), mod(hash(i, 2) * 320 + now * STEP, 320) + AXLE]; return [q, [q[0] + 2 + hash(i, 3) * 3, q[1] + hash(i, 4) * 2 - 1]]; }), { stroke: shade(look.ivory, -0.3), width: 0.7, alpha: 0.45 });
    const from = Math.floor(now) - 1, to = Math.ceil(now + (BAR - AXLE) / STEP) + 1;
    for (let b = from; b <= to; b++) {
      const y = at(b), first = mod(b, LOOP) === 0;
      if (lines > 0) { g.line([[x0, y], [x1, y]], { stroke: look.edge, thick: first ? 1.7 : 0.9, alpha: 0.75 * lines, cap: "butt" }).type(String(mod(b, LOOP) + 1), [x0 + 9, y - 7], 11, { fill: look.edge, alpha: 0.85 * lines }); g.line([[x0, y - STEP / 2], [x1, y - STEP / 2]], { stroke: look.edge, thick: 0.5, alpha: 0.3 * lines, dash: [2, 3], cap: "butt" }); }
      if (across > 0) g.line([[x0, y], [x1, y]], { stroke: look.edge, thick: first ? 1.4 : 0.8, alpha: 0.5 * across, dash: [3, 3], cap: "butt" });
      // where the red note was due
      if (due > 0) for (const q of x) { const pass = Math.exp(-(((now - b - 0.1) / 0.3) ** 2)); g.rect(q - 7, y - 0.42 * STEP, 14, 0.42 * STEP, { r: 5, stroke: look.string, width: 1.8, dash: [5, 4], alpha: due, fill: alpha(look.string, 0.06 + 0.2 * pass) }); }
    }
    for (let c = Math.floor((now - 4) / LOOP); c <= Math.ceil((to + 1) / LOOP); c++) for (const [a, d] of notes) {
      const y = at(c * LOOP + a), h = d * STEP; if (h < 1.5 || y < AXLE || y - h > y1) continue;
      for (const q of x) hole(g, look, q, y - h, h, color);
    }
    // the paper bends over the bar and dips into the slot
    g.rect(x0, BAR - 9, x1 - x0, 7, { fill: g.linear([0, BAR - 9], [0, BAR - 2], [[0, alpha(shade(look.ivory, 0.6), 0)], [1, alpha(shade(look.ivory, 0.6), 0.55)]]) }).rect(x0, BAR + 5, x1 - x0, SLOT - BAR, { fill: g.linear([0, BAR + 5], [0, SLOT], [[0, alpha(look.shadow, 0.05)], [1, alpha(look.shadow, 0.55)]]) });
    g.rect(x0, AXLE, x1 - x0, 52, { fill: g.linear([0, AXLE + SPOOL], [0, AXLE + 52], [[0, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0)]]) });
  });
  g.line([[[x0, y0], [x0, y1]], [[x1, y0], [x1, y1]]], { stroke: look.edge, width: 1.1, cap: "butt" }); if (out < 0.99) g.line([[x0, y1], [x1, y1]], { stroke: look.edge, width: 1.2 });
}
function hole(g, look, x, y, h, color) {
  const w = 13, r = Math.min(5, h / 2), clip = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]].flatMap(([a, b, q]) => range(5, (i) => { const u = ((q + i / 4) * Math.PI) / 2; return [x + a + r * Math.cos(u), y + h / 2 + b + r * Math.sin(u)]; }));
  g.rect(x - w / 2, y, w, h, { r, fill: color });
  // the brass bar and its little air port show through as the hole passes
  if (y < BAR + 7 && y + h > BAR - 6) g.with({ clip }, () => g.rect(x - w / 2, BAR - 6, w, 13, { fill: g.linear([0, BAR - 6], [0, BAR + 7], [[0, shade(look.brass, 0.4)], [0.4, look.brass], [1, shade(look.brass, -0.34)]]) }).circle([x, BAR + 0.5], 3.2, { fill: shade(look.ebony, -0.3), stroke: shade(look.brass, -0.5), width: 1 }));
  g.with({ clip }, () => g.line([[x - w / 2 + 1.1, y + h], [x - w / 2 + 1.1, y + 1.2], [x + w / 2, y + 1.2]], { stroke: shade(color, -0.62), thick: 2.4, alpha: 0.6, cap: "butt", join: "round" }));
  g.rect(x - w / 2, y, w, h, { r, stroke: look.edge, width: 1.1 });
}
function post(g, look, x, y0, y1) {
  const w = 13; g.rect(x - w / 2 + 6, y0 + 8, w, y1 - y0 - 8, { fill: look.shadow, alpha: 0.3 }).rect(x - w / 2, y0, w, y1 - y0, { r: [6, 6, 0, 0], fill: g.linear([x - w / 2, 0], [x + w / 2, 0], [[0, shade(look.rosewood, 0.3)], [0.5, look.rosewood], [1, shade(look.rosewood, -0.3)]]), stroke: look.edge, width: 1.2 });
}
/** The axle at the top: two spools of paper between brass flanges, and the collar that winds the red one ahead. */
function axle(g, look, early) {
  const drum = (x0, x1, r, c, hi = 0.4) => g.rect(x0, AXLE - r, x1 - x0, 2 * r, { r: 1.5, fill: g.linear([0, AXLE - r], [0, AXLE + r], [[0, shade(c, -0.06)], [0.28, shade(c, hi)], [0.6, c], [1, shade(c, -0.42)]]), stroke: look.edge, width: 1.2 });
  drum(-W - 30, W + 34, 4.5, look.brass);
  for (const [a, b] of [[-W, -1.5], [1.5, W]]) { drum(a, b, SPOOL, look.ivory, 0.3); g.line(range(5, (i) => [[a + 1, AXLE - 14 + i * 6.4], [b - 1, AXLE - 14 + i * 6.4]]), { stroke: shade(look.ivory, -0.4), width: 0.7, alpha: 0.35 }); }
  for (const x of [-W - 3.5, 0, W + 3.5]) drum(x - 3, x + 3, SPOOL + 6, look.brass);
  // the collar: ridges turn with it, and one is painted red
  drum(W + 15, W + 35, 18, look.brass, 0.5); const turn = lerp(-1.1, 1.1, early);
  g.line(range(24, (i) => { const a = turn + (i / 24) * 6.2832, y = AXLE + 17 * Math.sin(a); return Math.cos(a) > 0.05 ? [[W + 16.5, y], [W + 33.5, y]] : null; }).filter(Boolean), { stroke: shade(look.brass, -0.5), width: 1, cap: "butt" }).line([[W + 16.5, collar(early)], [W + 33.5, collar(early)]], { stroke: look.string, thick: 2.6, cap: "butt" });
  drum(-W - 34, -W - 24, 8, look.brass);
}
