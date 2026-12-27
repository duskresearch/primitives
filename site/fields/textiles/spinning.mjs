import { TAU, clamp, hash, lerp, part, phase, rad, range, smooth, spread, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bend, dusk, spindle, yarn } from "./parts.mjs";

// A bundle of short hairs hangs from a cloud of fleece at the top (y < 0) down to the hook of a spindle.
// Each hair keeps its length. Twist turns it into a spiral around the middle, and a pull slides it unless the spiral grips.
const HAIR = 108, SIDE = 118, LOOSE = 23, TIGHT = 6, BREAK = 84, PIVOT = 150, CUT = 74, LAY = rad(-72), SLIP = 172, HOLD = [1.1, 2.7]; // HOLD: the turns between which wool goes from sliding to gripping
const HAIRS = range(760, (i) => ({ c: -128 + (i * HAIR) / SIDE + spread(i, 1) * 2, l: HAIR * (0.8 + 0.4 * hash(i, 2)), a: hash(i, 3) * TAU, q: Math.sqrt(hash(i, 4)), w: hash(i, 5) * TAU, tone: hash(i, 6), size: 0.8 + 0.4 * hash(i, 7) }));
const MARKED = [{ c: 76, l: 112, a: 0.3, q: 1, w: 1, key: "yarn" }, { c: 150, l: 108, a: 3.6, q: 1, w: 2, key: "madder" }, { c: 214, l: 110, a: 1.2, q: 1, w: 4, key: "ochre" }];

/** What the bundle is doing: how wide it is, how far it has slid, and how it is wound at each height. */
function wool({ turns, pull, long }) {
  const tw = smooth(turns / 3.6), slides = 1 - smooth(part(turns, ...HOLD)), slip = slides * smooth(part(pull, 0.08, 1)) * SLIP, give = (1 - slides) * pull * 7, hook = long + slip + give;
  const rate = (turns * TAU) / (hook + 30), wind = (y) => (y > 0 ? rate * y : -rate * 40 * (1 - Math.exp(y / 40)));
  const shift = (c) => slip / (1 + Math.exp((BREAK - c) / 0.5)) + give * clamp(c / long);
  const body = lerp(LOOSE, TIGHT, tw) * (1 - 0.13 * pull * (1 - slides)), bins = new Float64Array(140);
  for (const h of HAIRS) { const y0 = h.c + shift(h.c) - h.l / 2; for (let k = 0; k < 12; k++) { const j = Math.floor((y0 + (h.l * (k + 0.5)) / 12 + 200) / 6); if (j >= 0 && j < 140) bins[j] += h.l / 12 / 6; } }
  for (let p = 0; p < 2; p++) for (let j = 2, a = bins[0], b = bins[1]; j < 138; j++) { const v = (a + b + bins[j] + bins[j + 1] + bins[j + 2]) / 5; a = b; b = bins[j]; bins[j] = v; }
  const dens = (y) => { const f = clamp((y + 200) / 6 - 0.5, 0, 138), j = Math.floor(f); return clamp(lerp(bins[j], bins[j + 1], f - j) / SIDE); };
  const wide = (y) => { const top = y < 30 ? 62 * clamp((30 - y) / 150) ** 1.9 : 0, foot = lerp(1, 0.4, phase(y, hook - 34, hook - 2) * (1 - tw)); return (body * foot) * lerp(0.42, 1, Math.sqrt(slip > 0.5 ? dens(y) : 1)) + top; };
  const slope = Math.atan(body * rate), press = pull * Math.sin(slope) ** 2; // a wound hair under a pull presses inward by its pull times the square of the sine of its slant, over the radius
  return { tw, slides, slip, hook, rate, wind, shift, wide, body, press, crimp: (1 - tw) * (1 - 0.5 * pull) };
}
const strand = (W, h, n = 26) => { const move = W.shift(h.c), out = []; for (let k = 0; k <= n; k++) { const y = h.c + (k / n - 0.5) * h.l + move; if (y > W.hook) break; const r = W.wide(y), q = h.key ? 1 : clamp(h.q + 0.2 * Math.sin(y / 19 + h.w)), a = h.a + W.wind(y); out.push([r * q * Math.cos(a) + W.crimp * (1.0 * Math.sin(y / 6 + h.w) + 1.3 * Math.sin(y / 13 + h.w * 3)), y, q * Math.sin(a)]); } return out; };

