import { TAU, clamp, hash, lerp, mod, phase, range, smooth, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { skin, snake } from "./parts.mjs";

// Seen from above, 1 unit is 1 cm. The snake is 100 cm long and its body follows y = -A sin(kx).
// Three places, one above the other: stones (y = 0, the camera travels with the snake), one stretch of the body close up (y = 70), and two floors (y = 174).
const LAM = 34, K = TAU / LAM, LONG = 100, WIDE = 2.5, BELLY = 70, ROUGH = 174, GLASS = 226, R = 21;
// Close up: the body's lower edge, the ground under it, one belly scale after another, and the grains the open edges meet
const RIM = BELLY + R, FLOOR = RIM + 2.7, STEP = 7.2, GRAIN = 2.2, SPOT = -2.6 - GRAIN * 0.9;
// How hard the ground holds the belly, measured by dragging sleeping snakes over cloth (Hu and others, 2009): forward 1, backward 1.3, sideways 1.8. Glass is the same every way.
const MU = { back: 1.3, side: 1.8 }, PACE = 25, RUN = 6;
const track = (x, A) => -A * Math.sin(K * x);
/** The body, nose first: walk back along the track from the nose, 0.4 cm at a time. */
const body = (nose, A, at = [0, 0], long = LONG) => { const out = []; let x = nose; const n = Math.round(long / 0.4); for (let i = 0; i <= n; i++) { out.push([at[0] + x - nose, at[1] + track(x, A)]); x -= 0.4 / Math.hypot(1, A * K * Math.cos(K * x)); } return out; };
/** The balance of a whole wave of body. The body flows along its curves at speed 1 while the curves drift back at speed W. W is the drift at which all the drag adds up to nothing. */
function balance(A, back, side) {
  const p = range(64, (i) => { const s = -A * K * Math.cos((TAU * i) / 64), h = Math.hypot(1, s); return [1 / h, s / h, h]; }), ahead = 64 / p.reduce((a, q) => a + q[2], 0);
  const pull = (W) => p.reduce((f, [tx, ty, h]) => { const vx = tx - W, vt = vx * tx + ty * ty, vn = -vx * ty + ty * tx, v = Math.hypot(vx, ty) || 1e-9; return f - (h * (-side * vn * ty + (vt > 0 ? 1 : back) * vt * tx)) / v; }, 0);
  let a = 0, b = ahead; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (pull(m) < 0) a = m; else b = m; } return { ahead, drift: a, go: ahead - a };
}
/** Both snakes in the race: how far the body has flowed, and where each nose is. */
function race(s, env) {
  const T = env.hands ? (env.since.go < 60 ? Math.min(RUN, env.since.go) : s.run * RUN) : s.run * RUN, b = balance(s.bend, MU.back, MU.side), flow = PACE * T;
  return { b, phase: 8.5 + flow * b.ahead, x: flow * b.go };
}

