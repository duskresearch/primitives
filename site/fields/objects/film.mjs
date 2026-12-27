// Objects: one day, from the first alarm to lights out, told by one unbroken blue wire.
// The wire is the handle of the clock, then a pin, a spring, a screw, a heater, a rib, a lamp, and at the end the clock again.
import { add, clamp, lerp, part, polar, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { bottle, bulb, cast, clock, clockHandle, clockShadow, cloth, coil, cork, dial, dropColor, kettle, pen, penShape, pinShape, pucker, rain, safetyPin, shelf, steam, tag, toaster, toasterShape, umbrella, umbrellaRig, wire, worm } from "./parts.mjs";

// Where each scene stands
const CLOCK = [0, 0], PIN = [420, 900], PEN = [700, 2700], WORM = [1380, 3200], SHELF = 4700, TOASTER = [1200, SHELF - 43], KETTLE = [-250, SHELF], BOTTLE = [1702, SHELF - 1200], RIBS = [640, 5950], LAMP = [800, 7060], BED = [420, 8120];
const wall = [[-3000, 0], [4000, 0], [4000, SHELF], [-3000, SHELF]]; // shadows of things on the shelf fall on the wall and stop at the shelf
const spaceAt = { clock: (g, at) => space(g, { yaw: -20, pitch: 9, at }), worm: (g) => space(g, { yaw: -28, pitch: 11, at: WORM }), toaster: (g) => space(g, { yaw: 0, pitch: 14, at: TOASTER }), ribs: (g) => space(g, { yaw: 22.5, pitch: -52, at: RIBS }) };
/** A small ring bent in the wire and slipped over the post of a bell. */
const ring = (p) => range(33, (i) => polar(14, (i / 32) * Math.PI * 2 + 0.4, add(p, [0, 13])));
/** Cloth edges that wave a little between square corners: top left, top right, points down the right side, bottom right, bottom left, points up the left side. */
const hem = ([a, b, c, d, e, f, h]) => [...through([a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 5], b], 8), ...through([b, c, d, e], 8).slice(1), ...through([e, [(e[0] + f[0]) / 2, e[1] + 8], f], 8).slice(1), ...through([f, h, a], 10).slice(1, -1)];

/** The numbers of everything the reader has already passed, so that nothing resets behind them. */
function past(k) { return { ring: 0, pin: 0, ...(k > 2 && { cork: 90 }), ...(k > 3 && { brown: 1 }), ...(k > 5 && { snap: 1, open: 1 }) }; }