// ---- The fleece: locks of wool, each a bunch of hairs that crimp and curl together. They hang in rows, every row over the one below.
const ROWS = 11, LOCK = range(ROWS, (row) => { const y = -112 - row * 20.5, half = 152 * Math.sqrt(Math.max(0.05, 1 - ((y + 206) / 124) ** 2)), n = Math.max(3, Math.round(half / 7.6)); return range(n, (i) => {
  const id = row * 40 + i, f = ((i + 0.5 * (row % 2) + 0.25) / n) * 2 - 1 + spread(id, 41) * 0.05, l = 72 + 22 * hash(id, 44), W = 8 + 3.4 * hash(id, 45), way = hash(id, 42) < 0.5 - 0.4 * f ? 1 : -1, curl = way * (2.4 + 2.2 * hash(id, 49)), ph = hash(id, 47) * TAU, N = 26, axis = [];
  let x = f * half, y1 = y - 22 + 26 * f * f + spread(id, 48) * 9, a = Math.PI / 2 - f * 1.15 - curl * 0.13 + spread(id, 43) * 0.3;
  for (let k = 0; k <= N; k++) { const u = k / N; axis.push([x, y1, a]); a += (curl * 3.1 * u ** 2.1) / N; x += (Math.cos(a) * l) / N; y1 += (Math.sin(a) * l) / N; }
  const line = (f) => axis.map(([x, y, a], k) => { const u = k / N, o = f * W * 1.08 * Math.sqrt(Math.sin(Math.PI * Math.min(0.5, u * 1.5 + 0.004))) * (1 - 0.9 * u ** 2.2) + 0.55 * Math.sin(u * l * 0.8 + ph); return [x - Math.sin(a) * o, y + Math.cos(a) * o]; });
  return { row, z: hash(id, 50), lit: clamp(0.6 - f * 0.2 + (row / (ROWS - 1) - 0.5) * 0.42 + spread(id, 46) * 0.13), root: axis[0], tip: axis[16], rim: [...line(-1), ...line(1).reverse()], hairs: range(6, (j) => line(-0.72 + (1.44 * (j + 0.3 * spread(j, id))) / 5)), shine: line(way * 0.35).slice(5, 20) };
}).sort((a, b) => a.z - b.z); }).flat();
const BACK = range(61, (i) => [132 * Math.cos((i / 60) * TAU), -206 + 100 * Math.sin((i / 60) * TAU)]);
const SHADE = LOCK.filter((k) => k.row < 3 || Math.abs(k.root[0]) > 100).map((k) => k.rim.map(([x, y]) => [x + 7, y + 11])).map((r) => (r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) > 0 ? r : r.reverse()));
const CURL = range(27, (k) => { const u = k / 26; return [-112 + 118 * u, -190 + 25 * Math.sin(u * 5.2 + 0.4) + 1.2 * Math.sin(u * 31), 1]; }); // where the blue hair lies in the fleece

