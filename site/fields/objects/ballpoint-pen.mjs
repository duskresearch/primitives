import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, phase, polar, rad, range, smooth, through, unlerp, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { pen, roundStops } from "./parts.mjs";

// 15 units to the millimeter, like the field's pen. The ball is 1 mm across. x runs along the line being drawn.
const R = 7.5, ONCE = TAU * R, SINK = 0.35, FILM = 0.36, LIPA = 24, MOUTH = -31;
/** Handwriting: loops of three heights that end on a straight stroke at x = 0. */
const HIGH = [1, 0.46, 0.46, 1, 0.46, 1, 0.46, 0.46, 0.46], P = 92, X0 = -HIGH.length * P - 70;
const SCRIPT = [...range(HIGH.length * 40, (i) => { const n = Math.floor(i / 40), a = ((i % 40) / 40) * TAU, h = 150 * HIGH[n], y = (h / 2) * (1 - Math.cos(a)), A = 21 + 12 * HIGH[n]; return [X0 + P * (n + a / TAU) + A * Math.sin(a) + y * 0.32, y]; }), ...range(8, (i) => [-70 + i * 10, 0])];
const tipAt = (s) => (s.w < 1 ? upto(SCRIPT, Math.max(0.01, s.w)).at(-1) : [s.x, 0]);

// The brass socket, cut down the middle, measured from the center of the ball. One side runs through a groove that lets ink past, the other shows the seat the ball rests on.
const at = (r, deg) => polar(r, rad(deg)), OUTER = [[14.9 + 2, MOUTH - 10], [14.9, MOUTH], ...through([[9.45, 0.4], [9.2, 1.8], [8.98, 2.72], [8.5, 3.32], [7.95, 3.44], [7.4, 3.32]], 7)];
/** One wall of the socket from the lip inward: close to the ball at the lip, then at distance r1 from the middle, then a rounded corner into the ink channel. */
const wallOf = (r1, a0, a1, end, corner) => [...range(34, (i) => { const a = lerp(LIPA, end, i / 33); return at(lerp(8.02, r1, smooth(clamp(unlerp(a0, a1, a)))), a); }), ...through([at(r1, end), ...corner, [4.3, corner.at(-1)[1] - 0.8]], 6).slice(1), [4.3, MOUTH - 10]];
const GROOVE = wallOf(9, 2, -32, -56, [[4.72, -7.8], [4.45, -8.4], [4.32, -9.2]]);
const SEAT = wallOf(7.56, -4, -30, -53, [[4.42, -6.25], [4.33, -6.7]]).map(([x, y]) => [-x, y]);
const TIP = [[-30, MOUTH], [30, MOUTH], [30, 14], [-30, 14]]; // the part of the tip outside the pen
const LEFT = OUTER.map(([x, y]) => [-x, y]);
const REST = ONCE * 1.62, UP = 7.5, CY = -R - UP; // where the pen stops, how far it is lifted there, and the height of the ball's center then
/** On the last screen the paper slips back under the pen while the pen moves on, so three turns fit beside a large ball. */
const slip = (s, env) => s.follow * (env.tall ? 0.68 : 0.5);

