import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, mesh, mod, polar, rad, range, smooth, solve } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { RATCHET, balance, bar, barrel, bridge, circle, hairspring, jewel, mainspring, onPlane, pinion, postAngle, push, ratchet, rounded, screw, slab, springPath, springTurns, wheel } from "./parts.mjs";
import { CROWN, watch } from "./_automatic-rotor.mjs";

// The watch from behind. The gear under the weight turns wheel A. A turns wheel B. Both ride on a rocker that swings about the middle,
// and whichever way the weight goes, one of the two meets the big wheel. All sizes follow from the tooth counts.
const T = { gear: 16, a: 24, b: 24, big: 40, pin: 8, slow: 64, last: 10 }, G = 2.4, half = (n, m = G) => (n * m) / 2;
const DA = half(T.gear + T.a), DB = 56, AB = half(T.a + T.b), MEET = half(T.a + T.big), TIP = rad(5), SPREAD = Math.acos((DA ** 2 + DB ** 2 - AB ** 2) / (2 * DA * DB));
const far = (d, a) => d * Math.cos(a) + Math.sqrt(MEET ** 2 - (d * Math.sin(a)) ** 2);
const a1 = solve((a) => far(DA, a) - far(DB, SPREAD - 2 * TIP - a), rad(8), rad(48)), b1 = SPREAD - 2 * TIP - a1, DIR = rad(60), BIG = polar(far(DA, a1), DIR);
const POST = [-70, 108], R1 = half(T.pin + T.slow, 2), R2 = half(T.last + RATCHET.teeth, 2.6);
const SLOW = (() => { const dx = BIG[0] - POST[0], dy = BIG[1] - POST[1], d = Math.hypot(dx, dy), u = (d * d + R1 ** 2 - R2 ** 2) / (2 * d); return polar(R1, Math.atan2(-dy, -dx) - Math.acos(u / R1), BIG); })();
const TOTAL = ((T.gear / T.big) * (T.pin / T.slow) * T.last) / RATCHET.teeth, MINUTES = 480 * TOTAL; // the drum runs 8 hours on one turn, so one turn of the weight is worth 5 minutes
const BAL = [96, -122], once = {}, keep = (k, f) => (once[k] ??= f()), dir = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
const wheelA = (k) => polar(DA, DIR - a1 - TIP + k * TIP), wheelB = (k) => polar(DB, DIR + b1 + TIP + k * TIP);

/** The weight swings 85 degrees one way, then back. The first bit of each swing only tips the rocker. u counts swings.
 *  On the wrist (s.arm) the watch swings instead, 34 degrees to each side, and the weight stays behind. */
