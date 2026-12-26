import { TAU, add, clamp, hash, lerp, part, perp, phase, range, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bend, drop, earth, jet, jetPath, offset, pipe, round, speedAt, splash, tap, turned, water, wave, weight } from "./parts.mjs";

// A town in section. Ten units are one meter, y = 0 is the street, and everything about the water follows from one number: s.h, the height of its surface in meters.
const M = 10, R = 92, CYL = 44, BOWL = 30, ROOF = 40, LEG = [90, 146], BACK = [48, 70], MAIN = 52;
const HOUSE = { x0: 250, x1: 556, wall: 12, rise: 276, n: 12, tall: 44 }, SLAB = 4, TAP = 24, K = 0.24, HUT = [-262, -192];
const RIGHT = range(21, (i) => { const a = (i / 20) * (Math.PI / 2); return [R * Math.cos(a), CYL + BOWL * Math.sin(a)]; });
const BODY = [[-R, -12], [R, -12], ...RIGHT, ...RIGHT.map(([x, y]) => [-x, y]).reverse()]; // the tank's outline around the full water line

/** A steel bar with a lit side and a dark side. */
const bar = (g, look, a, b, thick, color) => { const n = perp(unit(sub(b, a))), k = n[0] + n[1] > 0 ? -1 : 1, l = (d) => [add(a, n, d * thick * k), add(b, n, d * thick * k)]; g.line([a, b], { stroke: look.edge, thick: thick + 2.4 * g.px, cap: "butt" }).line([a, b], { stroke: color, thick, cap: "butt" }).line(l(0.24), { stroke: shade(color, 0.45), thick: thick * 0.22, cap: "butt" }).line(l(-0.36), { stroke: shade(color, -0.42), thick: thick * 0.28, cap: "butt" }); };

