import { TAU, add, clamp, dist, lerp, mod, part, range, smooth, solve } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bead, fork, pin } from "./parts.mjs";
import { voices } from "./_sound.mjs";

// Two forks side by side send out rings. Both sets of rings travel at the same speed, so the slower fork's rings are farther apart.
// Printed over each other the two sets drift in and out of step, and that drift is the throb.
const RED = 24, OF = 36, PACE = 1.35, K = 1.5, GAP = 58, TIP = -96, BASE = TIP + 210 * K; // RED: space between red rings. k: how many swings in every 36 the blue fork falls behind
const share = (k) => 1 - k / OF;                       // how fast blue swings, next to red
const lean = (u) => (u * u * (6 - 4 * u + u * u)) / 3; // how far a prong moves at height u, next to its tip
const LOAD = 1 / share(7) ** 2 - 1;                    // the brass weight, next to the prong, so that at the tip blue loses 7 in 36
/** How high up the prong the weight must sit (0 the bottom, 1 the tip) for blue to fall k behind. A mass counts by the square of how far it moves. */
const perch = (k) => { const want = Math.sqrt((1 / share(k) ** 2 - 1) / LOAD); return k <= 0.001 ? 0 : k >= 6.999 ? 1 : solve((u) => lean(u) - want, 0, 1); };
// b: 1 both forks, 2 the red one alone, 3 both again. From 1 to 2 the last blue rings travel out, from 2 to 3 new ones do.
const both = (s) => smooth(Math.abs(s.b - 2)), blueAt = (s) => lerp(720, GAP, both(s)), redAt = (s) => lerp(0, -GAP, both(s));
const ONE = { frame: [-275, -218, 490, 446], tall: [-160, -232, 320, 460] };

