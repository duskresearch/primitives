import { add, clamp, lerp, phase, range, smooth, TAU, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, space } from "../../engine/solid.mjs";
import { BIKE, bike, bikeAt, KIND, turned } from "./parts.mjs";

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// The rider is followed from behind. Millimeters and seconds. x is the way the road runs, y is left, and the cream line is y = 0.
// Bike and rider are a weight H above the road and AHEAD of the back tire. It tips like a broom on a hand: H * tipping = gravity's pull - the sideways push of the tires.
const D = Math.PI / 180, V = 4, H = 1.05, AHEAD = 0.45, GR = 9.81, DT = 0.005, T0 = 0.1, RISE = 0.9, END = 1.25, FALL = 0.62, DOWN = 0.86, N = Math.round(1.9 / DT);
const S = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u)), S2 = (u) => (u <= 0 || u >= 1 ? 0 : 60 * u - 180 * u * u + 120 * u * u * u);
/** A whole ride, step by step. Give the lean it should reach (positive to the right) and the steering follows from it. With `held`, the front wheel is turned to the right by that much and kept there, and the lean follows. */
const kept = new Map(); function ride(lean, held) {
  const key = held ? "held" : lean.toFixed(4); if (kept.has(key)) return kept.get(key); let steer = 0, way = 0, x = 0, y = 0, tip = 0, speed = 0; const out = []; // steer and way: positive to the left here
  for (let i = 0; i <= N; i++) {
    const t = i * DT; if (held) { const next = -held * S((t - T0) / 0.22), rate = (next - steer) / DT; speed += ((GR * Math.sin(tip) + Math.cos(tip) * (V * V * Math.tan(steer) + AHEAD * V * rate)) / H) * DT; tip += speed * DT; steer = next; }
    else { const u = (t - T0) / RISE; tip = lean * S(u); steer += ((((H * lean * S2(u)) / RISE ** 2 / Math.cos(tip) - GR * Math.tan(tip)) / V - V * Math.tan(steer)) / AHEAD) * DT; }
    out.push({ x: x * 1000, y: y * 1000, way, steer, tip }); way += V * Math.tan(steer) * DT; x += V * Math.cos(way) * DT; y += V * Math.sin(way) * DT;
  }
  if (kept.size > 60) kept.clear(); kept.set(key, out); return out;
}
const when = (r, t) => { if (t <= 0) return { x: t * V * 1000, y: 0, way: 0, steer: 0, tip: 0 }; const k = clamp(t / DT, 0, N - 1e-6), i = Math.floor(k), f = k - i, o = {}; for (const n in r[0]) o[n] = lerp(r[i][n], r[i + 1][n], f); return o; };
/** Which ride is shown, and how far into it. */
function now(s, env) {
  const { good = Infinity, bad = Infinity } = env.hands ? env.since : {}, wrong = bad < 60 ? Math.min(bad, DOWN) : good < 60 ? 0 : s.wrong, u = bad < 60 ? 0 : good < 60 ? Math.min(good, END) : s.u, r = wrong > 0 ? ride(0, 8 * D) : ride(s.lean * D), t = wrong > 0 ? wrong : u;
  return { r, t, q: when(r, t) };
}
/** How far the front tire swings out to the other side before a lean, in centimeters. */
const swing = (lean) => Math.round(Math.max(...ride(Math.abs(lean) * D).map((q) => q.y + BIKE.base * Math.sin(q.way))) / 10);
const HEAD = [642, 0, 1640], view = (g, s) => space(g, { yaw: s.yaw, pitch: s.pitch, at: [0, 0] });

