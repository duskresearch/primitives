import { clamp, hash, lerp, part, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { carriage, flash, handOf, person, ring, slow, stars, tint } from "./parts.mjs";

// A carriage with a lamp in the middle and a bulb at each end. The page is drawn from whoever is watching: for them the light runs out from the
// place where the lamp flashed, at one speed both ways, while the carriage rolls on at v. u is how far the light has gone.
const HALF = 208, LAMP = -119, V = 0.5, RIDER = { at: [-9, -40], h: 82, pose: "reach" }, HAND = handOf(RIDER);
/** How far the light has gone when it reaches the bulb at the back (left) and at the front (right). */
const hits = (v) => [(HALF * slow(v)) / (1 + v), (HALF * slow(v)) / (1 - v)], both = (v) => Math.max(...hits(v));
/** On the last screen the drawing stops when the second bulb lights, and the button runs it again from the flash. */
const run = (s, env) => { const end = both(s.v) + 4, t = env?.since?.flash ?? Infinity; return s.free > 0 ? lerp(s.u, t < 60 ? Math.min(end, t * 125) : end, s.free) : s.u; };
const order = (v) => (Math.abs(v) < 0.02 ? "Both bulbs light together" : `The ${v > 0 ? "left" : "right"} bulb lights first`);
/** On a phone the picture goes along with the carriage part of the way, so that it can be drawn larger. */
const follow = (s, env) => (env?.tall ? -0.6 * s.v * run(s, env) * s.free : 0);
const ROW = 262, PANE = [-292, -214, 584, 236];

export default {
  ask: "Can two things happen at the same moment for you, but not for me?",
  still: 0,
  // pane: the opening we look out through, [middle, top, width, height]. The t... numbers are the same for a phone
  opening: { v: 0, u: 0, win: 0, wx: 84, wy: -290, ww: 760, wh: 352, tx: 0, ty: -560, tw: 440, th: 780, watcher: 0, rows: 0, trace: 0, way: 0, free: 0, calm: 0 },
  frame: [-250, -250, 500, 280], tall: [-232, -430, 464, 740],
  title: { set: { u: HALF + 5, calm: 1 }, frame: [-228, -264, 456, 300], tall: [-230, -470, 460, 620], room: [0.17, 0.02, 0.975, 0.76] },
  beats: [
    { say: "You stand in the middle of a carriage and flash a lamp. The light runs out both ways at one speed.", at: "bl", set: { u: 62 }, frame: [-136, -176, 272, 178], tall: [-92, -206, 184, 300] },
    { say: "Each end has a bulb that lights when the flash gets there. Both are equally far away, so for you they light at the same moment.", at: "bl", set: { u: HALF + 5 }, frame: [-250, -250, 500, 280], tall: [-232, -540, 464, 740] },
    { say: "Another train passes yours. Seen from its window, your carriage is the one rolling by, at half the speed of light. Moving that fast, it is a little shorter too.", at: "bl", set: { v: V, u: 26, win: 1, watcher: 1, way: 1 }, frame: [-330, -322, 830, 430], tall: [-222, -566, 444, 790] },
    { say: "The left bulb rides up to meet the flash, and lights first.", size: "l", at: "l", set: { v: V, u: hits(V)[0] + 4, win: 1, ww: 1500 }, frame: [-164, -206, 176, 178], tall: [-168, -250, 150, 250] },
    { say: "The rolling lamp gives its light no extra speed. The right bulb rolls away, and the flash has to chase it. That takes longer.", at: "bl", set: { v: V, u: hits(V)[1] + 4, win: 1, tx: 160, tw: 640, trace: 1, way: 1 }, frame: [-250, -300, 700, 394], tall: [-44, -520, 440, 720] },
    { say: "Someone riding past the other way sees your carriage roll left. For them, the right bulb lights first.", at: "tl", set: { v: -V, u: hits(V)[0] + 4, win: 1, wx: -20, ww: 640, tx: -60, tw: 440, watcher: -1, way: 1 }, frame: [-350, -330, 660, 466], tall: [-282, -520, 444, 790] },
    { say: "Same flash, same two bulbs, three answers, and nobody is wrong. Light has one speed for everyone, so a bulb that rolls toward it lights sooner. Each of us has our own “at the same moment.”", at: "l", set: { v: -V, u: hits(V)[0] + 4, win: 1, wx: 0, wy: PANE[1], ww: PANE[2], wh: PANE[3], tx: 0, ty: PANE[1], tw: PANE[2], th: PANE[3], rows: 1, way: 1 }, frame: [-304, -226, 608, 786], tall: [-306, -226, 612, 800] },
  ],
  play: { say: "Push the carriage to change its speed, then flash the lamp. Make the right bulb light first.", at: "bl", set: { v: 0.3, u: both(0.3) + 4, win: 0, rows: 0, trace: 1, way: 1, free: 1 }, frame: [-400, -262, 800, 330], tall: [-296, -560, 592, 740] },
  buttons: [{ name: "flash", label: "Flash the lamp", from: 8, lasts: 3.2, set: {}, says: (s) => order(s.v) }],
  handles: [{ key: "v", min: -V, max: V, label: "Speed of the carriage, as a share of the speed of light", from: 8, value: (s) => (Math.abs(s.v) < 0.005 ? "The carriage stands still. " : `Rolling ${s.v < 0 ? "left" : "right"} at ${Math.round(Math.abs(s.v) * 100)} percent of the speed of light. `) + order(s.v), at: (s, env) => [s.v * run(s, env) + follow(s, env), -34] }],
  thumb: 0, strip: [2, 3, 5, 7],
  draw(g, s, env) {
    const { look: K, view } = env, u = run(s, env);
    if (env.tall) s = { ...s, wx: s.tx, wy: s.ty, ww: s.tw, wh: s.th };
    stars(g, K, { n: 170, alpha: 0.75 });
    const along = follow(s, env); g.with({ at: [along, 0] }, () => scene(g, K, { ...s, u }, [view[0] - along, view[1], view[2] - along, view[3]]));
    if (s.win > 0.001) wall(g, K, s, view);
    // the other two windows come up from under the page
    if (s.rows > 0.001) for (const [i, v] of [[1, 0], [2, V]]) g.with({ at: [0, i * ROW + Math.max(0, view[3] + 30 - i * ROW - PANE[1]) * (1 - smooth(part(s.rows, 0.42 - 0.1 * (2 - i), 1)))] }, () => { const [x, y, w, h] = PANE; g.with({ clip: rounded(PANE, 18) }, () => { g.rect(...PANE, { fill: K.ground }); stars(g, K, { n: 170, alpha: 0.75 }); scene(g, K, { v, u: hits(v)[0] + 4, way: 1 }, [x, y, x + w, y + h]); }); trim(g, K, PANE); });
    if (Math.abs(s.watcher) > 0.01) watcher(g, K, s, view);
  },
  notes: {
    answer: "Yes, if they happen in different places. Light travels at the same speed for everyone, however they move. A flash in the middle of a carriage reaches both ends at once for a rider. For someone it rolls past, the end behind rides up to meet the light and the end in front runs from it, so the one behind comes first. This is called the relativity of simultaneity.",
    meet: [
      ["The next train", "Two trains stand side by side in a station and one starts to move. For a second you can't tell which. Neither view is the true one, and that is where this idea begins."],
      ["Satellite navigation", "Your phone compares signals from clocks on fast satellites. The system has to pick one definition of “the same moment” and correct every clock to it."],
      ["Einstein, 1905", "He was a patent clerk in Bern when he saw that “at the same time” depends on who is watching. The rest of special relativity took him about five weeks."],
      ["Cause and effect", "Two things can swap order only when they are too far apart for light to get from one to the other in time. A cause comes before what it causes, for everyone."],
    ],
    number: ["4 days", "Stroll toward the Andromeda galaxy, 2.5 million light-years away, and what counts as “now” over there shifts by about four days, compared with a friend who stands still."],
    wrong: ["The light took time to reach the watcher, so they were fooled.", "The difference is still there after everyone subtracts the time light took to reach their eyes. The two of them measure different times for the same pair of flashes."],
    about: { name: "Relativity of simultaneity", wiki: "https://en.wikipedia.org/wiki/Relativity_of_simultaneity" }, see: ["spacetime/light-clock", "spacetime/length-contraction", "spacetime/speed-of-light"],
  },
};

const rounded = ([x, y, w, h], r) => [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]].flatMap(([cx, cy, a]) => range(9, (i) => { const q = ((a + i * 11.25) * Math.PI) / 180; return [cx + r * Math.cos(q), cy + r * Math.sin(q)]; }));

