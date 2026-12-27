import { clamp, hash, lerp, mod, part, phase, polar, rad, range, smooth, spread, TAU, through } from "../../engine/math.mjs";
import { mix, shade, wavelength } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { NM, PAINT, at, brush, paint, seen, sheet } from "./parts.mjs";

// The red half sends back the spectrum of real red paint. Its opposite sends back exactly what is missing: at every wavelength the two add up to FLAT.
const FLAT = 0.75, RED = PAINT.red, OPP = RED.map((v) => FLAT - v), memo = new Map();
const once = (key, f) => { if (!memo.has(key)) { if (memo.size > 6000) memo.clear(); memo.set(key, f()); } return memo.get(key); };
// The painted wheel: any hue, and half a turn further on the hue that has all the light it lacks.
const hueOf = (h) => { h = mod(Math.round(h), 360); return once("s" + h, () => NM.map((n) => 0.375 + (0.33 * Math.tanh(1.1 * Math.cos(((clamp((n - 430) / 220) * 250 - h) * Math.PI) / 180))) / Math.tanh(1.1))); };
const hueColor = (h) => once("c" + mod(Math.round(h), 360), () => seen(hueOf(h)));
/** Light from two surfaces, added over time: f of the first, the rest of the second. */
const share = (p, q, key, f) => { const k = Math.round(f * 40) / 40; return once(key + k, () => seen(q.map((v, i) => lerp(v, p[i], k)))); };
// Real paints: this red, and a blue green mixed from blue, yellow and white. Thirteen and seven parts are the ones that cancel the red.
const GREENISH = paint({ blue: 13, yellow: 7, white: 140 }), TEAL = seen(GREENISH), ORANGE = seen(paint({ red: 3, yellow: 6, white: 3 }));
const even = (t) => (t < 0.5 ? 0.5 * (2 * t) ** 1.7 : t);
const POT = Math.log(15 / 175) / Math.log(0.5), smear = (t) => once("m" + Math.round(t * 60), () => { const r = (1 - Math.round(t * 60) / 60) ** POT; return seen(paint([[RED, r], [GREENISH, 1 - r]])); });

const R = 150, RIM = 144, FOOT = 60, LEAN = 21.8, H = 190, X1 = 1750, X2 = 3400, X3 = 4970, PITCH = 62, IN = 196, OUT = 282;
const PX = X1 + 1500, FX = X2 + 750; // on a phone the paint and the fish stand closer to the wheel, so that no move crosses an empty page
const V = 34 / 4.3, speed = (t) => V * Math.min(part(t, 0, 0.8), 1 - part(t, 3.4, 6)), turned = (t) => (t <= 0 || t >= 6 ? 0 : V * (t < 0.8 ? (t * t) / 1.6 : t < 3.4 ? t - 0.4 : 3 + (t - 3.4) - (t - 3.4) ** 2 / 5.2));
const SHEEN = [[0.36, 0.05, 0.13], [0.36, 0.03, 0.13], [0.36, 0.014, 0.15], [0.86, 0.035, 0.09], [0.86, 0.016, 0.1]];
const ringPoint = (h, r) => { const a = ((90 - h) * Math.PI) / 180, p = (PITCH * Math.PI) / 180; return [X3 + r * Math.cos(a), -r * Math.sin(a) * Math.sin(p) - 10 * Math.cos(p)]; };
const hueAt = (p) => { const k = (PITCH * Math.PI) / 180; return mod(90 - (Math.atan2(-(p[1] + 10 * Math.cos(k)) / Math.sin(k), p[0] - X3) * 180) / Math.PI, 360); };

