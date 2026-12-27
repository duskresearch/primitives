import { TAU, clamp, hash, lerp, noise2, part, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { person, seen } from "./parts.mjs";

// A crowd of 400 pegs, 120 of them red, who stand near their friends. Forty at a time come and sit on a riser
// whose front is painted in the crowd's true shares, reds first. So a sample and the truth are two lengths, one above the other.
const GAP = 26, H = 46, N = 40, SEATS = 20, S = 0.4067;
/** Who stands where. The first 400 are the front middle of a crowd of 4,000. Wide screens get wide rows, phones get deep ones. */
function gather(tall) {
  const cols = tall ? 16 : 25, rows = 400 / cols, step = tall ? 25 : 18.5, COLS = tall ? 50 : 80, ROWS = 4000 / COLS, c0 = Math.round((COLS - cols) / 2), all = [];
  for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) {
    const id = r * cols + c - c0, x = (c - c0 + (r % 2) * 0.5) * GAP, core = r < rows && c >= c0 && c < c0 + cols;
    all.push({ x: x + 7 * (hash(id, 31) - 0.5), y: -r * step + step * 0.36 * (hash(id, 32) - 0.5), row: r, d: (r * step) / S, core, i: all.length, far: Math.hypot(Math.max(0, c0 - c, c - c0 - cols), Math.max(0, r - rows)), like: noise2(x / 210 + (tall ? 49.7 : 23.1), (r * step) / (S * 210), 5) + 0.12 * hash(id, 8) });
  }
  for (const [ok, reds] of [[(p) => p.core, 120], [(p) => !p.core, 1080]]) all.filter(ok).sort((a, b) => b.like - a.like).forEach((p, k) => { p.red = k < reds; });
  all.filter((p) => p.core).sort((a, b) => hash(a.i, 77) - hash(b.i, 77)).forEach((p, k) => { p.no = k + 1; });
  return { all, core: all.filter((p) => p.core), cols, rows, step, W: (cols - 0.5) * GAP, seat: tall ? 20.6 : GAP };
}
const made = {}, crowdFor = (tall) => (made[tall ? 1 : 0] ??= gather(tall));
const seated = (list) => [...list].sort((a, b) => b.red - a.red || a.x - b.x), key = (tall, k) => (tall ? 1e6 : 0) + k, drawn = new Map();
/** Forty people drawn by lot. Every person's chance is the same. */
export function byLot(C, seed, big) { const id = `${C.cols},${seed},${big}`; if (!drawn.has(id)) { if (drawn.size > 60) drawn.clear(); drawn.set(id, seated([...(big ? C.all : C.core)].sort((a, b) => hash(a.i, seed) - hash(b.i, seed)).slice(0, N))); } return drawn.get(id); }
/** The forty people nearest to one spot, and how wide a hoop goes around them. */
export function nearest(C, x, d) { const l = C.core.map((p) => [Math.hypot(p.x - x, p.d - d), p]).sort((a, b) => a[0] - b[0]); return { list: seated(l.slice(0, N).map((e) => e[1])), r: (l[N - 1][0] + l[N][0]) / 2 + 9 }; }
export { crowdFor };

const RISER = { y: 118, z: [22, 40], deep: 38 };
const seat = (C, k) => { const col = Math.floor(k / 2), back = k % 2; return [C.W / 2 - 12 + (col - SEATS / 2 + 0.5) * C.seat, ...[seen([0, back * RISER.deep + 16, RISER.z[back]], [0, RISER.y])[1]]]; };
const SEED = [26, 26], WIDE = [11, 22]; // which lots come up in the story, on wide screens and on phones