function pad(g, w, look, sp) {
  const X = [-3200, 3400], Y = [-1300, 430], q = (x, y, z = 0) => w.p([x, y, z]);
  g.poly([[X[0], Y[1]], [X[1], Y[1]], [X[1], Y[0]], [X[0], Y[0]]].map(([x, y]) => q(x, y)), { fill: look.cream });
  g.poly([q(X[0], Y[0]), q(X[1], Y[0]), q(X[1], Y[0], -420), q(X[0], Y[0], -420)], { fill: look.cream });
  if (sp > 0.02) {
    g.line(range(15, (i) => [q(X[0], 320 - i * 160), q(X[1], 320 - i * 160)]).filter((l, i) => 320 - i * 160 > Y[0]), { stroke: look.water, width: 1.5, alpha: clamp(sp * 5) });
    g.line([q(X[0], Y[1]), q(X[1], Y[1])], { stroke: look.edge, width: 1.4 });
    // the top of the pad is bound with a strip of plum cloth
    g.poly([q(X[0], Y[1]), q(X[1], Y[1]), q(X[1], Y[1] - 46), q(X[0], Y[1] - 46)], { fill: look.plum, stroke: look.edge, width: 1 });
  }
  const near = clamp((1.5 / g.px - 3) / 8) * clamp(1 - sp * 8); // sheets a tenth of a millimeter thick, and the fibers in them
  if (near > 0) {
    const [x0, , x1] = g.view ?? [-60, 0, 200];
    for (let i = 1; i < 6; i++) g.line([[X[0], i * 1.5], [X[1], i * 1.5]], { stroke: look.edge, width: 1, alpha: near * 0.42 * (1 - i / 6) });
    for (let i = 0; i < 700; i++) { const x = -60 + i * 0.42, l = Math.floor(hash(i, 2) * 4), y = l * 1.5 + 0.3 + hash(i, 3) * 0.9, a = (hash(i, 4) - 0.5) * 0.5, L = 0.5 + hash(i, 5) * 1.3; g.line([[x, y], [x + L * 0.5, y + a * 0.3], [x + L, y + a]], { stroke: shade(look.cork, -0.25), width: 0.8, alpha: near * 0.5 * (1 - l / 4.5) }); }
  }
  if (sp < 0.3) g.line([q(X[0], 0), q(X[1], 0)], { stroke: mix(look.cream, look.cork, 0.75), width: 1.2, alpha: clamp(1 - sp * 6) }); // bare paper has a pale edge, so a gap in the ink shows
}
/** How deep the ink lies in the paper: it follows the ball up out of the dent it presses. */
const lie = (x, tipX, lift = 0) => lerp(Math.max(0.02, SINK + FILM / 2 - (tipX - x) ** 2 / (2 * R)), 0.02, clamp(lift));
/** Everything the pen has written so far, seen from above and edge on. Once every turn the pale spot leaves a gap. */
function written(g, look, s, sp) {
  const ink = look.ink, tip = tipAt(s), gaps = range(4, (k) => k * ONCE).filter((x) => x <= tip[0] + 1.2);
  if (sp > 0.015) g.with({ scale: [1, sp] }, () => { const pts = s.w < 1 ? upto(SCRIPT, Math.max(0.01, s.w)) : [...SCRIPT, [Math.max(0.1, s.x), 0]]; g.line(pts.map(([x, y]) => [x, -y]), { stroke: ink, thick: 6.4, cap: "round", join: "round" }); });
  if (sp < 0.3 && s.w > 0.99) {
    const a = clamp(1 - sp * 5), cuts = [-900, ...gaps.flatMap((x) => [x - 0.95, x + 0.95]), tip[0]]; for (let i = 0; i < cuts.length - 1; i += 2) if (cuts[i + 1] > cuts[i]) g.line([[cuts[i], lie(cuts[i], tip[0], s.lift)], ...range(25, (j) => tip[0] - 3 + j / 8).filter((x) => x > cuts[i] && x < cuts[i + 1]).map((x) => [x, lie(x, tip[0], s.lift)]), [cuts[i + 1], lie(cuts[i + 1], tip[0], s.lift)]], { stroke: ink, thick: Math.max(FILM, 3.4 * g.px), cap: "round", alpha: a });
  }
}
const flecks = (tipX) => range(130, (i) => -40 + i * 1.7 + hash(i, 8) * 0.8); // where on the paper each fleck in the ink will end up

