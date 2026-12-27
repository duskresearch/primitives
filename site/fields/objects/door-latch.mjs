import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, phase, polar, rad, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { coil, cut, screw } from "./parts.mjs";

// 10 units to the millimeter. x runs along the door toward its frame, y through the door toward the stop, z up. The cut is at z = 0, the top of the bolt.
const R = 8000, OUT = 120, BY = [122, 282], NOSE = 142, K = 118 / (BY[1] - NOSE), GAP = 30, HOLE = [110, 304], SLACK = BY[0] - HOLE[0], HUB = [-700, -170], ARM = 160, TURN = 36;
/** The face of the brass strike on the frame, from its curved lip up to the hole. */
const LIP = [[92, -64], [74, -58], [56, -46], [42, -30], [33, -12], [GAP, 6]], STRIKE = [...LIP, ...range(12, (i) => [GAP, 14 + (i * (HOLE[0] - 14)) / 11])];
/** How far the frame lets the bolt stick out while the door is d short of shut, and the point where they touch. */
function room(d) {
  let e = OUT, at = null; for (const [x, y0] of STRIKE) { const y = y0 + d; if (y < BY[0] || y > BY[1]) continue; const v = x + Math.max(0, y - NOSE) * K; if (v < e) { e = v; at = [x, y0]; } }
  return { e, at };
}
/** The bolt: the spring wants it out, the frame and the handle hold it in. Over the last millimeter it drops into the hole. held: the bolt is in the hole and the door is being pulled. */
export function bolt(s) {
  const pulled = OUT - ARM * Math.sin(rad(TURN * s.turn)), h = phase(s.held, 0, 0.15), r = s.away > 0.05 ? { e: OUT, at: null } : room(Math.max(s.d, SLACK + 0.01));
  const free = s.d > SLACK ? r.e : s.away > 0.05 ? OUT : lerp(lerp(r.e, OUT, phase(1 - s.d / SLACK, 0, 0.9)), OUT, h);
  return { e: Math.min(pulled, free), at: s.d > SLACK ? r.at : null };
}
/** A door point, swung about hinges 80 centimeters away. */
const swing = (d) => { const a = Math.asin(d / R), c = Math.cos(a), n = Math.sin(a); return ([x, y, z]) => [-R + (x + R) * c + y * n, -(x + R) * n + y * c, z]; };
/** A shape pushed along the third direction of M. Sides are lit one by one, then the face nearest the reader. */
function prism(g, w, look, pts, h0, h1, M, { color, cap = color, sides = () => color, gloss = 0.2, width = 1.3, hatch, end } = {}) {
  let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; });
  const o = M([0, 0, 0]), dir = (v) => M(v).map((q, k) => q - o[k]), S = [];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = dir([((q[1] - p[1]) / L) * Math.sign(A), (-(q[0] - p[0]) / L) * Math.sign(A), 0]); if (!w.faces(n)) return; const f = [[...p, h0], [...q, h0], [...q, h1], [...p, h1]].map(M); S.push({ f: f.map((v) => w.p(v)), d: w.depth(M([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (h0 + h1) / 2])), c: w.tone(n, sides(i), gloss), soft: L < 40 }); });
  S.sort((a, b) => b.d - a.d); for (const q of S) g.poly(q.f, { stroke: look.edge, width: width * 2 }); for (const q of S) g.poly(q.f, { fill: q.c, stroke: q.soft ? q.c : look.edge, width: q.soft ? 0.8 : width * 0.8 });
  const up = w.faces(dir([0, 0, h1 > h0 ? 1 : -1])), h = up ? h1 : h0, face = pts.map((p) => w.p(M([...p, h])));
  if (hatch) cut(g, look, face, cap, { gap: hatch }); else g.poly(face, { fill: w.tone(dir([0, 0, up === h1 > h0 ? 1 : -1]), cap, gloss), stroke: look.edge, width });
}
const id = (p) => p, FAR = -5200, box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** The brass cover on the door's edge, drawn on that edge. part: the half below the cut or above it. */
function faceplate(g, w, look, D, upper, dz) {
  const O = D([0, 200, -80 + dz]), U = D([0, 201, -80 + dz]).map((v, i) => v - O[i]);
  if (!w.faces([1, 0, 0])) return;
  w.decal(O, U, [0, 0, -1], (g) => g.with({ clip: upper ? [[-300, -900], [300, -900], [300, -80], [-300, -80]] : [[-300, -80], [300, -80], [300, 900], [-300, 900]] }, () => {
    g.rect(-128, -462, 268, 938, { r: 40, fill: look.edge, alpha: 0.3 }).rect(-134, -470, 268, 940, { r: 40, fill: g.linear([-134, 0], [134, 0], [[0, shade(look.brass, 0.32)], [0.3, look.brass], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1.4 }).rect(-124, -460, 248, 920, { r: 32, stroke: shade(look.brass, 0.6), width: 1 });
    screw(g, look, [0, -350], 46, 32, look.brass); screw(g, look, [0, 350], 46, -14, look.brass);
    g.rect(-86, -88, 172, 176, { fill: look.edge });
  })); w.done();
}
function lever(g, w, look, D, turn) {
  const [hx, hz] = HUB, F = ([a, b, h]) => D([hx + a, -h, hz + b]), c = Math.cos(rad(TURN * turn)), n = Math.sin(rad(TURN * turn)), T = ([a, b, h]) => F([a * c - b * n, a * n + b * c, h]), disc = (r) => range(40, (i) => polar(r, (i / 40) * TAU));
  prism(g, w, look, disc(178), 0, 24, F, { color: look.brass, gloss: 0.5 }); prism(g, w, look, disc(140), 24, 40, F, { color: look.brass, gloss: 0.5 }); prism(g, w, look, disc(56), 40, 150, T, { color: look.brass, gloss: 0.5 });
  const bar = [...range(13, (i) => polar(74, -TAU / 4 + (i / 12) * (TAU / 2))), [-300, 62], ...range(13, (i) => polar(54, TAU / 4 + (i / 12) * (TAU / 2), [-900, 0])), [-300, -62]];
  prism(g, w, look, bar, 150, 236, T, { color: look.plum, gloss: 0.7 });
  g.line([T([-40, 44, 236]), T([-300, 42, 236]), T([-890, 32, 236])].map((p) => w.p(p)), { stroke: shade(look.plum, 0.55), width: 2 });
}
const tip = (s) => swing(s.d)([HUB[0] - 700 * Math.cos(rad(TURN * s.turn)), -236, HUB[1] - 700 * Math.sin(rad(TURN * s.turn))]);
const out = (s) => { const e = Math.round(bolt(s).e / 10); return e < 1 ? "The bolt is all the way in" : `The bolt sticks out ${e} millimeters${s.d <= SLACK && bolt(s).e > GAP + 4 ? " and holds the door" : ""}`; };
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });

