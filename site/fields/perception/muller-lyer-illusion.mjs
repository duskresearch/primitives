import { P, TAU, add, clamp, lerp, phase, polar, rad, range } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { rule } from "./parts.mjs";

// Two rods of one length, L, with a pair of fins hinged at each end. The fins swing, the rods never do anything.
// Fin angles are measured from the rod: 40 folds them back into an arrowhead, 140 flares them out past the end.
const L = 220, H = L / 2, FIN = 46, T = 11;
const inward = (f) => (Math.cos(rad(f)) * FIN) / 2; // how far inside the end the middle of a pair of fins lies. Flared fins give a minus.

// The two rods as [start, end]. lay: 0 side by side, 1 end to end, sharing the middle fins. mid slides those fins along.
function rods(s, tall) {
  return [-1, 1].map((k) => {
    const gap = tall ? Math.min(s.gap, lerp(s.gap, lerp(112, 136, s.blur), s.push)) : s.gap, c = tall ? [lerp((k * gap) / 2, 0, s.lay), k * H * s.lay] : [lerp((k * gap) / 2, k * H, s.lay), 0]; // closer together on a phone
    const d = polar(1, rad(tall ? 90 : 90 - 90 * s.lay)), m = s.mid * s.lay;
    return k < 0 ? [add(c, d, -H), add(c, d, H + m)] : [add(c, d, -H + m), add(c, d, H)];
  });
}
const finTips = (p, d, f) => [-1, 1].map((k) => { const c = Math.cos(rad(f)), v = Math.sin(rad(f)) * k; return add(p, [d[0] * c - d[1] * v, d[0] * v + d[1] * c], FIN); });
const heading = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

