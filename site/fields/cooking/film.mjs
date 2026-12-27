// The Cooking page: one egg beside a thermometer as tall as a tower. Its height on the wall is its temperature,
// 13 units to a degree, so it climbs as it heats and drops when it is put away in the cold.
import { P, add, clamp, dist, hash, lerp, part, phase, polar, rad, range, smooth, spread, turn as turned } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { EGG, JAR, PAN, POT, bubbles, burner, cast, currents, dill, droplet, egg, eggDepth, eggOutline, eggShape, eggcup, inside, jar, liquid, proteins, shards, shelf, steam, thermometer, vessel, web } from "./parts.mjs";

// ---- Where things stand. Everything the egg touches sits at the height of its own temperature.
const PER = 13, Y = (T) => -T * PER, HALF = 66, SCALE = { at: [0, 0], per: PER, from: -4, to: 168, half: HALF };
const CUP = [-210, Y(20)], SET = [-210, Y(66)], BOIL = [-500, Y(100)], ROLL = [-432, Y(100)], FRY = [592, Y(150)], SOUR = [236, Y(4)];
const REST = [0, 112], RING = 92, LEVEL = 272; // an egg on its side lies this far above the foot of a pot. A gas ring is 92 tall. The pot is filled this high
const PANS = { at: [600, FRY[1] + REST[1]], shape: PAN }, JARS = { at: [236, SOUR[1] + 153] }, YOLK = add(CUP, EGG.yolkAt);

// ---- The story as numbers. d counts the stops: 0 the title, 1 Mixing, 2 Setting, and so on.
const track = (keys, d) => { let i = 0; while (i < keys.length - 2 && d > keys[i + 1][0]) i++; const [a, u] = keys[i], [b, v] = keys[i + 1]; return lerp(u, v, smooth((d - a) / (b - a))); };
const cam = (u) => smooth(u) * 0.5 + u * 0.5; // how the view moves between two stops, so the egg can ride along with it
/** A curved way through [d, x, y] points, coming to rest at every whole d. */
const glide = (keys, d) => {
  let i = 0; while (i < keys.length - 2 && d > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], w = b[0] - a[0], u = clamp((d - a[0]) / w), pull = (j, k) => (Number.isInteger(keys[j][0]) ? 0 : ((keys[j + 1][k] - keys[j - 1][k]) / (keys[j + 1][0] - keys[j - 1][0])) * w);
  return [1, 2].map((k) => (2 * u ** 3 - 3 * u * u + 1) * a[k] + (u ** 3 - 2 * u * u + u) * pull(i, k) + (3 * u * u - 2 * u ** 3) * b[k] + (u ** 3 - u * u) * pull(i + 1, k));
};
const HOP = [[5, ...ROLL], [5.13, -432, -1396], [5.27, -414, -1606], [5.38, -306, -1716], [5.52, -40, -1804], [5.66, 134, -1918], [5.78, 284, -2036], [5.88, 440, -2082], [5.95, 556, -2050], [6, ...FRY]];
const FALL = [[6, ...FRY], [6.04, 556, -2046], [6.09, 436, -2080], [6.14, 288, -2036], [6.2, 204, -1920], [6.3, 194, -1664], [6.42, 210, -1316], [6.55, 230, -968], [6.68, 236, -660], [6.8, 236, -420], [6.9, 236, -218], [7, ...SOUR]];
const place = (d) => (d <= 1 ? CUP : d < 2 ? P(CUP, SET, cam(d - 1)) : d <= 3 ? SET : d < 4 ? P(SET, BOIL, cam(d - 3)) : d <= 5 ? P(BOIL, ROLL, smooth(d - 4)) : d < 6 ? glide(HOP, d) : d < 7 ? glide(FALL, d) : SOUR);
/** What the egg is like at any point of the story. Cooking only ever moves on. */
const cooked = (d) => ({
  at: place(d), u: part(d, 5.36, 5.76), heat: inside(track([[1, 20], [2, 67], [3.38, 67], [3.8, 100]], d), track([[1, 20], [2, 42], [3.38, 42], [4, 47], [5, 62], [6, 74]], d)), open: track([[1, 0.77], [1.75, 1]], d),
  rot: rad(track([[3.3, 0], [3.8, -90], [5.2, -90], [5.9, 90], [6.04, 90], [6.86, -360]], d)), turn: track([[1.2, 0], [1.8, 20], [3.3, 20], [3.6, 0], [5.09, 0], [5.27, 180], [6.305, 180], [6.395, 22]], d),
  peeled: d > 5.36, brown: d > 5.36 ? track([[5.84, 100], [6, 156]], d) : 0, soak: track([[6.93, 0], [7, 0.5]], d),
});
/** How far to slide the wall so that something stays in view while the camera travels, or fills the view once we are closer than that. size: half its width and height */
const slide = (p, [x0, y0, x1, y1], size, px) => [[x0, x1], [y0 + 50 * px, y1]].map(([a, b], k) => { const s = p[k] - (a + b) / 2, most = Math.abs((b - a) / 2 - size[k] - 12 * px), free = most * 0.75, d = Math.abs(s); return d <= free ? 0 : Math.sign(s) * (free + (most - free) * Math.tanh((d - free) / (most - free + 1e-9)) - d); });
/** On a wide screen the wall also leans away from the words while they come and go, by this much of the width. */
const LEAN = [[0, 0], [0.25, 0.13], [0.5, 0], [1.5, 0], [1.75, 0.11], [2, 0], [2.25, 0.11], [2.5, 0], [3.5, 0], [3.75, 0.16], [4, 0], [4.25, 0.04], [4.5, 0], [4.75, -0.06], [5, 0], [7, 0], [7.25, -0.07], [7.5, 0], [8, 0]];
// The last view shows the egg at each of these moments, all at once, on the road it took
const TRAIL = [1, 1.5, 2, 5, 5.27, 5.455, 5.638, 5.832, 6, 6.32, 6.415, 6.515, 6.63, 6.763], ROAD = range(301, (i) => place(1 + i / 50));

