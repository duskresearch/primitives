// One valley cut out of a mountain: x across it, y back up it, z up, about 3 meters to a unit.
// Valleys cut by streams rise like |x| to the power 1 (a V), valleys cut by ice like |x| to the power 2 or a little more (a U). `carve` moves that power.
// Ice speed across and down the glacier follows 1 - r^4, the measured law for ice that is stuck at its edge (Glen's flow law).
import { clamp, hash, lerp, noise2, part, range, smooth, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { at3, glacier, groundTint, pine, relief, river, rockColor, stone, strata, terrain, under, land } from "./parts.mjs";

const D = 560, L = 330, S = 0.62, X1 = 236, HEAD = 480, REST = -260, ROW = 262, YEARS2 = 67; // 67 units: 200 meters in two years, in the middle
const LAYERS = [{ kind: "redbed", h: 124 }, { kind: "sandstone", h: 20 }, { kind: "schist", h: 86 }, { kind: "granite", h: 260 }], TOP = -232, baseOf = (env) => (env.tall ? 214 : 100); // on a phone the block goes deeper, to fill the page
const bend = (y) => -130 * smooth(clamp((y - 190) / 360)), rise = (y) => 0.13 * y + 170 * smooth(clamp((y - 400) / 160));
/** The shape across the valley: half width of the trough, how much deeper it is, and the power of its curve. */
const trough = (s) => { const w = s.lev / S; return { xe: w * (1 + 0.09 * s.carve), dz: 0.34 * s.lev * s.carve, b: 1 + 1.35 * s.carve, lev: s.lev }; };
const vee = (u) => S * Math.min(u, X1) + 0.2 * Math.max(0, u - X1);
const across = (q, u) => (u < q.xe ? Math.min(vee(u), -q.dz + (q.lev + q.dz) * (u / q.xe) ** q.b) : lerp(Math.min(q.lev, vee(u)), vee(u), clamp((u - q.xe) / 9)));
const rough = (x, y, u) => { const k = smooth(clamp((u - 190) / 110)); const flat = 1 - 2.4 * Math.exp(-((x + 312) ** 2 + (y - 385) ** 2) / 3600); /* one spot on the left ridge folded over and showed as a black scratch */ return k * ((16 * noise2(x / 46, y / 46, 5) + 9 * noise2(x / 19, y / 19, 8)) * flat + (0.16 + 0.1 * noise2(x / 120, 2, 9)) * y); };
const ground = (q, x, y) => { const u = Math.abs(x - bend(y)); return rise(y) + across(q, u) + rough(x, y, u) + smooth(clamp((y - 430) / 130)) * (46 * noise2(x / 62, y / 80, 12) + 20); };
/** Thickness of the ice, 0 to 1: steep at the snout, level farther back, thinning out again where it begins under the peaks. */
const full = (sn, y) => (y <= sn ? 0 : Math.min(1, Math.sqrt((y - sn) / 250)) * Math.sin(1.571 * clamp((HEAD - y) / 230 + 0.002)) ** 0.9);
const taper = (sn, y) => { const u = (HEAD - y) / (HEAD - sn); return u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : 1; };
const snout = (sn, y) => clamp((y - sn) / 150 + 0.02) ** 0.7; // ice that ends on land ends in a tongue
const wide = (q, sn, y) => q.xe * full(sn, y) ** (1 / q.b) * taper(sn, y) * snout(sn, y);
const iceTop = (q, sn, x, y) => { const w = Math.max(1, wide(q, sn, y)), r = clamp(Math.abs(x - bend(y)) / w), mid = rise(y) - q.dz + (q.lev + q.dz) * full(sn, y); return lerp(mid + 5 * full(sn, y), Math.min(mid, rise(y) + across(q, w)), r ** 5); };

const BACK = 292, WARM = 0.66; // where the ice ends after it has melted back, and how much snow stays on the peaks then
const made = new Map();
const lands = (q, s) => { const k = s.carve.toFixed(3) + "|" + s.lev.toFixed(1); if (!made.has(k)) { if (made.size > 5) made.clear(); const height = (x, y) => ground(q, x, y); made.set(k, [relief({ x0: -L, x1: 0, depth: D, nx: 27, ny: 21, height }), relief({ x0: 0, x1: L, depth: D, nx: 27, ny: 21, height })]); } return made.get(k); };
const TREES = range(150, (i) => { const y = 8 + 400 * hash(i, 1) ** 1.2, side = i % 3 ? -1 : 1; return { y, x: side * (30 + 270 * hash(i, 2)), h: 9 + 6 * hash(i, 3), k: hash(i, 4) }; }).sort((a, b) => b.y - a.y);

export default {
  ask: "Ice is much softer than rock. So how does it carve a valley out of a mountain?",
  live: true, still: 2.2,
  opening: { carve: 0, lev: 128, sn: 500, cold: 0, stream: 1, poles: 0, years: 0, split: 0, pluck: 0, grind: 0, ghost: 0, teeth: 0 },
  frame: [-340, -590, 910, 720], tall: [-300, -560, 720, 700],
  title: { set: { carve: 1, sn: REST, cold: 1, stream: 0, teeth: 1 }, frame: [-335, -470, 800, 590], tall: [-250, -520, 560, 660], at: "tl", room: [0.29, 0.05, 1.19, 1.04], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "A mountain stream cuts straight down, like a saw. The slopes on both sides slide in after it, so the valley is shaped like a V.", set: {}, frame: [-335, -330, 760, 440], tall: [-216, -480, 432, 690], at: "l", room: [0.355, 0.08, 1.165, 1] },
    { say: "Then the climate turns cold. More snow falls each winter than the summer can melt. It piles up, packs into ice, and fills the valley.", set: { sn: REST, cold: 1, stream: 0 }, frame: [-335, -440, 820, 560], tall: [-222, -500, 444, 710], at: "l", room: [0.355, 0.06, 1.165, 1] },
    { say: "Plant a straight row of poles across the ice.", set: { sn: REST, cold: 1, stream: 0, poles: 1 }, frame: [-130, -330, 470, 220], tall: [-80, -765, 372, 800], tallRoom: [0, 0, 1, 1], at: "bl", on: "ice" },
    { say: "Two years later the middle has moved 200 meters. Deep ice is so heavy that it creeps downhill, but its edges drag against the valley walls.", set: { sn: REST, cold: 1, stream: 0, poles: 1, years: 1 }, frame: [-130, -330, 470, 220], tall: [-80, -765, 372, 800], tallRoom: [0, 0, 1, 1], at: "bl", on: "ice" },
    { say: "Cut the glacier open and the pole in the middle is bent as well. The top slides ahead, and the bottom drags along the rock.", set: { sn: REST, cold: 1, stream: 0, poles: 1, years: 1, split: 1 }, frame: [-90, -350, 330, 330], tall: [-100, -430, 330, 530], at: "r" },
    { say: "Water at the bottom seeps into cracks in the rock and freezes there. When the ice moves on, it pulls a block of rock out with it.", set: { sn: REST, cold: 1, stream: 0, poles: 1, years: 1, split: 1, pluck: 0.5 }, frame: [49, -87, 25, 21], tall: [52.5, -87, 17, 25], at: "tl", on: "ice", room: [0.05, 0.05, 1, 1] },
    { say: "Now the ice has teeth. They grind the rock as fine as flour.", size: "l", set: { sn: REST, cold: 1, stream: 0, poles: 1, years: 1, split: 1, pluck: 1, grind: 1 }, frame: [47, -88, 34, 27], tall: [51, -88, 22, 31], at: "tl", on: "ice", room: [0, 0, 1, 1] },
    { say: "A stream only touches the floor of its valley. Ice fills the valley to the walls, so its stones scrape the sides too. Over tens of thousands of years the V widens into a U.", set: { carve: 1, sn: REST, cold: 1, stream: 0, teeth: 1, ghost: 1 }, frame: [-250, -200, 500, 296], tall: [-232, -520, 464, 740], at: "bl", room: [0.02, 0.08, 0.98, 0.79] },
    { say: "The climate warms and the ice melts back. A small stream could never have made a valley this wide. Stones carved it, dragged along by ice that filled it from wall to wall.", set: { carve: 1, sn: BACK, cold: WARM }, frame: [-335, -410, 780, 520], tall: [-232, -540, 464, 740], at: "l", room: [0.355, 0.06, 1.165, 1] },
  ],
  play: { say: "Drag the ice up or down to choose how deeply it fills the valley. Then melt it and see how high up the walls it carved.", set: { carve: 1, sn: REST, cold: 1, stream: 0, teeth: 1, lev: 84 }, frame: [-335, -410, 780, 520], tall: [-232, -540, 464, 740], at: "l", room: [0.355, 0.04, 1.165, 0.93] },
  handles: [{ key: "lev", min: 40, max: 142, label: "How deeply the ice fills the valley", value: (s) => { const q = trough(s), deep = Math.round(((q.lev + q.dz) * 3) / 10) * 10; return s.sn > 0 ? `The ice has melted back. It was ${deep} meters deep in the middle` : `The ice is ${deep} meters deep in the middle, and the valley it has carved is ${Math.round((q.xe * 6) / 100) / 10} kilometers wide`; }, from: 10, at: (s) => { const q = trough(s); return at3([0, 0, s.sn > 0 ? q.lev : iceTop(q, s.sn, 0, 0)]); } }],
  buttons: [{ name: "melt", label: "Melt the ice", from: 10, lasts: 4, says: "The ice melts back to the head of the valley. A small stream runs down the middle of a wide, round valley, and trees come up on its sides", set: { sn: BACK, cold: WARM, stream: 1, teeth: 0 } }],
  draw(g, s, env) {
    const { look } = env, BASE = baseOf(env), q = trough(s), { sn } = s, [RL, RR] = lands(q, s), away = 640 * smooth(s.split), cut = s.split > 0.002;
    const cold = Math.round(s.cold * 40) / 40, tint = groundTint(look, { snow: lerp(420, 176, cold), green: lerp(170, 60, cold), rock: mix(look.rust, look.slate, 0.42) }), o = { layers: LAYERS, y: TOP, base: BASE, span: [-L, L], mark: 11, tint, key: "c" + cold, shadow: 0 };
    const ice = HEAD - sn > 12, rib = (clip) => ribbon(g, look, q, sn, clip, env.t);
    const front = ice && sn < 0, W = front ? wide(q, sn, 0) : 0, cap = (a, b) => range(33, (i) => { const x = lerp(a, b, i / 32); return at3([x, 0, iceTop(q, sn, x, 0)]); }), bed = (a, b) => range(41, (i) => { const x = lerp(b, a, i / 40); return at3([x, 0, across(q, Math.abs(x))]); });
    const face = (a, b) => { if (front) iceFace(g, look, s, q, [...cap(a, b), ...bed(a, b)], W, a, b); };
    // the half that stays
    under(g, look, -L, cut ? 0 : L, BASE, D);
    if (cut) {
      terrain(g, look, RL, o); woods(g, look, q, s, -1); if (ice) rib(-1); poles(g, look, q, s, -1); section(g, look, env, s, q); face(-W, 0);
      if (away < 640) g.with({ at: [away, 0] }, () => { under(g, look, 0, L, BASE, D, 0.42 * clamp(away / 60)); terrain(g, look, RR, o); woods(g, look, q, s, 1); if (ice) rib(1); poles(g, look, q, s, 1); face(0, W); });
      closeUp(g, look, env, s, q); return;
    }
    land(g, look, RL, o); terrain(g, look, RR, { ...o, marks: 0, line: 0 }); const rim = [...RL.pts[0], ...RR.pts[0].slice(1)].map(at3), whole = [...rim, [L, BASE], [-L, BASE]];
    g.with({ clip: whole }, () => strata(g, look, { ...o, tint: undefined, x0: -L, x1: L })); g.poly(whole, { stroke: look.edge, width: 1.8 });
    if (s.stream > 0.01) { const n = 40, end = Math.min(404, Math.max(sn, 0) + 14), P = range(n + 1, (i) => { const y = lerp(end, -4, i / n); return [bend(y) + 7 * Math.sin(y / 34) * smooth(clamp(y / 60)), y]; }); river(g, look, P, { width: (u) => lerp(4, 10, u) * s.stream, map: ([x, y]) => at3([x, y, rise(y) + across(q, Math.abs(x - bend(y))) + 0.6]), t: env.t, bank: mix(look.moss, look.cream, 0.45) }); }
    woods(g, look, q, s, 0);
    if (ice) rib(0); poles(g, look, q, s, 0); face(-W, W);
    if (s.ghost > 0.01) { const k = smooth(s.ghost), V = [[-q.lev / S, -q.lev], [0, 0], [q.lev / S, -q.lev]]; g.line(V, { stroke: look.edge, width: 1.8, dash: [7, 6], alpha: 0.75 * k }); }
  },
  notes: {
    answer: "Ice alone could hardly scratch a mountain. But a glacier flows slowly downhill under its own weight, and stones freeze into its underside. It drags them along like teeth and grinds the rock away. Because the ice fills the whole valley, it scrapes the walls as well as the floor, so a narrow V becomes a wide U.",
    meet: [
      ["Yosemite Valley", "Glaciers deepened and widened this valley in California. The ice is gone, and waterfalls now drop off its steep sides."],
      ["Fjords", "A fjord is a valley that ice carved and the sea filled when the ice melted. Sognefjord in Norway is about 1,300 meters deep."],
      ["Central Park, New York", "The bare rock is lined with long, straight grooves. Stones in the bottom of an ice sheet scratched them more than 15,000 years ago."],
      ["Mont Blanc", "In 1820 three guides were buried by an avalanche high on the mountain. The glacier brought their remains out at its foot about 40 years later."],
    ],
    number: ["10%", "The share of the Earth's land that lies under ice today. At the height of the last ice age it was between a quarter and a third."],
    wrong: ["When a glacier shrinks, the ice slides back up the valley.", "The ice keeps moving down the valley. The glacier gets shorter because its end melts faster than new ice arrives."],
    about: { name: "Glacier", wiki: "https://en.wikipedia.org/wiki/Glacier" }, see: ["geology/meander", "geology/delta", "mechanics/static-friction", "cartography/hillshading"],
  },
};

