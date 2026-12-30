// The laser printer as one solid scene, and the one grid of charge that every part of it reads.
// Space: x along the drum, y away from the reader, z up, the middle of the drum at 0. An angle on the drum is 0 at the front, 90 on top, 180 at the back.
// The front of the drum turns down, so its back goes up together with the paper. Every row of beads belongs to the skin and turns with it.
import { TAU, clamp, hash, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

const RAD = Math.PI / 180, ROWS = 112;
export const R = 100, STEP = 360 / ROWS, CELL = (TAU * R) / ROWS, HALF = 220, COLS = 78, PAPER = R + 1; // a row of beads every STEP degrees, a bead every CELL along it
export const AT = { charge: 110, beam: 75, powder: 40, paper: -180, blade: -220, fuse: 185 }; // where on the drum each thing happens, in the order in which the skin meets them. The last is a height on the paper
export const col = (c, n) => (c - COLS / 2 + 0.25 + 0.5 * (n & 1)) * CELL;
export const on = (a, r = R) => [-r * Math.cos(a * RAD), r * Math.sin(a * RAD)]; // [y, z] of a place on the drum
export const onPaper = (a) => (AT.paper - a) * RAD * R; // how high on the sheet a row lies that left the drum

/** Where the reader stands: yaw degrees around to the right end, pitch degrees up. p gives page points, facing says how squarely the skin at an angle looks at the reader. */
export function eye({ yaw, pitch }) {
  const a = yaw * RAD, b = pitch * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const lamp = [-0.42, 0.7, 0.58], tone = (n, k = 0) => { const u = [n[0] * ca + n[1] * sa, -n[0] * sa * sb + n[1] * ca * sb + n[2] * cb, n[0] * sa * cb - n[1] * ca * cb + n[2] * sb], d = u[0] * lamp[0] + u[1] * lamp[1] + u[2] * lamp[2]; return { d, h: Math.max(0, (d + 1 * u[2]) / 1.78) ** (k || 46), v: u[2] }; };
  return { ca, sa, cb, sb, tone, p: (x, y, z) => [x * ca + y * sa, x * sa * sb - y * ca * sb - z * cb], facing: (t) => Math.cos(t * RAD) * ca * cb + Math.sin(t * RAD) * sb, front: Math.atan2(sb, ca * cb) / RAD };
}
/** A round bar along x, lit across its curve. ends: draws the end that faces the reader. */
export function rod(g, v, K, { y, z, r, x0, x1, color, gloss = 0.5, end = shade(color, -0.25), edge = 1.3 }) {
  const f = v.front, rim = (x, a, b, n = 24) => range(n + 1, (i) => { const [c, s] = on(a + ((b - a) * i) / n, r); return v.p(x, y + c, z + s); }), m = (x0 + x1) / 2, side = (d) => { const [c, s] = on(f + d, r); return v.p(m, y + c, z + s); };
  if (v.ca > 1e-5) g.poly([...rim(x0, f - 90, f + 90), ...rim(x1, f + 90, f + 270)], { stroke: K.edge, width: edge, fill: g.linear(side(-90), side(90), range(15, (i) => { const a = -90 + (180 * i) / 14, [c, s] = on(f + a, 1), t = v.tone([0, c, s]); return [(1 + Math.sin(a * RAD)) / 2, mix(shade(color, t.d * 0.72 - 0.42), K.ink, gloss * t.h)]; })) });
  g.poly(rim(x1, 0, 360, v.ca < 0.3 ? 240 : 72), { fill: end, stroke: K.edge, width: edge });
}
/** A straight bar along x with a convex outline [[y, z], ...], counterclockwise seen from the right end. */
export function bar(g, v, K, pts, x0, x1, color) {
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = v.tone([0, (b[1] - a[1]) / l, -(b[0] - a[0]) / l]); if (t.v > 0.001) g.poly([v.p(x0, ...a), v.p(x1, ...a), v.p(x1, ...b), v.p(x0, ...b)], { fill: shade(color, t.d * 0.6 - 0.3), stroke: K.edge, width: 1 }); });
  g.poly(pts.map((q) => v.p(x1, ...q)), { fill: shade(color, -0.12), stroke: K.edge, width: 1.1 });
}
/** Many small balls in a few strokes of the brush: [x, y, r] on the page. Put balls that overlap in different lists. */
export function balls(g, list, { color, edge, light, sign = 0, a = 1 }) {
  const [x0, y0, x1, y1] = g.env.view; list = list.filter(([x, y, r]) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r); if (!list.length || a <= 0.004) return; const c = g.ctx, px = g.px, big = Math.max(list[0][2], list.at(-1)[2]) / px;
  const pass = (k, off, fill, more = 0) => { c.beginPath(); for (const [x, y, r] of list) { const q = r * k + more, X = x - r * off, Y = y - r * off * 1.15; if (q < px * 1.7) c.rect(X - q, Y - q, q * 1.8, q * 1.8); else { c.moveTo(X + q, Y); c.arc(X, Y, q, 0, TAU); } } c.fillStyle = fill; c.fill(); };
  g.with({ alpha: a }, () => {
    pass(1, 0, edge, px * 0.8); pass(1, 0, big > 9 ? shade(color, -0.2) : color); if (big > 9) pass(0.8, 0.13, color); if (big > 2 && light) pass(0.3, 0.36, light);
    if (sign && big > 5) { c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x - r * 0.45, y); c.lineTo(x + r * 0.45, y); } c.lineWidth = list[0][2] * 0.22; c.strokeStyle = edge; c.stroke(); }
  });
}

