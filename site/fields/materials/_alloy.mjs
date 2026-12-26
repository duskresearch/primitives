// Two axes and the logs they have hit, and the rows of atoms inside them.
import { TAU, add, clamp, cubic, hash, lerp, phase, range, smooth, spread, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ball, hot, rows, wrinkle } from "./parts.mjs";
import { tongs } from "./_steel.mjs";

export const bronze = (look) => mix(look.copper, look.resin, 0.62);
// ---- An axe. Its edge points down, its handle runs to the right. soft: 1 has folded its edge over
const EDGE = (soft) => range(41, (i) => { const u = i / 40, x = lerp(-96, 96, u), y = 92 + 38 * Math.sin(Math.PI * u); return soft ? [x * (1 - 0.03 * Math.sin(u * 9)), y - 21 * Math.sin(Math.PI * u) - 7 * Math.sin(u * 17 + 0.6) * Math.sin(Math.PI * u) - 4 * Math.sin(u * 31)] : [x, y]; });
export function axe(g, look, at, rot, soft) {
  const c = soft ? look.copper : bronze(look), edge = EDGE(soft), side = (k) => cubic([k * 36, -62], [k * 36, -4], [k * 48, 52], [k * 96, 92], 16), pen = { stroke: look.edge, width: 1.8, join: "round" };
  g.with({ at, rot }, () => {
    // the handle, and the cord that ties the head to it
    const haft = [...cubic([-58, -72], [80, -76], [330, -66], [760, -92], 24), [1700, -170], [1700, -128], ...cubic([760, -52], [330, -28], [80, -36], [-58, -34], 24)]; g.poly(haft, { fill: g.linear([0, -76], [0, -30], [[0, shade(look.wood, 0.36)], [0.4, look.wood], [1, shade(look.wood, -0.4)]]), ...pen }).line([-0.3, 0.1, 0.45].map((k) => cubic([-40, -54 + k * 28], [120, -60 + k * 26], [330, -47 + k * 28], [740, -72 + k * 26], 20).concat([[1680, -149 + k * 26]])), { stroke: shade(look.wood, -0.36), width: 1, alpha: 0.7 });
    const head = [...side(1), ...edge.slice().reverse(), ...side(-1).slice().reverse()];
    g.poly(head, { fill: g.linear([-70, 0], [80, 60], [[0, shade(c, 0.42)], [0.28, shade(c, 0.12)], [0.5, c], [0.78, shade(c, -0.26)], [1, shade(c, -0.42)]]), ...pen });
    g.with({ clip: head }, () => { // hammer marks, and the ground bevel next to the edge
      for (const i of range(34)) { const p = [-60 + 120 * hash(i, 11), -50 + 130 * hash(i, 12)]; g.ellipse(p, 8 + 6 * hash(i, 13), 5 + 3 * hash(i, 14), { fill: hash(i, 15) > 0.5 ? shade(c, 0.35) : shade(c, -0.3), alpha: 0.24 }, spread(i, 16)); }
      const bevel = edge.map((p, i) => [p[0] * 0.95, p[1] - 27 - 5 * Math.sin((i / 40) * Math.PI)]); g.poly([...edge, ...bevel.slice().reverse()], { fill: g.linear([-90, 0], [90, 0], [[0, shade(c, 0.66)], [0.4, shade(c, 0.36)], [0.75, shade(c, 0.05)], [1, shade(c, 0.5)]]) }).line(bevel, { stroke: shade(c, -0.45), width: 1.2, alpha: 0.7 });
    });
    if (soft) { // the lip that has rolled over
      const lip = range(33, (i) => { const u = 0.1 + (0.8 * i) / 32, p = edge[Math.round(u * 40)], h = Math.sin((i / 32) * Math.PI) ** 0.6; return { p, h: h * (17 + 8 * Math.sin(u * 13) + 5 * Math.sin(u * 29)) }; }); const low = lip.map(({ p, h }) => add(p, [2, h * 0.42])), up = lip.map(({ p, h }) => add(p, [-3, -h]));
      g.poly([...low, ...up.slice().reverse()], { fill: g.linear([0, 66], [0, 128], [[0, shade(c, 0.6)], [0.45, shade(c, 0.12)], [1, shade(c, -0.5)]]), ...pen }).line(lip.map(({ p, h }) => add(p, [-1, -h * 0.5])), { stroke: shade(c, 0.75), width: 2, alpha: 0.8 });
    } else g.line(edge, { stroke: mix(c, look.cream, 0.8), width: 2.6 });
    for (const i of range(6)) { const x = -36 + i * 12.6; for (const [w, col] of [[11.5, look.edge], [8.6, mix(look.tin, look.wood, 0.42)], [2.4, mix(look.tin, look.cream, 0.4)]]) g.line([[x + 3, -80], [x - 4, -26]], { stroke: col, thick: w, cap: "round" }); }
  });
}
/** The end of a log, with a notch cut into it at angle a. deep: how far the blade went in. */
export function log(g, look, at, r, a, deep, seed) {
  const cut = [Math.cos(a), Math.sin(a)], n = [-cut[1], cut[0]], w = deep * 0.34 + 9, ring = (k, s) => range(72, (i) => { const t = (i / 72) * TAU; return [r * k * Math.cos(t) * (1 + 0.018 * Math.sin(3 * t + s)) + 10 * (1 - k), r * k * Math.sin(t) * (1 + 0.015 * Math.sin(2 * t + s * 2)) - 8 * (1 - k)]; });
  g.with({ at }, () => {
    g.ellipse([14, r + 4], r * 1.05, 17, { fill: look.shadow, alpha: 0.6 });
    const bark = range(110, (i) => { const t = (i / 110) * TAU, q = r * (1.055 + 0.022 * hash(i, seed) + 0.01 * Math.sin(9 * t)); return [q * Math.cos(t), q * Math.sin(t)]; }); g.poly(bark, { fill: shade(look.wood, -0.62), stroke: look.edge, width: 1.8 });
    g.poly(ring(1, 0), { fill: g.radial([-r * 0.3, -r * 0.35], r * 1.7, [[0, mix(look.wood, look.cream, 0.55)], [0.55, mix(look.wood, look.cream, 0.32)], [1, look.wood]]), stroke: shade(look.wood, -0.6), width: 1.5 });
    range(15, (i) => { const k = 0.955 - i * 0.064 - 0.012 * spread(i, seed + 3); if (k > 0.03) g.poly(ring(k, seed + i * 0.35), { stroke: shade(look.wood, -0.24), width: i % 4 === 1 ? 2.2 : 1.1, alpha: 0.75 }); });
    g.line(range(7, (i) => { const t = hash(i, seed + 5) * TAU, k0 = 0.1 + 0.4 * hash(i, seed + 6), k1 = k0 + 0.22 + 0.2 * hash(i, seed + 7); return range(6, (q) => { const k = lerp(k0, k1, q / 5); return [r * k * Math.cos(t + 0.02 * spread(q + i * 7, seed)) + 10 * (1 - k), r * k * Math.sin(t + 0.02 * spread(q + i * 7, seed)) - 8 * (1 - k)]; }); }), { stroke: shade(look.wood, -0.55), width: 1.4, alpha: 0.7 });
    const tip = add([0, 0], cut, r - deep), wide = (q) => lerp(2, w, (q - r + deep) / (0.13 * r + deep)), wall = (q, k) => add(add([0, 0], cut, q), n, k * wide(q)), out = r * 1.066, foot = r - deep;
    g.poly([wall(r * 1.13, 1), wall(foot, 1), tip, wall(foot, -1), wall(r * 1.13, -1)], { fill: look.ground }).poly([wall(out, 1), wall(foot, 1), tip, add(wall(r * 0.97, 1), n, -0.3 * wide(r))], { fill: mix(look.wood, look.cream, 0.7) }).line([wall(out, 1), wall(foot, 1), tip, wall(foot, -1), wall(out, -1)], { stroke: look.edge, width: 1.8, join: "round" });
  });
}

