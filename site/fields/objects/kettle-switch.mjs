// A kettle cut down the middle. Its switch sits up in the handle, so it feels steam and never the water.
// The switch is a dome of two metals that pops through when it is hot, a rod, and a lever with a spring that holds it wherever it was thrown.
import { TAU, add, clamp, cubic, lerp, phase, part, polar, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bubbles, cast, coil, current, cut, dropColor, rivet, round, roundStops, steam, water, wire } from "./parts.mjs";

// ---- The disc. A shallow dome held at its rim obeys x³ − x + q = 0, where x is how far it bows and q grows with the temperature.
// It has two resting shapes. The cold one stops existing at 80 degrees and the hot one at 50, so it jumps, and it jumps back 30 degrees cooler.
const TRIP = 80, BACK = 50, FOLD = 2 / (3 * Math.sqrt(3));
function bowAt(T, hot) {
  const q = (FOLD * ((hot ? Math.max(T, BACK) : Math.min(T, TRIP)) - 65)) / 15; let x = hot ? -2 : 2;
  for (let i = 0; i < 24; i++) { const d = 3 * x * x - 1; if (Math.abs(d) < 1e-3) break; x -= (x * x * x - x + q) / d; }
  return hot ? Math.min(x, -1 / Math.sqrt(3)) : Math.max(x, 1 / Math.sqrt(3));
}

