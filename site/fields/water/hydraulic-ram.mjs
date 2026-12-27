// A stream, a long pipe, two valves and a dome of air. The water in the pipe gathers speed, its way out slams shut, and the jolt sends a little of it up a hill. One beat is computed: speed, push, valves, and how much goes where.
import { P, TAU, along, clamp, hash, lerp, length, phase, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bend, collar, depth, drop, flap, gauge, jet, jetPath, pipe, round, splash, tube, turned, vat, wall, water, wave } from "./parts.mjs";

// ---- 60 units to a meter. The stream is 2 meters above the machine. Pipes and machine are drawn large so the water shows.
const M = 60, G = 9.81, AX = 120, FALL = 2, WX = 580, GX = 646, DX = 722, RD = 36, BORE = 30;
const DRIVE = bend([[-14, 34], [62, 34], [496, AX], [546, AX]], 70), LONG = length(DRIVE) / M;
const VMAX = 2.1, KEEP = 0.8, REST = 0.2; // the speed that sweeps the valve shut, in meters a second, what the slam leaves of it, and the pause before the valve drops
const beat = (Hd) => { const a = (VMAX * LONG) / (G * FALL), b = (KEEP * VMAX * LONG) / (G * (Hd - FALL)); return { a, b, T: a + b + REST, run: (VMAX * a) / 2, up: (KEEP * VMAX * b) / 2 }; };
/** One beat. u: 0 to 1 the water speeds up, 1 to 2 it is stopped and squeezes into the dome, 2 to 3 the first valve drops open again. */
function at(u, Hd) {
  const B = beat(Hd), v = u < 1 ? u : u < 2 ? lerp(1, KEEP, phase(u, 1, 1.07)) * (2 - u) : 0, inn = u < 1 ? 0 : u < 2 ? 1 - (2 - u) ** 2 : 1, time = u < 1 ? u * B.a : u < 2 ? B.a + (u - 1) * B.b : B.a + B.b + (u - 2) * REST;
  const open = 1 - phase(u, 0.9, 1) + phase(u, 2.3, 2.85), push = u < 1 ? 0.8 * u * u : u < 2 ? lerp(0.8, Hd + 1.5 * Math.exp(-(u - 1) * 7) * Math.cos((u - 1.05) * 26), phase(u, 1, 1.06)) : lerp(Hd, 0, phase(u, 2, 2.8));
  return { v, open, q: v * open, up: phase(u, 1.03, 1.2) * (1 - phase(u, 1.82, 2.04)), push, gone: B.run * Math.min(1, u) ** 2 + B.up * inn, level: ((B.up * inn - (B.up / B.T) * time) * M * (BORE / 2) ** 2) / RD ** 2, jolt: Math.exp(-(((u - 1.06) / 0.07) ** 2)), inn };
}
const clock = (t, Hd) => { const B = beat(Hd), n = Math.floor(t / B.T), r = t - n * B.T; return { u: r < B.a ? r / B.a : r < B.a + B.b ? 1 + (r - B.a) / B.b : 2 + (r - B.a - B.b) / REST, n }; };
const share = (Hd) => { const B = beat(Hd); return B.up / (B.up + B.run); }; // the part of the water that goes up
const now = (s, t) => { const a = at(s.u, s.hill); if (s.run <= 0) return a; const c = clock(t, s.hill), B = beat(s.hill), b = at(c.u, s.hill); b.gone += c.n * (B.run + B.up); return Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], s.run)])); };

