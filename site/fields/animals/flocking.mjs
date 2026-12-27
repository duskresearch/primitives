// The flock is a real run of the three rules, 1 unit = 1 cm. 440 starlings start in a crowd, each flying its own way at 9 meters a second. For 5.6 seconds every bird
// steers by its nearest neighbor on each side: away if one is closer than 78 cm, along with the way they fly, and toward where they are. The run is worked out once and the scroll plays it.
import { P, TAU, add, clamp, dist, hash, lerp, mod, part, polar, range, smooth, spread, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { mark } from "./parts.mjs";

const N = 440, STEPS = 281, KEEP = 4, LAST = 70, ROOM = 78, WAY = -0.15, UP = -1.5, RED = 289, FX = 64, FY = 625, wrap = (a) => a - TAU * Math.round(a / TAU);
let made; /** Plays the rules through once and keeps every fourth step, seen from the middle of the flock. */
function flock() {
  if (made) return made;
  const x = new Float64Array(N), y = new Float64Array(N), h = new Float64Array(N), nb = new Int16Array(N * 8), D = new Float64Array(8), frames = [];
  for (let i = 0; i < N; i++) { const r = 1050 * Math.sqrt(hash(i, 8)), a = TAU * hash(i, 9); x[i] = r * Math.cos(a) * 1.3; y[i] = r * Math.sin(a) * 0.8; h[i] = TAU * hash(i, 10); }
  for (let s = 0; s < STEPS; s++) {
    if (s % 5 === 0) for (let i = 0; i < N; i++) { D.fill(1e12); const o = i * 8, px = x[i], py = y[i]; for (let k = 0; k < 8; k++) nb[o + k] = -1; for (let j = 0; j < N; j++) { if (j === i) continue; const dx = x[j] - px, dy = y[j] - py, d = dx * dx + dy * dy, k = (dx > 0 ? 1 : 0) + (dy > 0 ? 2 : 0) + (dx * dx > dy * dy ? 4 : 0); if (d < D[k]) { D[k] = d; nb[o + k] = j; } } }
    if (s % KEEP === 0) frames.push({ x: x.slice(), y: y.slice(), h: h.slice() });
    const H = h.slice();
    for (let i = 0; i < N; i++) {
      let X = Math.cos(H[i]) * 0.6, Y = Math.sin(H[i]) * 0.6, n = 0, ax = 0, ay = 0, mx = 0, my = 0;
      for (let k = 0; k < 8; k++) { const j = nb[i * 8 + k]; if (j < 0) continue; n++; const dx = x[j] - x[i], dy = y[j] - y[i], d = Math.hypot(dx, dy) || 1, m = Math.min(d, 700) / d; ax += Math.cos(H[j]); ay += Math.sin(H[j]); mx += dx * m; my += dy * m; if (d < ROOM) { const f = 1.5 * (1 - d / ROOM); X -= (f * dx) / d; Y -= (f * dy) / d; } }
      X += (1.6 * ax + 0.007 * mx) / n; Y += (1.6 * ay + 0.007 * my) / n; h[i] = H[i] + clamp(wrap(Math.atan2(Y, X) - H[i]) * 0.35, -0.16, 0.16);
    }
    for (let i = 0; i < N; i++) { x[i] += 18 * Math.cos(h[i]); y[i] += 18 * Math.sin(h[i]); }
  }
  // turn the whole run so that the finished flock flies to the right and a little up
  const end = frames[LAST], q = WAY - Math.atan2(end.h.reduce((a, v) => a + Math.sin(v), 0), end.h.reduce((a, v) => a + Math.cos(v), 0)), C = Math.cos(q), S = Math.sin(q);
  const run = frames.map((f) => { const cx = f.x.reduce((a, v) => a + v, 0) / N, cy = f.y.reduce((a, v) => a + v, 0) / N; return range(N, (i) => { const u = f.x[i] - cx, v = f.y[i] - cy; return [u * C - v * S, u * S + v * C, f.h[i] + q]; }); }), F = run[LAST];
  // a turn that starts at the red bird: how many neighbors it has to pass through to reach each of the others
  const by = F.map((p, i) => range(N, (j) => j).filter((j) => j !== i).map((j) => [dist(p, F[j]), j]).sort((a, b) => a[0] - b[0]).slice(0, 7).map((v) => v[1])), hop = new Array(N).fill(Infinity); hop[RED] = 0;
  for (let pass = 0, moved = true; moved && pass < 60; pass++) { moved = false; for (let i = 0; i < N; i++) for (const j of by[i]) { const a = Math.min(hop[i], hop[j] + 1), b = Math.min(hop[j], hop[i] + 1); if (a < hop[i] || b < hop[j]) { hop[i] = a; hop[j] = b; moved = true; } } }
  let late = hop.map((v) => (v === Infinity ? 0 : v)); for (let k = 0; k < 2; k++) late = late.map((v, i) => (i === RED ? 0 : (v + by[i].reduce((a, j) => a + late[j], 0)) / 8)); const top = Math.max(...late);
  return (made = { run, near: by[RED], late: late.map((v) => v / top) });
}
/** The falcon's room: a spot is pushed straight out from it, hard up close and not at all far away. */
const clearOf = ([x, y], [fx, fy], r) => { if (r < 1) return [x, y]; const dx = x - fx, dy = y - fy, d = Math.hypot(dx, dy) || 1, k = Math.cbrt(d ** 3 + r ** 3) / d; return [fx + dx * k, fy + dy * k]; };
const near = (x, y, w, h) => [FX + x, FY + y, w, h], OVER = 0.3;

export default {
  ask: "How do a thousand birds turn as one with no bird in charge?",
  live: true, still: 1,
  opening: { settle: 1, red: 0, room: 0, match: 0, stay: 0, seven: 0, turn: 0, sun: 0, fx: 260, fy: 2300, hunt: 0, lag: 0 },
  frame: [-1850, -1000, 3050, 1750], tall: [-1400, -1500, 2500, 2900],
  title: { set: {}, frame: [-1840, -960, 2960, 1690], tall: [-830, -960, 1900, 1900], at: "tl", room: [0, 0.06, 1, 1], tallRoom: [0, 0.3, 1, 1] },
  beats: [
    { say: "Follow the red starling. When a neighbor gets too close, the red one moves away.", set: { red: 1, room: 1, sun: 1, lag: 0.46 }, frame: near(-220, -215, 440, 300), tall: near(-150, -380, 300, 520), at: "bl" },
    { say: "When its neighbors fly another way, it turns to match them.", set: { red: 1, match: 1, sun: 1, lag: -0.24 }, frame: near(-165, -205, 350, 270), tall: near(-125, -350, 270, 480), at: "bl" },
    { say: "When it drifts off, it steers back toward them.", set: { red: 1, stay: 1, sun: 1, lag: -0.94 }, frame: near(-300, -270, 600, 500), tall: near(-200, -400, 400, 680), at: "l" },
    { say: "That is all it does. It watches about seven of the nearest birds and has no idea what the rest are doing.", set: { red: 1, seven: 1, sun: 1 }, frame: near(-230, -280, 460, 330), tall: near(-165, -430, 330, 560), at: "br" },
    { say: "Now start with birds flying every which way. Give every one of them the same three rules.", set: { red: 1, settle: 0, sun: 1 }, frame: [-930, -766, 1700, 1533], tall: [-820, -1080, 1640, 2150], at: "l" },
    { say: "In six seconds they are one flock. No bird gave an order.", size: "l", set: { red: 1, sun: 1 }, frame: [-1880, -960, 3000, 1660], tall: [-330, -900, 1150, 1600], at: "tl", room: [0, 0.06, 1, 1] },
    { say: "A falcon, drawn extra large, comes from below. The red bird swerves, its neighbors match it, then theirs. The turn runs from bird to bird, faster than any of them can fly.", set: { red: 1, sun: 1, turn: 0.52, fx: 40, fy: 1010, hunt: 0.42 }, frame: [-1560, -960, 2700, 2110], tall: [-520, -1010, 1400, 2160], at: "tl", room: [0, 0, 1, 1] },
    { say: "Each one copies the few beside it almost at once. In real flocks a swerve crosses 400 starlings in about half a second, so from the ground they look like a single animal.", set: { red: 1, sun: 1, turn: 1, fx: -900, fy: 1900, hunt: 0.2 }, frame: [-1880, -1300, 3000, 1800], tall: [-380, -1290, 1150, 1720], at: "br" },
  ],
  play: { say: "Try to cut the flock in two with the falcon. The birds beside it swerve, and the gap closes behind. Then scatter them all and wait.", set: { red: 1, sun: 1, fx: 330, fy: 60, hunt: 1 }, frame: [-1750, -1050, 2900, 1800], tall: [-930, -1800, 1800, 2900], at: "bl" },
  handles: [{ keys: ["fx", "fy"], key: "fx", ranges: [[-820, 780], [-820, 450]], label: ["The falcon, from left to right", "The falcon, up and down"], value: (s) => { const n = flock().run[LAST].filter((p) => dist(p, [s.fx, s.fy]) < 360).length; return n ? `${n} ${n > 1 ? "birds are" : "bird is"} getting out of the falcon's way` : "The falcon is clear of the flock"; }, from: 9, at: (s) => [s.fx, s.fy], drag: (p) => ({ fx: p[0], fy: p[1] }) }],
  buttons: [{ name: "scatter", label: "Scatter them", from: 9, lasts: 8, set: {}, says: "The birds fly apart, and after a few seconds they are one flock again" }],
  thumb: 0, strip: [0, 4, 7, 9],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, px = g.px, { run, near: seven, late } = flock(), go = env.since?.scatter ?? Infinity;
    const settle = go < 0.9 ? s.settle * (1 - smooth(go / 0.9)) : go < 8 ? s.settle * part(go, 0.9, 7.8) : s.settle, at = clamp(settle) * LAST, i0 = Math.min(LAST - 1, Math.floor(at)), u = at - i0, A = run[i0], B = run[i0 + 1];
    sky(g, look, s);
    // where every bird is now: the run, a slow swell through the flock, the turn, and the falcon
    const falcon = [s.fx, s.fy], reach = 360 * s.hunt, wave = s.turn * (1 + OVER), out = [Math.cos(UP) - Math.cos(WAY), Math.sin(UP) - Math.sin(WAY)];
    const swell = ([x, y]) => [x + 34 * Math.sin(y / 520 + t * 0.55) * settle, y + 40 * Math.sin(x / 610 - t * 0.42) * settle];
    const F = range(N, (i) => { const a = A[i], b = B[i], h = a[2] + wrap(b[2] - a[2]) * u, k = smooth(clamp((wave - late[i]) / OVER)), p = add(swell([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]), out, 330 * Math.max(0, wave - late[i] - OVER * 0.35)); return { p, h: h + (UP - WAY) * k + 0.05 * Math.sin(t * 1.9 + i * 2.4), k }; });
    // the red bird breaks each rule in turn, and puts it right
    const c = mod((t + s.lag) / 4.6, 1), slip = smooth(part(c, 0.08, 0.4)) * (1 - smooth(part(c, 0.54, 0.76))), r = F[RED], mid = seven.reduce((m, j) => add(m, F[j].p, 1 / 7), [0, 0]), first = F[seven[0]].p, home = r.p, wayIn = unit(sub(mid, home)), mean = r.h;
    if (s.red > 0) { r.p = add(add(add(r.p, sub(first, home), 0.56 * slip * s.room), wayIn, -175 * slip * s.stay), [Math.cos(r.h + 1.2), Math.sin(r.h + 1.2)], 26 * slip * s.match); r.h += slip * (1.02 * s.match + 0.35 * s.stay); }
    if (reach > 1) for (const b of F) { const q = clearOf(b.p, falcon, reach), z = clearOf(add(b.p, [Math.cos(b.h), Math.sin(b.h)], 6), falcon, reach), d = sub(z, q), bend = clamp(1.4 - dist(q, falcon) / (reach * 3.2)); b.h += wrap(Math.atan2(d[1], d[0]) - b.h) * bend; b.p = q; }
    const v = env.view ?? [-1e5, -1e5, 1e5, 1e5], seen = (p) => p[0] > v[0] - 60 && p[0] < v[2] + 60 && p[1] > v[1] - 60 && p[1] < v[3] + 60, beat = (i) => mod(t * 2.1 + hash(i, 71), 1), big = clamp((46 / px - 40) / 40);
    // birds farther off, flying with the same neighbors
    for (const [k, size, tone] of [[1, 34, 0.62], [2, 41, 0.42]]) specks(g, F.flatMap((b, i) => { const q = add(b.p, polar(48 + 95 * hash(i, 80 + k), hash(i, 82 + k) * TAU + b.h)); return seen(q) ? [[q[0], q[1], b.h + 0.12 * spread(i, k), beat(i + 500 * k)]] : []; }), { size, fine: big > 0, color: mix(look.coal, look.ground, tone + 0.22 * big), alpha: 1 - 0.55 * s.seven });
    const heat = range(5, () => []); F.forEach((b, i) => { if (i === RED && s.red > 0.5) return; if (!seen(b.p)) return; const w = Math.sin(Math.PI * b.k) ** 0.7; heat[Math.round(4 * w)].push([b.p[0], b.p[1], b.h, beat(i) * (1 - w)]); b.w = w; });
    marks(g, look, s, F, seven, r, { slip, mid, mean, home, first });
    if (big < 1) heat.forEach((list, k) => list.length && specks(g, list, { size: 53 + 3 * k, color: mix(look.coal, look.carmine, k / 4) }));
    if (big > 0) F.forEach((b, i) => { if (i !== RED && seen(b.p)) starling(g, look, b.p, b.h, beat(i), { alpha: big * (seven.includes(i) ? 1 : 1 - 0.45 * s.seven), i, red: b.w }); });
    if (s.red > 0) { const tall = lerp(1.7, 1, big); starling(g, look, r.p, r.h, beat(RED), { red: 1, size: tall, i: RED, alpha: clamp(s.red * 2) }); }
    if (s.fy < 2200) hawk(g, look, falcon, -TAU / 4 - 0.85 * clamp(s.fx / 900, -1, 1), t);
  },
  notes: {
    answer: "Each starling follows a few habits: keep from bumping its neighbors, fly the way they fly, and stay near them. It watches only about seven birds. When one turns, those beside it copy it, then the birds beside them do. The turn passes through the flock so fast that a thousand birds seem to move as one.",
    meet: [
      ["Starlings at dusk", "On winter evenings starlings gather over the place where they will sleep. The largest flocks hold hundreds of thousands of birds."],
      ["Crowds in films", "In 1986 Craig Reynolds gave these three rules to simple birds inside a computer and they flocked. The bats in Batman Returns were made this way."],
      ["Schools of fish", "Fish keep the same kind of distance. They see their neighbors, and they feel them through a line of sensors along each side."],
      ["Walking through a station", "People in a busy hall also steer by whoever is nearest. Lanes going each way appear without anyone planning them."],
    ],
    number: ["7", "About how many neighbors each starling pays attention to, however big the flock is."],
    wrong: ["A leader steers the flock.", "Among starlings any bird can start a turn, often one near the edge. The others only copy the birds beside them."],
    about: { name: "Flocking", wiki: "https://en.wikipedia.org/wiki/Flocking" }, see: ["animals/ant-trail", "animals/waggle-dance", "animals/predators-and-prey"],
  },
};

