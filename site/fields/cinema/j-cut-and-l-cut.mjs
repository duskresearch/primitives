import { clamp, hash, lerp, phase, polar, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { shot } from "./parts.mjs";

// Time runs to the right, 100 units to a second and one picture for each. The strips lie on the table, the screen stands behind them.
// The train's picture lasts from -1.5 s to 1.5 s. Its sound starts j seconds before that and ends l seconds after.
const S = 100, CUT = 150, H = 108, FOOT = 172, N = 7;
const chug = (u) => (1 / (1 + (u / 1.9) ** 2)) * (0.5 + 0.5 * Math.abs(Math.sin(u * Math.PI * 2.5)) ** 0.7) * (0.72 + 0.28 * Math.sin(u * 61) * Math.sin(u * 23 + 1));
const drops = (u) => 0.13 + 0.1 * Math.abs(Math.sin(u * 47) * Math.sin(u * 31 + 2)) + 0.05 * Math.sin(u * 83);
/** Shot 0: she waits. 1: the train goes by. 2: the platform, empty. */
function scene(g, look, n, u, frame) {
  if (n === 1) return shot(g, look, { frame, steps: 0, cam: { in: 455, up: 6 }, show: ["sky", "moon", "town", "train", "rain"], train: 1180 + 30 - (u + 1.5) * 395, cars: 5 });
  return shot(g, look, { frame, steps: 6, stand: 1, cam: { in: 78, side: n ? 0 : 6, up: 1 }, show: n ? ["sky", "moon", "town", "post", "rain"] : ["sky", "moon", "town", "post", "she", "rain"] });
}
const TALL = (s) => ({ zb: lerp(112, 200, s.big), K: lerp(5.3, 8.5, s.big), hr: lerp(80, 128, s.big) }); // on a phone the screen stands on taller legs under a bigger horn
const which = (u) => (u < -1.5 ? 0 : u < 1.5 ? 1 : 2);
const rounded = (x, y, w, h, r = 2) => [[x + w - r, y + r, -1], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1], [x + r, y + r, 2]].flatMap(([a, b, q]) => range(5, (i) => polar(r, ((q + i / 4) * Math.PI) / 2, [a, b])));

/** A piece of film: pictures from a to b, and joined below them the sound from c to d. */
function piece(g, look, n, [a, b, c, d], color, see) {
  const lo = see[0] - 40, hi = see[1] + 40, A = Math.max(a, lo), B = Math.min(b, hi), P = Math.max(c, lo), Q = Math.min(d, hi), holes = [];
  for (let x = Math.ceil(Math.min(A, P) / 20) * 20; x < Math.max(B, Q); x += 20) { if (x - 9 > A && x + 9 < B) for (const y of [12, 97]) holes.push(rounded(x - 5.6, y - 4.2, 11.2, 8.4)); if (x - 9 > P && x + 9 < Q) holes.push(rounded(x - 5.6, 157.5, 11.2, 8.4)); }
  const body = [[A, 0], [B, 0], [B, H], [Q, H], [Q, FOOT], [P, FOOT], [P, H], [A, H]];
  g.poly([body, ...holes], { fill: color, rule: "evenodd" }).poly(holes, { stroke: look.edge, width: 0.8, alpha: 0.7 }).poly(body, { stroke: look.edge, width: 1.5 }).line([[A + 2, 1.8], [B - 2, 1.8]], { stroke: shade(color, 0.5), width: 1, alpha: 0.7 });
  if (B - A > 1) g.with({ clip: [[A, 0], [B, 0], [B, H], [A, H]] }, () => { for (let i = Math.floor(A / S); i <= Math.ceil(B / S); i++) { const x = i * S; if (x + 42 < A || x - 42 > B) continue; g.with({ at: [x, 54.5] }, () => { const f = rounded(-42, -30.5, 84, 61, 3); g.with({ clip: f }, () => scene(g, look, n, i, i + 30)); g.poly(f, { stroke: look.edge, width: 1.1 }); }); } });
  if (Q - P > 2) { // the sound, as light sees it: a clear shape on a dark band
    g.rect(P + 1, 112, Q - P - 2, 40, { fill: mix(look.film, look.edge, 0.78) }); const loud = n === 1 ? chug : drops, m = Math.max(2, Math.round((Q - P) / 1.6)), xs = range(m + 1, (i) => P + 1 + ((Q - P - 2) * i) / m), h = (x) => 0.7 + 18 * clamp(loud(x / S));
    g.poly([...xs.map((x) => [x, 132 - h(x)]), ...xs.reverse().map((x) => [x, 132 + h(x)])], { fill: n === 1 ? look.light : mix(look.iron, look.plaster, 0.45) });
  }
}
const pitchOf = (s, tall) => (tall ? clamp(s.pitch, 24, 46) : s.pitch);
const onTable = (x, y, s, tall) => [x, y * Math.sin(rad(pitchOf(s, tall)))];