const ARM = 34, SWING = 2.7, LOOSE = 10, WHIRL = 12 * 360;
const worth = (sum) => { const t = Math.round((sum / 360) * MINUTES), h = Math.floor(t / 60); return `${h ? `${h} h ` : ""}${t % 60} min`; };
let before = Infinity, saved = 0; // the button can be pressed again and again, and what earlier spins wound in stays wound in
function motion(s, env) {
  const i = Math.floor(s.u), f = s.u - i, way = i % 2 ? -1 : 1, slack = 0.14, t = env.t ?? 0, spin = env.since?.spin;
  let q = s.q + (way > 0 ? -65 + 85 * f : 20 - 85 * f) * s.story, sum = s.sum + 85 * (1 - slack) * i + 85 * Math.max(0, f - slack), rock = lerp(s.rock, way * (2 * smooth(clamp(f / slack)) - 1), s.story);
  const n = Math.floor(t / SWING), gone = ARM * (1 - Math.cos(Math.PI * (t / SWING - n))), side = n % 2 ? -1 : 1; // how far this swing of the arm has gone
  rock = lerp(rock, side * (2 * smooth(clamp(gone / LOOSE)) - 1), s.arm); sum += s.arm * (n * (2 * ARM - LOOSE) + Math.max(0, gone - LOOSE));
  const yaw = s.yaw + s.arm * side * (ARM - gone);
  if (!Number.isFinite(spin)) saved = 0; else if (spin < before) saved += Number.isFinite(before) ? WHIRL * smooth(clamp(before / 6)) : 0; before = spin ?? Infinity;
  if (Number.isFinite(spin)) { const e = smooth(clamp(spin / 6)) * WHIRL, to = s.rock < 0 ? -1 : 1; rock = lerp(s.rock, to, smooth(clamp(spin / 0.4)) * (1 - smooth(clamp(spin - 5)))); q += to * e; sum += e + saved; }
  const sway = s.sway * Math.sin(t * 1.7); return { q: q + sway - 6 * rock * s.drag, sum, rock, yaw, sway }; // winding takes a little force, so the watch drags the weight along by a few degrees
}
/** How every wheel stands. The gear is worked out twice, through A alone and through B and A, and blended while the rocker tips. */
function wheels(sum, k) {
  const O = [0, 0], big = rad(sum * (T.gear / T.big)), A1 = wheelA(1), B2 = wheelB(-1), A2 = wheelA(-1);
  const g1 = mesh(mesh(big, T.big, T.a, dir(BIG, A1)), T.a, T.gear, dir(A1, O)), g2 = mesh(mesh(mesh(big, T.big, T.b, dir(BIG, B2)), T.b, T.a, dir(B2, A2)), T.a, T.gear, dir(A2, O));
  const p = TAU / T.gear, gear = g1 + (mod(g2 - g1 + p / 2, p) - p / 2) * ((1 - k) / 2), A = wheelA(k), B = wheelB(k), a = mesh(gear, T.gear, T.a, dir(O, A)), slow = mesh(big, T.pin, T.slow, dir(BIG, SLOW));
  return { gear, big, a, b: mesh(a, T.a, T.b, dir(A, B)), slow, A, B };
}
const hull = (pts) => { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), run = (l) => l.reduce((h, p) => { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); return h; }, []); return [...run(s).slice(0, -1), ...run([...s].reverse()).slice(0, -1)]; };
const about = (p, r) => circle(r, r > 40 ? 120 : 28).map(([x, y]) => [x + p[0], y + p[1]]);
const arc = (r, a, b, n) => range(n + 1, (i) => polar(r, rad(lerp(a, b, i / n))));

