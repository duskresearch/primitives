// The Photography page: one exposure, followed from the lens to the print. Light falls straight down the page (the z axis), and everything it
// passes hangs on that line. One unit is a millimeter. `n` is where we are, counted in stops, and every movement below is timed on it.
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, lerp, part, polar, range, smooth } from "../../engine/math.mjs";
import { alpha, lab, mix, shade } from "../../engine/color.mjs";
import { CAMERA, FACE, camera, colorAt, contact, contactAt, curtainAt, filmPath, frame, gap, lookAt, mosaic, PLACE, pencil, pencilBox, photo, rain, roller, sensor, shaft, shot, shutter, strip, tank, toneAt, tones, wells } from "./parts.mjs";

const go = (n, a, b) => smooth(part(n, a, b)); // 0 before a, 1 after b
const BODY = 92, SENSOR = -78, SHEET = SENSOR - 62; // heights on the line of light once the camera has come apart

// ---- The cells: a patch of the picture around the lighthouse lamp, cut open through its middle
const CELL = 0.16, COLS = 13, ROWS = 9, LAMP = lookAt({ f: 50, at: [0, PLACE.eye, 0], rise: 4, pan: 0 }, PLACE.light);
const C0 = Math.round(LAMP[0] / CELL) - 6, R0 = Math.round(LAMP[1] / CELL) + 2, X0 = C0 * CELL, Y0 = R0 * CELL, FULL = 4095;

// ---- The film: over a roller, down through the developer, up, once around itself, and off to the right
const LEFT = -420, RIGHT = 1100, IN = 92, OUT = 262, DEEP = 44;
const PATH = filmPath([[LEFT, SENSOR], [IN, SENSOR], [IN + 34, SENSOR - DEEP], [OUT - 34, SENSOR - DEEP], [OUT, SENSOR], [RIGHT, SENSOR]], { r: 9, twist: [[OUT + 26 - LEFT + 24, OUT + 156 - LEFT + 24]] });
const onLeft = (x) => x - LEFT, onRight = (x) => PATH.length - (RIGHT - x), DIP = [onLeft(IN) + 30, onRight(OUT) - 34], BENCH = OUT + 262; // BENCH: where the film lies over the paper
/** Where our frame is on the film: under the lens, then in the bath, then over the paper. */
const run = (n) => lerp(lerp(onLeft(0), (DIP[0] + DIP[1]) / 2 + 14, go(n, 4.55, 5.08)), onRight(BENCH), go(n, 5.18, 5.92));

// ---- Six pictures from one spot. Only the lens changes; ours is the third.
const LENSES = [[28, 0, 4], [35, 2.4, 4], [50, 0, 4], [85, 9.6, 8], [135, 15.6, 12.6], [200, 23.4, 23]], OURS = 2;
/** The contact sheet: two rows of three, or three rows of two on a phone. Our frame always lies right under the lens. */
const sheetOf = (rows, r, c) => { const [ox, oy] = contactAt(rows, r, c); return { rows, ox, oy, middle: [BENCH - ox, oy, SHEET] }; };
const WIDE = sheetOf([[0, 1, 2], [3, 4, 5]], 0, 2), TALL = sheetOf([[0, 1], [2, 3], [4, 5]], 1, 0), sheetFor = (tall) => (tall ? TALL : WIDE);

