// The roulette wheel on the expected value page: a boxwood bowl, a ring of 37 numbers that can rise, a ring of pockets, and coins to stack in them.
import { TAU, clamp, mod, part, polar, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { R, SUN, blockShadow, point } from "./parts.mjs";

/** The numbers in the order they sit on a European wheel. */
export const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const N = ORDER.length, STEP = TAU / N, RIM = 252, OUT = 206, MID = 172, IN = 122, SEAT = 140, REST = 161, FLOOR = 12, RING = 22, COIN = 10.4, THICK = 4;
/** Zero sits nearest the reader and the numbers run clockwise from it. i is the place on the wheel, not the number. */
export const angleOf = (i) => -Math.PI / 2 - i * STEP;
export const seatAt = (i, layer = 0, turn = 0) => [...polar(SEAT, angleOf(i) + turn), FLOOR + layer * THICK];
export const colorOf = (look, i) => (i === 0 ? look.pine : i % 2 ? look.rose : look.indigo);
const slice = (a, r0, r1, half, n = 5) => [...range(n, (i) => polar(r1, a - half + (2 * half * i) / (n - 1))), ...range(n, (i) => polar(r0, a + half - (2 * half * i) / (n - 1)))];

// ---- Shadows. The light comes from the left, so what stands on the ring throws one crisp shadow to the right, over the pockets and up the slope.
const hull = (pts) => { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const o = []; for (const p of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } return o.slice(0, -1); }; return [...half(s), ...half(s.reverse())]; };
const svg = (pts) => "M" + pts.map(([x, y]) => `${x.toFixed(2)},${(-y).toFixed(2)}`).join("L") + "Z", band = (r0, r1) => [[r1, 1], [r0, 0]].map(([r, k]) => (r ? `M${r},0A${r},${r},0,1,${k},${-r},0A${r},${r},0,1,${k},${r},0Z` : "")).join("");
/** What an upright shape throws on the level z, from its foot at z0 to its top at z1. */
const thrown = (shape, z0, z1, z) => svg(hull([z0, z1].flatMap((v) => shape.map(([x, y]) => [x + SUN * Math.max(0, v - z), y]))));
const slope = (r) => 20 + 20 * part(r, OUT + 3, RIM - 14), round = ([x, y], r) => range(24, (i) => { const c = polar(r, (i / 24) * TAU); return [x + c[0], y + c[1]]; });
/** How much of a coin at p lies in the shade of the numbers that stand up on its left: 0 to 1. */
export const inShade = ([x, y, z], rise, turn = 0) => { if (Math.abs(y) >= MID) return 0; const X = -Math.sqrt(MID * MID - y * y), i = mod(Math.round((turn - Math.PI / 2 - Math.atan2(y, X)) / STEP), N); return clamp((RING + rise(i) - z - (x - X) / SUN) / 12 + 0.5); };

