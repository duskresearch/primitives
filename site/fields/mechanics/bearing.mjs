// A stone dragged over a floor, then rolled on balls. Bend that floor into a ring and it is a ball bearing.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, mod, phase, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { boulder, floor as boards, hand, pushOn, shaft, spot, stand, wheel } from "./parts.mjs";

// The rings have the same proportions as bearing() in parts.mjs, drawn larger. BORE is the shaft's radius, R the outside. 1 unit is 1.5 mm.
const BORE = 60, R = 250, RI = lerp(BORE, R, 0.27), RO = lerp(BORE, R, 0.7), RP = (RI + RO) / 2, RB = (RO - RI) / 2, N = 9, STEP = (TAU * RP) / N, DEEP = 96, MID = DEEP / 2, SLED = 230;
// The push that keeps the stone moving, as a share of its weight: dry steel on steel, steel balls on a hard flat track, and a ball bearing (measured at the shaft).
const SLIDE = 0.42, TRACK = 0.0025, BALLS = 0.0015, STONE = 250; // STONE is the stone's weight on the scale of the red bands
// The wheel slows at friction x weight x shaft radius / (mass x radius squared x 0.75), so its mass cancels.
const WHEEL = 430, FAST = 6.5, slowing = (mu) => (mu * 9.81 * BORE * 0.0015) / (0.75 * (WHEEL * 0.0015) ** 2), coast = (t, mu) => { const a = slowing(mu), u = Math.min(t, FAST / a); return FAST * u - (a * u * u) / 2; };
const NEAR = Math.asin(RB / RP), SPEED = 170, LONG = 500; // half the angle between two balls that touch, how fast the shaft's face runs, and how long the shaft is
/** Where things stand: the stone, how far the balls have rolled along their path, how far each has turned, and how far the shaft has. By scrolling, by hand, or by the clock. */
function where(s, t, free) {
  const x = s.x - ((s.spin * Math.PI) / 180 + free) * RI, run = t * SPEED;
  return { stone: lerp(s.from, s.x, phase(s.drive, 0.84, 1)), c: x / 2 + phase(s.run, 0.7, 1) * mod(run / 2, 3 * STEP), roll: x / 2 / RB + s.run * mod(run / 2 / RB, TAU), turn: x / RI + s.run * mod(run / RI, TAU / 6) };
}

/** The point s along the balls' path and v out from it, toward the floor, when that path is bent by k: 0 is flat, 1 is a full ring. */
const bent = (s, v, k) => { const c = k / RP; if (c < 1e-6) return [s, -v]; const a = s * c, q = 1 / c + v; return [q * Math.sin(a), 1 / c - q * Math.cos(a)]; };
const track = (s0, s1, v, k, n = 120) => range(n + 1, (i) => { const [x, z] = bent(lerp(s0, s1, i / n), v, k); return [x, -z]; });
const strip = (s0, s1, v0, v1, k) => { const n = Math.round(4 + 116 * k); return [...track(s0, s1, v0, k, n), ...track(s0, s1, v1, k, n).reverse()]; };
const circle = (r, n = 120) => range(n, (i) => [r * Math.cos((i / n) * TAU), -RP + r * Math.sin((i / n) * TAU)]);
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });

