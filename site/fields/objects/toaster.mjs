// A toaster with its front taken off. A spring pulls the bread up the whole time. Only an electromagnet holds it down, and only while current runs.
import { TAU, add, clamp, cubic, lerp, part, phase, polar, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cast, coil, current, cut, dropColor, finger, round, roundStops, shelf, steam, toast, wire, zigzag } from "./parts.mjs";

// ---- Sizes. Everything inside is drawn on the front of the toaster, z up from its floor, about half a millimeter to the unit.
const W = 560, H = 336, DEEP = 214, SLANT = Math.cos(rad(14)), LOW = (DEEP / 2) * Math.sin(rad(14)), TRAVEL = 128, page = (x, z) => [x, LOW - z * SLANT];
const RAIL = 130, SLIDER = [54, 118], ARM = [100, 114], MAGNET = { x: 218, top: 90 }, HOOK = 308, BREAD = -92, DIAL = [203, 271], CELL = [153, 178, 22, 82], KNOB = 344;
// ---- Forces, in newtons. A spring pulls in proportion to its stretch. A magnet's grip dies away as soon as there is a gap.
const springPull = (lift) => 0.045 * (HOOK - SLIDER[1] - lift - 50), magnetPull = (lift, on) => (on * 16) / (1 + lift / 6) ** 2, PER_N = 7.5;
const turnOf = (dial) => rad(lerp(-215, 35, (dial - 1) / 4));

function shell(g, w, look, inside, L) {
  const h = W / 2, R = 86, corner = (cx, a, r) => range(13, (i) => [cx + r * Math.cos(a + (i / 12) * (Math.PI / 2)), H - R - r * Math.sin(a + (i / 12) * (Math.PI / 2))]);
  const front = [[-h, 0], ...corner(-h + R, Math.PI, R), ...corner(h - R, -Math.PI / 2, R), [h, 0]], open = [[-256, 20], ...corner(-h + R, Math.PI, 62), ...corner(h - R, -Math.PI / 2, 62), [256, 20]], f = (x, z, y = -DEEP / 2) => w.p([x, y, z]);
  w.paint([0, 0, 0], () => cast(g, look, [[...front.map(([x, z]) => f(x, z)), f(h, -18), f(-h, -18)], front.map(([x, z]) => f(x, z, DEEP / 2))], { by: [15, 19] }), { layer: -2 });
  w.extrude({ at: [0, -DEEP / 2 + 8, -20], axis: "y", shape: [[-h + 14, 0], [h - 14, 0], [h - 14, -34], [-h + 14, -34]], h: DEEP - 16, color: look.plum, layer: 0 });
  w.extrude({ at: [0, -DEEP / 2, 0], axis: "y", shape: front.map(([x, z]) => [x, -z]), h: DEEP, smooth: true, color: look.mint, gloss: 0.4, layer: 1 });
  w.paint([0, 0, 0], () => inside(open.map(([x, z]) => f(x, z)), f), { layer: 2 }); w.done();
}
// On a phone held upright the socket hangs on the wall below the shelf, so that the toaster can fill the width.
const HANG = [250, 350], plugAt = (k, tall) => [lerp(-360, -416, k) + (tall ? HANG[0] : 0), 2 + (tall ? HANG[1] : 0)]; // the back of its face, in page units
function lead(g, look, k, t, on, tall) {
  const q = plugAt(k, tall), run = tall ? cubic([q[0] + 52, q[1]], [q[0] + 214, q[1] + 6], [118, 268], [92, 40], 30) : cubic([q[0] + 52, q[1]], [q[0] + 84, q[1] + 2], [-310, 40 - 34 * (1 - k)], [-268, page(0, 12)[1]], 24);
  g.line(run.map((q) => add(q, [6, 9])), { stroke: dropColor(look.ground, look), thick: 13 }); wire(g, look, run, { thick: 13, color: look.plum });
  g.with({ at: tall ? HANG : [0, 0] }, () => socket(g, look, plugAt(k)));
  if (on > 0) current(g, look, [...run].reverse(), { t: -t + 1000, on, gap: 40, speed: 70, size: 3 });
}
function socket(g, look, p) {
  const off = cubic([-506, 14], [-570, 16], [-610, 40], [-1700, 46], 24); wire(g, look, off, { thick: 13, color: look.plum, cast: [6, 9] });
  cast(g, look, [[[-516, -52], [-424, -52], [-424, 56], [-516, 56]]], { by: [10, 8] });
  for (const y of [-13, 13]) round(g, look, { x: p[0] - 36, y: p[1] + y - 4, w: 38, h: 8, color: look.brass, across: "y", r: 2 });
  g.rect(-516, -52, 92, 108, { r: 12, fill: g.linear([-516, -52], [-424, 56], [[0, shade(look.cream, 0.2)], [0.5, look.cream], [1, shade(look.cream, -0.2)]]), stroke: look.edge, width: 1.4 }); g.rect(-506, -42, 72, 88, { r: 7, stroke: shade(look.cream, -0.3), width: 1 });
  g.circle([-470, 2], 9, { fill: mix(shade(look.cream, -0.35), look.glow, 0.7), stroke: look.edge, width: 1.1 });
  g.poly([[p[0], p[1] - 26], [p[0] + 26, p[1] - 26], [p[0] + 52, p[1] - 12], [p[0] + 62, p[1] - 10], [p[0] + 62, p[1] + 10], [p[0] + 52, p[1] + 12], [p[0] + 26, p[1] + 26], [p[0], p[1] + 26]], { fill: g.linear([0, p[1] - 26], [0, p[1] + 26], roundStops(look.plum)), stroke: look.edge, width: 1.4 });
  g.line([6, 12, 18].map((d) => [[p[0] + d, p[1] - 18], [p[0] + d, p[1] + 18]]), { stroke: shade(look.plum, 0.35), width: 1.2 });
}

