// The cloth on the basket weave page: whole, half laid in, seen edge on, and torn. One painter draws all of them, so nothing changes hands between screens.
import { TAU, clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { R, bend, cut, dusk, long, yarn } from "./parts.mjs";

export const COLS = 16, ROWS = 14, G = 14, FR = 26; // threads up and down, threads across, one thread to the next, fringe
export const CUT = 4;       // threads already snipped with scissors
export const BLUE = [4, 5]; // the pair to follow: the first two past the snip
export const SPLIT = 6 * G; // where the cloth is cut to be looked at edge on, along the near side of the blue pair
const S = 0.5, D = 2 * R, SIT = R * 0.95; // S: how wide the tear stands open, sideways for each unit down
const pair = (i) => Math.floor(i / 2), odd = (i) => i % 2 === 1;
/** Where thread i lies: evenly spaced in plain weave (pairs 0), in twos in basket weave (pairs 1). apart 0: each pair sits on one spot, before the second thread comes in. */
const place = (i, pairs, apart) => (pairs ? pair(i) * 2 * G + G + (odd(i) ? 1 : -1) * 6.1 * apart : (i + 0.5) * G);
export const W = (COLS * G) / 2, H = ROWS * G, X = (i, pairs, apart = 1) => place(i, pairs, apart) - W, Y = (j, pairs, apart = 1) => place(j, pairs, apart);
/** +1 where the thread going across is on top. */
const top = (i, j, pairs) => ((pairs ? pair(i) + pair(j) : i + j) % 2 ? -1 : 1);

/** The tear. Each bend grips a thread a little, so a thread pulled by a force T slides by T² / (grip): halve the bends and it slides twice as far
 *  before it breaks. That is how many threads can reach across the gap at once: share. */
export const share = (pairs) => (pairs ? 6 : 3);
export function tear(open, pairs) {
  const n1 = share(pairs), y0 = Y(CUT, pairs) - G * 0.2, full = S * (y0 + n1 * G);
  if (open <= full) { const n = n1 * clamp(open / full); return { slope: open / (y0 + n * G), tip: y0 + n * G, broken: CUT, n, slip: S * n1 * G, full }; }
  const tip = open / S; return { slope: S, tip, broken: CUT + Math.max(0, (tip - y0) / G - n1), n: n1, slip: S * n1 * G, full };
}
/** The pull it takes, counted in threads' worth of strength: every thread across the gap carries its part. */
export const force = (n, pairs) => ((2 / 3) * n ** 1.5 + 0.5 * n ** 0.5) / share(pairs) ** 0.5;
const LIMIT = force(3, 0), GONE = S * (H + 34);
/** How far the plain cloth opens under a pull F. Past the most it can hold, the tear runs all the way down. */
export function plainFor(F) {
  const { full } = tear(0, 0); if (F >= LIMIT) return full + (GONE - full) * phase(F, LIMIT, 4.1);
  let a = 0, b = 3; for (let k = 0; k < 24; k++) { const n = (a + b) / 2; if (force(n, 0) < F) a = n; else b = n; } return (full * a) / 3;
}
export const holds = (F) => F < LIMIT;
/** Height on the page of a thread that lies at y in the whole cloth. */
export const down = (y, T) => (y < T.tip ? T.tip - (T.tip - y) / Math.hypot(1, T.slope) : y);

// ---- Edge on: a thread wraps each cut end it passes, then runs straight to the next one.
const lean = (x0, x1, s0, s1) => (s0 === s1 ? 0 : Math.min(TAU / 4, Math.asin(clamp((2 * D) / (x1 - x0))))); // the straight part tilts until it touches both circles
const ENDS = [0, 1].map((pairs) => { const l = range(COLS, (i) => (pairs ? pair(i) * (27 + D + 0.6) + (odd(i) ? D + 0.6 : 0) : i * 27)), mid = l.at(-1) / 2; return l.map((x) => x - mid); });
export const SHIFT = ENDS[1].at(-1) - ENDS[0].at(-1); // brings the edges of the two cloths into line

const memo = (f, m = new Map()) => (...a) => { const k = a.join(); if (!m.has(k)) { if (m.size > 60) m.clear(); m.set(k, f(...a)); } return m.get(k); };
const endL = (j) => -W - FR + 3 * Math.sin(j * 2.3), endR = (j) => W + FR + 3 * Math.sin(j * 1.9), M = 8;
const along = (w, y) => { let k = 1; while (k < w.ys.length - 1 && w.ys[k] < y) k++; const u = clamp((y - w.ys[k - 1]) / (w.ys[k] - w.ys[k - 1] || 1)); return { s: lerp(w.run[k - 1], w.run[k], u), p: [lerp(w.pts[k - 1][0], w.pts[k][0], u), lerp(w.pts[k - 1][1], w.pts[k][1], u)], dx: w.pts[k][0] - w.pts[k - 1][0], dy: w.pts[k][1] - w.pts[k - 1][1] }; };

/** Every thread of a cloth, with the places where a pale thread comes over. twin: 0 to 1, the second thread of every pair running in. tail: the blue pair runs off across the page.
 *  slide: how far the blue pair has been pulled to the right. open: how far each side of the tear stands from the middle. tilt: 0 seen from the front, 1 edge on. a, b: only these threads across. */
export const layout = memo((pairs, twin, tail, slide, open, tilt, a = 0, b = ROWS) => {
  const apart = phase(twin, 0, 0.3), T = tear(open, pairs), m = T.slope, { tip } = T, co = 1 / Math.hypot(1, m), sp = smooth(tilt), c = Math.cos((tilt * TAU) / 4), s = Math.sin((tilt * TAU) / 4), sec = ENDS[pairs];
  const h = (y) => (!open ? 0 : y < tip - G ? m * (tip - y) : y < tip + G ? (m * (tip + G - y) ** 2) / (4 * G) : 0), V = (y) => (tilt ? SPLIT + (y - SPLIT) * c : open ? down(y, T) : y); // the slant fades out over the last thread or two
  const came = (i, late) => (odd(i) ? smooth(clamp((twin - 0.12 - late - (i / 16) * 0.2) / 0.4)) : 1), there = (i) => twin > 0 || !odd(i), rows = range(b - a, (j) => j + a).filter(there), cast = [];
  const warps = range(COLS).filter(there).map((i) => {
    const x = lerp(X(i, pairs, apart), sec[i], sp), side = X(i, pairs) < 0 ? -1 : 1, y0 = a ? a * G : -FR + 4 * Math.sin(i * 2.1), y1 = b < ROWS ? b * G : H + FR + 3 * Math.sin(i * 1.7), end = lerp(y0, y1, came(i, 0.28)), n = Math.max(1, Math.ceil((end - y0) / 3.5)), pts = [], ys = [], run = [0];
    const knots = [[y0 + 10, 0], ...rows.map((j) => [Y(j, pairs, apart), -top(i, j, pairs) * SIT]), [y1 - 10, 0]];
    for (let k = 0, q = 0; k <= n; k++) { const y = lerp(y0, end, k / n); while (q < knots.length - 2 && knots[q + 1][0] < y) q++; const [ya, za] = knots[q], [yb, zb] = knots[q + 1]; pts.push([x + side * h(y), V(y), lerp(za, zb, smooth(clamp((y - ya) / (yb - ya || 1))))]); ys.push(y); if (k) run.push(run[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); }
    if (end - y0 > 1) cast.push([pts[0], ...pts.filter((_, k) => k % 4 === 0), pts.at(-1)]); return { i, x, side, pts, ys, run, end, on: end - y0 > 1 };
  });
  const weft = (j) => { // one thread across, in one piece or, where it is snipped or snapped, in two
    const y = Y(j, pairs, apart), v = V(y), hh = h(y), blue = BLUE.includes(j), sl = blue ? slide : 0, far = blue ? 31 : 14, xl = lerp(endL(j), sec[0] - far, sp) + sl, xr = lerp(endR(j), sec.at(-1) + far, sp) + sl, snapped = open && j >= CUT && j < T.broken - 1e-6, two = open && (j < CUT || snapped), from = j * 5;
    const path = (x0, x1, list, sag = 0) => { const p = [[x0, v + (sag < 0 ? -sag : 0), 0]]; list.forEach((w, k) => {
      const x = w.x + w.side * hh, up = top(w.i, j, pairs), L = list[k - 1], N = list[k + 1], gl = L ? (x - L.x - L.side * hh) / 2 : 8, gr = N ? (N.x + N.side * hh - x) / 2 : 8, ul = L ? top(L.i, j, pairs) : 0, ur = N ? top(N.i, j, pairs) : 0, a0 = L ? lean(sec[L.i], sec[w.i], ul, up) : 0.5, a1 = N ? lean(sec[w.i], sec[N.i], up, ur) : 0.5;
      for (let q = 0; q <= M; q++) { const t = (q / M) * 2 - 1, zf = SIT * (t < 0 ? lerp((ul + up) / 2, up, smooth(1 + t)) : lerp(up, (up + ur) / 2, smooth(t))), xf = x + t * (t < 0 ? gl : gr), g = tilt ? lerp(-a0, a1, q / M) : 0, zw = up * D * Math.cos(g), X1 = tilt ? lerp(xf, sec[w.i] + D * Math.sin(g), sp) : xf; if (X1 > x0 + 2 && X1 < x1 - 2) p.push([X1, v - lerp(zf, zw, sp) * s, lerp(zf, zw * 0.475, sp)]); }
    }); p.push([x1, v + (sag > 0 ? sag : 0), 0]); return p; };
    if (!two) { const x0 = odd(j) && twin < 1 ? lerp(xr, xl, came(j, 0)) : xl; if (xr - x0 < 2) return []; const p = path(x0, xr, warps); let start = from;
      if (x0 > xl) start = from + (xr - xl) - (xr - x0);
      if (blue && tail && (!odd(j) || twin > 0.61)) { const u = j - BLUE[0], t = bend([[-W - 460, y - 60 + u * 12, 0], [-W - 330, y - 86 + u * 18, 0], [-W - 230, y - 62 + u * 14, 0], [-W - 130, y - 14 + u * 5, 0], [-W - 60, y + 2, 0], [-W - 14, y, 0]], 12), all = long(t); let left = all * tail * (odd(j) ? smooth(clamp((twin - 0.6) / 0.34)) : 1), k = t.length - 1; while (k > 0 && left > 0) { left -= Math.hypot(t[k][0] - t[k - 1][0], t[k][1] - t[k - 1][1]); k--; } const q = [...t.slice(k), ...p.filter((o) => o[0] > -W - 8)]; if (t[k][0] < x0) return [{ j, blue, pts: q, start: from - long(q), x0: t[k][0], x1: xr }]; }
      return [{ j, blue, pts: p, start: blue && tail ? from - long(p) : start, x0, x1: xr }]; }
    const free = snapped ? T.slip : 0, off = hh - free, L = snapped ? T.slip * (0.9 + 0.1 * Math.sin(j * 2.7)) : 5 + 2 * Math.sin(j * 3.1), e = Math.max(hh - L, 0.4), sag = clamp((hh - e) / 12) * (snapped ? 5 : 0.6), l = path(xl - off, -e, warps.filter((w) => w.side < 0), sag), r = path(e, xr + off, warps.filter((w) => w.side > 0), -sag);
    return [{ j, blue, pts: l, start: from, x0: xl - off, x1: -e }, { j, blue, pts: r, start: from + (xr - xl) - long(r), x0: e, x1: xr + off }];
  };
  const sets = []; for (const j of rows) { const k = pairs ? pair(j) : j; if (sets.at(-1)?.k === k) sets.at(-1).rows.push(j); else sets.push({ k, rows: [j] }); }
  const dark = [[], [], []], pale = [[], []], squash = (y) => (open && y < tip ? co : 1);
  const groups = sets.map((q, n) => {
    const y0 = Y(q.rows[0], pairs, apart), y1 = Y(q.rows.at(-1), pairs, apart), up = sets[n - 1], low = sets[n + 1], from = up ? Y(up.rows.at(-1), pairs, apart) + (R + 0.75) / squash(y0) : Math.max(a * G, y0 - G * 0.95), to = low ? Y(low.rows[0], pairs, apart) - (R - 1.6) / squash(y1) : Math.min(b < ROWS ? b * G : 1e9, y1 + G * 0.95);
    const wefts = q.rows.flatMap(weft); wefts.forEach((w) => cast.push([w.pts[0], ...w.pts.filter((_, k) => k % 5 === 0), w.pts.at(-1)]));
    const over = warps.filter((w) => w.on && top(w.i, q.rows[0], pairs) < 0 && w.end > y0), bits = [], clip = [], band = (w, ya, yb, grow = 0.9) => { const l = [], r = []; for (let k = 0; k <= 4; k++) { const { p, dx, dy } = along(w, lerp(ya, yb, k / 4)), half = (R + grow) * Math.hypot(1, dy > 0.01 ? dx / dy : 0); l.push([p[0] - half, p[1]]); r.push([p[0] + half, p[1]]); } return [...l, ...r.reverse()]; };
    for (const w of over) {
      const z = Math.min(to, w.end); if (z - from < 0.5) continue; bits.push({ w, from: along(w, from).s - 2, to: along(w, z).s + 2 }); clip.push(band(w, from, z)); const e = to - 1.6; if (up) [6, 4, 2].forEach((d, k) => dark[k].push(band(w, from - 0.7, Math.min(z, from - 0.7 + d), 0))); if (low && z === to) [3.2, 1.5].forEach((d, k) => pale[k].push(band(w, e - d, e, 0))); // it dips under its neighbors at both ends
      const near = warps.filter((o) => o.on && Math.abs(pair(o.i) - pair(w.i)) <= 1);
      for (const j of q.rows) { const y = Y(j, pairs, apart), { p, dx, dy } = along(w, y), half = (R + 0.4) * Math.hypot(1, dy > 0.01 ? dx / dy : 0), k = R, lying = (x) => wefts.some((t) => t.j === j && x > t.x0 + 1 && x < t.x1 - 1), next = near.find((o) => o.i > w.i), last = near.filter((o) => o.i < w.i).at(-1), tip = dy > 0.01 ? (k * dx) / dy : 0, box = (x0, x1) => [[x0 - tip, p[1] - k], [x1 - tip, p[1] - k], [x1 + tip, p[1] + k], [x0 + tip, p[1] + k]];
        if ((!next || top(next.i, j, pairs) > 0) && lying(p[0] + half + 4)) [6, 4, 2].forEach((d, k) => dark[k].push(box(p[0] + half, p[0] + half + d))); if ((!last || top(last.i, j, pairs) > 0) && lying(p[0] - half - 3)) [3.2, 1.5].forEach((d, k) => pale[k].push(box(p[0] - half - d, p[0] - half))); } // the shade it throws on the threads under it, longer on the side away from the light
    }
    return { wefts, bits, clip };
  });
  return { warps, groups, cast, dark, pale, tilt, sp, s, caps: b < ROWS && tilt > 0 ? warps.map((w) => [w.x, SPLIT]) : [], end: groups.at(-1)?.wefts.at(-1)?.pts.at(-1) };
});

export function cloth(g, look, L, blue = BLUE) {
  const linen = dusk(look, look.linen, 0.1 + 0.2 * L.sp), flat = 1 - clamp(L.tilt * 1.6), short = L.warps[0].run.at(-1) < 1.5;
  g.with({ at: [4, 6] }, () => g.line(L.cast, { stroke: look.shadow, thick: 12.4, alpha: 0.24, cap: "butt" }));
  if (!short) for (const w of L.warps) if (w.on) yarn(g, look, w.pts, { color: look.wool, start: w.i * 4 });
  for (const q of L.groups) {
    for (const t of q.wefts) yarn(g, look, t.pts, { color: t.blue && blue.includes(t.j) ? look.yarn : linen, start: t.start });
    if (q.bits.length && !short) g.with({ clip: q.clip }, () => { for (const { w, from, to } of q.bits) yarn(g, look, w.pts, { color: look.wool, start: w.i * 4, from, to, fuzz: 0 }); });
  }
  if (flat > 0) { L.dark.forEach((p, k) => g.poly(p, { fill: look.shadow, alpha: [0.1, 0.11, 0.14][k] * flat })); L.pale.forEach((p, k) => g.poly(p, { fill: look.shadow, alpha: [0.08, 0.1][k] * flat })); }
  for (const c of L.caps) g.with({ at: c, scale: [1, Math.max(0.03, L.s)] }, () => cut(g, look, [0, 0], R, look.wool));
}

// ---- Two clothes pegs pull the flaps apart. The arrows are as long as the pull.
export const PEG = 60, grip = (open, T) => [PEG + open, down(8, T) - 78];
export function pegs(g, look, open, T, F, lift = 0, aside = 0) {
  const W0 = look.wood; for (const m of [-1, 1]) {
    const x = m * (PEG + open + aside), y = down(8, T) - lift;
    g.poly([[x - 5, y - 84], [x + 12, y - 84], [x + 13, y + 8], [x - 1, y + 8]], { fill: look.shadow, alpha: 0.2 });
    const body = [[x - 8, y - 88], [x - 9, y - 40], [x - 7, y], [x - 5, y + 3], [x + 5, y + 3], [x + 7, y], [x + 9, y - 40], [x + 8, y - 88], [x + 6, y - 91], [x - 6, y - 91]];
    g.poly(body, { fill: g.linear([x - 9, 0], [x + 9, 0], [[0, shade(W0, 0.3)], [0.35, shade(W0, 0.12)], [0.8, W0], [1, shade(W0, -0.3)]]) });
    g.line(range(4, (i) => range(9, (j) => [x - 5.4 + i * 3.6 + 0.6 * Math.sin(j * 0.8 + i * 2 + m), y - 88 + j * 11])), { stroke: shade(W0, -0.4), width: 0.8, alpha: 0.5 });
    g.poly(body, { stroke: look.edge, width: 1.3 });
    for (const v of [-3.4, 0, 3.4]) { const w = [[x - 9.6, y - 38 + v + 1], [x + 9.6, y - 38 + v - 1]]; g.line(w, { stroke: look.edge, thick: 3.4 }).line(w, { stroke: look.steel, thick: 2.2 }).line(w.map(([a, b]) => [a, b - 0.5]), { stroke: shade(look.steel, 0.8), thick: 0.6 }); }
    if (F > 0.05) g.arrow([x + m * (13 - 20 * F), y - 101], [x + m * 13, y - 101], { stroke: look.madder, thick: 5 });
  }
}