/** A low sun with thin cloud across it. It goes down as the story starts. */
function sky(g, look, s) {
  const y = -60 + 3300 * s.sun; if (s.sun < 0.98) { g.circle([400, y], 800, { fill: g.linear([400, y - 800], [400, y + 800], [[0, mix(look.ember, look.honey, 0.45)], [1, look.ember]]) }); }
  const pale = mix(look.ground, look.bone, 0.3); for (const [x, q, w, h] of [[-900, -640, 1500, 24], [900, 470, 1700, 30], [-1300, 860, 1300, 22], [1300, -330, 900, 14], [300, 1180, 2100, 34], [-200, -1230, 1700, 26]]) g.poly(mark([[x - w, q + 12], [x - w * 0.3, q - 8], [x + w * 0.35, q + 10], [x + w, q - 6]], h, 12), { fill: pale, alpha: 0.75 });
}

/** What the red bird is minding: its room, the way the others fly, the middle of its neighbors, or all seven of them. */
function marks(g, look, s, F, seven, r, { slip, mid, mean }) {
  const red = look.carmine;
  if (s.room > 0.01) {
    const list = [r, ...seven.map((j) => F[j])], close = F[seven[0]].p, d = dist(r.p, close), away = unit(sub(r.p, close)), push = 1.5 * Math.max(0, 1 - d / ROOM);
    g.with({ alpha: s.room }, () => { list.forEach((b, i) => g.circle(b.p, ROOM / 2, { fill: alpha(i ? look.bone : red, i ? 0.42 : 0.16), stroke: i ? look.bone : red, width: i ? 1.2 : 1.8 })); if (push > 0.06) g.arrow(add(r.p, away, 30), add(r.p, away, 30 + 84 * push), { stroke: red, width: 3.2, head: 14, alpha: clamp((push - 0.06) * 6) }); });
  }
  if (s.match > 0.01) g.with({ alpha: s.match }, () => {
    const ahead = (b, a, z) => [polar(a, b.h, b.p), polar(z, b.h, b.p)]; g.line(seven.map((j) => ahead(F[j], 20, 66)), { stroke: look.ink, width: 1.6, dash: [5, 4] }); g.line(ahead(r, 20, 74), { stroke: red, width: 2.6 });
    if (slip > 0.05) { const turn = range(13, (i) => polar(48, lerp(r.h - 0.12, mean + 0.1, i / 12), r.p)); g.with({ alpha: clamp((slip - 0.05) * 5) }, () => { g.line(turn.slice(0, 12), { stroke: red, width: 3 }); g.arrow(turn[9], turn[12], { stroke: red, width: 3, head: 13 }); }); }
  });
  if (s.stay > 0.01) { const to = unit(sub(mid, r.p)), pull = dist(mid, r.p); if (slip > 0.03) g.arrow(add(r.p, to, 30), add(r.p, to, 30 + 0.42 * pull * slip), { stroke: red, width: 3.2, head: 14, alpha: s.stay * clamp((slip - 0.03) * 6) }); }
  if (s.seven > 0.01) g.line(seven.map((j, k) => { const u = smooth(part(s.seven, k * 0.08, 0.4 + k * 0.08)); return [r.p, P(r.p, F[j].p, u)]; }), { stroke: red, width: 2.4, alpha: clamp(s.seven * 5) });
}

