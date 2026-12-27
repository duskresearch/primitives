import { TAU, add, hash, lerp, mod, phase, polar, rad, range, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bond, molecule, tumble } from "./parts.mjs";

// Units: an oxygen atom has radius 100, as everywhere in the field. Platinum is true to it: atoms of radius 91, 182 apart, in the close-packed face called 111.
const K = 0.1, A = 182, ROW = A * Math.sqrt(3) / 2, DROP = A * Math.sqrt(2 / 3), HOLE = A / Math.sqrt(3), N = 5, R = A / 2, FLOOR = -2 * DROP - R;
const DO = bond("O", "O", 2).d, DC = bond("C", "O", 2).d, DM = bond("C", "O", 3).d, ON = 166, UP = 186; // heights of an oxygen in a hollow and of a carbon standing on one platinum atom
const TILT = 35, CELL = 11000, WALL = 1100, STEP = CELL + WALL, NEAR = 3400, FAR = 2300, SKEW = 1800; // one channel of the ceramic block

export default {
  ask: "How does the metal in a car's exhaust speed up a reaction without being used up?",
  live: true, still: 8,
  // o2: 0 far away, 1 bounced in the air, 2 on the metal. split: the pair comes apart. co: as o2. join: carbon takes oxygen. go: 1 lifting off, 2 gone. busy: the rest of the metal at work. hx, hz: the pair in your hand. out: how far we have backed off, from one speck to the whole block.
  opening: { yaw: 0, pitch: TILT, o2: 0, split: 0, co: 0, join: 0, go: 0, busy: 0, out: 0, hold: 0, hx: 0, hz: 620 },
  frame: [-150, -125, 300, 235], tall: [-128, -170, 256, 290],
  title: { set: { busy: 1, yaw: 14, pitch: 38 }, frame: [-112, -124, 226, 192], tall: [-104, -177, 208, 262] },
  beats: [
    { say: "A car's exhaust gas streams through a block of ceramic like this one. The walls of its channels are dusted with specks of platinum, each far too small to see.", at: "l", set: { out: 1 }, frame: [-128, -142, 262, 262], tall: [-120, -170, 240, 290] },
    { say: "Two of the gases in there are carbon monoxide, a poison, and oxygen. When they meet they bounce apart, because the two red oxygen atoms won't let go of each other.", at: "bl", set: { o2: 1, co: 1 }, frame: [-70, -222, 140, 92], tall: [-62, -248, 124, 124] },
    { say: "Now down on one speck of platinum. The oxygen lands, and the metal pulls on both atoms until they come apart. Each settles in a hollow between three metal atoms.", at: "tl", on: "wax", set: { o2: 2, split: 1, co: 1.001, pitch: 44 }, frame: [-60, -75, 120, 75], tall: [-34, -70, 68, 92] },
    { say: "Carbon monoxide lands too. Platinum holds it by its carbon end, so it stands up straight, with the carbon right beside a lone oxygen.", at: "tl", set: { o2: 2, split: 1, co: 2, pitch: 16 }, frame: [-56, -52, 134, 66], tall: [-34, -58, 86, 92] },
    { say: "The carbon takes the oxygen beside it. No hard hit is needed, since the metal holds them both in place. Now they are carbon dioxide, which platinum hardly holds at all.", at: "tl", on: "wax", set: { o2: 2, split: 1, co: 2, join: 1, pitch: 40, yaw: 24 }, frame: [-44, -78, 124, 78], tall: [-29, -65, 98, 98] },
    { say: "They fly off, and not one atom of metal is used up.", size: "l", at: "tr", set: { o2: 2, split: 1, co: 2, join: 1, go: 1, pitch: 30, yaw: -10 }, frame: [-150, -152, 300, 228], room: [0, 0.1, 0.7, 0.985], tall: [-104, -146, 208, 242] },
    { say: "Splitting the oxygen was the hard part. In open air that takes a fire. Platinum grips each atom as the pair parts, so the heat of the exhaust is enough. Then it lets go and does it again.", at: "l", flood: "wax", set: { o2: 2, split: 1, co: 2, join: 1, go: 2, busy: 1, pitch: 70, yaw: 20 }, frame: [-126, -88, 214, 160], tall: [-84, -98, 168, 190] },
  ],
  play: { say: "Pull the oxygen down until the metal splits it, then send in the carbon monoxide. After that, try to split a pair on the bare ceramic.", at: "l", set: { hold: 1, pitch: 32, yaw: 0, busy: 0, go: 2, hz: 860 }, frame: [-114, -112, 272, 190], tall: [-110, -172, 270, 290] },
  handles: [{
    key: "hz", keys: ["hx", "hz"], ranges: { hx: [-760, 1500], hz: [0, 900] }, min: 0, max: 900, from: 8, label: ["Place of the oxygen, from left to right", "Height of the oxygen above the metal"], value: (s) => { const h = held(s), bare = s.hx > 930, on = bare ? "the bare ceramic" : "the platinum", up = (s.hz / 657).toFixed(1); return h.split > 0.92 ? "Down on the platinum, split into two single atoms" : h.split > 0.02 ? "Almost on the platinum, and the pair is coming apart" : up === "0.0" ? `Down on ${on}, still a pair` : `${up} nanometers above ${on}, still a pair`; },
    at: (s) => at3(s, [s.hx, -HOLE, held(s).z]), drag: (p, s) => { const hx = Math.max(-760, Math.min(1500, p[0] / K)), z = (-p[1] / K + HOLE * Math.sin(rad(s.pitch))) / Math.cos(rad(s.pitch)); return { hx, hz: Math.max(0, Math.min(900, z - ON - ground(hx))) }; },
  }],
  buttons: [{ name: "send", label: "Send in carbon monoxide", from: 8, lasts: 4, says: "Carbon monoxide comes in. Where an oxygen atom lies alone, the carbon takes it and flies off" }],
  thumb: 0, strip: [2, 3, 4, 6],
  draw(g, s, env) {
    const { look, t = 0 } = env, px = g.px, wide = env.view[2] - env.view[0], k = K * Math.exp(-4.78 * s.out); // each step back is the same number of times smaller
    channel(g, look, s, k, s.out);
    if ((R * k) / px < 0.5) return;
    const flat = Math.sin(rad(s.pitch)), foot = -FLOOR * Math.cos(rad(s.pitch)), dusk = shade(look.wax, -0.62), cast = (dx, dy, rx, ry, a) => g.with({ at: [dx * k, (foot + dy) * k], scale: [1, ry / rx] }, () => g.circle([0, 0], rx * k, { fill: g.radial([0, 0], rx * k, [[0, alpha(dusk, a)], [0.62, alpha(dusk, a * 0.8)], [1, alpha(dusk, 0)]]) }));
    cast(300, 210 * flat, 1560, 1500 * flat + 90, 0.34); cast(70, 50 * flat + 10, 1180, 1130 * flat + 60, 0.7); // light from the upper left: the shadow falls to the lower right
    crowd(g, look, s, k, t);
    const atoms = [], bonds = [], put = (el, p) => atoms.push({ el, w: p }) - 1;
    // the pair we follow, and its two carbon monoxides
    if (s.hold < 0.02) {
      const o = story(s); if (s.o2 < 1.98 || s.go < 1.98) unit(put, bonds, [0, 0], o, t, 0); trails(g, look, s, k);
    } else {
      const T = env.since?.send ?? Infinity, go = T < 99 ? T : 0, h = held(s), ready = h.split > 0.92 && s.hx < 950, done = ready ? 1 : 0, spare = (s.hx > 0 ? -3 : 1) * A; // with the pair still whole, the carbon monoxide settles on metal atoms clear of it
      unit(put, bonds, [h.x, 0], { pair: [h.x - h.x, -HOLE, h.z + (1 - s.hold) * 6000], split: h.split, co: [phase(go, 0, 1.1), phase(go, 0.25, 1.35)], join: [phase(go, 1.5, 2.1) * done, phase(go, 1.75, 2.35) * done], go: [3000 * phase(go, 2.2, 4) * done, 3000 * phase(go, 2.45, 4) * done], waits: ready ? 0 : spare - h.x }, t, 0);
    }
    if (s.busy > 0.002) UNITS.forEach((c, i) => {
      const u = mod(t / 15 + i * 0.381966, 1), L = phase(s.busy, 0.04 * i, 0.62 + 0.04 * i), on = phase(L, 0.8, 1), up = 1 - Math.min(phase(u, 0, 0.13), phase(L, 0, 0.8)); // the gas streams from left to right, so everything comes down from the left and leaves to the right. L: how much of the crew has arrived
      unit(put, bonds, c, { drift: 0.55, pair: [-2900 * up, -HOLE, ON + 5200 * up], split: phase(u, 0.13, 0.2) * on, co: [Math.min(phase(u, 0.17, 0.32), phase(L, 0.15, 0.9)), Math.min(phase(u, 0.21, 0.36), phase(L, 0.25, 1))], join: [phase(u, 0.68, 0.74) * on, phase(u, 0.71, 0.77) * on], go: [5600 * phase(u, 0.75, 0.96) * on, 5600 * phase(u, 0.79, 1) * on] }, t, i + 1);
    });
    // metal, a little darker under whatever stands on it
    const low = atoms.filter((a) => a.w[2] < 900), pt = mix(look.iron, mix(look.glass, look.cream, 0.5), 0.66);
    for (const q of METAL) { let sh = 0; if (!q.j) for (const a of low) { const d = (a.w[0] + 22 - q.p[0]) ** 2 + (a.w[1] - 22 - q.p[1]) ** 2; if (d < 60000) sh += Math.exp(-d / 12000) * Math.max(0, 1 - (a.w[2] - ON) / 700); } put({ c: shade(pt, 0.12 - 0.11 * q.j - 0.00009 * q.p[0] - 0.3 * Math.min(1, sh)), r: R }, q.p); }
    const c = [(env.view[0] + env.view[2]) / 2, (env.view[1] + env.view[3]) / 2], m = view(s);
    for (const a of atoms) { const v = m(a.w); a.p = [v[0] - c[0] / k, v[1] - c[1] / k, v[2]]; }
    // leave out what is off the page
    const hw = wide / 2 / k + 130, hh = (env.view[3] - env.view[1]) / 2 / k + 130, keep = atoms.map((a) => Math.abs(a.p[0]) < hw && Math.abs(a.p[1]) < hh), id = []; let n = 0; keep.forEach((is, i) => { id[i] = is ? n++ : -1; });
    molecule(g, look, { atoms: atoms.filter((_, i) => keep[i]), bonds: bonds.filter(([a, b]) => keep[a] && keep[b]).map(([a, b]) => [id[a], id[b]]) }, { at: c, k });
  },
  notes: {
    answer: "The metal is platinum or its close cousin palladium, and it works by holding molecules. Oxygen that lands on it is pulled apart into single atoms. Carbon monoxide lands beside them, takes one, and leaves as carbon dioxide. The metal is bare again and ready for more, so a few grams last for the life of the car.",
    meet: [
      ["A cold engine", "The converter does very little until it is hot, so a car gives off much of its pollution in the first minutes of a trip."],
      ["Your blood", "Hydrogen peroxide foams on a cut because of catalase, a catalyst in your cells. One molecule of it can break up millions of peroxide molecules a second. (Doctors no longer advise peroxide for cuts.)"],
      ["Fertilizer", "Iron pulls nitrogen molecules apart so that they can be made into ammonia. Food for billions of people is grown with it."],
      ["A Nobel Prize", "Gerhard Ertl worked out these steps on platinum, one by one, and won the 2007 prize in chemistry."],
    ],
    number: ["600 °C", "is about how hot carbon monoxide in air must get to catch fire by itself. On the platinum in a car's exhaust it turns to carbon dioxide from around 250 °C."],
    wrong: ["A catalyst speeds things up from the side and takes no part in the reaction.", "It takes part every time. It holds the molecules, helps them break apart, and lets go of what they become."],
    about: { name: "Catalysis", wiki: "https://en.wikipedia.org/wiki/Catalysis" }, see: ["chemistry/reaction-rate", "chemistry/combustion"],
  },
};

