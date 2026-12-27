// The Mechanics page: one push of the hand, followed through a machine until it opens a lock.
// Every red band has the same area, force times distance, until friction takes its share. All of them are computed from LONG, SHORT and the tooth counts.
import { space } from "../../engine/solid.mjs";
import { P, clamp, gear, lerp, mesh, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { LOCK, M, PUSH, VIEW, beam, bearing, bolt, boulder, cog, floor, hand, hose, lock, onBeam, pitch, pivot, push, pushAround, pushOn, rack, ropeLine, shaft, spot, stand, wheel, wound } from "./parts.mjs";

// ---- The machine
const LONG = 640, SHORT = 160, SWING = 0.525, START = rad(19), WORK = PUSH * LONG * SWING; // the hand pushes with PUSH, over LONG * SWING
const FALL = SHORT * SWING, HEAVY = WORK / FALL;                                          // the boulder: four times the force, a quarter of the way
const T1 = 12, T2 = 48, R1 = pitch(T1), R2 = pitch(T2), DIR = rad(50);                     // small wheel on the post, big wheel behind it, small wheel on the last shaft, on a one-way hub like a bicycle's: the gears can stop while the shaft runs on
const POST = 280, C1 = [POST - R1, 0, -470], C2 = spot(C1, R1 + R2, DIR), TURN = FALL / R1, SPIN = TURN * (T2 / T1), TORQUE = WORK / SPIN;
const FW = 290, SR = 24, REST = Math.PI / 2;                                               // flywheel, shaft, and what friction leaves: a quarter turn
const BALLS = 540, ROPE = 1060, SHOULDER = 1820, BOLT = SHOULDER + 330, ARM = 56, FLOOR = 190, on = (y, dz = 0, dx = 0) => [C2[0] + dx, y, C2[2] + dz];

// ---- The view: it stands still for the lever and the gears, then walks around the flywheel until its shaft lies across the page
const flat = { look: { ink: "#000", edge: "#000" } }, HUB = space(flat, VIEW).p(on(-85));
const yawAt = (u) => (u < 6 ? lerp(VIEW.yaw, -40, phase(u, 5.05, 6)) : lerp(-40, -66, phase(u, 6, 7)));
const look3 = (g, u) => { const yaw = yawAt(u), q = space(flat, { ...VIEW, yaw }).p(on(-85)); return space(g, { ...VIEW, yaw, at: [HUB[0] - q[0], HUB[1] - q[1]] }); };
/** A frame w wide and h high around a point in space, as seen at u. */
const frame = (u, p, w, h, dx = 0, dy = 0) => { const c = look3(flat, u).p(p); return [c[0] - w / 2 + dx, c[1] - h / 2 + dy, w, h]; };

export default {
  flow: true, live: true, still: 0.6,
  ask: "A machine never gives back more work than you put in. It can let you push less, as long as you push farther.",
  opening: { u: 0 }, frame: frame(0, [-120, 0, 60], 1100, 640), tall: frame(0, [-60, 0, 60], 900, 900),
  title: { set: { u: 0 }, frame: frame(0, [-60, 0, 70], 860, 560), tall: frame(0, [-135, 0, -300], 1090, 760, 0, -190) }, cover: 0, thumb: 5,
  stops: [
    { stop: "Trading force for distance", say: "The hand pushes the long end a long way. The short end moves a quarter as far, and pushes four times as hard.", go: 0, set: { u: 1 }, frame: frame(1, [-165, 0, 60], 1150, 700, 0, 78), tall: frame(1, [-140, 0, -300], 1090, 1400, 0, -110), at: "bl" },
    { say: "Red is the push. Its width is how hard, its length is how far. Cut the long thin strip in four, lay the pieces side by side, and they fit the short wide one exactly.", set: { u: 2 }, frame: frame(2, [150, 0, 40], 480, 470), tall: frame(2, [150, 0, 20], 440, 520), at: "r" },
    { stop: "Passing motion along", say: "Let go, and the boulder sinks back. Its toothed post turns a small wheel fixed to a big one, and the big one spins the heavy wheel in front four times as fast.", go: 1, set: { u: 3 }, frame: frame(3, [320, 0, -540], 760, 860), tall: frame(3, [300, 0, -560], 700, 960, 0, -40), at: "l" },
    { say: "A tooth can't slip. It has to move exactly as far as the tooth that pushes it, so here painted teeth always meet painted teeth.", set: { u: 4 }, frame: frame(4, [330, 0, -440], 371, 320), tall: frame(4, [300, 0, -430], 312, 330), at: "r" },
    { stop: "Storing motion", say: "The boulder has landed and the gears have stopped. The heavy wheel still holds the push, as motion, so it runs on, like the back wheel of a bicycle when you stop pedaling.", go: 2, set: { u: 5 }, frame: frame(5, on(-85), 640, 640), tall: frame(5, on(-85), 540, 740, -25, -85), at: "l" },
    { stop: "Friction", say: "Anything that rubs turns motion into heat. Here steel balls roll between the shaft and its holder, so almost nothing is lost.", go: 3, set: { u: 6 }, frame: frame(6, on(BALLS - 60), 380, 330, 30, 4), tall: frame(6, on(BALLS - 30), 300, 380), at: "r" },
    { say: "Rubbing can help, too. Three turns of rope and a light pull slow the heavy wheel to a crawl. The missing red has become heat.", set: { u: 7 }, frame: frame(7, on(ROPE, 60), 900, 478, -170, 0), tall: frame(7, on(ROPE, 40), 390, 560, 40, -45), tallRoom: [0, 0.16, 1, 0.985], at: "tl" },
    { stop: "Locks", say: "A lock is built to stop a push. Loose pins stand across the edge of the round plug, and it can't turn.", go: 4, set: { u: 8 }, frame: frame(8, on(SHOULDER - 5, 45), 790, 420), tall: frame(8, on(SHOULDER + 58, 40), 400, 560, 0, -170), at: "bl" },
    { say: "The right key lifts each pin until the gap between its two parts sits exactly at that edge.", set: { u: 9 }, frame: frame(9, on(SHOULDER + 95, 25), 400, 190), tall: frame(9, on(SHOULDER + 82, 80), 310, 430, 0, -120), tallRoom: [0, 0.05, 1, 0.84], at: "br" },
    { say: "Now nothing is in the way. The last of the push turns the plug a quarter of the way around and pulls the bolt.", set: { u: 10 }, frame: frame(10, on(SHOULDER + 125, 55), 690, 370), tall: frame(10, on(SHOULDER + 130, 150), 500, 740, 60, -240), tallRoom: [0, 0, 1, 0.84], at: "bl" },
  ],
  draw(g, s, env) {
    const { look, t, view } = env, u = s.u;
    const down = lerp(0.7, 1, smooth(part(u, 0, 0.85))), sink = lerp(0, 0.72, phase(u, 2.2, 3)) + 0.28 * phase(u, 3.1, 3.95), tilt = START - SWING * (down - sink), fallen = FALL * sink;
    const run = -1.5 * t, spin = SPIN * sink, turned = REST * phase(u, 9.15, 9.95);
    if (u > 4.9) line(g, look, u, run, turned, view);

    // ---- the wheels: the big ones first, because they stand behind
    if (u < 6.6) {
      const w = look3(g, u), ang = TURN * sink, free = phase(u, 3.95, 4.3), at = on(-120), rb = FW - 32;
      cog(w, look, { at: [C1[0], 30, C1[2]], teeth: T2, angle: ang, layer: -3 });
      if (sink > 0.04) pushOn(w, look, [C1[0], 29, C1[2]], { at: [0, 0], r: 225, a0: -2.65, a1: -2.65 + ang, width: (TORQUE * T2) / T1 / 225, layer: -2.8 });
      cog(w, look, { at: on(30), teeth: T1, angle: mesh(ang, T2, T1, DIR), spokes: 0, layer: -3 });
      rack(w, look, { x: POST, z: [-700, -125], tooth: C1[2] - fallen, layer: -2 }); painted(w, look, [-700, -125], C1[2] - fallen, -1.95);
      if (sink > 0.04) pushOn(w, look, [POST + 48 + HEAVY / 2, -17, -300], { from: [0, 0], to: [0, fallen], width: HEAVY, layer: -1.9 });
      cog(w, look, { at: [C1[0], -16, C1[2]], teeth: T1, angle: ang, spokes: 0, bore: 20, layer: -1 });
      w.decal([C1[0], -16.2, C1[2]], [1, 0, 0], [0, 0, -1], () => { const c = gear(T1, M, { phase: ang }); for (const k of [0, 3, 6, 9]) g.poly(c.slice(10 * k, 10 * k + 10), { fill: look.cream, stroke: look.edge, width: 1.1 }); }, { layer: -0.94 });
      for (const [angle, al] of [[-spin, clamp(2 - 2 * free)], [run, clamp(2 * free)]]) if (al > 0.01) { wheel(w, look, { at, r: FW, angle, depth: 70, layer: 1, alpha: al < 1 ? al : undefined }); pushOn(w, look, [at[0], -121, at[2]], { at: [0, 0], r: rb, a0: 0.9 + spin + angle, a1: 0.9 + angle, width: TORQUE / rb, alpha: al, layer: 1.5 }); }
      w.done();
    }
    if (u < 4.9) lever(g, look, u, { tilt, fallen, a: START - SWING * down });
  },
};

/** Every third tooth of the post is painted, and so is every third tooth of the small wheel: the paint always meets. gap: the height of the gap that began at the wheel's middle. */
function painted(w, look, [z0, z1], gap, layer) {
  const step = Math.PI * M;
  w.decal([POST, -16.2, 0], [1, 0, 0], [0, 0, -1], () => { for (let j = Math.ceil((z0 - gap) / step / 3); gap + (3 * j + 1) * step <= z1; j++) w.g.poly([[-1.15, 0.31], [0, 0.245], [0.95, 0.115], [0.95, -0.115], [0, -0.245], [-1.15, -0.31]].map(([h, f]) => [-h * M, -(gap + (3 * j + 0.5 + f) * step)]), { fill: look.cream, stroke: look.edge, width: 1.1 }); }, { layer });
}

/** The lever, the boulder and its toothed post. */
function lever(g, look, u, { tilt, fallen, a }) {
  const w = look3(g, u), O = { at: [0, 0, 0], tilt }, left = 1 - fallen / FALL, base = onBeam(O, SHORT, 22), tray = base[2] + 20;
  floor(w, look, { x: [-190, 430], y: [-120, 120], z: -112, layer: 0 });
  w.face([[POST - 16, -22, -111.5], [POST + 50, -22, -111.5], [POST + 50, 22, -111.5], [POST - 16, 22, -111.5]], { color: shade(look.wood, -0.7), flat: true, layer: 0.1 });
  w.paint([170, 0, -111], () => g.shadow(w.p([175, 0, -111]), 190, 30, 0.4), { layer: 0.05 });
  rack(w, look, { x: POST, z: [-112, tray], tooth: C1[2] - fallen, layer: 1 }); painted(w, look, [-112, tray], C1[2] - fallen, 1.05);
  pivot(w, look, { h: 112, layer: 3 }); beam(w, look, { at: O.at, left: 690, right: 226, tilt, layer: 3 });
  w.cylinder({ at: [base[0], -36, base[2] + 10], axis: "y", r: 10, h: 72, n: 28, color: look.steel, layer: 4 }).box({ at: [180, 0, tray], size: [292, 200, 12], color: look.iron, layer: 4.2 });
  boulder(w, look, { at: [160, 0, tray + 12], size: [350, 270, 290], layer: 5 });
  if (left > 0.004) { // the two ends sweep the same angle, so the two bands have the same area. When the boulder sinks, it gives its band back
    if (u < 2) pushOn(w, look, [0, -33, 0], { from: [SHORT, SHORT * Math.sin(START) + 26], to: [SHORT, SHORT * Math.sin(START) + 26 - SHORT * (START - a)], width: HEAVY, layer: 3.6 });
    if (u < 1.05) pushOn(w, look, [0, -33, 0], { at: [0, 0], r: LONG, a0: Math.PI + START, a1: Math.PI + a, width: PUSH, layer: 6 });
    else w.decal([0, -33, 0], [1, 0, 0], [0, 0, -1], () => strips(g, look, phase(u, 1.1, 1.9), left), { layer: u < 2 ? 6 : 3.6 });
  }
  w.done();
  if (u < 2.5) hand(g, look, { at: P(w.p(onBeam(O, -585, 22, -26)), w.p([-1000, 0, 620]), phase(u, 2.05, 2.5)), rot: tilt, sleeve: 1700, flip: true });
}

/** The hand's strip, cut in four. As k goes from 0 to 1 the pieces fly across and make up the short wide band. Every piece keeps its size: PUSH wide, FALL long. left: how much of the finished band the boulder has not given back yet. */
function strips(g, look, k, left) {
  const tip = PUSH * 0.34, wide = Math.min(HEAVY * 0.34, FALL * 0.5), top = SHORT * Math.sin(START) + 26, h = PUSH / 2, small = (x) => tip * (1 - Math.abs(x) / h);
  range(4, (i) => {
    const q = phase(k, i * 0.12, 0.64 + i * 0.12), a = Math.PI + START - ((i + 0.5) * SWING) / 4, c = i - 1.5, big = (x) => wide * (1 - Math.abs(x + c * PUSH) / (HEAVY / 2)) - wide * (1 - Math.abs(c * PUSH) / (HEAVY / 2));
    const xs = [-h, 0, h], f = (x) => lerp(small(x) - tip / 2, big(x), q), shape = [...xs.map((x) => [x, FALL / 2 - f(x)]), ...xs.toReversed().map((x) => [x, FALL / 2 - FALL * left - f(x)])];
    const from = [LONG * Math.cos(a), LONG * Math.sin(a)], to = [SHORT + c * PUSH, top - FALL / 2 - wide * (1 - Math.abs(c * PUSH) / (HEAVY / 2)) + wide], mid = Math.sin(q * Math.PI);
    g.with({ at: [lerp(from[0], to[0], q), lerp(from[1], to[1], q) + 90 * mid], rot: lerp(a + Math.PI, 0, q) }, () => g.poly(shape, { fill: look.push, stroke: look.edge, width: 1.3 }));
  });
}

/** Everything on the last shaft, from the bearing to the bolt. It is painted from the far end toward us. */
function line(g, look, u, run, turned, view) {
  const w = look3(g, u), show = phase(u, 5.02, 5.2), out = lerp(225, 0, phase(u, 8.15, 9)), end = SHOULDER - out - 20, near = (y, r) => { const x = w.p(on(y))[0]; return x > view[0] - r && x < view[2] + r; };
  // where the push is on the shaft, how it spins there, and how much of it is left
  const y = lerp(180, 330, phase(u, 5.2, 6)) + (ROPE - 190 - 330) * phase(u, 6.1, 6.9) + (end - 98 - ROPE + 190) * phase(u, 7.1, 7.75), left = lerp(SPIN, REST, phase(u, 6.75, 7.05)), W = TORQUE / SR;
  const ry = ROPE + 1100 * (1 - phase(u, 6, 6.6)); // the rope, its hook and the hand come in along the shaft, from off the page
  const slow = phase(u, 6.5, 6.75), hold = phase(u, 7.2, 7.5), spins = [[run, 1 - slow], [run / 8, slow * (1 - hold)], [-0.1 - turned, hold]];
  g.with({ alpha: show }, () => {
    if (u > 6.2 && near(SHOULDER, 480)) lockset(w, look, u, out, turned);
    const cut = (a, b, layer) => shaft(w, look, { at: on(a), r: SR, length: b - a, layer });
    if (u < 7.4 && near(BALLS, 200)) {
      floor(w, look, { x: [C2[0] - 180, C2[0] + 180], y: [BALLS - 70, BALLS + 130], z: C2[2] - FLOOR, layer: -9.9, planks: 2 });
      stand(w, look, { at: on(BALLS), h: FLOOR, layer: -8 }); bearing(w, look, { at: on(BALLS + 4), turn: run, layer: -7 }); cut(62, BALLS + 5, -6);
    }
    cut(u < 7.4 ? BALLS + 40 : ROPE - 700, end, -9);
    if (u > 6 && u < 8 && near(ry, 300)) {
      const r = SR + 8, y1 = ry + 3 * 2.15 * 8; floor(w, look, { x: [C2[0] - 110, C2[0] + 130], y: [ry - 110, ry + 110], z: C2[2] - FLOOR, layer: -9.9, planks: 2 });
      hose(w, look, range(25, (i) => { const a = lerp(-0.4, Math.PI + 0.4, i / 24); return [C2[0] + r, ry + 17 * Math.cos(a), C2[2] - FLOOR + 8 + 17 * Math.sin(a)]; }), { r: 4.5, color: look.steel, layer: -9.6 });
      const c = w.p(on(ry + 26)), hot = phase(u, 6.75, 7) * (1 - phase(u, 7.3, 7.6)); if (hot > 0) w.paint(on(ry), () => g.circle(c, 105, { fill: g.radial(c, 105, [[0, alpha(look.push, 0.6 * hot)], [1, alpha(look.push, 0)]]) }), { layer: -9.5 });
      wound(w, look, { at: on(ry), r: SR, turns: -3, a0: 0, layer: -9, tails: [ropeLine([C2[0] + r, ry, C2[2] - FLOOR + 14], [C2[0] + r, ry, C2[2] - 6]), ropeLine([C2[0] + r, y1, C2[2] + 6], [C2[0] + r, y1, C2[2] + 900])] }); // the rope runs up off the page
    }
    for (const [a, al] of spins) if (al > 0.01) pushAround(w, look, { at: on(y), r: SR + 0.6, width: W, a0: a + left / 2, a1: a - left / 2, alpha: al, layer: y < BALLS ? -5.9 : -8.9 });
    if (left < SPIN && hold < 1) pushAround(w, look, { at: on(y), r: SR + 0.4, width: W, a0: spins[1][0] - left / 2 + SPIN, a1: spins[1][0] - left / 2, color: mix(look.steel, look.push, 0.22), alpha: spins[1][1], layer: -8.95 });
    w.done();
    if (u > 6 && u < 8) hand(g, look, { at: w.p([C2[0] + SR + 8, ry + 52, C2[2] + 210 + 1000 * phase(u, 7.06, 7.6)]), pose: "grip", rot: -0.1, sleeve: 1700 });
  });
}

/** The lock, cut open along its length, with the bolt it moves. */
function lockset(w, look, u, out, turned) {
  const x = C2[0], z = C2[2] + LOCK.axis, long = LOCK.first + 4 * LOCK.gap + 58, { g } = w, pin = ARM * Math.cos(turned);
  w.box({ at: [x - 48, SHOULDER + long / 2, z - 122], size: [96, long, 268], color: look.iron, layer: -13 });
  w.box({ at: [x - 48, BOLT, z + 120], size: [96, 190, 1100], color: shade(look.wood, -0.1), layer: -13 });
  shaft(w, look, { at: on(SHOULDER + long), r: 15, length: BOLT - SHOULDER - long - 30, layer: -12.6 });
  w.decal([x, SHOULDER, z], [0, 1, 0], [0, 0, -1], () => {
    const b = BOLT - SHOULDER, c = LOCK.axis, block = [[b - 95, -1220], [b + 95, -1220], [b + 95, -120], [b - 95, -120]];
    g.poly(block, { fill: look.wood, stroke: look.edge, width: 1.4 }).hatch(block, { gap: 10, stroke: shade(look.wood, -0.4), width: 1, alpha: 0.6 }).rect(b - 31, -190, 62, 70.6, { fill: shade(look.wood, -0.75), stroke: look.edge, width: 1.1 });
    bolt(g, look, { at: [b, c - pin], up: 132 });
    g.poly([[b - 40, c - 17], [b + 6, c - pin - 9], [b + 6, c - pin + 9], [b - 40, c + 17]], { fill: look.iron, stroke: look.edge, width: 1.3 }).circle([b, c - pin], 11, { fill: look.steel, stroke: look.edge, width: 1.3 });
    if (turned > 0.01) push(g, look, { from: [b + 78, c - ARM], to: [b + 78, c - pin], width: (TORQUE * REST) / ARM });
    lock(g, look, { out, turn: turned, line: phase(u, 8.6, 9), bow: null });
  }, { layer: -12 });
  w.cylinder({ at: on(SHOULDER - out - 52), axis: "y", r: 34, h: 38, n: 48, color: look.iron, layer: -8.8 });
}
