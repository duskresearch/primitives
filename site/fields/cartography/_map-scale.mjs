// The printed map at any scale, the ruler, and one centimeter of real land. Page units: 40 to the centimeter of paper.
// The west end of the walk, B, is always at 0, 0. At 1 to 10,000 one page unit is one ground unit.
import { TAU, clamp, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { B, WALK, contour, cord, onMap, relief, slabTint, spar, up } from "./parts.mjs";
import { poses, room } from "../../engine/stage.mjs";
import { BUILT, FARM, FORESTS, HOUSES, LANES, RIVER, ROADS, STREAMS, TOWNS, TRACK, TREES, above, grid } from "./_land.mjs";

export const CM = 40, WALK_CM = (log) => 200000 / 10 ** log;
const G = grid(-9600, -23400, 25800, 9000, 150), land = () => G;
for (let k = 0; k < 15; k++) { above(G, k, true); above(G, k); } // traced while the page loads, not while it scrolls
const walkEnds = WALK.filter((_, i) => i % 6 === 0);

/**
 * How far to move the whole drawing, in page units, so that a zoom stays centered on one point. The engine moves the middle
 * of the view at an even speed while the scale changes by the same factor each step, so on a zoom of 30 times the
 * centimeter would leave the screen on the way out. This is zero at every pose, and zero if the engine already does it.
 * The third number is the height the browser's bars leave free. The engine frames with it but does not pass it on, so it is
 * the height that explains the view we were given.
 */
let list, safe, screen;
export function steady(study, env) {
  const { w, h, tall, thumb, pos, view, px } = env, m = clamp(w * 0.034, 20, 52), key = [w, h, tall, thumb].join(); list ??= poses(study);
  if (key !== screen) { screen = key; safe = h; }
  const i = clamp(Math.floor(pos), 0, list.length - 2), u = smooth(part(clamp(pos - i), 0.16, 0.84)); if (u <= 0 || u >= 1) return [0, 0, safe];
  const fit = (p, H) => {
    const [x, y, a, b] = tall ? p.tall : p.frame, S = thumb ? [w * 0.05, h * 0.05, w * 0.9, h * 0.9] : room(p, w, H, m, tall), k = Math.min(S[2] / a, S[3] / b);
    return { k, x: x + a / 2 + (w / 2 - S[0] - S[2] / 2) / k, y: y + b / 2 + (h / 2 - S[1] - S[3] / 2) / k };
  };
  // how far, in pixels, the view is from an even move between the two framings
  const miss = (H) => { const A = fit(list[i], H), B = fit(list[i + 1], H); return Math.hypot((view[0] + view[2]) / 2 - lerp(A.x, B.x, u), (view[1] + view[3]) / 2 - lerp(A.y, B.y, u)) / px + h * Math.abs(Math.log(px) + lerp(Math.log(A.k), Math.log(B.k), u)); };
  if (miss(safe) > 0.5) {
    const better = (H) => { if (miss(H) < miss(safe)) safe = H; };
    safe = h; for (let H = h; H > h * 0.5; H -= 4) better(H);
    for (let d = 2; d > 0.02; d /= 2) { const H = safe; better(H - d); better(H + d); }
  }
  const A = fit(list[i], safe), B = fit(list[i + 1], safe), r = A.k / B.k;
  if (miss(safe) > 2 || Math.abs(Math.log(r)) < 0.1) return [0, 0, safe];
  const v = (r ** u - 1) / (r - 1); return [(B.x - A.x) * (u - v), (B.y - A.y) * (u - v), safe];
}

/** Everything printed inside `box` (page units) at a scale of 1 to 10^log. o: { red: thickness of the walk in page units, farm: 0-1 } */
export function printMap(g, look, log, box, o = {}) {
  const { red = 5, farm = 1, tint = 0.62, far = 1, specks = 0 } = o, k = 1e4 / 10 ** log, on = (a, b) => 1 - phase(log, a, b), from = (a, b) => phase(log, a, b), paper = shade(look.paper, 0.05), sea = mix(look.sea, look.paper, 0.18);
  const [x0, y0, x1, y1] = box, view = [x0 / k + B[0], y0 / k + B[1], x1 / k + B[0], y1 / k + B[1]], near = ([x, y], m = 0) => x > view[0] - m && x < view[2] + m && y > view[1] - m && y < view[3] + m;
  return g.with({ clip: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }, () => {
    g.rect(x0, y0, x1 - x0, y1 - y0, { fill: sea });
    g.with({ at: [-B[0] * k, -B[1] * k], scale: k }, () => {
      const t = (n) => n / k, line = (p, o) => near(p[p.length >> 1], 3600) && g.line(p, o), fine = log < 4.96, seen = (k) => above(land(), k, fine).filter(({ box: b }) => b[2] > view[0] && b[0] < view[2] && b[3] > view[1] && b[1] < view[3]).map(({ r }) => r), close = far < 0.2 && log < 4.05, big = close ? [[[-900, 200], [600, 200], [600, 900], [-900, 900]]] : seen(0); // so close in that only the first centimeters show
      for (const [m, a] of [[16, 0.25], [8, 0.4]]) g.line(big.map((r) => [...r, r[0]]), { stroke: shade(look.sea, 0.45), thick: t(m), alpha: a });
      g.poly(big, { fill: paper, stroke: look.edge, thick: t(1.4) });
      // heights, tinted and stepped like the slabs of the model
      const pen = 1 - 0.6 * from(4.5, 5.2);
      for (let q = 1; q <= (close ? 0 : 14); q++) {
        const odd = q % 2, a = q === 1 ? on(4.5, 4.85) : odd ? on(4.25, 4.5) : 1; if (a < 0.02) continue;
        const rings = odd ? contour(q) : seen(q), fill = mix(paper, slabTint(look, Math.min(log > 5 ? 9 : 11, q * lerp(1, 0.86, from(4.4, 5)))), tint); if (!rings.length) continue;
        const d = t(2.6 * pen);
        g.poly(rings.map((r) => r.map(([x, y]) => [x + d, y + d * 0.8])), { fill: look.shadow, alpha: 0.12 * a }).poly(rings, { fill, alpha: a, stroke: look.wood, thick: t((q % 4 ? 0.7 : 1) * pen) });
      }
      relief(g, look, { strength: 0.55 * on(4.4, 4.75) * far });
      const w = on(4.2, 4.5); g.poly(FORESTS, { fill: mix(look.pine, look.meadow, 0.25), alpha: 0.72 * (1 - w) + 0.16 * w * far });
      if (w * far > 0.02) for (const [x, y, r] of TREES) if (near([x, y], 20)) g.circle([x, y], r, { fill: look.pine, stroke: look.edge, thick: t(0.6), alpha: w }).circle([x - r * 0.22, y - r * 0.26], r * 0.5, { fill: shade(look.pine, 0.22), alpha: w });
      const every = log > 5 ? 4000 : 400, ga = 0.34 * (log > 5 ? from(5, 5.15) : on(4.85, 5)) * far, gx = Math.ceil(view[0] / every) * every, gy = Math.ceil((view[1] - 80) / every) * every + 80;
      g.line([...range((view[2] - gx) / every + 1, (i) => [[gx + i * every, view[1]], [gx + i * every, view[3]]]), ...range((view[3] - gy) / every + 1, (i) => [[view[0], gy + i * every], [view[2], gy + i * every]])], { stroke: look.sea, thick: t(0.7), alpha: ga, cap: "butt" });
      if (log > 5) g.type("Wide Bay", [6000, 4300], t(26), { fill: shade(look.sea, -0.45), italic: true, track: t(5), alpha: 0.8 * from(5.05, 5.25) });
      for (const s of STREAMS) line(s, { stroke: look.sea, thick: Math.max(4, t(1.5)) });
      const rv = Math.max(9, t(2.2)); g.line(RIVER, { stroke: shade(look.sea, -0.3), thick: rv + t(1.6) }).line(RIVER, { stroke: look.sea, thick: rv });
      // roads keep a width you can see, whatever the scale
      const way = (p, m, c, a) => a > 0.02 && line(p, { stroke: look.edge, thick: t(m + 1.1), cap: "butt", alpha: a }) && g.line(p, { stroke: c, thick: t(m), cap: "butt", alpha: a });
      if (farm) way(TRACK, 1.7, look.paper, on(4.3, 4.55) * farm);
      for (const l of LANES) way(l, 1.8, look.paper, on(4.95, 5.2));
      for (const r of ROADS) if (!r.big) way(r.p, 2, look.paper, on(5.1, 5.35) * from(4.1, 4.4));
      for (const r of ROADS) if (r.big) way(r.p, lerp(4.4, 2.3, from(4.2, 5.2)), look.straw, 1);
      const h = on(4.45, 4.68); if (h > 0.02) for (const [x, y, a, b, r] of farm ? [...HOUSES, ...FARM] : HOUSES) if (near([x, y], 10)) g.with({ at: [x, y], rot: r, alpha: h }, () => g.rect(-a / 2, -b / 2, a, b, { fill: look.slate, stroke: look.edge, thick: t(0.5) }));
      const v = from(4.4, 4.66) * on(5, 5.25); if (v > 0.02) BUILT.forEach((rs, i) => near(TOWNS[i][0], 600) && g.with({ alpha: v }, () => g.poly(rs, { stroke: look.edge, thick: t(1.4) }).poly(rs, { fill: look.slate })));
      if (specks > 0) for (const [x, y, a, b, r] of HOUSES) if (x < -190) g.with({ at: [x, y], rot: r, alpha: specks }, () => g.rect(-a / 2, -b / 2, a, b, { fill: mix(look.paper, look.straw, 0.3) }));
      cord(g, look, walkEnds, { thick: t(red) });
      const c = from(5.02, 5.25), n = from(4.5, 4.7); if (n > 0.02) TOWNS.forEach(([p, z, name], i) => {
        if (!near(p, 200)) return; const r = t(1.7 + z * 1.1), far = lerp(68 * z, 0, c);
        if (c > 0) g.circle(p, r, { fill: z > 1 ? look.slate : look.paper, stroke: look.edge, thick: t(1.1), alpha: c });
        if (log < 5.1 || z > 1 || i === 0) { const at = [p[0] + r + far + t(3), p[1] + t(i ? 0 : 13)], size = t(z > 2 ? 15 : 11.5), o = { weight: z > 1 ? 700 : 600, anchor: "left", alpha: n * (log > 5.02 && i === 0 ? 1 - c : 1) }; g.type(name, at, size, { ...o, fill: null, stroke: paper, width: Math.min(8, t(3.4) / g.px), alpha: o.alpha * 0.8 }).type(name, at, size, { ...o, fill: look.edge }); }
      });
    });
  });
}
const words = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");
/** A scale number as it would be printed, rounded to two figures. */
export const ratio = (log) => { const n = 10 ** log, q = 10 ** (Math.floor(log + 1e-6) - 1); return words(Math.round(n / q) * q); };
export const ground = (log) => { const m = 10 ** log / 100, r = m < 999 ? Math.round(m / 10) * 10 : Math.round(m / 100) / 10; return m < 999 ? `${r} meters` : `${r} kilometer${r === 1 ? "" : "s"}`; };
/** The sheet: a map window with a ruled border, and its scale printed in the margin under it. */
export function sheetOf(g, look, log, box, o = {}) {
  const [x0, y0, x1, y1] = box, M = 26, F = o.big ? 150 : 92, out = [[x0 - M, y0 - M], [x1 + M, y0 - M], [x1 + M, y1 + F], [x0 - M, y1 + F]];
  for (const [d, a] of [[18, 0.07], [11, 0.09], [5, 0.12]]) g.poly(out.map(([x, y]) => [x + d, y + d * 0.8]), { fill: look.shadow, alpha: a });
  g.poly(out, { fill: look.paper, stroke: look.edge, width: 1.1 });
  printMap(g, look, log, box, o);
  g.rect(x0, y0, x1 - x0, y1 - y0, { stroke: look.edge, thick: 1.3 }).rect(x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16, { stroke: look.edge, thick: 1 });
  for (let x = x0; x < x1 - 1; x += 2 * CM) { const w = Math.min(CM, x1 - x); g.rect(x, y0 - 8, w, 8, { fill: look.edge }).rect(x, y1, w, 8, { fill: look.edge }); }
  for (let y = y0; y < y1 - 1; y += 2 * CM) { const h = Math.min(CM, y1 - y); g.rect(x0 - 8, y, 8, h, { fill: look.edge }).rect(x1, y, 8, h, { fill: look.edge }); }
  const z = o.big ? 1.45 : 1; // the margin
  g.type(`1 : ${ratio(log)}`, [0, y1 + (o.big ? 54 : 50)], 44 * z, { anchor: "left", fill: look.edge, weight: 600, alpha: o.scale ?? 1 }).type(`1 centimeter is ${ground(log)}`, o.big ? [0, y1 + 108] : [262, y1 + 53], o.big ? 40 : 24, { anchor: "left", fill: look.edge, weight: 500, italic: true, alpha: o.scale ?? 1 });
  return g;
}
/** A boxwood ruler lying along the walk, its marks touching the land above it. */
export function ruler(w, look, o = {}) {
  const { cms = 22, z = 0, top = 14, deep = 84, high = 5, layer = 3, name = 1, big = 0 } = o, { g } = w, x0 = -30, x1 = cms * CM + 30, c = mix(look.straw, look.wood, 0.24);
  onMap(w, () => { for (let d = 0.8; d < 7; d += 0.8) g.rect(x0 + d, top + d * 0.8, x1 - x0, deep, { fill: look.shadow, alpha: 0.05 }); }, z + 0.1, { layer: layer - 0.6 });
  w.extrude({ shape: [[x0, -top - deep], [x1, -top - deep], [x1, -top], [x0, -top]], h: high, at: [0, 0, z], color: c, layer });
  return onMap(w, () => {
    g.with({ clip: [[x0, top], [x1, top], [x1, top + deep], [x0, top + deep]] }, () => {
      g.line(range(46, (i) => { const y = top + 2 + hash(i, 3) * (deep - 4), x = lerp(x0, x1, hash(i, 4) * 0.96), l = 60 + 260 * hash(i, 5); return range(9, (j) => [x + (l * j) / 8, y + 0.7 * Math.sin(j * 0.8 + i)]); }), { stroke: shade(c, -0.34), thick: 0.5, alpha: 0.5 });
      g.rect(x0, top, x1 - x0, 1.6, { fill: shade(c, 0.5), alpha: 0.7 }).rect(x0, top + deep - 9, x1 - x0, 3, { fill: look.brass, stroke: look.edge, thick: 0.4 });
    });
    const mm = range(cms * 10 + 1, (i) => [[i * 4, top], [i * 4, top + (i % 10 ? (i % 5 ? 9 : 13.5) : 19)]]);
    g.line(mm.filter((_, i) => i % 10), { stroke: look.edge, thick: 0.5, cap: "butt" }).line(mm.filter((_, i) => i % 10 === 0), { stroke: look.edge, thick: 0.85, cap: "butt" });
    range(cms + 1, (i) => (big && i % 5 ? 0 : g.type(String(i), [i * CM, top + (big ? 44 : 34)], big ? 36 : 19, { fill: look.edge, weight: 600 })));
    g.type("centimeters", [CM * 0.5, top + 58], 10.5, { fill: look.edge, italic: true, alpha: big ? 0 : name });
  }, z + high, { layer: layer + 0.1 });
}

// ---- One centimeter of the map, as the land it stands for. The square is 40 units, 100 m.
const SQ = [0, -26, 40, 14], home = ([x, y]) => [x - B[0], y - B[1]], track = TRACK.map(home), CROP = [[27.5, -26], [40, -26], [40, -5.2], [28.4, -5.2]];
const GROVE = [[3.2, -21.5, 1.7], [6.8, -23, 1.45], [5.4, -18.6, 1.3], [15.5, -22.6, 1.6], [2.4, 11, 1.5], [18.4, -7.2, 1.25], [36.8, 10.6, 1.8], [33.4, 11.8, 1.4], [38, 6.6, 1.35], [7.2, 11.6, 1.1], ...range(9, (i) => [28.2 + i * 1.34, -4.1 + 0.3 * hash(i, 8), 0.55 + 0.16 * hash(i, 9)])];
export const WALKER = [18, 0];
const CORNERS = [[SQ[0], SQ[1]], [SQ[2], SQ[1]], [SQ[2], SQ[3]], [SQ[0], SQ[3]]];
/** The block's shadow on the paper. It slips away and thins out as the block is lifted. */
export const landShadow = (w, look, away) => onMap(w, () => { const { g } = w, d = 1 + 5 * away; for (const q of range(8, (i) => 0.8 + i * 0.62)) g.poly(CORNERS.map(([x, y]) => [x + q * d, y + q * 0.7 * d]), { fill: look.shadow, alpha: 0.062 * clamp(1 - 1.5 * away) }); }, 0.1, { layer: 1.9 });
export function realLand(w, look) {
  const { g } = w, H = 9, sq = CORNERS, c = mix(look.meadow, look.paper, 0.12), k = 1;
  w.extrude({ shape: sq.map(([x, y]) => [x, -y]).reverse(), h: H, color: look.wood, top: c, layer: 2 });
  // the soil shows in the cut sides
  for (const [n, f] of [[[0, -1, 0], (a, z) => [a, -SQ[3], z]], [[-1, 0, 0], (a, z) => [SQ[0], -SQ[3] + a, z]], [[1, 0, 0], (a, z) => [SQ[2], -SQ[3] + a, z]]]) if (w.faces(n)) {
    const wave = (z, s) => range(21, (i) => f(i * 2, z + H * 0.05 * Math.sin(i * 0.7 + s))), col = w.tone(n, look.wood); w.face([...wave(H * 0.83, 1), f(40, H), f(0, H)], { color: look.meadow, fill: w.tone(n, mix(look.meadow, look.pine, 0.4)), layer: 2.01, edge: null });
    w.line([wave(H * 0.56, 3), wave(H * 0.3, 5)], { stroke: shade(col, 0.24), width: 1.2, layer: 2.02 }); w.line(range(26, (i) => { const a = 1 + 38 * hash(i, 21), z = H * (0.1 + 0.62 * hash(i, 22)); return [f(a, z), f(a + 0.5 + hash(i, 23), z)]; }), { stroke: shade(col, -0.35), width: 1.5, layer: 2.02, alpha: 0.7 });
  }
  onMap(w, () => g.with({ clip: sq, alpha: smooth(k * 1.4) }, () => {
    g.line(range(170, (i) => { const x = 40 * hash(i, 31), y = -26 + 40 * hash(i, 32); return [[x, y], [x + 0.15, y - 0.5]]; }), { stroke: mix(look.meadow, look.pine, 0.55), width: 1, alpha: 0.7 });
    g.poly(CROP, { fill: mix(look.straw, look.wood, 0.1) }).with({ clip: CROP }, () => g.line(range(24, (i) => [[27 + i * 0.6, -26], [27.6 + i * 0.6, -5]]), { stroke: shade(look.straw, -0.3), thick: 0.2, alpha: 0.75 }));
    g.line(track, { stroke: mix(look.wood, look.paper, 0.3), thick: 2 }).line(track, { stroke: mix(look.straw, look.paper, 0.45), thick: 1.6 }).line(track.map(([x, y]) => [x + 0.05, y]), { stroke: look.meadow, thick: 0.28, alpha: 0.8 });
    for (const [x, y, r] of GROVE) g.ellipse([x + r * 0.9, y + r * 0.55], r * 1.25, r * 0.85, { fill: look.shadow, alpha: 0.3 });
    for (const [X, Y, a, b, r] of FARM) { const [x, y] = home([X, Y]); g.with({ at: [x + 1.1, y + 0.8], rot: r }, () => g.rect(-a / 2, -b / 2, a, b, { fill: look.shadow, alpha: 0.32 })); }
    g.line([[0, 0], [40, 0]], { stroke: look.edge, thick: 0.95, cap: "butt" }).line([[0, 0], [40, 0]], { stroke: look.route, thick: 0.72, cap: "butt" });
  }), H, { layer: 2.05 });
  const things = [];
  for (const [X, Y, a, b, r] of FARM) { const at = home([X, Y]); things.push([at, (l) => house(w, look, up(at, H), a, b, r, k, l)]); }
  for (const [x, y, r] of GROVE) things.push([[x, y], (l) => { if (r > 1) spar(w, up([x, y], H), up([x, y], H + 1.6 * k), 0.24, 0.2, look.wood, { layer: l, cap: 0 }); w.sphere({ at: up([x, y], H + (r > 1 ? 1.3 + r * 0.7 : r * 0.7) * k), r: r * smooth(k), color: hash(x * 10, 2) > 0.5 ? look.pine : mix(look.pine, look.meadow, 0.4), gloss: 0.12, layer: l + 0.001 }); }]);
  things.push([WALKER, (l) => walker(w, look, up(WALKER, H), k, l)]);
  things.sort((a, b) => w.depth(up(b[0])) - w.depth(up(a[0]))).forEach(([, f], i) => f(2.1 + i * 0.01)); w.done();
}
function house(w, look, at, L, W, rot, k, layer) {
  const c = Math.cos(-rot), s = Math.sin(-rot), q = (x, y, z) => [at[0] + x * c - y * s, at[1] + x * s + y * c, at[2] + z * k], e = 2.1, r = e + W * 0.48, o = 0.28, wall = shade(look.paper, 0.05), roof = mix(look.wood, look.route, 0.18), l = L / 2, m = W / 2, f = (p, col, d) => w.face(p, { color: col, layer: layer + d, solid: true });
  f([q(-l, -m, 0), q(l, -m, 0), q(l, -m, e), q(-l, -m, e)], wall, 0); f([q(l, m, 0), q(-l, m, 0), q(-l, m, e), q(l, m, e)], wall, 0);
  f([q(l, -m, 0), q(l, m, 0), q(l, m, e), q(l, 0, r), q(l, -m, e)], wall, 0.001); f([q(-l, m, 0), q(-l, -m, 0), q(-l, -m, e), q(-l, 0, r), q(-l, m, e)], wall, 0.001);
  for (const x of [-L * 0.3, L * 0.3]) f([q(x - 0.32, -m - 0.02, 0.8), q(x + 0.32, -m - 0.02, 0.8), q(x + 0.32, -m - 0.02, 1.6), q(x - 0.32, -m - 0.02, 1.6)], look.slate, 0.002);
  f([q(-0.3, -m - 0.02, 0), q(0.3, -m - 0.02, 0), q(0.3, -m - 0.02, 1.5), q(-0.3, -m - 0.02, 1.5)], look.wood, 0.002);
  const back = [q(l + o, m + o, e - 0.25), q(-l - o, m + o, e - 0.25), q(-l - o, 0, r), q(l + o, 0, r)], front = [q(-l - o, -m - o, e - 0.25), q(l + o, -m - o, e - 0.25), q(l + o, 0, r), q(-l - o, 0, r)];
  f(back, roof, 0.003); w.box({ at: q(l * 0.55, W * 0.12, r - 0.9), size: [0.6, 0.6, 1.5 * k], color: look.wood, turn: [["z", (-rot * 360) / TAU]], layer: layer + 0.0035 }); f(front, roof, 0.004);
}
/** Someone out for a walk, 1.7 m tall. */
function walker(w, look, at, k, layer) {
  w.paint(at, () => { const { g } = w, p = w.p(at), u = 0.72 * k, y = (h) => p[1] - h * u; if (u < 0.05) return;
    g.ellipse([p[0] + 0.2, p[1] + 0.03], 0.34, 0.1, { fill: look.shadow, alpha: 0.4 });
    g.line([[[p[0] - 0.15 * u, y(0)], [p[0], y(0.48)]], [[p[0] + 0.2 * u, y(0)], [p[0], y(0.48)]]], { stroke: look.edge, thick: 0.13 * u }).line([[p[0], y(0.46)], [p[0] + 0.02 * u, y(0.76)]], { stroke: look.edge, thick: 0.34 * u }).line([[p[0], y(0.46)], [p[0] + 0.02 * u, y(0.76)]], { stroke: look.sea, thick: 0.26 * u });
    g.circle([p[0] + 0.05 * u, y(0.95)], 0.115 * u, { fill: mix(look.straw, look.wood, 0.35), stroke: look.edge, width: 0.8 });
  }, { layer });
}
/** The same place three times, each time on one centimeter of paper. They slide in along the ruler, or on a phone into a column over the same centimeter. */
export function tiles(g, look, show, edge, tall) {
  if (tall) g.line([[[0, 14], [0, -118]], [[40, 14], [40, -118]]], { stroke: look.edge, width: 1, dash: [3, 5], alpha: 0.5 * phase(show, 0.8, 1) });
  [4, Math.log10(50000), Math.log10(250000)].forEach((log, i) => {
    const a = part(show, 0.46 + i * 0.11, 0.78 + i * 0.11); if (a <= 0) return; const x = tall ? 0 : i * 48, y = tall ? -46 * (2 - i) : 0, shift = [[0, 0], [0, 21], [-4.4, -14]][i];
    g.with({ at: [x + (edge + 6 - x) * (1 - a) ** 2, y] }, () => {
      for (let d = 0.4; d < 2.6; d += 0.3) g.rect(d, -26 + d * 0.8, 40, 40, { fill: look.shadow, alpha: 0.05 });
      const box = [shift[0], shift[1] - 26, shift[0] + 40, shift[1] + 14]; g.with({ at: [-shift[0], -shift[1]] }, () => printMap(g, look, log, box, { red: i ? 0.9 : 1.1 }));
      g.rect(0, -26, 40, 40, { stroke: look.edge, width: 1.3 });
      const name = (g.env.low ? ["100 m", "500 m", "2.5 km"] : ["100 meters", "500 meters", "2.5 kilometers"])[i]; if (tall) g.label(name, [46, -6], { size: 18, bold: true, anchor: "start" }); else g.label(name, [20, -26 - 17 * g.px], { size: 17, bold: true });
    });
  });
}
