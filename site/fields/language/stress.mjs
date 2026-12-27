import { TAU, clamp, cubic, lerp, phase, polar, rad, range, smooth, sub, through, turn, add } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { even, moon, ribbon, utter } from "./parts.mjs";
import { spoken } from "./_stress.mjs";

// One present, tied with its own sound. Each loop of the bow is one half of the word, and its area is how loud times how long that half's vowel is.
const GIFT = utter([["pre", "p r e", 1.5], ["sent", "z uh n t", 0.8]]), SHOW = utter([["pre", "p r i", 0.8], ["sent", "z e n t", 1.5]]);
const weight = (say, syl) => { const v = say.sounds.find((q) => q.syl === syl && q.kind === "vowel"); return v.loud * (v.b - v.a); };
const size = (syl, k) => 640 * Math.sqrt(lerp(weight(GIFT, syl), weight(SHOW, syl), k));
const PV = [166, 4], KNOT = [0, -96], TIP = rad(47); // the lid turns on its right edge
const lidTurn = (k) => TIP * phase(k, 0.3, 1), knotAt = (k) => turn(KNOT, lidTurn(k), PV);
const lean = (L) => rad(lerp(4, 25, clamp((L - 110) / 180)));
const WIDE = { x0: -430, x1: 430 }, TALL = { x0: -372, x1: 326 }, Y1 = 880, Y2 = 1230; // where the two spoken words lie, under the box

function loop(g, look, at, rot, side, L, text) {
  g.with({ at, rot }, () => {
    g.with({ scale: [side, 1] }, () => {
      const q = (list) => through(list.map(([x, y]) => [x * L, y * L]), 8, true), e = 8 / L, c = look.breath, n = look.lining;
      const back = q([[0, -e], [0.2, -0.25], [0.55, -0.43], [0.86, -0.4], [1.01, -0.18], [0.9, 0], [0.4, 0]]);
      const front = q([[0, -e], [0.26, -0.13], [0.66, -0.27], [0.93, -0.27], [1.04, -0.02], [0.95, 0.25], [0.66, 0.26], [0.26, 0.14], [0, e]]);
      g.poly(front.map((p) => add(p, [7 * side, 12])), { fill: look.shadow, alpha: 0.26 });
      g.poly(back, { fill: g.linear([0, 0], [L, 0], [[0, shade(n, -0.5)], [0.55, n], [1, shade(n, -0.2)]]), stroke: look.edge, width: 1.3 });
      g.poly(front, { fill: g.linear([0, 0], [L * 1.04, 0], [[0, shade(c, -0.34)], [0.3, c], [0.62, shade(c, 0.24)], [0.88, c], [1, shade(c, -0.24)]]), stroke: look.edge, width: 1.5 });
      g.with({ clip: front }, () => g.line([[-0.02, -0.09, 0.42], [0.012, 0.03, 0.3], [0.03, 0.12, 0.4]].map(([a, b, x]) => cubic([0.03 * L, a * L], [0.12 * L, a * L], [x * 0.6 * L, b * L], [x * L, b * 1.35 * L], 12)), { stroke: shade(c, -0.5), width: 1.2, alpha: 0.7 }));
    });
    g.type(text, [side * 0.61 * L, 0], L * 0.34, { fill: look.ink });
  });
}

