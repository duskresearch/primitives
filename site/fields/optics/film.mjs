// The Optics page: one wide beam of light, traced ray by ray from the wire of a lamp to the back of an eye.
import { space } from "../../engine/solid.mjs";
import { P, add, clamp, dist, lerp, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { band, block, crests, dust, eye, eyeAt, flatMirror, glassIndex, halo, iris, irisRadius, lamp, lampAt, lens, lensAt, light, mirrorAt, parallel, screen, screenAt, solid, spectrum, spectrumOf, wall } from "./parts.mjs";

// ---- What stands in the way, in the order the light meets it
const DOWN = rad(90), WIDE = 110, GLASS = glassIndex(8); // glass that spreads color eight times as far as window glass does, so the bands part within the page
const LAMP = lampAt({ at: [-460, 0], wide: WIDE });
const M1 = mirrorAt({ at: [40, 0], in: 0, out: rad(125), half: 100 }), M2 = mirrorAt({ at: [-316, 508], in: rad(125), out: rad(20), half: 104 }), M3 = mirrorAt({ at: [210, 700], in: rad(20), out: DOWN, half: 124 });
const box = (c, w, h, a) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => add(c, [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]));
const SLAB = box([210, 1190], 215, 88, rad(26)), upper = [M1, M2, M3, solid(SLAB, 1.52)];
const X = LAMP.rays(1, upper, { far: 300 })[0].at(-1)[0]; // where the beam runs once the block has shifted it
const L1 = lensAt({ at: [X, 1800], dir: DOWN, f: 250, half: 100 }), L2 = lensAt({ at: [X, 2370], dir: DOWN, f: 320, half: 104 });
const IRIS = 2900, TOP = IRIS - 40, HOLE = 17, SMALL = HOLE / 0.86 / irisRadius(1);
const PR = [X + 58, 3530], PRISM = [160, 280, 40].map((a) => polar(178, rad(a), PR)); // turned so the middle color crosses it parallel to its base
const CARD = screenAt({ a: [X + 460, 3745], b: [X + 440, 4245], wide: 190 });

// ---- The light
const white = LAMP.rays(25, [upper, L1, L2, wall([X - 400, IRIS + 90], [X + 400, IRIS + 90], { does: "stop" })]), mid = white[12];
const after = (r, n, nm) => parallel([X - r, TOP], [X + r, TOP], DOWN, n, [solid(PRISM, GLASS), CARD], { nm });
const thin = after(HOLE, 9, 560), colors = spectrumOf((nm) => after(HOLE, 2, nm)), core = after(0, 1, 560)[0];
const run = (path) => path.slice(1).reduce((all, p, i) => [...all, all.at(-1) + dist(path[i], p)], [0]); // distance to each surface
const [, , , D1, D2, D3, DG, , DA, , DB] = run(mid), DI = run(mid).at(-1) - 90, [, P1, , P3] = run(core), DP = DI - 40 + P1, DS = DI - 40 + P3;
const landed = colors.map((x) => P(x.rays[0].at(-1), x.rays[1].at(-1), 0.5)), LAND = P(landed[0], landed.at(-1), 0.5);
const LOOKED = [672, 604, 540, 440].map((nm) => colors.reduce((b, x, i) => (Math.abs(x.nm - nm) < Math.abs(colors[b].nm - nm) ? i : b), 0)), GAZE = landed[LOOKED[2]]; // four points on the band the eye takes in; it looks straight at the green one
const E0 = add(GAZE, [-730, 392]), EYE = eyeAt({ at: E0, dir: Math.atan2(GAZE[1] - E0[1], GAZE[0] - E0[0]), k: 1.6, sees: dist(E0, GAZE) - 198, pupil: 4.6 });
const seen = LOOKED.map((i) => ({ c: colors[i].c, rays: EYE.look(landed[i], 7) }));
const DE = DS + dist(GAZE, EYE.apex), DEND = DS + 60 + run(seen[2].rays[3]).at(-1);

export const spots = { X, D1, D2, D3, DG, DA, DB, DI, DP, DS, DE, DEND, LAND, E0 };

