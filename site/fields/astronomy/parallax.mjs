import { P, TAU, add, clamp, dist, hash, lerp, phase, polar, rad, range, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, space, unit3 } from "../../engine/solid.mjs";
import { calm } from "./_calm.mjs";
import { earth, path, star, sun } from "./parts.mjs";

// Two eyes at x = -R and R, a thumb at height h between them, a sheet of far stars at height FAR. Later the eyes become the Earth in
// January and in July, and the thumb becomes a star. The same straight lines join them all the way through.
const R = 150, FAR = 440, SKY = 330;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]; // January on the left of the orbit, July on the right
const PROXIMA = 268553; // its distance, counted in distances from the Earth to the Sun
/** Where you stand: `turn` degrees around the orbit. Eyes only move left and right, so `who` 0 flattens the circle to a line. */
const stand = (turn, who) => [R * Math.cos(rad(turn)), R * Math.sin(rad(turn)) * who, 0];
/** Where the straight line from e past a thing at height h meets the far stars. */
const lands = (e, h, far) => [(-e[0] * (far - h)) / h, (-e[1] * (far - h)) / h, far];
const DOTS = range(230, (i) => ({ p: [Math.sqrt(hash(i, 301)) * SKY * 0.97, hash(i, 302) * TAU], size: 0.6 + 1.9 * hash(i, 303) ** 5, c: hash(i, 304) })).map((d) => ({ ...d, p: polar(d.p[0], d.p[1]) })).filter((d) => Math.hypot(d.p[0] - R, d.p[1]) > 22);