function box(g, look, k, tall, swing) {
  const N = look.night, E = look.edge, c = look.breath, rise = phase(k, 0.34, 1), th = lidTurn(k), K = knotAt(k);
  g.shadow([10, 212], 200, 15, 0.5);
  g.poly([[-160, 0], [160, 0], [140, -32], [-140, -32]], { fill: look.hollow, stroke: E, width: 1.3 });
  const M = [lerp(-20, -64, rise), lerp(112, -66, rise)];
  if (rise > 0.002) moon(g, look, M, 88, { lit: phase(rise, 0, 0.6) });
  // the box, in night-sky paper
  g.poly([[-160, 0], [160, 0], [160, 212], [-160, 212]], { fill: g.linear([-160, 0], [160, 212], [[0, shade(N, 0.16)], [0.55, N], [1, shade(N, -0.3)]]), stroke: E, width: 1.6 });
  for (let j = 0; j < 5; j++) for (let i = -4; i <= 4; i++) {
    const p = [i * 38 + (j % 2 ? 19 : 0), 34 + j * 37]; if (Math.abs(p[0]) < 44 || Math.abs(p[0]) > 146) continue;
    if ((i + j * 2 + 40) % 3 === 0) g.poly([...range(13, (a) => polar(8, -1.9 + (a / 12) * 3.8, p)), ...range(13, (a) => polar(7.4, 1.55 - (a / 12) * 3.1, add(p, [-3.8, 0])))], { fill: mix(look.bone, N, 0.12) });
    else g.poly(range(8, (a) => polar(a % 2 ? 1.5 : 4.2, (a / 8) * TAU, p)), { fill: mix(look.bone, N, 0.3) });
  }
  if (rise > 0.01) g.poly([[-160, 0], [160, 0], [160, 4.5], [-160, 4.5]], { fill: look.bone, alpha: 0.75 * rise }); // moonlight along the rim
  const band = (pts) => g.poly(pts, { fill: g.linear([-27, 0], [27, 0], [[0, shade(c, 0.16)], [0.3, c], [1, shade(c, -0.14)]]), stroke: E, width: 1.3 });
  g.poly([[26, 1], [38, 1], [38, 211], [26, 211]], { fill: E, alpha: 0.35 }); band([[-27, 1], [27, 1], [27, 211], [-27, 211]]);
  g.poly([[-160, 4], [160, 4], [160, 22], [-160, 17]], { fill: look.hollow, alpha: 0.42 * (1 - rise) }); // the lid's shadow
  // the lid, and everything tied to it
  const tilt = (f) => g.with({ at: PV, rot: th }, () => g.with({ at: [-PV[0], -PV[1]] }, f));
  tilt(() => {
    g.poly([[-176, -50], [176, -50], [150, -86], [-150, -86]], { fill: g.linear([-150, -86], [150, -50], [[0, shade(N, 0.42)], [1, shade(N, 0.24)]]), stroke: E, width: 1.4 });
    g.poly([[-176, -50], [176, -50], [176, 6], [-176, 6]], { fill: g.linear([-176, -50], [176, 6], [[0, shade(N, 0.24)], [0.6, shade(N, 0.08)], [1, shade(N, -0.2)]]), stroke: E, width: 1.6 });
    g.line([[-174, -48.5], [174, -48.5]], { stroke: shade(N, 0.6), width: 1.2, alpha: 0.8 });
    g.poly([[-27, -50], [27, -50], [22, -86], [-22, -86]], { fill: shade(c, 0.2), stroke: E, width: 1.2 }); band([[-27, -50], [27, -50], [27, 6], [-27, 6]]);
    g.ellipse([4, -78], 66, 12, { fill: E, alpha: 0.3 });
  });
  tail(g, look, K, k, tall, swing);
  tilt(() => { const end = [[-4, -92], [-34, -70], [-58, -36], [-72, 2], [-60, 0], [-46, 14], [-30, -20], [-6, -58], [8, -84]]; g.poly(end.map((p) => add(p, [6, 9])), { fill: E, alpha: 0.3 }); g.poly(end, { fill: g.linear([0, -90], [-60, 10], [[0, shade(c, -0.25)], [0.4, c], [1, shade(c, 0.15)]]), stroke: E, width: 1.3 }); });
  const a = size(0, k), b = size(1, k);
  loop(g, look, K, th + lean(a), -1, a, "pre"); loop(g, look, K, th - lean(b), 1, b, "sent");
  g.with({ at: K, rot: th }, () => { g.rect(-23, -25, 46, 50, { r: 13, fill: g.linear([-20, -22], [20, 24], [[0, shade(c, 0.3)], [0.5, c], [1, shade(c, -0.3)]]), stroke: E, width: 1.5 }).line([cubic([-9, -20], [-13, -6], [-13, 8], [-8, 21], 8), cubic([7, -21], [12, -8], [11, 6], [7, 20], 8)], { stroke: shade(c, -0.5), width: 1.1, alpha: 0.7 }); });
}

