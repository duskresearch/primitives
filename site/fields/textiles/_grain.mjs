// Drawings for the grain page: a paper pattern, shears, and a trouser leg whose threads carry its weight.
import { TAU, add, clamp, hash, lerp, polar, rad, range, smooth, solve, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cloth, dusk, rod } from "./parts.mjs";

export const TOP = -255, HEM = 255, EVERY = 4; // the leg, waist to hem. Every fourth long thread is blue, and floats over three and under one
const HIP = -140;
/** Cloth woven of threads that keep their length, hung from the waist by a leg cut `skew` degrees off its threads. load: weight at the hem against the cloth's resistance to leaning.
 *  The long threads start at `skew` from straight down and settle at A, where the weight has no more to gain. Returns how the flat cloth moves: x' = xx x + xy y, y' = yy y. */
export function hung(skew, load) {
  const s = rad(Math.abs(skew)), sg = Math.sign(skew) || 1; if (s < 1e-4) return { A: 0, xx: 1, xy: 0, yy: 1 };
  const B = (A) => Math.asin(clamp(Math.tan(s) * Math.cos(A), -1, 1)), A = solve((A) => (B(A) - A) * (1 + (Math.tan(s) * Math.sin(A)) / Math.cos(B(A))) - (load * Math.sin(A)) / Math.cos(s), 0, s, 40), b = B(A);
  return { A: sg * A, xx: Math.sin(s) * Math.sin(A) + Math.cos(s) * Math.cos(b), xy: sg * (Math.cos(s) * Math.sin(A) - Math.sin(s) * Math.cos(b)), yy: Math.cos(A) / Math.cos(s) };
}

