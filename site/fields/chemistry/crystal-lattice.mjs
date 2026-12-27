import { clamp, hash, lerp, part, phase, range, smooth, unit, rad } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { SALT as A, ball, sign } from "./parts.mjs";

// A block of salt, seven ions along each edge, its middle ion (a sodium) at 0,0,0. The grain of salt is the same block with its skin on.
// Ions are placed by x (right), y (away), z (up), each 0 to 6. The corner nearest to us is x 0, y 0, z 6.
const N = 7, H = 3 * A + 112, CUT = A / 2, MID = (CUT + H) / 2;
// the last 24 ions of the top layer, in the order they settle: first the end of the unfinished row, then row by row
const LAST = new Map([[2, 3], [1, 3], [0, 3], ...[2, 1, 0].flatMap((y) => range(N, (i) => [6 - i, y]))].map(([x, y], j) => [x + "," + y, j]));
const IONS = range(N ** 3, (i) => { const x = i % N, y = Math.floor(i / N) % N, z = Math.floor(i / N / N), v = [x - 3, y - 3, z - 3]; return { i, x, y, z, v, r: Math.hypot(...v), el: (x + y + z) % 2 ? "Na+" : "Cl-", last: z === 6 ? LAST.get(x + "," + y) : undefined, deep: x > 1 && y > 1 && z < 2 }; });
const HELD = ["2,3,5", "3,3,6", "2,4,6", "2,3,6", "4,1,5", "4,1,6"]; // the two newcomers and what they touch
/** How far the top slab must ride up when it has slid u ions along: hard balls of the true sizes, chloride over chloride being the worst. */
const ride = (u) => { const f = Math.abs(u - Math.round(u)), near = Math.round(u) % 2 ? 1 - f : f; return Math.max(A * Math.sqrt(1 - Math.min(1, near) ** 2), Math.sqrt(Math.max(0, 238 ** 2 - ((1 - near) * A) ** 2))) - A; };
/** The push between the two faces goes as -cos: it holds at 0 ions, lets go at a half, and is strongest the wrong way at 1. */
const shove = (u) => Math.max(0, -Math.cos(Math.PI * u));
/** Where the top slab is: x and z moved, tilt in radians. fall 0-1 takes it over the edge and down onto the floor. */
function slab(s) {
  const f = clamp(s.fall), over = 1.25 * A * 7.6 * smooth(part(f, 0, 0.75)) , drop = part(f, 0.66, 1) ** 2;
  return { x: s.slip * A + over, z: ride(s.slip) + 270 * s.push * shove(s.slip) * (1 - drop) - ride(s.slip) * drop + 150 * Math.sin(Math.PI * part(f, 0, 0.9)) * (1 - drop) - (CUT + H) * drop, tilt: rad(9) * Math.sin(Math.PI * part(f, 0.45, 1)) };
}
const moved = (T, [x, y, z]) => { const c = Math.cos(T.tilt), n = Math.sin(T.tilt); return [T.x + x * c + (z - MID) * n, y, MID + T.z - x * n + (z - MID) * c]; };
// the other grains: page x and y of the middle of the foot, half an edge, turn, how tall
const HEAP = [[-2500, 260, 430, 20, 1], [2700, -1000, 520, 58, 0.9], [2250, 1950, 400, 14, 1], [-1450, 1900, 310, 52, 1.1], [3750, 700, 350, 5, 1], [-3750, -250, 420, 47, 1], [4300, -2050, 480, 25, 1], [-3500, 1650, 380, 68, 0.75], [380, 2250, 190, 40, 1], [-700, 2700, 260, 22, 1], [3500, 2700, 330, 60, 1], [-4600, 600, 400, 12, 1], [1550, -1950, 330, 65, 1], [3050, -2750, 380, 36, 1], [-900, 1500, 90, 10, 1], [1500, 1500, 110, 58, 1], [-2050, 1250, 75, 40, 1], [1700, -1650, 120, 20, 1], [4900, 1700, 420, 40, 1], [900, 3350, 340, 8, 1], [-2300, 3000, 400, 38, 1]];

