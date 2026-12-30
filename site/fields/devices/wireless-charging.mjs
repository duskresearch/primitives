import { TAU, add, clamp, dist, lerp, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { electron, ringField, round } from "./parts.mjs";

// Everything is cut in half and seen from the side, 4 units to the millimeter. The coil in the pad lies at y = 0, and up on the page is -y.
// Both coils are flat spirals of five turns, 4 cm across. With the phone lying on the pad they are 5 mm apart.
const MM = 4, TURNS = [10, 12.5, 15, 17.5, 20], REST = 5, FLIP = 0.8, PHONE = 150, PAD = 184;
const field = ([x, z]) => TURNS.reduce((a, q) => { const b = ringField(q, [x, z]); return [a[0] + (b[0] * 20) / q, a[1] + (b[1] * 20) / q]; }, [0, 0]);
// ---- how much of the field goes through the phone's coil: a table of the upward field, added up over every turn of a coil that may lie to one side or higher up
const HI = [...range(12, (i) => REST + i * 1.25), ...range(12, (i) => 21 + i * 3)], RS = range(46, (i) => i * 2), UP = HI.map((z) => RS.map((r) => field([r, z])[1]));
const pick = (list, v) => { let i = 0; while (i < list.length - 2 && list[i + 1] < v) i++; return [i, clamp((v - list[i]) / (list[i + 1] - list[i]))]; };
const SPOTS = range(26, (i) => (i - 12.5) * 1.6).flatMap((x) => range(13, (j) => [x, (j + 0.5) * 1.6])).map(([x, y]) => [x, y, TURNS.filter((q) => q > Math.hypot(x, y)).length]).filter((p) => p[2]);
function flux(slide, lift) { const [k, f] = pick(HI, REST + lift); let sum = 0; for (const [x, y, n] of SPOTS) { const r = Math.min(89, Math.hypot(x + slide, y) / 2), i = Math.floor(r), u = r - i, at = (row) => lerp(row[i], row[i + 1] ?? 0, u); sum += n * lerp(at(UP[k]), at(UP[k + 1]), f); } return sum; }
const FULL = flux(0, 0), share = (s) => flux(s.slide, s.lift) / FULL, percent = (s) => Math.round(100 * Math.abs(share(s)));
// ---- lines of the field, spaced so that the same amount of it runs between any two neighbors
const LINES = (() => {
  const xs = range(180, (i) => i * 0.1), sum = [0]; for (let i = 1; i < 180; i++) sum.push(sum[i - 1] + Math.max(0, field([xs[i], 0.6])[1]) * xs[i] * 0.1); const top = sum.at(-1), N = 17, seeds = range(N, (j) => { const q = ((j + 0.35) / N) * top; return xs[sum.findIndex((v) => v >= q)]; });
  const go = (p) => { const b = field(p), l = Math.hypot(...b) || 1; return [b[0] / l, b[1] / l]; };
  return seeds.map((x0) => { const L = [[x0, 0]]; let p = [x0, 0.01]; for (let i = 0; i < 260; i++) { const h = Math.min(0.1 * Math.hypot(...p), 0.2 * Math.min(...TURNS.map((q) => Math.hypot(p[0] - q, p[1])))) + 0.06, q = add(p, go(add(p, go(p), h / 2)), h); if (q[1] < 0) { L.push([lerp(p[0], q[0], p[1] / (p[1] - q[1])), 0]); break; } L.push(q); p = q; if (Math.hypot(...q) > 170) break; } return through(L, 2); });
})();
/** Where a line passes the height z, on its way up and on its way down. */
const passes = (L, z) => { const out = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1][1] - z, b = L[i][1] - z; if (a * b < 0) out.push(lerp(L[i - 1][0], L[i][0], a / (a - b))); } return out; };