/** Everything outside: a carriage on a low bank across still water, at the moment the light has gone u. The lamp flashed at x = 0. */
function scene(g, K, { v, u, trace = 0, way = 0, calm = 0 }, [x0, , x1, y1]) {
  const X = v * u, sq = slow(v), [back, front] = hits(v), c = [0, LAMP], lit = [part(u, back - 3, back + 3), part(u, front - 3, front + 3)], r = Math.max(0, u), hard = [X - 216 * sq, X + 216 * sq];
  const all = () => {
    // the light outside the carriage: its near side has been taken away, so the flash gets out
    if (r > 1) { g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(K.light, 0.02)], [0.7, alpha(K.light, 0.05)], [1, alpha(K.light, 0.14)]]), blend: "screen" }); ring(g, K, c, r, { alpha: 0.42, thick: 1.8 }); }
    carriage(g, K, { at: [X, 0], squash: sq, roll: X / 18, within: () => { g.with({ blend: "screen" }, () => g.glow([0, LAMP], 120, K.light, 0.22 + 0.4 * Math.max(0, 1 - r / 90))); person(g, K, RIDER); lantern(g, K, [HAND[0], LAMP], 1 - 0.55 * smooth(r / 140)); } });
    // the light inside, brighter, held to the room it is in
    if (r > 1) g.with({ clip: [[hard[0], -149], [hard[1], -149], [hard[1], -41], [hard[0], -41]] }, () => { g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(K.light, 0.03)], [0.55, alpha(K.light, 0.07)], [1, alpha(K.light, 0.34)]]), blend: "screen" }); ring(g, K, c, r, { thick: 3.6 }); });
    for (const i of [0, 1]) bulb(g, K, [X + (i ? 1 : -1) * 216 * sq, LAMP], i ? -1 : 1, lit[i], sq, u - (i ? front : back));
  };
  // still water, and everything again in it, upside down
  const box = [[x0 - 2, 14], [x1 + 2, 14], [x1 + 2, y1 + 2], [x0 - 2, y1 + 2]], deep = Math.max(20, y1 + 2);
  g.with({ clip: box }, () => {
    g.poly(box, { fill: g.linear([0, 14], [0, Math.max(280, deep)], [[0, mix(K.ground, K.web, 0.16)], [1, mix(K.ground, K.edge, 0.35)]]) });
    g.with({ at: [0, 26], scale: [1, -1], alpha: 0.3 - 0.22 * calm }, all); // calm: the water keeps quiet under a title
    const n = 46; for (const m of [0, 1]) g.line(range(n, (i) => i).filter((i) => i % 2 === m).map((i) => { const y = 17 + (i / n) ** 1.5 * 300, w = 60 + 260 * hash(i, 3), x = lerp(-700, 700, hash(i, 1)); return [[x - w, y], [x + w, y]]; }), { stroke: m ? K.ground : K.web, thick: m ? 2.2 : 1, alpha: m ? 0.55 : 0.16 });
    g.poly(box, { fill: g.linear([0, 30], [0, 230], [[0, alpha(K.ground, 0)], [1, alpha(K.ground, 0.9)]]) });
  });
  // the bank and the rail
  g.rect(x0 - 2, 5, x1 - x0 + 4, 10, { fill: g.linear([0, 5], [0, 15], [[0, mix(K.ground, K.web, 0.3)], [1, mix(K.ground, K.edge, 0.6)]]), stroke: K.edge, width: 1 }); g.rect(x0 - 2, 0, x1 - x0 + 4, 5, { fill: g.linear([0, 0], [0, 5], [[0, shade(K.steel, 0.1)], [0.4, shade(K.steel, -0.35)], [1, shade(K.steel, -0.6)]]) }).line([[x0 - 2, 0], [x1 + 2, 0]], { stroke: K.edge, width: 1 });
  all();
  // the moment the first bulb lit: how far the light had gone by then
  const apart = clamp((Math.abs(back - front) - 14) / 30);
  if (trace > 0.01) {
    const f = Math.min(back, front), d = back < front ? -1 : 1, a = trace * smooth((u - f) / 40), b = trace * smooth((u - Math.max(back, front)) / 3 + 0.5), up = -196;
    g.circle(c, f, { stroke: K.light, width: 1.2, dash: [3, 5], alpha: 0.7 * a * apart }).circle(c, 3, { fill: K.light, alpha: 0.9 * a });
    if (a * apart > 0.01) g.with({ alpha: 0.5 * a * apart }, () => bulb(g, K, [v * f + d * 216 * sq, LAMP], -d, 1, sq, 60)); // the bulb, where it was at that moment, and the end of the carriage around it
    if (a * apart > 0.01) { const q = v * f, w = d * sq, near = X + 247 * w, far = q + 300 * w, o = { stroke: K.ember, width: 1.6, dash: [5, 6], alpha: a * apart }; g.with({ clip: [[near, -260], [far, -260], [far, -20], [near, -20]] }, () => { for (const p of [[[0, -176], [150, -176], [206, -171], [232, -160], [238, -150], [0, -150]], [[0, -150], [228, -150], [228, -42], [0, -42]], [[0, -42], [232, -42], [232, -28], [0, -28]]]) { const P = p.map(([x, y]) => [q + x * w, y]); g.poly(P, { fill: K.ember, alpha: 0.08 * a * apart }).line(P, o); } }); }
    const side = 199 * sq - 30 * g.px; g.label("First", [X + d * side, up], { size: 15, alpha: a * apart, halo: true }).label("Later", [X - d * side, up], { size: 15, alpha: b * apart, halo: true }).label("Together", [X, up - 6], { size: 15, alpha: b * (1 - apart), halo: true });
  }
  if (way * Math.abs(v) > 0.02) { const L = 190 * v, a = way * smooth(Math.abs(v) * 12); g.arrow([X - L / 2, -197], [X + L / 2, -197], { stroke: K.steel, thick: 3, alpha: a }); }
}
/** The hand lamp: a brass cage with a flame that has gone off with a bang. */
function lantern(g, K, [x, y], hot) {
  g.circle([x, y], 8, { fill: mix(K.light, K.brass, 0.35), stroke: K.edge, width: 1 }).rect(x - 7, y + 6, 14, 5, { fill: K.brass, stroke: K.edge, width: 1, r: 1.5 }).rect(x - 5, y - 12, 10, 5, { fill: K.brass, stroke: K.edge, width: 1, r: 1.5 });
  g.line([-3.6, 0, 3.6].map((k) => [[x + k, y - 8], [x + k * 1.25, y + 7]]), { stroke: K.edge, width: 0.9, alpha: 0.8 });
  flash(g, K, [x, y], 5, { alpha: 0.25 + 0.75 * hot });
}
/** The bulb on an end wall. d is the way it looks into the room. It flares when the light arrives and then stays lit. */
function bulb(g, K, [x, y], d, on, sq, since) {
  const flare = on * (0.62 + 0.38 * Math.max(0, 1 - Math.max(0, since) / 60));
  if (on > 0.01) g.glow([x + d * 9 * sq, y], 88 * flare, K.light, 0.75 * on).glow([x + d * 9 * sq, y], 40, K.light, 0.9 * on);
  g.with({ at: [x, y], scale: [d * sq, 1] }, () => {
    g.rect(-1, -12, 5, 24, { fill: K.brass, stroke: K.edge, width: 1, r: 1.5 }).rect(3, -7, 5, 14, { fill: shade(K.brass, -0.25), stroke: K.edge, width: 1 });
    const glass = mix(mix(K.ground, K.steel, 0.42), "#fffaf0", on); g.poly([[8, -6], ...range(13, (i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI; return [12 + 7.5 * Math.cos(a), 8.5 * Math.sin(a)]; }), [8, 6]], { fill: glass, stroke: K.edge, width: 1 });
    if (on < 0.5) g.arc([12, 0], 5, -1.2, -0.2, { stroke: K.ink, width: 1.2, alpha: 0.7 });
  });
  if (on > 0.5) { const c = [x + d * 14 * sq, y], a = (on - 0.5) * 2; g.line(range(9, (i) => { const q = -1.2 + (i / 8) * 2.4, k = i % 2 ? 1 : 1.35; return [[c[0] + d * Math.cos(q) * 13, c[1] + Math.sin(q) * 13], [c[0] + d * Math.cos(q) * (15 + 12 * flare * k), c[1] + Math.sin(q) * (15 + 12 * flare * k)]]; }), { stroke: tint(K, 1), thick: 1.5, alpha: 0.85 * a }); }
}
const inside = (K) => mix(K.ground, K.web, 0.2);
/** The brass frame around an opening. */
function trim(g, K, box) {
  const [x, y, w, h] = box, big = [x - 9, y - 9, w + 18, h + 18], n = Math.round(w / 74);
  g.poly([rounded(big, 25), rounded(box, 18)], { rule: "evenodd", fill: g.linear([x, y], [x, y + h], [[0, shade(K.brass, -0.34)], [0.5, shade(K.brass, -0.12)], [1, shade(K.brass, 0.12)]]) }).poly([rounded(big, 25), rounded(box, 18)], { stroke: K.edge, width: 1.2 });
  g.line(range(n, (i) => { const q = x + 24 + (i / (n - 1)) * (w - 48); return [[[q, y - 4.5], [q + 0.1, y - 4.5]], [[q, y + h + 4.5], [q + 0.1, y + h + 4.5]]]; }).flat(), { stroke: shade(K.brass, -0.55), thick: 3 });
}
/** The other train: a dark wall with openings that slides in, until we look out through one of them. */
function wall(g, K, s, [x0, y0, x1, y1]) {
  const end = Math.max(x1, s.wx + s.ww / 2) + 60, lead = lerp(x0 - 40, end, smooth(s.win)), box = [s.wx - s.ww / 2 + lead - end, s.wy, s.ww, s.wh], all = [box, [box[0] + Math.max(s.ww + 90, end - s.wx + s.ww / 2 + 20), ...box.slice(1)]];
  const low = box[1] + box[3] + 20, a = 1 - s.rows, W = lead - x0 + 60;
  g.with({ clip: [[[x0 - 60, y0 - 9], [lead, y0 - 9], [lead, y1 + 9], [x0 - 60, y1 + 9]], ...all.map((b) => rounded(b, 18))], rule: "evenodd" }, () => {
    g.rect(x0 - 60, y0 - 9, W, y1 - y0 + 18, { fill: inside(K) });
    // boards below the opening, under a wooden rail
    if (a > 0.01) g.rect(x0 - 60, low, W, y1 + 9 - low, { fill: mix(K.ground, K.web, 0.13), alpha: a }).line(range(60, (i) => { const x = box[0] - 1400 + i * 64; return [[x, low], [x, y1 + 9]]; }).filter((l) => l[0][0] > x0 - 60 && l[0][0] < lead), { stroke: K.edge, width: 1, alpha: 0.4 * a }).rect(x0 - 60, low, W, 11, { fill: g.linear([0, low], [0, low + 11], [[0, shade(K.brass, -0.36)], [1, shade(K.brass, -0.62)]]), stroke: K.edge, width: 1.1, alpha: a });
  });
  if (s.win < 0.999) g.line([[lead, y0], [lead, y1]], { stroke: K.brass, width: 3 });
  for (const b of all) { g.with({ clip: rounded(b, 18) }, () => { for (const [p, w] of [[0.1, 46], [0.19, 16]]) { const q = b[0] + b[2] * p; g.poly([[q + 90, b[1]], [q + 90 + w, b[1]], [q + w - 60, b[1] + b[3]], [q - 60, b[1] + b[3]]], { fill: K.ink, alpha: 0.035 }); } }); trim(g, K, b); }
}
/** The passenger in the other train, in a hat, from behind. */
function watcher(g, K, s, [x0, , x1, y1]) {
  const a = smooth(part(Math.abs(s.watcher), 0.3, 1)) * smooth(s.win * 3 - 2), d = Math.sign(s.watcher), k = 1.45, low = s.wy + s.wh + 46, at = [clamp(s.wx + d * s.ww * 0.3, x0 + 96, x1 - 96), low + (1 - a) * Math.max(60, y1 - low + 150)], dark = mix(K.ground, K.edge, 0.72), rim = { stroke: mix(K.web, K.light, 0.4), width: 1.5, alpha: 0.8 }, foot = (y1 - at[1]) / k + 20;
  if (a > 0.001) g.with({ at, scale: [k * d, k] }, () => {
    const half = [[0, -30], [11, -29], [13, -22], [20, -15], [40, -8], [54, 4], [60, 24], [64, 60], [66, Math.max(70, foot)]], side = through(half, 6), bust = [...side.map(([x, y]) => [-x, y]).reverse(), ...side];
    g.poly(bust, { fill: dark }).line(bust.slice(0, bust.length), rim);
    const head = through([[-17, -52], [-16, -38], [-9, -27], [0, -25], [9, -27], [16, -38], [17, -52]], 6); g.poly([[-18, -60], ...head, [18, -60]], { fill: dark }).line(head, rim);
    const hat = through([[-36, -51], [-24, -55], [-18, -59], [-18, -72], [-13, -83], [0, -86], [13, -83], [18, -72], [18, -59], [24, -55], [36, -51], [20, -47], [0, -45.5], [-20, -47]], 6, true); g.poly(hat, { fill: dark, ...rim, alpha: 1 }).line([[-18.5, -61], [0, -58], [18.5, -61]], { ...rim, alpha: 0.4 });
  });
}
