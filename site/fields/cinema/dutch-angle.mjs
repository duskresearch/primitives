// One room, in centimeters: x right, y up from the floor, z away from the camera. Everything is projected through one lens, which starts as the film camera's and then flies out of the room.
// s.roll is how far the film camera leans to the right, in degrees. Seen through its lens, the room turns the other way by the same amount.
import { TAU, clamp, lerp, rad, range, smooth, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { person } from "./parts.mjs";

const F = 1000, EYE = 118, X = 200, TOP = 270, NEAR = 60, BACK = 520, WIDE = 0.5, HIGH = 0.363; // the picture is 1000 by 726, as the frames of the film are
const LAMP = [-75, 188, 300], HOOK = [-75, TOP, 300], SHE = [26, 0, 352], CAMERA = 0;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], less = (a, b) => a.map((v, i) => v - b[i]);
/** The eye that sees the room. out 0 is the film camera's lens, out 1 stands outside, above and to the left. */
function eyeAt(out) {
  const u = smooth(out), eye = [-430 * u, lerp(EYE, 430, u), -560 * u], aim = [0, lerp(EYE, 105, u), lerp(BACK, 250, u)], d = unit(less(aim, eye)), r = unit([d[2], 0, -d[0]]), up = cross(d, r);
  return { eye, k: (q) => F / dot3(less(q, eye), d), p: (q) => { const v = less(q, eye), k = F / dot3(v, d); return [dot3(v, r) * k, -dot3(v, up) * k]; }, far: (q) => dot3(less(q, eye), d) };
}
/** How far the drawing is turned on the page. Inside the lens the picture hangs straight and the room leans. Outside, the room stands level, unless s.level sets the picture straight there too. */
const spin = (s) => -rad(s.roll) * (1 - smooth(clamp(s.out * 1.25)) * (1 - s.level));

