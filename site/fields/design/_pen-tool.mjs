// Things only the pen tool page needs: the bird's outline with movable handles, one hand's shake, the brass levers and the pen.
import { add, clamp, cubic, length, lerp, perp, range, smooth, sub, unit, wobble } from "../../engine/math.mjs";
import { SERIF } from "../../engine/draw.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { BIRD } from "./parts.mjs";

// ---- The outline. Eleven points of the shared bird, in its own 520 x 420 units. Four are corners: the tip of the beak, the throat and the end of the tail.
// At the other seven the two handles are laid exactly in one line here, which moves the outline by less than its own width.
export const CROWN = 0, BROW = 1, TIP = 2, THROAT = 3, BREAST = 4, NAPE = 10, STEPS = 44, CORNERS = [TIP, THROAT, 7, 8];
export const POINTS = BIRD.body.map((n, i) => { if (CORNERS.includes(i)) return n; const d = unit(sub(unit(n.out), unit(n.in))); return { p: n.p, out: add([0, 0], d, Math.hypot(...n.out)), in: add([0, 0], d, -Math.hypot(...n.in)) }; });
const at = (n, m, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [0, 1].map((k) => a * n.p[k] + b * (n.p[k] + n.out[k]) + c * (m.p[k] + m.in[k]) + d * m.p[k]); };
/** Which way the line is heading at t between two points: a blend of the first handle, the gap between the knobs and the second handle. */
export const heading = (n, m, t) => { const u = 1 - t, a = u * u, b = 2 * u * t, c = t * t; return unit([0, 1].map((k) => a * n.out[k] + b * (m.p[k] + m.in[k] - n.p[k] - n.out[k]) - c * m.in[k])); };
export const place = at;

// ---- One hand's shake: how far off it is after going a share u of the way around. The same hand draws the line and sets the points.
const shaky = (u, k) => 6 * wobble(u * 23, 5 + k) + 4.8 * wobble(u * 61, 15 + k) + 1.9 * wobble(u * 131, 25 + k);
export const slipAt = (u) => [shaky(u, 0), shaky(u, 1)];
// how far around the outline each point lies, starting and ending at the breast
const lap = (() => { const n = POINTS.length, L = range(n, (i) => length(range(STEPS + 1, (j) => at(POINTS[i], POINTS[(i + 1) % n], j / STEPS)))), all = L.reduce((a, b) => a + b), out = []; let run = 0; for (let k = 0; k < n; k++) { const i = (BREAST + k) % n; out[i] = [run / all, L[i] / all]; run += L[i]; } return out; })();
/** Where point i sits in the list that outline() returns. */
export const index = (i) => ((i - BREAST + POINTS.length) % POINTS.length) * STEPS;
/** Share of the way around at t past point i. */
export const share = (i, t = 0) => lap[i][0] + lap[i][1] * t;
/** The outline as points, from the breast all the way around. shake 0-1 adds the hand's wobble to the line itself, run 0-1 is how far around the hand has gone. */
export function outline(nodes, shake = 0, run = 1) {
  const out = [], n = nodes.length;
  for (let k = 0; k < n; k++) { const i = (BREAST + k) % n, a = nodes[i], b = nodes[(i + 1) % n]; for (let j = 0; j < STEPS + (k === n - 1 ? 1 : 0); j++) { const p = at(a, b, j / STEPS), u = share(i, j / STEPS), w = shake * (run >= 1 ? 1 : clamp((run - u) * 40)); out.push(w ? add(p, slipAt(u), w) : p); } }
  return out;
}