export default {
  ask: "Why does a town put its water up on stilts?",
  live: true, still: 5,
  opening: { h: 45, fill: 1, open: 0, cut: 0, kilos: 0, house: 0, jets: 0, line: 0, lit: 1, pump: 0 },
  frame: [-280, -600, 860, 700], tall: [-150, -590, 560, 690],
  title: { room: [0.42, 0, 1, 1], frame: [-150, -538, 300, 310], tall: [-130, -540, 260, 400], at: "bl" },
  beats: [
    { say: "The tank stands higher than almost every tap in town. One pipe comes down from it and runs under the street.", at: "r", set: {}, frame: [-160, -552, 730, 640], tallRoom: [0, 0.06, 1, 0.86], tall: [-172, -818, 541, 937] },
    { say: "At night a pump lifts water from a well into the tank.", at: "l", set: { open: 1, cut: 1, lit: 0, pump: 1, fill: 0.72 }, frame: [-280, -500, 450, 590], tall: [-275, -520, 440, 640] },
    { say: "By morning the tank is full, and so is the pipe below it, all the way down to the street. The pump can rest.", at: "l", set: { open: 1, cut: 1 }, frame: [-106, -480, 226, 186], tall: [-100, -480, 200, 290] },
    { say: "Water is heavy. Every 10 meters down, the push grows by the weight of 1 kilogram on a spot the size of a fingernail.", at: "l", set: { open: 1, cut: 1, kilos: 1 }, frame: [-70, -394, 210, 394], tall: [-75, -392, 215, 392] },
    { say: "Now open a tap on every floor. The more water stands above a tap, the harder its water shoots out.", at: "r", set: { open: 1, cut: 1, house: 1, jets: 1 }, frame: [236, -548, 330, 610], tall: [240, -545, 330, 560] },
    { say: "The red line marks the top of the water in the tank. Two taps are higher than that. No water presses on them, so they stay dry.", at: "r", set: { open: 1, cut: 1, house: 1, jets: 1, line: 1 }, frame: [252, -540, 312, 194], tall: [252, -545, 220, 250] },
    { say: "Lift the tank, and the top floor gets water too. Height does the pushing.", size: "l", at: "r", set: { h: 57, open: 1, cut: 1, house: 1, jets: 1, line: 1 }, frame: [-160, -660, 730, 760], tallRoom: [0, 0.06, 1, 0.86], tall: [-170, -893, 591, 1023] },
  ],
  play: { say: "Get water to the top floor with the lowest tank you can.", at: "l", set: { h: 36, open: 1, cut: 1, house: 1, jets: 1, line: 1 }, frame: [-150, -690, 720, 780], tallRoom: [0, 0.06, 1, 0.86], tall: [-170, -893, 591, 1023] },
  handles: [{ key: "h", min: 20, max: 60, label: "Height of the water in the tank, in meters", value: (s) => { const n = range(HOUSE.n, (k) => k * HOUSE.tall + TAP).filter((y) => y < s.h * M).length; return `The water stands ${Math.round(s.h)} meters up. ${n === HOUSE.n ? "All 12 floors have water" : `${n} of 12 floors have water, and the top ${n === HOUSE.n - 1 ? "one is" : `${HOUSE.n - n} are`} dry`}.`; }, from: 8, at: (s) => [R + 9, -s.h * M + CYL - 4] }],
  draw(g, s, { look, view, t, px }) {
    const T = -s.h * M, top = T + (1 - s.fill) * 88, [x0, , x1, y1] = view, H = HOUSE;
    // ---- night sky and the sleeping town behind
    for (let i = 0; i < 70; i++) { const p = [lerp(-900, 1300, hash(i, 1)), -130 - 720 * hash(i, 2)]; g.circle(p, 0.5 + 0.9 * hash(i, 3), { fill: look.ink, alpha: 0.25 + 0.45 * hash(i, 4) }); }
    town(g, look, x0, x1, s.lit);
    earth(g, look, [[Math.min(x0, -400) - 30, 0], [Math.max(x1, 900) + 30, 0], [Math.max(x1, 900) + 30, Math.max(y1, 100) + 60], [Math.min(x0, -400) - 30, Math.max(y1, 100) + 60]], { stones: 130 });
    g.line([[x0 - 10, 0], [x1 + 10, 0]], { stroke: mix(look.ground, look.iron, 0.5), thick: 3 });
    // ---- the well pipe and the pump that fills the tank
    const feed = bend([[-227, 700], [-227, MAIN], [-4, MAIN]], 22), blue = { bore: 11, wall: 2.4, from: top, over: 560 };
    pipe(g, look, feed, { ...blue, bore: 9 }); streaks(g, look, feed, 9, 46, t, s.pump);
    hut(g, look, t * 5, s.pump);
    // ---- one pipe: down from the tank, under the street, and up through the house
    const crown = -(11 * H.tall + TAP), main = bend([[0, T + CYL + BOWL - 3], [0, MAIN], [H.rise, MAIN], [H.rise, crown - 8]], 22);
    // back legs first, so the pipe hangs in front of them
    const foot = T + CYL - 6, legAt = (side, f, L) => [side * lerp(L[0], L[1], f), lerp(foot, 0, f)], dark = shade(look.iron, -0.38);
    for (const k of [-1, 1]) bar(g, look, legAt(k, 0, BACK), legAt(k, 1, BACK), 6, dark);
    for (const f of [1 / 3, 2 / 3]) bar(g, look, legAt(-1, f, BACK), legAt(1, f, BACK), 4, dark);
    const riserX = H.rise, face = lerp(-H.n * H.tall - 26, 0, s.house); // how far down the front of the house has been lifted off
    house(g, look, s, T, top, t, face, () => pipe(g, look, [[riserX, 6], [riserX, crown - 8]], { ...blue, level: top }));
    pipe(g, look, main.filter(([x, y]) => x < 20 || y > 1).concat([[riserX, 2]]), { ...blue, from: top });
    streaks(g, look, main.filter((p) => p[1] > 1 || p[0] < 1).concat([[riserX, 2]]), 11, 60, t, s.jets * (1 - s.pump));
    // the pipe's own skin, lifted off from the top down
    const skin = lerp(T + CYL + BOWL - 6, 2, s.cut); if (skin < 0) { g.rect(-8, skin, 16, -skin, { fill: round(g, [-8, 0], [8, 0], look.iron), stroke: look.edge, width: 1.2 }); for (let y = T + 140; y < -10; y += 50) if (y > skin + 4) g.rect(-10, y - 3, 20, 6, { r: 1, fill: round(g, [-10, 0], [10, 0], shade(look.iron, 0.1)), stroke: look.edge, width: 1 }); }
    turned(g, look, [[10, 0], [15, 0], [15, 5], [11, 6], [11, 11], [17, 12], [17, 17], [10, 17]], look.brass, { at: [0, -16] });
    if (s.kilos > 0) kilos(g, look, s.kilos, T);
    // ---- the tower
    for (const f of [1 / 3, 2 / 3]) bar(g, look, legAt(-1, f, LEG), legAt(1, f, LEG), 5, look.iron);
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) g.line([legAt(k, i / 3, LEG), legAt(-k, (i + 1) / 3, LEG)], { stroke: look.edge, thick: 1.7 + 1.6 * px }).line([legAt(k, i / 3, LEG), legAt(-k, (i + 1) / 3, LEG)], { stroke: shade(look.iron, 0.2), thick: 1.5 });
    for (const k of [-1, 1]) { bar(g, look, legAt(k, 0, LEG), legAt(k, 1, LEG), 10, look.iron); g.poly([[k * LEG[1] - 13, 6], [k * LEG[1] - 9, -7], [k * LEG[1] + 9, -7], [k * LEG[1] + 13, 6]], { fill: round(g, [k * LEG[1] - 13, 0], [k * LEG[1] + 13, 0], shade(look.porcelain, -0.2)), stroke: look.edge, width: 1.2 }); for (const f of [1 / 3, 2 / 3]) g.circle(legAt(k, f, LEG), 6.4, { fill: shade(look.iron, 0.12), stroke: look.edge, width: 1.1 }); }
    tank(g, look, s, T, top, t, px);
    for (let i = 1; i <= 4 && s.kilos > 0; i++) { const y = T + i * 10 * M, u = phase(s.kilos, (i - 1) * 0.17 + 0.2, (i - 1) * 0.17 + 0.46); if (y < -8) g.line([[-9, y], [-18 - 6 * u, y]], { stroke: look.ink, width: 1.6, alpha: u }).label(`${i * 10} m`, [-30, y], { anchor: "end", size: 15, bold: true, halo: true, alpha: u }); }
    // ---- the height of the water, carried across the town
    if (s.line > 0) { const b = lerp(0, H.x1 + 1, s.line); g.line([[0, top], [b, top]], { stroke: look.dye, width: 2, dash: [7, 5], cap: "butt" }); }
    if (s.open > 0.02) g.with({ clip: [[lerp(R + 20, -50, s.open), T - 60], [R + 20, T - 60], [R + 20, T + 100], [lerp(R + 20, -50, s.open), T + 100]] }, () => drop(g, look, [6, top + wave(6, t, 1) - 1], 6.5));
  },
  notes: {
    answer: "Water has weight, so the deeper it is, the harder it pushes. A tank on tall legs puts a long column of water above every tap below it, and that weight drives the water out. A pump can fill the tank slowly at night. By day, height does the pushing, even when the power is out.",
    meet: [["Rooftops in New York", "Street pressure there reaches about the sixth floor. Taller buildings pump water to a tank or up to higher floors, and thousands still have wooden tanks on the roof."], ["The morning rush", "Everyone showers at the same hour. The tank gives out in that hour what a small pump took all night to lift."], ["A shower upstairs", "It runs weaker than the one downstairs because less water stands above it."], ["A hospital drip", "The bag hangs on a pole for the same reason. Raise it and the fluid pushes harder."]],
    number: ["1 kg", "The extra push on every square centimeter for each 10 meters of water overhead. Engineers call that about 1 bar."],
    wrong: ["A bigger tank gives more pressure.", "Only the height of the water counts. A bigger tank lasts longer, but a thin pipe filled to the same height pushes as hard."],
    about: { name: "Water tower", wiki: "https://en.wikipedia.org/wiki/Water_tower" }, see: ["water/communicating-vessels", "water/hydraulic-press"],
  },
};