/** The rows from `lo` up to `hi`. Row 0 hangs lowest and lies at the back. */
function fleece(g, look, lo, hi) {
  const c = look.wool, close = g.px < 0.8, [x0, y0, x1, y1] = g.env.view;
  if (!lo) g.poly(SHADE, { fill: look.shadow, alpha: 0.15 }).poly(BACK, { fill: dusk(look, c, 0.36) });
  for (const k of LOCK) {
    const [x, y] = k.root; if (k.row < lo || k.row >= hi || x < x0 - 90 || x > x1 + 90 || y < y0 - 90 || y > y1 + 30) continue; const body = k.lit > 0.5 ? shade(c, (k.lit - 0.5) * 0.5) : dusk(look, c, (0.5 - k.lit) * 0.7);
    g.poly(k.rim, { fill: g.linear(k.root, k.tip, [[0, dusk(look, body, 0.5)], [0.6, dusk(look, body, 0.12)], [1, body]]), stroke: dusk(look, c, 0.85), width: close ? 1.4 : 1 });
    g.line(k.hairs, { stroke: dusk(look, body, 0.4), thick: 0.42, cap: "butt", join: "bevel" }); if (close) g.line(k.shine, { stroke: shade(body, 0.4), thick: 1.1 });
  }
}

// ---- The cut. The lower part of the thread falls away, and the upper part comes nearer and turns its cut end toward the reader.
/** c and s: how far the thread has turned. drop: how far the lower part has fallen. round: 1 once it is near enough to be shaded as a solid. r: half the thickness of a hair in the cut end, out: the cut end's radius, scale: how much nearer the
 *  thread is, thin and rh: half the thickness of the blue hair before and after scaling. The blue hair leaves the thread at height `to` and curves into a loop around the end; wrap: how much of that loop is wound. */
const BEND = 0.8, opened = (s, W) => {
  const k = s.cut, a = rad(64) * smooth(part(k, 0.2, 1)), loose = phase(k, 0.1, 0.5) * (1 - phase(s.grip, 0.5, 1)), r = ((TIGHT * 4.2 ** smooth(part(k, 0.1, 1))) / 11.6) * 0.98, gap = lerp(1, 1.42, loose) * 2 * r * 1.03, out = 5 * gap + r * 1.3, scale = out / 5.95, thin = lerp(0.95, 0.66, phase(k, 0, 0.6)), wrap = phase(k, 0.3, 0.85), rise = (0.5 * BEND * phase(wrap, 0, 0.3)) / W.rate, round = phase(k, 0, 0.25);
  return { c: Math.cos(a), s: Math.sin(a), drop: 112 * k * k, loose, r, gap, out, scale, thin, rh: thin * scale, wrap, rise: rise * scale, to: CUT - rise, round, lift: (y) => lerp(1, lerp(out / scale + thin, W.body + thin, smooth(clamp((CUT - rise - y) / 10))) / W.body, round) };
};
const below = (y) => y > CUT, trim = (pts, low) => { const out = []; pts.forEach((p, i) => { const q = pts[i - 1]; if (q && below(q[1]) !== below(p[1])) { const t = (CUT - q[1]) / (p[1] - q[1]); out.push([lerp(q[0], p[0], t), CUT, lerp(q[2], p[2], t)]); } if (below(p[1]) === low) out.push(p); }); return out; };

/** One marked hair: outline, body and a lit edge. */
function mark(g, look, pts, color, a = 1, r = 0.95, side = 1) {
  if (pts.length < 2 || a < 0.01) return;
  g.line(pts, { stroke: shade(color, -0.62), thick: 2 * r + 1.5 * g.px, alpha: a }).line(pts, { stroke: color, thick: 2 * r, alpha: a }).line(pts.map(([x, y]) => [x - r * 0.32 * side, y - r * 0.22]), { stroke: shade(color, 0.55), thick: r * 0.42, alpha: 0.75 * a });
}
const split = (pts, front, z0 = -0.12) => { const out = []; let cur = []; pts.forEach((p, i) => { if ((p[2] >= z0) === front) { if (!cur.length && i) cur.push(pts[i - 1]); cur.push(p); } else if (cur.length) { out.push(cur); cur = []; } }); if (cur.length > 1) out.push(cur); return out; };

