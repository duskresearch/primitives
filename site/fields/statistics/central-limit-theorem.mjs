import { P, clamp, easeIn, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, bell, bins, dot, inBin } from "./parts.mjs";
import { beads } from "./_beads.mjs";

// One shelf, marked 1 to 6. A thing stands where its average is: average v is at x = (v - 1) * 96.
const ONE = 96, X = (v) => (v - 1) * ONE, DIE = 40, SLAT = 5, PAIR = 2 * DIE + SLAT, CASE = { at: [-12, 0], n: 21, wide: 24, high: 480 }, W = 480;
const THROWS = 66, MANY = [1, 2, 4, 8, 12], FACES = [[1, 2, 3, 4, 5, 6], [1, 1, 2, 2, 6, 6]], SEED = [213, 2939];
/** Die j of throw i. Taking more dice adds to the same throw, so a bead can be followed as it moves. */
const face = (i, j, odd, seed) => FACES[odd][Math.floor(hash(i * 12 + j, seed + odd * 7000) * 6)];
const piles = new Map();
/** Where every bead lies when each is the average of n dice: [bin, level]. A bin is a quarter wide. */
export function pile(n, odd, seed) {
  const id = `${n},${odd},${seed}`; if (piles.has(id)) return piles.get(id); if (piles.size > 60) piles.clear();
  const high = Array(21).fill(0), out = range(THROWS, (i) => { let sum = 0; for (let j = 0; j < n; j++) sum += face(i, j, odd, seed); const b = Math.floor((sum / n - 1) * 4 + 0.5); return [b, high[b]++]; }); piles.set(id, out); return out;
}
const mean = (odd) => FACES[odd].reduce((a, b) => a + b, 0) / 6, dev = (odd) => Math.sqrt(FACES[odd].reduce((a, b) => a + (b - mean(odd)) ** 2, 0) / 6);
/** The last throw the reader made: seconds since then, and its own seed. Before the first one, seed is undefined. */
const throwOf = (env) => { const { fair = Infinity, bad = Infinity } = (env.hands && env.since) || {}, press = Math.min(fair, bad); return { press, seed: press < 1e6 ? 100 + (Math.round((env.t - press) * 120) % 99991) : undefined }; };
const count = (k) => { const i = Math.min(3, Math.floor(k)); return lerp(MANY[i], MANY[i + 1], k - i); };
/** The tray: twelve places in one row, or in two rows of six on a phone, where the dice can be bigger. at(j) is the middle of place j, and in-between j slides across. */
const RACK = { wide: { row: 12, gap: 42, die: 34, y: 88 }, tall: { row: 6, gap: 54, die: 46, y: 100 } }, rack = (tall) => RACK[tall ? "tall" : "wide"];
const place = (R, j) => { const one = (i) => [W / 2 + ((i % R.row) - (R.row - 1) / 2) * R.gap, R.y + Math.floor(i / R.row) * R.gap], i = clamp(Math.floor(j), 0, 10); return P(one(i), one(i + 1), j - i); };

