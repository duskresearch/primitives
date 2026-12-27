import { clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, ramp, shade } from "../../engine/color.mjs";

// Sixteen numbers, four rows of zipping. Every cord below is the path one number really takes through a merge sort.
const N = 16, ROWS = 4, WIDE = 1800, GAP = [0, 46, 74, 120, 0], RED = 4, CORD = 58;
const drop = (tall) => (tall ? 680 : 330), end = (tall) => WIDE / 2 + (tall ? 46 : 42); // end: where the copper bar stops
// On a phone the lowest row stands at the same height on every screen, clear of the words even when the browser's bars take a fifth of the page
const PHONE = [0.05, 0.06, 0.95, 0.77], ALL = [0.05, 0.085, 0.95, 0.77], stand = (row, high = 3000, x = -960, wide = 1920) => [x, row * drop(true) + 62 - high, wide, high];
const MESS = [11, 6, 14, 2, 9, 16, 5, 12, 8, 13, 1, 10, 15, 3, 4, 7], BACK = range(N, (i) => N - i);
/** Where the i-th place of a row sits: the sorted groups in a row stand a little apart. */
const place = (row, i) => { const size = 2 ** row, groups = N / size, pitch = (WIDE - (groups - 1) * GAP[row]) / N; return -WIDE / 2 + pitch * (i + 0.5) + Math.floor(i / size) * GAP[row]; };
/** Merge sort, bottom up, keeping a record: rows[r][value] is its place in row r, turn[r][value] is when it was taken, left[r][value] says which half it came from, asked[r][k] is how many comparisons row r needs before every group takes its k-th number. */
function sort(first) {
  const rows = [], turn = [], left = [], fronts = [], asked = []; let now = [...first]; const where = (list) => { const out = []; list.forEach((v, i) => (out[v] = i)); return out; };
  rows.push(where(now));
  for (let r = 0; r < ROWS; r++) {
    const size = 2 ** r, next = [], t = [], l = [], ask = Array(size * 2).fill(0);
    for (let b = 0; b < N; b += size * 2) {
      const A = now.slice(b, b + size), B = now.slice(b + size, b + size * 2), out = [];
      while (A.length || B.length) { if (A.length && B.length) ask[out.length]++; if (r === ROWS - 1) fronts.push([A[0], B[0]]); const a = B.length === 0 || (A.length > 0 && A[0] < B[0]), v = (a ? A : B).shift(); t[v] = out.length; l[v] = a; out.push(v); }
      next.push(...out);
    }
    now = next; rows.push(where(now)); turn.push(t); left.push(l); asked.push(ask);
  }
  return { rows, turn, left, fronts, asked };
}
const DECKS = [sort(MESS), sort(BACK)], DONE = (k) => ROWS - 1 + k / N, F = DECKS[0].fronts;
/** How many comparisons it has taken to get this far. The mess needs 49, as many as sixteen numbers can ever need. The backward row needs 32, and no row needs fewer. */
const tally = (s) => DECKS[s.deck > 0.5 ? 1 : 0].asked.flatMap((ask, r) => ask.map((n, k) => ((s.go - r) * ask.length > k + 0.3 ? n : 0))).reduce((a, b) => a + b, 0);
const low = ([a, b]) => Math.min(a ?? 99, b ?? 99);

