// The body page: one red blood cell, followed once around. In at the top vein, through the right side of the heart to a lung, back through
// the left side, down the arm to a fingertip, and home. It is all one figure, standing in one drawing. `q` is the place on the way.
import { TAU, add, clamp, hash, lerp, mod, part, phase, polar, rad, range, smooth, spread, sub, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { HEART, airSac, antibody, arm, armAt, beat, bloodColor, bone, brain, breath, cell, diaphragm, figure, gas, germ, germKnobs, grip, heart, lungs, near, nerve, ribbon, ribs, shoulders, spine, stream, track, vessels, wax, whiteCell } from "./parts.mjs";

// ---- The way round. Six stretches; q = 2.4 is 40 hundredths of the way along the third
const SAC = [404, -26], SR = 38, CR = 7.5, BED = SR + 2.4 + CR + 1.2; // one air sac, and the capillary that hugs it
const around = range(61, (i) => polar(BED, rad(lerp(-88, 112, i / 60)), SAC));
const toLung = [...through([[214, -180], [262, -172], [328, -144], [380, -106], around[0]], 9).slice(0, -1), ...around, ...through([around[60], [350, 6], [306, -14], [250, -30]], 9).slice(1)];
const leftSide = through([[250, -30], [205, -44], [150, -57], [118, -58], [106, -26], [104, 30], [98, 84], [76, 92], [54, 34], [34, -34], [20, -68], [-6, -108], [-36, -156], [-46, -206], [-20, -260], [30, -284], [70, -290], [86, -336], [122, -404], [204, -452]], 9);
// around the bone at the end of the finger, in the hand's own units: out along the pad, back under the nail
const LOOP = through([[330, -4], [400, 3], [450, 2], [492, 0], [519, -3], [533, -11], [531, -22], [514, -30], [480, -32], [440, -35], [400, -39], [330, -50]], 14), CUT = 64; // the arm's vessels hand over to the loop at the wrist
const way = (A) => {
  const H = (p) => A.H(...p), out = [...HEART.armArtery, ...A.artery.slice(0, CUT)], home = [...A.vein.slice(0, CUT).reverse(), ...HEART.armVein, [-118, -170], [-118, -84], [-117, -30]], loop = LOOP.map(H);
  const go = through([out.at(-1), H([90, 6]), H([210, -2]), loop[0]], 8), back = through([loop.at(-1), H([210, -56]), H([90, -40]), home[0]], 8);
  return Object.assign([track(HEART.right), track(toLung), track(leftSide), track(out), track([...go, ...loop.slice(1), ...back.slice(1)]), track(home)], { loop: track(loop), go, back });
};
const REACH = -12, PULLED = -78, FOLD = -105, there = armAt({ fore: REACH }), away = armAt({ fore: PULLED }), PRICK = [527, -4], THORN = there.H(...PRICK);
const P2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], box = (c, w, h) => [c[0] - w / 2, c[1] - h / 2, w, h];
const ENDS = [[[330, 8], [400, 9], [470, 9], [506, 7], [528, -1]], [[486, 8.6], [510, 9.5], [521, 8]], [[506, 7], [520, 5.5], [532, 4]]].map((p) => through(p, 8));

// the nerve from the backbone, over the top rib and into the arm
const root = (A) => through([[4, -652], [160, -640], [320, -590], [470, -520], A.nerve[0]], 9);

