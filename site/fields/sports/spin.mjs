import { TAU, clamp, hash, lerp, phase, rad, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { POSES, about, athlete, blend, body, inertia, shadowOf } from "./parts.mjs";

// One skater, one red glove, and the line that glove draws. Centimeters and seconds.
// How fast she turns comes from her pose: the same turning, shared over weight that sits far out or close in.
const UP = [0, 0, 1], OUT = 1.5, N = 40, FOOT = 8; // turns a second with her arms out
const LOOK = POSES.wide, HUG = { ...POSES.tight, legR: [30, -7, 62, 0], toeR: 0.72 }; // her free foot is held clear of the ice, in front of the other ankle
// she leans over her skate until her weight balances on it
// her arms come in ahead of her leg
const shape = (k) => { const a = blend(LOOK, HUG, 1 - (1 - k) ** 2.2); return { ...blend(LOOK, HUG, k), armL: a.armL, armR: a.armR }; };
const stance = (k, tip, o = {}) => body(shape(k), { at: [0, 0, FOOT], anchor: "footL", turn: [["x", tip[0]], ["y", tip[1]]], ...o });
const BODY = range(N + 1, (i) => { const k = i / N, tip = [0, 0]; let b; for (let n = 0; n < 9; n++) { b = stance(k, tip); tip[0] += (b.com[1] / b.com[2]) * 50; tip[1] -= (b.com[0] / b.com[2]) * 50; } return { tip, hand: b.J.handR, I: inertia(b, { kg: 55, about: [0, 0, 0] }) }; });
const between = (k, f) => { const u = clamp(k) * N, i = Math.min(N - 1, Math.floor(u)), a = f(BODY[i]), b = f(BODY[i + 1]); return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], u - i)) : lerp(a, b, u - i); };
const times = (k) => BODY[0].I / between(k, (q) => q.I); // how many times faster than with her arms out
const pose = (r) => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; times(m) < r ? (a = m) : (b = m); } return (a + b) / 2; };
const IN = pose(3), PULL = 0.6, pulled = (T) => IN * smooth(clamp(T / PULL)); // arms in: three times as fast
const SUMS = range(121).reduce((a, i) => [...a, a.at(-1) + (times(pulled(((i + 0.5) / 120) * PULL)) * PULL) / 120], [0]);
const turned = (T) => 360 * OUT * (T <= 0 ? T : T >= PULL ? SUMS[120] + 3 * (T - PULL) : lerp(SUMS[Math.floor((T / PULL) * 120)], SUMS[Math.floor((T / PULL) * 120) + 1], ((T / PULL) * 120) % 1));
const ROUND = { out: TAU * Math.hypot(...BODY[0].hand.slice(0, 2)), in: TAU * Math.hypot(...between(IN, (q) => q.hand).slice(0, 2)) };
const face = (T, th) => th - turned(T); // so that a screen opens on her best side
const flipped = (b) => { const f = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [v[0], v[1], -v[2]]])); return { ...b, J: f(b.J), D: f(b.D) }; };

/** Everything about one moment. hold: 1 when the reader sets the pose, 0 when it follows the clock T. */
const now = (s, env) => {
  const k = lerp(pulled(s.T), s.hold > 0 ? pose(s.r) : 0, s.hold), R = times(k), loop = ((env.t ?? 0) * OUT) / 8 % 1, slow = ((loop * R + 0.5) % 1) - 0.5;
  const go = env.since?.full ?? Infinity, run = go < 4 ? 360 * Math.round(OUT * R * 4) * smooth(go / 4) : 0;
  const th = lerp(turned(s.T), s.face, s.hold) + s.face * (1 - s.hold) + 360 * slow * s.live + run;
  return { k, R, th, b: stance(k, between(k, (q) => q.tip), { face: th }), hand: about(between(k, (q) => q.hand), UP, th) };
};
const view3 = (g, s) => space(g, { yaw: 0, pitch: s.pitch });

