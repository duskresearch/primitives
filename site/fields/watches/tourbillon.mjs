import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, mesh, polar, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ESC, balance, bar, bridge, circle, crossings, escapeWheel, escapement, hairspring, hands, jewel, onPlane, palletFork, pinion, rounded, screw, slab, wheel } from "./parts.mjs";

// The page is upright, so down the page is the way gravity pulls.
// The fork is bent by 60 degrees to bring the balance to the middle of the cage. That fixes how far out the escape wheel sits, and the size of the teeth it rolls on.
const BEND = rad(60), L = Math.sqrt(ESC.d ** 2 + ESC.D ** 2 + ESC.d * ESC.D), M = (2 * L) / 88, WHEEL = 80, LEAVES = 8;
const OUT = Math.acos((L ** 2 + ESC.d ** 2 - ESC.D ** 2) / (2 * L * ESC.d)), E0 = rad(150), RIM = 74;
const ERROR = 20, OFF = (ERROR / 86400) * 60000; // 20 seconds a day is 14 thousandths of a second each minute
const FACE = [0, 258], HOLE = 214, once = {};
const keep = (k, f) => (once[k] ??= f());

/** Where everything has got to. The cage turns with the escape wheel, a tenth as far, in the same small steps.
 *  `fast` lets a minute pass in twelve seconds. `calm` leaves the swinging out, so the turning of the cage can be seen on its own. */
const near = (d) => ((d + 150) % 300 + 300) % 300 - 150;
function motion(s, env) {
  const run = env.since?.run, hand = Number.isFinite(run) ? 360 * clamp(run / 8) : s.hand, t = (env.t ?? 0) % 60, calm = s.calm;
  const n = s.rate * t + s.fast * near(20 * t) + (300 * hand) / 360, k = escapement(n, 90), e = { ...k, wheel: lerp(k.wheel, rad(12 * n), calm), lever: k.lever * (1 - calm), balance: k.balance * (1 - calm) }, rel = e.wheel / 10;
  const theta = s.pos * TAU + s.free * rel; return { e, hand, theta, wheel: s.pos * TAU + (s.free - 1) * rel, minute: ((theta / TAU) % 1 + 1) % 1, out: env.tall ? 0 : 150 * s.up };
}
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
/** The same space with left and right swapped, because this cage turns clockwise and the shared escapement runs the other way. */
function mirrored(w) {
  const m = Object.create(w), f = ([x, ...r]) => [-x, ...r];
  Object.assign(m, { p: (q) => w.p(f(q)), eye: f(w.eye), paint: (at, fn, o) => (w.paint(f(at), fn, o), m), tone: (n, ...r) => w.tone(f(n), ...r), depth: (q) => w.depth(f(q)) });
  return m;
}
const capsule = (a, b, r) => { const u = Math.atan2(b[1] - a[1], b[0] - a[0]); return [...range(13, (i) => polar(r, u + Math.PI / 2 + (i / 12) * Math.PI, a)), ...range(13, (i) => polar(r, u - Math.PI / 2 + (i / 12) * Math.PI, b))]; };