export default {
  ask: "Why does a room feel wrong when the picture is tilted?",
  opening: { roll: 0, out: 0, plumb: 0, level: 0 },
  frame: [-500, -360, 1000, 720], tall: [-330, -400, 580, 800], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1],
  title: { set: { roll: 19 }, frame: [-730, -330, 980, 640], tall: [-330, -330, 560, 820], at: "l" },
  beats: [
    { say: "Hold the camera level and this is a quiet room. A woman waits beside a telephone.", at: "l", set: {}, frame: [-690, -372, 1190, 752], tall: [-330, -400, 580, 800], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Lean the camera and the floor turns into a slope. She stands as still as before, but now she looks about to slide.", at: "bl", set: { roll: 24 }, frame: [-380, -230, 760, 560], tall: [-270, -330, 500, 700], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Look at the water in her glass. It lies flat along the table, the way water does. Nothing in the room has tipped.", at: "l", set: { roll: 24 }, frame: [276, -52, 120, 90], tall: [292, -70, 80, 130], room: [0.12, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Only the camera leans.", size: "l", at: "r", set: { roll: 24, out: 1 }, frame: [-300, -236, 640, 510], tall: [-162, -215, 415, 530] },
    { say: "On a screen the picture always hangs straight. Set it upright, and the room inside it has to lean.", at: "r", set: { roll: 24, out: 1, level: 1 }, frame: [-240, -228, 560, 474], tall: [-122, -245, 438, 550] },
    { say: "Hang a weight in front of the screen. Its string shows the down your body feels. The lamp's cord shows the down your eyes see. They disagree, and that feels wrong.", at: "tr", set: { roll: 24, plumb: 1, level: 1 }, frame: [-620, -476, 540, 530], tall: [-540, -450, 330, 520], room: [0, 0, 0.84, 1], tallRoom: [0, 0.2, 1, 1] },
  ],
  play: { say: "Swing the lamp to lean the camera. A few degrees look like a mistake. Find the lean where she seems to be in danger.", at: "bl", set: { roll: 12, plumb: 1, level: 1 }, frame: [-560, -472, 1120, 860], tall: [-545, -520, 890, 1040], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  handles: [{ key: "roll", min: -90, max: 90, label: "Lean of the camera, in degrees", value: (s) => (Math.abs(s.roll) < 1 ? "The camera stands level" : `The camera leans ${Math.round(Math.abs(s.roll))} degrees to the ${s.roll > 0 ? "right" : "left"}`), from: 7, at: (s) => turn(eyeAt(s.out).p([LAMP[0], LAMP[1] + 8, LAMP[2]]), spin(s)) }],
  draw(g, s, env) {
    const { look } = env, E = eyeAt(s.out), a = spin(s), outside = smooth(clamp((s.out - 0.3) / 0.7));
    g.with({ rot: a }, () => { room(g, look, E, env); });
    if (outside > 0.001) { const come = smooth(clamp((s.out - 0.45) / 0.5)); g.with({ rot: a }, () => { if (come > 0.93) sight(g, look, E, s.roll, smooth(clamp((s.out - 0.93) / 0.07))); camera(g, look, E, s.roll, [(1 - come) * 1150, 0, 0]); }); }
    if (s.plumb > 0.001) {
      const h = turn(E.p(HOOK), a), v = env.view, sky = v[1] - 60, y = lerp(sky - 90, h[1] + 330, smooth(clamp(s.plumb * 1.7 - 0.7))), lamp = turn(E.p(LAMP), a), b = Math.atan2(lamp[1] - h[1], lamp[0] - h[0]), c = look.coat, show = clamp(s.plumb * 8 - 7);
      const BOB = through([[-5, 0], [5, 0], [6, 8], [17, 14], [18, 34], [10, 54], [0, 74], [-10, 54], [-18, 34], [-17, 14], [-6, 8]], 6, true);
      // it hangs on the reader's side of the screen, from somewhere above the page, and throws a soft shadow on the picture
      for (const [d, q] of [[13, 0.16], [16, 0.16], [19, 0.12]]) g.with({ at: [h[0] + d, y + d * 1.3], alpha: q }, () => g.line([[0, sky - y], [0, 2]], { stroke: look.shadow, thick: 5 }).poly(BOB, { fill: look.shadow }));
      g.line([[h[0], sky], [h[0], y]], { stroke: look.edge, width: 4, alpha: 0.6 }).line([[h[0], sky], [h[0], y]], { stroke: c, width: 2.2 });
      g.with({ at: [h[0], y] }, () => { g.poly(BOB, { fill: g.linear([-18, 0], [18, 0], [[0, shade(look.brass, -0.1)], [0.28, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.55)]]), stroke: look.edge, width: 1.3 }).line([[-17, 18], [17, 18]], { stroke: shade(look.brass, -0.5), width: 1 }).line([[-18, 32], [18, 32]], { stroke: shade(look.brass, -0.5), width: 1 }); });
      const R = 150; if (Math.abs(s.roll) > 1.5 && show > 0.01) { g.arc(h, R, Math.min(b, Math.PI / 2), Math.max(b, Math.PI / 2), { stroke: look.light, width: 2, alpha: show }); const right = s.roll < 0, low = clamp((lerp(v[1], v[3], 0.76) - h[1] - R) / 60); g.label(`${Math.round(Math.abs(s.roll))}°`, [clamp(h[0] + (right ? 14 : -14) * g.px, v[0] + 52 * g.px, v[2] - 52 * g.px), h[1] + R + 5 * g.px], { anchor: right ? "start" : "end", size: 17, color: look.light, alpha: show * low * clamp((Math.abs(s.roll) - 1.5) / 3) }); }
    }
  },
  notes: {
    answer: "The room is level and the camera leans, so the whole room leans in the picture. Your eyes use floors, door frames and hanging things to find which way is down. In a tilted picture they point one way while your body feels another. That disagreement is the uneasy feeling. Filmmakers call this a Dutch angle.",
    meet: [
      ["The Third Man", "Carol Reed's film of 1949 leans again and again as its hero gets lost in Vienna. The director William Wyler teased him with the gift of a spirit level."],
      ["Batman", "In the television series of the 1960s the villains' hideouts were filmed at a lean, because the villains were crooked."],
      ["Mystery houses", "Some roadside attractions are cabins built on a slant. Inside, people seem to lean and balls seem to roll uphill, because visitors trust the walls."],
      ["A test in the dark", "Ask people to set a glowing rod upright inside a glowing frame that is tilted. Many set it leaning the same way as the frame."],
    ],
    wrong: ["The Dutch angle comes from the Netherlands.", "Nobody is sure where the name comes from. One account says it was Deutsch, the German word for German, because silent films made in Germany were fond of the shot."],
    about: { name: "Dutch angle", wiki: "https://en.wikipedia.org/wiki/Dutch_angle" }, see: ["perception/cafe-wall", "motion/center-of-mass", "cinema/dolly-zoom", "cinema/forced-perspective"],
  },
};

// ---- The room
const glowAt = (q) => { const d = Math.hypot(q[0] - LAMP[0], (q[1] - 40) * 0.8, q[2] - LAMP[2]); return 1 / (1 + (d / 165) ** 2.2); };
/** A color in the lamp's light at a place in the room. */
const lit = (look, c, q, k = 1) => { const l = glowAt(q) * k; return mix(shade(mix(c, look.night, 0.2), -0.74 + 0.7 * Math.min(1, l * 1.1)), look.light, 0.16 * l); };
function room(g, look, E, env) {
  const { p, eye } = E, quad = (pts, o) => g.poly(pts.map(p), o), fine = g.px < 1.6, line = shade(look.ground, -0.55);
  const back = (x0, y0, x1, y1, z = BACK) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], side = (x, z0, y0, z1, y1) => [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]];
  const paper = mix(look.velvet, look.ground, 0.12), stripe = mix(look.velvet, look.film, 0.32), wood = look.wood;
  // the floor and its edge
  if (eye[2] < -20) quad([[-X, 0, NEAR], [X, 0, NEAR], [X, -12, NEAR], [-X, -12, NEAR]], { fill: shade(wood, -0.35), stroke: look.edge, width: 1.2 });
  if (eye[0] < -X) quad([[-X, 0, NEAR], [-X, 0, BACK], [-X, -12, BACK], [-X, -12, NEAR]], { fill: shade(wood, -0.55), stroke: look.edge, width: 1.2 });
  quad([[-X, 0, NEAR], [X, 0, NEAR], [X, 0, BACK], [-X, 0, BACK]], { fill: shade(look.plaster, -0.7), stroke: look.edge, width: 1.4 });
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const x = -X + i * 40, z = NEAR + j * 46, c = lit(look, (i + j) % 2 ? look.plaster : shade(look.velvet, -0.5), [x + 20, 0, z + 23], 1.15); quad([[x, 0, z], [x + 40, 0, z], [x + 40, 0, z + 46], [x, 0, z + 46]], { fill: c, stroke: c, width: 0.7 }); }
  // walls: the back one always, the others only from inside
  const walls = [["back", (u0, y0, u1, y1) => back(u0, y0, u1, y1), -X, X, (u) => [u, 130, BACK], true], ["left", (u0, y0, u1, y1) => side(-X, u0, y0, u1, y1), NEAR, BACK, (u) => [-X, 130, u], eye[0] > -X], ["right", (u0, y0, u1, y1) => side(X, u0, y0, u1, y1), NEAR, BACK, (u) => [X, 130, u], eye[0] < X]];
  for (const [name, at, u0, u1, mid, seen] of walls) {
    if (!seen) continue; const n = name === "back" ? 20 : 23, w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) { const c = lit(look, i % 2 ? paper : stripe, mid(u0 + (i + 0.5) * w), 1.25); quad(at(u0 + i * w, 84, u0 + (i + 1) * w, TOP), { fill: c, stroke: c, width: 0.7 }); }
    for (let i = 0; i < n / 2; i++) { const a = u0 + i * 2 * w, b = Math.min(u1, a + 2 * w), c = lit(look, wood, mid(a + w), 1.2); quad(at(a, 0, b, 84), { fill: c, stroke: c, width: 0.7 }); if (fine) quad(at(a + w * 0.35, 16, b - w * 0.35, 72), { fill: shade(c, -0.14), stroke: shade(c, -0.5), width: 0.9 }); }
    quad(at(u0, 82, u1, 88), { fill: lit(look, look.brass, mid((u0 + u1) / 2), 1), stroke: line, width: 0.8 }); quad(at(u0, 0, u1, 9), { fill: lit(look, shade(wood, -0.3), mid((u0 + u1) / 2), 1), stroke: line, width: 0.8 }); quad(at(u0, TOP - 9, u1, TOP), { fill: lit(look, look.brass, mid((u0 + u1) / 2), 0.7), stroke: line, width: 0.8 });
    quad(at(u0, 0, u1, TOP), { stroke: look.edge, width: 1.4 });
  }
  // the ceiling, seen from below, and the beam that carries the lamp
  if (eye[1] < TOP) quad([[-X, TOP, NEAR], [X, TOP, NEAR], [X, TOP, BACK], [-X, TOP, BACK]], { fill: shade(look.ground, -0.25), stroke: look.edge, width: 1.2 });
  const g0 = p([LAMP[0], 170, BACK]), kb = E.k([0, 130, BACK]); g.with({ clip: back(-X, 0, X, TOP).map(p) }, () => g.circle(g0, 210 * kb, { fill: g.radial(g0, 210 * kb, [[0, alpha(look.light, 0.3)], [0.5, alpha(look.light, 0.1)], [1, alpha(look.light, 0)]]) }));
  windowOn(g, look, E, back); door(g, look, E, back);
  // light on the floor, and shadows that run away from the lamp
  const disc = (x, y, z, rx, rz = rx, n = 40) => range(n, (i) => p([x + rx * Math.cos((i / n) * TAU), y, z + rz * Math.sin((i / n) * TAU)]));
  g.poly(disc(LAMP[0], 0.1, LAMP[2], 120), { fill: look.light, alpha: 0.12 }).poly(disc(LAMP[0], 0.1, LAMP[2], 84), { fill: look.light, alpha: 0.16 });
  const cast = (x, z, w, l) => { const d = Math.atan2(z - LAMP[2], x - LAMP[0]); return range(28, (i) => { const t = (i / 28) * TAU, u = Math.cos(t) * l + l * 0.86, v = Math.sin(t) * w; return p([x + u * Math.cos(d) - v * Math.sin(d), 0.2, z + u * Math.sin(d) + v * Math.cos(d)]); }); };
  g.poly(cast(SHE[0], SHE[2], 15, 62), { fill: look.shadow, alpha: 0.5 }).poly(cast(122, 330, 34, 44), { fill: look.shadow, alpha: 0.45 });
  g.with({ at: p(SHE), scale: E.k(SHE) }, () => woman(g, look));
  table(g, look, E, disc);
  // lamp
  const Y = LAMP[1], cone = (r, y) => (i) => [LAMP[0] + r * Math.cos((i / 28) * TAU), y, LAMP[2] + r * Math.sin((i / 28) * TAU)], lo = cone(31, Y - 6), hi = cone(8, Y + 19);
  quad([[-X, TOP, 292], [X, TOP, 292], [X, TOP - 9, 292], [-X, TOP - 9, 292]], { fill: shade(wood, -0.45), stroke: look.edge, width: 1.1 }); if (eye[1] > TOP) quad([[-X, TOP, 292], [X, TOP, 292], [X, TOP, 308], [-X, TOP, 308]], { fill: shade(wood, -0.15), stroke: look.edge, width: 1.1 }); else quad([[-X, TOP - 9, 292], [X, TOP - 9, 292], [X, TOP - 9, 308], [-X, TOP - 9, 308]], { fill: shade(wood, -0.25), stroke: look.edge, width: 1.1 });
  g.poly([p([LAMP[0] - 30, Y - 6, LAMP[2]]), p([LAMP[0] + 30, Y - 6, LAMP[2]]), p([LAMP[0] + 104, 0, LAMP[2]]), p([LAMP[0] - 104, 0, LAMP[2]])], { fill: g.linear(p([LAMP[0], Y, LAMP[2]]), p([LAMP[0], 0, LAMP[2]]), [[0, alpha(look.light, 0.2)], [1, alpha(look.light, 0.02)]]) });
  const K = E.k(LAMP); g.line([p([HOOK[0], TOP, HOOK[2]]), p([LAMP[0], Y + 19, LAMP[2]])], { stroke: look.edge, thick: 2.6 * K }).line([p([HOOK[0], TOP, HOOK[2]]), p([LAMP[0], Y + 19, LAMP[2]])], { stroke: shade(look.plaster, -0.15), thick: 1.4 * K });
  const under = () => g.poly(range(28, (i) => p(lo(i))), { fill: g.radial(p([LAMP[0], Y - 6, LAMP[2]]), 31 * K, [[0, shade(look.light, 0.8)], [0.6, look.light], [1, look.film]]), stroke: look.edge, width: 1.2 }), hood = () => { const all = range(28, (i) => i).sort((a, b) => E.far(lo(b)) - E.far(lo(a))); g.poly(hull([...range(28, (i) => p(lo(i))), ...range(28, (i) => p(hi(i)))]), { stroke: look.edge, width: 2.6 }); for (const i of all) { const n = Math.cos(((i + 0.5) / 28) * TAU), c = shade(look.brass, n < 0 ? 0.32 * -n - 0.02 : -0.55 * n); quad([lo(i), lo(i + 1), hi(i + 1), hi(i)], { fill: c, stroke: c, width: 0.6 }); } g.poly(range(28, (i) => p(hi(i))), { fill: shade(look.brass, -0.3), stroke: look.edge, width: 0.9 }); };
  if (eye[1] < Y) { hood(); under(); } else { under(); hood(); }
  g.glow(p([LAMP[0], Y - 10, LAMP[2]]), 110 * K, look.light, 0.42);
}
const hull = (pts) => { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(s), ...half([...s].reverse())]; };
function windowOn(g, look, { p, k }, back) {
  const [x0, y0, x1, y1] = [-172, 104, -96, 226], q = (a, b, c, d, o) => g.poly(back(a, b, c, d, BACK - 1).map(p), o), z = BACK - 1, moon = range(32, (i) => p([-122 + 14 * Math.cos((i / 32) * TAU), 196 + 14 * Math.sin((i / 32) * TAU), z]));
  q(x0 - 7, y0 - 7, x1 + 7, y1 + 7, { fill: shade(look.wood, -0.15), stroke: look.edge, width: 1.3 });
  g.poly(back(x0, y0, x1, y1, z).map(p), { fill: g.linear(p([x0, y1, z]), p([x0, y0, z]), [[0, shade(look.night, -0.4)], [0.65, look.night], [1, mix(look.night, look.light, 0.35)]]) });
  g.glow(p([-122, 196, z]), 40 * k([0, 100, z]), look.light, 0.4).poly(moon, { fill: shade(look.light, 0.4) });
  g.poly([[x0, 104], [x0, 122], [-162, 130], [-152, 122], [-146, 122], [-146, 136], [-136, 142], [-128, 136], [-128, 118], [-116, 118], [-116, 128], [-106, 134], [x1, 126], [x1, 104]].map(([x, y]) => p([x, y, z])), { fill: mix(look.night, look.edge, 0.7) });
  for (const [x, y] of [[-140, 126], [-110, 122], [-165, 115]]) q(x, y, x + 3.4, y + 5, { fill: look.light });
  q(-136, y0, -132, y1, { fill: look.wood, stroke: look.edge, width: 1 }); q(x0, 162, x1, 166, { fill: look.wood, stroke: look.edge, width: 1 }); q(x0 - 11, y0 - 12, x1 + 11, y0 - 5, { fill: shade(look.wood, 0.12), stroke: look.edge, width: 1.1 });
}
function door(g, look, { p }, back) {
  const q = (a, b, c, d, o) => g.poly(back(a, b, c, d, BACK - 1).map(p), o), wood = lit(look, look.night, [90, 120, BACK], 1.6);
  q(74, 0, 170, 214, { fill: lit(look, look.wood, [90, 120, BACK], 1.3), stroke: look.edge, width: 1.3 }); q(82, 0, 162, 206, { fill: wood, stroke: look.edge, width: 1.2 });
  for (const [a, b, c, d] of [[90, 112, 118, 196], [126, 112, 154, 196], [90, 18, 118, 96], [126, 18, 154, 96]]) q(a, b, c, d, { fill: shade(wood, -0.18), stroke: shade(wood, -0.55), width: 1 });
  g.poly(range(16, (i) => p([89 + 3 * Math.cos((i / 16) * TAU), 103 + 3 * Math.sin((i / 16) * TAU), BACK - 5])), { fill: look.brass, stroke: look.edge, width: 0.9 });
}
/** A box in the room, painted face by face, those toward the eye only. */
function block(g, { p, eye }, [x0, y0, z0], [x1, y1, z1], c) {
  const o = (k) => ({ fill: shade(c, k), stroke: "#12060a", width: 1.1 });
  if (eye[0] < x0) g.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]].map(p), o(0.06)); if (eye[0] > x1) g.poly([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]].map(p), o(-0.5));
  g.poly([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]].map(p), o(-0.24)); if (eye[1] > y1) g.poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].map(p), o(0.22));
}
function table(g, look, E, disc) {
  const { p, k } = E, c = look.wood, y = 73;
  for (const [x, z] of [[88, 354], [160, 354], [88, 304], [160, 304]]) block(g, E, [x - 2.5, 0, z - 2.5], [x + 2.5, 68, z + 2.5], shade(c, -0.2));
  block(g, E, [86, 60, 302], [162, 68, 358], shade(c, -0.12)); block(g, E, [80, 68, 296], [168, y, 364], c);
  if (g.px < 0.5) g.line([306, 318, 331, 345, 356].map((z, i) => range(12, (j) => p([84 + j * 7.4, y, z + 1.5 * Math.sin(j * 0.8 + i * 2)]))), { stroke: shade(c, -0.35), width: 0.9, alpha: 0.55 });
  // telephone
  const T = [138, y, 334], K = k(T); g.poly(disc(140, y + 0.1, 334, 18, 9), { fill: look.shadow, alpha: 0.4 });
  g.with({ at: p(T), scale: [K, K] }, () => { const ink = shade(look.iron, -0.62), hi = shade(look.iron, -0.25), o = { stroke: look.edge, width: 1.1 }; g.poly(through([[-14, 0], [-13, -5], [-7, -14], [7, -14], [13, -5], [14, 0]], 5), { fill: g.linear([-14, 0], [14, 0], [[0, hi], [0.4, ink], [1, shade(ink, -0.4)]]), ...o }).circle([0, -6], 5.2, { fill: look.brass, ...o }).circle([0, -6], 1.9, { fill: look.plaster }); for (let i = 0; i < 9; i++) g.circle([3.6 * Math.cos(i * 0.62 - 1), -6 + 3.6 * Math.sin(i * 0.62 - 1)], 0.62, { fill: look.edge }); g.rect(-6, -17, 2, 4, { fill: ink }).rect(4, -17, 2, 4, { fill: ink }); g.poly(through([[-17, -13], [-16.4, -18], [-9, -20.4], [9, -20.4], [16.4, -18], [17, -13], [10, -13], [8, -16.8], [-8, -16.8], [-10, -13]], 5, true), { fill: g.linear([0, -21], [0, -13], [[0, hi], [0.5, ink]]), ...o }); });
  // a glass of water. The surface is a level ring at its own height
  const [gx, gz] = [101, 312], ring = (h, r) => disc(gx, y + h, gz, r, r, 48), at = (h, r, s) => p([gx + s * r, y + h, gz]), w = mix(look.night, look.plaster, 0.42);
  g.poly(range(24, (i) => { const t = (i / 24) * TAU; return p([gx + 7 + 9 * Math.cos(t), y + 0.1, gz + 1 + 3 * Math.sin(t)]); }), { fill: look.shadow, alpha: 0.35 });
  g.poly(ring(0, 3.1), { fill: mix(look.night, look.plaster, 0.3), stroke: look.edge, width: 1 }).poly([at(0.8, 3.1, -1), at(0.8, 3.1, 1), at(7.6, 3.75, 1), at(7.6, 3.75, -1)], { fill: g.linear(at(4, 3.4, -1), at(4, 3.4, 1), [[0, mix(w, look.light, 0.5)], [0.18, w], [0.75, mix(w, look.night, 0.55)], [1, mix(w, look.light, 0.3)]]), alpha: 0.88 }).poly(ring(0.8, 3.1), { fill: mix(w, look.night, 0.3) });
  g.poly(ring(7.6, 3.75), { fill: mix(w, look.plaster, 0.5), stroke: look.plaster, width: 1.6 });
  g.line([[at(0, 3.1, -1), at(12, 4.1, -1)], [at(0, 3.1, 1), at(12, 4.1, 1)]], { stroke: look.plaster, width: 1.5, alpha: 0.9 }).poly(ring(12, 4.1), { stroke: look.plaster, width: 1.5 }).poly(ring(11.6, 3.8), { stroke: look.plaster, width: 0.9, alpha: 0.5 }).poly([at(1.8, 2.75, -1), at(10.6, 3.55, -1), at(10.4, 3.2, -1), at(2.2, 2.5, -1)], { fill: look.plaster, alpha: 0.5 }).line([at(2, 2.8, 1), at(9, 3.5, 1)], { stroke: look.plaster, width: 1, alpha: 0.4 });
}

