// The lungs cut open as a foam full of air, a bellows to stand beside them, and the crowd of air around both. Units and origin as in parts.mjs.
// LUNG and the airways repeat the shapes inside parts.mjs, so the cut lungs line up exactly with the whole ones drawn by lungs().
import { add, clamp, dist, hash, lerp, perp, phase, polar, range, spread, TAU, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { domeLine, inflate, lungColor, lungs, near, ribbon, track, wax } from "./parts.mjs";

export const GAP = 41; // from one bit of air to the next when nothing is moving, inside and out
const LUNG = [
  through([[150, -470], [196, -506], [262, -492], [338, -424], [406, -300], [448, -140], [468, 40], [466, 200], [458, 306], [404, 230], [330, 184], [262, 168], [212, 188], [196, 120], [214, 40], [204, -40], [172, -110], [140, -190], [122, -320]], 6, true),
  through([[-146, -470], [-194, -508], [-262, -494], [-340, -424], [-410, -300], [-454, -140], [-474, 40], [-472, 200], [-460, 300], [-408, 222], [-330, 164], [-240, 142], [-150, 172], [-118, 60], [-112, -80], [-116, -220], [-122, -340]], 6, true),
];
const within = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (poly[i][1] > p[1] !== poly[j][1] > p[1] && p[0] < ((poly[j][0] - poly[i][0]) * (p[1] - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };
const airways = (from, dir, poly, seed) => {
  const pts = []; for (let y = -480; y < 330; y += 41) for (let x = -470; x < 470; x += 41) { const p = [x + spread(pts.length, seed) * 15, y + spread(pts.length, seed + 1) * 15], c = [p[0] * 0.95 + from[0] * 0.05, p[1] * 0.95 + from[1] * 0.05]; if (within(p, poly) && within([p[0] + 16, p[1]], poly) && within([p[0] - 16, p[1]], poly) && within([p[0], p[1] + 18], poly) && within(c, poly) && dist(p, from) > 60) pts.push(p); }
  const out = [], grow = (a, d, set, k, up) => {
    const m = [0, 1].map((j) => set.reduce((q, p) => q + p[j], 0) / set.length); if (set.length === 1) { out.push({ a, b: set[0], c: add(a, d, dist(a, set[0]) * 0.3), k, n: 1, up }); return; }
    const reach = k < 1 ? 0.62 : 0.5, b = [lerp(a[0], m[0], reach), lerp(a[1], m[1], reach)], me = { a, b, c: add(a, d, dist(a, b) * 0.4), k, n: set.length, up }; out.push(me);
    let xx = 0, xy = 0, yy = 0; for (const p of set) { const u = p[0] - m[0], v = p[1] - m[1]; xx += u * u; xy += u * v; yy += v * v; } const th = 0.5 * Math.atan2(2 * xy, xx - yy), ax = [Math.cos(th), Math.sin(th)], side = [...set].sort((p, q) => p[0] * ax[0] + p[1] * ax[1] - q[0] * ax[0] - q[1] * ax[1]), h = side.length >> 1, nd = unit([b[0] - a[0], b[1] - a[1]]); grow(b, nd, side.slice(0, h), k + 1, me); grow(b, nd, side.slice(h), k + 1, me);
  };
  grow(from, dir, pts, 0); return out;
};
const TREE = [airways([128, -168], unit([0.85, 0.5]), LUNG[0], 5), airways([-122, -168], unit([-0.85, 0.5]), LUNG[1], 9)];
const bend = (a, c, b, n = 6) => range(n + 1, (i) => { const u = i / n, v = 1 - u; return [v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], v * v * a[1] + 2 * u * v * c[1] + u * u * b[1]]; });
const TIPS = TREE.map((T) => T.filter((b) => b.n === 1));
// the foam: a bubble on every twig, and smaller ones packed into what is left
const FOAM = TIPS.map((T, k) => {
  const B = T.map((t, i) => ({ p: t.b, r: Math.min(18.5, ...T.map((q, j) => (i === j ? 99 : dist(q.b, t.b) / 2 - 1.6))) })), cell = new Map(), key = (x, y) => Math.floor(x / 40) * 1000 + Math.floor(y / 40), put = (b) => { const q = key(...b.p); cell.set(q, [...(cell.get(q) ?? []), b]); }; B.forEach(put);
  for (let i = 0; i < 5200; i++) { const p = [(k ? -480 : 110) + 370 * hash(i, 31 + k), -510 + 830 * hash(i, 57 + k)]; if (!within(p, LUNG[k])) continue; let r = 13; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const q of cell.get(key(p[0] + a * 40, p[1] + c * 40)) ?? []) r = Math.min(r, dist(p, q.p) - q.r - 3.2); if (r > 3.4) { const b = { p, r }; B.push(b); put(b); } }
  return B;
});
const area = (P) => Math.abs(P.reduce((q, a, i) => { const b = P[(i + 1) % P.length]; return q + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const NOSE = [0, -1208], THROAT = through([NOSE, [0, -1170], [0, -1000], [0, -740], [0, -480], [2, -262]], 8), FORK = [through([[2, -262], [44, -212], [128, -168]], 8), through([[2, -262], [-42, -212], [-122, -168]], 8)];
// how the crowd grows: with one bit in every bubble at rest, a bigger lung needs this many more to be packed as tightly as the air outside
const ALL = TIPS.flatMap((T, k) => T.map((t) => ({ t, k }))), MORE = Math.round(ALL.length * (area(LUNG[0].map((p) => inflate(p, 1))) / area(LUNG[0]) - 1));
const order = ALL.map((q, i) => ({ ...q, h: hash(i, 71) })).sort((a, b) => a.h - b.h);
const start = (i, c, r0 = 90, r1 = 330) => polar(lerp(r0, r1, hash(i, 81)), -Math.PI * lerp(0.08, 0.92, hash(i, 82)), c);
const GUESTS = order.slice(0, MORE).map(({ t, k }, i) => { const up = []; for (let b = t; b; b = b.up) up.unshift(b); const s = start(i, NOSE), T = track([s, ...through([s, [lerp(s[0], 0, 0.7), lerp(s[1], NOSE[1], 0.75)], NOSE], 6), ...THROAT.slice(1), ...FORK[k].slice(1), ...up.flatMap((b) => bend(b.a, b.c, b.b).slice(1))]); return { T, home: add(t.b, [7, 6]) }; });

/** Many round dots in one stroke: fast enough for thousands. */
const dots = (g, P, r, color, o = {}) => P.length && g.line(P.map((p) => [p, [p[0] + 0.01, p[1]]]), { stroke: color, thick: 2 * r, cap: "round", ...o });
const jig = (i, t, k = 5) => [Math.sin(t * (1.5 + hash(i, 1)) + 7 * hash(i, 2)) * k, Math.cos(t * (1.4 + hash(i, 3)) + 7 * hash(i, 4)) * k];
const size = (g) => Math.max(5.2, 1.25 * g.px);
const bit = (g, look, P, a = 1) => { const r = size(g); dots(g, P, r + 0.9 * g.px, look.edge, { alpha: a * 0.6 }); dots(g, P, r, look.ink, { alpha: a }); };

/** The air all around. quiet: -1 keeps the left of the page empty for words, 1 the right. On a phone it is always the bottom. */
export function sea(g, look, env, { t, quiet = 0, low = 0, alpha = 1 }) {
  if (alpha < 0.01) return; const [x0, y0, x1, y1] = env.view, S = [[], [], []], r = size(g) * 0.86;
  for (let j = Math.floor(y0 / GAP); j <= y1 / GAP; j++) for (let i = Math.floor(x0 / GAP); i <= x1 / GAP; i++) {
    const h = (((i % 97) + 97) % 97) + (((j % 89) + 89) % 89) * 97, q = jig(h, t, 7), p = [(i + 0.5 + 0.38 * spread(h, 11)) * GAP + q[0], (j + 0.5 + 0.38 * spread(h, 12)) * GAP + q[1]];
    const fy = (y1 - p[1]) / (y1 - y0) - 0.3 * (env.tall ? 1 : low), f = env.tall ? fy : quiet < 0 ? (p[0] - x0) / (x1 - x0) - 0.355 * -quiet : quiet > 0 ? (x1 - p[0]) / (x1 - x0) - 0.355 * quiet : 1, m = clamp(Math.min(f, low > 0.01 ? fy : 1) / 0.12) - 0.25 * hash(h, 13); if (m > 0) S[m > 0.6 ? 2 : m > 0.3 ? 1 : 0].push(p);
  }
  S.forEach((P, k) => dots(g, P, r * [0.5, 0.75, 1][k], look.ink, { alpha: alpha * 0.62 }));
}

const tube = (g, look, line, R, wall, inside) => { g.line(line, { stroke: look.edge, thick: 2 * (R + wall) + 2.2 * g.px, cap: "butt" }).line(line, { stroke: wall > 6 ? mix(look.bone, look.muscle, 0.2) : mix(look.bone, look.muscle, 0.14), thick: 2 * (R + wall), cap: "butt" }).line(line, { stroke: inside, thick: 2 * R, cap: "round" }); };

/** The passage from the nose down to the voice box, seen through the head. shut: 0 open, 1 the vocal cords closed. */
export function throat(g, look, env, shut = 0) {
  if (!near(env, -200, -1500, 200, -600)) return; const dark = mix(look.deep, look.body, 0.25);
  const L = through([[0, -1052], [0, -1010], [0, -940], [0, -860], [0, -728]], 10), R = (u) => (u < 0.2 ? lerp(1, 31, Math.sin((u / 0.2) * 1.57)) : lerp(31, 21, phase(u, 0.24, 0.7)));
  wax(g, ribbon(L, (u) => R(u) + 8, false), mix(look.muscle, look.body, 0.45), { depth: 7, width: 1 }); g.poly(ribbon(L, R, false), { fill: dark, stroke: look.edge, width: 0.9 });
  // the nose and the mouth. The passage runs behind the face and comes into sight under the jaw
  const flesh = shade(look.body, 0.1), soft = { depth: 9, steps: 5, width: 1, edge: shade(look.body, -0.35) };
  wax(g, through([[-14, -1262], [-26, -1246], [-47, -1226], [-43, -1200], [-20, -1198], [0, -1189], [20, -1198], [43, -1200], [47, -1226], [26, -1246], [14, -1262], [0, -1268]], 6, true), flesh, soft); for (const s of [-1, 1]) g.line(through([[s * 15, -1258], [s * 13, -1290], [s * 17, -1322]], 6), { stroke: shade(look.body, -0.3), width: 1, alpha: 0.7 });
  for (const s of [-1, 1]) g.ellipse([s * 19, -1206], 11, 6.5, { fill: look.deep }, -s * 0.25);
  const lip = mix(look.muscle, look.body, 0.78); wax(g, through([[-66, -1130], [-30, -1110], [0, -1104], [30, -1110], [66, -1130], [30, -1131], [0, -1129], [-30, -1131]], 6, true), lip, { ...soft, depth: 6 }); wax(g, through([[-66, -1130], [-34, -1146], [-12, -1151], [0, -1147], [12, -1151], [34, -1146], [66, -1130], [30, -1131], [0, -1128], [-30, -1131]], 6, true), shade(lip, -0.12), { ...soft, depth: 5 });
  for (const s of [-1, 1]) wax(g, [[s * 34, -800], [s * lerp(15, -1, shut), lerp(-752, -776, shut)], [s * lerp(17, -1, shut), lerp(-738, -762, shut)], [s * 34, -744]], look.bone, { depth: 5, width: 1.1 });
}

/** The front half of the lungs, which comes away in one piece like the lid of a wax model. k: 0 in place, 1 off the page. */
export function front(g, look, { fill, k }) {
  const d = 1500 * k ** 1.7, line = domeLine(fill), near = clamp(k * 7);
  if (k > 0) g.with({ at: [30 * near, d + 40 * near] }, () => { for (const L of LUNG) g.poly(L.map((p) => inflate(p, fill, line)), { fill: look.shadow, alpha: 0.42 * near }); });
  g.with({ at: [0, d] }, () => lungs(g, look, { fill }));
}

/** The lungs cut open. fill: 0 to 1 how much room, extra: 0 to 1 how much of the breath has come in, air: 0 to 1 shows the crowd, wall: 0 (off the page) to 1 the chest around them, ghost: outline at rest. */
export function foam(g, look, env, { t, fill, extra, air, wall, ghost = 0 }) {
  const line = domeLine(fill), Wp = (p) => inflate(p, fill, line), pink = mix(lungColor(look), look.body, 0.12), cream = mix(mix(look.bone, look.muscle, 0.14), pink, 0.75 * clamp((g.px - 0.9) / 1.1)), dark = mix(look.deep, look.muscle, 0.16), [vx0, vy0, vx1, vy1] = env.view, vis = ([x, y]) => x > vx0 - 40 && x < vx1 + 40 && y > vy0 - 40 && y < vy1 + 40;
  if (wall > 0.01) for (const s of [-1, 1]) {
    // chest wall: a wet film, then lining, muscle and the ribs cut across
    const off = s * (1 - wall) * 1300, q = through([[132, -548], [200, -530], [272, -512], [350, -440], [420, -310], [463, -145], [483, 40], [482, 200], [476, 330], [487, 440]], 8).map(([x, y]) => { const p = Wp([s * x * (s < 0 ? 1.012 : 1), y]); return [p[0] + off, p[1]]; });
    const side = ribbon(q, 0).slice(0, q.length), out = side.map((p, i) => add(p, unit(perp([q[Math.min(q.length - 1, i + 1)][0] - q[Math.max(0, i - 1)][0], q[Math.min(q.length - 1, i + 1)][1] - q[Math.max(0, i - 1)][1]])), -s * 44));
    const outer = out[30][0] * s > q[30][0] * s ? out : side.map((p, i) => add(p, [out[i][0] - p[0], out[i][1] - p[1]], -1));
    g.line(q, { stroke: mix(look.vein, look.ink, 0.25), thick: 30, cap: "butt" }).line(q.map((p) => [p[0] - s * 7, p[1]]), { stroke: look.ink, thick: 2.2, alpha: 0.6 });
    wax(g, [...q, ...outer.slice().reverse()], look.muscle, { depth: 12, steps: 4, width: 1.3 });
    const T = track(q), O = track(outer); g.line(range(150, (i) => { const u = (i + 0.5) / 150, a = T.at(u * T.L).p, b = O.at(Math.min(1, u + 0.018) * O.L).p; return [[lerp(a[0], b[0], 0.14), lerp(a[1], b[1], 0.14)], [lerp(a[0], b[0], 0.92), lerp(a[1], b[1], 0.92)]]; }), { stroke: shade(look.muscle, -0.4), width: 0.8, alpha: 0.6 });
    for (let k = 0; k < 11; k++) { const u = 0.09 + k * 0.086, a = T.at(u * T.L), b = O.at(u * O.L).p, c = [lerp(a.p[0], b[0], 0.54), lerp(a.p[1], b[1], 0.54) - 7 * fill]; if (!vis(c)) continue; const an = Math.atan2(a.dir[1], a.dir[0]), el = (m, n) => range(26, (i) => { const v = (i / 26) * TAU, x = Math.cos(v) * m, y = Math.sin(v) * n; return [c[0] + x * Math.cos(an) - y * Math.sin(an), c[1] + x * Math.sin(an) + y * Math.cos(an)]; }); wax(g, el(26, 14), look.bone, { depth: 5, width: 1.2 }); g.poly(el(19, 8.5), { fill: mix(look.bone, look.spent, 0.5) }); dots(g, range(12, (i) => add(c, polar(15 * Math.sqrt(hash(i, k)), an + (hash(i, k + 9) > 0.5 ? Math.PI : 0) + 0.5 * spread(i, k + 4)))), 2.3, mix(look.bone, look.muscle, 0.3)); }
    g.line(q, { stroke: shade(look.bone, 0.1), thick: 4.5 }).line(q, { stroke: look.edge, width: 0.8, alpha: 0.6 });
  }
  const homes = [];
  for (const k of [0, 1]) {
    const shape = LUNG[k].map(Wp); wax(g, shape, pink, { depth: 20, steps: 4, width: 1.4, dark: 0.7 }); const xs = shape.map((p) => p[0]); if (Math.max(...xs) < vx0 || Math.min(...xs) > vx1) continue;
    const S = new Map(); for (const b of FOAM[k]) { const p = Wp(b.p); if (!vis(p)) continue; const r = Math.round(b.r * (1 + 0.08 * fill)); (S.get(r) ?? S.set(r, []).get(r)).push(p); }
    g.with({ clip: shape }, () => { for (const [r, P] of S) dots(g, P, r + 0.8 * g.px, shade(pink, -0.62)); for (const [r, P] of S) dots(g, P, r, mix(dark, pink, 0.2)); for (const [r, P] of S) dots(g, P.map((p) => [p[0] - r * 0.14, p[1] - r * 0.18]), r * 0.8, dark); });
    const tree = TREE[k], sets = [[1, 2, 2.4], [2, 4, 3.6], [4, 8, 5.4], [8, 18, 8.4], [18, 40, 12.4], [40, 400, 18]].map(([lo, hi, r]) => [r, tree.filter((b) => b.n >= lo && b.n < hi).map((b) => bend(Wp(b.a), Wp(b.c), Wp(b.b)))]);
    for (const [r, set] of sets) g.line(set, { stroke: shade(pink, -0.66), thick: 2 * r + 2 * g.px }); for (const [r, set] of sets) g.line(set, { stroke: shade(cream, -0.06), thick: 2 * r }); for (const [r, set] of sets) if (r > 5) g.line(set, { stroke: dark, thick: 2 * r - 5.4 });
    TIPS[k].forEach((b, i) => { const q = jig(i + 400 * k, t, 4), p = Wp(b.b); if (vis(p)) homes.push([p[0] - 5 + q[0], p[1] - 4 + q[1]]); });
  }
  if (ghost > 0.01) g.poly(LUNG, { stroke: look.edge, width: 4.4, alpha: ghost * 0.55 }).poly(LUNG, { stroke: look.ink, width: 2, dash: [8, 6], alpha: ghost }); // where the lungs were before the breath
  const pipe = THROAT.filter((p) => p[1] > -741).map(Wp); tube(g, look, pipe, 21, 7, dark); FORK.forEach((F) => tube(g, look, F.map(Wp), 14, 5, dark)); g.line(pipe, { stroke: dark, thick: 42 });
  { const T = track(pipe), C = []; for (let d = 10; d < T.L - 30; d += 19) { const q = T.at(d), n = perp(q.dir); for (const s of [-1, 1]) C.push([add(q.p, n, s * 20.5), add(q.p, n, s * 29)]); } g.line(C, { stroke: look.edge, thick: 13.5, cap: "butt" }).line(C, { stroke: shade(look.bone, 0.16), thick: 10.5, cap: "butt" }); }
  if (air > 0.01) {
    bit(g, look, homes, air); const run = 16, inn = [];
    GUESTS.forEach(({ T, home }, i) => { const e = clamp((extra * (MORE + run) - i) / run); if (e <= 0) return; const q = jig(i, t, 4), a = T.at(T.L * e).p, p = e < 1 ? a : home, w = Wp(p); if (Math.abs(p[0]) < 40 && p[1] > -1204 && p[1] < -1036) return; inn.push([w[0] + q[0] * (0.4 + 0.6 * (e === 1)), w[1] + q[1] * 0.6]); });
    const r = size(g) * 1.16; dots(g, inn, r + 1.1 * g.px, look.edge, { alpha: air }); dots(g, inn, r, look.nerve, { alpha: air });
  }
}

// ---- The bellows: 45 cm long, about as long as a chest, so the two can stand side by side ------------------------------------
export const BX = 1190; const HY = -430, LEN = 860, RM = 790, A0 = 0.112, A1 = 0.335;
export const spreadOf = (open) => lerp(A0, A1, open);
export const gripAt = (open) => { const a = spreadOf(open) + 0.02; return [BX + 1120 * Math.sin(a) + 30, HY + 1120 * Math.cos(a)]; };
// where the bits of air sit in the wedge: evenly placed, however many there are
const COUNT = (a) => Math.round((a * RM * RM * 0.9) / (GAP * GAP)), SLOT = range(COUNT(A1), (i) => [Math.sqrt(lerp(0.035, 1, (0.5 + (i + 1) * 0.7548776662) % 1)), (0.5 + (i + 1) * 0.5698402910) % 1]);
export function bellows(g, look, env, { t, open, extra, plug }) {
  if (!near(env, BX - 700, -1900, BX + 700, 900)) return;
  const a = spreadOf(open), H = [BX, HY], at = (r, k, o = 0) => { const v = k * a; return [H[0] + r * Math.sin(v) + o * Math.cos(v), H[1] + r * Math.cos(v) - o * Math.sin(v)]; }, wood = mix(look.nerve, look.muscle, 0.42), hide = mix(look.muscle, look.spent, 0.35), brass = mix(look.nerve, look.bone, 0.25), dark = mix(look.deep, look.muscle, 0.1);
  // inside: the back of the leather, folded like a fan
  g.poly([at(0, 0), ...range(25, (i) => at(LEN, lerp(-1, 1, i / 24)))], { fill: dark, stroke: look.edge, width: 1 });
  for (let i = 0; i < 12; i++) { const k0 = lerp(-1, 1, i / 12), k1 = lerp(-1, 1, (i + 1) / 12); g.poly([at(30, k0), at(LEN, k0), at(LEN, k1), at(30, k1)], { fill: i % 2 ? mix(dark, hide, 0.2) : mix(dark, hide, 0.07) }); }
  // the leather's edge: its length never changes, so it folds up when the boards close
  const n = 14, wide = (2 * A1 * LEN) / n, seg = wide * 1.12, h = Math.sqrt(seg * seg - ((2 * a * LEN) / n) ** 2), Z = range(n + 1, (i) => at(LEN + (i % 2 ? 0.5 : -0.5) * h, lerp(-1, 1, i / n)));
  g.line(Z, { stroke: look.edge, thick: 19 + 2.4 * g.px, join: "round" }).line(Z, { stroke: shade(hide, -0.12), thick: 19, join: "round" }).line(Z.map((p) => add(p, [-2, -4])), { stroke: shade(hide, 0.32), thick: 6, join: "round" });
  // spout
  const Y = -800, cone = (o, top = 0) => [[H[0] - 24 - o, Y - top], [H[0] + 24 + o, Y - top], [H[0] + 44 + o, HY - 80], [H[0] - 44 - o, HY - 80]];
  wax(g, cone(0), brass, { depth: 12, steps: 4, width: 1.4 }); wax(g, [[H[0] - 34, Y - 8], [H[0] + 34, Y - 8], [H[0] + 34, Y + 16], [H[0] - 34, Y + 16]], brass, { depth: 6, width: 1.3 });
  wax(g, [[H[0] - 62, HY - 92], [H[0] + 62, HY - 92], [H[0] + 76, HY + 34], [H[0] + 34, HY + 56], [H[0] - 34, HY + 56], [H[0] - 76, HY + 34]], wood, { depth: 14, width: 1.4 });
  g.poly([[H[0] - 14, Y - 9], [H[0] + 14, Y - 9], [H[0] + 26, HY - 80], [H[0] + 22, HY + 80], [H[0] - 22, HY + 80], [H[0] - 26, HY - 80]], { fill: dark, stroke: look.edge, width: 1 });
  // boards, with a turned handle each and nails along the leather
  for (const s of [-1, 1]) {
    const P = (r, o) => at(r, s, s * o), B = [P(4, 4), P(LEN + 40, 4), P(LEN + 58, 14), P(LEN + 58, 34), P(LEN + 40, 44), P(4, 44)], L = range(30, (i) => P(LEN + 50 + i * 9.4, 24));
    wax(g, ribbon(L, (u) => 11 + 15 * Math.sin(Math.PI * clamp(u * 1.02)) ** 0.7 * (0.55 + 0.5 * u) + 7 * Math.exp(-(((u - 0.08) / 0.035) ** 2)), true), shade(wood, -0.1), { depth: 9, steps: 4, width: 1.4 });
    wax(g, B, wood, { depth: 9, steps: 4, width: 1.4 }); g.line([12, 19, 27, 36].map((o, k) => range(20, (i) => P(16 + (i / 19) * (LEN + 24), o + 2.4 * Math.sin(i * 0.7 + k * 2)))), { stroke: shade(wood, -0.42), width: 0.8, alpha: 0.55 });
    for (let i = 0; i < 15; i++) { const p = P(60 + i * 57, 9); g.circle(p, 5.4, { fill: shade(brass, 0.1), stroke: look.edge, width: 0.9 }); g.dot([p[0] - 1.6, p[1] - 1.8], 0.9, shade(brass, 0.7)); }
  }
  // the crowd inside
  const n0 = COUNT(A0), more = SLOT.length - n0, run = 15, mouth = [BX, Y - 12], home = [], inn = [], v = ([r, k]) => at(r * RM, (2 * k - 1) * 0.86);
  SLOT.forEach((q, i) => { const w = jig(i, t, 5), p = v(q); if (i < n0) return home.push([p[0] + w[0], p[1] + w[1]]); const e = clamp((extra * (more + run) - (i - n0)) / run); if (e <= 0) return; if (e === 1) return inn.push([p[0] + w[0], p[1] + w[1]]); const T = track([...through([start(i, mouth, 60, 260), [BX + 6 * spread(i, 5), Y - 30], [BX, Y + 60], [BX, HY - 40], [BX, HY + 60]], 6), p]), o = T.at(T.L * e).p; inn.push(o); });
  bit(g, look, home, 0.95); const r = size(g) * 1.16; dots(g, inn, r + 1.1 * g.px, look.edge); dots(g, inn, r, look.nerve);
  // a cork
  const f = 1 - plug, o = [BX + 420 * f * f + 60 * Math.sin(f * 3), Y - 9 - 1150 * f ** 1.4]; if (f < 0.999) g.with({ at: o, rot: 1.1 * f }, () => { wax(g, [[-25, -62], [25, -62], [13, 34], [-13, 34]], mix(look.bone, look.nerve, 0.4), { depth: 9, width: 1.4 }); dots(g, range(16, (i) => [18 * spread(i, 3) * 0.9, -52 + 70 * hash(i, 4)]), 1.7, shade(look.nerve, -0.5), { alpha: 0.7 }); });
}
