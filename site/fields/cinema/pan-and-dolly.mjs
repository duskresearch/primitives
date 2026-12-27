// A little stage: a woman, a lamppost, a town and the moon, each at its true distance. In front of the lens stands a window with the picture in it.
// One straight line runs from the lens past the post to the moon. Turn the camera and the line stays whole. Roll it sideways and the line splits in two.
import { clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import look from "./look.mjs";
import { camera, DEPTH, dolly, GROUND, LENS, person, SET, shot, STRIP } from "./parts.mjs";

// ---- Where everything stands: x right, y away from the camera, z up
const HOME = 135, WIN = 300, S = WIN / LENS, K = 0.62, [PW, PH] = STRIP.pic, HW = (PW / 2) * S, HH = (PH / 2) * S;
const MOON = [205, DEPTH.moon, GROUND + 158], POST = [170, DEPTH.post, GROUND + 79], SHE = 88; // from HOME, post and moon are on one line
const aim = (pan) => { const a = rad(pan); return { f: [Math.sin(a), Math.cos(a)], r: [Math.cos(a), -Math.sin(a)] }; };
const lensAt = (s) => [s.side, 0, GROUND];
/** Where a thing shows up in the picture, in picture units from its middle. */
const seenAt = (q, s) => [((q[0] - s.side) / q[1]) * LENS - Math.tan(rad(s.pan)) * LENS, (-(q[2] - GROUND) / q[1]) * LENS];
/** A point of the picture, out in space on that window */
const onWindow = ([u, v], s) => { const { f, r } = aim(s.pan); return [s.side + f[0] * WIN + r[0] * u * S, f[1] * WIN + r[1] * u * S, GROUND - v * S]; };
const eye = (g, s, tall) => space(g ?? { look, px: 1 }, { yaw: s.yaw * (tall ? 0.6 : 1), pitch: tall ? lerp(28, 46, clamp((s.pitch - 17) / 29)) : s.pitch, // a phone looks from higher up and straighter on
  at: [0, 0] });
const corners = (s, m = 1.1) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => onWindow([(a * PW * m) / 2, (b * PH * m) / 2], s));
/** The page frame that holds these points of the stage, seen from this side. */
const fit = (v, pts, pad = 20, tall = false) => { const w = eye(null, v, tall), q = pts.map((p) => w.p(p)), x = q.map((p) => p[0]), y = q.map((p) => p[1]), a = Math.min(...x) - pad, b = Math.min(...y) - pad; return [a, b, Math.max(...x) + pad - a, Math.max(...y) + pad - b]; };

/** The camera is drawn to be seen from the front. Here we always stand behind it, so its lens and hood are painted before its body, and the near film drum last. */
const fromBehind = (w, base) => new Proxy(w, { get: (o, kind) => typeof o[kind] !== "function" ? o[kind] : (...a) => {
  const last = a.length - 1, i = kind === "decal" ? 4 : last, q = a[i]?.layer != null ? Math.round((a[i].layer - base) * 100) : null; let l = null;
  if (q != null) { if (kind === "lathe") l = -0.7; else if (kind === "face" || kind === "line") l = -0.95 + q / 1000; else if (kind === "decal" && q === 31) l = -0.69; else if (kind === "cylinder" && q === 20) l = 0.24; else if (kind === "decal" && q === 21) l = 0.25; }
  if (l != null) a[i] = { ...a[i], layer: base + l }; return o[kind](...a); } });

const LOW = { yaw: 31, pitch: 19 }, HIGH = { yaw: 0, pitch: 46 }, SIDE = { yaw: -30, pitch: 17 }, HANDS = { yaw: 26, pitch: 31 }, base = { side: HOME, pan: 0, was: 0 }, PAN = { side: HOME, pan: 13.6 }, ROLL = { side: 280, pan: 0 }, WALK = { side: 230, pan: 0 }; // both move the post by the same amount in the picture
const body = (side) => [[side - 60, -90, 0], [side + 60, -90, 0], [side - 60, -60, 200], [side + 60, -60, 200]], far = [[-30, DEPTH.town, 0], [480, DEPTH.town, 0], [205, DEPTH.moon, 350]];

