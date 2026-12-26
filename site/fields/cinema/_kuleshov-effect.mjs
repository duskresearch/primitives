// What the page on the Kuleshov effect is made of: one portrait of one man, the shots that come after it, silent film to print them on, and the theater.
// man() takes no numbers. Whatever changes in his face is not in this file.
import { clamp, hash, lerp, polar, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { STRIP, curtain, seats, shot } from "./parts.mjs";

const H = STRIP.frame, BOX = [[-43, -31.5], [43, -31.5], [43, 31.5], [-43, 31.5]];
const curve = (p, n = 7) => through(p, n, true), open = (p, n = 7) => through(p, n);
export const round = (x, y, w, h, r) => [[x + w - r, y + r, -1], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1], [x + r, y + r, 2]].flatMap(([a, b, q]) => range(6, (i) => polar(r, ((q + i / 5) * Math.PI) / 2, [a, b])));
const PIC = round(-42, -30.5, 84, 61, 3), tones = (look) => { const skin = mix(look.plaster, look.film, 0.2), dark = mix(look.film, look.ground, 0.46); return { skin, dark, half: mix(skin, dark, 0.36), high: shade(mix(look.plaster, look.light, 0.2), 0.35) }; };

/** An eye that rests: o outer corner, i inner corner, up and low the lids, c the iris. */
function eye(g, look, { o, i, up, low, c, r = 1.8, white, iris, lash = 0.62, line = look.edge }) {
  const top = open([o, [lerp(o[0], up[0], 0.55), lerp(o[1], up[1], 0.82)], up, [lerp(up[0], i[0], 0.55), lerp(up[1], i[1], 0.36)], i]), under = open([i, [lerp(i[0], low[0], 0.5), lerp(i[1], low[1], 0.72)], low, [lerp(low[0], o[0], 0.55), lerp(low[1], o[1], 0.5)], o]), hole = [...top, ...under];
  g.poly(hole, { fill: white });
  g.with({ clip: hole }, () => { g.circle(c, r, { fill: iris }).circle(c, r, { stroke: line, thick: 0.3 }).circle(c, r * 0.46, { fill: line }).line(top.map(([x, y]) => [x, y + 0.55]), { stroke: line, thick: 1.1, alpha: 0.35 }).circle([c[0] - 0.62, c[1] - 0.62], 0.36, { fill: look.plaster }); });
  g.line(under, { stroke: line, thick: 0.2, alpha: 0.55 }).line(top, { stroke: line, thick: lash, cap: "round" });
}

