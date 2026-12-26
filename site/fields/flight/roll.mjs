import { space } from "../../engine/solid.mjs";
import { clamp, lerp, mod, part, phase, range, rad, deg } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { airplane, cloud, cutAt, even, flow, HOT, lay, liftAt, mixed, near, pose, push, SIZE, slice, stream } from "./parts.mjs";

// The airplane stays at the origin and the eye walks around it. Behind it hangs a ribbon as wide as the wings: every place the wings have been.
const ASKEW = 5;           // the wings meet the air at 5 degrees
const U = 0.71, OUT = SIZE.plane.wing.y0 + U * SIZE.plane.wing.span; // the middle of an aileron, and how far that is from the body
const FULL = 230, MOST = 18; // degrees rolled over the ribbon's length with the ailerons all the way over, and that angle of the ailerons
const PUSH = 62;           // units of arrow for each unit of lift coefficient
const SLOW = 392 / 940 ** 2; // gravity over speed squared, at 23.5 meters a second (85 km/h). Sets how tight a leaning airplane turns
const LONG = 9000, N = 180, kept = new Map(), keep = (k, make) => { if (!kept.has(k)) { if (kept.size > 90) kept.clear(); kept.set(k, make()); } return kept.get(k); };

const CHORD = lerp(SIZE.plane.wing.root, SIZE.plane.wing.tip, U), STEPS = [-14, -7, 0, 7, 14];
const wingAir = (flap) => flow({ chord: CHORD, alpha: ASKEW, flap });
const piece = (flap) => { const k = clamp((flap + 14) / 7, 0, 3.999), i = Math.floor(k), at = (j) => keep("air" + j, () => even(wingAir(STEPS[j]).bands({ x0: -420, x1: 560, w: 7 }), N)); return mixed(at(i), at(i + 1), k - i); };

/** Air comes in and leaves like brush strokes: one stripe after another. k runs from 0 (not here yet) over 1 (all of it) to 2 (gone). */
const strokes = (piece, k) => piece.map((s, i) => { const late = [0.2, 0.06, 0, 0.12, 0.05, 0.16][i], a = Math.min(N - 1, Math.floor(clamp(phase(k - 1, 0, 0.6) * 1.2 - late) * N)), b = Math.max(a + 1, Math.ceil(clamp(phase(k, 0.3, 1) * 1.2 - late) * N)), c = (L) => L.slice(a, b + 1); return { a: c(s.a), b: c(s.b), c: c(s.c), T: c(s.T) }; });

// The pilot tries the stick: all the way over, hold, and all the way back. The left aileron goes down first
const swing = (t) => -17 * Math.sin((Math.PI / 2) * clamp(1.7 * Math.cos(t * 1.7), -1, 1));
const ailerons = (s, t) => lerp(s.ail + s.wag * swing(t), -MOST * clamp(s.roll / FULL, -1, 1), s.free);
const craft = (s, t) => ({ roll: s.roll, pitch: ASKEW * (1 - 0.6 * s.free), aileron: ailerons(s, t), cut: s.cut, blur: 1, prop: t * 230, gear: false });
const eye = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.tip });