function frame(g, w, look, away) {
  const M = ([x, y, z]) => [x + away, y, z], wood = [[GAP + 14, 0], [240, 0], [240, -70], [1500, -70], [1500, 640], [GAP + 14, 640]];
  prism(g, w, look, box(-110, GAP + 14, 412, 560), -2600, 0, M, { color: look.cream, cap: look.cork, hatch: 26 }); // the strip the door closes against
  prism(g, w, look, wood, -2600, 0, M, { color: look.cream, cap: look.cork, hatch: 26 });
  const q = (p) => w.p(M([...p, 0])); g.poly(box(GAP, 210, HOLE[0], HOLE[1]).map(q), { fill: shade(look.cork, -0.72), stroke: look.edge, width: 1.3 }).poly(box(GAP, 210, HOLE[1] - 34, HOLE[1]).map(q), { fill: look.edge, alpha: 0.35 });
  const back = LIP.map(([x, y], i) => [x + 14 - i * 0.6, y + (5 - i) * 2.4 + 2]), low = [...LIP, [GAP, HOLE[0]], [GAP + 14, HOLE[0]], ...back.reverse()];
  prism(g, w, look, low, -420, 0, M, { color: look.brass, gloss: 0.5, width: 1.2 }); prism(g, w, look, box(GAP, GAP + 14, HOLE[1], 400), -420, 0, M, { color: look.brass, gloss: 0.5, width: 1.2 });
}
function boltHead(g, w, look, D, e, part) {
  const pts = [[e - 320, BY[0]], [e - 12, BY[0]], [e - 3, BY[0] + 5], [e, BY[0] + 13], [e, NOSE], [e - 118, BY[1]], [e - 320, BY[1]]], c = look.blue;
  if (part === "out") g.with({}, () => prism(g, w, look, e > 118 ? [[0, BY[0]], ...pts.slice(1, 6), [0, BY[1]]] : [[0, BY[0]], ...pts.slice(1, 5), [0, NOSE + e / K]], -160, 0, D, { color: c, gloss: 0.6 }));
  else { const q = pts.map((p) => w.p(D([...p, 0]))); g.poly(q, { fill: g.linear(q[0], q[6], [[0, shade(c, -0.12)], [0.6, shade(c, 0.16)], [1, shade(c, 0.32)]]), stroke: look.edge, width: 1.5 }); g.line([q[4], q[5]], { stroke: shade(c, 0.7), width: 2.4 }); }
}
function works(g, w, look, D, s, e) {
  const q = (x, y, z = 0) => w.p(D([x, y, z])), P = (x0, x1, y0, y1, z) => box(x0, x1, y0, y1).map(([x, y]) => q(x, y, z)), hole = P(-960, 0, 92, 312, 0), t = e - OUT, zt = -56;
  g.with({ clip: hole }, () => {
    g.poly(hole, { fill: shade(look.cork, -0.72) }).poly([q(-960, 312), q(0, 312), q(0, 312, -160), q(-960, 312, -160)], { fill: shade(look.cork, -0.5) });
    const a = q(-464, 202, zt), b = q(e - 322, 202, zt), o = { a, b, r: 62, turns: 7, thick: 13, color: look.steel, tilt: 0.2 };
    // the arm on the handle's shaft, standing in the bolt's window
    coil(g, look, { ...o, part: "back" });
    const c = look.blue, sh = { fill: g.linear(q(0, 172), q(0, 232), [[0, shade(c, -0.18)], [1, shade(c, 0.22)]]), stroke: look.edge, width: 1.3 };
    g.poly(P(-552 + t, e - 316, 178, 226, zt), sh).poly(P(-820 + t, -716 + t, 146, 258, zt), sh).poly(P(-720 + t, -548 + t, 146, 172, zt), sh).poly(P(-720 + t, -548 + t, 232, 258, zt), sh).poly(P(-566 + t, -540 + t, 146, 258, zt), sh);
    coil(g, look, { ...o, part: "front" });
    for (const [y0, y1] of [[92, 172], [232, 312]]) { g.poly([q(-500, y0), q(-478, y0), q(-478, y0, -150), q(-500, y0, -150)], { fill: shade(look.steel, -0.35), stroke: look.edge, width: 1 }).poly(P(-500, -478, y0, y1, 0), { fill: shade(look.steel, 0.3), stroke: look.edge, width: 1.2 }); }
    const n = Math.sin(rad(TURN * s.turn)), m = Math.cos(rad(TURN * s.turn)), tx = HUB[0] - ARM * n, tz = HUB[1] + ARM * m, f = look.brass, hub = [HUB[0] - 24, HUB[0] + 24];
    g.poly([q(hub[0], 176, HUB[1]), q(hub[1], 176, HUB[1]), q(tx + 16, 176, tz), q(tx - 16, 176, tz)], { fill: shade(f, -0.2), stroke: look.edge, width: 1.2 }).poly([q(hub[1], 176, HUB[1]), q(hub[1], 228, HUB[1]), q(tx + 16, 228, tz), q(tx + 16, 176, tz)], { fill: shade(f, -0.05), stroke: look.edge, width: 1 }).poly(P(tx - 16, tx + 16, 176, 228, tz), { fill: shade(f, 0.35), stroke: look.edge, width: 1.3 });
  });
  g.poly(hole, { stroke: look.edge, width: 1.4 });
}
/** The frame's push on the bolt where they touch. It is always square to the surface it touches. The pale arrow is the share of it that points along the bolt. */
function push(g, w, look, s, b, a) {
  if (a <= 0.01) return; const L = 210, flatSide = s.d <= SLACK, n = flatSide ? [0, -1] : [1 / Math.hypot(1, K), K / Math.hypot(1, K)], at = flatSide ? [GAP + 44, HOLE[0]] : b.at ?? [GAP, 0], p = (k) => w.p([at[0] + n[0] * k, at[1] + n[1] * k, 0]);
  g.arrow(p(14 + L * (1 + (1 - a) * 0.5)), p(8), { stroke: look.plum, thick: 17, head: 46, alpha: phase(a, 0, 0.4) });
  if (!flatSide) { const x = b.e - 150, y = 202; g.arrow(w.p([x, y - s.d, 0]), w.p([x - L * n[0] * a, y - s.d, 0]), { stroke: look.cream, thick: 13, head: 38, alpha: phase(a, 0, 0.4) }); }
}

