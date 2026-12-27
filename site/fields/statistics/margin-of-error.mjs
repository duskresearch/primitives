import { P, add, clamp, easeOut, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { caliper, dot } from "./parts.mjs";
import { beads } from "./_beads.mjs";

// An abacus. Every row is one poll of a crowd that is exactly half red: the reds threaded first, then the blues.
// A row is always 500 long, so where red meets blue is the poll's answer in percent. `fine` is 0, 1 or 2: 25, 100 or 400 people in a row.
const LONG = 500, ROW = 27, BIG = 20, SEED = 575, rowsFor = (tall) => (tall ? 30 : 14);
/** How many of the first n people asked in one poll are red. The larger polls start with the same people as the small ones. */
const told = new Map();
export function reds(poll, n, seed = SEED) { const k = `${poll},${n},${seed}`; if (!told.has(k)) { if (told.size > 4000) told.clear(); let c = 0; for (let i = 0; i < n; i++) c += hash(i + poll * 1009, seed) < 0.5 ? 1 : 0; told.set(k, c); } return told.get(k); }
/** 95 polls in 100 land this close to the truth, as a share of the whole. */
const margin = (fine) => (1.96 * 0.5) / Math.sqrt(25 * 4 ** fine);
const jaws = (s) => LONG * margin(s.fine);

// Four polls of 25, each red paired with a blue. What is left over: 5 red, 5 blue, 7 red, 3 red.
const POLLS = [[10, 5, 1], [10, 5, 0], [9, 7, 1], [11, 3, 1]], TRAY = [40, 1240], pitch = (tall) => (tall ? 70 : 82); // on a phone the trays stand upright, side by side

export default {
  ask: "Why does it take four times as many people to cut a poll's error in half?",
  opening: { fine: 0, polls: 1, jaw: 0, wire: 1, more: 0, join: 0 },
  frame: [-60, -100, 620, 540], tall: [-50, -100, 600, 880],
  title: { set: {}, frame: [-24, 68, 590, 372], tall: [70, 62, 360, 540] },
  beats: [
    { say: "Half of a huge crowd is red. Ask 25 people picked by chance, and thread their answers on a wire, reds first. Luck gave this poll 15 reds, a little past the brass rod that marks the true half.", at: "tl", set: { polls: 0 }, frame: [-50, -62, 600, 268], tall: [-34, -40, 568, 780], tallRoom: [0, 0.26, 1, 1] },
    { say: "Ask another 25, and another. Every row is a new poll of the same crowd, and they do not all land in the same place.", at: "l", set: {}, frame: [-52, 14, 404, 330], tall: [110, 40, 290, 480], tallRoom: [0, 0.08, 1, 0.88] },
    { say: "Nearly all of them land between 30 and 70 percent red. That reach, 20 points either way, is the margin of error.", at: "r", set: { jaw: 1 }, frame: [-50, -110, 600, 540], tall: [-54, -102, 608, 975], tallRoom: [0, 0.085, 1, 0.86] },
    { say: "Now ask four times as many, and every bead becomes four.", at: "bl", set: { jaw: 0, fine: 0.42 }, frame: [146, 316, 176, 94], tall: [196, 150, 120, 200], tallRoom: [0, 0.08, 1, 0.9] },
    { say: "Ask four times as many people, and the margin shrinks only by half.", size: "l", at: "r", room: [0.02, 0.08, 0.6, 0.96], set: { jaw: 1, fine: 1 }, frame: [-50, -110, 600, 540], tall: [-54, -102, 608, 975], tallRoom: [0, 0.075, 1, 0.815] },
    { say: "Take that first poll of 25 and pair each red with a blue. Five reds are left over. Without those five, the poll would be exactly half and half.", at: "bl", set: { fine: 1 }, frame: [176, 1180, 276, 112], tall: [52, 1402, 108, 232], tallRoom: [0, 0.08, 1, 0.86] },
    { say: "Three more polls of 25 miss too. But luck has no favorite color, so one of them has blues left over.", at: "l", set: { fine: 1, more: 1 }, frame: [20, 1192, 440, 350], tall: [66, 1196, 290, 440], tallRoom: [0, 0.085, 1, 0.86] },
    { say: "Put all four together. Blues left over in one poll cancel reds left over in another. Ten remain here, and that is typical. Twice the leftovers among four times the people is half the miss.", at: "r", set: { fine: 1, more: 1, join: 1 }, frame: [20, 1192, 440, 350], tall: [66, 1196, 290, 440], tallRoom: [0, 0.085, 1, 0.83] },
    { say: "To halve the margin again, from 10 points to 5, takes 400 people. Many polls stop near 1,000, with a margin of 3 points, because the next halving would take 4,000.", at: "tl", set: { jaw: 1, fine: 2 }, frame: [172, -96, 200, 170], tall: [160, -80, 190, 300], tallRoom: [0, 0.24, 1, 1] },
  ],
  play: { say: "Close the jaws to 5 points either way, and count the people it takes. Then ask again until one poll lands outside the jaws.", at: "r", set: { jaw: 1, fine: 0 }, frame: [-50, -110, 600, 540], tall: [-54, -102, 608, 975], tallRoom: [0, 0.075, 1, 0.785] },
  buttons: [{ name: "again", label: "Ask again", from: 10, lasts: 2.6 }],
  handles: [{ key: "fine", min: 0, max: 2, step: 1, keeps: true, label: "People in each poll: 25, 100 or 400", from: 10, value: (s) => `${25 * 4 ** Math.round(s.fine)} people in each poll, and a margin of ${20 / 2 ** Math.round(s.fine)} points either way`, at: (s) => [LONG / 2 + jaws(s) + 3, -80], drag: (p) => clamp(Math.log2(LONG * margin(0) / Math.max(8, p[0] - LONG / 2 - 3)), 0, 2) }],
  thumb: 3, strip: [2, 3, 5, 8],
  draw(g, s, env) {
    const { look, tall, view, since } = env;
    if (view[1] < 1000) abacus(g, look, s, env);
    if (view[3] > 1100) trays(g, look, s, tall);
  },
  notes: {
    answer: "Each new person is as likely to cancel an earlier fluke as to add to it. So with four times as many people, the leftover luck only doubles. Twice the luck shared among four times the people is half the error. To halve it again you need four times as many once more.",
    meet: [["Election polls", "\"52 percent, plus or minus 3\" means the true figure is probably somewhere from 49 to 55. So 52 to 48 looks like a lead of 4 points, and may be no lead at all."], ["Phone photos", "In dim light a phone adds many shots together. Four shots cut the grain in half, and sixteen cut it to a quarter."], ["Medicine", "A trial that must see an effect half as large needs about four times as many patients."]],
    number: ["4×", "The people you need to halve the margin. About 1,000 give 3 points, and about 4,000 give 1.5."],
    wrong: ["The margin of error covers everything that can go wrong.", "It covers only the luck of the draw. Leading questions, or people who never answer, can push a poll much further off, and asking more people will not fix that."],
    about: { name: "Margin of error", wiki: "https://en.wikipedia.org/wiki/Margin_of_error" }, see: ["statistics/sampling", "photography/noise", "voting/plurality"],
  },
};

/** Where every bead of one poll sits, at any point of a split. Reds fill the left end, column by column. */
function thread(poll, fine, seed) {
  const L = clamp(Math.floor(fine), 0, 1), f = fine - L, n0 = 25 * 4 ** L, k = 2 ** L, d = BIG / k, split = smooth(part(f, 0.04, 0.5)), settle = phase(f, 0.55, 0.98), out = [], c0 = reds(poll, n0, seed), y0 = poll * ROW + 3.5;
  if (f < 0.001) { for (let i = 0; i < n0; i++) out.push([(Math.floor(i / k) + 0.5) * d, y0 + ((i % k) + 0.5) * d, i < c0]); return { out, r: d / 2 }; }
  // each bead comes apart into four; then the 3 new answers in every 4 are heard, and the edge moves to where all of them put it
  const c1 = reds(poll, n0 * 4, seed), K = 2 * k, h = d / 2, cut = lerp(c0 * 4, c1, settle);
  for (let i = 0; i < n0; i++) { const cx = (Math.floor(i / k) + 0.5) * d, cy = y0 + ((i % k) + 0.5) * d; for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const x = cx + (a * h * split) / 2, y = cy + (b * h * split) / 2, j = Math.floor((cx + (a * h) / 2) / h) * K + Math.floor((cy + (b * h) / 2 - y0) / h); out.push([x, y, settle > 0 ? j < cut : i < c0]); } }
  return { out, r: lerp(d / 2, h / 2, split) };
}

