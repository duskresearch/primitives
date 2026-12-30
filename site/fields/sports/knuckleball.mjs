// One pitch, watched by a camera that swings from straight overhead down to where the batter stands.
// The ball turns so slowly that its stitches push it one way, then the other, and the path is those pushes added up twice.
import { TAU, clamp, hash, lerp, phase, range, rad, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { airLines, athlete, ball, body, push } from "./parts.mjs";

// ---- The pitch, in centimeters. x runs from the hand to the front of home plate, y to the pitcher's left, z up. `u` is the share of the trip done.
const L = 1633, R = 3.7, AREA = 474; // AREA: air density x size x distance squared / (2 x mass), in cm. Times a coefficient, it is how far the air would carry the ball
const SIDE = 0.25 * AREA; // The sideways push goes round four times a turn, up to a coefficient of 0.25 (Nelson and Strauss 2020, from wind tunnel tests by Morrissey and by Watts and Sawyer)
const BIG = 12; // from above, the ball and its drift are drawn this many times too big
const pushAt = (p, u) => Math.sin(rad(p.sit * 4) + 8 * Math.PI * p.turns * u);
const sideways = (p, u) => {
  const N = 8 * Math.PI * p.turns, a = rad(p.sit * 4), S = (R * TAU * p.turns) / L, lift = S < 0.1 ? 1.5 * S : 0.09 + 0.6 * S; // the second part is the Magnus push of a ball that really spins
  return (SIDE / (N * N)) * (N * u * Math.cos(a) + Math.sin(a) - Math.sin(N * u + a)) + (lift * AREA * u * u) / 2;
};
const height = (u) => 190 + 55 * u - 165 * u * u; // gravity, over 0.58 seconds
const facing = (p, u) => rad(p.sit - 45) + TAU * p.turns * u; // where a seam stands, turning from the front of the ball toward +y. Near 68 degrees it stirs that side
const FLIGHT = { sit: 17, turns: 0.25 };

// ---- The camera. v = 0 is overhead, v = 1 is the batter's eye. On a phone the pitch runs down the screen.
const EYE = [L + 85, -12, 88], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function camera(v, tall) {
  const k = smooth(clamp(v / 0.9)), el = rad(90 * (1 - k)), az = tall ? 0 : rad(-90 * (1 - k)), d = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)], right = [-Math.sin(az), Math.cos(az), 0], up = cross(d, right);
  const T = [lerp(820, 0, v), lerp(0, EYE[1], v), lerp(110, EYE[2], v)], D = 9000 * (EYE[0] / 9000) ** v, f = 9000 * (2527 / 9000) ** v, big = BIG ** (1 - v);
  const deep = (p) => D - dot([p[0] - T[0], p[1] - T[1], p[2] - T[2]], d), P = (p) => { const q = [p[0] - T[0], p[1] - T[1], p[2] - T[2]], z = Math.max(4, D - dot(q, d)); return [(f * dot(q, right)) / z, (-f * dot(q, up)) / z]; };
  const flat = (pts) => { const out = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], a = deep(p) - 40, b = deep(q) - 40; if (a > 0) out.push(P(p)); if (a > 0 !== b > 0) { const t = a / (a - b); out.push(P([lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)])); } }); return out; }; // a shape on the ground, cut off where it passes the camera
  return { v, el, P, flat, big, size: (p) => f / Math.max(4, deep(p)), turn: (a) => { const c = Math.cos(a), s = Math.sin(a); return [right, up, d].map((m) => [m[0] * c + m[1] * s, -m[0] * s + m[1] * c, m[2]]); } };
}
const thrown = (env, u) => { const t = env?.since?.throw ?? Infinity; return t < 2.9 ? t / 2.9 : u; }; // how far a ball in slow motion has come
const spot = (cam, p, u) => [L * u, sideways(p, u) * cam.big, height(u)];

