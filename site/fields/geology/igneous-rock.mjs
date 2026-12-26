// Two stones standing in one lake of melted rock. They melt back into it, a hand lens slides over the lake, and the page dives through it to the atoms.
// Atoms are laid out inside the same crystal cells that drawCrystals paints, so the rows seen up close are the crystals seen from further off.
import { clamp, dist, hash, lerp, noise2, phase, range, ring, smooth, spread, TAU, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { block, crystals, drawCrystals, melt, smoke, stone, vein } from "./parts.mjs";

const R = 150, CELL = 62, GAP = 6.6;                // the lens, one slow crystal, the space between two atoms
const X = -365, TOP = -215, KM = 36, DEEP = 8;      // the crack the melt climbs, and the ground: 36 units to a kilometer
const PATCH = crystals({ r: 1000, size: CELL, seed: 4, wide: 1 });
const km = (u) => Math.max(0.0001, DEEP * u * u), bodyY = (u) => TOP + km(u) * KM, crust = (u) => 1 - phase(u, 0.02, 0.3), widest = (u) => Math.max(0.17, u ** 1.2);
/** How thick the body of melt is, in meters: a big pool deep down, less and less of it farther up, and at the end the skin of a flow. */
const thick = (u) => Math.max(0.2, 4500 * (km(u) / DEEP) ** 1.2), years = (u) => 0.01 * thick(u) ** 2; // a sheet of melt D meters thick sets in about D squared, over a hundred, years
const about = (n) => { const p = 10 ** Math.floor(Math.log10(n)); return Math.max(1, Math.round(n / p) * p).toLocaleString("en-US"); };
const wait = (u) => { const y = years(u), d = y * 365, [n, w] = y >= 1 ? [y, "year"] : d >= 2 ? [d, "day"] : [d * 24, "hour"], a = about(n); return `${a} ${w}${a === "1" ? "" : "s"}`; };
const deep = (u) => { const m = thick(u); return m >= 1000 ? `${(m / 1000).toFixed(1).replace(".0", "")} km thick` : `${about(m)} m thick`; };
const depth = (u) => { const d = km(u); return d >= 1 ? `${d.toFixed(1).replace(".0", "")} km down` : d >= 0.004 ? `${about(d * 1000)} m down` : "in the air"; };

// ---- The atoms: rows inside each crystal, and for each one a place in the melt it came from
const within = (p, cell, m) => { let s = 0; for (let i = 0; i < cell.length; i++) { const a = cell[i], b = cell[(i + 1) % cell.length], l = dist(a, b); if (l < 0.01) continue; const k = ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l; if (Math.abs(k) < m || (s && Math.sign(k) !== s)) return false; s = Math.sign(k); } return true; };
let kept; const atoms = () => kept ?? (kept = (() => {
  const A = []; PATCH.forEach((q, c) => {
    if (Math.hypot(...q.c) > R + CELL) return; const [skew, tall] = { quartz: [0.5, 0.866], pink: [0, 1], white: [0.26, 0.96], mica: [0.5, 0.866], glass: [0, 1] }[q.kind], a = q.turn, ca = Math.cos(a), sa = Math.sin(a);
    for (let j = -9; j <= 9; j++) for (let i = -14; i <= 14; i++) { const x = (i + skew * j) * GAP, y = j * GAP * tall, p = [q.c[0] + x * ca - y * sa, q.c[1] + x * sa + y * ca]; if (Math.hypot(...p) < R + 6 && within(p, q.cell, GAP * 0.36)) A.push({ p, d: Math.hypot(x, y), far: q.far, kind: q.kind }); }
  });
  let M = A.map((a, i) => { const t = hash(i, 5) * TAU, r = GAP * (0.55 + 0.5 * hash(i, 6)); return [a.p[0] + r * Math.cos(t), a.p[1] + r * Math.sin(t)]; });
  for (let k = 0; k < 40; k++) { const grid = new Map(), id = (p) => `${Math.floor(p[0] / GAP)},${Math.floor(p[1] / GAP)}`; M.forEach((p, i) => { const s = id(p); grid.get(s)?.push(i) ?? grid.set(s, [i]); });
    M = M.map((p, i) => { let dx = 0, dy = 0; const gx = Math.floor(p[0] / GAP), gy = Math.floor(p[1] / GAP); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const j of grid.get(`${gx + u},${gy + v}`) ?? []) { if (j === i) continue; const ex = p[0] - M[j][0], ey = p[1] - M[j][1], l = Math.hypot(ex, ey) || 0.1, w = GAP * 0.95 - l; if (w > 0) { dx += (ex / l) * w * 0.4; dy += (ey / l) * w * 0.4; } } return [p[0] + dx, p[1] + dy]; }); }
  return A.map((a, i) => ({ ...a, m: M[i] }));
})());