export default {
  ask: "Why can you push a door shut without touching the handle, but not pull it open?",
  opening: { yaw: -57, pitch: 14, d: 0, held: 0, turn: 0, lid: 0, away: 1, force: 0 },
  frame: [-900, -620, 1500, 1000], tall: [-620, -760, 1000, 1300],
  title: { set: {}, frame: [-1060, -620, 1640, 1080], tall: [-560, -760, 1000, 1240], at: "bl", on: "mint" },
  beats: [
    { say: "A bolt pokes out of the edge of the door. One side of it is a slope. The other side is flat.", at: "r", set: { yaw: -48, pitch: 34 }, frame: [-130, -190, 470, 370], tall: [-90, -210, 400, 460] },
    { say: "Cut across the door at the bolt and look down. A spring in the door holds the bolt out. In the frame beside it, a hole is waiting.", at: "tl", set: { yaw: 0, pitch: 78, lid: 1, away: 0, d: 470 }, frame: [-1050, -560, 1700, 1080], tall: [-640, -620, 1010, 1150] },
    { say: "Push the door shut. The frame presses on the slope, and a slope turns part of that push sideways. The bolt slides back into the door.", at: "tl", set: { yaw: 0, pitch: 84, lid: 1, away: 0, d: 192, force: 1 }, frame: [-620, -400, 1000, 600], tall: [-420, -400, 720, 720] },
    { say: "The hole comes along, and the spring shoots the bolt in. Click.", at: "tl", size: "l", set: { yaw: 0, pitch: 84, lid: 1, away: 0, d: 0 }, frame: [-760, -600, 1240, 800], tall: [-560, -480, 860, 860] },
    { say: "Now pull. The frame presses on the flat side, straight across the bolt. None of that push points into the door, so the bolt stays where it is.", at: "r", on: "cork", set: { yaw: 0, pitch: 84, lid: 1, away: 0, d: 12, held: 1, force: 1 }, frame: [-190, -350, 460, 500], tall: [-170, -360, 420, 520] },
    { say: "The slope slips past the frame, but the flat side catches. To get out you turn the handle, and a small arm drags the bolt back.", at: "tl", set: { yaw: 14, pitch: 48, lid: 1, away: 0, d: 12, held: 1, turn: 1 }, frame: [-1450, -560, 2000, 1420], tall: [-1300, -170, 1660, 1700] },
  ],
  play: { say: "Swing the door shut, then try to pull it open. Press the handle down and it lets go.", at: "tl", set: { yaw: 8, pitch: 52, lid: 1, away: 0, d: 330, held: 0, turn: 0, force: 0 }, frame: [-1322, -464, 1826, 1426], tall: [-1440, -170, 1740, 1750] },
  handles: [
    { key: "d", keys: ["d", "held", "force"], min: 0, max: 460, ranges: { d: [0, 460], held: [0, 1], force: [0, 1] }, from: 7, label: ["How far the door is from shut, in tenths of a millimeter", null, null], value: (s) => `The door is ${s.d < 15 ? "shut" : `${Math.round(s.d / 10)} millimeters from shut`}. ${out(s)}`, at: (s) => view(s).p(swing(s.d)([-150, 50, 0])),
      drag: (p, s) => { const w = view(s), y = (d) => w.p(swing(d)([-150, 50, 0]))[1], d = clamp(((p[1] - y(0)) / (y(100) - y(0))) * 100, 0, 460); if (s.d <= SLACK + 0.5 && OUT - ARM * Math.sin(rad(TURN * s.turn)) > GAP + 4) return { d: Math.min(d, SLACK), held: 1, force: clamp((d - SLACK) / 70) }; return { d, held: d <= SLACK ? 1 : 0, force: 0 }; } },
    { key: "turn", min: 0, max: 1, from: 7, label: "Press the handle down", value: (s) => `The handle is ${Math.round(TURN * s.turn)} degrees down. ${out(s)}`, at: (s) => view(s).p(tip(s)) },
  ],
  draw(g, s, env) {
    const { look } = env, w = view(s, g), D = swing(s.d), b = bolt(s), away = 5200 * s.away, inFront = BY[0] - s.d < 0, whole = s.lid < 0.004;
    const door = () => {
      prism(g, w, look, box(FAR, 0, 0, 400), -3400, whole ? 2600 : 0, D, whole ? { color: look.mint } : { color: look.mint, cap: look.cork, hatch: 26 });
      if (whole) faceplate(g, w, look, D, true, 0); faceplate(g, w, look, D, false, 0);
      if (!whole) works(g, w, look, D, s, b.e);
    };
    if (s.away < 0.999) frame(g, w, look, away);
    door();
    if (inFront || s.away > 0.5) boltHead(g, w, look, D, b.e, "out");
    if (!whole) boltHead(g, w, look, D, b.e, "top");
    lever(g, w, look, D, s.turn);
    if (s.lid < 1 && !whole) { const z = 16000 * phase(s.lid, 0, 0.75) ** 1.6, U = (p) => { const q = D(p); return [q[0], q[1], q[2] + z]; };
      prism(g, w, look, box(FAR, 0, 0, 400), 0, 2600, U, { color: look.mint, cap: look.mint }); faceplate(g, w, look, D, true, z); }
    if (!env.hands || s.d <= SLACK + 0.5) push(g, w, look, s, b, s.force * (env.hands ? 1 - phase(s.turn, 0.1, 0.5) : 1));
  },
  notes: {
    answer: "A door latch has a sloped bolt held out by a spring. Push the door shut and the frame slides along the slope, which shoves the bolt back until it springs into a hole. Pull the door and the frame meets the flat side. That push has no part pointing into the door, so the bolt stays until the handle draws it back.",
    meet: [
      ["Your front door", "Open it and press the bolt with a fingertip. It gives way if you push on the slope or the end, and it won't move if you push on the flat side."],
      ["Movies", "The credit card trick works by pressing on the slope. Many locks add a small second pin beside the bolt that stops the bolt being pushed back once the door is shut."],
      ["Deadbolts", "A deadbolt is square on every side and has no spring. That is why you have to turn a key or a knob to lock it."],
      ["Hinges on the other side", "The slope always faces the way the door closes. Fit the bolt the wrong way around and the door will bang against the frame."],
    ],
    number: ["40°", "The slope of the bolt drawn here. Each millimeter the door moves pushes the bolt back a little less than a millimeter."],
    wrong: ["You need to hold the handle down to close a door properly.", "The slope does that for you. The handle is only needed to get the bolt out again."],
    about: { name: "Latch", wiki: "https://en.wikipedia.org/wiki/Latch" }, see: ["mechanics/inclined-plane", "mechanics/pin-tumbler-lock", "watches/ratchet"],
  },
};
