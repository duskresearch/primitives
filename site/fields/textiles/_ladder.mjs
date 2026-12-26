// A knitted cloth with one column that can come undone, the scissors that start it, the hook that mends it, and the stocking and reading glass it is seen through.
import { TAU, add, clamp, lerp, rad, range, smooth, through } from "../../engine/math.mjs";
import { dusk, LOOP, R, bend, knit, long, rod } from "./parts.mjs";
import { mix, shade } from "../../engine/color.mjs";

const [W, H] = LOOP, TILT = 2.6, TALL = H * 0.86, D = R * 0.9, NP = 12; // NP: points along one stitch
export const COLS = 16, C0 = 5, ROWS = 28, CUT = 21, MOST = 15, amp = (t) => (Math.abs(t - 0.5) > 0.25 ? 12.8 : 11); // the blue column, the row that gets cut, and how many loops below it may let go
const X0 = -(C0 + 0.5) * W, rowY = (r) => (CUT - r) * H;
const loop = (xl, xr, y, k = 1, tall = 2 * TALL, z1 = 0) => range(NP + 1, (i) => { const t = i / NP, q = t * TAU; return [lerp(xl, xr, t) + amp(t) * Math.sin(2 * q) * k, y - (tall * (1 - Math.cos(q))) / 2, lerp(-D * Math.cos(2 * q) - TILT * Math.sin(q), -D, z1)]; });
const LONG = long(loop(0, W, 0)); // the yarn in one loop. It keeps this length when the loop lets go
/** How much wider than a stitch the gap is at row r when `run` loops are undone. */
const wide = (r, run, cut) => (LONG - W) * smooth((r - (CUT - 1 - run) - 0.3) / 5) * smooth((CUT + 6.5 - r) / 7) * cut;
/** Undone or not: 0 is a loop, 1 is a rung. */
const loose = (r, run) => (r >= CUT ? 0 : clamp(run - (CUT - 1 - r)));
const bar = (span) => Math.min(13, ((2 * span) / Math.PI) * Math.sqrt(Math.max(0, LONG / span - 1))); // how high a rung still arches: all its yarn has to fit in the gap
const sides = (r, run, cut) => { const e = wide(r, run, cut) / 2; return [-W / 2 - e, W / 2 + e]; };
const height = (r, run, cut) => { const [a, b] = sides(r, run, cut); return lerp(2 * TALL, bar(b - a), smooth(loose(r, run))); };
/** Where the hook holds the yarn: on the lowest rung, then on the loop it becomes, then down to the next rung. */
export const head = (run) => {
  const b = Math.min(CUT - 1 - 1e-6, CUT - 1 - run), r = Math.floor(b), u = b - r, y = rowY(r + 1) - height(r + 1, CUT - 1 - b, 1);
  return [0, r + 2 >= CUT ? y : lerp(y, rowY(r + 2) - 13, smooth((u - 0.72) / 0.28))];
};
export const LEAN = rad(15), GRIP = 128, grip = (run) => { const [x, y] = head(run); return [x + Math.sin(LEAN) * GRIP, y + Math.cos(LEAN) * GRIP]; }, ungrip = (y) => (y - Math.cos(LEAN) * GRIP + 13) / H;

