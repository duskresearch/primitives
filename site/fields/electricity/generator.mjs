import { TAU, clamp, lerp, mod, phase, rad, smooth } from "../../engine/math.mjs";
import { SANS } from "../../engine/draw.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { KNIFE, LAMP, commutator, knife, lamp, post, route, slab, wire } from "./parts.mjs";
import { FLOOR, RINGS, bend, loop, magnets, push, side, strand } from "./_motor.mjs";
import look from "./look.mjs";

const PITCH = 22, stub = { look: { ink: "#000", edge: "#000" } }, NEAR = [-166, 30], RED = shade(look.vermilion, -0.26);
/** On a wide screen the lamp stands beside the machine, on a phone behind it. */
const WIDE = { LA: [430, 70], SW: [445, 262] }, TALL = { LA: [-40, -235], SW: [-30, 452] }, 
  // drop: the switch waits below the page. clear: the lamp has moved off the page, to leave the rings alone on it.
  plan = (env, s = {}) => { const p = env?.tall ? TALL : WIDE, d = 260 * (s.drop ?? 0), c = 340 * phase(s.clear ?? 0, 0.55, 1); return env?.tall ? { LA: [p.LA[0], p.LA[1] - c], SW: p.SW } : { LA: [p.LA[0] + c, p.LA[1]], SW: [p.SW[0] + c, p.SW[1] + d] }; };
const SWING = 4, W = 190, FAST = 900, ARM = 104; // beads each way per half turn, degrees a second in the story, the fastest a hand can go, length of the crank
const cam = (s, g) => space(g ?? stub, { yaw: s.yaw, pitch: PITCH }), stand = (g, at) => space(g ?? stub, { yaw: 0, pitch: PITCH, at });
const crankPin = (deg, y = -344) => [ARM * Math.cos(rad(deg)), y, -ARM * Math.sin(rad(deg))];

/** The two rings on the shaft, their blocks, and the stubs that join them to the loop. The stubs lie behind the rings from every side the page shows. */
function collar(w, K, deg) {
  const c = Math.cos(rad(deg)), z = Math.sin(rad(deg)), y = RINGS;
  w.cylinder({ at: [0, y - 46, 0], r: 6.5, h: 46, axis: "y", color: K.iron });
  for (const q of [-1, 1]) { const l = [[q * 9 * c, y + 40, -q * 9 * z], [q * 13 * c, y + 36, -q * 13 * z], [q * 21 * c, y + 32, -q * 21 * z]].map(w.p); w.paint([0, y + 60, 0], () => w.g.line(l, { stroke: K.edge, thick: 9 + 2.4 * w.g.px }).line(l, { stroke: shade(K.copper, -0.2), thick: 9 })); }
  commutator(w, K, { at: [0, y, 0], angle: deg, whole: true }); w.cylinder({ at: [0, y - 0.6, 0], r: 16.4, h: 0.6, axis: "y", color: K.porcelain, n: 40, depth: w.depth([0, y + 17, 0]) - 4 });
  for (const q of [-1, 1]) w.box({ at: [q * 53, y + (q < 0 ? 7 : 26), -7], size: [16, 14, 14], color: K.brass });
}

/** Angle and speed of the shaft. After a push it runs on, and what slows it is mostly the lamp: take the lamp out of the loop and it coasts five times as long. */
function shaft(s, env) {
  const tau = s.open > 0.06 ? 3.6 : 0.7, sp = env.since?.spin, a0 = s.crank * 360;
  if (Number.isFinite(sp)) { const on = Math.min(sp, 3), off = Math.max(0, sp - 3), w = 430; return { deg: a0 + w * (on - 0.4 * (1 - Math.exp(-on / 0.4)) + tau * (1 - Math.exp(-off / tau))), rate: (w / W) * (1 - Math.exp(-on / 0.4)) * Math.exp(-off / tau) }; }
  if (s.when > 0) { const dt = Math.max(0, env.t - s.when * 1e5), e = Math.exp(-dt / tau); return { deg: a0 + s.speed * FAST * tau * (1 - e), rate: (s.speed * FAST * e) / W }; }
  return { deg: a0 + smooth(s.spin) * (mod(env.t * W + 180, 360) - 180), rate: s.spin };
}

