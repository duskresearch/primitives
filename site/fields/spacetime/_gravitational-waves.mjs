// The cloth of space with any shape at all, printed in bands of tone like a screen print. Used by gravitational-waves.mjs.
import { TAU, clamp, polar, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { CELL, flash } from "./parts.mjs";

const LIGHT = [-0.52, -0.45, 0.73], BANDS = 10;
/** w: a space with yaw 0. Z(x, y): the height of the cloth. o: { center: [x, y], reach, gain (how strongly slopes catch the light), alpha, high (the most it rises or sinks) } */
export function cloth(w, look, Z, { center = [0, 0], reach = 900, gain = 2.4, alpha: a = 1, high = 60 } = {}) {
  if (a <= 0.01) return;
  const { g } = w, { ctx } = g, [x0, y0, x1, y1] = g.env.view, px = g.px, S = w.eye[2], C = Math.sqrt(1 - S * S), o = w.p([0, 0, 0]), q = 11 * px, m = high * C + q * 2, pc = w.p([...center, 0]);
  const nx = Math.ceil((x1 - x0) / q) + 3, ny = Math.ceil((y1 - y0 + 2 * m) / q) + 1, X0 = x0 - q, Y0 = y0 - m, zs = new Float64Array(nx * ny), v = new Float64Array(nx * ny), Y = new Float64Array(nx * ny);
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { const y = Y0 + j * q; zs[k] = Z(X0 + i * q - o[0], -(y - o[1]) / S); Y[k] = y - zs[k] * C; }
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { // how much light each point of the cloth catches, against flat cloth
    const l = i ? 1 : 0, r = i < nx - 1 ? 1 : 0, u = j ? nx : 0, d = j < ny - 1 ? nx : 0, dx = ((zs[k + r] - zs[k - l]) / ((l + r) * q)) * 1.7, dy = ((zs[k - u] - zs[k + d]) / (((u + d) / nx) * (q / S))) * 1.7, X = X0 + i * q - pc[0], W = (Y0 + j * q - pc[1]) * 1.15, see = smooth(clamp(1 - Math.sqrt(X * X + W * W) / reach) * 1.35);
    v[k] = see > 0 ? ((LIGHT[2] - dx * LIGHT[0] - dy * LIGHT[1]) / Math.sqrt(dx * dx + dy * dy + 1) - LIGHT[2]) * gain * see : 0;
  }
  g.with({ alpha: a }, () => {
    // each band is everything brighter (or darker) than one level, with its edge found inside the cells
    const N = [0, 1, nx + 1, nx], NX = [0, 1, 1, 0], top = 0.85;
    for (const sg of [-1, 1]) for (let b = 0; b < BANDS; b++) {
      const L = ((b + 0.35) / BANDS) * top; let any = false; ctx.beginPath();
      for (let j = 0; j < ny - 1; j++) { let run = -1; const J = j * nx; for (let i = 0; i < nx; i++) {
        const k = J + i, A = v[k] * sg - L, D = i < nx - 1 ? v[k + nx] * sg - L : -1, B = i < nx - 1 ? v[k + 1] * sg - L : -1, E = i < nx - 1 ? v[k + nx + 1] * sg - L : -1;
        if (A > 0 && B > 0 && D > 0 && E > 0) { if (run < 0) run = i; continue; }
        if (run >= 0) { any = true; ctx.moveTo(X0 + run * q, Y[J + run]); for (let e = run + 1; e <= i; e++) ctx.lineTo(X0 + e * q, Y[J + e]); for (let e = i; e >= run; e--) ctx.lineTo(X0 + e * q, Y[J + nx + e]); run = -1; }
        if (i === nx - 1 || (A <= 0 && B <= 0 && D <= 0 && E <= 0)) continue;
        let first = true; const to = (x, y) => { first ? ctx.moveTo(x, y) : ctx.lineTo(x, y); first = false; };
        for (let e = 0; e < 4; e++) { const f = (e + 1) & 3, p = k + N[e], n = k + N[f], P = v[p] * sg - L, Q = v[n] * sg - L, xp = X0 + (i + NX[e]) * q, xn = X0 + (i + NX[f]) * q; if (P > 0) to(xp, Y[p]); if (P > 0 !== Q > 0) { const t = P / (P - Q); to(xp + (xn - xp) * t, Y[p] + (Y[n] - Y[p]) * t); } }
        any = true;
      } }
      if (any) { ctx.fillStyle = sg > 0 ? mix(look.ground, mix(look.web, look.ink, 0.14), ((b + 1) / BANDS) * top) : mix(look.ground, look.edge, ((b + 1) / BANDS) * top); ctx.fill(); }
    }
    // the ruling, drawn on the cloth
    const R = (c) => g.radial(pc, reach, [[0, 0.95], [0.35, 0.7], [0.7, 0.28], [1, 0]].map(([t, k]) => [t, alpha(c, k)])), xa = Math.max(x0, pc[0] - reach) - o[0], xb = Math.min(x1, pc[0] + reach) - o[0], ya = -(Math.min(y1 + m, pc[1] + reach) - o[1]) / S, yb = -(Math.max(y0 - m, pc[1] - reach) - o[1]) / S, step = 10 * px;
    let gx = CELL, gy = CELL; while (gx / px < 24) gx *= 2; while ((gy * S) / px < 13) gy *= 2; const pt = (x, y) => [o[0] + x, o[1] - y * S - Z(x, y) * C], lines = [];
    for (let i = Math.ceil(xa / gx); i * gx <= xb; i++) lines.push(range(Math.ceil(((yb - ya) * S) / step) + 1, (k) => pt(i * gx, ya + (k * step) / S)));
    for (let i = Math.ceil(ya / gy); i * gy <= yb; i++) lines.push(range(Math.ceil((xb - xa) / step) + 1, (k) => pt(xa + k * step, i * gy)));
    g.line(lines, { stroke: R(mix(look.web, look.ink, 0.12)), width: 1, cap: "butt" });
  });
}

// Two stars circling. They lose energy to the ripples they send, so they sink together (Peters, 1964): the gap shrinks as (1 - t/T)^(1/4), and the turning speeds up by Kepler's law.
export const PAIR = { apart: 210, r: 46, wide: 360, turn: 3.4, fall: 5 }; // units, units, units, seconds for one turn, seconds to fall together
export const SPEED = PAIR.wide / (PAIR.turn / 2); // the ripples run at the speed of light: two of them leave in every turn
const TOUCH = (2 * PAIR.r) / PAIR.apart, END = PAIR.fall * (1 - TOUCH ** 4), W0 = TAU / PAIR.turn, angleAt = (e) => W0 * PAIR.fall * 1.6 * (1 - (1 - e / PAIR.fall) ** 0.625), FAST = W0 * TOUCH ** -1.5;
/** What the pair is doing `e` seconds after it was let go (before 0 it circles steadily): { angle, gap (0 to 1 of the full gap), strong (how strong the ripples are), one (0 two stars, 1 a single star) } */
export function falling(e) {
  if (e <= 0) return { angle: W0 * e, gap: 1, strong: 1, one: 0 };
  if (e < END) { const k = 1 - e / PAIR.fall; return { angle: angleAt(e), gap: k ** 0.25, strong: k ** -0.25, one: 0 }; }
  const d = e - END, one = smooth(d / 0.35); return { angle: angleAt(END) + FAST * d, gap: TOUCH * (1 - one), strong: Math.exp(-d / 0.3) / TOUCH, one };
}
/** Heights of the cloth around the pair. past(ago) = { angle, gap, strong } says what the pair was doing when a ripple now at distance SPEED * ago set out. */
export function field({ past, stars, dent, front = 1e9, wave = 1, high = 34 }) {
  // tall 1 gives the stretch itself. The cloth is drawn lower where ripples are short, so a slope never folds over the next one
  const at = (x, y, tall) => { const r = Math.hypot(x, y); if (r < 40 || wave <= 0) return 0; const f = past(r / SPEED); return wave * f.strong * (tall ? 1 : Math.max(TOUCH, f.gap) ** 1.7) * Math.cos(2 * (Math.atan2(y, x) - f.angle)) * smooth((r - 90) / 230) * (1.25 / Math.sqrt(1 + (r / PAIR.wide) ** 2)) * smooth((front - r) / 170); };
  const sink = (x, y) => { let z = 0; for (const [sx, sy, k] of stars) { const d = Math.hypot(x - sx, y - sy); if (d < 460) z -= (k * dent * (1 - smooth(d / 460))) / Math.sqrt(1 + (d / 62) ** 2); } return z; };
  return { h: (x, y) => at(x, y, 1), z: (x, y) => at(x, y, 0) * high + (dent > 0 ? sink(x, y) : 0) };
}

// The detector: a lamp, a half mirror that sends each flash both ways, two arms of equal length with a mirror at the end, and a box that prints one dot on a tape for every flash that comes home.
const ARM = 300, LAMP = 124, DOWN = 100, Z = 34, RUN = 360, FEED = 24, BOX = DOWN + 36, TAPE = 150; // lengths, the height of the light, and the speeds of the light and the tape as drawn
export const LOOP = 3; // seconds from one flash to the next
/** at: the page point under the half mirror. sx, sy: how much each arm is stretched. T: flashes sent so far, running on and on. */
export function detector(g, look, { at, pitch = 36, sx = 1, sy = 1, floor = 1, T }) {
  const w = space(g, { yaw: 45, pitch, at }), O = w.p([0, 0, 0]), X = ARM * sx, Y = ARM * sy, glass = mix(look.sea, look.ink, 0.5), iron = mix(look.web, look.ground, 0.5), on = (k, ax, y = 0, z = Z) => (ax ? [-y, k, z] : [k, y, z]);
  // the floor: space itself, ruled in squares that stretch along with it
  if (floor > 0.01) w.paint([0, 0, 0], () => g.with({ alpha: floor }, () => { const R = 640, up = w.eye[2], fade = (c, k) => g.radial(O, R * 0.92, [[0, alpha(c, 0.9 * k)], [0.45, alpha(c, 0.6 * k)], [1, alpha(c, 0)]]), row = (n, s, ax) => range(2 * n + 1, (i) => [w.p(on((i - n) * 60 * s, ax, -R, 0)), w.p(on((i - n) * 60 * s, ax, R, 0))]);
    g.with({ at: O, scale: [1, up] }, () => g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, alpha(mix(look.ground, look.web, 0.42), 1)], [0.5, alpha(mix(look.ground, look.web, 0.26), 0.8)], [1, alpha(look.ground, 0)]]) })).line([...row(11, sx, 0), ...row(11, sy, 1)], { stroke: fade(mix(look.web, look.ink, 0.12), 0.75), width: 1, cap: "butt" });
    const dark = (ax, a, b, r) => g.poly([[a, -r - 7], [b, -r - 7], [b, r - 7], [a, r - 7]].map(([k, y]) => w.p(ax ? [y + 14, k, 0] : [k, y, 0])), { fill: look.shadow, alpha: 0.42 }); dark(0, -LAMP - 64, X + 10, 15); dark(1, -BOX, Y + 10, 15); dark(1, -BOX - TAPE - 20, -BOX, 19); }), { layer: -6 });
  // light standing in the arms, and the glass around it
  w.paint([0, 0, 0], () => { for (const l of [[[-LAMP, 0, Z], [X - 8, 0, Z]], [[0, Y - 8, Z], [0, -DOWN, Z]]]) { const q = l.map(w.p); g.line(q, { stroke: look.light, thick: 12, alpha: 0.09, blend: "screen", cap: "butt" }).line(q, { stroke: look.light, thick: 2.4, alpha: 0.42, cap: "butt" }); } }, { layer: 1 });
  for (const [ax, L] of [[1, Y], [0, X]]) {
    w.paint(on(L / 2, ax), () => { const a = w.p(on(23, ax)), b = w.p(on(L - 8, ax)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * 13, ((b[0] - a[0]) / l) * 13], q = [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], up = n[1] > 0 ? [q[0], q[3]] : [q[3], q[0]];
      g.poly(q, { fill: g.linear(...up, [[0, alpha(glass, 0.6)], [0.14, alpha("#fffaf0", 0.5)], [0.24, alpha(glass, 0.14)], [0.7, alpha(glass, 0.07)], [0.92, alpha(glass, 0.36)], [1, alpha(glass, 0.6)]]), stroke: alpha(glass, 0.85), width: 1.1 }).poly(range(28, (i) => { const p = polar(13, (i / 28) * TAU); return w.p(on(23, ax, p[0], Z + p[1])); }), { fill: alpha(glass, 0.3), stroke: alpha(glass, 0.9), width: 1.1 }); }, { layer: 2 });
    for (const k of [0.27, 0.52, 0.77]) { w.box({ at: on(L * k, ax, 0, 0), size: ax ? [26, 7, Z - 14] : [7, 26, Z - 14], color: iron, layer: 0 }); w.cylinder({ at: on(L * k - 4, ax), axis: ax ? "y" : "x", r: 18, inner: 13.5, h: 8, color: look.brass, gloss: 0.8, layer: 3 }); }
    w.box({ at: on(L + 5, ax, 0, 0), size: ax ? [34, 14, Z - 26] : [14, 34, Z - 26], color: iron, layer: 2 });
    w.cylinder({ at: on(L - 2, ax), axis: ax ? "y" : "x", r: 32, h: 13, color: look.brass, lines: 2, layer: 3 }); w.cylinder({ at: on(L - 8, ax), axis: ax ? "y" : "x", r: 26, h: 6, color: mix(look.steel, look.ink, 0.45), gloss: 1, layer: 4 });
    w.paint(on(L - 9, ax), () => { const at = (p) => w.p(on(L - 8, ax, p[0], Z + p[1])), slab = (u, h) => [[-30, u - 30], [30, u + 30], [30, u + 30 + h], [-30, u - 30 + h]].map(at); g.with({ clip: range(40, (i) => at(polar(25, (i / 40) * TAU))) }, () => g.poly([slab(2, 11), slab(19, 4)], { fill: "#fffaf0", alpha: 0.42 })); g.glow(at([0, 0]), 14, look.light, 0.7); }, { layer: 4.5 }); // a glint on the mirror
    const gone = clamp(Math.abs(L - ARM) / 18) * 0.9; if (gone > 0.01) w.paint(on(ARM, ax), () => g.poly(range(40, (i) => { const p = polar(32, (i / 40) * TAU); return w.p(on(ARM - 8, ax, p[0], Z + p[1])); }), { stroke: look.ink, width: 1.3, dash: [4, 5], alpha: gone }), { layer: 1.5 }); // where the mirror hangs in still space
  }
  // the lamp, and the half mirror in its block of glass
  w.box({ at: [-LAMP - 40, 0, 0], size: [22, 26, Z - 18], color: iron, layer: 3 }); w.cylinder({ at: [-LAMP - 66, 0, Z], axis: "x", r: 21, h: 60, color: look.brass, lines: 2, gloss: 0.8, layer: 3.5 }); w.cylinder({ at: [-LAMP - 6, 0, Z], axis: "x", r: 10, h: 14, color: shade(look.brass, 0.1), layer: 3.4 });
  w.cylinder({ at: [0, 0, 0], r: 17, h: Z - 20, color: iron, layer: 2 }); w.box({ at: [0, 0, Z - 20], size: [40, 40, 40], color: glass, alpha: 0.4, layer: 3 }); w.paint([0, 0, Z], () => g.line([w.p([-20, -20, Z - 20]), w.p([-20, -20, Z + 20]), w.p([20, 20, Z + 20])], { stroke: "#fffaf0", width: 2, alpha: 0.9 }), { layer: 4 });
  // the box that prints, its tape, and the reel that winds the tape up
  const home = (L) => LAMP + 2 * (L - 8) + DOWN, spots = [[Y, look.ember], [X, look.ember]].flatMap(([L], late) => range(7, (i) => { const n = Math.floor(T) - i, k = (T - n - home(L) / (RUN * LOOP)) * LOOP * FEED; return k > -4 && k < TAPE + 6 ? { k, late } : null; }).filter(Boolean)), TZ = 38;
  w.box({ at: [0, -DOWN - 18, 0], size: [62, 36, 58], color: look.brass, layer: 4 });
  w.paint([0, -BOX - TAPE / 2, TZ], () => { const q = [[-16, -BOX], [16, -BOX], [16, -BOX - TAPE], [-16, -BOX - TAPE]].map(([x, y]) => w.p([x, y, TZ])); g.poly([[-20, TZ - 4], [20, TZ - 4], [20, TZ + 4], [-20, TZ + 4]].map(([x, z]) => w.p([x, -BOX, z])), { fill: look.edge }).poly(q, { fill: g.linear(q[0], q[3], [[0, shade(look.bone, -0.4)], [0.12, look.bone], [0.85, look.bone], [1, shade(look.bone, -0.3)]]), stroke: look.edge, width: 1.1 });
    g.with({ clip: q }, () => { for (const { k, late } of spots.toSorted((a, b) => b.late - a.late)) g.poly(range(20, (i) => { const p = polar(6.6, (i / 20) * TAU); return w.p([p[0], -BOX - k + p[1], TZ]); }), { fill: late ? look.ember : look.edge }); }); }, { layer: 5 });
  const yR = -BOX - TAPE, spin = (T * LOOP * FEED) / 14; w.box({ at: [0, yR, 0], size: [44, 12, 20], color: iron, layer: 5 });
  for (const [x, h, r, c, layer] of [[21, 4, 25, look.brass, 6], [-19, 40, 14, look.bone, 6.5], [-23, 4, 25, look.brass, 7]]) w.cylinder({ at: [x, yR, TZ - 14], axis: "x", r, h, color: c, gloss: 0.7, layer });
  w.paint([-24, yR, TZ], () => { for (let i = 0; i < 3; i++) g.poly(range(18, (j) => { const m = polar(14.5, spin + (i / 3) * TAU), p = polar(5, (j / 18) * TAU, m); return w.p([-23, yR + p[0], TZ - 14 + p[1]]); }), { fill: shade(look.brass, -0.6), stroke: look.edge, width: 0.8 }); }, { layer: 8 });
  // the two flashes
  const d = (T - Math.floor(T)) * RUN * LOOP, way = (d, M, ax) => { let k = d - LAMP; if (k < 0) return [k, 0, Z]; if (k < M) return on(k, ax); k -= M; if (k < M) return on(M - k, ax); return [0, -Math.min(DOWN, k - M), Z]; };
  for (const [L, ax] of [[X, 0], [Y, 1]]) { const a = clamp((d - 14) / 24) * clamp(1 - (d - home(L)) / 40); if (a > 0.01) w.paint([0, 0, Z], () => { for (let i = 7; i > 0; i--) g.line([w.p(way(d - i * 7, L - 8, ax)), w.p(way(d - i * 7 + 7, L - 8, ax))], { stroke: look.light, thick: 8 - i * 0.8, alpha: a * (0.6 - i * 0.07), cap: "butt" }); flash(g, look, w.p(way(d, L - 8, ax)), 7.5, { alpha: a }); }, { layer: d > LAMP + 2 * (L - 8) + 24 ? 3.6 : 9 }); } // on its way home a flash goes in behind the box
  w.done();
}