// ---- The field: mound, home plate, base paths, and the wall far behind
const disk = (x, r, z = 0, n = 72) => range(n, (i) => [x + r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU), z]);
const APEX = 1676, BASE = 2743, DIAG = BASE * Math.SQRT2, ARC = range(41, (i) => { const a = Math.PI + lerp(-1.32, 1.32, i / 40); return [-168 + 2896 * Math.cos(a), 2896 * Math.sin(a), 0]; });
function field(g, look, cam) {
  const dirt = shade(mix(mix(look.clay, look.ash, 0.45), look.ground, 0.36), -0.24), F = (pts, o) => { const q = cam.flat(pts); if (q.length > 2) g.poly(q, o); };
  const stripes = () => range(60, (i) => i - 30).filter((i) => i % 2 === 0).forEach((i) => F([[-11000, i * 150, 0], [2600, i * 150, 0], [2600, (i + 1) * 150, 0], [-11000, (i + 1) * 150, 0]], { fill: look.turf }));
  stripes(); F([[APEX, 0, 0], ...ARC.slice().reverse()], { fill: dirt });
  const grass = [[APEX - 130, 0, 0], [APEX - DIAG / 2, DIAG / 2 - 130, 0], [APEX - DIAG + 130, 0, 0], [APEX - DIAG / 2, -DIAG / 2 + 130, 0]], q = cam.flat(grass);
  if (q.length > 2) { g.poly(q, { fill: look.ground }); g.with({ clip: q }, stripes); }
  F(disk(APEX - 22, 396), { fill: dirt }); for (const s of [1, -1]) F([[APEX, 0, 0], [APEX - 9000, s * 9000, 0], [APEX - 9014, s * 9000, 0], [APEX - 14, 0, 0]], { fill: look.chalk });
  range(28, (i) => { const k = i / 27; F(disk(-122 - k * 42, 274 - k * 204, 25 * smooth(k * 0.85 + 0.0) / smooth(0.85)), { fill: shade(dirt, k * 0.11) }); });
  F([[-168, -30.5, 25], [-168, 30.5, 25], [-183, 30.5, 25], [-183, -30.5, 25]], { fill: look.chalk, alpha: phase(cam.v, 0.12, 0.42) }); // the plate he pushes off, gone while his giant hand lies over it
  F([[APEX, 0, 0], [APEX - 21.6, 21.6, 0], [APEX - 43, 21.6, 0], [APEX - 43, -21.6, 0], [APEX - 21.6, -21.6, 0]], { fill: look.chalk });
  for (const s of [1, -1]) { const y0 = s * 37, y1 = s * 159, a = APEX - 113, b = APEX + 70, t = 8; for (const [p, r] of [[[a, y0], [b, y0 + s * t]], [[a, y1 - s * t], [b, y1]], [[a, y0], [a + t, y1]], [[b - t, y0], [b, y1]]]) F([[p[0], p[1], 0], [r[0], p[1], 0], [r[0], r[1], 0], [p[0], r[1], 0]], { fill: look.chalk, alpha: 0.9 }); }
  if (cam.v > 0.3) { // the outfield wall, and the dark above it
    const W = 26000, X = -10200, wall = (z0, z1, fill) => F([[X, -W, z0], [X, W, z0], [X, W, z1], [X, -W, z1]], { fill }); wall(0, 90000, shade(look.ground, -0.42)); lights(g, look, cam); wall(0, 330, look.coal); wall(330, 352, mix(look.ash, look.ground, 0.35));
  }
}

/** Two banks of stadium lights, far behind the wall. */
function lights(g, look, cam) {
  const a = phase(cam.v, 0.6, 0.95); if (a < 0.01) return; const lamp = mix(look.ash, look.chalk, 0.75);
  g.with({ alpha: a }, () => { for (const [x, y, z] of [[-24000, -2850, 2500], [-31000, 8300, 2950]]) {
    const p = (dy, dz) => cam.P([x, y + dy, z + dz]), k = cam.size([x, y, z]); g.glow(p(0, 0), 1500 * k, lamp, 0.34).line([p(0, -260), p(0, -z)], { stroke: shade(look.coal, 0.12), thick: 70 * k });
    g.poly([p(-470, -290), p(470, -290), p(470, 290), p(-470, 290)], { fill: look.coal, stroke: look.edge, width: 1 }); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) g.circle(p(-390 + i * 156, -205 + j * 137), 56 * k, { fill: lamp });
  } });
}

