// A concrete beam on two piers and a truck that rolls over it. The beam breaks where the truck bends it harder than it can bear.
// Bending is in MPa on a section one high and one wide. Plain concrete tears at 5 MPa, so it bears 5 ÷ 6. With steel at a depth d below the top it bears steel × d × 0.88 (cracked section).
import { add, clamp, hash, lerp, phase, range, smooth, spread, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { DEEP, crackPath, force, gash, rebar, stone, stones } from "./parts.mjs";

const H = 300, END = 800, REST = 700, PLAIN = 5 / 6, TRUCK = 1.3, STEEL = 0.0062 * 450;     // steel: 0.62 percent of the section, giving way at 450 MPa
const deep = (up) => 0.9 - 0.8 * up, bears = (up, steel) => Math.max(PLAIN, steel ? STEEL * deep(up) * 0.88 : 0); // up: height of the bar, 0 near the bottom and 1 near the top
const bend = (x, at) => (at <= -REST || at >= REST || Math.abs(x) >= REST ? 0 : (TRUCK * (x < at ? (x + REST) * (REST - at) : (REST - x) * (REST + at))) / (REST * REST));
const gives = (most) => (most >= TRUCK ? null : -REST * Math.sqrt(1 - most / TRUCK));         // where the truck is when the beam breaks
const D = [DEEP[0] * H, DEEP[1] * H], GRIT = stones({ box: [-820, -306, 1640, 312], seed: 21, big: 44, small: 5, n: 420 });
const CRACKS = range(13, (i) => { const x = -588 + i * 98 + 22 * spread(i, 3); return { x, path: crackPath([x, 3], [x + 16 * spread(i, 5), -H], { seed: i + 2, rough: 11, step: 11 }) }; });
const EDGE = crackPath([0, 0], [6, -H], { seed: 31, rough: 17, step: 15 });
const RIB = 19 * 1.25, barY = (up) => -H * (1 - deep(up));

function truck(g, look, p, rot) { const c = look.clay, w = look.carbon; g.with({ at: p, rot }, () => { const x = 0, y = 0;
  g.rect(x - 250, y - 146, 330, 118, { r: 5, fill: g.linear([0, y - 146], [0, y - 28], [[0, shade(look.tin, 0.4)], [1, shade(look.tin, -0.12)]]), stroke: look.edge, width: 1.8 }).line(range(9, (i) => [[x - 216 + i * 33, y - 138], [x - 216 + i * 33, y - 36]]), { stroke: shade(look.tin, -0.34), width: 1.1 }).line([[x - 246, y - 139], [x + 76, y - 139]], { stroke: shade(look.tin, 0.75), width: 1.6 });
  g.poly([[x + 90, y - 26], [x + 90, y - 130], [x + 144, y - 130], [x + 168, y - 80], [x + 192, y - 70], [x + 192, y - 26]], { fill: g.linear([0, y - 130], [0, y - 26], [[0, shade(c, 0.28)], [1, shade(c, -0.2)]]), stroke: look.edge, width: 1.8, join: "round" }).poly([[x + 106, y - 119], [x + 138, y - 119], [x + 157, y - 82], [x + 106, y - 82]], { fill: shade(look.glass, -0.08), stroke: look.edge, width: 1.3 }).line([[x + 112, y - 88], [x + 126, y - 114]], { stroke: look.spark, width: 1.6, alpha: 0.7 }).circle([x + 184, y - 50], 6, { fill: look.spark, stroke: look.edge, width: 1 });
  g.rect(x - 250, y - 30, 440, 10, { fill: shade(w, 0.12), stroke: look.edge, width: 1.1 }); for (const q of [-212, -164, -116, 138]) g.circle([x + q, y - 20], 20, { fill: w, stroke: look.edge, width: 1.5 }).circle([x + q, y - 20], 9, { fill: shade(look.steel, 0.25), stroke: look.edge, width: 0.9 }).circle([x + q, y - 20], 3, { fill: look.edge }); }); }

/** One beam. at: where the truck is. Returns where the truck ends up and how it leans. */
function beam(g, look, { at, up, steel, slide = 0, view, plain = false }) {
  const has = steel > 0, most = bears(up, has), xb = gives(most), run = xb === null ? 0 : clamp((at - xb) / 16), over = xb === null ? 0 : clamp((at - xb - 16) / 90), broke = xb !== null && at > xb, X = broke ? xb : clamp(at, -640, 640), drop = 150 * smooth(over) ** 1.5 + 13 * (1 - (clamp(broke ? X : at, -REST, REST) / REST) ** 2) ** 2, c = look.concrete, pen = { stroke: look.edge, width: 1.9, join: "round" };
  const slope = (s) => (s < 0 ? Math.atan(drop / (X + REST)) : -Math.atan(drop / (REST - X))), edge = EDGE.map(([x, y]) => [X + x, y]), by = barY(up), wide = view[2] - view[0], fine = wide < 700;
  const lean = (s, f) => g.with({ at: [s * REST, 0], rot: slope(s) }, () => g.with({ at: [-s * REST, 0] }, f));
  for (const s of [-1, 1]) lean(s, () => { // the two sides of the place under the truck. Until it breaks they are one
    const front = s < 0 ? [[-END, -H], ...[...edge].reverse(), [-END, 0]] : [...[...edge].reverse(), [END, 0], [END, -H]], top = s < 0 ? [[-END, -H], edge.at(-1), add(edge.at(-1), D), add([-END, -H], D)] : [edge.at(-1), [END, -H], add([END, -H], D), add(edge.at(-1), D)], road = mix(look.carbon, c, 0.42);
    if (over > 0 && s < 0) g.poly([...edge, ...edge.map((p) => add(p, D)).reverse()], { fill: g.linear(edge[0], add(edge[0], [180, 0]), [[0, look.spark], [0.4, mix(c, look.spark, 0.72)], [1, shade(c, -0.15)]]), ...pen });
    g.poly(top, { fill: g.linear([0, -H], add([0, -H], D), [[0, shade(road, 0.16)], [1, road]]), stroke: road, width: 1 }); const q = (u, v) => add([u, -H], D, v); const a = s < 0 ? -END : X, b = s < 0 ? X : END;
    g.line([[q(a, 0.12), q(b, 0.12)], [q(a, 0.9), q(b, 0.9)]], { stroke: look.cream, width: 2, alpha: 0.7 }); g.line(range(Math.ceil((b - a) / 90), (i) => [q(a + i * 90 + 10, 0.52), q(Math.min(b, a + i * 90 + 56), 0.52)]), { stroke: look.cream, width: 2.6, alpha: 0.8 }); g.line([top[0], top[1]], pen).line([top[2], top[3]], pen);
    if (s > 0) g.poly([[END, -H], add([END, -H], D), add([END, 0], D), [END, 0]], { fill: g.linear([END, 0], [END + D[0], 0], [[0, shade(c, -0.24)], [1, shade(c, -0.42)]]), ...pen }); else g.line([[-END, -H], add([-END, -H], D)], pen);
    g.poly(front, { fill: g.linear([0, -H], [0, 0], [[0, shade(c, 0.12)], [1, shade(c, -0.1)]]) });
    g.with({ clip: front }, () => { for (let i = 0; i < 520; i++) { const p = [spread(i, 61) * 800, -300 * hash(i, 62)], r = 1 + 1.9 * hash(i, 63); if (p[0] > view[0] - 9 && p[0] < view[2] + 9 && r > g.px * 0.8) g.circle(p, r, { fill: shade(c, hash(i, 64) < 0.55 ? -0.4 : 0.45), alpha: 0.7 }); } for (const k of GRIT) if (k.p[0] + k.r > view[0] - 20 && k.p[0] - k.r < view[2] + 20 && (s < 0 ? k.p[0] - k.r < X + 20 : k.p[0] + k.r > X - 20)) stone(g, look, k, {}); });
    if (has && !(over > 0)) for (const k of CRACKS) { if (s < 0 ? k.x >= X : k.x < X) continue; const m = bend(k.x, X), rise = clamp((m - PLAIN) / 0.3); if (rise <= 0.01) continue; gash(g, look, upto(k.path, rise * 0.66 * (0.8 + 0.2 * hash(k.x, 9))), { open: (fine ? 2.6 : 5) * rise * (m / (STEEL * deep(up) * 0.88)) ** 0.6 * 1.4, taper: 60, rough: 0.35 }); }
    if (over > 0) g.line(edge, { stroke: look.spark, width: 3.4 });
    g.poly(front, { width: 0, alpha: 0 }).line(s < 0 ? [edge[0], [-END, 0], [-END, -H], edge.at(-1)] : [edge[0], [END, 0], [END, -H], edge.at(-1)], pen); if (over > 0) g.line(edge, pen);
    if (has) { const a = s < 0 ? X - Math.floor((X + END - 8) / RIB) * RIB : X, b = s < 0 ? X : END - 14, w = 1750 * (1 - slide); rebar(g, look, { a: [a + w, by], b: [b + w, by], rust: 0.14 }); }
  });
  if (over <= 0 && xb !== null && at > -REST) { const m = clamp((bend(X, X) / most - 0.9) / 0.1); if (m > 0) lean(-1, () => gash(g, look, upto(edge.map((p) => add(p, [0, 2])), 0.3 * m + 0.7 * run), { open: 5 * m + 3 * run, taper: 40 * (1 - 0.8 * run) })); }
  if (has && !broke) lean(-1, () => g.with({ clip: [[X - 20, by - 24], [X + 5, by - 24], [X + 5, by + 24], [X - 20, by + 24]] }, () => rebar(g, look, { a: [X - 10 * RIB + 1750 * (1 - slide), by], b: [X + 10 * RIB + 1750 * (1 - slide), by], rust: 0.14 })));
  const tx = broke ? X - 40 * smooth(over) : at, dy = tx < -REST || tx > REST ? 0 : drop * (tx < X ? (tx + REST) / (X + REST) : (REST - tx) / (REST - X));
  return { p: [tx + 96, -H - 58 + dy], rot: broke ? slope(-1) * 0.86 * smooth(over) : 0, X, broke, over };
}
const pier = (g, look, x) => { const c = shade(look.concrete, -0.14), w = 72; g.poly([[x + w, 6], [x + w + 96, -50], [x + w + 96, 3000], [x + w, 3000]], { fill: shade(c, -0.42), stroke: look.edge, width: 1.7 }).rect(x - w, 6, w * 2, 3000, { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(c, 0.2)], [1, shade(c, -0.14)]]), stroke: look.edge, width: 1.7 }); g.line(range(12, (i) => [[x - w, 70 + i * 62], [x + w, 70 + i * 62]]), { stroke: shade(c, -0.3), width: 1, alpha: 0.6 }); g.rect(x - 46, -4, 92, 13, { r: 3, fill: look.carbon, stroke: look.edge, width: 1.3 }); };

