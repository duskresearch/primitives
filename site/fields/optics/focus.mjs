// A candle, a lens and a card on one brass rail. Light from every spot of the flame goes everywhere; the lens gathers what it catches
// from one spot back into one spot. All rays are traced through the glass as drawn, and the blur on the card is measured from them.
import { add, clamp, dist, dot, lerp, perp, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { blur, candle, dome, flame, light, lens, lit, ray, screen, screenAt, slab, trace, turned, wall } from "./parts.mjs";

const N = 1.52, DEPTHS = new Map();
// u: lens to flame. v: lens to the sharp picture. k: size of the candle. A phone gets the same things standing closer together.
const WIDE = { u: 280, v: 330, half: 100, k: 1.25, card: 122, wax: 96 }, TALL = { u: 175, v: 185, half: 88, k: 1.12, card: 126, wax: 368 };
/** Two faces that together send light from u to v. Each is the curve that turns a spreading beam into a level one. up: how far the lens is lifted. */
function glassFor(B, up) {
  const face = (x, r, index) => dome({ at: [x, -up], r, q: -N * N, half: B.half, does: "glass", index }), pair = (T) => [face(-T / 2, (N - 1) * (B.u - T / 2), [1, N]), face(T / 2, -(N - 1) * (B.v - T / 2), [N, 1])];
  if (!DEPTHS.has(B)) { let T = 30; for (let i = 0; i < 30; i++) { const [a, b] = pair(T); T = a.sag(B.half) - b.sag(B.half) + 6; } DEPTHS.set(B, T); }
  const T = DEPTHS.get(B), [a, b] = pair(T);
  return { at: [0, -up], dir: 0, half: B.half, thick: T, edge: 6, outline: [...a.pts(48), ...b.pts(48).reverse()], faces: [a, b], stops: [-1, 1].map((s) => wall([-20, s * B.half - up], [-20, s * (B.half + 30) - up], { does: "stop" })) };
}
/** Everything on the bench. s.lens: 1 the lens sits on its post, 0 it has been lifted off, up and out of the light. */
function place(s, tall) {
  const B = tall ? TALL : WIDE, off = 1 - s.lens, up = (tall ? 620 : 430) * off ** 1.5, L = glassFor(B, up), seat = up ? glassFor(B, 0) : L, u = B.u * s.u, v = B.v * s.v, k = B.k, floor = 33 * k + (B.wax + 19) * k, card = screenAt({ a: [v, -B.card], b: [v, B.card], wide: 150 * k, side: -1, near: 0.5 });
  const C = { at: [-u, floor], h: B.wax, k }, end = wall([v, -B.card], [v, B.card], { does: "screen" }), away = smooth(clamp(off / 0.45)), aim = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  // n rays from a spot on the flame, spaced evenly over the glass, or over the card once the glass is gone. Each is traced past the lens wherever it is now
  const spot = (y, n = 19) => range(n, (i) => { const q = lerp(-1, 1, i / (n - 1)), src = [-u, y], a = lerp(aim(src, seat.faces[0].point(q * 0.955 * B.half)), aim(src, [v, q * (B.card - 2)]), away); return trace(src, [Math.cos(a), Math.sin(a)], [L.faces, L.stops, end]); });
  // where the light from a spot lands when the lens is in its place, and how wide
  const lands = (y) => { const ys = range(19, (i) => trace([-u, y], sub(seat.faces[0].point(lerp(-0.955, 0.955, i / 18) * B.half), [-u, y]), [seat.faces, wall([v, -900], [v, 900], { does: "screen" })]).at(-1)[1]), m = ys.reduce((a, b) => a + b, 0) / 19; return { m, r: Math.sqrt((3 * ys.reduce((a, b) => a + (b - m) ** 2, 0)) / 19) }; };
  return { B, L, u, v, k, floor, card, C, spot, lands, off, up, rise: -up * (1 + v / u), one: (y, h) => trace([-u, y], sub(L.faces[0].point(h), [-u, y]), [L.faces, end]) };
}
const TIP = -25, FOOT = 25; // the spots we follow, measured from the middle of the flame, in candle units
/** What is on the card, in words. The marks on the rail are one centimeter apart. */
const sharpness = (A) => { const r = A.lands(0).r; return r < 4 ? "the flame is sharp" : `each spot of the flame is a patch ${Math.max(1, Math.round((2 * r) / 10))} cm wide`; };
/** A large line in rows that hold together, so a phone gives it the full width. The spaces after the longest row keep it clear of the marks at the page's edge. */
const rows = (...r) => r.map((s) => s.replaceAll(" ", "\u00a0")).join("\n");

export default {
  ask: "How does a curved lens bring light to one point?",
  live: true, still: 0.8,
  opening: { u: 1, v: 1, lens: 1, gold: 1, trio: 0, split: 0, pic: 1, rim: 0, mid: 0, all: 0, patch: 0, grips: 0 },
  frame: [-450, -230, 900, 520], tall: [-222, -196, 446, 730],
  title: { set: {}, room: [0, 0.04, 1, 0.66], frame: [-450, -192, 920, 418], tall: [-222, -180, 446, 700] },
  beats: [
    { say: "Hold a card near a candle and no picture appears. Every spot on the flame shines on every part of the card, all mixed together.", at: "bl", room: [0, 0.03, 1, 0.79], set: { lens: 0, gold: 0, pic: 0, trio: 1, split: 1 }, frame: [-440, -200, 890, 420], tall: [-222, -196, 446, 730] },
    { say: "Now follow the light from one spot. It spreads out, meets the lens, and comes back together at one spot on the card.", at: "bl", room: [0, 0.03, 1, 0.79], set: { pic: 0 } },
    { say: "Near the edge, the two sides of the glass slope toward each other like a wedge. A ray out here makes a big turn.", at: "r", set: { gold: 0, pic: 0, rim: 1 }, frame: [-92, -150, 200, 142], tall: [-92, -152, 184, 262] },
    { say: "In the middle, the two sides stand side by side, like a windowpane. This ray goes straight through.", at: "bl", room: [0.3, 0.06, 1, 0.95], set: { gold: 0, pic: 0, mid: 1 }, frame: [-92, -62, 184, 142], tall: [-84, -100, 168, 236] },
    { say: "In between, the slope grows little by little. The ray that strayed farthest is turned hardest, so they all meet at one point. That point is the focus.", at: "bl", room: [0, 0.04, 1, 0.84], set: { gold: 0, pic: 0, all: 1 }, frame: [-335, -145, 740, 320], tall: [-206, -186, 430, 706] },
    { say: "Every spot on the flame gets a spot of its own on the card. The light from the tip lands lowest, because it crosses over in the lens.", at: "bl", room: [0, 0.03, 1, 0.79], set: { gold: 0, trio: 1, split: 1, pic: 0.35 }, frame: [-440, -200, 890, 420], tall: [-222, -196, 446, 730] },
    { say: rows("Put all those spots", "together, and the flame  ", "appears, upside down."), size: "l", at: "r", set: { gold: 0, trio: 0.45, split: 1 }, frame: [190, -118, 210, 220], tall: [92, -158, 166, 300] },
    { say: "Bring the card too close and the rays land before they meet. Each spot becomes a round patch, the patches overlap, and the picture blurs.", at: "r", set: { gold: 0, trio: 1, split: 1, v: 0.52, patch: 1 }, frame: [6, -132, 260, 250], tall: [2, -164, 172, 306] },
  ],
  play: { say: "Slide the card until the flame is sharp. Then move the candle, and find the focus again.", at: "bl", room: [0, 0.03, 1, 0.82], set: { trio: 0, split: 0, gold: 1, patch: 0, v: 0.72, grips: 1 }, frame: [-460, -200, 970, 430], tall: [-240, -186, 514, 905] },
  handles: [
    { key: "v", min: 0.5, max: 1.26, label: "How far the card is from the lens", from: 9, value: (s, env) => { const A = place(s, env?.tall); return `The card is ${Math.round(A.v / 10)} cm from the lens, and ${sharpness(A)}`; }, at: (s, env) => { const A = place(s, env.tall); return [A.v, A.floor + 26]; }, drag: (p, s, env) => p[0] / (env.tall ? TALL : WIDE).v },
    { key: "u", min: 0.88, max: 1.3, label: "How far the candle is from the lens", from: 9, value: (s, env) => { const A = place(s, env?.tall); return `The candle is ${Math.round(A.u / 10)} cm from the lens, and ${sharpness(A)}`; }, at: (s, env) => { const A = place(s, env.tall); return [-A.u, A.floor + 26]; }, drag: (p, s, env) => -p[0] / (env.tall ? TALL : WIDE).u },
  ],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, t, tall } = env, A = place(s, tall), { B, L, k } = A, seen = A.off < 0.98, spots = [[TIP, look.enamel, 0.4 * s.trio], [FOOT, look.glass, 0.4 * s.trio], [0, look.light, 0.8 * s.gold + 0.4 * s.trio]], y = (f) => f * k * s.split;
    const land = A.lands(0), size = A.v / A.u, bare = smooth(clamp((A.off - 0.3) / 0.6));

    // ---- the rail, and what stands behind the light
    rail(g, look, A, env.view);
    screen(g, look, A.card, { color: mix(look.bone, look.ground, 0.5), thick: 9, show: (g, { w, h }) => {
      if (bare > 0) g.rect(-w / 2, -h / 2, w, h, { fill: g.radial([0, 0], h * 0.8, [[0, alpha(look.light, 0.42 * bare)], [1, alpha(look.light, 0.2 * bare)]]) });
      // the picture rides up and off the card with the lens
      if (A.rise > -2.4 * B.card) g.with({ at: [0, A.rise] }, () => {
        picture(g, look, A, land.r, size, t, s.pic);
        g.glow([0, 0], Math.max(16, land.r * 1.6), look.light, 0.9 * s.gold * (1 - s.pic));
        if (s.patch > 0) for (const [f, c] of spots) { const q = A.lands(y(f)); g.circle([0, q.m], q.r, { fill: alpha(c, 0.16), stroke: c, width: 2, alpha: s.patch }); }
      });
    } });
    candle(g, look, A.C, { t, glow: 0.8 });
    if (seen) lens(g, look, L, { part: "back" });

    // ---- light
    for (const [f, color, strength] of spots) if (strength > 0.004) light(g, look, A.spot(y(f)), { color, strength, lines: lerp(0.4, 0.75, s.trio), halo: f || s.gold * (1 - A.off * 6) < 0.01 ? 0 : 60 * s.gold * (1 - A.off * 6) });
    const thread = (h, a, c = look.light) => ray(g, look, A.one(0, h * B.half), { color: c, strength: a, width: tall && s.all > 0.5 ? 1.8 : 2.6, heads: !tall || s.all < 0.5 });
    if (s.all > 0) for (const h of [-0.92, -0.62, -0.31, 0, 0.31, 0.62, 0.92]) thread(h, s.all);

    // ---- glass and brass
    if (seen) lens(g, look, L, { part: "front" });
    if (s.grips > 0 && tall) front(g, look, A, (g) => picture(g, look, A, land.r, size, t, 1), s.grips);
    if (s.rim > 0) { wedge(g, look, A, -0.78, s.rim); turnOf(g, look, A, -0.78, s.rim, tall ? 44 : 56, true); thread(-0.78, s.rim); }
    if (s.mid > 0) { wedge(g, look, A, 0, s.mid); thread(0, s.mid); }
    if (s.all > 0) { for (const h of [-0.92, -0.62, -0.31, 0.31, 0.62, 0.92]) turnOf(g, look, A, h, s.all, tall ? 62 : 74, h < -0.4); g.glow(A.one(0, 1).at(-1), 46, look.light, 0.8 * s.all); }
  },
  notes: {
    answer: "Light leaves each spot of a flame in every direction. Where it meets the lens, the glass slopes, and the slope grows from the middle to the edge. Rays that strayed far are turned hard, and rays near the middle hardly turn. The amounts match, so all the light from one spot meets again at one point.",
    meet: [
      ["Your phone", "The camera slides its lens by less than a millimeter to focus, so that light from the face you tapped meets right on the sensor."],
      ["Reading glasses", "The lens in an aging eye gets stiff and can no longer bend light enough for a near page. Glasses do part of the bending first."],
      ["Movie theaters", "A projector does what the candle does here. A small bright picture, a lens, and a white screen placed where the light meets."],
      ["Lighthouses", "Run it backward. A lamp sits at the focus, and the glass sends its spreading light out to sea as one level beam."],
    ],
    number: ["1/107", "The bright spot a lens makes in sunlight is a picture of the Sun. It is about 1/107 as wide as its distance from the lens, so it is small and round, and never quite a point. It can burn skin and start a fire. Never look at the Sun through a lens."],
    wrong: ["A lens makes light stronger.", "It adds nothing. It takes light that was going to land on a wide patch of the card and sends it all to one spot. The rest of that patch goes dark."],
    about: { name: "Focus", wiki: "https://en.wikipedia.org/wiki/Focus_(optics)" }, see: ["optics/refraction", "optics/magnifier", "optics/eye", "optics/depth-of-field"],
  },
};

