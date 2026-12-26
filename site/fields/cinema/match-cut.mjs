import { clamp, hash, lerp, phase, polar, range, smooth, through, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SET, STRIP, strip } from "./parts.mjs";

// Three shots, each 84 by 61 around 0,0 like a frame of film. In all of them one pale circle sits at C with radius R. Nothing else agrees.
const C = [0, -4], R = 18, K = 10, F = STRIP.frame, LATE = 5; // an eye needs about 0.2 s before it sets off: five frames at 24 a second
/** A box with round corners. */
const round = (x, y, w, h, r) => [[x + w - r, y + r, -1], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1], [x + r, y + r, 2]].flatMap(([a, b, q]) => range(7, (i) => polar(r, ((q + i / 6) * Math.PI) / 2, [a, b])));
/** One frame of film cut from the strip, held close enough to read its edge. */
function frame(g, look, print) {
  const W = STRIP.wide / 2, loud = (y) => clamp(0.5 + 0.28 * Math.sin(y * 0.21) * Math.sin(y * 0.047 + 1) + 0.2 * Math.sin(y * 0.83 + 2) * Math.sin(y * 0.031)), ys = range(153, (i) => -F / 2 + (i / 152) * F), x = STRIP.sound, holes = [];
  for (const y of [-28.5, -9.5, 9.5, 28.5]) for (const s of [-56.4, 56.4]) holes.push(round(s - 5.6, y - 4, 11.2, 8, 2));
  g.poly([[[-W, -F / 2], [W, -F / 2], [W, F / 2], [-W, F / 2]], ...holes], { fill: look.film, rule: "evenodd", stroke: look.edge, width: 1.4 }).poly(holes, { stroke: look.edge, width: 1.2 }).line(holes.map((h) => h.slice(7, 21)), { stroke: shade(look.film, 0.45), width: 1.2, alpha: 0.8 }).line([[-W + 0.5, -F / 2], [-W + 0.5, F / 2]], { stroke: shade(look.film, 0.5), width: 1.4, alpha: 0.7 });
  g.rect(x - 5.2, -F / 2, 10.4, F, { fill: mix(look.film, look.edge, 0.72) }).poly([...ys.map((y) => [x - 0.5 - 4 * loud(y), y]), ...ys.reverse().map((y) => [x + 0.5 + 4 * loud(y), y])], { fill: look.light, alpha: 0.85 });
  if (print > 0) g.type("SAFETY FILM", [64.6, 0], 4.2, { rot: Math.PI / 2, anchor: "middle", fill: shade(look.film, 0.6), font: '"Libre Franklin", sans-serif', weight: 600, track: 0.08, alpha: 0.85 * print });
}
const box = [[-42.2, -30.7], [42.2, -30.7], [42.2, 30.7], [-42.2, 30.7]];