export default {
  ask: "How does a phone charge with nothing plugged in?",
  live: true, still: 0.5,
  opening: { slide: 0, lift: 0, away: 0, pick: 0, count: 0, glow: 1 },
  frame: [-300, -230, 600, 330], tall: [-170, -230, 340, 380],
  title: { set: {}, frame: [-250, -236, 500, 286], tall: [-196, -520, 392, 590], at: "bc", on: "graphite", room: [0, 0, 1, 0.68] },
  beats: [
    { say: "A flat coil in the pad makes a magnetic field that nobody can see. It rises through the middle and falls back around the edge, like the water of a fountain.", at: "r", on: "graphite", set: { away: 1 }, frame: [-230, -230, 460, 320], tall: [-172, -470, 344, 520] },
    { say: "The coil is a spiral of copper wire, cut through here. Its current swings one way and back about 100,000 times a second or more, and the field swings with it.", at: "br", on: "graphite", set: { away: 1 }, frame: [22, -36, 92, 46], tall: [30, -56, 62, 82] },
    { say: "The phone has a coil too, flat against its back. Every swing of the field pushes charge through that coil, and the charge goes to the battery.", at: "bl", on: "graphite", set: {}, frame: [-190, -110, 380, 158], tall: [-104, -270, 208, 316] },
    { say: "Only the field that\nthreads the coil counts.", size: "l", at: "bl", on: "graphite", set: { pick: 1 }, frame: [-240, -196, 480, 246], tall: [-150, -410, 300, 456] },
    { say: "Slide the phone 2 centimeters to the side. Some of the field now comes back down through its coil and undoes what goes up. A fifth is left.", at: "br", on: "graphite", set: { pick: 1, count: 1, slide: 20 }, frame: [-150, -140, 420, 190], tall: [-104, -350, 270, 400] },
    { say: "Lift it 2 centimeters, and most of the field has already turned aside below it. A sixth is left. The two coils have to lie close, face to face.", at: "l", on: "graphite", set: { pick: 1, count: 1, lift: 20 }, frame: [-230, -210, 440, 290], tall: [-156, -420, 312, 470] },
  ],
  play: { say: "Lift the phone until half the field is lost. Then slide it along the pad and find the place where nothing gets through.", at: "l", on: "graphite", set: { pick: 1, count: 1, lift: 3, slide: -9 }, low: { frame: [-236, -268, 460, 348] }, frame: [-236, -220, 460, 300], tall: [-168, -460, 336, 512] },
  handles: [{ keys: ["slide", "lift"], ranges: [[-40, 40], [0, 40]], label: ["Phone, from left to right, in millimeters", "Phone, up and down, in millimeters"], from: 7, at: (s) => [s.slide * MM, -s.lift * MM - 44], drag: (p) => ({ slide: p[0] / MM, lift: -(p[1] + 44) / MM }), value: (s) => `${Math.abs(Math.round(s.slide))} millimeters to the side and ${Math.round(s.lift)} up. ${percent(s)} percent of the best is left` }],
  draw(g, s, env) {
    const { look: K, t, view } = env, [x0, y0, x1, y1] = view, now = Math.sin(TAU * FLIP * t), later = Math.cos(TAU * FLIP * t), P = [s.slide * MM, -s.lift * MM - 460 * s.away ** 1.6], part = share(s) * (1 - clamp(s.away * 3)), got = Math.abs(part);
    // ---- a dark room, a table
    g.flood(K.ground); g.glow([0, -40], 380, mix(K.ground, K.field, 0.4), 0.55); const wood = mix(K.graphite, K.ground, 0.25);
    g.rect(x0, 38, x1 - x0, y1 - 38, { fill: g.linear([0, 38], [0, 150], [[0, mix(wood, K.copper, 0.13)], [1, K.graphite]]) }).line([[x0, 38], [x1, 38]], { stroke: K.edge, thick: 2 }).line([[x0, 40], [x1, 40]], { stroke: mix(wood, K.copper, 0.5), thick: 1.2 });
    for (let i = 0; i < 9; i++) { const y = 52 + 9 * i ** 1.35; g.line(range(60, (j) => { const x = lerp(-900, 900, j / 59); return [x, y + 2.6 * Math.sin(x / 130 + i * 1.9) + 1.2 * Math.sin(x / 41 + i)]; }), { stroke: i % 3 ? K.edge : mix(wood, K.copper, 0.4), width: 1, alpha: 0.32 }); }
    g.shadow([4, 39], PAD + 26, 7, 0.7);
    // ---- the field, behind the things it runs through
    this.lines(g, K, s, P, now, 0, env.tall ? 470 : 320);
    this.pad(g, K, now); if (s.away < 0.99) this.phone(g, K, P, later, got, s);
    // ---- and again in front of them, so every line can be followed
    this.lines(g, K, s, P, now, 1, env.tall ? 470 : 320);
    this.wires(g, K, [0, 0], now, 1); if (s.away < 0.99) this.wires(g, K, [P[0], P[1] - REST * MM], -later * Math.sign(part || 1), Math.sqrt(got));
    if (s.count > 0) { const e = 110 * g.px, c = [clamp(P[0], x0 + e, x1 - e), P[1] - 44 - 20 * g.px], dim = mix(K.ground, K.field, 0.16); // the lines step back behind the number
      g.with({ clip: [[x0, y0], [x1, y0], [x1, P[1] - 43], [x0, P[1] - 43]] }, () => g.with({ at: c, scale: [1, 0.3], alpha: s.count }, () => g.circle([0, 0], 128 * g.px, { fill: g.radial([0, 0], 128 * g.px, [[0, alpha(dim, 0.94)], [0.62, alpha(dim, 0.86)], [1, alpha(dim, 0)]]) }))); g.label(`${percent(s)} percent is left`, c, { size: 21, bold: true, alpha: s.count }); }
  },
  /** front 0: the soft glow of each line and the half below the pad. front 1: the line itself. Lines that go up through the phone's coil and don't come back through it stay bright. */
  lines(g, K, s, P, now, front, wide) {
    const O = [0, -20], fade = (c, q, r = wide) => g.radial(O, r, [[0, alpha(c, q)], [0.55, alpha(c, q)], [1, alpha(c, 0)]]), z = -(P[1] - REST * MM) / MM, d = P[0] / MM, on = 0.42 + 0.58 * Math.abs(now), w = Math.max(1.5 * g.px, Math.min(1.1, 3.2 * g.px));
    LINES.forEach((L, j) => { const cross = passes(L, z), pts = L.map(([x, h]) => [x * MM, -h * MM]); for (const m of [1, -1]) {
      const threads = cross.filter((x) => Math.abs(m * x - d) < 20).length % 2 === 1, k = lerp(0.8, threads ? 1 : 0.22, s.pick), line = pts.map(([x, y]) => [m * x, y]), c = mix(K.field, K.ink, threads ? 0.3 * s.pick + 0.12 : 0.05);
      if (!front) { g.line(line, { stroke: fade(K.field, 0.2 * k * on), thick: Math.min(7, 13 * g.px) }).line(line.map(([x, y]) => [x, -y]), { stroke: fade(K.field, 0.2 * on, 220), thick: w }); continue; }
      g.line(line, { stroke: fade(c, k * on), thick: w * (threads ? 1 + 0.5 * s.pick : 1) });
      for (const f of [0.3, 0.72]) { const i = Math.floor((line.length - 2) * (f + 0.03 * (j % 4))), a = line[i], b = line[i + 1], l = dist(a, b) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = now * Math.min(8.5, 13 * g.px); if (Math.hypot(...a) < 34 || (j + (f > 0.5)) % 2) continue; g.poly([[a[0] + u[0] * q, a[1] + u[1] * q], [a[0] - u[1] * q * 0.5, a[1] + u[0] * q * 0.5], [a[0] + u[1] * q * 0.5, a[1] - u[0] * q * 0.5]], { fill: fade(c, Math.min(1, 1.2 * k)) }); }
    } });
  },
  /** Cut wire: a point toward you is coral, a cross away from you is mint, and both swell and shrink with the current. */
  wires(g, K, [x, y], now, k) {
    for (const r of TURNS) for (const m of [1, -1]) {
      const c = [x + m * r * MM, y], away = now * m > 0, q = Math.min(1, Math.abs(now) * k), tint = away ? K.charge : K.coral;
      if (q > 0.05) g.glow(c, 11, tint, 0.5 * q); g.circle(c, 4.3, { fill: g.radial([c[0] - 1.4, c[1] - 1.6], 6.4, [[0, mix(K.copper, K.ink, 0.5)], [0.45, K.copper], [1, shade(K.copper, -0.35)]]), stroke: K.edge, width: 1.1 }).circle(c, 2.9, { fill: tint, alpha: 0.9 * smooth(clamp(q * 1.4)) });
      if (q > 0.12) { const a = 1.7 * q; if (away) g.line([[[c[0] - a, c[1] - a], [c[0] + a, c[1] + a]], [[c[0] - a, c[1] + a], [c[0] + a, c[1] - a]]], { stroke: K.edge, thick: 0.75, cap: "round" }); else g.circle(c, 1.1 * q + 0.2, { fill: K.edge }); }
    }
  },
  pad(g, K, now) {
    const top = -8, low = 34, shell = K.shell; g.line([[PAD - 6, 21], [PAD + 40, 26], [PAD + 130, 35], [PAD + 1200, 35]], { stroke: K.edge, thick: 8, join: "round" }).line([[PAD - 6, 21], [PAD + 40, 26], [PAD + 130, 35], [PAD + 1200, 35]], { stroke: K.shell, thick: 6, join: "round" }).line([[PAD, 19.6], [PAD + 40, 24.4], [PAD + 130, 33.4], [PAD + 1200, 33.4]], { stroke: mix(K.shell, K.ink, 0.6), thick: 1.2 });
    for (const x of [-130, 130]) g.rect(x - 16, low - 1, 32, 5, { r: 1.5, fill: K.graphite, stroke: K.edge, width: 1 });
    const out = round(-PAD, top, PAD, low, 15, 8), inn = round(-PAD + 6, top + 3.4, PAD - 6, low - 5, 11, 8);
    g.poly([out, inn], { fill: g.linear([0, top], [0, low], [[0, mix(shell, K.ink, 0.35)], [1, shade(shell, -0.32)]]), rule: "evenodd", stroke: K.edge, width: 1.3 }); g.hatch([out, inn], { gap: 5, width: 0.7, alpha: 0.18, stroke: K.edge });
    g.poly(inn, { fill: g.linear([0, top], [0, low], [[0, mix(K.graphite, K.silicon, 0.12)], [1, K.graphite]]) });
    // the bed the coil lies on, and the circuit that turns its current around
    g.rect(-94, 5, 188, 5.4, { r: 1, fill: mix(K.graphite, K.silicon, 0.34), stroke: K.edge, width: 1 }).rect(-150, 19, 306, 3.6, { fill: K.board, stroke: K.edge, width: 1 }); for (const [x, w, h, c] of [[-132, 30, 6, K.graphite], [-88, 14, 5, K.silicon], [104, 18, 7, K.silicon], [132, 9, 5, K.copper]]) g.rect(x, 19 - h, w, h, { r: 0.8, fill: c, stroke: K.edge, width: 1 });
    g.line([[80, 4.6], [80, 14], [112, 14]], { stroke: K.copper, thick: 1.6, join: "round" }); g.circle([-PAD + 3, 14], 2, { fill: K.coral, stroke: K.edge, width: 0.8 });
  },
  phone(g, K, [x, y], later, got, s) {
    const at = (a, b) => [x + a, y + b], out = round(x - PHONE, y - 42, x + PHONE, y - 10, 15, 8), glass = mix(K.glass, K.ground, 0.35); if (s.lift < 26 && s.away < 0.1) g.shadow([x, -8], PHONE * 0.9, 3, 0.55 * (1 - s.lift / 26));
    g.poly(out, { fill: g.linear(at(0, -42), at(0, -10), [[0, mix(K.shell, K.ink, 0.4)], [1, shade(K.shell, -0.3)]]), stroke: K.edge, width: 1.4 }); g.hatch(out, { gap: 5, width: 0.7, alpha: 0.18, stroke: K.edge });
    g.rect(x - PHONE + 9, y - 39, PHONE * 2 - 18, 26, { r: 3, fill: mix(K.graphite, K.silicon, 0.1), stroke: K.edge, width: 1 }).rect(x - PHONE + 7, y - 42.4, PHONE * 2 - 14, 4, { r: 1.4, fill: glass, stroke: K.edge, width: 1 }).rect(x - PHONE + 7, y - 13.4, PHONE * 2 - 14, 3.6, { r: 1.4, fill: glass, stroke: K.edge, width: 1 });
    // the battery takes most of the room. It glows as strongly as it is being filled.
    const b = [x - 104, y - 36.6, 208, 10.6]; g.rect(...b, { r: 1.6, fill: mix(shade(K.graphite, 0.12), K.charge, 0.62 * got), stroke: K.edge, width: 1 }).line([[b[0] + 3, b[1] + 1.4], [b[0] + 205, b[1] + 1.4]], { stroke: K.ink, thick: 0.8, alpha: 0.35 }); if (got > 0.03) { g.with({ blend: "screen" }, () => { for (const q of [-70, -35, 0, 35, 70]) g.glow([x + q, y - 31], 34, K.charge, 0.32 * got); }); }
    g.type("+", [x + 97, y - 31.2], 8, { fill: K.coral, base: "middle", weight: 700 }).type("−", [x - 97, y - 31.2], 8, { fill: K.charge, base: "middle", weight: 700 });
    g.rect(x + 108, y - 34, 30, 3, { fill: K.board, stroke: K.edge, width: 0.8 }).rect(x + 114, y - 31, 16, 5, { r: 0.6, fill: K.silicon, stroke: K.edge, width: 0.8 }).rect(x - 136, y - 34, 26, 3, { fill: K.board, stroke: K.edge, width: 0.8 }).rect(x - 130, y - 31, 9, 4.4, { r: 0.6, fill: K.copper, stroke: K.edge, width: 0.8 });
    // the wire from the coil to the battery, with charge on its way
    const w = [at(80, -20), at(98, -20), at(98, -26)]; g.line(w, { stroke: K.edge, thick: 3.4, join: "round" }).line(w, { stroke: K.copper, thick: 2.2, join: "round" }); if (got > 0.02) for (let i = 0; i < 4; i++) electron(g, K, at(80 + 5 * i + 3.4 * later * Math.min(1, got * 1.4), -20), 1.5, { k: Math.min(1, 0.3 + got), glow: 0.4 });
  },
  notes: {
    answer: "The pad and the phone each hold a flat coil of wire. Current in the pad's coil makes a magnetic field that swings back and forth about 100,000 times a second or more. Every swing pushes charge around the phone's coil and into the battery. Only the field that passes through the second coil counts, so the coils must lie close.",
    meet: [["Phones that snap into place", "Newer phones and pads have a ring of small magnets around the coil. They pull the two coils into line, so little of the field misses. They also swing faster, about 360,000 times a second."], ["Electric toothbrushes", "They have charged this way for decades. No bare metal shows, so there are no contacts to rust. The stand is still plugged into the wall, and it must stay away from the sink and the bath."], ["A warm phone", "Some of the energy turns into heat on the way across. A cable wastes less."], ["Metal cases", "A steel or aluminum case stops the charging. The field pushes charge around in the metal, and little reaches the coil behind it."]],
    number: ["26 mm", "How far aside the phone on this page must slide before nothing gets through. As much of the field comes down through the coil as goes up."],
    about: { name: "Inductive charging", wiki: "https://en.wikipedia.org/wiki/Inductive_charging" }, see: ["electricity/transformer", "devices/contactless-card", "electricity/electromagnet"],
  },
};
