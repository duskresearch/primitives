// Two boards cut open along a wood screw. A thread that bites in both boards holds them apart. A wide hole in the top one lets the head pull the gap shut.
// The bottom board is fixed: its top is z = 0. h is the height of the screw's head, and everything else follows from it. 1 unit is 1 mm.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { box, cast, chalkArrow, timbers, trace, tree } from "./parts.mjs";
import { profile, reach, screw } from "./_screw.mjs";

const LEN = 50, R = 2.85, CREST = R * 1.06, CORE = R * 0.66, HEAD = 6, PITCH = 3, TOP = 18, GAP = 6, XL = -42, XR = 27, DEEP = 43, BACK = 36, NARROW = CORE, WIDE = 3.7, OUT = 150;
const SCREW = profile({ len: LEN, r: R, pitch: PITCH, head: HEAD, thread: 0.9 });
const LOWER = [box(XL, XR, 0, BACK, -DEEP, 0)], UPPER = [box(XL, XR, 0, BACK, 0, TOP)];
const RED = tree({ at: [18, -96], gap: 5.5, seed: 4, sway: 9 }), PALE = tree({ at: [-10, 74], gap: 4.5, seed: 9, sway: 6 });

// ---- The story, by place u: one whole number for each screen
const keys = (u, k) => { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], smooth(part(u, k[i][0], k[i + 1][0]))); };
const H = [[0, 24], [0.12, 24], [1, 61], [2, 40], [3, 24], [3.05, 24], [3.5, OUT], [4.35, OUT], [5, 24], [5.15, 24], [5.85, 18], [8, 18]];
const BIT = [[0, 130], [3.42, 130], [3.95, 1], [4.05, 1], [4.4, 130]], DRIVER = [[0, 110], [0.3, 110], [0.75, 0], [6.1, 0], [6.7, 110], [7.2, 110], [7.8, 0]];
const YAW = [[0, 27], [1, 14], [2, 27], [3, 8], [4, 30], [5, 20], [6, -24], [7, 7], [8, 24]], PITCH_ = [[0, 23], [1, 15], [2, 20], [3, 9], [4, 26], [5, 17], [6, 17], [7, 8], [8, 18]];
/** Everything the drawing needs at this moment. In a narrow hole the thread holds the top board, so the gap can't change. In a wide one the head pushes the board down. */
function now(s) {
  const u = s.u, mine = clamp(u - 7), cut = u < 3.95 ? keys(u, BIT) : 1, wide = mine ? lerp(1, s.wide, mine) : 1, bore = u < 3.95 ? 0 : wide, asked = lerp(keys(u, H), s.h, smooth(mine));
  const gap = lerp(GAP, clamp(asked - TOP, 0, GAP), bore), h = Math.max(asked, TOP + gap), turned = h < LEN ? 74 - h : lerp(Math.max(0, 74 - h), 24, bore);
  return { u, h, gap, cut, bore, spin: (360 / PITCH) * turned, r: lerp(NARROW, WIDE, bore) };
}
const see = (u, g = { look: {} }) => space(g, { yaw: keys(u, YAW), pitch: keys(u, PITCH_) });
const on = (u, [x, z], w, h, dx = 0, dy = 0) => { const q = see(u).p([x, 0, z]); return [q[0] - w / 2 + dx, q[1] - h / 2 + dy, w, h]; };

