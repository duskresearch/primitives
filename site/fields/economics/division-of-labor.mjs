import { clamp, hash, lerp, phase, part, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space, add3 } from "../../engine/solid.mjs";
import { cast, limb, person, tag } from "./parts.mjs";

// One bench, ten jobs. A job takes 1 beat and the walk to the next tool half a beat. Someone who does `jobs` of them in a row needs
// 2 * jobs - 1 beats for a round: 19 for all ten, 1 for a single job. The line is as fast as its longest round.
const STEP = 62, TOP = 32, BACK = 40, LAP = 19, PIN = 24, GAP = 5, ROW = 27;
const X = (i) => (i - 4.5) * STEP, X0 = X(-0.5) - 14, X1 = X(9.5) + 150;
const round = (J) => 2 * J - 1, busy = (J) => 1.5 * (J - 1) + 1; // a whole round, and the part of it before the walk back
const made = (t, J) => Math.max(0, Math.floor((t - busy(J)) / round(J) + 1e-6) + 1);
/** Where someone is on their stretch, f beats into a round: { i: place along it, work: how far the job at hand is, walk: 0 or 1 } */
function place(f, J) {
  const e = busy(J); if (f >= e) return { i: Math.max(0, (J - 1) * (1 - (f - e) / Math.max(1e-6, round(J) - e))), home: true, walk: 1, work: 0 };
  const n = Math.floor(f / 1.5), r = f - n * 1.5; return { i: Math.min(J - 1, n + smooth(clamp((r - 1) / 0.5))), n, walk: r > 1 ? 1 : 0, work: clamp(r) };
}
// ---- A day of work, to the same scale: a block of six papers in the color of each of the ten, 800 pins to a paper, and one paper of 200 pins, which is more than ten people could make alone
const COLS = 40, SHAFT = 7, WIDE = COLS * SHAFT + 8, LONG = 20 * ROW + 8, SEAM = 6, GUTTER = 44, NORTH = -165, EAST = (tall) => (tall ? 480 : 560);
/** How the six papers of a block lie, how big a block is, and where block j lies: its near right corner and its turn to come in, the one closest to the bench first. */
const lay = (tall) => { const c = tall ? 2 : 3, r = 6 / c, w = c * (WIDE + SEAM), d = r * (LONG + SEAM); return { c, r, w, d, at: (j) => ({ x: EAST(tall) - (4 - (j % 5)) * (w + GUTTER), y: NORTH - Math.floor(j / 5) * (d + GUTTER), turn: 4 - (j % 5) + (j > 4 ? 1.6 : 0) }), all: [5 * w + 4 * GUTTER, 2 * d + GUTTER] }; };
if (10 * 6 * COLS * 20 !== 48000 || COLS * 5 !== 200 || made(LAP, 10) !== 1 || made(LAP, 1) !== 19 || made(LAP, 2) !== 6) throw new Error("The numbers in the words are not the numbers in the drawing");

