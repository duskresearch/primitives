// Drawings for the bias page: cloth woven in a hinged frame, and a dress cut on the slant.
import { TAU, add, clamp, deg, hash, lerp, polar, rad, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { FORM, R, cloth, dusk, form, yarn } from "./parts.mjs";

// ---- The frame. Threads and sticks keep their length. Only the angle between the two sets can change.
export const GAP = 24, N = 5, HALF = N * GAP + 38; // threads from -N to N, HALF is half a stick, hinge to hinge
export const TOUCH = deg(Math.asin((2 * R) / GAP)); // the angle at which neighboring threads lie side by side
/** pull: 0 a square, 1 as far as the threads allow. axis: the way it is pulled, in degrees. turn: degrees the whole frame is turned from that. */
export function rack(pull, axis = 0, turn = 0) {
  const phi = lerp(90, TOUCH, pull), u = (d) => polar(1, rad(axis + turn + d)), a = u(phi / 2), b = u(-phi / 2), at = (p, q) => [a[0] * p + b[0] * q, a[1] * p + b[1] * q];
  return { phi, a, b, at, tip: at(HALF, HALF), side: at(HALF, -HALF), long: Math.SQRT2 * Math.cos(rad(phi / 2)), wide: Math.SQRT2 * Math.sin(rad(phi / 2)) };
}
/** How far to pull so that the corner lands a distance d from the middle. */
export const pullFor = (d) => (90 - 2 * deg(Math.acos(clamp(d / (2 * HALF), 0, 1)))) / (90 - TOUCH);
const kept = new Map();
function weave(look, F, key) {
  let l = kept.get(key); if (l) return l; if (kept.size > 90) kept.clear();
  const z = (i, j) => ((i + j) % 2 ? -1 : 1) * R * 0.95, path = (put, i, s) => { const p = [[...put(-HALF), 0]]; for (let j = -N; j <= N; j++) { const z0 = s * z(i, j), z1 = j < N ? s * z(i, j + 1) : 0, w = j < N ? GAP : HALF - N * GAP; for (let k = 0; k < 6; k++) p.push([...put(j * GAP + (w * k) / 6), lerp(z0, z1, smooth(k / 6))]); } p.push([...put(HALF), 0]); return p; };
  l = [...range(2 * N + 1, (k) => ({ color: look.wool, pts: path((t) => F.at((k - N) * GAP, t), k - N, -1) })), ...range(2 * N + 1, (k) => ({ color: look.yarn, pts: path((t) => F.at(t, (k - N) * GAP), k - N, 1) }))];
  kept.set(key, l); return l;
}
/** Paints the crossings at any slant: all pale threads, all blue ones over them, then the places where a pale thread comes over a blue one, cut to the slant of its neighbors. */
function cross(g, look, F, list) {
  const pale = list.slice(0, 2 * N + 1), blue = list.slice(2 * N + 1), si = Math.sin(rad(F.phi)), s = 6.7 / si, e = GAP - 6.35 / si, v = g.env.view;
  const box = (i, j, p, q) => [[-p, -q], [p, -q], [p, q], [-p, q]].map(([x, y]) => F.at(i * GAP + x, j * GAP + y)), seen = (c) => c[0] > v[0] - 30 && c[0] < v[2] + 30 && c[1] > v[1] - 30 && c[1] < v[3] + 30, all = range((2 * N + 1) ** 2, (k) => [Math.floor(k / (2 * N + 1)) - N, (k % (2 * N + 1)) - N]).filter(([i, j]) => seen(F.at(i * GAP, j * GAP)));
  g.line(list.map((y) => [y.pts[0], y.pts.at(-1)].map((p) => [p[0] + 4, p[1] + 6])), { stroke: look.shadow, thick: 14, alpha: 0.2, cap: "butt" });
  const macro = R / g.px > 40, wide = (macro ? [2.1, 1.92, 1.74, 1.56, 1.4, 1.26] : [1.85, 1.35]).map((k) => (6 * k) / si), soft = (boxes) => boxes.forEach((b, k) => b.length && g.poly(b, { fill: look.shadow, alpha: macro ? 0.05 + 0.02 * k : [0.2, 0.27][k] })); // the shadow a thread throws on the one below it
  const lay = (y) => { const on = y.pts.map((p, k) => (seen(p) ? k : -1)).filter((k) => k >= 0); if (on.length) { const at = (k) => (y.s ??= upto(y.pts))[k]; yarn(g, look, y.pts, { color: y.color, from: at(Math.max(0, on[0] - 1)), to: at(Math.min(y.pts.length - 1, on.at(-1) + 1)) }); } };
  pale.forEach(lay); // i counts pale threads, j blue ones
  const under = all.filter(([i, j]) => !((i + j) % 2)), over = all.filter(([i, j]) => (i + j) % 2);
  soft(wide.map((w) => under.map(([i, j]) => box(i, j, 5.75 / si, Math.min(w, GAP / 2)))));
  blue.forEach(lay);
  soft(wide.map((w) => over.map(([i, j]) => box(i, j, Math.min(w, GAP / 2), 5.75 / si))));
  for (const [i, j] of over) { const m = HALF + j * GAP; g.with({ clip: box(i, j, s, e) }, () => yarn(g, look, pale[i + N].pts, { color: look.wool, from: m - e - s, to: m + e + s })); }
}
function stick(g, look, p, q, seed) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), rot = Math.atan2(q[1] - p[1], q[0] - p[0]), w = 13, e = 17, up = Math.cos(rot) > 0 ? 1 : -1, c = shade(look.wood, seed % 2 ? 0.14 : 0.04);
  g.with({ at: p, rot }, () => {
    g.rect(-e, -w, L + 2 * e, w * 2, { fill: c, r: w }).line(range(6, (i) => { const y = lerp(-w + 3.4, w - 3.4, i / 5); return range(31, (k) => { const x = lerp(-e + 5, L + e - 5, k / 30); return [x, y + 0.7 * Math.sin(x / 41 + i + seed) + 0.5 * Math.sin(x / 17 + seed * 3)]; }); }), { stroke: shade(c, -0.42), width: 0.9, alpha: 0.45 });
    g.line([[-e + 9, -up * (w - 1.6)], [L + e - 9, -up * (w - 1.6)]], { stroke: shade(c, 0.55), thick: 1.7, alpha: 0.7 }).line([[-e + 9, up * (w - 2)], [L + e - 9, up * (w - 2)]], { stroke: shade(c, -0.4), thick: 3, alpha: 0.55 }).rect(-e, -w, L + 2 * e, w * 2, { stroke: look.edge, width: 1.3, r: w });
  });
}
const nail = (g, look, c, r) => g.circle(add(c, [r * 0.4, r * 0.6]), r * 1.05, { fill: look.shadow, alpha: 0.3 }).circle(c, r, { fill: g.radial(add(c, [-r * 0.3, -r * 0.4]), r * 1.3, [[0, shade(look.ochre, 0.6)], [0.45, look.ochre], [1, shade(look.ochre, -0.4)]]), stroke: look.edge, width: 1.1 });
export function hinged(g, look, F, key) {
  const c = [F.at(-HALF, -HALF), F.at(HALF, -HALF), F.at(HALF, HALF), F.at(-HALF, HALF)], pairs = [[0, 1], [3, 2], [0, 3], [1, 2]];
  g.with({ at: [9, 14] }, () => { for (const [i, j] of pairs) g.line([c[i], c[j]], { stroke: look.shadow, thick: 28, alpha: 0.13 }); });
  pairs.forEach(([i, j], k) => stick(g, look, c[i], c[j], k + 1));
  cross(g, look, F, weave(look, F, key));
  for (let k = -N; k <= N; k++) for (const e of [-HALF, HALF]) { nail(g, look, F.at(k * GAP, e), 5.2); nail(g, look, F.at(e, k * GAP), 5.2); }
  for (const p of c) { nail(g, look, p, 10); g.circle(p, 3.2, { fill: shade(look.ochre, -0.35), stroke: look.edge, width: 1 }); }
  return c;
}
/** A red cord pulling outward from p along d. */
export function cord(g, look, p, d, k = 1) {
  const q = add(p, d, 15); g.circle(add(p, d, 13), 9, { stroke: look.edge, thick: 5 }).circle(add(p, d, 13), 9, { stroke: look.steel, thick: 3 });
  yarn(g, look, [add(q, d, 7), add(q, d, 460)], { r: 5, color: look.madder, shadow: 6 });
}

