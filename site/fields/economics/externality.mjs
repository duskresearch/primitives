import { along, clamp, dist, dot, hash, length, lerp, perp, phase, range, smooth, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { H, cast, cloth, group, hoop, limb, person, spindle, stall, tag } from "./parts.mjs";
import { pile } from "./_pile.mjs";

// All in coins for one roll of cloth: worth to the buyer, price, cost to make, harm downstream, cost of cleaning the water.
const WORTH = 12, PRICE = 10, MAKE = 6, HARM = 8, TANK = 3;
const VIEW = (T) => (T ? { yaw: 0, pitch: 46 } : { yaw: -16, pitch: 40 });
// Where everything stands. On a wide page the river runs across, on a phone it runs down.
const WIDE = {
  river: [[-900, 420], [-640, 300], [-420, 205], [-250, 160], [-120, 92], [20, 12], [200, -48], [380, -92], [640, -210], [960, -330]],
  stall: [-290, 20], buyer: [-212, -52], tub: [-190, 14], pipe: [[-174, 24, 10], [-158, 47, 12], [-130, 86, 13]], tank: [-160, 46],
  clean: [-404, -112], gold: [-356, -112], cost: [-304, -112], price: [-256, -112], spare: [-180, -124], sum: [-32, -112], sum2: [18, -97.7], post: [-376, -6],
  her: [150, 46], bill: [100, 36], line: [[166, 70], [396, 44]],
};
const TALL = {
  river: [[380, 940], [230, 560], [168, 380], [142, 270], [70, 130], [-30, 20], [-110, -90], [-152, -210], [-160, -340], [-90, -560], [20, -900]],
  stall: [-90, 330], buyer: [-14, 256], tub: [-2, 340], pipe: [[20, 338, 10], [70, 333, 12], [134, 328, 13]], tank: [68, 333],
  clean: [-236, 186], gold: [-152, 186], cost: [-110, 186], price: [-62, 186], spare: [-4, 190], sum: [118, 60], sum2: [168, 60], post: [-184, 300],
  her: [-50, -204], bill: [-12, -286], line: [[-34, -186], [180, -196]],
};
const HALF = 35, LANES = 18; // half the width of the river, and the lanes its color is worked out in
for (const L of [WIDE, TALL]) {
  L.path = through(L.river, 16); L.len = length(L.path); const near = (q) => range(400, (i) => i / 399).reduce((b, t) => (dist(along(L.path, t).p, q) < dist(along(L.path, b).p, q) ? t : b), 0) * L.len;
  L.s0 = near(L.pipe[2]); L.sw = near([(L.line[0][0] + L.line[1][0]) / 2, (L.line[0][1] + L.line[1][1]) / 2]); const a = along(L.path, L.s0 / L.len); L.side = Math.sign(dot(perp(unit(a.dir)), [L.pipe[2][0] - a.p[0], L.pipe[2][1] - a.p[1]])) || 1;
  L.lane = clamp(((HALF - Math.abs(dot(perp(unit(a.dir)), [L.pipe[2][0] - a.p[0], L.pipe[2][1] - a.p[1]]))) / (2 * HALF)) * LANES, 0, LANES); // the lane of water under the mouth of the pipe
}
const POST = 14, page = (T, [x, y, z]) => { const v = VIEW(T), a = (v.yaw * Math.PI) / 180, b = (v.pitch * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), -(x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b) - z * Math.cos(b)]; };
/** What the dyer does: when dirty water costs him more than a tank, he buys the tank. The clean water then runs down the river behind the last of the dye. */
const state = (s, L) => { const clean = phase(s.gold, TANK + 0.15, TANK + 0.85) * s.react, d = L.s0 + s.dye * (L.len - L.s0), c = L.s0 - 120 + phase(clean, 0.34, 1) * (L.len - L.s0 + 260); return { clean, tank: phase(clean, 0, 0.36), red: (q) => smooth(clamp((d - q) / 110)) * (1 - smooth(clamp((c - q) / 110))) * (s.dye > 0 ? 1 : 0) }; };

