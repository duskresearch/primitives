// Two curtains fall in front of the sensor. Page units are millimeters, times are thousandths of a second.
// The numbers are those of the Nikon FM2 of 1982: a curtain crosses the 24 mm of the gate in 3.6 ms, at a steady speed. T is the shutter time, c the clock.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { curtainAt, photo, print, sensor, shot, shutter, tones } from "./parts.mjs";

const FALL = 3.6;
const edgeY = (t) => 12 - (24 * t) / FALL; // where a curtain's edge stands, t after it started
const LIM = { first: [curtainAt(12), curtainAt(-12)], second: [curtainAt(12, "second"), curtainAt(-12, "second")] };
const run = (t, which) => (t <= 0 ? LIM[which][0] * smooth(clamp(1 + t / 0.7)) : t >= FALL ? lerp(LIM[which][1], 1, smooth(clamp((t - FALL) / 0.7))) : curtainAt(edgeY(t), which));
const T125 = 8, END = T125 + FALL + 0.9, SHEET = [150, 0]; // SHEET: where the flash picture lies
const GRIPX = 9;
/** Where both curtains are, q seconds after the button: the fall is finished, wound back, and run again slowed down 400 times, until both lie at the bottom. yr and ys are the heights of the red and the silver lip. */
function clock(s, q = Infinity) {
  const end = s.T + FALL + 0.7; let c = s.c, back = 0;
  if (q < 0.96) { c = lerp(s.c, end, phase(q, 0, 0.42)); back = phase(q, 0.48, 0.96); } else if (q < Infinity) c = Math.min(end, -0.7 + Math.max(0, q - 1) * 2.5);
  return { c, a: run(c, "first") * (1 - back), b: run(c - s.T, "second") * (1 - back), yr: lerp(clamp(edgeY(c - s.T), -12, 13.4), 13.4, back), ys: lerp(clamp(edgeY(c), -13.4, 12), 12, back) };
}
const speed = (T) => { const n = 1000 / T, k = n > 950 ? 100 : 10; return `1/${Math.round(n / k) * k}`; }, slit = (T) => ((24 * T) / FALL).toFixed(1), whole = (s) => s.T > 3.5 && s.c > 3.5;
const tell = (s) => `${speed(s.T)} of a second: ${whole(s) ? "the whole sensor lies open at once" : `the slit is ${slit(s.T)} millimeters tall`}`;

