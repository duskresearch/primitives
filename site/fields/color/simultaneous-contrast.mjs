// Six cut papers and one gray, seen from straight above. Then the camera tips over and black and white turn into stacks,
// each as high as its paper is light (lightness in OKLCH, 0 to 1). Every gray on this page is the same number, GRAY, always opaque.
import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, phase, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { lch } from "./parts.mjs";
import look from "./look.mjs";

const G0 = 0.6, GRAY = lch(G0, 0, 0), S = 90, C = 32, TALL = 185, FAR = 640, HANG = 186;
/** Each paper: its color, where it lies, and which way it slides off the page. Phones get the last two on top instead of at the side. */
const PAPERS = {
  ye: { name: "yellow", color: lch(0.78, 0.155, 92), at: [-90, 90], off: [0, 1] }, bl: { name: "blue", color: lch(0.47, 0.17, 260), at: [90, 90], off: [1, 0] },
  re: { name: "red", color: lch(0.57, 0.18, 28), at: [270, 90], up: [-90, 270], off: [1, 0.2] }, gn: { name: "green", color: lch(0.55, 0.13, 150), at: [270, -90], up: [90, 270], off: [1, -0.2] },
  bk: { name: "black", at: [-90, -90], off: [0, -1] }, wh: { name: "white", at: [90, -90], off: [0, -1] },
};
/** The front is cut away first, while everything is still flat. Then the stacks rise. Phones have the height for taller ones. */
const cutAt = (s) => phase(s.rise, 0.42, 0.62), up = (env) => TALL * (env.tall ? 2.4 : 1), high = (s, env) => phase(s.rise, 0.62, 1) * up(env);
const home = (k, env) => (env.tall && PAPERS[k].up) || PAPERS[k].at;
/** Where a paper lies when it is v of the way in. The big black and white sheets come from the sides, the squares from their own edge. */
const place = (k, v, env, big = 0) => {
  const h = home(k, env); if (big > 0) return [h[0] + (k === "bk" ? -460 : 460) * (1 - phase(v, 0, 0.72)), h[1]];
  const d = env.tall && PAPERS[k].up ? [0, 1] : env.tall && k === "ye" ? [-1, 0] : PAPERS[k].off, o = FAR * (1 - v) * (env.tall && (k === "bk" || k === "wh") ? 4 : 1); return [h[0] + d[0] * o, h[1] + d[1] * o];
};
/** The loose chip may go anywhere on the papers. */
const loose = (s, env) => (s.free > 0.999 ? [clamp(s.ax, -140, env.tall ? 140 : 320), clamp(s.ay, -140, env.tall ? 320 : 140)] : [s.ax, s.ay]);
/** The two halves of the strip. They meet, the scissors go through, and they part a little. */
const halves = (s) => { const u = phase(s.snip, 0, 0.34) * (1 - smooth(clamp(s.snip - 1))), part = u * phase(s.snip, 0.5, 0.78); return [[lerp(s.ax, -C, u) - 4.5 * part, s.ay, 0.03 * part], [lerp(s.bx, C, u) + 4.5 * part, s.by, -0.03 * part]]; };
const on = (s, env) => { const [x, y] = loose(s, env), k = Object.keys(PAPERS).find((q) => { const h = home(q, env); return Math.abs(x - h[0]) <= S && Math.abs(y - h[1]) <= S; }) ?? "bk", h = home(k, env); return { k, touch: k !== "ye" && Math.abs(x - h[0]) < 2 * C && Math.abs(y - h[1]) < 2 * C }; };
const cards = { snip: 2, two: 1 }, relief = { snip: 2, bk: 1, wh: 1, rise: 1, pitch: 26, yaw: 24 }, gone = { ay: 90 + FAR, by: 90 + FAR };
const all = { ye: 1, bl: 1, re: 1, gn: 1, bk: 1, wh: 1 };