// ---- The letter: a capital S from the serif of this site (EB Garamond, its heaviest weight), read into the grid.
// S is the same letter after half a turn. The drum carries every letter mirrored, and from the front it is upside down as well, because the top of the page goes first. An S shows that as a backward S.
const S = "M222 -14Q179 -14 138 -4Q97 5 61 27Q54 32 48 38Q41 45 38 52Q27 81 23 122Q19 162 21 206Q21 213 26 216Q32 219 40 219Q51 219 54 216Q58 213 62 206Q85 132 130 83Q174 34 235 34Q266 34 286 48Q305 63 314 84Q324 106 324 126Q324 156 312 177Q300 198 275 216Q250 234 210 255Q168 278 128 305Q89 332 64 371Q39 410 39 469Q39 529 72 572Q104 616 158 640Q213 664 278 664Q316 664 352 656Q389 648 411 639Q424 634 429 628Q434 623 439 606Q444 585 446 554Q449 524 449 485Q449 472 430 472Q422 472 414 476Q407 481 405 488Q389 550 355 582Q321 613 272 613Q241 613 222 603Q202 593 192 574Q183 556 183 528Q183 506 199 486Q215 466 246 446Q276 425 317 400Q375 366 407 334Q439 302 452 268Q465 233 465 189Q465 118 434 73Q404 28 350 7Q295 -14 222 -14Z";
const TALL = 134, HALFROWS = 12;
export const OUTLINE = (() => { const v = S.match(/-?\d+/g).map(Number), k = TALL / 678, q = range(v.length / 2, (i) => [(v[2 * i] - 242) * k, (325 - v[2 * i + 1]) * k]), out = []; for (let i = 0; i + 2 < q.length; i += 2) for (let j = 0; j < 6; j++) { const t = j / 6, s = 1 - t; out.push([0, 1].map((n) => s * s * q[i][n] + 2 * s * t * q[i + 1][n] + t * t * q[i + 2][n])); } return out; })();
const inS = (x, y) => { let c = false; for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) { const [a, b] = OUTLINE[i], [d, e] = OUTLINE[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
/** GRID[parity][row + 12][column]: does the light fall there? Row -12 is the top of the letter, x is the same on the drum and on the sheet. */
const GRID = [0, 1].map((o) => range(2 * HALFROWS + 1, (i) => range(COLS, (c) => inS(col(c, o), (i - HALFROWS) * CELL))));
export const REACH = HALFROWS;
export const lit = (row, n, c) => Math.abs(row) <= HALFROWS && GRID[n & 1][row + HALFROWS][c];
/** The powder of one letter, seven grains to a cell: row, column, a shift inside the cell, a size and a height above the skin. */
export const POWDER = [0, 1].map((o) => range(2 * HALFROWS + 1, (i) => range(COLS, (c) => c).filter((c) => GRID[o][i][c]).flatMap((c) => range(7, (k) => { const s = i * 977 + c * 31 + k; return { row: i - HALFROWS, c, x: col(c, o) + (((k * 3) % 7) / 6 - 0.5 + 0.22 * (hash(s, 1) - 0.5)) * CELL, d: (k / 6 - 0.5 + 0.22 * (hash(s, 2) - 0.5)) * CELL, r: 1.2 + 0.45 * hash(s, 3), h: hash(s, 4), up: k % 3 === 2 ? 1 : 0, s }; }))).flat());

/** A finger rubs along a path of [x, height] over loose powder and carries some of it along. moved holds two numbers for every grain and is changed. */
export function rub(moved, grains, mid, from, to) {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.ceil(l / 2.5); if (!n) return; const sx = (to[0] - from[0]) / n, sy = (to[1] - from[1]) / n;
  for (let k = 0; k < n; k++) { const x = from[0] + sx * k, y = from[1] + sy * k; grains.forEach((q, i) => { const X = q.x + moved[2 * i] - x, Y = mid - q.row * CELL - q.d + moved[2 * i + 1] - y; if (X * X + Y * Y < 190 && hash(q.s, 7) > 0.12) { const f = clamp(0.25 + 0.8 * hash(q.s + k * 13, 8)); moved[2 * i] += sx * f; moved[2 * i + 1] += sy * f; } }); }
}