/** Starlings too small for feathers, as many as you like: [x, y, heading, wingbeat]. Eight wing positions are drawn once and shared. */
const FORMS = [1, 3].map((n) => range(8, (b) => { const f = 0.5 + 0.5 * Math.cos((b / 8) * TAU), w = (x, y) => [x - (1 - f) * y * 0.28, y * (0.6 + 0.4 * f)], half = [[11.8, 0], [8.8, 1.2], [6.4, 1.9], [4.5, 2.1], w(6.3, 4.6), w(6.5, 7.6), w(4.2, 12.6), w(-3.4, 20.4), w(-3.2, 14.6), w(-3.1, 10), w(-4.1, 6), [-4, 2.4], [-6.2, 1.2], [-10.8, 2.6], [-10, 0]]; const all = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])]; return n > 1 ? all.flatMap((p, i) => [p, P(P(p, all[(i + 1) % all.length], 0.5), P(all[(i + all.length - 1) % all.length], all[(i + 2) % all.length], 0.5), -0.12)]) : all; }));
function specks(g, list, { size, color, alpha: a = 1, fine = false }) {
  const set = FORMS[fine ? 1 : 0], k = size / 40; g.poly(list.map(([x, y, h, beat = 0]) => { const c = Math.cos(h) * k, s = Math.sin(h) * k; return set[Math.floor(mod(beat, 1) * 8)].map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]); }), { fill: color, alpha: a });
}