function ball(g, look, c, s, lean, tall) {
  const b = look.blue, roll = s.x / R, a0 = rad(LIPA + lean), front = [a0 - 0.9, TAU / 4], X = s.x;
  g.circle(c, R, { fill: g.radial(c, R, [[0, shade(b, 0.62)], [0.22, shade(b, 0.24)], [0.6, b], [1, shade(b, -0.5)]], [c[0] - R * 0.42, c[1] - R * 0.46]) });
  g.with({ clip: `M${c[0] - R},${c[1]}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0` }, () => {
    for (let i = 0; i < 46; i++) { const r = R * Math.sqrt(hash(i, 1)) * 0.94, p = polar(r, hash(i, 2) * TAU + roll, c), k = Math.sqrt(1 - (r / R) ** 2), z = 0.09 + 0.2 * hash(i, 3) ** 2; g.ellipse(p, z * (0.35 + 0.65 * k), z, { fill: hash(i, 4) > 0.5 ? shade(b, 0.5) : shade(b, -0.6), alpha: 0.75 }, hash(i, 2) * TAU + roll); }
    const p = polar(R * 0.86, TAU / 4 + roll, c); g.ellipse(p, 0.75, 1.15, { fill: look.cream, stroke: shade(b, -0.6), width: 1.1 }, TAU / 4 + roll);
  });
  const back = (r) => range(25, (i) => polar(r(Math.sin((Math.PI * i) / 24)), rad(lerp(98, 166, i / 24)), c)); g.poly([...back(() => R * 0.975), ...back((k) => R * (0.975 - 0.05 * k)).reverse()], { fill: shade(b, 0.45), alpha: 0.42 }); // light thrown back by the paper
  g.circle(c, R, { stroke: look.edge, width: Math.min(1.6, 0.35 / g.px) });
  // the ink on the ball: a coat on the way down to the paper, almost none on the way back up
  g.arc(c, R + FILM / 2, front[0], front[1], { stroke: look.ink, thick: FILM, cap: "round" }).arc(c, R + 0.05, TAU / 4, rad(180 - LIPA + lean + 6), { stroke: look.ink, thick: 0.1, alpha: 0.7 });
  const fine = tall ? 0.05 : 0.031; if (g.px < fine) { const k = clamp((fine - g.px) / 0.006), f = mix(look.ink, look.cream, 0.62); for (const x of flecks()) { if (Math.abs(x - Math.round(x / ONCE) * ONCE) < 1.3) continue; const a = (x - X) / R; if (x <= X && s.lift < 0.1) { if (X - x < 60) g.ellipse([x, lie(x, X)], 0.2, 0.075, { fill: f, alpha: k }); } else if (x > X && a < 2.2) g.ellipse(polar(R + FILM / 2, TAU / 4 - a, c), 0.2, 0.08, { fill: f, alpha: k }, -a); } }
}
function socket(g, look, { shell }) {
  const m = look.brass;
  for (const h of [[...OUTER, ...GROOVE], [...LEFT, ...SEAT]]) g.poly(h, { fill: shade(m, 0.12) }).hatch(h, { stroke: shade(m, -0.5), gap: 1.15, width: 0.9, alpha: 0.55, slope: h[0][0] > 0 ? Math.PI / 4 : -Math.PI / 4 }).poly(h, { stroke: look.edge, width: 1.5, join: "round" });
  // above the cut the tip is whole
  const brim = range(17, (i) => [lerp(14.9, -14.9, i / 16), MOUTH + 0.2 + 2.6 * Math.sin((Math.PI * i) / 16)]); g.poly([[-14.9, MOUTH - 1], [14.9, MOUTH - 1], ...brim], { fill: g.linear([-14.9, 0], [14.9, 0], roundStops(m)) }).line(brim, { stroke: look.edge, width: 1.3 });
  if (shell < 1) { const y = -60 * shell, o = [...OUTER, [4, 3.75], [0, 3.85], [-4, 3.75], ...[...LEFT].reverse()].map(([a, b]) => [a, b + y]); g.with({ clip: [[-30, MOUTH], [30, MOUTH], [30, 12], [-30, 12]] }, () => g.poly(o, { fill: g.linear([-14, 0], [14, 0], roundStops(m)), stroke: look.edge, width: 1.4 }).line([[-12.1 + y * 0, -14 + y], [0, -12.6 + y], [12.1, -14 + y]], { stroke: shade(m, -0.4), width: 1 })); }
}

/** A human hair, 0.07 mm across and drawn to the same scale as the pen. Its cut end is held against the gap, and it is twice as wide. */
function hair(g, look, c, k, far) {
  const W = 1.05, col = mix(look.hand, look.cork, 0.12), pts = through([[-6.98, 4.06], [-6.62, 4.95], [-6.7, 6], [-7.9, 7.3], [-10.6, 8.4], [-15, 9.1], [-24, 9.7], [-60, 10.4]], 12);
  g.with({ at: [c[0] - far * (1 - smooth(k)) ** 1.2, c[1] + 1.6 * Math.sin(Math.PI * k)] }, () => {
    const n = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), by = (d) => pts.map((p, i) => [p[0] + n[i][0] * d, p[1] + n[i][1] * d]);
    g.poly([...by(-W / 2), ...by(W / 2).reverse()], { fill: col, stroke: look.edge, width: 1.4 });
    g.line(by(-W * 0.3), { stroke: shade(col, -0.35), thick: W * 0.3, alpha: 0.55, cap: "butt" }).line(by(W * 0.2), { stroke: shade(col, 0.5), thick: W * 0.13, alpha: 0.8, cap: "butt" });
    // it is covered in tiny scales, like roof tiles
    let run = 0; for (let i = 1; i < 72; i++) { run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (run < 0.4) continue; run = 0; const q = (d, f) => [pts[i][0] + n[i][0] * d * W + n[i][1] * f, pts[i][1] + n[i][1] * d * W - n[i][0] * f]; g.line(through([q(-0.5, 0), q(-0.2, 0.16 + 0.08 * hash(i, 5)), q(0.18, 0.1), q(0.5, 0.2 * hash(i, 6))], 4), { stroke: shade(col, -0.5), width: 1, alpha: 0.6 }); }
    const turned = Math.atan2(n[0][1], n[0][0]); g.ellipse(pts[0], W / 2, 0.2, { fill: shade(col, 0.42), stroke: look.edge, width: 1.3 }, turned).ellipse(pts[0], W * 0.13, 0.06, { fill: shade(col, -0.45) }, turned);
    g.label("a hair", [-8.1, 5.75], { anchor: "end", size: 17, alpha: phase(k, 0.8, 1) });
  });
}

