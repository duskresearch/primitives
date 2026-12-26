// The small car that weighs as much as the air above your head and shoulders, and the pushes that hold each other off. Used by pressure.mjs.
import { clamp, hash, phase, spread, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

const K = 92; // units in a meter, the same for the car and the person
/** A small two-door car of about 1,000 kg, 3.55 m long and 1.49 m high, standing with its wheels at [X, Y] and facing left. */
export function car(g, look, [X, Y]) {
  const m = (x, y) => [X + x * K, Y - y * K], M = (L) => L.map(([x, y]) => m(x, y)), rim = look.edge, C = mix(look.grass, look.sea, 0.34), pale = mix(look.paper, look.cloud, 0.5), chrome = mix(look.cloud, look.storm, 0.18), wheels = [-1.13, 1.17];
  g.shadow([X + 8, Y + 1], 1.86 * K, 10, 0.6);
  const body = M(through([[-1.6, 0.2], [-1.74, 0.27], [-1.77, 0.42], [-1.76, 0.58], [-1.69, 0.74], [-1.5, 0.84], [-1.2, 0.91], [-0.94, 0.96], [-0.74, 1.14], [-0.5, 1.34], [-0.24, 1.445], [0.14, 1.49], [0.54, 1.48], [0.9, 1.41], [1.2, 1.25], [1.42, 1.04], [1.62, 0.9], [1.74, 0.74], [1.77, 0.5], [1.75, 0.28], [1.6, 0.2], [0.8, 0.18], [0, 0.18], [-0.8, 0.18]], 8, true));
  g.poly(body, { fill: g.linear(m(-0.6, 1.5), m(0.3, 0.15), [[0, shade(C, 0.5)], [0.3, shade(C, 0.2)], [0.55, C], [0.8, shade(C, -0.24)], [1, shade(C, -0.42)]]) });
  g.with({ clip: body }, () => {
    g.line(M(through([[-1.76, 0.62], [-1.2, 0.7], [0, 0.735], [1.2, 0.74], [1.78, 0.68]], 8)), { stroke: shade(C, 0.62), thick: 3.2, alpha: 0.85 }).line(M(through([[-1.76, 0.585], [-1.2, 0.665], [0, 0.7], [1.2, 0.705], [1.78, 0.645]], 8)), { stroke: shade(C, -0.42), thick: 1.6, alpha: 0.6 });
    for (const x of wheels) g.circle(m(x, 0.29), 0.36 * K, { fill: shade(look.night, -0.25), stroke: rim, width: 1.2 });
    g.rect(m(-1.8, 0.24)[0], m(0, 0.24)[1], 3.6 * K, 8, { fill: shade(C, -0.55), alpha: 0.7 });
  });
  g.poly(body, { stroke: rim, width: 1.7 });
  // the windows, with the sky in them
  const front = M([[-0.79, 0.98], [-0.44, 1.31], [-0.2, 1.385], [0.3, 1.41], [0.3, 0.985]]), back = M([[0.39, 0.985], [0.39, 1.41], [0.66, 1.39], [0.93, 1.31], [1.17, 1.13], [1.27, 1.0]]);
  for (const w of [front, back]) { g.poly(w, { fill: g.linear(m(0, 1.4), m(0.3, 0.95), [[0, mix(look.cold, look.night, 0.45)], [1, mix(look.cold, look.ground, 0.45)]]) }); g.with({ clip: w }, () => { for (const [x, d] of [[-0.42, 0.16], [-0.16, 0.05], [0.62, 0.12]]) g.poly(M([[x, 0.9], [x + d, 0.9], [x + d + 0.32, 1.5], [x + 0.32, 1.5]]), { fill: look.cloud, alpha: 0.3 }); }); g.poly(w, { stroke: rim, width: 1.3, join: "round" }); }
  // the door, its handle, and what it weighs
  g.line(M(through([[-0.82, 0.95], [-0.83, 0.74], [-0.77, 0.52], [-0.72, 0.3]], 8)), { stroke: rim, width: 1.1 }).line(M([[0.34, 1.42], [0.34, 0.3], [-0.72, 0.3]]), { stroke: rim, width: 1.1 });
  g.poly(M([[0.1, 0.835], [0.28, 0.835], [0.28, 0.865], [0.1, 0.865]]), { fill: chrome, stroke: rim, width: 0.9 });
  g.type("1,000 kg", m(-0.24, 0.42), 22, { fill: pale, anchor: "middle", weight: 600 });
  g.poly(M([[-0.8, 1.0], [-0.92, 1.02], [-0.93, 1.12], [-0.81, 1.12]]), { fill: shade(C, -0.1), stroke: rim, width: 1.1 });
  // bumpers and lamps
  for (const L of [[[-1.83, 0.4], [-1.8, 0.33], [-1.5, 0.31]], [[1.83, 0.42], [1.8, 0.34], [1.54, 0.31]]]) g.line(M(L), { stroke: rim, thick: 8.6, cap: "round", join: "round" }).line(M(L), { stroke: chrome, thick: 6, cap: "round", join: "round" }).line(M(L.map(([x, y]) => [x, y + 0.014])), { stroke: shade(look.cloud, 0.8), thick: 1.6, cap: "round" });
  g.ellipse(m(-1.655, 0.62), 0.062 * K, 0.105 * K, { fill: look.paper, stroke: rim, width: 1.3 }, 0.16).ellipse(m(-1.67, 0.65), 0.026 * K, 0.045 * K, { fill: shade(look.cloud, 0.9) }, 0.16).ellipse(m(1.72, 0.66), 0.035 * K, 0.08 * K, { fill: mix(look.sun, look.soil, 0.55), stroke: rim, width: 1.2 });
  for (const x of wheels) { const c = m(x, 0.29); g.circle(c, 0.29 * K, { fill: mix(look.night, look.edge, 0.5), stroke: rim, width: 1.3 }).circle(c, 0.25 * K, { stroke: mix(look.night, look.ground, 0.35), width: 1 }).circle(c, 0.185 * K, { fill: g.linear([c[0] - 12, c[1] - 14], [c[0] + 12, c[1] + 14], [[0, shade(chrome, 0.6)], [0.5, chrome], [1, shade(chrome, -0.4)]]), stroke: rim, width: 1.2 }).circle(c, 0.1 * K, { fill: g.linear([c[0] - 6, c[1] - 7], [c[0] + 6, c[1] + 7], [[0, shade(chrome, 0.7)], [1, shade(chrome, -0.25)]]), stroke: rim, width: 0.9 }); }
}

/** You, seen from behind in a yellow raincoat, hands in your pockets. Feet at [X, Y], h high. */
export function you(g, look, [X, Y], h) {
  const M = (L) => L.map(([x, y]) => [X + x * h, Y - y * h]), curve = (L, closed) => M(through(L, 8, closed)), rim = look.edge, C = look.sun, dark = mix(look.night, look.cold, 0.3), wool = mix(look.cloud, look.paper, 0.4), fine = clamp(2.2 - g.px * 4), o = { stroke: rim, width: 1.4 }, thin = { stroke: shade(C, -0.55), width: 1, alpha: 0.75 * fine };
  g.shadow([X + h * 0.05, Y], h * 0.2, h * 0.026, 0.7);
  for (const m of [-1, 1]) {
    g.poly(M([[m * 0.014, 0.12], [m * 0.018, 0.4], [m * 0.09, 0.4], [m * 0.082, 0.12]]), { fill: shade(dark, m < 0 ? 0.12 : -0.18), ...o });
    g.poly(curve([[m * 0.01, 0.004], [m * 0.008, 0.06], [m * 0.012, 0.165], [m * 0.05, 0.172], [m * 0.088, 0.165], [m * 0.086, 0.08], [m * 0.094, 0.004], [m * 0.05, -0.004]], true), { fill: g.linear([X + m * 0.05 * h - 0.04 * h, 0], [X + m * 0.05 * h + 0.045 * h, 0], [[0, shade(look.cold, 0.22)], [0.4, look.cold], [1, shade(look.cold, -0.4)]]), ...o });
    g.line(M([[m * 0.014, 0.146], [m * 0.086, 0.146]]), { stroke: shade(look.cold, 0.45), width: 1, alpha: 0.7 * fine }).line(M([[m * 0.01, 0.018], [m * 0.093, 0.018]]), { stroke: rim, width: 1, alpha: fine });
  }
  // the coat, wider at the hem, open a little at the back
  g.poly(curve([[-0.04, 0.845], [-0.095, 0.805], [-0.112, 0.72], [-0.11, 0.6], [-0.118, 0.45], [-0.134, 0.32], [-0.07, 0.307], [0, 0.304], [0.07, 0.307], [0.134, 0.32], [0.118, 0.45], [0.11, 0.6], [0.112, 0.72], [0.095, 0.805], [0.04, 0.845]], true), { fill: g.linear([X - 0.13 * h, 0], [X + 0.13 * h, 0], [[0, shade(C, 0.1)], [0.25, shade(C, 0.38)], [0.55, C], [1, shade(C, -0.36)]]), ...o });
  g.poly(M([[0, 0.45], [-0.007, 0.306], [0.013, 0.306]]), { fill: shade(C, -0.55) });
  g.line(curve([[-0.1, 0.7], [-0.05, 0.676], [0, 0.67], [0.05, 0.676], [0.1, 0.7]]), thin).line(M([[0, 0.67], [0, 0.45]]), thin).line(curve([[-0.13, 0.338], [-0.06, 0.325], [-0.01, 0.323]]), thin).line(curve([[0.13, 0.338], [0.06, 0.325], [0.016, 0.323]]), thin).line([curve([[-0.072, 0.6], [-0.066, 0.5], [-0.078, 0.38]]), curve([[0.062, 0.62], [0.07, 0.5], [0.066, 0.4]])], { ...thin, alpha: 0.4 * fine });
  // sleeves, bent so the hands reach the pockets
  for (const m of [-1, 1]) {
    g.poly(curve([[m * 0.078, 0.812], [m * 0.122, 0.778], [m * 0.148, 0.69], [m * 0.165, 0.595], [m * 0.156, 0.55], [m * 0.132, 0.492], [m * 0.102, 0.47], [m * 0.092, 0.498], [m * 0.112, 0.565], [m * 0.108, 0.66], [m * 0.094, 0.73]], true), { fill: g.linear([X + m * 0.125 * h - 0.04 * h, 0], [X + m * 0.125 * h + 0.045 * h, 0], [[0, shade(C, m < 0 ? 0.45 : 0.05)], [0.5, shade(C, m < 0 ? 0.12 : -0.18)], [1, shade(C, m < 0 ? -0.16 : -0.46)]]), ...o });
    g.line(curve([[m * 0.162, 0.585], [m * 0.138, 0.59], [m * 0.122, 0.606]]), thin).line(curve([[m * 0.16, 0.566], [m * 0.142, 0.562], [m * 0.13, 0.55]]), thin);
  }
  // hair, the wool hat with its bobble, and the hood lying on the shoulders
  for (const m of [-1, 1]) g.ellipse([X + m * 0.056 * h, Y - 0.898 * h], 0.011 * h, 0.018 * h, { fill: shade(look.soil, 0.25), stroke: rim, width: 1.1 });
  g.poly(curve([[-0.052, 0.94], [-0.057, 0.89], [-0.048, 0.845], [0, 0.832], [0.048, 0.845], [0.057, 0.89], [0.052, 0.94]], true), { fill: g.linear([X - 0.06 * h, 0], [X + 0.06 * h, 0], [[0, shade(look.soil, -0.3)], [0.4, shade(look.soil, -0.45)], [1, shade(look.soil, -0.65)]]), ...o });
  g.poly(curve([[-0.092, 0.812], [-0.07, 0.852], [0, 0.866], [0.07, 0.852], [0.092, 0.812], [0.05, 0.765], [0, 0.745], [-0.05, 0.765]], true), { fill: g.linear(M([[-0.08, 0.86]])[0], M([[0.07, 0.75]])[0], [[0, shade(C, 0.4)], [0.5, shade(C, 0.02)], [1, shade(C, -0.34)]]), ...o }).line(curve([[-0.074, 0.826], [-0.04, 0.842], [0, 0.847], [0.04, 0.842], [0.074, 0.826]]), { ...thin, width: 1.3 }).line(curve([[-0.03, 0.8], [0, 0.782], [0.032, 0.8]]), { ...thin, alpha: 0.5 * fine });
  const hat = curve([[-0.062, 0.915], [-0.06, 0.955], [-0.036, 0.985], [0, 0.994], [0.036, 0.985], [0.06, 0.955], [0.062, 0.915], [0, 0.906]], true), cloth = g.linear([X - 0.06 * h, Y - h], [X + 0.06 * h, Y - 0.9 * h], [[0, shade(wool, 0.6)], [0.5, wool], [1, mix(wool, look.storm, 0.5)]]);
  g.circle([X, Y - 1.004 * h], 0.021 * h, { fill: cloth, ...o }).poly(hat, { fill: cloth, ...o });
  g.with({ clip: hat }, () => g.line([-3, -2, -1, 0, 1, 2, 3].map((i) => M([[i * 0.017, 0.9], [i * 0.013, 1]])), { stroke: mix(wool, look.storm, 0.55), width: 1, alpha: 0.6 * fine }).line(curve([[-0.066, 0.936], [0, 0.928], [0.066, 0.936]]), { stroke: rim, width: 1, alpha: 0.7 * fine }));
}

// where the air pushes on a body: [out from the middle, height, direction x, y], as shares of its height
const SPOTS = [[0, 1.02, 0, 1], ...[[0.146, 0.72], [0.17, 0.585], [0.126, 0.4]].flatMap(([x, y]) => [[-x, y, 1, 0], [x, y, -1, 0]])];
/** The air around a person, and the pushes in and out. Both arrows of a pair are equally long. Call once with under: true, behind the person, and once in front. */
export function pushed(g, look, { at: [X, Y], h, k, t, air, under = false }) {
  if (under) { for (let i = 0; i < 900; i++) { const x = X + 215 * spread(i, 181), y = Y - 0.55 * h + 175 * spread(i, 182), q = Math.hypot(x - X, y - Y + 0.55 * h) / 190, e = clamp(k * 2.2 - hash(i, 183) * 1.1) * clamp((1 - q) * 3) * clamp((x - X + 106) / 26); if (e < 0.02 || y > Y - 3 || (Math.abs(x - X) < h * 0.19 && y > Y - h * 1.06)) continue; g.circle([x + Math.sin(t * 1.4 + i) * 1.2, y + Math.cos(t * 1.2 + i * 2) * 1.2], 1.25, { fill: shade(air, -0.4), alpha: 0.75 * e }); } return; }
  const L = 15.5;
  SPOTS.forEach(([x, y, dx, dy], i) => { const u = phase(k, 0.45 + 0.05 * i, 0.68 + 0.05 * i), a = [X + x * h, Y - y * h], p = (d) => [a[0] - dx * d, a[1] - dy * d]; if (u < 0.02) return; g.arrow(p(3.5 + L * u), p(3.5), { stroke: shade(air, -0.2), width: 3.8, head: 12, alpha: clamp(u * 3) }).arrow(p(-3.5 - L * u), p(-3.5), { stroke: shade(air, -0.5), width: 3.8, head: 12, alpha: clamp(u * 3) }); });
}