export default {
  ask: "How does turning a crank light a lamp, with no battery anywhere?",
  live: true, still: 0,
  opening: { yaw: -36, crank: 0.07, spin: 1, open: 0, near: 0, bob: 0, move: 0, brake: 0, speed: 0, when: 0, drop: 0, clear: 0 },
  frame: [-330, -310, 1080, 660], tall: [-250, -300, 860, 640],
  title: { set: { drop: 1 }, frame: [-430, -409, 1108, 692], room: [0, 0, 1, 1], tall: [-394, -600, 738, 900], tallRoom: [0.02, 0.25, 0.98, 0.95], at: "tl" },
  beats: [
    { say: "Turn the crank, and the lamp lights.", set: { yaw: -22 }, frame: [-385, -300, 1035, 640], tall: [-405, -600, 760, 1100], at: "tl", room: [0.02, 0.14, 0.98, 0.98] },
    { say: "The loop has no battery, but its copper is already full of electrons that can move. Hold the wire still in front of a magnet, and none of them drift along it.", set: { yaw: 0, spin: 0, near: 1 }, frame: [-212, -4, 86, 53], tall: [-187, 1, 38, 58], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], flood: RED },
    { say: "Move the wire down, and the magnet pushes them along. Up, and they come back.", size: "l", set: { yaw: 0, spin: 0, near: 1, bob: 1 }, at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], flood: RED },
    { say: "Bend the wire into a loop and turn it. One side goes up while the other goes down, so the two pushes send charge the same way around.", set: { yaw: -9, move: 1, crank: -0.05 }, frame: [-222, -165, 440, 330], tall: [-190, -215, 380, 430], at: "l" },
    { say: "Two copper rings turn\nwith the loop. Still blocks\nrub on them, and the charge\npasses to the wires outside.", set: { yaw: 48, crank: 0.25, clear: 1 }, frame: [-44, -55, 360, 225], tall: [36, -165, 190, 300], at: "tr", room: [0, 0, 1, 1] },
    { say: "Half a turn later the two sides have traded places, so the charge in the lamp runs back and forth. Either way it squeezes through the thin wire and heats it until it glows.", frame: [310, -290, 240, 170], tall: [-140, -600, 200, 270], at: "l" },
    { say: "Now charge is moving in the loop, so the magnets push on the loop too, always against the turn, and the crank feels heavy. The light is work your arm has done.", set: { yaw: -24, brake: 1, crank: -0.05 }, frame: [-262, -165, 470, 385], tall: [-235, -190, 430, 470], at: "l" },
  ],
  play: { say: "Turn the crank until the lamp lights. Then open the switch, turn it again, and see how much longer it runs on.", set: { spin: 0, crank: 0.93, yaw: -36, brake: 0 }, frame: [-385, -300, 1035, 640], tall: [-405, -600, 760, 1100], at: "tl", room: [0.02, 0.14, 0.98, 0.94], tallRoom: [0, 0.19, 1, 0.81] },
  handles: [
    { key: "crank", min: 0, max: 1, label: "Crank, one full turn", from: 8, value: (s, env) => { const m = shaft(s, env), r = m.rate; return `Handle at ${Math.round(mod(m.deg, 360))} degrees, ${s.open > 0.06 ? "the switch is open and the lamp is dark" : r > 0.6 ? "the lamp shines" : r > 0.25 ? "the lamp glows" : "too slow to light the lamp"}`; }, at: (s, env) => cam(s).p(crankPin(shaft(s, env).deg)),
      drag: (p, s, env) => { // speed comes from how far the crank went since the last time the hand moved
        const w = cam(s), o = w.p([0, -344, 0]), x = w.p([1, -344, 0]), z = w.p([0, -344, -1]), u = [x[0] - o[0], x[1] - o[1]], v = [z[0] - o[0], z[1] - o[1]], q = [p[0] - o[0], p[1] - o[1]], D = u[0] * v[1] - u[1] * v[0];
        const crank = mod(Math.atan2((u[0] * q[1] - u[1] * q[0]) / D, (q[0] * v[1] - q[1] * v[0]) / D) / TAU, 1), dt = env.t - s.when * 1e5; if (dt < 0.004) return { crank };
        if (dt > 0.4) return { crank, speed: 0, when: env.t / 1e5 };
        const go = (mod(crank - s.crank + 0.5, 1) - 0.5) * 360, was = s.speed * Math.exp(-dt / 0.7); return { crank, speed: clamp(lerp(was, Math.abs(go) / dt / FAST, 1 - Math.exp(-dt / 0.09))), when: env.t / 1e5 };
      } },
    { key: "open", min: 0, max: 1, label: "Switch, from shut to open", from: 8, value: (s) => (s.open < 0.06 ? "Shut, the lamp is in the loop and slows the crank" : `${Math.round(s.open * 62)} degrees open, no charge moves and the crank turns easily`), keeps: true, at: (s, env) => stand(null, plan(env).SW).p(KNIFE.tip(s.open)),
      drag: (p, s, env) => { const a = stand(null, plan(env).SW).p([-78, 0, 52]), open = clamp(Math.atan2((a[1] - p[1]) / Math.cos(rad(PITCH)), p[0] - a[0]) / rad(62)); if (open < 0.06 === s.open < 0.06 || !(s.when > 0)) return { open }; const m = shaft(s, env); return { open, crank: mod(m.deg / 360, 1), speed: clamp((m.rate * W) / FAST), when: env.t / 1e5 }; } },
  ],
  buttons: [{ name: "spin", label: "Crank it for me", from: 8, lasts: 8, says: "The loop spins between the magnets, and the lamp lights" }],
  draw(g, s, env) {
    const { look: K, t, view: v } = env, see = (x0, y0, x1, y1) => v[2] > x0 && v[0] < x1 && v[3] > y0 && v[1] < y1;
    if (s.near > 0.99) return close(g, K, s, t, cam(s, g), v);
    const { LA, SW } = plan(env, s), up = env.tall ? -1 : 1;
    const { deg, rate } = shaft(s, env), shut = s.open < 0.06, run = shut ? -SWING * Math.sin(rad(deg)) : 0, c = Math.cos(rad(deg)), lit = shut ? clamp(rate * rate * 0.92) * (0.84 + 0.16 * Math.cos(rad(2 * deg) - 0.9)) : 0;
    const w = cam(s, g);
    const blade = () => { const q = stand(g, SW); q.shadow([6, -6, 0], 200, 66, 0.5); knife(q, K, { open: s.open, run: -up * run }); q.done(); };
    const P1 = w.p([216, -150, FLOOR + 10]), P2 = w.p([216, -222, FLOOR + 10]), la = stand(null, LA), sw = stand(null, SW), m = la.p(LAMP.minus), p = la.p(LAMP.plus), a = sw.p(KNIFE.left), b = sw.p(KNIFE.right);
    const machine = () => {
      w.shadow([14, -94, FLOOR - 24], 280, 330, 0.55); slab(w, { at: [0, -92, FLOOR - 22], size: [470, 490, 22], r: 34, color: K.porcelain, depth: 1e5 }); w.done();
      magnets(w, K);
      w.cylinder({ at: [0, 118, 0], r: 112, h: 20, axis: "y", color: shade(K.iron, -0.3), n: 72, rim: 0.05 }).cylinder({ at: [0, 100, 0], r: 7, h: 20, axis: "y", color: K.iron });
      loop(w, K, { angle: deg, run }); collar(w, K, deg);
      for (const [q, y, far] of [[-1, -177, -222], [1, -158, -150]]) { const pts = bend([[q * 58, y, 0], [q * 80, y, 0], [q * 80, far, FLOOR + 9], [216, far, FLOOR + 9]], 17); strand(w, K, q < 0 ? pts.reverse() : pts, { thick: 12, run }); }
      w.box({ at: [0, -246, FLOOR], size: [62, 22, 10], color: K.brass }).box({ at: [0, -246, FLOOR + 10], size: [26, 16, -FLOOR + 4], color: K.brass }).cylinder({ at: [0, -256, 0], r: 17, h: 20, axis: "y", color: K.brass });
      w.cylinder({ at: [0, -300, 0], r: 6.5, h: 72, axis: "y", color: K.iron });
      w.extrude({ at: [0, -304, 0], shape: [[-20, -11], [-14, -15], [ARM + 6, -10], [ARM + 14, 0], [ARM + 6, 10], [-14, 15], [-20, 11]], h: 11, axis: "y", turn: [["y", deg]], color: K.brass, layer: 1 }).cylinder({ at: [0, -309, 0], r: 11, h: 6, axis: "y", color: K.iron, layer: 1.1, n: 6 });
      w.lathe({ at: crankPin(deg, -384), axis: "y", profile: [[0, 0], [11, 1], [15, 10], [14, 26], [11, 46], [13, 62], [10, 72], [5, 73], [5, 80]], color: K.vermilion, layer: 1.2 });
      w.done();
    };
    if (see(-420, -260, 420, 400)) machine();
    // ---- wires on the page, then the two posts they start from, the lamp and the switch
    if (env.tall || see(150, -340, 1200, 400)) {
      const wide = up > 0, to = wide ? [P1, [m[0] - 70, P1[1]], [m[0] - 70, m[1]], m] : [P1, [328, P1[1]], [328, p[1]], p], home = wide ? [p, [b[0] + 60, p[1]], [b[0] + 60, b[1]], b] : [m, [-384, m[1]], [-384, a[1]], a], back = wide ? [a, [a[0] - 60, a[1]], [a[0] - 60, P2[1]], P2] : [b, [b[0] + 80, b[1]], [b[0] + 80, P2[1]], P2];
      for (const l of [to, home, back]) wire(g, K, route(l, 32), { run, thick: 12 });
      for (const y of [-150, -222]) post(w, K, { at: [216, y, FLOOR], layer: 3 }); w.done();
      const u = stand(g, LA); u.shadow([10, -8, 0], 150, 130, 0.5); lamp(u, K, { lit, run: up * run }); u.done();
      if (wide) blade();
    }
    if (!see(-420, -260, 420, 400)) return;
    if (env.tall) blade();
    // ---- arrows: the way each side moves, and the push of the magnets against it
    for (const [k, q] of Object.entries(side(deg, -88))) {
      const f = k === "first" ? 1 : -1, d = side(deg + 1, -88)[k], o = w.p(q), e = w.p(d), L = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1, n = [(e[0] - o[0]) / L, (e[1] - o[1]) / L];
      if (s.move > 0.02) push(g, K, [o[0] + n[0] * 12, o[1] + n[1] * 12], [o[0] + n[0] * (12 + 52 * s.move), o[1] + n[1] * (12 + 52 * s.move)], 8);
      const F = -58 * s.brake * c * f, z = Math.sign(F) * 11; if (Math.abs(F) > 4) push(g, K, [o[0], o[1] - z], [o[0], o[1] - z - F], 8);
    }
    if (s.brake > 0.02) w.decal([0, -400, 0], [1, 0, 0], [0, 0, -1], () => { // the way the hand turns the crank
      const e = rad(deg) + 0.42 + 1.15 * s.brake, r = 122; g.arc([0, 0], r, rad(deg) + 0.36, e, { stroke: K.brass, thick: 7 }); g.poly([[r * Math.cos(e) - 13 * Math.cos(e), r * Math.sin(e) - 13 * Math.sin(e)], [(r + 13) * Math.cos(e), (r + 13) * Math.sin(e)], [r * Math.cos(e + 0.2), r * Math.sin(e + 0.2)]], { fill: K.brass, stroke: K.edge, width: 1 });
    }, { layer: 5 }), w.done();
    if (s.near > 0.55) close(g, K, s, t, w, v);
  },
  notes: {
    answer: "The wire is already full of electrons. Turning a loop of it between two magnets carries them past the magnets, and the magnets push them along the wire. Rings and blocks lead them out to the lamp and back. The magnets also push against the turn, so your arm supplies the energy that comes out as light.",
    meet: [
      ["Power stations", "Steam, water or wind does the cranking. In the big ones the magnet turns and the coils stand still, which works as well."],
      ["Bicycle hubs", "A generator in the front wheel lights the lamp. Switch the lamp on and the wheel gets a little harder to turn."],
      ["Electric guitars", "The steel string is magnetized by the pickup under it. As it shakes, it pushes charge back and forth in a coil."],
      ["Bank cards", "The stripe holds tiny magnets. Swiping them past a small coil makes the signal the reader reads."],
    ],
    number: ["1831", "The year Michael Faraday found that moving a magnet and a wire past each other makes current flow. Every power station that spins still works this way. Solar farms don't."],
    wrong: ["A generator makes electricity out of nothing but magnets.", "The electrons were in the wire all along. The magnets only pass on the push from whatever turns the crank, and they don't wear out doing it."],
    about: { name: "Electric generator", wiki: "https://en.wikipedia.org/wiki/Electric_generator" }, see: ["electricity/motor", "electricity/ac-and-dc", "motion/energy"],
  },
};

