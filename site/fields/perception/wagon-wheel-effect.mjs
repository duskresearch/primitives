// A wagon on 35 mm film. The wheel really turns STEP degrees clockwise between two pictures. Everything the reader sees is worked out from that.
// The origin is the hub of the back wheel. The strip runs down the page as real film does, four sprocket holes to a picture.
import { TAU, clamp, hash, lerp, mod, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { turned } from "./parts.mjs";

const STILL = 2, R = 200, SPOKES = 12, GAP = 360 / SPOKES, STEP = 25, FPS = 24;
const MID = [71, -90], PIC = [878, 640], PITCH = 760, FILM = 1400; // 40 units to a millimeter
const P0 = 5236 / 2, UPRIGHT = -90 - STEP / 2; // how far the ground repeats, and where the painted spoke starts
// Front wheels were smaller, about 44 inches to 50. This one turns 28.4 degrees to a picture, so on film it goes backward too, only slower.
const FRONT = R * 44 / 50;
const snap = (d) => Math.round(d * 2) / 2, picture = (t) => Math.floor((t - STILL) * FPS + 1e-6); // never starts over, so the painted spoke never jumps
/** The shortest way from a spoke in one picture to some spoke in the next, in degrees. */
const seems = (step) => mod(step + GAP / 2, GAP) - GAP / 2;

export default {
  ask: "The wagon rolls forward. Why do its wheels turn backward on film?",
  live: true, still: STILL,
  opening: { step: STEP, film: 1, runs: 1, body: 1, paint: 0, adv: 0, near: 0, dial: 0, sweep: 0, dark: 0 },
  frame: [-300, -300, 600, 560], tall: [-260, -330, 520, 640],
  title: { set: { dark: 1 }, frame: [-400, -196, 940, 612], tall: [-205, -411, 400, 866], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], at: "bl", flood: "jet" },
  beats: [
    { say: "A wagon rolls to the right, and its wheels turn clockwise. One spoke is painted, so you can follow it around.", at: "tl", set: { film: 0, runs: 0, paint: 1 }, frame: [-320, -540, 1090, 770], tall: [-240, -522, 480, 800] },
    { say: "A film camera takes 24 still pictures every second. In each new one the painted spoke has moved on. How it got there is not on the film.", at: "l", set: { runs: 0, paint: 1 }, frame: [-640, -520, 1420, 1500], tall: [-560, -560, 1260, 1720], room: [0.34, -0.03, 1, 1.03] },
    { say: "Lay one picture over the last. The painted spoke has gone nearly as far as the next spoke's old place, but not quite.", at: "tl", set: { film: 0, runs: 0, body: 0, paint: 1, adv: 1, sweep: 1 }, frame: [-150, -244, 300, 150], tall: [-120, -130, 240, 206] },
    { say: "Now take the paint off. All the spokes look alike, so your brain pairs each one with the nearest spoke in the last picture. That is one short step back, and every new picture adds another.", at: "tr", set: { film: 0, runs: 0, body: 0, adv: 1, near: 1 }, frame: [-60, -210, 172, 104], tall: [-30, -181, 124, 150], room: [0, 0.2, 1, 1] },
    { say: "Run the film, and the wagon rolls forward on wheels turning backward.", size: "l", at: "r", set: {}, frame: [-640, -440, 1420, 700], tall: [-420, -470, 860, 1000], room: [-0.07, 0, 0.61, 1] },
    { say: "Things rarely jump far between two glimpses, so the nearest match is usually right. A painted spoke gives the trick away. It has no twin nearby, so you see it race around the right way.", at: "l", set: { film: 0, body: 0, paint: 1 }, frame: [-250, -250, 500, 530], tall: [-220, -310, 440, 544] },
  ],
  play: { say: "Drag the amber ball to set how far each spoke turns between two pictures. Find the place where the wheel seems to stop, then go past it.", at: "r", set: { film: 0, body: 0, runs: 1, adv: 0, dial: 1, step: 27, paint: 0 }, frame: [-240, -296, 520, 580], tall: [-222, -384, 470, 620] },
  handles: [{ key: "step", min: 0, max: 60, label: "How far the wheel turns between two pictures, in degrees", value: (s) => { const d = snap(s.step), m = seems(d), n = Math.abs(m), way = Math.abs(n - GAP / 2) < 0.3 ? "could go either way" : n < 0.3 ? "seems to stand still" : `seems to turn ${n} degrees ${m > 0 ? "forward" : "backward"}`; return `Each spoke turns ${d} degrees between two pictures, and the wheel ${way}`; }, from: 7, at: (s) => polar(R + 66, rad(s.step - 90)) }],
  thumb: 0, strip: [1, 2, 4, 5],
  draw(g, s, env) {
    const { look, view, t } = env, film = smooth(s.film), z = lerp(4.2, 1, film), step = snap(s.step), n = s.runs > 0.5 ? picture(t) : 0;
    const smoothTurn = s.body > 0.5 && s.film < 0.5 && s.runs < 0.5 ? (t - STILL) * 34 : 0; // the real wagon, before any camera
    const still = env.still || env.thumb, at = (i) => [MID[0], MID[1] + i * PITCH * z];
    const shown = range(5, (i) => i - 2).filter((i) => { const y = at(i)[1]; return y + (PIC[1] / 2) * z > view[1] && y - (PIC[1] / 2) * z < view[3] && (i === 0 || film > 0.3); });
    for (const i of shown) {
      const c = at(i), w = (PIC[0] / 2) * z, h = (PIC[1] / 2) * z, turn = smoothTurn + step * (n + i);
      g.with({ clip: [[c[0] - w, c[1] - h], [c[0] + w, c[1] - h], [c[0] + w, c[1] + h], [c[0] - w, c[1] + h]] }, () => {
        g.rect(c[0] - w, c[1] - h, 2 * w, 2 * h, { fill: look.ground });
        if (film > 0) g.rect(c[0] - w, c[1] - h, 2 * w, 2 * h, { fill: g.linear([0, c[1] - h], [0, c[1] + h], [[0, mix(look.ground, look.enamel, 0.85)], [1, mix(look.ground, look.lamp, 0.3)]]), alpha: film });
        g.with({ at: [0, i * PITCH * z] }, () => scene(g, look, s, turn, i === 0, view, still));
      });
    }
    if (film > 0.002) strip(g, look, at, z, s.dark);
  },
  notes: {
    answer: "A film is a row of still pictures. Between two pictures a turning wheel can move each spoke almost as far as the next spoke's old place. All the spokes look alike, so your brain pairs each one with the nearest spoke from the last picture. That is a short step back, and many short steps back look like turning backward.",
    meet: [
      ["Old Westerns", "Stagecoach wheels slow down, stop and turn backward while the horses gallop on. The effect is named for scenes like these."],
      ["Helicopters on video", "When the camera takes one picture each time a blade reaches the next blade's place, the helicopter seems to hang in the air with its blades standing still."],
      ["Workshops", "Some lamps flicker many times a second and act like a camera. A spinning saw or lathe under one can look as if it has stopped, which is dangerous."],
      ["Car engines", "Mechanics use the trick on purpose. A timing light flashes in step with the engine, so a mark on a spinning pulley looks frozen and can be read."],
    ],
    number: ["2 turns", "A wheel with 12 spokes that turns twice a second seems to stand still on film shot at 24 pictures a second."],
    wrong: ["The film is running backward.", "Then the wagon would roll backward too. The film runs forward, and only things that keep coming back to the same places, such as spokes, can seem to turn the wrong way."],
    about: { name: "Wagon-wheel effect", wiki: "https://en.wikipedia.org/wiki/Wagon-wheel_effect" }, see: ["perception/apparent-motion", "cinema/geneva-drive", "design/zoetrope"],
  },
};

