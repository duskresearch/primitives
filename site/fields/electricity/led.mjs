// Three lamps of clear plastic, then the chip inside the red one, then three chips side by side. In the chip, height is energy: the battery lifts the
// electrons (V), the crystal sets the wall at the seam (E), and the drop on the far side of the wall is what the light is made of. See _led.mjs.
import { space } from "../../engine/solid.mjs";
import { lerp, mod, part, smooth } from "../../engine/math.mjs";
import { D, DEEP, KE, away, chip, clock, disc, lamp5, lightOf, nm, pools, ribbon, way, ROUNDTRIP } from "./_led.mjs";

const RED = 1.968, CHIPS = [RED, 2.362, 2.667], TILT = [0.34, -0.94], clocks = CHIPS.map((_, i) => clock([0, 0.004, 0.097][i]));
// Where the three chips stand, where their waves run side by side, and where the white disc hangs. In a row on a desktop, one above another on a phone.
const WIDE = { spots: [[0, 0], [380, 0], [760, 0]], side: 1, beside: [395, -330], disc: [395, -480], bend: [[-110, 190], [0, 190], [130, 150]], rise: [220, 120, 330] };
const HIGH = { spots: [[0, 0], [-195, -430], [-390, -860]], side: -1, beside: [100, -1200], disc: [100, -1010], bend: [[60, 210], [-130, 150], [-200, 0]], rise: [170, 170, 170] };
const corner = (s, x, V) => space({ look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch }).p([x, -D, KE * V]);
const flowOf = (V, E, wall) => smooth(part(V - E * wall, -0.22, 0)) * smooth(part(wall, 0.9, 1)) * smooth(part(V, 0.3, 0.9));
const name = (E) => { const l = nm(E); return l > 720 ? "past red, where the eye sees nothing" : l > 615 ? "red" : l > 590 ? "orange" : l > 568 ? "yellow" : l > 495 ? "green" : l > 440 ? "blue" : l > 398 ? "violet" : "past violet, where the eye sees nothing"; };

