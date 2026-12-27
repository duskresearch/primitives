import { TAU, clamp, hash, lerp, part, phase, polar, range, through, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cells, grain, proteins, web } from "./parts.mjs";

// One lump of dough, held up to a lamp by two hands in a dark kitchen. pull: how far the hands are apart, 0 to 1. knead: 0 only stirred, 1 kneaded.
const W0 = 128, H0 = 114;
const size = (s, tall) => { const w = tall ? lerp(108, 178, s.pull) : lerp(W0, 300, s.pull), h = tall ? lerp(142, 208, s.pull) : lerp(H0, 160, s.pull), k = s.press ?? 0; return { W: w * (1 - 0.3 * k), H: h * (1 + 0.15 * k), w, h }; };
/** How far this dough can be pulled before it tears. */
const limit = (s) => lerp(0.1, 0.88, s.knead);
const edgeAt = (x, D, s, e) => { const q = clamp(Math.abs(x) / D.W), end = 34; return e * ((D.H - end) * (1 - q ** 2.3) ** 0.78 + end * (1 - q ** 9) ** 0.5) + e * (1 - s.knead) * 6 * (wobble(x * 0.05 + 9, e + 5) + 0.7 * wobble(x * 0.17, e + 8)) * (1 - q ** 6); };
/** Half the width of the tear at height y. It opens in the middle and runs to the edges. */
const gapAt = (y, D, tear, s) => { const q = clamp(Math.abs(y) / D.H), w = tear * Math.min(96, D.w * 0.52) - 58 * (1 - tear) * q * q - 10 * (1 - tear); return Math.max(0, w) * (0.75 + 0.25 * q); };
function sheet(D, s, tear) {
  const xs = range(61, (i) => lerp(0, 1, i / 60)), half = (e) => {
    const top = xs.map((u) => { const x = e * Math.sin((u * Math.PI) / 2) * D.W; return [x, edgeAt(x, D, s, -1)]; }), low = xs.map((u) => { const x = e * Math.sin((u * Math.PI) / 2) * D.W; return [x, edgeAt(x, D, s, 1)]; });
    const w0 = e * gapAt(D.H, D, tear, s), y0 = edgeAt(w0, D, s, -1), y1 = edgeAt(w0, D, s, 1), torn = range(61, (i) => { const y = lerp(y1, y0, i / 60), w = gapAt(y, D, tear, s), k = clamp(w / 24); return [e * (w - 0.3 * (w === 0 ? 1 : 0)) + k * (9 * wobble(y * 0.07, 3 + e) + 3 * wobble(y * 0.23, 6 + e)), y]; });
    // where the tear has eaten into the edge, the outline starts at the tear
    const from = (list, w) => list.filter((p) => e * p[0] > e * w);
    return { rim: [...from(top, torn.at(-1)[0]), ...from(low, torn[0][0]).reverse()], torn };
  };
  return [half(-1), half(1)];
}

const NET = web([-W0 - 14, -H0 - 14, W0 + 14, H0 + 14], { gap: 27, uneven: 0.55, seed: 3 });
// Before any kneading some of the wound chains already sit together in small clumps of two: pair up neighbors that lie close.
for (const [i, q] of NET.entries()) {
  if (q.mid || hash(i, 12) > 0.6) continue;
  const d = (o) => Math.hypot(o.at[0] - q.at[0], o.at[1] - q.at[1]), o = NET.filter((o) => o !== q && !o.mid && d(o) < 24).sort((a, b) => d(a) - d(b))[0]; if (!o) continue;
  const n = d(o) || 1, dir = [(o.at[0] - q.at[0]) / n, (o.at[1] - q.at[1]) / n], mid = [(o.at[0] + q.at[0]) / 2, (o.at[1] + q.at[1]) / 2]; q.mid = o.mid = mid; q.off = [-4 * dir[0], -4 * dir[1]]; o.off = [4 * dir[0], 4 * dir[1]];
}
// Wheat has starch grains of two sizes, large flat ones and many small round ones.
const GRAINS = cells([-W0, -H0, W0, H0], { gap: 13.5, wall: 1, uneven: 0.9, seed: 6 }).map((c, i) => ({ at: c.at, r: hash(i, 4) < 0.56 ? 4.3 + 1.7 * hash(i, 5) : 1.7 + 0.8 * hash(i, 7), seed: i + 1 }));