function movement(w, look, s, m, env) {
  const k = m.rock, W = wheels(m.sum, k), wind = clamp(0.42 + (m.sum / 360) * TOTAL / (springTurns(1) - springTurns(0))), t = env.t ?? 0, open = s.cover > 0.003 || s.lift > 0.003;
  w.shadow([0, 0, -46], 268, 268, 0.45);
  slab(w, look, keep("under", () => [circle(262, 160)]), { at: [0, 0, -46], h: 4, color: mix(look.nickel, look.edge, 0.55), shine: 0.3, layer: -60 });
  if (open) { barrel(w, look, { at: [...POST, -41], wind, angle: 0, post: 12, spring: false }); mainspring(w, look, { at: [...POST, -31], wind, path: springPath(wind, 0, Math.round(lerp(32, 64, s.cover))) }); }
  bridge(w, look, { shape: keep("plate", () => circle(262, 160)), holes: keep("wells", () => [about(POST, 123), about(BAL, 80)].map((r) => r.slice().reverse())), at: [0, 0, -20], h: 20, stripes: 22 });
  // the balance, ticking away in its own well
  const beat = rad(230) * Math.sin(Math.PI * 5 * t);
  balance(w, look, { at: [...BAL, -36], angle: beat, r: 70, screws: 12, roller: false, rollerZ: -26, layer: -20 });
  hairspring(w, look, { at: [...BAL, -22], angle: beat, r: [12, 50], turns: 9 });
  slab(w, look, keep("cock", () => [rounded(hull([...about([0, 0], 15), ...about([60, -76], 24)]), 1)]), { at: [...BAL, 1], h: 9, color: look.nickel, shine: 0.5, cast: 8 });
  jewel(w, look, { at: [...BAL, 10], r: 7, h: 3 }); screw(w, look, { at: [BAL[0] + 60, BAL[1] - 76, 10], r: 9, turn: 0.4, color: look.blue });
  for (const [x, y, u] of [[-205, -90, 0.3], [-120, -200, 1.9], [225, 60, 1.1], [-20, 238, 2.4]]) screw(w, look, { at: [x, y, 0], r: 9, h: 3, turn: u, color: look.blue });
  if (open) {
    const post = postAngle(wind, 0);
    ratchet(w, look, { at: [...POST, 2], angle: post, spokes: 6, cast: 6 });
    // the slow wheel, the big wheel, the rocker and its two wheels
    pinion(w, look, { at: [...SLOW, 1], leaves: T.last, m: 2.6, angle: W.slow, h: 11 });
    wheel(w, look, { at: [...SLOW, 13], teeth: T.slow, m: 2, h: 5, angle: W.slow, spokes: 5, cast: 8 }); bar(w, look, [...SLOW, 18], [...SLOW, 24], 4); 
    pinion(w, look, { at: [...BIG, 12], leaves: T.pin, m: 2, angle: W.big, h: 12 });
        wheel(w, look, { at: [...BIG, 26], teeth: T.big, m: G, h: 6, angle: W.big, spokes: 4, cast: 6, color: look.gold }); screw(w, look, { at: [...BIG, 32], r: 6.5, h: 3, turn: W.big + 0.4 });
    wheel(w, look, { at: [...W.A, 26], teeth: T.a, m: G, h: 6, angle: W.a, spokes: 0, bore: 0, cast: 4 }); screw(w, look, { at: [...W.A, 36], r: 5.4, h: 2, turn: 0.7, color: look.blue });
    wheel(w, look, { at: [...W.B, 26], teeth: T.b, m: G, h: 6, angle: W.b, spokes: 0, bore: 0, cast: 4, color: look.steel }); screw(w, look, { at: [...W.B, 36], r: 5.4, h: 2, turn: 2.1, color: look.blue });
    const mid = [(W.A[0] + W.B[0]) / 3, (W.A[1] + W.B[1]) / 3], inner = [[0, 0], W.A, W.B].map((p) => [lerp(mid[0], p[0], 0.42), lerp(mid[1], p[1], 0.42)]);
    slab(w, look, [hull([...about([0, 0], 10), ...about(W.A, 8.5), ...about(W.B, 8.5)]), rounded(inner, 5).reverse()], { at: [0, 0, 33], h: 3, color: mix(look.nickel, look.steel, 0.45), shine: 0.8, cast: 5, layer: 36 }); // the rocker
  }
  if (s.lift > 0.01) bar(w, look, [0, 0, 20], [0, 0, 24 + 246 * s.lift], 4, { layer: 45.5 + 130 * s.lift });
  pinion(w, look, { at: [0, 0, 24 + 246 * s.lift], leaves: T.gear, m: G, angle: W.gear + rad(m.sway) * s.lift, h: 9 + 14 * s.lift, color: mix(look.steel, look.enamel, 0.3) });
  if (s.push > 0.01) {
    // the push, thicker by the cube root of how much stronger it has become
    const z = 41, on = (x) => s.push * clamp(x * 4 - 3), th = (n) => 1.9 * Math.cbrt(n), P = (p) => [...p, z], run = m.sum * 0.9;
    for (const [x, path] of [[on(k), [[0, 0], W.A, BIG]], [on(-k), [[0, 0], W.A, W.B, BIG]]]) if (x > 0.004) push(w, look, path.map(P), { thick: th(1.5), run, gap: 34, alpha: x, layer: 42 });
    const x = s.push * clamp(Math.abs(k) * 4 - 3), slowTo = polar(R2 - half(T.last, 2.6), dir(SLOW, POST) + Math.PI, POST);
    push(w, look, [P(BIG), P(SLOW)], { thick: th(2.5), run, gap: 40, alpha: x, layer: 42.1 }); push(w, look, [P(SLOW), P(slowTo)], { thick: th(20), run: run / 8, gap: 46, alpha: x * s.far, layer: 42.2 });
    push(w, look, arc(44, 0, 250, 40).map((p) => P([p[0] + POST[0], p[1] + POST[1]])), { thick: th(96), run: run / 14, gap: 60, alpha: x * s.far, layer: 42.3 });
  }
  if (s.cover < 0.997) {
    const y = 1150 * s.cover, z = 38 + 130 * s.lift, at = [0, y, z];
    bridge(w, look, { shape: keep("lid", () => circle(240, 160)), holes: keep("eyes", () => [circle(25, 40), about(BAL, 82)].map((r) => r.slice().reverse())), at, h: 7, stripes: 26, cast: 9 });
    for (const [p, r] of [[BIG, 9], [SLOW, 9], [POST, 13]]) jewel(w, look, { at: [p[0], p[1] + y, z + 7], r, h: 2.4 });
    for (const q of [100, 190, 262, 352]) screw(w, look, { at: [...polar(222, rad(q), [0, y]), z + 7], r: 9, h: 2.6, turn: q, color: look.blue });
  }
}

