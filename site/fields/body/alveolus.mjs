import { TAU, clamp, hash, lerp, mod, phase, polar, range, smooth, spread, through, upto, wobble } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { bloodColor, breath, gas, lungColor, near, person, squeezedCell, vessels, wax } from "./parts.mjs";

// Units are micrometers, true to scale: an alveolus 200 across, a capillary 6 wide, a wall of 0.9 between air and blood.
// Only the gas molecules are too big (about 3000 times, and more in the wide views), and the net has fewer vessels than a real one.
const R = 100, THIN = 0.9, H = 3, GAP = 13.5, SPEED = 5, ENTER = -31;
/** Oxygen in a red cell after it has passed x micrometers of the wall. Oxygen crosses at a rate that falls with the thickness of the wall. */
const filled = (x, thick) => (x < ENTER ? 0 : 1 - Math.exp((-(x - ENTER) * THIN) / (10 * thick)));
/** A place in the cut wall: X along it from the lowest point, d outward from the face that touches the air. */
const at = (X, d) => polar(R + d, Math.PI / 2 - X / R);
const CUT = { open: 1, apart: 1, swell: 0 }; // one bubble, alone and open

export default {
  ask: "How does the air you breathe get into your blood?",
  live: true, still: 2.1,
  opening: { open: 0, apart: 0, out: 0, vine: 0, court: 0, thick: THIN, waste: 0, swell: 1 },
  frame: [-250, -330, 500, 590], tall: [-215, -330, 430, 600],
  title: { set: {}, frame: [-215, -262, 430, 372], tall: [-150, -290, 300, 440] },
  beats: [
    { say: "Breathe in. The air runs down smaller and smaller tubes and ends in bunches of tiny bubbles.", at: "r", set: {}, frame: [-290, -430, 580, 700], tall: [-245, -430, 490, 700] },
    { say: "One bubble is called an alveolus. It is 0.2 millimeters across, and a net of blood vessels wraps it. Blood comes in dark on one side and leaves bright on the other.", at: "l", set: { apart: 1, swell: 0 }, frame: [-102, -112, 212, 218], tall: [-104, -128, 208, 246] },
    { say: "Open it up. It is full of air, and its lining is one layer of thin, flat cells, kept wet.", at: "l", set: { ...CUT }, frame: [-112, -128, 402, 240], tall: [-112, -160, 290, 290] },
    { say: "This is the wall, cut through. Air is above it and blood is below. What keeps them apart is thinner than a thousandth of a millimeter.", at: "bl", set: { ...CUT }, frame: [-20, 88, 40, 19.5], tall: [-14.5, 60, 29, 54] },
    { say: "Oxygen molecules, drawn thousands of times too big, knock about in the air. Some hit the wall and slip through to the blood.", at: "bl", set: { ...CUT, out: 1 }, frame: [-39, 86, 37, 21.5], tall: [-40, 66, 25, 46] },
    { say: "Red cells grab them and turn bright. That leaves hardly any loose oxygen in the blood, so far more wanders in than wanders back out.", at: "bl", set: { ...CUT, out: 1 }, frame: [-68, 58, 98, 48], tall: [-58, 16, 56, 103] },
    { say: "Carbon dioxide, a waste gas, crosses the other way. You breathe it out.", at: "r", set: { ...CUT, out: 1, waste: 1 }, frame: [-116, -122, 232, 236], tall: [-116, -272, 232, 420] },
    { say: "Your lungs hold about 480 million of these bubbles.", at: "bl", set: { vine: 1 }, frame: [-1350, -840, 2700, 1640], tall: [-760, -1000, 1520, 2300] },
    { say: "Laid out flat, their walls would cover half a tennis court.", size: "l", at: "tl", room: [0, 0, 1, 1], set: { vine: 1, court: 1 } },
    { say: "Nothing pumps the oxygen across. The wall is so thin, and there is so much of it, that enough wanders into your blood by itself.", at: "tr", set: { ...CUT, out: 1, court: 2 }, frame: [-78, 38, 156, 73], tall: [-48, -58, 96, 176] },
  ],
  play: { say: "Pull the wall thicker until the cells on the right stop turning bright. At rest, the cells drawn here can fill even through a wall twice as thick.", at: "bl", set: { ...CUT, out: 1, court: 2, thick: THIN }, frame: [-34, 84, 68, 38], tall: [-22, 46, 44, 80] },
  handles: [{ key: "thick", min: THIN, max: 12, label: "Thickness of the wall, in thousandths of a millimeter", from: 11, at: (s) => at(3, s.thick), drag: (p) => Math.hypot(p[0], p[1]) - R, value: (s) => `The wall is ${s.thick.toFixed(1)} thousandths of a millimeter thick, and the last cell leaves ${Math.round(100 * filled(34, s.thick))} percent full` }],
  strip: [0, 3, 5, 9],
  draw(g, s0, env) {
    // the court slides in from below and leaves at the top, like a page. While it covers the screen, the bubble behind it opens
    const c = s0.court, H = env.view[3] - env.view[1], leave = smooth(clamp((c - 1) * 1.8)), lift = c <= 1 ? -H * smooth(c) : 1.15 * H * (1 - leave), s = c > 1 ? { ...s0, ...CUT, vine: 0, out: 1 } : s0;
    if (c < 1 || c > 1.001) g.with({ at: [0, lift] }, () => bubbles(g, s, { ...env, view: env.view.map((v, i) => (i % 2 ? v - lift : v)) }));
    if (c > 0.001 && leave < 0.999) court(g, env.look, env, c <= 1 ? 0.8 * (1 - smooth(c)) : -1.1 * leave, phase(c, 0.5, 1));
  },
  notes: {
    answer: "Air ends up in about 480 million tiny bubbles in the lungs, each wrapped in blood vessels. The wall between air and blood is thinner than a thousandth of a millimeter, so oxygen molecules wander through it. Red cells grab them at once, so more keep crossing.",
    meet: [["A cold window", "Breath fogs glass because every wall it passes is wet, from the nose down to these bubbles. Oxygen has to dissolve in that film of water before it can cross."], ["High mountains", "Thin air has fewer oxygen molecules in every breath, so fewer hit the wall. Climbers are out of breath at a walk."], ["A baby's first breath", "Before birth the bubbles are full of liquid. A soapy film made by the lungs keeps them from sticking shut once the air comes in."], ["Pneumonia", "Fluid fills the bubbles and the wall gets thicker. The lungs still move air, but less oxygen reaches the blood."]],
    number: ["0.25 s", "About how long a red cell needs to fill up with oxygen at rest. It spends about 0.75 seconds beside the air, so there is time to spare."],
    wrong: ["Lungs are two hollow bags.", "They are closer to a sponge: millions of small bubbles at the ends of branching tubes. Two plain bags would have less wall than a bath towel."],
    about: { name: "Pulmonary alveolus", wiki: "https://en.wikipedia.org/wiki/Pulmonary_alveolus" }, see: ["body/lungs", "chemistry/osmosis", "plants/stoma", "cells/cell-membrane"],
  },
};

