import { clamp, lerp, phase, rad, range, solve } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { boat, hull, pose, push, stream, water } from "./parts.mjs";

// Seen from behind. The wind comes from the left and the boat leans to the right. Angles are degrees from upright.
// The pull back is worked out from the hull: at each angle the boat floats on the same amount of water, and the water lifts at the middle of that shape.
const HULL = [[10, 34, 3], [28, 30, -11], [43, 27, -18], [48, 25, -19], [44, 25, -14], [36, 26, -5], [30, 27, 5]], WEIGHT = -3; // half width, deck, bottom. The boat's own weight sits a little below the waterline.
const HULL_X = [-150, -105, -45, 15, 75, 122, 152], frames = HULL.map(([hw, t, b]) => { const L = range(17, (i) => { const z = b + ((t - b) * i) / 16; return [hw * (1 - (1 - i / 16) ** 2.4) ** 0.62, z]; }); return [...L, ...(hw > 40 ? [[25, t], [23, 42], [-23, 42], [-25, t]] : []), ...[...L].reverse().map(([y, z]) => [-y, z])]; });
const under = (R, z0) => { let A = 0, M = 0; for (const p of R) { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (a[1] <= z0) o.push(a); if (a[1] < z0 !== b[1] < z0) { const u = (z0 - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * u, z0]); } }); o.forEach((a, i) => { const b = o[(i + 1) % o.length], c = a[0] * b[1] - b[0] * a[1]; A += c / 2; M += ((a[0] + b[0]) * c) / 6; }); } return [Math.abs(A), M * Math.sign(A)]; };
let table; const lever = (deg) => { // sideways distance between the water's lift and the boat's weight, at any angle
  table ??= range(61, (i) => { const c = Math.cos(rad(i * 3)), n = Math.sin(rad(i * 3)), R = frames.map((p) => p.map(([y, z]) => [y * c + z * n, z * c - y * n])), A0 = under(frames, 0)[0]; let lo = -80, hi = 80; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; if (under(R, m)[0] > A0) hi = m; else lo = m; } const u = under(R, lo); return u[1] / u[0] - WEIGHT * n; });
  const d = Math.abs(deg), k = clamp(d / 3, 0, 60), i = Math.min(59, Math.floor(k)); return Math.sign(deg) * lerp(table[i], table[i + 1], k - i);
};
// The widest part of the hull sawn across, and the slice of it that sinks on the low side when the boat leans. All of it in the boat's own [sideways, up].
const WIDE = 3, SAWN = HULL_X[WIDE], keep = (p, f) => { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], u = f(a), v = f(b); if (u >= 0) o.push(a); if (u >= 0 !== v >= 0) o.push([lerp(a[0], b[0], u / (u - v)), lerp(a[1], b[1], u / (u - v))]); }); return o; };
const size = (p) => { let A = 0, X = 0, Y = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; A += c / 2; X += ((a[0] + b[0]) * c) / 6; Y += ((a[1] + b[1]) * c) / 6; }); return { area: Math.abs(A), at: [X / (A || 1), Y / (A || 1)] }; };
const TOP = Math.max(...range(61, (i) => lever(i * 3))), back = (d) => lever(d) / TOP, tip = (d) => (d < 90 ? 0.82 * Math.cos(rad(d)) ** 2 : 0), REST = solve((d) => tip(d) - back(d), 5, 80);
const swings = new Map(), swing = (from) => { const k = Math.round(from * 2) / 2; if (!swings.has(k)) { if (swings.size > 60) swings.clear(); let a = k, v = 0; const out = [a]; for (let i = 0; i < 640; i++) { for (let j = 0; j < 4; j++) { v += ((tip(Math.abs(a)) - back(a)) * 175 - v * 0.95) * 0.005; a += v * 0.005; if (a > 180) { a = 180; v = 0; } } out.push(a); } swings.set(k, out); } return swings.get(k); };
const heelNow = (s, env) => { const q = env.since?.free ?? Infinity; if (q > 1e6) return s.heel; const L = swing(s.heel), k = clamp(q / 0.02, 0, L.length - 1), i = Math.min(L.length - 2, Math.floor(k)); return lerp(L[i], L[i + 1], k - i); };
const HEAD = 412, IN = [0.36, 0.933], OUT = [0.9, 0.436], HIGH = range(6, (i) => 96 + 58 * (5 - i)); // the wind's six stripes stand one above the other
const mastAt = (s, env) => { const w = space({ look: { edge: "#000" }, env: { view: [0, 0, 1, 1] } }, { yaw: s.yaw, pitch: s.pitch }); return w.p(pose(w, { roll: heelNow(s, env) }).pt([-36, 0, 424])); };