// ---- The hand, seen from above, in ball radii. Forward is x, the thumb side is y.
const SKELETON = { thumb: [[-3.9, 0.7], [-2.35, 1.5], [-0.95, 1.4], [-0.12, 0.93]], index: [[-3.1, 0.62], [-1.62, 0.74], [-0.78, 0.5], [-0.3, 0.32]], middle: [[-3.2, -0.1], [-1.6, -0.12], [-0.72, -0.17], [-0.22, -0.2]], ring: [[-3.05, -0.8], [-1.62, -1.02], [-0.85, -1.02], [-0.32, -0.86]], little: [[-2.85, -1.4], [-1.85, -1.72], [-1.3, -1.72], [-0.92, -1.5]] };
function hand(g, look, at, e1, e2, r, open, part) {
  const M = ([x, y]) => [at[0] + r * (x * e1[0] + y * e2[0]), at[1] + r * (x * e1[1] + y * e2[1])], skin = look.skin, lit = Math.sign(-e2[1] - e2[0] * -1 || 1);
  const finger = (key, w) => {
    const J = SKELETON[key].map(([x, y], i) => [x + open * [0, 0.22, 0.7, 1.15][i], y * (1 + open * [0, 0.05, 0.14, 0.26][i])]), c = through(J, 34), n = c.length;
    const side = (s, k) => c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = i / (n - 1), swell = w * (1 - 0.2 * f + 0.07 * Math.exp(-(((f - 0.42) / 0.09) ** 2)) + 0.05 * Math.exp(-(((f - 0.74) / 0.07) ** 2))) * k; return [p[0] - ((b[1] - a[1]) / d) * swell * s, p[1] + ((b[0] - a[0]) / d) * swell * s]; });
    const a = side(1, 1), b = side(-1, 1), tip = c[n - 1], q = c[n - 3], t = Math.atan2(tip[1] - q[1], tip[0] - q[0]), wt = w * 0.8, cap = range(9, (i) => { const k = t + Math.PI / 2 - ((i + 1) / 10) * Math.PI; return [tip[0] + wt * Math.cos(k), tip[1] + wt * Math.sin(k)]; }), rim = [...a, ...cap, ...b.reverse()].map(M);
    g.poly(rim.map(([x, y]) => [x + r * 0.09, y + r * 0.12]), { fill: look.shadow, alpha: 0.3 }).poly(rim, { fill: skin });
    g.with({ clip: rim }, () => { g.line(side(-lit, 0.72).map(M), { stroke: shade(skin, -0.24), thick: r * w * 0.75, alpha: 0.75 }).line(side(lit, 0.5).map(M), { stroke: shade(skin, 0.2), thick: r * w * 0.42, alpha: 0.7 }); for (const f of [0.4, 0.44, 0.73, 0.765]) { const i = Math.round(f * (n - 1)), l = side(1, 0.62)[i], m = side(-1, 0.62)[i], d = [c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]], h = Math.hypot(...d) || 1; g.line(through([l, [c[i][0] + (d[0] / h) * 0.05, c[i][1] + (d[1] / h) * 0.05], m], 10).map(M), { stroke: shade(skin, -0.42), thick: r * 0.022, alpha: 0.8 }); } });
    g.poly(rim, { stroke: look.edge, width: 1.5 });
    if (key !== "thumb") { const N = (u, s) => M([tip[0] + Math.cos(t) * u * w - Math.sin(t) * s * w, tip[1] + Math.sin(t) * u * w + Math.cos(t) * s * w]); g.poly(through([[-0.62, -0.5], [-0.75, 0], [-0.62, 0.5], [0.3, 0.55], [0.78, 0.28], [0.86, 0], [0.78, -0.28], [0.3, -0.55]].map((p) => N(...p)), 40, true), { fill: mix(skin, look.chalk, 0.52), stroke: shade(skin, -0.45), width: 1 }).line(through([[0.45, -0.52], [0.8, -0.27], [0.88, 0], [0.8, 0.27], [0.45, 0.52]].map((p) => N(...p)), 14), { stroke: look.chalk, thick: r * 0.035 }); }
  };
  if (part === "under") return finger("thumb", 0.31);
  const back = through([[-6.4, 0.86], [-5.2, 0.86], [-4.2, 1.2], [-3.25, 1.2], [-2.75, 0.75], [-2.72, -0.1], [-2.65, -0.9], [-2.62, -1.5], [-3.1, -1.75], [-4.3, -1.3], [-5.3, -0.92], [-6.4, -0.9]], 90, true).map(M);
  finger("little", 0.23); finger("ring", 0.26);
  finger("index", 0.27); finger("middle", 0.28);
  g.poly(back, { fill: skin }); g.with({ clip: back }, () => { g.line([[-6.4, -1.0], [-4.4, -1.35], [-2.9, -1.85]].map((p) => M([p[0], p[1] * 1])), { stroke: shade(skin, -0.24), thick: r * 0.6, alpha: 0.6 }); for (const y of [0.58, -0.1, -0.76, -1.3]) g.line([[-3.0, y], [-3.7, y * 0.86], [-4.6, y * 0.6]].map(M), { stroke: shade(skin, 0.17), thick: r * 0.1, alpha: 0.55 }).circle(M([-2.98, y]), r * 0.36, { fill: g.radial(M([-3.02, y + 0.05]), r * 0.36, [[0, alpha(shade(skin, 0.18), 0.8)], [0.55, alpha(shade(skin, 0.18), 0.55)], [1, alpha(shade(skin, 0.18), 0)]]) }); });
  g.line([[[-2.71, 0.39], [-2.68, 0.28], [-2.715, 0.165]], [[-2.7, -0.385], [-2.66, -0.49], [-2.68, -0.6]], [[-2.63, -1.145], [-2.59, -1.2], [-2.6, -1.25]]].map((q) => through(q, 10).map(M)), { stroke: look.edge, width: 1.5, cap: "round" }); // the skin between the fingers
  g.line(through([[-6.4, 0.86], [-5.2, 0.86], [-4.2, 1.2], [-3.4, 1.24], [-3.05, 1.08], [-2.8, 0.88]], 40).map(M), { stroke: look.edge, width: 1.5 }).line(through([[-2.72, -1.66], [-2.88, -1.76], [-3.1, -1.75], [-3.6, -1.6], [-4.3, -1.3], [-5.3, -0.92], [-6.4, -0.9]], 30).map(M), { stroke: look.edge, width: 1.5 });
  const cuff = [[-5.7, 1.12], [-5.55, 0], [-5.7, -1.16]], sleeve = [...through(cuff, 16), [-16, -2.1], [-16, 2]].map(M); g.poly(sleeve, { fill: look.chalk, stroke: look.edge, width: 1.5 }).line(through(cuff.map(([x, y]) => [x - 0.42, y * 1.02]), 16).map(M), { stroke: look.clay, thick: r * 0.2, cap: "butt" }).line([[-6.6, -0.5], [-8, -0.85], [-10, -0.8]].map(M), { stroke: shade(look.chalk, -0.3), width: 1.4 }).line([[-6.5, 0.35], [-8.4, 0.6]].map(M), { stroke: shade(look.chalk, -0.3), width: 1.2 });
}

