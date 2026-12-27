import { TAU, add, clamp, hash, lerp, mod, polar, rad, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { electron, plus } from "./parts.mjs";

// Forty boxes of glass with an island of silicon in each. One of them is taken apart: its front is cut away at y = 0, y runs away from the reader, z is up.
// One unit is about a nanometer, so the glass under the island is 8 units thick. The electrons are drawn far too large.
const BOX = { w: 54, d: 66, h: 42 }, ISLE = { w: 46, z0: 8, z1: 30 }, STEP = [134, 108], LID = [42, 62], PIVOT = 70, ARM = 74, LEAN = 52;
const WORD = "hello", full = (col, row) => ((WORD.charCodeAt(row) >> (7 - col)) & 1) === 0; // eight boxes to a letter, the first letter at the back. A full box is a 0
const HOME = [4, 4]; // the box that is opened: column and row
const on = ([yaw, pitch], [x, y, z = 0]) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)); return [x * c - y * s, -((x * s + y * c) * Math.sin(rad(pitch)) + z * Math.cos(rad(pitch)))]; };
const see = (k, p, w, h, u = 0.5, v = 0.5) => { const c = on(k, p); return [c[0] - u * w, c[1] - v * h, w, h]; };
const FAR = { yaw: -31, pitch: 36, yawT: -58, pitchT: 44 }, CUT = { yaw: -17, pitch: 13, yawT: -17, pitchT: 13 }, f = [FAR.yaw, FAR.pitch], ft = [FAR.yawT, FAR.pitchT], c = [CUT.yaw, CUT.pitch];
/** The share of the island that a pull of v volts fills. Tunneling grows so steeply that 15 volts do next to nothing and 20 fill it. */
const fills = (v) => clamp(v <= 0 ? 0 : (v / 20) ** 2 * Math.exp(-9 * (20 / v - 1)));
/** What the island holds now: what it kept, changed at once by a pull or a push that is strong enough. */
const holds = (s) => { const v = s.push * s.power; return v > 0 ? Math.max(s.kept, fills(v)) : Math.min(s.kept, 1 - fills(-v)); };
const COUNT = 16, SEAT = range(COUNT, (i) => [-39 + (i % 8) * 11.1 + (i > 7 ? 3.4 : 0) + 1.2 * spread(i, 4), i > 7 ? 14.6 : 23.6]), START = range(COUNT, (i) => -42 + 84 * hash(i, 9));

