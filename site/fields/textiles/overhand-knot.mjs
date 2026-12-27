import { clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { NEEDLE, R, bend, cut, dusk, yarn } from "./parts.mjs";
import { along, long, ropes } from "./_rope.mjs";
import { FRAMES, SLACK } from "./_overhand-knot.mjs";

// The knot comes from a rope solver (see _overhand-knot.mjs), so where it squeezes is where the rope really touches itself.
// The plain loop is the exact shape a springy cord takes when its ends are pulled: it leans out of the page and runs out straight.
const F = FRAMES.map((f) => range(f.length / 3, (i) => [f[i * 3] / 10, f[i * 3 + 1] / 10, f[i * 3 + 2] / 10])), LAST = F.length - 1, AXIS = -8, FAR = [1100, 800, 560, 380, 250, 160, 100, 58, 30, 12];
const memo = (f, m = new Map()) => (...a) => { const k = a.join(); if (!m.has(k)) { if (m.size > 160) m.clear(); m.set(k, f(...a)); } return m.get(k); }, step = (v, n) => Math.round(v * n) / n;
/** Halfway between two shapes the rope can overlap itself a little. This pushes it back out. */
const apart = (P) => { for (let n = 0; n < 4; n++) for (let i = 0; i < P.length; i++) for (let j = i + 5; j < P.length; j++) { const a = P[i], b = P[j], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], d = Math.hypot(x, y, z), m = (0.4 * (2 * R - d)) / d; if (m <= 0) { if (d > 40) j += Math.floor((d - 24) / 8.5); continue; } a[0] -= x * m; a[1] -= y * m; a[2] -= z * m; b[0] += x * m; b[1] += y * m; b[2] += z * m; } return P; };
/** On a phone the rope hangs down the page, so everything is turned by a quarter. */
const lay = (tall) => (p) => (tall ? [-p[1], p[0], ...p.slice(2)] : p);
/** u: 0 loose, 1 tight. As it closes, the knot rolls a little, so its inside can be seen. */
const knot = memo((u, tall) => {
  const ex = lerp(SLACK[0], SLACK[LAST], 1 - (1 - u) ** 1.7); let i = 0; while (i < LAST - 1 && SLACK[i + 1] > ex) i++;
  const t = clamp((SLACK[i] - ex) / (SLACK[i] - SLACK[i + 1])), A = F[i], B = F[i + 1], roll = 1.2 * smooth(phase(ex, 260, 60)), c = Math.cos(roll), s = Math.sin(roll), dx = -100 * u;
  const P = apart(A.map((a, k) => [0, 1, 2].map((d) => lerp(a[d], B[k][d], t)))), a = P[0], b = P.at(-1), all = [...FAR.map((d) => [a[0] - d, a[1] * (1 - d / FAR[0]), 0]), ...P, ...[...FAR].reverse().map((d) => [b[0] + d, b[1] * (1 - d / FAR[0]), 0])];
  const pts = bend(all.map(([x, y, z]) => { const e = (y - AXIS) * phase(ex, 300, 60) + y * (1 - phase(ex, 300, 60)), o = AXIS * phase(ex, 300, 60); return [x + dx, o + e * c - z * s, e * s + z * c]; }), 6).map(lay(tall)), n = 6, len = (m) => long(pts.slice(0, m * n + 1));
  const at0 = len(10), touch = [[37, 45], [49, 54]].map((r) => r.map((m) => len(10 + m))); return { pts, list: [{ pts }], at0, from: len(17), to: len(10 + P.length - 4), long: long(pts), touch, squeeze: phase(ex, 110, 31), x: P[45][0] + dx, x0: P[0][0] + dx };
});
const loop = memo((p, tall) => {
  const mu = 0.965 * (1 - p) ** 0.9, lam = 62 * (1 - p) ** 0.45 + 9, T = Math.sqrt((1 - mu) / Math.max(mu, 1e-9)), pts = range(401, (i) => { const s = (i - 200) * 6, r = (2 * mu * lam) / Math.cosh(s / lam), a = (T * s) / lam; return [s - 2 * mu * lam * Math.tanh(s / lam), -r * Math.cos(a), -r * Math.sin(a)]; }).map(lay(tall));
  const tip = range(9, (k) => { const i = 196 + k, a = pts[i - 1], b = pts[i + 1]; return { p: pts[i], flat: Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) }; });
  return { tip, list: [{ pts, start: -long(pts) / 2 }] };
});
const straight = memo((tall) => { const pts = range(41, (i) => [i * 60 - 1200, 0, 0]).map(lay(tall)); return { pts, list: [{ pts }] }; });
/** Cloth cut across, with its threads pushed aside where the sewing thread comes through (as in _cutcloth.mjs, smooth enough to be seen close up). */
function cloth(g, look, r = 5, gap = 18.3) {
  const xs = range(36, (i) => { const x = (i - 17.5) * gap; return x + 9 * Math.sign(x) * Math.exp(-((x / 11) ** 2)); }), v = g.env.view, wave = (f) => bend([[-18 * gap, 0], ...xs.map((x, i) => [x, ((i + f) % 2 ? 1 : -1) * r * 1.95]), [18 * gap, 0]], 14), weft = dusk(look, look.linen, 0.1), fine = { r: r * 0.82, fuzz: 0 };
  yarn(g, look, wave(1), { ...fine, color: dusk(look, weft, 0.28) }); for (const x of xs) if (Math.abs(x) < 2 * Math.max(v[2] - v[0], v[3] - v[1]) + 200) cut(g, look, [x, 0], r, look.wool); yarn(g, look, wave(0), { ...fine, color: weft });
}
/** The eye end of a sewing needle, thick enough for the thread: the field's needle, drawn smoothly because it is so near. */
function needle(g, look, eye, rot, k, up) {
  const w = (x) => (x < 4 ? 5.6 * Math.sqrt(1 - (1 - clamp((x + 14) / 13)) ** 2) : x < 26 ? lerp(5.6, 3.5, smooth((x - 4) / 22)) : 3.5 * Math.sqrt(clamp((NEEDLE - 14 - x) / 62))), xs = [...range(14, (i) => -14 + 9 * (i / 13) ** 2), ...range(60, (i) => lerp(-4, NEEDLE - 14, i / 59))], side = (m) => xs.map((x) => [x, m * w(x)]), band = (a, b) => [...side(a), ...side(b).reverse()], slot = [...range(17, (i) => [6 + 2.9 * Math.sin((i / 16) * Math.PI), -2.9 * Math.cos((i / 16) * Math.PI)]), ...range(17, (i) => [-7 - 2.9 * Math.sin((i / 16) * Math.PI), 2.9 * Math.cos((i / 16) * Math.PI)])], A = look.steel, all = band(1, -1);
  g.with({ at: [eye[0] + 4, eye[1] + 6], rot, scale: k }, () => g.poly(all, { fill: look.shadow, alpha: 0.2 }));
  g.with({ at: eye, rot, scale: k }, () => { g.poly([all, slot], { fill: A, rule: "evenodd" }); for (const [a, b, c] of [[up, up * 0.57, 0.45], [up * 0.88, up * 0.7, 0.9], [-up, -up * 0.57, -0.24], [-up, -up * 0.78, -0.44]]) g.poly(band(a, b), { fill: shade(A, c) }); g.poly([all, slot], { stroke: look.edge, width: 1.6 }).line([[16, 0], [30, 0]], { stroke: shade(A, -0.55), thick: 1.1, alpha: 0.7 }); });
}
/** How far the end has come: -1 to 0 it slides in from the side, 0 to 1 it goes around and through, 1 to 2 it is pulled. */
const pose = (s, tall) => { const K = knot(step(clamp(s.end - 1), 300), tall), end = lerp(K.from, K.to, clamp(s.end)); return { K, end, to: lerp(end, K.touch[1][1] + 44 + 98 * s.red * s.sew, clamp(s.sew * 2.4)) }; };