/** The air around the ball, seen from above. airLines() works out where it goes, and a smooth curve through those points holds up at any size. */
function wind(g, look, round, r, t, F, a, thick) {
  const { lines, lean } = airLines({ grip: 95, spin: F }), far = 9, ink = g.linear(round(-4.2, 0), round(far, 0), [[0, alpha(look.air, 0)], [0.16, look.air], [0.7, look.air], [1, alpha(look.air, 0)]]);
  for (let i = 0; i < 7; i++) { const u = ((i + 0.62 * t) / 7) % 1, s = i % 2 ? 1 : -1, x = 1.25 + u * (far - 2.4), y = s * 0.42 + lean * ((x + 1.2) ** 2 / (x + 2.8)), R = 0.3 + 0.26 * u; g.line(range(56, (k) => { const f = k / 55, w = s * (f * 9.5 - t * 1.6 + i); return round(x + R * f * Math.cos(w), y + R * f * Math.sin(w)); }), { stroke: look.air, thick: thick * r * 0.8, cap: "round", alpha: 0.75 * a * Math.min(1, u * 5) * (1 - u) }); }
  for (const l of lines) { const c = through(l.pts.map((p) => round(...p)), 4), soft = 1 - 0.55 * (l.b / 2.35); g.line(c, { stroke: ink, thick: thick * r * 0.5, alpha: a * soft * 0.42, cap: "butt" }).line(c, { stroke: ink, thick: thick * r, alpha: a * soft, dash: [r * 0.75, r * 0.95], dashAt: -r * (2.1 * t + l.b * 1.7 + (l.side > 0 ? 0.6 : 0)) }); }
}