export default {
  ask: "Why does a skater speed up when she pulls in her arms?",
  live: true, still: 0.3,
  opening: { T: -0.3, face: -20, pitch: 24, span: 0.2, rise: 0, live: 1, hold: 0, r: 1, ring: 0, small: 0, count: 0 },
  frame: [-150, -205, 300, 270], tall: [-120, -200, 240, 270],
  title: { set: { T: 1.2, face: face(1.2, 1660), pitch: 18, span: 2.1, rise: 66 }, flood: "air", at: "l", frame: [-118, -264, 236, 290], tall: [-100, -262, 200, 310] },
  beats: [
    { say: "She spins with her arms and one leg stretched out. The red trail shows where her glove was in the last fifth of a second. All of this is slowed down eight times.", at: "r", flood: "air", set: {}, frame: [-125, -190, 235, 262], tall: [-108, -196, 216, 268] },
    { say: `Look down on her, and you see how far the glove has to go. One turn is a trip of ${(ROUND.out / 100).toFixed(1)} meters, so it races along at ${Math.round((ROUND.out * OUT * 3.6) / 100)} kilometers an hour.`, at: "l", flood: "air", set: { T: 0, face: -10, pitch: 90, span: 1 / OUT, ring: 1 }, frame: [-104, -108, 216, 216], tall: [-104, -106, 208, 212] },
    { say: "She pulls in. Her glove ends up moving about as fast as before, but its new circle is less than a third as long. It gets around much sooner.", at: "r", flood: "air", set: { T: PULL, face: -60, pitch: 90, span: 0.66, ring: 1, small: 1 }, frame: [-74, -74, 150, 160], tall: [-78, -84, 156, 170] },
    { say: "The glove is joined to her, so it drags her around faster.", size: "l", at: "l", flood: "air", set: { T: 1, face: face(1, 1300), pitch: 24 }, frame: [-72, -180, 144, 190], tall: [-72, -186, 144, 200] },
    { say: "Nobody pushes her. Ice is slippery, and her blade rubs it right under her, too close to the middle to slow her much. So the turning she started with stays in her.", at: "l", flood: "air", set: { T: 1.1, face: face(1.1, 1643), pitch: 13, live: 0 }, frame: [-29, -32, 50, 41], tall: [-26, -36, 46, 52] },
    { say: "Let the trail rise like smoke, always at the same speed, and you can count. Each bracket is one second. Arms out, one and a half turns. Pulled in, four and a half.", at: "l", flood: "air", set: { T: 1.6, face: face(1.6, 2020), pitch: 14, span: 2.7, rise: 74, count: 1 }, frame: [-85, -316, 225, 336], tall: [-92, -322, 226, 340] },
    { say: "Weight that is far from her middle has a long way to go on every turn. Close to her middle the trip is short, so the same turning takes her around three times as often.", at: "r", flood: "air", set: { T: 1.6, face: face(1.6, 2060), pitch: 52, span: 2.55, rise: 60 }, frame: [-84, -238, 168, 222], tall: [-84, -246, 168, 250] },
  ],
  play: { say: "Drag the red glove in and out. Find the pose that takes her around five times a second.", at: "r", flood: "air", set: { hold: 1, r: 2, face: 2076, T: 1.6, pitch: 20, span: 2.2, rise: 84, live: 0, count: 1 }, frame: [-90, -306, 232, 326], tall: [-90, -308, 240, 330] },
  handles: [{ key: "r", min: 1, max: 3.5, label: "How far she has pulled in her glove", from: 8, value: (s) => `Her glove is ${Math.round(Math.hypot(...between(pose(s.r), (q) => q.hand).slice(0, 2)))} centimeters from her middle, and she turns ${(OUT * s.r).toFixed(1)} times a second`, at: (s, env) => { const o = { ...s, hold: 1 }; return space({ look: env.look }, { yaw: 0, pitch: s.pitch }).p(about(between(pose(o.r), (q) => q.hand), UP, s.face)); } }],
  buttons: [{ name: "full", label: "Spin at full speed", from: 8, lasts: 4, says: (s) => `She turns ${Math.round(OUT * s.r * 4)} times in four seconds, and ends facing you`, set: {}, flood: "air" }],
  thumb: 0, strip: [1, 2, 3, 6],
  draw(g, s, env) {
    const { look } = env, w = view3(g, s), P = w.p, se = Math.max(0.05, Math.sin(rad(s.pitch))), m = now(s, env), ice = look.air, pale = mix(ice, look.chalk, 0.62), { hand } = m;
    // ---- the ice: a pool of light, old cuts from other skaters, and the little loops her own blade has worn
    g.flood(ice);
    g.with({ scale: [1, se] }, () => g.circle([0, 0], 330, { fill: g.radial([0, 0], 330, [[0, pale], [0.35, mix(pale, ice, 0.35)], [1, alpha(ice, 0)]]) }));
    const cut = (i, k) => { const c = [(hash(i, 1) - 0.5) * 520, (hash(i, 2) - 0.5) * 520], a = hash(i, 3) * 360, r = 90 + 190 * hash(i, 4), d = 1.4 + 2 * hash(i, 5); return range(25, (j) => { const q = about([r, 0, 0], UP, a + j * d); return P([c[0] + q[0], c[1] + q[1] + k, 0]); }); };
    g.line(range(30, (i) => cut(i, 0.5)), { stroke: look.chalk, width: 1.3, alpha: 0.5 }).line(range(30, (i) => cut(i, 0)), { stroke: shade(ice, -0.24), width: 1, alpha: 0.6 });
    const loops = (n, k) => range(n, (i) => { const c = [(hash(i, 7) - 0.5) * 7 + i * 0.35 - 2, (hash(i, 8) - 0.5) * 7], r = 3 + 3.4 * hash(i, 6); return range(37, (j) => P([c[0] + r * Math.cos((j / 36) * TAU), c[1] + r * Math.sin((j / 36) * TAU) + k, 0])); });
    g.line(loops(11, -0.22), { stroke: look.chalk, thick: 0.34, alpha: 0.95 }).line(loops(11, 0), { stroke: shade(ice, -0.42), thick: 0.26, alpha: 0.85 });
    if (g.px < 0.2) g.with({ alpha: clamp((0.2 - g.px) / 0.08) }, () => range(70, (i) => { const a = hash(i, 11) * TAU, r = 6 + 13 * hash(i, 12) ** 2, q = 0.12 + 0.24 * hash(i, 13), c = [r * Math.cos(a), r * Math.sin(a)]; g.poly([P([c[0] - q, c[1], 0]), P([c[0], c[1] + q, q]), P([c[0] + q * 1.3, c[1] - q * 0.4, 0])], { fill: i % 3 ? look.chalk : shade(ice, -0.2) }); }));

    // ---- the red trail, from now back into the past
    const pts = [], step = lerp(3.5, 8, clamp((s.span - 0.7) / 1.4)); let age = 0, back = 0; const kr = s.hold > 0 ? pose(s.r) : 0;
    for (let i = 0; i < 700 && age < s.span; i++) {
      const k = lerp(pulled(s.T - age), kr, s.hold), h = about(between(k, (q) => q.hand), UP, m.th - back);
      pts.push({ age, back, p: [h[0], h[1], h[2] + s.rise * age] }); const v = 360 * OUT * times(k), dt = Math.min(step / v, s.span - age + 1e-6); age += dt; back += v * dt;
    }
    const wide = 3.2, slant = 0.72, edge = pts.map(({ age: a, p }) => { const l = Math.hypot(p[0], p[1]) || 1, q = wide * Math.min(1, (1 - a / s.span) * 3.2) + 0.12, o = [(p[0] / l) * q * slant, (p[1] / l) * q * slant, q * 0.8]; return [[p[0] + o[0], p[1] + o[1], p[2] + o[2]], [p[0] - o[0], p[1] - o[1], p[2] - o[2]]]; });
    const ribbon = (space3, sign, tint, line) => edge.slice(1).forEach((e, i) => {
      const a = edge[i], q = [a[0], e[0], e[1], a[1]].map(([x, y, z]) => [x, y, z * sign]), mid = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2, (q[0][2] + q[2][2]) / 2], inside = clamp(mid[1] / 26 + 0.5) * (1 - 0.85 * clamp((s.pitch - 40) / 40));
      space3.paint(mid, () => { const c = q.map(space3.p), f = shade(tint, lerp(0.06, -0.3, inside)); g.poly(c, { fill: f, stroke: f, width: 0.8 }).line([[c[0], c[1]], [c[3], c[2]]], { stroke: line, width: 1.1 }); });
    });

    // the skate she stands on, seen close: a stacked heel, a steel runner with a slight curve, and the teeth at its toe
    const skate = (space3, sign, fade, side) => {
      const a = clamp((0.3 - g.px) / 0.1) * clamp((34 - s.pitch) / 10); if (a <= 0) return; const { ["heel" + side]: h, ["ball" + side]: o, ["toe" + side]: t, ["ankle" + side]: k } = m.b.J, on = side === "L", minus = (u, v) => u.map((n, i) => n - v[i]), dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], long = (u) => Math.sqrt(dot(u, u)), unit = (u) => u.map((n) => n / (long(u) || 1));
      const along = minus(t, h), f = unit(on ? [along[0], along[1], 0] : along), up = on ? UP : m.b.D["sole" + side].map((n) => -n), z0 = on ? o[2] : FOOT, c = (n) => mix(n, ice, fade), q = ([x, z]) => { const e = [0, 1, 2].map((i) => o[i] + f[i] * x + up[i] * (z - z0)); return space3.p([e[0], e[1], e[2] * sign]); };
      const rise = (u) => dot(minus(u, o), up), hx = dot(minus(h, o), f), tx = dot(minus(t, o), f), boot = (x) => z0 - 2.6 + (x < 0 ? (rise(h) * x) / hx : (rise(t) * x) / tx), steel = c(look.steel), line = c(look.edge), curve = (x) => (x - 1) ** 2 / 426, pen = { stroke: line, width: 1.3 }; // a runner is a piece of a circle about 2.1 meters in radius
      g.with({ alpha: a }, () => {
        for (const p of [[[-18.4, boot(-18.4) - 1.6], [-11.6, boot(-11.6) - 1.6], [-13.4, 1.5], [-17.2, 1.7]], [[-5, boot(-5) - 0.7], [7, boot(7) - 0.7], [4.6, 1.4], [0.6, 1.2], [-2.6, 1.4]]]) g.poly(p.map(q), { fill: steel, ...pen });
        g.poly([...range(25, (i) => { const x = lerp(-20.4, 8.6, i / 24); return q([x, curve(x)]); }), ...[[9.4, 0.5], [9.2, 1.1], [10.1, 1.2], [9.9, 1.8], [10.7, 2], [10.3, 2.6], [10.9, 2.9], [10, 3.5], [8, 2.4]].map(q), ...range(20, (i) => { const x = lerp(7, -20.4, i / 19); return q([x, curve(x) + 1.5]); })], { fill: steel, ...pen });
        g.line(range(25, (i) => { const x = lerp(-19.6, 8, i / 24); return q([x, curve(x) + 0.42]); }), { stroke: c(shade(look.steel, 0.42)), width: 1.6 });
        const kx = dot(minus(k, o), f), kz = z0 + rise(k), n = m.b.J["knee" + side], dx = dot(minus(n, o), f) - kx, dz = rise(n) + z0 - kz, dl = Math.hypot(dx, dz), sx = dx / dl, sz = dz / dl, leg = (d, b) => [kx + sx * d - sz * b, kz + sz * d + sx * b]; // d cm up the shin, b cm toward the heel
        const lift = (x, h) => [x, boot(x) + h], hide = c(mix(look.chalk, look.shadow, 0.05)), dim = c(shade(look.chalk, -0.42));
        const shape = through([lift(-17.4, 0.4), lift(-18.7, 3.4), lift(-17.9, 6.4), leg(5, 5.3), leg(9, 5.8), leg(12.5, 6.1), leg(15.4, 6.2), leg(16, 0.4), leg(16.2, -5.6), leg(12, -5.2), leg(8, -5), leg(3.8, -5.4), leg(0.6, -6.9), lift(-2.2, 7.6), lift(2.6, 6), lift(7.2, 4.8), lift(10.2, 3), lift(9.9, 0.5), lift(0, 0.2)], 6, true).map(q);
        g.poly(shape, { fill: hide }); g.with({ clip: shape }, () => {
          const to = clamp((q([-15, z0])[0] - q([5, z0])[0]) / 8) * sign; g.poly(through([lift(-26, -2), leg(18, 12), leg(18, 2.2), leg(9, 2), leg(3, 1.2), lift(-12, 4.6), lift(-7, 2.2), lift(3, 1.3), lift(12, 0.9), lift(12, -3)], 4, true).map(q), { fill: c(shade(look.chalk, -0.19)), alpha: 0.35 + 0.5 * Math.max(0, to) });
          g.poly(through([leg(13.6, -7), leg(13.2, -3), leg(8, -2.8), leg(3.4, -2.7), leg(-0.4, -3.5), lift(-3.6, 4.3), lift(0.6, 3.6), lift(3, 6.8), lift(-2, 10), leg(4, -8)], 6, true).map(q), { fill: c(mix(look.chalk, look.air, 0.16)), stroke: dim, width: 1.3 }); // the tongue, and the edge the laces run along
          g.line(through([lift(-12.4, 0), lift(-12.2, 3.6), lift(-13.6, 6.6), lift(-18.5, 8)], 6).map(q), { stroke: dim, width: 1.1, dash: [4, 3] });
          g.poly([leg(12.6, 9), leg(18, 9), leg(18, -9), leg(13.4, -9)].map(q), { fill: c(shade(look.chalk, -0.07)) }).line([leg(12.6, 9), leg(13.4, -9)].map(q), { stroke: dim, width: 1.2 });
        });
        for (const [e, p] of [[leg(11.6, -2.95), leg(12.6, -5.3)], [leg(9.2, -2.85), leg(10.2, -5.1)], [leg(6.8, -2.8), leg(7.8, -5)], [leg(4.4, -2.75), leg(5.4, -5)], [leg(2, -2.9), leg(3, -5.7)], [leg(-0.4, -3.5), leg(0.6, -6.8)], [lift(-3.4, 4.3), lift(-2, 7.4)], [lift(-0.8, 3.7), lift(0.8, 6.5)]].map((l) => l.map(q))) g.line([e, p], { stroke: line, width: 3.4, cap: "round", alpha: 0.75 }).line([e, p], { stroke: c(shade(look.chalk, 0.3)), width: 1.9, cap: "round" }).dot(e, 3, c(look.steel), { stroke: line, width: 0.9 });
        g.poly(shape, pen);
        const heel = range(6, (i) => lerp(-19.6, -10.6, i / 5)), sole = range(12, (i) => lerp(-11, 9, i / 11));
        g.poly([...sole.map((x) => q([x, boot(x) + 1])), q([9.8, boot(9) + 0.2]), ...sole.toReversed().map((x) => q([x, boot(x) - 0.7]))], { fill: c(look.coal), ...pen }).poly([...heel.map((x) => q([x, boot(x) + 1.3])), q([-11.6, boot(-11.6) - 1.7]), q([-18.9, boot(-18.9) - 1.7])], { fill: c(look.coal), ...pen });
      });
    };

    // ---- her reflection, her shadow, then the skater
    const kit = { top: "coal", bottom: "coal", band: "coal", hair: "bun", skates: true, sleeve: 0.96, leg: 0.3, glove: "coal", shoe: "chalk" };
    const deep = view3(g, s), flip = flipped(m.b), dim = 0.7;
    athlete(deep, look, flip, { ...kit, ghost: dim, into: ice }); if (s.span > 0) ribbon(deep, -1, mix(look.clay, ice, 0.62), mix(look.edge, ice, 0.78)); deep.done(); for (const e of "RL") skate(deep, -1, 0.66, e);
    shadowOf(g, look, P, m.b, { strength: 0.14 * (1 - 0.7 * clamp((s.pitch - 40) / 40)) * (1 - 0.85 * clamp((0.2 - g.px) / 0.12)) });
    // the circle the glove runs on, wide and then small, measured on a level with it
    const track = (r, a, dash) => a > 0.01 && g.line([range(97, (i) => P([r * Math.cos((i / 96) * TAU), r * Math.sin((i / 96) * TAU), hand[2]]))], { stroke: look.edge, width: 1.3, dash, alpha: a * 0.8 });
    const rOut = ROUND.out / TAU, rIn = ROUND.in / TAU;
    track(rOut, s.small, [4, 5]); track(rIn, s.small, [4, 5]);
    ribbon(w, 1, look.clay, look.edge);
    const mitt = (p) => { const a = P(m.b.J.wristR), b = P(p), n = lerp(1.9, 1.3, m.k), e = [lerp(a[0], b[0], n), lerp(a[1], b[1], n)], f = [lerp(a[0], b[0], -0.25), lerp(a[1], b[1], -0.25)]; g.line([f, e], { stroke: look.edge, thick: 8.4 + g.px * 2.6, cap: "round" }).line([f, e], { stroke: look.clay, thick: 8.4, cap: "round" }).line([[a[0] - 1.6, a[1] - 1.8], [e[0] - 1.6, e[1] - 1.8]], { stroke: shade(look.clay, 0.22), thick: 2, cap: "round", alpha: 0.8 }); };
    athlete(w, look, m.b, { ...kit, hold: { R: mitt } });
    w.done(); for (const e of "RL") skate(w, 1, 0, e);

    // ---- how long the circles are, and the brackets that last one second each
    const say = (text, at, a, o = {}) => a > 0.02 && g.label(text, at, { size: 18, color: look.edge, alpha: a, ...o });
    if (s.ring > 0) { const q = P([0, -rOut - 8, hand[2]]); say(`${(ROUND.out / 100).toFixed(1)} m around`, [q[0], q[1] + 3], phase(s.ring, 0.5, 1), { bold: true }); }
    if (s.small > 0) { const c = P([0, 0, hand[2]]), a = phase(s.small, 0.6, 1), y = c[1] + 56; say(`${(ROUND.in / 100).toFixed(1)} m around`, [c[0], y - 12], a, { bold: true }); }
    if (s.count > 0) {
      const a = phase(s.count, 0.6, 1), x = 80, y = (t) => P([0, 0, between(m.k, (q) => q.hand[2]) + s.rise * t])[1], mark = (t0, t1, text) => { g.line([[[x - 5, y(t0)], [x, y(t0)], [x, y(t1)], [x - 5, y(t1)]]], { stroke: look.edge, width: 1.5, alpha: a }); say(text, [x + 5, (y(t0) + y(t1)) / 2 + g.px * 5], a, { bold: true, anchor: "start" }); };
      const h = clamp(s.hold); if (h < 0.5) { mark(0.02, 0.98, "4½ turns"); mark(1.62, 2.58, "1½ turns"); } else mark(0.6, 1.6, `${(OUT * m.R).toFixed(1)} turns\nin 1 second`);
    }
  },
  notes: {
    answer: "With her arms out, a skater's hands travel around a wide circle. Pulling them in makes that circle far shorter, so they get around it sooner. They are joined to her, so they drag the rest of her around faster too. The ice hardly slows her, so the turning she started with stays in her. Physicists call it angular momentum.",
    meet: [["Quadruple jumps", "The skater leaves the ice with arms open and snaps them shut in the air. Four turns have to fit into about two thirds of a second."], ["The end of a spin", "To stop neatly she throws her arms and free leg wide again. That slows her, and then the edge of the blade does the rest."], ["An office chair", "Sit on one that turns freely, hold a heavy book in each hand at arm's length, and have a friend start you slowly. Pull the books to your chest."], ["Dying stars", "The core of a big star can collapse to a ball about 20 kilometers wide. It ends up turning many times a second, for the same reason."]],
    number: ["342", "Turns per minute in the fastest spin on ice skates, by Olivia Oliver of Canada in 2015. That is 5.7 turns every second."],
    wrong: ["Pulling her arms in gives her an extra push around.", "Nothing outside her pushes. She pulls her hands toward her middle, and the turning she already had takes her around more often."],
    about: { name: "Figure skating spins", wiki: "https://en.wikipedia.org/wiki/Figure_skating_spins" }, see: ["motion/angular-momentum", "sports/fosbury-flop", "sports/pumping-a-swing"],
  },
};
