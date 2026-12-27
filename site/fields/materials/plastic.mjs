// A drink bottle in a pan of water on a small stove, and the chains inside its wall.
// How fast the chains slide follows the usual law for plastics near the heat where they soften (Williams, Landel and Ferry, 1955), here 70 °C.
import { TAU, add, along, clamp, hash, length, lerp, phase, range, smooth, spread, through, unit, perp, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ball, chain, force, strand } from "./parts.mjs";

const SOFT = 70, ease = (T) => 10 ** ((17.44 * (T - SOFT)) / (51.6 + T - SOFT));        // how much faster chains slide than at 70 °C
const sag = (T, sec) => (T < 40 ? 0 : 1 - Math.exp(-0.0008 * ease(T) * sec));           // how far the bottle has bent, sec seconds after the wait begins

// ---- The bottle: 4 units are a millimeter. z runs up its middle line from the base
const THICK = 430, K = 0.0125, BASE = 288, TALL = 920, GUT = 128, BODY = [[0, 100], [12, 118], [34, 128], [150, 128], [560, 128], [610, 122], [680, 92], [740, 58], [776, 46], [812, 46]];
const girth = (z) => { const i = Math.max(1, BODY.findIndex((p) => p[0] >= z)), a = BODY[i - 1], b = BODY[i], u = clamp((z - a[0]) / (b[0] - a[0])); return lerp(a[1], b[1], i > 5 ? smooth(u) * 0.35 + u * 0.65 : u) - (z > 160 && z < 560 ? 7 * Math.max(0, Math.cos(((z - 190) / 56) * TAU)) ** 3 : 0); };
const ZS = range(204, (i) => i * 4), RIBS = range(7, (i) => 190 + 56 * i);
const spine = (k) => { // its middle line when it has sagged by k: it folds where it stands in the hot water, and leans over until its shoulder rests on the rim
  const out = []; let p = [0, BASE], h = -Math.PI / 2; for (const z of ZS) { out.push({ p, h, r: girth(z) * (1 + k * (0.1 * wobble(z / 70, 4) - 0.2 * Math.exp(-(((z - 250) / 110) ** 2)))) }); h = -Math.PI / 2 - k * 1.13 * smooth((z - 70) / 360); p = [p[0] + 4 * Math.cos(h), p[1] + 4 * Math.sin(h)]; } return out; };
const wall = (m, v) => [m.p[0] - Math.sin(m.h) * m.r * v, m.p[1] + Math.cos(m.h) * m.r * v];
const GLINT = [[-1, 0.62, 0], [-0.93, 0.36, 0], [-0.8, 0.12, 0], [-0.68, 0.62, 1], [-0.52, 0.16, 1], [-0.3, 0.08, 0], [0.2, 0.12, 0], [0.52, 0.34, 1], [0.6, 0.14, 0], [0.82, 0.32, 0], [0.94, 0.66, 0], [1, 0, 0]];
function bottle(g, look, k) {
  const S = spine(k), side = (v) => S.map((m) => wall(m, v)), out = [...side(-1), ...side(1).reverse()], hoop = (z, v0, v1, back = 1) => { const m = S[Math.round(z / 4)]; return range(15, (i) => { const v = lerp(v0, v1, i / 14), q = wall(m, v), d = -0.17 * m.r * Math.sqrt(Math.max(0, 1 - v * v)) * back; return [q[0] + Math.cos(m.h) * d, q[1] + Math.sin(m.h) * d]; }); };
  g.line(RIBS.map((z) => hoop(z, -1, 1, -1)), { stroke: look.bottle, width: 1, alpha: 0.28 });                                      // the far side, seen through the near one
  for (let i = 1; i < GLINT.length; i++) { const [v0, a, lit] = GLINT[i - 1]; g.poly([...side(v0), ...side(GLINT[i][0]).reverse()], { fill: lit ? look.spark : i < 4 || i > 9 ? look.bottle : look.glass, alpha: a }); }
  g.line(RIBS.map((z) => hoop(z, -1, 1)), { stroke: look.bottle, width: 1.8, alpha: 0.62 }).line(RIBS.map((z) => hoop(z, -0.75, 0.1).map((p) => add(p, [-Math.cos(S[Math.round(z / 4)].h) * 4, -Math.sin(S[Math.round(z / 4)].h) * 4]))), { stroke: look.spark, width: 1.6, alpha: 0.7 });
  for (const v of [-1, 1]) g.poly([...side(v), ...S.map((m) => wall({ ...m, r: m.r - THICK * K }, v)).reverse()], { fill: mix(look.ground, look.glass, 0.6), alpha: 0.85 }).line(S.map((m) => wall({ ...m, r: m.r - THICK * K }, v)), { stroke: look.edge, width: 1.8, alpha: clamp((0.5 - g.px) * 2.4) });
  g.line(hoop(30, -1, 1), { stroke: look.bottle, width: 1.2, alpha: 0.6 }).poly(out, { stroke: look.edge, width: 1.8, join: "round" });
  const e = S.at(-1), c = look.water, a = e.h, put = (u, v) => [e.p[0] + Math.cos(a) * u - Math.sin(a) * v, e.p[1] + Math.sin(a) * u + Math.cos(a) * v], q = (u0, u1, r) => [put(u0, -r), put(u1, -r), put(u1, r), put(u0, r)]; // ring and cap
  g.poly(q(-22, -10, 58), { fill: mix(look.glass, look.bottle, 0.25), stroke: look.edge, width: 1.3 }).poly(q(0, 66, 52), { fill: g.linear(put(0, -52), put(0, 52), [[0, shade(c, -0.12)], [0.25, shade(c, 0.4)], [0.5, c], [1, shade(c, -0.45)]]), stroke: look.edge, width: 1.7, join: "round" }).line(range(17, (i) => { const v = 52 * Math.sin(((i - 8) / 8) * 1.42); return [put(6, v), put(56, v)]; }), { stroke: shade(c, -0.5), width: 1, alpha: 0.7 });
}

