import { space } from "../../engine/solid.mjs";
import { TAU, clamp, mod, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { person, star, stars } from "./parts.mjs";
import { LOOP, PAIR, cloth, detector, falling, field } from "./_gravitational-waves.mjs";

// Two stars circle at [0, 0] on the cloth of space. A ring of beads floats FAR in front of them, facing us, so each ripple passes straight through it.
// Out there a ripple widens what it passes and lowers it, or the other way around: one direction grows while the one across it shrinks.
// The detector stands below all of that on the page, so the camera travels down to it and back up.
const RING = 120, UP = 168, BELOW = 600, DEEP = 770; // the ring's radius, its height above the cloth, and how far under the ring the detector stands on a page and on a phone
const felt = (h) => 0.62 * Math.tanh((1.1 * h) / 0.62); // the stretch as drawn: more ripple is always more stretch, but the ring never turns inside out
const widest = (side, far) => (Math.atan2(-far, side) + (Math.PI * Math.hypot(side, far)) / PAIR.wide) / TAU; // the turn of the stars that brings a ripple's widest moment to the ring
const swing = (t) => mod(t / PAIR.turn + 0.5, 1) - 0.5, BLANK = { look: { ink: "#000", edge: "#000" } };
const view = (s, g) => { const o = space(BLANK, { yaw: 0, pitch: s.pitch }).p([s.side * s.eye, -s.far * s.eye, UP * s.eye]); return space(g ?? BLANK, { yaw: 0, pitch: s.pitch, at: [-o[0], -o[1]] }); };
const AWAY = { eye: 1, hoop: 1, side: -290, far: 1500, lock: 1 }, NEAR = { eye: 1, hoop: 1, side: 330, far: 1050, lock: 1 }, slim = (s, env) => (env.tall ? { ...s, side: s.side * 0.55, turn: s.turn - 0.06 * s.who * (1 - s.run) } : s); // a phone gets the ring closer to the line of the stars, and the stars a little earlier on their way, so they stand clear of each other

export default {
  ask: "How can two stars far away stretch the space around you?",
  live: true, still: 1.1,
  opening: { pitch: 34, eye: 0, side: -290, far: 1500, turn: 0.1, lock: 0, run: 1, front: 4000, wave: 1, dent: 1, hoop: 0, arms: 0, pull: 0, start: 0.3, who: 0, reach: 1100, over: 0, left: 0 },
  frame: [-520, -330, 1040, 660], tall: [-330, -420, 660, 840],
  title: { frame: [-400, -260, 760, 520], tall: [-250, -330, 500, 640], room: [0.18, 0.02, 1, 1] },
  beats: [
    { say: "Two dead stars bend the space around them. Each is heavier than the Sun and only as wide as a city.", at: "tl", set: { pitch: 30, wave: 0, run: 0, turn: 0.04, front: 0, reach: 620, over: 1 }, frame: [-210, -130, 420, 240], tall: [-165, -200, 330, 400] },
    { say: "They circle each other, so the bend never holds still. Every change in it runs outward at the speed of light.", at: "bl", set: { front: 640, pitch: 34 }, frame: [-520, -330, 1040, 600], tall: [-330, -400, 660, 760] },
    { say: "The stars keep turning while the ripples leave, so the pattern winds into a spiral. These are gravitational waves.", at: "l", set: { pitch: 64, reach: 1500, left: 1 }, frame: [-900, -760, 1500, 1400], tall: [-620, -900, 1240, 1700] },
    { say: "Far away, a ring of brass beads floats in empty space.", at: "br", set: { ...AWAY, pitch: 15, run: 0, front: 1080, turn: 0, reach: 820 }, frame: [-190, -330, 640, 480], tall: [-140, -330, 410, 520] },
    { say: "A ripple arrives. Space itself grows wider and less tall, and the loose beads are carried along. The real change is far too small to see, so it is drawn huge here.", at: "l", set: { ...AWAY, pitch: 15, run: 0, turn: 0, reach: 430 }, frame: [-190, -175, 390, 350], tall: [-190, -240, 380, 480] },
    { say: "Then it swaps.\nTall, wide, tall again,\ntwice for every turn\nof the stars.", size: "l", at: "r", set: { ...AWAY, pitch: 15, turn: 0.25, reach: 430 }, frame: [-190, -190, 390, 380], tall: [-190, -240, 380, 480] },
    { say: "To catch a ripple, set up two arms of light at a right angle. Two flashes leave together, bounce off mirrors and come home together. Each pair prints one dot on the tape.", at: "bl", set: { ...AWAY, pitch: 15, turn: 0.25, reach: 430, arms: 1 }, frame: [-275, BELOW - 205, 550, 350], tall: [-255, DEEP - 275, 510, 500] },
    { say: "When a ripple passes, one arm is longer than the other. Its flash comes home late, and the dot splits in two. The first ripple was caught with arms like these in 2015.", at: "bl", set: { ...NEAR, pitch: 23, who: 1, turn: 0, run: 0, arms: 1, pull: 1, start: 0.36, reach: 430 }, frame: [-250, BELOW - 248, 610, 392], tall: [-215, DEEP - 310, 540, 540] },
    { say: "Ripples like these cross you too. Heavy things circle, the bend in space changes, and the change stretches and squeezes every place it reaches.", at: "bl", set: { ...NEAR, pitch: 23, who: 1, turn: 0, run: 0 }, frame: [-520, -350, 700, 530], tall: [-270, -360, 430, 560] },
  ],
  play: { say: "Every ripple costs the stars energy, so in the end they crash into one. Let them fall together, and move the ring to where the last ripples stretch it most.", at: "bl", set: { ...NEAR, pitch: 26, who: 1, run: 1 }, frame: [-560, -440, 760, 640], tall: [-270, -360, 430, 560] },
  buttons: [{ name: "fall", label: "Let them fall together", from: 10, lasts: 14, says: "The two stars have crashed into one. The last ripples have gone by, and the ring is round again" }],
  handles: [{ key: "far", min: 760, max: 1220, label: "Distance of the ring from the stars", from: 10, keeps: true, value: (q, env) => { const s = slim(q, env), r = Math.hypot(s.side, s.far); return `The ring is ${(r / PAIR.wide).toFixed(1)} ripples from the stars, and grows up to ${Math.round(100 * (Math.exp(felt(1.25 / Math.sqrt(1 + (r / PAIR.wide) ** 2))) - 1))} percent wider and taller by turns`; }, at: (q, env) => { const s = slim(q, env); return view({ ...s, far: NEAR.far }).p([s.side + RING * Math.exp(scene(s, env).h), -s.far, UP]); }, drag: (p, s) => { const w = view({ ...s, far: NEAR.far }), a = w.p([0, 0, UP]), b = w.p([0, -1, UP]); return (p[1] - a[1]) / (b[1] - a[1]); } }],
  thumb: 0, strip: [0, 3, 5, 8],
  draw(g, q, env) {
    const s = slim(q, env), { look, t } = env, { u, now, past, gone, spots, half, low, F, h } = scene(s, env), w = view(env.hands ? { ...s, far: NEAR.far } : s, g);
    const [x0, y0, x1, y1] = env.view, W = x1 - x0, H = y1 - y0;
    stars(g, look, { alpha: 0.7 * s.eye, pan: [0, -260 * s.arms] });
    cloth(w, look, F.z, { center: [s.side * s.eye, -s.far * s.eye], reach: s.reach, high: 90, gain: 2.4 / low ** 0.8, alpha: 1 - smooth((s.arms - 0.3) / 0.5) });
    // the stars, and the light they leave behind on their way around
    const lit = clamp(s.dent * 2);
    if (lit > 0.01) {
      if (gone < 1) for (const k of [0, Math.PI]) w.paint([0, 0, 0], () => range(40, (i) => { const a = now.angle + k - ((i / 40) * TAU * 0.4), b = a - (TAU * 0.4) / 40, q = (x) => { const c = polar(half, x); return w.p([...c, F.z(...c) + PAIR.r * 0.6]); }; g.line([q(a), q(b)], { stroke: look.light, thick: 5 * (1 - i / 44), alpha: 0.5 * lit * s.wave * (1 - i / 40) ** 1.4, cap: "butt" }); }), { layer: -2 });
      for (const [i, [x, y]] of spots.entries()) star(w, look, { at: [x, y, F.z(x, y) + PAIR.r * (1 + 0.18 * gone)], r: PAIR.r * (1 + 0.18 * gone), t: t + i * 9, alpha: lit, layer: -1 });
      if (gone > 0) w.paint([0, 0, 0], () => g.glow(w.p([0, 0, 0]), 700 * gone, look.light, 0.9 * Math.exp(-(u - 4.7) * 0.9)), { layer: -1 });
    }
    if (s.hoop > 0.01) hoop(w, look, s, h);
    w.done();
    if (s.arms > 0.01) detector(g, look, { at: [0, env.tall ? DEEP : BELOW], floor: smooth(s.arms / 0.45), pitch: env.tall ? 68 : 36, sx: Math.exp(0.28 * s.pull), sy: Math.exp(-0.28 * s.pull), T: t / LOOP + s.start });
    // calm ground under words at the top and at the side
    const calm = (k, c, r, squash) => k > 0.01 && !env.tall && g.with({ at: c, scale: [1, squash], alpha: k }, () => g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, alpha(look.ground, 0.96)], [0.55, alpha(look.ground, 0.85)], [1, alpha(look.ground, 0)]]) }));
    calm(s.over, [x0 + W * 0.22, y0 + H * 0.15], W * 0.42, 0.33); calm(s.left, [x0 + W * 0.16, y0 + H * 0.5], W * 0.3, 0.6);
  },
  notes: {
    answer: "Heavy things bend the space around them. When two very heavy stars circle each other, that bend keeps changing, and the change runs outward at the speed of light. As each ripple passes, space grows in one direction and shrinks in the other, then swaps. By the time it reaches us the change is far smaller than an atom.",
    meet: [
      ["The first catch, 2015", "Two detectors in the United States, 3,000 kilometers apart, felt the same ripple within a hundredth of a second. It came from two black holes that crashed together 1.3 billion years ago."],
      ["Gold", "In 2017 the ripples from two crashing neutron stars told telescopes where to look. They found the glow of freshly made heavy metals. Crashes like it may have made much of the gold on Earth."],
      ["Your own arms", "Wave your arms and you make gravitational waves too. They are far too weak for anything to notice."],
      ["The whole galaxy", "Astronomers time dead stars that tick like clocks. Tiny shifts in the ticks point to a slow swell of ripples, each one taking years to pass."],
    ],
    number: ["4 km", "The length of each arm of the detector that caught the first ripple. The ripple changed it by hundreds of times less than the width of a proton."],
    wrong: ["A gravitational wave shakes things that sit in space.", "It changes space itself. Beads floating free would feel no push at all, yet the distance between them would grow and shrink."],
    about: { name: "Gravitational wave", wiki: "https://en.wikipedia.org/wiki/Gravitational_wave" }, see: ["spacetime/curved-spacetime", "spacetime/light-clock", "optics/interference"],
  },
};