/** How far over the wings were `d` units back, as a share of now. The roll starts gently, goes steadily, and (if it has been stopped) ends gently. */
const share = (s, d) => { const y = 1 - clamp((d - s.hold) / s.wind), a = 0.2, b = 0.2 * clamp(s.hold / 1200), c = 1 - a / 2 - b / 2; return y < a ? (y * y) / (2 * a) / c : b && y > 1 - b ? 1 - ((1 - y) ** 2) / (2 * b) / c : (y - a / 2) / c; };
/** The ribbon behind the wings, as cross strips: seven points each, from the left tip to the right one. */
function track(s, n) {
  const L = LONG * s.trail, dd = L / n, out = []; let x = 0, y = 0, h = 0;
  for (let i = 0; i <= n; i++) {
    const d = i * dd, f = rad(s.roll * share(s, d)), c = Math.cos(f), q = Math.sin(f), R = [Math.sin(h), Math.cos(h)];
    out.push({ d, up: [R[0] * q, R[1] * q, c], row: range(7, (j) => { const b = -199 + (j * 398) / 6, z = -13 + 0.087 * Math.max(0, Math.abs(b) - 18), k = b * c + z * q; return [x + 26 * Math.cos(h) + R[0] * k, y - 26 * Math.sin(h) + R[1] * k, -b * q + z * c]; }) });
    h -= SLOW * Math.tan(clamp(f, -1, 1)) * dd * s.coord; x += Math.cos(h) * dd; y -= Math.sin(h) * dd;
  }
  return out;
}
function ribbon(g, w, look, s, t) {
  if (s.trail < 0.004) return;
  const n = Math.round(lerp(30, 170, clamp(s.trail))), T = track(s, n), P = T.map((r) => r.row.map(w.p)), e = w.eye, far = (i) => { const p = T[i].row[3]; return p[0] * e[0] + p[1] * e[1] + p[2] * e[2]; };
  const late = [], base = range(6, (i) => (i === HOT ? look.stream : [look.haze, look.cream][i % 2])), gap = 330, long = 130, run = t * 420;
  for (const i of range(n, (i) => i).sort((a, b) => far(a) - far(b))) {
    const A = P[i], B = P[i + 1], up = T[i].up, face = up[0] * e[0] + up[1] * e[1] + up[2] * e[2], dull = 0.62 * phase(Math.abs(face), 0, 0.3), no = face > 0 ? up : up.map((v) => -v), d0 = T[i].d, d1 = T[i + 1].d;
    const lines = [], hot = [];
    for (let j = 0; j < 6; j++) {
      const c = mix(base[j], w.tone(no, base[j], 0), dull); g.poly([A[j], A[j + 1], B[j + 1], B[j]], { fill: c, stroke: c, width: 0.9 });
      const k = mod(d0 - run - j * 57, gap), ma = (A[j][0] + A[j + 1][0]) / 2, mb = (A[j][1] + A[j + 1][1]) / 2, na = (B[j][0] + B[j + 1][0]) / 2, nb = (B[j][1] + B[j + 1][1]) / 2, w0 = d1 - d0;
      for (const o of [0, gap]) { const u0 = clamp((o - k) / w0), u1 = clamp((o + long - k) / w0); if (u1 > u0) (j === HOT ? hot : lines).push([[lerp(ma, na, u0), lerp(mb, nb, u0)], [lerp(ma, na, u1), lerp(mb, nb, u1)]]); }
    }
    // lines and puffs wait until the next few strips are down, so no strip paints over half of one
    late.push(() => {
      g.line(range(7, (j) => [A[j], B[j]]), { stroke: look.edge, width: 0.7, alpha: 0.4, cap: "butt" }).line([[A[0], B[0]], [A[6], B[6]]], { stroke: look.edge, width: 1.2 });
      if (lines.length) g.line(lines, { stroke: mix(look.haze, look.steel, 0.42), thick: 5 }); if (hot.length) g.line(hot, { stroke: look.cream, thick: 6 });
    });
    if (late.length > 4) late.shift()();
  }
  for (const go of late) go();
  g.line(P[n], { stroke: look.edge, width: 1.2 });
}

