// The model on the axial tilt page: a round enamel table with the year engraved around its edge, and Earth as a desk globe on a brass stand.
import { TAU, add, perp, polar, rad, range, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { earth, facing } from "./parts.mjs";

export const YEAR = [["January", 31], ["February", 28], ["March", 31], ["April", 30], ["May", 31], ["June", 30], ["July", 31], ["August", 31], ["September", 30], ["October", 31], ["November", 30], ["December", 31]];
export const TOP = 1.8, ARM = 1.13, HIGH = 1.74;

/** The table. S: how big the globes are. F: the radius of the path. yaw: how far the view is turned. feet: where the stands are, as [degrees around the path, how dark their shadows are]. Its top lies HIGH * S under the Sun. */
export function table(w, look, { S, F, yaw, feet }) {
  const { g } = w, T = F + 1.24 * S, z = -HIGH * S, flat = Math.max(w.eye[2], 0.01), c = w.p([0, 0, z]), low = w.p([0, 0, z - 0.2 * S]), { brass } = look, enamel = mix(look.ground, look.sea, 0.4), turn = (q) => -rad(q + yaw), at = (r, q) => polar(r, turn(q));
  const metal = g.linear([c[0] - T, 0], [c[0] + T, 0], [[0, shade(brass, -0.62)], [0.08, shade(brass, -0.3)], [0.2, shade(brass, 0.5)], [0.36, brass], [0.62, shade(brass, -0.3)], [0.86, shade(brass, -0.12)], [1, shade(brass, -0.66)]]);
  g.poly([...range(73, (i) => add(low, [-T * Math.cos((Math.PI * i) / 72), T * flat * Math.sin((Math.PI * i) / 72)])), [c[0] + T, c[1]], [c[0] - T, c[1]]], { fill: metal, stroke: look.edge, width: 1.6 });
  g.ellipse(c, T, T * flat, { fill: metal, stroke: look.edge, width: 1.4 });
  const R = T - 0.1 * S, m0 = F + 0.5 * S, m1 = R - 0.04 * S, gold = mix(brass, look.light, 0.45);
  g.with({ at: c, scale: [1, flat] }, () => {
    // lamplight falls off across the enamel
    g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, mix(enamel, look.light, 0.85)], [0.16, mix(enamel, look.sun, 0.62)], [0.36, mix(enamel, look.sun, 0.24)], [0.62, shade(enamel, 0.02)], [1, shade(enamel, -0.34)]]), stroke: look.edge, width: 1.2 });
    g.poly(range(48, (i) => { const a = i * 7.5, o = i % 2 ? 0.62 : 0.8; return [at(F * 0.36, a - 2.4), at(F * o, a), at(F * 0.36, a + 2.4)]; }), { fill: g.radial([0, 0], F * 0.8, [[0.4, alpha(brass, 0.85)], [1, alpha(brass, 0.32)]]) });
    for (const [r, k] of [[F * 0.34, 1.6], [F * 0.355, 0.8], [m0, 1.4], [m1, 1.4], [m0 + 0.09 * S, 0.7]]) g.circle([0, 0], r, { stroke: gold, width: k, alpha: 0.75 });
    // the path is a brass rail let into a groove
    g.circle([0, 0], F, { stroke: look.edge, thick: 0.1 * S }).circle([0, 0], F, { stroke: gold, thick: 0.045 * S });
    // one tick for every day, a line for every month. June 21 stands at 0 degrees
    let d = -171; const days = [], ends = [], names = [];
    for (const [name, n] of YEAR) { ends.push([at(m0, (d * 360) / 365), at(m1, (d * 360) / 365)]); names.push([name, ((d + n / 2) * 360) / 365]); for (let i = 0; i < n; i++, d++) days.push([at(m0, (d * 360) / 365), at(m0 + 0.09 * S, (d * 360) / 365)]); }
    g.line(days, { stroke: gold, width: 0.7, alpha: 0.6, cap: "butt" }).line(ends, { stroke: gold, width: 1.2, alpha: 0.75, cap: "butt" });
    for (const [name, q] of names) { const a = turn(q), near = Math.sin(a) > -0.05; g.type(name, polar((m0 + m1) / 2 + 0.05 * S, a), 0.3 * S, { fill: look.cream, alpha: 0.86, rot: a + (near ? -1 : 1) * (Math.PI / 2) }); }
    // what stands on it throws its shadow away from the lamp
    g.with({ clip: range(97, (i) => polar(R, (i / 96) * TAU)) }, () => {
      const far = F * 1.55, fade = g.radial([0, 0], far, [[F / far, alpha(look.shadow, 0.75)], [1, alpha(look.shadow, 0.12)]]);
      for (const [q, k] of feet) { const o = at(F, q); g.shadow(at(F + 0.62 * S, q), 0.98 * S, 0.98 * S, 0.55 * k).shadow(o, 0.62 * S, 0.62 * S, 0.8 * k); const n = polar(1, turn(q) + Math.PI / 2), u = polar(1, turn(q)); g.poly([add(o, n, 0.06 * S), add(polar(far, turn(q)), n, 0.1 * S), add(polar(far, turn(q)), n, -0.1 * S), add(o, n, -0.06 * S)].map((p) => add(p, u, 0.1)), { fill: fade, alpha: k }); }
    });
  });
}

// a straight brass rod between two points on the page, rounded by light from the upper left
const rod = (g, look, a, b, thick) => { const d = unit(sub(b, a)), n = perp(d), k = n[0] + n[1] > 0 ? -1 : 1, q = add(a, n, (k * thick) / 2), e = add(a, n, (-k * thick) / 2); return g.line([a, b], { stroke: look.edge, thick: thick + 2.2 * g.px, cap: "butt" }).line([a, b], { stroke: g.linear(q, e, [[0, look.brass], [0.24, shade(look.brass, 0.55)], [0.5, look.brass], [1, shade(look.brass, -0.42)]]), thick, cap: "butt" }); };
const knob = (w, look, at, r, color, depth) => w.sphere({ at, r, color, gloss: 0.6, depth });

