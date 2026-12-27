// Toast against the clock. The skin of a slice is held at 100 degrees until it is dry, then heads for the heat of the wires. Every slice,
// the needle, the wet part inside and the browning are read from that one curve. The toaster stands at [0, 0], with the chart of slices on the wall above.
import { clamp, hash, lerp, part, polar, range, smooth, smoother, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { browned, cast, shelf, slice } from "./parts.mjs";
import { drop as wet1, ring, whiff } from "./_caramelization.mjs";

const DRY = 100, skin = (sec) => (sec < DRY ? 100 - 80 * Math.exp(-sec / 11) : 100 + 150 * (1 - Math.exp(-(sec - DRY) / 95))); // seconds in the toaster, degrees Celsius
const D = 26, dryTo = (sec) => (sec < DRY ? 0 : D * 0.42 * Math.sqrt((sec - DRY) / 140)); // half the slice is D thick. How deep the dry part has got
// The slices hang in rows, white over brown. row: 1 when they stand in one line by the minute (two by two on a phone), so the reader can walk along the time.
const SIZE = 0.62, rows = (tall, n, y) => (i) => [85 + (i % n - (n - 1) / 2) * 206, y + Math.floor(i / n) * (tall ? 205 : 232)], chart = (tall, row) => { const a = rows(tall, tall ? 3 : 6, tall ? -1620 : -1040), b = rows(tall, tall ? 2 : 12, tall ? -1825 : -1040); return range(12, (i) => { const k = smooth(part(row, 0.03 * i, 0.03 * i + 0.6)), p = a(i), q = b(i); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; }); };
const DIAL = [274, 88], turnOf = (sec) => lerp(-135, 135, sec / 240) * (Math.PI / 180) - Math.PI / 2;
const C = [20, 12]; // where the close-up looks, on the skin of the cut slice

export default {
  ask: "Why does bread sit white in the toaster, then turn brown all at once?",
  live: true, still: 2.2,
  opening: { sec: 0, down: 0, turn: 0, dock: 0, brown: 0, row: 0, home: 0 },
  frame: [-545, -1132, 1260, 455], tall: [-225, -1725, 620, 860],
  title: { set: {}, frame: [-545, -1132, 1260, 455], tall: [-225, -1725, 620, 850], room: [0.03, 0.09, 0.97, 0.715] },
  beats: [
    { say: "Put a slice of bread in a toaster. For a minute and a half it only heats up and dries. It stays white.", at: "l", set: { sec: 84, down: 1 }, frame: [-222, -232, 614, 470], tall: [-222, -400, 614, 640] },
    { say: "Cut the slice and look from the side. Bread is more than a third water, and the wires boil it away at the surface. While water is left there, the surface stays at 100 °C (212 °F).", at: "l", flood: "iron", set: { sec: 84, down: 1, turn: 1, home: 1 }, frame: [-62, -42, 124, 84], tall: [-60, -72, 120, 126] },
    { say: "Then the surface runs dry. It shoots past 140 °C and browns.", at: "r", room: [0, 0, 1, 1], flood: "iron", set: { sec: 160, down: 1, turn: 1, home: 1 }, frame: [C[0] - 33, C[1] - 20.5, 66, 41], tall: [C[0] - 25, C[1] - 32, 50, 64] },
    { say: "About a tenth of flour is protein, long chains with loose ends. Above about 140 °C (284 °F) the loose ends are quick to catch a sugar and lock on to it.", at: "br", flood: "dough", set: { sec: 160, down: 1, turn: 1, dock: 1, home: 1 }, frame: [C[0] - 6.6, C[1] - 3.3, 13.2, 7.6], tall: [C[0] - 3.7, C[1] - 4.7, 7.4, 9.4] },
    { say: "The pairs break up and join again in hundreds of new ways. Small pieces fly off as the smell of toast. Big brown ones tie the chains together. This is the Maillard reaction.", at: "bl", flood: "dough", set: { sec: 160, down: 1, turn: 1, dock: 1, brown: 1, home: 1 }, frame: [C[0] - 6.6, C[1] - 3.3, 13.2, 7.6], tall: [C[0] - 3.7, C[1] - 4.7, 7.4, 9.4] },
    { say: "Only the dry surface turns brown. The inside still holds its water and stays at 100 °C or less, soft and white.", at: "l", room: [0.34, 0, 1, 1], set: { sec: 160, down: 1, turn: 0.5, dock: 1, brown: 1, home: 1 }, frame: [-198, -174, 384, 348], tall: [-186, -270, 360, 500] },
    { say: "The white minutes are drying minutes.", size: "l", at: "bl", set: { sec: 160, row: 1, home: 1 }, frame: [-552, -1150, 660, 280], tall: [-125, -1925, 420, 620] },
    { say: "Once the surface is dry, nothing holds the heat back, and the brown comes in a rush.", at: "bl", set: { sec: 160, row: 1, home: 1 }, frame: [66, -1150, 660, 280], tall: [-125, -1310, 420, 620] },
  ],
  play: { say: "The needle reads the heat of the surface. Turn the dial to find the moment it leaves 100 °C. Then find how soon the bread burns.", at: "l", set: { sec: 138, down: 1, row: 0, home: 1 }, frame: [-222, -232, 614, 470], tall: [-222, -400, 614, 640] },
  handles: [{ key: "sec", min: 0, max: 240, label: "How long the slice stays in the toaster, in seconds", from: 9, value: (s) => { const T = skin(s.sec), m = Math.floor(s.sec / 60), r = Math.round(s.sec % 60); return `${m ? `${m} min ` : ""}${r} s. The surface is at ${Math.round(T)} degrees Celsius, and the bread is ${T < 112 ? "white" : T < 136 ? "pale yellow" : T < 160 ? "golden brown" : T < 185 ? "dark brown" : "burnt"}`; }, at: (s) => polar(40, turnOf(s.sec), DIAL) }],
  thumb: 1, strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, wide = env.view[2] - env.view[0], small = 1 - part(wide, 17, 40);
    if (small < 1) {
      // the chart: one slice for every twenty seconds. The one from 0:00 goes for a ride in the toaster. It comes back brown and hangs at 2:40
      const spots = chart(env.tall, s.row);
      if (env.view[1] < -300) spots.forEach((p, i) => { const v = env.view; if (p[1] > v[3] + 120 || p[1] < v[1] - 120) return; if (i !== (s.home > 0.5 ? 8 : 0)) slice(g, look, { at: p, s: SIZE, toast: skin(i * 20), shadow: [10, 13], rot: 0.03 * spread(i, 4) }); g.type(`${Math.floor((i * 20) / 60)}:${String((i * 20) % 60).padStart(2, "0")}`, [p[0], p[1] + 107], 21, { fill: look.soft, anchor: "middle", weight: 500 }); });
      toaster(g, look, s, env, t, spots[s.home > 0.5 ? 8 : 0]);
    }
    if (small > 0) closeUp(g, look, s, env, t, small);
  },
  notes: {
    answer: "Bread is more than a third water. While its surface is wet, boiling water holds it at 100 °C, too cool to brown fast. Once the surface is dry it climbs past 140 °C. There, sugar and protein quickly join, break up and join again as brown, tasty molecules. That is the Maillard reaction, and it comes in a rush.",
    meet: [
      ["Steamed buns", "Steam never lets the dough get past 100 °C, so a steamed bun comes out white. Bake the same dough in a hot oven and it comes out brown."],
      ["Pretzels", "Bakers dip them in lye before baking. Lye burns skin and eyes, so they wear gloves and goggles. It frees the loose ends of the protein, so the crust turns deep brown in minutes."],
      ["Fake tan", "Many tanning lotions hold a simple sugar called DHA. It reacts with protein in the dead outer layer of the skin and turns it brown, with no heat but your own."],
      ["Black garlic", "Whole heads kept at about 60 to 90 °C (140 to 194 °F) for weeks slowly turn black, soft and sweet. Heat only makes the reaction faster."],
    ],
    number: ["140 °C", "About where browning gets fast, or 284 °F. Boiling water stops 40 degrees short of it, so wet food stays pale."],
    wrong: ["Searing a steak seals in the juices.", "The brown crust leaks. The sizzle you hear is juice still coming out and boiling away. People sear meat for the hundreds of new flavors in the brown."],
    about: { name: "Maillard reaction", wiki: "https://en.wikipedia.org/wiki/Maillard_reaction" }, see: ["cooking/caramelization", "cooking/protein-setting", "cells/protein-folding"],
  },
};

