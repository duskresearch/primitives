import { clamp, hash, lerp, phase, polar, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { lookAt, pencil, photo, PLACE, print, shot } from "./parts.mjs";

// One unit is one millimeter on the film, so the window in the card is a whole frame: 36 by 24. (0, 0) is the middle of the photograph as it was taken.
const picture = (tall) => (tall ? [-42, -62, 72, 88] : [-42, -30, 72, 53]), LEFT = [0.33, 0.03, 1, 0.98], RIGHT = [0, 0.03, 0.68, 0.98], W = 36, H = 24, THIRD = 1 / 3, HORIZON = 4;
const card = (wx, wy) => [wx - 26, wy - 20, 52, 43], TOWER = 6; // the tower stands 6 to the right of the middle, the horizon 4 below it
/** The card settles by itself when a thread comes within half a millimeter of the tower or the horizon. */
const settle = (v, spots) => spots.reduce((a, b) => (Math.abs(v - b) < 0.55 ? b : a), v), SPOTS = [[0, 12], [0, 8]];
const where = (s) => { const x = SPOTS[0].findIndex((v) => Math.abs(s.wx - v) < 0.3), y = SPOTS[1].findIndex((v) => Math.abs(s.wy - v) < 0.3); return `The tower ${x < 0 ? "is off the threads" : `rests on the ${["right", "left"][x]} thread`}, the horizon ${y < 0 ? "is off the threads" : `rests on the ${["lower", "upper"][y]} thread`}`; };

export default {
  ask: "Why do photographers move the subject away from the middle?",
  opening: { wx: 0, wy: 0, grid: 0, u: THIRD, mid: 0, path: 0, mea: 0, rot: 0 },
  frame: [-46, -22, 74, 46], tall: [-28, -58, 56, 88],
  title: { set: { grid: 1, rot: 4 }, at: "bl", room: [0.33, 0, 1, 0.745], frame: [-43, -23.5, 72, 47.5], tall: [-29, -55, 58, 84] },
  beats: [
    { say: "A card with a window slides over a photograph. Whatever shows in the window is the picture. Most of us put the lighthouse in the middle.", at: "l", room: LEFT, set: { wx: 6, wy: -1 }, frame: [-46, -26, 82, 50], tall: [-23, -58, 56, 88] },
    { say: "The eye tends to land near the middle of a picture first. Here the lighthouse is already there, so the look ends where it began.", at: "r", room: RIGHT, set: { wx: 6, wy: -1, mid: 1 }, frame: [-14, -19, 50.5, 38], tall: [-9, -25, 30, 47] },
    { say: "Now four threads stretch across the window, and cut it into thirds.", at: "r", room: RIGHT, set: { wx: 6, wy: -1, grid: 1 }, frame: [-3.3, -21.6, 38.4, 29], tall: [-2.6, -23.6, 21, 34] },
    { say: "Slide the card until the tower stands on a thread. The room on its left is now twice as wide as the room on its right.", at: "r", room: RIGHT, set: { grid: 1, mea: 1 }, frame: [-28.4, -23.4, 65.4, 49.6], tall: [-28, -58, 56, 88] },
    { say: "Try the same with the horizon. Through the middle, it cuts the picture in half. Sea and sky are equal, and neither one leads.", at: "l", room: LEFT, set: { wx: -16, wy: 4, grid: 1 }, frame: [-46, -19, 68, 46], tall: [-44.4, -58, 56, 88] },
    { say: "Set it on the lower thread and the sky gets two thirds. The picture is about the evening light.", at: "l", room: LEFT, set: { wx: -16, grid: 1 }, frame: [-46, -19.5, 51, 38], tall: [-33, -26, 32.5, 50] },
    { say: "There is no magic in a third. A little more or less works too.", size: "l", at: "l", room: LEFT, set: { wx: 2.4, wy: 1.6, u: 0.4, grid: 1 }, frame: [-46, -21, 76, 47], tall: [-25.6, -58, 56, 88] },
    { say: "The eye still lands near the middle, but the tower stands off to one side. To reach it, the eye has to cross part of the picture. On the way it may find the walker and the jetty.", at: "r", room: RIGHT, set: { path: 1 }, frame: [-20, -16, 57, 34], tall: [-13.4, -23, 26, 42] },
  ],
  play: { say: "A thread glows when the tower or the horizon rests on it. Slide the card and make two glow at once. There are four places to find.", at: "r", set: { wx: -7, wy: -4, grid: 1, u: THIRD, path: 0 }, frame: [-49, -31, 87, 62], tall: [-45.4, -65, 80, 95] },
  handles: [{ keys: ["wx", "wy"], ranges: [[-23, 12], [-11, 9.5]], label: ["Card, left and right", "Card, up and down"], from: 9, value: where, at: (s) => [s.wx + 22, s.wy + 18.5], drag: (p) => ({ wx: settle(p[0] - 22, SPOTS[0]), wy: settle(p[1] - 18.5, SPOTS[1]) }) }],
  thumb: 0, strip: [2, 4, 6, 8],
  draw(g, s, { look, tall }) {
    const S = shot(look), PIC = picture(tall), [px0, py0, pw, ph] = PIC;
    g.with({ rot: (s.rot * Math.PI) / 180 }, () => {
      g.with({ at: [px0 + pw / 2, py0 + ph / 2] }, () => print(g, look, { w: pw, h: ph, border: 2.6, lift: 0.8, draw: (q, b) => photo(q, look, S, b, { crop: PIC }) }));
      if (s.mid > 0.002) target(g, look, [6, -1], s.mid);
      if (s.path > 0.002) travel(g, look, S, s.path);
      viewer(g, look, s);
    });
  },
  notes: {
    answer: "The eye tends to land near the middle of a picture first. If the subject is there too, the look can end where it began. Set it about a third of the way in, and the eye has to cross part of the picture to reach it. It can take in the rest on the way. This is the rule of thirds.",
    meet: [
      ["Your phone", "The camera settings hide a switch called Grid. It draws these same four lines over the picture before you take it."],
      ["A book from 1797", "The engraver John Thomas Smith is the first person known to have written the rule down. He liked a sky that fills about one third or two thirds of a picture better than one that fills half."],
      ["Interviews on television", "The speaker sits on one third and looks across the other two, toward the person asking the questions."],
      ["Cropping", "A picture taken with the subject in the middle can still be moved onto a third afterward, by trimming one side."],
    ],
    number: ["2 : 1", "How the picture is divided when the subject stands on a third. One side is twice the other."],
    wrong: ["Every good picture follows the rule of thirds.", "Researchers who [measured large sets](https://doi.org/10.1163/22134913-00002024) of admired photographs and paintings found it plays a small part, if any. It is a quick way to leave the middle, and a centered picture can be the right one."],
    about: { name: "Rule of thirds", wiki: "https://en.wikipedia.org/wiki/Rule_of_thirds" }, see: ["design/visual-weight", "design/grid", "perception/figure-and-ground"],
  },
};

const PIN = 3.4; // how far outside the window the pins stand
const round = ([x, y, w, h], r) => [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]].flatMap(([a, b, t]) => range(7, (i) => polar(r, ((t + i * 15) * Math.PI) / 180, [a, b])));
const box = ([x, y, w, h]) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** The card: a window cut on a slant so its pale core shows, millimeters printed along two sides, and four threads pinned across it. */
function viewer(g, look, s) {
  const { wx, wy, grid, u } = s, C = card(wx, wy), out = round(C, 1.6), hole = [wx - W / 2, wy - H / 2, W, H], bev = 0.62, cut = [hole[0] - bev, hole[1] - bev, W + 2 * bev, H + 2 * bev], red = look.leather, core = mix(look.paper, look.silver, 0.25), [x0, y0] = hole, x1 = x0 + W, y1 = y0 + H;
  // its shadow on the print, softer the further out
  for (const [k, a] of range(11, (i) => [0.3 + i * 0.19, 0.115 - i * 0.0075])) { const m = (q) => q.map(([x, y]) => [x + k * 0.75, y + k]); g.poly([m(out), m(box(hole))], { fill: look.shadow, alpha: a, rule: "evenodd" }); }
  g.poly([out, box(cut)], { fill: g.linear([C[0], C[1]], [C[0] + C[2], C[1] + C[3]], [[0, shade(red, 0.16)], [0.5, red], [1, shade(red, -0.2)]]), stroke: look.edge, width: 1.3, rule: "evenodd" });
  for (let i = 0; i < 260; i++) { const p = [C[0] + 0.5 + hash(i, 1) * (C[2] - 1), C[1] + 0.5 + hash(i, 2) * (C[3] - 1)]; if (p[0] > cut[0] - 0.3 && p[0] < x1 + 0.9 && p[1] > cut[1] - 0.3 && p[1] < y1 + 0.9) continue; const a = hash(i, 3) * 3; g.line([p, [p[0] + 0.09 * Math.cos(a), p[1] + 0.09 * Math.sin(a)]], { stroke: shade(red, i % 2 ? 0.22 : -0.28), thick: 0.07, alpha: 0.4 }); }
  g.line([[C[0] + 0.25, C[1] + C[3] - 1.7], [C[0] + 0.25, C[1] + 1.6], ...range(6, (i) => polar(1.35, Math.PI + (i * Math.PI) / 10, [C[0] + 1.6, C[1] + 1.6])), [C[0] + C[2] - 1.7, C[1] + 0.25]], { stroke: shade(red, 0.45), thick: 0.13, alpha: 0.7 });
  // the slanted cut: light comes from the upper left, so the far sides catch it
  const o = box(cut), n = box(hole); [-0.42, 0.06, 0.12, -0.3].forEach((k, i) => g.poly([o[i], o[(i + 1) % 4], n[(i + 1) % 4], n[i]], { fill: shade(core, k) })); g.poly(n, { stroke: look.edge, width: 0.8, alpha: 0.7 }).poly(o, { stroke: look.edge, width: 0.8, alpha: 0.6 });
  // millimeters
  const ink = { stroke: look.paper, thick: 0.11, alpha: 0.85, cap: "butt" }, tall = (i) => (i % 10 === 0 ? 2.1 : i % 5 === 0 ? 1.5 : 0.95);
  g.line(range(W + 1, (i) => [[x0 + i, cut[1] - 0.35], [x0 + i, cut[1] - 0.35 - tall(i)]]), ink).line(range(H + 1, (i) => [[cut[0] - 0.35, y0 + i], [cut[0] - 0.35 - tall(i), y0 + i]]), ink);
  const num = { font: "Libre Franklin, Arial, sans-serif", weight: 500, fill: look.paper, anchor: "middle", alpha: 0.9 };
  for (const i of [10, 20, 30]) g.type(String(i), [x0 + i, cut[1] - 4.3], 1.75, num); for (const i of [10, 20]) g.type(String(i), [cut[0] - 4.4, y0 + i], 1.75, { ...num, rot: -Math.PI / 2 });
  g.type("PRIMITIVES", [x0, y1 + 9.1], 1.7, { ...num, anchor: "start", track: 0.35 }).type("24 × 36", [x1, y1 + 9.1], 1.7, { ...num, anchor: "end", track: 0.2 });
  // the holes the pins go into at a third: empty when the threads stand somewhere else
  for (const f of [THIRD, 1 - THIRD]) for (const p of [[x0 + W * f, y0 - PIN], [x0 + W * f, y1 + PIN], [x0 - PIN, y0 + H * f], [x1 + PIN, y0 + H * f]]) g.circle([p[0] + 0.05, p[1] + 0.07], 0.3, { fill: shade(red, 0.4), alpha: 0.7 }).circle(p, 0.27, { fill: shade(red, -0.75) });
  // the hole it hangs from, with a brass eyelet
  const E = [C[0] + C[2] - 3.4, C[1] + 3.4]; g.circle([E[0] + 0.12, E[1] + 0.16], 1.5, { fill: look.shadow, alpha: 0.4 }).circle(E, 1.45, { fill: g.linear([E[0] - 1, E[1] - 1], [E[0] + 1, E[1] + 1], [[0, shade(look.brass, 0.4)], [0.5, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 0.9 }).circle(E, 0.8, { fill: mix(look.edge, look.dusk, 0.25), stroke: look.edge, width: 0.8 });
  threads(g, look, s, hole);
  if (s.mea > 0.002) { const X = wx + W * (0.5 - u), y = y1 + 6, m = { stroke: look.paper, thick: 0.22, cap: "butt" }; for (const [a, b, t, k] of [[X, x0, "2", phase(s.mea, 0.1, 0.8)], [X, x1, "1", phase(s.mea, 0.45, 1)]]) { if (k < 0.01) continue; const e = lerp(a, b, k), c = (a + e) / 2, d = b > a ? 1 : -1; const open = 1.5 * phase(k, 0.3, 0.6); g.line([[[a + d * 0.35, y], [c - d * open, y]], [[c + d * open, y], [e, y]], [[a + d * 0.35, y - 0.9], [a + d * 0.35, y + 0.9]], [[e, y - 0.9], [e, y + 0.9]]], m); if (k > 0.45) g.type(t, [c, y + 0.05], 2.9 * phase(k, 0.45, 0.9), { ...num, weight: 600 }); } }
}

/** Four cotton threads. Each is drawn from its pin through a notch to the pin on the other side, one after another, over one and under the next. */
function threads(g, look, { grid, u, wx, wy }, [x, y, w, h]) {
  if (grid < 0.002) return; const r = PIN, tx = [x + w * u, x + w * (1 - u)], ty = [y + h * u, y + h * (1 - u)], tower = lookAt(shot(look), PLACE.base)[0], on = (d) => clamp(1.25 - Math.abs(d) / 0.42) * phase(grid, 0.9, 1);
  const all = [[[tx[0], y - r], [tx[0], y + h + r], on(tx[0] - tower)], [[tx[1], y - r], [tx[1], y + h + r], on(tx[1] - tower)], [[x - r, ty[0]], [x + w + r, ty[0]], on(ty[0] - HORIZON)], [[x - r, ty[1]], [x + w + r, ty[1]], on(ty[1] - HORIZON)]];
  const go = (i) => phase(grid, i * 0.17, i * 0.17 + 0.46), end = (i) => { const [a, b] = all[i]; return [lerp(a[0], b[0], go(i)), lerp(a[1], b[1], go(i))]; };
  const inside = (i, k, d) => { const [a] = all[i], e = end(i), up = i < 2, lo = up ? y : x, hi = up ? y + h : x + w, A = Math.max(lo, up ? a[1] : a[0]), B = Math.min(hi, up ? e[1] : e[0]); if (B > A) g.line(up ? [[a[0] + d, A + k], [a[0] + d, B]] : [[A + d, a[1] + k], [B, a[1] + k]], { stroke: look.shadow, thick: 0.26, alpha: 0.34, cap: "butt" }); };
  for (let i = 0; i < 4; i++) if (go(i) > 0.003) inside(i, 0.85, 0.62);
  const cotton = (a, b, hot) => { if (hot > 0.01) for (const [t, q] of [[1.1, 0.12], [0.6, 0.24]]) g.line([a, b], { stroke: look.light, thick: t, alpha: q * hot, blend: "screen" }); g.line([a, b], { stroke: look.edge, thick: 0.27, alpha: 0.75 }).line([a, b], { stroke: mix(look.paper, look.light, hot * 0.7), thick: 0.19 }); };
  for (let i = 0; i < 4; i++) if (go(i) > 0.003) cotton(all[i][0], end(i), all[i][2]);
  for (const i of [0, 1]) { const Y = ty[i]; if (go(i) > 0.99 && go(2 + i) > 0.6 + 0.35 * i) cotton([tx[i], Y - 0.55], [tx[i], Y + 0.55], all[i][2]); }
  // the pins, there as soon as the first thread is
  all.forEach(([a, b], i) => [a, b].forEach((p, j) => { const k = phase(grid, 0.02 * i, 0.05 + 0.02 * i); if (k < 0.01) return; g.circle([p[0] + 0.16, p[1] + 0.22], 0.52 * k, { fill: look.shadow, alpha: 0.45 }).circle(p, 0.5 * k, { fill: g.radial([p[0] - 0.15, p[1] - 0.18], 0.7, [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 0.8 }); }));
}

/** Where the eye lands: a ring drawn in white pencil. */
function target(g, look, c, k) { pencil(g, look, range(10, (i) => polar(3.1 + 0.12 * Math.sin(i * 2.1), -2 + (i / 9) * 6.75, c)), { thick: 0.42, color: look.paper, upto: phase(k, 0.35, 1) }); }

/** Where the eye goes. Eyes don't slide, they jump and rest: a ring at each rest, bigger where there is more to see, and a straight hop between. The places come from the photograph itself. */
function travel(g, look, S, k) {
  const at = (z, y = PLACE.deck) => lookAt(S, [PLACE.jetty(z), y, z]), lamp = lookAt(S, PLACE.light), stops = [[[0, 0], 1.05], [at(PLACE.person, 2.3), 2.4], [at(36), 1.15], [lookAt(S, PLACE.base), 1.35], [lamp, 1.6]];
  const draw = (pts, u) => { if (u > 0.004) { pencil(g, look, pts.map(([x, y]) => [x + 0.07, y + 0.12]), { thick: 0.36, color: look.edge, upto: u, alpha: 0.4 }); pencil(g, look, pts, { thick: 0.27, color: look.paper, upto: u }); } };
  const n = stops.length, step = 0.88 / (2 * n - 1);
  stops.forEach(([c, r], i) => {
    const t = 0.1 + 2 * i * step; draw(range(9, (j) => polar(r + 0.05 * Math.sin(j * 2.1), -2.2 + (j / 8) * 6.7, c)), phase(k, t, t + step * 1.5));
    if (i === n - 1) return; const [d, q] = stops[i + 1], a = Math.atan2(d[1] - c[1], d[0] - c[0]), p = polar(r + 0.3, a, c), e = polar(q + 0.45, a + Math.PI, d), w = Math.min(0.75, 0.4 * Math.hypot(e[0] - p[0], e[1] - p[1]));
    draw([p, [lerp(p[0], e[0], 0.5) - 0.06 * Math.sin(a), lerp(p[1], e[1], 0.5) + 0.06 * Math.cos(a)], e], phase(k, t + step, t + step * 2));
    draw([polar(w, a + Math.PI - 0.55, e), e, polar(w, a + Math.PI + 0.55, e)], phase(k, t + step * 1.8, t + step * 2.3));
  });
}