/** Everything measured in micrometers: the bunch, the bubble, its wall and the gas in it. */
function bubbles(g, s, env) {
  const { look, t } = env, lung = lungColor(look), puff = 1 + s.swell * 0.08 * (breath(t) - 0.4), away = smooth(s.apart), turn = Math.PI * 0.86 * phase(s.open, 0, 1), far = 1 + 2.4 * away, near2 = clamp((165 - (env.view[3] - env.view[1])) / 45), off = 540 * smooth(clamp(s.out * 1.6 - 0.6)), wide = lerp(150, 94, away), ox = (x) => clamp((x + wide) / (2 * wide));
  // the other bunches on the same branch
  if (s.vine > 0.01) vine(g, look, env, puff, 1 + 1.7 * (1 - smooth(s.vine)), phase(s.vine, 0, 0.55));
  g.with({ at: [20, -400], scale: puff }, () => g.with({ at: [-20, 400] }, () => {
    const blood = (list) => vessels(g, look, list, { open: false });
    blood([{ pts: through([[-150, -1000], [-120, -700], [-72, -430], [-80, -290], [-140, -180], [-190, -90]], 12), r: (u) => 17 - 6 * u, wall: 2, color: look.spent }].map((q) => slide(q, [-1, -0.5], away * 420)));
    blood([{ pts: through([[230, -1000], [185, -700], [118, -430], [108, -290], [150, -180], [195, -60]], 12), r: (u) => 18 - 6 * u, wall: 2, color: look.blood }].map((q) => slide(q, [1, -0.5], away * 420)));
    for (const b of BUNCH.filter((q) => q.z < -60)) bubble(g, look, { ...b, x: b.x * far, y: b.y * far }, env);
    airway(g, look, AIR, 34, t, s.swell);
    for (const b of BUNCH.filter((q) => q.z >= -60)) bubble(g, look, { ...b, x: b.x * far, y: b.y * far }, env);
    if (s.open > 0.001) { bowl(g, look, near2, lung, ox); cut(g, look, s, env, lung); }
    if (near(env, off - 110, -130, off + 420, 130)) g.with({ at: [off, 0] }, () => lid(g, look, turn, ox));
  }));
  if (s.open > 0.5) molecules(g, look, s, env);
}

