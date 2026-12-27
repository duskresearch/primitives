import { clamp, lerp, part, polar, range, smooth, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, dropColor, finger, pen, round, roundStops } from "./parts.mjs";

// The latch, worked out on the wall of its tube rolled out flat. u runs around the tube, z runs up it, and z = 0 is where the tips of its teeth are.
// Eight slanted teeth, each T wide and rising M per unit. Every second one ends in a slot. A spring pushes the fins up, the button's teeth push them down.
const R = 60, HALF = Math.PI * R, T = (2 * HALF) / 8, M = 0.5, RISE = M * T, FIN = 15, SLOT = 17.5, TOP = 150, ROOF = 119, REACH = 46;
const IN = RISE + REACH, REST = [IN - RISE / 2, RISE / 2], LOW = -RISE / 2 - 2.4, home = (k) => -HALF - 4 + T * (k + 1);
const LINE = -800; // where z = 0 sits inside the pen
const rest = (spot) => (Math.abs(Math.floor(spot + 1e-6) % 2) ? REST[1] : REST[0]);
/** Clicks, as a number that only grows, into where the blue piece is (spot, in teeth) and how low the button's teeth are (zb). */
function click(c) {
  const k = Math.floor(c + 1e-9), t = c - k, s = (a, b) => smooth(part(t, a, b));
  const zb = t < 0.5 ? lerp(lerp(rest(k), -RISE / 2, s(0, 0.38)), LOW, s(0.38, 0.5)) : lerp(lerp(LOW, REST[1], s(0.58, 0.82)), rest(k + 1), s(0.88, 1));
  return { spot: k + 0.5 * s(0.4, 0.5) + 0.5 * s(0.8, 0.89), zb };
}
/** The same two, when a hand moves the button: the blue piece slips on whenever nothing blocks it, and never slips back. */
function settle(spot, zb) {
  const k = Math.floor(spot + 1e-6); let f = spot - k;
  if (f < 0.5) f = Math.max(f, 0.5 * part(-zb, RISE / 2, -LOW)); if (f >= 0.5 - 1e-6) f = Math.max(f, 0.5 + 0.5 * part(zb, 5, REST[1]));
  return k + f;
}
/** How high the tops of the fins stand: under the button's teeth, under the teeth of the tube, whichever is lower. */
function height(spot, zb) { const f = spot - Math.floor(spot + 1e-6); return f < 1e-4 ? zb + RISE / 2 : f <= 0.5 ? Math.min(zb + RISE / 2 + RISE * f, RISE * f) : RISE * f; }
function now(s, env) {
  let spot, zb; const run = env.since?.click ?? Infinity;
  if (!env.hands) ({ spot, zb } = click(s.c));
  else if (run < 60) ({ spot, zb } = click(Math.ceil(s.spot - 1e-6) + 8 * part(run, 0.1, 9.7)));
  else { zb = REST[0] - s.press; spot = settle(s.spot, zb); zb = Math.min(zb, rest(spot)); }
  const y = height(spot, zb); return { spot, zb, y, out: (IN - y) / REACH, button: (REST[0] - zb) / REACH };
}
/** Where the sleeve lies once it is rolled out: alone on the page, then (lay = 1) below the slanting pen. */
const big = (s, env) => { const [a, b] = env.tall ? [[470, -430, 1.62], [78, 334, 2.6]] : [[760, -440, 2.4], [462, -238, 1.36]], [x, y, k] = a.map((v, i) => lerp(v, b[i], s.lay)); return { x: x + beside(s, env), y, k }; };
/** On a very wide screen, such as a phone on its side, the drawing moves away from the words. */
const beside = (s, env) => { if (env.tall || !env.view) return 0; const [x0, y0, x1, y1] = env.view; return s.wide * Math.max(0, x1 - x0 - 1.62 * (y1 - y0)) / 2; };
// it takes up its slant while it is still off the page, then slides in along its own length
const early = (s) => smooth(part(s.lay, 0, 0.45)), lean = (s, env) => ((env.tall ? s.rot * 0.34 + early(s) * 50 : s.rot + early(s) * 66) * Math.PI) / 180, middle = (s, env) => [beside(s, env), -560];

