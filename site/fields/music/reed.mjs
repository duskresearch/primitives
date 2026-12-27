import { clamp, lerp, mod, part, rad, smooth } from "../../engine/math.mjs";
import { AX, BREATH, REST, blendOf, cut, endOf, fall, hertzOf, lay, lens, lensTail, pool, solid, swingAt, thick } from "./_reed.mjs";
import { voices } from "./_sound.mjs";

// The clarinet lies along x. On a phone the page is flipped over its diagonal, so the tube runs down the screen and the light still comes from the upper left.
const flip = (p, env) => (env.tall ? [p[1], p[0]] : p), RATE = 0.4, LENS = { at: [38, 64], r: 47, k: 8.7, from: [2.9, -0.5] }, LENS_TALL = { ...LENS, at: [62, 78], r: 50 };
const TUBE = [-26, -46, 372, 180], TUBE_TALL = [-44, -14, 176, 336], WIDE = [0, 0.13, 1, 0.99];
const NOTES = ["D", "E", "F sharp", "G", "A", "B", "C sharp"], RISE = [36, 30, 24.5, 24.5, 24.5, 24.5, 24.5]; // the notes a B flat clarinet sounds, and how high each lifted pad stands

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "How can a strip of cane turn a steady breath into a note?",
  live: true, still: 0.35,
  opening: { yaw: 0, pitch: 0, roll: 90, tilt: 0, saw: 0, at: 0.12, run: 0, blow: 0, push: 0, lens: 0, holes: 0, count: 0, out: 0, hum: 0 },
  frame: [-16, -44, 112, 64], tall: [-46, -10, 66, 104],
  title: { set: { hum: 1, yaw: 14, pitch: 14, roll: 100, tilt: 26 }, frame: [1, -43, 78, 61], tall: [-42, -8, 62, 86] },
  beats: [
    { say: "The sound of a clarinet starts at its reed, a strip of cane, tied on here with cord, the old way. The scraped end is about as thin as a sheet of paper.", at: "bl", set: { hum: 1, roll: 104, yaw: 8, pitch: 4 }, frame: [-6, -26, 74, 30], tall: [-32, -5, 40, 62] },
    { say: "Cut it in half, from the tip to the tube. The reed lies under an opening and leaves a gap about a millimeter wide.", at: "bl", set: { saw: 1 }, frame: [-10, -34, 96, 44], tall: [-34, -8, 52, 84] },
    { say: "Blow, and breath pours in through the gap. The same breath pushes on the reed, trying to shut it like a door.", at: "bl", set: { saw: 1, blow: 1, push: 1, at: 0.25 }, frame: [-13, -6.8, 27, 13.4], tall: [-7.5, -8.5, 15, 23] },
    { say: "Air packed inside pushes back and holds the door open. When that air thins out, the breath wins and the door shuts.", at: "bl", set: { saw: 1, blow: 1, push: 1, at: 0.75 } },
    { say: "Follow the packed air, in red. It runs down the tube, drawn here at half its length, toward the open end.", at: "br", room: WIDE, set: { saw: 1, blow: 1, out: 1, lens: 1, at: 0.17 }, frame: TUBE, tall: TUBE_TALL },
    { say: "There it spills out into the room. With nothing ahead to hold it, the air behind it thins out too, and that loss runs back up the tube.", at: "bl", set: { saw: 1, blow: 1, out: 1, at: 0.31 }, frame: [196, -56, 156, 80], tall: [-56, 206, 88, 142] },
    { say: "When the loss reaches the reed, nothing holds the door, and the breath shuts it.", at: "r", room: [0, 0.12, 0.78, 1], set: { saw: 1, blow: 1, out: 1, lens: 1, at: 0.525 }, frame: [-26, -40, 170, 158], tall: [-36, -14, 166, 200] },
    { say: "Behind the shut door the tube runs short of air, in blue. The room refills it from the open end. When that reaches the reed, the door opens again.", at: "br", room: WIDE, set: { saw: 1, blow: 1, out: 1, lens: 1, at: 0.87 }, frame: TUBE, tall: TUBE_TALL },
    { say: "Down and back, twice, and the door has opened and shut once.", size: "l", at: "br", room: WIDE, set: { saw: 1, blow: 1, out: 1, lens: 1, run: 1, count: 1 } },
    { say: "How often the door opens and shuts is the note you hear. Lift a pad and the air spills out sooner. Each trip is shorter, so the door moves faster and the note is higher.", at: "br", room: WIDE, set: { saw: 1, blow: 1, out: 1, lens: 1, run: 1, holes: 4, count: 1 } },
  ],
  play: { say: "Each pad you open is one step up a scale. Turn the sound on and go from two open pads to one, then none. That is Three Blind Mice.", at: "br", room: WIDE, set: { holes: 2, count: 1 } },
  handles: [{ key: "holes", min: 0, max: 6, step: 1, label: "How many pads are open", from: 11, at: (s, env) => { const h = clamp(s.holes, 0, 6), i = Math.min(5, Math.floor(h)); return flip([lerp(endOf(i), endOf(i + 1), h - i), AX - lerp(RISE[i], RISE[i + 1], h - i)], env); }, value: (s) => { const n = Math.round(clamp(s.holes, 0, 6)); return `${n} of 6 pads open, the note ${NOTES[n]}. The reed opens and shuts ${Math.round(hertzOf(n))} times a second.`; } }],
  audioLabel: "Hear the clarinet",
  // The note is heard while the clarinet is played. While the drawing holds one moment still, it is silent.
  audio(ac, out) { const v = voices(ac, out, 1, "reed"); return { update(s) { v.set(0, hertzOf(Math.round(clamp(s.holes, 0, 6))), 0.75 * Math.max(s.hum, s.run)); }, stop: v.stop }; },
  draw(g, s, env) {
    const { look, t, tall } = env, n = Math.round(clamp(s.holes, 0, 6)), end = endOf(n), L = tall ? LENS_TALL : LENS, near = smooth(part(s.lens, 0.4, 1)), glass = { ...L, at: [L.at[0], L.at[1] + 160 * (1 - near)], from: [L.from[0] - 60 * (1 - near), L.from[1]], a: near > 0 ? 1 : 0, tie: smooth(part(near, 0.7, 1)) }, m = blendOf(REST, blendOf(swingAt(s.at), swingAt(t * RATE * 2 ** ([0, 2, 4, 5, 7, 9, 11][n] / 12), end), smooth(s.run)), s.blow);
    const settle = 1 - smooth(part(s.saw, 0, 0.5)), front = lerp(-14, 330, part(s.saw, 0.5, 1) ** 1.6), o = { holes: s.holes, blow: s.blow, t };
    const page = (fn) => (tall ? g.with({ rot: Math.PI / 2, scale: [1, -1] }, fn) : fn());
    // The camera moves its middle evenly while it zooms, which would push the reed off the page halfway out. The drawing steps aside to stay in view.
    const [dx, dy, ratio] = tall ? [44, 197, 13.6] : [160, 38.6, 12.8], step = s.out - (ratio ** s.out - 1) / (ratio - 1);
    g.with({ at: [dx * step, dy * step] }, () => page(() => g.with({ at: [40, AX] }, () => g.with({ rot: rad((tall ? -1 : 1) * s.tilt * settle) }, () => g.with({ at: [-40, -AX] }, () => {
      if (s.saw > 0.5) {
        const bare = () => { cut(g, look, m, o); if (s.push > 0) pushes(g, look, m, s.push); };
        lensTail(g, look, glass); pool(g, look, s.blow); fall(g, look, smooth(part(s.saw, 0.5, 0.9)));
        if (front < 320) g.with({ clip: [[-90, -90], [front, -90], [front, 90], [-90, 90]] }, bare); else bare();
      }
      const whole = () => solid(g, look, { yaw: s.yaw * settle, pitch: s.pitch * settle, roll: s.roll * settle, flip: tall });
      if (s.saw <= 0.5) whole(); else if (front < 320) g.with({ clip: [[front, -90], [900, -90], [900, 90], [front, 90]] }, whole);
      lens(g, look, glass, () => { pool(g, look, s.blow); fall(g, look); cut(g, look, m, { ...o, lens: 1 }); });
    })))));
    if (s.count > 0) { const at = tall ? [LENS_TALL.at[1], LENS_TALL.at[0] + LENS_TALL.r + 40 * g.px] : [LENS.at[0] + LENS.r + 10, LENS.at[1] - 14 * g.px], o = { alpha: s.count, anchor: tall ? "middle" : "start" };
      g.label(`${Math.round(hertzOf(n))}`, at, { ...o, size: tall ? 46 : 76, serif: true }).label("times a second", [at[0], at[1] + (tall ? 38 : 64) * g.px], { ...o, size: tall ? 14 : 17 }); }
  },
  notes: {
    answer: "Breath pushes the reed shut. Air packed inside the tube pushes it back open. Each time the reed opens, packed air runs down the tube, spills out at the end, and the loss runs back and lets the reed shut. The length of the tube times each trip, so the reed opens and shuts at a steady rate, and that is the note.",
    meet: [
      ["Oboes and bassoons", "Two strips of cane are tied face to face, and each is the other one's door."],
      ["Your voice", "Two folds in your throat open and shut too, usually more than a hundred times a second while you talk. There, breath pushes the door open, and the folds set their own rate."],
      ["Harmonicas", "Each brass reed swings at its own rate, with no tube to time it. That is why a harmonica needs a separate reed for nearly every note."],
      ["A blade of grass", "Stretch one between your thumbs and blow. The grass is the reed and your thumbs are the mouthpiece."],
    ],
    number: ["147", "Times a second the reed opens and shuts for the lowest note of an ordinary B flat clarinet."],
    wrong: ["The reed makes the note, and the tube only makes it louder.", "The reed is a door. The tube tells it when to open and shut, which is why opening holes in the tube changes the note while the reed stays the same."],
    about: { name: "Reed (mouthpiece)", wiki: "https://en.wikipedia.org/wiki/Reed_(mouthpiece)" }, see: ["music/standing-wave", "language/voicing", "body/heart-valves"],
  },
};
/** The two pushes on the reed, breath from below and air from inside, drawn to one scale. */
function pushes(g, look, m, k) {
  const x = 8.6, shut = 1 - m.open, top = lay(x) * shut, L = (2.7 / BREATH) * smooth(part(k, 0.2, 1)), p = m.p(4), a = [x, top + thick(x) + 0.12], c = look.ink;
  const shove = (from, to, long) => long > 0.25 && g.arrow(from, to, { stroke: c, thick: 0.42 * clamp(long / 2) });
  shove([x, a[1] + BREATH * L], a, BREATH * L); shove([x, top - 0.1 - p * L], [x, top - 0.1], p * L);
}