function works(w, look, s, m) {
  const k = mirrored(w), Z = (z) => z * (1 + 1.7 * s.up), { theta: q, e } = m, c = [0, 620 * (1 - s.cage)], on = s.cage > 0.002, at = (r, a, z) => [...polar(r, a + q, c), z];
  const dE = E0 + q, dir = dE + Math.PI + OUT, E = polar(L, dE), P = polar(ESC.d, dir, E), toP = Math.atan2(P[1], P[0]), z = { low: Z(20), esc: Z(40), bal: Z(72) + m.out, top: Z(112) + m.out };
  if (s.base > 0.002) {
    const y = -760 * (1 - s.base), gold = look.gold;
    w.shadow([0, y, -18], 226, 226, 0.5);
    slab(w, look, keep("foot", () => [circle(HOLE, 160)]), { at: [0, y, -18], h: 14, color: gold, layer: -4 });
    slab(w, look, keep("floor", () => [circle(186, 120)]), { at: [0, y, -5], h: 2, color: mix(look.nickel, look.edge, 0.42), shine: 0.4, light: false, layer: -3 });
    w.paint([0, y, -3], () => onPlane(w, [0, y, -3], (g) => { for (let r = 176; r > 100; r -= 15) range(Math.round((TAU * r) / 15), (i, n = Math.round((TAU * r) / 15)) => g.circle(polar(r, (i / n) * TAU), 9, { fill: alpha(look.nickel, 0.16), stroke: alpha(shade(look.nickel, 0.3), 0.3), width: 0.6 })); }), { layer: -2.8 });
    slab(w, look, keep("track", () => [circle(HOLE - 2, 160), circle(184, 140)]), { at: [0, y, -3], h: 5, color: look.enamel, shine: 0.14, layer: 2 });
    w.paint([0, y, 2], () => onPlane(w, [0, y, 2], (g) => {
      const ink = mix(look.edge, look.nickel, 0.18), t = (n, a, b) => range(n, (i) => [polar(a, (i / n) * TAU), polar(b, (i / n) * TAU)]);
      g.circle([0, 0], 187.5, { stroke: ink, width: 0.8 }).line(t(60, 187.5, 193), { stroke: ink, width: 0.9, cap: "butt" }).line(t(12, 187.5, 195), { stroke: ink, thick: 1.8, cap: "butt" });
      range(12, (i) => { const a = rad(i * 30 - 90), low = i > 3 && i < 9; g.type(String(i * 5 || 60), polar(203, a), 12.5, { rot: a + (low ? -Math.PI / 2 : Math.PI / 2), italic: true, weight: 500, fill: ink }); });
    }, true), { layer: 2.2 });
  }
  // the wheel under it all: screwed down when the cage turns, an ordinary turning wheel when it doesn't
  wheel(k, look, { at: [0, 0, 0], teeth: WHEEL, m: M, h: 8, angle: m.wheel, cast: 3 });
  if (on) range(5, (i) => screw(k, look, { at: [...polar(92.4, m.wheel + (i / 5) * TAU, c), 8], r: 5, h: 2.4, turn: i * 1.3, color: look.blue }));
  // the escape wheel and the small gear that rolls
  pinion(k, look, { at: [...E, 0], leaves: LEAVES, m: M, h: 15, angle: mesh(m.wheel, WHEEL, LEAVES, dE), color: mix(look.steel, look.enamel, 0.35) });
  bar(k, look, [...E, 15], [...E, z.esc + 14], 3.4);
  escapeWheel(k, look, { at: [...E, z.esc], angle: e.wheel + dir - Math.PI / 2, cast: 4 });
  palletFork(k, look, { at: [...P, z.esc - 0.5], dir, lever: e.lever, bend: -BEND, cast: 4 });
  slab(k, look, keep("roll", () => [circle(17.5, 56)]), { at: [0, 0, z.esc - 6], h: 4, color: look.steel, angle: toP + e.balance, grooves: [8] });
  slab(k, look, keep("pin", () => [range(17, (i) => polar(2.7, rad(-100 + i * 12.5))).map(([x, y]) => [x + ESC.pin, y])]), { at: [0, 0, z.esc - 2], h: 8.5, color: look.ruby, angle: toP + e.balance, shine: 0.4 });
  bar(k, look, [0, 0, z.esc - 2], [0, 0, z.bal], 3.4);
  balance(k, look, { at: [0, 0, z.bal], angle: e.balance, dir: toP, r: RIM, screws: 12, roller: false, rollerZ: z.bal + 9, cast: 6 });
  hairspring(k, look, { at: [0, 0, z.bal + 17], angle: e.balance, stud: E0 + q + rad(150), r: [13, 55] });
  // the heavy spot, how far it swings, and the pull on it
  const rest = -Math.PI / 2 + q, spot = polar(RIM + 9, rest + e.balance), zs = z.bal - 1;
  slab(k, look, keep("spot", () => [circle(10.5, 40)]), { at: [...spot, zs], h: 13, color: look.enamel, shine: 0.25, cast: 5 });
  if (s.mark > 0.002) k.paint([0, 0, zs + 14], () => onPlane(k, [0, 0, zs + 13], (g) => {
    const d = (Math.PI / 2) * s.mark, o = { stroke: look.enamel, width: 1.4, alpha: 0.75 }, n = (a) => [polar(98, a), polar(104, a)];
    g.arc([0, 0], 101, rest - d, rest + d, o).line([n(rest - d), n(rest + d)], o).line([polar(96, rest), polar(107, rest)], { ...o, width: 2.6, alpha: 1 });
  }), { layer: zs + 13.4 });
  if (s.pull > 0.01) k.paint([...spot, zs + 15], () => { const p = k.p([...spot, zs + 13]); w.g.arrow([p[0], p[1] + 11], [p[0], p[1] + 11 + 58 * s.pull], { stroke: look.enamel, width: 4, head: 15 }); }, { layer: 900 });
  if (!on) return;
  // the cage
  slab(k, look, keep("under", () => [circle(168, 140), ...crossings(3, 24, 151, 16)]), { at: [...c, z.low], h: 6, angle: dE, color: look.steel, shine: 0.8, cast: 8, grooves: [160] });
  slab(k, look, keep("boss", () => [capsule([L - 6, 0], polar(ESC.D, -Math.acos((L ** 2 + ESC.D ** 2 - ESC.d ** 2) / (2 * L * ESC.D))), 9)]), { at: [...c, z.low - 0.4], h: 6, angle: dE, color: look.steel, light: false });
  slab(k, look, keep("tip", () => [rounded([[163, -7], [176, -5], [193, 0], [176, 5], [163, 7]], 1.5)]), { at: [...c, z.low + 1], h: 5, angle: Math.PI / 2 + q, color: look.blue, layer: z.low + 6.3 });
  bar(k, look, at(160, E0, z.low + 6), at(160, E0, z.esc + 14), 4);
  slab(k, look, keep("cock", () => [capsule([L, 0], [160, 0], 8.5)]), { at: [...c, z.esc + 13], h: 4, angle: dE, color: look.steel, cast: 5 });
  jewel(k, look, { at: at(L, E0, z.esc + 17), r: 5, hole: 1.6, h: 2.5 });
  range(3, (i) => bar(k, look, at(162, Math.PI / 2 + (i * TAU) / 3, z.low + 6), at(162, Math.PI / 2 + (i * TAU) / 3, z.top), 5, { color: look.gold, cap: false }));
  slab(k, look, keep("over", () => [circle(168, 140), ...crossings(3, 17, 156, 9)]), { at: [...c, z.top], h: 6, angle: Math.PI / 2 + q, color: look.steel, cast: 10, grooves: [11] });
  range(3, (i) => screw(k, look, { at: at(162, Math.PI / 2 + (i * TAU) / 3, z.top + 6), r: 5.4, h: 2, turn: i * 2 + 0.6, color: look.blue }));
  jewel(k, look, { at: [...c, z.top + 6], r: 8, h: 3 });
}

