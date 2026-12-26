// Objects shared by the Mathematics drawings. Two kinds of function:
//   (g, look, ...)  draws flat on the page, in page coordinates
//   (w, look, ...)  adds a solid to a space from engine/solid.mjs, at any yaw and pitch. Call w.done() once at the end.
// Scale: the moving point is a ball of radius 9 and its line is 4 thick, in every drawing. The table is z = 0.
// Shadows are crisp and flat, and always fall to the right (SUN). x is right, y is away from the reader, z is up.
import { P, TAU, add, along, clamp, dist, hash, length, lerp, perp, polar, rad, range, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, turned, unit3 } from "../../engine/solid.mjs";

export const R = 9, LINE = 4, SUN = 0.7, ON = 30;
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
/** Where the shadow of a point in space lands on the level z. */
export const shadowOf = ([x, y, z], floor = 0) => [x + SUN * (z - floor), y, floor];

// ---- The moving point. ball(): on the page at p. point(): in a space, centered at [x, y, z].
// o: { r, color, alpha }. point() also takes floor (the level its shadow falls on, null for none) and nudge (toward the reader, in depth).
export function ball(g, look, p, o = {}) {
  const { r = R, color = look.point } = o, a = o.alpha ?? 1, q = r / g.px, [x, y] = p;
  if (a <= 0.003 || r <= 0) return g;
  const paint = () => {
    if (q < 5) g.circle(p, r, { fill: color });
    else g.circle(p, r, { fill: g.radial([x - r * 0.1, y - r * 0.12], r * 1.12, [[0, shade(color, 0.24)], [0.42, color], [0.74, shade(color, -0.14)], [0.93, shade(color, -0.36)], [1, shade(color, -0.26)]], [x - r * 0.36, y - r * 0.42]) });
    if (q > 5) g.ellipse([x - r * 0.38, y - r * 0.45], r * 0.22, r * 0.12, { fill: shade(color, 0.9), alpha: 0.9 }, -0.72);
    if (q > 22) g.arc(p, r * 0.86, 0.3, 1.35, { stroke: shade(color, 0.3), thick: r * 0.055, alpha: 0.5 });
    g.circle(p, r, { stroke: look.edge, width: clamp(q / 9, 0.6, 1.3) });
  };
  a < 1 ? g.with({ alpha: a }, paint) : paint(); return g;
}
export function point(w, look, at, o = {}) {
  const { r = R, floor = at[2] - r } = o;
  if (floor != null) spotShadow(w, look, at, r, floor, o.alpha ?? 1);
  return w.paint(at, () => ball(w.g, look, w.p(at), o), { nudge: -r * 1.2 - (o.nudge ?? 0), layer: o.layer });
}
/** The crisp round shadow of a ball of radius r at `at`, on the level floor. */
export function spotShadow(w, look, at, r, floor, a = 1, color = look.shadow) {
  const c = shadowOf(at, floor + 0.2), k = Math.sqrt(1 + SUN * SUN);
  return w.decal(c, [1, 0, 0], [0, -1, 0], () => w.g.ellipse([0, 0], r * k, r, { fill: color, alpha: 0.34 * a }), { nudge: r * 0.8 });
}

// ---- The line the point leaves.
// trail(): on the page. trail3(): through a space; it goes behind things and in front of them by itself.
// o: { thick, color, alpha, nudge, closed, step (points per piece; give 99 to a flat line with sharp corners) }. For a line lying on a surface() use nudge: ON, and points 1.5 or so off the surface.
// On a closed solid also give show: (point, i) => true where the surface faces the reader (see facing()), so the line stops cleanly at the outline.
export function trail(g, look, pts, o = {}) {
  const { thick = LINE, color = look.point } = o; if (pts.length < 2) return g;
  return g.with({ alpha: o.alpha ?? 1 }, () => g.line(pts, { stroke: shade(color, -0.62), thick: thick + 1.8 * g.px }).line(pts, { stroke: color, thick }).line(pts.map((p) => [p[0] - thick * 0.13, p[1] - thick * 0.17]), { stroke: shade(color, 0.42), thick: thick * 0.26, alpha: 0.75 }));
}
export function trail3(w, look, pts, o = {}) {
  const { thick = LINE, color = look.point, nudge = 1, show, step = 3 } = o, g = w.g, n = pts.length, q = pts.map(w.p), a = o.alpha ?? 1, dark = shade(color, -0.62), hi = shade(color, 0.42), off = (p) => [p[0] - thick * 0.13, p[1] - thick * 0.17];
  const toward = (A, B, e) => { const L = dist(A, B) || 1e-6, k = Math.min(1, e / L); return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]; }, runs = [[]];
  pts.forEach((p, i) => { if (!show || show(p, i)) runs.at(-1).push(i); else if (runs.at(-1).length) runs.push([]); });
  for (const run of runs) for (let i = 0; i < run.length - 1; i += step) {
    const j = Math.min(run.length - 1, i + step), core = run.slice(i, j + 1).map((k) => q[k]), loop = o.closed && run.length === n, first = i === 0 && !loop, last = j === run.length - 1 && !loop, grow = (e) => [...(first ? [] : [toward(core[0], q[i ? run[i - 1] : n - 2], e)]), ...core, ...(last ? [] : [toward(core.at(-1), q[j < run.length - 1 ? run[j + 1] : 1], e)])];
    w.paint(pts[run[(i + j) >> 1]], () => {
      if (first) g.circle(core[0], thick / 2 + 0.9 * g.px, { fill: dark, alpha: a }); if (last) g.circle(core.at(-1), thick / 2 + 0.9 * g.px, { fill: dark, alpha: a });
      g.line(grow(0.6 * g.px), { stroke: dark, thick: thick + 1.8 * g.px, cap: "butt", alpha: a }).line(grow(thick * 0.45), { stroke: color, thick, cap: "butt", alpha: a });
      if (first) g.circle(core[0], thick / 2, { fill: color, alpha: a }); if (last) g.circle(core.at(-1), thick / 2, { fill: color, alpha: a });
      g.line(grow(thick * 0.6).map(off), { stroke: hi, thick: thick * 0.26, cap: "butt", alpha: 0.75 * a });
    }, { nudge: -nudge, layer: o.layer });
  }
  return w;
}
/** The shadow of a line or a flat outline in space, on the level floor. o: { thick } for a line, { fill: true } for an outline. */
export function lineShadow(w, look, pts, o = {}) {
  const { floor = 0, thick = LINE, color = look.shadow } = o, q = pts.map((p) => { const s = shadowOf(p, floor); return [s[0], -s[1]]; });
  return w.decal([0, 0, floor], [1, 0, 0], [0, -1, 0], () => (o.fill ? w.g.poly(q, { fill: color, alpha: o.alpha ?? 0.3 }) : w.g.line(q, { stroke: color, thick, alpha: o.alpha ?? 0.3 })), { nudge: o.nudge ?? 1e6, layer: o.layer });
}