// ---- Inside the wall, in units of its own: 430 across, the outer face at x = 0
const AT = [GUT, BASE - 442], near = (x, y, w, h) => [AT[0] + x * K, AT[1] + y * K, w * K, h * K];
const TANGLE = range(60, (i) => { const a = [-THICK + 6 + ((i % 5) + 0.15 + 0.7 * hash(i, 1)) * 85, -560 + (Math.floor(i / 5) + hash(i, 2)) * 94], w = hash(i, 3) * TAU, l = 130 + 190 * hash(i, 4); return { a, b: [clamp(a[0] + l * Math.cos(w), -THICK + 4, -6), a[1] + l * Math.sin(w)], long: 430 + 260 * hash(i, 5), seed: i + 3, tone: hash(i, 6), front: i % 3 === 0 }; });
const WAY = through([[-392, 262], [-318, 150], [-380, 10], [-262, -78], [-160, 30], [-250, 168], [-128, 236], [-52, 128], [-150, -40], [-96, -172], [-34, -96], [12, -34], [70, -26], [240, -24], [900, -24]], 12), OUT = length(WAY.slice(0, 11 * 12 + 1)), HERO = OUT + 62;
function inside(g, look, { T, t, slide, pull, lone, box }) {
  const j = 0.35 + 1.5 * phase(T, 45, 95), pale = mix(look.ground, look.glass, 0.62), top = box[1], h = box[3];
  g.rect(-THICK, top, THICK, h, { fill: g.linear([-THICK, 0], [0, 0], [[0, mix(pale, look.bottle, 0.42)], [0.1, pale], [0.88, mix(pale, look.glass, 0.4)], [1, mix(pale, look.bottle, 0.3)]]) });
  const draw = (front) => { for (const c of TANGLE) if (c.front === front && c.a[1] > top - 480 && c.a[1] < top + h + 480) strand(g, look, chain(c.a, c.b, { long: c.long, seed: c.seed, t: t * (0.8 + 0.5 * c.tone), n: 58, jiggle: j }), { thick: 11, color: mix(mix(look.bottle, look.glass, 0.3 + 0.4 * c.tone), pale, front ? 0.1 : 0.42) }); };
  g.with({ clip: [[-THICK, top], [0, top], [0, top + h], [-THICK, top + h]] }, () => draw(false));
  const s1 = slide + HERO, amp = 5 * (j - 0.2), pts = range(130, (i) => { const u = i / 129, { p, dir } = along(WAY, lerp(slide, s1, u) / length(WAY)), m = perp(dir), hold = 1 - 0.85 * phase(p[0], -30, 40); return add(p, m, amp * hold * (Math.sin(u * 47 + t * 5.1) * 0.6 + Math.sin(u * 23 - t * 3.7 + 1))); });
  strand(g, look, pts, { thick: 13, color: mix(mix(look.bottle, look.glass, 0.5), look.chain, lone) }); const links = Math.floor(HERO / 16.5); for (let i = 0; i <= links; i++) ball(g, look, along(pts, i / links).p, 9.4, mix(mix(look.bottle, look.glass, 0.5), look.chain, lone));
  g.with({ clip: [[-THICK, top], [0, top], [0, top + h], [-THICK, top + h]] }, () => draw(true));
  g.line([[-THICK, top], [-THICK, top + h]], { stroke: look.edge, width: 1.8 }).line([[0, top], [0, -46]], { stroke: look.edge, width: 1.8 }).line([[0, -8], [0, top + h]], { stroke: look.edge, width: 1.8 }).line([[-5, top], [-5, -50]], { stroke: look.spark, width: 1.4, alpha: 0.8 }).line([[-5, -4], [-5, top + h]], { stroke: look.spark, width: 1.4, alpha: 0.8 });
  if (pull > 0.01) force(g, look, { at: add(pts.at(-1), [12, 0]), dir: [1, 0], size: 1.15 * pull, wide: 26 });
}

