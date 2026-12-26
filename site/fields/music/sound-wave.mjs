import { TAU, clamp, hash, lerp, part, polar, range, smooth, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { air, fork } from "./parts.mjs";
import { voices } from "./_sound.mjs";

// A tuning fork and the air around it. The air touching an arm moves with the arm, and air farther out makes the same move later:
//   shift = A * cos(TAU * (t - d / wave)),   d is the distance from the fork's side
// Everything is worked out in the fork's own frame: x out from its side, y down along its handle. A phone lays the fork on its side, so sound runs up the page.
const K = 2, H = 17 * K, SIDE = 22.5 * K, Y0 = -88 * K, Y1 = -210 * K, WAVE = 150, RATE = 0.75, AMP = 6.5, EYE = -345, EAR = 610, CM = 438 / 12, REAL = 78 * CM, GRIP = 0;
const page = (tall) => (tall ? ([x, y]) => [y, -x] : (q) => q), local = (tall) => (tall ? ([x, y]) => [-y, x] : (q) => q);

/** How far the air resting at local [x, y] has moved out from the fork, and in which direction. */
function push([x, y], { t, amp, wave, far, old = 0 }) {
  const py = clamp(y, Y1, Y0), l = Math.hypot(x, y - py) || 1e-6, d = l - SIDE, u = (Y0 - py) / (Y0 - Y1), out = Math.max(0, d);
  // near the arm the size is the arm's own swing; farther out it is set by how hard the air is squeezed, so bunches look alike at any wavelength
  const long = clamp((wave - WAVE) / 1500), size = lerp(amp * K, ((amp / AMP) * lerp(0.64, 0.42, long) * wave) / TAU, smooth(out / lerp(wave * 0.5, 650, long))) * lerp(u * u, 0.5 + 0.5 * u, smooth(out / 240)) * (105 / (105 + (out * WAVE) / wave)) ** 0.22;
  const front = clamp((far - out) / (wave * 0.35)), a = size * Math.max(front, old) * Math.min(1, l / SIDE) * Math.cos(TAU * (t - out / wave));
  return [(x / l) * a, ((y - py) / l) * a];
}

export default {
  ask: "What moves through the air when you hear a sound?",
  live: true, still: 0.1, thumb: 0, strip: [1, 2, 4, 5],
  opening: { amp: AMP, wave: WAVE, far: 1500, dust: 1, watch: 0, at: 304, graph: 0, ear: 0, ruler: 0, right: 0, left: 0, top: 0, corner: 0 },
  frame: [-140, -560, 900, 470], tall: [-520, -800, 440, 900],
  title: { at: "bl", set: { corner: 1, watch: 1, at: -330 }, frame: [-600, -500, 820, 470], tall: [-478, -500, 520, 760] },
  beats: [
    { say: "Strike a tuning fork and its two arms swing out and in together. This one swings 440 times a second. Here it is slowed down.", at: "r", set: { dust: 0, far: 0, at: -330 }, frame: [-150, -458, 300, 440], tall: [-452, -190, 370, 430] },
    { say: "The space around it looks empty, but it is full of air. An arm swinging out squeezes the air beside it. Swinging back, it lets that air thin out.", at: "r", set: { right: 1, far: 280, at: -330 }, frame: [12, -478, 200, 206], tall: [-476, -250, 210, 280] },
    { say: "Squeezed air pushes on the air beyond it, which squeezes in turn. The bunching travels outward, and the thin patches follow.", at: "bl", set: { at: 424 }, frame: [-140, -590, 1000, 480], tall: [-520, -800, 440, 900] },
    { say: "The push runs on, and the red speck of air stays behind.", size: "l", at: "l", set: { watch: 1, left: 1, at: 424 }, frame: [356, -445, 250, 200], tall: [-455, -630, 220, 300] },
    { say: "Each bunch presses on a thin skin inside your ear, and each thin patch lets it spring back. It sways in step with the fork, and three tiny bones carry the sway to the inner ear, coiled like a snail.", at: "r", set: { ear: 1, at: 424 }, frame: [428, -772, 1192, 745], room: [0, 0, 1, 1], tall: [-600, -1190, 510, 760] },
    { say: "Plot how crowded the air is, and you get the wavy line people draw. It is a graph. The air never takes that shape.", at: "tr", set: { graph: 1, top: 1 }, frame: [-70, -470, 760, 420], tall: [-480, -740, 520, 1060] },
    { say: "At true size the bunches are 78 centimeters apart. Each bit of air hands the push to the next, and the push crosses a room at 343 meters a second. The air stays in the room.", at: "tl", set: { wave: REAL, far: 20000, ruler: 1, top: 1 }, frame: [-500, -1300, 4200, 1700], tall: [-1300, -3400, 1900, 3900] },
  ],
  play: { say: "Tap the fork, then strike it, and try to make the harder push arrive sooner. Then look for a spot where the sound carries the red speck off.", at: "bl", set: { wave: WAVE, far: 1500, ruler: 0, top: 0, ear: 1, watch: 1, at: 304 }, frame: [-130, -650, 1290, 645], tall: [-590, -1230, 470, 1330] },
  handles: [{ key: "at", min: 60, max: 500, label: "Which speck of air to follow", from: 8, keeps: true, value: (s) => `A speck of air ${(s.at / WAVE).toFixed(1)} bunches out from the fork. It sways in place.`, at: (s, env) => page(env.tall)([SIDE + s.at, EYE + GRIP * env.px]), drag: (p, s, env) => local(env.tall)(p)[0] - SIDE }],
  buttons: [{ name: "soft", label: "Tap it", from: 8, lasts: 9, says: "A faint push runs out to the ear and barely moves the eardrum", set: { amp: 3 } }, { name: "hard", label: "Strike it", from: 8, lasts: 9, says: "A strong push runs out. It takes as long to reach the ear as a faint one, and moves the eardrum further", set: { amp: 7.4 } }],
  audioLabel: "Hear the fork",
  // One pure tone, as loud as the arms swing wide. It is heard at its real speed.
  audio(ac, out) { const v = voices(ac, out, 1, "pure"); return { update(s, env) { v.set(0, 440, Math.min(env.since?.soft ?? 9, env.since?.hard ?? 9) < 0.05 ? 0 : (0.8 * s.amp) / 7.4); }, stop: v.stop }; },
  draw(g, s, env) {
    const { look, view: v, tall } = env, P = page(tall), L = local(tall), t = env.t * RATE, since = Math.min(env.since.soft, env.since.hard), ran = since * RATE * s.wave;
    const o = { t, amp: s.amp, wave: s.wave, far: Math.min(s.far, ran), old: since < 0.6 ? 1 - since / 0.6 : 0 }, move = (q) => { const m = push(q, o); return [q[0] + m[0], q[1] + m[1]]; };
    // things drawn for one wavelength step aside while the wave stretches to its true size
    const real = (s.wave - WAVE) / (REAL - WAVE), near = 1 - smooth(part(real, 0.02, 0.16)), earOn = smooth(part(s.ear, 0, 0.62)) * (1 - smooth(part(real, 0.01, 0.45))), graphOn = s.graph * near, rulerOn = s.ruler * smooth(part(real, 0.5, 1)), speckOn = s.watch * near;
    // ---- the air
    const w = v[2] - v[0], h = v[3] - v[1];
    // at true size the air sways farther than the margin air() keeps around the page, so it is given a wider page
    const kept = g.env, wide = 330 * clamp(real * 2); if (wide) g.env = { ...kept, view: [v[0] - wide, v[1] - wide, v[2] + wide, v[3] + wide] };
    if (s.dust > 0.01) g.with({ alpha: s.dust }, () => air(g, look, (p) => P(push(L(p), o)), { step: lerp(11, 24, s.ruler), color: mix(look.ink, look.cobalt, 0.3), fade: (p) => {
      let f = 1; if (!tall && !env.thumb) { const x = (p[0] - v[0]) / w, y = (p[1] - v[1]) / h, low = w > 1.9 * h ? 0.17 : 0;
        if (s.right > 0) f *= 1 - s.right * smooth(part(x, 0.5, 0.62)); if (s.left > 0) f *= 1 - s.left * smooth(part(x, 0.52, 0.42)); if (s.top > 0) f *= 1 - s.top * smooth(part(y, 0.3 + low, 0.2 + low));
        if (s.corner > 0) f *= 1 - s.corner * smooth(part(Math.hypot(x / 0.56, (1 - y) / 0.36), 1.12, 0.86)) - s.corner * smooth(part(Math.hypot((1 - x) / 0.12, (1 - y) / 0.15), 1.1, 0.75)); }
      if (s.graph > 0) f *= 1 - s.graph * smooth(part(L(p)[1], -255, -215)); return f; } }));
    g.env = kept;
    // the ear, the graph and the ruler come in from off the page
    const long = tall ? h : w; if (earOn > 0) ear(g, look, P, push([EAR + 322, EYE], o)[0], 1.2 * long * (1 - earOn), tall);
    if (graphOn > 0.005) graph(g, look, P, move, o, graphOn * (tall ? 560 : 640));
    if (rulerOn > 0) ruler(g, look, P, (1 - rulerOn) * 1.1 * (tall ? w : h), tall);
    fork(g, look, { at: [0, 0], k: K, rot: tall ? -Math.PI / 2 : 0, t, amp: s.amp * (since < 0.05 ? 0 : 1) });
    // ---- one speck to follow, and the short track it never leaves
    if (speckOn > 0.01) { const at = tall ? Math.abs(s.at) : s.at, q = [at < 0 ? at - SIDE : at + SIDE, EYE], z = Math.max(6.4, 9 * env.px) * lerp(0.3, 1, smooth(speckOn)), a = push(q, { ...o, t: Math.abs(s.at) / s.wave })[0], c = P(move(q)), y = EYE + z + 9 * env.px, e = 4 * env.px, tick = (x) => [P([x, y - e]), P([x, y + e])];
      g.with({ alpha: clamp(speckOn * 3) }, () => {
        g.line([[P([q[0] - a, y]), P([q[0] + a, y])], tick(q[0] - a), tick(q[0] + a)], { stroke: look.string, width: 2.2 }).circle([c[0] + z * 0.3, c[1] + z * 0.45], z, { fill: look.shadow, alpha: 0.4 }).circle(c, z, { fill: g.radial(c, z * 1.03, [[0, shade(look.string, 0.55)], [0.4, look.string], [1, shade(look.string, -0.3)]], [c[0] - z * 0.34, c[1] - z * 0.4]), stroke: look.edge, width: 1.2 }); }); }
  },
  notes: {
    answer: "A push. Something that shakes, like the arm of a fork, squeezes the air beside it and then lets it thin out. Each bit of air passes the squeeze to the next and swings back to where it was. The bunches race outward while the air itself stays near home. That traveling push is a sound wave.",
    meet: [["Thunder", "Lightning heats the air so fast that it swells with a bang. The push takes about three seconds to cover a kilometer."], ["A loudspeaker", "A paper cone does the job of the fork. It moves in and out and shoves the air in front of it."], ["Under water", "Water is much harder to squeeze than air, and the push runs through it more than four times as fast."], ["A spacewalk", "Outside a spacecraft there is no air to carry the push, so astronauts talk by radio."]],
    number: ["343 m/s", "How fast the bunches travel through air at 20 degrees Celsius. In warmer air they go a little faster."],
    wrong: ["Sound is air flying from the instrument to your ear.", "That would be wind. The air at your ear was there all along. In ordinary talk each bit of it sways by far less than the width of a hair."],
    about: { name: "Sound", wiki: "https://en.wikipedia.org/wiki/Sound" }, see: ["music/echo", "music/standing-wave", "music/doppler-shift"],
  },
};

// An ear cut open from top to bottom, in the fork's frame: x runs into the head, y runs down, and [0, 0] is the mouth of the canal.
const TOP = [[176, -6000], ...through([[176, -520], [162, -330], [150, -232], [128, -208], [104, -228], [76, -286], [40, -338], [-2, -360], [-40, -344], [-54, -308], [-40, -284], [-20, -290], [-8, -268], [-14, -226], [-31, -186], [-34, -150], [-14, -116], [16, -84], [56, -57], [104, -43], [190, -35], [306, -31]], 10)];
const LOW = [...through([[338, 31], [190, 34], [120, 42], [66, 57], [30, 82], [-4, 96], [-28, 120], [-34, 160], [-22, 208], [6, 244], [42, 250], [70, 222], [88, 188], [112, 178], [136, 208], [152, 290], [172, 520]], 10), [172, 6000]];
const BONE = through([[128, -20], [150, -66], [206, -92], [262, -132], [340, -158], [440, -154], [524, -118], [564, -40], [560, 50], [512, 112], [424, 138], [330, 112], [250, 80], [180, 68], [132, 50]], 10, true);
const ROOM = [[306, -31], ...through([[304, -38], [314, -76], [344, -108], [384, -114], [410, -92], [412, -52], [420, -12], [424, 26], [404, 58], [368, 64], [346, 46], [338, 31]], 10)];
/** sway: how far the air at the eardrum has moved. slide: how far off to the side the ear still is. */
function ear(g, look, P, sway, slide, tall) {
  const skin = mix(look.ivory, look.string, 0.3), bone = mix(look.ivory, look.spruce, 0.42), X = ([x, y]) => P([EAR + slide + x, EYE + y]), many = (l) => l.map(X), m = clamp(sway * 1.3, -11, 11), e = 2.4 * g.px;
  const flesh = many([[9000, -6000], ...TOP, ...LOW, [9000, 6000]]), room = many(ROOM), bones = many(BONE);
  g.poly(flesh, { fill: g.linear(X([-40, 0]), X([470, 0]), [[0, shade(skin, 0.18)], [0.4, skin], [1, shade(skin, -0.12)]]) });
  g.with({ clip: flesh }, () => {
    // the bone around the inner part of the canal, full of small holes
    g.poly(bones, { fill: g.linear(X([150, -150]), X([520, 130]), [[0, shade(bone, 0.3)], [1, shade(bone, -0.08)]]), stroke: shade(skin, -0.42), width: 1.1 });
    g.with({ clip: bones }, () => { for (let i = 0; i < 230; i++) { const p = [140 + 420 * hash(i, 1), -150 + 285 * hash(i, 2)], r = 2 + 3.4 * hash(i, 3), in1 = Math.abs(p[1]) < 50 && p[0] < 345, coil = Math.hypot(p[0] - 488, p[1] - 14) < 76; if (!in1 && !coil) g.ellipse(X(p), r * 1.3, r, { fill: shade(bone, -0.24), alpha: 0.75 }, hash(i, 4) * 3); } });
    g.poly(flesh, { stroke: shade(skin, 0.45), thick: 13, alpha: 0.6 });
  });
  // the room behind the eardrum, and the snail that the sway ends up in
  g.poly(room, { fill: g.linear(X([310, -110]), X([420, 60]), [[0, shade(skin, -0.6)], [1, shade(skin, -0.42)]]) }).line(many(ROOM.slice(1)), { stroke: look.edge, width: 1.3 });
  const C = [492, 40], shell = (u) => polar(54 * (1 - u / 2.9) ** 0.9, -Math.PI / 2 + u * TAU, C), turnOne = range(61, (i) => shell(i / 60)), tubeC = mix(look.string, look.ivory, 0.52), snail = many([[422, -20], [452, -18], ...turnOne, [452, 6], [422, 8]]);
  g.poly(snail, { fill: g.radial(X([474, 18]), 78, [[0, shade(tubeC, 0.3)], [0.55, tubeC], [1, shade(tubeC, -0.22)]]), stroke: look.edge, width: 1.3 }).line(many(range(120, (i) => shell(0.97 + (1.65 * i) / 119))), { stroke: look.edge, thick: 1.8 }).line(many(range(150, (i) => { const u = 0.04 + (2.2 * i) / 149, p = shell(u), k = 0.86; return [C[0] + (p[0] - C[0]) * k, C[1] + (p[1] - C[1]) * k]; })), { stroke: shade(tubeC, 0.5), thick: 2.2, alpha: 0.7 });
  // the eardrum: a shallow cone that leans, pulled inward in the middle
  const drum = many(range(25, (i) => { const u = i / 12 - 1; return [322 + 16.5 * u + (7 + m) * (1 - Math.abs(u) ** 1.7), 33 * u]; }));
  g.poly(drum, { fill: look.ground, stroke: look.ground, width: 1 }).line(drum, { stroke: look.edge, thick: 5.6 + e, cap: "butt" }).line(drum, { stroke: look.string, thick: 5.6, cap: "butt" });
  // hammer, anvil and stirrup, hung from the roof of the room. They swing with the eardrum
  const hang = [352, -84], swing = (p) => turn(p, -m / 86, hang), ivory = shade(look.ivory, 0.1), part1 = (pts, thick) => [pts, thick], push = (p) => [p[0] + m * 0.8, p[1]];
  const limbs = [part1([[336, 5], [329, -32], [333, -58], [342, -80]].map(swing), 7), part1([[366, -80], [382, -44], [388, -14], [394, -8]].map(swing), 7)], balls = [[swing([341, -86]), 14], [swing([366, -86]), 12]], stirrup = [[[396, -8], [406, -19], [418, -22]], [[396, -8], [406, 3], [418, 6]], [[418, -26], [418, 10]]].map((l) => l.map(push));
  for (const [more, c] of [[e, look.edge], [0, ivory]]) { for (const l of stirrup) g.line(many(l), { stroke: c, thick: 4.6 + more, cap: "round" }); for (const [l, th] of limbs) g.line(many(through(l, 8)), { stroke: c, thick: th + more, cap: "round" }); for (const [p, r] of balls) g.circle(X(p), r + more / 2, { fill: more ? c : g.radial(X(p), r, [[0, shade(ivory, 0.4)], [1, shade(ivory, -0.18)]], X([p[0] - 4, p[1] - 4])) }); }
  g.line([many(TOP), many(LOW)], { stroke: look.edge, width: 1.5 });
  g.label("eardrum", X(tall ? [268, -96] : [246, -186]), { size: 15, color: look.edge, anchor: tall ? "end" : "middle", to: X([309, -26]) });
}

/** How crowded the air is along one line, plotted under the air it belongs to. */
function graph(g, look, P, move, o, long) {
  if (long < 16) return; const base = -120, HIGH = 74, xs = range(241, (i) => SIDE + lerp(15, long, i / 240)), e = 0.5, dense = (x) => 1 - (move([x + e, EYE])[0] - move([x - e, EYE])[0]) / (2 * e), pts = xs.map((x) => P([x, base - HIGH * dense(x)]));
  g.line([P([SIDE, base]), P([SIDE + long, base])], { stroke: look.edge, width: 1.4 });
  // a thread from each bunch down to its peak
  for (let m = -1; m < 8; m++) { const d = (o.t % 1 + 0.25 + m) * o.wave; if (d < 24 || d > long - 10) continue; const x = SIDE + d; g.line([P([x, -225]), P([x, base - HIGH * dense(x) - 5])], { stroke: look.edge, width: 1.2, dash: [3, 4], alpha: 0.7 * clamp((d - 24) / 30) * clamp((long - 10 - d) / 30) }); }
  g.line(pts.map(([x, y]) => [x + 2.5, y + 5]), { stroke: look.shadow, thick: 5, alpha: 0.3 }).cord(pts, 5, look.string, { light: 0.5 });
}

/** A wooden ruler, 78 centimeters long, lying beside the fork at the fork's own scale. slide: how far off the page it still is. */
function ruler(g, look, P, slide, tall) {
  const y0 = 90 + slide, y1 = y0 + 160, X = (c) => SIDE + c * CM, box = (a, b, c, d) => [P([a, c]), P([b, c]), P([b, d]), P([a, d])];
  g.poly(box(X(0), X(78), y0, y1).map(([x, y]) => [x + 16, y + 22]), { fill: look.shadow, alpha: 0.4 }).poly(box(X(0), X(78), y0, y1), { fill: g.linear(P([0, y0]), P([0, y1]), [[0, shade(look.spruce, 0.2)], [1, shade(look.spruce, -0.1)]]), stroke: look.edge, width: 1.2 });
  g.line(range(77, (i) => [P([X(i + 1), y0]), P([X(i + 1), y0 + ((i + 1) % 10 ? 28 : 60)])]), { stroke: look.edge, width: 1, cap: "butt" });
  const q = P([X(39), y1 - 56]); g.with({ at: q, rot: tall ? -Math.PI / 2 : 0 }, () => g.type("78 cm", [0, 0], 92, { fill: look.edge, weight: 600 }));
}