const ringView = { yaw: -30, pitch: 14, bend: 1, stone: 0 }, x4 = 480, shop = { ...ringView, yaw: -24, x: x4, axle: 1, cage: 1, wheel: 1, run: 0 }; // nothing turns here until the reader turns it
const REST = FAST / slowing(BALLS), HALT = FAST / slowing(SLIDE); // how many seconds one spin lasts: about 25 minutes on the balls, 5 seconds in a bare hole
export default {
  ask: "How can a few steel balls keep a heavy wheel turning for minutes?",
  live: true, still: 0.4,
  opening: { yaw: -22, pitch: 15, bend: 0, lift: 1, balls: 1, x: 0, from: 0, stone: 1, push: 0, mark: 0, tally: 0, axle: 0, cage: 0, run: 0, near: 0, wheel: 0, bare: 0, spin: 0, drive: 1 },
  frame: [-430, -390, 860, 500], tall: [-270, -400, 540, 640],
  title: { set: { ...ringView, cage: 1, run: 1, drive: 0 }, frame: [-262, -400, 500, 480], tall: [-218, -420, 440, 540], room: [0.36, -0.04, 1.03, 0.86] },
  beats: [
    { say: "Push a heavy stone over a steel floor. Steel scrapes on steel, and the red band is as wide as the push is hard.", set: { lift: 0, balls: 0, x: -20, from: -270, push: 1 }, frame: [-560, -352, 900, 470], tall: [-300, -560, 470, 730] },
    { say: "Put steel balls under it, and a light touch keeps it moving. The push is now as thin as a thread.", set: { x: -60, from: -310, push: 1 }, frame: [-600, -390, 900, 500], tall: [-330, -590, 470, 750] },
    { say: "Follow one spot on a ball. It comes down, touches the floor, and goes straight back up. It never slides, so nothing scrapes.", at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { yaw: -7, pitch: 6, x: 212, mark: 1 }, frame: [-172, -148, 330, 206], tall: [-91, -216, 148, 320] },
    { say: "The bottom of a ball stands still while its top moves with the stone. The middle goes half as far, and the stone soon runs off the front.", at: "tl", room: [0, 0.1, 1, 1], tallRoom: [0, 0.14, 1, 1], set: { x: x4, tally: 1 }, frame: [-190, -372, 900, 545], tall: [30, -420, 690, 620] },
    { say: "Bend the floor into a ring, and the balls come around again.", size: "l", at: "l", set: { ...ringView, bend: 0.675, x: x4 }, frame: [-300, -460, 620, 550], tall: [-262, -500, 520, 620], room: [0.45, 0.03, 1.02, 1] },
    { say: "Put a shaft where the stone was. It turns, the balls roll, and the outside ring stands still.", at: "r", set: { ...ringView, yaw: -34, x: x4, axle: 1, run: 1 }, frame: [-285, -420, 580, 500], tall: [-250, -430, 420, 560] },
    { say: "Balls that touch would rub. They all turn the same way, so where two of them meet, one face goes up while the other goes down.", at: "bc", on: "steel", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { ...ringView, yaw: -10, pitch: 6, x: x4, axle: 1, near: 1 }, frame: [-143, -115, 300, 187], tall: [-62, -213, 139, 301] },
    { say: "A bronze cage holds them apart. Each ball rolls on both rings, nothing that carries weight scrapes, and almost nothing slows the wheel.", at: "l", set: { ...ringView, yaw: -17, pitch: 9, x: x4, axle: 1, cage: 1, run: 1 }, frame: [-222, -412, 330, 240], tall: [-226, -420, 300, 440] },
  ],
  play: { say: "Spin the wheel in a bare hole, and it stops in 5 seconds. Then spin it on the balls, and see if you can wait until it stops.", at: "l", set: shop, frame: [-470, -650, 1000, 1160], tall: [-410, -700, 900, 1090] },
  handles: [{ key: "spin", min: -122, max: 122, label: "Turn of the wheel, in degrees", from: 9, value: (s) => `The wheel has turned ${Math.round(Math.abs(s.spin))} degrees, and the ring of balls has turned ${Math.round((Math.abs(s.spin) * RI) / (2 * RP))}`, at: (s) => view(s).p(spot([0, DEEP + 70, RP], WHEEL - 34, -Math.PI / 2 + (s.spin * Math.PI) / 180)) }],
  buttons: [{ name: "rub", label: "Spin it in a bare hole", from: 9, lasts: 6, set: { bare: 1, spin: 0 }, says: "The wheel rubs in its hole and stops after 5 seconds" }, { name: "roll", label: "Spin it on the balls", from: 9, lasts: Math.ceil(REST), set: { bare: 0, spin: 0 }, says: "The wheel rolls on its balls and hardly slows down. It will take 25 minutes to stop" }],
  draw(g, s, env) {
    const { look, since } = env, w = view(s, g), free = env.hands ? (since.roll < 1e4 ? coast(since.roll, BALLS) : since.rub < 1e4 ? coast(since.rub, SLIDE) : 0) : 0;
    const q = where(s, env.t, free), hold = [q.stone - 164 - 1100 * (1 - phase(s.push, 0.62, 0.84)), MID, sledTop(s) + 112];
    const spun = env.hands ? Math.min(since.roll, since.rub) : Infinity; // seconds since the spin began
    if (s.wheel > 0) shopFloor(w, look, s, -q.turn, spun, since.rub < 1e4 ? HALT : REST);
    if (s.push > 0) { const y = -sledTop(s) - 64, to = [q.stone - 164, y], from = [lerp(to[0], s.from - 164, phase(s.push, 0.3, 0.8)), y], width = STONE * lerp(SLIDE, TRACK, phase(s.balls, 0.4, 1)); // a push too light for a band becomes a thread
      if (to[0] - from[0] > 2) { if (width > 4 * w.g.px) pushOn(w, look, [0, MID, 0], { from, to, width, layer: 3 }); else w.decal([0, MID, 0], [1, 0, 0], [0, 0, -1], () => w.g.line([from, to], { stroke: look.push, width: Math.max(1.8, width / w.g.px) }), { layer: 3 }); } }
    machine(w, look, s, q);
    if (s.mark > 0) spotPath(w, look, q.c, s.mark);
    w.done();
    if (s.push > 0) hand(g, look, { at: w.p(hold), rot: -Math.PI / 2, flip: true, sleeve: 900 });
    if (s.near > 0) counter(g, w, look, s);
  },
  notes: {
    answer: "The balls replace rubbing with rolling. Each ball touches a ring at a spot that stands still for an instant and then lifts away, so nothing that carries the weight slides, and almost no motion is lost as heat. A cage keeps the balls from rubbing on each other, and the ring brings them around again without end.",
    meet: [
      ["Skateboards", "Each wheel turns on two bearings, most often a size called 608. The hole through it is 8 millimeters wide."],
      ["Caligula's ships", "One of the two giant ships the Roman emperor kept on Lake Nemi had a turning platform on bronze balls. Each ball had a pin on either side, held in a wooden frame."],
      ["Fidget spinners", "A ball bearing with a place for your finger in the middle and weights around the outside."],
      ["A Welsh ironmaster", "Philip Vaughan of Carmarthen patented a ball bearing for carriage wheels in 1794. The balls ran in a groove in the axle."],
    ],
    number: ["1.5 kg", "About how hard a good ball bearing holds back a shaft that carries 1,000 kg. Dry steel sliding on steel holds back with around 400."],
    wrong: ["The balls work because they are smooth and slippery.", "They work because they roll. A ball needs some grip on the rings, or it would skid, and skidding wears it out."],
    about: { name: "Ball bearing", wiki: "https://en.wikipedia.org/wiki/Ball_bearing" }, see: ["mechanics/static-friction", "watches/jewel-bearing"],
  },
};
const raised = (s) => phase(s.lift, 0.2, 0.34), sledTop = (s) => RP - BORE - 2 * RB * (1 - raised(s));