/** Everything behind the front panel. L: how far the lever has come up. hop: how far the bread has left its rack. */
function works(g, look, s, m, t, hole, f) {
  const { L, hop, heat, brown, charge, on } = m, over = (x) => (x > -194 ? H : H - 86 + Math.sqrt(86 ** 2 - (x + 194) ** 2)), lip = (d) => [68, -194, -204, -214, -223, -232, -240, -247].map((x) => f(x, over(x), d));
  const slice = (y, up) => g.with({ at: w0(f, BREAD, 64 + up, y), scale: [1, SLANT] }, () => toast(g, look, { brown, bars: range(12, (i) => lerp(-236, 50, i / 11) - BREAD) }));
  for (const y of [48, -44]) {
    const near = lip(y - 20), up = L + hop, edge = near[0][1]; g.poly([...near, ...lip(y + 20).reverse()], { fill: mix(look.night, look.hot, heat * 0.5), stroke: look.edge, width: 1.2 });
    if (up > 6) { g.with({ clip: [[-300, edge - 1600], [120, edge - 1600], [120, edge], ...near, [-300, near.at(-1)[1]]] }, () => slice(y, up)); g.line(near, { stroke: look.edge, width: 1.4 }); }
  }
  g.poly(hole, { fill: g.linear([0, page(0, H)[1]], [0, page(0, 0)[1]], [[0, shade(look.night, -0.15)], [1, mix(look.night, look.plum, 0.55)]]) });
  g.with({ clip: hole }, () => g.with({ at: [0, LOW], scale: [1, SLANT] }, () => {
    const wall = (x0, x1, a, b) => cut(g, look, [[x0, -a], [x1, -a], [x1, -b], [x0, -b]], shade(look.steel, -0.45), { gap: 9 });
    // the bread side
    if (heat > 0) g.rect(-262, -330, 336, 312, { fill: g.radial([BREAD, -180], 260, [[0, alpha(look.hot, 0.42 * heat)], [1, alpha(look.hot, 0.06 * heat)]]) });
    g.with({ at: [BREAD, -(64 + L + hop)] }, () => toast(g, look, { brown, bars: range(12, (i) => lerp(-236, 50, i / 11) - BREAD) }));
    if (heat > 0) g.rect(-262, -330, 336, 312, { fill: look.hot, alpha: 0.13 * heat });
    g.rect(-262, -326, 336, 16, { fill: look.edge, alpha: 0.4 });
    round(g, look, { x: -240, y: -(62 + L), w: 320, h: 9, color: look.steel, across: "y", r: 3 });
    for (const [x, y] of [[-236, -34], [50, -26]]) g.line([[x, -74], [x, y], [x < 0 ? x : 96, y]], { stroke: look.edge, thick: 7 }).line([[x, -74], [x, y], [x < 0 ? x : 96, y]], { stroke: look.steel, thick: 4.6 });
    g.line([[-262, -34], [-236, -34]], { stroke: look.steel, thick: 4.6 });
    wire(g, look, zigzag({ x0: -236, x1: 50, y0: -302, y1: -74 }), { heat, color: look.steel });
    for (const x of [-236, 50]) g.rect(x - 8, -82, 16, 18, { r: 3, fill: look.cream, stroke: look.edge, width: 1 });
    wall(72, 80, 20, 330); if (heat > 0) g.rect(80, -330, 60, 312, { fill: g.linear([80, 0], [140, 0], [[0, alpha(look.hot, 0.28 * heat)], [1, alpha(look.hot, 0)]]) });
    g.rect(71, -(68 + TRAVEL), 10, TRAVEL + 20, { fill: look.night }); round(g, look, { x: 60, y: -(62 + L), w: 62, h: 9, color: look.steel, across: "y", r: 2 });
    // floor wires: from the lever's two blades to the timer, the magnet and back to the cord
    const thin = (p, c = look.steel) => { g.line(p, { stroke: look.edge, thick: 6.2 }); g.line(p, { stroke: c, thick: 4 }); };
    thin([[126, -40], [140, -40], [140, -28], [160, -28]]); thin([[172, -28], [200, -28], [200, -34]]); thin([[236, -34], [236, -24], [268, -24]]);
    // the blades that switch the power on. The lever's foot presses them together
    const gap = clamp(L * 0.9, 0, 13); g.rect(80, -56, 12, 26, { r: 2, fill: look.plum, stroke: look.edge, width: 1 }); g.line([[90, -36], [128, -36]], { stroke: look.edge, thick: 7 }).line([[90, -36], [128, -36]], { stroke: look.brass, thick: 5 });
    { const b = cubic([90, -48], [104, -48], [114, -44 - gap], [130, -43 - gap], 8); g.line(b, { stroke: look.edge, thick: 7 }).line(b, { stroke: look.brass, thick: 5 }); }
    // rail, spring, slider
    round(g, look, { x: RAIL - 5, y: -318, w: 10, h: 300, color: look.steel });
    const C = { a: [RAIL, -HOOK], b: [RAIL, -(SLIDER[1] + L + 2)], r: 19, turns: 8, thick: 6.4, tilt: 0.2 }; coil(g, look, { ...C, part: "back" }); round(g, look, { x: RAIL - 5, y: -HOOK, w: 10, h: HOOK - SLIDER[1] - L, color: look.steel }); coil(g, look, { ...C, part: "front" });
    g.rect(RAIL - 24, -316, 48, 9, { r: 2, fill: look.steel, stroke: look.edge, width: 1.1 });
    // the timer: a can that fills with charge. Its dial sets how fast
    const [c0, c1, z0, z1] = CELL; g.rect(c0, -z1, c1 - c0, z1 - z0, { r: 5, fill: shade(look.night, 0.12) });
    g.with({ clip: [[c0, -z0], [c1, -z0], [c1, -lerp(z0, z1, charge)], [c0, -lerp(z0, z1, charge)]] }, () => g.rect(c0 + 2, -z1 + 2, c1 - c0 - 4, z1 - z0 - 4, { r: 4, fill: g.linear([c0, 0], [c1, 0], roundStops(look.glow)) }));
    g.line([0.25, 0.5, 0.75].map((k) => [[c1 - 9, -lerp(z0, z1, k)], [c1 - 2, -lerp(z0, z1, k)]]), { stroke: look.cream, width: 1 }).line([[c0 + 5, -z0 - 6], [c0 + 5, -z1 + 8]], { stroke: look.cream, width: 2, alpha: 0.45 }).rect(c0, -z1, c1 - c0, z1 - z0, { r: 5, stroke: look.cream, width: 1.5 });
    const q = turnOf(s.dial); for (let i = 0; i < 5; i++) { const a = turnOf(i + 1) ; g.type(String(i + 1), polar(31, a, [DIAL[0], -DIAL[1]]), 9.5, { fill: look.cream, weight: 600 }); }
    g.circle([DIAL[0], -DIAL[1]], 23, { fill: g.linear([DIAL[0] - 16, -DIAL[1] - 16], [DIAL[0] + 16, -DIAL[1] + 16], [[0, shade(look.brass, 0.45)], [1, shade(look.brass, -0.28)]]), stroke: look.edge, width: 1.3 }).circle([DIAL[0], -DIAL[1]], 17, { fill: g.linear([DIAL[0] + 12, -DIAL[1] + 12], [DIAL[0] - 12, -DIAL[1] - 12], [[0, shade(look.brass, 0.25)], [1, look.brass]]), stroke: shade(look.brass, -0.4), width: 0.9 }).line([polar(5, q, [DIAL[0], -DIAL[1]]), polar(21, q, [DIAL[0], -DIAL[1]])], { stroke: look.plum, thick: 4 });
    // the magnet: an iron core, a coil of thin copper, two poles
    const X = MAGNET.x, T = MAGNET.top; if (on > 0) g.circle([X, -T], 62, { fill: g.radial([X, -T], 62, [[0, alpha(look.glow, 0.42 * on)], [1, alpha(look.glow, 0)]]) });
    g.poly([[X - 32, -20], [X + 32, -20], [X + 32, -T], [X + 16, -T], [X + 16, -34], [X - 16, -34], [X - 16, -T], [X - 32, -T]], { fill: g.linear([X - 32, 0], [X + 32, 0], [[0, shade(look.steel, 0.25)], [1, shade(look.steel, -0.35)]]), stroke: look.edge, width: 1.3 });
    for (const side of [-1, 1]) { const x = X + side * 24; range(10, (i) => round(g, look, { x: x - 14, y: -80 + i * 4.4, w: 28, h: 4.4, color: mix(look.brass, look.hot, 0.32), across: "y", r: 2, width: 0.8 })); }
    // slider, and the arm that carries the steel plate out to the knob
    g.rect(256, -(ARM[1] + TRAVEL + 6), 30, TRAVEL + 28, { fill: look.night });
    g.rect(X - 34, -(T + 10 + L), 68, 10, { r: 1.5, fill: g.linear([0, -(T + 10 + L)], [0, -(T + L)], [[0, shade(look.steel, 0.5)], [1, shade(look.steel, -0.2)]]), stroke: look.edge, width: 1.2 });
    round(g, look, { x: RAIL, y: -(ARM[1] + L), w: 170, h: ARM[1] - ARM[0], color: look.steel, across: "y", r: 2 });
    round(g, look, { x: RAIL - 20, y: -(SLIDER[1] + L), w: 40, h: SLIDER[1] - SLIDER[0], color: look.brass, r: 5 }); g.line([[RAIL - 12, -(82 + L)], [RAIL + 12, -(82 + L)]], { stroke: shade(look.brass, -0.4), width: 1 });
    // what pulls, and how hard
    if (s.pull > 0) { const up = springPull(L) * PER_N, dn = magnetPull(L, on) * PER_N, z = ARM[1] + L + 5; g.arrow([176, -z], [176, -z - up], { stroke: shade(look.blue, 0.5), thick: 8, alpha: s.pull }); g.arrow([218, -z - dn], [218, -z], { stroke: look.glow, thick: 8, alpha: s.pull }); }
    if (on > 0) { current(g, look, [[84, -36], [128, -36], [140, -40], [140, -28], [200, -28], [200, -34]], { t, on, gap: 17, speed: 30, size: 2.1 }); current(g, look, [[236, -34], [236, -24], [268, -24]], { t, on, gap: 17, speed: 30, size: 2.1 }); }
  }));
  g.poly(hole, { stroke: look.edge, width: 1.5 }).line(hole.slice(1, -1).map(([x, y]) => [x * 1.012, y - 2.6]), { stroke: shade(look.mint, 0.55), width: 2.4 });
  if (s.pull > 0) { const z = ARM[1] + L; g.label("spring", page(176, z + springPull(L) * PER_N + 13), { size: 19, anchor: "middle", color: look.cream, alpha: s.pull }); g.label("magnet", page(207, z + 100), { size: 19, anchor: "end", color: look.cream, alpha: s.pull }); }
  // the arm comes out through the side, to the knob
  g.with({ at: [0, LOW], scale: [1, SLANT] }, () => {
    g.rect(262, -(ARM[1] + TRAVEL + 6), 11, TRAVEL + 28, { r: 5, fill: look.night, stroke: look.edge, width: 1.1 }); round(g, look, { x: 250, y: -(ARM[1] + L), w: 72, h: ARM[1] - ARM[0], color: look.steel, across: "y", r: 2 });
    g.rect(KNOB - 34 + 8, -(126 + L) + 12, 68, 38, { r: 14, fill: alpha(look.shadow, 0.26) }); round(g, look, { x: KNOB - 34, y: -(126 + L), w: 68, h: 38, color: look.plum, across: "y", r: 14, width: 1.4 }); g.line([[KNOB - 18, -(118 + L)], [KNOB + 18, -(118 + L)]], { stroke: shade(look.plum, 0.6), width: 1.8 });
  });
}
const w0 = (f, x, z, y) => f(x, z, y);

