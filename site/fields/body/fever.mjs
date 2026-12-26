import { TAU, add, clamp, hash, lerp, mod, phase, polar, rad, range, smooth, spread, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { arm, armAt, brain, figure, germ, near, stream, track, vessels, wax, whiteCell } from "./parts.mjs";

// One dial with two hands: the setting (yellow) and the blood (red). Everything the body does is worked out from the gap between them.
const DIAL = [0, -1236], R = 128, ang = (T) => rad(-90 + (T - 38.5) * 36), POSE = armAt({ upper: 58, fore: 4 });
const LINE = track(through([[118, 1000], [104, 200], [112, -260], [88, -620], [74, -900], [26, -1060], [8, -1110]], 14));
const WC = [-92, -270], JOIN = LINE.L * 0.585;
const effort = (gap) => ({ cold: clamp(gap / 1.1), hot: clamp(-gap / 1.1), shiver: smooth(clamp((gap - 0.35) / 1)), sweat: smooth(clamp((-gap - 0.25) / 1)) });
// a button lets the blood follow the setting: slow to start, then steady, then easing in
const follow = (x) => (1 - Math.exp(-3.4 * Math.max(0, x))) / (1 - Math.exp(-3.4)), after = (n) => clamp(follow(clamp((n - 0.9) / 5.1)));
const heat = (s, env) => { const S = env?.since ?? {}; return Number.isFinite(S.up) ? lerp(37, 39.5, after(S.up)) : Number.isFinite(S.down) ? lerp(39.5, 37, after(S.down)) : s.temp; };
const mid = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)], AC = mid(POSE.S, POSE.E, 0.56);

const says = (s, env) => { const T = heat(s, env), gap = s.goal - T; return `The setting is ${s.goal.toFixed(1)} degrees and the blood is at ${T.toFixed(1)}, so the body ${gap > 0.4 ? "shivers" : gap < -0.3 ? "sweats" : "rests"}`; };

