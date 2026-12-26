import { clamp, hash, lerp, phase, range, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { depth, round, turned } from "./parts.mjs";

// Two round pistons on one body of water, drawn in exact projection from any height. x right, y away, z up.
// The big piston is four times as wide, so it holds sixteen patches the size of the small one: 1 + 3 + 5 + 7, ring by ring.
const A = 26, R = 4 * A, W = 10, TOP = 202, REST = 172, TH = 16, CH = 34, XS = -165, XB = 45, CM = 8, RATIO = (R / A) ** 2;
const NUT = 96, BEAM = REST + TH + NUT, ROD = 158, FULL = 16 * CM, PI = Math.PI;
const PATCHES = [90, 90, 30, 35.14].flatMap((turn, k) => range(2 * k + 1, (i) => {
  const w = TAU / (2 * k + 1), a = (turn * PI) / 180 + i * w, m = k ? (k + 0.5) * A : 0, n = k ? 14 : 48, ring = (r, a0, a1) => range(n + 1, (j) => { const t = lerp(a0, a1, j / n); return [r * Math.cos(t), r * Math.sin(t)]; });
  return { k, x: m * Math.cos(a), y: m * Math.sin(a), tone: 0.17 * Math.cos(2 * (k ? a : 0.9) - 4.2) + 0.06 * spread(k * 7 + i, 3), shape: k ? [...ring((k + 1) * A, a - w / 2, a + w / 2), ...ring(k * A, a + w / 2, a - w / 2)] : ring(A, 0, TAU) };
})), FAR = [...PATCHES].sort((p, q) => q.y - p.y);
const rise = (s) => s.down / RATIO;

const eye = (pitch) => {
  const c = Math.cos((pitch * PI) / 180), q = Math.sin((pitch * PI) / 180), p = (x, y, z) => [x, -z * c - y * q];
  return { c, q, p, arc: (x, y, z, r, a0, a1, n = 44) => range(n + 1, (i) => { const t = lerp(a0, a1, i / n); return p(x + r * Math.cos(t), y + r * Math.sin(t), z); }) };
};
const side = (v, x, y, r, z0, z1) => [...v.arc(x, y, z0, r, PI, TAU), ...v.arc(x, y, z1, r, TAU, PI)];

export default {
  ask: "How does water turn a small push into a big lift?",
  opening: { pitch: 34, down: 0, lift: 0, push: 0, ups: 0, front: 0, press: 0, dims: 0, tint: 1 },
  frame: [-236, -262, 440, 350], tall: [-216, -300, 398, 440],
  title: { set: { pitch: 42 }, room: [0.2, 0.02, 1, 0.715], frame: [-222, -246, 416, 366], tall: [-212, -250, 390, 380] },
  beats: [
    { say: "One iron weight stands on a small round piston. Sixteen weights like it stand on a big one. Only water joins the two, and nothing moves.", set: { pitch: 13 }, frame: [-240, -262, 440, 334], tall: [-216, -290, 398, 380] },
    { say: "The single weight squeezes the water. Water can't hold a shape, so it would flow until the push was even. That is why it pushes on everything it touches, equally hard in every direction.", at: "l", set: { pitch: 0, push: 1 }, frame: [-206, -236, 222, 250], tall: [-206, -250, 236, 290] },
    { say: "Look straight down. The small piston is one patch. The big one is four times as wide, and that gives it room for sixteen patches of the same size, each with its own weight.", at: "r", set: { pitch: 90, front: 1 }, frame: [-198, -132, 424, 264], tall: [-206, -190, 370, 380] },
    { say: "One push goes down. Sixteen come up, each as strong as the first.", size: "l", at: "l", set: { pitch: 21, lift: 134, ups: 1 }, frame: [-214, -392, 384, 446], tall: [-212, -410, 384, 480] },
    { say: "Press the small piston sixteen centimeters, and the big one rises one.", set: { pitch: 9, down: FULL, dims: 1 }, frame: [-240, -262, 470, 330], tall: [-202, -290, 412, 380] },
    { say: "Red marks the water that moved. It left the narrow side as a stack of sixteen round slices. On the wide side they lie next to each other, one slice deep.", at: "r", set: { pitch: 30, down: FULL, lift: 104 }, frame: [-214, -338, 384, 410], tall: [-208, -340, 370, 440] },
    { say: "Your hand travels sixteen times as far, and in return sixteen patches push up at once. A long, easy push comes out short and strong.", at: "r", set: { pitch: 5, press: 1, tint: 0 }, frame: [-206, -392, 408, 418], tall: [-204, -392, 400, 430] },
  ],
  play: { say: "Crack the coconut. Then squeeze until its water runs out.", at: "r", set: { pitch: 5, press: 1, tint: 0, down: 20 }, frame: [-206, -392, 408, 418], tall: [-204, -392, 400, 430] },
  handles: [{ key: "down", min: 0, max: FULL, label: "How far the small piston is pressed", value: (s) => { const cm = Math.round((s.down / CM) * 10) / 10, up = rise(s); return `The handle is ${cm} centimeters down, and the big piston has risen ${Math.round((up / CM) * 100) / 10} millimeters. The coconut is ${up < 1.6 ? "whole" : up < 3.5 ? "cracking" : up < 4.4 ? "split open" : "split open, and its water runs out"}.`; }, from: 8, at: (s) => { const v = eye(s.pitch); return [XS, v.p(0, 0, REST + TH - s.down + ROD)[1] - 12]; } }],
  strip: [1, 3, 4, 6],
  draw(g, s, env) {
    const { look } = env, v = eye(s.pitch), { c, q, p } = v, zs = REST - s.down, zb = REST + rise(s), away = 900 * phase(s.press, 0, 0.6), from = 900 * (1 - phase(s.press, 0.3, 1));
    bench(g, look, v);
    if (s.press > 0) posts(g, look, v, from);
    vessel(g, look, v);
    // the water, still standing where the front of the iron has been taken away
    column(g, look, v, XS, A, zs); column(g, look, v, XB, R, zb, zb - REST);
    channel(g, look, v);
    if (s.push > 0) for (const w of WALLS) push(g, look, p(w.x - w.n[0] * 19, 0, w.z - w.n[1] * 19), p(w.x - w.n[0] * 1.5, 0, w.z - w.n[1] * 1.5), phase(s.push, w.d * 0.55, w.d * 0.55 + 0.45), 2.6);
    if (s.down > 0 && s.tint > 0) slices(g, look, v, s);
    if (s.ups > 0) FAR.forEach((o) => push(g, look, p(XB + o.x, o.y, zb + 1), p(XB + o.x, o.y, zb + 63), phase(s.ups, 0.34 + 0.1 * o.k, 0.7 + 0.1 * o.k), 4));
    piston(g, look, v, XS, A, zs, 1);
    if (away < 890) weight(g, look, v, XS, 0, zs + TH + away);
    if (s.press > 0) plunger(g, look, v, zs + TH + from);
    if (s.ups > 0) { const z = zs + TH + 44; push(g, look, p(XS, 0, z + 62), p(XS, 0, z), phase(s.ups, 0, 0.4), 4); }
    piston(g, look, v, XB, R, zb + s.lift, 16);
    if (away < 890) for (const o of FAR) weight(g, look, v, XB + o.x, o.y, zb + TH + s.lift + away * (1 + 0.1 * o.k));
    if (s.press > 0) { coconut(g, look, p(XB, 0, zb + TH + from), rise(s)); beam(g, look, v, from); }
    if (s.front > 0) front(g, look, v, 700 * (1 - s.front));
    if (s.dims > 0) g.with({ alpha: s.dims }, () => {
      const wall = XS + A + W, L = wall + (env.tall ? 5 : 9), E = XB + R + W + 13, n = Math.round(s.down / CM);
      g.line([[p(L + 5, 0, REST), p(wall + 1.5, 0, REST)], [p(L + 5, 0, zs), p(wall + 1.5, 0, zs)], [p(E + 5, 0, REST), p(E - 11, 0, REST)], [p(E + 5, 0, zb), p(E - 11, 0, zb)]], { stroke: look.soft, width: 1 });
      if (s.down > 12) g.arrow(p(L, 0, REST), p(L, 0, zs), { stroke: look.ink, width: 1.6 });
      g.label(`${n} cm`, add(p(L + (env.tall ? 4 : 7), 0, (REST + zs) / 2), 0, 5 * g.px), { size: clamp(17 / g.px, 12, 19), anchor: "start", color: look.ink }).label(`${Math.round((rise(s) / CM) * 10) / 10} cm`, add(p(E + 9, 0, (REST + zb) / 2), 0, 5 * g.px), { size: clamp(17 / g.px, 12, 19), anchor: "start", color: look.ink });
    });
  },
  notes: {
    answer: "Push on water in a closed space and it pushes back equally hard on every patch it touches. A piston four times as wide has sixteen patches where the small one has one, so it feels sixteen times the push. In return the small piston has to travel sixteen times as far.",
    meet: [
      ["Car brakes", "Your foot moves a small piston. The pistons at the wheels are wider, so they squeeze the brakes far harder than you could."],
      ["Diggers", "Each shiny rod along the arm is pushed by a piston hidden in the thick tube behind it. An engine pumps in the oil, and oil keeps the metal from rusting."],
      ["A garage jack", "Every stroke of the handle pushes a little oil under a wide piston. A valve stops it from flowing back, so many small strokes add up to one lifted car."],
      ["Joseph Bramah", "The English lockmaker patented the hydraulic press in 1795. People called it the Bramah press."],
    ],
    number: ["16×", "Four times as wide means sixteen times the push. Count the patches on the big piston ring by ring: 1, 3, 5 and 7."],
    wrong: ["The push gets spread thin across the big piston.", "It isn't shared out. Every patch gets the whole push that the small piston gave its one patch."],
    about: { name: "Hydraulic press", wiki: "https://en.wikipedia.org/wiki/Hydraulic_press" }, see: ["mechanics/leverage", "wheels/disc-brake", "water/check-valve"],
  },
};
const add = (a, x, y) => [a[0] + x, a[1] + y];

// Where the water touches something, seen in the cut: a place, the way out, and how far it is from the small piston.
const WALLS = (() => {
  const w = [], put = (x, z, n) => w.push({ x, z, n, d: clamp(Math.hypot(x - XS, z - REST) / 330) }), up = range(5, (i) => 38 + i * 26);
  for (const x of [-13, 13]) put(XS + x, REST, [0, 1]);
  for (let i = 0; i < 8; i++) put(XB - R + 13 + 26 * i, REST, [0, 1]);
  for (let x = XS - 13; x < XB + R; x += 26) put(x, 0, [0, -1]);
  for (const x of [-113, -87]) put(x, CH, [0, 1]);
  for (const z of up) { put(XS - A, z, [-1, 0]); if (z > 50) { put(XS + A, z, [1, 0]); put(XB - R, z, [-1, 0]); } put(XB + R, z, [1, 0]); }
  return w;
})();

/** One push. Every arrow on the page that stands for one patch has the same length. */
function push(g, look, a, b, k, w) {
  if (k <= 0.01) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), l = L * k; if (l < 0.3) return;
  const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], t = Math.min(1, l / 14), h = Math.min(w * 3.3, l * 0.6), e = [a[0] + d[0] * l, a[1] + d[1] * l], at = (u, m) => [e[0] - d[0] * u + n[0] * m * t, e[1] - d[1] * u + n[1] * m * t];
  g.poly([at(l, w / 2), at(h, w / 2), at(h, w * 1.7), at(0, 0), at(h, -w * 1.7), at(h, -w / 2), at(l, -w / 2)], { fill: look.foam, stroke: look.edge, width: 1.1 });
}