// ---- The rose
function rose(g, look, px) {
  const leaf = mix(mix(look.guard, look.germ, 0.55), look.edge, 0.5), [x, y] = THORN, stem = through([[x + 64, y + 900], [x + 78, y + 420], [x + 58, y + 60], [x + 62, y - 120], [x + 96, y - 330]], 10), cream = mix(look.bone, look.muscle, 0.1), top = [x + 100, y - 392];
  g.line(stem, { stroke: look.edge, thick: 30 + 2 * px }); for (const [w, off, k] of [[30, 0, -0.34], [27, -1.2, -0.24], [23, -2.6, -0.13], [18, -4.2, -0.03], [12, -5.6, 0.07], [5, -7, 0.18]]) g.line(stem.map((p) => add(p, [off, 0])), { stroke: shade(leaf, k), thick: w });
  for (const [a, b, w] of [[[x + 76, y + 330], [x - 90, y + 240], 52], [[x + 62, y - 130], [x + 226, y - 190], 46]]) { const d = sub(b, a), q = range(13, (i) => add(add(a, d, i / 12), [0, -26 * Math.sin((i / 12) * Math.PI)])); wax(g, ribbon(q, (u) => Math.max(0.5, w * Math.sin(Math.PI * u ** 0.8))), leaf, { depth: 14, steps: 4 }); g.line(q, { stroke: shade(leaf, -0.45), width: 1.2 }); }
  for (const [p, s, k] of [[[x, y], -1, 1], [[x + 118, y + 190], 1, 0.9], [[x + 112, y - 60], 1, 0.7]]) { const r = [x + 62 + s * 8 + (s > 0 ? 4 : 0), p[1] + 14 * k]; wax(g, through([p, [lerp(p[0], r[0], 0.6), p[1] - 1 * k], [r[0], r[1] - 34 * k], [r[0] + s * -4, r[1]], [r[0], r[1] + 26 * k], [lerp(p[0], r[0], 0.55), p[1] + 9 * k]], 8, true), shade(mix(look.muscle, look.germ, 0.3), -0.12), { depth: 8, steps: 5 }); }
  for (let k = 0; k < 5; k++) { const a = 1.57 + (k - 2) * 0.62; wax(g, ribbon(range(9, (i) => polar(40 + i * 14, a + 0.05 * i * Math.sign(k - 2), top)), (u) => Math.max(0.5, 17 * Math.sin(Math.PI * (0.25 + 0.75 * u)))), leaf, { depth: 6 }); }
  for (const [n, r, w, off] of [[5, 74, 66, 0.2], [5, 56, 54, 0.9], [4, 38, 44, 0.4], [3, 20, 32, 1.1]]) for (let k = 0; k < n; k++) { const a = (k / n) * TAU + off, c = polar(r, a, top); wax(g, range(30, (i) => { const u = (i / 30) * TAU; return polar(w * (1 + 0.1 * Math.cos(2 * (u - a)) + 0.05 * Math.sin(3 * u + k)), u, c); }), shade(cream, -0.02 - 0.05 * (r < 40)), { depth: 13, steps: 4 }); }
  g.line(range(46, (i) => polar(3 + i * 0.52, i * 0.31, top)), { stroke: shade(cream, -0.42), width: 1.5 });
}
// ---- The end of the finger, cut open. Drawn in the hand's own units, 30 to a centimeter
function fingertip(g, look, { hole, bead }) {
  const px = g.px, tip = through([[330, -61], [380, -52], [440, -44], [506, -40], [536, -28], [544, -10], [530, 8], [470, 14], [390, 16], [330, 21]], 16), all = [...tip], fat = mix(look.body, look.muscle, 0.3);
  const into = (c) => g.linear([334, 0], [410, 0], [[0, alpha(c, 0)], [1, c]]);
  g.with({ clip: all }, () => {
    g.poly(all, { fill: into(fat) }); for (let i = 0; i < 260; i++) { const p = [392 + hash(i, 1) * 154, -44 + hash(i, 2) * 62], r = 1.4 + hash(i, 3) * 1.7; g.circle(p, r, { fill: shade(fat, 0.07), stroke: shade(fat, -0.22), width: 0.8 }); }
    g.line(tip, { stroke: into(shade(look.muscle, -0.16)), thick: 13 }).line(tip, { stroke: into(mix(look.muscle, look.bone, 0.38)), thick: 7.4 }).line(tip, { stroke: into(mix(look.muscle, look.bone, 0.66)), thick: 2.6 });
  });
  if (hole > 0) g.with({ clip: all, alpha: hole }, () => { const cut = through([[552, -7], [543, -6.6], [539, -5.4], [534, -5.4], [530, -4.4], [525, -4], [529, -3.1], [533, -3], [537, -1.8], [542, -2], [552, -0.9]].map(([x, y]) => add([525, -4], polar(1, 0.21), x - 525).map((v, i) => v + [-0.21, 0.98][i] * (y + 4))), 7); g.poly(cut, { stroke: look.muscle, thick: 1.5 }).poly(cut, { fill: mix(look.deep, look.spent, 0.3), stroke: look.edge, width: 1 }); });
  if (bead > 0) wax(g, range(40, (i) => { const a = (i / 40) * TAU; return [542.6 + 3.4 * bead * (1 + Math.cos(a)) * 0.98 - 1.2, 0.4 + 3.8 * bead * Math.sin(a)]; }), mix(look.spent, look.blood, 0.25), { depth: 1.5, steps: 6 }).ellipse([546.6, -1.3], 0.85 * bead, 0.42 * bead, { fill: shade(look.bone, 0.5), alpha: 0.75 }, 1.1);
  wax(g, through([[488, -43.4], [506, -43], [524, -38.5], [539, -27.5], [533, -27], [519, -35], [504, -39], [488, -40]], 6, true), mix(look.bone, look.muscle, 0.22), { depth: 1.4, width: 1.1 });
  
}