export default {
  ask: "How does a snake move without legs?",
  live: true, still: 1.62,
  opening: { bend: 8, band: 0, push: 0, split: 0, roll: 0, side: 0, hold: 0, run: 0, away: 0 },
  frame: [-70, -14, 80, 32], tall: [-38, -26, 50, 56],
  title: { frame: [-50, -19, 60, 31], tall: [-36, -28, 44, 52], at: "bl" },
  beats: [
    { say: "A corn snake pours itself between the stones. It has no legs to push with.", set: {}, frame: [-100, -40, 126, 60], tall: [-66, -56, 76, 92], at: "bl" },
    { say: "Follow the red band. It goes exactly where the head went, like a car in a train. The bends stay where they are, and the snake flows through them.", set: { band: 1 }, frame: [-76, -14, 84, 32], tall: [-54, -34, 62, 66], at: "bl" },
    { say: "At each bend its side presses on a stone, and the stone presses back.", set: { push: 1 }, frame: [-49, -12.5, 34, 23], tall: [-47, -20, 30, 36], at: "br" },
    { say: "Left and right pushes cancel out, and what remains points forward.", size: "l", set: { push: 1, split: 1 }, frame: [-60, -13, 66, 28], tall: [-47, -24, 44, 46], at: "bl" },
    { say: "On open ground there are no stones. So turn the snake over. Its belly is one row of wide scales that overlap like roof shingles, with the open edges toward the tail.", set: { roll: 1 }, frame: [-36, BELLY - 34, 72, 59], tall: [-19, BELLY - 30, 38, 57], at: "tl" },
    { say: "Roll it back and look from the side. Pulled forward, the scales ride up over the grains. Pulled back, their open edges catch.", set: { roll: 1.5, side: 1 }, frame: [-23, RIM - 19, 46, 25], tall: [-13, RIM - 31, 26, 41], at: "bl" },
    { say: "Now two snakes make the same waves. The one on rough ground moves off. On glass nothing catches, and the snake hardly moves.", set: { roll: 1.5, side: 1, run: 1, away: 1 }, frame: [-68, ROUGH - 15, 116, 84], tall: [-55, ROUGH - 24, 86, 128], at: "tl" },
    { say: "Sideways the scales hold hardest of all, so rough ground grips every bend the way the stones did. The snake still slips, but forward is the easiest way to go.", set: { roll: 1.5, side: 1, run: 0.42, hold: 1, away: 1 }, frame: [-46, ROUGH - 15, 60, 32], tall: [-32, ROUGH - 21, 42, 46], at: "tl" },
  ],
  play: { say: "Pull a bend deeper or flatter, then let both snakes go. Deeper is better, up to a point. Find the bend that goes farthest.", set: { run: 0, hold: 0, away: 1 }, frame: [-68, ROUGH - 22, 118, 90], tall: [-55, ROUGH - 22, 86, 128], room: [0, 0, 0.86, 1], at: "br", on: "#9eada1" },
  buttons: [{ name: "go", label: "Go", from: 9, lasts: RUN }],
  handles: [{ key: "bend", min: 0.5, max: 15, label: "Depth of the bends, in centimeters", value: (s) => `The bends are ${s.bend.toFixed(1)} centimeters deep. In ${RUN} seconds the snake on rough ground gets ${Math.round(PACE * RUN * balance(s.bend, MU.back, MU.side).go)} centimeters, and the one on glass gets nowhere.`, from: 9, at: (s, env) => { const q = race(s, env); let back = LAM * -0.75 - q.phase; if (env.since.go >= RUN) back += LAM * Math.round((LAM * -0.85 - back) / LAM); return [q.x + back, ROUGH - s.bend]; }, drag: (p) => ROUGH - p[1] }],
  strip: [2, 3, 6, 7],
  draw(g, s, env) {
    const { look, view: [x0, y0, x1, y1], t } = env;
    g.flood(look.ground);
    if (y0 < BELLY - 24) stones(g, look, env, s, t * 13);
    if (s.roll > 0 && y0 < BELLY + 80) g.with({ at: [0, 62 * (1 - phase(s.roll, 0, 0.55)) - 80 * phase(s.away, 0.5, 1)] }, () => { g.rect(x0 - 2, BELLY - 24, x1 - x0 + 4, 92, { fill: look.ground }); sand(g, look, [x0, x1], [BELLY - 24, BELLY + 60], 0, 21); closeup(g, look, env, s, tug(t + 3.2)); });
    if (y1 > ROUGH - 60) floors(g, look, env, s);
  },
  notes: {
    answer: "A snake slithers by bending its body into waves and pushing sideways. Stones, grass or rough ground hold the outside of each bend. The pushes to the left and right cancel, and what remains points forward. Belly scales help, because they slide forward more easily than they slide sideways or back.",
    meet: [["A track in the sand", "On loose ground, look for one wavy line about as wide as the snake. The whole body went through the same curves."], ["Glass and polished floors", "A snake on a smooth floor waves hard and gets almost nowhere. Its scales have nothing to catch."], ["Pipes and rubble", "Engineers build snake robots with small wheels or scales underneath. They roll forward easily and resist going sideways, and can reach places legs cannot."], ["Straight ahead", "Heavy snakes such as boas and vipers can also creep in a straight line, by pulling the belly skin forward and then the body after it."]],
    number: ["1.8 ×", "How much harder it is to drag a snake sideways than forward over cloth. That difference is enough to travel on."],
    about: { name: "Undulatory locomotion", wiki: "https://en.wikipedia.org/wiki/Undulatory_locomotion" }, see: ["animals/swimming", "mechanics/static-friction", "animals/gecko-foot"],
  },
};