function bench(g, look, v) {
  const { p, c, q } = v, x0 = -238, x1 = 196, y = 142, T = look.timber, top = [p(x0, y, -10), p(x1, y, -10), p(x1, -y, -10), p(x0, -y, -10)];
  g.poly(top, { fill: g.linear(top[0], top[2], [[0, shade(T, 0.1)], [0.6, shade(T, -0.12)], [1, shade(T, -0.26)]]) });
  g.with({ clip: top }, () => {
    for (let i = 0; i < 26; i++) { const yy = lerp(-y, y, (i + hash(i, 1)) / 26), a = hash(i, 2); g.line(range(18, (k) => p(lerp(x0, x1, k / 17), yy + 3 * Math.sin(k * 0.5 + i * 1.7) * a, -10)), { stroke: shade(T, i % 3 ? -0.36 : 0.22), width: 0.9, alpha: 0.4 * Math.min(1, q * 4) }); }
    for (const yy of [-48, 46]) g.line([p(x0, yy, -10), p(x1, yy, -10)], { stroke: look.edge, width: 1.1, alpha: 0.8 });
    g.shadow(p(XB + 10, -14, -10), R + 34, (R + 30) * q + 3, 0.6).shadow(p(XS + 8, -8, -10), A + 26, (A + 24) * q + 3, 0.6);
  });
  g.poly(top, { stroke: look.edge, width: 1.3 });
  const e = [p(x0, -y, -10), p(x1, -y, -10), p(x1, -y, -28), p(x0, -y, -28)]; g.poly(e, { fill: g.linear(e[0], e[3], [[0, shade(T, 0.3)], [0.2, shade(T, -0.08)], [1, shade(T, -0.36)]]), stroke: look.edge, width: 1.3 });
}

