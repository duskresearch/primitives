// A board 100 by 100. Along its foot lie all tones from black (left) to white (right). Up its left side is how bright each one comes out.
// Every tone is a ribbon: up to the wire, then left. The folded edge of all the ribbons is the tone curve, so nothing is plotted, only folded.
import { clamp, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, lab, mix, shade, unlab } from "../../engine/color.mjs";
import { colorAt, photo, print, shot } from "./parts.mjs";

const N = 24, BW = 100 / N, SMALL = BW / 3, KX = [0, 0.25, 0.75, 1], W = 132, H = 88, CELL = W / 36, OUT = -7;
/** A springy wire through four points that never swings past them. */
function wire(s) {
  const y = [s.a, s.b, s.c, s.d], d = range(3, (i) => (y[i + 1] - y[i]) / (KX[i + 1] - KX[i])), m = [d[0], 0, 0, d[2]];
  for (const i of [1, 2]) { const h0 = KX[i] - KX[i - 1], h1 = KX[i + 1] - KX[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m[i] = d[i - 1] * d[i] <= 0 ? 0 : (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  const end = (h0, h1, d0, d1) => { const q = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1); return q * d0 <= 0 ? 0 : d0 * d1 <= 0 && Math.abs(q) > 3 * Math.abs(d0) ? 3 * d0 : q; }; m[0] = end(0.25, 0.5, d[0], d[1]); m[3] = end(0.25, 0.5, d[2], d[1]);
  return (x) => { const i = x < KX[1] ? 0 : x < KX[2] ? 1 : 2, h = KX[i + 1] - KX[i], t = clamp((x - KX[i]) / h), u = 1 - t; return s.gain * ((1 + 2 * t) * u * u * y[i] + t * u * u * h * m[i] + t * t * (3 - 2 * t) * y[i + 1] - t * t * u * h * m[i + 1]); };
}
/** The colors of this evening in order of brightness: the color whose lightness is L. */
let scale; const hue = (look, L) => {
  scale ??= range(161, (i) => { const S = [look.edge, mix(look.edge, look.sea, 0.5), mix(look.sea, look.dusk, 0.45), mix(look.dusk, look.leather, 0.15), mix(look.dusk, look.light, 0.55), look.light, look.paper, shade(look.paper, 0.75)], u = (i / 160) * 7, k = Math.min(6, Math.floor(u)), c = mix(S[k], S[k + 1], u - k); return [lab(c)[0], c]; });
  let k = 0; while (k < 160 && scale[k][0] < L) k++; return scale[k][1];
};
/** The photograph as 864 squares: its place, color, tone, and its place in the pile of its tone. */
let cells; const cut = (S) => (cells ??= (() => { const n = Array(N).fill(0); return range(864, (q) => { const i = q % 36, j = Math.floor(q / 36), c = colorAt(S, -17.5 + i, -11.5 + j), L = clamp(lab(c)[0]), b = Math.min(N - 1, Math.floor(L * N)), k = n[b]++; return { x: -W / 2 + (i + 0.5) * CELL, y: -H / 2 + (j + 0.5) * CELL, c, L, b, px: (b + ((k % 3) + 0.5) / 3) * BW, py: -(Math.floor(k / 3) + 0.5) * SMALL, h: hash(q, 5), h2: hash(q, 6) }; }); })());
/** Where the print lies: beside the board, above it on a phone, or off the page. */
const place = (s, env) => { const off = 1 - phase(s.pr, 0, 0.62); return env.tall ? { at: [47, -154 - 150 * off], k: 0.76 } : { at: [-93 - 230 * off, -50], k: 1 }; };
const both = { frame: [-168, -113, 282, 128], tall: [-15, -196, 130, 212] };
/** The old print, cut across and laid over the new one. It slides in from the left until the two pictures line up. */
function before(g, look, S, [x, y, w, h], k) {
  const cut = -36, dx = -(cut - x + 3) * (1 - smooth(k)), e = cut + dx;
  g.with({ clip: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }, () => {
    g.rect(e, y, 3.4, h, { fill: g.linear([e, 0], [e + 3.4, 0], [[0, alpha(look.shadow, 0.6)], [0.4, alpha(look.shadow, 0.26)], [1, alpha(look.shadow, 0)]]) });
    g.with({ at: [dx, 0] }, () => g.with({ clip: [[x, y], [cut, y], [cut, y + h], [x, y + h]] }, () => photo(g, look, S, [x, y, w, h], {}))); g.line([[e, y], [e, y + h]], { stroke: look.paper, thick: 0.6, cap: "butt" });
  });
}
/** The same change for any color of the picture. Colors keep their hue, and fade to white as they run off the top. */
const bend = (f) => { const done = new Map(); return (c) => { let v = done.get(c); if (v) return v; const [L, a, b] = lab(c), n = Math.max(0, f(L)), r = L > 0.02 ? Math.min(n / L, 1 + 0.45 * Math.max(0, n / L - 1)) : 1, k = r / Math.max(1, n) ** 5 * (1 - 0.55 * clamp((n - 0.86) / 0.14)); v = unlab([Math.min(n, 0.985), a * k, b * k]); done.set(c, v); return v; }; };
const grip = (key, i, label) => ({ key, min: 0, max: 1, label, from: 10, keeps: true, value: (s) => `A tone that goes in at ${Math.round(KX[i] * 100)}% brightness comes out at ${Math.round(clamp(s[key] * s.gain) * 100)}%`, at: (s) => [KX[i] * 100, -s[key] * 100] });

export default {
  ask: "More light would show the dark jetty but burn out the sky. How can you brighten one and leave the other?",
  opening: { pr: 1, sort: 4, run: 1, a: 0, b: 0.25, c: 0.75, d: 1, gain: 1, pins: 0, old: 0, board: 1, was: 0 },
  ...both,
  title: { set: { pr: 0, sort: 0, b: 0.11, c: 0.89, pins: 1 }, frame: [-12, -112, 124, 122], tall: [-9, -112, 114, 126], at: "l", room: [0.47, 0.07, 0.985, 0.97] },
  beats: [
    { say: "The sky glows and the jetty is dark. In this photograph both are stuck where the light left them.", at: "r", set: { sort: 0, run: 0, board: 0 }, frame: [-170, -108, 156, 116], tall: [12, -197, 72, 86] },
    { say: "Cut it into squares and pile them by brightness, black on the left and white on the right. The jetty is in the dark piles, the sky in the bright ones.", at: "bl", set: { sort: 1, run: 0 }, ...both },
    { say: "Send every pile up to a brass wire. There it turns left. The height at which it turns is how bright it comes out.", at: "r", set: { sort: 2.62, run: 0.62 }, frame: [-58, -112, 164, 124], tall: [-15, -113, 126, 128] },
    { say: "This wire is straight, so each tone comes out as bright as it went in, and the photograph lands the way it was.", at: "bl", set: {}, ...both },
    { say: "Add light and the whole wire tips up. The jetty shows, but the bright tones all hit the top. They come out the same white, and the glow burns out.", at: "bl", set: { gain: 1.7 }, ...both },
    { say: "Leave the light alone and bend the wire.", size: "l", at: "bl", set: { b: 0.45, c: 0.77, pins: 1, old: 1 }, ...both },
    { say: "Its dark side goes up and its bright side hardly moves. Where it climbs steeply, ribbons fan out wider than they came in. Dark tones that looked the same move apart.", at: "l", set: { pr: 0, b: 0.45, c: 0.77, pins: 1, old: 1 }, frame: [-13, -61, 56, 56], tall: [-10, -62, 46, 62] },
    { say: "On the left lies the old print, its posts and ropes nearly black. On the right the jetty has come up out of the dark, and the sky has hardly changed.", at: "l", set: { b: 0.45, c: 0.77, pins: 1, old: 1, was: 1, board: 0 }, frame: [-167, -46, 68, 45], tall: [-8, -178, 43, 64] },
    { say: "Each tone meets the wire at its own place. Bend the wire there, and only the tones that turn nearby will change. The jetty can go dark or bright under the same sky.", at: "tl", set: { b: 0.08, c: 0.77, pins: 1, old: 1 }, frame: [-168, -122, 282, 137], tall: [-15, -200, 130, 216] },
  ],
  play: { say: "Drag the pins until the jetty vanishes and the sky stays. Then turn the wire upside down and find out what becomes of black.", at: "bl", set: { b: 0.42, c: 0.72, pins: 1, old: 1 }, ...both },
  handles: [grip("a", 0, "How bright black comes out"), grip("b", 1, "How bright the dark tones come out"), grip("c", 2, "How bright the light tones come out"), grip("d", 3, "How bright white comes out")],
  choices: true, buttons: [["flat", "Straight", 0, 0.25, 0.75, 1, "The wire is straight and the print looks the way it was taken"], ["ess", "S shape", 0, 0.12, 0.88, 1, "The jetty sinks into black, the sky glows brighter, and the print has more contrast"], ["over", "Upside down", 1, 0.75, 0.25, 0, "Black comes out white and white comes out black. The print is a negative"]].map(([name, label, a, b, c, d, says]) => ({ name, label, from: 10, lasts: 1.2, set: { a, b, c, d }, says })),
  strip: [2, 5, 6, 8],
  draw(g, s, env) {
    const { look } = env, S = shot(look, {}), f = wire(s), fc = (x) => clamp(f(x)), P = place(s, env), px = g.px;
    g.flood(look.ground);
    // the print
    const straight = Math.abs(s.b - 0.25) + Math.abs(s.c - 0.75) + Math.abs(s.a) + Math.abs(s.d - 1) + Math.abs(s.gain - 1) < 1e-4, tone = straight ? (c) => c : bend(f), whole = s.sort < 0.086 ? 1 : phase(s.sort, 3.86, 4);
    if (s.pr > 0.004) g.with({ at: P.at, scale: P.k }, () => print(g, look, { w: W, h: H, border: 6, lift: 1.4, draw: (q, box) => { q.rect(...box, { fill: mix(look.ground, look.film, 0.1) }); if (whole > 0.004) photo(q, look, S, box, { tone, alpha: whole }); if (s.was > 0.002) before(q, look, S, box, s.was); } }));
    // the board slides in from the right
    const slide = 190 * (1 - phase(s.board, 0, 0.6));
    if (s.board > 0.004) g.with({ at: [slide, 0] }, () => {
      const wood = mix(look.edge, look.sea, 0.42);
      for (const [k, a] of [[1, 0.3], [2.4, 0.2], [4.2, 0.12]]) g.rect(-11 + k * 0.5, -108 + k, 119, 119, { fill: look.shadow, alpha: a, r: 2 + k });
      g.rect(-11, -108, 119, 119, { r: 2.4, fill: g.linear([-11, -108], [108, 11], [[0, shade(wood, 0.2)], [0.5, wood], [1, shade(wood, -0.25)]]), stroke: look.edge, width: 1.4 }); g.rect(-9.6, -106.6, 116.2, 116.2, { r: 1.6, stroke: shade(wood, 0.34), width: 0.8, alpha: 0.7 });
      g.rect(0, -100, 100, 100, { fill: shade(wood, -0.24), stroke: look.edge, width: 1.2 }); g.line([25, 50, 75].flatMap((v) => [[[v, 0], [v, -100]], [[0, -v], [100, -v]]]), { stroke: shade(wood, 0.3), width: 0.8, alpha: 0.6 });
      const color = range(N, (i) => hue(look, (i + 0.5) / N)), lay = (c) => g.linear([0, 1.6], [0, 7], [[0, shade(c, 0.1)], [1, shade(c, -0.18)]]), foot = Math.max(part(s.sort, 1.35, 2), part(s.run, 0, 0.12));
      if (foot > 0.004) range(N, (i) => { const up = phase(foot, (i / N) * 0.5, (i / N) * 0.5 + 0.5); if (up > 0.01) g.rect(i * BW, 1.6 + 5.4 * (1 - up), BW, 5.4 * up, { fill: lay(color[i]), stroke: look.edge, width: 0.8 }); });
      g.rect(0, 1.6, 100, 5.4, { stroke: look.edge, width: 1 }).rect(OUT, -100, 5.4, 100, { stroke: look.edge, width: 1 });
      // the ribbons: up to the wire, then left to the edge. A fold is a little darker just after the turn
      const M = 5, go = range(N, (i) => { const t = clamp(s.run * 1.35 - (i / N) * 0.35); return [smooth(part(t, 0, 0.52)), smooth(part(t, 0.48, 1))]; });
      range(N, (i) => { const [up] = go[i]; if (up < 0.004) return; const xs = range(M + 1, (k) => (i + k / M) * BW), top = xs.map((x) => [x, -100 * fc(x / 100) * up]), h = 100 * fc((i + 0.5) / N) * up; g.poly([[xs[0], 0], ...top, [xs[M], 0]], { fill: g.linear([0, 0], [0, -Math.max(1, h)], [[0, color[i]], [0.8, color[i]], [1, shade(color[i], 0.14)]]), stroke: look.edge, width: 0.8 }); });
      const outs = []; range(N, (i) => { const [, left] = go[i]; if (left < 0.004) return; const xs = range(M + 1, (k) => (i + k / M) * BW), top = xs.map((x) => [x, -100 * fc(x / 100)]), y0 = top[0][1], y1 = top[M][1], end = lerp(xs[0], OUT, left), c = hue(look, fc((i + 0.5) / N)), back = y1 > y0 + 0.01; g.poly([...top, [end, y1], [end, y0]], { fill: g.linear([xs[M], 0], [Math.min(end, xs[0] - 1), 0], [[0, shade(c, -0.24)], [clamp(7 / (xs[M] - end + 0.1)), c], [1, c]]), stroke: look.edge, width: 0.8, alpha: back ? 0.86 : 1 }); outs.push(c); });
      if (s.run > 0.01) g.line([[0, 0], [0, -100]], { stroke: look.edge, width: 1.1, alpha: 0.5 * part(s.run, 0.8, 1) });
      // the old straight line, to compare
      const bent = clamp((Math.abs(s.b - 0.25) + Math.abs(s.c - 0.75) + Math.abs(s.a) + Math.abs(s.d - 1)) * 6); if (s.old * bent > 0.01) g.line([[0, 0], [100, -100]], { stroke: look.paper, width: 1.4, dash: [6, 6], alpha: 0.6 * s.old * bent });
      // the wire itself, standing a little off the board
      const shown = Math.max(phase(s.sort, 1.0, 1.8), phase(s.run, 0, 0.5)), pts = range(121, (i) => [i / 1.2, -100 * f(i / 120)]).filter((p) => p[1] > (env.tall ? -110 : -114)), len = Math.max(2, Math.ceil(pts.length * shown)), L = pts.slice(0, len);
      if (shown > 0.01) { g.line(L.map(([x, y]) => [x + 0.9, y + 1.5]), { stroke: look.shadow, thick: 1.9, alpha: 0.5 }).line(L, { stroke: look.edge, thick: 2.3 }).line(L, { stroke: shade(look.brass, -0.15), thick: 1.75 }).line(L.map(([x, y]) => [x - 0.25, y - 0.25]), { stroke: shade(look.brass, 0.5), thick: 0.55 }); }
      KX.forEach((x, i) => { const u = phase(s.pins, i * 0.15, i * 0.15 + 0.5); if (u < 0.01) return; const c = [x * 100, Math.max(-109, -100 * f(x)) - 12 * (1 - u)], r = 2.7; g.with({ alpha: clamp(u * 3) }, () => { g.circle([c[0] + 1, c[1] + 1.7], r, { fill: look.shadow, alpha: 0.45 }).circle(c, r, { fill: g.radial(c, r, [[0, shade(look.leather, 0.45)], [0.5, look.leather], [1, shade(look.leather, -0.45)]], [c[0] - r * 0.35, c[1] - r * 0.4]), stroke: look.edge, width: 1.2 }); }); });
    });
    // the squares: out of the picture, into piles, along the ribbons, and back
    if (s.sort > 0 && s.sort < 4) for (const q of cut(S)) {
      const home = [P.at[0] + q.x * P.k, P.at[1] + q.y * P.k], big = CELL * P.k, x = q.px + slide, y1 = -100 * fc(q.px / 100), c2 = tone(q.c); let p, z, c = q.c;
      if (s.sort < 1) { const d = q.L * 0.42 + q.h * 0.1, u = smooth(part(s.sort, 0.02 + d, 0.48 + d)); p = [lerp(home[0], x, u), lerp(home[1], q.py, u) - 26 * Math.sin(Math.PI * u)]; z = lerp(big, SMALL * 0.94, smooth(part(u, 0.1, 1))); }
      else if (s.sort < 2) { const u = smooth(part(s.sort - 1, 0.1 + 0.3 * q.h, 0.7 + 0.3 * q.h)); p = [x, lerp(q.py, 2.3 + 3.8 * q.h2, u)]; z = SMALL * 0.94; }
      else if (s.sort < 3) { const t = clamp((s.sort - 2) * 1.35 - (q.b / N) * 0.35 - 0.02), u = smooth(part(t, 0.02 + 0.1 * q.h, 0.42 + 0.1 * q.h)), v = smooth(part(t, 0.5 + 0.1 * q.h, 0.9 + 0.1 * q.h)); p = [lerp(x, OUT + 0.7 + 4 * q.h2, v), lerp(2.3 + 3.8 * q.h2, y1, u)]; z = SMALL * 0.94; c = v > 0 ? c2 : c; }
      else { const d = 0.45 * q.h, u = smooth(part(s.sort - 3, d, d + 0.45)); p = [lerp(OUT + 0.7 + 4 * q.h2, home[0], u), lerp(y1, home[1], u) - 16 * Math.sin(Math.PI * u) * (q.h2 - 0.3)]; z = lerp(SMALL * 0.94, big, smooth(u)); c = c2; }
      // the cut runs across the photograph from left to right; a square gets its dark edge as it shrinks
      const o = z / 2 + 0.03, seen = s.sort < 1 ? clamp((s.sort / 0.085 * 1.3 - q.x / W - 0.5) / 0.3) : 1 - (s.sort > 3.86 ? whole : 0), rim = clamp((1 - z / big) / 0.2); if (seen < 0.004) continue;
      g.rect(p[0] - o, p[1] - o, z + 0.06, z + 0.06, rim > 0.01 ? { fill: c, stroke: alpha(look.edge, rim), width: 0.5, alpha: seen } : { fill: c, alpha: seen });
    }
  },
  notes: {
    answer: "Bend its tone curve. Added light lifts every tone at once, so the bright ones run into white. A tone curve sets each brightness on its own. Lift the curve at the dark end and the shadows open up. Hold it still at the bright end and the sky keeps its color and shape.",
    meet: [
      ["Your phone", "It bends a curve for every picture it takes, often a different one for each part of the frame, before you see the photograph."],
      ["Film", "Every film has a curve of its own, set by its chemistry. Hurter and Driffield measured the first ones in England and published them in 1890."],
      ["Contrast", "The contrast slider is a tone curve in the shape of an S. It pushes the dark end down and the bright end up."],
      ["Curves in an editor", "Most photo programs show this same square. Black sits at the lower left corner and white at the upper right."],
    ],
    number: ["45°", "The slope that leaves contrast alone. Steeper adds contrast, flatter takes it away."],
    wrong: ["Lifting the shadows brings back lost detail.", "It can only move apart tones that were recorded. Where the picture is solid black there is one tone, and nothing to pull apart."],
    about: { name: "Curve (tonality)", wiki: "https://en.wikipedia.org/wiki/Curve_(tonality)" }, see: ["photography/dynamic-range", "photography/negative", "statistics/normal-distribution", "perception/checker-shadow"],
  },
};