/** Sand: ripples, grains and a few pebbles. go: how far the ground has passed, in cm. */
function sand(g, look, [x0, x1], [y0, y1], go, seed) {
  const a = Math.floor((x0 + go) / 7) - 1, b = Math.ceil((x1 + go) / 7) + 1, dark = [], light = [], peb = [];
  for (let i = a; i <= b; i++) for (let j = 0; j < (y1 - y0) / 7; j++) { const id = mod(i, 4096) * 131 + j; for (let k = 0; k < 3; k++) { const q = [i * 7 - go + hash(id, seed + k) * 7, y0 + j * 7 + hash(id, seed + 9 + k) * 7], r = 0.1 + 0.16 * hash(id, seed + 20 + k); (k ? dark : light).push(range(5, (n) => [q[0] + r * Math.cos(n * 1.257), q[1] + r * 0.8 * Math.sin(n * 1.257)])); } if (hash(id, seed + 40) > 0.93) peb.push([i * 7 - go + 3, y0 + j * 7 + 3, 0.4 + 0.8 * hash(id, seed + 41), id]); }
  g.poly(dark, { fill: shade(look.ground, -0.3), alpha: 0.6 }).poly(light, { fill: shade(look.ground, 0.45), alpha: 0.8 });
  for (const [x, y, r, id] of peb) g.ellipse([x + r * 0.35, y + r * 0.4], r, r * 0.8, { fill: look.shadow, alpha: 0.35 }).ellipse([x, y], r, r * 0.78, { fill: mix(look.tawny, look.bone, 0.2 + 0.5 * hash(id, 3)), stroke: look.edge, width: 0.7 }, hash(id, 4) * 3);
}
/** A river stone from above, never wider than r, so the snake touches it where it should. */
function stone(g, look, [x, y], r, id, long = 0) {
  const base = mix(mix(look.coal, look.bone, 0.52 + 0.16 * hash(id, 1)), look.river, 0.1 + 0.14 * hash(id, 2)), ring = (k, dx = 0, dy = 0) => range(40, (i) => { const a = (i / 40) * TAU, q = r * k * (0.965 + 0.035 * Math.cos(2 * a + id) * Math.cos(a - id * 0.7) - long * Math.sin(a - id) ** 2 * (0.8 + 0.4 * Math.cos(a + id))); return [x + dx + q * Math.cos(a), y + dy + q * Math.sin(a)]; });
  g.poly(ring(1.02, r * 0.2, r * 0.24), { fill: look.shadow, alpha: 0.4 }).poly(ring(1), { fill: shade(base, -0.24) });
  g.with({ clip: ring(1) }, () => { g.poly(ring(0.95, -r * 0.1, -r * 0.12), { fill: base }).poly(ring(0.6, -r * 0.24, -r * 0.28), { fill: shade(base, 0.2) }); const a = hash(id, 5) * 3; for (const o of [-0.12, 0.06]) g.line(range(12, (i) => { const u = i / 5.5 - 1; return [x + r * (u * Math.cos(a) - (o + 0.1 * u * u) * Math.sin(a)), y + r * (u * Math.sin(a) + (o + 0.1 * u * u) * Math.cos(a))]; }), { stroke: shade(base, 0.5), thick: r * (o > 0 ? 0.03 : 0.07), alpha: 0.7 }); for (let i = 0; i < 16; i++) g.circle([x + spread(i, id) * r * 0.85, y + spread(i, id + 7) * r * 0.85], r * 0.02 * (1 + hash(i, id)), { fill: shade(base, -0.4), alpha: 0.6 }); });
  g.poly(ring(1), { stroke: look.edge, width: 1.4 });
}
/** The body's shadow, a little down and to the right. */
const cast = (g, look, spine) => g.poly(skin(spine, (u) => WIDE * (u < 0.09 ? (0.5 + 5 * u) * Math.sqrt(1 - (1 - clamp(u / 0.02)) ** 2) : 0.95 - 0.88 * smooth((u - 0.62) / 0.38))).outline.map(([x, y]) => [x + 0.9, y + 1.1]), { fill: look.shadow, alpha: 0.42 });
/** An arrow with weight: one shape, edged in bone so it stays readable on the snake. */
function bold(g, look, a, b, color, o = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 0.05 || o.alpha === 0) return; const u = [dx / L, dy / L], w = (o.thick ?? 1) / 2, h = Math.min(o.head ?? 3, L * 0.62), q = (d, k) => [a[0] + u[0] * d - u[1] * k, a[1] + u[1] * d + u[0] * k], W = Math.min(1, L / (h * 1.2)), p = [q(0, -w * W), q(L - h * 0.86, -w * W), q(L - h, -h * 0.46), q(L, 0), q(L - h, h * 0.46), q(L - h * 0.86, w * W), q(0, w * W)];
  g.poly(p, { stroke: look.bone, thick: w * 1.1, join: "round", alpha: o.alpha }).poly(p, { fill: color, alpha: o.alpha });
}
/** The corn snake: the shared body with a head of its own, a rounded snout, a wide jaw and the spear mark corn snakes carry between the eyes. */
function corn(g, look, spine, tongue) {
  const color = mix(look.tawny, look.ember, 0.42), step = 0.4, dark = mix(color, look.coal, 0.66), pale = mix(color, look.bone, 0.5), H = through(spine.slice(0, 37), 2), n = H.length - 1, long = 36 * step, w = (c) => (c < 2.2 ? 1.55 * Math.sqrt(1 - (1 - c / 2.2) ** 2) : c < 7.4 ? lerp(1.55, 2.78, smooth((c - 1.6) / 5.4)) : lerp(2.78, 1.84, smooth((c - 8.6) / 5.6)));
  if (tongue > 0) { const [a, b] = [H[0], H[2]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), u = [(a[0] - b[0]) / d, (a[1] - b[1]) / d], q = (l, k) => [a[0] + u[0] * l - u[1] * k, a[1] + u[1] * l + u[0] * k], T = 3.4 * tongue; g.line([[q(-0.3, 0), q(T, 0)], through([q(T, 0), q(T * 1.25, 0.3), q(T * 1.5, 0.95 * tongue)], 5), through([q(T, 0), q(T * 1.25, -0.3), q(T * 1.5, -0.95 * tongue)], 5)], { stroke: look.carmine, thick: 0.26, cap: "round" }); }
  const S = snake(g, look, spine.slice(12), { wide: WIDE, marks: 19, color }), at = (c, k) => D.at(c / long, k), D = skin(H, (t) => w(t * long));
  const n1 = S.spine.length - 1, [e, f] = [S.spine[n1], S.spine[n1 - 4]], end = [S.left[n1], [e[0] + (e[0] - f[0]) * 1.1, e[1] + (e[1] - f[1]) * 1.1], S.right[n1]]; g.poly(end, { fill: color }).line(end, { stroke: look.edge, width: 1.4 }); // the tail runs out to a point
  g.poly(D.outline, { fill: color }); const side = (q, a = 0, b = long) => range(40, (i) => at(lerp(a, b, i / 39), q));
  for (const q of [-1, 1]) g.poly([...side(q * 0.7), ...side(q * 0.99).reverse()], { fill: pale, alpha: 0.6 });
  g.poly([at(3.2, 0), at(5.2, 0.42), at(8, 0.56), at(12.6, 0.62), at(12.2, 0.2), at(8.4, 0.12), at(7.4, 0), at(8.4, -0.12), at(12.2, -0.2), at(12.6, -0.62), at(8, -0.56), at(5.2, -0.42)], { fill: dark });
  g.line([side(0.5, 1.2, 3.4), side(-0.5, 1.2, 3.4), [at(3.4, 0.5), at(3.4, -0.5)]], { stroke: dark, width: 0.8, alpha: 0.6 });
  for (const q of [-1, 1]) { g.poly([at(3.4, q * 0.8), at(4.6, q * 0.95), at(8.6, q * 0.96), at(8.4, q * 0.8), at(4.8, q * 0.66)], { fill: dark }); g.line([H[0], ...side(q)], { stroke: look.edge, width: 1.5 }); g.circle(at(3.9, q * 0.74), 0.5, { fill: look.ember, stroke: look.edge, width: 1 }).circle(at(3.9, q * 0.76), 0.27, { fill: look.coal }); g.circle(at(0.8, q * 0.5), 0.12, { fill: look.coal }); }
  return S;
}