// ---- Where to point the camera from above
const over = (u, w, h, fx, fy) => { const x = L * u - 820, y = -sideways(FLIGHT, u) * BIG; return [x - w * fx, y - h * fy, w, h]; }, down = (u, w, h, fx, fy) => { const y = L * u - 820, x = sideways(FLIGHT, u) * BIG; return [x - w * fx, y - h * fy, w, h]; };
const U1 = 2 / 12, U2 = 7 / 12, FAN = [-4, -2, 2, 4].map((k) => k * 3.6), STEPS = 12;

const NOTES = {
    answer: "The raised stitches push it. They stir the air on one side of the ball, so the air leaves bent and shoves the ball the other way. Because the ball hardly turns, each push lasts long enough to move it. As the stitches slowly come round, the push changes, and nobody can say which way the ball will end up.",
    meet: [
      ["The catcher", "Catchers often use an oversized mitt for a knuckleball. Bob Uecker said the way to catch one is to wait until it stops rolling and pick it up."],
      ["The Cy Young Award", "R. A. Dickey won it in 2012. He was the first pitcher to do so who relied on the knuckleball."],
      ["Caught on camera", "Cameras that followed real knuckleballs in 2011 found paths about as smooth as any other pitch. What fools the batter is that no two go the same way."],
      ["Volleyball and soccer", "A float serve and some free kicks are struck with almost no spin. They drift, and the player at the other end has to guess."],
    ],
    number: ["1/2 turn", "About the most a good knuckleball turns on its whole trip to the batter. A fastball turns about 16 times."],
    wrong: ["A knuckleball has no spin at all.", "It turns very slowly, up to half a turn on the way. With no turn at all, the stitches stay in one place. Even then, the air behind the ball can shift and push it sideways."],
    about: { name: "Knuckleball", wiki: "https://en.wikipedia.org/wiki/Knuckleball" }, see: ["sports/magnus-effect", "sports/dimples"],
};

