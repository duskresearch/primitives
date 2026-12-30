// A finger on a doorbell. Both muscles of the upper arm pull toward the shoulder, one above the elbow's hinge and one below it, so one bends the arm and the other pushes the button.
import { add, clamp, dist, lerp, perp, phase, polar, rad, range, solve, sub, TAU, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { arm, armAt, bulge, CM, ribbon, wax } from "./parts.mjs";

// ---- The arm. The upper arm never moves on this page. Only the elbow turns: `fore` is the direction of the forearm in degrees.
const BENT = -128, PRESSED = -64.6, pose = (fore) => wrap(armAt({ at: [0, 0], upper: 15, fore, hand: -18 }));
/** The tendon of the triceps runs around the back of the elbow like a rope on a wheel, so it always pulls about 2.2 cm from the hinge. b becomes the place where it meets the wheel. */
function wrap(A) {
  const { a, b } = A.triceps, d = sub(a, A.E), q = sub(b, A.E), r = Math.hypot(...q), t = Math.atan2(d[1], d[0]) - Math.acos(r / Math.hypot(...d)), end = Math.atan2(q[1], q[0]), turn = Math.max(0, t - end + (t < end - 1 ? TAU : 0));
  return { ...A, triceps: { a, b: polar(r, t, A.E), wrap: r * turn, round: range(13, (i) => polar(r, t - (turn * i) / 12, A.E)) } };
}
const span = ({ a, b, wrap = 0 }) => dist(a, b) + wrap, pad = (A) => A.H(500, 12), HOME = pose(-90), E = HOME.E, REACH = dist(HOME.tip, E);
const TOP = { tendons: [90, 150], rest: 560, thick: 62, name: "biceps" }, LOW = { tendons: [30, 120], rest: 520, thick: 58, name: "triceps" };
// what the numbers in the words come from: how much the triceps shortens over the swing, and how far the fingertip travels
const SHORTER = (span(pose(BENT).triceps) - span(pose(-66).triceps)) / CM, SWEEP = (REACH * rad(-66 - BENT)) / CM;
const told = (s) => `The elbow is at ${Math.round(165 + s.fore)} degrees${s.fore > -66 ? ", and the bell rings" : `. The fingertip is ${Math.round((REACH * rad(-66 - s.fore)) / CM)} centimeters from the bell`}`;
/** The end of a muscle's red part, where it turns to tendon near the elbow. This is what the reader holds. */
const endOf = (m, tendon) => add(m.b, unit(sub(m.a, m.b)), tendon * 0.92 - (m.wrap ?? 0));

/** A muscle and its two tendons. Same look as the shared one, but its middle can fold (fold 0 to 1), as a soft thing does when it is pushed. */
function band(g, look, { a, b, wrap = 0, round = [b] }, { tendons, rest, thick, name }, pull, fold = 0) {
  const u = unit(sub(b, a)), n = perp(u), L = dist(a, b) + wrap - tendons[0] - tendons[1], W = bulge(L, rest, thick) * (1 - 0.2 * fold), c = mix(shade(look.muscle, -0.2), mix(look.muscle, look.blood, 0.34), pull);
  const mid = (x) => add(add(a, u, tendons[0] + x * L), n, -W * 0.3 * Math.sin(Math.PI * clamp(x)) * (1 - fold) + fold * 78 * Math.sin(3 * TAU * 0.5 * x) * Math.sin(Math.PI * clamp(x)) ** 0.4);
  const X = range(61, (i) => i / 60), line = X.map(mid), half = (x) => W * Math.sin(Math.PI * clamp(x)) ** 0.72, cord = mix(look.bone, look.muscle, 0.12), tw = thick * 0.2;
  wax(g, ribbon([a, mid(0.05), mid(0.1)], (v) => tw * (1 + v * 0.6)), cord, { depth: tw * 0.6 }); wax(g, ribbon([mid(0.9), mid(0.95), ...round], (v) => tw * (1.6 - 0.6 * v)), cord, { depth: tw * 0.6 });
  if (pull > 0.02) g.with({ alpha: 0.5 * pull }, () => g.glow(mid(0.5), L * 0.62, look.blood, 0.32));
  wax(g, ribbon(line, half), c, { depth: W * 0.5, steps: 5, width: 1.5 });
  const N = line.map((_, i) => perp(unit(sub(line[Math.min(60, i + 1)], line[Math.max(0, i - 1)]))));
  g.line(range(9, (k) => { const v = ((k + 1) / 10) * 2 - 1; return X.slice(3, 58).map((x, i) => add(line[i + 3], N[i + 3], half(x) * v * 0.96)); }), { stroke: shade(c, -0.42), width: 0.9, alpha: 0.55 });
  if (fold < 0.5) { const d = sub(line[34], line[26]), p = line[30]; g.type(name, p, 40, { italic: true, fill: shade(c, -0.72), rot: Math.atan2(d[1], d[0]), track: 3, alpha: 1 - 2 * fold }); }
}

// ---- The door, cut through, with an old mechanical bell: the button's rod goes through the wood and knocks a hammer against a dome.
const FACE = 1228, IN = 1284, OUT = 1392, BY = -962, TRAVEL = 28, PIVOT = [1432, -1104];
function door(g, look, push) {
  const wood = mix(shade(look.muscle, -0.42), look.bone, 0.16), brass = mix(look.nerve, look.bone, 0.14), y0 = -4000, y1 = 4000;
  g.rect(IN, y0, OUT - IN, y1 - y0, { fill: wood }).with({ clip: [[IN, y0], [OUT, y0], [OUT, y1], [IN, y1]] }, () => {
    for (let k = 0; k < 7; k++) g.line(through(range(116, (i) => [IN + 9 + k * 15 + 5 * Math.sin(i * 0.7 + k * 1.9) + 3 * Math.sin(i * 1.9 + k), -3620 + i * 60]), 4), { stroke: shade(wood, -0.35), width: 1, alpha: 0.7 });
  });
  g.line([[[IN, y0], [IN, y1]], [[OUT, y0], [OUT, y1]]], { stroke: look.edge, width: 1.6 }).line([[IN + 4, y0], [IN + 4, y1]], { stroke: shade(wood, 0.3), width: 1.2, alpha: 0.8 });
  g.rect(IN, BY - 17, OUT - IN, 34, { fill: look.deep, stroke: look.edge, width: 1 }); // the hole for the rod
  const rod = push, lean = Math.atan2(rod, BY - PIVOT[1]), head = add(PIVOT, [Math.sin(lean), Math.cos(lean)], 288), ring = clamp((push - TRAVEL * 0.72) / (TRAVEL * 0.28));
  // the dome, on its post
  const DC = [1500, -700], dome = (r, d) => range(33, (i) => { const a = -Math.PI / 2 + (i / 32) * Math.PI; return [DC[0] + d * Math.cos(a), DC[1] + r * Math.sin(a)]; });
  if (ring > 0) for (let k = 0; k < 4; k++) g.arc([DC[0] + 20, DC[1]], 176 + k * 46, -0.52, 0.52, { stroke: look.ink, width: 2.6 - k * 0.45, alpha: ring * (1 - k * 0.22), cap: "round" });
  wax(g, [[OUT, DC[1] - 13], [DC[0] + 128, DC[1] - 13], [DC[0] + 128, DC[1] + 13], [OUT, DC[1] + 13]], shade(brass, -0.35), { depth: 7 });
  wax(g, dome(136, 112), brass, { depth: 46, steps: 6, width: 1.5 }); g.line([[DC[0] - 1, DC[1] - 136], [DC[0] - 1, DC[1] + 136]], { stroke: shade(brass, 0.45), width: 2.4 });
  g.line(range(17, (i) => polar(1, -1.32 + i * 0.05)).map(([x, y]) => [DC[0] + 92 * x, DC[1] + 114 * y]), { stroke: shade(brass, 0.75), thick: 8, cap: "round", alpha: 0.75 });
  wax(g, range(20, (i) => polar(17, (i / 20) * TAU, [DC[0] + 118, DC[1]])), shade(brass, -0.1), { depth: 8 });
  // rod, hammer, bracket
  wax(g, [[FACE + 24 + rod, BY - 9], [OUT + 32 + rod, BY - 9], [OUT + 32 + rod, BY + 9], [FACE + 24 + rod, BY + 9]], shade(brass, -0.12), { depth: 6 });
  wax(g, [[OUT, PIVOT[1] - 26], [PIVOT[0] + 6, PIVOT[1] - 16], [PIVOT[0] + 6, PIVOT[1] + 16], [OUT, PIVOT[1] + 26]], shade(brass, -0.4), { depth: 7 });
  wax(g, ribbon([PIVOT, head], (v) => 9 - 2 * v), brass, { depth: 5 }); wax(g, range(24, (i) => polar(25, (i / 24) * TAU, head)), shade(brass, 0.05), { depth: 12 }); wax(g, range(16, (i) => polar(12, (i / 16) * TAU, PIVOT)), shade(brass, 0.2), { depth: 5 });
  // outside: the round brass surround, the button in it
  const x = FACE + push; wax(g, through([[x + 4, BY - 40], [x - 1, BY], [x + 4, BY + 40], [x + 14, BY + 47], [x + 60, BY + 47], [x + 60, BY - 47], [x + 14, BY - 47]], 5, true), look.bone, { depth: 15, steps: 4, width: 1.4 });
  wax(g, through([[IN, BY - 122], [IN - 14, BY - 116], [IN - 27, BY - 78], [IN - 27, BY - 54], [IN - 6, BY - 50], [IN, BY - 50]], 4, true), brass, { depth: 9 }); wax(g, through([[IN, BY + 122], [IN - 14, BY + 116], [IN - 27, BY + 78], [IN - 27, BY + 54], [IN - 6, BY + 50], [IN, BY + 50]], 4, true), brass, { depth: 9 });
}
/** The rest of the person: one flat shape, running off the page on the left. */
const TORSO = [[-3000, -4000], [-330, -4000], ...through([[-330, -1500], [-322, -900], [-300, -560], [-226, -330], [-96, -176], [40, -106], [92, -30], [96, 90], [120, 260], [142, 520], [150, 1000], [140, 1500]], 8), [140, 4000], [-3000, 4000]];

export default {
  ask: "A muscle can only pull. So how does your arm push a doorbell?",
  opening: { fore: -66, act: 0, both: 0, fold: 0, fan: 0, pins: 0 },
  frame: [0, -1130, 1660, 1540], tall: [380, -1150, 1270, 1580],
  title: { set: { fore: PRESSED, act: -1 }, frame: [222, -1200, 2480, 1600], tall: [380, -1600, 1270, 2040], at: "r", room: [0, 0, 1, 1] },
  beats: [
    { say: "The biceps, on top of the arm, gets shorter. It pulls the forearm in, and the finger backs away from the bell.", at: "l", on: "body", set: { fore: -120, act: 1 }, frame: [-60, -960, 1420, 1420], tall: [-40, -1330, 1120, 1860] },
    { say: "A muscle that tried to push\nwould fold up like a rope.", at: "tl", size: "l", set: { fore: -96, fold: 1 }, frame: [40, -230, 880, 520], tall: [96, -190, 560, 560] },
    { say: "So a second muscle, the triceps, runs underneath. Both pull toward the shoulder. The biceps is fastened above the elbow's hinge and the triceps below it, so they turn the forearm opposite ways.", at: "bl", set: { fore: -90, pins: 1, both: 0.35 }, frame: [440, -210, 700, 610], tall: [270, -760, 850, 1330] },
    { say: `The triceps pulls close to the hinge, so a small pull makes a big swing. While it gets ${SHORTER.toFixed(1)} centimeters shorter, the fingertip travels ${Math.round(SWEEP)}.`, at: "l", on: "body", set: { fan: 1, act: -1 }, frame: [-160, -1130, 1500, 1560], tall: [-160, -1720, 1440, 2240] },
    { say: "When both pull at once, neither wins. The elbow goes stiff, and the whole arm holds still. Partners like these are called antagonistic muscles.", at: "bl", set: { fore: -72, both: 1 }, frame: [150, -330, 980, 700], tall: [330, -640, 760, 1120] },
    { say: "Then the biceps eases off and the triceps keeps pulling. It pulls the short end of the forearm back, so the long end swings forward and pushes the bell.", at: "r", set: { fore: PRESSED, act: -1 }, frame: [0, -1130, 1660, 1540], tall: [380, -1600, 1270, 2040], room: [0, 0.02, 0.7, 1] },
  ],
  play: { say: "Tug a muscle toward the shoulder. Find the one that rings the bell.", at: "r", set: { fore: -84, act: 0 }, frame: [-110, -1130, 1770, 1540], tall: [60, -1960, 1590, 2460], room: [0, 0.02, 0.7, 1] },
  handles: [
    { keys: ["fore", "act"], ranges: [[BENT, PRESSED], [-1, 1]], label: ["Elbow, bent by the biceps, in degrees", null], from: 7, value: told, at: (s) => endOf(pose(s.fore).biceps, 150),
      drag: (p, s) => { const L = dist(pose(s.fore).biceps.a, p) + 138, f = clamp(solve((v) => span(pose(v).biceps) - L, BENT - 20, PRESSED + 10), BENT, PRESSED); return { fore: Math.min(s.fore, f), act: 1 }; } },
    { keys: ["fore", "act"], ranges: [[BENT, PRESSED], [-1, 1]], label: ["Elbow, straightened by the triceps, in degrees", null], from: 7, value: told, at: (s) => endOf(pose(s.fore).triceps, 120),
      drag: (p, s) => { const L = dist(pose(s.fore).triceps.a, p) + 110, f = clamp(solve((v) => span(pose(v).triceps) - L, BENT - 20, PRESSED + 10), BENT, PRESSED); return { fore: Math.max(s.fore, f), act: -1 }; } },
  ],
  draw(g, s, env) {
    const { look } = env, A = pose(s.fore), top = clamp(Math.max(s.act, s.both)), low = clamp(Math.max(-s.act, s.both)), push = clamp(pad(A)[0] - FACE, 0, TRAVEL);
    door(g, look, push);
    // ---- the swing: the same forearm at eight moments, fanned out from where it is now
    if (s.fan > 0.001) {
      for (let k = 0; k < 8; k++) { const f = lerp(s.fore, lerp(BENT, -73, k / 7), s.fan); arm(g, look, { pose: pose(f), bones: false, muscles: false }); }
    }
    arm(g, look, { pose: A, bones: false, muscles: false });
    g.poly(TORSO, { fill: look.body });
    arm(g, look, { pose: A, skin: false, muscles: false });
    band(g, look, A.triceps, LOW, low); band(g, look, A.biceps, TOP, top, s.fold);
    // ---- the hinge, marked with a brass pin as on a teaching model
    const brass = mix(look.nerve, look.bone, 0.14); wax(g, range(28, (i) => polar(23, (i / 28) * TAU, E)), brass, { depth: 9, steps: 4 }); g.line([add(E, polar(13, -0.6)), add(E, polar(-13, -0.6))], { stroke: shade(brass, -0.6), thick: 5 });
    if (s.pins > 0) for (const [m, up] of [[A.biceps, 1], [A.triceps, -1]]) { // which way each one pulls, and where it holds on
      const d = unit(sub(m.a, m.b)), n = [-d[1] * up, d[0] * up], L = 190 * phase(s.pins, 0.35, 1), from = add(add(m.b, d, 6), n, 46); if (L > 6) g.arrow(from, add(from, d, L), { stroke: look.ink, width: 5, head: 20 });
    }
    if (s.fan > 0.001) {
      const a = (f) => { const t = sub(pose(f).tip, E); return Math.atan2(t[1], t[0]); }, a0 = a(BENT), a1 = lerp(a0, a(-66), phase(s.fan, 0.4, 1)), R = REACH + 34;
      if (a1 - a0 > 0.02) { g.arc(E, R, a0, a1, { stroke: look.ink, width: 2 }); for (const v of [a0, a1]) g.line([polar(R - 13, v, E), polar(R + 13, v, E)], { stroke: look.ink, width: 2 }); }
      const k = phase(s.fan, 0.75, 1); g.label(`${Math.round(SWEEP)} cm`, polar(R + 74, lerp(a0, a(-66), 0.34), E), { size: 19, color: look.ink, alpha: k });
      const B = pose(BENT).triceps, d = unit(sub(A.triceps.a, A.triceps.b)), n = [-d[1], d[0]], e = add(endOf(A.triceps, 60), n, -92), L = SHORTER * CM; // the same stretch, laid beside the tendon
      g.with({ alpha: k }, () => g.line([e, add(e, d, -L)], { stroke: look.ink, width: 2 }).line([[add(e, n, 11), add(e, n, -11)], [add(add(e, d, -L), n, 11), add(add(e, d, -L), n, -11)]], { stroke: look.ink, width: 2 })); g.label(`${SHORTER.toFixed(1)} cm`, add(add(e, d, -L / 2), n, -Math.max(52, 27 * g.px)), { size: 19, color: look.ink, alpha: k });
    }
  },
  notes: {
    answer: "With a muscle that pulls on the other side of the elbow. The triceps, under the upper arm, is fastened to the short end of the forearm, behind the hinge. When it pulls that end back toward the shoulder, the long end swings forward and the finger pushes. The biceps does the reverse and bends the arm.",
    meet: [
      ["The funny bone", "The point of your elbow is the short end of the lever. The triceps is fastened there. The tingle when you bump it comes from a nerve that passes right beside it."],
      ["Push-ups", "The triceps does much of the work. It pulls the whole way up, and it goes on pulling on the way down to slow you."],
      ["A cat's claws", "At rest a stretchy band holds each claw back. To bring them out, the cat pulls on a tendon under the toe."],
      ["Shaking hands", "Grip hard and your elbow stiffens. Muscles on both sides are pulling against each other, and nothing moves."],
    ],
    number: [`${SHORTER.toFixed(1)} cm`, `How much the triceps shortens in this drawing to swing the fingertip ${Math.round(SWEEP)} centimeters.`],
    wrong: ["Some muscles pull and others push.", "All of them only pull. Whether you push or pull depends on which side of the joint the muscle is fastened to."],
    about: { name: "Anatomical terms of muscle", wiki: "https://en.wikipedia.org/wiki/Anatomical_terms_of_muscle" }, see: ["mechanics/leverage", "body/muscle-fiber", "body/joints", "body/reflex"],
  },
};