export default {
  thumb: 0, strip: [1, 3, 5, 6],
  ask: "Why does pulling on this knot only make it tighter?",
  opening: { pull: 0, end: -1, red: 0, sew: 0 },
  frame: [-190, -170, 380, 230], tall: [-90, -190, 230, 400],
  title: { set: { end: 1.5 }, frame: [-142, -92, 208, 112], tall: [-40, -140, 116, 178], room: [0, 0.08, 1, 0.74] },
  beats: [
    { say: "Lay a loop in a rope. The rope crosses itself once.", at: "bl", room: [0, 0, 1, 1], frame: [-200, -172, 400, 250], tall: [-46, -150, 200, 300] },
    { say: "Pull both ends and the loop is gone. Nothing was holding it.", at: "bl", room: [0, 0, 1, 1], set: { pull: 1 }, frame: [-70, -47, 140, 87.5], tall: [-34, -60, 68, 120] },
    { say: "Make the loop again. This time, bring the end around behind the rope and out through the loop.", at: "bl", room: [0, 0, 1, 1], set: { pull: 1, end: 1 }, frame: [-190, -154, 400, 258], tall: [-60, -170, 200, 370] },
    { say: "Now pull. The loop can't run out, because there is rope inside it. It closes on that rope instead.", at: "bl", room: [0, 0, 1, 1], set: { pull: 1, end: 1.62 }, frame: [-170, -92, 240, 146], tall: [-52, -135, 120, 180] },
    { say: "Red is where the rope presses on itself. Pull harder and it presses harder, so it grips harder.", at: "br", room: [0, 0, 1, 1], set: { pull: 1, end: 2, red: 1 }, frame: [-184, -46, 124, 78], tall: [-28, -146, 72, 104] },
    { say: "Tie one in a sewing thread and it makes a lump too big to follow the thread through the cloth. Every tug pulls it tighter.", at: "r", set: { pull: 1, end: 2, sew: 1 }, frame: [-316, -140, 285, 280], room: [0, 0, 0.61, 1], tall: [-65, -290, 130, 250] },
    { say: "The pull that should open the knot is what holds it shut.", size: "l", at: "br", room: [0, 0, 1, 1], set: { pull: 1, end: 2, sew: 1, red: 1 }, frame: [-172, -58, 164, 102.5], tall: [-33, -172, 66, 120] },
  ],
  play: { say: "Tie the knot with the end of the rope. Then try to pull it open.", at: "bl", room: [0, 0, 1, 1], set: { pull: 1, end: 1, red: 1, sew: 0 }, frame: [-215, -160, 520, 300], tall: [-74, -170, 230, 470] },
  handles: [{ key: "end", min: 0, max: 2, label: "The end of the rope", from: 8, value: (s) => (s.end < 0.3 ? "The rope lies straight" : s.end < 0.92 ? "The end is on its way around. There is no knot yet" : s.end < 1.25 ? "The end is through the loop. The knot is loose" : s.end < 1.8 ? "The loop is closing on the rope inside it" : "The knot is tight. It presses on itself and holds"), at: (s, env) => { const { K, to } = pose({ ...s, sew: 0 }, env?.tall); return along(K.pts, to).p; } }],
  draw(g, s, env) { // as the knot on the first screen opens, its loop drops: lifted a little, it clears the title
    const t = 1.5 - s.end, up = env.tall || s.pull > 0 ? 0 : 38 * phase(t, 0, 0.4) * (1 - phase(t, 0.7, 1.5)), was = g.env; if (!up) return this.scene(g, s, env);
    g.env = { ...env, view: env.view.map((v, i) => v + (i % 2) * up) }; g.with({ at: [0, -up] }, () => this.scene(g, s, g.env)); g.env = was;
  },
  scene(g, s, env) {
    const { look, tall } = env, color = look.yarn; let list, C;
    if (s.end <= -0.5 && s.sew === 0) { // the loop runs out straight before the end of the rope comes in, and the other way round
      C = loop(step(1 - (1 - s.pull) * (1 - phase(s.end, -1, -0.5)), 300), tall); C.list[0].color = color; const rim = clamp((R / g.px) * 0.16, 1.1, 2.8) * g.px;
      ropes(g, look, C.list, { shadow: 7, between: C.tip.filter((e) => e.flat < 0.56).map((e) => ({ z: e.p[2] - 0.6, draw: () => g.circle(e.p, R * 0.93 + (R * 0.05 + rim) * (1 - phase(e.flat, 0.2, 0.55)), { fill: look.edge }) })) }); return; // where the rope points straight at the reader, its outline is round
    }
    const { K, to, end } = pose(s, tall);
    if (s.end < 0) { C = straight(tall); const x = K.from - K.at0 - 230, e = lerp(x, 900, -2 * s.end) + 1200; Object.assign(C.list[0], { color, to: e, start: -e, whip: look.wool }); ropes(g, look, C.list, { shadow: 7 }); return; }
    const red = s.red * K.squeeze, a = K.x - 17 - 900 * (1 - s.sew), eye = Math.max(0, K.at0 + a - 78 - K.x0), spot = along(K.pts, eye).p, hole = along(K.pts, Math.max(0, K.at0 + a - K.x0)).p;
    Object.assign(K.list[0], { color, to, start: -end, from: s.sew > 0 ? Math.max(0, eye - 25) : 0, whip: mix(look.wool, color, phase(s.sew, 0, 0.4)), press: red > 0.01 ? (d) => red * Math.max(...K.touch.map(([m, n]) => smooth(clamp((Math.min(d - m, n - d) + 11) / 16)))) : null });
    if (s.sew > 0) g.with({ at: hole, rot: tall ? 0 : Math.PI / 2 }, () => cloth(g, look));
    ropes(g, look, K.list, { shadow: 7 });
    if (s.sew > 0) needle(g, look, spot, tall ? -Math.PI / 2 : Math.PI, 2.3, tall ? -1 : 1);
  },
  notes: {
    answer: "In an overhand knot the end of the rope runs through its own loop. Pull, and the loop closes on the rope inside it. The harder you pull, the harder the rope presses on itself, and the more friction there is to stop it sliding. So the pull that ought to open the knot is what holds it shut.",
    meet: [["A sewing thread", "Sewers tie one in the end of the thread before the first stitch. Without it, the first tug would pull the whole thread out of the cloth."], ["Shoelaces", "Before you make the bow, you cross the laces, tuck one under and pull. That is an overhand knot tied with two ends."], ["A strip of paper", "Tie one in a long strip of paper, pull it snug and press it flat. You get a neat pentagon."], ["Hagfish", "This eel-shaped fish ties its own body in an overhand knot, then slides the knot along itself to scrape off slime or to get free."]],
    number: ["3", "The number of places where the rope crosses itself in the loose knot. No knot can be drawn with fewer. With one or two crossings, a rope always pulls out straight."],
    wrong: ["A knot holds because it is tangled.", "It holds because of friction. Tie the same knot in something very slippery, such as fishing line, and it can slide out."],
    about: { name: "Overhand knot", wiki: "https://en.wikipedia.org/wiki/Overhand_knot" }, see: ["textiles/reef-knot", "mechanics/static-friction", "mechanics/capstan"],
  },
};