/** A finger: a line of points, thick at the root and round at the tip. */
function finger(points, r0, r1) {
  const n = points.length, at = points.map((p, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = i / (n - 1), r = lerp(r0, r1, u) + 1.6 * Math.sin(u * Math.PI * 2.4); return { p, n: [-(b[1] - a[1]) / d, (b[0] - a[0]) / d], r }; }), tip = at[n - 1], a0 = Math.atan2(tip.n[1], tip.n[0]);
  return [...at.map(({ p, n: m, r }) => [p[0] + m[0] * r, p[1] + m[1] * r]), ...range(9, (i) => polar(tip.r, a0 - ((i + 1) / 10) * Math.PI, tip.p)), ...[...at].reverse().map(({ p, n: m, r }) => [p[0] - m[0] * r, p[1] - m[1] * r])];
}
const bend = (a, b, c, n = 22) => range(n, (i) => { const t = i / (n - 1); return [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]]; });
const FINGERS = [[[72, -44], [20, -74], [-50, -66], 15, 11], [[70, -18], [10, -36], [-74, -30], 16, 11.5], [[70, 12], [10, 8], [-70, 10], 15.5, 11], [[74, 40], [20, 44], [-44, 44], 13.5, 9.5]].map(([a, b, c, r0, r1]) => finger(bend(a, b, c), r0, r1));
const PALM = through([[250, -37], [190, -39], [150, -50], [112, -66], [78, -64], [56, -50], [48, -10], [52, 36], [70, 56], [104, 60], [146, 50], [190, 40], [250, 39]], 7), THUMB = finger(bend([122, 30.5], [58, 27.5], [-24, -8]), 25, 14.5), SLEEVE = [[214, -50], [900, -78], [900, 82], [214, 52]];
const place = (list, e, x) => list.map(([a, b]) => [x + e * a, b]);
function hand(g, look, x, e, which, on) {
  const skin = mix(look.shell, look.crust, 0.22), put = (l) => place(l, e, x), pen = { stroke: look.edge, width: 1.3 };
  if (which === "back") {
    for (const f of FINGERS) g.poly(put(f), { fill: shade(skin, -0.06), ...pen });
    g.poly(put(PALM), { fill: g.linear([0, -62], [0, 62], [[0, shade(skin, 0.24)], [0.45, skin], [1, shade(skin, -0.26)]]), ...pen });
    g.line(put(bend([150, -18], [112, -8], [84, 30])), { stroke: shade(skin, -0.45), width: 1, alpha: 0.6 });
    const cuff = put(SLEEVE); g.poly(cuff, { fill: g.linear([0, -60], [0, 70], [[0, shade(look.water, 0.24)], [0.4, look.water], [1, shade(look.water, -0.32)]]), ...pen });
    g.line([put([[238, -51], [238, 53]]), put([[243, -51], [243, 53]])], { stroke: shade(look.water, -0.5), width: 0.9, alpha: 0.7 });
    for (const k of [0.2, 0.42, 0.7]) g.line(put(bend([262 + 60 * k, lerp(-48, 40, k)], [360, lerp(-40, 30, k)], [470, lerp(-58, 60, k)])), { stroke: shade(look.water, -0.45), width: 1, alpha: 0.5 });
  } else {
    const thumb = put(THUMB); g.with({ clip: on }, () => g.with({ at: [5, 7] }, () => g.poly(thumb, { fill: look.edge, alpha: 0.18 })));
    g.poly(thumb, { fill: g.linear([0, -62], [0, 62], [[0, shade(skin, 0.24)], [0.45, skin], [1, shade(skin, -0.26)]]) }).line(thumb.slice(7, -3), pen);
    g.poly(put(range(28, (i) => { const [x, y] = [11 * Math.cos((i / 28) * TAU), 8 * Math.sin((i / 28) * TAU)]; return [-17 + 0.91 * x - 0.41 * y, -5 + 0.41 * x + 0.91 * y]; })), { fill: mix(skin, look.white, 0.5), stroke: shade(skin, -0.4), width: 0.9 });
    g.line([put(bend([22, -2], [26, 8], [24, 18], 8)), put(bend([28, 0], [32, 10], [30, 19], 8))], { stroke: shade(skin, -0.45), width: 0.9, alpha: 0.6 });
  }
}

