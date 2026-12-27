import { TAU, add, clamp, hash, lerp, mod, part, perp, range, smooth, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, plucked, string, swing } from "./parts.mjs";
import { finger } from "./_harmonics.mjs";
import { plucks, voices } from "./_sound.mjs";

// A musical bow: one string on a bent stick. It lies across the page, and on a phone everything is turned a quarter so the string runs down it.
const L = 900, H = L / 2, T = 7, AT = 0.1, PULL = -140;      // length, half of it, thickness, where it is pulled (a tenth of the way along), how far
const PARTS = plucked(AT, PULL, 18), size = (n) => PARTS[n - 1][1];   // the true size of every part of that pull
/** What is left of part n with a fingertip at u. A part survives if it already has a still point there. */
const left = (n, u) => Math.exp(-15 * Math.sin(n * Math.PI * u) ** 2);
const SLOW = 0.2, STILL = 2.25, BASE = 150, turnFor = (tall) => (tall ? ([x, y]) => [-y, x] : (p) => p);
const RISE = 300, R = (H * H + RISE * RISE) / (2 * RISE), HALF = Math.asin(H / R);   // the stick is part of a circle
const MISS = 2.5;                                            // a number of loops that does not fit
const WIDE = { frame: [-500, -330, 1000, 510], tall: [-165, -500, 500, 1000], tallRoom: [0.02, 0.06, 1, 0.79] };
const parts4 = { real: 0, a: 1, b: 1, c: 1, d: 1, amp: 1.5 };

/** What the string does at this moment, for the drawing and for the sound. Nothing fades into anything else: the parts settle to a straight string before the
 *  plucked string starts, and the plucked string turns into its biggest part by losing the small ones, the smallest first. */
function playing(s, t) {
  const melt = s.whole > 0 && s.real > 0, real = melt ? 1 : smooth((s.real - 0.56) / 0.44), free = melt ? 0 : 1 - smooth(s.real * 2.2);
  // a fingertip that comes and goes (tap), and four parts that take turns (turns)
  const d = mod(t - STILL + 5, 7.5), down = smooth(part(d, 1.9, 2.35)) * (1 - smooth(part(d, 6.8, 7.4))), dead = smooth(part(d, 2.3, 3.2)) * (1 - smooth(part(d, 7, 7.5)));
  const c = mod(t - STILL + 5.4, 6.6), press = smooth(s.tap > 0 && s.real === 0 ? part(s.press, 0, 0.5) : part(s.press, 0.7, 1)) * lerp(1, dead, s.tap);
  const on = [s.a, s.b, part(s.c, 0, 0.75), part(s.d, 0.25, 1), part(s.e, 0.8, 1)], dim = [s.f1, s.f2, 1, 1, 1];
  const all = on.map((k, i) => {
    const n = i + 1, stay = lerp(1, left(n, s.u), press), w = k * free, mine = smooth(part(c, i * 0.85, i * 0.85 + 0.25)) * (1 - smooth(part(c, i * 0.85 + 0.7, i * 0.85 + 1.1))), out = Math.max(mine, smooth(part(c, 3.6, 4.4)) * (1 - smooth(part(c, 6.2, 6.6))));
    return { n, k: clamp(w * 5) * dim[i] * lerp(1, clamp(stay * 1.6), press) * lerp(1, 0.45 + 0.55 * out, s.turns), amp: s.amp * size(n) * smooth(w) * stay * lerp(1, 0.22 + 0.78 * out, s.turns) };
  }).filter((p) => p.k > 0.004);
  return { all, real, melt, press, lift: s.tap * (1 - down) };
}

