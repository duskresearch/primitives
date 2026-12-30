// The tank, its glass and the two windows of float glass. 10 units are 1 millimeter of glass. The top of the tin lies at y = 0.
import { add, clamp, hash, lerp, range, smooth, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { hot } from "./parts.mjs";
import { garden } from "./_glass.mjs";

export const MM = 10, REST = 6.8 * MM, SUB = 2.5 / 6.99;   // the thickness glass takes by itself, and how much of it lies under the tin: its density over that of melted tin
export const LIFT = 720, END = 960, RT = -46, R = 62, ROLL = range(12, (i) => 1078 + i * 170); // where the sheet leaves the tin, the tank's end, the height of the rollers, their size and places
export const leaves = (x) => smooth(clamp((x - LIFT) / 250));
const thins = (x) => smooth(clamp((x - 150) / 430));
/** How thick the sheet is at x, and how fast it runs there. Slower rollers than 1 don't make it any thicker: then less glass is let onto the tin. The same amount passes every place in a second, so it runs faster where it is thinner. */
export const thick = (x, pull) => lerp(REST, REST / Math.max(1, pull), thins(x));
export const flow = (pull) => Math.min(1, pull);
export const speed = (x, pull) => (40 * flow(pull) * REST) / thick(x, pull);

/** Bumps and scratches of a steel table, x along it. Up is negative. */
export const bumps = (x) => { let y = 0; const k = Math.floor(x / 23); for (let i = k - 2; i <= k + 2; i++) { const c = (i + 0.5 + 0.35 * spread(i, 3)) * 23, w = 3 + 7 * hash(i, 4), a = hash(i, 5) > 0.42 ? -9 * hash(i, 6) - 1.5 : 8 * hash(i, 7) + 1.5; y += a * Math.exp(-(((x - c) / w) ** 2)); } return y; };

/** The outline of a sheet from a to b: { top, low }, each from left to right. Its ends are round. sink: how much of it lies under the line y = 0. */
export function sheet(a, b, view, { T = () => REST, sink = SUB, rim = 0.8 * REST, wave = () => [0, 0], flat = false, deep = () => 0 } = {}) {
  const x0 = Math.max(a, view[0] - 330), x1 = Math.min(b, view[2] + 40), r = Math.min(rim, (b - a) / 2); if (x1 <= x0) return null;
  const xs = range(190, (i) => lerp(x0, x1, i / 189)), near = range(16, (i) => r * (1 - Math.cos((i / 15) * Math.PI / 2))); if (a >= x0) xs.push(...near.map((d) => a + d)); if (b <= x1) xs.push(...near.map((d) => b - d)); xs.sort((p, q) => p - q);
  const top = [], low = [];
  for (const x of xs) { const d = clamp(Math.min(x - a, b - x) / r), e = Math.sqrt(Math.max(0, 1 - (1 - d) ** 2)), t = T(x), up = flat ? 0 : leaves(x), [u, v] = wave(x); top.push([x, lerp(-(1 - sink) * t * e, RT - t, up) + u * e]); low.push([x, lerp(sink * t * e, RT, up) + v * e + deep(x) * e]); }
  return { top, low };
}

/** The side view goes back into the page by this much, up and to the right. */
export const DEEP = [150, -64];
/** The upper face of a sheet: its front edge and a back edge that is round at both ends. bend: how far in from an end the back edge has curved all the way. */
export const lid = ({ top }, a, b, bend, f = 1, k = 1, D = DEEP) => top.map(([x, y]) => { const u = clamp(Math.min(x - a, b - x) / bend), e = f * Math.sqrt(Math.max(0, 1 - (1 - u) ** 2)); return [x + D[0] * e, y + D[1] * e * k]; });

// ---- the pour: from the furnace, over the lip and down
const LANE = [[-1100, -234], ...through([[-388, -234], [-300, -234], [-212, -234], [-150, -224], [-106, -186], [-90, -126], [-84, -62], [-82, -4]], 9)], RUN = LANE.reduce((o, p, i) => [...o, i ? o[i - 1] + Math.hypot(p[0] - LANE[i - 1][0], p[1] - LANE[i - 1][1]) : 0], []), FULL = RUN.at(-1), HANG = FULL - 124;
/** The stream when it has come a part k of the way, 0 (it hangs from the lip) to 1 (it stands in the sheet). foot: how high the sheet is there. */
export function pour(k, foot = 44) {
  const L = lerp(HANG, FULL, k), tip = k < 1 ? 34 : 0, n = LANE.length, out = [[], []];
  const at = (s) => { let i = 1; while (i < n - 1 && RUN[i] < s) i++; const u = (s - RUN[i - 1]) / (RUN[i] - RUN[i - 1]), p = LANE[i - 1], q = LANE[i]; return { p: [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], d: [(q[0] - p[0]) / (RUN[i] - RUN[i - 1]), (q[1] - p[1]) / (RUN[i] - RUN[i - 1])] }; };
  for (let i = 0; i <= 76; i++) { const s = i ? L - 440 + (440 * i) / 76 : 0, { p, d } = at(s), w0 = 28 - 7 * smooth(clamp((s - FULL + 290) / 150)) + 34 * k * smooth(clamp((s - FULL + 60 + foot) / 78)) ** 2.4, e = L - s, w = tip && e < 90 ? (e < tip ? Math.sqrt(Math.max(0, tip * tip - (tip - e) ** 2)) : lerp(tip, w0, smooth((e - tip) / (90 - tip)))) : w0; out[0].push([p[0] + d[1] * w, p[1] - d[0] * w]); out[1].push([p[0] - d[1] * w, p[1] + d[0] * w]); }
  return { shape: [...out[0], ...[...out[1]].reverse()], inner: out[1], outer: k < 1 ? out[0] : out[0].filter((p) => p[1] < 4 - foot) };
}

export const cold = (look) => mix(look.glass, look.bottle, 0.3);
/** Glass from its glow to its clear green edge, one paint for every piece of it: 1,100 degrees where it lands, 600 where it lifts off. */
export const heat = (x) => (x < 0 ? 1100 - x * 0.2 : 1100 - 500 * (x / LIFT) ** 1.25);
export const glowing = (g, look, even = 0) => g.linear([-460, 0], [1300, 0], range(23, (i) => { const x = lerp(-460, 1300, i / 22), c = lerp(heat(x), 1040, even); return [i / 22, mix(hot(look, cold(look), Math.min(c, 1130) - 120).color, cold(look), smooth(clamp((735 - c) / 150)))]; }));

// ---- a window in the thick wall of a dark room
const A = 246, B = 240;
/** A brush that paints everything a little out of place: the way wavy glass shows it, or a rippled lake. */
export function bent(g, warp, step = 8) {
  let o = [0, 0]; const at = (p) => warp(add(p, o)), many = (p, f) => (typeof p[0][0] === "number" ? f(p) : p.map(f));
  const fine = (pts, shut) => { const out = []; pts.forEach((p, i) => { const q = pts[i + 1] ?? (shut ? pts[0] : null); out.push(at(p)); if (q) { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step); for (let k = 1; k < n; k++) out.push(at([lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)])); } }); return out; };
  const b = { look: g.look, px: g.px, poly: (p, q) => (g.poly(many(p, (v) => fine(v, true)), q), b), line: (p, q) => (g.line(many(p, (v) => fine(v, false)), q), b), circle: (c, r, q) => b.ellipse(c, r, r, q),
    ellipse: (c, rx, ry, q, turn = 0) => b.poly(range(16, (i) => { const a = (i / 16) * 2 * Math.PI, x = rx * Math.cos(a), y = ry * Math.sin(a); return [c[0] + x * Math.cos(turn) - y * Math.sin(turn), c[1] + x * Math.sin(turn) + y * Math.cos(turn)]; }), q), rect: (x, y, w, h, q) => b.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], q),
    linear: (p, q, s) => g.linear(add(p, o), add(q, o), s), radial: (c, r, s, from, r0) => g.radial(add(c, o), r, s, from && add(from, o), r0), with: (m, f) => { const go = () => { const was = o; o = add(o, m.at ?? [0, 0]); f(); o = was; }; m.clip ? g.with({ clip: many(m.clip, (v) => fine(v, true)) }, go) : go(); return b; } };
  return b;
}
/** The wall, from x0 to x1, with its window at c. Blown glass is wavy and small, so it needs six panes. A floated sheet fills the window in one piece. */
export function room(g, look, c, blown, x0, x1) {
  g.with({ at: c }, () => {
    const edge = mix(look.night, look.ground, 0.34), wood = (x, y, w, h, up) => { const s = [[0, shade(look.wood, 0.1)], [0.45, shade(look.wood, -0.2)], [1, shade(look.wood, -0.52)]]; g.rect(x, y, w, h, { fill: up ? g.linear([x, 0], [x + w, 0], s) : g.linear([0, y], [0, y + h], s), stroke: look.edge, width: 1.3 }); };
    g.rect(x0, -1600, x1 - x0, 3200, { fill: look.night }); for (const x of [x0, x1 - 28]) g.rect(x, -1600, 28, 3200, { fill: g.linear([x, 0], [x + 28, 0], [[0, shade(edge, 0.1)], [1, shade(edge, -0.4)]]) });
    g.rect(x0 + 28, -640, x1 - x0 - 56, 1280, { fill: g.radial([0, 0], 640, [[0, alpha(look.glass, 0.3)], [0.5, alpha(look.glass, 0.13)], [1, alpha(look.glass, 0)]]) });
    // the reveal takes the daylight: the sill most of all
    const a = A + 32, u = B + 24, v = B + 40, pen = { stroke: look.edge, width: 1.3 };
    g.poly([[-a, -u], [a, -u], [A, -B], [-A, -B]], { fill: mix(look.night, look.ground, 0.32), ...pen }).poly([[-a, -u], [-A, -B], [-A, B], [-a, v]], { fill: mix(look.night, look.glass, 0.5), ...pen }).poly([[a, -u], [A, -B], [A, B], [a, v]], { fill: mix(look.night, look.glass, 0.68), ...pen }).poly([[-A, B], [A, B], [a, v], [-a, v]], { fill: g.linear([0, B], [0, v], [[0, look.cream], [1, mix(look.cream, look.ground, 0.4)]]), ...pen });
    const panes = blown ? range(6, (i) => [i % 2 ? 7 : -222, -215 + Math.floor(i / 2) * 147, 215, 136]) : [[-222, -215, 444, 430]];
    panes.forEach(([x, y, w, h], i) => g.with({ clip: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }, () => {
      const k = 5 + 3 * hash(i, 2), brush = blown ? bent(g, ([p, q]) => [p + k * Math.sin(q / 17 + i * 2.1) + 0.3 * k * Math.sin(q / 8.4 + i) + 9 * spread(i, 8), q + 0.7 * k * Math.sin(p / 21 + i * 1.7)]) : g;
      garden(brush, look, (p) => p, blown ? { box: [x - 24, y - 24, x + w + 24, y + h + 24] } : {});
      if (blown) { g.rect(x, y, w, h, { fill: mix(look.glass, look.bottle, 0.3), alpha: 0.1 + 0.12 * hash(i, 3) }); // seeds: bubbles drawn long when the glass was blown
        for (const n of range(3)) { const p = [x + w * (0.12 + 0.76 * hash(n, i + 20)), y + h * (0.14 + 0.7 * hash(n, i + 30))], r = 2 + 2.2 * hash(n, i); g.ellipse(p, r, r * 2.1, { fill: alpha(look.glass, 0.5), stroke: look.bottle, width: 0.9 }).ellipse([p[0] - r * 0.3, p[1] - r * 0.7], r * 0.25, r * 0.5, { fill: look.spark }); }
        g.line(range(3, (n) => range(20, (j) => { const q = y + (h * j) / 19; return [x + w * (0.2 + 0.3 * n) + 1.6 * k * Math.sin(q / 17 + i * 2.1 + n), q]; })), { stroke: look.spark, thick: 5, alpha: 0.2 }); }
      else for (const [q, d, o] of [[0.12, 0.13, 0.2], [0.3, 0.03, 0.26], [0.72, 0.08, 0.13]]) g.poly([[x + w * q + 100, y], [x + w * (q + d) + 100, y], [x + w * (q + d) - 60, y + h], [x + w * q - 60, y + h]], { fill: look.glass, alpha: o });
    }));
    wood(-A + 1, -B + 1, 2 * A - 2, 25, 0); wood(-A + 1, B - 26, 2 * A - 2, 25, 0); wood(-A + 1, -B + 26, 23, 2 * B - 52, 1); wood(A - 24, -B + 26, 23, 2 * B - 52, 1);
    if (blown) { wood(-8, -215, 16, 430, 1); for (const i of [1, 2]) for (const x of [-222, 8]) wood(x, -226 + 147 * i, 214, 12, 0); }
  });
}