// Two chains stick together here: the middle knot of one of them, where it lies once the dough has been pushed around for a while.
const slideAt = (y, knead) => 11 * Math.sin(clamp(knead) * Math.PI) * Math.sin(y * 0.09), late = (q) => 0.38 * hash(q.seed, 3);
const KNOT = NET.flatMap((q) => q.knots.map((k) => ({ k, q }))).filter(({ k, q }) => Math.hypot(k[0], k[1] * 1.4) < 46 && late(q) < 0.16 && NET.some((o) => o !== q && late(o) < 0.2 && o.knots.some((p) => Math.hypot(p[0] - k[0], p[1] - k[1]) < 0.01))).sort((a, b) => Math.hypot(...a.k) - Math.hypot(...b.k))[0]?.k ?? NET[20].knots[1];
const [kx, ky] = [KNOT[0] + slideAt(KNOT[1], 0.66), KNOT[1]], [tx, ty] = [KNOT[0] * (108 / W0) + slideAt(KNOT[1], 0.66), KNOT[1] * (142 / H0)];

const TITLE = { frame: [-440, -205, 880, 410], tall: [-204, -222, 408, 444] };
const gives = (s) => part(s.pull, limit(s), limit(s) + 0.2);
export default {
  ask: "Why does kneaded dough stretch when plain wet flour only tears?",
  live: true, still: 0.4,
  opening: { knead: 0, pull: 0 },
  frame: TITLE.frame, tall: TITLE.tall,
  title: { set: { knead: 1, pull: 0.86 }, flood: "edge", ...TITLE, room: [0.02, 0.05, 0.98, 0.7] },
  beats: [
    { say: "Pull on flour and water, freshly mixed,\nand it tears.", at: "tl", flood: "edge", set: { pull: 0.32 }, frame: [-370, -190, 740, 390], tall: [-204, -222, 408, 444] },
    { say: "Up close, most of it is starch, in smooth grains. Between them lie the proteins, long chains wound up in balls and small clumps. No clump is joined to the next.", at: "bl", flood: "dough", frame: [-50, -32, 100, 58], tall: [-34, -42, 68, 84] },
    { say: "Kneading drags the chains out long. Where the orange spots of two chains meet, they stick.", at: "br", flood: "dough", set: { knead: 0.66 }, frame: [kx - 25, ky - 16, 50, 29], tall: [tx - 17, ty - 22, 34, 44] },
    { say: "After about ten minutes of kneading, every chain is tied to others. They make one net that runs through the whole dough. This net is gluten.", at: "bl", flood: "dough", set: { knead: 1 }, frame: [-60, -38, 120, 70], tall: [-42, -53, 84, 106] },
    { say: "Pull, and the kinked chains straighten out while the links hold. Let go, and they kink up again. That is the stretch.", at: "br", flood: "dough", set: { knead: 1, pull: 0.74 }, frame: [-60, -38, 120, 70], tall: [-42, -53, 84, 106] },
    { say: "The net spreads each pull over thousands of links, so no one spot gives way.", size: "l", at: "bl", flood: "edge", set: { knead: 1, pull: 0.86 }, ...TITLE },
  ],
  play: { say: "Pull the hand out until the dough tears. Then knead it and see how much farther it goes.", at: "bl", flood: "edge", set: { knead: 0.3, pull: 0.2 }, ...TITLE },
  handles: [{ key: "pull", min: 0, max: 1, label: "How far the dough is pulled", from: 7, value: (s) => { const k = gives(s); return `Pulled ${Math.round(s.pull * 100)} percent of the way. ${k > 0.9 ? "The dough has torn in two" : k > 0 ? "A tear is opening in the middle" : s.pull > 0.6 ? "It holds, and the lamp shines through it" : "The dough holds"}`; }, at: (s, env) => [size(s, env?.tall).W + (env?.tall ? 16 : 78), env?.tall ? 8 : 14] }],
  buttons: [{ name: "knead", label: "Knead", says: "The hands push the dough together three times. It is smooth now, with a net all through it", from: 7, lasts: 1.8, set: { knead: 1, pull: 0.08 } }, { name: "fresh", label: "Start with fresh dough", says: "The hands hold a rough new lump that has not been kneaded", from: 7, lasts: 1, set: { knead: 0, pull: 0 } }],
  draw(g, s0, env) {
    const { look } = env, t = env.t ?? 0, v = env.view, beat = env.since?.knead ?? Infinity, press = beat < 1.8 ? Math.sin((beat / 0.6) * Math.PI) ** 2 * (1 - beat / 3) : 0, s = { ...s0, press }, D = size(s, env.tall), tear = gives(s), sx = D.W / W0, sy = D.H / H0; // three pushes, turning the dough a little each time
    g.flood(look.edge); g.with({ rot: press * 0.13 * (beat % 1.2 < 0.6 ? 1 : -1) }, () => {
    // the lamp
    const lamp = env.tall ? 198 : 190, c0 = [0, -4]; g.circle(c0, lamp * 2.3, { fill: g.radial(c0, lamp * 2.3, [[0.34, alpha(mix(look.butter, look.yolk, 0.45), 0.72)], [0.46, alpha(mix(look.butter, look.yolk, 0.7), 0.4)], [0.66, alpha(look.yolk, 0.12)], [1, alpha(look.yolk, 0)]]) });
    g.circle(c0, lamp + 9, { fill: g.linear([-lamp, -lamp], [lamp, lamp], [[0, shade(look.butter, 0.45)], [0.5, look.butter], [1, mix(look.butter, look.crust, 0.42)]]), stroke: look.edge, width: 1.2 }).circle(c0, lamp, { fill: g.radial(c0, lamp, [[0, shade(look.white, 0.75)], [0.66, look.white], [1, mix(look.white, look.butter, 0.55)]]), stroke: shade(look.butter, -0.4), width: 1 });
    const halves = sheet(D, s, tear), shapes = halves.map((h, i) => (i ? [...h.rim, ...h.torn] : [...h.rim, ...h.torn].reverse()));
    for (const e of [-1, 1]) hand(g, look, e * D.W, e, "back");
    // Pulled out, the same dough covers more, so it is thinner, most of all in the middle. Light fades with thickness.
    const thin = (W0 * H0) / (D.w * D.h) * (env.tall ? 1.02 : 1), dim = (k) => 1 - Math.exp(-5.4 * thin * lerp(1, k, s.pull)), body = mix(look.dough, look.crust, 0.06), at = (k, c) => alpha(c, dim(k)), glow = phase(s.pull, 0.2, 0.9), gold = mix(body, look.butter, 0.55 * glow);
    g.with({ clip: shapes }, () => {
      g.with({ scale: [D.W / 100, D.H / 100] }, () => g.circle([0, 0], 160, { fill: g.radial([0, 0], 128, [[0, at(0.1, shade(gold, 0.16))], [0.38, at(0.16, gold)], [0.6, at(0.6, mix(gold, body, 0.7))], [0.78, at(2.4, body)], [1, at(8, shade(body, -0.18))]], [-6, -10]) }));
      for (const e of [-1, 1]) for (const f of FINGERS) g.poly(place(f, e, e * D.W), { fill: look.crust, alpha: 0.05 + 0.2 * glow });
      inner(g, look, s, v, sx, sy, glow, t);
      for (const { rim } of halves) { g.line(rim, { stroke: shade(body, 0.62), thick: 7, alpha: 0.5 }); g.with({ at: [-3, -7] }, () => g.line(rim, { stroke: shade(body, -0.42), thick: 5, alpha: 0.3 })); }
    });
    halves.forEach(({ rim, torn }, i) => {
      g.line(rim, { stroke: look.edge, width: 1.5 });
      const open = torn.filter((p) => Math.abs(p[0]) > 0.9); if (open.length === torn.length) g.poly(shapes[i], { stroke: look.edge, width: 1.4, join: "round" }); if (open.length > 1) g.with({ clip: shapes[i] }, () => g.line(open.map(([x, y]) => [x + (i ? 5 : -5), y]), { stroke: shade(body, 0.55), thick: 4, alpha: 0.7 })).line(open, { stroke: look.edge, width: 1.3 });
    });
    for (const e of [-1, 1]) hand(g, look, e * D.W, e, "front", shapes);
    });
  },
  notes: {
    answer: "Wheat flour holds proteins wound up in balls and small clumps, with no net between them. Water loosens them, and kneading pulls them into long chains that stick to one another. The result is gluten, one springy net through the whole dough. It shares every pull among many links, so the dough stretches where a fresh lump tears. Left to rest, wet flour makes the net too, only slower.",
    meet: [
      ["Rested pizza dough", "Fresh from kneading, the net is tight and the dough shrinks back. After half an hour some of the links have let go and settled, and it rolls out easily."],
      ["Pie crust", "Here nobody wants a net. Butter coats the flour before the water goes in, so the proteins cannot reach each other, and the crust crumbles."],
      ["Seitan", "Knead dough under running water and the starch washes away. What stays in your hands is the net itself, and it can be cooked like meat."],
      ["Rice flour", "It has other proteins, which do not link up this way. That is why bread made from rice flour needs something else to hold the bubbles."],
    ],
    number: ["2", "The kinds of protein that make gluten. Glutenin links into long chains and gives the spring. Gliadin slips between them and lets the dough flow."],
    wrong: ["Dry flour is full of gluten.", "Dry flour holds the two proteins that make it, in separate balls and clumps. They have to be wet and brought together before they form a net."],
    about: { name: "Gluten", wiki: "https://en.wikipedia.org/wiki/Gluten" }, see: ["textiles/knit-stitch", "cells/protein-folding", "cooking/leavening"],
  },
};

