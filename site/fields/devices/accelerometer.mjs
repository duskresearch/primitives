import { TAU, add, clamp, hash, lerp, phase, polar, rad, range, smooth, spread, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { electron, phone, round } from "./parts.mjs";

// A phone seen from the front, 2 units to the mm, turning around its middle at [0, 0]. Its lower half opens on the sensor, drawn thousands of times too large.
const MID = [0, 72], K1 = 0.74, IN = 46, LONG = 32, FIX = 8.6, W1 = 2, W2 = 1.8, GAP = FIX - W1 - W2, SAG = 2.9; // the sensor, in its own units: half the square, a finger, a fixed finger's place, half widths, the gap at rest, the sag under gravity
const LINES = [-36, -12, 12, 36], FALL = 1.5, LAND = 0.42, DEEP = 1200;
const local = (p, t) => turn(p, -rad(t)), page = (p, t) => turn(p, rad(t)); // from the page to the phone, and back
/** The drop. y: how far it has fallen, pull: how hard the square is pulled against its springs (1 is resting, 0 is falling), sink: how deep the cushion is pressed. */
function drop(env) {
  const t = env.hands ? env.since.drop ?? Infinity : Infinity; if (t > 60) return { on: 0, y: 0, pull: 1, sink: 0, lost: 0, rush: 0 };
  if (t < FALL) { const e = Math.min(1, t / 0.12); return { on: 1, y: DEEP * (t / FALL) ** 2, pull: 1 - smooth(e) + 0.18 * Math.exp(-t * 5) * Math.sin(t * 30), sink: 0, lost: smooth(clamp((t - 0.1) / 0.5)), rush: smooth(clamp(t / 0.4)) }; }
  const u = t - FALL, ring = Math.exp(-u * 3.4) * Math.cos(u * 11); return { on: 1, y: DEEP, pull: 1 + 0.42 * Math.exp(-u * 4) * Math.sin(Math.min(u, 3) * 15 + 0.6), sink: 20 * (1 - ring) * 0.8, lost: 1 - smooth(clamp(u / 0.7)), rush: 1 - smooth(clamp(u / 0.6)) };
}

export default {
  ask: "How does a phone know which way is down?",
  opening: { tilt: -22, open: 0, charge: 0, wall: 0 },
  frame: [-300, -190, 480, 300], tall: [-140, -190, 280, 400],
  title: { set: {}, frame: [-396, -178, 500, 312], tall: [-122, -262, 244, 452], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "Tilt a phone, and the ground in a game stays flat. The phone knows where down is, whichever way you hold it.", set: { tilt: 32 }, frame: [-196, -184, 556, 348], tall: [-124, -176, 252, 330], at: "r", room: [0, 0, 1, 1] },
    { say: "Inside is a chip smaller than a grain of rice. In it, a square of silicon hangs from four springs, and gravity pulls it toward the ground.", set: { tilt: 0, open: 1 }, frame: [-196, -22, 300, 187], tall: [-76, -40, 152, 210], at: "l", room: [0, 0, 1, 1] },
    { say: "Thin fingers reach out from the square, each between two fixed ones. The square sinks, so one gap narrows and the other widens. (In one real chip, by less than a millionth of a millimeter.)", set: { tilt: 0, open: 1 }, frame: [-69, 45, 74, 46], tall: [-70, 38, 38, 54], on: "silicon", at: "br", room: [0, 0, 1, 1] },
    { say: "Charge crowds onto the finger that is near and leaves the one that is far.", set: { tilt: 0, open: 1, charge: 1 }, frame: [-73, 49, 50, 31], tall: [-68, 46, 30, 42], at: "br", room: [0, 0, 1, 1] },
    { say: "Turn the phone, and the square sinks toward the new low side. Other fingers close up, and the charge moves to them.", set: { tilt: 90, open: 1, charge: 1 }, frame: [-166, -96, 332, 180], tall: [-160, -112, 176, 226], at: "tl" },
    { say: "Down is where\nthe charge crowds.", size: "l", set: { tilt: 158, open: 1, charge: 1 }, frame: [-256, -168, 368, 230], tall: [-116, -170, 190, 270], at: "l", room: [0, 0, 1, 1] },
  ],
  play: { say: "Turn the phone until the fingers on one side sit dead center between their neighbors. Then drop it onto a cushion.", set: { tilt: 28, open: 1, charge: 1, wall: 1 }, frame: [-392, -186, 656, 410], tall: [-156, -178, 312, 400], at: "l", room: [0, 0, 1, 1] },
  buttons: [{ name: "drop", label: "Drop it", from: 7, lasts: 3.2, says: "While it fell, the square floated in the middle of its springs and the phone could not tell which way was down. On the cushion the square sinks again" }],
  handles: [{ key: "tilt", min: -180, max: 180, label: "How far the phone is turned, in degrees", from: 7, keeps: true,
    value: (s) => { const d = local([0, 1], s.tilt), side = Math.abs(d[1]) > Math.abs(d[0]) ? (d[1] > 0 ? "bottom end" : "top end") : d[0] > 0 ? "right side" : "left side"; return `Turned ${Math.round(s.tilt)} degrees. The square sinks toward the phone's ${side}${Math.min(Math.abs(d[0]), Math.abs(d[1])) < 0.05 ? ", and two rows of fingers sit dead center" : ""}`; },
    at: (s, env) => add(page([0, -149.5], s.tilt), [0, drop(env).sink]), drag: (p) => { const a = (Math.atan2(p[0], -p[1]) * 180) / Math.PI, near = Math.round(a / 90) * 90; return Math.abs(a - near) < 2.5 ? near : a; } }],
  draw(g, s, env) {
    const { look: K, view } = env, f = drop(env), t = s.tilt;
    g.flood(K.ground);
    const out = round(-75, -152, 75, 152, 24, 16).map((p) => page(p, t)), reach = Math.max(...out.map((p) => p[1])) + 3; if (s.wall > 0) { room(g, K, view, f, s.wall); cushion(g, K, view[3], f, out, reach, false); }
    g.with({ at: [0, f.sink] }, () => {
      g.shadow([18, 24], 190 - 40 * Math.abs(Math.cos(rad(t))), 150 + 40 * Math.abs(Math.cos(rad(t))), 0.5);
      for (let i = 5; i > 0; i--) g.poly(out.map((p) => add(p, [0.8 * i, 1.05 * i])), { fill: shade(K.shell, -0.5 + 0.02 * i), stroke: i === 5 ? K.edge : undefined, width: 1.6 });
      const w = space(g, { yaw: -t, pitch: 90 }); phone(w, K, { inside: false, shadow: 0 }); w.done();
      const inner = round(-69.5, -146.5, 69.5, 146.5, 18.5, 12).map((p) => page(p, t)); g.poly(inner, { fill: K.edge });
      // the picture draws up like a blind, and the sensor shows below it
      const edge = lerp(147, -6, smooth(s.open)); 
      if (s.open > 0) g.with({ clip: inner }, () => g.with({ rot: rad(t) }, () => sensor(g, K, s, env, f)));
      g.with({ clip: inner }, () => g.with({ clip: [[-71, -148], [71, -148], [71, edge], [-71, edge]].map((p) => page(p, t)) }, () => hill(g, K, page([0, lerp(18, -66, smooth(s.open))], t), f.lost * 34 * Math.sin(1 + f.y / 260), lerp(1, 0.78, smooth(s.open)))));
      if (s.open > 0) g.line([page([-69.5, edge], t), page([69.5, edge], t)], { stroke: K.shell, thick: 1.6 });
      g.poly(inner, { stroke: K.edge, width: 1.4 }); const cam = page([0, -135], t); g.with({ at: cam, rot: rad(t) }, () => g.rect(-13, -4, 26, 8, { r: 4, fill: shade(K.graphite, -0.6) }));
    });
    if (s.wall > 0) cushion(g, K, view[3], f, out, reach, true);
  },
  notes: {
    answer: "A speck of silicon hangs from springs inside a chip, and gravity pulls it toward the ground. Fingers on the speck reach between fixed fingers. When it sinks, some gaps close and charge crowds there, so the chip can tell which side is down. The part is called an accelerometer, because a push moves the speck as well.",
    meet: [["Airbags", "A crash stops the car faster than its springs can stop the speck. The fingers close, and the bag is set off."], ["Counting steps", "Every step shakes the speck up and down. A phone or a watch counts the shakes."], ["Laptops", "Some laptops with a spinning disk felt themselves fall, and swung the reading arm clear of the disk before they hit the floor."]],
    number: ["0.4 nm", "About how far gravity moves the weight in one chip made for car crashes. A hair is more than a hundred thousand times wider."],
    about: { name: "Accelerometer", wiki: "https://en.wikipedia.org/wiki/Accelerometer" }, see: ["spacetime/equivalence-principle", "mechanics/spring", "electricity/capacitor", "motion/free-fall"],
  },
};