/** o: { turn (radians the wheel has turned), rise(i) (how far number i stands above the ring), named (the number that is also written on the side facing the middle), pile (how many coins stand on that number), post (1 standing, 0 lifted up out of the picture), face(g) (what is printed on the plaster) } */
export function wheel(w, look, o = {}) {
  const { turn = 0, rise = () => 0, post = 1 } = o, g = w.g, wood = look.box;
  blockShadow(w, look, range(90, (i) => polar(RIM, (i / 90) * TAU)), 40, { at: [0, 0, 0], floor: 0, strength: 0.32 });
  w.lathe({ profile: [[RIM - 8, 0], [RIM, 10], [RIM, 36], [RIM - 4, 40], [RIM - 14, 40], [OUT + 3, RING - 2], [OUT, RING], [MID, RING], [MID - 1, FLOOR], [IN, FLOOR], [IN - 2, 20]], n: 111, color: wood, gloss: 0.1, creases: [3, 4, 5, 9], layer: 0, width: 1.2 });
  // the slope the ball runs on, with a lit lip and a little grain
  w.decal([0, 0, 40], [1, 0, 0], [0, -1, 0], () => { g.circle([0, 0], RIM - 9, { stroke: shade(wood, 0.6), width: 1, alpha: 0.8 }); }, { layer: 1 });
  w.decal([0, 0, 31], [1, 0, 0], [0, -1, 0], () => { for (const [r, a, b] of [[218, 0.3, 1.9], [226, 2.2, 3.6], [221, 4.1, 5.8], [230, 5.2, 6.4]]) g.arc([0, 0], r, a, b, { stroke: shade(wood, -0.35), width: 0.8, alpha: 0.5 }); }, { layer: 1 });
  // pockets, then the brass walls between them
  w.decal([0, 0, FLOOR], [1, 0, 0], [0, -1, 0], () => g.with({ rot: -turn }, () => {
    for (let i = 0; i < N; i++) { const c = colorOf(look, i); g.poly(slice(-angleOf(i), IN, MID - 1, STEP / 2), { fill: shade(c, -0.16), stroke: look.edge, width: 0.8 }); }
    g.circle([0, 0], MID - 3, { stroke: look.edge, thick: 5, alpha: 0.2 });
  }), { layer: 1, nudge: -1 });
  const flat = range(N, (i) => rise(i));
  w.decal([0, 0, RING], [1, 0, 0], [0, -1, 0], () => g.with({ rot: -turn }, () => { for (let i = 0; i < N; i++) if (flat[i] < 0.5) number(g, look, i); g.circle([0, 0], OUT, { stroke: look.brass, width: 2 }); g.circle([0, 0], MID, { stroke: look.edge, width: 1 }); }), { layer: 1, nudge: -2 });
  for (let i = 0; i < N; i++) { const a = angleOf(i) + STEP / 2 + turn, u = polar(1, a), v = [-u[1] * 1.1, u[0] * 1.1]; w.extrude({ shape: [[u[0] * IN - v[0], u[1] * IN - v[1]], [u[0] * MID - v[0], u[1] * MID - v[1]], [u[0] * MID + v[0], u[1] * MID + v[1]], [u[0] * IN + v[0], u[1] * IN + v[1]]], h: 8, at: [0, 0, FLOOR], color: look.brass, width: 0.7, layer: 3 }); }
  const up = range(N, (i) => ({ i, h: flat[i], shape: slice(angleOf(i) + turn, MID + 0.6, OUT - 0.6, STEP / 2 - 0.004, 4) })).filter((b) => b.h >= 0.5), base = polar((MID + OUT) / 2, angleOf(o.named ?? 0) + turn), pile = (o.named >= 0 ? o.pile ?? 0 : 0) * THICK;
  if (up.length) {
    const cover = (z, r0, r1, nudge, more = "") => w.decal([0, 0, z], [1, 0, 0], [0, -1, 0], () => g.with({ clip: band(r0, r1) }, () => g.poly(up.map((b) => thrown(b.shape, RING, RING + b.h, z)).join("") + more, { fill: look.edge, alpha: 0.32 })), { layer: 1, nudge });
    cover(FLOOR, IN, MID - 1, -1.5); cover(RING, MID, OUT, -2.5, pile ? thrown(round(base, COIN), RING + flat[o.named], RING + flat[o.named] + pile, RING) : "");
    const land = ([x, y], z) => { let a = 0, b = z - 20; for (let k = 0; k < 14; k++) { const m = (a + b) / 2, r = Math.hypot(x + SUN * m, y); r < RIM - 4 && z - m > slope(r) ? (a = m) : (b = m); } return w.p([x + SUN * a, y, slope(Math.hypot(x + SUN * a, y))]); };
    const lit = up.filter((b) => Math.cos(angleOf(b.i) + turn) > 0.12); w.paint([0, 0, 40], () => g.poly(lit.map((b) => { const edge = range(4, (j) => polar(OUT - 0.6, angleOf(b.i) + turn + STEP * (j / 3 - 0.5) * 1.04)), q = [...edge.map((c) => w.p([...c, RING])), ...edge.map((c) => land(c, RING + b.h)).reverse()]; return "M" + q.map((c) => c.map((v) => v.toFixed(2)).join(",")).join("L") + "Z"; }).join(""), { fill: look.shadow, alpha: 0.32 }), { layer: 1, nudge: -1 });
  }
  // the plaster middle and the brass post
  w.decal([0, 0, 20], [1, 0, 0], [0, -1, 0], () => { const r = IN - 2; g.circle([0, 0], r, { fill: g.linear([-r, -r * 0.7], [r, r * 0.8], [[0, shade(look.plaster, 0.3)], [0.5, look.plaster], [1, shade(look.plaster, -0.1)]]), stroke: look.edge, width: 1.2 }).circle([0, 0], r - 6, { stroke: look.brass, width: 2.2 }); o.face?.(g); }, { layer: 1, nudge: -3 });
  if (post > 0.01) {
    const up = 20 + 460 * (1 - post) ** 1.5; w.decal([0, 0, 20.2], [1, 0, 0], [0, -1, 0], () => g.line([[SUN * (up - 20), 0], [SUN * (up + 42), 0]], { stroke: look.shadow, thick: 26, alpha: 0.3 / (1 + (up - 20) / 12), cap: "round" }), { layer: 1, nudge: -4 });
    w.lathe({ profile: [[34, 0], [34, 5], [15, 9], [9, 20], [8, 38], [14, 44], [15, 50], [10, 57], [4, 60], [0.1, 61]], at: [0, 0, up], color: look.brass, gloss: 0.6, creases: [1, 5], layer: 3 });
    for (let i = 0; i < 4; i++) { const u = polar(1, i * (TAU / 4) + 0.5 + turn), z = up + 30; w.tube({ points: [[u[0] * 10, u[1] * 10, z], [u[0] * 34, u[1] * 34, z + 3]], r: 3, color: look.brass, layer: 3 }).sphere({ at: [u[0] * 37, u[1] * 37, z + 3], r: 5.4, color: look.brass, layer: 3 }); }
  }
  for (const { i, h, shape } of up) { // a number that stands up
    const a = angleOf(i) + turn, far = w.depth([...polar((MID + OUT) / 2, a), RING]), c = colorOf(look, i);
    w.extrude({ shape, h, at: [0, 0, RING], color: c, layer: 3, width: 1, smooth: true, depth: far });
    w.decal([0, 0, RING + h], [1, 0, 0], [0, -1, 0], () => { g.with({ rot: -turn }, () => number(g, look, i, true)); if (i === o.named && pile) g.with({ clip: svg(shape) }, () => g.poly(thrown(round(base, COIN), RING + h, RING + h + pile, RING + h), { fill: look.edge, alpha: 0.32 })); }, { layer: 3, nudge: far - w.depth([0, 0, RING + h]) - 0.02 });
    if (i === o.named && h > 12) { const q = [...polar(MID + 0.4, a), RING + h / 2]; w.decal(q, [Math.sin(a), -Math.cos(a), 0], [0, 0, -1], () => g.type(String(ORDER[i]), [0, 0.8], 19, { fill: i % 2 ? look.edge : look.plaster, weight: 600, alpha: clamp((h - 12) / 6) }), { layer: 3, nudge: far - w.depth(q) - 0.03 }); }
  }
  return w;
}
function number(g, look, i, up) {
  const a = -angleOf(i), c = colorOf(look, i), m = polar((MID + OUT) / 2, a); if (!up) g.poly(slice(a, MID, OUT, STEP / 2), { fill: c, stroke: look.edge, width: 0.9 });
  g.type(String(ORDER[i]), m, 17, { fill: i && i % 2 ? look.edge : look.plaster, weight: 600, rot: a + Math.PI / 2 });
}
/** The red ball, and its shadow on whatever lies under it. land goes from 0 (running round the slope at angle a) to 1 (at rest in the pocket at angle goal). On the way it crosses the numbers and hops from pocket to pocket. */
export function runner(w, look, a, goal, land) {
  const th = Math.atan2((1 - land) * Math.sin(a) + land * Math.sin(goal), (1 - land) * Math.cos(a) + land * Math.cos(goal)), q = part(land, 0.1, 0.6), r = 219 + (REST - 219) * q * q * (3 - 2 * q), low = part(-r, -MID, 9 - MID), hop = 5.5 * (1 - Math.cos((TAU * (th - goal)) / STEP));
  const z = (RING + R + 7 * part(r, OUT, 219)) * (1 - low) + (FLOOR + R + hop) * low, at = [...polar(r, th), z], floor = r > OUT ? z - R : r > MID ? RING : FLOOR, g = w.g, out = part(r, 163, OUT);
  w.decal([at[0] + SUN * (z - floor), at[1], floor + 0.2], [1, 0, 0], [0, -1, 0], () => g.ellipse([0, 0], R * Math.hypot(1, SUN), R, { fill: look.edge, alpha: 0.32 }), { layer: 1, nudge: -6 });
  return point(w, look, at, { layer: 3, floor: null, nudge: -out * (R * 1.2 + (z - RING) * Math.abs(w.eye[2])) });
}
/** One coin lying flat: quick to draw, so a tall stack stays light. gap (0 to 1) is how much of its thin slice has been cut out. */
export function chip(w, look, at, o = {}) {
  const { r = COIN, h = THICK, layer = 3, alpha: al = 1, top = true, floor, nudge = 0, gap = 0, dim = 0, under } = o, g = w.g, se = Math.abs(w.eye[2]), a = w.p(at), b = w.p([at[0], at[1], at[2] + h]), c = shade(look.brass, -0.26 * dim), ry = r * se;
  if (floor != null && at[2] - floor < 44) { const z = at[2] - floor; w.decal([at[0] + SUN * z, at[1], floor + 0.3], [1, 0, 0], [0, -1, 0], () => g.circle([SUN * h * 0.5, 0], r, { fill: look.edge, alpha: 0.3 * al * (1 - z / 44) }), { layer: Math.min(layer, 3), nudge: 6 }); }
  return w.paint([at[0], at[1], at[2] + h / 2], () => g.with({ alpha: al }, () => {
    const side = g.linear([a[0] - r, 0], [a[0] + r, 0], [[0, shade(c, -0.2)], [0.25, shade(c, 0.35)], [0.55, c], [1, shade(c, -0.42)]]);
    g.ellipse(a, r, ry, { fill: side, stroke: look.edge, width: 1.1 }).poly([[a[0] - r, a[1]], [a[0] + r, a[1]], [b[0] + r, b[1]], [b[0] - r, b[1]]], { fill: side });
    if (r / g.px > 26) g.line(range(26, (i) => { const q = 0.12 + (i / 25) * 2.9, x = a[0] + r * Math.cos(q), y = ry * Math.sin(q); return [[x, a[1] + y], [x, b[1] + y]]; }), { stroke: shade(c, -0.55), width: 0.8, alpha: 0.6 });
    g.line([[[a[0] - r, a[1]], [b[0] - r, b[1]]], [[a[0] + r, a[1]], [b[0] + r, b[1]]]], { stroke: look.edge, width: 1.1 }).ellipse(b, r, ry, { fill: top ? g.linear([b[0] - r, b[1] - ry], [b[0] + r, b[1] + ry], [[0, shade(c, 0.5)], [0.5, shade(c, 0.1)], [1, shade(c, -0.12)]]) : c, stroke: look.edge, width: 1 });
    if (top && r / g.px > 5) { g.ellipse(b, r * 0.8, ry * 0.8, { stroke: shade(c, -0.45), width: 0.9 }); if (r / g.px > 9) g.with({ at: b, scale: [1, se] }, () => g.type("1", [0, r * 0.06], r * 1.25, { fill: shade(c, -0.55), weight: 600 })); }
    if (gap) { const q = [Math.PI / 2 - (gap * STEP) / 2, Math.PI / 2 + (gap * STEP) / 2].map((v) => [b[0] + r * Math.cos(v), b[1] - ry * Math.sin(v)]); g.poly([b, q[0], q[1]], { fill: under ?? look.edge, stroke: look.edge, width: 1 }); }
  }), { layer, nudge });
}
/** A coin with a thin slice gone, or the slice itself: cut from angle a to angle b. */
export function pie(w, look, at, a, b, o = {}) {
  const n = Math.max(2, Math.ceil((b - a) / 0.22)), shape = [[0, 0], ...range(n + 1, (i) => polar(COIN, a + ((b - a) * i) / n))];
  return w.extrude({ shape, h: THICK, at, color: look.brass, gloss: 0.5, layer: 3, width: 1, ...o });
}
