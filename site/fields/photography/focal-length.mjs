import { TAU, clamp, deg, hash, lerp, phase, polar, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { camera, frame, hullOf, photo, shaft, shot } from "./parts.mjs";

// One set of numbers in millimeters. The glass stands at 0,0,0. The view is a painted screen D in front of it (y), the sensor's sheet f behind it.
// Everything seen on the screen and on the sheet follows from straight lines through the middle of the glass.
const D = 400, Q = D / 50, AIM = [6, -3.8], RAIL = -42, FLOOR = -192, END = -152; // END: where the rail stops
const wall = (X, Y) => [(X - AIM[0]) * Q, D, -(Y - AIM[1]) * Q]; // a point of the photograph, on the screen
const rect = (w, h, y, k = 1) => [[-w / 2, y, h / 2], [w / 2, y, h / 2], [w / 2, y, -h / 2], [-w / 2, y, -h / 2]].map(([a, b, c]) => [a * k, b, c * k]);
// On a phone the last two screens look down the rail from higher up, so that the view stands above the sheet.
const eye = (g, s, tall) => { const o = { yaw: tall ? lerp(s.yaw, -14, s.hold) : s.yaw, pitch: tall ? lerp(s.pitch, 32, s.hold) : s.pitch }, c = space(g, o).p([0, s.ly, s.lz]); return space(g, { ...o, at: [-c[0], -c[1]] }); };
const box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const view = (f) => 2 * deg(Math.atan(18 / f));
const OPEN = { lift: 1, bench: 1, yaw: -58, pitch: 20, lz: 0 }, LAST = { ...OPEN, yaw: -38, pitch: 16, ly: 75, hold: 1, angle: 1 }, WIDE = { frame: [-150, -148, 450, 243], tall: [-114, -262, 262, 420] };
const WALKER = [-7.9, -6.6], cut = (f) => AIM[0] - 900 / f; // the two sides of the walker in the photograph, and the left edge of what fits on the sheet

export default {
  ask: "Why does a longer lens show less of the view?",
  opening: { f: 50, lift: 0, bench: 0, yaw: -47, pitch: 14, ly: 200, lz: 0, meet: 0, tower: 0, angle: 0, read: 0, hold: 0 },
  title: { set: { f: 50, yaw: -43, ly: 173, lz: -4 }, frame: box(458, 300, -24, 0), tall: box(372, 400, -8, 10), at: "bl", room: [0.3, 0.02, 1, 0.95] },
  beats: [
    { say: "The harbor stands here like a painted screen. Through a 28\u00a0millimeter lens, the camera takes in most of it.", set: { f: 28, angle: 1, ly: 232, yaw: -40 }, frame: box(620, 462), tall: box(440, 490), at: "bl" },
    { say: "From the same spot, a 100\u00a0millimeter lens takes in only this much. Everything outside the light is left out.", set: { f: 100, angle: 1, ly: 178, lz: 4 }, frame: box(450, 250), tall: box(390, 420, -26, 0), at: "bl" },
    { say: "Take the camera away and keep its glass. It gathers light from the faraway harbor into a small picture, upside down, on a frosted sheet where the sensor was.", set: { ...OPEN, yaw: -40, ly: -28, f: 50 }, frame: box(92, 82), tall: box(84, 104), at: "l" },
    { say: "The number on a lens is the distance to this picture.", size: "l", set: { ...OPEN, yaw: -72, pitch: 16, ly: -14, f: 50, meet: 1, read: 1 }, frame: box(112, 102, 0, 5), tall: box(100, 118), at: "l" },
    { say: "Flatter glass bends light less, so the light needs more room to come together. This picture forms 100\u00a0millimeters back.", set: { ...OPEN, yaw: -72, pitch: 16, ly: -38, f: 100, meet: 1, read: 1 }, frame: box(156, 110, 0, 4), tall: box(146, 140), at: "l" },
    { say: "On that longer trip the light keeps fanning out. The lighthouse lands twice as tall, too tall for the sheet.", set: { ...OPEN, yaw: -36, pitch: 17, ly: -60, f: 100, tower: 1 }, frame: box(118, 96), tall: box(98, 118), at: "l" },
    { say: "The sheet is still 36\u00a0millimeters wide. When everything on it is larger, less of the view fits.", set: { ...LAST, f: 100, tower: 1 }, ...WIDE, at: "bl" },
  ],
  play: { say: "Slide the sheet away from the glass until the walker in the red coat no longer fits. The glass flattens to match.", set: { ...LAST, f: 50, read: 1, tower: 0 }, ...WIDE, at: "bl" },
  handles: [{ key: "f", min: 28, max: 135, label: "Distance from the glass to the sheet, in millimeters", value: (s) => `${Math.round(s.f)} millimeters: ${Math.round(view(s.f))} degrees of the view fit, ${cut(s.f) < WALKER[0] ? "and the walker is still in the picture" : cut(s.f) < WALKER[1] ? "and the edge cuts through the walker" : "and the walker is left out"}`, from: 8, at: (s, env) => eye({ look: {} }, s, env?.tall).p([0, -s.f, 20]) }],
  thumb: 0, strip: [1, 2, 4, 6],
  draw(g, s, { look, px, tall }) {
    const w = eye(g, s, tall), f = s.f, k = 50 / f, S = shot(look, { f: 50, rise: 4 }), W = 36 * k * Q, H = 24 * k * Q, dark = mix(look.edge, look.sea, 0.26), out = 1 - s.lift;
    // the screen, with the slice that fits kept bright
    const L = -38, R = 50, T = -29, B = 20, c = [L, T, R - L, B - T], bx = [(L - AIM[0]) * Q, (T - AIM[1]) * Q, (R - L) * Q, (B - T) * Q];
    w.paint([0, D, FLOOR], () => { const q = (x, y) => w.p([x, y, FLOOR]); g.poly([q(-352, D - 2), q(352, D - 2), q(330, D - 90), q(-372, D - 90)], { fill: g.linear(q(0, D), square(q(0, D), q(100, D), q(0, D - 90)), [[0, alpha(look.shadow, 0.7)], [0.4, alpha(look.shadow, 0.3)], [1, alpha(look.shadow, 0)]]) }); }, { layer: -30 });
    w.box({ at: [0, D + 5, -(B - AIM[1]) * Q], size: [704, 9, (B - T) * Q], color: mix(look.paper, look.dusk, 0.45), layer: -22 });
    w.decal([0, D, 0], [1, 0, 0], [0, 0, -1], (d) => {
      photo(g, look, S, bx, { crop: c });
      const o = [[bx[0], bx[1]], [bx[0] + bx[2], bx[1]], [bx[0] + bx[2], bx[1] + bx[3]], [bx[0], bx[1] + bx[3]]], i = [[-W / 2, -H / 2], [-W / 2, H / 2], [W / 2, H / 2], [W / 2, -H / 2]];
      g.poly([o, i], { fill: look.ground, alpha: 0.6, rule: "evenodd" });
      frame(g, look, [-W / 2, -H / 2, W, H], { color: look.light, width: 1.3 });
    }, { layer: -20 });
    // light from the slice to the glass: straight lines through its middle
    const tip = range(4, (i) => polar(0.6, (i / 4) * TAU)).map(([x, z]) => [x, 0, z]), sheet = rect(36, 24, -f + 0.3);
    shaft(w, look, rect(W, H, D - 0.5), tip, { strength: 0.3, streaks: 7, layer: -10, dust: 26 });
    w.line(rect(W, H, D).map((p) => [p, [0, 0, 0]]), { stroke: look.light, width: 0.9, alpha: 0.55, layer: -9 });
    if (s.angle > 0) {
      const a = Math.atan(18 / f), r = lerp(150, 120, s.lift), arc = range(25, (i) => { const u = lerp(-a, a, i / 24); return [r * Math.sin(u), r * Math.cos(u), 0]; });
      w.line(arc, { stroke: look.edge, width: 5, alpha: 0.4 * s.angle, layer: -6.1 }); w.line(arc, { stroke: look.paper, width: 1.8, alpha: s.angle, layer: -6 });
      w.label(`${Math.round(view(f))}°`, [0, r + (tall ? 34 : 24), 0], { size: 18, bold: true, alpha: s.angle, layer: -5, halo: alpha(look.edge, 0.5) });
    }
    // the stand, and a brass rail with its distances from the glass engraved on it
    const y0 = lerp(-78 - (f - 28) * 0.9, END, s.bench), y1 = 16;
    w.shadow([0, -22, FLOOR + 0.2], 62, 26, 0.5); w.cylinder({ at: [0, -22, FLOOR], r: 42, h: 5, color: dark, layer: -4.4 }); w.cylinder({ at: [0, -22, FLOOR + 5], r: 5.4, h: RAIL - 9 - FLOOR - 5, color: look.silver, gloss: 0.4, layer: -4.2 }); w.cylinder({ at: [0, -22, RAIL - 16], r: 9, h: 9, color: dark, lines: 2, layer: -4 });
    w.box({ at: [0, (y0 + y1) / 2, RAIL - 7], size: [17, y1 - y0, 7], color: look.brass, layer: -3 });
    w.decal([0, 0, RAIL], [1, 0, 0], [0, -1, 0], () => {
      const ink = mix(look.edge, look.brass, 0.12), t = []; for (let m = 0; m <= 200; m += 2) if (m < -y0 - 3) t.push([[8, m], [8 - (m % 10 ? 1.8 : m % 50 ? 3.4 : 5.4), m]]);
      g.line(t, { stroke: ink, thick: 0.28, cap: "butt" }); for (let m = 50; m <= 200; m += 50) if (m < -y0 - 6) g.type(String(m), [-1.6, m], 4.4, { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: ink });
    }, { layer: -2.5 });
    if (s.lift > 0.002) inside(g, w, look, s, S, { f, k, sheet, tip, dark });
    if (out > 0.002) {
      const up = 520 * s.lift ** 1.5, y = -f + 28;
      if (up < 1) w.box({ at: [0, y - 16, RAIL], size: [30, 26, 4], color: dark, layer: 5 });
      camera(w, look, { at: [0, y, up], standing: true, yaw: 180, focal: f, see: null, speed: 60, layer: 6 });
    }
    w.done();
  },
  notes: {
    answer: "Focal length is the distance from a lens to the picture it makes of something far away. In a longer lens that distance is greater, so the light has farther to fan out before it lands and the picture comes out larger. The sensor stays the same size, so it holds a smaller part of the view.",
    meet: [["Your phone", "The main camera has a focal length of about 7 millimeters. Its sensor is small too, so it still takes in a wide view."], ["The Moon", "On the sensor, the Moon comes out about 110 times smaller than the focal length. A 200 millimeter lens draws it less than 2 millimeters wide."], ["[Your eye](/optics/eye)", "Light travels about 17 millimeters from the middle of the eye's lens system to the retina."], ["Hubble", "The space telescope has a focal length of 57.6 meters. Mirrors fold that path into a tube 13 meters long."]],
    number: ["50 mm", "The focal length long sold as the normal lens for 35 mm film. It takes in 40 degrees from side to side."],
    wrong: ["A long lens carries your eye closer to the scene.", "You stay where you are. The lens keeps a narrow slice of the view and fills the whole picture with it."],
    about: { name: "Focal length", wiki: "https://en.wikipedia.org/wiki/Focal_length" }, see: ["optics/focus", "optics/pinhole-camera", "optics/magnifier"],
  },
};

/** The point straight out from the line a-b, as far as c is: so a shade fades square to the edge it lies along. */
const square = (a, b, c) => { const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d) || 1, n = [-d[1] / L, d[0] / L], k = (c[0] - a[0]) * n[0] + (c[1] - a[1]) * n[1]; return [a[0] + n[0] * k, a[1] + n[1] * k]; };

