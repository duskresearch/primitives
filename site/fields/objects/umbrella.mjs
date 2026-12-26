// The field's umbrella (parts.mjs), 1 unit to the millimeter, with panels of cloth that can be taken off one by one.
// umbrellaRig solves where every arm and rib is from the height of the ring. The cloth, the traces and the rain all follow it.
import { add, clamp, dist, hash, lerp, part, phase, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { dropColor, rivet, umbrellaRig, wire } from "./parts.mjs";

const N = 8, YAW = 22.5, STEPS = 24, JOINT = Math.round((178 / 470) * STEPS), az = (k) => (k / N) * TAU, stub = { look: { ink: "#000", edge: "#000" }, px: 1 };
const view = (s, g) => space(g ?? stub, { yaw: YAW, pitch: s.pitch });
const flatView = view({ pitch: 0 }), seenAt = (a) => [flatView.p([Math.cos(a), Math.sin(a), 0])[0], Math.cos(a) * flatView.eye[0] + Math.sin(a) * flatView.eye[1]]; // [to the right, toward the reader]
const LEAD = range(N).find((k) => { const [x, y] = seenAt(az(k)); return x > 0.8 && y > 0.1; });
const FRONT = range(N).filter((k) => seenAt(az(k + 0.5))[1] > 0.4).sort((a, b) => seenAt(az(a + 0.5))[0] - seenAt(az(b + 0.5))[0]);
/** The two ribs at the very back. The front cloth hides their ends. */
const BACK = range(N).filter((k) => seenAt(az(k))[1] < -0.5);
/** The rig, with the outer part of every rib bent up by a gust when flip goes to 1. */
function rig(open, flip = 0) {
  const U = umbrellaRig(open); if (flip <= 0.001) return U;
  const flat = U.flat.slice(0, JOINT + 1); for (let i = JOINT + 1; i <= STEPS; i++) { const a = flip * 1.55 * smooth(part(i, JOINT, JOINT + 7)), dx = U.flat[i][0] - U.flat[i - 1][0], dz = U.flat[i][1] - U.flat[i - 1][1], p = flat[i - 1]; flat.push([p[0] + dx * Math.cos(a) - dz * Math.sin(a), p[1] + dx * Math.sin(a) + dz * Math.cos(a)]); }
  return { ...U, flat, rib: (k) => flat.map(([x, z]) => [x * Math.cos(az(k)), x * Math.sin(az(k)), z]) };
}
const PATHS = range(61, (i) => { const U = umbrellaRig(i / 60); return { ring: U.ring, joint: U.joint(LEAD), tip: U.rib(LEAD).at(-1) }; });
const gust = (t) => (t > 3.4 ? 0 : smooth(part(t, 0.1, 0.42)) * (1 + 0.09 * Math.exp(-3 * Math.max(0, t - 0.4)) * Math.sin(26 * (t - 0.4)) + 0.018 * Math.sin(t * 31)) * (1 - smooth(part(t, 2.5, 2.85))));

const told = (s) => { const U = umbrellaRig(s.open); return `The ring is ${Math.round((U.ring - U.travel[0]) / 10)} centimeters up the pole, and the umbrella is ${Math.round(U.flat.at(-1)[0] / 5)} centimeters wide`; };
const roof = [-475, -165, 950, 960], roofT = [-480, -290, 960, 1120], hall = [0.32, 0.02, 1, 1];
export default {
  ask: "You push one ring up a pole. Why do all eight ribs open at once?",
  live: true, still: 0.7,
  opening: { open: 1, pitch: -68, cut: 0, trace: 0, nums: 0, wet: 0, all: 0 },
  frame: [-450, -430, 900, 860], tall: [-450, -470, 900, 1000],
  title: { set: {}, frame: [-450, -400, 800, 780], tall: [-350, -430, 700, 860], at: "bl", room: [0.4, 0, 1, 1] },
  beats: [
    { say: "Closed, an umbrella is about ten centimeters wide. Open, it is ninety.", at: "r", set: { open: 0, pitch: -7 }, frame: [-280, -75, 560, 890], tall: [-300, -80, 600, 890] },
    { say: "Take off the front of the cloth. Eight thin ribs hang from the top, and eight short arms join them to one ring around the pole.", at: "l", set: { open: 0.2, pitch: -7, cut: 1 }, frame: [-245, -70, 490, 560], tall: [-250, -80, 500, 600] },
    { say: "Push the ring up. The brass arm is stiff and can't get shorter, so its far end swings out. The blue rib is pinned to it and swings out too.", at: "tl", room: [0, 0.04, 1, 1], set: { open: 0.6, pitch: -7, cut: 1, trace: 1 }, frame: [-440, -72, 810, 480], tall: [-90, -60, 400, 460] },
    { say: "The arm is pinned less than halfway down the rib, so a short push goes a long way. The ring climbs 22 centimeters while the tip of the rib swings through 53.", at: "bl", room: [0, 0.06, 1, 1], set: { open: 1, pitch: -7, cut: 1, trace: 1, nums: 1 }, frame: [-540, -75, 1080, 680], tall: [-155, -90, 640, 640] },
    { say: "One ring holds all eight arms, so none can move alone.", at: "r", size: "l", set: { open: 0.62, pitch: -66, all: 1 }, room: [0, 0, 0.62, 1], frame: [-241, -202, 625, 490], tall: [-190, -130, 380, 460] },
    { say: "Now the cloth is stretched tight, and it pulls the ribs back in. The ring would slide down again, but a small blue catch springs out of the pole and holds it up.", at: "br", set: { open: 1, pitch: -7, cut: 1 }, frame: [-72, 100, 220, 150], tall: [-85, 75, 170, 190] },
    { say: "No arm can get shorter, so every rib swings out with the ring. The cloth between them pulls tight and sheds the rain.", at: "l", flood: "dusk", set: { open: 1, pitch: 9, wet: 1 }, frame: roof, tall: roofT, room: hall },
  ],
  play: { say: "Pull the blue rib by its tip, or slide the ring. Try to move one rib without the others. Then send in a gust of wind.", at: "l", flood: "dusk", set: { open: 0.72, pitch: -9, cut: 1, wet: 1 }, frame: [-475, -262, 950, 1066], tall: roofT, room: hall },
  handles: [
    { key: "open", min: 0, max: 1, label: "How far the ring has slid up the pole", value: told, from: 8, at: (s) => view(s).p([0, 0, umbrellaRig(s.open).ring - 11]) },
    { key: "open", min: 0, max: 1, label: "How far the tip of the blue rib is pulled out", value: told, from: 8, at: (s, env) => view(s).p(rig(s.open, gust(env?.since?.gust ?? 9)).rib(LEAD).at(-1)) },
  ],
  buttons: [{ name: "gust", label: "Gust of wind", from: 8, lasts: 3.4, set: { open: 1 }, says: "The ribs bent up past their arms and the cloth turned inside out. Then it flipped back" }],
  thumb: 0, strip: [0, 2, 4, 7],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, w = view(s, g), U = rig(s.open, gust(env.since?.gust ?? 9)), panels = range(N, (k) => panel(U, k));
    // the flat shadow on the page
    const lost = panels.map((_, k) => off(s, k)), outline = panels.filter((_, k) => lost[k] < 0.001).map((P) => [...P.map((r) => r[0]), ...P.at(-1), ...P.map((r) => r.at(-1)).reverse()].map(w.p)), by = [20, 26], drop = dropColor("any", look);
    g.with({ at: by }, () => { for (const o of outline) o.reverse(); g.poly(outline.map(clockwise), { fill: drop }); g.line([w.p([0, 0, -20]), w.p([0, 0, -700])], { stroke: drop, thick: 17 }); });
    panels.forEach((P, k) => cloth(w, look, P, k, lost[k]));
    bones(w, look, U, s.open, s.all);
    w.done();
    if (s.trace > 0.01) traces(g, look, w, s);
    if (s.wet > 0.01) weather(g, look, w, s, U, panels, lost, t, env.tall, gust(env.since?.gust ?? 9));
  },
  notes: {
    answer: "Each of the eight ribs is joined by a short, stiff arm to one ring on the pole. When the ring goes up, an arm can't get shorter, so its far end swings out and takes the rib with it. All eight arms share the ring, so all eight ribs open together.",
    meet: [
      ["Steel ribs", "Early folding umbrellas in Europe had ribs of whalebone or wood. Samuel Fox, an English wire maker, sold light steel ribs with a hollow groove from the early 1850s."],
      ["A push-button umbrella", "A coil spring inside the pole does the pushing. You squeeze that spring again each time you close it."],
      ["A gust from below", "Wind can bend the ribs past the ends of the arms and turn the cloth inside out. Vents in golf umbrellas let some of the wind through."],
      ["A first walk in London", "Jonas Hanway carried an umbrella through London around 1750 and was laughed at for it. He kept on for thirty years."],
    ],
    number: ["2.4 ×", "How much farther the tip of a rib travels than the ring that moves it, in the umbrella drawn here."],
    about: { name: "Umbrella", wiki: "https://en.wikipedia.org/wiki/Umbrella" }, see: ["mechanics/leverage", "architecture/tension-roof", "architecture/truss", "weather/rain"],
  },
};
const clockwise = (p) => (p.reduce((k, a, i) => { const b = p[(i + 1) % p.length]; return k + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? p : [...p].reverse());
/** How far a panel in front has been lifted off, 0 to 1. They leave one after another. */
const off = (s, k) => { const i = FRONT.indexOf(k); return i < 0 ? 0 : part(s.cut, i * 0.17, i * 0.17 + 0.66); };
/** The points of one panel of cloth between two ribs, row by row from the crown to the rim. */
function panel(U, k) {
  const rows = 8, cols = 10, A = az(k), B = az(k + 1), tight = clamp((U.angle - 8) / 60);
  return range(rows + 1, (r) => { const [x, z] = U.flat[r * 3], sr = (r / rows) ** 1.6; return range(cols + 1, (c) => { const u = c / cols, mid = Math.sin(Math.PI * u), sag = lerp(0.5, 0.085, tight) * mid * sr, an = lerp(A, B, u), chord = Math.cos((B - A) / 2) / Math.cos(an - (A + B) / 2), q = lerp(1, chord, 0.75) * (1 - sag); return [x * q * Math.cos(an), x * q * Math.sin(an), z + 15.6 * mid * sr * tight]; }); });
}
function cloth(w, look, P, k, gone) {
  if (gone >= 0.999) return; const u = gone * gone * (3 - 2 * gone), a = az(k + 0.5), side = seenAt(a)[0], go = [Math.cos(a) * 260 * u + side * 420 * u * w.p([1, 0, 0])[0], Math.sin(a) * 260 * u + side * 420 * u * w.p([0, 1, 0])[0], 1250 * u * u + 60 * u], shift = (p) => [p[0] + go[0], p[1] + go[1], p[2] + go[2]];
  const col = k % 2 ? look.mint : look.cream, top = gone > 0.001 ? 7 : 6;
  for (let r = 0; r < P.length - 1; r++) for (let c = 0; c < P[0].length - 1; c++) {
    const q = [P[r][c], P[r][c + 1], P[r + 1][c + 1], P[r + 1][c]].map(shift), e = [0, 1, 2].map((i) => q[2][i] - q[0][i]), v = [0, 1, 2].map((i) => q[3][i] - q[1][i]); let m = [e[2] * v[1] - e[1] * v[2], e[0] * v[2] - e[2] * v[0], e[1] * v[0] - e[0] * v[1]]; const l = Math.hypot(...m) || 1; m = m.map((x) => x / l);
    const outer = m[0] * w.eye[0] + m[1] * w.eye[1] + m[2] * w.eye[2] > 0, lit = clamp(0.5 - (m[0] * w.light[0] + m[1] * w.light[1]) * 0.9), fill = outer ? w.tone(m, col) : shade(col, -0.03 - 0.24 * (1 - lit) - 0.05 * (1 - r / 7)); // the inside gets the light that comes through
    w.face(q, { fill, edge: fill, width: 0.8, layer: outer ? top : gone > 0.001 ? 6.9 : 0 });
    if (r === P.length - 2) w.line([q[2], q[3]], { stroke: look.edge, width: 1.5, layer: outer ? top + 0.1 : 0.1 });
  }
  const seam = (c) => P.map((r) => shift(r[c])); for (const [c, rib] of [[0, k], [P[0].length - 1, (k + 1) % N]]) w.line([seam(c)], { stroke: look.edge, width: 1, alpha: 0.7, layer: gone < 0.001 && BACK.includes(rib) ? 0.15 : top + 0.05 * (w.eye[2] > -0.5 ? 1 : -200) });
}
/** Pole, ring, eight ribs, eight arms, the two catches and the handle. One rib is blue and its arm is brass. With all: 1 every arm turns to brass, one after another. */
function bones(w, look, U, open, all) {
  const g = w.g, bar = (pts, thick, color, layer) => w.paint([0, 0, 0], () => wire(g, look, pts.map(w.p), { thick, color, cap: "round" }), { layer }), ring = U.ring;
  for (const k of range(N)) {
    const on = k === LEAD, [, y] = seenAt(az(k)), near = y > 0, z = near ? 0.4 : 0;
    const q = on ? 1 : phase(all, 0.3 + 0.07 * ((k - LEAD + N) % N), 0.5 + 0.07 * ((k - LEAD + N) % N)); bar(U.arm(k), lerp(5, 8, q), mix(look.steel, look.brass, q), (near ? 2.3 : 1) + z * 0.1); bar(U.rib(k), on ? 9 : 6, on ? look.blue : look.steel, (near ? 2.5 : 1.2) + (on ? 0.1 : 0));
    w.paint(U.joint(k), () => rivet(g, look, w.p(U.joint(k)), (on ? 6.5 : 4.6) * (near ? 1 : clamp(1 - 12 * w.eye[2], 0.01, 1))), { layer: near ? 2.7 : 1.5 });
    const end = U.rib(k).at(-1); w.paint(end, () => g.circle(w.p(end), on ? 9 : 7, { fill: g.radial(w.p(end), 9, [[0, shade(look.brass, 0.5)], [1, shade(look.brass, -0.15)]]), stroke: look.edge, width: 1.1 }), { layer: BACK.includes(k) ? 1.35 : 6.5 });
  }
  w.cylinder({ at: [0, 0, -640], r: 8.5, h: 646, color: look.steel, n: 24, layer: 2 });
  // a catch: a sloped spring tooth. The ring pushes it in on the way past, and it springs out again underneath
  const tooth = (z, out) => { const p = w.p([0, 0, z]), k = Math.cos((w.pitch ?? 0)) || 1; w.paint([0, 0, z], () => { const y = p[1], h = 38; g.rect(p[0] + 2, y - 2, 6.4, h + 10, { fill: look.night, r: 2 }); if (out > 0.01) g.poly([[p[0] + 5, y], [p[0] + 8 + 10 * out, y], [p[0] + 8 + 10 * out, y + 7], [p[0] + 7, y + h]], { fill: g.linear([p[0], y], [p[0] + 20, y + h], [[0, shade(look.blue, 0.32)], [0.5, look.blue], [1, shade(look.blue, -0.3)]]), stroke: look.edge, width: 1.3 }); }, { layer: 2.05 }); };
  if (w.eye[2] > -0.45) { tooth(U.travel[1] - 31, 1 - smooth(part(open, 0.62, 0.7)) + smooth(part(open, 0.965, 0.995))); }
  w.cylinder({ at: [0, 0, ring - 30], r: 16, h: 30, color: look.plum, n: 40, layer: 2.2, lines: 3 }).cylinder({ at: [0, 0, ring - 5], r: 23, h: 11, color: look.plum, n: 48, layer: 2.24 }).cylinder({ at: [0, 0, ring + 6], r: 14, h: 5, color: look.plum, n: 40, layer: 2.26 });
  w.cylinder({ at: [0, 0, -12], r: 20, h: 14, color: look.plum, n: 40, layer: 2.1 }).cone({ at: [0, 0, 8], r: 9, top: 3, h: 46, color: look.brass, n: 20, layer: w.eye[2] < -0.5 ? -1 : 6.4 });
  const z = -710, bend = [[0, 0, -600], [0, 0, z], ...range(23, (i) => { const f = Math.PI + (Math.PI * (i + 1)) / 23, c = Math.cos(-Math.atan2(0, 1)); return hook(60 + 60 * Math.cos(f) * c, z + 60 * Math.sin(f)); }), hook(120, z + 34)];
  w.paint([0, 0, z], () => { wire(g, look, bend.map(w.p), { thick: 34, color: look.cork, cap: "round" }); const c = w.p([0, 0, -604]); if (w.eye[2] > -0.5) g.rect(c[0] - 18.5, c[1] - 6, 37, 13, { r: 3, fill: g.linear([c[0] - 18, 0], [c[0] + 18, 0], [[0, shade(look.brass, -0.1)], [0.25, shade(look.brass, 0.4)], [0.6, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.1 }); }, { layer: 2.9 });
}
/** The crook of the handle curls to the reader's right, whatever the yaw. */
const RIGHT = (() => { const x = flatView.p([1, 0, 0])[0], y = flatView.p([0, 1, 0])[0], l = Math.hypot(x, y); return [x / l, y / l]; })(), hook = (r, z) => [RIGHT[0] * r, RIGHT[1] * r, z];
/** The real paths of the ring, the pin and the tip, from closed to where they are now. */
function traces(g, look, w, s) {
  const n = Math.max(1, Math.round(s.open * 60)), done = PATHS.slice(0, n + 1), a = s.trace, x = -50, line = (key) => done.map((p) => w.p(p[key]));
  const y0 = w.p([0, 0, PATHS[0].ring - 11])[1], y1 = w.p([0, 0, umbrellaRig(s.open).ring - 11])[1];
  g.with({ alpha: a }, () => {
    if (y0 - y1 > 14) g.arrow([x, y0], [x, y1], { stroke: look.ink, width: 2.4, head: 13 }); g.line([[x - 9, y0], [x + 9, y0]], { stroke: look.ink, width: 2.4 });
    for (const [key, wd] of [["joint", 1.8], ["tip", 2.4]]) { const p = line(key); if (p.length < 3) continue; g.line(p, { stroke: look.ink, width: wd, dash: [7, 6] }); g.circle(p[0], 5, { stroke: look.ink, width: 1.6 }); }
  });
  if (s.nums > 0.01) { const m = w.p(PATHS[30].tip); g.label("22 cm", [x - 14, (y0 + y1) / 2 + 5], { size: 19, anchor: "end", color: look.ink, alpha: s.nums }); g.label("53 cm", [m[0] + 20, m[1] + 26], { size: 19, anchor: "start", color: look.ink, alpha: s.nums }); }
}
/** Rain that stops at the cloth, wherever the cloth is now, and drips from the tips of the ribs. */
function weather(g, look, w, s, U, panels, lost, t, tall, blow) {
  const bins = new Array(81).fill(Infinity), x0 = -480, step = 12;
  panels.forEach((P, k) => { if (lost[k] < 0.5 || FRONT.includes(k)) for (const row of P) for (let c = 1; c < row.length; c++) { const a = w.p(row[c - 1]), b = w.p(row[c]), lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); for (let i = Math.max(0, Math.ceil((lo - x0) / step)); i <= Math.min(80, Math.floor((hi - x0) / step)); i++) bins[i] = Math.min(bins[i], lerp(a[1], b[1], (x0 + i * step - a[0]) / (b[0] - a[0] || 1))); } });
  const top = (x) => { const i = Math.round((x - x0) / step); return Math.abs(x) < 6 ? w.p([0, 0, 54])[1] : (bins[i] ?? Infinity); }, V = g.view ?? [-1500, -900, 1500, 1100];
  g.with({ alpha: s.wet }, () => {
    // it leans over in a gust, thins out toward the words and leaves them dry
    const dry = (x, y) => { if (tall) return 1; const u = (x - V[0]) / (V[2] - V[0]), v = (y - V[1]) / (V[3] - V[1]); return lerp(0.3, 1, part(u, 0.16, 0.42)) * (1 - (1 - part(Math.abs(v - 0.49), 0.1, 0.24)) * (1 - part(u, 0.31, 0.38))); };
    pour(g, look, { top, t, dry, lean: 0.42 * blow });
    for (const k of range(N)) if (!BACK.includes(k)) { const p = w.p(U.rib(k).at(-1)); for (let j = 0; j < 2; j++) { const u = (t * 0.55 + hash(k, 81) + j / 2) % 1, grow = part(u, 0, 0.35), fall = Math.max(0, u - 0.35) / 0.55, y = p[1] + 9 + 900 * fall * fall; if (y < 1100) g.poly(tear([p[0], y], 5.2 * grow), { fill: shade(look.water, 0.15) }); } }
  });
}
function pour(g, look, { top, t, dry, lean, n = 330, L = 46, box: [x0, y0, x1, y1] = [-1350, -620, 1150, 1000] }) {
  const H = y1 - y0 + 200, rows = range(9, () => []);
  for (let i = 0; i < n; i++) {
    const v = 1.5 + 0.5 * hash(i, 42), y = y0 - 100 + ((t * v * 520 + hash(i, 43) * H * 7) % H), x = lerp(x0, x1, hash(i, 41)) + lean * (y - y0), end = top(x), since = y - end, k = Math.round(8 * dry(x, Math.min(y, end)));
    if (y - L < end && k > 0) rows[k].push([[x - lean * L, y - L], [x, Math.min(y, end)]]);
    if (since > 0 && since < 130) { const u = since / 130; const r = 3.2 * (1 - u) * Math.min(1, u * 7); if (r > 0.9) for (const d of [-1, 0.4, 1]) g.circle([x + d * 30 * u, end - 26 * u * (1 - u) * 4 * (0.6 + 0.4 * hash(i, 44)) - 2], r, { fill: look.water }); }
  }
  rows.forEach((r, k) => { if (r.length) g.line(r, { stroke: look.water, thick: 2.6, alpha: 0.85 * k / 8 }); });
}
const tear = (c, r) => range(18, (i) => { const a = (i / 18) * TAU, k = Math.sin(a) < 0 ? 1 + 0.9 * Math.abs(Math.sin(a)) ** 3 : 1; return [c[0] + Math.cos(a) * r * (Math.sin(a) < 0 ? 1 - 0.45 * Math.abs(Math.sin(a)) : 1), c[1] + Math.sin(a) * r * k]; });
