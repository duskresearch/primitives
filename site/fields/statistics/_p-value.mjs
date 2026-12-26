// The things on the tea table: cups on saucers, spoons, and the little trays that hold one guess each. Everything is seen from 24 degrees above.
import { TAU, lerp, range, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { dot } from "./parts.mjs";

const FLAT = 0.407;
/** Which of the eight cups had the milk first. */
export const MILK = [0, 1, 1, 0, 1, 0, 0, 1];
/** All the ways to pick four cups out of eight, each with how many of its picks are right. */
export const WAYS = range(256, (m) => range(8, (i) => (m >> i) & 1)).filter((w) => w.reduce((a, b) => a + b, 0) === 4)
  .map((w) => ({ picks: w, right: w.reduce((n, on, i) => n + (on && MILK[i] ? 1 : 0), 0) }));
/** How many of them have at least k right. */
export const atLeast = (k) => WAYS.filter((w) => w.right >= k).length;

const oval = ([x, y], r, from = 0, to = TAU, n = 84) => range(n + 1, (j) => { const a = lerp(from, to, j / n); return [x + r * Math.cos(a), y + r * FLAT * Math.sin(a)]; });
const PROFILE = range(13, (j) => { const u = j / 12; return [17 + 21 * Math.sin((u * Math.PI) / 2) ** 0.8 + 1.5 * u, 4 + 40 * u]; }); // radius, height

/** The saucer, with its painted spot. show is how plainly the spot can be seen. */
export function saucer(g, look, [x, y], color) {
  const c = look.cream;
  g.shadow([x + 7, y + 7], 60, 24, 0.5);
  g.poly(oval([x, y + 4], 57), { fill: shade(c, -0.3), stroke: look.edge, width: 1.2 });
  g.poly(oval([x, y], 57), { fill: g.linear([x - 57, y - 20], [x + 57, y + 20], [[0, shade(c, 0.5)], [0.55, c], [1, shade(c, -0.1)]]), stroke: look.edge, width: 1.2 });
  g.poly(oval([x, y], 50.5), { stroke: look.glass, width: 3 }).poly(oval([x, y + 1], 32), { fill: shade(c, -0.07) }).poly(oval([x, y + 2.4], 30), { fill: c });
  g.poly(oval([x, y + 1], 14.5), { fill: color, stroke: shade(color, -0.35), width: 1 }).ellipse([x - 5, y - 1.4], 5, 1.4, { fill: shade(color, 0.7), alpha: 0.6 });
}
/** A cup of milky tea, standing on [x, y] or lifted above it. */
export function cup(g, look, [x, y], lift = 0) {
  const c = look.cream, Y = y - lift, H = 44, top = [x, Y - H], edge = { stroke: look.edge, width: 1.3 }, R = PROFILE[12][0];
  g.with({ alpha: 1 / (1 + lift / 26) }, () => g.shadow([x + 5 + lift * 0.1, y + 3], 24 + lift * 0.1, 10, 0.6));
  // the handle, behind the bowl
  const ear = through([[x + R - 6, Y - 32], [x + R + 7, Y - 36.5], [x + R + 17, Y - 31], [x + R + 13, Y - 19], [x + R - 1, Y - 11], [x + R - 12, Y - 9]]);
  g.line(ear, { stroke: look.edge, thick: 8.4 }).line(ear, { stroke: shade(c, -0.12), thick: 5.8 }).line(ear.map(([a, b]) => [a - 0.6, b - 1]), { stroke: shade(c, 0.4), thick: 2 });
  const side = (m) => PROFILE.map(([r, h]) => [x + m * r, Y - h]), bowl = [...side(-1).reverse(), ...oval([x, Y - 4], 17, Math.PI, 0, 24), ...side(1), ...oval(top, R, 0, Math.PI, 42)];
  g.poly(oval([x, Y + 1.4], 17.5), { fill: g.linear([x - 17, 0], [x + 17, 0], [[0, shade(c, -0.1)], [0.35, shade(c, 0.1)], [1, shade(c, -0.34)]]), ...edge }); // the foot covers the spot
  g.poly(bowl, { fill: g.linear([x - R, 0], [x + R, 0], [[0, shade(c, -0.08)], [0.22, shade(c, 0.6)], [0.5, c], [0.8, shade(c, -0.14)], [1, shade(c, -0.26)]]), ...edge });
  // a painted ring of dots between two lines, going round the front
  g.with({ clip: bowl }, () => {
    for (const h of [0.36, 0.76]) { const r = PROFILE[Math.round(h * 12)]; g.line(oval([x, Y - r[1]], r[0] - 0.6, 0.04, Math.PI - 0.04, 48), { stroke: look.glass, thick: 1.5, cap: "butt" }); }
    const mid = PROFILE[7]; for (let j = 0; j < 11; j++) { const a = 0.32 + (j * (Math.PI - 0.64)) / 10, w = Math.sin(a); g.ellipse([x + mid[0] * Math.cos(a) * 0.985, Y - mid[1] + mid[0] * FLAT * w], 3.1 * (0.35 + 0.65 * w), 3.1, { fill: look.brass }); }
  });
  g.poly(bowl, edge);
  g.poly(oval(top, R), { fill: shade(c, 0.35), ...edge });
  g.poly(oval([x, Y - H + 0.8], R - 3), { fill: shade(c, -0.32) });
  const tea = mix(look.wood, look.cream, 0.36);
  g.with({ clip: oval([x, Y - H + 0.8], R - 3) }, () => g.poly(oval([x, Y - H + 4], R - 4.2), { fill: g.linear([x - R, 0], [x + R, 0], [[0, shade(tea, -0.16)], [0.6, tea], [1, shade(tea, 0.22)]]) }).ellipse([x - 9, Y - H + 1], 12, 2.6, { fill: shade(tea, 0.5), alpha: 0.5 }));
  g.poly(oval([x, Y - H + 0.8], R - 3), { stroke: look.edge, width: 0.9 });
}
/** A brass spoon laid across the front of a saucer. */
export function spoon(g, look, [x, y], a = 1) {
  if (a <= 0) return; const s = 1 - a, b = look.brass;
  g.with({ at: [x - 4 - s * 60, y + 17 + s * 60], rot: -0.1, alpha: Math.min(1, a * 2) }, () => {
    g.line([[-22, 4], [54, 4]], { stroke: look.shadow, thick: 5, alpha: 0.22, cap: "round" });
    g.cord([[-16, 0], [22, -0.5], [54, -1.5]], 4.2, b, { light: 0.7 }).ellipse([55, -1.5], 5, 2.9, { fill: shade(b, 0.1), stroke: look.edge, width: 1 });
    g.ellipse([-27, 0], 15, 7.2, { fill: g.linear([-42, -6], [-14, 6], [[0, shade(b, -0.35)], [0.5, b], [1, shade(b, 0.6)]]), stroke: look.edge, width: 1.2 }).ellipse([-29, -1.4], 9, 3, { fill: shade(b, 0.75), alpha: 0.6 });
  });
}

/** One guess on one tray: 112 wide, 50 deep on the page. [x, y] is the middle of its front bottom edge. Beads sit where the picked cups stood. pale is how far it has faded. */
export const TRAY = { w: 112, h: 50, rim: 9 };
export function tray(g, look, [x, y], way, { rim = TRAY.rim, pale = 0, bare = false, shadow = 1 } = {}) {
  const { w, h } = TRAY, tint = (c) => mix(c, look.ground, pale * 0.66), wood = (k) => tint(shade(look.wood, k)), line = { stroke: tint(look.edge), width: 1 }, top = y - rim - h, l = x - w / 2;
  if (shadow) g.shadow([x + 6, y + 1], w * 0.56, 13, 0.42 * shadow * (1 - pale * 0.6));
  g.rect(l, y - rim - 4, w, rim + 4, { r: [0, 0, 4, 4], fill: g.linear([l, 0], [l + w, 0], [[0, wood(-0.06)], [0.3, wood(-0.16)], [1, wood(-0.36)]]), ...line });
  if (bare) return g.line([[l + 2, y - rim + 1.4], [l + w - 2, y - rim + 1.4]], { stroke: wood(0.3), thick: 1.5, alpha: 0.8 });
  g.rect(l, top, w, h, { r: 4, fill: g.linear([l, top], [l + w, top + h], [[0, wood(0.4)], [0.5, wood(0.2)], [1, wood(0)]]), ...line });
  for (let i = 0; i < 8; i++) {
    const p = [x + ((i % 4) - 1.5) * 26, top + 14.5 + Math.floor(i / 4) * 21];
    g.ellipse(p, 9.6, 6.6, { fill: wood(-0.36) }).ellipse([p[0], p[1] + 1.3], 8.6, 5.2, { fill: wood(-0.16) });
  }
  for (let i = 0; i < 8; i++) if (way.picks[i]) dot(g, look, [x + ((i % 4) - 1.5) * 26, top + 11 + Math.floor(i / 4) * 21], { r: 9.4, color: tint(MILK[i] ? look.red : look.blue) });
}