// ---- What happens in the wound. Germs drift in; antibodies leak from the blood and hold on; a white cell swallows a marked one
const GERMS = [[532.6, -2.8, 0.5], [529, 5.2, 2.2], [523.2, 6.4, 0.2], [535.4, 1.4, 1.2]];
function fight(g, look, A, a, t) {
  g.with({ at: A.W, rot: rad(A.fore), alpha: a }, () => {
    whiteCell(g, look, { at: [518.6, 6.2], r: 4, t, reach: { angle: 0.04, k: 0.9 } });
    GERMS.forEach(([x, y, rot], i) => { const G = { at: [x + 0.2 * Math.sin(t * 0.8 + i * 2), y + 0.2 * Math.cos(t * 0.7 + i)], r: 0.74, rot: rot + 0.12 * Math.sin(t * 0.6 + i), shape: "round", t: t + i }; const K = germKnobs(G); germ(g, look, G); [1, 4, 7, 10].forEach((n, j) => { if (i === 3 && j > 1) return; const p = grip(K[(n + i) % 12], 1.15, { side: j % 2 ? 1 : -1, away: i === 3 ? 0.7 + 0.2 * Math.sin(t + j) : 0 }); antibody(g, look, { ...p, shape: "round" }); }); });
    for (const [x, y, q] of [[526, -8.4, 1.1], [512.5, 9.8, 0.3], [534.6, -13.4, 2]]) antibody(g, look, { at: [x + 0.4 * Math.sin(t * 0.5 + x), y + 0.4 * Math.cos(t * 0.6 + y)], r: 1.15, rot: q + 0.3 * Math.sin(t * 0.4 + x) });
  });
}

const LOW = [0.05, 0.075, 0.95, 0.64];
// Between two stops the engine moves the camera in a straight line while it zooms, which loses a fingertip on the way from a whole person to its end.
// This slides the drawing so that every zoom closes in on one point. It is zero at each stop.
const fit = (p, env) => { const [x0, y0, x1, y1] = env.tall ? p.tallRoom : p.room, [x, y, w, h] = env.tall ? p.tall : p.frame, k = Math.min(((x1 - x0) * env.w) / w, ((y1 - y0) * env.h) / h); return { k, x: x + w / 2 + ((0.5 - (x0 + x1) / 2) * env.w) / k, y: y + h / 2 + ((0.5 - (y0 + y1) / 2) * env.h) / k }; };
const glide = (env) => { const P = [film.title, ...film.stops], i = clamp(Math.floor(env.pos ?? 0), 0, P.length - 2), u = clamp((env.pos ?? 0) - i); if (u <= 0 || u >= 1) return [0, 0]; const A = fit(P[i], env), B = fit(P[i + 1], env), v = (smooth(u) + u) / 2, R = A.k / B.k, k = v - (Math.abs(R - 1) < 0.02 ? v : (R ** v - 1) / (R - 1)); return [(B.x - A.x) * k, (B.y - A.y) * k]; };