// ---- Threads pulled tight between page points: list of [a, b, color], oldest first. shadow is how far their shadows fall, on the page.
export function threads(g, look, list, o = {}) {
  const { thick = 2, shadow = [3.2, 3], alpha: a = 1 } = o;
  if (shadow) g.line(list.map(([p, q]) => [add(p, shadow), add(q, shadow)]), { stroke: look.shadow, thick: thick * 1.1, alpha: 0.2 * a });
  for (const [p, q, c = look.point] of list) g.line([p, q], { stroke: shade(c, -0.5), thick: thick + 1.1 * g.px, alpha: a }).line([p, q], { stroke: c, thick, alpha: a });
  return g;
}
/** A brass pin standing at `at`, h high, with a round head. pinTop() is where a thread sits on it. */
export const pinTop = (at, h = 15) => [at[0], at[1], at[2] + h * 0.72];
export function pin(w, look, at, o = {}) {
  const { h = 15, r = 3.2, color = look.brass } = o, a = w.p(at), b = w.p([at[0], at[1], at[2] + h]), g = w.g, t = w.p([...shadowOf([at[0], at[1], at[2] + h], at[2])]);
  return w.paint([at[0], at[1], at[2] + h / 2], () => { g.line([a, t], { stroke: look.shadow, thick: r * 0.8, alpha: 0.32 }); if (dist(a, b) > r * 0.6) g.line([a, b], { stroke: look.edge, thick: r * 0.8 + 1.6 * g.px }).line([a, b], { stroke: shade(color, -0.16), thick: r * 0.8 }); g.circle(b, r, { fill: g.radial(b, r * 1.1, [[0, shade(color, 0.6)], [0.5, color], [1, shade(color, -0.4)]], [b[0] - r * 0.35, b[1] - r * 0.4]), stroke: look.edge, width: 0.9 }); }, { nudge: o.nudge ?? 0, layer: o.layer });
}