function stones(g, look, env, s, go) {
  const [x0, , x1] = env.view, A = 8, nose = go, spine = body(nose, A), tail = spine[spine.length - 1][0];
  sand(g, look, [x0, x1], [-140, 132], go, 3);
  // the groove it leaves
  const groove = range(90, (i) => { const x = lerp(x0 - 6, tail + 16, i / 89); return [x, track(x + go, A)]; });
  if (groove[0][0] < tail + 10) g.line(groove.map(([x, y]) => [x + 0.4, y + 0.5]), { stroke: shade(look.ground, 0.4), thick: 3.6, cap: "round" }).line(groove, { stroke: shade(look.ground, -0.15), thick: 3.4, cap: "round" });
  // one stone in every bend, touching the body where it slopes. On a climbing stretch it lies above and behind, on a falling one below and behind
  const touch = [], a = Math.floor((x0 + go) / (LAM / 2)) - 1, b = Math.ceil((x1 + go) / (LAM / 2)) + 1, slope = A * K, nx = slope / Math.hypot(1, slope), ny = 1 / Math.hypot(1, slope), far = [];
  for (let i = a; i <= b; i++) { const x = (i * LAM) / 2 - go, up = mod(i, 2) ? -1 : 1, r = 4.7 + 0.5 * hash(i, 8), n = [nx, up * ny], c = [x - n[0] * (r + WIDE), -n[1] * (r + WIDE)]; far.push([c, r, i]); touch.push({ p: [x - n[0] * WIDE, -n[1] * WIDE], n, x });
    for (let k = 0; k < 5; k++) if (hash(i, 90 + k) > 0.3) far.push([[x + spread(i, 70 + k) * 8, -23 - 13 * k - 7 * hash(i, 60 + k)], 2 + 4.2 * hash(i, 80 + k), i * 7 + k, 1]); }
  for (const [c, r, i, free] of far) stone(g, look, c, r, mod(i, 997), free ? 0.2 : 0);
  cast(g, look, spine);
  if (s.band > 0.01) g.line(range(200, (i) => { const x = lerp(x0 - 4, 0, i / 199); return [x, track(x + go, A)]; }), { stroke: look.carmine, width: 2, dash: [7, 6], dashAt: 0, alpha: s.band });
  const S = corn(g, look, spine, clamp(Math.sin(env.t * 2.2) * 3 - 1.4));
  if (s.band > 0.01) { const f = range(9, (i) => S.at(0.42 + i * 0.0045, -1)), k = range(9, (i) => S.at(0.456 - i * 0.0045, 1)); g.poly([...f, ...k], { fill: look.carmine, stroke: look.edge, width: 1.4, alpha: s.band }).line(range(9, (i) => S.at(0.42 + i * 0.0045, -0.45)), { stroke: shade(look.carmine, 0.4), thick: 0.5, alpha: s.band }); }
  // the push of each stone, the same for all, square to the body. Then its two parts: sideways and forward
  if (s.push > 0.01) for (const { p, n, x } of touch) { const on = smooth((-x - 9) / 6) * smooth((x + 56) / 7) * s.push; if (on < 0.02) continue; const L = 8.4 * on, k = s.split;     if (k > 0.01) { bold(g, look, p, [p[0], p[1] + n[1] * L * k], look.river); bold(g, look, p, [p[0] + n[0] * L, p[1] + n[1] * L * (1 - k)], look.carmine); } else bold(g, look, p, [p[0] + n[0] * L, p[1] + n[1] * L], look.carmine); }
}