export default {
  ask: "Why do you shiver with cold when you have a fever?",
  live: true, still: 0.4,
  opening: { goal: 39.5, temp: 37.5, alarm: 1, skin: 0, hunt: 0 },
  frame: [-600, -1500, 1100, 800], tall: [-330, -1520, 660, 900],
  title: { set: {}, frame: [-500, -1484, 860, 660], tall: [-265, -1510, 530, 740], at: "bl" },
  beats: [
    { say: "Deep in your brain sits a thermostat. The yellow hand is its setting, about 37 °C. The red hand is the heat of your blood.", at: "r", set: { goal: 37, temp: 37, alarm: 0 }, frame: [-150, -1392, 372, 316], tall: [-150, -1410, 300, 360] },
    { say: "Germs get in. A white cell that meets them lets out an alarm, and the blood carries it up to the brain. All three are drawn far too large.", at: "l", set: { goal: 37, temp: 37, alarm: 0.6 }, frame: [-262, -420, 420, 300], tall: [-200, -450, 350, 420] },
    { say: "The alarm turns the setting up. Your blood is still at 37 °C, and for the new setting that is too cold.", at: "bc", on: "deep", set: { temp: 37 }, frame: [-120, -1339, 240, 150], room: [0, 0, 1, 1], tall: [-112, -1392, 224, 280] },
    { say: "So the body saves heat. Vessels in the skin squeeze narrow and keep warm blood away from the air. You turn pale and feel chilly.", at: "tr", set: { temp: 37, skin: 1 }, frame: [262, -660, 268, 172], tall: [312, -640, 160, 200] },
    { say: "Then it makes heat. Your muscles pull and let go many times a second. That is shivering.", at: "r", set: { temp: 37.3 }, frame: [AC[0] - 300, AC[1] - 220, 520, 440], tall: [AC[0] - 200, AC[1] - 270, 400, 540] },
    { say: "Slowly the red hand climbs to meet the yellow one. You're hot all over, and the shivering stops.", at: "r", set: { temp: 39.5 }, frame: [-430, -1490, 860, 980], tall: [-300, -1510, 600, 800] },
    { say: "The heat helps. Many germs multiply more slowly in it, and white cells work faster.", at: "l", set: { temp: 39.5, hunt: 1 }, frame: [-268, -384, 372, 240], tall: [-215, -430, 270, 350] },
    { say: "When the germs are beaten, the alarm fades and the setting drops. Your blood is too hot for it, so the vessels open wide and sweat carries the heat away.", at: "tr", set: { goal: 37, temp: 39.1, alarm: 0, skin: 1, hunt: 1 }, frame: [246, -676, 300, 196], tall: [304, -655, 178, 220] },
    { say: "You shiver because your brain is set hotter than your blood.", at: "l", size: "l", set: { temp: 37.2 }, frame: [-330, -1500, 700, 800], tall: [-265, -1510, 530, 740] },
  ],
  play: { say: "Turn the two hands. Make the body shiver, make it sweat, then bring it to rest.", at: "l", buttons: "left", set: { goal: 39.5, temp: 37.4, alarm: 1, skin: 0, hunt: 0 }, frame: [-262, -1440, 524, 490], tall: [-235, -1450, 470, 590] },
  handles: [
    { key: "goal", min: 36, max: 41, label: "The setting, in degrees Celsius", from: 10, value: says, at: (s) => polar(68, ang(s.goal), DIAL) },
    { key: "temp", min: 36, max: 41, label: "The heat of the blood, in degrees Celsius", from: 10, value: says, at: (s, env) => polar(40, ang(heat(s, env)), DIAL) },
  ],
  buttons: [{ name: "up", label: "Let germs in", from: 10, lasts: 6, set: { goal: 39.5, temp: 39.5, alarm: 1 } }, { name: "down", label: "Let the fever break", from: 10, lasts: 6, set: { goal: 37, temp: 37, alarm: 0 } }],
  strip: [0, 3, 4, 8],
  draw(g, s, env) {
    const { look, t } = env, T = heat(s, env), gap = s.goal - T, E = effort(gap), warm = clamp((T - 37) / 2.5), flow = lerp(1, 0.26, E.cold) * lerp(1, 1.75, E.hot);
    const skinColor = mix(mix(look.body, look.muscle, 0.4 * warm), look.vein, 0.24 * E.cold), shake = [2.6 * E.shiver * Math.sin(t * 55), 1.2 * E.shiver * Math.sin(t * 47 + 1)];
    // heat leaving the skin, in step with the blood that reaches it and how hot it is
    const loss = clamp((0.25 + 0.75 * warm) * flow * 0.62);
    if (near(env, -1500, -2100, 1500, 700)) for (const [x, y, r] of [[0, -1230, 470], [0, -900, 420], [-250, -430, 560], [250, -430, 560]]) g.glow([x, y], r, look.blood, 0.5 * loss);
    g.with({ at: shake }, () => {
      figure(g, look, { pose: POSE, color: skinColor });
      if (near(env, -100, -1130, 220, 1000)) { const art = [{ pts: LINE.pts, r: 25, kind: "artery" }]; vessels(g, look, art); stream(g, look, LINE, { r: 25, size: 12, gap: 25, go: t * 46, oxygen: 1, dim: 0.3 }); }
      if (near(env, 300, -700, 1500, 400)) { const p = (k) => E.shiver * (0.5 + 0.5 * Math.sin(t * 52 + k)); g.glow(mid(AC, POSE.S, 0.3), 300, look.blood, 0.4 * E.shiver); arm(g, look, { pose: POSE, skin: false, pulls: { biceps: 0.06 + 0.3 * p(0), triceps: 0.06 + 0.3 * p(1.4) }, offset: [2.4 * E.shiver * Math.sin(t * 52), 2 * E.shiver * Math.cos(t * 52)] }); tremble(g, look, E.shiver, t); }
      brain(g, look, { at: [0, -1244], scale: 1.07 });
      sweat(g, look, E.sweat, t);
      nod(g, look, E.shiver, t);
      if (near(env, -420, -620, 260, 60)) hunters(g, look, s, t, warm);
      alarm(g, look, s.alarm, t, env);
      if (near(env, -200, -1440, 200, -1040)) dial(g, look, s.goal, T, E);
    });
    if (s.skin > 0.3 && near(env, 200, -760, 620, -420)) g.with({ alpha: phase(s.skin, 0.3, 0.62) }, () => g.with({ at: PATCH, rot: PR, scale: PS }, () => { const cut = [[-515, -520], [515, -520], ...range(41, (i) => { const x = lerp(515, -515, i / 40); return [x, sag(x) + 520 * Math.sqrt(1 - (x / 516) ** 2)]; })]; g.with({ clip: cut }, () => skin(g, look, { ...E, flow, warm, t })); g.line(cut.slice(2), { stroke: look.edge, width: 1.6 }); }));
  },
  notes: {
    answer: "A fever starts when the brain turns up its own setting for body heat. Your blood is still at the old temperature, so for the new setting you are too cold. The body squeezes the vessels in the skin to save heat and shivers to make more, until your blood is as warm as the new setting.",
    meet: [["Chills before the heat", "Feeling icy under three blankets is often the first sign. The setting has gone up, and your blood hasn't caught up yet."], ["Fever medicine", "Ibuprofen and acetaminophen stop the brain from getting the alarm. The setting drops, and soon after you start to sweat."], ["A hot day", "Heatstroke is the other way around. The setting stays at 37 °C, but the body can't get rid of heat fast enough."], ["Lizards", "A sick desert iguana can't shiver itself warm, so it lies in a hotter spot until it reaches a fever."]],
    number: ["+10%", "About how much more energy a resting body uses for each degree Celsius of fever. That is one reason you feel so tired."],
    wrong: ["Germs heat the body up.", "The body heats itself. Its own thermostat, a part of the brain called the hypothalamus, sets a higher target, and its own muscles make the heat."],
    about: { name: "Fever", wiki: "https://en.wikipedia.org/wiki/Fever" }, see: ["body/antibody", "body/vaccine"],
  },
};

