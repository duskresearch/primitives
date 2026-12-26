// One gap between two metal jaws, and light falling through it. The waves below the gap are a real sum: every point across the gap
// sends out a ring (Huygens, with the Rayleigh-Sommerfeld weights), and the drawing shows where the total has its crests.
// The waves are drawn far too long and the words say so. World units: the gap is at 0,0, light travels down the page, one wave is L long.
import { P, TAU, add, clamp, dist, lerp, mod, perp, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { slab } from "./parts.mjs";

const L = 26, K = TAU / L, SPEED = 20, THICK = 46, LANES = 6, FIRST = (Math.asin(1 / 3) * 180) / Math.PI, { cos, sin, sqrt, abs, max, min, atan2, hypot, PI } = Math; // FIRST: the angle where a gap three waves wide sends nothing
const RED = wavelength(645), cardAt = (tall) => (tall ? 500 : 430);

/** Light arriving at x, y from a strip of the gap one unit wide. Added up from far left to x, once, so that any gap is one subtraction. */
const tables = new Map(), GRIDS = [[1.3, 240, 300], [2.6, 480, 600], [5.2, 1080, 1200]]; // how fine, how far to each side, how far down
function table(cell, X, Y) {
  const key = [cell, X, Y].join(); if (tables.has(key)) return tables.get(key);
  const d = cell / 2, half = X + 190, nx = Math.ceil((2 * half) / d) + 2, ny = Math.ceil(Y / cell) + 1, re = new Float32Array(nx * ny), im = new Float32Array(nx * ny);
  for (let j = 1; j < ny; j++) { const y = j * cell; let a = 0, b = 0; for (let i = 0; i < nx; i++) { const x = i * d - half, r = sqrt(x * x + y * y), w = (y / r / sqrt(L * r)) * d, f = K * r - Math.PI / 4; a += w * cos(f); b += w * sin(f); re[j * nx + i] = a; im[j * nx + i] = b; } }
  const T = { cell, X, Y, d, half, nx, ny, re, im }; tables.set(key, T); return T;
}
/** The wave at x and row j below a gap of width w: [size along, size across], as one turning arrow. */
function at(T, w, x, j, out) {
  const u = (x + w / 2 + T.half) / T.d - 0.5, v = (x - w / 2 + T.half) / T.d - 0.5, a = u | 0, b = v | 0, p = u - a, q = v - b, o = j * T.nx, y = j * T.cell, near = 1 - smooth(y / (L * 0.5)), inside = abs(x) < w / 2 ? near : 0;
  const get = (m) => m[o + a] * (1 - p) + m[o + a + 1] * p - m[o + b] * (1 - q) - m[o + b + 1] * q;
  out[0] = get(T.re) * (1 - near) + inside * cos(K * y); out[1] = get(T.im) * (1 - near) + inside * sin(K * y);
}
/** How much light lands at x on the card. */
const lands = (w, x, Y) => { const n = Math.ceil(w / 4) + 1; let a = 0, b = 0; for (let i = 0; i < n; i++) { const r = Math.hypot(x - w * ((i + 0.5) / n - 0.5), Y), k = (Y / r / sqrt(L * r)) * (w / n); a += k * cos(K * r); b += k * sin(K * r); } return a * a + b * b; };
/** How wide a patch on the card holds three quarters of the light. */
const patch = (w, Y) => { const v = range(400, (i) => lands(w, i * 3 + 1.5, Y)), all = v.reduce((a, b) => a + b); let got = 0, i = 0; while (got < 0.75 * all) got += v[i++]; return 6 * i; }, tenth = (v) => Math.round(v * 10) / 10;
const step = (s, j) => ((j + 0.5) / LANES - 0.5) * s.w; // where lane j leaves the gap
const inStep = (s) => { const f = (K * s.w * sin(rad(s.aim))) / LANES; return abs(f) < 1e-4 ? 1 : abs(sin((f * LANES) / 2) / (LANES * sin(f / 2))); };

export default {
  ask: "Why does light spread out when you squeeze it?",
  live: true, still: 0.8,
  opening: { w: 30, field: 1, rings: 0, lanes: 0, aim: 0, far: 150, card: 1 },
  frame: [-720, -185, 1088, 690], tall: [-203, -110, 406, 678],
  title: { at: "l", set: { card: 0 }, room: [0, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.8], frame: [-690, -140, 1020, 640], tall: [-215, -130, 430, 760] },
  beats: [
    { say: "Waves of light fall on a gap between two metal jaws, and a straight beam goes through. Each line is the crest of a wave, drawn far too big.", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.775], set: { w: 230 } },
    { say: "Close the jaws and the beam gets thinner, as you would expect.", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.775], set: { w: 140 } },
    { say: "Squeeze the gap to about one wave, and the light spreads out.", size: "l", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.775], set: { w: 30 } },
    { say: "This spreading is called diffraction. Go closer. Every point of a crest sends out a ring of its own. Side by side, the rings join up into a new straight crest.", at: "r", room: [0, 0, 1, 1], set: { w: 78, rings: 1, card: 0, field: 0.85 }, frame: [-106, -72, 330, 206], tall: [-88, -84, 176, 330] },
    { say: "Look straight ahead. Red bars are crests and green bars are dips. Light from every part of the gap arrives in step, so it adds up to bright light.", at: "r", room: [0, 0, 1, 1], set: { w: 78, lanes: 1, card: 0, field: 0.2 }, frame: [-128, -72, 410, 256], tall: [-88, -84, 176, 330] },
    { say: "Now look off to the side. Light from the far edge has a longer way to go, so the crests arrive like stairs. For every crest there is a dip, and they cancel. The side stays dark.", at: "l", room: [0, 0, 1, 1], set: { w: 78, lanes: 1, aim: FIRST, card: 0, field: 0.2 }, frame: [-236, -72, 410, 256], tall: [-106, -84, 200, 330] },
    { say: "A narrow gap has no room for stairs. Even far to the side, the crests arrive almost together, so they still add up.", at: "l", room: [0, 0, 1, 1], set: { w: 12, lanes: 1, aim: 48, far: 92, card: 0, field: 0.4 }, frame: [-112, -34, 212, 132], tall: [-38, -40, 132, 230] },
    { say: "Each point of a wave shines in all directions. In a wide beam, its neighbors cancel whatever goes sideways. A narrow gap shuts those neighbors out, and nothing is left to cancel it.", at: "l", room: [0, 0, 1, 1], set: { w: 20 }, frame: [-720, -185, 1088, 690], tall: [-203, -110, 406, 678], tallRoom: [0, 0.06, 1, 0.775] },
  ],
  play: { say: "Open and close the jaws. One gap makes the smallest patch of light. Find it.", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.775], set: { w: 60 } },
  handles: [{ key: "w", min: 14, max: 230, label: "Width of the gap", value: (s, env) => `The gap is ${tenth(s.w / L)} waves wide, and most of the light lands in a patch ${tenth(patch(s.w, cardAt(env.tall)) / L)} waves wide`, from: 9, at: (s) => [s.w / 2, 0], drag: (p) => p[0] * 2 }],
  thumb: 3, strip: [1, 3, 6, 8],
  draw(g, s, { look, t, view, tall, hands }) {
    const Y = cardAt(tall);
    waves(g, s, look, t, view, s.card > 0.99 ? Y : Infinity);
    if (s.card > 0) bench(g, s, look, view, Y);
    if (s.rings > 0) rings(g, s, look, t);
    if (s.lanes > 0) lanes(g, s, look, t);
    jaws(g, s, look, view); falling(g, s, look, t, view);
    if (hands) { const q = Math.round((s.w / L) * 10) / 10; g.label(`${q} ${q === 1 ? "wave" : "waves"}\nwide`, [s.w / 2 + 17 * g.px, 31 * g.px], { size: 13.5, anchor: "start" }); }
  },
  notes: {
    answer: "Every point on a wave of light sends out a small ring. In a wide beam, the rings cancel each other off to the sides, and the light goes straight on. A narrow gap lets only a few rings through. Too little is left to cancel their sides, so the light spreads. This is called diffraction.",
    meet: [["Voices around a corner", "The waves of a voice can be a meter long, about as wide as a doorway. They spread out behind it, so you can hear someone you cannot see."], ["Telescopes", "Light spreads a little even after a wide opening, and that blurs fine detail. A wider mirror blurs less, which is one reason telescopes are built so big."], ["Spikes on street lamps", "In photos, bright lamps can grow spikes, because light spreads at the straight edges of the blades inside the lens. Six blades make six spikes, and seven blades make fourteen."]],
    number: ["100", "About how many waves of red light would fit side by side across one human hair."],
    wrong: ["Light always travels in straight lines.", "It spreads at every edge it passes. We rarely notice, because doors and windows are more than a million light waves wide, and then the spread is too small to see."],
    about: { name: "Diffraction", wiki: "https://en.wikipedia.org/wiki/Diffraction" }, see: ["optics/interference", "music/sound-wave", "optics/pinhole-camera"],
  },
};

