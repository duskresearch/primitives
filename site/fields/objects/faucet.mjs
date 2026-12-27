// A faucet with its lever lifted away. Under it two smooth discs lie face to face. The lever slides and turns the blue one,
// and the hollow in it decides how much of the hot hole and the cold hole can reach the way out.
import { TAU, clamp, dist, hash, lerp, mod, part, phase, polar, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, space, turned } from "../../engine/solid.mjs";
import { dropColor, roundStops } from "./parts.mjs";

// ---- The two discs, seen from above. Front is toward the spout, which is −y. Angles run from the front, and toward the hot side is plus.
const RIN = 38, ROUT = 60, FROM = 10, TO = 80, HOLLOW = 35, SLIDE = 22, OUT = [0, -11], ROUND = 88, UPPER = 66, THICK = 15, MOST = 60, LIFT = 17;
const dir = (deg, r = 1) => [-r * Math.sin(rad(deg)), -r * Math.cos(rad(deg))];
const inlet = (side) => [...range(17, (i) => dir(side * lerp(FROM, TO, i / 16), ROUT)), ...range(17, (i) => dir(side * lerp(TO, FROM, i / 16), RIN))];
const HOT = inlet(1), COLD = inlet(-1), OUTLET = range(40, (i) => [OUT[0] + 17 * Math.cos((i / 40) * TAU), OUT[1] + 17 * Math.sin((i / 40) * TAU)]);
/** How far the edge of the hollow reaches from the center of the lower disc, in the direction phi, once it has slid by d. */
const reach = (phi, d) => { const c = Math.cos(rad(phi)), s = Math.sin(rad(phi)); return d * c + Math.sqrt(Math.max(0, HOLLOW * HOLLOW - d * d * s * s)); };
/** The area of one hole that lies under the hollow. */
function uncovered(side, turn, lift) { let a = 0; const N = 70, step = rad((TO - FROM) / N); for (let i = 0; i < N; i++) { const phi = side * lerp(FROM, TO, (i + 0.5) / N), r = clamp(reach(phi - turn, lift * SLIDE), RIN, ROUT); a += 0.5 * (r * r - RIN * RIN) * step; } return a; }
const FULL = uncovered(1, 0, 1) * 2, TEMP = { hot: 60, cold: 12 };
function mixOf(turn, lift) { const h = uncovered(1, turn, lift), c = uncovered(-1, turn, lift), all = h + c; return { h: h / FULL, c: c / FULL, flow: all / FULL, k: all > 0.01 ? h / all : 0.5 }; }
const waterColor = (look, k) => (k < 0.5 ? mix(shade(look.water, 0.1), shade(look.cream, 0.1), clamp(k * 2) ** 1.4) : mix(shade(look.cream, 0.1), look.hot, clamp(k * 2 - 1) ** 0.9 * 0.92));

const CAP = [[96, 0], [99, 4], ...range(15, (i) => { const a = (i / 14) * (TAU / 4); return [Math.max(0.3, 99 * Math.cos(a) ** 0.86), 15 + 44 * Math.sin(a)]; })]; // the dome of the lever
const HUB = 34; // where the lever rocks
const onLever = (s, p) => add3(turned(p, [["x", -LIFT * s.lift], ["z", -s.turn]]), [0, 0, HUB + s.up]);
const KNOB = [0, -262, 92], NOZZLE = [0, -285, -104], FOOT = -132, PORT = -72;
const cam = (s) => ({ yaw: s.yaw, pitch: s.pitch, at: [0, 0] });

function shadow(g, w, look, s) {
  const c = dropColor(look.ground, look), P = w.p, tube = (pts, r) => g.line(pts.map(P), { stroke: c, thick: r * 2 });
  g.with({ at: [17, 22] }, () => {
    for (const x of [-44, 44]) tube([[x, 0, FOOT], [x, 0, -2400]], 19);
    tube(SPOUT, 27); tube([[0, 0, FOOT], [0, 0, 0]], 98); for (const [z, r] of [[FOOT - 20, 112], [0, 106]]) g.poly(range(90, (i) => P([r * Math.cos((i / 90) * TAU), r * Math.sin((i / 90) * TAU), z])), { fill: c });
    g.line([onLever(s, [0, -60, 30]), onLever(s, KNOB)].map(P), { stroke: c, thick: 26 }); g.circle(P(onLever(s, KNOB)), 27, { fill: c }); g.poly(range(90, (i) => P(onLever(s, [98 * Math.cos((i / 90) * TAU), 98 * Math.sin((i / 90) * TAU), 8]))), { fill: c });
  });
}
const SPOUT = range(29, (i) => { const u = i / 28; const a = [0, -106, PORT], b = [0, -190, PORT + 36], c = [0, -285, PORT + 46], d = NOZZLE, k = 1 - u; return [0, 1, 2].map((j) => k * k * k * a[j] + 3 * k * k * u * b[j] + 3 * k * u * u * c[j] + u * u * u * d[j]); });