// ---- The switch, in its own units: a room 480 by 300 in the top of the handle. The disc is on the left, in the steam. The contacts are on the right, in the dry.
const HEAD = [148, -442], K = 0.375, at = (x, y) => [HEAD[0] + x * K, HEAD[1] + y * K];
const PSI = rad(35), D = [170, 150], R = 100, BOW = 24, PIVOT = [320, 70], TILT = 14.4;
/** Where every part of the lever and the blade is. off: 0 on, 1 off */
function rig(off) {
  const a = rad(lerp(TILT, -TILT, off)), d = [-Math.sin(a), Math.cos(a)], n = [Math.cos(a), Math.sin(a)], on = (k, side = 0) => [PIVOT[0] + d[0] * k + n[0] * side, PIVOT[1] + d[1] * k + n[1] * side];
  const nose = on(135, 72), push = Math.max(0, nose[0] - 377), blade = range(15, (i) => { const y = 14 + (254 * i) / 14; return [381 + push * ((y - 14) / (nose[1] - 14)) ** 1.25, y]; });
  return { a, on, nose, blade, rod: lerp(165, 206, off), rest: blade[13] };
}
/** The disc, cut in half and seen a little from the left: the far half of the dome, then the two metals at the cut. */
function disc(g, look, bow) {
  const c = Math.cos(PSI), s = Math.sin(PSI), pt = (q, f) => [D[0] - bow * (1 - q * q) * c - R * q * Math.sin(f) * s, D[1] + R * q * Math.cos(f)], F = 48;
  for (let j = 4; j >= 0; j--) for (let i = 0; i < F; i++) {
    const f0 = (i / F) * Math.PI, f1 = ((i + 1) / F) * Math.PI, q = (j + 0.5) / 5, f = (f0 + f1) / 2, k = (3.4 * bow * q) / R, l = Math.hypot(1, k);
    const lit = (0.62 + -0.62 * k * Math.cos(f) - 0.3 * k * Math.sin(f)) / l, col = shade(look.blue, lerp(-0.42, 0.42, clamp(lit, 0, 1.15)));
    g.poly([pt(j / 5, f0), pt((j + 1) / 5, f0), pt((j + 1) / 5, f1), pt(j / 5, f1)], { fill: col, stroke: col, width: 0.8 });
  }
  g.line(range(33, (i) => pt(1, (i / 32) * Math.PI)), { stroke: shade(look.blue, 0.55), width: 1.4 });
  const arc = (k) => range(33, (i) => { const y = i / 16 - 1; return [D[0] - bow * (1 - y * y) * c + k, D[1] + R * y]; });
  g.line(arc(1.5), { stroke: look.edge, thick: 17 }).line(arc(-2.4), { stroke: shade(look.blue, 0.2), thick: 7 }).line(arc(4.8), { stroke: look.brass, thick: 7 }).line(arc(1.2), { stroke: look.edge, width: 0.9 });
}
/** The whole switch. */
function works(g, look, { T, bow, off, damp, t, ghost, lab, live }) {
  const m = rig(off), room = [[0, 0], [480, 0], [480, 300], [0, 300]];
  g.poly(room, { fill: g.linear([0, 0], [0, 300], [[0, shade(look.night, -0.1)], [1, mix(look.night, look.plum, 0.5)]]), stroke: look.edge, width: 1.3 });
  // the gap the lever comes up through
  g.poly([[262, -28], [378, -28], [366, 1], [274, 1]], { fill: look.night, stroke: look.edge, width: 1.1 });
  g.with({ clip: [[-70, 0], [232, 0], [232, 300], [-70, 300]] }, () => { for (const [y, r] of [[284, 330], [268, 250]]) steam(g, look, { from: [-46, y], dir: [0.84, -0.54], t: t + r, reach: r, size: 74, lift: 40, n: 18, speed: 0.24, amount: damp, strength: 0.5 }); });
  // the wall between wet and dry, with a hole for the rod
  for (const [y0, y1] of [[0, 139], [161, 300]]) cut(g, look, [[232, y0], [252, y0], [252, y1], [232, y1]], look.plum, { gap: 10 });
  disc(g, look, bow);
  if (ghost > 0) { const b = bowAt(20, false) * BOW; g.line(range(25, (i) => { const y = i / 12 - 1; return [D[0] - b * (1 - y * y) * Math.cos(PSI) - 3, D[1] + R * y]; }), { stroke: look.cream, width: 2.2, dash: [7, 6], cap: "butt", alpha: ghost }); }
  for (const [y, h] of [[26, 28], [246, 28]]) g.rect(150, y, 42, h, { r: 5, fill: g.linear([150, 0], [192, 0], roundStops(look.steel)), stroke: look.edge, width: 1.1 });
  // rod
  round(g, look, { x: m.rod + 6, y: 142, w: 124, h: 16, color: look.cream, across: "y", r: 3 }); round(g, look, { x: m.rod, y: 130, w: 10, h: 40, color: look.cream, across: "y", r: 4 });
  // contacts: a fixed arm, and a blade that springs back against it
  wire(g, look, [[446, 288], [369, 288], [369, 262]], { thick: 8, color: look.brass }); wire(g, look, m.blade, { thick: 7, color: look.brass });
  g.rect(365, 246, 9, 19, { r: 2, fill: shade(look.steel, 0.3), stroke: look.edge, width: 1 }); g.with({ at: m.rest, rot: Math.atan2(m.blade[12][0] - m.blade[14][0], m.blade[14][1] - m.blade[12][1]) }, () => g.rect(-9, -9, 6, 19, { r: 2, fill: shade(look.steel, 0.3), stroke: look.edge, width: 1 })); g.rect(366, 2, 32, 18, { r: 3, fill: look.plum, stroke: look.edge, width: 1.1 });
  // the spring that holds the lever over, on whichever side it was thrown to
  g.spring(m.on(152), [320, 290], { turns: 5, r: 11, color: look.steel, thick: 4 }); g.rect(304, 284, 32, 16, { r: 3, fill: look.plum, stroke: look.edge, width: 1.1 });
  // lever
  const bar = [m.on(-128, -9), m.on(-20, -13), m.on(20, -13), m.on(156, -8), m.on(156, 8), m.on(146, 14), m.on(144, 66), m.on(135, 74), m.on(126, 66), m.on(120, 14), m.on(20, 13), m.on(-20, 13), m.on(-128, 9)];
  g.poly(bar, { fill: g.linear(m.on(0, -13), m.on(0, 13), [[0, shade(look.cream, 0.3)], [1, shade(look.cream, -0.16)]]), stroke: look.edge, width: 1.4 }); rivet(g, look, PIVOT, 11);
  g.with({ at: m.on(-127), rot: m.a }, () => { round(g, look, { x: -46, y: -18, w: 92, h: 36, color: look.brass, across: "y", r: 15, width: 1.4 }); g.line([[-28, -10], [22, -10]], { stroke: shade(look.brass, 0.75), width: 1.6 }); });
  if (lab > 0) g.label(Math.round(T) + " °C", [70, 36], { size: 17, bold: true, color: look.cream, alpha: lab, anchor: "middle" });
  return m;
}

