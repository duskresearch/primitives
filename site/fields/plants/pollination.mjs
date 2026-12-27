// One silk of an ear of corn, from the grain that lands on it to the kernel at its other end. The camera goes into the silk, follows the tube, and comes out at the egg.
// One unit is half a millimeter, and the silk and the grain keep their true sizes. The tube is drawn about twice as wide as it is, and at the kernel the tube and the egg are far larger than life (the words say so).
import { add, clamp, hash, lerp, phase, range, smooth, turn, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { sunlight, viewOf } from "./parts.mjs";
import { CENTIMETERS, HERO, KERNELS, LEAN, REST, SHOWER, SPOT, WAY, cob, dust, huskBehind, huskFront, kernel, kernelAt, route, silkOf, silks, sizeOf, tassel } from "./_pollination.mjs";
import { MU, SACMID, inKernel, inSilk, kernelInside, silkInside, tubeAt } from "./_pollen-tube.mjs";

const K = KERNELS[HERO], COUNT = KERNELS.length, LATE = 1e6;
const GAPS = new Set([[0, 14], [0, 15], [1, 13], [1, 14], [-1, 17], [2, 10], [-2, 12], [-3, 9], [0, 5], [2, 17], [-1, 4]].map(([j, i]) => kernelAt(j, i))); // silks that no pollen reached
const MISSED = new Set(KERNELS.filter((k) => hash(k.n, 41) < 0.075).map((k) => k.n)); // the wind never gets them all
const box = ([x, y], w, h, dx = 0, dy = 0) => [x - w / 2 + dx, y - h / 2 + dy, w, h], tip = 1915;
const LAND = inSilk([10, 128]), ENTER = inSilk([84, 88]), TIP = add(tubeAt(tip), turn([-34, 0], WAY), MU), EGG = inKernel(K, 0, [-0.05, -0.05]), SAC = inKernel(K, 0, SACMID), FULL = inKernel(K, 1, [-0.05, 0]);
const AWAY = { bx: 330, by: -1010 }, OVER = { bx: 200, by: -600 }; // over the silk we follow, so that its dust falls where the grain will land

/** Seconds since pollen reached silk n, from the reader's hand or from the wind. Below 0: it hasn't. */
const reached = (n, s, env) => { const q = s["q" + n] ?? 0, wind = (env.since?.fresh ?? Infinity) < (env.since?.wind ?? Infinity) ? Infinity : env.since?.wind ?? Infinity; return Math.max(q > 0 ? q - LATE + (env.t ?? 0) : -1, Number.isFinite(wind) && !MISSED.has(n) ? wind - 0.5 - 1.7 * hash(n, 42) : -1); };
const QS = range(COUNT, (n) => "q" + n), CLEAN = Object.fromEntries(QS.map((q) => [q, 0]));

export default {
  ask: "How does a speck of pollen make a seed?",
  live: true, still: 3,
  opening: { solo: 0, land: 0, swell: 0, tube: 0, run: 0, cut: 0, arrive: 0, join: 0, fill: 0, held: 0, dusk: 0, ...AWAY, clk: -1, ...CLEAN },
  frame: [-70, -545, 470, 580], tall: [-40, -560, 420, 610],
  title: { set: {}, frame: [22, -500, 390, 400], tall: [-10, -520, 390, 520], at: "br", room: [0.02, 0.02, 0.82, 1.02] },
  beats: [
    { say: "Every pale kernel on a young ear of corn grows one long thread, called a silk. It runs up under the husk and out into the air.", at: "r", set: { solo: 1 }, frame: [-70, -520, 430, 560], tall: [-20, -540, 370, 560] },
    { say: "Wind shakes pollen out of the tassel, the flower at the top of the plant. It drifts down as gold dust.", at: "l", set: { ...OVER }, frame: [98, -704, 226, 262], tall: [96, -716, 215, 300] },
    { say: "One grain sticks to the hairs of one silk.", at: "l", set: { ...OVER, land: 1 }, frame: box(LAND, 280 * MU, 270 * MU), tall: box(LAND, 300 * MU, 390 * MU) },
    { say: "Within minutes it drinks from the silk and swells. A tube pushes out of its one small hole and into the silk.", at: "l", set: { ...OVER, land: 1, swell: 1, tube: 262 }, frame: box(ENTER, 300 * MU, 322 * MU, 0, 6 * MU), tall: box(ENTER, 230 * MU, 300 * MU) },
    { say: "The tube is a single cell, and it grows only at its tip. Two smaller cells ride inside it, the sperm cells.", at: "r", set: { land: 1, swell: 1, tube: tip, dusk: 1 }, frame: box(TIP, 160 * MU, 160 * MU), tall: box(TIP, 130 * MU, 180 * MU) },
    { say: `In one day, that cell grows ${CENTIMETERS} centimeters.`, size: "l", at: "l", set: { land: 1, swell: 1, tube: tip, run: 1, solo: 1 }, frame: [30, -492, 290, 420], tall: [30, -500, 270, 440] },
    { say: "The tube reaches the kernel, cut open here, and slips in through a tiny gap beside the egg. Tube and egg are drawn far larger than life.", at: "r", set: { land: 1, swell: 1, tube: tip, run: 1, solo: 1, cut: 1, arrive: 1 }, frame: box(EGG, 17, 14), tall: box(EGG, 14.5, 18) },
    { say: "The tube bursts, and one sperm cell joins the egg, which will grow into a new plant. The other joins the large cell beside it, which will become the plant's food.", at: "br", on: "stem", set: { land: 1, swell: 1, tube: tip, run: 1, solo: 1, cut: 1, arrive: 1, join: 1 }, frame: box(SAC, 9.4, 6.6, -1.25, 0.45), tall: box(SAC, 5.2, 6.4) },
    { say: "Weeks later the kernel is a seed. The small plant already has a root and a shoot, and the gold around it is the food it will start on.", at: "r", set: { land: 1, swell: 1, tube: tip, run: 1, solo: 1, cut: 1, arrive: 1, join: 1, fill: 1 }, frame: box(FULL, 31, 24), tall: box(FULL, 25, 30) },
    { say: "No pollen reached the silks of these few. Nothing joined the egg, so no seed began, and the ear has gaps.", at: "l", set: { land: 1, swell: 1, tube: tip, run: 1, fill: 1, join: 1, arrive: 1 }, frame: [28, -330, 190, 220], tall: [20, -335, 180, 250] },
  ],
  play: { say: "Here is a fresh ear. Drag the tassel over the silks. Every silk it dusts fills one kernel. Try to leave no gaps.", at: "l", set: { fill: 0, land: 0, swell: 0, tube: 0, run: 0, arrive: 0, join: 0, solo: 0, held: 1, bx: 318, by: -500, ...CLEAN }, frame: [-20, -628, 430, 600], tall: [-20, -640, 420, 660] },
  handles: [{
    keys: ["bx", "by", "clk", ...QS], ranges: [[20, 420], [-600, -270], [-1, 1e6], ...QS.map(() => [0, 2e6])], keeps: true, from: 11,
    label: ["The tassel, from left to right", "The tassel, up and down", null, ...QS.map(() => null)],
    value: (s, env) => { const n = QS.reduce((c, _, i) => c + (reached(i, s, env) >= 0 ? 1 : 0), 0); return n === COUNT ? `All ${COUNT} kernels in view are filling` : `Pollen has reached ${n} of the ${COUNT} silks in view`; },
    at: (s) => [s.bx, s.by],
    drag: ([x, y], s, env) => {
      const bx = clamp(x, 20, 420), by = clamp(y, -600, -270), t = env.t ?? 0, stuck = s.clk === t, out = { bx, by, clk: t }, steps = Math.min(30, 1 + Math.ceil(Math.hypot(bx - s.bx, by - s.by) / 9)); // if the clock stands still (reduced motion), a silk is done at once
      for (let n = 0; n < COUNT; n++) {
        const q = s["q" + n] ?? 0; if (q > 0) { if (stuck && q - LATE + t < 9) out["q" + n] = LATE - t + 9; continue; }
        for (let i = 1; i <= steps && !out["q" + n]; i++) { const cx = lerp(s.bx, bx, i / steps) + SHOWER.x, cy = lerp(s.by, by, i / steps) + SHOWER.y; if (REST[n].some((p, j) => j > REST[n].length * 0.42 && ((p[0] - cx) / SHOWER.rx) ** 2 + ((p[1] - cy) / SHOWER.ry) ** 2 < 1)) out["q" + n] = LATE - t + (stuck ? 9 : 0); }
      }
      return out;
    },
  }],
  buttons: [
    { name: "wind", label: "Let the wind do it", from: 11, lasts: 6, says: "Pollen blows across the silks and most kernels fill. A few silks are missed, and their kernels stay small and pale." },
    { name: "fresh", label: "New ear", from: 11, lasts: 0.6, set: { ...CLEAN }, says: "Every kernel is small and pale again." },
  ],
  draw(g, s, env) {
    const { look, t } = env, px = g.px, V = viewOf(g), wide = smooth((px - 0.004) / 0.013), far = smooth((px - 0.06) / 0.2);
    const now = KERNELS.map((k) => { const e = env.hands ? reached(k.n, s, env) : -1, gap = GAPS.has(k.n), h = k.n === HERO ? 0.3 : hash(k.n, 43), w = gap ? 0 : phase(s.fill, 0.3 * h, 0.7 + 0.3 * h); return { f: Math.max(w, phase(e, 1.3, 2.3)), run: clamp(e / 1.35), dry: Math.max(gap ? 0.45 * s.fill : phase(w, 0.2, 0.8), phase(e, 1.5, 2.7)), held: gap }; });
    const rows = new Map(); for (const k of KERNELS) { const r = rows.get(k.j) ?? [0, 0]; r[0] += now[k.n].f; r[1]++; rows.set(k.j, r); } for (const k of KERNELS) { const [a, b] = rows.get(k.j); now[k.n].row = a / b; }
    if (far > 0) { sunlight(g, look, { from: [-330, -820], to: [330, -120], wide: 620, strength: 0.78 * far, t }); g.glow([250, -400], 300, look.petal, 0.2 * far * (1 - 0.6 * s.solo)); }
    const me = now[HERO], H = silkOf(K, { ...me, dry: 0, fine: 16 });
    if (wide > 0) g.with({ alpha: wide }, () => {
      huskBehind(g, look, s.cut * smooth((0.1 - px) / 0.08)); cob(g, look, s.fill); for (const k of KERNELS) kernel(g, look, k, now[k.n].f, V, { fade: s.cut * smooth((0.1 - px) / 0.08) * lerp(0.5, 0.45, s.fill) }); if (s.solo > 0 && far > 0) { const z = sizeOf(K, me.f); g.glow(z.at, 26, look.root, 0.75 * s.solo * far); kernel(g, { ...look, stem: look.root }, { ...K, phi: Math.PI / 2 + 1e-6 }, me.f, V, { lit: s.solo * far }); }
      silks(g, look, (n) => now[n], { t, sway: smooth((px - 0.05) / 0.3), solo: s.solo, bare: s.cut, V, px }); huskFront(g, look);
    });
    // ---- the silk we follow
    const line = [...H.inner, ...H.outer], close = s.cut * smooth((0.14 - px) / 0.1), thick = Math.max(0.42 + 0.06 * smooth((px - 0.006) / 0.014), (1.35 + 1.2 * s.solo) * px, 0.95 * close), gone = env.hands ? me.dry : phase(me.f, 0.05, 0.4), skin = mix(shade(mix(look.petal, look.root, 0.72), 0.12), shade(mix(look.stem, look.root, 0.2), -0.16), (1 - smooth((px - 0.008) / 0.05)) * (1 - s.cut)), c = mix(skin, mix(look.soil, look.petal, 0.2), gone);
    if (s.solo > 0 && far > 0) g.line(line, { stroke: look.root, thick: 9, alpha: 0.13 * s.solo * far * (1 - gone) });
    const own = lerp(0.6, 1, Math.max(s.solo, 1 - far)); // among the others it looks like one of them
    const strand = (p, a) => { if (a > 0.01) g.line(p, { stroke: look.edge, thick: thick + 1.8 * px, alpha: a * own }).line(p, { stroke: c, thick, alpha: a }); };
    if (gone > 0) { strand([H.inner[H.inner.length - 1], ...H.outer], 1); strand(H.inner, 1 - gone); } else strand(line, 1);
    const r = env.hands ? me.run : phase(s.run, 0.35, 1), left = 1 - gone, R = route(H);
    if (r > 0 && left > 0) { const q = upto(R, r * (1 - 0.0055 * close)), w = Math.max(0.05, 2.7 * px, 0.36 * close), e = q[q.length - 1]; g.with({ alpha: left }, () => { g.line(q, { stroke: look.petal, thick: Math.max(w * 4, 8 * far), alpha: 0.22 * far }); if (close > 0) g.line(q, { stroke: look.edge, thick: w + 0.07, cap: "butt", alpha: close }); g.line(q, { stroke: look.petal, thick: w }); if (close > 0) g.line(q.map((p) => add(p, turn([-0.05, -0.07], LEAN))), { stroke: shade(look.petal, 0.6), thick: w * 0.22, alpha: 0.8 * close }); if (px > 0.05) g.glow(e, 16, look.petal, 0.9 * far).dot(e, 3.4, look.ink, { alpha: far }); }); }
    kernelInside(g, look, K, s, me.f, t, px, H.inner);
    silkInside(g, look, s, t, px, env.tall);
    if (far > 0 && s.land > 0) g.dot(SPOT, 4.6, look.petal, { alpha: far * smooth(s.land) * left });
    // ---- the tassel and its dust
    const gust = env.hands ? env.since?.wind ?? Infinity : Infinity, shake = gust < 3 ? Math.sin((Math.PI * gust) / 3) : 0;
    if (far > 0) {
      g.with({ alpha: far }, () => { if (s.by > -950) { dust(g, look, [s.bx, s.by], t, smooth((s.by + 950) / 200), 0, s.held); tassel(g, look, [s.bx, s.by], t, { shake }); } dust(g, look, [0, 0], t, 0, 1 - 0.7 * s.fill); });
      if (gust < 4) range(260, (i) => { const u = clamp((gust - 1.1 * hash(i, 45)) / 2.6); if (u > 0 && u < 1) g.dot([lerp(-60, 470, u) + 90 * hash(i, 46), -640 + 330 * hash(i, 47) + 150 * u + 14 * Math.sin(u * 7 + i)], 1.2 + 1.4 * hash(i, 48), look.petal, { alpha: Math.sin(Math.PI * u) }); });
    }
  },
  notes: {
    answer: "The grain never reaches the egg itself. It lands on the flower and grows a tube down through it, and two sperm cells travel inside the tube. One joins the egg, which becomes a new plant. The other joins a second cell, which becomes its food. Getting the grain to the flower is called pollination.",
    meet: [
      ["Dinner", "A gap in an ear of corn often means that a silk never got its pollen. Drought is a common cause, because it dries out the silks or keeps them from coming out in time."],
      ["Bees", "Corn leaves the carrying to the wind. Many other flowers pay a bee for it with nectar. A honeybee may then go home and dance to tell the rest where the flowers are."],
      ["Bread, rice and popcorn", "The second sperm cell started most of what is in them. White flour, white rice and the fluff of popcorn are the food that a seed had stored for its plant."],
      ["Strawberries", "Each dot on a strawberry needs its own pollen. Where some of them got none, the berry around them stays small, so it grows lopsided."],
    ],
    number: ["30 cm", "One pollen tube in corn can grow longer than this. That is about a foot, and it is a single cell."],
    wrong: ["Pollen is a kind of seed.", "A seed holds a whole small plant. A grain of pollen brings only the father's half of one, and the other half is waiting in the egg."],
    about: { name: "Pollination", wiki: "https://en.wikipedia.org/wiki/Pollination" }, see: ["animals/waggle-dance", "plants/germination", "cells/cell-division", "cells/dna"],
  },
};