/** The back half of the iron, with its cut faces. */
function vessel(g, look, v) {
  const { p, c, arc } = v, I = look.iron, cut = shade(I, 0.14);
  const strip = [p(XS, 0, CH + W), p(XB, 0, CH + W), [XB, -17 * c - 27], [XS, -17 * c - 27]]; g.poly(strip, { fill: shade(I, 0.26), stroke: look.edge, width: 1.2 });
  for (const [x, r] of [[XS, A], [XB, R]]) {
    g.poly([p(x - r, 0, 0), ...arc(x, 0, TOP, r, PI, 0), p(x + r, 0, 0)], { fill: g.linear([x - r, 0], [x + r, 0], [[0, mix(I, look.edge, 0.82)], [0.5, mix(I, look.edge, 0.62)], [0.86, mix(I, look.edge, 0.36)], [1, mix(I, look.edge, 0.56)]]), stroke: look.edge, width: 1 });
    g.poly([...arc(x, 0, TOP, r + W, PI, 0), ...arc(x, 0, TOP, r, 0, PI)], { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(I, 0.5)], [1, shade(I, 0.16)]]), stroke: look.edge, width: 1.2 }); bolts(g, look, v, x, r, 0);
  }
  g.rect(XS, -CH * c, XB - XS, CH * c + 2, { fill: mix(I, look.edge, 0.7) });
  const outer = [[XS - A - W, TOP], [XS - A - W, -10], [XB + R + W, -10], [XB + R + W, TOP], [XB + R, TOP], [XB + R, 0], [XS - A, 0], [XS - A, TOP]], inner = [[XS + A, TOP], [XS + A, CH], [XB - R, CH], [XB - R, TOP], [XB - R - W, TOP], [XB - R - W, CH + W], [XS + A + W, CH + W], [XS + A + W, TOP]];
  if (c > 0.03) for (const m of [outer, inner]) { const f = m.map(([x, z]) => p(x, 0, z)); g.poly(f, { fill: cut, stroke: look.edge, width: 1.3 }).hatch(f, { stroke: shade(I, -0.42), gap: 7, alpha: 0.55, width: 0.9 }); }
  // a mark for every centimeter, cut into the wall beside each piston
  g.line(range(20, (i) => REST - FULL + (i - 1) * CM).flatMap((z, i) => [[p(XS - A - 0.6, 0, z), p(XS - A - ((i - 1) % 4 ? 4 : 7), 0, z)], [p(XB + R + 0.6, 0, z), p(XB + R + ((i - 1) % 4 ? 4 : 7), 0, z)]]), { stroke: look.edge, width: 1.3, alpha: clamp(c * 2), cap: "butt" });
}
const bolts = (g, look, v, x, r, a0) => { const n = r > 50 ? 8 : 3; for (let i = 0; i < n; i++) { const a = a0 + ((i + 0.5) / n) * PI, o = v.p(x + (r + W / 2) * Math.cos(a), (r + W / 2) * Math.sin(a), TOP); g.ellipse(o, 2.7, 2.7 * v.q, { fill: shade(look.iron, -0.1), stroke: look.edge, width: 0.9 }); } };

