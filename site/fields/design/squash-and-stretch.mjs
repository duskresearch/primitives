import { TAU, clamp, lerp, mod, phase, range, smooth, through } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { dot } from "./parts.mjs";

// The floor is y = 0. The ball flies in true arcs, touches down for a tenth of a second, and is drawn twelve times a second.
const R = 60, G = 3200, VX = 700, TOUCH = 0.1, RISE = [520, 330, 210, 135], FAST = Math.sqrt(2 * G * RISE[0]), LONG = 0.3, STILL = 2.6, fly = (h) => 2 * Math.sqrt((2 * h) / G);
/** Where the ball is at time t, 0 being the first landing: x, height of its foot, speed downward, and how far through a landing it is. */
function path(t) {
  const half = fly(RISE[0]) / 2; if (t < 0) return { x: VX * t, h: RISE[0] - 0.5 * G * (t + half) ** 2, vy: G * (t + half) };
  let x = 0; for (let i = 0; ; i++) {
    const vin = Math.sqrt(2 * G * RISE[Math.min(i, 3)]), next = RISE[Math.min(i + 1, 3)], vout = Math.sqrt(2 * G * next), T = fly(next);
    if (t < TOUCH) return { x: x + 0.3 * VX * t, h: 0, vy: 0, on: t / TOUCH, vin, vout };
    t -= TOUCH; x += 0.3 * VX * TOUCH; if (t < T) return { x: x + VX * t, h: next - 0.5 * G * (t - T / 2) ** 2, vy: G * (t - T / 2) }; t -= T; x += VX * T;
  }
}
/** The drawing for that moment. squash: how much shorter it is; rot: which way it leans. */
function pose(t, soft, amp) {
  const b = path(t), long = (v) => -LONG * soft * (v / FAST) ** 2, tilt = (v) => -Math.atan(VX / (v || 1e-6)); let squash, rot;
  if (b.on === undefined) { squash = long(b.vy); rot = tilt(b.vy); } else { const k = Math.sin(Math.PI * b.on), base = lerp(long(b.vin), long(b.vout), b.on); squash = lerp(base, amp * soft * (b.vin / FAST), k); rot = (b.on < 0.5 ? tilt(b.vin) : tilt(-b.vout)) * (1 - k); }
  const sy = 1 - squash, high = Math.hypot(R * sy * Math.cos(rot), (R / sy) * Math.sin(rot));
  return { x: b.x, y: -high - Math.max(0, b.h), squash, rot, h: b.h, on: b.on };
}
/** The landing shown slowly, over and over: in from above, pressed flat, and off again. In the air it runs 9 times slower than real, on the floor 20 times. */
function slowly(T, tall) {
  const a = tall ? 0.25 : 0.15, c = tall ? 0.28 : 0.205, down = a * 9, press = TOUCH * 20, u = mod(T - STILL + down + 0.6, down + press + c * 9);
  return u < down ? u / 9 - a : u < down + press ? (u - down) / 20 : TOUCH + (u - down - press) / 9;
}
const SHOTS = range(46, (i) => (i - 13) / 12 + 0.05);