const film = {
  flow: true, live: true, still: 0.36, cover: 0, thumb: 0,
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "One red blood cell runs a lap of the body in about a minute. It passes pumps, bellows, levers and wires.",
  // q: where the cell is. fore: the angle of the forearm. chest, skin: how much of the figure has appeared. bi, tri: which muscle pulls.
  // wire: the signal. 0 to 1 it climbs to the spine, 1 to 1.4 the order comes back, then the hand moves, and the news goes on to the brain. fight: what follows the thorn. trail: the whole way, lit
  opening: { q: 0.4, fore: -96, chest: 0, skin: 0, bi: 0.6, tri: 0, wire: -0.1, hole: 0, fold: 0, fight: 0, trail: 0, swing: 0, veil: 0 },
  frame: [-215, -330, 430, 590], tall: [-215, -330, 430, 590],
  title: { frame: [-190, -300, 400, 540], tall: [-200, -330, 420, 580], room: [0.34, 0, 1.03, 1], tallRoom: [0.03, 0.07, 0.97, 0.76] },
  stops: [
    { stop: "Pumping", say: "The heart squeezes, and blood has to go somewhere. Flaps that open one way send it forward. The cell to follow is drawn a thousand times too big.", go: 0, set: { q: 0.575 }, frame: [-152, 12, 176, 172], tall: [-130, 0, 140, 190], at: "l", room: [0.42, 0.04, 1, 0.96], tallRoom: LOW },
    { stop: "Breathing", say: "A dome of muscle under the lungs pulls down. The chest gets roomier, and air flows in to fill it.", go: 1, set: { q: 1.2, chest: 1, skin: 1, veil: 1 }, frame: [-520, -560, 1080, 1000], tall: [-500, -590, 1000, 1080], at: "l", room: [0.36, 0.07, 0.97, 0.95], tallRoom: LOW },
    { say: "The air ends up in tiny bubbles. Oxygen slips through the thin wall into the cell, and the cell turns bright red.", set: { q: 1.6, chest: 1, skin: 1 }, frame: [346, -88, 112, 124], tall: [342, -96, 124, 150], at: "r", room: [0, 0, 0.54, 1], tallRoom: [0.05, 0.075, 0.95, 0.74], flood: "body" },
    { say: "Back through the heart, on its other side. The wall is thicker here, because this side pushes blood to the whole body.", set: { q: 2.63, chest: 1, skin: 1 }, frame: [-150, -316, 480, 560], tall: [-120, -330, 380, 570], at: "bl", room: [0, 0, 1, 0.84], tallRoom: [0.05, 0.075, 0.95, 0.74], flood: "body" },
    { stop: "Moving", say: "Muscles can only pull. The one on top bends the elbow. The one underneath pulls it straight again.", go: 2, set: { q: 3.6, chest: 1, skin: 1, fore: REACH, bi: 0, tri: 0, swing: 1 }, frame: [520, -510, 1500, 770], tall: [900, -540, 560, 720], at: "bl", room: [0, 0, 1, 0.82], tallRoom: LOW },
    { stop: "Sensing", say: "A thorn breaks the skin. The nerve ending it touches fires, and a wave of charge sets off up the arm.", go: 3, set: { q: 4.488, chest: 1, skin: 1, fore: REACH, tri: 0.5, wire: 0.02, hole: 1 }, frame: box(there.H(516, -14), 170, 106), tall: box(there.H(510, -14), 88, 134), at: "tl", room: [0.035, 0.33, 0.965, 1], tallRoom: [0.05, 0.36, 0.95, 0.96] },
    { say: "The wave runs up the nerve to the spine. An order comes straight back to the muscle on top: pull.", set: { q: 4.492, chest: 1, skin: 1, fore: REACH, wire: 0.68, tri: 0.3, hole: 1 }, frame: [-160, -920, 3000, 1500], tall: [-100, -900, 1400, 1500], at: "bl", room: [0, 0, 1, 1], tallRoom: [0.05, 0.075, 0.95, 0.74] },
    { say: "The hand pulls away before the brain feels the prick.", set: { q: 4.492, chest: 1, skin: 1, fore: REACH, wire: 2, bi: 1, hole: 1 }, frame: [-420, -1590, 3260, 2060], tall: [-190, -1640, 1810, 1960], at: "br", room: [0, 0.02, 1, 1], tallRoom: [0.05, 0.075, 0.95, 0.74] },
    { stop: "Defending", say: "Germs came in with the thorn. Antibodies, drawn far too big here, fit onto them and hold. A white cell eats what they have marked.", go: 4, set: { q: 4.4985, chest: 1, skin: 1, fore: REACH, wire: 2, bi: 0.7, hole: 1, fight: 1 }, frame: box(away.H(535, -4), 50, 40), tall: box(away.H(526, -4), 32, 42), at: "r", room: [0, 0, 0.74, 1], tallRoom: LOW },
    { say: "The cell has given some of its oxygen to the fingertip and is darker again. About a minute after it left, it is back at the heart.", set: { q: 5.99, chest: 1, skin: 1, fore: REACH, wire: 2, bi: 0.5, fold: 1, hole: 1, fight: 1, trail: 1 }, frame: [-760, -1610, 3640, 2310], tall: [-400, -1620, 1740, 2250], at: "br", room: [0, 0.02, 1, 1], tallRoom: [0.05, 0.075, 0.95, 0.74] },
  ],
  draw(g, s0, env) {
    const by = glide(env), here = { ...env, view: env.view.map((v, i) => v - by[i % 2]) };
    // two stretches are longer than they look: linger in the heart, and again in the finger, so the cell stays on the screen
    const Q = [[0.575, 0.575], [0.9, 0.7], [1.2, 1.2], [2.63, 2.63], [3.1, 3.3], [3.6, 3.6], [4.55, 4.55], [5.26, 4.66], [6, 6]], i = Q.findIndex((q) => s0.q < q[0]), q = i < 1 ? s0.q : lerp(Q[i - 1][1], Q[i][1], (s0.q - Q[i - 1][0]) / (Q[i][0] - Q[i - 1][0]));
    g.with({ at: by }, () => scene(g, { ...s0, q }, here));
  },
};
function scene(g, s, env) {
    const { look, t, px, view } = env, see = (...b) => near(env, ...b), h = beat(t), f = breath(t), sway = s.swing * (0.5 - 0.5 * Math.cos(t * 1.2)), work = 0.5 + 0.5 * Math.sin(t * 1.2);
    const order = clamp((s.wire - 1) / 0.4), news = clamp((s.wire - 1.35) / 1.15), fore = lerp(lerp(s.fore - 44 * sway, PULLED, phase(s.wire, 1.36, 1.72)), FOLD, phase(s.fold, 0.6, 1)), A = armAt({ fore }), W = way(A);
    const k = clamp(Math.floor(s.q), 0, 5), d = (s.q - k) * W[k].L, at = W[k].at(d), o = s.q < 1.42 ? 0 : s.q < 4.3 ? phase(s.q, 1.42, 1.74) : 1 - phase(s.q, 4.484, 4.504);
    const Rv = clamp(12.5 * px, 4.4, 21), tube = clamp(8 * px, 4, 13), size = Math.max(7.6, 2.9 * px), inLung = phase(s.q, 1.05, 1.35) * (1 - phase(s.q, 1.75, 2.02)), inArm = phase(s.q, 2.92, 3.1) * (1 - phase(s.q, 5.8, 6)), tipped = phase(s.q, 4.02, 4.4) * (1 - phase(s.q, 4.6, 4.98)) * (1 - phase(px, 0.2, 1.4));
    const r = (1 + 0.5 * s.trail) * Math.max(lerp(lerp(lerp(13, 6.4, inLung), Rv * 0.84, inArm), 3.3, tipped), 9 * px * phase(px, 0.6, 1.4));
    const hero = () => { g.glow(at.p, r * 3.4, look.blood, lerp(0.42, 0.62, o)); cell(g, look, { at: at.p, r, tilt: 40 + 12 * Math.sin(t * 0.7), rot: 0.35 + 0.3 * Math.sin(t * 0.45) + s.q, oxygen: o }); };
    const go = t * 46 + 14 * h.ventricles, skip = (i, w = r * 1.5) => (k === i ? [d, w] : undefined);
    const inHeart = k === 0 ? (at.p[1] < -98 && s.q < 0.4 ? "back" : at.p[1] < -52 && s.q > 0.6 ? "front" : "chambers") : k === 2 ? (at.p[0] > 176 && at.p[1] > -120 ? "back" : at.p[1] < -52 && (at.p[0] < 40 || at.p[1] < -120) ? "back" : "chambers") : k === 5 && s.q > 5.9 && at.p[1] > -98 ? "chambers" : "";

    // ---- the figure behind everything
    if (s.skin > 0 && px > 0.12) {
      g.with({ alpha: s.skin }, () => { figure(g, look, { pose: A }); const [x0, , x1] = view; if (view[3] > 520) g.rect(x0, 420, x1 - x0, 620, { fill: g.linear([0, 420], [0, 860], [[0, alpha(look.ground, 0)], [1, look.ground]]) }); });
      // on a wide page the words stand where the arm on the left would be
      if (s.veil > 0 && !env.tall) g.rect(view[0], view[1], view[2] - view[0], view[3] - view[1], { fill: g.linear([-590, 0], [-430, 0], [[0, look.ground], [1, alpha(look.ground, 0)]]), alpha: s.veil });
    }
    const deepIn = s.chest * (1 - phase(px, 0.24, 0.42)) * phase(s.q, 1.1, 1.3) * (1 - phase(s.q, 1.9, 2.2)); if (deepIn > 0) g.rect(view[0], view[1], view[2] - view[0], view[3] - view[1], { fill: look.body, alpha: deepIn });
    // ---- the chest
    const wide = px > 0.12, open = s.chest < 1 ? { clip: range(90, (i) => polar(2600 * s.chest ** 2.2, (i / 90) * TAU, [20, 20])) } : {};
    if (wide && s.chest > 0 && see(-640, -780, 660, 900)) g.with(open, () => {
      if (px > 0.45) g.with({ alpha: phase(px, 0.45, 0.95) }, () => shoulders(g, look, { part: "back", dim: 0.42 })); g.with({ alpha: 1 - deepIn }, () => ribs(g, look, { fill: f })); spine(g, look, { y0: -1000, y1: 420 }); if (see(-250, -1500, 250, -1000)) brain(g, look, { at: [0, -1240], scale: 0.95, lit: 0.7 * phase(news, 0.85, 1) });
      lungs(g, look, { fill: f }); diaphragm(g, look, { fill: f });
    });
    // ---- the air sac at the end of one twig
    if (s.chest > 0 && s.q < 3.5 && see(SAC[0] - 190, SAC[1] - 200, SAC[0] + 190, SAC[1] + 190)) g.with({ ...open, alpha: 1 - phase(px, 3.2, 4) }, () => {
      const duct = through([[262, -160], [318, -108], [356, -72], [380, -50]], 8);
      for (const [x, y, q, n] of [[-6, 101, 36, 11], [-92, 72, 33, 10], [-100, -26, 27, 9], [38, -116, 35, 10]]) airSac(g, look, { at: add(SAC, [x, y]), r: q, cells: n, wall: 2.6 });
      g.line(duct, { stroke: look.edge, thick: 25 + 2 * px }).line(duct, { stroke: shade(mix(look.muscle, look.bone, 0.5), 0.05), thick: 25 }).line(duct, { stroke: mix(look.body, look.bone, 0.16), thick: 18 });
      { const n = toLung.length - 1, wide = (u) => CR + 16.5 * (1 - phase(u, 0, 0.36)) + 4.5 * phase(u, 0.8, 1), thick = (u) => 1.5 + 7.1 * (1 - phase(u, 0, 0.36)) + 0.9 * phase(u, 0.8, 1), a = Math.round(n * 0.2), b = Math.round(n * 0.86), cut = (i, j, kind) => ({ pts: toLung.slice(i, j + 1), kind, r: (u) => wide(lerp(i, j, u) / n), wall: (u) => thick(lerp(i, j, u) / n) }); vessels(g, look, [cut(b, n, "vein"), cut(0, a, "artery"), cut(a, b, "capillary")]); }
      stream(g, look, W[1], { r: CR, size: 6, gap: 21, go: go * 0.4, oxygen: (u) => phase(u, 0.42, 0.74), dim: 0.38, skip: skip(1, 13) });
      airSac(g, look, { at: SAC, r: SR, wall: 2.4, cells: 13, from: rad(-122), to: rad(214) }); const mouth = mix(look.body, look.bone, 0.16); g.line([duct.at(-9), add(SAC, [-8, -7])], { stroke: g.linear(duct.at(-5), add(SAC, [-12, -11]), [[0, mouth], [1, alpha(mouth, 0)]]), thick: 18, cap: "butt" });
      if (px < 1) { for (let i = 0; i < 15; i++) gas(g, look, { at: add(SAC, [27 * Math.sin(t * (0.31 + 0.2 * hash(i, 1)) + i * 2.4) * (0.4 + 0.6 * hash(i, 2)), 27 * Math.cos(t * (0.27 + 0.2 * hash(i, 3)) + i * 1.7) * (0.4 + 0.6 * hash(i, 4))]), r: 1.5, rot: t * 0.6 * spread(i, 5) + i }); const a = Math.atan2(at.p[1] - SAC[1], at.p[0] - SAC[0]); if (k === 1 && s.q > 1.36 && s.q < 1.86) for (let i = 0; i < 6; i++) { const u = mod(t * 0.32 + i / 6, 1); gas(g, look, { at: polar(lerp(SR * 0.5, BED - 1, u), a + spread(i, 8) * 0.34 * (1 - u * 0.75), SAC), r: 1.5, rot: a + i + u, alpha: smooth(u * 5) * (1 - phase(u, 0.86, 1)) }); } }
    });
    // ---- the heart and the vessels at the root of the arm
    if (wide && see(-240, -1100, 660, 900)) {
      if (s.chest > 0) g.with(open, () => { vessels(g, look, [{ pts: HEART.armVein, r: (u) => lerp(Rv, 13, phase(u, 0, 0.5)), kind: "vein" }]); if (s.q > 5) stream(g, look, HEART.armVein, { r: 13, size, go, oxygen: 0 }); });
      heart(g, look, { state: h, inside: (layer, rooms) => {
        if (layer === "back") { stream(g, look, HEART.topVein, { r: 22, size, go, oxygen: 0 }); stream(g, look, HEART.lowVein, { r: 19, size, go: -go, oxygen: 0 }); stream(g, look, HEART.aorta, { r: 24, size, go: go * 1.4, dim: 0.34 }); for (const [p, q] of [[HEART.toHead, 12], [HEART.toHead2, 9], [HEART.toArm, 11]]) stream(g, look, p, { r: q, size: Math.min(size, q * 0.7), go, dim: 0.34 }); for (const p of HEART.lungVeins) stream(g, look, p, { r: 12, size: 7, go }); stream(g, look, HEART.lungArteryRight, { r: 17, size, go, oxygen: 0 }); }
        if (layer === "chambers") g.with({ clip: rooms }, () => { stream(g, look, W[0], { r: 34 - 12 * h.ventricles, size: 8.5, gap: 9, go: go * 0.8, oxygen: 0, from: 0.4, to: 0.8, skip: skip(0) }); stream(g, look, W[2], { r: 30 - 13 * h.ventricles, size: 8.5, gap: 9, go: go * 0.8, from: 0.12, to: 0.4, skip: skip(2) }); });
        if (layer === "front") stream(g, look, HEART.lungArtery, { r: 24, size, go: go * 1.2, oxygen: 0 });
        if (layer === inHeart) hero();
      } });
      if (s.chest > 0) g.with(open, () => { vessels(g, look, [{ pts: HEART.armArtery, r: (u) => lerp(11, Rv, phase(u, 0.5, 1)), kind: "artery" }]); stream(g, look, HEART.armArtery, { r: 11, size, go, dim: 0.34 }); });
    }
    // ---- the arm
    if (s.skin > 0 && see(40, -1200, 2700, 700)) g.with({ alpha: s.skin }, () => {
      if (wide) arm(g, look, { pose: A, skin: false, pulls: { biceps: clamp(s.bi + s.swing * work), triceps: clamp(s.tri + s.swing * (1 - work)) } }); if (wide && s.chest > 0) shoulders(g, look, { dim: 0.06 });
      const tip = px < 0.8, thin = clamp(px * 8, 4, 9), slim = (u) => lerp(thin, Rv, phase(u, 0.06, 0.34)), close = 1 - phase(px, 0.45, 0.8), hands = through([A.nerve[CUT], A.H(90, 6), A.H(210, 4), A.H(330, 8)], 8), V = [...W.back, ...W[5].pts.slice(1, CUT + 2)], O = [...W[3].pts.slice(36), ...W.go.slice(1)];
      if (tip) g.with({ at: A.W, rot: rad(fore), alpha: close }, () => fingertip(g, look, { hole: s.hole, bead: s.hole * phase(s.wire, 1.4, 2) }));
      if (wide) { vessels(g, look, [{ pts: V, r: slim, kind: "vein" }]); stream(g, look, track(V), { r: slim, size: (u) => slim(u) * 0.62, gap: Rv * 2, go, oxygen: 0 }); }
      nerve(g, look, [...(s.q > 2.9 ? root(A) : []), ...A.nerve.slice(0, CUT), ...hands], { r: tube });
      if (wide) { vessels(g, look, [{ pts: O, r: (u) => slim(1 - u), kind: "artery" }]); stream(g, look, track(O), { r: (u) => slim(1 - u), size: (u) => slim(1 - u) * 0.62, gap: Rv * 2, go: go * 1.3, dim: 0.34 }); }
      const from = track([...W.go, W.loop.pts[0]]).L;
      if (tip || !wide) for (const [a, b, r, e] of [[[455, -17], [376, -21], 5.4, [8, 10]], [[468, -16.5], [519, -14.5], 4.4, [8, 6.4]]]) g.with({ alpha: wide ? close : 1 }, () => bone(g, look, { a: A.H(...a), b: A.H(...b), r, ends: e }));
      for (const e of ENDS.slice(0, tip ? 3 : 1)) nerve(g, look, e.map((p) => A.H(...p)), { r: clamp(px * 5, 0.85, tube) });
      vessels(g, look, [{ pts: W.loop.pts, r: thin, kind: "capillary", wall: clamp(px * 2.4, 0.9, 3) }]);
      stream(g, look, W.loop, { r: thin, size: Math.max(3.1, thin * 0.62), gap: Math.max(11, thin * 2), go: t * 6, oxygen: (u) => 1 - phase(u, 0.38, 0.62), dim: 0.3, skip: k === 4 ? [d - from, 7.4] : undefined });
    });
    // ---- rose, signals, the fight
    if (s.skin > 0 && see(THORN[0] - 60, THORN[1] - 560, THORN[0] + 360, 900)) g.with({ alpha: s.skin }, () => rose(g, look, px));
    // the wave of charge: up the arm to the spine, back to the muscle, on to the brain
    const top = track([[0, -652], [0, -860], [0, -1090]]);
    if (wide && s.wire > 0) g.with({ alpha: phase(s.wire, 0.05, 0.4) }, () => g.line(top.pts, { stroke: look.edge, thick: 2 * tube + 2 * px }).line(top.pts, { stroke: shade(look.nerve, -0.2), thick: 2 * tube }));
    if (s.wire > 0 && s.fight < 1) {
      const up = track([...ENDS[0].map((p) => A.H(...p)).reverse(), ...through([A.H(330, 8), A.H(210, 4), A.H(90, 6), A.nerve[CUT]], 8), ...A.nerve.slice(0, CUT).reverse(), ...root(A).reverse()]), out = track([...root(A), ...A.nerve.slice(0, 26), ...through([A.nerve[26], add(P2(A.biceps.a, A.biceps.b, 0.44), [0, 10])], 6)]), a = 1 - s.fight, w = clamp(7 * px, 0.8, 15);
      const wave = (T, u, tail, a) => { if (u <= 0 || a <= 0) return; const e = u * T.L, b = Math.max(0, e - tail), n = 18; for (let i = 0; i < n; i++) { const v = (i + 1) / n; if (e - b < 0.01) break; g.line([0, 0.5, 1].map((m) => T.at(lerp(b, e, (i + m) / n)).p), { stroke: look.nerve, thick: w * (0.7 + 0.5 * v), alpha: a * v * v, cap: "butt" }); } if (u < 1) { const { p } = T.at(e); g.glow(p, w * 13, look.nerve, 0.8 * a); g.glow(p, w * 5, look.nerve, 0.9 * a); g.circle(p, w * 0.95, { fill: shade(look.nerve, 0.85), alpha: a }); } };
      wave(up, clamp(s.wire), 700, a * (1 - phase(s.wire, 1, 1.4))); if (s.wire > 1) { wave(out, order, 520, a * (1 - phase(s.wire, 1.4, 1.7))); wave(top, news, 260, a); }
      if (order >= 1) g.glow(P2(A.biceps.a, A.biceps.b, 0.5), 330, look.nerve, 0.35 * a * (1 - phase(s.wire, 1.6, 2)));
    }
    if (s.fight > 0 && px < 0.3) fight(g, look, A, s.fight * (1 - phase(px, 0.12, 0.3)), t);
    if (s.trail > 0) g.rect(view[0], view[1], view[2] - view[0], view[3] - view[1], { fill: look.ground, alpha: 0.36 * s.trail });
    if (s.trail > 0) for (const [i, T] of W.entries()) { const c = (u) => bloodColor(look, i < 1 ? 0 : i === 1 ? phase(u, 0.4, 0.7) : i < 4 ? 1 : i === 4 ? 1 - phase(u, 0.4, 0.6) : 0), n = Math.ceil(T.L / (i === 4 ? 14 : 60)); for (const [w, al] of [[15, 0.1], [8, 0.17], [3, 1]]) for (let j = 0; j < n; j++) g.line([0, 0.25, 0.5, 0.75, 1].map((m) => T.at((T.L * (j + m)) / n).p), { stroke: w < 4 ? shade(c(j / n), 0.12) : c(j / n), width: w, alpha: al * s.trail, blend: w < 4 ? undefined : "screen", cap: "butt" }); }
    if ((k > 2 && inHeart === "") || k === 1 || (k === 2 && inHeart === "") || s.trail > 0.5) hero();
}
export default film;