/** Water falling from the spout: as thick as the flow, as warm as the mix. */
function stream(g, w, look, m, t, a) {
  const flow = m.flow * a; if (flow < 0.004) return; const r = 25 * Math.sqrt(flow), c = waterColor(look, m.k), up = Math.cos(rad(w.pitch)), pts = range(30, (i) => { const u = i / 29, z = NOZZLE[2] - 4 - 1100 * u * u; return { p: w.p([0, NOZZLE[1], z]), r: r * (0.62 + 0.38 / (1 + u * 22) ** 0.5) }; });
  const side = (k) => pts.map(({ p, r }, i) => [p[0] + k * r * (1 + 0.05 * Math.sin(i * 1.7 - t * 9 + k)), p[1]]);
  const x = pts[0].p[0]; g.poly([...side(1), ...side(-1).reverse()], { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(c, -0.12)], [0.22, shade(c, 0.6)], [0.42, shade(c, 0.12)], [0.8, shade(c, -0.12)], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.2, alpha: 0.94 });
  range(9, (i) => { const u = mod(t * 0.9 + hash(i, 3), 1), k = (hash(i, 4) - 0.5) * 1.3, at = (v) => { const q = w.p([0, NOZZLE[1], NOZZLE[2] - 10 - 1100 * v * v]); return [q[0] + k * r * 0.8, q[1]]; }; g.line([at(u), at(u + 0.05)], { stroke: shade(c, 0.75), width: 1.3, alpha: 0.75 * Math.sin(u * Math.PI) }); });
}