// ---- Flat pieces
/** Corners of a regular polygon with n sides, r from center to corner. rot in degrees: 90 puts a corner at the back. */
export const polygon = (n, r, rot = 90, c = [0, 0]) => range(n, (i) => polar(r, rad(rot) + (i * TAU) / n, c));
/** Pull the sides of a convex outline in by d, so neighbors leave a gap for the line. Outline must run counterclockwise. */
export const inset = (pts, d) => pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], u = unit(sub(p, a)), v = unit(sub(b, p)), n = perp(u), m = perp(v), k = 1 + n[0] * m[0] + n[1] * m[1]; return [p[0] + ((n[0] + m[0]) * d) / k, p[1] + ((n[1] + m[1]) * d) / k]; });
const hull = (pts) => { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const o = []; for (const p of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(s), ...half(s.reverse())]; };
/** The shadow of an upright block with this outline: h high, standing at z, falling on floor. */
export function blockShadow(w, look, shape, h, o = {}) {
  const { at = [0, 0, 0], floor = at[2], strength = 0.3 } = o, S = shape.map(([x, y]) => [x + at[0], y + at[1]]), low = S.map(([x, y]) => [x + SUN * (at[2] - floor), y]), top = S.map(([x, y]) => [x + SUN * (at[2] + h - floor), y]);
  return w.face(hull([...low, ...top]).map(([x, y]) => [x, y, floor]), { fill: alpha(look.shadow, strength), edge: null, normal: [0, 0, 1], depth: o.depth ?? 1e6, layer: o.layer ?? -1 });
}
/** A plaster or painted tile. shape: outline around 0,0 (try polygon()). o: { at, h, color, text, size (numeral height), ink, shadow, floor, alpha, rot (of the text, degrees) } */
export function tile(w, look, shape, o = {}) {
  const { at = [0, 0, 0], h = 10, color = look.plaster, text, size = 26, ink = color === look.indigo ? look.plaster : look.indigo, shadow = 1 } = o, g = w.g, top = at[2] + h;
  if (shadow) blockShadow(w, look, shape, h, { at, floor: o.floor ?? 0, strength: 0.3 * shadow * (o.alpha ?? 1) });
  w.extrude({ shape, at, h, color, gloss: 0.06, alpha: o.alpha, width: o.width ?? 1.1 });
  return w.decal([at[0], at[1], top], [1, 0, 0], [0, -1, 0], () => g.with({ alpha: o.alpha ?? 1 }, () => {
    const b = inset(shape, 3).map(([x, y]) => [x, -y]); g.line([...b, b[0]], { stroke: shade(color, 0.7), width: 1, alpha: 0.7 });
    if (text != null) g.type(String(text), [0, size * 0.04], size, { fill: ink, rot: rad(o.rot ?? 0) });
  }), { nudge: -h });
}
/** A round board: turned plaster or painted wood in a boxwood hoop. o: { at (middle of its underside), r, h, color, hoop, ticks (engraved around the edge), shadow } */
export function disc(w, look, o = {}) {
  const { at = [0, 0, 0], r = 150, h = 18, color = look.plaster, hoop = look.box, ticks = 0, shadow = 1 } = o, g = w.g, z = at[2] + h, ring = range(96, (i) => polar(r, (i / 96) * TAU));
  if (shadow) blockShadow(w, look, ring, h, { at, floor: o.floor ?? 0, strength: 0.32 * shadow });
  w.cylinder({ at, r, h, color: hoop, n: 128, top: shade(hoop, 0.14), width: 1.2, depth: o.depth });
  return w.decal([at[0], at[1], z], [1, 0, 0], [0, -1, 0], () => {
    const t = r * 0.045; g.circle([0, 0], r - t, { fill: g.linear([-r, -r * 0.6], [r, r * 0.8], [[0, shade(color, 0.3)], [0.5, color], [1, shade(color, -0.09)]]), stroke: look.edge, width: 1 });
    for (const [a0, a1] of [[0.2, 1.5], [2.1, 3.3], [3.9, 5.6]]) g.line(range(25, (i) => polar(r - t * 0.5, lerp(a0, a1, i / 24))), { stroke: shade(hoop, -0.3), width: 0.8, alpha: 0.7 });
    if (ticks) g.line(range(ticks, (i) => [polar(r - t - 2, (i / ticks) * TAU), polar(r - t - (i % 5 ? 6 : 10), (i / ticks) * TAU)]), { stroke: shade(color, -0.6), width: 0.9 });
  }, { nudge: (o.depth != null ? 0 : -h) - 0.5 });
}
/** A sheet of paper lying on the table. o: { at (middle), size: [wide, long], lines (ruled every so many units along its length), color } */
export function paper(w, look, o = {}) {
  const { at = [0, 0, 0], size: [a, b], color = look.plaster, lines = 0 } = o, g = w.g, x = a / 2, y = b / 2;
  w.face([[-x + 3, -y - 1], [x + 5, -y - 1], [x + 5, y - 2], [-x + 3, y - 2]].map((q) => [at[0] + q[0], at[1] + q[1], at[2]]), { fill: alpha(look.shadow, 0.3), edge: null, depth: 9e5, layer: -2 });
  return w.decal([at[0], at[1], at[2] + 0.1], [1, 0, 0], [0, -1, 0], () => {
    g.rect(-x, -y, a, b, { fill: g.linear([-x, 0], [x, 0], [[0, shade(color, 0.25)], [1, shade(color, -0.05)]]), stroke: look.edge, width: 1 });
    if (lines) g.line(range(Math.floor(b / lines), (i) => [[-x, -y + (i + 0.5) * lines], [x, -y + (i + 0.5) * lines]]), { stroke: look.rule, width: 0.8, alpha: 0.7 });
  }, { nudge: 8e5, layer: -2 });
}

// ---- Surfaces. A surface is a function (u, v) from 0..1 to [x, y, z]. These three are ready made.
export const torus = (big, small, c = [0, 0, 0]) => (u, v) => { const a = u * TAU, b = v * TAU, k = big + small * Math.cos(b); return [c[0] + k * Math.cos(a), c[1] + k * Math.sin(a), c[2] + small * Math.sin(b)]; };
export const globe = (r, c = [0, 0, 0]) => (u, v) => { const a = u * TAU, b = (v - 0.5) * Math.PI; return [c[0] + r * Math.cos(b) * Math.cos(a), c[1] + r * Math.cos(b) * Math.sin(a), c[2] + r * Math.sin(b)]; };
/** A ribbon joined into a ring after `half` half turns: 1 is a Möbius strip, 0 a plain band. u = 1 meets u = 0 with v flipped when half is odd. */
export const strip = (big, wide, half = 1, c = [0, 0, 0]) => (u, v) => { const a = u * TAU, b = (a * half) / 2, s = (v - 0.5) * wide, k = big + s * Math.cos(b); return [c[0] + k * Math.cos(a), c[1] + k * Math.sin(a), c[2] + s * Math.sin(b)]; };
/** Paint a surface, or part of one. Everything behind is hidden, whatever the shape. Lines on it: trail3(), with points from the same function.
 *  o: { u: [from, to], v: [from, to], nu, nv (patches), color, back (color of the other side), gloss, alpha, mesh: [every nth line in u, in v], shut: [u joins up, v joins up] (true for a full ring; use [false, false] for a Möbius strip, so the seam where its two colors meet is drawn), rim (outline width), solid (skip the inside; true for a closed surface, or (u) => true along the stretch where the inside can't be seen), view (pass env.view up close, and patches off screen are skipped). Every patch costs time: stay under about 5000 } */