// ---- The kettle, the same size and shape as on the field page
const half = [...cubic([176, -30], [190, -46], [190, -90], [184, -150], 10), ...cubic([184, -150], [176, -230], [156, -300], [128, -352], 14).slice(1)], inner = half.map(([x, y], i) => [x - 13, i ? y : y - 12]), flip = (l) => l.map(([x, y]) => [-x, y]);
const body = [...half, ...flip([...half].reverse())], room = [...inner, ...flip([...inner].reverse())];
const spout = [...cubic([-180, -176], [-226, -196], [-222, -290], [-276, -330], 14), [-252, -350], ...cubic([-252, -350], [-196, -318], [-196, -262], [-165, -258], 14)];
const lid = [[-130, -352], ...cubic([-122, -360], [-110, -396], [-40, -404], [0, -404], 40), ...cubic([0, -404], [40, -404], [110, -396], [122, -360], 40), [130, -352]];
const grip = cubic([310, -330], [350, -190], [312, -46], [176, -17], 30), head = [[138, -440], [150, -452], [326, -452], [338, -440], [338, -318], [288, -318], [276, -320], [146, -320], [138, -330]];
const beside = (l, k) => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / d) * k, p[1] + ((b[0] - a[0]) / d) * k]; });
const cord = cubic([-186, -16], [-260, -14], [-330, 24], [-1500, 14], 60);
// the two wires in the handle, and the bend where each one comes out of the switch
const INNER = beside(grip, 4), OUTER = beside(grip, -4), bend = (x, l) => { const a = at(x, 296), b = l[6], c = l[7]; return [...cubic(a, [a[0], a[1] + 16], [b[0] - (c[0] - b[0]) * 2.4, b[1] - (c[1] - b[1]) * 2.4], b, 14), c]; };
// the way around: cord, up the handle, through the two contacts, down again, through the coil and out
const UP = [...[...cord].reverse(), [-160, -11], ...INNER.slice(8).reverse(), ...bend(446, INNER).reverse(), at(446, 288), at(369, 288), at(371, 256)], DOWN = [at(470, 14), at(470, 290), ...bend(470, OUTER), ...OUTER.slice(8), [150, -20], [150, -72], [0, -72]], OUT = [[0, -112], [-150, -112], [-150, -14], ...cord];
const lidAt = (k) => ({ at: [-26 * k, -150 * k], rot: rad(-7 * k) }), knob = (k) => { const a = rad(-7 * k); return [-26 * k + 424 * Math.sin(a), -150 * k - 424 * Math.cos(a)]; };

