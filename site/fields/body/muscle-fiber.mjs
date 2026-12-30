import { clamp, hash, lerp, mod, phase, polar, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { near, ribbon, wax } from "./parts.mjs";

// Units are nanometers. Thick filaments 1600 long and 15 wide, thin ones 1200 long and 8 wide, 24 from one to the next.
// SL is the length of one unit, from wall to wall. Contracting changes SL and nothing else: no filament ever changes length.
const THICK = 800, THIN = 1200, ROW = 24, REST = 3000, SHORT = 2400, CROWN = 14.3, SITE = 36, STROKE = 10, CORD = 22 * ROW;
const pull = (t) => { const u = mod(t / 5, 1); return smooth(clamp(u / 0.34)) - smooth(clamp((u - 0.6) / 0.3)); }; // one twitch: shorten, hold, let go
// A phone is taller than it is wide, so there the fiber stands on end. up: the page point of a place along and across it.
const up = (x, y = 0) => [y - 2700, -x - 3300];
const effort = (sl) => clamp((THICK - Math.max(86, Math.abs(sl / 2 - THIN))) / (THICK - 86)); // the pull of every head that can reach, against the most there can be
const lengthNow = (s, env) => lerp(s.sl, SHORT, s.work * pull(env.t));

export default {
  ask: "How does a muscle get shorter when nothing inside it shrinks?",
  live: true, still: 1.2,
  opening: { sl: REST, work: 0, tilt: 0, alone: 0, solo: 0, sizes: 0, reach: 0, lean: 0, stand: 0 },
  frame: [-10500, -6000, 38000, 12000], tall: [-9500, -7000, 20000, 14000],
  title: { set: { tilt: 1 }, frame: [-11300, -3700, 10900, 6500], tall: [-8700, -6400, 8600, 12600], at: "bl" },
  beats: [
    { say: "Peel back the skin of a muscle fiber, one long cell as thin as a hair. Hundreds of striped threads run through it from end to end.", at: "bl", set: { lean: 1 }, frame: [-9900, -3200, 19600, 6200], tall: [-9000, -11000, 11500, 18000] },
    { say: "When the fiber pulls, the stripes close up. The dark stripes stay as wide as they were. Only the pale ones get narrower.", at: "tl", set: { work: 1, stand: 1 }, frame: [-6200, -2900, 9400, 3900], tall: [-5100, -4600, 4800, 8200] },
    { say: "Look inside one unit. Thick filaments make the dark stripe. Thin ones reach in between them, from a wall at each end.", at: "tl", set: { alone: 1, sizes: 1, stand: 1 }, frame: [-1640, -640, 3280, 1500], tall: [-3700, -4950, 2000, 3300] },
    { say: "The filaments keep their length and slide past each other.", at: "tl", size: "l", set: { alone: 1, sl: SHORT, sizes: 1, stand: 1 }, frame: [-1640, -830, 3280, 1600], tall: [-3700, -4950, 2000, 3300] },
    { say: "The thick filament does the pulling, with hundreds of tiny heads. Each one grips the thin filament, tilts, lets go and reaches out again.", at: "bl", flood: "deep", set: { alone: 1, solo: 1, stand: 1 }, frame: [430, -44, 220, 88], tall: [-2739, -3890, 78, 134] },
    { say: "One tilt moves the thin filament about 10 nanometers, and costs one molecule of fuel. Your fingernail grows that far in about eight seconds.", at: "tl", flood: "deep", set: { alone: 1, solo: 1, stand: 1 }, frame: [500, -35, 78, 39], tall: [-2716, -3886, 50, 84] },
    { say: "The heads take turns. While some reach, others hold, so the filament never slips back. It is like many hands hauling in a rope.", at: "bl", flood: "deep", set: { alone: 1, solo: 1, stand: 1 }, frame: [262, -37, 330, 74], tall: [-2748, -3752, 96, 164] },
    { say: "The walls end up only 0.0006 millimeters closer. But a fiber 10 centimeters long has more than 30,000 units in a row, and together they make it 2 centimeters shorter.", at: "bl", set: { work: 1, lean: 1, stand: 1 }, frame: [-9800, -4200, 33000, 8400], tall: [-10200, -20000, 15000, 26500] },
    { say: "The heads pull, the filaments slide into each other like the tubes of a telescope, and the whole muscle gets shorter.", at: "bl", set: { tilt: 1, work: 1 }, frame: [-9200, -3000, 7800, 4700], tall: [-7700, -5200, 6800, 9600] },
  ],
  play: { say: "Drag the wall until no head can reach. The pale ones are holding on, and the arrow shows how hard they pull together.", at: "tl", set: { alone: 1, reach: 1, work: 0, tilt: 0, stand: 1, sl: 2850 }, frame: [-160, -780, 2330, 1700], tall: [-3700, -5480, 2000, 3150] },
  handles: [{ key: "sl", min: 2000, max: 4080, label: "Length of one unit, in millionths of a millimeter", from: 10, at: (s, env) => (env?.tall ? up(s.sl / 2) : [s.sl / 2, 0]), drag: (p, s, env) => 2 * (env?.tall ? -p[1] - 3300 : p[0]), value: (s) => `${Math.round(s.sl)} nanometers from wall to wall. ${effort(s.sl) > 0.02 ? `The heads pull with ${Math.round(100 * effort(s.sl))} percent of their full strength` : "No head can reach"}` }],
  strip: [0, 3, 4, 5],
  draw(g, s, env) {
    const { look } = env, sl = lengthNow(s, env), fat = Math.sqrt(REST / sl), r = CORD * fat, rot = env.tall ? -lerp(0.95 * clamp(s.tilt + s.lean), Math.PI / 2, s.stand) : -0.3 * s.tilt;
    g.with({ at: [-3000, -300], rot }, () => g.with({ at: [3000, 300] }, () => {
      const push = 1 + 7 * phase(s.alone, 0, 1), all = { ...env, px: env.px * (env.tall ? 0.42 : 1), view: unturn(env.view, rot), lit: env.tall ? 1 : -1 }; // lit: which way along the fiber the light comes from
      for (const c of THREADS) { const y = c.y * r * push; if (near(all, c.end * sl - 900, y - r * 1.1, 1e9, y + r * 1.1)) thread(g, look, s, all, { ...c, y, r, sl, fat }); }
      if (near(all, 2.2 * sl - 2000, -9e3, 1e9, 9e3)) g.with({ at: [22000 * smooth(s.alone), 0] }, () => sleeve(g, look, sl, fat));
    }));
    if (s.sizes > 0.01) sizes(g, look, s, env, sl, r);
    // the pull of every head that can reach, against the most there can ever be
    if (s.reach > 0.01) { const y = r + (env.tall ? 30 : 40) * g.px, L = 900 * effort(sl), x = sl / 2, at = env.tall ? up : (a, b) => [a, b]; g.with({ alpha: phase(s.reach, 0.7, 1) }, () => { if (L > 20) g.arrow(at(x, y), at(x - L, y), { stroke: mix(look.muscle, look.ink, 0.86), thick: 34, head: Math.min(110, L * 0.6) }); g.label(L > 20 ? "Pull" : "No\npull", env.tall ? up(x + 16 * g.px, y) : [x + 50, y], { anchor: env.tall ? "middle" : "start", size: 15 }); }); }
  },
  notes: {
    answer: "A muscle fiber is packed with two kinds of filament, thick and thin, lying side by side. Tiny heads on the thick ones grip the thin ones and pull. The filaments slide past each other and overlap more, so the fiber gets shorter while every filament keeps its length. Biologists call this the sliding filament theory.",
    meet: [["Stiffness after death", "A head needs a fresh molecule of fuel to let go. When the fuel runs out, every head stays locked on, and the body turns rigid for a day or two."], ["Shivering", "Only part of the fuel's energy goes into movement. The rest is heat, so the body warms itself by making muscles twitch."], ["Steak", "The grain you cut across is bundles of these fibers. Cutting across it leaves short pieces that come apart easily."], ["A flexed arm", "The muscle bulges because its volume stays the same. As the filaments slide together, they also move a little further apart sideways."]],
    number: ["10 nm", "About how far one head moves a filament with one tilt. A sheet of paper is around ten thousand times thicker."],
    wrong: ["Muscle fibers contract like stretched rubber.", "Rubber shortens because its molecules curl up. In a muscle the filaments stay straight and stay as long as they were. They only overlap more."],
    about: { name: "Muscle contraction", wiki: "https://en.wikipedia.org/wiki/Muscle_contraction" }, see: ["body/opposing-muscles", "watches/ratchet", "cells/enzyme", "animals/wingbeat"],
  },
};

// Threads packed like pencils, from the back to the front. y: height in half widths. end: where each was cut, in units from the middle one.
const THREADS = [{ y: 0, end: -3.25, back: 1 }, { y: -2, end: -2.9, back: 1 }, { y: 2, end: -2.72, back: 1 }, { y: -4, end: -2.55 }, { y: 4, end: -2.4 }, { y: -1, end: -2.62, back: 1 }, { y: 1, end: -2.35, back: 1 }, { y: -3, end: -2.05 }, { y: 3, end: -2.02 }, { y: -2, end: -1.72 }, { y: 2, end: -1.7 }, { y: 0, end: -1.36, front: 1 }];
/** The part of the page that is on the screen, in the turned coordinates of the fiber. */
const unturn = ([a, b, c, d], q) => { if (!q) return [a, b, c, d]; const P = [[a, b], [c, b], [a, d], [c, d]].map(([x, y]) => [-3000 + (x + 3000) * Math.cos(q) + (y + 300) * Math.sin(q), -300 - (x + 3000) * Math.sin(q) + (y + 300) * Math.cos(q)]), X = P.map((p) => p[0]), Y = P.map((p) => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
const seg = (x0, x1, y) => [[x0, y], [x1, y]];

/** One striped thread, cut lengthwise: rows of thick and thin filaments between zigzag walls. */
function thread(g, look, s, env, { y: Y, r: R0, sl, fat, end, front }) {
  const { px, view } = env, solo = front ? smooth(s.solo) : 0, wide = (env.tall ? 460 : 190) * solo, R = R0 + wide, gap = ROW * fat, rowsOn = 1 - phase(px, 13, 24), j0 = Math.floor(end + 0.5), x0 = end * sl, x1 = 3.4 * sl, dark = look.deep, wall = mix(look.nerve, look.bone, 0.35), pale = mix(mix(look.muscle, look.deep, 0.66), mix(look.muscle, look.bone, 0.42), phase(px, 2.6, 5.4));
  const yOf = (k) => Y + k * gap + Math.sign(k) * wide * clamp(Math.abs(k) - 1), rows = range(43, (i) => i - 21).filter((k) => { const y = yOf(k); return y > view[1] - 30 && y < view[3] + 30; });
  const js = range(4 - j0, (i) => j0 + i).filter((j) => (j + 0.5) * sl > view[0] - 50 && (j - 0.5) * sl < view[2] + 50), cutX = (x) => Math.max(x, x0), body = [[x0, Y - R], [x1, Y - R], [x1, Y + R], [x0, Y + R]];
  const cap = range(33, (i) => polar(1, Math.PI / 2 + (i / 32) * Math.PI)).map(([a, b]) => [x0 + a * R * 0.3, Y + b * R]);
  g.poly([[x0, Y + R], [x1, Y + R], [x1, Y + R + 190], [x0 + 80, Y + R + 190]], { fill: g.linear([0, Y + R], [0, Y + R + 190], [[0, look.shadow + "aa"], [1, look.shadow + "00"]]), alpha: 1 - s.alone });
  g.rect(x0, Y - R, x1 - x0, 2 * R, { fill: mix(mix(look.muscle, look.deep, 0.42), dark, rowsOn) });
  g.with({ clip: body }, () => {
    for (const j of js) for (const e of [-1, 1]) { const a = j * sl + e * THICK, b = j * sl + e * sl / 2; if ((b - a) * e > 0) g.rect(cutX(Math.min(a, b)), Y - R, Math.max(0, Math.max(a, b) - cutX(Math.min(a, b))), 2 * R, { fill: mix(pale, look.muscle, 0.55 * rowsOn * phase(px, 2.6, 5.4)) }); }
    if (rowsOn > 0.01) {
      const odd = rows.filter((k) => k % 2), even = rows.filter((k) => !(k % 2)), bone = look.bone;
      // springs that keep each thick filament in the middle
      if (px < 5) g.line(js.flatMap((j) => even.flatMap((k) => [-1, 1].map((e) => { const a = j * sl + e * (THICK - 6), b = j * sl + e * sl / 2, n = px < 2.4 ? 40 : 12; return (b - a) * e < 8 ? [] : range(n + 1, (i) => [lerp(a, b, i / n), yOf(k) + (i % 2 ? 1 : -1) * 5 * clamp((2200 - (b - a) * e) / 1500) * (i > 0 && i < n)]); }))).filter((l) => l.length), { stroke: shade(look.muscle, -0.35), thick: 2.4, alpha: clamp((5 - px) / 1.5) });
      const thin = js.flatMap((j) => odd.flatMap((k) => [-1, 1].map((e) => { const a = j * sl + e * sl / 2; return seg(a, a - e * THIN, yOf(k)); }))), thick = js.flatMap((j) => even.map((k) => seg(j * sl - THICK, j * sl + THICK, yOf(k))));
      if (px < 1.6) g.line(thin, { stroke: look.edge, thick: 8 + 2.4 * px, cap: "round" });
      g.line(thin, { stroke: shade(bone, -0.1), thick: 8, alpha: rowsOn, cap: "round" });
      if (px < 0.7) beads(g, look, s, env, js[0] ?? 0, odd, yOf, sl, clamp((0.7 - px) / 0.3));
      if (px < 3.4) heads(g, look, s, env, js, even, yOf, sl, gap, clamp((3.4 - px) / 1.2));
      if (px < 1.6) g.line(thick, { stroke: look.edge, thick: 15 + 2.6 * px, cap: "round" });
      g.line(thick, { stroke: look.muscle, thick: 15, alpha: rowsOn, cap: "round" });
      if (px < 3) g.line(thick.map((l) => l.map(([x, y]) => [x, y - 2.6])), { stroke: shade(look.muscle, 0.32), thick: 4.6, cap: "round", alpha: clamp((3 - px) / 1.5) }).line(thick.map((l) => l.map(([x, y]) => [x, y + 5])), { stroke: shade(look.muscle, -0.4), thick: 3.4, alpha: 0.7 * clamp((3 - px) / 1.5) });
      if (px < 0.5) g.line(js.flatMap((j) => even.flatMap((k) => range(56, (i) => { const x = Math.floor(view[0] / 14.3) * 14.3 + i * 14.3, y = yOf(k); return Math.abs(x - j * sl) > THICK - 14 ? [] : [[x, y + 7], [x + 5, y + 2], [x + 11, y - 3], [x + 16, y - 7]]; }))).filter((l) => l.length), { stroke: shade(look.muscle, -0.38), width: 1, alpha: 0.6 * clamp((0.5 - px) / 0.2) });
    }
    // the walls, and the line that holds the thick filaments at their middle
    for (const j of js) for (const e of j === js.at(-1) ? [-1, 1] : [-1]) { const x = (j + e / 2) * sl, z = rows.filter((k) => k % 2).map((k, i) => [x + (i % 2 ? 9 : -9), yOf(k)]); if (z.length < 2) continue; const line = [[x, z[0][1] - gap * 2], ...z, [x, z.at(-1)[1] + gap * 2]]; g.line(line, { stroke: look.edge, thick: 40, join: "round" }).line(line, { stroke: wall, thick: 26, join: "round" }).line(line.map(([a, b]) => [a - 5, b]), { stroke: shade(wall, 0.4), thick: 7, join: "round" }); }
    g.line(js.map((j) => [[j * sl, Y - R], [j * sl, Y + R]]), { stroke: shade(look.muscle, -0.35), thick: 14, alpha: 0.5 });
    // rounded like a rope
    const k = 1 - solo; if (k > 0.01) g.rect(x0, Y - R, x1 - x0, 2 * R, { fill: g.linear([0, Y - R], [0, Y + R], [[0, look.edge + "8c"], [0.12, look.edge + "20"], [0.27, look.ink + "3a"], [0.42, look.ink + "0c"], [0.62, look.edge + "1c"], [0.86, look.edge + "8c"], [1, look.edge + "d8"]]), alpha: k * (1 - 0.45 * s.alone) });
  });
  g.line([[[x0, Y - R], [x1, Y - R]], [[x0, Y + R], [x1, Y + R]]], { stroke: look.edge, width: 1.4 });
  // the cut end: thick filaments in a six-sided pattern with thin ones between, as an electron microscope shows them
  if (x0 + R * 0.4 < view[0]) return;
  const face = [...cap, ...cap.map(([x, y]) => [2 * x0 - x, y]).reverse()]; g.poly(face, { fill: mix(look.muscle, look.deep, 0.62), stroke: look.edge, width: 1.4 });
  const step = 74, A = [], B = []; for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const u = (a + b / 2) * step, v = b * step * 0.866; for (const [du, dv, L] of [[0, 0, A], [step / 2, step * 0.289, B], [step / 2, -step * 0.289, B]]) { const p = [u + du, v + dv]; if (Math.hypot(...p) < CORD * 0.93) L.push([x0 + p[0] * 0.3 * fat, Y + p[1] * fat]); } }
  for (const [L, q, c] of [[B, 11, look.bone], [A, 21, shade(look.muscle, 0.25)]]) { g.ctx.fillStyle = c; g.ctx.beginPath(); for (const [x, y] of L) { g.ctx.moveTo(x + q * 0.42, y); g.ctx.ellipse(x, y, q * 0.42, q, 0, 0, 7); } g.ctx.fill(); }
}

/** How far the thin filaments have been moved toward the middle: by the unit shortening, and by the heads that never stop working. */
const drift = (sl, t) => (REST - sl) / 2 + t * 13;
/** Heads. Each reaches a gripping place on the thin filament once in every 36 nm, holds it for a 10 nm stroke, then swings back. */
function heads(g, look, s, env, js, even, yOf, sl, gap, a) {
  const { px, view } = env, D = drift(sl, env.t), inner = sl / 2 - THIN, bins = range(5, () => [[], []]), fine = px < 0.8;
  for (const j of js) for (const k of even) for (const e of [-1, 1]) for (let n = 0; n < 50; n++) {
    const xb = 86 + n * CROWN, X = j * sl + e * xb; if (X < view[0] - 20 || X > view[2] + 20) continue;
    const up = n % 2 ? 1 : -1, y0 = yOf(k), room = Math.abs(yOf(k + up) - y0), base = 7, top = Math.min(room, gap) - 3.6;
    const can = clamp((xb - inner) / 16) * clamp((xb - 2 - Math.max(0, -inner)) / 16) * (room < gap + 8 ? 1 : 0), rel = mod(-D - xb * 1.0 + k * 7 + STROKE / 2, SITE) - STROKE / 2; // where the gripping place is, seen from the head
    const holding = rel <= STROKE / 2, q = holding ? 0 : (SITE - STROKE / 2 - rel) / (SITE - STROKE), swing = holding ? rel : lerp(-STROKE / 2, STROKE / 2, smooth(q)), lift = holding ? 0 : 5.2 * Math.sin(Math.PI * clamp(q)) ** 0.8;
    const tip = lerp(1.5, swing, can), high = lerp(top - 6.5, top - lift, can), lit = holding ? can : can * Math.max(0, 1 - Math.min(q, 1 - q) * 12), P = (x, y) => [j * sl + e * (xb + x), y0 + up * y];
    const b = bins[Math.round(lit * 4)]; b[0].push([P(-3, base), P(lerp(-3, tip, 0.45) - 1, lerp(base, high, 0.5)), P(tip, high - 2)]); b[1].push([P(tip - 2.4, high - 4.6), P(tip + 1.2, high - 1.4)]);
    if (fine) b[1].push([P(tip + 2.4, high - 5.6), P(tip + 5.2, high - 2.2)]);
  }
  bins.forEach(([neck, head], i) => { if (!neck.length) return; const c = mix(shade(look.muscle, -0.16), mix(look.muscle, look.ink, 0.86), i / 4); if (fine) g.line(neck, { stroke: look.edge, thick: 3.2 + 2.4 * px, cap: "round" }).line(head, { stroke: look.edge, thick: 6 + 2.4 * px, cap: "round" }); g.line(neck, { stroke: shade(c, -0.12), thick: 3.2, alpha: a, cap: "round" }).line(head, { stroke: c, thick: 6, alpha: a, cap: "round" }); if (fine) g.line(head.map((l) => l.map(([x, y]) => [x + 0.8 * env.lit, y - 1])), { stroke: shade(c, 0.5), thick: 1.6, cap: "round", alpha: 0.7 }); });
}
/** A thin filament up close: two strings of beads twisted around each other, crossing every 36 nm. */
function beads(g, look, s, env, j, odd, yOf, sl, a) {
  const { view } = env, D = drift(sl, env.t), e = 1, inner = j * sl + sl / 2 - THIN, w = SITE / 6.5;
  for (const k of odd) for (const pass of [0, 1]) for (let i = Math.floor((view[0] + D) / w) - 1; i * w - D < view[2] + 4; i++) {
    const x = i * w - D; if (x < inner + 2 || x > j * sl + sl / 2) continue;
    for (const st of [0, 1]) { const w1 = ((i + st * 0.5) * w * Math.PI) / SITE + st * Math.PI, deep = Math.sin(w1); if ((deep > 0) !== !!pass) continue; const p = [x + st * w * 0.5, yOf(k) + 2.1 * Math.cos(w1)], c = shade(look.bone, 0.06 + 0.2 * deep - 0.12); g.circle(p, 2.85, { fill: c, stroke: look.edge, width: 0.9, alpha: a }).circle([p[0] + 0.8 * env.lit, p[1] - 0.9], 1, { fill: shade(look.bone, 0.6), alpha: a * (0.4 + 0.4 * deep) }); }
  }
}
/** The cell's own skin around the threads, with its nuclei, running into a tendon. */
function sleeve(g, look, sl, fat) {
  const R = 5.35 * CORD * fat, a = 2.15 * sl, b = 6.6 * sl, c = mix(look.muscle, look.body, 0.28), W = 46000;
  const cream = mix(look.bone, look.muscle, 0.14), neck = range(60, (i) => { const u = i / 59; return [b - 1400 + W * u, -1500 * u * u]; }), wide = (u) => lerp(R * 0.95, R * 0.5, smooth(clamp(u * 3.4)));
  wax(g, ribbon(neck, wide), cream, { depth: R * 0.24, steps: 4, width: 1.4 });
  g.line(range(15, (i) => { const v = ((i + 1) / 16) * 2 - 1; return neck.map(([x, y], n) => [x, y + v * wide(n / (neck.length - 1)) + 90 * Math.sin(x * 0.0011 + i * 2 - b * 0.0011)]); }), { stroke: shade(cream, -0.4), width: 1, alpha: 0.6 });
  const ragged = range(41, (i) => { const q = Math.PI / 2 + (i / 40) * Math.PI; return [a + Math.cos(q) * R * 0.3 + 130 * Math.sin(i * 1.9) * Math.sin((i / 40) * Math.PI), Math.sin(q) * R]; }), tip = range(25, (i) => { const q = -Math.PI / 2 + (i / 24) * Math.PI; return [b + Math.cos(q) * R * 0.42, Math.sin(q) * R]; }), shape = [...ragged, ...tip];
  g.poly(ragged.map(([x, y]) => [x - 260, y]).concat([[a + 400, -R], [a + 400, R]]), { fill: look.shadow, alpha: 0.35 });
  wax(g, shape, c, { depth: R * 0.26, steps: 5, width: 1.5 });
  g.with({ clip: shape }, () => {
    for (let j = 2; j < 8; j++) g.line(range(25, (i) => { const q = Math.PI / 2 + (i / 24) * Math.PI; return [j * sl + Math.cos(q) * R * 0.3 + R * 0.12, Math.sin(q) * R]; }), { stroke: shade(c, -0.5), thick: 1600, alpha: 0.24, cap: "butt" });
    for (const [x, y, k] of [[3.1, -0.42, 1], [4.7, 0.34, 0.95], [5.8, -0.3, 0.9]]) { const q = [x * sl, y * R], e = range(40, (i) => { const p = polar(1, (i / 40) * 6.2832); return [q[0] + p[0] * 1500 * k * (sl / REST), q[1] + p[1] * 520 * k]; }); wax(g, e, mix(look.vein, look.body, 0.35), { depth: 200, width: 1.2 }); g.ellipse([q[0] + 260, q[1] + 60], 330, 150, { fill: shade(look.vein, -0.45), alpha: 0.7 }); }
  });
  g.line(ragged, { stroke: shade(c, 0.4), thick: 90, alpha: 0.8 }).line(ragged, { stroke: look.edge, width: 1.3 });
}
/** The three lengths: two that stay and one that changes. All are measured on the drawing. */
function sizes(g, look, s, env, sl, r) {
  const a = s.sizes, y = r + 24 * g.px;
  if (env.tall) return g.with({ alpha: a }, () => { const q = r + 10 * g.px, o = { size: 14 }; g.dim(up(-THICK, -q), up(THICK, -q), null).dim(up(sl / 2 - THIN, q), up(sl / 2, q), null).label("Thick\nfilament", up(0, -q - 7 * g.px), { ...o, anchor: "end" }).label("Thin\nfilament", up(sl / 2 - THIN / 2, q + 7 * g.px), { ...o, anchor: "start" }); });
  g.with({ alpha: a }, () => { g.dim([-THICK, y], [THICK, y], "Thick filament", { off: 0, size: 14 }).dim([sl / 2 - THIN, y + 44 * g.px], [sl / 2, y + 44 * g.px], "Thin filament", { off: 0, size: 14 }); });
}
