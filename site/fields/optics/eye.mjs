// One eye, a far mountain and a near ladybug. The eye is Navarro's model of a real one, and every ray is traced through it as drawn,
// so the light lands where the lens truly sends it. All is to scale, 10 units to a millimeter, except that the ladybug sits closer
// than a real eye could manage. The words say so.
import { add, clamp, dist, lerp, polar, range, smooth, sub, turn as spin, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { eye, eyeAt, eyePower, light, parallel } from "./parts.mjs";
import { back, bowl, bug, cap, ladybug, lensEdge, outside, sling } from "./_eye.mjs";

const FRONT = -132.2, NEAR = 400, HARD = eyePower(NEAR / 10); // the front of the eye, the ladybug's distance from it, and the most this lens can do
const need = (near) => Math.min(HARD, eyePower(near / 10)), shown = (near) => 167 / (near + 72); // how big a picture is next to the thing itself
const RING = (tall) => (tall ? [-255, 0] : [0, -285]); // where the lens on its ring is laid out, off to one side of the eye

export default {
  ask: "How can one eye see a far mountain and a near ladybug?",
  opening: { skin: 0, bare: 0, open: 0, D: 0, near: NEAR, far: 1, bug: 0, bend: 0, ghost: 0, insets: 0, auto: 0 },
  frame: [-330, -132, 480, 264], tall: [-135, -300, 270, 450],
  title: { room: [0, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.72], set: { skin: 1, far: 0 }, frame: [-262, -128, 400, 250], tall: [-130, -140, 222, 284] },
  beats: [
    { say: "Cut an eye open and look at it from the side. Light from a far mountaintop comes in at the front and meets in one spot at the back.", at: "bl", set: {} },
    { say: "Most of the bending happens here, at the clear curved front. It is called the cornea, and it never changes shape.", at: "bl", set: { bend: 1 }, frame: [-206, -46, 150, 92], tall: [-60, -196, 120, 170] },
    { say: "Now a ladybug. Its light is still spreading out when it arrives, and the same bend is too weak to bring it together. (The ladybug is drawn far too close.)", at: "bl", set: { far: 0, bug: 1 }, frame: [-650, -180, 800, 340], tall: [-140, -690, 280, 830] },
    { say: "Take off the front half and look in. Light from each point of the ladybug lands on the back wall as a wide patch, so the picture is a blur.", at: "r", set: { open: 1, far: 0, bug: 1 }, frame: [-118, -128, 250, 256], tall: [-112, -130, 206, 260] },
    { say: "Right behind the pupil hangs a second lens, soft and clear. Fine threads hold it all around, tied to a ring of muscle.", at: "l", set: { bare: 1, far: 0, bug: 1 }, frame: [-150, -397, 256, 224], tall: [-387, -118, 214, 236] },
    { say: "When you look at something close, the muscle squeezes. The ring gets smaller, the threads go slack, and the lens springs into a rounder shape.", at: "l", set: { bare: 1, D: need(NEAR), far: 0, bug: 1 } },
    { say: "From the side you can see it bulge past the dashed line, its shape for far things. A rounder lens bends light harder, and that extra bend is all the ladybug needs.", at: "tl", set: { D: need(NEAR), far: 0, bug: 1, ghost: 1 }, frame: [-197, -60, 156, 106], tall: [-62, -146, 124, 150] },
    { say: "The lens bulges, and there is the ladybug, sharp and upside down.", size: "l", at: "r", set: { open: 1, D: need(NEAR), far: 0, bug: 1 }, frame: [-62, -80, 192, 160], tall: [-72, -108, 176, 216] },
  ],
  play: { say: "Slide the ladybug closer, and find where the lens can't keep up.", at: "tl", room: [0, 0.07, 1, 0.98], set: { open: 0, far: 0, bug: 1, auto: 1, near: 470, insets: 1 }, frame: [-790, -400, 930, 540], tall: [-262, -850, 524, 1000] },
  handles: [{ key: "near", min: 150, max: 560, label: "Distance of the ladybug from the eye", value: (s) => `The lens has gone ${Math.round((need(s.near) / HARD) * 100)} percent of the way to its roundest, and the picture is ${s.near >= NEAR - 4 ? "sharp" : s.near > 300 ? "a little blurred" : "badly blurred"}`, from: 9, at: (s, env) => { const x = FRONT - s.near - 71; return env.tall ? [-56, x] : [x, 84]; }, drag: (p, s, env) => FRONT - 71 - (env.tall ? p[1] : p[0]) }],
  thumb: 0, strip: [1, 4, 6, 8],
  draw(g, s, env) {
    // in the small square picture the eyeball fills the middle
    const k = env.thumb ? s.skin : 0;
    if (k > 0) g.with({ at: [-76 * k, -9 * k], scale: 1 + 0.36 * k }, () => scene(g, s, env)); else scene(g, s, env);
  },
  notes: {
    answer: "The clear front of the eye does most of the bending, always by the same amount. Behind the iris hangs a soft lens that can change. At rest, the two together bring far things into focus. To see something close, a ring of muscle squeezes, the threads holding the lens go slack, and it springs rounder. A rounder lens bends light harder, so near things come into focus.",
    meet: [
      ["Reading glasses", "The lens stiffens with age. By about 45 it often can't spring round enough for small print, and many people need glasses to add the missing bend."],
      ["Tired eyes", "Looking far away lets the ring of muscle rest. Looking at a phone keeps it squeezed for as long as you read."],
      ["Under water", "Open your eyes in a pool and all is a blur. Water bends light almost as much as the cornea does, so the cornea loses nearly all its power there."],
      ["Fish and cameras", "Most fish focus by moving a hard round lens back and forth. A camera does the same with glass."],
    ],
    number: ["2/3", "The share of the bending done by the cornea, before light even reaches the lens. The lens does the rest, and it is the only part you can adjust."],
    wrong: ["Your lens does most of the focusing.", "The curved front of the eye does about two thirds of the bending. The lens makes the fine adjustment."],
    about: { name: "Human eye", wiki: "https://en.wikipedia.org/wiki/Human_eye" }, see: ["optics/focus", "optics/blind-spot", "optics/pinhole-camera", "animals/compound-eye"],
  },
};
/** The eye comes apart the way an anatomist's model does. The near half slides off to show it from the side, the front half lifts off to show the
 *  back wall, and the lens on its ring of muscle lies beside it. How far each has come, and how far the eye has turned meanwhile. */
function parts({ skin, open, bare }) {
  const both = open > 0 && bare > 0, o = both ? 1 : open, b = both ? 1 : bare;
  return {
    turn: skin > 0 ? 0.58 * smooth(clamp((skin - 0.45) / 0.55)) : 0.68 * smooth(clamp((o - 0.3) / 0.6)),
    near: skin > 0 ? smooth(clamp((0.45 - skin) / 0.45)) : 1 - smooth(clamp(o / 0.3)), front: smooth(clamp((o - 0.36) / 0.62)), opened: o > 0,
    ring: b > 0, ringTurn: lerp(0.2, 0.76, smooth(clamp((b - 0.3) / 0.7))), // the ring turns toward its side as it leaves
  };
}
function scene(g, s, env) {
  const { look, tall, view } = env, M = parts(s), D = lerp(s.D, need(s.near), s.auto), wayUp = (turn) => (tall ? (Math.PI / 2) * (1 - smooth(clamp((turn - 0.38) / 0.18))) : 0), rot = wayUp(M.turn), W = (p) => spin(p, rot);
  const E = eyeAt({ dir: Math.PI + rot, power: D, pupil: 4, nerve: -1 }), S = rot ? eyeAt({ dir: Math.PI, power: D, pupil: 4, nerve: -1 }) : E, laid = (a, fn) => g.with({ rot: a }, () => fn({ sun: spin([-0.5, -0.62], -a) }));
  const facing = 1 - smooth(clamp((M.turn - 0.06) / 0.3)), red = mix(look.enamel, look.light, 0.32), here = view[3] > -150 && view[2] > -150; // here: the eye itself is on the page
  const rays = E.look(W([FRONT - s.near, 0]), 13), wide = Math.max(...rays.map((r) => dist(r.at(-1), rays[6].at(-1)))), size = shown(s.near), glow = Math.min(60, 190 * g.px);

  if (here) {
    const beam = s.far > 0 ? parallel(W([-1500, -17]), W([-1500, 17]), rot, 13, E.faces) : null, open = M.near > 0 && M.turn === 0;
    if (open) eye(g, look, E, { part: "back" });
    if (beam) { light(g, look, beam, { strength: s.far * facing, lines: 0.5, halo: glow }); if (open) g.glow(beam[6].at(-1), 26, look.light, 0.7 * s.far); }
    if (s.bug > 0 && facing > 0) { light(g, look, rays, { strength: s.bug * facing, color: red, lines: 0.45, halo: glow * 0.7 }); if (open) g.glow(rays[6].at(-1), 22 + 1.6 * wide, red, (0.7 * s.bug) / (1 + wide / 14)); }
    if (open) {
      if (s.bend > 0) for (const i of [0, 3, 9, 12]) { const p = beam[i], d = unit(sub(p[1], p[0])); g.line([p[1], add(p[1], d, 44)], { stroke: look.ink, width: 1.6, dash: [5, 5], alpha: s.bend }); }
      eye(g, look, E, { part: "front" });
      if (s.ghost > 0) ghost(g, look, E, s.ghost);
    }
    if (M.opened && M.turn > 0) laid(rot, (o) => {
      bowl(g, look, S, M.turn, { ...o, color: red, size: 100 * size, spill: wide < 1 ? 0 : wide, paint: (put) => paint(g, look, put, size, wide) }); back(g, look, M.turn);
      if (M.front < 1) g.with({ at: [-340 * M.front, -70 * M.front], rot: -0.2 * M.front }, () => cap(g, look, S, M.turn, o));
    });
    else if (M.near < 1) g.with({ at: [430 * M.near, 60 * M.near] }, () => laid(rot, (o) => outside(g, look, S, M.turn, o)));
    if (s.bug * facing > 0) laid(rot, () => g.with({ at: [FRONT - s.near, 0], alpha: s.bug * facing }, () => ladybug(g, look)));
  }
  if (M.ring) {
    const at = RING(tall);
    if (at[0] + 150 > view[0] && at[0] - 150 < view[2] && at[1] + 150 > view[1] && at[1] - 150 < view[3]) g.with({ at }, () => laid(0, (o) => sling(g, look, eyeAt({ dir: Math.PI, power: D, pupil: 4, nerve: -1 }), M.ringTurn, clamp(D / HARD), o)));
  }
  const show = smooth(clamp(s.insets * 7 - 6));
  if (show > 0) g.with({ alpha: show }, () => {
    const [a, b] = tall ? [[-160, -430], [160, -430]] : [[-168, -262], [30, -262]], r = tall ? 96 : 91, z = tall ? 2 : 1.85;
    detail(g, look, a, r, W([-74, tall ? 47 : -47]), () => { const c = W([-76, 0]); g.with({ at: a, scale: z }, () => g.with({ at: [-c[0], -c[1]] }, () => { eye(g, look, E, { part: "back", vessels: 0 }); light(g, look, rays, { color: red, lines: 0.45 }); eye(g, look, E, { part: "front" }); ghost(g, look, E, 1); })); });
    detail(g, look, b, r, W([104, tall ? -8 : -8]), () => { const flesh = look.enamel; g.circle(b, r, { fill: g.radial(b, r, [[0, mix(look.ground, flesh, 0.62)], [0.6, mix(look.ground, flesh, 0.4)], [1, mix(look.shadow, flesh, 0.2)]]) }); g.with({ at: b, scale: 2.3 }, () => paint(g, look, (p) => p, size, wide, 44)); });
  });
}
/** The picture, upside down, as blurred as the light that makes it. put: from places on the wall to places on the page. */
function paint(g, look, put, size, r, n = 48) {
  const draw = () => bug(g, look, ([u, v]) => put([-u * size, -v * size]), size, r < 2, 0.7 * smooth(clamp((r - 5) / 10))); if (r < 1) return draw();
  for (let i = 0; i < n; i++) { const j = (i * 29) % n; g.with({ at: polar(r * Math.sqrt((j + 0.5) / n), j * 2.39996), alpha: 1 - 0.05 ** (1.5 / n) }, draw); } // copies in mixed order, so no ring of them shows
}
/** The shape of the resting lens, dashed. */
const ghost = (g, look, E, a) => g.poly(lensEdge(eyeAt({ dir: E.dir, power: 0, pupil: 4 })), { stroke: look.ink, width: 1.8, dash: [6, 5], alpha: a });
/** A round magnified detail, tied to the place it shows. */
function detail(g, look, at, r, to, draw) {
  const d = unit(sub(to, at)), ring = range(72, (i) => polar(r, (i / 72) * Math.PI * 2, at));
  g.line([add(at, d, r), to], { stroke: look.ink, width: 1.3, alpha: 0.7 }).circle(to, 3 * g.px, { fill: look.ink });
  g.with({ clip: ring }, () => { g.circle(at, r, { fill: shade(look.ground, -0.3) }); draw(); }); g.circle(at, r, { stroke: look.ink, width: 1.8, alpha: 0.85 });
}
