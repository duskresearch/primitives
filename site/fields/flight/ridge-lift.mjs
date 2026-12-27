// A long hill cut open at y = 0, with the wind blowing toward +x. 12 units are one meter, for the glider and for the air.
// The wind over the hill is solved exactly, so every climb rate, every arrow and the edge of the good air come out of one formula.
import { cloud, glider, hull, land, near, pose, push, ridge, SIZE, stream, tree } from "./parts.mjs";
import { clamp, hash, lerp, part, phase, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";

const H = 320, WIDE = 380, U = 12, SINK = 0.7, DEEP = 1050, SPAN = 0.3;
const hill = ridge({ h: H, wide: WIDE }), A = -H + Math.sqrt(0.25 * H * H + WIDE * WIDE), Q = H * (A + H);
const top = (x) => -hill.top(x), up = (x, z) => (-2 * Q * x * (A + z)) / (x * x + (A + z) ** 2) ** 2; // how fast the air climbs at x, z, as a part of the wind
/** The highest place at x where air in a wind of W still rises as fast as the glider sinks, or the ground. */
function ceiling(x, W) {
  const g = top(x) + 7, k = SINK / Math.max(W, 0.01); if (x >= 0) return g;
  const c = Math.max(A + g, -x / Math.sqrt(3)), best = up(x, c - A); if (best <= k) return g;
  let lo = c, hi = 6000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; up(x, m - A) > k ? (lo = m) : (hi = m); }
  return lerp(g, lo - A, smooth(part(best / k, 1, 1.12)));
}
/** Outline of the air that rises faster than the glider sinks: [x, z]. */
function strip(W) {
  const k = SINK / Math.max(W, 0.01), rises = (x) => x < 0 && up(x, Math.max(top(x), -x / Math.sqrt(3) - A)) > k, rough = range(121, (i) => -1300 + i * 10.8).filter(rises), over = [], under = [];
  if (!rough.length) return [];
  const edge = (out, inn) => { for (let i = 0; i < 24; i++) { const m = (out + inn) / 2; rises(m) ? (inn = m) : (out = m); } return inn; }, x0 = edge(rough[0] - 10.8, rough[0]), x1 = edge(rough.at(-1) + 10.8, rough.at(-1));
  const xs = range(97, (i) => lerp(x0, x1, (1 - Math.cos((i / 96) * Math.PI)) / 2)); // closest together at both ends, where the outline turns back
  for (const x of xs) {
    const g = A + top(x) + 2, c = Math.max(g, -x / Math.sqrt(3)); let lo = c, hi = 6000; for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2; up(x, m - A) > k ? (lo = m) : (hi = m); } over.push([x, lo - A]);
    let b = g; if (up(x, g - A) < k) { let p = g, q = c; for (let i = 0; i < 26; i++) { const m = (p + q) / 2; up(x, m - A) > k ? (q = m) : (p = m); } b = q; } under.push([x, b - A]);
  }
  return [...over, ...under.reverse()];
}
/** Heights of a glider that climbs at x for `every` seconds between marks. */
const climbing = (x, z, W, every, n) => range(n, () => { const at = z; for (let i = 0; i < every * 10; i++) z += (up(x, z) * W - SINK) * U * 0.1; return at; });
const START = 285, LOW = 350, TRAIL = climbing(-350, START, 6, 8, 9), FALL = range(5, (k) => LOW + (k + 1) * 3 * SINK * U);

