// Labels on a table, seen from straight above. A label can only be pushed: its left end stands at its own place or where the ruler has shoved it, whichever is further right.
import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { dot } from "./parts.mjs";
import { LABELS, STEP, TALL, hair, label, ruler } from "./_alignment.mjs";

const YA = -40, YB = 580, LINE = 330, MIDDLE = 590, OUT = 2.5, SECOND = 200, KEYS = range(6, (i) => "x" + i);
const starts = (list) => Object.fromEntries(list.map((x, i) => ["x" + i, x])), LOOSE = starts([215, 60, 292, 20, 250, 130]), RAGGED = starts([290, 120, 220, 345, 150, 255]);
const LEAN = [-0.05, 0.07, 0.04, -0.045, -0.08, 0.05], NUDGE = [-6, 9, -10, 8, -7, 12];
const TOSSED = [[40, 100, -0.3], [480, 40, 0.2], [90, 262, 0.17], [500, 440, -0.42], [610, 490, 0.34], [30, 600, -0.24]], TOSSED_TALL = [[60, 130, -0.28], [142, 222, 0.2], [24, 402, 0.12], [232, 648, -0.36], [270, 752, 0.3], [30, 992, -0.2]], KNOB = 52, MIN = 110, MAX = 430;
const reach = (s, y) => lerp(s.a, s.b, (y - YA) / (YB - YA)), shove = (s, i) => Math.max(reach(s, i * STEP - TALL / 2), reach(s, i * STEP + TALL / 2));
const pushed = (s) => Object.fromEntries(KEYS.map((k, i) => [k, Math.max(s[k], shove(s, i))]));
const touching = (s) => KEYS.filter((k, i) => s[k] <= shove(s, i) + 0.5).length, touch = (s) => `${touching(s) === 6 ? "All six" : touching(s) === 1 ? "One" : touching(s) || "None"} of the ${touching(s) === 6 ? "labels touch" : touching(s) === 1 ? "six labels touches" : "six labels touch"} the ruler`;
const set = { a: LINE, b: LINE }, far = { ...set, away: 1 };

