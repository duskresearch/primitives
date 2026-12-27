// The Wheels page: one wheel with a painted mark rolls down a road, and a small car is built around it, from the tire back to the
// engine. Every shaft and gear carries a stripe of the same paint, so the reader can follow the turning from one to the next.
// The page ends where it started, at that wheel, when the brakes stop it.
// Everything stands in one space, in millimeters, and the car stays put while the road slides by. The camera looks at a point
// (fx, fy, fz), and every frame is measured from there. See parts.mjs for the axes.
import { add3, space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, range, smooth, smoother } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ackermann, bike, brake, bump, CAR, carBody, clutch, differential, engine, gearbox, glass, halfShaft, handprint, hill, KIND, knuckle, near, print, rise, steering, suspension, train, wheel, wheelShadow } from "./parts.mjs";

const HUB = [0, CAR.half, CAR.axle], ROLL = KIND.car.roll, LAP = TAU * ROLL, RATE = 0.5; // the wheel turns half a radian a second by itself, and more as you scroll
const MID = [0, -58, CAR.axle], CRANK = [CAR.crank[0], 0, CAR.axle + CAR.crank[2]], PLATE = -150, wrap = (v, n) => v - n * Math.round(v / n), left = (d) => [0, -d, 0];

const EVERY = 2000, FIRST = 1490; // a bump comes by every EVERY millimeters of road
// ---- Braking, in slow motion: roll, squeeze, stand still, set off again. LAG is how far the wheel falls behind one that never braked.
const CYCLE = 9, clock = (t) => (((t - 3.7) % CYCLE) + CYCLE) % CYCLE, speedAt = (q) => (q < 3 ? 1 : q < 5 ? 1 - smooth((q - 3) / 2) : q < 7 ? 0 : smooth((q - 7) / 2));
const LAG = (() => { const a = [0]; for (let i = 0; i < 180; i++) a.push(a[i] + speedAt((i + 0.5) / 20) / 20); const mean = a.at(-1) / CYCLE; return { mean, at: (t) => { const q = clock(t) * 20, i = Math.floor(q); return lerp(a[i], a[Math.min(180, i + 1)], q - i) - mean * (q / 20); } }; })();
const braking = (t) => { const q = clock(t); return { squeeze: smooth((q - 2.8) / 0.4) * (1 - smooth((q - 6.6) / 0.4)), heat: smooth((q - 3) / 1.8) * (1 - smooth((q - 5.2) / 3.4)) }; };
/** The angle of the painted wheel. */
export const turnOf = (s, t) => s.roll + RATE * t + s.brake * (RATE / LAG.mean) * LAG.at(t);