export default {
  ask: "How can one string play several notes at the same time?",
  live: true, still: STILL, thumb: 0, strip: [2, 4, 7, 8],
  opening: { real: 1, whole: 0, go: 1, a: 0, b: 0, c: 0, d: 0, e: 0, f1: 1, f2: 1, sum: 0, miss: 0, finger: 0, at: 0, u: 0.5, press: 0, tap: 0, turns: 0, amp: 1 },
  frame: WIDE.frame, tall: WIDE.tall,
  title: { set: { ...parts4, at: 1 }, frame: [-465, -290, 930, 580], room: [0, 0, 1, 0.97], tall: [-155, -478, 470, 930], tallRoom: [0, 0.03, 1, 0.74] },
  beats: [
    { say: "Pull a string to one side. It bends to a corner under your finger.", at: "br", set: { go: 0, finger: 1, at: 1 }, ...WIDE },
    { say: "Let go, and slow it down. The corner splits in two, and the pieces race to the ends and back.", at: "br", set: { at: 1 }, ...WIDE },
    { say: "That odd movement is a few simple ones added together. The biggest is the whole string, bowing to and fro.", set: { real: 0, a: 1, whole: 1, amp: 1.5 }, frame: [-465, -290, 930, 560], room: [0, 0, 1, 0.93], tall: WIDE.tall, tallRoom: WIDE.tallRoom },
    { say: "At the same time its two halves swing opposite ways, and the middle stays still. A shorter piece snaps back sooner, so the halves go twice as fast.", at: "bl", set: { real: 0, a: 1, f1: 0.3, b: 1, amp: 1.5 }, frame: [-285, -152, 570, 304], tall: [-150, -230, 300, 480] },
    { say: "The thirds, in amber, go three times as fast, and the quarters, in ivory, four times. Faster swings make a higher note.", at: "bl", set: { real: 0, a: 0, f1: 0.3, b: 1, f2: 0.22, c: 1, d: 1, amp: 1.9 }, frame: [-480, -190, 960, 370], room: [0, 0.04, 1, 0.9], tall: WIDE.tall, tallRoom: WIDE.tallRoom },
    { say: "The ends are tied down, so only whole loops fit.", at: "bl", set: { real: 0, b: 1, c: 1, d: 1, miss: 1, amp: 1.5 }, frame: [136, -150, 404, 250], tall: [-130, 40, 270, 450], tallRoom: [0, 0.05, 1, 0.82] },
    { say: "At every point the parts add up, tip to tail. These four come close to the real string already, and smaller ones sharpen its corner.", at: "br", set: { real: 1, sum: 1, amp: 1.35 }, frame: [-478, -212, 520, 340], room: [0, 0.02, 1, 0.84], tall: [-190, -478, 340, 560], tallRoom: [0, 0.05, 1, 0.85] },
    { say: "A light touch stops the whole string and the thirds, because they need the middle to move. The halves and quarters have a still point there, so their higher notes ring on.", at: "bl", set: { ...parts4, finger: 1, press: 1, tap: 1 }, frame: [-350, -145, 500, 290], tall: [-190, -230, 340, 480] },
    { say: "The parts swing at once, each at its own speed, and each speed is a note.", size: "l", at: "bc", set: { ...parts4, turns: 1 }, ...WIDE, tallRoom: [0.02, 0.06, 1, 0.77] },
  ],
  play: { say: "Only the parts with a still point\nunder the fingertip keep swinging.\nSlide it and find the thirds,\nthe quarters and the fifths.", at: "br", set: { ...parts4, e: 1, finger: 1, press: 1, amp: 1.9, turns: 0 }, ...WIDE, frame: [-492, -330, 1110, 540], tallRoom: [0.02, 0.06, 1, 0.77] },
  handles: [{ key: "u", min: 0.185, max: 0.5, label: "Where the fingertip rests, as a share of the string", from: 10, at: (s, env) => turnFor(env.tall)([lerp(-H, H, s.u), 74]),
    value: (s) => { const on = ["", "", "halves", "thirds", "quarters", "fifths"].filter((w, n) => w && left(n, s.u) > 0.35); return `${Math.round(s.u * 100)} percent of the way along. ${on.length ? `The ${on.join(" and the ")} keep swinging` : "Every part is stopped"}`; } }],
  audioLabel: "Hear the string",
  // One tone for each part, as loud as that part swings. The plucked string sounds like a plucked string. A string that is held still is silent.
  audio(ac, out) {
    const v = voices(ac, out, 5, "pure"), pick = plucks(ac, out); let last = -9;
    return { update(s, env) {
      const p = playing(s, env.t), loud = [0, 0, 0, 0, 0]; for (const { n, k, amp } of p.all) loud[n - 1] = Math.min(k * 1.4, 1) * Math.sqrt(Math.abs(amp / (1.5 * size(1)))); if (p.melt) loud[0] = smooth((s.whole - 0.5) * 2);
      loud.forEach((l, i) => v.set(i, BASE * (i + 1), l));
      if (p.real > 0.8 && s.go > 0.3 && s.whole < 0.3) { if (ac.currentTime - last > 4.4) { last = ac.currentTime; pick(BASE, { long: 4.5, loud: 0.8 }); } } else last = -9;
    }, stop() { v.stop(); } };
  },
  draw(g, s, env) {
    const { look, t, tall, view } = env, M = turnFor(tall), q = t * SLOW, a = M([-H, 0]), b = M([H, 0]), P = playing(s, t), parts = P.all, real = P.real;
    const color = [look.string, look.cobalt, look.amber, look.ivory, look.ebony], shadow = [8, 11];
    stick(g, look, M, tall);
    // the long exposure of each part, printed over the others, and then each part as it is now
    const plain = real > 0 ? 0 : 1 - Math.max(0, ...parts.map((p) => p.k / (p.n < 3 ? [s.f1, s.f2][p.n - 1] : 1))); if (plain > 0.004) g.with({ alpha: plain }, () => string(g, look, a, b, { thick: T, shadow }));
    for (const { n, k, amp, c } of parts.map((p) => ({ ...p, c: color[p.n - 1] }))) lens(g, M, c, k, (u) => amp * Math.sin(n * Math.PI * u));
    for (const { n, k, amp } of parts) string(g, look, a, b, { modes: [[n, 1]], amp, t: q, thick: T, color: color[n - 1], ghosts: n < 2 ? 25 : 15, live: 0, blur: k * (n < 2 ? 1.6 : 1) });
    for (const { n, k, amp } of parts) g.with({ alpha: k }, () => string(g, look, a, b, { modes: [[n, 1]], amp, t: q, thick: T, color: color[n - 1], ghosts: 0, shadow, n: 110 }));
    if (s.sum > 0.01) rods(g, look, M, color, q, s.sum, s.amp * real);
    if (real > 0) {
      const gone = (n) => (n < 2 ? 1 : 1 - smooth(part(s.whole, 0.5 - 0.03 * n, 0.88 - 0.03 * n))), list = PARTS.map(([n, v]) => [n, v * gone(n) * (n > 4 && s.sum > 0 ? 0 : 1)]), big = real * lerp(1, s.amp, s.sum > 0 ? 1 : smooth(s.whole));
      // it starts from the corner under the finger and runs on to where the clock has it, there and back
      const go = smooth(part(s.go, 0.12, 1)), bent = 1 - smooth(part(s.go, 0, 0.25)), shape = (u, w) => big * lerp(swing(u, Math.abs(mod(w + 0.5, 1) - 0.5) * go, list), PULL * (u < AT ? u / AT : (1 - u) / (1 - AT)), bent), round = smooth(part(s.whole, 0.5, 0.95));
      if (round > 0) lens(g, M, look.string, round, (u) => big * list[0][1] * Math.sin(Math.PI * u));
      string(g, look, a, b, { shape, t: q, thick: T, ghosts: go > 0 && !s.sum ? 25 : 0, blur: Math.min(1, go * 2) * lerp(1, 1.6, round), shadow, n: 180 });
    }
    if (s.miss > 0) misfit(g, look, M, q, s.miss);
    lash(g, look, M);
    if (s.finger > 0) { // it comes in from the edge of the page and leaves the same way
      const pulls = s.at > 0 && s.real < 1, here = smooth(pulls ? part(s.finger, 0.3, 0.6) : part(s.finger, s.at > 0 ? 0.62 : 0.45, s.at > 0 ? 1 : 0.95)), y = lerp(5, -PULL, s.at * real) + 74 * P.lift, away = (tall ? -view[0] : view[3]) - y + 50;
      finger(g, look, M, [lerp(-H, H, lerp(s.u, AT, s.at)), y + (1 - here) * Math.max(60, away)]);
    }
  },
  notes: {
    answer: "A string tied at both ends can swing as a whole, in halves, in thirds, in quarters and so on. A plucked string does many of these at once. Each smaller part swings faster, so it makes a higher note. These notes are called harmonics, and the ear blends them into one sound.",
    meet: [
      ["The musical bow", "The instrument drawn here is about as simple as one can be, a stick and a string. Some players in southern Africa hold it to the mouth, and the shape of the mouth brings out one harmonic after another as a tune."],
      ["Guitars", "Rest a finger lightly over the twelfth fret, pluck, and lift the finger away. The halves go on ringing, one octave up."],
      ["Bugles", "A bugle has no valves. Every note in a bugle call is a harmonic of the same tube of air, chosen with the lips."],
      ["Your voice", "Your vocal folds make a long row of harmonics. Your mouth turns some up and some down, and that is how an ah differs from an ee."],
    ],
    number: ["1 2 3 4", "The harmonics of a string swing at one, two, three and four times its slowest rate, and so on up. A string that swings 150 times a second also swings at 300, 450 and 600."],
    wrong: ["A plucked string swings as one smooth arch.", "An arch is only its biggest part. The real string carries a corner that runs from end to end, because the halves, thirds and quarters swing at the same time."],
    about: { name: "Harmonic", wiki: "https://en.wikipedia.org/wiki/Harmonic" }, see: ["music/octave", "music/timbre", "mathematics/sine-wave"],
  },
};