/** half: null for the whole thread, or { low } for one side of the cut. The upper one also carries what opened() gives, and ends() draws the front of its blue hair. */
function bundle(g, look, W, s, view, side, half) {
  const top = half && !half.low, put = !half ? (p) => p : half.low ? (p) => trim(p, true) : (p) => trim(p, false).map(([x, y, z]) => [x, CUT + (y - CUT) * half.c - z * W.wide(y) * half.s, z]), flat = ([x, y]) => (top ? [x, CUT + (y - CUT) * half.c] : [x, y]);
  const slim = top ? lerp(1, 0.91, half.round) : 1; // near by, no hair sticks out past the outline
  const c = look.wool, LV = 6, bins = range(LV * 3, () => []), near = clamp((0.42 - g.px) / 0.25), [, y0, , y1] = view;
  for (const h of HAIRS) {
    const m = h.c + W.shift(h.c); if (h.c - h.l / 2 > s.long || m + h.l / 2 < y0 || m - h.l / 2 > y1 || (half && (half.low ? m + h.l / 2 < CUT : m - h.l / 2 > CUT))) continue;
    const pts = put(top ? strand(W, h, 88).map(([x, y, z]) => [x * slim, y, z * slim]) : strand(W, h, near > 0.3 ? 44 : 26)), t = Math.floor(h.tone * 3); let cur = [], bin = -1;
    pts.forEach((p, i) => { const k = clamp(Math.floor(((p[2] + 1) / 2) * LV), 0, LV - 1) * 3 + t; if (k !== bin) { if (cur.length > 1) bins[bin].push(cur); cur = i ? [pts[i - 1]] : []; bin = k; } cur.push(p); }); if (cur.length > 1) bins[bin].push(cur);
  }
  const shown = MARKED.map((h) => ({ key: h.key, a: h.key === "yarn" ? (s.found < 1 ? 0 : s.blue) : s.relay, pts: put(top ? strand(W, h, 160).filter((p) => p[1] < half.to).map(([x, y, z]) => [x * half.lift(y), y, z * half.lift(y)]) : strand(W, h, 160)) })), z0 = top ? lerp(-0.12, 0.06, half.round) : -0.12;
  const ys = range(70, (i) => lerp(half?.low ? CUT : -60, top ? CUT : W.hook, i / 69)), thin = top ? half.thin : 0.95, firm = phase(W.tw, 0.35, 0.95);
  if (firm > 0.01) { // the dark middle of the thread, seen between its hairs
    const l = ys.filter((y) => y > -34), sides = [1, -1].map((m) => l.map((y) => flat([m * W.wide(y) * 1.03, y]))), fade = (c, a) => g.linear([0, -30], [0, 6], [[0, alpha(c, 0)], [1, alpha(c, a)]]);
    g.with({ alpha: firm }, () => { if (!top) g.poly([...sides[0], ...[...sides[1]].reverse()].map(([x, y]) => [x + 3.3 * side, y + 5]), { fill: fade(look.shadow, 0.2) }); g.line(sides, { stroke: fade(look.edge, 1), width: 2.6 }).poly([...sides[0], ...[...sides[1]].reverse()], { fill: fade(dusk(look, c, 0.55), 1) }); });
  }
  bins.forEach((l, k) => {
    const lv = Math.floor(k / 3), q = lv / (LV - 1);
    if (lv === 2 && k % 3 === 0) shown.forEach((m) => m.a > 0 && split(m.pts, false).forEach((p) => mark(g, look, p, mix(look[m.key], look.shadow, 0.25), m.a * (1 - firm))));
    if (!l.length) return; const col = q < 0.62 ? dusk(look, c, (0.62 - q) * 0.95 + (k % 3) * 0.05) : shade(c, (q - 0.62) * 0.9 - (k % 3) * 0.07);
    g.line(l, { stroke: mix(col, dusk(look, c, 0.8), lerp(0.5, 0.8, near)), thick: 1.14 + 1.1 * g.px, cap: "butt", join: "bevel" }).line(l, { stroke: col, thick: 1.14, join: "bevel" });
    if (near > 0 && q > 0.3) g.line(l.map((p) => p.map(([x, y]) => [x - 0.24 * side, y - 0.14])), { stroke: mix(col, shade(c, 0.7), near * 0.8), thick: 0.26, cap: "butt", join: "bevel" });
  });
  if (top) { const w = W.body, S = look.shadow; g.poly([[-w * 1.03, CUT - 60], [w * 1.03, CUT - 60], [w * 1.03, CUT], [-w * 1.03, CUT]], { fill: g.linear([-w, 0], [w * 1.03, 0], [[0, alpha(S, 0.2)], [0.16, alpha(S, 0.04)], [0.34, alpha(S, 0)], [0.52, alpha(S, 0.06)], [0.8, alpha(S, 0.3)], [1, alpha(S, 0.5)]]), alpha: half.round }); } // near by, its side is shaded round
  if (s.press + s.relay > 0) shown.forEach((m) => m.a > 0 && split(m.pts, false, z0).forEach((p) => mark(g, look, p, look[m.key], m.a * Math.max(s.press * 0.2, s.relay * 0.24) * (top ? Math.max(0, 1 - 1.2 * half.s) : 1), thin, side)));
  if (!top) shown.forEach((m) => m.a > 0 && split(m.pts, true, z0).forEach((p) => mark(g, look, p, look[m.key], m.a, thin, side)));
  if (firm > 0.01) for (const sd of [-1, 1]) for (const k of [0.95, 0.5]) { const l = ys.filter((y) => y > -20); g.poly([...l.map((y) => flat([sd * W.wide(y) * 1.03, y])), ...l.map((y) => flat([sd * W.wide(y) * (1 - 0.3 * k), y])).reverse()], { fill: look.shadow, alpha: firm * (0.14 + 0.06 * sd * side) * (top ? 1 - half.round : 1) }); }
}

