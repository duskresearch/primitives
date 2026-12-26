// A painted ball on a brass rod, sliced across the rod. x runs along the rod, and the ball reaches from -Q to Q.
// The skin between two cuts is one surface. It can be pushed straight out from the rod until it lies on a tube as wide as the ball, and there every slice's skin is the same ring.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, part, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ON, R, ball, surface, trail3 } from "./parts.mjs";
import { castShadow } from "./_cast.mjs";

const Q = 130, CUTS = 7, THICK = (2 * Q) / CUTS, HIGH = Q + 16, SKIN = 4.5; // HIGH: the rod above the table. SKIN: how thick the paint is drawn
const ANGLE = rad(142), SPOT = -Q + 1.5 * THICK; // the red point sits in the second slice, on the near side of the ball
const fit = (s, env) => (env?.tall ? { ...s, yaw: s.yawTall, gap: s.gapTall } : s); // on a phone the rod turns more toward the reader, so the ball can be bigger
// the cut half is drawn flat, so the ball turns side-on before it opens
const view = (s, g) => { const k = 1 - phase(s.sect, 0.22, 0.6); return space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw * k, pitch: s.pitch * k }); };
const wide = (x, r = Q) => Math.sqrt(Math.max(0, r * r - x * x)); // how far the skin is from the rod
const at = (x, c, a) => [x, c * Math.cos(a), HIGH + c * Math.sin(a)], circle = (x, c, n = 72) => range(n, (i) => at(x, c, (i / n) * TAU));
/** The skin of a ball of radius r between the cuts at a and b. shift: moved along the rod. k: pushed straight out, from 0 on the ball to 1 on the tube. thin: shrunk toward the rod. lift: a little farther out. up: raised off its place. */
const skin = (a, b, { r = Q, shift = 0, k = 0, thin = 1, lift = 0, up = 0 } = {}) => {
  const p = Math.asin(clamp(a / r, -1, 1)), q = Math.asin(clamp(b / r, -1, 1)), ring = (v) => { const x = r * Math.sin(lerp(p, q, v)); return [x + shift, Math.max(0.05, lerp(wide(x, r), Q, k) * thin + lift)]; };
  return Object.assign((u, v) => { const [x, y, z] = at(...ring(v), u * TAU - Math.PI / 2); return [x, y, z + up]; }, { ring }); // ring(v): where on the rod, and how far from it
};
const spot = (x, k, up = R) => { const [, y, z] = at(0, lerp(wide(x), Q, k) + up, ANGLE); return [x - (1 - k) * (up * -x) / Q, y, z]; };
const RODS = range(170, (i) => { const z = 1 - (2 * (i + 0.5)) / 170, a = i * 2.399963, r = Math.sqrt(1 - z * z); return [z, r * Math.cos(a), r * Math.sin(a)]; });

/** What somebody who can't see the drawing hears about the slice in the ring. */
const told = ({ x }) => { const broad = (Q * (Math.asin(clamp((x + THICK) / Q, -1, 1)) - Math.asin(clamp(x / Q, -1, 1)))) / (Q * 2 * Math.asin(THICK / 2 / Q)), where = Math.abs(x + THICK / 2) < 9 ? "in the middle" : `toward the ${x < -THICK / 2 ? "left" : "right"} end`; return `The slice is ${where}. Its strip is ${broad.toFixed(1)} times as broad as the middle one and ${Math.round(100 / broad)} percent as far around. The ring is the same size as before.`; };