export default {
  ask: "How does a phone keep your photos with no power?",
  live: true, still: 1.1,
  opening: { ...FAR, cell: 0, kept: 0, push: 0, power: 1, lever: 0, pair: 0 },
  frame: see(f, [-66, 0, 20], 420, 262), tall: see(ft, [-66, 0, 20], 260, 390),
  title: { set: {}, frame: see(f, [-134, 20, 20], 400, 250, 0.4, 0.42), tall: see(ft, [-134, 30, 20], 270, 450, 0.46, 0.36), at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "Photos, songs and messages are all kept in billions of tiny boxes. A box full of electrons is a 0 and an empty one is a 1. These forty spell hello.", set: {}, frame: see(f, [-110, 200, 0], 1360, 850, 0.54, 0.47), tall: see(ft, [-100, 200, 0], 880, 1120, 0.5, 0.57), at: "br", room: [0, 0, 1, 1] },
    { say: "Here is one, cut open. An island of silicon sits in glass on every side. Below it runs a road for electrons, and above it lies a strip of metal.", set: { ...CUT, cell: 1 }, frame: see(c, [0, 0, 8], 400, 250, 0.4, 0.6), tall: see(c, [0, 0, 10], 250, 310, 0.5, 0.52), at: "tr", room: [0, 0, 1, 1] },
    { say: "Put a strong plus charge on the metal, about 20 volts, and it pulls. Electrons slip up through the thin glass and onto the island.", set: { ...CUT, cell: 1, push: 18.8, kept: 0.6 }, frame: see(c, [0, 0, 16], 184, 115, 0.52, 0.46), tall: see(c, [0, 0, 18], 124, 160, 0.5, 0.52), at: "bl", room: [0, 0, 1, 1] },
    { say: "The pull ends, and\nthey are shut in.", size: "l", set: { ...CUT, cell: 1, kept: 1 }, frame: see(c, [0, 0, 18], 250, 156, 0.35, 0.6), tall: see(c, [0, 0, 18], 140, 190, 0.5, 0.52), at: "r", room: [0, 0, 1, 1] },
    { say: "To read a box, the phone sends electrons along the road. A full island pushes them back, and nothing gets through. An empty one lets them pass.", set: { ...CUT, cell: 1, kept: 1, pair: 1 }, frame: see(c, [146, 0, 26], 588, 367, 0.48, 0.44), tall: see(c, [0, 0, -78], 262, 400, 0.5, 0.5), at: "bl", room: [0, 0, 1, 1] },
    { say: "Only a strong pull gets electrons through glass. Switch the phone off and nothing pulls, so they stay where they are for years.", flood: "edge", set: { ...CUT, cell: 1, kept: 1, power: 0 }, frame: see(c, [0, 0, 18], 290, 181, 0.62, 0.52), tall: see(c, [0, 0, 18], 150, 210, 0.5, 0.52), at: "l", room: [0, 0, 1, 1] },
  ],
  play: { say: "Lean the lever until electrons cross, then bring it back to the middle and cut the power. After that, find a way to empty the island.", set: { power: 1, kept: 0, push: 3.2, lever: 1 }, frame: see(c, [0, 0, 48], 428, 267, 0.635, 0.465), tall: see(c, [0, 0, 48], 250, 330, 0.5, 0.5), at: "l", room: [0, 0, 1, 1] },
  buttons: [{ name: "off", label: "Cut the power", from: 7, set: { power: 0, push: 0 }, says: (s) => `Everything goes dark. The island is still ${count(holds(s))}` }, { name: "on", label: "Power on", from: 7, set: { power: 1 }, says: "The power is back, and the road is lit" }],
  handles: [{ keys: ["push", "kept"], ranges: [[-21, 21], [0, 1]], label: ["Volts on the metal, from a push on the left to a pull on the right", "How full the island is"], from: 7, keeps: true,
    value: (s) => (s.power < 0.5 ? `The power is off, and the lever does nothing. The island is ${count(holds(s))}` : `${Math.round(s.push)} volts. The island is ${count(holds(s))}`),
    at: (s) => on(c, knob(s.push)),
    drag: (p, s) => { const yaw = rad(CUT.yaw), x = p[0] / Math.cos(yaw), z = (-p[1] - x * Math.sin(yaw) * Math.sin(rad(CUT.pitch))) / Math.cos(rad(CUT.pitch)), a = (Math.atan2(x, Math.max(4, z - PIVOT)) * 180) / Math.PI, v = clamp((a / LEAN) * 20, -21, 21), push = Math.abs(v) < 1.2 ? 0 : v; return { push, kept: s.power < 0.5 ? s.kept : push > 0 ? Math.max(s.kept, fills(push)) : Math.min(s.kept, 1 - fills(-push)) }; } }],
  draw(g, s, env) {
    const { look: K, t, tall } = env, yaw = tall ? s.yawT : s.yaw, pitch = tall ? s.pitchT : s.pitch, w = space(g, { yaw, pitch }), pull = s.push * s.power, dark = 1 - s.power, kept = holds(s);
    g.flood(K.ground);
    const wide = 1 + 9 * s.cell ** 1.7, comes = smooth(clamp(s.cell * 1.7 - 0.7)), line = (i) => (tall ? 4 - i : i); // held upright, the nearest row is on the left and comes first
    // the letters that the rows spell, lying on the floor at the left end of each
    if (s.cell < 1) [...WORD].forEach((q, i) => { const row = line(i); const v = space(g, { yaw, pitch }); v.decal([(-HOME[0] * STEP[0] - 118) * wide, ((HOME[1] - row) * STEP[1] + (tall ? 30 : 4)) * wide, 0], tall ? [0, 1, 0] : [1, 0, 0], tall ? [1, 0, 0] : [0, -1, 0], () => g.type(q, [0, 0], 92, { anchor: "middle", italic: true, fill: K.ink, alpha: 0.9 })); v.done(); });
    // the other boxes, from the back to the front. They move apart when one is opened, and leave the page
    if (s.cell < 1) for (let row = 0; row < 5; row++) for (let col = 0; col < 8; col++) { if (col === HOME[0] && row === HOME[1]) continue; const o = [(col - HOME[0]) * STEP[0] * wide, (HOME[1] - row) * STEP[1] * wide, 0]; box(g, w, K, o, full(col, line(row)) ? 1 : 0, t); }
    const home = (o, held, main) => {
      if (s.cell > 0) under(g, w, K, add3(o, [0, 0, -620 * (1 - comes)]), clamp(comes * 8), t, held, s.power);
      shell(g, w, K, o); if (s.cell > 0) lid(g, w, K, add3(o, [0, 0, 620 * (1 - comes)]), clamp(comes * 8), main ? pull : 0, s.power);
    };
    if (s.pair > 0) { const o = tall ? [0, 0, -190 - 500 * (1 - smooth(s.pair))] : [292 + 700 * (1 - smooth(s.pair)), 0, 0]; home(o, 0, false); }
    if (s.lever > 0) lever(g, w, K, s, t);
    home([0, 0, 0], kept, true);
    if (dark > 0) g.flood(K.edge, { alpha: 0.86 * dark });
    // the electrons of the open box, on the road, in the glass or on the island. They are painted last, because they are all that still glows in the dark
    const lit = kept * smooth(kept); if (lit > 0) g.glow(w.p([0, 0, 19]), 70, K.charge, (0.4 + 0.02 * dark) * lit);
    for (let i = 0; i < COUNT; i++) { const e = clamp(kept * (COUNT + 3) - i, 0, 3) / 3; if (e <= 0) continue; const up = smooth(e), x = lerp(START[i], SEAT[i][0], up), z = lerp(-6, SEAT[i][1], up), inGlass = clamp(1 - Math.abs(z - 4) / 5), j = up >= 1 ? [0.5 * Math.sin(t * 2.1 + i * 2.4), 0.4 * Math.sin(t * 2.7 + i)] : [0, 0]; electron(g, K, w.p([x + j[0], 0, z + j[1]]), 4.3, { k: clamp(e * 6) * (1 - 0.5 * inGlass), glow: 0.4 }); }
  },
  notes: {
    answer: "Each box of flash memory holds an island of silicon wrapped in glass that electrons can't cross without help. A strong pull drags some through the glass onto the island, and when the pull stops they are shut in. A full island blocks the current under it, so the phone can read it. Keeping it full takes no power.",
    meet: [["Every phone", "Your photos stay there with the battery out. Memory cards, USB sticks and most laptops keep things the same way."], ["Toshiba, 1980", "Fujio Masuoka invented it. A colleague named it, because wiping it all at once made him think of a camera's flash."], ["Newer chips", "Most fill a box to one of eight heights, so it holds three bits. Many no longer have an island. They trap the electrons in a layer that doesn't conduct, and stack the boxes many layers high."]],
    number: ["1 year", "How long the storage of a home computer must still remember without power once it is worn out. Fresh from the shop it lasts far longer."],
    about: { name: "Flash memory", wiki: "https://en.wikipedia.org/wiki/Flash_memory" }, see: ["photography/photosite", "electricity/transistor", "devices/digital-sound", "devices/touchscreen"],
  },
};
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], knob = (v) => { const a = rad((clamp(v, -21, 21) / 20) * LEAN); return [ARM * Math.sin(a), 0, PIVOT + ARM * Math.cos(a)]; };
const count = (k) => { return k < 0.04 ? "empty" : k > 0.96 ? "full of electrons" : "partly full of electrons"; };

