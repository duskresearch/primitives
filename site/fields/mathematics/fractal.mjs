import { clamp, lerp, phase, polar, range, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ball } from "./parts.mjs";

// A sheet of paper, 300 to a side. Its corners lie on a circle of radius RIM, and nothing folded out of it ever gets past that circle.
const RIM = 300 / Math.sqrt(3), A = [-150, RIM / 2], T = [0, -RIM], B = [150, RIM / 2], LIGHT = [-0.6, -0.8];
const ROWS = 5, GAP = 376;
// The lens looks at the one point that stays put when the side from T to B is made nine times bigger, so every nine times shows the same edge.
const F = [112.5, -RIM * 0.625], GLASS = 62, OUT = 85, MARK = TAU / 10, GRIP = 0.95;
const grip = (s) => polar(OUT + 11, GRIP - s.z * MARK, F);
const times = (z) => Math.round(9 ** z).toLocaleString("en-US");

/** The outline after k rounds. A round swings a flap out from under the middle third of every side. to() maps the sheet to the page. */
function fold({ k, to, view: [x0, y0, x1, y1], min }) {
  const edge = [], faces = [], creases = [], flaps = [], beads = [];
  const go = (ax, ay, bx, by, n, s, w) => {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), mx = (ax + bx) / 2, my = (ay + by) / 2, q = L * 0.58, f = clamp(clamp(k - n + 1) * 1.5 - s * 0.5);
    if ((n > 1 && f <= 0) || L < min || mx + q < x0 || mx - q > x1 || my + q < y0 || my - q > y1) { edge.push([ax, ay]); beads.push([ax, ay, 1]); return; }
    const p = [ax + dx / 3, ay + dy / 3], r = [bx - dx / 3, by - dy / 3], one = n === 1 ? 1 : f;
    if (f <= 0) { edge.push([ax, ay], p, r); beads.push([ax, ay, 1], [...p, 1], [...r, 1]); return; }
    const th = (1 - f * f * (3 - 2 * f)) * Math.PI / 2, h = 0.288675 * Math.cos(th) * clamp(L / min - 1), near = clamp((L / min - 3) / 5), t = [mx + dy * h, my - dx * h], tri = [p, t, r];
    if (f < 1) { flaps.push({ tri, th, near, lit: (dy * LIGHT[0] - dx * LIGHT[1]) / L }); edge.push([ax, ay], ...tri); beads.push([ax, ay, 1], [...p, one], [...t, f], [...r, one]); return; }
    if (L > min * 3) { const i = (Math.round((Math.atan2(-dx, dy) / TAU) * 6 - 0.5) + 12) % 6, key = n * 6 + i; (faces[key] ??= { list: [], lit: (dy * LIGHT[0] - dx * LIGHT[1]) / L, k: near }).list.push(tri); } // each round's folds come into sight together, as the camera nears
    if (L > min * 14) (creases[n] ??= { list: [], k: clamp((L / min - 14) / 30) }).list.push([p, r]);
    go(ax, ay, ...p, n + 1, s, w / 4); go(...p, ...t, n + 1, s + w / 4, w / 4); go(...t, ...r, n + 1, s + w / 2, w / 4); go(...r, bx, by, n + 1, s + w * 0.75, w / 4);
  };
  [[B, A], [A, T], [T, B]].forEach(([a, b], i) => go(...to(a), ...to(b), 1, i / 3, 1 / 3));
  return { edge, faces, creases, flaps, beads };
}
const tone = (look, lit) => shade(look.indigo, 0.04 + 0.25 * lit);

