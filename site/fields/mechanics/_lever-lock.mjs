// The lever lock's geometry, worked out once and used by every drawing of it.
// Page units in the lock's own plane: x right, y down, the key turns about [0, 0]. Depth runs away from you, from the front lever to the bolt.
import { TAU, add, clamp, dist, dot, hash, lerp, phase, polar, range, ring, sub, through, turn as spin, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { PUSH, pushOn } from "./parts.mjs";

const K = [0, 0], P = [-172, -95], S = [150, -95];       // the key, the levers' pivot, the post when the lock is locked
const POST = [9, 11], SPAN = [95, 134], SLACK = 1.7;     // half the post, the wall it has to cross, the play in the gap
const ARCH = (40 * Math.PI) / 180, REST = 40;            // the hollow under a lever: how wide it is, and how far above the key it hangs
export const STEPS = [56, 62, 49, 59, 52], BIT = 66, HALF = 4.6; // the key's steps from the front, its last step (which moves the bolt), half its thickness
const GAP = 26, AIR = 62, THICK = 10, THROW = 70;         // spacing of the levers, the same when they are drawn apart, their thickness, how far the bolt slides
const HORN = Math.sqrt(BIT * BIT - (THROW / 2) ** 2);    // how deep the notch in the bolt must be for that throw
const lift = STEPS.map((r) => (r - REST) / -P[0]);       // how far each lever must swing, in radians
const C = lift.map((a) => spin(K, a, P)), cut = [Math.sin(ARCH), Math.cos(ARCH)];

/** How far a lever swings when a step of height k points at angle a. The lever rests on the step and can't sink into it. */
function swing(i, k, a) {
  const tip = [-HALF, 0, HALF].map((d) => polar(k, a + d / k, K)), r = STEPS[i];
  const clear = (t) => tip.every((q) => { const u = sub(spin(q, t, P), C[i]), side = Math.atan2(u[0], -u[1]); return (Math.abs(side) <= ARCH ? Math.hypot(u[0], u[1]) : Math.abs(u[0]) * cut[0] - u[1] * cut[1]) <= r + 1e-6; });
  if (clear(0) || Math.sin(a) > 0.3) return 0;
  let lo = 0, hi = 0.3; for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (clear(m)) hi = m; else lo = m; } return hi;
}
/** Where the bolt is when the key has turned by t. The tip pushes one side of the notch until it swings clear of it. */
const slid = (t) => { const f = Math.PI - t - HALF / BIT; return f > Math.asin(THROW / 2 / BIT) ? 0 : f < -Math.asin(THROW / 2 / BIT) ? THROW : THROW / 2 - BIT * Math.sin(f); };
const HIT = S[0] - POST[0] - SPAN[1], STOP = Math.PI - HALF / BIT - Math.asin((THROW / 2 - HIT) / BIT); // the post meets the wall here
/** Everything the key does. off: how much too tall (or short) each step is. */
export function works({ turn, off = [] , n = 5 }) {
  const at = (t) => STEPS.map((r, i) => (4 - i < n - 0.02 ? swing(i, r + (off[i] ?? 0), Math.PI / 2 - t) : 0));
  const fits = at(STOP).every((a, i) => 4 - i >= n - 0.02 || Math.abs(a - lift[i]) * dist(P, S) < SLACK), t = fits ? turn : Math.min(turn, STOP);
  return { t, swings: at(t), slide: slid(t), fits, stop: STOP };
}