// ---- A crucible of molten copper, cut open, on a bed of coals. A bar of tin goes in: k is how far, 0 to 1: the fire comes up from below, the tin comes down from above. The origin is the middle of the melt's surface
export function crucible(g, look, at, k) {
  const wall = mix(look.clay, look.carbon, 0.42), pen = { stroke: look.edge, width: 1.8, join: "round" }, melt = hot(look, look.copper, 1010).color, pale = mix(look.fire, look.cream, 0.62), dip = 46 * smooth(k), end = 26 + dip * 0.4;
  const inner = (y0) => [[-124, y0], ...cubic([-122, 0], [-116, 96], [-98, 168], [-52, 176], 14), ...cubic([-52, 176], [-20, 182], [20, 182], [52, 176], 8).slice(1), ...cubic([52, 176], [98, 168], [116, 96], [122, 0], 14).slice(1), [124, y0]], outer = [[-154, -62], ...cubic([-152, 0], [-146, 118], [-128, 204], [-58, 212], 14), ...cubic([-58, 212], [-20, 218], [20, 218], [58, 212], 8).slice(1), ...cubic([58, 212], [128, 204], [146, 118], [152, 0], 14).slice(1), [154, -62]];
  const sunk = 1250 * (1 - phase(k, 0.28, 0.82));
  g.with({ at: add(at, [0, sunk]) }, () => {
    g.glow([0, 120], 420, look.fire, 0.5); g.ellipse([16, 306], 400, 24, { fill: look.shadow, alpha: 0.6 });
    // the far half of its rim, and the hot inside above the melt
    g.ellipse([0, -62], 154, 24, { fill: shade(wall, -0.1), ...pen }).ellipse([0, -62], 126, 17, { fill: shade(wall, -0.5), stroke: look.edge, width: 1.2 }); g.poly([...inner(-62)], { fill: g.linear([0, -70], [0, 0], [[0, shade(wall, -0.5)], [1, mix(wall, look.fire, 0.45)]]) });
    // the melt, with tin running down into it
    const pool = inner(0); g.poly(pool, { fill: g.linear([0, 0], [0, 180], [[0, mix(melt, look.cream, 0.34)], [0.3, melt], [1, shade(melt, -0.22)]]) });
    g.with({ clip: pool }, () => { for (const i of range(7)) { const f = i / 3 - 1, x = 15 * f, X = 80 * f, y = 146 - 58 * f * f, s = f < 0 ? -1 : 1, p = [...cubic([x, end - 8], [x, end + 46], [X * 0.5, y - 26], [X, y], 16), ...cubic([X, y], [X + 9 * f, y + 7], [X + 24 * f, y - 2], [X + 20 * f, y - 16], 9).slice(1)], u = phase(k, 0.84 + 0.03 * Math.abs(f), 0.94 + 0.06 * Math.abs(f)); if (u > 0.02) for (const [w, a] of [[17, 0.2], [9, 0.3], [3, 0.75]]) g.line(upto(p, u), { stroke: mix(look.tin, look.cream, 0.4), thick: w, alpha: a, cap: "round", join: "round" }); } });
    g.line([[-122, 0], [122, 0]], { stroke: pale, width: 2.6 });
    // the bar of tin, its lower end already soft
    const lift = -900 * (1 - phase(k, 0.45, 0.92)) - sunk + dip * 0.4, bar = [[-24, -196], [24, -196], [25, -4], ...cubic([25, -4], [24, 22], [10, 30], [0, 27], 8), ...cubic([0, 27], [-12, 30], [-25, 18], [-25, -4], 8)]; g.with({ at: [0, lift] }, () => { g.poly(bar, { fill: g.linear([-25, 0], [25, 0], [[0, shade(look.tin, 0.45)], [0.3, look.tin], [0.62, shade(look.tin, -0.16)], [0.8, shade(look.tin, 0.1)], [1, shade(look.tin, -0.34)]]), ...pen }).line([[-14, -186], [-14, -14]], { stroke: look.spark, thick: 4, alpha: 0.75, cap: "round" }).line(range(4, (i) => [[-24, -160 + i * 34], [24, -157 + i * 34]]), { stroke: shade(look.tin, -0.34), width: 1, alpha: 0.6 }); tongs(g, look, [0, 14]); });
    g.with({ clip: pool }, () => g.poly(bar.map((p) => add(p, [0, lift])), { fill: melt, alpha: 0.42 }));
    // its walls, cut through
    const cutWall = [...outer, [124, -62], ...inner(0).slice().reverse().slice(1, -1), [-124, -62]]; g.poly(cutWall, { fill: g.linear([-154, 0], [154, 0], [[0, shade(wall, 0.32)], [0.5, shade(wall, 0.1)], [1, shade(wall, -0.22)]]), ...pen, width: 2 }); g.hatch(cutWall, { gap: 10, slope: 0.8, stroke: shade(wall, -0.5), width: 1, alpha: 0.5 }); g.line(inner(0), { stroke: mix(look.fire, look.cream, 0.3), width: 2 });
    // coals, the back ones first
    const lumps = range(74, (i) => { const row = Math.floor(i / 15), u = ((i % 15) + 0.5 * (row % 2)) / 14.5; return { p: [-372 + 744 * u + 9 * spread(i, 5), 176 + row * 28 + 40 * Math.abs(2 * u - 1) ** 2 + 8 * spread(i, 6)], r: 25 + 9 * hash(i, 7), i }; }).filter((c) => c.p[1] < 296);
    for (const { p, r, i } of lumps) { const heat = Math.exp(-((p[0] / 190) ** 2)) * (0.45 + 0.55 * hash(i, 8)), sides = 7, body = range(sides, (q) => { const a = (q / sides) * TAU + hash(i, 9) * 2, d = r * (0.82 + 0.3 * hash(i * 9 + q, 10)); return [p[0] + d * Math.cos(a), p[1] + 0.8 * d * Math.sin(a)]; }); g.poly(body, { fill: mix(shade(look.carbon, 0.04), look.fire, 0.5 * heat), stroke: look.edge, width: 1.5, join: "round" }); g.poly(body.map((v) => [lerp(p[0], v[0], 0.58) - r * 0.12, lerp(p[1], v[1], 0.52) - r * 0.16]), { fill: mix(shade(look.carbon, 0.3), mix(look.fire, look.cream, 0.3), heat), alpha: 0.9 }); }
    g.glow([0, 236], 250, look.fire, 0.42);
  });
}

