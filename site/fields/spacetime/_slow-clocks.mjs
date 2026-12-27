// Two scenes that only slow-clocks uses: a navigation satellite over the Earth, and one rocket seen at several moments.
import { TAU, add, clamp, lerp, polar, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { clock, earth, face, flash, ship, tint } from "./parts.mjs";

/** A satellite with an atomic clock on board, 20,000 kilometers up. at: the page point of its body. The Earth is as large as it looks from there, next to a view 66 degrees wide. */
export function satellite(g, K, at, t, hand, tall) {
  const far = add(at, tall ? [-50, 335] : [-420, 150]), E = space(g, { yaw: 0, pitch: 12, at: far });
  g.glow(far, 330, K.sea, 0.34);
  earth(E, K, { r: 205, spin: 18 + t * 0.35, tilt: 23.4, sun: [-900, -900, 700], clouds: true, night: 0.9 }); E.done();
  const w = space(g, { yaw: 28, pitch: 20, at }), cell = mix(K.sea, K.ground, 0.42), a = 0.62, up = [0, Math.sin(a), Math.cos(a)]; // the wings lean back toward the sun
  for (const s of [-1, 1]) {
    w.tube({ points: [[s * 46, 0, 0], [s * 84, 0, 0]], r: 3.4, color: K.steel, layer: s > 0 ? 0 : 3 });
    for (const k of [0, 1]) {
      const x0 = s * (84 + k * 106), x1 = x0 + s * 100, L = s > 0 ? 0.1 + k * 0.01 : 3.1 - k * 0.01, q = [[x0, -44], [x1, -44], [x1, 44], [x0, 44]].map(([x, v]) => [x, up[1] * v, up[2] * v]);
      w.face(q, { color: cell, flat: true, width: 1.2, layer: L, fill: g.linear(w.p(q[3]), w.p(q[1]), [[0, shade(cell, 0.34)], [0.45, cell], [1, shade(cell, -0.3)]]) });
      w.paint([0, 0, 0], () => { const P = (x, v) => w.p([x, up[1] * v, up[2] * v]); g.line([...range(9, (i) => [P(lerp(x0, x1, (i + 1) / 10), -44), P(lerp(x0, x1, (i + 1) / 10), 44)]), ...range(3, (i) => [P(x0, -22 + i * 22), P(x1, -22 + i * 22)])], { stroke: K.edge, width: 0.8, alpha: 0.75, cap: "butt" }).line([P(x0, 44), P(x1, 44)], { stroke: K.steel, thick: 2.6 }).line([P(x0, -44), P(x1, -44)], { stroke: shade(K.steel, -0.4), thick: 2.6 }); }, { layer: L + 0.001 });
    }
  }
  w.box({ at: [0, 0, -50], size: [92, 84, 100], color: K.brass, gloss: 0.3, layer: 1 });
  w.decal([0, -42, 0], [1, 0, 0], [0, 0, -1], () => { g.rect(-42, -46, 84, 92, { stroke: shade(K.brass, -0.4), width: 0.9 }); g.circle([0, 0], 38, { fill: shade(K.brass, -0.5), stroke: K.edge, width: 1.1 }); face(g, K, { r: 34, hand }); g.circle([0, 0], 34, { stroke: K.edge, width: 1 }).arc([0, 0], 31, 3.5, 4.3, { stroke: shade(K.bone, 0.75), thick: 1.2, alpha: 0.6 }); }, { layer: 1.1 });
  // the cluster of antennas that sends the time down
  w.cylinder({ at: [0, 0, -56], r: 44, h: 6, color: K.steel, layer: 0.9 });
  for (const [i, q] of [...range(8, (i) => polar(33, (i / 8) * TAU + 0.2)), ...range(4, (i) => polar(14, (i / 4) * TAU))].sort((p, r) => r[1] - p[1]).entries()) w.cylinder({ at: [q[0], q[1], -88], r: 5, h: 32, n: 18, color: K.bone, layer: 0.5 + i * 0.01 });
  w.done();
}

/** One rocket at several moments, side by side, seen by someone who floats next to it. m: { tail(T), nose(T): heights; step (time between pictures), wide (between them on the page), light(T): height of a flash [first, second], meet: [T, T], leave }
 *  run: how far the filming has come: 1 is the moment the first flash gets to the nose. second 0-1: also the next flash */
export function rockets(g, K, m, { x, y, run, second, bars = 1, t, alpha: a, dials }) {
  if (a < 0.01) return; const S = 1.2, at = (T, h) => [x + (T / m.step) * m.wide, y - h], n = Math.ceil(m.meet[1] / m.step) + 1, now = run * m.cut;
  g.with({ alpha: a }, () => {
    const lane = (h, k) => g.line(range(61, (i) => { const T = (i / 60) * Math.min(now, (n - 1) * m.step); return at(T, h(T)); }), { stroke: K.web, width: 1.3, alpha: 0.9 * k });
    lane(m.nose, second); lane(m.tail, second);
    // the nose was here when the flash left
    const T1 = Math.min(now, m.meet[0]), lv = m.nose(0); g.line([at(0, lv), at(Math.max(T1, 0.001) + m.step * 0.0, lv)], { stroke: K.ink, width: 1.4, dash: [3, 6], alpha: (1 - second) * 0.9 });
    const ray = (k, alph) => { const T0 = m.leave[k], T = Math.min(now, m.meet[k]); if (T <= T0) return; const p = at(T0, m.light(T0, k)), q = at(T, m.light(T, k)); for (const [th, al] of [[22, 0.07], [11, 0.12], [3.6, 1]]) g.line([p, q], { stroke: K.light, thick: th, alpha: al * alph, blend: th > 4 ? "screen" : undefined, cap: "butt" }); };
    ray(0, 1); ray(1, second);
    for (let i = 0; i < n; i++) {
      // the rocket flies on and leaves a picture of itself behind at every moment
      if (i && now < (i - 1) * m.step + 1e-3) break; const T = Math.min(i * m.step, now);
      const lo = m.tail(T), hi = m.nose(T), sq = (hi - lo) / 324, c = at(T, lo + 135 * S * sq), ends = [at(T, lo), at(T, hi)];
      {
        ship(g, K, { at: c, size: S, rot: -Math.PI / 2, squash: sq, flame: 0.8, t: t + i * 0.7, bay: 0 });
        g.with({ at: c, rot: -Math.PI / 2, scale: [S * sq, S] }, () => g.rect(-140, -29, 280, 58, { r: 29, fill: K.brass, stroke: K.edge, width: 1.2 }).rect(-135, -24, 270, 48, { r: 24, fill: g.linear([0, -24], [0, 24], [[0, K.shadow], [0.5, mix(K.ground, K.web, 0.12)], [1, K.shadow]]), stroke: K.edge, width: 1 }));
        for (const k of [0, 1]) if (T >= m.leave[k] && T <= m.meet[k] + 1e-6) flash(g, K, at(T, m.light(T, k)), 7, { alpha: k ? second : 1 });
        ends.forEach((q, k) => clock(g, K, { at: q, r: 19, numerals: false, hand: dials(T, k) }));
      }
    }
    // how much farther the first flash had to go
    const f = clamp((run - 0.9) / 0.1) * (1 - second); if (f > 0.01) { const X = at(m.meet[0], 0)[0] + 92; g.line([[X - 14, y - lv], [X + 14, y - lv]], { stroke: K.ink, width: 1.4, alpha: f }).arrow([X, y - lv], [X, y - m.nose(m.meet[0])], { stroke: K.ink, width: 2, head: 11, alpha: f }); }
    // the gap between two flashes as they leave, and as they arrive
    if (second > 0.3) { const f2 = bars * clamp((second - 0.3) / 0.7) * clamp((now - m.meet[1]) / 0.05 + 1), bar = (T0, T1, h, col) => g.with({ alpha: f2 }, () => { const p = at(T0, h), q = at(T1, h); g.line([[p, q], [[p[0], p[1] - 9], [p[0], p[1] + 9]], [[q[0], q[1] - 9], [q[0], q[1] + 9]]], { stroke: col, thick: 3.6, cap: "butt" }); }); const L0 = -168, L1 = m.nose(m.meet[1]) + 100, mid = (T, h) => at((T[0] + T[1]) / 2, h); bar(...m.leave, L0, K.light); bar(...m.meet, L1, tint(K, 1.5)); g.label("1 tick on this clock", [mid(m.leave, 0)[0], y - L0 + 24 * g.px], { size: 15, alpha: f2 }).label("1.5 ticks on this clock", [mid(m.meet, 0)[0], y - L1 - 22 * g.px], { size: 15, alpha: f2 }); }
  });
}