function moon(g, look) {
  g.rect(-43, -31, 86, 62, { fill: g.linear([0, -31], [0, 28], [[0, shade(look.night, -0.5)], [0.6, look.night], [1, mix(look.night, look.light, 0.42)]]) });
  if (g.px < 1.2) for (let i = 0; i < 60; i++) { const p = [-42 + 84 * hash(i, 11), -30 + 46 * hash(i, 12)]; if (Math.hypot(p[0] - C[0], p[1] - C[1]) > R + 3) g.circle(p, 0.12 + 0.26 * hash(i, 13) ** 2, { fill: look.plaster, alpha: 0.45 + 0.5 * hash(i, 14) }); }
  SET.moon(g, look, { at: C, r: R });
  for (const [x, y, w, h] of [[-35, 7, 14, 1.4], [-33, 10, 9, 1.1], [33, -1, 14, 1.4], [37, 2, 12, 1]]) g.poly(through([[x - w, y], [x - w * 0.3, y - h], [x + w * 0.5, y - h * 0.8], [x + w, y], [x + w * 0.2, y + h * 0.5]], 6, true), { fill: mix(look.night, look.plaster, 0.34), alpha: 0.6 });
  g.with({ at: [0, 30.7 - 99 * 0.135], scale: 0.135 }, () => SET.town(g, look, { span: [-325, 325], along: 1340 }));
}
/** Her umbrella from straight above, on the wet boards of the platform. */
function umbrella(g, look, at = C) {
  const near = g.px < 0.9, base = shade(mix(look.night, look.velvet, 0.32), -0.42);
  g.rect(-43, -31, 86, 62, { fill: base });
  g.with({ rot: -0.2 }, () => { for (let i = -7; i < 7; i++) { g.rect(-56, i * 7.4, 112, 7.4, { fill: shade(base, 0.02 + 0.2 * hash(i, 3)) }); if (near) { const x = -40 + 70 * hash(i, 5); g.line([[x, i * 7.4], [x, i * 7.4 + 7.4]], { stroke: look.edge, width: 1, alpha: 0.7 }); for (const e of [-1.2, 1.2]) g.circle([x + e, i * 7.4 + 3.7], 0.24, { fill: look.edge }); } } g.line(range(15, (i) => [[-56, (i - 7) * 7.4], [56, (i - 7) * 7.4]]), { stroke: look.edge, width: 1.1, alpha: 0.75 }); });
  // lamplight lying on the wet wood, and a puddle that holds some of it
  g.glow([-40, -30], 40, look.light, 0.42).glow([40, 32], 22, look.light, 0.16);
  g.poly(through([[20, 21], [27, 17.5], [36, 18.6], [43, 17], [46, 26], [35, 28.6], [26, 27]], 7, true), { fill: g.linear([20, 17], [40, 29], [[0, mix(look.night, look.light, 0.34)], [1, look.night]]), alpha: 0.85, stroke: look.edge, width: 0.8 });
  if (near) for (const [x, y, r] of [[30, 22.5, 3], [38, 24, 2], [-34, 14, 2.4], [-26, -21, 1.8], [33, -20, 2.2], [-15, 25, 2]]) g.circle([x, y], r, { stroke: look.plaster, width: 0.9, alpha: 0.45 }).circle([x, y], r * 0.5, { stroke: look.plaster, width: 0.8, alpha: 0.35 });
  g.circle([at[0] + 4.6, at[1] + 6], R * 1.02, { fill: look.shadow, alpha: 0.5 });
  // the red coat and one boot, stepping out from under it
  g.with({ at, rot: 0.88 }, () => { g.poly(through([[16, -3.4], [21.4, -3], [23.6, -1.2], [23.6, 1], [21.4, 2.4], [16, 2.6]], 6, true), { fill: shade(look.night, -0.6), stroke: look.edge, width: 1 }); g.poly(through([[8, -11.5], [17, -9], [19.9, -3], [19.6, 4], [16, 9.6], [8, 11]], 6, true), { fill: g.linear([0, -10], [0, 10], [[0, look.coat], [1, shade(look.coat, -0.4)]]), stroke: look.edge, width: 1.1 }); });
  const rim = (a, b, n = 9) => range(n, (i) => { const u = i / (n - 1); return polar(R * (1 - 0.014 * Math.sin(u * Math.PI)), lerp(a, b, u), at); });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2, b = a + TAU / 8, m = (a + b) / 2, lit = Math.cos(m + (Math.PI * 3) / 4), c = mix(look.plaster, look.light, 0.16); g.poly([at, ...rim(a, b)], { fill: g.radial(at, R, [[0, shade(c, 0.3 + 0.14 * lit)], [0.75, shade(c, 0.02 + 0.2 * lit)], [1, shade(c, -0.14 + 0.18 * lit)]]), stroke: shade(look.plaster, -0.5), width: near ? 1 : 0.5 }); }
  g.poly(range(8, (i) => rim((i / 8) * TAU + 0.2, ((i + 1) / 8) * TAU + 0.2)).flat(), { stroke: look.edge, width: 1.3 });
  if (near) { g.line(range(8, (i) => [at, polar(R + 0.9, (i / 8) * TAU + 0.2, at)]), { stroke: shade(look.plaster, -0.55), width: 1.1 }); g.circle(at, 1.5, { fill: look.brass, stroke: look.edge, width: 1 }).circle([at[0] - 0.4, at[1] - 0.4], 0.5, { fill: shade(look.brass, 0.6) });
    g.line(range(34, (i) => { const a = (i / 34) * TAU + hash(i, 7) * 0.1, r = R + 0.5; return [polar(r, a, at), polar(r + 0.6 + 1.3 * hash(i, 8), a + 0.05, at)]; }), { stroke: look.plaster, width: 0.9, alpha: 0.7 });
    // rain falls away from an eye that looks down, so every drop points at the middle of the picture
    g.line(range(70, (i) => { const p = [-46 + 92 * hash(i, 21), -34 + 68 * hash(i, 22)], k = 1 - 0.05 - 0.07 * hash(i, 23); return [p, [p[0] * k, p[1] * k]]; }), { stroke: look.plaster, width: 1, alpha: 0.5 }); }
}
/** The next morning: milk foam in a cup, on a checked cloth, beside a train ticket. */
function coffee(g, look) {
  const cloth = shade(look.plaster, 0.22), blue = look.night;
  g.rect(-43, -31, 86, 62, { fill: cloth });
  g.with({ rot: 0.1 }, () => { for (let i = -5; i < 6; i++) g.rect(i * 11 - 2.8, -45, 5.6, 90, { fill: blue, alpha: 0.26 }); for (let i = -4; i < 5; i++) g.rect(-55, i * 11 - 2.8, 110, 5.6, { fill: blue, alpha: 0.26 }); });
  g.poly([[-20, -31], [43, -31], [43, 4], [8, 31], [-43, 31], [-43, -2]], { fill: look.light, alpha: 0.24 });
  g.with({ at: [-29.5, 19], rot: -0.24 }, () => { g.rect(-9.5, -5, 21, 12, { fill: look.shadow, alpha: 0.24 }).rect(-10.5, -6, 21, 12, { r: 0.6, fill: look.brass, stroke: look.edge, width: 1 }).rect(-9.3, -4.8, 18.6, 9.6, { stroke: look.edge, width: 0.8, alpha: 0.6 }).type("ONE WAY", [0, -0.2], 3.2, { anchor: "middle", fill: look.edge, weight: 600, track: 0.1 }).type("No. 4417", [0, 3.4], 2.3, { anchor: "middle", fill: look.edge, italic: true }); g.circle([8, -3.2], 0.9, { fill: cloth, stroke: look.edge, width: 0.8 }); });
  g.ellipse([C[0] + 5, C[1] + 7], 29, 28, { fill: look.shadow, alpha: 0.3 }).circle(C, 27, { fill: g.linear([-20, -24], [20, 20], [[0, shade(look.plaster, 0.5)], [1, shade(look.plaster, -0.1)]]), stroke: look.edge, width: 1.3 }).circle(C, 25.2, { stroke: look.coat, thick: 0.7 }).circle(C, 21.5, { stroke: shade(look.plaster, -0.3), width: 0.9 });
  g.with({ at: C, rot: 2.5 }, () => g.poly(through([[-9, 22.2], [2, 21.8], [9, 21.4], [14, 20.4], [17.6, 21.4], [17.6, 23.8], [14, 24.4], [9, 23.2], [-9, 23.6]], 6, true), { fill: look.iron, stroke: look.edge, width: 1 }));
  g.circle([C[0] + 2.6, C[1] + 3.6], R, { fill: look.shadow, alpha: 0.35 });
  g.with({ at: C, rot: 0.5 }, () => { const h = through([[16, -4.5], [24, -5], [27, 0], [24, 5], [16, 4.5]], 7); g.line(h, { stroke: look.edge, thick: 3.7 }).line(h, { stroke: shade(look.plaster, 0.25), thick: 3.4 }); });
  g.circle(C, R, { fill: g.linear([-14, -18], [14, 12], [[0, shade(look.plaster, 0.65)], [1, shade(look.plaster, -0.08)]]), stroke: look.edge, width: 1.4 }).circle(C, 15.8, { fill: shade(look.film, -0.45), stroke: shade(look.plaster, -0.45), width: 1 });
  g.circle([C[0] + 0.3, C[1] + 0.4], 14.6, { fill: g.radial(C, 15, [[0, shade(look.plaster, 0.3)], [0.72, mix(look.plaster, look.film, 0.2)], [1, mix(look.plaster, look.film, 0.75)]], [C[0] - 3, C[1] - 4]) });
  g.line(range(4, (k) => range(30, (i) => { const u = i / 29, a = k * 1.57 + u * 2.6; return polar(2 + u * 10.5, a, C); })), { stroke: mix(look.film, look.plaster, 0.25), thick: 0.9, alpha: 0.6 });
}
/** The three shots side by side with their edges sliding: 0 moon, 1 umbrella, 2 coffee, 0.5 half and half. */
function shots(g, look, w, m = [0, 0]) {
  const X1 = lerp(43, -43, clamp(w)), X2 = lerp(43, -43, clamp(w - 1)), part = (a, b, f) => { if (b - a > 0.05 && b > -42.2 && a < 42.2) g.with({ clip: [[Math.max(a, -43), -31], [Math.min(b, 43), -31], [Math.min(b, 43), 31], [Math.max(a, -43), 31]] }, f); };
  part(-43, X1, () => moon(g, look)); part(X1, X2, () => umbrella(g, look, [C[0] + m[0], C[1] + m[1]])); part(X2, 43, () => coffee(g, look));
  for (const x of [X1, X2]) if (Math.abs(x) < 42.2) g.line([[x, -31], [x, 31]], { stroke: look.edge, width: 3.4 }).line([[x, -31], [x, 31]], { stroke: look.plaster, width: 1.2 });
}
/** Where you are looking. */
const eye = (g, look, p, r = 2.6) => g.circle(p, r, { fill: look.coat, stroke: look.edge, width: 1.3 }).circle(p, r * 1.75, { stroke: look.edge, width: 3.6 }).circle(p, r * 1.75, { stroke: look.coat, width: 2 });
const lost = (m) => Math.hypot(...m) > R * 0.62; // further than this and the old spot is no longer on the umbrella's middle

