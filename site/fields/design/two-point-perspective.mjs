import { clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { dot } from "./parts.mjs";
import { walker } from "./_walker.mjs";

// The page is the picture. The horizon is y = 0, the near corner stands at x = 0, and 44 units there are one meter.
// A pin is where you look when you look the same way as a wall. The walls meet at a right angle, so the two pins alone settle
// where the eye is (f from the page) and how the building stands (t). `left` is how far out the left pin is, `right` is 100000 over the other. Distances along the left wall are a, along the right wall b, up is z.
const K = 44, EYE = 1.6, LONG = 14, WIDE = 12, HIGH = 9.2, OUT = 0.9;
// On a phone `fit` brings both pins closer in, so that they stay on the page and the building stays big.
const near = (s, tall) => (tall ? lerp(1, 0.72, s.fit) : 1);
function camOf(s, tall) {
  const n = near(s, tall), A = s.left * n, B = (1e5 / s.right) * n, f = Math.sqrt(A * B), t = Math.atan(A / f), sin = Math.sin(t), cos = Math.cos(t), dist = f / K, depth = ([a, b]) => dist + a * cos + b * sin;
  const p = (q) => { const d = Math.max(0.3, depth(q)); return [(f * (q[1] * cos - q[0] * sin)) / d, (-f * (q[2] - EYE)) / d]; };
  return { f, sin, cos, dist, depth, p, poly: (l) => l.map(p), left: -A, right: B, plan: (a, b) => [K * (b * cos - a * sin), -K * (a * cos + b * sin)] };
}

function building(g, look, cam, s, px) {
  const { p } = cam, A = LONG * s.walls, B = WIDE * s.walls, ink = s.ink, line = (o = {}) => ({ stroke: look.edge, width: 1, ...o });
  const wallL = mix(look.paper, look.yellow, ink), wallR = mix(shade(look.paper, -0.16), shade(mix(look.yellow, look.brass, 0.6), -0.16), ink);
  // left(a0, a1, z0, z1) is a patch of the left wall, right() of the right wall. off pushes it out from the wall
  const left = (a0, a1, z0, z1, off = 0) => [[a0, -off, z0], [a1, -off, z0], [a1, -off, z1], [a0, -off, z1]].map(p), right = (b0, b1, z0, z1, off = 0) => [[-off, b0, z0], [-off, b1, z0], [-off, b1, z1], [-off, b0, z1]].map(p);
  const slab = (o, a1, b1, z0, z1, color, w = 1) => { if (z0 > EYE) g.poly([[-o, -o, z0], [a1, -o, z0], [a1, 0, z0], [0, 0, z0], [0, b1, z0], [-o, b1, z0]].map(p), { fill: shade(color, -0.5), ...line({ width: w }) }); g.poly(left(-o, a1, z0, z1, o), { fill: shade(color, 0.1), ...line({ width: w }) }).poly(right(-o, b1, z0, z1, o), { fill: shade(color, -0.3), ...line({ width: w }) }); };
  // pavement, laid out around the corner
  const m = Math.min(1.7, cam.dist * 0.3), pave = phase(ink, 0, 0.5);
  if (pave > 0.01) {
    const e = m * pave, stone = mix(look.ground, look.paper, 0.55);
    g.poly([[-e, -e, 0], [A, -e, 0], [A, 0, 0], [0, 0, 0], [0, B, 0], [-e, B, 0]].map(p), { fill: stone, ...line({ width: 1 }) }).poly(left(-e, A, -0.16, 0, e), { fill: shade(stone, -0.12), ...line() }).poly(right(-e, B, -0.16, 0, e), { fill: shade(stone, -0.34), ...line() });
    const j = []; for (let i = 0; i < 13; i++) if (i < A) j.push([p([i, 0, 0]), p([i, -e, 0])]); for (let i = 0; i < 11; i++) if (i < B) j.push([p([0, i, 0]), p([-e, i, 0])]); j.push([p([0, 0, 0]), p([-e, -e, 0])], [p([-e / 2, -e / 2, 0]), p([A, -e / 2, 0])], [p([-e / 2, -e / 2, 0]), p([-e / 2, B, 0])]);
    g.line(j, { stroke: look.shadow, width: 0.9, alpha: 0.4 }).poly([[0, 0, 0], [0, B, 0], [-1.1 * pave, B, 0], [-1.1 * pave, 0.6, 0]].map(p), { fill: look.shadow, alpha: 0.24 });
  }
  g.poly(left(0, A, 0, HIGH), { fill: g.linear(p([0, 0, 5]), p([Math.max(A, 0.1), 0, 5]), [[0, shade(wallL, 0.12)], [1, shade(wallL, -0.07)]]), ...line({ width: 1.4 }) }).poly(right(0, B, 0, HIGH), { fill: g.linear(p([0, 0, 5]), p([0, Math.max(B, 0.1), 5]), [[0, shade(wallR, -0.06)], [1, shade(wallR, 0.1)]]), ...line({ width: 1.4 }) });
  if (ink < 0.01) return;
  // rows of brick, every one of them aimed at a pin
  const rows = range(27, (i) => 3.5 + i * 0.2).filter((z) => z < 8.6); g.line(rows.flatMap((z) => [[p([0, 0, z]), p([A, 0, z])]]), { stroke: shade(wallL, -0.45), width: 0.8, alpha: 0.4 * ink }).line(rows.map((z) => [p([0, 0, z]), p([0, B, z])]), { stroke: shade(wallR, -0.5), width: 0.8, alpha: 0.4 * ink });
  const bricks = (at, n) => rows.slice(0, -1).flatMap((z, i) => range(n, (k) => [at(k * 0.55 + (i % 2) * 0.275, z), at(k * 0.55 + (i % 2) * 0.275, z + 0.2)]));
  if (px < 0.45) g.line(bricks((a, z) => p([a, 0, z]), 14), { stroke: shade(wallL, -0.45), width: 0.7, alpha: 0.35 * ink }).line(bricks((b, z) => p([0, b, z]), 12), { stroke: shade(wallR, -0.5), width: 0.7, alpha: 0.35 * ink });
  // corner stones, long and short by turns
  range(13, (i) => { const z = 3.55 + i * 0.4, long = i % 2 ? 0.75 : 0.42, k = phase(ink, 0.1 + i * 0.03, 0.4 + i * 0.03); if (z > 8.4 || k < 0.01) return; g.poly(left(0, long * k, z, z + 0.37), { fill: look.paper, ...line({ width: 0.9 }) }).poly(right(0, (1.17 - long) * k, z, z + 0.37), { fill: shade(look.paper, -0.26), ...line({ width: 0.9 }) }); });
  // two floors of windows. Each opens from its near side
  const room = (end, u) => clamp((end - u - 0.3) / 1.2), glass = mix(look.enamel, look.cyan, 0.42), win = (patch, u, z, h, k, dark) => {
    if (k < 0.01) return; const w = 1.15 * k, fr = dark ? shade(look.paper, -0.22) : look.paper;
    g.poly(patch(u - 0.12, u + w + 0.12, z - 0.12, z + h + 0.2), { fill: fr, ...line({ width: 1 }) }).poly(patch(u, u + w, z, z + h), { fill: shade(glass, dark ? -0.3 : -0.08), ...line({ width: 0.9 }) });
    g.poly([patch(u + w * 0.15, u + w * 0.5, z, z + h)[0], patch(u + w * 0.15, u + w * 0.42, z, z + h)[1], patch(0, u + w * 0.95, z, z + h)[2], patch(u + w * 0.62, 0, z, z + h)[3]], { fill: look.paper, alpha: dark ? 0.14 : 0.3 });
    g.poly(patch(u + w / 2 - 0.035, u + w / 2 + 0.035, z, z + h), { fill: fr }).poly(patch(u, u + w, z + h * 0.6, z + h * 0.6 + 0.07), { fill: fr }).poly(patch(u, u + w, z + h - 0.14, z + h), { fill: look.edge, alpha: 0.35 });
    g.poly(patch(u - 0.24, u + w + 0.24, z - 0.26, z - 0.1, 0.12), { fill: shade(fr, dark ? -0.1 : 0.15), ...line({ width: 1 }) });
  };
  for (const [z, h, r] of [[4.25, 1.75, 0], [6.75, 1.35, 1]]) { for (let i = 5; i >= 0; i--) win(left, 1.3 + i * 2.15, z, h, phase(ink, 0.2 + i * 0.06 + r * 0.08, 0.55 + i * 0.06 + r * 0.08) * room(A, 1.3 + i * 2.15), false); for (let i = 4; i >= 0; i--) win(right, 1.3 + i * 2.15, z, h, phase(ink, 0.24 + i * 0.06 + r * 0.08, 0.6 + i * 0.06 + r * 0.08) * room(B, 1.3 + i * 2.15), true); }
  // the shop: a dark front, glass between posts, a striped awning over it
  const shop = phase(ink, 0.05, 0.6); g.poly(left(0, A * shop, 0, 3.2), { fill: shade(look.enamel, 0.04), ...line() }).poly(right(0, B * shop, 0, 3.2), { fill: shade(look.enamel, -0.32), ...line() });
  for (const [patch, n, d] of [[left, 6, 0], [right, 5, -0.35]]) for (let i = 0; i < n; i++) { const u = 0.35 + i * 2.28, k = phase(ink, 0.3 + i * 0.05, 0.6 + i * 0.05) * clamp(((d ? B : A) * shop - u) / 2.05), door = i === 1; if (k < 0.01) continue; g.poly(patch(u, u + 1.95 * k, door ? 0.08 : 0.62, 2.95), { fill: mix(shade(look.yellow, d + 0.1), look.black, d ? 0.55 : 0.32), ...line({ width: 0.9 }) }); if (door) g.poly(patch(u + 0.93 * k, u + k, 0.08, 2.95), { fill: shade(look.enamel, d) }); else g.poly(patch(u + 0.1, u + 1.85 * k, 0.62, 1.05), { fill: look.black, alpha: 0.35 }); }
  slab(0.16 * shop, A * shop, B * shop, 3.15, 3.42, look.paper);
  const roll = phase(ink, 0.45, 0.95); if (roll > 0.01) { const o = OUT * roll, z = lerp(3.12, 2.55, roll), N = 19, M = 16, w = 0.68; g.poly(left(0.25, A, 2.1, 3.12), { fill: look.edge, alpha: 0.3 * roll }).poly(right(0.25, B, 2.1, 3.12), { fill: look.edge, alpha: 0.34 * roll });
    for (let i = M - 1; i >= 0; i--) { const b0 = 0.25 + i * w, b1 = Math.min(b0 + w, B); if (b1 <= b0) continue; const c = shade(i % 2 ? look.paper : look.magenta, -0.26); g.poly([[0, b0, 3.12], [0, b1, 3.12], [-o, b1, z], [-o, b0, z]].map(p), { fill: c, ...line({ width: 0.8 }) }).poly(right(b0, b1, z - 0.26 * roll, z, o), { fill: shade(c, -0.14), ...line({ width: 0.8 }) }); }
    for (let i = N - 1; i >= 0; i--) { const a0 = 0.25 + i * w, a1 = Math.min(a0 + w, A); if (a1 <= a0) continue; const c = i % 2 ? look.paper : look.magenta; g.poly([[a0, 0, 3.12], [a1, 0, 3.12], [a1, -o, z], [a0, -o, z]].map(p), { fill: c, ...line({ width: 0.8 }) }).poly(left(a0, a1, z - 0.26 * roll, z, o), { fill: shade(c, -0.12), ...line({ width: 0.8 }) }); } }
  const crown = phase(ink, 0.1, 0.55); slab(0.18 * crown, A, B, 8.5, 8.72, look.paper); slab(0.4 * crown, A, B, 8.72, HIGH, look.paper, 1.2);
  if (ink > 0.55) { const a = phase(ink, 0.55, 0.9); walker(g, look, cam, [6.4, -1.32, "black", 1], px, a); walker(g, look, cam, [-1.3, 5.2, "enamel", 0], px, a); }
}
/** A brass pin pushed into the page, seen a little from above. */
function pin(g, look, x, k, px) {
  if (k < 0.01 || Math.abs(x) > 2400) return; const y = -640 * (1 - k), q = Math.max(1.25, px * 0.95), r = 9 * q; if (k > 0.6) g.shadow([x + 7 * q, 5 * q], 11 * q, 3.6 * q, 0.4 * phase(k, 0.6, 1));
  g.line([[x, y], [x + 3 * q, y - 14 * q]], { stroke: look.edge, thick: 3 * q, cap: "round" }); const c = [x + 3 * q, y - 19 * q];
  g.circle(c, r, { fill: g.radial(c, r, [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.4)]], [c[0] - 3 * q, c[1] - 3.5 * q]), stroke: look.edge, width: 1.1 });
}