export default {
  ask: "How can asking a few people tell you about everyone?",
  opening: { hx: 0.112, hd: 0.0986, hoop: 0, ask: 0, rise: 0, quiet: 0, pick: 0, num: 0, big: 0, far: 0, bench: 1 },
  frame: [-30, -350, 700, 500], tall: [-28, -656, 436, 794], tallRoom: [0, 0.085, 1, 0.845],
  title: { set: { rise: 1, quiet: 1, bench: 0 }, frame: [-16, -246, 420, 262], tall: [-20, -424, 300, 440], tallRoom: [0, 0.03, 1, 0.8] },
  beats: [
    { say: "Here are 400 people. Three in every ten are red, and red ones like to stand together. The bench in front is painted in the same shares.", set: {}, frame: [-50, -344, 740, 528], tall: [-28, -656, 436, 794], tallRoom: [0, 0.085, 1, 0.845] },
    { say: "You want to know how many are red without asking everyone. So you ask the forty nearest you.", at: "l", set: { hoop: 1 }, frame: [-26, -216, 330, 236], tall: [-84, -420, 352, 566], tallRoom: [0, 0.08, 1, 0.88] },
    { say: "31 of the forty are red. The red seats run far past the red paint, because people who stand together tend to be alike.", at: "bl", set: { hoop: 1, ask: 1 }, frame: [-30, -206, 700, 362], tall: [-28, -656, 436, 794], tallRoom: [0, 0.085, 1, 0.845] },
    { say: "Start again. Give everyone a number, mix all 400 in a hat, and draw forty, one at a time.", at: "bl", set: { num: 1, rise: 1, quiet: 1 }, frame: [150, -262, 330, 170], tall: [200, -420, 170, 280], tallRoom: [0, 0.08, 1, 0.88] },
    { say: "Now the forty come from all over. Everyone had the same chance, so each pick is red about three times in ten.", at: "l", set: { rise: 1, quiet: 1 }, frame: [-20, -360, 690, 500], tall: [-28, -656, 436, 794], tallRoom: [0, 0.085, 1, 0.845] },
    { say: "13 of the forty are red, one more than a perfect copy would have. Each pick follows the crowd's shares, however big the crowd.", at: "bl", set: { pick: 1 }, frame: [-30, -206, 700, 362], tall: [-28, -656, 436, 794], tallRoom: [0, 0.085, 1, 0.845] },
    { say: "Forty drawn from a hat can speak for 400, or for 4,000.", size: "l", at: "bl", set: { big: 1, far: 1 }, frame: [-700, -920, 2060, 1230], tall: [-420, -2060, 1260, 2230], tallRoom: [0, 0.08, 1, 0.84] },
  ],
  play: { say: "Find a spot for the hoop where the red seats match the red paint. Then draw forty by lot and see how close chance comes.", at: "l", set: { hoop: 1, ask: 1, big: 0, far: 0 }, frame: [-84, -360, 754, 520], tall: [-28, -656, 436, 794], tallRoom: [0, 0.075, 1, 0.785] },
  buttons: [{ name: "lot", label: "Draw forty by lot", from: 8, lasts: 3, says: "Forty people are drawn from all over the hall, and their reds come close to the true share" }],
  handles: [{ keys: ["hx", "hd"], ranges: [[0, 1], [0, 1]], label: ["Hoop, left and right", "Hoop, near and far"], value: (s, env) => { const C = crowdFor(env.tall); return `${nearest(C, ...spot(C, s)).list.filter((p) => p.red).length} of the forty in the hoop are red. A perfect copy would have 12`; }, from: 8, at: (s, env) => { const C = crowdFor(env.tall), [x, d] = spot(C, s); return [x, -d * S - 46 + nearest(C, x, d).r * S]; }, drag: (p, s, env) => { const C = crowdFor(env.tall), [x, d] = spot(C, s); return { hx: (p[0] - 60) / (C.W - 120), hd: ((nearest(C, x, d).r * S - 46 - p[1]) / S - 70) / (deep(C) - 140) }; } }],
  draw(g, s, env) {
    const { look, view, tall, since } = env, C = crowdFor(tall), lot = env.hands && since.lot < 1e6, seed = lot ? 100 + (Math.round((env.t - since.lot) * 120) % 9973) : SEED[+tall];
    const [hx, hd] = spot(C, s), near = nearest(C, hx, hd), hoop = s.hoop * (lot ? 1 - 0.6 * phase(since.lot, 0, 0.3) : 1);
    // which forty are on the move, and how far each has come
    const trip = lot ? [byLot(C, seed, 0), part(since.lot, 0.45, 2.7)] : s.far > 0.5 ? [byLot(C, WIDE[+tall], 1), part(s.far, 0.5, 1)] : s.pick > 0.5 ? [byLot(C, seed, 0), part(s.pick, 0.5, 1)] : s.ask > 0.5 ? [near.list, part(s.ask, 0.5, 1)] : [[], 0];
    const order = new Map(trip[0].map((p, k) => [p.i, k])), rise = lot ? phase(since.lot, 0, 0.4) : s.rise, quiet = lot ? phase(since.lot, 0, 0.3) * (1 - phase(since.lot, 1.4, 2.6)) : s.quiet, up = new Set(rise > 0 ? byLot(C, seed, 0).map((p) => p.i) : []), air = [];
    const where = (p) => {
      const k = order.get(p.i), lift = up.has(p.i) ? 24 * rise : 0;
      if (k == null) return { at: [p.x, p.y - lift], lift };
      const t = smooth(part(trip[1], 0.012 * k, 0.012 * k + 0.5)), q = seat(C, k); return { k, t, at: [lerp(p.x, q[0], t), lerp(p.y - lift, q[1], t) - 70 * Math.sin(Math.PI * t)], lift: t > 0 ? 1 : lift };
    };
    g.shadow([C.W / 2 + 14, -C.rows * C.step * 0.5 + 8], C.W * 0.62, C.rows * C.step * 0.62, 0.2 * (1 - s.big));
    const draw = crew(g, look, view, s.big < 0.02);
    for (const p of C.all) {
      const h = p.core ? H : H * phase(s.big, 0.1 + p.far * 0.008, 0.35 + p.far * 0.008); if (h < 1) continue;
      const w = where(p); if (w.lift > 1) draw.hole(p, h);
      if (w.k != null && w.t > 0) air.push([p, w]); else draw.stand(p, w.at, h, quiet && !up.has(p.i) ? quiet : 0);
    }
    draw.flush();
    if (hoop > 0) ring(g, look, [hx, -hd * S - 46], near.r, hoop);
    if (s.num > 0) for (const p of C.core) { const q = where(p).at; if (q[0] > view[0] && q[0] < view[2] && q[1] - 30 > view[1] && q[1] - 50 < view[3]) g.type(String(p.no), [q[0] - 0.2, q[1] - 37.6], p.no > 99 ? 6.6 : 7.6, { fill: up.has(p.i) ? look.cream : look.edge, weight: 600, alpha: s.num * (up.has(p.i) ? 1 : 0.7) }); }
    if (s.bench > 0) g.with({ alpha: s.bench }, () => riser(g, look, C));
    air.sort((a, b) => (a[1].t >= 1) - (b[1].t >= 1) || (b[1].k % 2) - (a[1].k % 2)).forEach(([p, w]) => person(g, look, w.at, { h: H, color: p.red ? look.red : look.blue, shadow: w.t >= 1 ? 0.8 : 0 }));
  },
  notes: {
    answer: "It works if you mix all the names and draw them one at a time. Then each pick matches the crowd's shares on average, and a few dozen picks usually make a sample, a small and rough copy of the whole. The size of the crowd barely matters. Asking whoever is nearest fails, because neighbors tend to be alike.",
    meet: [["Tasting soup", "One spoonful is enough for a small pot or a huge one, as long as you stir first."], ["Election polls", "About 1,000 people picked at random describe a country of any size to within about 3 points, most of the time."], ["The Literary Digest, 1936", "The magazine heard from more than two million people and still picked the wrong winner. Its lists leaned toward people with cars and telephones, and only one in four of the people it asked wrote back."], ["Counting birds", "Nobody counts every bird. Counters visit patches of land chosen at random and scale up."]],
    number: ["1,000", "People in a typical national poll. The same number works for a small country and for a very large one."],
    wrong: ["A bigger crowd needs a bigger sample.", "Once the crowd is much larger than the sample, its size hardly matters. What counts is how many you ask, and that each one is drawn by chance from the whole crowd."],
    about: { name: "Sampling (statistics)", wiki: "https://en.wikipedia.org/wiki/Sampling_(statistics)" }, see: ["statistics/margin-of-error", "voting/plurality", "mathematics/expected-value"],
  },
};
/** The middle of the hoop. hx and hd say how far across the crowd it is and how far back, from 0 to 1. */
const deep = (C) => (C.rows * C.step) / S, spot = (C, s) => [lerp(60, C.W - 60, clamp(s.hx)), lerp(70, deep(C) - 70, clamp(s.hd))];

