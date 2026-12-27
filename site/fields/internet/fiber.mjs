// One strand of glass, seen from the side. Light is traced through it bounce by bounce (`_fiber.mjs`), so it stays in or leaks out by itself.
// The same strand comes out of a cable (behind its near end), and that cable lies on the sea floor (far below). On a phone the strand climbs, so it fills a tall page.
import { space, turned, add3 } from "../../engine/solid.mjs";
import { add, clamp, dist, lerp, mod, part, phase, rad, range, smooth, solve, sub, unit } from "../../engine/math.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";
import { MESSAGE, VIEW, card, floor, hover } from "./parts.mjs";
import { ALL, BIT, GEO, H, SEA, SPEED, STEEP, STEP, TRAIN, X0, between, body, cutCable, gleam, lit, seabed, side, strandAt, strandIn, trace } from "./_fiber.mjs";

const geo = (env) => (env.tall ? GEO.tall : GEO.wide);
/** The end of the lamp's lever. It stands 70 degrees above the light, so it always leans away from what gets out. */
const lever = (slant, turn, n = turn ? 205 : 270) => [n * Math.cos(turn - rad(slant + 70)), n * Math.sin(turn - rad(slant + 70))];
// ---- the cable this strand comes out of: turned so that strand 0 ends in line with the open one, right where that begins
const R = (ALL * 2) / 0.135, flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW);
const strandTip = (u, bare) => strandIn(0, u, R, bare);
GEO.wide.bare = 0.38; GEO.tall.bare = 0.27; // on a phone less of the cable is bared, so more of it fits
for (const G of [GEO.wide, GEO.tall]) {
  G.spin = solve((z) => { const q = [0.97, 1].map((u) => flat.p(turned(strandTip(u, G.bare), [["z", z]]))); return Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) - G.turn; }, -60, 50);
  const off = turned(strandTip(1, G.bare), [["z", G.spin]]); G.cable = add3(floor(flat, [X0 * Math.cos(G.turn), X0 * Math.sin(G.turn)], off[2]), off, -1);
}
const reaches = (s, env) => { const G = geo(env), r = trace(strandAt(s.bend, G), [0, 0], s.slant, G.turn), n = Math.round(100 * r.power); return n > 99 ? "All of the light reaches the end." : n < 1 ? "None of the light reaches the end." : `${n} percent of the light reaches the end.`; };