function scene(g, from, env) {
  const s = { ...from, night: smooth(clamp((from.night - 0.28) / 0.44)) }; // night falls and lifts while no words are on the page
  const { look, t } = env, dive = s.bike > 0 ? 1 - smooth(s.bike) : smooth((s.away - 0.3) / 0.7), view = { yaw: s.yaw, pitch: s.pitch + (env.tall ? 20 * smooth(s.bike) : 0) }, S = space(g, view), o = S.p([lerp(s.fx, 0, dive), lerp(s.fy, 624, dive), lerp(s.fz, CAR.axle, dive)]);
  const make = (x = 0) => { const e = S.p([x, 0, 0]); return space(g, { ...view, at: [e[0] - o[0], e[1] - o[1]] }); }; // x: how far ahead of its place all of it stands
  const [X0, Y0, X1, Y1] = env.view, seen = (w, p, r) => { const q = w.p(p); return q[0] + r > X0 && q[0] - r < X1 && q[1] + r > Y0 && q[1] - r < Y1; }; // what is off the page is not drawn
  // ---- how far everything has turned. u is the wheel that carries the mark
  const u = turnOf(s, t), stop = braking(t), squeeze = s.brake * stop.squeeze, heat = s.brake * stop.heat;
  const ring = u + s.share * 1.5 * Math.sin(0.5 * t), right = 2 * ring - u, T = train({ ring, gear: 1 }), motor = T.input + s.part * 2.2 * Math.sin(0.4 * t);
  const xb = wrap(FIRST - u * ROLL, EVERY) + 3400 * (1 - smoother(s.bump)), bumps = s.bump > 0 ? [-1, 0, 1].map((k) => xb + k * EVERY) : [], lift = Math.max(0, ...bumps.map(rise)), hub = add3(HUB, [0, 0, lift]);
  const bend = s.steer * (0.96 + 0.04 * Math.sin(0.5 * t)), A = bend > 0.01 ? ackermann(-3000 / bend) : { left: 0, right: 0 }, L = knuckle(1, A.left), R = knuckle(-1, A.right), under = s.pitch < 0;
  if (s.steer) hub[0] = L.hub[0], hub[1] = L.hub[1];
  // everything arrives from the right side of the car, along the line of the axle. away pulls all of it off the wheel again, like a plug
  const come = (k) => 1500 * (1 - smoother(k)), away = 1500 * smooth((s.away - 0.35) / 0.65), day = smooth((s.pitch - 1) / 9) * (1 - s.night);
  if (s.night > 0) g.flood(look.ground), g.flood(look.night, { alpha: s.night });

  // ---- the road: circles, prints, shadows, the bump
  const road = make(), prints = [];
  if (s.night > 0.01) road.decal([HUB[0], HUB[1], 0], [1, 0, 0], [0, 1, 0], () => g.circle([0, 0], 1100, { fill: g.radial([0, 0], 1100, [[0, alpha(look.hot, 0.1 + 0.3 * heat)], [0.4, alpha(look.hot, 0.03 + 0.1 * heat)], [1, alpha(look.hot, 0)]]), alpha: s.night }), { layer: -1e5 });
  if (s.steer > 0.02 && A.center) road.paint([0, 0, 0], () => g.with({ alpha: s.steer }, () => { const C = A.center; for (const p of [L.hub, R.hub, [-CAR.base, CAR.half, 0], [-CAR.base, -CAR.half, 0]]) { const r = Math.hypot(p[0] - C[0], p[1] - C[1]), c = range(181, (i) => road.p([C[0] + r * Math.cos((i / 180) * TAU), C[1] + r * Math.sin((i / 180) * TAU), 0])); g.line(c, { stroke: shade(look.rule, 0.18), thick: 130, cap: "butt" }).line(c, { stroke: look.soft, width: 1, alpha: 0.6 }); } }), { layer: -9.5e4 });
  if (s.prints > 0.01) for (let k = -2; k <= 1; k++) { const x = -wrap(u - Math.PI, TAU) * ROLL + k * LAP; if (x > KIND.car.patch[0] || x < -6000) continue; let p = [x, CAR.half], dir = 0;
    if (A.center && s.steer > 0.05) { const C = A.center, v = [L.hub[0] - C[0], L.hub[1] - C[1]], f = (x / Math.hypot(...v)) * Math.sign(C[1]), c = Math.cos(f), n = Math.sin(f); p = [C[0] + v[0] * c - v[1] * n, C[1] + v[0] * n + v[1] * c]; dir = A.left + f; }
    prints.push({ at: p, dir, to: clamp((KIND.car.patch[0] - x) / KIND.car.patch[0]), z: Math.max(0, ...bumps.map((b) => hill(p[0] - b))), strength: s.prints }); }
  if (!under) for (const q of prints) print(road, look, q);
  if (day > 0.01) wheelShadow(road, look, { at: hub, axis: L.axis, turn: u, strength: 0.34 * day });
  for (const b of bumps) if (Math.abs(b) < 1700) bump(road, look, { at: [b, CAR.half] }); // they come down the road, and the wheel climbs over them
  road.done();

  // ---- the rest of the car rolls up from behind: the floor, the seats, the back wheels, the steering
  if (s.car > 0.001) { const far = 4200 * (1 - smoother(s.car)), w = make(-far); if (seen(w, [-1440, 0, 450], 1700)) { carBody(w, look, { body: 0 }); for (const y of [1, -1]) { const p = [-CAR.base, y * CAR.half, CAR.axle]; wheelShadow(w, look, { at: p }); wheel(w, look, { at: p, turn: u + 2.4 + y - far / ROLL, ground: 0 }); } steering(w, look, { left: A.left, right: A.right }); w.done(); } }

  // ---- the wheel, and the machine that turns it. One cylinder fires in every half turn of the crank, and the flame comes up and dies down within it
  const beat = ((motor % Math.PI) + Math.PI) % Math.PI, glow = smooth(beat / 0.45) * smooth((Math.PI - beat) / 0.45), smoke = { ...look, shadow: mix(shade(look.steel, -0.12), look.shadow, smooth(beat / 0.8)) }; // the burned gas darkens as it is pushed out
  const w = make(), base = near(w, HUB), c = come(s.corner) + away, d = come(s.drive) + away, e = come(s.motor) + away;
  if (seen(w, hub, 340)) wheel(w, look, { at: hub, axis: L.axis, turn: u, ground: lift, layer: base });
  if (s.corner > 0.001 && seen(w, hub, 340)) brake(w, look, { at: add3(hub, left(come(s.corner))), axis: L.axis, turn: u, squeeze, heat, layer: base + 0.42 });
  if (s.corner > 0.001 && seen(w, [0, 480 - c, 500], 460)) suspension(w, look, { hub: add3(hub, left(c)), top: [-36, 520 - c, 815 + lift * 0.12], pivots: [[-150, 290 - c, 232], [90, 290 - c, 232]] });
  if (s.drive > 0.001 && seen(w, [90, 260 - d, 340], 520)) { halfShaft(w, look, { from: [0, 190 - d, CAR.axle], to: add3(hub, [0, -90 - d, 0]), turn: u }); differential(w, look, { at: add3(MID, left(d)), ring, left: u, right, reach: [s.motor > 0.3 ? 150 : 130, 190] }); gearbox(w, look, { at: add3(CRANK, left(d)), t: T, reach: 170 }); }
  if (s.plate > 0.001 && seen(w, [CRANK[0], PLATE - come(s.plate) - away - s.part * 95, CRANK[2]], 260)) clutch(w, look, { at: [CRANK[0], PLATE - come(s.plate) - away - s.part * 95, CRANK[2]], engine: motor, disc: T.input, gap: s.part * 95 });
  if (s.motor > 0.001 && seen(w, [CRANK[0], PLATE - 220 - e, CRANK[2] + 150], 420)) engine(w, smoke, { at: [CRANK[0], PLATE - 38 - e, CRANK[2]], turn: motor, glow });
  if (s.car > 0.01) { const y = come(s.car), h = add3(R.hub, left(y)); wheelShadow(w, look, { at: h, axis: R.axis, turn: u + 1 }); wheel(w, look, { at: h, axis: R.axis, turn: right + 1, ground: 0 }); suspension(w, look, { hub: h, side: -1, top: [-36, 520 + y, 815], pivots: [[-150, 290 + y, 232], [90, 290 + y, 232]] }); halfShaft(w, look, { from: [0, -600 - y, CAR.axle], to: [0, -230 - y, CAR.axle], turn: right }); }
  if (s.body > 0.01) carBody(w, look, { body: s.body, floor: 0, seats: 0, lift: 2600 * (1 - smoother(s.car)) }); // lowered from above, as in a factory
  if (s.bike > 0.01) bike(w, look, { at: [-1500 + 2600 * (s.bike - 1), -1750, 0], turn: u * 0.9, steer: 0.06 * Math.sin(0.5 * t), layer: 4000 });
  if (under) { // the road turns to glass, and we look up through it: the patch the tire stands on, the last mark it left, and a hand beside it
    const k = smooth(-s.pitch / 14); glass(w, look, { y: [CAR.half - 900, CAR.half + 330], strength: k });
    print(w, look, { at: [0, CAR.half], color: look.cream, strength: k, layer: 2e5 + 1 }); for (const q of prints) print(w, look, { ...q, layer: 2e5 + 2 }); handprint(w, look, { at: [-40, CAR.half + 205], dir: 0.12, strength: k, layer: 2e5 + 3 });
  }
  w.done();

  // ---- lines through the axles, which meet at one point
  if (s.steer > 0.3 && A.center) { const v = make(), C = v.p([...A.center, 0]); g.with({ alpha: smooth((s.steer - 0.3) / 0.7) }, () => { for (const p of [L.hub, R.hub, [-CAR.base, CAR.half, 0]]) g.line([v.p([p[0], p[1], 0]), C], { stroke: look.ink, width: 1.3 }); g.dot(C, 6, look.ink); }); }
}