export default {
  ask: "How does an airplane lean with nothing to lean on?",
  live: true, still: 0.55,
  opening: { yaw: 84, tip: 14, roll: 0, ail: 0, wag: 0, free: 0, cut: 1, air: 0, far: 0, lift: 0, one: 0, side: 0, trail: 0, hold: 0, wind: 9000, coord: 0 },
  frame: [-225, -150, 450, 240], tall: [-206, -230, 412, 400],
  title: { set: { yaw: 70, tip: 14, roll: 388, free: 1, trail: 1 }, frame: [-440, -455, 1010, 640], tall: [-225, -600, 470, 1010], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "The air pushes up on both wings. The two pushes match, so the airplane flies level.", set: { lift: 1 }, frame: [-214, -132, 428, 206], tall: [-206, -230, 412, 400] },
    { say: "At the back of each wing, near the tip, is a flap on a hinge. It is called an aileron. When one swings down, the one on the other wing swings up.", set: { yaw: -36, tip: 11, wag: 1 }, frame: [-128, -74, 268, 128], tall: [-124, -150, 262, 300], at: "bl" },
    { say: "Lower the aileron and that wing throws more air down. The air pushes it up harder.", set: { yaw: -9, tip: 13, cut: U, air: 1, ail: -11, lift: 1, one: 1 }, frame: [-125, -68, 225, 138], tall: [-85, -90, 150, 190], at: "bl" },
    { say: "On the far wing the aileron went up. The air there is turned much less, so that wing gets a weaker push.", set: { yaw: -20, tip: 34, cut: U, air: 1, far: 1, ail: -11, lift: 1 }, frame: [-270, -160, 560, 320], tall: [-160, -200, 330, 400], at: "tr" },
    { say: "A strong push on one wing and a weak one on the other. The airplane tips toward the weak side.", set: { roll: 34, ail: -11, lift: 1, air: 2, far: 2 }, frame: [-225, -175, 450, 290], tall: [-190, -250, 380, 440], at: "tl" },
    { say: "Level the ailerons, and the airplane stays leaned over.", size: "l", set: { yaw: 82, tip: 27, roll: 40, trail: 1, hold: 420, wind: 1000, coord: 0.4, air: 2, far: 2 }, frame: [-430, -560, 1080, 740], tall: [-215, -640, 470, 860], at: "r", room: [0, 0, 0.86, 1] },
    { say: "Now the push on the wings leans too. Part of it points sideways, and that part pulls the airplane off its straight path.", set: { yaw: 90, tip: 5, roll: 40, lift: 1, side: 1, air: 2, far: 2 }, frame: [-250, -180, 500, 320], tall: [-200, -240, 400, 420], at: "bl" },
    { say: "What the airplane leans on is air. One wing throws more of it down and is pushed up harder. Then the tilted push carries the airplane around the turn.", set: { yaw: 66, tip: 52, roll: 56, trail: 0.42, hold: 8000, coord: 1, air: 2, far: 2 }, frame: [-640, -840, 940, 960], tall: [-470, -930, 640, 1080], at: "l", room: [0.2, 0, 1, 1] },
  ],
  play: { say: "Take a wingtip and roll the airplane until it flies upside down. The ribbon shows where its wings have been.", at: "br", set: { yaw: 70, tip: 15, roll: -212, free: 1, trail: 1, hold: 0, wind: 4000, coord: 0, lift: 0, side: 0, ail: 0, air: 2, far: 2 }, frame: [-300, -400, 960, 640], tall: [-205, -560, 500, 780] },
  handles: [{ key: "roll", min: -FULL, max: FULL, label: "How far the airplane has rolled, in degrees", from: 9,
    value: (s) => { const r = Math.round(Math.abs(s.roll)), side = s.roll > 0 ? "right" : "left"; return r < 3 ? "The wings are level" : `Rolled ${r} degrees to the airplane's ${side}${r > 150 && r < 210 ? ", upside down" : ""}`; },
    at: (s) => { const w = eye(s); return w.p(pose(w, craft(s, 0)).pt([-2, 198, 4])); },
    drag: (p, s) => { const w = eye(s), y = w.p([0, 1, 0]), z = w.p([0, 0, 1]), D = y[0] * z[1] - y[1] * z[0], a = (p[0] * z[1] - p[1] * z[0]) / D, b = (y[0] * p[1] - y[1] * p[0]) / D, f = deg(Math.atan2(-b, a)); return clamp(f + 360 * Math.round((s.roll - f) / 360), -FULL, FULL); } }],
  draw(g, s, env) {
    const { look, t = 0 } = env, w = eye(s, g), st = craft(s, t), Q = pose(w, st), ail = st.aileron;
    for (const [x, y, k, seed] of env.tall ? [[-110, 150, 150, 2], [130, -190, 170, 4], [520, -420, 260, 1]] : [[-620, -40, 210, 2], [400, 90, 230, 4], [-480, 166, 130, 1], [-760, -330, 200, 7]]) { const X = x + (84 - s.yaw) * 12 + 8 * Math.sin(t * 0.1 + seed), Y = y - Math.max(0, s.tip - 18) * 90; if (near(env, X - k, Y - k, X + k, Y + k)) cloud(g, look, [X, Y], k, { seed }); }
    ribbon(g, w, look, s, t);
    // cut the page along a line through the wing at y, and keep the side that point `to` is on
    const isWing = (k) => k === "wing", side = (y, to) => { const a = w.p(Q.pt([0, y, -13])), b = w.p(Q.pt([10, y, -13])), c = w.p(Q.pt(to)), n = [-(b[1] - a[1]), b[0] - a[0]], k = 600, d = (c[0] - a[0]) * n[0] + (c[1] - a[1]) * n[1] < 0 ? -k : k, v = [(b[0] - a[0]) * k, (b[1] - a[1]) * k]; return [[a[0] - v[0], a[1] - v[1]], [a[0] + v[0], a[1] + v[1]], [a[0] + v[0] + n[0] * d, a[1] + v[1] + n[1] * d], [a[0] - v[0] + n[0] * d, a[1] - v[1] + n[1] * d]]; };
    const here = cutAt(Q, U), there = Q.pt([SIZE.plane.wing.x + 12 * U + 0.3 * CHORD, OUT, SIZE.plane.wing.z + 0.087 * U * 180 + 0.02 * CHORD]), look6 = { t, weight: 0.55, gap: 60, long: 24, speed: 110 };
    const blow = (at, flap, k) => { if (k > 0.3 && k < 1.6) stream(g, look, lay(strokes(piece(flap), k), ([x, y]) => w.p([at[0] + x, at[1], at[2] - y])), look6); };
    const part1 = (only, clip) => { const go = () => { airplane(w, look, { ...st, only }); w.done(); }; clip ? g.with({ clip }, go) : go(); };
    if ((s.yaw < 48 || (s.far > 0.3 && s.far < 1.6 && s.yaw < 60)) && s.trail < 0.01) { // seen from its left: far wing, the air through it, the near part of that wing, the body, the near wing
      part1(isWing); if (s.far > 0.3 && s.far < 1.6) { blow(there, ail, s.far); part1(isWing, side(OUT, [0, 0, -13])); }
      part1((k) => !isWing(k)); part1(isWing, side(-22, [0, -190, 3]));
    } else { airplane(w, look, st); w.done(); }
    blow(here.at, -ail, s.air);
    if (s.cut < 0.985) { const f = wingAir(-ail), k = part(s.cut, 0.985, 0.9); w.decal(cutAt(Q, s.cut).at, [1, 0, 0], [0, 0, -1], (G) => (G ?? g).with({ alpha: k, scale: cutAt(Q, s.cut).chord / CHORD }, () => slice(G ?? g, look, f))); w.done(); }
    if (s.lift > 0.01) {
      const more = lerp(1, 1 / Math.cos(rad(clamp(s.roll, -60, 60))), s.side), up = Q.dir([0, 0, 1]);
      const arrow = (at, v, o) => { const a = w.p(at), b = w.p([at[0] + v[0], at[1] + v[1], at[2] + v[2]]); push(g, look, a, [b[0] - a[0], b[1] - a[1]], o); };
      for (const [side, flap] of [[1, ail], [-1, -ail]]) { const L = PUSH * phase(s.lift - s.trail, 0.3, 1) * (side > 0 ? 1 - s.one : 1) * (liftAt(ASKEW) + 0.055 * flap) * more, at = Q.pt([-2, side * OUT, 6]); arrow(side < 0 && s.cut < 0.99 ? here.at : at, up.map((v) => v * L), { thick: lerp(13, 7.5, s.one) }); }
      const S = 2 * PUSH * liftAt(ASKEW) * more * Math.sin(rad(s.roll)) * s.side; if (s.side > 0.01) arrow([-120, 0, 0], [0, S, 0], { thick: 15, color: look.cream });
    }
  },
  notes: {
    answer: "An airplane leans by making its two wings push differently. Flaps called ailerons swing in opposite directions near the wingtips. The wing with its aileron down throws more air downward and is pushed up harder, so the airplane rolls. Once it leans, part of the wings' push points sideways, and that carries it around the turn.",
    meet: [
      ["A window seat over the wing", "Watch the back edge near the tip as the airplane lines up to land. The aileron twitches up and down all the way, and the one on the other wing does the opposite."],
      ["Big jets", "Many of them lock the ailerons near the tips when they fly fast, and roll with a smaller pair closer to the body."],
      ["The first airplane", "The Wright brothers had no ailerons in 1903. Cables twisted the whole wing, a little up on one side and a little down on the other."],
      ["The name", "Aileron is French for little wing."],
    ],
    number: ["60°", "Lean this far in a level turn and the wings must push twice as hard as in straight flight. Everyone on board feels twice as heavy."],
    wrong: ["The rudder steers an airplane around a turn, as it does a boat.", "The lean does the turning. The rudder only keeps the nose pointed along the path."],
    about: { name: "Aileron", wiki: "https://en.wikipedia.org/wiki/Aileron" }, see: ["flight/pitch", "flight/yaw", "motion/centripetal-force"],
  },
};