export default {
  ask: "How can you tell if a movie camera turned or moved?",
  opening: { ...base, ...LOW, line: 0, wedge: 0 },
  frame: fit(LOW, [...corners(base), ...body(HOME), [130, DEPTH.moon, 385]], 6), tall: fit(LOW, [...corners(base), ...body(HOME), [130, DEPTH.moon, 340]], 0, true),
  title: { set: { line: 1 }, at: "tr", room: [0.0, 0.135, 0.99, 1.02], tallRoom: [0, 0.285, 1, 1.02] },
  beats: [
    { say: "A window in front of the lens holds the picture. In it, the lamppost stands right in front of the moon.", at: "l", room: [0.42, 0.04, 1.03, 0.99], set: {}, frame: fit(LOW, corners(base), 8), tall: fit(LOW, corners(base), 6, true) },
    { say: "They are in line. One straight line runs from the lens, past the post, to the moon.", at: "r", set: { line: 1 }, frame: fit(LOW, [...body(HOME), ...far], 10), tall: fit(LOW, [...body(HOME), [60, DEPTH.town, 0], [400, DEPTH.town, 0], [205, DEPTH.moon, 350]], 10, true) },
    { say: "Turn the camera. The post slides across the picture, and the moon goes with it. This is a pan.", at: "bl", set: { ...PAN, line: 1 }, frame: fit(LOW, [...corners(PAN), [60, 450, 190]], 4), tall: fit(LOW, corners(PAN), 6, true) },
    { say: "The camera turned, but its lens stayed in the same spot. It is still one line, and nothing comes apart.", at: "r", set: { ...PAN, ...HIGH, line: 1, wedge: 1 }, frame: fit(HIGH, [...body(HOME), [-60, 1050, 0], [560, 1050, 0], [205, 1200, 330]], 10), tall: fit(HIGH, [...body(HOME), [0, 1050, 0], [460, 1050, 0], [205, 1200, 330]], 6, true) },
    { say: "Now roll it sideways, and the post leaves the moon behind.", size: "l", at: "bl", set: { ...ROLL, line: 1 }, frame: fit(LOW, [...corners(ROLL), [60, 450, 190]], 4), tall: fit(LOW, corners(ROLL), 6, true) },
    { say: "This is a dolly. The lens has moved, so the one line has split in two. The line to the near post swung a lot, the line to the far moon half as much.", at: "l", set: { ...ROLL, ...HIGH, line: 1, wedge: 1, was: 1 }, frame: fit(HIGH, [...body(250), [-60, 1050, 0], [560, 1050, 0], [205, 1200, 330]], 10), tall: fit(HIGH, [...body(250), [0, 1050, 0], [460, 1050, 0], [205, 1200, 330]], 6, true) },
    { say: "In a still scene, near things slide past far ones only when the lens itself travels. A dolly feels like walking. A pan feels like turning your head.", at: "r", set: { ...WALK, ...SIDE, line: 1 }, frame: fit(SIDE, [...corners(WALK), [SHE, 450, 190], [170, 600, 200]], 4), tall: fit(SIDE, [...corners(WALK), [SHE, 450, 190]], 0, true) },
  ],
  play: { say: "Swing the window to turn the camera, or roll the cart along its rails. Only one of them can pull the post off the moon.", at: "bl", room: [0.13, 0.03, 1, 0.95], set: { side: 200, pan: 4, ...HANDS, line: 1, wedge: 1 }, frame: fit(HANDS, [...body(40), ...body(300), [205, 1200, 335]], 4), tall: fit(HANDS, [...body(80), ...body(290), [205, 1200, 340]], 4, true) },
  handles: [
    { key: "side", min: 20, max: 320, label: "Roll the camera along its rails", value: (s) => (Math.abs(s.side - HOME) < 5 ? "The post is in front of the moon" : `The post stands to the ${s.side > HOME ? "left" : "right"} of the moon`), from: 8, at: (s, env) => eye(null, s, env?.tall).p([s.side, -46, 24]) },
    { key: "pan", min: -14, max: 16, label: "Turn the camera", value: (s) => `${Math.abs(Math.round(s.pan))} degrees to the ${s.pan < 0 ? "left" : "right"}`, from: 8, at: (s, env) => eye(null, s, env?.tall).p(onWindow([PW / 2 + 2, -PH * 0.32], s)) },
  ],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look } = env, w = eye(g, s, env.tall), { f, r } = aim(s.pan), L = lensAt(s), stand = (y, draw, layer) => w.decal([0, y, GROUND], [1, 0, 0], [0, 0, -1], draw, { layer }), dark = shade(look.wood, -0.45);
    // ---- the stage, back to front
    w.box({ at: [150, 560, -16], size: [1130, 1480, 16], color: mix(look.ground, look.wood, 0.16), layer: -9, edge: null });
    range(24, (i) => w.line([[-415 + i * 47.1, -180, 0], [-415 + i * 47.1, 1300, 0]], { stroke: look.shadow, width: 0.8, alpha: 0.55, layer: -8.9 }));
    w.tube({ points: [[MOON[0], MOON[1] + 4, 0], [MOON[0], MOON[1] + 4, MOON[2] - 60]], r: 4, color: look.iron, layer: -5 });
    stand(DEPTH.moon, (g) => { SET.moon(g, look, {}); g.circle([205, -158], 74, { stroke: look.edge, width: 1.2 }); }, -4);
    stand(DEPTH.town, (g) => g.with({ clip: [[-405, -200], [705, -200], [705, GROUND + 1], [-405, GROUND + 1]] }, () => SET.town(g, look, { span: [-420, 720] })), -3);
    w.box({ at: [150, DEPTH.town + 6, -2], size: [1100, 12, 6], color: dark, layer: -2.9 });
    if (s.wedge > 0) { const h = Math.atan(PW / 2 / LENS), e = (k, d) => { const a = rad(s.pan) + k * h; return [L[0] + (Math.sin(a) / Math.cos(k * h)) * d, (Math.cos(a) / Math.cos(k * h)) * d, 1]; }; const q = [e(0, 0), e(-1, 1040), e(1, 1040)], P = q.map(w.p); w.paint([0, 0, 0], () => g.with({ alpha: s.wedge, clip: [[-415, -180, 0], [715, -180, 0], [715, 1300, 0], [-415, 1300, 0]].map(w.p) }, () => g.poly(P, { fill: g.linear(P[0], [(P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2], [[0, alpha(look.light, 0.34)], [1, alpha(look.light, 0.07)]]) }).line([[P[0], P[1]], [P[0], P[2]]], { stroke: look.light, width: 1, alpha: 0.55 })), { layer: -8 }); }
    for (const x of [-118, 170, 458]) w.shadow([x, DEPTH.post, 0], 30, 14, 0.6);
    stand(DEPTH.post, (g) => { SET.post(g, look, { span: [-150, 480] }); g.rect(170 - 4.4, GROUND - 28 - 158 + 0, 8.8, 16, { fill: look.coat, stroke: look.edge, width: 1 }); }, 0);
    w.shadow([SHE, DEPTH.she, 0], 34, 14, 0.7);
    stand(DEPTH.she, (g) => person(g, look, { at: [SHE, GROUND], stand: 1 }), 2);
    // ---- the window, and the picture in it: a true pinhole view of the stage from where the lens is
    const at = onWindow([0, 0], s), U = [r[0] * S, r[1] * S, 0], turn = [["z", -s.pan]], bar = (o) => w.box({ turn, color: look.brass, layer: 4.1, ...o });
    w.shadow([at[0], at[1] + 10, 0], HW * 1.15, 26, 0.7);
    for (const k of [-1, 1]) { const p = onWindow([k * (PW / 2 + 2.2), 0], s); bar({ at: [p[0], p[1], 3], size: [12, 12, HH * 2 + 30], layer: 4 }); bar({ at: [p[0], p[1], 0], size: [22, 54, 5], layer: 3.9 }); }
    w.decal(at, U, [0, 0, -S], (g) => g.with({ clip: [[-PW / 2, -PH / 2], [PW / 2, -PH / 2], [PW / 2, PH / 2], [-PW / 2, PH / 2]] }, () => {
      const k = LENS / DEPTH.sky; g.with({ at: [-Math.tan(rad(s.pan)) * LENS - (s.side - HOME) * k, 0], scale: k }, () => SET.sky(g, look, { span: [-1300, 1300] }));
      shot(g, look, { cam: { side: s.side, pan: s.pan }, show: ["moon", "town", "post", "she"], stand: 1, x: SHE });
      const m = LENS / DEPTH.post, [px] = seenAt(POST, s); g.rect(px - 4.4 * m, (GROUND - 186) * m, 8.8 * m, 16 * m, { fill: look.coat });
      g.rect(-PW / 2, -PH / 2, PW, PH, { stroke: look.edge, width: 3 });
    }), { layer: 4.05 });
    bar({ at: [at[0], at[1], GROUND + HH], size: [HW * 2 + 24, 12, 10] }); bar({ at: [at[0], at[1], GROUND - HH - 10], size: [HW * 2 + 24, 12, 10] });
    // where the one line ran before the camera rolled: from the old place of the lens, past the post, to the moon
    if (s.was > 0) { const o = [HOME, 0, GROUND], end = o.map((v, i) => v + (MOON[i] - v) * s.was); w.line([o, end], { stroke: look.plaster, width: 2, dash: [7, 6], alpha: 0.9, layer: 2.95 }).paint(o, () => g.circle(w.p(o), 5 * s.was, { fill: look.ground, stroke: look.plaster, width: 1.6 }), { layer: 2.96 }); }
    // ---- the lines: red to the post, yellow on to the moon
    if (s.line > 0) {
      const split = Math.hypot(seenAt(POST, s)[0] - seenAt(MOON, s)[0]), go = (q, color, wide, t0, t1) => { const hole = onWindow(seenAt(q, s), s), part = (a, b, layer) => { const len = (p, o) => Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]), D = len(b, a), k = clamp((s.line * 1500 - len(a, L)) / D); if (k > 0) { w.line([a, a.map((v, i) => v + (b[i] - v) * k)], { stroke: look.edge, width: wide + 1.8, layer, alpha: 0.6 }); w.line([a, a.map((v, i) => v + (b[i] - v) * k)], { stroke: color, width: wide + s.wedge, layer: layer + 0.001 }); } };
        part(L, hole, 4.3 + t0); if (q === MOON) { const mid = hole.map((v, i) => v + (q[i] - v) * clamp((DEPTH.post - hole[1]) / (q[1] - hole[1]))); part(hole, mid, 3 + t0); part(mid, q, -1 + t0); } else part(hole, q, 3 + t0);
        const pop = phase(s.line * 1500, WIN, WIN + 200); if (pop > 0) w.paint(hole, () => g.circle(w.p(hole), (q === MOON ? 3.6 : 6.4) * pop, { fill: color, stroke: look.edge, width: 1.2 }), { layer: 4.4 + t0 }); };
      const apart = clamp(split / 3); go(POST, look.coat, lerp(5, 2.6, apart), 0, 0); go(MOON, look.light, 2.4, 0.01, 0);
      w.dot(MOON, 5 * phase(s.line, 0.8, 1), look.light, { layer: -0.9 });
    }
    // ---- the camera on its cart, on rails that run sideways. It turns about its lens.
    for (const y of [-43, 27]) w.box({ at: [170, y, 3], size: [520, 6, 6], color: look.iron, layer: 5 + (y < 0 ? 0.02 : 0) });
    range(9, (i) => w.box({ at: [-70 + i * 60, -8, 0], size: [14, 104, 3], color: dark, layer: 4.9 }));
    w.shadow([s.side, -8, 3], 70, 44, 0.7);
    dolly(w, look, { at: [s.side, -8, 9], k: K, rolled: s.side / K, layer: 6 });
    w.cylinder({ at: [s.side, 0, 52], r: 9, h: 7, color: look.brass, layer: 6.2 }).box({ at: [s.side - f[0] * 24, -f[1] * 24, 58], size: [84, 20, 6], turn: [["z", 90 - s.pan]], color: look.brass, layer: 6.3 });
    camera(fromBehind(w, 8), look, { at: [s.side - f[0] * 43, -f[1] * 43, 64], turn: [["z", 90 - s.pan]], k: K, crank: 200, hood: true, layer: 8 });
    w.done();
  },
  notes: {
    answer: "Watch something near against something far, both standing still. If they slide across the picture together, the camera turned on the spot, which is a pan. If the near one slides past the far one, the camera itself moved, as it does in a dolly shot. Only a lens in a new place can see things line up in a new way.",
    meet: [
      ["A car window", "Fence posts whip past, a barn drifts and the hills hardly move. That is a dolly shot, and you are the camera."],
      ["Old cartoons", "Animators painted trees, houses and hills on separate sheets of glass and slid them at different speeds, so a flat drawing seemed to be filmed by a moving camera."],
      ["Your own head", "Close one eye and line up a finger with a door frame. Turn your eye and they stay lined up. Move your head sideways and they come apart."],
      ["Film crews", "They keep apart the moves that sound alike. A pan turns left or right, a tilt turns up or down, and rolling sideways is also called a tracking or trucking shot."],
    ],
    number: ["2×", "The moon on this stage is twice as far from the lens as the post, so when the camera rolls it slides half as far across the picture."],
    wrong: ["A pan is any sideways movement of the camera.", "In a pan the camera stays where it is and turns. If it travels, it is a dolly or a tracking shot."],
    about: { name: "Panning (camera)", wiki: "https://en.wikipedia.org/wiki/Panning_(camera)" }, see: ["astronomy/parallax", "photography/perspective-compression", "motion/reference-frames", "cinema/dolly-zoom"],
  },
};