/** The weight: a thick gold rim on a thinner cut-out web, free to turn about the middle. */
function weight(w, look, angle, lift) {
  const z = 49 + 270 * lift, gold = look.gold, web = mix(look.gold, look.brass, 0.75);
  slab(w, look, keep("web", () => [[...arc(188, -90, 90, 60), ...arc(15, 90, 270, 20)], ...[1, -1].map((k) => { const p = rounded([...arc(174, 7, 80, 24), ...arc(40, 62, 28, 5)], 10); return k > 0 ? p : p.map(([x, y]) => [x, -y]); })]), { at: [0, 0, z], h: 5, angle, color: web, cast: 14 });
  slab(w, look, keep("heavy", () => [[...arc(244, -90, 90, 80), ...arc(184, 90, -90, 60)]]), { at: [0, 0, z - 3], h: 17, angle, color: gold, cast: 16 });
  w.paint([0, 0, z + 14], () => onPlane(w, [0, 0, z + 14], (g) => {
    const ink = shade(gold, -0.62), text = "SELF-WINDING   PRIMITIV.ES", size = 21, gap = 5, all = [...text].map((c) => (c === " " ? 7 : g.measure(c, size, { weight: 500 })) + gap), long = all.reduce((x, y) => x + y, 0);
    for (const r of [239, 190]) g.arc([0, 0], r, -angle - Math.PI / 2 + 0.02, -angle + Math.PI / 2 - 0.02, { stroke: ink, width: 0.9, alpha: 0.7 }).arc([0, 0], r - 1.6, -angle - Math.PI / 2 + 0.02, -angle + Math.PI / 2 - 0.02, { stroke: shade(gold, 0.6), width: 0.8, alpha: 0.7 });
    let x = -long / 2; [...text].forEach((c, i) => { const a = -angle - (x + all[i] / 2) / 214; x += all[i]; if (c !== " ") g.type(c, polar(214, a), size, { rot: a - Math.PI / 2, weight: 500, fill: ink }); });
  }, true), { layer: z + 14.1 });
  screw(w, look, { at: [0, 0, z + 5], r: 11.5, h: 4, turn: angle + 0.5, color: look.steel });
}

