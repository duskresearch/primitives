import { clamp } from "../../engine/math.mjs";
import { CHORD, OVER, TOP, WOLF, chordAt, heightOf, towers } from "./_equal-temperament.mjs";
import { note, plucks, voices } from "./_sound.mjs";

const ALL = { oct: 7, fif: 12, line: 1 }, CLOSE = { frame: [-15, -TOP - 9.4, 30, 15], room: [0, 0, 1, 1], tall: [-8, -TOP - 17, 16, 30], tallRoom: [0, 0, 1, 1] };
const FAR = { frame: [-245, -912, 490, 942], tall: [-225, -892, 450, 922] };
const C4 = note(-9), UP = (h) => 2 ** (h / 120); // a height on the towers, as a number to multiply a note by
export default {
  ask: "Why are pianos tuned slightly wrong on purpose?",
  live: true, still: 0.4,
  // near: 1 when the camera is right up at the red string, sky: 1 when the words stand above it, base: 1 when the bench is in sight
  opening: { oct: 0, fif: 0, trim: 0, wolf: 0, slices: 0, line: 0, gap: 0, counts: 0, keys: 0, ruler: 0, near: 0, sky: 0, base: 0, comb: 0 },
  frame: [-226, -156, 452, 178], tall: [-206, -300, 412, 330],
  title: { set: { ...ALL }, frame: [-205, -1026, 410, 380], tall: [-206, -864, 412, 640], room: [0.3, 0, 1, 1], tallRoom: [0, 0.25, 1, 1], at: "tl", buttons: "left" },
  beats: [
    { say: "The blue note swings twice while the red one swings once. This block stands for the jump between them, an octave, from one C to the next.", at: "bl", room: [0, 0.1, 1, 0.8], tallRoom: [0, 0.2, 1, 0.8], set: { oct: 1, base: 1 }, tall: [-209, -240, 216, 280] },
    { say: "This block is a fifth, the jump from C up to G, where three swings fit against two. After the octave, no two notes sound smoother together.", at: "bl", room: [0, 0.1, 1, 0.8], tallRoom: [0, 0.2, 1, 0.8], set: { oct: 1, fif: 1, base: 1 }, tall: [-206, -300, 412, 330] },
    { say: "Stack twelve fifths and you visit every note once and come back to C. Seven octaves end on C too, and from here the towers look the same height.", at: "l", set: { ...ALL }, ...FAR },
    { say: "Go in close, and the fifths stand too high.", size: "l", at: "tl", set: { ...ALL, near: 1, sky: 1, gap: 1 }, ...CLOSE },
    { say: "Hold up a ruler as tall as the smallest step on a piano. The gap is about a quarter of it.", at: "tr", set: { ...ALL, near: 1, sky: 1, gap: 1, ruler: 1 }, ...CLOSE },
    { say: "While the lowest C swings 4,096 times, the top notes swing this often. Doubling made the left number even, tripling made the right one odd, and they can never be equal.", at: "tl", set: { ...ALL, near: 1, sky: 1, gap: 1, counts: 1 }, ...CLOSE },
    { say: "Something has to give, and in some old tunings one fifth took the whole error. Players called a fifth as rough as that a wolf, and kept away from it.", at: "tr", set: { ...ALL, sky: 1, wolf: 1, slices: 1 }, frame: [-206, -872, 412, 330], room: [0, 0.29, 1, 1], tall: [-206, -880, 412, 600], tallRoom: [0, 0.27, 1, 1] },
    { say: "Pianos share the error instead, and every one of the twelve fifths gives up a sliver, about a fiftieth of a step. The towers meet, and no fifth is far enough off to spoil a song.", at: "tl", set: { ...ALL, near: 1, sky: 1, trim: 1, slices: 1 }, ...CLOSE },
    { say: "Smooth fifths never fit, and sharing the error makes all twelve steps equal. A song can start on any key and keep its shape.", at: "tr", buttons: "left", set: { ...ALL, sky: 1, trim: 1, keys: 1, comb: 1 }, frame: [-250, -866, 456, 380], room: [0, 0.3, 1, 1], tall: [-236, -872, 442, 640], tallRoom: [0, 0.29, 1, 1] },
  ],
  play: { say: "Pull the fifths down until their top meets the red string. All twelve blocks shrink together.", at: "tl", set: { trim: 0, keys: 0, comb: 0, gap: 1, near: 1, sky: 1 }, ...CLOSE },
  handles: [{ key: "trim", min: 0, max: 1.8, label: "How much of the error is taken from the fifths", from: 10, at: (s, env) => [env?.tall ? 4.5 : 9, -heightOf(s)], drag: (p) => clamp(1 - (-p[1] - TOP) / OVER, 0, 1.8),
    value: (s) => { const off = Math.round((heightOf(s) - TOP) * 10); return off ? `The fifths stand ${Math.abs(off)} hundredths of a piano step too ${off > 0 ? "high" : "low"}` : "The two towers are level"; } }],
  audioLabel: "Hear the notes",
  // First the two notes of the block that has arrived. Then the two notes at the tops of the towers: as long as one stands higher, they throb.
  audio(ac, out) {
    const v = voices(ac, out, 2, "soft"), rough = voices(ac, out, 2, "string"), pick = plucks(ac, out); let last = null;
    return { update(s, env) {
      const first = s.oct < 1.5, wolf = clamp(s.wolf * 4 - 3), song = clamp(s.comb * 4 - 2), on = clamp(1 - s.wolf * 4) * clamp(1 - s.comb * 4), top = UP(heightOf(s) - TOP);
      v.set(0, first ? (s.fif > 0.5 ? C4 : C4 / 2) : C4, on); v.set(1, first ? (s.fif > 0.5 ? C4 * 1.5 : C4) : C4 * top, on);
      rough.set(0, C4 * UP(-120 + 50), 0.6 * wolf); rough.set(1, C4 * UP(-120 + 50) * UP(WOLF), 0.6 * wolf); // F up to C, with the whole error cut out of it
      const c = chordAt(env.t); if (song > 0.5 && c.down && c.i !== last) CHORD.forEach((k, j) => pick(note(c.k + k - 69), { when: ac.currentTime + j * 0.035, loud: 0.5, long: 2.6 })); if (c.down) last = c.i;
    }, stop() { v.stop(); rough.stop(); } };
  },
  thumb: 0, strip: [1, 3, 4, 9],
  draw(g, s, env) { towers(g, env.look, env, s); },
  notes: {
    answer: "Smooth fifths and smooth octaves never line up. Twelve fifths end a little above seven octaves, by about a quarter of a piano step. So a tuner takes the same tiny sliver from every fifth. Each one is very slightly off, and in return every key on the piano works equally well.",
    meet: [["A piano tuner at work", "A tuner makes each fifth a hair too small on purpose. In the middle of the piano, the two notes then throb about once every one or two seconds, and the tuner counts the throbs."], ["Guitar frets", "Every fret shortens the string by the same share, about one eighteenth of what is left. That is why the frets crowd together toward the body."], ["Tuning apps", "An app splits each piano step into 100 parts called cents. A smooth fifth is 702 cents. A piano fifth is 700."], ["Singers with no piano", "A choir singing alone has no keys to obey. It can bend each chord to its smooth version, then slide back."]],
    number: ["1.0595", "How many times faster each piano key swings than the key before it. Do that twelve times in a row and the speed has doubled exactly."],
    wrong: ["Bach wrote The Well-Tempered Clavier to show off equal temperament.", "Well tempered meant that every key could be used. It did not have to mean that all the steps were equal. Many historians think Bach tuned so that each key kept a slightly different color."],
    about: { name: "Equal temperament", wiki: "https://en.wikipedia.org/wiki/Equal_temperament" }, see: ["music/circle-of-fifths", "music/beats", "music/octave", "music/consonance"],
  },
};