// the long end of the ribbon runs down off the box and becomes the sound of the word. On a phone it falls closer to the box, so all of it stays on the page.
// swing lets it hang in a loose S under the box, which is what the reader follows back up to the bow.
function tail(g, look, K, k, tall, swing) {
  const fall = tall ? [[330, 236], [404, 370], [446, 540], [450, 700], [420, 810], [372, 866]] : [[[330, 236], [322, 236]], [[500, 310], [318, 352]], [[650, 440], [120, 452]], [[700, 620], [150, 600]], [[660, 790], [470, 690]], [[560, 868], [548, 830]]].map(([a, b]) => [lerp(a[0], b[0], swing), lerp(a[1], b[1], swing)]), end = (tall ? TALL : WIDE).x1;
  const line = even(through([K, add(K, [82, lerp(40, 66, k)]), [lerp(206, 262, k), lerp(-20, 30, k)], [252, 130], ...fall, [end - 0.5, Y1]], 14), 6);
  ribbon(g, look, line, { cast: [7, 11], w: (i, u) => lerp(19, 6, phase(u, 0.8, 1)) * Math.cos(phase(u, 0.3, 0.86) * TAU) });
}

// The word on its ribbon. Each half is printed as large as it is strong. flat irons the sound out, and the plain spelling is left. how: a hint of how each half is said
const EVEN = 98;
function sound(g, look, say, y, heard, { tall, t, flat, how }) {
  const R = tall ? TALL : WIDE, W = g.measure("present", EVEN), a = g.measure("pre", EVEN), left = (R.x0 + R.x1) / 2 - W / 2, m0 = say.syllables.map((q) => q.peak), climb = 44;
  const X = (q) => lerp(R.x0, R.x1, q / say.total), top = weight(say, 0) > weight(say, 1) ? 0 : 1, lift = (i) => climb * (i === top ? 1 : weight(say, i) / weight(say, top));
  const print = ["pre", "sent"].map((text, i) => [text, [lerp(X(m0[i]) + (i ? 6 : -8), left + (i ? a + (W - a) / 2 : a / 2), flat), y - lift(i) * (1 - flat) - 5 * flat], lerp(224 * Math.sqrt(weight(say, i)), EVEN, flat)]);
  const m = spoken(g, look, say, { ...R, y, climb, flat, tape: 60, t, print });
  if (how > 0) heard.forEach((text, i) => g.label(text, [X(m0[i]) + (i ? 6 : -8), m.mid(m0[i]) + m.half(m0[i]) + 10 + 19 * g.px], { size: tall ? 20 : 30, serif: true, italic: true, alpha: how }));
}

