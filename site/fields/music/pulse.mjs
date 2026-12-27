import { rider, scene, setSpeed, sound } from "./_pulse.mjs";

const WIDE = { frame: [-436, -322, 526, 338], tall: [-166, -338, 246, 350] }, ROOM = { room: [0, 0.07, 1, 0.99], tallRoom: [-0.04, 0.08, 1.04, 0.86] };
export default {
  ask: "How can a song slow down and still be the same song?",
  live: true, still: 3.86,
  opening: { bpm: 120, shift: 40, free: 0, tune: 0, spans: 0, open: 0, forces: 0, rider: 0, hold: 0, gap: 35, pair: 0, miss: 0 },
  ...WIDE,
  title: { set: { tune: 1 }, frame: [-90, -336, 180, 252], tall: [-124, -338, 206, 350], room: [0.58, 0, 1, 1], tallRoom: [-0.04, 0.08, 1.04, 0.84], at: "bl" },
  beats: [
    { say: "The arm of a metronome swings from side to side and ticks once on the way over and once on the way back. Here, each tick leaves a red bead on a string that moves at a steady speed.", at: "l", set: {}, ...ROOM },
    { say: "The gaps all match, and that steady beat is the pulse.", at: "l", set: { spans: 1 }, frame: [-190, -255, 250, 150], room: [0, 0.07, 1, 0.99], tall: [-130, -300, 170, 230] },
    { say: "Slide the small weight up and the arm swings slower. The marks count beats in a minute. At 60 there are half as many as at 120, so the gaps are twice as wide.", at: "l", set: { bpm: 60 }, ...WIDE, ...ROOM },
    { say: "A heavy weight hides below the pivot and pulls the arm upright. The small one on top pulls the other way. The higher it sits, the more it slows the swing.", at: "r", set: { bpm: 60, open: 1, forces: 1 }, frame: [-90, -215, 180, 215], tall: [-80, -240, 160, 240] },
    { say: "Now stand a tune on the pulse. The blue beads are the first line of Ode to Joy. A higher bead is a higher note. Most of them land on a beat.", at: "l", set: { tune: 1 }, ...WIDE, ...ROOM },
    { say: "At the end of the line, one blue note falls between two beats, and no note starts on two of the beats. The pulse carries on beneath them, and you still feel it.", at: "bl", set: { tune: 1, hold: 1, miss: 1 }, frame: [-836, -326, 330, 146], tall: [-750, -372, 140, 190] },
    { say: "Half the speed, twice the gaps, the same pattern. The pattern is the song.", size: "l", at: "bl", set: { tune: 1, hold: 1, gap: 70, pair: 1 }, frame: [-836, -310, 330, 214], tall: [-764, -366, 236, 300], room: [0, 0.1, 1, 0.7] },
  ],
  play: { say: "Slide the brass pointer and try to make the tune lose its shape. All its gaps change together, so it never does.", at: "l", set: { tune: 1, hold: 0, pair: 0, gap: 70, free: 1, rider: 1 }, ...WIDE, ...ROOM },
  handles: [{ key: "bpm", min: 40, max: 200, step: 1, label: "Beats in a minute", from: 8, value: (s) => `${Math.round(s.bpm)} beats a minute, one every ${+(60 / s.bpm).toFixed(2)} seconds`, at: (s) => rider(s.bpm), drag: setSpeed }],
  audioLabel: "Hear the ticks", audio: sound,
  thumb: 0, strip: [1, 3, 6, 7],
  draw(g, s, env) { scene(g, env.look, env, s); },
  notes: {
    answer: "A pulse is a steady beat, with equal times between one beat and the next. A tune is a pattern measured against it. When the pulse slows, every gap in the tune stretches by the same share. The pattern stays as it was, so you still know the song.",
    meet: [["Walking", "Your steps are a pulse too. Most people take about 100 to 120 steps a minute, close to the speed of a march."], ["A conductor", "The baton draws the pulse in the air, so that eighty players agree on where the next beat falls."], ["A crowd clapping along", "Nobody waits to hear the clap before joining in. Each person guesses when the next beat is due, and the guesses agree."], ["Dance music", "A DJ matches the speed of two records, then lines up their beats, so one song can slide into the next."]],
    number: ["120", "Beats in a minute, two every second. It is a common speed for marches and for dance music."],
    wrong: ["Music needs a drum to have a pulse.", "A drum is one way to mark it. In most songs for one voice the notes start on the beat often enough that you can tap your foot anyway, straight through the gaps."],
    about: { name: "Pulse", wiki: "https://en.wikipedia.org/wiki/Pulse_(music)" }, see: ["music/meter", "music/syncopation", "music/polyrhythm"],
  },
};