// ---- Brass
const ball = (g, look, c, r) => { g.circle(add(c, [r * 0.34, r * 0.5]), r * 1.04, { fill: look.shadow, alpha: 0.34 }); g.circle(c, r, { fill: g.radial(c, r, [[0, shade(look.brass, 0.72)], [0.3, shade(look.brass, 0.24)], [0.62, look.brass], [0.86, shade(look.brass, -0.42)], [1, shade(look.brass, -0.24)]], add(c, [-r * 0.34, -r * 0.4])), stroke: look.edge, width: 1.1 }); if (r / g.px > 9) g.ellipse(add(c, [-r * 0.36, -r * 0.44]), r * 0.2, r * 0.13, { fill: look.paper, alpha: 0.9 }, -0.75); };
/** A handle: a turned rod from a point to a round knob. s is the size of the stud it slides out of. */
export function lever(g, look, p, v, s, o = {}) {
  const L = Math.hypot(...v); if (L < s * 0.3) return g;
  const e = add(p, v), d = unit(v), n = perp(d), up = n[0] * -0.55 + n[1] * -0.8 > 0 ? 1 : -1, w = s * 0.17, r = s * (o.knob ?? 0.46);
  g.line([add(p, [s * 0.1, s * 0.16]), add(e, [s * 0.1, s * 0.16])], { stroke: look.shadow, thick: w * 1.5, alpha: 0.32 });
  g.line([p, e], { stroke: look.edge, thick: w + 2.4 * g.px, cap: "butt" }).line([p, e], { stroke: look.brass, thick: w, cap: "butt" }).line([add(p, n, up * w * 0.2), add(e, n, up * w * 0.2)], { stroke: shade(look.brass, 0.7), thick: w * 0.26, cap: "butt" }).line([add(p, n, -up * w * 0.32), add(e, n, -up * w * 0.32)], { stroke: shade(look.brass, -0.4), thick: w * 0.3, cap: "butt" });
  if (L > s) { const c = add(e, d, -r * 0.95); g.line([add(c, d, -s * 0.12), add(c, d, s * 0.06)], { stroke: look.edge, thick: w * 1.9 + 2.2 * g.px, cap: "butt" }).line([add(c, d, -s * 0.12), add(c, d, s * 0.06)], { stroke: shade(look.brass, 0.12), thick: w * 1.9, cap: "butt" }); }
  ball(g, look, e, r); return g;
}
/** One place the handle passes on its way: a bare rod, no knobs. */
export function rod(g, look, a, b, s) {
  const d = unit(sub(b, a)), n = perp(d), up = n[0] * -0.55 + n[1] * -0.8 > 0 ? 1 : -1, w = s * 0.17, sh = [s * 0.1, s * 0.16];
  return g.line([add(a, sh), add(b, sh)], { stroke: look.shadow, thick: w * 1.4, alpha: 0.26 }).line([a, b], { stroke: look.edge, thick: w + 2.2 * g.px }).line([a, b], { stroke: shade(look.brass, 0.12), thick: w }).line([add(a, n, up * w * 0.2), add(b, n, up * w * 0.2)], { stroke: shade(look.brass, 0.7), thick: w * 0.26 });
}
/** The square stud on a point, pressed into the page. drop 0-1: it comes down from above. */
export function stud(g, look, p, s, drop = 1) {
  if (drop <= 0.02) return g;
  const k = lerp(1.9, 1, smooth(drop)), h = (s * k) / 2, up = (1 - smooth(drop)) * s, B = look.brass;
  return g.with({ at: p, alpha: clamp(drop * 4) }, () => {
    for (const m of [1, 0.6]) g.rect(-h + (s * 0.12 + up * 0.7) * m, -h + (s * 0.17 + up) * m, 2 * h, 2 * h, { fill: look.shadow, alpha: 0.22, r: h * 0.2 });
    g.rect(-h, -h, 2 * h, 2 * h, { fill: g.linear([-h, -h], [h, h], [[0, shade(B, 0.66)], [0.5, shade(B, 0.05)], [1, shade(B, -0.42)]]), stroke: look.edge, width: 1.3, r: h * 0.16 });
    g.rect(-h * 0.62, -h * 0.62, h * 1.24, h * 1.24, { fill: g.linear([-h * 0.6, -h * 0.6], [h * 0.6, h * 0.6], [[0, shade(B, -0.1)], [1, shade(B, 0.5)]]), r: h * 0.08 });
    if (h / g.px > 14) g.rect(-h * 0.62, -h * 0.62, h * 1.24, h * 1.24, { stroke: shade(B, -0.45), width: 0.8, r: h * 0.08 });
  });
}