export default {
  flow: true, live: true, still: 3,
  ask: "Light goes straight until something gets in its way. Follow one beam down the page.",
  opening: { d: 0, open: 1, turn: 0 },
  frame: [-300, -180, 460, 480], tall: [-280, -170, 420, 470],
  title: { set: { d: 625 }, frame: [-740, -128, 520, 310], tall: [-732, -150, 340, 500] },
  stops: [
    { stop: "Bouncing light", say: "A mirror sends every ray away at the angle it arrived.", go: 0, set: { d: D1 + 560, turn: 1 }, frame: [-300, -190, 470, 470], tall: [-250, -170, 400, 430], at: "r" },
    { say: "Between one mirror and the next, light runs dead straight. Every corner on its path is a place where it met something.", set: { d: D3 + 330 }, frame: [-480, -120, 820, 980], tall: [-470, -130, 830, 1000], at: "l" },
    { stop: "Bending light", say: "Light slows down in glass, so its waves bunch up. If they arrive at a slant, slowing down turns them.", go: 1, set: { d: DG + 425 }, frame: [-40, 960, 500, 460], tall: [-20, 960, 470, 470], at: "r" },
    { say: "A curved lens turns each ray by its own amount, so they all meet at one point.", set: { d: DA + 415 }, frame: [X - 220, 1700, 440, 420], tall: [X - 180, 1700, 360, 430], at: "l" },
    { say: "Past that point they spread again. A second lens, set at the right distance, sends them on side by side.", set: { d: DB + 260 }, frame: [X - 220, 2030, 440, 480], tall: [X - 180, 2030, 360, 480], at: "r" },
    { stop: "Shaping light", say: "Block part of the beam and you choose what gets through.", go: 2, set: { d: DI + 280, open: 0 }, frame: [X - 230, IRIS - 220, 460, 420], tall: [X - 185, IRIS - 230, 370, 430], at: "l" },
    { stop: "Splitting light", say: "This white light holds every color at once. A prism bends each one by a different amount.", go: 3, set: { d: DS + 60, open: 0 }, frame: [X - 200, PR[1] - 205, 830, 945], tall: [X - 170, PR[1] - 220, 800, 960], at: "r" },
    { say: "Here they land side by side, red to violet, drawn about eight times farther apart than real glass sends them. The prism added nothing: the colors were in the beam all along.", set: { d: DS + 215, open: 0 }, frame: [LAND[0] - 250, LAND[1] - 190, 420, 380], tall: [LAND[0] - 210, LAND[1] - 180, 340, 380], at: "l" },
    { stop: "Seeing", say: "Your own eye does the last of the bending.", go: 4, set: { d: DEND + 80, open: 0 }, frame: [E0[0] - 280, LAND[1] - 130, 1090, 760], tall: [E0[0] - 212, E0[1] - 236, 400, 500], at: "tl", room: [0.03, 0.12, 0.96, 0.99] },
    { say: "The picture lands upside down, smaller than a fingernail. Everything after that is you.", set: { d: DEND + 160, open: 0 }, frame: [EYE.fovea[0] - 46, EYE.fovea[1] - 168, 330, 260], tall: [EYE.fovea[0] - 42, EYE.fovea[1] - 332, 236, 424], at: "l" },
  ],
  draw(g, s, env) {
    const { look, view, t } = env, D = s.d, near = (y0, y1) => view[3] > y0 && view[1] < y1;
    // each thing comes out of the dark as the light gets near it
    const show = (at, far) => smooth(clamp((D - at + far) / 170)), stand = (at, y0, y1, draw, far = 270) => { const a = show(at, far); if (a > 0 && near(y0, y1)) a < 1 ? g.with({ alpha: a }, () => draw(a)) : draw(1); };
    const hole = lerp(HOLE, 62, clamp(s.open)), shut = s.open < 0.001;

    // ---- behind the light
    const post = env.tall ? 190 : 104; // a phone has room for a taller stand
    if (near(-200, 430)) lamp(g, look, LAMP, { part: "back", cut: 1, stand: post, on: clamp(D / 130), t });
    stand(DA, 1660, 1940, () => lens(g, look, L1, { part: "back" })); stand(DB, 2230, 2510, () => lens(g, look, L2, { part: "back" }), 140);
    stand(DS, 3600, 4400, () => screen(g, look, CARD, { foot: 46, show: () => { const k = clamp((D - DS) / 60); if (k) band(g, look, colors, CARD, { strength: k }); } }));
    if (near(E0[1] - 260, E0[1] + 260)) stand(DS + 500, 0, 1e5, () => eye(g, look, EYE, { part: "back" }));

    // ---- the light
    const thru = shut ? thin : after(hole, 9, 560), past = D - DI;
    if (past > 0 && near(IRIS - 60, 3700)) light(g, look, thru, { reach: past + 40, halo: 90, only: (j) => j === 1 });
    if (past > P1 - 40 && near(3300, 4300)) spectrum(g, look, colors, { reach: past + 40 + 80 * clamp((D - DS) / 60) }); // the red has a little farther to go
    if (D > DS + 60) for (const q of seen) light(g, look, q.rays, { reach: D - DS - 60, color: q.c, lines: 0.35, strength: 0.8 });

    // the wide beam lands on the iris, so the iris is painted first and the beam ends in a round patch on its leaves
    stand(DI, IRIS - 200, IRIS + 200, () => {
      const w = space(g, { yaw: -14, pitch: 27, at: [X, IRIS], scale: 0.86 }); iris(w, look, { open: lerp(SMALL, 62 / 0.86 / irisRadius(1), clamp(s.open)) + 0.4, lift: [0, 0, 0], light: 0 }); w.done();
      if (past > 0) g.glow([X, IRIS - 12], 150, look.light, 0.4 * clamp(past / 60));
    });
    if (near(-300, IRIS)) {
      const foot = range(33, (i) => [X + 71 * Math.cos((i / 32) * Math.PI), IRIS - 12 + 32 * Math.sin((i / 32) * Math.PI)]);
      halo(g, look, mid, { wide: 210, strength: 0.3, reach: Math.min(D, DI - 20) });
      g.with({ clip: [[view[0], view[1]], [view[2], view[1]], [view[2], IRIS - 12], ...foot, [view[0], IRIS - 12]] }, () => light(g, look, white, { reach: D }));
      dust(g, look, white, { t, n: 520, reach: Math.min(D, DI - 130) });
    }
    if (near(960, 1420)) crests(g, look, white, { t, gap: 30, reach: D, show: (p) => 0.85 * smooth(clamp((235 - Math.abs(p[1] - 1190)) / 90)) });
    if (D > DA + 250 && near(1950, 2150)) g.glow(L1.focus, 34, look.light, 0.9 * clamp((D - DA - 250) / 60));

    // ---- glass, metal and flesh
    if (near(-200, 430)) lamp(g, look, LAMP, { part: "front", cut: 1, stand: post, on: clamp(D / 130), t });
    if (s.turn > 0 && near(-250, 250)) { // the two equal angles
      const c = M1.at, a0 = Math.PI, a1 = rad(125), m = (a0 + a1) / 2, k = s.turn;
      for (const [p, q] of [[m, a0], [a1, m]]) g.poly([c, ...range(17, (i) => polar(168, lerp(p, q, i / 16), c))], { fill: look.enamel, alpha: 0.34 * k }).arc(c, 168, p, q, { stroke: shade(look.enamel, -0.15), width: 2.4, alpha: k });
      g.line([c, polar(236, m, c)], { stroke: look.ground, width: 2, alpha: 0.85 * k }).line([polar(168, m, c), polar(236, m, c)], { stroke: look.ink, width: 1.4, alpha: 0.8 * k });
    }
    for (const [M, at, glow, y] of [[M1, D1, 1, 0], [M2, D2, 1, 508], [M3, D3, 1, 700]]) stand(at, y - 200, y + 200, () => flatMirror(g, look, M, { glow: glow * clamp((D - at) / 60) }));
    stand(DG, 960, 1420, () => block(g, look, SLAB, { deep: 60 }));
    stand(DA, 1660, 1940, () => lens(g, look, L1, { part: "front" })); stand(DB, 2230, 2510, () => lens(g, look, L2, { part: "front" }), 140);
    stand(DP, 3300, 3760, () => block(g, look, PRISM, { deep: 70, lean: -1 }));
    if (near(E0[1] - 260, E0[1] + 260)) stand(DS + 500, 0, 1e5, () => eye(g, look, EYE, { part: "front" }));
  },
};