// ---- Stove, pan and thermometer
const RIM = -36, LEVEL = -4, FLOOR = 300, PAN = 390, LENS = { c: [345, -455], r: 182 };
const flame = (T) => clamp((T - 22) / 78) * 92;
function stove(g, look, T, t) {
  const F = flame(T), c = look.carbon; g.shadow([0, 470], 330, 15, 0.5); for (const x of [-190, 190]) g.poly([[x - 14, 430], [x + 14, 430], [x + (x > 0 ? 34 : -6), 468], [x + (x > 0 ? 6 : -34), 468]], { fill: shade(c, -0.2), stroke: look.edge, width: 1.4 });
  g.rect(-240, 404, 480, 36, { r: 10, fill: g.linear([0, 404], [0, 440], [[0, shade(c, 0.4)], [0.3, shade(c, 0.12)], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.6 });
  for (const x of [-300, 300]) g.line([[x * 0.72, 404], [x, FLOOR + 14]], { stroke: look.edge, thick: 17 }).line([[x * 0.72, 404], [x, FLOOR + 14]], { stroke: shade(look.steel, -0.3), thick: 12 });
  if (F > 1) { g.glow([0, 370], 210, look.fire, 0.35 * clamp(F / 60)); for (let i = 0; i < 9; i++) { const x = -176 + i * 44, h = Math.min(98, F * (0.86 + 0.14 * Math.sin(t * 9 + i * 2.1))) * (1 - 0.1 * Math.abs(i - 4) / 4), w = 17, lean = 3 * Math.sin(t * 6 + i), tear = (k, r) => through([[x - r, 402], [x - r * 1.05, 402 - h * k * 0.32], [x + lean, 402 - h * k], [x + r * 1.05, 402 - h * k * 0.32], [x + r, 402]], 6); g.poly(tear(1, w), { fill: look.fire, stroke: shade(look.fire, -0.45), width: 1 }).poly(tear(0.62, w * 0.6), { fill: look.spark }).poly(tear(0.3, w * 0.42), { fill: mix(look.water, look.spark, 0.3) }); } }
}
const cup = (o) => [[-PAN - o, RIM], [-PAN - o, FLOOR - 30], [-PAN - o + 30, FLOOR + o], [PAN + o - 30, FLOOR + o], [PAN + o, FLOOR - 30], [PAN + o, RIM]];
function pan(g, look, front, t, T) {
  const c = look.steel, wave = (y) => range(40, (i) => { const x = lerp(-PAN, PAN, i / 39); return [x, y + 1.6 * Math.sin(x / 38 + t * 1.6) + (T > 88 ? 2 * Math.sin(x / 13 - t * 7) * (T - 88) / 10 : 0)]; }), pool = [...wave(LEVEL), [PAN, FLOOR - 30], [PAN - 30, FLOOR], [-PAN + 30, FLOOR], [-PAN, FLOOR - 30]];
  if (!front) { g.poly(cup(0), { fill: g.linear([-PAN, 0], [PAN, 0], [[0, shade(c, -0.35)], [0.25, shade(c, 0.12)], [0.5, shade(c, -0.12)], [1, shade(c, -0.45)]]), alpha: 0.55 }).poly(pool, { fill: look.water, alpha: 0.5 }); return; }
  g.poly(pool, { fill: g.linear([0, LEVEL], [0, FLOOR], [[0, alpha(shade(look.water, 0.45), 0.34)], [1, alpha(look.water, 0.62)]]) }).line(wave(LEVEL), { stroke: look.spark, width: 2, alpha: 0.85 });
  if (T > 60) for (let i = 0; i < 26; i++) { const u = (t * (0.22 + 0.3 * hash(i, 4)) + hash(i, 5)) % 1, k = clamp((T - 60) / 40), r = (2 + 5 * hash(i, 6)) * k; if (hash(i, 7) < k) g.circle([lerp(-PAN + 30, PAN - 30, hash(i, 8)) + 5 * Math.sin(t * 3 + i), lerp(FLOOR - 6, LEVEL + 8, u)], r, { stroke: look.spark, width: 1.2, alpha: 0.8 * Math.sin(u * Math.PI) }); }
  const w = 13, wallP = [...cup(w), ...cup(0).reverse()]; g.poly(wallP, { fill: g.linear([0, RIM], [0, FLOOR + w], [[0, shade(c, 0.35)], [0.7, c], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.7, join: "round" }).line([[-PAN - 7, RIM + 6], [-PAN - 7, FLOOR - 34]], { stroke: look.spark, width: 1.6, alpha: 0.7 });
  for (const s of [-1, 1]) g.rect(s < 0 ? -PAN - w - 12 : PAN - 6, RIM - 9, w + 18, 12, { r: 6, fill: shade(c, 0.3), stroke: look.edge, width: 1.5 });
  g.poly([[PAN + w, RIM + 26], [PAN + 90, RIM + 14], [PAN + 330, RIM - 6], [PAN + 352, RIM + 8], [PAN + 330, RIM + 26], [PAN + 90, RIM + 46], [PAN + w, RIM + 58]], { fill: g.linear([0, RIM - 6], [0, RIM + 58], [[0, shade(look.carbon, 0.42)], [0.35, look.carbon], [1, shade(look.carbon, -0.3)]]), stroke: look.edge, width: 1.7, join: "round" }).circle([PAN + 318, RIM + 10], 7, { fill: look.ground, stroke: look.edge, width: 1.4 });
}
const TH = { a: [272, 176], u: unit([0.16, -1]) }, deg = (T) => 64 + (T / 100) * 252;
function thermometer(g, look, T) {
  const m = perp(TH.u), at = (s, v = 0) => add(add(TH.a, TH.u, s), m, v), tube = (s0, s1, r) => [at(s0, -r), at(s1, -r), ...range(7, (i) => { const a = (i / 6) * Math.PI; return add(at(s1, -r * Math.cos(a)), TH.u, r * Math.sin(a)); }), at(s1, r), at(s0, r)];
  g.poly(tube(10, 340, 18), { fill: mix(look.glass, look.spark, 0.5), stroke: look.edge, width: 1.6, alpha: 0.96 }).line([at(20), at(deg(100) + 8)], { stroke: shade(look.glass, -0.35), thick: 10 }).line([at(6), at(deg(T))], { stroke: look.squeeze, thick: 10, cap: "butt" }).circle(at(4), 22, { fill: look.squeeze, stroke: look.edge, width: 1.6 }).circle(at(9, 6), 5, { fill: shade(look.squeeze, 0.6) });
  for (let i = 0; i <= 10; i++) g.line([at(deg(i * 10), 7), at(deg(i * 10), i % 5 ? 12 : 16)], { stroke: look.edge, width: i % 5 ? 1 : 1.6 });
}

export default {
  ask: "Why does a plastic bottle go soft in hot water?",
  live: true, still: 1.2,
  opening: { T: 20, sag: 0, slide: 0, pull: 0, lone: 0, deep: 0, fresh: 0, lens: 0 },
  frame: [-560, -680, 1120, 1170], tall: [-470, -700, 940, 1200],
  title: { set: { T: 84, sag: 1 }, room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], frame: [-850, -632, 1780, 1112], tall: [-590, -400, 1010, 860], at: "tr" },
  beats: [
    { say: "A drink bottle stands in cool water and holds its shape.", set: {}, frame: [-560, -680, 1120, 1170], tall: [-470, -700, 940, 1200], at: "l" },
    { say: "Go into its wall. The plastic is a tangle of molecules, like cold spaghetti. Each is a chain more than a thousand atoms long. (They are drawn millions of times too big.)", set: { deep: 1 }, frame: near(-470, -260, 600, 520), tall: near(-430, -330, 440, 640), at: "r" },
    { say: "Follow one chain. It winds over and under the others, but it isn't tied to any of them.", set: { deep: 1, lone: 1 }, frame: near(-330, -285, 380, 320), tall: near(-290, -230, 330, 470), at: "r" },
    { say: "Pull on it while it is cold, and the others hold it fast.", set: { deep: 1, lone: 1, pull: 1, slide: 4 }, frame: near(-400, -330, 810, 506), tall: near(-230, -260, 480, 560), room: [0, 0, 1, 1], at: "br" },
    { say: "Heat makes every\nchain jiggle harder.\nPast about 70 °C,\nthey slide.", size: "l", set: { deep: 1, lone: 1, pull: 1, slide: 170, T: 84 }, frame: near(-400, -330, 810, 506), tall: near(-170, -260, 550, 600), room: [0, 0, 1, 1], at: "tr" },
    { say: "Now the chains can slide, and the wall goes soft. They were stretched when the bottle was blown, so they also pull back, and the bottle bends and shrinks.", set: { T: 84, sag: 1 }, frame: [-690, -400, 1130, 900], tall: [-600, -440, 1020, 960], at: "l" },
    { say: "Cool the water, and the chains stop where they are. They were only tangled, never tied, so heat lets them slide and cold holds them in a new shape.", set: { T: 20, sag: 1 }, frame: [-800, -545, 1130, 706], tall: [-680, -400, 860, 860], room: [0, 0, 1, 1], at: "tl" },
  ],
  play: { say: "Set the flame and wait ten minutes. Find the coolest water that still bends the bottle.", set: { T: 77, fresh: 1, lens: 1 }, frame: [-560, -680, 1160, 1170], tall: [-520, -700, 1060, 1200], at: "l" },
  handles: [{ key: "T", min: 24, max: 98, label: "Heat of the water, in degrees Celsius", value: (s) => `The water is at ${Math.round(s.T)} °C. After ten minutes the bottle ${sag(s.T, 5) > 0.7 ? "folds over" : sag(s.T, 5) > 0.08 ? "leans" : "still stands"}`, from: 8, at: (s) => [0, 402 - flame(s.T) - 4] }],
  buttons: [{ name: "wait", label: "Wait ten minutes", from: 8, lasts: 6, says: (s) => (sag(s.T, 5) > 0.7 ? "The bottle has folded over" : sag(s.T, 5) > 0.08 ? "The bottle leans to one side" : "The bottle still stands straight") }],
  draw(g, s, env) {
    const { look, view, px } = env, t = env.t ?? 0, wide = view[2] - view[0], since = env.since?.wait ?? Infinity, going = env.hands && since < 1e5, k = s.fresh > 0.5 ? (going ? sag(s.T, Math.max(0, since - 0.3) * 0.88) : 0) : phase(s.sag, 0.42, 1), T = s.T;
    if (wide > 60) { stove(g, look, T, t); pan(g, look, false, t, T);
      const up = s.fresh < 0.5 ? phase(s.fresh, 0, 0.5) : 1 - phase(s.fresh, 0.5, 1); g.with({ at: [0, -1500 * up] }, () => bottle(g, look, k)); pan(g, look, true, t, T); thermometer(g, look, T);
      g.with({}, () => { for (const d of [40, 50, 60, 70, 80, 90]) if (d === 50 || d === 70 || d === 90) { const m = perp(TH.u), p = add(add(TH.a, TH.u, deg(d)), m, 42); g.type(`${d}°`, p, 28, { fill: look.ink, anchor: "middle", base: "middle" }); } if (env.hands) g.label(`${Math.round(T)} °C`, add(add(add(TH.a, TH.u, 384), perp(TH.u), 6), env.low ? [40 * g.px, 8 * g.px] : [0, 0]), { size: 22, serif: true }); });
      if (T > 45) for (let i = 0; i < 7; i++) { const x = -330 + 104 * i + 20 * spread(i, 2), u = (t * 0.16 + hash(i, 3)) % 1, y = LEVEL - 26 - 260 * u, a = 0.5 * clamp((T - 45) / 45) * Math.sin(u * Math.PI) ** 0.8; if (x < 230 && (Math.abs(x) > 140 || k > 0.6)) g.line(through(range(7, (j) => [x + 13 * Math.sin(j * 1.15 + i + t * 1.1), y - j * 25]), 5), { stroke: look.spark, thick: 5 - 2 * u, alpha: a * 0.8 }); }
    } else bottle(g, look, k);
    if (s.deep > 0 && wide < 60) g.with({ alpha: 1 - phase(wide, 24, 52) }, () => g.with({ at: AT, scale: K }, () => inside(g, look, { T, t, slide: s.slide, pull: s.pull, lone: s.lone, box: [0, (view[1] - AT[1]) / K - 30, 0, (view[3] - view[1]) / K + 60] })));
    if (s.lens > 0.4) { const u = phase(s.lens, 0.4, 1), { c, r } = LENS, q = [c[0] + 900 * (1 - u), c[1]], ring = range(60, (i) => [q[0] + r * Math.cos((i / 60) * TAU), q[1] + r * Math.sin((i / 60) * TAU)]), n = unit([0.72, 0.7]); // a lens, looking into the wall
      if (u > 0.98) g.line([[add(q, [-r * 0.5, r * 0.866]), [GUT + 2, AT[1] + 6]], [add(q, [-r * 0.985, -r * 0.17]), [GUT + 2, AT[1] - 2]]], { stroke: look.ink, width: 1, alpha: 0.5 * (1 - k) });
      g.line([add(q, n, r + 4), add(q, n, r + 120)], { stroke: look.edge, thick: 34, cap: "round" }).line([add(q, n, r + 4), add(q, n, r + 120)], { stroke: look.wood, thick: 28, cap: "round" }); g.poly(ring, { fill: look.ground });
      g.with({ clip: ring }, () => g.with({ at: [q[0] + 74, q[1] + 8], scale: 0.56 }, () => inside(g, look, { T, t, slide: 230 * k, pull: 0, lone: 1, box: [0, -420, 0, 840] })));
      g.circle(q, r + 5, { stroke: look.edge, thick: 21 }).circle(q, r + 5, { stroke: look.copper, thick: 16 }).arc(q, r + 7, Math.PI * 1.05, Math.PI * 1.6, { stroke: shade(look.copper, 0.65), thick: 4 }); }
  },
  notes: {
    answer: "Most plastic is made of long chains, each a molecule of a thousand atoms or more, tangled together but not tied. Heat makes them jiggle harder, and past about 70 °C the ones in a drink bottle can slide past each other, so the wall gives way. Cooled, they stick in whatever shape they have. A plastic that does this is called a thermoplastic.",
    meet: [
      ["Fleece jackets", "Old drink bottles are melted, pressed through tiny holes and spun into thread. The chains are the same, in a new shape."],
      ["Pan handles", "In some plastics the chains are tied to each other. They can't slide however hot it gets, so they char and never melt."],
      ["The first one", "Nathaniel Wyeth worked out how to make a bottle of this plastic, called PET, and got the patent in 1973. Look for a 1 inside a triangle on the base."],
    ],
    number: ["70 °C", "About where the plastic in a drink bottle starts to soften. Tea fresh from the pot is hotter."],
    wrong: ["Hot water melts the bottle.", "It softens it. This plastic melts only at around 250 °C, far hotter than boiling water."],
    about: { name: "Thermoplastic", wiki: "https://en.wikipedia.org/wiki/Thermoplastic" }, see: ["materials/rubber", "chemistry/melting", "materials/glass", "cooking/starch-swelling"],
  },
};