export default {
  ask: "What stops the ink in a ballpoint pen from leaking out?",
  opening: { pitch: 0, lean: 18, w: 1, x: 0, lift: 0, shell: 1, cut: 0, turnk: 0, level: 0.74, off: 0, pin: 0, hair: 0, follow: 0 },
  frame: [-24, -22, 48, 32], tall: [-15, -27, 30, 38],
  title: { set: { pitch: 34, lean: 30, w: 0.86, shell: 0 }, frame: [-690, -330, 900, 560], tall: [-480, -430, 600, 700], at: "bl", on: "cream" },
  beats: [
    { say: "A pen runs across the page and leaves a line behind it. The ink comes out around a tiny ball.", at: "bl", on: "cream", set: { pitch: 26, lean: 26, shell: 0 }, frame: [-330, -170, 480, 300], tall: [-170, -230, 270, 340] },
    { say: "Cut the tip in half. A metal ball, one millimeter wide, sits loose in a brass socket. Behind it is a tube full of ink.", at: "bl", on: "cream", set: {}, frame: [-26, -23, 52, 29], tall: [-14, -44, 28, 50] },
    { say: "Drag the pen, and the paper grips the ball and rolls it like a wheel. The pale spot is dry. Once in every turn it leaves a gap in the line.", at: "bl", on: "cream", set: { x: ONCE, turnk: 1 }, frame: [-11, -29, 76, 38], tall: [-5, -86, 62, 100] },
    { say: "Behind the ball, ink sticks to it. The ball carries a thin coat around and rolls it onto the paper.", at: "l", on: "cream", set: { x: REST }, frame: [REST - 9.5, -14.4, 20, 17.4], tall: [REST - 4, -15, 12.5, 18] },
    { say: "Lift the pen, and the ink stops with the ball.", size: "l", at: "r", on: "cream", set: { x: REST, lift: UP, lean: 0, cut: 620, pin: 1 }, frame: [REST - 15, -26, 30, 31], tall: [REST - 12, -40, 24, 46] },
    { say: "The gap around the ball is thinner than a hair, and the ink is as thick as honey. It cannot run out.", at: "l", set: { x: REST, lift: UP, lean: 0, cut: 620, hair: 1 }, frame: [REST - 13, CY - 6, 13.5, 13.2], tall: [REST - 11.6, CY - 9.5, 11.6, 19] },
    { say: "The ball sits in the tip like a cork. Rolling, it carries ink out on its skin. Standing still, it keeps the rest in.", at: "l", on: "cream", set: { pitch: 16, lean: 24, x: REST, cut: 620, off: 1, pin: 1 }, frame: [REST - 480, -640, 960, 1280], tall: [REST - 290, -700, 800, 1400] },
  ],
  play: { say: "Drag the pen, and stop it with the dry spot on the paper. Each time the spot lands there, it leaves a gap in the line.", at: "bl", on: "cream", set: { x: REST, pitch: 0, lean: 18, cut: 620, off: 0, pin: 0, follow: 1 }, frame: [-13, -31, 86, 43], tall: [-9, -84, 58, 100] },
  handles: [{ key: "x", min: 2, max: ONCE * 2.62, from: 8, label: "How far the pen has moved", value: (s) => `${(s.x / 15).toFixed(1)} millimeters of line, ${(s.x / ONCE).toFixed(1)} turns of the ball`,
    at: (s, env) => [s.x * (1 - slip(s, env)) + Math.sin(rad(s.lean)) * 21, -R - Math.cos(rad(s.lean)) * 21], drag: (p, s, env) => clamp((p[0] - Math.sin(rad(s.lean)) * 21) / (1 - slip(s, env)), 2, ONCE * 2.62) }],
  draw(g, s, env) {
    const { look } = env, w = space(g, { yaw: 0, pitch: s.pitch }), sp = Math.sin(rad(s.pitch)), tip = tipAt(s), page = w.p([tip[0], tip[1], 0]), c = [page[0], page[1] - R + SINK * clamp(1 - s.lift) - s.lift];
    // while the camera pulls back, the tip glides from the middle of the screen to a point below it
    const v = env.view, side = (env.tall ? 0 : s.pin * (v[0] + lerp(0.34, 0.66, s.off) * (v[2] - v[0]) - tip[0])) - slip(s, env) * s.x;
    g.with({ at: [side, s.off * (env.tall ? 0.2 : 0.34) * (env.view[3] - env.view[1])] }, () => {
    pad(g, w, look, sp);
    // the pen's shadow lies on the paper and meets the tip
    if (sp > 0.03) { const d = [0.94, 0.42 * sp + 0.06], n = [-0.34, 0.94]; g.poly([[1, 0], [34, 8], [120, 80], [1500, 84], [1500, -84], [120, -80], [34, -14]].map(([u, v]) => [page[0] + d[0] * u + n[0] * v * sp * 0.8, page[1] + d[1] * u + n[1] * v * sp * 0.8]), { fill: shade(look.cream, -0.17), alpha: clamp(sp * 4) }); }
    written(g, look, s, sp);
    g.with({ at: c, rot: rad(s.lean) }, () => {
      g.with({ at: [0, -31] }, () => pen(g, s.cut < 200 ? { ...look, steel: shade(look.mint, -0.3) } : look, { out: 1, button: 0.4, cut: s.cut, spring: look.steel, ink: look.ink, level: s.level }));
      g.with({ clip: TIP.map(([x, y]) => [x, Math.max(y, MOUTH + 1)]) }, () => g.poly([...GROOVE, ...[...SEAT].reverse()], { fill: g.linear([-4.3, 0], [4.3, 0], [[0, shade(look.ink, 0.05)], [0.3, shade(look.ink, 0.2)], [0.62, shade(look.ink, 0.07)], [1, shade(look.ink, 0.04)]]) }));
    });
    ball(g, look, c, s, s.lean, env.tall);
    g.with({ at: c, rot: rad(s.lean) }, () => g.with({ clip: TIP }, () => socket(g, look, s)));
    if (s.turnk > 0.01) g.with({ alpha: phase(s.turnk, 0.4, 1) }, () => g.dim([0, 1.4], [ONCE, 1.4], "one turn, 3.1 mm", { off: 3, size: 17 }));
    if (s.hair > 0.01) hair(g, look, c, s.hair, Math.max(52, 1.5 * (v[2] - v[0])));
    });
  },
  notes: {
    answer: "A small metal ball blocks the end of the tube. The gap around it is thinner than a hair and the ink is as thick as honey, so almost nothing leaks past. When you write, the paper rolls the ball. It carries a thin coat of ink from the tube around to the paper, and closes the way again when you stop.",
    meet: [
      ["The number on the pen", "A pen marked 1.0 has a ball one millimeter wide. Its line is narrower than that, about 0.4 millimeters, because only the bottom of the ball touches the paper."],
      ["A pen that skips", "A dry spot on the ball leaves a gap at every turn. Scribble for a while, and the ball picks up a fresh coat of ink."],
      ["Writing on a wall", "Hold the page overhead and the line soon fades. Gravity has to keep the ink resting on the back of the ball."],
      ["The hole in the side", "Many clear pens have a tiny hole in the barrel. It lets air in, so the ink can move down as it is used."],
    ],
    number: ["318", "Turns the one-millimeter ball makes to draw one meter of line. Its edge measures 3.14 millimeters around."],
    wrong: ["Ink flows out of the tip like water from a tap.", "Ink only leaves on the surface of the ball. If the ball doesn't roll, the pen doesn't write."],
    about: { name: "Ballpoint pen", wiki: "https://en.wikipedia.org/wiki/Ballpoint_pen" }, see: ["mechanics/bearing", "wheels/contact-patch"],
  },
};