function dial(g, look, goal, T, E) {
  const brass = mix(look.nerve, look.bone, 0.18), at = (r, a) => polar(r, a, DIAL), a = ang(goal), b = ang(T), ink = look.bone;
  g.with({ at: add(DIAL, [5, 9]) }, () => g.circle([0, 0], R + 2, { fill: look.edge, alpha: 0.42 }));
  g.circle(DIAL, R, { fill: g.linear(add(DIAL, [-90, -90]), add(DIAL, [90, 90]), [[0, shade(brass, 0.45)], [0.35, brass], [0.75, shade(brass, -0.42)], [1, shade(brass, -0.6)]]), stroke: look.edge, width: 1.6 });
  g.circle(DIAL, R - 6, { stroke: shade(brass, -0.5), width: 1 }).circle(DIAL, R - 13, { fill: g.linear(add(DIAL, [-80, -80]), add(DIAL, [80, 80]), [[0, shade(brass, -0.6)], [1, shade(brass, 0.35)]]) });
  g.circle(DIAL, R - 16, { fill: g.radial(add(DIAL, [-20, -26]), 130, [[0, mix(look.deep, look.body, 0.42)], [1, look.deep]]), stroke: look.edge, width: 1.2 });
  // the gap: how far the blood is from where the body wants it
  if (Math.abs(a - b) > 0.002) g.wedge(DIAL, 60, Math.min(a, b), Math.max(a, b), { fill: E.cold > E.hot ? look.vein : look.blood, alpha: 0.42 });
  const cut = (r0, r1, step) => range(Math.round(7 / step) + 1, (i) => [at(r0, ang(35 + i * step)), at(r1, ang(35 + i * step))]);
  g.line(cut(81, 84.5, 0.1), { stroke: ink, thick: 0.6, alpha: 0.6 }).line(cut(78, 84.5, 0.5), { stroke: ink, thick: 1, alpha: 0.85 }).line(cut(74, 84.5, 1), { stroke: ink, thick: 2 });
  for (let k = 35; k <= 42; k++) g.type(String(k), at(98, ang(k)), 14.5, { fill: k === 37 ? look.ink : mix(ink, look.deep, 0.12), anchor: "middle", base: "middle", weight: 600 });
  g.type("°C", add(DIAL, [0, 62]), 13, { fill: mix(ink, look.deep, 0.3), anchor: "middle", base: "middle", italic: true });
  const hand = (dir, len, w, tail, color, lift) => { const L = [[-tail, -w * 0.8], [-tail, w * 0.8], [0, w], [len - w * 2.4, w * 0.62], [len - w * 2.4, w * 1.5], [len, 0], [len - w * 2.4, -w * 1.5], [len - w * 2.4, -w * 0.62], [0, -w]].map((p) => add(turn(p, dir), DIAL)), up = Math.cos(dir) - 0.8 * Math.sin(dir) > 0 ? -1 : 1, half = [[-tail, 0], [len, 0], [len - w * 2.4, up * w * 1.5], [len - w * 2.4, up * w * 0.62], [0, up * w], [-tail, up * w * 0.8]].map((p) => add(turn(p, dir), DIAL)); g.poly(L.map((p) => add(p, [lift * 0.6, lift])), { fill: look.edge, alpha: 0.5 }); g.poly(L, { fill: shade(color, -0.24), stroke: look.edge, width: 1.1 }).poly(half, { fill: shade(color, 0.16) }); };
  hand(a, 83, 5, 20, look.nerve, 3);
  hand(b, 58, 4.4, 26, look.blood, 5);
  g.circle(add(DIAL, [2, 3]), 12, { fill: look.edge, alpha: 0.5 }).circle(DIAL, 11, { fill: g.linear(add(DIAL, [-8, -8]), add(DIAL, [8, 8]), [[0, shade(brass, 0.5)], [1, shade(brass, -0.5)]]), stroke: look.edge, width: 1.1 }).line([add(DIAL, [-5.5, 4]), add(DIAL, [5.5, -4])], { stroke: look.edge, thick: 2 });
}