/** A starling from below, 21 long and 40 across, in its spotted winter coat. */
const SPOTS = range(46, (i) => [lerp(-5, 7, hash(i, 91)), 2.3 * spread(i, 92), 0.16 + 0.16 * hash(i, 93)]);
function starling(g, look, at, rot, beat, { red = 0, alpha: a = 1, size = 1, i = 0 } = {}) {
  const f = 0.8 + 0.2 * Math.cos(TAU * beat), back = 2.2 * (1 - f) * 5, tone = (c) => mix(c, look.carmine, red), dark = tone(look.coal), wing = tone(mix(look.coal, look.tawny, 0.34)), pale = red > 0.5 ? mix(look.carmine, look.bone, 0.5) : mix(look.coal, look.tawny, 0.75), O = { stroke: red > 0.5 ? shade(look.carmine, -0.5) : look.edge, width: 1.1 };
  g.with({ at, rot, scale: 1.1 * size, alpha: a }, () => {
    for (const k of [-1, 1]) {
      const w = (x, y) => [x - (back * y) / 20, y * k * f], tip = w(-3.4, 20.4);
      g.poly([...through([w(4.4, 1.4), w(6.3, 4.4), w(6.5, 7.6), w(4.2, 12.6), tip], 6), ...through([tip, w(-3.2, 14.6), w(-3.1, 10), w(-4.1, 6), w(-3.6, 1.6)], 6)], { fill: wing, ...O });
      g.poly([...through([w(4.4, 1.4), w(6.3, 4.4), w(6.5, 7.6), w(4.2, 12.6), tip], 6), ...through([tip, w(2.4, 11.4), w(3.4, 7), w(2.2, 1.6)], 6)], { fill: dark });
      g.line([...range(6, (j) => [w(3.3 - j * 0.15, 9.8 - j * 0.35), w(-3.1 + j * 0.1, 17.8 - j * 1.75)]), ...range(4, (j) => [w(2.6, 6.8 - j * 1.4), w(-3.7, 7.6 - j * 1.6)])], { stroke: pale, width: 0.8, alpha: 0.75 });
    }
    g.poly([[-5, -1.2], [-10.8, -2.5], [-10.1, 0], [-10.8, 2.5], [-5, 1.2]], { fill: wing, ...O }).line([[[-5.5, 0], [-10, 0]], [[-5.5, 0.7], [-10.3, 1.4]], [[-5.5, -0.7], [-10.3, -1.4]]], { stroke: pale, width: 0.7, alpha: 0.7 });
    g.poly([[8.6, -0.7], [11.8, 0], [8.6, 0.7]], { fill: red > 0.5 ? shade(look.carmine, -0.45) : look.coal, ...O });
    g.poly(through([[9.4, 0], [8.4, -1.5], [6.2, -1.9], [3, -2.7], [-1.5, -2.5], [-5.6, -1.3], [-6.4, 0], [-5.6, 1.3], [-1.5, 2.5], [3, 2.7], [6.2, 1.9], [8.4, 1.5]], 5, true), { fill: g.radial([1, 0], 9, [[0, shade(dark, 0.14)], [0.6, dark], [1, dark]], [2.5, -0.9]), ...O });
    g.poly(SPOTS.filter(([x, y]) => (x - 0.6) ** 2 / 38 + (y * y) / 4.8 < 0.95).map(([x, y, r]) => range(5, (j) => polar(r * (1 + 0.5 * (x < 0)), (j / 5) * TAU, [x, y]))), { fill: look.bone, alpha: 0.85 });
  });
}

