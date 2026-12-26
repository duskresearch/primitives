import { cubic, lerp, phase, polar, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { INK, NM, ink, seen } from "./parts.mjs";

// A print of a scarlet macaw in three clear inks. Each ink has its own film. Laid on top of each other they multiply, as real inks do.
const PW = 520, PH = 640, THICK = 11, KINDS = ["cyan", "yellow", "magenta"], known = new Map();
const tint = (kind, k = 1) => { const id = kind + Math.round(k * 50); if (!known.has(id)) known.set(id, seen(ink({ [kind]: k }).map((v) => v / 0.93))); return known.get(id); };
const B = (p, ...seg) => { const out = [p]; let a = p; for (const [x1, y1, x2, y2, x, y] of seg) { out.push(...cubic(a, [x1, y1], [x2, y2], [x, y], 40).slice(1)); a = [x, y]; } return out; };
const oval = (c, rx, ry = rx, turn = 0) => range(48, (i) => { const a = (i / 48) * TAU, x = rx * Math.cos(a), y = ry * Math.sin(a); return [c[0] + x * Math.cos(turn) - y * Math.sin(turn), c[1] + x * Math.sin(turn) + y * Math.cos(turn)]; });
const inside = ([x, y], q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
// a leaf or a feather from a to b: both edges, and one half alone
const blade = (a, b, w, bend = 0, k = 1) => { const d = [b[0] - a[0], b[1] - a[1]], n = [-d[1], d[0]], l = Math.hypot(...d), e = (q) => range(21, (i) => { const t = i / 20, m = (bend * Math.sin(t * Math.PI) + (q * w * Math.sin(Math.PI * t ** k) ** 0.85) / 2) / l; return [a[0] + d[0] * t + n[0] * m, a[1] + d[1] * t + n[1] * m]; }); return { all: [...e(-1), ...e(1).reverse()], half: [...e(0), ...e(1).reverse()] }; };

const BODY = B([-84, -190], [-78, -236, -30, -252, 10, -236], [54, -216, 66, -172, 74, -130], [88, -62, 108, 8, 112, 78], [114, 112, 108, 134, 104, 154], [122, 196, 134, 240, 140, 292], [128, 300, 116, 296, 108, 286], [94, 236, 78, 192, 56, 150], [16, 142, -26, 112, -48, 60], [-72, 6, -76, -52, -66, -102], [-66, -120, -72, -130, -78, -140]);
const FACE = B([-82, -188], [-62, -216, -24, -214, -16, -184], [-12, -156, -32, -128, -58, -128], [-70, -130, -76, -138, -79, -146]);
const BAND = B([-14, -58], [14, -40, 62, -42, 92, -62], [97, -40, 101, -18, 103, 2], [74, 22, 30, 22, 0, 0]);
const BLUE = B([0, 0], [30, 22, 74, 22, 103, 2], [110, 60, 108, 120, 97, 176], [48, 126, 12, 58, 0, 0]);
const UPPER = B([-84, -196], [-114, -208, -144, -184, -142, -146], [-141, -128, -134, -114, -128, -106], [-124, -124, -114, -142, -79, -146]);
const LOWER = B([-80, -144], [-98, -141, -110, -134, -115, -124], [-106, -108, -88, -114, -76, -134]);
const branch = (x) => 134 - 0.1 * x + 3 * Math.sin(x / 31), cut = (side) => BODY.filter(([x, y]) => (side < 0 ? x < 60 && y > 90 : x > 96 && y > 60) && y > branch(x) - 13 && y < branch(x) + 13).sort((a, b) => a[1] - b[1]);
const LIMB = [[...range(20, (i) => { const x = lerp(-240, 2, i / 19); return [x, branch(x) - 13]; }), ...cut(-1), ...range(20, (i) => { const x = lerp(16, -240, i / 19); return [x, branch(x) + 13]; })], [...cut(1).reverse(), ...range(12, (i) => { const x = lerp(107, 240, i / 11); return [x, branch(x) - 11]; }), ...range(12, (i) => { const x = lerp(240, 110, i / 11); return [x, branch(x) + 11]; })]];
const LEAVES = [[[-150, 138], [-206, -6], 60, 12, 0.6], [[-186, 146], [-222, 292], 58, -10, 0.85], [[-128, 150], [-84, 298], 66, 10, 0.62], [[168, 112], [212, -44], 60, -10, 0.8], [[186, 124], [206, 292], 64, 10, 0.58], [[238, -298], [116, -232], 62, 8, 0.7], [[240, -262], [150, -118], 60, -12, 0.95]].map(([a, b, w, bend, k]) => ({ ...blade(a, b, w, bend, 0.85), k }));
const QUILLS = range(7, (i) => blade([lerp(14, 98, i / 6), 6 + 5 * Math.sin((i / 6) * 3)], [lerp(56, 104, i / 6), lerp(104, 172, Math.min(1, i / 4))], 23, 3, 1.25));
const TIPS = range(6, (i) => { const t = (i + 0.5) / 6; return oval([lerp(2, 101, t), 1 + 13 * Math.sin(t * 3.1)], 10, 12); }), REDS = range(6, (i) => { const t = (i + 0.4) / 6; return oval([lerp(-10, 90, t), -56 + 13 * Math.sin(t * 3)], 9.5, 11); });
const MARKS = range(17, (j) => range(12, (i) => [-70 + i * 17 + (j % 2) * 8.5, -142 + j * 16])).flat().filter((p) => [[-9, 0], [9, 0], [0, 9]].every((d) => inside([p[0] + d[0], p[1] + d[1]], BODY)) && !inside([p[0], p[1] + 6], BLUE) && !inside(p, BLUE) && !inside(p, BAND) && !inside([p[0], p[1] + 9], BAND) && p[1] < 132 && !(p[1] < -100 && inside([p[0] - 14, p[1] - 8], FACE)));
const RAYS = [[58, 176], [72, 178], [86, 180]].map(([x, y], i) => cubic([x + 14, y - 8], [x + 24, y + 30], [x + 34, y + 60], [112 + i * 9, 284], 14));
const BERRIES = [[-92, 172], [-72, 164], [-80, 184]], CROSS = [[0, -310], [0, 310], [-250, 0], [250, 0]], AREA = [[-240, -300], [240, -300], [240, 300], [-240, 300]];

function plate(g, look, kind) {
  const c = kind === "cyan", y = kind === "yellow", m = kind === "magenta", f = (k) => ({ fill: tint(kind, k) }), dark = c ? 0.65 : 1; // three real inks make a very dark brown, not a green
  g.rect(-PW / 2, -PH / 2, PW, PH, { fill: tint(kind, 0.014) });
  g.with({ clip: AREA }, () => {
    for (const l of LEAVES) if (c) g.poly(l.all, f(l.k * 0.8)).poly(l.half, f(0.34)); else if (y) g.poly(l.all, f(1));
    g.poly(LIMB, f(c ? 0.42 : y ? 0.8 : 0.5));
    if (c) g.line(range(9, (i) => { const x = i < 6 ? -226 + i * 38 : 130 + (i - 6) * 36; return range(6, (j) => [x + j * 5, branch(x + j * 5) - 5 + (i % 3) * 5]); }), { stroke: tint(kind, 0.4), thick: 2, cap: "round" });
    if (m) for (const b of BERRIES) g.circle(b, 11, f(1)); if (c) for (const b of BERRIES) g.circle([b[0] + 2, b[1] + 3], 7, f(0.16));
    if (y) g.poly([BODY, BLUE, FACE], { ...f(1), rule: "evenodd" });
    if (m) { g.poly([BODY, BLUE, BAND, FACE], { ...f(1), rule: "evenodd" }).poly(BLUE, f(0.3)); for (const q of REDS) g.with({ clip: BAND }, () => g.poly(q, f(1))); }
    if (c) {
      g.with({ clip: BAND }, () => { for (const q of TIPS) g.poly(q, f(0.7)); }).poly(BLUE, f(0.6)); g.with({ clip: BLUE }, () => { for (const q of QUILLS) g.poly(q.all, f(0.34)).poly(q.half, f(0.2)); });
      for (const p of MARKS) { const k = Math.min(1, (p[1] + 170) / 70); g.line(range(9, (i) => polar(6.4 * (0.6 + 0.4 * k), Math.PI * (0.12 + 0.095 * i), p)), { stroke: tint(kind, 0.42 * k), thick: 2 * k, cap: "round" }); }
      g.line(RAYS, { stroke: tint(kind, 0.5), thick: 2.2, cap: "round" });
    }
    // the beak: pale above, black below. Lines and the pupil take all three inks.
    g.poly(UPPER, f(c ? 0.03 : y ? 0.2 : 0.06)).poly(LOWER, f(dark)).line([...UPPER, UPPER[0]], { stroke: tint(kind, dark), thick: 2 }).poly(blade([-128, -106], [-139, -160], 9, 3, 1).all, f(dark * 0.7));
    if (y) g.circle([-46, -180], 9, f(0.55)); g.circle([-46, -180], 9, { stroke: tint(kind, dark), thick: 1.8 }).circle([-46, -180], 4.8, f(dark));
    if (m) g.line([[13, 0], [20, 6], [27, 13]].map(([r, d]) => range(10, (i) => polar(r + 4, 0.35 + i * 0.16, [-48, -178 + d * 0.3]))), { stroke: tint(kind, 0.6), thick: 1.3, cap: "round" });
    for (const [i, x] of [-34, -17, 0].entries()) g.line(cubic([18 - i * 2, 126], [x + 12, 108], [x - 2, 112], [x - 6, 150 - i * 2], 12), { stroke: tint(kind, c ? 0.5 : 0.42), thick: 12, cap: "round" });
  });
  // printer's register marks: a crosshair that comes out in one piece only when all three films line up
  for (const [x, z] of CROSS) g.circle([x, z], 4.6, { stroke: tint(kind, dark), thick: 1 }).line([[[x - 8, z], [x + 8, z]], [[x, z - 8], [x, z + 8]]], { stroke: tint(kind, dark), thick: 1, cap: "butt" });
}

// Light: red, green and blue, and the share of each that an ink lets through on its way in and out
const BANDS = [[600, 690], [510, 590], [410, 490]], SHARE = Object.fromEntries(KINDS.map((k) => [k, BANDS.map(([a, b]) => { const v = NM.map((n, i) => (n >= a && n <= b ? INK[k][i] : null)).filter((q) => q != null); return v.reduce((x, q) => x + q, 0) / v.length; })]));
// A coat of ink is rolled on from the right. This is how far left its edge has come.
const roll = (i, k) => lerp(PW / 2, -PW / 2, k ** (1 + 0.35 * i)), camera = (s, g) => space(g ?? { look: {} }, { yaw: s.yaw, pitch: s.pitch });
const grab = (kind, spot, label) => { const [a, b] = [`${kind}x`, `${kind}y`]; const says = (s) => { const x = Math.round(s[a]), y = Math.round(s[b]); return x || y ? `${[x && `${Math.abs(x)} to the ${x < 0 ? "left" : "right"}`, y && `${Math.abs(y)} too ${y < 0 ? "high" : "low"}`].filter(Boolean).join(" and ")}` : "In its place"; };
  // close to its place, a film settles into it
  return { key: a, from: 7, keys: [a, b], ranges: [[-112, 112], [-100, 100]], min: -112, max: 112, label: [`${label}, from side to side`, `${label}, up and down`], value: says, at: (s) => [spot[0] + s[a], spot[1] + s[b]], drag: (p) => { const x = p[0] - spot[0], y = p[1] - spot[1], d = Math.hypot(x, y), k = phase(d, 3, 9); return { [a]: x * k, [b]: y * k }; } }; };

const STRIP = [0.02, 0.02, 0.98, 0.815];

export default {
  ask: "Why do three bright inks together make black?",
  opening: { yaw: 0, pitch: 90, fan: 0, bird: 1, cx: 0, cy: 0, yx: 0, yy: 0, mx: 0, my: 0, c: 0, y: 0, m: 0, cut: 0, light: 0 },
  frame: [-270, -250, 540, 420], tall: [-235, -300, 470, 610],
  title: { set: { cx: 9, cy: -6, mx: -8, my: 7 }, frame: [-425, -262, 600, 400], tall: [-176, -286, 352, 590] },
  beats: [
    { say: "Lift this print apart and there are three films of clear ink: cyan, yellow and magenta. Under them is plain white paper.", at: "tl", set: { yaw: -14, pitch: 50, fan: 1 }, frame: [-300, -340, 1440, 640], tall: [-320, -760, 700, 1060] },
    { say: "Daylight has red, green and blue light in it. Bare white paper sends all three back.", set: { pitch: 20, fan: 1, bird: 0, cut: 1, light: 1 }, frame: [-84, 24, 168, 112], tall: [-61, -62, 122, 196], room: STRIP },
    { say: "Roll on cyan ink, and it swallows the red light. Green and blue still get out, and together they look cyan.", set: { pitch: 20, fan: 1, bird: 0, cut: 1, light: 1, c: 1 }, room: STRIP },
    { say: "Yellow ink swallows the blue, and only green gets out.", set: { pitch: 20, fan: 1, bird: 0, cut: 1, light: 1, c: 1, y: 1 }, room: STRIP },
    { say: "Magenta ink swallows the green.\nAlmost no light gets out,\nand that is black.", at: "tr", on: "ink", size: "l", set: { pitch: 20, fan: 1, bird: 0, cut: 1, light: 1, c: 1, y: 1, m: 1 }, room: STRIP, tallRoom: [0, 0.17, 1, 1] },
    { say: "The macaw's white face is bare paper. Its red feathers wear yellow and magenta. Its lower beak wears all three inks, and black is what no light looks like.", at: "l", set: {}, frame: [-143, -262, 184, 146], tall: [-150, -232, 186, 230] },
  ],
  play: { say: "Slide the three films back into one macaw. The print is perfect when all four crosshairs turn black.", at: "l", set: { cx: 104, cy: -34, mx: -92, my: 40, yx: 6, yy: 0 }, frame: [-318, -330, 640, 660], tall: [-262, -330, 524, 660] },
  handles: [grab("c", [76, 66], "Slide the cyan film"), grab("m", [-30, -30], "Slide the magenta film"), grab("y", [20, -210], "Slide the yellow film")],
  strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look } = env, w = camera(s, g), T = lerp(5, 24, smooth(s.cut)), X = PW / 2, Y = PH / 2;
    g.flood(look.ground); // the films multiply, so they need something under them even off the paper
    w.shadow([14, -14, -T], X * 1.12, Y * 1.1, 0.4);
    w.box({ at: [0, 0, -T], size: [PW, PH, T], color: look.cream, layer: 0 });
    if (s.cut > 0.02) w.paint([0, -Y, 0], () => fibers(g, w, look, T, s.cut), { layer: 0.5 });
    for (const [i, kind] of KINDS.entries()) {
      const id = kind[0], up = 900 * (1 - s.bird) ** 2, back = 1300 * (1 - s.bird) ** 2 * (1 + 0.2 * i), dx = env.tall ? 0 : 296 * (i + 1) * s.fan, dy = env.tall ? 235 * (i + 1) * s.fan : 0;
      if (s.bird > 0.03 && s.pitch > 1) w.decal([s[id + "x"] + dx, -s[id + "y"] + dy + back, 0.6 + 30 * (i + 1) * s.fan + up * (1 + 0.12 * i)], [1, 0, 0], [0, -1, 0], (h) => {
        const out = Math.min(1, s.fan * 2 + (Math.abs(s[id + "x"]) + Math.abs(s[id + "y"])) / 60);
        g.with({ blend: "multiply" }, () => plate(g, look, kind));
        g.rect(-X, -Y, PW, PH, { stroke: shade(tint(kind), -0.35), width: 1.1, alpha: 0.75 * out });
      }, { layer: 2 + i });
      if (s[id] > 0.002) w.paint([0, 0, i], () => slab(g, w, i, s), { layer: 6 + i });
    }
    if (s.light > 0) w.paint([0, -Y, 40], () => beams(g, w, look, s, env.tall), { layer: 12 });
    w.done();
  },
  notes: {
    answer: "Ink on paper works like a filter. White paper sends back all the light that falls on it, and each ink swallows one part: cyan takes the red, magenta the green, yellow the blue. Every ink you add removes more light, so three on top of each other leave almost none, which looks black.",
    meet: [
      ["Printer cartridges", "The three colors in an ink-jet printer are cyan, magenta and yellow, because each one removes a different third of white light."],
      ["Magazines", "Look at a photograph on the page through a strong magnifier. It breaks up into tiny dots of these inks."],
      ["3D glasses", "Hold the red lens of one pair over the blue-green lens of another. Each blocks what the other lets through, so very little light gets past both."],
      ["The edge of a food box", "Under a flap there is often a row of colored squares. Printers use it to check each ink by itself."],
    ],
    number: ["4", "Inks in most color printing. Three perfect inks would make black. Real ones let a little light through and make a muddy, dark brown, so printers add a black one for text and deep shadows."],
    wrong: ["Ink gives the paper its color.", "The color was already in the white light. The ink only takes the rest away."],
    about: { name: "Subtractive color", wiki: "https://en.wikipedia.org/wiki/Subtractive_color" }, see: ["color/additive-color", "color/pigment", "design/halftone"],
  },
};

