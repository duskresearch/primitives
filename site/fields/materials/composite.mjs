// A small sailboat made of glass threads and glue: a piece of its hull, how strong a thread is, what a crack does in it, and a strip whose threads can be turned.
// How much the strip bears follows from the angle a between its threads and the pull. Whichever gives way first decides: the threads, X ÷ cos²a, the glue pulled open, Y ÷ sin²a,
// or the glue sheared, S ÷ (sin a × cos a). For glass threads in epoxy X, Y and S are about 1,000, 40 and 70 MPa.
import { TAU, add, clamp, dist, hash, length, lerp, phase, polar, rad, range, smooth, spread, through, turn, upto, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { DEEP, crackPath, fiber, force, gash, slab } from "./parts.mjs";

const one = (a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return Math.min(1000 / Math.max(1e-6, c * c), 40 / Math.max(1e-6, s * s), 70 / Math.max(1e-6, c * s)); };
const bears = (a, cross) => lerp(one(a), (one(a) + one(90 - a)) / 2, cross), tons = (mpa) => mpa / 98;   // a strip of one square centimeter, in metric tons
const say = (a, cross) => { const t = tons(bears(a, cross)); return t >= 1.95 ? `${t.toFixed(1)} metric tons` : `${(Math.round((t * 1000) / 50) * 50).toLocaleString("en-US")} kilograms`; };

// ---- The boat. 180 units are a meter
const curve = (p, n = 9) => through(p, n);
const DECK = curve([[-430, -72], [-200, -62], [60, -66], [300, -92], [476, -130]]), KEEL = curve([[476, -130], [452, -40], [380, 38], [220, 84], [0, 98], [-220, 88], [-400, 46]]);
function boat(g, look, open) { const hull = [...DECK, ...KEEL.slice(1)], c = look.tin, pen = { stroke: look.edge, width: 1.8, join: "round" };
  const mast = [[52, -78], [40, -930]]; g.poly([[-60, 90], [-20, 90], [-34, 196], [-88, 196]], { fill: shade(look.wood, -0.1), ...pen }); g.line(mast, { stroke: look.edge, thick: 15 }).line(mast, { stroke: mix(look.steel, look.cream, 0.4), thick: 11 }).line(mast.map((p) => add(p, [-2, 0])), { stroke: look.spark, thick: 2.4 });
  g.line([[[470, -128], [41, -760]], [[-424, -76], [40, -926]]], { stroke: look.edge, width: 1.3 });
  const sail = [...curve([[34, -166], [27, -560], [30, -908]]), ...curve([[30, -908], [-150, -700], [-300, -430], [-392, -190]]).slice(1), ...curve([[-392, -190], [-180, -158], [34, -166]]).slice(1)], jib = [...curve([[452, -150], [270, -420], [62, -724]]), ...curve([[62, -724], [120, -430], [96, -168]]).slice(1), ...curve([[96, -168], [270, -138], [452, -150]]).slice(1)];
  for (const [z, a, b] of [[jib, [90, -400], [330, -200]], [sail, [-300, -600], [40, -300]]]) { g.poly(z, { fill: g.linear(a, b, [[0, shade(look.cream, 0.4)], [0.55, look.cream], [1, shade(look.cream, -0.16)]]), ...pen }); g.with({ clip: z }, () => g.line(range(8, (i) => curve([[-420, -230 - i * 92], [-150, -214 - i * 96], [480, -250 - i * 84]], 6)), { stroke: shade(look.cream, -0.3), width: 1, alpha: 0.7 })); }
  g.line([[52, -160], [-396, -184]], { stroke: look.edge, thick: 13 }).line([[52, -160], [-396, -184]], { stroke: look.wood, thick: 9 });
  g.poly(hull, { fill: g.linear([0, -130], [0, 100], [[0, shade(c, 0.5)], [0.45, shade(c, 0.24)], [0.8, shade(c, -0.12)], [1, shade(c, -0.36)]]), ...pen }); g.with({ clip: hull }, () => { g.line(DECK.map((p) => add(p, [0, 26])), { stroke: look.clay, thick: 11 }).line(curve([[-430, 30], [-100, 52], [240, 46], [480, -20]]), { stroke: shade(c, -0.3), width: 1, alpha: 0.6 }).line(DECK.map((p) => add(p, [0, 52])), { stroke: look.spark, width: 2, alpha: 0.8 }); });
  g.line(DECK, { stroke: look.edge, thick: 11, cap: "round" }).line(DECK, { stroke: look.wood, thick: 7, cap: "round" });
  if (open > 0) g.poly(range(4, (i) => add(AT, [[-34, -14], [34, -14], [34, 14], [-34, 14]][i].map((v) => v * open))), { fill: shade(look.resin, -0.55), stroke: look.edge, width: 1.4 }); }
const swell = (x, k) => 74 + 46 * Math.sin((x + 120) / 250 + k) + 14 * Math.sin(x / 83 + k * 2);
function sea(g, look, view, k, dy, front) { const a = view[0] - 60, b = view[2] + 60, pts = range(90, (i) => { const x = lerp(a, b, i / 89); return [x, swell(x, k) + dy]; }), c = look.water; if (view[3] < -80) return;
  g.poly([...pts, [b, view[3] + 60], [a, view[3] + 60]], { fill: g.linear([0, dy], [0, dy + 560], [[0, alpha(shade(c, front ? 0.16 : 0.34), front ? 0.94 : 1)], [1, alpha(shade(c, front ? -0.34 : 0), 1)]]), stroke: look.edge, width: 1.5 }).line(pts.map((p) => add(p, [0, 7])), { stroke: look.spark, width: 3, alpha: 0.85 });
  g.line(range(16, (i) => { const x = lerp(a, b, (i + hash(i, 4)) / 16), y = 44 + 210 * hash(i, 5), l = 60 + 130 * hash(i, 6); return range(10, (j) => { const u = x + (j / 9) * l; return [u, swell(u, k) + dy + y]; }); }), { stroke: shade(c, 0.6), width: 1.5, alpha: 0.55 }); }

// ---- Pieces of it, close up, in units of their own
const K = 0.085, AT = [150, 4], T0 = -300, STEP = 46, TR = 13, TX = range(14, (k) => T0 + k * STEP), Y1 = -210, HT = 420;
const RUN = (() => { const e = TR + 1.5, out = [[-332, 12], [-318, 9]], turn = [[8, 8], [8, 76], [76, -66], [-66, 104]]; const along = (x, y0, y1, k) => { const n = Math.ceil(Math.abs(y1 - y0) / 7); for (let i = 1; i <= n; i++) out.push([x - 1.4 * hash(i, k), lerp(y0, y1, i / n)]); };
  turn.forEach(([y0, y1], k) => { out.push([TX[k] - e, y0]); along(TX[k] - e, y0, y1, k + 3); if (k < 3) out.push([TX[k], y1 + 1.5], [TX[k] + e, y1]); }); return out; })();
const CUTS = [8, 76, -66], LONG = length(RUN), reach = (k) => { const i = RUN.findIndex((p) => Math.abs(p[0] - TX[k]) < 0.1); return length(RUN.slice(0, i + 1)); }, PANE = crackPath([-332, 14], [334, -26], { seed: 4, rough: 26, step: 17 });
const flat = (p, i, l) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)]; return clamp(Math.abs(b[0] - a[0]) / (dist(a, b) || 1)); };
const tug = (g, look, k) => { if (k > 0) for (const x of [-190, 0, 190]) for (const e of [-1, 1]) force(g, look, { at: [x, e < 0 ? Y1 - 34 : Y1 + HT + 12], dir: [0, e], size: 0.95 * k, wide: 30 }); };
function piece(g, look) { const W = 640, h = 250, deep = 330; g.shadow([90, 138], 470, 20, 0.4); const rows = range(9, (j) => -h / 2 + 15 + j * 27.5);
  slab(g, look, { at: [-W / 2, -h / 2], size: [W, h, deep], kind: "resin", draw: () => { for (const y of rows) fiber(g, look, { a: [-W / 2 - 9, y + 13.7], b: [W / 2 + 9, y + 13.7], r: 8, back: 0.75 }); for (const y of rows) fiber(g, look, { a: [-W / 2 - 9, y], b: [W / 2 + 9, y], r: 10.5 }); },
    side: (S) => { for (let j = 0; j < 19; j++) for (let i = 0; i < 10; i++) { const y = -h / 2 + 8 + j * 13.4, z = (i + (j % 2 ? 0.8 : 0.32)) / 10.2; g.poly(range(16, (q) => S(z + (10.5 * Math.cos((q / 16) * TAU)) / deep, y + 10.5 * Math.sin((q / 16) * TAU) * 0.62)), { fill: mix(look.glass, look.spark, 0.35 * hash(i + j * 11, 2)), stroke: shade(look.resin, -0.62), width: 1 }); } } }); }