export default {
  ask: "How can a watch wind itself from nothing but the movement of your arm?",
  live: true, still: 0.9,
  opening: { yaw: 0, pitch: 72, case: 1, cover: 0, lift: 0, up: 0, q: 0, sway: 0, u: 0, story: 0, rock: 1, sum: 0, push: 0, far: 1, tally: 0, arm: 0, drag: 0, strap: 1 },
  frame: [-300, -300, 600, 600], tall: [-300, -330, 600, 660],
  title: { set: { yaw: 34, pitch: 52, q: -40, sway: 12 }, frame: [-300, -262, 660, 520], tall: [-290, -330, 580, 620], room: [0.49, 0, 1, 0.76] },
  beats: [
    { say: "Turn this watch over and there is a half circle of heavy gold inside the back. It is free to spin on a screw in the middle.", at: "r", set: { pitch: 66, yaw: 16, q: -34, sway: 12 }, frame: [-205, -262, 515, 520], tall: [-290, -320, 580, 640] },
    { say: "Stand the watch on its edge, and gravity pulls the weight to the bottom.", at: "l", set: { pitch: 86, up: 1, sway: 2.5 }, frame: [-318, -318, 664, 640], tall: [-310, -430, 650, 800] },
    { size: "l", say: "The weight stays put while the watch goes around it.", at: "l", set: { pitch: 86, up: 1, yaw: 148, sway: 2.5 } },
    { say: "Your arm turns the watch like this all day. Lift the weight off and a small gear comes up with it. When the watch turns one way, the gear turns the other way inside it.", at: "r", set: { pitch: 27, yaw: -18, case: 0, lift: 1, q: 158, sway: 9 }, frame: [-262, -418, 524, 500], tall: [-256, -530, 512, 730] },
    { say: "The weight swings one way. Its gear tips a steel arm, the rocker, until a brass wheel on it meets the gold wheel and turns it.", at: "r", set: { case: 0, cover: 1, story: 1, u: 1, push: 1, far: 0 }, frame: [-66, -212, 336, 262], tall: [-86, -222, 232, 270] },
    { say: "The weight swings back, and the rocker tips the other way. Now the push goes through one more wheel. An extra wheel reverses the turn, so the gold wheel still goes the same way as before.", at: "r", set: { case: 0, cover: 1, story: 1, u: 2, push: 1, far: 0 } },
    { say: "From here the turning gets slower and stronger. The weight goes around 96 times to turn the last wheel once. Each time, that wheel coils the blue spring one turn tighter, and a click stops it slipping back.", at: "l", set: { case: 0, cover: 1, story: 1, u: 3, push: 1 }, frame: [-250, -232, 262, 240], tall: [-206, -232, 250, 290] },
    { say: "Gravity holds the weight down while your arm turns the watch around it, and both ways wind the spring. One full turn is worth five minutes of running. A few hundred in a day keep the watch going.", at: "r", set: { pitch: 64, up: 1, cover: 1, u: 3, push: 1, arm: 1, drag: 1 }, frame: [-222, -290, 600, 540], tall: [-310, -410, 640, 780] },
  ],
  play: { say: "Turn the watch by its crown, one way and then the other. Try to make the running time go down.", at: "r", set: { pitch: 78, yaw: 0, sum: 2160 - 219.3, arm: 0, tally: 1, strap: 0 }, frame: [-318, -340, 680, 680], tall: [-318, -540, 680, 920] },
  handles: [{ keys: ["yaw", "sum", "rock"], key: "yaw", min: -720, max: 720, ranges: [[-720, 720], [0, 36000], [-1, 1]], label: ["Angle of the watch, in degrees", null, null], from: 9, keeps: true,
    value: (s, env) => { const spin = env?.since?.spin, sum = s.sum + 73.1 * Math.floor(s.u) + (Number.isFinite(spin) ? saved + WHIRL * smooth(clamp(spin / 6)) : 0); return `Watch turned ${Math.round(s.yaw)} degrees, ${worth(sum)} of running wound in`; },
    at: (s) => view(s).p([CROWN.r, 0, CROWN.z - 70]),
    drag: (p, s) => {
      const w = view(s), o = w.p([0, 0, CROWN.z - 70]), a = (Math.atan2(-(p[1] - o[1]) / Math.sin(rad(s.pitch)), p[0] - o[0]) * 360) / TAU, yaw = clamp(a + 360 * Math.round((s.yaw - a) / 360), -720, 720), d = s.yaw - yaw, rock = clamp(s.rock + d / LOOSE, -1, 1);
      return { yaw, rock, sum: s.sum + Math.max(0, Math.abs(d) - LOOSE * Math.abs(rock - s.rock)) };
    } }],
  buttons: [{ name: "spin", label: "Spin the weight", from: 9, lasts: 6, says: "The weight spins, and every turn winds the spring a little tighter" }],
  thumb: 0, strip: [1, 3, 5, 8],
  draw(g, s, env) {
    if (env.tall) s = { ...s, lift: s.lift * 1.4 }; // a phone has room to pull the parts farther apart
    const { look } = env, m = motion(s, env), w = view({ yaw: m.yaw, pitch: s.pitch }, g);
    movement(w, look, s, m, env);
    weight(w, look, rad(-90 - m.yaw * s.up + m.q), s.lift);
    if (s.case > 0.002) watch(w, look, { at: [0, -2300 * (1 - smooth(clamp(s.case / 0.75))), -70 - 400 * (1 - smooth(clamp(s.case * 3 - 2)))], strap: smooth(s.strap) });
    w.done();
    if (s.tally > 0.02) {
      const text = worth(m.sum), [x0, y0, x1, y1] = env.view, big = env.low ? 28 : env.tall ? Math.min(44, 90 / g.px) : 44, at = env.tall ? [(x0 + x1) / 2, -485] : /* above the lugs, which reach 380 far out when the watch is turned */ env.low ? [x1 - 0.36 * (x1 - x0) - (env.low + 16) * g.px, y0 + 80 * g.px] : [lerp(x0, x1, 0.6667), lerp(y0, y1, 0.29)], anchor = env.tall ? "middle" : "start", shown = smooth(clamp(s.tally * 2 - 1)); // over the words, or over the watch on a phone
      g.label(text, at, { size: big, serif: true, anchor, alpha: shown }); g.label("of running, wound in", [at[0], at[1] + (env.low ? 20 : env.tall ? 0.86 * big : 38) * g.px], { size: env.low ? 13 : env.tall ? clamp(big * 0.34, 12, 15) : 15, anchor, color: look.soft, alpha: shown });
    }
  },
  notes: {
    answer: "Inside the back of the watch is a heavy half circle called the rotor, free to spin. Gravity keeps this weight hanging low, so when your arm turns the watch, the watch goes around the weight. A gear under the weight picks up that turning, here in either direction, and slowly winds the spring.",
    meet: [
      ["On your wrist", "Hold a self-winding watch to your ear and tip it. The soft whir is the weight running around."],
      ["Watch winders", "Collectors keep these watches in boxes that slowly turn them, because one left lying still often runs down in a day or two."],
      ["Early ones", "In John Harwood's wristwatches of the 1920s the weight swung only part of the way and bumped against springs. Wearers could feel it knock."],
      ["Both ways", "In 1942 the Swiss maker Felsa brought out the Bidynator, the works for a watch, with a weight that wound the spring in both directions."],
    ],
    number: [`${MINUTES} minutes`, "of running, wound in by one full turn of the weight in the watch drawn here. A whole day takes 288 turns."],
    wrong: ["The weight has to spin to wind the watch.", "It can spin after a quick jerk, and that winds too. But it doesn't have to. While the weight hangs, the watch turns around it."],
    about: { name: "Automatic watch", wiki: "https://en.wikipedia.org/wiki/Automatic_watch" }, see: ["watches/slipping-spring", "watches/ratchet", "motion/center-of-mass", "wheels/freewheel"],
  },
};
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