export function surface(w, look, f, o = {}) {
  const { u = [0, 1], v = [0, 1], nu = 84, nv = 40, color = look.plaster, back = shade(color, -0.24), gloss = 0.3, mesh = [0, 0], rim = 1.3 } = o, g = w.g, shut = o.shut ?? [u[1] - u[0] > 0.9999, v[1] - v[0] > 0.9999], a = o.alpha ?? 1, solid = o.solid ?? (shut[0] && shut[1] && a === 1), see = o.view, closed = (i) => (typeof solid === "function" ? solid(lerp(u[0], u[1], (i + 0.5) / nu)) : solid);
  if (u[1] - u[0] < 1e-4 || v[1] - v[0] < 1e-4) return w;
  const G = range(nu + 1, (i) => range(nv + 1, (j) => f(lerp(u[0], u[1], i / nu), lerp(v[0], v[1], j / nv)))), S = G.map((row) => row.map(w.p)), front = [], size = Math.max(Math.hypot(...add3(G[1][0], G[0][0], -1)), Math.hypot(...add3(G[0][1], G[0][0], -1)), Math.hypot(...add3(G[1][nv >> 1], G[0][nv >> 1], -1)));
  const step = (i, n, join) => (join ? [(i + n - 1) % n, (i + 1) % n] : [Math.max(0, i - 1), Math.min(n, i + 1)]), N = G.map((row, i) => row.map((_, j) => { const [i0, i1] = step(i, nu, shut[0]), [j0, j1] = step(j, nv, shut[1]); return cross3(add3(G[i1][j], G[i0][j], -1), add3(G[i][j1], G[i][j0], -1)); })), half = unit3(add3(w.light, w.eye));
  // how light the surface is at a corner, on the same scale as tone(). Each patch blends between its corners, so a curved surface has no facets
  const seen = [[], []], lit = (i, j, s) => { const at = i * (nv + 1) + j, row = seen[s > 0 ? 1 : 0]; if (row[at] !== undefined) return row[at]; const n = N[i][j], L = (Math.hypot(...n) || 1) * s, k = dot3(n, w.light) / L; return (row[at] = lerp(-0.46, 0.2, clamp((k + 0.35) / 1.35)) + (gloss ? gloss * Math.max(0, dot3(n, half) / L) ** 18 : 0)); };
  const blend = (i, j, q, paint, flat, s) => {
    const k = [lit(i, j, s), lit(i + 1, j, s), lit(i + 1, j + 1, s), lit(i, j + 1, s)], m = (k[0] + k[1] + k[2] + k[3]) / 4; if (!Number.isFinite(m)) return flat;
    const ux = (q[1][0] + q[2][0] - q[0][0] - q[3][0]) / 2, uy = (q[1][1] + q[2][1] - q[0][1] - q[3][1]) / 2, vx = (q[2][0] + q[3][0] - q[0][0] - q[1][0]) / 2, vy = (q[2][1] + q[3][1] - q[0][1] - q[1][1]) / 2, du = (k[1] + k[2] - k[0] - k[3]) / 2, dv = (k[2] + k[3] - k[0] - k[1]) / 2, det = ux * vy - uy * vx;
    if (Math.abs(du) + Math.abs(dv) < 0.012 || Math.abs(det) < 4 * g.px * g.px) return shade(paint, m);
    const gx = (du * vy - dv * uy) / det, gy = (dv * ux - du * vx) / det, L = Math.hypot(gx, gy) || 1e-9, c = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2], far = q.map((e) => ((e[0] - c[0]) * gx + (e[1] - c[1]) * gy) / L), a0 = Math.min(...far), a1 = Math.max(...far);
    return g.linear([c[0] + (gx / L) * a0, c[1] + (gy / L) * a0], [c[0] + (gx / L) * a1, c[1] + (gy / L) * a1], [[0, shade(paint, m + L * a0)], [1, shade(paint, m + L * a1)]]);
  };
  for (let i = 0; i < nu; i++) { front.push([]); for (let j = 0; j < nv; j++) {
    const A = G[i][j], B = G[i + 1][j], C = G[i + 1][j + 1], D = G[i][j + 1], n = unit3(cross3(add3(C, A, -1), add3(D, B, -1))), out = dot3(n, w.eye) > 0, c = w.tone(out ? n : n.map((k) => -k), out ? color : back, gloss), q = [S[i][j], S[i + 1][j], S[i + 1][j + 1], S[i][j + 1]];
    front[i].push(out); if ((out || !closed(i)) && (!see || (Math.max(...q.map((k) => k[0])) > see[0] && Math.min(...q.map((k) => k[0])) < see[2] && Math.max(...q.map((k) => k[1])) > see[1] && Math.min(...q.map((k) => k[1])) < see[3]))) { const fat = a < 1 ? q : q.map((k, n) => { const out = [q[(n + 3) % 4], q[(n + 1) % 4]].map((e) => { const x = k[0] - e[0], y = k[1] - e[1], L = Math.hypot(x, y) || 1; return [(x / L) * 0.6 * g.px, (y / L) * 0.6 * g.px]; }); return [k[0] + out[0][0] + out[1][0], k[1] + out[0][1] + out[1][1]]; }); const side = dot3(N[i][j], n) + dot3(N[i + 1][j + 1], n) < 0 ? -1 : 1; w.paint(mid(A, C), () => g.poly(fat, { fill: blend(i, j, q, out ? color : back, c, out ? side : -side), alpha: a }), { layer: o.layer }); }
  } }
  const line = (A, B, s) => { let p = w.p(A), q = w.p(B); if (s === edge) { const L = dist(p, q) || 1, e = [((q[0] - p[0]) / L) * 0.4 * g.px, ((q[1] - p[1]) / L) * 0.4 * g.px]; p = [p[0] - e[0], p[1] - e[1]]; q = [q[0] + e[0], q[1] + e[1]]; } w.paint(mid(A, B), () => g.line([p, q], s), { nudge: -(s === edge ? Math.min(size * 3.4, ON - 6) : size * 0.7), layer: o.layer }); }, edge = { stroke: look.edge, width: rim, cap: "butt" }, fine = { stroke: shade(color, -0.42), width: 0.8, alpha: 0.42 * a, cap: "butt" };
  // the outline runs where the surface turns away from the reader: find it between the corners, so it stays smooth. rim: 0 draws none
  if (!rim) return w; const turnAway = N.map((row) => row.map((n) => dot3(n, w.eye) || 1e-9));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], cut = []; for (let k = 0; k < 4; k++) { const [a0, a1] = c[k], [b0, b1] = c[(k + 1) % 4], x = turnAway[a0][a1], y = turnAway[b0][b1]; if (x > 0 !== y > 0) cut.push(add3(G[a0][a1], add3(G[b0][b1], G[a0][a1], -1), x / (x - y))); }
    if (cut.length === 2) line(cut[0], cut[1], edge);
    if (mesh[0] && i % mesh[0] === 0 && (i || shut[0])) line(G[i][j], G[i][j + 1], fine); if (mesh[1] && j % mesh[1] === 0 && (j || shut[1])) line(G[i][j], G[i + 1][j], fine);
  }
  if (!shut[0]) for (const i of [0, nu]) for (let j = 0; j < nv; j++) line(G[i][j], G[i][j + 1], edge);
  if (!shut[1]) for (const j of [0, nv]) for (let i = 0; i < nu; i++) line(G[i][j], G[i + 1][j], edge);
  return w;
}
/** Does the surface face the reader at (u, v)? For the show option of trail3(). */
export const facing = (w, f, u, v, e = 1e-3) => dot3(cross3(add3(f(u + e, v), f(u - e, v), -1), add3(f(u, v + e), f(u, v - e), -1)), w.eye) > 0;
/** A hoop of wire through 3D points: the circle that sweeps out a torus, an equator, a rolling edge. */
export const hoop = (w, look, pts, o = {}) => trail3(w, look, [...pts, pts[0]], { color: look.brass, thick: 5, nudge: ON, closed: true, ...o });