export default {
  ask: "Why do two notes that almost match throb when they sound together?",
  live: true, still: 3.4, thumb: 0, strip: [1, 2, 4, 6],
  opening: { b: 1, k: 4, far: 236, lip: 0, cut: 0, cord: 0, ear: 0, count: 0, ring: 1 },
  frame: [-330, -240, 660, 480], tall: [-220, -270, 440, 540],
  title: { room: [0.25, 0, 1, 1], frame: [-250, -205, 500, 424], tall: [-146, -232, 292, 450] },
  beats: [
    { say: "Strike a tuning fork and its prongs swing back and forth. Every swing sends out one ring of squeezed air.", at: "l", set: { b: 2, far: 262 }, ...ONE },
    { say: "This blue fork carries brass weights, so it swings a little slower than the red one. Its rings come out a little farther apart.", at: "r", set: { b: 3, far: 212 }, frame: [-122, -130, 345, 250], tall: [-118, -150, 236, 376] },
    { say: "In the dark bands, a red ring and a blue ring fall together. Both forks push the air at once, and it is loud.", at: "bl", set: { b: 3, far: 480, lip: 1 }, frame: [128, -92, 262, 130], tall: [140, -120, 200, 240] },
    { say: "Where blue falls in the gaps of red, one fork pushes while the other pulls, and the air hardly moves. The cord adds up both pushes. Tall is loud, flat is quiet.", at: "bl", set: { b: 3, far: 640, lip: 1, cut: 1, cord: 1 }, frame: [80, -108, 440, 262], tall: [96, -250, 250, 365] },
    { say: "The whole pattern travels outward. An ear stays in one place, like this bead on its post, so the tall parts and the flat parts reach it in turn. Loud, quiet, loud.", at: "bl", set: { b: 3, far: 555, lip: 1, cut: 1, cord: 1, ear: 1 }, frame: [196, -14, 210, 160], tall: [205, -80, 130, 215] },
    { say: "Nine red swings, eight blue:\none extra swing, one throb.", size: "l", at: "bl", set: { b: 3, far: 555, lip: 1, cut: 1, cord: 1, count: 1 }, frame: [150, -21, 310, 190], tall: [146, -212, 236, 300] },
    { say: "With the weights slid down, blue keeps step with red and the throb stops. Let one note run slower and it slips out of step and back in. Each time is one throb.", at: "l", set: { b: 3, far: 262, k: 0 }, ...ONE },
  ],
  play: { say: "Slide a brass weight. Make the throb as slow as you can without stopping it.", at: "l", set: { b: 3, far: 262, k: 5 }, ...ONE },
  handles: [{ key: "k", min: 0, max: 7, label: "Height of the weights on the blue fork", from: 8, value: (s) => (s.k < 0.05 ? "The two notes match, and the throb has stopped" : `The notes are ${s.k.toFixed(1)} swings a second apart, so they throb ${s.k.toFixed(1)} times a second`), at: (s) => { const u = perch(s.k); return [blueAt(s) + K * 24, BASE - K * (88 + 122 * lerp(0.03, 0.95, u))]; } }],
  // red is the A that orchestras tune to; blue makes k swings fewer each second, so the ear hears k throbs
  audioLabel: "Hear the forks",
  audio(ac, out) {
    const v = voices(ac, out, 2, "pure");
    return { update(s) { v.set(0, 440, s.ring); v.set(1, 440 - s.k, s.ring * both(s)); }, stop: v.stop };
  },
  draw(g, s, { look, t, view, tall }) {
    const q = (t * PACE) % OF, f = share(s.k), BLUE = RED / f, two = both(s), far = s.far < 262 ? s.far : 262 + 378 * ((s.far - 262) / 378) ** 1.7, [x0, y0, x1, y1] = [view[0] - 40, view[1] - 40, view[2] + 40, view[3] + 60];
    // the rings are printed on a sheet. Its lower edge waits below the page, comes up over the words, then lifts to the middle of the rings.
    const floor = lerp(view[3] - (view[3] - view[1]) * (s.lip * (tall ? 0.35 : 0.29) - 0.08), 0, smooth(part(s.cut, 0, 0.72))), under = [[x0, floor], [x1, floor], [x1, y1], [x0, y1]];
    // each ring is drawn half as wide as the space between them, and only between the two distances from and to
    const set = (gap, swings, color, from, to) => { for (let n = Math.ceil(-swings - 0.25); gap * (swings + n - 0.25) < to; n++) { const r = gap * (swings + n), lo = Math.max(from, r - gap / 4), hi = Math.min(to, r + gap / 4); if (hi > lo) g.circle([0, 0], (lo + hi) / 2, { stroke: color, thick: hi - lo, alpha: 0.9, blend: "multiply" }); } };
    g.with({ clip: [[x0, y0], [x1, y0], [x1, floor], [x0, floor]] }, () => { set(RED, q, mix(look.string, look.ivory, 0.06), 0, far); set(BLUE, q * f, shade(look.cobalt, 0.14), s.b < 2 ? far * smooth(part(s.b, 1, 1.75)) : 0, s.b < 2 ? far : far * smooth(part(s.b, 2.3, 3))); });
    const wide = Math.sqrt(Math.max(0, far * far - floor * floor)), e0 = Math.max(x0, -wide), e1 = Math.min(x1, wide);
    if (floor < view[3] && wide > 0) g.poly([[e0, floor], [e1, floor], [e1, floor + 9], [e0, floor + 9]], { fill: g.linear([0, floor], [0, floor + 9], [[0, alpha(look.shadow, 0.34)], [1, alpha(look.shadow, 0)]]) }).line([[e0, floor], [e1, floor]], { stroke: look.edge, width: 1.3 });
    // both pushes added up, hanging under the rings that made them. It comes up from below the page.
    const push = (r) => (Math.cos(TAU * (r / RED - q)) + two * Math.cos(TAU * (r / BLUE - q * f))) / 2, Y = floor + 86 + 250 * (1 - smooth(part(s.cord, 0, 0.68))), A = 44, sum = (r) => [r, Y - A * push(r)];
    if (s.cord > 0.001) {
      const a = 96, n = Math.max(2, Math.ceil((view[2] + 30 - a) / 0.6)), pts = range(n + 1, (i) => sum(lerp(a, view[2] + 30, i / n)));
      g.line([[a, Y], [view[2] + 30, Y]], { stroke: look.soft, width: 1, dash: [2, 5], alpha: 0.8 }); twoPly(g, look, pts, 4.6); pin(g, look, sum(a), 5.5);
    }
    // every ring drops a bead with its number, counted from one match to the next: nine red, eight blue
    if (s.count > 0.001) g.with({ clip: under }, () => [[RED, q, 12, look.string, 9], [BLUE, q * f, 28.5, look.cobalt, 8]].forEach(([gap, sw, y, c, of], row) => {
      for (let n = Math.max(Math.ceil(-sw + 0.5), Math.ceil(view[0] / gap - sw)); gap * (sw + n) < Math.min(far, view[2] + 12); n++) { const x = gap * (sw + n), late = 0.3 * row + 0.32 * clamp((x - 140) / 330), no = mod(n, of) || of, r = no === of ? 7.6 : 6.2, p = [x, floor + lerp(-14, y, smooth(part(s.count, late, late + 0.38)))]; bead(g, look, p, r, c, [1, 0]); g.type(String(no), [p[0], p[1] + r * 0.04], r * 1.3, { weight: 700, fill: shade(look.ivory, 0.4) }); }
    }));
    if (s.ear > 0.001) { const x = 270, up = 210 * (1 - smooth(s.ear)); g.line([[x, Y - A - 9 + up], [x, Y + A + 9 + up]], { stroke: look.edge, thick: 1.4 }); bead(g, look, add(sum(x), [0, up]), 10.5, look.ivory); }
    // the forks stand in front of the sheet, and go down out of the way when it lifts
    const amp = 4.6 * s.ring, one = (x, swings, color, load) => {
      const at = [x, BASE], sway = amp * Math.cos(TAU * swings), arms = [1, -1].map((e) => range(13, (i) => [at[0] + 7 + K * e * (17 + sway * (i / 12) ** 2), at[1] + 10 - K * (88 + 122 * (i / 12))]));
      g.line([...arms, [[x + 7, BASE + 10], [x + 7, BASE - 96]]], { stroke: look.shadow, thick: 11 * K, alpha: 0.32, cap: "butt" });
      fork(g, look, { at, k: K, t: swings, amp, ghosts: 10, color });
      if (load != null) for (const e of [1, -1]) weight(g, look, [x + K * e * (17 + sway * load ** 2), BASE - K * (88 + 122 * lerp(0.03, 0.95, load))], e, K);
    };
    const down = 620 * smooth(part(s.cut, 0, 0.62)); if (down < 619) g.with({ at: [0, down] }, () => { one(redAt(s), q, mix(look.string, look.ivory, 0.08)); if (blueAt(s) < view[2] + 60) one(blueAt(s), q * f, shade(look.cobalt, 0.12), perch(s.k)); });
  },
  notes: {
    answer: "Two notes that almost match push the air at slightly different rates. For a moment their pushes land together and the sound is loud. Then one pushes while the other pulls, and it goes quiet. The throb comes once for every swing a second that separates the two notes. These throbs are called beats.",
    meet: [
      ["Tuning a guitar", "Play the same note on two strings. The throb slows as they get closer and stops when they match."],
      ["Inside a piano", "Most notes have two or three strings each. When one of them slips, the pair throbs and sounds sour. A tuner turns its pin until the throb stops."],
      ["Organ pipes", "Some organs have a stop called voix céleste, or heavenly voice. It pairs pipes tuned slightly apart on purpose, so the sound shimmers."],
      ["Propeller planes", "Two engines turning at almost the same speed make a slow wow, wow, wow in the cabin. Matching their speeds removes it."],
    ],
    number: ["440 − 437", "Swings a second for two notes that are close to the A orchestras tune to. The difference is 3, so you hear three throbs a second."],
    wrong: ["One of the notes is getting louder and softer.", "Each fork sounds steady on its own. The loud and quiet moments exist only where both sounds reach the same place and add up."],
    about: { name: "Beat (acoustics)", wiki: "https://en.wikipedia.org/wiki/Beat_(acoustics)" }, see: ["optics/interference", "music/consonance", "music/sound-wave", "mathematics/sine-wave"],
  },
};
/** A cord of two strands, red and blue, twisted together. */
function twoPly(g, look, pts, thick) {
  g.line(pts.map((p) => add(p, [4, 7])), { stroke: look.shadow, thick, alpha: 0.22, cap: "butt" }).line(pts, { stroke: look.edge, thick: thick + 2 * g.px, cap: "butt" }).line(pts, { stroke: look.cobalt, thick, cap: "butt" });
  const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + dist(pts[i - 1], pts[i])); let j = 0;
  const at = (d, h) => { while (j > 0 && run[j] > d) j--; while (j < run.length - 2 && run[j + 1] < d) j++; const a = pts[j], b = pts[j + 1], L = run[j + 1] - run[j] || 1, u = clamp((d - run[j]) / L), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L; return [lerp(a[0], b[0], u) - dy * h, lerp(a[1], b[1], u) + dx * h]; };
  const step = thick * 2.3, h = thick / 2, marks = []; for (let d = 0; d + step < run.at(-1); d += step) marks.push([...range(6, (i) => at(d + step * 0.1 * i, -h)), ...range(6, (i) => at(d + step * (0.98 - 0.1 * i), h))]);
  g.poly(marks, { fill: look.string }).line(pts.map((p) => add(p, [-0.5, -0.8])), { stroke: shade(look.ivory, 0.5), thick: thick * 0.14, alpha: 0.5, cap: "butt" });
}
/** A brass block clamped on a prong with a thumbscrew. */
function weight(g, look, at, e, k) {
  const wood = (y0, y1, c) => g.linear([0, y0], [0, y1], [[0, shade(c, 0.5)], [0.35, c], [1, shade(c, -0.34)]]);
  g.with({ at, scale: k }, () => {
    g.rect(-9 + 3, -8 + 5, 20, 17, { r: 2, fill: look.shadow, alpha: 0.35 });
    g.rect(e > 0 ? 9 : -15, -2.4, 6, 4.8, { fill: wood(-2.4, 2.4, look.brass), stroke: look.edge, width: 1 }).rect(e > 0 ? 14 : -20, -6, 6, 12, { r: 1.6, fill: wood(-6, 6, shade(look.brass, 0.1)), stroke: look.edge, width: 1 }).line(range(4, (i) => { const y = -4 + i * 2.7; return [[e > 0 ? 14.6 : -19.4, y], [e > 0 ? 19.4 : -14.6, y]]; }), { stroke: shade(look.brass, -0.5), width: 0.8 });
    g.rect(-10, -9, 20, 18, { r: 2, fill: wood(-9, 9, look.brass), stroke: look.edge, width: 1.2 }).line([[-8, -6.6], [8, -6.6]], { stroke: shade(look.brass, 0.75), thick: 1.1, alpha: 0.8 });
  });
}
