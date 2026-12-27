import { along, deg, lerp, phase, rad, range, through } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { theodolite } from "./parts.mjs";
import { A, ALPHA, BASE, BETA, NET, PEAK, TOP, block, cross, grove, island, net, projector } from "./_triangulation.mjs";

// a and b are the angles at the two ends of the measured line. The far point is worked out from them, never placed.
// `base` 0 to 1 is the second instrument carried along the beach, away from the first. The sheet of paper lies on the table south of the block, and the view travels to it.
const N = NET.tris.length, GRIP = 250, BOAT = cross(40, 104).p, SEE = { yaw: -16, pitch: 33 }, EYE = BASE + (118 * 118) / 92;
const LEFT = [-0.145, 0.06, 0.626, 1], RIGHT = [0.34, 0.06, 1.1, 1], TABLE = 1960;
/** The angle at the right-hand instrument, wherever it stands on the line. */
const seen = (x) => deg(Math.atan2(-PEAK[1], x - PEAK[0]));
const far = (s) => (s.a + s.b < 172 ? `The lines cross ${Math.round(cross(s.a, s.b).a)} meters from the left end` : "The lines do not cross in the bay");
/** Phones look down more steeply, which fills a tall screen. */
const steep = (s, env) => ({ yaw: s.yaw, pitch: env.tall ? s.pitch + 17 * phase(80 - s.pitch, 0, 25) : s.pitch });
export default {
  ask: "How do you measure to a place you cannot walk to?",
  opening: { ...SEE, a: ALPHA, b: BETA, one: 0, base: 0, ghosts: 0, arcs: 0, paper: 0, net: 0, wide: 0, boat: 0 },
  frame: [-880, -1260, 2740, 1500], tall: [-560, -1640, 1500, 2180],
  title: { set: { one: 1, base: 1, arcs: 1 }, frame: [-760, -830, 1960, 1560], room: [0.35, 0.02, 1.1, 0.98], tall: [-460, -1470, 1300, 1950], at: "bl" },
  beats: [
    { say: "An island in a bay. There is no bridge to it, and no tape measure would reach. From the beach you can only look.", at: "l", room: RIGHT, set: {} },
    { say: "Look at the peak from one spot and you learn its direction, but not how far away it is. A small island nearby and a large one farther off, both in white, would look the same from here.", at: "r", room: LEFT, set: { one: 1, ghosts: 1 }, tall: [-560, -1640, 1500, 2180] },
    { say: "So measure a straight line on the beach, 500 meters long, and look again from the other end. At each end, read the angle between the beach line and the peak.", at: "l", room: RIGHT, set: { one: 1, base: 1, arcs: 1 }, tall: [-560, -1640, 1500, 2180] },
    { say: "One side and\ntwo angles fit\nonly one triangle.", size: "l", at: "l", room: [0.35, 0, 1.03, 1], set: { one: 1, base: 1, arcs: 1, pitch: 62, yaw: 0, wide: -0.13 }, frame: [-535, -1130, 1490, 1390], tall: [-160, -960, 820, 1200] },
    { say: "Draw that triangle small, with a beach line of 10 centimeters and the same two angles. The left side comes out at 16.8 centimeters. One centimeter stands for 50 meters, so the peak is 840 meters away.", at: "r", room: [0, 0, 0.66, 1], set: { one: 1, base: 1, arcs: 1, paper: 1, pitch: 90, yaw: 0, wide: -0.13 }, frame: [-390, -1010 + TABLE, 1130, 1215], tall: [-250, -985 + TABLE, 890, 1180] },
    { say: "Now that side is known, so it can start the next triangle. From here on you only need to measure angles.", at: "l", room: [0.34, 0.06, 1.05, 1], set: { base: 1, net: 5, wide: 0.2, pitch: 45 }, frame: [-1500, -2150, 4100, 2900], tall: [-1150, -2500, 2500, 3550] },
    { say: "From hilltop to hilltop, triangles can cover a whole country. One known side and two angles always give the other two sides, so only the short red line has to be measured on the ground.", at: "bl", set: { base: 1, net: N, wide: 1, pitch: 52, yaw: -8 }, frame: [-14700, -12700, 30000, 18500], tall: [-6900, -16600, 13800, 20500] },
  ],
  play: { say: "A boat has stopped in the bay. Turn both sight lines until they cross on it, and read how far it is from the left end.", at: "r", set: { a: 55, b: 55, one: 1, base: 1, arcs: 1, net: 0, wide: -0.1, boat: 1, pitch: 58, yaw: 0 }, frame: [-660, -1420, 1820, 1720], tall: [-420, -1560, 1340, 1900] },
  handles: [
    { key: "a", min: 30, max: 86, label: "Angle at the left end", from: 8, value: (s) => `${Math.round(s.a)} degrees. ${far(s)}`, at: (s, env) => projector(steep(s, env))(GRIP * Math.cos(rad(s.a)), -GRIP * Math.sin(rad(s.a)), BASE), drag: (p, s, env) => { const [x, y] = projector(steep(s, env)).back(p, BASE); return deg(Math.atan2(-y, x)); } },
    { key: "b", min: 40, max: 112, label: "Angle at the right end", from: 8, value: (s) => `${Math.round(s.b)} degrees. ${far(s)}`, at: (s, env) => projector(steep(s, env))(500 - GRIP * Math.cos(rad(s.b)), -GRIP * Math.sin(rad(s.b)), BASE), drag: (p, s, env) => { const [x, y] = projector(steep(s, env)).back(p, BASE); return deg(Math.atan2(-y, 500 - x)); } },
  ],
  thumb: 4, strip: [2, 3, 5, 7],
  draw(g, s, env) {
    const { look, px, view, tall } = env, eyeOn = steep(s, env), pr = projector(eyeOn), w = space(g, eyeOn), wide = Math.max(0, s.wide), zoom = lerp(1, 2.2, wide), near = 1 - phase(wide, 0.1, 0.35), play = s.boat, H = 118, gone = 1 - phase(play, 0.02, 0.4), C = [500 * s.base, 0], bAt = s.base > 0.998 ? s.b : seen(C[0]);
    // two islands on the same line of sight: the large one slides out from behind the real one, the small one is set down in front
    const slid = phase(s.ghosts, 0, 0.62), set = phase(s.ghosts, 0.4, 1), box = block(g, look, pr, { wide: s.wide, zoom, behind: (b) => { grove(g, look, pr, b, near, true); if (slid > 0) island(g, look, pr, EYE, lerp(1, 1.55, slid)); } }); grove(g, look, pr, box, near, false);
    if (set > 0) { const [, y] = pr(PEAK[0] * 0.46, PEAK[1] * 0.46), up = (y + 120 - view[1]) * (1 - set) ** 1.6; g.with({ at: [0, -up] }, () => island(g, look, pr, EYE, 0.46)); }
    if (s.paper > 0.002) { const y = TABLE + (1 - phase(s.paper, 0, 0.7)) * Math.max(0, view[3] + 1040 - TABLE); if (y - 1040 < view[3]) g.with({ at: [0, y] }, () => sheet(g, look, s.paper)); }
    if (play > 0.002) boat(g, look, pr, play, px);
    if (s.net * gone > 0.01) g.with({ alpha: gone }, () => net(g, look, pr, s.net, zoom, { width: lerp(2.4, 1.5, wide), wide }));
    if (s.net > 0.01 && near * gone > 0.01) for (const c of [A, [500, 0]]) { const l = [pr(...c, BASE * zoom), pr(...PEAK, TOP * zoom)]; g.line(l, { stroke: look.edge, width: 8, alpha: near * gone }).line(l, { stroke: look.brass, width: 5, alpha: near * gone }); }
    // the measured line, in red
    if (s.base > 0.01) {
      const q = 500 * s.base, z = BASE * zoom, m = Math.max(10, 5.5 * px); g.line([pr(0, 0, z), pr(q, 0, z)], { stroke: look.edge, thick: m + 2.6 * px }).line([pr(0, 0, z), pr(q, 0, z)], { stroke: look.route, thick: m });
      if (near > 0.01) g.line(range(9, (i) => (i + 1) * 50).filter((x) => x < q).map((x) => [pr(x, -7, z), pr(x, 7, z)]), { stroke: look.edge, width: 1.3, alpha: near });
      if (wide > 0.5) { const c = pr(250, 0, z); g.label("500 meters", [c[0] + 20 * px, c[1] + 34 * px], { size: 15, bold: true, halo: look.paper, anchor: "start", alpha: phase(wide, 0.8, 1) }); }
    }
    if (s.arcs > 0.01) for (const [c, from, a] of [[A, 0, s.a], [C, 180, -bAt]]) { const R = Math.min(150, 0.44 * C[0]), pts = range(41, (i) => { const q = rad(from + (a * s.arcs * i) / 40); return pr(c[0] + R * Math.cos(q), -R * Math.sin(q), BASE + 1); }), m = rad(from + Math.sign(a) * Math.min(Math.abs(a) / 2, 38)); g.poly([pr(...c, BASE + 1), ...pts], { fill: look.straw, stroke: look.edge, width: 1.3, alpha: near * 0.92 }); g.type(`${Math.round(Math.abs(a))}°`, pr(c[0] + 98 * Math.cos(m), -98 * Math.sin(m), BASE), 46, { fill: look.edge, weight: 600, alpha: near * phase(s.arcs, 0.8, 1) }); }
    // sight lines: up to the peak, or on the last screen level across the water
    const flat = phase(play, 0, 1), ray = (c, a, sign, k) => {
      if (k < 0.01 || near < 0.01) return; const far = [c[0] + sign * 1330 * Math.cos(rad(a)), -1330 * Math.sin(rad(a)), BASE], e = [c[0], c[1], lerp(EYE, BASE, flat)], t = [PEAK[0], PEAK[1], TOP].map((v, i) => lerp(sign > 0 ? e[i] + (v - e[i]) * lerp(1, 1.68, slid) : v, far[i], flat)), l = [pr(...e), pr(...e.map((v, i) => lerp(v, t[i], k)))];
      g.line(l, { stroke: look.edge, width: 6, cap: "round", alpha: near }).line(l, { stroke: look.paper, width: 3.4, cap: "round", alpha: near });
    };
    ray(A, s.a, 1, s.one); if (s.base > 0.002) ray(C, s.b, -1, s.one);
    if (near > 0.02) g.with({ alpha: near }, () => {
      const aim = (c, a, sign) => { const far = [c[0] + sign * 900 * Math.cos(rad(a)), 900 * Math.sin(rad(a)), EYE]; return [PEAK[0], -PEAK[1], TOP].map((v, i) => lerp(v, far[i], flat)); };
      theodolite(w, look, { at: A, aim: aim(A, s.a, 1), h: H, z: BASE }); if (s.base > 0.002) theodolite(w, look, { at: C, aim: aim(C, s.b, -1), h: H, z: BASE });
      w.done();
    });
    const read = phase(play, 0.75, 1); if (read > 0.01 && s.a + s.b < 172) { const hit = cross(s.a, s.b), q = pr(...hit.p, BASE); if (-hit.p[1] < 1180) { const found = Math.hypot(hit.p[0] - BOAT[0], hit.p[1] - BOAT[1]) < 34; g.dot(q, 7, look.route, { stroke: look.edge, width: 1.5, alpha: read }); const x = q[0] + (found ? 74 : 22) * px, room = view[2] - (tall ? 96 : 112) * px; g.label(`${Math.round(hit.a)} meters${found ? "\nto the boat" : ""}`, [Math.min(x, room), q[1] + (x > room ? 44 * px : 0)], { size: tall ? 16 : 19, bold: true, halo: look.paper, anchor: "start", alpha: read }); } }
  },
  notes: {
    answer: "Measure one straight line on your own side and look at the far place from both ends. The two angles and the one length fit a single triangle, so the other two sides can be worked out without going there. Each of those sides can then start another triangle, farther on. Surveyors call this triangulation.",
    meet: [
      ["Mapping India", "In 1802, surveyors measured a line about 12 kilometers long near Madras with a chain. Over the next decades, triangles carried the survey across the subcontinent to the Himalayas."],
      ["Your two eyes", "Your eyes sit about 6 centimeters apart and turn inward to look at something near. Your brain uses the angle between them to judge how far away it is."],
      ["The distance to a star", "Astronomers use the Earth's orbit as the measured line. They look at a star in January and again in July, and the small change in angle gives its distance."],
    ],
    number: ["29,002 ft", "The height announced for Mount Everest in 1856. It is the average of six results, each worked out from angles measured on the plains more than 100 miles away. Today's figure is about 30 feet more."],
    wrong: ["GPS works by triangulation.", "It is close, but GPS never measures an angle. A receiver works out its distance from several satellites and finds the one place that fits them all. That is called trilateration."],
    about: { name: "Triangulation (surveying)", wiki: "https://en.wikipedia.org/wiki/Triangulation_(surveying)" }, see: ["architecture/triangulation", "astronomy/parallax", "cartography/gps"],
  },
};
/** The boat comes in from the open water in the west, around the south of the island. */
const COURSE = through([[-900, -560], [-520, -470], [-120, -300], [200, -262], [470, -370], BOAT], 14);
function boat(g, look, pr, a, px) { const { p } = along(COURSE, phase(a, 0.1, 1)), q = pr(...p, 0); g.with({ at: q, scale: 1.15 }, () => { g.ellipse([4, 8], 62, 12, { fill: shade(look.sea, -0.4), alpha: 0.5 }).poly([[-52, -12], [-38, 12], [36, 12], [56, -14]], { fill: look.wood, stroke: look.edge, width: 1.3 }).line([[0, -12], [0, -104]], { stroke: look.edge, width: 2.6 }).poly([[4, -100], [4, -20], [44, -20]], { fill: look.paper, stroke: look.edge, width: 1.3 }).poly([[-4, -92], [-4, -20], [-34, -20]], { fill: shade(look.paper, -0.12), stroke: look.edge, width: 1.3 }); }); }
/** The same triangle on squared paper, seen from straight above: 50 units to the centimeter. Its sides are drawn, then a ruler slides up to the left one. */
function sheet(g, look, k) {
  const pen = phase(k, 0.55, 0.85), laid = phase(k, 0.68, 1), ink = { stroke: look.edge, thick: 5, cap: "round" }, to = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], E = [500, 0];
  g.with({ at: [195, -400], rot: -0.022 }, () => g.with({ at: [-195, 400] }, () => {
    for (const d of [30, 24, 18, 12, 7, 3]) g.rect(-235 + d, -960 + d * 0.9, 860, 1120, { fill: look.shadow, alpha: 0.055 });
    g.rect(-235, -960, 860, 1120, { fill: look.paper, stroke: look.edge, width: 1.3 });
    g.with({ clip: [[-235, -960], [625, -960], [625, 160], [-235, 160]] }, () => { // squared paper, one square to the centimeter
      g.line([...range(17, (i) => [[-200 + i * 50, -960], [-200 + i * 50, 160]]), ...range(23, (i) => [[-235, -950 + i * 50], [625, -950 + i * 50]])], { stroke: look.sea, width: 1, alpha: 0.38 });
    });
    if (pen > 0) g.poly([A, E, PEAK], { fill: look.straw, alpha: 0.24 * phase(pen, 0.8, 1) });
    for (const [c, from, a] of [[A, 0, ALPHA], [E, 180, -BETA]]) { const m = rad(from + a / 2); g.poly([c, ...range(41, (i) => { const q = rad(from + (a * pen * i) / 40); return [c[0] + 125 * Math.cos(q), -125 * Math.sin(q)]; })], { fill: look.straw, stroke: look.edge, width: 1.3 }); g.type(`${Math.abs(a)}°`, [c[0] + 80 * Math.cos(m), -80 * Math.sin(m)], 42, { fill: look.edge, weight: 600, alpha: phase(pen, 0.8, 1) }); }
    if (pen > 0.01) g.line([A, to(A, PEAK, pen)], ink).line([E, to(E, PEAK, pen)], ink);
    g.line([A, E], { stroke: look.edge, thick: 13, cap: "butt" }).line([A, E], { stroke: look.route, thick: 9, cap: "butt" });
    g.type("10 cm", [250, 58], 44, { fill: look.edge, weight: 600 }).type("500 meters of beach", [250, 104], 30, { fill: look.edge, italic: true, weight: 500 });
    const L = 950, W = 104, slope = Math.atan2(PEAK[1], PEAK[0]), wood = [[0, shade(look.straw, -0.24)], [0.12, shade(look.brass, 0.3)], [1, shade(look.brass, 0.42)]]; // the ruler lies outside the triangle, its zero at the left end
    g.with({ rot: slope }, () => g.with({ at: [-160 * (1 - laid), -620 * (1 - laid)] }, () => {
      for (const d of [14, 9, 5]) g.with({ at: [-d * 0.4, d * 0.9] }, () => g.rect(-44, -W - 5, L + 60, W, { fill: look.shadow, alpha: 0.09 }));
      g.rect(-44, -W - 5, L + 60, W, { fill: g.linear([0, -W - 5], [0, -5], wood), stroke: look.edge, width: 1.3 });
      g.line(range(191, (i) => [[i * 5, -6], [i * 5, -6 - (i % 10 ? (i % 5 ? 14 : 20) : 30)]]), { stroke: look.edge, width: 1.1 });
      for (let i = 0; i < 20; i++) g.type(String(i), [i * 50, -56], 26, { fill: look.edge, weight: 600, rot: Math.PI / 2 });
    }));
    const said = phase(k, 0.88, 1), at = [PEAK[0] + 44, PEAK[1] - 34];
    g.circle(PEAK, 10, { fill: look.brass, stroke: look.edge, width: 1.4, alpha: phase(pen, 0.9, 1) }); if (said > 0) g.type("16.8 cm", at, 60, { fill: look.edge, weight: 600, anchor: "left", alpha: said }).type("840 meters", [at[0] + 2, at[1] + 56], 36, { fill: look.edge, italic: true, weight: 500, anchor: "left", alpha: said });
  }));
}