const bank = (g, look) => { const x = -END - 5, c = mix(look.wood, look.clay, 0.35), road = mix(look.carbon, look.concrete, 0.42); g.poly([[-3200, -H], [x, -H], [x, 3000], [-3200, 3000]], { fill: g.linear([0, -H], [0, 500], [[0, shade(c, 0.12)], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.9 }); g.poly([[-3200, -H], [x, -H], add([x, -H], D), [-3200, -H + D[1]]], { fill: g.linear([0, -H], [0, -H + D[1]], [[0, shade(road, 0.16)], [1, road]]), stroke: look.edge, width: 1.7 });
  const q = (u, v) => add([u, -H], D, v); g.line([[q(-3200, 0.12), q(x, 0.12)], [q(-3200, 0.9), q(x, 0.9)]], { stroke: look.cream, width: 2, alpha: 0.7 }).line(range(26, (i) => [q(x - 80 - i * 90, 0.52), q(x - 34 - i * 90, 0.52)]), { stroke: look.cream, width: 2.6, alpha: 0.8 }); for (let i = 0; i < 70; i++) { const p = [x - 20 - 560 * hash(i, 71), -H + 40 + 760 * hash(i, 72)], w = 5 + 13 * hash(i, 73); g.ellipse(p, w * 1.4, w, { fill: shade(c, i % 2 ? -0.3 : 0.22), stroke: look.edge, width: 0.8, alpha: 0.75 }); } }; // earth, with the road on top of it

export default {
  ask: "Why is there steel inside concrete?",
  opening: { at: -1150, was: -960, up: 0, steel: 0, slide: 1, next: 0, arrows: 0, both: 0 },
  frame: [-980, -640, 1960, 1000], tall: [-820, -760, 1640, 1700],
  title: { set: { steel: 1, next: 1, at: 40 }, frame: [-860, -590, 1800, 1125], tall: [-190, -650, 590, 900], room: [0, 0, 1, 1], tallRoom: [0, 0.02, 1, 0.8], at: "bc" },
  beats: [
    { say: "A truck rolls toward a bridge. The beam is cut open, and there is nothing in it but concrete.", set: {}, frame: [-1240, -640, 1680, 1000], tall: [-1190, -640, 900, 1150], at: "br" },
    { say: "The truck bends the beam. That squeezes the top together and pulls the bottom apart.", set: { was: gives(PLAIN) - 6, arrows: 1 }, frame: [-740, -540, 760, 590], tall: [-660, -560, 460, 620], at: "br" },
    { say: "Concrete bears a squeeze\nten times better\nthan a pull.", size: "l", set: { was: -250 }, frame: [-960, -560, 1500, 940], tall: [-900, -620, 1000, 1100], room: [0, 0, 1, 1], at: "br" },
    { say: "A new beam gets a ribbed bar of steel, low down, where the pull is. The ribs grip the concrete, so the bar can't slip. (Bar and stones are drawn far too large.)", set: { steel: 1, next: 1, was: -250, slide: 0.72, at: -1150 }, frame: [450, -330, 900, 480], tall: [540, -400, 520, 640], at: "br" },
    { say: "The same truck rolls on. The bottom cracks as before, but now steel runs across every crack.", set: { steel: 1, next: 1, was: -250, at: 0 }, frame: [-560, -560, 1120, 700], tall: [-215, -590, 540, 760], at: "bc" },
    { say: "The steel barely stretches. It holds the two sides together, so each crack opens by about a hair and stops. Small cracks like these are normal.", set: { steel: 1, next: 1, was: -250, at: 0 }, frame: [-130, -166, 260, 172], tall: [-76, -210, 152, 230], at: "bl" },
    { say: "The concrete takes the squeeze along the top. The steel takes the pull along the bottom, the one thing concrete does badly.", set: { steel: 1, next: 1, was: -250, at: 0, both: 1 }, frame: [-560, -560, 1120, 760], tall: [-262, -590, 570, 780], at: "tl" },
  ],
  play: { say: "Drive the truck across. Then lift the bar,\na little at a time, and find where the beam breaks.", set: { both: 0, at: -640 }, frame: [-980, -640, 1960, 1060], tall: [-920, -700, 1840, 1560], at: "bc" },
  handles: [
    { key: "at", min: -1000, max: 640, label: "Where the truck is", value: (s) => { const x = gives(bears(s.up, true)); return x !== null && s.at > x ? "The beam has broken under the truck" : s.at < -REST ? "The truck has not reached the beam yet" : `The truck is ${Math.round(((s.at + REST) / (2 * REST)) * 100)} percent of the way across, and the beam holds`; }, from: 8, at: (s) => { const x = gives(bears(s.up, true)), k = x === null ? 0 : smooth(clamp((s.at - x - 16) / 90)); return [Math.min(s.at, x ?? 1e4) - 40 * k + 70 - 30 * k, -H - 140 + 90 * k]; } },
    { key: "up", min: 0, max: 1, label: "Height of the steel bar", value: (s) => { const x = gives(bears(s.up, true)); return `The bar is ${Math.round(deep(s.up) * 100)} percent of the way down from the top. ${x === null ? "The beam can carry the truck" : "The beam breaks before the truck is across"}`; }, from: 8, at: (s) => [560, barY(s.up) + 3] },
  ],
  draw(g, s, env) {
    const { look, view } = env, tall = view[3] - view[1], out = phase(s.next, 0, 0.85), come = 1 - phase(s.next, 0.05, 0.85), v = [view[0], view[1], view[2], view[3]]; let r;
    bank(g, look); if (view[3] > 0) for (const x of [-REST, REST]) pier(g, look, x);
    if (out < 1) g.with({ at: [0, 1.25 * tall * out ** 2.2] }, () => { r = beam(g, look, { at: s.was, up: 0, steel: 0, view: v }); truck(g, look, r.p, r.rot); });
    if (s.next > 0) g.with({ at: [0, -1.15 * tall * come] }, () => { r = beam(g, look, { at: s.at, up: s.up, steel: 1, slide: s.slide, view: v }); truck(g, look, r.p, r.rot); });
    const pulls = s.arrows > 0 ? phase(s.arrows, 0.7, 1) : s.both; if (pulls > 0) { // squeeze and pull across the beam, sized by how far they are from its middle
      const x = s.arrows > 0 ? gives(PLAIN) : 0, k = s.arrows > 0 ? 1 : 1.25, dy = 12, w = 24;
      for (const y of s.arrows > 0 ? [-268, -218, -82, -32] : [-262, -214]) { const f = 1 - (2 * -y) / H, z = 1.25 * k * Math.abs(f) * pulls, sq = f < 0; for (const e of [-1, 1]) force(g, look, { at: [x + e * (sq ? 24 + 100 * z : 24), y + dy], dir: [sq ? -e : e, 0], size: z, kind: sq ? "squeeze" : "pull", wide: w }); }
      if (s.both > 0) for (const e of [-1, 1]) force(g, look, { at: [e * 60, barY(s.up) + dy], dir: [e, 0], size: [262, 214].reduce((n, y) => n + 1.25 * k * ((2 * y) / H - 1), 0) * s.both, kind: "pull", wide: 24 }); }
  },
  notes: {
    answer: "When a beam sags between two supports, its top is squeezed and its bottom is pulled. Concrete bears a squeeze about ten times better than a pull, so it cracks at the bottom. A steel bar laid there takes over the pull and holds each crack to the width of a hair. The two together are reinforced concrete.",
    meet: [
      ["Flower tubs", "Joseph Monier, a French gardener, was tired of tubs that broke. He put iron mesh in the concrete and patented it in 1867."],
      ["A balcony", "It hangs from one side, so its top is stretched and the steel lies near the top. Laid at the bottom, it would hardly help."],
      ["Summer and winter", "Steel and concrete grow by nearly the same amount in the heat, so they don't tear loose from each other."],
    ],
    number: ["10×", "Concrete bears about ten times as much squeeze as pull."],
    wrong: ["Any crack in a concrete beam means it is failing.", "Hair cracks are normal. The steel only starts to pull hard once the concrete around it has cracked."],
    about: { name: "Reinforced concrete", wiki: "https://en.wikipedia.org/wiki/Reinforced_concrete" }, see: ["materials/concrete", "architecture/post-and-lintel", "materials/rust", "architecture/i-beam"],
  },
};