/** A point on the stick: k from -1 to 1 along it (a little past 1 for the tips), v is how far outward from its middle line. */
const onStick = (k, v = 0) => { const a = k * HALF; return [(R + v) * Math.sin(a), R - RISE - (R + v) * Math.cos(a)]; };
const wide = (k) => lerp(19, 9.5, Math.abs(k) ** 1.6);
function stick(g, look, M, tall) {
  const ks = range(121, (i) => lerp(-1.075, 1.075, i / 120)), W = mix(look.rosewood, look.amber, 0.1), side = (v) => ks.map((k) => M(onStick(k, v * wide(k)))), body = [...side(1), ...side(-1).reverse()];
  cast(g, look, body, [13, 18], 0.4); g.poly(body, { fill: W, stroke: look.edge, width: 1.4 });
  // round: a lit band and a shaded band along it, on the sides that face the light
  const face = (v) => ks.map((k) => { const p = onStick(k), n = M(unit(sub(onStick(k, 1), p))), lit = -(n[0] * 0.55 + n[1] * 0.83); return M(onStick(k, v * lit * wide(k))); });
  g.with({ clip: body }, () => { for (const [v, w, c, a] of [[-0.95, 15, -0.42, 0.5], [-0.7, 10, -0.3, 0.45], [0.45, 13, 0.24, 0.6], [0.55, 5, 0.6, 0.7]]) g.line(face(v), { stroke: shade(W, c), thick: w, alpha: a }); });
  g.with({ clip: body }, () => g.line(range(9, (i) => ks.slice(0, 116).map((k, j) => M(onStick(k, (i / 4 - 1) * wide(k) + Math.sin(j * 0.23 + i * 2.1) * 1.2)))), { stroke: shade(W, -0.5), width: 0.8, alpha: 0.4 }));
  // three joints where branches were cut away
  for (const k of [-0.56, 0.21, 0.74]) { const p = M(onStick(k, 2)), r = tall ? Math.PI / 2 : 0; g.ellipse(p, 11, 6.5, { fill: shade(W, -0.28), stroke: shade(W, -0.55), width: 1 }, k * HALF + r).ellipse(add(p, [-1, -1]), 6, 3.2, { fill: shade(W, 0.16) }, k * HALF + r); }
}
/** The string's own end, wound around the stick. */
function lash(g, look, M) {
  for (const e of [-1, 1]) { const turn = (j) => { const k = e * (1.0 - 0.006 + j * 0.0125), w = wide(k) + 2.2; return [onStick(k, -w), onStick(k + e * 0.004, w)].map(M); }; const all = range(5, turn); g.line(all.map((l) => l.map((p) => add(p, [2.5, 3.5]))), { stroke: look.shadow, thick: T, alpha: 0.35 }); for (const l of all) g.cord(l, T, look.string, { light: 0.55, cap: "round" }); }
}
/** Everywhere a part goes, as a pale film. */
const lens = (g, M, c, k, f) => { const side = (e) => range(97, (i) => M([lerp(-H, H, i / 96), e * f(i / 96)])); g.poly([...side(1), ...side(-1).reverse()], { fill: c, alpha: 0.17 * k }); };
/** Tip to tail: how far each part has moved the string here, one colored rod after another. The last one ends on the string. They grow one after another. */
function rods(g, look, M, color, q, a, amp) {
  g.line([M([-H, 0]), M([lerp(-H, H, smooth(part(a, 0.4, 0.8))), 0])], { stroke: look.edge, width: 1.1, alpha: 0.7 });
  for (let i = 1; i < 24; i++) { const u = i / 24, x = lerp(-H, H, u); let y = 0; for (let n = 1; n <= 4; n++) {
    const d = -amp * size(n) * Math.sin(n * Math.PI * u) * Math.cos(TAU * n * q) * smooth(part(a, 0.5 + n * 0.06, 0.7 + n * 0.07)), X = x + (n - 4) * 8.4, l = [M([X, y]), M([X, y + d])], c = color[n - 1], e = Math.sign(d) * g.px, lit = M([-1.6, 0]);
    if (Math.abs(d) > 1.2) g.line(l.map((p) => add(p, [2.5, 3.5])), { stroke: look.shadow, thick: 7, alpha: 0.22, cap: "butt" }).line(l, { stroke: look.edge, thick: 7 + 2 * g.px, cap: "butt" }).line([M([X, y + e]), M([X, y + d - e])], { stroke: c, thick: 7, cap: "butt" }).line([M([X, y + e]), M([X, y + d - e])].map((p) => add(p, lit)), { stroke: shade(c, 0.45), thick: 1.5, alpha: 0.8, cap: "butt" }); y += d; } }
}
/** Two and a half loops: the far end of the string would have to swing about its knot. */
function misfit(g, look, M, q, a) {
  const c = mix(look.ebony, look.ground, 0.24), rise = smooth(part(a, 0.56, 0.98)), k = clamp((a - 0.52) * 9), f = (w) => range(140, (i) => { const u = i / 139; return M([lerp(-H, H, u), -size(2) * 1.15 * rise * Math.sin(MISS * Math.PI * u) * Math.cos(TAU * w)]); });
  for (let i = 0; i < 13; i++) g.line(f((i + 0.3) / 13), { stroke: c, thick: T * 0.8, alpha: k * 0.12 * rise, cap: "butt" });
  const now = f(q * 2.5 + 0.35), e = now.at(-1), d = unit(sub(e, now.at(-6))), n = perp(d);
  g.with({ alpha: k }, () => { g.line(now.map((p) => add(p, [8, 11])), { stroke: look.shadow, thick: T * 1.2, alpha: 0.3, cap: "butt" }).line([-1, -0.35, 0.3, 1].map((k) => [e, add(add(e, d, 13 - Math.abs(k) * 4), n, k * 7)]), { stroke: look.edge, thick: 2.6 }).line([-1, -0.35, 0.3, 1].map((k) => [e, add(add(e, d, 12.4 - Math.abs(k) * 4), n, k * 6.8)]), { stroke: c, thick: 1.5 }); g.cord(now, T, c, { light: 0 }).line(now.map((p) => add(p, [-T * 0.14, -T * 0.16])), { stroke: shade(look.ivory, 0.4), thick: T * 0.15, alpha: 0.45, cap: "butt" }); });
}
