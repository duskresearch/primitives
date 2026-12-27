// A spray can cut open, 4 units to the millimeter, standing on y = 0. The valve is drawn a little large.
// The paint always lies level: its surface is found from the can's real outline at any angle. The gas follows one pressure rule.
import { P, add, clamp, cubic, dist, dot, hash, lerp, part, perp, rad, range, smooth, sub, through, unit, along, length } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cast, coil, cut, dropColor, finger, roundStops } from "./parts.mjs";

const HUB = [0, -350], both = (half) => [...half, ...[...half].reverse().map(([x, y]) => [-x, y])];
const OUT = [...cubic([0, -50], [60, -48], [96, -20], [104, -4], 14), [112, 0], [124, -2], [130, -12], [130, -596], ...cubic([130, -596], [130, -650], [84, -668], [70, -694], 16).slice(1)];
const IN = [...cubic([0, -57], [62, -55], [96, -28], [106, -11], 14), [120, -13], [123, -20], [123, -596], ...cubic([123, -596], [122, -644], [80, -662], [62, -688], 16).slice(1), [58, -662], [40, -660]];
const HULL = both(OUT), ROOM = both(IN), MOUTH = [104, -43];
const TUBE = [...cubic(MOUTH, [70, -98], [0, -200], [0, -330], 26), ...range(13, (i) => [0, -340 - i * 19])]; // from its mouth up to the valve
const FEEL = 4.6, FIRST = 0.62; // pressure of the gas in bar, and how full a new can is
/** Pressure on a gauge for plain squeezed air in the same can, when only `fill` of it is still full. */
const airOnly = (fill) => (FEEL * (1 - FIRST)) / (1 - fill) - 1;
const down = (turn) => [Math.sin(rad(turn)), Math.cos(rad(turn))];
const half = (d, s) => { const out = []; ROOM.forEach((p, i) => { const q = ROOM[(i + 1) % ROOM.length], a = dot(p, d) - s, b = dot(q, d) - s; if (a >= 0) out.push(p); if (a * b < 0) out.push(P(p, q, a / (a - b))); }); return out; };
const area = (q) => Math.abs(q.reduce((k, p, i) => { const n = q[(i + 1) % q.length]; return k + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2, WHOLE = area(ROOM);
/** Where the surface lies along `down`, for a can turned by `turn` degrees. */
const kept = new Map();
function surface(turn, fill) { const key = `${turn.toFixed(2)} ${fill.toFixed(4)}`; if (kept.has(key)) return kept.get(key); const d = down(turn), s = ROOM.map((p) => dot(p, d)); let lo = Math.min(...s), hi = Math.max(...s); for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; area(half(d, m)) / WHOLE > fill ? (lo = m) : (hi = m); } if (kept.size > 400) kept.clear(); kept.set(key, lo); return lo; }

/** How well the end of the tube reaches the paint, 0 to 1. */
const dips = (turn, fill) => smooth(part(dot(MOUTH, down(turn)) - surface(turn, fill), -6, 26));
const tell = (s) => (s.press < 0.55 ? "The valve is shut" : dips(s.turn, s.fill) > 0.5 ? "The tube reaches paint, and paint sprays out" : "The tube reaches only gas, and gas hisses out");
const page = (p, turn) => { const a = rad(turn), q = sub(p, HUB); return [HUB[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), HUB[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a)]; };
export default {
  ask: "Why does a spray can push as hard on its last day as on its first?",
  live: true, still: 1.3,
  opening: { turn: 0, press: 0, fill: FIRST, gauge: 0, near: 0 },
  frame: [-200, -850, 400, 870], tall: [-240, -900, 480, 940],
  title: { set: { turn: 4, press: 1 }, frame: [-640, -1062, 900, 800], tall: [-390, -1010, 580, 1040], at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "The paint fills only part of the can. The space above it is packed with gas, which pushes on everything around it more than four times as hard as the air outside.", at: "l", room: [0.36, 0.04, 0.98, 0.99] },
    { say: "The gas presses the paint up a thin tube to this valve. A spring holds the stem up, and a rubber ring covers the small hole in its side.", at: "l", frame: [-92, -756, 190, 175], tall: [-92, -770, 184, 215] },
    { say: "Press down, and the hole slides below the ring. Paint rushes in, up the stem and out through an opening as thin as a pin.", at: "r", set: { press: 1 }, frame: [-150, -850, 240, 225], tall: [-130, -930, 210, 318] },
    { say: "The paint leaves as drops and turns to mist. A second liquid is mixed in with the paint. Out in the open that liquid boils at once and tears every drop to pieces.", at: "bl", set: { press: 1, near: 1 }, frame: [-420, -905, 450, 235], tall: [-300, -1130, 330, 440] },
    { say: "As the paint goes, the gas gets more room. Plain squeezed air would weaken, as the dark needle shows. In this can the blue needle stays where it was.", at: "l", set: { fill: 0.3, gauge: 1 }, frame: [-146, -712, 500, 570], tall: [-170, -800, 530, 750] },
    { say: "Even at room temperature, the second liquid boils into new gas.", size: "l", at: "r", set: { press: 1, fill: 0.27, gauge: 1 }, frame: [-130, -300, 290, 215], tall: [-128, -330, 256, 290] },
    { say: "The second liquid boils until the gas is as packed as before. Then the gas holds the rest of that liquid down, ready for the next spray, right to the bottom of the can.", at: "l", set: { press: 1, fill: 0.085, gauge: 0, turn: 6 }, frame: [-800, -940, 1060, 990], tall: [-420, -960, 640, 990], room: [0, 0.02, 1, 1] },
  ],
  play: { say: "Turn the can over by its base. Find the angle where the paint stops and only gas hisses out.", at: "l", set: { press: 1, fill: 0.4, turn: 24 }, frame: [-430, -870, 900, 1060], tall: [-430, -890, 860, 1080], room: [0.33, 0.09, 1, 1] },
  handles: [
    { key: "turn", min: -6, max: 195, label: "How far the can is turned over, in degrees", value: (s) => `${Math.round(s.turn)} degrees. ${tell(s)}`, from: 8, at: (s) => page([0, -26], s.turn) },
    { key: "press", min: 0, max: 1, label: "How far the top is pressed down", value: tell, from: 8, at: (s) => page([0, -868 + 20 * s.press], s.turn) },
  ],
  thumb: 0, strip: [0, 2, 3, 6],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, d = down(s.turn), top = surface(s.turn, s.fill), dy = 20 * s.press, open = smooth(part(s.press, 0.55, 0.92)), wet = dips(s.turn, s.fill);
    const turned = (list) => list.map((p) => page(p, s.turn)), H = [HULL, [[-44, -742 + dy], [-44, -820 + dy], [44, -820 + dy], [44, -742 + dy]]];
    cast(g, look, H.map(turned), { by: [16, 20] });
    const k = 0.64, tip = [0, -812 + dy], hand = (o) => finger(g, look, { at: page(tip, s.turn), rot: s.turn + 14, s: k, long: 900, ...o });
    if (s.gauge > 0.001) gauge(g, look, s);
    g.with({ at: HUB, rot: rad(s.turn) }, () => g.with({ at: [0, 350] }, () => {
      // behind the cut: the far wall, the gas, the paint
      g.poly(ROOM, { fill: g.linear([-123, 0], [123, 0], [[0, shade(look.steel, -0.62)], [0.3, shade(look.steel, -0.38)], [0.55, shade(look.steel, -0.46)], [1, shade(look.steel, -0.7)]]) });
      gas(g, look, t, d, top);
      const pool = half(d, top), across = perp(d), mid = d.map((v) => v * top);
      if (pool.length > 2) g.poly(pool, { fill: g.linear(mid, add(mid, d, 420), [[0, shade(look.blue, 0.12)], [0.35, look.blue], [1, shade(look.blue, -0.42)]]) });
      g.with({ clip: ROOM }, () => { const w = range(61, (i) => { const u = -480 + i * 16; return add(add(mid, across, u), d, Math.sin(u * 0.05 + t * 3) * 1.3); }); g.line(w, { stroke: shade(look.blue, 0.66), width: 2.2 }); });
      boil(g, look, t, d, top, open);
      ball(g, look, s.turn);
      // the tube and what is in it
      g.line(TUBE, { stroke: look.edge, thick: 26.5 + 2.6 * g.px }).line(TUBE, { stroke: shade(look.water, 0.35), thick: 26.5 }).line(TUBE, { stroke: shade(look.steel, -0.35), thick: 18 });
      const L = length(TUBE), full = range(31, (i) => along(TUBE, lerp(1 - wet, 1, i / 30)).p); if (wet > 0.01) g.line(full, { stroke: look.blue, thick: 18 });
      g.line(TUBE.map((p) => [p[0] - 9, p[1] - 2]), { stroke: shade(look.cream, 0.4), thick: 2.6, alpha: 0.75 });
      if (open > 0.01 && wet > 0.4) for (let i = 0; i < 9; i++) { const u = (i / 9 + (t * 300) / L) % 1; if (u > 0.02 && u < 0.95) g.line(range(5, (j) => add(along(TUBE, u + j * 0.01).p, [((i * 5) % 3 - 1) * 5, 0])), { stroke: shade(look.blue, 0.6), width: 1.7, alpha: open * wet, cap: "round" }); }
      valve(g, look, s, dy, open, wet, t);
      shell(g, look);
    }));
    g.with({ at: HUB, rot: rad(s.turn) }, () => g.with({ at: [0, 350] }, () => { spray(g, look, t, open, wet, dy, s.near); button(g, look, dy, open, wet); }));
    hand({ cast: undefined });
  },
  notes: {
    answer: "A can of spray paint holds paint, gas and a liquid that boils at room temperature. The gas pushes the paint up a tube and out when you open the valve. As the can empties, more of that liquid boils and makes new gas, so the push stays nearly the same until the liquid is gone.",
    meet: [
      ["A cold can", "When a painter sprays for a while, the can turns cold in the hand. Boiling takes heat, and the liquid takes it from the metal."],
      ["The rattle", "The noise when you shake a can of paint is a small ball. It stirs up the color that has sunk to the bottom."],
      ["A clean nozzle", "Painters finish by turning the can upside down for a moment. Only gas comes out, and it blows the leftover paint from the opening."],
      ["Whipped cream", "A can of cream uses laughing gas, which dissolves in the fat. When the cream comes out, the gas swells and turns it to foam."],
    ],
    number: ["−0.5°C", "The boiling point of butane, one of the liquids that push. A warm room is hot enough to boil it."],
    wrong: ["A spray can is full of squeezed air.", "Air would lose most of its push before the paint ran out. Most cans hold a liquid that turns to gas a little at a time."],
    about: { name: "Aerosol spray dispenser", wiki: "https://en.wikipedia.org/wiki/Aerosol_spray_dispenser" }, see: ["chemistry/pressure-and-boiling", "chemistry/boiling", "water/check-valve", "objects/lighter"],
  },
};
const fold = (v) => Math.abs((((v % 2) + 2) % 2) - 1); // runs back and forth between 0 and 1
/** Gas: the same number of specks in every bit of space, so more room holds more of them. */
function gas(g, look, t, d, top) {
  g.with({ clip: ROOM }, () => { for (let i = 0; i < 150; i++) { const v = 0.1 + 0.16 * hash(i, 3), p = [lerp(-116, 116, fold(hash(i, 1) * 2 + t * v * (i & 1 ? 1 : -1) * 1.6)), lerp(-655, -20, fold(hash(i, 2) * 2 + t * v * 0.7))], a = smooth(part(top - dot(p, d), 3, 20)); if (a > 0.01) g.circle(p, 3.4 * a + 0.4, { fill: look.glow, alpha: 0.85 * a }); } });
}
/** The second liquid boils inside the paint while the can sprays. A bubble that reaches the top bursts, and its gas joins the rest. */
function boil(g, look, t, d, top, open) {
  const across = perp(d);
  if (open > 0.01) g.with({ clip: ROOM }, () => { for (let i = 0; i < 46; i++) { const u = (t * (0.22 + 0.2 * hash(i, 11)) + hash(i, 12)) % 1, rise = part(u, 0, 0.66), free = part(u, 0.66, 1), deep = 20 + 120 * hash(i, 13), x = lerp(-112, 112, hash(i, 14)), base = [x, 0], k = top + deep * (1 - rise) + 3 - 110 * free, off = dot(base, across) + 26 * (hash(i, 16) - 0.5) * free, p = add(across.map((v) => v * off), d, k), full = (2 + 6 * hash(i, 15)) * (0.3 + 0.7 * rise), r = lerp(full, 3.8, part(free, 0, 0.2)) * open; if (inside(p)) g.circle(p, r, { fill: g.radial(p, r, [[0, alpha(look.glow, lerp(0.5, 0.85, part(free, 0, 0.2)))], [1, alpha(look.glow, 0.85)]]), stroke: free > 0 ? undefined : shade(look.glow, 0.4), width: 1.1, alpha: Math.min(1, u * 9) * (1 - part(free, 0.6, 1)) }); } });
}
const inside = (p) => p[1] < -14 - 40 * clamp(1 - (p[0] / 100) ** 2) && p[1] > -660 && Math.abs(p[0]) < 118;
/** The mixing ball rests at the lowest place it can reach. */
function ball(g, look, turn) {
  // it rolls over the domed base, along the wall and into the shoulder, each when that way has become downhill
  const way = [[-104, -32], [-84, -50], [-50, -67], [0, -76], [50, -67], [84, -50], [104, -32], [105, -80], [105, -300], [105, -590], [98, -622], [78, -642]], when = [20, 23, 26, 29, 32, 35, 38, 80, 92, 104, 128, 150], k = Math.max(1, when.findIndex((v) => v >= turn)), n = turn >= 150 ? 11 : k, c = P(way[n - 1], way[n], turn >= 150 ? 1 : clamp((turn - when[n - 1]) / (when[n] - when[n - 1])));
  g.circle(c, 17, { fill: g.radial(c, 17, [[0, shade(look.steel, 0.7)], [0.45, look.steel], [1, shade(look.steel, -0.5)]], add(c, [-6, -7])), stroke: look.edge, width: 1.2 });
}
/** The metal, cut through, and the painted front that was left in place around the middle. */
function shell(g, look) {
  for (const sx of [-1, 1]) { const wall = OUT.map(([x, y]) => [x * sx, y]), inner = IN.slice(0, -2).map(([x, y]) => [x * sx, y]), ring = [...wall, ...inner.reverse()]; g.poly(ring, { fill: shade(look.steel, 0.4), stroke: look.edge, width: 1.3 }).hatch(ring, { gap: 5, stroke: shade(look.steel, -0.5), width: 0.7, alpha: 0.6 }); g.line(OUT.slice(17, -1).map(([x, y]) => [(x + 1.2) * sx, y]), { stroke: look.mint, thick: 3 }); }
  const y0 = -574, y1 = -462, edge = (y, k) => range(27, (i) => { const u = i / 26, x = lerp(-130, 130, u); return [x, y + k * Math.sqrt(Math.max(0, 1 - (x / 130) ** 2))]; });
  g.poly([...edge(y0, 0), ...edge(y1, 0).reverse()], { fill: dropColor("any", look) });
  const band = [...edge(y0, 0), ...edge(y1, 0).reverse()];
  g.poly(band, { fill: g.linear([-130, 0], [130, 0], roundStops(look.mint)), stroke: look.edge, width: 1.4 });
  for (const [y, h, c] of [[y1 - 17, 9, look.plum], [y1 - 4.5, 4.5, shade(look.steel, 0.4)], [y0, 4.5, shade(look.steel, 0.4)]]) g.rect(-129.4, y, 258.8, h, { fill: g.linear([-130, 0], [130, 0], roundStops(c)) });
  g.type("COBALT", [0, y0 + 53], 45, { fill: look.plum, anchor: "middle", weight: 700, track: 3 }).type("SHAKE WELL BEFORE USE", [0, y0 + 77], 11.5, { fill: look.plum, anchor: "middle", weight: 600, track: 1.6 });
}
function valve(g, look, s, dy, open, wet, t) {
  const plastic = look.cream, inkIn = mix(shade(look.steel, -0.35), look.blue, wet);
  // housing, full of paint while the tube reaches paint
  g.rect(-34, -694, 68, 96, { fill: shade(plastic, -0.3) }).rect(-27, -692, 54, 84, { fill: inkIn }).poly([[-27, -613], [27, -613], [22, -607], [6.5, -598], [-6.5, -598], [-22, -607]], { fill: inkIn }).rect(-6.5, -610, 13, 46, { fill: inkIn });
  for (const k of [-1, 1]) { const p = [[34, -694], [34, -600], [27, -593], [13, -588], [13, -560], [6.5, -560], [6.5, -600], [22, -608], [27, -613], [27, -694]].map(([x, y]) => [x * k, y]); cut(g, look, p, plastic, { gap: 5 }); }
  // spring behind, stem, spring in front
  const sp = { a: [0, -680 + dy], b: [0, -611], r: 18.5, turns: 5, thick: 4.4, color: look.steel }; coil(g, look, { ...sp, part: "back" });
  g.poly([[-8, -684 + dy], [8, -684 + dy], [6, -650 + dy], [-6, -650 + dy]], { fill: g.linear([-8, 0], [8, 0], roundStops(look.brass)), stroke: look.edge, width: 1.1 });
  coil(g, look, { ...sp, part: "front" });
  g.poly([[-13, -760 + dy], [13, -760 + dy], [13, -691 + dy], [22, -690 + dy], [22, -682 + dy], [-22, -682 + dy], [-22, -690 + dy], [-13, -691 + dy]], { fill: g.linear([-20, 0], [20, 0], roundStops(look.brass)), stroke: look.edge, width: 1.2 });
  const bore = mix(look.night, look.blue, wet * open); g.rect(-5, -760 + dy, 10, 66, { fill: look.night }).rect(-13, -701.5 + dy, 26, 7, { fill: look.night });
  if (open > 0.01) g.rect(-5, -696 + dy - 66 * open, 10, 66 * open + 2, { fill: bore }).rect(-13, -701.5 + dy, 26, 7, { fill: bore });
  if (open > 0.01 && wet > 0.4) for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const path = [[0, -606], [k * 24, -622], [k * 24.5, -668], [k * 18, -678], [k * 2, -678], [k * 1.5, -700], [k * 1.5, -740]], u = (t * 1.5 + i / 6) % 1; g.line(range(5, (j) => along(path, clamp(u * 0.94 + j * 0.012)).p), { stroke: shade(look.blue, 0.65), width: 2, alpha: open * Math.min(1, u * 8, (1 - u) * 8), cap: "round" }); }
  // the rubber ring and the metal cup that grips it all
  for (const k of [-1, 1]) {
    g.rect(k > 0 ? 13 : -34, -705, 21, 13, { r: 2, fill: g.linear([0, -705], [0, -692], [[0, shade(look.plum, 0.22)], [1, shade(look.plum, -0.2)]]), stroke: look.edge, width: 1.3 });
    const cup = [[16, -709], [37.5, -709], [37.5, -668], [42, -662], [54, -664], [58, -674], [60, -697], [66, -705], [73, -702], [74, -694]].map(([x, y]) => [x * k, y]), q = through(cup, 5); g.line(q, { stroke: look.edge, thick: 6.4 + 2.8 * g.px }).line(q, { stroke: shade(look.steel, 0.35), thick: 6.4 }).line(q.map((p) => [p[0] - 1, p[1] - 1.4]), { stroke: shade(look.steel, 0.8), thick: 1.4 });
  }
}
function button(g, look, dy, open, wet) {
  g.with({ at: [0, dy] }, () => {
    const p = [...through([[-44, -742], [-44, -800], [-38, -818], [-20, -814], [0, -811], [20, -814], [38, -818], [44, -800], [44, -742]], 6)]; g.poly(p, { fill: look.night });
    const skin = shade(look.cream, 0.15), hole = [[-13.5, -742], [-13.5, -757], [-5, -757], [-5, -781], [-30, -781], [-30, -791], [5, -791], [5, -757], [13.5, -757], [13.5, -742]], shape = [...p, ...hole.slice().reverse()];
    if (open > 0.01) { const c = mix(shade(look.steel, -0.35), look.blue, wet); g.rect(-5, -757 - 34 * clamp(open * 2), 10, 34 * clamp(open * 2), { fill: c }); if (open > 0.5) g.rect(5 - 50 * (open * 2 - 1), -791, 50 * (open * 2 - 1), 10, { fill: c }); }
    cut(g, look, shape, skin, { gap: 7 });
    g.rect(-13, -760, 26, 18, { fill: g.linear([-13, 0], [13, 0], roundStops(look.brass)), stroke: look.edge, width: 1.1 }).rect(-5, -760, 10, 19, { fill: open > 0.01 ? mix(look.night, mix(shade(look.steel, -0.35), look.blue, wet), open) : look.night });
    if (open > 0.85) g.poly([[-46, -787.8], [-29, -789.4], [-29, -782.6], [-46, -784.2]], { fill: mix(shade(look.steel, -0.35), look.blue, wet), alpha: part(open, 0.85, 1) });
    g.poly([[-46, -798], [-30, -798], [-30, -789], [-46, -787.6]], { fill: look.brass, stroke: look.edge, width: 1.1 }).poly([[-46, -774], [-30, -774], [-30, -783], [-46, -784.4]], { fill: look.brass, stroke: look.edge, width: 1.1 });
  });
}
/** Drops leave the opening whole, swell, burst and drift off as mist. Without paint there is only a pale hiss of gas. */
function spray(g, look, t, open, wet, dy, near) {
  if (open < 0.01) return; const at = [-46, -786 + dy], reach = 900, w = open * wet, dry = open * (1 - wet);
  for (let i = 0; i < 30; i++) { const u = (t * 0.42 + i / 30) % 1, x = reach * (0.02 + 0.98 * (1 - (1 - u) ** 1.9)), r = 9 + 0.235 * x, c = [at[0] - x, at[1] + (hash(i, 51) - 0.5) * 0.2 * x], a = Math.min(1, u * 9) * (1 - u) ** 0.8; for (const [k, col, q] of [[w, look.blue, 0.36], [dry, look.cream, 0.3]]) if (k > 0.01) g.circle(c, r * (q === 0.3 ? 0.7 : 1), { fill: g.radial(c, r * (q === 0.3 ? 0.7 : 1), [[0, alpha(col, q)], [0.5, alpha(col, q * 0.55)], [1, alpha(col, 0)]]), alpha: a * k }); }
  if (w < 0.01) return;
  const lines = [];
  for (let i = 0; i < 520; i++) { const u = (t * (0.5 + 0.35 * hash(i, 61)) + hash(i, 62)) % 1, x = 60 + reach * (1 - (1 - u) ** 2) * (0.75 + 0.35 * hash(i, 63)), z = (hash(i, 64) + hash(i, 65) + hash(i, 66) - 1.5) * 0.36, r = (1.2 + 3.4 * hash(i, 67) ** 3) * (1 - 0.5 * u); g.circle([at[0] - x, at[1] + z * x + 26 * u * u], r, { fill: i % 9 ? look.blue : shade(look.blue, 0.3), alpha: w * Math.min(1, u * 10) * (1 - u) ** 0.6 }); }
  // the first few centimeters, where drops still are drops
  for (let i = 0; i < 34; i++) {
    const u = (t * 0.55 + i / 34 + hash(i, 70) * 0.05) % 1, x = 6 + 250 * u, z = (hash(i, 71) - 0.5) * 0.34, c = [at[0] - x, at[1] + z * x], swell = part(u, 0.08, 0.34), burst = part(u, 0.34 + 0.16 * hash(i, 72), 0.95), r0 = 2.4 + 2.6 * hash(i, 73), r = r0 * (1 + 0.9 * swell), a = w * Math.min(1, u * 40) * (1 - part(u, 0.86, 1));
    if (burst <= 0) { g.circle(c, r, { fill: g.radial(c, r, [[0, shade(look.blue, 0.35)], [1, look.blue]], add(c, [-r * 0.3, -r * 0.4])), stroke: shade(look.blue, -0.5), width: 1, alpha: a }); if (swell > 0.1) for (const q of [0.4, 2.6, 4.5]) g.circle(add(c, [Math.cos(q + i) * r * 0.45, Math.sin(q + i) * r * 0.45]), r * 0.26 * swell, { fill: look.glow, alpha: a }); }
    else for (let j = 0; j < 8; j++) { const q = j * 0.785 + i, far = r * (0.7 + 2.6 * Math.sqrt(burst)); g.circle(add(c, [Math.cos(q) * far, Math.sin(q) * far]), r * 0.36 * (1 - 0.45 * burst), { fill: look.blue, alpha: a }); }
  }
}
/** A pressure gauge screwed into the gas. Blue: this can. Dark: the same can, filled with plain squeezed air. */
function gauge(g, look, s) {
  const x = 900 * (1 - smooth(s.gauge)), c = [246 + x, -548], r = 88, ang = (v) => rad(135 + 45 * v), ray = (v, k) => add(c, [Math.cos(ang(v)) * r * k, Math.sin(ang(v)) * r * k]);
  g.with({ at: [14, 18] }, () => g.circle(c, r + 4, { fill: dropColor(look.ground, look) }).rect(128 + x, c[1] - 10, 50, 20, { fill: dropColor(look.ground, look) }));
  g.rect(126 + x, c[1] - 9, 44, 18, { fill: g.linear([0, c[1] - 9], [0, c[1] + 9], roundStops(look.brass)), stroke: look.edge, width: 1.2 }).rect(134 + x, c[1] - 16, 20, 32, { r: 2, fill: g.linear([0, c[1] - 16], [0, c[1] + 16], roundStops(look.brass)), stroke: look.edge, width: 1.2 }).line([[134 + x, c[1] - 6], [154 + x, c[1] - 6]], { stroke: look.edge, width: 0.9 }).line([[134 + x, c[1] + 7], [154 + x, c[1] + 7]], { stroke: look.edge, width: 0.9 });
  g.circle(c, r + 4, { fill: g.linear(add(c, [-70, -70]), add(c, [70, 70]), [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.4 }).circle(c, r - 7, { fill: g.linear(add(c, [0, -80]), add(c, [0, 80]), [[0, shade(look.cream, -0.12)], [0.3, look.cream]]), stroke: look.edge, width: 1 });
  for (let i = 0; i <= 30; i++) { const v = i / 5; g.line([ray(v, 0.86), ray(v, i % 5 ? 0.8 : 0.74)], { stroke: look.edge, width: i % 5 ? 0.9 : 1.6 }); }
  for (let v = 0; v <= 6; v++) g.type(String(v), add(ray(v, 0.59), [0, 5]), 15, { fill: look.edge, anchor: "middle", weight: 600 });
  g.type("BAR", add(c, [0, 50]), 11, { fill: look.edge, anchor: "middle", weight: 600, track: 1 });
  const needle = (v, col, w) => { const u = unit(sub(ray(v, 1), c)), n = perp(u); g.poly([add(add(c, u, -20), n, w), add(add(c, u, -20), n, -w), add(c, u, r * 0.8)], { fill: col, stroke: look.edge, width: 0.9 }); };
  needle(airOnly(s.fill), look.plum, 5); needle(FEEL - 1, look.blue, 5); g.circle(c, 9, { fill: g.radial(c, 9, [[0, shade(look.brass, 0.5)], [1, shade(look.brass, -0.2)]], add(c, [-3, -3])), stroke: look.edge, width: 1.1 });
}
