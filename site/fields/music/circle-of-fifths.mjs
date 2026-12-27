import { TAU, clamp } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import LOOK from "./look.mjs";
import { PACE, STONE, board, home, settle, spot, tune } from "./_circle-of-fifths.mjs";
import { clock, note, plucks, steps } from "./_sound.mjs";

/** A phone is tall and narrow, so there the board is seen from a little higher. */
const lay = (g, s, env) => space(g, { yaw: 0, pitch: env?.tall ? s.pitch + (84 - s.pitch) * 0.45 : s.pitch });
/** The key inside the frame, by its usual name, and how many black notes it has. */
const KEYS = ["C", "D flat", "D", "E flat", "E", "F", "F sharp", "G", "A flat", "A", "B flat", "B"], BLACK = [0, 5, 2, 3, 4, 1, 5, 1, 4, 3, 2, 5];
export default {
  live: true, still: 3.62,
  ask: "Why does the circle of fifths go C, G, D, A instead of C, D, E, F?",
  opening: { fold: 0, laid: 0, short: 0, hop: 0, frame: 0, turn: 0, pitch: 62, song: 1 },
  frame: [-262, -250, 524, 500], tall: [-198, -282, 396, 500],
  title: { set: { fold: 1, laid: 12, frame: 1, pitch: 46, song: 5 }, frame: [-250, -196, 500, 396], tall: [-95, -222, 285, 420], room: [0.3, 0.02, 1.08, 0.94], at: "bl" },
  beats: [
    { say: "Here are the twelve notes of a piano in a ring, white keys and black keys. They climb in small steps, and after B comes C again.", at: "l", set: {} },
    { say: "Start on C and count seven places, to G. No other jump to a new note sounds as smooth. G is the fifth white key, so the jump is called a fifth.", at: "l", set: { hop: 1, laid: 1, pitch: 54, song: 2 } },
    { say: "Many jumps go home too soon. Jump by four, in amber, and you are back at C in three. Jump by three, in blue, and you are back in four. Most notes never get a turn.", at: "l", set: { short: 1, pitch: 74, song: 3 } },
    { say: "Now jump by seven. No number bigger than one divides both seven and twelve, so each jump lands on a new note until all twelve are used. Then the string is home.", at: "r", set: { laid: 12, pitch: 82, song: 4 } },
    { say: "Pull the tangle open, and each jump of seven is one step.", size: "l", at: "r", set: { laid: 12, fold: 1, pitch: 74, song: 4 } },
    { say: "This is the circle of fifths. All seven white keys now stand side by side.", at: "r", set: { laid: 12, fold: 1, pitch: 50, song: 5 }, frame: [-90, -176, 376, 330], tall: [-95, -200, 285, 380] },
    { say: "Put a frame around them. That is the key of C, the seven notes a song in C is mostly made from.", at: "r", set: { laid: 12, fold: 1, frame: 1, pitch: 56, song: 5 }, frame: [-262, -250, 524, 500], tall: [-198, -282, 396, 500] },
    { say: "Turn the frame by one place. A black note, F sharp, comes in at one end. A white note, F, drops out at the other. The other six stay. This is the key of G.", at: "l", set: { laid: 12, fold: 1, frame: 1, turn: 1, pitch: 48, song: 5 }, frame: [-262, -180, 300, 306], tall: [-256, -196, 300, 340] },
    { say: "A scale puts notes in order of pitch. This ring puts each key beside its closest relatives, so a song can step next door and change only one note.", at: "r", set: { laid: 12, fold: 1, frame: 1, turn: 1, pitch: 66, song: 5 }, frame: [-262, -250, 524, 500], tall: [-198, -282, 396, 500] },
  ],
  play: { say: "Turn the frame by its red stone. Three keys hold all five black notes. Find them.", at: "r", set: { turn: 0 } },
  handles: [{ key: "turn", min: -12, max: 12, step: 0.01, label: "Turn of the frame, in places around the ring", from: 10, value: (s) => { const h = home(s.turn), b = BLACK[h]; return `The key of ${KEYS[h]}, with ${b === 0 ? "no black notes" : b === 1 ? "one black note" : `${b} black notes`}`; }, at: (s, env) => lay({ look: LOOK }, s, env).p(spot(settle(s.turn), STONE, 34)),
    drag: (p, s, env) => { const w = lay({ look: LOOK }, s, env), o = w.p([0, 0, 34]), v = (Math.atan2(p[0] - o[0], -(p[1] - o[1]) / w.eye[2]) / TAU) * 12; return clamp(v + 12 * Math.round((s.turn - v) / 12), -12, 12); } }],
  audioLabel: "Hear the notes",
  audio(ac, out) {
    const pick = plucks(ac, out), on = steps(ac);
    return { update(s, env) { const { list, loud } = tune({ ...s, turn: settle(s.turn) }); if (loud > 0.1) on("note", clock(ac, env) / PACE, 1 / PACE, (when, k) => list[k % list.length].forEach((n) => pick(note(n - 9), { when, loud: 0.62 * loud, long: 2.2 }))); }, stop() {} };
  },
  thumb: 0, strip: [1, 4, 5, 8],
  draw(g, s, env) { const { look } = env, w = lay(g, s, env); board(w, look, { ...s, turn: settle(s.turn), t: env.t }); w.done(); },
  notes: {
    answer: "The circle of fifths follows one jump, seven piano keys up, which is the smoothest jump to a new note. Repeat it and you pass every one of the twelve notes before you come home. In that order, keys that stand next to each other share six of their seven notes, so the ring shows which keys sound close.",
    meet: [["Sharps and flats on a page", "Each step clockwise from C adds one sharp at the start of the line of music. Each step the other way adds one flat."], ["Songs that lift at the end", "Many songs jump up one or two piano keys for the last chorus. On the ring that is five places away, or two. Five notes change, or two, and you feel the lift."], ["Jazz endings", "D minor, G, C is one of the most used chord patterns in jazz. Its roots walk the ring backward, one step at a time."], ["Tuning a violin", "Its four strings are G, D, A and E, four neighbors on the ring. Players tune each pair until the fifth is smooth."]],
    number: ["6 of 7", "How many notes two next-door keys share. Keys straight across the ring, such as C and F sharp, share only two."],
    about: { name: "Circle of fifths", wiki: "https://en.wikipedia.org/wiki/Circle_of_fifths" }, see: ["music/equal-temperament", "music/consonance", "music/major-triad"],
  },
};