// ---- The path of the eye: [n, [x, y, z] it looks at, yaw, pitch, scale]
const eyes = (MIDDLE) => [
  [0, [-2, -6, 3], -25, 15, 1], [0.5, [0, 0, 20], -21, 30, 0.86], [1, [0, 0, 14], -17, 42, 0.92], [1.5, [0, 0, -32], -16, 43, 1.1], [2, [0, 0, SENSOR], -14, 44, 2.1], [2.2, [0, 0, SENSOR], -14, 43.4, 2.15], [2.66, [X0 + (COLS * CELL) / 2, Y0 + ROWS * CELL * 0.4, SENSOR], -13.6, 37, 52], [3, [X0 + (COLS * CELL) / 2, Y0 + ROWS * CELL * 0.4, SENSOR], -13, 33, 58],
  [3.45, [X0 + (COLS * CELL) / 2, Y0 + ROWS * CELL * 0.45, SENSOR], -5, 70, 58], [4, [X0 + (COLS * CELL) / 2 + 0.1, Y0 + 0.62, SENSOR], 0, 90, 56], [4.55, [0, 0, SENSOR], -8, 62, 2.3], [5, [(IN + OUT) / 2 + 6, 0, SENSOR - 24], -13, 42, 0.7],
  [5.5, [OUT + 90, 0, SENSOR], -3, 42, 0.85], [6, [BENCH - 13, 0, (SENSOR + SHEET) / 2 - 6], 15, 40, 1.6], [6.5, [BENCH - 14, -8, SHEET], 7, 66, 1.35], [7, MIDDLE, 0, 90, 1], [7.2, MIDDLE, 0, 90, 1], [7.64, [BENCH, 0, SHEET], 0, 90, 5.4], [8, [BENCH, 0, SHEET], 0, 90, 4], [9, [BENCH, 0, SHEET], 0, 90, 3.5],
];
const EYES = { wide: eyes(WIDE.middle), tall: eyes(TALL.middle) };
/** Between two places the scale runs evenly in powers, and the point looked at slides so that the target never swings away. */
function eyeAt(n, EYE) {
  let i = 1; while (i < EYE.length - 1 && EYE[i][0] < n) i++; const A = EYE[i - 1], B = EYE[i], u = smooth(part(n, A[0], B[0])), K = A[4] * (B[4] / A[4]) ** u, v = Math.abs(B[4] / A[4] - 1) < 0.02 ? u : (1 / K - 1 / A[4]) / (1 / B[4] - 1 / A[4]);
  return { focus: A[1].map((a, j) => lerp(a, B[1][j], v)), yaw: lerp(A[2], B[2], u), pitch: lerp(A[3], B[3], u), K };
}
const box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const slab = ([top, low], z, k = 1) => [[-18 * k, top], [18 * k, top], [18 * k, low], [-18 * k, low]].map(([x, y]) => [x, y, z]), ring = (r, z) => range(44, (i) => [...polar(r, (i / 44) * TAU), z]);

export default {
  flow: true, live: true, still: 2, cover: 0, thumb: 0, strip: [1, 3, 5, 8],
  ask: "A photograph is light piling up on a surface. How long you let it pile up changes the picture.",
  opening: { n: 0 },
  title: { set: { n: 0 }, frame: box(146, 100, 0, -6), tall: box(114, 150, -9, -14), at: "bl" },
  stops: [
    { stop: "Letting light in", go: 0, say: "Behind the lens hangs a shutter. A silver curtain drops to let light through, and a red one drops after it to end the exposure.", set: { n: 1 }, frame: box(150, 176, 0, 2), tall: box(140, 186, 0, 2), at: "l" },
    { say: "The light lands on a sensor the size of a large postage stamp. The longer it falls, the brighter the picture grows. The lens has turned it upside down.", set: { n: 2 }, frame: box(150, 128, 0, -12), tall: box(134, 150, 0, -14), at: "r" },
    { stop: "Recording", go: 1, say: "Close up, the sensor is a grid of tiny wells. Light knocks electrons loose, and they collect at the bottom. A well under the lamp fills first.", set: { n: 3 }, frame: box(150, 118, 0, -8), tall: box(134, 150, 0, -8), at: "l" },
    { say: "The red curtain falls and the light stops. The camera counts what each well has caught, row by row, and the picture becomes a list of numbers.", set: { n: 4 }, frame: box(118, 100), tall: box(62, 74), at: "l" },
    { stop: "Developing", go: 2, say: "Film catches the same light but shows nothing yet. A bath of developer turns the crystals that light touched into dark silver.", set: { n: 5 }, frame: box(190, 86, 0, 2), tall: box(126, 130, 0, 14), at: "tr" },
    { say: "Bright things have come out dark, so the strip is called a negative. Shine light through it onto paper and they turn bright again.", set: { n: 6 }, frame: box(150, 150, 0, -2), tall: box(118, 150), at: "tl" },
    { stop: "Choosing the view", go: 3, say: "All six were taken from one spot. Only the lens was changed. A longer lens takes in a smaller piece of the scene.", set: { n: 7 }, frame: box(136, 98), tall: box(100, 137), at: "r" },
    { stop: "Composition", go: 4, say: "Then you choose the edges. Move the frame until the lighthouse stands on a third, and let the jetty lead the eye to it.", set: { n: 8 }, frame: box(168, 116), tall: box(150, 170), at: "l", tallRoom: [0, 0.1, 1, 0.76] },
    { say: "One sixtieth of a second of light, now kept on paper.", size: "l", set: { n: 9 }, frame: box(150, 178, 0, 33), tall: box(148, 186, 0, 38), at: "l", room: [0.47, 0.08, 0.965, 1], tallRoom: [0.03, 0.11, 0.97, 0.87] },
  ],
  draw(g, s, { look, t, tall }) {
    const n = s.n, E = eyeAt(n, tall ? EYES.tall : EYES.wide), sheet = sheetFor(tall), S = shot(look), zero = space(g, { yaw: E.yaw, pitch: E.pitch, scale: E.K }), o = zero.p(E.focus), w = space(g, { yaw: E.yaw, pitch: E.pitch, scale: E.K, at: [-o[0], -o[1]] });
    if (n < 2.4) taking(g, w, look, S, n, t);
    if (n > 0.36 && n < 3 && E.K < 33) landing(g, w, look, S, n);
    if (n > 2.2 && n < 4.5) counting(g, w, look, S, n, t, E.K);
    if (n > 4.02 && n < 6.9) developing(g, w, look, S, n, t);
    if (n > 5.2 && n < 7.64) printing(g, w, look, S, n, sheet);
    const split = n > 2.2 && n < 3 && E.K >= 33, eye = { yaw: E.yaw, pitch: E.pitch, scale: E.K, at: [-o[0], -o[1]] };
    if (split) apart(g, look, S, n, eye, ["back"]);
    w.done();
    if (split) apart(g, look, S, n, eye, ["left", "right", "front"]);
    if (n < 4.6) shade4(g, w, look, n);
    if (n > 7.03) composing(g, w, look, S, n);
    if (n > 8.35) beside(g, w, look, S, n);
  },
};