export default {
  ask: "Glass is clear, so why doesn't the light leak out on its way across the sea?",
  live: true, still: 0.4, thumb: 6, strip: [2, 4, 7, 9],
  // light: at 1 it fills the strand, toward 2 it runs out at the far end, from 2 to 3 the lamp is lit and it sets off again
  opening: { slant: 20, bend: 0, bits: 0, wire: 0, line: 0, light: 3, word: 0, sea: 0, lever: 0 },
  frame: [-150, -190, 660, 340], tall: [-150, -420, 460, 560],
  title: { at: "tl", set: { bend: 64, light: 1 }, frame: [420, -500, 980, 630], tall: [238, -972, 520, 860], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "Light runs down the middle of this strand of glass, in the paler part, called the core. The sleeve around it is a slightly different glass.", at: "bl", set: { light: 2 }, flood: "deep" },
    { say: "Send the light in steeply and it goes out through the wall.", at: "br", set: { slant: 60 }, frame: [-160, -330, 700, 470], tall: [-150, -470, 420, 560], flood: "deep" },
    { say: "On its way out, the light bends. Lay it lower, and what gets out leans over until it almost lies on the wall.", at: "br", set: { slant: 33 }, frame: [-150, -250, 640, 390], tall: [-120, -400, 400, 500], flood: "deep" },
    { say: "Lay the light flatter than the brass line, and none of it gets out.", size: "l", at: "bl", set: { line: 1 }, frame: [-130, -130, 560, 260], tall: [-90, -330, 400, 440], flood: "deep" },
    { say: "The border between the two kinds of glass now works as a perfect mirror. In a real sea cable the light has to run flatter than this, within about 5 degrees of the wall.", at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [418, -154, 264, 165], tall: [330, -470, 210, 330], flood: "deep" },
    { say: "It follows a gentle bend, too. Around the corner it still meets the wall at a low slant, so every bounce sends it on.", at: "l", set: { bend: 64 }, frame: [610, -560, 740, 620], tall: [300, -930, 560, 760], flood: "deep" },
    { say: "At its simplest, a message goes as flashes, on for 1 and dark for 0. Here eight of them make one letter. The first to leave is the farthest along.", at: "bl", set: { bits: 1, word: 1 }, frame: [300, -330, 1240, 560], tall: [310, -830, 760, 820], flood: "deep" },
    { say: "The whole strand is as thin as a hair, finer than it is drawn here. It lies in jelly with a few others, inside copper and steel, in a cable about as thick as a garden hose.", set: { bits: 1, wire: 1, bend: 64 }, frame: [-5900, -2900, 7900, 4300], tall: [-3080, -1760, 3360, 3500], flood: "deep" },
    { say: "Even the clearest glass scatters and swallows a little light. Every 50 to 90 kilometers, much farther apart than here, a box makes the flashes bright again.", set: { bits: 1, wire: 1, sea: 1, bend: 64 }, frame: [-5300, SEA - 80, 4250, 1500], tall: [-3850, SEA - 560, 2500, 2300], tallRoom: [0, 0, 1, 0.8], flood: "deep" },
    { say: "All the way between the boxes, the light meets the wall too flat to get out. That is how hello crosses the Atlantic in about three hundredths of a second.", at: "l", set: { bits: 1, wire: 1, bend: 64 }, frame: [470, -480, 880, 610], tall: [238, -940, 540, 820], flood: "deep" },
  ],
  play: { say: "Bend the strand until the light starts to leak. Then turn the lamp and try to save it.", at: "bl", set: { bits: 0, wire: 0, bend: 62, lever: 1 }, frame: [-190, -900, 1950, 1040], tall: [-222, -1170, 1215, 1250], flood: "deep" },
  handles: [
    { key: "bend", min: 48, max: 165, label: "How far the strand is bent, in degrees", from: 11, value: (s, env) => `Bent by ${Math.round(s.bend)} degrees. ${reaches(s, env)}`, at: (s, env) => { const { p, a } = strandAt(s.bend, geo(env)).at(-5), d = ALL + 6 * env.px; return [p[0] + Math.sin(a) * d, p[1] - Math.cos(a) * d]; } }, // on the inner side, clear of the light
    { key: "slant", min: 8, max: 64, label: "How steeply the light goes in, in degrees", from: 11, value: (s, env) => `The light goes in ${Math.round(s.slant)} degrees from the wall. ${reaches(s, env)}`, at: (s, env) => lever(s.slant, geo(env).turn) },
  ],
  draw(g, s, env) {
    const { look, view, t } = env, G = geo(env), w = space(g, VIEW), aside = env.tall ? -2600 : -3200; // the sea floor lies where the camera passes the open end of the cable on its way back up
    if (s.sea > 0.02 && view[3] > SEA - 1700) g.with({ alpha: phase(s.sea, 0, 0.3), at: [aside, 0] }, () => seabed(g, look, [view[0] - aside, view[1], view[2] - aside, view[3]], t));
    if (view[1] < SEA - 1200) {
      if (s.wire > 0.01) cutCable(w, look, { at: add3(G.cable, turned([1, 0, 0], [["z", G.spin]]), -6000 * (1 - phase(s.wire, 0, 0.6))), spin: G.spin, r: R, b: G.bare, t });
      open(w, g, look, s, t, G);
    }
    w.done();
  },
  notes: {
    answer: "A strand of optical fiber has a core of one kind of glass and a sleeve of another, in which light travels slightly faster. Light that meets the border at a low slant cannot cross it. All of it turns back, which is called total internal reflection. So it goes from wall to wall, around gentle bends, without leaking.",
    meet: [["Your home connection", "If your internet comes by fiber, a strand like this ends in a small box on your wall. The box turns the flashes into signals for your Wi-Fi."], ["A sponge that had it first", "The Venus' flower basket, the tall sponge beside the cable, builds its house from glass. It holds on to the sea floor with strands as thin as hair, and they guide light much as ours do."], ["Many colors at once", "One strand can carry dozens of colors of light together, each with its own messages. Long sea cables also change the height and timing of the light wave itself, so each step says more than a 1 or a 0."], ["The thinnest cores", "In cables under the sea the core is so thin that the light moves as a single guided wave. The wall still holds it in for the same reason."]],
    number: ["80 km", "About how far the flashes go between two boxes on a newer Atlantic cable. On some others it is nearer 50. Window glass would swallow the light within meters."],
    wrong: ["Most of the internet crosses the oceans by satellite.", "Nearly all of it goes through cables on the sea floor. There are hundreds of them, and their strands carry far more than satellites do."],
    about: { name: "Optical fiber", wiki: "https://en.wikipedia.org/wiki/Optical_fiber" }, see: ["optics/total-internal-reflection", "optics/refraction", "spacetime/speed-of-light", "internet/packets"],
  },
};

