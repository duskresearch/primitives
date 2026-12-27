import { clamp, hash, lerp, mod, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { G, POSES, athlete, blend, body, echo, fist, middle, mown, push, shadowOf, swing, trail } from "./parts.mjs";

// A 3 meter swing, seen from the side, and a rider who stands and squats on it. Centimeters and seconds.
// Where her weight sits comes from her pose. The swing is then worked out from gravity, step by step.
const LONG = 300, TOP = 347, GRIP = 112, SQUAT = POSES.swingSquat, STAND = { ...POSES.swingStand, armL: [-34, 34, 96, 0], armR: [-34, 34, 96, 0] }, N = 20, D = 0.36;
const rider = (k, x) => body(blend(SQUAT, STAND, k), { at: [x, 0, 2], hands: { L: [0, 23, GRIP], R: [0, -23, GRIP] }, feet: { L: [0, 9, 2], R: [0, -9, 2] } });
// for each pose: how far back her hips sit so that she balances on the ropes, how far her middle is from the beam, and how hard she is to swing
const TABLE = range(N + 1, (i) => { let x = -18, b; for (let n = 0; n < 9; n++) { b = rider(i / N, x); x -= b.com[0]; } return { x, arm: LONG - b.com[2], heavy: b.parts.reduce((t, [p, m]) => t + m * (p[0] ** 2 + (LONG - p[2]) ** 2), 0) + 300 }; });
for (let n = 0; n < 6; n++) { const a = TABLE.map((q) => q.arm); for (let i = 1; i < N; i++) TABLE[i].arm = (a[i - 1] + 2 * a[i] + a[i + 1]) / 4; } // her hands shift on the ropes, her weight rises smoothly
const look2 = (k, f) => { const u = clamp(k) * N, i = Math.min(N - 1, Math.floor(u)); return lerp(TABLE[i][f], TABLE[i + 1][f], u - i); };
const ease = (u) => u * u * (3 - 2 * u), Q = Math.PI / 2;
/** Let go at `from` degrees. late: how far through the climb she stands up, 0 at the bottom, 90 at the top. She squats a quarter swing later. lazy: she never stands. */
const ride = (from, late, lazy) => {
  const at = [], peaks = [0], lows = [], dt = 1 / 400; let a = -rad(from), H = 0, stand = null, was = null;
  for (let i = 0; i < 4400; i++) {
    const u = mod(Math.atan2(a * 2.1, (H * 1e4) / 49000 / 1) - rad(late) + D, Math.PI), k = lazy ? 0 : u < 2 * D ? ease(u / 2 / D) : u < Q ? 1 : u < Q + 2 * D ? 1 - ease((u - Q) / 2 / D) : 0;
    const arm = look2(k, "arm"), I = look2(k, "heavy") / 1e4; H -= (G / 100) * (arm / 100) * Math.sin(a) * dt; H *= 1 - 0.015 * dt; const w = H / I, t = i * dt;
    if (i % 4 === 0) at.push([a, k, w]); const next = a + w * dt; if (next * a < 0) lows.push(t); if (was !== null && was * w < 0) peaks.push(t); if (stand === null && i > 60 && u >= D && u < D + 0.12 && a > -0.02) stand = [a, k]; was = w; a = next; if (peaks.length > 7 || Math.abs(a) > 1.5) break;
  }
  return { peaks, lows, stand: stand ?? [0, 0.5], T: (at.length - 1) / 100, at: (t) => { const v = clamp(t * 100, 0, at.length - 1.001), i = Math.floor(v); return [0, 1, 2].map((j) => lerp(at[i][j], at[i + 1][j], v - i)); } };
};
const RUN = ride(15, 0), [, , P2, P3, P4, P5] = RUN.peaks, [, , B3, B4] = RUN.lows, IDLE = ride((-RUN.at(P2)[0] * 180) / Math.PI, 0, true);
const tries = new Map(), trial = (late) => { const n = Math.round(late * 2) / 2; if (!tries.has(n)) tries.set(n, ride(24, n)); return tries.get(n); };
const high = (late) => { const m = trial(late); return Math.round(Math.abs(m.at(m.peaks[3] ?? m.T)[0] * 180) / Math.PI); };
// from the seat (x forward, z up the ropes) to the playground
const place = ([a]) => { const S = Math.sin(a), C = Math.cos(a), v = ([x, y, z]) => [x * C - z * S, y, x * S + z * C]; return { v, p: ([x, y, z]) => { const q = v([x, y, z - LONG]); return [q[0], q[1], q[2] + TOP]; } }; };
const person = (m) => { const b = rider(m[1], look2(m[1], "x")), { v, p } = place(m), all = (o, f) => Object.fromEntries(Object.entries(o).map(([k, q]) => [k, f(q)])); return { ...b, J: all(b.J, p), D: all(b.D, v), com: p(b.com) }; };
const dot = (m) => place(m).p([0, 0, LONG - look2(m[1], "arm")]);
/** What her legs push with, in times her own weight: gravity along the ropes, and what it takes to bend her path upward. */
const load = ([a, k, w]) => Math.cos(a) + (w * w * look2(k, "arm")) / G;
const TALLY = 62; // one times her weight, drawn in cm
const view3 = (g) => space(g, { yaw: 14, pitch: 8 }), X = "×";
const LIFT = Math.round(TABLE[0].arm - TABLE[N].arm), hard = load(RUN.at(B4)).toFixed(1), soft = load(RUN.at(P4)).toFixed(1);

export default {
  ask: "How can you swing higher when nobody pushes you?",
  opening: { T: P2, from: P2, ghost: 0, force: 0, both: 0, peaks: 0, strobe: 0, hand: 0, late: 0, dots: 1 },
  frame: [-300, -372, 600, 420], tall: [-215, -372, 430, 420],
  title: { set: { T: P5, from: P4, strobe: 1 }, at: "bl", room: [0.06, 0.02, 1, 0.715], frame: [-200, -366, 480, 368], tall: [-165, -368, 425, 400] },
  beats: [
    { say: "Nobody is pushing this swing. She squats on the seat and lets it carry her down. The dot marks the middle of her weight.", at: "r", set: {}, frame: [-230, -372, 390, 410], tall: [-168, -372, 306, 400] },
    { say: `At the very bottom she stands up. That lifts the dot ${LIFT} centimeters closer to the beam.`, at: "r", set: { T: B3 + 0.17, ghost: 1 }, frame: [-96, -222, 214, 226], tall: [-85, -222, 190, 226] },
    { say: "It carries her higher. The pale figure shows where she would have stopped if she had stayed down.", at: "bl", set: { T: P3 - 0.24, ghost: 1 }, frame: [-90, -352, 360, 330], tall: [-60, -352, 290, 350] },
    { say: "At the top, while the swing hangs still, she squats again.", at: "r", set: { T: P3 + 0.2 }, frame: [36, -236, 178, 168], tall: [44, -250, 166, 200] },
    { say: `Standing up at the bottom is hard work. The swing is fast here and curves upward, so the seat presses into her feet. Her legs push with ${hard} times her weight.`, at: "r", set: { T: B4, from: B4 - 0.42, force: 1 }, frame: [-92, -186, 214, 180], tall: [-88, -200, 176, 214] },
    { say: `Squatting at the top takes little back. The swing hangs still and leans over, so her legs carry only ${soft} times her weight.`, at: "br", set: { T: P4, from: B4 - 0.42, force: 1, both: 1 }, frame: [-268, -352, 420, 350], tall: [-292, -480, 424, 590] },
    { say: "A big push goes in\nand a small one comes out.\nWhat stays lifts her higher.", size: "l", at: "tl", room: [0.33, 0.02, 0.97, 1], set: { T: P5, from: 0, peaks: 1 }, frame: [-225, -368, 490, 420], tall: [-205, -455, 460, 795] },
  ],
  play: { say: "Drag the ring to choose where she stands up. The dotted lines show how high she starts. Find a spot where three passes bring her down.", at: "bl", set: { T: P5, from: P5, hand: 1, late: 0, peaks: 0 }, frame: [-245, -362, 530, 380], tall: [-205, -520, 460, 660] },
  handles: [{ key: "late", min: 0, max: 90, label: "Where she stands up", from: 8, value: (s) => `She stands up ${s.late < 8 ? "at the bottom" : s.late < 45 ? "on the way up" : "near the top"}. Three passes take her from 24 degrees to ${high(s.late)}`, at: (s, env) => { const q = trial(s.late).stand; return space({ look: env.look }, { yaw: 14, pitch: 8 }).p(dot(q)); } }],
  buttons: [{ name: "go", label: "Let her swing", from: 8, lasts: 4.9, set: {}, says: (s) => (high(s.late) > 26 ? `She swings higher on every pass and reaches ${high(s.late)} degrees` : high(s.late) > 22 ? "She swings no higher than she started" : `Every pass takes something out, and she sinks to ${high(s.late)} degrees`) }],
  thumb: 0, strip: [1, 2, 3, 6],
  draw(g, s, env) {
    const { look, view } = env, w = view3(g), P = w.p, [x0, , x1, y1] = view, FAR = P([0, 520, 0])[1];
    // ---- the playground: grass to the horizon, worn to bare earth where feet drag
    const grass = [[x0 - 5, FAR], [x1 + 5, FAR], [x1 + 5, Math.max(y1, FAR) + 5], [x0 - 5, Math.max(y1, FAR) + 5]], earth = mix(look.ash, look.ground, 0.52);
    g.with({ clip: grass }, () => {
      g.poly(grass, { fill: shade(look.ground, -0.12) }); mown(g, look, w, { wide: 150, from: -75 });
      const bare = (k) => range(60, (i) => { const a = (i / 60) * Math.PI * 2, r = 1 + 0.07 * Math.sin(3 * a + 1) + 0.05 * Math.sin(5 * a); return P([k * 96 * r * Math.cos(a), k * 44 * r * Math.sin(a), 0]); });
      g.poly(bare(1), { fill: mix(earth, look.ground, 0.45) }).poly(bare(0.8), { fill: earth });
      const tufts = [[], []]; for (let i = 0; i < 620; i++) { const x = (hash(i, 1) - 0.5) * 900, y = 330 - 460 * hash(i, 2) ** 0.8, c = P([x, y, 0]); if ((x / 102) ** 2 + (y / 48) ** 2 < 1 || c[0] < x0 - 8 || c[0] > x1 + 8) continue; for (const k of [-1, 0, 1]) { const l = k * 1.7 + (hash(i, 3 + k) - 0.5) * 1.6, up = 4.4 + 3 * hash(i, 7 + k); tufts[i % 2].push([[c[0] + k * 0.8 - 0.42, c[1]], [c[0] + k * 0.8 + l, c[1] - up], [c[0] + k * 0.8 + 0.42, c[1]]]); } }
      tufts.forEach((t, i) => { for (let n = 0; n < t.length; n += 60) g.poly(t.slice(n, n + 60), { fill: i ? shade(look.turf, 0.2) : shade(look.ground, -0.3), alpha: clamp(1.3 - g.px * 1.4, 0.3, 1) }); });
    });
    g.line([[x0, FAR], [x1, FAR]], { stroke: look.edge, width: 1, alpha: 0.5 });

    if (env.tall) { // on a tall screen there is more grass in front, and trees behind
      const near = [[], []]; for (let i = 0; i < 520; i++) { const x = (hash(i, 21) - 0.5) * 800, y = 26 + 330 * hash(i, 22), k = 1 + y / 260; if (x < x0 - 8 || x > x1 + 8 || y > y1 + 8) continue; for (const n of [-1, 0, 1]) { const l = (n * 1.8 + (hash(i, 23 + n) - 0.5) * 1.6) * k, up = (4.6 + 3 * hash(i, 27 + n)) * k; near[i % 2].push([[x + n * 0.8 - 0.5 * k, y], [x + n * 0.8 + l, y - up], [x + n * 0.8 + 0.5 * k, y]]); } }
      near.forEach((t, i) => { for (let n = 0; n < t.length; n += 60) g.poly(t.slice(n, n + 60), { fill: i ? shade(look.turf, 0.12) : shade(look.ground, -0.3), alpha: 0.6 }); });
    }
    trees(g, look, FAR, env.tall ? 900 : 104);

    // ---- who is where: the story's run, or the reader's
    const mine = trial(s.late), end = mine.peaks[3] ?? mine.T, since = env.since?.go ?? Infinity, tm = Math.min(since, end), h = s.hand, A = RUN.at(s.T), B = mine.at(tm), m = h > 0 ? A.map((v, i) => lerp(v, B[i], h)) : A;
    const b = person(m), pale = (k) => mix(look.air, look.ground, k);

    // ---- the frame, cut open on our side so that nothing stands in front of her
    const f = view3(g), back = 84;
    for (const k of [-1, 1]) f.tube({ points: range(5, (i) => [(k * i * 122) / 4, back + i * 5, TOP + 2 - (i * (TOP + 2)) / 4]), r: 5, color: shade(look.ash, -0.16), edge: look.edge });
    f.tube({ points: [[-56, back + 11, 186], [56, back + 11, 186]], r: 3.6, color: shade(look.ash, -0.22), edge: look.edge }); f.done();
    for (const k of [-1, 1]) { const q = P([k * 122, back + 20, 0]); g.shadow([q[0] + 6, q[1] + 1], 20, 3.4, 0.5); }
    shadowOf(g, look, P, b, { strength: 0.4 });
    { const c = P([place(m).p([0, 0, 0])[0] + 0.62 * place(m).p([0, 0, 0])[2], 0.3 * place(m).p([0, 0, 0])[2], 0]); g.ellipse(c, 13, 3, { fill: look.shadow, alpha: 0.35 }); }

    // ---- earlier moments, flat and pale behind her
    const past = (q, k, a = 1) => { if (a < 0.01) return; const { p } = place(q), c = pale(k); g.with({ alpha: a }, () => { for (const y of [-23, 23]) g.line([P([0, y, TOP]), P(p([0, y, 0]))], { stroke: c, thick: 1.6 }); g.poly([[-9, -27], [9, -27], [9, 27], [-9, 27]].map(([x, y]) => P(p([x, y, 0]))), { fill: c, stroke: c, width: 2 }); echo(g, look, P, person(q), { color: c }); }); };
    if (s.strobe > 0) range(5, (i) => past(RUN.at(P4 + (P5 - P4) * [0.2, 0.36, 0.5, 0.64, 0.8][i]), 0.86 - i * 0.07, s.strobe * (1 - h)));
    if (s.peaks > 0) RUN.peaks.slice(1, 5).forEach((t, i) => past(RUN.at(t), 0.84 - i * 0.07, phase(s.peaks, i * 0.16, 0.5 + i * 0.16)));
    if (s.ghost > 0 && s.T > P2) past(IDLE.at(Math.min(s.T, P3 + 0.25) - P2), 0.42, s.ghost);
    if (s.both > 0) past(RUN.at(Math.min(s.T, B4)), 0.55, s.both);

    // ---- the path of her middle: down the long way, one step up at the bottom, up the short way
    const flight = (r) => ({ T: r.T, at: (t) => dot(r.at(t)) }), dash = { every: 0.05, thick: 2.6, thread: 0.35 };
    if (s.T - s.from > 0.03) trail(g, look, P, flight(RUN), { ...dash, from: s.from, to: s.T });
    if (h > 0) {
      const a = phase(h, 0.5, 1); for (const k of [-1, 1]) g.line([P([0, 0, TOP]), P(place([rad(24 * k), 0]).p([0, 0, 18]))], { stroke: look.chalk, width: 1.3, dash: [3, 6], alpha: 0.75 * a });
      if (tm * a > 0.03) trail(g, look, P, flight(mine), { ...dash, from: 0, to: tm * a });
      if (since > 60) past(mine.at(0), 0.72, a);
    }

    // ---- the swing and its rider
    w.cylinder({ at: [0, -40, TOP + 6], r: 8, h: back + 52, axis: "y", color: look.ash, edge: look.edge, layer: 2 });
    swing(w, look, { at: [0, 0, TOP], long: LONG, angle: m[0], frame: false });
    const v = m[2] * 90 * Math.cos(m[0]); athlete(w, look, b, { top: "clay", bottom: "coal", band: "chalk", shoe: "chalk", hair: "tail", fall: [-v / 160, 0, -1] });
    w.done();
    { const c = P([0, -40, TOP + 6]); for (const [r, a] of [[6, 0.5], [4.1, 0.6], [2.2, 0.7]]) g.ellipse([c[0] + 0.4, c[1]], r * 0.98, r, { stroke: shade(look.ash, -0.42), width: 1, alpha: a }); g.circle(c, 0.8, { fill: shade(look.ash, -0.5) }); for (const y of [-23, 23]) for (const d of [-1.3, 1.3]) g.line([P([0, y + d, TOP + 15]), P([0, y + d, TOP - 1])], { stroke: look.edge, thick: 2.9 }).line([P([0, y + d, TOP + 14.6]), P([0, y + d, TOP - 1])], { stroke: look.chalk, thick: 2 }); }
    { const { p } = place(m), a = P(p([0, -23, GRIP])), up = P(p([0, -23, GRIP + 1])); fist(g, look, a, [up[0] - a[0], up[1] - a[1]], { scale: 0.92 }); }
    middle(g, look, P(dot(m)), 6.2);

    // ---- the push of her legs, drawn along the ropes and as long as it is strong. The chalk mark is her own weight.
    const legs = (q, a, name = true) => { if (a < 0.01) return; const { p } = place(q), n = load(q), side = -50, foot = P(p([side, -23, 2])), tip = P(p([side, -23, 2 + TALLY * n * a])), one = [side - 9, side + 9].map((x) => P(p([x, -23, 2 + TALLY]))); g.line([foot, P(p([side, -23, 2 + TALLY]))], { stroke: look.chalk, thick: 7, alpha: 0.22 * a, cap: "butt" }); push(g, look, foot, [tip[0] - foot[0], tip[1] - foot[1]], { thick: 7 * clamp(a * 2.5) }); g.line(one, { stroke: look.chalk, thick: 1.5, alpha: a, cap: "round" }); const t = P(p([side - 15, -23, 2 + TALLY * Math.min(0.5, n * 0.45)])), up = P(p([side - 13, -23, 2 + TALLY])); g.label(`${n.toFixed(1)} ${X}`, name && t[1] - up[1] < 21 * g.px ? [t[0], up[1] + 21 * g.px] : t, { size: 20, bold: true, anchor: "end", alpha: phase(a, 0.6, 1) }); if (name) g.label("her weight", up, { size: 14, anchor: "end", alpha: phase(a, 0.6, 1) }); };
    if (s.force > 0) { if (s.both > 0 && s.T > B4) legs(RUN.at(B4), s.both, !env.tall); legs(A, s.force); }
  },
  notes: {
    answer: "She stands up at the bottom of each pass and squats at the top. At the bottom the swing moves fast along a curve and presses her hard into the seat, so standing takes a strong push from her legs. At the top the press is weak, so squatting gives little back. The difference stays in the swing.",
    meet: [["Kiiking", "In this Estonian sport the ropes are steel bars, and riders, strapped in by the feet, squat and stand until they go right over the top. The record swing is 7.43 meters long."], ["Skateboard ramps", "Skaters crouch before the curve and stand up through it. They gain height on every crossing without pushing off the ground."], ["Sitting on a swing", "Leaning back with your legs out, then tucking in, also works, and it is the safe way on a playground. It helps most while the swing is small, and standing up helps more once it is high."]],
    number: [`${LIFT} cm`, "How far this rider lifts the middle of her weight each time she stands. It is the only thing that drives the swing."],
    about: { name: "Swing (seat)", wiki: "https://en.wikipedia.org/wiki/Swing_(seat)" }, see: ["mechanics/pendulum", "motion/angular-momentum", "sports/spin"],
  },
};
/** Trees along the far edge of the playground, two rows of them, up to x = end. */
function trees(g, look, y, end) {
  for (const [row, step, tall, tone] of [[1, 46, 96, -0.07], [2, 34, 54, -0.14]]) {
    const L = []; for (let i = -26; i * step < end; i++) { const x = i * step + 22 * hash(i + 60, row), h = tall * (0.55 + 0.45 * hash(i + 60, row + 4)) * Math.min(1, (end - x) / 90 + 0.25), r = h * 0.36; if (x + r * 1.3 > end) continue; for (const [dx, dy, k] of [[0, 0.64, 1], [-0.7, 0.42, 0.85], [0.75, 0.4, 0.8], [0.1, 0.24, 0.95]]) { const c = [x + dx * r, y - h * dy]; L.push(range(22, (n) => { const a = (n / 22) * Math.PI * 2, q = r * k * (1 + 0.05 * Math.sin(5 * a + i)); return [c[0] + q * Math.cos(a), Math.min(y, c[1] + q * Math.sin(a))]; })); } L.push([[x - r, y], [x - r, y - h * 0.3], [x + r, y - h * 0.3], [x + r, y]]); }
    for (let n = 0; n < L.length; n += 40) g.poly(L.slice(n, n + 40), { fill: shade(look.ground, tone) });
  }
}