// ---- the bunch, seen whole -----------------------------------------------------------------------------------------------------
const slide = (q, v, k) => ({ ...q, pts: q.pts.map((p) => [p[0] + v[0] * k, p[1] + v[1] * k]) });
const AIR = through([[20, -1000], [46, -760], [22, -560], [20, -400], [4, -250], [0, -92]], 12);
const BUNCH = [[-72, -205, -130, 82], [88, -210, -125, 84], [0, 235, -110, 78], [-168, -112, -70, 88], [172, -98, -72, 90], [-182, 62, -50, 86], [180, 82, -52, 90], [-92, 168, -40, 88], [96, 172, -42, 86]].map(([x, y, z, r], id) => ({ x, y, z, r, id: id + 1 }));
/** A net of six-sided meshes on a ball: the triangles of a finely cut icosahedron, joined middle to middle. */
const nets = new Map();
function net(n, id) {
  const key = n + ":" + id; if (nets.has(key)) return nets.get(key);
  const f = (1 + Math.sqrt(5)) / 2, V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]], un = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const sides = new Map(), a = hash(id, 1) * 6.28, b = hash(id, 2) * 6.28, wob = (v, i) => un(v.map((q, k) => q + 0.05 * spread(i * 3 + k, 7))), spin = ([x, y, z]) => { const x1 = x * Math.cos(a) - y * Math.sin(a), y1 = x * Math.sin(a) + y * Math.cos(a); return [x1, y1 * Math.cos(b) - z * Math.sin(b), y1 * Math.sin(b) + z * Math.cos(b)]; }, name = (v) => v.map((q) => Math.round(q * 500)).join();
  let count = 0;
  for (const [i, j, k] of F) { const p = (u, v) => un([0, 1, 2].map((q) => V[i][q] * (n - u - v) + V[j][q] * u + V[k][q] * v)); for (let u = 0; u < n; u++) for (let v = 0; v < n - u; v++) for (const T of [[[u, v], [u + 1, v], [u, v + 1]], ...(u + v < n - 1 ? [[[u + 1, v], [u + 1, v + 1], [u, v + 1]]] : [])]) { const c = T.map((q) => p(...q)), m = spin(wob(un([0, 1, 2].map((q) => c[0][q] + c[1][q] + c[2][q])), count++)); for (let e = 0; e < 3; e++) { const w = [name(c[e]), name(c[(e + 1) % 3])].sort().join("|"); sides.has(w) ? sides.get(w).push(m) : sides.set(w, [m]); } } }
  const out = [...sides.values()].filter((q) => q.length === 2).map(([p, q]) => [p, un([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), q]); nets.set(key, out); return out;
}
const across = (x) => clamp((x + 150) / 300); // oxygen in the net: blood comes in on the left and leaves on the right
/** Draw vessels of the net, given as lines on the page, in the color of the blood in them. */
function web(g, look, lines, { dim = 0, fine = true, ox = across, thick = 7.4 } = {}) {
  const bins = range(7, () => []); for (const l of lines) bins[Math.round(ox(l[1][0]) * 6)].push(l);
  g.line(lines, { stroke: look.edge, thick: thick + 2.2, alpha: 1 - dim * 0.4, cap: "round" });
  bins.forEach((b, i) => { if (!b.length) return; const c = mix(bloodColor(look, i / 6), look.deep, dim); g.line(b, { stroke: shade(c, -0.12), thick, cap: "round" }); if (fine) { g.line(b.map((l) => l.map(([x, y]) => [x - 0.7, y - 0.9])), { stroke: shade(c, 0.12), thick: thick * 0.62, cap: "round" }); g.line(b.map((l) => l.map(([x, y]) => [x - 1.5, y - 1.8])), { stroke: shade(c, 0.5), thick: thick * 0.17, cap: "round", alpha: 0.8 * (1 - dim) }); } });
}
const skin = (g, look, [x, y], r) => { const c = lungColor(look); return g.radial([x, y], r, [[0, shade(c, 0.34)], [0.45, c], [0.82, shade(c, -0.24)], [1, shade(c, -0.52)]], [x - r * 0.36, y - r * 0.42]); };
function bubble(g, look, { x, y, r, id }, env, fine = true) {
  if (!near(env, x - r, y - r, x + r, y + r)) return;
  g.circle([x + 3, y + 5], r * 1.07, { fill: look.shadow, alpha: 0.4 }).circle([x, y], r, { fill: skin(g, look, [x, y], r), stroke: look.edge, width: 1.3 });
  web(g, look, net(fine ? 3 : 2, id).filter((e) => e[1][2] > 0.06).map((e) => e.map((n) => [x + n[0] * r, y + n[1] * r])), { fine });
  g.circle([x, y], r * 1.03, { fill: g.radial([x, y], r * 1.03, [[0, mix(look.ink, look.bone, 0.5) + "00"], [0.62, look.edge + "00"], [1, look.edge + "99"]], [x - r * 0.3, y - r * 0.34]) });
}
function airway(g, look, pts, r, t = 0, moving = 1) {
  vessels(g, look, [{ pts, r, wall: 6, color: lungColor(look) }]);
  if (moving > 0.01) for (let i = 0; i < 46; i++) { const u = mod(hash(i, 3) + t * 0.07, 1), k = u * (pts.length - 1), n = Math.min(pts.length - 2, Math.floor(k)), p = pts[n], q = pts[n + 1]; g.circle([lerp(p[0], q[0], k - n) + spread(i, 4) * r * 0.7, lerp(p[1], q[1], k - n)], 2.4, { fill: look.ink, alpha: moving * 0.75 * Math.min(1, (1 - u) * 9) }); }
}
const LEAVE = [220, 300, 540, 620, 760, 840, 900, 940, 700, 1000, 1060]; // how far down the trunk each branch leaves it
/** The same bunch again and again, on one branching airway. */
const VINE = [[-1130, -560, 0.75], [1150, -540, -0.75], [-1060, 160, 1.05], [1090, 190, -1.05], [-590, -330, 0.5], [610, -300, -0.5], [-560, 370, 0.42], [575, 400, -0.42], [10, 660, 0.05], [-470, 1120, 0.34], [500, 1170, -0.34]].map(([x, y, rot], i) => ({ x, y, rot, i, top: [x + 400 * Math.sin(rot), y - 400 * Math.cos(rot)] }));
function vine(g, look, env, puff, out, down) {
  const show = (q) => near(env, q.x - 420, q.y - 420, q.x + 420, q.y + 420), list = VINE.slice(0, env.tall ? 11 : 9).map((q) => ({ ...q, x: q.x * out, y: (q.y + 300) * out - 300, top: [q.top[0] + q.x * (out - 1), q.top[1] + (q.y + 300) * (out - 1)] }));
  // the branches come down from above the page
  if (down > 0.03) vessels(g, look, list.map((q) => ({ pts: upto(through([[34, -2600], [34, -1500 + LEAVE[q.i]], [lerp(34, q.top[0], 0.5), lerp(-1500 + LEAVE[q.i], q.top[1], 0.5) - 40], q.top, [lerp(q.top[0], q.x, 0.5), lerp(q.top[1], q.y, 0.5)]], 12), down), r: (u) => 40 - 8 * u * down, wall: 6, color: lungColor(look) })));
  for (const q of list.filter(show)) g.with({ at: [q.x, q.y], rot: q.rot, scale: puff }, () => { for (const b of [...BUNCH, { x: 0, y: 0, r: 98, id: 0 }]) bubble(g, look, { ...b, id: b.id + q.i * 10 + 10 }, { view: [-1e9, -1e9, 1e9, 1e9] }, false); });
}