/** The sheet, its shadow, its folds, and the thread around it. gone: the share of the thread already pulled away. */
function flake(g, look, o) {
  const { drop = [7, 6], thick, gone = 0 } = o, { edge, faces, creases, flaps, beads } = fold(o);
  g.poly(edge.map((p) => [p[0] + drop[0], p[1] + drop[1]]), { fill: look.shadow, alpha: 0.38 });
  g.poly(edge, { fill: o.sheen ? g.linear(o.to([-120, -110]), o.to([110, 100]), [[0, shade(look.indigo, 0.12)], [1, shade(look.indigo, -0.12)]]) : look.indigo });
  for (const f of faces) if (f) g.poly(f.list, { fill: tone(look, f.lit), alpha: f.k });
  for (const { tri, th, lit, near } of flaps) g.poly(tri, { fill: mix(mix(look.indigo, tone(look, lit), near), shade(look.indigo, -0.5), Math.sin(th) * 0.8) });
  for (const c of creases) if (c) g.line(c.list, { stroke: shade(look.indigo, -0.5), width: 1.2, alpha: 0.8 * c.k }).line(c.list.map((l) => l.map((p) => [p[0] - g.px, p[1] - g.px])), { stroke: shade(look.indigo, 0.55), width: 0.9, alpha: 0.6 * c.k });
  let line = [...edge, edge[0]];
  if (gone > 0) {
    let left = gone * line.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0), i = 1;
    for (; i < line.length - 1; i++) { const d = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (d > left) break; left -= d; }
    const p = line[i - 1], q = line[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = Math.min(1, left / d);
    line = gone >= 1 ? [] : [[lerp(p[0], q[0], t), lerp(p[1], q[1], t)], ...line.slice(i)];
    g.line([...edge, edge[0]], { stroke: look.edge, width: 1 });
  }
  if (line.length > 1) { g.line(line, { stroke: shade(look.point, -0.6), thick: thick + 1.6 * g.px, join: "round" }).line(line, { stroke: look.point, thick, join: "round" }); if (thick > 5 * g.px) g.line(line.map((p) => [p[0] - thick * 0.14, p[1] - thick * 0.18]), { stroke: shade(look.point, 0.42), thick: thick * 0.24, alpha: 0.7 }); }
  const r = (o.bead ?? 0) * 3 ** (1 - Math.max(1, o.k));
  if (r > g.px) for (const [x, y, k] of beads) if (r * k > 0.6 * g.px) g.circle([x, y], r * k, { alpha: clamp((r / g.px - 1) / 1.5), fill: g.radial([x, y], r * 1.2, [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.4)]], [x - r * 0.35, y - r * 0.4]), stroke: look.edge, width: 1 });
}

const rise = (i) => -(ROWS - i) * GAP;
/** One sheet and its thread. Sheet i has been folded i times. The five others slide in from the left, each into its own row, and then the threads are pulled. */
function row(g, look, s, view, i) {
  const main = i === ROWS, k = main ? s.k : Math.min(i, s.k), up = main ? 0 : rise(i), over = main ? 0 : -1000 * (1 - phase(s.fan, 0.24 - 0.04 * i, 0.72 - 0.04 * i)), pull = phase(s.pull, 0.46 + i * 0.05, 0.75 + i * 0.05), px = g.px;
  flake(g, look, { k, to: (p) => [p[0] + over, p[1] + up], view, min: 1.5 * px, sheen: true, thick: Math.max(Math.min(4, 90 / 3 ** k), 1.1 * px), gone: pull, bead: main ? 4.8 : 0 });
  return { at: [B[0] + over + 900 * (4 / 3) ** k * pull, B[1] + up], from: [B[0] + over, B[1] + up], pull };
}
function end(g, look, { at, from, pull }) {
  const thick = Math.max(4, lerp(3.6, 9, pull) * g.px), d = [thick * 0.55, thick * 0.75];
  if (pull > 0) g.line([from, at].map((p) => [p[0] + d[0], p[1] + d[1]]), { stroke: look.shadow, thick, alpha: 0.32 }).cord([from, at], thick, look.point, { twist: thick * 0.95 });
  const r = Math.max(8, lerp(6.5, 12, pull) * g.px); g.ellipse([at[0] + r * 0.6, at[1] + r * 0.5], r, r, { fill: look.shadow, alpha: 0.34 }); ball(g, look, at, { r });
}