// ---- the view
const view = (s) => { const c = Math.cos(rad(s.yaw)), n = Math.sin(rad(s.yaw)), C = Math.cos(rad(s.pitch)), S = Math.sin(rad(s.pitch)); return ([x, y, z]) => { const a = x * c + y * n, b = y * c - x * n; return [a, -(b * S + z * C), z * S - b * C]; }; };
const at3 = (s, p) => { const v = view(s)(p); return [v[0] * K, v[1] * K]; };

// ---- the metal: a crystal three layers high, cut the way platinum grows. x to the right, y away, z up
const ledge = (j) => range(6, (i) => ({ u: polar(1, rad(30 + 60 * i)), far: N * ROW + j * (i % 2 ? HOLE : HOLE / 2) }));
const inside = (p, j, pad = 1) => ledge(j).every(({ u, far }) => p[0] * u[0] + p[1] * u[1] <= far + pad);
const METAL = range(3).flatMap((j) => range(23 * 23, (n) => { const b = (n % 23) - 11, a = Math.floor(n / 23) - 11; return { j, p: [a * A + (b * A) / 2, b * ROW + j * HOLE, -j * DROP] }; }).filter(({ p }) => inside(p, j) && (j === 0 || ledge(j).some(({ u, far }) => p[0] * u[0] + p[1] * u[1] > far - ROW * 1.02))));
/** Places where one oxygen pair can land and two carbon monoxides can join it. Side by side they make the 2 by 2 pattern seen on real platinum. */
const UNITS = [[182, 0], [-364, -1], [364, 1], [-546, 0], [0, 2], [364, -1], [0, -2], [-364, 1]].map(([x, r]) => [x, r * 2 * ROW]);

