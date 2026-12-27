import { space } from "../../engine/solid.mjs";
import { clamp, lerp, mod, phase, range } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { camera, head, lamp, rig, tripod } from "./parts.mjs";

// One plaster head at 0,0,0, ten units to the centimeter, and three lamps that really stand where they are drawn:
// the direction from the head to each lamp is what lights its planes. x right, y away from the camera, z up.
const R = Math.PI / 180, SIZE = 230, NECK = -0.77 * SIZE, FLOOR = -520, K = 1.5, TURN = -20;
const dir = (yaw, pitch) => [Math.sin(yaw * R) * Math.cos(pitch * R), -Math.cos(yaw * R) * Math.cos(pitch * R), Math.sin(pitch * R)];
const unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
/** On its arm the key light goes around the face like the hand of a clock, 74 degrees off the line to the camera. */
const around = (c) => [Math.sin(74 * R) * Math.cos(c * R), -Math.cos(74 * R), Math.sin(74 * R) * Math.sin(c * R)];

function lights(s) {
  const a = dir(s.kyaw, s.kpitch), b = around(s.clock), key = unit(a.map((v, i) => lerp(v, b[i], s.arm)));
  return {
    key: { d: key, r: lerp(s.kfar, 318, s.arm), power: s.key, haze: s.haze },
    fill: { d: dir(52, 5), r: 390 + 1100 * (1 - s.fill) + 900 * s.away, power: 0.2 * s.fill, haze: 0.5 * s.fill * s.haze },
    back: { d: dir(150, 47), r: 420 + 900 * (1 - s.back) + 1100 * s.away, power: 1.9 * s.back, haze: 0.9 * s.back * s.haze },
  };
}
const spot = (l) => l.d.map((v) => v * l.r);
/** The same direction, as someone at the reader's place sees it. */
const seenFrom = (d, e) => { const near = -d[1], up = d[2] * Math.cos(e) - near * Math.sin(e), to = near * Math.cos(e) + d[2] * Math.sin(e); return { yaw: Math.atan2(d[0], to) / R, pitch: Math.asin(clamp(up, -1, 1)) / R }; };
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: 0, pitch: s.high });