// ---- Where things stand. A phone gets the two stones one behind the other, and the lens below the ground instead of beside it
const placed = (tall) => (tall ? { shore: -214, stones: [["granite", -62, -104, 168, 3], ["obsidian", 84, 22, 122, 8]] } : { shore: -150, stones: [["granite", -150, -58, 168, 3], ["obsidian", 132, -14, 130, 8]] });
const lensAt = (s, env) => { const [x0, , x1] = env.view, k = env.tall && s.land > 0 ? smooth(clamp((x1 - x0 - 110) / 290)) : 0, come = phase(s.atoms, 0.02, 0.46); return { at: [lerp(0, -278, k) + 760 * (1 - come), lerp(0, 288, k) - 70 * Math.sin(come * Math.PI)], k: lerp(1, 0.74, k) }; };

export default {
  ask: "How can the same melted rock turn into speckled granite and smooth black glass?",
  live: true, still: 2,
  opening: { spin: 0, gone: 0, hot: 0, atoms: 0, grow: 0, chill: 0, body: 0, land: 0, u: 1 },
  frame: [-768, -544, 1067, 667], tall: [-235, -700, 433, 938],
  title: { set: {}, frame: [-768, -544, 1067, 667], tall: [-235, -700, 433, 938], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "Granite is packed with crystals you can see and feel. Obsidian is black glass, with hardly a crystal in it.", set: { spin: 1 }, frame: [-352, -362, 626, 391], tall: [-190, -372, 330, 560], at: "tr", room: [0, 0, 1, 1] },
    { say: "Melt them both, and you could not tell which was which.", set: { spin: 1, hot: 1 }, size: "l", frame: [-480, -420, 960, 600], tall: [-230, -640, 460, 996], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Go in close enough to see the atoms. Both rocks are made of the same kinds. In the melt they jostle past each other, and none of them keeps its place.", set: { spin: 1, hot: 1, atoms: 1 }, frame: [-74, -56, 148, 92], tall: [-52, -74, 104, 140], at: "bl", flood: "basalt" },
    { say: "Cool the melt slowly and the atoms have time to line up. Row by row they lock onto a crystal, and the crystal grows.", set: { gone: 1, hot: 1, atoms: 1, grow: 0.6 }, at: "bl", flood: "basalt" },
    { say: "The crystals grow until they run into each other, and lock together without a gap. That is granite.", set: { gone: 1, atoms: 1, grow: 1, body: 1 }, frame: [-170, -170, 340, 340], tall: [-162, -190, 324, 360], at: "l", flood: "basalt" },
    { say: "Cool the same melt in a hurry. It is so thick and sticky that its atoms are stuck before they can line up. No rows, no crystals. That is glass.", set: { gone: 1, atoms: 1, chill: 1 }, frame: [-52, -44, 104, 74], tall: [-44, -64, 88, 118], at: "br", flood: "basalt" },
    { say: "Deep down the rock all around is hot too, so a big pool of melt loses its heat very slowly. It can take hundreds of thousands of years to set, and its crystals grow big.", set: { atoms: 1, grow: 1, body: 1, land: 1, gone: 1 }, frame: [-515, -322, 685, 640], tall: [-565, -330, 425, 735], at: "r", room: [0, 0, 0.625, 1] },
    { say: "Out in the air, the skin of this sticky lava cools within hours. Its atoms have no time to line up, so the same melt sets as black glass.", set: { atoms: 1, grow: 1, body: 1, land: 1, gone: 1, u: 0 }, frame: [-492, -372, 662, 560], tall: [-565, -350, 425, 755], at: "r", room: [0, 0, 0.625, 1] },
  ],
  play: { say: "Drag the melt up toward the air. Less of it gets that far, and it sets sooner. Find the place where its crystals disappear.", at: "r", room: [0, 0, 0.625, 1], set: { atoms: 1, grow: 1, body: 1, land: 1, gone: 1, hot: 0, chill: 0, u: 0.78 }, frame: [-515, -350, 685, 660], tall: [-565, -350, 425, 755] },
  handles: [{ key: "u", min: 0, max: 1, label: "How deep the melt stops, from the air down to 8 kilometers", from: 9, at: (s) => [X, bodyY(s.u) - 14 * crust(s.u)], value: (s) => (km(s.u) < 0.004 ? "Out in the air. The skin of the lava sets within hours, as black glass" : `${`${deep(s.u)}, ${depth(s.u)}`.replaceAll("km", "kilometers").replaceAll(" m ", " meters ")}. It sets in about ${wait(s.u)}, ${s.u > 0.8 ? "with crystals as wide as a fingernail" : s.u > 0.45 ? "with crystals like grains of rice" : s.u > 0.2 ? "with crystals as fine as sand" : "with a few specks of crystal in glass"}`) }],
  thumb: 1, strip: [1, 4, 5, 8],
  draw(g, s, env) {
    const { look, t } = env, L = lensAt(s, env), [x0, y0, x1, y1] = env.view, inside = s.atoms >= 1 && Math.hypot(Math.max(-x0, x1), Math.max(-y0, y1)) < R;
    if (s.gone < 1 && !inside) scene(g, look, s, t, env);
    if (s.land > 0) land(g, look, s, t, env, L);
    if (s.atoms > 0) lens(g, look, s, t, env, L);
  },
  notes: {
    answer: "Igneous rock is melted rock that has cooled and set. Granite and obsidian can come from the same melt. Deep underground it cools so slowly that its atoms line up into large crystals, which makes granite. In the open air it cools fast, and this melt is so sticky that its atoms are stuck in a jumble. That makes glass.",
    meet: [
      ["Kitchen counters", "In polished granite the glassy gray bits are quartz, the pink and white ones are feldspar, and the black flecks are usually mica."],
      ["Stone Age knives", "Glass has no rows to break along, so obsidian chips into smooth curves with edges finer than a steel blade's."],
      ["Pumice", "The same glass, blown full of gas bubbles. It is so light that it floats."],
      ["The Giant's Causeway", "Basalt lava is far runnier than melted granite, so its atoms line up even in the open air, into crystals too small to see. This lava shrank as it cooled and cracked into columns."],
    ],
    number: ["100×", "Rock ten times as thick takes about a hundred times as long to cool, because the time grows with the square of the thickness."],
    wrong: ["Granite and obsidian look different because they are made of different things.", "They can have nearly the same recipe. What differs is how fast the melt cooled, and whether its atoms could line up before it set."],
    about: { name: "Igneous rock", wiki: "https://en.wikipedia.org/wiki/Igneous_rock" }, see: ["chemistry/crystallization", "chemistry/melting", "chemistry/crystal-lattice", "geology/volcano"],
  },
};

