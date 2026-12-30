import { arc, clamp, lerp, mod, part, phase, polar, rad, range, smooth, TAU, through } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import LOOK from "./look.mjs";
import { SPROCKET, STRIP, gate, genevaShapes, intermittent, lamp, path, pull, ribbon, shot, slotTurn } from "./parts.mjs";

// A projector's film drive. 4 units are 1 mm. The star turns about 0,0. The driver stands C to the left of it.
// T counts the turns of the driver. The pin is in a slot for the quarter turn from .375 to .625, and that turns the star a quarter.
// As in a real projector the film goes down through the window with its pictures upside down, and the lens turns them over.
// parts.mjs drives film upward, so the machine is handed minus T, and the film's path is laid from the bottom to the top.
const C = 120, S = genevaShapes(C), D = [-C, 0], Q = S.R - S.pin * 1.9, F = STRIP.frame, GATE = 190, FRONT = -121;
const TOP = 760, down = [[SPROCKET, TOP], [SPROCKET, 0], ...arc([0, 0], SPROCKET, 0, rad(-34), 10).slice(1)], WAY = path([...down, ...through([down.at(-1), [18, -96], [6, -190], [30, -330], [90, -520]], 24).slice(1)].reverse());
const LOW = WAY.length - TOP, REST = mod(LOW, F) / F, SLOT = (LOW + GATE) / F - 0.5; // the film below the drum, the part of a frame left over there, and where on the film the window is, in frames
const pinAt = (T) => polar(S.R, (mod(T, 1) - 0.5) * TAU, D), up = ([x, z], y = FRONT) => [x, y, z];
const stage = (g, s) => space(g, { yaw: s.yaw, pitch: s.pitch });
// The shutter: a disc on its own shaft, between the lamp and the opening the film stands in. It turns once for every frame. The wide blade covers the pull, the narrow one doubles the flashes.
const SHUT = { x: -128, z: GATE + 60, r: 80, reach: 60, wide: 57, slim: 20, beam: 9 };
const blade = (T) => { const from = Math.abs(mod(T, 1) - 0.5) * 360; return Math.min(part(from, SHUT.wide - SHUT.beam, SHUT.wide + SHUT.beam), part(180 - from, SHUT.slim - SHUT.beam, SHUT.slim + SHUT.beam)); }; // how much light gets past
/** Turns made so far: where the story stands, plus the running motor on the title and at the end, plus the button. */
function turns(s, env) {
  const go = env.since?.run ?? Infinity, spun = env.hands && go < 60 ? 4 * smooth(clamp(go / 6)) : 0, clock = env.t * 0.28;
  return { T: s.T + s.run * mod(clock, 1) + spun, past: Math.round(s.run * mod(Math.floor(clock), 48)) };
}

