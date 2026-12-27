import { clamp, lerp, part, smooth } from "../../engine/math.mjs";
import { beam, cast } from "./parts.mjs";
import { T, X, Y, chalk, dark, drawer, lane, ribbon, ride, runner, speed, way } from "./_brachistochrone.mjs";

// Three tracks hang side by side on the wall, 11 cm apart. They share their top and their stop. The middle one is the red marble's.
const LEVEL = 25.27, STAY = 160, BEST = way(1); // LEVEL: how far down blue is at its tenth flash
/** Where the track number i is drawn: 1 is behind, −1 in front. On the last screen they hang one above another. */
const place = (s, env, i) => { const k = i > 0 ? s.blue : i < 0 ? s.gold : 1, away = STAY * (1 - smooth(part(k, 0, 0.5))) ** 1.5; return [i * lerp(3.96, env.tall ? 0 : 14, s.spread), -i * (lerp(2.64, env.tall ? 34 : 14, s.spread) + away)]; };
/** The turn of the wheel: it rolls in from the left, stops two thirds of the way along, and rolls out to the right. */
const turned = (w) => (w <= 1 ? lerp(-2.2, 2.0944, w) : 2.0944 + (w - 1) * 4.4);
const clocks = (s, env) => {
  if (env.hands && env.since.go < 60) return Array(3).fill(Math.min(T, env.since.go / 5));
  const on = (Math.max(0, turned(Math.min(1, s.wheel))) / Math.PI) * T, a = s.wheel > 1 ? on * (1 - smooth(part(s.wheel, 1, 1.6))) : s.wheel > 0 ? lerp(T, on, smooth(part(s.wheel, 0, 0.45))) : s.ta;
  return [a, s.tb, s.tc * part(s.gold, 0.45, 1) * clamp((s.deep - 1) / 1.5)];
};
const spot = (s, env, i) => { const [ta, tb, tc] = clocks(s, env), p = (i > 0 ? ride(way(s.bend), s.b)(tb) : i < 0 ? ride(way(s.deep), s.c)(tc) : ride(BEST, s.a)(ta)).at, o = place(s, env, i); return [p[0] + o[0], p[1] + o[1]]; };