function hoop(g, look, x) {
  const c = [x, 0], r = RIM + 5, b = look.brass;
  g.circle([x + 6, 6], r, { stroke: look.shadow, thick: 9, alpha: 0.36 }).circle(c, r, { stroke: look.edge, thick: 9 + 2 * g.px }).circle(c, r, { stroke: g.linear([x - r, -r], [x + r, r], [[0, shade(b, 0.4)], [0.4, b], [1, shade(b, -0.34)]]), thick: 9 });
  g.poly([...range(61, (i) => polar(r + 2.6, Math.PI * (0.78 + i * 0.0165), c)), ...range(61, (i) => polar(r + 2.6 - 1.9 * Math.sin((i / 60) * Math.PI) ** 0.6, Math.PI * (1.77 - i * 0.0165), c))], { fill: shade(b, 0.8), alpha: 0.9 }).circle(c, r - 2.6, { stroke: shade(b, -0.42), thick: 1.6, alpha: 0.6 }).arc(c, r - 1.4, -0.2, 1.8, { stroke: shade(b, 0.5), thick: 0.9, alpha: 0.7 });
}

/** How far each flap stands out from the side it is folded from: four in a row, each a third of the one before. */
function reaches(g, look, t) {
  let a = T, b = B;
  for (let n = 0; n < 5; n++) {
    const d = [b[0] - a[0], b[1] - a[1]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tip = [m[0] + d[1] * 0.288675, m[1] - d[0] * 0.288675], p = [a[0] + d[0] / 3, a[1] + d[1] / 3], f = phase(t, n * 0.18, 0.3 + n * 0.18), w = 2.4 * 0.62 ** n, L = Math.hypot(...d), u = [(d[0] / L) * 5 * 0.55 ** n, (d[1] / L) * 5 * 0.55 ** n];
    if (f > 0) { const q = [lerp(m[0], tip[0], f), lerp(m[1], tip[1], f)], bar = [[m[0] - u[0], m[1] - u[1]], [m[0] + u[0], m[1] + u[1]]]; for (const [c, k] of [[look.edge, 1.6 * g.px], [look.plaster, 0]]) g.line([[m, q], bar], { stroke: c, thick: w + k, cap: "round" }); }
    a = p; b = tip;
  }
}

// Past 9 times, the edge around F repeats exactly at every further 9 times, so the lens never needs to count higher than 81.
function lens(g, look, s) {
  const e = 1 - (1 - phase(s.lens, 0, 0.62)) ** 1.4, c = [F[0] + (1 - e) * 300, F[1] - (1 - e) * 380], z = s.z * phase(s.lens, 0.6, 1), Z = 9 ** (z > 2 ? 1 + (z % 1) : z), b = look.brass, dark = shade(b, -0.72), round = range(96, (i) => polar(GLASS, (i / 96) * TAU, c));
  g.circle([c[0] + 11, c[1] + 10], OUT + 3, { fill: look.shadow, alpha: 0.36 });
  g.with({ clip: round }, () => {
    g.circle(c, GLASS + 1, { fill: shade(look.ground, 0.22) });
    flake(g, look, { k: 40, to: (p) => [c[0] + (p[0] - c[0]) * Z, c[1] + (p[1] - c[1]) * Z], view: [c[0] - GLASS, c[1] - GLASS, c[0] + GLASS, c[1] + GLASS], min: 1.7 * g.px, thick: 1.8 * g.px, drop: [2.6, 2.3] });
    g.circle(c, GLASS, { fill: g.radial(c, GLASS, [[0, alpha(look.plaster, 0)], [0.8, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.5)]]) });
    g.poly([...range(25, (i) => polar(GLASS * 0.92, 3.25 + i * 0.056, c)), ...range(25, (i) => polar(GLASS * 0.92 - 6.5 * Math.sin((i / 24) * Math.PI), 4.594 - i * 0.056, c))], { fill: look.plaster, alpha: 0.5 });
  });
  // the ring that turns: knurled outside, engraved on its face, with a knob to turn it by
  const turn = -z * MARK, k = polar(OUT + 11, GRIP + turn, c), wide = OUT - GLASS - 4, mid = GLASS + 4 + wide / 2;
  g.line([polar(OUT - 2, GRIP + turn, c), k], { stroke: look.edge, thick: 5 + 2 * g.px }).line([polar(OUT - 2, GRIP + turn, c), k], { stroke: shade(b, -0.1), thick: 5 });
  g.circle(k, 6, { fill: g.radial(k, 7, [[0, shade(b, 0.7)], [0.5, b], [1, shade(b, -0.45)]], [k[0] - 2.2, k[1] - 2.6]), stroke: look.edge, width: 1.2 });
  g.circle(c, OUT + 1, { stroke: look.edge, thick: 5 + 2 * g.px }).circle(c, OUT + 1, { stroke: shade(b, -0.22), thick: 5 }).line(range(150, (i) => [polar(OUT - 1.2, (i / 150) * TAU + turn, c), polar(OUT + 3.3, (i / 150) * TAU + turn, c)]), { stroke: shade(b, -0.6), thick: 0.7 });
  g.arc(c, OUT + 2.6, Math.PI * 0.85, Math.PI * 1.7, { stroke: shade(b, 0.7), thick: 1, alpha: 0.7 });
  g.circle(c, mid, { stroke: look.edge, thick: wide + 1.6 * g.px }).circle(c, mid, { stroke: g.linear([c[0] - OUT, c[1] - OUT], [c[0] + OUT, c[1] + OUT], [[0, shade(b, 0.46)], [0.35, shade(b, 0.12)], [0.55, shade(b, 0.26)], [1, shade(b, -0.22)]]), thick: wide });
  g.line(range(40, (i) => { const a = -Math.PI / 2 + (i / 4) * MARK + turn; return i % 4 ? [polar(OUT - 2, a, c), polar(OUT - 4, a, c)] : [polar(GLASS + 4.4, a, c), polar(GLASS + 7.4, a, c)]; }), { stroke: dark, thick: 0.6 });
  range(10, (i) => { const a = -Math.PI / 2 + i * MARK + turn; g.type(times(i), polar(mid + 0.6, a, c), 6, { rot: a + Math.PI / 2, fill: dark, weight: 600 }); });
  g.circle(c, GLASS + 2, { stroke: look.edge, thick: 4 + 1.6 * g.px }).circle(c, GLASS + 2, { stroke: shade(look.ink, 0.12), thick: 4 }).arc(c, GLASS + 1, 0.2, 1.7, { stroke: shade(b, 0.2), thick: 0.6, alpha: 0.7 });
  g.poly([[c[0], c[1] - GLASS - 5.4], [c[0] - 3, c[1] - GLASS - 0.4], [c[0] + 3, c[1] - GLASS - 0.4]], { fill: look.plaster });
}