export function man(g, look) {
  const t = tones(look), coat = shade(look.night, -0.62), hair = shade(look.wood, -0.74), near = g.px < 0.55, line = shade(look.edge, 0.05);
  g.rect(-43, -31.5, 86, 63, { fill: g.linear([-42, -24], [42, 26], [[0, mix(look.night, look.plaster, 0.2)], [0.45, shade(look.night, -0.2)], [1, shade(look.night, -0.62)]]) });
  g.with({ at: [-3, 3.6] }, () => {
    // the coat, the neck, the collar and the tie
    g.poly(curve([[-46, 40], [-40, 27.6], [-27, 21.8], [-13, 17.4], [0, 20], [13, 17], [27, 21.4], [40, 26.6], [50, 40]], 6), { fill: g.linear([-40, 18], [36, 34], [[0, shade(look.night, -0.34)], [0.45, coat], [1, shade(look.night, -0.8)]]), stroke: look.edge, width: 1.3 });
    g.poly([[-9, 8], [-9.6, 22], [2, 27], [11, 21], [9.6, 8]], { fill: g.linear([-10, 0], [10, 0], [[0, t.half], [0.35, mix(t.half, t.dark, 0.6)], [1, shade(t.dark, -0.3)]]) });
    g.poly([[-9.8, 18.2], [-11.6, 24], [-7, 30], [10, 30], [13.2, 23], [10.6, 17.4], [2, 26.4]], { fill: g.linear([-10, 0], [12, 0], [[0, shade(look.plaster, 0.28)], [0.5, look.plaster], [1, shade(look.plaster, -0.42)]]) });
    g.poly([[-9.8, 17.6], [-11.8, 22.6], [-3.4, 29.6], [1.8, 25.6]], { fill: shade(look.plaster, 0.42), stroke: line, width: 1 }).poly([[10.6, 16.8], [13.4, 21.8], [7.4, 29.2], [1.8, 25.6]], { fill: shade(look.plaster, -0.24), stroke: line, width: 1 });
    g.poly([[-0.4, 25.4], [4.2, 25.4], [5.2, 34], [-1.6, 34]], { fill: g.linear([-1, 0], [5, 0], [[0, look.velvet], [1, shade(look.velvet, -0.5)]]), stroke: line, width: 1 });
    g.poly([[-11.6, 20.8], [-20, 21], [-23, 34], [-1.6, 34], [-4, 29.8]], { fill: shade(look.night, -0.46), stroke: line, width: 1 }).poly([[13.2, 20], [20, 20.6], [24, 34], [5.2, 34], [7.6, 29.6]], { fill: shade(look.night, -0.74), stroke: line, width: 1 });
    // ears, then the head
    g.poly(curve([[-13.8, -7.6], [-16.8, -8.8], [-18, -5.6], [-17, -1], [-15.2, 2], [-13.4, 1.6]]), { fill: t.skin, stroke: line, width: 1.2 }).line(open([[-14.6, -5.8], [-16.4, -6], [-16.2, -2.8], [-14.8, -0.2]]), { stroke: t.dark, thick: 0.55, alpha: 0.7 });
    g.poly(curve([[13.2, -7.4], [15.4, -8], [15.8, -4.4], [14.6, 0], [13, 1]]), { fill: shade(t.dark, -0.12), stroke: line, width: 1.1 });
    const head = curve([[-14, -14], [-14.5, -7], [-14.2, 0], [-13.2, 6.8], [-10.9, 12.8], [-6, 17.2], [0, 18.9], [4.2, 18.7], [8.8, 16], [12, 10.4], [13.3, 4], [13.9, -4], [13.6, -13], [9, -24], [0, -27], [-9, -24]]);
    g.poly(head, { fill: g.linear([-15, -8], [14, 4], [[0, shade(t.skin, -0.05)], [0.3, shade(t.skin, 0.12)], [0.7, t.skin], [1, t.half]]) });
    g.with({ clip: head }, () => {
      const soft = (p, k = 1) => g.poly(curve(p), { fill: t.half, alpha: 0.62 * k }), dark = (p, a = 1) => g.poly(curve(p, 6), { fill: t.dark, alpha: a });
      g.glow([-4, -15], 9, t.high, 0.4).glow([-8.6, 1.4], 6.5, t.high, 0.45);
      soft([[-15, -3], [-12, 2.6], [-8.4, 5.8], [-6, 10.6], [-7.2, 15.2], [-12, 11], [-15, 5]]); // under the cheekbone
      soft([[-9.8, -8.4], [-6, -9.8], [-1.6, -9], [0.2, -7], [-0.8, -3.4], [-1.9, -3.4], [-5, -7.6], [-9, -6.4]], 0.9); // the socket of the near eye
      // the half that turns away from the lamp, first soft, then dark. It leaves one lit triangle on the far cheek.
      soft([[6.2, -26], [6.8, -17], [7.6, -12], [4, -9.4], [2.4, -5], [2.6, 0], [4.6, 3], [6.6, 8.6], [5.4, 12.4], [3.2, 14.8], [2, 21], [18, 21], [18, -26]]);
      dark([[8.4, -26], [8.8, -18], [9.8, -12.6], [8, -10], [4.6, -9.4], [3.5, -7.4], [3.1, -3], [3.6, 0.6], [5, 3.3], [4.4, 4.8], [2.4, 5.3], [3.6, 6.3], [6, 7], [7.9, 8.7], [7.4, 11.4], [6.6, 13.6], [4.4, 15.2], [4.2, 21], [18, 21], [18, -26]]);
      g.poly(curve([[6.6, -0.8], [9, -1], [11.7, -2.1], [11.5, 1.2], [9.9, 4.6], [8.6, 7], [7.3, 4.4], [6.5, 1.6]]), { fill: mix(t.skin, t.half, 0.35) });
      // forehead under the hair, nose, lips and chin
      g.line(open([[-13.4, -8], [-12, -14.4], [-8, -18.6], [0, -20], [7, -19.2]]), { stroke: t.dark, thick: 2.2, alpha: 0.4 });
      g.line(open([[1.5, -8.6], [1.4, -4], [1.9, 0], [2.6, 2.4]]), { stroke: t.high, thick: 1.2, alpha: 0.6 }).circle([2.5, 2.5], 0.9, { fill: t.high, alpha: 0.4 });
      g.line(open([[-1.1, 1.4], [-2, 2.8], [-1.6, 4.3], [-0.3, 4.7]]), { stroke: t.dark, thick: 0.5, alpha: 0.85, cap: "round" }).ellipse([0.8, 4.7], 1, 0.42, { fill: shade(t.dark, -0.45) }, 0.1).ellipse([4, 4.6], 0.8, 0.36, { fill: shade(t.dark, -0.55) }, -0.1);
      if (near) g.line([[[1.1, 5.9], [1, 7.2]], [[2.9, 6.1], [2.8, 7.2]]], { stroke: t.dark, thick: 0.3, alpha: 0.3 });
      const lip = mix(t.half, look.velvet, 0.2), gap = open([[-3.6, 9.5], [-1, 9.4], [0.9, 9.7], [1.9, 9.95], [3, 9.7], [4.8, 9.4], [6.9, 9.5]]);
      g.poly([...gap, ...open([[6.9, 9.5], [4.8, 8.75], [2.9, 8.2], [1.9, 8.5], [0.9, 8.2], [-1, 8.7], [-3.6, 9.5]])], { fill: shade(lip, -0.2) }).poly([...gap, ...open([[6.9, 9.5], [4.9, 10.8], [2, 11.35], [-0.9, 10.8], [-3.6, 9.5]])], { fill: lip }).ellipse([0.2, 10.45], 1.4, 0.32, { fill: t.high, alpha: 0.3 });
      dark([[4.2, 7.9], [7.4, 8.8], [7.4, 11.4], [4, 11.7], [3.6, 9.8]], 0.5); g.line(gap, { stroke: shade(look.velvet, -0.72), thick: 0.55, cap: "round" }); g.ellipse([1.8, 13], 3, 0.7, { fill: t.dark, alpha: 0.5 }).ellipse([0, 15.4], 2.4, 1.3, { fill: t.high, alpha: 0.35 });
      g.line(open([[13.4, -6], [12.8, 3], [11, 9.8], [7.6, 15]]), { stroke: mix(look.night, look.plaster, 0.42), thick: 0.6, alpha: 0.55 }); // light come back from the wall
      eye(g, look, { o: [-8.4, -4.7], i: [-1.5, -4.3], up: [-5, -6.15], low: [-4.7, -3.45], c: [-3.9, -5.15], r: 1.85, white: mix(look.plaster, t.half, 0.12), iris: shade(look.night, -0.1) });
      eye(g, look, { o: [11, -4.8], i: [4.9, -4.3], up: [8.2, -6.05], low: [7.9, -3.45], c: [8.7, -5.15], r: 1.75, white: mix(look.plaster, t.dark, 0.5), iris: shade(look.night, -0.4) });
      g.line([open([[-8.8, -5.9], [-5.2, -7.5], [-1.7, -5.9]]), open([[4.8, -6], [8.2, -7.4], [11.4, -5.9]])], { stroke: shade(t.dark, -0.3), thick: 0.32, alpha: 0.75 });
      g.poly(curve([[-10.9, -9], [-7.6, -10.05], [-3.4, -10], [-0.8, -9.45], [-0.9, -7.95], [-3.6, -8.35], [-7.4, -8.65]]), { fill: hair }).poly(curve([[12.7, -9], [10.2, -9.95], [6.6, -10], [4.1, -9.45], [4.2, -7.95], [6.8, -8.35], [10.2, -8.65]]), { fill: shade(hair, -0.35) });
    });
    g.poly(head, { stroke: line, width: 1.5 });
    // hair combed back from a parting, the way men wore it in 1918
    const cap = curve([[-14.1, -1.6], [-15.7, -7.6], [-16.8, -15], [-15.4, -23], [-10.4, -29], [-2, -32], [7, -31.2], [13.6, -26.8], [16, -19], [15.2, -10.6], [14, -4.4], [13.3, -9], [12.2, -14.4], [9.6, -18.4], [4, -20.2], [-2.6, -20.5], [-7.6, -18.9], [-10.9, -14.8], [-12.4, -9.6], [-12.9, -3.6]], 6);
    g.poly(cap, { fill: g.linear([-15, -28], [16, -12], [[0, shade(look.wood, -0.52)], [0.35, shade(look.wood, -0.62)], [0.7, hair], [1, shade(look.wood, -0.86)]]), stroke: line, width: 1.5 });
    g.with({ clip: cap }, () => {
      g.poly(curve([[-6, -21.4], [-5.4, -26], [0, -29.4], [7.6, -28.8], [5, -27], [0, -26.6], [-3.4, -24.4]]), { fill: shade(look.wood, -0.1), alpha: 0.55 }).poly(curve([[-13.6, -13], [-14, -20], [-10.6, -25.6], [-11.6, -20], [-12, -14]]), { fill: shade(look.wood, -0.1), alpha: 0.42 });
      if (near) g.line(range(9, (i) => { const u = i / 8; return open([[-6 + u * 16.6, -20 + u * u * 3.4], [-4.6 + u * 17, -24.4 + u * u * 4], [-1.4 + u * 16, -28 + u * u * 5.4], [3.4 + u * 12, -30.8 + u * u * 8]], 6); }), { stroke: shade(look.wood, 0.02), thick: 0.24, alpha: 0.55 }).line(range(4, (i) => open([[-12.8 + i * 0.9, -7 - i * 3.6], [-13.8 + i * 1.2, -15 - i * 2], [-11.4 + i * 1.3, -24 - i * 0.8]], 6)), { stroke: shade(look.wood, 0.02), thick: 0.22, alpha: 0.45 });
      g.line(open([[-7.2, -18.6], [-7.6, -24], [-5.4, -29.6]]), { stroke: shade(look.wood, -0.9), thick: 0.7 });
    });
  });
}