// ---- The country
const wavy = (y) => 1 + 0.075 * Math.sin(y * 0.0062) * smooth(part(y, 0, 260)), ground = (x, y) => top(x) * wavy(y);
const XS = [...range(13, (i) => -2700 + i * 160), ...range(49, (i) => -768 + i * 32), ...range(12, (i) => 860 + i * 165)], YS = range(11, (i) => (i * DEEP) / 10), TOPX = XS.indexOf(0);
const fields = (x, y, look) => { const hilly = Math.abs(x) < 640, i = Math.floor((x + (hash(Math.floor(y / 210)) - 0.5) * 300) / 320), j = Math.floor(y / 210), q = hash(i * 7 + j * 13, 3); return hilly ? mix(look.grass, look.dope, 0.1 + 0.12 * (top(x) / H)) : q > 0.66 ? mix(look.grass, look.dope, 0.55) : q > 0.36 ? shade(look.grass, -0.1) : mix(look.grass, look.cream, 0.22); };
function side(g, w, look, env, i0, i1) {
  const step = i0 < i1 ? 1 : -1; if (step < 0) for (let i = i0; i > i1; i--) rows(i - 1); else for (let i = i0; i < i1; i++) rows(i);
  function rows(i) {
    const x0 = XS[i], x1 = XS[i + 1];
    for (let j = YS.length - 2; j >= 0; j--) {
      const y0 = YS[j], y1 = YS[j + 1], z = [ground(x0, y0), ground(x1, y0), ground(x1, y1), ground(x0, y1)], p = [w.p([x0, y0, z[0]]), w.p([x1, y0, z[1]]), w.p([x1, y1, z[2]]), w.p([x0, y1, z[3]])];
      const X = p.map((q) => q[0]), Y = p.map((q) => q[1]); if (!near(env, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y))) continue;
      const nx = -(z[1] - z[0]) / (x1 - x0), ny = -(z[3] - z[0]) / (y1 - y0), n = Math.hypot(nx, ny, 1), c = w.tone([nx / n, ny / n, 1 / n], fields((x0 + x1) / 2, (y0 + y1) / 2, look), 0);
      g.poly(p, { fill: c, stroke: c, width: 1 });
    }
  }
}
const TREES = range(46, (i) => { const lee = i % 2, x = lee ? 420 + 900 * hash(i * 3) : -560 - 1100 * hash(i * 3), y = 90 + (DEEP - 130) * hash(i * 5); return { x, y, h: 58 + 34 * hash(i * 7), kind: hash(i * 11) > 0.6 ? 1 : 0, tint: hash(i * 13) }; }).filter((q) => q.x > 0 || q.y > 560 || q.x < -1250).sort((a, b) => b.y - a.y);
const SHEEP = [[-268, 26], [-236, 60], [-292, 50], [-180, 34], [-418, 30], [-318, 610], [-262, 660], [-346, 700], [-210, 730]];
function sheep(g, w, look, [x, y], i) {
  const p = w.p([x, y, ground(x, y)]), f = i % 3 ? 1 : -1;
  g.line([[[p[0] - 3.4, p[1] - 4], [p[0] - 3.4, p[1]]], [[p[0] + 3.2, p[1] - 4], [p[0] + 3.2, p[1]]]], { stroke: look.edge, thick: 1.3 });
  g.ellipse([p[0], p[1] - 6.6], 7, 4.4, { fill: look.cream, stroke: look.edge, width: 0.8 }).ellipse([p[0] + 7.4 * f, p[1] - 8.2], 2.7, 2.1, { fill: look.edge }, 0.4 * f);
}