export default {
  ask: "Cut a ball into even slices. Which slice has the most skin?",
  opening: { yaw: 36, yawTall: 48, pitch: 18, solid: 1, gap: 0, gapTall: 0, rod: 0, few: 0, tape: 0, push: 0, core: 1, two: 0, sect: 0, free: 0, x: -Q + THICK },
  frame: [-230, -320, 460, 340], tall: [-190, -340, 380, 420],
  title: { set: { gap: 22, gapTall: 17, rod: 1 }, frame: [-202, -273, 404, 320], tall: [-154, -393, 307, 394], room: [0.37, 0.125, 0.98, 0.862] },
  beats: [
    { say: "Set equal rods around one center, and their tips make a ball.", at: "l", set: { solid: 0, yaw: 20, yawTall: 20 }, frame: [-150, -286, 320, 290], tall: [-129, -380, 257, 373] },
    { say: "Close the gaps between the tips and the ball has a skin. Paint it, then cut the ball into seven slices of equal thickness.", at: "tl", set: { gap: 15, gapTall: 12, rod: 1, yaw: 20, yawTall: 46, pitch: 16 }, frame: [-250, -272, 418, 297], tall: [-150, -330, 300, 440] },
    { say: "Lay a tape across the skin of two slices. The middle one is big around, but its strip of skin is narrow. The end one is small, and its strip is broad.", at: "r", set: { gap: 48, gapTall: 48, few: 1, tape: 1, yaw: 44, yawTall: 44, pitch: 22 }, frame: [-246, -274, 365, 300], tall: [-225, -407, 318, 461] },
    { say: "The thin slice at the right reaches half as far from the rod as the middle one, so it is half as far around. But its skin leans, and the strip is twice as broad. Half times two is one.", at: "r", set: { sect: 1, yaw: 0, yawTall: 0, pitch: 0 }, frame: [-26, -316, 200, 182], tall: [-20, -304, 170, 246] },
    { say: "Push each strip straight out until it is as big around as the middle one. It stretches around and shrinks across by the same amount.", at: "l", set: { push: 0.6, two: 1, yawTall: 36, pitch: 20 }, frame: [-205, -304, 400, 326], tall: [-127, -426, 304, 441] },
    { say: "All seven strips come out equal, because a smaller slice has a broader strip.", size: "l", at: "tl", set: { push: 1, two: 1, core: 0, gap: 34, gapTall: 24, yaw: 32, yawTall: 58 }, frame: [-326, -317, 532, 350], tall: [-204, -424, 386, 550] },
  ],
  play: { say: "Slide the ring along the ball and try to make it shrink. It is the skin of the pale slice inside it, pushed straight out.", at: "l", set: { free: 1, push: 1, two: 1, core: 1, gap: 0, gapTall: 0, rod: 1, yaw: 34, yawTall: 46, pitch: 22 }, frame: [-196, -296, 392, 346], tall: [-186, -424, 378, 500] },
  handles: [{ key: "x", min: -Q, max: Q - THICK, label: "The ring, along the ball", value: told, from: 7, at: (s, env) => view(fit(s, env)).p(spot(s.x + THICK / 2, 1)) }],
  draw(g, state, env) {
    // One thing at a time, forward and backward: the skin closes over the rods, the ball goes onto its stand, the cuts open.
    const { look } = env, s = fit(state, env), w = view(s, g), cover = lerp(-Q, Q, phase(s.solid, 0.05, 0.5)), stand = phase(Math.min(s.rod, s.solid), 0.35, 0.65) * (1 - phase(s.few, 0.08, 0.42)), free = s.free > 0.9;
    const gone = (i) => { const n = { 1: 0, 6: 0.08, 2: 0.16, 5: 0.24, 4: 0.32 }[i]; return n == null ? 0 : phase(s.few, 0.4 + 0.5 * n, 0.76 + 0.6 * n) * (1 - phase(s.sect, 0.03 + 0.4 * n, 0.3 + 0.4 * n)); }, few = gone(4), high = env.tall ? 680 : 430, core = phase(s.core, 0.25, 0.5), back = phase(s.free, 0.5, 0.8), two = phase(s.two, 0.4, 0.65), push = (s.push < 0.6 ? s.push : lerp(0.6, 1, phase(s.push, 0.6, 0.8))) * phase(s.two, 0.6, 1);
    const gap = s.gap * phase(s.solid, 0.68, 1) * (1 - phase(s.sect, 0.25, 0.5)) * (s.push > 0.6 ? 1 - phase(s.core, 0, 0.25) : 1), blue = shade(look.indigo, 0.06), level = (x) => 0.5 - x * 1e-4; // the reader is always nearer the left end, so what lies farther left is painted later
    // the slices, or in the reader's hands one slice of any place and the ball on both sides of it
    const list = (free ? [{ i: 0, a: -Q, b: s.x }, { i: 1, a: s.x, b: s.x + THICK }, { i: 6, a: s.x + THICK, b: Q }] : range(CUTS, (i) => ({ i, a: -Q + i * THICK, b: Math.min(-Q + (i + 1) * THICK, cover) })))
      .filter((p) => p.b - p.a > 0.05).map((p) => ({ ...p, shift: (p.i - 3) * gap, up: gone(p.i) * high, k: phase(push, (6 - p.i) * 0.1, (6 - p.i) * 0.1 + 0.4) * (p.i === 1 ? 1 : 1 - back), rosy: p.i % 2 ? two * (p.i === 1 ? 1 : 1 - phase(s.free, 0.6, 0.85)) : 0 })).filter((p) => p.up < high * 0.998);
    const solids = [], hollow = [], body = (f) => solids.push(range(5, (j) => range(48, (i) => f(i / 48, j / 4))).flat());
    for (const [j, p] of list.entries()) {
      const L = level((p.a + p.b) / 2 + p.shift), o = { shift: p.shift, up: p.up, k: p.k, lift: p.i === 1 ? 2 * phase(s.free, 0.5, 0.9) : 0 }, mid = p.a + p.rosy * (p.b - p.a), out = p.k > 0.002, nv = (a, b, r = Q) => Math.max(3, Math.round((Math.asin(clamp(b / r, -1, 1)) - Math.asin(clamp(a / r, -1, 1))) * 14));
      const skins = [[p.a, mid, look.rose], [mid, p.b, blue]].filter(([a, b]) => b - a > 0.05), how = { back: shade(look.plaster, -0.04), gloss: 0.4, shut: [true, false], rim: 1.2 };
      if (!out) { // still on the ball: a solid slice, with the cut showing on its near side
        for (const [a, b, color] of skins) surface(w, look, skin(a, b, o), { ...how, nu: 76, nv: nv(a, b), color, solid: true, layer: L });
        const c = wide(p.a), disc = (r, n) => circle(p.a + p.shift, r, n).map(([x, y, z]) => [x, y, z + p.up]); if (c > 1 && (gap > 0.2 || s.few > 0.4 || list[j - 1]?.k > 0.002)) { w.face(disc(c), { normal: [-1, 0, 0], solid: true, layer: L + 1e-6, edge: look.edge, width: 1.3, fill: shade(skins[0][2], -0.2) }); if (c > 7) { w.face(disc(c - SKIN), { color: look.plaster, normal: [-1, 0, 0], solid: true, layer: L + 2e-6, edge: look.edge, width: 0.8 }); w.face(disc(5, 24), { normal: [-1, 0, 0], solid: true, layer: L + 3e-6, fill: look.edge }); } }
        if (!p.i) pole(g, look, w, p.shift, skins[0][2], L + 1e-6);
        const rise = p.up / high; body(skin(p.a, p.b, { shift: p.shift, up: 0.3 * p.up, thin: 1 - rise })); // the shadow slides off and shrinks as its slice goes up
        continue;
      }
      const r = Math.max(0.5, Q * core - SKIN), [a, b] = [Math.max(p.a, -r), Math.min(p.b, r)]; // the bare ball inside, which can shrink away. Its far half is hidden once the strips there are out
      if (r > 3 && b - a > 0.05 && (free || p.i < 3 || p.k < 0.999)) { surface(w, look, skin(a, b, { r, shift: p.shift }), { nu: 76, nv: nv(a, b, r), color: look.plaster, gloss: 0.1, shut: [true, false], solid: true, layer: L, rim: 1 }); if (a <= -r + 0.01) pole(g, look, w, p.shift, look.plaster, L + 5e-7, r); body(skin(a, b, { r, shift: p.shift })); }
      for (const [c, d, color] of skins) { wrap(w, look, skin(c, d, o), { ...how, nv: p.k > 0.999 ? 2 : nv(c, d), color }, L); hollow.push(skin(c, d, o)); }
      if (p.i === 1) for (const [x, z] of [[p.b, L - 2e-6], [p.a, L + 2e-6]]) { const c = wide(x, Q - SKIN), d = lerp(c, Q, phase(s.free, 0.82, 1)); if (d - c > 3 && s.free > 0.82) range(12, (j) => { const t = ((j + 0.5) / 12) * TAU; trail3(w, look, [at(x, c, t), at(x, d, t)], { color: look.brass, thick: 2.6, nudge: 0, layer: z }); }); } // spokes: straight out from the rod
    }
    if (free) for (let i = 1; i < CUTS; i++) { const x = -Q + i * THICK, a = 1 - phase(s.free, 0.9, 1); if (a > 0.01 && Math.abs(x - s.x) > 1 && Math.abs(x - s.x - THICK) > 1) w.paint([x, 0, HIGH], () => g.line(circle(x, wide(x)).filter((q) => w.faces([x, q[1], q[2] - HIGH])).map(w.p), { stroke: look.edge, width: 1.2, alpha: a }), { layer: level(x) + 1 }); }
    const mine = list.find((p) => p.i === 1), k = mine ? mine.k : 0, x = free ? s.x + THICK / 2 : SPOT, c = spot(x, k, R * phase(cover, SPOT - 20, SPOT + 40)); // a bead on the end of its rod, then a ball on the skin
    if (!s.few || mine) { const up = mine ? mine.up : 0; w.paint(c, () => ball(g, look, w.p([c[0] + (mine ? mine.shift : 0), c[1], c[2] + up])), { nudge: -ON, layer: level(x + (mine ? mine.shift : 0)) + 5e-6 }); }
    if (s.tape > 0.8) for (const p of list) if (p.i % 3 === 0 && p.i < 6) tape(g, look, w, p, phase(s.tape, 0.8, 1), level((p.a + p.b) / 2 + p.shift) + 5e-6);
    // the stand comes in from both sides
    if (stand > 0.002) {
      const d = (1 - stand) * 800, end = Q + 3 * gap + 34 + 16 * back, to = end - 7 - d, bar = (a, b) => { solids.push([[a, -3, HIGH], [a, 3, HIGH], [b, -3, HIGH], [b, 3, HIGH]]); trail3(w, look, range(5, (j) => [lerp(a, b, j / 4), 0, HIGH]), { color: look.brass, thick: 7, nudge: 0, layer: level((a + b) / 2) }); };
      let from = -end + 7 - d;
      for (const [a, b] of [...list.filter((p) => Math.max(wide(p.a), wide(p.b)) > 5 && p.up < 1).map((p) => [p.a + p.shift, p.b + p.shift]), [1e5, 1e5]]) { const e = Math.min(a, to); if (e - from > 0.5) bar(from, e); from = Math.max(from, b); if (from >= to) break; }
      for (const x of [-end - d, end + d]) { w.box({ size: [14, 34, HIGH + 9], at: [x, 0, 0], color: look.box, layer: level(x) }); solids.push([-7, 7].flatMap((a) => [-17, 17].flatMap((b) => [0, HIGH + 9].map((h) => [x + a, b, h])))); }
    }
    // equal rods from one center, with a bead on every end that the skin has not reached
    if (cover < Q - 0.01) {
      const C = [0, 0, HIGH], P = spot(SPOT, 0, 0), aim = [P[0] / Q, P[1] / Q, (P[2] - HIGH) / Q], near = (d) => d[0] * aim[0] + d[1] * aim[1] + d[2] * aim[2]; body(skin(-Q, Q));
      for (const d of [...RODS.filter((d) => near(d) < 0.986), aim]) { const tip = d.map((v, i) => C[i] + v * Q), red = d === aim; w.paint(d.map((v, i) => C[i] + v * Q * 0.6), () => g.line([w.p(C), w.p(tip)], { stroke: red ? look.point : look.brass, thick: red ? 3.4 : 1.7 })); if (!red && tip[0] > cover) w.paint(tip, () => ball(g, look, w.p(tip), { r: 5.4, color: look.plaster })); }
      w.paint(C, () => ball(g, look, w.p(C), { r: 9, color: look.brass }));
    }
    castShadow(w, look, hollow, { ...(list.some((p) => p.k > 0.002 && p.k < 0.999) ? { nu: 48, nv: 3 } : { nu: 72, nv: 1 }), solids, alpha: lerp(0.18, 0.3, (cover + Q) / (2 * Q)) });
    if (s.sect > 0.6) section(g, look, w, phase(s.sect, 0.6, 0.96));
    w.done();
  },
  notes: {
    answer: "None of them. Every slice of the same thickness has the same amount of skin. A slice near the end is smaller around, but its skin leans over, so the strip is broader by exactly as much. Archimedes proved it more than 2,200 years ago.",
    meet: [
      ["Soap bubbles", "Soap film pulls itself as small as it can. Of all the shapes that hold the same air, a sphere needs the least skin."],
      ["World maps", "Pushing the globe straight out onto a tube makes a map on which every country has its true area, though its shape is stretched."],
      ["Oranges", "An orange 8 centimeters across has as much peel as four flat circles 8 centimeters across."],
      ["Ball bearings", "A ball is equally wide in every direction, so it can roll any way at all without lifting the load."],
    ],
    number: ["4", "Flat circles as wide as the ball that its skin would cover. The skin's area is 4 times pi times the radius squared."],
    wrong: ["The slice from the middle has the most skin, because it is the biggest.", "It has the most inside, and the longest way around. Its strip of skin is also the narrowest, and the two effects cancel exactly."],
    about: { name: "Sphere", wiki: "https://en.wikipedia.org/wiki/Sphere" }, see: ["mathematics/pi", "mathematics/torus", "cartography/mercator-projection"],
  },
};