function kettle(g, look, s, m, t) {
  const top = -236, on = 1 - s.off, hazy = s.steam * (1 - s.open), L = lidAt(s.lid);
  cast(g, look, [body, spout, head, [[-186, 0], [186, 0], [180, -34], [-180, -34]]], { by: [15, 19] });
  g.line(grip.map((p) => add(p, [15, 19])), { stroke: dropColor(look.ground, look), thick: 42, cap: "butt" });
  g.line(cord.map((p) => add(p, [8, 10])), { stroke: dropColor(look.ground, look), thick: 15 }); wire(g, look, cord, { thick: 15, color: look.plum });
  // handle, with a channel cut along it for the two wires
  wire(g, look, grip, { thick: 42, color: look.plum }); g.line(grip, { stroke: look.edge, thick: 19, cap: "butt" }).line(grip, { stroke: look.night, thick: 17, cap: "butt" });
  g.poly(spout, { fill: g.linear([-276, -200], [-170, -260], roundStops(look.mint)), stroke: look.edge, width: 1.4 });
  g.with({ at: add(L.at, [15, 19]), rot: L.rot }, () => g.poly(lid, { fill: dropColor(look.ground, look) }));
  g.poly(room, { fill: g.linear([-186, 0], [186, 0], [[0, shade(look.mint, -0.6)], [0.3, shade(look.mint, -0.42)], [0.75, shade(look.mint, -0.24)], [1, shade(look.mint, -0.4)]]), stroke: look.edge, width: 1 });
  const E = { a: [0, -112], b: [0, -72], r: 122, turns: 3, thick: 9, tilt: 0.2, wide: true, color: look.steel }, leads = [[[-150, -36], [-150, -112], [0, -112]], [[150, -36], [150, -72], [0, -72]]];
  coil(g, look, { ...E, part: "back" }); water(g, look, room, top, { rx: 154, deep: 0.62 });
  g.with({ clip: room }, () => {
    if (s.boil > 0.02) g.circle([0, -96], 210, { fill: g.radial([0, -96], 210, [[0, alpha(look.hot, 0.4 * s.boil * on)], [1, alpha(look.hot, 0)]]) });
    bubbles(g, look, { from: range(24, (i) => [122 * Math.sin((i / 24) * TAU), -116 + 22 * Math.cos((i / 24) * TAU)]), level: top, t, amount: s.boil, n: 90, size: 12, speed: 1.1 });
  });
  coil(g, look, { ...E, part: "front" }); for (const l of leads) wire(g, look, l, { thick: 9, color: look.steel });
  // steam gathers under the lid
  g.with({ clip: s.lid > 0.02 ? [...inner, [115, -900], [-115, -900], ...flip([...inner].reverse())] : room }, () => { for (const [x, d, r] of [[-90, 0, 86], [-24, 3, 128], [52, 7, 110]]) steam(g, look, { from: [x, top + 6], dir: [0.42, -0.91], t: t + d, reach: r, size: 84, lift: 10, n: 18, speed: 0.22, amount: hazy, strength: 0.4 }); });
  for (const f of [(l) => l, flip]) cut(g, look, [...f(half), ...f([...inner].reverse())], look.mint, { slope: Math.PI / 4, gap: 7 });
  cut(g, look, [[-176, -30], [176, -30], [174, -44], [-174, -44]], look.mint, { gap: 7 });
  // lid
  g.with(L, () => { g.poly(lid, { fill: g.linear([-130, 0], [130, 0], roundStops(look.mint)), stroke: look.edge, width: 1.4 }).rect(-134, -356, 268, 9, { r: 4, fill: look.brass, stroke: look.edge, width: 1.1 }); round(g, look, { x: -9, y: -416, w: 18, h: 14, color: look.brass }); g.circle([0, -424], 15, { fill: g.radial([0, -424], 15, [[0, shade(look.plum, 0.5)], [0.6, look.plum], [1, shade(look.plum, -0.3)]], [-5, -430]), stroke: look.edge, width: 1.3 }); });
  // base, cut open for the wires
  round(g, look, { x: -186, y: -32, w: 372, h: 32, color: look.plum, r: 5 }); g.rect(-172, -25, 366, 17, { r: 3, fill: look.night, stroke: look.edge, width: 1 });
  wire(g, look, [[-186, -11], [176, -11], ...INNER.slice(7).reverse()], { thick: 4, color: look.steel }); wire(g, look, [...OUTER.slice(7), [150, -20], [150, -38]], { thick: 4, color: look.steel }); wire(g, look, [[-150, -38], [-150, -18], [-186, -16]], { thick: 4, color: look.steel });
  // the head of the handle
  cut(g, look, head, look.plum, { gap: 6 });
  g.poly([[119, -347], [150, -347], [150, -331], [126, -331]], { fill: mix(look.night, look.mint, 0.3), stroke: look.edge, width: 1 });
  g.poly([[302, -331], [329, -331], [331, -316], [298, -316]], { fill: look.night });
  g.with({ at: HEAD, scale: K }, () => { works(g, look, { T: s.T, bow: s.bow * BOW, off: s.off, damp: hazy, t, ghost: s.ghost, lab: s.lab });
    const thin = (l) => wire(g, look, l, { thick: 10.7, color: look.steel }); thin([[392, 12], [470, 12], [470, 302]]); thin([[446, 288], [446, 302]]); });
  for (const p of [bend(446, INNER), bend(470, OUTER)]) wire(g, look, p, { thick: 4, color: look.steel });
  const blade = [...rig(s.off).blade].reverse().map((b) => at(b[0], b[1])); for (const l of [UP, [...blade, ...DOWN], OUT]) current(g, look, l, { t, on: clamp(on * 1.6 - 0.6), gap: 22, speed: 46, size: 1.7 });
  // steam out of the spout, and out of the top when the lid is off
  steam(g, look, { from: [-266, -344], t, amount: s.steam * (1 - 0.75 * s.open), reach: 280, size: 54 });
  for (const [x, d, r, q] of [[-66, 0, 250, 0.1], [6, 3, 440, -0.1], [72, 6, 300, -0.32], [-20, 9, 350, -0.22]]) steam(g, look, { from: [x, -300], dir: [q, -0.97], t: t + d, amount: s.steam * s.open, reach: r, size: 96, lift: 40, n: 24, speed: 0.24, strength: 0.27 });
}

