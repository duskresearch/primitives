// Two slots in a card, seen from above, and the light behind them. Everything comes from two numbers: how far a place is from one slot,
// and how far it is from the other. Where those differ by half a wave the light cancels. The waves are drawn far too long, and the words say so.
import { P, TAU, add, clamp, dist, lerp, perp, plot, polar, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { card, cardAt, screen, screenAt } from "./parts.mjs";

const L = 26, D = 430, W = 150, SLOT = 13, K = TAU / L, high = (tall) => (tall ? 400 : 252), DOWN = (tall) => (tall ? 1180 : 730); // one wave, the way to the card, half the card, its depth, the width of a slot, how far below it all the two waves are laid out
const spot = (gap, m) => { const a = (m * L) / 2, c = gap / 2; return a ? a * Math.sqrt(1 + (D * D) / (c * c - a * a)) : 0; }; // the place on the card where the two paths differ by m waves
/** The light that reaches a height y on the card: two waves added, tip to tail. b: how far the second slot is open. 1 slot alone gives about 1. */
const lands = (gap, y, b) => { const r = Math.hypot(D, y + gap / 2), q = Math.hypot(D, y - gap / 2), u = Math.sqrt(D / r), v = b * Math.sqrt(D / q); return u * u + v * v + 2 * u * v * Math.cos(K * (r - q)); };
/** How many waves farther the light from the lower slot has to come, and how the spot looks. */
const ahead = (s) => (Math.hypot(D, s.y - s.gap / 2) - Math.hypot(D, s.y + s.gap / 2)) / L, looks = (s) => { const I = lands(s.gap, s.y, 1) / 4; return I > 0.75 ? "bright" : I > 0.45 ? "half bright" : I > 0.12 ? "dim" : "dark"; };

export default {
  ask: "How can two lights add up to darkness?",
  live: true, still: 0.35,
  opening: { gap: 110, two: 1, field: 1, slip: 0, paths: 0, m: 0, extra: 0, y: 0, free: 0 },
  frame: [-190, -262, 740, 520], tall: [-62, -420, 570, 860],
  title: { set: {}, room: [0, 0, 1, 1], frame: [-516, -262, 960, 600], tall: [-56, -390, 550, 760] },
  beats: [
    { say: "Cut one narrow slot in a card and light fans out behind it. The far card glows evenly.", at: "r", set: { two: 0 }, room: [0, 0, 0.62, 1], tallRoom: [0, 0, 1, 0.86], frame: [-122, -250, 660, 500] },
    { say: "Open a second slot for more light, and dark stripes appear.", size: "l", at: "r", room: [0, 0, 0.62, 1], tallRoom: [0, 0, 1, 0.86], set: {} },
    { say: "Light is a wave, drawn here thousands of times too long. When the crests of two waves land together, they add up to one wave twice as tall.", at: "bl", set: {}, frame: [-160, 540, 640, 360], tall: [-20, 918, 300, 456] },
    { say: "Slide one of them by half a wave. Now every crest lands on a dip, and the two cancel. Nothing is left.", at: "bl", set: { slip: 0.5, field: 0.16, paths: 1 } },
    { say: "At the middle of the card, both waves have come the same distance. They land in step, so this stripe is bright.", at: "bl", set: { slip: 0.5, field: 0.16, paths: 1 }, frame: [-62, -168, 580, 346], tall: [-62, -420, 570, 860] },
    { say: "A little higher it is dark. Look at the two waves as they land: one is up when the other is down.", at: "r", set: { field: 0.12, paths: 1, m: 0.5 }, frame: [262, -166, 250, 190], tall: [290, -180, 190, 260] },
    { say: "They left in step. But the wave from the lower slot has farther to go, and the extra piece is half a wave long.", at: "bl", set: { field: 0, paths: 1, m: 0.5, extra: 1 }, frame: [-70, -78, 210, 158], tall: [-42, -110, 142, 210] },
    { say: "Go higher still, until the extra piece is one whole wave. Crest lands on crest again, and there is the next bright stripe.", at: "bl", set: { field: 0.16, paths: 1, m: 1, extra: 1 }, frame: [-62, -186, 580, 346], tall: [-62, -420, 570, 860] },
    { say: "This is interference: light leaves the two slots in lanes. Where the waves land in step, a lane gets double its share. Where they land half a wave apart, they cancel, and the lane stays dark.", at: "r", set: {}, frame: [-62, -240, 590, 480], tall: [-62, -420, 570, 860] },
  ],
  play: { say: "Slide the spot into a dark stripe. Then leave it there, and light it up by moving only the slots.", at: "r", set: { field: 0.5, paths: 1, extra: 1, free: 1, y: -spot(110, 1) } },
  handles: [
    { key: "y", min: -225, max: 225, label: "Height of the spot on the card", value: (s) => { const q = ahead(s), n = Math.round(Math.abs(q) * 10) / 10; return `${n ? `Light from the ${q > 0 ? "lower" : "upper"} slot comes ${n} ${n === 1 ? "wave" : "waves"} farther` : "Both lights come the same distance"}, and the spot is ${looks(s)}`; }, from: 10, at: (s) => [D, s.y] },
    { key: "gap", min: 56, max: 200, label: "Distance between the two slots", value: (s) => `The slots are ${Math.round((s.gap / L) * 10) / 10} waves apart, and the spot is ${looks(s)}`, from: 10, at: (s) => [0, s.gap / 2], drag: (p) => p[1] * 2 },
  ],
  thumb: 0, strip: [2, 4, 7, 9],
  draw(g, s, { look, t, view, tall }) {
    const c = s.gap / 2, A = [0, -c], B = [0, c], gold = mix(look.light, wavelength(592), 0.3), run = (t * 15) % L, hi = high(tall), low = DOWN(tall), floor = tall ? 600 : 345;
    if (view[1] < floor + 200) {
      const far = screenAt({ a: [D, -hi], b: [D, hi], wide: W, side: -1, near: 1 });
      screen(g, look, far, { color: mix(look.bone, look.ground, 0.62), thick: 10, show: (g, { w, h }) => stripes(g, gold, s, w, h) });
      // light on its way to the slots, and a dark card that stops the rest of it
      arrive(g, look, gold, view, run, lerp(0.35, 1, s.field));
      const q = s.free ? s.y : -spot(s.gap, s.m), Q = [D, q];
      if (s.field > 0) g.with({ clip: [[0, -9e2], [D, -9e2], [D, 9e2], [0, 9e2]], blend: "screen" }, () => {
        if (s.two < 1) rings(g, gold, A, run, s.field * (1 - s.two));
        if (s.two > 0) lanes(g, look, gold, s.gap, run, s.field * s.two);
      });
      if (s.paths > 0) paths(g, look, gold, s, A, B, Q, run);
      card(g, look, cardAt({ a: [0, -hi - 170], b: [0, hi + 170], gaps: [[-c, SLOT], [c, SLOT * s.two]], side: -1 }), { deep: 120, thick: 5 });
      for (const [p, k] of [[A, 1], [B, s.two]]) g.glow(p, 46, gold, 0.75 * k * (1 - 0.72 * clamp(1 - s.field * 9) * s.paths));
      if (s.paths > 0) { extra(g, look, gold, s, A, B, Q, run); mark(g, look, gold, s, Q); }
      // the light dies away below, so the reader can travel down to the two waves
      if (view[3] > floor) g.rect(view[0] - 50, floor, view[2] - view[0] + 100, low, { fill: g.linear([0, floor], [0, floor + 130], [[0, alpha(look.ground, 0)], [1, look.ground]]) });
    }
    if (view[3] > low - 330) g.with({ at: [0, low] }, () => adding(g, look, gold, s, t, view, tall));
  },
  notes: {
    answer: "Light is a wave, with crests and dips. Light from two slots travels different distances to the same place. Where one path is half a wave longer, crests land on dips and cancel, so that place is dark. The missing light turns up in the bright stripes. This adding and canceling is called interference.",
    meet: [
      ["Soap bubbles", "Light bounces off the outside of the skin and off the inside. The two reflections cancel some colors and strengthen others, and the colors shift as the skin gets thinner."],
      ["Headphones that cancel noise", "A tiny microphone hears the hum of the plane. The speaker plays the same wave moved by half a wave, so crest lands on dip and the hum fades."],
      ["Blue morpho butterflies", "Their wings hold no blue pigment. Fine layers on the scales send back light in such a way that only the blue waves land in step."],
      ["Detecting colliding black holes", "LIGO lets two laser beams meet after a trip through empty steel tubes 4 kilometers long. A change far smaller than an atom shows up as light where there was dark."],
    ],
    number: ["0.0006 mm", "The length of one wave of orange light. More than 150 of them fit into the thickness of a sheet of paper, which is one reason you rarely notice stripes like these. The other is that waves from the Sun or a lamp are a jumble and seldom keep in step."],
    wrong: ["Adding light always makes a place brighter.", "Add a wave to itself half a wave late and you get nothing. Two slots can leave a spot darker than one slot did."],
    about: { name: "Wave interference", wiki: "https://en.wikipedia.org/wiki/Wave_interference" }, see: ["optics/diffraction", "optics/refraction", "music/beats", "spacetime/gravitational-waves"],
  },
};

/** The far card, each height as bright as the two waves make it there. */
function stripes(g, gold, s, w, h) {
  const n = 120, k = lerp(0.35, 1, Math.max(s.field, s.paths)), ends = (i) => smooth(clamp((Math.min(i, n - i) / n) * 9));
  g.rect(-w / 2, -h / 2, w, h, { fill: g.linear([0, -h / 2], [0, h / 2], range(n + 1, (i) => { const I = lands(s.gap, lerp(-h / 2, h / 2, i / n), s.two) / 4; return [i / n, alpha(mix(gold, "#fffaf0", 0.35 * I), 0.98 * clamp(I * 1.05) ** 0.8 * k * lerp(0.55, 1, ends(i)))]; })) });
}
/** Level waves coming in from the left. */
function arrive(g, look, gold, [x0], run, k) {
  const R = 112, a = Math.max(x0 - 10, -520), soft = (o) => g.linear([0, -R], [0, R], [[0, alpha(gold, 0)], [0.22, alpha(gold, o)], [0.78, alpha(gold, o)], [1, alpha(gold, 0)]]), near = (x) => smooth(clamp((x + 470) / 400));
  g.with({ blend: "screen" }, () => {
    for (let x = -L / 2; x > a; x -= L / 2) g.rect(x, -R, L / 2, 2 * R, { fill: soft(0.24), alpha: k * near(x) });
    for (let x = run - L; x > a; x -= L) g.line([[x, -R], [x, R]], { stroke: soft(1), thick: L * 0.3, alpha: 0.7 * k * near(x), cap: "butt" });
  });
}
/** Waves from one slot alone. */
function rings(g, gold, A, run, k) {
  g.circle(A, 700, { fill: g.radial(A, 700, [[0, alpha(gold, 0.5)], [0.12, alpha(gold, 0.26)], [0.6, alpha(gold, 0.13)], [1, alpha(gold, 0)]]), alpha: k });
  for (let r = run; r < 720; r += L) g.arc(A, r, -Math.PI / 2, Math.PI / 2, { stroke: gold, thick: L * 0.3, alpha: k * lerp(0.62, 0.3, clamp(r / 480)) * clamp(r / 30) * smooth(clamp((720 - r) / 260)), cap: "butt" });
}
/** Both slots at once. Along a curve where the paths differ by v, the two waves always add up to the same height, 2 cos(pi v / L).
 *  So the light runs in lanes, with crests in step inside each lane and nothing between them. */
function lanes(g, look, gold, gap, run, k) {
  const c = gap / 2, at = (u, v) => { const y = (v * u) / (4 * c), r = (u + v) / 2; return [Math.sqrt(Math.max(0, r * r - (y + c) ** 2)), y]; }, far = 1500, wash = g.radial([0, 0], 700, [[0, gold], [0.6, gold], [1, alpha(gold, 0)]]), us = range(26, (i) => gap + (far - gap) * (i / 25) ** 1.6), top = Math.floor(gap / L + 0.5);
  for (let m = -top; m <= top; m++) {
    const lim = (v) => clamp(v, -gap + 0.01, gap - 0.01), open = k * smooth(clamp((gap / L - Math.abs(m) + 0.42) / 0.5)); if (open < 0.01) continue; // the outermost lanes open as the slots move apart
    for (const [w, a] of [[0.44, 0.07], [0.34, 0.09], [0.23, 0.1], [0.11, 0.1]]) g.poly([...us.map((u) => at(u, lim((m - w) * L))), ...us.map((u) => at(u, lim((m + w) * L))).reverse()], { fill: wash, alpha: a * open });
    // the crests, each one a sliver as thick as the wave is tall there
    const vs = range(13, (i) => lim(m * L + L * 0.47 * (-1 + i / 6)));
    for (let q = run + (m & 1 ? L / 2 : 0); q < far / 2; q += L) {
      if (q < c + 1) continue; const th = (v) => L * 0.2 * Math.abs(Math.cos((Math.PI * v) / L)) ** 0.8, edge = (z) => vs.map((v) => at(Math.max(gap, 2 * (q + z * th(v))), v));
      g.poly([...edge(-1), ...edge(1).reverse()], { fill: mix(gold, look.ink, 0.28), alpha: open * lerp(0.95, 0.5, clamp((q - c) / 420)) * smooth(clamp((700 - q) / 240)) });
    }
  }
}
/** The two waves on their way to one spot, and how much farther one of them has to come. */
function paths(g, look, gold, s, A, B, Q, run) {
  const tint = { a: mix(look.glass, look.ink, 0.25), b: mix(look.enamel, look.light, 0.18) }, a = s.paths, H = 7.5;
  for (const [p, c] of [[A, tint.a], [B, tint.b]]) {
    const R = dist(p, Q), d = unit(sub(Q, p)), n = perp(d), N = Math.round(R / clamp(4 * g.px, 0.5, 1.7));
    const wave = range(N + 1, (i) => { const r = (R * i) / N; return add(add(p, d, r), n, -H * lerp(0.75, 1, smooth(clamp(r / 9))) * smooth(clamp((R - r) / 6 + 0.15)) * Math.cos(K * (r - run))); });
    g.line([p, Q], { stroke: c, width: 1, alpha: 0.4 * a }).beam(wave, c, { thick: 2.7, glow: 0.55, alpha: a, core: c });
  }
}
/** Swing the shorter path over the longer one: what sticks out is how much farther that wave has to come. */
function extra(g, look, gold, s, A, B, Q, run) {
  const ra = dist(A, Q), rb = dist(B, Q), more = Math.abs(ra - rb), a = s.paths; if (s.extra <= 0 || more < 1) return;
  const [near, longer] = ra < rb ? [A, B] : [B, A], r = Math.min(ra, rb), d = unit(sub(Q, longer)), n = perp(d), e = add(longer, d, more), a0 = Math.atan2(near[1] - Q[1], near[0] - Q[0]), a1 = Math.atan2(e[1] - Q[1], e[0] - Q[0]), turn = ((a1 - a0 + Math.PI * 3) % TAU) - Math.PI;
  const box = [add(longer, n, -14), add(e, n, -14), add(e, n, 14), add(longer, n, 14)], waves = more / L, says = Math.abs(waves - 0.5) < 0.04 ? "half a wave" : Math.abs(waves - 1) < 0.04 ? "one wave" : "", side = longer === B ? 1 : -1;
  const piece = range(25, (i) => { const r = (more * i) / 24; return add(add(longer, d, r), n, -7.5 * lerp(0.75, 1, smooth(clamp(r / 9))) * Math.cos(K * (r - run))); });
  g.poly(box, { fill: alpha(gold, 0.3), stroke: gold, width: 1.6, alpha: s.extra * a }).line(piece, { stroke: mix(gold, look.ink, 0.4), thick: 3, alpha: s.extra * a }).label(says, add(add(longer, d, more * 0.5), n, 14 * side + 16 * side * g.px), { alpha: s.extra * a, size: 15, anchor: "start", color: look.ink, halo: true }).line(range(25, (i) => polar(r, a0 + turn * (-0.12 + (1.24 * i) / 24), Q)), { stroke: look.ink, width: 1.2, dash: [4, 5], alpha: 0.8 * s.extra * a });
}
/** The spot itself, as bright as the two waves leave it. */
function mark(g, look, gold, s, Q) {
  const I = lands(s.gap, Q[1], s.two) / 4; g.glow(Q, 60, gold, 0.95 * I * s.paths).circle(Q, 9, { fill: mix(shade(look.ground, -0.3), mix(gold, look.ink, 0.5), I), stroke: look.ink, width: 1.6, alpha: s.paths });
}
/** Two waves, and under them what they add up to. */
function adding(g, look, gold, s, t, [x0, , x1], tall) {
  const len = tall ? 118 : 160, amp = tall ? 42 : 30, k = TAU / len, move = t * 26, tone = [mix(look.glass, look.ink, 0.25), mix(look.enamel, look.light, 0.18), gold], rows = [[tall ? -212 : -136, 0], [tall ? -100 : -52, s.slip]].map(([y, slip]) => ({ y, f: (x) => amp * Math.cos(k * (x - move) - TAU * slip) }));
  rows.push({ y: tall ? 96 : 82, f: (x) => rows[0].f(x) + rows[1].f(x) });
  const n = Math.round((x1 - x0) / 5), tall2 = Math.abs(Math.cos(Math.PI * s.slip)), first = Math.floor((x0 - move) / len);
  // a thread from each crest of the first wave, down to what it adds up to
  for (let i = first; i <= first + Math.ceil((x1 - x0) / len) + 1; i++) { const x = move + i * len; g.line([[x, rows[0].y - amp], [x, rows[2].y - rows[2].f(x)]], { stroke: look.ink, width: 1.1, dash: [2, 5], alpha: 0.5 }); }
  rows.forEach(({ y, f }, i) => {
    const w = plot((x) => y - f(x), x0 - 4, x1 + 4, n), h = i === 2 ? 2 * amp : amp, k = i === 2 ? tall2 : 1;
    if (i === 2) g.rect(x0, y - 130, x1 - x0, 260, { fill: g.linear([0, y - 130], [0, y + 130], [[0, alpha(gold, 0)], [0.5, alpha(gold, 0.3)], [1, alpha(gold, 0)]]), alpha: tall2 ** 2, blend: "screen" });
    g.poly([[x0 - 4, y], ...w, [x1 + 4, y]], { fill: g.linear([0, y - h], [0, y + h], [[0, alpha(tone[i], 0.6)], [0.5, alpha(tone[i], 0.1)], [1, alpha(tone[i], 0.34)]]) });
    g.line([[x0, y], [x1, y]], { stroke: look.soft, width: 1, alpha: 0.5 }).beam(w, tone[i], { thick: i === 2 ? lerp(1.6, 5, k) : 3.6, glow: i === 2 ? 1.1 * k : 0.8, alpha: lerp(0.45, 1, k) });
  });
}