export default {
  ask: "How can a camera catch 1/1000 of a second when its curtains take longer than that to fall?",
  opening: { yaw: 0, pitch: 0, T: T125, c: -0.7, tape: 0, same: 0, flash: 0, tag: 0 },
  frame: [-60, -33, 120, 66], tall: [-32, -33, 64, 66],
  title: { set: { yaw: -27, pitch: 9, T: 1, c: 3.02 }, frame: [-54, -30, 108, 60], tall: [-24, -34, 48, 62], at: "bl", room: [0.27, 0.1, 1.06, 0.76] },
  beats: [
    { say: "Two curtains hang right in front of the sensor, each made of four thin metal blades. The silver one covers the sensor and keeps it in the dark.", set: { yaw: 16, pitch: 12, c: -0.7 }, frame: [-62, -34, 124, 68], tall: [-30, -33, 60, 66], at: "bl" },
    { say: "Press the button, and the silver curtain folds away downward. That takes 3.6 thousandths of a second. Then the whole sensor lies open.", set: { yaw: 16, pitch: 12, c: 5.6 }, at: "bl" },
    { say: "The red curtain follows 1/125 of a second later, at the same speed. The top of the sensor was the first to get light, and it is the first to lose it.", set: { yaw: -14, pitch: 6, c: T125 + 2.1 }, frame: [-25, -32, 84, 64], tall: [-24, -30, 48, 58], at: "r" },
    { say: "Now let a strip of paper record the sensor as time runs: silver, then light, then red. The top row and the bottom row are lit at different moments, for equally long.", set: { tape: 1, same: 1, c: END }, frame: [-134, -31, 186, 62], tall: [-95, -34, 93, 68], at: "tl" },
    { say: "For 1/1000 of a second the red curtain cannot wait until the silver one is down. It starts when silver is over a quarter of the way, and only a slit stays open between them.", set: { yaw: 24, pitch: 10, T: 1, c: 1.75 }, frame: [-58, -33, 84, 66], tall: [-20, -26, 40, 52], at: "l" },
    { say: "The sensor is never open all at once.", size: "l", set: { T: 1, c: 3.5, tape: 1, same: 1 }, frame: [-63, -31, 122, 62], tall: [-47, -33, 57, 66], at: "tl" },
    { say: "A flash can be over in 1/10,000 of a second. Fired now, it lights only the rows behind the slit. She gets a bright head and shoulders, and the rest stays dark.", set: { T: 1, c: 3.2, flash: 1 }, frame: [SHEET[0] - 80, -56, 160, 112], tall: [SHEET[0] - 62, -58, 124, 116], at: "r" },
    { say: "At 1/4000 the red curtain starts even sooner, and the slit is 1.7\u00a0millimeters tall. The curtains fall no faster, but each row gets light only while the slit passes it.", set: { yaw: -20, pitch: 2, T: 0.25, c: 2.86 }, frame: [-18.4, -4.6, 32.6, 20.4], room: [0, 0, 1, 1], tall: [-3, -18.4, 16, 34.6], tallRoom: [0, 0, 1, 1], on: "silver", at: "bl" },
  ],
  play: { say: "This flash needs the whole sensor open at once. Drag both curtains until it is, and read the time. Then let them fall, slowed down 400 times.", at: "bl", set: { yaw: -12, pitch: 8, T: 1, c: 2.7, tape: 0, tag: 1 }, frame: [-60, -39, 120, 74], tall: [-33, -40, 66, 74] },
  handles: [
    { key: "T", from: 9, min: 0.25, max: 3.6, label: "Shutter time, in thousandths of a second", value: tell, at: (s, env) => view(s).p([GRIPX, -3.6, clock(s, env?.since?.fall).yr]), drag: (p, s) => s.c - ((12 - gateY(p, s)) * FALL) / 24 },
    { key: "c", from: 9, min: 0.25, max: 3.6, label: "How far the silver curtain has fallen", value: tell, at: (s, env) => view(s).p([-GRIPX, -1.6, clock(s, env?.since?.fall).ys]), drag: (p, s) => ((12 - gateY(p, s, -GRIPX, -1.6)) * FALL) / 24 },
  ],
  buttons: [{ name: "fall", label: "Let them fall", from: 9, lasts: 4.6, says: (s) => `Silver falls and red follows. ${s.T > 3.5 ? "For one moment the whole sensor lies open between them" : `A slit ${slit(s.T)} millimeters tall runs down the sensor between them`}. Both lie at the bottom now, and the sensor is dark again` }],
  thumb: 0, strip: [0, 4, 6, 7],
  draw(g, s, env) {
    const { look } = env, S = shot(look), { c, a, b } = clock(s, env.since?.fall);
    const top = clamp(edgeY(c - s.T), -12, 12), low = clamp(edgeY(c), -12, 12), near = env.view[0] < 62;
    if (near && env.view[2] > -150) {
      const w = view(s, g); w.shadow([0, 9, -31], 60, 10, 0.55);
      sensor(w, look, { at: [0, 3.2, 0], standing: true, layer: -5, sheen: 0, picture: (h) => { h.rect(-18, -12, 36, 24, { fill: look.edge, alpha: 0.45 }); if (top - low > 0.02) { h.with({ clip: [[-18, -top], [18, -top], [18, -low], [-18, -low]] }, () => photo(h, look, S, [-18, -12, 36, 24], { flip: true, tone: tones(look, { stops: 0.35 }) })); } } });
      shutter(w, look, { standing: true, first: a, second: b, layer: 0 });
      if (top - low > 0.02) w.paint([0, -3, 0], () => { const at = (x, y) => w.p([x, -1.2, y]), thin = 1 - clamp((top - low) / 14); // light on the lips of the slit
        g.with({ blend: "screen" }, () => { g.line([[at(-18, low), at(18, low)]], { stroke: look.paper, width: 1.4, alpha: 0.7 * thin }); }); }, { layer: 9 });
      w.done();
    }
    if (s.tape > 0) paperTape(g, look, s, env.tall);
    if (s.flash > 0.001) flashed(g, look, s, [SHEET[0] + 190 * (1 - s.flash) ** 2, SHEET[1]]); // the print comes in from the right
    if (s.tag > 0) { g.label(`${speed(s.T)} of a second, ${whole(s) ? "whole sensor open" : `slit ${slit(s.T)} mm`}`, [0, -34], { size: 17, color: look.ink, bold: true, alpha: s.tag }); }
  },
  notes: {
    answer: "The curtains always take the same time to cross the sensor. For a very short exposure the second starts before the first has finished, so a narrow slit travels down the picture. It takes almost 4/1000 of a second to get from the top row to the bottom one, but each row is lit for only 1/1000. Such a pair of curtains is called a focal-plane shutter.",
    meet: [
      ["Flash photos", "The fastest speed at which the whole sensor is open at once is often marked in color or with a small lightning bolt on the dial."],
      ["The Nikon FM2", "In 1982 its curtains, etched titanium foil in a honeycomb pattern, crossed the picture in less than 4 thousandths of a second. That made 1/4000 possible."],
      ["Leaning wheels", "Photographs of early racing cars show wheels that lean like eggs. The slit crossed the picture slowly, and the car moved on meanwhile."],
      ["Older cameras", "Many 35 mm cameras used cloth curtains that ran sideways. They had 36 millimeters to cross instead of 24."],
    ],
    number: ["1.7 mm", "The height of the slit at 1/4000 of a second, when the curtains take 3.6 thousandths of a second to fall 24 millimeters."],
    wrong: ["At a faster shutter speed the curtains move faster.", "They always fall at the same speed. Only the gap between them changes."],
    about: { name: "Focal-plane shutter", wiki: "https://en.wikipedia.org/wiki/Focal-plane_shutter" }, see: ["photography/shutter", "photography/rolling-shutter", "photography/motion-blur"],
  },
};
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw * (1 - phase(s.tape, 0, 0.5)), pitch: s.pitch * (1 - phase(s.tape, 0, 0.5)) }); // it faces front before the tape comes out
/** The height in the gate under a point on the page. */
const gateY = (p, s, x = GRIPX, z = -3.6) => { const w = view(s), a = w.p([x, z, 0]), b = w.p([x, z, 1]); return (p[1] - a[1]) / (b[1] - a[1]); };