// ---- What is too small to see, drawn where it is: fat drops in the yolk, proteins in the white. Their own units are an eighth of the others.
const TINY = 1 / 8, CLOSE = [0, -104], tiny = (c, x, y, w, h) => [c[0] + x * TINY, c[1] + y * TINY, w * TINY, h * TINY]; // CLOSE is where we look into the white, from the middle of the egg
const DROPS = [[-2, -3, 13.6], [-27, -17, 9], [-25, 11, 8], [-4, 22, 7.4], [14.5, 17.5, 8], [23, -18, 7.6], [23, 1.5, 5.8], [3.5, -25.5, 5.4], [-11.5, -27, 4.8], [-40, -2, 5.4], [-15, 32, 4.6], [5, 35, 5.4], [-34, 29, 7.4], [42, -31, 7], [58, -27, 4.4], [27, 32, 6], [44, 31, 8.2], [70, -34, 6.4], [66, 31, 5]];
const MORE = range(560, (i) => [((i % 28) - 13.5) * 21 + (((i / 28) | 0) % 2) * 10.5 + 6 * spread(i, 1), (((i / 28) | 0) - 9.5) * 17 + 5 * spread(i, 2), 3.4 + 4.8 * hash(i, 3)]).filter(([x, y, r]) => DROPS.every((d) => dist(d, [x, y]) > d[2] + r + 3.4));
const NET = web([-230, -60, 100, 90], { gap: 9.4, seed: 4 }), WET = range(1200, (i) => [-60 + 120 * hash(i, 51), -45 + 90 * hash(i, 52)]);

