// Three kinds of cell on one stage, lit from below. The same cells walk from scene to scene, and each one answers the light it is standing in at that moment.
import { clamp, hash, lerp, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, wavelength } from "../../engine/color.mjs";
import { FULL, TALL, answer, cell, curtain, even, folds, haze, lantern, plume, rays, see, sky, stage } from "./_cone-cells.mjs";

const TURN = rad(30), RED = 645, GREEN = 530, SAME = 0.47, BRIGHT = SAME / answer("L", RED), DIM = SAME / answer("L", GREEN); // a bright red light and a dim green one that the red kind can't tell apart
const LEAN = 700 / 686; // the rainbow on the floor is seen a little nearer than the row
const WIDE = (tall) => (tall ? 1.05 : 2.1), HUES = [445, 480, 510, 540, 575, 600, 625], FEW = [450, 490, 530, 580, 615], P = 62;
const out = (j, n) => ((n - 1) >> 1) + (j % 2 ? (j + 1) / 2 : -j / 2); // from the middle outward
/** The crowd. Few cells are of the blue kind, so more of those wait at the back until they are needed. */
const CAST = (() => {
  const list = [], n = { L: 0, M: 0, S: 0 }, put = (kind, field) => list.push({ kind, field, j: n[kind]++, h: hash(list.length, 7) });
  const slots = range(5, (r) => range(20, (c) => ({ X: -34 * c - 17 * (r % 2) - 30 * r * Math.tan(TURN) * 1.15 + 5 * (hash(c, r) - 0.5), Z: 30 * r + 8 * (hash(c, r + 9) - 0.5), o: c * 1.4 + r }))).flat().sort((a, b) => a.o - b.o);
  slots[0] = { X: 0, Z: 0 }; slots.forEach((q, i) => put(i === 0 ? "L" : i === 2 || hash(i, 2) < 0.07 ? "S" : hash(i, 3) < 0.56 ? "L" : "M", [q.X, q.Z])); while (n.S < 21) put("S", null); return list;
})();
/** What the hands have made, in words: the light they hold, and the color the three answers add up to. */
const called = (nm) => (nm < 440 ? "violet" : nm < 485 ? "blue" : nm < 505 ? "blue-green" : nm < 565 ? "green" : nm < 587 ? "yellow" : nm < 615 ? "orange" : "red");
const mixture = (s) => {
  const c = see(["L", "M", "S"].map((k) => [s.one, s.two].reduce((m, nm) => m + even(nm) * 0.55 * answer(k, nm), 0))), [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b); if (d / hi < 0.2) return "almost white";
  const h = 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4); return h < 14 || h >= 345 ? "red" : h < 36 ? "orange" : h < 70 ? "yellow" : h < 165 ? "green" : h < 200 ? "blue-green" : h < 240 ? "blue" : h < 270 ? "violet" : "pink, which no rainbow has";
};
const spoken = (s, nm) => `This light is ${called(nm)}, ${Math.round(nm)} nanometers. Together the two look ${mixture(s)}`;

