import { clamp, lerp, phase, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { flow, mixed, push, section, slice, stream } from "./parts.mjs";
import { fine, plank, seat } from "./_airfoil.mjs";

// The wing sits level the whole time. Only its shape turns the air. One number, the arch (camber), is what the reader bends at the end.
const THICK = 0.14, ARCH = 0.08, FROM = -1000, TO = 1250, wing = (camber) => flow({ camber, thick: THICK, alpha: 0, wash: 1.5 });
const kept = new Map(), solved = (i, tall) => { const k = `${i}${tall}`; if (!kept.has(k)) kept.set(k, fine(wing(i / 100).bands({ x0: FROM, x1: TO, w: tall ? 60 : 24 }), 300)); return kept.get(k); };
const airAt = (c, tall) => { const q = c * 100, i = Math.floor(q + 1e-4), u = q - i; return u < 0.002 ? solved(i, tall) : mixed(solved(i, tall), solved(i + 1, tall), u); };
const skinAt = (camber, u, top) => { const S = section(THICK, camber, 161), half = top ? S.slice(0, 81) : S.slice(80); return half.reduce((q, p) => (Math.abs(p[0] - u) < Math.abs(q[0] - u) ? p : q)); };
const LIFT = 175; // units of arrow for a lift coefficient of 1

export default {
  ask: "Why is an airplane wing curved on top?",
  live: true, still: 0.62,
  opening: { yaw: 0, pitch: 0, arch: ARCH, hold: 0, level: 0, press: 0, race: 0, lift: 0, down: 0 },
  frame: [-190, -120, 540, 250], tall: [-140, -260, 440, 470],
  title: { set: { yaw: -34, pitch: 27 }, frame: [-205, -300, 520, 400], tall: [-160, -350, 370, 560] },
  beats: [
    { say: "Saw through a wing and look at the cut end. It is round in front, arched on top and sharp at the back.", at: "tl", set: {}, frame: [-165, -95, 480, 190], tall: [-140, -260, 440, 470] },
    { say: "The air comes in level. The round front parts it, and the red stream goes over the top.", at: "bl", set: {}, frame: [-235, -92, 260, 150], tall: [-225, -215, 260, 400] },
    { say: "Behind the front, the top slopes away. The air higher up presses down on the stream, so it bends along the slope and does not fly straight on.", at: "tl", set: { hold: 1 }, frame: [-20, -132, 330, 184], tall: [15, -235, 300, 420] },
    { say: "The air came in level\nand leaves heading down.", size: "l", at: "tr", set: { level: 1 }, frame: [150, -190, 400, 250], tall: [170, -230, 300, 420], room: [0, 0, 1, 1] },
    { say: "Air presses on the wing from every side. Where the stream bends over the top, it presses less. The arrows make the difference far bigger than it is.", at: "tl", set: { press: 1 }, frame: [-195, -112, 540, 215], tall: [-145, -255, 440, 470] },
    { say: "Air rushes toward that weak spot. Each row of puffs set off together, and the ones on top reach the back edge first. They never wait for the rest.", at: "bl", set: { race: 1 }, frame: [-215, -105, 700, 225], tall: [-155, -255, 480, 470] },
    { say: "The arch keeps turning air downward. The wing pushes the air down, and the air pushes back. That push, called lift, holds the airplane up.", at: "bl", set: { yaw: -30, pitch: 18, race: 2, lift: 1, down: 1 }, frame: [-250, -270, 800, 520], tall: [-170, -370, 540, 700] },
  ],
  play: { say: "Pull the top of the wing up or down. Find the shape that gets no lift, then one that gets pushed down.", at: "tr", set: { yaw: 0, pitch: 0, arch: 0.05, lift: 1, down: 1, hold: 0, level: 0, press: 0, race: 2 }, room: [0, 0.06, 1, 1], frame: [-215, -252, 650, 432], tall: [-140, -320, 490, 600] },
  handles: [{ key: "arch", min: -0.06, max: 0.1, label: "Arch of the wing", value: (s) => (Math.abs(s.arch) < 0.004 ? "The same above and below. The air leaves level, and there is no lift" : s.arch > 0 ? `Arched up by ${Math.round(s.arch * 100)} percent of its width. The air leaves heading down, and the wing is pushed up` : `Arched down by ${Math.round(-s.arch * 100)} percent of its width. The air leaves heading up, and the wing is pushed down`), from: 8, at: (s) => { const f = wing(s.arch); return f.put(skinAt(s.arch, 0.56, true)); } }],
  thumb: 1, strip: [0, 3, 5, 6],
  draw(g, s, { look, t, tall }) {
    const f = wing(s.arch), air = airAt(s.arch, tall), w = space(g, { yaw: s.yaw, pitch: s.pitch }), turned = Math.max(Math.abs(s.yaw), s.pitch) > 0.05;
    if (turned) plank(g, w, look, f, { span: 1100, ribs: 7 });
    const flat = () => {
      seat(g, look, f); stream(g, look, air, { t, marks: clamp(Math.abs(s.race - 1)), weight: tall ? 1.5 : 1.1 });
      slice(g, look, f);
      if (s.hold > 0) hold(g, look, f, air, s.hold, tall);
      if (s.level > 0) level(g, look, f, air, s.level);
      if (s.press > 0) press(g, look, f, s.arch, s.press, tall);
      if (s.race > 0 && s.race < 2) race(g, look, air, t, s.race, tall);
      const L = f.cl * LIFT, thick = tall ? 26 : lerp(19, 26, clamp(Math.abs(s.yaw) / 30));
      if (s.lift > 0) {
        const up = skinAt(s.arch, 0.3, L > 0), a = f.put(up); push(g, look, a, [0, -L * s.lift], { thick });
        g.label(L > 0 ? "Lift" : "Push down", [a[0], a[1] - L * s.lift + (L > 0 ? -10 : 22) * g.px], { size: 16, bold: true, alpha: phase(s.lift, 0.7, 1) * phase(Math.abs(L), 28, 42) }); { const n = f.put(skinAt(s.arch, 0.3, true)); g.label("No lift", [n[0], near(air[0].a, n[0])[1] - 12 * g.px], { size: 16, bold: true, alpha: phase(s.lift, 0.7, 1) * (1 - phase(Math.abs(L), 6, 13)) }); }
      }
      if (s.down > 0) { const x = tall ? 318 : 380, i = air[2].c.findIndex((p) => p[0] > x), y = (air[0].a[i][1] + air[5].b[i][1]) / 2; push(g, look, [x, y], [0, L * phase(s.down, 0.3, 1)], { thick, color: shade(look.stream, -0.22) }); }
    };
    if (turned) { w.decal([0, 0, 0], [1, 0, 0], [0, 0, -1], flat); w.done(); } else flat();
  },
  notes: {
    answer: "The curved top gives the air a slope to follow. The surrounding air presses the stream against it, so the stream bends along the wing and leaves the sharp back edge heading downward. The wing pushes that air down, and the air pushes the wing up. That upward push is lift.",
    meet: [["Race cars", "The wing on the back of a race car is an airfoil turned upside down. It throws air upward, and the car is pushed onto the road."], ["The Wright brothers", "In 1901 they built a small wind tunnel in their bicycle shop and tested about 200 wing shapes in it before building the airplane that flew."], ["Birds", "Slice across a bird's wing near the body and you find the same shape, round in front, arched on top and thin at the back."], ["Stunt airplanes", "Many have wings that are the same above and below. They work equally well upside down, and lift only when they are tilted."]],
    number: ["7%", "How much weaker the air has to press on top than underneath to lift a fully loaded jumbo jet off the runway, about 400 metric tons on 525 square meters of wing."],
    wrong: ["Air on top has farther to go, so it speeds up to meet the air from below.", "Nothing makes them meet. The air on top arrives first, by a wide margin. It speeds up because the pressure over the wing is lower."],
    about: { name: "Airfoil", wiki: "https://en.wikipedia.org/wiki/Airfoil" }, see: ["flight/angle-of-attack", "motion/action-and-reaction", "weather/pressure", "flight/propeller"],
  },
};

const near = (L, x) => { const i = Math.max(1, L.findIndex((p) => p[0] > x)); const a = L[i - 1], b = L[i], u = (x - a[0]) / (b[0] - a[0] || 1); return [x, lerp(a[1], b[1], u)]; };
// What holds the stream on the curve: the sideways push a stream needs is speed squared times how sharply it bends. Arrows are that long.
function hold(g, look, f, air, k, tall) {
  const c = air[2].c, top = air[2].a, crest = c.reduce((q, p) => (p[0] > -100 && p[0] < 250 && p[1] < q[1] ? p : q), [0, 1e3]);
  range(6, (i) => {
    const x = 45 + i * 44, h = 34, p = near(c, x), a = near(c, x - h), b = near(c, x + h), bend = (a[1] + b[1] - 2 * p[1]) / (h * h), v = f.v(p), q = v[0] ** 2 + v[1] ** 2, L = bend * q * (tall ? 14500 : 9500), e = near(top, x), sl = (b[1] - a[1]) / (2 * h), n = Math.hypot(1, sl), d = [-sl / n, 1 / n], u = phase(k, 0.08 * i, 0.5 + 0.08 * i);
    if (L > 14) push(g, look, [e[0] - d[0] * (L + (1 - u) * 90), e[1] - d[1] * (L + (1 - u) * 90)], [d[0] * L, d[1] * L], { thick: tall ? 13 : 10, alpha: phase(u, 0, 0.35) });
  });
  const u = phase(k, 0.45, 1); if (u > 0.01) g.line([crest, [crest[0] + 420 * u, crest[1]]], { stroke: look.ink, width: 2, dash: [7, 6] });
}
// Where the back edge would send the air if the wing did nothing, and where it really goes.
function level(g, look, f, air, k) {
  const a = f.tail, u = phase(k, 0.1, 1);
  g.line([a, [a[0] + 700 * u, a[1]]], { stroke: look.ink, width: 2, dash: [7, 6], alpha: phase(k, 0, 0.2) });
}
// Pressure on the skin, from the computed speed: 1 - v squared. The steady pressure of the air is shown far smaller than it is, or the difference would vanish.
function press(g, look, f, arch, k, tall) {
  const us = [0.03, 0.13, 0.25, 0.38, 0.51, 0.64, 0.77, 0.9];
  for (const top of [true, false]) us.forEach((u, i) => {
    const p = f.put(skinAt(arch, u, top)), a = f.put(skinAt(arch, Math.max(0.005, u - 0.03), top)), b = f.put(skinAt(arch, u + 0.03, top)), tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty), n = top ? [ty / l, -tx / l] : [-ty / l, tx / l];
    const v = f.v([p[0] + n[0] * 2, p[1] + n[1] * 2]), L = 50 + 31 * (1 - v[0] ** 2 - v[1] ** 2), e = phase(k, 0.04 * i, 0.5 + 0.06 * i), off = 2 + (1 - e) * 110;
    push(g, look, [p[0] + n[0] * (L + off), p[1] + n[1] * (L + off)], [-n[0] * L, -n[1] * L], { thick: tall ? 13 : 10, alpha: phase(e, 0, 0.3) });
  });
}
// Rows of puffs let go at the same moment, carried by the computed flow. Every second row is yellow, so the two halves of a row can be told apart from its neighbors.
// k from 0 to 1 lets them ride in from the left with the air, and from 1 to 2 lets them ride off to the right.
function race(g, look, air, t, k, tall) {
  const GAP = 262, LAST = 1760, go = t * 105, R = tall ? 13 : 10.5, off = k < 1 ? -1150 * (1 - phase(k, 0.3, 1)) : 1900 * (k - 1), at = (st, q) => { let j = 0; while (j < st.T.length - 2 && st.T[j + 1] < q) j++; const u = clamp((q - st.T[j]) / (st.T[j + 1] - st.T[j] || 1)); return [lerp(st.c[j][0], st.c[j + 1][0], u), lerp(st.c[j][1], st.c[j + 1][1], u)]; };
  for (let n = Math.ceil((40 - go) / GAP); n * GAP + go < LAST; n++) {
    const home = n * GAP + go, q = home + off; if (q < 20 || q > 2150) continue;
    const r = air.map((st) => at(st, q)), whole = 1 - phase(r[3][0], -230, -135), a = phase(LAST - home, 0, 160), o = { stroke: look.ink, width: 2, alpha: a }, fill = n % 2 ? look.cream : look.dope;
    g.line(r.slice(0, 3), o).line(r.slice(3), o); if (whole > 0) g.line([r[2], r[3]], { ...o, alpha: a * whole });
    for (const p of r) g.circle([p[0] + R * 0.22, p[1] + R * 0.3], R, { fill: look.shadow, alpha: 0.22 * a }).circle(p, R, { fill, stroke: look.edge, width: 1.6, alpha: a }).arc(p, R * 0.62, Math.PI * 1.05, Math.PI * 1.45, { stroke: shade(fill, 0.75), thick: R * 0.17, cap: "round", alpha: a });
  }
}