// ---- Shapes, with the lever at rest
/** The window in lever i, with its gap. */
const windowOf = (i) => { const h = POST[1] + SLACK, c = [[SPAN[0], -h], [SPAN[1], -h], [SPAN[1], h], [SPAN[0], h]].map(([x, y]) => spin([x, S[1] + y], lift[i], P)), T = S[1] - POST[1] - 1, B = -21, L = 57, R = 172; return { hole: [[L, T], [SPAN[0], T], c[0], c[1], [SPAN[1], T], [R, T], [R, B], [SPAN[1], B], c[2], c[3], [SPAN[0], B], [L, B]], gap: c }; };
const outline = (i) => {
  const r = STEPS[i], c = C[i], arc = range(19, (k) => polar(r, -Math.PI / 2 - ARCH + (2 * ARCH * k) / 18, c)), a = arc[0], b = arc[18], foot = (q, s, y) => [q[0] + (s * (y - q[1]) * cut[1]) / cut[0], y];
  return [...range(15, (k) => polar(23, Math.PI * 0.62 + (Math.PI * 0.86 * k) / 14, P)), [-120, -121], [-20, -131], ...range(6, (k) => polar(12, -Math.PI / 2 + (Math.PI / 2) * (k / 5), [181, -121])), ...range(6, (k) => polar(12, (Math.PI / 2) * (k / 5), [181, -10])), foot(b, 1, 2), ...arc.toReversed(), foot(a, -1, -14), [a[0] - 34, -19], [-92, -30], [-112, -52]];
};
const LEVERS = STEPS.map((_, i) => ({ body: outline(i), ...windowOf(i) }));
const FRAME = [[-218, -166], [204, -166], [204, 98], [-218, 98]];

/** A straight bar along the depth: a flat convex shape (page units) from depth y0 (near) to y1. cap closes the near end, tail outlines the far one. */
export function bar(w, look, pts, y0, y1, { color, layer, cap = false, tail = false, alpha: al = 1, gloss = 0.2, width = 1.1 }) {
  return w.paint([0, y0, 0], () => w.g.with({ alpha: al }, () => {
    const at = (q, y) => w.p([q[0], y, -q[1]]), m = pts.reduce((a, q) => add(a, q, 1 / pts.length), [0, 0]), pen = { stroke: look.edge, width }, N = pts.length;
    const seen = pts.map((q, i) => { const e = pts[(i + 1) % N], d = unit(sub(e, q)); let n = [d[1], -d[0]]; if (n[0] * (q[0] - m[0]) + n[1] * (q[1] - m[1]) < 0) n = [-n[0], -n[1]]; return { n: [n[0], 0, -n[1]], on: w.faces([n[0], 0, -n[1]]) }; });
    if (y1 - y0 > 0.1) seen.forEach((s, i) => { if (!s.on) return; const c = w.tone(s.n, color, gloss), a = pts[i], b = pts[(i + 1) % N]; w.g.poly([at(a, y0), at(b, y0), at(b, y1), at(a, y1)], { fill: c, stroke: c, width: 0.6 }); if (tail) w.g.line([at(a, y1), at(b, y1)], pen); });
    seen.forEach((s, i) => { const j = seen[(i + N - 1) % N]; if (y1 - y0 > 0.1 && (s.on !== j.on || (s.on && s.n[0] * j.n[0] + s.n[2] * j.n[2] < 0.8))) w.g.line([at(pts[i], y0), at(pts[i], y1)], pen); });
    if (cap) w.g.poly(pts.map((q) => at(q, y0)), { fill: w.tone([0, -1, 0], color, gloss), ...pen });
  }), { layer });
}

/** A round bar along the depth, from y0 (near) to y1, around the point c. cap closes the near end, foot draws the seam where it stands on something. */
export function round(w, look, y0, y1, { layer, cap, foot, c = [0, 0], r = 10, color = look.steel, width = 1.1 }) {
  const { g } = w; return w.paint([0, y0, 0], () => {
    const at = (q, y) => w.p([q[0], y, -q[1]]), O = w.p([0, 0, 0]), ex = sub(w.p([1, 0, 0]), O), ey = sub(w.p([0, 0, -1]), O), A = at(c, y0), B = at(c, y1), arc = (y, b0, b1) => range(21, (i) => at(polar(r, lerp(b0, b1, i / 20), c), y));
    if (dist(A, B) > 0.5) {
      const u = unit(sub(B, A)), v = u[0] > 0 ? [u[1], -u[0]] : [-u[1], u[0]], top = Math.atan2(dot(ey, v), dot(ex, v)), turn = dot(ey, u) * Math.cos(top) - dot(ex, u) * Math.sin(top) > 0 ? Math.PI : -Math.PI, wide = r * Math.hypot(dot(ex, v), dot(ey, v));
      const far = arc(y1, top, top + turn), near = arc(y0, top + turn, top + 2 * turn);
      g.poly([...far, ...near], { fill: g.linear(add(A, v, wide), add(A, v, -wide), [[0, shade(color, 0.1)], [0.28, shade(color, 0.5)], [0.6, color], [1, shade(color, -0.42)]]) });
      g.line([foot ? [near[20], ...far, near[0]] : [near[20], far[0]], ...(foot ? [] : [[far[20], near[0]]])], { stroke: look.edge, width, cap: "butt" });
    }
    if (cap) g.poly(arc(y0, 0, TAU), { fill: w.tone([0, -1, 0], color, 0.3), stroke: look.edge, width });
  }, { layer });
}