/** On the last screen the switch works by itself: the lid decides whether steam reaches the disc. done: it has clicked off, and stays off. */
function now(s, env) {
  if (!env.hands) { const f = phase(s.flip, 0.42, 0.6), wob = f > 0 && f < 1 ? 0.1 * Math.sin(f * Math.PI) : 0; return { ...s, open: phase(s.lid, 0.05, 0.4), bow: lerp(bowAt(s.T, false), bowAt(s.T, true), f) - wob, off: phase(s.trip, 0.47, 0.64) }; }
  const u = env.since.on ?? Infinity, open = phase(s.lid, 0.05, 0.4), hot = u === Infinity ? 1 : phase(u, 2.4, 4.6), T = 20 + 75 * hot * (1 - open), done = s.done > 0.5, hotSide = done ? T > BACK : T > TRIP;
  const f = hotSide ? (done ? 1 : phase(T, TRIP, TRIP + 3)) : 0, off = done ? 1 : phase(T, TRIP + 0.6, TRIP + 3.6), fade = done ? 0 : 1 - part(T, 83, 95), press = u < 0.3 ? 1 - phase(u, 0.1, 0.28) : 0;
  return { ...s, T, open, bow: lerp(bowAt(T, false), bowAt(T, true), f), off: Math.max(off, press), boil: (u === Infinity ? 1 : phase(u, 0.5, 3)) * fade, steam: (u === Infinity ? 1 : phase(u, 1.8, 3.2)) * (0.1 + 0.9 * fade) * (done ? 0 : 1) };
}