// ---- The pen: a brass nib in a green holder. Its own units: the tip is at 0,0 and the holder runs along +x.
const side = (y) => [...cubic([0.4, 1.2 * y], [20, 4 * y], [46, 14 * y], [70, 24.5 * y], 22), ...cubic([70, 24.5 * y], [83, 30 * y], [97, 32 * y], [110, 29 * y], 14).slice(1), ...cubic([110, 29 * y], [124, 25.6 * y], [132, 20.6 * y], [152, 20.4 * y], 14).slice(1)];
const NIB = [...side(-1), ...side(1).reverse()], INNER = [...cubic([50, -9], [70, -18], [82, -24.6], [98, -24.6], 14), ...cubic([98, -24.6], [116, -24.6], [122, -16], [146, -15.6], 12).slice(1)];
const HOLDER = [[166, 22.5], [172, 24.5], ...range(25, (i) => { const u = i / 24; return [172 + 470 * u, 24.5 + 5.5 * Math.sin(Math.PI * Math.min(1, u * 1.25)) - 9 * u ** 2.2]; })];
const both = (h) => [...h.map(([x, y]) => [x, -y]), ...[...h].reverse()], BODY = [...side(-1), ...HOLDER.map(([x, y]) => [x, -y]), ...[...HOLDER].reverse(), ...side(1).reverse()];
/** tip: where it touches. a: the way the holder points, in radians. k: size. up 0-1: how far it is lifted off the page. */
export function pen(g, look, tip, a, k = 1, up = 0) {
  const B = look.brass, E = look.enamel, lit = -Math.sin(a) * -0.55 + Math.cos(a) * -0.84 > 0 ? 1 : -1; // which edge faces the light, the +y one or the -y one
  const across = (w, stops) => g.linear([0, lit * w], [0, -lit * w], stops);
  // it leans over the page, so its shadow leaves it at the tip and swings away behind
  for (const m of range(16)) g.with({ at: add(tip, [up * (14 + m), up * (20 + m * 1.4)]), rot: a + lerp(0.03, 0.2, m / 15), scale: k }, () => g.poly(BODY, { fill: look.shadow, alpha: 0.029 }));
  return g.with({ at: tip, rot: a, scale: k }, () => {
    // the holder
    g.poly(both(HOLDER), { fill: across(30, [[0, shade(E, -0.05)], [0.14, shade(E, 0.18)], [0.25, shade(E, 0.62)], [0.33, shade(E, 0.2)], [0.6, shade(E, -0.12)], [0.86, shade(E, -0.52)], [1, shade(E, -0.36)]]), stroke: look.edge, width: 1.4 });
    // the collar, with two grooves
    const collar = [[148, 21.4], [151, 24.4], [167, 25.4], [170, 23.6]];
    g.poly(both(collar), { fill: across(26, [[0, shade(B, -0.1)], [0.18, shade(B, 0.3)], [0.28, shade(B, 0.84)], [0.4, shade(B, 0.2)], [0.7, shade(B, -0.3)], [0.92, shade(B, -0.56)], [1, shade(B, -0.3)]]), stroke: look.edge, width: 1.3 });
    g.line([156, 162].map((x) => [[x, -24.6], [x, 24.6]]), { stroke: look.edge, width: 1, alpha: 0.75, cap: "butt" });
    // the nib: one curved sheet of brass, so a bright band lies beside a dark one
    g.poly(NIB, { fill: across(31, [[0, shade(B, 0.02)], [0.1, shade(B, 0.34)], [0.3, shade(B, 0.86)], [0.4, shade(B, 0.42)], [0.52, shade(B, 0.06)], [0.74, shade(B, -0.28)], [0.93, shade(B, -0.52)], [1, shade(B, -0.24)]]), stroke: look.edge, width: 1.4 });
    g.with({ clip: NIB }, () => {
      g.poly(NIB, { fill: g.linear([0, 0], [152, 0], [[0, alpha(look.paper, 0)], [0.62, alpha(look.paper, 0)], [0.74, alpha(look.paper, 0.34)], [0.86, alpha(look.paper, 0)], [1, alpha(look.edge, 0.3)]]) });
      for (const y of [1, -1]) g.line(INNER.map(([x, v]) => [x, v * y]), { stroke: look.edge, width: 1, alpha: 0.62 }).line(INNER.map(([x, v]) => [x + 0.5, v * y + lit * 0.9]), { stroke: look.paper, width: 0.8, alpha: 0.5 });
    });
    g.line([[3, 0], [76, 0]], { stroke: look.edge, thick: 0.9, cap: "butt" }).line([[8, -lit * 0.9], [74, -lit * 0.9]], { stroke: look.paper, width: 0.9, alpha: 0.55, cap: "butt" });
    g.circle([80, 0], 5.2, { fill: look.edge }).arc([80, 0], 5.2, lit > 0 ? -2.6 : 0.5, lit > 0 ? -0.5 : 2.6, { stroke: shade(B, 0.7), width: 1.4 });
    // press P on the keyboard and you are holding it
    g.type("P", [118, 0], 21, { font: SERIF, weight: 600, rot: Math.PI / 2, fill: shade(B, -0.62) });
  });
}