export default {
  ask: "Why do averages make a bell, even when the things you average don't?",
  opening: { one: 0, pairs: 1, row: 0, case: 0, k: 1, odd: 0, wire: 0, tray: 0 },
  frame: [-50, -540, 580, 600], tall: [-50, -560, 580, 640],
  title: { set: {}, frame: [-69, -567, 450, 471], tall: [-32, -556, 544, 640], tallRoom: [0.02, 0.08, 0.98, 0.7] },
  beats: [
    { say: "Throw one die. Every face is as likely as the next, so the middle is nothing special.", at: "bl", set: { one: 1, pairs: 0 }, frame: [-60, -170, 600, 260], tall: [-38, -130, 556, 200], tallRoom: [0.01, 0.4, 0.99, 0.88] },
    { say: "Now throw two and take their average. Here are all 36 ways they can land, stacked by average.", at: "l", set: {}, frame: [-50, -540, 580, 600], tall: [-38, -560, 556, 640], tallRoom: [0.01, 0.08, 0.99, 0.87] },
    { say: "Only one way averages 1. Both dice have to show it.", at: "l", set: {}, frame: [-40, -200, 180, 240], tall: [-44, -262, 190, 340], tallRoom: [0, 0.08, 1, 0.88] },
    { say: "But six ways average 3.5. When one die is high the other is low, and they cancel.", at: "tr", set: { row: 1 }, frame: [60, -130, 360, 190], tall: [136, -206, 208, 290], tallRoom: [0, 0.16, 1, 0.97] },
    { say: "Throw for real. Each bead is the average of one throw of two dice, and the gold bead is the throw in the tray.", at: "r", set: { case: 1, tray: 1 }, frame: [-40, -390, 560, 515], tall: [-16, -470, 512, 670], tallRoom: [0, 0.08, 1, 0.86] },
    { say: "Put twelve dice in every throw. Highs and lows now cancel nearly every time, and the beads crowd into a bell.", at: "l", set: { case: 1, tray: 1, k: 4, wire: 1 }, frame: [50, -350, 380, 480], tall: [54, -390, 372, 590], tallRoom: [0, 0.08, 1, 0.86] },
    { say: "Try strange dice that have only 1s, 2s and 6s. Thrown one at a time, they build three towers and leave the middle empty.", at: "r", set: { case: 1, tray: 1, k: 0, odd: 1 }, frame: [-40, -500, 560, 630], tall: [-16, -490, 512, 690], tallRoom: [0, 0.08, 1, 0.86] },
    { say: "Even strange dice make a bell, once you average twelve of them.", size: "l", at: "l", set: { case: 1, tray: 1, k: 4, odd: 1, wire: 1 }, frame: [30, -350, 380, 480], tall: [54, -390, 372, 590], tallRoom: [0, 0.08, 1, 0.8] },
    { say: "A far-off average needs nearly every die to agree. The middle only needs highs to cancel lows, and that happens in far more ways.", at: "l", room: [0.37, 0, 1.02, 1], set: { case: 1, tray: 1, k: 4, odd: 1, wire: 1 }, frame: [-44, -152, 280, 272], tall: [-20, -215, 250, 410], tallRoom: [0, 0.08, 1, 0.86] },
  ],
  play: { say: "Drag to choose how many dice go into each average, then throw. Throw four strange dice a few times and count the beads on the 6. Then try twelve.", at: "r", set: { case: 1, tray: 1, k: 1, odd: 0, wire: 1 }, frame: [-40, -500, 560, 630], tall: [-16, -490, 512, 690], tallRoom: [0, 0.08, 1, 0.79] },
  buttons: [{ name: "fair", label: "Throw fair dice", from: 10, lasts: 3.4, set: { odd: 0 } }, { name: "bad", label: "Throw strange dice", from: 10, lasts: 3.4, set: { odd: 1 } }],
  handles: [{ key: "k", min: 0, max: 4, step: 1, keeps: true, label: "Dice in each average: 1, 2, 4, 8 or 12", from: 10, value: (s, env) => { const n = MANY[Math.round(s.k)], fair = s.odd < 0.5 ? 0 : 1, at = pile(n, fair, throwOf(env).seed ?? SEED[fair]).map(([b]) => 1 + b / 4); return `${n} ${fair ? "strange" : "fair"} ${n > 1 ? "dice" : "die"} in each average, and the beads lie from ${Math.min(...at)} to ${Math.max(...at)}`; }, at: (s, env) => { const R = rack(env.tall), [x, y] = place(R, count(s.k) - 1); return [x + R.gap / 2, y]; }, drag: (p, s, env) => { const R = rack(env.tall), far = (n) => { const [x, y] = place(R, n - 1); return Math.hypot(p[0] - x - R.gap / 2, p[1] - y); }; return { k: MANY.reduce((b, m, i) => (far(m) < far(MANY[b]) ? i : b), 0) }; } }],
  thumb: 0, strip: [2, 4, 6, 8],
  draw(g, s, env) {
    const { look, tall } = env;
    shelf(g, look);
    if (s.one > 0) for (let v = 1; v <= 6; v++) die(g, look, [X(v), -(1 - easeOutDrop(part(s.one, v * 0.06, 0.5 + v * 0.06))) * 800], tall ? 78 : 58, v, { color: look.red, depth: true });
    if (s.pairs > 0 && s.case < 0.4) g.with({ alpha: 1 - phase(s.case, 0.05, 0.38) }, () => pyramid(g, look, s, tall));
    if (s.case > 0) cabinet(g, look, s, env);
    front(g, look, 1 - phase(s.row, 0, 0.4) * (1 - phase(s.case, 0, 0.4)));
  },
  notes: {
    answer: "An average lands far from the middle only if nearly all its parts are high, or nearly all low, and there are few ways for that. It lands near the middle whenever highs and lows cancel, and there are a great many ways to do that. Count the ways and they draw a bell. This is the central limit theorem. It can fail when one part outweighs all the rest.",
    meet: [["Height", "Your height adds up small pushes from thousands of genes and years of meals. That is why the heights of grown women, or of grown men, make a bell."], ["Polls", "A poll is an average of many answers. Draw the people one by one at random, run the poll again and again, and the results pile into a bell around the truth."], ["Careful measuring", "Weigh something many times and tiny slips add up differently each time. Average the readings and most of the slips cancel."]],
    number: ["2 billion", "The ways twelve dice can land. Only one of them averages 1. More than 144 million average exactly 3.5."],
    wrong: ["Collect enough numbers and they turn into a bell.", "A bell comes from adding up or averaging many separate parts. Throw one die ten thousand times, and every face still comes up about as often as the next. The bell needs several dice in each average."],
    about: { name: "Central limit theorem", wiki: "https://en.wikipedia.org/wiki/Central_limit_theorem" }, see: ["statistics/normal-distribution", "mathematics/galton-board", "statistics/margin-of-error"],
  },
};
const easeOutDrop = (t) => { t = clamp(t); return t < 0.72 ? easeIn(t / 0.72) ** 0.7 : 1 - 0.035 * Math.sin(((t - 0.72) / 0.28) * Math.PI); };

