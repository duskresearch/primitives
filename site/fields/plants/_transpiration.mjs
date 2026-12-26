// Pieces used only by the Transpiration page: the camera that pulls back between two close-ups, the wet wall of one cell, the pipes in the stem, the redwood.
import { P, TAU, add, clamp, hash, lerp, mod, polar, range, smooth, spread, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { poses, room } from "../../engine/stage.mjs";
import { flow, viewOf } from "./parts.mjs";
export const LIT = unit([-0.8, -0.6]);

/** Between two close-ups far apart, pull back until the plant can be seen, travel, and go in again. */
export function hop(study, env, from, high) {
  const f = (env.pos ?? 0) - from; if (env.thumb || env.pos == null || f <= 0 || f >= 1) return null;
  const list = poses(study), { w, h, tall } = env, m = clamp(w * 0.034, 20, 52), fit = (p) => { const [x, y, fw, fh] = tall ? p.tall : p.frame, S = room(p, w, h, m, tall), k = Math.min(S[2] / fw, S[3] / fh); return { k, x: x + fw / 2 + (w / 2 - (S[0] + S[2] / 2)) / k, y: y + fh / 2 + (h / 2 - (S[1] + S[3] / 2)) / k }; };
  const a = fit(list[from]), b = fit(list[from + 1]), bell = smooth(clamp((f - 0.1) / 0.34)) * (1 - smooth(clamp((f - 0.56) / 0.34))), side = smooth(clamp((f - 0.36) / 0.28));
  // worked out against the camera's own way there, so that it starts and ends as no move at all, wherever a phone puts the words
  const u = smooth(clamp((f - 0.16) / 0.68)), own = Math.exp(lerp(Math.log(h / a.k), Math.log(h / b.k), u)), M = [lerp(a.x, b.x, u), lerp(a.y, b.y, u)], tall2 = Math.exp(lerp(Math.log(own), Math.log(Math.max(own, high)), bell)), C = [lerp(a.x, b.x, side), lerp(a.y, b.y, side)], z = own / tall2;
  return { at: [M[0] - C[0] * z, M[1] - C[1] * z], scale: z };
}

// ---- One loose cell of the leaf, its wall made of fibers with water between them. Units of the leaf slice.
export const CELL = [76, 80, 25, 27, 7];
const D = 1.25, r = 0.43, edgeAt = (q) => { const [x, y, rx, ry, k] = CELL, z = 1.12 * (1 + 0.2 * Math.sin(q * 3 + k)); return [x + rx * z * Math.cos(q), y + ry * z * Math.sin(q)]; };
const frameAt = (q) => { const a = edgeAt(q - 1e-3), b = edgeAt(q + 1e-3), d = unit([b[0] - a[0], b[1] - a[1]]); return { p: edgeAt(q), d, n: [d[1], -d[0]], v: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2e-3 }; };
const FIBERS = (() => { const out = [], from = Math.PI + 0.02; for (const s of [1, -1]) { let q = from + (s > 0 ? 0.5 : -0.5) * (D / frameAt(from).v); for (let i = 0; i < 15; i++) { out.push(q); q += (s * D) / frameAt(q).v; } } return out.sort((a, b) => a - b).map(frameAt).map((f) => ({ ...f, c: add(f.p, f.n, -0.35) })); })();
const MID = 14; // the gap between fibers 14 and 15 is the one the camera goes to
export const GAP = (() => { const a = FIBERS[MID], b = FIBERS[MID + 1]; return { p: P(a.c, b.c, 0.5), n: unit(add(a.n, b.n)), d: unit(add(a.d, b.d)) }; })();
/** The water's surface between two fibers. It wets them, so it leaves each one along its side: the farther it has sunk, the tighter its curve. */
export function hollow(a, b, dry) {
  const n = unit(add(a.n, b.n)), d = unit([b.c[0] - a.c[0], b.c[1] - a.c[1]]), gap = Math.hypot(b.c[0] - a.c[0], b.c[1] - a.c[1]), phi = lerp(0.42, 1.36, dry), rho = gap / (2 * Math.sin(phi)) - r, c = add(add(P(a.c, b.c, 0.5), n, (r + rho) * Math.cos(phi)), d, 0);
  return { rho, c, n, d, low: rho - (r + rho) * Math.cos(phi), pts: range(17, (i) => { const t = lerp(-1, 1, i / 16) * phi; return add(add(c, d, rho * Math.sin(t)), n, -rho * Math.cos(t)); }) };
}
const mote = (g, look, at, k, rot, a = 1) => { const put = (x, y) => add(at, [k * (x * Math.cos(rot) - y * Math.sin(rot)), k * (x * Math.sin(rot) + y * Math.cos(rot))]); if (a <= 0.01) return; for (const [x, y, z, c] of [[0, 0, 14, look.water], [-13, 11, 8.5, look.root], [13, 11, 8.5, look.root]]) { const q = put(x, y); g.circle(q, z * k, { fill: c, stroke: look.edge, width: 1, alpha: a }).circle(add(q, LIT, z * k * 0.4), z * k * 0.3, { fill: shade(c, 0.6), alpha: 0.85 * a }); } };

export function wetCell(g, look, { dry, t, light = 0.6 }) {
  const flesh = mix(look.leaf, look.stem, 0.42), c0 = CELL, ring = range(120, (i) => edgeAt((i / 120) * TAU)), px = g.px, near = smooth((1 / px - 14) / 26), into = (k) => ring.map((p) => P([c0[0], c0[1]], p, k));
  g.poly(into(lerp(0.985, 0.94, near)), { fill: mix(look.water, shade(flesh, -0.3), 0.72 - 0.4 * near) }).poly(into(0.84).map((p) => add(p, LIT, 0.8)), { fill: shade(flesh, 0.02) }).poly(into(0.5).map((p) => add(p, LIT, 6)), { fill: shade(flesh, 0.24), alpha: 0.5 }).poly(into(0.84).map((p) => add(p, LIT, 0.8)), { stroke: look.edge, width: 1, alpha: 0.7 });
  for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU + 7.42, p = [c0[0] + c0[2] * 0.64 * Math.cos(q), c0[1] + c0[3] * 0.6 * Math.sin(q)], z = 7.4; g.ellipse(p, z, z * 0.68, { fill: shade(look.leaf, -0.2 + 0.08 * light), stroke: look.edge, width: 1 }, q + Math.PI / 2).ellipse(add(p, LIT, z * 0.24), z * 0.5, z * 0.26, { fill: shade(look.stem, 0.1), alpha: 0.65 }, q + Math.PI / 2); }
  if (near <= 0) { g.poly(ring, { stroke: look.edge, width: 1.2 }); return; }
  const F = FIBERS, tops = F.slice(1).map((b, i) => hollow(F[i], b, clamp(dry + 0.1 * spread(i, 5)) )), back = F.map((f) => add(f.c, f.n, -3.4)), wall = [...tops.flatMap((h) => h.pts), ...back.slice().reverse()];
  g.poly(wall, { fill: shade(look.water, -0.2) });
  const V = viewOf(g), small = smooth(clamp((4.7 - Math.min(V[2] - V[0], V[3] - V[1])) / 1.4));
  if (small > 0) { g.poly(wall, { fill: mix(shade(look.water, -0.62), look.ground, 0.3), alpha: small }); crowd(g, look, hollow(F[MID], F[MID + 1], dry), { t, a: small }); }
  // two deeper rows of fibers, then the front row. Each fiber is a bundle of chains, seen end on
  const rod = (c, z, dim) => g.circle(c, z, { fill: shade(look.root, -0.3 - dim), stroke: look.edge, width: 1.2 }).circle(add(c, LIT, z * 0.12), z * 0.84, { fill: shade(look.root, -0.06 - dim) }).circle(add(c, LIT, z * 0.36), z * 0.36, { fill: shade(look.root, 0.4 - dim), alpha: 0.55 }).with({ alpha: 0.5 * near }, () => { for (const [rr, m] of [[0, 1], [0.3, 6], [0.6, 12]]) for (let i = 0; i < m; i++) g.circle(add(c, polar(rr * z, (i / m) * TAU + 0.3)), z * 0.115, { fill: shade(look.root, -0.36 - dim) }); });
  for (const [row, dim] of [[2.55, 0.34], [1.3, 0.2]]) for (let i = 1; i < F.length; i++) { const m = row > 2 ? F[i].c : P(F[i - 1].c, F[i].c, 0.5); rod(add(m, F[i].n, -row + (row > 2 ? 0.2 : 0)), r * 0.96, dim); }
  for (const h of tops) g.line(h.pts, { stroke: shade(look.water, 0.62), width: 2.4, cap: "round", alpha: near });
  F.forEach((f) => rod(f.c, r, 0));
  // the pull of each surface, as long as its curve is tight, and vapor leaving it
  for (let i = MID - 6; i <= MID + 6; i++) { const h = tops[i], long = 0.33 / h.rho, s = add(h.c, h.n, -h.rho - 0.18 - long); if (small < 0.5) g.arrow(s, add(s, h.n, long), { stroke: look.ink, width: 2.6, head: 9, alpha: near * (1 - 2 * small) }); }
  for (let i = 0; i < 34; i++) { const h = tops[MID - 7 + (i % 14)], u = mod(t * (0.1 + 0.05 * hash(i, 3)) + hash(i, 4), 1), at = add(add(h.c, h.n, -h.rho * 0.9 + 4.3 * u ** 1.4), h.d, 2 * spread(i, 6) * u); mote(g, look, at, 0.0098, spread(i, 7) * 3 + t * 0.3 * spread(i, 8), near * (1 - small) * smooth(Math.min(u * 7, (1 - u) * 3))); }
}
/** Water molecules in one gap. Each hangs on to the next; when the first one leaves, its whole line moves up. */
function crowd(g, look, h, { t, a }) {
  const step = 0.18, k = 0.0036, lines = [];
  for (let c = -9; c <= 9; c++) {
    const x = (c + 0.0) * step, f = mod(t * 0.22 + hash(c, 31), 1), turnNo = Math.floor(t * 0.22 + hash(c, 31)), under = Math.abs(x) < h.rho ? -Math.sqrt(h.rho ** 2 - x * x) : -h.rho * 0.4, put = (y, j) => add(add(h.c, h.n, y), h.d, x + 0.03 * spread(c * 17 + j, 9));
    const all = range(17, (n) => { const id = turnNo - n, y = under - 0.09 - (n + 1 - smooth(f)) * step * 0.98; return { p: put(y, mod(id, 97)), rot: 0.5 * spread(c * 131 + mod(id, 97), 12) + (mod(c, 2) ? 2.4 : 2.7) }; });
    for (let n = 1; n < all.length; n++) lines.push([P(all[n - 1].p, all[n].p, 0.3), P(all[n - 1].p, all[n].p, 0.72)]);
    all.reverse().forEach((m) => mote(g, look, m.p, k, m.rot, a));
    if (Math.abs(x) < h.rho * 0.86) for (const u of [f, f + 1]) { const id = turnNo + (u >= 1 ? 0 : 1), y = under - 0.09 + step * 0.02 + 1.15 * (u / 2) ** 1.7 * 1.6, q = add(put(y, mod(id, 97)), h.d, (u ** 2) * 0.13 * spread(id * 7 + c, 13)); mote(g, look, q, k, u * 2 * spread(id + c, 14) + 2.5, a * smooth((2 - u) * 3)); }
  }
  g.line(lines, { stroke: look.ink, width: 2.6, dash: [1, 5], alpha: 0.9 * a, cap: "round" });
}