/** Draws thousands of pegs a row at a time, with the same shapes and paint as person(). Nobody in a row overlaps a neighbor, so each layer is one stroke. q is about how big a head comes out on screen. Small ones, and the big crowd, get fewer details. */
const PEG = [[9.8, 0], [10.2, 1.5], [10, 4], [8.2, 9], [7, 14], [6.3, 20], [5.9, 25], [6, 29], [7, 33], [7.4, 35], [7.6, 38], [6.8, 40], [5.6, 41], [3.4, 42.5]];
function crew(g, look, view, few) {
  const q = (few ? 7.7 : 6) / g.px, W = q > 5 ? PEG : PEG.filter((_, i) => [0, 3, 6, 10, 13].includes(i)), bodies = [], sides = [], lit = [], feet = [], heads = new Map(); let row = null;
  const side = ([x, y], k, s, m = 1) => W.map(([w, z]) => [x + s * w * k * m, y - z * k]);
  const flush = () => {
    if (!bodies.length) return; const hs = [...heads.values()].flat(), k = (g.px > 1.5 ? 0.8 : 1);
    const spots = (l, dx, dy, thick, stroke) => g.line(l.map((p) => [[p[0] + dx, p[1] + dy], [p[0] + dx + 0.01, p[1] + dy]]), { stroke, thick });
    if (q > 5) g.line(feet, { stroke: look.shadow, thick: 5.5, alpha: 0.2 });
    g.poly(bodies, { fill: look.cream }); if (q > 4) g.poly(sides, { fill: shade(look.cream, -0.16) }); if (q > 6) g.line(lit, { stroke: shade(look.cream, 0.7), thick: 1.1 });
    if (few || q > 5.4) g.poly(bodies, { stroke: look.edge, width: clamp(q / 10, 0.45, 1.1) });
    spots(hs, 0, 0, 15.4 + 2 * clamp(q / 9, 0.5, 1.3) * g.px * k, look.edge);
    for (const [c, l] of heads) { if (q > 5) spots(l, 0, 0, 15.2, shade(c, -0.3)); spots(l, -0.7, -0.8, q > 5 ? 13.2 : 14.2, c); if (q > 6) spots(l, -1.5, -1.7, 8.6, shade(c, 0.1)); if (q > 4.4) g.line(l.map((p) => [[p[0] - 3.4, p[1] - 2.9], [p[0] - 2.3, p[1] - 3.9]]), { stroke: shade(c, 0.85), thick: 2, alpha: 0.92 }); }
    for (const a of [bodies, sides, lit, feet]) a.length = 0; heads.clear();
  };
  return {
    flush,
    hole: (p, h) => g.shadow([p.x + 2, p.y], 10 * (h / H), 4.4 * (h / H), 0.5),
    stand(p, at, h, faint) {
      if (at[0] < view[0] - 14 || at[0] > view[2] + 14 || at[1] < view[1] - 4 || at[1] - h > view[3] + 34) return;
      if (row !== p.row) { flush(); row = p.row; }
      const k = h / 60, c = p.red ? look.red : look.blue, paint = faint ? shade(c, 0.74 * faint) : c, right = side(at, k, 1).reverse();
      bodies.push([...side(at, k, -1), ...right]); if (q > 4) sides.push([...side(at, k, 0.25), ...right]); if (q > 6) lit.push(side(at, k, -0.55).slice(2, -4)); if (q > 5) feet.push([[at[0] - 5, at[1] + 0.5], [at[0] + 8, at[1] + 0.5]]);
      if (!heads.has(paint)) heads.set(paint, []); heads.get(paint).push([at[0], at[1] - 49.5 * k]);
    },
  };
}
/** A brass hoop held level over their heads. */
function ring(g, look, [x, y], r, a) {
  const e = (dy, n = 72) => range(n + 1, (i) => [x + r * Math.cos((i / n) * TAU), y + dy + r * S * Math.sin((i / n) * TAU)]);
  g.with({ alpha: a }, () => g.line(e(7), { stroke: look.shadow, thick: 7, alpha: 0.28 }).line(e(0), { stroke: look.edge, thick: 6 + 2 * g.px }).line(e(0), { stroke: look.brass, thick: 6 }).line(e(-1.3), { stroke: shade(look.brass, 0.6), thick: 1.7 }));
}
/** Two steps for forty people. The front of each is painted: red for 3 in 10 of its length, blue for the rest. */
function riser(g, look, C) {
  const cx = C.W / 2 - 12, half = (SEATS * C.seat) / 2, x0 = cx - half, x1 = cx + half, cut = lerp(x0, x1, 0.3), q = (x, y, z) => seen([x, y, z], [0, RISER.y]), D = RISER.deep, end = 9;
  g.shadow([cx + 12, RISER.y + 4], half * 1.16, 30, 0.55);
  for (const [k, z0, z1] of [[1, RISER.z[0], RISER.z[1]], [0, 0, RISER.z[0]]]) {
    const y = k * D, quad = (a, b, c) => g.poly([q(a, y, z0), q(b, y, z0), q(b, y, z1), q(a, y, z1)], { fill: c, stroke: look.edge, width: 1.1 });
    g.poly([q(x0 - end, y, z1), q(x1 + end, y, z1), q(x1 + end, y + D, z1), q(x0 - end, y + D, z1)], { fill: shade(look.wood, 0.36), stroke: look.edge, width: 1.1 });
    g.line([0.3, 0.62, 0.86].map((u, j) => range(41, (i) => { const p = q(lerp(x0 - end + 2, x1 + end - 2, i / 40), y + D * u, z1); return [p[0], p[1] + Math.sin(i * 0.8 + j * 2 + k) * 0.5]; })), { stroke: shade(look.wood, -0.05), width: 0.8, alpha: 0.6 });
    quad(x0, cut, look.red); quad(cut, x1, look.blue); quad(x0 - end, x0, look.brass); quad(x1, x1 + end, shade(look.brass, -0.12));
    g.line([[q(x0 + 1, y, z1 - 1.6), q(x1 - 1, y, z1 - 1.6)]], { stroke: look.cream, width: 1, alpha: 0.4 });
    g.line(range(9, (i) => { const x = lerp(x0, x1, (i + 1) / 10); return [q(x, y, z0 + (z1 - z0) * 0.62), q(x, y, z1 - 1)]; }), { stroke: look.cream, width: 1, alpha: 0.7 });
  }
}