/** The setting in words, for somebody who can't see the drawing. */
const stand = (s, env) => { const c = camOf(s, env?.tall), turn = Math.round((Math.atan2(c.sin, c.cos) * 180) / Math.PI); return `You stand ${c.dist.toFixed(1)} meters from the corner. The left wall runs off ${turn} degrees to the left of straight ahead and the right wall ${90 - turn} degrees to the right`; };

export default {
  ask: "How do you draw a building seen from its corner?",
  opening: { left: 430, right: 303, edge: 1, line: 1, pins: 1, strings: 1, walls: 1, ink: 1, aim: 0, top: 0, look: 0, fit: 0 },
  frame: [-470, -420, 850, 560], tall: [-245, -430, 450, 600],
  title: { set: {}, frame: [-700, -462, 1068, 640], tall: [-200, -655, 385, 560], at: "tl", room: [0, 0, 1, 1] },
  beats: [
    { say: "Start with the nearest corner of the building, the one under the red ball. It is one upright line.", at: "l", set: { line: 0, pins: 0, strings: -1, walls: 0, ink: 0 }, frame: [-120, -410, 240, 300], tall: [-90, -442, 180, 300], tallRoom: [0, 0.04, 1, 1] },
    { say: "Draw a level line at the height of your eyes, and push a pin into it on each side.", at: "tl", room: [0, 0, 1, 1], set: { strings: 0, walls: 0, ink: 0, fit: 1 }, frame: [-480, -466, 860, 580], tall: [-338, -420, 604, 620] },
    { say: "Stretch strings from both ends of the corner to both pins.", at: "tl", room: [0, 0, 1, 1], set: { walls: 0, ink: 0, fit: 1 } },
    { say: "Now the walls can open. Each one stays between its two strings, so it shrinks toward its own pin.", at: "tl", room: [0, 0, 1, 1], set: { ink: 0, fit: 1 }, frame: [-480, -466, 860, 580], tall: [-338, -420, 604, 620] },
    { say: "Go in close. Every sill and row of brick on the left wall aims at the left pin, and on the right wall at the right pin. Upright edges stay upright.", at: "tl", room: [0, 0, 1, 1], set: { aim: 1 }, frame: [-262, -420, 440, 275], tall: [-118, -420, 212, 366], tallRoom: [0, 0.2, 1, 1] },
    { say: "Look from above. You are the hat, and the long line is your picture. Look the same way the left wall runs, and you look straight at the left pin. That pin is a vanishing point.", at: "l", set: { top: 1, look: 0.5 }, frame: [-480, -330, 860, 770], tall: [-460, -390, 830, 830] },
    { say: "Look along the right wall and there is the other one. The walls meet in a square corner, so your two lines of sight do too.", at: "r", set: { top: 1, look: 1, left: 316, right: 222.7 }, frame: [-360, -330, 860, 770], tall: [-365, -390, 860, 830] },
    { say: "Turn the building until one wall almost faces you. Its lines run nearly level, and its pin has slid far off the page. One pin is all you can see.", at: "bl", set: { left: 26.4, right: 18.5 }, frame: [-150, -400, 700, 510], tall: [-70, -430, 400, 560] },
    { say: "Step up close and the pins crowd in. The walls race off, and the corner juts out at you. Step back and it calms down.", at: "l", set: { left: 244, right: 581 }, frame: [-290, -450, 540, 630], tall: [-265, -450, 480, 640] },
    { say: "Lines that run the same way aim at the same pin. Two walls, two pins.", size: "l", at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], set: { aim: 1, left: 480, right: 250, fit: 1 }, frame: [-662, -462, 1130, 640], tall: [-368, -420, 684, 640] },
  ],
  play: { say: "Pull the pins in until the corner looks as sharp as the front of a ship. The building stays square the whole time.", at: "tl", room: [0, 0, 1, 1], set: { aim: 0, left: 385, right: 345 }, frame: [-560, -466, 1010, 610], tall: [-306, -420, 612, 640] },
  handles: [
    { key: "left", min: 175, max: 400, label: "How far out the left pin is", from: 11, value: stand, at: (s, env) => [-s.left * near(s, env.tall), 0], drag: (p, s, env) => -p[0] / near(s, env.tall) },
    { key: "right", min: 250, max: 571, label: "How close in the right pin is", from: 11, value: stand, at: (s, env) => [(1e5 / s.right) * near(s, env.tall), 0], drag: (p, s, env) => (1e5 * near(s, env.tall)) / Math.max(1, p[0]) },
  ],
  strip: [2, 4, 6, 10],
  draw(g, s, { look, px, view, tall }) {
    const cam = camOf(s, tall), { p } = cam, T = rad(90 * s.top), up = Math.cos(T), over = Math.sin(T), [x0, , x1] = view, L = cam.left, R = cam.right, end = [L, R];
    g.flood(look.ground);
    // the floor behind and in front of the picture, which opens as the eye climbs
    if (over > 0.01) {
      const q = (a, b) => { const v = cam.plan(a, b); return [v[0], v[1] * over]; }, eye = [0, cam.f * over], roof = [q(0, 0), q(LONG, 0), q(LONG, WIDE), q(0, WIDE)], inset = (e) => [q(e, e), q(LONG - e, e), q(LONG - e, WIDE - e), q(e, WIDE - e)];
      g.poly(roof.map((v) => [v[0] + 10, v[1] + 12 * over]), { fill: look.shadow, alpha: 0.2 }).poly(roof, { fill: look.paper, stroke: look.edge, width: 1.4 }).poly(inset(0.4), { fill: g.linear(q(0, 6), q(LONG, 6), [[0, shade(look.yellow, 0.05)], [1, look.yellow]]), stroke: look.edge, width: 1 });
      g.line(range(12, (i) => [q(1.4 + i, 0.4), q(1.4 + i, WIDE - 0.4)]), { stroke: shade(look.yellow, -0.4), width: 0.9, alpha: 0.45 });
      g.poly([q(5, 4), q(8, 4), q(8, 6), q(5, 6)], { fill: look.enamel, stroke: look.edge, width: 1.1 }).poly([q(5.25, 4.25), q(7.75, 4.25), q(7.75, 5.75), q(5.25, 5.75)], { fill: mix(look.enamel, look.cyan, 0.5), stroke: look.edge, width: 0.8 }).line([q(6.5, 4.25), q(6.5, 5.75)], { stroke: look.enamel, thick: 4 });
      const a = phase(over, 0.3, 0.9), slide = (1 - a) * 260;
      // the two ways to look, each parallel to a wall
      const go = [phase(s.look, 0, 0.5), phase(s.look, 0.5, 1)]; end.forEach((x, i) => { if (go[i] < 0.01) return; const k = go[i], tip = [x * k, lerp(eye[1] + slide, 0, k)], d = i ? [K * cam.cos, -K * cam.sin] : [-K * cam.sin, -K * cam.cos]; g.line([[0, eye[1] + slide], tip], { stroke: look.cyan, width: 4.5 });
        g.line([[0, 0], [d[0] * (i ? WIDE : LONG) * k, d[1] * over * (i ? WIDE : LONG) * k]], { stroke: look.cyan, width: 5.5 }); });
      if (go[1] > 0.5) { const h = 66, u = [-cam.sin * h, -cam.cos * h], v = [cam.cos * h, -cam.sin * h]; g.line([[eye[0] + u[0], eye[1] + u[1]], [eye[0] + u[0] + v[0], eye[1] + u[1] + v[1]], [eye[0] + v[0], eye[1] + v[1]]], { stroke: look.edge, width: 2, alpha: phase(go[1], 0.5, 1) * phase(over, 0.8, 1) }); }
      const h = [0, eye[1] + slide]; g.shadow([h[0] + 5, h[1] + 8], 34, 30, 0.5); g.with({ at: h, scale: 1.45 }, () => { h[0] = 0; h[1] = 0; g.ellipse(h, 26, 17, { fill: look.enamel, stroke: look.edge, width: 1.2 }).circle(h, 19, { fill: look.yellow, stroke: look.edge, width: 1.3 }).circle(h, 10.6, { fill: look.black }).circle([h[0] - 0.4, h[1] - 0.6], 9, { fill: g.radial(h, 9, [[0, shade(look.yellow, 0.25)], [1, shade(look.yellow, -0.05)]], [h[0] - 3, h[1] - 3]), stroke: look.edge, width: 0.8 }); });
    }
    if (s.line > 0.005) g.line([[lerp(x0 - 5, L - 34, phase(over, 0.5, 1)) * s.line, 0], [lerp(x1 + 5, R + 34, phase(over, 0.5, 1)) * s.line, 0]], { stroke: look.edge, width: 1.4 + 2.4 * over });
    g.with({ scale: [1, Math.max(0.004, up)], alpha: 1 - phase(over, 0.985, 1) }, () => {
      const top = [0, 0, HIGH * s.edge], base = [0, 0, 0]; if (s.walls > 0.002) building(g, look, cam, s, px);
      // strings: cyan thread from the corner out to the pins
      if (s.strings > 0.005) for (const z of [HIGH, 0]) for (const x of end) { const a = p([0, 0, z]), k = phase(s.strings, z ? 0 : 0.3, z ? 0.7 : 1); if (k > 0) g.line([a, [lerp(a[0], x, k), lerp(a[1], 0, k)]], { stroke: look.edge, thick: Math.max(3, 2.2 * px), alpha: 0.35 }).line([a, [lerp(a[0], x, k), lerp(a[1], 0, k)]], { stroke: look.cyan, thick: Math.max(2, 1.6 * px) }); }
      if (s.aim > 0.01) [3.99, 6, 6.49, 8.1, 3.42, 8.5].forEach((z, i) => { for (const x of end) { const a = p([0, 0, z]), k = phase(s.aim, 0.3 + i * 0.06, 0.65 + i * 0.06); if (k > 0) g.line([a, [lerp(a[0], x, k), lerp(a[1], 0, k)]], { stroke: look.cyan, thick: 1.5 }); } });
      const rod = 1 - phase(s.ink, 0.05, 0.45); if (rod > 0.01) { const a = p(base), b = p(top), w = 8 * rod; g.line([a, b], { stroke: look.edge, thick: w + 2.4 * rod, cap: "butt" }).line([a, b], { stroke: look.brass, thick: w, cap: "butt" }).line([[a[0] - w * 0.22, a[1]], [b[0] - w * 0.22, b[1]]], { stroke: shade(look.brass, 0.5), thick: w * 0.24 }).line([[a[0] + w * 0.36, a[1]], [b[0] + w * 0.36, b[1]]], { stroke: shade(look.brass, -0.35), thick: w * 0.26 }); }
    });
    // the red ball marks the near corner, in both views
    const z = HIGH * s.edge + 0.5 + 0.17 * phase(s.ink, 0.2, 0.6), c = p([0, 0, z]), on = phase(s.ink, 0.1, 0.55), e = 0.4 * on, tip = p([-e, -e, HIGH * s.edge]), b = [lerp(c[0], tip[0], on), lerp(c[1], tip[1] - 29, on) * up], foot = phase(s.ink, 0.2, 0.6) * up; // once the roof is on, it stands on the peak of the eaves
    if (foot > 0.05) { const y = tip[1], down = (q, side) => { const fall = Math.abs((q[1] - y) / (q[0] - tip[0] || 1e-6)), w = Math.min(12, 15 / fall); return [side * w, y + w * fall]; }; g.poly([down(p([LONG, -e, HIGH]), -1), [0, y], down(p([-e, WIDE, HIGH]), 1), [7, y - 9 * foot], [-7, y - 9 * foot]].map((q) => [q[0] + tip[0], q[1] * up]), { fill: g.linear([tip[0] - 9, 0], [tip[0] + 9, 0], [[0, shade(look.brass, 0.1)], [0.3, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.1 }); }
    dot(g, look, b, 24, { shadow: 0 });
    const far = 1 - over; for (const [i, x] of end.entries()) { const k = phase(s.pins, i * 0.08, 0.44 + i * 0.08); if (far > 0.03) pin(g, look, x, k, px); else g.circle([x, 0], 12, { fill: look.brass, stroke: look.edge, width: 1.2 }); }
  },
  notes: {
    answer: "Draw the nearest corner as an upright line. Draw the horizon at the height of your eyes and mark two vanishing points on it, one on each side. Lines from the top and bottom of the corner to those points give the edges of the two walls. Every other level edge on a wall aims at that wall's point. Those two points give two-point perspective its name.",
    meet: [["Comic books", "City panels are full of corners, and one point often lies far outside the frame. Artists tape extra paper to the board, or stick a pin in the desk and swing a ruler from it."], ["House listings", "A wide lens held close to a corner pulls both points in, which is why a small kitchen can look like a ballroom."], ["Looking up", "Tilt your head back at a tower and the upright edges start to close in as well. That takes a third point, high in the sky."], ["Building games", "Many show blocks with parallel edges that never meet. That view has no vanishing points at all, so far blocks stay as big as near ones."]],
    number: ["90°", "The angle between your two lines of sight, one to each point, when the building has a square corner. It holds wherever you stand and however the building is turned."],
    wrong: ["You can put the two points wherever they fit on the paper.", "You can, but each choice puts the viewer somewhere. Points crowded close together mean an eye right up against the building, and the picture looks stretched from anywhere else."],
    about: { name: "Perspective (graphical)", wiki: "https://en.wikipedia.org/wiki/Perspective_(graphical)" }, see: ["design/vanishing-point", "photography/perspective-compression", "cinema/forced-perspective"],
  },
};
