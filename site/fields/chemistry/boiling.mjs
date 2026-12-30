// A glass kettle full of water molecules. A bubble is a hole they leave: molecules that tore loose at the hot bottom push the others aside. Nothing in it is air.
import { TAU, add, clamp, cubic, dist, hash, lerp, phase, range, smooth, through, along, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { flame, glass, liquid, molecule, pack, shiver, table, thermometer, tumble, widthAt } from "./parts.mjs";

// ---- The kettle: 20 to a centimeter, floor at y 0. The spout is part of the same glass, so the water stands as high in it as in the pot.
const CM = 20, LEVEL = -152, K = 0.063, GAP = 16.4;
const flankL = [[-86, -266], [-84, -258], ...cubic([-84, -258], [-150, -252], [-200, -200], [-200, -112], 42), ...cubic([-200, -112], [-200, -44], [-184, 0], [-142, 0], 36)];
const BODY = [...flankL, ...[...flankL].reverse().map(([x, y]) => [-x, y])];
const low = [...flankL, ...cubic([142, 0], [178, 0], [194, -34], [199, -84], 36), ...cubic([199, -84], [240, -112], [262, -160], [306, -262], 42)];
const high = [[274, -278], ...cubic([274, -278], [244, -214], [226, -202], [178, -204], 30), ...cubic([178, -204], [150, -240], [118, -254], [84, -258], 24), [86, -266]];
const POT = { at: [0, 0], thick: 7, wall: [...low, ...high], walls: [low, high], glints: [[0.055, 0.15], [0.165, 0.18]] };
const HALF = range(270, (y) => widthAt({ at: [0, 0], wall: BODY }, -Math.min(255, y + 0.5))[1]), half = (y) => HALF[clamp(Math.round(-y), 0, 254)];
const rightOf = (y) => half(y) + (y < -100 && y > -190 ? 26 : 0);
const homes = pack(([x, y]) => x > 13 - half(y) && x < rightOf(y) - 13 && y < -12, [-200, LEVEL + 9, 440, -LEVEL - 14], 15.8, 4), N = homes.length;

/** Push apart any two that overlap. */
function part(P, gap, rounds) { for (let n = 0; n < rounds; n++) for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const dx = P[j][0] - P[i][0]; if (dx > gap || dx < -gap) continue; const dy = P[j][1] - P[i][1], d = Math.hypot(dx, dy) || 1e-6; if (d >= gap) continue; const k = ((gap - d) / d) * 0.5; P[i] = [P[i][0] - dx * k, P[i][1] - dy * k]; P[j] = [P[j][0] + dx * k, P[j][1] + dy * k]; } return P; }

