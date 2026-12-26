// The Statistics page: one handful of twelve dots, poured, balanced, mixed, plotted and weighed.
// `u` is the place in the story. It is a whole number at each stop, and every movement is computed from it.
import { P, TAU, add, clamp, hash, lerp, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { R, STEP, beam, beamTilt, board, dot, fit, inLadle, jar, jarFill, ladle, levels, mean, onBeam, onBoard, onPan, rod, scales, scalesTilt, seen, wedge } from "./parts.mjs";

// ---- The handful. Each dot has two numbers and a color, and keeps them all the way down.
const BLUE = [[3, 7], [4, 6], [4, 4], [5, 5], [6, 2]], RED = [[12, 16], [13, 15], [13, 13], [14, 14], [14, 11], [15, 12], [17, 9]];
const DOTS = [...BLUE.map(([x, y]) => ({ x, y, red: false })), ...RED.map(([x, y]) => ({ x, y, red: true }))], N = DOTS.length, XS = DOTS.map((d) => d.x);
const MEAN = mean(XS), LEVEL = levels(XS), ALL = fit([...BLUE, ...RED]), FITS = [fit(BLUE), fit(RED)];
const SLOT = [1, 4, 6, 9, 11, 0, 2, 3, 5, 7, 8, 10]; // where each dot sits in the ladle

// ---- Where everything stands. On a phone the scales stand lower (low), so they stay out of the words under the board
const BEAM = [0, 330], END = (20 - MEAN) * STEP + 26, JAR = { at: [412, 1075], r: 150, h: 345 }, BOARD = { at: [800, 1640] }, SCALES = { x: 1020, y: 2085, low: 2330, arm: 155, drop: 150, r: 62, foot: 290 };
const MOUTH = JAR.at[1] - 0.9135 * JAR.h, FILL = jarFill({ r: JAR.r, up: 235, share: 0.6 });

// 0 to 1: the ladle tips and the dots land on the beam
const OUT = [5, 8, 2, 10, 7, 0, 9, 3, 11, 1, 6, 4].map((_, k, o) => o.indexOf(k)), leave = (i) => 0.16 + 0.035 * OUT[i], LAND = 0.24;
const beamNow = (u) => ({ at: BEAM, pivot: MEAN, tilt: beamTilt(XS, MEAN, XS.map((_, i) => phase(u, leave(i) + LAND, leave(i) + LAND + 0.1)), 0.5, 9) * (1 - phase(u, 0.88, 0.99)) + 20 * phase(u, 1.99, 2.2) * (1 - phase(u, 3.25, 3.7)) });
// 2 to 3: the beam tips and they roll off its end into the jar
const ROLL = 2.03, SPAN = 0.72, FALL = 0.27, EASE = 1.15, LINE = DOTS.map((_, i) => i).sort((a, b) => XS[b] - XS[a] || LEVEL[a] - LEVEL[b]).reduce((o, i) => { o.s[i] = Math.min((XS[i] - MEAN) * STEP, o.last - 21); o.last = o.s[i]; return o; }, { s: [], last: 1e4 }).s, start = (i) => LINE[i], off = (i) => ROLL + SPAN * ((END - start(i)) / 430) ** (1 / EASE);
const REST = range(N, (i) => [Math.cos(i * 2.4) * (18 + 7.4 * i), Math.sin(i * 2.4) * (12 + 6.4 * i)]);
// 4 to 5: poured again, onto the board. 6 to 8: let go, onto the scales
const TIP = (i) => 4.6 + 0.016 * OUT[i], TURN = [5, 6, 7, 8, 9, 0, 10, 1, 2, 11, 3, 4], place = (i) => TURN.indexOf(i), PAN = DOTS.map((d, i) => DOTS.slice(0, i).filter((e) => e.red === d.red).length);
const go = (i) => (place(i) < 5 ? 6.08 + 0.04 * place(i) : 7.05 + 0.04 * (place(i) - 5)), DROP = 0.5;

/** The ladle's path: from the title, away, down into the jar, around, out, and over the board. */
function ladleNow(u) {
  const key = [[0, [0, 0]], [0.12, [0, 0]], [0.5, [8, 66]], [0.7, [8, 60]], [1.2, [150, -330]], [3, [860, 230]], [3.2, [440, 660]], [3.34, [414, 940]], [3.74, [412, 940]], [3.95, [412, 642]], [4.06, [412, 636]], [4.52, [790, 985]], [4.72, [1070, 1130]], [5.05, [1420, 840]]];
  let k = 0; while (k < key.length - 2 && u > key[k + 1][0]) k++;
  const stir = phase(u, 3.32, 3.42) * (1 - phase(u, 3.64, 3.74)), at = add(P(key[k][1], key[k + 1][1], smooth(part(u, key[k][0], key[k + 1][0]))), [Math.sin((u - 3.32) * 42) * 44 * stir, 0]);
  return { at, tilt: -112 * phase(u, 0.06, 0.5) * (1 - phase(u, 1.2, 2)) - 112 * phase(u, 4.48, 4.74) - 24 * part(at[1], 700, 800) * (u > 3 && u < 4.1 ? 1 : 0) + Math.sin((u - 3.32) * 42 - 0.6) * 7 * stir, long: 300 };
}
/** A thrown dot: straight across, faster and faster down. first is how much of the drop happens at the starting speed. */
const toss = (a, b, t, first = 0) => [lerp(a[0], b[0], t), lerp(a[1], b[1], first * t + (1 - first) * t * t)];

export default {
  flow: true,
  ask: "A few honest dots can tell you a lot, or fool you badly. Watch twelve of them do both.",
  opening: { u: 0 },
  frame: [-62, -70, 144, 112], tall: [-62, -92, 128, 160],
  title: { set: { u: 0 } },
  cover: 0, thumb: 0,
  stops: [
    { stop: "Describing", say: "Line up twelve measurements by size. The point where they balance is their average.", go: 0, set: { u: 1 }, room: [0.03, 0.06, 0.97, 0.68], frame: [-262, 200, 524, 236], tall: [-172, 124, 344, 330] },
    { say: "One number always leaves something out. The average is ten, and not one dot is there.", set: { u: 2 }, frame: [-116, 240, 232, 176], tall: [-108.5, 254, 217, 210], at: "tl" },
    { stop: "Sampling", say: "A spoonful can stand for the whole jar, if you stir first. This jar is mostly red, but a dip into the top would come up mostly blue.", go: 1, set: { u: 3 }, frame: [250, 500, 340, 630], tall: [226, 480, 350, 640], at: "l" },
    { say: "Stirred, every part is like every other part. Twelve dots now give a rough but fair picture of more than two thousand.", set: { u: 4 }, frame: [282, 560, 270, 300], tall: [262, 540, 300, 330], at: "r" },
    { stop: "Relating", say: "Two things can move together for the wrong reasons. Place each dot by two measurements, and as one goes up, the other seems to follow.", go: 2, set: { u: 5 }, frame: [752, 1194, 536, 500], tall: [752, 1180, 536, 520], at: "l" },
    { say: "Split the dots by color and both lines fall. The rise came only from mixing two groups together.", set: { u: 6 }, frame: [752, 1194, 570, 496], tall: [752, 1180, 536, 520], at: "r" },
    { stop: "Deciding", say: "Evidence moves a belief. It rarely settles it. The first five dots are all red, and the scale swings hard.", go: 3, set: { u: 7 }, frame: [790, 1935, 460, 490], tall: [790, 2170, 460, 500], at: "l" },
    { say: "With all twelve in, it only leans. The jar is probably mostly red, and one more handful could change your mind.", set: { u: 8 }, frame: [790, 1961, 460, 306], tall: [796, 2192, 448, 380], at: "tl" },
  ],
  draw(g, s, env) {
    const { look, view } = env, u = s.u, near = (x0, y0, x1, y1) => view[0] < x1 && view[2] > x0 && view[1] < y1 && view[3] > y0, color = (d) => (d.red ? look.red : look.blue);
    const L = ladleNow(u), B = beamNow(u), showLadle = () => ladle(g, look, { ...L, dots: held("ladle") });
    const weigh = (red) => DOTS.reduce((a, d, i) => a + (d.red === red ? phase(u, go(i) + DROP - 0.03, go(i) + DROP + 0.12) : 0), 0), SY = env.tall ? SCALES.low : SCALES.y, S = { ...SCALES, at: [SCALES.x, SY], tilt: scalesTilt(weigh(false), weigh(true)) };
    // ---- where each dot is now
    const at = DOTS.map((d, i) => {
      if (u < leave(i)) return { in: "ladle" };
      if (u < leave(i) + LAND) return { in: "air", p: toss(inLadle(ladleNow(leave(i)), SLOT[i]), onBeam(B, d.x, LEVEL[i]), part(u, leave(i), leave(i) + LAND), 0.1) };
      if (u < off(i)) { const t = Math.max(0, u - ROLL); return { in: "beam", p: onBeam(B, MEAN + (lerp((d.x - MEAN) * STEP, start(i), smooth(t / 0.25)) + 430 * (t / SPAN) ** EASE) / STEP, LEVEL[i] * (1 - smooth(t / 0.2))) }; }
      const t = (u - off(i)) / FALL, rest = seen([...REST[i], FILL.top + 14], JAR.at);
      if (t < 1) return { in: "air", p: toss(onBeam(beamNow(off(i)), MEAN + END / STEP), rest, t, 0.2) };
      if (u < 3.72) return { in: "jar", q: [...REST[i], FILL.top + 9 - 46 * phase(u, 3.26 + 0.015 * i, 3.4 + 0.015 * i), color(d)] };
      if (u < TIP(i)) return { in: "ladle" };
      const hole = onBoard(BOARD, d.x, d.y);
      if (u < TIP(i) + 0.16) return { in: "air", p: toss(inLadle(ladleNow(TIP(i)), SLOT[i]), hole, part(u, TIP(i), TIP(i) + 0.16), 0.25) };
      if (u < go(i)) return { in: "board", p: hole };
      const v = part(u, go(i), go(i) + DROP);
      return v < 1 ? { in: "air", p: toss(hole, onPan(S, d.red ? "right" : "left", PAN[i]), v) } : { in: "pan" };
    });
    const held = (where) => { const a = Array(N).fill(null); at.forEach((q, i) => { if (q.in === where) a[SLOT[i]] = color(DOTS[i]); }); return a; }, loose = (where, o, ok = () => true) => at.forEach((q, i) => q.in === where && ok(q.p) && dot(g, look, q.p, { color: color(DOTS[i]), ...o }));

    // ---- the beam
    if (near(-330, 100, 330, 560)) {
      wedge(g, look, BEAM); beam(g, look, B);
      const gap = phase(u, 1.35, 1.8) * (1 - phase(u, 2, 2.1)); if (gap > 0) dot(g, look, onBeam(B, MEAN), { ghost: true, alpha: gap });
      loose("beam");
    }
    // ---- the jar, with the ladle moving in the middle of it
    const inJar = u > 3.1 && u < 4.2, below = (p) => u < 3.4 && u > 2 && p[1] > MOUTH;
    if (near(220, 650, 620, 1180)) jar(g, look, { ...JAR, beads: [...FILL.at(part(u, 3.36, 3.74), look.red, look.blue), ...at.filter((q) => q.in === "jar").map((q) => q.q)] }, () => { loose("air", {}, below); if (inJar) showLadle(); });
    // ---- the board and its rods
    if (near(740, 1190, 1310, 1720)) {
      board(g, look, BOARD); loose("board", { shadow: 1 });
      const grow = phase(u, 4.9, 5) * (1 - phase(u, 6.02, 6.14)), split = phase(u, 5.25, 5.85), line = (f, x0, x1) => [x0, x1].map((x) => onBoard(BOARD, x, f.y(x))), whole = line(ALL, 1, 19);
      if (grow > 0) FITS.forEach((f, k) => { const own = line(f, ...(k ? [11.2, 17.8] : [2.2, 6.9])), a = P(whole[0], own[0], split), b = P(whole[1], own[1], split); rod(g, look, a, P(a, b, u < 5.5 ? grow : 1), { color: mix(look.brass, k ? look.red : look.blue, split), alpha: u < 5.5 ? 1 : grow }); });
      if (grow > 0) loose("board");
    }
    // ---- the scales
    if (u > 5.95 && near(780, SY - 140, 1260, SY + 350)) { const pan = (red) => { const a = []; at.forEach((q, i) => { if (q.in === "pan" && DOTS[i].red === red) a[PAN[i]] = color(DOTS[i]); }); return Array.from(a); }; scales(g, look, { ...S, left: pan(false), right: pan(true) }); }
    if (!inJar) showLadle();
    loose("air", {}, (p) => !below(p));
  },
};
