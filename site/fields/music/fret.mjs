import { clamp, lerp, mod, part, range, smooth, smoother } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { NAMES, NUT, SADDLE, guitar, guitarString, pin, ratio, string } from "./parts.mjs";
import { COUNT, OPEN, RED, SLICE, apart, eighteen, fretOf, fretY, lying, neck, others, placed, press, rail, rowString, rowX, tipOf } from "./_fret.mjs";
import { plucks } from "./_sound.mjs";

const RATE = 0.45, ROW = { frame: [-46, -492, 1012, 710], room: [0.05, 0.09, 0.97, 0.885], tall: [-46, -492, 564, 706], tallRoom: [0.03, 0.225, 0.97, 0.8] };
const EACH = 0.26, LOOP = 6.4, G3 = 196; // on the row the strings are plucked one after another. The open red string is the G below middle C
/** How long ago string n of the row was plucked. */
const ago = (n, t) => mod(t - 1.12 + 2.1 - n * EACH, LOOP), swell = (n, t) => { const a = ago(n, t); return smooth(a / 0.05) * Math.exp(-2.1 * a); };

export default {
  ask: "Why do the frets on a guitar get closer together?",
  live: true, still: 1.12, strip: [2, 3, 5, 6],
  opening: { body: 1, fret: 0, press: 0, out: 0, amp: 5, slices: 0, tape: 0, lie: 0, label: 0, names: 0, octave: 0, even: 0, pick: 0, run: 0 },
  frame: [-60, -470, 120, 215], tall: [-46, -475, 110, 200],
  title: { at: "tl", buttons: "left", set: { fret: 5, press: 1, amp: 3.4 }, frame: [-100, -512, 120, 441], room: [0.28, 0, 1, 1], tall: [-169, -562, 222, 480], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "Pluck a guitar string, and the part between its two ends swings. A shorter string swings faster, and faster swings make a higher note.", at: "l", set: { amp: 9 }, frame: [-200, -500, 400, 700], tall: [-170, -500, 340, 700] },
    { say: "Press the string down behind a fret, and that metal bar becomes its new end. The piece above goes still, and the rest swings a little faster.", at: "l", set: { fret: 1, press: 1, amp: 3.4 }, frame: [-60, -488, 120, 118], tall: [-46, -492, 110, 170] },
    { say: "Lay a strip of eighteen equal parts along the string. The first fret cuts off one of them, 36 millimeters.", at: "bl", set: { body: 0, lie: 1, out: 1, tape: 1, label: 1, slices: 1 }, frame: [-340, -318, 690, 240], tall: [-72, -500, 300, 716], tallRoom: [0, 0.118, 1, 0.81] },
    { say: "Shrink the strip to fit what is left, and cut off one part again. The string is shorter, so its part is shorter too, 34 millimeters.", at: "l", set: { body: 0, lie: 1, out: 2, tape: 2, label: 1, slices: 1 }, frame: [-330, -372, 340, 262], tall: [-34, -494, 222, 240] },
    { say: "Do that at every fret and stand the strings side by side. Each amber slice is about an eighteenth of its string, so short strings lose short slices.", at: "tr", set: { body: 0, out: COUNT, tape: 3, slices: 1, names: 1, amp: 2.6, run: 1 }, ...ROW },
    { say: "Twelve cuts leave half the string, and G comes around again.", at: "tr", set: { body: 0, out: COUNT, tape: 3, slices: 0.35, names: 1, amp: 1, octave: 1 }, ...ROW },
    { say: "Cut equal slices instead, and each one takes a bigger share of a shorter string. The notes climb in bigger and bigger jumps, and after seventeen cuts there is not enough string left for another.", at: "tr", set: { body: 0, out: COUNT, tape: 3, slices: 1, even: 1, amp: 2.6, run: 1 }, ...ROW },
    { say: "Every fret cuts the same share of what is left, and less is left each time.", size: "l", at: "tr", buttons: "left", set: { body: 0, out: COUNT, tape: 3, slices: 1, amp: 2.6, fret: 5, run: 1 }, frame: [-70, -496, 650, 396], tall: [-40, -496, 330, 440], tallRoom: [0.03, 0.26, 1, 1] },
  ],
  play: { say: "Slide the finger along the neck, and the same note twelve frets away swings in blue. Find the five notes that have no partner.", at: "tr", set: { pick: 1, fret: 5, names: 1, run: 0, amp: 3 }, ...ROW },
  handles: [{ key: "fret", min: 1, max: COUNT, step: 1, label: "Fret", from: 9, at: (s) => tipOf(Math.max(1, s.fret)), drag: (p) => fretOf(p[1] + 5),
    value: (s) => { const n = Math.round(s.fret), other = n <= COUNT - 12 ? n + 12 : n >= 12 ? n - 12 : null; return `Fret ${n}, the note ${NAMES[(OPEN + n) % 12]}, ${Math.round(G3 * ratio(n))} swings a second. ${other === null ? "It has no partner" : other ? `Fret ${other} is the same note` : "The open string is the same note"}`; } }],
  audioLabel: "Hear the strings",
  // Each string is heard as it is plucked in the drawing: the whole string, the first two cuts, the row one after another, and the pair the reader has found.
  audio(ac, out) {
    const pick = plucks(ac, out); let was = "", from = 0, last = -1;
    const once = (n, even) => { const hz = G3 * (even ? 650 / Math.max(1, 650 - SLICE * n) : ratio(n)); if (hz < 950) pick(hz, { loud: 0.7, long: 3 }); };
    return { update(s, env) {
      const now = ac.currentTime;
      if (s.run > 0.6) { let k = -1; for (let n = 0; n <= COUNT; n++) if (ago(n, env.t) < EACH) k = n; if (k !== last && k >= 0) once(k, s.even > 0.5); last = k; was = ""; return; }
      const n = Math.round(s.fret), pair = n <= COUNT - 12 ? n + 12 : n >= 12 ? n - 12 : null;
      const list = s.octave > 0.6 ? [0, 12] : s.pick > 0.6 ? (pair === null ? [n] : [n, pair]) : s.out > 0.9 && s.out < 2.5 ? range(Math.round(s.out), (i) => i + 1) : s.body > 0.5 ? [s.press > 0.8 || s.fret < 0.2 ? n : -1] : [];
      const id = list.join(); if (id !== was) { was = id; from = now; last = -1; } const k = Math.floor((now - from) / 0.7), m = mod(k, list.length + 3); if (k !== last && list[m] >= 0) once(list[m]); last = k;
    }, stop() {} };
  },
  draw(g, s, env) {
    const { look, t, tall } = env, lie = tall ? 0 : smooth(part(s.lie, 0.34, 0.62)), low = !tall && (env.view[3] - env.view[1]) / env.px < 480, n = Math.max(1, s.fret), u = tall ? 0 : s.tape - 2;
    const wait = 135 * smooth(part(u, 0, 0.3)) * (1 - smooth(part(u, 0.36, 0.64))), M = lying(lie), move = (p) => [p[0] + wait, p[1]]; // the row waits for the words to leave before it takes their place
    const hold = s.fret * smooth(part(Math.max(s.press, s.pick), 0.7, 1)), q = t * RATE; // the finger has to be down before the fret counts
    g.with({ ...M, at: move(M.at) }, () => {
      if (s.body > 0.999) guitar(g, look, { t: q * ratio(hold), red: RED, fret: hold, amp: s.amp, thick: 2.2, ghosts: 14 });
      else row(g, look, { ...s, t, lie, hold, by: 1150 * smoother(part(1 - s.body, 0.06, 0.62)), gap: tall ? undefined : (low ? 38 : 49) - 8 * smooth(part(u, 0.16, 0.44)) * (1 - smooth(part(u, 0.66, 1))) }, q, tall);
      press(g, look, n, smooth(part(s.press, 0.5, 1)), 1); press(g, look, n, smooth(part(s.pick, 0.35, 0.95)), -1);
    });
    if (s.label > 0) range(2, (i) => { const k = part(s.label, 0.6, 1) * part(s.out - i, 0.85, 1); if (k > 0) g.label(i ? "34 mm" : "36 mm", move(placed([standing(s, i + 1, tall) + 10, (fretY(i) + fretY(i + 1)) / 2], lie)), { size: 17, bold: true, anchor: lie > 0.5 ? "middle" : "start", alpha: k }); });
  },
  notes: {
    answer: "Each fret cuts the same share off the string, about one eighteenth of what is left. The string keeps getting shorter, so each slice is shorter than the one before, and each fret sits closer to the last. Equal shares speed the string up by the same amount every time, and the ear takes those as equal steps.",
    meet: [
      ["Copies of copies", "Set a copier to 94 percent, then copy the copy. After twelve rounds the picture is about half its size, the way a string is at the twelfth fret."],
      ["The rule of eighteen", "For centuries, guitar makers divided the string by 18 to place the first fret, then divided what was left by 18 for the next one."],
      ["A violin", "It has no frets, but the rule still holds. Players set their fingers closer and closer together as they climb the string."],
      ["Two dots at the twelfth fret", "Many guitars mark this fret with two dots. It sits halfway along the string, where every note comes around again an octave higher."],
    ],
    number: ["17.817", "What makers divide by today. Take one part in 17.817 off the string twelve times, and what is left is half."],
    wrong: ["The frets crowd together to fit more notes on the neck.", "On a guitar twice as long, every gap would be twice as wide and the pattern would look the same. Taking equal shares of a shrinking string is enough to bring the frets together."],
    about: { name: "Fret", wiki: "https://en.wikipedia.org/wiki/Fret" }, see: ["music/octave", "music/equal-temperament", "music/harmonics"],
  },
};
/** The strip of eighteen parts. tape 1: it lies along the whole string, 2: along what the first fret leaves, 3: gone again. On a phone the row makes room for it. */
const tape = (s) => ({ k: s.tape > 2 ? 1 - smooth(part(s.tape, 2.04, 2.4)) : smooth(part(s.tape, 0.36, 0.84)), cut: smooth(part(s.tape, 1.1, 1.62)) }), aside = (s, tall) => (tall ? 42 * smooth(part(s.tape, 0.3, 0.8) - part(s.tape, 2.1, 2.7)) : 0);
/** How far string n has come out of the neck, 0 to 1. The first two come one at a time, and the rest fan out one after another. */
const FAN = 7, outOf = (s, n) => smooth(n < 3 ? part(s.out - n + 1, 0.5, 1) : clamp((part(s.out, 2, COUNT) * (COUNT - 3 + FAN) - (n - 3)) / FAN));
const standing = (s, n, tall) => lerp(guitarString(RED, fretY(n, s.even)), rowX(n, tall, s.gap) + aside(s, tall), outOf(s, n));
/** The neck with its string, and beside it the same string at every fret. */
function row(g, look, s, q, tall) {
  const { lie, by, hold, even } = s, at = (y) => [guitarString(RED, y), y], x = (n) => (n ? standing(s, n, tall) : at(SADDLE)[0]), far = Math.max(...range(COUNT, (i) => x(i + 1)));
  const near = (n, m) => clamp(1 - Math.abs(n - m)), lit = (n) => { const a = s.pick * near(n, s.fret), b = Math.max(s.pick * near(n, s.fret + 12), s.pick * near(n, s.fret - 12), n === 12 ? s.octave : 0), c = s.run * swell(n, s.t) * (n > 17 ? 1 - even : 1); return { k: Math.max(a, b, c), named: Math.max(a, b), color: b > a && b > c ? look.cobalt : look.string }; };
  rail(g, look, { x, x1: Math.max(44, far + (tall ? 14 : 26)), names: part(s.names, 0.7, 1), tall, lit, lie }); if (by < 1150) apart(g, look, by, lie); neck(g, look, { even, lie, by: by < 1150 ? by : undefined });
  { const { k, cut } = tape(s), w = tall ? lerp(16, 12, cut) : 11; eighteen(g, look, { x: tall ? 64 : 81, w, y0: fretY(cut), k, lie, size: w * (tall ? 1.15 : 1.1) }); }
  for (let n = COUNT; n >= 1; n--) { const k = clamp(outOf(s, n) * 9), hot = lit(n); if (k > 0) rowString(g, look, n, { x: x(n), even, slices: s.slices * k, amp: (s.amp + 10 * hot.k) * Math.sqrt(Math.max(0, SADDLE - fretY(n, even)) / 650), t: q, color: mix(look.ivory, hot.color, hot.k), rod: k, lie, ghosts: s.run > 0 || hot.k > 0.1 ? 12 : 5, dim: 1 - 0.55 * s.octave * (1 - hot.k) }); }
  if (by < 1150) others(g, look, by);
  const a = at(NUT), b = at(fretY(hold)); if (hold > 0) g.cord([a, b], 2.2, look.string, { outline: 0.8, light: 0.4 });
  string(g, look, b, at(SADDLE), { modes: [[1, 1]], amp: s.amp + 11 * s.octave + 11 * s.run * swell(0, s.t), t: q * ratio(hold), thick: 2.2, ghosts: 14, light: 0.5 * (1 - lie) });
  if (s.octave > 0) g.with({ alpha: s.octave }, () => { const y = fretY(12, even); g.line([at(y), [x(12), y]], { stroke: look.cobalt, thick: 3, cap: "butt" }); pin(g, look, at(y), 5, look.cobalt); });
}