const PHONE = [0, 0.055, 1, 0.805], WIDE = { frame: [-310, -545, 620, 625], tall: [-192, -548, 384, 625], room: [0.35, 0.035, 1.05, 0.985], tallRoom: PHONE };
const study = {
  ask: "How can you measure the distance to a star without going there?",
  live: true, still: 0.7,
  opening: { pitch: 18, h: 220, turn: 180, go: 0, who: 0, hand: 1, one: 1, two: 0, ghost: 0, fan: 0, loop: 0, tri: 0, up: 0, months: 0, scope: 0 },
  ...WIDE,
  title: { set: { who: 1, hand: 0, fan: 1, go: 1, loop: 1 }, room: [0.36, 0.05, 1.06, 1], frame: [-310, -545, 620, 625], tall: [-192, -552, 384, 672], tallRoom: [0, 0.055, 1, 0.83] },
  beats: [
    { say: "Hold up your thumb, close your right eye, and cover a star.", at: "r", set: { pitch: -90 }, room: [0, 0, 1, 1], frame: [-250, -212, 760, 475], tall: [-240, -450, 480, 1040], tallRoom: [0, 0, 1, 1] },
    { say: "Now switch eyes. Your thumb jumps to the side and the star is back. Your hand stayed where it was.", at: "r", set: { pitch: -90, turn: 360, ghost: 1 }, room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Your two eyes look from two places. Each looks past the thumb along its own straight line, so each sees it in front of different stars.", at: "l", set: { two: 1, turn: 360 }, ...WIDE, tall: [-220, -548, 440, 625] },
    { say: "Bring your thumb closer and it jumps farther. So the size of the jump tells you how far away the thumb is.", at: "l", set: { two: 1, turn: 360, h: 191 }, room: WIDE.room, tallRoom: PHONE },
    { say: "For a star, you need eyes 300 million kilometers apart.", size: "l", at: "l", set: { two: 1, turn: 360, who: 1, hand: 0, months: 1 }, ...WIDE },
    { say: "Earth's orbit is that wide, so look in January, and again in July from the other side. Through a telescope, the near star has moved against the far ones. Over a whole year it draws a small loop, shown much larger here.", at: "r", set: { pitch: -90, who: 1, hand: 0, turn: 495, loop: 1, months: 1, scope: 1 }, room: [0.01, 0.1, 0.66, 0.975], frame: [-236, -236, 472, 472], tall: [-177, -236, 354, 472], tallRoom: PHONE },
    { say: "With the star at its true distance, the lines look parallel. This is the nearest star after the Sun, and its whole shift is as small as a thumb seen from nearly three kilometers away.", at: "l", set: { pitch: 26, who: 1, hand: 0, two: 1, up: 1, fan: 0.8, months: 1 }, room: [0.36, 0, 0.97, 1], frame: [-205, -300, 410, 400], tall: [-192, -470, 384, 610], tallRoom: PHONE },
    { say: "A telescope can still measure it. The shift gives the angle at the star, and you know the width of the orbit. Only one triangle fits both, and its height is the distance to the star.", at: "r", set: { pitch: 9, who: 1, hand: 0, two: 1, tri: 1 }, frame: [-200, -285, 400, 355], tall: [-190, -512, 380, 640], tallRoom: PHONE },
  ],
  play: { say: "Pull the star up until its loop is half as wide as Earth's orbit. Then drag Earth until the star stands at the far left of its loop.", at: "l", set: { pitch: 26, who: 1, hand: 0, fan: 0.55, loop: 1, turn: 206, two: 0, tri: 0 }, ...WIDE, tall: [-205, -560, 410, 690] },
  handles: [
    { key: "h", min: 188, max: 380, label: "Distance to the star", value: (s) => `The loop is ${Math.round((100 * (FAR - s.h)) / s.h)} percent as wide as Earth's orbit`, from: 9, at: (s, env) => view(s, env).p([0, 0, s.h]) },
    { key: "turn", min: 0, max: 360, label: "Earth's place on its orbit, in degrees", value: (s) => { const x = Math.cos(rad(s.turn)); return `Earth is where it stands in ${MONTHS[Math.round((s.turn + 180) / 30) % 12]}, and the star is at the ${x > 0.7 ? "far left" : x < -0.7 ? "far right" : Math.sin(rad(s.turn)) > 0 ? "front" : "back"} of its loop`; }, from: 9, at: (s, env) => view(s, env).p(stand(s.turn, 1)), drag: (p, s, env) => { const a = (Math.atan2(-p[1] / Math.sin(rad(tip(s, env))), p[0]) * 180) / Math.PI; return a < 0 ? a + 360 : a; } },
  ],
  thumb: 0, strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look, t, px } = { ...env, px: g.px }, w = view(s, env, g), out = phase(s.up, 0.34, 1), far = FAR * (PROXIMA * R / FAR) ** out, h = s.h * (PROXIMA * R / s.h) ** out; // out: the star leaves for its true distance
    // from the side to straight up: what belongs to one view is gone before the other view's things arrive, and so with eyes and Earths
    const up = phase(-s.pitch, 52, 86), side = 1 - phase(-s.pitch, 0, 50), hand = phase(s.hand, 0.52, 1), who = phase(s.who, 0.52, 1), turn = s.turn + s.go * ((t * 26) % 360), here = stand(turn, s.who), there = [-here[0], -here[1], 0], N = [0, 0, h], A = lands(here, h, far), B = lands(there, h, far);
    const near = mix(look.rust, look.light, 0.35), sight = mix(look.sea, look.cream, 0.55), eyes = 1 - phase(s.who, 0, 0.48), scale = clamp(1 - out * 6);
    const size = clamp(27 * px, 23, 34); // the Earth, large enough to show its continents on a phone
    calm(g, look, study, { t, n: 150, alpha: 0.75 });

    // ---- the far stars, as if they all lay on one sheet of glass
    if (scale > 0) w.paint([0, 0, far + 1], () => sheet(g, look, w, far, t, side, scale, eyes), { layer: -2 });
    // ---- every line of sight of the year, strung through the star
    if (s.fan > 0) for (const [layer, back] of [[-1, true], [3, false]]) w.paint([0, 0, 0], () => strings(g, look, w, h, far, s.fan * side, back), { layer });
    if (s.loop > 0) w.paint([0, 0, far], () => g.line(range(97, (i) => w.p(lands(stand(i * 3.75, 1), h, far))), { stroke: near, width: 1.6 + 0.6 * up, alpha: s.loop }), { layer: 1 });

    // ---- the orbit and the Sun, once the eyes have become the Earth
    if (who > 0 && side > 0) {
      path(w, look, range(121, (i) => stand(i * 3, 1)), { stroke: mix(look.sea, look.cream, 0.35), width: 1.6, alpha: who * side });
      sun(w, look, { r: 27, shine: 0.7, alpha: who * side });
    }
    if (s.tri > 0.5) w.paint([0, 0, 0], () => g.line([w.p([-R, 0, 0]), w.p([R, 0, 0])], { stroke: look.light, width: 1.8, alpha: phase(s.tri, 0.5, 1) }), { layer: -0.5 }).paint([0, 0, 0], () => triangle(g, look, w, h, phase(s.tri, 0.5, 1)), { layer: 2 });

    // ---- lines of sight
    const lines = [[here, A, s.one * (s.hand + s.who > 0 ? 1 : 0)], [there, B, s.two]];
    for (const [e, q, k] of lines) if (k * side > 0.01) w.paint([0, 0, 0], () => ray(g, look, w, e, N, q, k * side, sight, out, who * t), { layer: 4 });

    if (s.scope * up > 0.01) w.paint([0, 0, 0], () => g.with({ at: w.p([0, 0, far]) }, () => eyepiece(g, look, s.scope * up)), { layer: 5.5 });
    // ---- who is looking
    for (const [e, k] of [[here, 1], [there, s.two]]) {
      if (eyes > 0.01 && k * side > 0.01) eyeball(w, look, e, N, k * side * eyes);
      if (who > 0.01 && k * side > 0.01) earth(w, look, { at: e, r: size, sun: [0, 0, 0], spin: 200 + (e[0] > 0 ? 180 : 0), cities: 0.9, alpha: who * k * side, night: 0.85, layer: e[1] > 1 ? 0 : 5 });
    }
    // ---- what they look at: a thumb, then a star
    if (who > 0.02) {
      if (side > 0.01) w.paint(N, () => star(g, look, w.p(N), { size: 7, color: near, glow: 1, rays: 26, alpha: who * side }), { layer: 6 });
      for (const [q, k] of [[A, 1], [B, s.two]]) if (k > 0.01 && scale > 0) w.paint(q, () => star(g, look, w.p(q), { size: lerp(4, 9, up), color: near, glow: 1, rays: 30 * up, alpha: k * who * scale }), { layer: 6 });
    }
    if (hand > 0.01) {
      // straight on, the thumb covers the place where its line lands. From the side it hangs in the middle, where it is
      if (side > 0.01) for (const [q, k] of [[A, 1], [B, s.two]]) w.paint(q, () => g.with({ at: w.p(q), scale: 0.36, alpha: k * side * hand }, () => thumb(g, look, 2)), { layer: 1 });
      if (s.ghost * up > 0.01) w.paint(N, () => g.with({ at: w.p(lands([-R, 0, 0], h, far)), alpha: s.ghost * up * hand }, () => thumb(g, look, 1)), { layer: 7 });
      w.paint(N, () => g.with({ at: P(w.p(N), w.p(A), 1 - side), scale: lerp(0.44, 1, 1 - side), alpha: hand }, () => thumb(g, look, 0)), { layer: 7 });
    }
    w.done();
    const away = Math.abs(((((turn % 180) + 270) % 180) - 90)), stay = who * (1 - phase(away, 2, 14)); // how far the Earths are from the two ends of the orbit
    if (s.months > 0 && !env.thumb) for (const [q, e, name] of [[lands(stand(180, 1), h, far), stand(180, 1), "January"], [lands(stand(0, 1), h, far), stand(0, 1), "July"]]) {
      const c = w.p(e); g.label(name, [c[0], c[1] + size + 17 * px], { alpha: s.months * side * stay, size: 15, halo: true });
      const m = w.p(q); if (up > 0.01) g.circle(m, 5 * px, { fill: look.ground, stroke: near, width: 1.6, alpha: s.months * up }).label(name, [m[0] + (q[0] > 0 ? -16 : 16) * px, m[1] - 14 * px], { alpha: s.months * up, size: 15, anchor: q[0] > 0 ? "end" : "start" });
    }
  },
  notes: {
    answer: "Look at it from two places. In January and in July, Earth is on opposite sides of its orbit, 300 million kilometers apart, so a near star seems to shift against the far ones. This shift is called parallax. The width of the orbit and the angle of the shift fit only one triangle, and its height is the distance.",
    meet: [["Your own eyes", "Your brain compares the views from your left and right eye all day long. The differences help it tell how far away things are."], ["Riding a train", "Poles beside the track rush past while hills on the horizon hardly move. Near things shift more when you do."], ["Tycho Brahe", "In the late 1500s he looked for this shift in the stars and found none. It was there, but far too small to see without a telescope."], ["The first star measured", "In 1838 Friedrich Bessel caught the shift of a faint star called 61 Cygni. It is about 11 light years away."]],
    number: ["2.7 km", "How far off a thumb must be to look as wide as the yearly shift of Proxima Centauri, the nearest star beyond the Sun. Every other star shifts less."],
    about: { name: "Stellar parallax", wiki: "https://en.wikipedia.org/wiki/Stellar_parallax" }, see: ["astronomy/light-year", "astronomy/retrograde-motion"],
  },
};
export default study;
/** On a phone the camera stands a little higher, so the drawing fills the taller screen. */
const tip = (s, env) => (env?.tall && s.pitch > 0 ? s.pitch * 1.6 : s.pitch), view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: 0, pitch: tip(s, env) });

