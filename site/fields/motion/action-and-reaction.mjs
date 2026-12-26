import { TAU, add, clamp, lerp, part, perp, phase, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { FRONT, cart, figure, floor, force, spring } from "./parts.mjs";

// Centimeters. Two figures 170 cm tall on two carts. Each figure weighs 60 kg and each cart 10 kg. One pushes with 150 newtons until her arms are straight.
const PUSH = 150, OWN = 70, SLAB = 20, STROKE = 34, S = 3.2, LONG = 24 * S, TOP = S * (2.6 * 1.25 + 2.6), GAP = 1.6, STAND = 15, K = 1.7, HIT = 122, LEAN = 12, PER = 0.3;
const HOME = (LONG + GAP) / 2, SPRING = 30, EASE = 18, IN = [0.99, -0.13]; // where each cart starts, the length of the squeezed spring, how far it opens when nothing presses, and the way into his back
const deg = (r) => (r * 180) / Math.PI, rad = (d) => (d * Math.PI) / 180, C = Math.cos(rad(FRONT.pitch));
/** How far each cart has rolled t seconds into the push: a steady push while the hands touch, then a steady speed. */
function roll(t, slabs) {
  const a = (PUSH / OWN) * 100, b = (PUSH / (OWN + SLAB * slabs)) * 100, end = Math.sqrt((2 * STROKE) / (a + b)), far = (q) => (t < end ? (q * t * t) / 2 : (q * end * end) / 2 + q * end * (t - end));
  return { end, her: -far(a), him: far(b) };
}
/** Two bones from a joint to a point dx ahead and dz up. bow 1 drops the elbow, -1 brings the knee forward. */
function reach(dx, dz, l1, l2, bow = 1) {
  const d = clamp(Math.hypot(dx, dz), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01), way = Math.atan2(dx, -dz), first = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), inner = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  return { swing: deg(way - bow * first), bend: 180 - deg(inner) };
}
const THIGH = 22.5 * K, SHIN = 21.2 * K, leg = (dx, dz, foot = 0) => ({ ...reach(dx, dz, THIGH, SHIN, -1), out: 2, foot });
const STEP = 55, X2 = 560, LONGCART = 300, START = -115;
/** Walking: n steps along the long cart, which weighs as much as she does, then onto the floor. The standing foot never slides. */
function walk(n) {
  const i = Math.floor(n), u = n - i, onCart = Math.min(n, 5), x = X2 + START + (STEP / 2) * onCart + STEP * Math.max(0, n - 5), cartAt = X2 - (STEP / 2) * n;
  const z = n >= 5 ? 0 : n < 4 ? TOP : TOP * (1 - phase(u, 0.35, 1)), under = n >= 4 && n < 5 ? TOP - z : 0, H = 68.2 + 4.2 * Math.sin(Math.PI * u);
  const f = 25 * phase(u, 0.6, 1), h = 25 * (1 - phase(u, 0, 0.6)), lift = (a) => 10 * K * Math.sin(rad(a)), slip = (a) => 10 * K * (1 - Math.cos(rad(a)));
  const stand = STEP / 2 - STEP * u + slip(f), swing = lerp(-STEP / 2 + slip(25), STEP / 2, smooth(u)), extra = 9 * Math.sin(Math.PI * u) + (n >= 4 && n < 5 ? under * (1 - phase(u, 0.6, 1)) : 0);
  const a = leg(stand, -(H - lift(f) - under), f), b = leg(swing, -(H - lift(h) - extra), h), arm = 24 * Math.cos(Math.PI * u) * (i % 2 ? 1 : -1);
  return { x, z, cartAt, foot: x + stand, up: Math.min(under, extra), pose: { legL: i % 2 ? b : a, legR: i % 2 ? a : b, armL: { swing: 4 + arm, bend: 16 }, armR: { swing: 4 - arm, bend: 16 }, lean: 4 } };
}