const blend = (P, Q, k) => P.map((p, i) => [0, 1, 2].map((d) => lerp(p[d], Q[i][d], k)));
const even = (pts, n) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return range(n, (i) => { const s = (L.at(-1) * i) / (n - 1); let k = 1; while (k < pts.length - 1 && L[k] < s) k++; const u = (s - L[k - 1]) / (L[k] - L[k - 1] || 1); return [0, 1, 2].map((d) => lerp(pts[k - 1][d], pts[k][d], u)); }); };
/** All the yarn, for strands(). cut: 0-1. run: loops undone. Gives { list, ends: the two cut ends, first: the pieces of the cut loop, top: the head of the open loop }. */
const kept = new Map();
export function laddered(look, run, cut) { const k = run + "/" + cut; let L = kept.get(k); if (!L) { if (kept.size > 24) kept.clear(); kept.set(k, (L = undo(look, run, cut))); } return L; }
function undo(look, run, cut, plain = false) {
  const list = [], blue = plain ? look.wool : look.yarn, snip = smooth((cut - 0.5) / 0.5), part = smooth((cut - 0.4) / 0.3); let ends = null; const first = [], top = [];
  const put = (pts, color, start, over) => { const it = { pts, color, start, over, tone: (j) => { const z = pts[Math.min(pts.length - 1, Math.round(j))][2]; return clamp(-0.05 + (z / D) * 0.1, -0.3, 0.1); } }; list.push(it); };
  for (let r = 0; r < ROWS; r++) {
    const [xl, xr] = sides(r, run, snip), e = (xr - xl - W) / 2, y = rowY(r), line = knit({ cols: COLS, rows: ROWS, row: r, at: [X0, CUT * H], n: NP, shift: (c) => [c <= C0 + 0.001 ? -e * Math.exp(-(C0 - c) / 26) : c >= C0 + 0.999 ? e * Math.exp(-(c - C0 - 1) / 26) : 0, 0] }); line.forEach((p, i) => { const t = (i % NP) / NP; p[0] += (amp(t) - 0.215 * W) * Math.sin(2 * t * TAU); p[2] -= TILT * Math.sin(t * TAU); }); if (r % 2) line.reverse();
    if (r === ROWS - 1) for (const p of line) p[1] = Math.min(p[1], y);
    const p = loose(r, run), k = smooth(p), mine = r === CUT && part > 0 ? null : loop(xl, xr, y, 1 - k, height(r, run, snip), smooth(p * 1.5));
    for (let c = 0; c < COLS; c++) {
      const S = c * LONG;
      const off = clamp(0.45 + 0.09 * ((r ? wide(r - 1, run, snip) : 0) - wide(r, run, snip)) / 2, 0.1, 1.3), deep = Math.ceil(off), spot = (i) => { const f = Math.floor(i); return [0, 1, 2].map((d) => lerp(line[f][d], line[f + 1][d], i - f)); }, from = spot(C0 * NP - off), to = spot((C0 + 1) * NP + off); // the dye ends behind the loops of the columns beside it, where nobody sees it
      if (c === C0 && !mine) { // the cut loop: a short end on the left, a long one on the right
        const Q = [from, ...loop(xl, xr, y), to], a = even(Q.slice(0, 5), 7), b = even(Q.slice(4), 15), low = (q) => [q[0], q[1], q[2] - 0.7 * D], a1 = even(bend([low(from), [xl + 1, y, -1.7 * D], [xl + 13, y - 3, -D], [xl + 25, y - 4, 0.6 * D], [xl + 36, y + 1, D], [xl + 43, y + 11, D]], 6), 7), b1 = even(bend([[xr + 50, y - 58, 2.4 * D], [xr + 34, y - 45, 2.4 * D], [xr + 8, y - 44, 2.4 * D], [xr - 13, y - 26, 2 * D], [xr - 14, y - 9, 0.4 * D], [xr - 4, y, -1.7 * D], low(to)], 6), 15), l = blend(a, a1, snip), m = blend(b, b1, snip);
        put(l, blue, S, 0); put(m.slice(0, 9), blue, S + 30, 1); put(m.slice(7), blue, S + 30 + LONG * 0.35, 0); ends = [[l.at(-1), l.at(-2)], [m[0], m[1]]]; continue;
      }
      const P = c === C0 ? [from, ...range(deep - 1, (i) => line[C0 * NP - deep + 1 + i]), ...mine, ...range(deep - 1, (i) => line[(C0 + 1) * NP + 1 + i]), to] : c === C0 - 1 ? [...line.slice(c * NP, (c + 1) * NP - deep + 1), from] : c === C0 + 1 ? [to, ...line.slice(c * NP + deep, (c + 1) * NP + 1)] : line.slice(c * NP, (c + 1) * NP + 1), h = Math.floor(P.length / 2);
      const col = c === C0 ? blue : look.wool, f = Math.floor(Math.min(CUT - 1 - 1e-6, CUT - 1 - run));
      put(P, col, S, 0);
      if (c === C0 && r === CUT) first.push({ ...list.at(-1), pts: P.slice(2, 6) }); if (c === C0 && (r === f || r === f + 1)) top.push({ ...list.at(-1), start: S + LONG * 0.3, pts: r === f ? P.slice(h - 2, h + 2) : P.slice(h - 4, h + 3) });
    }
    if (r < ROWS - 1) { const s = r % 2 ? 0 : COLS, d = r % 2 ? -1 : 1, x = X0 + s * W, off2 = (rr) => (d * wide(rr, run, snip) / 2) * Math.exp(-(d < 0 ? C0 : COLS - C0 - 1) / 26); put(range(8, (i) => { const u = i / 7; return [x + lerp(off2(r), off2(r + 1), u) + d * W * 0.36 * Math.sin(u * Math.PI), y - (H * (1 - Math.cos(u * Math.PI))) / 2, -D]; }), look.wool, 0, 0); } // the turn at the edge
  }
  return { list, ends, first, top };
}
/** The fibers of a cut end. */
export function fray(g, look, [p, q], color) { const a = Math.atan2(p[1] - q[1], p[0] - q[0]); return g.line(range(11, (i) => { const u = i / 10 - 0.5, s = [p[0] - Math.sin(a) * u * 2 * R * 0.85, p[1] + Math.cos(a) * u * 2 * R * 0.85], w = a + u * 1.1 + 0.25 * Math.sin(i * 7), l = 4.5 + 2.5 * Math.sin(i * 5.3); return through([s, [s[0] + Math.cos(w) * l * 0.6, s[1] + Math.sin(w) * l * 0.6], [s[0] + Math.cos(w + 0.3) * l, s[1] + Math.sin(w + 0.3) * l]], 4); }), { stroke: shade(color, -0.12), thick: 0.75 }); }

