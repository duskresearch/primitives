import { smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { EVERY, ebb, late, loudness, harp } from "./_minor-triad.mjs";
import { clock, note, plucks, steps, voices } from "./_sound.mjs";
import { ratio } from "./parts.mjs";

// mid: which string sounds between C (0) and G (7): 4 is major, 3 is minor. parts: show the red string in fifths and the middle one in quarters.
const MINOR = { mid: 3, dusk: 1 }, TALL = [-0.05, 0.06, 1.05, 0.81], CLOSE = [-0.05, 0.06, 1.05, 0.79];
export default {
  ask: "How does moving one note turn a bright chord dark?",
  live: true, still: 0.3,
  opening: { mid: 4, dusk: 0, ring: 1, blocks: 1, parts: 0, outer: 0 },
  frame: [-370, -748, 740, 938], tall: [-310, -712, 620, 861],
  title: { set: MINOR, flood: "ebony", room: [0.45, 0, 1.02, 1], tallRoom: [-0.05, 0.05, 1.05, 0.75], frame: [-346, -640, 692, 905], tall: [-290, -622, 580, 790] },
  beats: [
    { say: "This harp has a string for each piano key from C up to G, black and white. Red, amber and blue sound together as a major chord, and most people call it bright.", at: "l", room: [0.4, 0, 1.02, 1], tallRoom: TALL, set: { blocks: 0 }, frame: [-346, -640, 692, 905] },
    { say: "Red to amber is four steps, and amber to blue is three.", at: "bl", tallRoom: TALL, set: {}, frame: [-330, -160, 660, 372], tall: [-282, -606, 564, 780] },
    { say: "Swap the blocks.\nThe middle note\ndrops one string,\nand the chord\nturns dark.", size: "l", at: "r", room: [0.06, 0, 0.68, 1], tallRoom: [-0.05, 0.06, 1.05, 0.7], flood: "ebony", set: MINOR, frame: [-350, -430, 700, 620], tall: [-310, -688, 620, 861] },
    { say: "Look closer at the major chord. The red string also swings in five small parts, and the amber one in four. The parts are nearly the same length, so the two notes blend.", at: "l", tallRoom: CLOSE, set: { parts: 1 }, frame: [-312, -600, 400, 480], tall: [-268, -590, 370, 760] },
    { say: "In the minor chord the amber string is longer, so its parts are longer and swing more slowly. Four of them no longer line up with five of the red ones.", at: "l", tallRoom: CLOSE, flood: "ebony", set: { ...MINOR, parts: 1 }, frame: [-312, -600, 400, 480], tall: [-268, -590, 370, 760] },
    { say: "The outer notes still match, three parts of red to two of blue, so the chord holds together. But the middle note fits the tones inside the lowest string less well. That, and a lifetime of songs, seem to make the dark you hear.", at: "l", room: [0.4, 0, 1.02, 1], tallRoom: [-0.05, 0.06, 1.05, 0.765], flood: "ebony", set: { ...MINOR, outer: 1 }, frame: [-346, -640, 692, 905], tall: [-310, -688, 620, 861] },
  ],
  play: { say: "Switch between major and minor, and find the two strings that never change.", at: "r", flood: "ebony", set: { ...MINOR, outer: 0 }, room: [0.05, 0, 0.66, 1], tallRoom: [-0.03, 0.07, 1.03, 0.76], frame: [-346, -744, 692, 940], tall: [-310, -712, 620, 861] },
  choices: true, buttons: [{ name: "major", label: "Major", from: 7, lasts: 1.6, set: { mid: 4, dusk: 0 }, flood: "ground", says: "Major. The page turns light. Red, amber and blue sound on C, E and G." }, { name: "minor", label: "Minor", from: 7, lasts: 1.6, set: MINOR, flood: "ebony", says: "Minor. The page turns dark. Only the amber note has moved, from E down one string to E flat." }],
  // The C an octave below middle C. The strings are plucked when the drawing plucks them. Where the drawing shows them swinging in parts, those higher tones hold on.
  audioLabel: "Hear the harp",
  audio(ac, out) {
    // each string has its own way out, so that one that stops in the drawing is damped like a string under a hand
    const own = Object.fromEntries([0, 3, 4, 7].map((n) => { const g = ac.createGain(); g.connect(out); return [n, { g, pick: plucks(ac, g) }]; })), pick = (n, o) => own[n].pick(C * ratio(n), { long: 12, ...o });
    const C = note(-21), on = steps(ac), v = voices(ac, out, 4, "pure"); let was = null;
    return {
      update(s, env) {
        const loud = loudness(s), t = clock(ac, env), third = s.mid > 3.5 ? 4 : 3, now = ac.currentTime;
        for (const n in own) own[n].g.gain.setTargetAtTime(loud[n] > 0.05 ? 1 : 0, now, 0.06);
        // the button is pressed while the strings are swinging, so they are heard from there on
        if (was == null) [[0, 0], [third, 1], [7, 2]].forEach(([n, i]) => { if (loud[n] > 0.05) pick(n, { when: now + 0.03 + late(i), loud: 0.8 * loud[n] * ebb(i, t) }); });
        // the middle string that takes over is plucked at once
        else if (was !== third) pick(third, { when: now + 0.05, loud: 0.8 * (1 - s.parts) }); was = third;
        [[0, 0], [third, 1], [7, 2]].forEach(([n, i]) => on("string" + i, (t - late(i)) / EVERY, 1 / EVERY, (when) => { if (loud[n] > 0.05) pick(n, { when, loud: 0.8 * loud[n] }); }));
        v.set(0, C * 5, 0.5 * s.parts); v.set(1, C * ratio(third) * 4, 0.5 * s.parts * loud.amber); v.set(2, C * 3, 0.4 * s.outer); v.set(3, C * ratio(7) * 2, 0.4 * s.outer);
      },
      stop: v.stop,
    };
  },
  thumb: 0, strip: [1, 2, 3, 5],
  draw(g, s, env) {
    const dusk = smooth(s.dusk); g.flood(mix(env.look.ground, env.look.ebony, dusk));
    harp(g, env.look, { ...s, dusk, t: env.t });
  },
  notes: {
    answer: "A major chord stacks four steps and then three. A minor chord swaps them: three steps, then four. The outer notes stay and only the middle one drops, by one step. There it fits the higher tones already inside the lowest note less well. That, and a lifetime of songs that use it, seem to make the chord sound dark.",
    meet: [["The guitar", "To turn E major into E minor, lift one finger. One string drops by one step and the other five stay the same."], ["Beethoven's Fifth", "It opens in C minor and ends in C major. Its home chord has changed by one note, moved up one step."], ["Old church music", "Many pieces in minor end on a major chord. Musicians call the raised middle note a Picardy third."], ["Papua New Guinea", "In 2019 researchers [played major and minor music](https://doi.org/10.1371/journal.pone.0269597) in remote villages. Among people who had heard the least Western music, there was no clear sign that major felt happier. Much of the mood seems to be learned."]],
    number: ["10:12:15", "Tune a minor chord until it is perfectly smooth, and its three strings swing 10, 12 and 15 times in the same moment. For a major chord the counts are 4, 5 and 6."],
    wrong: ["Minor means sad.", "Plenty of fast dances and party songs are in a minor key. The mood also comes from speed, rhythm and the songs you grew up with."],
    about: { name: "Minor chord", wiki: "https://en.wikipedia.org/wiki/Minor_chord" }, see: ["music/major-triad", "music/harmonics", "music/beats", "music/circle-of-fifths"],
  },
};