export default {
  ask: "How does a kettle know that the water has boiled?",
  live: true, still: 3.2,
  opening: { T: 20, flip: 0, trip: 0, boil: 1, steam: 1, lid: 0, lab: 0, ghost: 0, done: 0 },
  frame: [-290, -480, 640, 490], tall: [-290, -500, 640, 560],
  title: { set: { T: 72 }, frame: [-70, -492, 420, 420], tall: [-70, -520, 420, 480], at: "r", room: [-0.05, 0.04, 0.475, 1.04] },
  beats: [
    { say: "A coil at the bottom heats the water. In this kettle the switch is far above it, up in the handle, where it never touches the water.", set: { boil: 0.22, steam: 0 }, frame: [-290, -480, 640, 500], tall: [-200, -540, 550, 580], at: "l" },
    { say: "Boiling water turns into steam. It fills the space under the lid and slips through a small hole into the handle.", set: { T: 26 }, frame: [10, -468, 340, 212], tall: [70, -486, 280, 300], at: "bl" },
    { say: "A small disc waits in the steam. It is a shallow dome made of two metals joined face to face, blue outside and gold inside.", set: { T: 30, lab: 1 }, frame: [150, -449, 118, 113], tall: [146, -446, 96, 118], at: "bl" },
    { say: "The steam heats both metals, and heat makes them grow. The gold one on the inside grows more, so it pushes the dome flatter.", set: { T: 79, lab: 1, ghost: 1 }, frame: [160, -447, 112, 109], tall: [146, -446, 96, 118], at: "bl" },
    { say: "Suddenly the dome pops through, like the lid of a jam jar.", size: "l", set: { T: 84, flip: 1, trip: 1, boil: 0, steam: 0.6, lab: 1 }, frame: [118, -486, 258, 178], tall: [138, -500, 200, 200], at: "r" },
    { say: "It kicks a rod, the rod tips a lever, and two contacts come apart. The current stops.", set: { T: 80, flip: 1, trip: 1, boil: 0, steam: 0.3, lab: 1 }, frame: [214, -458, 134, 118], tall: [222, -470, 112, 150], at: "bl" },
    { say: "The disc cools and pops back. The switch stays off, because a small spring holds the lever over until somebody presses it.", set: { T: 38, flip: 0, trip: 1, boil: 0, steam: 0, lab: 1 }, frame: [166, -482, 186, 162], tall: [160, -500, 182, 200], at: "r" },
    { say: "Leave the lid off and the steam drifts away. The disc stays cool, so the kettle boils on and on. The switch can't feel the water, only the steam.", set: { lid: 1 }, frame: [-290, -640, 640, 650], tall: [-200, -690, 550, 720], at: "l" },
  ],
  play: { say: "Lower the lid slowly. Find how close it must come before the steam turns the kettle off.", set: { lid: 1 }, frame: [-190, -604, 540, 500], tall: [-190, -690, 540, 720], at: "r" },
  handles: [{ keys: ["lid", "done"], ranges: [[0, 1], [0, 1]], label: ["How high the lid is", "Switched off, 1, or on, 0"], from: 9, value: (s, env) => { const n = now(s, env); return `The disc is at ${Math.round(n.T)} degrees. The kettle is ${n.off > 0.5 ? "off" : "on"}`; }, keeps: true, at: (s) => knob(s.lid),
    drag: ([, y], s, env) => ({ lid: clamp((-424 - y) / 150), done: now(s, env).off > 0.9 && (env.since.on ?? Infinity) > 0.4 ? 1 : s.done > 0.5 ? 1 : 0 }) }],
  buttons: [{ name: "on", label: "Switch it on", says: "The kettle is on and the water boils", from: 9, lasts: 6, set: { done: 0 } }],
  draw(g, s, env) { kettle(g, env.look, now(s, env), null, env.t ?? 0); },
  notes: {
    answer: "Most electric kettles feel the steam. When water boils, steam fills the kettle and slips through a small hole to a disc in the handle, or down a tube to one in the base. The disc is made of two metals that grow by different amounts when they get hot. It bends, pops through, and pushes a lever that cuts the power.",
    meet: [
      ["In the mountains", "At 3,000 meters water boils near 90 degrees. This kind of disc pops well below 100, so the kettle still turns itself off up there. Some other kettles boil on until somebody turns them off."],
      ["Cambridge, England", "John Taylor, whose switches are in kettles all over the world, also gave his old college its Corpus Clock, with a metal grasshopper that eats the seconds."],
      ["Hand warmers", "The metal button in a reusable gel hand warmer is a small dished disc. It pops through under your thumb in the same way."],
      ["Hair dryers", "A small disc of two metals sits near the heater. If the air stops moving, it gets too hot, bends and cuts the power."],
    ],
    number: ["30°", "About how far a kettle's disc has to cool, in Celsius, before it pops back to its first shape."],
    wrong: ["A thermometer in the water turns the kettle off.", "In most kettles the switch never touches the water. With the lid open it may never click off, and the kettle can boil dry. Many kettles have a second switch under the heater that cuts the power then."],
    about: { name: "Bimetallic strip", wiki: "https://en.wikipedia.org/wiki/Bimetallic_strip" }, see: ["chemistry/boiling", "chemistry/pressure-and-boiling", "electricity/circuit", "objects/toaster"],
  },
};