export default {
  ask: "What stops the film twenty-four times a second?",
  live: true, still: 0,
  opening: { T: 0.455, yaw: 0, pitch: 0, run: 0, marks: 0, hold: 0, light: 0 },
  frame: [-228, -112, 330, 224], tall: [-232, -190, 336, 380],
  title: { set: { yaw: -24, pitch: 16, run: 1 }, frame: [-216, -120, 330, 232], tall: [-150, -150, 236, 290] },
  beats: [
    { say: "In a projector, a motor turns this iron wheel. It carries a red pin around and around at one steady speed.", at: "r", set: { T: 0.86, yaw: -9, pitch: 7 }, frame: [-228, -112, 330, 224], tall: [-228, -170, 330, 350] },
    { say: "Once in every turn the pin slides into a slot in the brass wheel, and pushes that wheel around with it.", at: "r", set: { T: 1.44, yaw: -9, pitch: 7 }, frame: [-128, -84, 216, 164], tall: [-112, -105, 150, 200] },
    { say: "The red dots are equal steps of time. The pale dots show the brass wheel in the same steps. It starts slowly, rushes through the middle and slows down again, so the film never gets a sudden blow.", at: "l", set: { T: 1.625, marks: 1 }, frame: [-236, -112, 348, 224], tall: [-132, -150, 250, 300] },
    { say: "The pin leaves, and a round shoulder locks the brass wheel.", size: "l", at: "tl", on: "iron", set: { T: 1.93, hold: 1 }, room: [0, 0, 1, 1], frame: [-106.5, -33.4, 106.8, 66.8], tall: [-104, -72, 108, 144] },
    { say: "Behind the brass wheel, on the same shaft, sits a drum with teeth. A quarter turn pulls the film down by four holes. That is one frame.", at: "r", set: { T: 2.51, yaw: -44, pitch: 13 }, frame: [-190, -160, 330, 330], tall: [-180, -230, 320, 460] },
    { say: "For the rest of the turn the film stands still in the window, and the lamp shines through it. A spinning shutter cuts off the light whenever the film moves.", at: "br", room: [0, 0, 1, 1], set: { T: 2.79, yaw: -44, pitch: 13, light: 1 }, frame: [-262, -334, 590, 370], tall: [-206, -345, 330, 440] },
    { say: "The motor never stops. For a quarter of each turn the pin pulls the film. For the rest, the shoulder fills the hollow and holds the film still.", at: "br", room: [0, 0, 0.66, 1], set: { T: 2.79, yaw: -34, pitch: 12, light: 1, run: 1 }, frame: [-262, -334, 420, 530], tall: [-250, -345, 370, 530] },
  ],
  play: { say: "Take the pin around, slowly. Try to catch the film moving while the light is on.", at: "r", set: { T: 2.79, yaw: -34, pitch: 12, light: 1, run: 0 } },
  buttons: [{ name: "run", label: "Run the motor", from: 8, lasts: 6, says: "The pin goes around and around. Each time it pulls the film on by one picture, and the light is covered while it does" }],
  handles: [{ key: "T", min: 0, max: 8, label: "Turns of the pin", value: (s) => (Math.abs(mod(s.T, 1) - 0.5) < 0.125 ? "The pin is in a slot, the film is moving and the light is off" : "The shoulder holds the film still"), from: 8, at: (s, env) => stage(env.g ?? still, s).p(up(pinAt(turns(s, env).T))),
    drag: (p, s) => { const w = stage(still, s); let best = 0, m = 1e9; for (let k = -90; k <= 90; k++) { const q = w.p(up(pinAt(s.T + k / 180))), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; best = k / 180; } } return clamp(s.T + best, 0, 8); } }],
  draw(g, s, env) {
    const { look, view } = env, { T, past } = turns(s, env), u = mod(T, 1), moving = u > 0.375 && u < 0.625, w = stage(g, s);
    const shining = phase(s.light, 0.8, 1), on = shining * blade(T), lit = (slot, at) => (Math.abs(at - SLOT) < 0.5 ? lerp(0.6, 1.16, on) : 0.6), free = 1 - Math.min(phase(u, 0.345, 0.375), 1 - phase(u, 0.625, 0.655));
    const c = w.p([0, 0, 0]); g.glow([c[0] - 40, c[1] - 20], 330, look.film, 0.16);
    if (s.light > 0) {
      const glass = lamp(w, look, { at: [lerp(-700, -252, phase(s.light, 0, 0.8)), 5, GATE - 126.5], h: 230, k: 0.55, tilt: 0, on: shining, stand: false, layer: -3 });
      // the lamp's light narrows to where the shutter cuts it, then opens out to fill the picture
      const near = square(w, glass[0], 15, 15), waist = square(w, SHUT.x, 8, 8), far = square(w, SPROCKET - 3, 42, 30.5), mid = (l) => [0, 1].map((i) => l.reduce((n, q) => n + q[i], 0) / 4), A = mid(near), B = mid(far), half = (mid(waist)[0] - A[0]) / (B[0] - A[0]);
      const ray = (shapes, k) => { if (k > 0) w.paint([-300, 5, GATE], () => g.poly(shapes, { fill: g.linear(A, B, [[0, alpha(look.light, 0.42 * k)], [half, alpha(look.light, 0.78 * k)], [1, alpha(look.light, 0.36 * k)]]) }), { layer: -2 }); };
      ray([hull([...near, ...waist])], shining * (1 - blade(T))); ray([hull([...near, ...waist]), hull([...waist, ...far])], on);
      shutter(w, look, T, 420 * (1 - phase(s.light, 0.1, 0.85)));
      if (on > 0) cone(w, look, [SPROCKET + 13, 42, 30.5], [SPROCKET + 640, 84, 61], [[0, 0.37], [0.25, 0.19], [0.78, 0]], on, 6);
    }
    const flat = 1 - phase(Math.abs(s.yaw), 1, 7); if (flat > 0) { const n = Math.ceil(WAY.length / 14), pts = range(n + 1, (i) => w.p(WAY.at((i / n) * WAY.length).p)); w.paint([0, 90, 0], () => g.line(pts, { stroke: look.edge, thick: 3.4, alpha: flat }).line(pts, { stroke: look.film, thick: 2, alpha: flat }), { layer: 0.5 }); } // the film seen edge on
    ribbon(w, look, WAY, { moved: pull(T) - REST, picture: (q, j) => shot(q, look, { frame: j + past }), lit, layer: 0, see: view });
    gate(w, look, { at: [SPROCKET, 0, GATE], layer: 2 });
    intermittent(w, look, { T: -T, C, toward: 180, layer: 3 });
    // light across the metal, from the upper left, and the rings a lathe leaves, cut to the shape of each wheel
    const cut = (l, a) => l.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), -(x * Math.sin(a) + y * Math.cos(a))]), rings = (at, shape, a, radii, color, layer, dim = 0) => w.decal([at[0], -106.4, at[1]], [1, 0, 0], [0, 0, -1], (q) => q.with({ clip: cut(shape, a) }, () => { q.circle([0, 0], S.R + 2, { fill: q.linear([-62, -62], [62, 62], [[0, alpha(look.light, 0.2)], [0.42, alpha(look.light, 0)], [0.58, alpha(look.edge, 0)], [1, alpha(look.edge, 0.24)]]) }); if (dim > 0) q.circle([0, 0], Q, { fill: q.radial([0, 0], Q, [[0, alpha(look.edge, 0.4 * dim)], [0.6, alpha(look.edge, 0.3 * dim)], [1, alpha(look.edge, 0)]]) }); radii.forEach((r, i) => q.circle([0, 0], r, { stroke: i % 2 ? shade(color, 0.45) : shade(color, -0.45), width: 0.9, alpha: 0.26 })); }), { layer });
    rings(D, S.lock, (u - 0.5) * TAU, [Q - 13, Q - 11.8, Q - 7, Q - 5.8], look.iron, 4.25, s.hold);
    rings([0, 0], S.star, Math.PI * 0.75 - (pull(T) * Math.PI) / 2, [17, 18.2, 22, 23.2, 40, 41.2, 58, 59.2, 74, 75.2], look.brass, 4.35);
    // the pin on its shaft circle, and the wheel, at equal steps of time
    if (s.marks > 0) for (let i = 0; i <= 8; i++) { const v = 0.375 + i / 32, a = s.marks * clamp((T - 1 - v) * 90 + 0.5); if (a <= 0) continue;
      const p = up(pinAt(v)), q = up(polar(S.R + 11, -slotTurn(v)), -106);
      w.paint(p, () => g.circle(w.p(p), 3.1, { fill: look.coat, stroke: look.edge, width: 1, alpha: a }), { layer: 9 }).paint(q, () => g.circle(w.p(q), 2.9, { fill: look.light, stroke: look.edge, width: 1, alpha: a }), { layer: 9 }); }
    // where the shoulder fills the hollow
    if (s.hold > 0) { const h = Math.acos((C * C + Q * Q - S.R * S.R) / (2 * C * Q)), pts = range(41, (i) => w.p(up(polar(Q, lerp(-h, h, i / 40), D), -106.5))), a = s.hold * free; if (a > 0) w.paint([0, -130, 0], () => { g.line(pts, { stroke: look.light, thick: 7, alpha: 0.25 * a, cap: "round" }).line(pts, { stroke: shade(look.light, 0.3), thick: 2.2, alpha: a, cap: "round" }); }, { layer: 9 }); }
    w.done();
  },
  notes: {
    answer: "A Geneva drive. A motor turns a wheel with one pin, and the pin enters a slot in a four-armed wheel, turns it a quarter and leaves. That moves the film one frame. For the rest of the turn a round shoulder fits the hollow of the wheel and holds the film still in the light.",
    meet: [["Geneva watches", "Swiss watchmakers used a wheel of this shape to keep people from winding a mainspring too far. One slot was left closed, so the winding came to a stop."], ["The Maltese cross", "Projectionists call the brass wheel the Maltese cross, or Malteserkreuz in German, because of its four arms. It runs in a bath of oil."], ["A spacecraft at Vesta", "NASA's Dawn probe used a Geneva drive to change the color filters of its camera, one exact step at a time."], ["Upside down", "The pictures go through a projector standing on their heads. The lens turns them the right way up on the screen."]],
    number: ["1/96 s", "The time the film has to move one frame, a quarter of 1/24 of a second. Then it stands still for three times as long."],
    wrong: ["Film slides smoothly past the lamp.", "It moves in jumps, and the wide blade of the shutter hides each one. The narrow blade cuts the light once more, because 48 flashes a second flicker less than 24."],
    about: { name: "Geneva drive", wiki: "https://en.wikipedia.org/wiki/Geneva_drive" }, see: ["watches/escapement", "watches/ratchet"],
  },
};
// A stand-in for the page, so a grip can ask where the pin is without drawing anything.
const still = { px: 1, look: LOOK, env: { view: [0, 0, 1, 1] } };
/** The shutter, lift above its place. The light passes below its shaft. */
function shutter(w, look, T, lift) {
  const at = [SHUT.x, 5, SHUT.z + lift], turn = Math.PI + (mod(T, 1) - 0.5) * TAU, on = (r, a) => [-r * Math.cos(a + turn), r * Math.sin(a + turn)], W = rad(SHUT.wide), N = rad(SHUT.slim), bow = (r, a, b) => range(25, (i) => on(r, lerp(a, b, i / 24)));
  w.cylinder({ at: [at[0] - 34, 5, at[2]], axis: "x", r: 5, h: 34, color: shade(look.iron, 0.1), layer: -1.7 });
  w.extrude({ at, axis: "x", h: 3, color: look.iron, gloss: 0.25, smooth: true, layer: -1.6, shape: [...bow(SHUT.r, -W, W), ...bow(15, W, Math.PI - N), ...bow(SHUT.r, Math.PI - N, Math.PI + N), ...bow(15, Math.PI + N, TAU - W)] });
  w.cylinder({ at: [at[0] + 3, 5, at[2]], axis: "x", r: 10, h: 6, color: look.brass, layer: -1.5 });
}
const square = (w, x, h, k) => [[-h, k], [h, k], [h, -k], [-h, -k]].map(([y, z]) => w.p([x, 5 + y, GATE + z]));
/** The outline around some points, always turning the same way. */
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), side = (l) => { const o = []; for (const q of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(q); } return o.slice(0, -1); };
  return [...side(p), ...side([...p].reverse())];
}
/** Light from one opening to the next. Each end is [x, half its width, half its height], and stops say how strong it is along the way. */
function cone(w, look, [x0, a0, b0], [x1, a1, b1], stops, a, layer) {
  const g = w.g, A = square(w, x0, a0, b0), B = square(w, x1, a1, b1), m = (l) => [0, 1].map((i) => l.reduce((n, q) => n + q[i], 0) / 4), p = m(A), q = m(B);
  w.paint([(x0 + x1) / 2, 5, GATE], () => { const fill = g.linear(p, q, stops.map(([t, k]) => [t, alpha(look.light, k * a)])); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.poly([A[i], A[j], B[j], B[i]], { fill }); } }, { layer });
}
