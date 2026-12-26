// Ten drawing units are a millimeter: a real eye, a 28 mm lens and a 7 mm ladybug at their true distances. Every ray is traced through
// the glass and through the eye. The round picture shows the picture that lands on the retina, its size and blur measured from those rays.
import { TAU, add, clamp, cubic, dist, dot, lerp, phase, polar, rad, range, smooth, sub, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { crossing, eye, eyeAt, eyePower, lens, lensAt, light, ray, slab, trace } from "./parts.mjs";

const HOLD = [40, -10]; // where the title holds the lens over the leaf
const F = 400, HALF = 140, LONG = 70, NEAR = 80; // focal length and half width of the lens, length of the ladybug, and the closest a young eye can focus, in mm
/** The line of sight runs from the eye down to the ladybug at the origin. d: ladybug to eye. a: ladybug to lens. */
function place(s, tall) {
  const D = tall ? rad(70) : rad(31), u = [Math.cos(D), Math.sin(D)], v = [-u[1], u[0]], at = (x, y) => add(add([0, 0], u, -x), v, y), a = Math.min(s.a, s.d - 60), on = s.lens > 0.9;
  const b = a < F ? (a * F) / (F - a) : Infinity, seen = on ? b + s.d - a : s.d; // where the light seems to come from
  const E = eyeAt({ at: at(s.d + 132.2, 0), dir: D, power: eyePower(Math.max(NEAR, seen / 10)), pupil: 4.4, nerve: -1 }), L = lensAt({ at: at(a, 0), dir: D, f: F, half: HALF, rim: 6 });
  /** The ray from height y on the ladybug that enters the pupil at p, -1 to 1. */
  const aim = (y, p) => {
    const X = s.d + 30.5, want = p * 22, src = at(0, y); if (!on) return trace(src, sub(at(X, want), src), E.faces);
    const go = (k) => add([-u[0], -u[1]], v, k), miss = (k) => { const q = trace(src, go(k), L.faces, { far: 4000 }), m = q.at(-2), n = q.at(-1), xm = -dot(m, u), xn = -dot(n, u), t = (X - xm) / (xn - xm); return dot(m, v) + (dot(n, v) - dot(m, v)) * t - want; };
    const e = X - a; let k0 = (want - y + (y * e) / F) / (a + e - (a * e) / F || 1e-6), k1 = k0 + 0.004, m0 = miss(k0), m1 = miss(k1);
    for (let i = 0; i < 4 && Math.abs(m1) > 0.05 && Math.abs(m1 - m0) > 1e-9; i++) { const k = k1 - (m1 * (k1 - k0)) / (m1 - m0); k0 = k1; m0 = m1; k1 = k; m1 = miss(k); }
    return trace(src, go(k1), [L.faces, E.faces]);
  };
  const land = (p) => p.at(-1), head = aim(-LONG / 2, 0), tail = aim(LONG / 2, 0);
  return { D, u, v, at, a, b, on, E, L, aim, head, tail, size: dist(land(head), land(tail)), patch: dist(land(aim(0, 0.55)), land(aim(0, -0.55))) / 1.1 };
}

/** What the two grips did, in words. Sizes are compared with the ladybug seen by the bare eye from 25 centimeters. */
let bare = 0;
const told = (s) => {
  const q = place({ ...s, lens: 1 }, false), far = q.b + s.d - q.a; bare ||= place({ a: 300, d: 2500, lens: 0 }, false).size;
  return `With the glass ${Math.round(q.a / 10)} millimeters up and the eye ${Math.round(s.d / 10)}, the ladybug looks ${(q.size / bare).toFixed(1)} times as long as from 25 centimeters, ${far >= NEAR * 10 ? "and sharp" : far > NEAR * 7 ? "but a little blurred" : "but blurred"}`;
};

export default {
  ask: "Why does a magnifying glass make things look bigger?",
  live: true, still: 0,
  opening: { side: 1, d: 1500, a: 300, lens: 0, two: 1, cone: 0, beyond: 0, ghost: 0, see: 1, dusk: 0, grips: 0 },
  frame: [-1560, -1010, 1800, 1180], tall: [-760, -1760, 1000, 1960],
  title: { set: { side: 0 }, room: [0.12, 0.02, 1, 1], frame: [-430, -262, 800, 540], tall: [-250, -300, 500, 640] },
  beats: [
    { say: "Look at a ladybug from a little way off. The picture it makes on the back of your eye is tiny, so the ladybug looks small.", at: "bl", room: [0, 0.1, 1, 0.9], set: {}, frame: [-1560, -1010, 1800, 1180], tall: [-780, -1740, 960, 1900] },
    { say: "Move closer. Light from its head and tail comes in at a wider angle, so the picture grows.", at: "bl", room: [0, 0.1, 1, 0.9], set: { d: 800 }, frame: [-960, -640, 1160, 760], tall: [-440, -1070, 610, 1180] },
    { say: "Closer still, the picture is bigger again, but it blurs.", at: "bl", room: [0, 0.1, 1, 0.9], set: { d: 450, cone: 1 }, frame: [-650, -480, 920, 590], tall: [-292, -735, 480, 835] },
    { say: "This close, the light from each spot is spreading too fast. Your eye cannot bend it enough, so it lands before it has come together.", at: "br", room: [0, 0.06, 1, 0.86], set: { d: 450, two: 0, cone: 1, beyond: 1, see: 0 }, frame: [-668, -384, 130, 84], tall: [-316, -720, 130, 170] },
    { say: "Slide in a magnifying glass,\nand the ladybug is big and sharp.", size: "l", at: "bl", room: [0, 0.1, 1, 0.84], set: { d: 450, lens: 1, cone: 1 }, frame: [-650, -480, 920, 590], tall: [-292, -735, 480, 835] },
    { say: "The glass does part of the bending, and your eye does the rest. Your eye follows the light straight back, so you see a ladybug about four times as long, and farther away, where your eye can focus.", at: "bl", room: [0, 0.1, 1, 0.85], set: { d: 450, lens: 1, ghost: 1 }, frame: [-751, -456, 1802, 1102], tall: [-300, -780, 780, 1780] },
    { say: "The nearer a thing is, the bigger its picture at the back of your eye. A magnifying glass lets your eye work from nearer than it could alone.", at: "l", set: { side: 0, d: 450, lens: 1, dusk: 1 }, frame: [-170, -140, 400, 270], tall: [-140, -215, 330, 420] },
  ],
  play: { say: "Lift the glass and move the eye. Find where the ladybug is biggest and still sharp.", at: "bl", room: [0, 0.1, 1, 0.87], set: { side: 1, dusk: 0, d: 480, a: 120, ghost: 0, cone: 1, grips: 1 }, frame: [-738, -550, 1010, 690], tall: [-350, -810, 580, 920] },
  handles: [
    { key: "a", min: 70, max: 390, label: "Height of the glass above the leaf", value: told, from: 8, at: (s, env) => { const A = place(s, env.tall); return add(A.at(A.a, 0), A.v, -(HALF + 12)); }, drag: (p, s, env) => -dot(p, place(s, env.tall).u) },
    { key: "d", min: 330, max: 600, label: "Distance from the eye to the ladybug", value: told, from: 8, at: (s, env) => place(s, env.tall).at(s.d + 132, 0), drag: (p, s, env) => -dot(p, place(s, env.tall).u) - 132 },
  ],
  thumb: 0, strip: [0, 3, 5, 6],
  draw(g, s, env) {
    const { look, tall, view: [x0, y0, x1, y1] } = env, A = place(s, tall), { E, L, at, u, v } = A, wide = x1 - x0, far = Math.hypot(wide, y1 - y0) * 0.75;
    // the leaf of the title is drawn off by its stem, then the eye comes in from one side and the ladybug from the other
    const gone = smooth(clamp(s.side / 0.8)), come = 1 - phase(s.side, 0.1, 0.68), arrived = phase(s.side, 0.68, 1);
    if (gone < 1) g.with({ at: add(HOLD, polar(gone * (wide * 0.7 + 760), rad(-24))) }, () => { leafTop(g, look, 1); g.with({ rot: rad(38), scale: 0.7 }, () => bugTop(g, look)); if (s.dusk > 0) g.circle([0, 0], 1000, { fill: look.ground, alpha: 0.5 * s.dusk }); });
    // the glass slides across the light, and once it is in place the light finds its new way
    const still = (s.lens < 0.9 ? 1 - phase(s.lens, 0.78, 0.9) : phase(s.lens, 0.9, 1)) * arrived, slide = add(L.at, v, -900 * (1 - phase(s.lens, 0.48, 0.9))), moved = sub(slide, L.at), eyeOff = { at: add([0, 0], u, -come * far) }, bugOff = { at: add([0, 0], u, come * far) };
    const glass = (part) => { if (s.lens > 0) g.with({ at: add([0, 0], v, come * far) }, () => lens(g, look, { ...L, at: slide, outline: L.outline.map((p) => add(p, moved)), faces: L.faces.map((f) => ({ ...f, point: (y) => add(f.point(y), moved) })) }, { part, handle: tall ? 210 : 130, alpha: clamp(s.lens * 8) })); };
    if (come < 1) {
      // ---- the ghost: where the light seems to come from
      if (s.ghost > 0 && A.on && A.b < 6000) {
        const back = (y) => { const [p, q] = [A.aim(y, -0.9), A.aim(y, 0.9)].map((r) => [r[2], r[3]]); return crossing(p, q); }, h = back(-LONG / 2), t = back(LONG / 2), m = dist(h, t) / LONG, c = [(h[0] + t[0]) / 2, (h[1] + t[1]) / 2], k = smooth(s.ghost), on = k * (1 - come);
        // it moves out from the real ladybug, along the lines the eye follows
        g.with({ alpha: 0.62 * clamp(on * 3) }, () => bugSide(g, look, add([c[0] * k, c[1] * k], u, come * far), A.D, lerp(1, m, k)));
        for (const [r, p, q] of [[A.head, h, look.enamel], [A.tail, t, look.glass]]) g.line([r[2], [lerp(r[2][0], p[0], k), lerp(r[2][1], p[1], k)]], { stroke: q, width: 1.8, dash: [7, 6], alpha: 0.9 * clamp(on * 3) * arrived });
      }
      g.with(bugOff, () => { leafSide(g, look, A); bugSide(g, look, [0, 0], A.D, 1); });
      g.with(eyeOff, () => eye(g, look, E, { part: "back" })); glass("back");
      // ---- light
      if (still > 0) {
        // the angle between the ray from its head and the ray from its tail: this is what grows
        if (s.two > 0) g.with({ blend: "screen" }, () => g.poly([...A.head, ...[...A.tail].reverse()], { fill: g.linear([0, 0], E.at, [[0, alpha(look.light, 0.3)], [0.8, alpha(look.light, 0.12)], [1, alpha(look.light, 0.3)]]), alpha: s.two * still * (1 - 0.6 * s.cone) }));
        if (s.cone > 0) light(g, look, range(9, (i) => A.aim(0, i / 4 - 1)), { strength: 0.75 * s.cone * still, lines: 0.6 });
        if (s.beyond > 0) { const [p, q] = [A.aim(0, -1), A.aim(0, 1)], c = crossing(p, q); g.line([-1, 0, 1].map((k) => [A.aim(0, k).at(-1), c]), { stroke: look.light, width: 2.2, dash: [6, 6], alpha: 0.95 * s.beyond }).glow(c, 16, look.light, 0.6 * s.beyond).circle(c, 4 * g.px, { fill: look.light, alpha: s.beyond }); }
        if (s.two > 0) for (const [r, c] of [[A.head, look.enamel], [A.tail, look.glass]]) ray(g, look, r, { color: c, strength: s.two * still, width: 2 });
      }
      g.with(eyeOff, () => eye(g, look, E, { part: "front" })); glass("front");
    }
    if (s.see > 0) {
      const w = phase(s.lens, 0.78, 1), pic = w > 0 && w < 1 ? [0, 1].map((q) => place({ ...s, lens: q }, tall)) : [A, A];
      seen(g, look, { size: lerp(pic[0].size, pic[1].size, w), patch: lerp(pic[0].patch, pic[1].patch, w) }, env, phase(s.see, 0.55, 1), smooth(s.side));
    }
  },
  notes: {
    answer: "How big a thing looks depends on the size of the picture it makes on the back of your eye. Going closer makes that picture bigger, until your eye can no longer focus. A magnifying glass, or magnifier, bends the light first. It lets you look from very close, and the thing seems large, sharp and farther away.",
    meet: [
      ["A jeweler's loupe", "Held right against the eye, with the diamond a couple of centimeters away. The closer the lens lets you get, the more it magnifies."],
      ["Microscopes and telescopes", "The eyepiece is a magnifying glass. It is there to look closely at a small picture made by another lens."],
      ["A drop of water", "A round drop on a leaf or a phone screen works as a small, strong magnifying glass."],
      ["Reading stones", "In the Middle Ages, before eyeglasses, people slid polished domes of crystal or glass across a page to read small letters."],
    ],
    number: ["25 cm", "The distance people agree to compare with. A glass marked 4 times makes a thing look four times as big as it would from 25 centimeters, or about 10 inches, away."],
    wrong: ["A magnifying glass works by making light brighter or sending more of it.", "It changes only the direction of the light. By bending rays before they reach your eye, it lets you focus on something much too close to see well alone."],
    about: { name: "Magnifying glass", wiki: "https://en.wikipedia.org/wiki/Magnifying_glass" }, see: ["optics/focus", "optics/eye", "optics/refraction", "color/additive-color"],
  },
};

// ---- What you see. Held over the leaf (k 0) it is the hand lens of the title. Beside the eye (k 1) it is the picture on the retina.
function seen(g, look, A, env, here, k) {
  const [x0, y0, x1, y1] = env.view, w = x1 - x0, h = y1 - y0, r1 = env.tall ? w * 0.19 : h * 0.205, off = (1 - here) * (r1 * 2.2 + w * 0.09), c1 = env.tall ? [x1 - r1 - w * 0.045 + off, y0 + h * 0.225] : [x1 - r1 - w * 0.05 + off, y0 + h * 0.315];
  const c = [lerp(HOLD[0], c1[0], k), lerp(HOLD[1], c1[1], k)], R = lerp(196, r1, k), z = R * lerp(0.0111, A.size * 0.000394, k), r = (k * A.patch * 100) / A.size, held = 1 - smooth(clamp(k * 1.8)), ring = (q) => range(96, (i) => polar(q, (i / 96) * TAU, c));
  if (held > 0) g.with({ at: add(c, [26, 40]), alpha: held }, () => g.circle([0, 0], R * 1.16, { fill: g.radial([0, 0], R * 1.16, [[0, alpha(look.shadow, 0.6)], [0.82, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0)]]) }));
  g.with({ clip: ring(R) }, () => {
    g.with({ at: c, scale: z }, () => {
      const m = smooth(clamp((r - 1.2) / 2.4)), bug = (q) => g.with({ rot: rad(38) }, () => (q ? bugSoft(g, look, q) : bugTop(g, look)));
      if (m < 1) { leafTop(g, look, 1.43, 0); bug(0); } if (m > 0) g.with({ alpha: m }, () => { leafTop(g, look, 1.43, r); bug(r); });
    });
    if (held > 0) g.circle(c, R, { fill: g.radial(add(c, [-60, -70]), R * 1.5, [[0, alpha(look.ink, 0.1 * held)], [0.5, alpha(look.glass, 0.04 * held)], [0.8, alpha(look.shadow, 0.2 * held)], [1, alpha(look.shadow, 0.5 * held)]]) });
  });
  handLens(g, look, c, R, ring, smooth(clamp(k * 1.5)), w);
  if (k > 0.75) g.label("what you see", [c[0], env.tall ? c[1] - R - 17 * g.px : c[1] + R + 26 * g.px], { size: 14, color: look.ink, alpha: clamp(k * 4 - 3) });
}
/** The brass rim and red handle of the hand lens, from above, lit from the upper left. */
function handLens(g, look, c, R, ring, k, w) { // k: the handle slides out of its socket and off the page, and the rim thins to the edge of a picture
  const d = rad(31), brass = (v) => mix(shade(look.brass, v), look.bone, k), out = lerp(R + 17, R + 4 * g.px, k); if (k < 1) g.with({ at: polar(R + 14 + k * (w * 0.75 + 200), d, c), rot: d }, () => {
    const bar = (x0, x1, r, k) => g.poly([[x0, -r], [x1, -r], [x1, r], [x0, r]], { fill: g.linear([0, -r], [0, r], [[0, shade(k, -0.25)], [0.3, shade(k, 0.35)], [0.6, k], [1, shade(k, -0.45)]]), stroke: look.edge, width: 1.2 }); bar(-6, 26, 13, look.brass); bar(26, 34, 19, look.brass);
    g.poly(through([[34, -14], [60, -20], [170, -25], [300, -20], [330, -9], [330, 9], [300, 20], [170, 25], [60, 20], [34, 14]], 6), { fill: g.linear([0, -25], [0, 25], [[0, shade(look.enamel, -0.3)], [0.3, shade(look.enamel, 0.3)], [0.55, look.enamel], [1, shade(look.enamel, -0.5)]]), stroke: look.edge, width: 1.2 });
  });
  g.poly([ring(out), ring(R - 2 * (1 - k))], { rule: "evenodd", fill: g.linear(add(c, [-R * 0.7, -R * 0.7]), add(c, [R * 0.7, R * 0.7]), [[0, brass(0.42)], [0.45, brass(0)], [1, brass(-0.5)]]), stroke: look.edge, width: 1.3 }); if (k >= 1) return;
  g.with({ alpha: 1 - k }, () => g.circle(c, R + 7, { stroke: shade(look.brass, -0.42), width: 1.2, alpha: 0.7 }).arc(c, R - 20, rad(196), rad(248), { stroke: look.ink, thick: 7, alpha: 0.42 }).arc(c, R - 20, rad(254), rad(262), { stroke: look.ink, thick: 7, alpha: 0.32 }));
}
// ---- From above
/** A line w wide, out of focus: every point of it spread over a disc of radius r. */
function smear(g, lines, color, w, r, a = 1) {
  if (!r) return g.line(lines, { stroke: color, thick: w, alpha: a });
  const p = 1 - (1 - 0.98 * a * Math.min(1, w / (1.57 * r))) ** (1 / 7); for (let i = 1; i < 8; i++) g.line(lines, { stroke: color, thick: ((w + 2 * r) * i) / 7, alpha: p });
}
/** The ladybug out of focus, worked out shape by shape: a disc of radius a, spread by r, is flat to |a - r| and gone at a + r. */
function bugSoft(g, look, r) {
  const red = look.enamel, dark = mix(look.shadow, look.edge, 0.4), two = (fn) => [-1, 1].forEach(fn);
  const spot = (x, y, a, c, k = 1) => { const q = a + r, i = Math.abs(a - r) / q, p = k * Math.min(1, (a / r) ** 2); g.circle([x, y], q, { fill: g.radial([x, y], q, range(8, (j) => [i + ((1 - i) * j) / 7, alpha(c, p * (1 - smooth(j / 7)))])) }); };
  spot(5, 15, 42, look.shadow, 0.5); two((s) => { for (const l of [[[20 * s, -20], [38 * s, -30], [45 * s, -41]], [[30 * s, 4], [45 * s, 4], [52 * s, 12]], [[26 * s, 26], [40 * s, 36], [43 * s, 47]]]) smear(g, [l], dark, 4, r); smear(g, [[[5 * s, -43], [14 * s, -53]]], dark, 1.8, r); });
  spot(0, -37, 12, dark); spot(-12, -27, 13, dark); spot(12, -27, 13, dark); spot(0, -28, 14, dark); two((s) => spot(18.5 * s, -29.5, 5.6, look.ink));
  spot(0, 9, 38.5, shade(red, -0.12)); spot(-8, 6, 24, shade(red, 0.12), 0.7); two((s) => { for (const [x, y, a] of [[17, -8, 6.8], [25, 15, 6.2], [11, 29, 6.6]]) spot(x * s, y, a, dark); }); spot(0, -21, 7.2, dark);
}
/** A leaf 1300 long with its middle rib through the origin. r: how far out of focus. */
function leafTop(g, look, big, r = 0) {
  g.with({ rot: rad(-24), scale: big }, () => {
    const half = (s) => [...cubic([-700, 0], [-480, 250 * s], [60, 420 * s], [640, 0], 40)], c = shade(look.iron, -0.24);
    for (const s of [-1, 1]) {
      const e = half(s); g.poly([...e, [-700, 0]], { fill: g.linear([0, 0], [0, 270 * s], [[0, shade(c, s < 0 ? 0.14 : -0.06)], [1, shade(c, s < 0 ? -0.1 : -0.34)]]), stroke: r ? undefined : shade(c, -0.5), width: 1.2 });
      const veins = range(12, (i) => { const x = -600 + i * 95, j = e.findIndex((p) => p[0] > x + 130), q = e[j < 0 ? 40 : j]; return cubic([x, 0], [x + 30, q[1] * 0.35], [x + 90, q[1] * 0.75], [q[0], q[1] * 0.98], 14); });
      smear(g, veins, shade(c, -0.36), 4.6, r / big, 0.5); smear(g, veins, shade(c, 0.32), 2, r / big, 0.75);
      if (!r) g.line(veins.slice(0, -1).flatMap((p, i) => range(6, (k) => { const a = p[2 + k * 2], b = veins[i + 1][2 + k * 2]; return [a, [lerp(a[0], b[0], 0.5) - 6, lerp(a[1], b[1], 0.5) + 7 * s * (k % 2 ? 1 : -1)], b]; })), { stroke: shade(c, 0.22), thick: 0.9, alpha: 0.5 });
    }
    smear(g, [[[-760, 0], [640, 0]]], shade(c, -0.4), 10, r / big, 0.6); smear(g, [[[-760, 0], [640, 0]]], shade(c, 0.38), 5, r / big);
  });
}
/** A seven-spot ladybug from above, 100 long, its head up the page. */
function bugTop(g, look) {
  const red = look.enamel, dark = mix(look.shadow, look.edge, 0.4), two = (fn) => [-1, 1].forEach(fn), oval = (x, y, rx, ry, n = 40) => range(n, (i) => [x + rx * Math.cos((i / n) * TAU), y + ry * Math.sin((i / n) * TAU)]);
  g.with({ at: [5, 7] }, () => g.poly(oval(0, 8, 41, 44), { fill: g.radial([0, 8], 46, [[0, alpha(look.shadow, 0.6)], [0.8, alpha(look.shadow, 0.45)], [1, alpha(look.shadow, 0)]]) }));
  two((s) => g.line([[[20 * s, -20], [38 * s, -30], [45 * s, -41]], [[30 * s, 4], [45 * s, 4], [52 * s, 12]], [[26 * s, 26], [40 * s, 36], [43 * s, 47]]], { stroke: dark, thick: 4 }).line(cubic([5 * s, -43], [9 * s, -51], [14 * s, -53], [17 * s, -50], 8), { stroke: dark, thick: 1.8 }).circle([17 * s, -50], 1.7, { fill: dark }));
  g.poly(oval(0, -37, 14, 10), { fill: dark, stroke: look.edge, width: 0.8 }); two((s) => g.poly(oval(8 * s, -39, 3.2, 2.6, 16), { fill: look.ink }));
  g.poly(oval(0, -27, 25, 14), { fill: g.radial([-8, -34], 34, [[0, mix(dark, look.ink, 0.22)], [0.5, dark], [1, dark]]), stroke: look.edge, width: 0.8 }); two((s) => g.poly(oval(18.5 * s, -29.5, 5, 6.2, 20), { fill: look.ink }));
  const shell = oval(0, 9, 37, 40, 64); g.poly(shell, { fill: g.radial([0, 9], 42, [[0, shade(red, 0.16)], [0.55, red], [0.86, shade(red, -0.3)], [1, shade(red, -0.52)]], [-13, -9]), stroke: look.edge, width: 1.1 });
  g.with({ clip: shell }, () => {
    two((s) => { g.poly([[3 * s, -32], [13 * s, -29], [6 * s, -22]], { fill: look.ink, alpha: 0.92 }); for (const [x, y, r] of [[17, -8, 6.6], [25, 15, 6], [11, 29, 6.4]]) g.poly(oval(x * s, y, r, r * 1.08, 24), { fill: dark }); });
    g.poly(oval(0, -21, 6.6, 8, 24), { fill: dark }).line([[0, -16], [0, 50]], { stroke: shade(red, -0.6), thick: 1.3 });
    g.with({ at: [-29, 3], rot: rad(84) }, () => g.ellipse([0, 0], 9, 4, { fill: g.radial([0, 0], 9, [[0, alpha(look.ink, 0.85)], [0.5, alpha(look.ink, 0.4)], [1, alpha(look.ink, 0)]]) }));
    g.line(range(20, (i) => [33 * Math.cos(rad(20 + i * 4)), 9 + 36 * Math.sin(rad(20 + i * 4))]), { stroke: look.ink, thick: 1.6, alpha: 0.22 });
  });
}
// ---- From the side. The leaf faces the eye.
function leafSide(g, look, A) {
  g.with({ at: A.at(-12, 0), rot: A.D - Math.PI / 2 }, () => {
    const c = shade(look.iron, -0.16), y = (x) => 0.00055 * x * x, top = range(41, (i) => { const x = lerp(-300, 180, i / 40); return [x, y(x)]; }), body = [...top, ...[...top].reverse().map(([x, q], i) => [x, q + 9 * Math.sin((Math.PI * clamp(i, 1, 39)) / 40) ** 0.5])];
    const wide = (x) => 58 * Math.sqrt(Math.max(0, Math.sin((Math.PI * (x + 300)) / 480))), far = top.map(([x, q]) => [x + 0.35 * wide(x), q - 0.42 * wide(x)]), near = top.map(([x, q]) => [x - 0.35 * wide(x), q + 0.42 * wide(x)]);
    g.poly([...far, ...[...near].reverse()], { fill: g.linear([-300, 0], [300, 0], [[0, shade(c, -0.25)], [0.5, shade(c, 0.12)], [1, shade(c, -0.1)]]), stroke: look.edge, width: 1.2 });
    g.line(range(10, (i) => { const k = 3 + i * 3.6 | 0; return [[top[k], far[Math.min(40, k + 3)]], [top[k], near[Math.min(40, k + 3)]]]; }).flat(), { stroke: shade(c, 0.3), width: 1.1, alpha: 0.6 }).line(top, { stroke: shade(c, 0.4), thick: 4 });
  });
}
/** The ladybug from the side, standing on the leaf. at: the middle of its back. m: how many times life size. */
function bugSide(g, look, at, D, m) {
  const red = look.enamel, dark = mix(look.shadow, look.edge, 0.4), k = (LONG / 100) * m;
  g.with({ at, rot: D - Math.PI / 2, scale: k }, () => g.with({ at: [0, 17] }, () => {
    g.line([[[-22, -8], [-32, -3], [-38, 1]], [[0, -7], [-2, -1], [-9, 1]], [[22, -8], [30, -2], [36, 1]]], { stroke: dark, thick: 4 });
    g.poly(through([[30, -4], [46, -5], [50, -12], [46, -19], [34, -22], [28, -14]], 6), { fill: dark, stroke: look.edge, width: 0.8 }).line(cubic([46, -17], [52, -24], [57, -23], [59, -18], 8), { stroke: dark, thick: 1.8 }).circle([44.5, -13], 2.2, { fill: look.ink });
    g.poly(through([[20, -5], [36, -6], [38, -17], [30, -27], [20, -31]], 6), { fill: dark, stroke: look.edge, width: 0.8 }).poly(through([[27, -9], [34, -9], [35, -16], [29, -18]], 6), { fill: look.ink });
    const shell = [...cubic([-46, -5], [-44, -30], [-22, -46], [0, -44], 20), ...cubic([0, -44], [16, -42], [27, -32], [28, -7], 20)]; g.poly([...shell, [-10, -3]], { fill: g.linear([0, -45], [0, -3], [[0, shade(red, 0.26)], [0.45, red], [1, shade(red, -0.45)]]), stroke: look.edge, width: 1.1 });
    g.with({ clip: [...shell, [-10, -3]] }, () => { for (const [x, y, rx, ry] of [[12, -25, 6, 7], [-8, -15, 6.5, 5.5], [-27, -23, 6, 7], [22, -40, 7, 5]]) g.ellipse([x, y], rx, ry, { fill: dark }); g.line(cubic([-36, -26], [-24, -39], [-12, -41], [0, -40], 12), { stroke: look.ink, thick: 2.6, alpha: 0.55 }); });
  }));
}