/** Two rods of glass, one of them window glass, on hangers of the same kind. One weight breaks the window glass; the thread takes 35 of them. k: 0 to 1 */
function weights(g, look, k) { const TOPY = -318, NECK = -196, FOOT = 292, TABLE = 318, r = 13, c = look.steel, brass = mix(look.copper, look.resin, 0.45), across = (x, w, d) => g.linear([x - w, 0], [x + w, 0], [[0, shade(d, -0.3)], [0.2, shade(d, 0.55)], [0.32, shade(d, 0.18)], [0.62, d], [0.9, shade(d, -0.48)], [1, shade(d, -0.3)]]), pen = { stroke: look.edge, width: 1.7, join: "round" };
  const rod = (x, pts) => { g.poly(pts, { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(look.glass, -0.42)], [0.2, look.spark], [0.36, look.glass], [0.66, mix(look.bottle, look.glass, 0.62)], [0.88, mix(look.bottle, look.glass, 0.8)], [1, shade(look.glass, -0.5)]]), ...pen }); }, disc = (x, y, i) => { g.rect(x - 84, y, 168, 13.4, { r: 3, fill: across(x, 84, shade(brass, 0.05 * spread(i, 8))), stroke: look.edge, width: 1.3 }); if (i % 2 === 0) g.rect(x - 7, y + 1.4, 14, 10.8, { fill: shade(brass, -0.62) }); }; // every other weight has its slot in front
  const hanger = (x) => { g.rect(x - 5, NECK, 10, FOOT - NECK, { fill: across(x, 5, c), stroke: look.edge, width: 1.3 }).rect(x - 20, NECK - 16, 40, 32, { r: 4, fill: across(x, 20, c), ...pen }); }, clamp1 = (x) => g.rect(x - 24, TOPY - 6, 48, 34, { r: 4, fill: across(x, 24, c), ...pen });
  g.rect(-620, TABLE, 1760, 240, { fill: g.linear([0, TABLE], [0, TABLE + 90], [[0, shade(look.wood, 0.3)], [0.2, look.wood], [1, shade(look.wood, -0.3)]]), stroke: look.edge, width: 1.8 }).line(range(3, (j) => range(29, (i) => [-600 + i * 62, TABLE + 16 + j * 17 + 4 * wobble(i / 3, j + 3)])), { stroke: shade(look.wood, -0.35), width: 0.9, alpha: 0.5 });
  const L = -178, R = 98, split = phase(k, 0.16, 0.3), t = clamp((k - 0.3) / 0.12), fall = (TABLE - FOOT - 13.4) * t * t, tip = -0.045 * smooth((t - 0.6) / 0.4), BREAK = [[-r, -262], [-6, -258], [-2, -266], [4, -254], [8, -259], [r, -250]];
  g.shadow([L, TABLE + 2], 110, 9, 0.35 + 0.35 * t).shadow([R, TABLE + 3], 120, 10, 0.4 * phase(k, 0.3, 0.9));
  g.with({ at: [L, FOOT + 13.4 + fall], rot: tip }, () => g.with({ at: [-L, -FOOT - 13.4] }, () => { hanger(L); rod(L, [...BREAK.map(([x, y]) => [L + x, y]), [L + r, NECK - 14], [L - r, NECK - 14]]); disc(L, FOOT, 0); }));
  rod(L, [[L - r, TOPY], [L + r, TOPY], ...[...BREAK].reverse().map(([x, y]) => [L + x, y])]); if (split > 0) { const q = BREAK.map(([x, y]) => [L + x, y]); g.line(q, { stroke: look.edge, thick: 5 * split }).line(q, { stroke: look.spark, thick: 2.8 * split }); }
  hanger(R); rod(R, [[R - r, TOPY], [R + r, TOPY], [R + r, NECK - 14], [R - r, NECK - 14]]); for (let i = 0; i < 35; i++) { const on = i === 0 ? 1 : phase(k, 0.26 + 0.42 * (i / 35), 0.26 + 0.42 * (i / 35) + 0.14); if (on > 0) g.with({ alpha: clamp(on * 5) }, () => disc(R + 1.6 * spread(i, 5) + 290 * (1 - on), FOOT - i * 13.6, i)); }
  for (const x of [L, R]) clamp1(x); g.rect(-620, TOPY - 70, 1760, 66, { fill: g.linear([0, TOPY - 70], [0, TOPY - 4], [[0, shade(c, 0.35)], [0.3, c], [1, shade(c, -0.45)]]), stroke: look.edge, width: 1.8 }); }