function alarm(g, look, k, t, env) {
  if (k <= 0.002) return; const N = 64, far = LINE.L - JOIN;
  for (let i = 0; i < N; i++) { const u = mod(t * 0.045 + i / N + 0.006 * spread(i, 3), 1), show = clamp((k * 1.12 - u) / 0.1) * Math.min(1, u * 18, (1 - u) * 24); if (show <= 0.004) continue;
    let p; if (u < 0.17) { const v = u / 0.17, q = polar(48, -0.75 + 1.5 * hash(i, 4), WC), e = LINE.at(JOIN).p; p = [lerp(q[0], e[0] + 13 * spread(i, 5), smooth(v)), lerp(q[1], e[1], v) + 14 * Math.sin(v * Math.PI) * spread(i, 6)]; } else { const o = LINE.at(JOIN + ((u - 0.17) / 0.83) * far); p = add(o.p, [13 * spread(i, 5), 0]); }
    if (near(env, p[0] - 12, p[1] - 12, p[0] + 12, p[1] + 12)) g.glow(p, 13, look.nerve, 0.55 * show).circle(p, 3.7, { fill: shade(look.nerve, 0.3), stroke: look.edge, width: 0.8, alpha: show }); }
}

const PREY = [[-52, -78, 0.6], [-86, 58, -0.7], [26, 96, 1.9], [-128, -22, 0.1], [74, -86, 2.4]];
function hunters(g, look, s, t, warm) {
  const go = s.hunt, at = add(WC, [-26 * go, 6 * go]), g0 = PREY[0], face = Math.atan2(g0[1], g0[0]);
  const eaten = phase(go, 0.35, 1), out = [];
  PREY.forEach(([x, y, rot], i) => { const u = i === 0 ? eaten : i === 1 ? phase(go, 0.1, 0.75) : 0, w = [3 * Math.sin(t * 0.9 + i * 2), 3 * Math.cos(t * 0.7 + i)], home = add(add(WC, [x, y], 1.12), w), in1 = add(at, i ? [-20, 24] : [-12, -26]); out.push({ i, u, p: [lerp(home[0], in1[0], u), lerp(home[1], in1[1], u)], rot: rot + 0.15 * Math.sin(t + i) }); });
  const one = (o) => germ(g, look, { at: o.p, r: 12.5, rot: o.rot, t: t * lerp(1, 0.45, warm), knobs: 10, color: mix(look.germ, look.guard, 0.55 * o.u), tails: 3 });
  out.filter((o) => o.u < 0.004 || o.i > 1).forEach(one);
  whiteCell(g, look, { at, r: 52, t: t * lerp(1, 1.8, warm), reach: { angle: face, k: 0.85 * (1 - eaten) }, seed: 3 });
  for (const o of out) if (o.i < 2 && o.u >= 0.004) one(o);
}