/** A strip around the rod, in two pieces that meet exactly where it turns away from the reader. The near piece is painted over the ball and the far one under it. */
function wrap(w, look, f, o, layer) {
  const [ex, ey, ez] = w.eye, E = Math.hypot(ey, ez), top = Math.atan2(ez, ey), n = o.nv;
  const known = new Map(), turn = (v) => { if (!known.has(v)) known.set(v, find(v)); return known.get(v); }, find = (v) => { const [x0, r0] = f.ring(Math.max(0, v - 1e-3)), [x1, r1] = f.ring(Math.min(1, v + 1e-3)); return Math.acos(clamp(((r1 - r0) * ex) / ((x1 - x0) * E), -1, 1)); }; // how far around from the top it can still be seen
  for (const near of [true, false]) {
    const L = layer + (near ? 1e-6 : -1e-6), arc = (t, v) => { const h = turn(v); return at(...f.ring(v), top + (near ? h * (2 * t - 1) : h + (TAU - 2 * h) * t)); }, wide = range(n + 1, (j) => turn(j / n)).map((h) => (near ? h : Math.PI - h)); if (Math.max(...wide) < 0.01) continue;
    surface(w, look, arc, { ...o, nu: 40, solid: false, shut: [false, false], layer: L, rim: 0 });
    const lines = [0, 1].flatMap((e) => [range(61, (i) => arc(i / 60, e)), range(n + 1, (j) => j).filter((j) => wide[j] > 0.01 && wide[j] < Math.PI - 0.01).map((j) => arc(e, j / n))]).filter((l) => l.length > 1);
    w.paint([f.ring(0.5)[0], 0, HIGH], () => w.g.line(lines.map((l) => l.map(w.p)), { stroke: look.edge, width: o.rim }), { layer: L + 5e-7 });
  }
}
/** The end of the ball: one round patch with the light running across it, so the skin closes smoothly, and the hole for the rod. */
function pole(g, look, w, shift, color, layer, r = Q) {
  const c = Math.min(36, r * 0.4), x = shift - wide(c, r), [, ly, lz] = w.light, l = Math.hypot(ly, lz), O = w.p([x, 0, HIGH]), [a, b] = [[x, 1, HIGH], [x, 0, HIGH + 1]].map((p) => { const q = w.p(p); return [q[0] - O[0], q[1] - O[1]]; }), det = a[0] * b[1] - a[1] * b[0]; if (r < 6 || Math.abs(det) < 0.02) return;
  const gx = (ly * b[1] - lz * a[1]) / det, gy = (lz * a[0] - ly * b[0]) / det, far = (t) => { const k = (c * l * t) / (gx * gx + gy * gy); return [O[0] + gx * k, O[1] + gy * k]; }; // the direction on the page in which the skin turns toward the light
  w.paint([x, 0, HIGH], () => { if (Math.abs(det) > 0.29) g.poly(circle(x, c, 48).map(w.p), { fill: g.linear(far(-1), far(1), range(9, (i) => { const t = (c * (i / 4 - 1)) / r; return [i / 8, w.tone([-Math.sqrt(1 - t * t), (t * ly) / l, (t * lz) / l], color, color === look.plaster ? 0.1 : 0.4)]; })) }); if (r > 40) g.poly(circle(shift - r, 5, 24).map(w.p), { fill: look.edge }); }, { nudge: -ON, layer });
}
/** A measuring tape laid across the skin from cut to cut, with a mark at every quarter of a slice. t: how far it has been pulled out. */
function tape(g, look, w, p, t, layer) {
  const A = rad(146), f = skin(p.a, p.b, { shift: p.shift, lift: 1.2 }), u = (A + Math.PI / 2) / TAU, long = Q * (Math.asin(clamp(p.b / Q, -1, 1)) - Math.asin(clamp(p.a / Q, -1, 1))), side = (v, k) => { const [x, y, z] = f(u, v); return w.p([x, y - Math.sin(A) * k, z + Math.cos(A) * k]); };
  w.paint([p.shift, 0, HIGH], () => {
    const n = 16; for (let i = 0; i < n; i++) { const [a, b] = [(t * i) / n, (t * (i + 1)) / n], m = f(u, (a + b) / 2), c = w.tone([(m[0] - p.shift) / Q, m[1] / Q, (m[2] - HIGH) / Q], look.box, 0.1); g.poly([side(a, 6), side(b, 6), side(b, -6), side(a, -6)], { fill: c, stroke: c, width: 0.8 }); }
    g.line(range(Math.floor((long * t * 4) / THICK + 1e-6) + 1, (i) => { const v = (i * THICK) / 4 / long; return [side(v, 6), side(v, i % 4 ? 0 : -6)]; }), { stroke: look.edge, width: 1.1, cap: "butt" });
    g.poly([...range(n + 1, (i) => side((t * i) / n, 6)), ...range(n + 1, (i) => side(t * (1 - i / n), -6))], { stroke: look.edge, width: 1.1 });
    if (p.a <= -Q) g.poly(circle(p.shift - Q - 1, 7, 28).map(w.p), { fill: look.brass, stroke: look.edge, width: 1.1 }); // on the end slice it is pinned where the rod went through
  }, { layer });
}
/** The ball cut in half along the rod and seen flat: two slices of one thickness, one through the middle and one where the ball is half as wide. a: how far the cut half has been uncovered, from left to right. */
function section(g, look, w, a) {
  const C = w.p([0, 0, HIGH]), at = (x, y) => [C[0] + x, C[1] - y], T = 14, far = Q * Math.sin(rad(60)), arc = (x0, x1, r = Q) => range(17, (i) => { const t = lerp(Math.asin(x0 / Q), Math.asin(x1 / Q), i / 16); return at(r * Math.sin(t), r * Math.cos(t)); }), to = lerp(-Q - 4, Q + 60, a);
  w.paint([0, 0, HIGH], () => g.with({ clip: [at(-Q - 40, Q + 60), at(to, Q + 60), at(to, -Q - 60), at(-Q - 40, -Q - 60)] }, () => {
    g.circle([C[0] + 5, C[1] + 6], Q, { fill: look.shadow, alpha: 0.32 }).circle(C, Q, { fill: g.linear([C[0] - Q * 0.7, C[1] - Q * 0.8], [C[0] + Q * 0.8, C[1] + Q * 0.7], [[0, shade(look.plaster, 0.4)], [0.5, look.plaster], [1, shade(look.plaster, -0.1)]]), stroke: look.edge, width: 1.5 });
    for (const m of [0, far]) { const x0 = m - T / 2, x1 = m + T / 2, q = range(9, (i) => { const x = lerp(x0, x1, i / 8); return at(x, wide(x, Q - 3)); }); g.poly([at(x0, 0), ...q, at(x1, 0)], { fill: g.linear(at(x0, 0), at(x1, 0), [[0, mix(look.box, look.plaster, 0.55)], [1, mix(look.box, look.plaster, 0.2)]]), stroke: look.edge, width: 1 }); }
    g.line([at(-Q, 0), at(Q, 0)], { stroke: look.edge, thick: 4 + 1.8 * g.px, cap: "butt" }).line([at(-Q, 0), at(Q, 0)], { stroke: look.brass, thick: 4, cap: "butt" }).line([at(-Q, 1), at(Q, 1)], { stroke: shade(look.brass, 0.45), thick: 0.8, cap: "butt" });
    g.circle(C, Q - 2.5, { stroke: look.edge, thick: 5.2 + 1.4 * g.px }).circle(C, Q - 2.5, { stroke: look.indigo, thick: 5.2 });
    for (const m of [0, far]) { // the strip of skin, and a brass stick that measures how far it is from the rod
      const [m0, m1] = [m - T / 2, m + T / 2], low = Q - 6.4, stick = [at(m, 0), at(m, wide(m, Q - 2))]; g.line(stick, { stroke: look.edge, thick: 3.2 + 1.8 * g.px, cap: "butt" }).line(stick, { stroke: look.brass, thick: 3.2, cap: "butt" }).line(stick.map(([x, y]) => [x - 0.8, y]), { stroke: shade(look.brass, 0.45), thick: 0.7, cap: "butt" });
      g.poly([...arc(m0, m1, Q + 1.6), ...arc(m0, m1, low).reverse()], { fill: g.linear(at(m0, Q), at(m1, 0), [[0, shade(look.rose, 0.18)], [1, look.rose]]), stroke: look.edge, width: 1.5, join: "round" });
    }
    g.circle(at(0, 0), 3.4, { fill: look.brass, stroke: look.edge, width: 1.2 }).circle(at(far, 0), 3.4, { fill: look.brass, stroke: look.edge, width: 1.2 });
    const say = (t, p) => g.type(t, p, 13, { fill: look.ink }), out = Q + 15; say("1", at(17, 58)); say("½", at(far - 18, 32)); say("1", at(0, out)); say("2", at(out * Math.sin(rad(60)), out * Math.cos(rad(60))));
  }), { layer: 5 });
}