// ---- Heat. A small flame loses the race with the cool room, and the water settles below boiling. Past `EVEN` all the extra heat goes into steam.
const EVEN = 0.3, tempOf = (q) => 20 + 80 * clamp(q / EVEN), boilOf = (q) => clamp((q - EVEN) / (1 - EVEN));
// ---- Bubbles: where on the floor each one starts, how big it gets, how often it comes, and how hard the water must boil for it
const SITES = [[44, 37, 3.1, 0], [-122, 36, 3.4, 0.12], [124, 34, 2.9, 0.3], [-40, 39, 3.3, 0.45], [44, 33, 3.1, 0.55, 1], [-122, 31, 3.4, 0.64, 1], [124, 30, 2.9, 0.72, 1], [-40, 34, 3.3, 0.8, 1]].map(([x, r, every, from, late = 0], i) => ({ x, r, every, from, start: (hash(i % 4, 71) + late / 2) * every, up: 1 + 0.25 * hash(i % 4, 72) }));
const GROW = 0.75, POP = 0.16, FLY = 1.5;
function bubble(b, t, boil, level) {
  const f = smooth(clamp((boil - b.from) / 0.16)), a = (((t + b.start) % b.every) + b.every) % b.every, u = clamp((a - GROW) / b.up), pop = clamp((a - GROW - b.up) / POP);
  const r0 = b.r * 0.62 * smooth(clamp(a / GROW)), r = lerp(r0, b.r, u) * f * (1 - smooth(pop)), y = lerp(-6 - r0 * f * 0.92, level + b.r * 0.42 * f, u * (0.6 + 0.4 * u));
  return { c: [b.x + 5 * u * Math.sin(a * 5 + b.x), y], r, f, a, out: clamp((a - GROW - b.up - 0.03) / FLY) };
}
const EIGHT = CM * Math.cbrt((3 * 5 * 0.9584 * 1.673 * 1000) / (4 * Math.PI)); // the radius of the steam from a 5 milliliter teaspoon at 100 degrees: 8.0 liters
const MOUTH = [292, -272], WAY = [0.5, -0.866];
const exit = (x, level, i) => through([[x, level - 4], [lerp(x, 120, 0.45), level - 26 - 40 * hash(i, 73)], [196, -172 - 24 * hash(i, 74)], [250, -206 - 10 * hash(i, 75)], [288 + 8 * hash(i, 76), -274], [322 + 10 * hash(i, 77), -346]], 8);
const EXITS = new Map(), exitOf = (x, i) => { const id = x + "," + i; if (!EXITS.has(id)) EXITS.set(id, exit(x, LEVEL, i)); return EXITS.get(id); };
const HERO = [-116, 56], INSIDE = 6, own = range(N, (i) => i).sort((a, b) => dist(homes[a], [HERO[0], -20]) - dist(homes[b], [HERO[0], -20])).slice(0, INSIDE);
const ROOM = [[25, -2], [-14, 42], [5, 14], [1, -21], [36, -25], [41, 17]], TALL = [[23, -4], [6, 42], [2, 13], [0, -25], [22, -38], [37, 24]]; // where the loose ones are while we are in there with them, clear of the words
const TAP = [246, 96], LEVER = 64, lever = (q) => add(TAP, [Math.sin((q * Math.PI) / 2), -Math.cos((q * Math.PI) / 2)], LEVER);