/** The woman of the film, 164 tall. The shared figure has a very heavy line around the scarf and the sleeve, which shows this close, so both are laid on again with a fine one and lit from the lamp. */
function woman(g, look) {
  person(g, look, { h: 164, turn: 1, stand: 1, umbrella: false });
  g.with({ scale: 1.64 }, () => {
    const fine = (t, o) => t + 1.2 - Math.min(1, 2.2 * g.px) - o, tail = range(9, (i) => [-3 - i * 0.945, -82.6 + i * i * 0.42]), sleeve = through([[-1, -79], [-1.6, -65], [1.4, -51]], 6), scarf = shade(look.brass, 0.12);
    g.line(tail, { stroke: g.linear([-13, 0], [-3, 0], [[0, shade(scarf, 0.18)], [1, shade(scarf, -0.22)]]), thick: fine(4.6, 0), cap: "butt" }).line([[-3.4, -83], [5.6, -84]], { stroke: look.brass, thick: 5 }).line([[-3.2, -84.4], [5.2, -85.3]], { stroke: shade(look.brass, 0.3), thick: 1.1, alpha: 0.8 });
    if (g.px < 0.8) g.line([-1.5, 0.2, 1.5].map((x) => [[tail[8][0] + x, tail[8][1]], [tail[8][0] + x - 0.2, tail[8][1] + 2.6]]), { stroke: scarf, thick: 0.6 });
    g.line(sleeve, { stroke: look.edge, thick: fine(6.2, 0) + 2.4 * g.px }).line(sleeve, { stroke: g.linear([-5, 0], [5, 0], [[0, shade(look.coat, 0.16)], [0.4, look.coat], [1, shade(look.coat, -0.3)]]), thick: fine(6.2, 0) });
    g.line([[-2, -54.6], [4.5, -53.4]], { stroke: shade(look.coat, -0.5), width: 1, alpha: 0.8 });
  });
}