// ---- The leg as a tube. Flat cloth is measured around (X) and down (Y); the front piece covers half the tube, the back piece the rest.
const RAD = through([[TOP, 55], [-190, 62], [-120, 64], [-40, 59], [60, 52], [160, 49], [HEM + 40, 48.5]].map((p) => p), 8), radius = (y) => { let i = 1; while (i < RAD.length - 1 && RAD[i][0] < y) i++; const [a, b] = [RAD[i - 1], RAD[i]]; return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0]))); };
export function legAt(at, side, skew, load) {
  const F = hung(skew, load), flat = (y) => smooth(clamp((-70 - y) / 105)), tw = (y) => F.xy * Math.max(0, y - HIP) * clamp((y - HIP) / 60 + 0.2);
  const mid = (y) => at[0] + side * lerp(63.5, 68, clamp((y + 120) / 375)), R = (y) => radius(y) * F.xx, Yd = (y) => at[1] + TOP + (y - TOP) * F.yy;
  const put = (X, y) => { const a = (X * F.xx + tw(y)) / R(y), v = Math.sin(clamp(a, -Math.PI / 2, Math.PI / 2)); return { c: Math.cos(a), p: [mid(y) + R(y) * lerp(v, clamp(a / (Math.PI / 2), -1, 1), flat(y) * 0.8), Yd(y)], ok: Math.abs(a) <= Math.PI / 2 + 1e-6 }; };
  return { at, side, load, F, put, R, mid, Yd, half: (y) => (radius(y) * Math.PI) / 2, turned: (y) => tw(y) / R(y) };
}
/** The threads of one leg, each stretch of thread that lies on top as its own small patch, so it turns away with the cloth. Worked out once for every cut and load, around the middle of the waist. */
const KEPT = new Map();
function woven(side, skew, load) {
  const key = [side, skew.toFixed(3), load.toFixed(3)].join(); if (KEPT.has(key)) return KEPT.get(key);
  const L = legAt([0, 0], side, skew, load), s = rad(skew), co = Math.cos(s), si = Math.sin(s), ys = range(61, (i) => lerp(TOP, HEM, i / 60)), out = [];
  for (const back of [-1, 0, 1]) { // the front piece, and the back piece where it comes around on either side
    const side = (m) => ys.map((y) => L.put((2 * back + m) * L.half(y), y).p), a = side(-1), b = side(1); if (!a.some((p, i) => b[i][0] - p[0] > 0.4)) continue;
    const at = (v, u) => { const y = u * co - v * si; return L.put(v * co + u * si + 2 * back * L.half(y), y); }, pales = [[], [], []], blues = [[], [], []], wefts = [[], []]; // flat cloth: v counts across the long threads, u along them. The arrow is at v = 0
    const float = (i, u0, u1, n, to) => {
      const v = i * 10, u = (u0 + u1) / 2, x = v * co + u * si, y = u * co - v * si; if (y < TOP - 26 || y > HEM + 26 || Math.abs(x) > L.half(y) + 14 || at(v, u).c < -0.3) return;
      [[-4.7, 4.7, 0], [-4.1, 4.1, 0], [-2.5, -1.1, 1.6]].forEach(([p, q, o], k) => { const l = range(n + 1, (j) => lerp(u0 + o, u1 - o, j / n)); to[k].push([...l.map((w) => at(v + p, w).p), ...l.reverse().map((w) => at(v + q, w).p)]); });
    };
    for (let i = -16; i <= 16; i++) for (let j = -40; j <= 40; j++) if (i % EVERY === 0) { if ((((j + (i / EVERY) * 2) % 4) + 4) % 4 === 0) float(i, j * 10 + 6.7, j * 10 + 43.3, 4, blues); } else if ((i + j) % 2 === 0) float(i, j * 10 - 0.7, j * 10 + 10.7, 1, pales);
    for (let j = -38; j <= 38; j++) for (const [k, o] of [[0, 0], [1, 3]]) { let cur = []; for (let v = -165; v <= 170; v += 5) { const q = v < 170 && at(v, j * 10 + o); if (q && q.ok) cur.push(q.p); else { if (cur.length > 1) wefts[k].push(cur); cur = []; } } }
    out.push({ piece: [...a, ...b.reverse()], pales, blues, wefts });
  }
  if (KEPT.size > 7) KEPT.clear(); KEPT.set(key, out); return out;
}
export function leg(g, look, L, skew) {
  const ys = range(61, (i) => lerp(TOP, HEM, i / 60)), c = look.linen, weft = dusk(look, c, 0.1), ring = [...ys.map((y) => [L.mid(y) - L.R(y), L.Yd(y)]), ...ys.map((y) => [L.mid(y) + L.R(y), L.Yd(y)]).reverse()];
  g.poly(ring.map((p) => add(p, [7, 10])), { fill: look.shadow, alpha: 0.2 });
  g.poly(ring, { fill: weft });
  g.with({ clip: ring }, () => {
    const close = clamp((10 / g.px - 16) / 16), dark = dusk(look, c, 0.42), pale = shade(c, 0.12);
    for (const { piece, pales, blues, wefts } of woven(L.side, skew, L.load)) g.with({ at: L.at }, () => g.with({ clip: piece }, () => {
      if (close > 0) g.line(wefts[1], { stroke: shade(c, 0.24), thick: 1.5, alpha: 0.5 * close, cap: "butt" });
      g.line(wefts[0], { stroke: dusk(look, c, 0.62), width: 0.8 + 0.6 * close, alpha: 0.5, cap: "butt" });
      g.poly(pales[0], { fill: dark }).poly(pales[1], { fill: pale }); if (close > 0) g.poly(pales[2], { fill: shade(c, 0.6), alpha: 0.6 * close });
      g.poly(blues[0], { fill: dusk(look, look.yarn, 0.6) }).poly(blues[1], { fill: look.yarn }).poly(blues[2], { fill: shade(look.yarn, 0.5), alpha: 0.45 });
    }));
    const x0 = Math.min(...ring.map((p) => p[0])), x1 = Math.max(...ring.map((p) => p[0])); // the round of the leg
    g.poly(ring, { fill: g.linear([x0, 0], [x1, 0], [[0, alpha(look.shadow, 0.3)], [0.2, alpha(look.shadow, 0.02)], [0.4, alpha(look.shadow, 0)], [0.72, alpha(look.shadow, 0.16)], [1, alpha(look.shadow, 0.55)]]) });
  });
  // the seams, sewn in ochre: they start down the sides
  for (const m of [-1, 1]) { const line = [], lip = []; for (const y of ys) { const q = L.put(m * L.half(y), y), r = L.put(m * L.half(y) + 7, y); if (q.ok) line.push(q.p); if (r.ok) lip.push(r.p); }
    if (line.length > 2) g.line(line, { stroke: look.edge, width: 1.6 }); if (lip.length > 2) g.line(lip, { stroke: look.edge, thick: 4.2, alpha: 0.35, cap: "butt", dash: [9, 5] }).line(lip, { stroke: look.ochre, thick: 3, cap: "butt", dash: [9, 5] }); }
  g.poly(ring, { stroke: look.edge, width: 1.3 });
  // a brass chain in the hem
  const y = L.Yd(HEM), m = L.mid(HEM), R = L.R(HEM); g.line([[m - R, y - 14], [m + R, y - 14]], { stroke: look.edge, width: 1, alpha: 0.7 });
  g.line([[m - R, y - 11], [m + R, y - 11]], { stroke: look.ochre, thick: 2, dash: [8, 4], cap: "butt" }).poly([[m - R, y], [m + R, y], [m + R, y + 1], [m - R, y + 1]], { fill: look.edge });
  for (let i = 0; i < 15; i++) { const a = lerp(-1.42, 1.42, i / 14), q = [m + R * Math.sin(a), y + 1.5 + 2.5 * Math.cos(a)]; g.ellipse(q, 3.9 * Math.max(0.4, Math.cos(a)), 3.7, { fill: g.radial(add(q, [-1, -1.2]), 4.6, [[0, shade(look.ochre, 0.55)], [0.5, look.ochre], [1, shade(look.ochre, -0.4)]]), stroke: look.edge, width: 0.9 }); }
}
/** Both legs hang from one waistband, pegged to a rod. */
export function trousers(g, look, at, skews, load, o = {}) {
  const [x, y] = at, y0 = y + TOP;
  rod(g, look, [x - (o.left ?? 175), y0 - 26], [x + (o.right ?? 175), y0 - 26], 9, { shadow: 12 });
  const L = [-1, 1].map((m, i) => legAt(at, m, skews[i], load));
  leg(g, look, L[1], skews[1]); leg(g, look, L[0], skews[0]);
  g.line([[x, y0], [x + 0.5, y0 + 60], [x, y0 + 136]], { stroke: look.edge, width: 1.4 }).line(through([[x + 24, y0 + 4], [x + 25, y0 + 56], [x + 18, y0 + 78], [x + 2, y0 + 90]], 8), { stroke: look.ochre, thick: 2.6, dash: [8, 4], cap: "butt" });
  const band = [[x - 120, y0 - 13], [x + 120, y0 - 13], [x + 121, y0 + 12], [x - 121, y0 + 12]];
  g.poly(band, { fill: g.linear([x - 120, 0], [x + 120, 0], [[0, dusk(look, look.linen, 0.3)], [0.25, shade(look.linen, 0.1)], [0.7, dusk(look, look.linen, 0.1)], [1, dusk(look, look.linen, 0.42)]]), stroke: look.edge, width: 1.3 });
  g.line([[x - 118, y0 + 8], [x + 118, y0 + 8]], { stroke: look.ochre, thick: 2.2, dash: [8, 4], cap: "butt" }).circle([x + 13, y0 - 1], 6.5, { fill: look.ochre, stroke: look.edge, width: 1.1 }).circle([x + 13, y0 - 1], 3.6, { stroke: shade(look.ochre, -0.4), width: 0.9 });
  for (const m of [-92, 92]) peg(g, look, [x + m, y0 - 40]);
  return L;
}
function peg(g, look, [x, y]) {
  for (const m of [-1, 1]) { const p = [[x + m * 0.6, y - 16], [x + m * 6.5, y - 18], [x + m * 7.6, y + 4], [x + m * 6, y + 36], [x + m * 1.4, y + 37], [x + m * 1, y + 6]]; g.poly(p, { fill: m < 0 ? shade(look.wood, 0.42) : shade(look.wood, 0.22), stroke: look.edge, width: 1.1 }); }
  g.line([[[x - 8.5, y + 3], [x + 8.5, y + 3]], [[x - 8.5, y + 6.4], [x + 8.5, y + 6.4]]], { stroke: look.edge, thick: 3, cap: "round" }).line([[[x - 8.5, y + 3], [x + 8.5, y + 3]], [[x - 8.5, y + 6.4], [x + 8.5, y + 6.4]]], { stroke: look.steel, thick: 1.8, cap: "round" });
}
/** A plumb line: a string with a brass weight. */
export function plumb(g, look, [x, y], drop) {
  g.line([[x + 7, y], [x + 7, y + drop + 8]], { stroke: look.shadow, thick: 1.8, alpha: 0.2 }).line([[x, y], [x, y + drop]], { stroke: look.edge, thick: 1.3 + 2 * g.px, cap: "butt" }).line([[x, y], [x, y + drop]], { stroke: look.wool, thick: 1.3, cap: "butt" });
  const b = [[1.6, -5], [4, -4], [4.4, 1], ...through([[4.4, 1], [6.6, 4.4], [10, 8], [10.8, 13], [9.4, 21], [5.4, 33], [0.8, 46]], 6)], at = (k) => [...b, ...b.map(([u, v]) => [-u, v]).reverse()].map((p) => [x + p[0] + 7 * k, y + drop + p[1] + 9 * k]), rib = (v, w) => [[x - w, y + drop + v], [x + w, y + drop + v]];
  g.poly(at(1), { fill: look.shadow, alpha: 0.2 }).poly(at(0), { fill: g.linear([x - 11, 0], [x + 11, 0], [[0, shade(look.ochre, -0.1)], [0.26, shade(look.ochre, 0.6)], [0.5, look.ochre], [0.86, shade(look.ochre, -0.45)], [1, shade(look.ochre, -0.3)]]), stroke: look.edge, width: 1.2 }).line([rib(1, 4.4), rib(9.6, 10.4), rib(12, 10.8)], { stroke: look.edge, width: 1, alpha: 0.8, cap: "butt" });
}