const WHOLE = { frame: [-196, -196, 396, 396], tall: [-186, -205, 376, 420] };
export default {
  ask: "How can a small shape have an endless edge?",
  opening: { k: 6, fan: 0, pull: 0, ring: 0, reach: 0, lens: 0, z: 0 },
  title: { at: "bl", frame: [-166, -181, 330, 364], room: [0.37, 0, 1, 1], tall: [-162, -182, 326, 366], tallRoom: [0, 0.05, 1, 0.76] },
  frame: WHOLE.frame, tall: WHOLE.tall,
  beats: [
    { say: "A red thread runs around a paper triangle. From bead to bead, each side is three steps long.", at: "l", set: { k: 0 }, frame: [-190, -196, 380, 320], tall: [-164, -190, 332, 320] },
    { say: "Fold a smaller triangle out from the middle of each side. Where the thread took three steps it now takes four, so it is a third longer.", at: "bl", set: { k: 1 }, frame: [-176, 30, 352, 152], tall: [-160, -60, 320, 260] },
    { say: "Do the same on all twelve sides, then on the forty-eight that makes. The thread grows by a third each time.", at: "r", set: { k: 3 }, frame: [-186, -190, 376, 384], tall: [-160, -190, 326, 390] },
    { say: "Pull every thread straight. After five rounds the edge is more than four times as long as it was, and you could always fold once more.", at: "tr", set: { k: 5, fan: 1, pull: 1 }, frame: [-620, -2200, 3880, 2430], room: [0, 0, 1, 1], tall: [-210, -2090, 1640, 2310] },
    { say: "The edge never ends, and the paper never leaves this ring.", size: "l", at: "l", set: { ring: 1 }, ...WHOLE },
    { say: "Each new triangle sticks out only a third as far as the one it is folded from. However many you add, none of them gets past the ring.", at: "r", set: { ring: 1, reach: 1 }, frame: [46, -166, 150, 150], room: [0, 0, 0.68, 1], tall: [48, -172, 146, 172] },
    { say: "Lay a lens on the edge and turn it to 9. That tiny stretch looks like the whole arm it came from.", at: "l", set: { lens: 1, z: 1 }, frame: [-180, -212, 400, 396], tall: [-150, -218, 372, 400] },
    { say: "At 729 it looks the same again. Paper gives out long before this, but in mathematics every side can be folded once more. So there is always more edge to find.", at: "r", set: { lens: 1, z: 3 }, frame: [F[0] - 66, F[1] - 74, 164, 148], room: [0, 0, 0.63, 1], tall: [F[0] - 66, F[1] - 84, 132, 168] },
  ],
  play: { say: "Turn the brass ring and look for a smooth stretch. At the last mark, a triangle 10 centimeters wide would reach nearly all the way around the Earth.", at: "r", set: { lens: 1, z: 2 }, frame: [F[0] - 104, F[1] - 104, 208, 208], tall: [F[0] - 102, F[1] - 112, 204, 226] },
  handles: [{ key: "z", min: 0, max: 9, from: 8, label: "The lens, from 1 to 387,420,489 times closer", value: (s) => (s.z < 0.05 ? "The lens shows the edge at its real size" : `${times(s.z)} times closer, and the edge is as rough as before`), at: grip }],
  draw(g, s, env) {
    const look = env.look, [x0, y0, x1, y1] = env.view, view = [x0 - 20, y0 - 20, x1 + 20, y1 + 20], near = (up) => up + RIM + 40 > y0;
    if (s.fan > 0) range(ROWS, (i) => { if (near(rise(i))) end(g, look, row(g, look, s, view, i)); });
    const last = row(g, look, s, view, ROWS);
    if (s.ring > 0.001) hoop(g, look, 4200 * (1 - phase(s.ring, 0.1, 1)) ** 2);
    end(g, look, last);
    if (s.reach > 0) reaches(g, look, s.reach);
    if (s.lens > 0.001) lens(g, look, s);
  },
  notes: {
    answer: "Fold a smaller triangle out of every side, then do it again on every new side, without end. Each round makes the edge a third longer, so it grows past any length. The new triangles shrink so fast that the shape stays inside a circle. A shape that is as rough up close as from afar is called a fractal.",
    meet: [
      ["A coastline", "Measured with a 100 km ruler, the coast of Britain is about 2,800 km long. With a 50 km ruler it is about 3,400 km, because the shorter ruler gets into more of the bays."],
      ["Romanesco broccoli", "Each bump on the head is a small copy of the head, and each bump on that is a smaller one. It stops after a few rounds. Only a drawing in mathematics goes on forever."],
      ["The snowflake curve", "Helge von Koch, a Swedish mathematician, described this edge in 1904. The word fractal came in 1975, from Benoit Mandelbrot."],
    ],
    number: ["315×", "How much longer the edge is after twenty rounds. The paper never covers more than 1.6 times the first triangle."],
    wrong: ["An endless edge needs endless room.", "It needs only endless detail. This one would fit on a coin."],
    about: { name: "Koch snowflake", wiki: "https://en.wikipedia.org/wiki/Koch_snowflake" }, see: ["weather/snowflake", "body/lungs", "mathematics/infinity"],
  },
};
