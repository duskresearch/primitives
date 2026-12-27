// A phone reads its picture one line at a time while a propeller turns. Every line below is a true slice of a straight propeller at the moment
// that line is read; nothing is ever bent by hand. One unit is a millimeter on the picture, 36 by 27.
import { TAU, clamp, lerp, phase, polar, range, rad, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { photo, shot } from "./parts.mjs";

const X = -18, Y = -13.5, W = 36, H = 27, N = 12, HUB = [1.2, -1.1], R = 11, START = rad(-72), READ = 2.4; // READ: seconds a slowed-down reading takes on the last screen
const VIEW = { f: 35, rise: 5.4, pan: 17.4, person: null, boat: [31, 0, 330], dog: false };

// ---- The propeller: three blades, 2.6 meters across, as spans on a level line
const HALF = through([[0.8, 0.44], [2, 0.46], [3.3, 0.78], [5.2, 1.12], [7.4, 1.2], [9.2, 1.06], [10.3, 0.76], [10.85, 0.4], [R, 0.02]], 5);
const wide = (r) => { let i = 1; while (i < HALF.length - 1 && HALF[i][0] < r) i++; const a = HALF[i - 1], b = HALF[i]; return lerp(a[1], b[1], clamp((r - a[0]) / (b[0] - a[0] || 1))); };
const strip = (r0, r1, up, low, e = 0) => { const rs = range(25, (i) => lerp(r0, r1, 1 - (1 - i / 24) ** 1.9)); return [...rs.map((r) => [r + (r === r1 ? e * 0.4 : 0), -up * wide(r) - e]), ...rs.reverse().map((r) => [r + (r === r1 ? e * 0.4 : 0), low * wide(r) + e])]; };
const BLADE = [[strip(0.8, R, 1, 1, 0.13), "edge"], [strip(0.8, R, 1, 1), "dark"], [strip(0.8, R, 1, -0.12), "lit"], [strip(9.15, R, 1, 1), "tip"], [strip(9.15, R, 1, -0.12), "tipLit"], [strip(8.35, 8.75, 1, 1), "tip"]];
const inks = (look) => ({ edge: look.edge, dark: shade(look.silver, -0.3), lit: shade(look.silver, 0.3), tip: shade(look.leather, -0.14), tipLit: shade(look.leather, 0.16) });
/** Paints the propeller between two heights, one thin line at a time. turn(y) is how far it has turned when the line at y is read. */
function lines(g, look, y0, y1, step, turn) {
  const c = g.ctx, ink = inks(look), n = Math.ceil((y1 - y0) / step), rows = range(n, (i) => { const y = y0 + (i + 0.5) * step, a = turn(y); return [y, range(3, (k) => [Math.cos(a + (k * TAU) / 3), Math.sin(a + (k * TAU) / 3)])]; });
  for (const [pts, name] of BLADE) {
    c.beginPath();
    for (const [y, turns] of rows) for (const [cs, sn] of turns) {
      const hits = []; let px = 0, py = 0;
      for (let i = 0; i <= pts.length; i++) { const p = pts[i % pts.length], x = HUB[0] + p[0] * cs - p[1] * sn, q = HUB[1] + p[0] * sn + p[1] * cs; if (i && (py <= y) !== (q <= y)) hits.push(px + ((x - px) * (y - py)) / (q - py)); px = x; py = q; }
      if (hits.length > 1) { hits.sort((a, b) => a - b); for (let i = 0; i + 1 < hits.length; i += 2) c.rect(hits[i], y - step / 2, hits[i + 1] - hits[i], Math.min(step * 1.35, y1 - y + step / 2)); }
    }
    c.fillStyle = ink[name]; c.fill();
  }
}
const outline = (a, e = 0) => range(3, (k) => strip(0.8, R, 1, 1, e).map((p) => { const t = a + (k * TAU) / 3; return [HUB[0] + p[0] * Math.cos(t) - p[1] * Math.sin(t), HUB[1] + p[0] * Math.sin(t) + p[1] * Math.cos(t)]; }));
/** When the line at height y is read, 0 to 1. In the coarse picture a whole band is read at once. */
const when = (y, fine) => { const v = clamp((y - Y) / H, 0, 0.99999); return lerp((Math.floor(v * N) + 0.5) / N, v, fine); };

export default {
  ask: "Why does a spinning propeller look bent in a phone picture?",
  opening: { scan: 1, turns: 0, fine: 1, open: 0, ways: 0, truth: 0, glow: 1, body: 0 },
  frame: [-35, -17, 70, 34], tall: [-11.4, -16.4, 25, 33],
  title: { set: { turns: 0.667 }, frame: [-19, -15.6, 53, 30], tall: [-11.3, -16, 24.6, 33], at: "bl" },
  beats: [
    { say: "The engine is off. The propeller has three straight blades, and that is how the phone shows them.", at: "bl", set: {} },
    { say: "The phone does not take the picture all at once. It reads one line at a time, from the top edge down. The whole trip takes a thirtieth of a second.", at: "l", set: { scan: 0.36 }, frame: [-34.2, -16, 52.8, 32], tall: [-11.4, -16.4, 25, 33] },
    { say: "Now the propeller spins, twenty turns every second. Between one line and the next it has moved on, so the next line catches it farther around.", at: "bl", set: { turns: 0.667, fine: 0, scan: 0.41, body: 1 }, frame: [-13.4, -13.3, 25, 14.4], tall: [-11.5, -13, 14, 17] },
    { say: "Pull the lines apart in time. The first is at the back, the last in front. At each moment the blades are straight, and the picture keeps one strip.", at: "l", set: { turns: 0.667, fine: 0, open: 1, body: 1 }, frame: [-27.5, -19, 55, 38], tall: [-19.2, -23.6, 40, 47] },
    { say: "Pushed together, strips of straight blades make a curved one.", size: "l", at: "r", room: [0, 0.04, 0.595, 0.98], set: { turns: 0.667, fine: 0, body: 1 }, frame: [-12.4, -13.4, 30.4, 27], tall: [-11.3, -13.6, 24, 27.4] },
    { say: "A real picture has thousands of lines. The steps are too small to see, and the curve looks smooth.", at: "r", room: [0, 0, 0.635, 1], set: { turns: 0.667, body: 1 }, frame: [-10.7, -12, 28.7, 19.6], tall: [-10.9, -12.9, 15.4, 24] },
    { say: "On the left a blade swings down along with the line being read. The line stays on it for longer, so it comes out fat. On the right the blades swing up to meet the line, and come out thin.", at: "l", set: { turns: 0.667, ways: 1, scan: 0.56, body: 1 }, frame: [-18.4, -14, 36.6, 28], tall: [-13, -14.4, 28.4, 30] },
    { say: "The propeller never bent. The top of the picture is a thirtieth of a second older than the bottom, and the blades kept turning in between. The lighthouse held still, so it came out straight.", at: "bl", set: { turns: 0.667, truth: 1 }, frame: [-35, -17, 70, 34], tall: [-15, -16.6, 28.6, 34] },
  ],
  play: { say: "Drag the gold line down to read the picture yourself. Then find the engine speed that leaves a piece of a blade loose in the sky.", at: "bl", set: { turns: 0.667, scan: 0.5, truth: 0, ways: 0, body: 0 }, frame: [-35, -17, 70, 34], tall: [-11.4, -16.4, 25.4, 33] },
  handles: [{ key: "scan", min: 0, max: 1, label: "How much of the picture has been read", from: 9, value: (s, env) => { const k = reading(s, env); return `${Math.round(k * 100)}% of the picture is read. The propeller has made ${(k * s.turns).toFixed(2)} of a turn since the first line`; }, at: (s, env) => [env.tall ? 12.6 : X + W, Y + H * reading(s, env)] }],
  choices: true, buttons: [["idle", "600 turns a minute", 1 / 3, "Three separate blades, each curved like a sickle"], ["cruise", "1,200", 2 / 3, "One blade on the left comes out as a fat crescent, and the other two reach out thin on the right"], ["fast", "2,400", 4 / 3, "Five curved blades reach out from the middle, and the tip of another floats loose in the sky"]].map(([name, label, turns, says]) => ({ name, label, from: 9, lasts: READ + 0.3, set: { turns }, says })),
  thumb: 0, strip: [2, 4, 5, 8],
  draw(g, s, env) {
    const { look, px } = env, S = shot(look, VIEW), scan = lerp(reading(s, env), 1, phase(s.open, 0, 0.4)), away = Math.max(s.body, phase(s.open, 0, 0.42)), apart = phase(s.open, 0.42, 1), fine = phase(s.fine, 0.62, 1);
    const turn = (y) => START - TAU * s.turns * Math.min(when(y, fine), scan);
    if (away < 1) phone(g, look, S, away * 62);
    if (apart > 0) { stack(g, look, S, s, apart, env); return; }
    const line = Y + H * scan, v = env.view;
    g.with({ clip: box(X, Y, W, H) }, () => {
      photo(g, look, S, [X, Y, W, H], { crop: [X, Y, W, H] }); plane(g, look);
      const y0 = Math.max(Y, v[1], HUB[1] - R - 0.4), y1 = Math.min(Y + H, v[3], HUB[1] + R + 0.4); if (y1 > y0) lines(g, look, y0, y1, 0.5 * px, turn);
      spinner(g, look);
      if (s.truth > 0) g.poly(outline(START - TAU * s.turns, 0.1), { stroke: look.light, width: 2, alpha: s.truth, dash: [7, 6] });
      if (scan < 1) g.rect(X, line, W, Y + H - line, { fill: look.ground, alpha: 0.5 });
      // the bands of the coarse picture
      if (fine < 1) g.line(range(N - 1, (i) => Y + (H * (i + 1)) / N).filter((y) => y < line).map((y) => [[X, y], [X + W, y]]), { stroke: look.edge, width: 1.3, alpha: (1 - fine) * 0.7 });
      const a = Math.min(1, scan * 30, (1 - scan) * 30) * s.glow; if (a > 0) g.rect(X, line - 2.6, W, 2.6, { fill: g.linear([0, line - 2.6], [0, line], [[0, alpha(look.light, 0)], [1, alpha(look.light, 0.3)]]), alpha: a, blend: "screen" }).line([[X, line], [X + W, line]], { stroke: look.light, width: 3, alpha: a }).line([[X, line], [X + W, line]], { stroke: look.paper, width: 1, alpha: a });
    });
    // which way the blades swing on each side
    if (s.ways > 0) for (const k of [-1, 1]) {
      const grow = phase(s.ways, k < 0 ? 0.2 : 0.5, k < 0 ? 0.7 : 1); if (grow < 0.02) continue;
      const arc = (q, r = 12.7) => polar(r, (k < 0 ? Math.PI : 0) - q * 0.4, HUB), end = lerp(-1, 1, grow), body = [...range(20, (i) => arc(lerp(-1, end - 0.16, i / 19), 12.42)), ...range(20, (i) => arc(lerp(end - 0.16, -1, i / 19), 12.98))], head = [arc(end - 0.2, 11.75), arc(end + 0.12), arc(end - 0.2, 13.65)];
      for (const o of [{ stroke: look.edge, width: 4, join: "round" }, { fill: look.light }]) g.poly(body, { ...o, alpha: Math.min(1, grow * 5) }).poly(head, { ...o, alpha: Math.min(1, grow * 5) });
    }
  },
  notes: {
    answer: "Held on its side, a phone reads its picture line by line, from top to bottom, over a few hundredths of a second. The propeller keeps turning all that time, so every line catches it at a new angle. Stacked together, those thin slices of straight blades look curved. The effect is called rolling shutter.",
    meet: [["The train window", "Film from a fast train and poles close to the track lean over, while the hills behind them stand upright."], ["Guitar strings", "Put a phone inside a guitar and the strings seem to ripple in slow waves. Each line of the video catches the string in a new place."], ["[Lightning](/weather/lightning)", "In a video, a flash sometimes lights only a band of the frame. The other lines were read before the flash or after it."], ["Film sets", "Cinema cameras with a global shutter start and stop every line at the same moment, so fast things keep their shape."]],
    number: ["1/30 s", "How long this phone takes to read one picture from the top line to the bottom. A propeller at 1,200 turns a minute makes two thirds of a turn in that time."],
    wrong: ["The blades flex because they spin so fast.", "A real propeller bends only slightly. Take the same picture with a camera that catches every line at once and the blades are straight."],
    about: { name: "Rolling shutter", wiki: "https://en.wikipedia.org/wiki/Rolling_shutter" }, see: ["photography/focal-plane-shutter", "photography/motion-blur", "photography/photosite"],
  },
};
/** How far down the reading line is now. After a button it runs by itself, slowed about seventy times. */
function reading(s, env) { const run = Math.min(...["idle", "cruise", "fast"].map((k) => env.since?.[k] ?? Infinity)); return env.hands && run < 1e6 ? clamp(run / READ) : s.scan; }
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** Twelve moments, one behind the other. Seen from the front they line up into the picture. */
function stack(g, look, S, s, apart, env) {
  const GAP = env.tall ? 3.1 : 3.3, w = space(g, { yaw: (env.tall ? 32 : 48) * apart, pitch: (env.tall ? 33 : 17) * apart, at: [0, 0] }), h = H / N, X0 = env.tall ? lerp(X, -11, apart) : X, X1 = env.tall ? lerp(X + W, 13.4, apart) : X + W; // on a phone the strips are trimmed to the propeller, so they can be larger
  for (let i = 0; i < N; i++) {
    const y0 = Y + i * h, a = START - (TAU * s.turns * (i + 0.5)) / N, at = [0, (5.5 - i) * GAP * apart, 0];
    w.decal(at, [1, 0, 0], [0, 0, -1], () => {
      g.poly(box(X0, Y, X1 - X0, H), { fill: look.sea, alpha: 0.05 * apart, stroke: look.film, width: 0.9 });
      if (env.tall ? i % 4 === 1 : i % 3 === 1) g.poly(outline(a), { fill: look.paper, alpha: 0.2 * apart }).poly(outline(a), { stroke: look.paper, width: env.tall ? 0.9 : 1.2, alpha: (env.tall ? 0.6 : 0.8) * apart }).circle(HUB, 1.2, { stroke: look.paper, width: 1, alpha: 0.8 * apart }); // a few of the moments show their whole propeller
      g.with({ clip: box(X0, y0, X1 - X0, h + 0.02) }, () => { photo(g, look, S, [X, y0, W, h], { crop: [X, y0, W, h], bleed: true }); plane(g, look); lines(g, look, y0, y0 + h, 0.05, () => a); spinner(g, look); });
      g.poly(box(X0, y0, X1 - X0, h), { stroke: mix(look.edge, look.light, apart), width: lerp(1.3, 1.5, apart), alpha: lerp(0.7, 1, apart) });
    }, { layer: i });
  }
  w.done();
  if (apart > 0.6) for (const [i, text] of [[0, "First line"], [N - 1, "Last line"]]) { const p = w.p([X0, (5.5 - i) * GAP * apart, i ? -(Y + (i + 0.5) * h) : -Y]); g.label(text, [p[0] + (i ? -0.6 : 0), p[1] + (i ? 0.4 : env.tall ? -3.3 : -2.9)], { size: 15, anchor: i ? "end" : "start", color: look.light, alpha: phase(apart, 0.7, 1) }); }
}

/** The phone, held sideways, with the camera open. */
function phone(g, look, S, drop) {
  const case_ = mix(look.edge, look.silver, 0.42), glass = mix(look.edge, look.sea, 0.08);
  g.with({ at: [0, drop] }, () => {
    g.rect(-33.2, -14.6, 67, 31.4, { r: 5, fill: look.shadow, alpha: 0.45 });
    for (const [x, w] of [[-22, 5.4], [-14.8, 5.4], [14, 8]]) g.rect(x, -16.05, w, 1.2, { r: 0.4, fill: shade(look.silver, -0.35), stroke: look.edge, width: 1 });
    g.rect(-33.6, -15.6, 67.2, 31.2, { r: 5, fill: g.linear([-20, -16], [20, 16], [[0, shade(look.silver, 0.25)], [0.3, shade(look.silver, -0.3)], [0.7, case_], [1, shade(look.silver, -0.15)]]), stroke: look.edge, width: 1.6 });
    g.rect(-33, -15, 66, 30, { r: 4.5, fill: look.edge }).rect(-32.3, -14.3, 64.6, 28.6, { r: 3.9, fill: glass, stroke: shade(glass, 0.16), width: 0.8 });
    g.rect(-30.7, -3.4, 2.4, 6.8, { r: 1.2, fill: look.shadow, stroke: shade(glass, 0.14), width: 0.8 }).circle([-29.5, 1.9], 0.72, { fill: mix(look.sea, look.edge, 0.55), stroke: mix(look.sea, look.edge, 0.2), width: 0.8 }).circle([-29.72, 1.68], 0.18, { fill: look.paper, alpha: 0.8 });
    g.circle([25.2, 0], 3.5, { stroke: look.paper, thick: 0.42 }).circle([25.2, 0], 2.85, { fill: g.linear([23, -3], [27, 3], [[0, look.paper], [1, shade(look.paper, -0.14)]]) });
    g.with({ clip: [[23.4, 7.2], [27, 7.2], [27.3, 7.35], [27.4, 7.6], [27.4, 11.2], [27.25, 11.5], [27, 11.6], [23.4, 11.6], [23.1, 11.45], [23, 11.2], [23, 7.6], [23.1, 7.32]] }, () => photo(g, look, S, [22.4, 7.2, 5.87, 4.4], { crop: [X, Y, W, H], bleed: true })); g.rect(23, 7.2, 4.4, 4.4, { r: 0.5, stroke: look.paper, width: 1.3 });
    g.type("1×", [25.2, -9.4], 2, { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: look.light });
  });
}

/** A seaplane at its mooring, nose toward us: nine cylinders behind the propeller, a high wing, two floats. */
function plane(g, look) {
  const [cx, cy] = HUB, skin = mix(look.sea, look.silver, 0.12), deep = shade(skin, -0.5), line = { stroke: look.edge, width: 1.2 }, both = (f) => [-1, 1].forEach((k) => f((x, y) => [cx + k * x, cy + y], k));
  // its own dark shape on the water
  g.ellipse([cx, cy + 15.2], 19, 1.5, { fill: look.edge, alpha: 0.5 });
  both((p, k) => {
    g.line([p(4.4, 5), p(9.2, 11)], { stroke: look.edge, thick: 0.85 }).line([p(4.4, 5), p(9.2, 11)], { stroke: skin, thick: 0.55 }).line([p(2, 6), p(9, 11.2)], { stroke: look.edge, thick: 0.6 }).line([p(2, 6), p(9, 11.2)], { stroke: shade(skin, -0.2), thick: 0.34 });
    const hull = through([p(9.4, 9.7), p(10.7, 9.95), p(11.7, 10.9), p(11.95, 12.3), p(11.2, 13.7), p(9.4, 15.6), p(7.6, 13.7), p(6.85, 12.3), p(7.1, 10.9), p(8.1, 9.95)], 6, true);
    g.poly(hull, { fill: g.linear([p(9.4, 0)[0] - 2.4, cy + 10], [p(9.4, 0)[0] + 1.6, cy + 15], [[0, shade(skin, 0.5)], [0.45, skin], [1, deep]]), ...line }).line([p(9.4, 9.8), p(9.4, 15.4)], { stroke: look.edge, width: 0.9, alpha: 0.7 }).line(range(9, (i) => p(lerp(8.2, 10.6, i / 8), 10.35 - 0.25 * Math.sin((i / 8) * Math.PI))), { stroke: look.paper, width: 1.2, alpha: 0.5 });
    g.line([[p(5.6, 14.4), p(7.6, 14.4)], [p(11.3, 14.4), p(13.8, 14.4)], [p(12.2, 15), p(16, 15)]], { stroke: mix(look.light, look.dusk, 0.35), width: 1.4, alpha: 0.7 });
    g.line([p(27, -7.9), p(4.6, 4.2)], { stroke: look.edge, thick: 0.82 }).line([p(27, -7.9), p(4.6, 4.2)], { stroke: shade(skin, k < 0 ? 0.12 : -0.14), thick: 0.52 });
    g.poly([p(0, -7.5), p(60, -9.4), p(60, -10.2), p(0, -9.2)], { fill: g.linear([0, cy - 10], [0, cy - 7.4], [[0, shade(skin, 0.3)], [0.4, skin], [1, shade(skin, -0.55)]]), ...line });
  });
  const body = through([[0, -7.9], [3.7, -7.7], [5, -4], [5.7, 0], [5, 4.6], [2.6, 6.9], [0, 7.3], [-2.6, 6.9], [-5, 4.6], [-5.7, 0], [-5, -4], [-3.7, -7.7]].map(([x, y]) => [cx + x, cy + y]), 5, true);
  g.poly(body, { fill: g.linear([cx - 6, 0], [cx + 6, 0], [[0, shade(skin, 0.14)], [0.5, skin], [1, shade(skin, -0.4)]]), ...line });
  both((p, k) => g.poly([p(0.25, -7.2), p(3.3, -7), p(4.2, -4.6), p(0.25, -5.1)], { fill: g.linear(p(0, -7.2), p(4, -4.6), [[0, mix(look.light, look.dusk, k < 0 ? 0.25 : 0.6)], [1, mix(look.sea, look.edge, 0.5)]]), stroke: look.edge, width: 1 }));
  g.circle([cx, cy + 0.12], 5.55, { fill: look.edge }).circle([cx, cy], 5.45, { fill: g.linear([cx - 4, cy - 4], [cx + 4, cy + 4], [[0, shade(skin, 0.5)], [0.4, skin], [1, deep]]), ...line }).circle([cx, cy], 4.55, { fill: look.edge });
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i * TAU) / 9, lit = -Math.cos(a + Math.PI / 4 + Math.PI) * 0.5; g.with({ at: [cx, cy], rot: a }, () => { g.rect(1.5, -0.86, 2.75, 1.72, { r: 0.3, fill: shade(look.brass, -0.52 + 0.18 * lit) }); g.line(range(7, (j) => [[1.85 + j * 0.34, -0.8], [1.85 + j * 0.34, 0.8]]), { stroke: shade(look.brass, -0.1 + 0.3 * lit), width: 0.8 }); g.line([[1.4, 0.5], [4.1, 0.34]], { stroke: shade(look.silver, 0.1), width: 1 }); }); }
  g.circle([cx, cy], 1.95, { fill: g.radial([cx, cy], 2, [[0, shade(look.silver, 0.05)], [1, shade(look.silver, -0.45)]], [cx - 0.7, cy - 0.7]), stroke: look.edge, width: 1 });
}
function spinner(g, look) { const [x, y] = HUB; g.circle([x, y], 1.22, { fill: g.radial([x, y], 1.25, [[0, shade(look.silver, 0.6)], [0.5, look.silver], [1, shade(look.silver, -0.5)]], [x - 0.45, y - 0.5]), stroke: look.edge, width: 1.2 }); }
