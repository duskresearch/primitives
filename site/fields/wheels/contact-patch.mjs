// One car on four tires, seen from above and from under a road of glass. The patch follows from the weight on the wheel and the pressure of the air inside it,
// and the hub sinks by exactly as much as a round tire needs to lie flat over that length. Its 156 square centimeters, four times over, fill a sheet of A4.
import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, part, polar, range, smooth, smoother, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { CAR, carBody, differential, engine, gearbox, glass, handprint, KIND, near, print, spot, steering, suspension, train, wheel, wheelShadow } from "./parts.mjs";

const K = KIND.car, R = K.R, WIDE = K.patch[1], HALF = CAR.half, KILOS = 318, FILL = 0.8858, LAP = TAU * K.roll; // FILL: how much of its box the rounded patch covers
const TALLY = [10, 12, 14, 14, 14, 14, 14, 14, 14, 14, 12, 10], CELLS = TALLY.flatMap((n, c) => range(n, (r) => [(r - (n - 1) / 2) * 10, (c - 5.5) * 10])).sort((p, q) => p[0] - q[0] || p[1] - q[1]), SHEET = [297, 210]; // 156 squares of one centimeter fill the patch, and four times 156 a sheet of A4
/** Length of the patch for a tire pressure in bar: the air pushes back on every square centimeter until it holds the weight. */
const longOf = (bar) => (KILOS * 9.81 * 10) / (bar * WIDE * FILL);
const sinkOf = (l) => R - Math.sqrt(R * R - (l / 2) ** 2), endOf = (y, l) => (l / 2) * Math.max(0, 1 - Math.abs(y / (WIDE / 2)) ** 4.5) ** 0.5;
const long = (s) => lerp(12, longOf(s.bar), s.press), START = 2.2, turnAt = (x) => START + x / K.roll; // the red mark meets the road at x = 286, and one lap later
/** A space looked at from the right place. ahead: how far along the road its own zero stands. */
const view = (g, s, ahead = 0) => { const o = { yaw: s.yaw, pitch: s.pitch }, e = space(g, o).p([s.x + s.fx - ahead, s.fy, s.fz]); return space(g, { ...o, at: [-e[0], -e[1]] }); };
const GLASS = 2e5, sealed = (s) => smooth(part(s.fly, 0.88, 1)); // the squares close up into one sheet
/** How many squares of one centimeter the tire stands on. */
const count = (bar) => Math.round((longOf(bar) * WIDE * FILL) / 1000) * 10;