const box = (x0, y0, x1, y1, r) => [[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]].reduce((out, p, i, a) => { if (i % 2) return out; const q = a[i + 1], c = [[x1, y0], [x1, y1], [x0, y1], [x0, y0]][i / 2]; return [...out, p, ...range(17, (k) => { const u = k / 16, b = 1 - u; return [0, 1].map((d) => b * b * q0(a, i, d) + 2 * b * u * c[d] + u * u * q1(a, i, d)); })]; }, []);
const q0 = (a, i, d) => a[i + 1][d], q1 = (a, i, d) => a[(i + 2) % a.length][d];

/** The knife comes in from the left edge of the slice as it starts to turn, so the cut side can be seen. */
const cutAt = (turn) => lerp(-190, -46, smooth(part(turn, 0, 0.4)));
function toaster(g, look, s, env, t, home) {
  s = { ...s, turn: s.turn * smooth(part(s.down, 0.5, 0.95)) }; // it turns flat again before it leaves the toaster
  const hot = smooth(part(s.down, 0.75, 1)), a = (s.turn * Math.PI) / 2, c = Math.cos(a), n = Math.sin(a), T = skin(s.sec), body = box(-206, -186, 376, 190, 54), pane = box(-168, -146, 168, 146, 22);
  const near = env.view[3] > -330;
  if (near) {
    shelf(g, look, { x0: -900, x1: 1100, y: 210, brackets: 2, part: "shadow" }); cast(g, look, [box(-206, -186, 376, 206, 54)], { by: [20, 14] });
    shelf(g, look, { x0: -900, x1: 1100, y: 210, brackets: 2 });
    for (const x of [-150, 320]) g.poly([[x - 26, 186], [x + 26, 186], [x + 20, 210], [x - 20, 210]], { fill: look.iron, stroke: look.edge, width: 1.2 });
    g.poly([[-160, -186], [160, -186], [150, -194], [-150, -194]], { fill: look.edge });
    g.poly(pane, { fill: look.iron });
    if (hot > 0) g.with({ clip: pane }, () => g.glow([0, 0], 210, look.heat, 0.32 * hot * (0.4 + 0.6 * c)));
  }
  // the slice, on the wall or in the toaster, turned to show its cut side
  const d = s.down, over = [0, -330], leg = smooth(part(d, 0, 0.55)), fall = part(d, 0.55, 1) ** 1.6, at = d < 0.55 ? [lerp(home[0], over[0], leg), lerp(home[1], over[1], leg) - 60 * Math.sin(Math.PI * leg)] : [0, lerp(over[1], 0, fall)], size = lerp(SIZE, 0.95, leg), k = size / 0.95;
  const wires = (z) => { for (let i = 0; i < 6; i++) { const y = -110 + i * 44, p = [-152 * c + z * n, y], q = [152 * c + z * n, y], on = mix(shade(look.iron, 0.35), look.heat, hot); if (hot > 0.02) g.line([p, q], { stroke: look.heat, thick: 11, alpha: 0.16 * hot, cap: "round" }).line([p, q], { stroke: look.heat, thick: 7.4, alpha: 0.24 * hot, cap: "round" }); g.line([p, q], { stroke: look.edge, thick: 3.6 + 2 * g.px, cap: "round" }).line([p, q], { stroke: on, thick: 3.6, cap: "round" }).line([[p[0] - 0.5 * n, y - 0.6], [q[0] - 0.5 * n, y - 0.6]], { stroke: mix(on, look.butter, 0.7 * hot + 0.1), thick: 1.3, cap: "round" }); } };
  if (near) g.with({ clip: pane }, () => wires(-50));
  if (s.turn < 0.9999) g.with({ at: [at[0] + D * n, at[1]], scale: [Math.max(c, 0.002), 1] }, () => g.with({ clip: [[cutAt(s.turn) * k, -220], [220, -220], [220, 220], [cutAt(s.turn) * k, 220]] }, () => slice(g, look, { s: size, toast: T, shadow: d < 0.55 ? [10, 13].map((v) => v * (1 - smooth(part(d, 0.3, 0.54)))) : undefined })));
  const inside = smooth(part(cutAt(s.turn), -128, -100)); // the cut side shows only once the knife is in the bread
  if (s.turn > 0.015 && inside > 0.01) g.with({ at: [at[0] + cutAt(s.turn) * k * c, at[1]], scale: [n * k * inside, k] }, () => section(g, look, s.sec, t));
  if (!near) return;
  g.with({ clip: pane }, () => { wires(50); vapor(g, look, s, t, c, n, hot); });
  if (s.turn > 0.5) { const k = smooth(part(s.turn, 0.75, 1)); g.label(`${Math.round(T)} °C`, [D + 2.4, lerp(-8.5, 3, smooth(part(s.sec, 90, 150)))], { size: 21, anchor: "start", color: look.white, alpha: k, bold: true, halo: look.iron }); }
  // the body in front, with its window
  const flash = clamp(1 - s.turn);
  g.poly([body, [...pane].reverse()], { rule: "evenodd", fill: g.linear([-160, -190], [250, 200], [[0, mix(look.water, look.white, 0.42)], [0.35, look.water], [1, shade(look.water, -0.24)]]), stroke: look.edge, width: 1.5 });
  g.line(box(-198, -178, 368, 182, 47).slice(47).concat(box(-198, -178, 368, 182, 47).slice(0, 2)), { stroke: look.white, width: 2, alpha: 0.7 });
  g.poly([box(-176, -154, 176, 154, 28), [...pane].reverse()], { rule: "evenodd", fill: g.linear([-170, -150], [170, 150], [[0, mix(look.butter, look.white, 0.5)], [0.5, look.butter], [1, shade(look.butter, -0.35)]]), stroke: look.edge, width: 1.2 });
  g.with({ clip: pane }, () => { for (const [x, w] of [[-150, 46], [-88, 14]]) g.poly([[x, 150], [x + w, 150], [x + w + 150, -150], [x + 150, -150]], { fill: look.white, alpha: 0.1 * flash }); });
  gauge(g, look, [274, -72], T); knob(g, look, DIAL, s.sec);
}
/** What the needle reads: the heat of the surface of the bread. */
function gauge(g, look, at, T) {
  const an = (v) => ((-125 + v) * Math.PI) / 180 - Math.PI / 2;
  g.circle(at, 74, { fill: g.linear([at[0] - 60, at[1] - 60], [at[0] + 60, at[1] + 60], [[0, mix(look.butter, look.white, 0.5)], [1, shade(look.butter, -0.35)]]), stroke: look.edge, width: 1.3 }).circle(at, 65, { fill: look.white, stroke: look.edge, width: 1 });
  g.arc(at, 55, an(140), an(200), { stroke: look.crust, thick: 8 }).arc(at, 55, an(96), an(104), { stroke: look.water, thick: 8 });
  for (let v = 0; v <= 250; v += 10) g.line([polar(v % 50 ? 56 : 51, an(v), at), polar(61, an(v), at)], { stroke: look.edge, width: v % 50 ? 0.8 : 1.4 });
  for (const v of [0, 50, 100, 150, 200, 250]) g.type(String(v), polar(39, an(v), at), 13.5, { fill: look.edge, anchor: "middle", base: "middle", weight: 500 });
  g.type("°C", [at[0], at[1] + 40], 13, { fill: look.soft, anchor: "middle", base: "middle" });
  const tip = polar(53, an(T), at), side = (e) => polar(4, an(T) + e * (Math.PI / 2), at); g.poly([side(1), tip, side(-1), polar(16, an(T) + Math.PI, at)], { fill: look.heat, stroke: look.edge, width: 0.9 }).circle(at, 7, { fill: look.iron, stroke: look.edge, width: 1 });
}
/** The dial: minutes around it, and a line to turn. */
function knob(g, look, at, sec) {
  for (let i = 0; i <= 24; i++) { const a = turnOf(i * 10), big = i % 6 === 0; g.line([polar(56, a, at), polar(big ? 64 : 61, a, at)], { stroke: look.edge, width: big ? 1.6 : 0.9 }); if (big) g.type(String(i / 6), polar(76, a, at), 17, { fill: look.edge, anchor: "middle", base: "middle", weight: 600 }); }
  g.circle([at[0] + 5, at[1] + 7], 51, { fill: look.edge, alpha: 0.22 }).circle(at, 51, { fill: g.linear([at[0] - 40, at[1] - 40], [at[0] + 40, at[1] + 40], [[0, shade(look.white, 0.2)], [0.5, look.white], [1, shade(look.white, -0.25)]]), stroke: look.edge, width: 1.4 });
  g.line(range(40, (i) => [polar(46, (i / 40) * TAU, at), polar(50, (i / 40) * TAU, at)]), { stroke: look.edge, width: 0.8, alpha: 0.5 });
  const a = turnOf(sec); g.line([polar(-20, a, at), polar(44, a, at)], { stroke: look.edge, thick: 15, cap: "round" }).line([polar(-20, a, at), polar(44, a, at)], { stroke: look.yolk, thick: 12, cap: "round" });
  g.type("min", [at[0], at[1] + 76], 13, { fill: look.edge, anchor: "middle", base: "middle" });
}
const PORES = range(230, (i) => ({ z: D * 0.98 * spread(i, 21), y: 114 * spread(i, 22), r: 0.5 + 2.6 * hash(i, 23) ** 2.4, a: 3 * hash(i, 24) })), BEADS = range(260, (i) => ({ z: D * 0.97 * spread(i, 31), y: 113 * spread(i, 32), r: 0.45 + 0.75 * hash(i, 33) }));
/** The cut side of the slice: wet in the middle, dry near the wires, brown at the skin. */
function section(g, look, sec, t) {
  const T = skin(sec), deep = dryTo(sec), crumb = mix(look.dough, look.white, 0.5), damp = mix(crumb, look.water, 0.06), fine = smooth(part(g.px, 0.12, 0.4)), heat = (d) => (deep < 0.01 ? T : lerp(T, 100, clamp(d / deep))), tone = (d) => browned(look, heat(d), crumb), q = (d) => d / (2 * D), dry = range(9, (i) => (i / 8) * Math.max(deep, 0.001));
  const half = dry.map((d) => [q(d), tone(d)]), stops = [...half, [q(deep + 0.7), damp], [1 - q(deep + 0.7), damp], ...half.map(([p, c]) => [1 - p, c]).reverse()], shape = box(-D, -114, D, 114, 7);
  g.poly(shape, { fill: g.linear([-D, 0], [D, 0], stops) });
  g.with({ clip: shape }, () => {
    for (const p of PORES) { const d = D - Math.abs(p.z), c = d < deep ? tone(d) : damp; g.ellipse([p.z, p.y], p.r * 0.8, p.r * 1.3, { fill: mix(c, look.wood, 0.36), stroke: mix(c, look.crust, 0.45), width: 0.8 }, p.a * 0.3); }
    for (const b of BEADS) { const k = smooth(part(D - Math.abs(b.z), deep, deep + 1.6)); if (k > 0.02) g.circle([b.z, b.y], b.r * k * lerp(1, 0.8, fine), { fill: look.water, stroke: mix(shade(look.water, -0.5), look.water, fine), width: 0.9, alpha: lerp(1, 0.75, fine) }).circle([b.z - b.r * 0.3 * k, b.y - b.r * 0.35 * k], b.r * 0.28 * k, { fill: look.white }); }
    for (const e of [-1, 1]) g.poly([[-D, e * 114], [D, e * 114], [D, e * 109], [-D, e * 109]], { fill: look.crust });
  });
  g.poly(shape, { stroke: look.edge, width: 1.6 });
}
/** Water leaving as steam, from the edge of the wet part out past the wires. */
function vapor(g, look, s, t, c, n, hot) {
  const much = hot * smooth(part(s.sec, 12, 40)) * (1 - 0.8 * smooth(part(s.sec, 100, 155))); if (much < 0.02) return;
  for (let i = 0; i < 40; i++) {
    const e = i % 2 ? 1 : -1, y0 = -104 + Math.floor(i / 2) * 11.6 + 7 * spread(i, 43), from = D - dryTo(s.sec) * 0.4, reach = 8 + 17 * hash(i, 41), tall = 30 + 26 * hash(i, 45), side = 120 * spread(i, 44) * c + cutAt(s.turn) * c * n, turns = 6 + 3 * hash(i, 46);
    // a thread of steam: out of the bread, then up, swaying more the higher it gets
    const mid = range(41, (j) => { const u = j / 40, sway = u * (1.2 + 3.4 * u) * Math.sin(u * turns - t * 1.6 + i * 1.9); return [side + e * (from + reach * (1 - (1 - u) ** 2.2)) * n + sway * (n + 3 * c), y0 - tall * u ** 1.7]; }), wide = (u) => (0.5 + 0.75 * hash(i, 42)) * Math.sin(Math.PI * u) ** 0.7 * (1 + 0.45 * Math.sin(u * turns * 1.3 + i));
    const lip = (k) => mid.map((p, j) => { const a = mid[Math.max(0, j - 1)], b = mid[Math.min(40, j + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = k * wide(j / 40); return [p[0] - (w * (b[1] - a[1])) / d, p[1] + (w * (b[0] - a[0])) / d]; });
    g.poly([...lip(1), ...lip(-1).reverse()], { fill: g.linear(mid[0], mid[40], [[0, alpha(look.white, 0.1)], [0.25, alpha(look.white, 0.72)], [0.65, alpha(look.white, 0.4)], [1, alpha(look.white, 0)]]), alpha: much * (0.45 + 0.45 * hash(i, 47)) });
  }
}

// ---- Close up: protein chains, their loose ends, and sugar
const CHAINS = [-6.3, -3.1, 0.1, 3.3, 6.5], along = (k, x, t, tight) => CHAINS[k] * (1 - 0.1 * tight) + 0.42 * Math.sin(x * 0.85 + k * 2.1) + 0.05 * Math.sin(t * 1.3 + x * 0.6 + k);
const ARMS = CHAINS.flatMap((_, k) => range(27, (i) => ({ k, x: -27.95 + i * 2.15 + 0.25 * spread(k * 27 + i, 60), up: i % 2 ? -1 : 1, n: k * 27 + i })));
const wide = (env) => (env.view[2] - env.view[0]) / 2 + 1.5;
function closeUp(g, look, s, env, t, small) {
  // diving in: the crumb takes on its close-up color, and the chains slide in from both sides, one after another
  g.flood(look.dough, { alpha: smooth(part(small, 0.25, 0.85)) }); const slid = CHAINS.map((_, k) => (k % 2 ? 1 : -1) * 48 * (1 - smoother(part(small, 0.06 * k, 0.72 + 0.06 * k)))); g.with({ at: C }, () => {
    const b = s.brown, pathOf = (k) => range(201, (i) => { const x = -28 + i * 0.28; return [x + slid[k], along(k, x, t, b)]; }), stain = (x, k) => smooth(clamp(b * 2.2 - 0.9 * Math.min(1, Math.abs(((x + 30.1 + 1.075) % 2.15) - 1.075)) - 0.25 * hash(k, 9)));
    if (small > 0.9) for (let i = 0; i < 200; i++) { const p = [24 * spread(i, 51), 10 * spread(i, 52)]; g.circle(p, 0.05 + 0.13 * hash(i, 53), { fill: shade(look.dough, -0.1), alpha: 0.7 * part(small, 0.9, 1) }); }
    const S = ARMS.map((m) => ({ ...m, x: m.x + slid[m.k], x0: m.x })).filter((m) => Math.abs(m.x + C[0] - (env.view[0] + env.view[2]) / 2) < wide(env) + 1.5).map((m) => { const on = smooth(part(s.dock, 0.05 + 0.5 * hash(m.n, 61), 0.5 + 0.5 * hash(m.n, 61))), break1 = smooth(part(b, 0.35 * hash(m.n, 62), 0.4 + 0.35 * hash(m.n, 62))), root = [m.x, along(m.k, m.x0, t, b)], ball = [m.x + 0.1 * Math.sin(t * 2 + m.n), root[1] + m.up * 0.72], seat = [ball[0], ball[1] + m.up * 0.72], free = [m.x + 1.0 + 0.7 * spread(m.n, 63) + 0.16 * Math.sin(t * 1.1 + m.n), root[1] + m.up * (1.75 + 0.35 * hash(m.n, 64)) + 0.14 * Math.cos(t * 0.9 + m.n * 2)]; return { ...m, on, gone: break1, root, ball, seat, free }; });
    // bridges: what the big pieces turn into, reaching over to the next chain
    for (const m of S) { const to = m.k + m.up; if (to < 0 || to > 4 || m.gone <= 0.01) continue; const far = [m.x + 0.5 * spread(m.n, 65), along(to, m.x - slid[to], t, b)], pts = range(13, (i) => { const u = (i / 12) * smooth(part(m.gone, 0.15, 1)); return [lerp(m.root[0], far[0], u) + 0.24 * Math.sin(u * 7 + m.n), lerp(m.root[1], far[1], u)]; }); g.line(pts, { stroke: look.edge, thick: 0.34 + 2.6 * g.px, cap: "round", join: "round" }).line(pts, { stroke: look.crust, thick: 0.34, cap: "round", join: "round" }); }
    for (let k = 0; k < 5; k++) {
      const pts = pathOf(k); g.line(pts, { stroke: look.edge, thick: 0.62 + 2.8 * g.px, join: "round", cap: "round" });
      const [v0, , v1] = env.view, x0 = v0 - C[0] - 1, x1 = v1 - C[0] + 1; g.line(pts, { stroke: b > 0 ? g.linear([x0, 0], [x1, 0], range(61, (i) => [i / 60, mix(look.white, look.crust, 0.92 * stain(lerp(x0, x1, i / 60) - slid[k], k))])) : look.white, thick: 0.62, cap: "round", join: "round" });
      g.line(pts.map(([x, y]) => [x, y - 0.15]), { stroke: mix(look.white, look.yolk, 0.5 * b), thick: 0.09, alpha: 0.8 });
    }
    for (const m of S) { const col = mix(look.white, look.crust, m.gone), ball = mix(look.yolk, look.crust, m.gone); g.line([m.root, m.ball], { stroke: look.edge, thick: 0.24 + 2.6 * g.px, cap: "round" }).line([m.root, m.ball], { stroke: col, thick: 0.24, cap: "round" }); g.circle(m.ball, 0.27, { fill: g.radial(m.ball, 0.27, [[0, mix(ball, look.white, 0.5)], [0.6, ball], [1, shade(ball, -0.25)]], [m.ball[0] - 0.1, m.ball[1] - 0.12]), stroke: look.edge, width: 1.3 }); }
    for (const m of S) {
      const at = [lerp(m.free[0], m.seat[0], m.on), lerp(m.free[1], m.seat[1], m.on) + 0.25 * Math.sin(Math.PI * m.on) * -m.up], still = m.n % 3 === 0, away = still ? m.gone : 0;
      ring(g, look, { at: [at[0] + away * 1.6 * spread(m.n, 66), at[1] - away * 9], r: 0.5 * (1 - 0.15 * m.gone), rot: m.up * 0.5 + (1 - m.on) * (0.6 + 0.2 * Math.sin(t * 0.8 + m.n)) + away * 3, color: mix(look.butter, look.crust, still ? 0.2 * m.gone : m.gone), open: still ? m.gone : 0.0 });
      if (m.on > 0.5 && m.on < 1 || (m.on >= 1 && s.dock < 1)) wet1(g, look, [m.seat[0] + 0.7 + 2.4 * part(m.on, 0.5, 1), m.seat[1] - 7 * part(m.on, 0.55, 1) ** 1.5], 0.17, m.n, smooth(part(m.on, 0.5, 0.7)));
    }
    // small pieces on their way to somebody's nose
    if (b > 0.02) for (let i = 0; i < 16; i++) { const u = (t * 0.09 * (0.7 + 0.6 * hash(i, 71)) + hash(i, 72)) % 1, p = [9 * spread(i, 73) + 0.4 * Math.sin(u * 9 + i), lerp(6, -7, u)]; whiff(g, look, p, 0.27, i, i * 1.7 + t * 0.5 * spread(i, 74), smooth(part(b, 0.4 + 0.3 * hash(i, 75), 0.7 + 0.3 * hash(i, 75)))); }
  });
}