export default {
  ask: "Why do animators squash a ball when it lands?",
  live: true, still: STILL,
  // soft: 0 a ball that keeps its shape. wide: 0 it flattens without getting wider. hold: 1 stops the ball at time `at`. upto: earlier drawings shown up to this time. speed: 1 a slow landing with its speeds drawn. rounds: 1 the outline a round ball would have
  opening: { soft: 1, wide: 1, amp: 0.42, hold: 0, at: 0.05, upto: 3, pale: 0.3, count: 0, speed: 0, trio: 0, sacks: 0, others: 1, q: 0, rounds: 0 },
  frame: [-330, -430, 760, 470], tall: [-210, -500, 420, 540],
  title: { set: { pale: 0.42 }, frame: [-255, -310, 545, 345], tall: [-165, -430, 350, 470], at: "bl" },
  beats: [
    { say: "This ball keeps its shape all the way. It could be made of stone.", at: "bl", set: { soft: 0 }, frame: [-420, -650, 1330, 690], tall: [-240, -640, 620, 690] },
    { say: "The path and the timing stay the same. Now the ball goes flat when it lands and long when it is fast, and it is soft.", at: "bl", set: {}, frame: [-330, -470, 1000, 510], tall: [-200, -520, 480, 570] },
    { say: "Slow the landing down. The floor stops the bottom of the ball first. The top is still coming down, so the middle has to go out sideways.", at: "l", set: { hold: 1, at: 0.03, upto: -2, speed: 1 }, frame: [-128, -170, 266, 210], tall: [-125, -190, 262, 235] },
    { say: "Flatten it and leave the width alone, and the yellow part of the ball seems to have vanished.", at: "r", set: { hold: 1, upto: -2, wide: 0, count: 1 }, frame: [-110, -150, 230, 185], tall: [-112, -170, 230, 200] },
    { size: "l", say: "The yellow it loses at the top, it gains at the sides.", at: "r", set: { hold: 1, upto: -2, count: 1 }, frame: [-122, -150, 254, 185], tall: [-122, -170, 250, 200] },
    { say: "A real ball hardly stretches as it falls. Animators add that. When the ball is fast, round drawings leave gaps between them. A long one reaches across to the next.", at: "r", set: { hold: 1, at: -0.0333, upto: -0.02, pale: 0.45, rounds: 1 }, frame: [-330, -560, 400, 590], tall: [-300, -520, 380, 550] },
    { say: "The same red ball drops three times. Only its shape tells you which is stone, which rubber and which a bag of water.", at: "bl", room: [0, 0, 1, 1], set: { hold: 1, upto: -2, amp: 0.24, trio: 1 }, frame: [-385, -338, 850, 531], tall: [-222, -650, 600, 750] },
    { say: "A sack of flour has no face. Pressed down it looks tired, and pulled up it looks proud. You have watched soft things give all your life, so when a drawing gives, you feel its weight.", at: "bl", set: { hold: 1, at: 2.9, upto: -2, sacks: 1 }, frame: [-450, -400, 900, 445], tall: [-168, -420, 536, 480] },
  ],
  play: { say: "Push the sack down by its top, then let go. A harder push makes a higher jump. Try to send it off the top of the page.", at: "l", set: { hold: 1, at: 2.9, upto: -2, sacks: 1, others: 0, q: 0.38 }, frame: [-235, -480, 470, 560], tall: [-215, -590, 430, 650], room: [0.34, 0, 0.97, 1] },
  buttons: [{ name: "go", label: "Let go", from: 9, lasts: 4.4, says: (s) => (Math.abs(s.q) < 0.12 ? "The sack wobbles a little and stands straight" : `The sack jumps${s.q > OFF ? " off the top of the page" : ""}, squashes as it lands, springs back up and comes to rest standing straight`) }],
  handles: [{ key: "q", min: -0.42, max: 0.55, label: "How far the sack is pushed down", from: 9, value: (s) => (Math.abs(s.q) < 0.02 ? "The sack stands at its full height" : `${s.q > 0 ? "Pushed down" : "Pulled up"} to ${Math.round((1 - s.q) * 100)} percent of its height, and ${s.q > 0 ? "wider" : "thinner"} to match`), at: (s, env) => { const { q, h } = sackNow(s, env); return [0, -h - TALL * (1 - q) * 0.955]; }, drag: (p) => clamp(1 + p[1] / (TALL * 0.955), -0.42, 0.55) }],
  thumb: 0, strip: [1, 2, 5, 7],
  draw(g, s, env) {
    const { look, tall } = env, [x0, y0, x1, y1] = env.view, sky = Math.max(1000, 90 - y0), hold = smooth(clamp(s.hold));
    // one ball follows another along the path, so that there is always one to watch. When the drawing holds still, the first one stays and the next flies on
    const [start, every] = tall ? [-0.45, 1.05] : [-0.85, 1.7], u = start + mod(env.t, every), t = lerp(u, lerp(s.at, slowly(env.t, tall), smooth(clamp(s.speed))), hold), b = pose(t, s.soft, s.amp);
    table(g, look, x0, x1, y1);
    // the drawings before and after this one, printed flat
    for (const k of SHOTS) { const a = phase(s.upto - k, 0, 0.09) * s.pale; if (a < 0.004) continue; const q = pose(k, s.soft, s.amp); if (q.x < x0 - 200 || q.x > x1 + 200) continue; dot(g, look, [q.x, q.y], R, { wet: 0, squash: q.squash, rot: q.rot, alpha: a }); }
    const sy = 1 - b.squash, near = clamp(1 - b.h / 420), round = range(73, (i) => [b.x + R * Math.cos((i / 72) * TAU), -R + R * Math.sin((i / 72) * TAU)]);
    if (near > 0) g.shadow([b.x + 8, 5], (R / sy) * lerp(0.6, 1.12, near), 9, 0.55 * near);
    g.with({ at: [b.x, b.y], scale: [lerp(sy, 1, s.wide), 1] }, () => dot(g, look, [0, 0], R, { squash: b.squash, rot: b.rot }));
    if (hold < 0.98) { const n = pose(u + every + 3 * hold, s.soft, s.amp), f = clamp(1 - n.h / 420); if (n.x < x1 + 200) { if (f > 0) g.shadow([n.x + 8, 5], (R / (1 - n.squash)) * lerp(0.6, 1.12, f), 9, 0.55 * f); dot(g, look, [n.x, n.y], R, { squash: n.squash, rot: n.rot }); } }
    if (s.rounds > 0) for (const k of SHOTS.filter((k) => k > -0.4 && k < 0)) { const q = pose(k, s.soft, s.amp); g.circle([q.x, q.y], R, { stroke: look.edge, width: 1.6, dash: [5, 5], alpha: phase(s.rounds, 0.88 + 0.3 * k, 0.99 + 0.3 * k) * phase(k, -0.42, -0.1) }); }
    const count = phase(s.count, 0.72, 1); // only once the ball lies still on the floor
    if (count > 0) {
      const now = range(73, (i) => [b.x + (R / sy) * lerp(sy, 1, s.wide) * Math.cos((i / 72) * TAU), b.y + R * sy * Math.sin((i / 72) * TAU)]), all = [[-900, -900], [900, -900], [900, 300], [-900, 300]], o = { fill: look.yellow, rule: "evenodd", alpha: 0.95 * count };
      g.with({ clip: round }, () => g.poly([all, now], o)).with({ clip: now, alpha: s.wide }, () => g.poly([all, round], o)); g.line(round, { stroke: look.edge, width: 1.6, dash: [5, 5], alpha: count }).line(now, { stroke: look.edge, width: 1.4, alpha: count });
    }
    if (s.speed > 0) speeds(g, look, s, b, t);
    if (s.trio > 0) [[tall ? -151 : -235, 0, "Stone", 0, 0], [0, null, "Rubber", 0.3, 0.12], [tall ? 239 : 285, 0.53, "Water", 0.15, 0.26]].forEach(([x, q, name, late, long]) => {
      const k = phase(s.trio, late, late + 0.7), gone = q === null ? 0 : (1 - k) * -sky;
      // the drawings on its way down, all three let go from the same height at the same moment
      for (let i = 0; i < 8; i++) { const l = -long * (i / 7) ** 2, c = -(640 - (0.5 * G * i * i) / 144) - R * (1 - l), a = q === null ? phase(s.trio, 0.3 + i * 0.05, 0.6 + i * 0.05) : phase(gone - R - c, 0, 90); if (a > 0.004) dot(g, look, [x || 10, c], R, { wet: 0, squash: l, alpha: 0.32 * a }); }
      if (q !== null) { const y = gone, z = q * phase(s.trio, late + 0.55, late + 0.85); g.shadow([x + 8, 5], (R / (1 - z)) * lerp(0.4, 1.12, k), 9, 0.55 * k); dot(g, look, [x, y - R * (1 - z)], R, { squash: z }); }
      g.label(name, [x || 10, 56], { size: 17, serif: true, italic: true, color: look.ink, alpha: phase(s.trio, 0.8, 1) });
    });
    if (s.sacks > 0) { const { q, h } = sackNow(s, env), lone = smooth(s.others), two = tall || env.low; (two ? [[262, -0.3, 0.2]] : [[-285, 0.36, 0], [285, -0.3, 0.2]]).forEach(([x, k, late]) => sack(g, look, x + Math.sign(x) * (1 - smooth(s.others)) * 1100, k * phase(s.sacks, late + 0.7, late + 0.8), (1 - phase(s.sacks, late + 0.32, late + 0.72)) * sky)); sack(g, look, 0, two ? lerp(q, 0.36 * phase(s.sacks, 0.8, 0.95), lone) : q, h + (1 - phase(s.sacks, 0.42, 0.82)) * sky); } // a phone has room for two
  },
  notes: {
    answer: "To show that it is soft and has weight. When a ball lands, the floor stops its bottom while its top is still moving, so it flattens and widens. Draw that and the ball looks like rubber. Leave it out and it looks like stone. The amount of ball must stay the same, or it seems to shrink.",
    meet: [["Disney in the 1930s", "Animators practiced on a half full sack of flour. If a sack could look cheerful or sad, a character could too."], ["Pixar's lamp", "The lamp in Luxo Jr. is made of stiff metal, so it can't change shape. It folds at its joints to squash and opens out to stretch."], ["Tennis", "High speed film shows a tennis ball pressed flat against the strings on every hard shot, then springing round again."], ["Raindrops", "A big drop squashes too. The air pushes on it from below, so it falls shaped like the top half of a bun, with no point at the top."]],
    number: ["0.005 s", "About how long a tennis ball stays on the strings. The squash is real, and too quick to see."],
    about: { name: "Squash and stretch", wiki: "https://en.wikipedia.org/wiki/Squash_and_stretch" }, see: ["sports/restitution", "motion/momentum", "motion/inertia"],
  },
};
/** The floor is a pad of drawing paper, seen from the side. */
function table(g, look, x0, x1, y1) {
  const x = x0 - 5, w = x1 - x0 + 10, T = 26, across = (y) => [[x, y], [x + w, y]];
  g.rect(x, T, w, 26, { fill: g.linear([0, T], [0, T + 26], [[0, alpha(look.shadow, 0.34)], [1, alpha(look.shadow, 0)]]) });
  g.rect(x, 0, w, T, { fill: g.linear([0, 0], [0, T], [[0, look.paper], [1, shade(look.paper, -0.16)]]) }).line(range(6, (i) => across(3.7 * (i + 1))), { stroke: shade(look.paper, -0.36), width: 0.8 });
  g.line([across(0), across(T)], { stroke: look.edge, width: 1.5 });
}
/** Speed of the top, the middle and the sides while the ball is being pressed, measured from the drawings themselves. Every arrow has the same scale. */
function speeds(g, look, s, b, t) {
  const d = 0.001, q = (pose(t + d, 1, s.amp).squash - pose(t - d, 1, s.amp).squash) / (2 * d), sy = 1 - b.squash, K = 0.034 * s.speed, top = 2 * R * q * K, side = ((R * q) / (sy * sy)) * K, a = phase(s.speed, 0.5, 1) * phase(b.on ?? 0, 0, 0.14) * phase(top, 14, 30), o = { thick: 4.5, head: 13, alpha: a }; if (a <= 0) return;
  const roof = b.y - R * sy; for (const [x, f] of [[-34, 0.86], [0, 1], [34, 0.86]]) { const e = b.y - R * sy * Math.sqrt(1 - ((x * sy) / R) ** 2); g.arrow([b.x + x, e - 5 - top * f], [b.x + x, e - 5], { stroke: look.black, ...o }); }
  for (const k of [-1, 1]) g.arrow([b.x + k * (R / sy + 4), b.y], [b.x + k * (R / sy + 4 + side), b.y], { stroke: look.black, ...o });
  return roof;
}

