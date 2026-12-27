// Four cylinders in a row, at night, over a roll of paper. Each push scorches a mark under its own cylinder, as wide as the push is hard. Blank paper is time when nobody pushes.
// The marks, the shape of the crank and the uneven speed of the wheel all come from two numbers: the crank's angle, and the gap between one push and the next.
import { TAU, clamp, hash, lerp, mod, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { ENGINE, conrod, near, piston, pistonAt, slab, throwOf, turned } from "./parts.mjs";

const E = ENGINE, PLACE = [0, 3, 1, 2], ORDER = [1, 3, 4, 2], yOf = (i) => (i - 1.5) * E.pitch, FLOOR = -104, NIB = 64, PER = 170 / 180, WIDE = 186, ROLL = { x: 846, r: (720 * 170) / 180 / (2 * TAU) }, U = [0, 1, 0], Z = [0, 0, 1]; // PLACE: when each cylinder's turn comes. PER: millimeters of paper for one degree of the crank.
// ---- The push. Burning gas presses hardest at the top and weakens as it spreads. What reaches the crank also depends on how far the crank has turned.
const TOP = pistonAt(0), ROOM = (2 * E.throwR) / 9, press = (d) => (ROOM / (ROOM + TOP - pistonAt(rad(d)))) ** 1.3, arm = (d) => (pistonAt(rad(d - 0.5)) - pistonAt(rad(d + 0.5))) / rad(1);
const raw = (d) => (d <= 0 || d >= 180 ? 0 : press(d) * arm(d)), PEAK = Math.max(...range(180, raw)), push = (d) => raw(d) / PEAK, squeeze = (d) => (d <= 540 || d >= 720 ? 0 : -0.32 * push(720 - d)), effort = (d) => push(d) + squeeze(d);
const STEPS = 240, cache = new Map();
/** How the crank's angle goes with time over two turns, when the four pushes come `gap` degrees apart and `all` says how much the other three join in. Same wheel, same load on every setting. */
function pace(gap, all) {
  const key = Math.round(gap * 4) + "/" + Math.round(all * 50); if (cache.has(key)) return cache.get(key);
  const sum = range(STEPS, (k) => PLACE.reduce((s, p) => s + (p ? all : 1) * effort(mod((k / STEPS) * 720 - p * gap, 720)), 0)), mean = sum.reduce((a, b) => a + b, 0) / STEPS; let e = 0; const en = [0, ...sum.map((v) => (e += v - mean))], av = en.reduce((a, b) => a + b, 0) / en.length;
  const speed = en.map((v) => Math.sqrt(clamp(1 + (v - av) * STIFF, 0.09, 6))); let t = 0; const T = [0, ...range(STEPS, (k) => (t += 2 / (speed[k] + speed[k + 1])))].map((v) => v / t);
  if (cache.size > 400) cache.clear(); cache.set(key, T); return T;
}
const STIFF = 0.0185;
const angleAt = (u, T) => { const f = mod(u, 1); let lo = 0, hi = STEPS; while (hi - lo > 1) { const m = (lo + hi) >> 1; T[m] <= f ? (lo = m) : (hi = m); } return (Math.floor(u) + (lo + (f - T[lo]) / (T[hi] - T[lo])) / STEPS) * 720; };
const LAP = 5.4, HOLD = 720, RUN = 2 * LAP;
/** Degrees the crank has turned. Running: the clock drives it. Held: it stands with one whole round of marks on the paper. */
function now(s, env) {
  const T = pace(s.gap, s.all), since = env.since?.run, u = Number.isFinite(since) ? clamp(since / RUN) : 0, own = Number.isFinite(since) ? angleAt(2 * lerp(u, smooth(u), 0.5), T) : 0;
  const free = mod(angleAt((env.t ?? 0) / LAP + s.off, T) + 360, 720) - 360; return HOLD + lerp(0, free, phase(s.run, 0.4, 0.6)) + own;
}
const VIEW = (s) => ({ yaw: s.yaw, pitch: s.pitch }), flat = (s) => space({ look: { ink: "#000", edge: "#000" } }, VIEW(s)), FAT = 62;
const gripAt = (s, env) => flat(s).p([NIB + mod(now(s, env) - s.gap - FAT, 720) * PER, yOf(2), FLOOR]);

/** The roll of paper and what is printed on it. */
function paper(w, look, A, s) {
  const { g } = w, L = near(w, [0, 330, 0]), sheet = [[-30, -WIDE], [ROLL.x, -WIDE], [ROLL.x, WIDE], [-30, WIDE]], O = [0, 0, FLOOR], X = [1, 0, 0], tone = shade(look.cream, -0.03);
  const run = A * PER, wood = (y0, y1, r, c, o = {}) => turned(w, { at: [ROLL.x, 0, FLOOR - ROLL.r], profile: [[0, y0], [r, y0], [r, y1], [0, y1]], color: c, gloss: 0.2, layer: L - 0.4, ...o });
  wood(WIDE + 3, WIDE + 15, 72, look.tan); wood(-WIDE, WIDE, ROLL.r, look.cream, { layer: L - 0.2 }); wood(-WIDE - 15, -WIDE - 3, 72, look.tan, { layer: L + 0.6, mark: { turn: run / ROLL.r, half: 0.16, bands: [0, 1] } }); wood(-WIDE - 30, -WIDE - 15, 16, look.brass, { layer: L + 0.7 });
  w.decal(O, U, X, () => {
    const at = (x, y) => [y, x], page = sheet.map(([x, y]) => at(x, y));
    g.poly(page, { fill: g.linear([0, -30], [0, ROLL.x], [[0, shade(tone, -0.5)], [0.13, shade(tone, -0.12)], [0.3, tone], [0.9, tone], [1, shade(tone, -0.1)]]), stroke: look.edge, width: 1.2 });
    const ink = mix(look.cream, look.enamel, 0.5), k = 1 - s.merge;
    for (let i = 0; i < 5; i++) if (i === 0 || i === 4 || k > 0) g.line([at(0, (i - 2) * E.pitch), at(ROLL.x, (i - 2) * E.pitch)], { stroke: ink, width: 1.1, alpha: i % 4 ? 0.7 * k : 0.7 });
    for (let n = Math.floor((A - 900) / 180); n <= A / 180; n++) { const x = NIB + (A - n * 180) * PER; if (x > -20 && x < ROLL.x) g.line([at(x, -2 * E.pitch), at(x, 2 * E.pitch)], { stroke: ink, width: mod(n, 4) ? 0.8 : 1.6, alpha: 0.55 }); } // one line for every half turn
    for (let j = Math.floor(A / 20) - 48; j <= A / 20; j++) for (const y of [-WIDE + 6, WIDE - 6]) { const x = NIB + (A - j * 20) * PER; if (x > -25 && x < ROLL.x - 3) g.rect(y - 2.6, x - 3.4, 5.2, 6.8, { r: 1.6, fill: shade(look.night, 0.05) }); }
    const seen = NIB + s.show * 800, last = Math.floor(A / 720);
    for (let n = last - 2; n <= last + 1; n++) for (let i = 0; i < 4; i++) {
      const bang = n * 720 + PLACE[i] * s.gap, reach = i ? seen : ROLL.x, y0 = lerp(yOf(i), 0, s.merge), xs = (d) => NIB + (A - bang - d) * PER; if (xs(0) < NIB || xs(180) > Math.min(reach, ROLL.x)) continue;
      const lo = clamp((A - bang - (ROLL.x - NIB) / PER), 0, 180), from = clamp(A - bang - (reach - NIB) / PER, lo, 180), to = clamp(A - bang, 0, 180); if (to - from < 1) continue;
      const side = (sg) => range(41, (q) => { const d = lerp(from, to, (q / 40) ** 1.7); return at(xs(d), y0 + sg * 40 * push(d)); }), shape = [...side(-1), ...side(1).reverse()], c0 = at(xs(0), y0), c1 = at(xs(180), y0);
      g.poly(shape, { fill: g.linear(c0, c1, [[0, shade(look.hot, -0.38)], [0.12, shade(look.hot, -0.1)], [0.4, look.hot], [1, mix(look.hot, look.cream, 0.35)]]), stroke: shade(look.hot, -0.55), width: 1.1 });
      if (to > 50 && from < 14) g.type(String(i + 1), at(xs(27), y0), 34, { weight: 700, base: "middle", fill: look.edge, alpha: phase(to, 50, 75) * (1 - phase(from, 4, 14)) });
    }
  }, { layer: L });
}

/** The block, cut open down the middle. up: how far it has been lifted off. */
function block(w, look, up, cyl) {
  const { g } = w, L = near(w, [0, 300, 0]), H = 196, out = [[-H, -84], [-H + 12, -96], [H - 12, -96], [H, -84], [H, 296], [H - 12, 308], [-H + 12, 308], [-H, 296]], face = mix(look.enamel, look.cream, 0.2), deep = shade(look.enamel, -0.55), e = { stroke: look.edge, width: 1.1 };
  slab(w, { at: [-E.deep, 0, up], u: U, v: Z, shape: out, h: E.deep, color: look.enamel, layer: L, cap: face });
  w.decal([0.05, 0, up], U, [0, 0, -1], () => {
    const D = (q) => q.map(([y, z]) => [y, -z]); g.hatch(D(out), { gap: 9, stroke: shade(face, -0.2), width: 0.7 }).line([D([[-H, 213]]).concat(D([[H, 213]])), D([[-H, 272]]).concat(D([[H, 272]]))], { stroke: look.edge, width: 1.1 });
    g.poly(D([[-H, 272], [H, 272], [H, 296], [H - 12, 308], [-H + 12, 308], [-H, 296]]), { fill: shade(look.enamel, 0.06), ...e }).type("FIRING ORDER  1 · 3 · 4 · 2", [0, -283], 17, { weight: 700, track: 2.4, fill: mix(look.enamel, look.cream, 0.72) });
    for (const c of cyl) {
      const y = c.y, r = E.r; g.poly(D([[y - 38, -78], [y + 38, -78], [y + 38, 44], [y + r, 62], [y - r, 62], [y - 38, 44]]), { fill: g.linear([0, 78], [0, -62], [[0, shade(deep, -0.3)], [1, deep]]), ...e });
      const wall = shade(look.steel, -0.35), bore = D([[y - r, 62], [y - r, 200], [y - 20, 213], [y + 20, 213], [y + r, 200], [y + r, 62]]); g.poly(bore, { fill: g.linear([y - r, 0], [y + r, 0], [[0, shade(wall, -0.5)], [0.3, wall], [0.6, shade(wall, 0.2)], [1, shade(wall, -0.5)]]), ...e });
      const room = D([[y - r + 0.8, c.crown], [y - r + 0.8, 200], [y - 20, 212.4], [y + 20, 212.4], [y + r - 0.8, 200], [y + r - 0.8, c.crown]]);
      if (up < 5 && c.crown < 211) g.poly(room, { fill: mix(deep, look.enamel, 0.5), alpha: 0.55 }).poly(room, { fill: g.linear([0, -213], [0, -c.crown + 14], [[0, mix(look.cream, look.hot, 0.2)], [0.35, mix(look.cream, look.hot, 0.75)], [1, shade(look.hot, -0.15)]]), alpha: clamp(c.fire * 1.25) });
      g.rect(y - 5, -262, 10, 51, { fill: g.linear([y - 5, 0], [y + 5, 0], [[0, shade(look.cream, -0.1)], [0.4, look.cream], [1, shade(look.cream, -0.35)]]), ...e }).rect(y - 9, -232, 18, 12, { fill: look.brass, ...e }).rect(y - 6, -220, 12, 9, { fill: shade(look.steel, -0.1), ...e }).line([[y, -211], [y, -207]], { stroke: look.edge, thick: 2.4 });
      g.line([[y, -256], [y, -272]], { stroke: look.edge, thick: 8, cap: "butt" }).line([[y, -256], [y, -272]], { stroke: shade(look.rubber, 0.1), thick: 5, cap: "butt" });
    }
  }, { layer: L + 0.01 });
}

const N = { flood: "night" };
export default {
  ask: "Four cylinders push on one crank. Why don't they all push at once?",
  live: true, still: 0.001,
  // off sets where in the cycle each screen starts. The clock moves on a little from one screen to the next, so the numbers fall as the page goes on.
  opening: { gap: 180, all: 1, show: 1, merge: 0, up: 0, run: 1, off: 0.045, yaw: -62, pitch: 34 },
  frame: [-220, -330, 800, 860], tall: [-215, -340, 560, 900],
  title: { ...N, set: {}, frame: [-215, -322, 560, 600], tall: [-215, -345, 520, 760], at: "bl", room: [0.5, 0.06, 1.07, 1.08] },
  beats: [
    { ...N, say: "Burning fuel shoves a piston down, and the crank turns. The paper rolling out below records the shove. The wider the mark, the harder the push.", at: "l", set: { all: 0, show: 0, off: -0.055 }, frame: [-225, -230, 270, 400], tall: [-225, -260, 250, 420] },
    { ...N, say: "Then this cylinder has to blow out the smoke, refill and squeeze. That is three strokes without a push, and three blank stretches of paper.", at: "l", set: { all: 0, show: 0, off: 0.71 }, frame: [-215, -170, 800, 720], tall: [-215, -320, 620, 940] },
    { ...N, say: "Give it three partners and fire all four together. The shove is four times as hard, but the blank is as long as before. The wheel leaps ahead, then slows.", at: "l", set: { gap: 0, off: 0.58 } },
    { ...N, say: "So they take turns, half a turn of the crank apart. As one push dies away the next one starts, and the wheel keeps an even speed.", at: "l", set: { off: 0.46 } },
    { ...N, say: "Read the marks from the bottom up: 1, 3, 4, 2.", size: "l", at: "r", set: { off: 0.33, yaw: -86, pitch: 74 }, frame: [-175, 180, 420, 610], tall: [-200, 140, 460, 680] },
    { ...N, say: "The crank decides the order. Pistons 1 and 4 move as a pair, and so do 2 and 3. When 1 has finished its push, 4 is at the bottom too. Only 2 or 3 is at the top, ready to fire.", at: "tl", set: { up: 1300, off: 0.465, yaw: -56, pitch: 15 }, frame: [-190, -235, 420, 340], tall: [-178, -238, 345, 440] },
    { ...N, say: "Now slide the marks into one line. Each push starts as the last one ends, so the wheel never coasts for long. Fired together, they would make the car leap and slow, leap and slow.", at: "l", set: { merge: 1, off: 0.073, yaw: -70, pitch: 44 }, frame: [-190, -20, 560, 700], tall: [-190, -120, 520, 860] },
  ],
  play: { ...N, say: "Drag mark 3 toward mark 1 and the crank twists to match. Then run it. Try to make the wheel jerk as hard as it can.", at: "l", set: { run: 0, merge: 0, yaw: -62, pitch: 34 }, frame: [-215, -312, 740, 805], tall: [-215, -345, 620, 980], buttons: "left" },
  handles: [{ key: "gap", min: 0, max: 180, label: "Degrees the crank turns from one push to the next", from: 8, value: (s) => (s.gap < 2 ? "All four cylinders push at the same moment" : s.gap > 178 ? "One push every half turn of the crank, with hardly a gap" : `One push every ${Math.round(s.gap)} degrees of the crank, then a long blank`), at: gripAt, drag: ([x, y], s, env) => { const w = flat(s), a = w.p([0, yOf(2), FLOOR]), b = w.p([100, yOf(2), FLOOR]), d = [b[0] - a[0], b[1] - a[1]], X = (100 * ((x - a[0]) * d[0] + (y - a[1]) * d[1])) / (d[0] ** 2 + d[1] ** 2); return clamp(now(s, env) - FAT - (X - NIB) / PER, 0, 180); } }],
  buttons: [{ name: "run", label: "Run it", from: 8, lasts: RUN, says: (s) => (s.gap > 150 ? "The wheel makes four turns at an almost even speed" : "The wheel leaps ahead at every bunch of pushes and slows down in every blank") }],
  draw(g, s, env) {
    const { look } = env, w = space(g, VIEW(s)), A = now(s, env), up = s.up, G = near(w, [0, 0, 0]);
    const cyl = range(4, (i) => { const deg = mod(A - PLACE[i] * s.gap, 720), a = rad(A - PLACE[i] * s.gap), z = pistonAt(a), on = i ? s.all : 1; return { i, y: yOf(i), a, z, crown: z + E.crown, fire: on * (deg < 200 ? phase(deg, -1, 5) * clamp(1 - deg / 185) ** 1.2 : 0) }; });
    // the wheel on the far end, behind everything
    turned(w, { at: [0, 232, 0], profile: [[0, -14], [40, -14], [44, -8], [96, -8], [100, -14], [126, -14], [128, -12], [128, 14], [0, 14]], color: shade(look.steel, -0.08), gloss: 0.4, layer: near(w, [0, 420, 0]), width: 1.3, mark: { turn: rad(A) + 0.9, half: 0.13, bands: [2, 3, 4, 5, 6] }, ticks: [{ n: 60, turn: rad(A), bands: [6], alpha: 0.8 }] });
    paper(w, look, A, s);
    // firelight on the paper
    if (up < 5) for (const c of cyl) if (c.fire > 0.02) w.paint([0, c.y, 0], () => g.glow(w.p([70, c.y, FLOOR]), 120, look.hot, 0.35 * c.fire), { layer: near(w, [0, 330, 0]) + 0.3 });
    if (up < 1290) block(w, look, up, cyl);
    const rod = (y0, y1) => turned(w, { at: [0, y0, 0], profile: [[0, 0], [24, 0], [24, y1 - y0], [0, y1 - y0]], color: look.steel, gloss: 0.5, layer: near(w, [0, (y0 + y1) / 2, 0]) });
    rod(yOf(3) + 23, 218); for (const i of [2, 1, 0]) rod(yOf(i) + 23, yOf(i + 1) - 23); rod(yOf(0) - 58, yOf(0) - 23);
    for (const c of [...cyl].reverse()) {
      const o = [0, c.y, 0], L = near(w, o), big = [Math.sin(c.a) * E.throwR, c.y, Math.cos(c.a) * E.throwR], small = [0, c.y, c.z], P = near(w, [0, c.y - 24, 0]);
      throwOf(w, look, { at: o, turn: c.a, half: "far" }); conrod(w, look, { big, small, layer: L }); throwOf(w, look, { at: o, turn: c.a, half: "near" }); piston(w, look, { at: small, layer: P });
      w.decal([E.r + 0.2, c.y, c.z - 6], U, [0, 0, -1], () => g.type(String(c.i + 1), [0, 0], 27, { weight: 700, base: "middle", fill: look.edge }), { layer: P + 0.02 });
      if (c.fire > 0.02 && up < 200) w.paint(small, () => g.glow(w.p([0, c.y, 196]), 120, look.hot, 0.75 * c.fire * (1 - up / 200)), { layer: P + 0.03 });
    }
    w.done();
  },
  notes: {
    answer: "Four pushes at once would be one huge shove followed by a turn and a half of coasting, and the car would jerk. Firing one cylinder every half turn spaces the same four pushes evenly, so one starts as another ends. In most four-cylinder engines the order is 1, 3, 4, 2.",
    meet: [
      ["Under the hood", "Mechanics need the order to connect the spark plug wires, so many engines have it cast into the metal. Mix up two wires and the engine coughs or will not start."],
      ["A Harley-Davidson", "Its two cylinders fire unevenly. One gap is 315 degrees of the crank and the next is 405, which gives the engine its limping beat."],
      ["Six and eight cylinders", "With six cylinders a push starts every third of a turn, and with eight every quarter. Each begins before the last one has faded, so the push never drops to nothing."],
      ["The other choice", "The same crank also works with the order 1, 2, 4, 3. Some British engines used it."],
    ],
    number: ["180°", "The turn of the crank from one push to the next in most four-cylinder engines. Four of them make the two turns of a full cycle."],
    wrong: ["Cylinders fire from front to back, 1, 2, 3, 4.", "On the usual four-cylinder crank, 2 and 3 reach the top together. They cannot fire one right after the other and still keep the pushes even."],
    about: { name: "Firing order", wiki: "https://en.wikipedia.org/wiki/Firing_order" }, see: ["wheels/four-stroke-cycle", "mechanics/flywheel", "mechanics/crank", "music/pulse"],
  },
};