/** What was in the camera: the glass in its ring, the light behind it, and the sheet the picture falls on. */
function inside(g, w, look, s, S, { f, k, sheet, tip, dark }) {
  const a = 17, sag = f - Math.sqrt(f * f - a * a), side = (sg) => range(13, (i) => { const r = a * Math.sin((i / 12) * Math.PI / 2); return [Math.max(0.01, r), sg * (sag - (f - Math.sqrt(f * f - r * r)))]; }); // both faces are parts of a ball of radius f, which is what glass of index 1.5 needs
  const lampZ = -(-6.25 - AIM[1]) * Q, footZ = -(3.25 - AIM[1]) * Q, brass = look.brass;
  // the glass and its ring
  w.box({ at: [0, 0, RAIL], size: [22, 11, 5], color: dark, layer: 1 }); w.cylinder({ at: [0, 0, RAIL + 5], r: 2.4, h: -RAIL - 5 - 20, color: look.silver, layer: 1.1 });
  w.paint([0, 0, 0], () => {
    const pane = hullOf([-1, 1].flatMap((sg) => side(sg).flatMap(([r, y]) => range(32, (n) => { const u = (n / 32) * TAU; return w.p([r * Math.cos(u), y, r * Math.sin(u)]); })))), c = w.p([0, 0, 0]), q = w.p([-13, 0, 13]), e = w.p([13, 0, -13]), clear = mix(look.sea, look.paper, 0.45);
    g.poly(pane, { fill: g.linear(q, e, [[0, alpha(mix(clear, look.paper, 0.5), 0.62)], [0.45, alpha(clear, 0.42)], [1, alpha(look.sea, 0.62)]]), stroke: mix(look.sea, look.paper, 0.75), width: 1.3 });
    const back = range(48, (n) => { const u = (n / 48) * TAU; return w.p([a * Math.cos(u), 0, a * Math.sin(u)]); }); g.poly(back, { stroke: look.paper, width: 0.8, alpha: 0.4 }); g.glow(c, 9, look.light, 0.25);
  }, { layer: 1.6 });
  w.cylinder({ at: [0, -3.2, 0], r: 21, h: 6.4, axis: "y", inner: 17.4, color: brass, lines: 2, n: 80, rim: 0.08, layer: 2 });
  w.paint([0, -1, 0], () => { const p = range(24, (i) => { const u = lerp(2.2, 2.9, i / 23); return w.p([14.6 * Math.cos(u), -sag * 0.4, 14.6 * Math.sin(u)]); }); g.line(p, { stroke: look.paper, thick: 1.1, alpha: 0.75, cap: "round" }); }, { layer: 2.1 });
  // light spreading out again behind it
  shaft(w, look, tip, sheet, { strength: 0.42 * (1 - 0.65 * Math.max(s.meet, s.tower)), streaks: 6, layer: 2.4, dust: 14 });
  w.line(sheet.map((p) => [[0, 0, 0], p]), { stroke: look.light, width: 0.9, alpha: 0.5 * (1 - 0.6 * s.meet), layer: 2.5 });
  // the sheet: frosted glass the size of the sensor, seen from behind, so its picture is turned half a circle
  const fr = mix(dark, look.silver, 0.16);
  w.box({ at: [0, -f, RAIL], size: [26, 12, 6], color: dark, layer: 3 }); w.cylinder({ at: [13, -f, RAIL + 3], r: 2.6, h: 5, axis: "x", color: brass, lines: 2, layer: 3.05 }); w.box({ at: [0, -f + 1.5, RAIL + 6], size: [7, 3, -RAIL - 6 - 16], color: look.silver, layer: 3.1 });
  w.box({ at: [0, -f + 1.6, -16.4], size: [45, 3.2, 32.8], color: fr, layer: 3.2 });
  w.decal([0, -f, 0], [1, 0, 0], [0, 0, -1], () => {
    g.rect(-18.9, -12.9, 37.8, 25.8, { fill: look.edge });
    g.with({ scale: [-1, -1] }, () => photo(g, look, S, [-18, -12, 36, 24], { crop: [AIM[0] - 18 * k, AIM[1] - 12 * k, 36 * k, 24 * k] }));
    g.poly([[-18, -12], [-5, -12], [-15, 12], [-18, 12]], { fill: look.paper, alpha: 0.1 }).poly([[-1, -12], [3, -12], [-7, 12], [-11, 12]], { fill: look.paper, alpha: 0.08 });
    g.rect(-18, -12, 36, 24, { stroke: mix(brass, look.edge, 0.2), width: 1.3 });
    for (const [x, y] of [[-20.6, -14.6], [20.6, -14.6], [-20.6, 14.6], [20.6, 14.6]]) g.circle([x, y], 0.85, { fill: brass, stroke: look.edge, width: 0.8 }).line([[x - 0.5, y + 0.3], [x + 0.5, y - 0.3]], { stroke: look.edge, width: 0.9 });
  }, { layer: 3.4 });
  // the light of the lamp alone: it fans out over the whole glass and comes back together at one point
  if (s.meet > 0) {
    const P = [0, -f, (-lampZ * f) / D], from = [0, D, lampZ], ring = range(28, (i) => { const u = (i / 28) * TAU; return [15 * Math.cos(u), 0, 15 * Math.sin(u)]; }), v = [[0, 0, 15], [0, 0, 7.5], [0, 0, 0], [0, 0, -7.5], [0, 0, -15]], near = (q, t) => q.map((a, i) => lerp(a, from[i], t));
    w.paint([0, 10, 0], () => { const p = w.p(from), h = [...v].map((q) => w.p(q)); g.poly([p, h[0], h[4]], { fill: look.light, alpha: 0.14 * s.meet, blend: "screen" }); g.line(h.map((q) => [p, q]), { stroke: look.light, width: 1.8, alpha: 0.8 * s.meet }); }, { layer: 1.4 });
    w.paint([0, -f / 2, 0], () => { const p = w.p(P), h = [...v].map((q) => w.p(q)); g.poly([p, h[0], h[4]], { fill: look.light, alpha: 0.24 * s.meet, blend: "screen" }); g.line(h.map((q) => [q, p]), { stroke: look.light, width: 2, alpha: 0.95 * s.meet }); }, { layer: 3.6 });
    w.paint(P, () => { g.glow(w.p(P), 7, look.light, 0.9 * s.meet); g.dot(w.p(P), 3.4, look.paper, { alpha: s.meet }); }, { layer: 3.7 });
  }
  // the top and the foot of the tower
  if (s.tower > 0) for (const z of [lampZ, footZ]) { const p = [0, -f, (-z * f) / D]; w.line([[0, D, z], [0, 0, 0]], { stroke: look.light, width: 2, alpha: s.tower, layer: -8 }); w.line([[0, 0, 0], p], { stroke: look.light, width: 2.6, alpha: s.tower, layer: 3.6 }); w.paint(p, () => { g.glow(w.p(p), 5, look.light, 0.8 * s.tower); g.dot(w.p(p), 3.4, look.paper, { alpha: s.tower }); }, { layer: 3.7 }); }
  // how far it is: an arrow along the rail while the reader learns it, then the number alone beside the sheet, where the rail can be read
  if (s.read > 0) { const x = -11, z = RAIL - 15.5, side = phase(-s.yaw, 44, 64); w.paint([x, -f / 2, z], () => { const a = w.p([x, 0, z]), b = w.p([x, -f, z]), c = w.p([-14, -f, RAIL + 2]); g.arrow(a, b, { both: true, stroke: look.paper, width: 1.5, head: 8, alpha: s.read * side }); g.label(`${Math.round(f)} mm`, [lerp(c[0] - 42 * g.px, (a[0] + b[0]) / 2, side), lerp(c[1], (a[1] + b[1]) / 2 + 17 * g.px, side)], { size: 17, bold: true, alpha: s.read * Math.min(1, s.hold * (1 - phase(side, 0, 0.3)) + phase(side, 0.7, 1)), halo: true }); }, { layer: 4 }); }
}