// ---- Steel
/** One blade of the scissors, seen from the side. The pivot is at 0, 0 and the point lies to the right. side: 1 cuts with its lower edge, -1 with its upper. Then comes its shank and ring. */
export function blade(g, look, at, rot, side) {
  const c = look.steel, m = (p) => p.map(([x, y]) => [x, y * side]), back = through([[-268, 20], [-256, 0], [-228, 1], [-190, 9], [-140, 8], [-80, -4], [-34, -11], [0, -12.5], [60, -11.5], [120, -8], [156, -2.5], [168, 1.5]], 8), edge = through([[168, 1.5], [60, 3], [0, 4.5], [-34, 6.5], [-80, 13], [-140, 24], [-196, 40], [-232, 55], [-262, 46], [-268, 20]], 8), hole = through([[-200, 20], [-230, 40], [-252, 34], [-253, 18], [-236, 11], [-210, 14]], 6, true), top = back.filter(([x]) => x > -190);
  return g.with({ at, rot }, () => g.poly([m([...back, ...edge]), m(hole)], { fill: shade(c, side > 0 ? 0.02 : -0.12), rule: "evenodd" }).poly(m([...top, ...top.map(([x, y]) => [x, lerp(y, x > 0 ? 3.5 : y + 13, 0.36)]).reverse()]), { fill: shade(c, side > 0 ? 0.55 : -0.34) }).poly([m([...back, ...edge]), m(hole)], { stroke: look.edge, width: 1.3 }));
}
export const screw = (g, look, at) => g.circle(at, 5.5, { fill: shade(look.steel, 0.3), stroke: look.edge, width: 1.3 }).line([[at[0] - 3.4, at[1] - 2], [at[0] + 3.4, at[1] + 2]], { stroke: look.edge, thick: 1.3 });
/** A crochet hook that holds a loop: `at` is where the yarn crosses its throat, rot how far the handle leans. */
export function hook(g, look, at, rot) {
  const c = look.steel, r = 5, out = [[r, 900], [r, 60], ...through([[r, 40], [r, 6], [r, -10], [4.2, -18], [0.6, -23], [-3.6, -20.5], [-6, -13], [-6.2, -8.6], [-4.4, -8], [-1.6, -6], [-0.9, 0], [-2, 10], [-4.4, 22], [-r, 34]], 6), [-r, 60], [-r, 900]];
  g.with({ at: add(at, [5, 8]), rot }, () => g.poly(out, { fill: look.shadow, alpha: 0.24 }));
  return g.with({ at, rot }, () => { g.poly(out, { fill: g.linear([-r, 0], [r, 0], [[0, shade(c, 0.1)], [0.28, shade(c, 0.75)], [0.5, c], [0.85, shade(c, -0.42)], [1, shade(c, -0.2)]]) }).line(out, { stroke: look.edge, width: 1.3 }); const flat = [[-6.4, 96], [6.4, 96], [6.4, 176], [-6.4, 176]]; g.poly(through([[-r, 88], ...flat.slice(0, 1), flat[3], [-r, 184], [r, 184], flat[2], flat[1], [r, 88]], 4, true), { fill: g.linear([-6, 0], [6, 0], [[0, shade(c, 0.5)], [1, shade(c, 0.05)]]), stroke: look.edge, width: 1.3 }); });
}