/** A strip of photographic paper pulled out of the gate to the left. Each upright line of it is one moment: what stood in the gate then. */
function paperTape(g, look, s, tall) { // K: millimeters of paper to a thousandth of a second. A phone gets a shorter strip, so that it can be drawn larger
  const T0 = tall ? -2.2 : -1.5, K = tall ? 5 : 8, small = tall ? 2.15 : 1.55, long = (s.c - T0) * K, out = -18.6 - long * phase(s.tape, 0.5, 1), X = (t) => out + (t - T0) * K, right = -18.6, ink = look.edge, rim = tall ? 3.7 : 2.7, x0 = X(T0), cut = [[x0, -12 - rim], [right, -12 - rim], [right, 12 + rim], [x0, 12 + rim]]; if (right - x0 < 0.05) return;
  g.poly(cut.map(([x, y]) => [x + 0.7, y + 1.3]), { fill: look.shadow, alpha: 0.6 });
  g.with({ clip: cut }, () => {
    g.poly(cut, { fill: look.paper }); const y = (v) => -edgeY(v), far = X(s.c) + 2;
    g.rect(x0, -12, far - x0, 24, { fill: g.linear([X(0), 0], [X(FALL + s.T), 0], [[0, mix(look.light, look.paper, 0.1)], [1, look.light]]) });
    const silver = [[x0, -12], [X(0), -12], [X(FALL), 12], [x0, 12]], red = [[X(s.T), -12], [far + 60, -12], [far + 60, 12], [X(s.T + FALL), 12]];
    g.poly(silver, { fill: g.linear([0, -12], [0, 12], [[0, shade(look.silver, 0.1)], [1, shade(look.silver, -0.16)]]), stroke: ink, width: 1.2 }); g.poly(red, { fill: g.linear([0, -12], [0, 12], [[0, shade(look.leather, 0.08)], [1, shade(look.leather, -0.2)]]), stroke: ink, width: 1.2 });
    // each fall leaves the trace of its blades' lips
    g.line([0.75, 1.3].map((o) => [[X(0) - o, -12], [X(FALL) - o, 12]]), { stroke: shade(look.silver, 0.5), width: 1, alpha: 0.7 }); g.line([0.75, 1.3].map((o) => [[X(s.T) + o, -12], [X(s.T + FALL) + o, 12]]), { stroke: shade(look.leather, 0.35), width: 1, alpha: 0.7 });
    g.line([[[x0, -12], [far, -12]], [[x0, 12], [far, 12]]], { stroke: ink, width: 1 });
    for (let t = Math.ceil(T0); t <= s.c; t++) { g.line([[[X(t), 12], [X(t), 13]]], { stroke: ink, width: 1.1 }); g.type(String(t).replace("-", "−"), [X(t) + 0.35, tall ? 14.1 : 13.62], small, { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: ink, anchor: "left" }); }
    g.type("thousandths of a second", [tall ? x0 + 1 : X(0), tall ? -13.8 : -13.3], small, { font: "Libre Franklin, Arial, sans-serif", weight: 500, fill: ink, anchor: "left" });
  });
  g.line([[cut[0], cut[1]], [cut[0], cut[3]], [cut[3], cut[2]]], { stroke: ink, width: 1.3 });
  const sh = Math.max(x0, right - 7); g.poly([[sh, -12 - rim], [right, -12 - rim], [right, 12 + rim], [sh, 12 + rim]], { fill: g.linear([right - 7, 0], [right, 0], [[0, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.5)]]) }); // where it leaves the gate
  // the same length on the top row and on the bottom row
  const k = phase(s.same, 0.7, 1); if (k > 0) for (const [yy, t0] of s.T > 3 ? [[-9.4, 0], [9.4, FALL]] : tall ? [[-5.6, 0], [4.4, 0]] : [[-9.4, 0], [2.6, 0]]) { const lean = (FALL * (yy + 12)) / 24 - t0, a = X(t0 + lean), e = a + s.T * K; if (e > right + 0.5) continue; g.arrow([lerp((a + e) / 2, a, k), yy], [lerp((a + e) / 2, e, k), yy], { stroke: ink, width: 1.8, head: 9, both: true, alpha: k }); if (s.T > 3) g.label("1/125 of a second", [(a + e) / 2, yy + (yy < 0 ? 3.6 : -2)], { size: 14, color: ink, bold: true, alpha: k, halo: false }); else g.label("1/1000 s", [a - 1.2, yy + 0.5], { size: 14, color: ink, bold: true, anchor: "end", alpha: k, halo: false }); }
}