// ---- From outside: the camera that leans, and the piece of the room it takes in
const lean = ([u, v], roll) => { const r = rad(roll); return [u * Math.cos(r) + v * Math.sin(r), -u * Math.sin(r) + v * Math.cos(r)]; };
const land = ([a, b]) => { const t = Math.min(BACK, X / Math.max(1e-6, Math.abs(a)), b > 0 ? (TOP - EYE) / b : EYE / Math.max(1e-6, -b)); return [a * t, EYE + b * t, t]; };
function sight(g, look, { p }, roll, a) {
  const C = [[-WIDE, HIGH], [WIDE, HIGH], [WIDE, -HIGH], [-WIDE, -HIGH]], edge = C.map((c, i) => range(33, (j) => land(lean([lerp(c[0], C[(i + 1) % 4][0], j / 32), lerp(c[1], C[(i + 1) % 4][1], j / 32)], roll)))), o = p([0, EYE, 14]);
  g.with({ alpha: a }, () => { g.poly(edge.flat().map(p), { fill: look.light, alpha: 0.17 }); for (const l of edge) g.poly([o, ...l.map(p)], { fill: look.light, alpha: 0.035 }); g.line(edge.map((l) => [o, p(l[0])]), { stroke: look.light, width: 1, alpha: 0.6 }); g.line([...edge.flat(), edge[0][0]].map(p), { stroke: look.light, width: 1, alpha: 0.36 });
    const pane = C.map((c) => { const [a, b] = lean(c, roll); return p([a * 170, EYE + b * 170, 170]); }); g.poly(pane, { fill: look.light, alpha: 0.1 }).poly(pane, { stroke: look.edge, width: 6, alpha: 0.6 }).poly(pane, { stroke: look.light, width: 3 }); });
}
function camera(g, look, E, roll, off) {
  const { p, k, eye } = E, L = (q) => { const [a, b] = lean([q[0], q[1]], roll); return [a + off[0], EYE + b + off[1], q[2] + off[2]]; }, faces = [], K = k(L([0, 0, -30]));
  const add = (pts, n, c, o = {}) => { const N = [...lean([n[0], n[1]], roll), n[2]], q = pts.map(L), m = q.reduce((s, v) => s.map((x, i) => x + v[i] / q.length), [0, 0, 0]); if (dot3(N, less(eye, m)) <= 0) return; const t = dot3(unit(N), unit([-0.5, 0.75, -0.42])); faces.push({ z: E.far(m) + (o.push ?? 0), d: () => g.poly(q.map(p), { fill: shade(c, t > 0 ? t * 0.34 - 0.08 : t * 0.5 - 0.08), stroke: look.edge, width: 1.1 }) }); };
  const cube = ([x0, y0, z0], [x1, y1, z1], c) => { add([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c); add([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], c); add([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], c); add([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], c); };
  const drum = (axis, c, r, a0, a1, col, face) => { const n = 26, at = (t, a) => (axis === "x" ? [a, c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)] : [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), a]); for (let i = 0; i < n; i++) { const t0 = (i / n) * TAU, t1 = ((i + 1) / n) * TAU, m = (t0 + t1) / 2; add([at(t0, a0), at(t1, a0), at(t1, a1), at(t0, a1)], axis === "x" ? [0, Math.cos(m), Math.sin(m)] : [Math.cos(m), Math.sin(m), 0], col); } add(range(n, (i) => at((i / n) * TAU, a0)), axis === "x" ? [-1, 0, 0] : [0, 0, -1], face ?? col, { push: -1 }); };
  // the legs stand still. The head on top of them leans
  const foot = [[-46, 26], [52, 4], [4, -78]].map(([x, z]) => [x + off[0], 0, z - 30]), hub = [off[0], 78, -34 + off[2]];
  g.with({ alpha: 0.5 }, () => g.poly(range(30, (i) => p([off[0] + 6 + 62 * Math.cos((i / 30) * TAU), 0, -42 + 50 * Math.sin((i / 30) * TAU)])), { fill: look.shadow }));
  for (const f of foot) g.line([hub, f].map(p), { stroke: look.edge, thick: 7.4 * K }).line([hub, f].map(p), { stroke: look.wood, thick: 5.2 * K });
  g.line([hub, L([0, -26, -34])].map(p), { stroke: look.edge, thick: 13 * K }).line([hub, L([0, -26, -34])].map(p), { stroke: look.brass, thick: 10 * K });
  drum("z", [0, 0], 12, -6, 12, look.brass); drum("z", [0, 0], 16, 2, 14, shade(look.iron, -0.2)); for (const f of faces.splice(0).sort((a, b) => b.z - a.z)) f.d();
  cube([-19, -26, -66], [19, 24, -6], look.iron); for (const f of faces.splice(0).sort((a, b) => b.z - a.z)) f.d();
  for (const z of [-14, -58]) { drum("x", [50, z], 24, -11, 11, look.iron, shade(look.iron, 0.1)); for (const f of faces.splice(0).sort((a, b) => b.z - a.z)) f.d(); drum("x", [50, z], 8, -13, -11, look.brass); for (const f of faces.splice(0).sort((a, b) => b.z - a.z)) f.d(); }
  cube([-9, -8, -72], [9, 8, -66], shade(look.iron, -0.4)); for (const f of faces.splice(0).sort((a, b) => b.z - a.z)) f.d();
  const back = [[-6, -5], [6, -5], [6, 5], [-6, 5]].map(([x, y]) => p(L([x, y, -72.2]))); g.poly(back, { fill: look.light, stroke: look.edge, width: 0.8 });
}
