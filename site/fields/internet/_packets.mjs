// Cards that stand on a cable like dominoes, and the film they are cut from.
// Measures on the floor: a to the right, b away from the reader. On the page that is [a, -b * SE]. Upright things are stretched so that 124 high still reads as 124 on the page.
import { clamp, lerp, mod, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { VIEW } from "./parts.mjs";

const YAW = rad(VIEW.yaw), CY = Math.cos(YAW), SY = Math.sin(YAW), SE = Math.sin(rad(VIEW.pitch)), CE = Math.cos(rad(VIEW.pitch)), UP = 1 / CE;
export const W = (a, b, z = 0) => [a * CY + b * SY, b * CY - a * SY, z];
export const page = (a, b, z = 0) => [a, -b * SE - z * CE];
export const SLOT = 116, BEND = 122;

/** The winding cable. s is the distance from its near end: the front row runs left for `first`, then every row is `long`. th is the heading in degrees, 180 for left. */
export const winding = (first, long) => (s) => {
  if (s <= first) return { a: first - s, b: 0, th: 180 };
  s -= first;
  for (let r = 0; ; r++) {
    const left = r % 2 === 0, half = Math.PI * BEND, f = s / BEND, mid = (2 * r + 1) * BEND;
    if (s < half) return left ? { a: -BEND * Math.sin(f), b: mid - BEND * Math.cos(f), th: 180 - (f * 180) / Math.PI } : { a: long + BEND * Math.sin(f), b: mid - BEND * Math.cos(f), th: (f * 180) / Math.PI };
    s -= half; if (s < long) return left ? { a: s, b: mid + BEND, th: 0 } : { a: long - s, b: mid + BEND, th: 180 }; s -= long;
  }
};

const slab = (w, h, r, n) => [[w / 2 - r, h - r, 0], [r - w / 2, h - r, 90], [r - w / 2, r, 180], [w / 2 - r, r, 270]].flatMap(([x, y, d]) => range(n + 1, (i) => { const p = polar(r, rad(d + (90 * i) / n), [x, y]); return [p[0], p[1] * UP]; }));
/** A card standing on the floor. { a, b, z, th: the way it is heading (180 shows the letter side, 0 the number side), color, wide, letter: (g), number: (g), depth, layer } */
export function tile(w, look, o) {
  const { a, b, z = 0, th, color, wide = 100, t = 13, r = 9, letter, number, layer = 0, fine = 3, alpha } = o, c = Math.cos(rad(th)), s = Math.sin(rad(th)), at = W(a, b, z * UP), n = W(-s, c), D = o.depth ?? w.depth(at), front = c < -0.02, back = c > 0.02;
  if (alpha != null && alpha < 0.01) return w;
  w.extrude({ at: [at[0] - (n[0] * t) / 2, at[1] - (n[1] * t) / 2, at[2]], turn: [["x", 90], ["z", th + 180 - VIEW.yaw]], shape: slab(wide, 124, r, fine), h: t, smooth: true, color, side: shade(color, -0.08), gloss: 0.12, depth: D, layer, alpha });
  const draw = front ? letter : back ? number : null, k = front ? 1 : -1; if (!draw) return w;
  const p = [at[0] + (k * n[0] * t) / 2, at[1] + (k * n[1] * t) / 2, at[2] + 62 * UP];
  return w.decal(p, W(-k * c, -k * s), [0, 0, -UP], alpha == null ? draw : (g) => g.with({ alpha }, () => draw(g)), { nudge: D - w.depth(p) - 0.3, layer });
}
const inset = (w, h, r) => [[w / 2 - r, h / 2 - r, 0], [r - w / 2, h / 2 - r, 90], [r - w / 2, r - h / 2, 180], [w / 2 - r, r - h / 2, 270]].flatMap(([x, y, d]) => range(7, (i) => polar(r, rad(d + 15 * i), [x, y])));
export const letters = (look, color, text) => (g) => {
  const wide = text.length * 100; g.poly(inset(wide - 14, 110, 5), { stroke: shade(color, -0.24), thick: 1.3 });
  [...text].forEach((c, i) => g.type(c, [(i - (text.length - 1) / 2) * 100, 27], 108, { fill: look.paper, weight: 500, base: "alphabetic" }));
};
/** The other side: a luggage label with the card's number, and the address under it. */
export const label = (look, color, n, address, pale) => (g) => {
  const rim = shade(color, -0.24), ink = pale ? look.edge : look.paper, text = String(n);
  g.poly(inset(86, 110, 5), { stroke: rim, thick: 1.3 }).poly([[-26, -52], [26, -52], [38, -40], [38, 21], [-38, 21], [-38, -40]], { fill: look.paper, stroke: rim, thick: 1.1 }).circle([0, -44], 2.6, { fill: rim });
  const size = Math.min(66, 122 / text.length); g.type(text, [0, size > 40 ? 12 : -8 + size * 0.2], size, { fill: look.edge, weight: 500, base: "alphabetic" });
  g.type(address, [0, 34], 12.6 * Math.min(1, 11.5 / address.length), { fill: ink, font: '"Libre Franklin", sans-serif', weight: 600 }).line([[-38, 46], [38, 46]], { stroke: ink, thick: 1, alpha: 0.6 });
};

/** One picture of the film: a moon coming up over the sea. M takes card measures (0,0 in the middle, y down) to the page, k times as wide. */
export const NIGHT = 14;
export function picture(g, look, M, i, k = 1) {
  const f = mod(i, NIGHT) / NIGHT, m = [lerp(-34, 34, f), 24 - 48 * Math.sin(Math.PI * f)], on = (l) => l.map(([x, y]) => M(x, y)), sea = mix(look.navy, look.sky, 0.34);
  const row = (y) => range(15, (j) => [-42 + j * 6, y]);
  g.poly(on([...row(-42), ...row(42).reverse()]), { fill: look.deep });
  g.poly(on(range(36, (j) => polar(14.5, (j / 36) * Math.PI * 2)).map(([x, y]) => [clamp(m[0] + x / k, -42, 42), m[1] + y])), { fill: look.paper });
  g.poly(on([...row(16).map(([x, y]) => [x, y + 1.6 * Math.sin(x * 0.16 + i)]), ...row(42).reverse()]), { fill: sea });
  g.poly([-40, -20, 0, 20, 40].flatMap((x) => [-52.5, 52.5].map((y) => on([[x - 4.3 / k, y - 4], [x + 4.3 / k, y - 4], [x + 4.3 / k, y + 4], [x - 4.3 / k, y + 4]]))), { fill: look.edge });
}
/** Picture i of the uncut film, between s - half and s + half on the cable. */
export function strip(w, look, at, s, i, half = SLOT / 2) {
  const mid = at(s), bent = Math.abs(at(s - half).th - at(s + half).th) > 1, K = bent ? 6 : 1, g = w.g, M = (x, y) => { const q = at(s - (x * half) / 50), p = page(q.a, q.b); return [p[0], p[1] - 62 + y]; };
  return w.paint(W(mid.a, mid.b), () => {
    for (let k = 0; k < K; k++) { const x0 = -50 + (k * 100) / K, x1 = x0 + 100 / K, q = at(s - ((x0 + x1) * half) / 100), c = Math.cos(rad(q.th)), n = W(-Math.sin(rad(q.th)), c).map((v) => v * (c < 0 ? 1 : -1)), fill = w.tone(n, look.sky); g.poly([M(x0, -62), M(x1, -62), M(x1, 62), M(x0, 62)], { fill, stroke: fill, width: 0.8 }); }
    picture(g, look, M, i, half / 50);
    const edge = (y) => range(K + 1, (k) => M(-50 + (k * 100) / K, y)); g.line(edge(-62).map(([x, y]) => [x, y - 1.6]), { stroke: shade(look.sky, 0.42), thick: 4, cap: "butt" }).line([edge(-65.6), edge(62)], { stroke: look.edge, width: 0.9 });
  });
}
/** Shadows on the floor, as one shape. list: { a, b, z, th, wide } */
export function shadows(w, look, list) {
  const g = w.g, D = [58, 14]; if (!list.length) return w;
  return w.paint([0, 0, 0], () => g.poly(list.filter((q) => (q.alpha ?? 1) > 0.5).map(({ a, b, z = 0, th, wide = 100 }) => { const c = (Math.cos(rad(th)) * wide) / 2, s = (Math.sin(rad(th)) * wide) / 2, k = z / 124, p = page(a, b), l = [p[0] - c + D[0] * k, p[1] + s * SE + D[1] * k], r = [p[0] + c + D[0] * k, p[1] - s * SE + D[1] * k], q = [l, r, [r[0] + D[0], r[1] + D[1]], [l[0] + D[0], l[1] + D[1]]]; return c * D[1] + s * SE * D[0] > 0 ? q : q.reverse(); }), { fill: look.shadow, alpha: 0.4 }), { layer: -1 });
}

/** A road down the page from `from`, `drop` long. bow is how far it swings out (soon, if full is under 1), amp and waves how much it winds. Distances along it are measured on the floor. */
export function lane(from, drop, [bow, amp = 0, waves = 0, full = 1]) {
  const pts = range(141, (i) => { const u = i / 140; return [from[0] + bow * (4 * u * (1 - u)) ** full + amp * Math.sin(2 * Math.PI * waves * u) * Math.sin(Math.PI * u) ** 0.8, from[1] + drop * u]; }), far = [0];
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], (pts[i][1] - pts[i - 1][1]) / SE));
  const at = (d) => { const i = clamp(far.findIndex((f) => f >= d), 1, 140), u = clamp((d - far[i - 1]) / (far[i] - far[i - 1])); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; };
  return { long: far.at(-1), at, floor: pts.map(([x, y]) => W(x, -y / SE)), upto: (d) => [...pts.filter((_, i) => far[i] < d), at(d)].map(([x, y]) => W(x, -y / SE)) };
}
export const ground = ([x, y], z = 0) => W(x, -y / SE, z * UP);
export const DOWN = SE; // how far down the page one floor unit goes
/** A small stop that a road runs through. */
export function bead(w, look, at, r = 25) {
  const D = w.depth(at), up = (z) => [at[0], at[1], z]; w.shadow([at[0] + 5, at[1] - 5, 0], r * 1.5, r * 1.5, 0.45);
  return w.cylinder({ at, r, h: 13, color: look.navy, n: 32, gloss: 0.2, depth: D, layer: 0.2 }).cylinder({ at: up(13), r: r * 0.92, h: 3, color: look.brass, n: 32, gloss: 0.4, depth: D - 1, layer: 0.2 }).cylinder({ at: up(15), r: r * 0.7, h: 3, color: look.paper, n: 32, depth: D - 2, layer: 0.2 });
}
/** Where a ribbon from top to foot is at v, 0 to 1. */
export const along = (top, foot, v) => { const e = v * v * v * (v * (v * 6 - 15) + 10); return [lerp(top[0], foot[0], e), lerp(top[1], foot[1], v)]; };
/** How far below the feet of the row the middle of its brass rail lies. */
export const RAIL = 7;
/** Ribbons from the row to the rack, later ones over earlier ones. They hang over a brass rail that the row of cards stands on. list: { top, foot, n, grown: 0 to 1 }, depth: where they sort, rail: { x, y, half: half its length } */
export function ribbons(w, look, list, depth, rail) {
  const g = w.g, C = look.coral;
  return w.paint([0, 0, 0], () => {
    const { x, y, half } = rail, r = 6.5; g.line([[x - half + 8, y + 9], [x + half + 8, y + 9]], { stroke: look.shadow, thick: 2 * r, alpha: 0.34, cap: "round" });
    g.rect(x - half, y - r, 2 * half, 2 * r, { fill: g.linear([0, y - r], [0, y + r], [[0, shade(look.brass, 0.12)], [0.24, shade(look.brass, 0.5)], [0.5, look.brass], [0.82, shade(look.brass, -0.4)], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1.1 });
    for (const e of [-1, 1]) g.circle([x + e * half, y], r * 1.55, { fill: look.brass, stroke: look.edge, width: 1.1 }).circle([x + e * half - 2.6, y - 3], r * 0.5, { fill: shade(look.brass, 0.55) });
    for (const { top, foot, n, grown } of list) {
      if (grown < 0.01) continue;
      const pts = range(45, (i) => along(top, foot, (i / 44) * grown)), side = (o) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(44, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / L) * o, p[1] + ((b[0] - a[0]) / L) * o]; });
      const band = [...side(-17), ...side(17).reverse()]; g.poly(band.map(([x, y]) => [x + 9, y + 7]), { fill: look.shadow, alpha: 0.32 }).poly(band, { fill: C, stroke: look.edge, width: 1.1 }).line([side(-12.5), side(12.5)], { stroke: shade(C, -0.24), thick: 1.3 });
      const over = Math.min(1, grown * 14), [tx, ty] = top; g.rect(tx - 17, ty, 34, 2 * r * over, { fill: g.linear([0, ty], [0, ty + 2 * r], [[0, shade(C, 0.05)], [0.3, shade(C, 0.3)], [0.65, C], [1, shade(C, -0.3)]]), alpha: over }); // where it goes over the rail
    }
    for (const { top, foot, n, grown } of list) if (grown > 0.17) { const p = along(top, foot, 0.17), k = Math.min(1, (grown - 0.17) * 6); g.circle([p[0] + 3, p[1] + 4], 21 * k, { fill: look.shadow, alpha: 0.35 }).circle(p, 21 * k, { fill: look.paper, stroke: look.edge, width: 1 }).type(String(n), [p[0], p[1] + 9.6 * k], 31 * k, { fill: look.edge, weight: 500, base: "alphabetic" }); }
  }, { nudge: depth - w.depth([0, 0, 0]), layer: 1 });
}
