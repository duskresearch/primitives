// The hole where the nerve leaves the eye. The reader loses a moon in it first, then goes in to find where its light went.
// The star, the moon, the wall and the test all share one scale: 300 units are 15.4 degrees of sight.
import { clamp, lerp, smooth } from "../../engine/math.mjs";
import { BALL, HOLE, LOST, MOON, SHARP, losing, moon, pair, sky, star, wall, water } from "./_blind-spot.mjs";

const GONE = { sink: 1, wires: 1, tilt: 1, lit: 1, beam: 0 }; // the cut wall, out of sight below the page

export default {
  ask: "Why do you never notice the hole in your sight?",
  live: true, still: 3,
  opening: { sink: 0, sea: 0, land: 0, wires: 0, tilt: 0, beam: -90, lit: 0, lines: 0, fill: 0, two: 0, mx: 300 },
  frame: [-395, -214, 790, 493], tall: [-196, -330, 392, 600],
  title: { room: [0, 0, 1, 1], frame: [-1130, -480, 1500, 940], tall: [-330, -420, 660, 800] },
  beats: [
    { say: "Close your left eye and look at the star with your right. Keep looking at it and come slowly closer. At one distance, the moon disappears.", at: "bl", room: [0, 0, 1, 1], set: { sink: 1, sea: 1 } },
    { say: "This is the back wall of that eye, seen through the pupil. The star's light lands on the spot that sees best. The moon's light lands on the pale disc.", at: "l", set: { land: 1 }, frame: [-600, -590, 1190, 1150], tall: [-330, -420, 660, 800] },
    { say: "Cells that catch light cover this wall. What they catch travels along thin wires, and every wire runs to that disc.", at: "l", room: [0, 0, 1, 1], set: { wires: 1 }, frame: [-1130, -480, 1500, 940], tall: [-250, -330, 500, 640] },
    { say: "Cut the wall open there. Light comes from above and has to pass the wires first, because they lie on top of the cells that catch it.", at: "bl", room: [0, 0, 1, 1], set: { wires: 1, tilt: 1, lit: 1 }, frame: [-138, -114, 450, 281], tall: [30, -140, 240, 330] },
    { say: "The only way out of the eye is through its wall. About a million wires dive out here as one bundle, the optic nerve. There is no room for cells, so nothing catches the moon.", at: "br", room: [0, 0, 1, 1], set: { wires: 1, tilt: 1, lit: 1, beam: 0 }, frame: [40, -100, 369, 231], tall: [50, -120, 200, 280] },
    { say: "Now put stripes behind the moon. Look at the star with your right eye and come closer again. The moon goes, and you see stripes there that no cell has caught.", at: "bl", room: [0, 0, 1, 1], set: { ...GONE, sea: 1, lines: 1 }, frame: [-395, -214, 790, 493], tall: [-196, -330, 392, 600] },
    { say: "Your brain fills the hole\nwith whatever lies around it.", size: "l", at: "bl", room: [0, 0, 1, 1], set: { ...GONE, sea: 1, lines: 1, fill: 1 }, frame: [-50, -52, 400, 250], tall: [40, -110, 220, 300] },
    { say: "With both eyes open, the brain does not even have to guess. Each nerve leaves on the side near the nose, so what one eye loses in its hole, the other eye sees.", at: "l", set: { ...GONE, two: 1, mx: LOST }, frame: [-560, -78, 800, 760], tall: [-500, -80, 700, 800] },
  ],
  play: { say: "Move the moon until one eye loses it. Then try to hide it from both eyes at once.", at: "l", set: { ...GONE, two: 1, mx: 80 } },
  handles: [{ key: "mx", min: -250, max: 250, label: "Position of the moon, left and right of the star", value: (s) => { const [a, b] = losing(s.mx); return `The moon is ${Math.abs(s.mx) < 8 ? "under" : s.mx < 0 ? "left of" : "right of"} the star, and ${a && b ? "both eyes have" : a ? "the left eye has" : b ? "the right eye has" : ""}${a || b ? " lost it" : "both eyes see it"}`; }, from: 9, at: (s) => [SHARP[0] + s.mx, MOON[1]] }],
  thumb: 2, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, t, view } = env, land = smooth(s.land), down = (view[3] + lerp(780, 320, smooth(s.tilt))) * smooth(clamp(s.sink * 1.2));
    // the star and the moon hang behind the wall, until their light lands on it
    const lamps = () => { const a = clamp(s.sink * 4 + (s.land > 0 ? s.land : 1)); star(g, look, SHARP, { a, k: lerp(1, 1.35, s.two) }); moon(g, look, [SHARP[0] + s.mx, lerp(MOON[1], HOLE[1], land)], lerp(BALL, 21, s.two), a, clamp(s.fill * 2 - s.two * 1.2)); }, front = s.land > 0 || s.two > 0;
    sky(g, look, { sea: s.sea, lines: s.lines, fill: s.fill }, view);
    if (!front && s.sink > 0) lamps();
    if (s.sink < 1) g.with({ at: [0, down] }, () => { const v = g.env.view; g.env.view = [v[0], v[1] - down, v[2], v[3] - down]; wall(g, look, { t, wires: s.wires, tilt: s.tilt, beam: s.beam, lit: s.lit * (1 - smooth(clamp(s.sink * 5))), dim: land * (1 - s.wires) }); g.env.view = v; });
    water(g, look, { sea: s.sea, t, view });
    if (s.two > 0) pair(g, look, { mx: s.mx, up: clamp(s.two * 1.9), arrive: clamp(s.two * 3 - 2) });
    if (front) lamps();
  },
  notes: {
    answer: "All the wires of the eye leave through one hole in its back wall, and no cells that catch light fit there. You never notice, because the two holes sit in different places, so each eye sees what the other loses. With one eye closed, the brain fills the spot with whatever lies around it.",
    meet: [
      ["At the eye doctor", "The doctor looks through your pupil at this same wall, and sees arteries, veins and the end of a nerve without making a single cut."],
      ["Glaucoma", "This disease usually kills the wires little by little, and blind patches grow. The brain fills those in too, so many people notice nothing until a test finds them."],
      ["Octopuses", "An octopus has an eye much like ours, with its wires behind the cells that catch light. They never have to pass through, so it has no blind spot."],
      ["A king's party trick", "Edme Mariotte found the blind spot in the 1660s. King Charles II of England is said to have used it to make his courtiers' heads disappear."],
    ],
    number: ["10 Moons", "The full Moon looks about half a degree wide, and the blind spot is more than five degrees wide. Ten full Moons in a row would fit inside it."],
    wrong: ["If there were a hole in my sight, I would see a dark spot.", "Dark is something the eye reports. The hole reports nothing at all, and the brain fills it with what is around it."],
    about: { name: "Blind spot (vision)", wiki: "https://en.wikipedia.org/wiki/Blind_spot_(vision)" }, see: ["optics/eye", "optics/cone-cells"],
  },
};