// ---- Instruments
/** A boxwood ruler lying on the table. o: { at (its left near corner), unit (world units per whole number), units (how many), wide, h, turn (degrees), numbers } Whole numbers are printed, tenths engraved. */
export function ruler(w, look, o = {}) {
  const { at = [0, 0, 0], unit: U = 60, units = 5, wide = 34, h = 7, turn: T = 0, numbers = true, pad = 12 } = o, g = w.g, L = units * U, t = [["z", T]], shape = [[-pad, 0], [L + pad, 0], [L + pad, wide], [-pad, wide]].map((p) => turned([...p, 0], t).slice(0, 2));
  blockShadow(w, look, shape, h, { at, floor: o.floor ?? 0 }); w.extrude({ shape, at, h, color: look.box, gloss: 0.1, width: 1.1 });
  return w.decal([at[0], at[1], at[2] + h], turned([1, 0, 0], t), turned([0, -1, 0], t), () => {
    g.line(range(9, (i) => { const y = -wide * (0.08 + 0.105 * i), x = -pad + hash(i, 3) * L * 0.5; return [[x, y], [x + L * (0.2 + 0.3 * hash(i, 4)), y + 0.6]]; }), { stroke: shade(look.box, -0.3), width: 0.7, alpha: 0.5 });
    g.line(range(units * 10 + 1, (i) => [[(i * U) / 10, -wide], [(i * U) / 10, -wide + wide * (i % 10 ? (i % 5 ? 0.16 : 0.25) : 0.38)]]), { stroke: look.edge, width: 1, cap: "butt" });
    if (numbers) for (let i = 0; i <= units; i++) g.type(String(i), [i * U, -wide * 0.34], wide * 0.42, { fill: look.edge });
    for (const x of [-pad, L + pad - 5]) g.rect(x, -wide, 5, wide, { fill: look.brass, stroke: look.edge, width: 0.9 });
  }, { nudge: -h });
}
/** Brass compasses standing on the table: needle at a, moving point at b, both [x, y, z]. o: { tall (height of the joint), lean ([x, y] shift of the joint), hold: false hides the ball } */
export function compass(w, look, a, b, o = {}) {
  const { tall = 190, lean = [0, 0] } = o, m = mid(a, b), T = [m[0] + lean[0], m[1] + lean[1], m[2] + tall], g = w.g, A = w.p(a), B = w.p(b), J = w.p(T), up = unit(sub(J, P(A, B, 0.5))), sh = (p) => w.p(shadowOf(p, a[2]));
  w.paint(a, () => g.line([sh(a), sh(T), sh(b)], { stroke: look.shadow, thick: 7, alpha: 0.24 }), { layer: -1, nudge: 1e5 });
  return w.paint(m, () => {
    const leg = (E, d, w0, w1, c) => { const u = unit(sub(E, J)), n = perp(u), s = add(J, u, 10), e = add(E, u, -d); g.poly([add(s, n, w0), add(e, n, w1), add(e, n, -w1), add(s, n, -w0)], { fill: g.linear(add(s, n, w0), add(s, n, -w0), [[0, shade(c, -0.3)], [0.42, shade(c, 0.5)], [0.6, c], [1, shade(c, -0.34)]]), stroke: look.edge, width: 1.1 }); return { u, n, e }; };
    const n1 = leg(A, 26, 7, 3.4, look.brass), n2 = leg(B, 40, 7, 4, look.brass);
    g.poly([add(n1.e, n1.n, 1.8), A, add(n1.e, n1.n, -1.8)], { fill: shade(look.plaster, -0.3), stroke: look.edge, width: 1 });
    const c0 = add(n2.e, n2.u, -7), c1 = add(n2.e, n2.u, 14), k = n2.n; g.poly([add(c0, k, 6.5), add(c1, k, 6.5), add(c1, k, -6.5), add(c0, k, -6.5)], { fill: shade(look.brass, 0.16), stroke: look.edge, width: 1.1 }).line(range(5, (i) => [add(P(c0, c1, (i + 0.7) / 5.4), k, 6), add(P(c0, c1, (i + 0.7) / 5.4), k, -6)]), { stroke: look.edge, width: 0.8, alpha: 0.6 });
    g.poly([add(c1, k, 3.4), add(B, k, 1.4), add(B, k, -1.4), add(c1, k, -3.4)], { fill: look.indigo, stroke: look.edge, width: 1 });
    const h0 = add(J, up, 8), h1 = add(J, up, 44), hn = perp(up); g.poly([add(h0, hn, 5), add(h1, hn, 4), add(h1, hn, -4), add(h0, hn, -5)], { fill: g.linear(add(h0, hn, 5), add(h0, hn, -5), [[0, shade(look.brass, -0.3)], [0.4, shade(look.brass, 0.5)], [1, shade(look.brass, -0.34)]]), stroke: look.edge, width: 1.1 }).line(range(8, (i) => [add(P(h0, h1, 0.35 + i * 0.075), hn, 4), add(P(h0, h1, 0.35 + i * 0.075), hn, -4)]), { stroke: look.edge, width: 0.8, alpha: 0.6 });
    g.circle(J, 14, { fill: g.radial(J, 15, [[0, shade(look.brass, 0.55)], [0.6, look.brass], [1, shade(look.brass, -0.3)]], [J[0] - 5, J[1] - 6]), stroke: look.edge, width: 1.2 }).circle(J, 5, { fill: shade(look.brass, -0.3), stroke: look.edge, width: 1 }).line([add(J, [-3.4, -2]), add(J, [3.4, 2])], { stroke: look.edge, width: 1.3 });
    if (o.hold !== false) ball(g, look, add(B, [0, -R * 0.6]));
  }, { layer: o.layer ?? 5 });
}
/** A spoked wheel. o: { at (center of its near or lower face), r, h, axis ("z" flat on the table, "y" standing up facing the reader), angle (radians it has turned), spokes, color, hub } onWheel() is the place on its rim at that angle. */
export const onWheel = ({ at = [0, 0, 0], r = 70, h = 12, axis = "z", angle: a = 0 }, k = 0.93, lift = h) => add3(at, axis === "y" ? [k * r * Math.cos(a), -lift, k * r * Math.sin(a)] : [k * r * Math.cos(a), k * r * Math.sin(a), lift]);
export function wheel(w, look, o = {}) {
  const { at = [0, 0, 0], r = 70, h = 12, axis = "z", angle: a = 0, spokes = 6, color = look.indigo, hub = look.brass } = o, base = axis === "y" ? { at, turn: [["x", 90]] } : { at }, d = w.depth(at), ring = (q, n = 96) => range(n, (i) => polar(q, (i / n) * TAU));
  if (axis === "z" && o.shadow !== 0) blockShadow(w, look, ring(r), h, { at, floor: o.floor ?? 0 });
  if (axis === "y" && o.shadow !== 0) { const z = at[2] - (o.floor ?? 0), k = r * Math.sqrt(1 + SUN * SUN), x = at[0] + SUN * z; w.face([[x - k, -h], [x + k, -h], [x + k, 0], [x - k, 0]].map(([p, q]) => [p, at[1] + q, o.floor ?? 0]), { fill: alpha(look.shadow, 0.3), edge: null, depth: 1e6, layer: -1 }); }
  for (let i = 0; i < spokes; i++) { const b = a + (i * TAU) / spokes, u = [Math.cos(b), Math.sin(b)], n = perp(u), e = r * 0.86, s = r * 0.045; w.extrude({ ...base, shape: [add([0, 0], n, -s * 1.3), add([u[0] * e, u[1] * e], n, -s), add([u[0] * e, u[1] * e], n, s), add([0, 0], n, s * 1.3)], h: h * 0.7, color: shade(color, 0.12), depth: d }); }
  w.extrude({ ...base, shape: ring(r), holes: [ring(r * 0.84)], h, color, smooth: true, depth: d - 0.1, rim: 0.03, width: 1.2 }); w.extrude({ ...base, shape: ring(r * 0.17, 40), h: h * 1.3, color: hub, smooth: true, depth: d - 0.2, rim: 0.2 });
  return w.extrude({ ...base, shape: ring(r * 0.05, 20), h: h * 1.5, color: shade(hub, -0.3), smooth: true, depth: d - 0.3 });
}