// ---- The stocking, on the kind of plaster leg that shops show stockings on: toe up. That is also the way the loops lie, because a stocking is knitted from its top band to its toe.
const FRONT = through([[4, -878], [-9, -874], [-26, -860], [-46, -818], [-64, -752], [-82, -672], [-95, -592], [-99, -520], [-88, -448], [-70, -382], [-66, -300], [-84, -170], [-101, -20], [-106, 130], [-99, 300], [-95, 440], [-110, 545], [-118, 630], [-107, 720], [-116, 850], [-140, 1010], [-158, 1170], [-166, 1330], [-170, 1440]], 8);
const BACK = through([[4, -878], [17, -874], [32, -858], [42, -816], [50, -752], [49, -690], [47, -620], [56, -552], [74, -492], [87, -446], [86, -404], [68, -362], [46, -318], [39, -258], [62, -160], [106, -50], [132, 60], [132, 180], [106, 320], [80, 440], [70, 540], [80, 640], [108, 770], [138, 920], [158, 1080], [166, 1210], [170, 1330], [172, 1440]], 8);
const across = (L, y) => { let i = 1; while (i < L.length - 1 && L[i][1] < y) i++; const a = L[i - 1], b = L[i]; return lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1))); };
const SKIN = range(261, (i) => { const y = lerp(-878, 1440, i / 260); return [y, across(FRONT, y), across(BACK, y)]; }), WALES = 34, share = (k) => (1 + Math.sin((k / WALES - 0.5) * 2.9)) / 2, OWN = Math.round(WALES * (0.5 + Math.asin((2 * -across(FRONT, 45)) / (across(BACK, 45) - across(FRONT, 45)) - 1) / 2.9)), SHIFT = -lerp(across(FRONT, 45), across(BACK, 45), share(OWN));
const TOE = -752, BAND = 1176, HEMY = 1330, down = (f, y0, y1) => SKIN.filter(([y]) => y >= y0 && y <= y1).map(([y, a, b]) => [lerp(a, b, f) + SHIFT, y]);
export const EYE = [10, 45], RIM = 270, ring = (r, at = EYE) => range(120, (i) => [at[0] + r * Math.cos((i / 120) * TAU), at[1] + r * Math.sin((i / 120) * TAU)]);
/** run: how many loops are gone. What the glass can't show runs on down the leg. */
export function leg(g, look, run) {
  const px = g.px, v = g.env.view, W0 = look.wool, body = (y0, y1) => [...down(0, y0, y1), ...down(1, y0, y1).reverse()], plaster = mix(look.ground, W0, 0.42), wood = look.wood;
  const x0 = -196, x1 = 200, y0 = 1420; g.shadow([14, 1500], 300, 30, 0.34); // a turned wooden foot
  g.poly(through([[x0 + 26, y0], [x0 + 6, y0 + 10], [x0 + 10, y0 + 24], [x0 - 22, y0 + 36], [x0 - 34, y0 + 58], [x0 - 22, y0 + 78], [0, y0 + 90], [x1 + 22, y0 + 78], [x1 + 34, y0 + 58], [x1 + 22, y0 + 36], [x1 - 10, y0 + 24], [x1 - 6, y0 + 10], [x1 - 26, y0], [0, y0 + 14]], 8, true), { fill: g.linear([x0 - 34, 0], [x1 + 34, 0], [[0, shade(wood, -0.1)], [0.2, shade(wood, 0.3)], [0.5, wood], [1, shade(wood, -0.5)]]), stroke: look.edge, width: 1.4 }).line(through([[x0 + 10, y0 + 24], [0, y0 + 42], [x1 - 10, y0 + 24]], 12), { stroke: shade(wood, -0.55), width: 1.2 });
  g.poly(body(1300, 1440), { fill: plaster, stroke: look.edge, width: 1.3 });
  g.poly([...down(0, -878, HEMY), ...through([down(0, 1310, HEMY).at(-1), [SHIFT, HEMY + 22], down(1, 1310, HEMY).at(-1)], 12), ...down(1, -878, HEMY).reverse()], { fill: W0 });
  const own = share(OWN), lines = range(WALES - 1, (k) => share(k + 0.5)).filter((f, k) => k > 0), close = smooth((1.7 - px) / 0.8);
  g.line(lines.map((f) => down(f, -850, BAND)), { stroke: dusk(look, W0, 0.5), width: 0.9, alpha: 0.42 });
  const vee = (k, step = 11) => { const a = share(k - 0.5), b = share(k + 0.5), out = []; for (let y = Math.max(TOE, Math.floor(v[1] / step) * step); y < Math.min(BAND, v[3]); y += step) { if (Math.hypot(y - EYE[1], EYE[0]) < RIM - 120) continue; const l = across(FRONT, y) + SHIFT, w = across(BACK, y) + SHIFT - l; out.push([[l + w * lerp(a, b, 0.12), y], [l + w * lerp(a, b, 0.5), y + step * 0.95], [l + w * lerp(a, b, 0.88), y]]); } return out; }; // near enough to see them, every column is a row of Vs
  if (close > 0) g.line(range(WALES - 1, (k) => (k + 1 === OWN ? [] : vee(k + 1))).flat(), { stroke: dusk(look, W0, 0.45), width: 0.9, alpha: 0.5 * close });
  for (const [a, b, f] of [[-878, TOE, 0.24], [BAND, HEMY, 0.14]]) g.poly(body(a, b), { fill: dusk(look, W0, f) }); // the toe and the band are knitted double
  const at = (f, y) => [lerp(across(FRONT, y), across(BACK, y), f) + SHIFT, y], heel = [...through([at(1, -590), at(0.76, -548), at(0.55, -470), at(0.56, -396), at(0.78, -320), at(0.92, -210), at(1, -196)], 8), ...down(1, -590, -196).reverse()]; g.poly(heel, { fill: dusk(look, W0, 0.24) }).line(heel.slice(0, 49), { stroke: dusk(look, W0, 0.62), width: 1 }); // and so is the heel
  g.line([down(1, TOE, TOE + 9), down(0, BAND, BAND + 9)].length ? [[...[0, 0.25, 0.5, 0.75, 1].map((f) => [lerp(across(FRONT, TOE), across(BACK, TOE), f) + SHIFT, TOE + 9 * Math.sin(f * Math.PI)])], ...[0, 8].map((d) => [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => [lerp(across(FRONT, BAND + d), across(BACK, BAND + d), f) + SHIFT, BAND + d + 20 * Math.sin(f * Math.PI)]))] : [], { stroke: dusk(look, W0, 0.62), width: 1 });
  const blue = down(own, TOE + 6, BAND + 18), far = lerp(EYE[1] + RIM, BAND + 14, clamp((run - 10) / 30)); g.line(blue, { stroke: look.edge, thick: 10, cap: "butt" }).line(blue, { stroke: look.yarn, thick: 7.6, cap: "butt" }); if (close > 0) g.line(vee(OWN), { stroke: shade(look.yarn, 0.5), width: 1.2, alpha: 0.75 * close });
  if (run > 10) { // the run, on its way to the band
    const mid = down(own, EYE[1] + RIM - 60, far), half = ([, y]) => 3 + 13 * smooth((far - y) / 90), gap = [...mid.map((p) => [p[0] - half(p), p[1]]), ...mid.map((p) => [p[0] + half(p), p[1]]).reverse()];
    if (mid.length > 1) { g.poly(gap, { fill: plaster, stroke: look.edge, width: 1.1 }); const bars = []; for (let y = EYE[1] + RIM - 60; y < far - 8; y += 11) { const x = lerp(across(FRONT, y), across(BACK, y), own) + SHIFT, h = half([0, y]); bars.push([[x - h, y], [x, y - 1.6 * (1 - smooth((far - y) / 90)) * 3], [x + h, y]]); } g.line(bars, { stroke: look.yarn, thick: 4.4, cap: "butt" }); }
  }
  for (let k = 0; k < 14; k++) g.poly([...down(0.5 + k * 0.035, -878, 1440), ...down(1, -878, 1440).reverse()], { fill: look.shadow, alpha: 0.034 }); // it is round, and the light comes from the left
  for (const [f, e] of [[0.06, 0.34], [0.1, 0.29], [0.14, 0.24]]) g.poly([...down(f, -878, 1440), ...down(e, -878, 1440).reverse()], { fill: shade(W0, 0.8), alpha: 0.15 });
  g.poly([...down(0, -878, 1440), ...down(1, -878, 1440).reverse()], { stroke: look.edge, width: 1.7 });
}
const HOLD = rad(39), reach = (s, w) => [EYE[0] + Math.cos(HOLD) * s - Math.sin(HOLD) * w, EYE[1] + Math.sin(HOLD) * s + Math.cos(HOLD) * w];
const GRIPS = [[330, 19], [340, 23], [356, 24], [420, 21], [520, 24], [640, 30], [716, 30], [748, 26], [766, 18], [775, 9], [778, 0]], wooden = [...through(GRIPS.map(([s, w]) => reach(s, w)), 6), ...through([...GRIPS].reverse().map(([s, w]) => reach(s, -w)), 6)], sleeve = [reach(276, 15), reach(332, 17), reach(332, -17), reach(276, -15)];
/** The reading glass: first what lies under it, then the glass over whatever `inside` paints. */
export function loupe(g, look, inside) {
  const c = look.steel, w = look.wood, off = (P) => P.map(([x, y]) => [x + 24, y + 34]), S = { fill: look.shadow, alpha: 0.2 };
  g.poly([ring(RIM + 20, [EYE[0] + 24, EYE[1] + 34]), off(wooden), off(sleeve)], S);
  g.with({ clip: ring(RIM) }, () => { g.circle(EYE, RIM, { fill: look.ground }); inside(); for (const [t, a] of [[60, 0.05], [38, 0.07], [20, 0.1]]) g.circle([EYE[0] + 3, EYE[1] + 5], RIM + 6 - t / 2, { stroke: look.shadow, thick: t, alpha: a }); });
  g.arc(EYE, RIM - 30, rad(192), rad(243), { stroke: shade(c, 0.95), thick: 9, alpha: 0.5, cap: "round" }).arc(EYE, RIM - 30, rad(249), rad(256), { stroke: shade(c, 0.95), thick: 9, alpha: 0.5, cap: "round" });
  g.poly(sleeve, { fill: g.linear(reach(300, -17), reach(300, 17), [[0, shade(c, 0.15)], [0.25, shade(c, 0.75)], [0.5, c], [1, shade(c, -0.5)]]), stroke: look.edge, width: 1.4 }).line([[reach(292, -16), reach(292, 16)], [reach(318, -17), reach(318, 17)]], { stroke: shade(c, -0.55), width: 1.2 });
  g.poly(wooden, { fill: g.linear(reach(500, -28), reach(500, 28), [[0, shade(w, 0.05)], [0.24, shade(w, 0.32)], [0.5, w], [1, shade(w, -0.45)]]), stroke: look.edge, width: 1.6 }).line([reach(344, -23), reach(344, 23)], { stroke: shade(w, -0.55), width: 1.2 }).line(range(5, (i) => range(16, (k) => reach(370 + k * 23 + i * 4, (i - 2) * 8 + 1.6 * Math.sin(k * 0.7 + i)))), { stroke: shade(w, -0.45), width: 0.9, alpha: 0.45 });
  const lit = g.linear([EYE[0] - RIM * 0.6, EYE[1] - RIM], [EYE[0] + RIM * 0.6, EYE[1] + RIM], [[0, shade(c, 0.6)], [0.35, shade(c, 0.1)], [0.7, shade(c, -0.3)], [1, shade(c, 0.05)]]);
  g.circle(EYE, RIM + 9, { stroke: look.edge, thick: 24 }).circle(EYE, RIM + 9, { stroke: lit, thick: 24 - 3 * g.px }).circle(EYE, RIM + 4, { stroke: shade(c, -0.45), thick: 2.4, alpha: 0.7 }).circle(EYE, RIM + 13, { stroke: shade(c, 0.85), thick: 3, alpha: 0.8 });
}