export default {
  ask: "Why does a face on film look round when the screen is flat?",
  opening: { high: 5, kyaw: -48, kpitch: 40, kfar: 420, key: 1, haze: 1, fill: 0, back: 0, away: 0, cam: 0, arm: 0, clock: 142 },
  frame: [-125, -140, 250, 320], tall: [-130, -165, 260, 360],
  title: { set: { kyaw: -78, kpitch: 24, kfar: 1100, back: 1, high: 3 }, frame: [-128, -138, 256, 292], tall: [-125, -170, 250, 370], at: "bl", room: [0.46, 0, 1, 1] },
  beats: [
    { say: "Put one lamp right beside the camera and the whole face gets nearly the same light. It goes flat, like a mask.", at: "r", set: { kyaw: -11, kpitch: 9, kfar: 3200, haze: 0.2 }, frame: [-118, -135, 236, 300], tall: [-125, -160, 250, 350] },
    { say: "Swing that lamp to one side, and the face has shape again.", size: "l", at: "tr", room: [0, 0, 0.62, 1], frame: [-340, -365, 500, 560], tall: [-330, -240, 480, 600] },
    { say: "A surface that faces the lamp is bright. One that turns away is darker. The light draws every bend in the face.", at: "l", set: { haze: 0.6 }, frame: [-78, -46, 108, 92], tall: [-68, -70, 90, 128] },
    { say: "This lamp does most of the work, so it is called the key light. It leaves the far side almost black. A weaker lamp, the fill light, opens up that shadow.", at: "l", set: { fill: 1 }, frame: [-330, -330, 730, 560], tall: [-330, -440, 700, 960] },
    { say: "A third lamp goes behind the head, up high. It draws a bright edge along the top that lifts the head off the dark. This is the back light.", at: "r", set: { fill: 1, back: 1 }, frame: [-150, -420, 420, 560], tall: [-160, -440, 430, 640] },
    { say: "From above, the three lamps stand in a triangle around the face. Key on one side of the camera, fill on the other, back light behind.", at: "l", set: { high: 62, fill: 1, back: 1, cam: 1, haze: 1.5 }, frame: [-440, -470, 900, 1110], tall: [-390, -480, 900, 1110] },
    { say: "The screen is still flat. But the light steps down to dark, the way it does on every ball and apple you have ever seen, so your eye reads depth.", at: "r", set: { fill: 1, back: 1, away: 1, kfar: 1500 }, frame: [-118, -135, 236, 300], tall: [-125, -160, 250, 350] },
  ],
  play: { say: "Drag the lamp around the head until you find the place that makes the face frightening.", at: "l", set: { high: 0, arm: 1, haze: 1, fill: 0, back: 0, away: 0, kfar: 420, cam: 0 }, frame: [-335, -360, 670, 740], tall: [-350, -390, 700, 900] },
  handles: [{ key: "clock", min: 0, max: 360, label: "Where the key light stands around the face, in degrees", from: 8, value: (s) => `light from ${["the right", "the upper right", "above", "the upper left", "the left", "the lower left", "under the chin", "the lower right"][Math.round(s.clock / 45) % 8]}`, at: (s) => view(s).p(spot(lights(s).key)), drag: (p) => mod(Math.atan2(-p[1], p[0]) / R, 360) }],
  draw(g, s, env) {
    const { look } = env, w = view(s, g), L = lights(s), e = s.high * R, stone = shade(look.wood, -0.38);
    // the stage: a round floor, boards, and the light that falls past the head
    w.cylinder({ at: [0, 0, FLOOR - 18], r: 640, h: 18, color: shade(look.velvet, -0.45), n: 120, layer: -9 });
    w.decal([0, 0, FLOOR + 0.2], [1, 0, 0], [0, -1, 0], (q) => {
      q.circle([0, 0], 610, { stroke: look.brass, width: 1.2, alpha: 0.5 });
      q.line(range(21, (i) => { const x = -600 + i * 60, h = Math.sqrt(Math.max(0, 606 ** 2 - x * x)); return [[x, -h], [x, h]]; }), { stroke: look.edge, width: 0.9, alpha: 0.55 });
      for (const l of [L.key, L.fill, L.back]) q.glow([-l.d[0] * 210, l.d[1] * 210], 330, look.light, 0.34 * l.power * phase(s.high, 20, 60));
    }, { layer: -8.9 });
    // the plinth, turned from wood
    w.cylinder({ at: [0, 0, FLOOR], r: 150, h: 22, color: stone, n: 72, layer: -3.5 }).cone({ at: [0, 0, FLOOR + 22], r: 126, top: 98, h: 30, color: stone, layer: -3.4 }).cone({ at: [0, 0, FLOOR + 52], r: 96, top: 86, h: 256, color: stone, layer: -3.3 });
    w.cone({ at: [0, 0, FLOOR + 308], r: 90, top: 116, h: 14, color: stone, layer: -3.2 }).cylinder({ at: [0, 0, FLOOR + 322], r: 122, h: 21, color: stone, n: 72, layer: -3.1 });
    // the head, lit by the lamps where they stand
    w.paint([0, 0, 0], () => head(g, look, { at: w.p([0, 0, 0]), size: SIZE, yaw: TURN, pitch: -s.high, gaze: [0.75, 0], eyes: 0.85, fill: 0.03 + 0.05 * s.fill, lines: 0.2, lamps: [L.key, L.fill, L.back].filter((l) => l.power > 0).map((l) => ({ ...seenFrom(l.d, e), power: l.power })) }), { layer: 0 });
    for (const [name, l] of Object.entries(L)) {
      if (name !== "key" && l.power <= 0.0001) continue;
      const at = spot(l), flat = Math.atan2(-at[1], -at[0]) / R, up = Math.asin(l.d[2]) / R, layer = name === "back" ? -5 : 4 + 2 * phase(s.high, 20, 40) * (name === "key"), c = w.p([0, 0, 0]);
      const glass = lamp(w, look, { at, turn: [["z", flat]], k: K, h: 0, tilt: up, doors: name === "fill" ? 1 : 0.72, on: 1, stand: false, layer, body: name === "key" ? look.brass : shade(look.brass, -0.12) });
      const a = w.p(glass), out = Math.hypot(a[0] - c[0], a[1] - c[1]), n = [-(c[1] - a[1]) / (out || 1), (c[0] - a[0]) / (out || 1)];
      if (out > 60) w.paint([0, 0, 0], () => { for (const [p, q, k] of [[34, 96, 0.17], [46, 122, 0.12], [58, 150, 0.08]]) g.poly([[a[0] + n[0] * p, a[1] + n[1] * p], [c[0] + n[0] * q, c[1] + n[1] * q], [c[0] - n[0] * q, c[1] - n[1] * q], [a[0] - n[0] * p, a[1] - n[1] * p]], { fill: g.linear(a, c, [[0, alpha(look.light, k * 1.9 * l.haze)], [0.55, alpha(look.light, k * 0.8 * l.haze)], [1, alpha(look.light, 0)]]) }); }, { layer: -4.5 });
      if (name === "back") w.paint(glass, () => g.glow(a, 190, look.light, 0.75 * s.back * (1 - 0.6 * phase(s.high, 15, 55))), { layer: layer + 0.2 });
      // the fork that holds it, and its stand
      const off = name === "key" ? s.arm : 0, fork = rig(w, { at, turn: [["z", flat]], k: K, layer: layer - 0.3 });
      fork.tube({ points: [[0, -47, 0], [0, -47, -38], [0, 0, -50], [0, 47, -38], [0, 47, 0]], r: 3.4, color: look.iron });
      const drop = off * 900, foot = FLOOR - drop, top = at[2] - 50 * K - drop;
      if (off < 0.999) {
        w.tube({ points: [[at[0], at[1], foot + 60], [at[0], at[1], top]], r: 6, color: look.iron, layer: layer - 0.5 }).cylinder({ at: [at[0], at[1], lerp(foot, top, 0.55)], r: 11, h: 26, color: look.brass, layer: layer - 0.45 });
        for (const d of [20, 140, 260]) w.tube({ points: [[at[0], at[1], foot + 95], [at[0] + 88 * Math.cos(d * R), at[1] + 88 * Math.sin(d * R), foot]], r: 5, color: look.iron, layer: layer - 0.52 });
      }
    }
    // the arm behind the head that carries the key light all the way around
    if (s.arm > 0) { const p = spot(L.key), near = phase(s.arm, 0.1, 0.4), long = 1 - phase(s.arm, 0.35, 0.9), q = [p[0], lerp(p[1], 150, near) + 0.5, p[2]]; if (long < 0.999) w.tube({ points: [[p[0] * long, 150, p[2] * long], q], r: 8, color: look.iron, layer: -4 }); w.tube({ points: [q, p], r: 8, color: look.iron, layer: -3.9 }).cylinder({ at: [0, 158, 0], axis: "y", r: 34, h: 16, color: look.brass, layer: -3.8 }); }
    // the camera, on its tripod, straight in front
    if (s.cam > 0) { const far = 1 - s.cam, y = -500 - 1500 * far, low = 1700 * far * far; tripod(w, look, { at: [0, y - 60, FLOOR - low], h: FLOOR * -1 - 62, spread: 150, layer: 1 }); camera(w, look, { at: [0, y - 100, -62 - low], turn: [["z", 90]], k: 1.2, layer: 2 }); }
    w.done();
  },
  notes: {
    answer: "A flat screen has no depth, so film crews draw it with light. A strong key light from one side leaves part of the face bright and part dark. A weaker fill light softens the shadows, and a back light edges the head. Your eye reads the steps from light to dark as a round shape. This is three-point lighting.",
    meet: [
      ["The Moon", "At full Moon the Sun shines from behind you and the craters almost vanish. At half Moon the light comes from the side and they stand out."],
      ["Phone flash", "The flash sits right next to the lens, so faces come out flat and pale. A window to one side does a better job."],
      ["Campfire stories", "A flashlight under the chin looks scary because daylight comes from above. All the usual shadows turn upside down."],
      ["Interviews", "Look for a thin bright line on someone's hair or shoulder. There is a lamp behind them, out of the picture. Outdoors it is often the Sun."],
    ],
    number: ["1/2", "The fill is often no more than half as bright as the key. Make them equal and the face goes flat again."],
    wrong: ["The more light on a face, the better you see its shape.", "Light from everywhere makes a face flat. The shadows are what show its shape."],
    about: { name: "Three-point lighting", wiki: "https://en.wikipedia.org/wiki/Three-point_lighting" }, see: ["photography/dynamic-range", "perception/checker-shadow", "optics/reflection"],
  },
};