/** A tug at ground level, over and over: forward by two scales and a bit, then back until every open edge meets a grain. x: how far the body is. strain: how hard the edges are caught. pull: which way, and how hard it takes. */
function tug(t) {
  const T = 7.4, n = Math.floor(t / T), u = t - n * T, free = 2.4, strain = u > 3 ? smooth((u - 4.15) / 0.3) : 1 - smooth(u / 0.4);
  return { x: mod((n * 2 * STEP + (2 * STEP + free) * smooth(u / 3) - free * smooth((u - 3.5) / 0.75)) + 5 * STEP, 10 * STEP) - 5 * STEP - 0.7 * strain, held: 0.7 * strain, strain, pull: u < 3.35 ? smooth((u - 0.35) / 0.4) * (1 - smooth((u - 2.9) / 0.4)) - MU.back * (1 - smooth(u / 0.35)) : -MU.back * smooth((u - 3.4) / 0.4) };
}
/** A stretch of the body, big, rolled about its length. roll 0: back up. roll 1: belly up. roll 1.5: seen from the side, belly on the ground. Head to the right. The pattern repeats every 10 scales. */
function closeup(g, look, env, s, q) {
  const [x0, , x1] = env.view, go = q.x * s.side, a = x0 - 8 - go, b = x1 + 8 - go, turn = Math.PI * s.roll, skinC = look.tawny, dark = mix(look.tawny, look.coal, 0.66), pale = mix(look.bone, look.honey, 0.08), black = mix(look.coal, look.river, 0.14), checker = (i, k) => (k + mod(i, 10) + 60) % 2 && hash(mod(i, 10) + 90, k) > 0.3;
  g.rect(x0 - 8, BELLY - R + 5, x1 - x0 + 16, 2 * R, { fill: look.shadow, alpha: 0.42 * (1 - s.side) });
  if (s.side > 0) { g.rect(x0 - 8, RIM - 1, x1 - x0 + 16, 1 + (FLOOR - RIM) * s.side, { fill: mix(look.ground, look.edge, 0.72), alpha: s.side }); ground(g, look, env, s.side); }
  g.with({ at: [go, 0] }, () => {
    const rim = [[a, BELLY - R], [b, BELLY - R], [b, RIM], [a, RIM]];
    const loaf = (v) => lerp(v, v < 0.342 ? -1 + (v + 1) * 1.21 : 0.624 + (v - 0.342) * 0.571, s.side), y = (f) => BELLY + R * loaf(Math.sin(clamp(mod(f + turn + Math.PI, TAU) - Math.PI, -Math.PI / 2, Math.PI / 2))), shows = (f0, f1) => Math.cos(f0 + turn) > 0 || Math.cos(f1 + turn) > 0 || Math.cos((f0 + f1) / 2 + turn) > 0;
    if (s.side > 0) flaps(g, look, a, b, s.side, q, go, (i) => (checker(i, 3) ? black : pale));
    g.poly(rim, { fill: skinC });
    g.with({ clip: rim }, () => {
      // the back: saddles edged with black, then rows of small scales
      const back = 1.92, cell = STEP / 2, i0 = Math.floor(a / cell) - 1, i1 = Math.ceil(b / cell) + 1, rows = 22, df = (2 * back) / rows;
      for (let i = i0; i <= i1; i++) for (let j = 0; j < rows; j++) { const f = -back + (j + 0.5) * df; if (!shows(f - df, f + df)) continue; const x = i * cell + (j % 2) * cell * 0.5, u = mod(x, 5 * STEP) / (5 * STEP) - 0.5, w = 0.29 - 0.1 * Math.abs(f), saddle = Math.abs(f) < 1.15 && Math.abs(u) < w, low = Math.hypot((Math.abs(u) - 0.5) / 0.17, (Math.abs(f) - 1.58) / 0.3), edge = (saddle && (Math.abs(u) > w - 0.075 || Math.abs(f) > 0.98)) || (low < 1 && low > 0.55), c = edge ? look.coal : saddle || low < 1 ? mix(look.ember, look.tawny, 0.35) : Math.abs(f) > 1.5 ? mix(skinC, look.bone, 0.4) : skinC;
        g.poly([[x + cell * 0.62, y(f)], [x, y(f - df)], [x - cell * 0.5, y(f)], [x, y(f + df)]], { fill: shade(c, 0.05 * spread(mod(i, 20) * 31 + j, 5)), stroke: alpha(look.edge, 0.55), width: 0.7 }); }
      // the belly: one wide scale after another, each lying over the next one toward the tail. Corn snakes have a checkered belly
      const F = Math.PI - back, n0 = Math.floor(a / STEP) - 1, n1 = Math.ceil(b / STEP) + 1, arc = (x) => range(25, (k) => { const f = clamp(Math.PI - F + (2 * F * k) / 24, 1.5 * Math.PI - turn, 2.5 * Math.PI - turn), v = (f - Math.PI) / F; return [x - 2.6 * (1 - v * v), y(f)]; });
      if (shows(Math.PI - F, Math.PI + F)) for (let i = n0; i <= n1; i++) { const x = i * STEP, open = arc(x), far = arc(x + STEP + 1.2); g.poly([...open, ...far.reverse()], { fill: pale });
        for (let k = 0; k < 6; k++) if (checker(i, k)) { const m = open.slice(k * 4 + (k ? 0 : 1), k * 4 + 5 - (k === 5 ? 1 : 0)); g.poly([...m.map(([X, Y]) => [X + 0.9, Y]), ...[...m].reverse().map(([X, Y]) => [X + STEP - 0.6, Y])], { fill: black, alpha: 0.9 }); }
        g.line(open.map(([X, Y]) => [X - 0.55, Y]), { stroke: look.shadow, thick: 1.1, alpha: 0.5, cap: "butt" }).line(open.map(([X, Y]) => [X + 0.35, Y]), { stroke: shade(look.bone, 0.5), thick: 0.5, cap: "butt" }).line(open, { stroke: look.edge, width: 1.3 }); }
      g.rect(a, BELLY - R, b - a, 2 * R, { fill: g.linear([0, BELLY - R], [0, RIM], [[0, alpha(look.shadow, 0.3)], [0.16, alpha(look.bone, 0.1)], [0.32, alpha(look.bone, 0.3)], [0.55, alpha(look.shadow, 0)], [0.86, alpha(look.edge, 0.4 - 0.26 * s.side)], [1, alpha(look.edge, 0.62 - 0.3 * s.side)]]) });
    });
    g.line([[a, BELLY - R], [b, BELLY - R]], { stroke: look.edge, width: 1.6 }).line([[a, RIM], [b, RIM]], { stroke: look.edge, width: 1.6, alpha: 1 - s.side });
  });
  if (s.side > 0.5) { const L = 9 * q.pull * phase(s.side, 0.6, 1); bold(g, look, [-L / 2, RIM - 12.5], [L / 2, RIM - 12.5], look.carmine, { thick: 1.6, head: 4.6, alpha: smooth(Math.abs(L) / 4) }); }
}
/** The open ends of the belly scales, seen from the side. Each hangs down to the ground, rides up over a grain that passes under it, and drops off behind. */
function flaps(g, look, a, b, side, q, go, color) {
  const deep = FLOOR - RIM, high = GRAIN - 0.6;
  for (let i = Math.ceil(b / STEP) + 1; i >= Math.floor(a / STEP) - 1; i--) {
    const x = i * STEP - 2.6, ahead = mod(x + go - SPOT, STEP), under = STEP - ahead; // from the tip back to the last grain, and on to the grain under the scale
    const over = Math.max(0, GRAIN * Math.sqrt(Math.max(0, 1 - (ahead / GRAIN) ** 2)) - 0.6) * (1 - q.strain), lift = Math.min(deep, deep - over, ((deep - high) * STEP) / Math.max(0.6, STEP - under)), T = side * Math.max(0.35, lerp(lift, deep, q.strain)), tip = x + q.held * side, c = color(i);
    g.poly([...through([[x + STEP + 2, RIM - 0.9], [x + STEP * 0.62, RIM + T * 0.3 + 0.1 * q.strain], [x + STEP * 0.26, RIM + T * 0.76 + 0.22 * q.strain], [tip, RIM + T]], 6), [tip - 0.22, RIM + T - 0.3], [tip + 0.1, RIM + T - 0.95], ...through([[tip + 0.1, RIM + T - 0.95], [x + STEP * 0.28, RIM + T * 0.3 - 0.75], [x + STEP * 0.46, RIM - 0.9]], 5)], { fill: shade(c, -0.06), stroke: look.edge, width: 1.4, join: "round" });
    if (q.strain * side > 0.02) g.line([[tip + 1.5, RIM + T * 0.93], [tip, RIM + T - 0.05], [tip - 0.05, RIM + T - 0.9]], { stroke: look.carmine, thick: 0.7, cap: "round", join: "round", alpha: q.strain * side });
  }
}
/** The ground cut open, coming up from below: one big grain for every scale, and smaller ones packed under them. */
function ground(g, look, env, side) {
  const [x0, , x1] = env.view, w = x1 - x0 + 4, stone = (x, y, r, id, tone, n = 3) => { const S = through(range(7, (k) => { const h = (k / 7) * TAU + hash(id, 3), m = r * (0.9 + 0.13 * hash(id * 9 + k, 5)); return [x + m * Math.cos(h), y + m * Math.sin(h)]; }), n, true); g.poly(S, { fill: tone, stroke: look.edge, width: 1.1 }); return S; };
  g.with({ at: [0, 52 * (1 - side)] }, () => {
    g.rect(x0 - 2, FLOOR, w, 44, { fill: g.linear([0, FLOOR], [0, FLOOR + 15], [[0, mix(look.ground, look.shadow, 0.3)], [1, look.ground]]) }).line([[x0 - 2, FLOOR], [x1 + 2, FLOOR]], { stroke: look.edge, width: 1.4 });
    for (let row = 0; row < 7; row++) for (let i = Math.floor(x0 / 2.4) - 1; i <= x1 / 2.4 + 1; i++) { const id = mod(i, 600) * 7 + row, y = FLOOR + 1.35 + row * 2; if (hash(id, 31) < 0.05 + row * 0.09) continue; g.with({ alpha: 1 - row / 7.5 }, () => stone(i * 2.4 + 1.2 * (row % 2) + 0.4 * spread(id, 32), y + 0.3 * spread(id, 33), 0.7 + 0.45 * hash(id, 34), id, mix(look.ground, hash(id, 35) > 0.5 ? look.bone : look.tawny, 0.25 + 0.4 * hash(id, 36)))); }
    for (let j = Math.floor(x0 / STEP) - 1; j <= x1 / STEP + 1; j++) { const x = SPOT + j * STEP, id = mod(j, 200) + 5000, tone = mix(look.tawny, look.bone, 0.3 + 0.3 * hash(id, 7)), S = stone(x, FLOOR + 0.6, GRAIN * 1.03, id, shade(tone, -0.24), 6); g.with({ clip: S }, () => g.circle([x - 0.45, FLOOR + 0.05], GRAIN * 0.95, { fill: tone }).ellipse([x - 0.75, FLOOR - 0.35], 0.95, 0.65, { fill: shade(tone, 0.3) }, -0.5)); g.poly(S, { stroke: look.edge, width: 1.5 }); }
  });
}

