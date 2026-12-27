// Three sizes of the same wool: a sweater, its loops, and one hair with scales squeezed between its neighbors.
import { TAU, clamp, hash, lerp, mod, phase, range, smooth, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { R, dusk, knit, yarns } from "./parts.mjs";

// ---- One hair. It lies along x, its tip to the right. Every scale is a ramp that rises to a free edge and drops off it.
export const H = 34, P = 40, GAP = 2 * P; // half its thickness, from one scale to the next, from one neighbor to the next
export const step = (lift) => lerp(3.4, 9.5, lift);
/** How far the surface is from the middle of the hair, `d` after an edge. */
const ramp = (d, h) => H - h * (1 - mod(d, P) / P);
/** Where the middle of a neighbor rests, `d` after an edge: it touches the ramp or the corner of an edge, whichever holds it higher. */
export function rest(d, h) { let y = 0; for (let x = -H; x <= H; x += 1) y = Math.max(y, ramp(d + x, h) + Math.sqrt(H * H - x * x)); return y; }
/** How far after an edge a neighbor sits when the edge has caught it. */
export function caught(h) { let d = 1; for (let i = 0; i < 40; i++) d = Math.sqrt(Math.max(0, H * H - (H - h * (1 - d / P)) ** 2)); return d; }
/** Rub the neighbors above to `to`. Moving toward the root they hook the edges and take the hair along. Moving back they ride over, and the neighbors below hold the hair. */
export function rubbed(from, to, crept) {
  const d = to - from; if (d > 0) return Math.max(Math.floor(crept / P + 1e-6) * P, crept - Math.min(d, 6));
  const m = mod(from + crept, P), slack = m < 1e-3 || P - m < 1e-3 ? 0 : m; /* right at an edge there is none, on whichever side of it the sum falls */ return crept + Math.max(0, -d - slack);
}
const STROKES = (() => { const out = [[0, 0]]; let u = 0, c = 0; for (let i = 1; i <= 360; i++) { const v = -62 * Math.sin((i / 120) * TAU); c = rubbed(u, v, c); u = v; out.push([u, c]); } return out; })();
/** After n strokes: where the neighbors above are, and how far the hair has gone. */
export const washed = (n) => { const f = clamp(n, 0, 3) * 120, i = Math.min(359, Math.floor(f)), t = f - i; return [0, 1].map((k) => lerp(STROKES[i][k], STROKES[i + 1][k], t)); };

const lip = (k, y) => { const v = y / H; return (7 + 4 * spread(k, 3)) * (1 - v * v) + (1 - v * v) * (5 * Math.sin(v * 2.6 + hash(k, 4) * TAU) + 2.2 * Math.sin(v * 7 + hash(k, 5) * TAU)); };
/** crept moves it to the left, h is the height of a step. o: { color, view (what can be seen, if that is less than the page), pad (drawn this far past the page) } */
export function hair(g, look, crept, h, o = {}) {
  const pad = o.pad ?? 0, [l0, , l1] = o.view ?? g.env.view, x0 = l0 - pad, x1 = l1 + pad, c = o.color ?? look.yarn, lo = Math.floor((x0 - 30 + crept) / P), hi = Math.ceil((x1 + 40 + crept) / P), ys = range(23, (i) => lerp(-1, 1, i / 22));
  for (const [d, a] of [[4, 0.12], [8, 0.08], [12, 0.05]]) g.rect(x0 - 40, 0, x1 - x0 + 80, H + d, { fill: look.shadow, alpha: a });
  for (let k = hi; k >= lo; k--) { // from the tip back to the root, so every scale lies over the one after it
    const e = k * P - crept, a = e - P - 4, edge = ys.map((v) => [e + lip(k, v * H), v * H]), ring = [[a, -(H - h * 1.1)], ...edge, [a, H - h * 1.1]], b = mod(k, 11) === 4 ? look.ochre : c; /* one scale in eleven is dyed, to follow by eye */
    const old = ys.map((v) => [e - P + lip(k - 1, v * H), v * (H - h)]);
    g.poly(ring, { fill: g.linear([0, -H], [0, H], [[0, shade(b, 0.02)], [0.24, shade(b, 0.34)], [0.55, b], [0.86, shade(b, -0.34)], [1, shade(b, -0.2)]]) });
    g.with({ clip: ring }, () => {
      for (const w of SOFT) g.poly([...old.map(([x, y]) => [x - 2, y]), ...[...old].reverse().map(([x, y]) => [x + (5 + h * 1.7) * w, y])], { fill: shade(b, -0.82), alpha: 0.085 });
      g.line(range(11, (i) => { const v = -0.92 + (i / 10) * 1.84 + 0.05 * spread(k * 13 + i, 6), s = e - P + 8 + 9 * hash(k * 13 + i, 7), l = P * (0.5 + 0.5 * hash(k * 13 + i, 8)); return range(5, (j) => [s + (l * j) / 4, v * (H - 2) + 0.6 * Math.sin(j + i)]); }), { stroke: i2(b), width: 1, alpha: 0.4 });
      if (hash(k, 9) < 0.8) { // a smaller scale lying on this one
        const y0 = lerp(-0.86, 0.1, hash(k, 10)) * H, y1 = y0 + H * (0.62 + 0.42 * hash(k, 11)), far = P * (0.42 + 0.26 * hash(k, 12)), tongue = range(15, (i) => { const v = i / 14; return [e - P + far * Math.sin(Math.PI * v) ** 0.42 + 2 * Math.sin(v * 9 + k), lerp(y0, y1, v)]; }), up = [[e - P - 6, y0], ...tongue, [e - P - 6, y1]];
        for (const [d, al] of [[5, 0.12], [3, 0.16], [1.4, 0.26]]) g.poly(up.map(([x, y]) => [x + d, y + d * 0.5]), { fill: shade(b, -0.82), alpha: al });
        g.poly(up, { fill: g.linear([0, -H], [0, H], [[0, shade(b, 0.08)], [0.24, shade(b, 0.4)], [0.55, shade(b, 0.07)], [0.86, shade(b, -0.28)], [1, shade(b, -0.16)]]) }).line(tongue, { stroke: shade(b, -0.7), width: 1.3 }).line(tongue.slice(1, -1).map(([x, y]) => [x - 1.6, y]), { stroke: shade(b, 0.62), thick: 1.1, alpha: 0.6 });
        for (const [w, al] of [[0.46, 0.2], [0.2, 0.3]]) g.poly([...old.map(([x, y]) => [x - 2, y]), ...[...old].reverse().map(([x, y]) => [x + (5 + h * 1.7) * w, y])], { fill: shade(b, -0.82), alpha: al });
      }
      g.line(edge.map(([x, y]) => [x - 2.1, y * 0.985]), { stroke: shade(b, 0.62), thick: 1.5, alpha: 0.75 });
    });
    g.line(edge, { stroke: shade(b, -0.7), width: 1.7 }).line([[[a + 4, -(H - h)], [e, -H]], [[a + 4, H - h], [e, H]]], { stroke: shade(b, -0.7), width: 1.7 });
  }
}
const SOFT = range(9, (i) => (1 - i / 9) ** 1.35);
const i2 = (c) => shade(c, -0.5);

/** Another hair of the wool, seen end on. Its scales show as notches in its rim. */
export function neighbor(g, look, at, i, a = 1) {
  const c = mix(look.wool, look.linen, 0.3 * hash(i, 21)), t0 = hash(i, 22) * TAU, r = (t) => H - 0.5 - 3.4 * (1 - mod((t - t0) / TAU * 2.5 * (1 + 0), 1)) * (mod(t - t0, TAU) < TAU * 0.8 ? 1 : 0), ring = range(97, (k) => { const t = (k / 96) * TAU + t0; return [at[0] + r(t) * Math.cos(t), at[1] + r(t) * Math.sin(t)]; });
  g.with({ alpha: a }, () => {
    g.circle([at[0] + 5, at[1] + 8], H, { fill: look.shadow, alpha: 0.16 }).poly(ring, { fill: dusk(look, c, 0.34), stroke: look.edge, width: 1.7 });
    g.circle(at, H - 5.4, { fill: g.radial(at, H - 5, [[0, shade(c, 0.4)], [0.7, c], [1, dusk(look, c, 0.16)]], [at[0] - 9, at[1] - 11]), stroke: dusk(look, c, 0.6), width: 1.1 });
    range(26, (k) => { const q = Math.sqrt((k + 0.5) / 26) * (H - 9), t = k * 2.39996 + t0; g.ellipse([at[0] + q * Math.cos(t), at[1] + q * Math.sin(t)], 2.6 + hash(k + i * 31, 23), 1.7 + 0.6 * hash(k + i * 31, 24), { stroke: dusk(look, c, 0.4), width: 0.9, alpha: 0.6 }, hash(k + i * 31, 25) * 3); });
  });
}

// ---- The loops, at the size of the shared yarn. shut: 0 as knitted, 1 felted.
const COLS = 7, ROWS = 7, KEPT = new Map();
const loops = (q) => { if (!KEPT.has(q)) { const k = q / 30, w = lerp(48, 32, k), h = lerp(35, 23.5, k); KEPT.set(q, { w, h, list: [{ pts: knit({ cols: COLS, rows: ROWS, at: [(-COLS * w) / 2, (ROWS * h) / 2 + 8], w, h, n: 11 }), r: lerp(R, 6.9, k) }] }); } return KEPT.get(q); };
const FUZZ = range(420, (i) => { const a = hash(i, 51) * TAU, l = 7 + 15 * hash(i, 52), b = 1.4 * spread(i, 53); return { u: spread(i, 54), v: spread(i, 55), l, a, b, at: hash(i, 56), lit: hash(i, 57) }; });
const curl = (x, y, f, k = 1) => range(7, (j) => { const t = j / 6 - 0.5, a = f.a + f.b * t; return [x + Math.cos(a) * t * f.l * k, y + Math.sin(a) * t * f.l * k]; });
export function swatch(g, look, shut) {
  const L = loops(Math.round(shut * 30)), W = COLS * L.w, T = ROWS * L.h, c = look.yarn;
  if (shut > 0.05) g.rect(-COLS * 24 - 10, -ROWS * 17.5 - 10, COLS * 48 + 20, ROWS * 35 + 20, { stroke: look.ink, width: 1.4, dash: [6, 6], alpha: phase(shut, 0.05, 0.4), r: 10 });
  if (shut > 0) g.rect(-W / 2 + 3, -T / 2 + 3, W - 6, T - 4, { fill: shade(c, -0.52), alpha: smooth(shut * 1.5), r: 8 });
  yarns(g, look, L.list, { shadow: 6 });
  for (const lit of [0, 1]) g.line(FUZZ.filter((f) => f.at < shut && f.lit > 0.5 === !!lit).map((f) => curl(f.u * (W / 2 + 5), f.v * (T / 2 + 4), f)), { stroke: shade(c, lit ? 0.34 : -0.34), thick: 0.8, alpha: 0.85 });
}

/** Draw only what falls inside a box. The yarn leaves out every stretch that lies outside it. */
export function within(g, [x0, y0, x1, y1], fn) {
  if (x1 <= x0 || y1 <= y0) return; const { env, ctx } = g, box = [x0, y0, x1, y1], own = Object.hasOwn(ctx, "getTransform"), was = ctx.getTransform;
  g.env = { ...env, view: box }; ctx.getTransform = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
  try { g.with({ clip: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }, fn); } finally { if (own) ctx.getTransform = was; else delete ctx.getTransform; g.env = env; }
}
/** Draw what can be seen around a lens of radius r in the middle: four bands beside the largest square inside it. */
export function around(g, r, fn) {
  const q = r * 0.7, F = 400, e = g.px; if (q < 60) return fn();
  for (const b of [[-F, -F, -q, F], [q, -F, F, F], [-q - e, -F, q + e, -q], [-q - e, q, q + e, F]]) within(g, b, fn);
}

// ---- The sweater, knitted stitch by stitch. shut makes it smaller and closes the stitches up.
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const SX = 7.4, SY = 6.1, SL = Math.PI * 0.13;
const BODY = through([[30, -118], [58, -112], [92, -98], [97, -84], [91, -58], [90, -10], [91, 60], [89, 112], [86, 140]], 6), CUFF = 26;
const body = [...BODY, ...BODY.map(([x, y]) => [-x, y]).reverse()], NECK = range(25, (i) => { const t = lerp(0.06, 0.94, i / 24) * Math.PI; return [Math.cos(t) * 34, -120 + Math.sin(t) * 25]; });
const sleeve = [...through([[4, -4], [18, 12], [27, 36], [29.5, 70], [26, 140], [21.5, 200], [19, 232]], 5), [-19, 232], [-21, 206], [-25, 150], [-30, 60], [-32, 0]];
/** Stitches over a box, as two slanted legs each, sorted into three shades. shadeAt: 0 to 1 from the middle to the side. */
const field = (x0, y0, x1, y1, wide) => { const bins = range(4, () => []), lit = range(4, () => []); for (let r = 0, y = y0; y < y1; r++, y += SY) for (let i = 0, n = Math.round((x1 - x0) / SX); i < n; i++) { const x = x0 + (i + 0.5) * SX, e = Math.abs(x) / wide(y); if (e > 1.12) continue; const k = clamp(Math.floor(clamp(e * 0.55 + x / wide(y) * 0.3 + 0.12 * spread(r * 97 + i, 60) + 0.15) * 4), 0, 3); for (const m of [-1, 1]) { const a = [x + m * SX * 0.4, y - SY * 0.42], b = [x + m * SX * 0.13, y + SY * 0.5]; bins[k].push([a, b]); lit[k].push([[a[0] - 0.7, a[1] + 0.3], [b[0] - 0.8, b[1] - 0.9]]); } } return { bins, lit }; };
const ribs = (x0, y0, x1, y1) => range(Math.round((x1 - x0) / 5.6), (i) => { const x = x0 + (i + 0.5) * 5.6; return [[x, y0], [x, y1]]; });
const F1 = field(-100, -124, 100, 140 - CUFF, () => 94), F2 = field(-37, -26, 37, 232 - CUFF, (y) => lerp(34, 21, clamp(y / 206)));
const part = (g, look, shape, F, rib, shut, c, from, to, hidden) => {
  const open = (l) => (hidden ? l.filter(([p]) => !hidden(p)) : l);
  g.poly(shape, { fill: shade(c, lerp(-0.56, -0.34, shut)), stroke: look.edge, width: 2.2 });
  g.with({ clip: shape }, () => {
    F.bins.forEach((l, k) => { const q = shade(c, 0.16 - k * 0.13); g.line(open(l), { stroke: mix(q, shade(c, -0.2 - k * 0.05), shut * 0.5), thick: lerp(2.75, 3.5, shut) }).line(open(F.lit[k]), { stroke: shade(q, 0.4), thick: 0.75, alpha: 0.75 * (1 - 0.7 * shut) }); });
    g.rect(from[0], from[1], to[0] - from[0], to[1] - from[1], { fill: shade(c, -0.6) }).line(rib, { stroke: shade(c, -0.1), thick: 3.9, cap: "butt" }).line(rib.map((l) => l.map(([x, y]) => [x - 1, y])), { stroke: shade(c, 0.34), thick: 0.9, cap: "butt" }).line([[from[0], from[1]], [to[0], from[1]]], { stroke: look.edge, width: 1.2, alpha: 0.7 });
  });
  g.line([...shape, shape[0]], { stroke: look.edge, width: 1.8 });
};
const MIRROR = sleeve.map(([x, y]) => [-x, y]);
const RIB1 = ribs(-92, 140 - CUFF, 92, 141), RIB2 = ribs(-22, 232 - CUFF, 22, 233), RIM = range(150, (i) => i);
const sleeveAt = (m) => ({ at: [m * 74, -92], rot: -m * SL });
const OUTER = [...BODY.filter(([x, y]) => y < -92 && x > 42), ...[...sleeve.filter(([x, y]) => x > 0 && y > 15), [-19, 232], [-21, 206], [-25, 150], [-27, 112]].map(([x, y]) => [74 + x * Math.cos(SL) + y * Math.sin(SL), -92 - x * Math.sin(SL) + y * Math.cos(SL)]), ...BODY.filter(([, y]) => y > 34)];
const OLD = [[...NECK, ...OUTER.map(([x, y]) => [-x, y]), ...[...OUTER].reverse(), NECK[0]]];
/** hole: the radius of the lens that covers its middle. The stitches under it are left out. */
export function sweater(g, look, shut, hole = 0) {
  const k = lerp(1, 0.64, smooth(shut)), c = look.yarn, dy = 8 + 14 * smooth(shut), under = hole > 20 ? (x, y) => Math.hypot(x * k, y * k + dy) < hole - 8 : null, all = (o, fn) => g.with({ at: [0, 8 + 14 * smooth(shut)], scale: k }, () => fn(o));
  if (shut > 0.02) g.with({ at: [0, 8] }, () => g.line(OLD, { stroke: look.ink, width: 1.6, dash: [7, 6], alpha: phase(shut, 0.02, 0.4) }));
  all({}, () => {
    const sh = [6 / k, 11 / k]; g.poly(body.map(([x, y]) => [x + sh[0], y + sh[1]]), { fill: look.shadow, alpha: 0.18 });
    for (const m of [-1, 1]) g.with({ at: sh }, () => g.with(sleeveAt(m), () => g.poly(m > 0 ? sleeve : MIRROR, { fill: look.shadow, alpha: 0.18 })));
    // the inside of the back, seen through the neck, with the ribbed band that runs around behind
    const back = (d) => range(17, (i) => { const x = lerp(-1, 1, i / 16); return [x * (34 + d), -112 - (5 + d) * Math.sqrt(1 - x * x)]; }), [b0, b1] = [back(0), back(9)];
    g.poly([...NECK, ...b1], { fill: shade(c, -0.66), stroke: look.edge, width: 1.6 }).poly([...b0, ...[...b1].reverse()], { fill: shade(c, -0.6) }).line(b0.flatMap((p, i) => [[p, b1[i]], ...(i ? [[mid(p, b0[i - 1]), mid(b1[i], b1[i - 1])]] : [])]), { stroke: shade(c, -0.2), thick: 1.9, cap: "butt" }).line([b0, b1], { stroke: look.edge, width: 1.4 });
    for (const m of [-1, 1]) g.with(sleeveAt(m), () => part(g, look, m > 0 ? sleeve : MIRROR, F2, RIB2, shut, m > 0 ? shade(c, -0.1) : shade(c, 0.02), [-40, 232 - CUFF], [40, 236], under && (([x, y]) => under(m * 74 + x * Math.cos(SL) + m * y * Math.sin(SL), -92 - m * x * Math.sin(SL) + y * Math.cos(SL)))));
    const front = [...BODY, ...BODY.map(([x, y]) => [-x, y]).reverse(), ...[...NECK].reverse()];
    part(g, look, front, F1, RIB1, shut, c, [-100, 140 - CUFF], [100, 144], under && (([x, y]) => under(x, y)));
    // the collar
    const col = (d) => NECK.map(([x, y], i) => { const t = lerp(0.06, 0.94, i / 24) * Math.PI; return [x + Math.cos(t) * d, y + Math.sin(t) * d]; }); g.poly([...col(-1), ...col(10).reverse()], { fill: shade(c, -0.58), stroke: look.edge, width: 1.6 }); g.line(NECK.flatMap((_, i) => (i ? [[col(0)[i], col(9)[i]]] : [])), { stroke: shade(c, 0.04), thick: 2.7, cap: "butt" });
    if (shut > 0.1) for (const lit of [0, 1]) g.line(FUZZ.filter((f) => f.lit > 0.5 === !!lit).map((f) => curl(f.u * 88, 10 + f.v * 122, f, 0.8)), { stroke: shade(c, lit ? 0.4 : -0.4), thick: 0.8, alpha: 0.7 * phase(shut, 0.1, 1) });
    const rim = RIM.map((i) => { const j = Math.floor(hash(i, 71) * (body.length - 1)), p = body[j]; return curl(p[0], p[1], FUZZ[i], 0.7); }); g.line(rim, { stroke: shade(c, 0.05), thick: 0.7, alpha: phase(shut, 0.2, 1) });
  });
}

/** Soap suds in the gaps. */
export function suds(g, look, a, u) { const [x0, y0, x1, y1] = g.env.view; range(150, (i) => { const r = (1.6 + 6.5 * hash(i, 81) ** 2.4) * a, x = -300 + 600 * hash(i, 82) + u * 0.4 * hash(i, 85), y = -62 + 180 * hash(i, 83); if (x < x0 || x > x1 || y < y0 || y > y1) return; g.circle([x, y], r, { fill: alpha(shade(look.wool, 0.7), 0.5), stroke: shade(look.wool, 0.75), width: 1.5, alpha: a }).arc([x, y], r * 0.62, 3.4, 4.5, { stroke: shade(look.wool, 0.95), width: 1.6, alpha: a }); }); }