const BEADS = range(30, (i) => { const L = [[-196, -1120], [196, -1090], [-170, -1020], [178, -1040], [-120, -960], [-60, -960], [150, -985], [160, -890], [-120, -1050], [-240, -600], [-330, -560], [-150, -700], [220, -600], [300, -560], [150, -730], [-420, -540], [440, -520], [-90, -800], [-60, -720], [-280, -470]]; const b = L[i % L.length]; return [b[0] + 26 * spread(i, 91) * (i > 3 ? 1 : 0.2), b[1] + 30 * spread(i, 92)]; });
const bead = (g, look, p, r, long = 0) => { if (r <= 0.05) return; const c = mix(look.vein, look.ink, 0.45); g.poly(through([[0, -1 - long], [0.62, -0.5], [1, 0.25], [0.6, 0.94], [0, 1.1], [-0.6, 0.94], [-1, 0.25], [-0.62, -0.5]].map((q) => add(p, q, r)), 4, true), { fill: alpha(c, 0.78), stroke: look.edge, width: 0.8 }).circle(add(p, [-0.34, 0], r), r * 0.26, { fill: look.ink }); };
function sweat(g, look, k, t) { if (k > 0) BEADS.forEach((b, i) => { const u = mod(t * (0.1 + 0.06 * hash(i, 93)) + hash(i, 94), 1), run = phase(u, 0.55, 1); bead(g, look, add(b, [0, 46 * run]), 14 * (0.7 + 0.5 * hash(i, 95)) * k * phase(u, 0, 0.4) * (1 - phase(u, 0.9, 1)), 0.7 * run); }); }

// the same arcs on both sides of a shaking head
function nod(g, look, k, t) { if (k > 0) for (const side of [-1, 1]) for (let j = 0; j < 3; j++) g.line(range(9, (i) => { const v = (i / 8 - 0.5) * 2; return [side * (262 + 20 * j + 2 * Math.sin(t * 52 + j) - 12 * v * v), -1290 + v * (84 - 18 * j)]; }), { stroke: look.ink, thick: 4.4 - j, cap: "round", alpha: k * (0.6 - 0.16 * j) }); }

// short arcs beside a muscle that is shaking
function tremble(g, look, k, t) { if (k <= 0) return; const d = Math.atan2(POSE.E[1] - POSE.S[1], POSE.E[0] - POSE.S[0]), q = d - Math.PI / 2; for (const side of [-1, 1]) for (let j = 0; j < 3; j++) { const c = add(AC, polar(side * ((side > 0 ? 168 : 122) + 20 * j + 2 * Math.sin(t * 52 + j)), q)), l = 62 - 13 * j; g.line(range(9, (i) => { const v = (i / 8 - 0.5) * 2; return add(add(c, polar(v * l, d)), polar(-side * 9 * v * v, q)); }), { stroke: look.ink, thick: 3.4 - 0.7 * j, cap: "round", alpha: k * (0.75 - 0.2 * j) }); } }

