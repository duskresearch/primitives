import { clamp, lerp, part, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cast, cellAt, emblem, land, sheet } from "./parts.mjs";

// Twenty-five voters on five by five squares, S for Sun. Every way of cutting the map is counted from this one list.
const TOWN = [".S.SS", "S.S.S", "S.S..", ".S...", "...S."].join(""), YELLOW = 11, H = 16;
const grid = (rows) => { const c = rows.join(""); return (i) => "abcde".indexOf(c[i]); };
const BENT = grid(["aabbb", "caadb", "ccadb", "eccdd", "eeeed"]), ROWS = grid(["aaaaa", "bbbbb", "ccccc", "ddddd", "eeeee"]), COLS = grid(range(5, () => "abcde"));
/** Two lines the reader can bend. The top pair of rows is shared a and 5 - a, the next pair b and 5 - b, so every district keeps five. */
const slid = (a, b) => (i) => { const c = i % 5, r = (i / 5) | 0; return r === 4 ? 4 : r < 2 ? (c < (r ? 5 - a : a) ? 0 : 1) : c < (r === 3 ? 5 - b : b) ? 2 : 3; };
const all = range(25, (i) => i), NAME = (i) => (TOWN[i] === "S" ? "sun" : "fish");
const winner = (plan) => { const sun = range(5, (d) => all.filter((i) => plan(i) === d && TOWN[i] === "S").length); return (d) => (sun[d] >= 3 ? "sun" : "fish"); };
/** Three votes win a seat. The votes past them, and all the loser's, win nothing: 1 for each of those, 0 for a vote that counted. */
const IDLE = new Map(), idle = (plan) => { const key = all.map((i) => plan(i)).join(""); if (!IDLE.has(key)) { const win = winner(plan), need = [3, 3, 3, 3, 3]; IDLE.set(key, all.map((i) => (win(plan(i)) !== NAME(i) || need[plan(i)]-- <= 0 ? 1 : 0))); } return IDLE.get(key); };
const PEN = { look: {}, px: 1 }; // stands in for the drawing when only a place on the page is needed
const cam = (g, s) => space(g, { yaw: s.yaw, pitch: s.pitch, at: [0, 0] });
const phone = (v) => ({ ...v, yaw: v.yaw * 0.45, pitch: Math.min(54, v.pitch + 8) }), turned = (s, env) => (env.tall ? phone(s) : s); // a phone is narrow, so the map is deeper, turns less and is seen from higher up
const map = (tall) => ({ cols: 5, rows: 5, cell: tall ? [104, 184] : [128, 118], at: [0, 0, 0], h: H, clear: 74 });
/** The rectangle that holds these squares, seen from this side, lifted by `up`. */
const around = (cells, v, tall, up = 0, pad = [30, 30, 30, 30], apart = () => [0, 0]) => { const w = cam(PEN, v), m = map(tall), [cw, cd] = m.cell, P = cells.flatMap((i) => { const [x0, y0, z] = cellAt(m, i), [ox, oy] = apart(i), x = x0 + ox * cw, y = y0 + oy * cd; return [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [0, 46].map((q) => w.p([x + (a * cw) / 2, y + (b * cd) / 2, z + up + q])))); }), x = P.map((p) => p[0]), y = P.map((p) => p[1]), l = Math.min(...x) - pad[0], t = Math.min(...y) - pad[1]; return [l, t, Math.max(...x) + pad[2] - l, Math.max(...y) + pad[3] - t]; };
const both = (cells, v, up, pad, spread) => ({ frame: around(cells, v, false, up, pad, spread?.(false)), tall: around(cells, phone(v), true, up, pad, spread?.(true)) });
const own = (d) => all.filter((i) => BENT(i) === d), UP = 125, RIGHT = { at: "r", room: [0.01, 0.06, 0.66, 0.98] }, LEFT = { at: "l", room: [0.34, 0.06, 0.985, 0.98] };
const A = { yaw: -24, pitch: 42 }, B = { yaw: 20, pitch: 44 }, C = { yaw: 30, pitch: 38 }, D = { yaw: -14, pitch: 48 }, T = { yaw: 33, pitch: 38 }, E = { yaw: -26, pitch: 42 };
// how far each district moves when the map is taken apart, in cells
const APART = [[-0.22, 0.56], [0.6, 0.7], [-0.5, -0.08], [0.38, -0.12], [-0.68, -0.72]], apart = (tall) => (i) => APART[BENT(i)].map((v, k) => v * (tall ? [0.62, 1.5][k] : 1));