// ---- The lake of melted rock, with the two stones standing in it
const shoreline = (x) => 8 * noise2(x / 110, 3, 21) + 3 * noise2(x / 31, 5, 22);
const RAFTS = (() => { const L = []; for (let i = 0; i < 420 && L.length < 70; i++) { const y = 12 + 620 * hash(i, 61) ** 1.6, x = spread(i, 62) * (640 + y), r = 78 * (0.16 + y / 300) * (0.55 + 0.75 * hash(i, 63)); if ((x / 330) ** 2 + ((y - 100) / 128) ** 2 < 1 || L.some((q) => Math.hypot((q.x - x) / (q.r + r), (q.y - y) / ((q.r + r) * 0.36)) < 1.08)) continue; L.push({ x, y, r, i }); } return L.sort((a, b) => a.y - b.y); })();
function scene(g, look, s, t, env) {
  const { shore, stones } = placed(env.tall), [x0, y0, x1, y1] = env.view, a = Math.max(-1500, x0 - 40), b = Math.min(1500, x1 + 40), edge = range(61, (i) => { const x = lerp(a, b, i / 60); return [x, shore + shoreline(x)]; }), low = Math.max(y1 + 20, shore + 40), lake = [...edge, [b, low], [a, low]], near = mix(shade(look.lava, 0.5), look.ochre, 0.4), bright = mix(look.lava, look.cream, 0.6);
  g.rect(a, shore - 190, b - a, 200, { fill: g.linear([0, shore - 190], [0, shore + 6], [[0, alpha(look.lava, 0)], [0.6, alpha(look.lava, 0.12)], [1, alpha(look.lava, 0.5)]]) });
  // the far bank: black rock, lit from the upper left and glowing at its foot
  for (let i = 0; i < 74; i++) { const x = -1480 + i * 40 + 11 * spread(i, 71), w = 34 + 20 * hash(i, 72), h = 9 + 27 * hash(i, 73) ** 2, y = shore + shoreline(x) + 4; if (x + w < x0 || x - w > x1) continue; const P = [[x - w * 0.62, y], [x - w * 0.5, y - h * 0.6], [x - w * 0.12, y - h], [x + w * 0.3, y - h * 0.9], [x + w * 0.58, y - h * 0.4], [x + w * 0.64, y]], m = [x + w * 0.06, y - h * 0.42]; g.poly(P, { fill: g.linear([x, y - h], [x, y], [[0, shade(look.basalt, 0.04)], [0.55, shade(look.basalt, -0.2)], [1, mix(look.basalt, look.lava, 0.6)]]), stroke: look.edge, width: 1.3 }).poly([P[1], P[2], P[3], m], { fill: shade(look.basalt, 0.26) }); }
  g.poly(lake, { fill: g.linear([0, shore], [0, shore + 470], [[0, mix(look.lava, look.rust, 0.42)], [0.1, look.lava], [0.42, near], [0.72, mix(look.lava, near, 0.5)], [1, look.lava]]) });
  g.with({ clip: lake }, () => {
    const streak = (i) => { const y = shore + 5 + 640 * ((i + 0.5) / 34) ** 1.7, k = 0.16 + (y - shore) / 260, x = spread(i, 74) * 620 + 60 * k * Math.sin(t * 0.09 + i * 2.4), w = (95 + 130 * hash(i, 75)) * k, h = (2 + 4.4 * hash(i, 76)) * k, mid = (u) => y + 8 * k * Math.sin(u * 2.8 + t * 0.21 + i * 1.7); return [...range(17, (n) => { const u = n / 8 - 1; return [x + u * w, mid(u) - h * (1 - u * u)]; }), ...range(17, (n) => { const u = 1 - n / 8; return [x + u * w, mid(u) + h * (1 - u * u)]; })]; };
    g.poly(range(34, (i) => i).filter((i) => i % 3).map(streak), { fill: shade(near, 0.6), alpha: 0.55 }).poly(range(34, (i) => i).filter((i) => i % 3 === 0).map(streak), { fill: mix(look.lava, look.rust, 0.7), alpha: 0.42 });
    // rafts of crust, where the melt has begun to set. Bright cracks show the heat below.
    const seen = RAFTS.map((q) => ({ ...q, c: [q.x + 16 * (0.2 + q.y / 300) * Math.sin(t * 0.07 + q.i), shore + q.y] })).filter((q) => q.c[0] + q.r * 1.3 > x0 && q.c[0] - q.r * 1.3 < x1 && q.c[1] - q.r * 0.6 < y1 && stones.every(([, x, y, r]) => Math.abs(q.c[0] - x) > r * 1.28 + q.r * 1.2 || Math.abs(q.c[1] - y + r * 0.1) > r * 0.46 + q.r * 0.45)), plate = (q, k, up = 0) => range(9, (j) => { const e = ((j + 0.34 * spread(q.i * 11 + j, 77)) / 9) * TAU, r = q.r * k * (0.8 + 0.3 * hash(q.i * 11 + j, 78)); return [q.c[0] + r * Math.cos(e), q.c[1] - q.r * up + r * 0.36 * Math.sin(e)]; }), crack = (q) => { const e = hash(q.i, 79) * TAU; return range(6, (j) => { const u = j / 2.5 - 1; return [q.c[0] + q.r * 0.86 * u * Math.cos(e) + q.r * 0.1 * spread(q.i * 7 + j, 80), q.c[1] - q.r * 0.03 + q.r * 0.31 * u * Math.sin(e) + q.r * 0.05 * spread(q.i * 7 + j, 81)]; }); };
    const out = smooth(clamp(s.hot * 1.5 - 0.35)); for (const [, x, y, r] of stones) for (let i = 0; i < 4; i++) { const p = (((i / 4 + 0.1 + t * 0.03) % 1) + 1) % 1, k = lerp(lerp(0.9, 0.3, out), 1.55, p); g.ellipse([x, y + r * 0.1], r * k, r * k * 0.27, { stroke: bright, thick: r * 0.022, alpha: 0.95 * smooth(clamp(p * 5)) * (1 - p) * (1 - 0.35 * out) }); } // slow rings on the melt, spreading from each stone and from the place where it went under
    for (const q of seen) g.poly(plate(q, 1.05), { stroke: bright, thick: q.r * 0.09, alpha: 0.75 }).poly(plate(q, 1), { fill: shade(look.basalt, -0.3), stroke: look.edge, width: 1.2 }).poly(plate(q, 0.97, 0.05), { fill: mix(look.basalt, look.rust, 0.24) }).poly(plate(q, 0.66, 0.065), { fill: mix(look.basalt, look.rust, 0.12), alpha: 0.8 }).line(crack(q), { stroke: look.lava, thick: q.r * 0.055, cap: "round" }).line(crack(q), { stroke: bright, thick: q.r * 0.018, cap: "round" });
  });
  g.line(edge, { stroke: look.edge, width: 1.4 }).line(edge.map(([x, y]) => [x, y + 2.6]), { stroke: bright, thick: 2.4, alpha: 0.85 });
  const sink = phase(s.hot, 0.2, 0.94), heat = phase(s.hot, 0, 0.5), turns = [-28 + 40 * s.spin, 38 - 46 * s.spin];
  stones.forEach(([kind, x, y, r, seed], n) => {
    const w = r * 1.25, line = range(33, (i) => { const e = Math.PI * (1 - i / 32); return [x + w * Math.cos(e), y + r * 0.24 * Math.sin(e)]; }), glow = mix(look.lava, near, clamp((y - shore) / 150 - 0.3));
    if (sink >= 1) return; const top = y - r * 1.6;
    g.with({ clip: [[x - w, top], ...line, [x + w, top]] }, () => { stone(g, look, { at: [x, y - r * 0.3 + sink * r * 1.4], r, kind, seed, turn: [["z", turns[n]]], heat: heat * 0.94, rest: false, coarse: 0.82 }); g.rect(x - w, y - r * 0.5, w * 2, r * 0.8, { fill: g.linear([0, y - r * 0.5], [0, y + r * 0.22], [[0, alpha(glow, 0)], [0.6, alpha(glow, 0.3)], [1, alpha(glow, 0.88)]]) }); }); // the melt lights the foot of the stone, and heats it
  });
}