// ---- The stem with its front cut away. Ringed, spiral and pitted pipes, as they are in a sunflower.
export function pipes(g, look, { at, wide, high, open, t, run }) {
  if (open <= 0.001) return; const H = high * open, x0 = at[0] - wide, x1 = at[0] + wide, y0 = at[1] - H / 2, y1 = at[1] + H / 2, V = [Math.max(y0, at[1] - 200), Math.min(y1, at[1] + 200)], box = range(40, (i) => { const a = (i / 40) * TAU, c = Math.cos(a), s = Math.sin(a), q = Math.min(wide, H / 2); return [at[0] + (wide - q) * Math.sign(c) + q * c, at[1] + (H / 2 - q) * Math.sign(s) + q * s]; });
  g.poly(box.map((p) => add(p, [1.4, 1.8])), { fill: shade(look.stem, 0.4) }).poly(box, { fill: shade(look.stem, -0.45), stroke: look.edge, width: 1.4 });
  g.with({ clip: box }, () => {
    const cell = (x, y, w, h, c) => g.rect(x - w / 2, y - h / 2, w, h, { r: Math.min(w, h) * 0.34, fill: shade(c, -0.18), stroke: look.edge, width: 0.9 }).rect(x - w * 0.42, y - h * 0.43, w * 0.72, h * 0.76, { r: Math.min(w, h) * 0.26, fill: c });
    const pith = mix(look.stem, look.root, 0.55), bark = mix(look.leaf, look.stem, 0.5);
    for (const [cx, w, h, c] of [[-31, 8, 11, bark], [-24.5, 6, 14, bark], [-0.6, 7.6, 9, pith], [7.2, 8.4, 10, pith], [15.2, 7.6, 9, pith], [31, 7, 12, bark]]) for (let y = Math.floor(V[0] / h) * h; y < V[1] + h; y += h) cell(at[0] + cx, y + h * 0.5 * hash(cx, 3), w - 0.5, h - 0.5, shade(c, 0.07 * spread(Math.round(y) + cx, 4)));
    for (const [cx, w, kind] of [[-17.6, 7.4, "ring"], [-8.7, 9.4, "coil"], [23.2, 7.6, "pit"]]) {
      const x = at[0] + cx, a = V[0] - 4, b = V[1] + 4, wall = 0.9; g.rect(x - w / 2 - wall, a, w + 2 * wall, b - a, { fill: shade(look.root, -0.3), stroke: look.edge, width: 1.2 });
      g.rect(x - w / 2, a, w, b - a, { fill: g.linear([x - w / 2, 0], [x + w / 2, 0], [[0, shade(look.water, -0.5)], [0.34, shade(look.water, -0.08)], [0.62, shade(look.water, -0.22)], [1, shade(look.water, -0.6)]]) });
      const bar = { stroke: shade(look.root, -0.1), thick: 1.05, cap: "round" }, dark = { stroke: look.edge, thick: 1.5, alpha: 0.35 }, gap = 3.7, arcs = [];
      for (let y = Math.floor(a / gap) * gap; y < b; y += gap) { if (kind === "pit") { for (const dx of [-0.26, 0.26]) { const c = [x + w * dx, y + (dx > 0 ? gap / 2 : 0)]; g.ellipse(c, w * 0.17, 0.95, { fill: shade(look.root, -0.12), stroke: look.edge, width: 0.9 }).ellipse(c, w * 0.1, 0.4, { fill: shade(look.water, -0.55) }); } continue; } arcs.push(range(11, (i) => { const u = -1 + i / 5; return [x + (u * w) / 2, y + (kind === "coil" ? u * gap * 0.5 : 0) + 1.5 * Math.sqrt(Math.max(0, 1 - u * u))]; })); }
      if (arcs.length) g.line(arcs.map((l) => l.map((p) => add(p, [0.2, 0.5]))), dark).line(arcs, bar);
      flow(g, look, [[x, b], [x, a]], { t: t * run + cx, speed: 15, gap: 13, size: w * 0.155, color: shade(look.water, 0.34) });
      g.line([[x - w * 0.3, a], [x - w * 0.3, b]], { stroke: shade(look.water, 0.8), thick: w * 0.05, alpha: 0.5 });
    }
  });
  g.line(box.slice(20, 31), { stroke: look.edge, thick: 1.6, alpha: 0.4 });
}