// ---- a cut through the skin. Local units: 1 cm of page is far less than a millimeter of skin
const PATCH = [395, -589], PR = rad(14), PS = 0.5, EDGE = through([[146, -800], [152, -716], [226, -644], [390, -590], [560, -556], [640, -500], [600, -300]], 12).map((p) => turn(add(p, PATCH, -1), -PR).map((v) => v / PS));
// how far the outline of the shoulder lies below a straight line, so the cut follows it
const sag = (x) => { for (let i = 1; i < EDGE.length; i++) if (EDGE[i][0] >= x && EDGE[i - 1][0] < x) { const [a, b] = [EDGE[i - 1], EDGE[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])) - 4; } return 0; };
const low = ([x, y]) => [x, y + sag(x)];
function skin(g, look, { cold, hot, sweat: wet, flow, warm, t }) {
  const X = 530, bump = (x) => -15 * cold * Math.exp(-(((x + 140) / 40) ** 2)), top = (x) => 3 * Math.sin(x / 47) + 2 * Math.sin(x / 19 + 1) + bump(x) + sag(x), xs = range(141, (i) => lerp(-X, X, i / 140)), face = xs.map((x) => [x, top(x)]), flat = (y) => range(41, (i) => low([lerp(-X, X, i / 40), y]));
  for (const x of [-515, -265, -15, 235, 485]) g.glow([x, sag(x) + 20], 190, look.blood, clamp(0.5 * (flow - 0.2) * (0.6 + 0.6 * warm)));
  const pale = mix(mix(look.muscle, look.bone, 0.5 + 0.3 * cold), look.blood, 0.34 * hot), deepSkin = mix(mix(look.muscle, look.bone, 0.16 + 0.2 * cold), look.body, 0.34);
  g.poly([...face, [X, 560], [-X, 560]], { fill: g.linear([0, 20], [0, 400], [[0, mix(deepSkin, look.bone, 0.14)], [0.5, deepSkin], [1, shade(deepSkin, -0.3)]]) });
  g.line(range(15, (k) => range(40, (i) => { const x = lerp(-X, X, i / 39); return [x, sag(x) + 62 + k * 15 + 6 * Math.sin(x / (44 + 20 * hash(k, 1)) + k * 1.7)]; })), { stroke: look.bone, width: 1, alpha: 0.16 });
  for (let i = 0; i < 34; i++) { const x = -X + 20 + (i % 17) * 74 + (i > 16 ? 36 : 0), y = sag(x) + 372 + (i > 16 ? 62 : 0) + 8 * spread(i, 2); wax(g, range(26, (k) => { const a = (k / 26) * TAU; return [x + 41 * Math.cos(a) * (1 + 0.05 * Math.sin(3 * a + i)), y + 35 * Math.sin(a) * (1 + 0.05 * Math.sin(2 * a + i))]; }), mix(look.nerve, look.bone, 0.5), { depth: 11, steps: 3 }); }
  // blood comes up to the surface, gives off heat, and goes back down
  const r = 13.5 * flow, loops = [-580, -330, -80, 170, 420].map((a) => through([[a - 40, 236], [a, 205], [a + 2, 120], [a + 14, 74], [a + 65, 62], [a + 116, 74], [a + 128, 120], [a + 130, 240], [a + 160, 292]], 9).map(low));
  const net = [{ pts: flat(300), r: 17, kind: "vein" }, ...loops.map((pts) => ({ pts, r: (u) => lerp(12, r, smooth(clamp(u * 7)) * smooth(clamp((1 - u) * 7))), wall: 5, color: mix(mix(look.blood, look.bone, 0.42), look.vein, 0.15) }))], main = [{ pts: flat(236), r: 16, kind: "artery", wall: 8 }];
  vessels(g, look, net); stream(g, look, net[0].pts, { r: 17, size: 9, gap: 21, go: t * 30, oxygen: 0.12, dim: 0.22, seed: 4 });
  vessels(g, look, main); stream(g, look, main[0].pts, { r: 16, size: 9, gap: 20, go: t * 52, oxygen: 1, dim: 0.12, seed: 5 });
  loops.forEach((pts, i) => stream(g, look, pts, { r: (u) => lerp(12, r, smooth(clamp(u * 7)) * smooth(clamp((1 - u) * 7))), size: Math.min(8.6, Math.max(2.9, r * 0.9)), gap: 21, go: t * 26 * flow, oxygen: (u) => 1 - 0.75 * u, dim: 0.1, seed: 6 + i, from: 0.05, to: 0.95 }));
  // the outer skin
  wax(g, [...face, ...xs.map((x) => [x, 38 + 5 * Math.sin(x / 15) + bump(x) * 0.7 + sag(x)]).reverse()], pale, { depth: 11, steps: 5, width: 1.6 });
  g.line([13, 21].map((d) => xs.map((x) => [x, sag(x) + (top(x) - sag(x)) * 0.8 + d])), { stroke: shade(pale, -0.35), width: 0.8, alpha: 0.55 });
  // a hair, and the small muscle that stands it up when you are cold
  g.with({ at: [0, sag(-126)] }, () => { const root = [-126, 178], lean = lerp(0.5, 0.06, cold), d = [Math.sin(lean), -Math.cos(lean)], exit = add(root, d, (178 - bump(-140) * -0.6) / Math.cos(lean) * 0.98), tip = add(exit, d, 118), hairC = shade(mix(look.nerve, look.edge, 0.55), 0);
  g.line(through([add(root, d, 58), [-172, 100], [-208, 40]], 8), { stroke: look.edge, thick: 10 + 6 * cold + 2.4 * g.px }).line(through([add(root, d, 58), [-172, 100], [-208, 40]], 8), { stroke: mix(look.muscle, look.blood, 0.4 * cold), thick: 10 + 6 * cold });
  g.line([root, exit], { stroke: look.edge, thick: 25, cap: "round" }).line([root, exit], { stroke: mix(look.muscle, look.bone, 0.34), thick: 22, cap: "round" });
  wax(g, range(24, (k) => add(root, polar(17, (k / 24) * TAU))), mix(look.muscle, look.bone, 0.2), { depth: 5 });
  g.poly([[-4.5, 0], [4.5, 0], [3.6, 0.62], [0, 1], [-3.6, 0.62]].map(([a, v]) => { const p = [lerp(root[0], tip[0], v), lerp(root[1], tip[1], v)]; return add(add(p, [-d[1], d[0]], a), [26 * v * v * (1 - cold * 0.7), 10 * v * v * (1 - cold)]); }), { fill: hairC, stroke: look.edge, width: 1 }); });
  // a sweat gland: a coiled tube with a duct to the surface
  const coil = range(61, (i) => { const u = i / 60; return low(polar(lerp(5, 35, u), -2.45 - (1 - u) * TAU * 2.25, [115, 192])); }), duct = through([[88, 170], [94, 146], [116, 122], [100, 100], [114, 78], [102, 56], [110, 34], [106, 20], [109, 7]], 6).map(low), tube = mix(look.vein, look.bone, 0.42);
  for (const l of [coil, duct]) g.line(l, { stroke: look.edge, thick: 11 + 2.4 * g.px, cap: "round" }).line(l, { stroke: tube, thick: 11, cap: "round" }).line(l.map((p) => add(p, [-1.5, -2])), { stroke: shade(tube, 0.35), thick: 4, cap: "round", alpha: 0.6 });
  g.line(duct, { stroke: mix(look.vein, look.ink, 0.65), thick: 5.5 * wet, alpha: wet });
  for (const [x, k] of [[110, 1], [-405, 0.8], [372, 0.9], [-30, 0.62], [-232, 0.55], [250, 0.5]]) { const w = 34 * k * wet, h = 23 * k * wet; if (w > 0.4) { const y = top(x) + 1.5, c = mix(look.vein, look.ink, 0.5); g.poly([...range(25, (i) => { const a = Math.PI + (i / 24) * Math.PI; return [x + w * Math.cos(a), y + h * Math.sin(a) * 1.06]; })], { fill: alpha(c, 0.74), stroke: look.edge, width: 1.1 }).ellipse([x - w * 0.36, y - h * 0.62], w * 0.2, h * 0.13, { fill: look.ink }, -0.5); // and vapor carrying heat away
      g.line(range(3, (j) => range(16, (i) => { const v = i / 15; return [x + (j - 1) * w * 0.62 + 7 * Math.sin(v * 7 - t * 2.4 + j + x), y - h - 14 - v * 74 * k]; })), { stroke: look.ink, width: 1.6, alpha: 0.34 * wet, cap: "round" }); } }
}