/** Two floors with one ruler between them. Both snakes make the same waves at the same moment. */
function floors(g, look, env, s) {
  const [x0, , x1, y1] = env.view, q = race(s, env), mid = (ROUGH + GLASS) / 2, w = x1 - x0 + 4, pane = mix(look.river, look.bone, 0.62), A = s.bend;
  sand(g, look, [x0, x1], [ROUGH - 34 - 7 * Math.floor(11.5 * phase(s.away, 0.5, 1)), mid], 0, 33);
  g.rect(x0 - 2, mid, w, Math.max(80, y1 - mid + 4), { fill: g.linear([0, mid], [0, mid + 60], [[0, shade(pane, 0.1)], [1, shade(pane, -0.06)]]) });
  const deep = Math.max(100, y1 - mid + 4); g.poly(range(9, (i) => { const x = -170 + i * 46 + 10 * hash(i, 2), k = 5 + 9 * hash(i, 3); return [[x + 60, mid], [x + 60 + k, mid], [x + 60 + k - deep, mid + deep], [x + 60 - deep, mid + deep]]; }), { fill: look.bone, alpha: 0.3 });
  const far = q.x;
  g.rect(x0 - 2, mid - 2, w, 6.6, { fill: look.shadow, alpha: 0.3 }).rect(x0 - 2, mid - 3.2, w, 6.4, { fill: mix(look.bone, look.honey, 0.16), stroke: look.edge, width: 1.3 });
  g.line(range(31, (i) => [[i * 5 - 0, mid - 3.2], [i * 5, mid - (i % 2 ? 1.9 : 1)]]), { stroke: look.edge, width: 1 }); for (let i = 0; i <= 12; i++) g.type(i ? String(i * 10) : "0 cm", [i * 10 + (i ? 0 : 1.6), mid + 1.5], Math.max(2.7, 10.5 * g.px), { fill: look.edge, anchor: "middle" });
  g.line([[0, ROUGH - 18], [0, mid - 3.2]], { stroke: look.edge, width: 1.2, dash: [4, 4], alpha: 0.7 }).line([[0, mid + 3.2], [0, GLASS + 18]], { stroke: look.edge, width: 1.2, dash: [4, 4], alpha: 0.7 });
  if (far > 0.05) g.rect(0, mid - 3.2, far, 1.5, { fill: look.carmine }); g.poly([[far, mid - 2.4], [far - 1.6, mid - 5.6], [far + 1.6, mid - 5.6]], { fill: look.carmine, stroke: look.edge, width: 1 });
  const up = body(q.phase, A, [q.x, ROUGH]), lo = body(q.phase, A, [0, GLASS]);
  cast(g, look, up); const S = corn(g, look, up, 1);
  g.with({ alpha: 0.2 }, () => g.poly(skin(lo, (u) => WIDE * (u < 0.05 ? 0.9 : 0.95 - 0.88 * smooth((u - 0.62) / 0.38))).outline.map(([x, y]) => [x + 0.7, y + 1.6]), { fill: look.edge })); corn(g, look, lo, 1);
  // the sideways hold of the ground on each piece of the body, from the same balance
  if (s.hold > 0.01) { const n = up.length - 1; for (let i = 0; i < 15; i++) { const u = 0.17 + i * 0.045, j = Math.round(u * n), d = [up[j - 1][0] - up[j + 1][0], up[j - 1][1] - up[j + 1][1]], h = Math.hypot(...d), tx = d[0] / h, ty = d[1] / h, vx = tx - q.b.drift, v = Math.hypot(vx, ty), vn = -vx * ty + ty * tx, f = (-MU.side * vn) / v, L = 9 * f * s.hold, n1 = [-ty, tx], side = Math.sign(-L) || 1, p = S.at(j / n, 0), from = [p[0] + n1[0] * side * WIDE, p[1] + n1[1] * side * WIDE]; bold(g, look, from, [from[0] + n1[0] * L, from[1] + n1[1] * L], look.carmine, { thick: 0.62, head: 2.1, alpha: smooth((Math.abs(L) - 0.8) / 2.4) }); } }
}