function pane(g, look, c, pull) { tug(g, look, pull); const apart = 14 * phase(c, 0.9, 1); slab(g, look, { at: [-330, Y1 - 0], size: [660, HT, 70], kind: "glass" }); if (c > 0.01) gash(g, look, upto(PANE, Math.min(1, c * 1.06)), { open: 7 + apart, taper: 80 * (1 - phase(c, 0.85, 1)) + 1, glow: 0.8 * (1 - phase(c, 0.8, 1)) }); }
function sheet(g, look, c, pull) { tug(g, look, pull); const run = c * LONG, D = DEEP.map((v) => v * 70); slab(g, look, { at: [-330, Y1], size: [660, HT, 70], kind: "resin", draw: () => { for (const x of TX) fiber(g, look, { a: [x + STEP / 2, Y1 - 9], b: [x + STEP / 2, Y1 + HT + 9], r: TR * 0.72, back: 0.8 });
      TX.forEach((x, k) => { const f = k < 3 ? clamp((run - reach(k)) / 26) : 0; fiber(g, look, { a: [x, Y1 - 9], b: [x, Y1 + HT + 9], r: TR, gaps: f > 0 ? [[CUTS[k] - Y1 + 9 - 5 * f, CUTS[k] - Y1 + 9 + 5 * f]] : [] }); }); } });
  for (const [z, o, r] of [[0.7, STEP / 2, 0.75], [0.3, 0, 1]]) for (const x of TX) if (x + o < 322) g.ellipse([x + o + D[0] * z, Y1 + D[1] * z], TR * r, TR * r * 0.42, { fill: mix(look.glass, look.spark, 0.3), stroke: shade(look.resin, -0.62), width: 1 });
  const p = upto(RUN, clamp(c)); if (c > 0.005) gash(g, look, p, { open: (q, i) => lerp(3.4, 12, flat(q, i, p)), taper: 46, glow: 0.5 }); }
