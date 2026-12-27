import { space } from "../../engine/solid.mjs";
import { P, TAU, add, clamp, deg, dist, hash, lerp, mod, part, phase, polar, rad, range, smooth, unit, perp, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SHEET, apart, compass, cord, drawEarth, earth, flatHill, onMap, pin, place, printed, reach, sheet, up } from "./parts.mjs";
import { TRACK, barMagnet, beads, declination, eddies, fieldLines, follow, inCut, magneticPole, needles } from "./_magnetic-declination.mjs";

// The compass stands at 0, 0 on the page all the way through: first on a map, then on the Earth. HOME is near Vancouver.
const HOME = [-123.1, 49.3], SPOT = [-360, 600], D = declination(HOME), R = 4000, VIEW = 70, C = [0, -R * Math.sin(rad(VIEW - HOME[1]))];
const WALK = 800, NEEDLE = [WALK * Math.sin(rad(D)), -WALK * Math.cos(rad(D))]; // 2 km on the map, measured from the compass
const MISS = Math.round((2 * 2000 * Math.sin(rad(D / 2))) / 10) * 10; // meters between the two ends
const BAR = barMagnet(), SIDE = BAR.lon + 90; // the Earth is cut open along the way its magnetism leans, seen from the side
const [CX, CY] = C, GAP = Math.round(apart(magneticPole(2025), [0, 90]) * 11.119) * 10; // kilometers between the two poles in 2025
/** The Earth on the page. Before it is cut open it turns, until the cut faces us. */
const globe = (s) => { const k = phase(s.cut, 0, 0.46); return earth({ at: C, r: R, lon: lerp(HOME[0], SIDE, k), lat: lerp(s.lat, 0, k) }); };
/** The place on the Earth under a point of the page. */
const under = (p, s) => { const x = (p[0] - CX) / R, y = -(p[1] - CY) / R, l = Math.hypot(x, y), k = l > 0.97 ? 0.97 / l : 1, X = x * k, Y = y * k, Z = Math.sqrt(1 - X * X - Y * Y), c = Math.cos(rad(s.lat)), n = Math.sin(rad(s.lat)), q = place([X, Y * c + Z * n, Z * c - Y * n]); return [mod(q[0] + HOME[0] + 180, 360) - 180, q[1]]; };
/** The compass: where it is, how big, which way north and its needle point, and where its angle is written. */
const dial = (s, px) => {
  const o = s.out, E = globe(s), here = [s.cl, s.cp], d = declination(here, s.year), a = E.p(here), n = E.p(reach(here, 0, 0.5)), at = o > 0 ? a : [0, 0], north = o > 0 ? deg(Math.atan2(n[0] - a[0], a[1] - n[1])) : 0;
  const r = Math.exp(lerp(Math.log(70), Math.log(0.17 * R), o)) * s.held * (1 - phase(s.cut, 0, 0.3)), mid = rad(north + d / 2 - 90);
  return { at, r: o > 0 && !E.front(here) ? 0 : r, d, north, needle: north + d, tag: polar(r * 1.24 + (17 + 13 * Math.abs(Math.cos(mid))) * px, mid, at) };
};
/** Between the map and the Earth the zoom would lose the compass, so the whole picture is moved to keep it on the screen. */
const steady = (o, { view: [x0, y0, x1, y1], tall }) => { const k = phase(o, 0, 0.16) * phase(1 - o, 0, 0.3), w = x1 - x0, h = y1 - y0, [a, b, c, d] = tall ? [0.3, 0.7, 0.3, 0.56] : [0.42, 0.72, 0.36, 0.68]; return [clamp(0, x0 + a * w, x0 + b * w) * k, clamp(0, y0 + c * h, y0 + d * h) * k]; };

/** Where the needle points, for somebody who can't see it. */
const points = (s) => { const d = Math.round(declination([s.cl, s.cp], s.year)); return d ? `The needle points ${Math.abs(d)} degrees to the ${d > 0 ? "right" : "left"} of north` : "The needle sits on N"; };