/** In the small round pictures of the galleries the wheel stands closer. */
function draw(g, s, env) { if (!env.thumb || env.pos >= 1) return scene(g, s, env); const e = smooth(env.pos), k = lerp(1.72, 1, e); g.with({ at: [(-87 - k * 28) * (1 - e), k * 10 * (1 - e)], scale: k }, () => scene(g, s, env)); }

// Every stop lists all that differs from `opening`, so the parts that have arrived are named again each time.
const CORNER = { corner: 1 }, DRIVE = { ...CORNER, drive: 1 }, MOTOR = { ...DRIVE, plate: 1, motor: 1 }, WHOLE = { ...MOTOR, car: 1 };
/** A frame W millimeters across, with the point the camera looks at standing at (px, py) of it. see: the whole of a wide screen. hold: the part of a phone the words leave free. */
const at = (shape) => (W, px = 0.5, py = 0.5) => [-px * W, (-py * W) / shape, W, W / shape], see = at(1.6), hold = at(0.72), ALL = [0, 0, 1, 1];
export default {
  flow: true, live: true, still: 2,
  ask: "A bike, a car and a truck share two problems: how to turn the wheels, and how to steer them.",
  opening: { yaw: -38, pitch: 18, fx: 0, fy: 690, fz: 301, roll: 1.1, bump: 0, prints: 1, brake: 0, share: 0, part: 0, steer: 0, corner: 0, drive: 0, plate: 0, motor: 0, away: 0, car: 0, body: 0, bike: 0, night: 0 },
  frame: see(1240, 0.57, 0.5), tall: [-306, -330, 620, 640], title: { room: ALL, tallRoom: [0, 0.03, 1, 0.78] }, cover: 0, thumb: 0,
  stops: [
    { stop: "Holding the road", go: 0, at: "l", room: ALL, say: "Look up at a tire through a glass road. It touches the ground with a patch about as big as your hand. Four of these hold a whole car, and all its pushing, turning and stopping goes through them.",
      set: { pitch: -34, yaw: -40, fz: 0, roll: 2.54 }, frame: see(960, 0.6, 0.6), tall: hold(620, 0.44, 0.66) },
    { at: "tl", room: ALL, say: "No road is truly flat. A spring lets the wheel climb a bump while the car above it stays nearly level, and then it pushes the tire back down. A tire that leaves the ground can do nothing.",
      set: { ...CORNER, pitch: 16, yaw: -40, fy: 600, fz: 420, bump: 1, roll: 3.2 }, frame: see(1600, 0.63, 0.5), tall: hold(700, 0.48, 0.38) },
    { stop: "Passing power", go: 1, at: "l", room: ALL, say: "An engine turns fast and pushes lightly. A wheel has to turn slowly and push hard. Small gears driving big ones trade speed for force: here the engine turns more than thirteen times for one turn of the wheel.",
      set: { ...DRIVE, pitch: 20, yaw: -38, fx: 80, fy: 90, fz: 330, roll: 4.61, prints: 0 }, frame: see(960, 0.66, 0.56), tall: hold(560, 0.5, 0.64) },
    { at: "l", room: ALL, say: "In a turn, the outside wheel has farther to go. The differential shares the push between two half shafts, and its small gears roll around so each wheel can turn at its own speed.",
      set: { ...DRIVE, pitch: 18, yaw: -28, fx: 0, fy: -40, fz: 301, share: 1, roll: 5.88, prints: 0 }, frame: see(450, 0.6, 0.5), tall: hold(280, 0.43, 0.66) },
    { at: "tl", room: ALL, say: "The clutch is where the engine can let go. Press the pedal and these faces come apart. The engine keeps running, and the wheels are free of it.",
      set: { ...DRIVE, pitch: 20, yaw: -46, fx: 188, fy: -240, fz: 378, plate: 1, part: 1, roll: 7.15, prints: 0 }, frame: see(1080, 0.4, 0.66), tall: hold(600, 0.36, 0.62) },
    { stop: "Steering", go: 2, at: "l", room: ALL, say: "When a car turns, each wheel rolls around its own circle. The front wheels point at different angles, the inside one more sharply, so that all four circles nearly share one center and the tires are hardly dragged sideways.",
      set: { ...WHOLE, pitch: 76, yaw: -90, fx: -1000, fy: 0, fz: 0, body: 0.6, steer: 1, roll: 8.62 }, frame: see(5900, 0.708, 0.476), tall: hold(4700, 0.698, 0.49) },
    { stop: "Engines", go: 3, at: "l", room: ALL, say: "Inside the engine, burning fuel shoves a piston down, and a crank turns the shove into spin. Each piston breathes in, squeezes, burns and breathes out.",
      set: { ...MOTOR, pitch: 16, yaw: -56, fx: 188, fy: -370, fz: 520, roll: 10.09, prints: 0 }, frame: see(1420, 0.525, 0.505), tall: hold(540, 0.48, 0.58) },
    { at: "l", room: ALL, say: "A piston gets only one push in every four strokes. Four pistons take turns, so as one push ends, the next one begins.",
      set: { ...MOTOR, pitch: 12, yaw: -66, fx: 188, fy: -420, fz: 560, roll: 11.045, prints: 0 }, frame: see(760, 0.6, 0.5), tall: hold(400, 0.46, 0.5) },
    { stop: "Stopping", go: 4, at: "l", room: ALL, flood: "night", say: "To stop the car, pads squeeze a disc that turns with the wheel. The rubbing turns the car's motion into heat, until the wheel stands still.",
      set: { ...MOTOR, away: 1, pitch: 24, yaw: -64, fx: 188, fy: -420, fz: 600, brake: 1, roll: 12.8, night: 1, prints: 0 }, frame: see(680, 0.62, 0.5), tall: hold(480, 0.42, 0.5) },
    { at: "tl", room: ALL, say: "A bike works the same way, and so does a truck. Shafts or a chain turn the wheels, and rods or a fork point them. Then a few patches of rubber push against the road, and the road pushes back.",
      set: { ...WHOLE, pitch: 22, yaw: -46, fx: -900, fy: -300, fz: 500, body: 1, bike: 1, roll: 13.7, prints: 0 }, frame: see(5100, 0.61, 0.645), tall: hold(3050, 0.5, 0.42) },
  ],
  draw,
};