// ---- Things that are thrown
/** A coin. o: { at (its center), r, h, turn (list of [axis, degrees], as in solids; [["x", 180]] shows tails), color, floor (level its shadow falls on, null for none) } */
const HEAD = through([[-9, 30], [-5, 21], [-11, 16], [-13, 10], [-11, 7], [-12.5, 4], [-11.5, 1.5], [-13, -1], [-17.5, -5], [-13, -13], [-13, -20], [-6, -28], [5, -30], [15, -25], [19, -14], [17, -2], [12, 7], [12, 18], [17, 30]], 6);
export function coin(w, look, o = {}) {
  const { at = [0, 0, 0], r = 26, h = 5, turn: t = [], color = look.brass, floor = null } = o, g = w.g, up = turned([0, 0, 1], t), heads = dot3(up, w.eye) > 0, n = heads ? up : up.map((k) => -k), x = turned([1, 0, 0], t), y = turned([0, heads ? -1 : 1, 0], t), k = r / 40;
  if (floor != null) lineShadow(w, look, range(40, (i) => { const [c, s] = polar(r, (i / 40) * TAU); return add3(add3(at, x, c), y, s); }), { fill: true, floor });
  w.cylinder({ at: add3(at, up, -h / 2), r, h, turn: t, color, lines: 2, n: 80, gloss: 0.3, layer: o.layer, depth: w.depth(at), width: 1.2 });
  return w.decal(add3(at, n, h / 2), x, y, () => {
    const dark = shade(color, -0.48), hi = shade(color, 0.5), rim = { stroke: dark, width: 1, alpha: 0.8 };
    g.circle([0, 0], r * 0.9, rim).circle([0, 0], r * 0.885, { stroke: hi, width: 0.9, alpha: 0.7 }); if (r / g.px < 9) return;
    g.with({ scale: k }, () => { if (heads) { const c = range(80, (i) => polar(35, (i / 80) * TAU)); g.with({ clip: c }, () => g.poly(HEAD.map(([a, b]) => [a + 1.4, b + 1.4]), { fill: hi, alpha: 0.8 }).poly(HEAD, { fill: shade(color, -0.24), stroke: dark, width: 1 }).line([through([[-14, -14], [-2, -17], [9, -15], [17, -9]], 6), through([[-13, -11], [-2, -14], [9, -12], [16, -6]], 6)], { stroke: color, width: 1.2 })); }
      else { g.type("1", [1.2, 3.2], 50, { fill: hi, weight: 600 }).type("1", [0, 2], 50, { fill: dark, weight: 600 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + s * (0.35 + i * 0.36), c = polar(27, a); g.ellipse(c, 5.4, 2.2, { fill: shade(color, -0.24), stroke: dark, width: 0.8 }, a + s * 1.9); } } });
  }, { nudge: -h - r * 0.02, layer: o.layer });
}
/** A boxwood die. o: { at (its center), size, turn, color, floor } Unturned it shows 1 on top, 2 toward you and 3 on the right. Opposite faces add to seven. */
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
const FACES = [[1, [0, 0, 1], [1, 0, 0]], [6, [0, 0, -1], [1, 0, 0]], [2, [0, -1, 0], [1, 0, 0]], [5, [0, 1, 0], [1, 0, 0]], [3, [1, 0, 0], [0, 1, 0]], [4, [-1, 0, 0], [0, 1, 0]]];
export const dieTurn = { 1: [], 2: [["x", -90]], 3: [["y", -90]], 4: [["y", 90]], 5: [["x", 90]], 6: [["x", 180]] }; // the turn that brings a number to the top
export function die(w, look, o = {}) {
  const { at = [0, 0, 0], size: s = 36, turn: t = [], color = look.box, floor = null } = o, g = w.g, d = w.depth(at), box = [[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]];
  if (floor != null) lineShadow(w, look, hull(range(8, (i) => shadowOf(add3(at, turned([i & 1 ? s / 2 : -s / 2, i & 2 ? s / 2 : -s / 2, i & 4 ? s / 2 : -s / 2], t)), floor).slice(0, 2))).map((p) => [...p, floor]), { fill: true, floor });
  w.extrude({ shape: box, h: s, at: add3(at, turned([0, 0, -s / 2], t)), turn: t, color, gloss: 0.12, depth: d, layer: o.layer, width: 1.2 });
  for (const [k, n0, x0] of FACES) { const n = turned(n0, t); if (dot3(n, w.eye) < 0.03) continue; const x = turned(x0, t), y = cross3(n, x); w.decal(add3(at, n, s / 2), x, y, () => { const e = s * 0.44; g.rect(-e, -e, 2 * e, 2 * e, { r: s * 0.13, stroke: shade(color, 0.6), width: 1, alpha: 0.8 }); for (const [a, b] of PIPS[k]) g.circle([a * s * 0.25, b * s * 0.25], s * 0.088, { fill: look.indigo, stroke: look.edge, width: 0.8 }); }, { nudge: -s, layer: o.layer }); }
  return w;
}

// ---- The peg board. A ball falls through rows of pegs and lands in a bin. Every peg can carry a number.
// b: { at: [x, y, z] of the first peg, rows, gap (between pegs), high (length of the bins), number(n, k) (text for peg k of row n, or nothing), foot(k) (text under bin k), peg (radius), upto (how many rows are numbered; fades), r (ball radius) }
// Lay it in a space of its own at pitch 70 to 90. Pegs 58 apart let a ball of radius 9 through.
export const choose = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return Math.round(c); };
const B = (b) => ({ at: [0, 0, 0], rows: 8, gap: 58, high: 290, peg: 17, r: R, ...b });
export const pegAt = (b0, n, k) => { const b = B(b0); return [b.at[0] + (k - n / 2) * b.gap, b.at[1] - n * b.gap * 0.866, b.at[2]]; };
const binTop = (b) => b.at[1] - b.rows * b.gap * 0.866 + b.gap * 0.42;
/** Where ball number j comes to rest in bin k: rows of three, then two. */
export const binAt = (b0, k, j) => { const b = B(b0), n = Math.max(2, Math.floor((b.gap - 4) / (2 * b.r) + 1e-6)), pair = 2 * n - 1, q = Math.floor(j / pair), m = j % pair, odd = m >= n, i = odd ? m - n : m; return [b.at[0] + (k - b.rows / 2) * b.gap + (i - (n - (odd ? 2 : 1)) / 2) * 2 * b.r, binTop(b) - b.high + b.r + (2 * q + (odd ? 1 : 0)) * b.r * 1.732, b.at[2] + b.r]; };
/** The way down for a list of turns (0 left, 1 right), ending as ball number j in its bin. Points in space, for trail3() and path3(). */
export function wayDown(b0, turns, j = 0) {
  const b = B(b0), t = b.peg + b.r, z = b.at[2] + b.r, pts = [[b.at[0], b.at[1] + t + 40, z]]; let k = 0;
  turns.slice(0, b.rows).forEach((s, n) => { const [x, y] = pegAt(b, n, k), d = s ? 1 : -1, q = b.gap / 2; pts.push([x + d * 0.5, y + t, z], [x + d * t * 0.62, y + t * 0.8, z], [x + d * q * 0.97, y + t * 0.18, z]); k += s; });
  const e = binAt(b, k, j), x = b.at[0] + (k - b.rows / 2) * b.gap; pts.push([x, binTop(b) - 8, z], [lerp(x, e[0], 0.6), Math.max(e[1] + 24, lerp(binTop(b), e[1], 0.6)), z], e);
  return through(pts, 5);
}
/** Repeatable coin tosses for ball i: a list of 0s and 1s. */
export const tosses = (i, rows = 8, seed = 0) => range(rows, (n) => (hash(i * 31 + n * 7, seed + n) < 0.5 ? 0 : 1));
export function pegboard(w, look, b0) {
  const b = B(b0), g = w.g, { gap: G, rows, peg, high } = b, [x0, y0, z] = b.at, W = ((rows + 1) * G) / 2 + 5, top = y0 + peg + 62, bot = binTop(b) - high, t = 14, col = look.indigo, dark = alpha(look.edge, 0.42);
  const sh = [[-W - t, bot - 26], [W + t, bot - 26], [W + t, top + t], [-W - t, top + t]].map(([x, y]) => [x + x0, y]); blockShadow(w, look, sh, 34, { at: [0, 0, z - 24], floor: z - 24 });
  w.extrude({ shape: sh, h: 24, at: [0, 0, z - 24], color: look.box, top: col, depth: 9e5, width: 1.2 });
  w.decal([x0, 0, z], [1, 0, 0], [0, -1, 0], () => {
    g.rect(-W, -top, 2 * W, top - bot, { fill: g.linear([-W, -top], [W, -bot], [[0, shade(col, 0.1)], [1, shade(col, -0.1)]]) });
    g.rect(-W, -top, 9, top - bot, { fill: dark }).line(range(26, (i) => { const y = lerp(-top, -bot, hash(i, 1)), x = lerp(-W, W, hash(i, 2)); return [[x, y], [x + 1, Math.min(-bot, y + 60 + 120 * hash(i, 3))]]; }), { stroke: shade(col, 0.3), width: 0.8, alpha: 0.3 });
    for (let n = 0; n < rows; n++) for (let k = 0; k <= n; k++) { const [x, y] = pegAt(b, n, k); g.poly([...range(13, (i) => polar(peg, Math.PI / 2 + (i / 12) * Math.PI, [x - x0, -y])), ...range(13, (i) => polar(peg, -Math.PI / 2 + (i / 12) * Math.PI, [x - x0 + 11, -y]))], { fill: dark }); }
    for (let k = 1; k <= rows; k++) g.rect((k - (rows + 1) / 2) * G, -binTop(b), 11, high, { fill: dark });
  }, { nudge: 8e5 });
  for (let n = 0; n < rows; n++) for (let k = 0; k <= n; k++) {
    const p = pegAt(b, n, k), a = clamp((b.upto ?? 99) - n), text = a > 0 ? b.number?.(n, k) : null; w.cylinder({ at: p, r: peg, h: 15, n: 40, color: b.pegColor ?? look.plaster, rim: 0.12, width: 1.1 });
    if (text != null) w.decal([p[0], p[1], z + 15], [1, 0, 0], [0, -1, 0], () => g.type(String(text), [0, peg * 0.06], peg * (String(text).length > 2 ? 0.92 : 1.16), { fill: look.edge, weight: 600, alpha: a }), { nudge: -8 });
  }
  const slat = (x, y1, y2, wide, h, c) => w.box({ size: [wide, y1 - y2, h], at: [x0 + x, (y1 + y2) / 2, z], color: c, width: 1 });
  for (let k = 1; k <= rows; k++) slat((k - (rows + 1) / 2) * G, binTop(b), bot, 4, 15, look.box);
  slat(-W - t / 2, top + t, bot - 26, t, 20, look.box); slat(W + t / 2, top + t, bot - 26, t, 20, look.box); slat(0, top + t, top, 2 * W, 20, look.box); slat(0, bot, bot - 26, 2 * W, 20, look.box);
  if (b.foot) for (let k = 0; k <= rows; k++) w.decal([x0 + (k - rows / 2) * G, bot - 13, z + 20], [1, 0, 0], [0, -1, 0], () => g.type(String(b.foot(k)), [0, 1], 19, { fill: look.edge, weight: 600 }), { nudge: -1e3 });
  return w;
}

// ---- Walking along a path in space. t from 0 to 1.
const len3 = (pts) => { const out = [0]; for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); return out; };
/** Measure a path once, then ask for places on it: const p = path3(points); p.at(t); p.cut(t0, t1) (the piece between); p.length */
export function path3(pts) {
  const L = len3(pts), all = L.at(-1) || 1, find = (d) => { let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; L[m] <= d ? (a = m) : (b = m); } return a; };
  const at = (t) => { const d = clamp(t) * all, i = find(d), k = clamp((d - L[i]) / (L[i + 1] - L[i] || 1)); return [0, 1, 2].map((j) => lerp(pts[i][j], pts[i + 1][j], k)); };
  return { pts, length: all, at, part: (i) => L[i] / all, cut: (a, b) => { if (b <= a) return []; const i = find(clamp(a) * all), j = find(clamp(b) * all); return [at(a), ...pts.slice(i + 1, j + 1), at(b)]; } };
}
export { along, length, mix };