// What is in the dough: starch grains, and the proteins between them. They ride along when the dough is pulled, but keep their size.
function inner(g, look, s, v, sx, sy, glow, t) {
  const slide = (y) => slideAt(y, s.knead), pale = mix(look.dough, look.white, 0.5), kink = 2.6 * Math.sqrt(Math.max(0, 1 - lerp(0.35, 1, clamp(s.pull / 0.8)) ** 2)), near = phase(5 / g.px, 9, 30), fine = phase(5 / g.px, 24, 38);
  for (const q of GRAINS) {
    const p = [q.at[0] * sx + slide(q.at[1]), q.at[1] * sy]; if (p[0] < v[0] - 8 || p[0] > v[2] + 8 || p[1] < v[1] - 8 || p[1] > v[3] + 8) continue;
    const big = q.r > 3; if (!big || fine < 1) g.circle(p, q.r, { fill: near > 0.02 ? g.radial(p, q.r * 1.1, [[0, shade(pale, 0.5)], [0.55, pale], [1, shade(pale, -0.24)]], [p[0] - q.r * 0.25, p[1] - q.r * 0.38]) : pale, stroke: look.edge, width: 0.6 + 0.5 * near, alpha: lerp(0.3, 1, near) });
    if (big && fine > 0) g.with({ alpha: fine }, () => grain(g, look, { at: p, r: q.r, color: pale, seed: q.seed }));
  }
  const m = phase(1.25 / g.px, 2, 4.6), list = NET.map((q) => { const n = q.path.length, o = clamp((s.knead - late(q)) / 0.62); const m0 = q.mid ?? q.at, off = q.off ?? [0, 0]; return { ...q, o, at: [m0[0] * sx + slide(m0[1]) + off[0], m0[1] * sy + off[1]], path: q.path.map(([x, y], i) => { const a = q.path[Math.max(0, i - 1)], b = q.path[Math.min(n - 1, i + 1)], dx = (b[0] - a[0]) * sx, dy = (b[1] - a[1]) * sy, d = Math.hypot(dx, dy) || 1, w = kink * Math.sin((i / (n - 1)) * Math.PI * 12); return [x * sx + slide(y) - (dy / d) * w, y * sy + (dx / d) * w]; }) }; });
  // from far away the net is a web of thicker dough against the light
  if (m < 1) for (const q of list) if (q.o > 0.3) g.line(q.path, { stroke: mix(look.dough, look.crust, 0.42), thick: lerp(1.6, 2.6, glow), alpha: (1 - m) * phase(q.o, 0.3, 1) * lerp(0.3, 0.62, glow) }).line(q.path.map(([x, y]) => [x - 0.7, y - 0.9]), { stroke: look.white, thick: 0.9, alpha: (1 - m) * phase(q.o, 0.3, 1) * 0.5 });
  if (m > 0) { const by = new Map(list.map((q) => [q.at, q.o])); g.with({ alpha: m }, () => proteins(g, look, list, { open: (at) => by.get(at) ?? s.knead, r: 4.6, thick: 1.25, t, shake: 0.12, view: v })); }
}