/** One round of the work: an oxygen pair, then two carbon monoxides, then two carbon dioxides. */
function unit(put, bonds, [X, Y], o, t, seed) {
  const tr = (i) => 5 * wobble(t * 2.2, seed * 7 + i);
  const d = lerp(DO / 2, A, o.split), hop = 26 * Math.sin(Math.PI * o.split), D = [0.866, 0.5], ox = [];
  [-1, 1].forEach((v, i) => {
    const co = o.co[i], join = o.join[i], up = o.go[i], away = v * up * (o.drift ? 0.05 : 0.16) + up * (o.drift ?? 0), P = [X + o.pair[0] + v * (d + 62 * join) + tr(i), Y + o.pair[1] + tr(i + 2), o.pair[2] + hop + 70 * join + up], w = [X + (i ? 2 * A : 0) + (o.waits ?? 0), Y + (o.y ?? 0)];
    const O = put("O", [P[0] + away, P[1], P[2]]); ox.push(O);
    if (co <= 0.001) return;
    const far = o.from?.[i], fall = 1 - co, C0 = far ? far.c : [w[0] - (o.drift ? 2900 : 1500) * fall * (i ? 1 : 1.25), w[1], UP + 5200 * fall], C1 = [P[0] + D[0] * DC, P[1] + D[1] * DC, P[2] + 14];
    const lean = far ? far.lean : 0.9 * fall * (i ? 1 : -1) + 0.05 * wobble(t * 1.8, seed * 5 + i), tilt = lerp(lean, Math.PI / 2, phase(join, 0.1, 1)), len = lerp(DM, DC, join), C = [0, 1, 2].map((k) => lerp(C0[k], C1[k], phase(join, 0, 0.9)));
    const e = join > 0.001 ? D : [1, 0], c = put("C", [C[0] + away, C[1], C[2]]), q = put("O", [C[0] + away + Math.sin(tilt) * e[0] * len, C[1] + Math.sin(tilt) * e[1] * len, C[2] + Math.cos(tilt) * len]);
    bonds.push([c, q], [O, c]);
  });
  bonds.push(ox);
}
/** The story of the pair that the page follows. */
const MEET = 2060, HITO = -168, HITC = 192, YO = 2 * ROW; // YO: they land toward the far side of the speck, so that a close look still has open ground above it
const high = (s) => MEET * Math.exp(4.78 * 0.65 * s.out); // while we back off, the two in the air stay in the middle of the view
function story(s) {
  const a = s.o2, M = high(s), hitO = [HITO, -HOLE, M], hitC = [HITC, -HOLE, M], p3 = (A3, B3, u) => A3.map((v, i) => lerp(v, B3[i], u));
  const O0 = [-3600, -HOLE, M + 900], O1 = [-400, -HOLE, M + 330], O2 = [0, YO - HOLE, ON];
  const pair = a <= 0.6 ? p3(O0, hitO, a / 0.6) : a <= 1 ? p3(hitO, O1, (a - 0.6) / 0.4) : p3(O1, O2, phase(a, 1, 1.84));
  const b = s.co, C0 = [3700, -HOLE, M - 700], C1 = [415, -HOLE, M + 260], c = b <= 0.6 ? p3(C0, hitC, b / 0.6) : b <= 1 ? p3(hitC, C1, (b - 0.6) / 0.4) : p3(C1, [2 * A, YO, UP], phase(b, 1.0, 1.9));
  // while the oxygen comes down, the carbon monoxide waits above the page
  const wait = b > 1 ? phase(s.o2, 1, 1.6) * (1 - phase(b, 1.05, 1.9)) : 0, cc = p3(c, [2 * A + 1300, YO, 4200], wait), turn = b < 0.6 ? -1.9 : b <= 1 ? lerp(-1.9, 1.1, (b - 0.6) / 0.4) : lerp(1.1, 0, phase(b, 1.2, 1.9));
  const second = phase(b, 1.15, 2), lift = [980 * phase(s.go, 0, 1) + 5200 * phase(s.go, 1, 1.7), 470 * phase(s.go, 0.15, 1) + 5200 * phase(s.go, 1.1, 2)];
  return { pair, y: YO, split: phase(s.split, 0.82, 1) * (a > 1.75 ? 1 : 0), co: [second, 1], from: [null, b > 0 ? { c: cc, lean: turn } : { c: [9e4, 0, 0], lean: 0 }], join: [phase(s.join, 0, 0.6), phase(s.join, 0.35, 1)], go: lift };
}
/** Dots for the way they came and the way they bounced, and an empty outline where the two of them hit. */
function trails(g, look, s, k) {
  const on = phase(s.o2, 0.62, 0.9) * (1 - phase(s.o2, 1.02, 1.25)), M = high(s); if (on < 0.01) return;
  const v3 = view(s), P = (p) => { const v = v3(p); return [v[0] * k, v[1] * k]; }, leg = (a, b, lo, hi) => range(30, (i) => i * 105).forEach((d) => { const v = b.map((q, i) => q - a[i]), L = Math.hypot(...v), u = d / L; if (d > lo && u < hi) g.circle(P(a.map((q, i) => q + v[i] * u)), 11 * k, { fill: look.oxygen, alpha: on }); });
    const hO = [HITO, -HOLE, M], hC = [HITC, -HOLE, M]; leg(hO, [-3600, -HOLE, M + 900], 60, 0.9); leg(hC, [3700, -HOLE, M - 700], 60, 0.9);
  for (const [a, b] of [[[HITO - DO / 2, 0, 100], [HITO + DO / 2, 0, 100]], [[HITC, 0, 112], [HITC + Math.sin(-1.9) * DM, Math.cos(-1.9) * DM, 100]]].map((m) => m.map(([x, z, r]) => [P([x, -HOLE, M + z]), r * k]))) g.poly(both(...a, ...b), { fill: mix(look.ground, look.cream, 0.55), stroke: look.oxygen, width: 1.8, alpha: on });
}
/** The outline around two circles that run into each other. */
const both = (a, r, b, q) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.atan2(b[1] - a[1], b[0] - a[0]), u = Math.acos((d * d + r * r - q * q) / (2 * d * r)), v = Math.acos((d * d + q * q - r * r) / (2 * d * q)); return [...range(33, (i) => polar(r, w + u + (i / 32) * (TAU - 2 * u), a)), ...range(33, (i) => polar(q, w + Math.PI + v + (i / 32) * (TAU - 2 * v), b))]; };
/** The rest of the exhaust, mostly nitrogen, streaming past behind the two we watch. */
const GAS = range(22, (i) => ({ name: ["nitrogen", "nitrogen", "nitrogen", "water", "nitrogen", "carbonDioxide", "nitrogen"][i % 7], near: i % 2, x: hash(i, 61) * 260, y: ((i * 0.618034) % 1) * 104 - 80, v: 7 + 5 * hash(i, 63) }));
function crowd(g, look, s, k, t) {
  const z = k / K, gone = 260 * phase(s.o2, 1.05, 1.6) + 150 * (1 - phase(s.o2 + s.out, 0, 0.5)), v = view(s)([0, -HOLE, high(s)]); if (gone > 250) return;
  for (const near of [0, 1]) GAS.forEach((m, i) => { if (m.near === near) molecule(g, look, m.name, { at: [v[0] * k + (mod(m.x + t * m.v, 260) - 130) * z, v[1] * k + (m.y - gone) * z], k: k * (near ? 0.5 : 0.36), turn: tumble(i, t, 0.8, 44), quiet: 1, mid: true }); });
}
/** The pair in the reader's hand. Close to the metal it snaps to the nearest place where it can come apart. */
const ground = (x) => lerp(0, FLOOR + ON * 0 - R * 0 + (100 - ON), phase(x, 930, 1330));
function held(s) { const near = phase(300 - s.hz, 0, 300), on = 1 - phase(s.hx, 760, 930), k = near * on, snap = Math.max(-3, Math.min(3, Math.round(s.hx / A))) * A; return { x: lerp(s.hx, snap, k), z: ON + s.hz + ground(s.hx), split: phase(260 - s.hz, 0, 250) * on }; }