/** The woman in the red coat, by moonlight. She looks back to the left, to where he would be. */
export function woman(g, look) {
  shot(g, look, { show: ["sky", "moon", "town"], cam: { up: 10, lens: 150, side: -90 } });
  const t = tones(look), hair = shade(mix(look.night, look.edge, 0.72), -0.1), near = g.px < 0.55, line = look.edge, skin = mix(t.skin, look.plaster, 0.45);
  g.with({ at: [-10, 3], scale: 0.94 }, () => {
    g.poly(curve([[-40, 42], [-33, 28], [-20, 22.4], [-6, 20], [10, 20], [24, 22.8], [35, 29], [42, 42]], 6), { fill: g.linear([-34, 20], [34, 34], [[0, shade(look.coat, 0.12)], [0.5, look.coat], [1, shade(look.coat, -0.5)]]), stroke: line, width: 1.3 });
    const back = curve([[-13.6, -12], [-15.6, -2], [-15.4, 7], [-13, 13.4], [-7, 13], [8, 14], [14.8, 14.4], [18.2, 7], [18, -4], [16.4, -16], [10, -26], [0, -28.4], [-9, -24.4]], 6);
    g.poly(back, { fill: shade(hair, -0.35), stroke: line, width: 1.3 });
    g.poly([[-6, 8], [-7, 24], [9, 24], [8, 8]], { fill: g.linear([-7, 0], [9, 0], [[0, t.half], [1, shade(t.dark, -0.25)]]) });
    const head = curve([[-11.6, -13], [-12.4, -6], [-12, 0], [-10.6, 6], [-7.4, 11.6], [-3, 15.4], [0.4, 15.6], [5.4, 12], [9.6, 6], [11.4, -1], [11.8, -10], [8, -20], [0, -23], [-8, -20]]);
    g.poly(head, { fill: g.linear([-12, -6], [12, 4], [[0, shade(skin, 0.14)], [0.55, skin], [1, t.half]]) });
    g.with({ clip: head }, () => {
      const soft = (p, k = 1) => g.poly(curve(p), { fill: t.half, alpha: 0.6 * k });
      g.glow([-7, 0], 6, look.coat, 0.14);
      soft([[4.6, -24], [6.6, -8], [7.4, -2], [7.8, 3], [5.6, 8], [2.8, 12], [2.6, 18], [16, 18], [16, -24]]); g.poly(curve([[8, -24], [8.6, -8], [9.8, -1], [8.6, 5], [6, 10], [4.4, 17], [16, 18], [16, -24]]), { fill: t.dark, alpha: 0.8 });
      soft([[-10.6, -6.6], [-7.6, -8], [-4, -7.2], [-3.2, -3], [-4.6, -5.8], [-8, -6.8]], 0.7); soft([[0, -7], [4, -7.8], [7.4, -6.4], [4, -6.6], [1, -5.6], [0.2, -2.6]], 0.8);
      g.poly(curve([[-1.4, -6], [-0.9, -2], [-1.2, 1.4], [-1.6, 3], [-0.4, 3.4], [0.9, 2.4], [0.4, -0.6], [0.1, -4]]), { fill: t.half, alpha: 0.75 }).line(open([[-2.5, -5], [-2.7, -1], [-3.1, 1.6]]), { stroke: t.high, thick: 0.9, alpha: 0.7 });
      g.line(open([[-4.4, 1.9], [-4.3, 3], [-3.2, 3.3]]), { stroke: t.dark, thick: 0.34, alpha: 0.7, cap: "round" }).ellipse([-2.5, 3.3], 0.7, 0.3, { fill: shade(t.dark, -0.3) }).ellipse([-0.4, 3.2], 0.6, 0.28, { fill: shade(t.dark, -0.3) });
      const red = mix(shade(look.coat, -0.3), t.half, 0.18), gap = open([[-5.2, 7.6], [-3.2, 7.4], [-1.8, 7.75], [-0.4, 7.4], [2.2, 7.7]]);
      g.poly([...gap, ...open([[2.2, 7.7], [0.4, 6.7], [-0.9, 6.3], [-1.8, 6.6], [-2.7, 6.3], [-3.8, 6.7], [-5.2, 7.6]])], { fill: shade(red, -0.25) }).poly([...gap, ...open([[2.2, 7.7], [0.6, 8.8], [-1.6, 9.3], [-3.7, 8.8], [-5.2, 7.6]])], { fill: red }).line(gap, { stroke: shade(look.velvet, -0.7), thick: 0.4, cap: "round" }).ellipse([-2.6, 8.4], 1, 0.35, { fill: look.plaster, alpha: 0.4 }).ellipse([-1.4, 10.9], 2, 0.5, { fill: t.dark, alpha: 0.35 });
      eye(g, look, { o: [-10.1, -3.7], i: [-4.4, -3.2], up: [-7.3, -5.15], low: [-7.1, -2.55], c: [-7.8, -4], r: 1.6, white: look.plaster, iris: shade(look.wood, -0.45), lash: 0.62 });
      eye(g, look, { o: [6.5, -3.8], i: [0.4, -3.2], up: [3.3, -5.2], low: [3.2, -2.55], c: [2.7, -4], r: 1.65, white: mix(look.plaster, t.half, 0.2), iris: shade(look.wood, -0.55), lash: 0.62 });
      g.poly(curve([[-11, -7], [-8, -8.3], [-4, -7.9], [-3.9, -6.9], [-7.8, -7.3]]), { fill: hair }).poly(curve([[7.8, -7.1], [4.6, -8.4], [0.2, -7.9], [0.2, -6.9], [4.4, -7.4]]), { fill: hair }).line([open([[-10.3, -4.9], [-7.3, -6.3], [-4.4, -4.6]]), open([[0.4, -4.6], [3.4, -6.35], [6.7, -4.9]])], { stroke: t.dark, thick: 0.28, alpha: 0.6 });
    });
    g.poly(head, { stroke: line, width: 1.3 });
    // a bob with a fringe
    const bob = curve([[-15.6, 9.4], [-16.8, -2], [-15.4, -14], [-9.6, -24.4], [0, -28.6], [10.4, -25.8], [16.8, -15.6], [18.2, -3], [18, 8], [15.4, 14.6], [11.4, 12.6], [10.4, 5], [10.8, -4], [9.4, -11.2], [4, -11.8], [-3, -11.6], [-8.6, -11.4], [-10.8, -9.6], [-11.6, -2], [-10.8, 6], [-11.6, 11.8]], 6);
    g.poly(bob, { fill: g.linear([-16, -20], [18, 8], [[0, mix(hair, look.night, 0.42)], [0.4, hair], [1, shade(hair, -0.3)]]), stroke: line, width: 1.4 });
    g.with({ clip: bob }, () => { g.poly(curve([[-12, -14.6], [-6, -20.4], [2, -22], [9, -19], [4, -19.2], [-4, -17.4]]), { fill: mix(look.night, look.plaster, 0.3), alpha: 0.5 }).line(open([[10.6, -26], [17, -15.4], [18.2, -2], [17.6, 9]]), { stroke: look.light, thick: 1.3, alpha: 0.55 }); if (near) g.line(range(9, (i) => open([[-1 + i * 0.6, -28], [-10 + i * 2.6, -20], [-9.4 + i * 2.2, -11]], 6)), { stroke: mix(look.night, look.plaster, 0.2), thick: 0.2, alpha: 0.4 }); });
    // the yellow scarf
    g.poly(curve([[-15, 19], [-9, 14.6], [0, 17.4], [9, 14.4], [16.4, 18.6], [15, 25.6], [3, 28.4], [-10, 26.6]], 6), { fill: g.linear([-14, 14], [16, 28], [[0, mix(look.brass, look.light, 0.55)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: line, width: 1.3 }).line([open([[-12.6, 18.4], [-2, 21.8], [13, 18.6]]), open([[-13, 21.6], [-1, 25], [14, 21.8]])], { stroke: shade(look.brass, -0.5), thick: 0.5, alpha: 0.7 });
  });
}
/** A locomotive at night, coming straight down the track. */
export function train(g, look) {
  const iron = shade(look.iron, -0.62), c = [0, -1];
  g.rect(-43, -31.5, 86, 63, { fill: g.linear([0, -31], [0, 31], [[0, shade(look.night, -0.82)], [0.62, shade(look.night, -0.5)], [0.64, shade(look.night, -0.74)], [1, shade(look.night, -0.86)]]) });
  const steam = mix(look.plaster, look.night, 0.35); for (const [x, y, r, a] of [[-2, -31, 20, 0.6], [-17, -29, 21, 0.55], [-33, -25, 24, 0.45], [16, -30, 17, 0.4], [-29, 11, 18, 0.42], [-41, 15, 18, 0.36], [28, 12, 17, 0.36], [40, 17, 18, 0.3]]) g.glow([x, y], r, steam, a);
  for (let i = 0; i < 5; i++) { const y = 17 + i * i * 0.95, w = 13 + (y - 17) * 1.9; g.poly([[-w, y], [w, y], [w * 1.03, y + 0.8 + i * 0.35], [-w * 1.03, y + 0.8 + i * 0.35]], { fill: shade(look.wood, -0.62) }); }
  for (const m of [-1, 1]) g.poly([[m * 8.6, 16], [m * 9.8, 16], [m * 29.5, 32], [m * 25.4, 32]], { fill: g.linear([0, 16], [0, 32], [[0, shade(look.iron, -0.3)], [1, mix(look.iron, look.light, 0.55)]]) });
  g.rect(-17, 8, 34, 9, { fill: look.edge }).poly([[-6.4, -17], [-7.6, -25.5], [7.6, -25.5], [6.4, -17]], { fill: iron, stroke: look.edge, width: 1.2 }).rect(-8.8, -27.4, 17.6, 2.8, { r: 0.8, fill: shade(look.iron, -0.4), stroke: look.edge, width: 1.1 });
  g.circle(c, 17.6, { fill: g.linear([-15, -16], [14, 14], [[0, shade(look.iron, -0.22)], [0.5, iron], [1, shade(look.iron, -0.82)]]), stroke: look.edge, width: 1.5 }).circle(c, 14, { fill: g.linear([-12, -14], [12, 12], [[0, shade(look.iron, -0.36)], [1, shade(look.iron, -0.8)]]), stroke: look.edge, width: 1.3 });
  range(16, (i) => g.circle(polar(15.8, (i / 16) * Math.PI * 2 + 0.2, c), 0.55, { fill: shade(look.iron, 0.05), stroke: look.edge, width: 0.7 }));
  g.rect(-12, 0.6, 24, 1.8, { r: 0.8, fill: shade(look.iron, -0.12), stroke: look.edge, width: 0.8 }).circle([0, 1.5], 2.4, { fill: look.brass, stroke: look.edge, width: 1 }).line([[0, 1.5], [3.6, 5.6]], { stroke: look.brass, thick: 1, cap: "round" });
  g.rect(-23, 11, 46, 6.4, { r: 0.8, fill: g.linear([-23, 0], [23, 0], [[0, look.coat], [0.6, shade(look.coat, -0.25)], [1, shade(look.coat, -0.5)]]), stroke: look.edge, width: 1.3 });
  for (const x of [-15.5, 15.5]) { g.circle([x, 14.2], 4.6, { fill: g.linear([x - 4, 10], [x + 4, 18], [[0, shade(look.iron, 0.15)], [1, shade(look.iron, -0.6)]]), stroke: look.edge, width: 1.3 }).circle([x, 14.2], 2.6, { stroke: look.edge, width: 0.8, alpha: 0.6 }); g.glow([x, 6.6], 9, look.light, 0.8).circle([x, 6.6], 2.1, { fill: shade(look.light, 0.5), stroke: look.edge, width: 0.9 }); }
  g.glow([0, -12.4], 27, look.light, 0.7).glow([0, -12.4], 11, look.light, 0.95).circle([0, -12.4], 5, { fill: shade(look.light, 0.6), stroke: look.brass, thick: 1.2 }).circle([0, -12.4], 5.8, { stroke: look.edge, width: 1.1 });
}
export function soup(g, look) {
  g.rect(-43, -31.5, 86, 63, { fill: g.linear([0, -30], [0, 0], [[0, shade(look.velvet, -0.6)], [1, shade(look.velvet, -0.3)]]) }).glow([-20, -26], 46, look.light, 0.35);
  g.rect(-43, -6, 86, 40, { fill: g.linear([-42, 0], [42, 20], [[0, shade(look.wood, 0.18)], [0.5, look.wood], [1, shade(look.wood, -0.35)]]) }).line(range(5, (i) => through([[-43, 1 + i * 7], [-10, -0.4 + i * 7.4], [20, 1.6 + i * 7], [43, 0 + i * 7.3]], 6)), { stroke: shade(look.wood, -0.4), width: 0.8, alpha: 0.6 }).line([[-43, -6], [43, -6]], { stroke: look.edge, width: 1 });
  g.ellipse([5, 21], 38, 9, { fill: look.shadow, alpha: 0.4 }).ellipse([0, 17], 36, 9.5, { fill: g.linear([-36, 0], [36, 0], [[0, shade(look.plaster, 0.2)], [0.6, look.plaster], [1, shade(look.plaster, -0.35)]]), stroke: look.edge, width: 1.1 }).ellipse([0, 16.6], 25, 6, { fill: shade(look.plaster, -0.22) });
  g.poly(through([[-27, 0], [-25, 9], [-15, 18.5], [0, 20.4], [15, 18.5], [25, 9], [27, 0]], 8), { fill: g.linear([-27, 0], [27, 0], [[0, shade(look.night, 0.5)], [0.3, shade(look.night, 0.2)], [1, shade(look.night, -0.45)]]), stroke: look.edge, width: 1.2 });
  g.ellipse([0, 0], 27, 8, { fill: shade(look.plaster, 0.05), stroke: look.edge, width: 1.2 }).ellipse([0, 0.7], 24.2, 6.6, { fill: g.linear([-24, -5], [24, 6], [[0, shade(look.film, 0.35)], [0.5, look.film], [1, shade(look.film, -0.25)]]), stroke: shade(look.film, -0.5), width: 0.9 });
  for (const [x, y, r] of [[-13, 1.6, 2.6], [-4, 3.8, 1.8], [-8, -2, 1.5], [2, -1.6, 2.2], [-17, -0.6, 1.4], [5, 3, 1.5]]) g.ellipse([x, y], r, r * 0.42, { fill: look.light, alpha: 0.75 }); for (const [x, y, a] of [[-10, 0, 0.3], [-1, 1.4, -0.4], [6, -2.6, 0.2], [-16, 2.4, -0.2]]) g.ellipse([x, y], 1.5, 0.5, { fill: look.green }, a);
  g.line([[12, 1], [35, -15]], { stroke: look.edge, thick: 3.1 }).line([[12, 1], [35, -15]], { stroke: mix(look.iron, look.plaster, 0.5), thick: 2.2 }).ellipse([10.4, 2], 5, 2, { fill: mix(look.iron, look.plaster, 0.35), stroke: look.edge, width: 0.9 }, -0.3);
  for (const [x, k] of [[-10, 1], [0, -1], [9, 1]]) g.line(through([[x, -6], [x + 2.6 * k, -12], [x - 1.8 * k, -18], [x + 2 * k, -24], [x, -29]], 7), { stroke: look.plaster, thick: 1.8, alpha: 0.2 });
}
export function coffin(g, look) {
  g.rect(-43, -31.5, 86, 63, { fill: g.linear([0, -30], [0, 18], [[0, shade(look.night, -0.72)], [1, shade(look.night, -0.4)]]) }).rect(-43, 15, 86, 18, { fill: g.linear([0, 15], [0, 31], [[0, shade(look.night, -0.62)], [1, shade(look.night, -0.78)]]) });
  for (const x of [-34.5, 34.5]) { g.glow([x, -14.5], 26, look.light, 0.55); g.line([[x, 24], [x, 0]], { stroke: look.edge, thick: 2.8 }).line([[x, 24], [x, 0]], { stroke: look.brass, thick: 1.8 }).ellipse([x, 24.4], 5, 1.5, { fill: look.brass, stroke: look.edge, width: 0.9 }).ellipse([x, 0], 3.4, 1.1, { fill: look.brass, stroke: look.edge, width: 0.8 }); g.rect(x - 1.5, -10.5, 3, 10.5, { fill: g.linear([x - 1.5, 0], [x + 1.5, 0], [[0, shade(look.plaster, 0.3)], [1, shade(look.plaster, -0.25)]]), stroke: look.edge, width: 0.7 }); g.poly(through([[x, -18.4], [x + 1.3, -14.4], [x, -11.6], [x - 1.3, -14.4]], 6, true), { fill: shade(look.light, 0.45) }); }
  g.poly([[-26, 9], [26, 9], [28, 26], ...range(8, (i) => [28 - (i + 0.5) * 7, 26 + (i % 2 ? 1.4 : -0.4)]), [-28, 26]], { fill: g.linear([-28, 0], [28, 0], [[0, shade(look.velvet, 0.05)], [0.5, shade(look.velvet, -0.2)], [1, shade(look.velvet, -0.55)]]), stroke: look.edge, width: 1 }).line(range(6, (i) => [[-20 + i * 8, 11], [-21 + i * 8.4, 25]]), { stroke: shade(look.velvet, -0.6), width: 0.9 });
  g.poly([[-23, 0], [-13, 0.4], [23, 0], [21, 10], [-21, 10]], { fill: g.linear([0, 0], [0, 10], [[0, shade(look.plaster, -0.08)], [1, shade(look.plaster, -0.4)]]), stroke: look.edge, width: 1.1 }).poly([[-23, 0], [-17, -6], [17, -6], [23, 0]], { fill: shade(look.plaster, 0.25), stroke: look.edge, width: 1.1 }).line([[-22.2, 2.4], [22.2, 2.4]], { stroke: shade(look.plaster, -0.5), width: 0.8 });
  for (const x of [-12, 0, 12]) g.line(through([[x - 2.6, 5], [x - 1.8, 7], [x + 1.8, 7], [x + 2.6, 5]], 5), { stroke: shade(look.brass, -0.1), width: 1.5 });
  for (let i = 0; i < 9; i++) g.ellipse([-10 + i * 2.5, -5.6 + 1.6 * hash(i, 5)], 3, 1, { fill: shade(look.green, -0.42 + 0.2 * hash(i, 2)) }, -0.7 + 1.4 * hash(i, 6));
  for (let i = 0; i < 7; i++) { const c = [-8.4 + i * 2.8, -7.4 - 1.9 * Math.sin(((i + 0.5) / 7) * Math.PI) + (i % 2) * 1.2]; for (let k = 0; k < 5; k++) g.circle([c[0] + 1.25 * Math.cos(k * 1.257 + i), c[1] + 1.1 * Math.sin(k * 1.257 + i)], 0.98, { fill: shade(look.plaster, i % 2 ? 0.55 : 0.3), stroke: shade(look.plaster, -0.45), width: 0.5 }); g.circle(c, 0.75, { fill: look.brass }); }
}
export function black(g, look) { g.rect(-43, -31.5, 86, 63, { fill: look.edge }).line([[[-22, -31], [-21, 31]], [[18, -10], [18.6, 22]]], { stroke: look.plaster, width: 0.7, alpha: 0.14 }); }
/** Blank film before the first shot, with the mark that says where it starts. */
export function leader(g, look) { const c = shade(look.film, -0.62); g.rect(-43, -31.5, 86, 63, { fill: mix(look.film, look.light, 0.42) }).circle([0, 0], 19, { stroke: c, thick: 1.1 }).line([[[-34, 0], [34, 0]], [[0, -26], [0, 26]]], { stroke: c, thick: 0.8 }); }

/** Silent film: no soundtrack, so the picture sits in the middle. Rows from a to b, 76 to a row. dim(j) 0 to 1 puts a picture in the dark. */
export function film(g, look, { at = [0, 0], from, to, picture, dim, alpha: a = 1, light = 0 } = {}) {
  const y0 = from * H, y1 = to * H, near = g.px < 0.3, print = clamp((0.31 - g.px) / 0.1), color = mix(look.film, look.light, 0.1 * light);
  g.with({ at, alpha: a }, () => g.with({ clip: [[-71, y0 - 1], [71, y0 - 1], [71, y1 + 1], [-71, y1 + 1]] }, () => {
    const holes = []; for (let y = Math.floor(y0 / 19) * 19 + 9.5; y < y1; y += 19) if (y - 5 > y0 && y + 5 < y1) for (const x of [-56.4, 56.4]) holes.push(round(x - 5.6, y - 4, 11.2, 8, 2));
    const pics = range(Math.ceil(to) - Math.floor(from), (i) => i + Math.floor(from));
    g.poly([[[-70, y0], [70, y0], [70, y1], [-70, y1]], ...holes], { fill: color, rule: "evenodd" }).poly(holes, { stroke: look.edge, width: 1 });
    if (near) g.line(holes.map((h) => h.slice(8, 16)), { stroke: shade(color, 0.45), width: 1.1, alpha: 0.8 });
    for (const j of pics) { const y = (j + 0.5) * H; g.with({ at: [0, y] }, () => { g.with({ clip: PIC }, () => { picture(g, j); const d = dim?.(j) ?? 0; if (d > 0) g.poly(BOX, { fill: look.edge, alpha: d }); }); g.poly(PIC, { stroke: look.edge, width: 1.5 }); if (print > 0) g.type("NITRATE FILM", [65.6, 0], 3.4, { rot: Math.PI / 2, anchor: "middle", fill: shade(look.film, 0.5), font: '"Libre Franklin", sans-serif', weight: 600, track: 0.1, alpha: 0.7 * print }); }); }
    g.line([[[-70, y0], [-70, y1]], [[70, y0], [70, y1]]], { stroke: look.edge, width: 1.6 }).line([[-68.6, y0], [-68.6, y1]], { stroke: shade(color, 0.5), width: 1.1, alpha: 0.7 });
  }));
}
/** Two ends of film held together with clear tape. */
export function splice(g, look, x, y) { g.rect(x - 70, y - 6.4, 140, 12.8, { fill: look.plaster, alpha: 0.26 }).line([[[x - 70, y - 6.4], [x + 70, y - 6.4]], [[x - 70, y + 6.4], [x + 70, y + 6.4]]], { stroke: look.plaster, width: 0.8, alpha: 0.6 }).line([[x - 70, y], [x + 70, y]], { stroke: look.edge, width: 1.5 }); }
export function lightbox(g, look, [x, y], [w, h]) {
  g.shadow([x + 12, y + h + 12], w * 1.1, 34, 0.5).rect(x - w, y - h, 2 * w, 2 * h, { r: 8, fill: g.linear([x - w, y - h], [x + w, y + h], [[0, shade(look.iron, 0.1)], [1, shade(look.iron, -0.5)]]), stroke: look.edge, width: 1.5 }).line([[x - w + 7, y - h + 1.6], [x + w - 7, y - h + 1.6]], { stroke: shade(look.iron, 0.5), width: 1.1, alpha: 0.8 });
  const q = 14; g.rect(x - w + q, y - h + q, 2 * (w - q), 2 * (h - q), { r: 4, fill: g.radial([x, y], w * 1.15, [[0, mix(look.light, look.plaster, 0.55)], [0.6, mix(look.light, look.plaster, 0.3)], [1, mix(look.light, look.film, 0.45)]]), stroke: look.edge, width: 1.5 });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.circle([x + a * (w - 7), y + b * (h - 7)], 3, { fill: look.brass, stroke: look.edge, width: 1 }).line([[x + a * (w - 7) - 1.8, y + b * (h - 7) + 0.7], [x + a * (w - 7) + 1.8, y + b * (h - 7) - 0.7]], { stroke: look.edge, width: 1 });
}
/** Someone in the row in front of you, from behind, with light from the screen along the edge. */
function viewer(g, look, x, y, s) {
  const body = shade(look.ground, -0.62), rim = mix(look.film, look.light, 0.55), L = [[-0.62, 1.2], [-0.56, 0.42], [-0.4, 0.14], [-0.17, 0.02], [-0.115, -0.1], [-0.13, -0.2]], put = (p) => p.map(([a, b]) => [x + a * s, y + b * s]), neck = [...L, ...L.map(([a, b]) => [-a, b]).reverse()];
  const head = curve(put([[0, -0.66], [-0.15, -0.61], [-0.215, -0.46], [-0.205, -0.31], [-0.13, -0.17], [0, -0.13], [0.13, -0.17], [0.205, -0.31], [0.215, -0.46], [0.15, -0.61]]));
  for (const m of [-1, 1]) g.ellipse([x + m * 0.205 * s, y - 0.36 * s], 0.03 * s, 0.06 * s, { fill: body, stroke: look.edge, width: 1 });
  g.poly(open(put(neck), 6), { fill: body }).poly(head, { fill: body }).line([open(put(L.slice(1)), 6), open(put(L.slice(1).map(([a, b]) => [-a, b])), 6)], { stroke: rim, width: 1.6, alpha: 0.75 }).line(open(put([[-0.2, -0.3], [-0.215, -0.46], [-0.15, -0.61], [0, -0.66], [0.15, -0.61], [0.215, -0.46], [0.2, -0.3]])), { stroke: rim, width: 2, alpha: 0.95 });
}
/** The house closes in around one frame: velvet from both sides and above, rows of heads from below. k 0 to 1. you 0 to 1 brings up the front row. */
export function house(g, look, c, k, you) {
  const [hw, hh] = [42, 30.5], off = 1 - k, side = hw + 2 + off * 420, low = hh + 2 + off * 330;
  g.with({ at: c, alpha: clamp(k * 6) }, () => {
    g.rect(-900, low - 3.5, 1800, 700, { fill: look.edge }).rect(-900, low, 1800, 700, { fill: look.ground });
    for (const m of [-1, 1]) { g.rect(m > 0 ? side - 2.2 : -side - 420, -500, 422.2, 500 + low, { fill: look.edge }); g.with({ clip: [[-900, -500], [900, -500], [900, low + 5], [-900, low + 5]] }, () => curtain(g, look, { x: [m * side, m * (side + 230)], y: [-500, low + 3], fold: 7.5, lit: 0.7 })); }
    g.rect(-900, -hh - 2 - off * 260 - 400, 1800, 402.4, { fill: look.edge }); curtain(g, look, { x: [-300, 300], y: [-420 - off * 260, -hh - 3.4 - off * 260], fold: 9.4, lit: 0.25 });
    g.glow([0, 0], 120, look.light, 0.06 * k);
    seats(g, look, { x: [-230, 230], rows: [[hh + 12, 11, 1], [hh + 21, 14, 2], [hh + 33, 18, 3], [hh + 50, 24, 4]].map(([y, z, q]) => [y + off * 330, z, q]) });
    const y = hh + 42 + off * 330; g.rect(-900, y, 1800, 34, { fill: g.linear([0, y], [0, y + 32], [[0, alpha(look.ground, 0)], [1, look.ground]]) }).rect(-900, y + 32, 1800, 600, { fill: look.ground });
    if (you > 0) { const v = hh + 14 + (1 - you) * 130; for (const [x, s, dy] of [[-88, 40, 3], [82, 42, 1], [38, 40, 4], [-34, 46, 0]]) viewer(g, look, x, v + dy, s); g.rect(-900, v + 12, 1800, 20, { fill: g.linear([0, v + 12], [0, v + 27], [[0, alpha(look.ground, 0)], [1, look.ground]]) }).rect(-900, v + 27, 1800, 600, { fill: look.ground }); }
  });
}