function abacus(g, look, s, env) {
  const { tall, since, view } = env, rows = rowsFor(tall), H = rows * ROW, again = env.hands && since.again < 1e6, seed = again ? 50 + (Math.round((env.t - since.again) * 120) % 99991) : SEED, x0 = -24, x1 = LONG + 24, bar = 22, lid = 9, foot = tall ? 34 : 27;
  // the standing frame, with a painted back
  g.shadow([LONG / 2 + 20, H + bar + 12], LONG * 0.62, 30, 0.2 + 0.35 * part(g.px, 0.14, 0.5));
  for (const [k, a] of [[22, 0.08], [12, 0.12]]) g.rect(x0 - bar + k * 0.6, -bar + k * 0.4, x1 - x0 + 2 * bar, H + 2 * bar, { r: 6, fill: look.shadow, alpha: a });
  g.rect(x0, 0, x1 - x0, H, { fill: look.cream }).rect(x0, 0, x1 - x0, 7, { fill: look.shadow, alpha: 0.16 }).rect(x0, 0, 5, H, { fill: look.shadow, alpha: 0.12 });
  const wires = (n, a) => a > 0 && g.line(range(rows * n, (i) => { const y = Math.floor(i / n) * ROW + 3.5 + ((i % n) + 0.5) * (BIG / n); return [[x0, y], [x1, y]]; }), { stroke: shade(look.brass, -0.35), thick: 2.2 / Math.sqrt(n), alpha: a, cap: "butt" }), f = s.fine % 1, lo = 2 ** Math.floor(s.fine);
  wires(lo, 1 - phase(f, 0.05, 0.4)); if (f > 0) wires(lo * 2, phase(f, 0.05, 0.4));
  // the beads: each new poll slides in from both ends and meets in the middle
  g.with({ clip: [[x0, 0], [x1, 0], [x1, H], [x0, H]] }, () => {
    const groups = new Map([[look.red, []], [look.blue, []]]); let r = 10;
    for (let p = 0; p < rows; p++) {
      const y = p * ROW; if (y > view[3] || y + ROW < view[1]) continue;
      const u = again ? easeOut(part(since.again, 0.1 + p * (1.2 / rows), 0.9 + p * (1.2 / rows))) : p === 0 ? 1 : smooth(part(s.polls, 0.1 + p * (0.5 / rows), 0.5 + p * (0.5 / rows))); if (u <= 0) continue;
      const t = thread(p, s.fine, seed), away = (1 - u) * (LONG + 30); r = t.r;
      for (const [x, yy, red] of t.out) groups.get(red ? look.red : look.blue).push([x + (red ? -away : away), yy]);
    }
    beads(g, look, groups, r, { shadow: 1 });
  });
  // rails
  const wood = (x, y, w, h, up) => { g.rect(x, y, w, h, { fill: up ? g.linear([x, 0], [x + w, 0], [[0, shade(look.wood, 0.22)], [0.3, look.wood], [1, shade(look.wood, -0.24)]]) : g.linear([0, y], [0, y + h], [[0, shade(look.wood, 0.16)], [0.4, look.wood], [1, shade(look.wood, -0.24)]]), stroke: look.edge, width: 1.2 }); g.line([0.3, 0.66].map((v, j) => range(41, (i) => { const c = 4 + (i / 40) * ((up ? h : w) - 8), e = Math.sin(i * 0.6 + j * 2 + x) * 0.9; return up ? [x + w * v + e, y + c] : [x + c, y + h * v + e]; })), { stroke: shade(look.wood, -0.36), width: 0.8, alpha: 0.5 }); };
  wood(x0 - bar, -4, bar, H + 8, true); wood(x1, -4, bar, H + 8, true);
  g.poly([[x0 - bar - 6, -bar], [x1 + bar + 6, -bar], [x1 + bar + 2, -bar - lid], [x0 - bar - 2, -bar - lid]], { fill: shade(look.wood, 0.42), stroke: look.edge, width: 1.2 });
  wood(x0 - bar - 6, -bar, x1 - x0 + 2 * bar + 12, bar);
  const m = jaws(s), sides = [LONG / 2 - m, LONG / 2 + m], strings = (top) => g.with({ alpha: s.jaw }, () => sides.forEach((x) => g.line([[x + 4, 4], [x + 4, H]], { stroke: look.shadow, thick: 3, alpha: 0.28 }).line([[x, top], [x, H + 4]], { stroke: look.edge, thick: 2.6 + 1.4 * g.px }).line([[x, top], [x, H + 4]], { stroke: shade(look.cream, 0.4), thick: 2.6 })));
  if (s.jaw > 0) strings(-bar - 7); // the threads pass behind the bottom rail, so its numbers stay readable
  wood(x0 - bar - 6, H, x1 - x0 + 2 * bar + 12, foot);
  // percent, cut into the bottom rail
  g.line(range(21, (i) => [[i * 25, H + 0.5], [i * 25, H + (i % 2 ? 3 : 5.5)]]), { stroke: look.edge, width: 1.1, alpha: 0.85 }); for (let i = 0; i <= 10; i++) g.type(String(i * 10), [i * 50, H + foot / 2 + 2], tall ? 21 : 14, { fill: look.edge, weight: 600 });
  // the truth: a brass rod down the middle
  const rod = (x, a, thick, c) => g.line([[x + 3, 0], [x + 3, H]], { stroke: look.shadow, thick: thick + 1, alpha: 0.25 * a, cap: "butt" }).line([[x, -3], [x, H + 3]], { stroke: look.edge, thick: thick + 2 * g.px, alpha: a, cap: "butt" }).line([[x, -3], [x, H + 3]], { stroke: c, thick, alpha: a, cap: "butt" }).line([[x - thick * 0.2, -2], [x - thick * 0.2, H + 2]], { stroke: shade(c, 0.7), thick: thick * 0.25, alpha: a, cap: "butt" });
  if (s.wire > 0) { rod(LONG / 2, s.wire, 4.4, look.brass); for (const y of [-bar / 2, H + 3]) g.circle([LONG / 2, y - 1], 5.5, { fill: shade(look.brass, 0.2), stroke: look.edge, width: 1.1 }).circle([LONG / 2 - 1.4, y - 2.6], 1.6, { fill: shade(look.brass, 0.8) }); }
  // the calipers, with a weighted thread hanging from each jaw
  if (s.jaw > 0) g.with({ alpha: s.jaw }, () => {
    const [a, b] = sides.map((x) => [x, -bar - 7]);
    for (const x of sides) g.line([[x, H + foot], [x, H + foot + 6]], { stroke: look.edge, thick: 2 }).poly([[-7, 6], [7, 6], [7, 15], [0, 30], [-7, 15]].map(([a, b]) => [x + a, H + foot + b]), { fill: g.linear([x - 7, 0], [x + 7, 0], [[0, shade(look.brass, 0.4)], [0.4, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.2 });
    caliper(g, look, a, b, { drop: 42 });
  });
  // a tag: how many people are in each row
  const n = 25 * 4 ** Math.round(s.fine), w = tall ? 176 : 112, h = tall ? 29 : 22, y = -bar / 2 - 1, x = x0 - bar + w / 2 + 6;
  if (s.polls > 0.5) g.with({ alpha: phase(s.polls, 0.5, 0.9) }, () => { g.rect(x - w / 2, y - h / 2, w, h, { r: 2, fill: shade(look.brass, 0.35), stroke: look.edge, width: 1.1 }); for (const e of [-1, 1]) g.circle([x + e * (w / 2 - 6), y], 1.8, { fill: shade(look.brass, -0.3), stroke: look.edge, width: 0.7 }); g.type(`${n} people a row`, [x, y + 0.8], tall ? 21 : 13, { fill: look.edge, weight: 600 }); });
}

/** Four small polls side by side in their trays, each red set over a blue, and the leftovers alone at the end. */
function trays(g, look, s, tall) {
  const PITCH = pitch(tall), turn = (u, v) => (tall ? [TRAY[0] + 66 - v, TRAY[1] - 24 + u] : [TRAY[0] + u, TRAY[1] + v]), at = (t, i, low) => turn(16 + i * 20, tall ? -t * PITCH + (low ? -11 : 11) : t * PITCH + (low ? 11 : -11)), bright = new Map([[look.red, []], [look.blue, []]]), pale = new Map(), fly = [];
  const put = (map, c, p) => (map.has(c) || map.set(c, []), map.get(c).push(p)), faint = (c, k) => shade(c, 0.74 * k), over = phase(s.join, 0.05, 0.5), gather = phase(s.join, 0.5, 0.95);
  POLLS.forEach(([pairs, left, red], t) => {
    const a = t ? s.more : 1; if (a <= 0) return; const slide = (1 - smooth(part(a, 0.1 * t, 0.1 * t + 0.6))) * 520, off = tall ? [0, slide * 1.2] : [slide, 0], [x, y] = tall ? [TRAY[0] + 35 + t * PITCH, TRAY[1] - 32] : [TRAY[0] - 8, TRAY[1] + t * PITCH - 33], [w, h] = tall ? [62, 410] : [410, 62];
    g.with({ at: off }, () => {
      g.shadow([x + w / 2 + 8, y + h + 5], w * 0.6, 18, 0.45).rect(x, y + 2, w, h + 4, { r: 9, fill: shade(look.wood, -0.3), stroke: look.edge, width: 1.2 }).rect(x, y, w, h, { r: 9, fill: g.linear([x, y], tall ? [x + w, y] : [x, y + h], [[0, shade(look.wood, 0.3)], [1, look.wood]]), stroke: look.edge, width: 1.2 });
      g.rect(x + 8, y + 8, w - 16, h - 15, { r: 5, fill: look.cream, stroke: look.edge, width: 1 }).rect(x + 8.5, y + 8.5, w - 17, 5, { r: 3, fill: look.shadow, alpha: 0.18 });
    });
    for (let i = 0; i < pairs; i++) { put(pale, faint(look.red, 1), add(at(t, i, 0), off)); put(pale, faint(look.blue, 1), add(at(t, i, 1), off)); }
    for (let i = 0; i < left; i++) {
      const home = add(at(t, pairs + i, !red), off);
      if (t === 0) put(over > 0.98 ? pale : bright, over > 0.9 ? faint(look.red, part(over, 0.9, 1)) : look.red, home);
      else if (t === 1) { const u = smooth(part(over, i * 0.06, 0.7 + i * 0.06)), q = add(P(home, at(0, 10 + i, 1), u), [46 * Math.sin(Math.PI * u), 0]); u > 0 && u < 1 ? fly.push([q, look.blue]) : put(u >= 1 && over > 0.98 ? pale : bright, u >= 1 ? faint(look.blue, part(over, 0.9, 1)) : look.blue, q); }
      else if (t === 3) { const u = smooth(part(gather, i * 0.1, 0.8 + i * 0.1)), q = add(P(home, at(2, 16 + i, 0), u), [40 * Math.sin(Math.PI * u), 0]); u > 0 && u < 1 ? fly.push([q, look.red]) : put(bright, look.red, q); }
      else put(bright, look.red, home);
    }
  });
  beads(g, look, pale, 10, { shadow: 1 }); beads(g, look, bright, 10, { shadow: 1 }); for (const [p, c] of fly) dot(g, look, p, { color: c, shadow: 0.6 });
}