/** Crests of the total. Each is followed across a grid as one line and drawn as a ribbon that swells where more light goes: a soft body,
 *  then a bright spine. The colors are solid and go from dim to bright, so pieces that overlap never add up to beads. */
function waves(g, s, look, t, view, low) {
  const [x0, x1, y1] = [view[0] - 16, view[2] + 16, min(view[3], low) + 16], T = table(...(GRIDS.find(([, X, Y]) => x0 > -X && x1 < X && y1 < Y) ?? GRIDS.at(-1))), { cell: c, X } = T, n = Math.round((2 * X) / c) + 1;
  const i0 = clamp(Math.floor((x0 + X) / c), 0, n - 2), i1 = clamp(Math.ceil((x1 + X) / c), 1, n - 1), j1 = clamp(Math.ceil(y1 / c), 1, T.ny - 1), m = i1 - i0 + 1, N = 48;
  const run = (TAU * t * SPEED) / L, co = cos(run), si = sin(run), gain = clamp(sqrt(110 / s.w), 1, 2.5), out = [0, 0], a = new Float32Array(m * (j1 + 1)), b = new Float32Array(a.length), marks = new Map(), bins = range(N, () => [[], []]);
  for (let j = 0, k = 0; j <= j1; j++) for (let i = 0; i < m; i++, k++) { at(T, s.w, (i + i0) * c - X, j, out); a[k] = out[0] * co + out[1] * si; b[k] = out[1] * co - out[0] * si; }
  // where a crest passes between two grid points, and how strong the wave is there
  const mark = (id, k, q, x, y, dx, dy) => {
    if (b[k] > 0 === b[q] > 0) return;
    const p = abs(atan2(b[k], a[k])), r = abs(atan2(b[q], a[q])); if (p + r > PI) return;
    const f = p / (p + r || 1), v = min(1, Math.tanh(1.3 * lerp(hypot(a[k], b[k]), hypot(a[q], b[q]), f) * gain * (1 + y / 900)) / 0.9) * (1 - s.rings * clamp((y - 190) / 90)); if (v > 0.03) marks.set(id, { p: [x + dx * f, y + dy * f], v, next: [] });
  };
  for (let j = 0, k = 0; j <= j1; j++) for (let i = 0; i < m; i++, k++) { const x = (i + i0) * c - X, y = j * c; if (i < m - 1) mark(2 * k, k, k + 1, x, y, c, 0); if (j < j1) mark(2 * k + 1, k, k + m, x, y, 0, c); }
  for (let j = 0; j < j1; j++) for (let i = 0; i < m - 1; i++) {
    const k = j * m + i, h = b[k] > 0; if (h === b[k + 1] > 0 && h === b[k + m] > 0 && h === b[k + m + 1] > 0) continue;
    const e = [2 * k, 2 * k + 3, 2 * (k + m), 2 * k + 1].map((id) => marks.get(id)).filter(Boolean); for (let r = 0; r + 1 < e.length; r += 2) { e[r].next.push(e[r + 1]); e[r + 1].next.push(e[r]); }
  }
  for (const first of marks.values()) if (first.next.length === 1 && !first.seen) {
    const found = [], line = []; for (let q = first; q; q = q.next.find((z) => !z.seen)) { q.seen = true; if (!found.length || dist(q.p, found.at(-1).p) > c * 0.5) found.push(q); }
    if (found.length < 3) continue;
    found.forEach((q, i) => { // extra points where the brightness changes fast, so the color never steps
      q.n = unit(perp(sub(found[min(i + 2, found.length - 1)].p, found[max(i - 2, 0)].p))); const o = found[i - 1], more = o ? Math.ceil(abs(q.v - o.v) * N) : 1;
      for (let z = 1; z < more; z++) line.push({ p: P(o.p, q.p, z / more), n: P(o.n, q.n, z / more), v: lerp(o.v, q.v, z / more) }); line.push(q);
    });
    const end = line.length - 1, bin = (i) => min(N - 1, (line[i].v * N) | 0);
    for (let i = 0, j; i < end; i = j) {
      for (j = i + 1; j < end && bin(j) === bin(i); ) j++;
      const ids = range(min(end, j + 1) - max(0, i - 1) + 1, (z) => z + max(0, i - 1)), edge = (w, k) => ids.map((q) => add(line[q].p, line[q].n, k * w * L * lerp(0.2, 1, line[q].v)));
      [0.25, 0.066].forEach((w, layer) => bins[bin(i)][layer].push([...edge(w, 1), ...edge(w, -1).reverse()]));
    }
  }
  [[RED, 0.5], [mix(RED, look.ink, 0.42), 1]].forEach(([color, k], layer) => bins.forEach((q, i) => g.poly(q[layer], { fill: mix(look.ground, color, k * ((i + 0.5) / N) * s.field) })));
}
/** The flat crests on their way down, in front of the jaws. */
function falling(g, s, look, t, view) {
  const h = s.w / 2, e = h + THICK, x0 = view[0] - 9, x1 = view[2] + 9, run = mod(t * SPEED, L), fine = clamp(s.field * 1.6 + s.lanes * 0.6);
  g.with({ clip: [[x0, view[1] - 9], [x1, view[1] - 9], [x1, -THICK], [e, -THICK], [h, 0], [-h, 0], [-e, -THICK], [x0, -THICK]] }, () => {
    for (let y = run - L; y > view[1] - L; y -= L) for (const [thick, a, c] of [[L * 0.5, 0.42, RED], [L * 0.13, 1, mix(RED, look.ink, 0.42)]]) g.line([[x0, y], [x1, y]], { stroke: c, thick, alpha: a * fine * clamp((y - view[1]) / 90 + 0.1), cap: "butt" });
  });
}
/** Two jaws cut open, seen from a little above. The light they stop lands on their top faces. */
function jaws(g, s, look, view) {
  const h = s.w / 2, W = max(abs(view[0]), abs(view[2])) + 120, hot = mix(look.iron, RED, 0.62);
  for (const k of [-1, 1]) {
    slab(g, look, [[k * W, -THICK], [k * (h + THICK), -THICK], [k * h, 0], [k * W, 0]], look.iron, { deep: 40, lean: 0, hatch: 9, paint: (i) => (i < 2 ? (i ? mix(look.iron, RED, 0.42) : hot) : undefined) });
    // the cut face: brighter where light lands on it, darker below, and warm beside the gap
    const face = [[k * W, -THICK], [k * (h + THICK), -THICK], [k * h, 0], [k * W, 0]];
    g.poly(face, { fill: g.linear([0, -THICK], [0, 0], [[0, alpha(look.glass, 0.2)], [0.35, alpha(look.edge, 0)], [1, alpha(look.edge, 0.6)]]) }).poly(face, { fill: g.linear([k * h, 0], [k * (h + 120), 0], [[0, alpha(RED, 0.42)], [0.4, alpha(RED, 0.16)], [1, alpha(RED, 0)]]) });
    g.line([[k * (h + THICK), -THICK], [k * h, 0]], { stroke: look.silver, width: 2.4 });
  }
}
/** The card far below, and what the light paints on it: the same sum, taken along the card. It slides in from the right and leaves the page dark behind it. */
function bench(g, s, look, view, Y) {
  const X = max(-view[0], view[2]) + 40, H = 58, n = 160, x = lerp(view[2] + 12, view[0] - 12, s.card), all = range(n + 1, (i) => lands(s.w, lerp(-X, X, i / n), Y)), top = max(...all), k = clamp(sqrt(top) * 1.6, 0.6, 1), card = mix(look.bone, look.ground, 0.66), hot = mix(RED, look.ink, 0.38);
  const along = (c, d) => g.linear([-X, 0], [X, 0], all.map((a, i) => [i / n, mix(c, d, clamp(a / top) ** 0.55 * k)])); // the eye sees brightness closer to the square root of the light
  g.rect(x, Y, X - x, max(H, view[3] - Y + 20), { fill: look.ground }).rect(x, Y, X - x, H, { fill: along(card, hot) }).rect(x, Y + H, X - x, 9, { fill: along(shade(card, -0.3), shade(hot, -0.42)) });
  g.line([[[X, Y], [x, Y], [x, Y + H + 9]], [[x, Y + H], [X, Y + H]]], { stroke: look.edge, width: 1.2 });
}