/** The far stars, on a disc with a brass rim. Looking straight up at it, the rim is out of sight. */
function sheet(g, look, w, z, t, side, k, eyes) {
  const ring = (r, n = 96) => range(n, (i) => w.p([...polar(r, (i / n) * TAU), z]));
  g.poly(ring(SKY), { fill: mix(look.sea, look.ground, 0.55), alpha: 0.34 * side * k });
  for (const [r, a] of [[SKY / 3, 0.2], [(SKY * 2) / 3, 0.2]]) g.poly(ring(r), { stroke: look.cream, width: 0.8, alpha: a * side * k });
  for (const [i, d] of DOTS.entries()) g.circle(w.p([...d.p, z]), d.size * g.px * lerp(1, 1.5, 1 - side), { fill: d.c > 0.85 ? look.light : d.c < 0.14 ? mix(look.sea, look.cream, 0.6) : look.cream, alpha: k * (0.55 + 0.45 * hash(i, 305)) * (0.9 + 0.1 * Math.sin(t * 1.3 + i * 2.1)) });
  star(g, look, w.p([R, 0, z]), { size: lerp(1.2, lerp(2.6, 5, 1 - side), eyes), glow: eyes, rays: 24 * (1 - side) * eyes, alpha: k });
  if (side > 0.01) g.poly([ring(SKY + 7), ring(SKY)], { fill: look.brass, stroke: look.edge, width: 0.9, rule: "evenodd", alpha: side * k }).line(range(72, (i) => [w.p([...polar(SKY, (i / 72) * TAU), z]), w.p([...polar(SKY + (i % 6 ? 3.5 : 7), (i / 72) * TAU), z])]), { stroke: look.edge, width: 0.9, alpha: 0.8 * side * k });
}
/** One line for every five days of the year, from the Earth through the star to the far sheet. */
function strings(g, look, w, h, far, k, back) {
  if (k <= 0.01) return; const c = w.p([0, 0, h]), tall = phase(dist(c, w.p([0, 0, 0])), 700, 2400);
  if (back && tall > 0) { const rim = range(37, (i) => w.p(stand(180 + i * 5, 1))), t = -2000; g.poly([[rim[0][0], t], ...rim, [rim[36][0], t]], { fill: g.linear(rim[0], rim[36], [[0, alpha(look.light, 0.3)], [0.12, alpha(look.light, 0.13)], [0.5, alpha(look.light, 0.03)], [0.88, alpha(look.light, 0.13)], [1, alpha(look.light, 0.3)]]), alpha: k * tall }); }
  const all = range(73, (i) => (i * 360) / 73).filter((a) => Math.sin(rad(a)) > 0 === back).map((a) => { const e = stand(a, 1), p = w.p(e); return dist(p, c) > 2000 ? [p, toward(p, c, 2000)] : [p, c, w.p(lands(e, h, far))]; });
  g.line(all, { stroke: back ? mix(look.light, look.sea, 0.45) : look.light, width: 1, alpha: (back ? 0.42 : 0.78) * k, cap: "butt" });
}
/** The point a given distance along the way from a to b, so that a star light years off never gives the canvas a line light years long. */
const toward = (a, b, d) => add(a, unit(sub(b, a)), d);
/** t sends small bright pulses down the line: the star's light, on its way to us. */
function ray(g, look, w, e, n, q, k, color, up, t) {
  const a = w.p(e), b = w.p(q), n0 = w.p(n), c = toward(a, n0, Math.min(dist(a, n0), 2000)), from = toward(a, n0, 22);
  g.line([from, c], { stroke: color, width: 7, alpha: 0.12 * k }).line([from, c], { stroke: mix(color, look.cream, 0.5), width: 2.2, alpha: k });
  if (t) g.line([from, c], { stroke: look.light, width: 4, dash: [9, 141], dashAt: 60 * t, alpha: k });
  if (up < 0.5) g.line([c, b], { stroke: mix(color, look.cream, 0.5), width: 1.8, dash: [2, 6], alpha: k });
}
/** The width we know, the angle we see, and the height that follows from them. */
function triangle(g, look, w, h, k) {
  const a = w.p([-R, 0, 0]), b = w.p([R, 0, 0]), c = w.p([0, 0, h]), o = w.p([0, 0, 0]), half = Math.atan2(b[0], o[1] - c[1]), r = 46, near = mix(look.rust, look.light, 0.35), px = g.px;
  g.poly([a, b, c], { fill: g.linear(c, o, [[0, alpha(look.light, 0.34)], [1, alpha(look.light, 0.12)]]), alpha: k });
  g.line(range(17, (i) => { const q = P(a, o, i / 17); return [toward(c, q, r + 3 * px), q]; }), { stroke: g.linear(c, o, [[0, alpha(look.light, 0.75)], [1, alpha(look.light, 0.3)]]), width: 0.9, alpha: k, cap: "butt" });
  g.wedge(c, r, Math.PI / 2 - half, Math.PI / 2 + half, { fill: near, alpha: 0.34 * k }).arc(c, r, Math.PI / 2 - half, Math.PI / 2 + half, { stroke: near, width: 2.6, alpha: k });
  g.arrow(add(o, [0, -34]), add(c, [0, r + 7]), { stroke: look.cream, width: 1.8, both: true, alpha: k }).label("Distance", [o[0] + 12 * px, lerp(o[1], c[1], Math.min(0.36, 1 - (88 * px) / b[0]))], { size: 17, anchor: "start", alpha: k }).label("300 million km", [o[0], o[1] + 34 + 18 * px], { size: 17, alpha: k, halo: true });
}
/** The brass lip of a telescope's eyepiece, with crosshairs. Everything outside it is the dark inside of the tube. */
function eyepiece(g, look, k) {
  const c = [0, 0], r = 212, o = { alpha: k };
  g.poly([range(4, (i) => polar(3000, (i / 4) * TAU + 0.8)), range(120, (i) => polar(r, (-i / 120) * TAU))], { fill: look.ground, rule: "evenodd", ...o });
  g.line([[[-r, 0], [r, 0]], [[0, -r], [0, r]]], { stroke: look.cream, width: 0.8, alpha: 0.22 * k });
  g.circle(c, r + 11, { stroke: look.edge, thick: 24, ...o }).circle(c, r + 11, { stroke: g.linear([-r, -r], [r, r], [[0.1, shade(look.brass, 0.42)], [0.45, look.brass], [0.9, shade(look.brass, -0.5)]]), thick: 21, ...o });
  g.line(range(180, (i) => [polar(r + 11, (i / 180) * TAU), polar(r + 20.5, (i / 180) * TAU)]), { stroke: look.edge, width: 1, alpha: 0.55 * k }).circle(c, r + 10, { stroke: look.edge, width: 0.9, alpha: 0.7 * k }).circle(c, r + 4, { stroke: shade(look.brass, 0.6), width: 1.2, alpha: 0.7 * k });
}
/** An eyeball, as in an old book of optics, turned to look at a point. */
function eyeball(w, look, at, to, k) {
  const { g } = w, r = 37, d = unit3(add3(to, at, -1)), u = unit3([d[2], 0, -d[0]]), v = [0, 1, 0], disc = (z, q) => range(40, (i) => { const f = (i / 40) * TAU; return w.p(at.map((c, j) => c + d[j] * z + (u[j] * Math.cos(f) + v[j] * Math.sin(f)) * q)); });
  w.paint(at, () => g.with({ alpha: k }, () => {
    const c = w.p(at), back = w.p(add3(at, d, -r)), tail = w.p(add3(at, [d[0], 0, d[2] * 1.6], -r * 1.25)), body = mix(look.cream, look.moon, 0.35);
    g.line([back, tail], { stroke: look.edge, thick: 13 + 2 * g.px, cap: "butt" }).line([back, tail], { stroke: mix(look.rust, look.moon, 0.55), thick: 13, cap: "butt" });
    g.circle(c, r, { fill: g.radial(c, r * 1.25, [[0, shade(body, 0.3)], [0.45, body], [1, shade(body, -0.42)]], add(c, [-r * 0.35, -r * 0.45])), stroke: look.edge, width: 1.3 });
    for (const [j, x] of [-1, 1, -0.5, 0.6].entries()) g.line(range(9, (i) => add(c, [x * r * (0.3 + 0.07 * i) + 1.2 * Math.sin(i * 1.4 + j), r * (0.82 - i * (0.07 + 0.01 * j))])), { stroke: look.rust, width: 0.8, alpha: 0.5 });
    // the clear bulge in front, the colored ring and the dark opening
    g.poly([...disc(r * 0.8, r * 0.6).slice(0, 40)], { fill: shade(look.sea, 0.05), stroke: look.edge, width: 1.2 });
    const I = disc(r * 0.8, r * 0.58), J = disc(r * 0.8, r * 0.3); g.line(I.map((p, i) => [p, J[i]]), { stroke: shade(look.sea, 0.5), width: 0.8, alpha: 0.6 }).poly(J, { fill: look.edge });
    const m = w.p(add3(at, d, r * 0.8)), hi = I.reduce((p, q) => (q[0] + q[1] < p[0] + p[1] ? q : p)); g.circle(P(m, hi, 0.5), r * 0.075, { fill: look.cream });
  }), { layer: 5 });
}
// ---- A left hand held out with its thumb up. The middle of the thumb's pad is at 0,0
const OUT = through([[-150, 372], [-133, 322], [-112, 262], [-86, 196], [-62, 140], [-52, 96], [-51, 58], [-53, 24], [-51, -12], [-44, -44], [-27, -68], [0, -77], [27, -69], [44, -45], [51, -12], [53, 22], [49, 56], [48, 92], [56, 124], [82, 131], [118, 134], [150, 150], [166, 182], [164, 216], [176, 240], [178, 278], [166, 306], [168, 340], [158, 372]], 8);
const NAIL = through([[-27, 0], [-30, -28], [-25, -50], [0, -59], [25, -50], [30, -28], [27, 0], [15, 10], [0, 13], [-15, 10]], 6, true);
const CREASE = [[[-34, 47], [-12, 52], [14, 51], [35, 45]], [[-30, 58], [-8, 63], [16, 62], [32, 57]], [[-22, 38], [0, 42], [22, 38]], [[56, 124], [60, 150], [78, 176], [104, 190], [138, 196], [164, 216]], [[96, 190], [92, 222], [102, 256], [128, 282], [166, 306]], [[118, 139], [126, 152], [128, 168]], [[-62, 140], [-44, 176], [-30, 226]], [[86, 240], [66, 262], [40, 300], [20, 340]]].map((c) => through(c, 6));
const TIP = [...OUT.filter((p, i) => i > 32 && i < 137)];
/** ghost 1 draws only an outline, 2 only the thumb, fading out below. */
function thumb(g, look, ghost) {
  const skin = mix(look.brass, look.moon, 0.3), wrist = [...OUT, [158, 372], [-150, 372]];
  if (ghost === 1) return g.poly(OUT, { fill: alpha(look.ground, 0.25) }).line(OUT, { stroke: look.cream, width: 1.4, dash: [5, 6], alpha: 0.8 });
  if (ghost === 2) return g.poly(TIP, { fill: g.linear([0, -70], [0, 86], [[0, skin], [0.5, alpha(skin, 0.9)], [1, alpha(skin, 0)]]) }).line(TIP, { stroke: g.linear([0, -70], [0, 78], [[0, look.edge], [0.55, look.edge], [1, alpha(look.edge, 0)]]), width: 1.2 }).poly(NAIL, { fill: shade(skin, 0.45), stroke: look.edge, width: 0.8 });
  g.poly(wrist, { fill: g.linear([-120, 0], [150, 60], [[0, shade(skin, 0.28)], [0.3, skin], [0.62, shade(skin, -0.32)], [1, shade(skin, -0.55)]]) });
  // engraved shading on the side away from the light
  g.with({ clip: wrist }, () => {
    g.line(range(62, (i) => { const y = -74 + i * 7.4, x = i < 27 ? 6 + 24 * hash(i, 311) : 58 + 26 * Math.sin(i * 0.3) + 16 * hash(i, 312); return range(9, (j) => [lerp(x, 185, j / 8), y + 9 * Math.sin((j / 8) * 2.4)]); }), { stroke: look.edge, width: 1.1, alpha: 0.42 });
    g.line(range(40, (i) => { const y = 90 + i * 7.4; return range(7, (j) => [lerp(-14 + 34 * hash(i, 313), 60, j / 6), y + 5 * Math.sin((j / 6) * 3)]); }), { stroke: look.edge, width: 0.9, alpha: 0.28 });
    g.line(OUT.slice(0, 96).map((p) => add(p, [5, 2])), { stroke: shade(skin, 0.6), thick: 6, alpha: 0.7 });
  });
  g.line(CREASE, { stroke: look.edge, width: 1.3, alpha: 0.75 });
  g.poly(NAIL, { fill: g.linear([-30, -50], [30, 10], [[0, shade(skin, 0.62)], [0.5, shade(skin, 0.36)], [1, shade(skin, 0.05)]]), stroke: look.edge, width: 1.2 }).line(range(13, (i) => [(i - 6) * 4.3, -50 + ((i - 6) / 6) ** 2 * 9]), { stroke: look.cream, width: 1.4, alpha: 0.7 }).line(range(13, (i) => [(i - 6) * 3, -3 + ((i - 6) / 6) ** 2 * 8]), { stroke: look.cream, width: 1.2, alpha: 0.6 });
  g.line(OUT, { stroke: look.edge, width: 1.6 });
  // a cuff, seen only when the whole hand is
  const cuff = through([[-164, 356], [0, 372], [172, 356], [179, 366], [184, 420], [190, 476], [0, 494], [-178, 476], [-174, 420], [-170, 366]], 6, true); g.poly(cuff, { fill: g.linear([-170, 0], [180, 0], [[0, look.cream], [0.5, shade(look.cream, -0.12)], [1, shade(look.cream, -0.42)]]), stroke: look.edge, width: 1.4 }).line(range(21, (i) => { const u = i / 10 - 1; return [3 + u * 172, 388 - u * u * 13]; }), { stroke: look.edge, width: 0.9, dash: [3, 3], alpha: 0.7 }).circle([118, 430], 11, { fill: look.brass, stroke: look.edge, width: 1.1 });
}