// ---- one bubble, opened ----------------------------------------------------------------------------------------------------------
/** The front half, swinging open on its right edge. Every point is turned in space. */
function lid(g, look, turn, across) {
  const c = Math.cos(turn), sn = Math.sin(turn), mid = R - R * c, spin = ([x, y, z]) => [x * c + z * sn, y, z * c - x * sn], put = (n) => [mid + n[0] * R, n[1] * R], half = range(41, (i) => polar(R, -Math.PI / 2 + (i / 40) * Math.PI, [mid, 0])), rim = (dir) => range(41, (i) => { const a = Math.PI / 2 + dir * (i / 40) * Math.PI; return [mid + R * Math.abs(c) * Math.cos(a), R * Math.sin(a)]; });
  const all = net(3, 0).filter((e) => e[1][2] > -0.02).map((e) => e.map(spin)), out = all.filter((e) => e[1][2] > 0.05), shape = [...half, ...rim(1).slice(1)];
  g.poly(shape.map(([x, y]) => [x + 4 * sn, y + 6 * sn]), { fill: look.shadow, alpha: 0.4 }).poly(shape, { fill: skin(g, look, [mid, 0], R), stroke: look.edge, width: 1.4 });
  const ox = (x) => across((x - mid) / (Math.abs(c) < 0.2 ? 0.2 * Math.sign(c || 1) : c));
  web(g, look, out.map((e) => e.map(put)), { ox });
  g.poly(shape, { fill: g.radial([mid, 0], R * 1.03, [[0, look.edge + "00"], [0.62, look.edge + "00"], [1, look.edge + "99"]], [mid - 30, -34]) });
  if (c >= 0) return;
  // past a quarter turn we look into it
  const hole = [...rim(1), ...rim(-1).reverse()], W = R * -c;
  g.poly(hole, { fill: g.linear([mid - W, -R * 0.5], [mid + W, R * 0.5], [[0, shade(look.body, -0.35)], [0.5, mix(look.body, lungColor(look), 0.25)], [1, mix(look.body, lungColor(look), 0.55)]]) });
  g.with({ clip: hole }, () => web(g, look, all.filter((e) => e[1][2] < -0.02).map((e) => e.map(put)), { dim: 0.42, ox }));
  g.line([...hole, hole[0]], { stroke: look.edge, thick: 9 }).line([...hole, hole[0]], { stroke: shade(lungColor(look), 0.05), thick: 6.4 }).line([...hole, hole[0]], { stroke: shade(look.spent, 0.05), thick: 3 });
}
/** The back half, seen from the inside. */
function bowl(g, look, close, lung, ox) {
  const back = net(3, 0).filter((e) => e[1][2] < -0.03).map((e) => e.map((n) => [n[0] * R, n[1] * R]));
  g.circle([0, 0], R + 1, { fill: g.radial([0, 0], R, [[0, mix(look.body, lung, 0.42)], [0.7, mix(look.body, lung, 0.2)], [1, shade(look.body, -0.4)]], [34, 40]) });
  // close to the wall, the far side is out of focus: the same net, as soft red light
  if (close < 1) web(g, look, back, { dim: 0.5, ox });
  if (close > 0) { g.circle([0, 0], R, { fill: mix(look.deep, look.body, 0.16), alpha: close }); g.with({ clip: range(90, (i) => polar(R, (i / 90) * TAU)) }, () => { for (let i = 0; i < 12; i++) g.line(back, { stroke: mix(look.spent, look.body, 0.55), thick: 27 - i * 2.1, cap: "round", join: "round", alpha: (0.045 + 0.005 * i) * close }); }); g.circle([0, 0], R, { fill: g.linear([0, 50], [0, 101], [[0, look.deep + "00"], [1, look.deep + "aa"]]), alpha: close }); }
  g.rect(-33.5, -240, 67, 162, { fill: g.linear([0, -240], [0, -78], [[0, look.deep + "00"], [0.6, look.deep], [0.8, look.deep], [1, look.deep + "00"]]) });
}
/** The wall itself, cut through: the bubble's own flat cells, then the vessel's, then blood. */
function cut(g, look, s, env, lung) {
  const small = env.view[2] - env.view[0] < 130, X = small ? 84 : 277, xs = range(small ? 121 : 181, (i) => -X + (2 * X * i) / (small ? 120 : 180)), b = s.thick, out = b + 2 * H + 1, vesselWall = mix(look.muscle, look.bone, 0.3);
  const bump = (x) => { const k = mod(x + 21, 46) - 23; return 1.25 * Math.exp(-((k / 3.6) ** 2)); }, band = (a, c) => [...xs.map((x) => at(x, typeof a === "function" ? a(x) : a)), ...[...xs].reverse().map((x) => at(x, typeof c === "function" ? c(x) : c))], edge = (d) => xs.map((x) => at(x, typeof d === "function" ? d(x) : d));
  g.poly(band((x) => -bump(x), out), { fill: vesselWall, stroke: look.edge, width: 1.3 });
  g.line(edge(out - 0.3), { stroke: shade(vesselWall, -0.4), thick: 0.6 });
  g.poly(band(b, b + 2 * H), { fill: mix(look.deep, look.spent, 0.3), stroke: look.edge, width: 1 }).line(edge(b + 2 * H - 0.5), { stroke: mix(look.deep, look.muscle, 0.34), thick: 1 });
  // extra thickness is swollen tissue between the two layers of cells
  if (b > THIN + 0.02) { const pulp = mix(look.bone, look.muscle, 0.52); g.poly(band(0.4, b - 0.4), { fill: pulp }); g.line(range(7, (k) => (k + 1) / 8).map((k) => edge((x) => 0.45 + (b - 0.9) * (k + 0.05 * Math.sin(x * 0.55 + k * 21)))), { stroke: shade(pulp, -0.3), width: 1, alpha: 0.55 * clamp((b - 1.2) / 2) }); }
  g.poly(band((x) => -bump(x), 0.45), { fill: lung }).line(edge((x) => 0.14 - bump(x)), { stroke: shade(lung, 0.5), thick: 0.16 }).line(edge(0.45), { stroke: shade(lung, -0.5), width: 0.9 });
  if (b > THIN + 0.02) g.line(edge(b - 0.45), { stroke: shade(vesselWall, -0.45), width: 0.9 });
  for (let k = -6; k <= 6; k++) { const x = k * 46 + 2; if (Math.abs(x) < X) g.ellipse(at(x, -0.3), 2.5, 0.62, { fill: shade(lung, -0.36), stroke: shade(lung, -0.62), width: 0.8 }, -x / R); }
  g.line(range(13, (k) => (k - 6) * 46 + 25).filter((x) => Math.abs(x) < X).map((x) => [at(x - 0.3, -0.02), at(x + 0.3, 0.45)]), { stroke: shade(lung, -0.6), width: 1 });
  // red cells in single file, folded to fit
  const from = Math.ceil((-X - 5) / GAP), go = mod(env.t * SPEED, GAP);
  for (let k = from; k * GAP < X + 5; k++) { const x = k * GAP + go; if (Math.abs(x) > X - 4) continue; const p = at(x, b + H); if (!near(env, p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5)) continue; squeezedCell(g, look, { at: p, r: 4.1, rot: -x / R, oxygen: filled(x, b), fold: 0.92 }); }
  for (const e of [-1, 1]) if (!small) g.line([at(e * X, -0.6), at(e * X, out)], { stroke: look.edge, thick: 1.4, cap: "round" });
}
/** Gas molecules. Every path is a random wobble around a line that is known from start to end, so it can run at any moment. */
function molecules(g, look, s, env) {
  const { t } = env, b = s.thick, seen = Math.max(clamp((0.42 - env.px) / 0.16), clamp((140 - (env.view[3] - env.view[1])) / 30)), shake = (u, seed) => 0.62 * wobble(u * 1.7, seed) + 0.38 * wobble(u * 5.3, seed + 50), cellNear = (x, when) => { const o = mod(when * SPEED, GAP); return Math.round((x - o) / GAP) * GAP + o; };
  const put = (X, d, i, a) => { const p = at(X, d); if (a > 0.01 && near(env, p[0] - 2, p[1] - 2, p[0] + 2, p[1] + 2)) gas(g, look, { at: p, r: Math.max(0.5, 3.2 * env.px), rot: 6 * wobble(t * 0.5, i + 900), alpha: a * seen }); };
  // carbon dioxide leaves the blood all around, drifts to the middle and goes up the tube. Drawn larger when we stand further away
  if (s.waste > 0.01) for (let i = 0; i < 58; i++) {
    const T = 10 + 3 * hash(i, 80), run = t / T + mod(i * 0.618, 1), u = run - Math.floor(run), id = i + Math.floor(run) * 131, X = 200 * (2 * mod(i * 0.7549 + 0.1 * hash(id, 81), 1) - 1), k = clamp((u - 0.16) / 0.84) ** 1.25, m = 1 - k, a = at(X, lerp(b + H, -3, smooth(u / 0.16))), side = spread(id, 82), sway = 9 * Math.min(1, k * 6) * (1 - phase(k, 0.5, 0.8)), q = [[a[0] * 0.45, a[1] * 0.4], [side * 20, -120], [18 + side * 19, -470]];
    const p = [0, 1].map((j) => m * m * m * a[j] + 3 * m * m * k * q[0][j] + 3 * m * k * k * q[1][j] + k * k * k * q[2][j] + sway * wobble(t * 0.4, i * 2 + j + 700)), mouth = lerp(110, 25, phase(-p[1], 40, 96)), mid = 20 * phase(-p[1], 90, 400); p[0] = mid + clamp(p[0] - mid, -mouth, mouth);
    if (near(env, p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9)) gas(g, look, { at: p, r: Math.max(0.5, (env.tall ? 4 : 5.4) * env.px), rot: 5 * wobble(t * 0.3, i + 950), used: true, alpha: s.waste * Math.min(1, u * 14) });
  }
  if (seen <= 0 || s.waste > 0.99) return;
  // in the air, going nowhere in particular
  const air = s.court > 1 && !env.tall ? 32 : 56; // on a wide page the last words stand in the air above
  for (let i = 0; i < 190; i++) { const X = 96 * (2 * mod(i * 0.75488 + 0.5, 1) - 1) + 6 * shake(t * 0.5, i), d = -0.9 - Math.abs(air * mod(i * 0.56984 + 0.5, 1) ** 1.25 + 7 * shake(t * 0.55, i + 200)); put(X, d - 1.2 * Math.exp(d / 3), i, 1 - s.waste); }
  // these find the wall, slip through and end up in a red cell. They cross most where the blood has least
  const path = (i, T) => {
    const run = t / T + hash(i, 70), n = Math.floor(run), u = run - n, id = i + n * 131, Xc = ENTER + 3 - (10 * b) / THIN * Math.log(1 - 0.97 * hash(id, 71)), c0 = 0.58, c1 = 0.64 + 0.1 * clamp((b - THIN) / 8), c2 = 0.8;
    if (Xc > 80) return;
    const when = t + (c2 - u) * T, cx = cellNear(Xc, when), loose = Math.min(1, Math.abs(u - c0) * 7), X0 = Xc + 9 * shake(t * 0.7, i + 300) * loose; let X, d, a = Math.min(1, u * 8);
    if (u < c0) { const k = u / c0; X = X0 + spread(id, 72) * 12 * (1 - k); d = -0.75 - Math.abs(32 * (1 - k) ** 1.2 + 7 * shake(t * 0.8, i + 400) * Math.min(1, (1 - k) * 5)); }
    else if (u < c1) { X = Xc; d = lerp(-0.75, b + 0.6, smooth((u - c0) / (c1 - c0))); }
    else { const now = cx + (u - c2) * T * SPEED, k = smooth(clamp((u - c1) / (c2 - c1))); X = lerp(Xc, now + 2.1 * spread(id, 75), k); d = lerp(b + 0.6, b + H + 1.3 * spread(id, 76), k) + 0.6 * Math.sin(k * 3.14) * shake(t, i); a = 1 - phase(u, c2, c2 + 0.07); }
    put(X, d, i + 500, a * (1 - s.waste));
  };
  for (let i = 0; i < 27; i++) path(i, 7 + 2 * hash(i, 73));
}