// The top spins below the paint on a wide page and to the left of it on a phone, so that it never leaves through the words.
const home = (tall) => (tall ? [PX - 520, 0] : [X1 + 175, 660]), wide = (x, y, w, h) => [x + home(false)[0], y + home(false)[1], w, h], long = (x, y, w, h) => [x + home(true)[0], y + home(true)[1], w, h];
const NAMES = ["blue", "bright blue", "sky blue", "sky blue", "turquoise", "turquoise", "blue green", "mint green", "light green", "light green", "yellow green", "lime", "yellow", "golden yellow", "amber", "orange", "orange", "coral red", "pink", "magenta", "magenta", "purple", "violet", "indigo"], named = (h) => NAMES[mod(Math.round(h / 15), 24)];
const apart = (s) => { const d = Math.abs(mod(s.off, 360) - 180); return d < 8 ? "They are opposites, and spinning them leaves gray" : `They are ${Math.round(180 - d)} degrees apart, and spinning them leaves ${d < 40 ? "a trace of color" : "a clear color"}`; };
export default {
  ask: "Why do opposite colors turn gray when you mix them?",
  live: true, still: 0,
  opening: { turn: 0.86, blur: 0, lean: LEAN, pitch: 36, open: 0, join: 0, sweep: 0, hue: 0, off: 180 },
  frame: wide(-190, -205, 380, 300), tall: long(-170, -250, 340, 400),
  title: { set: {}, frame: wide(-214, -166, 382, 212), tall: long(-164, -205, 264, 340), at: "bl" },
  beats: [
    { say: "Spin a top painted half red and half blue green.", at: "l", set: { turn: 2.2, blur: 0.3, lean: 5, pitch: 30 }, frame: wide(-190, -215, 380, 290), tall: long(-168, -250, 336, 380) },
    { say: "Both colors are gone.", size: "l", at: "tl", set: { turn: 4.4, blur: 1, lean: 0, pitch: 40 }, frame: wide(-96, -150, 250, 130), tall: long(-110, -190, 210, 260) },
    { say: "Cut the top in two and look at the light each half sends back. Red returns the red end of the rainbow. Blue green returns what red leaves out.", at: "l", set: { turn: 4.75, lean: 0, pitch: 90, open: 1 }, frame: wide(-165, -285, 330, 570), tall: long(-176, -300, 352, 600) },
    { say: "These two fit like teeth, with no gap left. Together they return every color of light in about equal parts, and your eye calls that gray.", at: "l", set: { turn: 4.75, lean: 0, pitch: 90, open: 1, join: 1 }, frame: wide(-152, -128, 304, 256), tall: long(-120, -170, 240, 340) },
    { say: "Two wet paints like these do it too. Drag red into blue green, and it passes through gray on the way.", at: "bl", set: { turn: 4.75, lean: 0, pitch: 90, open: 1, join: 1, sweep: 1 }, frame: [X1 - 400, -330, 1000, 470], tall: [PX - 172, -142, 374, 716] },
    { say: "Keep the two colors apart and the reverse happens. These fish are cut from the same red paper, and the one on blue green looks redder.", at: "bl", set: { turn: 4.75, lean: 0, pitch: 90, open: 1, join: 1, sweep: 1 }, frame: [X2 - 640, -305, 1280, 612], room: [0.02, 0.085, 0.98, 0.71], tall: [FX - 325, -625, 650, 1250] },
    { say: "This red and this blue green each send back the light the other is missing. Together they leave no color out, and your eye sees gray. Side by side they differ as much as two colors can, so each looks stronger.", at: "r", set: { turn: 4.75, lean: 0, pitch: 90, open: 1, join: 1, sweep: 1 }, frame: [X2 + 318, -205, 340, 390], tall: [FX - 90, 90, 330, 430] },
  ],
  play: { say: "Turn the wheel to any two opposites and spin them. Then pull one away from its opposite, spin again, and some color stays.", at: "l", set: { lean: LEAN, pitch: PITCH, sweep: 1 }, frame: [X3 - 310, -318, 620, 630], tall: [X3 - 312, -320, 624, 660] },
  handles: [
    { key: "hue", min: 0, max: 360, label: "First color, in degrees around the wheel", from: 8, value: (s) => `${named(s.hue)} with ${named(s.hue + s.off)}. ${apart(s)}`, at: (s) => ringPoint(s.hue, 262), drag: hueAt },
    { key: "off", min: 30, max: 330, label: "Second color, in degrees from the first", from: 8, value: (s) => `${named(s.hue + s.off)} with ${named(s.hue)}. ${apart(s)}`, at: (s) => ringPoint(s.hue + s.off, 262), drag: (p, s) => mod(hueAt(p) - s.hue, 360) },
  ],
  buttons: [{ name: "spin", label: "Spin", from: 8, lasts: 6, calm: 2.4 }],
  draw(g, s, env) {
    const { look, view: [x0, , x1, y1] } = env, sees = (a, b) => x1 > a && x0 < b, C = home(env.tall);
    if (sees(C[0] - 320, C[0] + 320) && y1 > C[1] - 330) {
      const flat = phase(s.open, 0, 0.45), split = phase(s.open, 0.45, 0.78), grow = phase(s.open, 0.66, 1), pitch = lerp(s.pitch, 90, flat);
      if (split <= 0) top(g, look, { at: C, pitch, lean: s.lean * (1 - flat), turn: lerp(s.turn, 4.75, flat), blur: s.blur * (1 - flat), p: RED, q: OPP, key: "r" });
      else g.with({ at: C }, () => halves(g, look, split, grow, smooth(s.join)));
    }
    if (s.sweep > 0 && (env.tall ? sees(PX - 300, PX + 900) : sees(X1 - 1000, X1 + 900))) { // on a phone the same stroke runs down the page
      if (env.tall) g.with({ at: [PX, 40], rot: rad(86) }, () => g.with({ at: [-X1, 0] }, () => drag(g, look, s.sweep, [-130, 280], [8, -7]))); else drag(g, look, s.sweep, [-330, 250], [4, 8]);
    }
    if (env.tall ? sees(FX - 340, FX + 340) : sees(X2 - 700, X2 + 700)) fishes(g, look, env.tall);
    if (sees(X3 - 330, X3 + 330)) {
      const t = env.since.spin ?? Infinity, on = env.hands && t < 6, v = on ? speed(t) : 0, h2 = s.hue + s.off, p = hueOf(s.hue), q = hueOf(h2);
      table(g, look, s.hue, h2);
      top(g, look, { at: [X3, -4], pitch: PITCH, lean: LEAN * (1 - smooth(clamp(v / 2.6))), dir: on ? -360 * smooth(part(t, 4.7, 6)) : 0, turn: (90 - s.hue) / 360 - (on ? turned(t) : 0), blur: clamp(v * 0.13), p, q, key: `${mod(Math.round(s.hue), 360)},${mod(Math.round(h2), 360)},` });
    }
  },
  notes: {
    answer: "Two colors are opposites, or complementary, when their light, mixed in the right amounts, gives your eye the same signal as gray. This red and blue green do it by sharing out the rainbow: each sends back what the other is missing. Other pairs leave gaps and still look gray. Set them side by side and they differ as much as two colors can, so both look stronger.",
    meet: [["Painting", "Vincent van Gogh wrote that he painted The Night Café in red and green to express terrible human passions. The two are near opposites, so each makes the other louder."], ["The sea", "Life jackets and rescue rafts are orange because orange is close to the opposite of blue water."], ["Purple shampoo", "It leaves a trace of violet on blond or gray hair, which cancels the yellow."], ["Skin", "A green cream under makeup hides a red patch by turning it a neutral shade."]],
    number: ["180°", "On a color wheel, opposites sit half a turn apart. The line between them passes through gray at the center."],
    wrong: ["Two bright colors mix into an even brighter one.", "The closer two colors are to being opposites, the duller their mixture. The brightest mixtures come from close neighbors on the wheel."],
    about: { name: "Complementary colors", wiki: "https://en.wikipedia.org/wiki/Complementary_colors" }, see: ["optics/afterimage", "optics/cone-cells", "optics/dispersion"],
  },
};

