// Sunlight falls straight down into a bowl. A row of small flat mirrors, each tilted a little more than the last, sends every ray
// through one point. Cut the mirrors finer and they become the bowl. All rays are traced off the mirrors as they stand.
// The first bowl stands to the left (X0, nearer on the narrow page of a phone), so the reader travels from it to the bench where the second one is made.
import { add, clamp, dist, dot, lerp, phase, polar, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { curvedAt, curvedMirror, dust, flame, light, parallel, ray, slab, trace, turned } from "./parts.mjs";

const HALF = 230, FAR = 130, SKY = -900, X0 = 850, NEAR = 570, DOWN = Math.PI / 2, STICK = [Math.cos(rad(-14)), Math.sin(rad(-14))], HEAD = 8, WIDTH = (2 * HALF) / 8;
const headAt = (s) => [s.mx, s.my], rise = (x, f) => -(x * x) / (4 * f), west = ([x, y, w, h], by = X0) => [x - by, y, w, h];

/** The row at any stage: level 0 is 8 mirrors. Each level cuts every mirror in two, and the halves part and find their own tilt.
 *  hit: where the ray lands. It starts in the middle of the mirror that was cut and moves out with its half. */
function rowAt(s) {
  const top = Math.ceil(s.split - 1e-6), k = top ? smooth(s.split - top + 1) : 1, n = 8 * 2 ** top, wide = (2 * HALF) / n, gap = lerp(8, 0.6, clamp(s.split / 2)), own = (x) => [s.bend * rise(x, s.f), Math.atan(x / (2 * s.f)) * s.bend];
  return range(n, (i) => {
    const side = i % 2 ? 1 : -1, px = top ? -HALF + (Math.floor(i / 2) + 0.5) * wide * 2 : -HALF + (i + 0.5) * wide, x0 = top ? (side > 0 ? px + (gap * k) / 2 : px - wide + gap / 2) : px - wide / 2 + gap / 2, x1 = top ? (side > 0 ? px + wide - gap / 2 : px - (gap * k) / 2) : px + wide / 2 - gap / 2;
    const x = (x0 + x1) / 2, [y, a] = own(-HALF + (i + 0.5) * wide), [py, pa] = own(px), tilt = lerp(pa, a, k), at = [x, lerp(py - (x - px) * Math.tan(pa), y, k)], half = (x1 - x0) / 2 / Math.cos(tilt), t = [Math.cos(tilt), -Math.sin(tilt)], n = [-Math.sin(tilt), -Math.cos(tilt)], hx = top ? lerp(px, x, k) : x;
    return { i, x, at, a: tilt, t, n, ends: [add(at, t, -half), add(at, t, half)], hit: [hx, at[1] - (hx - x) * Math.tan(tilt)], out: [-2 * n[1] * n[0], 1 - 2 * n[1] * n[1]], fresh: top && side > 0 ? k : 1 };
  });
}
/** What the match head keeps from the light, worked out on the parabola: every ray goes from a point P of the bowl through F. Rays that
 *  meet the head end there. holes: the parts of the page they would have lit. part: how much of all the light the head catches. */
function caught(M, F, f) {
  const d = sub(M, F), D = Math.hypot(...d), way = Math.atan2(d[0], d[1]), wide = D <= HEAD ? Math.PI / 2 : Math.asin(HEAD / D), top = 2 * Math.atan(HALF / (2 * f)), holes = []; let part = 0;
  for (const k of [-1, 0, 1]) {
    const lo = Math.max(-top, way + k * Math.PI - wide), hi = Math.min(top, way + k * Math.PI + wide); if (hi - lo < 1e-4) continue;
    const rays = range(17, (i) => { const v = lerp(lo, hi, i / 16), e = [-Math.sin(v), -Math.cos(v)], r = (2 * f) / (1 + Math.cos(v)), P = add(F, e, -r), m = sub(M, P), on = dot(m, e), off = dot(m, m) - on * on; return on < 0 ? null : [add(P, e, on - Math.sqrt(Math.max(0, HEAD * HEAD - off))), add(P, e, r + 1500)]; }).filter(Boolean);
    if (rays.length > 1) holes.push([...rays.map((r) => r[0]), ...rays.map((r) => r[1]).reverse()]); part += ((Math.tan(hi / 2) - Math.tan(lo / 2)) * f) / HALF;
  }
  return { holes, part };
}
/** A single ray that fades away at its far end. fade: how much of its length that takes. head: where the arrow sits, 0 to 1. */
function thread(g, look, a, b, { color = look.light, width = 2.6, strength = 1, fade = 0.35, head = 0, tip = 1 } = {}) {
  const w = width * g.px, ink = mix(color, look.ink, 0.35), ramp = (c, k) => g.linear(a, b, [[0, alpha(c, k)], [1 - fade, alpha(c, k)], [1, alpha(c, 0)]]);
  g.with({ alpha: strength }, () => { for (const [m, k, c] of [[6, 0.08, color], [3.2, 0.14, color], [1, 1, ink]]) g.line([a, b], { stroke: ramp(c, k), width: width * m, cap: "butt" });
    if (head && tip > 0) { const d = unit(sub(b, a)), n = [-d[1], d[0]], h = 5 * w, k = add([lerp(a[0], b[0], head), lerp(a[1], b[1], head)], d, h / 2); g.poly([k, add(add(k, d, -h * 1.2), n, h * 0.48), add(k, d, -h * 0.85), add(add(k, d, -h * 1.2), n, -h * 0.48)], { fill: ink, alpha: tip }); } });
}
/** What the match is doing, in words. The bowl is 46 cm wide. */
const matchNow = (s) => { const F = [0, -s.f], far = dist(headAt(s), F); return caught(headAt(s), F, s.f).part > 0.55 ? "The match is at the point, and it burns" : `The match is ${Math.max(1, Math.round(far / 10))} cm from the point and stays cold`; };
/** A large line in rows that hold together, so a phone gives it the full width. The spaces after the longest row keep it clear of the marks at the page's edge. */
const rows = (...r) => r.map((s) => s.replaceAll(" ", "\u00a0")).join("\n");

export default {
  ask: "How does a curved mirror bring sunlight to one point?",
  live: true, still: 0.4,
  opening: { home: 0, sun: 1, back: 0, bowl: 0, row: 0, solo: 0, bend: 1, split: 0, q: -1, f: FAR, match: 0, mx: 0, my: -FAR, wedge: 0, spot: 0, miss: 0 },
  frame: [-262, -300, 524, 400], tall: [-250, -470, 500, 640],
  title: { set: { home: 1, match: 1, row: 1, solo: 1, wedge: 1 }, frame: west([-250, -290, 500, 390]), tall: west([-242, -490, 484, 612], NEAR) },
  beats: [
    { say: "Rays from one point on the Sun come down side by side. This bowl is a mirror, and it sends all of them through one point.", at: "l", set: { home: 1, row: 1, solo: 1, wedge: 1 }, frame: west([-268, -330, 536, 440]), tall: west([-250, -680, 500, 800], NEAR) },
    { say: "Start with one small flat mirror. Light leaves it at the angle it came in, so the tilt decides where the light goes.", at: "l", set: { row: 1, solo: 1, wedge: 1 }, frame: [-196, -196, 190, 268], tall: [-206, -262, 210, 340] },
    { say: "Lay eight of them flat, and the light goes straight back up.", at: "r", set: { row: 1, bend: 0 }, frame: [-262, -290, 536, 380], tall: [-250, -720, 510, 800] },
    { say: rows("Tilt each one toward the", "middle, and all eight rays  ", "meet at one point."), size: "l", at: "r", set: { row: 1, spot: 1 } },
    { say: "The farther out a mirror stands, the more it has to tilt. Cut each one in two, and in two again, and the row becomes a smooth curve.", at: "br", room: [0, 0, 1, 1], set: { row: 1, split: 2, spot: 1 }, frame: [-8, -152, 254, 152], tall: [-14, -300, 252, 330] },
    { say: "It has to be the right curve. This bowl is part of a ball. It is too steep at the rim, so the outer rays miss.", at: "l", set: { bowl: 1, split: 2, q: 0, miss: 1 }, frame: [-262, -330, 524, 430], tall: [-250, -680, 500, 800] },
    { say: "The right one is called a parabola. Every part of it has the right tilt, so all the sunlight that fell on the bowl lands in a small bright spot on the head of a match.", at: "bl", set: { bowl: 1, split: 2, match: 1 }, frame: [-75, -206, 200, 116], tall: [-62, -236, 130, 200] },
    { say: "It works in reverse too. Take the Sun away, and every part of the bowl is tilted to send the flame's light straight up. Many flashlights make their beam this way.", at: "l", set: { bowl: 1, split: 2, sun: 0, back: 1, match: 1, my: -FAR + 21 }, frame: [-268, -440, 536, 560], tall: [-250, -680, 500, 800] },
  ],
  play: { say: "Slide the match until it catches fire. Then bend the rim of the bowl, and find the point again.", at: "l", set: { sun: 1, back: 0, match: 1, mx: 96, my: -196 }, frame: [-268, -330, 536, 440], tall: [-250, -680, 500, 800] },
  handles: [
    { keys: ["mx", "my"], ranges: [[-110, 110], [-250, -60]], key: "mx", label: ["The match, from left to right", "The match, up and down"], from: 9, value: matchNow, at: (s) => add(headAt(s), STICK, 78), drag: (p) => { const m = add(p, STICK, -78); return { mx: m[0], my: m[1] }; } },
    { key: "f", min: 92, max: 215, label: "How far the bowl's point is from its middle", from: 9, value: (s) => `The point is ${Math.round(s.f / 10)} cm above the middle of the bowl. ${matchNow(s)}`, at: (s) => [HALF + 12, rise(HALF, s.f) - 10] },
  ],
  draw(g, s, env) {
    const { look, t, view } = env, u = s.bowl;
    if (s.home > 0.001) bowl(g, look, { X: env.tall ? -NEAR : -X0, f: FAR, sun: 1, match: s.match, m: [0, -FAR], spot: 1 - s.match, fan: phase(s.home, 0.15, 0.6) }, t);
    if (s.row > 0 && view[2] > -HALF - 60) row(g, look, s, lerp(HALF + 70, -HALF - 70, phase(u, 0.05, 0.6)), 1 - phase(u, 0.3, 0.75));
    if (u > 0) bowl(g, look, { X: 0, f: s.f, q: phase(s.q + 1, 0.55, 1) - 1, u, sun: s.sun, back: s.back, match: s.match, m: headAt(s), miss: phase(s.miss, 0.6, 1) }, t);
  },
  notes: {
    answer: "Light leaves a mirror at the angle it arrived, so the tilt of the mirror decides where the light goes. A concave mirror, one shaped like a bowl, tilts more at every step from its middle. Shaped as a parabola, it sends all rays that come straight down, side by side, through one point, the focus. The Sun is not a point, so its light makes a small spot there.",
    meet: [
      ["The Olympic flame", "At Olympia in Greece, a torch is held at the focus of a curved mirror until the Sun lights it. In case of clouds, a spare flame is lit on a sunny day before the ceremony."],
      ["Flashlights", "In many flashlights and car headlights, the lamp sits at the focus of a curved mirror, and the light that spreads from it leaves as a beam."],
      ["Solar towers", "Thousands of flat mirrors stand in rings on the ground. Each is tilted by its own amount, and all of them aim the Sun at the top of one tower."],
      ["A coffee cup", "The bright line with a sharp point on your coffee is sunlight off the cup's round wall. A round wall has no single focus, so the light piles up along a curve."],
    ],
    number: ["1,000 W", "Roughly the sunlight that lands on one square meter when the Sun is high. A bowl a little over a meter wide gathers all of it into a spot smaller than a fingernail."],
    about: { name: "Curved mirror", wiki: "https://en.wikipedia.org/wiki/Curved_mirror" }, see: ["optics/reflection", "mathematics/parabola", "optics/focus"],
  },
};

/** A bowl with its light, and the match in it. fan: how much of the light goes on past the point. u: how much of it has taken the place of the row of mirrors, from the right. */
function bowl(g, look, { X, f, q = -1, u = 1, sun = 0, back = 0, match = 0, m, spot = 0, miss = 0, fan = 1 }, t) {
  const [x0, y0, x1, y1] = g.env.view, C = curvedAt({ at: [X, 0], face: -DOWN, f, half: HALF, q, thick: 15 }), F = [X, -f], M = add([X + m[0], m[1]], STICK, 620 * (1 - smooth(match))), edge = u < 1 ? X + lerp(HALF + 70, -HALF - 70, phase(u, 0.05, 0.6)) : x0 - 9;
  const page = [[x0 - 9, y0 - 9], [x1 + 9, y0 - 9], [x1 + 9, y1 + 9], [x0 - 9, y1 + 9]], here = (fn) => (u < 1 ? g.with({ clip: [[edge, y0 - 9], [Math.max(edge, x1 + 9), y0 - 9], [Math.max(edge, x1 + 9), y1 + 9], [edge, y1 + 9]] }, fn) : fn()), without = (sets, fn) => sets.reduceRight((inner, holes) => (holes.length ? () => g.with({ clip: [page, ...holes], rule: "evenodd" }, inner) : inner), fn)();
  const lit = match > 0 && sun > 0 ? caught(M, F, f) : { holes: [], part: 0 }, fire = Math.max(smooth((lit.part - 0.4) / 0.35) * sun, smooth(clamp(back / 0.4)));

  // ---- behind the light
  stand(g, look, C, X, 460 * (1 - phase(u, 0.2, 0.75))); here(() => inside(g, look, C, X, Math.max(sun, back)));
  // ---- light
  if (sun > 0.01) {
    const beam = parallel([X - HALF + 3, SKY], [X + HALF - 3, SKY], DOWN, 29, [C], { far: 900, max: 3 }), down = [], up = [], [a, b] = [-HEAD, HEAD].map((d) => clamp(M[0] - X + d, 3 - HALF, HALF - 3));
    if (match > 0 && b - a > 0.05) { // the head keeps the sun off a thin strip of the bowl, so that strip sends nothing on
      const [A, B] = [a, b].map((x) => [X + x, rise(x, f)]), [P, Q] = [A, B].map((p) => add(p, unit(sub(F, p)), 1500)); down.push([[[A[0], M[1]], [B[0], M[1]], B, A]]); up.push([[A, B, Q, P]]);
    }
    here(() => without(down, () => light(g, look, beam, { strength: 0.4 * sun, lines: 0.3, only: (j) => j === 1, halo: 0 })));
    // every way from the Sun over the mirror to the point is equally long, so the light can be parted there. The Sun is a small disc and
    // not a dot, so the light that goes on dims little by little as the head closes in
    const on = { strength: 0.5 * sun * (1 - 0.75 * miss) * phase(u, 0.2, 0.7), lines: 0.5, only: (j) => j > 1 }, L = f - SKY, go = fan * smooth(clamp(1 - back * 6)) * (match > 0 ? smooth(clamp((dist(M, F) - HEAD) / 20)) : 1);
    without(go > 0.01 ? [lit.holes, ...up] : up, () => { if (go < 0.99) light(g, look, beam, { ...on, strength: on.strength * (1 - go), reach: L + 12, soft: 24 }); if (go > 0.01) light(g, look, beam, { ...on, strength: on.strength * go, reach: 620 - SKY, soft: 420 }); });
    if (miss > 0) for (const k of [-1, 1]) for (const x of [0.16, 0.36, 0.72, 0.9]) {
      const p = trace([X + k * x * HALF, SKY], [0, 1], [C], { far: 900, max: 2 }), wide = x > 0.5, d = unit(sub(p[2], p[1])), end = add(p[1], d, wide ? Math.abs((p[1][0] - X) / d[0]) + 90 : 250), c = wide ? look.enamel : look.light;
      ray(g, look, [p[0], p[1]], { color: c, width: 1.8, strength: 0.7 * miss * sun, heads: false }); thread(g, look, p[1], end, { color: c, width: 2.8, strength: miss * sun, head: 0.42 });
    }
    const near = clamp((x1 - x0 - 260) / 160); if (near > 0) here(() => without(down, () => g.with({ alpha: near }, () => dust(g, look, [beam[0].slice(0, 2), beam.at(-1).slice(0, 2)], { t, n: 260 }))));
    if (spot > 0) g.glow(F, 62, look.light, 0.95 * spot * sun);
  }
  if (back > 0.01) {
    const out = range(31, (i) => trace(F, sub(C.faces[0].point(lerp(HALF - 3, 3 - HALF, i / 30)), F), [C], { far: 760 }));
    light(g, look, out, { strength: 0.6 * back, lines: 0.5 }); dust(g, look, out, { t, n: 110 });
  }
  // ---- metal, wood and fire
  here(() => curvedMirror(g, look, C, { part: "front", stud: 0 }));
  if (match > 0) stick(g, look, M, fire, t);
}
/** The inside of the far half of the bowl, spun from one sheet, with a few of the rings the turning left. */
function inside(g, look, C, X, glow) {
  const ring = (i) => { const p = C.front[i], q = C.front[60 - i], r = Math.abs(p[0] - q[0]) / 2, y = (p[1] + q[1]) / 2, way = p[0] < X ? 1 : -1; return range(49, (j) => [X + way * r * Math.cos((j / 48) * Math.PI), y - r * 0.174 * Math.sin((j / 48) * Math.PI)]); }, rim = ring(0), shape = [...C.front, ...rim], tone = (k) => mix(look.ground, look.silver, k), y = rim[0][1];
  g.poly(shape, { fill: g.linear([X - HALF, 0], [X + HALF, 0], [[0, tone(0.46)], [0.2, tone(0.36)], [0.3, tone(0.22)], [0.52, tone(0.25)], [0.68, tone(0.4)], [0.78, tone(0.26)], [1, tone(0.16)]]) });
  g.poly(shape, { fill: g.linear([X, 0], [X, y - 40], [[0, alpha(look.shadow, 0.5)], [0.45, alpha(look.shadow, 0.12)], [1, alpha(look.ink, 0.1)]]) });
  for (const i of [5, 10, 15, 20]) g.line(ring(i), { stroke: look.silver, width: 1, alpha: 0.26 });
  if (glow > 0) g.with({ clip: shape, blend: "screen" }, () => g.glow([X, y * 0.3], HALF * 1.1, look.light, 0.32 * glow));
  g.line(rim, { stroke: mix(look.silver, look.ground, 0.1), width: 1.8 });
}
/** The row of flat mirrors on its bench. The ones that wait are set down from above, one after another. edge: how far from the right the bowl has replaced them. */
function row(g, look, s, edge, k) {
  const F = rowAt(s), focus = [0, -s.f], one = (i) => (i === 1 || F.length > 8 ? 0 : smooth(clamp(s.solo * 1.6 - (0.6 * (7 - i)) / 7))), lift = (i) => -1000 * one(i), [x0, y0, , y1] = g.env.view, fine = 1 / (1 + 0.35 * s.split);
  rail(g, look, s, lift);
  g.with(edge < HALF + 60 ? { clip: [[x0 - 9, y0 - 9], [Math.max(edge, x0 - 9), y0 - 9], [Math.max(edge, x0 - 9), y1 + 9], [x0 - 9, y1 + 9]] } : {}, () => { for (const m of F) g.with({ at: [0, lift(m.i)] }, () => mirrorlet(g, look, m, clamp(1.6 - s.split))); });
  for (const m of F) {
    const a = clamp(1 - one(m.i) * 5) * m.fresh * k; if (a < 0.01) continue; const h = add(m.hit, [0, lift(m.i)]);
    ray(g, look, [[h[0], SKY], h], { strength: a * 0.75, width: 2 * fine, glow: 0.4, heads: false });
    thread(g, look, h, add(h, m.out, lerp(1000, dist(m.hit, focus) * (m.i === 1 ? lerp(1.9, 2.2, s.solo) : 1.9), smooth(s.bend))), { strength: a, width: 2.6 * fine, fade: 0.3, head: lerp(0.16, 0.36, s.bend), tip: clamp(1 - s.split * 2.5) });
  }
  if (s.spot > 0) g.glow(focus, 46, look.light, phase(s.spot, 0.55, 1) * k);
  if (s.wedge > 0) { const m = F[1], up = -DOWN, n = Math.atan2(m.n[1], m.n[0]), out = 2 * n - up, v = s.wedge, R = 52;
    for (const [p, q] of [[up, n], [n, out]]) g.wedge(m.at, R, p, q, { fill: look.enamel, alpha: 0.38 * v }).arc(m.at, R, p, q, { stroke: look.enamel, width: 2.4, alpha: v });
    g.line([m.at, polar(R + 22, n, m.at)], { stroke: look.ink, width: 1.3, dash: [3, 5], alpha: 0.9 * v }); }
}
/** A pillar and foot under the bowl. */
function stand(g, look, C, X, drop) {
  const y = C.thick, w = space(g, { yaw: 0, pitch: 13, at: [X, 98 + drop] }); if (98 + drop - 90 > g.env.view[3]) return;
  g.shadow([X, 104 + drop], 150, 22, 0.75); w.cylinder({ at: [0, 0, 0], r: 84, h: 13, color: look.iron, lines: 2, rim: 0.03 }).cylinder({ at: [0, 0, 13], r: 30, h: 8, color: look.brass }).done();
  g.with({ at: [X, 76 + drop], rot: -DOWN }, () => turned(g, look, [[0, 13], [30, 9], [76 - y - 16, 10], [76 - y - 12, 26], [76 - y + 2, 30]], look.brass, { rot: -DOWN, creases: [3] }));
}
/** The iron bar the small mirrors stand on, each on its own post. It sinks away once the mirrors are cut. */
function rail(g, look, s, lift) {
  const y = 46, sink = 380 * smooth(clamp((s.split - 0.1) / 1.2)); if (y - 200 + sink > g.env.view[3] || s.split >= 1.3) return;
  g.with({ at: [0, sink] }, () => {
    slab(g, look, [[-HALF - 16, y], [HALF + 16, y], [HALF + 16, y + 15], [-HALF - 16, y + 15]], look.iron, { deep: 34, hatch: 5.5 });
    for (const m of rowAt({ ...s, split: 0 })) { const hinge = add(m.at, m.n, -10); g.with({ at: [hinge[0], y - 4 + lift(m.i)] }, () => g.with({ rot: -DOWN }, () => turned(g, look, [[0, 8], [5, 8], [6, 4], [y - 4 - hinge[1], 4]], look.brass, { rot: -DOWN, creases: [1] }))); g.circle(add(hinge, [0, lift(m.i)]), 4.4, { fill: look.iron, stroke: look.edge, width: 1 }); }
  });
}
/** One flat mirror: silver on brass. posts: 1 on its post and running deep into the page, 0 cut fine. */
function mirrorlet(g, look, m, posts) {
  const q = (p, d) => add(p, m.n, -d), [l, r] = m.ends, thick = lerp(5, 8, posts), deep = lerp(8, 30, posts), e = [0.52 * deep, -0.32 * deep];
  slab(g, look, [q(l, 2.4), q(r, 2.4), q(r, thick), q(l, thick)], look.brass, { deep });
  if (dot(m.n, [0.52, -0.32]) > 0) g.poly([l, r, add(r, e), add(l, e)], { fill: g.linear(l, r, [[0, shade(look.silver, -0.1)], [0.45, shade(look.silver, 0.35)], [1, shade(look.silver, -0.24)]]), stroke: look.edge, width: 1 });
  g.poly([l, r, q(r, 2.4), q(l, 2.4)], { fill: shade(look.silver, 0.2), stroke: look.edge, width: 0.9 }).line([l, r], { stroke: mix(look.ink, look.light, 0.3), width: 2.2 });
}
/** A long match. fire 0-1. */
function stick(g, look, M, fire, t) {
  const rot = Math.atan2(STICK[1], STICK[0]), wood = mix(look.bone, look.brass, 0.35);
  if (fire > 0.02) flame(g, look, { at: add(M, [2, 6]), h: 62 * fire, t, glow: 0.9 * fire });
  g.with({ at: M, rot }, () => {
    g.rect(2, -3.4, 640, 6.8, { fill: g.linear([0, -3.4], [0, 3.4], [[0, shade(wood, 0.25)], [0.45, wood], [1, shade(wood, -0.35)]]), stroke: look.edge, width: 1.1 });
    g.rect(2, -3.2, 34, 6.4, { fill: g.linear([2, 0], [36, 0], [[0, alpha(look.edge, 0.9 * fire)], [1, alpha(look.edge, 0)]]) });
    g.ellipse([0.8, 0], 9.8, HEAD + 0.5, { fill: g.radial([0.8, 0], 11, [[0, mix(shade(look.enamel, 0.3), look.light, 0.6 * fire)], [0.55, mix(look.enamel, shade(look.edge, 0.1), 0.35 * fire)], [1, shade(look.enamel, -0.35)]], [-2, -3]), stroke: look.edge, width: 1.1 });
  });
}