/** What the machine is doing. On the last screen the button runs it, and the plug and the dial decide how it goes. */
function now(s, env) {
  const jump = (u) => (u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u)), rise = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : 1 - Math.cos((q * Math.PI) / 2));
  const D = part(s.down, 0, 0.8), hand = phase(s.hand, 0, 0.4), brown = s.fresh > 0.36 ? 0 : s.brown, still = { heat: s.heat, brown, charge: s.charge, on: s.on, hand };
  if (!env.hands) { const up = rise(part(s.pop, 0.3, 0.52)) * (1 - phase(s.fresh, 0.6, 1)), hop = 92 * jump(part(s.pop, 0.52, 0.86)) + 14 * jump(part(s.pop, 0.86, 0.97)), swap = s.fresh > 0.36 ? 760 * (1 - part(s.fresh, 0.36, 0.66)) ** 2 : 760 * part(s.fresh, 0, 0.36) ** 2; return { ...still, L: TRAVEL * (1 - D * (1 - up)), hop: hop + swap }; }
  const u = env.since.push ?? Infinity; if (u === Infinity) return { ...still, L: TRAVEL * (1 - D), hop: 0 };
  const live = s.plug > 0.9, hold = 0.9 + 0.6 * s.dial, end = live ? 1.1 + hold : 1.05, k = live ? 1 : 0.35, up = rise((u - end) / 0.2), press = phase(u, 0.35, 0.85), after = u - end - 0.2;
  return { L: TRAVEL * (1 - press * (1 - up)), hop: 92 * k * jump(after / 0.62) + 14 * k * jump((after - 0.62) / 0.24), on: live ? phase(u, 0.84, 0.9) * (u < end ? 1 : 0) : 0, heat: live ? phase(u, 0.9, 1.6) * (1 - phase(u, end, end + 0.7)) : 0, brown: live ? part(u, 1, end) * (0.12 + 0.17 * s.dial) : 0, charge: live ? part(u, 0.9, end) * (1 - part(u, end + 0.1, end + 0.5)) : 0, hand: phase(u, 0, 0.35) * (1 - phase(u, 1, 1.6)) };
}