/** Right up against the north magnet, with one wire in front of it. The push on a charge is speed × magnetism, so the charge has gone as far along as the wire has gone down. */
function close(g, K, s, t, w, v0) {
  const n = smooth(clamp((s.near - 0.55) / 0.45)), ph = t * 2.8 - 0.1, y = 8 * s.bob * Math.sin(ph), v = s.bob * Math.cos(ph), Y = NEAR[1] + 2 + y + (v0[3] - v0[1]) * (1 - n), red = smooth(clamp((s.near - 0.72) / 0.27)), a = [-420, Y], b = [120, Y];
  g.flood(RED, { alpha: red });
  w.decal([-165.8, -80, 0], [1, 0, 0], [0, 0, -1], () => g.type("N", [0, 0], 46, { fill: mix(K.porcelain, RED, 0.1 * red), weight: 600, font: SANS })); w.done(); // the letter printed on the magnet, in its own place
  g.line([[a[0], Y + 5.4], [b[0], Y + 5.4]], { stroke: K.shadow, thick: 8.4, alpha: 0.2 }).line([[a[0], Y + 4.4], [b[0], Y + 4.4]], { stroke: K.shadow, thick: 6, alpha: 0.28 });
  wire(g, K, [a, b], { thick: 8, run: y * 0.29, gap: 8.2, r: 2 });
  if (Math.abs(v) > 0.05) { const x = v0[0] + 6, q = v0[2] - 9; push(g, K, [x, Y + Math.sign(v) * 6], [x, Y + Math.sign(v) * 6 + 10.5 * v], 1.5); push(g, K, [q - 6 * v, Y - 6.8], [q + 6 * v, Y - 6.8], 1.3, K.charge); }
}