export default {
  ask: "How can you put a mess in order by only ever comparing two numbers?",
  opening: { go: 0, fronts: 0, deck: 0, rail: 0, title: 0, leg: 0 }, // title: 1 on the title, where the drawing waits for the big words to go. leg: counts screens 6, 7 and 8, where a phone needs its own timing
  frame: [-980, -820, 1960, 1000], tall: stand(0),
  title: { set: { go: 4, title: 1 }, frame: [-940, 331, 1880, 890], tall: stand(4, 2100, -960, 1330), room: [0.02, -0.3, 0.98, 0.69], tallRoom: [0.02, 0, 1, 0.715] }, // the room begins above the page, so that the square picture in the gallery shows all four rows
  beats: [
    { say: "Sixteen numbers in a mess. The cord behind each one will show where it goes.", at: "bl", tallRoom: PHONE, set: {} },
    { say: "Suppose somebody has already put each half in order for you.", at: "bl", tallRoom: PHONE, set: { go: 3 }, frame: [-980, 150, 1960, 1000], tall: stand(3) },
    { say: `The lowest number of all must be at the front of one half. So compare the two fronts, ${F[0][0]} and ${F[0][1]}, and take the ${low(F[0])}.`, at: "bl", set: { go: DONE(0.3), fronts: 1 }, tallRoom: PHONE, frame: [-980, 760, 1330, 680], tall: stand(4, 2057, -960, 1290) },
    { say: `The next one steps up to the front. Compare again, ${F[1][0]} and ${F[1][1]}, and take the ${low(F[1])}. Two fronts are all you ever look at.`, at: "bl", set: { go: DONE(1.3), fronts: 1 }, tallRoom: PHONE, frame: [-980, 760, 1330, 680], tall: stand(4, 2057, -960, 1290) },
    { say: "Keep going and the two halves close like a zipper.", at: "bl", tallRoom: ALL, set: { go: 4 }, frame: [-980, 480, 1960, 1000], tall: stand(4, 2862) },
    { say: "Go back up. Each half was zipped the same way, from two quarters. Each quarter was zipped from two pairs, and each pair from two singles.", at: "r", tallRoom: PHONE, set: { go: 3, leg: 1 }, frame: [-980, -290, 2040, 1620], tall: stand(3) },
    { say: "A single number is already in order.", size: "l", at: "r", tallRoom: PHONE, set: { go: 0, leg: 2 }, frame: [248, -440, 660, 660], tall: stand(0, 1290, 244, 690) },
    { say: "Zip singles into pairs, pairs into fours, and on up to sixteen. Each zip keeps the order it was given, so two fronts are all it ever has to compare.", at: "r", tallRoom: ALL, set: { go: 4, leg: 3 }, frame: [-980, -140, 2040, 1620], tall: stand(4, 2862) },
  ],
  play: { say: "Pull the copper bar down, and it counts the comparisons. Find out which takes more, a mess or a backward row.", at: "r", tallRoom: ALL, set: { go: 2.4, rail: 1, leg: 3 }, frame: [-980, -140, 2040, 1620], tall: stand(4, 2862) },
  handles: [{ key: "go", min: 0, max: ROWS, label: "How far the zipping has gone", from: 9, value: (s) => `Row ${Math.floor(s.go)} of ${ROWS} is done, after ${tally(s)} comparisons`, at: (s, env) => [end(env.tall), s.go * drop(env.tall)], drag: (p, s, env) => p[1] / drop(env.tall) }],
  buttons: [{ name: "back", label: "Start backward", from: 9, lasts: 1, set: { deck: 1 }, says: "The row starts at 16 and runs down to 1. Zipped all the way, it takes 32 comparisons." }, { name: "mess", label: "Start in a mess", from: 9, lasts: 1, set: { deck: 0 }, says: "The row starts in a mess again. Zipped all the way, it takes 49 comparisons." }],
  thumb: 0, strip: [1, 4, 7, 8],
  draw(g, s, env) {
    // The camera sets off at once. The drawing stays where it is on the page until the title has faded, and then catches up
    const gone = 1 - s.title, late = phase(gone, 0.3, 1), wait = s.title ? gone - late : 0;
    // On a phone the words stand under the drawing. Between screens 5 and 8 it opens early or closes late, and hangs a little higher, so that no number crosses them
    const q = env.tall ? s.leg % 1 : 0, p = s.leg > 2 ? 1 - q : q, open = phase(p, 0, s.leg < 1 ? 0.6 : 0.8), lift = q ? 115 * smooth(phase(p, 0, 0.25)) * (1 - smooth(phase(p, 0.35, 0.7))) * env.px : 0;
    const go = s.title ? ROWS * (1 - late) : !q ? s.go : s.leg < 1 ? 4 - open : (s.leg < 2 ? 3 : 4) * (1 - open);
    // The title grows with the width of the window, so in a low, wide window the row of numbers hangs higher to stay clear of it
    const { w, h, px } = env, rise = Math.max(0, 0.306 * w + 0.195 * h + Math.min(0.184 * w, 302) + 20 - h) * px * (1 - late);
    const at = env.tall ? [309 * wait, -3196 * wait - lift] : [0, -1404 * wait - rise];
    g.with({ at }, () => cords(g, { ...s, go }, env, env.view[1] - at[1]));
  },
  notes: {
    answer: "Start with groups that are already in order. A single number is one. Two ordered groups can be zipped into a bigger one by comparing only their two fronts and taking the lower. Singles become pairs, pairs become fours, and soon everything is one ordered row. This way of sorting is called merge sort.",
    meet: [["Two piles of papers", "If two people have each sorted half a class's papers by name, you can combine the piles by looking only at the top of each."], ["Files too big for memory", "A computer sorts pieces that fit, saves them, and then zips the pieces together. It needs only the front of each piece in hand."], ["Sorting in Python", "The sort built into Python finds stretches that are already in order and merges them."], ["Matching two lists", "A database can match two long lists that are both in order by walking down them side by side, looking at one row from each."]],
    number: ["8,977", "The most comparisons merge sort needs to put 1,000 things in order. Comparing every pair would take 499,500."],
    wrong: ["Sorting means finding the smallest, then the next smallest, and so on.", "That works, but it searches everything that is left again each time. Zipping keeps the order it has already made, so no work is thrown away."],
    about: { name: "Merge sort", wiki: "https://en.wikipedia.org/wiki/Merge_sort" }, see: ["computing/binary-search", "computing/growth", "computing/prefix-tree"],
  },
};
/** The cords from every number down to where the zipping has got to. sky is the top of the page. */
function cords(g, s, env, sky) {
  const { look } = env, V = drop(env.tall), R = env.tall ? 49 : 43, f = clamp(s.deck), [A, B] = DECKS, near = f < 0.5 ? A : B, go = clamp(s.go, 0, ROWS), row = Math.min(Math.floor(go), ROWS - 1), u = go - row;
  const color = (v) => (v === RED ? look.signal : ramp([look.plum, mix(look.plum, look.copper, 0.6), look.copper, look.amber, look.cream], (v - 1) / (N - 1)));
  const x = (r, v) => lerp(place(r, A.rows[r][v]), place(r, B.rows[r][v]), f), when = (r, v) => { const n = 2 ** (r + 1), k = lerp(A.turn[r][v], B.turn[r][v], f); return phase((go - r) * n, k, k + 1); };
  // A cord turns by the same small angle at every point: about one degree, too little for the browser to add a join, which can leave a hairline across the cord
  const path = (r, v, t = 1) => {
    const a = x(r, v), d = x(r + 1, v) - a, steep = (1.5 * Math.abs(d)) / (0.72 * V), most = Math.atan(steep), n = steep < 0.004 ? 0 : Math.ceil(most / 0.02);
    const turns = range(n, (i) => 0.14 + 0.36 * (1 - Math.sqrt(1 - Math.tan(((i + 0.5) / n) * most) / steep))), stops = [...turns, ...turns.map((q) => 1 - q).reverse()].filter((q) => q < t - 0.001);
    return [0, ...stops, t].map((q) => [a + d * smooth(clamp((q - 0.14) / 0.72)), (r + q) * V]);
  };
  // the lit edge always runs down the left of a cord
  const cord = (p, v) => g.cord(p, CORD, color(v), { edge: look.edge, light: 0 }).line(p.map(([a, b], i) => { const q = p[Math.min(i + 1, p.length - 1)], o = p[Math.max(i - 1, 0)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return [a - ((q[1] - o[1]) / l) * CORD * 0.24, b + ((q[0] - o[0]) / l) * CORD * 0.24]; }), { stroke: shade(color(v), 0.4), thick: CORD * 0.13, cap: "butt", alpha: 0.75 });
  // the cords come in from above, one from each number
  const all = range(N, (i) => i + 1), top = Math.min(sky - 60, -V);
  for (const v of all) cord([[x(0, v), top], [x(0, v), 0]], v);
  for (let r = 0; r <= row; r++) {
    const under = r % 2 === 1, order = [...all].sort((a, b) => (a === RED) - (b === RED) || (near.left[r][a] === under) - (near.left[r][b] === under) || near.rows[r][a] - near.rows[r][b]);
    for (const over of [0, 1]) {
      const set = order.filter((v) => (near.left[r][v] === under || v === RED) == over).map((v) => [v, when(r, v)]).filter(([, t]) => t > 0).map(([v, t]) => [v, path(r, v, t)]);
      if (over) g.line(set.map(([, p]) => p.map(([a, b]) => [a + 9, b + 13])), { stroke: look.shadow, thick: CORD, cap: "butt", alpha: 0.2 });
      for (const [v, p] of set) cord(p, v);
    }
  }
  // a plum bar under every sorted group
  for (let r = 0; r <= ROWS; r++) { const size = 2 ** r; for (let b = 0; b < N; b += size) { const full = r === 0 ? 1 : clamp(((go - r + 1) * size - 0.5) / (size - 0.5)); if (full <= 0) continue; const a = place(r, b) - R - 8, z = lerp(a, place(r, b + size - 1) + R + 8, full); g.rect(a + 5, r * V - 6, z - a, 30, { fill: look.shadow, alpha: 0.25, r: 6 }).rect(a, r * V - 15, z - a, 30, { fill: look.plum, stroke: look.edge, width: 1.1, r: 6 }); } }
  // the copper bar, with a knob at each end
  if (s.rail > 0) {
    const y = go * V, b = end(env.tall), h = env.tall ? 46 : 32, k = h * 1.05, K = env.tall ? 66 : 58, c = 20 - b - K / 2;
    g.with({ alpha: s.rail }, () => {
      g.line([[-b, y + 15], [b, y + 15]], { stroke: look.shadow, thick: h, alpha: 0.28, cap: "butt" }).cord([[-b, y], [b, y]], h, look.copper, { light: 0.5 });
      for (const [x, r] of [[c, K], [b, k]]) g.circle([x + 4, y + 13], r, { fill: look.shadow, alpha: 0.28 }).circle([x, y + 6], r, { fill: shade(look.copper, -0.4), stroke: look.edge, width: 1.1 }).circle([x, y], r, { fill: look.copper, stroke: look.edge, width: 1.1 });
      g.circle([b, y], k * 0.55, { stroke: shade(look.copper, 0.4), width: 1.1 }).circle([c, y], K * 0.8, { fill: look.cream, stroke: shade(look.copper, -0.5), width: 1 }).type(String(tally(s)), [c, y + 3], env.tall ? 66 : 56, { fill: look.ink, weight: 600 });
    });
  }
  // the places still to be filled
  if (s.fronts > 0) for (let i = 0; i < N; i++) if (i >= u * N - 0.6) g.circle([place(row + 1, i), (row + 1) * V], R - 7, { stroke: look.soft, width: 1.1, alpha: 0.55 * s.fronts });
  // the numbers ride at the end of their cords
  const at = all.map((v) => { let r = row, t = when(row, v); const p = path(r, v, t); return t > 0 ? p.at(-1) : [x(r, v), r * V]; }), k = clamp(Math.round(u * N), 0, N - 1), pair = row === ROWS - 1 ? near.fronts[k] : [];
  for (const v of all) {
    const [a, b] = at[v - 1], c = color(v), hot = s.fronts > 0 && pair.includes(v) ? s.fronts : 0;
    if (hot) g.circle([a, b], R + 17, { fill: look.cream, stroke: look.edge, width: 1.1, alpha: hot });
    g.circle([a + 6, b + 12], R, { fill: look.shadow, alpha: 0.3 }).circle([a, b + 7], R, { fill: shade(c, -0.4), stroke: look.edge, width: 1.1 }).circle([a, b], R, { fill: c, stroke: look.edge, width: 1.1 }).circle([a, b], R - 7, { stroke: shade(c, v > 9 ? -0.25 : 0.35), width: 1, alpha: 0.7 });
    g.type(String(v), [a, b + 2], env.tall ? 64 : 50, { fill: v === RED || v < 8 ? look.cream : look.ink });
  }
}
