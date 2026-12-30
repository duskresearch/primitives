// One mouth shape, two sounds. The difference is in the throat: two folds, apart or together.
// The head faces right here, so world x is minus the head's own x. FOLDS is where a slice of that throat comes to rest, seen from above.
import { P, TAU, add, clamp, lerp, mod, part, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { SOUNDS, even, head, lipsOf, ribbon, tract, word, wordWidth } from "./parts.mjs";
import { gust, neck } from "./_consonant.mjs";
import { apart, larynx, slide } from "./_voicing.mjs";

const FOLDS = (tall) => (tall ? [78, 400] : [190, 300]), R = 150, HUM = 62, PAIRS = [["s", "z", "ip"], ["f", "v", "an"], ["s", "z", "eal"]], WORDS = (tall) => (tall ? [96, 1050] : [430, 764]);
const UP = even(through([[-8, 4], [12, 5], [44, 1], [88, -22], [142, -70], [212, -144], [420, -374], [1100, -1130]], 10), 2), OUT = even(through([[-8, 4], [12, 5], [50, 4], [120, -6], [240, -26], [420, -62], [700, -112], [1200, -230]], 10), 2), BEAM = [[1400, 36], [0, 1500]].map(([x, y], i) => even([add(FOLDS(i), i ? [0, 40] : [20, 36]), add(FOLDS(i), [x, y])], 2)); // off to the side, or down a phone
/** How strongly the folds clap when they rest this far apart. Pressed shut nothing gets through, and too far apart the breath can't pull them in. */
const clap = (rest) => smooth(clamp((rest - 0.015) / 0.045)) * (1 - smooth(clamp((rest - 0.24) / 0.1)));
/** How open the folds are at one moment. x counts claps. */
const gapAt = (rest, x) => Math.max(0, rest + clap(rest) * (0.11 * Math.sin(TAU * x) - 0.03));
const RATE = 0.8; // claps a second on the page, about a hundred and fifty times slower than life
const flow = (rest, x) => clamp(gapAt(rest, x) / 0.2);

export default {
  ask: "Sip and zip are said with the same mouth. What makes them two different words?",
  live: true, still: 1.52,
  opening: { voice: 0, sOut: 0, zOut: 0, fan: 0, trace: 0, hand: 0, cut: 0, rest: 0.5, stream: 0, swap: 0 },
  frame: [-200, -95, 270, 230], tall: [-200, -120, 250, 300],
  title: { set: { voice: 1, sOut: 1, zOut: 1, fan: 1 }, at: "br", frame: [-330, -330, 640, 560], tall: [-250, -300, 420, 540], room: [-0.03, 0.06, 0.8, 1.02] },
  beats: [
    { say: "Say sss. The tip of the tongue leaves a thin gap behind the teeth, and the breath hisses through it.", at: "r", set: { sOut: 1 }, frame: [-92, -18, 160, 112], tall: [-104, -80, 160, 190] },
    { say: "Say zzz, and you feel nothing in your mouth move.", size: "l", at: "r", set: { voice: 1, sOut: 2, zOut: 1, trace: 1 }, frame: [-205, -60, 300, 262], tall: [-190, -120, 270, 300] },
    { say: "Rest two fingers on your throat and go from sss to zzz. It lies still for sss and trembles for zzz.", at: "r", set: { voice: 1, sOut: 2, zOut: 1, hand: 1 }, frame: [-160, 70, 330, 190], tall: [-205, 66, 236, 270], room: [0, 0.14, 0.98, 1] },
    { say: "Take one slice of the throat and look down on it. For sss its two soft folds stand apart, and the breath slips between them without a sound.", at: "r", set: { voice: 0, sOut: 2, zOut: 2, rest: 0.5, cut: 1 }, frame: [-172, 104, 520, 384], tall: [-152, 124, 388, 470] },
    { say: "For zzz they are drawn together. Breath pushes them open, they snap shut, and it pushes again, more than a hundred times a second.", at: "r", set: { voice: 1, sOut: 2, zOut: 2, rest: 0.11, cut: 1 }, frame: [96, 186, 262, 222], tall: [-38, 276, 232, 290] },
    { say: "Each time they open, one puff gets through. Puffs this fast blur into a hum, and the hum rides out on the hiss.", at: "tl", set: { voice: 1, sOut: 2, zOut: 2, rest: 0.11, stream: 1, cut: 1 }, frame: [35, 130, 860, 360], tall: [-82, 220, 320, 560], room: [0, 0.2, 1, 1] },
    { say: "Folds apart give sip, fan and seal. Folds together give zip, van and zeal. The mouth hardly changes, but the breath now carries a hum, and your ear hears a new word.", at: "l", set: { voice: 1, sOut: 2, zOut: 2, rest: 0.11, stream: 2, swap: 1, cut: 1 }, frame: [275, 544, 400, 450], tall: [-69, 820, 350, 450] },
  ],
  play: { say: "Draw the folds together until the hiss turns into a hum. Then press them all the way shut. That silence is the catch in the middle of uh-oh.", at: "tl", set: { voice: 1, sOut: 2, zOut: 2, rest: 0.42, stream: 1, cut: 1 }, frame: [35, 130, 860, 360], tall: [-82, 220, 320, 560], room: [0, 0.2, 1, 1] },
  handles: [{ key: "rest", min: 0, max: 0.75, label: "How far apart the folds are", from: 8, value: (s) => (s.rest < 0.035 ? "Pressed shut: silence" : clap(s.rest) > 0.5 ? "Drawn together: they clap, and the breath hums" : s.rest < 0.6 ? "Apart: they are still, and the breath hisses" : "Wide apart, as they are when you breathe in"), at: (s, env) => add(FOLDS(env.tall), [(apart(s.rest) + 13) * (R / 100), 56 * (R / 100)]) }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look, t, view } = env, x = t * RATE, near = (y0, y1) => view[3] > y0 && view[1] < y1;
    if (s.cut > 0.004 && near(60, 700 + 1100 * clamp(s.stream))) {
      // ---- the slice of throat, and what comes up between its folds
      const run = clamp(s.stream), gone = clamp(s.stream - 1), far = 1500, hum = clap(s.rest), beam = BEAM[env.tall ? 1 : 0], home = FOLDS(env.tall);
      if (s.stream > 0.004 && s.stream < 1.996) {
        const wide = clamp(s.rest / 0.5), w = (d) => { const then = x - d / HUM; return (hum * (3 + 66 * flow(s.rest, then)) + (1 - hum) * lerp(0, 34 + 8 * wide, smooth(clamp(s.rest / 0.05)))) * smooth(clamp((run * far - d) / 80)) * smooth(clamp((d - far * gone + 40) / 90)) * (env.tall ? smooth(clamp((412 - d) / 60)) : 1); }; // down a phone it ends just above the words
        gust(g, look, beam, { w: (i) => w(i * 2), rag: (i) => (1 - hum) * clamp(s.rest / 0.12) * lerp(1, 0.45, clamp((s.rest - 0.5) * 2.5)) + 0.34 * hum, t: t * 1.3, seed: 4 });
        for (const [text, a] of [["z", smooth(clamp((hum - 0.6) / 0.3))], ["s", smooth(clamp((s.rest - 0.34) / 0.05)) * (1 - smooth(clamp((s.rest - 0.6) / 0.1)))]]) if (a * run > 0.02) g.type(text, add(home, env.tall ? [112, 262] : [420, 142]), 74, { fill: look.ink, italic: true, alpha: a * smooth(clamp(run * 2 - 1)) * (1 - clamp(gone * 3)) });
      }
      const up = flow(s.rest, x); larynx(g, look, slide(s.cut, home, R), { rest: s.rest, lens: 9.5 * hum * up, flow: up });
    }
    if (view[0] < 90 && near(-500, 1400)) {
      // ---- the two breaths: one torn, one rippled
      const reach = (o, d) => (o <= 0 || o >= 2 ? 0 : smooth(clamp((o * 1000 - d) / 90)) * smooth(clamp((d - 1000 * (o - 1) + 140) / 140))), M = lipsOf(tract(SOUNDS.s)), size = (d) => lerp(M.root, 30, smooth(clamp(d / 150)));
      const zLine = OUT.map((p, i) => P(UP[Math.min(i, UP.length - 1)], p, s.fan));
      if (s.zOut > 0 && s.zOut < 2) { gust(g, look, zLine, { w: (i) => { const d = i * 2, k = smooth(clamp(d / 90)); return size(d) * reach(s.zOut, d) * (1 - 0.42 * k * (0.5 + 0.5 * Math.cos((d * TAU) / 30 - t * 5))); }, rag: (i) => 0.22 * clamp(i / 40), t, seed: 7 }); letter(g, look, "z", zLine, 96, reach(s.zOut, 196) * smooth(s.fan)); }
      if (s.sOut > 0 && s.sOut < 2) { gust(g, look, UP, { w: (i) => size(i * 2) * 0.86 * reach(s.sOut, i * 2), rag: (i) => clamp(0.5 + i / 60), t: t * 1.5, seed: 2 }); letter(g, look, "s", UP, 96, reach(s.sOut, 196) * smooth(s.fan)); }
      // with a hand on the throat the speaker goes from one sound to the other and back
      const turnTo = smooth(clamp(0.5 + 2.4 * Math.sin(t * 1.5 - 0.6))), voice = s.hand > 0 ? lerp(s.voice, turnTo, smooth(s.hand)) : s.voice;
      const pose = { ...SOUNDS.s, voice }; g.with({ scale: [-1, 1] }, () => { head(g, look, pose, { buzz: t * 9 }); neck(g, look, ribbon, 1400); });
      // where the slice was cut
      if (s.cut > 0.004) g.line([[-196, 178], [lerp(-196, -100, smooth(part(s.cut, 0, 0.3))), 178]], { stroke: look.bone, width: 2, dash: [5, 5] });
      if (s.trace > 0.004) { const T = tract(SOUNDS.s), k = smooth(s.trace), sew = (q, a, b) => { const n = Math.max(2, Math.ceil(q.length * k)); g.line(q.slice(0, n).map((p) => [-p[0], p[1]]), { stroke: look.bone, width: 2, dash: [5, 5] }); }; sew(T.tongue.slice(7, 72).reverse()); sew([...T.lipU, T.lipU[0]]); sew([...T.lipL, T.lipL[0]]); }
      if (s.hand > 0.004) { fingers(g, look, smooth(s.hand), voice, t); for (const [text, a] of [["sss", 1 - voice], ["zzz", voice]]) g.type(text, env.tall ? [-32, 150] : [28, 150], env.tall ? 30 : 36, { fill: look.ink, italic: true, alpha: smooth(part(s.hand, 0.8, 1)) * smooth(clamp(a * 2 - 1)) }); }
    }
    const W = WORDS(env.tall); if (near(W[1] - 260, W[1] + 260)) pairs(g, look, s.swap, W);
  },
  notes: {
    answer: "Voicing is the buzz of two folds in the throat. In sip the folds stand apart, so the breath reaches the mouth quietly and only hisses. In zip they are drawn together and clap open and shut more than a hundred times a second. The tongue, teeth and lips do nearly the same thing for both words.",
    meet: [
      ["Cats and dogs", "The s at the end of cats is a hiss. The s at the end of dogs is a buzz. English speakers switch without knowing it, because g has the folds buzzing already."],
      ["Under your breath", "Speak without your voice and the folds never clap, so sip and zip come out almost the same. The rest of the sentence tells you which was meant."],
      ["This and thin", "English spells two sounds with th. Put your fingers on your throat and say this, then thin."],
      ["Pack and back", "Here the switch is about timing. In English the voice starts almost at once after the lips open for b, and waits a moment longer after p."],
    ],
    number: ["120", "Claps a second in a typical man's voice. A typical woman's voice has about 210, and a young child's about 300."],
    wrong: ["S and z are made in different parts of the mouth.", "They are made in the same place, with the same tongue. What changes is in the throat. The z is called voiced, and the s voiceless."],
    about: { name: "Voice (phonetics)", wiki: "https://en.wikipedia.org/wiki/Voice_(phonetics)" }, see: ["music/sound-wave", "body/heart-valves", "body/lungs", "music/harmonics"],
  },
};
const letter = (g, look, text, line, i, a) => a > 0.02 && g.type(text, line[i], 46, { fill: look.ink, italic: true, alpha: a, rot: 0.55 * Math.atan2(line[i + 4][1] - line[i - 4][1], line[i + 4][0] - line[i - 4][0]) });
/** Two fingertips on the front of the throat, coming in from the right. They shake while the folds clap. */
function fingers(g, look, k, voice, t) {
  const shake = 0.9 * voice * k * Math.sin(t * 31), skin = mix(look.skin, look.tongue, 0.42);
  for (const [i, tip, end, r] of [[1, [-86, 208], [250, 330], 18], [0, [-87, 168], [262, 268], 17]]) {
    const off = 1100 * (1 - smooth(part(k, i * 0.12, 0.88 + i * 0.12))), a = Math.atan2(end[1] - tip[1], end[0] - tip[0]);
    g.with({ at: add(tip, [off + shake * (i ? -1 : 1), off * 0.36]), rot: a }, () => {
      const L = 1700, body = through([[-r * 0.98, 1], [-r * 0.72, -r * 0.7], [0, -r * 0.98], [40, -r * 1.0], [74, -r * 1.12], [120, -r * 1.02], [176, -r * 1.18], [240, -r * 1.24], [330, -r * 1.28], [500, -r * 1.3], [800, -r * 1.3], [1200, -r * 1.3], [L, -r * 1.3]], 6).concat(through([[L, r * 1.35], [1200, r * 1.35], [800, r * 1.35], [500, r * 1.34], [330, r * 1.3], [240, r * 1.26], [176, r * 1.2], [120, r * 1.08], [74, r * 1.16], [40, r * 1.08], [0, r * 1.0], [-r * 0.74, r * 0.74], [-r * 0.98, 1]], 6));
      g.poly(body.map((p) => add(p, [6, 10])), { fill: look.shadow, alpha: 0.26 }).poly(body, { fill: g.linear([0, -r], [0, r * 1.2], [[0, shade(skin, 0.3)], [0.5, skin], [1, shade(skin, -0.25)]]), stroke: look.edge, width: 1.5 });
      const nail = through([[-r * 0.8, -r * 0.62], [-r * 0.2, -r * 0.93], [r * 0.7, -r * 0.93], [r * 0.95, -r * 0.7], [r * 0.6, -r * 0.5], [-r * 0.3, -r * 0.5]], 6, true); g.poly(nail, { fill: mix(look.bone, look.tongue, 0.25), stroke: look.edge, width: 1 });
      for (const x of [70, 76, 172, 179]) g.line(through([[x, -r * 1.02], [x + 3, -r * 0.7], [x + 2, -r * 0.35]], 4), { stroke: shade(skin, -0.45), width: 1.1, alpha: 0.8 });
    });
  }
  const on = voice * smooth(part(k, 0.85, 1)); if (on > 0.01) for (let i = 0; i < 4; i++) { const r = 26 + 13 * (i + mod(t * 1.6, 1)); g.arc([-128, 186], r, -0.78, 0.35, { stroke: look.breath, width: 2.2, alpha: on * (1 - (r - 26) / 54) * clamp((r - 26) / 8) }); }
}
/** Three words on cut ribbon. The first piece is lifted out and its buzzing partner takes the place. */
function pairs(g, look, k, W) {
  const S = 74; PAIRS.forEach(([a, b, tail], i) => {
    const y = W[1] + (i - 1) * 138, u = smooth(part(k, i * 0.12, 0.5 + i * 0.12)), v = smooth(part(k, 0.12 + i * 0.12, 0.76 + i * 0.12)), wt = wordWidth(g, tail, S), x0 = W[0] + 24, wa = wordWidth(g, a, S), wb = wordWidth(g, b, S), seam = x0;
    word(g, look, tail, [seam + wt / 2, y], { size: S, color: look.bone, left: "slot" });
    word(g, look, a, [seam - wa / 2 - 98 * u, y - 5 * u], { size: S, color: look.leaf, right: "tab", lift: u * 0.6, turn: -0.12 * u });
    word(g, look, b, [seam - wb / 2, y + 520 * (1 - v)], { size: S, color: look.breath, right: "tab", lift: (1 - v) * 0.8 });
  });
}