export default {
  ask: "How can one button push the point out and also bring it back?",
  opening: { rot: 0, lay: 0, wide: 0, c: 0, thumb: 0, free: 0, roll: 1, aside: 0, marks: 0, press: 0, spot: 4 },
  frame: [-560, -960, 1120, 800], tall: [-300, -1240, 640, 1330],
  title: { set: { rot: 58, thumb: 1, wide: -0.8 }, frame: [-560, -965, 1120, 810], tall: [-330, -1190, 640, 1230], at: "br", room: [0, 0, 1, 1] },
  beats: [
    { say: "Press the button, and the point comes out. Press the same button again, and it goes back in.", at: "l", room: [0, 0, 1, 1], set: { rot: 58, thumb: 1, c: 1 }, frame: [-560, -970, 1060, 800], tall: [-330, -1150, 600, 1230] },
    { say: "A spring near the tip is always squeezed, so it always pushes the ink tube up. Something at the other end must hold the point out.", at: "r", set: { c: 1 }, frame: [-250, -370, 500, 440], tall: [-150, -380, 300, 450] },
    { say: "A small blue piece with four fins sits at the top end. The brass button pushes it down, and the spring pushes it up.", at: "l", set: { c: 2, marks: 1 }, frame: [-215, -1050, 420, 430], tall: [-205, -1075, 335, 440] },
    { say: "The blue piece sits inside a sleeve. Slit the sleeve down the back and roll it out flat.", at: "br", set: { c: 2, free: 1, roll: 0.42 }, frame: [-40, -1010, 1280, 830], tall: [40, -930, 700, 820] },
    { say: "Its edge is a row of slanted teeth, and every second tooth ends in a deep slot. While the blue fins sit in the slots, the point is in.", at: "bl", set: { c: 2, free: 1, roll: 0, aside: 1 }, frame: [290, -930, 940, 640], tall: [342, -890, 400, 650] },
    { say: "Press. The brass teeth push the fins down until they are clear of the tips.", at: "bl", set: { c: 2.39, free: 1, roll: 0, aside: 1, marks: 1 }, frame: [560, -640, 620, 440], tall: [350, -660, 270, 370] },
    { say: "Now no wall stops them moving sideways. The spring pushes them up against a slope, so they slide along it, and the blue piece turns.", at: "bl", set: { c: 2.55, free: 1, roll: 0, aside: 1, marks: 1 }, frame: [660, -540, 440, 330], tall: [370, -590, 230, 290] },
    { say: "Let go, and no slot is waiting, so the point stays out.", size: "l", at: "r", set: { c: 3, free: 1, roll: 0, aside: 1 }, frame: [605, -880, 640, 720], tall: [330, -700, 330, 440] },
    { say: "Press again, and the fins slide on into the next slots, so the point goes in. Every click is the same push and the same small turn. Every second one ends at a slot.", at: "tl", room: [0, 0, 1, 1], set: { c: 4, thumb: 1, free: 1, roll: 0, lay: 1, wide: 1 }, frame: [-630, -953, 1400, 875], tall: [-500, -1105, 1154, 2150] },
  ],
  play: { say: "Push the button down and let it up. Get the fin with the dot back to where it began, in eight clicks.", at: "tl", room: [0, 0, 1, 1], buttons: "left", low: { frame: [-630, -953, 2050, 875] }, set: { c: 4, spot: 4, press: 0, thumb: 1, free: 1, roll: 0, aside: 0, lay: 1, wide: 1 } },
  handles: [{ key: "press", keys: ["press", "spot"], ranges: { press: [0, REST[0] - LOW], spot: [0, 4000] }, min: 0, max: REST[0] - LOW, label: ["How far the button is pushed down", null], from: 10,
    value: (s, env) => { const n = Math.max(0, Math.floor(s.spot + 0.01) - 4); return `The point is ${now(s, env).out > 0.5 ? "out" : "in"} after ${n} ${n === 1 ? "click" : "clicks"}`; },
    at: (s, env) => { const m = middle(s, env); return turn([m[0], -1128 + REACH * now(s, env).button - 48], lean(s, env), m); },
    drag: (p, s, env) => { const press = clamp(turn(p, -lean(s, env), middle(s, env))[1] + 48 + 1128, 0, REST[0] - LOW); return { press, spot: settle(settle(s.spot, REST[0] - press), REST[0] - press) }; } }],
  buttons: [{ name: "click", label: "Click eight times", says: "After eight clicks the fin with the dot is back where it began, and the point is in.", from: 10, lasts: 9.8, set: { press: 0 } }],
  draw(g, s, env) {
    const { look } = env, q = now(s, env), rot = lean(s, env), by = turn([18, 24], -rot), tip = -1128 + REACH * q.button;
    g.with({ at: [beside(s, env) - 1000 * s.aside * lerp(1, Math.sin(rot), early(s)), -560 + 1000 * s.aside * Math.cos(rot) * early(s)], rot }, () => g.with({ at: [0, 560] }, () => {
      pen(g, look, { out: q.out, button: q.button, cut: 1010, spring: look.steel, cast: by, inside: () => works(g, look, q) });
      if (s.thumb > 0) finger(g, look, { at: [4, tip + 5 - (1 - s.thumb) * 620 - 1500 * s.aside], rot: 7, s: 1.12, long: 640, cast: turn([14, 18], -rot), on: look.ground });
    }));
    if (s.marks > 0 && s.free < 0.02) pushes(g, look, [0, LINE], 1, q, s.marks);
    if (s.free > 0) {
      const to = big(s, env), f = s.free, k = lerp(1, to.k, f), at = [lerp(0, to.x, f), lerp(LINE, to.y, f) - 130 * Math.sin(Math.PI * f)];
      g.with({ at, scale: k }, () => latch(g, look, { ...q, roll: s.roll, drop: f, dot: 1 }));
      if (s.marks > 0 && f > 0.98) pushes(g, look, at, k, q, s.marks, home(2) + T * (q.spot - 1) - FIN / 2);
    }
  },
  notes: {
    answer: "A small piece with fins sits between the button and a spring. Every press pushes it down past a ring of slanted teeth, and the spring makes it slide around by one tooth. Every second tooth ends in a deep slot. In a slot it rises and the point goes in. Between slots it stays low and the point stays out.",
    meet: [["A spy film", "In GoldenEye, James Bond carries a click pen that is a bomb. Three clicks arm it, and three more make it safe. Then a nervous man who cannot stop clicking picks it up."], ["A cupboard door", "Some doors without a handle open when you push them and stay shut when you push again. The latch inside takes turns too."], ["The button itself", "Look at the end of a click pen. On many of them the button stands lower while the point is out, because it rests on the same small piece."]],
    number: ["1954", "The year the Parker Jotter, a famous click pen, came out. By 2020 more than 750 million had been sold."],
    wrong: ["The first click locks the point and the second click unlocks it.", "Both clicks do the same thing. Each one moves the blue piece on by one tooth. What changes is whether a slot is waiting there."],
    about: { name: "Retractable pen", wiki: "https://en.wikipedia.org/wiki/Retractable_pen" }, see: ["mechanics/spring", "mechanics/cam", "watches/escapement"],
  },
};
/** The two pushes on the blue piece. */
function pushes(g, look, at, k, q, a, x) {
  const p = (u, z) => [at[0] + u * k, at[1] - z * k], w = 7 * k, low = q.y - 95;
  if (x === undefined) { // inside the pen: beside the barrel
    g.arrow([-116, LINE - 150], [-116, LINE - 76], { stroke: look.brass, thick: 13, alpha: a }).arrow([-116, LINE + 130], [-116, LINE + 56], { stroke: look.steel, thick: 13, alpha: a });
    g.label("Button", [-134, LINE - 113], { anchor: "end", alpha: a, size: 15 }).label("Spring", [-134, LINE + 93], { anchor: "end", alpha: a, size: 15 }); return;
  }
  g.arrow(p(x, low + 7), p(x, low + 52), { stroke: look.cream, thick: w * 0.8, alpha: a }).label("Spring", p(x + 8, low + 13), { anchor: "start", alpha: a, size: 15, color: look.cream });
}
/** Everything in the top of the pen: the button's stem, the toothed tube and the blue piece on the end of the ink tube. */
function works(g, look, q) {
  const low = LINE - (q.y - 95);
  g.rect(-61.4, -1012, 122.8, low + 1012 + 4, { fill: g.linear([-62, 0], [62, 0], [[0, shade(look.mint, -0.62)], [0.55, shade(look.mint, -0.42)], [1, shade(look.mint, -0.3)]]) });
  g.poly([[-34, low - 4], [34, low - 4], [24, low + 22], [-24, low + 22]], { fill: g.linear([-34, 0], [34, 0], roundStops(shade(look.blue, -0.12))), stroke: look.edge, width: 1.1 });
  round(g, look, { x: -38, y: -1016, w: 76, h: LINE - q.zb - 40 + 1016, color: look.brass });
  g.with({ at: [0, LINE] }, () => latch(g, look, { ...q, roll: 1, drop: 0, dot: 1 }));
}
/** Cuts a polygon down to a <= x <= b. */
function strip(pts, a, b) {
  for (const [lim, side] of [[a, 1], [b, -1]]) { const out = []; pts.forEach((p, i) => { const o = pts[(i + pts.length - 1) % pts.length], ip = (p[0] - lim) * side >= 0, io = (o[0] - lim) * side >= 0; if (ip !== io) { const t = (lim - o[0]) / (p[0] - o[0]); out.push([lim, lerp(o[1], p[1], t)]); } if (ip) out.push(p); }); pts = out; }
  return pts;
}
const fine = (pts) => pts.flatMap((p, i) => { const o = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.abs(o[0] - p[0]) / 5)); return range(n, (k) => [lerp(p[0], o[0], k / n), lerp(p[1], o[1], k / n)]); });
/** The lower edge of the tube, as a list of corners from left to right, with its slots. */
const EDGE = range(12, (i) => i - 2).flatMap((k) => (k % 2 ? [[home(k), 0], [home(k + 1) - SLOT, M * (T - SLOT)], [home(k + 1) - SLOT, ROOF], [home(k + 1), ROOF]] : [[home(k), 0], [home(k + 1), RISE]]));
/** The latch as a tube (roll 1), rolled open along a slit at the back, or flat (roll 0). [0, 0] is the front of the tube, level with the tips of its teeth. */
function latch(g, look, { spot, zb, y, roll, drop, dot }) {
  const bend = Math.max(roll, 1e-4), lean = 0.3 * Math.sin(Math.PI * clamp(roll)) ** 0.8 * (roll < 1 ? 1 : 0), quarter = 0.985 * Math.PI / 2 / bend * R;
  const at = (r) => ([u, z]) => { const a = (u / R) * bend, rr = lerp(R, r, roll); return [(rr * Math.sin(a)) / bend, -z - lean * ((rr * (1 - Math.cos(a))) / bend + (R - rr))]; };
  const wide = R / bend, lit = (c) => g.linear([-Math.min(wide, HALF), 0], [Math.min(wide, HALF), 0], roundStops(c).map(([t, k]) => [t, mix(c, k, Math.min(1, 0.16 + roll * 1.5))]));
  const put = (pts, r, c, [a, b], o = {}) => { const cutp = strip(fine(pts), a, b); if (cutp.length > 2) g.poly(cutp.map(at(r)), { fill: o.back ? c : lit(c), stroke: look.edge, width: o.width ?? 1.1, ...o }); return cutp; };
  const wall = [[home(-2), TOP], ...EDGE.map((p) => p), [home(10), TOP]], fins = range(4, (j) => { let r = home(2 * j) + T * spot; r -= Math.round((r - 0) / (2 * HALF)) * 2 * HALF; return { r, j }; });
  const crown = [[home(-3), zb + 136], ...range(13, (i) => i - 3).flatMap((k) => [[home(k) + T / 2, zb], [home(k + 1) + T / 2, zb + RISE]]), [home(10) + T / 2, zb + 136]];
  const body = [[-400, y - 36], [400, y - 36], [400, y - 95], [-400, y - 95]], fin = (r) => [[r - FIN, y - M * FIN], [r, y], [r, y - 92], [r - FIN, y - 92]];
  const eachFin = (f) => { for (const { r, j } of fins) for (const o of [-1, 0, 1]) f(r + o * 2 * HALF, j); };
  if (drop > 0) cast(g, look, [strip(fine(wall), Math.max(-HALF, -quarter), Math.min(HALF, quarter)).map(at(R)), strip(fine(body), Math.max(-HALF, -quarter), Math.min(HALF, quarter)).map(at(50)), strip(fine(crown), Math.max(-HALF, -quarter), Math.min(HALF, quarter)).map(at(52))], { by: [7 * drop, 9 * drop], alpha: drop });
  // the flaps that are still turned away from us show their inner side
  if (quarter < HALF && roll < 0.999) for (const span of [[-HALF, -quarter], [quarter, HALF]]) { put(wall, R, shade(look.mint, -0.42), span, { back: 1 }); eachFin((r) => put(fin(r), R, shade(look.blue, -0.4), span, { back: 1 })); put(crown, 52, shade(look.brass, -0.4), span, { back: 1 }); put(body, 50, shade(look.blue, -0.5), span, { back: 1 }); }
  const span = [Math.max(-HALF, -quarter), Math.min(HALF, quarter)];
  put(body, 50, shade(look.blue, -0.3), span); put(crown, 52, look.brass, span);
  g.line(strip(fine([[-400, zb + 128], [400, zb + 128], [400, zb + 127], [-400, zb + 127]]), ...span).filter((p) => p[1] > zb + 127.5).map(at(52)), { stroke: shade(look.brass, 0.6), width: 1.4 });
  // the wall is thick: it darkens what is behind it
  const shape = strip(fine(wall), ...span);
  g.with({ at: [2.2, 3] }, () => g.poly(shape.map(at(R)), { fill: look.edge, alpha: 0.34 })); eachFin((r) => { const p = strip(fine(fin(r)), ...span); if (p.length > 2) g.with({ at: [2, 2.6] }, () => g.poly(p.map(at(R)), { fill: look.edge, alpha: 0.3 })); });
  put(wall, R, look.mint, span, { width: 1.5 });
  const rim = EDGE.flatMap((p, i) => (i % 1 ? [] : [[p[0], p[1] + 3.2]])); // the ground edge of the teeth catches the light
  for (let i = 0; i + 1 < rim.length; i++) if (rim[i + 1][0] - rim[i][0] > 18) { const e = strip(fine([[rim[i][0] + 1.5, rim[i][1]], [rim[i + 1][0] - 1.5, rim[i + 1][1]], [rim[i + 1][0] - 1.5, rim[i + 1][1] + 0.01]]), ...span).filter((p, n, all) => n === 0 || p[0] > all[n - 1][0]); if (e.length > 1) g.line(e.map(at(R)), { stroke: shade(look.mint, 0.65), width: 1.5 }); }
  eachFin((r, j) => {
    const p = put(fin(r), R, look.blue, span, { width: 1.4 }); if (p.length < 3) return;
    const hi = strip([[r - FIN + 3, y - 32], [r - FIN + 4.6, y - 32], [r - FIN + 4.6, y - 84], [r - FIN + 3, y - 84]], ...span); if (hi.length > 2) g.poly(hi.map(at(R)), { fill: shade(look.blue, 0.5) });
    if (dot && j === 1 && r - FIN / 2 > span[0] + 3 && r - FIN / 2 < span[1] - 3) g.circle(at(R)([r - FIN / 2 + 0.6, y - 22]), 4.6, { fill: look.cream, stroke: look.edge, width: 1 });
  });
}