/** Moving glints inside a pipe. Their speed never changes, only how strongly they show, so nothing jumps while the reader scrolls. */
function streaks(g, look, pts, bore, speed, t, k) { if (k > 0.01) for (const [d, dash, a] of [[-0.24, [12, 25, 7, 19], 0.7], [0.05, [18, 31, 8, 22], 0.8], [0.27, [9, 21, 14, 27], 0.55]]) g.line(offset(pts, d * bore), { stroke: look.foam, thick: bore * 0.09, alpha: a * k, dash, dashAt: -t * speed - d * 60 }); }

function town(g, look, x0, x1, lit) {
  const far = mix(look.ground, look.edge, 0.34);
  for (let i = -16; i < 26; i++) {
    const x = i * 62 + hash(i + 40, 1) * 16, w = 50 + hash(i + 40, 2) * 22, h = 34 + hash(i + 40, 3) * 46, r = 16 + hash(i + 40, 4) * 14; if (x > x1 + 10 || x + w < x0 - 10) continue;
    g.poly([[x, 2], [x, -h], [x + w / 2, -h - r], [x + w, -h], [x + w, 2]], { fill: shade(far, 0.03 + 0.05 * hash(i + 40, 5)) }).rect(x + w * 0.68, -h - r * 0.9, 6, r * 0.8, { fill: far });
    for (let k = 0; k < 6; k++) { const on = hash(i * 7 + k, 6) < 0.42; g.rect(x + 9 + (k % 3) * ((w - 24) / 2), -h + 8 + (k > 2 ? 18 : 0), 6, 9, { fill: mix(shade(far, 0.09), look.brass, on ? 0.75 * lit : 0) }); }
  }
}