export default {
  ask: "Why do you often hear the next scene before you see it?",
  live: true, still: 0.35,
  opening: { pitch: 38, yaw: 0, T: -2.2, j: 0, l: 0, lift: 0, J: 0, L: 0, away: 0, big: 0, gone: 0 },
  frame: [-480, -345, 950, 455], tall: [-245, -560, 490, 690],
  title: { set: { yaw: -24, pitch: 34, T: -2.2, j: 2, l: 2, lift: 0.5 }, frame: [-370, -345, 790, 500], tall: [-255, -560, 510, 720] },
  beats: [
    { say: "The pictures lie on one strip and the sound on another. Each picture here stands for one second. She waits, and the horn plays the rain.", set: {}, frame: [-480, -345, 950, 455], tall: [-245, -560, 490, 690] },
    { say: "Cut both strips at the same spot, and the train comes all at once. Picture and noise change together.", set: { T: -1 } },
    { say: "Now cut the sound two seconds early. The noise of the train slides back under the pictures of her.", at: "tl", set: { T: -2.2, j: 2, pitch: 90, away: 1, lift: 1 }, frame: [-420, -44, 560, 262], tall: [-365, -520, 380, 650] },
    { say: "She stands alone in the rain, and you already hear the train.", size: "l", set: { T: -2.2, j: 2, pitch: 12, gone: 1 }, room: [0, 0, 1, 0.755], frame: [-175, -372, 560, 322], tall: [-240, -690, 480, 770] },
    { say: "Look at the piece with the train on it. The picture stands up and the sound hooks back to the left, like a J. This is a J-cut.", at: "tl", set: { T: -2.2, j: 2, pitch: 90, away: 1, lift: 1, J: 1 }, frame: [-400, -46, 440, 258], tall: [-365, -520, 380, 650] },
    { say: "At the other end, let the noise run on. The platform is empty, but you still hear the train. This piece is an L, so it is an L-cut.", at: "tr", set: { T: 2.2, l: 2, pitch: 90, away: 1, lift: 1, L: 1 }, frame: [-40, -46, 440, 258], tall: [-15, -520, 380, 650] },
    { say: "Each time the picture changes, the sound runs straight on. Your ear is still holding one scene while your eye moves to the next, and you hardly notice the cut.", set: { T: 2.2, j: 2, l: 2, lift: 0.3 }, frame: [-480, -345, 950, 455], tall: [-245, -560, 490, 690] },
  ],
  play: { say: "Pull either end of the train's noise, then run the film. Try to make the train arrive in silence.", set: { T: -2.4, j: 1, l: 1.5, lift: 0, big: 1 }, frame: [-480, -345, 960, 460], tall: [-375, -900, 750, 1060] },
  handles: [
    { key: "j", min: -1, max: 2, label: "Start of the train's noise", value: (s) => `${Math.abs(s.j).toFixed(1)} seconds ${s.j < 0 ? "after" : "before"} its picture`, at: (s, e) => onTable(-CUT - s.j * S, 140, s, e?.tall), drag: (p) => clamp((-CUT - p[0]) / S, -1, 2), keeps: true, from: 8 },
    { key: "l", min: -1, max: 2, label: "End of the train's noise", value: (s) => `${Math.abs(s.l).toFixed(1)} seconds ${s.l < 0 ? "before" : "after"} the end of its picture`, at: (s, e) => onTable(CUT + s.l * S, 140, s, e?.tall), drag: (p) => clamp((p[0] - CUT) / S, -1, 2), keeps: true, from: 8 },
  ],
  buttons: [{ name: "run", label: "Run the film", from: 8, lasts: 8.4 }],
  thumb: 0, strip: [2, 3, 5, 6],
  draw(g, s, { look, t, tall, since, view }) {
    const run = since?.run ?? Infinity, T = run < Infinity ? lerp(-4.2, 4.2, clamp(run / 8.4)) : s.T, p = pitchOf(s, tall), away = tall ? 0 : s.away, gone = tall ? 0 : smooth(clamp((s.gone - 0.5) / 0.5)), // up close to the screen, the table slides off toward the reader
      a = -CUT - s.j * S, b = CUT + s.l * S;
    const w = space(g, { yaw: s.yaw, pitch: p, at: [0, 0] }), K = tall ? TALL(s).K : 6, sw = 42 * K, sh = 30.5 * K, y = 46 + away * 900, zb = tall ? TALL(s).zb : 26, zc = zb + sh + 12;
    const wide = s.yaw ? [-1050, 760] : [view[0], view[2]], flat = (z, layer, f, dx = 0, dy = 0) => w.decal([dx, dy - gone * 1100, z], [1, 0, 0], [0, -1, 0], f, { layer });
    // the table's edge of light, then the strips
    const gap = 2.2, still = shade(look.film, -0.12), noisy = look.film;
    flat(0, 0, (q) => {
      q.rect(-2000, -6, 4000, FOOT + 12, { fill: look.shadow, alpha: 0.55 });
      piece(q, look, 0, [-2000, -CUT - gap, -2000, a - gap], still, wide); piece(q, look, 2, [CUT + gap, 2000, b + gap, 2000], still, wide);
      if (s.lift > 0) q.with({ at: [10 * s.lift, 16 * s.lift] }, () => q.poly([[-CUT, 0], [CUT, 0], [CUT, H], [b, H], [b, FOOT], [a, FOOT], [a, H], [-CUT, H]], { fill: look.shadow, alpha: 0.5 * clamp(s.lift * 2) }));
      const dark = Math.max(s.J, s.L); if (dark > 0) q.rect(-2000, -8, 4000, FOOT + 16, { fill: look.ground, alpha: 0.72 * dark });
    });
    flat(26 * s.lift, 1, (q) => {
      piece(q, look, 1, [-CUT + gap, CUT - gap, a + gap, b - gap], noisy, wide);
      // clear tape over the joins
      for (const [x, y0, y1] of [[-CUT, 0, H], [CUT, 0, H], [a, H, FOOT], [b, H, FOOT]]) q.rect(x - 7, y0 + 1, 14, y1 - y0 - 2, { fill: look.plaster, alpha: 0.3 * (1 - clamp(s.lift * 3)) });
      for (const [on, d, end] of [[s.J, -1, a], [s.L, 1, b]]) if (on > 0) { // the letter: one picture for the stem, the sound that sticks out for the foot
        const x0 = d * (CUT - gap), x1 = d * (CUT - 98), e = end - d * gap, letter = [[x0, 0], [x1, 0], [x1, FOOT], [e, FOOT], [e, H], [x0, H]]; q.poly([[[-700, -8], [700, -8], [700, FOOT + 8], [-700, FOOT + 8]], letter], { fill: look.ground, rule: "evenodd", alpha: 0.72 * on });
        q.poly(letter, { stroke: look.edge, width: 7, alpha: clamp(on * 4), join: "round" }).poly(letter, { stroke: look.light, width: 3.4, alpha: clamp(on * 4), join: "round" });
      }
    });
    // the red line reads both strips. What it touches is on the screen and in the horn.
    const X = T * S; flat(27, 2, (q) => { q.line([[X, -12], [X, FOOT + 12]], { stroke: look.edge, thick: 5.4 }).line([[X, -12], [X, FOOT + 12]], { stroke: look.coat, thick: 3.2 }); for (const e of [-14, FOOT + 14]) q.circle([X, e], 7, { fill: look.brass, stroke: look.edge, width: 1.2 }).circle([X - 1.6, e - 1.8], 2.2, { fill: shade(look.brass, 0.5) }); });
    // which sound, and how loud. Near a cut one gives way to the other over a tenth of a second.
    const inTrain = clamp((T * S - a) / 8 + 0.5) * clamp((b - T * S) / 8 + 0.5), pulse = 1 / (1 + (T / 2.4) ** 2), hx = tall ? 0 : 330, hr = tall ? TALL(s).hr : 74, hc = tall ? zb + 24 + 2 * sh + hr + 16 : 170;
    if (away < 0.98 && p < 88) {
      w.decal([0, y, zc], [1, 0, 0], [0, 0, -1], (q) => {
        q.with({ at: [8, 8] }, () => q.rect(-sw - 12, -sh - 12, 2 * sw + 24, 2 * sh + 24, { fill: look.shadow, alpha: 0.45 }));
        q.rect(-sw - 12, -sh - 12, 2 * sw + 24, 2 * sh + 24, { r: 5, fill: shade(look.iron, -0.62), stroke: look.edge, width: 1.4 }).rect(-sw - 5, -sh - 5, 2 * sw + 10, 2 * sh + 10, { stroke: look.brass, thick: 2.4 });
        q.with({ clip: [[-sw, -sh], [sw, -sh], [sw, sh], [-sw, sh]] }, () => q.with({ scale: K }, () => {
          const fr = Math.floor(t * 12), hard = run < Infinity, n = which(T), near = T < 0 ? -1.5 : 1.5, u = hard ? (T > near ? 1 : 0) : smooth(clamp((T - near) / 0.3 + 0.5)), first = near < 0 ? 0 : 1; // while the reader scrolls, the film pulls down through the cut
          if (u > 0 && u < 1) { q.with({ at: [0, -61 * u] }, () => scene(q, look, first, T, fr)); q.with({ at: [0, 61 * (1 - u)] }, () => { q.with({ clip: [[-43, -30.5], [43, -30.5], [43, 31], [-43, 31]] }, () => scene(q, look, first + 1, T, fr)); q.rect(-43, -31.4, 86, 1.8, { fill: look.edge }); }); } else scene(q, look, n, T, fr);
        })).rect(-sw, -sh, 2 * sw, 2 * sh, { stroke: look.edge, width: 1.4 });
      }, { layer: -2 });
      for (const x of [-sw * 0.7, sw * 0.7]) w.box({ at: [x, y, 0], size: [14, 30, zb + 1], color: look.brass, layer: -2.1 });
      // light climbs from the picture under the red line to the screen
      const c = (x, yy, z) => w.p([x, yy, z]); w.paint([0, 20, 0], () => g.poly([c(X - 42, 0, 26), c(X + 42, 0, 26), c(sw, y, zb + 1), c(-sw, y, zb + 1)], { fill: look.light, alpha: 0.13 * clamp(1 - away * 3) * clamp(1 - gone * 2) }), { layer: -1.9 });
      // the horn, with its driver behind and a post under it
      const hy = y - 30; if (!tall) w.cylinder({ at: [hx + 70, hy + 62, 0], r: 26, h: 10, color: look.iron, layer: -1.8 }).cylinder({ at: [hx + 70, hy + 62, 10], r: 6, h: hc - 22, color: look.iron, layer: -1.79 }); else w.cylinder({ at: [hr * 0.93, hy + hr * 0.83, zb + 8 + 2 * sh], r: hr * 0.12, h: hr * 1.3, color: look.iron, layer: -1.8 });
      const A = rad(-48), along = (d) => [hx - Math.sin(A) * d, hy + Math.cos(A) * d, hc], face = [Math.cos(A), Math.sin(A), 0]; // its mouth is turned toward the screen
      w.cylinder({ at: along(hr * 1.95), axis: "y", turn: [["z", -48]], r: hr * 0.27, h: hr * 0.42, color: look.iron, layer: -1.7, n: 40 });
      w.lathe({ at: [hx, hy, hc], axis: "y", turn: [["z", -48]], profile: [[hr, 0], [hr * 0.97, hr * 0.05], [hr * 0.72, hr * 0.24], [hr * 0.5, hr * 0.54], [hr * 0.33, hr * 0.95], [hr * 0.2, hr * 1.45], [hr * 0.15, hr * 1.95]], color: look.brass, inside: shade(look.brass, -0.42), open: true, n: 72, creases: [1], layer: -1.6 });
      w.decal(along(hr * 0.3), face, [0, 0, -1], (q) => q.circle([0, 0], hr * 0.64, { fill: q.radial([0, 0], hr * 0.64, [[0, look.edge], [0.45, shade(look.brass, -0.78)], [1, shade(look.brass, -0.42)]], [hr * 0.18, 0]) }), { layer: -1.5 });
      w.decal(along(0), face, [0, 0, -1], (q) => q.circle([0, 0], hr, { stroke: look.edge, thick: 5.4 }).circle([0, 0], hr, { stroke: shade(look.brass, 0.35), thick: 3.4 }), { layer: -1.45 });
      // sound leaves the horn in rings: thin for the rain, thick for the train
      w.decal([hx, hy - 4, hc], [1, 0, 0], [0, 0, -1], (q) => { const step = tall ? hr * 0.52 : 34, n = tall ? 8 : 11, go = (t * 1.6) % 1; for (let i = 0; i < n; i++) { const r = hr + 8 + (i + go) * step, f = clamp(i + go) * clamp((n - i - go) / n) ** 1.3, beat = 0.55 + 0.45 * Math.cos(((i + go) - t * 1.6) * TAU / 2) ** 2; q.circle([0, 0], r, { stroke: look.light, thick: lerp(1.1, (2.5 + 10 * pulse) * beat, inTrain), alpha: f * lerp(0.5, 0.62, inTrain) }); } }, { layer: -1.4 });
    }
    w.done();
  },
  notes: {
    answer: "Editors can cut the sound and the picture at different moments. When the next scene's sound starts first, it carries you over the cut, and you hardly notice the join. That is a J-cut. When the old sound runs on under the new picture, it is an L-cut. The letters are the shapes the film makes.",
    meet: [["Film conversations", "You often watch the listener's face while the other person is still talking. That is an L-cut, and it is one of the most common cuts in film."], ["News reports", "The reporter starts to speak, then you see the street, the crowd and the flooded river. The voice never stopped."], ["Scary scenes", "A sound with no picture makes you look for its source. A door creaks under a quiet shot, and you are afraid before anything has come in."]],
    number: ["48", "Frames of film that go by in two seconds. That is how far the train's noise runs ahead of its picture here."],
    wrong: ["A cut changes everything at once.", "Picture and sound are two strips, and each has its own cut. Moving one a little earlier or later is one of an editor's everyday tools."],
    about: { name: "Split edit", wiki: "https://en.wikipedia.org/wiki/Split_edit" }, see: ["cinema/match-cut", "music/sound-wave"],
  },
};