const stick = (g, look, p, q, color, thick) => g.line([add(p, [2.5, 5]), add(q, [2.5, 5])], { stroke: look.shadow, thick, alpha: 0.2 }).cord([p, q], thick, color, { cap: "round", light: 0.42 });
// a stick out of focus: soft spots laid along it, each fading like a bell curve. full is how dark they add up to in the middle
const BELL = range(11, (i) => [i / 10, (Math.exp(-3.4 * (i / 10) ** 2) - Math.exp(-3.4)) / (1 - Math.exp(-3.4))]);
function smear(g, p, q, color, r, full) {
  const [, y0, , y1] = g.env.view, long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.ceil(long / clamp(r * 0.24, 4, 9))), a = 1 - (1 - full) ** (long / n / (r * 0.96)), paints = BELL.map(([t, v]) => [t, alpha(color, clamp(a) * v)]);
  for (let i = 0; i <= n; i++) { const c = P(p, q, i / n); if (c[1] > y0 - r && c[1] < y1 + r) g.circle(c, r, { fill: g.radial(c, r, paints) }); }
}
// a rod and its fins. blur melts them, the way they look away from the center of the eye. shaft: false leaves the fins alone.
function rod(g, look, [a, b], f, blur = 0, shaft = true) {
  const u = heading(a, b), ends = [[a, u], [b, [-u[0], -u[1]]]], fins = ends.flatMap(([p, d]) => finTips(p, d, f).map((q) => [p, q]));
  if (blur > 0.002) { smear(g, a, b, look.iris, T / 2 + blur * 25, 0.9); for (const [p, q] of fins) smear(g, p, q, look.jet, T * 0.41 + blur * 40, lerp(0.95, 0.66, blur)); }
  const sharp = 1 - phase(blur, 0, 0.35);
  if (sharp > 0.01) g.with({ alpha: sharp }, () => {
    for (const v of fins) stick(g, look, ...v, look.jet, T * 0.82);
    if (shaft) stick(g, look, a, b, look.iris, T);
    for (const [p] of ends) g.circle(p, 3, { fill: shade(look.brass, 0.35), stroke: look.edge, width: 0.9 }).line([add(p, [-1.4, -1.4]), add(p, [1.4, 1.4])], { stroke: look.edge, width: 0.8 });
  });
}
function tack(g, look, p) {
  g.circle(add(p, [2.6, 5]), 6.6, { fill: look.shadow, alpha: 0.28 }).circle(p, 6.6, { fill: g.radial(add(p, [-2.4, -2.8]), 9.5, [[0, shade(look.brass, 0.75)], [0.35, shade(look.brass, 0.15)], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 });
}

const ABOVE = [0, 0.07, 1, 0.87]; // on a phone the rods fill everything above the words

export default {
  ask: "Why do fins make equal rods look unequal?",
  live: true, still: 0,
  opening: { gap: 190, push: 1, sway: 0, fa: 40, fb: 140, rules: 0, blur: 0, ends: 0, pins: 0, thread: 0, lay: 0, mid: 0, tape: 0 },
  frame: [-170, -165, 340, 330], tall: [-111, -168, 222, 336],
  title: { set: { gap: 104, push: 0, sway: 1 }, frame: [-280, -158, 560, 314], tall: [-132, -172, 264, 344], room: [0, 0.07, 1, 0.735], tallRoom: [0, 0.09, 1, 0.88] },
  beats: [
    { say: "Two rods stand side by side. The right one looks longer.", at: "l", set: {}, tallRoom: ABOVE },
    { say: "Lay a straightedge along the tops and another along the bottoms. Both rods reach both edges. They are equal.", at: "l", set: { rules: 1 }, tallRoom: ABOVE },
    { say: "Swing the fins straight out. Now the rods look equal too, and nothing but the fins has moved.", at: "r", set: { fa: 90, fb: 90 }, tallRoom: ABOVE },
    { size: "l", say: "Swing the fins the other way, and the short rod looks long.", at: "r", set: { fa: 140, fb: 40 }, tallRoom: ABOVE },
    { say: "The eye is sharp only at its very center. Everywhere else things blur, and the brain may take the end of a rod and its fins as one lump.", at: "tl", set: { gap: 136, blur: 1 }, frame: [-150, -178, 300, 150], tall: [-128, -200, 256, 420], tallRoom: [0, 0.2, 1, 1] },
    { say: "The brain seems to go by the middle of each lump. The dashed line is where both rods end. Folded fins pull the middle inside it. Flared fins pull it past.", at: "tl", set: { gap: 136, blur: 1, ends: 1, pins: 1 }, tallRoom: [0, 0.2, 1, 1] },
    { say: "From middle to middle, the left side is short and the right side is long. The brain's guess leans the same way, so equal rods look unequal.", at: "l", set: { blur: 1, ends: 1, pins: 1, thread: 1 }, frame: [-170, -165, 340, 330], tall: [-134, -166, 268, 332], tallRoom: [0, 0.06, 1, 0.84] },
    { say: "Lay the rods end to end, sharing the middle fins. They sit exactly halfway. But the lumps still pull, so the first half looks shorter.", at: "tl", set: { lay: 1, tape: 1 }, frame: [-262, -60, 546, 176], tall: [-90, -262, 190, 524], tallRoom: [0, 0.17, 1, 0.97] },
  ],
  play: { say: "Slide the middle fins until both halves look equal. Then press Measure to see how far off you are.", at: "tl", set: { lay: 1, mid: -58, tape: 0 }, frame: [-262, -60, 546, 176], tall: [-90, -262, 190, 524], tallRoom: [0, 0.17, 1, 0.97] },
  handles: [{ key: "mid", min: -100, max: 100, label: "Place of the middle fins", from: 9, value: (s) => { const k = Math.round((50 * (L + s.mid)) / L); return k === 50 ? "The middle fins sit exactly halfway" : `The first half takes ${k} percent of the length, the second ${100 - k}`; }, at: (s, env) => rods(s, env.tall)[0][1] }],
  buttons: [{ name: "measure", label: "Measure", from: 9, lasts: 3 }],
  thumb: 0, strip: [1, 3, 6, 7],
  draw(g, s, { look, view, t, tall, since }) {
    const pair = rods(s, tall), beat = (i) => { const w = clamp(Math.cos(TAU * (t / 10 - i * 0.018)) * 1.7, -1, 1); return lerp(1, Math.sin((w * TAU) / 4), s.sway); };
    const fin = (i) => { const f = Math.abs(i) % 2 ? s.fb : s.fa; return 90 + (f - 90) * beat(i); };
    const spot = (al, ac) => (tall ? [ac, al] : [al, ac]); // along the laid rods, and across them

    // two steel straightedges, one along the tops and one along the bottoms
    if (s.rules > 0) {
      const y = H + T / 2, a = (1 - phase(s.rules, 0, 0.8)) * 760, b = (1 - phase(s.rules, 0.2, 1)) * 760;
      rule(g, look, [165 - a, -y], [-165 - a, -y], { wide: 30, step: 11 });
      rule(g, look, [-165 + b, y], [165 + b, y], { wide: 30, step: 11 });
    }
    // one long rule under the laid rods, twenty steps from end to end
    if (s.tape > 0) {
      const off = 62 + (1 - phase(s.tape, 0.35, 1)) * 640, k = phase(s.tape, 0.85, 1);
      if (tall) rule(g, look, [off, L], [off, -L], { wide: 30, step: L / 10 }); else rule(g, look, [-L, off], [L, off], { wide: 30, step: L / 10 });
      if (k > 0) for (const al of [-L, 0, L]) g.line([spot(al, 12), spot(al, lerp(12, 60, k))], { stroke: look.ink, width: 1.1, dash: [3, 4], alpha: 0.8 });
    }

    // the rest of the row leaves to both sides
    if (s.push < 0.999) for (let i = -7; i <= 8; i++) if (i !== 0 && i !== 1) {
      const x = (i - 0.5) * s.gap + Math.sign(i - 0.5) * s.push * 620;
      rod(g, look, [[x, -H], [x, H]], fin(i));
    }
    if (s.ends > 0 && s.lay < 0.6) { const w = pair[1][0][0] + 64, l = Math.max(view[0], -w), r = Math.min(view[2], w); for (const k of [-1, 1]) g.line([[l, k * (H + T / 2)], [lerp(l, r, s.ends), k * (H + T / 2)]], { stroke: look.ink, width: 1.4, dash: [5, 5], cap: "butt" }); }
    const m = since?.measure ?? Infinity, out = Number.isFinite(m);
    pair.forEach((r, i) => rod(g, look, r, fin(i), s.blur, !out));

    // threads from pin to pin, then the pins
    if (s.pins > 0) {
      const at = pair.map(([a, b], i) => { const u = heading(a, b), k = inward(i ? s.fb : s.fa); return [add(a, u, k), add(b, u, -k)]; });
      at.forEach(([p, q], i) => { const k = phase(s.thread, 0.1 + i * 0.25, 0.7 + i * 0.25); if (k > 0) g.line([add(p, [2, 4]), add(P(p, q, k), [2, 4])], { stroke: look.shadow, thick: 5, alpha: 0.25 }).cord([p, P(p, q, k)], 5, look.petrol, { twist: 8, cap: "round" }); });
      at.forEach((v, i) => v.forEach((p, j) => tack(g, look, add(p, [0, -460 * (1 - phase(s.pins, 0.12 * (i + 2 * j), 0.62 + 0.12 * (i + 2 * j)))]))));
    }

    // Measure: both halves drop out of their fins and line up, one under the other
    if (out) {
      const A = L + s.mid, B = L - s.mid, d1 = phase(m, 0, 1), d2 = phase(m, 0.6, 1.6), slide = phase(m, 1.4, 2.4), a0 = lerp(0, 78, d1), b0 = lerp(0, 96, d2), from = lerp(s.mid, -L, slide);
      stick(g, look, spot(from, b0), spot(from + B, b0), look.iris, T);
      stick(g, look, spot(-L, a0), spot(-L + A, a0), look.iris, T);
      const k = phase(m, 2.3, 2.9), more = Math.abs(A - B) / Math.min(A, B), first = A > B, end = -L + Math.max(A, B), y = first ? 78 : 96;
      if (k > 0) g.label(more < 0.006 ? "Equal" : `${more < 0.095 ? (more * 100).toFixed(1) : Math.round(more * 100)}% longer`, tall ? [87, end + 24] : [end + 18, y + 0.5], { size: 17, bold: true, anchor: tall ? "middle" : "start", alpha: k });
    }
  },
  notes: {
    answer: "The eye is sharp only at its center, so most of a rod is a blur, and the brain may take each end and its fins as one lump. Folded fins pull the middle of that lump inside the rod. Flared fins pull it past the end. The guess at the length leans toward those middles, so equal rods look unequal. This is the Müller-Lyer illusion.",
    meet: [["The corner of a room", "Look at a far corner. The ceiling and floor lines flare away from it like the fins on the longer-looking rod. The near corner of a building has them folded back."], ["Fish", "Fish trained to swim to the longer line choose the one with flared fins."], ["Fingertips", "Raised on a card and felt with a finger, the figure fools the hand as well, even in people who have never seen."], ["First sight", "Children born blind, who gained their sight through surgery, fell for it soon afterward."]],
    number: ["1889", "The year Franz Carl Müller-Lyer, a German psychiatrist, published the figure. Researchers are still arguing over it."],
    wrong: ["You only see it if you grew up among square rooms.", "That was a famous idea from the 1960s. But fish, birds and lizards are fooled too, and curves or dots work in place of arrowheads. Pooled ends explain much of it. The full cause is not settled."],
    about: { name: "Müller-Lyer illusion", wiki: "https://en.wikipedia.org/wiki/M%C3%BCller-Lyer_illusion" }, see: ["optics/eye", "perception/cafe-wall", "cinema/forced-perspective"],
  },
};