function hut(g, look, turn, run) {
  const [a, b] = HUT, c = [(a + b) / 2, -20], W = shade(look.porcelain, -0.18);
  g.rect(a, -52, b - a, 52, { fill: mix(shade(look.timber, -0.5), look.brass, 0.32 * run), stroke: look.edge, width: 1.2 }).glow([c[0] - 14, -44], 46, look.brass, 0.75 * run);
  g.line([[c[0] - 14, -52], [c[0] - 14, -46]], { stroke: look.edge, thick: 1.4 }).circle([c[0] - 14, -44], 2.6, { fill: mix(shade(look.brass, -0.3), look.foam, run), stroke: look.edge, width: 0.8 });
  // the pump: a wheel in a round case, driven by a motor
  g.rect(c[0] + 10, -27, 17, 14, { r: 2, fill: round(g, [0, -27], [0, -13], look.iron), stroke: look.edge, width: 1 }); for (let i = 1; i < 5; i++) g.line([[c[0] + 11 + i * 3.1, -26], [c[0] + 11 + i * 3.1, -14]], { stroke: look.edge, width: 0.7, alpha: 0.7 });
  g.rect(c[0] - 6, -10, 12, 12, { fill: round(g, [c[0] - 6, 0], [c[0] + 6, 0], look.iron), stroke: look.edge, width: 1 });
  g.circle(c, 14, { fill: round(g, [c[0] - 14, c[1] - 6], [c[0] + 14, c[1] + 6], look.iron), stroke: look.edge, width: 1.2 }).circle(c, 10, { fill: look.deep, stroke: look.edge, width: 1 });
  for (let i = 0; i < 6; i++) { const q = turn + (i / 6) * TAU; g.line(range(6, (k) => [c[0] + Math.cos(q + k * 0.16) * (2 + k * 1.5), c[1] + Math.sin(q + k * 0.16) * (2 + k * 1.5)]), { stroke: look.brass, thick: 1.7 }); } g.circle(c, 2.8, { fill: look.brass, stroke: look.edge, width: 0.8 });
  for (const x of [a - 4, b - 3]) g.rect(x, -52, 7, 52, { fill: W, stroke: look.edge, width: 1.1 });
  g.poly([[a - 12, -50], [(a + b) / 2, -76], [b + 12, -50]], { fill: shade(look.iron, -0.3), stroke: look.edge, width: 1.3 }).line([[a - 12, -50], [(a + b) / 2, -76]], { stroke: shade(look.iron, 0.25), thick: 2 });
}