export default {
  ask: "Why is a grain of salt a cube?",
  opening: { yaw: 30, pitch: 30, open: 0, heap: 0, floor: 1, apart: 0, fill: 1, kink: 1, visit: 0, quiet: 0, signs: 0, slip: 0, push: 0, fall: 0, seam: 0 },
  frame: [-1000, -1100, 2250, 2250], tall: [-1000, -1250, 2050, 2500],
  title: { set: { open: 0.47 }, frame: [-920, -1060, 1880, 2250], tall: [-960, -1240, 1960, 2350], room: [0.505, 0.09, 0.965, 0.99], at: "bl" },
  beats: [
    { say: "Pour out some salt and look closely. The grains are small cubes. Nobody cut them. They grew that way in salty water.", at: "tl", set: { heap: 1 }, frame: [-3300, -2300, 6900, 4700], tall: [-2000, -2350, 4100, 5000] },
    { say: "Take the skin off. The grain is made of charged atoms, called ions. The small plum ones are sodium, with a plus charge. The large green ones are chloride, with a minus.", at: "l", set: { open: 1, floor: 0, signs: 1 }, frame: [-900, -640, 1300, 960], tall: [-640, -560, 900, 1020] },
    { say: "Plus pulls minus close, so one sodium holds six chlorides. They push each other away, and end up left and right, front and back, above and below. Every corner is square.", at: "r", set: { open: 1, floor: 0, signs: 1, apart: 1, fill: 0, kink: 0, yaw: 24, pitch: 24 }, frame: [-480, -480, 960, 960], tall: [-430, -520, 860, 1040] },
    { say: "Each chloride holds six sodiums the same way. The ions line up in straight rows, plus and minus in turn, in all three directions. That grid is a crystal lattice.", at: "l", set: { open: 1, floor: 0, fill: 0, kink: 0 }, frame: [-960, -1080, 2050, 2180], tall: [-890, -1100, 1780, 2200] },
    { say: "Alone on a flat face, a new ion touches one neighbor, and floats off again. At the end of an unfinished row it touches three. Count every pull and push in a large, dry crystal, and it sits about 13 times as tightly there.", at: "r", set: { open: 1, floor: 0, fill: 0, kink: 1, visit: 1, quiet: 1, pitch: 36 }, frame: [-560, -1010, 1430, 940], tall: [-620, -1020, 1330, 1150] },
    { say: "Row by row, every face fills in flat, and a cube grows.", size: "l", at: "tl", set: { open: 0.34, heap: 1 }, frame: [-2000, -1500, 4300, 3100], tall: [-1500, -1700, 3000, 3700] },
    { say: "A hard knock tries to shove the rows along by one ion. That would put plus over plus and minus over minus, and they would push each other apart.", at: "l", set: { open: 1, floor: 0, slip: 1, push: 0.12, signs: 1, seam: 1, yaw: 9, pitch: 8 }, frame: [-790, -500, 1250, 820], tall: [-560, -620, 1000, 1080] },
    { say: "The grain splits there instead, along a flat face, and both pieces have square corners. Growing or breaking, it keeps to its rows.", at: "tl", set: { open: 0.2, slip: 1, push: 0.12, fall: 1, heap: 1 }, frame: [-1500, -1250, 4200, 2900], tall: [-1150, -1500, 3500, 3700] },
  ],
  play: { say: "Slide the top half along by its corner. One ion over, it is pushed off. Find where it settles again.", at: "r", set: { open: 1, floor: 0, slip: 0.3, push: 1, fall: 0, heap: 0, signs: 1, seam: 1, yaw: 17, pitch: 14 }, frame: [-870, -1160, 2060, 1960], tall: [-800, -1190, 1950, 2080] },
  handles: [{ key: "slip", min: 0, max: 2, label: "How far the top half has slid, in ions", value: (s) => s.slip.toFixed(1) + " ions along, " + (shove(s.slip) > 0 ? "pushed off" : "held"), from: 9, at: (s, env) => { const T = slab(s), w = space(env.g ?? { look: env.look, px: 1 }, { yaw: s.yaw, pitch: s.pitch }); return w.p(moved(T, [3 * A + 60, -3 * A, 3 * A + 60])); } }],
  draw(g, s, env) {
    const { look } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), T = slab(s), gone = clamp(s.open) * 2.04, whole = clamp((Math.abs(T.x) + Math.abs(T.z)) / 60);
    const c = Math.cos(rad(s.yaw)), n = Math.sin(rad(s.yaw)), sp = Math.sin(rad(s.pitch)), cp = Math.cos(rad(s.pitch));
    // the other grains slide in from off the page. Their places are set for a turn and tilt of 30 degrees and turn with the view
    const heap = s.heap > 0.001 ? HEAP.map(([px, py, h, turn, tall], i) => { const q = phase(s.heap, 0.05 + 0.3 * hash(i, 4), 0.62 + 0.38 * hash(i, 4)), u = unit([px, py]), P = [px + u[0] * 6800 * (1 - q), py + u[1] * 6800 * (1 - q)], a = -(P[1] - H * 0.866) / 0.5; return { at: [P[0] * 0.866 + a * 0.5, -P[0] * 0.5 + a * 0.866], h, turn: rad(turn + 50 * (1 - q)), tall }; }) : [];
    const far = (G) => G.at[0] * n + G.at[1] * c, foot = (x, y, h, t) => range(4, (i) => { const a = t + Math.PI / 4 + (i * Math.PI) / 2; return [x + h * Math.SQRT2 * Math.cos(a), y + h * Math.SQRT2 * Math.sin(a), -H]; });
    for (const G of heap) cast(g, w, look, foot(...G.at, G.h, G.turn), 2 * G.h * G.tall, 1);
    if (s.floor > 0.01) { const low = part(s.fall, 0.7, 1); cast(g, w, look, foot(0, 0, H, 0), lerp(2 * H, H + CUT, smooth(clamp(s.fall))), s.floor); if (low > 0) cast(g, w, look, foot(T.x, 0, H, 0), H - CUT, s.floor * low); }
    heap.sort((a, b) => far(b) - far(a));
    for (const G of heap) if (far(G) > 0) grain(g, w, look, G);

    // it is dark inside, behind the ions that show where the skin is cut
    const dim = (1 - whole) * (1 - part(gone, 1, 1.1)), q = 2 * H * Math.min(gone, 0.985); if (gone > 0 && dim > 0) g.poly([[q - H, -H, H], [-H, q - H, H], [-H, -H, H - q]].map(w.p), { fill: mix(look.edge, look.shadow, 0.5), alpha: dim });
    const half = (top) => {
      if (gone > 0) for (const o of IONS) {
        if (o.z > 3 !== top || (o.deep && !s.apart) || (gone < 1 && (o.v[0] + o.v[1] - o.v[2] + 9) * A / (2 * H) - 0.62 > gone)) continue;
        const home = o.v.map((q) => q * A), at = top ? moved(T, home) : home; let p = w.p(at);
        if (s.apart > 0) { // everything but the seven in the middle flies off the page, the outside first, and comes back in the other order
          if (o.r <= 1) p = w.p(home.map((q) => q * (1 + 0.62 * phase(s.apart, 0.6, 1))));
          else { const st = (1 - o.r / 5.2) * 0.5, q = phase(s.apart, st, st + 0.5), u = Math.hypot(...p) > 60 ? unit(p) : [Math.cos(o.i), Math.sin(o.i)]; if (q >= 1) continue; p = [p[0] + u[0] * 3300 * q, p[1] + u[1] * 3300 * q]; }
        }
        if (o.last !== undefined) { // the unfinished layer: they come down from above, one after another
          const from = (o.last / 24) * 0.5, q = Math.max(part(s.fill, from, from + 0.2), o.last === 0 ? s.kink : 0), flat = o.x === 4 && o.y === 1 ? s.visit : 0; if (q <= 0 && !flat) continue;
          const up = (1 - smooth(q)) * lerp(2600, 235, smooth(flat)); p = [p[0] + (hash(o.i, 3) - 0.5) * 0.5 * up * (1 - flat), p[1] - up];
        }
        const key = o.x + "," + o.y + "," + o.z, pale = Math.max(HELD.includes(key) ? 0 : s.quiet, (o.z === 3 || o.z === 4) && s.seam ? 0 : s.seam * 0.85);
        w.paint(at, () => { ball(g, look, o.el, p, 1, { quiet: pale }); if (s.signs > 0.01) sign(g, look, p, o.el === "Na+" ? 26 : 38, o.el === "Na+" ? 1 : -1, { alpha: s.signs * (1 - 0.75 * pale), color: look.cream }); });
      }
      if (!top && s.apart > 0.6) for (const v of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (const k of [-1, 1]) { const r = A * (1 + 0.62 * phase(s.apart, 0.6, 1)); if (r - 186 > 2) w.line([v.map((q) => q * k * 60), v.map((q) => q * k * (r - 100))], { stroke: look.edge, thick: 11, cap: "butt", depth: w.depth(v.map((q) => q * k * 90)) }); }
      w.done(); skin(g, w, look, top, top ? (p) => moved(T, p) : (p) => p, gone, whole);
    };
    // the top half is painted after the bottom one until it is clear of its edge, and before it once it has gone past
    const past = T.x > 2 * H; if (past) half(true); half(false); if (!past) half(true);
    for (const G of heap) if (far(G) <= 0) grain(g, w, look, G);
    if (s.visit > 0.5 && s.fill < 0.05) { pathUp(g, look, w.p([A, -2 * A, 3 * A]), part(s.visit, 0.75, 1) * (1 - s.fill * 20)); }
  },
  notes: {
    answer: "Salt is made of ions, atoms with a charge. Each sodium holds six chlorides around it at right angles, and each chloride holds six sodiums, so they stack into a square grid. New ions stick best at the end of an unfinished row. Row after row fills up, every face stays flat, and the grain grows as a cube.",
    meet: [["Your salt shaker", "Put a pinch on dark paper and zoom in with a phone. Under the worn corners you will find cubes."], ["Flaky sea salt", "When salt grows fast on top of a pan of brine, the edges get ahead of the middle. The crystal turns into a hollow pyramid with square steps."], ["Merkers, Germany", "Miners more than 700 meters down broke into a cave lined with salt crystals. The largest are about a meter across, with the same square corners as the grains on your table."], ["X-rays, 1913", "Lawrence Bragg worked out the grid inside salt from the pattern X-rays make when they pass through it. It was one of the first crystals ever solved."]],
    number: ["1 million", "Ions along one edge of a grain of salt a third of a millimeter wide. The whole grain holds about a billion billion."],
    wrong: ["Salt is made of salt molecules, each one a sodium paired with a chlorine.", "There are no pairs in a crystal. Every sodium belongs equally to the six chlorides around it. NaCl only says that there are as many of one as of the other."],
    about: { name: "Crystal structure", wiki: "https://en.wikipedia.org/wiki/Crystal_structure" }, see: ["chemistry/ionic-bond", "chemistry/crystallization", "optics/diffraction", "mathematics/tessellation"],
  },
};
const salt = (look, k) => mix(mix(look.shadow, look.glass, 0.52), shade(mix(look.glass, look.cream, 0.6), 0.55), clamp(k));
/** Light from the upper left, toward us: how bright a face with this normal is, 0-1. */
const lit = (w, nor) => { const o = w.p([0, 0, 0]), q = w.p(nor), x = q[0] - o[0], up = o[1] - q[1], out = Math.sqrt(Math.max(0, 1 - x * x - up * up)); return 0.12 + 0.92 * Math.max(0, -0.42 * x + 0.66 * up + 0.5 * out); };
/** A shadow on the floor, thrown to the right by something h high standing on these four points. */
function cast(g, w, look, base, h, a) {
  const P = base.map(w.p), Q = P.map((p) => [p[0] + h * 0.62, p[1] + h * 0.1]), pts = [...P, ...Q].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const run = (L) => { const out = []; for (const p of L) { while (out.length > 1 && turn(out.at(-2), out.at(-1), p) <= 0) out.pop(); out.push(p); } return out.slice(0, -1); }, m = [P[0][0] + (P[2][0] - P[0][0]) / 2, 0], hull = [...run(pts), ...run([...pts].reverse())];
  g.poly(hull, { fill: g.linear([m[0], 0], [m[0] + h * 1.35, 0], [[0, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0.12)]]), alpha: a });
}
/** One face of a grain: frosted, with a bright worn edge just inside its outline. pts in space, nor its normal. */
function face(g, w, look, pts, nor, all = pts) {
  const P = pts.map(w.p), k = lit(w, nor), y = all.map((p) => w.p(p)[1]), lo = Math.min(...y), hi = Math.max(...y), f = g.linear([0, lo], [0, hi], [[0, salt(look, k + 0.07)], [1, salt(look, k - 0.13)]]);
  g.poly(P, { fill: f, stroke: f, width: 0.7 }); return P;
}
const inset = (P, k) => { const m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); return P.map((p) => [lerp(p[0], m[0], k), lerp(p[1], m[1], k)]); };
function grain(g, w, look, { at, h, turn, tall }) {
  const u = [Math.cos(turn), Math.sin(turn)], v = [-u[1], u[0]], P = (a, b, z) => [at[0] + (u[0] * a + v[0] * b) * h, at[1] + (u[1] * a + v[1] * b) * h, -H + z * 2 * h * tall], all = [];
  for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const nor = [u[0] * a + v[0] * b, u[1] * a + v[1] * b, 0]; if (!w.faces(nor)) continue; const e = [-b, a]; all.push(face(g, w, look, [P(a - e[0], b - e[1], 0), P(a + e[0], b + e[1], 0), P(a + e[0], b + e[1], 1), P(a - e[0], b - e[1], 1)], nor)); }
  const top = face(g, w, look, [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [0, 0, 1]); all.push(top);
  // square steps in the middle of a face, as real grains have where the edges grew faster
  if (h > 150) for (const k of [0.42, 0.58, 0.72]) { const q = inset(top, k); g.poly(q, { fill: salt(look, lit(w, [0, 0, 1]) - 0.16 * (k + 0.1)), stroke: salt(look, 0.12), width: 0.8 }).line([q[0], q[1], q[2]], { stroke: look.cream, width: 1 }); }
  for (const q of all) g.poly(inset(q, 0.055), { stroke: look.cream, width: 1, alpha: 0.85 }).poly(q, { stroke: look.edge, width: 1.1 });
}
/** The skin of the hero grain over one half (or over all of it while it is whole). gone 0-1 cuts it back from the near corner, 1-2 lifts what is left of each face off the page. apart 0-1 shows the line between the halves. */
const OFF = [[-1.05, -0.1, -0.4], [0.95, -1, -0.8], [0.25, 0.5, 1]];
function skin(g, w, look, top, put, peel, apart) {
  if (peel >= 2 || (!top && apart < 0.02)) return; const gone = Math.min(peel, 0.985), away = 3600 * clamp(peel - 1) ** 1.7, z0 = top && apart >= 0.02 ? CUT : -H, z1 = top ? H : CUT, far = ([x, y, z]) => (x + H + y + H + H - z) / (2 * H) - gone, all = [];
  const F = [[[-H, H, z0], [-H, -H, z0], [-H, -H, z1], [-H, H, z1], [-1, 0, 0]], [[-H, -H, z0], [H, -H, z0], [H, -H, z1], [-H, -H, z1], [0, -1, 0]], [[-H, -H, z1], [H, -H, z1], [H, H, z1], [-H, H, z1], [0, 0, 1]]];
  for (const [n, f] of F.entries()) {
    const to = (p) => put(p).map((v, j) => v + OFF[n][j] * away), nor = f[4], P = f.slice(0, 4), out = []; P.forEach((a, i) => { const b = P[(i + 1) % 4], fa = far(a), fb = far(b); if (fa >= 0) out.push(a); if (fa >= 0 !== fb >= 0) { const t = fa / (fa - fb); out.push(Object.assign(a.map((q, j) => lerp(q, b[j], t)), { cut: true })); } });
    if (out.length > 2) all.push({ out, P: face(g, w, look, out.map(to), nor, nor[2] ? undefined : [-H, H].flatMap((z) => P.map(([x, y]) => to([x, y, z])))) });
  }
  for (const { out, P } of all) out.forEach((a, i) => {
    const j = (i + 1) % out.length, b = out[j], rim = a.cut && b.cut && Math.abs(far(a)) < 1e-6 && Math.abs(far(b)) < 1e-6, joint = !rim && Math.abs(a[2] - CUT) < 1 && Math.abs(b[2] - CUT) < 1;
    const m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]), L = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) || 1, d = [-(P[j][1] - P[i][1]) / L, (P[j][0] - P[i][0]) / L], sg = Math.sign((m[0] - P[i][0]) * d[0] + (m[1] - P[i][1]) * d[1]) || 1, t = rim ? 13 : 19, move = (p) => [p[0] + d[0] * sg * t, p[1] + d[1] * sg * t];
    g.with({ clip: P }, () => { g.line([move(P[i]), move(P[j])], { stroke: look.cream, thick: rim ? 22 : 7, alpha: joint ? apart : 0.95, cap: "round" }); if (rim) g.line([[P[i][0] + d[0] * sg * 25, P[i][1] + d[1] * sg * 25], [P[j][0] + d[0] * sg * 25, P[j][1] + d[1] * sg * 25]], { stroke: salt(look, 0.1), width: 0.9 }); }).line([P[i], P[j]], { stroke: look.edge, width: rim ? 1.5 : 1.3, alpha: joint ? apart : 1, cap: "round" });
  });
}
/** The way the lone ion came and will leave: dots up from the one neighbor it touched, past where it is now, and away. */
function pathUp(g, look, f, a) { g.line([[[f[0], f[1] + 58], [f[0], f[1] - 150]], range(20, (i) => [f[0] + 26 * Math.sin(i * 0.33), f[1] - 330 - i * 26])], { stroke: look.ink, thick: 7, dash: [0.1, 24], cap: "round", alpha: a * 0.7 }); }