/** The front half of the iron. It comes up from below the page and closes the vessel. */
function front(g, look, v, dy) {
  const { c, q, arc } = v, I = look.iron;
  g.with({ at: [0, dy] }, () => {
    const edge = (x, r, k) => range(21, (i) => { const t = (i / 20) * Math.acos(-c), y = -27 * Math.sin(t); return v.p(x + k * Math.sqrt(r * r - y * y), y, 17 + 27 * Math.cos(t)); });
    g.poly([...edge(XS, A + W, 1), ...edge(XB, R + W, -1).reverse()], { fill: g.linear([0, -(CH + W) * c], [0, 27 - 17 * c], [[0, shade(I, 0.3)], [0.3, shade(I, 0.05)], [1, shade(I, -0.5)]]), stroke: look.edge, width: 1.2 });
    for (const [x, r] of [[XS, A], [XB, R]]) {
      g.poly(side(v, x, 0, r + W, -10, TOP), { fill: round(g, [x - r - W, 0], [x + r + W, 0], I, 0.8), stroke: look.edge, width: 1.3 });
      g.poly([...arc(x, 0, TOP, r + W, PI, TAU), ...arc(x, 0, TOP, r, TAU, PI)], { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(I, 0.44)], [1, shade(I, 0.06)]]), stroke: look.edge, width: 1.2 }); bolts(g, look, v, x, r, PI);
    }
  });
}