/** The pocket watch around the cage, hanging from its chain. */
function pocket(w, look, s) {
  if (s.case < 0.002) return;
  const y = FACE[1] + 1900 * (1 - s.case), at = (z, dy = 0) => [0, y + dy, z], ink = mix(look.edge, look.nickel, 0.18), gold = look.gold;
  slab(w, look, keep("body", () => [circle(552, 200), circle(480, 160).map(([a, b]) => [a, b])]), { at: at(-60), h: 62, color: gold, layer: -30 });
  slab(w, look, keep("bezel", () => [circle(548, 200), circle(502, 200)]), { at: at(2), h: 14, color: gold, grooves: [518, 536], layer: 9 });
  slab(w, look, keep("dial", () => [circle(503, 200), circle(HOLE, 160).map(([a, b]) => [a, b - FACE[1]])]), { at: at(2), h: 5, color: look.enamel, shine: 0.14, layer: 7 });
  w.paint(at(7), () => onPlane(w, at(7), (g) => {
    const t = (n, a, b) => range(n, (i) => [polar(a, (i / n) * TAU), polar(b, (i / n) * TAU)]);
    g.circle([0, 0], 494, { stroke: ink, width: 0.9 }).circle([0, 0], 480, { stroke: ink, width: 0.9 }).line(t(60, 480, 494), { stroke: ink, width: 1, cap: "butt" }).line(t(12, 474, 494), { stroke: ink, thick: 6, cap: "butt" });
    range(12, (i) => { if (i < 5 || i > 7) g.type(String(i || 12), polar(410, rad(i * 30 - 90)), 92, { italic: true, weight: 500, fill: ink }); });
  }, true), { layer: 7.1 });
  hands(w, look, { at: at(7), r: 480, hour: 10.15 / 12, minute: 9 / 60 });
  slab(w, look, keep("neck", () => [rounded([[-44, -30], [44, -30], [32, 34], [-32, 34]], 8)]), { at: at(-46, 578), h: 40, color: gold, layer: -32 });
  slab(w, look, keep("crown", () => [rounded([[-62, 0], [62, 0], [62, 54], [-62, 54]], 14)]), { at: at(-52, 606), h: 56, color: gold, layer: 1 });
  w.paint(at(4, 606), () => onPlane(w, at(4, 606), (g) => range(13, (i) => { const x = 58 * Math.sin(((i - 6) / 6) * 1.4); g.line([[x, 5], [x, 49]], { stroke: shade(gold, -0.5), thick: 2.6, alpha: 0.7, cap: "butt" }); })), { layer: 1.1 });
  const tube = (pts, r, z, c = gold) => w.tube({ points: pts, r, closed: true, color: c, layer: z });
  tube(range(40, (i) => [84 * Math.cos((i / 40) * TAU), y + 672 + 80 * Math.sin((i / 40) * TAU), -20]), 10, 0.5);
  range(9, (i) => { const cy = y + 776 + i * 47, flat = i % 2; flat ? tube(range(24, (j) => { const a = (j / 24) * TAU; return [17 * Math.cos(a), cy + 30 * Math.sin(a), -20]; }), 5.5, 0.6) : tube(range(24, (j) => { const a = (j / 24) * TAU; return [3 * Math.cos(a), cy + 30 * Math.sin(a), -20 + 16 * Math.cos(a)]; }), 5.5, 0.7); });
}

