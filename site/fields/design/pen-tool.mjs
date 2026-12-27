import { P, add, clamp, lerp, part, polar, rad, range, smooth, solve, unit } from "../../engine/math.mjs";
import { BIRD, curve, dot, placed } from "./parts.mjs";
import { BREAST, BROW, CORNERS, CROWN, NAPE, POINTS, STEPS, THROAT, TIP, heading, index, lever, outline, pen, place, rod, share, slipAt, stud } from "./_pen-tool.mjs";

const N = POINTS.length, HEAD = 30, ALL = [0, 0, 1, 1], len = (v) => Math.hypot(v[0], v[1]), by = (v, k) => [v[0] * k, v[1] * k];
const FACE = 526; // the line between the two birds
/** The eleven points as they are now. bend: how far every handle is out, fold: the beak's two handles, slip: how much of the hand's shake is in them. */
function points(s) {
  return POINTS.map((n, i) => {
    let { p, out, in: back } = n;
    if (i === CROWN) { out = [s.cx, s.cy]; back = by(out, -1); } else { out = by(out, s.bend); back = by(back, s.bend); }
    if (i === TIP) { p = add(p, [s.bx, s.by]); const swing = (v, from, to) => polar(lerp(14, len(v), s.fold) * s.bend, lerp(from, to, s.fold)); out = swing(n.out, Math.PI / 2, Math.atan2(n.out[1], n.out[0])); back = swing(n.in, -Math.PI / 2, Math.atan2(n.in[1], n.in[0])); }
    if (i === BREAST) p = add(p, [s.tx, s.ty]);
    if (s.slip > 0) { // the hand is off when it presses, and off again when it pulls
      const u = share(i), o = add(out, slipAt((u + 0.31) % 1), s.slip * 0.8); p = add(p, slipAt(u), s.slip);
      back = CORNERS.includes(i) ? add(back, slipAt((u + 0.62) % 1), s.slip * 0.8) : by(unit(o), -len(back)); out = o;
    }
    return { p, out, in: back };
  });
}
const SIZE = (px) => 26 * px * (0.5 / px) ** 0.25; // studs and knobs stay easy to see, near or far