export default {
  ask: "Six gray squares, all cut from one sheet of paper. Why do they look like six different grays?",
  opening: { ye: 0, bl: 0, re: 0, gn: 0, bk: 0, wh: 0, Y: 0, B: 0, join: 0, big: 0, near: 0, two: 0, snip: 0, ax: -90, ay: 90, bx: 90, by: 90, rise: 0, yaw: 0, pitch: 90, dim: 1, line: 0, step: 0, free: 0, away: 0, lb: 0.22, lw: 0.95 },
  frame: [-180, -180, 540, 360], tall: [-180, -360, 360, 540],
  title: { set: all, frame: [-180, -180, 506, 360], tall: [-180, -360, 360, 540], room: [0.436, 0.1, 1.01, 1.02], tallRoom: [0.02, 0.085, 0.98, 0.7] },
  beats: [
    { say: "Scissors cut a strip of gray paper in two.", at: "l", set: { snip: 1, two: 1 }, frame: [-92, -158, 184, 190], tall: [-76, -168, 152, 262], room: [0.34, 0.07, 1, 1] },
    { say: "Yellow paper slides under one half and blue paper under the other. On yellow the gray turns cool and bluish. On blue it turns warm.", at: "l", set: { ...cards, Y: 1, B: 1, ax: -62, bx: 62 }, frame: [-224, -202, 343, 214], tall: [-118, -284, 236, 388], room: [0, 0, 1, 1], tallRoom: [0, 0.085, 1, 0.815] },
    { say: "Carry one half over to the other, and they match again.", at: "tl", on: PAPERS.ye.color, set: { ...cards, Y: 1, join: 1, big: 1, ax: -62, bx: 2 }, frame: [-133, -168, 206, 129], tall: [-101, -226, 142, 260], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Black and white pull at it too. The same gray looks pale on black and dark on white.", at: "r", set: { ...cards, join: 1, bk: 1, wh: 1, big: 1, near: 28, ax: -62, bx: 62, ay: -90, by: -90 }, frame: [-102, -22, 343, 214], tall: [-118, -104, 236, 388], room: [0, 0, 1, 1], tallRoom: [0, 0.085, 1, 0.83] },
    { say: "Now stack each paper as high as it is light. Black makes a low stack, gray a middling one, and white a tall one.", at: "bl", set: { ...relief, ay: -90, by: -90 }, frame: [-206, -186, 412, 262], tall: [-190, -495, 380, 600], room: [0.06, 0.09, 0.96, 0.8] },
    { say: "From the side, a red thread pulled tight touches both grays. They stand at the same height.", at: "r", set: { ...relief, ...gone, line: 1, yaw: 0, pitch: 9 }, frame: [-212, -192, 408, 214], tall: [-206, -610, 400, 650], room: [0.02, 0.1, 0.65, 0.96] },
    { say: "Up from black, down from white. The eye reads the step more than the height.", size: "l", at: "tl", set: { ...relief, ...gone, line: 1, step: 1, yaw: 0, pitch: 9 }, frame: [-256, -236, 400, 250], tall: [-160, -440, 300, 465], room: [0, 0, 1, 1], tallRoom: [0, 0.28, 1, 0.985] },
    { say: "A cloud covers the Sun, and every stack sinks. The steps are still there. Light changes all day, so the eye goes by the steps, and one gray looks pale beside black and dark beside white.", at: "l", set: { ...relief, ...gone, dim: 0.66 }, frame: [-206, -146, 412, 226], tall: [-190, -400, 380, 490], room: [0.32, 0.09, 1, 0.98], flood: mix(look.ground, look.shadow, 0.24) },
  ],
  play: { say: "Carry the loose gray onto any other gray. Try to find one it doesn't match. Then slide the papers away.", at: "l", set: { ...all, snip: 2, free: 1, ax: 0, ay: 28, by: 90, bx: 90, rise: 0, yaw: 0, pitch: 90, dim: 1, line: 0, step: 0 }, frame: [-180, -180, 540, 360], tall: [-180, -360, 360, 540], room: [0.425, 0.1, 0.97, 0.93], tallRoom: [0.02, 0.085, 0.98, 0.72], flood: look.ground },
  handles: [{ keys: ["ax", "ay"], ranges: [[-140, 320], [-140, 320]], label: ["The loose gray, left and right", "The loose gray, up and down"], from: 9, at: (s, env) => { const p = loose(s, env); return [p[0], -p[1]]; }, drag: (p, s, env) => { const q = loose({ free: 1, ax: p[0], ay: -p[1] }, env); return { ax: q[0], ay: q[1] }; }, value: (s, env) => { const o = on(s, env); return `The loose gray is on ${PAPERS[o.k].name} paper${o.touch ? ", and it matches the gray it touches" : ""}`; } }],
  buttons: [{ name: "bare", label: "Slide the papers away", from: 9, lasts: 1.6, set: { away: 1 }, says: "The colored papers are gone, and all the grays are the same gray" }],
  thumb: 0, strip: [2, 3, 4, 7],
  draw(g, s, env) {
    const { look, tall: T } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), p = (x, y, z = 0) => w.p([x, y, z]), H = high(s, env), stay = 1 - s.away, inks = { bk: lch(s.lb * s.dim, 0, 0), wh: lch(s.lw * s.dim, 0.004, 90), gray: s.dim > 0.999 ? GRAY : lch(G0 * s.dim, 0, 0) };
    if (s.dim < 0.999) g.flood(mix(look.ground, look.shadow, (0.24 * (1 - s.dim)) / 0.34));
    const put = (x, y, lo, rot, bare = 0) => { if (bare > 0.01) for (let i = 1; i < 7; i++) patch(g, p, x + i * 0.5, y - i * 0.62, look.shadow, lo, rot, 0.085 * bare); patch(g, p, x, y, inks.gray, lo, rot); }, square = ([x, y]) => [x - S, y - S, x + S, y + S];
    // the right-hand papers first, so the ones on the left lie over them. Then the grays that belong to them
    for (const k of ["re", "gn", "bl", "ye"]) if (s[k] * stay > 0.002) { const q = place(k, s[k] * stay, env); flat(g, look, p, square(q), PAPERS[k].color, k.charCodeAt(0), q); }
    // the two big sheets: yellow lies under both halves, and blue comes in on top of it
    const j = smooth(s.join), top = 90 + lerp(T ? HANG : S, 420, j), low = 90 - lerp(T ? HANG : 520, 700, j);
    if (s.Y > 0.002) { const x = -780 * (1 - phase(s.Y, 0, 0.55)); flat(g, look, p, [x - 760, low, x + 420, top], PAPERS.ye.color, 121, [x, 90]); }
    if (s.B > 0.002) { const x = 560 * (1 - phase(s.B, 0.35, 1)); flat(g, look, p, [x, low, x + 760, top], PAPERS.bl.color, 98, [x + 90, 90]); }
    for (const [k, L] of [["wh", s.lw], ["bk", s.lb]]) if (s[k] > 0.002) {
      const v = s[k] * stay, [x, y] = place(k, v, env, s.big), b = phase(s.big, 0.42, 1), side = lerp(S, 640, b), m = k === "bk" ? -1 : 1, o = -m * s.near, yf = lerp(-lerp(S, T ? HANG : 520, b), 0, cutAt(s)), rise = clamp(H / (0.02 * TALL)), left = 1 - clamp((H - 0.02 * TALL) / (0.1 * TALL));
      if (left > 0) g.with({ alpha: left }, () => {
        if (v > 0.002) flat(g, look, p, [m < 0 ? x - side : x - S, y + yf, m < 0 ? x + S : x + side, y + lerp(S, T ? HANG : S, b)], inks[k], k.charCodeAt(0), [x, y]);
        if (s.two < 0.97 || s.big < 0.001) { const q = place(k, s[k], env, s.big); put(q[0] + o, q[1], Math.max(-C, yf), 0, s.away); }
      });
      if (rise > 0) g.with({ alpha: rise }, () => stack(g, look, w, p, { x, y, o, zp: L * s.dim * H, zg: G0 * s.dim * H, color: inks[k], gray: inks.gray, slice: cutAt(s), unit: up(env) / 38, shade: k === "wh" }));
    }
    for (const k of ["re", "gn"]) if (s[k] > 0.002) put(...place(k, s[k], env), -C, 0, s.away);
    // the two halves of the strip, with one blade of the scissors under them and one over
    const cutter = s.snip > 0 && s.snip < 1.7, tool = { at: [0, -lerp(lerp(lerp(-430, -62, phase(s.snip, 0.2, 0.46)), 40, phase(s.snip, 0.42, 0.95)), -430, phase(s.snip, 1, 1.4))], open: lerp(0.3, 0.075, phase(s.snip, 0.42, 0.95)) + 0.2 * phase(s.snip, 1, 1.3) };
    if (cutter) half(g, look, -1, tool);
    if (s.snip > 1.5 && s.two < 0.5) { if (s.bl > 0.002) put(...place("bl", s.bl, env), -C, 0, s.away); if (s.ye > 0.01) { const [x, y] = loose(s, env); for (let i = 1; i < 6; i++) patch(g, p, x + i * 0.55, y - i * 0.8, look.edge, -C, 0, 0.075); patch(g, p, x, y, inks.gray); } }
    else if (!(s.two < 0.9 && s.rise > 0)) { const bare = clamp(1 - 4 * Math.max(s.ye, s.Y, s.bk)); const [a, b] = halves(s); put(...a.slice(0, 2), -C, a[2], bare); put(...b.slice(0, 2), -C, b[2], bare); if (b[0] - a[0] < 2 * C + 1 && !a[2]) g.poly([[a[0], -C], [b[0], -C], [b[0], C], [a[0], C]].map(([x, y]) => p(x, a[1] + y)), { fill: inks.gray }); }
    if (cutter) half(g, look, 1, tool);
    // a red thread pulled tight along the front, level with the gray
    const z = G0 * s.dim * H, front = -90;
    if (s.line > 0.02 && H > 1) { const a = -196, b = lerp(a, 183.5, s.line); g.line([p(a, front, z), p(b, front, z)], { stroke: shade(look.red, -0.5), thick: 2.6 }).line([p(a, front, z), p(b, front, z)], { stroke: look.red, thick: 1.6 }); for (const x of [a, b]) g.circle(p(x, front, z), 3.4, { fill: look.red, stroke: look.edge, width: 1 }); }
    if (s.step > 0.02 && H > 1) for (const [x, L] of [[-90 - C - 17, s.lb], [90 - C - 17, s.lw]]) { const from = L * s.dim * H, to = lerp(from, z + Math.sign(from - z) * 1.6, s.step), a = p(x, front, from), b = p(x, front, to); if (Math.abs(to - from) > 8) g.line([p(x - 9, front, from), p(x + 9, front, from)], { stroke: look.red, thick: 1.6 }).arrow(a, b, { stroke: look.red, thick: 3.4, width: 4, head: 11 }); }
  },
  notes: {
    answer: "The eye goes by how different a patch is from what lies around it, more than by how much light it sends. A gray on black is lighter than its neighbor, so it looks pale. On white it is darker, so it looks dark. On a colored paper it leans toward the opposite color. This is simultaneous contrast.",
    meet: [
      ["The dye works", "Around 1825, weavers in Paris complained that a black yarn looked weak. The chemist Michel Eugène Chevreul found nothing wrong with the dye. The colors woven beside it were the cause."],
      ["Paint cards", "A gray that looked plain in the shop can look blue or pink on the wall, because the floor and the furniture push it. Try it next to the things that will stay."],
      ["Art school", "Josef Albers had his students make one color look like two with cut paper. His book Interaction of Color, from 1963, is full of their answers."],
      ["The Moon", "It looks white in the night sky. Its rock is dark gray, about as dark as worn asphalt. There is nothing brighter up there to compare it with."],
    ],
    number: ["1 gray", "Every gray square on this page is the same gray, except while the cloud passes."],
    wrong: ["Those squares were printed in different grays.", "Almost everybody says so at first. Cover the paper around two of them with your fingers, and they match."],
    about: { name: "Contrast effect", wiki: "https://en.wikipedia.org/wiki/Contrast_effect" }, see: ["color/color-constancy", "color/complementary-colors", "optics/simultaneous-contrast"],
  },
};
const patch = (g, p, x, y, gray, lo = -C, rot = 0, alpha = 1) => { const c = Math.cos(rot), d = Math.sin(rot); g.poly([[-C, lo], [C, lo], [C, C], [-C, C]].map(([a, b]) => p(x + a * c + b * d, y - a * d + b * c)), { fill: gray, alpha }); };
/** One sheet of colored paper lying flat, with the fibers that were pressed into it. mid is the point the fibers belong to. */
function flat(g, look, p, [x0, y0, x1, y1], color, seed, mid) {
  const q = (l) => l.map(([a, b]) => p(a, b)), box = (dx, dy) => q([[x0 + dx, y0 + dy], [x1 + dx, y0 + dy], [x1 + dx, y1 + dy], [x0 + dx, y1 + dy]]), bits = [], cell = 17;
  for (let i = 1; i < 8; i++) g.poly(box(i * 0.85, -i * 1.1), { fill: look.shadow, alpha: 0.05 });
  g.poly(box(0, 0), { fill: color });
  for (let i = Math.floor((x0 - mid[0]) / cell); i * cell < x1 - mid[0]; i++) for (let j = Math.floor((y0 - mid[1]) / cell); j * cell < y1 - mid[1]; j++) {
    const n = i * 91 + j * 7 + seed, a = [mid[0] + (i + hash(n, 1)) * cell, mid[1] + (j + hash(n, 2)) * cell], u = TAU * hash(n, 3), l = 1.6 + 3.4 * hash(n, 4); if (a[0] < x0 + 5 || a[0] > x1 - 5 || a[1] < y0 + 5 || a[1] > y1 - 5) continue;
    bits.push(q([[a[0] + l * Math.cos(u), a[1] + l * Math.sin(u)], a, [a[0] + l * 0.8 * Math.cos(u + 2.5), a[1] + l * 0.8 * Math.sin(u + 2.5)]]));
  }
  if (bits.length) g.line(bits, { stroke: shade(color, -0.5), width: 0.7, alpha: 0.13 });
  g.line(q([[x0, y0], [x0, y1], [x1, y1]]), { stroke: shade(color, 0.45), width: 1.4, alpha: 0.7 }).line(q([[x1, y1], [x1, y0], [x0, y0]]), { stroke: shade(color, -0.5), width: 1.2, alpha: 0.8 });
}
/** One half of a pair of scissors, seen from above, with its screw at the origin. m = 1 has its blade on the right and its ring on the left, and lies on top. */
function half(g, look, m, { at, open }) {
  const X = (l) => l.map(([x, y]) => [x * m, y]), ring = (a, b) => range(48, (i) => { const u = (i / 48) * TAU, x = a * Math.cos(u), y = b * Math.sin(u), c = Math.cos(0.3), d = Math.sin(0.3); return [(-24 + x * c - y * d) * m, 71 + x * d + y * c]; });
  const blade = X([[-1.2, 9], [-0.7, -103], [0.5, -105], [5.6, -78], [9.8, -36], [11, -8], [9, 9]]), shank = X([[10.5, -9], [10, 8], [4.5, 24], [-3, 42], [-7.2, 58], [-11.5, 56], [-17, 50], [-21, 49], [-12, 28], [-4, 10], [-2, -6]]), grip = mix(look.night, look.steel, 0.12), eye = [ring(18, 25), ring(11.5, 18).reverse()];
  g.with({ at: [at[0] + 3, at[1] + 4.5], rot: m * open }, () => g.poly(blade, { fill: look.shadow, alpha: 0.16 }).poly(shank, { fill: look.shadow, alpha: 0.16 }).poly(eye, { fill: look.shadow, alpha: 0.16, rule: "evenodd" }));
  g.with({ at, rot: m * open }, () => {
    g.poly(blade, { fill: g.linear([-2 * m, 0], [11 * m, 0], [[0, shade(look.steel, 0.45)], [0.24, shade(look.steel, 0.5)], [0.26, shade(look.steel, 0.02)], [0.8, shade(look.steel, -0.14)], [1, shade(look.steel, -0.4)]]), stroke: look.edge, width: 1.3 });
    g.poly(shank, { fill: grip, stroke: look.edge, width: 2.6 }).poly(eye, { fill: grip, stroke: look.edge, width: 2.6, rule: "evenodd" }).poly(shank, { fill: grip });
    g.line(ring(15, 22).slice(m > 0 ? 24 : 32, m > 0 ? 37 : 45), { stroke: look.steel, thick: 1.8, alpha: 0.55 }).line(X([[4.5, -4], [3.4, 10], [-3, 28]]), { stroke: look.steel, thick: 1.4, alpha: 0.35 });
    if (m > 0) g.circle([3, 0], 4.4, { fill: shade(look.steel, 0.12), stroke: look.edge, width: 1.2 }).line([[0.4, 1.8], [5.6, -1.8]], { stroke: look.edge, thick: 1.1 });
  });
}
/** A stack of one paper with the gray set into it. slice cuts away the front until the cut runs through the middle of the gray. */
function stack(g, look, w, p, { x, y, o = 0, zp, zg, color, gray, slice, unit, shade: casts }) {
  const x0 = x - S, x1 = x + S, y1 = y + S, yf = lerp(y - S, y, slice), c0 = x + o - C, c1 = x + o + C, d0 = y - C, d1 = y + C, cut = yf > d0, cf = Math.max(yf, d0), q = (l) => l.map((v) => p(...v)), rim = { stroke: look.edge, width: 1.1 }, sheets = (a, b, z0, z1, c) => { const n = Math.ceil((z1 - z0) / unit); if (n > 1) g.line(range(n - 1, (i) => { const z = z0 + (i + 1) * unit; return [p(a[0], a[1], z), p(b[0], b[1], z)]; }), { stroke: shade(c, -0.6), width: 0.7, alpha: 0.4 }); };
  const side = (a, b, z0, z1, c, k) => { if (z1 - z0 < 0.05) return; const f = shade(c, k); g.poly(q([[...a, z0], [...b, z0], [...b, z1], [...a, z1]]), { fill: f, ...rim }); sheets(a, b, z0, z1, f); };
  // the shadow on the table, to the right and toward you
  for (let i = 0; i < 8; i++) { const a = casts ? zp * 0.5 + i * 1.6 : 0, b = zp * 0.22 + i * 1.6; g.poly(q([[x0, yf, 0], [x0 + a, yf - b, 0], [x1 + a, yf - b, 0], [x1 + a, y1 - b, 0], [x1, y1, 0]]), { fill: look.shadow, alpha: 0.045 }); }
  const top = cut ? [[x0, yf], [c0, yf], [c0, d1], [c1, d1], [c1, yf], [x1, yf], [x1, y1], [x0, y1]] : null, up = (l, z) => l.map(([a, b]) => [a, b, z]);
  if (cut) g.poly(q(up(top, zp)), { fill: color, ...rim }); else { g.poly([q(up([[x0, yf], [x1, yf], [x1, y1], [x0, y1]], zp)), q(up([[c0, d0], [c1, d0], [c1, d1], [c0, d1]], zp))], { fill: color, rule: "evenodd" }); g.poly(q(up([[x0, yf], [x1, yf], [x1, y1], [x0, y1]], zp)), rim); }
  const grayTop = () => g.poly(q(up([[c0, cf], [c1, cf], [c1, d1], [c0, d1]], zg)), { fill: gray }), left = w.faces([-1, 0, 0]);
  if (zg < zp) {
    const open = cut ? [[c0, d1, zp], [c1, d1, zp], [c1, yf, zp], [c1, yf, zg], [c0, yf, zg], [c0, yf, zp]] : up([[c0, d1], [c1, d1], [c1, d0], [c0, d0]], zp);
    g.with({ clip: q(open) }, () => { side([c0, d1], [c1, d1], zg, zp, color, -0.2); if (left) side([c1, cf], [c1, d1], zg, zp, color, -0.3); else side([c0, cf], [c0, d1], zg, zp, color, -0.06); grayTop(); });
  }
  if (left) side([x0, yf], [x0, y1], 0, zp, color, 0.05); else side([x1, yf], [x1, y1], 0, zp, color, -0.42);
  if (cut) { side([x0, yf], [c0, yf], 0, zp, color, -0.14); side([c1, yf], [x1, yf], 0, zp, color, -0.14); side([c0, yf], [c1, yf], 0, Math.min(zg, zp), gray, -0.22); if (zg < zp) g.line(q([[c0, yf, zp], [c0, yf, zg], [c1, yf, zg], [c1, yf, zp]]), rim); }
  else side([x0, yf], [x1, yf], 0, zp, color, -0.14);
  if (zg >= zp) { if (left) side([c0, cf], [c0, d1], zp, zg, gray, 0.12); else side([c1, cf], [c1, d1], zp, zg, gray, -0.45); side([c0, cf], [c1, cf], cut ? 0 : zp, zg, gray, -0.22); grayTop(); g.poly(q(up([[c0, cf], [c1, cf], [c1, d1], [c0, d1]], zg)), rim); }
}