// ---- the walls of 480 million bubbles, laid out: about 130 square meters, half a court for doubles ------------------------------------
const WEB = (() => { const a = 27, L = [], v = (i, j) => [i * a * 0.866 + 5 * spread(i * 31 + j, 5), 1.5 * a * j + ((i + j) & 1 ? a / 2 : 0) + 5 * spread(i * 31 + j, 6)], join = (p, q) => L.push([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], q]); for (let i = -1; i < 27; i++) for (let j = -1; j < 15; j++) { join(v(i, j), v(i + 1, j)); if ((i + j) & 1) join(v(i, j), v(i, j + 1)); } return L; })();
/** In meters, seen from the side, and placed on the screen itself. up: 1 is one screen below, -1 one above. laid: 0 rolled up, 1 flat. */
function court(g, look, env, up, laid) {
  const [x0, y0, x1, y1] = env.view, W = x1 - x0, H = y1 - y0, tall = env.tall, S = W / (tall ? 17 : 25.5), pitch = tall ? 46 : 36, LONG = 11.885, HALF = 5.485, lung = lungColor(look), bone = look.bone;
  const w = space(g, { yaw: tall ? 62 : 28, pitch, at: [x0 + W * (tall ? 0.5 : 0.545), y0 + H * (tall ? 0.6 : 0.605) + up * H * 1.2], scale: S }), flat = (draw) => { w.decal([0, 0, 0], [1, 0, 0], [0, 1, 0], draw); w.done(); };
  flat((g) => {
    g.rect(-15.2, -8.2, 30.4, 16.4, { r: 0.35, fill: look.body, stroke: look.edge, width: 1.2 }).rect(-LONG, -HALF, 2 * LONG, 2 * HALF, { fill: mix(look.body, look.muscle, 0.2) });
    const line = (a, b, thick = 0.07) => g.line([a, b], { stroke: bone, thick, cap: "square" });
    for (const s of [-1, 1]) { line([-LONG, s * HALF], [LONG, s * HALF]); line([-LONG, s * 4.115], [LONG, s * 4.115]); line([s * LONG, -HALF], [s * LONG, HALF], 0.11); line([s * 6.4, -4.115], [s * 6.4, 4.115]); line([s * LONG, 0], [s * (LONG - 0.24), 0]); }
    line([-6.4, 0], [6.4, 0]);
  });
  // the net, 1.07 meters high at the posts and 0.91 in the middle, and somebody 1.75 meters tall
  const top = (y) => 0.914 + 0.156 * (y / 6.4) ** 2, P = (y, z) => w.p([0, y, z]), ys = range(41, (i) => -6.4 + i * 0.32), stand = Math.cos((pitch * Math.PI) / 180) * S;
  g.poly([w.p([0, -6.4, 0]), w.p([0, 6.4, 0]), w.p([0.7, 6.4, 0]), w.p([0.7, -6.4, 0])], { fill: look.shadow, alpha: 0.28 });
  g.line([...ys.map((y) => [P(y, 0.04), P(y, top(y))]), ...[0.2, 0.4, 0.6, 0.8].map((k) => ys.map((y) => P(y, 0.04 + k * (top(y) - 0.04))))], { stroke: bone, width: 0.8, alpha: 0.5 });
  g.line(ys.map((y) => P(y, top(y))), { stroke: look.edge, thick: 0.13 * S }).line(ys.map((y) => P(y, top(y) - 0.01)), { stroke: bone, thick: 0.09 * S });
  for (const y of [6.4, -6.4]) g.line([P(y, 0), P(y, 1.12)], { stroke: look.edge, thick: 0.17 * S, cap: "round" }).line([P(y, 0), P(y, 1.12)], { stroke: mix(bone, look.muscle, 0.4), thick: 0.11 * S, cap: "round" });
  person(g, look, { at: w.p([5.2, -1.7, 0]), h: 1.75 * stand, color: mix(bone, look.muscle, 0.2) });
  // the sheet, with its net of vessels, and the roll it comes off
  const L = 0.2 + (LONG - 0.2) * laid, r = Math.sqrt(0.02 + ((LONG - L) * 0.075) / Math.PI);
  flat((g) => {
    g.rect(-L - 0.05, -HALF - 0.16, L - 0.12, 2 * HALF + 0.1, { fill: look.shadow, alpha: 0.45 });
    g.with({ clip: [[-L, -HALF], [-0.2, -HALF], [-0.2, HALF], [-L, HALF]] }, () => { g.rect(-LONG, -HALF, LONG, 2 * HALF, { fill: g.linear([-LONG, HALF], [0, -HALF], [[0, shade(lung, 0.26)], [0.6, lung], [1, shade(lung, -0.2)]]) }); g.with({ at: [-LONG, -HALF], scale: 0.02 }, () => web(g, look, WEB, { ox: (x) => clamp(x / 594) })); });
    g.rect(-L, -HALF, L - 0.2, 2 * HALF, { stroke: look.edge, width: 1.5 });
  });
  w.cylinder({ at: [-L, -HALF, r], r, h: 2 * HALF, axis: "y", color: lung }); w.done();
  w.decal([-L, -HALF - 0.01, r], [1, 0, 0], [0, 0, 1], (g) => g.line(range(90, (i) => polar(r * (0.06 + 0.9 * (i / 89)), (i / 89) * 5 * TAU)), { stroke: shade(lung, -0.5), width: 1 })); w.done();
}