// ---- the sack of flour ----
const TALL = 270, HALF = 92;
/** Right side of the sack from the middle of the top edge down to the middle of the floor. x in half widths, y from 0 at the floor to 1. */
function side(q) {
  const f = Math.max(0, q), l = Math.max(0, -q), waist = 0.86 - 0.3 * l + 0.2 * f, belly = 1.08 + 0.35 * f - 0.05 * l;
  return { top: [[0, 0.95 - 0.04 * f], [0.4, 0.955], [0.8, 0.975]], ear: [1.0 + 0.25 * f - 0.05 * l, 1.05 - 0.22 * f + 0.12 * l], flank: [[0.9, 0.9], [waist, 0.68], [belly, 0.3], [1.04, 0.09]], foot: [1.2, 0.012] };
}
function outline(q) {
  const { top, ear, flank, foot } = side(q), right = [...through(top, 8), ear, ...through(flank, 8), foot, [0.98, 0], [0, 0]], loop = [...right, ...right.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  let area = 0; loop.forEach(([x, y], i) => { const [a, b] = loop[(i + 1) % loop.length]; area += x * b - a * y; }); return { loop, area: Math.abs(area) / 2 };
}
const FULL = outline(0).area;
/** One sack standing at x, lifted by h. Its height follows q, and its width is solved so that the amount of flour never changes. */
function sack(g, look, x, q, h) {
  const { loop, area } = outline(q), sy = TALL * (1 - q), sx = (HALF * FULL) / (area * (1 - q)), P = (u, v) => [u * sx + 0.05 * sx * v * v, -v * sy], C = look.paper, f = Math.max(0, q), l = Math.max(0, -q), near = clamp(1 - h / 420), body = loop.map(([u, v]) => P(u, v)), { ear, foot, flank } = side(q);
  if (near > 0) g.shadow([x + 12, 5], sx * 1.2 * lerp(0.6, 1, near), 11, 0.6 * near);
  g.with({ at: [x, -h] }, () => {
    g.poly(body, { fill: g.linear([-sx, 0], [sx * 1.15, 0], [[0, shade(C, -0.1)], [0.22, shade(C, 0.1)], [0.6, shade(C, -0.06)], [1, shade(C, -0.32)]]) });
    g.with({ clip: body }, () => {
      g.poly([P(-1.4, 0), P(1.4, 0), P(1.4, 0.05), ...through([P(1.1, 0.13), P(0.3, 0.06), P(-0.6, 0.05), P(-1.4, 0.1)], 6)], { fill: shade(C, -0.36), alpha: 0.6 });
      const fold = (a, w = 1.4, k = -0.42) => g.line(through(a.map(([u, v]) => P(u, v)), 8), { stroke: shade(C, k), width: w });
      fold([[0.84, 0.95], [0.6, 0.86], [0.5, 0.74 + 0.06 * f]]); fold([[-0.84, 0.95], [-0.64, 0.84], [-0.62, 0.72]]); fold([[0.98, 0.06], [0.8, 0.14], [0.72, 0.24]]); fold([[-0.98, 0.06], [-0.78, 0.12], [-0.72, 0.2]]);
      if (f > 0.02) g.with({ alpha: clamp(f * 4) }, () => { fold([[flank[1][0] + 0.1, 0.66], [0.72, 0.62], [0.55, 0.65]]); fold([[-flank[1][0] - 0.1, 0.62], [-0.76, 0.57], [-0.6, 0.6]]); });
      if (l > 0.02) g.with({ alpha: clamp(l * 4) }, () => { fold([[0.5, 0.92], [0.44, 0.7], [0.5, 0.5]], 1.1); fold([[-0.42, 0.92], [-0.4, 0.74], [-0.48, 0.56]], 1.1); });
      for (const v of [0.905, 0.075]) g.line(range(25, (i) => P(lerp(-0.93, 0.93, i / 24), v + 0.012 * Math.cos((i / 24 - 0.5) * 3))), { stroke: look.enamel, width: 1.8, dash: [6, 5] });
    });
    const c = P(0, 0.56); g.ellipse(c, sx * 0.44, sy * 0.15, { fill: look.red }); g.with({ at: P(0, 0.25), scale: [sx / HALF, 1 - q] }, () => g.type("FLOUR", [0, 0], 36, { weight: 800, anchor: "middle", fill: look.black, track: 1 }));
    g.poly(body, { stroke: look.edge, width: 1.6 });
    for (const k of [-1, 1]) for (const [e, a, b] of [[ear, [0.8, 0.975], [0.9, 0.9]], [foot, [1.04, 0.09], [0.98, 0]]]) g.line([P(k * lerp(a[0], e[0], 0.3), lerp(a[1], e[1], 0.3)), P(k * lerp(b[0], e[0], 0.3), lerp(b[1], e[1], 0.3))], { stroke: look.enamel, width: 2.2 });
  });
}
const OFF = 0.5; // pushed down this far, the sack jumps exactly as high as the page is
/** Let go: the sack springs back, leaves the table if it has the speed, and lands softer each time. */
function sackNow(s, env) {
  let t = env.hands ? env.since?.go ?? Infinity : Infinity, q0 = s.q; if (!(t < 1e6)) return { q: q0, h: 0 };
  const swing = 0.15; if (q0 < 0) { if (t < swing) return { q: lerp(q0, -0.8 * q0, (1 - Math.cos((Math.PI * t) / swing)) / 2), h: 0 }; t -= swing; q0 *= -0.8; }
  if (t < swing / 2) return { q: q0 * Math.cos((Math.PI * t) / swing), h: 0 }; t -= swing / 2;
  let high = Math.min(900, -env.view[1]) * (q0 / OFF) ** 2, give = q0 * 0.8;
  for (let i = 0; i < 4; i++) {
    const T = fly(high), long = Math.min(0.3, high / 700); if (t < T) { const w = t / T; return { q: -long * (2 * w - 1) ** 2 * clamp(Math.min(w, 1 - w) * 9), h: 4 * high * w * (1 - w) }; } t -= T;
    if (t < 0.17) return { q: give * Math.sin((Math.PI * t) / 0.17), h: 0 }; t -= 0.17; high *= 0.3; give *= 0.58;
  }
  return { q: give * Math.exp(-5 * t) * Math.sin(t * 20) * clamp(3 - t), h: 0 };
}
