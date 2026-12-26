import { TAU, add, clamp, dist, hash, lerp, mod, part, perp, polar, range, smooth, sub, through, turn, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

// A trumpet in millimeters, seen from the side: mouthpiece at the left, bell at the right, 1480 mm of tube from end to end.
// The three loops are turned to lie flat on the page. The tube is walked like a path: [length, turn] for each piece. Every point knows how far along the tube it is, so the tube can also be pulled out straight.
const PI = Math.PI;
export const LONG = 1480, more = (n) => LONG * (2 ** (n / 12) - 1), KEYS = [2, 1, 3], EXTRA = KEYS.map(more); // how much tube lowers a note by n piano keys, and by valve
export const AT = [-52, 0, 52], LOW = 36, STROKE = 15, START = [-290, -22];
const Q = 7.5, INNER = 2 * 6.5 + 2 * Q * PI + 24 + 11 * PI - 38, L1 = (EXTRA[0] - INNER) / 2, L3 = (EXTRA[2] - INNER) / 2, H2 = (38 + EXTRA[1] - 13 - (5 + Q) * PI) / 2, T = 190, B = (LONG - 540 - 67 * PI) / 2 - T;
const PASS = [ // the way round each loop, from the right side of a valve to the left
  [[5.5 * PI, PI / 2], [8, 0], [5.5 * PI, -PI / 2], [16 + L1, 0], [Q * PI, -PI], [6.5 + L1, 0], [Q * PI, PI], [6.5, 0]],
  [[6.5, 0], [2.5 * PI, PI / 2], [H2, 0], [Q * PI, -PI], [H2, 0], [2.5 * PI, PI / 2], [6.5, 0]],
  [[6.5, 0], [Q * PI, PI], [6.5 + L3, 0], [Q * PI, -PI], [16 + L3, 0], [5.5 * PI, -PI / 2], [8, 0], [5.5 * PI, PI / 2]],
];
function walk(p, a, segs) { const out = [p]; for (const [l, by] of segs) { const n = by ? Math.max(4, Math.ceil((Math.abs(by) / PI) * 26)) : 1; for (let i = 0; i < n; i++) { const w = by / n; p = add(p, polar((l / n) * (w ? Math.sin(w / 2) / (w / 2) : 1), a + w / 2)); a += w; out.push(p); } } return out; }
/** The whole tube as points, with some valves down. un: how far it has been pulled out by its two ends, 0 a trumpet, 1 a straight line. at: how far along each valve starts. */
export function route(down, un = 0) {
  const head = [[T - START[0], 0], [29 * PI, PI], [T - 71, 0]], tail = [[B - 71, 0], [38 * PI, PI], [250 + B, 0]], mid = [], at = []; let run = head.reduce((s, q) => s + q[0], 0);
  for (const v of [2, 1, 0]) { const way = down[v] ? PASS[v] : [[38, 0]], l = way.reduce((s, q) => s + q[0], 0); at[v] = [run, run + l]; mid.push(...way); run += l; if (v) { mid.push([14, 0]); run += 14; } }
  const len = run + tail.reduce((s, q) => s + q[0], 0), wound = walk(START, 0, [...head, ...mid, ...tail]), sum = [0]; for (let i = 1; i < wound.length; i++) sum.push(sum[i - 1] + dist(wound[i - 1], wound[i]));
  const far = sum.map((q) => (q * len) / sum.at(-1)), kx = 1 - smooth(part(un, 0.06, 1)), ky = 1 - smooth(part(un, 0.3, 0.97)), pts = un ? wound.map((p, i) => [lerp(START[0] + far[i], p[0], kx), lerp(START[1], p[1], ky)]) : wound;
  return { pts, at, len, piece(a, b) { const on = (s) => { let i = 1; while (i < far.length - 1 && far[i] < s) i++; return add(pts[i - 1], sub(pts[i], pts[i - 1]), clamp((s - far[i - 1]) / (far[i] - far[i - 1] || 1))); }; return [on(a), ...pts.filter((_, i) => far[i] > a + 0.01 && far[i] < b - 0.01), on(b)]; } };
}
// ---- Brass
export const lamp = (rot) => turn([-0.6, -0.8], -rot);
const inside = (look) => shade(mix(look.rosewood, look.ebony, 0.45), -0.42), silver = (look) => mix(look.ground, look.ivory, 0.6);
function pipe(g, look, pts, r, L, color = look.brass) {
  g.line(pts, { stroke: look.edge, thick: 2 * r + 2.4 * g.px, cap: "butt" }).line(pts, { stroke: shade(color, -0.4), thick: 2 * r, cap: "butt" });
  for (const [w, off, c] of [[0.88, 0.11, -0.2], [0.7, 0.18, -0.04], [0.5, 0.26, 0.1], [0.3, 0.34, 0.3], [0.13, 0.4, 0.62]]) g.with({ at: [L[0] * r * off, L[1] * r * off] }, () => g.line(pts, { stroke: shade(color, c), thick: 2 * r * w, cap: "butt" }));
}
/** A short length of wider tube around a tube, with square ends. hole: leave the cut-open middle as it is, this far to each side. */
function collar(g, look, q, r, L, hole = 0) {
  const n = q.map((_, i) => perp(unit(sub(q[Math.min(i + 1, q.length - 1)], q[Math.max(i - 1, 0)])))), side = (w) => q.map((p, i) => add(p, n[i], w)), w = r + 1.2 * g.px;
  for (const [a, b] of hole ? [[hole, w], [-w, -hole]] : [[-w, w]]) g.with({ clip: [...side(a), ...side(b).reverse()] }, () => pipe(g, look, q, r, L)).line([0, q.length - 1].map((i) => [add(q[i], n[i], a), add(q[i], n[i], b)]), { stroke: look.edge, width: 1.1, cap: "butt" });
}
/** The near side of a tube cut away. */
function bore(g, look, pts, r, L) { if (pts.length < 2) return; const c = inside(look); g.line(pts, { stroke: look.edge, thick: 2 * r + 1.6 * g.px, cap: "butt" }).line(pts, { stroke: c, thick: 2 * r, cap: "butt" }).with({ at: [-L[0] * r * 0.3, -L[1] * r * 0.3] }, () => g.line(pts, { stroke: shade(c, 0.13), thick: r * 0.9, cap: "butt" })); }
/** The string, lit from the upper left wherever it turns. */
export const thread = (g, look, pts, thick, L, color = look.string) => pts.length > 1 && g.cord(pts, thick, color, { twist: thick / g.px > 9 ? thick * 0.8 : 0, light: 0 }).with({ at: [L[0] * thick * 0.27, L[1] * thick * 0.27] }, () => g.line(pts, { stroke: shade(color, 0.6), thick: thick * 0.14, cap: "butt" }));
const sleeve = (g, look, p, long, r, L, up = false) => { const d = up ? [0, 1] : [1, 0]; collar(g, look, [add(p, d, -long / 2), add(p, d, long / 2)], r, L); };
/** A tube whose radius changes along its length, painted in bands from the lit side to the dark side. */
function flared(g, look, pts, radii, L, color, k = 1) {
  const n = pts.map((_, i) => perp(unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])))), side = (f) => pts.map((p, i) => add(p, n[i], radii[i] * f)), up = n[pts.length >> 1][0] * L[0] + n[pts.length >> 1][1] * L[1], N = 13;
  g.with({ alpha: k }, () => { for (let j = 0; j < N; j++) { const f = -1 + (2 * j) / N, m = f + 1 / N, c = 0.66 * m * up + 0.75 * Math.sqrt(1 - m * m); g.poly([...side(f), ...side(1).reverse()], { fill: shade(color, c > 0.9 ? 0.55 : clamp((c - 0.5) * 0.95, -0.42, 0.4)) }); } g.poly([...side(1), ...side(-1).reverse()], { stroke: look.edge, width: 1.3 }); });
  return { side, n };
}
const BELL = 330, horn = (d) => (13.9 / (d + 13.9)) ** 0.7, bellR = (d) => 6 + (55 * (horn(d) - horn(BELL))) / (1 - horn(BELL));
/** The bell, the last 330 mm of the tube. open: how much of it is cut away, from the narrow end to the rim. */
function bell(g, look, R, L, fat, open) {
  const pts = R.piece(R.len - BELL, R.len), long = range(47, (i) => BELL * (1 - (1 - i / 46) ** 2)), a = pts[0], d = unit(sub(pts.at(-1), a)), row = long.map((s) => add(a, d, s)), radii = long.map((s) => bellR(BELL - s) * fat), rim = row.at(-1), n = perp(d), turned = Math.atan2(d[1], d[0]);
  if (open < 1) { flared(g, look, row, radii, L, look.brass); g.with({ at: rim, rot: turned }, () => g.ellipse([0, 0], 12 * fat, 61 * fat, { fill: shade(look.brass, 0.1), stroke: look.edge, width: 1.3 }).ellipse([1 * fat, 0], 9.6 * fat, 58 * fat, { fill: g.linear([0, -58 * fat], [0, 58 * fat], [[0, shade(look.brass, -0.55)], [0.55, shade(look.brass, -0.3)], [1, shade(look.brass, 0.12)]]), stroke: look.edge, width: 0.9 }).ellipse([3 * fat, 0], 5 * fat, 27 * fat, { fill: alpha(inside(look), 0.45) })); }
  if (open > 0) g.with({ clip: open < 1 ? [[0, 1], [1, 1], [1, -1], [0, -1]].map(([x, y]) => add(add(a, d, x * (BELL + 6) * open), n, y * 70 * fat)) : undefined }, () => { const e = (f, k = 0) => row.map((p, i) => add(p, n, (radii[i] - k) * f)); g.poly([...e(1), ...e(-1).reverse()], { fill: inside(look) }); const w = 1.6 * fat; g.with({ clip: [...e(1), ...e(-1).reverse()] }, () => g.line(e(L[0] * n[0] + L[1] * n[1] > 0 ? -1 : 1), { stroke: shade(inside(look), 0.13), thick: 22 * fat })); for (const f of [1, -1]) g.line(e(f), { stroke: look.edge, thick: w + 2.4 * g.px, cap: "butt" }).line(e(f), { stroke: shade(look.brass, f * (n[0] * L[0] + n[1] * L[1]) > 0 ? 0.35 : -0.05), thick: w, cap: "butt" }); for (const f of [1, -1]) g.circle(e(f).at(-1), 2.4 * fat, { fill: look.brass, stroke: look.edge, width: 1.1 }); });
}
const CUP = through([[0, 13], [1.6, 13.8], [4.4, 13.2], [13, 12], [21, 9.4], [27, 6.2], [32, 5], [38, 5.5], [70, 6.4]], 6), HOLLOW = through([[1, 10], [9, 9.3], [16, 7], [22, 3.2], [27, 1.9], [34, 2.2], [70, 4.6]], 6);
function mouthpiece(g, look, R, L, fat, open) { const p = R.pts[0], q = R.piece(0, 72), d = unit(sub(q.at(-1), p)), row = CUP.map(([s]) => add(p, d, s)); flared(g, look, row, CUP.map((c) => c[1] * fat), L, silver(look)); if (open > 0) { const n = perp(d), e = (f) => HOLLOW.map(([s, r]) => add(add(p, d, s), n, r * f * fat)); g.poly([...e(1), ...e(-1).reverse()], { fill: inside(look), alpha: open, stroke: look.edge, width: 0.8 }); } }
// ---- A valve. kind 0, 1, 2 from the mouthpiece side, p: 0 up to 1 down, cut: 0 closed, 1 cut open. The origin is the middle of the casing.
const shiftBy = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
const Y1 = LOW - 2 * Q, Y0 = Y1 - 2 * Q, LOOPS = [walk([-19, Y0], PI, [[L1, 0], [Q * PI, -PI], [L1, 0]]), walk([Q, LOW - 5], -PI / 2, [[H2, 0], [Q * PI, -PI], [H2, 0]]), walk([19, Y1], 0, [[L3, 0], [Q * PI, -PI], [L3, 0]])];
const HOLES = [[walk([19, LOW], PI, PASS[0].slice(0, 3).concat([[16, 0]])), walk([-19, Y1], 0, [[6.5, 0], [Q * PI, PI], [6.5, 0]])], [walk([19, LOW], PI, [[6.5, 0], [2.5 * PI, PI / 2]]), walk([-Q, LOW - 5], PI / 2, [[2.5 * PI, PI / 2], [6.5, 0]])], [walk([19, LOW], PI, [[6.5, 0], [Q * PI, PI], [6.5, 0]]), walk([19, Y0], PI, [[16, 0], [5.5 * PI, -PI / 2], [8, 0], [5.5 * PI, PI / 2]])]];
function button(g, look, p) { const y = -76 + STROKE * p, m = silver(look); g.rect(-2.6, y, 5.2, -52 - y, { fill: g.linear([-3, 0], [3, 0], [[0, shade(m, 0.3)], [0.5, m], [1, shade(m, -0.35)]]), stroke: look.edge, width: 1 }).rect(-11, y - 4, 22, 5, { r: 1.6, fill: g.linear([-12, 0], [12, 0], [[0, shade(look.brass, 0.3)], [0.4, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.1 }).poly(range(25, (i) => { const c = Math.cos((PI * i) / 24), h = Math.sin((PI * i) / 24); return [-9 * Math.sign(c) * Math.sqrt(Math.abs(c)), y - 4 - 4 * Math.sqrt(Math.max(0, h))]; }), { fill: g.linear([-9, y - 9], [9, y - 5], [[0, shade(look.ivory, 0.6)], [0.5, look.ivory], [1, shade(look.ivory, -0.22)]]), stroke: look.edge, width: 1.1 }); }
function caps(g, look) { const F = (w) => g.linear([-w, 0], [w, 0], [[0, shade(look.brass, 0.1)], [0.28, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.42)]]); for (const [y, h, w] of [[-58, 13, 24], [74, 11, 24]]) g.rect(-w, y, 2 * w, h, { r: 2, fill: F(w), stroke: look.edge, width: 1.2 }).line(range(15, (i) => { const x = w * Math.sin(-1.4 + i * 0.2); return [[x, y + 2.5], [x, y + h - 2.5]]; }), { stroke: shade(look.brass, -0.5), width: 0.9, alpha: 0.7, cap: "butt" }); g.rect(-6, 85, 12, 4, { r: [0, 0, 2, 2], fill: F(7), stroke: look.edge, width: 1 }); return F; }
export function valve(g, look, { kind, p, cut, L }) {
  const F = caps(g, look), dy = STROKE * p, steel = shade(silver(look), -0.06), dark = inside(look);
  button(g, look, p);
  g.rect(-22, -46, 44, 121, { fill: F(22), stroke: look.edge, width: 1.3 });
  for (const y of [-39, 69]) g.line([[-22, y], [22, y]], { stroke: shade(look.brass, -0.45), width: 1, alpha: 0.7 });
  if (cut > 0) g.with({ clip: cut < 1 ? [[-24, -48], [24, -48], [24, lerp(-48, 76, smooth(cut))], [-24, lerp(-48, 76, smooth(cut))]] : undefined }, () => { // the front comes off from the top down
    g.rect(-22, -46, 44, 121, { fill: shade(look.brass, 0.06), stroke: look.edge, width: 1.3 }).hatch([[-22, -46], [22, -46], [22, 75], [-22, 75]], { gap: 5 * g.px, stroke: shade(look.brass, -0.55), alpha: 0.6 }).rect(-19.2, -45, 38.4, 118, { fill: dark, stroke: look.edge, width: 1 });
    // the spring under the plug
    g.spring([0, 50 + dy], [0, 73], { turns: 4, r: 10.5, color: shade(look.brass, 0.2), thick: 1.5 });
    // ports through the casing
    const ports = [[1, LOW], [-1, LOW], ...(kind === 1 ? [] : [[kind ? 1 : -1, Y1], [kind ? 1 : -1, Y0]])];
    for (const [e, y] of ports) g.rect(e > 0 ? 18.6 : -22.6, y - 4.7, 4, 9.4, { fill: dark }).line([[[e * 19.2, y - 4.7], [e * 22.4, y - 4.7]], [[e * 19.2, y + 4.7], [e * 22.4, y + 4.7]]], { stroke: look.edge, width: 1.1 });
    g.rect(-2.6, -46, 5.2, 17 + dy, { fill: shade(steel, -0.12), stroke: look.edge, width: 1 });
    g.with({ at: [0, dy] }, () => {
      const body = [[-18.8, -30], [18.8, -30], [18.8, 50], [-18.8, 50]]; g.poly(body, { fill: g.linear([-22, -34], [22, 52], [[0, shade(steel, 0.3)], [1, shade(steel, -0.1)]]), stroke: look.edge, width: 1.2 }).hatch(body, { gap: 8 * g.px, stroke: look.soft, alpha: 0.4 });
      g.with({ clip: body }, () => { for (const h of [[[19, LOW], [-19, LOW]], ...HOLES[kind].map((q) => shiftBy(q, 0, -STROKE))]) g.line(h, { stroke: look.edge, thick: 11.4 + 2 * g.px, cap: "butt" }).line(h, { stroke: shade(look.brass, 0.12), thick: 11.4, cap: "butt" }).line(h, { stroke: look.edge, thick: 9.4 + 1.6 * g.px, cap: "butt" }).line(h, { stroke: dark, thick: 9.4, cap: "butt" }).with({ at: [-L[0] * 1.8, -L[1] * 1.8] }, () => g.line(h, { stroke: shade(dark, 0.13), thick: 3.8, cap: "butt" })); });
      if (kind === 1) for (const e of [-1, 1]) g.circle([e * Q, LOW - 5 - STROKE], 4.7, { fill: shade(dark, -0.3), stroke: look.edge, width: 1 });
    });
  });
}
function loop(g, look, kind, L, open, tube = true) { const q = LOOPS[kind]; if (tube) pipe(g, look, q, 6, L); if (kind !== 1) { const e = kind ? 1 : -1; for (const y of [Y0, Y1]) sleeve(g, look, [e * 29, y], 8, 7.1, L); } else for (const x of [-Q, Q]) sleeve(g, look, [x, LOW - 9], 6, 7.1, L, true); if (tube) bore(g, look, upto(q, open), 4.7, L); }
/** The trumpet. down: how far each valve is pressed. o: { un: pulled out straight, open: how far the cut-away has run along the tube, cut and cutLast: valves cut open, L: the light, fat: thickness, bare: no valves } */
export function trumpet(g, look, down, o) {
  const { un = 0, open = 1, cut = 0, cutLast = 0, L, fat = 1, bare } = o, on = down.map((p) => p > 0.5), R = route(on, un), th = 3.2 * fat, a3 = R.at[2][0], b1 = R.at[0][1], end = R.len - BELL;
  const reach = open * (R.len + 60), drop = 1000 * part(un, 0, 0.62) ** 2, body = !bare && drop < 1000, seen = (v) => Math.max(part(cut, 0, 0.45), v === 2 ? cutLast : 0), held = (f) => body && g.with({ at: [0, drop] }, f); // the valves and all their clips fall away before the tube is pulled straight
  const tube = (a, b) => { pipe(g, look, R.piece(a, b), 6 * fat, L); if (reach > a) bore(g, look, R.piece(a, Math.min(b, reach)), 4.7 * fat, L); }, strand = (a, b, c) => { const e = Math.min(b, reach); if (e > a + 0.1) thread(g, look, R.piece(a, e), th, L, c); };
  const way = (v) => { const [a, b] = R.at[v], p = down[v], x = EXTRA[v], m = (a + b) / 2; if (!on[v]) return strand(a, lerp(b, a, part(p, 0.05, 0.4))); const e = un ? b : lerp(a, b, part(p, 0.55, 1)); strand(a, Math.min(e, m - x / 2)); strand(m - x / 2, Math.min(e, m + x / 2), look.amber); strand(m + x / 2, e); };
  const hole = 4.7 * fat + 0.8 * g.px, band = (s) => collar(g, look, R.piece(s - 5.5, s + 5.5), 7.2 * fat, L, reach > s ? hole : 0); // a sleeve that keeps its place on the tube
  const casts = [R.piece(0, a3), ...(un ? [R.piece(a3, b1)] : []), R.piece(b1, R.len - 60)], loose = un > 0.55; // once it no longer crosses itself it is drawn as one tube
  for (let i = 1; i <= 7; i++) g.with({ at: [-L[0] * 1.6 * i, -L[1] * 1.6 * i] }, () => { for (const q of casts) g.line(q, { stroke: look.shadow, thick: 12 * fat, alpha: 0.075, cap: "butt" }); held(() => { for (const k of [0, 2]) if (!un || !on[k]) g.with({ at: [AT[k], 0] }, () => g.line(LOOPS[k], { stroke: look.shadow, thick: 12, alpha: 0.07, cap: "butt" })); g.rect(-74, -58, 148, 146, { fill: look.shadow, alpha: 0.07 }); }); });
  // behind: from the first valve round the back bow and out through the bell
  tube(loose ? 68 : b1 - 2, end + 2); bell(g, look, R, L, fat, part(reach, end, R.len + 6)); for (const s of [b1 + B - 97, b1 + B - 45 + 38 * PI]) band(s); if (!loose) strand(b1 - 2, R.len);
  const brace = 10 * (1 - part(un, 0, 0.1)); if (brace > 0) for (const x of [-120, 118]) g.rect(x - 2, -29 - brace / 2, 4, brace, { fill: look.brass, stroke: look.edge, width: 1 });
  // what the valves were hiding, then in front: from the mouthpiece round the tuning slide to the third valve
  const amber = () => { for (const v of [2, 1, 0]) if (on[v]) { const m = (R.at[v][0] + R.at[v][1]) / 2; strand(m - EXTRA[v] / 2, m + EXTRA[v] / 2, look.amber); } };
  if (un && !loose) { tube(a3 - 2, b1 + 2); strand(a3 - 2, b1 + 2); amber(); }
  if (!loose) tube(68, a3 + 2); mouthpiece(g, look, R, L, fat, part(reach, 0, 60)); collar(g, look, R.piece(66, 100), 7.4 * fat, L, reach > 84 ? hole : 0); for (const s of [T - 30 - START[0], T + 30 - START[0] + 29 * PI]) band(s);
  if (loose) { strand(20, R.len); amber(); } else strand(20, a3 + 2);
  const ring = (p, k) => g.circle(p, 8 * k, { stroke: look.edge, thick: 4.4 * k }).circle(p, 8 * k, { stroke: look.brass, thick: 2.8 * k });
  if (un && on[2] && !bare) { const s = R.at[2][0] + 27 + 2 * Q * PI + L3, k = lerp(1, 1.9, smooth(un)); ring(add(R.piece(s, s + 1)[0], [0, -(5 + 8 * fat)]), k); } // the finger ring stays on its loop
  const lit = (v) => part(reach, R.at[v][0] - 60, R.at[v][0] + 260);
  if (!un) for (const [x, v] of [[26, 2], [-26, 1]]) { const q = [[x + 6, LOW], [x - 6, LOW]]; pipe(g, look, q, 6, L); if (reach > R.at[v][1]) { bore(g, look, q, 4.7, L); thread(g, look, q, th, L); } }
  held(() => {
    for (const v of [0, 2]) g.with({ at: [AT[v], 0] }, () => loop(g, look, v, L, lit(v), !un || !on[v]));
    if (!un || !on[2]) ring([AT[2] + 19 + L3 - 14, Y0 - 13], 1);
    for (const v of [0, 1, 2]) g.with({ at: [AT[v], 0] }, () => valve(g, look, { kind: v, p: down[v], cut: seen(v), L }));
    g.with({ at: [AT[1], 0] }, () => loop(g, look, 1, L, open * smooth(seen(1)), !un || !on[1]));
  });
  if (body) for (const v of [0, 1, 2]) { const k = smooth(seen(v)); if (k > 0) g.with({ clip: k < 1 && !un ? [[AT[v] - 24, -48], [AT[v] + 24, -48], [AT[v] + 24, lerp(-48, 76, k)], [AT[v] - 24, lerp(-48, 76, k)]] : undefined }, () => way(v)); }
  return R;
}
/** Hot Cross Buns, the first tune most players learn. It needs three notes, and one valve or two for the lower ones. t in seconds. */
const MI = [0, 0, 0], RE = [1, 0, 0], DO = [0, 1, 1], BUNS = [[MI, 1], [RE, 1], [DO, 2]], SONG = [...BUNS, ...BUNS, ...range(4, () => [DO, 0.5]), ...range(4, () => [RE, 0.5]), ...BUNS, [MI, 2, 0]], PACE = 0.5, BAR = SONG.reduce((a, n) => a + n[1], 0) * PACE;
export function tune(t) { let q = mod(t, BAR), i = 0; while (q >= SONG[i][1] * PACE && i < SONG.length - 1) q -= SONG[i++][1] * PACE; const [to, l, on = 1] = SONG[i], [was] = SONG[(i + SONG.length - 1) % SONG.length], k = smooth(part(q, 0, 0.1)); return { down: to.map((p, v) => lerp(was[v], p, k)), loud: on && q < l * PACE - 0.06 ? 1 : 0 }; }
/** The air in a straight tube, as grains. s: where the push is. way: 1 where the grains are packed together, -1 for the echo, where they are thinned out. */
export function air(g, look, R, s, way, fat, k) {
  const gap = Math.max(10, 11 * g.px), r = 4.7 * fat, end = R.len - BELL, c = mix(look.ground, look.ivory, 0.6);
  for (let i = 0; i < (R.len - 96) / gap; i++) for (let j = 0; j < 4; j++) { const id = i * 4 + j, x0 = 86 + (i + hash(id, 41)) * gap, u = (x0 - s) / 72, x = x0 - way * 50 * u * Math.exp((-u * u) / 2), w = x > end ? (bellR(Math.max(0, R.len - x)) - 1.6) * fat : r; if (x > R.len - 3) continue; g.dot([START[0] + x, START[1] + ((j - 1.5) * 0.44 + 0.24 * (hash(id, 42) - 0.5)) * w * 1.08], g.px > 1.8 ? 0.85 : 1.2, c, { alpha: 0.85 * k }); }
}
/** A push of packed air (or the echo) somewhere along the tube, as a soft patch of color. */
export function push(g, look, R, s, r, color, k = 1) {
  const a = Math.max(72, s - 150), b = Math.min(R.len - 40, s + 150); if (b - a < 4) return;
  const q = R.piece(a, b); g.line(q, { stroke: g.linear(q[0], q.at(-1), range(13, (i) => [i / 12, alpha(color, 0.95 * k * Math.exp(-(((lerp(a, b, i / 12) - s) / 62) ** 2)))])), thick: 2 * r, cap: "butt" });
}