/** Where the stars are, what the cloth does, and how much the ring is stretched. u: seconds since the stars were let go, or -1. */
function scene(s, { t, since, hands }) {
  const u = since?.fall < 1e6 ? since.fall : -1, base = TAU * (s.turn + s.lock * widest(s.side, hands ? NEAR.far : s.far) + s.run * swing(u >= 0 ? t - u : t)), past = (ago) => { const f = falling(u >= 0 ? u - ago : -ago); f.angle += base; return f; }, now = past(0), gone = u >= 0 ? now.one : 0, half = (PAIR.apart / 2) * now.gap;
  const spots = gone > 0.99 ? [[0, 0, 1.6]] : [0, Math.PI].map((k) => [...polar(half, now.angle + k), 1]), low = clamp(Math.tan(rad(s.pitch)) / 0.66); // seen from low down the cloth is drawn flatter, so no slope hides behind another
  const F = field({ past, stars: spots, dent: 74 * s.dent * low, front: s.front, wave: s.wave, high: 34 * low }); return { u, now, past, gone, spots, half, low, F, h: felt(F.h(s.side, -s.far)) };
}
/** The ring of beads with a patch of ruled space inside it. h is the stretch right now. */
function hoop(w, look, s, h) {
  const { g } = w, sx = Math.exp(h), sz = Math.exp(-h), at = [s.side, -s.far, UP], put = (x, z) => [at[0] + x * sx, at[1], at[2] + z * sz], N = 16, a = s.hoop, edge = Math.sqrt(1 - w.eye[2] ** 2), web = mix(look.web, look.ink, 0.35), c = w.p(at);
  w.paint(at, () => {
    g.with({ alpha: a }, () => g.poly(range(64, (i) => w.p(put(...polar(RING, (i / 64) * TAU)))), { fill: g.radial(c, RING * 1.3, [[0, alpha(mix(look.ground, look.web, 0.16), 0.9)], [1, alpha(mix(look.ground, look.web, 0.42), 0.9)]]) }));
    g.line(range(7, (i) => (i - 3) * 30).flatMap((u) => { const k = Math.sqrt(RING * RING - u * u); return [[put(u, -k), put(u, k)], [put(-k, u), put(k, u)]]; }).map((l) => l.map(w.p)), { stroke: web, width: 1, alpha: a * 0.85, cap: "butt" }); // squares of space, facing us
    g.ellipse(c, RING, RING * edge, { stroke: look.ink, width: 1.2, dash: [2, 5], alpha: 0.6 * a * clamp(Math.abs(h) * 8) });
  }, { layer: 2 });
  if (s.who > 0.01) w.paint(at, () => person(g, look, { at: [c[0] + 3, c[1] + 44], h: 98, pose: "float", alpha: s.who * a }), { layer: 3 });
  for (let i = 0; i < N; i++) { const q = put(...polar(RING, (i / N) * TAU)); w.paint(q, () => g.glow(w.p(q), 26, look.brass, 0.3 * a), { layer: 3 }); w.sphere({ at: q, r: 8.5, color: look.brass, gloss: 0.9, alpha: a, layer: 4 }); }
}