// ---- What the lens shows: atoms up close, crystals from further off, glass when it cooled too fast
function lens(g, look, s, t, env, L) {
  const body = phase(s.body, 0.52, 1), chill = phase(s.chill, 0.5, 1), k = widest(s.u), glassy = 1 - phase(s.u, 0.05, 0.24), hotBg = (1 - 0.8 * s.grow) * (1 - chill), circle = ring([0, 0], R, 90), over = phase(s.land, 0.7, 1);
  if (s.land > 0) { // two lines from the spot in the melt to the lens
    const e = crust(s.u), c = [X, bodyY(s.u) - 14 * e], q0 = 13, q1 = (R + 14) * L.k, d = [L.at[0] - c[0], L.at[1] - c[1]], l = Math.hypot(...d), b = Math.atan2(d[1], d[0]), w = Math.acos(clamp((q0 - q1) / l, -1, 1)); g.shadow([L.at[0] + 14, L.at[1] + 24], q1 * 1.1, q1 * 1.08, 0.5 * over);
    for (const q of [-1, 1]) { const n = [Math.cos(b + q * w), Math.sin(b + q * w)], p = [c[0] + n[0] * q0, c[1] + n[1] * q0], f = [L.at[0] + n[0] * q1, L.at[1] + n[1] * q1], z = [p, [lerp(p[0], f[0], over), lerp(p[1], f[1], over)]]; g.line(z, { stroke: look.edge, width: 3.6, alpha: 0.4 * over }).line(z, { stroke: look.cream, width: 1.9, alpha: over }); }
    g.circle(c, q0, { stroke: look.edge, width: 4, alpha: over }).circle(c, q0, { stroke: look.cream, width: 2, alpha: over });
  }
  g.with({ at: L.at, scale: L.k }, () => {
    if (s.gone < 1) g.shadow([10, 20], R * 1.12, R * 1.1, 0.4 * (1 - s.gone));
    g.poly(circle, { fill: mix(shade(look.basalt, -0.32 * Math.max(chill, body)), look.rust, 0.62 * hotBg) });
    if (body > 0) g.with({ clip: circle, alpha: body }, () => {
      if (glassy > 0) glass(g, look, 1); const left = (1 - glassy) ** 0.8, C = PATCH.filter((q) => Math.hypot(...q.c) - q.far < R / k); // near the air each crystal is a smaller speck, with glass between
      if (left > 0.04) g.with({ scale: k }, () => drawCrystals(g, look, left < 1 ? C.map((q) => ({ ...q, far: q.far * left, cell: q.cell.map((p) => [lerp(q.c[0], p[0], left), lerp(q.c[1], p[1], left)]) })) : C, { cool: 1 }));
    });
    const show = (1 - 0.66 * body) * (1 - phase(s.land, 0.8, 1)); if (show > 0.01) g.with({ alpha: show, clip: circle }, () => swarm(g, look, s, t, env.view.map((v, i) => (v - L.at[i % 2]) / L.k), g.px / L.k, chill, body));
    g.circle([0, 0], R + 7, { stroke: look.edge, thick: 17 }).circle([0, 0], R + 7, { stroke: look.ochre, thick: 14 }).arc([0, 0], R + 9.5, Math.PI * 0.95, Math.PI * 1.65, { stroke: shade(look.ochre, 0.6), thick: 3.2, cap: "round" }).arc([0, 0], R + 9, -0.05, Math.PI * 0.66, { stroke: shade(look.ochre, -0.4), thick: 6, alpha: 0.7 }); g.line(range(94, (i) => { const b = (i / 94) * TAU, l = i % 10 ? 4 : 8; return [[(R + 1) * Math.cos(b), (R + 1) * Math.sin(b)], [(R + 1 + l) * Math.cos(b), (R + 1 + l) * Math.sin(b)]]; }), { stroke: look.edge, width: 1, alpha: 0.75 });
  });
}
const tones = new Map(), tone = (c, k) => { const id = c + k; if (!tones.has(id)) tones.set(id, shade(c, k)); return tones.get(id); };
function swarm(g, look, s, t, [x0, y0, x1, y1], px, chill, body) {
  const col = { quartz: look.quartz, pink: mix(look.cream, look.rust, 0.42), white: look.cream, mica: mix(look.basalt, look.slate, 0.55), glass: mix(look.slate, look.cream, 0.4) }, hot = [look.lava, mix(look.lava, look.ochre, 0.5), mix(look.lava, look.rust, 0.35)], cold = [mix(look.slate, look.basalt, 0.35), mix(look.slate, look.basalt, 0.55), mix(look.slate, look.sea, 0.4)], r = GAP * lerp(0.46, 0.2, body), free = hot.map((c, i) => mix(c, cold[i], chill));
  const layers = range(4, () => new Map()); // neighbors go in different layers, and each layer is painted one color at a time, which is many times faster than one ball after another
  atoms().forEach((a, i) => {
    const o = smooth(clamp((s.grow * (a.far + 10) - a.d) / 8)), w = GAP * 0.62 * (1 - o) * (1 - chill) + GAP * 0.035 * (1 - chill), b = 0.9 + 0.8 * hash(i, 7), x = lerp(a.m[0], a.p[0], o) + w * (Math.sin(t * b * 1.1 + i * 2.4) + 0.5 * Math.sin(t * b * 1.9 + i)) * 0.4, y = lerp(a.m[1], a.p[1], o) + w * (Math.cos(t * b + i * 1.7) + 0.5 * Math.sin(t * b * 2.3 + i * 3.1)) * 0.4;
    if (x < x0 - 5 || x > x1 + 5 || y < y0 - 5 || y > y1 + 5) return; const q = Math.round(o * 12) / 12, loose = free[i % 3], c = q >= 1 ? col[a.kind] : q > 0 ? mix(loose, col[a.kind], q) : loose, M = layers[i % 4]; M.get(c)?.push(x, y) ?? M.set(c, [x, y]);
  });
  const x = g.ctx, balls = (P, dx, dy, r, fill) => { x.beginPath(); for (let i = 0; i < P.length; i += 2) { x.moveTo(P[i] + dx + r, P[i + 1] + dy); x.arc(P[i] + dx, P[i + 1] + dy, r, 0, TAU); } x.fillStyle = fill; x.fill(); };
  for (const M of layers) { for (const P of M.values()) balls(P, 0, 0, r + 0.6 * px, look.edge); for (const [c, P] of M) { balls(P, 0, 0, r - 0.4 * px, tone(c, -0.34)); balls(P, -r * 0.1, -r * 0.12, r * 0.8 - 0.4 * px, c); if (r / px > 3.5) balls(P, -r * 0.32, -r * 0.36, r * 0.27, tone(c, 0.62)); } }
}
/** Volcanic glass, broken: curved ripples spreading from the place it was struck, like a chip in a bottle. */
function glass(g, look, a) {
  const c = [-118, -96], dark = shade(look.basalt, -0.42); g.with({ alpha: a }, () => { g.circle([0, 0], R + 2, { fill: g.linear([-110, -130], [110, 130], [[0, shade(look.basalt, 0.16)], [0.42, dark], [1, shade(look.basalt, -0.62)]]) });
    for (let i = 0; i < 11; i++) { const r = 44 + i * 25 + 5 * spread(i, 2), at = (b, d) => [c[0] + (r + d) * Math.cos(b) * 1.1, c[1] + (r + d) * Math.sin(b)], b0 = -0.35 + 0.1 * hash(i, 3), b1 = 1.95 - 0.1 * hash(i, 4), n = 40, L = range(n, (k) => lerp(b0, b1, k / (n - 1))); g.poly([...L.map((b) => at(b, 0)), ...L.reverse().map((b) => at(b, -9 * Math.sin(((b - b0) / (b1 - b0)) * Math.PI)))], { fill: i % 3 ? look.slate : look.ice, alpha: i % 3 ? 0.34 : 0.3 }); }
    g.poly([[-96, -84], [-40, -112], [-22, -98], [-78, -58]], { fill: look.ice, alpha: 0.72 }).poly([[-104, -62], [-94, -70], [-82, -36], [-90, -30]], { fill: look.ice, alpha: 0.4 }); });
}