/** Half of a round hole, seen in the cut face: from z0 up to z1, r wide, with a cone at its bottom if it stops there, and a wider mouth for the screw's head. */
function hole(w, look, color, z0, z1, r, { mouth = 0, blind = false } = {}) {
  if (z1 - z0 < 0.05) return;
  const N = 12, rows = [...(blind ? [[0.02, z0 - r * 0.6]] : []), [r, z0], ...(mouth > r ? [[r, Math.max(z0, z1 - (mouth - r))], [mouth, z1]] : [[r, z1]])], at = (q, a, z) => [q * Math.cos(a), q * Math.sin(a), z];
  w.paint([0, 0, z0], () => {
    const g = w.g, dark = mix(color, look.edge, 0.42);
    for (let k = 1; k < rows.length; k++) for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI, b = ((i + 1) / N) * Math.PI, m = (a + b) / 2, n = [-Math.cos(m), -Math.sin(m), 0]; if (!w.faces(n)) continue;
      const c = shade(dark, 0.3 * Math.cos(m) - 0.1); g.poly([at(rows[k - 1][0], a, rows[k - 1][1]), at(rows[k - 1][0], b, rows[k - 1][1]), at(rows[k][0], b, rows[k][1]), at(rows[k][0], a, rows[k][1])].map(w.p), { fill: c, stroke: c, width: 0.7 });
    }
    const side = (e) => rows.map(([q, z]) => w.p([e * q, 0, z])), last = rows.at(-1);
    g.line([side(-1), side(1), range(13, (i) => w.p(at(last[0], (i / 12) * Math.PI, last[1])))], { stroke: look.edge, width: 1.2 });
  }, { layer: 1 });
}
/** The gap, looked into: the top of the lower board tinted with chalk, dark under the upper one, and paler where you see out at the end. */
function air(w, look, gap, e) {
  w.paint([0, 0, 0], () => {
    const g = w.g, up = w.p([0, 0, gap]), low = w.p([0, 0, 0]), floor = [[XL, 0, 0], [XR, 0, 0], [XR, BACK, 0], [XL, BACK, 0]].map(w.p), deep = (k) => g.linear(up, low, [[0, mix(look.chalk, look.edge, 0.66)], [0.42, mix(look.chalk, look.edge, 0.2 + k)], [1, shade(look.chalk, 0.1 - k)]]);
    for (const [q, k] of [[[[e, 0, 0], [e, BACK, 0], [e, BACK, gap], [e, 0, gap]], 0.12], [[[XL, 0, 0], [XR, 0, 0], [XR, 0, gap], [XL, 0, gap]], 0]]) { const p = q.map(w.p); g.poly(p, { fill: mix(look.ground, look.chalk, 0.5) }).with({ clip: p }, () => g.poly(floor, { fill: deep(k), stroke: look.edge, width: 1 })).poly(p, { stroke: look.edge, width: 1 }); }
  }, { layer: 1 });
}
/** A twist drill with its real grooves. at the point of its tip. */
function drill(w, look, z, r, spin) {
  const N = 36, long = 74, lead = 34, body = (a) => { const t = (((a / Math.PI) % 1) + 1) % 1; return t > 0.12 && t < 0.62 ? 1 - 0.52 * Math.sin(((t - 0.12) / 0.5) * Math.PI) ** 0.8 : t > 0.92 ? 0.97 : 1; }, zs = [0.05, r * 0.3, r * 0.6, ...range(30, (i) => r * 0.6 + ((i + 1) / 30) * long)];
  const pt = (i, v) => { const a = (i / N) * TAU, q = r * Math.min(1, v / (r * 0.6)) * (v > long - 4 ? 1 : body(a)), t = a + (v / lead) * TAU + spin; return [q * Math.cos(t), q * Math.sin(t), z + v]; };
  w.paint([0, 0, z], () => { const quads = [];
    for (let j = 1; j < zs.length; j++) for (let i = 0; i < N; i++) { const q = [pt(i, zs[j - 1]), pt(i + 1, zs[j - 1]), pt(i + 1, zs[j]), pt(i, zs[j])], u = q[1].map((v, k) => v - q[0][k]), v = q[3].map((e, k) => e - q[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, e = n.map((c) => c / l); if (w.faces(e)) quads.push([w.depth(q[0]) + w.depth(q[2]), q.map(w.p), w.tone(e, shade(look.steel, -0.06 - 0.2 * (1 - body((i / N) * TAU))), 0.5)]); }
    quads.sort((a, b) => b[0] - a[0]).forEach(([, q, c]) => w.g.poly(q, { fill: c, stroke: c, width: 0.6 }));
    for (const e of [-1, 1]) { const o = w.p([0, 0, z + r * 0.6]), t = w.p([0, 0, z + long]); w.g.line([w.p([0, 0, z]), [o[0] + e * r, o[1]], [t[0] + e * r, t[1]]], { stroke: look.edge, width: 1.1, alpha: 0.75 }); }
  }, { layer: 3 });
  w.cylinder({ at: [0, 0, z + long], r: r * 1.0, h: 60, color: look.steel, gloss: 0.5, layer: 3 });
}
const LOBES = range(96, (i) => { const a = (i / 96) * TAU, q = 12.4 - 1.5 * (0.5 - 0.5 * Math.cos(a * 8)) ** 3; return [q * Math.cos(a), q * Math.sin(a)]; });
/** The screwdriver: it turns with the screw. */
function driver(w, look, z, spin) {
  w.cylinder({ at: [0, 0, z - 0.6], r: 2.7, h: 24, color: look.steel, gloss: 0.5, layer: 3 }).lathe({ profile: [[3.2, 0], [6.2, 2], [7, 10], [7, 12]], at: [0, 0, z + 21], color: look.brass, gloss: 0.5, layer: 4 });
  w.extrude({ shape: LOBES, h: 82, at: [0, 0, z + 33], color: look.walnut, smooth: true, turn: [["z", -spin]], layer: 5 });
}

export default {
  ask: "Why can a screw go in all the way and still leave a gap between two boards?",
  opening: { u: 0, h: 24, wide: 1 },
  frame: on(0, [-5, -8], 110, 100), tall: on(0, [-7, -8], 86, 110),
  title: { set: {}, frame: on(0, [-3, -5], 86, 82), tall: on(0, [-4, -6], 58, 86, 0, 1), at: "bl", room: [0.41, 0.07, 1.03, 1] },
  beats: [
    { say: "A screw turns its way into two boards, cut open here to show the hole. The blue is the gap between the boards.", at: "r", set: { u: 1 }, frame: on(1, [6, 17], 46, 46), tall: on(1, [0, 17], 34, 46) },
    { say: "The hole is as wide as the screw's core, so the thread has to cut its own path. It bites into both boards, and each full turn takes it 3 millimeters deeper into both.", at: "l", set: { u: 2 }, frame: on(2, [-4, 8], 104, 108), tall: on(2, [-5, 9], 70, 110) },
    { say: "Like two nuts on one bolt, the boards can't get any closer.", size: "l", at: "r", set: { u: 3 }, frame: on(3, [6, 6], 45, 44), tall: on(3, [0, 4], 38, 50) },
    { say: "Start again with fresh wood. This time the drill makes the top hole wider than the thread, so the screw has nothing there to bite.", at: "l", set: { u: 4 }, frame: on(4, [-4, 14], 104, 118), tall: on(4, [-5, 10], 70, 116) },
    { say: "The screw slides through the top board and cuts a thread only in the bottom one. It turns until its head lands.", at: "r", set: { u: 5 }, frame: on(5, [-5, 5], 90, 92), tall: on(5, [-5, 7], 70, 108) },
    { say: "Two more turns take it down 6 millimeters. The head pushes the top board along, and the gap closes.", at: "l", set: { u: 6 }, frame: on(6, [-2, 2], 96, 96), tall: on(6, [-2, 6], 70, 104) },
    { say: "A thread that bites both boards moves through both alike, and the gap stays. Here it grips only the bottom board, so the head can press the top one down until they meet.", at: "r", set: { u: 7 }, frame: on(7, [3, -3], 56, 64), tall: on(7, [0, -10], 30, 42) },
  ],
  play: { say: "Pull the screwdriver down until the gap is gone. Then switch to the narrow top hole and try to close it again.", at: "l", set: { u: 8, h: 42, wide: 1 }, frame: on(8, [-4, 17], 106, 122), tall: on(8, [-4, 13], 68, 112) },
  handles: [{ key: "h", min: 18, max: 58, label: "Height of the screw's head, in millimeters", from: 8, keeps: true, value: (s) => { const n = now(s), up = Math.round(n.h - TOP - n.gap); return `${n.gap < 0.1 ? "The gap is closed" : `The gap is ${n.gap.toFixed(n.gap % 1 > 0.05 && n.gap % 1 < 0.95 ? 1 : 0)} millimeters`}, and the head ${up ? `is ${up} millimeters above the wood` : "is all the way in"}`; }, at: (s) => { const n = now(s); return see(n.u).p([0, 0, n.h + 14]); } }],
  choices: true, buttons: [{ name: "narrow", label: "Narrow top hole", from: 8, lasts: 1, set: { wide: 0 }, says: "The top hole is narrow now, and the thread bites into both boards" }, { name: "wider", label: "Wide top hole", from: 8, lasts: 1, set: { wide: 1 }, says: "The top hole is wide now, and the thread bites into the lower board alone" }],
  draw(g, s, env) {
    const { look } = env, n = now(s), { u, h, gap, spin } = n, w = see(u, g), tip = h - LEN, top = gap + TOP;
    const upper = { blocks: UPPER, wood: "maple", rings: PALE, at: [0, 0, gap] }, list = [{ blocks: LOWER, wood: "cherry", rings: RED }, upper];
    cast(w, look, list, -DEEP, { soft: 12 }); timbers(w, look, list);
    if (gap > 0.05) air(w, look, gap, keys(u, YAW) > 0 ? XL : XR);
    // the holes. A drill on its way down has only widened what is above its tip
    const wideTo = clamp(n.cut - gap, 0, TOP); if (u < 3.95) { hole(w, look, look.maple, gap, gap + wideTo, NARROW, { mouth: wideTo > TOP - 0.1 ? HEAD : 0 }); hole(w, look, look.maple, gap + wideTo, top, WIDE); } else hole(w, look, look.maple, gap, top, n.r, { mouth: HEAD });
    hole(w, look, look.cherry, -36, 0, NARROW, { blind: true });
    // the screw stands out of the cut face, so it throws a narrow shadow on the wood to its right
    if (h < OUT - 1) {
      w.paint([0, 0, 0], () => { // light from the upper left moves its outline 1.8 to the right and 1.4 down
        for (const [z0, z1, edge] of [[gap, top, lerp(NARROW, n.r, n.bore)], [-DEEP, 0, NARROW]]) { const a = Math.max(z0, tip - 1), b = Math.min(z1, h - 5, z1 > 0 ? top - (HEAD - edge) : 0); if (b - a < 0.3) continue; const zs = range(Math.ceil((b - a) / 0.25) + 1, (i) => Math.min(b, a + i * 0.25)); g.poly([...zs.map((z) => [lerp(edge, Math.max(edge, reach(SCREW, z + 1.4 - h, spin) + (z + 1.4 > tip ? 1.8 * clamp((z + 1.4 - tip) / 6) : 0)), z1 > 0 || b < -0.1 ? clamp((b - z) / 2) : 1), z]), ...zs.map((z) => [edge, z]).reverse()].map(([x, z]) => w.p([x, 0, z])), { fill: look.edge, alpha: 0.27 }); }
      }, { layer: 1.5 });
      screw(w, look, SCREW, { at: [0, 0, h], spin });
    }
    const up = keys(u, DRIVER); if (up < 109 && h < OUT - 1) driver(w, look, h + up, spin);
    if (n.cut < 129 && u < 4.4) { const z = keys(u, BIT); drill(w, look, z, WIDE, -z * 1.1); }
    // the wood between the turns, bent up where the thread pulls on it
    const pull = phase(u, 6.3, 7) * (1 - phase(u, 7.15, 7.6)); if (pull > 0.01) w.paint([0, 0, -10], () => {
      for (const e of [-1, 1]) for (let k = 0; k < 16; k++) { const crest = h - LEN * 0.1 - PITCH * (k - (spin / 360) + Math.floor(spin / 360) + (e < 0 ? 0.5 : 0)); for (let j = 0; j < 3; j++) { const z = crest - PITCH * (0.24 + j * 0.27); if (z > -0.7 || z < tip + 5) continue; const x0 = reach(SCREW, z - h, spin, e < 0 ? Math.PI : 0) + 0.12, far = 7 + 3.5 * hash(k * 7 + j, 3), dark = shade(look.cherry, -0.55); g.line(range(18, (i) => { const v = (i / 17) * far; return w.p([e * (x0 + v), -0.01, z + 1.15 * pull * Math.exp(-v / 2.2)]); }), { stroke: g.linear(w.p([e * x0, 0, z]), w.p([e * (x0 + far), 0, z]), [[0, dark], [0.35, dark], [1, alpha(dark, 0)]]), thick: 0.13, alpha: pull }); } }
    }, { layer: 1.6 });
    // where the top board was before the last two turns
    const was = phase(u, 5.2, 5.5) * (1 - phase(u, 6.1, 6.4)); if (was > 0.01) { trace(w, look, { blocks: UPPER, at: [0, 0, GAP] }, { alpha: was, width: 1.8, layer: 1.2 }); if (GAP - gap > 1.5) chalkArrow(w, look, [-24, 0, TOP + GAP], [-24, 0, TOP + gap], { thick: 1.5, alpha: was }); }
    w.done();
  },
  notes: {
    answer: "A screw leaves a gap when its thread bites into both boards. Every turn moves it down through both equally, so neither board comes closer to the other. A wide hole in the top board, called a clearance hole, gives the thread nothing to hold there. The head can push that board down until the gap is gone.",
    meet: [
      ["Deck screws", "Many have a smooth neck below the head. It is there so that the thread lets go of the top board."],
      ["Furniture kits", "The holes in one panel are wide and the holes in the next are narrow. If you mix them up, the panels won't pull together."],
      ["The wall anchor", "Plaster crumbles between the turns of a screw. A plastic plug gives the thread something tougher to cut into, and the screw forces it tight against the hole."],
    ],
    number: ["500 kg", "about what it takes to tear a 6 millimeter screw out of cherry, with 3 centimeters of thread in the wood"],
    wrong: ["The thread should grip every board it goes through.", "To pull boards together, it should grip only the last one. The head holds the others."],
    about: { name: "Screw", wiki: "https://en.wikipedia.org/wiki/Screw" }, see: ["mechanics/screw", "mechanics/inclined-plane", "objects/corkscrew", "objects/hook-and-loop"],
  },
};