export default {
  ask: "What shape of slide is the fastest?",
  opening: { ta: 0.45, tb: 0.45, tc: T, bend: 0, deep: 2.5, blue: 1, gold: 0, level: 0, wheel: 0, spread: 0, a: 0, b: 0, c: 0 },
  frame: [-12, -12, 112, 74], tall: [-7, -9, 52, 64],
  title: { set: {}, frame: [-13, 8, 100, 62], tall: [-4.5, -7, 50, 66], at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "Two marbles wait side by side at the top. One track runs straight to the stop. The other dives first and takes a longer way.", at: "tr", set: { ta: 0, tb: 0 }, frame: [-12, -12, 112, 74], tall: [-7, -9, 52, 64], room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1] },
    { say: "Let them go, and the longer way wins.", size: "l", at: "tr", set: { ta: T, tb: T }, frame: [20, 3, 78, 57], tall: [38, 2, 52, 62], room: [0, 0, 1, 1], tallRoom: [0, 0.1, 1, 0.88] },
    { say: "Go back to the start. Red drops almost straight down. After four flashes it has come down three times as far as blue.", at: "tr", set: { ta: 0.2, tb: 0.2 }, frame: [-6.4, -8, 40, 25], tall: [-7, -7, 23, 34], room: [0, 0, 1, 1] },
    { say: "If nothing rubs, how fast a marble goes depends only on how far down it has come. At this level both are equally fast. But red got here in 6 flashes, and blue needed 10.", at: "tr", set: { ta: 0.2979, tb: 0.5, level: 1 }, frame: [-10, -8, 66, 42], tall: [7, -3, 50, 64], room: [0, 0, 1, 1], tallRoom: [0, 0.22, 1, 1] },
    { say: "A deeper dive makes a marble faster still. But now the way is so long that it comes in after red.", at: "tr", set: { ta: T, tb: T, gold: 1 }, frame: [4, 11, 100, 67], tall: [33, 13, 58, 68], room: [0, 0, 1, 1], tallRoom: [0, 0.17, 1, 1] },
    { say: "Steep at first, to win speed early. Shallow later, to keep the way short. No other curve balances the two as well, and a dot on the rim of a rolling wheel draws it.", at: "bl", set: { ta: T, tb: T, blue: 0, wheel: 1 }, frame: [-16, -10, 112, 68], tall: [25, -10, 57, 72], room: [0, 0.05, 1, 0.87] },
  ],
  play: { say: "All three tracks now have the winning shape. Drag the marbles to different heights and let them go. Try to make one lose.", at: "tr", set: { ta: 0, tb: 0, tc: 0, bend: 1, deep: 1, blue: 1, gold: 1, wheel: 2, spread: 1, a: 25, b: 80, c: 130 }, frame: [-22, -22, 126, 98], tall: [-8, -42, 101, 172], room: [0, 0, 1, 1] },
  handles: [["a", 0, "Where the red marble starts"], ["b", 1, "Where the blue marble starts"], ["c", -1, "Where the yellow marble starts"]].map(([key, i, label]) => ({ key, min: 0, max: 165, label, from: 7, value: (s) => `It starts ${Math.round((Y / 2) * (1 + Math.cos((s[key] * Math.PI) / 180)))} centimeters above the stop and needs 0.6 seconds to get there`, at: (s, env) => spot(s, env, i) })),
  buttons: [{ name: "go", label: "Let go, five times slower", from: 7, lasts: 3.4, says: "All three marbles arrive at the same moment" }],
  strip: [1, 2, 5, 6],
  draw(g, s, env) {
    const { look } = env, [ta, tb, tc] = clocks(s, env), shut = (t, from) => (1 - part(t, 0, 0.05)) * (1 - part(from, 0, 12)), v = env.view;
    const all = [{ i: 1, P: way(s.bend), t: tb, from: s.b, color: look.sea, wood: dark(look), on: s.blue }, { i: 0, P: BEST, t: ta, from: s.a, color: look.marble, wood: look.wood, on: 1 }, { i: -1, P: way(s.deep), t: tc, from: s.c, color: look.brass, wood: dark(look), on: s.gold }].filter((l) => l.on > 0.001).map((l) => ({ ...l, o: place(s, env, l.i) }));
    cast(g, look, all.flatMap((l) => [ribbon(l.P).map((p) => [p[0] + l.o[0], p[1] + l.o[1]])]));
    // the same level, from the middle of the red marble's track to the middle of the blue one's
    if (s.level > 0) { const x0 = -14, x1 = lerp(x0, 62, smooth(part(s.level, 0, 0.7))), b = [3.96, LEVEL - 2.64]; g.poly([[x0, LEVEL], [x1, LEVEL], [x1 + b[0], b[1]], [x0 + b[0], b[1]]], { fill: look.cream, alpha: 0.6 }).line([[[x0, LEVEL], [x1, LEVEL], [x1 + b[0], b[1]], [x0 + b[0], b[1]]]], { stroke: look.edge, width: 1 }); }
    const w = s.wheel, rolls = w > 0 && w < 2, high = rolls ? (w <= 1 ? 1 - smooth(part(w, 0, 0.35)) : smooth(part(w, 1.55, 2))) * Math.max(60, 8 - v[1]) : 0;
    if (rolls) g.with({ at: [0, -high] }, () => beam(g, look, { from: [v[0] - 9, -4.78], to: [v[2] + 9, -4.78], thick: 4, seed: 6 }));
    for (const l of all) g.with({ at: l.o }, () => {
      lane(g, look, l.P, { shut: shut(l.t, l.from), color: l.wood }); if (rolls && !l.i) chalk(g, look, 2.0944 * part(w, 1, 1.5), Math.min(2.0944, turned(w)));
      const p = runner(g, look, ride(l.P, l.from), l.t, l.color); if (s.level > 0 && l.i >= 0) speed(g, look, p, smooth(part(s.level, 0.6, 1)));
      if (s.level > 0.7 && l.i >= 0) g.label(l.i ? "10 flashes" : "6 flashes", l.i ? [p.at[0] + 0.6, p.at[1] - 2.2 - 12 * g.px] : [p.at[0] + 2.6, LEVEL - 2.64 - 13 * g.px], { size: env.tall ? 15 : 19, anchor: "start", color: look.ink, alpha: part(s.level, 0.75, 1) });
    });
    if (rolls) g.with({ at: [0, -high] }, () => drawer(g, look, turned(w)));
  },
  notes: {
    answer: "The fastest slide dives steeply at first and levels out later. A marble's speed depends on how far down it has come, so an early drop makes it fast for most of the trip. Too deep, and the trip gets too long. The best balance is a cycloid, the curve drawn by a dot on a rolling wheel. The fastest slide is called the brachistochrone, Greek for shortest time.",
    meet: [["Newton's evening", "Johann Bernoulli set this puzzle to the mathematicians of Europe in 1696. Newton got it at four one afternoon, after a day at the Royal Mint, and had the answer before morning."], ["Light", "When light bends between two materials, it takes the quickest way, too. Bernoulli found the curve by following a beam that speeds up as a falling stone does."], ["A clock", "On this curve a marble needs the same time to the lowest point from anywhere. Christiaan Huygens proved it in 1659 and tried to build clocks around it."], ["Galileo's guess", "Galileo knew that the straight slide loses. In 1638 he thought the winner was part of a circle, which comes close."]],
    number: ["18.5%", "How much longer the straight track takes in this race. It would be the same for a marble run and for a mountain of the same shape."],
    wrong: ["The shortest way is the quickest way.", "It is when your speed never changes. A marble on a slide has to win its speed by dropping, so a detour that drops early can more than pay for itself."],
    about: { name: "Brachistochrone curve", wiki: "https://en.wikipedia.org/wiki/Brachistochrone_curve" }, see: ["optics/refraction", "watches/isochronism", "mechanics/inclined-plane", "motion/energy"],
  },
};