// ---- The rows. Tin is about a fifth wider than copper, and drawn a quarter wider
export const A = 15, B = 30, HI = A * Math.sqrt(3), NX = 27, NY = 14, X0 = -NX * A;
const BASE = rows({ at: [X0 + A, -(NY / 2 - 0.5) * HI], n: NX, m: NY, r: A }), at = (i, j) => BASE.findIndex((a) => a.i === i && a.j === j);
// ten that the reader adds, one by one, then the rest: about 1 atom in 15
export const TINS = [[4, 3], [21, 10], [9, 11], [17, 7], [23, 2], [16, 5], [15, 6], [6, 8], [12, 2], [24, 6], [2, 6], [11, 9], [19, 12], [7, 1], [13, 12], [25, 9], [1, 10], [20, 4], [10, 5], [5, 13], [26, 13], [16, 0], [3, 0], [22, 7], [8, 7]].map(([i, j]) => at(i, j));
const COPPER = BASE.map((a) => a.p);
/** How hard it is for a wrinkle to get past x, 1 for one tin atom next to the row it runs along. */
export const grip = (x, count) => TINS.slice(0, count).reduce((sum, k) => { const p = COPPER[k]; return sum + 1.15 * Math.exp(-((p[1] / (1.25 * HI)) ** 2)) * Math.exp(-(((x - p[0]) / (1.7 * B)) ** 2)); }, 0);
/** Where a wrinkle pushed with strength `push` comes to a stop, or null when it runs right through. */
export const stopAt = (count, push = 1) => { for (let x = X0; x < -X0; x += 4) if (grip(x, count) > push) return x; return null; };
/** The atoms: go wrinkles have passed, the last of them stands at x. count: tin atoms in place, the last one arriving. */
export function lattice({ passed = 0, x = null, count = 0 }) {
  const slide = (p) => { let q = p[1] < 0 ? [p[0] + passed * B, p[1]] : p; if (x !== null) { const w = wrinkle(p, { at: [x, 0], b: B }); q = [q[0] + w[0] - p[0], q[1] + w[1] - p[1]]; } return q; };
  const pos = COPPER.map(slide), n = Math.ceil(count), tin = TINS.slice(0, n).map((k, i) => ({ k, s: i < n - 1 ? 1 : 1 - (n - count) })), size = new Map(tin.map((t) => [t.k, t.s]));
  return pos.map((p, i) => { let q = p; for (const { k, s } of tin) if (k !== i) { const c = pos[k], dx = p[0] - c[0], dy = p[1] - c[1], d = Math.hypot(dx, dy); if (d < 5 * B) { const u = (0.27 * A * s * B * Math.max(0, 1 - d / (5 * B))) / Math.max(d, B * 0.8) / d; q = [q[0] + dx * u, q[1] + dy * u]; } } return { p: q, tin: size.get(i) ?? 0, y: COPPER[i][1] }; });
}
export function drawRows(g, look, atoms, view, { x = null, hot = 1 } = {}) {
  const show = atoms.filter(({ p }) => p[0] > view[0] - 40 && p[0] < view[2] + 40 && p[1] > view[1] - 40 && p[1] < view[3] + 40), dark = shade(look.copper, -0.7);
  for (const a of show) g.circle(a.p, A * (1.2 + 0.26 * a.tin), { fill: dark });
  for (const a of show) { const near = x === null ? 0 : hot * Math.exp(-(((a.p[0] - x) / (2 * B)) ** 2)) * Math.exp(-((a.y / (1.6 * HI)) ** 2)); ball(g, look, a.p, A * (1 + 0.25 * a.tin), a.tin > 0 ? mix(look.copper, look.tin, a.tin) : near > 0.02 ? mix(look.copper, look.fire, 0.75 * near) : look.copper, { lit: 0.35 * near }); }
}