// ---- Things on the rail
/** On a phone the card is small, so its face is shown again below, turned toward the reader. */
function front(g, look, A, show, a) {
  const w = 80, h = 88, c = [A.v - 30 - 0.5 * (A.v - 160), A.floor + 150], y = A.floor + 42, box = [[c[0] - w, c[1] - h], [c[0] + w, c[1] - h], [c[0] + w, c[1] + h], [c[0] - w, c[1] + h]];
  g.with({ alpha: a }, () => {
    g.line([[[A.v - 16, y], box[0]], [[A.v + 16, y], box[1]]], { stroke: look.soft, width: 1, alpha: 0.6 });
    slab(g, look, box, mix(look.bone, look.ground, 0.5), { deep: 14, lean: -1 }); g.with({ clip: box }, () => g.with({ at: c, scale: 1.25 }, () => show(g)));
  });
}
function rail(g, look, A, [x0, , x1]) {
  const y = A.floor, a = Math.min(x0, -900) - 60, b = Math.max(x1, 900) + 60, k = A.k;
  slab(g, look, [[a, y + 14], [b, y + 14], [b, y + 34], [a, y + 34]], look.brass, { deep: 58 * k, lean: -1 });
  const ticks = (n, h) => range(Math.floor((b - a) / n), (i) => { const x = Math.ceil(a / n) * n + i * n; return [[x, y + 15], [x, y + 15 + h]]; });
  g.line(ticks(10, 5), { stroke: look.edge, width: 0.9, alpha: 0.6 }).line(ticks(50, 10), { stroke: look.edge, width: 1.4, alpha: 0.8 });
  // three sliders: candle, lens, card
  const slide = (x, w, knob = 0) => g.with({}, () => { slab(g, look, [[x - w, y], [x + w, y], [x + w, y + 38], [x - w, y + 38]], look.iron, { deep: 66 * k, lean: -1 }); if (knob) g.circle([x, y + 26], 11 * k, { fill: g.radial([x, y + 26], 14 * k, [[0, shade(look.enamel, 0.25)], [1, shade(look.enamel, -0.35)]], [x - 4, y + 21]), stroke: look.edge, width: 1.1 }); });
  slide(-A.u, 46 * k, 1);
  slide(0, 30 * k); g.with({ at: [-20 * k, y - 11 * k], rot: -Math.PI / 2 }, () => turned(g, look, [[0, 15 * k], [6, 15 * k], [10, 8 * k], [y - 11 * k - A.B.half + 10, 8 * k]], look.brass, { rot: -Math.PI / 2, creases: [2] }));
  slide(A.v, 30 * k, 1);
  g.with({ at: [A.v + 4, y - 11 * k], rot: -Math.PI / 2 }, () => turned(g, look, [[0, 15 * k], [6, 15 * k], [10, 8 * k], [y - 11 * k - A.B.card + 34, 8 * k]], look.brass, { rot: -Math.PI / 2, creases: [2] }));
}
/** What lands on the card: the flame, turned over, enlarged by the distances. r: how wide a patch each spot of it makes. */
function picture(g, look, A, r, size, t, a) {
  if (a <= 0.01) return; const m = size * A.k, soft = smooth(clamp((r - 4) / 6)), wax = clamp(1 - r / 14);
  g.with({ alpha: a }, () => {
    g.glow([0, 0], 120 * m + r, look.light, 0.32);
    // nearly sharp: the flame over and over, each a little beside the last, laid over one sharp flame until they hide it
    const sharp = () => g.with({ rot: Math.PI, scale: m }, () => {
      g.poly([[-15.5, 39], [15.5, 39], [17, 44], [17, 120], [-17, 120], [-17, 44]], { fill: g.linear([0, 39], [0, 118], [[0, alpha(mix(look.bone, look.light, 0.6), 0.9)], [1, alpha(look.light, 0)]]), alpha: wax }).line([[0, 40], [1, 33]], { stroke: look.edge, thick: 2.4, alpha: wax });
      flame(g, look, { at: [1, 33], h: 66, t, glow: 0 });
    }), hazy = smooth(clamp((r - 0.4) / 3));
    if (soft < 1) g.with({ alpha: 1 - soft }, () => { if (hazy < 1) sharp(); if (hazy > 0) g.with({ alpha: hazy }, () => blur(g, r, sharp, 30)); });
    // out of focus: every spot along the flame lands as a patch of its own, and the patches pile up
    if (soft > 0) range(30, (i) => { const u = i / 29, w = Math.sin(Math.PI * u ** 0.6), c = [0, (-33 + 66 * u) * m], R = r + 4 * m; g.circle(c, R, { fill: g.radial(c, R, [[0, mix(look.light, look.enamel, 0.12 + 0.3 * u)], [0.8, mix(look.light, look.enamel, 0.2 + 0.3 * u)], [1, alpha(look.enamel, 0)]]), alpha: soft * w * 0.17 * clamp(20 / r, 0.4, 1) }); });
  });
}
/** The tangents where a ray at height h goes in and comes out: a wedge near the rim, a windowpane in the middle. */
function wedge(g, look, A, h, a) {
  const p = A.one(0, h * A.B.half), [m, q] = [p[1], p[2]], up = (n) => { const d = perp(n); return d[1] < 0 ? d : [-d[0], -d[1]]; }, d = up(p.face[0]), e = up(p.face[1]), x = d[0] * e[1] - d[1] * e[0], long = A.B.half * 0.5;
  const meet = Math.abs(x) < 0.02 ? null : add(m, d, ((q[0] - m[0]) * e[1] - (q[1] - m[1]) * e[0]) / x), top = meet && dist(meet, m) < 200 ? [meet] : [add(m, d, long), add(q, e, long)], low = [add(q, e, -long), add(m, d, -long)];
  g.poly([low[1], ...top, low[0]], { fill: alpha(look.enamel, 0.3), alpha: a }).line([[low[1], top[0]], [low[0], top.at(-1)]], { stroke: look.enamel, width: 3, alpha: a });
}
/** How far a ray is turned: a slice of a circle between where it was heading and where it goes. */
function turnOf(g, look, A, h, a, r, label) {
  const p = A.one(0, h * A.B.half), i = unit(sub(p[1], p[0])), o = unit(sub(p[3], p[2])), x = i[0] * o[1] - i[1] * o[0]; if (Math.abs(x) < 1e-4) return;
  const w = sub(p[2], p[1]), c = add(p[1], i, (w[0] * o[1] - w[1] * o[0]) / x), b0 = Math.atan2(i[1], i[0]), b1 = Math.atan2(o[1], o[0]), deg = Math.abs(Math.asin(x)) * 57.29578, m = (b0 + b1) / 2;
  g.wedge(c, r, Math.min(b0, b1), Math.max(b0, b1), { fill: alpha(look.enamel, 0.42), stroke: look.enamel, width: 1.4, alpha: a }).line([c, add(c, i, r * 1.5)], { stroke: look.ink, width: 1.4, dash: [5, 5], alpha: 0.75 * a });
  if (label) g.label(`${Math.round(deg)}°`, add(c, [Math.cos(b0), Math.sin(b0)], r * 1.5 + 16 * g.px), { alpha: a, size: 14 });
}
