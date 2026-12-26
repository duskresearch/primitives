import { TAU, clamp, lerp, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { add3 } from "../../engine/solid.mjs";
import { MOVES, box, cast, chalk, timbers, tree } from "./parts.mjs";
import { cam, fibers, shot } from "./_grain.mjs";

// A door of three cherry boards glued edge to edge, 700 by 1900 by 36, hung on the right in an opening 5 wider than it is in winter.
const W = 700, TALL = 1900, THICK = 36, OPEN = 705, HINGE = 704, THIRD = W / 3;
/** How damp wood gets, in percent, in air of this humidity at 20 degrees (Wood Handbook, equation 4-5). */
const damp = (h) => { const H = h / 100, K = 0.8186 * H, a = 5.961, b = 2.607; return (1800 / 380.2) * (K / (1 - K) + (a * K + 2 * a * b * K * K) / (1 + a * K + a * b * K * K)); };
const DRY = damp(40), wider = (h) => MOVES.cherry.t * (damp(h) - DRY), longer = (h) => 0.00005 * (damp(h) - DRY), room = (h) => OPEN - W * (1 + wider(h));
/** The door turns on its front corner, so its back corner needs a little more than its width. Too wide, and it stops there, ajar by its own thickness. */
const jam = (h) => (Math.asin(THICK / W) * 180) / Math.PI * smooth(clamp((0.93 - room(h)) / 0.7));
const BOARDS = range(3, (k) => ({ blocks: [box(0, TALL, k * THIRD, (k + 1) * THIRD, 0, THICK)], rings: tree({ at: [(k + [0.42, 0.6, 0.36][k]) * THIRD, [-52, -84, -40][k]], gap: [7, 8, 6.5][k], sway: 9, seed: 2 + k * 3 }) }));
const FRAME = [{ blocks: [box(0, 1905, 0, 90, 1, 121)], wood: "maple", turn: [["y", -90]] }, { blocks: [box(0, 1905, 0, 90, -825, -OPEN)], wood: "maple", turn: [["y", -90]], rings: tree({ at: [30, -800], gap: 9, seed: 8 }) }, { blocks: [box(-121, 825, 0, 90, 1905, 2035)], wood: "maple", rings: tree({ at: [20, 1880], gap: 9, seed: 4 }) }];
const RING = 1010, DIAL = [-61, -1.5, 1796], CELL = 2.4, COLS = 13, ROWS = 11, handAt = (h) => rad(-225 + 2.7 * h);
/** A point of the door: u from the hinge, v back from the front, z up. */
const onDoor = (th) => { const c = Math.cos(rad(th)), s = Math.sin(rad(th)); return (u, v, z) => [HINGE - u * c - v * s, v * c - u * s, z]; };
const swingOf = (s) => Math.max(s.swing, jam(s.h) * (1 - s.big));

// lid: the beam over the door lifts off, so that you can look down on the top ends of the post and the door. grown: the wood it gained, in blue at its free edge
const O = { yaw: 17, pitch: 13, px: 350, py: 0, pz: 1000, h: 40, swing: 34, big: 0, fib: 0, wet: 0, lid: 0, grown: 0 };
const see = (set, pts, pad, tallPts, tallPad, more) => ({ ...more, set, frame: shot({ ...O, ...set }, pts, pad), tall: shot({ ...O, ...set }, tallPts ?? pts, tallPad ?? pad) });
const shut = { swing: 0, px: -20, pz: 1905, lid: 1 }, P0 = onDoor(24)(W * (1 + wider(65)) - 5, 3, TALL), up = { h: 65, swing: 24, fib: 1, lid: 1, yaw: 24, pitch: 33, px: P0[0] + 14, py: P0[1], pz: TALL }, one = add3(P0, [1.2, 0.6, 44]);
const whole = [[-121, 0, 0], [825, 0, 0], [-121, 0, 2035], [825, 90, 2035]];

export default {
  ask: "Why does a wooden door stick in summer?",
  opening: O,
  title: see({ swing: 38, yaw: 20, pitch: 15 }, [[-121, 0, 1330], [825, 0, 1330], [825, 90, 2035], [-121, 0, 2035]], [0, 0, 0, 0], [[-121, 0, 700], [825, 0, 700], [825, 90, 2035]], [16, 40, 16, 0], { at: "tl", room: [0.3, 0.3, 1.02, 1], tallRoom: [0, 0.27, 1, 1] }),
  beats: [
    see({ ...shut, yaw: 14, pitch: 42 }, [[-121, 0, 1738], [112, 0, 1738], [0, 90, 1905]], [10, 26, 0, 0], [[-119, 0, 1738], [54, 0, 1738], [0, 90, 1905]], [0, 60, 0, 10], { say: "In winter this cherry door swings shut with 5 millimeters to spare. The blue strip is the gap.", at: "l" }),
    see({ ...shut, h: 65, grown: 1, yaw: 34, pitch: 44 }, [[-104, 0, 1766], [70, 0, 1766], [0, 90, 1905]], [34, 8, 0, 0], [[-112, 0, 1760], [52, 0, 1760], [0, 90, 1905]], [0, 50, 0, 10], { say: "By summer it is 7 millimeters wider, and it will not shut.", size: "l", at: "l" }),
    see(up, [add3(P0, [-6, 0, -14]), add3(P0, [44, 0, -14]), add3(P0, [10, 0, 58])], [34, 4, 6, 0], [add3(P0, [-6, 0, -14]), add3(P0, [40, 0, -14]), add3(P0, [10, 0, 58])], [2, 16, 2, 0], { say: "Up close, wood is a bundle of hollow straws, all running up the door. They are drawn here a hundred times too big.", at: "l", flood: "walnut" }),
    see({ ...up, wet: 1, pitch: 26 }, [add3(one, [-1.6, 0, -4]), add3(one, [1.6, 0, 1.4])], [3.4, 0.9, 1.4, 0], [add3(one, [-2, 0, -5.8]), add3(one, [2.4, 0, 2.2])], [0.2, 1.4, 0.2, 0], { say: "The wall of a straw is wound from threads that run almost straight up. Water from damp air, shown in blue, pushes them apart, so the straw gets fatter but hardly any longer.", at: "bl", flood: "walnut" }),
    see({ h: 65, swing: 4, big: 1, yaw: 12, pitch: 12 }, [[-121, 0, 950], [825, 0, 950], [825, 90, 2035]], [40, 50, 20, 0], whole, [40, 160, 40, 60], { say: "So each board grows wider, and the whole door by 7 millimeters. Upward it grows less than half a millimeter. The blue shows 15 times the real growth.", at: "r" }),
    see({ swing: 0, yaw: 24, pitch: 17 }, whole, [40, 60, 150, 0], whole, [30, 90, 30, 60], { say: "Summer air puts water between the threads, every straw gets fatter, and the door outgrows its frame. Winter air dries the straws, and the door shuts again.", at: "l" }),
  ],
  play: see({ h: 65, swing: 20, px: 60, pz: 1800, lid: 1, yaw: 20, pitch: 34 }, [[-121, 0, 1660], [330, 0, 1660], [0, 90, 1905]], [16, 30, 0, 0], [[-121, 0, 1560], [238, 0, 1560], [0, 90, 1905]], [8, 60, 0, 0], { say: "Turn the dial, then push the door. Find the dampest air that still lets it shut.", at: "l" }),
  handles: [
    { key: "swing", min: 0, max: 28, label: "How far the door is open, in degrees", from: 7, value: (s) => { const th = swingOf(s), r = room(s.h); return th < 0.4 ? `Shut, with ${Math.round(r)} millimeters to spare` : s.swing <= jam(s.h) ? "Stuck against the frame" : `${Math.round(th)} degrees open`; }, at: (s, env) => cam({ look: env.look }, s).p(onDoor(swingOf(s))(W * (1 + wider(s.h)) - 46, -4, 1796)) },
    { key: "h", min: 20, max: 85, label: "Dampness of the air, in percent", from: 7, value: (s) => { const r = room(s.h); return `${Math.round(s.h)} percent. The door has ${r > 0.93 ? `${Math.round(r)} millimeters of room` : `grown ${Math.max(1, Math.round(-r))} millimeters too wide`}`; }, at: (s, env) => { const a = handAt(s.h); return cam({ look: env.look }, s).p([DIAL[0] + 33 * Math.cos(a), DIAL[1], DIAL[2] - 33 * Math.sin(a)]); } },
  ],
  thumb: 0, strip: [1, 2, 4, 5],
  draw(g, s, { look, view, hands }) {
    const w = cam(g, s), zoom = view[2] - view[0], times = lerp(1, 15, s.big), e = wider(s.h) * times, eL = longer(s.h) * times, th = swingOf(s), D = onDoor(th), iron = mix(look.steel, look.edge, 0.62), full = W * (1 + e);
    const near = zoom < 30, warp = ([x, y, z]) => D(y * (1 + e), THICK - z, x * (1 + eL)), door = BOARDS.map((b) => ({ ...b, warp }));
    if (!near) cast(w, look, [...FRAME, ...door], 0, { soft: 60, strength: 0.4 });
    const dusk = 1 - s.fib, a = w.p([-1, 88, 1500]), z = w.p([OPEN, 88, 1500]); // the room behind is darkest beside the post
    w.paint([0, 0, 0], () => g.poly([[-1, 88, 0], [OPEN, 88, 0], [OPEN, 88, 1905], [-1, 88, 1905]].map(w.p), { fill: g.linear(a, [z[0], a[1]], [[0, shade(look.walnut, -0.42 * dusk)], [0.3, shade(look.walnut, -0.16 * dusk)], [0.75, look.walnut], [1, shade(look.walnut, -0.2 * dusk)]]) }).poly([[-1, 88, 0], [OPEN, 88, 0], [OPEN, 2, 0], [-1, 2, 0]].map(w.p), { fill: shade(look.walnut, -0.25) }), { layer: -1 }).done();
    if (!near) timbers(w, look, [FRAME[0], FRAME[1], s.lid < 0.98 && { ...FRAME[2], at: [0, 0, 1100 * phase(s.lid, 0.22, 0.98)] }]).done();
    if (!near) dial(w, look, s.h, g);
    // while the door's back corner is inside the frame, the post hides whatever lies to the left of its own edge
    const inside = THICK * Math.cos(rad(th)) - full * Math.sin(rad(th)) > 0.3 && s.big < 0.01, A = w.p([-1, 0, -60]), B = w.p([-1, 0, 1905]), C = w.p([-1, 90, 1905]), far = 9000;
    g.with({ clip: inside ? [A, B, C, [C[0], C[1] - far], [A[0] + far, C[1] - far], [A[0] + far, A[1] + 200], [A[0], A[1] + 200]] : undefined }, () => timbers(w, look, door).done());
    const gap = room(s.h), at = HINGE - full * Math.cos(rad(th)), gain = W * wider(s.h) * s.grown;
    if (gap > 0.3 && th < 1) chalk(w, look, [[[-1, 0, 0], [at, 0, 0], [at, 0, TALL], [-1, 0, TALL]], [[-1, 0, TALL], [at, 0, TALL], [at, THICK, TALL], [-1, THICK, TALL]]], { alpha: clamp(1 - th * 1.2) }).done();
    if (gain > 0.05 && !near) chalk(w, look, [[[0, -0.3], [gain, -0.3], [gain, -0.3], [0, -0.3]].map(([u, v], i) => D(full - u, v, i < 2 ? 0 : TALL)), [[0, 0], [gain, 0], [gain, THICK], [0, THICK]].map(([u, v]) => D(full - u, v, TALL + 0.2))]).done();
    if (s.big > 0.01) chalk(w, look, [...range(3, (k) => { const b = (k + 1) * THIRD * (1 + e), a = b - THIRD * e; return [D(a, -0.4, 0), D(b, -0.4, 0), D(b, -0.4, TALL), D(a, -0.4, TALL)]; }), [D(0, -0.4, TALL), D(full, -0.4, TALL), D(full, -0.4, TALL * (1 + eL)), D(0, -0.4, TALL * (1 + eL))]], { alpha: clamp(s.big * 3) }).done();
    if (!near) ironwork(w, look, D, full, iron, g);
    if (s.fib > 0.2 && zoom < 700) straws(w, look, s, D, full);
    if (hands) { const mm = Math.round(Math.abs(gap)); w.label(gap > 0.93 ? `${mm} mm\nof room` : `${Math.max(1, mm)} mm\ntoo wide`, [DIAL[0], -1, DIAL[2] - 88], { size: 15, bold: true }).done(); }
  },
  notes: {
    answer: "Wood is a bundle of hollow straws, and their walls soak up water from damp air. The threads in those walls run almost straight up, so water pushes them apart sideways and the straws get fatter, but hardly any longer. In summer all the straws in a door swell together, and it grows too wide for its frame.",
    meet: [["Wood floors", "The gaps that open between the boards in winter close again in summer. A good floor layer leaves a hidden gap along the walls."], ["Pianos", "A piano's soundboard swells in damp weather and pushes up against the strings. That is why pianos drift sharp in summer and flat in winter."], ["Barrels", "A dry barrel leaks. Filled with water, the staves swell against each other and close the gaps."]],
    number: ["7 mm", "How much a cherry door 700 millimeters wide grows when the air goes from 40 to 65 percent humidity."],
    wrong: ["Once wood is dry, it stops moving.", "It never stops. A table that is 300 years old still gets wider every summer and narrower every winter."],
    about: { name: "Wood warping", wiki: "https://en.wikipedia.org/wiki/Wood_warping" }, see: ["joinery/frame-and-panel", "joinery/breadboard-end", "joinery/sawing-a-log"],
  },
};

/** The brass dial on the frame: a hygrometer. */
function dial(w, look, h, g) {
  w.cylinder({ at: [DIAL[0], 0, DIAL[2]], turn: [["x", 90]], r: 50, h: 7, color: look.brass, gloss: 0.4 }).done();
  w.decal([DIAL[0], -7.2, DIAL[2]], [1, 0, 0], [0, 0, -1], () => {
    g.circle([0, 0], 50, { fill: g.linear([-40, -40], [40, 40], [[0, shade(look.brass, 0.45)], [0.5, look.brass], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.2 }).circle([0, 0], 43, { fill: look.glue, stroke: shade(look.brass, -0.5), width: 1 });
    for (let i = 0; i <= 50; i++) { const a = handAt(i * 2), big = i % 10 === 0, r = big ? 33 : i % 5 === 0 ? 35 : 37; g.line([[40 * Math.cos(a), 40 * Math.sin(a)], [r * Math.cos(a), r * Math.sin(a)]], { stroke: look.ink, thick: big ? 0.9 : 0.45 }); if (big && i % 50) g.type(String(i * 2), [27.5 * Math.cos(a), 27.5 * Math.sin(a) + 0.4], 6, { fill: look.ink, weight: 600, anchor: "middle", base: "middle" }); }
    g.type("DRY", [-13, 20], 4.6, { fill: look.soft, weight: 600, anchor: "middle", base: "middle", track: 0.4 }).type("DAMP", [13, 20], 4.6, { fill: look.soft, weight: 600, anchor: "middle", base: "middle", track: 0.4 });
    const a = handAt(h), c = Math.cos(a), n = Math.sin(a), at = (r, q) => [r * c - q * n, r * n + q * c];
    g.poly([at(-11, -1.7), at(-11, 1.7), at(36, 0.3), at(36, -0.3)].map(([x, y]) => [x + 0.9, y + 1.3]), { fill: look.shadow, alpha: 0.25 }).poly([at(-11, -1.7), at(-11, 1.7), at(36, 0.3), at(36, -0.3)], { fill: look.edge }).circle([0, 0], 3.6, { fill: look.brass, stroke: look.edge, width: 1 });
  }).done();
}
/** Two strap hinges, a ring to pull and its plate, on the front of the door. */
function ironwork(w, look, D, full, iron, g) {
  const o = D(0, -0.8, 0), u = D(-1, -0.8, 0).map((v, i) => v - o[i]), bright = shade(iron, 0.4);
  w.decal(o, u, [0, 0, -1], () => {
    for (const z of [-330, -1560]) {
      const S = [[4, z - 24], [-60, z - 22], [-430, z - 10], [-452, z - 19], [-476, z - 15], [-500, z], [-476, z + 15], [-452, z + 19], [-430, z + 10], [-60, z + 22], [4, z + 24]];
      g.poly(S.map(([x, y]) => [x + 3, y + 5]), { fill: look.shadow, alpha: 0.45 }).poly(S, { fill: iron, stroke: look.edge, width: 1.2, join: "round" }).line(S.slice(0, 6).map(([x, y]) => [x, y + 2.6]), { stroke: bright, thick: 1.6, alpha: 0.8 });
      for (const x of [-40, -150, -270, -390, -466]) g.circle([x + 0.8, z + 1.2], 6.4, { fill: look.edge, alpha: 0.5 }).circle([x, z], 5.8, { fill: shade(iron, 0.12), stroke: look.edge, width: 0.9 }).circle([x - 1.6, z - 1.8], 1.8, { fill: bright });
    }
    const x = 62 - full, y = -RING;
    g.circle([x + 2, y + 3], 25, { fill: look.shadow, alpha: 0.45 }).circle([x, y], 24, { fill: shade(look.brass, -0.08), stroke: look.edge, width: 1.2 }).circle([x, y], 19, { stroke: shade(look.brass, 0.4), thick: 1.2, alpha: 0.8 });
    g.circle([x + 3, y + 28], 24, { stroke: look.shadow, thick: 7, alpha: 0.4 }).circle([x, y + 23], 24, { stroke: look.edge, thick: 9 }).circle([x, y + 23], 24, { stroke: look.brass, thick: 6.8 }).arc([x, y + 23], 25.4, 2.4, 5.2, { stroke: shade(look.brass, 0.55), thick: 1.4 }).circle([x, y], 7.5, { fill: look.brass, stroke: look.edge, width: 1.1 });
  }).done();
  for (const z of [330, 1560]) w.cylinder({ at: [HINGE + 2, -7, z - 32], r: 9, h: 64, color: iron, gloss: 0.3 });
  w.done();
}
/** The end of the door comes apart into straws. The nearest one is drawn with the threads of its wall. */
function straws(w, look, s, D, full) {
  const at = D(full - 5, 3, TALL), z0 = D(0, 0, 0), dir = (p) => p.map((v, i) => v - z0[i]), U = dir(D(-1, 0, 0)), V = dir(D(0, 1, 0)), rise = (i, j) => { const far = Math.hypot(i, j) / 17; return phase(s.fib, 0.4 + 0.3 * far, 0.7 + 0.3 * far) * (i || j ? 40 - 9 * (i / COLS) ** 2 - 3 * ((i * 7 + j * 5) % 4) * 0.6 : 44); };
  fibers(w, look, { at, A: [0, 0, -1], U, V, cols: COLS, rows: ROWS, cell: CELL, seg: (i, j) => [-rise(i, j), 0], wet: s.wet, skip: (i, j) => !i && !j });
  const top = rise(0, 0); if (top < 0.05) return;
  const g = w.g, r0 = CELL * 0.505, r = r0 * (1 + 0.24 * s.wet), c = add3(add3(at, U, CELL * 0.5), V, CELL * 0.433), P = (a, z, k = 1) => { const x = Math.cos(a) * r * k, y = Math.sin(a) * r * k; return add3(add3(add3(c, U, x), V, y), [0, 0, 1], z); };
  const A = w.p(add3(c, [0, 0, 1], top)), B = w.p(c), body = range(2, (k) => (k ? 1 : -1)).map((k) => k * r), water = shade(look.chalk, 0.12), deep = mix(look.cherry, look.edge, 0.7), low = Math.max(0, top - Math.max(13, 1.2 * (g.env.view[3] - A[1]))), M = Math.min(64, Math.ceil((top - low) / 0.68)), N = 28, lean = Math.tan(rad(13)) / r0, tilt = Math.abs(w.eye[2]), fine = clamp((r / g.px - 16) / 26);
  g.poly([[A[0] - r, A[1]], [A[0] + r, A[1]], [B[0] + r, B[1]], [B[0] - r, B[1]]], { fill: g.linear([A[0] - r, 0], [A[0] + r, 0], [[0, shade(mix(deep, water, s.wet), -0.1)], [0.35, mix(deep, water, s.wet)], [1, shade(mix(deep, water, s.wet), -0.5)]]), stroke: look.edge, width: 1.3 });
  if (fine < 0.99) g.with({ alpha: 1 - fine }, () => [[0, 1.94, look.cherry], [-0.42, 0.55, shade(look.cherry, 0.2)], [0.74, 0.46, shade(look.cherry, -0.26)]].forEach(([x, k, c2]) => g.line([[A[0] + x * r, A[1]], [B[0] + x * r, B[1]]], { stroke: c2, thick: k * r, cap: "butt" })));
  if (fine > 0) g.with({ alpha: fine, clip: [[A[0] - r, A[1] - r], [A[0] + r, A[1] - r], [B[0] + r, B[1]], [B[0] - r, B[1]]] }, () => { const thick = (TAU * r0 / N) * 0.84; for (const top2 of [0, 1]) for (let n = 0; n < N; n++) for (let k = 0; k < M; k++) { const z = lerp(top, low, k / M), y = lerp(top, low, (k + 1.06) / M), a = (n / N) * TAU + (top - z) * lean, b = (n / N) * TAU + (top - y) * lean, m = (a + b) / 2, out = add3(U.map((v) => v * Math.cos(m)), V, Math.sin(m)), f = -(-(out[0] * w.eye[0] + out[1] * w.eye[1])) / Math.hypot(w.eye[0], w.eye[1]); if (f < 0.04) continue; const q = [w.p(P(a, z)), w.p(P(b, Math.max(low, y)))], x = (w.p(P(m, 0, 1))[0] - w.p(P(m, 0, 0))[0]) / r, c2 = shade(mix(look.cherry, look.sapwood, 0.18), 0.2 - 0.27 * (x + 0.45) ** 2); g.line(q, top2 ? { stroke: c2, thick: thick * lerp(0.28, 0.9, f), cap: "butt" } : { stroke: shade(c2, -0.45), thick: thick * lerp(0.4, 1.16, f), cap: "butt" }); } });
  const wall = mix(look.cherry, look.sapwood, 0.45);
  g.ellipse(A, r, r * tilt, { fill: mix(wall, water, s.wet * fine), stroke: look.edge, width: 1.3 });
  if (fine > 0) g.with({ alpha: fine }, () => { for (const [k, m] of [[0.9, N], [0.73, 23]]) for (let n = 0; n < m; n++) { const p = w.p(P((n / m) * TAU, top, k)); g.ellipse(p, r0 * 0.082, r0 * 0.082 * tilt * 1.2, { fill: shade(wall, 0.12), stroke: shade(look.cherry, -0.45), width: 0.9 }); } });
  g.ellipse(A, r * 0.62, r * 0.62 * tilt, { fill: mix(look.cherry, look.edge, 0.86), stroke: shade(wall, -0.4), width: 1.1 });
}