export default {
  flow: true, live: true, still: 0.35,
  ask: "You use clever machines all day without looking at them. Here is one day with the covers off.",
  opening: { ring: 1, pin: 1, out: 0, cork: -190, heat: 0, brown: 0, down: 0, boil: 0, snap: 0, open: 0.5, wet: 0, eve: 0, night: 0, lamp: 1 },
  title: { frame: [-200, -350, 460, 560], tall: [-215, -390, 440, 600], room: [0.36, 0.08, 0.98, 0.99], at: "bl" },
  stops: [
    { stop: "Fastening", go: 0, say: "One blue wire runs through this whole day. Bend it and it tries to spring back. In a safety pin, that push holds the point under the cap.", set: { ring: 0, pin: 0 }, frame: [400, 690, 760, 460], tall: [380, 505, 760, 620], at: "l" },
    { stop: "Marking and cutting", go: 1, say: "Wound into a coil, the wire can be squeezed. Click a pen and the tip comes out while the coil gets shorter. Click again and the coil pushes the tip back in.", set: { ...past(1), out: 1 }, frame: [560, 2200, 460, 560], tall: [540, 2130, 460, 660], room: [0.06, 0.06, 0.66, 0.99], at: "r" },
    { say: "Twisted into a screw, the wire winds through a cork. Each full turn moves the cork along by one loop, always down the same narrow hole.", set: { ...past(2), cork: 90 }, frame: [985, 2990, 915, 640], tall: [990, 2950, 880, 900], at: "l" },
    { stop: "Heat and water", go: 2, say: "Push electricity through a thin wire and it gets hot. In a toaster the wire glows orange, and the bread beside it turns brown.", set: { ...past(3), heat: 1, down: 1, brown: 0.45 }, frame: [930, 4270, 560, 550], tall: [790, 3695, 700, 1040], room: [0.36, 0.1, 1.0, 1.0], at: "l" },
    { say: "When the time is up, the current stops. A magnet lets go of the lever, and a spring lifts the toast.", set: { ...past(4) }, frame: [860, 4150, 780, 650], tall: [985, 3895, 540, 860], at: "l" },
    { say: "Under water the same wire never glows, because the water carries its heat away. (In a real kettle it is sealed in metal.) Steam bends a small disc in the handle. It snaps over and turns the kettle off.", set: { ...past(4), boil: 1 }, frame: [-550, 4190, 620, 640], tall: [-548, 3805, 610, 920], at: "r" },
    { stop: "Out and home", go: 3, say: "Half past six, and it rains. Pulled straight again, the wire is one rib of an umbrella.", set: { ...past(6), open: 0.5, wet: 1, eve: 1 }, frame: [210, 5700, 860, 800], tall: [240, 5600, 800, 900], at: "l", flood: "dusk" },
    { say: "One ring slides up the pole and pushes all eight ribs out together. A small catch holds it there.", set: { ...past(6), wet: 1, eve: 1 }, frame: [165, 5660, 950, 830], tall: [190, 5600, 900, 900], at: "l", flood: "dusk" },
    { say: "Eleven at night. The wire in an old-style bulb is thinner than a hair, and it gets hot enough to light a room. The glass keeps air out, so the wire cannot burn away.", set: { ...past(6), eve: 1, night: 1 }, frame: [600, LAMP[1] - 20, 400, 500], tall: [560, LAMP[1] - 80, 480, 620], at: "r", flood: "night" },
    { say: "Lights out. The day ends where it began, at a clock set for seven.", set: { ...past(6), eve: 1, night: 1, lamp: 0 }, frame: [BED[0] - 200, BED[1] - 350, 460, 560], tall: [BED[0] - 215, BED[1] - 645, 440, 830], room: [0.36, 0.08, 0.98, 0.99], at: "bl", flood: "night" },
  ],
  draw(g, s, env) {
    const { look, view, t } = env, near = (y0, y1) => view[3] > y0 && view[1] < y1;
    const on = mix(mix(look.ground, look.dusk, smooth(part(s.eve, 0.4, 0.5))), look.night, smooth(part(s.night, 0.4, 0.5))); if (s.eve > 0) g.flood(on); // the page darkens

    // 7:00. The clock, and the wire that starts as its handle
    const C = spaceAt.clock(g, CLOCK), H = clockHandle(C), a = H[0], b = H.at(-1), by = [20, 24];
    if (near(-500, 900)) {
      const run = through([add(b, [13, 8]), add(b, [60, -8]), [255, -236], [332, -168], [398, -40], [424, 150], [392, 310], [440, 440], [620, 505], [880, 512], [1130, 525], [1310, 610], [1350, 760], [1210, 860], [1080, 868], [980, 868]], 14), bends = [ring(a), H, run, ring(b)];
      cast(g, look, clockShadow(C), { by }); for (const w of bends) wire(g, look, w, { cast: by });
      clock(C, look, { hour: 7, minute: 0, ring: s.ring, t }); C.done(); for (const w of [H, run, ring(a), ring(b)]) wire(g, look, w);
    }

    // 7:20. A pin
    if (near(500, 1500)) {
      const S = pinShape(0), left = [[500, 820], [770, 806], [784, 1010], [772, 1250], [778, 1480], [488, 1480], [496, 1180]], right = [[640, 832], [902, 840], [910, 1080], [900, 1300], [904, 1500], [652, 1500], [656, 1100]];
      cast(g, look, [left, right], { by: [18, 22] }); cloth(g, look, hem(left), { color: look.cream, stripe: look.plum, gap: 40, weave: 6 }); cloth(g, look, hem(right), { color: look.mint, stripe: null, weave: 6 });
      wire(g, look, [add(PIN, S.in), add(PIN, [520, S.in[1]])]); wire(g, look, [add(PIN, S.out), add(PIN, [520, S.out[1]])]);
      g.with({ at: PIN }, () => safetyPin(g, look, { open: s.pin * 0.55, cast: [12, 15], on: "any", behind: [160, 400], between: (S) => pucker(g, look, { on: S.on, from: 160, to: 400 }) }));
    }
    // from the pin to the pen, then the pen's spring
    const tick = t % 3.6, out = s.out * (1 - smooth(part(tick, 2, 2.12)) + smooth(part(tick, 3.2, 3.32))); // it clicks while you watch
    const P = penShape({ out }), top = add(PEN, P.coil[0]), low = add(PEN, P.coil[1]), pinOut = add(PIN, pinShape(0).out);
    if (near(860, 2500)) { wire(g, look, [...through([pinOut, [1100, 924], [1230, 985], [1300, 1180], [1270, 1450], [1150, 1700], [1020, 1920], [950, 2130], [945, 2300], [900, top[1] - 14], [840, top[1]], [780, top[1]]], 14), top], { cast: [18, 22] }); tag(g, look, { at: [1100, 924], text: "7:20", swing: -3 }); }
    const W = spaceAt.worm(g), HX = { from: -409.5, to: 409.5, r: 37, pitch: 78, lead: 100 }, w0 = W.p([-409.5, 0, 0]), w1 = W.p([409.5, 0, 0]), d0 = W.p([-450, 0, 0]), d1 = W.p([480, 0, 0]);
    if (near(2500, 3420)) wire(g, look, [low, ...through([[600, low[1]], [505, 2650], [470, 2730], [560, 2800], [720, 2830], [870, 2880], [940, 2990], [940, 3100], [d0[0], d0[1] - 8], w0], 14)], { cast: [18, 22] });
    if (near(1500, 2850)) {
      g.with({ at: PEN }, () => pen(g, look, { out, button: out * 0.4, cut: 700, cast: [22, 27] }));
      tag(g, look, { at: [866, top[1] - 2], text: "9:10", swing: 2 }); wire(g, look, [[840, top[1]], top]); wire(g, look, [low, [600, low[1]]]);
    }

    // 12:30. A corkscrew
    const T = spaceAt.toaster(g), TS = toasterShape(T);
    const loop = [w1, ...through([d1, [1910, 3268], [1965, 3350], [1890, 3450], [1700, 3540], [1500, 3630], [1360, 3760], [1330, 3920], [1420, 4070], [1560, 4200], [1630, 4370], [1625, 4540], [1570, 4650], add(TS.out, [9, 1])], 14)], cutAt = 1 + 14 * 7;
    if (near(2950, 4200)) wire(g, look, loop.slice(0, cutAt + 1), { cast: [14, 16], on });
    if (near(3380, 4760)) g.with({ clip: wall }, () => g.with({ at: BOTTLE }, () => bottle(g, look, { long: 1200, cast: [14, 18], on })));
    if (near(2950, 3480)) {
      worm(W, look, { ...HX, cast: [16, 20] }); worm(W, look, { ...HX, span: [s.cork + 150, 900], layer: 3 }); worm(W, look, { ...HX, span: [s.cork - 150, s.cork + 150], layer: 2, ghost: 0.3 });
      W.paint([0, 9e3, 0], () => cast(g, look, [[[-150, 80], [150, 80], [150, -80], [-150, -80]].map(([x, z]) => W.p([s.cork + x, 0, z]))], { by: [16, 20] }), { layer: -1 });
      cork(W, look, { at: [s.cork, 0, 0], turn: (s.cork / 78) * 360, layer: 1 }); W.done(); tag(g, look, { at: [1812, d1[1] + 1], text: "12:30", swing: -2, s: 0.92 });
    }

    // 4:00. Toast and tea, on one shelf
    if (near(3150, 4900)) {
      if (near(4060, 4900)) shelf(g, look, { at: [800, SHELF], w: 3200, cast: [10, 16], on });
      wire(g, look, loop.slice(cutAt), { cast: [14, 16], on: near(4200, 4900) ? "any" : on });
    }
    if (near(4060, 4900)) {
      const live = s.heat * (1 + 0.03 * Math.sin(t * 7)), K = [add(KETTLE, [192, -72])];
      g.with({ clip: wall }, () => { toaster(T, look, { down: s.down, heat: clamp(live), brown: s.brown, cast: [14, 16], on: "any" }); T.done(); });
      const k = t % 8, off = smooth(part(k, 5, 5.12)) - smooth(part(k, 7.6, 7.72)), boil = s.boil * (1 - smooth(part(k, 5.1, 6.2)) + smooth(part(k, 7.7, 8))), snap = Math.max(s.snap * (1 - s.boil), s.boil * off); // it boils, snaps off, and starts again
      g.with({ clip: wall }, () => g.with({ at: KETTLE }, () => { const pot = kettle(g, look, { heat: 0, boil, t, snap, cast: [14, 16], on }); steam(g, look, { from: pot.spout, t, amount: boil, reach: 300, size: 54 }); }));
      wire(g, look, through([add(TS.in, [-9, 1]), [820, 4680], [640, 4684], [300, 4680], [60, 4664], K[0]], 14), { cast: [14, 16], on });
      tag(g, look, { at: [848, 4675], text: "4:00", swing: 2, on });
    }

    // 6:30. Out in the rain
    const R = spaceAt.ribs(g), rig = umbrellaRig(s.open), tips = [5, 1].map((k) => R.p(rig.rib(k).at(-1)));
    if (near(4500, 6400)) {
      const run = [add(KETTLE, [-190, -112]), ...through([add(KETTLE, [-205, -112]), [-540, 4596], [-625, 4660], [-612, 4780], [-450, 4868], [-170, 4920], [170, 4990], [430, 5170], [470, 5360], [455, 5560], add(tips[0], [-14, -90]), tips[0]], 14)];
      g.line(run.filter((p) => p[0] < KETTLE[0] - 208 || p[1] > SHELF).map((p) => add(p, [14, 16])), { stroke: g.linear([0, 4600], [0, 5100], [[0, dropColor(on, look)], [1, alpha(on, 0)]]), thick: 9 }); wire(g, look, run);
    }
    if (near(5000, 6800)) {
      const roof = range(8, (k) => rig.rib(k).map(R.p)), segs = roof.flatMap((r, k) => [...r.slice(1).map((p, i) => [r[i], p]), [r.at(-1), roof[(k + 1) % 8].at(-1)]]), topAt = (x) => { let y = Infinity; for (const [p, q] of segs) if ((p[0] - x) * (q[0] - x) <= 0) y = Math.min(y, p[0] === q[0] ? Math.min(p[1], q[1]) : lerp(p[1], q[1], (x - p[0]) / (q[0] - p[0]))); return y; };
      const wet = { top: topAt, t, amount: s.wet, color: mix(look.water, look.dusk, 0.25) }; rain(g, look, { ...wet, box: [190, 5150, 1500, 6700], n: 250 }); g.with({ alpha: env.tall ? 1 : 0.3 }, () => rain(g, look, { ...wet, box: [-460, 5150, 190, 6700], n: 120 }));
      umbrella(R, look, { open: s.open, lead: [5, 1] }); R.done();
      tag(g, look, { at: R.p(rig.rib(0).at(-1)), text: "6:30", swing: 3, s: 0.9, cast: null, on });
    }

    // 11:00. The last switch
    const B = spaceAt.clock(g, BED), Hb = clockHandle(B), bell = Hb.at(-1), end = Hb[0];
    if (near(5700, 7500)) wire(g, look, through([tips[1], add(tips[1], [58, 72]), add(tips[1], [150, 150]), [990, 6680], [900, 6790], [835, 6870], add(LAMP, [12, -90]), add(LAMP, [10, 0])], 14));
    if (near(6600, 8600)) {
      const back = through([add(LAMP, [-10, 0]), add(LAMP, [-12, -70]), [735, 6880], [600, 6900], [520, 7060], [545, 7340], [680, 7600], [715, 7780], [640, 7872], add(bell, [48, 4]), add(bell, [13, 10])], 14), hot = smooth(s.lamp);
      if (near(7500, 8600)) { shelf(g, look, { at: [420, BED[1] + 196], w: 1500 }); clock(B, look, { hour: 23, minute: 0 }); B.done(); }
      for (const w of [Hb, back, ring(end), ring(bell)]) wire(g, look, w);
      const c = add(LAMP, [0, 300]), dark = 0.84; g.flood(g.radial(c, 1500, [[0, alpha(look.night, lerp(dark, 0, hot))], [0.2, alpha(look.night, lerp(dark, 0.06, hot))], [0.55, alpha(look.night, lerp(dark, 0.42, hot))], [1, alpha(look.night, lerp(dark, 0.8, hot))]]), { alpha: smooth(part(s.night, 0.4, 0.8)) });
      g.with({ at: LAMP }, () => { bulb(g, look, { heat: hot, hang: true }); g.poly([[-46, -34], [46, -34], [52, -4], [52, 34], [-52, 34], [-52, -4]], { fill: look.plum, stroke: look.edge, width: 1.3 }); });
      if (near(7500, 8600) && hot < 0.98) { const D = spaceAt.clock(g, BED); D.decal([0, -53, 0], [1, 0, 0], [0, 0, -1], (q) => dial(q, look, { hour: 23, minute: 0, glow: 1 - hot }), { layer: 2 }); D.done(); }
      tag(g, look, { at: [640, 6882], text: "11:00", swing: -4, cast: null, on });
    }
  },
};