export default {
  ask: "Why do you have to steer left to turn right on a bike?",
  opening: { u: 0, wrong: 0, lean: 22, yaw: 90, pitch: 14, mass: 0, push: 0, tip: 0, by: 0, poster: 0 },
  frame: [-1050, -1900, 2100, 2450], tall: [-950, -1950, 1900, 2500],
  title: { set: { u: 1.12, pitch: 30, yaw: 42, poster: 1 }, room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], frame: [-2060, -1640, 3700, 2310], tall: [-1000, -1790, 2330, 3500], at: "tl" },
  beats: [
    { say: "Rolling straight ahead, a bike stands upright. The weight of bike and rider is right above the tires.", at: "r", set: { mass: 1 }, frame: [-1050, -1900, 2100, 2450], tall: [-950, -2280, 1900, 2850] },
    { say: "If the rider steers right from here, the tires run off to the right. The weight keeps going straight on, so the bike falls over to the left.", at: "l", set: { mass: 1, wrong: FALL, by: 1 }, frame: [-1150, -1850, 2200, 2350], tall: [-1050, -1900, 2050, 2450] },
    { say: "A broom balanced on a hand works the same way. To make it lean to the right, move your hand to the left.", at: "r", set: { tip: 1, by: 1 }, frame: [2190, -1700, 1200, 1700], tall: [2230, -1780, 1130, 1850] },
    { say: "So the rider first steers left.", size: "l", at: "l", set: { u: 0.36, pitch: 90, by: 1 }, frame: [-560, -1580, 1120, 1180], tall: [-560, -1640, 1120, 1300] },
    { say: "Seven degrees, for less than half a second, is enough. The tires roll out to the left, the weight keeps going straight on, and now the bike leans right.", at: "r", set: { u: 0.62, mass: 1 }, frame: [-1000, -1900, 2000, 2450], tall: [-950, -1950, 1900, 2500] },
    { say: "Once the bike leans, the front wheel swings over to the right. The tires curve back in under the falling weight and catch it.", at: "l", set: { u: 0.88, yaw: 48, pitch: 32 }, frame: [-250, -1480, 1700, 1500], tall: [-250, -1700, 1500, 1900] },
    { say: "In the curve the road pushes the tires up and to the right. Together the two pushes point straight at the weight, so the leaning bike does not fall.", at: "r", set: { u: 1.5, yaw: 138, pitch: 10, mass: 1, push: 1 }, frame: [-650, -2080, 2150, 2250], tall: [-120, -2150, 1850, 2500] },
    { say: "The tracks bend left before they bend right. A bike has to lean into a curve, and it leans only after its tires move out from under the rider.", at: "l", set: { u: END, pitch: 90 }, frame: [-1250, -1480, 2900, 4650], tall: [-1200, -1480, 2750, 4700] },
  ],
  play: { say: "Pull the rider over by the helmet. Try to find a turn where the red track does not bend the other way first.", at: "r", set: { u: END, pitch: 38 }, frame: [-1430, -1930, 3000, 3600], tall: [-1500, -1950, 3000, 3900] },
  handles: [{ key: "lean", min: -27, max: 27, label: "How far the bike leans to the right, in degrees", from: 9, value: (s) => { const a = Math.round(Math.abs(s.lean)), [to, away] = s.lean > 0 ? ["right", "left"] : ["left", "right"]; return a ? `Leaning ${a} degrees to the ${to}. Before that, the front tire swung ${swing(s.lean)} centimeters to the ${away}` : "Upright, rolling straight ahead"; }, at: (s, env) => { const { q } = now(s, env), w = view({ px: 1, look: env.look }, s); return w.p(bikeAt({ at: [0, q.y, 0], heading: q.way, lean: -q.tip })(add3(HEAD, [0, 0, 118]))); } }],
  buttons: [{ name: "good", label: "Steer left first", from: 9, lasts: END, set: { lean: 22 }, says: "The tires roll out to the left, the bike leans right and goes around the curve to the right" }, { name: "bad", label: "Steer right at once", from: 9, lasts: DOWN, set: { lean: 22 }, says: "The tires run off to the right, and bike and rider fall over to the left" }],
  thumb: 0, strip: [2, 4, 5, 8],
  draw(g, s, env) {
    if (env.tall && s.poster > 0) s = { ...s, yaw: s.yaw + 24 * s.poster, pitch: s.pitch + 9 * s.poster }; // on a phone the road climbs the page
    const { look } = env, { r, t, q } = now(s, env), w = view(g, s), at = [0, q.y, 0], pose = { at, heading: q.way, lean: -q.tip }, put = bikeAt(pose), P = (x, y) => w.p([x, y, 0]);
    if (env.view[0] < 2300) {
      road(g, look, env, P, q.x);
      trail(g, look, r, t, q, P);
      if (s.mass > 0.01) ground(g, look, s, w, put, q);
      const over = q.tip / (22 * D), pedal = (Math.PI / 2) * (1 - clamp(over, -1, 1)), L = 100;
      figure(g, look, w, put, pedal);
      bike(behind(w, L), look, { ...pose, steer: q.steer, turn: (q.x / KIND.bike.roll) + 0.6, pedal, layer: L }); rider(w, look, put, q.steer, pedal, L); w.done();
      if (s.push > 0.01) pushes(g, look, s, w, put, q);
      if (s.mass > 0.01) weight(g, look, s, w, put);
    }
    if (s.by > 0.02) broom(g, look, s.tip, 2900 + 5000 * (1 - smooth(s.by)));
  },
  notes: {
    answer: "A bike in a curve has to lean into it, or it falls to the outside. To lean right, the tires must first move out to the left from under the rider. A short steer to the left does that. Then the front wheel swings right, and the leaning bike goes around the curve. Riders call it countersteering.",
    meet: [["The Wright brothers", "Wilbur Wright, who built bicycles before airplanes, asked dozens of riders how they turn left. Nearly all said they turned the handlebar to the left. Only when he asked again did some agree that they first turned it a little to the right."], ["Motorcycle lessons", "Instructors say it as a rule: push right, go right. Pushing the right grip forward points the front wheel left for a moment, and the machine leans right."], ["Riding beside a curb", "A bike that rolls right along a curb is hard to steer away from it. The tires would first have to move toward the curb, and there is no room."]],
    number: ["22°", "How far a bike leans in a curve with a radius of 4 meters at 4 meters a second, an easy riding pace. At twice the speed the same curve needs 58 degrees."],
    wrong: ["You turn a bike by turning the handlebar the way you want to go.", "That comes second. First the front wheel goes the other way for a moment, so the bike can lean. Riders do it without noticing."],
    about: { name: "Countersteering", wiki: "https://en.wikipedia.org/wiki/Countersteering" }, see: ["wheels/trail", "motion/center-of-mass", "wheels/contact-patch"],
  },
};
/** The cream line down the road, going by as the bike rolls. */
function road(g, look, env, P, x) {
  const long = 1700, gap = 600, all = long + gap; for (let k = -5; k < 5; k++) { const a = k * all + 1760 - (((x % all) + all) % all), b = a + long; g.poly([P(a, -55), P(b, -55), P(b, 55), P(a, 55)], { fill: look.cream, stroke: mix(look.cream, look.edge, 0.35), width: 0.7 }); }
}
/** Both tracks: dark from the back tire, red from the front one, which is wet with paint. The back one always heads for the front one. */
function trail(g, look, r, t, q, P) {
  const back = [], front = [], B = BIKE.base; for (let k = 0; k <= 150; k++) { const z = when(r, t - ((150 - k) / 150) * 2.1), x = z.x - q.x; back.push(P(x, z.y)); front.push(P(x + B * Math.cos(z.way), z.y + B * Math.sin(z.way))); }
  g.line(back, { stroke: look.rubber, thick: Math.max(24, 4 * g.px), alpha: 0.85, cap: "butt" }).line(front, { stroke: look.mark, thick: Math.max(24, 5 * g.px), cap: "butt" });
}
/** The rider's shadow on the road, one shape made of a pill for every part of the body. */
function figure(g, look, w, put, pedal) {
  const Q = w.light, fall = (p) => { const z = put(p); return w.p(add3(z, Q, -z[2] / Q[2])); }, pill = (p, q, r) => { const a = fall(p), b = fall(q), t = Math.atan2(b[1] - a[1], b[0] - a[0]), end = (c, f) => range(13, (i) => [c[0] + r * Math.cos(f + (i / 12) * Math.PI), c[1] + r * Math.sin(f + (i / 12) * Math.PI)]); return [...end(b, t - Math.PI / 2), ...end(a, t + Math.PI / 2)]; };
  const legs = [1, -1].flatMap((y) => { const a = pedal + (y > 0 ? Math.PI : 0), foot = [BIKE.bb[0] + 170 * Math.sin(a), y * 124, BIKE.bb[1] + 170 * Math.cos(a) + 60], hip = [222, y * 84, 1006], knee = joint(hip, foot, 452, 470, [1, y * 0.12, 0.3]); return [pill(hip, knee, 72), pill(knee, foot, 48), pill([528, y * 150, 1420], [610, y * 300, 1140], 58), pill([610, y * 300, 1140], [712, y * 246, 920], 40)]; });
  g.poly([pill([215, 0, 1000], [510, 0, 1410], 150), pill([600, 0, 1560], [680, 0, 1650], 100), pill([400, 0, 1050], [800, 0, 640], 16), pill([425, 0, 272], [240, 0, 900], 16), ...legs], { fill: look.shadow, alpha: 0.34 });
}
/** The bike seen from behind: the front wheel is the far one, the back wheel and the saddle are near. Each piece gets a new place in the order. */
function behind(w, L) {
  const place = (l) => { if (l == null || l < L - 20) return l; const r = l - L; return L + (r >= 0 && r < 0.99 ? r + 8 : r >= 1 && r < 1.99 ? r - 8 : r > 4.7 && r < 4.85 ? 9 : r > 3.4 && r < 3.7 ? -5.5 : r < -3.8 ? (r > -4.2 ? r + 9 : r + 10.4) : r < -2.7 ? 3 : r < -2.2 ? -5.5 : r); }, o = Object.create(w);
  o.paint = (at, f, m = {}) => { w.paint(at, f, { ...m, layer: place(m.layer) }); return o; }; for (const n of ["sphere", "tube"]) o[n] = (m) => { w[n]({ ...m, layer: place(m.layer) }); return o; }; return o;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The knee or elbow between two joints, bent toward `pole`. */
const joint = (a, b, l1, l2, pole) => { const d = Math.min(dist(a, b), l1 + l2 - 1), u = sub3(b, a).map((v) => v / dist(a, b)), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), m = add3(pole, u, -dot3(pole, u)), n = Math.hypot(...m); return add3(add3(a, u, k), m, h / n); };
function rider(w, look, put, steer, pedal, L) {
  const skin = look.tan, wool = look.brass, dark = mix(look.ink, look.enamel, 0.2), side = sub3(put([0, 1, 0]), put([0, 0, 0])), ch = Math.cos(BIKE.head), sh = Math.sin(BIKE.head), ax = [-ch, 0, sh], foot = add3([BIKE.base, 0, 336], [sh, 0, ch], -BIKE.offset);
  const spin = (p) => { const d = sub3(p, foot), k = dot3(d, ax), par = ax.map((v) => v * k), per = sub3(d, par), x = cross(ax, per), c = Math.cos(steer), z = Math.sin(steer); return [0, 1, 2].map((i) => foot[i] + par[i] + per[i] * c + x[i] * z); };
  const limb = (a, b, r0, r1, color, layer, more = {}) => { const A = put(a), C = put(b), l = dist(a, b), cap = (r, z, d) => [[0, z + d * r], ...[0.2, 0.42, 0.64, 0.86, 1.08, 1.32].map((q) => [r * Math.sin(q), z + d * r * Math.cos(q)])]; return turned(w, { at: A, axis: sub3(C, A), profile: [...cap(r0, 0, -1), [r0, 0], [lerp(r0, r1, 0.35) * (more.full ?? 1.05), l * 0.35], [r1, l], ...cap(r1, l, 1).reverse()], color, gloss: 0.12, layer: L + layer, crease: 0.4, ...more }); };
  /** A shoulder or knee seen end on: cloth and skin have no edges there, so the middle is one soft tone. */
  const soft = (p, r, color, layer) => w.paint(put(p), () => { const c = w.p(put(p)), t = w.tone(w.eye, color, 0.05); w.g.circle(c, r, { fill: w.g.radial(c, r, [[0, t], [0.6, alpha(t, 0.92)], [1, alpha(t, 0)]]) }); }, { layer: L + layer });
  for (const y of [1, -1]) {
    const a = pedal + (y > 0 ? Math.PI : 0), p = [BIKE.bb[0] + 170 * Math.sin(a), y * 124, BIKE.bb[1] + 170 * Math.cos(a)], hip = [222, y * 84, 1006], ankle = add3(p, [-62, 0, 92]), knee = joint(hip, ankle, 452, 442, [1, y * 0.12, 0.3]);
    limb(knee, ankle, 56, 38, skin, 5.7, { full: 1.12 }); limb(add3(knee, sub3(ankle, knee), 0.72), ankle, 43, 41, look.cream, 5.72); // socks
    limb(add3(p, [-108, 0, 46]), add3(p, [62, 0, 30]), 38, 34, look.rubber, 5.75);
    limb(hip, knee, 90, 60, dark, 5.9); limb(add3(hip, sub3(knee, hip), 0.8), knee, 64, 58, skin, 5.92);
    const grip = spin(add3(add3(foot, ax, 610), [-62, y * 246, 13])), arm = [528, y * 172, 1428], elbow = joint(arm, grip, 306, 288, [-0.1, y * 0.8, -0.5]);
    limb(elbow, grip, 45, 32, skin, 5.65); limb(add3(grip, [-12, 0, 8]), add3(grip, [34, 0, 6]), 42, 36, mix(skin, look.ink, 0.12), 5.68);
    limb(arm, elbow, 74, 54, wool, 9.5); soft(arm, 72, wool, 9.51); soft(knee, 57, skin, 5.93);
  }
  const low = put([196, 0, 985]), high = put([548, 0, 1500]), cream = [7, 8], wide = (q) => add3(q, side, dot3(sub3(q, low), side) * 0.22);
  turned(w, { at: low, axis: sub3(high, low), profile: [[0, -64], [70, -58], [118, -34], [146, 10], [150, 80], [141, 170], [138, 240], [146, 330], [150, 372], [153, 430], [147, 500], [122, 556], [84, 592], [58, 606], [0, 610]], colors: range(14, (i) => (i < 4 ? dark : cream.includes(i) ? look.cream : wool)), color: wool, gloss: 0.12, layer: L + 9.4, warp: wide, crease: 0.4 });
  limb([560, 0, 1490], [612, 0, 1580], 60, 56, skin, 9.35);
  // helmet: a smooth egg, longer than it is wide, with long slots. Its outline comes from its three axes as we see them.
  const c = put(HEAD), fw = sub3(put([0.95, 0, -0.3]), put([0, 0, 0])), crown = sub3(put([0.3, 0, 0.95]), put([0, 0, 0]));
  w.paint(c, () => { const o = w.p([0, 0, 0]), m = w.p(c), ax3 = [[fw, 142], [side, 112], [crown, 113]].map(([v, r]) => { const p = w.p(v.map((n) => n * r)); return [p[0] - o[0], p[1] - o[1]]; }), sum = (f) => ax3.reduce((n, v) => n + f(v), 0), xx = sum((v) => v[0] * v[0]), yy = sum((v) => v[1] * v[1]), xy = sum((v) => v[0] * v[1]), mid = (xx + yy) / 2, off = Math.hypot((xx - yy) / 2, xy);
    w.g.ellipse(m, Math.sqrt(mid + off), Math.sqrt(Math.max(1, mid - off)), { fill: w.g.radial([m[0] - 46, m[1] - 52], 205, [[0, shade(look.enamel, 0.55)], [0.22, shade(look.enamel, 0.2)], [0.55, look.enamel], [1, shade(look.enamel, -0.5)]]), stroke: look.edge, width: 1.4 }, Math.atan2(2 * xy, xx - yy) / 2); }, { layer: L + 9.8 });
  for (const k of [-0.95, -0.48, 0, 0.48, 0.95]) { const up = crown, pt = (a, d) => add3(add3(add3(c, fw, -142 * Math.cos(a)), up, 113 * Math.sin(a) ** 0.8 * Math.cos(k + d)), side, 113 * Math.sin(a) ** 0.8 * Math.sin(k + d)), out = (a) => add3(add3(fw.map((v) => (-v * Math.cos(a)) / 142), up, (Math.sin(a) * Math.cos(k)) / 113), side, (Math.sin(a) * Math.sin(k)) / 113), as = range(40, (i) => 0.42 + (i / 39) * 1.9).filter((a) => dot3(out(a), w.eye) > 0.0011); // the part of each vent that faces us
    if (as.length > 3) w.paint(c, () => { const e = (d) => as.map((a) => w.p(pt(a, d * Math.sin(((a - 0.42) / 1.9) * Math.PI) ** 0.7))); w.g.poly([...e(-0.095), ...e(0.095).reverse()], { fill: shade(look.enamel, -0.62) }); }, { layer: L + 9.82 }); }
}
const MASS = [AHEAD * 1000, 0, H * 1000];
/** On the road, straight below the weight. */
function ground(g, look, s, w, put, q) { const m = put(MASS), c = w.p([m[0], m[1], 0]), u = Math.max(0.3, Math.sin(s.pitch * D)); g.with({ alpha: s.mass * (1 - s.push) }, () => g.ellipse(c, 74, 74 * u, { fill: look.cream, stroke: look.edge, width: 1.4 }).ellipse(c, 24, 24 * u, { fill: look.ink })); }
/** The weight of bike and rider together, with the sign engineers paint on it, and the line straight down. */
function weight(g, look, s, w, put) {
  const m = put(MASS), c = w.p(m), f = w.p([m[0], m[1], 0]), r = 82; g.with({ alpha: s.mass }, () => {
    if (s.push < 0.99) g.with({ alpha: 1 - s.push }, () => g.line([c, f], { stroke: look.edge, width: 3.6, cap: "butt" }).line([c, f], { stroke: look.cream, width: 1.8, dash: [9, 5], cap: "butt" }));
    g.circle(c, r, { fill: look.cream, stroke: look.edge, width: 1.6 }).wedge(c, r, -Math.PI / 2, 0, { fill: look.ink }).wedge(c, r, Math.PI / 2, Math.PI, { fill: look.ink }).circle(c, r, { stroke: look.edge, width: 1.6 });
  });
}
/** What the road does to the tires in the curve: up as hard as the weight, sideways as hard as the curve needs, and the two together. All to one scale. */
function pushes(g, look, s, w, put, q) {
  const a = put([AHEAD * 1000, 0, 0]), k = 880 * smooth(s.push), out = [Math.sin(q.way), -Math.cos(q.way), 0], side = Math.tan(q.tip), p = (u, v) => w.p(add3(add3(a, [0, 0, 1], u * k), out, v * side * k)), o = { thick: 26, alpha: phase(s.push, 0, 0.4) };
  g.line([p(1, 0), p(1, 1), p(0, 1)], { stroke: look.ink, width: 1.2, dash: [5, 5], alpha: s.push }); g.arrow(p(0, 0), p(1, 0), { ...o, stroke: look.ink }).arrow(p(0, 0), p(0, 1), { ...o, stroke: look.ink }).arrow(p(0, 0), p(1, 1), { ...o, stroke: look.cream, thick: 34 });
}
/** A straw broom, upside down on an open hand. Its heavy end stays where it was while the hand moves away under it. */
function broom(g, look, k, X) {
  const up = 1190, base = -210, lean = 17 * D * k, hand = (a) => [X - up * Math.sin(a), base], one = (a, alpha) => g.with({ at: hand(a), rot: a, alpha }, () => {
    g.rect(-14, -900, 28, 900, { r: 13, fill: g.linear([-14, 0], [14, 0], [[0, shade(look.tan, 0.3)], [0.4, look.tan], [1, shade(look.tan, -0.4)]]), stroke: look.edge, width: 1.3 });
    const straw = [[-30, -880], [-62, -930], [-104, -1010], [-140, -1150], [-172, -1390], [-60, -1408], [60, -1404], [172, -1386], [140, -1150], [104, -1010], [62, -930], [30, -880]]; g.poly(straw, { fill: g.linear([-150, 0], [160, 0], [[0, shade(look.brass, 0.22)], [0.45, look.brass], [1, shade(look.brass, -0.34)]]), stroke: look.edge, width: 1.4 });
    g.with({ clip: straw }, () => { g.line(range(46, (i) => { const u = (i / 45) * 2 - 1; return through([[u * 26, -880], [u * 98, -1010], [u * 138, -1150], [u * 172 + Math.sin(i * 7) * 7, -1420]], 5); }), { stroke: shade(look.brass, -0.5), width: 0.9, alpha: 0.7 }); for (const y of [-1030, -1066, -1102]) g.line([[-180, y + 6], [0, y - 5], [180, y + 6]], { stroke: look.enamel, thick: 11 }); });
    g.rect(-34, -922, 68, 74, { r: 8, fill: g.linear([-34, 0], [34, 0], [[0, shade(look.steel, 0.3)], [1, shade(look.steel, -0.4)]]), stroke: look.edge, width: 1.2 }).line([[-34, -900], [34, -900]], { stroke: look.edge, width: 0.8 }).line([[-34, -872], [34, -872]], { stroke: look.edge, width: 0.8 });
  });
  if (k > 0.02) { one(0, 0.2 * k); one(lean * 0.5, 0.26 * k); g.arrow([X, base - 105], [hand(lean)[0] + 60, base - 105], { stroke: look.ink, thick: 20, alpha: k }); }
  one(lean, 1);
  g.with({ at: hand(lean) }, () => { // an open hand, seen from its side
    const skin = g.linear([0, -10], [0, 80], [[0, shade(look.tan, 0.28)], [1, shade(look.tan, -0.25)]]), sleeve = through([[152, 20], [262, 110], [400, 330], [560, 700], [700, 1200], [420, 1200], [330, 860], [210, 470], [120, 220], [104, 96]], 8); g.poly(sleeve, { fill: g.linear([200, 360], [420, 280], [[0, shade(look.brass, 0.22)], [0.4, look.brass], [1, shade(look.brass, -0.36)]]), stroke: look.edge, width: 1.4 });
    g.poly(through([[-128, -34], [-118, -40], [-92, -20], [-50, -4], [0, 2], [60, 0], [112, 6], [164, 30], [140, 88], [92, 70], [40, 56], [-20, 42], [-70, 22], [-108, -4]], 8, true), { fill: skin, stroke: look.edge, width: 1.4 });
    g.poly(through([[96, 30], [66, 8], [40, -24], [22, -46], [10, -46], [10, -32], [24, -6], [40, 26], [66, 48]], 8, true), { fill: skin, stroke: look.edge, width: 1.2 }).line([[-96, -8], [-62, 6], [-24, 14]], { stroke: shade(look.tan, -0.5), width: 0.9 });
    g.poly([[128, 6], [164, 20], [150, 112], [106, 90]], { fill: look.cream, stroke: look.edge, width: 1.2 });
  });
}