/** At every 10 meters of depth, as many kilograms as the water there presses with on one square centimeter. */
function kilos(g, look, k, T) {
  for (let i = 1; i <= 4; i++) {
    const y = T + i * 10 * M, u = phase(k, (i - 1) * 0.17, (i - 1) * 0.17 + 0.46), long = i * 26 + 5, x = 9 - (1 - u) * (long + 4); if (y > -8) continue;
    g.with({ clip: [[9, y - 60], [300, y - 60], [300, y + 20], [9, y + 20]] }, () => { g.poly([[x, y + 4], [x + 20, y + 4], [x, y + 16]], { fill: shade(look.brass, -0.3), stroke: look.edge, width: 1 }).rect(x, y, long, 4.4, { fill: round(g, [0, y], [0, y + 4.4], look.brass), stroke: look.edge, width: 1.1 }); for (let j = 0; j < i; j++) weight(g, look, [x + 16 + j * 26, y], 23, "1 kg"); });
  }
}

function house(g, look, s, T, top, t, face, riser) {
  const H = HOUSE, a = H.x0 + H.wall, b = H.x1 - H.wall, roof = -H.n * H.tall, stone = mix(look.porcelain, look.ground, 0.3), sky = mix(look.ground, look.edge, 0.35);
  if (face > roof - 24) g.with({ clip: [[H.x0 - 20, roof - 60], [H.x1 + 20, roof - 60], [H.x1 + 20, face], [H.x0 - 20, face]] }, () => {
    for (let k = 0; k < H.n; k++) {
      const y = -k * H.tall, up = y - H.tall, back = [shade(mix(look.timber, look.porcelain, 0.2), -0.3), shade(mix(look.porcelain, look.brass, 0.35), -0.4), shade(mix(look.iron, look.porcelain, 0.35), -0.42), shade(mix(look.brass, look.timber, 0.4), -0.34)][k % 4], head = T + (1 - s.fill) * 88, lampX = 420 + 26 * (k % 3);
      g.rect(a, up, b - a, H.tall, { fill: back }).rect(a, y - SLAB - 11, b - a, 11, { fill: shade(back, -0.22) }).line([[a, y - SLAB - 11], [b, y - SLAB - 11]], { stroke: shade(back, 0.3), thick: 0.8 });
      // a window, a lamp and one thing somebody owns
      const wx = [318, 352, 334, 366][k % 4]; g.rect(wx, up + 9, 24, 17, { fill: sky, stroke: shade(look.porcelain, -0.1), width: 1.6 }).line([[wx + 12, up + 9], [wx + 12, up + 26]], { stroke: shade(look.porcelain, -0.1), width: 1.2 });
      g.glow([lampX, up + 15], 42, look.brass, 0.5).line([[lampX, up], [lampX, up + 10]], { stroke: look.edge, thick: 0.8 }).poly([[lampX - 6, up + 15], [lampX - 2, up + 9], [lampX + 2, up + 9], [lampX + 6, up + 15]], { fill: look.brass, stroke: look.edge, width: 0.9 });
      thing(g, look, k, [528, y - SLAB], up);
      g.rect(a, up, b - a, 2.4, { fill: look.shadow, alpha: 0.35 }).rect(a, y - SLAB, b - a, SLAB, { fill: g.linear([0, y - SLAB], [0, y], [[0, shade(look.timber, 0.3)], [0.4, look.timber], [1, shade(look.timber, -0.4)]]), stroke: look.edge, width: 1 });
      // the jet leaves as fast as the water above it allows, and lands where that speed carries it
      const at = [H.rise, y - TAP], h = at[1] - head, mouth = [H.rise + 82 * K, at[1]], go = phase(s.jets, 0.04 * k, 0.04 * k + 0.5), v = speedAt(Math.max(h, 0.2)), path = jetPath(mouth, v, y - SLAB), force = clamp(h / 16);
      if (h > 0 && go > 0) { const q = path.at(-1); g.ellipse([q[0], y - SLAB], 15 * force * go, 1.7, { fill: look.water, alpha: 0.9 * part(go, 0.8, 1) }); jet(g, look, path, { thick: 4.8 * force, v, t: t * 0.6, until: go }); splash(g, look, q, { size: 5.5 * force, t, alpha: part(go, 0.85, 1), n: 9 }); }
    }
    g.rect(a, roof, 26, -roof, { fill: look.shadow, alpha: 0.16 });
    riser();
    for (let k = 0; k < H.n; k++) g.with({ at: [H.rise, -k * H.tall - TAP], scale: K }, () => tap(g, look, [0, 0], { open: phase(s.jets, 0, 0.25) }));
    for (const x of [H.x0, b]) g.rect(x, roof - 12, H.wall, 12 - roof, { fill: stone, stroke: look.edge, width: 1.3 }).hatch([[x, roof - 12], [x + H.wall, roof - 12], [x + H.wall, 0], [x, 0]], { stroke: shade(stone, -0.5), gap: 6, alpha: 0.5, width: 0.8 });
    g.rect(a, roof - 5, b - a, 7, { fill: stone, stroke: look.edge, width: 1.2 });
  });
  if (face < -0.5) g.with({ clip: [[H.x0 - 20, face], [H.x1 + 20, face], [H.x1 + 20, 4], [H.x0 - 20, 4]] }, () => {
    const f = mix(look.porcelain, look.ground, 0.52); g.rect(H.x0, roof - 12, H.x1 - H.x0, 12 - roof, { fill: g.linear([H.x0, 0], [H.x1, 0], [[0, shade(f, 0.12)], [1, shade(f, -0.18)]]), stroke: look.edge, width: 1.4 }).rect(H.x0 - 5, roof - 18, H.x1 - H.x0 + 10, 8, { fill: shade(f, 0.2), stroke: look.edge, width: 1.2 });
    for (let k = 0; k < H.n; k++) { const y = -k * H.tall; g.line([[H.x0, y - H.tall], [H.x1, y - H.tall]], { stroke: shade(f, -0.25), thick: 1.6 }); for (let i = 0; i < 7; i++) { if (k === 0 && i === 3) continue; const x = H.x0 + 17 + i * 40.5, on = hash(k * 9 + i, 21) < 0.56; g.rect(x, y - 35, 23, 25, { fill: mix(shade(look.ground, -0.3), shade(look.brass, 0.18), on ? s.lit : 0), stroke: look.edge, width: 1 }).line([[x + 11.5, y - 35], [x + 11.5, y - 10]], { stroke: shade(f, 0.1), thick: 1.6 }).rect(x - 2, y - 10, 27, 3, { fill: shade(f, 0.28) }); } }
    const d = (H.x0 + H.x1) / 2; g.rect(d - 13, -35, 26, 35, { fill: shade(look.timber, -0.25), stroke: look.edge, width: 1.2 }).line([[d, -35], [d, 0]], { stroke: look.edge, width: 1 }).rect(d - 19, -40, 38, 5, { fill: shade(f, 0.28), stroke: look.edge, width: 1 });
  });
}