/** The paper from a timing machine. A dot for every third tick, higher when the watch is ahead, lower when it is behind. */
function paper(g, look, s, m, env) {
  if (s.tape < 0.002) return;
  const v = env.view, phone = env.tall, W = phone ? 268 : 310, H = 176, SIZE = phone ? 15 : 12.5, x0 = (phone ? -164 : lerp(158, 236, s.base)) + (1 - s.tape) * 1100, y0 = phone ? lerp(206, 312, s.base) : 0, end = Math.max(v[2] + 60, x0 + W + 120), ink = mix(look.edge, look.nickel, 0.12), X = (u) => x0 + 26 + u * W, Y = (ms) => y0 - ms * (62 / OFF);
  const teeth = range(23, (i) => [x0 + (i % 2 ? 4 : 0), y0 - H / 2 + (i / 22) * H]), left = phone ? [[v[0] - 40 + (1 - s.tape) * 1100, y0 - H / 2], [v[0] - 40 + (1 - s.tape) * 1100, y0 + H / 2]] : teeth, edge = [...left, [end, y0 + H / 2], [end, y0 - H / 2]];
  g.with({ at: [5, 8] }, () => g.poly(edge, { fill: look.shadow, alpha: 0.5 }));
  g.poly(edge, { fill: g.linear([0, y0 - H / 2], [0, y0 + H / 2], [[0, shade(look.enamel, 0.12)], [0.6, look.enamel], [1, shade(look.enamel, -0.12)]]), stroke: look.edge, width: 1 });
  const x1 = left[0][0] + 14; range(Math.ceil((end - x1) / 14), (i) => { for (const e of [-1, 1]) g.circle([x1 + i * 14, y0 + e * (H / 2 - 8)], 2.7, { fill: look.ground }); });
  g.line([[X(0), y0], [X(1), y0]], { stroke: ink, width: 0.9, alpha: 0.5 }).line(range(5, (i) => [[X(i / 4), y0 - 3], [X(i / 4), y0 + 3]]), { stroke: ink, width: 0.9, alpha: 0.6 });
  const type = (t, p, o = {}) => g.type(t, p, SIZE, { fill: ink, italic: true, weight: 500, anchor: "start", ...o });
  type("ahead", [X(0) - 8, y0 - 57]); type("behind", [X(0) - 8, y0 + 57]); if (s.high < 0.5) type("one minute", [X(1), y0 + 57], { anchor: "end", alpha: clamp(1 - 2 * s.high) });
  const trace = (u, f, color, name, dy, r = 1.35) => {
    if (u <= 0.001) return; const n = Math.max(1, Math.round(u * 100));
    for (let i = 0; i <= n; i++) g.circle([X(i / 100), Y(f(i / 100))], r, { fill: color });
    g.circle([X(u), Y(f(u))], 3.4, { fill: color });
    if (name) type(name, [X(0.5), Y(f(0.5)) + dy], { fill: color, alpha: clamp((u - 0.55) * 4), anchor: "middle", rot: Math.atan2(Y(f(0.6)) - Y(f(0.4)), X(0.6) - X(0.4)) * (name === "cage turning" ? 0 : 1) });
  };
  const still = shade(look.leather, -0.08);
  trace(s.low, (u) => OFF * u, still, s.wave > 0.02 ? "cage held still" : "spot low", phone ? -13 : -11);
  trace(s.high, (u) => -OFF * u, still, "spot high", 13);
  trace(s.wave * (env.hands || s.hand ? m.hand / 360 : 1), (u) => (OFF / TAU) * Math.sin(TAU * u), shade(look.blue, -0.35), "cage turning", phone ? 30 : 27, 1.7);
  if (s.dot > 0.01) { // where on that line the cage is now. It shrinks away at the end of the minute and grows again at the start
    const u = m.minute, r = s.dot * clamp(Math.min(u, 1 - u) * 30), q = [X(u), Y((OFF / TAU) * Math.sin(TAU * u))];
    g.circle(q, 7.5 * r, { fill: look.enamel, stroke: shade(look.blue, -0.35), width: 1 }).circle(q, 4.6 * r, { fill: look.blue });
  }
}