/** The sensor. The square, its fingers and one end of each spring move together: d is how far, straight down on the page. */
function sensor(g, K, s, env, f) {
  const t = s.tilt, d = local([0, SAG * f.pull], t), si = K.silicon, still = mix(si, K.board, 0.38), wall = local([1, 1.25], t), fall = local([2.8, 3.6], t), lit = local([-1, -1.2], t);
  g.rect(-80, -10, 160, 170, { fill: mix(K.graphite, K.edge, 0.35) });
  g.with({ at: MID, scale: K1 }, () => {
    g.poly(round(-94, -94, 94, 94, 5, 6), { fill: g.linear(lit.map((v) => v * 80), lit.map((v) => -v * 80), [[0, shade(K.graphite, 0.14)], [1, shade(K.graphite, -0.25)]]), stroke: K.edge, width: 1.4 });
    // everything is listed first, so that all shadows fall on the floor under all of it
    const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], sides = [0, 1, 2, 3].map((q) => (p) => turn(p, (q * Math.PI) / 2)), fixed = [], pads = [], beads = [];
    sides.forEach((R, q) => LINES.forEach((y) => { for (const e of [-1, 1]) {
      const at = y + e * FIX, part = turn(d, (-q * Math.PI) / 2)[1], gap = GAP - e * part, n = 12 / gap; // charge gathers as the gap closes: twice as near, twice as much
      fixed.push(box(-86, at - W2, -IN - 6, at + W2).map(R)); pads.push(box(-91, at - 3, -82, at + 3).map(R)); beads.push({ R, y: at - e * 0.2, n });
    } }));
    const shape = []; { const T = 3; for (let q = 0; q < 4; q++) { const R = sides[q]; shape.push(R([-IN, IN])); for (const y of [...LINES].reverse()) shape.push(...[[-IN, y + W1], [-IN - LONG, y + W1], [-IN - LONG, y - W1], [-IN, y - W1]].map(R)); shape.push(R([-IN, -IN])); } }
    const mass = shape.map((p) => add(p, d)), holes = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) holes.push(box(i * 16 - 2.7, j * 16 - 2.7, i * 16 + 2.7, j * 16 + 2.7).map((p) => add(p, d)));
    const springs = sides.map((R) => { const pts = [[-IN + 1, IN - 1], [-IN - 5, IN + 5]]; for (let k = 0; k < 6; k++) { const c = 10 + k * 4.4, e = k % 2 ? 10 : -10; pts.push([-IN - c + e * 0.7, IN + c + e * 0.7]); } pts.push([-IN - 37, IN + 37]); return pts.map((p, i) => add(R(p), d, 1 - i / (pts.length - 1))); }), ends = sides.map((R) => box(-91, 79, -79, 91).map(R));
    const all = [...fixed, ...pads, ...ends, mass], shift = (l, v, k = 1) => l.map((p) => add(p, v, k));
    g.poly(all.map((l) => shift(l, fall)), { fill: K.edge, alpha: 0.5 }); g.line(springs.map((l) => shift(l, fall)), { stroke: K.edge, thick: 2.6, alpha: 0.5 });
    const slab = (list, color, cut = []) => { g.poly(list.map((l) => shift(l, wall)), { fill: shade(color, -0.5), stroke: K.edge, width: 1.6 }).poly(sidesOf(list, wall), { fill: shade(color, -0.5) }); g.poly([...list, ...cut], { fill: g.linear(lit.map((v) => v * 90), lit.map((v) => -v * 90), [[0, shade(color, 0.24)], [0.5, color], [1, shade(color, -0.16)]]), rule: "evenodd" }); g.line(list.map((l) => [...l, l[0]]), { stroke: shade(color, 0.5), width: 0.9, alpha: 0.7 }); };
    slab([...fixed, ...pads, ...ends], still);
    g.line(springs.map((l) => shift(l, wall)), { stroke: K.edge, thick: 3.2, join: "round" }).line(springs, { stroke: shade(si, -0.1), thick: 2.3, join: "round" }).line(springs.map((l) => shift(l, lit, 0.35)), { stroke: shade(si, 0.45), thick: 0.6, join: "round", alpha: 0.8 });
    g.poly(holes, { fill: K.edge }); slab([mass], si, holes); 
    for (const h of holes) g.line([h[0], h[1], h[2], h[3], h[0]], { stroke: shade(si, -0.55), width: 0.9, alpha: 0.8 });
    if (s.charge > 0) for (const { R, y, n } of beads) { const L = 27, k = smooth(s.charge); for (let j = 0; j < 14; j++) { const x = ((j + 0.5) * L) / n + 40 * (1 - k) * (0.6 + 0.4 * hash(j, 2)); if (x > L + 4) break; electron(g, K, R([-IN - 7.5 - x, y]), 1.42, { k: clamp((L + 4 - x) / 4), glow: g.px < 0.3 ? 0.35 : 0 }); } }
  });
}
/** The upright faces of flat shapes that stand on v: one piece for each edge, all wound the same way so that none cancels another. */
const sidesOf = (list, v) => list.flatMap((l) => l.map((a, i) => { const b = l[(i + 1) % l.length], q = [a, b, add(b, v), add(a, v)]; return (b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0] < 0 ? q.reverse() : q; }));
/** A valley at night, always level with the page. at: the middle of the picture. */
function hill(g, K, at, lean, k) {
  g.with({ at, rot: rad(lean), scale: k }, () => {
    const far = 420, sky = mix(K.ground, K.field, 0.12); g.rect(-far, -far, 2 * far, 2 * far, { fill: g.linear([0, -150], [0, 30], [[0, mix(K.graphite, K.ground, 0.4)], [0.65, mix(K.ground, K.field, 0.3)], [1, mix(K.field, K.shell, 0.45)]]) });
    range(90, (i) => { const p = [spread(i, 3) * 200, -45 - 170 * hash(i, 4)]; g.circle(p, 0.4 + 0.7 * hash(i, 5) ** 3, { fill: K.ink, alpha: 0.35 + 0.55 * hash(i, 6) }); });
    g.glow([36, -56], 44, K.shell, 0.45); g.circle([36, -56], 13, { fill: K.shell }).circle([32, -60], 2.6, { fill: shade(K.shell, -0.12) }).circle([40, -52], 3.4, { fill: shade(K.shell, -0.12) }).circle([37, -63], 1.6, { fill: shade(K.shell, -0.1) });
    const ridge = (h, y, a, b, seed, fill) => g.poly([[-far, far], ...range(121, (i) => { const x = lerp(-far, far, i / 120); return [x, y - h * (0.55 + 0.45 * Math.sin(x / a + seed) * Math.cos(x / b + seed * 2.3))]; }), [far, far]], { fill });
    ridge(40, 6, 26, 61, 1.1, mix(K.field, K.ground, 0.45)); ridge(26, 10, 19, 47, 4.2, mix(K.silicon, K.ground, 0.62));
    g.rect(-far, 8, 2 * far, far, { fill: g.linear([0, 8], [0, 52], [[0, mix(K.silicon, K.shell, 0.25)], [1, mix(K.silicon, K.ground, 0.5)]]) }); // the lake
    for (let i = 0; i < 26; i++) { const y = 10 + i * 1.7, x = 36 + spread(i, 8) * (3 + i * 0.5); g.line([[x - 4 - 5 * hash(i, 9), y], [x + 4 + 5 * hash(i, 10), y]], { stroke: K.shell, thick: 0.7, alpha: 0.65 - i * 0.018 }); }
    const y0 = (x) => 46 - 34 * Math.exp(-(((x + 42) / 46) ** 2)) + 7 * Math.sin(x / 31), land = range(141, (i) => { const x = lerp(-far, far, i / 140); return [x, y0(x)]; });
    g.poly([[-far, far], ...land, [far, far]], { fill: g.linear([-60, 0], [40, 130], [[0, shade(K.board, 0.12)], [1, shade(K.board, -0.45)]]), stroke: K.edge, width: 1 });
    for (const [x, h] of [[-76, 17], [-68, 23], [-59, 15], [-14, 19], [-5, 13], [52, 16], [61, 22], [71, 14]]) { const y = y0(x) + 1.5; g.poly([[x, y - h], [x + h * 0.23, y], [x - h * 0.23, y]], { fill: shade(K.board, -0.5) }).poly([[x, y - h], [x, y], [x - h * 0.23, y]], { fill: shade(K.board, -0.3) }); }
    const hx = -38, hy = y0(hx) + 1.5; g.poly([[hx - 8, hy], [hx - 8, hy - 9], [hx + 8, hy - 9], [hx + 8, hy]], { fill: K.shell, stroke: K.edge, width: 0.9 }).poly([[hx - 10, hy - 9], [hx, hy - 17], [hx + 10, hy - 9]], { fill: K.coral, stroke: K.edge, width: 0.9 }).rect(hx - 1.8, hy - 6.5, 3.6, 6.5, { fill: K.graphite });
  });
}
/** Behind the phone while it falls: the boards of a wall, rushing by. */
function room(g, K, [x0, y0, x1, y1], f, k) {
  const gap = 60, run = f.y % gap; g.line(range(Math.ceil((y1 - y0) / gap) + 2, (i) => { const y = Math.floor(y0 / gap) * gap + i * gap - run + gap; return [[x0 - 2, y], [x1 + 2, y]]; }), { stroke: K.rule, width: 1.2, alpha: f.rush * k });
}
/** The cushion under the phone. It keeps its shape where nothing touches it and follows the underside of the case where the phone sinks in.
    The back is drawn before the phone and the front lip after it, so that the phone sits in between. out is the outline of the case at rest. */