/** The tread that lies on the road, cut to the length of the patch. */
function patch(w, look, x, y, l, color, strength = 1) {
  if (strength < 0.01) return; const far = clamp((w.g.px - 1.4) / 1.4); // from far away the grooves are too fine to see, so the patch is one pale spot
  if (far > 0) w.decal([x, y, 0], [1, 0, 0], [0, 1, 0], (g) => { const v = range(17, (k) => lerp(-61, 61, k / 16)); g.poly([...v.map((q) => [-endOf(q, l), q]), ...v.reverse().map((q) => [endOf(q, l), q])], { fill: color, alpha: far * strength }); }, { layer: GLASS + 0.9 });
  const ribs = [[-61, -27, 9], [-21, 21, 14], [27, 61, -9]], step = 17, m = Math.ceil(l / step / 2) + 1;
  w.decal([x, y, 0], [1, 0, 0], [0, 1, 0], (g) => { for (const [y0, y1, slant] of ribs) for (let i = -m; i < m; i++) { const lo = [], hi = []; for (let k = 0; k <= 18; k++) { const q = k / 18, v = lerp(y0, y1, q), e = endOf(v, l), a = Math.max(-e, i * step + slant * q + 1.8), b = Math.min(e, (i + 1) * step + slant * q - 1.8); if (b > a) lo.push([a, v]), hi.push([b, v]); } if (lo.length > 2) g.poly([...lo, ...hi.reverse()], { fill: color, alpha: 0.95 * strength * (1 - far) }); } }, { layer: GLASS + 1 });
}
/** One of the 156 squares under tire k, on its way from the patch to the sheet. */
function square(w, s, look, k, n, l) {
  const [cx, cy] = CELLS[n], come = smooth(part(s.cut, (n / 156) * 0.7, (n / 156) * 0.7 + 0.3)); if (come < 0.01) return;
  const q = k * 156 + n, col = q % 21, row = Math.floor(q / 21), last = row === 29, t0 = 0.05 + 0.45 * (q / 624) + 0.06 * hash(q, 3), u = smoother(clamp((s.fly - t0) / 0.42));
  const at = [s.x + (k > 1 ? -CAR.base : 0) + cx, (k % 2 ? -HALF : HALF) + cy], to = [s.x - CAR.base / 2 + SHEET[0] / 2 - (last ? 293.5 : row * 10 + 5), last ? (col - 7) * 14 : (col - 10) * 10];
  const arc = Math.sin(u * Math.PI), a = [5 * come, 5 * come], b = last ? [3.5, 7] : [5, 5], gap = 0.55 * (1 - sealed(s)), hx = lerp(a[0], b[0], u) - gap, hy = lerp(a[1], b[1], u) - gap, px = lerp(at[0], to[0], u) + arc * 60 * (hash(q, 1) - 0.5), py = lerp(at[1], to[1], u) + arc * 90 * (hash(q, 2) - 0.5), z = -arc * 70;
  const c = Math.cos(arc * 5 * (hash(q, 4) - 0.5)), d = Math.sin(arc * 5 * (hash(q, 4) - 0.5)); // each one tumbles as it flies
  return { arc, q: [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].map(([i, j]) => w.p([px + i * c - j * d, py + i * d + j * c, z])) };
}
/** A brass pressure gauge, flat on the page. */
const DIAL = { r: 82, from: -225, to: 45, max: 4.5 }, needle = (bar) => ((DIAL.from + ((DIAL.to - DIAL.from) * bar) / DIAL.max) * Math.PI) / 180, dialAt = (env) => (env.tall ? [70, 225] : [150, 182]);
function gauge(g, look, c, bar) {
  const r = DIAL.r; g.circle([c[0] + 9, c[1] + 10], r + 9, { fill: look.shadow, alpha: 0.35 }).circle(c, r + 9, { fill: g.linear(polar(r, -2.2, c), polar(r, 0.94, c), [[0, shade(look.brass, 0.45)], [0.45, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.5 }).circle(c, r, { fill: look.cream, stroke: look.edge, width: 1.1 });
  g.arc(c, r - 7, needle(1.9), needle(2.6), { stroke: look.enamel, thick: 6, cap: "butt" });
  g.line(range(46, (i) => { const a = needle(i / 10); return [polar(r - 4, a, c), polar(r - (i % 10 ? (i % 5 ? 10 : 13) : 18), a, c)]; }), { stroke: look.edge, width: 1.1 });
  for (const v of [0, 1, 2, 3, 4]) { const p = polar(r - 30, needle(v), c); g.type(String(v), [p[0], p[1] + 6], 19, { fill: look.edge, anchor: "middle" }); }
  g.type("bar", [c[0], c[1] + 44], 15, { fill: look.soft, anchor: "middle", italic: true });
  const a = needle(bar), n = [-Math.sin(a), Math.cos(a)], tip = polar(r - 12, a, c), tail = polar(-20, a, c), side = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k];
  g.poly([side(tail, 5), side(tip, 0.8), side(tip, -0.8), side(tail, -5)].map(([x, y]) => [x + 3, y + 4]), { fill: look.shadow, alpha: 0.35 }).poly([side(tail, 5), side(tip, 0.8), side(tip, -0.8), side(tail, -5)], { fill: look.rubber, stroke: look.edge, width: 1 }).circle(c, 9, { fill: look.brass, stroke: look.edge, width: 1.1 });
}

const at = (shape) => (W, px = 0.5, py = 0.5) => [-px * W, (-py * W) / shape, W, W / shape], see = at(1.6), hold = at(0.74), FREE = { room: [0, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.8] };
const UNDER = { yaw: -34, pitch: -52, fz: 0, fy: HALF }, WHOLE = { yaw: -128, pitch: -58, fx: -1050, fy: 0, fz: 200, car: 1 }, FAR = { x: LAP * 1.3 };
export default {
  ask: "How much of a car is really touching the road?",
  opening: { yaw: -34, pitch: 6, fx: 0, fy: HALF, fz: 60, x: 0, press: 1, bar: 2, car: 0, hand: 0, cut: 0, fly: 0, sheet: 0, path: 0, speed: 0, gauge: 0, size: 0 },
  frame: see(420), tall: hold(320),
  title: { ...FREE, at: "bl", set: { ...WHOLE }, frame: see(4500, 0.635, 0.47), tall: hold(2760, 0.47, 0.56) },
  beats: [
    { ...FREE, at: "bl", say: "A tire is round and the road is flat. With no weight on it, the tire touches the road in one thin line.", set: { yaw: -10, pitch: 5, press: 0, fz: 40 }, frame: see(400, 0.56, 0.5), tall: hold(212, 0.5, 0.84) },
    { ...FREE, at: "bl", say: "Let the car down onto it. The rubber is soft and full of air, so the bottom goes flat, for about 14 centimeters.", set: { yaw: -10, pitch: 5, fz: 40, size: 1 }, frame: see(400, 0.56, 0.5), tall: hold(212, 0.5, 0.79) },
    { ...FREE, at: "bl", say: "Look up through a road made of glass. The flat part is about as big as your hand.", set: { ...UNDER, hand: 1 }, frame: see(680, 0.56, 0.32), tall: hold(420, 0.5, 0.42) },
    { ...FREE, at: "r", say: "Cut it into squares one centimeter wide and there are about 160. The air in the tire pushes down on each with about 2 kilos. Together they hold up 320 kilos, a quarter of the car.", set: { ...UNDER, yaw: -86, pitch: -76, cut: 1 }, frame: see(320, 0.34, 0.52), tall: hold(190, 0.5, 0.5) },
    { ...FREE, tallRoom: [0, 0.2, 1, 0.96], at: "tl", say: "Now roll it, and follow the red mark. It races over the top, comes down, and stops on the road for an instant.", set: { yaw: -8, pitch: 7, ...FAR, fx: FAR.x * -0.44, fz: 330, path: 1 }, frame: see(3000, 0.485, 0.6), tall: hold(1820, 0.5, 0.54) },
    { ...FREE, tallRoom: [0, 0.07, 1, 0.86], at: "l", say: "At 100 kilometers an hour, the top of the tire does 200. The rubber on the road does zero. It stands still, so it can hold on, like a shoe on a dry floor.", set: { yaw: -8, pitch: 6, ...FAR, fz: 330, speed: 1 }, frame: see(1320, 0.635, 0.5), tall: hold(760, 0.47, 0.5) },
    { ...FREE, at: "r", size: "l", say: "Bring all four patches together, and they cover one sheet of paper.", set: { ...UNDER, yaw: -146, pitch: -66, ...FAR, fx: -CAR.base / 2, fy: 0, cut: 1, fly: 0.84, sheet: 1, car: 1 }, frame: see(680, 0.305, 0.5), tall: hold(400, 0.5, 0.5) },
    { ...FREE, at: "bl", say: "That sheet carries the whole car. Each tire flattens only until the air inside can hold up its share of the weight.", set: { ...WHOLE, ...FAR, cut: 1, fly: 1, sheet: 1 }, frame: see(4700, 0.66, 0.44), tall: hold(2760, 0.47, 0.56) },
  ],
  play: { ...FREE, at: "l", say: "Drag the needle. Let out air until the tire stands on twice as many squares. On average, each of them then holds up half as much.", set: { ...UNDER, ...FAR, fx: 0, car: 0, cut: 0, fly: 0, sheet: 0, speed: 0, path: 0, press: 1, bar: 2, hand: 0, gauge: 1 }, frame: see(860, 0.67, 0.38), tall: hold(560, 0.5, 0.4) },
  handles: [{ key: "bar", min: 0.8, max: 4.2, label: "Pressure in the tire, in bar", from: 9, value: (s) => `${s.bar.toFixed(1)} bar. The tire is flat for ${Math.round(longOf(s.bar) / 10)} centimeters and stands on about ${count(s.bar)} squares`, at: (s, env) => polar(DIAL.r - 12, needle(s.bar), dialAt(env)) }],
  draw(g, s, env) {
    if (env.tall && s.path > 0) s = { ...s, yaw: s.yaw - 45 * s.path, pitch: s.pitch + 27 * s.path }; // on a phone the road runs away from us, so all of the arch fits
    const { look } = env, w = view(g, s), l = long(s), z = R - sinkOf(l), hub = [s.x, HALF, z], turn = turnAt(s.x), under = smooth(-s.pitch / 14), [X0, Y0, X1, Y1] = env.view;
    const seen = (p, r) => { const q = w.p(p); return q[0] + r > X0 && q[0] - r < X1 && q[1] + r > Y0 && q[1] - r < Y1; }, back = s.x - 7000 * (1 - smoother(clamp(s.car * 1.9)));
    // ---- the road from above: shadow, the print the mark left, and the way it went
    if (under < 1) { wheelShadow(w, look, { at: hub, strength: 0.34 * (1 - under) }); for (const k of [0, 1]) { const x = (Math.PI - START + k * TAU) * K.roll; if (s.x > x - 75) print(w, look, { at: [x, HALF], to: clamp((s.x - x + 75) / 150), strength: 1 - under }); } }
    if (s.path > 0.01) path(w, look, s, z);
    // ---- the rest of the car
    if (s.car > 0.001) {
      const c = view(g, s, back), on = (p, r) => { const q = c.p(p); return q[0] + r > X0 && q[0] - r < X1 && q[1] + r > Y0 && q[1] - r < Y1; }, shell = clamp((X1 - X0 - 900) / 700);
      for (const [x, y, i] of [[0, -HALF, 1], [-CAR.base, HALF, 2], [-CAR.base, -HALF, 3]]) if (on([x, y, z], 340)) wheel(c, look, { at: [x, y, z], turn: turn + i * 1.7, ground: 0, mark: false }); // only the wheel we follow wears the paint
      { const t = train({ ring: turn, gear: 1 }), o = [CAR.crank[0], 0, CAR.axle + CAR.crank[2]]; carBody(c, look, { body: shell, seats: 0, glass: 0.1 }); if (on([-100, 0, 300], 900)) steering(c, look, { column: false }); for (const side of [1, -1]) if (on([0, side * HALF * 0.7, z], 520)) suspension(c, look, { hub: [0, side * HALF, z], side });
        if (on([0, 0, 300], 760)) differential(c, look, { at: [0, -58, CAR.axle], ring: turn, reach: [520, 640] }); if (on(o, 520)) gearbox(c, look, { at: o, t, reach: 170 }); if (on([o[0], -188, o[2]], 560)) engine(c, look, { at: [o[0], -188, o[2]], turn: t.input, gas: false, only: [] }); }
      c.done();
    }
    if (seen(hub, 330)) wheel(w, look, { at: hub, turn, ground: 0 });
    // the shoulder of the tire, squeezed out beside the patch
    if (under > 0 && l > 150 && seen(hub, 330)) w.paint(hub, () => { for (const [r, a] of K.tire.filter((q) => q[1] > 20)) { const m = Math.acos(clamp((z - Math.min(82, z - 212)) / r, -1, 1)); if (m > 0.05) g.poly(range(61, (i) => { const th = lerp(-m, m, i / 60), h = z - r * Math.cos(th), low = clamp(1 - h / 90) * clamp((r - K.rim) / 60); return w.p([s.x + r * Math.sin(th), HALF + a * (1 + 0.12 * low), Math.max(h, 0)]); }), { fill: shade(look.rubber, -0.36), stroke: look.edge, width: 1.1 }); } }, { layer: near(w, hub) - 0.5 });
    // ---- the road turned to glass, and what touches it
    if (under > 0) {
      const u = smooth(clamp(s.car * 1.6)), to = (a, b) => a.map((v, i) => lerp(v, b[i], u)); // the pane grows with the view, from one wheel to the whole car
      glass(w, look, { x: to([s.x - 1500, s.x + 1500], [s.x - 4600, s.x + 2600]), y: to([HALF - 900, HALF + 330], [-1500, 1500]), sheen: [to([s.x + 300, s.x + 366], [300, 700]), to([s.x + 392, s.x + 412], [820, 920]), to([-1900, -1900], [-1900, -1700])], strength: under });
      const cream = mix(look.rubber, look.cream, under); patch(w, look, s.x, HALF, l, cream, Math.max(1 - smooth(part(s.cut, 0.45, 0.95)), smooth(clamp(s.fly * 2)))); if (s.car > 0.001) for (const [x, y] of [[0, -HALF], [-CAR.base, HALF], [-CAR.base, -HALF]]) if (seen([back + x, y, 0], 90)) patch(w, look, back + x, y, l, cream);
      const from = s.sheet > 0 ? smoother(s.sheet) : 0, cx = s.x - CAR.base / 2 - 900 * (1 - from), box = (e) => [[-e, -e], [SHEET[0] + e, -e], [SHEET[0] + e, SHEET[1] + e], [-e, SHEET[1] + e]].map(([x, y]) => w.p([cx - SHEET[0] / 2 + x, y - SHEET[1] / 2, 0]));
      if (from > 0.01) w.paint([cx, 0, 0], () => g.poly(box(0).map(([x, y]) => [x + 5, y + 6]), { fill: look.shadow, alpha: 0.4 }).poly(box(0), { fill: mix(mix(look.enamel, look.ground, 0.35), look.cream, sealed(s)), stroke: look.edge, width: 1.1 }), { layer: GLASS + 1.5 });
      if (s.cut > 0.01) w.paint([s.x, HALF, 0], () => { const lots = [[], [], [], []], under = []; for (let k = 0; k < (s.fly > 0 ? 4 : 1); k++) for (let n = 0; n < 156; n++) { const o = square(w, s, look, k, n, l); if (o && o.q.some((p) => p[0] > X0 && p[0] < X1 && p[1] > Y0 && p[1] < Y1)) { lots[k].push(o.q); if (o.arc > 0.02) under.push(o.q.map(([x, y]) => [x + 9 * o.arc, y + 12 * o.arc])); } }
        const pen = 0.7 * clamp((10 / g.px - 3) / 5) * (1 - sealed(s)); if (under.length) g.poly(under, { fill: look.shadow, alpha: 0.3 * clamp(s.fly * 6) }); lots.forEach((q, k) => q.length && g.poly(q, { fill: mix(look.cream, look.steel, [0, 0.5, 0.2, 0.7][k] * smooth(s.fly) * (1 - sealed(s))), stroke: pen > 0.04 ? look.edge : undefined, width: pen })); }, { layer: GLASS + 2 });
      if (s.hand > 0.01) handprint(w, look, { at: [s.x - 34, HALF + 185 + 700 * (1 - smoother(s.hand))], dir: 0.08, color: look.ink, layer: GLASS + 3 });
    }
    if (s.size > 0.01) { const y = HALF - 70, a = w.p([-l / 2, y, -9]), b = w.p([l / 2, y, -9]); w.paint([0, y, 0], () => g.with({ alpha: s.size }, () => { g.line([[a, b], [w.p([-l / 2, y, -4]), w.p([-l / 2, y, -14])], [w.p([l / 2, y, -4]), w.p([l / 2, y, -14])]], { stroke: look.ink, width: 1.6 }).label("14 cm", [(a[0] + b[0]) / 2, a[1] + 24 * g.px], { size: 17, anchor: "middle", color: look.ink, alpha: s.size }); }), { layer: 5e4 }); }
    w.done();
    if (s.speed > 0.01) speeds(g, w, look, s, z, env.tall ? 0.36 : 0.5);
    if (s.gauge > 0.01) { const c = dialAt(env), d = [c[0], c[1] + 700 * (1 - smoother(s.gauge))], v = w.p(spot(hub, 192, 0.4, -50)); const hose = curve([d[0], d[1] - 88], [d[0] + 10, d[1] - 190], [v[0] + 130, v[1] + 60], v); g.line(hose, { stroke: look.edge, thick: 9 + 2.6 * g.px }).line(hose, { stroke: look.rubber, thick: 9 }).line(hose.map(([x, y]) => [x - 2, y - 0.8]), { stroke: shade(look.rubber, 0.35), thick: 1.5 }); gauge(g, look, d, s.bar); const u = env.tall ? [-150, 186] : [-86, 146]; g.label(`${count(s.bar)} squares`, u, { size: 25, serif: true, italic: true, anchor: "middle", color: look.ink, alpha: smooth(part(s.gauge, 0.8, 1)) }); }
  },
  notes: {
    answer: "Very little. Each tire flattens until the air inside can hold up its share of the car. That makes a contact patch about as big as your hand. The four of them cover about one sheet of paper. Every push, turn and stop goes through them. While the wheel rolls, the rubber there stands almost still, holding on.",
    meet: [
      ["Driving on sand", "Drivers let air out of their tires before a beach, and pump them up again before the road. The patches grow, each bit of sand carries less, and the car stops sinking in."],
      ["Racing bicycles", "A narrow tire is pumped to 6 or 7 bar, so the bike and its rider stand on two spots, each about as big as your thumb."],
      ["Rain", "The grooves give water somewhere to go. If they fill faster than they empty, the patch lifts onto the water and the steering goes light."],
      ["Trains", "Steel barely flattens. A train wheel stands on a spot about as big as a small coin."],
    ],
    number: ["0 km/h", "The speed of the rubber that is touching the road while a wheel rolls, however fast the car goes."],
    wrong: ["A wider tire puts more rubber on the road.", "At the same pressure the patch stays about the same size. It mostly gets wider and shorter. The weight and the air decide most of how big it is."],
    about: { name: "Contact patch", wiki: "https://en.wikipedia.org/wiki/Contact_patch" }, see: ["mechanics/static-friction", "motion/reference-frames", "wheels/anti-lock-brakes", "wheels/suspension"],
  },
};
const curve = (a, b, c, d) => range(25, (i) => { const t = i / 24, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
/** The painted piece of the tire, caught every twentieth of a turn, and the line it follows. */
function path(w, look, s, z) {
  const { g } = w, y = HALF - 83, pt = (x, r, da = 0) => { const a = turnAt(x) + da, q = [x + r * Math.sin(a), y, z + r * Math.cos(a)]; return w.p([q[0], y, Math.max(q[2], 0)]); }, end = Math.max(0, s.x - 40), n = Math.floor(end / (LAP / 20));
  w.paint([s.x, y, z], () => g.with({ alpha: clamp(s.path * 1.5) }, () => { for (let i = 1; i * LAP * 0.25 < s.x - 420; i++) for (const r of [R, 238]) g.line(range(73, (k) => { const a = (k / 72) * TAU, q = [i * LAP * 0.25 + r * Math.sin(a), y, Math.max(0, z + r * Math.cos(a))]; return w.p(q); }), { stroke: look.soft, width: 1, alpha: 0.4 }); if (end > 20) g.line(range(181, (i) => pt((i / 180) * s.x, 290)), { stroke: look.mark, width: 1.8 });
    for (let i = 0; i <= n; i++) { const x = (i * LAP) / 20, arc = (r) => range(7, (k) => pt(x, r, lerp(-0.147, 0.147, k / 6))); g.poly([...arc(310), ...arc(278).reverse()], { fill: look.mark, stroke: look.edge, width: 1 }); } }), { layer: near(w, [0, HALF + 200, 0]) });
}
/** How fast each part of the wheel is going, as an arrow. All of them are drawn to one scale. */
function speeds(g, w, look, s, z, size) {
  const k = size * smooth(s.speed), hub = [s.x, HALF, z], arrow = (r, a) => { const p = spot(hub, r, a, -84), v = [p[2], 0, -(p[0] - s.x)].map((e) => e * k * 0.95), q = [p[0] + v[0], p[1], p[2] + v[2]]; const A = w.p(p), B = w.p(q), n = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, on = (c, e) => [c[0] + ((B[0] - A[0]) / n) * e * g.px, c[1] + ((B[1] - A[1]) / n) * e * g.px]; if (Math.hypot(...v) > 14) g.arrow(on(A, -1.5), on(B, 4), { stroke: look.edge, width: 8, head: 22 }).arrow(A, B, { stroke: look.cream, width: 5, head: 15 }); return B; };
  for (const a of [2.2, -2.2, 1.45, -1.45, 0.75, -0.75]) arrow(R - 12, a);
  const top = arrow(R - 12, 0), c0 = w.p(spot(hub, 0, 0, -84)), low = w.p([s.x, HALF - 84, 0]), o = { size: 17, bold: true, alpha: smooth(s.speed * 2 - 1), anchor: "start", color: look.ink };
  const mist = [c0[0] + Math.min(74, 190 / g.px - 60) * g.px, c0[1] - 27 * g.px]; for (let i = 0; i < 9; i++) g.ellipse(mist, (62 - i * 3) * g.px, (20 - i * 1.2) * g.px, { fill: look.ground, alpha: 0.26 * o.alpha }); arrow(0, 0); // clear air behind the words, in front of the spokes
  g.label("200 km/h", [top[0] + 14 * g.px, top[1] + 6 * g.px], o).label("100 km/h", [mist[0], mist[1] + 6 * g.px], { ...o, anchor: "middle" }).label("0 km/h", [low[0], low[1] + 30 * g.px], { ...o, anchor: "middle" });
}