export default {
  flow: true, live: true, still: 2.4,
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "Put an egg in hot water and the runny part sets hard. One egg shows most of what cooking does.",
  opening: { d: 0 },
  frame: [CUP[0] - 112, CUP[1] - 160, 224, 390], tall: [CUP[0] - 106, CUP[1] - 154, 324, 390],
  title: { room: [0.395, 0.06, 0.715, 0.95] },
  stops: [
    { stop: "Mixing", say: "A yolk is about half water and a quarter fat. On their own the two would split apart. Here every tiny drop of fat wears a coat of molecules that hold fat with one end and water with the other.", go: 0, set: { d: 1 }, flood: "yolk", frame: tiny(YOLK, -33, -25, 66, 50), tall: tiny(YOLK, -20, -27, 40, 54), at: "r" },
    { stop: "Setting", say: "At about 62 °C (144 °F) the clear white starts to turn solid. The outside goes first, because the heat comes in from there.", go: 1, set: { d: 2 }, frame: [SET[0] - 124, SET[1] - 150, 404, 306], tall: [SET[0] - 112, SET[1] - 162, 330, 346], at: "l" },
    { say: "The white is water full of proteins, long chains wound up in balls. Heat shakes them open. Their sticky spots meet and hold, and the net keeps the water from running.", set: { d: 3 }, flood: "clear", frame: tiny(add(SET, CLOSE), -26, -18, 52, 36), tall: tiny(add(SET, CLOSE), -11, -20, 22, 36), at: "bl" },
    { stop: "Heat", say: "In a pot, water does the carrying. It warms at the bottom, rises, hands its heat to the egg, sinks and goes round again.", go: 2, set: { d: 4 }, frame: [-776, -1706, 792, 650], tall: [-776, -1660, 552, 660], at: "l" },
    { say: "Inside the egg the heat has to creep from layer to layer. After eight minutes the edge of this yolk has set and the middle still runs.", set: { d: 5 }, frame: [ROLL[0] - 148, ROLL[1] - 145, 310, 290], tall: [ROLL[0] - 150, ROLL[1] - 165, 300, 330], at: "r" },
    { say: "Boiling water stops at 100 °C (212 °F), so a boiled egg stays white. A pan goes past 140 °C (284 °F), where protein and sugar quickly turn brown together.", set: { d: 6 }, frame: [-80, FRY[1] - 178, 970, 470], tall: [FRY[0] - 206, FRY[1] - 160, 420, 440], at: "br" },
    { stop: "Keeping", say: "Microbes spoil food. Cold slows them, and vinegar is too sour for most of them. Beet juice shows the way the vinegar soaks in: from the outside, the way the heat came.", go: 3, set: { d: 7 }, frame: [-80, -318, 490, 440], tall: [-70, -336, 452, 480], at: "r" },
    { say: "The same egg, at every heat it met. It is still water, fat and protein. Cooking changed how they hold on to each other.", set: { d: 8 }, frame: [-776, -2170, 1996, 2370], tall: [-768, -2170, 1664, 2380], tallRoom: [0.03, 0.075, 0.985, 0.82], at: "l" },
  ],
  draw(g, s, env) {
    // The camera goes straight from stop to stop. The wall slides a little on the way so that what we follow (the yolk, the net in the white, the egg on its curved road) never leaves the screen.
    const e = cooked(s.d), c = Math.cos(e.rot), n = Math.sin(e.rot), in1 = smooth(part(s.d, 0.4, 0.75)), arc = smooth(part(s.d, 1, 1.25)) * (1 - smooth(part(s.d, 1.8, 2)));
    const slip = s.d < 1 ? slide(YOLK, env.view, [lerp(EGG.yolk, 26, in1), lerp(EGG.yolk, 15, in1)], g.px) : s.d < 2 && env.tall ? slide(e.at, env.view, [EGG.a, EGG.b], g.px).map((v) => v * arc) : s.d > 2 && s.d < 4 ? slide(add(e.at, turned(CLOSE, e.rot)), env.view, [0.5, 0.5], g.px) : s.d > 5 && s.d < 7 ? slide(e.at, env.view, [Math.hypot(EGG.a * c, EGG.b * n), Math.hypot(EGG.b * c, EGG.a * n)], g.px) : [0, 0];
    if (!env.tall) slip[0] += track(LEAN, s.d) * (env.view[2] - env.view[0]);
    g.env = { ...env, view: env.view.map((v, i) => v - slip[i % 2]) }; g.with({ at: slip }, () => scene(g, s.d, g.env));
    // Words at the bottom take a strip of page color up with them as they leave. This carries it on down to the edge of the screen, so nothing comes back into sight underneath them
    const k = Math.round(s.d), [x0, y0, x1, y1] = env.view, up = 0.46 * (y1 - y0) * (s.d - k) - (env.tall ? 74 * g.px : 0), left = 1 - smooth(part(s.d - k, 0.24, 0.49));
    if (up > 0 && left > 0 && (env.tall || k === 3 || k === 6)) g.rect(x0 - 9, y1 - up, x1 - x0 + 18, up + 9, { fill: env.look[{ 1: "yolk", 3: "clear" }[k] ?? "ground"], alpha: left });
  },
};