const paint = (g, look, v) => depth(g, look, -REST * v.c - 14, 300 * v.c + 40);
/** A round body of water. dyed: how much of its top is the water that has moved. */
function column(g, look, v, x, r, z, dyed = 0) {
  const { p, arc, q } = v, body = side(v, x, 0, r, 0, z), n = Math.min(1, r / 60);
  g.poly(body, { fill: paint(g, look, v) }).poly(body, { fill: g.linear([x - r, 0], [x + r, 0], [[0, alpha(look.edge, 0.42)], [0.1, alpha(look.edge, 0)], [0.2, alpha(look.foam, 0.36)], [0.31, alpha(look.foam, 0.04)], [0.6, alpha(look.edge, 0)], [0.92, alpha(look.edge, 0.4)], [1, alpha(look.edge, 0.2)]]), stroke: look.edge, width: 1.1 });
  const red = clamp(dyed / 3), top = arc(x, 0, z, r, 0, TAU, 64);
  if (red > 0) g.poly(side(v, x, 0, r, z - dyed, z), { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(look.dye, -0.3)], [0.2, shade(look.dye, 0.3)], [0.4, look.dye], [1, shade(look.dye, -0.36)]]), alpha: red, stroke: look.edge, width: 1 });
  g.poly(top, { fill: g.linear(p(x - r, 0, z), p(x + r, 0, z), [[0, shade(look.water, 0.5)], [0.6, shade(look.water, 0.16)], [1, look.water]]) }); if (red > 0) g.poly(top, { fill: g.linear(p(x - r, 0, z), p(x + r, 0, z), [[0, shade(look.dye, 0.3)], [0.6, look.dye], [1, shade(look.dye, -0.12)]]), alpha: red });
  if (r === R) g.line(PATCHES.map((o) => [...o.shape, o.shape[0]].map(([a, b]) => p(x + a, b, z))), { stroke: mix(look.foam, look.edge, red), width: 1.1, alpha: 0.85 });
  g.poly(top, { stroke: look.edge, width: 1.2 });
}
function channel(g, look, v) {
  const end = (x, r, k) => range(17, (i) => { const t = -PI / 2 + (i / 16) * PI, y = -17 * Math.cos(t); return v.p(x + k * Math.sqrt(r * r - y * y), y, 17 + 17 * Math.sin(t)); }), a = end(XS, A, 1), b = end(XB, R, -1), body = [...a, ...[...b].reverse()], y0 = a.at(-1)[1], y1 = a[0][1];
  g.poly(body, { fill: paint(g, look, v) }).poly(body, { fill: g.linear([0, y0], [0, Math.max(y1, y0 + 1)], [[0, alpha(look.foam, 0.05)], [0.24, alpha(look.foam, 0.34)], [0.42, alpha(look.foam, 0)], [1, alpha(look.edge, 0.42)]]) });
  g.line([[a.at(-1), b.at(-1)], [a[0], b[0]]], { stroke: look.edge, width: 1.1 }).line([a, b], { stroke: look.edge, width: 0.9, alpha: 0.45 });
}
/** The place the water left: a stack of round slices, one centimeter each. */
function slices(g, look, v, s) {
  const { arc } = v, z0 = REST - s.down, body = side(v, XS, 0, A, z0, REST);
  g.with({ alpha: s.tint * clamp(s.down / 10) }, () => {
    g.poly(body, { fill: g.linear([XS - A, 0], [XS + A, 0], [[0, alpha(shade(look.dye, -0.2), 0.85)], [0.22, alpha(shade(look.dye, 0.3), 0.8)], [0.45, alpha(look.dye, 0.62)], [1, alpha(shade(look.dye, -0.36), 0.8)]]), stroke: look.edge, width: 1 });
    g.poly(arc(XS, 0, REST, A, 0, TAU), { fill: shade(look.dye, 0.24), stroke: look.edge, width: 1 });
    for (let z = REST - CM; z > z0 + 1; z -= CM) g.line(arc(XS, 0, z, A, PI, TAU, 24), { stroke: look.edge, width: 1, alpha: 0.75 });
  });
}