const front = (w, x, z) => w.p([x, -PH / 2, z]);
function fibers(g, w, look, T, k) {
  const at = (i, a) => { const v = Math.sin(i * 127.1 + a * 311.7) * 43758.5453; return v - Math.floor(v); };
  g.poly([front(w, -PW / 2, 0), front(w, PW / 2, 0), front(w, PW / 2, -T), front(w, -PW / 2, -T)], { fill: shade(look.cream, -0.07), stroke: look.edge, width: 1.1 });
  if (k > 0.3) g.line(range(210, (i) => { const x = lerp(-120, 120, at(i, 1)), z = -T * lerp(0.07, 0.93, at(i, 2)), l = 3 + 7 * at(i, 3); return [front(w, x - l, z), front(w, x, Math.max(-T * 0.96, z - (at(i, 4) - 0.5) * 3)), front(w, x + l, z)]; }), { stroke: mix(look.shadow, look.cream, 0.45), width: 0.9, alpha: phase(k, 0.3, 1) * 0.75 });
}
// One coat of ink, thick enough to look into. On top it has the color of everything under it, worked out from what each ink lets through.
function slab(g, w, i, s) {
  const X = PW / 2, Y = PH / 2, x0 = roll(i, s[KINDS[i][0]]), z = i * THICK, top = z + THICK, c = tint(KINDS[i]), face = [front(w, x0, z), front(w, X, z), front(w, X, top), front(w, x0, top)];
  const under = Object.fromEntries(KINDS.slice(0, i + 1).filter((k) => s[k[0]] > 0.002).map((k) => [k, 1])), id = Object.keys(under).join(); if (!known.has(id)) known.set(id, seen(ink(under)));
  const lid = [w.p([x0, -Y, top]), w.p([X, -Y, top]), w.p([X, Y, top]), w.p([x0, Y, top])];
  g.poly([w.p([x0, -Y, z]), lid[0], lid[3], w.p([x0, Y, z])], { fill: shade(c, -0.2) }).poly(lid, { fill: known.get(id), stroke: shade(known.get(id), -0.4), width: 1 });
  g.poly(face, { fill: g.linear(face[3], face[0], [[0, shade(c, 0.3)], [0.2, c], [1, shade(c, -0.12)]]), stroke: shade(c, -0.6), width: 1.1 }).line([front(w, x0, top - 1), front(w, X, top - 1)], { stroke: shade(c, 0.7), width: 1.2, alpha: 0.7 });
}
// Red, green and blue go in, turn round in the paper, and come out. Each one is as wide as the share of it that is left.
function beams(g, w, look, s, tall) {
  const thick = 6.4, [slope, gap, end0, lift, mid] = tall ? [2.3, 11, 112, 8, -7] : [1.3, 13, 64, 3.6, 4], deep = -3.5, cols = [look.red, shade(look.green, 0.12), look.blue], go = phase(s.light, 0.55, 1);
  const zs = [...range(20, (i) => lerp(260, 3 * THICK, i / 19)), ...range(44, (i) => lerp(3 * THICK, deep, (i + 1) / 44))];
  for (let b = 0; b < 3; b++) {
    const x0 = mid + (b - 1) * gap, end = end0 * (tall ? 1 : 1 - 0.42 * s.m) + (b - 1) * lift, at = (dir, z) => x0 + (dir * (z - deep)) / slope; let left = 1;
    // every short step inside a coat takes its share away
    const lose = (x, za, zb) => KINDS.forEach((k, i) => { const f = (Math.min(Math.max(za, zb), (i + 1) * THICK) - Math.max(Math.min(za, zb), i * THICK)) / THICK; if (f > 0 && s[k[0]] > 0.002) left *= SHARE[k][b] ** (0.5 * f * Math.max(0, Math.min(1, (x - roll(i, s[k[0]])) / 4 + 0.5))); });
    const walk = (dir, list) => list.map((z, i) => { if (i) lose(at(dir, z), list[i - 1], z); return [front(w, at(dir, z), z), thick * left]; });
    const ribbon = (pts) => { const [p, q] = [pts[0][0], pts.at(-1)[0]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-d[1], d[0]], e = (k) => pts.map(([v, t]) => [v[0] + n[0] * k * t, v[1] + n[1] * k * t]); return { d, n, tip: q, t: pts.at(-1)[1], shape: [...e(0.5), ...e(-0.5).reverse()] }; };
    const inn = ribbon(walk(-1, zs)), bottom = left; left *= 0.95;
    const back = zs.toReversed().filter((z) => z < end), out = ribbon(walk(1, [...back, end]).slice(0, Math.max(2, Math.ceil((back.length + 1) * go)))), { tip, n, d } = out, h = 1.4 * out.t;
    const head = [[tip[0] + n[0] * h * 0.75, tip[1] + n[1] * h * 0.75], [tip[0] + d[0] * h * 1.3, tip[1] + d[1] * h * 1.3], [tip[0] - n[0] * h * 0.75, tip[1] - n[1] * h * 0.75]];
    for (const o of [{ stroke: look.cream, width: 4 }, { fill: cols[b], stroke: shade(cols[b], -0.45), width: 1 }]) { g.poly(out.shape, o); if (go > 0.02) g.poly(head, o); g.poly(inn.shape, o); }
    g.circle(front(w, x0, deep), (thick * bottom) / 2, { fill: cols[b] }).poly(out.shape, { fill: cols[b] });
  }
}