/** A block with its front face at y = 0: top, right side and front. */
function block(g, w, [ox, oy, oz], [x0, x1], [z0, z1], color, { d = BOX.d, a = 1, line = 1.2, face, edge } = {}) {
  const P = (x, y, z) => w.p([ox + x, oy + y, oz + z]), o = { stroke: edge, width: line }; if (a <= 0) return; g.with({ alpha: a }, () => {
    g.poly([P(x0, 0, z1), P(x1, 0, z1), P(x1, d, z1), P(x0, d, z1)], { fill: shade(color, 0.2), ...o }).poly([P(x1, 0, z0), P(x1, d, z0), P(x1, d, z1), P(x1, 0, z1)], { fill: shade(color, -0.42), ...o }).poly([P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1)], { fill: face ?? g.linear(P(x0, 0, z1), P(x0 + 30, 0, z0), [[0, shade(color, 0.08)], [1, shade(color, -0.12)]]), ...o });
  });
}
/** A closed box: glass all around, an island within, and what the island holds. */
function box(g, w, K, o, fill, t) {
  const px = 1 / g.px, P = (x, y, z) => w.p(add3(o, [x, y, z])), q = P(0, 30, 20); if (q[0] < g.view?.[0] - 200) return;
  const s = P(0, 20, -1); g.shadow([s[0] + 6, s[1] + 6], 78, 34, 0.4);
  shell(g, w, K, o, fill); if (fill <= 0) return; const big = 4.3 * px > 3; g.glow(P(0, 0, 19), 62, K.charge, 0.42);
  SEAT.forEach(([x, z], i) => { const p = P(x + 0.5 * Math.sin(t * 2.1 + i * 2.4 + o[0]), 0, z + 0.4 * Math.sin(t * 2.7 + i + o[1])); if (big) electron(g, K, p, 4.3, { glow: 0.3 }); else g.circle(p, 4.3, { fill: K.charge }); });
}
function shell(g, w, K, o) {
  const P = (x, y, z) => w.p(add3(o, [x, y, z])), { w: a, d, h } = BOX, G = K.glass, line = { stroke: G, width: 1.2 };
  g.poly([P(-a, 0, h), P(a, 0, h), P(a, d, h), P(-a, d, h)], { fill: alpha(G, 0.3), ...line }).poly([P(a, 0, 0), P(a, d, 0), P(a, d, h), P(a, 0, h)], { fill: alpha(mix(G, K.ground, 0.4), 0.42), ...line });
  g.poly([P(-a, 0, 0), P(a, 0, 0), P(a, 0, h), P(-a, 0, h)], { fill: g.linear(P(-a, 0, h), P(a, 0, 0), [[0, mix(G, K.ground, 0.32)], [0.5, mix(G, K.ground, 0.52)], [1, mix(G, K.ground, 0.62)]]), ...line });
  g.poly([[P(-a + 5, 0, h), P(-a + 15, 0, h), P(-a + 5, 0, h - 26), P(-a, 0, h - 26), P(-a, 0, h - 13)], [P(a - 17, 0, 0), P(a - 12, 0, 0), P(a, 0, 26), P(a, 0, 12)]], { fill: K.ink, alpha: 0.16 });
  const i = ISLE.w, dark = mix(K.graphite, K.silicon, 0.16); g.poly([P(-i, 0, ISLE.z0), P(i, 0, ISLE.z0), P(i, 0, ISLE.z1), P(-i, 0, ISLE.z1)], { fill: g.linear(P(0, 0, ISLE.z1), P(0, 0, ISLE.z0), [[0, shade(dark, 0.12)], [1, shade(dark, -0.2)]]), stroke: K.edge, width: 1.3 }).line([P(-i + 1, 0, ISLE.z1 - 0.8), P(i - 1, 0, ISLE.z1 - 0.8)], { stroke: mix(K.silicon, K.ink, 0.3), width: 1, alpha: 0.7 });
}
/** The silicon below, with a road of electrons in it. blocked: 1 when the island above holds its charge. */
function under(g, w, K, o, a, t, kept, power) {
  const base = mix(K.silicon, K.ground, 0.32), end = mix(K.board, K.charge, 0.22), X = 128, blocked = smooth(clamp((kept - 0.25) / 0.5)), P = (x, z) => w.p(add3(o, [x, 0, z]));
  block(g, w, o, [-X, X], [-52, 0], base, { a, edge: K.edge });
  g.with({ alpha: a }, () => {
    for (const e of [-1, 1]) g.poly([P(e * X, 0), P(e * 50, 0), P(e * 50, -13), P(e * 58, -19), P(e * X, -19)], { fill: end, stroke: K.edge, width: 1.1 });
    g.line([P(-50, -12), P(50, -12)], { stroke: K.edge, width: 1, dash: [3, 4], alpha: 0.5 });
    const gap = 13.5, n = 19, run = mod(t * 2.6, 1), flow = 1 - blocked; // the road: electrons run through, or wait at the edge
    for (let i = -1; i <= n; i++) { const x = -X + (i + run) * gap + 4, k = clamp((X - Math.abs(x)) / 9); if (k > 0) electron(g, K, P(x, -7), 4.3, { k: k * flow * (0.35 + 0.65 * power), glow: 0.35 }); }
    if (blocked > 0) for (const e of [-1, 1]) for (let i = 0; i < 6; i++) electron(g, K, P(e * (58 + i * 12.4 + 0.5 * Math.sin(t * 5 + i * 2)), -7), 4.3, { k: blocked * (0.35 + 0.65 * power) * (e < 0 ? 1 : 0.55), glow: 0.35 });
  });
}
/** The strip of metal on top. Plus charge gathers in it when it pulls, electrons when it pushes. */
function lid(g, w, K, o, a, v, power) {
  block(g, w, o, [-54, 54], LID, K.copper, { a, edge: K.edge }); const n = Math.abs(v) / 20 * 9, z = LID[0] + 6.4; for (let i = 0; i < 9; i++) { const k = smooth(clamp(n - i)), slot = [0, -1, 1, -2, 2, -3, 3, -4, 4][i], p = w.p(add3(o, [slot * 10.4 - 4.5, 0, z])); if (v > 0) plus(g, K, p, 4.3, { k: k * a }); else electron(g, K, p, 4.3, { k: k * a, glow: 0.3 }); }
  const q = w.p(add3(o, [48, 0, LID[1] - 5.5])); g.circle(q, 2.6, { fill: mix(K.graphite, K.shell, power), stroke: K.edge, width: 1, alpha: a }); if (power > 0) g.glow(q, 13, K.shell, 0.7 * power * a);
}
/** The lever that sets the pull, standing on the metal, and the scale behind it. */
function lever(g, w, K, s) {
  const drop = 260 * (1 - smooth(s.lever)), P = ([x, y, z]) => w.p([x, y, z + drop]), at = (v, r) => { const a = rad((v / 20) * LEAN); return P([r * Math.sin(a), 6, PIVOT + r * Math.cos(a)]); }, arc = (r) => range(41, (i) => at(-22 + 1.1 * i, r));
  block(g, w, [0, 0, drop], [-15, 15], [LID[1], PIVOT + 5], shade(K.silicon, -0.12), { d: 26, edge: K.edge });
  g.poly([...arc(60), ...arc(39).reverse()], { fill: mix(K.shell, K.ground, 0.1), stroke: K.edge, width: 1.3 }).poly([...range(9, (i) => at(16 + 0.7 * i, 60)), ...range(9, (i) => at(21.6 - 0.7 * i, 54))], { fill: K.coral }).poly([...range(9, (i) => at(-16 - 0.7 * i, 60)), ...range(9, (i) => at(-21.6 + 0.7 * i, 54))], { fill: shade(K.charge, -0.2) });
  for (let v = -20; v <= 20; v += 5) g.line([at(v, 60), at(v, v % 10 ? 56 : 52)], { stroke: K.edge, width: v % 10 ? 1 : 1.8 });
  for (const v of [-20, -10, 0, 10, 20]) { const p = at(v * 0.84, 46); g.type(v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0", p, 8, { font: `"Libre Franklin", sans-serif`, weight: 700, anchor: "middle", base: "middle", fill: K.edge, rot: rad((v / 20) * LEAN * 0.84) }); }
  const a = P([0, 0, PIVOT]), b = add(w.p(knob(s.push)), [0, w.p([0, 0, drop])[1] - w.p([0, 0, 0])[1]]); g.line([add(a, [2, 2.6]), add(b, [2, 2.6])], { stroke: K.edge, thick: 6, alpha: 0.35 }).line([a, b], { stroke: K.edge, thick: 6.6 }).line([a, b], { stroke: K.silicon, thick: 4.6 }).line([add(a, [-1, -0.4]), add(b, [-1, -0.4])], { stroke: shade(K.silicon, 0.5), thick: 1.1 });
  g.circle(a, 6, { fill: K.silicon, stroke: K.edge, width: 1.2 }).circle(a, 2, { fill: K.edge }); g.circle(b, 8.6, { fill: g.radial(b, 8.6, [[0, shade(K.coral, 0.4)], [0.55, K.coral], [1, shade(K.coral, -0.4)]], add(b, [-2.8, -3])), stroke: K.edge, width: 1.3 });
}