/** The blue hair on its way from the fleece into the bundle. */
function hair(g, look, W, s) { const q = strand(W, MARKED[0], 80), w = smooth(s.found); mark(g, look, q.map((p, i) => { const f = (i / (q.length - 1)) * 26, j = Math.min(25, Math.floor(f)), u = f - j; return [lerp(lerp(CURL[j][0], CURL[j + 1][0], u), p[0], w), lerp(lerp(CURL[j][1], CURL[j + 1][1], u), p[1], w)]; }), look.yarn, s.blue, 1.2); }

// ---- The thread cut across: the ends of its hairs, packed closer the harder it is pulled
const ENDS = [[0, 0], ...range(5, (k) => range((k + 1) * 6, (i) => { const n = (k + 1) * 6, a = ((i + 0.37 * k) / n) * TAU; return [(k + 1) * Math.cos(a), (k + 1) * Math.sin(a)]; })).flat()];

/** The shade that the upper part of the cut thread throws on the paper. */
const cast = (g, look, W, T, view) => { const b = W.body * 1.03 * T.scale, w = lerp(b, T.out + 1.7 * T.rh, T.round); g.poly([[-b, CUT], [-b, view[1] - 20], [b, view[1] - 20], [b, CUT], ...range(33, (i) => [w * Math.cos((i / 32) * Math.PI), CUT + w * T.s * Math.sin((i / 32) * Math.PI)])].map(([x, y]) => [x + lerp(3.3, 5.5, T.round), y + lerp(5, 7, T.round)]), { fill: look.shadow, alpha: 0.2 }); };
/** The upper part of the cut thread: its side, its end, and the blue hair wound around that end. T: see opened(). */
function ends(g, look, W, s, T, view) {
  const { r, gap, out, scale, rh } = T, h = MARKED[0], c = look.wool, a0 = h.a + W.wind(T.to);
  const loop = range(161, (i) => { const a = a0 + TAU * 0.84 * T.wrap * (1 - i / 160), e = W.body * scale * T.lift(T.to); return [e * Math.cos(a), CUT - T.rise * clamp((a0 + BEND - a) / BEND) ** 2 * T.c - e * Math.sin(a) * T.s, Math.sin(a)]; });
  const hair = strand(W, h, 160).filter((p) => p[1] < T.to).reverse().map(([x, y, z]) => { const k = T.lift(y) * scale; return [x * k, CUT + (y - CUT) * scale * T.c - z * W.wide(y) * k * T.s, z]; }), path = T.wrap > 0.02 ? [...loop, ...hair] : hair, z0 = lerp(-0.12, 0, T.round);
  const ring = (front) => { // the blue hair is one line, from its loose end around the cut end and up the thread. What lies behind is painted first
    const runs = []; path.forEach((p, i) => { if (p[2] >= z0 === front) (i && path[i - 1][2] >= z0 === front ? runs.at(-1) : runs[runs.push([]) - 1]).push(i); });
    for (const n of runs) {
      const p = n.map((i) => path[i]), on = (a, b) => path.slice(Math.max(0, n[0] - a), n.at(-1) + 1 + b), turns = front && n.at(-1) >= path.length - hair.length && n.at(-1) < path.length - 1, dark = shade(look.yarn, -0.62); if (p.length < 2) continue; // each part runs on a little under or over the next, so that no join shows
      if (!n[0]) g.circle(p[0], rh + 0.75 * g.px, { fill: dark }); g.line(p, { stroke: dark, thick: 2 * rh + 1.5 * g.px, cap: "butt" }); if (!n[0]) g.circle(p[0], rh, { fill: look.yarn }); if (turns) g.circle(p.at(-1), rh, { fill: look.yarn }); // turns: where it goes around the side of the thread
      g.line(on(1, 1), { stroke: look.yarn, thick: 2 * rh, cap: "butt" }).line(on(5, turns ? 0 : 5).map(([x, y]) => [x - rh * 0.32, y - rh * 0.22]), { stroke: mix(look.yarn, shade(look.yarn, 0.55), 0.75), thick: rh * 0.42, cap: "butt" });
    }
  };
  ring(false);
  g.with({ at: [0, CUT], scale }, () => g.with({ at: [0, -CUT] }, () => bundle(g, look, W, s, [view[0], CUT + (view[1] - CUT) / (scale * T.c) - 10, view[2], CUT + 1], 1, { ...T, low: false })));
  if (T.s > 0.02) g.with({ at: [0, CUT], scale: [1, T.s] }, () => {
    g.circle([0, 0], out, { fill: dusk(look, c, 0.86), stroke: look.edge, width: 1.2 });
    ENDS.forEach(([x, y], i) => { const j = T.loose * 0.5 * r, p = [x * gap + spread(i, 61) * j, y * gap + spread(i, 62) * j], q = r * (1.02 + 0.06 * spread(i, 63)), t = 0.12 - ((p[0] + p[1]) / out) * 0.2 + spread(i, 64) * 0.05;
      g.ellipse(p, q * 1.05, q * 0.93, { fill: g.radial([p[0], p[1]], q, [[0, shade(c, 0.35)], [0.72, t > 0 ? shade(c, t * 0.6) : dusk(look, c, -t)], [1, dusk(look, c, 0.3)]], [p[0] - q * 0.3, p[1] - q * 0.35]), stroke: look.edge, width: 1.1 }, spread(i, 65) * 1.5).ellipse(p, q * 0.7, q * 0.64, { stroke: dusk(look, c, 0.4), width: 0.8, alpha: 0.6 }, spread(i, 65) * 1.5); });
  });
  ring(true);
  const grip = phase(s.grip, 0.5, 1); if (grip > 0) for (const b of [0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.9]) { const d = [Math.cos(b * Math.PI), Math.sin(b * Math.PI) * T.s], e = out + 2 * rh + r * 1.6 + 40 * (1 - grip); g.arrow([d[0] * (e + 9), CUT + d[1] * (e + 9)], [d[0] * e, CUT + d[1] * e], { stroke: look.madder, thick: 1.1, alpha: clamp(grip * 3) }); } // they come in from outside and press
}