// ---- A redwood a hundred meters tall, to the same scale as the sunflower: 10 units are 1 mm.
export function redwood(g, look, { x, t, fog = 0, H = 1.08e6, seed = 0 }) {
  const sink = (c) => (fog ? mix(c, look.ground, fog) : c), half = (y) => { const u = -y / H; return 30000 * (1 - u) ** 0.8 + 900 + 16000 * Math.exp(-u * 34); }, ys = range(60, (i) => -H * (i / 59) ** 1.3), bark = sink(mix(look.soil, look.coral, 0.3));
  const spray = (i, front) => { const u = lerp(0.34, 0.985, hash(i + seed, 1) * 0.12 + 0.88 * ((i % 97) / 97)), y = -H * u, s = i % 2 ? 1 : -1, reach = (front ? 0.62 : 1) * lerp(150000, 17000, ((u - 0.34) / 0.65) ** 1.7) * (0.62 + 0.55 * hash(i + seed, 2)) * smooth((u - 0.3) * 9), drop = reach * (0.26 + 0.34 * hash(i + seed, 3)), a = [x + s * half(y) * (front ? -0.5 : 0.2), y], n = 7, top = range(n + 1, (j) => { const v = j / n; return [a[0] + s * reach * v, a[1] - reach * 0.08 * Math.sin(v * 3) + drop * v * v]; }), low = top.flatMap((p, j) => { const v = j / n, hang = reach * (0.3 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.16)) + 0.05) * (0.75 + 0.5 * hash(i * 9 + j, 4)); return j === n ? [p] : [add(p, [s * reach * 0.03, hang]), add(p, [s * reach * 0.1, hang * 0.5])]; });
    const c = mix(look.leaf, look.ground, (front ? 0.24 : 0.58) + 0.16 * hash(i, 5) + (s > 0 ? 0.12 : 0)); g.poly([...top, ...low.reverse()], { fill: sink(c), stroke: sink(look.edge), width: 0.8 }).poly([...top, ...[...top].reverse().map((p, j) => add(p, [0, reach * (0.05 + 0.05 * hash(j + i, 6))]))], { fill: sink(shade(c, s < 0 ? 0.32 : 0.14)), alpha: 0.8 }); };
  for (let i = 0; i < 97; i++) spray(i * 2 + 1 + (i % 2), false);
  const ring = [...ys.map((y) => [x - half(y), y]), ...[...ys].reverse().map((y) => [x + half(y), y])]; g.poly(ring, { fill: bark, stroke: look.edge, width: 1.2 }).poly([...ys.map((y) => [x + half(y) * 0.25, y]), ...[...ys].reverse().map((y) => [x + half(y), y])], { fill: shade(bark, -0.36) }).poly([...ys.map((y) => [x - half(y) * 0.94, y]), ...[...ys].reverse().map((y) => [x - half(y) * 0.6, y])], { fill: shade(bark, 0.24), alpha: 0.8 });
  const furrow = (n, w, a, sd) => g.line(range(n, (j) => ys.slice(0, 50).map((y, i) => [x + half(y) * (lerp(-0.9, 0.93, (j + 0.5 + 0.3 * spread(j, sd)) / n) + (0.32 / n) * Math.sin(i * 0.9 + j * 2 + sd)), y])), { stroke: shade(bark, -0.6), thick: w, alpha: a }); furrow(8, 900, 0.6, 3); if (!fog && g.px < 700) furrow(15, 420, 0.5 * smooth((700 - g.px) / 300), 8);
  for (let i = 0; i < 60; i++) spray(Math.round((i * 97) / 60) + 194 + (i % 2) * 97, true);
  if (fog) return;
  // the thread of water inside, from the roots to the last twig
  const deep = [-1, 0, 1].map((k) => ys.map((y) => [x + half(y) * 0.3 * k, y * 0.985 + 26000 * (1 - smooth(-y / 60000)) ])); g.line(deep, { stroke: look.water, thick: 2300, alpha: 0.92 });
  for (let i = 0; i < 34; i++) { const u = 0.4 + 0.57 * (i / 34), s = i % 2 ? 1 : -1, y = -H * u, L = lerp(60000, 9000, ((u - 0.4) / 0.57) ** 1.5) * (0.7 + 0.4 * hash(i, 8)); g.line(range(9, (j) => { const v = j / 8; return [x + s * L * v, y - 9000 * Math.sin(v * 2.4) + L * 0.32 * v * v]; }), { stroke: look.water, width: 1.5, alpha: 0.85 }); }
  deep.forEach((l, i) => flow(g, look, l, { t: t + i * 1.7, speed: 52000, gap: 74000, size: 4300, color: shade(look.water, 0.3) }));
}
/** A person standing, 1.7 m tall, seen as a shape. */
export function person(g, look, at) { const u = 17000, p = (x, y) => add(at, [x * u, -y * u]); g.circle(p(0, 0.93), 0.066 * u, { fill: look.ink }).poly([p(-0.12, 0.83), p(0.12, 0.83), p(0.14, 0.45), p(0.09, 0.45), p(0.08, 0), p(0.01, 0), p(0, 0.42), p(-0.01, 0), p(-0.08, 0), p(-0.09, 0.45), p(-0.14, 0.45)], { fill: look.ink }); }