export default {
  ask: "Why won’t a toaster’s lever stay down when the toaster is unplugged?",
  live: true, still: 1.3,
  opening: { down: 1, heat: 1, brown: 0.4, on: 1, charge: 0.45, dial: 3, plug: 1, hand: 0, pull: 0, pop: 0, fresh: 0 },
  frame: [-300, -340, 690, 420], tall: [-290, -420, 670, 560],
  title: { set: {}, frame: [-284, -330, 668, 396], tall: [-296, -345, 688, 720], at: "tl", room: [0.34, 0.16, 0.99, 0.96], tallRoom: [0, 0.26, 1, 1] },
  beats: [
    { say: "The wires glow and the bread turns brown. All that time, the stretched blue spring is pulling the bread up.", set: {}, frame: [-170, -330, 560, 400], tall: [-60, -350, 446, 690], at: "r" },
    { say: "You stretched that spring yourself when you pushed the lever down. Let go halfway, and it flies straight back up.", set: { down: 0.4, heat: 0, brown: 0, on: 0, charge: 0, hand: 1 }, frame: [-300, -520, 710, 600], tall: [-130, -560, 522, 850], at: "l" },
    { say: "At the bottom, a bar of steel on the lever meets an electromagnet. While current runs, the magnet pulls down much harder than the spring pulls up.", set: { pull: 1, charge: 0.12, brown: 0.08, heat: 0.8 }, frame: [104, -252, 281, 281], tall: [100, -262, 180, 280], at: "r", room: [0, 0, 0.625, 1] },
    { say: "Meanwhile a small timer fills up with charge. When it is full, it cuts the current. A higher number on the dial fills it more slowly, for darker toast.", set: { charge: 0.86, brown: 0.5 }, frame: [20, -348, 360, 410], tall: [104, -330, 200, 370], at: "tr", room: [0, 0, 0.58, 1] },
    { say: "The magnet lets go, and the spring throws the toast up.", size: "l", set: { pop: 1, heat: 0.0, on: 0, charge: 0, brown: 0.62 }, frame: [-300, -530, 690, 640], tall: [-300, -560, 690, 920], at: "r", room: [0, 0, 0.6, 1] },
    { say: "Pull out the plug and there is no current, so there is no magnet. Nothing holds the lever, and the spring lifts it straight back up.", set: { down: 0.24, pop: 1, fresh: 1, heat: 0, brown: 0.62, on: 0, charge: 0, plug: 0, hand: 1 }, frame: [-545, -480, 950, 560], tall: [-300, -500, 690, 860], at: "bl" },
  ],
  play: { say: "Press the lever and toast the bread. Then pull out the plug and try to make the lever stay down.", set: { down: 0, pop: 1, fresh: 1, heat: 0, brown: 0.62, on: 0, charge: 0, plug: 1, hand: 0 }, frame: [-545, -480, 950, 560], tall: [-300, -500, 690, 860], at: "bl" },
  handles: [
    { key: "plug", min: 0, max: 1, label: "The plug: 0 is out, 1 is in", value: (s) => (s.plug > 0.9 ? "The plug is in, so the magnet can hold the lever" : "The plug is out, so the magnet has no current"), from: 7, at: (s, env) => { const p = plugAt(s.plug, env?.tall); return [p[0] + 26, p[1]]; } },
    { key: "dial", min: 1, max: 5, label: "Browning, from 1 to 5", value: (s) => `The dial is at ${Math.round(s.dial * 10) / 10}. The toast is ${s.dial < 2 ? "pale" : s.dial < 3.6 ? "golden" : "dark"} when it pops up`, from: 7, at: (s) => { const q = polar(19, turnOf(s.dial)); return page(DIAL[0] + q[0], DIAL[1] - q[1]); } },
  ],
  buttons: [{ name: "push", label: "Press the lever", from: 7, lasts: 6, says: (s) => (s.plug > 0.9 ? "The lever stays down while the wires glow. Then the magnet lets go and brown toast jumps up" : "The lever goes down and flies straight back up. The bread is still white") }],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, m = now(s, env), w = space(g, { yaw: 0, pitch: 14 });
    shelf(g, look, { at: [-100, LOW + 33], w: 3600, h: 30 });
    lead(g, look, s.plug, t, m.on, env.tall);
    if (s.pop > 0.5 && !env.hands) steam(g, look, { from: [BREAD, page(0, 440)[1]], dir: [0.1, -1], t, reach: 150, size: 46, amount: phase(s.pop, 0.8, 1) * (1 - phase(s.fresh, 0, 0.12)) * 0.8, n: 14 });
    shell(g, w, look, (hole, f) => works(g, look, s, m, t, hole, f), m.L);
    for (const x of [-206, 206]) g.poly([[x - 28, LOW + 17.4], [x + 28, LOW + 17.4], [x + 21, LOW + 33], [x - 21, LOW + 33]], { fill: g.linear([x - 28, 0], [x + 28, 0], roundStops(shade(look.plum, -0.25))), stroke: look.edge, width: 1.2 }); // rubber feet
    if (m.hand > 0) finger(g, look, { at: [KNOB + 2, page(0, 126 + m.L)[1] + 3 - 900 * (1 - m.hand)], rot: 5, s: 0.86, long: 1700, cast: [15, 19] });
  },
  notes: {
    answer: "Because nothing holds it. Pushing the lever down stretches a spring that pulls the bread up the whole time. In most modern toasters the only thing holding the lever down is an electromagnet, and that works only while current runs. With no plug there is no magnet, and the spring wins.",
    meet: [
      ["Crumbs", "A magnet grips well only when the steel touches it. One crumb on the magnet can be enough to stop the lever from staying down. Pull the plug before you clean it out."],
      ["Older toasters", "Many have a metal catch in place of the magnet. Their levers stay down without power, and a timer or a strip of two metals trips the catch."],
      ["Fire doors", "In many hallways, electromagnets hold the heavy doors open. When the alarm cuts the current, springs swing them shut."],
      ["Stillwater, Minnesota", "Charles Strite worked in a factory where the cafeteria kept burning the toast. His answer was a toaster that popped up by itself."],
    ],
    number: ["1921", "The year Charles Strite got his patent for a toaster that pops up by itself."],
    wrong: ["Something pushes the toast up when it is done.", "The spring pulls from the moment you press the lever. When the toast is done, the magnet lets go."],
    about: { name: "Toaster", wiki: "https://en.wikipedia.org/wiki/Toaster" }, see: ["electricity/electromagnet", "mechanics/spring", "electricity/capacitor", "cooking/maillard-reaction"],
  },
};