// ---- The land
const bank = (y) => 880 + (340 * (30 - y)) / 590; // the face of the hill
const tank = (Hd) => { const mouth = AX - Hd * M, floor = mouth + 80, x = bank(floor); return { mouth, floor, x, tub: x - 46 }; };
const climb = (Hd) => { const k = tank(Hd); return bend([[757, 78], [896, 78], [k.x + 20, k.floor + 34], [k.x + 20, k.mouth - 14], [k.tub + 8, k.mouth - 14], [k.tub + 8, k.mouth + 8]], 24); };
const TOP = [[28, -10], [70, -15], [130, -10], [300, 22], [470, 56], [484, 60]], rough = (y) => 5 * Math.sin(y * 0.045) + 3 * Math.sin(y * 0.11 + 1);
const SLOPE = through([[836, 34], [862, 32], ...range(30, (i) => { const y = 24 - i * 20; return [bank(y) + rough(y) * clamp(i / 3), y]; }), [1234, -574], [1290, -584]], 5);
function land(g, look) {
  const [vx0, vy0, vx1, vy1] = g.env.view, soil = mix(look.ground, look.edge, 0.56), low = Math.max(vy1, 300) + 60, shape = [[28, 62], ...TOP, [484, 228], [836, 228], ...SLOPE, [Math.max(vx1, 1300) + 60, -588], [Math.max(vx1, 1300) + 60, low], [Math.min(vx0, -300) - 60, low], [Math.min(vx0, -300) - 60, 92], [-40, 84]];
  g.poly(shape, { fill: soil });
  g.with({ clip: shape }, () => { for (let i = 0; i < 210; i++) { const x = -260 + hash(i, 1) * 1700, dy = hash(i, 2) ** 1.4 * 150, face = x < 484 ? (x < 28 ? 90 : 14 + Math.max(0, x - 130) * 0.13) : x < 880 ? 238 : 40 - ((x - 880) * 590) / 340, y = x > 880 ? face + 40 + dy * 3 : face + 14 + dy * (x > 484 && x < 880 ? 0.5 : 0.9), r = 4 + 9 * hash(i, 3); if (x < vx0 - 20 || x > vx1 + 20 || y > vy1 + 20 || y < vy0 - 20) continue; g.poly(range(8, (k) => [x + Math.cos((k / 8) * TAU) * r * (0.8 + 0.4 * hash(i * 9 + k, 4)), y + Math.sin((k / 8) * TAU) * r * 0.62 * (0.8 + 0.4 * hash(i * 9 + k, 5))]), { fill: shade(soil, 0.08), stroke: shade(look.ground, 0.12), width: 0.8, alpha: 0.75 }); } });
  for (const [line, side] of [[TOP, 0], [[...SLOPE, [1500, -588]], 1]]) { g.line(line, { stroke: shade(look.deep, -0.12), thick: 7 }); const L = length(line), n = Math.floor(L / 8); for (let i = 0; i < n; i++) { const { p } = along(line, (i + hash(i, 3)) / n), q = 5 + 9 * hash(i, 5 + side); if (p[0] < vx0 - 9 || p[0] > vx1 + 9 || p[1] < vy0 - 9 || p[1] > vy1 + 20) continue; g.line([p, [p[0] - 2 * side + 3 * (hash(i, 9) - 0.5), p[1] - q]], { stroke: mix(look.deep, look.water, 0.35 * hash(i, 7)), thick: 1.6 }); } }
}
/** Water thrown out around the first valve. Each bead left the valve a moment ago, at the speed the water had then. */
function spray(g, look, s, t, half) {
  const DT = 0.034, k0 = Math.floor(t / DT), ways = range(14, (i) => (i + 0.5) / 14 * TAU + 0.12), g1 = G * M;
  for (const [i, w] of ways.entries()) {
    const cx = Math.cos(w), near = Math.sin(w) > 0; if (near !== half) continue; let run = []; const runs = [run];
    for (let k = 0; k < 27; k++) { const te = (k0 - k) * DT, age = t - te, c = clock(te + 200 * beat(s.hill).T, s.hill), q = lerp(at(s.u, s.hill).q, s.run > 0 ? at(c.u, s.hill).q : 0, s.run); const x = WX + cx * (15 + (26 + 62 * q * (0.85 + 0.3 * hash(i, 4))) * age), y = 63 + Math.sin(w) * 3 - (60 + 95 * hash(i, 2)) * q * age + (g1 * age * age) / 2; if (q < 0.06 || y > 197) { if (run.length) runs.push((run = [])); continue; } if (run.length && Math.hypot(x - run.at(-1)[0], y - run.at(-1)[1]) > 15) runs.push((run = [])); run.push([x, y]); if ((k + i) % 3 === 0) g.circle([x + 3 * (hash(k0 - k, i) - 0.5), y], 1.5 + 1.6 * hash(k0 - k + i * 31, 6), { fill: look.foam, alpha: clamp(q * 4) * 0.95 }); }
    for (const r of runs) if (r.length > 1) g.line(r, { stroke: mix(look.water, look.foam, near ? 0.55 : 0.25), thick: near ? 3.4 : 2.6, alpha: near ? 0.62 : 0.5 });
  }
}