// ---- The dress. Its threads run at 45 degrees. Where the cloth is drawn in to a width k of what it was, it gets longer by sqrt(2 - k * k), because the threads keep their length.
const TOPY = -318, LONG = 960, LOOSE = 203, STEPS = 160, edgeAt = (y) => { let i = 1; while (i < FORM.length - 1 && FORM[i][1] < y) i++; const [a, b] = [FORM[i - 1], FORM[i]]; return lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1))); };
const flat = (Y) => LOOSE + 62 * clamp((Y - 470) / 490) ** 1.5, body = (y, Y) => (y < 190 ? edgeAt(y) + 6 : flat(Y)), dresses = new Map();
function gown(cling) {
  const key = Math.round(cling * 60); let D = dresses.get(key); if (D) return D;
  const rows = []; let y = TOPY; for (let i = 0; i <= STEPS; i++) { const Y = (i / STEPS) * LONG, w = lerp(flat(Y), Math.min(flat(Y), body(y, Y)), key / 60), k = w / flat(Y); rows.push({ y, w, k }); y += (LONG / STEPS) * Math.sqrt(Math.max(0.1, 2 - k * k)); }
  const put = (X, Y) => { const f = (Y / LONG) * STEPS, i = clamp(Math.floor(f), 0, STEPS - 1), u = f - i, r = rows[i], q = rows[i + 1], low = smooth((Y / LONG - 0.55) / 0.45); return [X * lerp(r.k, q.k, clamp(u)), lerp(r.y, q.y, u) + 9 * low * Math.cos((X / LOOSE) * 10.5 + 0.6)]; };
  const wideAt = (y) => { const i = Math.max(1, rows.findIndex((r) => r.y >= y)); return rows[i].w; }, arm = TOPY + 78, side = (m) => rows.filter((r) => r.y > arm).map((r) => [m * r.w, r.y]), hem = range(81, (i) => put(lerp(1, -1, i / 80) * flat(LONG), LONG));
  const W = wideAt(arm), top = through([[-W, arm], [-W * 0.8, arm - 26], [-104, TOPY - 34], [-48, TOPY + 18], [0, TOPY + 46], [48, TOPY + 18], [104, TOPY - 34], [W * 0.8, arm - 26], [W, arm]], 8);
  D = { put, top, ring: [...top, ...side(1), ...hem, ...side(-1).reverse()], hem: rows.at(-1).y }; dresses.set(key, D); return D;
}
const upto = (pts) => { let s = 0; return pts.map((p, i) => (s += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)); };
const C = 15, M = 80, SACK = gown(0); // cells of the cloth, and how many. SACK is the dress before it stretched
export function dress(g, look, at, cling) {
  const D = gown(cling), c = look.linen; form(g, look, at, { drop: 960 });
  g.with({ at }, () => {
    for (const m of [-1, 1]) { const s = through([[m * 104, TOPY - 26], [m * 101, TOPY - 74], [m * 94, TOPY - 113]], 8); g.line(s, { stroke: look.edge, thick: 9.4 }).line(s, { stroke: c, thick: 6.8 }); }
    const was = smooth(clamp((cling - 0.25) / 0.6)); if (was > 0) g.poly(SACK.ring, { stroke: look.ink, width: 1.4, dash: [5, 5], alpha: was * 0.8 });
    g.poly(D.ring.map((p) => add(p, [9, 13])), { fill: look.shadow, alpha: 0.18 });
    const map = (u, v) => D.put((u - v) * C * Math.SQRT1_2, (u + v) * C * Math.SQRT1_2 - 380), tone = (i) => (i % 6 !== 2 && i % 6 !== 3 ? shade(c, 0.1) : look.yarn); // stripes two threads wide, so a line still reads as a line up close
    cloth(g, look, { cols: M, rows: M, map, clip: D.ring, warp: tone, weft: tone, detail: 90, bends: 40, fine: clamp(0.3 + (C / g.px - 12) / 60, 0.3, 0.6) });
    g.with({ clip: D.ring }, () => {
      g.poly(D.ring, { fill: g.linear([-215, 0], [215, 0], [[0, alpha(look.shadow, 0.3)], [0.2, alpha(look.shadow, 0.03)], [0.42, alpha(look.shadow, 0)], [0.7, alpha(look.shadow, 0.13)], [1, alpha(look.shadow, 0.48)]]) });
      for (const [x, w, a] of [[-168, 24, 0.15], [-104, 30, 0.12], [-28, 26, 0.13], [50, 32, 0.16], [128, 34, 0.2]]) { const from = 430 + 60 * Math.sin(x); g.poly([...range(20, (i) => D.put(x * lerp(1, 1.24, i / 19), lerp(from, LONG + 30, i / 19))), ...range(20, (i) => D.put(x * lerp(1.24, 1, i / 19) + w * lerp(1, 0, i / 19), lerp(LONG + 30, from, i / 19)))], { fill: look.shadow, alpha: a }); }
    });
    g.poly(D.ring, { stroke: look.edge, width: 1.4 }).line(D.top.map((p) => add(p, [0, 6])), { stroke: dusk(look, c, 0.6), width: 1, alpha: 0.7 });
  });
}