/** A brass piston with two leather seals. Its top is engraved with patches, each as big as the whole small piston. */
function piston(g, look, v, x, r, z, n) {
  const { p, arc, q } = v, B = look.brass;
  g.poly(side(v, x, 0, r - 0.6, z, z + TH), { fill: round(g, [x - r, 0], [x + r, 0], B, 0.9), stroke: look.edge, width: 1.3 });
  for (const h of [3, 8.6]) g.poly(side(v, x, 0, r - 0.4, z + h, z + h + 3.4), { fill: round(g, [x - r, 0], [x + r, 0], shade(look.timber, -0.5), 0.6), stroke: look.edge, width: 0.8 });
  for (const o of PATCHES.slice(0, n)) g.poly(o.shape.map(([a, b]) => p(x + a, b, z + TH)), { fill: shade(B, 0.12 + o.tone), stroke: look.edge, width: 1.1 + 0.7 * q });
  for (let k = 0; k * A < r; k++) for (const f of [0.34, 0.67]) g.ellipse(p(x, 0, z + TH), (k + f) * A, (k + f) * A * q, { stroke: shade(B, 0.6), width: 0.8, alpha: 0.3 });
  g.line(arc(x, 0, z + TH, r - 1.6, 0.62 * PI, 1.24 * PI, 30), { stroke: look.foam, width: 1.4, alpha: 0.6 * Math.min(1, q * 5) });
}
/** An iron weight with a knob, turned on a lathe. */
function weight(g, look, v, x, y, z) {
  const { p, q } = v, r = 11, h = 21, I = mix(look.iron, look.edge, 0.3), k = p(x, y, z + h + 11), t = p(x, y, z + h);
  if (t[1] < g.env.view[1] - 60) return;
  g.ellipse(add(p(x, y, z), 3, 2.4 * q), r + 3, (r + 3) * q, { fill: look.shadow, alpha: 0.42 });
  g.poly(side(v, x, y, r, z, z + h), { fill: round(g, [x - r, 0], [x + r, 0], I), stroke: look.edge, width: 1.2 });
  g.ellipse(t, r, r * q, { fill: g.linear(add(t, -r, 0), add(t, r, 0), [[0, shade(I, 0.55)], [1, shade(I, 0.1)]]), stroke: look.edge, width: 1.1 }).ellipse(t, r * 0.72, r * 0.72 * q, { stroke: look.edge, width: 0.8, alpha: 0.55 });
  g.poly(side(v, x, y, 3.2, z + h, z + h + 8), { fill: round(g, [x - 3.2, 0], [x + 3.2, 0], I), stroke: look.edge, width: 0.9 });
  g.circle(k, 6, { fill: g.radial(k, 6.2, [[0, shade(I, 0.85)], [0.25, shade(I, 0.4)], [0.7, I], [1, shade(I, -0.4)]], add(k, -2.2, -2.4)), stroke: look.edge, width: 1.1 });
}
function plunger(g, look, v, z) {
  const a = v.p(XS, 0, z + ROD), b = v.p(XS, 0, z); if (b[1] < g.env.view[1] - 40) return;
  turned(g, look, [[5, 0], [5, b[1] - a[1]]], shade(look.iron, 0.2), { at: a }); turned(g, look, [[7, 0], [12, 6], [12, 9]], look.brass, { at: add(b, 0, -9) });
  turned(g, look, range(31, (i) => { const u = 0.12 + (i / 30) * 2.68; return [20 * Math.sin(u) ** 0.92, 14 - 15 * Math.cos(u)]; }), look.timber, { at: add(a, 0, -28), shine: 0.8 }); turned(g, look, [[8.5, 0], [9.5, 2], [9.5, 8], [7, 10]], look.brass, { at: add(a, 0, 1) });
}

