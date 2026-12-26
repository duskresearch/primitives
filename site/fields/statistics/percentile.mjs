// A hundred girls in one folded line, shortest first. Count how many are shorter than the one in red: that is her percentile. Change the crowd and the count changes.
import { clamp, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { person, pin } from "./parts.mjs";

// ---- Heights in centimeters, from the growth charts that doctors in the United States use (CDC, 2000, girls of 120.5 and 144.5 months).
// Each age has three numbers: a bend, the middle height, and how widely the heights spread.
const TEN = [0.2733, 137.99, 0.048612], TWELVE = [1.28853, 151.19, 0.048772], HER = 142;
const cmAt = (z, [L, M, S]) => M * (1 + L * S * z) ** (1 / L), zAt = (h, [L, M, S]) => ((h / M) ** L - 1) / (L * S);
const share = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = 0.3989422804 * Math.exp((-z * z) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; };
const zOf = (p) => { let a = -5, b = 5; for (let i = 0; i < 44; i++) { const c = (a + b) / 2; share(c) < p ? (a = c) : (b = c); } return (a + b) / 2; };
const Z = range(99, (j) => zOf((j + 0.5) / 99)); // the other 99, shortest first
const crowdAt = (old) => TEN.map((v, i) => lerp(v, TWELVE[i], old));
/** How many of the 99 are shorter than h centimeters. The step between two places is quick, so she stands in a place and not between two. */
const shorter = (h, old) => { const r = 99 * share(zAt(h, crowdAt(old))), k = Math.floor(r); return clamp(k + smooth((r - k - 0.15) / 0.35), 0, 99); };

// ---- The line: ten to a row, folded back and forth. Feet are at line(t), where t counts places.
const DX = 30, DY = 35, S = 0.407, X0 = -4.5 * DX, LOOP = 25, UNIT = 0.39;
const shift = (row) => (row % 2 ? 7.5 : -7.5); // rows stand in each other's gaps, so every girl can be seen
function line(t) {
  const row = clamp(Math.floor((t + 0.5) / 10), 0, 9), dir = row % 2 ? -1 : 1, c = t - row * 10, end = c > 9 || c < 0;
  if (!end || (row === 9 && c > 9) || (row === 0 && c < 0)) return [dir * (X0 + c * DX) + shift(row), -row * DY];
  const k = c > 9 ? row : row - 1, side = k % 2 ? -1 : 1, u = c > 9 ? c - 9 : 1 + c, a = Math.PI * (u - 0.5); // round the bend
  return [side * (-X0 + LOOP * Math.cos(a)) + lerp(shift(k), shift(k + 1), u), -(k + 0.5) * DY - (DY / 2) * Math.sin(a)];
}
const FINE = 3066, PATH = range(FINE + 1, (i) => line(-1.6 + (i / FINE) * 102.2));
/** The tape on the floor, from place a to place b. */
function tape(g, look, a, b, color, o = {}) {
  const step = (v) => clamp(Math.round(((v + 1.6) / 102.2) * FINE), 0, FINE), i0 = step(a), i1 = step(b); if (i1 - i0 < 2) return;
  g.with({ scale: [1, S] }, () => { const p = PATH.slice(i0, i1 + 1).map(([x, y]) => [x, y / S]); if (o.edge) g.line(p, { stroke: look.edge, thick: 21, cap: "butt", alpha: 0.7 }); g.line(p, { stroke: color, thick: 18.4, cap: "butt" }); });
}
const MIX = range(100, (i) => i).sort((a, b) => hash(a, 5) - hash(b, 5)), HERS = MIX.indexOf(35); // where everyone stands before they line up. She starts near the front.
[MIX[72], MIX[HERS]] = [MIX[HERS], MIX[72]];
const loose = (i) => { const q = MIX[i], row = Math.floor(q / 10); return [X0 + ((q % 10) + (row % 2) * 0.4 - 0.2) * DX * 1.08 + (hash(i, 6) - 0.5) * 12, -row * DY + (hash(i, 7) - 0.5) * 13]; };
const A = loose(72);
/** The post that doctors measure children against. */
function post(g, look, [x, y], cm, a) {
  const k = UNIT, top = y - 172 * k, w = 11;
  g.with({ alpha: a }, () => {
    g.shadow([x - 2, y + 6], 40, 6, 0.6).poly([[x - 28, y - 5], [x + 17, y - 5], [x + 20, y + 4], [x - 31, y + 4]], { fill: shade(look.iron, 0.25), stroke: look.edge, width: 1.1 }).rect(x - 31, y + 4, 51, 3.4, { fill: look.iron, stroke: look.edge, width: 1.1 }).rect(x - 26, top, w, y - 2 - top, { fill: look.wood, stroke: look.edge, width: 1.2 }).rect(x - 26, top, 2.2, y - 2 - top, { fill: shade(look.wood, 0.3) });
    for (let c = 60; c <= 168; c++) { const long = c % 10 ? (c % 5 ? 1.4 : 2.2) : 3; g.line([[x - 26 + w - long, y - c * k], [x - 26 + w, y - c * k]], { stroke: look.edge, width: c % 10 ? 0.8 : 1.4 }); if (c % 20 === 0) g.type(String(c), [x - 21.1, y - c * k], 3.3, { fill: look.edge, weight: 600 }); }
    const t = y - cm * k; g.rect(x - 28, t - 3.4, 40, 3.4, { fill: g.linear([0, t - 3.4], [0, t], [[0, shade(look.brass, 0.4)], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1.1 }).rect(x - 28, t - 6, 15, 8, { fill: shade(look.brass, 0.05), stroke: look.edge, width: 1.1 });
  });
}

export default {
  ask: "A doctor says a girl is at the 72nd percentile for height. Seventy-two what?",
  opening: { h: HER, crowd: 1, sorted: 1, count: 0, old: 0, post: 0, gold: 0, pin: 0 },
  frame: [-200, -390, 400, 410], tall: [-190, -390, 380, 420],
  title: { set: { count: 1, pin: 1 }, frame: [-185, -400, 385, 385], tall: [-185, -400, 370, 420], room: [0.4, 0.08, 1, 1.04] },
  beats: [
    { say: "She is ten years old and 142 centimeters tall, or four feet eight. The number alone does not say if that is tall for ten.", at: "r", set: { crowd: 0, sorted: 0, post: 1 }, frame: [A[0] - 56, A[1] - 72, 96, 82], tall: [A[0] - 48, A[1] - 90, 78, 100] },
    { say: "Put her in a crowd of a hundred girls her age. Now there are others to compare her with, but it is hard to see where she fits.", at: "r", set: { sorted: 0 }, frame: [-190, -340, 380, 330], tall: [-120, -330, 240, 300] },
    { say: "Line them up, shortest first, ten to a row.", at: "l", set: {}, frame: [-200, -390, 400, 410], tall: [-190, -390, 380, 420] },
    { say: "Count everyone shorter than she is. There are 72. That puts her at the 72nd percentile.", at: "l", set: { count: 1, pin: 1 } },
    { say: "Each golden group covers two centimeters of height. In the middle that is 11 girls. Near the tall end it is 3, because very tall girls are rare.", at: "r", set: { gold: 1 }, frame: [-195, -400, 385, 250], tall: [-190, -390, 380, 420] },
    { say: "Against girls two years older, she drops to the 11th percentile without losing an inch.", size: "l", at: "r", set: { count: 1, pin: 1, old: 1 }, frame: [-200, -394, 400, 414], tall: [-190, -394, 380, 420] },
    { say: "Only 11 of these twelve-year-olds are shorter than she is. A percentile is a place in one line, so a new line gives her a new place.", at: "r", set: { count: 1, pin: 1, old: 1 }, frame: [-40, -122, 226, 134], tall: [30, -168, 160, 184] },
  ],
  play: { say: "Drag her along the line. In the middle, two centimeters take her past 11 girls. Find how many centimeters the last ten take.", at: "r", set: { old: 0, count: 1, pin: 1 }, frame: [-200, -436, 400, 456], tall: [-190, -450, 380, 480] },
  handles: [{ key: "h", min: 119, max: 156.3, label: "Her height, in centimeters", value: (s) => { const n = Math.round(shorter(s.h, 0)); return `${Math.round(s.h)} centimeters tall, and ${n} of the other 99 girls ${n === 1 ? "is" : "are"} shorter`; }, from: 8, at: (s) => { const [x, y] = line(shorter(s.h, 0)); return [x, y - s.h * UNIT * 0.4]; },
    drag: ([x, y], s) => { const row = clamp(Math.round(-(y + s.h * UNIT * 0.4) / DY), 0, 9), c = clamp((row % 2 ? -1 : 1) * (x - shift(row)) - X0, 0, 9 * DX) / DX; return clamp(cmAt(zOf(clamp((row * 10 + c + 0.02) / 99, 0.0012, 0.996)), TEN), 119, 156.3); } }],
  draw(g, s, env) {
    const { look } = env, r = shorter(s.h, s.old), age = crowdAt(s.old), wave = s.count * r;
    // ---- the tape on the floor, blue as far as the count has come
    if (s.sorted > 0) g.with({ alpha: phase(s.sorted, 0.2, 0.7) * s.crowd }, () => { tape(g, look, -1.6, 100.6, mix(look.ground, look.wood, 0.42), { edge: true }); if (s.count > 0) tape(g, look, -1.6, wave, look.blue); range(9, (k) => { const [x, y] = line(k * 10 + 9.5); g.type(String(k * 10 + 10), [x + (k % 2 ? -18 : 18), y], env.tall ? 13.5 : 11, { fill: look.edge, weight: 600 }); }); });
    // ---- everyone, drawn from the back row to the front
    const all = Z.map((z, j) => {
      const t = j + clamp(j + 1 - r, 0, 1), cm = cmAt(z, age), i = j < 72 ? j : j + 1, a = loose(i), b = line(t), u = phase(s.sorted, 0.35 * hash(i, 8), 0.65 + 0.35 * hash(i, 8)), gold = phase(s.gold, 0.5, 1) * ((cm >= 138 && cm < 140) || (cm >= 148 && cm < 150));
      const blue = clamp(wave - t + 0.001) * (t < r ? 1 : 0), tint = (c) => mix(mix(c, look.blue, blue), look.ochre, gold);
      return { at: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], h: cm * UNIT, body: tint(look.cream), color: tint(look.wood), a: phase(s.crowd, 0.2 + 0.6 * hash(i, 9), 0.3 + 0.6 * hash(i, 9)) };
    });
    const a = loose(72), b = line(r), u = phase(s.sorted, 0.1, 0.9), me = { at: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], h: s.h * UNIT, body: look.red, color: look.red, a: 1 };
    if (s.post > 0) post(g, look, me.at, s.h, s.post);
    all.push(me);
    all.sort((p, q) => p.at[1] - q.at[1]).forEach((p) => person(g, look, p.at, { h: p.h, body: p.body, color: p.color, alpha: p.a }));
    if (s.pin > 0) {
      const R = env.hands ? (env.tall ? 32 : 21) : 14, h = me.h + (env.hands ? lerp(34, 12, phase(-me.at[1], 270, 315)) : 26); pin(g, look, [me.at[0], me.at[1] - me.h + 1], { h: h - me.h + R, r: R, alpha: phase(s.pin, 0.5, 1), text: env.hands ? undefined : Math.round(s.count < 1 ? wave : r) });
      if (env.hands) g.type(String(Math.round(r)), [me.at[0], me.at[1] - h - R - R * 0.12], R * 0.9, { fill: look.ink, weight: 600 }).type(Math.round(s.h) + " cm", [me.at[0], me.at[1] - h - R + R * 0.48], R * 0.4, { fill: look.ink, weight: 600 });
    }
  },
  notes: {
    answer: "Seventy-two girls out of a hundred. A percentile is a place in line. Put a group in order, count how many come before you, and write that out of a hundred. It compares you with that group only, so the same height gets a different percentile in an older or younger crowd.",
    meet: [
      ["Checkups", "The curves on a growth chart are percentiles. In the United States, the ones for ages 2 to 20 were drawn from national surveys that measured thousands of children."],
      ["Speed limits", "On many American roads, engineers look at the 85th percentile speed, the speed that 85 of every 100 drivers stay at or under."],
      ["Websites", "Engineers watch the 99th percentile wait. If it is two seconds, about one visit in a hundred takes longer than that."],
    ],
    number: ["50th", "The middle of the line. The 50th percentile has another name, the median."],
    wrong: ["The 72nd percentile means 72 percent correct.", "It says nothing about right answers. On a hard test, a student with 60 percent right could be at the 95th percentile."],
    about: { name: "Percentile", wiki: "https://en.wikipedia.org/wiki/Percentile" }, see: ["statistics/normal-distribution", "statistics/mean-and-median", "computing/merge-sort", "computing/queue"],
  },
};