// ---- On the table
const H = 48; // half the width of the cloth, in threads
/** The roll and the cloth that comes off it. Long threads run down the page. */
export function bolt(g, look, half, y0, y1) {
  const c = look.linen, blue = (i) => (i - H) % EVERY === 0, pale = shade(c, 0.12), weft = dusk(look, c, 0.1), x0 = -half, w = half * 2, box = [[x0, y0], [x0 + w, y0], [x0 + w, y1], [x0, y1]], near = clamp((10 / g.px - 30) / 15), N = Math.floor(half / 10);
  g.rect(x0 + 8, y0, w, y1 - y0, { fill: look.shadow, alpha: 0.2 });
  if (near < 1) g.with({ clip: box }, () => {
    const line = dusk(look, c, 0.27 + 0.15 * clamp((10 / g.px - 13) / 14)), col = (i, ph, d) => ({ dash: d, dashAt: ph, cap: "butt" }), long = (f) => range(2 * N + 1, (i) => i - N).filter(f).map((i) => [[i * 10, y0], [i * 10, y1]]);
    g.rect(x0, y0, w, y1 - y0, { fill: weft }).line(range((y1 - y0) / 10, (j) => [[x0, y0 + j * 10], [x0 + w, y0 + j * 10]]), { stroke: dusk(look, c, 0.6), width: 0.8, alpha: 0.4 });
    for (const k of [0, 1]) g.line(long((i) => i % EVERY && Math.abs(i) % 2 === k), { stroke: line, thick: 9.4, ...col(0, k * 10, [11.4, 8.6]) }).line(long((i) => i % EVERY && Math.abs(i) % 2 === k), { stroke: pale, thick: 8.4, ...col(0, k * 10, [11.4, 8.6]) });
    for (const k of [0, 1]) { const l = long((i) => i % EVERY === 0 && Math.abs(i / EVERY) % 2 === k), d = col(0, k * 20 + 5.3, [36.6, 3.4]); g.line(l, { stroke: dusk(look, look.yarn, 0.6), thick: 9.4, ...d }).line(l, { stroke: look.yarn, thick: 8.2, ...d }).line(l.map((q) => q.map((p) => [p[0] - 1.6, p[1]])), { stroke: shade(look.yarn, 0.5), thick: 1.5, ...d, alpha: 0.45 }); }
  });
  if (near > 0) cloth(g, look, { cols: H * 2 + 1, rows: Math.round((y1 - y0) / 10), map: (u, v) => [(u - H - 0.5) * 10, y0 + v * 10], warp: (i) => (blue(i) ? look.yarn : pale), weft, over: (i, j) => (blue(i) ? (j + ((i - H) / EVERY) * 2) % 4 === 0 : (i + j) % 2 === 0), detail: 4, clip: box, alpha: near });
  g.line([[x0, y0], [x0, y1]], { stroke: look.edge, width: 1.4 }).line([[x0 + w, y0], [x0 + w, y1]], { stroke: look.edge, width: 1.4 });
  for (const m of [-1, 1]) g.line([[m * (half - 11), y0], [m * (half - 11), y1]], { stroke: dusk(look, c, 0.6), width: 1, alpha: 0.7 });
}
const LEG = [...through([[-74, TOP + 4], [-92, -190], [-99, -130], [-95, -50], [-84, 60], [-78, 160], [-76, HEM]], 8), ...through([[76, HEM], [79, 160], [86, 60], [97, -50], [112, -108]], 8), ...through([[112, -110], [90, -122], [76, -146], [71, -190], [68, TOP - 4]], 8)];
const inset = (pts, d) => { const c = [2, 0]; return pts.map(([x, y]) => [c[0] + (x - c[0]) * (1 - d / 90), y * (1 - d / 255)]); };
/** The paper pattern for the front of one leg. Tissue paper, so the threads show through. */
export function pattern(g, look, at, skew, o = {}) {
  const paper = shade(look.linen, 0.55), rot = rad(skew);
  g.with({ at, rot }, () => {
    const sh = turn([5, 8], -rot); g.poly(LEG.map((p) => add(p, sh)), { fill: look.shadow, alpha: 0.26 });
    g.poly(LEG, { fill: paper, alpha: 0.8 });
    g.with({ clip: LEG }, () => { for (const [a, b] of [[[-140, -92], [140, -84]], [[-140, 78], [140, 72]], [[-4, -280], [2, 280]]]) { const h = a[0] < -100; g.line([a, b], { stroke: dusk(look, look.linen, 0.55), width: 1, alpha: 0.45 }).line([a, b].map((p) => add(p, h ? [0, 1.8] : [1.8, 0])), { stroke: shade(paper, 0.8), width: 1.4, alpha: 0.8 }); g.poly(h ? [a, b, add(b, [0, 26]), add(a, [0, 26])] : [a, b, add(b, [30, 0]), add(a, [30, 0])], { fill: look.shadow, alpha: 0.045 }); } });
    g.poly(LEG, { stroke: look.edge, width: 1.5 }).poly(inset(LEG, 9), { stroke: look.ink, width: 1.1, dash: [6, 4], alpha: 0.75 });
    for (const [x, y, m] of [[-97, -96, 1], [-83.5, 62, 1], [85.5, 62, -1]]) g.poly([[x, y - 7], [x + m * 11, y], [x, y + 7]], { fill: look.edge });
    g.type("Pants front", [-64, -217], 24, { fill: look.ink, italic: true, anchor: "start" }).type("Cut 2", [-62, -196], 15, { fill: look.ink, anchor: "start" });
    const w = 4.2, t = o.red ?? 1, col = mix(look.edge, look.madder, t); // the arrow
    g.line([[0, -132], [0, 196]], { stroke: col, thick: w, cap: "butt" }).poly([[0, -166], [13, -128], [0, -136], [-13, -128]], { fill: col }).poly([[0, 230], [13, 192], [0, 200], [-13, 192]], { fill: col });
    for (const [x, y, r] of [[-76, -146, 70], [-72, -20, 35], [66, 30, 145], [-58, 222, -72], [58, 226, 248], [84, -112, 150]]) tack(g, look, [x, y], rad(r));
  });
}
export const ARROW = -166; // the arrow's tip, from the middle of the pattern
function tack(g, look, at, a) { // a pin through paper and cloth
  const L = 30, b = polar(L, a, at), q = (k) => polar(L * k, a, at), ink = 1.3 + Math.min(1, 2.4 * g.px); // the outline stays a fine line when the camera is close
  g.line([add(at, [2.4, 3.6]), add(b, [1.4, 2])], { stroke: look.shadow, thick: 2, alpha: 0.28 }).line([at, q(0.38)], { stroke: look.edge, thick: ink }).line([q(0.62), b], { stroke: look.edge, thick: ink }).line([at, q(0.38)], { stroke: look.steel, thick: 1.3 }).line([q(0.62), b], { stroke: look.steel, thick: 1.3 });
  g.circle(at, 4.6, { fill: g.radial(add(at, [-1.4, -1.6]), 5.6, [[0, shade(look.madder, 0.5)], [0.4, look.madder], [1, shade(look.madder, -0.4)]]), stroke: look.edge, width: 1 });
}
/** Tailor's shears lying on the cloth. at is the pivot, rot the way they point, open the angle between the blades. */
export function shears(g, look, at, rot, open = 24, k = 1) {
  const blade = [...through([[-20, -8], [0, -12], [40, -13], [110, -8], [168, 0]], 8), [168, 1.5], [40, 3], [-6, 6]];
  const bow = (big) => ({ out: through(big ? [[-8, -10], [-46, -20], [-84, -40], [-128, -48], [-158, -30], [-160, 2], [-138, 20], [-100, 16], [-62, 2], [-26, 8], [-4, 8]] : [[-8, -10], [-44, -22], [-78, -42], [-112, -46], [-134, -28], [-132, 0], [-110, 12], [-84, 6], [-58, -2], [-26, 8], [-4, 8]], 8), hole: through(big ? [[-78, -20], [-110, -34], [-142, -26], [-146, -4], [-130, 6], [-100, 0]] : [[-76, -22], [-100, -32], [-120, -22], [-119, -6], [-104, -1], [-84, -8]], 8, true) });
  const half = (m, big, col, dy) => g.with({ rot: rad(m * open * 0.5), scale: [1, m] }, () => { const b = bow(big);
    g.poly([b.out, b.hole], { fill: col, rule: "evenodd", stroke: look.edge, width: 1.3 }).poly(blade, { fill: g.linear([0, -13], [0, 5], [[0, shade(look.steel, m > 0 ? -0.15 : 0.5)], [0.45, shade(look.steel, 0.25)], [1, shade(look.steel, m > 0 ? 0.5 : -0.3)]]), stroke: look.edge, width: 1.3 }).line([[6, -4], [150, 0]], { stroke: shade(look.steel, -0.35), width: 1, alpha: 0.7 });
    g.line(b.out.slice(8, 40).map(([x, y]) => [x * 0.985, y * 0.88 + 0.6]), { stroke: shade(col, 0.5), thick: 2.2, alpha: 0.6 }); });
  const outline = (d) => g.with({ at: add(at, d), rot, scale: k }, () => { for (const [m, big] of [[1, true], [-1, false]]) g.with({ rot: rad(m * open * 0.5), scale: [1, m] }, () => { const b = bow(big); g.poly([b.out, b.hole], { fill: look.shadow, rule: "evenodd" }).poly(blade, { fill: look.shadow }); }); });
  g.with({ alpha: 0.24 }, () => outline([8, 12]));
  g.with({ at, rot, scale: k }, () => { half(-1, false, shade(look.madder, -0.12)); half(1, true, look.madder); g.circle([0, 0], 6.5, { fill: look.steel, stroke: look.edge, width: 1.2 }).line([[-4, 2], [4, -2]], { stroke: look.edge, width: 1.6 }); });
}