export default {
  ask: "How can the side with fewer votes win more seats?",
  opening: { plan: 0, crack: 0, pack: 0, fall: 0, idle: 0, burst: 0, a: 5, b: 5, ...A },
  ...both(all, A),
  title: { set: { plan: -1, crack: 1, ...T }, ...both(all, T, 0, [20, 60, 0, 0]), at: "br", size: "long", room: [-0.12, 0.02, 0.9, 0.85] }, // the name is one long word, so it is set at the size for long names
  beats: [
    { say: "Twenty-five people vote on this map. Fifteen choose Fish and ten choose Sun.", ...RIGHT, set: {}, ...both(all, A) },
    { say: "Cut it into five districts of five voters. Whoever wins a district gets its seat. Fish wins three and Sun wins two, the same share as their votes.", ...RIGHT, set: { plan: 1 }, ...both(all, A) },
    { say: "Cut it the other way, and every district has three votes for Fish and two for Sun. Fish wins all five seats.", ...LEFT, set: { plan: 2, ...B }, ...both(all, B) },
    { say: "Bend the lines, and Sun's ten votes win three seats of five.", size: "l", ...LEFT, set: { plan: 3, ...B }, ...both(all, B) },
    { say: "This is called gerrymandering, and its first trick is to pack. Five Fish voters share one district. Three would have won it, so two votes are wasted.", at: "r", set: { plan: 3, pack: 1, fall: 1, ...D }, ...both([...own(3), 4, 14], D, UP * 0.6, [0, 20, 20, 0]) },
    { say: "The second trick is to crack. Most of the other Fish voters are scattered thin. Yellow has a single friend in here, and Sun wins three to two.", at: "l", set: { plan: 3, crack: 1, fall: 2, ...C }, ...both([...own(2), 0, 15], C, UP * 0.5, [10, 20, 0, 0]) },
    { say: "Every seat takes three votes. The cards lying flat won nothing: nine for Fish, one for Sun. The cards still standing give Fish two seats and Sun three.", at: "r", room: [0.01, 0.06, 0.635, 0.98], set: { plan: 3, fall: 2, idle: 1, burst: 1, ...E }, ...both(all, E, 0, [30, 30, 30, 30], apart) },
  ],
  play: { say: "These are the straight cuts again. Slide the end of either line, and every district keeps five voters. Find a cut that gives Sun three seats, then one that leaves it a single seat.", ...RIGHT, set: { plan: 4, burst: 0, ...D }, ...both(all, D) },
  handles: [["a", 1, "The line between the top two districts"], ["b", 3, "The line between the next two districts"]].map(([key, row, label]) => ({ key, min: 1, max: 5, step: 1, glide: true, label, from: 8,
    value: (s) => { const win = winner(slid(Math.round(s.a), Math.round(s.b))), n = range(5, win).filter((q) => q === "sun").length; return `Sun wins ${n} of the five seats, Fish wins ${5 - n}`; },
    at: (s, env) => { const m = map(env.tall); return cam(PEN, turned(s, env)).p([(s[key] - 2.5) * m.cell[0], (2.5 - row) * m.cell[1], H + 6]); },
    drag: (p, s, env) => { const m = map(env.tall), w = cam(PEN, turned(s, env)), q = (k) => w.p([(k - 2.5) * m.cell[0], (2.5 - row) * m.cell[1], H + 6]), a = q(0), b = q(5), d = [b[0] - a[0], b[1] - a[1]]; return clamp((5 * ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1])) / (d[0] ** 2 + d[1] ** 2), 1, 5); } })),
  draw(g, s, env) {
    const { look } = env, w = cam(g, turned(s, env)), m = map(env.tall), none = () => 0;
    // which two cuts we are between, and how far
    const i = Math.min(4, Math.floor(s.plan + 1e-6)), f = clamp(s.plan - i), cut = (k) => (k === -1 || k === 3 ? BENT : k === 0 ? none : k === 1 ? ROWS : k === 2 ? COLS : slid(Math.round(s.a), Math.round(s.b)));
    let from = cut(i), to = i < 4 ? cut(i + 1) : from, t = f, plain = i === 0, plainTo = i === -1;
    if (i === 4) { const a = Math.floor(s.a + 1e-6), b = Math.floor(s.b + 1e-6), fa = s.a - a, fb = s.b - b, first = fa > 1e-4; from = slid(a, first ? Math.round(s.b) : b); t = first ? fa : fb > 1e-4 ? fb : 0; to = t ? slid(first ? a + 1 : a, first ? Math.round(s.b) : b + 1) : from; }
    const dye = (p, off) => { const win = winner(p); return (d) => (off ? undefined : look[win(d)]); };
    const tt = i === -1 ? part(t, 0.66, 1) : i === 3 ? part(t, 0.45, 1) : t;
    // the map taken apart: the districts rise, the board under them drops off the page, and they come down on their own
    const burst = part(s.burst, 0.55, 1), fall = part(burst, 0.12, 0.72), sink = -(env.tall ? 3800 : 2300) * fall ** 2, wide = smooth(part(burst, 0.2, 0.92)), hover = 95 * smooth(part(burst, 0, 0.3)) * (1 - smooth(part(burst, 0.6, 1)));
    if (fall < 1) land(w, look, { ...m, at: [0, 0, sink], district: from, to, t: tt, color: dye(from, plain), colorTo: dye(to, plainTo) });
    // a district taken out of the map, voters and all
    const up = { 2: 0, 3: 0 }; if (BENT === from && tt === 0) { up[2] = UP * smooth(part(s.crack, 0.36, 1)); up[3] = UP * smooth(part(s.pack, 0.36, 1)); }
    const loose = (d) => burst > 0 || up[d] > 0, off = (d) => apart(env.tall)(own(d)[0]).map((v, k) => v * m.cell[k] * wide), high = (d) => (up[d] ?? 0) + hover;
    for (const d of range(5, (k) => k)) if (loose(d)) piece(w, look, m, d, { up: high(d), off: off(d), sink, fall, burst }, look[winner(BENT)(d)]);
    const was = idle(from), will = idle(to), turn = smooth(part(tt, 0.6, 1)), K = env.tall ? 0.86 : 0.8, sunk = [0, 1].map((k) => smooth(part(s.fall - k, 0.42, 1))); // once down, a wasted vote stays down
    for (const k of all) {
      const d = BENT(k), free = loose(d), [cx, cy, z] = cellAt(m, k), [ox, oy] = free ? off(d) : [0, 0], x = cx + ox, y = cy + oy, on = z + (free ? high(d) : 0);
      // a vote that won nothing sinks down on its two halves until it lies flat
      const lie = lerp(was[k], will[k], turn) * Math.max(s.idle, d === 3 ? sunk[0] : d === 2 ? sunk[1] : 0), top = lerp(22, 5, lie), paper = k === YELLOW ? look.yellow : look.paper;
      if (free) cast(w, look, [[x - 40, y - 34, on + top], [x + 40, y - 34, on + top], [x + 40, y + 34, on + top], [x - 40, y + 34, on + top]], { on, strength: 0.6 * (1 - 0.5 * lie), layer: 1.1 });
      // the choice is printed on the front half only, so a card that lies open still counts as one voter
      const open = rad(lerp(52, 3, lie)), tint = k === YELLOW ? paper : shade(paper, -0.1 * lie), back = (f, tone, half) => half === 0 && emblem(f, look, NAME(k), [0, 34], 25, { color: tone(look[NAME(k)]), cut: tone(tint) });
      sheet(w, look, { at: [x, y, on + 66 * K * Math.sin(open)], k: K, turn: [["x", 180]], anchor: "mid", n: 2, bend: (q) => (q < 0.5 ? -open : open), floor: on, paper: tint, back, ...(free ? { layer: 1.2 } : { shade: 1 }) });
    }
    w.done();
  },
  notes: {
    answer: "By choosing where the lines go. Each district elects one winner, so extra votes there are wasted, and so are votes for the loser. Pack many of the other side's voters into a few districts, scatter the rest thinly over the others, and a smaller group can win most of the seats.",
    meet: [["Massachusetts, 1812", "Governor Elbridge Gerry signed a map with one long, bent district. A newspaper drew it with claws and wings, said it looked like a salamander, and called it the Gerry-mander."], ["North Carolina, 2012", "Democrats won a little over half of the votes for the House of Representatives in the state, and 4 of its 13 seats."], ["Who draws the lines", "In many American states the lawmakers draw the districts they will run in. Canada, the United Kingdom and Australia leave it to independent commissions."]],
    number: ["10 of 25", "Votes for Sun on this map. That is 40 percent of the votes, and with the right lines it wins 60 percent of the seats."],
    wrong: ["You can spot an unfair map by its strange shapes.", "Shape alone proves little. The straight cut on this page gave Fish every seat with 60 percent of the votes. Counting the votes in each district tells you more."],
    about: { name: "Gerrymandering", wiki: "https://en.wikipedia.org/wiki/Gerrymandering" }, see: ["voting/proportional-seats", "voting/electoral-college", "statistics/simpsons-paradox", "mathematics/tessellation"],
  },
};
/** The outline of a district, pulled in a little so that it clears the sticks around it. Corners run counterclockwise seen from above. */
function outline(m, d, inset) {
  const has = (c, r) => c >= 0 && c < 5 && r >= 0 && r < 5 && BENT(r * 5 + c) === d, next = new Map(), key = (p) => p.join();
  for (const k of own(d)) { const c = k % 5, r = (k / 5) | 0; if (!has(c, r + 1)) next.set(key([c, r + 1]), [c + 1, r + 1]); if (!has(c + 1, r)) next.set(key([c + 1, r + 1]), [c + 1, r]); if (!has(c, r - 1)) next.set(key([c + 1, r]), [c, r]); if (!has(c - 1, r)) next.set(key([c, r]), [c, r + 1]); }
  const start = [...next.keys()][0].split(",").map(Number), P = [start]; for (let p = next.get(key(start)); key(p) !== key(start); p = next.get(key(p))) P.push(p);
  const [cw, cd] = m.cell, S = P.map(([c, r]) => [(c - 2.5) * cw, (2.5 - r) * cd]), n = S.length, dir = (a, b) => [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
  return S.flatMap((p, i) => { const a = dir(S[(i + n - 1) % n], p), b = dir(p, S[(i + 1) % n]); return a[0] === b[0] && a[1] === b[1] ? [] : [[p[0] - (a[1] + b[1]) * inset, p[1] + (a[0] + b[0]) * inset]]; });
}
function piece(w, look, m, d, { up, off: [ox, oy], sink, fall, burst }, color) {
  const shape = outline(m, d, 4), wash = mix(look.land, color, 0.52), L = w.light, drop = (up - sink) * 0.8, base = H + sink, floor = 0.05 * smooth(part(burst, 0.3, 0.8));
  // the hole it leaves, and its shadow on the map below
  if (fall < 1) w.paint([0, 0, base], () => { const P = shape.map(([x, y]) => w.p([x, y, base])); w.g.poly(P, { fill: mix(look.lead, look.land, 0.34), alpha: Math.min(1, up / 24), stroke: look.edge, width: 1 }); }, { layer: -0.45 });
  if (fall < 1) w.paint([0, 0, base], () => { const P = shape.map(([x, y]) => w.p([x + ox - (L[0] / L[2]) * drop, y + oy - (L[1] / L[2]) * drop, base])), a = 0.05 * Math.min(1, up / 40) * (1 - part(fall, 0, 0.45)), X = 2.5 * m.cell[0], Y = 2.5 * m.cell[1]; w.g.with({ clip: [[-X, -Y], [X, -Y], [X, Y], [-X, Y]].map(([x, y]) => w.p([x, y, base])) }, () => { for (let k = 0; k < 9; k++) w.g.poly(P, { fill: look.shadow, stroke: look.shadow, thick: 1 + k * 4.5, alpha: a, join: "round" }); }); }, { layer: -0.3 });
  if (floor > 0) w.paint([ox, oy, 0], () => { const far = up * 0.8 + 9, P = shape.map(([x, y]) => w.p([x + ox - (L[0] / L[2]) * far, y + oy - (L[1] / L[2]) * far, 0])); for (let k = 0; k < 7; k++) w.g.poly(P, { fill: look.shadow, stroke: look.shadow, thick: 1 + k * (3 + up * 0.03), alpha: floor, join: "round" }); }, { layer: -0.8 });
  w.extrude({ shape, h: H, at: [ox, oy, up], color: look.land, top: wash, layer: 1 });
  const lines = own(d).flatMap((k) => { const c = k % 5, r = (k / 5) | 0, x = (c - 2.5) * m.cell[0] + ox, y = (2.5 - r) * m.cell[1] + oy; return [BENT(k + 1) === d && c < 4 && [[x + m.cell[0], y - 4, up + H], [x + m.cell[0], y - m.cell[1] + 4, up + H]], r < 4 && BENT(k + 5) === d && [[x + 4, y - m.cell[1], up + H], [x + m.cell[0] - 4, y - m.cell[1], up + H]]].filter(Boolean); });
  for (const l of lines) w.line(l, { stroke: shade(wash, -0.2), width: 0.9, layer: 1.05 });
}