// ---- A strip to pull on. Its threads lie at the angle a, and with cross at 1 half of them lie across the others
const SW = 330, SH = 150;
function strip(g, look, a, cross, pull, split) { const u = polar(1, -rad(a)), m = [-u[1], u[0]], box = [[-SW, -SH], [SW, -SH], [SW, SH], [-SW, SH]], c = look.resin;
  const zig = a < 5 || cross > 0.5 ? range(15, (i) => [38 * spread(i, 7) * (cross > 0.5 ? 0.8 : 1), SH - (i / 14) * 2 * SH]) : (() => { const e = Math.tan(rad(Math.min(88, a))); const x1 = SH / e; return x1 > SW * 0.96 ? [[-SW * 0.7, SH], [-SW * 0.7 + 0.01, SW * 0.7 * e], [SW * 0.7, -SW * 0.7 * e], [SW * 0.7, -SH]].map(([x, y]) => [x, clamp(y, -SH, SH)]) : range(12, (i) => { const y = SH - (i / 11) * 2 * SH; return [-y / e, y]; }).reverse().reverse(); })();
  for (const s of split > 0 ? [-1, 1] : [0]) { const half = s === 0 ? box : s < 0 ? [[-SW, -SH], [-SW, SH], ...zig, ] : [[SW, -SH], [SW, SH], ...zig];  const go = [s * 62 * split, s * 10 * split];
    g.with({ at: go }, () => { g.poly(half.map((p) => add(p, [7, 9])), { fill: look.shadow, alpha: 0.4 }).poly(half, { fill: g.linear([0, -SH], [0, SH], [[0, shade(c, 0.12)], [1, shade(c, -0.16)]]) });
      g.with({ clip: half }, () => { const set = (v, w, r, back, gap) => { for (let i = -22; i <= 22; i++) { const p = [w[0] * i * gap, w[1] * i * gap]; fiber(g, look, { a: add(p, v, -430), b: add(p, v, 430), r, back }); } }; if (cross > 0.02) set(m, u, 7.5 * cross, 0.35, 34); set(u, m, 9.5, 0, lerp(24, 34, cross)); });
      g.poly(half, { stroke: look.edge, width: 1.9, join: "round" }); if (split > 0.01) g.line(zig, { stroke: look.edge, thick: 9 * split + 3 }).line(zig, { stroke: look.spark, thick: 6.5 * split + 1 }); }); }
  for (const s of [-1, 1]) { const x = s * (SW + 62 * split); g.rect(x - (s < 0 ? 26 : 34), -SH - 22, 60, SH * 2 + 44, { r: 6, fill: g.linear([x - 30, 0], [x + 30, 0], [[0, shade(look.steel, 0.3)], [0.4, look.steel], [1, shade(look.steel, -0.42)]]), stroke: look.edge, width: 1.8 }); for (const y of [-SH + 8, SH - 8]) g.circle([x + s * 4, y], 11, { fill: shade(look.steel, 0.35), stroke: look.edge, width: 1.3 }).line([[x + s * 4 - 7, y + 4], [x + s * 4 + 7, y - 4]], { stroke: look.edge, width: 2 }); if (pull > 0.01) force(g, look, { at: [x + s * 40, 0], dir: [s, 0], size: 1.9 * pull, wide: 30 }); } }