function draw(g, s, env) {
  const { look } = env, t = env.t ?? 0, w = space(g, cam(s)), m = mixOf(s.turn, s.lift), run = s.run, z1 = s.under, z2 = z1 + s.over, ring = (r, z, c = [0, 0], n = 60) => range(n, (i) => [c[0] + r * Math.cos((i / n) * TAU), c[1] + r * Math.sin((i / n) * TAU), z]);
  w.pitch = s.pitch; const hot = mix(look.hot, look.brass, 0.12), cold = look.water, mixed = waterColor(look, m.k), slid = dir(s.turn, s.lift * SLIDE);
  shadow(g, w, look, s);
  // ---- the body, its two pipes and the spout
  for (const [x, c] of [[-44, hot], [44, cold]]) w.tube({ points: [[x, 0, FOOT], [x, 0, -2400]], r: 19, color: c, layer: 0 });
  w.lathe({ profile: [[108, FOOT - 26], [112, FOOT - 20], [112, FOOT - 6], [96, FOOT + 1]], n: 96, color: look.brass, layer: 1, gloss: 0.5 }); w.cylinder({ at: [0, 0, FOOT], r: 98, h: -14 - FOOT, color: look.mint, layer: 1.1, gloss: 0.5 });
  w.paint([0, 0, 0], () => stream(g, w, look, m, t, run), { layer: 1.4 });
  w.cylinder({ at: [0, -108, PORT], axis: "y", r: 35, h: 16, color: look.brass, layer: 1.5 }); w.tube({ points: SPOUT, r: 26, color: look.mint, layer: 1.6 }); w.cylinder({ at: [0, NOZZLE[1], NOZZLE[2] - 6], r: 29, h: 22, color: look.brass, layer: 1.7 });
  // ---- the seat: a brass ring, and the ends of the pipes inside it
  w.cylinder({ at: [0, 0, -17], r: 106, h: 23, inner: 91, color: look.brass, layer: 2, rim: 0.05 }); w.face(ring(91, -16), { fill: mix(look.night, look.plum, 0.5), layer: 1.8 });
  if (z1 > 2) for (const [shape, c] of [[HOT, hot], [COLD, cold], [OUTLET, look.night]]) w.face(shape.map(([x, y]) => [x, y, -15]), { fill: c, layer: 1.9 });
  // ---- the lower disc, with water standing in its holes. It is clipped to the mouth of the ring and the air above it, so the ring hides whatever is still inside
  const lip = [...range(41, (i) => { const a = Math.PI * (1 + i / 40) - rad(s.yaw); return w.p([91 * Math.cos(a), 91 * Math.sin(a), 6]); }), ...[0, 1].map((k) => { const a = Math.PI * (2 - k) - rad(s.yaw); return w.p([91 * Math.cos(a), 91 * Math.sin(a), 2000]); })];
  w.paint([0, 0, 0], () => g.with({ clip: lip }, () => { const v = space(g, cam(s));
    for (const [shape, c] of [[HOT, hot], [COLD, cold], [OUTLET, mix(look.night, mixed, 0.86 * clamp(m.flow * 4) * run)]]) v.face(shape.map(([x, y]) => [x, y, z1 - 9]), { fill: c });
    v.extrude({ at: [0, 0, z1 - THICK], shape: ring(ROUND, 0).map(([x, y]) => [x, y]), holes: [HOT, COLD, OUTLET], h: THICK, smooth: true, color: look.cream, layer: 1, width: 1.2 }); v.done();
  }), { layer: 2.2 });
  // names printed on the ceramic, beside their holes. The blue disc slides over them
  const print = phase(s.pitch, 51, 58); if (print > 0) w.decal([0, 0, z1], [1, 0, 0], [0, -1, 0], () => { for (const [text, [x, y], rot, size] of [["hot", dir(108, 77.6), 1.88, 11.2], ["cold", dir(-108, 77.6), -1.88, 11.2], ["out", [0, 9.8], 0, 8]]) g.type(text, [x, -y], size, { fill: look.edge, weight: 600, rot, alpha: print }); }, { layer: 2.6 });
  // ---- water crossing the hollow, from each hole to the way out
  if (m.flow > 0.004 && run > 0) w.paint([0, 0, z1 + 1], () => { g.with({ clip: ring(HOLLOW, z1, slid, 48).map(w.p) }, () => {
    for (const [side, share, c] of [[1, m.h, hot], [-1, m.c, cold]]) range(Math.round(72 * share), (i) => {
      const u = mod(t * (0.55 + 0.2 * hash(i, 7)) + hash(i, 8 + side), 1), phi = side * lerp(FROM + 3, TO - 3, hash(i, 9)), r1 = Math.min(ROUT, reach(phi - s.turn, s.lift * SLIDE)); if (r1 < RIN + 1.5) return;
      const a = dir(phi, lerp(RIN + 1, r1 - 1, hash(i, 10))), b = [OUT[0] + (hash(i, 11) - 0.5) * 16, OUT[1] + (hash(i, 12) - 0.5) * 16], v = part(u, 0.12, 0.9), q = w.p([lerp(a[0], b[0], v), lerp(a[1], b[1], v), z1 + 2]);
      g.circle(q, 1.8 * Math.sin(Math.PI * clamp(u, 0, 1)) ** 0.5, { fill: mix(shade(c, 0.35), shade(mixed, 0.25), v), stroke: shade(c, -0.45), width: 0.8, alpha: run });
    }); }); }, { layer: 3 });
  // ---- the upper disc, with the roof of its hollow cut away
  const C = ring(HOLLOW, 0, [0, 0], 48).map(([x, y]) => [x, y]); const over = z2 - z1 + THICK, by = [slid[0] + over * 0.22, slid[1] - over * 0.13]; w.paint([0, 0, 0], () => g.with({ alpha: 0.55 * (1 - part(z2 - z1, 110, 320)) }, () => g.with({ clip: ring(ROUND, z1).map(w.p) }, () => g.poly([ring(UPPER, z1 + 1, by).map(w.p), ring(HOLLOW, z1 + 1, by).map(w.p)], { fill: alpha(look.shadow, 0.45), rule: "evenodd" }))), { layer: 2.8 });
  w.extrude({ at: [slid[0], slid[1], z2 + 0.5], turn: [["z", -s.turn]], shape: ring(UPPER, 0, [0, 0], 96).map(([x, y]) => [x, y]), holes: [C], h: THICK - 2, smooth: true, color: look.blue, gloss: 0.3, rim: 0.05, layer: 4, width: 1.2 });
  w.paint([0, 0, z2], () => { const q = (r, a) => w.p([slid[0] + dir(s.turn + a, r)[0], slid[1] + dir(s.turn + a, r)[1], z2 + THICK - 1.5]); g.line([[q(44, 180), q(58, 180)]], { stroke: shade(look.blue, 0.75), width: 3 }); for (const [r, a0, a1, k] of [[61, 118, 168, 0.55], [39, -52, -12, 0.5]]) g.line(range(20, (i) => w.p([slid[0] + dir(-lerp(a0, a1, i / 19), r)[0] * 1, slid[1] + dir(-lerp(a0, a1, i / 19), r)[1], z2 + THICK - 1.5])).map((p) => p), { stroke: shade(look.blue, k), width: 2.4, alpha: 0.7 }); }, { layer: 4.1 });
  // ---- the lever: a neck, a cap, an arm and a knob
  const T = [["x", -LIFT * s.lift], ["z", -s.turn]], base = [0, 0, HUB + s.up];
  if (s.up > 6) w.paint([0, 0, 0], () => g.line([w.p(onLever(s, [0, 0, -72])), w.p([slid[0], slid[1], z2 + THICK])], { stroke: look.edge, width: 1.3, dash: [3, 6], alpha: phase(s.up, 60, 150) * (1 - phase(s.up, 420, 700)) }), { layer: 4.5 });
  w.tube({ points: [onLever(s, [0, 0, -72]), onLever(s, [0, 0, -36]), onLever(s, [0, 0, 0])], r: 9, color: look.steel, layer: 4.6 });
  w.lathe({ at: [0, 0, s.up], profile: [[93, 5], [90, 20], [76, 34], [50, 44]], color: look.brass, gloss: 0.5, layer: 5 });
  w.lathe({ at: base, turn: T, profile: CAP, n: 90, color: look.mint, gloss: 0.6, layer: 6 });
  w.tube({ points: range(12, (i) => { const u = i / 11; return onLever(s, [0, lerp(-46, KNOB[1], u), lerp(42, KNOB[2], u ** 1.4)]); }), r: 12, color: look.brass, layer: 6.2 });
  w.sphere({ at: onLever(s, KNOB), r: 25, color: look.plum, gloss: 0.7, layer: 6.4 });
  w.done();
  if (s.lab > 0 && m.flow > 0.01) { const q = w.p([0, NOZZLE[1], NOZZLE[2] + 4]); g.label(Math.round(lerp(TEMP.cold, TEMP.hot, m.k)) + " °C", [q[0] - 74, q[1] + 8], { size: 26, bold: true, anchor: "end", alpha: s.lab }); }
}