export default {
  ask: "A knuckleball leaves the hand with almost no spin. So why does it swerve on its way to the batter?",
  live: true, still: 0.4,
  opening: { cam: 0, fly: 0, sit: FLIGHT.sit, turns: FLIGHT.turns, air: 0, seam: 0, arrow: 0, arrows: 0, fan: 0, plain: 0 },
  frame: [-560, -330, 1420, 900], tall: [-360, -380, 1130, 1250],
  title: { set: { cam: 1, fly: 1, sit: 15, plain: 0.7 }, frame: [-420, -345, 1240, 715], tall: [-170, -330, 960, 760], at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "The pitcher digs his fingertips into the ball and shoves it away. It never rolls off his fingers, so it leaves with almost no spin.", set: {}, frame: over(0, 206, 125, 0.76, 0.52), tall: down(0, 170, 235, 0.5, 0.72), at: "r" },
    { say: "From above, the ball turns so slowly that its stitches barely move from one picture to the next. The ball and its drift are drawn 12 times too big.", set: { fly: 0.5 }, frame: [-940, -270, 1080, 430], tall: [-240, -930, 480, 1060], at: "bl" },
    { say: "Air streams past. A row of stitches on the ball's shoulder sticks up about a millimeter. That stirs the air, and stirred air clings to the ball a little longer.", room: [0, 0, 1, 1], set: { fly: U1, air: 1, seam: 1 }, frame: over(U1, 116, 72.5, 0.24, 0.98), tall: down(U1, 60, 66, 0.12, 0.6), at: "br" },
    { say: "On that side the air leaves the ball later, and it leaves bent. The ball throws the air one way, and the air pushes the ball the other way.", set: { fly: U1, air: 1, arrow: 1 }, frame: over(U1, 400, 270, 0.56, 0.6), tall: down(U1, 270, 330, 0.4, 0.62), at: "bl" },
    { say: "The ball turns a little, and the push flips.", size: "l", set: { fly: U2, air: 1, arrow: 1 }, frame: over(U2, 420, 268, 0.6, 0.42), tall: down(U2, 270, 330, 0.62, 0.62), at: "bl" },
    { say: "Now the stitches on the other side do the stirring. Each push has time to move the ball before the next one takes over. Here the ball drifts out, and then it starts to come back.", set: { fly: 1, arrows: 1, plain: 1 }, frame: [-860, -270, 1720, 480], tall: [-310, -920, 640, 1800], at: "tl" },
    { say: "Give it plenty of spin and the stitches whirl past so fast that their pushes cancel. The spin still bends the path, but in one smooth curve that a batter can learn to read.", set: { fly: 1, turns: 16, plain: 1 }, frame: [-900, -760, 1800, 1010], tall: [-260, -920, 1000, 1800], at: "tl", room: [0, 0.02, 1, 1] },
    { say: "Five throws, all with the same aim. Each time the ball sat a few degrees farther around in his fingers, so every push came at a different moment. Even the pitcher can't tell where it will go.", set: { cam: 1, fly: 1, sit: 22.5, fan: 1 }, frame: [-330, -300, 1350, 760], tall: [-270, -760, 1250, 1500], at: "bl" },
  ],
  play: { say: "The ring is where a throw with no push would arrive. Drag the ball, which turns it a few degrees in his hand, and try to land it there. Then throw it.", set: { cam: 1, fly: 1, sit: 10, plain: 1, fan: 0 }, frame: [-360, -300, 1420, 720], tall: [-290, -760, 1290, 1500], at: "bl" },
  handles: [{ key: "sit", min: 5, max: 40, label: "How the ball sat in the hand, in degrees", from: 9, value: (s) => { const y = Math.round(sideways(s, 1)); return `Turned ${Math.round(s.sit)} degrees in the hand, the ball arrives ${Math.abs(y)} centimeters ${y > 0 ? "right" : "left"} of the ring`; }, at: (s, env) => { const c = camera(1, env.tall); return c.P(spot(c, { sit: s.sit, turns: s.turns }, thrown(env, 1))); } }],
  buttons: [{ name: "throw", label: "Throw it in slow motion", from: 9, lasts: 2.9, says: (s) => { const y = Math.round(sideways(s, 1)); return `The ball floats in, swerves, and arrives ${Math.abs(y)} centimeters ${y > 0 ? "right" : "left"} of the ring`; } }],
  thumb: 0, strip: [1, 4, 5, 8],
  draw(g, s, env) { // while the camera swings, the page slides along so that the ball stays in sight
    const v = clamp(s.cam), keep = phase(v, 0, 0.2) * (1 - phase(v, 0.8, 1)), [x0, y0, x1, y1] = env.view; if (keep < 0.001) return scene(g, s, env);
    const cam = camera(v, env.tall), c = cam.P(spot(cam, s, s.fly)), to = [clamp(c[0], lerp(x0, x1, 0.3), lerp(x0, x1, 0.7)), clamp(c[1], lerp(y0, y1, 0.3), lerp(y0, y1, 0.66))], d = [(to[0] - c[0]) * keep, (to[1] - c[1]) * keep];
    g.with({ at: d }, () => scene(g, s, { ...env, view: [x0 - d[0], y0 - d[1], x1 - d[0], y1 - d[1]] }));
  },
  notes: NOTES,
};
function scene(g, s, env) {
    const { look, px } = env, cam = camera(clamp(s.cam), env.tall), fly = thrown(env, s.fly), me = { sit: s.sit, turns: s.turns }, P = cam.P, v = cam.v;
    field(g, look, cam);
    const o = P([0, 0, height(0)]), unit = (d) => { const a = P(d); const q = [a[0] - o[0], a[1] - o[1]], h = Math.hypot(...q) || 1; return [q[0] / h, q[1] / h]; }, e1 = unit([10, 0, height(0)]), e2 = unit([0, 10, height(0)]), r0 = R * cam.big * cam.size([0, 0, height(0)]);
    const inHand = 1 - phase(v, 0.12, 0.42), open = phase(fly, 0, 0.07), back = 1.7 * r0 * phase(fly, 0.05, 0.17), h0 = [o[0] - e1[0] * back, o[1] - e1[1] * back];
    if (inHand > 0.004) g.with({ alpha: inHand }, () => hand(g, look, h0, e1, e2, r0, open, "under"));
    const him = phase(v, 0.6, 0.95);
    if (him > 0.004) g.with({ alpha: him }, () => { // the pitcher, a moment after letting go
      const k = cam.size([0, 0, 90]), w = space(g, { yaw: 0, pitch: Math.max(3, (cam.el * 180) / Math.PI), at: P([0, 0, 0]), scale: k });
      g.shadow(w.p([14, 60, 14]), 74 * k, 7 * k, 0.6);
      athlete(w, look, body({ lean: 20, side: -10, twist: 26, nod: -8, armL: [34, 30, 96, 20], legL: [30, 6, 26, 0], legR: [-40, 12, 46, 0], toeR: 0.8, gripL: 0.6, gripR: 0 }, { at: [16, 34, 12], anchor: "footL", face: -90, hands: { R: [-1, 5, 187] } }), { top: "chalk", bottom: "chalk", band: "clay", sock: "clay", shoe: "coal", cap: "coal", leg: 0.72, sleeve: 0.5 }); w.done();
    });

    // ---- the paths: chalk, one dash for every fortieth of the trip
    const path = (p, to, a, color, wide = 0.34) => { if (a < 0.01) return; for (let i = 0; i * 0.025 < to; i++) { const u0 = Math.max(lerp(0.052, 0.012, v), i * 0.025), u1 = Math.min(to, i * 0.025 + 0.015); if (u1 <= u0) continue; const m = [0, 0.5, 1].map((t) => { const q = spot(cam, p, lerp(u0, u1, t)); return [P(q), Math.max(0.55 * px, (wide * cam.big * cam.size(q)) / 2)]; }), d = [m[2][0][0] - m[0][0][0], m[2][0][1] - m[0][0][1]], h = Math.hypot(...d) || 1, n = [-d[1] / h, d[0] / h]; g.poly([...m.map(([c, w]) => [c[0] + n[0] * w, c[1] + n[1] * w]), ...m.map(([c, w]) => [c[0] - n[0] * w, c[1] - n[1] * w]).reverse()], { fill: color, alpha: a }); } };
    const straight = (u) => [L * u, 0, height(u)];
    if (s.plain > 0.01) { const a = s.plain * 0.6; for (let i = 0; i < 40; i++) { const A = straight(Math.max(0.03, i / 40)), B = straight((i + 0.5) / 40); g.line([P(A), P(B)], { stroke: look.air, width: 1.3, alpha: a }); } const c = straight(1), z = R * cam.big * cam.size(c); g.circle(P(c), z, { fill: look.air, alpha: 0.13 * s.plain }).circle(P(c), z, { stroke: look.air, width: 1.5, dash: [z * 0.16, z * 0.12], alpha: 0.85 * s.plain }); }
    const past = 1 - phase(s.air, 0.3, 0.9), all = [{ p: me, a: 1, lead: true }, ...(s.fan > 0.01 ? FAN.map((d) => ({ p: { sit: s.sit + d * s.fan, turns: s.turns }, a: 1 })) : [])];
    for (const t of all) path(t.p, fly, t.lead ? 0.9 : 0.55 * s.fan, look.chalk);

    // ---- every picture of the ball, far ones first
    const shots = []; for (const t of all) { for (let i = 1; i < STEPS; i++) if (i / STEPS < fly - 1e-4 && (t.lead || i > 6)) shots.push({ ...t, u: i / STEPS, old: 1, a: t.lead ? past : phase(s.fan, 0.15, 0.5) }); shots.push({ ...t, u: fly, old: 0, a: t.lead ? 1 : phase(s.fan, 0.02, 0.2) }); }
    shots.sort((a, b) => a.u - b.u || a.old - b.old || (a.lead ? 1 : 0) - (b.lead ? 1 : 0));
    const cast = [48 * (1 - v), (env.tall ? 40 : -40) * (1 - v)], [x0, y0, x1, y1] = env.view;
    for (const b of shots) { const q = spot(cam, b.p, b.u), k = [q[0] + cast[0], q[1] + cast[1], 0], z = R * cam.big * cam.size(k), c = P(k); if (b.u > 0.03 && c[1] < y1 + z) g.ellipse(c, z, z * Math.max(0.2, Math.sin(cam.el)), { fill: look.shadow, alpha: 0.24 * b.a * phase(b.u, 0.03, 0.1) }); }
    const lead = spot(cam, me, fly), c = P(lead), r = R * cam.big * cam.size(lead), F = pushAt(me, fly), blur = phase(s.turns, 1.5, 9);
    const round = (x, y) => [c[0] + r * (x * -e1[0] + y * e2[0]), c[1] + r * (x * -e1[1] + y * e2[1])]; // x downstream, y toward +y, in radii
    if (s.air > 0.01) wind(g, look, round, r, env.t, F, s.air, Math.min(0.045, (6.5 * px) / r));
    for (const b of shots) {
      const q = spot(cam, b.p, b.u), at = P(q), z = R * cam.big * cam.size(q); if (at[0] + z < x0 || at[0] - z > x1 || at[1] + z < y0 || at[1] - z > y1) continue;
      const draw = (off, a) => ball(g, look, { at, r: z, kind: "baseball", turn: cam.turn(facing(b.p, b.u) + off), ghost: b.old * 0.16, alpha: a });
      draw(0, b.a); if (blur > 0.02) for (const j of [1, 2, 3, 4]) draw(-j * 0.33, (blur * b.a) / (j + 1)); // a spinning ball smears its stitches
      if (s.arrows > 0.01 && z / px > 6) { const f = pushAt(b.p, b.u) * s.arrows, k = Math.sign(f); push(g, look, [at[0] + e2[0] * z * 1.18 * k, at[1] + e2[1] * z * 1.18 * k], [e2[0] * z * 2.3 * f, e2[1] * z * 2.3 * f], { thick: z * 0.3 * Math.sqrt(clamp(Math.abs(f) / 0.7)) }); }
    }
    // ---- close up: the raised stitches at the rim, and the stirred air behind them
    const near = s.air * phase(r / px, 60, 150);
    if (near > 0.01) g.with({ alpha: near }, () => {
      const k = Math.sign(F) || 1, seam = [0, 1, 2, 3].map((i) => facing(me, fly) + (i * Math.PI) / 2);
      for (const a of seam) { const T = range(41, (i) => (i / 40 - 0.5) * 0.26), at = (h, t) => round(-h * Math.cos(a + t), h * Math.sin(a + t)), out = T.map((t) => at(0.998 + 0.034 * Math.exp(-((t / 0.075) ** 4)), t)), hide = shade(look.chalk, -0.3), yarn = shade(look.clay, -0.16); g.poly([...out, ...T.map((t) => at(0.99, t)).reverse()], { fill: hide }).line(out, { stroke: look.edge, width: 1.6 }); for (const j of [-0.054, -0.018, 0.018, 0.054]) g.line([at(1.031, j - 0.012), at(0.985, j + 0.014)], { stroke: yarn, thick: r * 0.02, cap: "round" }); }
      const from = seam.map((a) => (((k * a) % TAU) + TAU) % TAU).find((a) => a > rad(40) && a <= rad(94)) ?? rad(68), to = rad(95 + 24 * Math.abs(F)), n = 9;
      if (s.seam > 0.01) range(n, (i) => { const u = (i + env.t * 0.9) % n / n, a = lerp(from + 0.13, to, u), h = 1.03 + 0.045 * u, R1 = 0.016 + 0.026 * u, m = [-h * Math.cos(a), h * Math.sin(a) * k]; g.line(range(22, (j) => { const f = j / 21, w = -k * (f * 9 + a * 6); return round(m[0] + R1 * f * Math.cos(w), m[1] + R1 * f * Math.sin(w)); }), { stroke: look.air, thick: r * 0.0085, alpha: s.seam * Math.min(1, u * 8, (1 - u) * 6) }); });
    });
    if (s.arrow > 0.01) { const k = Math.sign(F), f = 2.1 * F * s.arrow; push(g, look, round(0, 1.2 * k), [e2[0] * r * f, e2[1] * r * f], { thick: r * 0.34 * clamp(Math.abs(f) / 1.5) ** 0.7 }); }
    if (inHand > 0.004) g.with({ alpha: inHand }, () => hand(g, look, h0, e1, e2, r0, open, "over"));
}
