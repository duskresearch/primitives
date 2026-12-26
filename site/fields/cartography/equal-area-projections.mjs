import { TAU, clamp, deg, hash, lerp, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { LAND, apart, bearing, drawEarth, earth, reach } from "./parts.mjs";
import { R, RED, bent, disc, faces, glass, lay, rod, shine, skin, stand, swelling, upright, wedge, wrap } from "./_equal-area-projections.mjs";

// The globe's skin is pushed straight out from the axis until it stands up as a tube, then the tube is rolled out flat.
// Height is kept (the sine of the latitude), so whatever is lost in height is gained in width. That is Archimedes' tube and Lambert's map.
const EDGE = 0.065, TWIN = [20, 60], DISCS = [60, 30, 0, -30, -60].flatMap((f) => (Math.abs(f) === 60 ? range(6, (i) => [i * 60 - 160, f]) : range(9, (i) => [i * 40 - 160, f]))); // paper margin in globe radii, the red disc's double on the title
const HOME = [-41.5, 72], ICE = LAND.greenland[0].map((q) => [bearing(HOME, q), apart(HOME, q)]);
const same = (a, b) => a[0] === b[0] && a[1] === b[1], copyAt = (env) => (env?.tall ? [-34, 43] : [-24, 2]); // the pale Greenland lies where shapes come out right
const squeeze = (s, env) => Math.cos(rad(env?.tall ? s.std : s.std * (1 - s.ice))); // a tall screen keeps the taller paper to the end

export default {
  ask: "How can a flat map show every country at its true size?",
  opening: { lon: 0, tilt: 18, push: 0, all: 0, curl: 1, std: 0, discs: 1, tube: 0, cast: 0, side: 0, top: 0, ice: 0, twin: 0, gl: HOME[0], gf: HOME[1] },
  frame: [-232, -270, 464, 520], tall: [-174, -270, 348, 520],
  thumb: 0, strip: [2, 5, 6, 8],
  title: { set: { push: 1 }, frame: [-216, -276, 432, 556], tall: [-218, -276, 436, 556], room: [0.42, 0.1, 0.985, 0.985], tallRoom: [0, 0.07, 1, 0.76] },
  beats: [
    { say: "Lay discs all over a globe. Every one is the same size, so each covers the same amount of ground.", at: "l", set: { lon: -20 }, tallRoom: [0, 0.08, 1, 0.885] },
    { say: "Stand a glass tube around the globe. Push one disc straight out from the axis until it lands on the glass.", at: "r", set: { lon: -6, tilt: 15, tube: 1, cast: 1 }, frame: [-222, -286, 440, 330], tall: [-222, -290, 300, 540], tallRoom: [0, 0.08, 1, 0.91] },
    { say: "From the side, the ground this far north leans back, and the disc lands on the upright glass only half as tall. The yellow disc beside it stands at full height.", at: "l", set: { lon: 50, tilt: 0, tube: 1, cast: 1, side: 1 }, frame: [-252, -238, 200, 150], tall: [-240, -246, 168, 300], tallRoom: [0, 0.08, 1, 0.88] },
    { say: "From above, the glass is twice as far from the axis as the ground is. So the disc lands twice as wide.", at: "l", set: { lon: 50, tilt: 90, tube: 1, cast: 1, top: 1 }, frame: [-248, -125, 270, 250], tall: [-246, -170, 262, 400], tallRoom: [0, 0.08, 1, 0.9] },
    { say: "Half as tall and twice as wide makes the same area. At every other latitude the two changes cancel too, so push out the whole globe.", at: "r", set: { lon: -20, push: 1, all: 1 }, frame: [-232, -282, 464, 530], tall: [-212, -276, 424, 540], tallRoom: [0, 0.08, 1, 0.86] },
    { say: "Unroll the tube, and every country lies flat at its true size.", size: "l", at: "bl", set: { tilt: 0, push: 1, all: 1, curl: 0 }, frame: [-660, -226, 1320, 452], tall: [-170, -218, 290, 440], tallRoom: [0, 0.1, 1, 0.86] },
    { say: "Squeeze the paper narrower and let it grow taller to match. Every disc still covers the same amount of paper. Pull the top edge up until the red disc is as tall as it is wide.", at: "l", set: { tilt: 0, push: 1, all: 1, curl: 0, std: 45 }, frame: [-453, -434, 906, 868], room: [0.411, 0.15, 0.915, 0.922], tall: [-260, -434, 520, 868], tallRoom: [0, 0.08, 1, 0.84] },
    { say: "A flat map can keep every size if it lets shapes bend. Africa is 14 times as big as Greenland and gets 14 times the paper. The pale copy shows Greenland's real shape.", at: "bl", set: { tilt: 0, push: 1, all: 1, curl: 0, std: 45, discs: 0, ice: 1, twin: 1 }, frame: [-318, -222, 636, 342], tall: [-196, -312, 330, 560], tallRoom: [0, 0.075, 1, 0.86] },
  ],
  play: { say: "Drag Greenland down onto the pale copy. Its shape comes right, and its area never changes on the way.", at: "bl", set: { tilt: 0, push: 1, all: 1, curl: 0, std: 45, discs: 0, ice: 1, twin: 1 }, frame: [-330, -222, 660, 352], tall: [-196, -312, 330, 560], tallRoom: [0, 0.075, 1, 0.86] },
  handles: [
    { key: "std", min: 30, max: 60, label: "How far the paper is pulled up", value: (s) => { const w = (2 * Math.cos(rad(s.std))) ** 2; return w < 1.05 ? "The red disc is as tall as it is wide" : `The red disc is ${w.toFixed(1)} times as wide as it is tall`; }, from: 7, to: 7, at: (s) => [0, (-R * (1 + EDGE)) / Math.cos(rad(s.std))], drag: (p) => deg(Math.acos(clamp((R * (1 + EDGE)) / Math.max(1, -p[1]), 0.1, 1))) },
    { keys: ["gl", "gf"], ranges: [[-72, 38], [-30, 72]], label: ["Greenland, east and west", "Greenland, north and south"], value: (s, env) => { const c = copyAt(env), k = squeeze(s, env) / Math.cos(rad(s.gf)); return same([s.gl, s.gf], c) ? "Greenland lies on the pale copy, in its real shape and at the same area" : `Greenland at ${Math.abs(Math.round(s.gf))} degrees ${s.gf < 0 ? "south" : "north"}: ${k.toFixed(1)} times its real width, ${(1 / k).toFixed(1)} times its real height, the same area`; }, from: 9, at: (s, env) => [R * rad(s.gl) * squeeze(s, env), (-R * Math.sin(rad(s.gf))) / squeeze(s, env)], drag: (p, s, env) => { const k = squeeze(s, env), q = [deg(p[0] / R / k), deg(Math.asin(clamp((-p[1] * k) / R, -0.96, 0.96)))], c = copyAt(env), [gl, gf] = Math.hypot(q[0] - c[0], q[1] - c[1]) < 3 ? c : q; return { gl, gf }; } },
  ],
  draw(g, now, env) {
    // On the way from the view above to the finished tube: stand up and lift the glass off first, push out second.
    const u = now.all, { look } = env, mid4 = u > 0 && u < 1, s = { ...now, std: deg(Math.acos(squeeze(now, env))), own: clamp(now.side + now.top), ...(mid4 ? { tilt: lerp(90, 18, phase(u, 0, 0.5)), push: phase(u, 0.48, 1), tube: 1 - phase(u, 0.1, 0.5), cast: 1 - phase(u, 0, 0.22), own: u < 0.5 ? 1 : 0, top: 1 - phase(u, 0, 0.18) } : {}) };
    const whole = s.push > 0 && u > 0, barrel = whole && s.push < 0.985, half = !u && s.push > 0.002, at = stand(s), put = lay(s), ground = lay(s, 0), T = rad(s.tilt), row = (y, a, b, far = 1) => range(73, (i) => at(rad(lerp(a, b, i / 72)), y, far)), m = EDGE * (whole ? phase(s.push, 0.985, 1) : s.push), flat = 1 - s.curl, inside = shade(mix(look.paper, look.straw, 0.3), -0.12), fringe = deg(m) * clamp(flat * 1.4 - 0.4);
    const color = (c) => (same(c, RED) ? look.route : look.straw), lift = (k) => 3.4 * (1 - k) ** 1.6;
    // the shadow it all stands in
    if (flat < 0.98) g.shadow([26, R * Math.cos(T) + R * Math.sin(T) * 0.55 + 12], R * 1.12, R * 0.24, 0.42 * (1 - flat) * Math.cos(T));
    if (flat > 0.02) for (const [d, a] of [[14, 0.09], [9, 0.11], [4, 0.15]]) g.poly([...row(1 + m, -180 - fringe, 180 + fringe), ...row(-1 - m, 180 + fringe, -180 - fringe)].map(([x, y]) => [x + d * 0.8, y + d]), { fill: look.shadow, alpha: a * flat });
    // ---- the far side of the tube, seen from inside
    const mid = s.lon * s.curl, reach90 = 90 / Math.max(s.curl, 1e-3), edgeAt = (l, m) => range(37, (i) => { const y = (-1 + i / 18) * (1 + m); return at(rad(l), y, lerp(Math.sqrt(Math.max(0, 1 - y * y)), 1, s.push)); }), strip = (a, b, m) => [...edgeAt(a, m), ...row(1 + m, a, b, s.push), ...edgeAt(b, m).reverse(), ...row(-1 - m, b, a, s.push)];
    if ((half || whole) && !barrel) for (const [a, b] of [[mid + reach90, 180], whole ? [-180, mid - reach90] : [0, 0]]) if (b > a) g.poly(strip(a, b, m), { fill: g.linear([-R, 0], [R, 0], [[0, shade(inside, 0.2)], [0.35, inside], [1, shade(inside, -0.26)]]), stroke: look.edge, width: 1.3 });
    if (s.tube > 0) glass(g, look, s, lift(s.tube), false);
    if (!whole) {
      rod(g, look, s, -1); for (const c of DISCS) if (faces(ground, c) <= 0) disc(g, look, ground, c, color(c));
      drawEarth(g, look, earth({ r: R, lon: s.lon, lat: s.tilt }), { shadow: 0, grid: 1.3 });
      DISCS.forEach((c, i) => { if (faces(ground, c) > 0 && !(half && c[0] === 0)) disc(g, look, ground, c, color(c)); });
      rod(g, look, s, 1);
    }
    // ---- the skin, pushed out
    if (barrel) swelling(g, look, s, DISCS.map((c) => [c, color(c)]));
    else if (whole || half) {
      const a = whole ? Math.max(-180 - fringe, mid - reach90) : 0, b = Math.min(half ? 180 : 180 + fringe, mid + reach90), A = Math.max(a, -180), B = Math.min(b, 180), body = strip(A, B, 0);
      if (s.push > 0.98) g.poly([...row(1 + m, a, b), ...row(-1 - m, b, a)], { fill: look.paper, stroke: look.edge, width: 1.7 });
      g.with({ clip: body }, () => drawEarth(g, look, skin(s, { half, only: "front" }), { shadow: 0, grid: 1.3 }));
      if (s.curl > 0.02) shine(g, look, body, whole ? 0 : 1 - s.push, whole ? s.curl : s.push, R / Math.max(s.curl, 1e-3));
      g.poly(body, { stroke: look.edge, width: 1.4 });
      if (s.push > 0.98) g.line([row(1 + m, a, b), row(-1 - m, a, b)], { stroke: look.edge, width: 1.7 });
      DISCS.forEach((c, i) => { if (!(whole || c[0] > 0) || faces(put, c) <= 0) return; const gone = phase(1 - s.discs, 0.32 - c[1] * -0.0012 + hash(i, 2) * 0.2, 0.8 + hash(i, 2) * 0.2) ** 2; if (gone < 1) g.with({ at: [0, gone * 900] }, () => disc(g, look, put, c, half && same(c, TWIN) ? mix(look.straw, look.route, clamp(s.push * 3)) : color(c))); });
      if (half) { const e = edgeAt(0, m), k = clamp(s.push * 3); g.line(e, { stroke: look.edge, thick: 5.4 * k }).line(e, { stroke: look.paper, thick: 3 * k }); }
      if (half) DISCS.forEach((c, i) => { if (c[0] !== 0) return; const up = 5 * (1 - phase(1 - s.push, 0.2 + hash(i) * 0.2, 0.76 + hash(i) * 0.22)) ** 2; if (up < 4.9) disc(g, look, ground, c, look.straw, up); });
    }
    // ---- one disc on its way out to the glass
    if (s.cast > 0) {
      const t = mid4 ? s.cast : phase(s.cast, 0.45, 1), out = lay(s, t), wide = 1 - s.side, rim = range(8, (i) => reach(RED, i * 45, 9)).map(([l, f]) => [wrap(l - RED[0]), f]), rays = () => g.line(rim.map(([l, f]) => [ground(RED[0] + l, f), out(RED[0] + l * wide, f)]), { stroke: look.edge, width: 1.1, alpha: 0.75 });
      if (s.top > 0) wedge(g, look, s, mid4 ? s.top : phase(s.top, 0.45, 1));
      rays(); disc(g, look, ground, RED, look.route); if (s.top > 0) rod(g, look, s, 1);
      if (t > 0) bent(g, look, out, RED, look.route, wide);
    }
    if (s.tube > 0) glass(g, look, s, lift(s.tube), true);
    if (s.own > 0) upright(g, look, s, mid4 ? lift(s.tube) : 3 * (1 - s.own) ** 1.6);
    // ---- Greenland, carried over the globe and drawn where it lands. The pale copy slides down out of the red one.
    if (s.ice > 0) {
      const c = copyAt(env), k = phase(s.twin, 0.15, 1), shape = (gl, gf, up) => { const q = ICE.map(([b, d]) => reach([gl, gf], b, d)).map(([l, f]) => at(rad(gl + wrap(l - gl)), Math.sin(rad(f)), 1)); if (up) for (const o of [6, 3]) g.poly(q.map(([x, y]) => [x + o * 0.8, y + o]), { fill: look.shadow, alpha: 0.2 }); return q; };
      if (k > 0) g.poly(shape(lerp(HOME[0], c[0], k), lerp(HOME[1], c[1], k), 1), { fill: look.paper, stroke: look.edge, width: 1.5 });
      const q = shape(s.gl, s.gf, 1), low = q.reduce((a, b) => (b[1] > a[1] ? b : a)); g.poly(q, { fill: mix(look.paper, look.route, phase(s.ice, 0, 0.5)), stroke: look.edge, width: 1.7 });
      const side = env.tall ? (low[0] > 50 ? -1 : 1) : 0; g.label("Greenland", [low[0] + side * 11 * g.px, low[1] + (side ? -2 : 16) * g.px], { size: side ? 14 : 17, anchor: ["end", "middle", "start"][side + 1], bold: true, alpha: phase(s.ice, 0.85, 1), color: shade(look.paper, 0.3), halo: shade(look.sea, -0.12) });
    }
  },
  notes: {
    answer: "It lets shapes bend. Toward the poles, a map with straight sides has to stretch the land sideways to fill the paper. This one squashes the same land in height by exactly the same factor. Twice as wide and half as tall is the same area, so every country keeps its true share of the paper.",
    meet: [
      ["Classroom walls", "The world map with long, thin continents, known as Gall-Peters, is this map, squeezed until shapes are right at 45 degrees. Public schools in Boston began to hang it in 2017."],
      ["A round loaf", "Cut a ball of bread into slices of equal thickness and every slice gets the same amount of crust, end pieces too. It is the same rule that makes this map work."],
      ["Archimedes' grave", "He proved that a ball has the same surface as the wall of the tube that fits around it, and asked for a ball in a cylinder to be carved on his tomb."],
      ["Climate maps", "Maps of warming or of forests need true sizes, or the far north looks far too important. NASA's climate scientists took up Equal Earth, an equal-area map with curved sides, in 2018, the year it was drawn."],
    ],
    number: ["14", "How many Greenlands it takes to match the area of Africa. On the Mercator map the two look about the same size."],
    wrong: ["A better map would get both size and shape right.", "No flat map can. A ball has to be stretched to lie flat, so a map that keeps every size must bend shapes, and one that keeps small shapes must change sizes."],
    about: { name: "Equal-area projection", wiki: "https://en.wikipedia.org/wiki/Equal-area_projection" }, see: ["cartography/mercator-projection", "cartography/great-circle"],
  },
};