export default {
  ask: "Why doesn't a strong wind tip a sailboat over?",
  live: true, still: 0.5,
  opening: { yaw: -64, pitch: 13, heel: 14, wind: 1, pushes: 0, lead: 0, gap: 0, dial: 0, open: 0, saw: 0, far: 0, front: 175, clear: 0.3 },
  frame: [-330, -440, 700, 570], tall: [-220, -440, 460, 590],
  title: { set: { heel: 27, yaw: -54, pitch: 10, clear: 0.7 }, at: "tl", frame: [-260, -400, 600, 500], tall: [-180, -652, 410, 615], low: { frame: [-335, -560, 750, 625] } },
  beats: [
    { say: "The wind pushes high up on the sails. Down in the water the keel holds on. Pushed at the top and held at the bottom, the boat leans. Sailors call it heeling.", at: "tr", set: { heel: 16, pushes: 1 }, frame: [-330, -500, 640, 630], tall: [-205, -440, 410, 590], low: { frame: [-386, -650, 753, 741] } },
    { say: "As the boat leans, the low side of its wide hull sinks deeper. The water pushes up harder there, and that tips the boat back.", at: "l", flood: "sea", set: { yaw: -90, pitch: 5, heel: 21, wind: 0, saw: 1, far: 1, front: 15, clear: 0.7 }, frame: [-72, -45, 142, 134], tall: [-64, -92, 128, 180] },
    { say: "Cut open, the bottom of the keel is solid lead.", at: "bl", flood: "sea", set: { yaw: -40, pitch: 11, heel: 11, wind: 0, clear: 1, open: 1 }, frame: [-92, 14, 150, 106], tall: [-85, -20, 150, 160] },
    { say: "That lead can be a third of the weight of the whole boat. When the boat stands straight, it hangs right below. It pulls straight down and turns nothing.", at: "bl", room: [0.3, 0, 1, 1], flood: "sea", set: { yaw: -76, pitch: 10, heel: 0, wind: 0, lead: 1, clear: 0.8 }, frame: [-130, -95, 260, 345], tall: [-105, -120, 210, 300] },
    { say: "When the boat leans, the lead swings out to the side. It still pulls straight down, so now it turns the boat back up. The farther out it hangs, the harder it turns.", at: "br", room: [0, 0, 1, 1], flood: "sea", set: { yaw: -76, pitch: 10, heel: 42, wind: 0, lead: 1, gap: 1, clear: 0.8 }, frame: [-170, -78, 420, 300], tall: [-130, -120, 230, 300] },
    { say: "Up above, the leaning sail stands lower. More and more of the wind slips over the top of the mast, so it pushes less.", at: "tr", set: { heel: 54, pushes: 1 }, frame: [-330, -410, 800, 520], tall: [-130, -430, 490, 640] },
    { say: "The red band is the wind's push at every lean. The yellow band is the pull back, from the hull and the lead together. Where the two match, the boat settles.", at: "tl", room: [0.47, 0.08, 1, 1], tallRoom: [0, 0.18, 1, 1], set: { yaw: -84, pitch: 8, heel: REST, dial: 1, wind: 0 }, frame: [-90, -690, 790, 820], tall: [-130, -680, 850, 850] },
    { say: "Even blown flat it comes back. The sail is empty, and the lead hangs far out.", size: "l", at: "br", room: [0, 0, 1, 0.8], flood: "sea", set: { yaw: -70, pitch: 20, heel: 88, lead: 1, gap: 1, far: 1 }, frame: [-190, -300, 640, 420], tall: [-135, -420, 560, 620] },
  ],
  play: { say: "There is a lean this boat cannot come back from. Pull the top of the mast down, let go, and find it.", at: "bl", on: "sea", room: [0, 0, 1, 1], tallRoom: [0, 0.12, 1, 0.98], set: { yaw: -76, pitch: 12, heel: 74, lead: 1, gap: 1, far: 0 }, frame: [-490, -480, 760, 960], tall: [-140, -410, 580, 900] },
  handles: [{ key: "heel", min: 0, max: 170, label: "Lean of the boat, in degrees", value: (s, env) => { const d = Math.round(heelNow(s, env)); return `Leaning ${d} degrees. ${lever(d) <= 0 && d > 90 ? "From here it stays upside down" : tip(d) > back(d) ? "The wind pushes harder than the hull and the lead pull back" : "The hull and the lead pull it back up"}`; }, from: 9, at: mastAt }],
  buttons: [{ name: "free", label: "Let go", from: 9, lasts: 11 }],
  draw(g, s, env) {
    const { look, t, view, px } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), heel = heelNow(s, env), a = rad(heel), cos = Math.cos(a), sin = Math.sin(a), Q = pose(w, { roll: heel }), P = (p) => w.p(Q.pt(p));
    const bob = 1.2 * Math.sin(t * 1.4), st = { heel: heel + (env.since?.free < 1e6 ? 0 : bob * 0.5), sheet: 18, wind: 69 };
    water(w, look, { pitch: s.pitch, behind: lerp(1100, 3800, s.far), front: s.front, x0: view[0] - 90, x1: view[2] + 90, deep: 1100, t, veil: lerp(0.45, 0.08, s.clear), under: () => { boat(w, look, { ...st, show: heel > 60 ? "all" : "below" }); w.done(); } });
    if (s.saw > 0.01 && !env.tall) { const [x0, y0, x1, y1] = view, dark = shade(look.sea, -0.1), W = x1 - x0; g.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { fill: g.radial([x0 + W * 0.12, y0 + (y1 - y0) * 0.56], W * 0.42, [[0, dark], [0.5, dark + "e0"], [1, dark + "00"]]), alpha: 0.85 * s.saw }); } // deeper water behind the words
    if (s.dial > 0.01) dial(g, look, w, s.dial, heel);
    boat(w, look, { ...st, show: "above" }); w.done();
    // six stripes of wind. Those below the top of the mast meet the sail and turn aft. The rest go over it.
    if (s.wind > 0.01) {
      const piece = HIGH.map((z) => {
        const hit = phase(HEAD * cos - z, -14, 40), y0 = cos > 0.02 ? Math.min(HEAD * sin, (z * sin) / cos) : HEAD * sin, from = [16, y0 * hit + (1 - hit) * 60 + 6, z], pts = range(24, (i) => { const q = -1500 * (1 - i / 23) ** 1.4; return [from[0] + IN[0] * q, from[1] + IN[1] * q, z]; });
        let p = from; for (let i = 1; i <= 40; i++) { const k = hit * phase(i / 40, 0, 0.16), d = [lerp(IN[0], OUT[0], k), lerp(IN[1], OUT[1], k)], h = i < 12 ? 12 : 60; p = [p[0] + d[0] * h, p[1] + d[1] * h, z]; pts.push(p); }
        const line = (o) => pts.map(([x, y, zz]) => w.p([x, y, zz + o])), c = line(0), T = [0]; for (let i = 1; i < c.length; i++) T.push(T[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); return { a: line(9), b: line(-9), c, T };
      }).reverse().map((q) => { const k = (1 - s.wind) * (q.c.length - 2), i = Math.floor(k), f = k - i, go = (L) => [L[i].map((v, m) => lerp(v, L[i + 1][m], f)), ...L.slice(i + 1)]; return k <= 0 ? q : { a: go(q.a), b: go(q.b), c: go(q.c), T: [lerp(q.T[i], q.T[i + 1], f), ...q.T.slice(i + 1)] }; }); // when the wind drops, the last of it blows past
      stream(g, look, piece, { t, colors: [look.haze, look.cream] });
    }
    if (s.pushes > 0.01) { const f = 175 * cos * cos * s.pushes, arrow = (p, v) => { const A = w.p(p), B = w.p(p.map((q, i) => q + v[i])); push(g, look, A, [B[0] - A[0], B[1] - A[1]], { thick: 17 }); }, c = Q.pt([10, 12, 205]), k = Q.pt([4, 0, -62]); arrow(c, [0, f * cos, -f * sin]); g.with({ alpha: 1 }, () => arrow(k, [0, -f * cos * 0.98, f * sin * 0.98])); }
    if (s.saw > 0.86) sawn(g, look, P, a, phase(s.saw, 0.86, 1));
    if (s.open > 0.01) cutOpen(g, look, P, s.open);
    // the lead: how far out it hangs, and its weight, which never changes
    if (s.lead > 0.01) {
      const b = Q.pt([8, 0, -99]), low = w.p([8, 0, -168]), top = w.p([8, 0, 0]), c = w.p(b), o = w.p([8, 0, b[2]]), L = lerp(0, 58, s.lead) * Math.cos(rad(s.pitch));
      g.line([top, [low[0], lerp(top[1], low[1], s.lead)]], { stroke: look.cream, width: 1.8, dash: [6, 5], alpha: s.lead });
      if (s.gap > 0.01 && Math.abs(c[0] - o[0]) > 2) { const e = [lerp(o[0], c[0], s.gap), lerp(o[1], c[1], s.gap)]; g.line([o, e], { stroke: look.edge, thick: 8, cap: "round" }).line([o, e], { stroke: look.dope, thick: 5.6, cap: "round" }); }
      push(g, look, c, [0, L], { thick: 13, color: look.cream }); g.circle(c, 4.5 * s.lead, { fill: look.edge });
    }
  },
  notes: {
    answer: "The wind pushes high on the sail and leans the boat over. Then the low side of the wide hull sinks, and the water pushes it back up. The heavy lead in the keel swings out to the side and pulls the same way. The leaning sail also catches less wind. Where push and pull match, the boat settles.",
    meet: [["Round-bottomed toys", "A toy that always stands up again has a weight in its base. Push it over and the weight swings out to the side, the same way the lead does."], ["Small dinghies", "They have no lead, so a gust can lay them flat and they stay there. The sailors lean out over the side and are the weight themselves."], ["The Vasa", "The Swedish warship Vasa carried too much weight up high. On its first trip, in 1628, a gust leaned it over until water ran in at the gun ports. It sank after about 1,300 meters."], ["Lifeboats", "Many rescue boats are built to turn themselves upright even from upside down. The heavy engines sit low, and the closed cabin is full of air."]],
    number: ["90°", "The lean of a boat blown flat, with its mast on the water. Most sailboats with a heavy keel stand up again from there by themselves, as long as no water gets in."],
    wrong: ["A strong gust can blow a sailboat with a keel upside down.", "Wind alone can hardly do more than lay it flat, because a flat sail catches almost no wind. It usually takes a big breaking wave to roll it farther."],
    about: { name: "Ship stability", wiki: "https://en.wikipedia.org/wiki/Ship_stability" }, see: ["water/stability", "motion/center-of-mass", "mechanics/leverage", "flight/keel"],
  },
};
/** Around the top of the mast: outside the ring the wind's push at every angle, inside it the pull back, both to one scale. */
function dial(g, look, w, k, heel) {
  const R = 552, S = 112, at = (d, r) => w.p([-36, r * Math.sin(rad(d)), r * Math.cos(rad(d))]), n = 60, end = 90 * phase(k, 0, 1), ds = range(n + 1, (i) => (end * i) / n);
  g.poly([...ds.map((d) => at(d, R)), ...[...ds].reverse().map((d) => at(d, R + S * tip(d)))], { fill: look.stream, stroke: look.edge, width: 1.2 }).poly([...ds.map((d) => at(d, R)), ...[...ds].reverse().map((d) => at(d, R - S * back(d)))], { fill: look.dope, stroke: look.edge, width: 1.2 });
  g.line(ds.map((d) => at(d, R)), { stroke: look.edge, width: 2.2 });
  for (let d = 0; d <= end + 0.01; d += 10) g.line([at(d, R - 5), at(d, R + 5)], { stroke: look.edge, width: 1.4 });
  for (const d of [30, 60, 90]) if (d <= end + 0.01) g.label(`${d}°`, at(d, R + S * tip(d) + 30), { size: 14, bold: true, color: d === 90 ? look.cream : look.ink, alpha: phase(k, 0.6, 1) });
  const m = at(heel, R - S * back(heel) - 4), o = at(heel, R + S * tip(heel) + 4); g.line([m, o], { stroke: look.edge, width: 4, alpha: phase(k, 0.5, 1) }).line([m, o], { stroke: look.cream, width: 1.8, alpha: phase(k, 0.5, 1) });
}
/** The hull sawn across at its widest, seen from behind. The yellow slice went under when the boat leaned. The arrow is the water's extra push there, to the same scale as the lead's weight. */
function sawn(g, look, P, a, k) {
  const x = lerp(150, SAWN, k), i = clamp((x - HULL_X[WIDE]) / 30, 0, 3) * 0.8, j = Math.min(HULL_X.length - 2, WIDE + Math.floor(i)), F = frames[WIDE].map((p) => p), hull = F.filter(([, z]) => z <= 25.01), cos = Math.cos(a), sin = Math.sin(a), grow = lerp(HULL[j][0] / 48, 1, k), put = (L) => L.map(([y, z]) => P([x, y * grow, z])), up = ([y, z]) => z * cos - y * sin;
  const wet = keep(hull, (p) => -up(p)), low = keep(wet, ([, z]) => z), dry = keep(keep(hull, up), ([, z]) => -z), all = put(F);
  g.with({ alpha: Math.min(1, k * 16) }, () => { const wall = shade(look.cream, -0.02), wood = mix(look.wood, look.cream, 0.42);
  g.poly(all, { fill: wood }).hatch(all, { gap: 5, stroke: shade(look.wood, -0.1), width: 0.8, alpha: 0.4 });
  g.poly(put(wet), { fill: look.sea, alpha: 0.3 });
  if (low.length > 2) { const q = size(low), s = phase(k, 0.45, 0.8), c = q.at, L = (174 * q.area) / size(keep(hull, ([, z]) => -z)).area; g.with({ alpha: s }, () => { g.poly(put(low), { fill: look.dope, stroke: look.edge, width: 1.2 }); if (dry.length > 2) g.poly(put(dry), { fill: look.cream, alpha: 0.5 }).poly(put(dry), { stroke: look.edge, width: 1.2, dash: [5, 4] }); }); g.poly(all, { stroke: look.edge, thick: 5.4, join: "round" }).poly(all, { stroke: wall, thick: 3.2, join: "round" }); /* it comes up from below and stops at the skin of the hull */ const o = P([x, c[0] * grow, c[1]]), skinAt = Math.max(...wet.map((p) => P([x, p[0] * grow, p[1]])).filter((p) => Math.abs(p[0] - o[0]) < 9).map((p) => p[1])) + 3; push(g, look, [o[0], skinAt + L + 34 * (1 - phase(k, 0.5, 1))], [0, -L], { thick: 13, color: look.dope }); }
  });
}
/** The keel sawn open along its middle, from front to back: lead below, and the bolts that hold it. */
function cutOpen(g, look, P, k) {
  const X = lerp(-50, 66, k), side = (x, z) => P([x, 0, z]), H = hull(look, [[-46, 0.4, -98, -99], [-34, 7, -91, -107], [-6, 10.5, -88, -110], [30, 8, -90, -107], [62, 0.5, -98, -99]]), rows = range(41, (i) => H.at(i / 40)), lead = [...rows.map((r) => side(r[0], r[2])), ...[...rows].reverse().map((r) => side(r[0], r[3]))], fin = [side(-32, -20), side(47, -20), side(46, -90), side(-13, -90)], gray = mix(look.steel, look.haze, 0.62);
  g.with({ clip: [side(-90, 40), side(X, 40), side(X, -180), side(-90, -180)] }, () => {
    g.poly(fin, { fill: shade(look.dope, 0.2) }).hatch(fin, { gap: 4.6, stroke: look.wood, width: 0.8, alpha: 0.5 }); g.poly(fin, { stroke: look.edge, width: 1.1 });
    g.poly(lead, { fill: gray }).hatch(lead, { gap: 2.6, slope: -1, stroke: look.edge, width: 0.8, alpha: 0.4 }); g.poly(lead, { stroke: look.edge, width: 1.7 });
    for (const x of [2, 18, 34]) { const top = -20, a = side(x, top), b = side(x, -102); g.line([a, b], { stroke: look.edge, thick: 4.4, cap: "butt" }).line([a, b], { stroke: shade(look.steel, 0.35), thick: 3, cap: "butt" }); g.line(range(5, (i) => [side(x - 1.5, -94 - i * 1.8), side(x + 1.5, -93.2 - i * 1.8)]), { stroke: look.edge, width: 0.8 }); g.poly([side(x - 4.4, -99), side(x + 4.4, -99), side(x + 4.4, -103.6), side(x - 4.4, -103.6)], { fill: shade(look.steel, 0.1), stroke: look.edge, width: 1.1 }); }
  });
  if (k < 0.995) g.line([side(X, -20), side(X, -112)], { stroke: look.cream, width: 1.4, alpha: clamp((1 - k) * 8) });
}