export default {
  ask: "This pump has no motor, and still it sends water uphill, higher than the stream it came from. What drives it?",
  live: true, still: 0.86,
  opening: { u: 0, run: 0, hill: 8, dye: 0, train: 0, marks: 0, spring: 0, drip: 0 },
  frame: [-70, -430, 1240, 680], tall: [-30, -470, 1200, 760],
  title: { set: { run: 1 }, frame: [452, -51, 400, 296], tall: [543, -70, 236, 330], at: "bl" },
  beats: [
    { say: "A stream drops two meters into this pump. Clack, clack, clack: with each beat, a little more of the water reaches a tank eight meters up.", at: "tl", set: { run: 1, marks: 1, drip: 1 }, frame: [-90, -430, 1300, 690], tall: [150, -520, 1040, 860], room: [0, 0.05, 1, 1] },
    { say: "The stream runs down ten meters of pipe and out through an open valve. Nothing stands in its way, so it goes faster and faster, and drags harder at the valve.", at: "bl", set: { u: 0.72, train: 1 }, frame: [-70, -70, 900, 316], tall: [330, -110, 480, 520] },
    { say: "The rushing water slams its own way out shut.", at: "tl", size: "l", set: { u: 1 }, frame: [528, -22, 104, 146], tall: [526, -26, 112, 180] },
    { say: "But ten meters of water were on the move together, like a train, and a train can't stop at once. It piles into the shut valve and the push jumps. The dial shows how high that push could lift water: eight meters.", at: "bl", set: { u: 1.25, train: 1 }, frame: [330, -56, 480, 312], tall: [462, -80, 322, 360] },
    { say: "The jolt throws open a second valve. A little water shoots up into the dome, until the water in the pipe has lost its speed.", at: "tr", set: { u: 1.72, dye: 1 }, frame: [640, -54, 164, 186], tall: [648, -56, 150, 206] },
    { say: "Now the push is gone, so the first valve drops open by its own weight, and it starts again. The air trapped in the dome is a spring. Each jolt squeezes it, and between jolts it keeps pushing, so the water climbs without a break.", at: "tl", set: { u: 3, run: 1, spring: 1 }, frame: [596, -86, 250, 284], tall: [640, -66, 180, 260] },
    { say: "Out of every six liters, five fall two meters and run away. Their fall pays for the sixth, which climbs to the tank. What is left over goes into the clack and the splash.", at: "tl", set: { run: 1, marks: 1, drip: 1 }, frame: [-90, -430, 1300, 690], tall: [380, -520, 840, 900], room: [0, 0.05, 1, 1] },
  ],
  play: { say: "Drag the tank up and down the hill. The higher it stands, the less water each clack can send there. Find the highest spot that still gets one liter in five.", at: "tl", set: { u: 0, run: 1, marks: 1, drip: 1, hill: 6 }, frame: [-90, -580, 1330, 840], tall: [380, -600, 850, 960], room: [0, 0.05, 1, 1] },
  handles: [{ key: "hill", min: 4.4, max: 10, label: "Height of the tank, in meters", from: 8, value: (s) => `The tank is ${(Math.round(s.hill * 10) / 10)} meters up and gets 1 liter in ${Math.round(1 / share(s.hill))}`, at: (s) => { const k = tank(s.hill); return [k.tub, k.floor - 26]; } }],
  draw(g, s, env) {
    const { look, px } = env, t = (env.t ?? 0) + 0, m = now(s, t), iron = look.iron, dark = mix(look.ground, look.edge, 0.62), k = tank(s.hill), way = climb(s.hill), B = beat(s.hill);
    // ---- the stream and the land
    water(g, look, [[-900, -4], [30, -4], [34, 66], [-40, 88], [-900, 96]], { level: 0, t, amp: 1.8, over: 230 });
    land(g, look);
    wall(g, look, [484, 58, 500, 232]); wall(g, look, [820, 28, 836, 232]);
    pipe(g, look, [[814, 201], [1500, 262]], { bore: 18, wall: 5, from: 150, over: 300, flow: 60, t, level: undefined });
    water(g, look, [500, 188, 820, 218], { level: 197, t, amp: 1.2 + 1.4 * m.q, from: 150, over: 200, glints: 0 }); wall(g, look, [484, 214, 836, 232]);
    // ---- the pipe that comes down from the stream
    const lane = (o) => g.line(DRIVE, { stroke: look.foam, thick: 1.6, alpha: o.a, dash: o.d, dashAt: -o.at });
    pipe(g, look, DRIVE, { bore: BORE, from: 0, over: 300, flow: 1, t: m.gone * M });
    if (s.run < 1 && m.v > 0.02) for (const [d, a] of [[[46, 60], 0.75], [[20, 90], 0.5]]) lane({ d, a: a * m.v * (1 - s.run), at: t * 190 });
    for (const u of [0.24, 0.5, 0.76]) { const q = along(DRIVE, u); collar(g, look, q.p, q.dir, { r: 25, long: 16 }); }
    g.line(range(5, (i) => [[-20 + i * 5, 17], [-20 + i * 5, 51]]), { stroke: shade(look.brass, 0.1), thick: 2.2 });
    for (const [x, h, b] of [[36, 74, 5], [44, 58, 9], [52, 88, 4], [61, 50, 12], [70, 66, 8]]) { const q = range(9, (i) => [x + b * (i / 8) ** 2 + 1.2 * Math.sin(t * 0.8 + x) * (i / 8) ** 2, -8 - h * (i / 8)]); g.line(q, { stroke: mix(look.deep, look.water, 0.3), thick: 1.8 }); if (h > 60) g.line(q.slice(5, 8), { stroke: shade(look.timber, -0.3), thick: 5.5 }); }
    // ---- the pipe that climbs the hill
    pipe(g, look, way, { bore: 14, wall: 4, from: k.mouth - 20, over: 560, flow: 46, t: (B.up / B.T) * t * 6 });
    // ---- the tank on its deck, and the water that gets there
    const lit = shade(look.timber, 0.05), d0 = k.x - 92; for (const [a, b] of [[[d0 + 8, k.floor + 8], [bank(k.floor + 92) + 10, k.floor + 92]], [[d0 + 52, k.floor + 8], [bank(k.floor + 60) + 10, k.floor + 60]]]) g.line([a, b], { stroke: look.edge, thick: 9 + 2.4 * px }).line([a, b], { stroke: shade(look.timber, -0.18), thick: 9 });
    g.rect(d0, k.floor, 108, 10, { fill: g.linear([0, k.floor], [0, k.floor + 10], [[0, shade(lit, 0.3)], [1, shade(lit, -0.3)]]), stroke: look.edge, width: 1.3 });
    const tub = { r: 36, h: 54, level: 36, cut: [-0.72, 0.62], n: 3, t }; vat(g, look, [k.tub, k.floor], { ...tub, part: "back" });
    const mouth = [k.tub + 8, k.mouth + 8], fall = jetPath(mouth, 0.5, k.floor - 36, 1, 16), thick = clamp(11 * Math.sqrt(B.up / B.T / 0.16), 4, 14); jet(g, look, fall, { thick, v: 160, t, broken: 0.8 }); splash(g, look, [mouth[0], k.floor - 36], { size: thick * 0.9, t }); vat(g, look, [k.tub, k.floor], { ...tub, part: "front" });
    // ---- the machine. Behind it, the far half of the spray
    spray(g, look, s, t, false);
    g.shadow([660, 214], 150, 6, 0.6);
    for (const x of [562, 752]) g.poly([[x - 9, 140], [x + 9, 140], [x + 15, 214], [x - 15, 214]], { fill: round(g, [x - 13, 0], [x + 13, 0], iron, 0.8), stroke: look.edge, width: 1.3 });
    const metal = g.linear([0, 94], [0, 146], [[0, shade(iron, 0.4)], [0.2, iron], [1, shade(iron, -0.4)]]);
    g.rect(542, 95, 236, 50, { r: 9, fill: metal, stroke: look.edge, width: 1.5 }).rect(553, 63, 54, 38, { r: 3, fill: round(g, [553, 0], [607, 0], iron, 0.8), stroke: look.edge, width: 1.4 });
    const wet = depth(g, look, 0, 300); g.poly([[544, 104], [560, 104], [560, 72], [567, 72], [567, 63], [593, 63], [593, 72], [600, 72], [600, 104], [709, 104], [709, 94], [735, 94], [735, 104], [768, 104], [768, 136], [544, 136]], { fill: wet, stroke: look.edge, width: 1.2 });
    for (const [i, d] of [[27, 33, 9, 41], [14, 38, 33, 27], [8, 47, 21, 30]].entries()) g.line(bend([[548, 112 + i * 8], [[591, 581, 570][i], 112 + i * 8], [[595, 585, 565][i], 88]], 12), { stroke: look.foam, thick: 1.5, alpha: 0.55 * m.q, dash: d, dashAt: -m.gone * M - (1 - s.run) * t * 190 + i * 21 }).line(bend([[596, 113 + i * 8], [[716, 723, 730][i], 113 + i * 8], [[716, 723, 730][i], 92]], 14), { stroke: look.foam, thick: 1.5, alpha: 0.6 * m.up, dash: d, dashAt: -m.gone * M + i * 17 });
    collar(g, look, [541, AX], [1, 0], { r: 30, long: 16 }); turned(g, look, [[28, 0], [28, 9], [20, 12], [6, 14]], iron, { at: [772, AX], rot: -Math.PI / 2 });
    // ---- the first valve: a disc on a stem, with iron rings for weight. Open, it hangs from the bridge.
    const y = 72 + 13.5 * m.open; for (const x of [557, 603]) g.rect(x - 3.5, 24, 7, 40, { fill: round(g, [x - 3.5, 0], [x + 3.5, 0], iron), stroke: look.edge, width: 1.1 });
    turned(g, look, [[2.8, 0], [2.8, 78]], look.brass, { at: [WX, y - 78] }); turned(g, look, [[4, 0], [15.5, 2.5], [15.5, 7.5], [9, 10], [3, 11]], look.brass, { at: [WX, y] });
    g.rect(551, 20, 58, 9, { r: 2, fill: g.linear([0, 20], [0, 29], [[0, shade(iron, 0.45)], [0.4, iron], [1, shade(iron, -0.35)]]), stroke: look.edge, width: 1.2 });
    for (const [i, r] of [15, 15, 12].entries()) turned(g, look, [[r - 1, 0], [r, 1.2], [r, 6.8], [r - 1, 8]], shade(iron, i % 2 ? -0.12 : 0.02), { at: [WX, y - 73 - i * 8] }); turned(g, look, [[2, 0], [5, 1], [5, 6], [2, 7]], look.brass, { at: [WX, y - 96] });
    if (m.jolt > 0.02) for (const a of [-2.75, -2.45, -0.7, -0.4]) { const c = [WX + Math.cos(a) * 34, 66 + Math.sin(a) * 26], e = [WX + Math.cos(a) * lerp(38, 58, m.jolt), 66 + Math.sin(a) * lerp(30, 48, m.jolt)]; g.line([c, e], { stroke: look.foam, thick: 2.4, alpha: m.jolt }); }
    // ---- the dome: water below, trapped air above
    const top = -8, dome = (r) => [[-r, 95], ...range(25, (i) => { const a = Math.PI + (i / 24) * Math.PI; return [r * Math.cos(a), top + r * Math.sin(a)]; }), [r, 95]].map(([x, yy]) => [DX + x, yy]), lvl = 40 - m.level, inside = dome(RD);
    g.poly(dome(RD + 7), { fill: round(g, [DX - RD - 7, 0], [DX + RD + 7, 0], look.brass, 0.8), stroke: look.edge, width: 1.6 }).poly(inside, { fill: g.linear([DX - RD, 0], [DX + RD, 0], [[0, shade(dark, -0.2)], [0.35, shade(dark, 0.12)], [1, shade(dark, -0.3)]]), stroke: look.edge, width: 1.1 });
    water(g, look, inside, { level: lvl, t: t * 2, amp: 0.7 + 1.2 * m.up, from: lvl - 40, over: 260, glints: 0 });
    // as many dots as the air is thick: the same air fills whatever room the water leaves it
    const room = lvl - (top - RD), n = 210; for (let i = 0; i < n; i++) { const f = hash(i, 3) * TAU, yy = top - RD + 3 + (room - 6) * ((i * 0.7548777 + 0.5) % 1) + 1.2 * Math.cos(t * 1.7 + f), half = (yy < top ? Math.sqrt(Math.max(0, RD * RD - (yy - top) ** 2)) : RD) - 3, x = DX + (((i * 0.569841 + 0.5) % 1) * 2 - 1) * half + 1.2 * Math.sin(t * 1.4 + f); g.circle([x, yy], Math.max(1.05, 0.9 * px), { fill: look.foam, alpha: 0.85 }); }
    g.rect(DX + RD - 1, 71, 9, 14, { fill: depth(g, look, 0, 300) }); collar(g, look, [782, 78], [1, 0], { r: 15, long: 10 });
    g.rect(670, 88, 104, 8, { r: 2, fill: g.linear([0, 88], [0, 96], [[0, shade(look.brass, 0.45)], [0.4, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 }).rect(709, 87, 26, 10, { fill: wet }); for (const x of [676, 768]) g.rect(x - 4, 83, 8, 5, { r: 1, fill: round(g, [x - 4, 0], [x + 4, 0], iron), stroke: look.edge, width: 1 });
    if (m.up > 0.02) for (let i = 0; i < 5; i++) { const w = (i - 2) * 4.4; g.line(range(8, (j) => { const v = (j / 7) * m.up; return [DX + 4 + w * (1 + v * 1.1) + 9 * v, 96 - 44 * v * (1 - 0.1 * Math.abs(i - 2))]; }), { stroke: look.foam, thick: 1.8, alpha: 0.7 * m.up }); }
    flap(g, look, [706, 85], 33, 0, m.up, { swing: -0.95, thick: 4.4 });
    // the push of the squeezed air, as long as the push is strong
    if (s.spring > 0) for (const x of [-20, 0, 20]) { const l = 6 * s.hill, y1 = lvl - 3, c = DX + x; g.poly([[c - 2, y1 - l], [c + 2, y1 - l], [c + 2, y1 - 10], [c + 5.5, y1 - 10], [c, y1], [c - 5.5, y1 - 10], [c - 2, y1 - 10]], { fill: look.porcelain, stroke: look.edge, width: 1, alpha: s.spring }); }
    gauge(g, look, [GX, 97], { r: 21, value: Math.max(0, m.push), max: 12, marks: 6, unit: "m" });
    spray(g, look, s, t, true);
    for (const x of [-34, 30]) splash(g, look, [WX + x, 197], { size: 9 * m.q, t: t + x + 100, alpha: clamp(m.q * 3), n: 10 });
    // ---- the moving water, as an arrow. Its length is the speed.
    if (s.train > 0 && m.v > 0.02) { const L = length(DRIVE), l = (230 * m.v) / L, e = 0.86, q = range(24, (i) => along(DRIVE, e - l + (l * i) / 23).p), h = along(DRIVE, e), n = [-h.dir[1], h.dir[0]], tip = [h.p[0] + h.dir[0] * 20, h.p[1] + h.dir[1] * 20], f = s.train * clamp(m.v * 6), head = [[h.p[0] + n[0] * 11, h.p[1] + n[1] * 11], tip, [h.p[0] - n[0] * 11, h.p[1] - n[1] * 11]]; g.line(q, { stroke: look.edge, thick: 9 + 2.4 * px, alpha: f, cap: "butt" }).poly(head, { fill: look.porcelain, stroke: look.edge, width: 1.3, alpha: f }).line(q, { stroke: look.porcelain, thick: 9, alpha: f, cap: "butt" }); }
    // ---- heights
    if (s.marks > 0) {
      const a = s.marks, dash = (p, q) => g.line([p, q], { stroke: look.ink, width: 1, alpha: 0.5 * a, dash: [5 * px, 5 * px], cap: "butt" }), size = env.tall ? 14 : 16, dim = (x, y0, y1) => g.line([[[x, y0], [x, y1]], [[x - 6, y0], [x + 6, y0]], [[x - 6, y1], [x + 6, y1]]], { stroke: look.ink, width: 1.3, alpha: 0.85 * a });
      dash([34, 0], [448, 0]); dim(448, 0, 92); g.label("2 m", [448, -12 * px], { size, anchor: "middle", color: look.ink, alpha: a });
      dash([806, k.mouth + 8], [k.tub - 8, k.mouth + 8]); dim(806, k.mouth + 8, 66); g.label((Math.round(s.hill * 10) / 10) + " m", [806 - 10 * px, Math.min((k.mouth + 70) / 2, -52 - 14 * px)], { size, anchor: "end", color: look.ink, alpha: a });
      if (env.hands) g.label("1 liter in " + Math.round(1 / share(s.hill)), [k.tub + 8, k.mouth - 34 - 6 * px], { size: size + 2, anchor: "middle", color: look.ink, bold: true });
    }
    // ---- red drops: one waits under the second valve, one falls into the tank with every beat
    if (s.dye > 0) { const v = at(s.u, s.hill).inn, q = P(P([720, 121], [724, 92], v), P([724, 92], [742, 58], v), v); drop(g, look, q, 6.5, { alpha: s.dye }); }
    if (s.drip > 0) { const f = clamp(((t / B.T) % 1) * 2.2), q = [mouth[0], lerp(mouth[1], k.floor - 36, f * f)]; drop(g, look, q, Math.max(7, 6 * px), { alpha: s.drip * smooth(clamp(f * 8)) * (1 - phase(f, 0.92, 1)) }); }
  },
  notes: {
    answer: "The stream itself. Water speeds down a long pipe until it slams a valve shut. The moving water can't stop at once, so its push jumps, and that jolt forces a little of it through a second valve and up the hill. Most of the water runs away downhill, and its fall pays for the climb.",
    meet: [
      ["A banging pipe", "Shut a faucet fast and the pipes in an old house may knock. The moving water was stopped at once. Plumbers call it water hammer."],
      ["A paper mill in France", "Joseph-Michel Montgolfier and his brother built the first balloon that carried people. In 1796 he made the first ram that ran by itself, for his mill."],
      ["Farms without power", "Rams have supplied farms and villages for two centuries. They have two moving parts, and run day and night as long as the stream does."],
    ],
    number: ["1 in 6", "About how much of the water a good ram sends to a tank four times as high as the stream's own fall. If nothing were lost, it would be 1 in 4."],
    wrong: ["It lifts water for nothing.", "Here five liters have to fall and run away to send one liter up. More energy goes in than comes out."],
    about: { name: "Hydraulic ram", wiki: "https://en.wikipedia.org/wiki/Hydraulic_ram" }, see: ["motion/momentum", "motion/inertia", "water/check-valve", "water/lift-pump"],
  },
};
