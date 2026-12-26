import { TAU, clamp, hash, lerp, mod, phase, polar, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { SIZE, qr } from "./_qr-code.mjs";
import { round, thread } from "./parts.mjs";

// The code is real: point a phone at it, stain and all. One small square is 10 units wide and the middle of the code is at [0, 0].
const Q = qr("https://primitiv.es"), U = 10, HALF = SIZE / 2, sq = (x, y) => [(x - HALF) * U, (y - HALF) * U], EDGE = 186, SPARES = Q.groups.filter((G) => G.spare).length;
const EYES = [[3.5, 3.5], [SIZE - 3.5, 3.5], [3.5, SIZE - 3.5]], H = 44, LONG = 15, THICK = 5;
// ---- coffee: a puddle with an uneven edge. Reading a square means looking at its middle, and coffee looks dark.
const edgeOf = (a) => 1 + 0.05 * Math.sin(3 * a + 1) + 0.035 * Math.sin(5 * a + 2.2) + 0.018 * Math.sin(9 * a);
const puddle = (c, r) => range(72, (i) => polar(r * edgeOf((i / 72) * TAU), (i / 72) * TAU, c));
const under = (s, x, y) => { const [X, Y] = sq(x + 0.5, y + 0.5), dx = X - s.x, dy = Y - s.y; return s.r > 0.5 && Math.hypot(dx, dy) < s.r * edgeOf(Math.atan2(dy, dx)); };
/** What a phone makes of the stained code: which groups read wrong, and whether the spares and the corners still suffice. */
function read(s) {
  const lost = Q.groups.map((G) => G.cells.some(([x, y]) => !Q.cells[y][x].dark && under(s, x, y))), wrong = [0, 0]; lost.forEach((v, i) => { if (v) wrong[Q.groups[i].block]++; });
  const eyes = EYES.every(([ex, ey]) => ![[-2, 0], [2, 0], [0, -2], [0, 2]].some(([a, b]) => under(s, ex - 0.5 + a, ey - 0.5 + b)));
  const form = Q.formats.some((F) => F.filter(([x, y]) => !Q.cells[y][x].dark && under(s, x, y)).length <= 3);
  return { lost, n: wrong[0] + wrong[1], eyes, ok: eyes && form && wrong[0] <= 11 && wrong[1] <= 11 };
}
// the outline of each group, as squares and as the edges that nothing of its own touches
const SHAPES = Q.groups.map((G) => { const has = new Set(G.cells.map(([x, y]) => `${x},${y}`)), rims = []; for (const [x, y] of G.cells) for (const [dx, dy, a, b] of [[1, 0, [1, 0], [1, 1]], [-1, 0, [0, 1], [0, 0]], [0, 1, [1, 1], [0, 1]], [0, -1, [0, 0], [1, 0]]]) if (!has.has(`${x + dx},${y + dy}`)) rims.push({ n: [dx, -dy, 0], a: sq(x + a[0], y + a[1]), b: sq(x + b[0], y + b[1]) });
  const rows = [...new Set(G.cells.filter(([x, y]) => has.has(`${x + 1},${y}`)).map(([x, y]) => `${y},${x}`))].map((v) => v.split(",").map(Number)).sort((a, b) => a[0] - b[0]); let best = [], run = []; for (const q of rows) { run = run.length && q[0] === run.at(-1)[0] + 1 && q[1] === run.at(-1)[1] ? [...run, q] : [q]; if (run.length > best.length) best = run; } // the number goes in the longest piece two squares wide
  const mid = G.cells.reduce((a, [x, y]) => [a[0] + x + 0.5, a[1] + y + 0.5], [0, 0]).map((v) => v / G.cells.length), x0 = best[0]?.[1] ?? 0;
  return { rims, mid: sq(...mid), num: best.length ? sq(x0 + 1, (best[0][0] + best.at(-1)[0] + 1) / 2) : sq(...mid) }; });
const box = (x, y, e = 0.12) => { const [a, b] = sq(x, y); return [[a - e, b - e], [a + U + e, b - e], [a + U + e, b + U + e], [a - e, b + U + e]]; };
const TICKETS = [[380, 84, -4, "7", 0], [572, 95, 3, "5", 0.16], [764, 86, -2, "12", 0.32]], COLUMN = [[462, -108, -4, "7", 0], [466, 88, 3, "5", 0.16], [460, 284, -2, "12", 0.32]], // side by side, or one below the other on a phone
  LEVEL = { lean: 0.55, turn: 18.7, sum: 1 };

export default {
  ask: "Why does a QR code still work with a hole in it?",
  live: true, still: 3.1,
  opening: { turn: 0, lean: 0, quiet: 0, scan: 0, snake: 0, num: 0, x: 24, y: 26, r: 0, mend: 0, see: 0, drop: 0, away: 0, sum: 0 },
  frame: [-430, -262, 690, 470], tall: [-218, -300, 430, 560],
  title: { set: {}, frame: [-486, -238, 704, 462], tall: [-208, -206, 416, 640], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "Hold the phone any way you like. It looks for three big squares, and the corner with none shows which way the code is turned.", at: "l", set: { turn: 152, quiet: 1 }, frame: [-262, -262, 524, 524], tall: [-225, -290, 450, 580] },
    { say: "Any line through the middle of a big square crosses dark and light the same way: 1, 1, 3, 1, 1. Ordinary print almost never does that.", at: "l", set: { quiet: 1, scan: 1 }, frame: [-196, -196, 172, 150], tall: [-184, -204, 142, 190] },
    { say: "Then the phone reads the small squares in groups of eight, up and down in a zigzag from one corner. Every group is a number.", at: "r", set: { lean: 1, snake: 1 }, frame: [-226, -232, 508, 450], tall: [-222, -290, 444, 560] },
    { say: `Only 26 of the 70 numbers are the message, in amber here: the address and a little filler. The other ${SPARES} are spares, worked out from those 26.`, at: "r", set: { lean: 1, num: 1 }, frame: [-100, -150, 385, 340], tall: [-150, -190, 300, 390] },
    { say: "A spare is a sum. Print 7 and 5, and print their sum too.", at: "bl", set: { ...LEVEL }, frame: [254, -64, 636, 290], tall: [334, -206, 224, 590] },
    { say: "Only one number\nfits the gap.", size: "l", at: "tl", room: [0.1, 0.14, 1, 1], tallRoom: [0, 0.2, 1, 1], set: { ...LEVEL, drop: 1 }, frame: [330, -56, 520, 276], tall: [334, -206, 224, 590] },
    { say: "Coffee drowns 17 groups. Every spare is a different sum of amber numbers, so together they leave one answer for each gap.", at: "r", set: { lean: 1, num: 1, r: 57, mend: 1, away: 1 }, frame: [-150, -160, 435, 330], tall: [-160, -200, 320, 400] },
    { say: "It takes two spares to mend a group: one finds it, one fixes it. With 44 spares the phone can lose up to 22 groups, almost a third of the code, if the damage falls evenly.", at: "r", set: { x: 14, y: 14, r: 67, see: 1, away: 1 }, frame: [-240, -212, 450, 490], tall: [-205, -225, 410, 520] },
  ],
  play: { say: "Push the coffee around and make it bigger. Find the most the code can lose, then try a corner square.", at: "r", set: { x: 52, y: 20, r: 56 } },
  handles: [
    { keys: ["x", "y"], ranges: [[-150, 150], [-150, 150]], label: ["Coffee, from left to right", "Coffee, up and down"], from: 9, at: (s) => [s.x, s.y], drag: (p) => ({ x: p[0], y: p[1] }), value: (s) => { const R = read(s); return `${R.n} of 70 groups lost. ${R.ok ? "The phone still reads primitiv.es" : R.eyes ? "Too many are gone, and the phone reads nothing" : "A corner square is gone, and the phone finds no code"}`; } },
    { key: "r", min: 14, max: 105, label: "Size of the coffee stain", from: 9, at: (s) => polar(s.r * edgeOf(-0.75), -0.75, [s.x, s.y]), drag: (p, s) => Math.hypot(p[0] - s.x, p[1] - s.y) / edgeOf(-0.75), value: (s) => `${read(s).n} of 70 groups lost` },
  ],
  draw(g, s, env) {
    const { look: K, t, view } = env, w = space(g, { yaw: s.turn - 34 * s.lean, pitch: 90 - 38 * s.lean, at: [0, 0] }), paper = mix(K.shell, K.ink, 0.45), print = mix(K.edge, K.graphite, 0.35), coffee = mix(K.edge, K.copper, 0.27);
    /** Ordinary drawing on a level sheet, z above the table: x to the right, y toward the reader. */
    const on = (z, f) => { const o = w.p([0, 0, z]), a = w.p([1, 0, z]), b = w.p([0, -1, z]), m = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]], px = g.px; g.ctx.save(); g.ctx.transform(...m, ...o); g.px = px / Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); f(); g.ctx.restore(); g.px = px; };
    const slab = (rims, z, h, color) => { for (const { n, a, b } of rims) if (w.faces(n)) g.poly([w.p([a[0], -a[1], z]), w.p([b[0], -b[1], z]), w.p([b[0], -b[1], z - h]), w.p([a[0], -a[1], z - h])], { fill: w.tone(n, color), stroke: w.tone(n, color), width: 0.4 }); };
    const sheet = (pts, z, h, color) => { const rims = pts.map((a, i) => { const b = pts[(i + 1) % pts.length]; return { a, b, n: [b[1] - a[1], b[0] - a[0], 0].map((v) => v * 1) }; }); slab(rims, z, h, color); };
    // a flat pool: thin enough in the middle to let a little of the print through, dark where it has crept to its edge, with the lamp in it
    const spill = (c, r, z, thin = 1) => { if (r < 0.5) return; const big = Math.min(1, r / 50), sickle = (a, b, k, thick) => [...range(21, (i) => polar(r * k * edgeOf(lerp(a, b, i / 20)), lerp(a, b, i / 20), c)), ...range(21, (i) => { const q = lerp(b, a, i / 20); return polar((r * k - thick * big * Math.sin((Math.PI * i) / 20)) * edgeOf(q), q, c); })];
      on(z, () => { g.with({ blend: "multiply" }, () => g.poly(puddle([c[0] + 2.4 * big, c[1] + 3 * big], r), { fill: K.shadow, alpha: 0.35 })); g.poly(puddle(c, r), { fill: g.radial(c, r * 1.05, [[0, alpha(mix(coffee, K.copper, 0.2), 1 - 0.07 * thin)], [0.6, alpha(mix(coffee, K.copper, 0.08), 1 - 0.05 * thin)], [0.86, shade(coffee, -0.22)], [0.95, shade(coffee, -0.5)], [1, shade(coffee, -0.3)]]), stroke: shade(coffee, -0.6), width: 1.2 });
      g.poly(sickle(-2.85, -1.75, 0.87, 9), { fill: K.ink, alpha: 0.42 }).poly(sickle(-1.6, -1.38, 0.86, 5), { fill: K.ink, alpha: 0.34 }).poly(sickle(0.25, 1.35, 0.9, 6), { fill: K.copper, alpha: 0.3 }); }); };
    // ---- the table under a lamp, and the cup
    g.flood(K.ground); g.glow(w.p([-60, 60, 0]), 520, mix(K.ground, K.shell, 0.4), 0.5);
    this.cup(g, w, K, coffee, s, env.tall);
    // ---- the printed card
    on(0, () => { g.with({ blend: "multiply" }, () => { for (const [d, k] of [[20, 0.22], [12, 0.25], [6, 0.35]]) g.poly(round(-EDGE + d * 0.7, -EDGE + d, EDGE + d * 0.7, EDGE + d, 16), { fill: K.shadow, alpha: k }); }); });
    const card = round(-EDGE, -EDGE, EDGE, EDGE, 14); sheet(card, 0, 5, shade(paper, -0.25));
    const R = read(s), flip = Q.groups.map((_, i) => clamp(s.num * 1.9 - 0.9 * (i / 70))), head = mod(t * 9 + 6, 70 + LONG + 6);
    const lift = Q.groups.map((_, i) => { const u = (head - i) / LONG, wave = u > 0 && u < 1 ? smooth(clamp(u * 3.4)) * smooth(clamp((1 - u) * 3)) : 0; if (s.snake > 0) flip[i] = Math.max(flip[i], s.snake * smooth(clamp(u * 3.4 - 0.2)) * smooth(clamp((1 - u) * 3 - 0.2))); return H * s.snake * wave + 24 * Math.sin(Math.PI * clamp(s.num * 1.9 - 0.9 * (i / 70))) + 5 * smooth(s.num) + (R.lost[i] ? 46 * phase(s.mend * 1.7, 0.5 + 0.5 * hash(i, 3), 1.1 + 0.6 * hash(i, 3)) : 0); });
    const shade2 = (list) => list.flatMap((i) => Q.groups[i].cells.map(([x, y]) => box(x, y).map(([a, b]) => [a + lift[i] * 0.4, b + lift[i] * 0.5])));
    on(0, () => {
      g.poly(card, { fill: g.linear([-EDGE, -EDGE], [EDGE, EDGE], [[0, mix(paper, K.ink, 0.5)], [1, shade(paper, -0.06)]]), stroke: K.edge, width: 1 });
      const flat = [], big = [], hurt = []; Q.cells.forEach((row, y) => row.forEach((c, x) => { if (c.group >= 0 && lift[c.group] > 0.01) return; if (c.group >= 0 && R.lost[c.group] && s.see > 0) hurt.push(box(x, y)); if (c.dark) (c.role === "corner" ? big : flat).push(box(x, y)); }));
      g.poly(hurt, { fill: K.coral, alpha: 0.3 * s.see }).poly(flat, { fill: mix(print, paper, 0.8 * s.quiet) }).poly(big, { fill: print });
      const up = lift.map((z, i) => (z > 0.01 ? i : -1)).filter((i) => i >= 0); g.poly(up.flatMap((i) => Q.groups[i].cells.map(([x, y]) => box(x, y, 0.4))), { fill: shade(paper, -0.12), alpha: 0.9 });
      g.with({ blend: "multiply" }, () => g.poly(shade2(up), { fill: K.shadow, alpha: 0.3 }));
      if (s.snake > 0.01) { const way = [...SHAPES.filter((_, i) => i <= head).map((q) => q.mid)]; if (way.length > 1) g.line(way, { stroke: K.coral, thick: 2.6, alpha: s.snake, join: "round", cap: "round" }); }
    });
    // ---- groups that lie low, then the coffee, then the groups that stand above it
    const order = range(70, (i) => i).filter((i) => lift[i] > 0.01).sort((a, b) => w.depth([SHAPES[a].mid[0], -SHAPES[a].mid[1], 0]) - w.depth([SHAPES[b].mid[0], -SHAPES[b].mid[1], 0])), tile = (i) => {
      const G = Q.groups[i], S = SHAPES[i], f = flip[i], c = Math.abs(Math.cos(Math.PI * f)), face = f > 0.5, tint = mix(mix(paper, K.ink, 0.6), G.spare ? mix(K.board, K.charge, 0.16) : K.voice, clamp(s.num * 5)), dark = clamp(s.num * 5) > 0.5 && G.spare, base = face ? (R.lost[i] && s.r > 0.5 ? mix(tint, K.ink, 0.36 * s.mend) : tint) : paper, z = lift[i], X = (x) => S.mid[0] + (x - S.mid[0]) * c;
      slab(S.rims.map((q) => ({ n: q.n, a: [X(q.a[0]), q.a[1]], b: [X(q.b[0]), q.b[1]] })), z, Math.min(THICK, z), shade(base, -0.12));
      on(z, () => { const q = (cells) => cells.map(([x, y]) => box(x, y).map(([a, b]) => [X(a), b])); g.poly(q(G.cells), { fill: base });
        if (!face) g.poly(q(G.cells.filter(([x, y]) => Q.cells[y][x].dark)), { fill: print });
        g.line(S.rims.map((e) => [[X(e.a[0]), e.a[1]], [X(e.b[0]), e.b[1]]]), { stroke: K.edge, width: 0.8, alpha: 0.75, cap: "round" });
        if (face) g.with({ at: [X(S.num[0]), S.num[1]], scale: [c, 1] }, () => g.type(String(G.value), [0, 0], 11, { fill: dark ? K.shell : K.edge, base: "middle", weight: 600 })); });
    };
    const sunk = 6 * smooth(s.num); for (const i of order) if (!(s.r > 0.5 && R.lost[i] && lift[i] > sunk + 0.5)) tile(i);
    spill([s.x, s.y], s.r, sunk + 0.2);
    if (s.r > 0.5 && s.mend > 0) on(sunk + 0.2, () => g.with({ blend: "multiply", clip: puddle([s.x, s.y], s.r) }, () => g.poly(shade2(order.filter((i) => R.lost[i] && lift[i] > sunk + 0.5)), { fill: K.shadow, alpha: 0.6 })));
    for (const i of order) if (s.r > 0.5 && R.lost[i] && lift[i] > sunk + 0.5) tile(i);
    if (s.scan > 0) on(0.3, () => this.scanLine(g, s, K, t, print, paper));
    if (s.sum > 0) this.sums(g, s, K, { on, sheet, spill, paper, print, w, tall: env.tall });
    // ---- what a phone shows: amber corners when it has the code, and the address
    if (s.see > 0) {
      const k = R.ok ? 1 : 0, e = lerp(300, R.ok ? 199 : 207, smooth(s.see)), L = 40, c = R.ok ? K.voice : K.soft;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) thread(g, K, [[a * e, b * (e - L)], [a * e, b * e], [a * (e - L), b * e]], { thick: 4.5, k: s.see * (R.ok ? 1 : 0.6), glow: R.ok ? 1.5 : 0, color: c });
      g.with({ alpha: s.see, at: [0, 60 * (1 - s.see)] }, () => { g.rect(-86, 212, 172, 40, { r: 20, fill: k ? K.voice : K.graphite, stroke: K.edge, width: 1 }).type(k ? "primitiv.es" : R.eyes ? "no answer" : "no code found", [0, 232.5], 20, { fill: k ? K.edge : K.soft, base: "middle", weight: 600 }); g.label(`${R.n} of 70 groups lost`, [0, 268], { size: 15, color: K.soft }); });
    }
  },
  /** A line through the middle of a corner square, and the bar that it crosses laid out straight. The squares lie inside each other, so every line gives the same beat. */
  scanLine(g, s, K, t, print, paper) {
    const c = sq(3.5, 3.5), a = 0.32 + 0.5 * Math.sin(t * 0.5), u = polar(1, a), m = Math.max(Math.abs(u[0]), Math.abs(u[1])), at = (d) => [c[0] + (u[0] * d) / m, c[1] + (u[1] * d) / m], k = s.scan, marks = [-35, -25, -15, 15, 25, 35];
    g.line([at(-44 * k), at(44 * k)], { stroke: K.coral, thick: 1.7, cap: "round" }); for (const d of marks) g.circle(at(d), 1.7 * k, { fill: K.coral, stroke: K.edge, width: 0.8 });
    const wide = 1 / m, y = -169, X = (d) => c[0] + d * wide; g.with({ alpha: k }, () => { marks.slice(0, 5).forEach((d, i) => { g.rect(X(d), y, X(marks[i + 1]) - X(d), 8, { fill: i % 2 ? paper : print, stroke: K.edge, width: 1 }); g.type(String([1, 1, 3, 1, 1][i]), [(X(d) + X(marks[i + 1])) / 2, y - 3.4], 7.5, { fill: print, weight: 600 }); }); });
  },
  /** Three tickets on the table: two numbers and their sum. Coffee falls on the middle one. */
  sums(g, s, K, { on, sheet, spill, paper, print, w, tall }) {
    const list = tall ? COLUMN : TICKETS; let c = null; // where the middle ticket is now: the coffee goes wherever it goes
    for (const [x0, y, rot0, text, wait] of list) {
      const k = clamp((s.sum - wait) / (1 - 0.32)), x = x0 + 760 * (1 - k) ** 2, rot = rot0 + 24 * (1 - k); if (k <= 0) continue;
      if (text === "5") c = [x + 2, y + 1];
      const a = (rot * Math.PI) / 180, P = round(-72, -88, 72, 88, 8, 5).map(([X, Y]) => [x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a)]);
      on(0, () => g.with({ blend: "multiply" }, () => { for (const [d, k] of [[13, 0.25], [7, 0.4]]) g.poly(P.map(([X, Y]) => [X + d * 0.7, Y + d]), { fill: K.shadow, alpha: k }); }));
      sheet(P, 6, 6, shade(paper, -0.25)); on(6, () => { g.poly(P, { fill: paper, stroke: K.edge, width: 1.1 }); g.type(text, [x, y + 3], 122, { fill: print, rot: a, base: "middle", weight: 600 }); });
    }
    if (s.sum > 0.8) on(0, () => { g.ctx.globalAlpha *= clamp((s.sum - 0.8) * 5); const [p, q] = tall ? [[366, 90], [364, 286]] : [[476, 90], [668, 90]]; g.type("+", p, 60, { fill: K.shell, base: "middle" }).type("=", q, 60, { fill: K.shell, base: "middle" }); });
    const d = s.drop; if (d > 0 && c) { spill(c, (tall ? 90 : 84) * smooth(clamp((d - 0.35) / 0.65)), 6.4, 0); if (d < 0.4) { const p = w.p([c[0], -c[1], 6 + 420 * (1 - d / 0.4) ** 1]); g.with({ alpha: clamp(d * 20) * clamp((s.sum - 0.6) * 4) }, () => g.circle(p, 13, { fill: mix(K.edge, K.copper, 0.35), stroke: K.edge, width: 1 })); } }
  },
  cup(g, w, K, coffee, s, tall) {
    const at = tall ? [-54, -352 - 300 * s.away, 0] : [-356 - 260 * s.away, -122, 0]; if (s.away > 0.99) return;
    w.paint([at[0], at[1], -1], () => { const p = w.p(at); g.with({ blend: "multiply" }, () => g.circle([p[0] + 18, p[1] + 24], 122, { fill: K.shadow, alpha: 0.4 })); }, { layer: -1 });
    w.lathe({ at, profile: [[0, 0], [60, 0], [108, 12], [112, 15], [106, 15], [58, 4], [0, 4]], color: K.shell });
    w.tube({ points: range(13, (i) => { const a = 1.45 - (i / 12) * 2.9, d = 60 + 36 * Math.cos(a); return [at[0] + d * 0.8, at[1] + d * 0.6, 36 + 20 * Math.sin(a)]; }), r: 6.5, color: K.shell, layer: 1 });
    w.cylinder({ at: [at[0], at[1], 4], r: 64, h: 60, color: K.shell, layer: 1 }); w.cylinder({ at: [at[0], at[1], 63], r: 57, h: 1.2, color: coffee, layer: 2 });
    w.done();
  },
  notes: {
    answer: "Only part of the pattern is the message. The rest is spare numbers worked out from it. When dirt or a tear hides some squares, the numbers that are left allow only one answer for the missing ones, and the phone fills them in. The strongest QR codes survive losing up to three groups in ten.",
    meet: [["Codes with a logo in the middle", "The logo covers real squares. The code works because its spare numbers mend the hole, which leaves fewer of them for real dirt."], ["Car parts", "Masahiro Hara and his team at Denso Wave made the code in 1994, to keep track of parts in car factories."], ["CDs", "Scratches are mended the same way. A disc carries spare numbers too, and the player works out what the scratch hid."], ["Larger codes", "The smallest is 21 squares wide and every size adds 4. This one is 29 squares wide and holds the address of this site."]],
    number: ["30%", "How much of a code can be lost at its strongest setting. At the weakest setting it is about 7 percent, and the pattern needs fewer squares."],
    wrong: ["Every little square is part of the message.", "In the code on this page about a quarter are. The rest are spares, or help the phone find the code and line it up."],
    about: { name: "QR code", wiki: "https://en.wikipedia.org/wiki/QR_code" }, see: ["computing/parity-bit", "devices/digital-sound", "mathematics/prime-numbers"],
  },
};