const side = (k) => (k < 0.49 ? 0 : k > 0.61 ? 2 : 1); // the two loops are the same size at 0.55
export default {
  ask: "How can one spelling be two words?",
  live: true, still: 0.4,
  opening: { k: 0, two: 0, flat: 0, how: 0 },
  frame: [-330, -330, 700, 570], tall: [-275, -330, 560, 600],
  title: { set: { k: 1 }, frame: [-250, -372, 700, 620], tall: [-196, -385, 612, 640], at: "bl", room: [0.36, 0.05, 1, 0.97] },
  beats: [
    { say: "Say PREsent, with the push on the first half. It is a thing: a gift, wrapped and tied.", set: { k: 0 }, frame: [-300, -330, 610, 580], tall: [-285, -330, 560, 600], at: "r" },
    { say: "Move the push to the second half and say preSENT. It is something you do: you show people what you have.", set: { k: 1 }, frame: [-170, -335, 580, 370], tall: [-190, -370, 560, 620], at: "l" },
    { say: "Follow the ribbon and it becomes the sound of the word. PREsent swells early, then dies down.", set: { k: 0 }, frame: [-480, 590, 1220, 440], tall: [-400, -330, 880, 1370], at: "br" },
    { say: "The strong half is louder, so the breath swells wide. It lasts longer, and the voice often climbs.", set: { k: 0 }, frame: [-505, 672, 630, 394], tall: [-225, 670, 246, 360], at: "bl", room: [0, 0, 1, 1] },
    { say: "The weak half is hurried, and its vowel shrinks to “uh”.", set: { k: 0, how: 1 }, frame: [-2, 765, 420, 230], tall: [16, 700, 220, 330], at: "br" },
    { say: "The ribbon loops around and says preSENT: the same letters in the same order, with the push at the other end.", set: { k: 0, two: 1, how: 1 }, frame: [-640, 700, 1130, 680], tall: [-326, 690, 598, 850], at: "r" },
    { say: "English writing leaves out the push. Your ear uses it to tell the two words apart.", size: "l", set: { k: 0, two: 1, flat: 1 }, frame: [-372, 796, 744, 322], tall: [-220, 750, 394, 500], at: "bl" },
  ],
  play: { say: "Pull the loop on the right to move the push. Find where both halves are equal, and it is neither word.", set: { k: 0.8 }, frame: [-300, -360, 720, 600], tall: [-280, -385, 692, 640], at: "l" },
  handles: [{ key: "k", min: 0, max: 1, label: "How far the push has moved to the second half", from: 8, at: (s) => { const L = size(1, s.k); return polar(L * 1.0, lidTurn(s.k) - lean(L), knotAt(s.k)); },
    value: (s) => ["PREsent, a gift. The first loop is the big one and the lid is down", "Both loops are the same size, and it is neither word", "preSENT, to show. The second loop is the big one, the lid is up and the moon is out"][side(s.k)] }],
  thumb: 0, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look, view, tall } = env, o = { tall, t: env.t, flat: s.flat, how: s.how }, R = tall ? TALL : WIDE;
    if (view[3] > 700) {
      const y2 = Y2 + (tall ? 90 : 0) + 900 * (1 - s.two) - (tall ? 210 : 192) * s.flat, d = y2 - Y1, [L, E] = [R.x0, R.x1]; // the ribbon loops around and spells the second word
      ribbon(g, look, even(through([[L + 0.22, Y1], [L - 110, Y1 + d * 0.02], [L - 182, Y1 + d * 0.26], [L - 190, Y1 + d / 2], [L - 182, y2 - d * 0.26], [L - 110, y2 - d * 0.02], [L + 0.22, y2]], 14), 5), { w: (i, u) => 6 + 16 * Math.sin(Math.PI * u) ** 1.8 * Math.cos(phase(u, 0.1, 0.9) * TAU), cast: [7, 11], light: 0.4 });
      if (view[3] > y2 - 200) {
        ribbon(g, look, even(through([[E - 0.5, y2], [E + 90, y2 + 4], [E + 210, y2 + 60], [E + 390, y2 + 190], [E + 570, y2 + 230], [E + 870, y2 + 210]], 14), 5), { w: (i, u) => lerp(6, 18, phase(u, 0, 0.3)) * Math.cos(phase(u, 0.1, 0.6) * Math.PI), cast: [7, 11] });
        sound(g, look, SHOW, y2, ["prih", "zent"], o);
      }
    }
    if (view[1] < 320) box(g, look, s.k, tall, s.flat); else tail(g, look, knotAt(s.k), s.k, tall, s.flat);
    if (view[3] > 700) sound(g, look, GIFT, Y1, ["prez", "uhnt"], o);
  },
  notes: {
    answer: "In English, one syllable of a word is said with more force than the others. That is stress. The strong syllable is louder, longer and often higher, and the weak ones are hurried. Put the stress on the front of “present” and it means a gift. Put it on the end and it means to show.",
    meet: [["Record, permit, object", "At least 170 English words work this way: the thing is heavy at the front, the action at the end. Record and rebel were doing it before the 1600s."], ["Photograph, photographer, photographic", "The push moves one step along each time, and the vowels change with it."], ["Poems and rap", "A line has a beat because strong syllables arrive at even steps, with weak ones squeezed in between."], ["Learning English", "Put the push on the wrong half and listeners may miss a word whose every sound was right."]],
    number: ["170", "At least this many English pairs are told apart by stress, such as a REcord and to reCORD."],
    wrong: ["Stress means saying one part louder.", "Loudness is one sign of three or four. The strong syllable is also longer, it is often higher, and its vowel stays clear while the weak ones blur."],
    about: { name: "Stress (linguistics)", wiki: "https://en.wikipedia.org/wiki/Stress_(linguistics)" }, see: ["music/meter", "music/syncopation", "language/syllable", "language/vowel"],
  },
};