const POSTS = [XB - R - W - 17, XB + R + W + 17];
function posts(g, look, v, dz) {
  for (const x of POSTS) { const a = v.p(x, 0, BEAM + 40 + dz), b = v.p(x, 0, -10 + dz); if (b[1] < g.env.view[1] - 20) continue; turned(g, look, [[11, 0], [11, b[1] - a[1] - 14], [17, b[1] - a[1] - 10], [17, b[1] - a[1]]], look.iron, { at: a }); }
}
function beam(g, look, v, dz) {
  const [a, b] = POSTS, y = (z) => v.p(0, 0, z + dz)[1], m = (a + b) / 2, I = shade(look.iron, -0.08); if (y(BEAM) < g.env.view[1] - 60) return;
  const f = [[a - 24, y(BEAM + 12)], ...range(25, (i) => { const u = i / 24; return [lerp(a - 24, b + 24, u), y(BEAM + 44 + 20 * Math.sin(u * PI) ** 2)]; }), [b + 24, y(BEAM + 12)], [b - 26, y(BEAM + 9)], [a + 26, y(BEAM + 9)]];
  g.rect(m - 66, y(BEAM + 10), 132, y(BEAM) - y(BEAM + 10), { fill: g.linear([0, y(BEAM + 10)], [0, y(BEAM)], [[0, shade(I, -0.4)], [0.5, shade(I, 0.3)], [1, shade(I, -0.1)]]), stroke: look.edge, width: 1.2 });
  g.poly(f, { fill: g.linear([0, y(BEAM + 64)], [0, y(BEAM + 9)], [[0, shade(I, 0.42)], [0.16, shade(I, 0.12)], [0.8, I], [1, shade(I, -0.3)]]), stroke: look.edge, width: 1.4 });
  g.type("BRAMAH 1795", [m, y(BEAM + 26)], 21, { fill: shade(I, -0.62), weight: 600, track: 2.2 }).type("BRAMAH 1795", [m + 0.7, y(BEAM + 26) + 0.9], 21, { fill: shade(I, 0.6), weight: 600, track: 2.2, alpha: 0.35 });
  for (const x of [a, b]) turned(g, look, [[4, 0], [5, 1], [5, 6], [15, 7], [15, 17], [18, 18], [18, 22]], look.brass, { at: [x, y(BEAM + 47) - 21] });
}

