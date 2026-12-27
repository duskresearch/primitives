import { TAU, add, clamp, dist, hash, lerp, mod, phase, polar, rad, range, smooth, solve, spread, perp, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { clock, steps, taps } from "../music/_sound.mjs";
import { arm, armAt, beat, cell, figure, hand, heart, HEART, near, track, vessels, wax } from "./parts.mjs";

// Everything stands at its true size around one person: 30 units are 1 centimeter and the heart is at y = 0. Only the artery and the cells are drawn wide.
const BEAT = 0.9, POSE = armAt({ upper: 40, fore: 0 }), { S, E, W, u, v, n, m } = POSE, up = (x, y) => add(add(S, u, x), n, y), fore = (x, y) => add(add(E, v, x), m, y);
// pressure in an arm artery through one beat, in millimeters of mercury. The small dip is the valve at the heart snapping shut
const KNOTS = [[-0.1, 82], [0, 80], [0.06, 82], [0.12, 104], [0.18, 119], [0.23, 120], [0.3, 116], [0.38, 105], [0.42, 99], [0.46, 101], [0.52, 99.5], [0.62, 94], [0.76, 87], [0.9, 82], [1, 80], [1.06, 82]];
const pressure = (x) => { let i = 1; while (i < KNOTS.length - 3 && KNOTS[i + 1][0] < x) i++; const [a, b, c, d] = KNOTS.slice(i - 1, i + 3), h = c[0] - b[0], q = (x - b[0]) / h, m0 = ((c[1] - a[1]) / (c[0] - a[0])) * h, m1 = ((d[1] - b[1]) / (d[0] - b[0])) * h; return clamp((2 * q ** 3 - 3 * q * q + 1) * b[1] + (q ** 3 - 2 * q * q + q) * m0 + (3 * q * q - 2 * q ** 3) * c[1] + (q ** 3 - q * q) * m1, 80, 120); };
const LEVEL = 38.5; // blood climbs 12.8 millimeters for every millimeter of mercury, so 120 is 1.54 meters
// the artery from the heart's arch to the fingers, and a branch that leaves it above the cuff
const MAIN = track(through([[72, -278], [84, -334], [122, -404], [204, -452], [330, -466], [450, -462], [545, -430], up(110, 48), up(260, 54), up(480, 56), up(680, 60), add(E, [0.42, -0.9], 74), fore(170, 46), fore(430, 38), add(W, m, 22), POSE.H(150, -20), POSE.H(340, -22), POSE.H(516, -14)], 10));
const nearest = (p) => { let best = 0, w = 1e9; for (let d = 0; d < MAIN.L; d += 3) { const q = dist(MAIN.at(d).p, p); if (q < w) { w = q; best = d; } } return best; };
const CUFF = [250, 640], dCuff = nearest(up(445, 56)), dFork = nearest(up(120, 48)), dEar = nearest(up(765, 62)), TWIG = track(through([MAIN.at(dFork).p, up(166, 72), up(194, 104), up(206, 140)], 9));
const WIDE = 25, bore = (d) => lerp(11, WIDE, smooth(clamp((d - 250) / 420))) * lerp(1, 0.42, smooth(clamp((d - MAIN.L + 640) / 640)));
const under = (d) => smooth(clamp((215 - Math.abs(d - dCuff)) / 110)); // how fully a place on the artery lies under the cuff
// cells move one ADV to a beat, most of it with the squeeze. KIND of them follow each other, then the row repeats
const STEP = 31, KIND = 10, ADV = STEP * KIND, moved = (x) => 0.72 * phase(x, 0.08, 0.46) + 0.28 * x;
const PASS = range(KIND, (k) => solve((x) => moved(x) - mod((dCuff - k * STEP) / ADV, 1), 0, 1)); // the moment in the beat when each kind goes under the cuff
const letBy = (over) => smooth(clamp((over + 2) / 8)); // the artery opens as its own push passes the cuff's
// the tap a nurse hears: how loud it is, and the moment in the beat when the pinched artery is forced open
const tapOf = (cuff) => ({ loud: clamp((121 - cuff) / 3) * clamp((cuff - 80) / 5), when: solve((x) => pressure(x) - clamp(cuff, 81, 119.5), 0.03, 0.228) });
const GX = 1560, Y0 = 20, MM = 3, gy = (p) => Y0 - p * MM, TUBE = [690, 130], TABLE = [218, 292];

export default {
  ask: "What do the two numbers in a blood pressure reading mean?",
  live: true, still: 0.198,
  opening: { cuff: 0, wrap: 1, ear: 0, mark: 0, col: 0 },
  frame: [-240, -800, 2240, 1080], tall: [420, -790, 1300, 1080],
  title: { set: { cuff: 92 }, frame: [-150, -790, 2060, 1070], tall: [-170, -1500, 1430, 1900], room: [0.04, 0.02, 0.98, 0.7], at: "bl" },
  beats: [
    { say: "The heart squeezes, and a push runs down the artery in the arm. The wall swells, then springs back. The artery and its swelling are drawn larger than life.", set: {}, frame: [1674, -92, 448, 280], tall: [1690, -90, 240, 400], room: [0, 0, 1, 1], at: "tl" },
    { say: "Join a tall glass tube to the artery, and each squeeze would send blood a meter and a half above the heart.", set: { col: 1 }, frame: [-760, -5330, 3300, 5640], tall: [-760, -5060, 3300, 5400], room: [0.16, 0.02, 0.72, 0.99], at: "r" },
    { say: "While the heart refills, the level drops only a third. The stretched artery walls keep pushing.", size: "l", set: { col: 1 }, frame: [420, -4800, 860, 1880], tall: [170, -4950, 1000, 2100], room: [0.34, 0, 1, 1], at: "l" },
    { say: "To measure the push from outside, wrap the arm in a cuff and pump it full of air. The cuff presses harder than the blood does, and the artery is pinched shut.", set: { cuff: 160, wrap: 0 }, frame: [708, -385, 450, 440], tall: [650, -470, 520, 640], room: [0, 0, 0.6, 1], at: "r", low: { frame: [893, -449, 450, 568] } },
    { say: "Air is let out slowly. The silver column shows the cuff's push, the red cell shows the blood's. At 120 blood first slips through, and a nurse hears it tap.", set: { cuff: 117, wrap: 0, ear: 1, mark: 1 }, frame: [700, -600, 970, 900], tall: [850, -800, 820, 1290], room: [0, 0, 0.645, 1], at: "r" },
    { say: "At 80 the cuff can't pinch anymore, and the tapping stops.", set: { cuff: 79, wrap: 0, ear: 1, mark: 1 }, frame: [780, -350, 880, 600], tall: [880, -800, 790, 1240], room: [0, 0.02, 1, 0.76], at: "bl", on: "deep" },
    { say: "The reading is 120 over 80. The top number is the push while the heart squeezes. The bottom one is what the stretched walls keep up while it refills.", set: { cuff: 34, wrap: 0, ear: 1, mark: 1 }, frame: [1456, -395, 215, 228], tall: [1456, -410, 215, 262], room: [0.38, 0, 1, 1], at: "l", buttons: "left" },
  ],
  play: { say: "Drag the silver column down slowly. Find where the tapping starts and where it stops.", set: { cuff: 134, wrap: 0, ear: 1, mark: 1 }, frame: [690, -720, 990, 1010], tall: [850, -800, 820, 1290], room: [0, 0, 0.645, 1], at: "r" },
  handles: [{ key: "cuff", min: 0, max: 200, label: "Pressure in the cuff, in millimeters of mercury", from: 8, at: (s) => [GX, gy(s.cuff)], value: (s) => `The cuff presses with ${Math.round(s.cuff)} millimeters of mercury, and ${s.cuff >= 120 ? "the artery stays pinched shut" : s.cuff > 80 ? "blood slips through once a beat with a tap" : "the artery stays open without a sound"}` }],
  audioLabel: "Hear the taps",
  audio(ac, out) { const tap = taps(ac, out), on = steps(ac); return { update(s, env) { const { loud, when } = tapOf(s.cuff), k = loud * Math.max(s.wrap, clamp(s.ear * 2 - 1)); on("tap", clock(ac, env) / BEAT - when, 1 / BEAT, (at) => { if (k > 0.04) tap({ hz: 150, when: at, loud: k, soft: 0.45 }); }); }, stop() {} }; },
  thumb: 5, strip: [0, 2, 4, 5],
  draw(g, s, env) {
    const { look, t, view } = env, f = mod(t / BEAT, 1), P = pressure(f), push = (P - 80) / 40, open = letBy(P - s.cuff), pinch = 1 - open, share = PASS.map((x) => letBy(pressure(x) - s.cuff)), mean = share.reduce((a, b) => a + b, 0) / KIND;
    const arteryR = (d) => { const free = bore(d) * (1 + 0.24 * push * (d > dCuff ? open : 1)); return lerp(free, 1.6, pinch * under(d)); };
    const steel = mix(look.vein, look.ink, 0.35), mahogany = mix(look.muscle, look.deep, 0.62), cloth = mix(look.vein, look.deep, 0.34);
    // the table they sit at
    figure(g, look, { pose: POSE });
    if (s.col > 0) column(g, look, env, P, s.col);
    if (near(env, -260, -620, 260, 260)) heart(g, look, { state: beat((f + 0.17) * BEAT, BEAT) });
    g.poly([[-9000, TABLE[0]], [9000, TABLE[0]], [9000, TABLE[1]], [-9000, TABLE[1]]], { fill: g.linear([0, TABLE[0]], [0, TABLE[1]], [[0, mix(mahogany, look.muscle, 0.16)], [1, mix(mahogany, look.muscle, 0.34)]]) });
    g.rect(-9000, TABLE[1], 18000, 9000, { fill: look.deep }).line([[-9000, TABLE[1]], [9000, TABLE[1]]], { stroke: mix(look.muscle, look.bone, 0.3), width: 1.6 }).line([[-9000, TABLE[0]], [9000, TABLE[0]]], { stroke: look.edge, width: 1.2 });
    // air hose, from the cuff around behind the elbow to the gauge
    const hose = (p) => g.line(p, { stroke: look.edge, thick: 27, cap: "round" }).line(p, { stroke: mix(look.deep, look.vein, 0.34), thick: 23, cap: "round" }).line(p.map(([x, y]) => [x - 3, y - 5]), { stroke: mix(look.deep, look.ink, 0.45), thick: 4, cap: "round", alpha: 0.6 });
    if (near(env, 780, 0, 1800, 300)) hose(through([up(560, -150), [884, 130], [930, 214], [1040, 244], [1200, 240], [1520, 236]], 9));
    if (near(env, 1440, -860, 1700, 260)) gauge(g, look, s, P, { steel, mahogany });
    if (near(env, 1000, 0, 2700, 400)) { g.shadow([1640, 246], 520, 20, 0.5); g.shadow([2230, 236], 280, 16, 0.4); }
    // the arm, its bones and its artery
    arm(g, look, { pose: POSE, muscles: false, bones: true });
    if (near(env, 1900, 0, 2700, 400)) hand(g, look, { pose: POSE, bones: false, skin: false });
    const all = view[2] - view[0] > 2600, D = range(all ? 90 : 190, (i, k = all ? 90 : 190) => (i / (k - 1)) * MAIN.L).filter((d) => { const p = MAIN.at(d).p; return p[0] > view[0] - 80 && p[0] < view[2] + 80; });
    if (D.length > 2) {
      const pts = D.map((d) => MAIN.at(d).p), at = (x) => D[0] + x * (D.at(-1) - D[0]);
      vessels(g, look, [{ pts: range(24, (i) => TWIG.at((i / 23) * TWIG.L).p), r: (x) => lerp(13, 6, x) * (1 + 0.15 * push), kind: "artery" }, { pts, r: (x) => arteryR(at(x)), wall: (x) => 8 * lerp(bore(at(x)) / WIDE, 1, 0.3) * (1 + 0.5 * pinch * under(at(x))), kind: "artery" }]);
      const drop = (T, d, id, a, r) => { if (a < 0.02 || d < 0 || d > T.L) return; const { p, dir } = T.at(d); if (p[0] < view[0] - 20 || p[0] > view[2] + 20 || p[1] < view[1] - 20 || p[1] > view[3] + 20) return; const size = Math.min(10.5, r * 0.62); cell(g, look, { at: add(p, perp(dir), spread(id, 5) * Math.max(0, r - size) * 0.8), r: size * (0.9 + 0.2 * hash(id, 3)), tilt: 14 + 44 * hash(id, 1), rot: hash(id, 2) * TAU, dim: 0.06 + 0.24 * hash(id, 4), alpha: a }); };
      const N = Math.ceil(MAIN.L / STEP) + KIND, lone = 1 - mean;
      for (let i = -KIND; i < N; i++) {
        const d = i * STEP + moved(f) * ADV, k = mod(i, KIND), w = d > dFork ? share[k] : 1, end = clamp((MAIN.L - d) / 60) * clamp(d / 40);
        drop(MAIN, d, k, w * end, arteryR(clamp(d, 0, MAIN.L))); if (d > dFork) drop(TWIG, d - dFork, k, (1 - w) * clamp((TWIG.L - (d - dFork)) / 70), 8);
        // blood that is held on either side of the cuff only rocks with the beat
        const q = i * STEP + 14 + (i * STEP < dCuff ? 9 * push : 0); if (q > dFork + 20 && lone > 0) drop(MAIN, q, k + 20, lone * end * (1 - under(q)), arteryR(clamp(q, 0, MAIN.L)));
      }
    }
    if (near(env, 600, -520, 1200, 300)) wrapped(g, look, s, cloth, steel, open);
    if (near(env, 780, 0, 1300, 420)) { const b = [1118, 262]; hose(through([up(480, -158), [842, 60], [838, 190], [900, 268], [1030, 266]], 9)); g.shadow([b[0] + 6, b[1] + 26], 92, 12, 0.5); wax(g, through([[-98, -9], [-72, -13], [-48, -30], [10, -37], [66, -27], [88, 0], [66, 27], [10, 37], [-48, 30], [-72, 13], [-98, 9]].map((p) => add(b, p)), 7, true), mix(look.deep, look.vein, 0.34), { depth: 14, steps: 5 }); wax(g, through([[86, -9], [108, -9], [108, 9], [86, 9]].map((p) => add(b, p)), 5, true), steel, { depth: 5 }); }
    if (s.ear > 0) listen(g, look, s, f, steel);
  },
  notes: {
    answer: "They are the strongest and the weakest push of your blood in one heartbeat. The top number, called systolic, is the push while the heart squeezes. The bottom one, diastolic, is the push left while the heart refills, kept up by stretched artery walls springing back. Both are measured in millimeters of mercury, the height of silver liquid that push can hold up.",
    meet: [["A horse and a glass tube", "In a book of 1733 Stephen Hales, an English clergyman, told how he had joined a glass tube to a horse's artery years before. The blood climbed more than 2 meters."], ["The cuff on your arm", "Automatic machines have no ears. They feel the tiny shaking of the cuff's own air as the artery opens and shuts."], ["Standing up fast", "Blood sinks toward your legs, so the push in your head drops for a moment. That is why the room can go dim."], ["Giraffes", "Their blood pressure is about twice ours, because the blood has to climb a 2 meter neck to reach the brain."]],
    number: ["1.5 m", "How high the top number, 120, could lift a column of your blood. The same push holds up only 12 centimeters of mercury."],
    wrong: ["Between beats the pressure falls to zero.", "It falls by about a third. The heart stretches the artery walls, and they keep squeezing the blood along until the next beat."],
    about: { name: "Blood pressure", wiki: "https://en.wikipedia.org/wiki/Blood_pressure" }, see: ["body/heart-valves", "water/water-tower", "weather/pressure", "water/hydraulic-press"],
  },
};

/** A glass tube standing on the shoulder's artery, with an ivory rule beside it that counts centimeters above the heart. */
function column(g, look, env, P, a) {
  const [x, r] = TUBE, top = -5180, foot = -440, y = -P * LEVEL, low = -80 * LEVEL, high = -120 * LEVEL, glassy = mix(look.vein, look.ink, 0.45), drop = phase(1 - a, 0.8, 1) * -5600, V = [env.view[1] - drop, env.view[3] - drop];
  g.with({ at: [0, drop] }, () => {
    const rx = x + r + 26, rw = 200, ivory = mix(look.bone, look.muscle, 0.08); g.rect(rx, top + 60, rw, foot - top - 160, { fill: g.linear([rx, 0], [rx + rw, 0], [[0, shade(ivory, 0.12)], [0.8, ivory], [1, shade(ivory, -0.3)]]), stroke: look.edge, width: 1.3, r: 10 });
    const fine = [], bold = []; for (let c = 20; c <= 170; c++) { const q = -c * 30; if (q < V[0] - 40 || q > V[1] + 40) continue; if (c % 5 && g.px > 3.4) continue; (c % 10 ? fine : bold).push([[rx + 5, q], [rx + (c % 10 === 0 ? 74 : c % 5 === 0 ? 52 : 32), q]]); if (c % 10 === 0) g.type(c === 100 ? "1 m" : c > 100 ? (c / 100).toFixed(1) : String(c), [rx + 136, q + 2], c === 100 ? 64 : 56, { fill: look.edge, anchor: "middle", base: "middle", weight: c % 50 ? 400 : 700 }); }
    g.line(fine, { stroke: look.edge, width: 0.9, alpha: 0.65 }).line(bold, { stroke: look.edge, width: 1.5 });
    g.line(through([[604, -392], [642, -418], [x, foot - 60]], 6), { stroke: look.edge, thick: 66 }).line(through([[604, -392], [642, -418], [x, foot - 60]], 6), { stroke: look.spent, thick: 54 });
    g.rect(x - r, top, 2 * r, foot - top, { fill: alpha(glassy, 0.13), r: 30 });
    // the film of blood the last beats left on the glass
    g.rect(x - r + 10, high, 2 * r - 20, low - high + 40, { fill: g.linear([0, high], [0, low], [[0, alpha(look.spent, 0.2)], [1, alpha(look.spent, 0.55)]]) });
    g.rect(x - r + 9, y, 2 * r - 18, foot - y - 8, { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(look.spent, -0.25)], [0.28, mix(look.spent, look.blood, 0.45)], [0.62, look.spent], [1, shade(look.spent, -0.5)]]), r: 14 });
    for (let i = 0; i < 230; i++) { const q = y + 54 + i * 24; if (q > foot - 30) break; if (q < V[0] - 40 || q > V[1] + 40) continue; cell(g, look, { at: [x + spread(i, 4) * (r - 46), q], r: 31 * (0.9 + 0.2 * hash(i, 3)), tilt: 12 + 50 * hash(i, 1), rot: hash(i, 2) * TAU, dim: 0.02 + 0.26 * hash(i, 5) }); }
    g.ellipse([x, y], r - 9, 17, { fill: mix(look.blood, look.ink, 0.12), stroke: look.edge, width: 1 });
    g.line([[x - r, top + 20], [x - r, foot - 20]], { stroke: glassy, thick: 9, alpha: 0.75 }).line([[x + r, top + 20], [x + r, foot - 20]], { stroke: glassy, thick: 9, alpha: 0.5 }).line([[x - r + 30, top + 60], [x - r + 30, foot - 60]], { stroke: look.ink, thick: 9, alpha: 0.5, cap: "round" });
    // how far the level swings with every beat
    const near = g.env.tall ? 84 : 0; for (const [q, w] of [[high, "1.5 m"], [low, "1 m"]]) { g.line([[x - r - 24, q], [x - r - 150 + near, q]], { stroke: look.ink, width: 1.2, alpha: 0.8 * a }); g.label(w, [x - r - 190 + near * 1.2, q], { size: 15, anchor: "end", alpha: a }); }
    g.ellipse([x, top + 12], r, 22, { stroke: glassy, thick: 9, fill: alpha(look.deep, 0.35) });
  });
}
/** The mercury gauge, 3 units to a millimeter: the true size. The red cell in the groove rides at the blood's own pressure. */
function gauge(g, look, s, P, { steel, mahogany }) {
  const ivory = mix(look.bone, look.muscle, 0.06), rides = s.cuff > 82 && s.cuff < 120 ? 1.3 * ((P - 100) / 20) * s.mark : 0, y = gy(s.cuff + rides), box = [GX - 104, -668, 208, 906];
  g.shadow([GX + 14, 240], 150, 15, 0.55);
  wax(g, through([[box[0], 238], [box[0], -640], [box[0] + 28, box[1]], [box[0] + 180, box[1]], [box[0] + 208, -640], [box[0] + 208, 238]], 1, true), mahogany, { depth: 14, steps: 5, width: 1.6 });
  g.rect(GX - 84, -646, 168, 700, { fill: g.linear([GX - 84, 0], [GX + 84, 0], [[0, shade(ivory, 0.1)], [1, shade(ivory, -0.12)]]), stroke: look.edge, width: 1.3, r: 8 });
  for (const q of [-634, 42]) for (const x of [-72, 72]) g.circle([GX + x, q], 4.4, { fill: steel, stroke: look.edge, width: 0.8 });
  const fine = [], bold = []; for (let p = 0; p <= 200; p += 2) (p % 10 ? fine : bold).push([[GX + 17, gy(p)], [GX + (p % 10 ? 28 : 37), gy(p)]]);
  g.line(fine, { stroke: look.edge, width: 0.8, alpha: g.px > 1.2 ? 0.4 : 0.75 }).line(bold, { stroke: look.edge, width: 1.4 });
  for (let p = 0; p <= 200; p += 20) g.type(String(p), [GX + 59, gy(p) + 1], 21, { fill: look.edge, anchor: "middle", base: "middle", weight: p === 80 || p === 120 ? 700 : 400 });
  g.type("mm Hg", [GX + 54, -620], 13, { fill: look.edge, anchor: "middle", italic: true });
  // the groove on the left, stained where the blood's own push travels
  g.rect(GX - 58, gy(200), 12, gy(0) - gy(200), { r: 6, fill: shade(ivory, -0.28), stroke: look.edge, width: 0.9 });
  if (s.mark > 0) { g.rect(GX - 58, gy(120), 12, gy(80) - gy(120), { r: 5, fill: look.blood, alpha: 0.7 * s.mark }); const q = lerp(gy(-8), gy(P), smooth(s.mark)); g.line([[GX - 48, q], [GX - 15, q]], { stroke: look.spent, thick: 2, alpha: s.mark }); g.with({ alpha: clamp(s.mark * 8) }, () => cell(g, look, { at: [GX - 52, q], r: 15, tilt: 30, rot: 0.3 })); }
  // glass and mercury
  g.rect(GX - 13, -628, 26, 676, { r: 12, fill: mix(look.deep, look.vein, 0.22), stroke: look.edge, width: 1.2 });
  g.poly([...range(9, (i) => { const x = -1 + i / 4; return [GX + x * 9.5, y + 4 * x * x]; }), [GX + 9.5, 44], [GX - 9.5, 44]], { fill: g.linear([GX - 10, 0], [GX + 10, 0], [[0, shade(steel, -0.25)], [0.3, shade(steel, 0.65)], [0.55, steel], [1, shade(steel, -0.5)]]) });
  g.line([[GX - 7.5, -616], [GX - 7.5, 36]], { stroke: look.ink, thick: 2.4, alpha: 0.4, cap: "round" });
}
/** The cuff around the upper arm, in the arm's own direction. wrap 1: whole. 0: the front is rolled up, and we see its two air-filled sides pressing in. */
function wrapped(g, look, s, cloth, steel, open) {
  const k = clamp(s.cuff / 160) ** 0.6, [a, b] = CUFF, inn = 150 - 34 * k, out = 170 + 26 * k, L = b - a;
  g.with({ at: S, rot: rad(40) }, () => {
    for (const side of [-1, 1]) {
      const pad = (i, o, e, bulge) => through([[a + e, side * (i + 14)], [a + e + 26, side * i], [a + L * 0.5, side * (i - bulge)], [b - e - 26, side * i], [b - e, side * (i + 14)], [b - e, side * (o - 14)], [b - e - 26, side * o], [a + L * 0.5, side * (o + bulge * 0.7)], [a + e + 26, side * o], [a + e, side * (o - 14)]], 7, true);
      wax(g, pad(inn, out + 8, 0, 12 * k), cloth, { depth: 12, steps: 5, width: 1.5 });
      const h = (out - inn) / 2, air = pad(inn + 11, out - 3, 22, 12 * k); wax(g, air, mix(look.deep, cloth, 0.22), { hollow: true, depth: 8, width: 1.1 });
      // the air inside, packed closer as the pressure climbs
      const N = Math.round(26 + 74 * clamp(s.cuff / 200)); g.with({ clip: air }, () => { for (let i = 0; i < 100; i++) { const w = clamp(N - i); if (w > 0) g.circle([lerp(a + 32, b - 32, hash(i, side + 5)), side * lerp(inn + 14, out - 6, hash(i, side + 9))], 2.7, { fill: mix(look.vein, look.ink, 0.6), alpha: 0.85 * w }); } });
      g.line([[a + 30, side * (out + 2.5)], [b - 30, side * (out + 2.5)]], { stroke: shade(cloth, 0.45), width: 0.9, dash: [7, 5], alpha: 0.7 });
    }
    // the front of the cuff, which rolls up like a blind
    const y0 = -(out + 8), y1 = lerp(-(out + 4), out + 8, s.wrap); if (s.wrap < 0.004) return;
    const sheet = [[a - 2, y0 + 8], [a + 8, y0 - 6 * k], [b - 8, y0 - 6 * k], [b + 2, y0 + 8], [b + 2, y1 - 8], [b - 8, y1 + 6 * k * s.wrap], [a + 8, y1 + 6 * k * s.wrap], [a - 2, y1 - 8]];
    g.poly(sheet, { fill: g.linear([0, y0], [0, out], [[0, shade(cloth, 0.05)], [0.22, shade(cloth, 0.3)], [0.55, cloth], [1, shade(cloth, -0.55)]]), stroke: look.edge, width: 1.6 });
    g.with({ clip: sheet }, () => {
      g.line(range(60, (i) => [[a, y0 + i * 7], [b, y0 + i * 7]]), { stroke: look.edge, width: 0.7, alpha: 0.16 });
      for (const x of [a + 12, b - 12]) g.line([[x, y0], [x, out]], { stroke: shade(cloth, 0.55), width: 1.1, dash: [7, 5], alpha: 0.75 });
      g.rect(a + 52, -out + 34, 88, 2 * out - 40, { r: 8, fill: shade(cloth, -0.28), stroke: look.edge, width: 1 }).hatch([[a + 52, -out + 34], [a + 140, -out + 34], [a + 140, out - 6], [a + 52, out - 6]], { gap: 7, slope: 1, stroke: shade(cloth, 0.2), width: 0.8, alpha: 0.5 });
      // every real cuff is printed with this mark, to be lined up with the artery
      g.poly([[b - 30, -56], [b - 74, -72], [b - 74, -40]], { fill: look.ink }).type("ARTERY", [b - 88, -56], 30, { fill: look.ink, anchor: "end", base: "middle", weight: 600, track: 2 });
    });
    if (s.wrap < 0.995) { const r = 16 * Math.sqrt(1 - s.wrap) * clamp(s.wrap * 8), roll = [[a - 4, y1 - r], [b + 4, y1 - r], [b + 4, y1 + r], [a - 4, y1 + r]]; if (r > 0.5) g.poly(roll, { fill: g.linear([0, y1 - r], [0, y1 + r], [[0, shade(cloth, 0.1)], [0.3, shade(cloth, 0.45)], [1, shade(cloth, -0.5)]]), stroke: look.edge, width: 1.3 }); }
  });
}
/** The stethoscope over the artery below the cuff. It sounds once a beat, at the moment the pinched artery is forced open. */
function listen(g, look, s, f, steel) {
  const c = MAIN.at(dEar).p, dy = (1 - s.ear) * 900, at = [c[0], c[1] + dy], { loud, when } = tapOf(s.cuff), late = mod(f - when + 0.02, 1);
  const line = through([at, add(at, [6, 80]), add(at, [54, 190]), add(at, [120, 330]), add(at, [150, 520]), add(at, [150, 1400])], 9);
  if (loud > 0 && late < 0.4) for (let i = 0; i < 3; i++) { const q = clamp(late / 0.34 - i * 0.12), r = 44 + 120 * q; if (q > 0 && q < 1) for (const a of [-0.75, 2.4]) g.arc(at, r, a - 0.55, a + 0.55, { stroke: look.ink, thick: 5 * (1 - q) + 1.5, alpha: loud * (1 - q) ** 0.8 * clamp(q * 9), cap: "round" }); }
  g.line(line, { stroke: look.edge, thick: 21, cap: "round" }).line(line, { stroke: mix(look.deep, look.vein, 0.4), thick: 17, cap: "round" }).line(line.map(([x, y]) => [x - 4, y]), { stroke: mix(look.deep, look.ink, 0.5), thick: 3, cap: "round", alpha: 0.6 });
  g.shadow(add(at, [5, 8]), 44, 42, 0.45);
  g.circle(at, 38, { fill: g.linear(add(at, [-28, -32]), add(at, [28, 32]), [[0, shade(steel, 0.55)], [0.5, steel], [1, shade(steel, -0.5)]]), stroke: look.edge, width: 1.5 }).circle(at, 29, { fill: g.linear(add(at, [-20, -24]), add(at, [20, 24]), [[0, shade(steel, -0.35)], [1, shade(steel, 0.25)]]), stroke: shade(steel, -0.55), width: 1 }).circle(at, 12, { fill: g.radial(add(at, [-3, -4]), 13, [[0, shade(steel, 0.6)], [1, shade(steel, -0.2)]]), stroke: look.edge, width: 1 });
}