// ---- The windsock. Pilots count about 3 knots of wind for each of its five stripes that stands out straight.
const POLE = [28, 40, 112], SEG = 19;
const sockLine = (W, t = 0) => { const n = (W * 1.944) / 3, z = ground(POLE[0], POLE[1]) + POLE[2], out = [[POLE[0] + 6, z]]; for (let i = 0; i < 5; i++) { const a = rad(80 * (1 - smooth(clamp(n - i))) + 2.6 * Math.sin(t * 5 - i * 0.9) * clamp(W / 3)), p = out.at(-1); out.push([p[0] + SEG * Math.cos(a), p[1] - SEG * Math.sin(a)]); } return out; };
function windsock(g, w, look, W, t) {
  const at = ([x, z]) => w.p([x, POLE[1], z]), z = ground(POLE[0], POLE[1]), L = sockLine(W, t).map(at), r = [9.5, 8.7, 7.9, 7.1, 6.3, 5.6], N = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(5, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; });
  g.line([at([POLE[0], z - 2]), at([POLE[0], z + POLE[2] + 11])], { stroke: look.edge, thick: 5, cap: "butt" }).line([at([POLE[0], z - 2]), at([POLE[0], z + POLE[2] + 11])], { stroke: look.cream, thick: 3, cap: "butt" });
  for (let i = 4; i >= 0; i--) { const e = (k, s) => [L[k][0] + N[k][0] * r[k] * s, L[k][1] + N[k][1] * r[k] * s], c = i % 2 ? look.cream : look.dope; g.poly([e(i, -1), e(i + 1, -1), e(i + 1, 1), e(i, 1)], { fill: c, stroke: look.edge, width: 1.1 }).poly([e(i, 0.25), e(i + 1, 0.25), e(i + 1, 1), e(i, 1)], { fill: shade(c, -0.2) }); }
  g.ellipse(L[0], 3, r[0], { fill: shade(look.dope, -0.5), stroke: look.edge, width: 1.1 }, Math.atan2(N[0][1], N[0][0]) - Math.PI / 2);
}

// ---- The glider, its flight and the marks it leaves
const LOOP = { x: -330, b: 120, y: 520, l: 380, z: 560 };
const lap = (q) => [LOOP.x + LOOP.b * Math.sin(2 * q), LOOP.y + LOOP.l * Math.sin(q), LOOP.z];
/** Where the glider is and how it is turned. On its laps it always turns away from the hill, with its nose held a little into the wind. */
function flying(s, t) {
  const bob = Math.sin(t * 0.9), z = lerp(s.gz, ceiling(s.gx, s.W), s.rest), landed = s.rest * clamp((z - top(s.gx) - 7) / 40) + (1 - s.rest), home = { at: [s.gx, s.gy, z + 2.4 * bob * landed], yaw: s.gyaw, roll: s.groll + 1.5 * Math.sin(t * 0.7) * landed };
  if (s.tour <= 0) return home;
  const q = t * 0.42 - 1.15, turnAt = (v) => Math.atan2(LOOP.l * Math.cos(v), -(2 * LOOP.b * Math.cos(2 * v) - 190)), a = turnAt(q), rate = (turnAt(q + 0.02) - turnAt(q - 0.02)) / 0.04, P = lap(q), k = smooth(s.tour);
  return { at: home.at.map((v, i) => lerp(v, P[i], k)), yaw: lerp(home.yaw, (a * 360) / TAU, k), roll: lerp(home.roll, clamp(rate * 26, -40, 40), k) };
}
/** The outline of a cloud of page points. */
const around = (pts) => { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const h = []; for (const p of L) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); }; return [...half(s), ...half(s.reverse())]; };
const BODY = (() => { const at = hull({}, SIZE.glider.body).at; return range(23, (i) => at(i / 22)); })();
/** Where the glider was: its shape cut from pale paper. k is how far the paper has faded into the sky. */
function ghost(g, w, look, at, yaw, a, k) {
  if (a < 0.01) return; const q = pose(w, { at, yaw, scale: SPAN }), P = (p) => w.p(q.pt(p)), z = (y) => 11 + Math.abs(y) * 0.052, wing = (d) => [[-14, 0], [-6, 285], [0, 299], [8, 297], [23, 0]].map(([x, y]) => P([x, y * d, z(y)])), fill = mix(look.cream, look.ground, k), rings = BODY.map(([x, r, hi, lo]) => range(12, (i) => { const v = (i / 12) * TAU; return P([x, r * Math.cos(v), (hi + lo) / 2 + ((hi - lo) / 2) * Math.sin(v)]); }));
  const shape = [[P([158, 0, 4]), P([170, 0, 54]), P([196, 0, 54]), P([196, 0, 4])], [[172, 0], [178, 52], [193, 52], [197, 0], [193, -52], [178, -52]].map(([x, y]) => P([x, y, 54])), ...rings.slice(1).map((r, i) => around([...rings[i], ...r])), wing(1), wing(-1)];
  for (const s of shape) g.poly(s, { stroke: mix(look.steel, look.ground, 0.2 + 0.5 * k), width: 2.2, alpha: a }); for (const s of shape) g.poly(s, { fill, stroke: fill, width: 0.4, alpha: a });
}
const rides = (s) => { const h = (ceiling(s.gx, s.W) - top(s.gx) - 7) / U; return h > 0.5 ? `The glider rides ${Math.round(h)} meters above the slope` : "The glider is on the ground"; };
const eye = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });

export default {
  live: true, still: 1.2,
  ask: "A glider has no engine, and it is always sinking. How can it stay up all day beside a hill?",
  opening: { yaw: 34, pitch: 13, W: 6, gx: -350, gy: 40, gz: 505, gyaw: 8, groll: -24, blow: 1, lie: 1, low: 14, gh: 0, trail: 0, air: 0, row: 0, zone: 0, hoops: 0, tour: 0, rest: 0 },
  frame: [-900, -800, 1500, 860], tall: [-620, -760, 760, 900],
  title: { set: { gh: 1 }, at: "tr", frame: [-640, -720, 900, 600], tall: [-520, -660, 400, 600], room: [0, 0, 1, 1], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "In still air a glider sinks the whole time. The pale ones show where it was 3, 6, 9, 12 and 15 seconds ago.", at: "l",
      set: { yaw: 4, pitch: 10, W: 0, blow: 0, lie: 0, gz: LOW, gyaw: -64, groll: 0, gh: 1 }, frame: [-458, -490, 214, 176], tall: [-452, -520, 204, 220] },
    { say: "Now the wind blows, and a long hill stands in its way. The air has to go up and over.", at: "tr",
      set: { yaw: 0, pitch: 5, lie: 0, gz: 440, gyaw: -67, groll: 0 }, frame: [-820, -600, 1400, 640], tall: [-480, -600, 620, 700] },
    { say: "Close to the slope the air climbs 3 meters every second. The glider still sinks 70 centimeters through it in that second, so it ends up 2.3 meters higher.", at: "tl",
      set: { yaw: 0, pitch: 5, lie: 0, gz: START, gyaw: -67, groll: 0, air: 1 }, frame: [-540, -440, 350, 225], tall: [-486, -450, 248, 330] },
    { say: "Higher up, the air hardly notices the hill and climbs more slowly. When it climbs only as fast as the glider sinks, the glider stops rising.", at: "r",
      set: { yaw: 0, pitch: 5, lie: 0, gz: ceiling(-350, 6), gyaw: -67, groll: 0, low: 735, trail: 1, air: 1 }, frame: [-585, -960, 510, 670], tall: [-566, -950, 330, 670] },
    { say: "Behind the top, the same air runs back down. A glider that drifts over there is carried down with it.", at: "tl",
      set: { yaw: 0, pitch: 5, lie: 0, gx: 330, gz: 330, gyaw: -67, groll: 0, row: 1 }, frame: [-430, -480, 1000, 520], tall: [-230, -500, 640, 700] },
    { say: "So the good air is one long strip in front of the hill. The pilot flies back and forth inside it, and always turns away from the slope.", at: "tr",
      set: { yaw: 50, pitch: 17, hoops: 1, tour: 1, gz: 560 }, frame: [-1010, -900, 1240, 830], tall: [-900, -860, 800, 860] },
    { say: "The hill sends the air up faster than the glider sinks.", size: "l", at: "tr",
      set: { yaw: 26, pitch: 9, gz: 410, gyaw: 16, groll: -16 }, frame: [-500, -520, 420, 300], tall: [-470, -540, 290, 380] },
  ],
  play: { say: "Lower the tip of the windsock and find the weakest wind that still holds the glider up. Then drag the glider over the top.", at: "tr",
    set: { yaw: 0, pitch: 5, lie: 0, gx: -380, gyaw: -67, groll: 0, rest: 1, zone: 1 }, frame: [-850, -870, 1320, 850], tall: [-780, -880, 1200, 1040] },
  handles: [
    { key: "W", min: 1, max: 7.7, label: "Wind, in meters a second", from: 8, value: (s) => `${s.W.toFixed(1)} meters a second. ${rides(s)}`, at: (s, env) => { const p = sockLine(s.W).at(-1); return eye(s, env).p([p[0], POLE[1], p[1]]); } },
    { key: "gx", min: -720, max: 400, label: "Where the glider flies, from in front of the hill to behind it", from: 8, value: (s) => rides(s), at: (s, env) => eye(s, env).p([s.gx, s.gy, ceiling(s.gx, s.W)]), drag: (p) => clamp(p[0], -720, 400) },
  ],
  draw(g, s, env) {
    const look = g.look, warm = mix(look.cream, look.dope, 0.14), t = env.t, w = eye(s, env, g), F = flying(s, t);
    for (const [x, y, d, k] of [[602, -520, 200, 4], [860, -760, 360, 7]]) if (near(env, x - d, y - d, x + d, y + d)) cloud(g, look, [x + 14 * Math.sin(t * 0.08 + k), y], d, { seed: k });
    // the wind: six stripes, standing up against the cut, or lying side by side across the hill
    const w0 = 24, x1 = 2300, n = 210, wide = 52, line = (j) => range(n + 1, (i) => { const u = i / n, x = lerp(-2300, x1, u); return w.p([x, lerp(-6, 70 + (6 - j) * wide, s.lie), hill.z(x, lerp(s.low + (6 - j) * w0, 58, s.lie)) * (1 + (wavy(230) - 1) * s.lie)]); });
    const E = s.blow > 0.02 ? range(7, line) : null, wind = E && range(6, (j) => { const c = E[j].map((p, i) => [(p[0] + E[j + 1][i][0]) / 2, (p[1] + E[j + 1][i][1]) / 2]), T = [0]; for (let i = 1; i <= n; i++) { const X = lerp(-2300, x1, (i - 0.5) / n), z = hill.z(X, s.low + 60), v = Math.hypot(1 - Q / (X * X + (A + z) ** 2) + (2 * Q * X * X) / (X * X + (A + z) ** 2) ** 2, up(X, z)); T.push(T[i - 1] + (x1 + 2300) / n / Math.max(0.4, v)); } return { a: E[j], b: E[j + 1], c, T }; });
    // it comes in from the left like six strokes of a brush, one a little after the other
    const head = (j) => (((s.blow < 0.8 ? lerp(-1050, 500, s.blow / 0.8) : lerp(500, 2700, (s.blow - 0.8) / 0.2)) - [0.8, 0.25, 0, 0.55, 0.15, 1][j] * 300 * (1 - part(s.blow, 0.8, 1)) + 2300) / 4600) * n;
    const upto = (L, i, e) => { const k = Math.floor(e), f = e - k, at = (a, b) => (typeof a === "number" ? lerp(a, b, f) : a.map((v, m) => lerp(v, b[m], f))); return [...L.slice(i, k + 1), at(L[k], L[Math.min(n, k + 1)])]; };
    const split = n / 2, air = { t, speed: 130, gap: 86, long: 8 + 5 * s.W }, some = (i, j) => wind && stream(g, look, wind.map((q, m) => { const e = Math.min(j, head(m)), go = (L) => (e > i + 0.01 ? upto(L, i, e) : [L[i], L[i]]); return { a: go(q.a), b: go(q.b), c: go(q.c), T: go(q.T) }; }), air);
    // country from the back to the front: the far edge, the lee side and its air, then the slope that faces the wind
    g.line(XS.map((x) => w.p([x, DEEP, ground(x, DEEP)])), { stroke: look.edge, width: 3 });
    side(g, w, look, env, XS.length - 1, TOPX); for (const q of TREES) if (q.x > 0) plant(q);
    if (head(2) > split) some(split, n);
    const brow = YS.map((y) => { let b = null; for (let i = TOPX - 9; i <= TOPX + 6; i++) { const p = w.p([XS[i], y, ground(XS[i], y)]), q = p[1] + p[0] * slopeOf(w); if (b === null || q < b.q) b = { q, p }; } return b.p; });
    if (Math.abs(s.yaw) > 1) g.line(brow, { stroke: look.edge, width: 1.5, alpha: 0.7 });
    side(g, w, look, env, TOPX, 0); for (const q of TREES) if (q.x < 0) plant(q);
    function plant({ x, y, h, kind, tint }) { const p = w.p([x, y, ground(x, y)]); if (near(env, p[0] - h, p[1] - h, p[0] + h, p[1] + 8)) { g.shadow([p[0] + h * 0.12, p[1] + 1], h * 0.26, h * 0.07, 0.5); tree(g, look, p, h, { kind, tint, lean: 0.1 + 0.035 * s.W + 0.03 * Math.sin(t * 1.5 + x) * clamp(s.W / 4) }); } }
    SHEEP.forEach((q, i) => q[1] > 100 && sheep(g, w, look, q, i));
    // the strip of good air is a long tunnel along the hill, held open by hoops. It is laid from the near end to the far one
    const Z = s.hoops > 0 ? strip(s.W).filter((_, i) => i % 3 === 0) : [], reach = 1000 * smooth(s.hoops), loop = (y) => Z.map(([x, z]) => w.p([x, y, z * wavy(y)])), ys = [1000, 750, 500, 250, 0];
    const hoop = (y) => { const a = part(reach, y, y + 150 - y * 0.15); if (a > 0 && Z.length) { const L = loop(y); g.line([...L, L[0]], { stroke: look.steel, thick: 7.4, alpha: 0.7 * a }).line([...L, L[0]], { stroke: warm, thick: 5, alpha: a }); } };
    if (reach > 1) g.poly(range(Math.ceil(reach / 8) + 1, (i) => loop(Math.min(reach, i * 8))), { fill: warm, alpha: 0.42 * part(reach, 0, 320) });
    for (const y of ys) if (y > 380) hoop(y);
    if (reach > 1 && head(2) > split) some(split, n); // the air behind the top again, so the tunnel does not dull it
    const cut = range(161, (i) => { const x = lerp(-2700, 2675, i / 160); return x; }).concat(range(60, (i) => -590 + i * 20)).sort((a, b) => a - b).map((x) => w.p([x, 0, top(x)]));
    land(g, look, cut, env.view[3] + 400, { bands: 8, step: 24, seed: 3 });
    if (s.lie < 0.5 || s.W < 9) windsock(g, w, look, s.W, t);
    if (s.zone > 0) { const Z = strip(s.W).map(([x, z]) => w.p([x, 0, z])); if (Z.length > 6) g.poly(Z, { fill: warm, alpha: 0.5 * s.zone }).line([...Z, Z[0]], { stroke: warm, width: 2.2, alpha: s.zone }); }
    some(0, split); SHEEP.forEach((q, i) => q[1] <= 100 && sheep(g, w, look, q, i));
    if (s.hoops > 0) g.line(range(97, (i) => w.p(lap((i / 96) * TAU))), { stroke: look.steel, width: 2.4, dash: [9, 7], alpha: smooth(part(s.hoops, 0.5, 1)) });
    // marks: where it was while sinking, and while climbing
    if (s.gh > 0) FALL.forEach((z, i) => ghost(g, w, look, [s.gx, s.gy, z], F.yaw, s.gh * smooth(part(z - s.gz, 6, 30)), 0.12 + i * 0.14));
    if (s.trail > 0) TRAIL.forEach((z, i) => ghost(g, w, look, [-350, s.gy, z], F.yaw, s.trail * smooth(part(s.gz - z, 8, 34)), 0.5 - 0.045 * i));
    if (s.row > 0) for (let i = 0; i < 13; i++) { const x = -600 + i * 100, z = hill.z(x, 86), v = up(x, z) * s.W * 30 * smooth(part(s.row, i * 0.045, i * 0.045 + 0.4)); push(g, look, w.p([x, 0, z - v / 2]), [0, -v], { thick: 15 }); }
    glider(w, look, { at: F.at, yaw: F.yaw, roll: F.roll, pitch: 1, scale: SPAN }); w.done();
    for (const y of ys) if (y <= 380) hoop(y);
    // one second of rising air, one second of sinking, and what is left. 32 units on the page are 1 meter, and 70 on the high screen, where the pushes are small
    if (s.air > 0) {
      const K = lerp(32, 70, s.trail) * s.air, thick = lerp(11, 17, s.trail), r = up(F.at[0], F.at[2]) * s.W, [x, y] = w.p([s.gx, s.gy, s.gz]), xa = x - lerp(122, 184, s.trail), xb = xa + lerp(26, 42, s.trail);
      push(g, look, [xa, y], [0, -r * K], { thick, color: shade(look.stream, -0.3) }); push(g, look, [xb, y - r * K], [0, SINK * K], { thick });
      if (r - SINK > 0.05) push(g, look, [x + 62, y], [0, -(r - SINK) * K], { thick: 11, color: look.cream });
      const say = (v, X, Y, anchor) => g.label(`${v < 0.95 ? Math.round(v * 100) + " cm" : +v.toFixed(1) + " m"}`, [X, Y], { size: env.tall ? 13 : 17, bold: true, anchor, halo: true, alpha: smooth(part(s.air, 0.6, 1)) });
      say(r, xa, y + 17 * g.px, "middle"); say(SINK, xb, y - r * K - 8 * g.px, "middle"); if (r - SINK > 0.05) say(r - SINK, x + 62, y + 17 * g.px, "middle");
    }
  },
  notes: {
    answer: "Wind that meets a long hill has to climb over it. In front of the slope the air rises several meters every second, while a glider sinks through it at less than one. So the glider goes up. Pilots call this ridge lift, and they stay up by flying back and forth along the slope.",
    meet: [
      ["Kill Devil Hills", "In October 1911 Orville Wright hung over a sand dune in a strong wind for 9 minutes and 45 seconds, with no engine. Nobody beat it for almost ten years."],
      ["Gulls on a cliff", "A gull that hangs still above a sea cliff without a wingbeat is gliding down through air that is coming up."],
      ["Hang gliders", "Pilots wait at the top of a slope for wind that blows straight at it. Wind along the slope, or from behind, gives them nothing to ride."],
      ["Windsocks", "Many windsocks have five stripes. As a rule of thumb, each one that stands out straight means 3 more knots of wind. Fully straight means 15 knots or more, about 28 kilometers an hour."],
    ],
    number: ["0.7 m/s", "How fast a good glider sinks. Any air that climbs faster than that will carry it up."],
    wrong: ["The wind blows against the glider and holds it up.", "The glider flies through the air as it always does, and always downward. The whole body of air around it is going up."],
    about: { name: "Orographic lift", wiki: "https://en.wikipedia.org/wiki/Orographic_lift" }, see: ["flight/thermal", "flight/glide-ratio", "weather/sea-breeze"],
  },
};
/** Tilt of the ridge line on the page, to find the brow of the hill as the eye sees it. */
const slopeOf = (w) => { const a = w.p([0, 0, 0]), b = w.p([0, 100, 0]); return Math.abs(b[0] - a[0]) < 1 ? 0 : -(b[1] - a[1]) / (b[0] - a[0]); };