/** Where along the light's way it is on now: neighboring ones make one long flash. */
function flashes(ray, s, t, tail, head) {
  const cos = Math.cos(rad(s.slant)), n1 = Math.ceil((t * SPEED) / BIT), out = []; let from = null;
  for (let n = n1 - Math.ceil((ray.total * cos) / BIT) - 1; n <= n1 + 1; n++) { const on = TRAIN[mod(n, TRAIN.length)] && n <= n1; if (on && from == null) from = n; if (!on && from != null) { const a = Math.max(tail, (t * SPEED - n * BIT) / cos), b = Math.min(head, (t * SPEED - from * BIT) / cos); if (b - a > 1) out.push([a, b]); from = null; } }
  return out;
}
/** The strand and the light in it. */
function open(w, g, look, s, t, G) {
  const path = strandAt(s.bend, G), way = path.filter((_, i) => i % 2 === 0 || i === path.length - 1), lamp = 1 - phase(s.wire, 0, 0.4), thin = clamp(168 / g.px / 60, 0.5, 1.5), at = lerp(X0, 0, lamp);
  const ray = trace(path, [at * Math.cos(G.turn), at * Math.sin(G.turn)], s.slant, G.turn), tone = mix(look.flash, look.coral, smooth(s.bits)), L = s.light, tail = L < 2 ? ray.total * clamp(L - 1) : 0, head = L < 2 ? ray.total : ray.total * part(L, 2.42, 3), inside = (u) => u > tail && u <= head;
  w.paint([0, 0, 0], () => {
    g.line(way.map(({ p }) => add(p, [10, 26])), { stroke: look.shadow, thick: ALL * 2, alpha: 0.28, cap: "butt" });
    body(g, look, way, clamp(Math.round(9 / g.px), 9, 44));
    // where there is light, the whole core glows with it. The sleeve stays cold
    const fill = (a, b, ka, kb, color, soft) => { // the core from place a to place b along the path, ka strong at one end and kb at the other
      if (b - a < 0.05) return; const pts = [a, ...range(Math.max(0, Math.ceil(b) - Math.floor(a) - 1), (i) => Math.floor(a) + 1 + i), b].map((i) => { const j = Math.min(path.length - 2, Math.floor(i)), q = path[j]; return { p: add(q.p, [Math.cos(q.a), Math.sin(q.a)], (i - j) * STEP), a: lerp(q.a, path[j + 1].a, i - j) }; });
      g.poly([...side(pts, H), ...side(pts, -H).reverse()], { fill: soft ? g.linear(pts[0].p, add(pts[0].p, [Math.cos(pts[0].a), Math.sin(pts[0].a)], 46), [[0, see(color, 0)], [1, see(color, ka)]]) : ka === kb ? see(color, ka) : g.linear(pts[0].p, pts.at(-1).p, [[0, see(color, ka)], [1, see(color, kb)]]) });
    };
    const honey = mix(look.brass, look.coral, 0.08), steadily = (1 - smooth(s.bits)) * 0.86 * (ray.runs[1]?.power ?? 0), place = (r, u) => lerp(r.i0, r.i1, clamp((u - r.u) / dist(r.a, r.b)));
    if (steadily > 0.01) { let run = null, fresh = true; const flood = (a, b, ka, kb) => { fill(a, b, ka, kb, honey, fresh && ka === kb); fresh = false; }, flush = () => { if (run) flood(run.a, run.b, run.k, run.k); run = null; }; ray.runs.forEach((r, i) => { const a = place(r, tail), b = place(r, head), k = steadily * r.power, n = head < r.u + dist(r.a, r.b) ? 0 : steadily * (ray.runs[i + 1]?.power ?? (ray.exit ? r.power : 0)); if (b - a < 0.05) return; if (Math.abs(n - k) < 0.02) { if (run) run.b = b; else run = { a, b, k }; } else { const m = lerp(a, b, 0.4); if (run) { run.b = m; flush(); } else flood(a, m, k, k); flood(m, b, k, n); } }); flush(); }
    if (s.bits > 0.02) for (const [u0, u1] of flashes(ray, s, t, tail, head)) { const r0 = ray.runs.findLast((r) => r.u <= u0) ?? ray.runs[0], r1 = ray.runs.findLast((r) => r.u <= u1) ?? r0, a = place(r0, u0), b = place(r1, u1), e = Math.min(2.4, (b - a) / 2), k = 0.84 * smooth(s.bits); fill(a, a + e, 0, k, look.coral); fill(a + e, b - e, k, k, look.coral); fill(b - e, b, k, 0, look.coral); }
    gleam(g, look, way, thin);
    // the far end, cut square: a core inside a sleeve
    const e = path.at(-1), out = ray.exit && head >= ray.total - 1 ? ray.power * (1 - s.bits) : 0;
    g.ellipse(e.p, ALL * 0.2, ALL, { fill: mix(look.deep, look.sky, 0.42), stroke: mix(look.sky, look.paper, 0.6), width: 1.2 }, e.a).ellipse(e.p, H * 0.2, H, { fill: mix(mix(look.deep, look.sky, 0.8), look.flash, out), stroke: mix(look.sky, look.paper, 0.8), width: 1 }, e.a);
    if (s.line > 0.01 && ray.runs[0]) limit(g, look, ray.runs[0].b, s.line, G.turn, 0);
    // what gets out, through the sleeve and away
    for (const k of ray.leaks) {
      const p = Math.min(1, k.power) ** 0.7, far = add(k.p, k.d, 460 * clamp((head - k.u) / 90 + (L > 2.99 ? 1 : 0))); if (p < 0.03 || !inside(k.u) || dist(far, k.p) < 2) continue;
      for (const [m, a] of [[92, 0.03], [76, 0.04], [62, 0.05], [50, 0.06], [40, 0.08], [31, 0.1], [23, 0.13]]) g.line([k.p, far], { stroke: g.linear(k.p, far, [[0, see(tone, a * p)], [1, see(tone, 0)]]), thick: m, cap: "butt" });
      g.line([k.p, far], { stroke: g.linear(k.p, far, [[0, see(mix(tone, look.paper, 0.4), 0.95 * p)], [0.35, see(tone, 0.55 * p)], [1, see(tone, 0)]]), thick: 12, cap: "butt" });
    }
    // the light in the core. As a message it is cut into flashes, and its way shows as a faint line
    const cos = Math.cos(rad(s.slant)), whole = between(ray.runs, tail, head), cut = s.bits > 0.02 ? flashes(ray, s, t, tail, head).flatMap(([a, b]) => between(ray.runs, a, b)) : [];
    if (s.bits > 0.02) { g.with({ alpha: s.bits }, () => { for (const { pts, m } of whole) g.line(pts, { stroke: mix(tone, look.paper, 0.4), thick: 2.4, alpha: 0.5 * m }); }); }
    const shine = (list, k) => { for (const { pts, m } of list) { const pw = m ** 0.55 * k; if (pw < 0.02) continue; spill(g, pts, 50, tone, 0.56 * pw); g.line(pts, { stroke: mix(tone, look.paper, 0.2), thick: 12, alpha: pw }).line(pts, { stroke: mix(tone, look.paper, 0.86), thick: 5.4, alpha: pw }); } };
    shine(whole, (1 - smooth(s.bits)) ** 2); shine(cut, smooth(s.bits));
    // brighter grains that show which way it runs
    const steady = 1 - smooth(s.bits); if (steady > 0.02) for (let u = mod(t * 380, 460); u < ray.total; u += 460) for (const r of ray.runs) {
      const len = dist(r.a, r.b), x0 = Math.max(0, Math.max(tail, u - 90) - r.u), x1 = Math.min(len, Math.min(head, u) - r.u); if (x1 - x0 < 0.5 || r.power < 0.05) continue;
      const p = add(r.a, unit(sub(r.b, r.a)), x0), q = add(r.a, unit(sub(r.b, r.a)), x1), at = (x) => see(look.paper, 0.95 * steady * r.power ** 0.5 * Math.max(0, Math.sin((Math.PI * (r.u + x - u + 90)) / 90))); g.line([p, q], { stroke: g.linear(p, q, range(5, (i) => [i / 4, at(lerp(x0, x1, i / 4))])), thick: 11.5, cap: "butt" });
    }
    for (let i = 1; i < ray.runs.length; i++) { const r = ray.runs[i], on = inside(r.u) && (s.bits < 0.5 || lit(r.u * cos, t)); if (on) g.glow(r.a, 40, look.flash, 0.5 * r.power); }
    if (out > 0.01) g.glow(ray.exit, 260, tone, 0.75 * out).glow(ray.exit, 60, look.paper, 0.8 * out);
    if (s.line > 0.01 && ray.runs[0]) limit(g, look, ray.runs[0].b, s.line, G.turn, 1);
    if (lamp > 0.01) g.with({ alpha: lamp }, () => bulb(g, look, s, G.turn, L < 2 ? 1 - phase(L, 1, 1.2) : phase(L, 2.3, 2.5)));
  });
  if (s.word > 0.3) letters(w, g, look, t, G, phase(s.word, 0.5, 1));
}
/** Light that spills from a line of light: brightest beside it, gone at the distance W. It has no steps, however close the reader comes. */
function spill(g, pts, W, color, k) {
  const soft = range(9, (i) => [i / 8, see(color, (k * (Math.exp((-4 * i * i) / 64) - Math.exp(-4))) / (1 - Math.exp(-4)))]), across = [...soft.map(([v, c]) => [0.5 - v / 2, c]).reverse(), ...soft.slice(1).map(([v, c]) => [0.5 + v / 2, c])];
  const way = range(pts.length - 1, (i) => unit(sub(pts[i + 1], pts[i]))), nor = (d) => [-d[1], d[0]], cut = (i) => { const a = way[i - 1], b = way[i]; if (!a || !b) return add([0, 0], nor(a ?? b), W); const m = unit(add(nor(a), nor(b))); return add([0, 0], m, W / (m[0] * -b[1] + m[1] * b[0])); };
  way.forEach((d, i) => { const n = nor(d), a = cut(i), b = cut(i + 1), A = pts[i], B = pts[i + 1]; g.poly([add(A, a), add(B, b), add(B, b, -1), add(A, a, -1)], { fill: g.linear(add(pts[i], n, -W), add(pts[i], n, W), across), blend: "screen" }); });
  for (const [p, d, m] of [[pts[0], way[0], Math.PI], [pts.at(-1), way.at(-1), 0]]) { const a = Math.atan2(d[1], d[0]) + m; g.wedge(p, W, a - Math.PI / 2, a + Math.PI / 2, { fill: g.radial(p, W, soft), blend: "screen" }); }
}
/** A brass line from the first bounce: the steepest that still stays in. The pale wedge between it and the wall, marked every five degrees, is where the light is safe. */
function limit(g, look, p, k, turn, over) {
  const a = rad(STEEP), n = smooth(k), q = 176 * n, on = (b, r = q) => [r * Math.cos(b), r * Math.sin(b)], end = on(a), rim = range(13, (i) => on((a * i) / 12));
  g.with({ at: p, rot: turn }, () => {
    if (!over) g.poly([[0, 0], ...rim], { fill: look.flash, alpha: 0.5 }).line(rim, { stroke: shade(look.brass, -0.55), width: 1.5 }).line(range(5, (i) => { const b = rad(5 + 5 * i); return [on(b, q - (i % 2 ? 11 : 6) * n), on(b)]; }), { stroke: shade(look.brass, -0.55), width: 1.2 });
    else { const ball = (c, r) => g.circle(c, r, { fill: g.radial(c, r * 1.1, [[0, shade(look.brass, 0.7)], [0.45, look.brass], [1, shade(look.brass, -0.4)]], add(c, [-r * 0.35, -r * 0.45])), stroke: look.edge, width: 1.2 }); g.line([[0, 0], end], { stroke: look.edge, thick: 5 * n + 2.4 * g.px }).line([[0, 0], end], { stroke: look.brass, thick: 5 * n }).line([[0.8, -1.3], add(end, [0.8, -1.3])], { stroke: shade(look.brass, 0.6), thick: 1.3 * n }); ball(end, 6.6 * n); ball([0, 0], 7.6 * n); }
  });
}
/** The lamp: a brass ball that turns in the end of the strand, and the collar that holds it. */
function bulb(g, look, s, turn, on) {
  const metal = (r) => g.linear([0, -r], [0, r], [[0, shade(look.brass, -0.1)], [0.1, shade(look.brass, 0.2)], [0.24, shade(look.brass, 0.72)], [0.36, shade(look.brass, 0.2)], [0.62, look.brass], [0.9, shade(look.brass, -0.42)], [1, shade(look.brass, -0.2)]]);
  g.with({ rot: turn }, () => {
    g.rect(X0 - 60, -ALL + 6, 30, ALL * 2 - 12, { r: 6, fill: metal(ALL - 6), stroke: look.edge, width: 1.4 }).rect(X0 - 40, -ALL - 14, 54, ALL * 2 + 28, { r: 7, fill: metal(ALL + 14), stroke: look.edge, width: 1.5 });
    range(19, (i) => { const y = (ALL + 12) * Math.sin(lerp(-1.42, 1.42, i / 18)); g.line([[X0 - 30, y], [X0 - 4, y]], { stroke: shade(look.brass, -0.5), width: 0.9, alpha: 0.8 }); });
    g.line([[[X0 - 34, -ALL - 14], [X0 - 34, ALL + 14]], [[X0, -ALL - 14], [X0, ALL + 14]]], { stroke: shade(look.brass, -0.5), width: 1.1 });
  });
  if (s.lever > 0.01) { const q = lever(s.slant, turn, (turn ? 205 : 270) * smooth(s.lever)), k = Math.max(9, 2.2 * g.px); g.line([[6, 20], add(q, [14, 26])], { stroke: look.shadow, thick: k + 4, alpha: 0.35 }).line([[0, 0], q], { stroke: look.edge, thick: k + 2.4 * g.px }).line([[0, 0], q], { stroke: look.brass, thick: k }).line([[-k * 0.22, 0], add(q, [-k * 0.22, 0])], { stroke: shade(look.brass, 0.5), thick: k * 0.22 }).circle(q, 17, { fill: g.radial(q, 18, [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.35)]], add(q, [-5, -6])), stroke: look.edge, width: 1.2 }); }
  const aim = turn - rad(s.slant); if (on > 0.02) g.glow([30 * Math.cos(aim), 30 * Math.sin(aim)], 84, look.flash, 0.6 * on);
  g.with({ rot: aim }, () => g.poly([[10, -13], [46, -9.5], [46, 9.5], [10, 13]], { fill: g.linear([0, -13], [0, 13], [[0, shade(look.brass, 0.1)], [0.3, shade(look.brass, 0.6)], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.3 }).ellipse([46, 0], 3.6, 9.5, { fill: mix(look.edge, look.paper, on), stroke: look.edge, width: 1.1 }));
  g.circle([0, 0], 31, { fill: g.radial([0, 0], 34, [[0, shade(look.brass, 0.75)], [0.3, shade(look.brass, 0.25)], [0.68, look.brass], [1, shade(look.brass, -0.45)]], [-11, -14]), stroke: look.edge, width: 1.4 });
}
/** A one or a nought beside each flash, and the letter they stand for on the other side of the strand. */
function letters(w, g, look, t, G, k) {
  const c0 = Math.cos(G.turn), s0 = Math.sin(G.turn), P = (x, y) => [x * c0 - y * s0, x * s0 + y * c0], long = G.A + G.L + G.B, n0 = Math.floor((t * SPEED - long) / BIT) - 6, n1 = Math.ceil((t * SPEED) / BIT) + 6;
  for (let n = n0; n < n1; n++) {
    const m = mod(n, TRAIN.length), x = t * SPEED - (n + 0.5) * BIT, j = m % 11, c = Math.floor(m / 11);
    if (j < 8) { const e = k * smooth((x - 60) / 90) * smooth((long - x) / 90); if (e > 0.02) g.with({ alpha: e }, () => g.type(String(TRAIN[m]), P(x, ALL + 62), 74, { fill: TRAIN[m] ? look.coral : look.sky })); }
    if (j === 4) { const xc = x + BIT / 2, e = k * smooth((xc - 100) / 200) * smooth((long + 200 - xc) / 200); if (e > 0.02) { g.with({ alpha: e }, () => g.line([[-4, -22], [-4, -38], [4, -38], [4, -22]].map(([q, y]) => P(xc + q * BIT - Math.sign(q) * 14, y - ALL)), { stroke: look.soft, width: 1.4 })); card(w, look, { at: hover(w, P(xc, -ALL - 128), 60), letter: MESSAGE[c], turn: 1, k: 1.12, layer: 3, alpha: e }); } }
  }
}