function cushion(g, K, y1, f, out, reach, front) {
  const R = reach + DEEP - f.y; if (!f.on || R > y1 + 40) return; // R: where its top is when nothing presses on it
  const c = mix(K.coral, K.ground, 0.25), W = 188, N = 63, hug = clamp(f.sink / 8), xs = range(N, (i) => lerp(-W, W, i / (N - 1))), crown = (x) => R - 3 * Math.cos((x / W) * 1.4) + 30 * clamp((Math.abs(x) - 138) / (W - 138)) ** 2.2;
  const under = (x) => { let y = -Infinity; out.forEach((a, i) => { const b = out[(i + 1) % out.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) y = Math.max(y, lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))); }); return y + f.sink + 3; }; // the lowest point of the case above x
  const dent = xs.map((x) => (f.y >= DEEP ? Math.max(0, under(x) - (front ? 6 * hug : 0) - crown(x)) : 0)), soft = dent.map((_, i) => { let n = 0, v = 0; for (let k = -5; k <= 5; k++) { const q = Math.exp(-((k / 2) ** 2)); n += q; v += q * (dent[i + k] ?? 0); } return v / n; });
  const ridge = xs.map((x, i) => [x, crown(x) - (front ? 0 : 5) + soft[i] * (front ? 1 : 0.35)]), low = R + 84, base = through([[W + 3, R + 46], [W - 3, R + 68], [W * 0.5, low], [-W * 0.5, low], [-W + 3, R + 68], [-W - 3, R + 46]], 10);
  if (!front) g.shadow([10, low], 214, 18, 0.6);
  g.poly([...ridge, ...base], { fill: g.linear([-120, R - 20], [90, R + 90], [[0, shade(c, front ? 0.22 : 0)], [0.5, front ? c : shade(c, -0.24)], [1, shade(c, front ? -0.36 : -0.55)]]), stroke: K.edge, width: 1.6, join: "round" }); if (!front) return;
  const seam = through([[-W - 1, R + 42], [-W * 0.5, R + 50], [0, R + 52], [W * 0.5, R + 50], [W + 1, R + 42]], 10); g.line(seam, { stroke: K.edge, thick: 5.4 }).line(seam, { stroke: shade(c, 0.12), thick: 3.8 }).line(seam.map((p) => add(p, [-0.4, -0.9])), { stroke: shade(c, 0.42), thick: 0.9 });
  const held = xs.map((_, i) => i).filter((i) => soft[i] > 4); if (!held.length) return; // folds run out from both ends of the place that is pressed
  for (const [e, i] of [[-1, held[0]], [1, held.at(-1)]]) for (let n = 0; n < 3; n++) { const p = [xs[i] - e * Math.min(2 + n * 9, 0.1 * (n + 1) * (xs[held.at(-1)] - xs[held[0]])), ridge[i][1] + 7 + n * 4], q = add(p, [e * (30 - n * 9), 7 + n * 7]); if (Math.abs(q[0]) < W - 8) g.line(through([p, add([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [0, -2.4]), q], 8), { stroke: shade(c, -0.42), width: 1.5, alpha: 0.75 * hug }); }
}
