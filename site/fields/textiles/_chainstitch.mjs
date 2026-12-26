// A flour sack sewn shut with one thread, and the row of loops along its top. The row runs on past both edges of the sack, as it does when a machine sews one sack after another.
// The seam is y = 0. Loop k comes up at x = k P: loops 0 to LAST through the cloth, the others in the air. z below 0 is behind the cloth, above 0 in front of it.
import { TAU, add, clamp, dist, hash, lerp, phase, polar, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { R, bend, cloth, dusk, long, yarn, yarns } from "./parts.mjs";

export const P = 56, K0 = -3, LAST = 12, N = 16, TIP = P + 12, X0 = -36, X1 = 716, TOP = -46, FLOOR = 842; // step from loop to loop, the first loop, the last one in the cloth, where the row ends, how far a loop reaches, the sack
const D = R * 1.7, W = 17.5;
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const memo = (f, max = 90) => { const m = new Map(); return (...a) => { const k = a.join(); if (!m.has(k)) { if (m.size > max) m.clear(); m.set(k, f(...a)); } return m.get(k); }; };

// ---- the thread
/** Loop k, g of the way up (0 to 1), c: how hard it is pulled tight. From its hole out along one side, around the end and back along the other. */
function loop(k, g = 1, c = 0) {
  const x = k * P, L = lerp(5, TIP - 3 * c, g), w = lerp(R * 0.95, lerp(W, 9.6, c), smooth(g * 1.25)), b = R * 0.93, up = 2.3 * R;
  const side = [[0, b, 0.5], [Math.min(7, 0.2 * L), b * 1.08, up], [Math.min(0.3 * L, 20), lerp(b, w, 0.52), up * 0.85], [0.52 * L, w * 0.93, R], [0.76 * L, w, R * 0.6], [0.93 * L, w * 0.72, R * 0.55]];
  return [...side.map(([u, v, z]) => [x + u, -v, z]), [x + L, 0, R * 0.55], ...side.reverse().map(([u, v, z]) => [x + u, v, z])];
}
/** Past an edge of the sack the row hangs, or lies along the pull: l and r turn the two loose tails, in radians, down from straight out. */
function tail(p, l, r) {
  const right = p[0] > X1, s = right ? p[0] - X1 : X0 - p[0], th = right ? r : l; if (s <= 0 || Math.abs(th) < 1e-3) return p;
  const arc = 54, f = Math.min(s, arc), a = (th * f) / arc, x = (arc / th) * Math.sin(a) + (s - f) * Math.cos(th) - p[1] * Math.sin(a), y = (arc / th) * (1 - Math.cos(a)) + (s - f) * Math.sin(th) + p[1] * Math.cos(a);
  return [right ? X1 + x : X0 - x, y, p[2]];
}
const DOWN = rad(87), XS = K0 * P - 34, lean = (c, tall) => lerp(DOWN, rad(tall ? 60 : 2), smooth(c)); // how a tail hangs, where the loose end at the start begins, how far it is pulled out to the side
const loose = (c, far) => range(6, (i) => { const u = i / 5; return [XS - u * lerp(84, 420, far), 5 * Math.sin(u * 5.2) * (1 - c), -D]; });
/** Where the loose end at the start of the row is: c from hanging (0) to pulled straight out (1). */
export const startEnd = (c, tall) => tail(loose(c, 0)[5], lean(c, tall), 0);
/** From the loose start through all loops up to n, complete. */
const start = memo((n, c, far, l, r) => {
  const pts = loose(c, far).reverse(); for (let k = K0; k < n; k++) pts.push(...before(k), ...loop(k, 1, k === K0 ? c : 0), ...after(k));
  return pts.map((p) => tail(p, l, r));
});
const before = (k) => [[k * P - 15, 0, -D], [k * P - 6, -2.4, -R * 0.12]], after = (k) => [[k * P - 4.8, 5, -R * 0.5], [k * P - 7.2, 1.6, -R * 1.2], [k * P - 3, -1.2, -D], [k * P + 8, -0.4, -D]]; // it bends back under itself
const each = long(bend(loop(3), 7)) + P + 2 * D; // thread in one stitch: the loop, and the step to the next one behind the cloth
export const PER = each / P;                      // thread for each length of seam

/** Where the hand holds the end in the last picture. */
export const grip = (q, tall) => { const t = (N - q) / N; return tall ? [lerp(872, 806, t), lerp(-196, -520, t)] : polar(lerp(264, 240, t), rad(lerp(-14, -66, t)), [X1, 0]); };
/** Everything the last loop's thread does behind it. s: { q, feed, pull, hold }, r: how the tail is turned */
function behind(s, r, tall) {
  const m = Math.max(K0, Math.ceil(s.q - 1e-6) - 1), g = clamp(s.q - m), h = tail([m * P + 12, 0, -D], 0, r), n = 12;
  const far = [s.q * P + 860, -640], G = grip(s.q, tall), H = [lerp(far[0], G[0], s.hold), lerp(far[1], G[1], s.hold), -D], slack = 1 - smooth((1 - g) / 0.3), through = m < N - 1 + s.feed ? 1 : 0;
  const C = lerp2(lerp2(h, H, P / dist(h, H)), tail([(m + 1) * P + 12, 0], 0, r), slack * through), straight = range(n + 1, (i) => (i < 4 ? lerp2(h, C, i / 4) : lerp2(C, H, (i - 4) / (n - 4)))); // the thread that made the loop now gone still lies where it was, and draws straight
  const rest = s.feed > 0.5 ? range(n + 1, (i) => { const x = (i / n) ** 1.3 * 420; return [h[0] + x, h[1] + 0.3 * x + 0.00036 * x * x]; }) : range(n + 1, (i) => { const u = i / n; return tail([m * P + 12 + 90 * u, 6 * Math.sin(u * 5), -D], 0, r); }), t = phase(s.pull, 0, 0.52); // the thread still to come from the spool, or a short cut end
  return { m, g, out: straight.map((p, i) => [lerp(rest[i][0], p[0], t), lerp(rest[i][1], p[1], t), -D]), H };
}

/** The thread in stretches, so that a loop can be red. Every stretch begins and ends behind the foot of a loop, where the change of color is hidden. marks: [[loop, how red], ...] */
function dyed(pts, marks, look) {
  const spot = (k) => (6 + 19 * (k - K0) + 18) * 7, red = new Map(marks), cuts = [...new Set([0, ...marks.flatMap(([k]) => [spot(k - 1), Math.min(spot(k), pts.length - 1)]), pts.length - 1])].sort((a, b) => a - b);
  let run = 0; return cuts.slice(0, -1).map((from, i) => {
    const part = pts.slice(from, cuts[i + 1] + 1), k = [...red.keys()].find((k) => spot(k - 1) === from), start = run; for (let j = 1; j < part.length; j++) run += dist(part[j], part[j - 1]);
    return { fuzz: 0, pts: part, start, color: k === undefined ? look.yarn : mix(look.yarn, look.madder, red.get(k)) };
  });
}

// ---- the hook
/** A steel hook holding a thread at `at`. dir: the way its handle points. part: "head" under the thread it holds, "shaft" over everything. */
function hook(g, look, at, dir, part) {
  const S = look.steel, r = 6.4, steel = g.linear([0, -r], [0, r], [[0, shade(S, 0.35)], [0.3, shade(S, 0.8)], [0.52, S], [1, shade(S, -0.55)]]);
  g.with({ at, rot: Math.atan2(dir[1], dir[0]) }, () => {
    if (part === "shaft") {
      const L = 900, tube = [[R * 0.8, -4.4], [18, -r], [L, -r * 1.5], [L, r * 1.5], [18, r], [R * 0.8, 4.4]];
      return g.poly(tube, { fill: steel, stroke: look.edge, width: 1.4 }).line([[20, -r * 0.36], [L, -r * 0.55]], { stroke: shade(S, 0.95), thick: 1.3, alpha: 0.8 });
    }
    const nose = [[R, -4.4], [-6, -4.6], [-10, -6.4], [-18, -5.9], [-25, -3.4], [-28, 0], [-25, 3.4], [-18, 5.9], [-10, 6.4], [-6, 4.6], [R, 4.4]];
    g.poly(nose, { fill: steel, stroke: look.edge, width: 1.4 }).poly([[R, -3.6], [-6.4, -4], [-11, 0], [-6.4, 4], [R, 3.6]], { fill: shade(S, -0.62), alpha: 0.85 }).line([[-24, -1.6], [-12, -3]], { stroke: shade(S, 0.95), thick: 1.2, alpha: 0.9 });
  });
}

// ---- the sack
const mid = (X0 + X1) / 2, half = (X1 - X0) / 2, belly = (y) => 1 + 0.045 * Math.sin(Math.PI * clamp((y - TOP) / (FLOOR - TOP))) - 0.05 * smooth((y - 720) / 120);
/** How far the front edge has fallen at x when the seam holds only up to `hold`. */
const fallen = (x, hold) => { const t = clamp((x - hold) / (X1 - hold)), deep = 178 * smooth((X1 - hold) / 560); return deep * (0.86 * Math.sin(Math.PI * t ** 0.85) + 0.3 * smooth(t)) * smooth(t * 2.4); };
const drape = (hold) => (x, y) => { const f = fallen(x, hold) * (1 - smooth((y - TOP) / 330)); return [mid + (x - mid) * belly(y), y + f]; };
const outline = (at) => [...range(101, (i) => at(lerp(X0, X1, i / 100), TOP)), ...range(20, (i) => at(X1, lerp(TOP, FLOOR - 26, (i + 1) / 20))), ...range(21, (i) => { const u = i / 20, x = lerp(X1 - 6, X0 + 6, u); return [mid + (x - mid) * 0.957, FLOOR - 8 + 10 * Math.sin(Math.PI * u) - 16 * Math.exp(-((Math.min(u, 1 - u) / 0.05) ** 2))]; }), ...range(20, (i) => at(X0, lerp(FLOOR - 26, TOP, (i + 1) / 20)))];
function wheat(g, look, x, y, size) { // an ear of wheat, printed
  const o = { fill: look.madder }, grain = (at, rot, k = 1) => g.with({ at, rot, scale: k }, () => g.poly([[0, 0], [9, -9], [11, -24], [0, -44], [-11, -24], [-9, -9]], o));
  g.with({ at: [x, y], scale: size }, () => { g.line([[0, 110], [0, -60]], { stroke: look.madder, thick: 5 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) grain([s * 5, 34 - i * 27], s * 0.52, 1 - i * 0.05); grain([0, -92], 0, 0.95); g.line([-2, -1, 0, 1, 2].map((s) => [[s * 5, -112 + Math.abs(s) * 12], [s * 17, -178 + Math.abs(s) * 9]]), { stroke: look.madder, thick: 2.2 }); });
}
/** What stands behind the seam: the back of the sack, the flour in it. Only seen where the seam has let go. */
function inside(g, look, hold) {
  const at = drape(hold), open = fallen(lerp(hold, X1, 0.6), hold); if (open < 2) return;
  const front = range(101, (i) => at(lerp(X0, X1, i / 100), TOP)), rear = range(41, (i) => { const x = lerp(X0, X1, i / 40); return [x, TOP + 0.09 * fallen(x, hold) - 5 * Math.sin((Math.PI * (x - X0)) / (X1 - X0))]; }), mouth = [...rear, ...front.reverse()], c = look.linen, low = TOP + open + 20;
  cloth(g, look, { cols: 67, rows: 22, map: (u, v) => [X0 + (u / 67) * (X1 - X0), TOP - 6 + v * 11.2], clip: mouth, warp: dusk(look, c, 0.34), detail: 30, fine: 0.5 });
  g.with({ clip: mouth }, () => {
    g.poly(mouth, { fill: g.linear([0, TOP - 6], [0, low], [[0, alpha(look.shadow, 0.05)], [0.5, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0.6)]]) });
    const heap = range(50, (i) => { const u = i / 49, x = lerp(X0 + 8, X1 - 4, u); return [x, 62 - 34 * Math.sin(Math.PI * u) ** 0.8 - 7 * Math.sin(u * 9.4 + 1) - 3 * Math.sin(u * 23)]; }), F = shade(look.wool, 0.55);
    g.poly([...heap, [X1, 400], [X0, 400]], { fill: g.linear([X0, 0], [X1, 60], [[0, F], [0.6, F], [1, dusk(look, F, 0.22)]]) }).line(heap, { stroke: dusk(look, F, 0.5), width: 1.2 });
    for (let i = 0; i < 90; i++) { const u = hash(i, 3), x = lerp(X0 + 20, X1 - 20, u); g.circle([x, 44 + 90 * hash(i, 8)], 1 + 1.6 * hash(i, 5), { fill: dusk(look, F, 0.3), alpha: 0.35 }); }
    g.line(front.map(([x, y]) => [x, y - 9]), { stroke: look.shadow, thick: 24, alpha: 0.14 });
  });
  g.line([...rear, at(X1, TOP)], { stroke: look.edge, width: 1.4 });
}
function front(g, look, hold, low, woven) { // low: how far down the reader sees
  const at = drape(hold), rim = outline(at), c = look.linen, open = fallen(lerp(hold, X1, 0.6), hold), cols = 67, rows = 79;
  cloth(g, look, { cols, rows, map: (u, v) => at(X0 + (u / cols) * (X1 - X0), TOP + (v / rows) * (FLOOR + 4 - TOP)), clip: low < 780 ? undefined : rim, warp: c, detail: woven, fine: 0.5 });
    if (low > 140) g.with({ blend: "multiply", alpha: 0.9 }, () => { wheat(g, look, mid, 330, 0.98); g.type("FLOUR", [mid, 552], 196, { fill: look.madder, weight: 600, track: 10 }).line([[[mid - 296, 672], [mid - 84, 672]], [[mid + 84, 672], [mid + 296, 672]]], { stroke: look.madder, thick: 5 }).type("10 KG", [mid, 675], 46, { fill: look.madder, weight: 600, track: 3 }); });
    // round the sack, and let the seam pull it into small folds
    g.poly(rim, { fill: g.linear([X0 - 20, 0], [X1 + 20, 0], [[0, alpha(look.shadow, 0.24)], [0.1, alpha(look.shadow, 0.04)], [0.3, alpha(look.shadow, 0)], [0.66, alpha(look.shadow, 0.07)], [0.92, alpha(look.shadow, 0.34)], [1, alpha(look.shadow, 0.5)]]) });
    if (low > 540) g.poly(rim, { fill: g.linear([0, 560], [0, FLOOR], [[0, alpha(look.shadow, 0)], [0.8, alpha(look.shadow, 0.2)], [1, alpha(look.shadow, 0.46)]]) });
    const fold = (a, b, w, k) => { const d = unit(sub(b, a)), n = [-d[1], d[0]], m = lerp2(a, b, 0.35); for (const [s, col] of [[1, look.shadow], [-1, shade(c, 0.75)]]) for (let i = 1; i <= 4; i++) g.poly([a, add(lerp2(a, m, 0.5), n, w * s * i * 0.17), add(m, n, w * s * i * 0.25), add(lerp2(m, b, 0.5), n, w * s * i * 0.15), b], { fill: g.linear(a, b, [[0, alpha(col, k * 0.34)], [1, alpha(col, 0)]]) }); };
    for (let k = 0; k <= LAST; k++) { const x = k * P + (k ? -8 : 6), held = x < hold + 8 ? 1 : 0.35, a = at(x, 8), len = 90 + 130 * hash(k, 2); fold(a, at(x + 26 * (hash(k, 6) - 0.5), 8 + len), 9, 0.36 * held); }
    if (open > 4) for (let i = 0; i < 5; i++) { const a = at(hold + 6, -6 + i * 7), e = at(lerp(hold, X1, 0.32 + i * 0.13), 40 + i * 62); fold(a, e, 11, 0.4 * smooth(open / 90)); }
    if (low > 600) for (const [a, b, w] of [[[X0 + 14, FLOOR - 30], [X0 + 170, FLOOR - 190], 20], [[X0 + 40, FLOOR - 14], [X0 + 250, FLOOR - 96], 15], [[X1 - 14, FLOOR - 30], [X1 - 180, FLOOR - 200], 20], [[X1 - 40, FLOOR - 14], [X1 - 260, FLOOR - 90], 15]]) fold(a, b, w, 0.3);
    const lip = range(101, (i) => at(lerp(X0, X1, i / 100), TOP)); g.line(lip.map(([x, y]) => [x, y + 5]), { stroke: look.shadow, thick: 4, alpha: 0.14 }).line(lip.map(([x, y]) => [x, y + 1.4]), { stroke: shade(c, 0.6), thick: 2, alpha: 0.75 });
    for (let k = 0; k <= LAST; k++) { const p = at(k * P, 0); g.ellipse([p[0] - 1.6, p[1]], 8.6, 13.4, { fill: dusk(look, c, 0.7), alpha: 0.6 }).ellipse([p[0] - 1.6, p[1]], 7.6, 12.2, { fill: mix(look.edge, look.shadow, 0.45) }); }
  g.poly(rim, { stroke: look.edge, width: 1.5 });
}

// ---- the whole picture
/** s: { q loops standing, hook (1 in the loop, 0 drawn back off the page), feed (the thread runs on to a spool), pull (the end hangs or is pulled), tug (the last loop slips out),
 *  one, red (0 to 1: how red the first loop in the cloth is, and the last loop of the row),
 *  hold (0 pulled from off the page, 1 held in the picture), cinch, far (the start is pulled from off the page) }. hang: how much the tails hang, low: how far down the reader sees */
export function sack(g, look, s0, { hang, low, woven, tall }) {
  const s = { ...s0, q: s0.q - 0.5 * phase(s0.tug, 0.5, 1), hold: phase(s0.hold, 0.3, 0.8) }, making = s.hook > 0.5, G = grip(s.q, tall), l = hang * lean(s.cinch, tall), r = hang * lerp(DOWN, Math.atan2(G[1], G[0] - X1), smooth(s.pull)), b = behind(s, r, tall);
  const hold = Math.max(X0, (s.q - 0.45) * P + (s.q > LAST + 1 ? 100 : 0)), c = Math.round(s.cinch * 48) / 48, dir = unit([0.83, -0.56]);
  const g1 = making ? smooth((b.g - 0.3) / 0.7) : b.g, tip = making && b.g < 0.3 ? b.m * P + lerp(12, 4, smooth(b.g / 0.3)) : b.m * P + lerp(5, TIP, g1), at = add([tip, 0], dir, 460 * smooth((1 - s.hook) / 0.6)); // first the hook goes back down through the last loop, then it pulls
  const up = smooth(g1 / 0.16), last = [...before(b.m), ...loop(b.m, Math.max(0.01, g1), b.m === K0 ? c : 0), ...after(b.m)].map((p, i, all) => tail(up < 1 ? [lerp(lerp(b.m * P - 15, b.m * P + 8, i / (all.length - 1)), p[0], up), p[1] * up, lerp(-D, p[2], up)] : p, l, r)), list = dyed([...bend([...start(b.m, c, s.far, l, r), ...last], 7), ...bend(b.out, 6)], [[0, s.one ?? 0], [b.m, (s.red ?? 0) * smooth(clamp(g1 / 0.3))], [b.m - 1, making ? 0 : (s.red ?? 0) * (1 - smooth(clamp(b.g / 0.45)))]].filter(([k, v]) => v > 0.003 && k <= b.m && k >= K0), look);
  if (low > 700) g.shadow([mid + 26, FLOOR - 2], half + 120, 46, 0.62);
  if (s.hold > 0.02) slack(g, look, s, b, G, tall);
  const hide = () => {
    inside(g, look, hold); front(g, look, hold, low, woven); if (s.pull > 0.02 && b.m <= LAST) g.line(b.out.map((p) => p.slice(0, 2)), { stroke: look.yarn, thick: 2 * R, alpha: 0.13 * s.pull });
    const cast = range(Math.min(b.m, LAST) + 2, (i) => bend(loop(i - 1, i - 1 < b.m ? 1 : g1), 5).filter((p) => p[0] > X0 + 2 && p[0] < X1 - 4).map((p) => [p[0] + 3.4, p[1] + 5])).filter((p) => p.length > 1); if (cast.length) g.line(cast, { stroke: look.shadow, thick: 15, alpha: 0.1 }).line(cast, { stroke: look.shadow, thick: 11, alpha: 0.18 });
  };
  yarns(g, look, list, { between: [{ z: 0, draw: hide }, { z: 0.01, draw: () => { if (s.hook > 0.01) hook(g, look, at, dir, "head"); } }] });
  // in the cloth, both sides of a loop come up out of the dark of one hole
  for (let k = 0; k <= Math.min(b.m, LAST); k++) if (k < b.m || g1 > 0.05) { const x = k * P, dark = mix(look.edge, look.shadow, 0.45), ring = range(25, (i) => [x - 1.6 + 7.8 * Math.cos((i / 24) * TAU), 12.6 * Math.sin((i / 24) * TAU)]); g.poly(ring, { fill: g.linear([x - 9, 0], [x + 6, 0], [[0, dark], [0.36, alpha(dark, 0.92)], [0.7, alpha(dark, 0.4)], [1, alpha(dark, 0)]]) }); }
  if (s.hook > 0.01) hook(g, look, at, dir, "shaft");
  return g;
}
/** The thread that has come out: from the hand down to the floor, where it piles up. It comes in from off the page with the hand. */
const pile = bend(range(60, (i) => { const a = i * 0.5 + 2.6, w = 50 + 28 * hash(Math.floor(a / 3), 4); return [10 * Math.sin(a * 0.37) + w * Math.cos(a), FLOOR + 2 + 13 * Math.sin(a) - i * 0.16]; }), 5);
function slack(g, look, s, b, G, tall) {
  const H = b.H, x = tall ? 852 : 876, out = 330 + (N - s.q) * each - Math.max(0, dist([X1, TOP], G)), X = x + pile[0][0], fall = bend([[H[0], H[1]], [G[0] + 13, G[1] + 16], [G[0] + 19, G[1] + 70], [lerp(G[0], X, 0.45), (G[1] + FLOOR) / 2], [lerp(G[0], X, 0.86), FLOOR - 120], [X, pile[0][1]]].map((p, i) => (i ? [p[0] + H[0] - G[0], p[1] + (H[1] - G[1]) * (1 - i / 5)] : p)), 10), drop = long(fall);
  if (out > drop) g.with({ at: [x + H[0] - G[0], 0] }, () => { g.shadow([0, FLOOR + 6], 120, 26, 0.4); yarn(g, look, pile, { to: out - drop, shadow: 4 }); });
  yarn(g, look, fall, { to: Math.min(out, drop) });
}