const FULL = { frame: [-472, -192, 906, 330], tall: [-250, -366, 456, 590], room: [0, 0.04, 1, 0.9] }, SHOP = { frame: [-452, -198, 430, 326], tall: [-250, -366, 440, 420], room: [0, 0.05, 1, 0.84] }, PIPE = { frame: [-246, -197, 350, 214], tall: [-34, -322, 206, 172], room: [0, 0, 1, 1] };
export default {
  ask: "Who pays for the dye in the river?",
  live: true, still: 0.8,
  opening: { paid: 0, dye: 0, gold: 0, where: 0, sum: 0, react: 0, tell: 0, offer: 0, law: 0 },
  frame: FULL.frame, tall: FULL.tall,
  title: { set: { dye: 1 }, frame: [-366, -186, 790, 380], tall: [-250, -350, 456, 560], room: [0, 0.03, 1, 0.99] },
  beats: [
    { say: "A dyer sells a roll of red cloth for 10 coins. It cost him 6 to make. The buyer would have paid 12. Both of them come out ahead.", at: "bl", set: { paid: 1, tell: 1 }, frame: [-362, -190, 330, 280], tall: [-172, -500, 372, 556], room: [0.2, 0.04, 1, 0.85] },
    { say: "The leftover dye runs out of a pipe into the river. The price says nothing about that.", at: "tr", set: { paid: 1, dye: 0.14 }, ...PIPE },
    { say: "The river carries it down to someone who never met either of them. She washes sheets in this water.", at: "bl", set: { paid: 1, dye: 1 }, ...FULL },
    { say: "Clean sheets now cost her 8 coins,\nand she bought nothing.", at: "tl", size: "l", set: { paid: 1, dye: 1, gold: HARM, tell: 1 }, frame: [22, -92, 388, 176], tall: [-128, 40, 318, 300], room: [0, 0.27, 1, 1.02], tallRoom: [0, 0.2, 1, 1] },
    { say: "The buyer gained 2 coins and the dyer 4. She lost 8. A cost that lands on someone outside the deal is called an externality.", at: "l", set: { paid: 1, dye: 1, gold: HARM, where: 1, sum: 1, tell: 1 }, frame: [-92, 2, 122, 96], tall: [88, -150, 112, 146], room: [0.33, 0.06, 1, 0.98] },
    { say: "Send her bill to the one who pours the dye. He owes 8 coins for every roll that stains the river.", at: "bl", set: { paid: 1, dye: 1, gold: HARM, where: 2, law: 1, tell: 1 }, ...SHOP },
    { say: "He looks for a cheaper way. A barrel of charcoal soaks up the dye for 3 coins a roll, so he buys one.", at: "tr", set: { paid: 1, dye: 1, gold: HARM, where: 2, law: 1, react: 0.56, offer: 1 }, ...PIPE, frame: [-246, -198, 354, 216] },
    { say: "The water runs clear and her sheets stay white. He poured the dye away as long as the bill went to someone else. When it came to him, the barrel was cheaper.", at: "bl", set: { paid: 1, dye: 1, gold: HARM, where: 2, law: 1, react: 1, offer: 1 }, ...FULL },
  ],
  play: { say: "The barrel costs him 3 coins a roll. Slide the tag to set what he owes for a dirty one, and find the smallest charge that keeps the river clear.", at: "bl", ...FULL, set: { paid: 1, dye: 1, gold: 2, where: 2, law: 1, react: 1, offer: 1, tell: 1 }, low: { at: "tl" } },
  handles: [{ key: "gold", min: 0, max: 8, step: 1, glide: true, from: 9, label: "What the dyer owes for each dirty roll, in coins", value: (s) => { const n = Math.round(s.gold); return `${n} ${n === 1 ? "coin" : "coins"} for each dirty roll. ${n > TANK ? "He buys the barrel, and the river runs clear" : n ? "He pays, and the river stays red" : "He pours the dye out, and she pays"}`; }, at: (s, env) => page(env.tall, [...(env.tall ? TALL : WIDE).post, 26 + s.gold * POST]) }],
  thumb: 0, strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look } = env, T = env.tall, L = T ? TALL : WIDE, w = space(g, VIEW(T)), st = state(s, L), tone = mix(look.red, look.paper, 0.06);
    water(w, look, L, st, env.t);
    // the shop, its tub of dye, and the pipe
    const S = L.stall; stall(w, look, { at: S, keeper: (q) => person(q, look, { at: [S[0], S[1] + 16], coat: look.wheat, hat: "none", apron: look.red }), goods: (q) => { cloth(q, look, { at: [S[0] - 32, S[1] - 2, 32], k: 0.86, color: look.red }); cloth(q, look, { at: [S[0] + 30, S[1] + 4, 32], k: 0.7, color: shade(look.red, -0.2) }); } });
    const tub = L.tub, wood = shade(look.wood, 0.12); spindle(w, { at: tub, layers: [[wood, [[22, 0], [23, 7]]], [look.silver, [[23.6, 7], [23.8, 10]]], [wood, [[23.6, 10], [25, 24]]], [look.silver, [[25.6, 24], [25.6, 27]]], [wood, [[25.4, 27], [25.6, 30]]]], after: () => { const c = w.p([...tub, 30]), k = Math.sin((VIEW(T).pitch * Math.PI) / 180); g.ellipse(c, 22.6, 22.6 * k, { fill: shade(look.red, -0.45), stroke: look.edge, width: 1 }).ellipse([c[0], c[1] + 1.6], 21.6, 20.6 * k, { fill: look.red }).ellipse([c[0] - 6, c[1] - 3], 9, 3.4 * k, { fill: shade(look.red, 0.32), alpha: 0.7 }); } });
    limb(w, { points: L.pipe, r: 5, color: shade(look.wood, -0.1), nudge: 4 });
    const m = L.pipe[2]; if (s.dye > 0) w.paint([m[0], m[1], 4], () => { const a = w.p([m[0], m[1], m[2] - 1]), b = w.p([m[0], m[1], m[2] - 1 - 14 * phase(s.dye, 0, 0.05)]), c = mix(look.red, mix(look.blue, look.paper, 0.4), st.tank); g.line([a, b], { stroke: look.edge, thick: 8.5 }).line([a, b], { stroke: c, thick: 6.6 }).line([[a[0] - 1.6, a[1]], [b[0] - 1.6, b[1]]], { stroke: shade(c, 0.35), thick: 1.2 }); }, { nudge: -8 });
    if (st.tank > 0) { const z = 420 * (1 - st.tank) ** 1.6, k = L.tank, o = [[15, 0], [17.5, 12], [17.8, 20], [15.6, 33]]; cast(w, [...hoop(k, 17 * st.tank), ...hoop([...k, 33 * st.tank], 15 * st.tank)]); spindle(w, { shadow: false, at: [...k, z], layers: [[wood, o.slice(0, 2)], [look.silver, [[18, 12], [18.2, 15]]], [wood, o.slice(2)]], after: () => { const c = w.p([...k, z + 33]), e = Math.sin((VIEW(T).pitch * Math.PI) / 180); g.ellipse(c, 13.4, 13.4 * e, { fill: mix(look.edge, look.wood, 0.12), stroke: look.edge, width: 1 }); for (let i = 0; i < 26; i++) { const a = hash(i, 3) * 6.283, r = 11.4 * Math.sqrt(hash(i, 5)); g.ellipse([c[0] + r * Math.cos(a), c[1] + r * e * Math.sin(a)], 2, 1.3, { fill: mix(look.edge, look.silver, 0.12 + 0.3 * hash(i, 8)) }); } } }); }
    // the buyer, who walks off with a roll
    const B = L.buyer, u = phase(s.paid, 0.35, 0.95), up = clamp(u * 1.4); person(w, look, { at: B, coat: look.blue, hat: "bowler", face: -80, reach: [[B[0] + 14, B[1] - lerp(8, 17, up), lerp(27, 37, up)], [B[0] - 14, B[1] - lerp(8, 17, up), lerp(27, 37, up)]] });
    cloth(w, look, { at: [lerp(S[0] + 2, B[0], u), lerp(S[1] - 14, B[1] - 20, u), lerp(33, 32, u) + 120 * u * (1 - u)], k: 0.8, layer: 1 });
    // coins: what he keeps, what he pays, and what the cloth cost to make
    const hop = (a, b, v, high = 60, bow = 0) => [lerp(a[0], b[0], v), lerp(a[1], b[1], v) - bow * 4 * v * (1 - v), lerp(a[2] ?? 0, b[2] ?? 0, v) + 4 * high * v * (1 - v)], pay = phase(s.paid, 0, 0.6), s1 = phase(s.sum, 0, 0.55), s2 = phase(s.sum, 0.25, 0.8), left = WORTH - PRICE, gain = PRICE - MAKE;
    pile(w, look, { at: hop(L.spare, L.sum, s1, T ? 40 : 0, T ? 0 : 20), n: left });
    pile(w, look, { at: hop([...L.spare, left * H], L.price, pay), n: MAKE });
    pile(w, look, { at: s2 > 0 ? hop([...L.price, MAKE * H], [...L.sum, left * H], s2, T ? 50 : 24, T ? 0 : 26) : hop([...L.spare, (left + MAKE) * H], [...L.price, MAKE * H], pay), n: gain, over: true });
    pile(w, look, { at: L.cost, n: MAKE, metal: look.silver });
    const v = s.where, gold = v <= 1 ? hop(L.bill, L.sum2, smooth(v)) : hop(L.sum2, L.gold, smooth(v - 1), T ? 60 : 0, T ? 0 : 86);
    if (v > 1 && s.gold > 0.01) { cast(w, [...hoop(gold, 20), ...hoop([gold[0], gold[1], gold[2] + s.gold * H], 20)]); group(w, gold, (q) => { q.casts = [[[0, 0]]]; pile(q, look, { at: gold, n: s.gold, metal: look.gold }); }, { nudge: -150 }); } // it goes by in front of the others
    else pile(w, look, { at: gold, n: s.gold, metal: look.gold });
    if (s.offer > 0) pile(w, look, { at: L.clean, n: TANK * s.offer, metal: look.silver });
    // every pile has its name on the cloth in front of it
    const say = (word, n, at, a, size = T || env.low ? 12.5 : 16, above = false) => a > 0.01 && w.label(`${word}\n${n}`, [at[0], at[1] + (above ? 20 : 0), above ? at[2] : 0], { shift: [!env.low ? 0 : word === "Barrel" ? -20 : word === "Owed" ? 3 : 0, above ? -1.7 * size : (20 * Math.sin((VIEW(T).pitch * Math.PI) / 180)) / g.px + 1.35 * size], size, alpha: a * phase(s.tell, 0.6, 1), bold: true, layer: 9 });
    const there = phase(v, 1.7, 2), shop = (1 - phase(s.sum, 0, 0.4)) * (1 - clamp(s.gold) * (1 - there)) * (1 - phase(s.offer, 0, 0.4)), big = T ? 19 : 25;
    say("Price", PRICE, [...L.price, PRICE * H], phase(s.paid, 0.7, 1) * shop); say("Cost", MAKE, [...L.cost, MAKE * H], shop); say("Saved", left, [...L.spare, left * H], phase(s.paid, 0.7, 1) * shop);
    say("Gained", left + gain, [...L.sum, (left + gain) * H], phase(s.sum, 0.8, 1), big); say(v > 1 ? "Owed" : "Lost", Math.round(s.gold), [gold[0], gold[1], s.gold * H], v <= 1 ? clamp(s.gold - 1) * (1 - 2 * Math.min(phase(v, 0, 0.3), 1 - phase(v, 0.8, 1))) : there, v > 0.5 && v < 1.5 ? big : undefined, v < 0.5 && !T); say("Barrel", TANK, [...L.clean, TANK * H], s.offer);
    // the charge, on a post with a notch for every coin
    if (s.law > 0) { const p = L.post, z = 340 * (1 - phase(s.law, 0.2, 1)), top = 38 + 8 * POST; const near = phase(s.law, 0.2, 1); cast(w, [...hoop(p, 8 * near), ...hoop([...p, top * near], 5 * near)]); spindle(w, { shadow: false, at: [...p, z], layers: [[look.wood, [[8, 0], [8, 4]]], [shade(look.wood, 0.16), [[4, 4], [4, top]]], [look.gold, [[5.4, top], [5.4, top + 4], [0.1, top + 8]]]] });
      w.line(range(9, (i) => { const q = 26 + i * POST; return [[p[0] - 4, p[1] - 4, z + q], [p[0] + 4, p[1] - 4, z + q]]; }), { stroke: look.edge, width: 1.1, layer: 1 }); tag(w, look, { at: [p[0], p[1], z + 26 + s.gold * POST], text: String(Math.round(s.gold)), size: T ? 26 : 22, side: -1 }); }
    laundry(w, look, L, st, env.t, tone); w.done();
  },
  notes: {
    answer: "The people downstream do. The price of dyed cloth covers what the dyer spends and what the buyer wants, and leaves out what it costs anyone else. Such a cost is called an externality. Because neither side of the deal feels it, too much harm is done, until whoever causes it has to pay for it.",
    meet: [["Sparks from trains", "In 1920 the economist Arthur Pigou wrote about sparks from steam engines that burned the woods beside the track. For harm that whoever causes it does not pay for, he suggested a tax."], ["Stockholm", "In 2006 the city tried charging cars to drive in or out of its center. Traffic across that line fell by about a fifth, and people in the city then voted to keep the charge."], ["Bees", "It can be a gift as well as a cost. Bees from one garden's hive pollinate the neighbors' fruit trees for nothing. Big orchards pay beekeepers to bring their hives."]],
    number: ["2.3 kg", "Carbon dioxide from burning one liter of gasoline. The driver gets the trip, and everyone gets the gas."],
    wrong: ["If the buyer and the seller are both happy, the deal is good for everyone.", "It is good for the two of them. To know whether it is good for everyone, add the people who were never asked."],
    about: { name: "Externality", wiki: "https://en.wikipedia.org/wiki/Externality" }, see: ["economics/tragedy-of-the-commons", "economics/supply-and-demand"],
  },
};
/** The river, in lanes, so that the dye starts as a thread along one bank and spreads until it fills the water. */
function water(w, look, L, st, t) {
  w.paint([0, 0, 0], () => {
    const g = w.g, half = HALF, n = 170, V = g.env.view, rows = range(n + 1, (i) => { const q = (i / n) * L.len, a = along(L.path, i / n), m = perp(unit(a.dir)), k = 1 + 0.1 * Math.sin(q / 60) + 0.06 * Math.sin(q / 23 + 1); return { q, a: a.p, m: [m[0] * L.side, m[1] * L.side], k }; });
    const at = (r, v) => w.p([r.a[0] + r.m[0] * v * r.k, r.a[1] + r.m[1] * v * r.k, 0]), seen = (p, pad = 60) => p[0] > V[0] - pad && p[0] < V[2] + pad && p[1] > V[1] - pad && p[1] < V[3] + pad, band = (a, b) => [...rows.map((r) => at(r, a)), ...[...rows].reverse().map((r) => at(r, b))];
    g.poly(band(half + 19, -half - 19), { fill: look.grass, stroke: look.edge, width: 1.2 }).poly(band(half + 4, -half - 4), { fill: mix(look.wood, look.edge, 0.35) });
    const cut = clamp(Math.ceil(12 / g.px / 24), 1, 4), lanes = LANES * (g.px < 0.2 ? 2 : 1), per = LANES / lanes, far = L.s0 + 90 + 13 * Math.max(L.lane, LANES - L.lane), red = shade(look.red, -0.1), clear = shade(look.blue, 0.02), tint = (q, lane) => mix(clear, red, 0.92 * st.red(q) * smooth(clamp((q - L.s0 - Math.abs(lane - L.lane) * 13 + 22) / 90)));
    for (let i = 0; i < n; i++) { if (!seen(w.p([...rows[i].a, 0]), 90)) continue; const q0 = rows[i].q, all = q0 < L.s0 - 60 || q0 > far; for (let j = 0; j < (all ? 1 : lanes); j++) { const a = all ? half : half - (j / lanes) * 2 * half, b = all ? -half : half - ((j + 1) / lanes) * 2 * half; const A = at(rows[i], a), B = at(rows[i + 1], a), C = at(rows[i + 1], b), D = at(rows[i], b); for (let m = 0; m < cut; m++) { const u = m / cut, v = (m + 1) / cut, on = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)], c = tint(lerp(rows[i].q, rows[i + 1].q, (u + v) / 2), all ? LANES / 2 : (j + 0.5) * per); g.poly([on(A, B, u), on(A, B, v), on(D, C, v), on(D, C, u)], { fill: c, stroke: c, width: 0.9 }); } } }
    g.line([1, -1].map((k) => rows.map((r) => at(r, k * half))), { stroke: look.edge, width: 1, alpha: 0.7 });
    // ripples, carried along
    for (let i = 0; i < 90; i++) { const lane = hash(i, 2), q = (hash(i, 1) * L.len + t * (26 + 12 * Math.sin(lane * Math.PI))) % L.len, long = 16 + 26 * hash(i, 3), edge = Math.min(1, q / 60, (L.len - q) / 60), v = half * (0.86 - 1.72 * lane), pts = range(6, (j) => { const e = clamp((q + (j / 5) * long) / L.len, 0, 1) * n, k = Math.min(n - 1, Math.floor(e)), f = e - k, a = at(rows[k], v), b = at(rows[k + 1], v); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }); if (seen(pts[0])) g.line(pts, { stroke: shade(tint(q, lane * LANES), 0.42), width: 1.4, alpha: 0.7 * edge }); }
    // grass along the banks
    const blades = [[], []]; for (let i = 0; i < 420; i++) { const r = rows[Math.floor(hash(i, 11) * n)], side = i % 2 ? 1 : -1, p = at(r, side * (half + 6 + 12 * hash(i, 12))); if (!seen(p)) continue; const x = p[0] + (hash(i, 13) - 0.5) * 14, h = 5 + 6 * hash(i, 14); for (const d of [-2.6, 0.3, 2.8]) blades[i % 4 > 1 ? 1 : 0].push([[x + d * 0.4 - 0.8, p[1]], [x + d * 0.4 + 0.8, p[1]], [x + d * 1.3 + Math.sin(t + i) * 0.5, p[1] - h]]); }
    blades.forEach((b, i) => b.length && g.poly(b, { fill: shade(look.grass, i ? 0.3 : -0.22) }));
  }, { layer: -3 });
}
/** Three sheets on a line, and the woman who washes them. The stain climbs from the hem. */
function laundry(w, look, L, st, t) {
  const g = w.g, [a, b] = L.line, stain = st.red(L.sw), white = shade(look.paper, 0.35), top = 96, rope = (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), top - 26 * u * (1 - u)], long = dist(a, b);
  for (const p of [a, b]) spindle(w, { at: p, layers: [[look.wood, [[6, 0], [6, 3]]], [shade(look.wood, 0.12), [[3.2, 3], [2.8, 102]]]] });
  w.line(range(31, (i) => rope(i / 30)), { stroke: shade(look.wheat, 0.2), width: 1.6, layer: 0 });
  range(3, (i) => { const u0 = 0.08 + i * 0.297, u1 = u0 + 0.255, drop = [72, 60, 72][i], N = 16, sway = (u, k) => 5 * k * Math.sin(t * 1.1 + u * 9 + i) + 3.4 * k * Math.sin(u * 40), P = (j, k) => { const u = lerp(u0, u1, j / N), r = rope(u); return [r[0], r[1] - sway(u, k), r[2] - drop * k]; };
    cast(w, [P(0, 0), P(N, 0), P(N, 1), P(0, 1)]);
    w.paint(P(N / 2, 0.5), () => {
      const q = (j, k) => w.p(P(j, k)), y0 = q(N / 2, 0)[1], y1 = q(N / 2, 1)[1], h = stain * [0.62, 0.42, 0.74][i], pink = mix(white, look.red, 0.62), pts = [...range(N + 1, (j) => q(j, 0)), ...range(9, (k) => q(N, k / 8)), ...range(N + 1, (j) => q(N - j, 1)), ...range(9, (k) => q(0, 1 - k / 8))];
      g.poly(pts, { fill: white, stroke: look.edge, width: 1.2 });
      if (h > 0.01) { const edge = (j) => 1 - h * (0.86 + 0.2 * Math.sin(j * 1.1 + i * 2) + 0.1 * Math.sin(j * 2.7)); for (const [k, c] of [[1, mix(white, look.red, 0.24)], [0.82, mix(white, look.red, 0.44)], [0.6, pink]]) g.poly([...range(N + 1, (j) => q(j, 1 - (1 - edge(j)) * k)), ...range(N + 1, (j) => q(N - j, 1))], { fill: c }); }
      for (let j = 0; j < N; j++) { const d = sway(lerp(u0, u1, (j + 1) / N), 1) - sway(lerp(u0, u1, j / N), 1); if (d < -0.3) g.poly([q(j, 0.12), q(j + 1, 0.12), q(j + 1, 1), q(j, 1)], { fill: look.edge, alpha: clamp(-d * 0.045, 0, 0.17) }); }
      g.poly(pts, { stroke: look.edge, width: 1.2 }); for (const j of [1, N - 1]) { const p = q(j, 0); g.rect(p[0] - 1.6, p[1] - 5, 3.2, 10, { r: 1, fill: look.wheat, stroke: look.edge, width: 0.9 }); }
    });
  });
  const h = L.her, hand = rope(0.1); person(w, look, { at: h, coat: mix(look.blue, look.paper, 0.35), hat: "scarf", hatColor: look.blue, apron: look.paper, face: -40, reach: [[hand[0], hand[1] - 5, 58], null] });
}