export default {
  ask: "Why would a watchmaker lock the ticking part of a watch in a cage and spin it?",
  live: true, still: 1.62,
  opening: { yaw: 0, pitch: 76, pos: 0, free: 1, rate: 5, hand: 0, up: 0, cage: 1, base: 1, case: 0, mark: 0, pull: 0, tape: 0, low: 0, high: 0, wave: 0, sum: 0, fast: 0, calm: 0, dot: 0 },
  frame: [-225, -225, 450, 450], tall: [-215, -240, 430, 480],
  title: { set: { yaw: -26, pitch: 52 }, frame: [-222, -210, 444, 380], tall: [-205, -240, 410, 440], room: [0.43, -0.02, 1.09, 0.95] },
  beats: [
    { say: "A pocket watch hangs from its chain all day, the same way up. All day, gravity pulls the same way across the parts inside.", at: "r", set: { case: 1, pitch: 80 }, frame: [-570, -1070, 1140, 1380], tall: [-560, -1130, 1120, 1440] },
    { say: "The gold wheel with the blue spring is the balance. It swings to and fro to keep the time, shown here five times slower. No balance is perfect. On this one, the white spot is a hair too heavy.", at: "l", set: { cage: 0, base: 0, free: 0, rate: 1 }, frame: [-112, -108, 224, 212], tall: [-118, -140, 236, 280] },
    { say: "With the spot at the bottom, gravity keeps tugging it back down, so every swing ends early. This watch gains 20 seconds a day, and its line climbs.", set: { cage: 0, base: 0, free: 0, rate: 1, mark: 1, pull: 1, tape: 1, low: 1 }, frame: [-120, -118, 620, 262], tall: [-160, -126, 320, 430] },
    { say: "Turn the watch upside down. Now gravity tugs the spot away from where the spring wants it, so every swing ends late. The watch loses 20 seconds a day.", at: "tl", set: { cage: 0, base: 0, free: 0, rate: 1, mark: 1, pull: 1, tape: 1, low: 1, high: 1, pos: 0.5 }, frame: [-120, -150, 620, 262], tall: [-160, -156, 320, 460] },
    { say: "A tourbillon puts the balance in a cage and lets the whole cage turn, once a minute. The blue tip counts off the seconds.", at: "r", set: { pitch: 66, yaw: 12 }, frame: [-222, -222, 444, 444], tall: [-212, -230, 424, 450] },
    { say: "Look under it. The big brass wheel is screwed down and never turns. As the cage carries this small gear around the edge, the gear has to roll, and its rolling keeps the watch ticking.", at: "l", set: { up: 1, yaw: -112, pitch: 26 }, frame: [-219, -136, 346, 262], tall: [-172, -230, 344, 350] },
    { say: "The heavy spot goes around with the cage. Here a minute takes 12 seconds, with the swinging left out. Low, the watch runs fast. High, it runs slow. Out at the sides, it does neither.", at: "r", set: { sum: 1, pull: 1, fast: 1, calm: 1 }, frame: [-250, -262, 500, 524], tall: [-222, -262, 444, 530] },
    { size: "l", say: "What it gains in one half minute, it loses in the next.", at: "br", set: { pull: 1, fast: 1, calm: 1, dot: 1, tape: 1, low: 1, wave: 1 }, frame: [-178, -222, 846, 444], room: [0, 0, 1, 0.9], tall: [-216, -222, 432, 630] },
    { say: "Gravity can’t be switched off, but the cage keeps turning the balance over. Every pull is undone half a minute later by the same pull, the other way around.", at: "l", set: { case: 1, pitch: 58, yaw: 18 }, frame: [-650, -500, 860, 790], tall: [-560, -900, 1120, 1160] },
  ],
  play: { say: "Turn the cage by its blue tip. Find where the watch is farthest ahead, and where it is exactly right again.", at: "tr", set: { case: 0, pitch: 76, yaw: 0, rate: 0, hand: 118, calm: 1, pull: 1, tape: 1, low: 1, wave: 1 }, frame: [-240, -222, 846, 444], room: [0, 0.09, 1, 1], tall: [-216, -222, 432, 790] },
  handles: [{ key: "hand", min: 0, max: 360, label: "Turn of the cage, in degrees", from: 10,
    value: (s) => { const ms = (OFF / TAU) * Math.sin(rad(s.hand)); return `${Math.round(s.hand / 6)} seconds into the minute, the watch is ${Math.abs(ms) < 0.05 ? "exactly right" : `${Math.abs(ms).toFixed(1)} thousandths of a second ${ms > 0 ? "ahead" : "behind"}`}`; },
    at: (s, env) => { const w = view(s), m = motion(s, env); return mirrored(w).p([...polar(184, Math.PI / 2 + m.theta), 24]); },
    drag: (p, s) => { const o = view(s).p([0, 0, 24]), a = (Math.atan2(p[0] - o[0], -(p[1] - o[1])) * 360) / TAU, h = s.hand; return clamp(a + 360 * Math.round((h - a) / 360), 0, 360); } }],
  buttons: [{ name: "run", label: "Run one minute", from: 10, lasts: 8, says: "The cage goes once around. What the watch gained on one half of the way it lost on the other" }],
  thumb: 0, strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look } = env, w = view(s, g), m = motion(s, env);
    pocket(w, look, s); works(w, look, s, m); w.done();
    // what the watch does with the spot in each of four places. The nearest one is bright.
    if (s.sum > 0.01) for (const [a, text] of [[-90, `+${ERROR} seconds a day`], [90, `−${ERROR} seconds a day`], [0, "0"], [180, "0"]]) {
      const close = clamp(Math.cos(-Math.PI / 2 - m.theta - rad(a))) ** 2;
      g.label(text, w.p([...polar(a % 180 ? 238 : 232, rad(a)), 0]), { size: 20, serif: true, italic: true, alpha: s.sum * lerp(0.42, 1, close), color: look.ink });
      w.g.circle(w.p([...polar(RIM + 9, rad(a)), 72]), 11.5, { stroke: look.enamel, width: 1.4, dash: [3, 3], alpha: 0.9 * s.sum });
    }
    paper(g, look, s, m, env);
  },
  notes: {
    answer: "A balance always has one spot that is slightly too heavy. In a watch that stays upright, gravity pulls that spot the same way all day, so the watch can gain or lose a little every day. A tourbillon turns the balance over once a minute in a cage, so what is gained in one half minute is lost in the next.",
    meet: [
      ["Pocket watches", "Abraham-Louis Breguet patented it in Paris on June 26, 1801, for watches that spent the day upright in a pocket. Tourbillon is French for whirlwind."],
      ["A freshly wound watch", "The balance drawn here swings a quarter turn each way. A real one can swing more than 220 degrees each way, and there the rule flips: a low heavy spot loses time. The turning cage cancels that too."],
      ["Growing plants", "Botanists strap seedlings to a slowly turning wheel, called a clinostat, so that gravity pulls them every way in turn and the roots don't know which way is down."],
      ["Lying on a table", "Set the watch down flat and gravity pulls straight through the balance, with no low side and no high side. The cage still turns, with nothing to cancel."],
    ],
    number: ["1 minute", "The time most tourbillon cages take to go around once, which is why many of them carry the second hand."],
    wrong: ["A tourbillon makes any watch more accurate.", "It evens out one error, in a watch that stays upright. A wristwatch is turned every which way by the arm it is on, and that evens out much of the same error for free."],
    about: { name: "Tourbillon", wiki: "https://en.wikipedia.org/wiki/Tourbillon" }, see: ["watches/balance-wheel", "watches/isochronism", "mechanics/pendulum"],
  },
};
