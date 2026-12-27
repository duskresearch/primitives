import { clamp, hash, lerp, mod, phase, polar, range, spread, through, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { frame, pencil } from "./parts.mjs";

// Seen from straight above. One unit is one meter. The rowing boat is 4.2 m long and stays where it is on the page: the harbor and the water slide past it.
const TILT = (12 * Math.PI) / 180, AWAY = 92, BEAT = 2.8, SPEED = 1.3, full = [0, 0, 1, 1];
const half = through([[2.1, 0], [1.78, 0.27], [1.15, 0.56], [0.2, 0.74], [-0.85, 0.7], [-1.6, 0.57], [-2, 0.45]], 7), HULL = [...half, ...half.map(([u, v]) => [u, -v]).reverse()], size = (ku, kv = ku, du = 0) => HULL.map(([u, v]) => [u * ku + du, v * kv]);
const AREA = Math.abs(HULL.reduce((a, p, i) => { const q = HULL[(i + 1) % HULL.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
// The boats on their moorings, in rows that point the way she rows. The lane ahead of her is free.
const FLEET = range(13, (c) => range(11, (r) => [c - 6, r - 6])).flat().filter(([c, r], i) => !(c === 0 && r > -1) && hash(i, 8) > 0.13).map(([c, r], i) => ({ u: r * 6.1 + (c % 2 ? 2.9 : 0) + spread(i, 1) * 0.45, v: c * 3.5 + Math.sign(c) * 0.3 + spread(i, 2) * 0.1, rot: spread(i, 3) * 0.05, kind: Math.abs(c) < 2 ? (hash(i, 4) < 0.55 ? 0 : 1) : Math.floor(hash(i, 4) * 4), i })).filter((b) => b.v < 8);
const QUAY = 9.05, STERN = turn([-1.5, 0], TILT); // where the stone begins, and the bench in the stern
const LOOKS = [[-15, -4], [-10.5, 0.5], [-6, -7], [-3, -3.8], [3, -7.2], [9, -3.8], [12, 3.6], [6, 7], [1.5, 3.8], [-5, 4]].map(([u, v]) => FLEET.reduce((a, b) => (Math.hypot(b.u - u, b.v - v) < Math.hypot(a.u - u, a.v - v) ? b : a)));
/** The edges of the picture. fw is its width in meters. bx and by say where the boat sits in it (0 is the middle, 0.5 an edge). The boat never leaves it.
 *  free: 0 the boat keeps its place on the page and the picture moves, 1 the picture stays in the middle of the page and the boat moves. */
const boxOf = (s, env) => { const w = s.fw * (env.tall ? 0.62 : 1), h = s.fw * (env.tall ? 1.04 : 2 / 3), hold = (f, m) => clamp(f, -Math.max(0, 0.5 - m), Math.max(0, 0.5 - m)), boat = [hold(s.bx, 2.45 / w) * w, hold(s.by, 1.35 / h) * h]; return { boat: boat.map((v) => v * s.free), box: [-boat[0] * (1 - s.free) - w / 2, -boat[1] * (1 - s.free) - h / 2, w, h] }; };
const share = (s, env) => { const { box } = boxOf(s, env); return (100 * AREA) / (box[2] * box[3]); };

export default {
  ask: "How can empty space make a small thing stand out?",
  live: true, still: 0.62,
  opening: { out: 1, row: 1, scan: 0, fw: 200, bx: 0, by: 0, tag: 0, free: 0 },
  frame: [-12, -5.6, 19, 11.9], tall: [-5, -6.6, 10, 12],
  title: { set: {}, flood: "sea", at: "bl", room: full },
  beats: [
    { flood: "sea", on: "rule", say: "Boats lie in rows in a harbor.\nIn one of them sits someone in a red coat.", at: "bl", room: full, set: { out: 0, row: 0 }, frame: [-20, -9.5, 34, 21.25], tall: [-8.5, -11, 17, 20.5] },
    { flood: "sea", on: "rule", say: "Your eye can't take them all in at once. It jumps from boat to boat until it lands on the right one.", at: "bl", room: full, set: { out: 0, row: 0, scan: 1 } },
    { flood: "sea", say: "Same boat, same size, and\nnow you find her at once.", size: "l", at: "bl", room: full, frame: [-23, -11.4, 34, 21.25], tall: [-8.5, -11, 17, 20.5] },
    { flood: "sea", say: "Go in close and you see how she rows, with her back to where she is going and the dog as lookout. You can't see how alone she is.", at: "r", frame: [-2.7, -2.1, 5.4, 4.3], tall: [-2.4, -2.9, 4.9, 6] },
    { say: "Give her room, and the boat fills less than a hundredth of the picture. Photographers call all that water negative space.", at: "l", set: { fw: 48, bx: -0.16, by: 0.14, tag: 1 }, frame: [-17.3, -21.5, 50, 35.5], tall: [-11.1, -33, 31.8, 53.5] },
    { say: "Where the room lies tells a story too. Ahead of the boat, it is somewhere to go.", at: "l", set: { fw: 18, bx: -0.33, by: -0.03 }, frame: [-3.7, -6.5, 19.2, 13.8], tall: [-3.2, -9.6, 12, 20] },
    { say: "Slide the frame until the room lies behind the boat, and she is on her way out.", at: "r", set: { fw: 18, bx: 0.33, by: 0.03 }, frame: [-15.5, -7.2, 19.2, 13.8], tall: [-8.8, -10.6, 12, 20] },
    { flood: "sea", say: "Water looks much the same everywhere, so nothing in it holds the eye. The boat is the one thing that is different, and the eye has nowhere else to stop.", at: "tl", room: full, frame: [-37, -21, 58, 36.25], tall: [-15, -20, 30, 38] },
  ],
  play: { say: "Make her look as lonely as you can. Drag her boat, and drag the corner of the picture.", at: "l", set: { fw: 22, bx: -0.24, by: -0.1, tag: 1, free: 1 }, frame: [-14.2, -10.2, 28.4, 21], tall: [-8.9, -15, 17.8, 31] },
  handles: [
    { key: "fw", min: 8, max: 27, label: "Width of the picture, in meters", from: 9, value: (s, env) => `The picture is ${Math.round(boxOf(s, env).box[2])} meters wide. The boat fills ${share(s, env).toFixed(1)} percent of it, and the rest is water`, at: (s, env) => { const { box: [x, y, w, h] } = boxOf(s, env); return [x + w, y + h]; }, drag: (p, s, env) => { const { box: [x, y, w, h] } = boxOf(s, env); return clamp(s.fw * Math.max(p[0] / (x + w), p[1] / (y + h)), 8, 27); } },
    { keys: ["bx", "by"], ranges: [[-0.35, 0.35], [-0.35, 0.35]], label: ["Boat in the picture, from left to right", "Boat in the picture, from top to bottom"], from: 9, value: (s) => (s.bx < -0.1 ? "Most of the water lies ahead of her: somewhere to go" : s.bx > 0.1 ? "Most of the water lies behind her: she is on her way out" : "She is near the middle, with water all around her"), at: (s, env) => { const { boat } = boxOf(s, env); return [boat[0] + STERN[0], boat[1] + STERN[1]]; }, drag: (p, s, env) => { const { box: [, , w, h] } = boxOf(s, env); return { bx: (p[0] - STERN[0]) / w, by: (p[1] - STERN[1]) / h }; } },
  ],
  thumb: 0, strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0.62, go = -AWAY * s.out, [x0, y0, x1, y1] = env.view, { boat, box: B } = boxOf(s, env);
    g.flood(g.linear([x0, y0], [x1, y1], [[0, mix(look.sea, look.dusk, 0.16)], [0.45, look.sea], [1, mix(look.sea, look.ground, 0.4)]]));
    const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => turn([p[0] - boat[0], p[1] - boat[1]], -TILT)), see = [Math.min(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[0])), Math.max(...c.map((p) => p[1]))];
    g.with({ at: boat, rot: TILT }, () => {
      water(g, look, see, go, 1 - s.row); water(g, look, see, go - SPEED * t, s.row);
      quay(g, look, go, see);
      const fleet = FLEET.filter((b) => b.u + go > see[0] - 4.5 && b.u + go < see[2] + 4.5 && b.v > see[1] - 2 && b.v < see[3] + 2);
      for (const b of fleet) g.line([[b.u + go + 1.9, b.v], [b.u + go + 2.75, b.v + 0.05], [b.u + go + 3.1, b.v]], { stroke: look.paper, thick: 0.035, alpha: 0.7 }).circle([b.u + go + 3.2, b.v + 0.06], 0.17, { fill: look.shadow, alpha: 0.35 }).circle([b.u + go + 3.12, b.v], 0.16, { fill: look.brass, stroke: look.edge, width: 0.9 });
      for (const b of fleet) g.with({ at: [b.u + go, b.v], rot: b.rot }, () => moored(g, look, b));
      wake(g, look, t, s.row); rower(g, look, t, s.row);
      if (s.scan > 0.002) glances(g, look, go, s.scan);
    });
    if (B[0] < x0 && B[0] + B[2] > x1 && B[1] < y0 && B[1] + B[3] > y1) return;
    const out = [[x0 - 1, y0 - 1], [x1 + 1, y0 - 1], [x1 + 1, y1 + 1], [x0 - 1, y1 + 1]], hole = [[B[0], B[1]], [B[0] + B[2], B[1]], [B[0] + B[2], B[1] + B[3]], [B[0], B[1] + B[3]]];
    g.poly([out, hole], { fill: look.ground, alpha: 0.88, rule: "evenodd" }); frame(g, look, B, { width: 1.6 });
    if (s.tag > 0.01) { const part = share(s, env); g.label(`boat ${part.toFixed(1)}%   water ${(100 - part).toFixed(1)}%`, [B[0], B[1] + B[3] + 27 * env.px], { size: 14, anchor: "start", color: look.ink, alpha: phase(s.tag, 0.5, 1) }); }
  },
  notes: {
    answer: "The eye jumps around a picture and stops at whatever is different. In a crowd many things compete, and it often has to try them one by one. Clear the space around a subject and there is only one place left to stop, so even a very small thing gets all the attention. Photographers call the cleared part negative space.",
    meet: [
      ["Think Small", "In 1959 Volkswagen advertised the Beetle with a tiny car on a nearly blank page. The bare background sends every eye to the car."],
      ["Pine trees in mist", "More than 400 years ago the Japanese painter Hasegawa Tohaku put a few pines on two folding screens and left most of the paper bare. The bare paper is the mist."],
      ["Shop windows", "One handbag alone in a wide window looks expensive. Forty of them look like a sale."],
    ],
    number: ["0.3%", "How much of a picture the boat fills when the frame takes in 48 meters of water from side to side. You still find it at once."],
    wrong: ["Empty space in a picture is wasted space.", "It has a job. It keeps other things from competing with the subject, and it shows how big, how far or how alone the subject is."],
    about: { name: "Negative space", wiki: "https://en.wikipedia.org/wiki/Negative_space" }, see: ["perception/figure-and-ground", "design/visual-weight", "design/grid"],
  },
};

/** A wavelet seen from above: a thin crescent, thick in the middle and gone at its ends. */
const crest = (x, y, w, bow, thick, a = 0) => { const c = Math.cos(a), q = Math.sin(a), n = 6, side = (k) => range(n + 1, (i) => { const v = (i / n) * 2 - 1, d = bow * (1 - v * v) + k * thick * (1 - v * v), e = v * w; return [x + d * c - e * q, y + d * q + e * c]; }); return [...side(0.5), ...side(-0.5).reverse()]; };
/** Small waves running with the wind, in patches, and the long swell under them. It is the same stretch of sea however far it has slid. */
function water(g, look, [u0, v0, u1, v1], shift, a) {
  if (a < 0.01) return; const C = clamp((u1 - u0) / 24, 0.9, 2.4), hi = [[], []], lo = [], swell = [];
  for (let i = Math.floor((u0 - shift) / 9) - 1; i <= (u1 - shift) / 9 + 1; i++) for (let j = Math.floor(v0 / 11) - 1; j <= v1 / 11 + 1; j++) { const n = i * 4001 + j * 7307; swell.push(crest((i + hash(n, 6)) * 9 + shift, (j + hash(n, 7)) * 11, 5 + 4 * hash(n, 8), 1.4, 1.5, 0.25)); }
  g.poly(swell, { fill: mix(look.sea, look.film, 0.3), alpha: 0.1 * a });
  for (let i = Math.floor((u0 - shift) / C) - 1; i <= (u1 - shift) / C + 1; i++) for (let j = Math.floor(v0 / C) - 1; j <= v1 / C + 1; j++) { const n = i * 7919 + j * 104729, q = hash(n, 5), patch = 0.5 + 0.5 * Math.sin(i * C * 0.23 + 2 * Math.sin(j * C * 0.19)); if (q > 0.28 + 0.5 * patch) continue; const w = C * (0.14 + 0.24 * hash(n, 3)), x = (i + hash(n, 1)) * C + shift, y = (j + hash(n, 2)) * C, r = 0.25 + spread(n, 4) * 0.22; hi[n & 1].push(crest(x, y, w, w * 0.3, w * 0.2, r)); if (q < 0.4) lo.push(crest(x - w * 0.3, y + w * 0.06, w * 0.92, w * 0.3, w * 0.24, r)); }
  g.poly(lo, { fill: mix(look.sea, look.ground, 0.5), alpha: 0.22 * a }).poly(hi[0], { fill: mix(look.sea, look.film, 0.55), alpha: 0.42 * a }).poly(hi[1], { fill: mix(look.film, look.light, 0.25), alpha: 0.26 * a });
}

/** The stone quay on the near side of the harbor, with a small light at its end. It stays behind with the boats. */
function quay(g, look, go, see) {
  const end = 25 + go, l = see[0] - 2, r = Math.min(end, see[2] + 2), b = see[3] + 2, Q = QUAY; if (end < l || Q > b) return;
  const stone = mix(look.rule, look.dusk, 0.14), cope = mix(stone, look.film, 0.2), dark = shade(stone, -0.4), o = { stroke: look.edge, width: 1 }, bed = (v, step, shift) => range(Math.max(0, Math.floor((r - go - shift) / step) - Math.ceil((l - go - shift) / step) + 1), (i) => go + shift + (Math.ceil((l - go - shift) / step) + i) * step);
  g.rect(l, Q + 0.3, r - l + 0.7, b, { fill: look.shadow, alpha: 0.35 }).rect(l, Q - 0.16, r - l, 1, { fill: look.edge }).rect(l, Q, r - l, b - Q, { fill: stone });
  const rows = range(Math.min(22, Math.ceil((b - Q - 0.95) / 1.55)), (i) => Q + 0.95 + i * 1.55), joints = [];
  rows.forEach((v, i) => { for (const u of bed(v, 2.9, (i % 2) * 1.35 + 0.4 * hash(i, 51))) { joints.push([[u, v], [u, v + 1.55]]); const q = hash(Math.round((u - go) * 7) + i * 977, 52); if (q > 0.55) g.rect(u, v, Math.min(2.9, r - u), 1.55, { fill: q > 0.8 ? look.dusk : look.edge, alpha: 0.1 }); } if (i) joints.push([[l, v], [r, v]]); });
  g.line(joints, { stroke: dark, thick: 0.05, alpha: 0.6 });
  g.rect(l, Q, r - l, 0.95, { fill: g.linear([0, Q], [0, Q + 0.95], [[0, shade(cope, 0.2)], [0.2, cope], [1, shade(cope, -0.12)]]) }).line([[[l, Q + 0.95], [r, Q + 0.95]], ...bed(Q, 2.3, 0.5).map((u) => [[u, Q], [u, Q + 0.95]])], { stroke: dark, thick: 0.05 }).line([[[l, Q], [r, Q], [r, b]]], { stroke: look.edge, width: 1.3 });
  for (const u of bed(Q, 6.9, 2)) if (u < end - 1) g.circle([u + 0.12, Q + 0.62], 0.33, { fill: look.shadow, alpha: 0.5 }).circle([u, Q + 0.48], 0.3, { fill: mix(look.edge, look.sea, 0.3), ...o }).circle([u - 0.03, Q + 0.45], 0.19, { fill: g.radial([u - 0.1, Q + 0.38], 0.26, [[0, mix(look.sea, look.paper, 0.5)], [1, mix(look.edge, look.sea, 0.55)]]), ...o });
  const c = [end - 2.4, Q + 2.9]; g.circle([c[0] + 0.5, c[1] + 0.6], 1.15, { fill: look.shadow, alpha: 0.45 }); for (const [q, f] of [[1.15, shade(look.paper, -0.2)], [0.95, look.leather], [0.7, look.paper], [0.42, look.light]]) g.circle(c, q, { fill: f, ...o }); g.glow(c, 4.5, look.light, 0.5);
}

const planks = (g, look, wood, fine) => {
  const inner = size(0.93, 0.85); g.poly(inner, { fill: g.linear([0, -0.7], [0, 0.7], [[0, shade(wood, -0.42)], [0.35, shade(wood, -0.16)], [1, shade(wood, 0.04)]]), stroke: look.edge, width: 0.9 }); if (!fine) return;
  g.with({ clip: inner }, () => { g.line([-0.56, -0.38, -0.19, 0, 0.19, 0.38, 0.56].map((k) => through([[2, 0], [1.1, k * 0.72], [0.1, k], [-1, k * 0.96], [-2, k * 0.8]], 6)), { stroke: shade(wood, -0.5), thick: 0.014, alpha: 0.75 }); g.line(range(11, (i) => [[-1.8 + i * 0.34, -0.72], [-1.8 + i * 0.34, 0.72]]), { stroke: shade(wood, -0.36), thick: 0.045, alpha: 0.6 }); });
};
const bench = (g, look, wood, u, w = 0.25) => g.with({ clip: size(0.93, 0.85) }, () => g.rect(u - w / 2 + 0.05, -0.8, w, 1.6, { fill: look.shadow, alpha: 0.4 }).rect(u - w / 2, -0.8, w, 1.6, { fill: g.linear([0, -0.7], [0, 0.7], [[0, shade(wood, 0.3)], [1, shade(wood, 0.08)]]), stroke: look.edge, width: 0.8 }));
const shell = (g, look, paint, ku = 1, kv = ku) => { const d = turn([0.16, 0.26], -TILT); g.poly(size(ku, kv).map(([u, v]) => [u + d[0], v + d[1]]), { fill: look.shadow, alpha: 0.42 }).poly(size(ku, kv), { fill: g.linear([0, -0.74 * kv], [0, 0.74 * kv], [[0, shade(paint, 0.24)], [0.5, paint], [1, shade(paint, -0.25)]]), stroke: look.edge, width: 1.3 }); };

/** Four kinds of boat at rest: open, under a cover, a small yacht and a motor launch. */
function moored(g, look, { kind, i }) {
  const fine = g.px < 0.05, wood = mix(look.brass, look.dusk, hash(i, 21) * 0.45), P = [look.paper, look.silver, mix(look.film, look.paper, 0.3), mix(look.sea, look.silver, 0.4), mix(look.dusk, look.paper, 0.25), mix(look.leather, look.dusk, 0.35)], paint = P[Math.floor(hash(i, 22) * P.length)], o = { stroke: look.edge, width: 0.8 };
  if (kind === 0) {
    shell(g, look, paint); planks(g, look, wood, fine); for (const u of [1.15, 0.12, -1.3]) bench(g, look, wood, u); if (!fine) return;
    for (const v of [-0.2, 0.12]) g.line([[-1.6, v], [1, v * 0.7]], { stroke: look.edge, thick: 0.085 }).line([[-1.6, v], [1, v * 0.7]], { stroke: mix(look.paper, wood, 0.35), thick: 0.055 }).poly([[-1.75, v - 0.07], [-1.2, v - 0.06], [-1.2, v + 0.06], [-1.75, v + 0.07]], { fill: mix(look.paper, wood, 0.2), ...o });
    if (hash(i, 23) < 0.4) g.circle([-0.6, 0.38], 0.17, { fill: look.leather, ...o }).circle([-0.6, 0.38], 0.09, { fill: shade(wood, -0.4), ...o }); else if (hash(i, 23) < 0.7) g.circle([0.62, 0.3], 0.16, { stroke: look.paper, thick: 0.05 }).circle([0.62, 0.3], 0.08, { stroke: look.paper, thick: 0.05 });
  } else if (kind === 1) {
    const T = [look.dusk, mix(look.sea, look.paper, 0.18), look.film, mix(look.leather, look.dusk, 0.25), mix(look.brass, look.sea, 0.3)][Math.floor(hash(i, 24) * 5)], c = size(0.97, 0.92), n = c.length / 2;
    shell(g, look, paint); g.poly(c, { fill: shade(T, -0.18), ...o }).poly([...c.slice(n), [2.03, 0]], { fill: shade(T, 0.16) }).line([[-1.94, 0], [2.03, 0]], { stroke: shade(T, 0.4), thick: 0.045 }); if (fine) g.line(range(7, (k) => { const u = -1.6 + k * 0.5, w = 0.68 * Math.sqrt(clamp(1 - ((u + 0.3) / 2.5) ** 2)); return [[u, -w], [u + 0.06, 0], [u, w]]; }), { stroke: shade(T, -0.45), thick: 0.018, alpha: 0.8 });
  } else if (kind === 2) {
    shell(g, look, paint, 1.18, 1.16); g.poly(size(1.08, 1), { fill: mix(look.paper, wood, 0.45), ...o }); g.rect(-1.75, -0.4, 1.15, 0.8, { r: 0.14, fill: shade(wood, -0.45), ...o }).rect(-0.45, -0.42, 1.35, 0.84, { r: 0.22, fill: g.linear([0, -0.4], [0, 0.4], [[0, look.paper], [1, shade(look.paper, -0.18)]]), ...o }).rect(0.05, -0.18, 0.4, 0.36, { r: 0.05, fill: mix(look.sea, look.ground, 0.4), ...o });
    g.line([[[1.05, 0], [0.75, -0.8]], [[1.05, 0], [0.75, 0.8]], [[1.05, 0], [2.4, 0]]], { stroke: look.edge, thick: 0.02 }).line([[1.05, 0.05], [-1.7, 0.1]], { stroke: look.edge, thick: 0.25 }).line([[1.05, 0.04], [-1.7, 0.09]], { stroke: mix(look.sea, look.film, 0.3), thick: 0.2 }).circle([1.05, 0], 0.085, { fill: look.silver, ...o });
  } else {
    shell(g, look, paint, 1.06, 1.08); g.poly(size(0.99, 0.92), { fill: g.linear([0, -0.7], [0, 0.7], [[0, shade(wood, 0.12)], [1, shade(wood, -0.18)]]), ...o }); g.rect(-1.65, -0.5, 1.95, 1, { r: 0.16, fill: shade(wood, -0.5), ...o }); for (const v of [-0.24, 0.24]) g.rect(-0.62, v - 0.19, 0.42, 0.38, { r: 0.08, fill: mix(look.leather, look.dusk, 0.3), ...o });
    g.line(through([[0.05, -0.56], [0.5, -0.36], [0.62, 0], [0.5, 0.36], [0.05, 0.56]], 5), { stroke: look.edge, thick: 0.11 }).line(through([[0.05, -0.56], [0.5, -0.36], [0.62, 0], [0.5, 0.36], [0.05, 0.56]], 5), { stroke: mix(look.sea, look.paper, 0.6), thick: 0.07 }).rect(-2.35, -0.2, 0.5, 0.4, { r: 0.1, fill: mix(look.edge, look.sea, 0.4), ...o });
  }
}

/** One stroke: the blades sweep back through the water, lift, and swing forward again. Angle of the oars, from straight out to the side. */
function stroke(t) { const c = mod(t / BEAT, 1), a = c < 0.4 ? lerp(42, -32, phase(c, 0, 0.4)) : lerp(-32, 42, phase(c, 0.42, 1)); return { a: (a * Math.PI) / 180, wet: c < 0.4 ? Math.sin((c / 0.4) * Math.PI) : 0, c }; }
const PIN = [-0.25, 0.72], blade = (a, side, r) => [PIN[0] + r * Math.sin(a), side * (PIN[1] + r * Math.cos(a))];

/** A thin moon of light along a circle, gone at both ends. */
const sickle = (c, r, a, b, thick) => [...range(13, (i) => polar(r, lerp(a, b, i / 12), c)), ...range(13, (i) => polar(r - thick * Math.sin((i / 12) * Math.PI), lerp(b, a, i / 12), c))];
/** What a rowing boat leaves behind: two round puddles for every stroke, and the narrow waves that every boat trails at 19.5 degrees to its path. */
function wake(g, look, t, row) {
  if (row < 0.01) return; const { c } = stroke(t), pale = mix(look.film, look.paper, 0.45), born = blade((-32 * Math.PI) / 180, 1, 1.72);
  for (let k = 0; k < 10; k++) { const age = (c - 0.4) * BEAT + k * BEAT; if (age <= 0) continue; const fade = clamp(1 - age / (BEAT * 6.6)) * phase(age, 0, 0.25) * row; for (const side of [-1, 1]) { const p = [born[0] - SPEED * age, side * born[1]], r = 0.2 + 0.36 * Math.sqrt(age); const t0 = k * 1.9 * side, a = 0.55 * fade; g.circle(p, r, { fill: mix(look.sea, look.ground, 0.35), alpha: 0.16 * fade }).poly([sickle(p, r, -0.55, 2.1, r * 0.13), sickle(p, r * 0.62, 0.2 + t0, 2 + t0, r * 0.1), sickle(p, r * 0.3, 2.6 + t0, 5.6 + t0, r * 0.09)], { fill: pale, alpha: a }).poly([sickle(p, r, 2.75, 5.1, r * 0.08), sickle(p, r * 0.62, 3.3 + t0, 5 + t0, r * 0.08)], { fill: pale, alpha: a * 0.6 }); } }
  const slope = Math.tan((19.47 * Math.PI) / 180), L = (2 * Math.PI * SPEED * SPEED) / 9.81; g.poly([-1, 1].flatMap((side) => range(12, (i) => { const d = 1 + i * L * 0.62, w = 0.17 + d * 0.035; return crest(1.5 - d, side * (0.32 + d * slope), w, w * 0.22, w * 0.2, side * 0.62); })), { fill: pale, alpha: 0.34 * row });
}

/** The rowing boat with someone in a red coat, facing the stern as rowers do, and the dog in the bow. row: 0 oars resting along the sides, 1 rowing. */
function rower(g, look, t, row) {
  const st = stroke(t), a = lerp((-83 * Math.PI) / 180, st.a, row), wood = mix(look.brass, look.dusk, 0.12), dark = mix(look.edge, look.sea, 0.3), red = look.leather, o = { stroke: look.edge, width: 1 }, d = turn([0.16, 0.26], -TILT), fine = g.px < 0.05, oar = mix(look.paper, look.brass, 0.3);
  const wide = (p, q, w0, w1) => { const m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / m, (q[0] - p[0]) / m]; return [[p[0] + n[0] * w0, p[1] + n[1] * w0], [q[0] + n[0] * w1, q[1] + n[1] * w1], [q[0] - n[0] * w1, q[1] - n[1] * w1], [p[0] - n[0] * w0, p[1] - n[1] * w0]]; };
  for (const s of [-1, 1]) { const lift = (1 - st.wet) * row * 0.8 + 0.2, q = [blade(a, s, 0.1), blade(a, s, 1.75)].map((p, i) => [p[0] + d[0] * (i ? lift : 0.8), p[1] + d[1] * (i ? lift : 0.8)]); g.line(q, { stroke: look.shadow, thick: 0.07, alpha: 0.35 }); if (st.wet * row > 0.02) { const b = blade(a, s, 1.55); for (const [r, q] of [[0.2, 0.55], [0.31, 0.3]]) g.ellipse([b[0] - 0.08, b[1]], r * 0.8, r, { stroke: look.paper, thick: 0.03, alpha: q * st.wet * row }); } }
  shell(g, look, look.paper); g.poly(size(0.972, 0.945), { stroke: mix(look.sea, look.dusk, 0.2), thick: 0.035 }); planks(g, look, wood, fine); bench(g, look, wood, 1.42, 0.2); bench(g, look, wood, 0.22, 0.3); bench(g, look, wood, -1.45, 0.42);
  g.poly([[2.02, 0], [1.72, -0.22], [1.72, 0.22]], { fill: shade(wood, 0.15), ...o });
  // the dog, looking where she can't
  const fur = mix(look.brass, look.light, 0.25); g.ellipse([1.02, 0.1], 0.27, 0.15, { fill: look.shadow, alpha: 0.35 }).line(through([[0.72, 0.04], [0.58, 0.1], [0.56, 0.2], [0.64, 0.22]], 4), { stroke: shade(fur, -0.25), thick: 0.06 }).ellipse([0.96, 0.02], 0.27, 0.14, { fill: g.linear([0.9, -0.14], [0.9, 0.16], [[0, shade(fur, 0.2)], [1, shade(fur, -0.22)]]), ...o }).poly([[1.2, -0.12], [1.14, -0.2], [1.27, -0.15]], { fill: shade(fur, -0.3), ...o }).poly([[1.2, 0.14], [1.14, 0.23], [1.27, 0.18]], { fill: shade(fur, -0.4), ...o }).ellipse([1.29, 0.01], 0.15, 0.13, { fill: shade(fur, 0.08), ...o }).ellipse([1.42, 0.01], 0.07, 0.06, { fill: mix(fur, look.paper, 0.6), ...o }).dot([1.475, 0.01], fine ? 0.022 / g.px : 0.5, dark);
  // legs, then the oars, then the coat, whose arms reach the handles
  const lean = lerp(0.35, (st.a + 0.56) / 1.29, row), su = 0.2 - 0.3 * lean, hands = [-1, 1].map((s) => { const h = [PIN[0] - 0.64 * Math.sin(a), s * (PIN[1] - 0.64 * Math.cos(a))]; return [lerp(-0.22, h[0], phase(row, 0.3, 1)), lerp(s * 0.13, h[1], phase(row, 0.3, 1))]; });
  for (const s of [-1, 1]) g.line([[0.16, s * 0.1], [-0.38, s * 0.15], [-0.88, s * 0.13]], { stroke: look.edge, thick: 0.2, cap: "round" }).line([[0.16, s * 0.1], [-0.38, s * 0.15], [-0.88, s * 0.13]], { stroke: mix(look.sea, look.ground, 0.35), thick: 0.165 }).ellipse([-0.98, s * 0.135], 0.12, 0.075, { fill: dark, ...o });
  for (const s of [-1, 1]) { const h = blade(a, s, -0.72), e = blade(a, s, 1.72), m = blade(a, s, 1.18); g.line([h, m], { stroke: look.edge, thick: 0.085 }).line([h, m], { stroke: oar, thick: 0.058 }).poly(wide(m, e, 0.035, 0.085), { fill: mix(oar, look.paper, 0.4), ...o }).poly(wide(blade(a, s, 1.5), blade(a, s, 1.6), 0.068, 0.076), { fill: red }).circle([PIN[0], s * PIN[1]], 0.055, { fill: look.brass, ...o }); }
  const back = through([[su + 0.17, 0], [su + 0.13, -0.24], [su - 0.02, -0.29], [su - 0.13, -0.2], [su - 0.12, 0], [su - 0.13, 0.2], [su - 0.02, 0.29], [su + 0.13, 0.24]], 5, true); g.poly(through([[0.42, -0.2], [0.42, 0.2], [su, 0.27], [su, -0.27]], 5, true), { fill: shade(red, -0.32), ...o });
  hands.forEach((h, i) => { const s = i ? 1 : -1, sh = [su - 0.02, s * 0.23], el = [(sh[0] + h[0]) / 2 + 0.05, (sh[1] + h[1]) / 2 + s * 0.1], arm = through([sh, el, h], 6); g.line(arm, { stroke: look.edge, thick: 0.165 }).line(arm, { stroke: i ? shade(red, -0.2) : shade(red, 0.12), thick: 0.13 }).circle(h, 0.06, { fill: mix(look.brass, look.light, 0.4), ...o }); });
  g.poly(back, { fill: g.linear([su, -0.28], [su, 0.28], [[0, shade(red, 0.24)], [0.5, red], [1, shade(red, -0.3)]]), ...o }).circle([su - 0.05, 0], 0.165, { fill: look.paper, ...o }).circle([su - 0.1, 0], 0.125, { fill: g.radial([su - 0.14, -0.05], 0.17, [[0, shade(look.paper, 0.5)], [1, shade(look.paper, -0.16)]]), ...o }).circle([su - 0.1, 0], 0.035, { fill: red });
}

/** Where the eye goes in a crowd: a ring at each stop and a jump to the next, in white pencil. */
function glances(g, look, go, k) {
  const stops = [...LOOKS.map((b) => [b.u + go, b.v]), [0.1, 0]], n = stops.length, o = { thick: 0.11, color: look.paper };
  stops.forEach((p, i) => { const a = 0.12 + (0.84 * i) / n, last = i === n - 1, r = last ? 1.15 : 0.62; pencil(g, look, range(8, (j) => polar(r, -2 + (j / 7) * 6.6, p)), { ...o, upto: phase(k, a, a + 0.05) }); const q = stops[i + 1]; if (!q) return; const m = Math.hypot(q[0] - p[0], q[1] - p[1]), w = [(q[0] - p[0]) / m, (q[1] - p[1]) / m], e = i === n - 2 ? 1.3 : 0.76; pencil(g, look, [[p[0] + w[0] * 0.76, p[1] + w[1] * 0.76], [(p[0] + q[0]) / 2 - w[1] * m * 0.04, (p[1] + q[1]) / 2 + w[0] * m * 0.04], [q[0] - w[0] * e, q[1] - w[1] * e]], { ...o, upto: phase(k, a + 0.04, a + 0.08) }); });
}