/** The glacier on the ground. side: 0 all of it, -1 or 1 one half when it is cut open. */
function ribbon(g, look, q, sn, side, t) {
  const pts = range(40, (i) => { const y = lerp(HEAD, sn, i / 39); return [bend(y), y]; }), top = (x, y) => at3([x, y, iceTop(q, sn, x, y)]), y0 = Math.max(0, sn), z0 = iceTop(q, sn, 0, 0), ys = range(37, (i) => lerp(y0, 540, i / 36));
  // the far wall can hide the right edge of thin ice in a deep valley, so the ice is cut where the ground comes in front of it
  const seenTo = (y) => { const c = bend(y), w = wide(q, sn, y) + 4; for (let k = 12; k > -12; k--) { const x = c + (w * k) / 12, z = iceTop(q, sn, x, y); let clear = true; for (let d = 12; d < y && clear; d += 16) if (rise(y - d) + across(q, Math.abs(x + 0.42 * d - bend(y - d))) > z + 0.36 * d + 12) clear = false; if (clear) return k === 12 ? c + w + 60 : x; } return c - w; };
  const limit = side < 0 ? ys.map((y) => top(0, y)) : sn > -240 || q.lev < 120 ? [...ys.filter((y) => y < 340).map((y) => top(seenTo(y), y)), [L + 400, top(0, Math.max(340, y0))[1]], [L + 400, -900]] : [[L + 20, sn < 0 ? -z0 + 30 : 200], [L + 300, -900]];
  const left = side > 0 ? ys.map((y) => top(0, y)).reverse() : [[-L - 260, -900], [-L - 260, sn < 0 ? -z0 : 200]];
  const near = sn < 0 ? range(25, (i) => { const w = wide(q, sn, 0), x = lerp(side > 0 ? 0 : -w, side < 0 ? 0 : w, i / 24); return top(x, 0); }) : [];
  g.with({ clip: [...left, ...near, ...limit] }, () => glacier(g, look, pts, { width: (u) => 2 * wide(q, sn, lerp(HEAD, sn, u)) / Math.max(0.05, taper(sn, lerp(HEAD, sn, u))), map: ([x, y]) => top(x, y), t: t * 0.25 }));
}
/** The cut end of the ice, with the stones it holds all along the rock. */
function iceFace(g, look, s, q, shape, W, a, b) {
  const deep = mix(look.ice, look.sea, 0.5), thick = q.lev + q.dz;
  g.poly(shape, { fill: g.linear([0, -q.lev], [0, q.dz], [[0, look.ice], [0.35, mix(look.ice, look.sea, 0.13)], [1, deep]]) });
  g.with({ clip: shape }, () => {
    // old snow layers, sagging toward the middle where the ice is deepest
    for (let i = 1; i < 9; i++) { const k = i / 9; g.line(range(41, (j) => { const x = lerp(-W, W, j / 40), r = Math.abs(x) / W; return [x, -q.lev + thick * (k * 0.98) * (1 - r ** 2.2) + 1.6 * noise2(x / 24, i, 4)]; }), { stroke: mix(look.sea, look.ice, 0.35), width: i % 3 ? 0.8 : 1.3, alpha: 0.45 }); }
    g.poly(range(26, (i) => { const x = lerp(-W, W, hash(i, 3)), y = -q.lev + thick * hash(i, 4) * (1 - (x / W) ** 2); return range(6, (e) => [x + 2.2 * Math.cos((e / 6) * TAU), y + 0.9 * Math.sin((e / 6) * TAU)]); }), { fill: look.ice, alpha: 0.6 });
  });
  const rock = mix(look.slate, look.rust, 0.42), n = 62;
  if (s.teeth > 0.01) for (let i = 0; i < n; i++) { // spaced along the bed, from the left edge to the right
    const k = smooth(part(s.teeth, 0.5 * hash(i, 9), 0.5 + 0.5 * hash(i, 9))), v = (2 * (i + 0.5)) / n - 1, x = W * 0.985 * Math.sign(v) * Math.abs(v) ** 0.8; if (k < 0.02 || x < a || x > b) continue;
    const y = -across(q, Math.abs(x)), e = 2, sl = (across(q, Math.abs(x) + e) - across(q, Math.max(0, Math.abs(x) - e))) / (2 * e), m = Math.hypot(1, sl), r = (2.6 + 3.4 * hash(i, 5) ** 2), c = [x - (Math.sign(x) * sl * r * 0.7) / m, y - (r * 0.7) / m];
    g.poly(range(6, (j) => { const t = ((j + 0.3 * spread(i * 7 + j, 2)) / 6) * TAU; return [c[0] + r * k * Math.cos(t), c[1] + r * k * 0.86 * Math.sin(t)]; }), { fill: shade(rock, 0.25 * spread(i, 6)), stroke: look.edge, width: 1 });
  }
  g.poly(shape, { stroke: look.edge, width: 1.5 });
}
/** The straight row of poles, carried downhill by the ice it stands in. */
function poles(g, look, q, s, side) {
  if (s.poles <= 0.01) return; const n = 13, w0 = wide(q, s.sn, ROW) * 0.84, c = bend(ROW), spot = (r, y) => at3([c + r * w0, y, iceTop(q, s.sn, c + r * w0, y)]), rs = range(n, (i) => (2 * i) / (n - 1) - 1), ok = (r) => !side || (side < 0 ? c + r * w0 <= 1 : c + r * w0 > 1), moved = (r) => ROW - YEARS2 * s.years * (1 - r ** 4);
  const all = range(41, (i) => i / 20 - 1).filter(ok); if (all.length > 1) { if (s.years > 0.02) g.line(all.map((r) => spot(r, ROW)), { stroke: look.edge, width: 1.4, dash: [3, 5], alpha: 0.6 * clamp(s.years * 4) }); g.line(all.map((r) => spot(r, moved(r))), { stroke: shade(look.quartz, -0.2), width: 1.6, alpha: clamp(s.poles * 6 - 5) }); }
  rs.filter(ok).forEach((r) => {
    const i = rs.indexOf(r), k = smooth(part(s.poles, 0.05 * i, 0.05 * i + 0.4)); if (k < 0.01) return; const p = spot(r, moved(r)), h = 25, up = 210 * (1 - k), a = clamp(k * 5);
    g.with({ at: [p[0], p[1] - up], alpha: a }, () => { if (up < 30) g.ellipse([5, 1.5], 7, 1.6, { fill: look.sea, alpha: 0.35 * (1 - up / 30) }); g.line([[0, 3 * (1 - k)], [0, -h]], { stroke: look.edge, thick: 2.5, cap: "butt" }).line([[-0.1, 0], [-0.1, -h]], { stroke: look.quartz, thick: 1.5, cap: "butt" }); g.poly([[0.4, -h], [11, -h + 3.4], [0.4, -h + 7.4]], { fill: look.quartz, stroke: look.edge, width: 1 }); });
  });
}
/** Trees below the ice. They die back when it is cold. */
function woods(g, look, q, s, side) {
  const chill = clamp((s.cold - WARM) / (1 - WARM)); if (chill > 0.98) return; for (const p of TREES) { const x = p.x + bend(p.y); if (side && Math.sign(x) !== side) continue; const u = Math.abs(p.x), z = ground(q, x, p.y); if (z - rise(p.y) > 118 || z > 175 || (u < q.xe + 14 && u > q.xe * 0.72 && s.carve > 0.3 && x > 0)) continue; const h = p.h * (1 - smooth(clamp(chill * 1.6 - p.k * 0.6))); if (h > 1) pine(g, look, at3([x, p.y, z]), h * 1.25); }
}
/** The long cut down the middle of the glacier, seen on the side of the half that stays. */
function section(g, look, env, s, q) {
  const N = 50, ys = range(N + 1, (i) => (HEAD * i) / N), low = (y) => ground(q, 0, y), high = (y) => Math.max(low(y), iceTop(q, s.sn, 0, y)), inIce = ys.filter((y) => Math.abs(bend(y)) < wide(q, s.sn, y)), at = (y, k) => at3([0, y, lerp(low(y), high(y), k)]), shape = [...inIce.map((y) => at(y, 1)), ...[...inIce].reverse().map((y) => at(y, 0))];
  g.poly(shape, { fill: g.linear(at(220, 1), at(188, 0), [[0, mix(look.ice, look.sea, 0.1)], [1, mix(look.ice, look.sea, 0.52)]]) });
  const near = zoomed(g); // up close there is more light on both sides of the bed
  if (near > 0) g.poly(shape, { fill: look.ice, alpha: near * 0.92 }).poly([...range(41, (i) => at3([0, (i / 40) * D, ground(q, 0, (i / 40) * D)])), at3([0, D, -baseOf(env)]), at3([0, 0, -baseOf(env)])], { fill: shade(rockColor(look, "schist"), -0.2), alpha: near });
  g.with({ clip: shape }, () => { for (let i = 1; i < 8; i++) g.line(inIce.map((y) => at(y, i / 8 + 0.012 * noise2(y / 40, i, 3))), { stroke: mix(look.sea, look.ice, 0.3), width: i % 3 ? 0.8 : 1.3, alpha: 0.5 }); });
  g.poly(shape, { stroke: look.edge, width: 1.5 });
  // the drilled pole: every part of it has moved as far as the ice around it
  const from = ROW, line = (yr) => range(25, (i) => { const k = i / 24; return at(from - YEARS2 * yr * (0.12 + 0.88 * (1 - (1 - k) ** 4)), k); });
  if (s.years > 0) g.line(line(0), { stroke: look.edge, width: 1.4, dash: [3, 5], alpha: 0.6 }); g.line(line(s.years), { stroke: look.edge, thick: 3.2, cap: "butt" }).line(line(s.years), { stroke: look.quartz, thick: 2, cap: "butt" });
}
/** The bed of the glacier up close. Here x runs up the slope and y down into the rock. The ice moves toward minus x. */
const zoomed = (g) => smooth(clamp((0.5 - g.px) / 0.36));
const YB = 150, STEP = 15, TURN = Math.atan2(-0.36 - 0.13, 0.42);
function closeUp(g, look, env, s, q) {
  const near = zoomed(g); if (near <= 0) return; const p0 = at3([0, YB, ground(q, 0, YB)]), v = 1.1, t = env.t * v, wear = s.grind, amp = lerp(2.7, 0.9, wear), X = 56, C = Math.cos(TURN), Z = Math.sin(TURN);
  // the bed as the cut shows it, with humps on it: smooth on the side the ice climbs, broken off on the side it leaves
  const base = (x) => { const y = YB + (x * C) / 0.42, p = at3([0, y, ground(q, 0, y)]); return -(p[0] - p0[0]) * Z + (p[1] - p0[1]) * C; }, hump = (x) => { const u = ((((x - 1) % STEP) + STEP) % STEP) / STEP; return u < 0.06 ? smooth(u / 0.06) : (1 - (u - 0.06) / 0.94) ** 1.25; };
  const xs = range(449, (i) => lerp(-X, X, i / 448)), B = xs.map(base), top = (x) => { const k = clamp((x + X) / (2 * X)) * 448, i = Math.min(447, Math.floor(k)); return lerp(B[i], B[i + 1], k - i) - smooth(clamp((X - Math.abs(x)) / 14)) * (amp * hump(x) - 0.12 * noise2(x / 1.3, 1, 6) * (1 - 0.7 * wear)); };
  const rock = shade(rockColor(look, "schist"), -0.2), bx = 1.05, bw = 5.6, back = bx + bw, own = 1 - smooth(clamp(wear * 2)), soft = (x) => smooth(clamp((X - Math.abs(x)) / 16));
  const floorY = base(bx) + 0.04, surf = (x) => (own > 0.01 && x > bx - 0.2 && x < back + 0.35 ? lerp(top(x), x < back ? Math.max(top(x), floorY - 0.02 * (x - bx)) : lerp(floorY - 0.1, top(back + 0.35), clamp((x - back) / 0.35)), own) : top(x));
  const view = env.view, shown = (x, y, m) => { const a = p0[0] + x * C - y * Z, b = p0[1] + x * Z + y * C; return a > view[0] - m && a < view[2] + m && b > view[1] - m && b < view[3] + m; };
  g.with({ at: p0, rot: TURN, alpha: near }, () => {
    // bubbles of old air, drawn out by the flow and faster higher up
    for (let j = 0; j < 6; j++) { const sp = 7.5, vv = t * (0.8 + 0.09 * j), n = Math.floor(vv / sp); for (let i = -7; i < 8; i++) { const id = (i + n) * 7 + j * 131, x = (i + hash(id, 1)) * sp - (vv - n * sp), y = -4.6 - j * 2.3 - 1.5 * hash(id, 2), r = 0.13 + 0.2 * hash(id, 3), a = soft(x); if (a > 0.02 && shown(x, y, 2)) g.ellipse([x, y], r * 2.8, r, { fill: mix(look.ice, look.sea, 0.2), stroke: mix(look.ice, look.sea, 0.6), width: 0.9, alpha: a }); } }
    for (let j = 0; j < 4; j++) g.line(range(60, (i) => { const x = lerp(-X, X, i / 59); return [x, base(x) - 3.3 - j * 3.4 + 0.5 * noise2(x / 9, j, 4)]; }), { stroke: mix(look.sea, look.ice, 0.4), width: 1, alpha: 0.5 });
    const body = [...xs.map((x) => [x, surf(x)]), ...[...xs].reverse().map((x) => [x, base(x) + 0.6])]; g.poly(xs.map((x) => [x, surf(x) - 0.5 * soft(x)]).concat(xs.map((x) => [x, base(x)]).reverse()), { fill: mix(look.ice, look.sea, 0.32), alpha: 0.7 }); g.poly(body, { fill: rock });
    for (let j = 0; j < 8; j++) g.line(range(90, (i) => { const x = lerp(-X, X, i / 89); return [x, base(x) + 1.2 + j * 2.5 + 0.55 * noise2(x / 5, j, 2) + 0.5 * Math.sin(x / 4 + j)]; }), { stroke: shade(rock, j % 2 ? -0.35 : 0.22), width: 1.2, alpha: 0.6 });
    const chips = (sd, r) => range(190, (i) => { const x = lerp(-X, X, hash(i, sd)), y = base(x) + 0.5 + 21 * hash(i, sd + 1); return range(5, (e) => { const a = (e / 5) * TAU + i; return [x + r * 1.7 * Math.cos(a), y + r * Math.sin(a)]; }); }); g.poly(chips(21, 0.13), { fill: shade(rock, 0.45), alpha: 0.8 }).poly(chips(31, 0.12), { fill: shade(rock, -0.45), alpha: 0.8 });
    g.line(xs.map((x) => [x, surf(x)]), { stroke: look.edge, width: 2 });
    // the block: ice wedges it off the back of a hump, then takes it along
    const go = smooth(clamp(s.pluck * 1.6)), dx = -7.4 * go - 60 * smooth(clamp(s.pluck * 2 - 1)), edge = (x, y, w, d) => [[x - w, y], [x - w * 0.5 + 0.15, y + d * 0.45], [x + 0.5, y + d], [x + w * 0.5 + 0.35, y + d * 0.4], [x + w, y]];
    if (own > 0.01) g.with({ alpha: own }, () => {
      const E = edge(back - 0.05, floorY - 0.2, 0.3, 4.6); g.poly(E, { fill: look.ice }).line(E, { stroke: look.edge, width: 1.4 });
    });
    for (const k of [-3, -2, -1, 1, 2, 3]) { const x = back + k * STEP; if (!shown(x, top(x), 6)) continue; const E = edge(x, top(x), 0.13, 3.4), a = 0.9 * soft(x) * (1 - 0.8 * wear); g.poly(E, { fill: look.ice, alpha: a }).line(E, { stroke: look.edge, width: 1.1, alpha: a }); }
    if (dx > -56) { const Q = [[bx + 0.05, top(1.9) + 0.25], [2.1, top(2.1)], [4.2, top(4.2)], [back - 0.15, top(back - 0.15)], [back - 0.35, floorY - 0.05], [bx + 0.9, floorY], [bx + 0.1, floorY - 0.5]]; g.with({ at: [dx, base(bx + dx) - base(bx) - 0.12 - 0.75 * smooth(clamp(-dx / 5))], rot: -0.07 * go }, () => block(g, look, Q, look.quartz)); }
    // the stones that come after it, scraping
    if (wear > 0.01) {
      const sp = 7.4, n = Math.floor(t / sp), f = t - n * sp, come = 74 * (1 - smooth(wear)), flour = [], draws = []; for (let i = -7; i < 9; i++) { const id = i + n, x = i * sp - f + come + 1.6 * spread(id, 3), a = soft(x); if (a < 0.03 || !shown(x, top(x), 9)) continue; const r = 1.5 + 1.3 * hash(id, 4), y = top(x) - r * 0.6, key = ((id % 5) + 5) % 5 === 1;
        for (let k = 0; k < 34; k++) { const h = hash(id * 41 + k, 5), px = x + r * 0.4 + 6.4 * h ** 1.2, py = top(px) - 0.14 - 1.1 * hash(id * 41 + k, 6) * (0.25 + h), w = (0.09 + 0.09 * hash(id * 41 + k, 7)) * a; flour.push(range(5, (e) => [px + w * Math.cos((e / 5) * TAU), py + w * Math.sin((e / 5) * TAU)])); }
        draws.push(() => g.with({ alpha: a }, () => { g.line(range(9, (k) => { const u = x + r * 0.4 + k * 0.75; return [u, top(u) - 0.05]; }), { stroke: look.cream, width: 3, alpha: 0.85 }); g.ellipse([x + 0.1, top(x) + 0.05], r * 0.95, 0.24, { fill: look.edge, alpha: 0.7 });
          if (key) block(g, look, range(7, (k) => { const e = ((k + 0.32 * spread(id * 7 + k, 8)) / 7) * TAU; return [x + r * 1.15 * Math.cos(e), y + r * 0.85 * Math.sin(e)]; }), look.quartz);
          else g.with({ rot: -TURN, at: [x, y] }, () => stone(g, look, { r, kind: id % 3 ? "granite" : "basalt", seed: 3 + (((id % 5) + 5) % 5), turn: [["z", 70 * hash(id, 7)]], rest: false, coarse: 1.5 })); })); }
      if (flour.length) g.poly(flour, { fill: look.cream, stroke: shade(rock, -0.1), width: 0.6 }); draws.forEach((f) => f());
    }
    
  });
}
/** A chip of rock with a lit top and a dark side. */
function block(g, look, P, c) {
  const m = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), I = P.map((p) => [lerp(m[0], p[0], 0.52) - 0.1, lerp(m[1], p[1], 0.52) - 0.12]);
  g.poly(P, { fill: c }); P.forEach((p, i) => { const j = (i + 1) % P.length, n = [P[j][1] - p[1], p[0] - P[j][0]], l = Math.hypot(...n) || 1, k = (-0.1 * n[0] - 0.99 * n[1]) / l * (((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0])) > 0 ? 1 : -1); g.poly([p, P[j], I[j], I[i]], { fill: shade(c, k * 0.42), stroke: shade(c, k * 0.42), width: 0.5 }); });
  g.poly(I, { fill: shade(c, 0.24) }).poly(P, { stroke: look.edge, width: 1.9 });
}