/** The camera tips onto its back and comes apart along the line of light. */
function taking(g, w, look, S, n, t) {
  const tip = go(n, 0.04, 0.5), open = go(n, 0.34, 0.95), first = lerp(0, 1, go(n, 0.62, 1.42)), at = curtainAt(12), f1 = lerp(at, 1, first), hole = gap(f1, 0), gate = open * BODY, L = go(n, 0.3, 0.8), lit = L * go(n, 0.6, 0.95), away = 1 - go(n, 1.75, 2.25);
  camera(w, look, { at: [0, 0, lerp(0, BODY, open)], turn: [["x", 90 * (1 - tip)]], see: S, layer: 100, speed: 60, press: go(n, 0.45, 0.6) });
  if (open > 0.01) shutter(w, look, { at: [0, 0, lerp(-12, 0, open)], first: f1, layer: 0 });
  if (lit > 0.01 && away > 0) {
    shaft(w, look, ring(30, BODY + 260), ring(21, BODY + CAMERA.front), { strength: 0.5 * lit * away, from: true, layer: 120, t, motes: 0 });
    shaft(w, look, ring(17, BODY - 30), slab([12, -12], 3), { strength: 0.5 * lit * open * away, layer: 50, t });
    if (hole[0] - hole[1] > 0.2) shaft(w, look, slab(hole, -3), slab(hole, SENSOR + 1), { strength: 0.6 * lit * open * away * lerp(0.75, 1, 1 - go(n, 1.2, 1.9)), soft: true, layer: -40, t });
  }
}
/** The sensor, and the picture growing brighter on it. */
function landing(g, w, look, S, n, bare) {
  const stops = lerp(-4.2, 0, go(n, 0.8, 2.2)), low = gap(lerp(curtainAt(12), 1, go(n, 0.62, 1.42)), 0)[1];
  sensor(w, look, { at: [0, 0, lerp(-30, SENSOR - FACE, go(n, 0.34, 0.95))], layer: -78, sheen: 1 - go(n, 1.4, 2.2), picture: bare ? undefined : (h) => { if (low < 11.9) h.with({ clip: [[-18, -12], [18, -12], [18, -low], [-18, -low]] }, () => photo(h, look, S, [-18, -12, 36, 24], { flip: true, tone: tones(look, { stops }) })); } });
}
/** The part of the sensor on the screen, in mm, so that no cell is painted out of sight. off: how far this piece has moved on the page. */
function onScreen(g, w, off = [0, 0]) {
  const p0 = w.p([0, 0, SENSOR]), ex = w.p([1, 0, SENSOR]).map((a, i) => a - p0[i]), ey = w.p([0, 1, SENSOR]).map((a, i) => a - p0[i]), det = ex[0] * ey[1] - ex[1] * ey[0], v = g.env.view, corners = [[v[0], v[1]], [v[2], v[1]], [v[2], v[3]], [v[0], v[3]]].map(([a, b]) => [a - off[0] - p0[0], b - off[1] - p0[1]]).map(([a, b]) => [(a * ey[1] - b * ey[0]) / det, (b * ex[0] - a * ex[1]) / det]), xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
  return [Math.max(-18, Math.min(...xs)), Math.max(-12, Math.min(...ys)), Math.min(18, Math.max(...xs)), Math.min(12, Math.max(...ys))];
}
/** Around the block we cut, the sensor comes apart in four pieces, and each slides off the page its own way. */
const PIECES = { back: [-60, Y0 + ROWS * CELL, 60, 60, 0, 1, 2.59], left: [-60, Y0, X0, Y0 + ROWS * CELL, -1, 0, 2.553, 0.1], right: [X0 + COLS * CELL, Y0, 60, Y0 + ROWS * CELL, 1, 0, 2.565], front: [-60, -60, 60, Y0, 0, -1, 2.555, 0.12] };
function apart(g, look, S, n, eye, names) {
  for (const name of names) {
    const [x0, y0, x1, y1, ux, uy, from, long = 0.15] = PIECES[name], u = part(n, from, from + long), far = 9 * u * u; if (u >= 1) continue;
    const w = space(g, eye), q = (x, y) => w.p([x, y, SENSOR]), z = q(0, 0), m = q(ux * far, uy * far), off = [m[0] - z[0], m[1] - z[1]], edge = [q(x0, y0), q(x1, y0), q(x1, y1), q(x0, y1)], seen = onScreen(g, w, off), cut = [Math.max(seen[0], x0) + 1e-4, Math.max(seen[1], y0) + 1e-4, Math.min(seen[2], x1) - 1e-4, Math.min(seen[3], y1) - 1e-4];
    g.with({ at: off }, () => { g.with({ clip: edge }, () => { landing(g, w, look, S, n, true); if (cut[2] > cut[0] && cut[3] > cut[1]) w.decal([0, 0, SENSOR], [1, 0, 0], [0, -1, 0], () => mosaic(g, look, S, CELL, cut, { flip: true }), { layer: 5 }); w.done(); }); g.poly(edge, { stroke: look.edge, width: 1.6, alpha: clamp(u * 12) }); });
  }
}
/** The picture breaks into cells, the cells fill, and row by row each one becomes a number. */
function counting(g, w, look, S, n, t, K) {
  const max = toneAt(S, ...LAMP), tone = (i, j) => clamp(toneAt(S, (i + 0.5) * CELL, (j + 0.5) * CELL) / max), bw = tones(look, { gray: 1 });
  const cells = (region, a, layer) => a > 0.004 && w.decal([0, 0, SENSOR], [1, 0, 0], [0, -1, 0], () => mosaic(g, look, S, CELL, region, { flip: true, alpha: a }), { layer });
  const seen = onScreen(g, w), F = [X0 + (COLS * CELL) / 2, Y0 + 0.62], out = n > 4 ? 1 - part(K, 40, 21) : 1;
  if (n < 3 && K > 26 && K < 33) cells(seen, part(K, 26, 32), -77);
  if (K >= 33 && n < 3) cells([X0 + 1e-4, Y0 + 1e-4, X0 + COLS * CELL - 1e-4, Y0 + ROWS * CELL - 1e-4], 1 - part(K, 33, 44), -73);
  if (K >= 33 && n < 3.98) {
    const e = part(n, 2.55, 3.25), up = clamp(part(K, 35, 52));
    wells(w, look, { at: [X0, Y0, SENSOR], cell: CELL, cols: COLS, rows: ROWS, lens: up, layer: -76, level: (c) => tone(C0 + c, R0) * e, top: (c, r) => colorAt(S, (C0 + c + 0.5) * CELL, (R0 + r + 0.5) * CELL) });
    const on = part(K, 44, 57) * (1 - go(n, 3.3, 3.46)), z0 = SENSOR + 1.5, z1 = SENSOR + 0.07; if (on > 0) { rain(w, look, { box: [X0, Y0, X0 + COLS * CELL, Y0 + ROWS * CELL], z0, z1, n: 34, t, rate: 0.55, strength: on, layer: -70 }); rain(w, look, { box: [X0 + 3 * CELL, Y0, X0 + 10 * CELL, Y0 + 4 * CELL], z0, z1, n: 40, t: t + 7, rate: 0.75, strength: on, layer: -69 }); }
  }
  if (n < 3.44 || out <= 0) return;
  // the numbers: on a wide screen they start where the block started, on a phone they stop above the words
  const at = (v) => Math.floor(v / CELL), i0 = Math.max(at(seen[0]), g.env.tall ? -1e3 : C0), i1 = at(seen[2]) + 1, j0 = Math.max(at(seen[1]), g.env.tall ? at(F[1] - 40 / 56) : -1e3), j1 = at(seen[3]) + 1, row = lerp(seen[3] / CELL + 1.2, g.env.tall ? j0 : seen[1] / CELL - 0.4, go(n, 3.44, 3.97)), from = Math.floor(row); if (from > j1) return;
  w.decal([0, 0, SENSOR], [1, 0, 0], [0, -1, 0], () => {
    const [L, T, X, B] = [i0 * CELL, -j1 * CELL, i1 * CELL, -row * CELL], a = 1 - go(n, 4.02, 4.1);
    g.with({ clip: [[L, T - CELL], [X, T - CELL], [X, B], [L, B]] }, () => {
      mosaic(g, look, S, CELL, [L + 1e-4, Math.max(j0, from) * CELL + 1e-4, X, j1 * CELL], { flip: true, alpha: out, tone: bw }); if (a < 0.01) return;
      for (let j = Math.max(j0, from); j < j1; j++) for (let i = i0; i < i1; i++) { const v = tone(i, j), l = lab(colorAt(S, (i + 0.5) * CELL, (j + 0.5) * CELL))[0]; g.type(String(Math.round(v * FULL)), [(i + 0.5) * CELL, -(j + 0.5) * CELL], CELL * 0.31, { fill: l > 0.55 ? look.edge : look.paper, alpha: a, weight: 500 }); }
      g.line([...range(i1 - i0 + 1, (i) => [[(i0 + i) * CELL, -j0 * CELL], [(i0 + i) * CELL, T]]), ...range(j1 - j0 + 1, (j) => [[L, -(j0 + j) * CELL], [X, -(j0 + j) * CELL]])], { stroke: look.edge, width: 1, alpha: 0.5 * a });
    });
    const red = clamp((row - j0) * 1.5); if (red > 0) g.rect(L, B - CELL * 0.05, X - L, CELL * 0.1, { fill: look.leather, stroke: look.edge, width: 1, alpha: red }); // the row being counted
  }, { layer: -74 });
}
/** As we draw back from the numbers, the ground behind the words stays dark until they have gone. */
function shade4(g, w, look, n) {
  const a = go(n, 4.02, 4.11) * (1 - go(n, 4.36, 4.52)), v = g.env.view, W = v[2] - v[0], H = v[3] - v[1]; if (n < 4.02 || a <= 0) return;
  const c = look.ground, stops = [[0, c], [0.8, c], [1, `${alpha(c, 0)}`]]; if (g.env.tall) g.rect(v[0] - 9, v[3] - H * 0.42, W + 18, H * 0.42 + 9, { fill: g.linear([0, v[3]], [0, v[3] - H * 0.42], stops), alpha: a }); else g.rect(v[0] - 9, v[1] - 9, W * 0.4 + 9, H + 18, { fill: g.linear([v[0], 0], [v[0] + W * 0.4, 0], stops), alpha: a });
}
/** The film runs through the bath, turns over once and comes to rest above the paper. */
const shotOf = (look, i, fine) => { const [f, pan, rise] = LENSES[((i % 6) + 6) % 6]; return shot(look, { f, pan, rise, fine }); };
const axle = (p, a, b, r) => { const u = unitOf(p, a), v = unitOf(p, b), m = [u[0] + v[0], u[1] + v[1]], l = Math.hypot(...m), half = Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1)) / 2; return add(p, [m[0] / l, m[1] / l], r / Math.sin(half)); };
const unitOf = (p, q) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; };
const Q = [[LEFT, SENSOR], [IN, SENSOR], [IN + 34, SENSOR - DEEP], [OUT - 34, SENSOR - DEEP], [OUT, SENSOR], [RIGHT, SENSOR]], AXLES = [1, 2, 3, 4].map((i) => axle(Q[i], Q[i - 1], Q[i + 1], 9));
function developing(g, w, look, S, n, t) {
  const pull = go(n, 6.24, 6.84) * 400, here = run(n) + pull, tail = n > 6.24 ? here - OURS * 38 - 95 : 0, show = go(n, 4.06, 4.22), bw = tones(look, { gray: 1 }), bath = n > 4.5 && n < 5.95, gone = 1 - go(n, 4.3, 4.56);
  const frames = range(27, (k) => k - 10).map((i) => { const at = here + (i - OURS) * 38, ours = i === OURS, dev = clamp((at - DIP[0]) / (DIP[1] - DIP[0])); return { s: at, shot: ours ? S : shotOf(look, i, false), dev, label: LENSES[((i % 6) + 6) % 6][0] + " mm", ...(gone > 0 ? { draw: (h) => photo(h, look, ours ? S : shotOf(look, i, false), [-18, -12, 36, 24], { flip: true, tone: bw, alpha: gone }) } : {}) }; }).filter((f) => f.s > Math.max(20, tail + 18.9) && f.s < PATH.length - 20);
  const T = { at: [(IN + OUT) / 2, 0, SENSOR - 9], size: [OUT - IN + 46, 62, 47] };
  if (bath) { tank(w, look, { ...T, part: "back", layer: -9 }); for (const i of [0, 3]) roller(w, look, { at: AXLES[i], r: 8.4, layer: -8 }); }
  if (tail) strip(w, look, PATH, { s0: tail, s1: PATH.length, frames, layer: -7, edge: 1 }); else strip(w, look, PATH, { s0: 0, s1: DIP[0], frames, layer: -7, alpha: show }); if (bath) strip(w, look, PATH, { s0: DIP[0], s1: DIP[1], frames, layer: -7, edge: 0.55, alpha: show }); if (n > 4.6 && !tail) strip(w, look, PATH, { s0: DIP[1], s1: PATH.length, frames, layer: -7, edge: 1, alpha: show });
  if (bath) { for (const i of [1, 2]) roller(w, look, { at: AXLES[i], r: 8.4, layer: -6 }); tank(w, look, { ...T, part: "front", layer: -5 }); }
  const lit = go(n, 5.62, 5.92) * (1 - go(n, 6.3, 6.55)); if (lit > 0) { const R = (z, k = 1) => slab([12 * k, -12 * k], z, k).map(([x, y, q]) => [x + BENCH, y, q]); shaft(w, look, R(SENSOR + 120, 1.02), R(SENSOR + 0.5), { strength: 0.42 * lit, from: true, layer: -4, t }); shaft(w, look, R(SENSOR - 1), R(SHEET + 0.5), { strength: 0.3 * lit, layer: -20, t, soft: true }); }
}
/** The paper under the film: six small pictures, then a ring of red pencil around ours. */
function printing(g, w, look, S, n, { rows: ROWS2, ox: OX, oy: OY, middle: [mx, my, mz] }) {
  const come = 1 - (1 - part(n, 5.2, 5.88)) ** 3;
  const row = (list) => list.map((i) => ({ shot: i === OURS ? S : shotOf(look, i, true), dev: i === OURS ? go(n, 5.8, 6.35) : go(n, 6.2, 6.7) })), rows = ROWS2.map(row), names = go(n, 6.7, 6.95) * (1 - go(n, 7.05, 7.17));
  w.decal([mx + 30 * (1 - come), my - 340 * (1 - come), mz], [1, 0, 0], [0, -1, 0], () => {
    contact(g, look, rows, { alpha: 1 - go(n, 7.46, 7.62) });
    if (names > 0) ROWS2.forEach((list, r) => list.forEach((i, c) => { const [x, y] = contactAt(ROWS2, r, c), size = Math.max(2.2, 13 * g.px); g.type(LENSES[i][0] + " mm", [x - 17.6, y + 15.2], size, { anchor: "left", font: "Libre Franklin, Arial, sans-serif", fill: i === OURS ? look.light : look.paper, alpha: names, weight: 600 }); }));
    pencil(g, look, pencilBox([OX - 18, OY - 12, 36, 28.4], 0.9), { upto: part(n, 6.74, 6.98), alpha: 1 - go(n, 7.42, 7.56), thick: 1 });
  }, { layer: -140 });
}
/** Into our picture: color returns inside the pencil ring, we go in until the scene fills the page, the edges move, and what is left becomes the print. */
function composing(g, w, look, S, n) {
  const [cx, cy] = w.p([BENCH, 0, SHEET]), K = Math.hypot(...[0, 1].map((i) => w.p([BENCH + 1, 0, SHEET])[i] - [cx, cy][i])), near = go(n, 7.04, 7.24), wide = go(n, 7.46, 7.62), a = go(n, 7.46, 7.66), back = go(n, 7.7, 7.98), [x, y] = [lerp(lerp(-18, -11.6, a), -18, back), lerp(lerp(-12, -13.6, a), -12, back)];
  const v = g.env.view, B = [cx + x * K, cy + y * K, 36 * K, 24 * K], ring4 = ([p, q, W, H]) => [[p, q], [p + W, q], [p + W, q + H], [p, q + H]], dim = lerp(g.env.tall ? 0.74 : 0.82, 1, go(n, 8.05, 8.6)), paper = go(n, 8.3, 8.85) * 2.1 * K;
  const scene = () => g.with({ at: [cx, cy], scale: K }, () => photo(g, look, S, [-18, -12, 36, 24], { bleed: true, alpha: near }));
  if (wide > 0 && dim < 1) g.with({ alpha: wide }, scene); if (wide < 1 || dim >= 1) g.with({ clip: ring4(B) }, scene);
  if (wide > 0 && dim < 1) g.poly([ring4([v[0] - 40, v[1] - 40, v[2] - v[0] + 80, v[3] - v[1] + 80]), ring4(B)], { fill: look.ground, rule: "evenodd", alpha: dim * wide });
  if (wide > 0 && dim < 1) for (const k of [-1, 1]) { const far = cx + k * 78 * K, near2 = cx + k * 34 * K, out = k < 0 ? v[0] - 40 : v[2] + 40; if (k * (out - near2) > 0) g.rect(Math.min(out, near2), v[1] - 40, Math.abs(out - near2), v[3] - v[1] + 80, { fill: g.linear([near2, 0], [far, 0], [[0, alpha(look.ground, 0)], [1, look.ground]]), alpha: wide }); } // the wide scene fades out at its sides
  const line = go(n, 7.5, 7.66) * (1 - go(n, 8.2, 8.5)); frame(g, look, B, { alpha: line, thirds: go(n, 7.72, 7.94) });
  if (paper > 0.01) { const O = [B[0] - paper, B[1] - paper, B[2] + 2 * paper, B[3] + 2 * paper], q = ring4(O); g.poly([q, ring4(B)], { fill: g.linear(q[0], q[2], [[0, shade(look.paper, 0.25)], [0.6, look.paper], [1, shade(look.paper, -0.12)]]), rule: "evenodd", stroke: look.edge, width: 1 }); }
}
/** The camera lies down beside its print, both at their true size: a print 15 cm wide and a body just under 14. */
function beside(g, w, look, S, n) {
  const [cx, cy] = w.p([BENCH, 0, SHEET]), u = 1 - (1 - part(n, 8.36, 8.94)) ** 3, c = [cx + lerp(26, 4, u), cy + lerp(330, 92, u)], w2 = space(g, { yaw: 0, pitch: 83, at: c });
  g.shadow([c[0] + 5, c[1] + 6], 84, 50, 0.85); camera(w2, look, { turn: [["z", lerp(-16, -6, u)]], see: S, speed: 60 }); w2.done();
}