export default {
  ask: "How can three kinds of cell see a million colors?",
  live: true, still: 1.3,
  opening: { field: 1, row: 0, pair: 0, triad: 0, trio: 0, yaw: 1, high: 60, D: 300, wash: 0, spot: 0, bow: 0, duo: 0, lamps: 0, tip: 0, green: 0, blue: 0, mate: 0, veil: 0, level: 0, seen: 0, sky: 0, one: 640, two: 530 },
  frame: [-330, -170, 660, 330], tall: [-170, -290, 340, 460],
  title: { at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], set: { wash: 1 }, frame: [-400, -292, 540, 338], tall: [-190, -270, 260, 420] },
  beats: [
    { say: "Light enters a cone cell at its foot and is caught in the tip. The more it catches, the stronger the cell answers, and the taller the glow is drawn here.", at: "r", set: { spot: 1 }, room: [0, 0, 1, 1], frame: [-210, -276, 420, 306], tall: [-110, -276, 220, 340] },
    { say: "The tip is folded into hundreds of thin layers. A pigment in every layer soaks up light as it passes through.", at: "r", set: { spot: 1, tip: 1 }, room: [0, 0, 1, 1], frame: [-17, -158, 56, 35], tall: [-13, -156, 26, 40] },
    { say: "Stand a row of one kind in a rainbow. We call it the red kind, yet it answers yellow-green light best and deep red light hardly at all.", at: "tl", set: { field: 0, row: 1, yaw: 0, high: 110, D: 700, bow: 1, veil: 1 }, frame: [-335, -275, 670, 340], tall: [-168, -285, 336, 420] },
    { say: "Bright red or dim green, one cell can't tell them apart.", size: "l", at: "r", set: { field: 0, pair: 1, yaw: 0, D: 700, duo: 1, level: 1 }, frame: [-130, -225, 260, 290], tall: [-130, -230, 260, 320] },
    { say: "A cell only counts how much light it catches. Stand one of the green kind beside each. It hardly answers the red light, and it answers the green one well. Two answers tell the lights apart.", at: "r", set: { field: 0, pair: 1, yaw: 0, D: 700, duo: 1, mate: 1 } },
    { say: "There is a blue kind too. Each of the three catches a wide stretch of the rainbow, and the stretches overlap.", at: "tl", set: { field: 0, row: 1, yaw: 0, high: 110, D: 700, bow: 1, veil: 1, green: 1, blue: 1 }, frame: [-335, -285, 670, 350], tall: [-168, -295, 336, 430] },
    { say: "So every color of light gets its own set of three answers. Your brain compares the three, and what it finds is the color you see.", at: "tl", set: { field: 0, triad: 1, yaw: 0, high: 110, D: 700, bow: 1, green: 1, blue: 1, seen: 1 }, frame: [-320, -345, 640, 410], tall: [-170, -340, 340, 440] },
    { say: "Each answer can be weak, strong or anything in between. Three of them together make over a million different mixes, and every mix is a color.", at: "bl", set: { wash: 1, sky: 1 }, room: [0, 0, 1, 1], frame: [-560, -440, 800, 500], tall: [-260, -520, 380, 760] },
  ],
  play: { say: "Slide the two lights along the rainbow. Somewhere they make a color that no rainbow has. Find it.", at: "l", room: [0, 0, 1, 1], set: { field: 0, trio: 1, yaw: 0, high: 60, D: 700, wash: 0, lamps: 1, sky: 2, seen: 0 }, frame: [-360, -352, 720, 462], tall: [-172, -440, 344, 570] },
  handles: [
    { key: "one", min: 410, max: 690, label: "Color of the first light, as a wavelength in nanometers", value: (s) => spoken(s, s.one), from: 9, at: (s, env) => [(s.one - 550) * WIDE(env.tall) * LEAN, 62], drag: (p, s, env) => 550 + p[0] / WIDE(env.tall) / LEAN },
    { key: "two", min: 410, max: 690, label: "Color of the second light, as a wavelength in nanometers", value: (s) => spoken(s, s.two), from: 9, at: (s, env) => [(s.two - 550) * WIDE(env.tall) * LEAN, 92], drag: (p, s, env) => 550 + p[0] / WIDE(env.tall) / LEAN },
  ],
  thumb: 0, strip: [1, 3, 6, 8],
  draw(g, s, env) {
    const { look, tall, t } = env, Q = WIDE(tall), n = tall ? 11 : 21, hues = tall ? FEW : HUES, gap = tall ? 66 : 88, apart = tall ? 17 : 24, put = stage({ yaw: TURN * s.yaw, high: s.high, D: s.D }), late = (v) => smooth(clamp((v - 0.55) / 0.45));
    const order = ["field", "row", "pair", "triad", "trio"].filter((f) => s[f] > 0.001), A = order[0], B = order[1] ?? A, w = A === B ? 0 : s[B] / (s[A] + s[B]), wash = late(s.wash), bow = late(s.bow), duo = late(s.duo), lamps = late(s.lamps);
    const spots = { field: (c) => (c.field ? [...c.field, 1] : null), row: (c) => { const i = out(c.j, n), here = c.kind === "L" ? 1 : c.kind === "M" ? s.green : s.blue; if (c.j >= n || here < 0.001) return null; const step = (300 / (n - 1)) * Q; return [(i - (n - 1) / 2) * step + (c.kind === "M" ? step / 3 : c.kind === "S" ? -step / 3 : 0), c.kind === "L" ? 0 : c.kind === "M" ? 30 : 60, here]; },
      pair: (c) => (c.kind === "L" && c.j < 2 ? [c.j ? P : -P, 0, 1] : c.kind === "M" && c.j < 2 && s.mate > 0.001 ? [(c.j ? P : -P) - 34, 0, s.mate] : null),
      triad: (c) => (c.j < hues.length ? [(out(c.j, hues.length) - (hues.length - 1) / 2) * gap + (c.kind === "L" ? apart : c.kind === "S" ? -apart : 0), c.kind === "M" ? 12 : 0, 1] : null), trio: (c) => (c.j === 0 ? [c.kind === "L" ? 44 : c.kind === "S" ? -44 : 0, -161, 1] : null) };
    const back = (c) => [(c.field?.[0] ?? (c.j - 10) * 30) * 0.8, 900 + 60 * c.h, 0];
    const nmAt = (X) => { const i = clamp(Math.round(X / gap + (hues.length - 1) / 2), 0, hues.length - 1), k = s.triad / (s.triad + s.row || 1); return lerp(550 + X / Q, hues[i], k); };
    const cells = CAST.map((c) => {
      const from = spots[A](c), to = spots[B](c), p = from ?? back(c), q = to ?? back(c), close = A === "field" && B === "row", u = smooth(clamp(!close ? w * 1.5 - 0.5 * c.h : to ? w * 1.7 - 0.34 - 0.36 * c.h : w * 9)), // out of the close-up, the other kinds slip away before the row forms
        X = lerp(p[0], q[0], u), Z = lerp(p[1], q[1], u), on = lerp(p[2], q[2], u), pts = put(X, Z), lights = [];
      if (wash > 0 && c.field) lights.push([597 + c.field[0] * 0.3, wash]); if (bow > 0) lights.push([nmAt(X), bow]); if (duo > 0 && on > 0.02) lights.push([X < 0 ? RED : GREEN, (X < 0 ? BRIGHT : DIM) * duo]); if (lamps > 0) for (const nm of [s.one, s.two]) lights.push([nm, lamps * even(nm) * 0.55]);
      let a = 0, glow = 0, tone = [0, 0, 0]; for (const [nm, v] of lights) { a += v * answer(c.kind, nm); for (const [i, k] of ["L", "M", "S"].entries()) tone[i] += v * answer(k, nm); }
      glow = clamp(Math.max(...tone) * 1.3); let light = glow > 0 ? see(tone) : look.light; if (c === CAST[0] && s.spot > 0) { a += s.spot; glow = Math.max(glow, s.spot); light = mix(light, look.light, s.spot); }
      return { ...c, X, Z, x: pts[0], y: pts[1], k: pts[2], z: pts[3], on, a, p: glow, light, tone };
    }).filter((c) => c.on > 0.01).sort((a, b) => b.z - a.z);

    // the colors you see hang behind the cells. Unlit, they rise from under the floor
    if (s.seen > 0) hues.forEach((nm, i) => lantern(g, look, [(i - (hues.length - 1) / 2) * gap, lerp(130, -TALL - FULL - 44, smooth(clamp(s.seen * 1.7 - 0.35 - 0.3 * hash(i, 5))))], tall ? 17 : 21, wavelength(nm), late(s.seen)));
    
    // light from below: one flood of color under the crowd, one rainbow under the rows
    const front = cells.find((c) => c.kind === "L" && c.j === 0);
    if (wash > 0) haze(g, look, range(46, (i) => { const X = 70 - (45 - i) * 22, nm = 597 + X * 0.3; return [put(X, -14)[0], wavelength(nm), wash * 0.9 * smooth(clamp((76 - X) / 90)) * smooth(clamp((nm - 385) / 40))]; }), { foot: 6 });
    if (bow > 0 || lamps > 0) { const e = 165 * Q, m = tall ? 40 : 66, k = s.triad / (s.triad + s.row || 1); haze(g, look, range(m + 1, (i) => { const X = lerp(-e, e, i / m), nm = nmAt(X), c = (((X / gap + (hues.length - 1) / 2 + 0.5) % 1) + 1) % 1, inside = smooth(clamp((0.5 - Math.abs(c - 0.5)) / 0.12)) * (Math.abs(X) < (hues.length / 2) * gap ? 1 : 0); return [put(X, -14)[0], wavelength(nm), Math.max(bow, lamps * 0.8) * 0.9 * smooth(clamp((nm - 386) / 26)) * smooth(clamp((716 - nm) / 26)) * lerp(1, inside, k)]; }), { foot: 6 }); }
    const main = cells.find((c) => c.j === 0 && c.on > 0.5); if (s.lamps > 0 && main) { const k = 1 - smooth(clamp((s.lamps - 0.05) / 0.65)); lantern(g, look, tall ? [0, -392 + 640 * k] : [226, -152 + 460 * k], tall ? 40 : 88, see(main.tone), lamps); }
    if (s.sky > 0) sky(g, (u, v) => { const lift = 110 * smooth(clamp((u - 0.3) / 0.35)) + (1 - v) * (24 * Math.sin(u * 43) + 15 * Math.sin(u * 97)); return tall ? [-318 + 500 * u, -150 - lift * 0.5 - 320 * v] : [-552 + 784 * u, -95 - lift - (345 - lift) * v]; }, (u) => { const p = put(-640 + 640 * u, 40 + 60 * u, TALL); return [p[0], p[1]]; }, s.sky, t);
    const veil = late(s.veil), rows = [["S", 60, s.blue], ["M", 30, s.green], ["L", 0, 1]].map(([kind, Z, here]) => ({ curtain: kind, z: put(0, Z)[3] - 1, v: veil * here, Z }));
    for (const c of [...cells, ...(veil > 0 ? rows : [])].sort((a, b) => b.z - a.z)) {
      if (c.curtain) { curtain(g, look, c.curtain, (nm) => { const p = put((nm - 550) * Q, c.Z, TALL); return p; }, c.v); continue; }
      const own = c.kind === "L" || c.kind === "M" ? duo : 0;
      if (own > 0 && s.pair > 0) rays(g, look, { ...c, color: wavelength(c.X < 0 ? RED : GREEN), p: own * c.on, n: c.X < 0 ? 11 : 5, t }); if (c.j === 0 && c.kind === "L" && s.spot > 0) rays(g, look, { ...c, color: look.light, p: s.spot, n: 9, t });
      cell(g, look, c); if (c === front && s.tip > 0) folds(g, look, { ...c, t, v: smooth(clamp(s.tip * 2 - 1)) }); plume(g, look, { ...c, sway: Math.sin(t * 1.3 + c.h * 9) });
    }
    if (s.level > 0) { const y = -(TALL + SAME * FULL); g.line([[-P - 26, y], [P + 26, y]], { stroke: look.ink, width: 1.2, dash: [5, 5], alpha: 0.7 * late(s.level) }); }
    if (lamps > 0) { // two lamps, the light they throw on the three cells, and the color you see
      for (const [nm, y] of [[s.one, 62], [s.two, 92]]) { const c = wavelength(nm), x = (nm - 550) * Q * LEAN; g.with({ blend: "screen" }, () => g.poly([[x - 3, y], [-80, 14], [80, 14], [x + 3, y]], { fill: g.linear([x, y], [0, 10], [[0, alpha(c, 0.75 * lamps)], [1, alpha(c, 0.1 * lamps)]]) })); g.glow([x, y], 46, c, 0.9 * lamps).circle([x, y], 11, { fill: mix(c, look.ink, 0.35), alpha: lamps }); }
    }
  },
  notes: {
    answer: "Each kind of cone cell catches a wide stretch of the rainbow, and the stretches overlap. One cell can only say how much light it caught. The brain compares the answers of all three kinds, and each different set of three looks like a different color. Weak, strong and everything between make over a million sets.",
    meet: [
      ["Your phone", "Its screen gives off only red, green and blue light. That is enough to make the three kinds of cell answer as most colors would. The purest greens and blue-greens are out of its reach."],
      ["Moonlight", "Cone cells nearly stop working when it is very dark, and other cells called rods take over. There is only one kind of rod, so a garden by moonlight has almost no color."],
      ["Dogs", "A dog has two kinds of cone cell, one for blue and one for yellow-green. It has trouble picking out a red ball on green grass by its color."],
      ["Color blindness", "In about 1 man in 12 with family roots in northern Europe, the red kind and the green kind answer too much alike, or one is missing, so red and green are easy to mix up. In most other places it is rarer."],
    ],
    number: ["1802", "The year Thomas Young argued that the eye needs only three kinds of color detector. He had never seen one. The three kinds were first [measured in single human cells](https://doi.org/10.1126/science.144.3614.45) in 1964."],
    wrong: ["The red kind of cell sees red.", "It answers yellow-green light best. It is called red because it reaches farther into the red than the other two. No cell sees a color by itself."],
    about: { name: "Cone cell", wiki: "https://en.wikipedia.org/wiki/Cone_cell" }, see: ["optics/additive-color", "optics/afterimage", "color/color-blindness", "photography/bayer-filter"],
  },
};