/** The floor and the sled, or the two rings: the same two strips of steel, flat or bent. */
function machine(w, look, s, q) {
  const { g } = w, k = clamp((s.bend - 0.3) / 0.5), ring = k > 0.999, steel = look.steel, half = lerp(1700, Math.PI * RP, smooth(k * 1.7)), low = 2 * RB * (1 - raised(s));
  const front = (y, draw, layer) => w.decal([0, y, 0], [1, 0, 0], [0, 0, -1], draw, { layer });
  const outer = ring ? [circle(R), circle(RO)] : [strip(-half, half, RB, RB + R - RO, k)], dx = q.stone * (1 - k), long = lerp(SLED, Math.PI * RP, smooth(k * 1.4)), v1 = -RB + low, v0 = BORE - RP + low, inner = ring ? [circle(RI), circle(BORE)] : [strip(dx - long, dx + long, v0, v1, k)];
  if (k > 0.02) front(DEEP * 0.94, () => g.poly(ring ? [circle(RO), circle(RI)] : strip(-half, half, -RB, RB, k), { fill: shade(steel, -0.62), rule: "evenodd", alpha: smooth(k * 2.6 - 0.9) }), 0.1);
  const solid = (rings, layer) => w.extrude({ shape: rings[0], holes: rings.slice(1), axis: "y", h: DEEP, color: steel, smooth: true, layer });
  const Y = lerp(-2700, -120, phase(s.axle, 0.2, 1)), rod = (y, length, layer) => shaft(w, look, { at: [0, y, RP], r: BORE - 1, length, layer }); // the shaft slides in from the front, and its far end comes out behind
  if (s.axle > 0 && Y + LONG > DEEP) rod(DEEP * 0.5, Y + LONG - DEEP * 0.5, -1);
  solid(outer, 0); solid(inner, 0.2);
  // The balls. All of them roll off to the right when the ring opens. Five come back under the stone, and the other four follow from the left when the floor bends.
  const L = TAU * RP, wrap = (a) => mod(a + L / 2, L) - L / 2, c = ring ? mod(q.c + STEP / 2, STEP) - STEP / 2 : q.c, near = phase(s.near, 0.3, 1), roll = 1200 * (1 - phase(s.balls, 0.22, 0.58)), late = -1700 * (1 - phase(s.bend, 0.02, 0.42));
  const balls = range(N, (i) => { const j = i - 4, d = j - 0.5, side = Math.abs(j) > 2, a = wrap(lerp(c + j * STEP, d * 2 * NEAR * RP + Math.sign(d) * (Math.abs(d) > 1 ? 0.35 * STEP : 0), near)), off = !side || (s.bend > 0 && s.balls < 1) ? roll : late; return { a: (side || k > 0 ? a : c + j * STEP) + off, off }; });
  const far = s.bend < 1 ? 0 : 2300 * (1 - phase(s.cage, 0.15, 0.75)); // the cage slides on from the front
  if (s.cage > 0.02) cage(w, look, range(N, (i) => wrap(c + (i - 4) * STEP) + balls[i].off), far, k);
  for (const b of balls) { const p = bent(b.a, 0, k), turn = q.roll + b.off / RB; w.sphere({ at: [p[0], MID, p[1]], r: RB, color: steel, gloss: 0.9, layer: 0.4 }); front(MID, () => g.arc([p[0], -p[1]], RB * 0.58, turn + 3.6, turn + 4.7, { stroke: shade(steel, -0.42), width: 1.2, alpha: 0.8 }), 0.42); }
  front(0, () => { // the front faces again, because they stand nearer than the balls
    const o = { fill: w.tone([0, -1, 0], steel), stroke: look.edge, width: 1.3, rule: "evenodd" }, T = R - RO, S = v1 - v0, dark = { stroke: shade(steel, -0.32), width: 0.9 }, lit = { stroke: shade(steel, 0.6), width: 1 };
    g.poly(outer, o).poly(inner, o).line([track(-half, half, RB + T * 0.18, k), track(dx - long, dx + long, v1 - S * 0.16, k)], dark).line([track(-half, half, RB + T * 0.84, k), track(dx - long, dx + long, v0 + S * 0.14, k)], lit);
    if (ring) range(6, (i) => { const a = -q.turn + (i * TAU) / 6, m = (BORE + RI) / 2; g.circle([m * Math.cos(a), -RP + m * Math.sin(a)], 4.6, { fill: shade(steel, -0.55), stroke: look.edge, width: 0.9 }); });
    const tally = phase(s.tally, 0.6, 1) * (1 - smooth(s.bend * 9)); if (tally > 0) for (const [d, v, text] of [[q.c, 0.3, "Ball"], [q.stone, 0.66, "Stone"]]) { const y = RB + T * v, x = d * tally; if (x < 1) continue; g.line([[0, y], [x, y]], { stroke: look.edge, thick: 12 + 2.6 * g.px, cap: "butt" }).line([[g.px, y], [x, y]], { stroke: look.cream, thick: 12, cap: "butt" }).circle([x, y], 10, { fill: look.bronze, stroke: look.edge, width: 1.3 }).label(text, [x + 10 + 9 * g.px, y], { anchor: "start", alpha: smooth(tally * 3 - 2), size: 16 }); }
  }, 0.6);
  const block = -30 - 4400 * (1 - s.bare); // a block of iron with a plain hole, which slides on along the shaft and covers the balls
  if (s.bare > 0.01) {
    const y = block, layer = y < -120 ? 1.1 : 0.7; w.extrude({ at: [0, y, 0], shape: circle(R + 1), holes: [circle(BORE)], axis: "y", h: 29, color: look.iron, smooth: true, layer });
    front(y, () => g.circle([0, -RP], BORE + 9, { stroke: shade(look.iron, 0.42), width: 1 }).circle([0, -RP], R - 12, { stroke: shade(look.iron, 0.3), width: 1 }), layer + 0.01);
  }
  if (s.axle > 0) rod(Y, Math.min(LONG, (s.bare > 0.01 && block > -120 ? block : 4) - Y), 1);
  const up = 1 - phase(s.stone, 0.5, 0.82); if (up < 1) boulder(w, look, { at: [q.stone, MID, sledTop(s) + 1000 * up], size: [330, 260, 270], layer: 2 });
}
/** The cage: a ribbon of bronze pressed into a cup over each ball, and riveted between them. a: where the balls are along their path, far: how far it still has to slide on. */
function cage(w, look, places, far, k) {
  const { g } = w, hw = RB * 0.34, RC = RB + 2.5, Y = MID - far - 1.5, up = far > 168 ? 1.05 : far > 8 ? 0.95 : 0.45, low = far > 8 ? up - 0.004 : 0.3;
  const S = [-STEP / 2, ...range(31, (i) => RC * Math.sin(((i - 15) / 15) * (Math.PI / 2))), STEP / 2];
  for (const a of places) {
    const t = [Math.cos((a * k) / RP), Math.sin((a * k) / RP)], P = (s, v) => { const [x, z] = bent(a + s, v, k); return w.p([x, Y - Math.sqrt(Math.max(0, RC * RC - s * s - v * v)), z]); };
    const above = [], below = []; // the side of a cup that is turned away from us is hidden by its ball, and so is the flat piece next to it
    for (let j = 0; j < S.length - 1; j++) { const m = (S[j] + S[j + 1]) / 2, flat = Math.abs(m) > RC, q = m / RC, e = Math.sign(m), n = flat ? [0, -1, 0] : [q * t[0], -Math.sqrt(1 - q * q), q * t[1]]; if (flat) (w.faces([e * t[0], 0, e * t[1]]) ? above : below).push([j, n]); else if (w.faces(n)) above.push([j, n]); }
    for (const [list, layer] of [[below, low], [above, up]]) if (list.length) w.paint([0, Y, 0], () => {
      const s = [...list.map(([j]) => S[j]), S[list.at(-1)[0] + 1]], row = (v) => s.map((d) => P(d, v));
      for (const [j, n] of list) { const col = w.tone(n, look.bronze, 0.35); g.poly([P(S[j], -hw), P(S[j + 1], -hw), P(S[j + 1], hw), P(S[j], hw)], { fill: col, stroke: col, width: 0.8 }); }
      g.line([row(-hw * 0.74), row(hw * 0.74)], { stroke: shade(look.bronze, 0.42), width: 1, alpha: 0.8 }).line([row(-hw), row(hw)], { stroke: look.edge, width: 1.3 });
      for (const d of [s[0], s.at(-1)]) if (Math.abs(d) < STEP / 2 - 1) g.line([P(d, -hw), P(d, hw)], { stroke: look.edge, width: 1.2 });
    }, { layer });
    const [x, z] = bent(a + STEP / 2, 0, k); w.paint([0, Y, 0], () => g.poly(range(18, (i) => w.p([x + 5.6 * Math.cos((i / 18) * TAU), Y - 2, z + 5.6 * Math.sin((i / 18) * TAU)])), { fill: shade(look.bronze, 0.34), stroke: look.edge, width: 1.1 }), { layer: up + 0.002 });
  }
}
/** One spot on a ball, and where it has been: a dot for every equal step of time, so the dots crowd together where it touches the floor. */
function spotPath(w, look, c, al) {
  const { g } = w, at = (q) => { const a = Math.PI / 2 + q / RB; return [q + RB * Math.cos(a), RB * Math.sin(a)]; };
  w.decal([0, MID, 0], [1, 0, 0], [0, 0, -1], () => { g.line(range(80, (i) => at(lerp(-150, c, i / 79))), { stroke: look.edge, width: 2.2, alpha: al }); for (let q = -150; q <= c; q += 10) g.circle(at(q), 2.1, { fill: look.cream, stroke: look.edge, width: 1.2, alpha: al }); g.circle(at(c), 5, { fill: look.bronze, stroke: look.edge, width: 1.6, alpha: al }); }, { layer: 0.8 });
}
/** Two balls that touch: both turn the same way, so their faces pass in opposite directions. */
function counter(g, w, look, s) {
  for (const e of [-1, 1]) { const [x, z] = bent(e * NEAR * RP, 0, 1), c = w.p([x, MID, z]); g.spin(c, RB * 0.74, e < 0 ? -0.95 : Math.PI - 0.95, e < 0 ? 0.95 : Math.PI + 0.95, { stroke: look.edge, width: 3, head: 17, alpha: phase(s.near, 0.8, 1) }); }
}
/** A stand on a wooden floor, and the heavy wheel behind it. Both slide on from behind. The stand counts the minutes and seconds of a spin. */
function shopFloor(w, look, s, angle, spun, stop) {
  const a = 3500 * (1 - phase(s.wheel, 0.05, 0.62)), b = 3800 * (1 - phase(s.wheel, 0.4, 1)), h = RP + 330 - 160;
  boards(w, look, { x: [-430, 430], y: [a - 60, a + 330], z: RP - h - 170, layer: -4 });
  wheel(w, look, { at: [0, DEEP + 70 + b, RP], r: WHEEL, angle, depth: 80, layer: -3 });
  stand(w, look, { at: [0, a + 14, RP], r: R, h: h + 170, depth: 70, color: shade(look.iron, -0.2), layer: -0.5 });
  if (spun < 1e4) { const n = Math.floor(Math.min(spun, stop) + 0.02), y = -RP + R + 122, o = { fill: look.cream, anchor: "middle" }; w.decal([0, a + 12, 0], [1, 0, 0], [0, 0, -1], () => w.g.type(`${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`, [0, y], 88, o).type(spun < stop ? "still turning" : "stopped", [0, y + 58], 34, o), { layer: -0.4 }); }
}