function scene(g, D, env) {
  const { look, view, t } = env, near = (x0, y0, x1, y1) => view[2] > x0 && view[0] < x1 && view[3] > y0 && view[1] < y1, shadow = { part: "shadow" };
  const me = { ...cooked(D), d: D, a: 1 };
  const value = D <= 7 ? clamp(-me.at[1] / PER, 4, D < 5 ? 100 : 150) : lerp(4, 150, phase(D, 7.1, 7.86));
  // the column climbs once more at the end, and brings each egg back as it passes
  const past = D > 7 ? TRAIL.map((d) => { const e = cooked(d), T = -e.at[1] / PER; return { ...e, d, a: smooth(part(value, Math.min(T, 149) - 6, Math.min(T, 149) - 1)) }; }).filter((e) => e.a > 0) : [], all = [...past, me];
  const paint = (e) => g.with({ alpha: e.a }, () => { egg(g, look, e); shards(g, look, e); }), some = (d0, d1) => { for (const e of all) if (e.d > d0 && e.d <= d1) paint(e); };
  // the pot rises up the wall as its water heats, until it stands at 100
  const pot = { at: add(D < 4 ? me.at : BOIL, REST), shape: POT }, foot = JARS.at[1], cup = CUP[1] + 217;
  const cups = D < 5 ? 1 : smooth(part(D, 7.02, 7.12)), CUPS = cups > 0 && near(-420, cup - 460, -80, cup + 110), POTS = D > 3.02 && near(pot.at[0] - 300, pot.at[1] - 640, pot.at[0] + 300, pot.at[1] + 220), FRYS = D > 5 && near(290, -2130, 1270, -1640), JARRED = D > 5 && near(80, -520, 420, 220);
  const shelves = (how) => { if (CUPS) g.with({ alpha: cups }, () => shelf(g, look, { x0: CUP[0] - 104, x1: CUP[0] + 104, y: cup, ...how })); if (POTS) shelf(g, look, { x0: pot.at[0] - 262, x1: pot.at[0] + 262, y: pot.at[1] + RING, ...how }); if (FRYS) shelf(g, look, { x0: PANS.at[0] - 268, x1: PANS.at[0] + 268, y: PANS.at[1] + RING, ...how }); if (JARRED) shelf(g, look, { x0: 98, x1: 376, y: foot, ...how }); };

  // ---- the wall: every shadow first, then the shelves and the thermometer, which slides aside on a wide screen while we look into the egg
  const bx = (env.tall ? 0 : 240) * (smooth(part(D, 4.5, 4.9)) - smooth(part(D, 5.28, 5.5))), board = (how) => thermometer(g, look, { ...SCALE, at: [bx, 0], ...how }); board(shadow); shelves(shadow);
  const holder = (how) => { if (CUPS) g.with({ alpha: cups }, () => eggcup(g, look, { at: CUP, ...how })); }; holder(shadow); if (JARRED) jar(g, look, { ...JARS, ...shadow });
  for (const [on, v] of [[POTS, pot], [FRYS, PANS]]) if (on) { vessel(g, look, { ...v, ...shadow }); burner(g, look, { at: v.at, ...shadow }); }
  for (const e of all) cast(g, look, [eggOutline(e)], { alpha: e.a, by: e.d > 1 ? [18, 23] : [16, 20] });
  shelves({ shadow: 0 }); board({ value, shadow: 0 });
  g.with({ clip: [[bx - HALF, view[1] - 9], [bx + HALF, view[1] - 9], [bx + HALF, view[3] + 9], [bx - HALF, view[3] + 9]] }, () => { for (const e of all) if (Math.abs(e.at[0]) < 230) cast(g, look, [eggOutline(e)], { alpha: e.a, by: [18, 23], on: look.white }); });
  if (D > 7) g.line(ROAD, { stroke: look.soft, width: 1.5, dash: [0.1, 5], alpha: 0.8 * smooth(part(D, 7.5, 7.95)) });

  // ---- 20 degrees: the egg cup
  holder({ part: "back" }); some(-1, 1.02); holder({ part: "front" });
  some(1.02, 3.02); // up to 66: the white is setting
  // ---- 100: the pot
  if (POTS) {
    const [x, y] = pot.at, top = y - LEVEL, water = { ...pot, level: LEVEL, t }, box = [[x - 214, top + 3], [x + 214, top + 3], [x + 214, y - 10], [x - 214, y - 10]], boil = smooth(part(value, 84, 99)), wet = all.filter((e) => e.d > 3.02 && e.d < 5.29);
    vessel(g, look, { ...pot, part: "back" }); steam(g, look, { at: [x - 6, top - 4], w: 330, h: 300, n: 5, t, alpha: boil }); liquid(g, look, water);
    g.with({ clip: box }, () => { for (const e of wet) g.poly(eggOutline(e).map((p) => add(p, [13, 16])), { fill: shade(look.water, -0.42), alpha: 0.75 * e.a }); });
    g.with({ alpha: D < 4 ? smooth(part(D, 3.72, 3.92)) : 1 }, () => currents(g, look, { paths: [-1, 1].flatMap((e) => round(e, (wet[0] ?? { at: ROLL }).at[0] - x).map((p) => p.map((q) => add([x, y], q)))), t, n: 5, thick: 9, speed: 0.09 }));
    wet.forEach(paint);
    g.with({ clip: [box, ...wet.map((e) => eggOutline(e))], rule: "evenodd" }, () => bubbles(g, look, { box: [x - 196, top + 4, x + 196, y - 12], n: 34, r: 7, t, speed: 0.7, alpha: 0.95 * boil })); liquid(g, look, { ...water, veil: 0.08 });
    if (D > 4.6 && D < 5.12) rings(g, look, me, smooth(part(D, 4.62, 4.92)) * (1 - part(D, 5.03, 5.1)));
    if (D >= 5.29 && D < 5.5) paint(me);
    splash(g, look, [ROLL[0], top], part(D, 5.12, 5.36), look.water);
    vessel(g, look, { ...pot, part: "front", warmth: 1 }); burner(g, look, { at: pot.at, t });
  } else { some(3.02, 5); if (D > 5 && D < 5.5) paint(me); }
  for (const e of past) if (e.d > 5.02 && e.d < 6) paint(e);
  // ---- 150: the pan
  if (FRYS) { vessel(g, look, { ...PANS, part: "back" }); liquid(g, look, { ...PANS, level: 27, color: look.butter, t, still: true }); steam(g, look, { at: [FRY[0] - 4, PANS.at[1] - 60], w: 400, h: env.tall ? 340 : 210, n: 6, t, alpha: 0.8 * smooth(part(value, 138, 149)) }); }
  const foam = D > 7 ? smooth(part(value, 144, 150)) : smooth(part(D, 5.95, 6)) * (1 - part(D, 6.03, 6.2)); if (FRYS) sizzle(g, look, t, foam, false);
  if (D >= 5.5 && D < 6.03) paint(me); for (const e of past) if (e.d === 6) paint(e);
  if (FRYS) { sizzle(g, look, t, foam, true); vessel(g, look, { ...PANS, part: "front", warmth: 1 }); burner(g, look, { at: PANS.at, t }); }
  // ---- 4: the jar
  for (const e of past) if (e.d > 6) paint(e);
  if (JARRED) {
    const pink = mix(look.beet, look.white, 0.24), corn = (k) => [lerp(142, 330, hash(k, 3)), foot - 16 - 6 * hash(k, 4)];
    jar(g, look, { ...JARS, part: "back", level: 300, color: pink, fill: 0.86, t }); dill(g, look, { at: [156, foot - 14], h: 216, rot: -0.03 }); dill(g, look, { at: [320, foot - 14], h: 190, rot: 0.02 });
    for (let k = 0; k < 11; k++) g.circle(corn(k), 5.4, { fill: g.radial(corn(k), 7, [[0, mix(look.iron, look.white, 0.4)], [1, look.iron]], add(corn(k), [-2, -2])), stroke: look.edge, width: 0.9 });
    if (D >= 6.03) paint(me);
    liquid(g, look, { ...JARS, shape: { side: [[131, -330], [131, -20], [118, 0], [0, 0]], wall: 1 }, level: 300, color: pink, veil: 0.1, t });
    splash(g, look, [SOUR[0], foot - 300], part(D, 6.83, 6.985), pink); jar(g, look, { ...JARS, part: "front", lid: phase(D, 7.05, 7.4) });
  } else if (D >= 6.03) paint(me);
  // ---- up close
  if (D < 1.6) inYolk(g, look, smooth(part(D, 0.6, 0.86)) * (1 - smooth(part(D, 1.12, 1.4))), add(me.at, EGG.yolkAt), D, env);
  if (D > 2.6 && D < 3.32) inWhite(g, look, smooth(part(D, 2.64, 2.9)) * (1 - smooth(part(D, 3.13, 3.31))), me, env);
  // ---- how hot each one was
  const a = smooth(part(D, 7.72, 7.94)), gap = 14 * g.px; if (a > 0) for (const [text, x, y, anchor] of [["20 °C", CUP[0] - 104 - gap, CUP[1], "end"], ...(g.px < 6 ? [["66 °C", SET[0] - 100 - gap, SET[1], "end"]] : []), ["100 °C", BOIL[0], pot.at[1] + RING + 24 + gap], ["150 °C", PANS.at[0], PANS.at[1] + RING + 24 + gap], ["4 °C", JARS.at[0] + JAR.r + gap, SOUR[1], "start"]]) g.label(text, [x, y], { size: 14, alpha: a, bold: true, anchor });
}
/** The way the water runs on one side of the pot: up along the egg, across the top, down along the wall, back over the hot base. e: -1 left, 1 right. ex: where the egg lies */
function round(e, ex) {
  const egg = ex + e * 152, W = 203 - e * egg, R = Math.min(W / 2, 62), [top, low] = [-252, -15]; if (W < 30) return [];
  const bend = (u, y, a) => range(9, (i) => polar(R, rad(a + i * 11.25), [u, y])); // corners, clockwise from the lower inside one
  return [[...bend(R, low - R, 90), ...bend(R, top + R, 180), ...bend(W - R, top + R, 270), ...bend(W - R, low - R, 0)].map(([u, y]) => [egg + e * u, y])];
}
/** How far each temperature has walked into the egg: thin rings, with their numbers along the pointed end. */
function rings(g, look, e, a) {
  if (a <= 0) return; const q = (T) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; e.heat(m) < T ? (lo = m) : (hi = m); } return lo; };
  for (const T of [90, 80, 70]) { const d = q(T); if (d < 0.05) continue; const line = eggShape(d, 90).map((p) => add(e.at, turned(p, e.rot))); g.poly(line, { stroke: look.heat, width: 1.3, alpha: 0.75 * a, dash: [5, 4] }); g.label(g.px > 0.4 ? `${T}°` : `${T} °C`, line[0], { size: 13, alpha: a, color: look.ink, halo: T > 75 ? look.white : mix(look.yolk, look.butter, 0.62) }); }
}
/** Fat drops in the water of the yolk, each in its coat. a: how much of the close view to show. o: the middle of the yolk */
function inYolk(g, look, a, o, D, env) {
  if (a <= 0) return; const [x0, y0, x1, y1] = env.view.map((v, i) => (v - o[i % 2]) / TINY), px = g.px / TINY, W = (x1 - x0) / px, H = (y1 - y0) / px, up = 0.46 * H * (D - 1);
  // how much of a drop to show: none where the words are on their way past, so they stay easy to read
  const left = W - clamp(W * 0.034, 20, 52) - Math.min(23 * clamp(W * 0.016, 17, 25), W * 0.3), top = H - 0.36 * Math.min(H, 844) + clamp(0.22 * H - 116, 25, 70) - up;
  const free = (x, y, r) => { const X = (x - x0) / px, Y = (y - y0) / px, R = (r * 1.2) / px; return smooth(part((env.tall ? top - Y : Math.max(left - X, Math.abs(Y - H / 2 + up) - Math.min(150, H * 0.3))) - R, 0, 26)); };
  g.with({ at: o, scale: TINY, alpha: a }, () => {
    for (let i = 0; i < 300; i++) { const p = [190 * spread(i, 11), 130 * spread(i, 12)]; if (p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1) g.circle(p, 0.5 + 1.7 * hash(i, 13), { fill: look.butter, alpha: 0.24 }); }
    for (const [list, from] of [[MORE, 40], [DROPS, 0]]) list.forEach((d, i) => { const [x, y, r] = d; if (x < x0 - r - 3 || x > x1 + r + 3 || y < y0 - r - 3 || y > y1 + r + 3) return; const see = free(x, y, r); if (see > 0) g.with({ alpha: see }, () => droplet(g, look, { at: [x + 0.6 * Math.sin(env.t * 0.5 + i * 2), y + 0.6 * Math.cos(env.t * 0.43 + i * 3)], r, size: 0.92, n: Math.round(r * 3), t: env.t, seed: i + from })); });
  });
}
/** Proteins in the white, each one as open as the heat at its own spot makes it. */
function inWhite(g, look, a, me, env) {
  if (a <= 0) return; const o = add(me.at, CLOSE), T = (y) => me.heat(eggDepth([0, CLOSE[1] + y * TINY])), under = (c) => !env.tall && c.at[0] < 4 && c.at[1] > 13.5, free = smooth(part(Math.abs(me.d - 3), 0.08, 0.22)); // the crowd steps aside for the words
  g.with({ at: o, scale: TINY, alpha: a }, () => {
    g.rect(-240, -160, 480, 320, { fill: g.linear([0, -60], [0, 60], range(13, (i) => [i / 12, mix(look.clear, look.white, 0.72 * smooth(part(T(-60 + i * 10), 60.8, 62.6)))])) });
    const v = env.view.map((q, i) => (q - o[i % 2]) / TINY); v[3] -= 0.46 * (v[3] - v[1]) * Math.max(0, me.d - 3); // no need to draw what lies under the words on their way up
    const seen = ([x, y]) => x > v[0] && x < v[2] && y > v[1] && y < v[3];
    // the water between them: held still where the net has closed, free to run where it has not
    if (free < 1) { const run = (p) => env.t * 1.1 * (1 - smooth(part(T(p[1]), 60.9, 61.4))), dots = WET.map((p, i) => [((p[0] + 60 + run(p)) % 120) - 60 + 0.22 * Math.sin(env.t * 2.1 + i), p[1] + 0.22 * Math.cos(env.t * 1.7 + i * 2)]).filter(seen); g.line(dots.map((p) => [p, [p[0] + 0.01, p[1]]]), { stroke: look.water, thick: 0.34, alpha: 0.6 * (1 - free) }); }
    const how = { r: 2.7, thick: 0.62, t: env.t, shake: 0.16, open: (p) => part(T(p[1]), 60.98, 61.34), view: v }; proteins(g, look, NET.filter((c) => !under(c)), how); g.with({ alpha: free }, () => proteins(g, look, NET.filter(under), how));
  });
}
/** Drops thrown up where the egg goes in or comes out. u: 0 to 1 */
function splash(g, look, at, u, color) {
  if (u <= 0 || u >= 1) return;
  for (let i = 0; i < 18; i++) { const vx = 210 * spread(i, 5), vy = 300 + 260 * hash(i, 6), w = u * 1.15; g.circle([at[0] + vx * w, at[1] - vy * w + 620 * w * w], (3 + 8 * hash(i, 7)) * (1 - u * 0.5), { fill: mix(color, look.white, 0.25), stroke: look.edge, width: 1, alpha: 1 - smooth(part(u, 0.75, 1)) }); }
}
/** Butter foaming on the hot pan: most of it behind the egg, a little against its foot. */
function sizzle(g, look, t, a, front) {
  if (a <= 0) return; const y = PANS.at[1] - 27;
  for (let i = 0; i < 90; i++) {
    const back = 1 - hash(i, 12) ** 0.6, e = i % 2 ? 1 : -1; if (front !== back < 0.12) continue;
    const x = front ? FRY[0] + e * (52 + 60 * hash(i, 8)) : FRY[0] + e * (40 + 170 * hash(i, 8)) * (1 - 0.18 * back), life = (hash(i, 9) + t * (0.4 + 0.5 * hash(i, 10))) % 1, r = (front ? 2.5 + 5 * hash(i, 11) : 2 + 7 * hash(i, 11) ** 2) * Math.sin(Math.PI * life) ** 0.5;
    g.circle([x, y + 1 - back * 21 - r * 0.4], r, { fill: alpha(look.white, 0.62), stroke: mix(look.butter, look.crust, 0.4), width: 0.9, alpha: clamp(a) }).circle([x - r * 0.3, y + 1 - back * 21 - r * 0.8], r * 0.24, { fill: shade(look.white, 0.7), alpha: clamp(a) });
  }
}
