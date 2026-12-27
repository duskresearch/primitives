// Three herders, one meadow. Every sheep eats from the same grass, so one more of them makes all the others poorer.
import { along, clamp, deg, hash, lerp, noise2, phase, range, smooth, through } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { H, hoop, limb, person, sheep, spindle } from "./parts.mjs";
import { pile } from "./_pile.mjs";
import { turf } from "./_tragedy-of-the-commons.mjs";

// Twelve sheep would eat the meadow bare. With N sheep on it, the wool of each one is worth 12 - N coins a year.
const FULL = 12, TOLD = 12, earns = (mine, all) => mine * Math.max(0, FULL - all); // TOLD: what each herder earned at the start, the height of the pegs
if ([[2, 6], [3, 7], [2, 7], [3, 8], [2, 8], [3, 9], [2, 8], [3, 8]].map((q) => earns(...q)).join() !== "12,15,10,12,8,9,8,12" || earns(4, 10) >= earns(3, 9)) throw new Error("The numbers in the words are not the numbers in the drawing");

// ---- The meadow is a slab of turf that lies on the cloth, LOW under the grass. On a phone it is deeper than it is wide
const R = 172, DEEP = 132, LOW = -13, BIG = 1.1, long = (T) => (T ? 1.42 : 1);
/** The three herders: where each stands with n sheep in the meadow, where his coins pile up, and the way his sheep come. */
const HERDERS = [
  { key: "a", coat: "red", hat: "straw", face: (T) => (T ? 60 : 0), at: (n, T) => (T ? [lerp(-156, -128, n / 4), lerp(-300, -176, n / 4)] : [lerp(-296, -200, n / 4), 4]), pile: (T) => (T ? [-70, -270] : [-187, -152]), hand: [20, -14], way: (T) => (T ? [[-640, -400], [-138, -140]] : [[-760, 84], [-186, 46]]), base: [[-135, 9], [-18, 79], [-56, 20], [-99, -43]] },
  { key: "b", coat: "blue", hat: "none", face: () => -90, at: (n, T) => [T ? -22 : -6, (T ? 304 : 244) - 25 * n], pile: (T) => (T ? [58, 246] : [66, 186]), hand: [-23, -10], way: (T) => [[-80, 760], [-56, T ? 196 : 138]], base: [[68, 68], [-23, -38], [25, 22], [-95, 63]] },
  { key: "c", coat: "wheat", hat: "scarf", face: (T) => (T ? 120 : 180), at: (n, T) => (T ? [lerp(156, 128, n / 4), lerp(-300, -176, n / 4)] : [lerp(296, 200, n / 4), 4]), pile: (T) => (T ? [70, -270] : [187, -152]), hand: [-20, -14], way: (T) => (T ? [[640, -400], [138, -140]] : [[760, 84], [186, 46]]), base: [[106, 18], [18, -90], [59, -41], [131, -34]] },
];
const REST = [200, -20, 160, 25, 190, -35, 15, 215, 170, 330, 205, -15];
// How soon each spot of the meadow is eaten: its place in a list of all spots, so the bare share of the meadow is exactly the share asked for
const rough = (x, y) => noise2(x / 62 + 7, y / 48 + 3, 4) + 0.35 * noise2(x / 21, y / 17, 9), SORTED = range(900, (i) => rough(-R + ((i % 30) / 29) * 2 * R, -DEEP + (Math.floor(i / 30) / 29) * 2 * DEEP)).sort((a, b) => a - b);
const order = (v) => { let lo = 0, hi = SORTED.length; while (lo < hi) { const m = (lo + hi) >> 1; if (SORTED[m] < v) lo = m + 1; else hi = m; } return lo / SORTED.length; }, ORDER = new Map(), rank = (x, y) => { const k = Math.round(x * 8) * 5000 + Math.round(y * 8); let v = ORDER.get(k); if (v === undefined) ORDER.set(k, (v = order(rough(x, y)))); return v; };