export default {
  ask: "How do short hairs make a long, strong thread?",
  opening: { turns: 0, pull: 0, long: 170, full: 0.5, blue: 1, found: 1, relay: 0, press: 0, cut: 0, grip: 0, lay: 0 },
  frame: [-120, -60, 240, 240], tall: [-80, -80, 160, 230],
  title: { set: { turns: 3, long: 124, full: 0.8 }, frame: [-175, -272, 350, 550], tall: [-122, -300, 244, 590], room: [0.3, 0, 1, 1] },
  beats: [
    { say: "A fleece is a heap of short hairs. Follow the blue one. It is about as long as your finger.", at: "l", set: { turns: 0, found: 0 }, frame: [-199, -276, 300, 190], room: [0.375, 0, 1.225, 1], tall: [-92, -300, 184, 230] },
    { say: "Comb the hairs side by side and pull. They slide past each other, and the bundle comes apart.", at: "r", set: { pull: 1 }, frame: [-120, 14, 240, 236], tall: [-62, 6, 124, 262] },
    { say: "Hang a spindle from the wool and spin it. The twist runs up, and every hair winds around its neighbors.", at: "l", set: { turns: 3.4 }, frame: [-100, -80, 200, 340], tall: [-90, -110, 180, 400] },
    { say: "Pull the thread. Each wound hair tries to go straight, so it tightens on the hairs inside it, like a string around your finger.", at: "r", set: { turns: 4, pull: 1, press: 1 }, frame: [-26, 64, 52, 34], tall: [-13, 46, 26, 50] },
    { say: "Squeezed this hard, the hairs inside can't slide past each other.", at: "l", set: { turns: 4, pull: 1, press: 1, cut: 1, grip: 1 }, frame: [-46, 28, 92, 84], tall: [-39, -8, 78, 124] },
    { say: "Twist makes each hair grip the next before it ends. The thread can run for miles.", at: "bl", size: "l", set: { turns: 6, long: 272, relay: 1, lay: 1, pull: 0.3, full: 0.9 }, frame: [-76, 104, 152, 95], room: [0, 0, 1, 1], tall: [-32, 72, 64, 152] },
  ],
  play: { say: "Twirl the disk to add twist, then pull the spindle down by its hook. Find the least twist that holds.", at: "l", set: { turns: 0.6, pull: 0, relay: 0, lay: 0, long: 170, full: 0.5 }, frame: [-120, -70, 240, 470], tall: [-90, -70, 180, 470] },
  handles: [
    { key: "turns", min: 0, max: 5, label: "Twist, in turns of the spindle", from: 7, value: (s) => `${Math.round(s.turns * 10) / 10} turns. ${s.turns > HOLD[1] ? "The hairs grip each other" : s.turns > HOLD[0] ? "The hairs grip a little" : "The hairs lie loose"}`, at: (s) => { const W = wool(s), a = s.turns * TAU; return [51 * Math.cos(a), W.hook + 38.8 + 12.4 * Math.sin(a)]; }, drag: (p, s) => { const W = wool(s), a = s.turns * TAU, b = Math.atan2((p[1] - W.hook - 38.8) / 0.243, p[0]), d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return s.turns + d / TAU; } },
    { key: "pull", min: 0, max: 1, label: "Pull on the thread", from: 7, value: (s) => (s.pull < 0.08 ? "No pull yet" : s.turns > HOLD[1] ? "The thread holds" : s.turns > HOLD[0] ? "The wool stretches and gets thinner" : "The hairs slide past each other and the wool comes apart"), at: (s) => [0, wool(s).hook - 6], drag: (p, s) => (p[1] - s.long + 6) / SLIP },
  ],
  draw(g, s, env) {
    const { view: v } = env, W = wool(s), rot = env.tall ? 0 : LAY * phase(s.lay, 0.25, 0.88), mid = [0, PIVOT];
    if (!rot) return this.wool(g, s, env, W, v, 1);
    const seen = [[v[0], v[1]], [v[2], v[1]], [v[2], v[3]], [v[0], v[3]]].map((p) => turn(p, -rot, mid)), X = seen.map((p) => p[0]), Y = seen.map((p) => p[1]); // the page as the turned thread sees it
    g.with({ at: mid, rot }, () => g.with({ at: [0, -PIVOT] }, () => this.wool(g, s, env, W, [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], 1 - 2 * phase(-rot, 0.3, 0.8))));
  },
  wool(g, s, { look }, W, view, side) {
    const high = view[1] < -40, T = s.cut > 0.002 ? opened(s, W) : null, drop = T?.drop ?? 0; if (high) fleece(g, look, 0, 1);
    if (T) { cast(g, look, W, T, view); if (CUT + drop < view[3] + 8) g.with({ at: [0, drop] }, () => bundle(g, look, W, s, [view[0], view[1] - drop, view[2], view[3] - drop], side, { low: true })); ends(g, look, W, s, T, view); } else bundle(g, look, W, s, view, side);
    if (high) fleece(g, look, 1, 9);
    if (s.found < 1) hair(g, look, W, s);
    if (high) fleece(g, look, 9, ROWS);
    if (view[3] > W.hook + drop - 12) { const H = W.hook + drop; spindle(g, look, [0, H], { turn: -s.turns * 360, full: s.full, color: look.wool }); yarn(g, look, bend([[5, H - 7], [22, H + 12], [45, H + 30], [47, H + 42], [38, H + 56], [22, H + 66]]), { r: 4.4, color: look.wool, fuzz: 0 }); }
    const squeeze = s.press * (1 - part(s.cut, 0, 0.16)); if (squeeze > 0.01) { // where the blue hair rounds the side of the thread. The arrows are drawn to the size of its squeeze
      const L = 22 * W.press, h = MARKED[0], n = (y) => (h.a + W.wind(y)) / Math.PI, a = h.c + W.shift(h.c) - h.l / 2, b = a + h.l, back = 16 * (1 - squeeze);
      for (let y = a; y < b; y += 0.2) if (Math.floor(n(y)) !== Math.floor(n(y + 0.2))) { const m = Math.round(n(y)) % 2 ? -1 : 1; g.arrow([m * (W.body + 1.6 + back + L), y], [m * (W.body + 1.6 + back), y], { stroke: look.madder, thick: 1, alpha: clamp(squeeze * 2) }); }
    }
  },
  notes: {
    answer: "Twist does it. In a twisted thread every hair winds around its neighbors in a spiral. When you pull the thread, each spiral tries to straighten and squeezes the hairs inside it. Squeezed hairs can't slide past each other, so a harder pull makes them grip harder, until the hairs themselves break. Each hair holds the next, however long the thread is.",
    meet: [
      ["A cotton ball", "Pull a wisp from it and it comes away with no effort. Roll the wisp between your finger and thumb, then pull again. You have spun a thread."],
      ["The hem of your jeans", "Pick out a loose thread and untwist it between your fingers. It turns back into fluff and pulls apart. The cotton hairs in it are only about 3 cm long."],
      ["A hemp rope", "The fibers are a meter or two long. The rope can run for hundreds of meters, and twist is the only thing joining them."],
      ["A drop spindle", "People made thread with a stick and a round weight for thousands of years before anyone built a spinning wheel."],
    ],
    number: ["40 hairs", "side by side is about as thin as wool thread can be spun. With fewer, there are not enough neighbors to hold on to."],
    wrong: ["The hairs in wool run the whole length of the thread.", "Each one is about as long as your finger. Hundreds of them take turns, and nothing is glued or tied. (Silk and nylon are different. Their hairs can be as long as the thread.)"],
    about: { name: "Spinning (textiles)", wiki: "https://en.wikipedia.org/wiki/Spinning_(textiles)" }, see: ["mechanics/static-friction", "mechanics/capstan"],
  },
};