const TALL = [-86, -262, 172, 290];
export default {
  ask: "When you push something, why does it push you back?",
  live: true, still: 0, thumb: 1, strip: [1, 3, 5, 8],
  opening: { t: 0, show: 0, own: 0, spring: 0, close: 0, slabs: 0, marks: 0, steps: 0, kick: 0, away: 0 },
  frame: [-150, -216, 300, 232], tall: TALL,
  title: { set: {}, frame: [-112, -222, 150, 178], tall: [-78, -226, 156, 226], at: "l" },
  beats: [
    { say: "The blue figure leans in and pushes. The other one only stands there.", at: "r", set: { t: 0.2 }, frame: [-105, -216, 210, 236], tall: TALL },
    { say: "Both of them\nroll away.", size: "l", at: "c", set: { t: 1, marks: 1 }, frame: [-162, -210, 324, 226], tall: [-134, -280, 268, 310] },
    { say: "Stop in the middle of the push. Where her hands meet his back there are two pushes, one on him and one on her. They are the same size.", at: "l", set: { t: 0.2, show: 1 }, frame: [-42, -190, 112, 92], tall: [-34, -194, 102, 122] },
    { say: "Put a spring between them. The harder she squeezes it, the harder it pushes out, and always at both ends.", at: "r", set: { t: 0.2, show: 1, spring: 1 }, frame: [-54, -188, 134, 92], tall: [-46, -196, 124, 124] },
    { say: "Hands and backs are a little springy too. Both get squeezed where they touch, so both push out. The squeeze is hardest where the rings crowd together.", at: "tl", set: { t: 0.2, close: 1 }, frame: [-11.2, -153, 54, 34], tall: [-8, -161, 40, 52], room: [0, 0, 1, 1] },
    { say: "The two pushes don't cancel out, because they act on different bodies. One sends him to the right. The other sends her to the left.", at: "r", set: { t: 0.2, show: 1, own: 1 }, frame: [-96, -210, 192, 230], tall: [-92, -262, 184, 290] },
    { say: "Load 140 kilograms onto his cart. The pushes are still equal, but he now has three times as much to move. He gets a third of her speed.", at: "tr", set: { t: 1, marks: 1, slabs: 7 }, frame: [-176, -212, 300, 232], tall: [-150, -232, 264, 272] },
    { say: "Put her on one long cart and she can walk. Each foot pushes the cart back, and the cart pushes the foot forward. The cart rolls left while she goes right.", at: "l", set: { steps: 2.86 }, frame: [440, -212, 176, 238], tall: [428, -268, 192, 306] },
    { say: "Off the cart, foot and ground squeeze each other, and both push out. The ground sends her forward. The whole Earth goes the other way, but it is far too heavy for anyone to see it move.", at: "r", set: { steps: 6.9, kick: 1 }, frame: [630, -58, 112, 76], tall: [636, -92, 92, 118] },
  ],
  play: { say: "Stack weights on his cart and push. Try to make him stand still. The chalk marks are a quarter of a second apart.", at: "tr", set: { t: 0, slabs: 3, marks: 1, show: 1, own: 1, kick: 0, away: 1 }, frame: [-166, -210, 332, 230], tall: [-117, -262, 234, 344] },
  buttons: [{ name: "push", label: "Push", from: 10, lasts: 1.2 }],
  handles: [{ key: "slabs", min: 0, max: 12, step: 1, glide: true, label: "Weights on his cart, 20 kilograms each", from: 10, value: (s) => { const n = Math.round(s.slabs), k = ((OWN + SLAB * n) / OWN).toFixed(1).replace(".0", ""); return n ? `${SLAB * n} kilograms on his cart, so she rolls away ${k} times as fast as he does` : "No weights, so both roll away equally fast"; }, at: (s, env) => [now(s, env).xb + 21, -TOP - s.slabs * 3.2 * C - 5], drag: (p) => (-p[1] - TOP - 5) / (3.2 * C) }],
  draw(g, s, env) {
    const { look } = env, { t, end, xa, xb, apart, press } = now(s, env), [vx0, , vx1] = env.view, sees = (x, r) => x + r > vx0 && x - r < vx1, blue = mix(look.sea, look.cream, 0.12), slate = mix(look.night, look.sea, 0.3);
    floor(g, look);
    if (s.marks > 0 && (sees(xa, 160) || sees(xb, 160))) chalk(g, look, s, t);
    const wagon = (x, x0, long, color) => { if (sees(x, long / 2 + 5)) g.with({ at: [x, 0], scale: S }, () => cart(g, look, { at: [0, 0], x: (x - x0) / S, long: long / S, color })); };
    wagon(xa, -HOME, LONG, slate); wagon(xb, HOME, LONG, slate);
    if (sees(xa, 90) || sees(xb, 90)) {
      const w = space(g, { ...FRONT, at: [0, -TOP] }), A = xa + STAND, B = xb - STAND, let_go = phase(t - end, 0.02, 0.8), tip = 1.5 * phase(t, 0, 0.3) * (1 - let_go), back = B - 13.15 + 37 * Math.sin(rad(tip)), squeeze = (SPRING + EASE * (1 - press)) * apart;
      const near = env.view[2] - env.view[0] < 200 ? 48 : 30, front = leg(24, -67), rear = leg(-22, -67), H = 68.4 + 6.4 + 1.9 * K, tilt = lerp(LEAN, 2, let_go), goal = back - squeeze - A;
      const hold = goal - Math.max(0, xb - xa - 2 * HOME - STROKE - SPRING * apart), cosO = Math.cos(rad(10)), arm = reach(hold - 27.5 * K * Math.sin(rad(LEAN)), HIT - (H + K + 27.5 * K * Math.cos(rad(LEAN))), 16.5 * K * cosO, 23.5 * K * cosO), rest = { swing: 6, bend: 14 };
      const armA = { swing: lerp(arm.swing, rest.swing, let_go), bend: lerp(arm.bend, rest.bend, let_go), out: lerp(-10, 6, let_go) };
      const her = figure(w, look, { at: [A, 0, 0], lean: tilt, nod: 4, color: blue, armL: armA, armR: armA, legL: front, legR: rear, layer: 1, n: near });
      figure(w, look, { at: [B, 0, 0], lean: tip, armL: { swing: 3, bend: 10 }, armR: { swing: -2, bend: 12 }, legL: { swing: 3, bend: 3 }, legR: { swing: -3, bend: 3 }, layer: 1, n: near });
      for (let i = 0; i < Math.ceil(s.slabs); i++) { const k = clamp(s.slabs - i), z = i * 3.2 + (1 - smooth(k)) * 320; w.box({ at: [xb + 21, 0, z], size: [32, 23, 3.2], color: i % 2 ? shade(look.brass, -0.08) : look.brass, layer: 2 + i * 0.01 }); }
      if (s.spring > 0.01) { const z = HIT + 150 * (1 - phase(s.spring, 0.42, 1)), x0 = back - squeeze, x1 = back; for (const x of [x0 - 0.6, x1 - 2]) w.cylinder({ at: [x, 0, z], axis: "x", r: 10.5, h: 2.6, color: look.wood, layer: 3, n: 44 }); spring(w, look, { from: [x0 + 2, 0, z], to: [x1 - 2, 0, z], r: 7, turns: 7, wire: 1, color: look.brass, layer: 3 }); }
      // the squeeze: circles of equal strain all pass through the spot that is pressed, in his back and in her hand alike
      const D = 23 * press * phase(s.close, 0.72, 1), low = (HIT_Y(her, armA) * -Math.sin(rad(FRONT.pitch))), spot = [back + 0.13 * low, -TOP - HIT * C + low], pad = add(spot, [0.21, 1.6]), rings = (way) => { for (let i = 1; i <= 9; i++) { const q = D / i / 2, c = add(pad, way, q); if (i > 2) g.circle(c, q, { fill: look.marble, alpha: 0.012 * i }); g.circle(c, q, { stroke: shade(look.marble, -0.12), width: 1.3, alpha: 0.8 }); } };
      if (D > 0.2) w.paint([back + 4, -14, HIT], () => rings(IN), { layer: 1 });
      w.done();
      hand(g, look, w, her.right, armA, blue, add(spot, [-squeeze - 0.6 * apart, 0]), 0.9 * (1 - phase(t - end, 0, 0.06)), D > 0.2 ? rings : null);
      if (s.slabs > 0.5) for (let i = 0; i < Math.floor(s.slabs + 0.001); i++) g.type("20 kg", [xb + 21, -TOP - (i * 3.2 + 0.75) * C + 11.5 * Math.sin(rad(FRONT.pitch))], 2.3, { fill: shade(look.brass, -0.62), anchor: "middle", weight: 600 });
      // the two pushes, as long as they are strong. First where they touch, then each on the body it moves
      const on = s.show * (1 - part(t, end, end + 0.08)) * part(t, 0, 0.08) * Math.max(1 - part(s.spring, 0, 0.2), part(s.spring, 0.88, 1)) * (1 - part(s.close, 0.1, 0.45)), y = -TOP - lerp(130, 118, s.own) * C;
      if (on > 0.01) { const push = { size: PUSH * press * on, per: PER, thick: lerp(3.4, 5, s.own), y }; force(g, look, { ...push, at: [lerp(back + 1, B + 14, s.own), y], dir: [1, 0] }); force(g, look, { ...push, at: [lerp(back - squeeze - 1, A - 6, s.own), y], dir: [-1, 0] }); }
    }
    const f = walk(s.steps); wagon(f.cartAt + (STEP / 2) * s.steps * s.away, X2, LONGCART, slate);
    if (sees(f.x, 70)) {
      const w = space(g, { ...FRONT, at: [0, -f.z] }); g.shadow([f.x, -f.z + 0.6], 34, 3, 0.3);
      figure(w, look, { at: [f.x, 0, 0], up: f.up, color: blue, ...f.pose, n: env.view[2] - env.view[0] < 200 ? 60 : 30 }); w.done();
    }
    if (s.kick > 0.01) { const toe = f.foot + 15, k = { size: 78 * phase(s.kick, 0.6, 1), per: PER, thick: 3 }; force(g, look, { ...k, at: [toe + 1, -4.2], dir: [1, 0] }); force(g, look, { ...k, at: [toe - 1, 5], dir: [-1, 0] }); }
  },
  notes: {
    answer: "Because a push is two things pressing on each other. Both get squeezed where they touch, and squeezed things push out both ways, like a spring. So the thing you push pushes you with the same strength, in the opposite direction. The lighter one speeds up more. Isaac Newton called the two pushes action and reaction, and this is his third law of motion.",
    meet: [["Stepping off a small boat", "As you step toward the dock, your foot pushes the boat away from it. That is why the gap grows under you."], ["Rockets", "A rocket pushes hot gas out of its engine, and the gas pushes the rocket. It needs no air to push on, so it works in space."], ["[Swimming](/animals/swimming)", "Your hands push water backward and the water pushes you forward. At the turn, the wall does the same job much better."], ["A garden hose", "Water shoots forward out of the nozzle and pushes the nozzle back. Let go of a strong hose and it whips around."]],
    number: ["150 N", "How hard she pushes, about what it takes to hold up 15 kilograms. He pushes her with exactly 150 newtons too, without trying."],
    wrong: ["The stronger or heavier one pushes harder.", "Both pushes are always equal. The lighter one moves off faster because the same push has less to get moving."],
    about: { name: "Newton's laws of motion", wiki: "https://en.wikipedia.org/wiki/Newton%27s_laws_of_motion" }, see: ["spaceflight/rocket-thrust", "motion/momentum", "mechanics/static-friction"],
  },
};
/** Where the carts are: from the story, or in real time after the button. */
function now(s, env) {
  const run = env.since.push ?? Infinity, t = env.hands ? (run < 60 ? Math.min(run, env.tall ? 1 : 1.2) : s.t) : s.t, r = roll(t, s.slabs), apart = phase(s.spring, 0.22, 0.58);
  const press = lerp(1, 0.7 + 0.3 * Math.cos((env.t * TAU) / 3.2), Math.max(phase(s.spring, 0.6, 1), phase(s.close, 0.6, 1))); // she presses harder and softer
  return { t, end: r.end, apart, press, xa: -HOME + r.her - (SPRING / 2) * apart, xb: HOME + r.him + (SPRING / 2) * apart };
}
/** How far from the middle her near fingertips land: less than nothing is toward us. */
const HIT_Y = (her, arm) => her.right[1] + -Math.sin(rad(arm.out)) * 3.5 * K;
/** Her near hand and forearm, drawn smooth over the turned ones, because the camera comes very close. The fingertips go flat against his back. */
function hand(g, look, w, mid, arm, color, spot, over, inside) {
  const a = arm.swing + arm.bend, o = rad(arm.out), d = [Math.sin(rad(a)) * Math.cos(o), -Math.sin(o), -Math.cos(rad(a)) * Math.cos(o)], at = (k) => w.p(mid.map((v, i) => v + d[i] * k * K)), wrist = at(-5.5), end = at(3.5), u = unit(sub(end, wrist)), n = perp(u), L = Math.hypot(...sub(end, wrist));
  const wall = (p) => spot[0] + (p[1] - spot[1]) * 0.13, flat = (p) => (over > 0.01 && Math.abs(p[0] - wall(p)) < 5 ? [Math.min(p[0], wall(p)), p[1]] : p);
  const side = (k) => through([[0.75, 0], [1.62, 0.18], [1.95, 0.5], [1.6, 0.84], [0.7, 0.98], [0.02, 1]], 5).map(([r, q]) => flat(add(add(wrist, u, q * (L + over)), n, k * r * K)));
  const shape = [...side(1), ...side(-1).reverse()], lit = n[1] < 0 ? 1 : -1, A = add(add(wrist, u, L / 2), n, lit * 2 * K), B = add(add(wrist, u, L / 2), n, -lit * 2 * K);
  g.poly(shape, { fill: g.linear(A, B, [[0, shade(color, 0.12)], [0.3, shade(color, 0.26)], [0.62, color], [1, shade(color, -0.34)]]), stroke: look.edge, width: 1.3 });
  if (inside) { const down = () => inside(unit(sub([-0.7, 0], u))), e = at(-20), v = unit(sub(wrist, e)), m = perp(v), l = Math.hypot(...sub(wrist, e)), bone = (k) => [[1.89, 0.05], [2.2, 0.2], [1.98, 0.55], [1.45, 0.93]].map(([r, q]) => add(add(e, v, q * l), m, k * r * K)); g.with({ clip: [...bone(1), ...bone(-1).reverse()] }, down); g.with({ clip: shape }, down).poly(shape, { stroke: look.edge, width: 1.3 }); }
}
/** Chalk marks on the floor: where the middle of each cart was, every quarter of a second. */
function chalk(g, look, s, t) {
  const ink = { stroke: look.cream, thick: 2.2, cap: "round" };
  for (const [home, who] of [[-HOME, "her"], [HOME, "him"]]) for (const k of range(7)) { const u = k * 0.25; if (u > t) break; const x = home + roll(u, s.slabs)[who], grow = s.marks * part(t, u, u + 0.08); if (grow > 0) g.line([[x + 0.3, 10.8], [x - 0.3, 10.8 + 5.4 * grow]], ink); }
}