export default {
  ask: "What is inside the bubbles in a boiling kettle?",
  live: true, still: 1.35,
  opening: { q: 0.3, hero: 0, inn: 0, ball: 0, spoon: 0 }, // hero: the bubble we follow, 1 full, 2 gone up the spout. inn: we are inside it
  frame: [-220, -460, 560, 600], tall: [-215, -560, 560, 700],
  title: { set: { q: 0.92 }, at: "r", frame: [-226, -500, 640, 620], tall: [-212, -590, 560, 750], room: [0.01, 0.03, 0.66, 1.03] },
  beats: [
    { say: "A flame warms the water. Its molecules shake harder and harder, but they still hold on to each other.", at: "r", set: { q: 0.2 }, frame: [-235, -430, 470, 580], tall: [-215, -430, 450, 600] },
    { say: "At 100 °C, or 212 °F, the hottest ones, down by the flame, tear loose. They push the others aside and open a gap.", at: "l", set: { hero: 0.58 }, frame: [-206, -98, 172, 168], tall: [-202, -122, 150, 180] },
    { say: "That gap is a bubble, and there is no air in it.", size: "l", at: "l", set: { hero: 1 }, frame: [-206, -138, 144, 132], tall: [-198, -146, 140, 192] },
    { say: "Inside there is only water. These molecules have come loose from the rest, and each one flies about on its own. That is steam.", at: "l", set: { hero: 1, inn: 1 }, frame: [-156, -82, 102, 44], room: [0, 0, 1, 1], tall: [-126, -106, 60, 90] },
    { say: "At the top the bubble opens, and steam rushes out of the spout. You can't see it, so there seems to be a gap. The white cloud is steam that has cooled into tiny drops.", at: "r", set: { q: 0.8, hero: 2 }, frame: [96, -520, 350, 420], tall: [130, -560, 320, 440] },
    { say: "Loose molecules take up far more room. The water in this teaspoon turns into about 8 liters of steam, a ball bigger than the kettle.", at: "l", set: { q: 0.3, hero: 2, ball: 1, spoon: 1 }, frame: [-215, -745, 965, 900], tall: [-205, -760, 940, 930] },
    { say: "Turn the flame up, and the water gets no hotter. All the extra heat goes into tearing molecules loose, and every gap they open is one more bubble of steam.", at: "r", set: { q: 1, hero: 2, ball: 2 }, frame: [-235, -480, 500, 650], tall: [-225, -500, 480, 670] },
  ],
  play: { say: "Turn the valve and try to push the water past 100. Then find the smallest flame that still makes a bubble.", at: "r", set: { q: 0.6, hero: 2, ball: 2 }, frame: [-235, -480, 500, 650], tall: [-215, -540, 580, 730] },
  handles: [{ key: "q", min: 0, max: 1, label: "Gas valve, from shut to fully open", value: (s) => { const n = SITES.slice(0, 4).filter((b) => boilOf(s.q) > b.from + 0.005).length, T = Math.round(tempOf(s.q)); return `Valve ${s.q < 0.005 ? "shut" : `${Math.round(s.q * 100)} percent open`}, water at ${T} degrees Celsius, ${n ? `bubbles rising from ${n} ${n === 1 ? "place" : "places"}` : "no bubbles"}`; }, from: 8, at: (s) => lever(s.q) }],
  draw(g, s, env) {
    const { look, t } = env, [x0, y0, x1, y1] = env.view, boil = boilOf(s.q), T = tempOf(s.q), teal = look.water, pale = mix(look.ground, look.glass, 0.72);

    // ---- the burner: a brass ring of flames under an iron grate, fed through a tap
    if (y1 > 120) table(g, look, 152, { deep: 74, back: 24 });
    if (y1 > -20) {
      const tube = (a, b, r, c = look.brass) => g.rect(a[0], a[1] - r, b[0] - a[0], r * 2, { fill: g.linear([0, a[1] - r], [0, a[1] + r], [[0, shade(c, -0.05)], [0.28, shade(c, 0.5)], [0.5, c], [1, shade(c, -0.42)]]), stroke: look.edge, width: 1.3 });
      g.shadow([10, 150], 250, 12, 0.45);
      for (const x of [-196, 184]) g.poly([[x, 6], [x + 12, 6], [x + 14 + Math.sign(x) * 10, 150], [x - 2 + Math.sign(x) * 10, 150]], { fill: g.linear([x, 0], [x + 14, 0], [[0, shade(look.iron, 0.3)], [0.4, look.iron], [1, shade(look.iron, -0.35)]]), stroke: look.edge, width: 1.3 });
      tube([110, 96], [Math.max(x1 + 10, 400), 96], 8); g.rect(-15, 90, 30, 60, { fill: g.linear([-15, 0], [15, 0], [[0, shade(look.brass, 0)], [0.3, shade(look.brass, 0.45)], [0.6, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.3 });
      range(7, (i) => { const x = -108 + i * 36, h = lerp(26, 92, s.q) * (0.92 + 0.16 * hash(i, 78)); flame(g, look, [x, 78], h, { t: t + i * 3.7, lit: clamp(s.q / 0.05), wide: 1.05 }); });
      tube([-130, 88], [130, 88], 12); for (let i = 0; i < 7; i++) g.ellipse([-108 + i * 36, 78], 5, 2, { fill: look.edge });
      g.line([[-222, 5], [222, 5]], { stroke: look.edge, thick: 11, cap: "round" }).line([[-222, 5], [222, 5]], { stroke: look.iron, thick: 8.6, cap: "round" }).line([[-221, 3], [221, 3]], { stroke: shade(look.iron, 0.42), thick: 1.8, cap: "round" });
      const L = lever(s.q), B = add(TAP, [L[0] - TAP[0], L[1] - TAP[1]], -0.2); g.rect(TAP[0] - 17, TAP[1] - 13, 34, 26, { r: 4, fill: g.linear([0, TAP[1] - 13], [0, TAP[1] + 13], [[0, shade(look.brass, 0.4)], [0.5, look.brass], [1, shade(look.brass, -0.38)]]), stroke: look.edge, width: 1.3 });
      g.line([B, L], { stroke: look.edge, thick: 13.4, cap: "round" }).line([B, L], { stroke: look.oxygen, thick: 10.4, cap: "round" }).line([add(B, [-1.6, -1.6]), add(L, [-1.6, -1.6])], { stroke: shade(look.oxygen, 0.4), thick: 2, cap: "round" }).circle(TAP, 7.5, { fill: shade(look.brass, 0.3), stroke: look.edge, width: 1.2 }).line([add(TAP, [-4, 3]), add(TAP, [4, -3])], { stroke: look.edge, width: 1.4 });
    }

    // ---- bubbles, and how far they lift the water
    const list = SITES.map((b) => bubble(b, t, boil, LEVEL)), rise = clamp(s.hero - 1), hr = HERO[1] * smooth(clamp(s.hero)) * (1 - phase(rise, 0.42, 0.5)), hc = [HERO[0], lerp(-6 - hr * 0.96, LEVEL + 14, phase(rise, 0, 0.42))], open = clamp(s.hero * 3);
    const holes = [...list.filter((b) => b.r > 0.3), ...(hr > 0.3 ? [{ c: hc, r: hr, hero: 1 }] : [])], level = LEVEL - holes.reduce((v, b) => v + b.r * b.r * Math.PI, 0) / 560;

    glass(g, look, POT, { part: "back", fill: 0.42 });
    // ---- the lid and the handle
    const hop = boil * 2.4 * Math.max(0, wobble(t * 9, 5)), arch = cubic([-162, -226], [-190, -520], [190, -520], [162, -226], 40), wood = arch.slice(13, 28);
    g.line(arch, { stroke: look.edge, thick: 11.6 }).line(arch, { stroke: look.brass, thick: 9 }).line(arch.map((p) => add(p, [-1.8, -1.8])), { stroke: shade(look.brass, 0.55), thick: 2.2 }).line(wood, { stroke: look.edge, thick: 25, cap: "round" }).line(wood, { stroke: look.wood, thick: 22, cap: "round" }).line(wood.map((p) => add(p, [0, -5])), { stroke: shade(look.wood, 0.32), thick: 4, cap: "round" }).line(wood.map((p) => add(p, [0, 6])), { stroke: shade(look.wood, -0.3), thick: 5, cap: "round" });
    for (const x of [-162, 162]) g.circle([x, -226], 9, { fill: shade(look.brass, 0.2), stroke: look.edge, width: 1.2 }).circle([x, -226], 3, { fill: look.edge });

    liquid(g, look, POT, { level, strength: 0.66, t: t * 2, calm: 1 - boil * 0.9 });
    // ---- a bubble is a hole in the crowd: a clear round room
    for (const { c, r } of holes) g.circle(c, r, { fill: g.radial(c, r, [[0, pale], [0.78, pale], [1, mix(pale, teal, 0.4)]]), stroke: look.edge, width: 1.3 }).line(range(12, (i) => add(c, [r * 0.8 * Math.cos(3.5 + i * 0.09), r * 0.8 * Math.sin(3.5 + i * 0.09)])), { stroke: look.cream, thick: Math.min(4, r * 0.13), cap: "round" });

    // ---- the crowd. Each bubble shoves everyone outward by exactly the room it takes.
    const far = lerp(0.8, 2.6, (T - 20) / 80), P = homes.map((h, i) => { let p = add(h, [3.4 * wobble(t * 0.7 + i, 81), 3.4 * wobble(t * 0.7 + i, 82)]); for (const { c, r } of holes) { const v = [p[0] - c[0], p[1] - c[1]], d = Math.hypot(...v) || 0.01, m = Math.sqrt(d * d + (r + 5) ** 2 * clamp(r / 6)) / d; p = add(c, v, m); } return p; });
    const fence = () => P.forEach((p, i) => { const y = clamp(p[1], level + 8, -11); P[i] = [clamp(p[0], 14 - half(y), rightOf(y) - 14), y]; });
    fence(); part(P, GAP * 0.9, 2); for (const { c, r } of holes) P.forEach((p, i) => { const v = [p[0] - c[0], p[1] - c[1]], d = Math.hypot(...v) || 0.01; if (d < r + 7 * clamp(r / 8)) P[i] = add(c, v, (r + 7 * clamp(r / 8)) / d); }); fence();
    if (hr > 1) P.forEach((p, i) => { const y = p[1] - hc[1], room = (hr + 9) ** 2 - y * y, side = homes[i][0] < HERO[0] ? -1 : 1; if (room > 0 && Math.abs(p[0] - hc[0]) < Math.sqrt(room)) P[i] = [Math.max(14 - half(p[1]), hc[0] + side * Math.sqrt(room)), p[1]]; }); // nobody is left under the bubble we follow
    P.forEach((p, i) => { if (s.hero > 0 && own.includes(i)) return; molecule(g, look, "water", { at: add(p, shiver(i, t, far)), k: K, turn: tumble(i, t, 0.7), quiet: 0.6 }); });
    // the ones that tore loose, in full color. They fly about in the bubble, then leave by the spout.
    if (s.hero > 0) own.forEach((n, i) => { const a = (i / INSIDE) * TAU + 0.5, far = lerp(0.12, 0.08, s.inn), to = (env.tall ? TALL : ROOM)[i], w = [hc[0] + hr * (lerp(0.6 * Math.cos(a) * (i ? 1 : 0.1), to[0] / HERO[1], s.inn) + far * wobble(t * 2.1 + i, 83)), hc[1] + hr * (lerp(0.6 * Math.sin(a) * (i ? 1 : 0.1), to[1] / HERO[1], s.inn) + far * wobble(t * 2.1 + i, 84))], go = clamp((rise - 0.42 - i * 0.02) / 0.45), home = P[n]; let p = [lerp(home[0], w[0], open), lerp(home[1], w[1], open)]; if (go > 0) { const L = along(exitOf(HERO[0], i), go).p; p = [lerp(w[0], L[0], clamp(go * 5)), lerp(w[1], L[1], clamp(go * 5))]; } if (go < 1) molecule(g, look, "water", { at: p, k: K, turn: tumble(n, t, 1.6), quiet: 0.6 * (1 - open) }); });
    const steam = []; SITES.forEach((b, j) => { const B = list[j]; if (B.f < 0.02) return; range(3, (i) => { const a = (i / 3) * TAU + j, q = smooth(clamp(((B.out > 0 ? 99 : B.r) - 9 - 4 * i) / 6)) * clamp(B.f * 2); if (B.out <= 0) steam.push([add(B.c, [B.r * (0.52 * Math.cos(a) + 0.12 * wobble(t * 2.3 + i + j, 85)), B.r * (0.52 * Math.sin(a) + 0.12 * wobble(t * 2.3 + i + j, 86))]), q, j * 3 + i]); else if (B.out < 1) { const u = clamp((B.out - i * 0.17) / 0.66), L = along(exitOf(b.x, i * 3 + j + 7), u).p, k = clamp(u * 6), from = add(B.c, [b.r * 0.5 * Math.cos(a), b.r * 0.5 * Math.sin(a) * 0.6 - 4]); steam.push([[lerp(from[0], L[0], k), lerp(from[1], L[1], k)], q, j * 3 + i]); } }); });
    for (const [p, q, i] of steam) if (q > 0.02) molecule(g, look, "water", { at: p, k: K * q, turn: tumble(i + 400, t, 2) });

    // ---- thermometer through the lid, then the front of the glass
    thermometer(g, look, { at: [-46, -109], h: 246, w: 12.5, T, lo: 0, hi: 120, step: 20 }); g.type("°C", [-62, -397], 12, { fill: look.ink, anchor: "right" });
    const lid = (x, y, w, h, c) => g.rect(x, y - hop, w, h, { r: Math.min(5, h / 2), fill: g.linear([x, 0], [x + w, 0], [[0, shade(c, -0.1)], [0.22, shade(c, 0.5)], [0.5, c], [1, shade(c, -0.4)]]), stroke: look.edge, width: 1.3 });
    lid(-99, -280, 198, 16, look.brass); lid(-76, -291, 152, 11, look.brass); lid(16, -299, 20, 9, look.brass); g.circle([26, -312 - hop], 14, { fill: g.radial([26, -312 - hop], 15, [[0, shade(look.wood, 0.4)], [1, shade(look.wood, -0.16)]], [21, -318 - hop]), stroke: look.edge, width: 1.3 });
    glass(g, look, POT, { part: "front" });

    // ---- the cloud. It starts a little way out from the spout, where steam has cooled into drops, and dries up again.
    const amount = clamp(boil * 1.5) * (1 - clamp(s.ball * 3)) + clamp(boil * 1.5) * clamp(s.ball * 3 - 3);
    if (amount > 0.01) {
      const puffs = range(17, (i) => { const u = (((t * 0.16 + i / 17) % 1) + 1) % 1, r = (13 + 46 * u) * Math.min(1, u * 9) * smooth(clamp((1 - u) / 0.3)) * Math.sqrt(amount); return { r, c: [322 + 92 * u + 15 * Math.sin(u * 7 + i * 2.4) * (0.3 + u), -340 - 250 * u] }; }).filter((p) => p.r > 0.4);
      for (const { c, r } of puffs) g.circle(c, r + 1.1 * g.px, { fill: look.edge }); for (const { c, r } of puffs) g.circle(c, r, { fill: mix(look.cream, look.glass, 0.75) }); for (const { c, r } of puffs) g.circle(add(c, [-r * 0.14, -r * 0.16]), r * 0.8, { fill: look.cream }); for (const { c, r } of puffs) if (r > 6) g.line(range(12, (i) => add(add(c, [-r * 0.14, -r * 0.16]), [r * 0.8 * Math.cos(0.1 + i * 0.12), r * 0.8 * Math.sin(0.1 + i * 0.12)])), { stroke: mix(look.glass, teal, 0.45), thick: r * 0.045, cap: "round", alpha: smooth((r - 6) / 14) });
      range(26, (i) => { const u = (((t * 0.16 + hash(i, 91)) % 1) + 1) % 1, e = smooth(clamp(u * 9)) * smooth(clamp((0.9 - u) / 0.3)) * Math.sqrt(amount), w = (13 + 46 * u) * 0.75, c = [322 + 92 * u + w * (hash(i, 92) * 2 - 1), -340 - 250 * u], r = (2.4 + 2.6 * hash(i, 93)) * e; if (r > 0.3) g.circle(c, r, { fill: mix(teal, look.glass, 0.35), stroke: look.edge, width: Math.min(0.9, (0.3 * r) / g.px) }).circle(add(c, [-r * 0.3, -r * 0.3]), r * 0.26, { fill: look.cream }); });
    }

    // ---- a teaspoon of water, and all the steam it makes, to the same scale as the kettle
    if (s.spoon > 0) { const c = [470 + (1 - s.spoon) * 900, -120], b = look.iron, top = c[1]; g.with({}, () => {
      const bowl = cubic([c[0] - 48, top], [c[0] - 40, top + 30], [c[0] + 26, top + 30], [c[0] + 48, top], 20), stem = [[c[0] + 44, top + 1], [c[0] + 90, top - 14], [c[0] + 180, top - 22], [c[0] + 420, top - 14]];
      g.line(through(stem, 8), { stroke: look.edge, thick: 11.4 }).line(through(stem, 8), { stroke: shade(b, 0.28), thick: 9 }).line(through(stem, 8).map((p) => add(p, [0, -2.2])), { stroke: shade(b, 0.7), thick: 2 });
      g.poly(bowl, { fill: g.linear([c[0] - 48, 0], [c[0] + 48, 0], [[0, shade(b, 0.6)], [0.4, shade(b, 0.25)], [1, shade(b, -0.2)]]), stroke: look.edge, width: 1.5 }).ellipse([c[0], top], 48, 9, { fill: shade(b, 0.45), stroke: look.edge, width: 1.5 }).ellipse([c[0] - 1, top - 1], 43, 7.4, { fill: mix(teal, look.glass, 0.12), stroke: look.edge, width: 1 }).ellipse([c[0] - 16, top - 3], 16, 1.8, { fill: look.cream, alpha: 0.85 }); }); }
    if (s.ball > 0 && s.ball < 2) { const u = clamp(s.ball), r = EIGHT * Math.cbrt(clamp(u * 1.02 - 0.02)), off = clamp(s.ball - 1), c = add(add(MOUTH, WAY, r + 4), [110 * smooth(u) + 60 * off, -off * off * 1900 - off * 160]);
      if (r > 1) { g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(look.glass, 0.5)], [0.72, alpha(look.glass, 0.56)], [0.94, alpha(mix(look.glass, teal, 0.3), 0.72)], [1, alpha(mix(look.glass, teal, 0.5), 0.85)]], add(c, [-r * 0.2, -r * 0.2])), stroke: look.edge, width: 1.7 }); range(17, (i) => { const a = i * 2.39996 + 0.3, d = Math.sqrt((i + 0.5) / 17) * 0.86; molecule(g, look, "water", { at: add(c, [r * (d * Math.cos(a) + 0.035 * wobble(t * 1.3 + i, 95)), r * (d * Math.sin(a) + 0.035 * wobble(t * 1.3 + i, 96))]), k: K * Math.min(1, r / 90), turn: tumble(i + 500, t, 2) }); }); g.line(range(18, (i) => add(c, [r * 0.86 * Math.cos(3.45 + i * 0.055), r * 0.86 * Math.sin(3.45 + i * 0.055)])), { stroke: look.cream, thick: r * 0.045, cap: "round", alpha: 0.95 }).line(range(5, (i) => add(c, [r * 0.86 * Math.cos(4.55 + i * 0.05), r * 0.86 * Math.sin(4.55 + i * 0.05)])), { stroke: look.cream, thick: r * 0.045, cap: "round", alpha: 0.95 }); } }
  },
  notes: {
    answer: "Water, in the form of steam. At sea level water boils at about 100 °C. Molecules at the hot bottom of the kettle tear loose from the liquid and push the rest aside. The gap they open is a bubble. It holds water molecules flying about on their own, with no air among them.",
    meet: [
      ["The first tiny bubbles", "The small ones that cling to the pan long before it boils really are air. It was dissolved in the water, and warm water can hold less of it."],
      ["Before the kettle whistles", "The rumble comes from bubbles that rise into cooler water and collapse. Once all the water is at 100 °C, they survive and the kettle goes quieter."],
      ["Pasta", "A gentle boil and a wild one are the same temperature. The wild one uses more gas and fills the kitchen with steam."],
      ["Popcorn", "Each kernel has a little water sealed inside. It turns to steam, needs more room, and bursts the hull."],
    ],
    number: ["1,600", "How many times more room boiling water takes up once it has turned to steam, at the pressure of ordinary air."],
    wrong: ["The bubbles in boiling water are air.", "They are steam, which is water. If they were air, the water would run out of bubbles long before the kettle boiled dry."],
    about: { name: "Boiling", wiki: "https://en.wikipedia.org/wiki/Boiling" }, see: ["chemistry/melting", "chemistry/pressure-and-boiling", "chemistry/hydrogen-bond", "weather/cloud"],
  },
};
