import { TAU, add, along, clamp, dist, lerp, mod, phase, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import look from "./look.mjs";
import { bit, electron, hello, number, ringField, round, thread } from "./parts.mjs";

// 2 units are 1 mm. The reader is a round puck with a ring of wire (radius RING) just under its lid, at height LID. The card is 85.6 x 54 mm, and its coil runs along the edge.
const RING = 66, LID = 24, CW = 171, CH = 108, WIRE = [81, 50];
const LINES = [13, 24, 35, 40, 45, 50, 55].map((x0) => { // each line of the field above the lid, followed from the middle of the ring until it comes down again, on the lid or on the table
  const go = (p) => { const b = ringField(RING, p), l = Math.hypot(...b) || 1; return [b[0] / l, b[1] / l]; }, L = [[x0, 0]]; let p = [x0, 0];
  for (let i = 0; i < 140; i++) { const h = 0.05 * Math.hypot(p[0], p[1]) + 1.1, m = go(add(p, go(p), h / 2)), q = add(p, m, h); const low = q[0] > 112 ? -LID : 0; if (q[1] < low) { L.push([lerp(p[0], q[0], (p[1] - low) / (p[1] - q[1])), low]); break; } L.push(q); p = q; if (Math.hypot(...q) > 700) break; } return L; });
const TURNS = 12, GRID = range(9, (i) => (i - 4) / 4.5).flatMap((a) => range(7, (j) => [a * WIRE[0], ((j - 3) / 3.5) * WIRE[1]]));
const COS = (d) => Math.cos(rad(d)), SIN = (d) => Math.sin(rad(d));
/** Where the middle of the card is: it can't sink into the reader, so on edge it stands higher. */
const middle = (s) => [0, 0, LID + Math.max(s.h, (CH / 2) * Math.abs(SIN(s.tilt)) + 5)];
/** How much of the field goes through the card's coil, from the field of the ring added up over the whole coil. */
const through = (s) => { const c = middle(s); let q = 0; for (const [a, b] of GRID) { const p = [a, b * COS(s.tilt), c[2] - LID + b * SIN(s.tilt)], r = Math.hypot(p[0], p[1]), [bx, bz] = ringField(RING, [r, p[2]]); q += bz * COS(s.tilt) - bx * (p[1] / (r || 1)) * SIN(s.tilt); } return Math.abs(q) / GRID.length; };
const WAKES = through({ h: 80, tilt: 0 }); // a card wakes at about 4 cm
const FLIP = 1.356, FLICK = 0.8475; // on screen, each second: ten million and one million times slower than in a shop
const REPLY = range(24, (i) => bit(number(hello(0.13 + 0.09 * Math.floor(i / 8))), i % 8)), load = (u) => { const i = Math.floor(u), f = u - i, a = REPLY[mod(i, 24)], b = REPLY[mod(i + 1, 24)]; return lerp(a, b, smooth(clamp((f - 0.82) / 0.18))); };
const loop = (inset) => round(-WIRE[0] + inset, -WIRE[1] + inset, WIRE[0] - inset, WIRE[1] - inset, 9 - inset * 0.5, 5);
const CHIP = [-55.4, 6.2], COIL = [[CHIP[0] - 4, CHIP[1] - 7], [CHIP[0] - 4, -WIRE[1] + 8], ...range(4, (k) => { const L = loop(k * 2.6), i = 24 - 5; return [...L.slice(i), ...L.slice(0, i)]; }).flat(), [-WIRE[0] + 10, CHIP[1] - 3], [CHIP[0] - 9, CHIP[1] - 3]];

export default {
  ask: "How does a card with no battery answer the reader?",
  live: true, still: 1.05,
  opening: { h: 92, tilt: 0, clear: 0, pitch: 17, yaw: -30, field: 1, say: 0, tape: 0, near: 0, gone: 0 },
  frame: [-280, -250, 560, 330], tall: [-190, -290, 380, 400],
  title: { set: { h: 88, tilt: 16 }, frame: [-196, -196, 392, 262], tall: [-128, -250, 256, 330], at: "l", room: [0.33, 0, 1.06, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "A coil in the reader makes a dome of magnetism that nobody can see. It swings one way and back 13.56 million times a second, slowed down ten million times here.", at: "r", set: { gone: 1, pitch: 26 }, frame: [-150, -160, 366, 230], tall: [-124, -220, 248, 300] },
    { say: "Inside the card a thin coil runs along the edge to a chip. There is no battery.", at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.1, 1, 1], set: { clear: 1, h: 330, field: 0, pitch: 52, yaw: -24 }, frame: [-90, -314, 172, 107], tall: [-98, -322, 86, 182] },
    { say: "Lower the card into the dome. Every swing of the field pushes charge around the coil, one way and then back, and that wakes the chip.", at: "l", set: { clear: 1, h: 34, pitch: 30 }, frame: [-196, -130, 326, 190], tall: [-112, -200, 224, 290] },
    { say: "The card can't call out.\nIt can only tug.", size: "l", at: "r", set: { clear: 1, h: 34, say: 1, pitch: 17, yaw: -34 }, frame: [-176, -140, 400, 210], tall: [-120, -210, 240, 300] },
    { say: "The chip switches a load onto its coil, off and on. Each time, more charge runs in the card, and that weakens the field that drives it.", at: "l", set: { clear: 1, h: 34, say: 1, near: 1, pitch: 52, yaw: -20, field: 0.4 }, frame: [-100, -84, 136, 108], tall: [-92, -92, 92, 116] },
    { say: "The reader feels its own field sag and swell, and that pattern is the reply. (The sag is drawn far too strong and slowed down a million times. In a real card, one bit lasts as long as eight flicks.)", at: "tr", room: [0, 0, 1, 1], set: { clear: 1, h: 34, say: 1, tape: 1, pitch: 26, yaw: -30 }, frame: [-150, -170, 620, 330], tall: [-112, -178, 344, 480] },
  ],
  play: { say: "Lower the card until the chip wakes. Then turn it on edge inside the dome and put it back to sleep.", at: "l", set: { clear: 1, h: 128, say: 1, pitch: 22, yaw: -30, tilt: 0, tape: 0, near: 0 }, frame: [-206, -216, 352, 270], tall: [-124, -270, 248, 350] },
  handles: [
    { key: "h", min: 6, max: 190, label: "Height of the card above the reader", from: 7, at: (s) => view(s).p(place(s, [CW / 2 - 14, 0])), value: (s) => `${(s.h / 20).toFixed(1)} centimeters up. The chip is ${through(s) >= WAKES ? "awake" : "asleep"}` },
    { key: "tilt", min: 0, max: 90, label: "Tilt of the card, in degrees", from: 7, at: (s) => view(s).p(place(s, [10, CH / 2 - 4])), value: (s) => `${Math.round(s.tilt)} degrees from flat. The chip is ${through(s) >= WAKES ? "awake" : "asleep"}` },
  ],
  draw(g, s0, env) {
    const s = env.tall && s0.tape > 0 ? { ...s0, yaw: s0.yaw - 34 * s0.tape, pitch: s0.pitch + 12 * s0.tape } : s0; // on a phone the reply runs down the page, so that all of it shows
    const { look: K, t } = env, c = middle(s), away = [0, 0, 460 * s.gone ** 2], C = add3(c, away), n = [0, -SIN(s.tilt), COS(s.tilt)], got = s.gone > 0.5 ? 0 : through(s), wake = smooth(clamp((got / WAKES - 0.94) / 0.12)), w0 = view(s), P = (q, z = 0) => { const a = place(s, q, z); return w0.p(add3(a, away)); };
    const swing = Math.sin(TAU * FLIP * t), now = s.say * wake * load(FLICK * t), dome = s.field * (1 - 0.42 * now), P0 = w0.p([0, 0, 0]);
    g.flood(K.ground); g.glow([P0[0], P0[1] - 60], 420, mix(K.ground, K.field, 0.35), 0.5 * s.field);
    // ---- the reader: a dark puck with a glass lid over its ring of copper
    const w = view(s, g); g.shadow([P0[0] + 14, P0[1] + 14], 136, 136 * SIN(s.pitch) + 10, 0.75);
    w.cylinder({ at: [0, 0, 0], r: 112, h: 7, color: shade(K.graphite, 0.05) }); w.cylinder({ at: [0, 0, 7], r: 106, h: LID - 8, color: mix(K.graphite, K.silicon, 0.2), rim: 0.04 }); w.done();
    const flat = (r, k = 72) => range(k, (i) => w0.p([r * Math.cos((i / k) * TAU), r * Math.sin((i / k) * TAU), LID]));
    g.poly(flat(98), { fill: shade(K.graphite, -0.3), stroke: K.edge, width: 1 }).poly(flat(98), { stroke: mix(K.graphite, K.glass, 0.5), width: 1 });
    for (const r of [RING - 4, RING, RING + 4]) g.line([...flat(r), flat(r)[0]], { stroke: shade(K.copper, -0.5), thick: 3.4 }).line([...flat(r), flat(r)[0]], { stroke: K.copper, thick: 2.2 });
    if (s.field > 0) for (let i = 0; i < 26; i++) { const a = ((i + 0.55 * Math.cos(TAU * FLIP * t)) / 26) * TAU; electron(g, K, w0.p([RING * Math.cos(a), RING * Math.sin(a), LID]), 2.1, { k: s.field, glow: 0.3 }); }
    // four small lights, as on a real reader: they come on one after another as the reply is read
    for (let i = 0; i < 4; i++) { const p = w0.p([-27 + 18 * i, -84, LID]), on = s.say * wake * clamp(mod(FLICK * t, 24) / 4 - i); g.ellipse(p, 4.4, 4.4 * SIN(s.pitch), { fill: mix(shade(K.graphite, 0.15), K.voice, on), stroke: K.edge, width: 0.8 }); if (on > 0) g.glow(p, 15, K.voice, 0.7 * on); }
    // ---- the dome. Lines on the far side of the card first, then the card, then the rest. The ones that thread its coil are brighter.
    const front = w0.faces(n) ? 1 : -1, far = [], near = [], heads = [], put = (list, pts, k, j) => { if (pts.length > 1 && k > 0.01) list.push([pts, k, j < 2]); };
    if (dome > 0) for (let q = 0; q < TURNS; q++) { const az = ((q + 0.5) / TURNS) * TAU, ca = Math.cos(az), sa = Math.sin(az); LINES.forEach((L, j) => {
      const pts = L.map(([x, z]) => [x * ca, x * sa, LID + z]), side = pts.map((p) => (p[0] - C[0]) * n[0] + (p[1] - C[1]) * n[1] + (p[2] - C[2]) * n[2]); let threads = false, run = [], was = null;
      const cut = (a, b, sa1, sb1) => { const f = sa1 / (sa1 - sb1); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }, parts = [];
      pts.forEach((p, i) => { const now1 = side[i] * front >= 0; if (was !== null && now1 !== was) { const m = cut(pts[i - 1], p, side[i - 1], side[i]), v = (m[1] - C[1]) * COS(s.tilt) + (m[2] - C[2]) * SIN(s.tilt); if (Math.abs(m[0]) < WIRE[0] && Math.abs(v) < WIRE[1]) threads = !threads; run.push(m); parts.push([run, was]); run = [m]; } run.push(p); was = now1; }); parts.push([run, was]);
      const deep = 0.55 + 0.45 * clamp(0.5 - 0.5 * Math.sin(az + rad(s.yaw))), k = dome * deep * (threads && s.gone < 0.5 ? 1 : 0.5) * (1 - 0.04 * (6 - j)); for (const [r, f] of parts) put(f ? near : far, r.map((p) => w0.p(p)), k, j);
      const m = Math.floor(pts.length * (0.2 + 0.05 * ((q * 5 + j * 3) % 9))), a = w0.p(pts[m]), b = w0.p(pts[m + 1]); if (j % 2 === q % 2) heads.push([a, b, k, side[m] * front >= 0]); }); }
    const O = w0.p([0, 0, LID + 30]), fade = (color, q, tight) => g.radial(O, tight ? 215 : 330, [[0, alpha(color, q)], [tight ? 0.3 : 0.6, alpha(color, q)], [1, alpha(color, 0)]]), bright = 0.45 + 0.55 * Math.abs(swing), big = Math.max(1, 1.5 * g.px);
    const paint = (list, close) => { for (const [pts, k, tight] of list) g.line(pts, { stroke: fade(K.field, 0.16 * k * bright, tight), thick: 6 }).line(pts, { stroke: fade(mix(K.field, K.ink, 0.2), Math.min(1, 1.1 * k * bright), tight), thick: Math.max(1.1, big) });
      for (const [a, b, k, f] of heads) if (f === close) { const l = dist(a, b) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], z = 8 * swing; g.poly([[a[0] + u[0] * z, a[1] + u[1] * z], [a[0] - u[1] * z * 0.5, a[1] + u[0] * z * 0.5], [a[0] + u[1] * z * 0.5, a[1] - u[0] * z * 0.5]], { fill: fade(mix(K.field, K.ink, 0.45), Math.min(1, 1.3 * k)) }); } };
    paint(far, false); this.card(g, K, s, { P, w0, n, wake, got, swing, now, C }); paint(near, true);
    if (s.tape > 0) this.tape(g, K, s, t, w0, wake);
  },
  /** The card. Its plastic turns to glass, so the coil and the chip show. */
  card(g, K, s, { P, w0, n, wake, got, swing, now }) {
    const bright = Math.abs(swing), out = round(-CW / 2, -CH / 2, CW / 2, CH / 2, 6.4, 6), up = w0.faces(n), z = up ? 1.6 : 0, top = out.map((q) => P(q, z)), low = out.map((q) => P(q, 1.6 - z)), face = mix(K.board, K.charge, 0.1), body = 1 - 0.86 * smooth(s.clear);
    g.poly(low, { fill: shade(face, -0.55), alpha: lerp(1, 0.35, s.clear), stroke: K.edge, width: 1.2 });
    g.poly(top, { fill: g.linear(P([-CW / 2, CH / 2], z), P([CW / 2, -CH / 2], z), [[0, alpha(mix(face, K.ink, 0.25), body)], [0.5, alpha(face, body)], [1, alpha(shade(face, -0.3), body)]]) });
    if (s.clear > 0) g.poly(top, { fill: g.linear(P([-CW / 2, CH / 2], z), P([CW / 2, -CH / 2], z), [[0, alpha(K.glass, 0.24 * s.clear)], [0.5, alpha(K.glass, 0.08 * s.clear)], [1, alpha(K.glass, 0.17 * s.clear)]]) });
    // the coil, its charge, and the chip
    if (s.clear > 0) { const pts = COIL.map((q) => P(q, z)); g.line(pts, { stroke: K.edge, thick: 2.1, alpha: s.clear, join: "round" }).line(pts, { stroke: mix(K.copper, K.charge, 0.45 * wake * bright), thick: 1.4 + 0.4 * wake, alpha: s.clear, join: "round" });
      const push = Math.min(1.6, (got / WAKES) * 0.62) * (1 + 1.1 * now) * swing, mids = loop(3.9).map((q) => P(q, z)), ring = [...mids, mids[0]], N = 40; for (let i = 0; i < N; i++) electron(g, K, along(ring, mod((i + 0.9 * push) / N, 1)).p, 1.75, { k: s.clear * clamp(0.25 + got / WAKES), glow: 0.35 + 0.5 * now }); }
    const gold = mix(K.copper, K.shell, 0.45), pad = round(CHIP[0] - 12, CHIP[1] - 11, CHIP[0] + 12, CHIP[1] + 11, 4, 4).map((q) => P(q, z + 0.2)), cc = P(CHIP, z);
    if (wake > 0) g.glow(cc, 82, mix(K.charge, K.voice, now), 0.9 * wake * (0.7 + 0.3 * now)).glow(cc, 30, mix(K.charge, K.voice, now), wake);
    if (up || s.clear > 0) { g.poly(pad, { fill: mix(gold, mix(K.charge, K.voice, now), 0.9 * wake), stroke: K.edge, width: 1 }); const L = (a, b) => [P([CHIP[0] + a[0], CHIP[1] + a[1]], z + 0.2), P([CHIP[0] + b[0], CHIP[1] + b[1]], z + 0.2)]; g.line([L([-12, 4], [-4, 4]), L([-12, -4], [-4, -4]), L([4, 4], [12, 4]), L([4, -4], [12, -4]), L([-4, 7], [-4, -7]), L([4, 7], [4, -7]), L([-4, 7], [0, 11]), L([4, -7], [0, -11]), L([-4, 7], [4, 7]), L([-4, -7], [4, -7])], { stroke: shade(gold, -0.55), width: 1 }); }
    if (s.near > 0) this.load(g, K, s, P, z, now);
    // printing on the plastic
    if (up && body > 0.2) { const o = P([0, 0], z), a = P([1, 0], z), b = P([0, -1], z), px = g.px, m = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]], area = Math.abs(m[0] * m[3] - m[1] * m[2]); if (area > 0.02) { g.ctx.save(); g.ctx.transform(...m, ...o); g.px = px / Math.sqrt(area); const k = clamp((body - 0.2) / 0.6); g.type("Primitives", [73, -36], 15, { anchor: "end", fill: K.shell, alpha: k }).type("5000 1356 0000 8475", [-73, 24], 13, { anchor: "start", fill: K.shell, alpha: k, track: 0.6 }).type("no battery inside", [-73, 42], 8, { anchor: "start", fill: K.shell, alpha: 0.75 * k }); g.ctx.restore(); g.px = px; } }
    g.poly(top, { stroke: s.clear > 0.5 ? K.glass : K.edge, width: 1.3, alpha: s.clear > 0.5 ? 0.9 : 1 }).line(top.slice(12, 20), { stroke: mix(face, K.ink, 0.7), width: 1.1, alpha: 0.7 });
  },
  /** Beside the chip: a switch, and a coil of thin wire that charge can hardly get through. */
  load(g, K, s, P, z, now) {
    const Q = (x, y) => P([CHIP[0] + x, CHIP[1] + y], z + 0.3), k = s.near, zig = [[30, -6], ...range(7, (i) => [33 + 4 * i, -6 + (i % 2 ? 4.4 : -4.4)]), [61, -6]];
    const wires = [[Q(12, 6), Q(22, 6)], [Q(33, 6), Q(68, 6), Q(68, -6), Q(61, -6)], [Q(30, -6), Q(12, -6)]]; g.with({ alpha: k }, () => {
      g.line(wires, { stroke: K.edge, thick: 2.2 }).line(wires, { stroke: K.copper, thick: 1.4 }).line(zig.map((q) => Q(...q)), { stroke: K.edge, thick: 2.8, join: "round" }).line(zig.map((q) => Q(...q)), { stroke: mix(K.shell, K.voice, now), thick: 1.8, join: "round" });
      if (now > 0) g.glow(Q(45, -6), 30, K.voice, 0.6 * now); const a = Q(22, 6), b = Q(22 + 11 * Math.cos(0.75 * (1 - now)), 6 + 11 * Math.sin(0.75 * (1 - now))); g.line([a, b], { stroke: K.edge, thick: 3, cap: "round" }).line([a, b], { stroke: mix(K.shell, K.voice, now), thick: 2, cap: "round" }); for (const q of [a, Q(33, 6)]) g.circle(q, 1.7, { fill: K.silicon, stroke: K.edge, width: 0.9 });
      g.label("switch", Q(30, 19), { size: 18, bold: true, alpha: k, halo: K.graphite }).label("load", Q(46, -19), { size: 18, bold: true, alpha: k, halo: K.graphite }); });
  },
  /** What the reader feels, laid out along the table: sixteen swings for each flick, and the height falls whenever the card tugs. The newest part is beside the reader. */
  tape(g, K, s, t, w0, wake) {
    const X0 = 128, X1 = 128 + 372 * s.tape, U = 31, now = FLICK * t, high = (x) => 62 * (1 - 0.42 * wake * load(now - (x - X0) / U)) * smooth(clamp((x - X0) / 14)) * smooth(clamp((X1 - x) / 30)), at = (x, z) => w0.p([x, -40, z]);
    const n = Math.max(2, Math.round((X1 - X0) / 0.32)), xs = range(n, (i) => X0 + ((X1 - X0) * i) / (n - 1)), mid = 66, wave = xs.map((x) => at(x, mid + high(x) * Math.sin(TAU * 16 * (now - (x - X0) / U)) * 0.98));
    g.poly([...range(40, (i) => at(lerp(X0, X1, i / 39), -6)), ...range(40, (i) => at(lerp(X1, X0, i / 39), -18))], { fill: K.shadow, alpha: 0.3 });
    g.line(wave, { stroke: K.field, thick: Math.max(0.7, g.px), alpha: 0.8 }); const top = range(200, (i) => { const x = lerp(X0, X1, i / 199); return at(x, mid + high(x)); }); thread(g, K, top, { thick: 2.4, glow: 1.4, k: s.tape });
  },
  notes: {
    answer: "The reader surrounds itself with a magnetic field that swings back and forth millions of times a second. The field pushes charge around a coil hidden in the card, and that wakes the chip. To answer, the chip switches an extra load on and off. Each time, the reader feels its own field sag, and it reads the pattern.",
    meet: [["Paying with a phone", "A phone plays the part of a card. It uses the same field, which reaches about 4 centimeters."], ["Passports", "A passport with a small gold symbol on the cover has such a chip and coil inside. The border desk wakes it."], ["Two cards in one wallet", "Both chips wake in the same field. Readers have a way to make them take turns, but many ask you to show one card."], ["Library books and ski passes", "Many carry the same kind of coil, with a chip that can do little more than say its number."]],
    number: ["13.56 MHz", "How often the reader's field swings one way and back: 13,560,000 times a second. The card flicks its load at one sixteenth of that speed, and one bit lasts as long as eight flicks."],
    wrong: ["There must be a tiny battery in the card.", "There is none. The card gets all its power from the reader, and only while it lies in the field."],
    about: { name: "Contactless smart card", wiki: "https://en.wikipedia.org/wiki/Contactless_smart_card" }, see: ["electricity/transformer", "devices/wireless-charging", "devices/antenna"],
  },
};
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], VOID = { px: 1, look };
function view(s, g = VOID) { return space(g, { yaw: s.yaw, pitch: s.pitch, at: [0, 0] }); }
/** A point of the card (x along it, y across it, z up through it) in the room. */
function place(s, [a, b], z = 0) { const c = middle(s); return [c[0] + a, c[1] + b * COS(s.tilt) - z * SIN(s.tilt), c[2] + b * SIN(s.tilt) + z * COS(s.tilt)]; }