// ---- The camera
const cam = (yaw, pitch, yawT = yaw, pitchT = pitch) => ({ yaw, pitch, yawT, pitchT }), sight = (s, tall) => (tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch });
const box = (c, tall, pts, [t, r, b, l]) => { const w = space({ look: {} }, sight(c, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), x0 = Math.min(...x) - l, y0 = Math.min(...y) - t; return [x0, y0, Math.max(...x) + r - x0, Math.max(...y) + b - y0]; };
const shot = (c, more, pts, pad = [0, 0, 0, 0], ptsT = pts, padT = pad) => ({ set: { ...c, ...more }, frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
/** The people from job a to job b with the bench in front of them, and the whole bench with somebody at job i. */
const row = (a, b) => [[X(a) - 15, BACK, 88], [X(b) + 15, BACK, 88], [X(a) - 15, -24, 0], [X(b) + 15, -24, 0]], bench = (i) => [[X0, -22, 0], [X0, 20, TOP], [X1, -22, 0], [X1, 20, TOP], [X(i), BACK, 90]];
const sea = (tall) => [[EAST(tall), 60, 88], [EAST(tall) - lay(tall).all[0], NORTH - lay(tall).all[1], 0]];
const ONE = cam(-38, 36, -68, 40), WHEEL = cam(-18, 28, -30, 32), BACKAGAIN = cam(30, 34, 70, 38), TEN = cam(24, 30, 62, 36), HANDS = cam(-9, 60, -28, 54), TRAY = cam(-28, 35, -46, 38), SKILL = cam(14, 28, 38, 28), DAY = cam(0, 58, 0, 80), TRY = cam(-34, 36, -72, 40);
const GRIND = [[[X(1.5), -22, 0], [X(4.8), -22, 0], [X(3), BACK, 92]], [17, 0, 0, 0], [[X(2.2), -22, 0], [X(3.95), -22, 0], [X(3), BACK, 92]], [6, 0, 0, 0]];

export default {
  ask: "Why do ten people working together make more than ten people working alone?",
  opening: { ...ONE, jobs: 10, time: 0.5, sea: 0, tell: 0 },
  frame: box(ONE, false, bench(0), [0, 0, 0, 0]), tall: box(ONE, true, bench(0), [0, 0, 0, 0]),
  title: { ...shot(cam(-28, 35, -64, 38), { jobs: 1, time: 14.4 }, [], undefined, row(0, 6.6), [0, 0, 0, 0]), frame: [-190, -170, 440, 240], at: "bl" },
  beats: [
    { say: "One woman makes a pin. She pulls the wire, straightens it, cuts it, sharpens it and puts on a head. She does ten jobs with ten tools.", at: "tr", ...shot(ONE, { time: 0.5 }, bench(0)), room: [0.01, 0.1, 0.99, 0.99] },
    { say: "Here she grinds the point. Then she leaves the wheel, walks to the next tool and picks that up.", at: "tr", ...shot(WHEEL, { time: 4.9 }, ...GRIND) },
    { say: "Nine walks to the end, and one long walk back to start again. Nearly half her time goes into walking, and she has made one pin.", at: "br", ...shot(BACKAGAIN, { time: 16.6, tell: 1 }, bench(4.8), [0, 88, 0, 0], bench(4.8), [4, 88, 0, 4]), room: [0.01, 0.07, 0.99, 0.95] },
    { say: "Now ten people share the bench, and each does one job.", at: "br", ...shot(TEN, { jobs: 1, time: 0.5 }, row(0, 9), [0, 0, 0, 0], row(0, 8.6)) },
    { say: "Nobody walks. The pin does.", at: "bl", size: "l", ...shot(HANDS, { jobs: 1, time: 2.86 }, [[X(1.5), -26, 0], [X(4.5), -26, 0], [X(3), BACK, 84]], [0, 0, 0, 0], [[X(2.4), -26, 0], [X(4.2), -26, 0], [X(3), BACK, 84]]) },
    { say: "In the time she took to make one pin alone, the ten of them make nineteen. Working alone, they would have made ten.", at: "bl", ...shot(TRAY, { jobs: 1, time: 19, tell: 1 }, [[X(8), BACK, 90], [X(8), -20, 0], [X1, -20, 0]], [4, 88, 14, 0], [[X(8.6), BACK, 90], [X(8.6), -20, 0], [X1, -20, 0]], [4, 88, 14, 0]) },
    { say: "Someone who does one job all day also gets quick at it, and thinks of better tools for it.", at: "tl", ...shot(SKILL, { jobs: 1, time: 19.45 }, [...row(4.5, 7.5).slice(0, 2), [X(4.5), -24, 14], [X(7.5), -24, 14]], [4, 0, 0, 0], [...row(5.9, 7.1).slice(0, 2), [X(5.9), -24, 0], [X(7.1), -24, 0]], [4, 0, 0, 0]) },
    { say: "In 1776 Adam Smith described ten pin makers who split about eighteen jobs. Alone and untrained, he thought, none could make 20 pins a day. Together they made 48,000, all drawn here, a tenth in each color.", at: "tl", ...shot(DAY, { jobs: 1, time: 19.45, sea: 1 }, sea(false), [70, 0, 0, 0], sea(true), [0, 80, 60, 80]), tallRoom: [0, 0.25, 1, 0.94] },
    { say: "This man never leaves the wheel. With nobody walking or changing tools, all ten spend the whole day on pins, and practice makes every job quicker.", at: "tr", ...shot(WHEEL, { jobs: 1, time: 22.4 }, ...GRIND) },
  ],
  play: { say: "Drag the end of the red strip to give her fewer jobs, and others take over the rest. Press Work, and try to get more than six pins.", at: "bl", ...shot(TRY, { jobs: 5, time: 19, tell: 1 }, bench(0), [0, 80, 4, 0], bench(0), [0, 70, 4, 0]) },
  handles: [{ key: "jobs", from: 10, min: 1, max: 10, step: 1, glide: true, label: "Jobs done by the woman in red", value: (s) => `She does ${Math.round(s.jobs)} of the ten jobs, and the bench makes ${made(LAP, Math.round(s.jobs))} pins`, at: (s, env) => space({ look: {} }, sight(s, env.tall)).p([X(s.jobs - 0.5), -20, TOP - 5]) }],
  buttons: [{ name: "work", label: "Work", from: 10, lasts: 9, says: (s) => { const n = made(LAP, Math.round(s.jobs)); return `The work is done, and ${n === 1 ? "one pin is" : `${n} pins are`} stuck in the paper`; } }],
  thumb: 0, strip: [1, 4, 6, 8],
  draw(g, s, env) {
    const { look, tall, since } = env, w = space(g, sight(s, tall)), J = s.jobs, t = since.work < 1e6 ? LAP * clamp(since.work / 9) : s.time, P = round(J), e = busy(J);
    const steel = look.silver, stone = shade(look.paper, -0.2), white = shade(look.silver, 0.45);
    const coats = [look.red, look.blue, look.wheat, stone, look.copper, shade(look.blue, 0.25), shade(look.blue, -0.35), shade(look.paper, -0.02), shade(look.silver, -0.15), shade(look.wheat, -0.25)], hats = ["scarf", "straw", "none", "bowler", "scarf", "none", "straw", "scarf", "none", "bowler"];
    // ---- a pin on its way: 0 a crooked wire, 10 finished. at: its middle, turn: 0 lies along the bench
    const pin = (p, stage, turn = 0, layer = 4) => w.paint(p, () => {
      const st = clamp(stage, 0, 10), len = lerp(PIN + 18, PIN, phase(st, 2.4, 2.9)), bend = 3.6 * (1 - phase(st, 1.1, 1.9)), tip = phase(st, 3.2, 3.9) * 7, head = phase(st, 7.2, 7.8), col = mix(look.gold, white, phase(st, 8.2, 8.9)), c = Math.cos(turn), n = Math.sin(turn), q = (u, v = 0) => w.p([p[0] + u * c - v * n, p[1] + u * n + v * c, p[2]]), a = -len / 2, b = len / 2, r = 0.95, fat = lerp(5.4, 3.5, head);
      const body = range(15, (i) => { const u = lerp(a, b - tip, i / 14); return q(u, bend * Math.sin(u * 0.42)); }), sh = body.map(([x, y]) => [x + 1.2, y + 1.6]);
      g.line(sh, { stroke: look.shadow, thick: 2 * r, alpha: 0.4 }).line(body, { stroke: look.edge, thick: 2 * r + 1.6 * g.px, cap: "round" });
      const T = [q(b - tip, r), q(b, 0.12), q(b, -0.12), q(b - tip, -r)]; if (tip > 0.1) g.poly(T, { fill: col, stroke: look.edge, width: 0.8 });
      g.line(body, { stroke: col, thick: 2 * r, cap: "round" }).line(body.map(([x, y]) => [x - 0.2, y - 0.4]), { stroke: shade(col, 0.55), thick: 0.6 });
      if (st > 5) { const slide = lerp(-13, 0, head), k = phase(st, 5, 5.9), m = lerp(11, 3.2, phase(st, 6.2, 6.9)); g.line([q(a + slide - m * k * 0.5), q(a + slide + m * k * 0.5)], { stroke: look.edge, thick: fat * Math.min(1, k * 3) + 1.4 * g.px }).line([q(a + slide - m * k * 0.5), q(a + slide + m * k * 0.5)], { stroke: col, thick: fat * Math.min(1, k * 3) }); if (k > 0.3) g.line([q(a + slide - m * k * 0.5, 1), q(a + slide + m * k * 0.5, 1)], { stroke: shade(col, 0.5), thick: 1.1 }); }
    }, { layer });
    // ---- the bench: planks, legs, and a strip along the front in the color of whoever works there
    const x0 = X0, x1 = X1, mid = (x0 + x1) / 2; cast(w, [[x0, -20, TOP], [x1, -20, TOP], [x1, 20, TOP], [x0, 20, TOP], [x0, -20, 0], [x1, -20, 0], [x1, 20, 0]]);
    for (const x of [x0 + 12, X(3), X(6.5), x1 - 12]) w.box({ at: [x, 14, 0], size: [8, 7, TOP - 6], color: shade(look.wood, -0.3), layer: 1 }).box({ at: [x, -14, 0], size: [8, 7, TOP - 6], color: shade(look.wood, -0.12), layer: 1.1 });
    w.box({ at: [mid, 0, TOP - 9], size: [x1 - x0, 40, 9], color: look.wood, layer: 1.2 });
    w.paint([mid, 0, TOP], () => { for (const y of [-7, 7]) g.line([w.p([x0, y, TOP]), w.p([x1, y, TOP])], { stroke: shade(look.wood, -0.45), width: 0.8 }); for (let i = 0; i < 26; i++) { const x = lerp(x0 + 10, x1 - 50, i / 26), y = [-14, 0, 13][i % 3]; g.line([w.p([x, y, TOP]), w.p([x + 34, y + 1.4, TOP])], { stroke: shade(look.wood, -0.25), width: 0.7, alpha: 0.7 }); } }, { layer: 1.3 });
    for (let j = 9; j >= 0; j--) { const a = Math.min(10, j * J), b = Math.min(10, (j + 1) * J); if (b - a > 0.004) w.paint([X((a + b) / 2), -20, TOP], () => { const xa = X(a - 0.5) + 1, xb = X(b - 0.5) - 1; if (xb <= xa) return; const c = coats[j], q = (x, z) => w.p([x, -20.2, z]); g.poly([q(xa, TOP - 8.2), q(xb, TOP - 8.2), q(xb, TOP - 0.6), q(xa, TOP - 0.6)], { fill: shade(c, -0.06), stroke: look.edge, width: 1 }).line([q(xa + 1, TOP - 1.4), q(xb - 1, TOP - 1.4)], { stroke: shade(c, 0.4), width: 1 }); }, { layer: 1.4 }); }
    // ---- ten tools
    const o = (i, dx, y, z = 0) => [X(i) + dx, y, TOP + z], L = { layer: 2 };
    w.cylinder({ at: o(0, -8, 8, 12), r: 12, h: 3, axis: "x", color: look.wood, ...L }).cylinder({ at: o(0, -5, 8, 12), r: 9.5, h: 10, axis: "x", color: look.gold, lines: 2, ...L }).cylinder({ at: o(0, 5, 8, 12), r: 12, h: 3, axis: "x", color: look.wood, ...L });
    w.box({ at: o(1, 0, 5), size: [38, 12, 3], color: shade(look.wood, 0.25), ...L }); range(6, (k) => w.cylinder({ at: o(1, -15 + k * 6, k % 2 ? 7.5 : 2.5, 3), r: 1.3, h: 7, color: steel, layer: 2.1 }));
    w.box({ at: o(2, 6, 7), size: [22, 12, 5], color: shade(steel, -0.35), ...L }).box({ at: o(2, 6, 7, 5), size: [3, 16, 14], color: steel, layer: 2.1 }).tube({ points: [o(2, 6, 12, 18), o(2, 10, 16, 26), o(2, 18, 17, 30)], r: 2, color: look.wood, layer: 2.2 });
    const wheel = (i, r, c) => { w.box({ at: o(i, 0, 9), size: [r * 1.7, 12, 5], color: shade(look.wood, -0.1), ...L }).cylinder({ at: o(i, 0, 12, r + 3), r, h: 7, axis: "y", color: c, layer: 2.1 }).cylinder({ at: o(i, 0, 12, r + 3), r: 2.4, h: 9, axis: "y", color: steel, layer: 2.2 }); };
    wheel(3, 14, stone); wheel(4, 10, look.wheat);
    for (const [i, r] of [[3, 14], [4, 10]]) w.paint([X(i) - r, 10, TOP], () => range(44, (n) => g.circle(w.p([X(i) - r - 1 + 20 * (hash(n, i) - 0.5) * hash(n, i + 5), 9 + 13 * (hash(n, i + 9) - 0.5), TOP]), 0.22 + 0.26 * hash(n, i + 2), { fill: shade(look.gold, 0.1) })), { layer: 1.9 }); // brass dust
    for (const k of [-15, 13]) w.box({ at: o(5, k, 7), size: [4, 9, 12], color: look.wood, ...L }); w.cylinder({ at: o(5, -13, 7, 8), r: 3.6, h: 24, axis: "x", color: look.gold, lines: 1, layer: 2.1 });
    w.cylinder({ at: o(6, 6, 7), r: 11, h: 6, inner: 9, color: look.blue, ...L }); range(7, (k) => w.sphere({ at: o(6, 6 + 5.4 * Math.cos(k * 1.05), 7 + 5.4 * Math.sin(k * 1.05), 4), r: 2, color: look.gold, layer: 2.1 }));
    w.box({ at: o(7, 5, 8), size: [18, 11, 8], color: shade(steel, -0.4), ...L }).cylinder({ at: o(7, -2, 8, 12), r: 1.7, h: 24, axis: "x", color: shade(look.wood, 0.3), layer: 2.1 }).box({ at: o(7, -2, 8, 8), size: [7, 11, 8], color: steel, layer: 2.2 });
    w.cylinder({ at: o(8, 3, 7), r: 12, h: 13, inner: 10.4, color: look.copper, ...L }).paint(o(8, 3, 7, 10), () => { const c = w.p(o(8, 3, 7, 11)); g.ellipse(c, 10, 5.7, { fill: white, stroke: look.edge, width: 0.7 }); }, { layer: 2.1 });
    w.cylinder({ at: o(9, 2, 16, 8), r: 8, h: 26, axis: "y", color: look.blue, ...L });
    // ---- the paper the pins are stuck in, and the pins in it
    const slot = (k) => [X(10.05) + 6 + k * GAP, 0, TOP + 1.4], M = made(t, J), last = clamp((t - (e + (M - 1) * P)) / 0.6), pw = 20 * GAP + 8, px0 = slot(0)[0] - 6, done = Math.min(M, 20);
    w.paint([px0, 0, TOP], () => { const q = (x, y) => w.p([x, y, TOP + 0.8]); g.with({ at: [1.5, 2.5] }, () => g.poly([q(px0, -17), q(px0 + pw, -17), q(px0 + pw, 17), q(px0, 17)], { fill: look.shadow, alpha: 0.4 })); g.poly([q(px0, -17), q(px0 + pw, -17), q(px0 + pw, 17), q(px0, 17)], { fill: look.blue, stroke: look.edge, width: 1.1 }); for (const y of [-6, 6]) g.line([q(px0 + 1, y), q(px0 + pw - 1, y)], { stroke: shade(look.blue, 0.35), thick: 1.8 }); }, { layer: 2 });
    for (let k = 0; k < done; k++) { const u = k === M - 1 ? smooth(last) : 1, a = [X(10) - 12, -9, TOP + 1.4], b = slot(k); pin([lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u) + 16 * u * (1 - u) * 4 * 0.5], 10, (-Math.PI / 2) * u, 3); }
    // ---- the people, each on their own stretch, and the piece in front of each
    const f0 = ((t % P) + P) % P, crew = range(10, (j) => j).filter((j) => j * J < 60);
    for (const j of crew) {
      const a = j * J, idle = a > 9.02, span = Math.min(J, Math.max(1, 10 - a)), f = f0, h = place(f, J), i = Math.min(h.i, span - 1), wait = h.i > span - 0.99 && !h.home, x = X(a + i + 14 * smooth(clamp((a - 9) / 1))) + 1, y = BACK, hop = h.walk && !wait && J > 1.01 ? Math.abs(Math.sin(x / 9)) * 2.4 : 0, dir = h.walk && !wait && J > 1.01 ? (h.home ? -1 : 1) : 0;
      // at the two wheels both hands hold the pin with its point against the rim
      const job = a + (h.n ?? 0), at = Math.round(job), gr = at === 3 ? 14 : 10, hold = idle || h.walk || (at !== 3 && at !== 4) ? 0 : clamp(1 - 8 * Math.abs(job - at)) * phase(h.work, 0.03, 0.24) * (1 - phase(h.work, 0.54, 0.72)), rim = [X(at) - gr, 14, TOP + gr + 3], to = (p, q) => p.map((v, n) => lerp(v, q[n], hold));
      const beat = h.walk ? 0 : Math.sin(h.work * TAU * 2) * 2.2, up = h.walk && !wait ? 10 : 3, L1 = to([x + 10 - (idle ? 0 : 1), -2 + beat * 0.6, TOP + up], [rim[0] - 11, 12, rim[2]]), R1 = to([x - 10, -2 - beat * 0.6, TOP + up + Math.max(0, beat)], [rim[0] - 20, 12, rim[2]]), away = idle && a > 9.9, reach = away ? [null, null] : [L1, R1], k = 1, coat = coats[j];
      person(w, look, { at: [x, y, hop], coat, hat: hats[j], hatColor: j === 0 ? look.paper : undefined, apron: j === 7 ? look.copper : j % 3 === 1 ? shade(look.paper, -0.05) : undefined, face: -90 + dir * 26, reach });
      if (!away) { const F = [Math.cos(rad(-90 + dir * 26)), Math.sin(rad(-90 + dir * 26))], S = [F[1], -F[0], 0]; [1, -1].forEach((q, n) => { const hand = reach[n ? 0 : 1], sh = add3(add3([x, y, hop], S, q * 11.4), [0, 0, 1], 50), el = add3(add3(range(3, (c) => (sh[c] + hand[c]) / 2), [0, 0, 1], -5), S, q * 2.5), pts = range(13, (m) => { const u = m / 12; return range(3, (c) => lerp(lerp(sh[c], el[c], u), lerp(el[c], hand[c], u), u)); }); limb(w, { points: pts, r: 3.5, color: shade(coat, -0.04), ball: 4.7, layer: 3.5 }); w.sphere({ at: hand, r: 4, color: shade(look.wheat, 0.42), gloss: 0.2, layer: 3.6 }); }); }
      if (idle) continue;
      // the piece: worked on, carried to the next tool, and passed on at the end of the stretch
      const eEnd = 1.5 * (span - 1) + 1, pass = part(f, eEnd - 0.28, eEnd), stage = f >= eEnd ? a + span : a + (h.n ?? 0) + h.work + (h.walk && !wait ? 0 : 0), px = pass > 0 ? lerp(a + span - 1, a + span, smooth(pass)) : a + i; if (a + span > 9.99 && pass >= 1) continue;
      pin(to([X(px) + (px > 9 ? -12 * (px - 9) : 0), -9, TOP + 1.4 + (h.walk && pass === 0 ? 9 * Math.sin(Math.PI * clamp(((f % 1.5) - 1) / 0.5)) : 0)], [rim[0] - PIN / 2 + 0.6, 14, rim[2]]), stage, 0, 3.55);
    }
    // ---- a day of work: the papers slide in from below the page and lie down in front of the bench
    if (s.sea > 0.001) {
      const v = env.view, paper = (x, y, rows, c) => {
        const D = rows * ROW + 8, m = w.p([x, y, 0]); if (m[0] + WIDE < v[0] || m[0] - WIDE > v[2] || m[1] + D < v[1] || m[1] - D > v[3]) return;
        w.decal([x, y, 0.4], [1, 0, 0], [0, -1, 0], (h) => {
          const k = h.ctx, a = -WIDE / 2, b = -D / 2, go = (thick, col) => { k.lineWidth = thick; k.strokeStyle = col; k.stroke(); };
          h.rect(a + 5, b + 6, WIDE, D, { fill: look.shadow, alpha: 0.35 }).rect(a, b, WIDE, D, { fill: c, stroke: look.edge, width: 0.8 }); k.lineCap = "butt";
          const down = (thick, col = white, dx = 0) => { k.beginPath(); for (let i = 0; i < COLS; i++) { const X = a + 4 + SHAFT * (i + 0.5); k.moveTo(X + dx, b + 5.5); k.lineTo(X + dx, -b - 5.5); } go(thick, col); }, over = (dy, thick, col) => { k.beginPath(); for (let r = 0; r < rows; r++) { const Y = b + 4 + ROW * (r + 0.5) + dy; k.moveTo(a + 1, Y); k.lineTo(-a - 1, Y); } go(thick, col); };
          // heads, then the paper between them with its two folds, then the shafts, then the gap before the next row
          down(4.6); over(2.4, ROW - 4.2, c); for (const y of [-5, 6]) over(y, 2, shade(c, 0.35)); down(1.6, shade(c, -0.5), 1.7); down(1.9); over(ROW / 2, 3, c);
        }, { layer: -3 });
      };
      const L = lay(tall), deep = L.all[1] + 420, pale = [3, 7, 8];
      range(10, (j) => {
        const { x, y, turn } = L.at(j), a = turn * 0.092, k = phase(s.sea, a, a + 0.48); if (k <= 0) return;
        const dye = mix(coats[j], look.edge, pale.includes(j) ? 0.42 : 0.16);
        range(6, (i) => paper(x - (L.c - 1 - (i % L.c) + 0.5) * (WIDE + SEAM), y - (Math.floor(i / L.c) + 0.5) * (LONG + SEAM) - deep * (1 - k), 20, mix(dye, look.edge, ((i * 5 + j) % 3) * 0.05)));
      });
      const k = phase(s.sea, 0.3, 0.95), few = [-545, 10 + 700 * (1 - k)]; paper(...few, 5, mix(look.wood, look.edge, 0.25));
      const p = w.p([few[0] - WIDE / 2, few[1], 0]); g.label("fewer than 200, alone", [p[0] - 12 * g.px, p[1]], { size: 15, bold: true, alpha: phase(s.sea, 0.8, 1), anchor: "end" });
    }
    // a tag with the number of pins drops onto the corner of the bench from off the page
    if (s.tell > 0.01) { const p = [X1 - 1, -20.5, TOP - 3], q = w.p(p); tag(w, look, { at: [p[0], p[1], p[2] + ((1 - s.tell) ** 2 * (q[1] - env.view[1] + 60)) / Math.cos(rad(sight(s, tall).pitch))], text: done, size: 34 }); }
    w.done();
  },
  notes: {
    answer: "Someone who makes a whole pin alone keeps stopping to put down one tool and walk to the next. When ten people share the jobs, each stays with one tool and the pin moves instead. Nobody loses time changing jobs, and each person gets very quick at one of them. Splitting a job like this is called division of labor.",
    meet: [["A 20 pound note", "From 2007 to 2022 the back of the Bank of England's 20 pound note showed Adam Smith beside the workers of a pin factory."], ["Cars", "In 1913 Ford began to move the car past the workers. Putting together a Model T went from more than 12 hours to about 90 minutes."], ["Restaurant kitchens", "One cook grills, one makes sauces and one does desserts, so twenty dinners can leave the kitchen together."], ["Your own body", "Red blood cells carry oxygen and nerve cells carry signals. Neither could do the other's job."]],
    number: ["4,800", "Pins a day for each of the ten people in the workshop Adam Smith described. He thought that one untrained person alone could not make 20."],
    about: { name: "Division of labour", wiki: "https://en.wikipedia.org/wiki/Division_of_labour" }, see: ["economics/comparative-advantage", "economics/diminishing-returns"],
  },
};