export default {
  ask: "Why does a compass miss the North Pole?",
  live: true, still: 2, thumb: 5, strip: [1, 3, 5, 8],
  opening: { out: 0, yaw: 0, pitch: 90, card: 0, walk: 0, lat: VIEW, field: 0, path: 0, all: 0, cut: 0, year: 2025, track: 0, cl: HOME[0], cp: HOME[1], held: 1, angle: 0, print: 0 },
  frame: [-150, -220, 380, 330], tall: [-120, -260, 260, 380],
  title: { set: { yaw: -26, pitch: 44 }, frame: [-118, -122, 262, 212], tall: [-104, -178, 208, 262] },
  beats: [
    { say: `The line ruled on this map runs to the North Pole. The needle points somewhere else, ${Math.round(D)} degrees to the right.`, at: "l", set: { angle: 1 }, frame: [-126, -190, 330, 300], tall: [-118, -300, 236, 412], tallRoom: [0.03, 0.06, 0.97, 0.84] },
    { say: `Follow the needle 2 kilometers, and the line is ${MISS} meters away.`, at: "r", set: { walk: 1, held: 0.62 }, frame: [-130, -975, 980, 1100], tall: [-132, -970, 640, 1080], tallRoom: [0.03, 0.06, 0.97, 0.87] },
    { say: "Stand back. Most of the needles on Earth miss the pole.", at: "l", size: "l", set: { out: 1, field: 1, card: 1, angle: 1 }, frame: [CX - R, CY - R * 0.98, R * 2, R * 1.98], tall: [CX - R * 0.66, CY - R * 1.05, R * 1.32, R * 2.2], tallRoom: [0, 0.07, 1, 0.85] },
    { say: `Keep walking where the needle points and the path ends here, at the magnetic pole. The North Pole, the point the Earth turns around, was ${GAP} kilometers away in 2025.`, at: "bl", set: { out: 1, card: 1, path: 1, held: 0.6, all: 1 }, frame: [CX - R * 0.49, CY - R * 0.63, R * 0.98, R * 0.5], tall: [CX - R * 0.23, CY - R * 0.6, R * 0.4, R * 0.62] },
    { say: "A needle is a small magnet. It turns until it lies along the Earth's own magnetism, which comes from liquid iron 2,900 kilometers down.", at: "bl", set: { out: 1, card: 1, held: 0, cut: 1 }, room: [0.32, 0.02, 1, 0.85], frame: [CX - R * 1.5, CY - R * 1.2, R * 3, R * 2.32], tall: [CX - R * 0.87, CY - R * 1.42, R * 1.74, R * 2.76] },
    { say: `The iron churns unevenly, so the magnetism it makes is lumpy. The whole of it leans ${Math.round(BAR.lean)} degrees away from the line the Earth turns around.`, at: "l", room: [0, 0, 1, 1], set: { out: 1, card: 1, held: 0, cut: 2 }, frame: [CX - R * 1.875, CY - R * 1.484, R * 2.5, R * 1.5625], tall: [CX - R * 0.5, CY - R * 1.42, R, R * 1.52] },
    { say: `The iron keeps moving, and the magnetic pole wanders with it. In 1900 it was in Arctic Canada, 2,200 kilometers from the North Pole, and this needle stood ${Math.round(declination(HOME, 1900))} degrees off.`, at: "l", set: { out: 1, field: 1, card: 1, angle: 1, year: 1900, track: 1 }, frame: [CX - R * 0.99, CY - R * 0.82, R * 1.5, R * 1.36], tall: [CX - R * 0.5, CY - R * 0.88, R, R * 1.55] },
    { say: "Maps print this angle, the magnetic declination. Turn the compass by that much, and N faces the pole. The needle still misses it, because it follows the churning iron, and the pole only marks where the Earth turns.", at: "l", set: { card: 1, angle: 1, print: 1 }, frame: [-126, -204, 330, 300], tall: [-92, -280, 236, 392], tallRoom: [0.03, 0.06, 0.97, 0.82] },
  ],
  play: { say: "Carry the compass over the Earth. Can you find a place where the needle sits on N? Then drag the red pin back through the years.", at: "l", set: { out: 1, field: 1, track: 1, card: 1, angle: 1, print: 0, lat: 78 }, frame: [CX - R, CY - R * 0.98, R * 2, R * 1.98], tall: [CX - R * 0.727, CY - R * 1.08, R * 1.4535, R * 2.19] },
  handles: [
    { keys: ["cl", "cp"], ranges: [[-180, 180], [42, 84]], key: "cl", label: ["Longitude of the compass, in degrees", "Latitude of the compass, in degrees"], from: 9, value: points, at: (s, env) => add(dial(s, env.px).at, [0, 0.18 * R]), drag: (p, s) => { const q = under(add(p, [0, -0.18 * R]), s); return { cl: q[0], cp: q[1] }; } },
    { key: "year", min: 1900, max: 2025, label: "Year", from: 9, value: (s) => `${Math.round(s.year)}: the magnetic pole is ${Math.round(apart(magneticPole(s.year), [0, 90]) * 11.119) * 10} kilometers from the North Pole. ${points(s)}`, at: (s, env) => { const q = globe(s).p(magneticPole(s.year)), h = 46 * env.px; return add(q, [h * 0.16, -h]); } },
  ],
  draw(g, s, env) {
    const { look } = env, o = s.out, at = o > 0 && o < 1 ? steady(o, env) : [0, 0], [x0, y0, x1, y1] = env.view, seen = { ...env, view: [x0 - at[0], y0 - at[1], x1 - at[0], y1 - at[1]] };
    g.with({ at }, () => {
      if (o > 0.02) g.with({ alpha: phase(o, 0.02, 0.14) }, () => world(g, look, s, seen));
      if (o < 0.9) g.with({ scale: Math.exp(lerp(0, Math.log(0.05), phase(o, 0.1, 1))), alpha: 1 - phase(o, 0.55, 0.88) }, () => chart(g, look, s));
      if (s.held > 0.02) held(g, look, s, dial(s, g.px));
    });
  },
  notes: {
    answer: "A compass needle lines up with the Earth's magnetism at the spot where it stands. That magnetism comes from churning liquid iron deep inside. It is uneven, and it leans away from the line the Earth turns around. So the needle settles to one side of true north. The angle between them is magnetic declination.",
    meet: [["Airport runways", "A runway's number is its compass heading, rounded to the nearest ten degrees. The needle drifts, so the numbers go out of date. In 2009 Fairbanks, Alaska, renamed runway 1L-19R to 2L-20R."], ["Greenwich, 2019", "That September, compasses at Greenwich in London pointed to true north for the first time in about 360 years."], ["Your phone", "A phone knows where it is, so it can look up the angle in a model of the Earth's magnetism and turn its arrow to true north. The model is renewed every five years."]],
    number: ["16°", "The declination at Vancouver, Canada, in 2025, where the compass on this page stands. In 1900 it was 25 degrees."],
    wrong: ["A compass needle points straight at the magnetic pole.", "It lines up with the magnetism around it, which bends on its way there. From Vancouver the magnetic pole lies slightly to the left of true north, yet the needle points 16 degrees to the right."],
    about: { name: "Magnetic declination", wiki: "https://en.wikipedia.org/wiki/Magnetic_declination" }, see: ["cartography/azimuth", "cartography/dead-reckoning", "electricity/electromagnet"],
  },
};

