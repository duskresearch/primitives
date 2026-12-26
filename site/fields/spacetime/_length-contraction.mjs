// The dock, the ship on its striped rod, and the row of ships for the Length contraction page.
import { TAU, add, clamp, hash, lerp, mod, polar, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { clock, handOf, person, ruler, ship, slow } from "./parts.mjs";

// The ship and the dock are the same length at rest, five marks. A mark is how far the ship gets in one tick at eight tenths of the speed of light, so there it passes one mark per tick.
export const M = 100, LONG = 5 * M, SIZE = LONG / 404, AXIS = -150, R = 26, DECK = 26, LOW = DECK + 66; // the top edge of the dock is y = 0
/** Where everything is. v: speed. seat: 0 measured from the dock, 1 from the ship. n: the mark of the dock that the nose has reached. tail: 1 pins the ship's tail to the start of the dock instead. */
export function place({ v, seat, n, tail }) {
  const q = slow(v), own = lerp(q, 1, seat), dock = lerp(1, q, seat), x0 = lerp(M * n - LONG * own, 0, tail), d0 = lerp(M * n * (1 - dock), 0, tail);
  return { q, own, dock, x0, d0, nose: x0 + LONG * own, end: d0 + LONG * dock };
}
/** A brass dial that counts ticks, numbered 1 to 12. small: 1 shows the count as one large number instead of a hand. past: 0-1, how far it has sunk into the dark. */
export function dial(g, look, at, r, ticks, { small = 0, past = 0, alpha: a = 1 } = {}) {
  const dim = (c) => mix(c, look.ground, past), L = past ? { ...look, bone: dim(look.bone), brass: dim(look.brass) } : look, dark = shade(look.ground, -0.15);
  g.with({ alpha: a }, () => {
    clock(g, L, { at, r, hand: ticks / 12, numerals: false });
    if (small < 1) for (let i = 1; i <= 12; i++) { const p = polar(r * 0.66, (i / 12) * TAU - Math.PI / 2, at); if (Math.abs(ticks - i) < 0.35) g.circle(p, r * 0.14, { fill: L.bone }); g.type(String(i), p, r * 0.22, { fill: dark, weight: 600 }); }
    if (small > 0) g.with({ alpha: small }, () => g.circle(at, r * 0.74, { fill: L.bone }).type(String(Math.floor(ticks + 0.02)), add(at, [0, r * 0.04]), r * 1.25, { fill: dark, weight: 600 }));
  });
}
const bar = (g, look, p, th, c) => g.line(p, { stroke: look.edge, thick: th + 2 * g.px, cap: "butt" }).line(p, { stroke: c, thick: th, cap: "butt" });
/** The dock: a numbered brass ruler on a steel frame, a clock at every mark, and the keeper's cabin under it. read(m) is what the clock at mark m shows. keeper: 0 leaves the cabin out. */
export function dock(g, look, { at = 0, squash = 1, read = () => 0, small = 0, keeper = 1 }) {
  const S = look.steel, mid = (DECK + LOW) / 2 + 3;
  g.with({ at: [at, 0], scale: [squash, 1] }, () => {
    if (keeper > 0.01) g.with({ alpha: keeper }, () => { for (const x of [212, 288]) bar(g, look, [[x, LOW], [x, LOW + 16]], 6, shade(S, -0.3)); cabin(g, look, LOW + 12); });
    for (let i = 0; i < 5; i++) { bar(g, look, [[i * M, LOW], [i * M + M, DECK]], 4.5, shade(S, -0.52)); bar(g, look, [[i * M, DECK], [i * M + M, LOW]], 4.5, shade(S, -0.36)); }
    for (let i = 0; i <= 5; i++) bar(g, look, [[i * M, DECK], [i * M, LOW]], 8, shade(S, -0.2));
    for (const [y, h] of [[DECK, 8], [LOW - 2, 10]]) g.rect(-4, y, LONG + 8, h, { fill: g.linear([0, y], [0, y + h], [[0, shade(S, 0.12)], [1, shade(S, -0.42)]]), stroke: look.edge, width: 1.1 });
    ruler(g, look, { at: [0, 0], len: LONG, n: 5, high: DECK });
    for (let i = 1; i <= 5; i++) { g.type(String(i), [i * M - 12, 17], 18, { fill: look.edge, weight: 600 }); dial(g, look, [i * M, mid], R, read(i), { small }); }
  });
}
function cabin(g, look, y) {
  const x = 192, w = 116, h = 92, f = y + h - 14;
  g.rect(x, y, w, h, { fill: g.linear([0, y], [0, y + h], [[0, shade(look.brass, 0.1)], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.3, r: 12 });
  g.rect(x + 7, y + 7, w - 14, h - 14, { fill: g.linear([0, y], [0, y + h], [[0, mix(look.ground, look.web, 0.4)], [1, mix(look.ground, look.web, 0.16)]]), stroke: look.edge, width: 1, r: 7 }).rect(x + 7, f, w - 14, 7, { fill: shade(look.steel, -0.35) });
  g.circle([276, y + 30], 13, { fill: look.brass, stroke: look.edge, width: 1 }).circle([276, y + 30], 9.6, { fill: look.ground, stroke: look.edge, width: 0.8 });
  person(g, look, { at: [236, f + 1], h: 66, coat: mix(look.brass, look.ember, 0.35) });
}
function crew(g, look, t) { // two travelers tossing a ball past a round window. Circles show a squeeze at once
  const W = [3, -27]; g.circle(W, 14.5, { fill: look.brass, stroke: look.edge, width: 1 }).circle(W, 11, { fill: look.ground, stroke: look.edge, width: 0.9 });
  for (let i = 0; i < 9; i++) g.circle(add(W, polar(9.4 * hash(i, 4) ** 0.5, hash(i, 5) * TAU)), 0.35 + 0.5 * hash(i, 6), { fill: look.ink });
  const a = { at: [-48, 42], h: 76, pose: "hold" }, b = { at: [54, 42], h: 72, pose: "hold", face: -1, coat: look.web }, u = mod(t / 1.5, 2), k = u < 1 ? u : 2 - u, c = add(lerpTo(handOf(a), handOf(b), 0.09 + 0.82 * k), [0, -2 - 30 * k * (1 - k)]);
  person(g, look, a); person(g, look, b);
  g.circle(c, 8.5, { fill: g.radial(c, 8.5, [[0, shade(look.ember, 0.3)], [1, shade(look.ember, -0.2)]], add(c, [-3, -3])), stroke: look.edge, width: 1 }).ellipse(c, 3.2, 8.5, { stroke: look.bone, width: 1.2 });
}
const lerpTo = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const HULL = (() => { const top = through([[-176, -34], [-160, -44], [-110, -57], [-40, -62], [40, -62], [100, -52], [150, -33], [185, -12], [198, 0]], 8); return [...top, ...[...top].reverse().map(([x, y]) => [x, -y])].map(([x, y]) => [(x + 206) * SIZE, AXIS + y * SIZE]); })();
/** The part of the ship, or of the dock, that is not there any more: a dashed line from x to where it ends at rest. */
export function lost(g, look, x, which, a) {
  if (a < 0.01 || x > LONG - 2) return; const o = { stroke: look.ember, width: 1.7, dash: [5, 6], alpha: a };
  if (which === "ship") g.with({ clip: [[x, -400], [LONG + 40, -400], [LONG + 40, 0], [x, 0]] }, () => g.poly(HULL, { fill: look.ember, alpha: 0.09 * a }).poly(HULL, o).rect(-4, -21, LONG + 4, 16, { fill: look.ember, alpha: 0.12 * a }).rect(-4, -21, LONG + 4, 16, o));
  else g.with({ clip: [[x, -3], [LONG + 40, -3], [LONG + 40, 200], [x, 200]] }, () => g.rect(-4, 0, LONG + 4, LOW + 8, { fill: look.ember, alpha: 0.09 * a }).rect(-4, 0, LONG + 4, LOW + 8, o).line([[-4, DECK], [LONG, DECK]], o));
}
/** The ship in its cradle, on a rod painted in five stripes, one mark each. x, y is its tail. feet: 0 leaves the cradle out, and slide is how far away the cradle still is. bay: how far the shutter of the cabin has been pushed open. */
export function traveler(g, look, { x = 0, squash = 1, bay = 1, feet = 1, slide = 0, y = AXIS, tip = 0, flame = 0, t = 0 }) {
    if (feet) g.with({ at: [x + slide, 0], scale: [squash, 1] }, () => {
      for (const X of [112, 246, 380]) for (const d of [-15, 15]) bar(g, look, [[X + d, -96], [X + d * 0.25, -20]], 5.5, shade(look.steel, d < 0 ? -0.05 : -0.35));
      for (let i = 0; i < 5; i++) { const c = i % 2 ? look.bone : look.ember; g.rect(i * M, -21, M, 16, { fill: g.linear([0, -21], [0, -5], [[0, shade(c, 0.22)], [0.4, c], [1, shade(c, -0.4)]]), stroke: look.edge, width: 1.1 }); }
    });
    const d = 206 * SIZE * squash, k = SIZE * squash, own = { size: SIZE, squash, t }, X = lerp(-91, 91, bay), Y = 52 * SIZE;
    g.with({ at: [x + d * Math.cos(tip), y + d * Math.sin(tip)], rot: tip }, () => {
      ship(g, look, { ...own, bay: bay > 0 ? 1 : 0, flame, within: (q) => crew(q, look, t) });
      if (bay > 0 && bay < 1) { g.with({ clip: [[X * k, -Y], [92 * k, -Y], [92 * k, Y], [X * k, Y]] }, () => ship(g, look, own)); g.line([[X * k, -50 * SIZE], [X * k, 48 * SIZE]], { stroke: look.edge, width: 1.4 }); }
    });
}
/** Lines that trail behind whatever is moving. dir is how far they reach: -1 trails to the left, 0.5 half as far to the right. */
export function streaks(g, look, x, y0, y1, dir, k, t) {
  if (k > 0.01) for (let i = 0; i < 12; i++) { const y = lerp(y0, y1, (i + hash(i, 1)) / 12), a = x + dir * (10 + 70 * hash(i, 3) + mod(t * 90 + 50 * hash(i, 4), 50)), b = a + dir * (50 + 190 * hash(i, 2)) * k; g.line([[a, y], [b, y]], { stroke: g.linear([a, 0], [b, 0], [[0, alpha(look.ink, 0.42 * k)], [1, alpha(look.ink, 0)]]), width: 1.5 }); }
}
/** The sky rushing past a window: every star a line. */
export function rush(g, look, [x0, y0, x1, y1], k, t) {
  if (k > 0.01) for (let i = 0; i < 46; i++) { const W = x1 - x0 + 200, len = 14 + 70 * hash(i, 13) ** 2, x = x1 + 100 - mod(hash(i, 11) * W + t * (160 + 240 * hash(i, 13)), W), y = lerp(y0, y1, hash(i, 12)), in0 = clamp((x - x0) / 70); if (in0 > 0.01 && x < x1) g.line([[x, y], [x + len, y]], { stroke: look.ink, width: 0.8 + hash(i, 13), alpha: k * in0 * (0.14 + 0.34 * hash(i, 14)) }); }
}
/** A label on a clear patch of sky, because a star next to the type reads as an apostrophe. */
export function caption(g, look, text, [x, y], o) {
  const p = g.px, half = text.length * 3.7 + 12; g.rect(x - half * p, y - 13 * p, 2 * half * p, 26 * p, { fill: look.ground, alpha: o.alpha, r: 13 * p }).label(text, [x, y], o);
}
export const SPEEDS = [0, 0.5, 0.8, 0.9, 0.99], STEP = 246, ROW = 200;
/** Five of the same ship, side by side and upright, each faster than the last. On a phone they lie in a column. The first one is drawn by the page, since it is the ship of the story.
 *  k: 1 when all of them are here. Below that they take off one after another, or come in to land. */
export function row(g, look, { tall, k = 1, names = 0, skip = 0, fire = 0, t = 0 }) {
  const [, y0, x1] = g.env.view, unit = !tall && STEP / g.px < 130 ? "%" : "% of light speed";
  SPEEDS.forEach((v, i) => {
    const here = clamp((k - 0.66 + 0.06 * i) / 0.37), away = (1 - here) ** 2, far = away * (tall ? x1 + 260 : 260 - y0), at = tall ? [0, i * ROW] : [i * STEP, 0];
    if (i >= skip && here > 0) traveler(g, look, { x: at[0] + (tall ? far : 0), y: at[1] - (tall ? 0 : far), squash: slow(v), bay: 0, feet: 0, tip: tall ? 0 : -Math.PI / 2, flame: lerp(fire * (0.55 + 0.45 * v), 1, clamp(far / 90)), t: t + i });
    const name = i ? Math.round(v * 100) + unit : "At rest", o = { size: 15, alpha: names * clamp(1 - far / 60) };
    if (names > 0.01) tall ? g.label(name, [LONG + 20, i * ROW + 94], { ...o, anchor: "end", halo: true }) : caption(g, look, name, [at[0], 46], o);
  });
}