/** A peregrine falcon from below: long pointed wings, a dark hood and fine bars. Drawn larger than life beside the starlings. */
function hawk(g, look, at, rot, t) {
  const f = 0.93 + 0.07 * Math.cos(t * 5), body = mix(look.bone, look.tawny, 0.12), slate = mix(look.coal, look.river, 0.42), O = { stroke: look.edge, width: 1.4 };
  g.with({ at, rot, scale: 2.5 }, () => {
    for (const k of [-1, 1]) {
      const w = (x, y) => [x, y * k * f], front = through([w(9, 3), w(15, 12), w(15.5, 20), w(8, 34), w(-9, 53)], 8), rear = through([w(-9, 53), w(-6.4, 38), w(-3, 24), w(-6, 12), w(-7, 3.4)], 8), shape = [...front, ...rear];
      g.poly(shape, { fill: mix(slate, look.bone, 0.3), ...O }); g.with({ clip: shape }, () => { g.line(range(15, (j) => through([w(14 - j * 0.6, 6 + j * 3.4), w(4 - j * 0.7, 8 + j * 3.1), w(-10, 7 + j * 3.4)], 5)), { stroke: slate, thick: 0.9, alpha: 0.85 }); g.poly([...front, ...through([w(-9, 53), w(3.4, 35), w(10.4, 20), w(10, 11), w(5, 3)], 8)], { fill: slate }); });
    }
    const tail = [[-12, -4], [-33, -5.8], [-34.4, 0], [-33, 5.8], [-12, 4]]; g.poly(tail, { fill: body, ...O }).with({ clip: tail }, () => g.line(range(6, (j) => [[-15 - j * 3.5, -7], [-15.4 - j * 3.5, 7]]), { stroke: slate, thick: 1.4 }));
    const trunk = through([[22, 0], [19, -4], [12, -6.2], [2, -7.2], [-8, -5.2], [-15, -3], [-17, 0], [-15, 3], [-8, 5.2], [2, 7.2], [12, 6.2], [19, 4]], 6, true); g.poly(trunk, { fill: body, ...O });
    g.with({ clip: trunk }, () => { g.line(range(9, (j) => through([[6 - j * 2.7, -8], [4.6 - j * 2.7, 0], [6 - j * 2.7, 8]], 5)), { stroke: slate, thick: 0.6, alpha: 0.8 }); g.poly(through([[24, -5], [14, -7], [10.5, -4.6], [14.6, -2.4], [15.4, 0], [14.6, 2.4], [10.5, 4.6], [14, 7], [24, 5]], 5), { fill: slate }); });
    g.poly(through([[20.6, -1.5], [24.6, -0.8], [26, 0], [24.6, 0.8], [20.6, 1.5]], 5, true), { fill: look.honey, ...O, width: 1 });
  });
}