// ---- The camera
const cam = (yaw, pitch, yawT = 0, pitchT = 52) => ({ yaw, pitch, yawT, pitchT }), sight = (s, T) => (T ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch });
const box = (c, T, pts, [t, r, b, l] = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight(c, T)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), x0 = Math.min(...x) - l, y0 = Math.min(...y) - t; return [x0, y0, Math.max(...x) + r - x0, Math.max(...y) + b - y0]; };
const shot = (c, more, pts, pad, ptsT, padT = [0, 0, 0, 0]) => ({ set: { ...c, ...more }, frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
const ALL = [[-262, 0, LOW], [262, 0, LOW], [-186, -174, LOW], [0, 200, 74]], ALL_T = [[-164, 0, 0], [164, 0, 0], [-70, -292, LOW], [0, 262, 74]];
const WIDE = cam(0, 38), OWN = cam(9, 25, 12, 34), GAIN = cam(7, 33, 8, 44), OVER = cam(0, 50, 0, 58), NEAR = cam(-8, 34, -6, 46), WORN = cam(0, 54, 0, 62), BACKED = cam(6, 36, 0, 50), GREEN = cam(-7, 30, 0, 46), TITLE = cam(-13, 25, 0, 46);

export default {
  ask: "Why can a meadow that everyone shares wear thin?",
  live: true, still: 0.6,
  opening: { ...WIDE, a: 2, b: 2, c: 2, pay: 0, each: 0 },
  frame: box(WIDE, false, ALL), tall: box(WIDE, true, ALL_T),
  title: { ...shot(TITLE, { a: 3, b: 3, c: 3 }, [[-218, 0, LOW], [150, 0, 0], [0, -132, LOW], [0, 169, 72]], [0, 0, 0, 0], [[-164, 0, 0], [164, 0, 0], [0, -212, LOW], [0, 240, 74]]), room: [0.075, 0.065, 1, 0.745] },
  beats: [
    { say: "Three herders share one meadow. Each has two sheep in it, painted with the color of their owner's coat.", at: "bl", ...shot(WIDE, {}, [[-256, 0, LOW], [256, 0, LOW], [0, -140, LOW], [0, 194, 74]], [0, 0, 0, 0], [[-164, 0, 0], [164, 0, 0], [0, -254, LOW], [0, 262, 74]]), room: [0, 0.05, 1, 0.82] },
    { say: "Every coin here is a year of wool. With six sheep the grass is deep, and each sheep earns 6 coins. That gives every herder 12, a pile as high as his peg.", at: "bl", ...shot(OWN, { pay: 1 }, [[-272, 4, LOW], [30, 4, LOW], [-186, -172, LOW], [-248, 4, 80]], [8, 0, 0, 0], [[-160, -238, LOW], [10, -238, LOW], [-70, -296, LOW], [-138, -120, 92]], [0, 0, 0, 0]), room: [0, 0.05, 1, 0.77] },
    { say: "The red herder adds a third sheep. His pile grows to 15, so for him it was a good idea.", at: "bl", ...shot(GAIN, { pay: 1, a: 3 }, [[-262, 4, LOW], [96, 4, LOW], [-186, -172, LOW], [-18, 79, 60]], [0, 0, 0, 0], [[-166, -238, LOW], [108, -238, LOW], [-70, -296, LOW], [0, 262, 74]], [16, 0, 0, 0]), room: [0, 0.05, 1, 0.8] },
    { say: "The new sheep earns the 5 gold coins. But seven sheep now share the grass, so each of the other six earns 1 coin less. Only two of those six are his.", at: "bl", ...shot(OVER, { pay: 1, a: 3, each: 1 }, [[-172, 0, 0], [172, 0, 0], [0, -134, LOW], [0, 100, 30]], [0, 0, 0, 0], [[-160, 0, 0], [160, 0, 0], [0, -190, LOW], [0, 150, 40]]), room: [0, 0.03, 1, 0.82] },
    { say: "His neighbors changed nothing, and they fell to 10. Now the blue herder adds a sheep too, and climbs from 10 to 12.", at: "tr", ...shot(NEAR, { pay: 1, a: 3, b: 3 }, [[-132, 0, LOW], [270, 0, LOW], [186, -172, LOW], [0, 169, 80]], [0, 150, 0, 0], [[-160, 0, 0], [164, 0, 0], [70, -292, LOW], [0, 240, 80]]), room: [0, 0.05, 1, 0.99] },
    { say: "Three good ideas later, every pile is down to 9.", at: "tl", size: "l", ...shot(WORN, { pay: 1, a: 3, b: 3, c: 3 }, [[-250, 0, LOW], [250, 0, LOW], [-186, -172, LOW], [0, 172, 74]], [0, 0, 0, 0], ALL_T), room: [0, 0.07, 1, 0.985] },
    { say: "With three sheep each, going back alone is worse. If the red herder takes one away, he drops to 8 and the others rise to 12. Nobody wants to go first.", at: "tl", ...shot(BACKED, { pay: 1, a: 2, b: 3, c: 3 }, ALL, [0, 0, 0, 0], ALL_T) },
    { say: "The owner of one more sheep keeps all its wool, but everyone loses the grass it eats. Each adds one, and all three end up poorer. The grass comes back when they agree on two each.", at: "bl", ...shot(GREEN, { pay: 1 }, [[-274, 0, LOW], [274, 0, LOW], [-186, -172, LOW], [0, 194, 74]], [0, 0, 0, 0], ALL_T, [34, 0, 0, 0]), room: [0, 0.06, 1, 0.78] },
  ],
  play: { say: "Push a herder toward the meadow to add a sheep, or pull him back. Find the new sheep that makes even its own owner poorer.", at: "bl", ...shot(WIDE, { pay: 1, a: 3, b: 2, c: 3 }, ALL, [6, 6, 0, 6], ALL_T, [34, 4, 6, 4]), room: [0, 0.05, 1, 0.77] },
  handles: HERDERS.map((h, i) => ({ key: h.key, min: 0, max: 4, step: 1, glide: true, from: 9, label: `Sheep of the ${["red", "blue", "yellow"][i]} herder`, value: (s) => { const N = s.a + s.b + s.c; return `${s[h.key]} sheep, ${earns(s[h.key], N)} coins. All three together have ${earns(N, N)}`; }, at: (s, env) => space({ look: {} }, sight(s, env.tall)).p([...h.at(s[h.key], env.tall), LOW + 46]) })),
  thumb: 0, strip: [1, 3, 4, 6],
  draw(g, s, env) {
    const { look } = env, T = env.tall, w = space(g, sight(s, T)), N = s.a + s.b + s.c, worth = Math.max(0, FULL - N), eaten = clamp(N / FULL) ** 2, ky = long(T), deep = DEEP * ky;
    // the grass: the more sheep, the more of the meadow is eaten down to the earth, and the shorter the rest of it
    turf(w, look, { r: R, deep, low: LOW, sway: env.t, bare: (x, y) => clamp(0.5 + (eaten * 1.12 - 0.06 - rank(x, y / ky)) / 0.22) * 0.75 + 0.25 * eaten });
    HERDERS.forEach((h, j) => {
      const n = s[h.key], color = look[h.coat], at = [...h.at(n, T), LOW], gone = 420 * Math.max(s.each, 1 - s.pay) ** 1.5, p = [h.pile(T)[0] + (h.key === "a" ? -gone : gone), h.pile(T)[1], LOW], hand = [at[0] + h.hand[0], at[1] + h.hand[1], LOW + 44]; w.ground = LOW;
      person(w, look, { at, coat: color, hat: h.hat, hatColor: h.hat === "scarf" ? look.paper : undefined, face: h.face(T), reach: h.key === "c" ? [hand, null] : [null, hand] });
      const d = h.key === "a" ? 1 : -1; limb(w, { r: 1.7, color: shade(look.wood, 0.25), at: [hand[0], hand[1] - 3, LOW + 40], points: through([[0, 0], [0, 50], [0, 86], [5, 95], [11, 90], [10, 83]].map(([x, z]) => [hand[0] + d * x, hand[1], LOW + z]), 6) });
      // his coins, and a peg as high as the twelve coins he started with. Both slide in from off the page
      const peg = [p[0] + (h.key === "a" ? -31 : 31), p[1] + 2, LOW], top = TOLD * H, coins = n * worth;
      if (s.pay > 0) spindle(w, { at: peg, layers: [[look.wood, [[7, 0], [7, 3]]], [shade(look.wood, 0.2), [[3, 3], [3, top - 7]]], [color, [[3, top - 7], [3, top]]]] }), pile(w, look, { at: p, n: coins });
      if (s.pay > 0.01) w.label(String(Math.round(coins)), [p[0], p[1] + 20, LOW + coins * H], { shift: [0, -13], size: 26, serif: true, alpha: phase(s.pay, 0.2, 0.9) * (1 - phase(s.each, 0, 0.3)), halo: true, layer: 6 });
      h.base.forEach((q0, i) => {
        const u = clamp(n - i); if (u <= 0) return; const spot = [q0[0], q0[1] * ky], k = j * 4 + i, [far, gate] = h.way(T), v = u >= 1 ? 1 : 1 - (1 - u) ** 1.6, a = u >= 1 ? { p: spot, dir: [1, 0] } : along(through([far, gate, spot], 14), v), still = phase(u, 0.86, 1);
        const go = u >= 1 ? REST[k] : deg(Math.atan2(a.dir[1], a.dir[0])), turn = ((REST[k] - go + 540) % 360) - 180, steps = v * 26, rest = 0.86 + 0.14 * Math.sin(env.t * (0.5 + 0.3 * hash(k, 3)) + k * 2.1), up = phase(Math.sin(env.t * 0.33 + k * 1.7), 0.86, 1);
        // it trots over the cloth and hops up onto the turf
        const floor = LOW * smooth(clamp(((a.p[0] / R) ** 2 + (a.p[1] / deep) ** 2 - 0.98) / 0.3)), z = floor + (1 - still) * Math.abs(Math.sin(steps)) * 3; w.ground = floor;
        sheep(w, look, { at: [...a.p, z], face: go + turn * still, graze: lerp(0.15, lerp(rest, 0.1, up), still), bell: color, k: BIG });
        // the owner's mark, painted on the wool as shepherds do
        w.paint([...a.p, z + 30 * BIG], () => { const c = w.p([a.p[0], a.p[1], z + 31 * BIG]); g.ellipse(c, 9.3, 6.1, { fill: shade(color, -0.35), alpha: 0.35 }).ellipse(c, 7.9, 4.9, { fill: color, alpha: 0.94 }); }, { nudge: -9 });
        // once it is in its place, what this sheep earns drops in beside it, with the lost coin drawn as an empty place
        const up1 = phase(s.each, k * 0.03, 0.62 + k * 0.03) * still; if (up1 > 0) {
          const e = [spot[0] + (spot[0] > 90 ? -40 : 40), spot[1] - (i === 2 ? 2 : 20)], fresh = i === 2; w.ground = 0; pile(w, look, { at: [...e, 700 * (1 - up1) ** 2], n: worth, metal: fresh ? look.gold : look.copper });
          const a1 = phase(s.each, 0.75, 1); if (!fresh && a1 > 0) { const z1 = worth * H, r = 20; w.line(hoop([e[0], e[1], z1 + H + 1], r, 40).concat([[e[0] + r, e[1], z1 + H + 1]]), { stroke: look.ink, width: 1.5, dash: [4, 3], alpha: a1, layer: 2 }); }
        }
      });
    });
    w.done();
  },
  notes: {
    answer: "Whoever adds a sheep to a shared meadow keeps all of its wool, but the grass it eats is lost to everyone. One more sheep pays its owner, even when it costs the group more than it brings in. With no limit agreed, everyone reasons the same way, so the grass wears thin and all earn less. This is the tragedy of the commons.",
    meet: [["The sea off Newfoundland", "Every boat gained by catching more cod, and the limits on the catch were set too high. In 1992 so few were left that Canada closed the fishery, and about 30,000 people lost their work."], ["A Swiss village", "Törbel wrote down its rule in 1517: nobody may send more cows to the shared mountain pasture than they can feed through the winter."], ["A busy road", "One more car gets its own driver there sooner than walking would. It also slows down every car behind it."], ["The Nobel Prize of 2009", "Elinor Ostrom showed that people often do look after what they share, with rules they make and watch over themselves."]],
    number: ["9", "Coins for each herder with three sheep apiece. With two sheep apiece they had 12, so half as many sheep again brought in a quarter less."],
    wrong: ["Anything people share is bound to be ruined.", "That happens when anyone may take more without asking the rest. Villages have shared pastures, forests and water for centuries by agreeing on a limit and keeping to it."],
    about: { name: "Tragedy of the commons", wiki: "https://en.wikipedia.org/wiki/Tragedy_of_the_commons" }, see: ["economics/prisoners-dilemma", "economics/externality"],
  },
};
