import { add, clamp, deg, lerp, mod, polar, rad, refract, smooth, sub } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { glass } from "./parts.mjs";

// A beam is a row of wave crests. The half of each crest that reaches the glass first slows first, so the row turns.
// One wave in five is picked out in red, so the reader can follow it through the turn.
const N = 1.5, GAP = 26, HALF = 62, SPEED = 34, EVERY = 5, START = 113;
export default {
  ask: "Why does light turn a corner when it enters glass?",
  live: true, still: 0.4,
  opening: { tilt: 42, crest: 0, normal: 0, angles: 0, zoom: 0, slow: 0, mark: 0, ends: 0 },
  frame: [-330, -230, 660, 430], tall: [-200, -260, 400, 520],
  title: { set: { crest: 0.78 }, frame: [-285, -215, 560, 400], room: [0.424, 0.017, 1.104, 0.794], tall: [-170, -255, 340, 470] },
  beats: [
    { say: "A beam of light meets a block of glass, and turns.", set: {} },
    { say: "Look closer. Light travels as a row of waves, like ripples on a pond.", at: "r", set: { crest: 1 }, frame: [-215, -205, 200, 170], tall: [-205, -215, 170, 200] },
    { say: "In air the waves race along. In glass they move at two thirds of the speed, so they bunch up.", at: "l", set: { crest: 1, slow: 1 }, frame: [-134, -195, 300, 300], tall: [-125, -180, 250, 340] },
    { say: "The beam arrives at a slant. One end of each wave touches the glass and slows down, while the other end is still racing through air.", at: "bl", room: [0, 0, 1, 0.9], set: { crest: 1, zoom: 1, mark: 1 }, frame: [-170, -62, 190, 110], tall: [-138, -84, 118, 150] },
    { say: "One end slows first,\nso the whole wave\nswings around.", size: "l", at: "tr", room: [0, 0.02, 0.6, 1], set: { crest: 1, zoom: 1, mark: 1, ends: 1 }, frame: [-116, -100, 222, 188], tall: [-112, -112, 222, 220] },
    { say: "Draw a line straight into the glass. Going into glass, light turns toward that line.", at: "l", set: { crest: 0.25, normal: 1, angles: 1 }, frame: [-230, -225, 420, 440], tall: [-180, -250, 360, 500] },
    { say: "Come straight in along the line and both ends slow together, so the light goes straight on. It turns only when one end slows first.", at: "r", set: { tilt: 0, crest: 0.8, normal: 1, angles: 1 }, frame: [-285, -225, 590, 440], tall: [-180, -250, 360, 500] },
  ],
  play: { say: "Lean the beam over as far as it goes. Try to push the light in the glass past 42 degrees.", at: "r", set: { tilt: 60, crest: 0.6, normal: 1, angles: 1 } },
  handles: [{ key: "tilt", min: 0, max: 78, label: "Angle of the beam, in degrees", from: 6, value: (s) => `${Math.round(s.tilt)} degrees in air, ${Math.round(deg(Math.asin(Math.sin(rad(s.tilt)) / N)))} in the glass`, at: (s) => polar(196, rad(-90 - s.tilt)) }],
  draw(g, s, { look, view, t, tall }) {
    const th = rad(s.tilt), d1 = [Math.sin(th), Math.cos(th)], d2 = refract(d1, [0, -1], 1 / N), th2 = Math.atan2(d2[0], d2[1]);
    const [x0, , x1, y1] = view, W = 270, B = tall ? 330 : 190, // a taller block on a phone, so the glass reaches the words
       block = [[-W, 0], [W, 0], [W, B], [-W, B]];
    // the glass block, with its near edge lit
    g.poly([[-W, 0], [W, 0], [W + 26, -16], [-W + 26, -16]], { fill: alpha(look.glass, 0.16), stroke: mix(look.glass, look.ink, 0.2), width: 1 });
    g.poly([[W, 0], [W + 26, -16], [W + 26, B - 16], [W, B]], { fill: alpha(look.glass, 0.09), stroke: mix(look.glass, look.ink, 0.1), width: 1 });
    glass(g, look, block);
    // the polished edges catch the lamp
    g.poly([[-W, 0], [W, 0], [W, 7], [-W, 7]], { fill: alpha(look.glass, 0.22) }).line([[-W + 2, 1.4], [W - 2, 1.4]], { stroke: mix(look.glass, look.light, 0.6), thick: 1.6, alpha: 0.75, cap: "round" }).line([[-W + 5, 10], [-W + 5, B - 10]], { stroke: look.ink, thick: 2.4, alpha: 0.28, cap: "round" }).poly([[-W + 24, 7], [-W + 62, 7], [-W + 22, B], [-W + 5, B], [-W + 5, 90]], { fill: alpha(look.ink, 0.05) });
    g.with({ blend: "screen" }, () => g.line([[-W, B + 1], [W, B + 1]], { stroke: look.glass, thick: 2, alpha: 0.4 }));
    const L1 = 560, half = 21, c1 = Math.cos(th), c2 = Math.cos(th2), hx = half / c1; // half-width of the beam along the surface
    // a little light bounces off the top, about 4 percent, more at a shallow slant
    { const c = Math.cos(th), k = Math.cos(th2), R = (((c - N * k) / (c + N * k)) ** 2 + ((k - N * c) / (k + N * c)) ** 2) / 2, up = [d1[0], -d1[1]], hw = half / c1, on = clamp((s.tilt - 3) / 9); if (on > 0) g.with({ blend: "screen" }, () => g.poly([[-hw, 0], [hw, 0], [hw + up[0] * (230 + hw), up[1] * (230 + hw)], [-hw + up[0] * (230 + hw), up[1] * (230 + hw)]], { fill: g.linear([0, 0], [up[0] * 230, up[1] * 230], [[0, alpha(look.light, on * Math.min(0.7, R * 2.6) * (1 - s.zoom * 0.85))], [1, alpha(look.light, 0)]]) })); }
    // beam body: a band that keeps its footprint on the surface
    const a0 = [-hx, 0], b0 = [hx, 0], out = [d1[0] * -L1, d1[1] * -L1], far = B / d2[1], inn = [d2[0] * far, d2[1] * far];
    const wide = lerp(1, HALF / half, Math.max(s.zoom, clamp(s.crest * 1.4) * 0.55 * (1 - 0.8 * s.angles)));
    const A = [-hx * wide, 0], C = [hx * wide, 0], fade = lerp(0.85, 0.2, clamp(s.crest * 1.2));
    const bandIn = [add(A, out), A, C, add(C, out)], bandOut = [A, C, add(C, inn), add(A, inn)];
    g.with({ blend: look.dark ? "screen" : undefined }, () => {
      g.poly(bandIn, { fill: g.linear([0, 0], [d1[0] * -330, d1[1] * -330], [[0, alpha(look.light, fade)], [0.75, alpha(look.light, fade * 0.8)], [1, alpha(look.light, 0)]]) });
      g.with({ clip: block }, () => g.poly(bandOut, { fill: g.linear([0, 0], [0, B], [[0, alpha(look.light, fade * 0.86)], [1, alpha(look.light, fade * 0.6)]]) }));
      // the beam leaves through the bottom, back at its first angle
      const e = [d1[0] * 420, d1[1] * 420], q0 = add(A, inn), q1 = [Math.min(W, C[0] + inn[0]), B], m = [(q0[0] + q1[0]) / 2, B];
      g.poly([q0, q1, add(q1, e), add(q0, e)], { fill: g.linear(m, [m[0] + d1[0] * 150, B + d1[1] * 150], [[0, alpha(look.light, fade * 0.7)], [1, alpha(look.light, 0)]]) });
    });
    g.glow([0, 0], 90, look.light, 0.3 * (1 - s.crest * 0.7));
    // wave crests: straight lines across the beam, moving at each medium's speed, meeting along the surface
    if (s.crest > 0.01) {
      const hw = hx * wide * c1, gone = t * SPEED + START, run = gone % GAP, first = Math.floor(gone / GAP), lines1 = [], lines2 = [], hot = [];
      // phase along the surface: crest k crosses surface point x when x*sin(th) = k*GAP + run
      for (let k = -40; k < 40; k++) {
        const S = k * GAP + run, red = mod(k - first, EVERY) === 0; // distance along d1 in air
        // in air: points p with p.d1 = S, clipped to the band and y < 0
        const n1 = [c1, -Math.sin(th)], mid = [d1[0] * S, d1[1] * S], s0 = -hw, s1 = hw, yAt = (u) => mid[1] + n1[1] * u;
        let u0 = s0, u1 = s1; if (Math.abs(n1[1]) > 1e-6) { const u = -mid[1] / n1[1]; if (yAt(s0) > 0) u0 = Math.max(u0, u); if (yAt(s1) > 0) u1 = Math.min(u1, u); } else if (mid[1] > 0) u1 = u0;
        if (u1 - u0 > 0.5 && S > -330) (red ? hot : lines1).push([[mid[0] + n1[0] * u0, mid[1] + n1[1] * u0], [mid[0] + n1[0] * u1, mid[1] + n1[1] * u1]]);
        const S2 = S / N, hw2 = hx * wide * c2, n2 = [c2, -Math.sin(th2)], m2 = [d2[0] * S2, d2[1] * S2]; let v0 = -hw2, v1 = hw2; const y2 = (u) => m2[1] + n2[1] * u;
        if (Math.abs(n2[1]) > 1e-6) { const u = -m2[1] / n2[1]; if (y2(v0) < 0) v0 = Math.max(v0, Math.min(u, v1)); if (y2(v1) < 0) v1 = Math.min(v1, u); } else if (m2[1] < 0) v1 = v0;
        if (y2(v0) > B && y2(v1) > B) continue;
        if (v1 - v0 > 0.5) (red ? hot : lines2).push([[m2[0] + n2[0] * v0, m2[1] + n2[1] * v0], [m2[0] + n2[0] * v1, m2[1] + n2[1] * v1]]);
      }
      const thick = lerp(3.2, 2.6, s.zoom);
      for (const l of lines1) { const far = Math.hypot(l[0][0], l[0][1]); g.line(l, { stroke: look.light, thick, alpha: s.crest * clamp(1.25 - far / 300), cap: "round" }); }
      const inside = { clip: [[-W, -40], [W, -40], [W, B], [-W, B]] };
      g.with(inside, () => g.line(lines2, { stroke: mix(look.light, look.glass, 0.22), thick, alpha: s.crest }));
      const touch = [-hx * wide, 0], all = 2 * hx * wide * Math.sin(th), D = mod(gone - (-all / 2), GAP * EVERY);
      for (const l of hot) g.with(l[0][1] > 0.5 || l[1][1] > 0.5 ? inside : {}, () => g.line(l, { stroke: mix(l[0][1] > 0.5 || l[1][1] > 0.5 ? mix(look.light, look.glass, 0.22) : look.light, look.enamel, s.mark), thick: thick * (1 + 0.35 * s.mark), alpha: s.crest * clamp(1.25 - (Math.min(l[0][1], l[1][1]) < -0.5 ? Math.hypot(...l[0]) : 0) / 300), cap: "round" }));
      if (s.mark > 0) g.glow(touch, 13, look.light, s.mark * Math.exp(-((D / 20) ** 2)));
      // how far each end of the red wave has come since its first end touched: the one in air has gone one and a half times as far
      if (s.ends > 0) { const show = s.ends * smooth(D / 12) * (1 - smooth((D - all) / 14)), go = Math.min(D, all), a = [touch[0] - c2 * 9, Math.sin(th2) * 9], b = add([d1[0] * (-all / 2), d1[1] * (-all / 2)], [c1, -Math.sin(th)], hw), b2 = add(b, [c1, -Math.sin(th)], 9);
        g.line([touch, b], { stroke: look.enamel, width: 1.8, dash: [3, 6], alpha: show * 0.9 });
        g.arrow(a, add(a, d2, go / N), { stroke: look.enamel, width: 3.4, head: 14, alpha: show }).arrow(b2, add(b2, d1, go), { stroke: look.enamel, width: 3.4, head: 14, alpha: show }); }
    }
    if (s.normal > 0) g.line([[0, -190], [0, B + 22]], { stroke: look.ink, width: 1.2, dash: [3, 5], alpha: s.normal * 0.85 });
    if (s.angles > 0) {
      const r = 120, up = -Math.PI / 2, dn = Math.PI / 2;
      g.arc([0, 0], r, up - th, up, { stroke: look.enamel, width: 2.4, alpha: s.angles }).arc([0, 0], r, dn - th2, dn, { stroke: look.enamel, width: 2.4, alpha: s.angles });
      // each number stands beside the line, on the side the beam leaves free
      const k = s.angles * clamp((s.tilt - 2) / 5), gap = 12 * g.px, x1 = Math.max(0, hx * wide - r * Math.tan(th)) + gap, x2 = Math.min(0, r * Math.tan(th2) - hx * wide) - gap;
      g.label(`${Math.round(s.tilt)}°`, [x1, -r], { size: 19, bold: true, alpha: k, anchor: "start" }).label(`${Math.round(deg(th2))}°`, [x2, r], { size: 19, bold: true, alpha: k, anchor: "end" });
    }
    if (s.slow > 0) { g.label("Air", [tall ? 88 : 126, -40], { size: 15, alpha: s.slow, anchor: "start" }).label("Glass", [tall ? 88 : 126, 36], { size: 15, alpha: s.slow, anchor: "start" }); }
  },
  notes: {
    answer: "Light travels more slowly in glass than in air. When a beam arrives at a slant, one end of each wave enters the glass and slows down while the other end is still in air. The fast end swings around the slow end, so the beam turns. This turn is called refraction.",
    meet: [["A straw in a glass", "It looks snapped at the waterline, because light from the lower half turned on its way to your eye."], ["Eyeglasses", "A lens is a surface whose slant changes from place to place, so each ray turns by its own amount."], ["Swimming pools", "The bottom looks closer than it is. A pool 2 meters deep looks about 1.5 meters deep from above."], ["Sunsets", "Air bends light a little too. The Sun you see touching the horizon has already gone below it."]],
    number: ["1.5", "The refractive index of ordinary glass. Light in glass covers 200,000 kilometers in a second, against 300,000 in empty space."],
    wrong: ["The glass pushes the light sideways.", "Nothing pushes it. The beam turns only because its two sides change speed at different moments. Head-on, it slows down and goes straight."],
    about: { name: "Refraction", wiki: "https://en.wikipedia.org/wiki/Refraction" }, see: ["optics/dispersion", "optics/focus"],
  },
};