export default {
  live: true, still: 0,
  ask: "What makes the light in an LED red, or blue?",
  opening: { yaw: 0, pitch: 0, E: RED, V: 0, wall: 0, lit: 1, out: 0, crowd: 0, trio: 0, gather: 0, meet: 0, disc: 0, deep: 0, tell: 0 },
  frame: [-3300, -1700, 7600, 10100], tall: [-3300, -1700, 7000, 10100],
  title: { set: {}, frame: [-3300, -1700, 7600, 10100], tall: [-3300, -1700, 7000, 10100], room: [0, 0.03, 0.62, 0.97], at: "r" },
  beats: [
    { say: "Switched off, all three are clear.", set: { lit: 0 }, at: "r", frame: [-3300, -1700, 7600, 10100], tall: [-2900, -1700, 5250, 10100], room: [0, 0.03, 0.62, 0.97] },
    { say: "Inside each lamp sits a chip about as big as a grain of sand. All the color comes from there. The plastic adds none.", set: {}, at: "r", frame: [-560, -640, 1300, 1420], tall: [-560, -820, 1150, 1700], room: [0, 0, 0.66, 1] },
    { say: "The chip is two pieces of crystal, joined. One piece has electrons to spare. The other has empty places for them, the red rings.", set: { lit: 0, out: 1, yaw: -18, pitch: 42, crowd: 1, deep: 1 }, at: "l", frame: [-190, -120, 380, 380], tall: [-178, -190, 356, 610] },
    { say: "Let height stand for energy. The seam becomes a wall, and hardly any electron has the energy to climb it.", set: { lit: 0, out: 1, yaw: -16, pitch: 24, crowd: 1, wall: 1, deep: 1, tell: 1 }, at: "l", frame: [-190, -175, 380, 420], tall: [-178, -220, 356, 640] },
    { say: "A battery lifts their whole side, so less and less of the wall is left to climb. When hardly any is left, they roll over one by one.", set: { lit: 0, out: 1, yaw: -16, pitch: 24, crowd: 1, wall: 1, V: 2, deep: 1, tell: 1 }, at: "l", frame: [-196, -290, 480, 520], tall: [-178, -340, 362, 660] },
    { say: "Each one drops down\nthe far side, and the energy\nit loses can leave as light.", size: "l", set: { lit: 0, out: 1, yaw: -22, pitch: 17, crowd: 1, wall: 1, V: 2, deep: 1, tell: 2 }, at: "tl", frame: [-128, -198, 300, 238], tall: [-60, -230, 170, 280], room: [0, 0.2, 1, 1] },
    { say: "The crystal sets how far they fall. In the green chip it is farther than in the red one, and in the blue chip farther still. The wall is higher too, so the battery has to push harder.", set: { lit: 0, out: 1, yaw: -16, pitch: 22, crowd: 1, wall: 1, V: 2, trio: 1 }, at: "bl", frame: [-190, -350, 1140, 610], tall: [-575, -1130, 800, 1370] },
    { say: "A longer fall gives the light more energy, and light with more energy has shorter waves. The eye sees long waves as red and short ones as blue.", set: { lit: 0, out: 1, yaw: -16, pitch: 22, crowd: 1, wall: 1, V: 2, trio: 1, gather: 1 }, at: "l", frame: [235, -932, 320, 340], tall: [-70, -1760, 340, 500] },
    { say: "All three on one spot look white. A short fall gives the light little energy and makes it red. A long one gives it more and makes it blue.", set: { lit: 0, out: 1, yaw: -16, pitch: 22, crowd: 1, wall: 1, V: 2, trio: 1, gather: 1, meet: 1, disc: 1 }, at: "l", frame: [-190, -650, 1160, 880], tall: [-575, -1190, 860, 1430], room: [0.3, 0.05, 1, 0.98] },
  ],
  play: { say: "Take a crystal with a longer fall, until red turns to blue. Go on, and the wall gets too high and the chip goes dark. Push harder with the battery, and find the light no eye can see.", set: { trio: 0, gather: 0, meet: 0, disc: 0, V: 3, tell: 2 }, at: "l", frame: [-196, -345, 520, 585], tall: [-186, -470, 400, 720] },
  handles: [
    { key: "E", min: 1.45, max: 3.8, label: "How far electrons fall in this crystal, its energy gap, in electronvolts", from: 10, value: (s) => (s.V < s.E - 0.22 ? `They would fall ${s.E.toFixed(1)} electronvolts, but ${(s.E - s.V).toFixed(1)} volts are left to climb, so the chip is dark` : `They fall ${s.E.toFixed(1)} electronvolts, and the light is ${name(s.E)}`), at: (s) => corner(s, -12, s.E * s.wall) },
    { key: "V", min: 0, max: 4, label: "Push of the battery, in volts", from: 10, value: (s) => (s.V < s.E - 0.22 ? `${s.V.toFixed(1)} volts, too little to get over the wall, so the chip is dark` : s.V < s.E - 0.02 ? `${s.V.toFixed(1)} volts. The first electrons get over, and the chip glows a little` : `${s.V.toFixed(1)} volts, enough to get over the wall`), at: (s) => corner(s, -86, s.V) },
  ],
  draw(g, s, env) {
    const { look: K, t, view } = env, waves = [], deep = env.tall ? lerp(DEEP, 400, smooth(part(s.deep, 0.35, 1))) : DEEP, go = flowOf(s.V, s.E, s.wall), eye = { yaw: s.yaw, pitch: s.pitch };
    const red = () => { waves.push(...chip(g, K, { ...eye, E: s.E, V: s.V, wall: s.wall, hot: s.lit * (1 - smooth(part(s.out, 0, 0.6))), crowd: s.crowd, t, deep, tell: s.tell, beat: clocks[0](t, go, env.hands, env.thumb) }).map((q) => ({ ...q, c: 0 }))); };
    // the three lamps
    if (s.out < 0.999) CHIPS.forEach((E, i) => {
      const y = 100 + 3350 * i; if (view[1] > y + 3300 || view[3] < y - 3300) { if (!i) red(); return; }
      lamp5(g, K, { at: [0, y], lit: s.lit, color: lightOf(E), skin: 1 - smooth(part(s.out, 0, 0.25)), slide: i ? 0 : s.out, inside: i ? () => chip(g, K, { at: [0, y - 100], E, hot: s.lit, crowd: 0, wall: 0, beat: clocks[i](t, 0, false, true) }) : red });
    });
    else red();
    // the other two crystals slide in beside it
    const T = env.tall ? HIGH : WIDE, step = (p, k) => [p[0] + TILT[0] * k, p[1] + TILT[1] * k];
    if (s.trio > 0.001) for (const i of [1, 2]) { const k = smooth(part(s.trio, 0.22 * (i - 1), 0.75 + 0.25 * (i - 1))); waves.push(...chip(g, K, { ...eye, at: [T.spots[i][0] + T.side * 1500 * (1 - k), T.spots[i][1]], E: CHIPS[i], V: CHIPS[i] + 0.03, wall: 1, t: t + i, beat: clocks[i](t, 1, false, env.thumb) }).map((q) => ({ ...q, c: i }))); }
    // Side by side, the three waves are drawn level, so their lengths can be compared. Then the disc comes down, each wave lights a spot of its own on it, and the three spots slide together.
    const turn = env.tall ? smooth(part(s.meet, 0.36, 0.84)) : smooth(part(s.meet, 0.5, 1)), level = smooth(part(s.gather, 0.4, 1)) * (1 - smooth(part(s.meet, 0, 0.5))), gap = ROUNDTRIP / 6, sky = T.disc[1] - away(s.disc); let head = null;
    for (const q of waves) {
      const S = q.from, x = T.beside[0] + T.side * (q.c - 1) * 95, end = pools(T.disc, env.tall)[q.c];
      const free = [S, step(S, 300), step(S, 600), step(S, 900)], beside = [S, step(S, 170), [x, T.beside[1] + 190], [x, T.beside[1]]], meet = [S, step(S, T.rise[q.c]), [end[0] + T.bend[q.c][0], end[1] + T.bend[q.c][1]], end];
      const path = way(free.map((p, i) => p.map((v, j) => lerp(lerp(v, beside[i][j], s.gather), meet[i][j], turn))));
      let d = q.d; if (level > 0) { const h = d - way(beside).len; head ??= h; d += level * (mod(head - h + gap / 2, gap) - gap / 2); }
      const on = env.tall ? lerp(-(T.disc[1] - T.beside[1]) * (1 - turn) ** 3 * s.gather, 2600, (1 - part(s.meet, 0.04, 0.5)) ** 3) : Math.max(0, path.at(path.len)[1] - sky) * (1 - turn), o = { ...q, d, path, stop: path.len + on, gone: [lerp(1050, 2500, s.gather), lerp(1290, 2900, s.gather)] };
      ribbon(g, K, o); if (s.gather > 0.01) ribbon(g, K, { ...o, d: d + ROUNDTRIP }); // the one before it is still on its way
    }
    disc(g, K, { at: T.disc, k: s.disc, colors: CHIPS.map(lightOf), tall: env.tall, spots: pools(T.disc, env.tall).map((p, i) => [lerp(T.beside[0] + T.side * (i - 1) * 95, p[0], turn), lerp(T.disc[1], p[1], turn)]) });
  },
  notes: {
    answer: "In an LED, a battery lifts electrons until they can get over a wall at the seam between two pieces of crystal. On the far side each drops into an empty place and can let go of its energy as light. How far it drops depends on the crystal, not on the battery. A short fall gives red light and a longer one blue. LED is short for light-emitting diode.",
    meet: [
      ["White lamps", "Most white LEDs hold a blue chip under a yellow coating. The coating turns part of the blue light yellow, and the two together look white."],
      ["Remote controls", "The LED in the nose of a TV remote gives its electrons too short a fall for light we can see. It flashes in infrared, the light past the red end of the rainbow."],
      ["A Nobel Prize", "Red LEDs went on sale in the 1960s. A bright blue one took until the early 1990s, and in 2014 it won Isamu Akasaki, Hiroshi Amano and Shuji Nakamura the Nobel Prize in Physics."],
      ["Giant screens", "Every dot on a stadium screen is a red, a green and a blue LED. From your seat the three blend into one color."],
    ],
    number: ["2.7 V", "About what it takes to light a blue chip. A red one needs 2. An ordinary battery gives 1.5, so by itself it lights neither."],
    wrong: ["The colored plastic makes the color.", "The chip does. Many blue LEDs sit in clear plastic. Where the plastic is tinted, it mostly matches the light that was already there."],
    about: { name: "Light-emitting diode", wiki: "https://en.wikipedia.org/wiki/Light-emitting_diode" }, see: ["color/fluorescence", "optics/additive-color", "photography/photosite", "electricity/diode"],
  },
};