/** What stands at the far end of each room, out of reach of the water. */
function thing(g, look, k, [x, y], up) {
  const W = look.timber, o = { stroke: look.edge, width: 0.9 }, box = (a, b, w, h, c) => g.rect(x + a, y - b, w, h, { fill: c, ...o });
  if (k % 4 === 0) { box(-5, 9, 10, 9, look.porcelain); for (let i = 0; i < 7; i++) { const q = -Math.PI / 2 + (i - 3) * 0.36; g.line([[x, y - 9], [x + Math.cos(q) * 7, y - 15 + Math.sin(q) * 5], [x + Math.cos(q) * 13, y - 13 + Math.sin(q) * 9]], { stroke: mix(look.deep, look.brass, 0.35), thick: 2.2, cap: "round", join: "round" }); } }
  else if (k % 4 === 1) { box(-9, 28, 18, 28, shade(W, -0.2)); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) g.rect(x - 7.4 + i * 2.5, y - 26 + r * 9 + hash(k * 20 + r * 7 + i, 3) * 2, 2.1, 7 - hash(k * 20 + r * 7 + i, 3) * 2, { fill: [look.porcelain, look.brass, look.iron, look.water][Math.floor(hash(k * 20 + r * 7 + i, 4) * 4)] }); }
  else if (k % 4 === 2) { box(3, 21, 3, 21, shade(W, 0.1)); box(-7, 10, 11, 3, shade(W, 0.2)); box(-7, 7, 2.4, 7, shade(W, 0)); }
  else { box(-6, 32, 12, 32, shade(W, -0.05)); g.circle([x, y - 26], 4, { fill: look.porcelain, ...o }).line([[x, y - 26], [x, y - 29]], { stroke: look.edge, width: 1 }).line([[x, y - 26], [x + 2, y - 25]], { stroke: look.edge, width: 1 }).rect(x - 3, y - 19, 6, 14, { fill: look.edge }).circle([x, y - 9], 2, { fill: look.brass }); }
}