/** The map under the compass, with the line to the North Pole ruled on it. */
function chart(g, look, s) {
  const q = space(g, { yaw: s.yaw, pitch: s.pitch }).p(up(SPOT)), w = space(g, { yaw: s.yaw, pitch: s.pitch, at: [-q[0], -q[1]] }), top = SHEET.y0 + 34;
  sheet(w, look, () => {
    printed(g, look); flatHill(g, look, { tint: 0.5, shade: 0.8, numbers: 1 });
    g.line([[SPOT[0], SHEET.y1 - 18], [SPOT[0], top + 24]], { stroke: look.edge, thick: 2.6, cap: "butt" });
    g.poly(range(10, (i) => polar(i % 2 ? 5 : 13, -Math.PI / 2 + (i * Math.PI) / 5, [SPOT[0], top + 10])), { fill: look.edge });
    if (s.print > 0.01) g.with({ at: g.env.tall ? [-276, 462] : [-214, 524], alpha: s.print }, () => { // the note a map carries in its margin: true north, magnetic north and the angle
      const L = 96, a = rad(D - 90), tip = polar(L, a), n = perp(unit(tip)), ink = { stroke: look.edge, thick: 1.8, cap: "butt" };
      g.wedge([0, 0], 64, -Math.PI / 2, a, { fill: mix(look.paper, look.straw, 0.7) }).line([[0, 0], [0, -L]], ink).line([[0, 0], tip], { ...ink, stroke: look.route }).arc([0, 0], 64, -Math.PI / 2, a, { stroke: look.edge, thick: 1.4 });
      g.poly(range(10, (i) => polar(i % 2 ? 4 : 10, -Math.PI / 2 + (i * Math.PI) / 5, [0, -L - 10])), { fill: look.edge }).poly([add(tip, unit(tip), 16), add(tip, n, 5), add(tip, n, -5)], { fill: look.route });
      g.type(`${Math.round(D)}°`, [38, -44], 21, { fill: look.ink, weight: 600 }).type("2025", [38, -22], 14, { fill: look.ink, weight: 600 });
    });
    if (s.walk > 0.01) {
      const end = add(SPOT, NEEDLE), to = P(SPOT, end, s.walk), k = phase(s.walk, 0.8, 1);
      cord(g, look, [SPOT, to], { thick: 5.5 });
      if (k > 0) { const line = [SPOT[0], SPOT[1] - WALK]; g.line([line, P(line, end, k)], { stroke: look.edge, thick: 2.2, dash: [8, 7], cap: "butt" }).circle(line, 7, { fill: look.paper, stroke: look.edge, thick: 2.2 }).circle(end, 7, { fill: look.route, stroke: look.edge, thick: 1.6 }); g.with({ at: P(line, end, 0.5), rot: Math.atan2(end[1] - line[1], end[0] - line[0]), alpha: k }, () => g.type(`${MISS} m`, [0, -17], 30, { fill: look.ink, weight: 600 })); }
    }
  });
  w.done();
}
/** The compass the reader holds. On the map it is a solid; on the Earth it floats, turned so that its card shows true north. */
function held(g, look, s, { at, r, d, north, needle, tag }) {
  if (r < 3 * g.px) return;
  const w = space(g, { yaw: s.yaw, pitch: s.pitch, at }); compass(w, look, { at: [0, 0], r, needle, card: lerp(needle, north, s.card), tip: look.route }); w.done();
  if (s.angle < 0.01 || s.pitch < 80) return;
  if (Math.abs(d) > 3) g.spin(at, r * 1.24, rad(north - 90), rad(needle - 90), { stroke: look.edge, width: 2.6, head: 11, alpha: s.angle });
  g.label(`${Math.abs(Math.round(d))}°`, tag, { size: 22, bold: true, alpha: s.angle, halo: s.out > 0.3 ? look.paper : undefined });
}
/** A line from pole to pole over the ball that swings from its left edge (-1) to its right edge (1). */
const rim = (X, k = 1) => range(61, (i) => { const a = (i / 60 - 0.5) * Math.PI; return [CX + R * k * X * Math.cos(a), CY + R * k * Math.sin(a)]; });
/** The Earth: needles over all of it, the paths they draw, or cut open to the core. */
function world(g, look, s, env) {
  const E = globe(s), px = g.px, X = Math.sin(rad(lerp(-90, 90, smooth(part(s.cut, 0.4, 1))))), cut = s.cut > 0.4, a = 1 - phase(s.cut, 0.08, 0.36);
  g.shadow([CX + R * 0.12, CY + R * 1.08], R * 1.05, R * 0.16, 0.42 * (1 - phase(s.cut, 0.3, 0.6)));
  if (cut) inside(g, look, s, env, X);
  if (X > 0.999) return;
  const pole = magneticPole(s.year), foot = E.p(pole), north = E.p([0, 90]), me = dial(s, px), mark = Math.max(s.all, s.track);
  const paths = s.all > 0.02 ? range(14, (i) => follow([mod(HOME[0] + 12 + i * 26 + 180, 360) - 180, 40])) : [], lines = [
    ...paths.map((p) => ({ pts: upto(p, s.all), draw: (_, q) => g.line(q, { stroke: look.edge, width: 4, alpha: 0.4 }).line(q, { stroke: look.paper, width: 2.2 }) })),
    ...(s.path > 0.01 ? [{ pts: upto(follow(HOME), s.path), draw: (_, q) => cord(g, look, q, { thick: 7 * px }) }] : []),
    ...(s.track > 0.02 ? [{ pts: TRACK, draw: (_, q) => g.line(q, { stroke: look.edge, width: 6, alpha: s.track }).line(q, { stroke: look.straw, width: 3.6, alpha: s.track }) }] : [])];
  // needles keep clear of the compass, the poles, the track and the words
  const clear = [[me.at, me.r * 1.6], [me.tag, s.angle * 34 * px], [north, 24 * px], ...(mark > 0.3 ? [[foot, 26 * px], [add(foot, [7 * px, -46 * px]), 34 * px], [add(foot, [-42 * px, -4 * px]), s.track * 46 * px]] : []), ...(s.track > 0.3 ? TRACK.map((q) => [E.p(q), 30 * px]) : []), ...(s.all > 0.3 ? [[add(north, [58 * px, -26 * px]), 56 * px], [add(foot, [-76 * px, -46 * px]), 66 * px]] : [])];
  const [x0, y0, x1, y1] = env.view, m = 0.09 * R, free = (list) => list.filter(({ q }) => { if (!E.front(q)) return false; const c = E.p(q); return dist(c, C) < 0.978 * R && c[0] > x0 - m && c[0] < x1 + m && c[1] > y0 - m && c[1] < y1 + m && clear.every(([p, r]) => dist(p, c) > r); });
  g.with(cut ? { clip: [...rim(X), ...rim(1, 1.02).reverse()] } : {}, () => {
    drawEarth(g, look, E, { lines, shadow: 0 });
    if (s.field > 0.02) lay(g, look, E, free(needles(s.year)), 4.1, clamp(s.field * 8) * (1 - phase(s.all, 0.12, 0.5)));
    if (s.all > 0.02) lay(g, look, E, free(beads(paths).filter((b) => b.f < s.all)), 1);
  });
  if (cut) g.line(rim(X), { stroke: look.edge, width: 1.6 });
  if (a < 0.01) return;
  g.with({ alpha: a }, () => {
    axisEnd(g, look, north, Math.max(mark, s.field));
    if (mark > 0.02 && E.front(pole)) pin(g, look, foot, { h: 46 * px, alpha: mark });
    if (s.all > 0.6) { const ink = { size: 19, bold: true, color: look.paper, alpha: phase(s.all, 0.7, 1), halo: mix(look.sea, look.ink, 0.35) }; g.dim(add(foot, [9 * px, 0]), add(north, [-9 * px, 0]), `${GAP} km`, { ...ink, stroke: look.paper, above: true }).label("North Pole", add(north, [6 * px, -25 * px]), { ...ink, anchor: "start" }).label("magnetic pole", add(foot, [-14 * px, -46 * px]), { ...ink, anchor: "end" }); }
    if (s.track > 0.3) g.label(String(Math.round(s.year)), add(foot, g.env.low ? [-19 * px, -17 * px] : [-17 * px, -4 * px]), { size: g.env.low ? 17 : 21, bold: true, anchor: "end", alpha: s.track, halo: look.paper });
  });
}
/** The end of the line the Earth turns around: a brass pin. */
function axisEnd(g, look, p, a) { const r = 6.5 * g.px; g.with({ alpha: a }, () => g.circle(add(p, [r * 0.3, r * 0.4]), r * 1.25, { fill: look.shadow, alpha: 0.3 }).circle(p, r, { fill: g.radial(p, r, [[0, shade(look.brass, 0.6)], [0.6, look.brass], [1, shade(look.brass, -0.3)]], add(p, [-r * 0.35, -r * 0.4])), stroke: look.edge, width: 1.3 })); }
/** Compass needles lying on the Earth, red end north, each L degrees from hub to tip. Drawn in four strokes, because there are hundreds. */
function lay(g, look, E, list, L, a = 1) {
  const u = rad(L) * R, off = [0.084 * u, 0.112 * u], under = [], red = [], white = [], hubs = [];
  for (const { q, d } of list) {
    const c = E.p(q), [n, e, t, w] = [[d, L], [d + 90, 0.207 * L], [d + 180, L], [d - 90, 0.207 * L]].map(([way, l]) => E.p(reach(q, way, l)));
    under.push([n, e, t, w].map((p) => add(p, off))); red.push([n, e, w]); white.push([t, e, w]); hubs.push(range(12, (i) => polar(0.112 * u, (i / 12) * TAU, c)));
  }
  if (red.length) g.with({ alpha: a }, () => g.poly(under, { fill: look.shadow, alpha: 0.28 }).poly(red, { fill: look.route, stroke: look.edge, width: 1 }).poly(white, { fill: look.paper, stroke: look.edge, width: 1 }).poly(hubs, { fill: look.brass, stroke: look.edge, width: 0.8 }));
}
const cutAt = ([x, y]) => [CX + x * R, CY - y * R];
/** The Earth cut from pole to pole. X: how far the front has swung open, from -1 (shut) to 1 (gone); its cut edge turns with it like a page. */
function inside(g, look, s, env, X) {
  const at = cutAt, blue = mix(look.sea, look.ink, 0.35), drawn = fieldLines(BAR.lon).map((l) => l.map(at)), q = phase(s.cut, 0.55, 1), far = s.cut < 1 ? lerp(1.01, 6, q) : lerp(6, 1.27, phase(s.cut, 1.1, 1.7)); // the lines grow out of the ground, and up close they fade out before they reach the words
  g.line(drawn, { stroke: far > 5.9 ? blue : g.radial(C, far * R, [[0, blue], [0.8, blue], [1, alpha(blue, 0)]]), width: 1.5, alpha: 0.75 });
  if (X > 0.999) face(g, look, env, drawn, blue); else {
    g.with({ clip: [...rim(Math.min(X, 0)), ...rim(-1, 1.02).reverse()] }, () => face(g, look, env, drawn, blue));
    if (X > 0.01) g.with({ scale: [X, 1] }, () => g.with({ clip: [...rim(0), ...rim(1, 1.02).reverse()] }, () => { face(g, look, env, drawn, blue); g.circle(C, R, { fill: look.shadow, alpha: 0.4 * (1 - X) }); }));
  }
  // the line the Earth turns around, and the line its magnetism leans along
  const k = phase(s.cut, 1.4, 1.9), lean = rad(BAR.lean), m = (v) => at([-v * Math.sin(lean), v * Math.cos(lean)]), deep = phase(s.cut, 0.9, 1) * (1 - phase(s.cut, 1, 1.4));
  if (k > 0) g.poly([C, ...range(13, (i) => polar(1.17 * R, -Math.PI / 2 - (lean * i) / 12, C))], { fill: look.route, alpha: 0.16 * k }).line([m(-1.17), m(1.17)], { stroke: look.route, width: 2.8, alpha: k }).label(`${Math.round(BAR.lean)}°`, polar(1.225 * R, -Math.PI / 2 - lean / 2, C), { size: 23, bold: true, alpha: k });
  g.line([at([0, -1.17]), at([0, 1.17])], { stroke: look.edge, width: 1.8, dash: [10, 6] }).spin(at([0, 1.12]), R * 0.05, 2.7, 0.35, { stroke: look.edge, width: 2 });
  if (deep > 0) g.dim(at([-0.978, 0]), at([-0.552, 0]), "2,900 km", { stroke: look.paper, color: look.paper, size: 17, above: true, alpha: deep });
  // needles held around the edge: they swing, and settle along the lines
  if (q > 0) g.with({ alpha: phase(q, 0, 0.35) }, () => range(24, (i) => { const a = ((i + 0.5) / 24) * TAU, p = [Math.cos(a) * 1.05, Math.sin(a) * 1.05], [x, y] = inCut(BAR.lon, p), off = 2.4 * (1 - q) ** 2 * Math.cos(q * 10 + i * 1.9), c = at(p), u = [x * Math.cos(off) + y * Math.sin(off), x * Math.sin(off) - y * Math.cos(off)], n = perp(u), L = R * 0.07, W = R * 0.0155; g.poly([add(c, u, L), add(c, n, W), add(c, n, -W)], { fill: look.route, stroke: look.edge, width: 1 }).poly([add(c, u, -L), add(c, n, W), add(c, n, -W)], { fill: look.paper, stroke: look.edge, width: 1 }).circle(c, R * 0.008, { fill: look.brass, stroke: look.edge, width: 0.8 }); }));
}
/** The flat of the cut: rock, liquid iron with slow eddies, and the solid middle. */
function face(g, look, env, drawn, blue) {
  const rock = mix(look.wood, look.straw, 0.5), hot = look.straw;
  // the rock changes 660 kilometers down, where the deeper part begins
  g.circle(C, R, { fill: g.radial(C, R, [[0.89, shade(rock, -0.1)], [1, shade(rock, -0.26)]]), stroke: look.edge, width: 1.6 }).circle(C, R * 0.896, { fill: g.radial(C, R * 0.896, [[0.6, shade(rock, 0.24)], [0.8, shade(rock, 0.06)], [1, shade(rock, -0.02)]]), stroke: shade(rock, -0.36), width: 1.1 }).circle(C, R * 0.99, { stroke: look.meadow, thick: R * 0.02 }).circle(C, R * 0.98, { stroke: look.edge, width: 1 });
  g.with({ clip: range(120, (i) => polar(R * 0.978, (i / 120) * TAU, C)) }, () => g.line(range(260, (i) => { const r = R * Math.sqrt(lerp(0.32, 0.93, hash(i, 3))), a = hash(i, 5) * TAU; return [polar(r, a, C), polar(r, a + 0.012 + 0.02 * hash(i, 7), C)]; }), { stroke: shade(rock, -0.34), width: 1, alpha: 0.5 }).line(drawn, { stroke: blue, width: 1.5, alpha: 0.75 }));
  g.circle(C, R * 0.546, { fill: g.radial(C, R * 0.546, [[0.3, shade(hot, 0.4)], [0.75, hot], [1, look.brass]]), stroke: look.edge, width: 1.4 });
  range(12, (i) => g.line(eddies.filter((_, n) => n % 12 === i).map((l) => l.map(cutAt)), { stroke: i % 3 ? look.wood : shade(look.straw, 0.7), thick: R * (i % 3 ? 0.0042 : 0.006), alpha: i % 3 ? 0.62 : 0.8, dash: [R * 0.12, R * 0.05], dashAt: -env.t * R * 0.03 - i * R * 0.031 }));
  g.circle(C, R * 0.192, { fill: g.radial(C, R * 0.192, [[0, shade(look.paper, 0.5)], [1, shade(look.straw, 0.3)]], add(C, [-R * 0.06, -R * 0.07])), stroke: look.edge, width: 1.3 });
}