/** The top: turned wood with a painted face. turn is where the middle of the first half points, in turns. blur is how much of a turn goes by in one look. */
function top(g, look, { at: c, pitch, lean, dir = 0, turn, blur, p, q, key }) {
  const wood = look.wood, pale = mix(look.wood, look.cream, 0.6), rot = [["x", lean], ["z", dir]], [ca, sa, cd, sd] = [Math.cos(lean * TAU / 360), Math.sin(lean * TAU / 360), Math.cos(dir * TAU / 360), Math.sin(dir * TAU / 360)];
  const put = ([x, y, z]) => { const y1 = y * ca - z * sa, z1 = y * sa + z * ca; return [x * cd - y1 * sd, x * sd + y1 * cd, z1]; };
  const low = space(g, { yaw: 0, pitch, at: c }), sun = Math.sin(pitch * TAU / 360), hub = put([0, 0, FOOT]), foot = low.p([hub[0], hub[1], 0]);
  g.shadow([foot[0] + 14, foot[1] + 6], R * 1.02, Math.max(14, R * 0.98 * sun), 0.34);
  if (lean > 0.5) { const e = put([0, -R, FOOT]), k = low.p([e[0], e[1], 0]); g.shadow(k, 60, 9, 0.4 * clamp(lean / LEAN)); }
  low.lathe({ profile: [[0.4, 0], [4, 5], [9, 22], [13, 44], [15, FOOT]], color: wood, turn: rot, gloss: 0.4, layer: 0 }).lathe({ profile: [[0.1, FOOT], [R - 4, FOOT], [R, FOOT + 4], [R, FOOT + 10], [R - 4, FOOT + 14], [0.1, FOOT + 14]], n: 90, color: pale, turn: rot, layer: 1, edge: null }).done();
  const face = (r, u) => low.p(put([r * Math.cos(u * TAU), r * Math.sin(u * TAU), FOOT + 14])), hoop = (r) => range(97, (i) => face(r, i / 96)), sum = (x) => Math.floor(x) * 0.5 + Math.min(0.5, x - Math.floor(x));
  g.poly(hoop(R - 2), { fill: shade(pale, 0.12), stroke: look.edge, width: 1.2 });
  const local = turn - dir / 360;
  if (blur < 0.012) { g.poly(range(49, (i) => face(RIM, local - 0.25 + i / 96)), { fill: share(p, q, key, 1) }).poly(range(49, (i) => face(RIM, local + 0.25 + i / 96)), { fill: share(p, q, key, 0) }); g.line([face(RIM, local + 0.25), face(RIM, local - 0.25)], { stroke: look.edge, width: 0.8, alpha: 0.6 }); }
  else for (let i = 0; i < 96; i++) { const x = (i + 0.5) / 96, f = share(p, q, key, (sum(x + blur) - sum(x)) / blur), u = local - 0.25 + i / 96; g.poly([face(0, 0), face(RIM, u), face(RIM, u + 0.5 / 96), face(RIM, u + 1 / 96)], { fill: f, stroke: f, width: 0.9 }); }
  // turned grooves, and the light on wet lacquer. The light stays where it is while the top goes round
  g.line([0.28, 0.3, 0.62, 0.94].map((k) => hoop(RIM * k)), { stroke: look.edge, width: 0.7, alpha: 0.26 });
  for (const [m, w, a] of SHEEN) g.poly([face(20, m), face(RIM, m - w), ...range(5, (i) => face(RIM, m - w + (w * i) / 2)), face(RIM, m + w)], { fill: look.cream, alpha: a });
  g.poly(hoop(RIM), { stroke: look.edge, width: 0.9 });
  const mid = face(0, 0), tip = low.p(put([0, 0, FOOT + 40])); g.poly(range(40, (i) => { const u = (i / 40) * TAU, k = Math.max(0.35, sun); return [mid[0] + 9 + 24 * Math.cos(u) + (mid[0] - tip[0]) * 0.1, mid[1] + 5 + 24 * k * Math.sin(u)]; }), { fill: look.edge, alpha: 0.2 });
  const up = space(g, { yaw: 0, pitch, at: c }); up.lathe({ profile: [[19, FOOT + 13], [18.5, FOOT + 17], [15.5, FOOT + 21], [0.1, FOOT + 24]], color: wood, turn: rot, gloss: 0.45, creases: [], layer: 0 }).lathe({ profile: [[12.5, FOOT + 22], [10.2, FOOT + 27], [8.6, FOOT + 36], [8, FOOT + 48], [9, FOOT + 60], [12, FOOT + 69], [14.5, FOOT + 78], [14.5, FOOT + 86], [11, FOOT + 93], [5, FOOT + 97], [0.1, FOOT + 98]], color: wood, turn: rot, gloss: 0.45, creases: [], layer: 1 }).done();
}
/** The top seen from above, sawn in two, with the light of each half standing on its cut edge. */
function halves(g, look, split, grow, join) {
  const y = split * (H / 2 + lerp(46, 0, join)), pale = shade(mix(look.wood, look.cream, 0.6), 0.12), n = 30, w = (2 * RIM) / n;
  if (split < 1) g.shadow([14, 6], R * 1.02, R * 0.98, 0.34 * (1 - split));
  for (const [side, color, S] of [[1, seen(RED), RED], [-1, seen(OPP), OPP]]) {
    const half = (r) => range(61, (i) => { const u = (i / 60) * Math.PI; return [r * Math.cos(u), side * (y + r * Math.sin(u))]; });
    g.poly(half(R).map(([a, b]) => [a + 5, b + 7]), { fill: look.shadow, alpha: 0.28 * split }).poly(half(R), { fill: pale, stroke: look.edge, width: 1.3 }).poly(half(RIM), { fill: color, stroke: look.edge, width: 0.9 });
    g.line([0.28, 0.3, 0.62, 0.94].map((k) => half(RIM * k)), { stroke: look.edge, width: 0.7, alpha: 0.26 });
    for (const [m, w, a] of SHEEN) if ((m < 0.5) === (side < 0)) g.poly([[20 * Math.cos(m * TAU), side * y - 20 * Math.sin(m * TAU)], ...range(5, (i) => { const u = (m - w + (w * i) / 2) * TAU; return [RIM * Math.cos(u), side * y - RIM * Math.sin(u)]; })], { fill: look.cream, alpha: a });
    g.poly(half(20), { fill: shade(look.wood, -0.1), stroke: look.edge, width: 1 }).poly(half(13), { fill: shade(look.wood, 0.14), stroke: look.edge, width: 0.8 });
    if (grow > 0) for (let i = 0; i < n; i++) {
      const nm = 400 + (i + 0.5) * 10, v = (at(S, nm) / FLAT) * H * phase(grow, (i / n) * 0.5, 0.5 + (i / n) * 0.5), c = wavelength(nm), x = -RIM + i * w, y0 = side * y, y1 = side * (y - v), a = Math.min(y0, y1), h = Math.abs(y1 - y0); if (h < 0.3) continue;
      g.rect(x + 0.4, a, w - 0.8, h, { fill: c }).rect(x + 0.4, a, (w - 0.8) * 0.28, h, { fill: shade(c, 0.32), alpha: 0.55 }).rect(x + 0.4, a, w - 0.8, h, { stroke: look.edge, width: 0.8 });
      g.rect(x + 0.4, side > 0 ? y1 : y1 - 2.4, w - 0.8, Math.min(2.4, h), { fill: color, stroke: look.edge, width: 0.7 });
    }
  }
}
/** One wide stroke from red to blue green. Every color on the way is worked out as real paint. blend is where the red starts to turn and where it has turned, drop is where the shadow falls. */
function drag(g, look, sweep, blend, drop) {
  const a = X1 + blend[0], b = X1 + blend[1], W = 168, end = lerp(X1 - 960, X1 + 330, smooth(sweep)), n = 58, y = (x) => 26 * Math.sin((x - X1) / 330) + 10;
  const from = X1 - 880, stops = (k) => range(21, (i) => [i / 20, shade(smear(even(i / 20)), k)]);
  if (end - from < 110) return;
  g.line(range(40, (i) => { const x = lerp(from + 60, end - 74, i / 39); return [x + drop[0], y(x) + drop[1]]; }), { stroke: look.shadow, thick: W * 0.98, alpha: 0.16, cap: "butt" });
  for (let j = 0; j < n; j++) { const k = (j * 23) % n, o = ((k + 0.5) / n - 0.5) * W, tone = 0.1 * spread(k, 3) + (o < 0 ? 0.05 : -0.05), stop = end - 34 * (1 - Math.sqrt(1 - (o / W / 0.52) ** 2)) - 46 * hash(k, 5) ** 2; if (stop < from + 5) continue;
    const pts = range(36, (i) => { const x = lerp(from, stop, i / 35); return [x + (i ? 0 : 40 * hash(k, 15) + 30 * (o / W * 2) ** 2), y(x) + o * (1 + 0.012 * Math.sin(x * 0.02 + k))]; }); g.line(pts, { stroke: g.linear([a, 0], [b, 0], stops(tone)), thick: (W / n) * 2, cap: "round" });
    if (hash(k, 9) > 0.6) g.line(pts, { stroke: g.linear([a, 0], [b, 0], stops(0.34)), width: 0.9, alpha: 0.45 }); if (hash(k, 11) > 0.72) g.line(pts, { stroke: g.linear([a, 0], [b, 0], stops(-0.36)), width: 0.9, alpha: 0.5 }); }
  brush(g, look, { tip: [end + 22, y(end) + 46], angle: 26, load: smear(even(clamp((end - a) / (b - a)))), full: 1, press: 0.7, drag: 1, scale: 1.75 });
}
const BODY = through([[196, 4], [150, -48], [62, -84], [-34, -62], [-104, -20], [-160, -66], [-228, -98], [-206, -34], [-186, 4], [-208, 44], [-226, 106], [-156, 72], [-102, 26], [-26, 70], [66, 84], [150, 54]], 9, true), FIN = through([[84, -70], [44, -128], [-40, -132], [-14, -96], [-26, -52]], 8, true), BELLY = through([[40, 66], [6, 116], [-44, 122], [-20, 60]], 8, true);
/** The same fish twice, cut from one red paper, on two sheets. */
function fishes(g, look, tall) {
  for (const [i, x, y, color] of tall ? [[0, FX, -312, ORANGE], [1, FX, 312, TEAL]] : [[0, X2 - 322, 0, ORANGE], [1, X2 + 322, 0, TEAL]]) {
    sheet(g, look, { at: [x, y], w: 620, h: 600, color, rot: i ? 0.8 : -0.9, lift: 6, fibers: 0 });
    g.with({ at: [x, y], rot: i ? -0.06 : 0.05 }, () => {
      for (const [dx, a] of [[9, 0.12], [6, 0.16], [3, 0.2]]) for (const p of [FIN, BELLY, BODY]) g.poly(p.map(([a, b]) => [a + dx, b + dx * 1.3]), { fill: look.shadow, alpha: a });
      const red = { fill: look.red }; g.poly(FIN, red).poly(BELLY, red).poly(BODY, red);
      // what the scissors took out shows the sheet below
      const bite = (cx, cy, r, w, a, b) => g.poly([...range(15, (k) => polar(r, lerp(a, b, k / 14), [cx, cy])), ...range(15, (k) => polar(r, lerp(b, a, k / 14), [cx + w * Math.sin((k / 14) * Math.PI), cy]))], { fill: color });
      g.circle([148, -12], 11, { fill: color }); bite(66, 0, 44, 11, -0.95, 0.95);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - (r % 2); k++) bite(38 - r * 44, (k - (2 - (r % 2)) / 2) * 38, 19, 8, -1.05, 1.05);
      for (const [u, v] of [[-26, -58], [0, 0], [22, 62]]) g.poly([[-150, u * 0.42], [-196, v * 0.92 - 3.4], [-192, v * 0.92 + 3.4]], { fill: color });
      for (const k of [0, 1, 2]) g.poly([[34 - k * 22, -92], [16 - k * 23, -119], [11 - k * 23, -117]], { fill: color });
    });
  }
}
/** The wheel of painted tiles round the top, with the two colors in use drawn out of it. */
function table(g, look, h1, h2) {
  const w = space(g, { yaw: 0, pitch: PITCH, at: [X3, 0] }), pale = mix(look.wood, look.cream, 0.6);
  g.shadow([X3 + 10, 16], 316, 288, 0.4); w.cylinder({ at: [0, 0, 0], r: 298, h: 10, color: pale }).done();
  const ring = (r, z = 10) => range(97, (i) => w.p([r * Math.cos((i / 96) * TAU), r * Math.sin((i / 96) * TAU), z])), tile = (h, a, b, d, z) => { const u = (k) => ((90 - h + k * d) * TAU) / 360, e = range(7, (i) => u(1 - i / 3)); return [...e.map((k) => w.p([b * Math.cos(k), b * Math.sin(k), z])), ...e.reverse().map((k) => w.p([a * Math.cos(k), a * Math.sin(k), z]))]; };
  g.poly(ring(IN - 8), { fill: shade(pale, -0.12), stroke: look.edge, width: 1 }).line([60, 105, 150, 178].map((r) => ring(r)), { stroke: look.edge, width: 0.6, alpha: 0.16 });
  for (let i = 0; i < 24; i++) g.poly(tile(i * 15, IN, OUT, 6.7, 10), { fill: hueColor(i * 15), stroke: look.edge, width: 0.9 });
  for (const h of [h1, h2]) { const c = hueColor(h), low = tile(h, IN - 8, OUT + 22, 9.5, 10), up = tile(h, IN - 8, OUT + 22, 9.5, 20); g.poly(low.map(([a, b]) => [a + 5, b + 7]), { fill: look.edge, alpha: 0.3 }); g.poly(low, { fill: shade(c, -0.45), stroke: look.edge, width: 1.1 }).poly(up, { fill: c, stroke: look.edge, width: 1.3 }).line(up.slice(0, 7), { stroke: shade(c, 0.5), width: 1.4, alpha: 0.7 }); }
}