const DISCS = [-112, -96, 224, 206];
export default {
  ask: "How can one lever set both how much water comes out and how hot it is?",
  live: true, still: 0.7,
  opening: { yaw: 0, pitch: 80, turn: 0, lift: 0, up: 4000, under: 0, over: 0, run: 1, lab: 0 },
  frame: [-210, -330, 500, 640], tall: [-190, -330, 460, 640],
  title: { set: { yaw: 32, pitch: 41, turn: -22, lift: 0.7, up: 150 }, frame: [-122, -252, 380, 392], tall: [-140, -280, 380, 490], at: "l" },
  beats: [
    { say: "Lift the lever and water runs. Swing it to one side and the water turns hot. Swing it to the other and it turns cold.", set: { yaw: -30, pitch: 24, turn: 34, lift: 0.9, up: 0 }, frame: [-300, -182, 450, 400], tall: [-300, -230, 440, 520], at: "r" },
    { say: "Under the lever, two ceramic discs lie face to face. They are polished so flat that water cannot get between them.", set: { yaw: 24, pitch: 32, up: 262, under: 56, over: 82, run: 0 }, frame: [-140, -312, 330, 420], tall: [-150, -350, 340, 520], at: "l" },
    { say: "The lower disc never moves. Hot water waits in one hole and cold water in another. The hole in the middle leads to the spout.", set: { pitch: 58, over: 700 }, frame: [-108, -84, 216, 180], tall: [-104, -100, 208, 220], at: "l" },
    { say: "The blue disc has a hollow underneath. Its top is cut away here, so you can see in. With the lever down, the hollow covers only the way out.", set: {}, frame: DISCS, tall: [-104, -112, 208, 236], at: "r" },
    { say: "Lift the lever and the blue disc slides forward.", set: { lift: 0.5 }, frame: DISCS, tall: [-104, -112, 208, 236], at: "r" },
    { say: "The hollow reaches both holes, and water crosses it to the way out. A longer slide lets more through.", set: { lift: 1 }, frame: [-80, -34, 160, 128], tall: [-78, -60, 156, 160], at: "bl" },
    { say: "Turn the lever and the disc turns too. Now the hollow uncovers more of the hot hole and less of the cold one.", set: { lift: 1, turn: 38 }, at: "bl" },
    { say: "Slide the disc for more water. Turn it for hotter. One lever does both.", size: "l", set: { yaw: -28, pitch: 46, up: 180, turn: 34, lift: 0.78, lab: 1 }, frame: [-270, -252, 420, 500], tall: [-296, -280, 436, 560], at: "r" },
  ],
  play: { say: "Move the lever until the water is 38 °C, right for a bath, and running as hard as it can.", set: { yaw: 0, pitch: 50, up: 225, turn: -27, lift: 0.45, lab: 1 }, frame: [-250, -302, 500, 606], tall: [-230, -320, 460, 640], at: "r" },
  handles: [{ keys: ["turn", "lift"], ranges: [[-MOST, MOST], [0, 1]], label: ["Turn of the lever, in degrees, toward hot", "Lift of the lever, from 0 to 1"], from: 9, value: (s) => { const m = mixOf(s.turn, s.lift), w = m.flow > 0.01 ? `The water is ${Math.round(lerp(TEMP.cold, TEMP.hot, m.k))} degrees and runs at ${Math.min(100, Math.round(m.flow * 100))} percent` : "No water runs"; return [`Turned ${Math.round(Math.abs(s.turn))} degrees toward ${s.turn < 0 ? "cold" : "hot"}. ${w}`, `Lifted ${Math.round(s.lift * 100)} percent. ${w}`]; }, at: (s, env) => space({ look: env.look, px: 1 }, cam(s)).p(onLever(s, KNOB)),
    drag: (p, s, env) => { const P = space({ look: env.look, px: 1 }, cam(s)).p; let best = [s.turn, s.lift], bd = Infinity; const probe = (a, l) => { a = clamp(a, -MOST, MOST); l = clamp(l); const d = dist(P(onLever({ ...s, turn: a, lift: l }, KNOB)), p); if (d < bd) { bd = d; best = [a, l]; } }; for (let i = 0; i <= 24; i++) for (let j = 0; j <= 10; j++) probe(-MOST + i * 5, j / 10); const [a0, l0] = best; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) probe(a0 + i * 0.7, l0 + j * 0.015); return { turn: best[0], lift: best[1] }; } }],
  draw,
  notes: {
    answer: "In many faucets the lever moves one disc in two ways. That disc rests on a second one with a hot hole, a cold hole and a hole that leads to the spout. Lifting the lever slides the disc and uncovers more of the holes. Turning the lever uncovers more of one and less of the other.",
    meet: [
      ["Seattle, 1937", "Al Moen burned his hands at a faucet with two handles. He was a student, and he set out to design one that gave the right temperature the first time."],
      ["Showers", "Many shower mixers add a small part that swells when it warms. It moves the valve by itself when somebody flushes the toilet and the cold water drops."],
      ["A dripping faucet", "The discs are hard, but sand is hard too. One grain caught between them can scratch a path, and then the faucet drips."],
    ],
    number: ["2", "The number of ways the upper disc can move. It slides for more water and turns for hotter or colder."],
    about: { name: "Faucet", wiki: "https://en.wikipedia.org/wiki/Tap_(valve)" }, see: ["water/check-valve", "water/float-valve", "optics/iris-diaphragm", "mechanics/leverage"],
  },
};