export default {
  ask: "How can a shaky hand draw a smooth curve?",
  opening: { shake: 0, run: 0, bend: 0, cx: 0, cy: 0, studs: 1, own: 1, rods: 0, pen: 0, beak: 0, fold: 1, march: 0, slip: 0, pal: 0, fan: 0, bills: 0, bx: 0, by: 0, tx: 0, ty: 0 },
  frame: [-200, -58, 776, 485], tall: [170, -70, 350, 540],
  title: { at: "tl", set: { shake: 1, bend: 1, cx: HEAD, pen: 1 }, room: ALL, tallRoom: [0, 0.2, 1, 1], frame: [170, -77, 400, 250], tall: [300, -120, 240, 380] },
  thumb: 0, strip: [1, 3, 6, 8],
  beats: [
    { say: "Drag a mouse around a bird, and every shake of your hand stays in the line.", at: "tl", set: { shake: 1, run: 1, bend: 1, cx: HEAD, studs: 0, own: 0 }, room: ALL, tallRoom: [0, 0.2, 1, 1] },
    { say: "The pen tool keeps only the places where you press, and joins them with straight lines. Eleven presses go all the way around the bird.", at: "r", set: { run: 1, pen: 1 }, frame: [98, -96, 450, 430], tall: [170, -70, 350, 540] },
    { say: "Press and pull. Two straight lines bend into one round head.", size: "l", at: "tl", set: { pen: 1, cx: HEAD }, room: ALL, tallRoom: [0, 0.2, 1, 1], frame: [268, -26, 262, 164], tall: [294, -60, 230, 400] },
    { say: "The pull drew a brass handle out of the point. The line leaves the point the way the handle aims. Tilt it, and the head tilts too.", at: "r", set: { pen: 1, cx: 28, cy: -20, fan: 1 }, frame: [290, -50, 226, 206], tall: [312, -100, 200, 364] },
    { say: "The longer the handle, the longer the line keeps to its aim.", at: "tl", set: { pen: 1, cx: 92, fan: 1 }, room: ALL, tallRoom: [0, 0.2, 1, 1], frame: [262, -52, 290, 181], tall: [286, -90, 266, 440] },
    { say: "While both handles lie in one straight line, the bend is smooth. Fold them back, and the line turns a sharp corner. A beak needs one.", at: "r", set: { bend: 1, cx: HEAD, rods: 1, pen: 1, beak: 1, bills: 1 }, room: ALL, frame: [411, 40, 176, 110], tall: [425, 37, 98, 152] },
    { say: "Between two points no hand draws anything. The computer swings the line round from one handle's aim to the next, a little at a time.", at: "tr", set: { bend: 1, cx: HEAD, rods: 1, march: 1 }, room: ALL, tallRoom: [0, 0.2, 1, 1], frame: [338, -10, 170, 106], tall: [372, 0, 90, 150] },
    { say: "The same hand made both birds. It drew the ragged one all the way around. The other took eleven presses, each a little off. In between no hand was there to shake it.", at: "tc", set: { bend: 1, cx: HEAD, own: 0, slip: 1, pal: 1 }, room: [0, 0.26, 1, 1], tallRoom: [0, 0.21, 1, 1], frame: [FACE - 220, -2, 440, 217], tall: [48, -24, 500, 866] },
  ],
  play: { say: "Pull the brass and make another bird. Give it a crest, a longer beak or a rounder breast. However your hand shakes, the line between the points stays smooth.", at: "tl", set: { slip: 0, pal: 0, own: 1, pen: 1, cx: 50, cy: -27, tx: 10, ty: 6 }, room: ALL, tallRoom: [0, 0.2, 1, 0.98], frame: [62, -140, 656, 410], tall: [272, -128, 282, 440] },
  handles: [
    { keys: ["cx", "cy"], ranges: [[8, 90], [-70, 36]], label: ["Handle on the head, sideways", "Handle on the head, up and down"], from: 9, value: (s) => { const up = Math.round((Math.atan2(-s.cy, s.cx) * 180) / Math.PI), k = len([s.cx, s.cy]) / HEAD; return `The handle aims ${up === 0 ? "level" : `${Math.abs(up)} degrees ${up > 0 ? "up" : "down"}`} and is ${k.toFixed(1)} times as long as at first`; }, at: (s) => add(points(s)[CROWN].p, [s.cx, s.cy]), drag: (p, s) => { const c = points(s)[CROWN].p; return { cx: p[0] - c[0], cy: p[1] - c[1] }; } },
    { keys: ["bx", "by"], ranges: [[-14, 26], [-26, 34]], label: ["Tip of the beak, sideways", "Tip of the beak, up and down"], from: 9, value: (s) => { const p = points(s), root = P(p[BROW].p, p[THROAT].p, 0.5), first = P(POINTS[BROW].p, POINTS[THROAT].p, 0.5), k = len(add(p[TIP].p, root, -1)) / len(add(POINTS[TIP].p, first, -1)); return `The beak is ${Math.round(k * 100)} percent of its first length and points ${s.by < -8 ? "up" : s.by > 14 ? "down" : "straight ahead"}`; }, at: (s) => points(s)[TIP].p, drag: (p) => ({ bx: p[0] - POINTS[TIP].p[0], by: p[1] - POINTS[TIP].p[1] }) },
    { keys: ["tx", "ty"], ranges: [[-26, 52], [-24, 34]], label: ["Breast, in and out", "Breast, up and down"], from: 9, value: (s) => `The breast is ${s.tx > 6 ? "round and pushed out" : s.tx < -6 ? "pulled in" : "about as it was"}${s.ty > 10 ? ", and low" : s.ty < -10 ? ", and high" : ""}`, at: (s) => points(s)[BREAST].p, drag: (p) => ({ tx: p[0] - POINTS[BREAST].p[0], ty: p[1] - POINTS[BREAST].p[1] }) },
  ],
  draw(g, s, env) {
    const { look, px, tall } = env, S = SIZE(px) * (tall ? 0.84 : 1), now = points(s), line = outline(now, s.shake, s.run), thick = Math.min(4, 13 * px), cut = look.paper;
    /** One whole bird: legs, body, wing, the line around it, eye. */
    const bird = (edge, bend) => {
      for (const dx of [6, -40]) g.line([curve(placed(BIRD.legs, [dx, 0]), { n: 10 }), ...BIRD.toes.map((t) => t.map(([x, y]) => [x + dx, y]))], { stroke: look.black, thick: 6.5 });
      g.poly(edge, { fill: look.black }).line(curve(BIRD.wing.map((n) => ({ p: n.p, out: by(n.out, bend), in: by(n.in, bend) })), { closed: true, n: 14 }).slice(4, 42), { stroke: cut, thick: 5 });
    };
    const rim = (edge) => g.line(edge, { stroke: look.red, thick, cap: "round" }).circle(BIRD.eye, 7.5, { fill: cut });
    // the same hand's freehand bird, facing the other way (below it on a phone)
    if (s.pal > 0.005) { const off = (1 - smooth(s.pal)) * 560, rough = outline(points({ ...s, slip: 0, cx: HEAD, cy: 0, bend: 1, fold: 1, bx: 0, by: 0, tx: 0, ty: 0 }), 1); g.with(tall ? { at: [off, 425] } : { at: [2 * FACE + off, 0], scale: [-1, 1] }, () => { bird(rough, 1); rim(rough); dot(g, look, rough.at(-1), 10); }); }
    // the turn from one handle to the next: the same rod, rolled over the head behind the line. Each step turns it by the same small angle
    if (s.march > 0.01) {
      const A = now[CROWN], B = now[BROW], way = (v) => Math.atan2(v[1], v[0]), a0 = way(A.out), a1 = way(B.out), n = 7;
      for (let i = n - 1; i >= 1; i--) { const u = i / n, goal = lerp(a0, a1, u * smooth(s.march)), at = solve((k) => way(heading(A, B, k)) - goal, 0, 1, 24), q = place(A, B, at), d = heading(A, B, at); rod(g, look, add(q, d, -lerp(len(A.in), len(B.in), u)), add(q, d, lerp(len(A.out), len(B.out), u)), S); }
    }
    bird(line, s.bend);
    // the lines the handle has left behind on its way here: red on the page, cream on the bird
    const thin = px > 0.45 ? 1.3 : 1.7, trail = (lines, a, b, o) => { const cutOut = lines.map((l) => l.slice(index(a), index(b) + 1)); g.line(cutOut, { stroke: look.red, width: thin, alpha: o }).with({ clip: line }, () => g.line(cutOut, { stroke: cut, width: thin, alpha: o })); };
    const c = now[CROWN], L = len([s.cx, s.cy]), a = Math.atan2(s.cy, s.cx), other = (i, n) => outline(now.map((q, j) => (j === i ? n : q)));
    const FAN = px > 0.45 ? 4 : 7; // small screens get fewer lines, so that the gaps stay open
    if (s.fan > 0.01) trail(range(FAN, (i) => { const v = polar(lerp(HEAD, L, i / FAN), (a * i) / FAN); return other(CROWN, { p: c.p, out: v, in: by(v, -1) }); }), NAPE, BROW, s.fan);
    if (s.bills > 0.01) trail(range(FAN - 2, (i) => other(TIP, points({ ...s, fold: i / (FAN - 2) })[TIP])), BROW, THROAT, s.bills);
    rim(line);
    const upto = (u) => { const at = POINTS.findIndex((_, i) => u <= share(i, 1) + 1e-9 && u >= share(i) - 1e-9), t = clamp((u - share(at)) / (share(at, 1) - share(at))); return line[Math.min(line.length - 1, index(at) + Math.round(t * STEPS))]; }; // the end of the line so far
    // the hand that drew it
    if (s.shake > 0.02 && s.run > 0.004) dot(g, look, upto(s.run), 11 * smooth(s.shake * 2) * clamp(s.run * 30));
    // studs and handles, set one after another from the crown
    const down = (i) => clamp(s.studs * (N + 3) - ((i - CROWN + N) % N)), out = (i) => (i === CROWN ? s.own : s.rods * (i === BROW ? 1 : 1 - s.march));
    now.forEach((n, i) => { for (const v of [n.in, n.out]) lever(g, look, n.p, by(v, out(i)), S); });
    now.forEach((n, i) => stud(g, look, n.p, S * 0.82, down(i)));
    if (s.pen > 0.005) { // it lifts off to cross from the head to the beak
      const lean = rad(tall ? -50 : -46), size = clamp(1.65 * px ** 0.62, 0.3, 2), off = Math.max(1 - smooth(s.pen), 0.34 * Math.sin(Math.PI * smooth(s.beak)));
      pen(g, look, add(P(add(c.p, c.out), add(now[TIP].p, now[TIP].in), smooth(part(s.beak, 0.2, 0.8))), polar(off * 620 * size, lean)), lean, size, clamp(off * 3));
    }
  },
  notes: {
    answer: "The hand never draws the curve. It presses to set points and pulls a handle out of each one. The computer then works out the line between every two points, leaving along one handle and arriving along the next. A shaky hand can put a point slightly off, and the line between still comes out smooth.",
    meet: [
      ["Cut-out photos", "A shoe with nothing behind it has often been cut out by hand. Someone set points all the way around it, and the finished path hid whatever lay outside."],
      ["Letters on vans", "A vinyl cutter steers a small blade along the same kind of path. Every curve on the van door began as points and handles."],
      ["Ship plans", "Before computers, shipbuilders bent a thin strip of wood around lead weights called ducks and drew along it. The weights held the points, and the wood found the curve between them."],
      ["Adobe Illustrator", "John Warnock of Adobe wanted a program to take over many of the tasks his wife Marva, a graphic designer, did by hand. It went on sale in 1987."],
    ],
    number: ["0.55", "Four points are enough for a circle. Pull each handle out to 0.55 of the radius, and the line stays within about one part in 800 of a true circle."],
    wrong: ["More points make a smoother curve.", "Each extra point is one more place where the hand can be a little off. When this page's shaky hand sets 11 points around the bird, the line switches from bending one way to bending the other a dozen times or more. With 44 points it switches more than 60 times."],
    about: { name: "Composite Bézier curve", wiki: "https://en.wikipedia.org/wiki/Composite_B%C3%A9zier_curve" }, see: ["mathematics/bezier-curve", "design/vector-and-pixel", "design/easing", "typography/serif"],
  },
};