export default {
  ask: "Why do separate things look as if they belong together once their edges line up?",
  opening: { ...LOOSE, a: -330, b: -330, loose: 1, away: 0, slip: 0, two: 0, mid: 0, toss: 0, first: 0 },
  frame: [-20, -90, 800, 720], tall: [-20, -100, 720, 760],
  title: { set: { ...set, first: 1 }, frame: [226, -110, 600, 760], tall: [240, -130, 480, 760], room: [0.4, 0.02, 1, 0.98] },
  beats: [
    { say: "Six labels from a market lie on a table. Nothing tells you that they belong together.", at: "r", set: {}, frame: [10, -112, 700, 740], tall: [8, -170, 664, 880] },
    { say: "A ruler comes in from the left and pushes. One by one it catches the labels, until every left end touches the brass.", at: "r", set, frame: [250, -110, 600, 760], tall: [250, -156, 600, 800] },
    { say: "Slide the ruler away, and you still see a line nobody drew.", size: "l", at: "r", set: far, frame: [312, -90, 540, 690], tall: [308, -130, 548, 720] },
    { say: "One label sticks out by half a millimeter, and you spot it. An eye that runs down a straight edge can catch a step thinner than this hair.", at: "l", set: { ...far, slip: 1 }, frame: [308, 132, 200, 168], tall: [304, 110, 130, 212], room: [0.3, 0, 1, 1] },
    { say: "Slide the fish along to a second line, and one list turns into two. The paper, the ink and the order have not changed.", at: "l", set: { ...far, two: 1 }, frame: [310, -80, 730, 700], tall: [312, -130, 648, 720] },
    { say: "Now line up the middles. Both ends step in and out, so your eye has no edge to follow and must hunt for the start of each label.", at: "r", set: { ...far, mid: 1 }, frame: [316, -90, 540, 690], tall: [320, -130, 540, 720] },
    { say: "Toss them down and the ends land anywhere. Six ends almost never line up by chance. When they do, your eye decides that somebody put them together.", at: "l", set: { ...far, toss: 1 }, frame: [-20, -110, 860, 780], tall: [0, -40, 660, 1110], room: [0.31, 0.04, 1, 1] },
  ],
  play: { say: "Push until all six labels touch the ruler. Then pull its lower end and push again. A slanting edge makes a list too.", at: "r", set: { ...RAGGED, a: 175, b: 175, loose: 0, away: 0, slip: 0, two: 0, mid: 0, toss: 0 }, frame: [40, -130, 830, 800], tall: [34, -140, 716, 830] },
  handles: [
    { key: "a", min: MIN, max: MAX, label: "Push the ruler", from: 8, value: touch, at: (s) => [(s.a + s.b) / 2 - KNOB, (YA + YB) / 2], drag: (p, s) => { const d = clamp(p[0] + KNOB, MIN, MAX) - (s.a + s.b) / 2, n = { ...s, a: clamp(s.a + d, MIN, MAX), b: clamp(s.b + d, MIN, MAX) }; return { a: n.a, b: n.b, ...pushed(n) }; } },
    { key: "b", min: MIN, max: MAX, label: "Push the lower end of the ruler", from: 8, value: (s) => { const d = Math.round((Math.atan2(Math.abs(s.b - s.a), YB - YA) * 180) / Math.PI); return `${d ? `The ruler leans ${d} degrees` : "The ruler stands upright"}. ${touch(s)}`; }, at: (s) => [s.b - KNOB, YB], drag: (p, s) => { const n = { ...s, b: clamp(p[0] + KNOB, MIN, MAX) }; return { b: n.b, ...pushed(n) }; } },
  ],
  buttons: [{ name: "again", label: "Scatter them", from: 8, lasts: 1.2, says: "The six labels lie with their left ends in six different places, and the ruler waits beside them", set: { ...RAGGED, a: MIN, b: MIN } }],
  thumb: 0, strip: [1, 2, 5, 7],
  draw(g, s, env) {
    const { look, tall } = env, away = 1 - s.first, w = s.first > 0 ? { ...s, a: lerp(LINE, -330, part(away, 0.32, 1)), b: lerp(LINE, -330, part(away, 0.32, 1)) } : s; // from the title the ruler leaves first, and then the labels drift apart
    for (const i of range(6)) {
      const L = LABELS[i], own = s["x" + i], edge = shove(w, i), free = s.loose * (1 - smooth(clamp((edge - own + 70) / 70)));
      let x = Math.max(own, edge) - (i === 2 ? OUT * smooth(s.slip) : 0), y = i * STEP + (NUDGE[i] + (tall ? (i - 2.5) * 12 : 0)) * free, rot = LEAN[i] * free, lift = 0;
      if (L.fish) x += (tall ? 132 : SECOND) * smooth(part(s.two, 0.1 * (i - 1), 0.1 * (i - 1) + 0.6));
      x = lerp(x, MIDDLE - L.w / 2, smooth(part(s.mid, 0.07 * i, 0.07 * i + 0.6)));
      const u = part(s.toss, 0.07 * (5 - i), 0.07 * (5 - i) + 0.62); if (u > 0) { const e = smooth(u), t = (tall ? TOSSED_TALL : TOSSED)[i]; x = lerp(x, t[0], e); y = lerp(y, t[1], e) - 60 * Math.sin(Math.PI * e); rot = lerp(rot, t[2], e); lift = Math.sin(Math.PI * e); }
      label(g, look, i, { at: [x, y], rot, lift });
    }
    // the ruler slides down out of the way after the title and after its push. It comes back from the left once the tossed labels have settled.
    const left = s.toss > 0 ? 950 * smooth(part(s.away, 0, 0.75)) : 0, gone = s.first > 0 ? 1300 * smooth(part(away, 0, 0.45)) : s.toss > 0 ? 0 : smooth(s.away) * 1300, a = (s.first > 0 ? LINE : s.a) - left, b = (s.first > 0 ? LINE : s.b) - left;
    if (gone < 1290 && left < 940) { ruler(g, look, [a, YA], [b, YB], gone); for (const [x, y] of [[(a + b) / 2, (YA + YB) / 2], [b, YB]]) dot(g, look, [x - KNOB, y + gone], 10.5, { shadow: 0.7 }); }
    if (s.slip > 0.01) hair(g, look, [342 + 420 * (1 - smooth(s.slip)), 272 + 160 * (1 - smooth(s.slip))]);
  },
  notes: {
    answer: "When the ends of several things fall on one straight line, your eye joins them and sees an edge that nobody drew. Such a line hardly ever happens by chance, so your brain takes it as a sign that the things were put there together. Lining up edges on purpose is called alignment.",
    meet: [
      ["Calipers", "The sliding scale on a pair of calipers uses this skill. You read a tenth of a millimeter or less by looking for the one pair of marks that lines up."],
      ["Poems", "In most poems, each new line goes back to the same left edge. That edge is how your eye finds the next line without searching."],
      ["Paper forms", "Boxes that start on one line are filled in from top to bottom without a thought. A box set to one side is easy to miss."],
      ["Pictures on a wall", "Frames of many sizes look like one group when their top edges, their bottom edges or their middles share a line."],
    ],
    number: ["250,000", "Drop four labels so that each left end lands anywhere in a strip 100 millimeters wide. All four come within one millimeter of each other about once in 250,000 tries."],
    wrong: ["Centered is always the neatest.", "Centered lines share only a middle, which nobody can see. It suits a few short lines. For a list, a straight left edge is easier to follow."],
    about: { name: "Typographic alignment", wiki: "https://en.wikipedia.org/wiki/Typographic_alignment" }, see: ["typography/justification", "perception/kanizsa-triangle", "design/grid", "perception/cafe-wall"],
  },
};