const near = (x, y, w, h) => [AT[0] + x * K, AT[1] + y * K, w * K, h * K], STILL = { pitch: 0, dip: 6.02, wave: 2.5, plug: 1 }; // the boat lies level, its hole exactly at AT
export default {
  ask: "How can a boat be made of glass?",
  opening: { pitch: 0, dip: 0, wave: 0, spray: 0, plug: 0, scene: 0, load: 0, glass: 0, crack: 0, pull: 0, a: 0, cross: 0 },
  frame: [-620, -700, 1240, 1010], tall: [-520, -960, 1040, 1350],
  title: { set: { pitch: -17, dip: -70, wave: 0.7, spray: 0.35 }, frame: [-500, -850, 1800, 1126], tall: [-520, -960, 1040, 1500], room: [0, 0, 1, 1], tallRoom: [0, 0.02, 1, 0.84], at: "r" },
  beats: [
    { say: "A small boat drops off a wave and slams into the next one. Its hull is thinner than your finger, and it is made of glass and glue.", set: { pitch: 9, dip: 26, wave: 2.5, spray: 1 }, frame: [-560, -560, 1130, 860], tall: [-520, -900, 1040, 1350], at: "l" },
    { say: "Cut a piece out of it. Threads of glass, thinner than a hair, lie side by side in hard glue. (They are drawn far too thick.)", set: { ...STILL }, frame: near(-420, -300, 1010, 560), tall: near(-340, -320, 760, 700), at: "tl" },
    { say: "A thread of glass\nis about 35 times\nas strong as\nwindow glass.", size: "l", set: { ...STILL, scene: 1, load: 1 }, frame: near(-345, -466, 600, 856), tall: near(-330, -372, 610, 770), at: "r" },
    { say: "Cracks are what break glass, and a thread is too thin to hide a long one. In a sheet of glass, a single crack runs from edge to edge.", set: { ...STILL, scene: 2, load: 1, pull: 1, glass: 1 }, frame: near(-420, -370, 850, 720), tall: near(-370, -380, 780, 800), at: "l" },
    { say: "Here the crack breaks one thread and comes to the next. The glue beside it gives way first, so the crack turns and runs along the thread.", set: { ...STILL, scene: 3, pull: 1, glass: 1, crack: 0.27 }, frame: near(-350, -62, 190, 168), tall: near(-336, -110, 170, 250), at: "l" },
    { say: "It has to turn aside at every thread, and each time it loses some of its push. The third turn stops it.", set: { ...STILL, scene: 3, pull: 1, glass: 1, crack: 1 }, frame: near(-420, -370, 850, 720), tall: near(-370, -380, 780, 800), at: "bl" },
    { say: "A crack can't run far in this hull. Every thread has to be broken by itself, so glass can take the blow of a wave.", set: { pitch: -8, dip: -10, wave: 4.4, spray: 0.6, scene: 3, load: 1, glass: 1, crack: 1, pull: 1 }, frame: [-540, -560, 1060, 900], tall: [-520, -960, 1040, 1350], at: "r" },
  ],
  play: { say: "Turn the threads and pull again.\nFind the way that holds the least, then lay half of them across.", set: { pitch: 0, dip: 37.17, spray: 0, wave: 4.4, plug: 1, scene: 4, a: 12 }, frame: near(-480, -290, 960, 520), tall: near(-440, -380, 880, 760), at: "tc" },
  handles: [{ key: "a", min: 0, max: 90, label: "Angle between the threads and the pull, in degrees", value: (s) => `The threads lie at ${Math.round(s.a)} degrees to the pull. A strip as thick as a finger holds ${say(s.a, s.cross)}`, from: 8, at: (s) => polar(118 * K, -rad(s.a), AT) }],
  buttons: [{ name: "tug", label: "Pull until it breaks", from: 8, lasts: 3, says: (s) => `The strip breaks at ${say(s.a, s.cross)}` }, { name: "cross", label: "Lay half across", from: 8, lasts: 0.8, set: { cross: 1 }, says: "Half of the threads now lie across the others" }, { name: "same", label: "Lay all one way", from: 8, lasts: 0.8, set: { cross: 0 }, says: "All of the threads lie side by side again" }],
  draw(g, s, env) {
    const { look, view } = env, wide = view[2] - view[0], hole = add(turn(AT, rad(s.pitch)), [0, swell(0, s.wave) - 74 + s.dip]), since = env.since?.tug ?? Infinity, going = env.hands && since < 1e5;
    if (wide > 150) { sea(g, look, view, s.wave + 0.9, -56, false); g.with({ at: [0, swell(0, s.wave) - 74 + s.dip], rot: rad(s.pitch) }, () => boat(g, look, clamp(s.plug * 4)));
      const bow = [430, swell(430, s.wave) + s.dip * 0.4]; if (s.spray > 0) for (let i = 0; i < 190; i++) { const a = -Math.PI * (0.08 + 0.7 * hash(i, 1)), d = (40 + 370 * hash(i, 2) ** 1.3) * s.spray, r = (2 + 7.5 * hash(i, 3) ** 2.4) * (0.5 + 0.5 * s.spray), p = [bow[0] + d * Math.cos(a) * 0.95, bow[1] + 14 + d * Math.sin(a) + 90 * (d / 330) ** 2]; g.ellipse(p, r * 1.9, r, { fill: mix(look.glass, look.spark, 0.2 + 0.7 * hash(i, 5)), stroke: shade(look.water, -0.2), width: 0.8 }, a + 0.5 * (d / 330)); }
      sea(g, look, view, s.wave, 44, true); }
    if (s.plug > 0) { const w = wide / K, seen = clamp(s.plug * 2.2 - 0.1); g.with({ alpha: 1 - phase(wide, 190, 300) }, () => { g.flood(look.ground, { alpha: 1 - phase(wide, 152, 215) }); g.with({ at: hole, rot: rad(s.pitch), scale: K * lerp(0.25, 1, seen) }, () => { for (let i = 0; i <= 4; i++) { const off = i === 4 && s.a > 0 ? 0 : i - s.scene; if (Math.abs(off) > 0.98 || (s.scene > 3.01 && s.scene < 3.99 && i === 3 && s.a > 0)) continue; g.with({ at: [off * (Math.max(1.25 * w, off < 0 ? 900 : 720) + (i === 1 ? 760 : 0)), 0] }, () => {
        if (i === 0) piece(g, look); if (i === 1) weights(g, look, s.load); if (i === 2) pane(g, look, phase(s.glass, 0.45, 1), s.pull); if (i === 3) sheet(g, look, s.crack, s.pull);
        if (i === 4) { const most = tons(bears(s.a, s.cross)) / 10.2, f = going ? clamp(since / 2.3) : 0, split = going ? smooth((since - 2.3) / 0.5) : 0; strip(g, look, s.a, s.cross, going ? Math.min(1, f) * most * (1 - split) : 0, split); if (env.hands) g.label(going && since > 2.3 ? `It broke at ${say(s.a, s.cross)}` : going ? `${(tons(bears(s.a, s.cross)) * f).toFixed(1)} metric tons` : `${Math.round(s.a)}°`, [0, SH + 62], { size: 24, serif: true }); } }); } }); }); }
  },
  notes: {
    answer: "Glass breaks because cracks run through it. Drawn into threads thinner than a hair, it has almost no cracks and is about 35 times as strong. Set in glue, thousands of threads share the load, and a crack has to turn aside at each one. Two materials working together like this are a composite.",
    meet: [
      ["The first one", "Ray Greene, a boat builder in Ohio, made a sailboat of glass threads and a new glue, polyester resin, in 1942. It is usually called the first of its kind."],
      ["Mud bricks", "Straw in dried mud does the same job. It is one of the oldest composites there is."],
      ["Wood", "A tree is a composite too: stiff fibers in a natural glue. It splits easily along the grain, where only the glue holds."],
      ["Racing bikes", "They use threads of carbon in place of glass. They are lighter and stretch less."],
    ],
    number: ["35×", "A glass thread bears about 35 times as much pull as window glass of the same thickness."],
    about: { name: "Composite material", wiki: "https://en.wikipedia.org/wiki/Composite_material" }, see: ["materials/crack", "water/hull", "joinery/grain", "textiles/plain-weave"],
  },
};
