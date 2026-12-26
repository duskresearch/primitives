// The iris of parts.mjs, put together one part at a time, so the ring and the cover can travel in from the top of the page
// and every part can throw its shadow on the one below it.
import { P, clamp, phase, polar, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { iris, irisLever, irisRadius, leafPin, leafPivot, leafShape } from "./parts.mjs";

const GRIP = 214, NONE = { leaves: 0, housing: 0, ring: 0, cover: 0, light: 0, mark: 0 };
export const view = (s, g, y = 0) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch, at: [0, y] });
/** The knob on the lever, as a point in space. */
export const knob = (s) => [...polar(GRIP, irisLever(s.open)), 5 + 128 * s.b];

export function drawIris(g, s, { look, view: [, y0] }) {
  const flat = Math.cos(rad(s.pitch)), rise = Math.sin(rad(s.pitch)), lift = [s.a, s.b, s.c], at = (o) => ({ ...s, ...NONE, lift, ...o });
  // how far a part has gone, straight up and off the page
  const away = (gone, z) => gone * (y0 - 60 - 230 * rise + z * flat), ringAt = away(1 - smooth(clamp(s.ring / 0.75)), 9 + 128 * s.b), coverAt = away(1 - smooth(clamp((s.cover - 0.3) / 0.7)), 20 + 196 * s.c);
  const w = view(s, g), leaves = s.leaves, count = Math.min(12, Math.ceil(leaves - 1e-6)), place = range(count, (k) => Math.max(0, Math.min(k, leaves - 1)));
  const flatRing = (v, r0, r1, z, d = [0, 0]) => [r1, r0].map((r) => range(97, (i) => { const p = v.p([...polar(r, (i / 96) * TAU), z]); return [p[0] + d[0], p[1] + d[1]]; }));

  w.shadow([0, 0, -26], 205, 205, 0.5);
  iris(w, look, at({ housing: 1, light: s.light })); w.done();

  // the blades, and the shadow they throw on the housing
  const zL = 2 + 62 * s.a, near = 1 - smooth(clamp(s.a * 2.5));
  if (near > 0) g.with({ clip: flatRing(w, 80, 168 - 9 * phase(s.ring, 0.5, 1), 0), rule: "evenodd" }, () => g.poly(place.map((k) => leafShape(k, s.open).map(([x, y]) => { const p = w.p([x, y, zL]); return [p[0] + 4.5, p[1] + 6]; })), { fill: look.shadow, alpha: 0.42 * near }));
  const v = view(s, g); iris(v, look, at({ leaves, mark: s.mark })); v.done();
  edges(g, look, v, s, place, zL);
  const c = v.p([0, 0, zL]), R = irisRadius(s.open); g.glow(c, R * 2.6, look.light, 0.42 * s.light);

  // the ring that turns, with its lever, then the painted cover
  if (s.ring > 0) {
    const u = view(s, g, ringAt), z = 9 + 128 * s.b, k = 1 - smooth(clamp(s.b * 2.5)), a = irisLever(s.open);
    if (k > 0) g.with({ clip: flatRing(w, 0.1, 168, 0)[0] }, () => g.poly(flatRing(u, 90, 164, 2, [5, 7]), { fill: look.shadow, alpha: 0.4 * k, rule: "evenodd" }));
    iris(u, look, at({ ring: 1 })); u.done();
    const m = view(s, g, ringAt); m.tube({ points: [170, 182, 194, 208].map((r) => [...polar(r, a), z - 3.5]), r: 3.2, color: look.brass }); m.sphere({ at: [...polar(GRIP, a), z - 3.5], r: 10, color: look.enamel, gloss: 0.5 }); m.done();
  }
  if (s.cover > 0) {
    const u = view(s, g, coverAt), k = 1 - smooth(clamp(s.c * 2.5));
    if (k > 0) g.with({ clip: flatRing(view(s, g, ringAt), 0.1, 164, 9 + 128 * s.b)[0] }, () => g.poly(flatRing(u, 84, 168, 6, [4, 6]), { fill: look.shadow, alpha: 0.4 * k, rule: "evenodd" }));
    iris(u, look, at({ cover: 1 })); u.done();
  }
  g.glow(c, R * 1.7, look.light, 0.2 * s.light);
}
/** Where a blade lies on the one before it, a soft dark line runs along its edge, from its pinned end to the corner of the hole. */
function edges(g, look, w, s, place, z) {
  const R = irisRadius(s.open), n = place.length, squash = Math.sin(rad(s.pitch)), dark = shade(look.brass, -0.86);
  for (let i = 0; i < n; i++) {
    const over = i + 1 < n ? place[i + 1] : 0, full = i + 1 < n ? clamp(place[i + 1] - place[i]) : clamp(s.leaves - 11); if (full < 0.05 || n < 2) continue;
    const middle = P(leafPivot(over), leafPin(over, s.open), 146 / 30), m = w.p([...middle, z]), run = [];
    for (const q of leafShape(over, s.open).slice(48, 96).reverse()) { run.push(q); if (Math.hypot(...q) - R < 0.02 * R) break; } // from the pin inward
    // the edge is part of a circle, so the shadow is a circle too, seen as flat as the blade is
    const local = (q) => { const p = w.p([...q, z]); return [p[0] - m[0], (p[1] - m[1]) / squash]; }, wide = 10;
    g.with({ clip: leafShape(place[i], s.open).map(([x, y]) => w.p([x, y, z])) }, () => g.with({ at: m, scale: [1, squash] }, () => g.poly([...run.map(local), ...run.map((q, j) => local(P(q, middle, (wide * smooth(clamp((j + 0.4) / 6))) / 104))).reverse()],
      { fill: g.radial([0, 0], 104, range(7, (j) => [1 - (wide / 104) * (1 - j / 6), alpha(dark, 0.62 * full * (j / 6) ** 2)])) })));
  }
}
