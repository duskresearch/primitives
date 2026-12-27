// A fast way to draw hundreds of knitted stitches at once, in the same look as yarn() in parts.mjs. Used by rib and ladder.
// Every yarn is cut into short pieces, pieces hidden behind nearer yarn are dropped, the rest are sorted into layers by depth, and each layer is painted in a few strokes.
import { clamp, hash, lerp, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, dusk } from "./parts.mjs";
import { ropes } from "./_rope.mjs";

const curve = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const SP = R * 3, HALF = R * 4.5; // one ply along the yarn, half a turn
/** list: [{ pts: [[x, y, z], ...], color, tone(i) -> -1 to 1 (light at point i of pts, optional), start (length of yarn before it), over (0 or 1, breaks ties) }].
 *  o: { r, step (depth of a layer), shadow (height above the page), eye: [x, y, distance] (looks from that far above the point [x, y]: far things get smaller),
 *  view (what can be seen, when it is drawn turned), turn (how far it is turned, so the light stays put), quick (on the move: 1 longer pieces, 2 for slow machines also flat, without the shine and the shade along each yarn) } */
export function strands(g, look, list, o = {}) {
  const round = o.plain || o.quick > 1 ? 0 : smooth((R / g.px - 12) / 2.4);
  if (round > 0) { // the nearest rows are drawn round, and those far down a tube the fast way. On the way in, one look fades into the other
    if (round < 1) strands(g, look, list, { ...o, plain: true });
    return g.with({ alpha: round }, () => {
      if (!o.eye) return close(g, look, list, o); let z = -1e9; for (const y of list) z = Math.max(z, y.pts[0][2]); z -= 60 * Math.max(1, (o.eye[2] / 1800) ** 2); const far = list.filter((y) => y.pts[0][2] < z); // the weaker the perspective, the deeper the round ones go
      if (far.length && round === 1) strands(g, look, far, { ...o, plain: true }); return close(g, look, list.filter((y) => y.pts[0][2] >= z), { ...o, shadow: 0 });
    });
  }
  const E = o.eye, near = E ? (z) => E[2] / (E[2] - z) : () => 1;
  const r = o.r ?? R, deep = o.step ?? 5, px = g.px, q = r / px, v = o.view ?? g.env.view, LA = -2.094 - (o.turn ?? 0), LX = Math.cos(LA), LY = Math.sin(LA), h = (q > 16 ? 3 : q > 9 ? 4.5 : 6) * (o.quick ? 1.7 : 1), m = r * 5, rough = o.quick > 1, STEPS = rough ? 4 : q > 12 ? 40 : 7, ext = q > 12 ? 0.3 : 0.35, out = (p) => p[0] < v[0] - m || p[0] > v[2] + m || p[1] < v[1] - m || p[1] > v[3] + m, bits = [], yarns = [];
  for (const y of list) {
    const P = E ? y.pts.map((p) => { const k = near(p[2]); return [E[0] + (p[0] - E[0]) * k, E[1] + (p[1] - E[1]) * k, p[2]]; }) : y.pts, n = P.length, base = y.start ?? 0; if (P.every(out)) continue;
    const run = [0]; for (let i = 1; i < n; i++) run.push(run[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = run[n - 1]; if (L < 0.01) continue;
    const N = Math.max(3, Math.ceil(L / h)), S = [], T = []; for (let i = 0, k = 1; i <= N; i++) { const s = (L * i) / N; while (k < n - 1 && run[k] < s) k++; const u = clamp((s - run[k - 1]) / (run[k] - run[k - 1] || 1)), a = P[k - 1], b = P[k]; if (q > 5) { const A = P[Math.max(0, k - 2)], B = P[Math.min(n - 1, k + 1)]; S.push([0, 1, 2].map((d) => curve(k > 1 ? A[d] : 2 * a[d] - b[d], a[d], b[d], k < n - 1 ? B[d] : 2 * b[d] - a[d], u))); } else S.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]); T.push(y.tone ? Math.round(clamp(y.tone(k - 1 + u), -1, 1) * STEPS) / STEPS : 0); }
    const nx = [], ny = []; for (let i = 0; i <= N; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; nx.push(-dy / l); ny.push(dx / l); }
    const Y = { y, S, T, nx, ny, N, L, base, hh: L / N, color: y.color, over: y.over ?? 0, shown: new Uint8Array(N + 2), at: [], off(f, k) { const i = Math.min(N - 1, Math.max(0, Math.floor(f))), u = clamp(f, 0, N) - i, a = S[i], b = S[i + 1]; return [a[0] + (b[0] - a[0]) * u + lerp(nx[i], nx[i + 1], u) * k, a[1] + (b[1] - a[1]) * u + lerp(ny[i], ny[i + 1], u) * k]; } };
    yarns.push(Y); for (let i = 0; i < N; i += 2) { const c = Math.min(N, i + 1); if (!out(S[c])) bits.push({ Y, i, c, e: Math.min(N, i + 2), z: S[c][2] }); }
  }
  // from the front to the back: drop whatever nearer yarn covers
  bits.sort((a, b) => b.z - a.z); const cell = r * 0.42, gx = v[0] - m, gy = v[1] - m, wide = Math.ceil((v[2] - v[0] + 2 * m) / cell) + 1, high = Math.ceil((v[3] - v[1] + 2 * m) / cell) + 1, grid = new Uint8Array(wide * high), reach = (0.72 * r) / cell, wait = []; let next = 0;
  const cover = (p) => { const x = (p[0] - gx) / cell, y = (p[1] - gy) / cell; for (let i = Math.max(0, Math.floor(x - reach)); i <= x + reach && i < wide; i++) for (let j = Math.max(0, Math.floor(y - reach)); j <= y + reach && j < high; j++) if ((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 < reach * reach) grid[j * wide + i] = 1; };
  const seen = (Y, j, k) => { const x = Math.floor((Y.S[j][0] + Y.nx[j] * k * r - gx) / cell), y = Math.floor((Y.S[j][1] + Y.ny[j] * k * r - gy) / cell); return x >= 0 && y >= 0 && x < wide && y < high && !grid[y * wide + x]; };
  for (const b of bits) {
    while (next < wait.length && wait[next].z > b.z + r * 0.9) { const w = wait[next++]; cover(w.Y.S[w.i]); cover(w.Y.S[w.c]); }
    const { Y, i, c, e } = b; if (seen(Y, c, -1.1) || seen(Y, c, 1.1) || seen(Y, c, -0.4) || seen(Y, c, 0.4) || seen(Y, i, -1.1) || seen(Y, i, 1.1) || seen(Y, i, -0.4) || seen(Y, i, 0.4) || seen(Y, e, -1.1) || seen(Y, e, 1.1) || seen(Y, e, -0.4) || seen(Y, e, 0.4)) { Y.shown[i] = Y.shown[i + 1] = 1; wait.push(b); } else b.gone = true;
  }
  const layers = new Map(), put = (map, k, line) => { const a = map.get(k); a ? a.push(line) : map.set(k, [line]); }, layer = (z, over) => { const k = Math.round(z / deep + over * 0.5); let l = layers.get(k); if (!l) layers.set(k, (l = { k, all: [], body: new Map(), dots: [], disc: new Map(), dark: [], seam: new Map(), shine: new Map(), hair: new Map() })); return l; };
  for (const b of bits) (b.Y.bits ??= []).push(b);
  let run = null, side = 0; const flush = () => { // the dark side of the yarn, one long shape for each stretch
    if (run && run.at.some((p) => p[1] > 0.1)) { const { Y, l, sd, at } = run, out = at.map(([j]) => Y.off(j, sd * r * 1.02)); for (const m of q > 12 ? [0.95, 0.62, 0.34] : [0.72]) l.dark.push([...out, ...at.map(([j, w]) => Y.off(j, sd * r * (1.02 - m * w))).reverse()]); } run = null; };
  for (const Y of yarns) { let cur = null, all = null, body = null, was = null, to = -1; for (const { i, c, e, z, gone } of (Y.bits ?? []).sort((a, b) => a.i - b.i)) { // pieces that follow each other in one layer are drawn as one line
    if (gone) { cur = null; flush(); continue; } const { S, T, nx, ny, N, off } = Y, l = layer(z, Y.over), f = nx[c] * LX + ny[c] * LY, i0 = i - (i ? ext : 0), e0 = e + (e < N ? ext : 0), tone = Y.color + "|" + T[c];
    Y.at[i] = Y.at[i + 1] = l; const fl = Math.hypot(S[e][0] - S[i][0], S[e][1] - S[i][1]); if (Math.abs(S[e][2] - S[i][2]) > fl * 2 || fl < r * 0.4) { const d = [S[c], [S[c][0] + 0.01, S[c][1]]]; l.dots.push(d); put(l.disc, tone, d); cur = null; flush(); continue; } // seen end on
    const more = cur === l && to === i, end = off(e0, 0); if (more) { all[all.length - 1] = S[i]; all.push(S[c], end); } else { all = [off(i0, 0), S[c], end]; l.all.push(all); }
    if (more && was === tone) { body[body.length - 1] = S[i]; body.push(S[c], end); } else { body = [off(i0, 0), S[c], end]; put(l.body, tone, body); } cur = l; was = tone; to = e;
    if (q > 1.6 && !rough) { const sd = f > 0 ? -1 : 1, edge = (j) => Math.max(0, -sd * (nx[j] * LX + ny[j] * LY)), go = more && side === sd; if (!go) flush(); if (!run) { run = { Y, l, sd, at: [[i0, edge(i)]] }; } run.at.push([c, edge(c)], [e, edge(e)]); side = sd; run.end = e0; }
  } flush(); }
  if (q > 1.3) for (const Y of yarns) for (let { S, T, nx, ny, N, L, base, hh, off } = Y, k = Math.ceil((base - HALF) / SP); k * SP < base + L; k++) { // the plies
    const s0 = k * SP - base, at = (f) => clamp(Math.round((s0 + HALF * f) / hh), 0, N), i = at(0.5); if (!Y.shown[i]) continue;
    const mark = (kind, d, a, b, n, w = 0.95) => { // each bit of a mark goes into the layer of the yarn under it
      let cur = null, was = null, last = null; for (let j = 0; j <= n; j++) { const ph = lerp(a, b, j / n), s = s0 + d + (HALF * ph) / Math.PI; if (s < -0.01 || s > L + 0.01) { cur = last = null; continue; } const f = s / hh, p = off(f, -r * w * Math.cos(ph)), k = clamp(Math.round(f), 0, N); if (last) { const l = Y.at[Math.min(N - 1, Math.floor(f - 1e-6))]; if (!l) { cur = null; } else { if (l !== was || !cur) { cur = [last]; put(l[kind], Y.color + "|" + (q > 12 && !rough ? T[k] : T[k] < -0.3 ? -0.45 : 0), cur); was = l; } cur.push(p); } } last = p; } };
    mark("seam", 0, 0.14, Math.PI - 0.14, rough ? 3 : q > 13 ? 10 : 5);
    if (q > 3 && !rough) { const f = nx[i] * LX + ny[i] * LY, c0 = Math.acos(clamp(-f * 0.42, -1, 1)); mark("shine", SP / 2, c0 - 0.6, c0 + 0.6, q > 13 ? 6 : 3); }
    if (q > 17 && !rough) for (const f of [0.18, 0.34, 0.66, 0.82]) { const j = hash(k * 7 + f * 100, 3); mark("hair", f * SP, 0.25 + j * 0.5, 2.5 + j * 0.5, 10, 0.97); }
  }
  const color = (key, k = 0) => { const [c, t] = key.split("|"), b = +t < 0 ? dusk(look, c, -t) : shade(c, +t); return k < 0 ? dusk(look, b, -k) : k > 0 ? shade(b, k) : b; };
  const sorted = [...layers.values()].sort((a, b) => a.k - b.k), rim = clamp(q * 0.22, 1, 2.6);
  if (o.shadow) { const d = [o.shadow * 0.55, o.shadow * 0.85], all = []; for (const l of sorted) for (const p of l.all) all.push(p.map((a) => [a[0] + d[0], a[1] + d[1]])); g.line(all, { stroke: look.shadow, thick: r * 2.5, alpha: 0.2, cap: "butt", join: "bevel" }); }
  for (const l of sorted) {
    if (q > 2 && o.soft !== false && l.all.length) g.line(l.all, { stroke: look.shadow, thick: r * 3.1, alpha: 0.17, cap: "butt", join: "bevel" });
    const [first] = l.body.keys(); if (l.all.length) g.line(l.all, { stroke: mix(look.edge, first.split("|")[0], 0.2), thick: 2 * r + 2 * rim * px, cap: "butt", join: "bevel" });
    for (const [c, p] of l.body) g.line(p, { stroke: color(c), thick: 2 * r, cap: "butt", join: "bevel" });
    if (l.dots.length) { g.line(l.dots, { stroke: look.edge, thick: 2 * r + 2 * rim * px }); for (const [c, p] of l.disc) g.line(p, { stroke: color(c), thick: 2 * r }); }
    if (l.dark.length) g.poly(l.dark, { fill: look.shadow, alpha: q > 12 ? 0.15 : 0.24 });
    for (const [c, p] of l.hair) g.line(p, { stroke: color(c, -0.35), thick: r * 0.05, alpha: 0.5 });
    for (const [c, p] of l.seam) g.line(p, { stroke: color(c, -0.62), thick: Math.max(r * 0.09, px * 0.75), alpha: 0.9, cap: "butt", join: "bevel" });
    for (const [c, p] of l.shine) g.line(p, { stroke: color(c, 0.5), thick: r * 0.2, alpha: 0.62, cap: "butt", join: "bevel" });
  }
}

const winds = new WeakMap(), runs = new WeakMap();
/** Seen close up, each yarn is drawn round, with every strand winding along it. Only the stretches on the page are worked out. */
function close(g, look, list, o) {
  const E = o.eye, seen = o.view ?? g.env.view, Q = 40, v = [Math.floor(seen[0] / Q) * Q, Math.floor(seen[1] / Q) * Q, Math.ceil(seen[2] / Q) * Q, Math.ceil(seen[3] / Q) * Q], m = R * 3, out = [], key = [list.length, ...v, ...(E ?? [])].join(); if (!list.length) return g;
  const old = runs.get(list[0].pts); if (old?.key === key) return ropes(g, look, old.out, { shadow: o.shadow, many: true });
  for (const y of list) {
    let W = winds.get(y.pts); if (!W) { // how the winding turns along the whole yarn, so it stays put when the page moves
      const P = y.pts, n = P.length, run = [0], F = []; let f = null; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1; t.forEach((e, d) => { t[d] = e / l; }); f ??= Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]; const k = f[0] * t[0] + f[1] * t[1] + f[2] * t[2], q = [f[0] - k * t[0], f[1] - k * t[1], f[2] - k * t[2]], w = Math.hypot(...q) || 1; f = q.map((e) => e / w); F.push(f); if (i) run.push(run[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); }
      winds.set(y.pts, (W = { run, F })); }
    const P = E ? y.pts.map((p) => { const k = E[2] / (E[2] - p[2]); return [E[0] + (p[0] - E[0]) * k, E[1] + (p[1] - E[1]) * k, p[2]]; }) : y.pts, n = P.length, on = P.map((p) => p[0] > v[0] - m && p[0] < v[2] + m && p[1] > v[1] - m && p[1] < v[3] + m);
    for (let i = 0; i < n; i++) { if (!on[i] && !on[i + 1]) continue; let j = i; while (j < n - 1 && (on[j] || on[j + 1])) j++; if (j === i) continue;
      const pts = [], at = [], lift = (y.over ?? 0) * 2; for (let k = i; k < j; k++) { const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(n - 1, k + 2)]; for (let u = 0; u < 4; u++) { pts.push([0, 1, 2].map((e) => curve(a[e], b[e], c[e], d[e], u / 4) + (e === 2 ? lift : 0))); at.push(k + u / 4); } } pts.push([P[j][0], P[j][1], P[j][2] + lift]); at.push(j);
      const run = [0]; for (let k = 1; k < pts.length; k++) run.push(run[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2])); let q = 0;
      const tone = y.tone && ((s) => { if (run[q] > s) q = 0; while (q < run.length - 2 && run[q + 1] < s) q++; return y.tone(at[q] + (at[q + 1] - at[q]) * clamp((s - run[q]) / (run[q + 1] - run[q] || 1))); });
      out.push({ pts, color: y.color, tone, first: W.F[i], start: (y.start ?? 0) + W.run[i] }); i = j; }
  }
  runs.set(list[0].pts, { key, out }); return ropes(g, look, out, { shadow: o.shadow, many: true });
}