/** A die standing at the page point under its middle. o: { color, pip, depth: show its top, alpha } */
const SPOTS = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
function die(g, look, [x, y], z, value, o = {}) {
  const { color = look.red, pip = look.cream, depth = false } = o, h = z / 2, r = z * 0.17, q = z / g.px, l = x - h, t = y - z;
  if (depth) g.rect(l + z * 0.02, t - z * 0.3, z * 0.96, z * 0.6, { r: r * 0.9, fill: shade(color, 0.4), stroke: look.edge, width: 1.1 });
  g.rect(l, t, z, z, { r, fill: g.linear([l, t], [l + z * 0.35, y], [[0, shade(color, 0.12)], [0.55, color], [1, shade(color, -0.2)]]) });
  if (q > 22) g.rect(l + z * 0.045, t + z * 0.045, z * 0.91, z * 0.91, { r: r * 0.8, stroke: shade(color, 0.42), thick: z * 0.025, alpha: 0.55 });
  g.rect(l, t, z, z, { r, stroke: look.edge, width: clamp(q / 30, 0.7, 1.4) });
  for (const [a, b] of SPOTS[value]) { const c = [x + a * z * 0.255, y - h + b * z * 0.255]; if (q > 26) g.circle(c, z * 0.1, { fill: shade(pip, -0.38) }).circle([c[0] + z * 0.008, c[1] + z * 0.014], z * 0.086, { fill: pip }); else g.circle(c, z * 0.1, { fill: pip }); }
  return g;
}