/** Something round on a turned brass column. r: the radius of its foot. up: how high its bottom is above the table. */
export function column(w, look, [x, y], S, z, r, up, nudge = 0) {
  const { g } = w, { brass } = look, flat = Math.max(w.eye[2], 0.01), tall = Math.sqrt(1 - flat * flat), c = w.p([x, y, z]), at = (a, h) => [c[0] + a * S, c[1] - h * S * tall], e = { stroke: look.edge, width: 1.1 };
  const metal = (k) => g.linear(at(-k, 0), at(k, 0), [[0, shade(brass, -0.35)], [0.24, shade(brass, 0.5)], [0.46, brass], [0.8, shade(brass, -0.32)], [1, shade(brass, -0.55)]]), disc = (k, h) => g.ellipse(at(0, h), k * S, k * S * flat, { fill: metal(k), ...e });
  const form = [[r * 0.6, 0.055], [r * 0.3, 0.12], [0.05, 0.19], [0.046, 0.22], [0.088, 0.25], [0.088, 0.285], [0.046, 0.32], [0.052, Math.max(0.35, up - 0.06)]];
  w.paint([x, y, 0], () => {
    disc(r, 0); g.rect(c[0] - r * S, c[1] - 0.055 * S * tall, 2 * r * S, 0.055 * S * tall, { fill: metal(r) }); disc(r, 0.055); g.ellipse(at(0, 0.055), r * 0.8 * S, r * 0.8 * S * flat, { stroke: shade(brass, 0.45), width: 0.9, alpha: 0.8 });
    g.poly([...form.map(([a, h]) => at(-a, h)), ...form.toReversed().map(([a, h]) => at(a, h))], { fill: metal(0.09), ...e });
  }, { nudge });
}

/** Earth as a desk globe. at: its middle. tilt: how far the axis leans, always toward -x. lo: the longitude that faces you. arrow: a line carried on from the north end, that many globes long. */
export function globe(w, look, { at, S, tilt, lo, clouds = 1, air = 1, arrow = 0 }) {
  const { g } = w, n = [-Math.sin(rad(tilt)), 0, Math.cos(rad(tilt))], up = (k) => at.map((v, i) => v + n[i] * S * k), d0 = w.depth(at), z = -HIGH * S, north = w.depth(up(1)) < d0, th = 0.05 * S;
  column(w, look, at, S, z, 0.36, HIGH - ARM, 5 * S);
  // the arm: half a ring from pole to pole, engraved every ten degrees. The half behind the globe is painted first
  const ring = (k) => range(91, (i) => { const a = rad(tilt + 2 * i); return [at[0] - S * k * Math.sin(a), at[1], at[2] + S * k * Math.cos(a)]; }), arc = ring(ARM), side = arc.map((p) => w.depth(p) <= d0);
  const band = (front) => { for (const [k, thick, stroke, trim] of [[ARM, 0.095 * S + 2.2 * g.px, look.edge, 1], [ARM, 0.095 * S, look.brass, 0], [ARM - 0.033, 0.028 * S, shade(look.brass, -0.34), 0], [ARM + 0.022, 0.024 * S, shade(look.brass, 0.55), 0]]) { const pts = ring(k).map(w.p), runs = []; let cur = []; pts.forEach((p, i) => { if (side[i] === front || (!trim && (side[i - 1] === front || side[i + 1] === front))) cur.push(p); else { if (cur.length > 1) runs.push(cur); cur = []; } }); if (cur.length > 1) runs.push(cur); if (runs.length) g.line(runs, { stroke, thick, cap: "butt" }); }
    const ticks = range(19, (i) => i * 5).filter((i) => side[i] === front && i > 2 && i < 88).map((i) => [ring(ARM - 0.04)[i], ring(ARM + (i % 15 ? 0.005 : 0.03))[i]].map(w.p)); if (ticks.length && S / g.px > 90) g.line(ticks, { stroke: look.edge, width: 1.1, alpha: 0.75, cap: "butt" }); };
  w.paint(at, () => band(false), { nudge: 4 * S }).paint(at, () => band(true), { nudge: -3 * S });
  knob(w, look, [at[0], at[1], at[2] - S * ARM], 0.085 * S, look.brass, d0 + 3.9 * S);
  const pole = (s, end, r, color) => { const front = north === s > 0, k = front ? -1 : 1; w.paint(at, () => { rod(g, look, w.p(up(s * 0.985)), w.p(up(s * end)), th); rod(g, look, w.p(up(s * 1.05)), w.p(up(s * 1.21)), th * 2.1); rod(g, look, w.p(up(s * 1.21)), w.p(up(s * 1.24)), th * 1.5); }, { nudge: k * 3.5 * S }); knob(w, look, up(s * end), r * S, color, d0 + k * 3.6 * S); };
  pole(-1, 1.3, 0.045, look.brass); pole(1, TOP, 0.088, look.rust);
  const E = { at, r: S, sun: [0, 0, 0], tilt, lean: 180, clouds, air, cities: 0.9 }; E.spin = facing(E, lo, at.map((v, i) => v + w.eye[i] * 1e4)); earth(w, look, E);
  if (arrow > 0.02) w.paint(at, () => g.arrow(w.p(up(TOP + 0.14)), w.p(up(TOP + 0.14 + arrow)), { stroke: mix(look.cream, look.rust, 0.3), width: 1.6, dash: [8, 6], head: 11 }), { nudge: -3.7 * S });
  return up;
}
