import { add, clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { force } from "./parts.mjs";
import { B, FLOOR, HI, NEAR, SPOT, X0, ashes, back, blade, drawIron, front, iron, steamy, stone, tongs } from "./_steel.mjs";

const K = 0.011, HANG = -118, DIP = 92, SLOW = [SPOT.air, HANG], NEXT = [-330, HANG], FAST = [SPOT.water, HANG], inside = (c, x, y, w, h) => [c[0] + x * K, c[1] + y * K, w * K, h * K];
// on a phone the two blades hang closer together, at NEXT and FAST
const START = X0 - 7 * B, RUN = -2 * X0 + 14 * B, STUCK = NEAR.find((x) => x > -60) - 34;
const PLACES = ["ash", "air", "oil", "water"], SECONDS = [20000, 300, 3, 0.4], hardness = (s) => clamp(1 - Math.log(SECONDS[Math.round(s.place)] / 0.7) / Math.log(12)); // 0.7 seconds from 750 to 450 degrees is slow enough for the carbon to start leaving

const spotX = (s, env) => (env?.tall ? lerp(-150, 0, s.place / 3) : lerp(SPOT.ash, SPOT.water, s.place / 3)); // on a phone the row of tubs slides past under the blade
const slip = (s, env, go, P, at) => go * (P[0] - at[0] + spotX(s, env) + 40);
/** The blade of the last screen: u seconds after it began to cool, how deep it is, how hot, how far on its way to the stone, and where. */
function stand(s, env) {
  const u = env?.since?.cool ?? Infinity, on = env?.hands && u < 1e6, kind = PLACES[Math.round(s.place)], sink = on && kind !== "air" ? smooth(u / 0.35) * (1 - phase(u, 1.7, 2.3)) : 0, heat = on ? lerp(800, 20, clamp(kind === "water" ? u / 0.5 : kind === "oil" ? u : u / 1.8)) : 800;
  const go = on ? phase(u, 2.3, 3.2) : 0, press = on ? phase(u, 3.2, 3.6) - 0.55 * phase(u, 4.1, 4.7) : 0, bend = on ? (1 - hardness(s)) * phase(u, 3.3, 3.8) : 0, at = [lerp(SPOT.ash, SPOT.water, s.place / 3), HANG + (kind === "ash" ? 150 : 222) * sink - 26 * Math.sin(Math.PI * (s.place % 1))];
  return { u, kind, sink, heat, go, bend, at, P: [lerp(at[0], SPOT.stone - 82, go) + 49 * press, lerp(at[1], 130, go) - 150 * Math.sin(Math.PI * go)] };
}

export default {
  ask: "Why does a smith plunge red-hot steel into water?",
  live: true, still: 1.1,
  opening: { night: 0, slow: 800, fast: 800, dip: 0, shut: 0, out: 0, run: 0, snap: 0, jam: 0, test: 0, place: 3, bench: 0, slab: 0 },
  frame: [-700, -430, 1100, 780], tall: [-260, -430, 520, 800],
  title: { set: { night: 1 }, at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.86], frame: [-585, -412, 1160, 725], tall: [-240, -470, 480, 830], flood: "night" },
  beats: [
    { say: "Two blades come out of the fire at about 800 °C. One is left to cool in the air. The other hangs over a tub of water.", set: { night: 1 }, frame: [-830, -420, 1040, 780], tall: [-430, -470, 620, 820], at: "bc", flood: "night" },
    { say: "In red-hot iron, the atoms stand in a pattern with wide gaps, and small carbon atoms sit in some of them. (All drawn far too big.)", set: { night: 1 }, frame: inside(SLOW, -330, -160, 460, 288), tall: inside(NEXT, -140, -205, 280, 420), at: "bl", room: [0, 0, 1, 1], flood: "night" },
    { say: "As the iron cools in the air, its atoms move into another pattern, with narrower gaps. That takes minutes, so the carbon wanders out and gathers in bands.", set: { slow: 20, shut: 1, out: 1 }, frame: inside(SLOW, -40, -215, 750, 460), tall: inside(NEXT, 166, -218, 280, 430), at: "r", room: [0, 0, 1, 1] },
    { say: "Between the bands the rows are clear. A wrinkle runs along them with a light push, and this blade's edge bends.", set: { slow: 20, shut: 1, out: 1, run: 0.52 }, frame: inside(SLOW, -250, -120, 400, 250), tall: inside(NEXT, -120, -130, 250, 300), at: "bl", room: [0, 0, 1, 1] },
    { say: "The other blade goes into the water. In less than a second it is hundreds of degrees colder.", set: { slow: 20, shut: 1, out: 1, run: 1, dip: 1, fast: 240, night: 1 }, frame: [-606, -330, 1056, 660], tall: [-250, -560, 500, 860], at: "l", room: [0, 0, 1, 1], flood: "night" },
    { say: "The gaps snap shut\nwith the carbon inside.", size: "l", set: { slow: 20, shut: 1, out: 1, run: 1, dip: 1, fast: 20, snap: 0.56 }, frame: inside(FAST, -400, -330, 800, 500), tall: inside(FAST, -132, -225, 300, 440), at: "tl", room: [0, 0, 1, 1] },
    { say: "Every trapped atom props the rows apart. A wrinkle can hardly squeeze past it, so almost nothing slides.", set: { slow: 20, shut: 1, out: 1, run: 1, dip: 1, fast: 20, snap: 1, jam: 1 }, frame: inside(FAST, STUCK - 150, -100, 320, 200), tall: inside(FAST, STUCK - 95, -110, 210, 260), at: "bl", room: [0, 0, 1, 1] },
    { say: "Both edges have been pressed on this stone. Slow cooling let the carbon out of the way, and that edge folded. Water locked it in, and that edge held.", set: { slow: 20, shut: 1, out: 1, run: 1, dip: 2, fast: 20, snap: 1, jam: 1, test: 1, slab: 1 }, frame: [-332, -196, 400, 548], tall: [-262, -330, 420, 720], at: "l", room: [0, 0, 1, 1] },
  ],
  play: { say: "Hang the hot blade over ashes, in the air, over oil or over water. Cool it, then see which edge the stone can't bend.", set: { bench: 1, night: 1, test: 0, dip: 2, slow: 20, fast: 800, place: 3, slab: 1 }, frame: [-1140, -470, 1610, 830], tall: [-330, -470, 600, 860], at: "bl", flood: "night" },
  handles: [{ key: "place", min: 0, max: 3, step: 1, glide: true, label: "Where the blade is cooled", from: 9, value: (s) => ["Buried in warm ashes, it takes hours to cool", "In the air, it takes minutes to cool", "In oil, it takes a few seconds to cool", "In water, it cools in less than a second"][Math.round(s.place)], at: (s, env) => { const { P, at, go } = stand(s, env); return [P[0] + (env?.tall ? spotX(s, env) - at[0] - slip(s, env, go, P, at) : 0), P[1] - 40]; }, drag: (p, s, env) => { const a = spotX({ place: 0 }, env), b = spotX({ place: 3 }, env); return ((p[0] - a) / (b - a)) * 3; } }],
  buttons: [{ name: "cool", label: "Cool it, then press it on the stone", from: 9, lasts: 5, says: (s) => (hardness(s) > 0.9 ? "The edge stays straight. The carbon is locked in" : hardness(s) > 0.3 ? "The edge gives way a little" : "The edge folds against the stone") }],
  draw(g, s, env) {
    const { look, view } = env, SLOWLY = env.tall ? NEXT : SLOW, t = env.t ?? 0, w = view[2] - view[0], seen = clamp(Math.log(110 / w) / Math.log(110 / 22)), bg = mix(look.ground, look.night, s.night);
    g.flood(bg);
    if (seen < 1) g.with({ alpha: 1 - seen }, () => (s.bench > 0.5 ? bench(0) : pair()));
    if (seen > 0) { const c = (view[0] + view[2]) / 2 < (SLOWLY[0] + FAST[0]) / 2 ? SLOWLY : FAST, v = [0, 1, 2, 3].map((i) => (view[i] - c[i % 2]) / K);
      g.with({ at: c, scale: K, alpha: seen }, () => {
        if (c === SLOWLY) { const x = s.run > 0 && s.run < 1 ? START + s.run * RUN : null; if (s.slow > 500) g.glow([0, 0], 560, look.fire, 0.3); drawIron(g, look, iron({ shut: phase(s.shut, 0, 0.6), out: s.out, x, passed: s.run >= 1 ? 1 : 0 }), v, { heat: s.slow, x }); if (s.run > 0.02) push(x); return; }
        const line = X0 - 60 + 1.12 * (-2 * X0) * s.snap, near = (x) => clamp((line - x) / 60 + 0.5), x = s.jam > 0.01 ? lerp(START, STUCK, s.jam) : null; // the cold comes in from one side
        if (s.snap < 1) g.glow([200, 0], 480, look.fire, 0.3 * (1 - s.snap)); drawIron(g, look, iron({ shut: near, x }), v, { heat: (q) => lerp(Math.max(s.fast, 780), 20, near(q - 34)), x }); if (s.jam > 0.02) { push(x); g.glow([STUCK + 20, 0], 60, look.fire, 0.5 * phase(s.jam, 0.9, 1)); }
      }); }
    function push(x) { const from = X0 + (x === null ? B : B * clamp((x - X0) / 120)); force(g, look, { at: [from - 128, -HI * 3.4], dir: [1, 0], size: 1.05, kind: "squeeze", wide: 36 }); }
    /** The two blades of the story */
    function pair() {
      floor(); if (view[0] < SPOT.ash + 200) ashes(g, look);
      // for the test the tubs are pushed aside, the stone comes close and the soft blade is held next to the hard one
      const part = phase(s.test, 0.5, 1) * (1 - phase(s.bench, 0, 0.46)), tubs = -1100 * part, oilIn = env.tall ? 700 * (1 - phase(s.bench, 0, 0.46)) : 0, low = 226 * part, kept = (dx, f) => g.with({ at: [dx, 0] }, f);
      if (view[0] < SPOT.oil + 120) kept(tubs - oilIn, () => { back(g, look, "oil", 0); front(g, look, "oil"); });
      const y = HANG + (s.dip <= 1 ? DIP + 128 : lerp(DIP + 128, 0, smooth(s.dip - 1)) - 0) * (s.dip <= 1 ? smooth(s.dip) : 1), under = clamp(s.dip) * (s.dip > 1 ? 0 : 1), wet = Math.max(0, 1 - Math.abs(s.dip - 1) * 1.6);
      const gone = [lerp(SLOWLY[0], -186, phase(s.test, 0.5, 1)), HANG + low - 1100 * phase(s.bench, 0, 0.46)], again = phase(s.bench, 0, 0.48); tongs(g, look, gone); blade(g, look, gone, { heat: s.slow, bend: s.bench > 0 ? 1 : s.test });
      kept(tubs, () => back(g, look, "water", 0.8 * (1 - 0.5 * under) * Math.max(again, clamp((s.fast - 300) / 300))));
      tongs(g, look, [SPOT.water, y + low]); blade(g, look, [SPOT.water, y + low], { heat: (q) => lerp(lerp(s.fast, 800, again), 800, under * clamp((108 - (q + y)) / 70) * clamp((s.fast - 20) / 220) ** 0.3) });
      kept(tubs, () => front(g, look, "water", wet, t)); steamy(g, look, SPOT.water, 130, wet, t);
      if (s.slab > 0.001) stone(g, look, 900 * (1 - smooth(s.slab)) - 296 * part);
    }
    function floor() { g.rect(view[0], FLOOR - 26, view[2] - view[0], view[3] - FLOOR + 40, { fill: mix(shade(bg, -0.3), look.clay, 0.12) }).line([[view[0], FLOOR - 26], [view[2], FLOOR - 26]], { stroke: look.edge, width: 1.6 }); }
    /** One blade, four places to cool it, and a stone */
    function bench(shift) {
      const { u, kind, sink, heat, go, bend, at, P } = stand(s, env), hotNow = heat > 500 ? 0.8 : 0;
      if (env.tall && !shift) { floor(); g.with({ at: [spotX(s, env) - lerp(SPOT.ash, SPOT.water, s.place / 3) - slip(s, env, go, P, at), 0] }, () => bench(1)); return; }
      if (!shift) floor(); stone(g, look); for (const k of ["oil", "water"]) back(g, look, k, kind === k ? hotNow : 0);
      const held = () => { tongs(g, look, P); blade(g, look, P, { heat, bend }); }; if (go > 0 || kind === "air") { ashes(g, look); for (const k of ["oil", "water"]) front(g, look, k); held(); } else { if (kind !== "ash") ashes(g, look); if (kind !== "water") { if (kind === "oil") { held(); front(g, look, "oil", sink, t); front(g, look, "water"); } else { front(g, look, "oil"); front(g, look, "water"); held(); ashes(g, look); } } else { front(g, look, "oil"); held(); front(g, look, "water", sink, t); } }
      if (kind === "water" || kind === "oil") steamy(g, look, SPOT[kind], 130, sink * (kind === "water" ? 1 : 0.4), t);
    }
  },
  notes: {
    answer: "Red-hot iron has gaps wide enough for carbon atoms. Cooled slowly, the gaps close and the carbon has time to leave, so the rows of atoms can slide and the metal stays soft. Plunged into water, the gaps close in an instant and trap the carbon, which jams the rows. Smiths call this quenching.",
    meet: [["Blue screws and springs", "Fresh from the water, steel is hard but brittle. Warmed again it turns straw yellow at about 200 °C and blue near 300 °C, and gets tougher."], ["Files", "A file is left nearly as hard as water can make it. Drop it on concrete, and it can snap like a stick of chalk."], ["Railroad rails", "The tops of many rails are cooled with blasts of air or water, so that the wheels wear them down more slowly."], ["Paper clips", "They have hardly any carbon in them. Even if one went into ice water red-hot, it would still bend."]],
    number: ["1 to 2 s", "About the longest that a thin piece of plain steel can take to fall from 750 to 450 °C and still come out fully hard. It depends on the steel."],
    about: { name: "Quenching", wiki: "https://en.wikipedia.org/wiki/Quenching" }, see: ["materials/alloy", "materials/slip", "geology/igneous-rock"],
  },
};