/** A coconut held between the piston and the beam. Its shell gives nothing at first, then cracks from top to bottom. */
function coconut(g, look, at, up) {
  const H = NUT - up, X = 50, crack = phase(up, 1.6, 3.6), open = phase(up, 3.5, 6.6), T = mix(look.timber, look.edge, 0.22), wave = (i) => (i % 10 ? 6.5 * spread(i, 5) : 0), seam = range(11, (i) => [wave(i), (-H * i) / 10]);
  if (at[1] < g.env.view[1] - 20) return;
  const rim = (k) => range(37, (i) => { const a = PI / 2 - (i / 36) * PI; return [k * X * Math.cos(a), -H / 2 + (H / 2) * Math.sin(a)]; });
  // a leaning half still has to fit between the two plates
  const half = (k) => { const a = k * open * 0.2, spin = ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)], ys = [...seam, ...rim(k)].map((o) => spin(o)[1]), lo = Math.min(...ys), hi = Math.max(...ys); return (o) => { const [x, y] = spin(o); return [x + k * open * 7, (y - hi) * (H / (hi - lo))]; }; };
  const E = [-15, -H * 0.66], hair = range(74, (i) => { const a = (i / 74) * TAU + 0.05 * spread(i, 2), r0 = 14 + 44 * hash(i, 4), r1 = r0 + 14 + 30 * hash(i, 6); return { c: i % 3 ? shade(T, -0.42) : shade(T, 0.4), pts: range(7, (j) => { const r = lerp(r0, r1, j / 6); return [E[0] + r * Math.cos(a + r * 0.004), E[1] + r * Math.sin(a + r * 0.004)]; }) }; });
  const skin = (shape, M) => {
    const f = shape.map(M), e = M(E); g.poly(f, { fill: g.radial(M([-6, -H * 0.55]), X * 1.25, [[0, shade(T, 0.34)], [0.4, T], [0.8, shade(T, -0.36)], [1, shade(T, -0.55)]], M([-20, -H * 0.76])) });
    g.with({ clip: f }, () => { for (const h of hair) g.line(h.pts.map(M), { stroke: h.c, thick: 0.9, alpha: 0.6 }); for (const [x, y, r] of [[-5, -4, 4.4], [6, -3, 4.1], [0, 6.5, 5]]) g.circle([e[0] + x * 1.15, e[1] + y * 1.15], r, { fill: shade(T, -0.74), stroke: shade(T, 0.24), width: 1 }); });
    g.poly(f, { stroke: look.edge, width: 1.4 });
  };
  g.with({ at }, () => {
    g.ellipse([3, 0], 40 + 12 * open, 4.2, { fill: look.shadow, alpha: 0.5 });
    if (open <= 0) { skin([...rim(1), ...rim(-1).reverse()], (o) => o); if (crack > 0) { const n = crack * 10, pts = range(Math.floor(n) + 1, (i) => seam[10 - i]); if (n < 10) { const i = Math.floor(n), u = n - i; pts.push([lerp(seam[10 - i][0], seam[9 - i][0], u), lerp(seam[10 - i][1], seam[9 - i][1], u)]); } g.line(pts, { stroke: look.edge, thick: 1.8 * Math.min(1, crack * 3) }); } return; }
    g.poly([...rim(1), ...rim(-1).reverse()].map(([x, y]) => [x * 0.8, y * 0.94 - H * 0.03]), { fill: g.linear([-X, -H], [X, 0], [[0, shade(look.porcelain, -0.58)], [0.55, shade(look.porcelain, -0.4)], [1, shade(look.porcelain, -0.26)]]), stroke: look.edge, width: 1 });
    const M = [half(-1), half(1)], meat = Math.min(1, open * 4) * 8;
    [-1, 1].forEach((k, j) => { const f = [...seam.map(([x, y], i) => [x * 0.6 - k * meat * Math.sin((i / 10) * PI) ** 0.35, y]), ...rim(k).reverse()].map(M[j]); g.poly(f, { fill: g.linear([0, -H], [0, 0], [[0, look.foam], [1, shade(look.porcelain, -0.1)]]), stroke: look.edge, width: 1 }); });
    [-1, 1].forEach((k, j) => skin([...seam, ...rim(k).reverse()], M[j]));
    // the coconut's own water runs out onto the piston
    const run = phase(open, 0.25, 1), w = 34 * run; g.ellipse([0, 0.5], w * 1.7, 2.6 * run + 0.3, { fill: mix(look.water, look.foam, 0.55), stroke: look.edge, width: 0.8, alpha: run });
    for (let i = 0; i < 9; i++) { const a = spread(i, 11), u = run * (0.5 + 0.5 * hash(i, 12)); g.circle([a * 74 * u, -Math.abs(14 * Math.sin(u * PI * 0.8)) * hash(i, 13) - 2], 1.2 + 2 * hash(i, 14) * u, { fill: look.foam, alpha: run }); }
  });
}
