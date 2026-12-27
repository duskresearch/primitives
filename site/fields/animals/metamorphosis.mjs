import { clamp, lerp, part, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { creature, dayOf, twig } from "./_metamorphosis.mjs";

// One painted lady on one twig, drawn at 1 unit to the millimeter. A single number, the clock, runs it from caterpillar to butterfly, and the sun crosses the page as it does.
const REACH = 29, MID = 62, sunX = (c, tall) => (c < MID ? lerp(-REACH, 2, c / MID) : lerp(2, REACH, (c - MID) / (100 - MID))) * (tall ? 0.94 : 1), clockAt = (x, tall) => { const v = x / (tall ? 0.94 : 1); return v < 2 ? (MID * (v + REACH)) / (REACH + 2) : MID + ((100 - MID) * (v - 2)) / (REACH - 2); };
const sunAt = (s, tall) => { const x = sunX(s.clock, tall); return [x, lerp(13, (tall ? 81 : 46) + (tall ? -1 : 4) * (x / REACH) ** 2, s.low) + 120 * (1 - s.sun)]; };
const dayName = (c) => { const d = dayOf(c); return d < -0.05 ? `${Math.max(1, Math.round(-d))} day${Math.round(-d) > 1 ? "s" : ""} before` : `Day ${Math.min(16, Math.max(1, Math.ceil(d)))}`; };
const dayMark = (c) => { const d = dayOf(c); return d < -0.05 ? `Day −${Math.max(1, Math.round(-d))}` : dayName(c); };
const stage = (c) => (c < 10 ? "A caterpillar, with small red pads folded behind its head" : c < 31 ? "The caterpillar hangs head down from the twig" : c < 42 ? "The old skin is pushed up, and the red pads spread over the new case" : c < 61 ? "Muscles come apart into crumbs, and the red wings grow" : c < 72 ? "The wings, legs and eyes are formed. The blue tubes are where they were" : c < 84 ? "The wings take on their colors, and the case turns clear" : c < 91 ? "The butterfly climbs out with crumpled wings" : "The wings are pumped flat");

export default {
  ask: "How does a caterpillar turn into a butterfly?",
  live: true, still: 0.8,
  opening: { clock: 62, open: 0, sun: 0, low: 0, near: 0 },
  frame: [-17, -6, 36, 35], tall: [-15, -6, 30, 36],
  title: { set: { sun: 1 }, frame: [-15, -5.5, 34, 33], tall: [-14, -5, 30, 34], room: [0.5, 0, 1.02, 1], tallRoom: [0, 0, 1, 0.8], at: "l" },
  beats: [
    { say: "Go back eleven days. It was a caterpillar that ate all day.", at: "bl", set: { clock: 3 }, frame: [-52, -14, 57, 27], tall: [-48.5, -15.5, 33, 31] },
    { say: "Inside are a long gut and the muscles it crawls with. Near the head lie a few small folded pads, in red, with no work to do yet.", at: "br", set: { clock: 3, open: 1 }, frame: [-45, -4.5, 28, 15], tall: [-45, -9, 19.5, 23.5] },
    { say: "When it is full grown it hangs head down from a pad of silk, and its skin splits near the head. It wriggles the old skin up and off, and under it is a case, the chrysalis.", at: "r", set: { clock: 36.5 }, frame: [-17, -5, 34, 34], tall: [-14, -5, 28, 38] },
    { say: "The two big red pads were its wings, folded small.", size: "l", at: "l", set: { clock: 45.5, open: 1 }, frame: [-11, 3, 22, 22], tall: [-9.5, 0, 19, 26] },
    { say: "Now much of the old body is taken apart. The muscles it crawled with break into crumbs, and the red parts grow on them.", at: "r", set: { clock: 51.5, open: 1 }, frame: [-6.5, 1.5, 13.5, 12], tall: [-6.5, 0, 13, 15.5] },
    { say: "The breathing tubes, in blue, are in place on the first day and hardly change. The long gut stays too, but shrinks to a short one.", at: "l", set: { clock: 62, open: 1 }, frame: [-13, -4, 26, 30], tall: [-11, -4, 22, 31] },
    { say: "Near the end the wings take on their colors, and the case turns as clear as glass.", at: "r", set: { clock: 82.5 }, frame: [-9, 5, 19, 19], tall: [-8.5, 2, 17, 23] },
    { say: "It splits the case and climbs out with its wings small and crumpled. Then it pumps blood into them until they are flat.", at: "l", set: { clock: 92 }, frame: [-21, -5, 42, 49], tall: [-16, -4, 32, 49] },
    { say: "The caterpillar carried the start of these wings from before it hatched. Once it was full grown, it took much of its own body apart to feed them.", at: "r", set: { clock: 100, sun: 1, low: 1 }, frame: [-34, -7, 68, 66], tall: [-32.5, -8, 65, 100] },
  ],
  play: { say: "Move the sun to run the days forward and back. Follow a big red pad to the finished wing, and find the part that hardly changes.", at: "r", set: { clock: 56, open: 1, sun: 1, low: 1, near: 1 }, frame: [-44, -7, 77, 66], tall: [-40, -8, 71, 101], room: [0, 0, 0.65, 1] },
  handles: [{ key: "clock", min: 0, max: 100, label: "Time, from caterpillar to butterfly", from: 10, at: (s, env) => sunAt(s, env.tall), drag: (p, s, env) => clamp(clockAt(p[0], env.tall), 0, 100), value: (s) => `${dayName(s.clock)}${dayOf(s.clock) < -0.05 ? " it is a chrysalis" : ""}. ${stage(s.clock)}` }],
  thumb: 9, strip: [1, 4, 6, 9],
  draw(g, s, env) {
    const { look, t, tall, hands } = env, sun = sunAt(s, tall), R = lerp(15, 9.5, s.low);
    if (s.sun > 0.01) { g.circle(sun, R, { fill: look.ember }); if (hands) g.label(dayMark(s.clock), [sun[0], sun[1] + R * 0.55], { size: 17, color: look.bone, halo: false }); }
    const sway = 0.018 * Math.sin(t * 1.1) * part(s.clock, 12, 24) * (1 - part(s.clock, 82, 86));
    // in the reader's hands the page comes closer while there is only a small chrysalis to see
    const close = 1 + s.near * (tall ? 1.65 : 0.62) * smooth(part(s.clock, 12, 38)) * (1 - smooth(part(s.clock, 80, 91)));
    g.with({ scale: close }, () => { twig(g, look, part(s.clock, 4, 11)); g.with({ rot: sway }, () => creature(g, look, s.clock, { open: s.open, t, lit: smooth(s.sun) * (1 - s.low) * (1 - smooth(Math.abs(s.clock - 62) / 12)) })); });
  },
  notes: {
    answer: "It is built up from parts it already had. A caterpillar carries small groups of cells that will become wings, legs and eyes. In the chrysalis much of the old body is broken down, and those groups feed on it and grow into the new one. The whole change is called metamorphosis.",
    meet: [["Inside a scanner", "In 2013 scientists [scanned living painted ladies](https://doi.org/10.1098/rsif.2013.0304) again and again as they changed. The breathing tubes were in place twelve hours after the chrysalis formed, and the gut had its new shape by the seventh day."], ["A windowsill", "Painted ladies are the butterflies many schools raise from a jar. Indoors in warm weather the chrysalis often opens after a week or two."], ["Red drops", "A new butterfly lets go of a few drops of red or brown liquid. It is waste from the days in the case, and it is harmless."], ["Flies, bees and beetles", "Most kinds of insects do this. A maggot, a grub and a caterpillar are all the same step in the story."]],
    number: ["35,000", "Cells in one wing pad of a fruit fly by the time the maggot is full grown. The pad began with about 30. It becomes the wing and a good part of the back."],
    wrong: ["Inside the chrysalis the caterpillar turns to soup.", "Only partly. Many tissues do break down, but the breathing tubes, part of the nerves and the pads that become the wings hold together all the way through."],
    about: { name: "Metamorphosis", wiki: "https://en.wikipedia.org/wiki/Metamorphosis" }, see: ["cells/cell-division", "cells/enzyme", "animals/honeycomb", "cells/mutation"],
  },
};