/** A ring from every point, each a little farther on. */
function rings(g, s, look, t) {
  const run = mod(t * SPEED + L / 8, L);
  for (let j = 0; j < LANES; j++) { const p = [step(s, j), 0]; for (let r = run; r < 100 * s.rings; r += L) g.arc(p, r, 0, Math.PI, { stroke: look.ink, width: 1.3, alpha: 0.75 * clamp(1.05 - r / 96) }); }
  for (let j = 0; j < LANES; j++) g.dot([step(s, j), 0], 3.4, look.ink, { alpha: clamp(s.rings * 4) });
}
/** The light from six parts of the gap to one far place, side by side. Bars are crests, hollow bars are dips. */
function lanes(g, s, look, t) {
  const a = rad(s.aim), d = [sin(a), cos(a)], n = [cos(a), -sin(a)], wide = (s.w / LANES) * cos(a), go = smooth(s.lanes), end = s.far * go, glow = inStep(s) ** 2 * smooth(s.lanes * 6 - 5), run = t * SPEED + (L / 8) * (1 - smooth(s.w / 60)); // a very narrow gap sends its rings out an eighth of a wave early
  const half = max((s.w / 2) * cos(a) * 1.35, s.far * 0.17), C = add([0, 0], d, s.far + (1 - go) * 1100), F = (x, y) => add(add(C, n, x), d, y), deep = s.far * 0.09, h = s.w / 2;
  g.with({}, () => {
    for (let j = 0; j < LANES; j++) {
      const x = step(s, j), o = [x, 0], long = max(0, end - x * sin(a)), box = (r0, r1, k = 0.5) => [add(add(o, d, r0), n, -wide * k), add(add(o, d, r0), n, wide * k), add(add(o, d, r1), n, wide * k), add(add(o, d, r1), n, -wide * k)];
      g.poly(box(0, long, 0.47), { fill: RED, alpha: 0.13 });
      // a soft body and a bright spine, as the waves are drawn everywhere else, and the dips in the green of the metal
      for (const [off, bars] of [[L / 2, [[4.6, mix(look.glass, look.ground, 0.66)], [1.7, mix(look.glass, look.ground, 0.3)]]], [0, [[5.6, mix(look.ground, RED, 0.6)], [2.2, mix(RED, look.ink, 0.42)]]]]) for (let r = mod(run + off, L) - L; r < long + L; r += L) for (const [d, fill] of bars) if (r + d > 0 && r - d < long) g.poly(box(max(0, r - d), min(long, r + d), 0.47), { fill });
    }
    const far = [-h, 0], foot = add(far, d, s.w * sin(a)), extra = (s.w * sin(a)) / L, name = clamp(1 - abs(extra - 1) * 9) > 0 ? ["one extra wave", 1 - abs(extra - 1) * 9] : ["a third of a wave", s.w < 20 ? 1 - abs(extra - 0.343) * 20 : 0];
    if (a > 0.02 && go > 0.5) { // the extra way from the far edge
      g.poly([far, [h, 0], foot], { fill: look.ink, alpha: 0.2 }).line([[h, 0], foot], { stroke: look.ink, width: 1.4, alpha: 0.9 });
      g.dim(far, foot, null, { off: 8 * g.px, stroke: look.ink, alpha: clamp(name[1]) }).label(name[0], add(P(far, foot, 0.5), n, -20 * g.px), { size: 13, anchor: "end", alpha: clamp(name[1]) });
    }
    const card = mix(look.bone, look.ground, 0.66), hot = mix(RED, look.ink, 0.38), face = mix(card, hot, glow);
    if (glow > 0.01) g.glow(C, half * 2, RED, 0.45 * glow);
    g.poly([F(-half, 0), F(half, 0), F(half, deep), F(-half, deep)], { fill: face, stroke: look.edge, width: 1.2 }); g.poly([F(-half, deep), F(half, deep), F(half, deep * 1.25), F(-half, deep * 1.25)], { fill: shade(face, -0.35), stroke: look.edge, width: 1.2 });
  });
}