/** All 36 ways two dice can land, one pair to a slat, stacked by average. When row is 1 the six middle pairs stand side by side, or three and three on a phone. */
function pyramid(g, look, s, tall) {
  for (let k = 0; k < 6; k++) for (let c = 0; c < 11; c++) {
    const n = 6 - Math.abs(c - 5); if (k >= n) continue; const a = Math.max(1, c - 4) + k, b = c + 2 - a, mid = c === 5, away = mid ? 0 : phase(s.row, 0, 0.45); if (away >= 1) continue;
    const u = easeOutDrop(part(s.pairs, 0.05 + k * 0.1 + Math.abs(c - 5) * 0.012, 0.4 + k * 0.1 + Math.abs(c - 5) * 0.012)), out = mid ? smooth(part(s.row, 0.2 + k * 0.05, 0.7 + k * 0.05)) : 0;
    const p = P([c * 48, -k * PAIR], tall ? [W / 2 + ((k % 3) - 1) * 60, -Math.floor(k / 3) * PAIR] : [W / 2 + (k - 2.5) * 56, 0], out), y = p[1] - (1 - u) * 760 - Math.sin(Math.PI * out) * 16; if (u <= 0) continue;
    g.with({ alpha: 1 - away }, () => {
      g.rect(p[0] - 22, y - SLAT, 44, SLAT, { r: 1, fill: g.linear([0, y - SLAT], [0, y], [[0, shade(look.wood, 0.25)], [1, shade(look.wood, -0.25)]]), stroke: look.edge, width: 0.9 });
      die(g, look, [p[0], y - SLAT], DIE, b, { color: look.cream, pip: look.edge }); die(g, look, [p[0], y - SLAT - DIE], DIE, a, { color: look.red, depth: true });
    });
  }
}

function shelf(g, look) {
  const x0 = -34, w = W + 68; g.shadow([W / 2 + 10, 62], w * 0.55, 20, 0.5);
  for (const x of [22, W - 22]) g.poly([[x - 26, 40], [x + 26, 40], [x + 34, 58], [x - 34, 58]], { fill: g.linear([x - 34, 0], [x + 34, 0], [[0, shade(look.iron, 0.25)], [0.4, look.iron], [1, shade(look.iron, -0.4)]]), stroke: look.edge, width: 1.2 });
  g.poly([[x0 + 7, -13], [x0 + w - 7, -13], [x0 + w, 0], [x0, 0]], { fill: shade(look.wood, 0.42), stroke: look.edge, width: 1.2 });
}
/** The front of the shelf goes on last, so everything stands behind its edge. Its marks fade while the six middle pairs stand side by side. */
function front(g, look, marks) {
  const x0 = -34, w = W + 68;
  g.rect(x0, 0, w, 40, { fill: g.linear([0, 0], [0, 40], [[0, shade(look.wood, 0.14)], [0.4, look.wood], [1, shade(look.wood, -0.25)]]), stroke: look.edge, width: 1.2 });
  g.line([10, 25, 33].map((y, j) => range(61, (i) => [x0 + 4 + (i / 60) * (w - 8), y + Math.sin(i * 0.4 + j * 2.1) * 1])), { stroke: shade(look.wood, -0.36), width: 0.8, alpha: 0.4 });
  if (marks > 0) g.with({ alpha: marks }, () => { g.line(range(11, (i) => [[i * 48, 0.6], [i * 48, i % 2 ? 5 : 8]]), { stroke: look.edge, width: 1.2, alpha: 0.85 }); for (let v = 1; v <= 6; v++) g.type(String(v), [X(v), 23], 21, { fill: look.edge, weight: 600 }); });
}