/** The picture a flash makes when only the slit is open. She stands four and a half meters away, close enough for the flash to reach her, and the evening behind is far too dim for 1/1000. */
function flashed(g, look, s, where) {
  const at = { at: [-5.55, 2.3, 0], rise: 0, person: 4.5 }, all = shot(look, at), none = shot(look, { ...at, person: null }), id = (l) => JSON.stringify([l.p[0], l.p[1], l.c, l.p.length]), seen = new Set(none.layers.map(id));
  const near = { ...all, layers: all.layers.filter((l) => !seen.has(id(l))) }, place = { ...all, layers: all.layers.filter((l) => l.p.length !== 243) }, box = [-75, -50, 150, 100], mm = box[2] / 36, up = edgeY(s.c - s.T), low = edgeY(s.c);
  g.with({ at: where, rot: -0.02 }, () => print(g, look, { w: 150, h: 100, border: 5, draw: () => {
    photo(g, look, place, box, { tone: tones(look, { stops: -4.2 }) });
    // the picture is upside down on the sensor, so a row y above the middle of the gate is a row y below the middle of the print
    const y0 = low * mm, y1 = up * mm; g.with({ clip: [[-75, y0], [75, y0], [75, y1], [-75, y1]] }, () => photo(g, look, near, box, { tone: tones(look, { stops: 1.1 }) }));
  } }));
}