export default {
  ask: "How can a film jump to another place without losing you?",
  opening: { wipe: 0, ring: 0, film: 0, guide: 0, gaze: 0, two: 0, bx: 23, by: 14, mx: 0, my: 0, play: 0 },
  frame: [-440, -330, 880, 660], tall: [-400, -400, 800, 800],
  title: { set: { wipe: 0.5 }, room: [0.2, 0.03, 1.04, 0.745], frame: [-466, -330, 860, 725], tall: [-245, -300, 490, 640] },
  beats: [
    { say: "The moon hangs over a sleeping town.", set: {}, room: [0, -0.07, 1, 0.78], frame: [-476, -360, 900, 750], tall: [-235, -300, 470, 600] },
    { say: "Cut. The moon is an umbrella, seen from above in the rain, with someone in red underneath.", set: { wipe: 1 }, room: [0, -0.07, 1, 0.78] },
    { say: "Half of one picture, half of the other: a night sky, and wet boards seen from above. Only the circle is the same, in size and in place.", at: "r", set: { wipe: 0.5, ring: 1 }, frame: [-200, -238, 390, 396], tall: [-215, -270, 430, 470] },
    { say: "On the strip of film, the cut is a thin line between two frames. Follow the red lines down across it. The circle stays in its place.", at: "r", set: { wipe: 1, film: 1, guide: 1 }, frame: [-760, -1120, 1420, 1500], tall: [-760, -1300, 1420, 1900] },
    { say: "You were looking at the moon. After the cut, you are already looking at the umbrella.", at: "tl", size: "l", room: [0.62, 0, 0.98, 1], set: { wipe: 1, film: 1, gaze: 1 }, frame: [-770, -1480, 1440, 2700], tall: [-770, -1500, 1440, 2900] },
    { say: "Put the umbrella somewhere else and your eye is left behind. It needs about a fifth of a second to set off, and by then five frames have gone.", at: "l", set: { wipe: 1, film: 1, gaze: 1, two: 1 }, frame: [-770, -1150, 3700, 4350], tall: [-850, -1500, 3750, 5000] },
    { say: "One more cut, and it is morning. Your eye never has to search, so your mind takes the pictures as one story.", set: { wipe: 2 }, room: [0, -0.07, 1, 0.78], frame: [-476, -360, 900, 750], tall: [-235, -300, 470, 600] },
  ],
  play: { say: "Drag the umbrella and run the cut. Find how far it can stray before your eye, the red dot, is left behind.", set: { wipe: 1, mx: 13, my: 9, play: 1, two: 1, gaze: 1 }, frame: [-470, -400, 1720, 800], tall: [-440, -330, 880, 1380] },
  handles: [{ keys: ["mx", "my"], key: "mx", ranges: [[-23, 23], [-8, 16]], value: (s) => { const far = lost([s.mx, s.my]) ? "Your eye is left behind." : "Your eye is already there.", say = (v, size, a, b) => `${Math.round((Math.abs(v) / size) * 100)} percent of the picture ${v < 0 ? a : b} of the moon's place. ${far}`; return [say(s.mx, 84, "to the left", "to the right"), say(s.my, 61, "above", "below").replace("above of", "above").replace("below of", "below")]; }, min: -23, max: 23, label: ["Place of the umbrella in the picture, from left to right", "Place of the umbrella in the picture, from top to bottom"], at: (s) => [(C[0] + s.mx) * K, (C[1] + s.my) * K], from: 8, drag: (p) => ({ mx: clamp(p[0] / K - C[0], -23, 23), my: clamp(p[1] / K - C[1], -8, 16) }) }],
  buttons: [{ name: "run", label: "Run the cut", from: 8, lasts: 2.4 }],
  thumb: 0, strip: [1, 2, 4, 6],
  draw(g, s, { look, view, since, tall }) {
    const m = [s.mx, s.my], run = since?.run ?? Infinity, ran = run < Infinity, before = ran && run < 0.9;
    const cell = (h) => (g2, j) => { if (j < 0) moon(g2, look); else umbrella(g2, look, [C[0] + h[0], C[1] + h[1]]); };
    // the thread of the eye: one red dot a frame, late by five frames when the shape has moved
    const look1 = (j, h) => { const k = j >= LATE ? smooth(clamp((Math.hypot(...h) - R * 0.55) / (R * 0.14))) : 0; return [C[0] + h[0] * k, C[1] + h[1] * k]; };
    const reel = (at, k, from, to, h, gaze, late) => { const y0 = view[1], y1 = view[3]; g.with({ at, scale: k }, () => {
      const a = Math.max(from, Math.floor((y0 - at[1]) / k / F + 0.5) - 0.5), b = Math.min(to, Math.ceil((y1 - at[1]) / k / F + 0.5) - 0.5); if (b <= a) return;
      g.with({ at: [-STRIP.mid, 0] }, () => { g.rect(-68, a * F, 144, (b - a) * F, { fill: look.shadow, alpha: 0.45 }); g.with({ at: [0, -F / 2] }, () => strip(g, look, { from: a + 0.5, to: b + 0.5, picture: cell(h), sound: true, numbers: false })); });
      // the join: two ends butted together under clear tape
      if (a < -0.5 && b > -0.5) g.rect(-75, -F / 2 - 5, 140, 10, { fill: look.plaster, alpha: 0.28 }).line([[-75, -F / 2], [65, -F / 2]], { stroke: look.edge, width: 2.6 });
      if (gaze > 0) { const js = range(Math.ceil(b) - Math.floor(a), (i) => i + Math.floor(a) + 1).filter((j) => j > a - 0.5 && j < b + 0.5), P = js.map((j) => { const q = look1(j, h); return [q[0], q[1] + j * F]; }), n = P.length * clamp(gaze); const cut = P.slice(0, Math.max(1, Math.ceil(n))); if (cut.length > 1) g.line(cut, { stroke: look.edge, thick: 3.4 }).line(cut, { stroke: look.coat, thick: 1.8 }); cut.forEach((p, i) => g.circle(p, 4.4 * clamp(n - i), { fill: look.coat, stroke: look.edge, width: 1.3 })); }
      if (late > 0 && lost(h)) { const x = 74, A = -F / 2 + 3, B = (LATE - 0.5) * F - 3; g.line([[x, A], [x + 6, A], [x + 6, lerp(A, B, late)], [x, lerp(A, B, late)]], { stroke: look.coat, width: 2.2 }).label(tall ? "5\nframes" : "5 frames", [x + 6 + 9 * g.px, (A + B) / 2], { size: 16, anchor: "start", alpha: phase(late, 0.6, 1) }); }
    }); };
    const q = clamp(s.play), k2 = lerp(K, tall ? 1.82 : 1.72, q), slide = (1 - s.film) * (1 - q) * 3000, at2 = tall ? [lerp(1520 * s.two, -20, q) + slide, 470 * q] : [lerp(1750 * s.two, 830, q) + slide, -270 * q];
    // the second strip slides out from under the first, and its umbrella drifts off the mark as it goes
    if (s.two > 0) reel(at2, k2, tall ? lerp(-4.5, -1.5, q) : lerp(-4.5, -3.5, q), tall ? lerp(7.5, 5.5, q) : 8.5, [lerp(s.bx * smooth(s.two), m[0], q), lerp(s.by * smooth(s.two), m[1], q)], 1, phase(s.two, 0.7, 1));
    if (s.film > 0) reel([0, (1 - s.film) * 4300], K, -4.5, 7.5, [0, 0], s.gaze, 0);
    // the picture we are looking at: one frame of film, held up close
    g.with({ scale: K }, () => {
      if (s.film < 0.999) { g.with({ at: [1.6, 2] }, () => g.rect(-75, -F / 2, 140, F, { fill: look.shadow, alpha: 0.4 })); g.rect(-74.6, -F / 2 + 1, 139, F - 2, { fill: mix(look.ground, look.shadow, 0.45) }).with({ at: [-STRIP.mid, 0] }, () => frame(g, look, 1 - s.film)); }
      const rim = round(-42, -30.5, 84, 61, 3);
      if (s.film < 0.999) g.with({ clip: rim }, () => g.with({ clip: box }, () => shots(g, look, before ? 0 : s.wipe, m)));
      if (s.film < 0.999) g.poly(rim, { stroke: look.edge, width: 1.6 });
      // the light goes down on everything but the circle
      if (s.ring > 0) g.poly([[[-200, -120], [200, -120], [200, 120], [-200, 120]], range(72, (i) => polar(R, (i / 72) * TAU, C))], { fill: look.ground, rule: "evenodd", alpha: 0.8 * s.ring });
      if (s.ring > 0) g.arc(C, R + 0.2, -Math.PI / 2, -Math.PI / 2 + TAU * smooth(s.ring), { stroke: look.edge, thick: 1.5 }).arc(C, R + 0.2, -Math.PI / 2, -Math.PI / 2 + TAU * smooth(s.ring), { stroke: look.coat, thick: 0.9 });
      if (s.guide > 0) { const y = lerp(-31, 4.5 * F, s.guide), y0 = -4.5 * F; for (const x of [-R, R]) g.line([[x, y0], [x, y0 + (y - y0) * s.guide]], { stroke: look.edge, thick: 1.5 }).line([[x, y0], [x, y0 + (y - y0) * s.guide]], { stroke: look.coat, thick: 0.85 }); }
      if (q > 0) { // the moon's old place, and the eye that is still there
        const go = lost(m) ? (ran ? smooth(clamp((run - 0.9 - 0.21) / 0.05)) : 0) : 0, e = [C[0] + m[0] * go, C[1] + m[1] * go];
        if (!before) g.circle(C, R, { stroke: look.light, width: 2, dash: [5, 6], alpha: q });
        g.with({ alpha: q }, () => eye(g, look, [e[0], e[1] - (1 - q) * 50], 1.5));
      }
    });
  },
  notes: {
    answer: "It gives your eye something to hold on to. The next shot puts a shape in the same place, at the same size, as a shape in the last one. Your eye is already looking there when the picture changes, so it has nothing to search for, and your mind links the two pictures.",
    meet: [["2001: A Space Odyssey", "In 1968 Stanley Kubrick cut from a bone spinning in the air to a spacecraft in orbit. Millions of years pass between two frames."], ["A Canterbury Tale", "In this 1944 film a falcon flies up in the Middle Ages, and the next shot shows a warplane in the same sky."], ["North by Northwest", "Cary Grant pulls Eva Marie Saint up from a cliff. One cut later he is pulling her up to his bunk on a train."], ["Phone videos", "Someone jumps in one outfit and lands in another. The two clips are cut in midair, with the body in the same place in both."]],
    number: ["1/5 s", "About how long your eye takes to set off toward something new. At 24 frames a second, nearly five frames have gone by."],
    wrong: ["The two things have to be alike.", "Only the picture has to agree: the place, the size or the movement of a shape. A bone and a spacecraft have little else in common, and that is why the cut says so much."],
    about: { name: "Match cut", wiki: "https://en.wikipedia.org/wiki/Match_cut" }, see: ["cinema/j-cut-and-l-cut", "perception/apparent-motion"],
  },
};