// ---- The ground, cold at the top and hot at the bottom, and the melt that stopped somewhere on its way up
/** Outline of the melt: a thick pool deep down, a thin sheet higher up, and in the air a low dome of lava. */
const outline = (u) => { const e = crust(u), h = Math.max(7, (thick(u) / 2000) * KM), w = 46 + h * 1.12; return range(64, (i) => { const a = (i / 64) * TAU, c = Math.cos(a), q = Math.sin(a), lump = 1 + 0.05 * Math.sin(3 * a + 1) + 0.035 * Math.sin(5 * a + 0.4), tail = q > 0 ? 1 - 0.5 * q ** 1.4 : 1; return [X + Math.sign(c) * Math.abs(c) ** 0.86 * lerp(w * lump * tail, 104, e), bodyY(u) + q * lerp(h * lump * (q > 0 ? 1 + 0.32 * q ** 3 : 1), q < 0 ? 40 : 5, e)]; }); };
function land(g, look, s, t, env, L) {
  const base = env.tall ? 212 : 560;
  g.with({ at: [0, (1 - smooth(s.land)) * 900] }, () => {
    const u = s.u, y = bodyY(u), e = crust(u), shape = outline(u), foot = Math.max(...shape.map((p) => p[1])), up = range(9, (i) => { const k = i / 8; return [X + 22 * (1 - k) ** 1.5 + 5 * Math.sin(k * 5), lerp(base + 6, foot - 6, k)]; }), x1 = 60;
    block(g, look, { x0: -900, x1, base, y: TOP, depth: 120, mark: 12, turf: look.moss, layers: [{ kind: "soil", h: 13 }, { kind: "redbed", h: 34 }, { kind: "sandstone", h: 22 }, { kind: "shale", h: 34 }, { kind: "schist", h: 700 }] });
    const warm = g.linear([0, TOP + 100], [0, TOP + 560], [[0, alpha(look.lava, 0)], [0.45, alpha(mix(look.rust, look.lava, 0.35), 0.38)], [1, alpha(mix(look.rust, look.lava, 0.6), 0.8)]]); g.rect(-900, TOP + 100, 900 + x1, base - TOP - 100, { fill: warm }).poly([[x1, TOP + 100], [x1 + 50.4, TOP + 57], [x1 + 50.4, base - 43], [x1, base]], { fill: warm, alpha: 0.75 }).line([[-900, base], [x1, base], [x1, TOP]], { stroke: look.edge, width: 1.7 });
    if (e > 0) smoke(g, look, [X + 8, y - 34 * e], { size: 105 * e, t, lean: 0.6, alpha: 0.9 * e });
    vein(g, look, through(up, 6), 11, { t, heat: 0.9, from: shape });
    melt(g, look, shape, { t, heat: lerp(1, 0.16, e), bake: lerp(11, 4, e) });
    if (e > 0) g.with({ clip: shape, alpha: e }, () => g.line(range(6, (i) => range(13, (k) => { const v = k / 6 - 1; return [X + v * (100 - i * 15), y - 36 * Math.sqrt(Math.max(0, 1 - v * v)) * (1 - i * 0.16) + 3]; })), { stroke: look.lava, width: 1.8, alpha: 0.8 }));
    if (env.thumb) return; const words = km(u) < 0.004 ? `in the air\nskin sets in\nabout ${wait(u)}` : `${deep(u)}\n${depth(u)}\nsets in about\n${wait(u)}`, a = phase(s.land, 0.75, 1);
    env.tall ? g.label(words, [-484, 283], { size: 15, anchor: "middle", color: look.ink, halo: look.ground, alpha: a }) : g.label(words, [X - 24, Math.max(foot + 24, TOP + 138)], { size: 17, anchor: "end", color: look.cream, halo: shade(look.basalt, 0.05), alpha: a });
  });
}