/** The channel that the speck lies in and, from far enough away, the whole ceramic block in its steel can. z: 1 up close, 0.01 from outside. */
function channel(g, look, s, k, out) {
  const S = Math.sin(rad(s.pitch)), C = Math.cos(rad(s.pitch)), Y = (y) => -(y * S + FLOOR * C) * k, near = Y(-NEAR), far = Y(FAR), [x0, y0, x1, y1] = g.env.view, cer = look.wax, o = { stroke: look.edge, width: 1.5 };
  const P = STEP * k, W = CELL * k, R0 = 8.62 * P, dx = SKEW * k, dy = far - near, c0 = [0, near - W / 2], can = R0 * 1.075, clear = 1 - phase(out, 0, 0.3);
  if (out > 0.2) body(g, look, c0, can, R0, o);
  else g.rect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10, { fill: shade(cer, 0.22) });
  // channels. Through each you see its floor, one side wall, and daylight at the far end
  const cells = range(19 * 19, (i) => [(i % 19) - 9, Math.floor(i / 19) - 9]).map(([i, j]) => [i * P - W / 2, near - W + j * P]).filter(([x, y]) => x < x1 && x + W > x0 && y < y1 && y + W > y0); if (!cells.length) return;
  const q = (f) => cells.map(([x, y]) => f(x, y, x + W, y + W)), draw = () => {
    g.poly(q((x, y, X, Y) => [[x, y], [X, y], [X, Y], [x, Y]]), { fill: look.ground });
    g.poly(q((x, y, X, Y) => [[x, y], [x + dx, y], [x + dx, Y + dy], [x, Y]]), { fill: shade(cer, -0.2) }).poly(q((x, y, X, Y) => [[x, Y], [x + dx, Y + dy], [X, Y + dy], [X, Y]]), { fill: cer });
    g.line(q((x, y, X, Y) => [[x + dx, y], [x + dx, Y + dy], [X, Y + dy]]), { stroke: look.edge, width: lerp(0.7, 1.2, clear), alpha: 0.75 }).line(q((x, y, X, Y) => [[x, Y], [x + dx, Y + dy]]), { stroke: look.edge, width: 0.8, alpha: 0.7 });
    g.poly(q((x, y, X, Y) => [[x, y], [X, y], [X, Y], [x, Y]]), { stroke: look.edge, width: 1 });
  };
  if (out > 0.2) g.with({ clip: range(90, (i) => polar(R0, (i / 90) * TAU, c0)) }, draw); else draw();
  // the rough skin of the ceramic
  if (clear > 0.02) for (let i = 0; i < 260; i++) { const y = lerp(-NEAR, FAR * 0.95, hash(i, 2)), p = [lerp(-4300, 4300, hash(i, 1)) * k, Y(y)]; if (p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1) g.ellipse(p, 1 + 2.6 * hash(i, 3), (1 + 2 * hash(i, 4)) * S * 0.6, { fill: shade(cer, hash(i, 5) > 0.5 ? 0.5 : -0.14), alpha: 0.75 * clear }); }
}
/** The steel can around the block. It runs away from us and narrows to the pipe. */
function body(g, look, c0, can, R0, o) {
  const st = look.iron, back = [0.8 * can, -0.86 * can], dir = Math.atan2(back[1], back[0]), side = (v, r) => polar(r, dir + (v * Math.PI) / 2), at = (u) => add(c0, back, u);
  const steel = (r, k = 0) => g.linear(add(c0, side(-1, r)), add(c0, side(1, r)), [[0, shade(st, -0.05 + k)], [0.14, shade(st, 0.72 + k)], [0.3, shade(st, 0.36 + k)], [0.62, shade(st, 0.02 + k)], [1, shade(st, -0.42 + k)]]);
  const hull = (u0, r0, u1, r1) => [add(at(u0), side(-1, r0)), add(at(u1), side(-1, r1)), ...range(49, (i) => polar(r1, dir - Math.PI / 2 + (i / 48) * Math.PI, at(u1))), add(at(u1), side(1, r1)), add(at(u0), side(1, r0))];
  g.poly(hull(1.5, can * 0.3, 5, can * 0.3), { fill: steel(can * 0.3), ...o }).poly(hull(0.95, can, 1.7, can * 0.32), { fill: steel(can, -0.08), ...o }).poly(hull(0, can, 1, can), { fill: steel(can), ...o });
  for (const u of [0.3, 0.42, 0.8]) g.line(range(41, (i) => polar(can, dir - Math.PI / 2 + (i / 40) * Math.PI, at(u))), { stroke: look.edge, thick: can * 0.008 }).line(range(41, (i) => polar(can, dir - Math.PI / 2 + (i / 40) * Math.PI, add(at(u), [-can * 0.0045, can * 0.0045]))), { stroke: shade(st, 0.65), thick: can * 0.004, alpha: 0.6 });
  g.circle(c0, can, { fill: g.linear(add(c0, [-can, -can]), add(c0, [can, can]), [[0, shade(st, 0.7)], [0.5, shade(st, 0.3)], [1, shade(st, -0.2)]]), ...o });
  // the gray mat of fiber that holds the brittle block and gives when the steel swells with heat
  const mat = mix(look.cream, look.iron, 0.3); g.circle(c0, can * 0.978, { fill: mat, stroke: look.edge, width: 1 }).line(range(150, (i) => { const a = (i / 150) * TAU + 0.02 * hash(i, 12); return [polar(R0 * (1.018 + 0.012 * hash(i, 13)), a, c0), polar(R0 * (1.032 + 0.012 * hash(i, 14)), a + 0.012 * (hash(i, 15) - 0.5) * 4, c0)]; }), { stroke: shade(mat, -0.3), thick: R0 * 0.003, alpha: 0.8 }).circle(c0, R0 * 1.012, { fill: shade(look.wax, 0.22), ...o });
}