function cabinet(g, look, s, env) {
  const { press, seed } = throwOf(env), thrown = press < 1e6, n = count(s.k), show = phase(s.case, 0.15, 0.5);
  g.with({ alpha: show, at: [0, (1 - show) * -60] }, () => bins(g, look, CASE));
  const fair = s.odd < 0.5 ? 0 : 1, wire = s.wire * phase(s.k, 1.2, 2); if (wire > 0) { const m = lerp(mean(0), mean(1), s.odd), d = lerp(dev(0), dev(1), s.odd) / Math.sqrt(n); bell(g, look, CASE, { mid: (m - 1) * 4 + 0.5, wide: d * 4, top: (THROWS * 2 * R * 0.25) / (d * Math.sqrt(2 * Math.PI)), alpha: wire }); }
  const lay = (odd) => { const i = Math.min(3, Math.floor(s.k)), u = s.k - i, sd = thrown ? seed : SEED[odd], a = pile(MANY[i], odd, sd), b = u > 0 ? pile(MANY[i + 1], odd, sd) : a; return (j) => { const e = u > 0 ? smooth(part(u, 0.3 * hash(j, 5), 0.7 + 0.3 * hash(j, 5))) : 0; return P(inBin(CASE, ...a[j]), inBin(CASE, ...b[j]), e); }; };
  const A = s.odd < 1 ? lay(0) : null, B = s.odd > 0 ? lay(1) : null, color = mix(look.red, look.blue, phase(s.odd, 0.3, 0.7)), here = [];
  for (let j = 0; j < THROWS; j++) {
    const to = A && B ? P(A(j), B(j), smooth(part(s.odd, 0.3 * hash(j, 6), 0.7 + 0.3 * hash(j, 6)))) : (A ?? B)(j), u = thrown ? part(press, 0.15 + j * 0.032, 0.5 + j * 0.032) : part(s.case, 0.3 + j * 0.005, 0.56 + j * 0.005); if (u <= 0) continue;
    here.push([to[0], lerp(-CASE.high - 30, to[1], easeIn(u) ** 0.66)]);
  }
  const last = here.length === THROWS ? here.pop() : null;
  if (here.length) beads(g, look, new Map([[color, here]]), R, { shadow: 0.7 }); if (last) dot(g, look, last, { color: look.ochre });
  if (s.tray > 0) tray(g, look, s, n, thrown ? Math.min(THROWS - 1, Math.floor(press / 0.16) * 5) : THROWS - 1, fair, thrown ? seed : SEED[fair], color, rack(env.tall));
}

/** Twelve places for dice. The ones in use show the throw that the gold bead stands for. */
function tray(g, look, s, n, i, odd, seed, color, R) {
  const [x1, y1] = place(R, 0), e = R.die / 2 + 11, x0 = x1 - e - 2, w = (R.row - 1) * R.gap + 2 * e + 4, y = y1 - e, h = 2 * e + (12 / R.row - 1) * R.gap;
  g.with({ alpha: phase(s.tray, 0.2, 0.7) }, () => {
    g.shadow([W / 2 + 8, y + h + 6], w * 0.54, 16, 0.45).rect(x0, y + 2, w, h + 5, { r: 8, fill: shade(look.wood, -0.3), stroke: look.edge, width: 1.2 }).rect(x0, y, w, h, { r: 8, fill: g.linear([0, y], [0, y + h], [[0, shade(look.wood, 0.3)], [1, look.wood]]), stroke: look.edge, width: 1.2 }).rect(x0 + 7, y + 7, w - 14, h - 14, { r: 5, fill: look.cream, stroke: look.edge, width: 1 }).rect(x0 + 7.5, y + 7.5, w - 15, 5, { r: 3, fill: look.shadow, alpha: 0.18 });
    for (let j = 0; j < 12; j++) { const a = clamp(n - j), [x, m] = place(R, j), q = R.die / 2 - 3; if (a < 1) g.rect(x - q, m - q, 2 * q, 2 * q, { r: 5, stroke: look.edge, width: 1.1, dash: [3, 4], alpha: 0.4 * (1 - a) }); if (a > 0) g.with({ alpha: a }, () => die(g, look, [x, m + R.die / 2 - (1 - a) * 14], R.die, face(i, j, odd, seed), { color })); }
  });
}