function scene(g, look, s, turn, main, view, still) {
  const off = main ? 1900 * smooth(1 - s.body) ** 1.3 : 0, moved = (rad(turn) * R), sink = main ? smooth(1 - s.body) : 0;
  // the ground the wagon rolls over, moving exactly as far as the rim turns
  if (sink < 0.99) g.with({ at: [0, 420 * sink] }, () => {
    const x0 = Math.max(view[0], -2200), x1 = Math.min(view[2], 2400);
    g.line(range(61, (i) => { const x = lerp(x0, x1, i / 60); return [x, R + 2]; }), { stroke: look.edge, width: 1.4 });
    for (let i = 0; i < 34; i++) for (const lap of [-1, 0]) { const x = mod(hash(i, 4) * P0 - moved, P0) + lap * P0 + 1100; if (x < x0 - 40 || x > x1 + 40) continue; const h = 12 + 20 * hash(i, 5); if (i % 3) g.line([-2, -1, 0, 1, 2].map((k) => [[x + k * 4, R + 2], [x + k * 5.5, R + 2 - h * 0.6], [x + k * 9 + 3, R + 2 - h * (1 - 0.13 * Math.abs(k))]]), { stroke: mix(look.petrol, look.wood, 0.45), thick: 2.6, cap: "round" }); else g.ellipse([x, R + 1], 13 + h * 0.6, 7 + h * 0.2, { fill: look.gray, stroke: look.edge, width: 1.1 }); }
    if (off < 1800) { g.shadow([10, R + 5], 130, 11, 0.55); g.shadow([478 + off, R + 5], 110, 10, 0.55); }
  });
  if (off < 1880) g.with({ at: [off, 0] }, () => { wagon(g, look); wheel(g, look, [470, R - FRONT], FRONT, turn * (R / FRONT) + 9); });
  if (main && sink > 0.01) stand(g, look, 520 * (1 - smooth(part(1 - s.body, 0, 0.75))));
  if (main && s.dial > 0.002) dial(g, look, s.step, -760 * (1 - smooth(s.dial)));
  if (!main || s.adv <= 0) return wheel(g, look, [0, 0], R, UPRIGHT + turn, { paint: s.paint, frame: main });
  // the last picture stays behind, pale, while the wheel moves on to the next one
  const old = UPRIGHT + turn, now = old + s.step * smooth(s.adv);
  wheel(g, look, [0, 0], R, now, { paint: s.paint, under: () => g.with({ alpha: clamp(s.adv * 5) }, () => spokes(g, look, [0, 0], R, old, s.paint, true)) });
  if (s.sweep > 0) { const u = smooth(part(s.sweep, 0.5, 1)), a = rad(old), b = rad(lerp(old + 0.5, old + s.step, u)); if (u > 0.02) g.wedge([0, 0], R - 28.6, a, b, { fill: look.iris, alpha: 0.2 }).spin([0, 0], R + 14, a, b, { stroke: look.iris, width: 8, head: 27 }); }
  if (s.near > 0) { const back = seems(s.step), u = smooth(part(s.near, 0.55, 1)); if (u > 0.02) for (let i = 0; i < SPOKES; i++) { const a = old + i * GAP, m = lerp(0.4, back, u); for (const q of [148, 104]) g.spin([0, 0], q, rad(a), rad(a + m), { stroke: look.iris, width: 8, head: 24 }); } }
}
/** Two facets to a spoke, each lit by the way it faces. The light stays where it is while the wheel turns. */
function spokes(g, look, c, r, deg, paint, pale) {
  const k = r / R, faces = [[], []];
  for (let i = 0; i < SPOKES; i++) {
    const a = rad(deg + i * GAP), d = [Math.cos(a), Math.sin(a)], p = [-d[1], d[0]], q = (u, v) => [c[0] + (d[0] * u + p[0] * v) * k, c[1] + (d[1] * u + p[1] * v) * k];
    const own = paint > 0 && i === 0 ? mix(look.wood, look.iris, paint) : look.wood;
    for (const m of [-1, 1]) {
      const lit = (p[0] * -0.6 + p[1] * -0.8) * m, tone = pale ? mix(i === 0 ? own : look.wood, look.ground, 0.62) : shade(own, 0.16 + 0.34 * lit), box = [q(30, 0), q(30, 8.5 * m), q(64, 8.5 * m), q(84, 6 * m), q(R - 26, 4.8 * m), q(R - 26, 0)];
      g.poly(box, { fill: tone });
    }
    g.poly([q(30, -8.5), q(64, -8.5), q(84, -6), q(R - 26, -4.8), q(R - 26, 4.8), q(84, 6), q(64, 8.5), q(30, 8.5)], pale ? { stroke: look.soft, width: 1, dash: [5, 4] } : { stroke: look.edge, width: 1.2 });
    if (!pale && k * 9 > 3 * g.px) g.line([[q(66, 0), q(R - 27, 0)]], { stroke: shade(own, -0.3), width: 0.7, alpha: 0.6 });
  }
}
/** Six curved pieces of wood with two spokes in each, held by one iron tire. */
function wheel(g, look, c, r, deg, o = {}) {
  const k = r / R, big = k / g.px > 0.5, ring = (a, b) => [range(121, (i) => polar(a * k, (i / 120) * TAU, c)), range(121, (i) => polar(b * k, (-i / 120) * TAU, c))];
  o.under?.();
  spokes(g, look, c, r, deg, o.paint ?? 0, false);
  const lin = (q, a, b) => g.linear([c[0] - q * 0.6, c[1] - q * 0.8], [c[0] + q * 0.6, c[1] + q * 0.8], [[0, a], [1, b]]);
  g.poly(ring(R - 7, R - 29), { fill: lin(r, shade(look.wood, 0.36), shade(look.wood, -0.22)), stroke: look.edge, width: 1.1, rule: "evenodd" });
  g.poly(ring(R - 26.5, R - 29), { fill: lin(r, shade(look.wood, -0.4), shade(look.wood, 0.5)), rule: "evenodd" });
  if (big) {
    for (let i = 0; i < 6; i++) { const a = rad(deg + GAP / 2 + i * 60 + GAP), e = 0.012; g.line([[polar((R - 29) * k, a, c), polar((R - 7) * k, a, c)]], { stroke: look.edge, width: 1.2 }); for (const m of [-1, 1]) g.circle(polar((R - 18) * k, a + m * 0.035, c), 1.9 * k, { fill: shade(look.wood, -0.5) }); range(3, (j) => g.arc(c, (R - 12.5 - j * 5) * k, a + 0.07 + e * j * 3, a + rad(60) - 0.08 - 0.09 * hash(i, j), { stroke: shade(look.wood, -0.4), width: 0.7, alpha: 0.5 })); }
    for (let i = 0; i < SPOKES; i++) { const a = rad(deg + i * GAP), d = [Math.cos(a), Math.sin(a)], p = [-d[1], d[0]], q = (u, v) => [c[0] + (d[0] * u + p[0] * v) * k, c[1] + (d[1] * u + p[1] * v) * k]; g.poly([q(R - 12, -3), q(R - 12, 3), q(R - 7.5, 3), q(R - 7.5, -3)], { fill: i === 0 && o.paint ? mix(shade(look.wood, 0.2), look.iris, o.paint) : shade(look.wood, 0.2), stroke: look.edge, width: 0.8 }); }
  }
  g.poly(ring(R, R - 7), { fill: lin(r, shade(look.steel, 0.35), shade(look.jet, 0.12)), stroke: look.edge, width: 1.4, rule: "evenodd" });
  // the hub: turned wood, two iron bands, and the nut that holds the wheel on
  g.circle([c[0] + 5 * k, c[1] + 7 * k], 40 * k, { fill: look.shadow, alpha: 0.35 });
  for (const [q, a, b] of [[40, shade(look.steel, 0.3), shade(look.jet, 0.1)], [34, shade(look.wood, 0.3), shade(look.wood, -0.4)], [25, shade(look.steel, 0.4), shade(look.jet, 0.05)], [20, shade(look.wood, -0.3), shade(look.wood, 0.1)]]) g.circle(c, q * k, { fill: lin(q * k, a, b), stroke: look.edge, width: 1.1 });
  const nut = (q, dx = 0) => range(6, (i) => polar(q * k, rad(deg + i * 60), [c[0] + dx * k, c[1] + dx * k])); g.poly(nut(13, 1.8), { fill: look.edge, alpha: 0.6 }).poly(nut(12.5), { fill: lin(13 * k, shade(look.brass, 0.5), shade(look.brass, -0.35)), stroke: look.edge, width: 1.1 }).circle(c, 6 * k, { fill: lin(6 * k, shade(look.steel, -0.3), shade(look.steel, 0.4)), stroke: look.edge, width: 0.9 });
}
function wagon(g, look) {
  // canvas over five hoops, a painted box, and the long pole that runs on to the horses
  const L = -196, X = 640, hoops = range(5, (i) => lerp(L + 6, X - 6, i / 4)), sag = (x) => -462 + 16 * Math.abs(Math.sin(((x - L - 6) / (X - L - 12)) * 4 * Math.PI)) ** 0.8 + 10 * Math.cos(((x - 222) / 420) * 1.4), topLine = range(61, (i) => { const x = lerp(L - 52, X + 58, i / 60); return [x, sag(clamp(x, L, X)) - (x < L ? (L - x) * 0.3 : x > X ? (x - X) * 0.3 : 0)]; });
  const cloth = [[L, -178], [L - 26, -300], ...topLine, [X + 30, -300], [X, -178]];
  g.poly(cloth, { fill: g.linear([0, -480], [0, -178], [[0, shade(look.enamel, 0.45)], [0.35, look.enamel], [1, mix(look.enamel, look.wood, 0.34)]]), stroke: look.edge, width: 1.5 });
  g.with({ clip: cloth }, () => {
    hoops.forEach((x, i) => { g.poly([[x + 2, -490], [x + 40, -490], [x + 26, -170], [x + 2, -170]], { fill: g.linear([x, 0], [x + 40, 0], [[0, alpha(look.shadow, 0.26)], [1, alpha(look.shadow, 0)]]) }).line([[x, -490], [x - 2 + i, -170]], { stroke: look.soft, width: 1, alpha: 0.7 }); });
    for (let i = 0; i < 26; i++) { const x = lerp(L, X, (i + hash(i, 6)) / 26); g.line([[x, -178], [x + 4 * hash(i, 7) - 2, -196 - 44 * hash(i, 8)]], { stroke: look.shadow, width: 1, alpha: 0.35 }); }
  });
  const box = [[L - 14, -186], [X + 14, -186], [X - 6, -56], [L + 8, -56]], blue = look.petrol;
  for (const x of [0, 470]) g.poly([[x - 34, -60], [x + 34, -60], [x + 22, x ? R - FRONT : 6], [x - 22, x ? R - FRONT : 6]], { fill: shade(look.wood, -0.45), stroke: look.edge, width: 1.2 });
  g.poly([[20, -22], [X + 2300, 24], [X + 2300, 38], [20, -2]], { fill: g.linear([0, -20], [0, 40], [[0, look.wood], [1, shade(look.wood, -0.5)]]), stroke: look.edge, width: 1.2 });
  g.poly(box, { fill: g.linear([0, -186], [0, -56], [[0, shade(blue, 0.22)], [0.3, blue], [1, shade(blue, -0.3)]]), stroke: look.edge, width: 1.5 });
  g.line([[[L - 8, -143], [X + 8, -143]], [[L, -100], [X, -100]]], { stroke: look.edge, width: 1.2 }).line([[[L - 8, -141], [X + 8, -141]], [[L, -98], [X, -98]]], { stroke: shade(blue, 0.45), width: 1, alpha: 0.7 });
  for (const x of [L + 26, 90, 226, 362, X - 26]) { g.rect(x - 7, -190, 14, 138, { fill: g.linear([x - 7, 0], [x + 7, 0], [[0, shade(look.wood, 0.3)], [1, shade(look.wood, -0.3)]]), stroke: look.edge, width: 1.1 }); for (const y of [-165, -121, -77]) g.circle([x, y], 2.4, { fill: look.jet }); }
}
/** The wheelwright's post that holds the wheel when the wagon has gone. */
function stand(g, look, down) {
  g.with({ at: [0, down] }, () => { g.shadow([10, 262], 150, 11, 0.6); turned(g, look, [0, 262], [[96, -20], [100, -16], [100, 0]], look.wood); g.poly([[-17, 0], [17, 0], [30, 242], [-30, 242]], { fill: g.linear([-26, 0], [26, 0], [[0, shade(look.wood, 0.1)], [0.3, shade(look.wood, -0.1)], [1, shade(look.wood, -0.55)]]), stroke: look.edge, width: 1.3 }); });
}
/** A brass arc marked in degrees. The amber ball stands where a spoke gets to by the next picture. */
function dial(g, look, step, down) {
  const A = rad(-97), B = rad(-23), r0 = R + 9, r1 = R + 37, u = (d) => rad(d - 90), band = [...range(41, (i) => polar(r1, lerp(A, B, i / 40))), ...range(41, (i) => polar(r0, lerp(B, A, i / 40)))];
  g.with({ at: [0, down] }, () => {
    for (const a of [A + 0.05, B - 0.05]) g.line([[0, 0], polar(r0 + 6, a)], { stroke: look.edge, thick: 9 }).line([[0, 0], polar(r0 + 6, a)], { stroke: shade(look.brass, -0.12), thick: 6.4 });
    g.poly(band.map(([x, y]) => [x + 3, y + 5]), { fill: look.shadow, alpha: 0.25 }).poly(band, { fill: g.linear(polar(r1, A), polar(r1, B), [[0, shade(look.brass, 0.5)], [0.45, look.brass], [1, shade(look.brass, -0.25)]]), stroke: look.edge, width: 1.3 });
    if (step > 0.2) g.arc([0, 0], r0 + 4, u(0), u(step), { stroke: look.iris, thick: 6, cap: "butt" });
    g.line(range(61, (d) => [polar(r1 - (d % 30 ? (d % 5 ? 4 : 8) : 11), u(d)), polar(r1, u(d))]), { stroke: look.edge, width: 1, cap: "butt" });
    for (const d of [0, 30, 60]) g.type(d + "°", polar(r0 + 11.5, u(d)), 12.5, { fill: look.edge, weight: 600, anchor: "middle", base: "middle", rot: u(d) + Math.PI / 2 });
    const a = u(step), p = polar(R + 66, a); g.line([polar(r0 + 2, a), p], { stroke: look.edge, thick: 7.5 }).line([polar(r0 + 2, a), p], { stroke: shade(look.brass, 0.35), thick: 5 });
    g.circle(p, 14, { fill: g.radial(p, 15, [[0, shade(look.iris, 0.7)], [0.4, look.iris], [1, shade(look.iris, -0.4)]], [p[0] - 5, p[1] - 6]), stroke: look.edge, width: 1.3 });
  });
}
function strip(g, look, at, z, dark) {
  const [w, h] = [PIC[0] / 2, PIC[1] / 2], rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], long = 3 * PITCH;
  const windows = range(5, (i) => i - 2).map((i) => rect(MID[0] - w, i * PITCH - h, MID[0] + w, i * PITCH + h)), holes = range(20, (i) => (i - 9.5) * (PITCH / 4)).flatMap((y) => [-1, 1].map((k) => { const x = MID[0] + k * 564, a = 56, b = 39.6, c = 12; return [[x - a + c, y - b], [x + a - c, y - b], [x + a - 3, y - b + 3], [x + a, y - b + c], [x + a, y + b - c], [x + a - 3, y + b - 3], [x + a - c, y + b], [x - a + c, y + b], [x - a + 3, y + b - 3], [x - a, y + b - c], [x - a, y - b + c], [x - a + 3, y - b + 3]]; }));
  g.with({ at: [MID[0] * (1 - z), MID[1]], scale: z }, () => {
    const L = MID[0] - FILM / 2, body = rect(L, -long, L + FILM, long);
    g.poly([body, ...windows, ...holes].map((q) => q.map(([x, y]) => [x + 7, y + 11])), { fill: look.shadow, alpha: 0.2, rule: "evenodd" });
    g.poly([body, ...windows, ...holes], { fill: g.linear([L, 0], [L + FILM, 0], [[0, shade(look.jet, 0.14)], [0.12, look.jet], [0.86, look.jet], [1, shade(look.jet, 0.08)]]), stroke: look.edge, width: 1.4, rule: "evenodd" });
    g.line([[[L + 14, -long], [L + 14, long]]], { stroke: shade(look.jet, 0.3), width: 1.2, alpha: 0.8 });
    // the end of the reel: no picture below this one yet
    if (dark > 0.02) g.poly(rect(MID[0] - w - 4, h, MID[0] + w + 4, long), { fill: look.jet }).line([[MID[0] - w, h], [MID[0] + w, h]], { stroke: look.edge, width: 1.4 });
    // numbers printed along the edge, one to a picture
    for (let i = -2; i < 3; i++) g.type(String(14 + i), [MID[0] - 474, i * PITCH + 95], 30, { fill: look.lamp, rot: Math.PI / 2, anchor: "middle", alpha: 0.75 });
  });
}