/** Paints the lock. o: { m: works(...), n: how many levers are in, off, box, door, push, shove, path, air: drawn apart along the post, sawn: cut through at the last lever }
 *  Nothing fades in. The door (door) slides in from the right, the case (box) comes up from behind and closes around the works, and each
 *  lever (n) comes down in front of the post and slides back along it. The front of the key (sawn) slides out towards us and off the page. Door and case are home by the time their number is a half. */
export function leverLock(w, look, o) {
  const { m, n = 5, off = [], door = 0, box = 1 } = o, { g } = w, G = lerp(GAP, AIR, phase(o.air ?? 0, 0.5, 1)), BOLT = 5 * G - 2, back = BOLT + 24, bolt = shade(look.steel, -0.05), a = Math.PI / 2 - m.t, x3 = ([x, y], d) => [x, d, -y];
  const far = 2600 * (1 - phase(box, 0, 0.5)), home = 1 - clamp(far / 260), small = w.g.env?.tall, X = (small ? 1000 : 1700) * (1 - phase(door, 0.2, 0.5)), below = w.eye[2] < 0;
  const layerAt = (y) => 8 - (2 * y) / G; // a thing at depth y is painted between the levers in front of it and those behind
  const slab = (shape, y0, h, p) => w.extrude({ at: [0, y0, 0], axis: "y", h, shape, ...p }), at = (q, y) => w.p(x3(q, y)), dark = shade(look.iron, -0.85);
  // the door frame, sawn open where the bolt goes in, and the case
  if (door > 0.2) { // a phone sees less of the door, so there it is shorter and has less far to go
    const post = [[240, -900], [1100, -900], [1100, 900], [240, 900], [240, -38], [316, -38], [316, -132], [240, -132]], west = small ? -520 : -900, board = [[west, -900], [226, -900], [226, 900], [west, 900]];
    const grain = (x0, n, gap, seed) => range(n, (i) => through(range(11, (k) => [x0 + i * gap + 7 * hash(i, seed) + 5 * Math.sin(k * 0.9 + i * 0.35), -900 + k * 180]), 5));
    const on = (y, clip, fn, layer) => w.decal([X, y, 0], [1, 0, 0], [0, 0, -1], () => g.with({ clip }, fn), { layer }), move = (q) => q.map(([x, y]) => [x + X, y]);
    slab(move(board), back + 8, 60, { color: look.wood, top: shade(look.wood, -0.06), layer: -3 });
    on(back + 8, board, () => { g.line(grain(-1300, 85, 18, 3), { stroke: shade(look.wood, -0.36), width: 0.9, alpha: 0.6 }); for (const x of [-860, -560, -260, 40]) g.line([[x, -900], [x, 900]], { stroke: shade(look.wood, -0.6), thick: 5 }).line([[x + 5, -900], [x + 5, 900]], { stroke: shade(look.wood, 0.3), thick: 1.6, alpha: 0.7 }); g.poly([[-250, -160], [236, -160], [236, 128], [-250, 128]], { fill: shade(look.wood, -0.7), alpha: 0.5 * home * (1 - clamp(X / 90)) }); }, -2.95);
    slab(move([[236, -140], [330, -140], [330, -30], [236, -30]]), BOLT + 34, 4, { color: shade(look.wood, -0.72), layer: -2.94 });
    slab(move(post), BOLT - 2, 36, { color: look.wood, top: shade(look.wood, 0.1), side: shade(look.wood, -0.3), layer: -2.92 });
    on(BOLT - 2, post, () => g.line(grain(240, 50, 16, 8), { stroke: shade(look.wood, -0.3), width: 0.9, alpha: 0.6 }), -2.9);
  }
  if (far < 2599) {
    const wall = (at, size, layer) => w.box({ at: [at[0], back / 2 + far, at[1]], size: [size[0], back + 24, size[1]], color: look.iron, layer }), front = Math.max(-1.75, layerAt(far - 12));
    slab(FRAME, back + far, 8, { color: look.iron, top: shade(look.iron, -0.34), layer: -2 });
    wall([-7, -112], [below ? 450 : 422, 14], below ? front : -1.9); wall([-225, -112], [14, 292], -1.8); wall([-7, 166], [below ? 422 : 450, 14], below ? -1.9 : front); wall([211, -112], [14, 292], front + 0.01);
    for (const q of [[-206, -154], [-206, 86], [192, 86]]) w.cylinder({ at: x3(q, back - 8 + far), axis: "y", r: 8, h: 6, n: 24, color: look.steel, layer: -1.7 });
  }
  // the bolt: a tail with a notch, and a head that comes out of the case
  const s = -m.slide, notch = [[THROW / 2 + 2 * HALF + 2.5, -HORN], [THROW / 2 + 2 * HALF + 2.5, -BIT - 6], [THROW / 2 - 0.5, -BIT - 6], [THROW / 2 - 0.5, -HORN]];
  slab([[-104, -122], [232, -122], [232, -46], [186, -46], [176, -HORN], ...notch, [-104, -HORN]].map(([x, y]) => [x + s, y]), BOLT, 20, { color: bolt, top: shade(look.steel, -0.3), layer: -1 });
  const neck = far < BOLT ? Math.max(218, 230 + s) : 230 + s, head = [[neck, -124], [300 + s, -124], [303 + s, -121], [303 + s, -47], [300 + s, -44], [neck, -44]];
  slab(head, BOLT, 26, { color: look.steel, gloss: 0.3, layer: 20.4 });
  w.line([[[neck + 6, BOLT - 0.2, 118], [296 + s, BOLT - 0.2, 118]]], { stroke: shade(look.steel, 0.6), width: 1.2, layer: 20.5 });
  if (o.push > 0) pushOn(w, look, [0, BOLT + 2, 0], { from: [303, -84], to: [303 + s, -84], width: PUSH * 58 / BIT, alpha: o.push, layer: 20.3 });
  if (o.shove > 0) pushOn(w, look, [0, BOLT - 3, 0], { from: [S[0] + POST[0], S[1]], to: [S[0] + POST[0] + s, S[1]], width: PUSH * 58 / BIT, alpha: o.shove, layer: -0.65 });

  const rod = (y0, y1, layer, o) => round(w, look, y0, y1, { r: 11, layer, ...o });
  // the key, in slices: shank and step together, whichever of them faces us last
  const dir = [Math.cos(a), Math.sin(a)], nn = [-dir[1], dir[0]], toward = w.faces([dir[0], 0, -dir[1]]), base = toward ? 10.2 : 4, flag = (k) => [[base, -HALF], [k - 0.6, -HALF], [k, 0], [k - 0.6, HALF], [base, HALF]].map(([u, v]) => [dir[0] * u + nn[0] * v, dir[1] * u + nn[1] * v]);
  const step = (i) => (i < 5 ? STEPS[i] + (off[i] ?? 0) : BIT), slice = (i, y0, y1, layer, cap) => { rod(y0, y1, layer + (toward ? 0 : 0.02)); bar(w, look, flag(step(i)), y0, y1, { color: look.steel, layer: layer + 0.01, cap, tail: i === 5 }); };
  slice(5, 5 * G - 8, BOLT + 20, -0.8, true); rod(BOLT + 20, BOLT + 26, -0.85, { foot: true });
  const sawn = o.sawn ?? 0, D = 2400 * phase(sawn, 0, 0.5) ** 1.5, whole = sawn < 0.5, ahead = (2 * D) / G; // how far the front of the key has gone
  // where each lever is: home at its own depth, or on its way in
  const on = range(5, (i) => clamp(n - (4 - i))), front = on.map((k, i) => lerp(-64, i * G, phase(k, 0.42, 1))), rise = on.map((k) => -1000 * (1 - phase(k, 0, 0.5)) ** 1.5);
  // the post and the levers' pivot, painted in lengths that run from one lever to the next
  const post = [[-POST[0], -POST[1]], [POST[0], -POST[1]], [POST[0], POST[1]], [-POST[0], POST[1]]].map(([x, y]) => [S[0] + s + x, S[1] + y]), pale = shade(look.steel, 0.5);
  for (const [end, tip, draw] of [[BOLT, -15, (y0, y1, layer, cap, tail) => bar(w, look, post, y0, y1, { color: pale, layer, cap, tail })], [back, -10, (y0, y1, layer, cap) => rod(y0, y1, layer - 0.05, { cap, foot: true, c: P, r: 12 })]]) {
    const stops = [end, ...front.filter((y, i) => on[i] > 0 && y > tip).toReversed(), tip];
    for (let k = 1; k < stops.length; k++) draw(stops[k], stops[k - 1], k > 1 ? layerAt(stops[k - 1]) + 0.6 : -0.6, k === stops.length - 1, k === 1);
  }
  for (let i = 4; i >= 0; i--) {
    const y = i * G, L = layerAt(y);
    if (i === 4) { slice(i, y, y + G - 8, L); slice(i, y - 8, y, L + 0.5, true); if (sawn > 0) section(w, look, flag(step(i)), dir, y - 8.2, L + 0.51); }
    else if (whole) { slice(i, y - D, y - D + G - 8, L + ahead); slice(i, y - D - 8, y - D, L + ahead + 0.5, true); }
    if ((off[i] ?? 0) < -0.5) { const miss = flag(STEPS[i]), had = flag(step(i)), f = [had[1], miss[1], miss[2], miss[3], had[3]].map((q) => at(q, y - 8)); // the metal this step is missing
      w.paint([0, y - 9, 0], () => g.poly(f, { fill: look.cream, alpha: 0.9 }).line(f, { stroke: look.edge, width: 1.5, dash: [4, 3] }), { layer: L + 0.52 }); }
    if (!on[i]) continue;
    const place = (q) => add(spin(q, -m.swings[i], P), [0, rise[i]]), [body, hole, gap] = [LEVERS[i].body, LEVERS[i].hole, LEVERS[i].gap].map((q) => q.map(place)), eye = ring(place(P), 12.2, 28), skin = [body, hole, eye];
    const tone = shade(look.bronze, [0.2, 0.04, 0.24, -0.02, 0.12][i]), lay = layerAt(front[i]), gone = y - front[i];
    // its shadow, on the case and on the lever behind it: the wider the space between them, the further it falls
    const cast = (clip, d, alpha, layer, gap) => alpha > 0.01 && w.decal([0, d, 0], [1, 0, 0], [0, 0, -1], () => g.with({ clip, rule: "evenodd" }, () => g.with({ at: [gap * 0.44, gap * 0.62] }, () => g.poly(skin, { fill: dark, alpha: alpha / (1 + gap / 60), rule: "evenodd" }))), { layer });
    cast([FRAME], y + THICK, 0.52 * home, L + 0.25, 16 + gone); if (i < 4) cast([LEVERS[i + 1].body, LEVERS[i + 1].hole].map((r) => r.map((q) => spin(q, -m.swings[i + 1], P))), y + G, 0.6 * (1 - home), layerAt(y + G) + 0.4, G - THICK + gone);
    const leaf = through([[-100, -122], [-68, -140], [-10, -156], [36, -159]].map((q, k) => (k < 2 ? place(q) : add(q, [0, rise[i]]))), 8).map((q) => at(q, front[i] + 5)); // the spring that presses it down
    w.paint([0, front[i], 0], () => g.line(leaf, { stroke: look.edge, width: 4.4 }).line(leaf, { stroke: look.steel, width: 2.4 }), { layer: lay + 0.2 });
    slab(body, front[i], THICK, { holes: [hole, eye], color: tone, side: shade(look.bronze, -0.08), gloss: 0.15, width: 1.2, layer: lay + 0.3 });
    w.decal([0, front[i], 0], [1, 0, 0], [0, 0, -1], () => {
      g.with({ clip: skin, rule: "evenodd" }, () => { for (const [x, wide, k] of [[-150, 34, 0.5], [-96, 12, 0.4], [40, 60, 0.42], [122, 16, 0.34]]) g.poly([[x, -190], [x + wide, -190], [x + wide - 110, 60], [x - 110, 60]].map((q) => add(q, [i * 23, rise[i]])), { fill: shade(tone, k), alpha: 0.42 }); });
      g.line([...body, body[0]].map((q) => add(q, [1.6, 2])), { stroke: shade(tone, 0.6), width: 1, alpha: 0.55 });
      g.line([[gap[0], gap[1]], [gap[3], gap[2]]], { stroke: look.cream, thick: 3.4, cap: "butt" }); }, { layer: lay + 0.35 });
  }
  if (o.path > 0) w.decal([0, -16, 0], [1, 0, 0], [0, 0, -1], () => g.line([-1, 1].map((k) => [[S[0] + s - POST[0], S[1] + k * POST[1]], [S[0] - THROW * o.path - POST[0], S[1] + k * POST[1]]]), { stroke: look.cream, width: 2, dash: [6, 5], cap: "butt" }), { layer: 9.4 });
  // the rest of the key: a round shank, a collar and a ring to hold
  if (!whole) return;
  const b = a + Math.PI, oval = (rx, ry) => range(44, (i) => [-206 + rx * Math.cos((i / 44) * TAU), ry * Math.sin((i / 44) * TAU)]);
  w.extrude({ at: [-5.5 * Math.sin(b), -D, -5.5 * Math.cos(b)], shape: oval(52, 58), holes: [oval(29, 34)], h: 11, turn: [["z", 90], ["y", (b * 180) / Math.PI]], smooth: true, color: look.steel, gloss: 0.4, layer: 30 + ahead });
  rod(-62 - D, -8 - D, 9.8 + ahead); rod(-150 - D, -62 - D, 14 + ahead); w.cylinder({ at: [0, -156 - D, 0], axis: "y", r: 16, h: 13, n: 40, color: look.steel, gloss: 0.4, layer: 30.5 + ahead });
}
/** The key cut straight through: shank and step are one piece of steel, so one hatching runs over both. */
function section(w, look, step, dir, y, layer) {
  const { g } = w, fill = mix(w.tone([0, -1, 0], look.steel, 0.3), look.steel, 0.5), n = [-dir[1], dir[0]], join = [[5, -HALF + 0.35], [12, -HALF + 0.35], [12, HALF - 0.35], [5, HALF - 0.35]].map(([u, v]) => [dir[0] * u + n[0] * v, dir[1] * u + n[1] * v]);
  w.decal([0, y, 0], [1, 0, 0], [0, 0, -1], () => { const pen = { stroke: look.edge, width: 1.3 }, cut = { gap: 3.4, slope: 1, stroke: shade(look.steel, -0.45), width: 0.9, alpha: 0.8 }; g.poly(step, { fill, ...pen }).circle([0, 0], 11, { fill, ...pen }).poly(join, { fill }); g.hatch(ring([0, 0], 11, 40), cut); g.hatch(step.map((q) => add(q, dir, Math.max(0, 11 - dot(q, dir)))), cut); }, { layer });
}
/** A point on the key's ring, for the grip. */
export const bowPoint = (t) => { const a = Math.PI / 2 - t; return [58 * Math.cos(a), -206, -58 * Math.sin(a)]; };