function tank(g, look, s, T, top, t, px) {
  const P0 = look.porcelain, at = (x, y) => [x, T + y], body = BODY.map(([x, y]) => at(x, y)), split = lerp(R + 20, -50, s.open), roofC = mix(look.iron, look.deep, 0.35);
  g.poly(body, { fill: mix(look.ground, look.edge, 0.5) }); for (let i = 1; i < 8; i++) { const x = R * Math.cos((i / 8) * Math.PI); g.line([at(x, -12), at(x, CYL)], { stroke: shade(look.iron, -0.35), width: 1, alpha: 0.5 }); }
  water(g, look, body, { level: top, t, amp: 1, over: 560, glints: 0.7 });
  g.line([...body.slice(1), body[0]], { stroke: look.edge, thick: 5 + 2 * px, cap: "butt" }).line([...body.slice(1), body[0]], { stroke: P0, thick: 5, cap: "butt" });
  if (split > -R) g.with({ clip: [[-R - 30, T - 80], [split, T - 80], [split, T + 120], [-R - 30, T + 120]] }, () => {
    const bowl = [...RIGHT, ...RIGHT.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => at(x, y)), B = 2.5;
    g.poly(bowl, { fill: round(g, [-R - B, 0], [R + B, 0], shade(P0, -0.14), 0.8), stroke: look.edge, width: 1.4 }).poly(bowl, { fill: g.linear(at(0, CYL), at(0, CYL + BOWL), [[0, alpha(look.shadow, 0.05)], [1, alpha(look.shadow, 0.55)]]) });
    g.rect(-R - B, T - 14, 2 * (R + B), CYL + 14, { fill: round(g, [-R - B, 0], [R + B, 0], P0, 0.8), stroke: look.edge, width: 1.4 });
    // riveted seams, closer together toward the sides because the tank is round
    for (let i = 1; i < 9; i++) { const x = (R + B) * Math.cos((i / 9) * Math.PI); g.line([at(x, -14), at(x, CYL)], { stroke: look.edge, width: 0.8, alpha: 0.35 }); if (Math.abs(x) < 86) g.line(range(10, (k) => T - 10 + k * 6).map((y) => [[x - 2.2, y], [x - 2.1, y]]), { stroke: look.edge, thick: 1, alpha: 0.45, cap: "round" }); }
    g.line(range(33, (i) => { const x = (R + B) * Math.cos(((i + 0.5) / 33) * Math.PI); return [[x, T - 10], [x + 0.1, T - 10]]; }), { stroke: look.edge, thick: 1.2, alpha: 0.5, cap: "round" });
    // the town's name, painted around the curve
    [..."UPTON"].forEach((c, i) => { const q = (i - 2) * 0.35; g.with({ at: at((R + B) * Math.sin(q), 12.5), scale: [Math.cos(q), 1] }, () => g.type(c, [0, 0], 32, { fill: shade(look.deep, -0.25), weight: 700, anchor: "middle" })); });
    if (split < R) g.line([[split, T - 14], [split, T + CYL + BOWL]], { stroke: look.edge, thick: 4 }).line([[split - 1, T - 14], [split - 1, T + CYL + BOWL]], { stroke: shade(P0, 0.3), thick: 2.6 });
  });
  // roof, hatch and ball
  g.poly([at(-R - 9, -12), at(-R * 0.5, -31), at(0, -12 - ROOF), at(R * 0.5, -31), at(R + 9, -12)], { fill: round(g, [-R - 9, 0], [R + 9, 0], roofC, 0.9), stroke: look.edge, width: 1.5 }); g.line([-0.72, -0.4, 0, 0.4, 0.72].map((k) => [at(0, -12 - ROOF), at(k * R * 0.52, -31), at(k * (R + 9), -12)]), { stroke: look.edge, width: 0.9, alpha: 0.5 });
  g.rect(-R - 9, T - 14, 2 * (R + 9), 5, { r: 1.5, fill: round(g, [-R - 9, 0], [R + 9, 0], shade(roofC, 0.12)), stroke: look.edge, width: 1.1 });
  turned(g, look, [[5, 0], [3, 3], [3, 8], [5.5, 10], [5.5, 15], [2, 19], [1, 27]].map(([r, y]) => [r, -y]).reverse(), look.brass, { at: at(0, -10 - ROOF) });
  // the walkway around it
  const w = R + 17, y = T + CYL - 1; g.rect(-w, y, 2 * w, 5, { r: 1, fill: round(g, [-w, 0], [w, 0], look.iron), stroke: look.edge, width: 1.2 });
  const posts = range(23, (i) => w * 0.985 * Math.cos((i / 22) * Math.PI)); g.line(posts.map((x) => [[x, y], [x, y - 15]]), { stroke: look.edge, thick: 1.3 + 0.6 * px }).line([[[-w * 0.985, y - 15], [w * 0.985, y - 15]], [[-w * 0.985, y - 8], [w * 0.985, y - 8]]], { stroke: look.edge, thick: 2.1 }).line([[[-w * 0.985, y - 15.3], [w * 0.985, y - 15.3]], [[-w * 0.985, y - 8.2], [w * 0.985, y - 8.2]]], { stroke: shade(look.iron, 0.35), thick: 1 });
  for (const k of [-1, 1]) g.poly([[k * (R + 2), y + 5], [k * w, y + 5], [k * (R - 4), y + 17]], { fill: shade(look.iron, k < 0 ? 0.1 : -0.25), stroke: look.edge, width: 1 });
}
