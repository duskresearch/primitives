import { TAU, add, clamp, lerp, polar, rad, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { electron, finger, phone, plus, sheet } from "./parts.mjs";

// A phone, 2 units to the mm, with its glass, its grid and its case one above the other. x runs across the phone, y along it, z up.
const COLS = 11, ROWS = 25, STEP = 12, X = (i) => -60 + STEP * i, Y = (j) => -144 + STEP * j, WIRE = 1.7, DENT = 46;
/** Where a point in space lies on the page. */
const on = (yaw, pitch, [x, y, z = 0]) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)); return [x * c - y * s, -((x * s + y * c) * Math.sin(rad(pitch)) + z * Math.cos(rad(pitch)))]; };
/** A frame w by h with a point of space at (u, v) in it, as fractions from the left and the top. */
const see = (yaw, pitch, p, w, h, u = 0.5, v = 0.5) => { const c = on(yaw, pitch, p); return [c[0] - u * w, c[1] - v * h, w, h]; };
/** Every finger that touches: [x, y, how much it takes]. Wool keeps the finger too far away. */
const touches = (s) => [[s.fx, s.fy, s.down * lerp(1, 0.03, s.glove)], [-s.fx * 0.4 - 26, s.fy + 74 - s.fx * 0.3, s.two * s.down * lerp(1, 0.03, s.glove)]];
/** The share of its charge that the crossing at x, y has lost: the same law as the glass of the field page. */
const lost = (s, x, y) => clamp(touches(s).reduce((n, [a, b, k]) => n + 0.92 * k * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / 800), 0));
/** Where the phone finds fingers: around each crossing that is emptier than all its neighbors, the middle of what is missing there. The one nearest the first finger comes first. */
function found(s) {
  const all = []; for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const v = lost(s, X(i), Y(j)); if (v > 0.3) all.push([i, j, v]); }
  const low = []; for (const c of all.sort((a, b) => b[2] - a[2])) if (low.every((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) > 3.6)) low.push(c);
  return low.map(([ci, cj]) => { let m = 0, a = 0, b = 0; for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) { if (i < 0 || j < 0 || i >= COLS || j >= ROWS) continue; const v = lost(s, X(i), Y(j)); m += v; a += v * X(i); b += v * Y(j); } return [a / m, b / m, lost(s, a / m, b / m)]; })
    .filter(([x, y]) => touches(s).some(([a, b, k]) => k > 0.3 && Math.hypot(a - x, b - y) < 30)).sort((p, q) => Math.hypot(p[0] - s.fx, p[1] - s.fy) - Math.hypot(q[0] - s.fx, q[1] - s.fy));
}
const F = [6, 6], DY = -84, DP = 90, FULL = { yaw: -60, yawT: 26, pitch: 40 }, DEEP = { ...FULL, pitch: 34, grid: 78, gap: 1.5, glass: 128, dent: 1, scan: 0 };
const ang = (tall) => (tall ? 0.95 : 0.5);

export default {
  ask: "How does a phone feel your finger through glass?",
  live: true, still: 1.35,
  opening: { yaw: DY, yawT: 14, pitch: DP, grid: 12, gap: 1.2, glass: 14, fx: F[0], fy: F[1], down: 1, glove: 0, two: 0, side: 0, near: 1, scan: 0, dent: 0, spot: 0, ring: 0, halo: 60, drop: 0 },
  frame: see(DY, DP, [...F, 16], 190, 119, 0.6, 0.52), tall: see(14, DP, [...F, 16], 122, 190, 0.5, 0.5),
  title: { frame: see(DY, DP, [...F, 16], 190, 118.75, 0.68, 0.52), tall: see(14, DP, [...F, 16], 134, 236, 0.5, 0.6), at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "A fingertip rests on a sheet of glass. The glass doesn't bend, and there is no need to push.", set: { halo: 30 }, frame: see(DY, DP, [...F, 16], 112, 70, 0.62, 0.5), tall: see(14, DP, [...F, 16], 84, 118, 0.46, 0.45), at: "l", room: [0, 0, 1, 1] },
    { say: "Lift the glass, and there are wires, too fine and clear to see on a real phone. One set crosses over the other without touching it.", set: { ...FULL, grid: 40, gap: 20, glass: 122, down: 0, near: 0 }, frame: see(-60, 40, [0, 0, 60], 384, 240, 0.555, 0.635), tall: see(26, 40, [0, 0, 60], 216, 330, 0.5, 0.48), at: "tl", room: [0, 0, 1, 1] },
    { say: "Wherever two wires cross, charge gathers. Electrons in the upper wire crowd toward the plus charge in the lower one.", set: { yaw: -28, yawT: 22, pitch: 25, grid: 34, gap: 6, glass: 190, down: 0, near: 0, drop: 1 }, frame: see(-28, 25, [0, -144, 38], 40, 25, 0.42, 0.52), tall: see(22, 25, [0, -144, 38], 18, 25, 0.5, 0.84), at: "bl", room: [0, 0, 1, 1] },
    { say: "You are mostly salty water, and that carries electricity. Plus charge gathers in your fingertip and draws the electrons toward it, so less plus charge stays in the lower wire.", set: { yaw: -7, yawT: 7, pitch: 14, grid: 34, gap: 6, glass: 47, fx: 0, fy: -144, down: 1, side: 1, near: 0, drop: 1 }, frame: see(-7, 14, [0, -144, 42], 72, 45, 0.42, 0.6), tall: see(7, 14, [0, -144, 42], 34, 46, 0.42, 0.84), at: "br", room: [0, 0, 1, 1] },
    { say: "The phone checks the crossings one row at a time, many times a second. Under the finger, charge is missing.", set: { ...FULL, grid: 34, glass: 92, scan: 1, near: 0 }, frame: see(-60, 40, [0, 0, 52], 356, 222, 0.555, 0.635), tall: see(26, 40, [0, 0, 56], 200, 310, 0.5, 0.45), at: "tl", room: [0, 0, 1, 1] },
    { say: "Let each crossing sink as deep as the charge it has lost. The lowest point lies between the wires, so the phone knows the place more finely than its own grid.", set: { ...DEEP, near: 0, spot: 1, down: 1, glass: 150, drop: 1 }, frame: see(-60, 34, [...F, 58], 150, 94, 0.52, 0.5), tall: see(26, 34, [...F, 58], 92, 128, 0.5, 0.52), at: "bl", room: [0, 0, 1, 1] },
    { say: "Your finger robs the crossings beneath it, and the phone looks for the robbed ones.", size: "l", set: { yaw: -90, yawT: 0, pitch: 66, near: 0.12, ring: 1 }, frame: see(-90, 66, [0, 0, 16], 330, 170, 0.5, 0.5), tall: see(0, 66, [0, 0, 16], 176, 340, 0.5, 0.48), at: "tl" },
  ],
  play: { say: "Drag the finger and the dent follows. Then find a way to touch the glass without the phone noticing.", set: { ...DEEP, near: 0, spot: 1, ring: 0 }, frame: see(-60, 34, [0, 0, 74], 380, 238, 0.555, 0.635), tall: see(26, 34, [0, 0, 74], 212, 340, 0.5, 0.44), at: "tl", room: [0, 0, 1, 1] },
  choices: true, buttons: [
    { name: "glove", label: "Wool glove", from: 8, set: { glove: 1, two: 0 }, says: "The finger wears a wool glove. The dent is gone, and the phone finds nothing" },
    { name: "two", label: "Two fingers", from: 8, set: { two: 1, glove: 0 }, says: "Two fingers rest on the glass, and there are two dents" },
    { name: "bare", label: "One bare finger", from: 8, set: { two: 0, glove: 0 }, says: "One bare finger rests on the glass, and there is one dent" },
  ],
  handles: [{ keys: ["fx", "fy"], ranges: [[-48, 48], [-122, 116]], label: ["Place of the finger, across the phone", "Place of the finger, along the phone"], from: 8, keeps: true,
    value: (s) => { const f = found(s), at = (p) => `${Math.round((p[0] + 74) / 2)} millimeters from the left edge of the glass and ${Math.round((p[1] + 151) / 2)} from its bottom end`; return !f.length ? "The phone finds no finger" : f.length > 1 ? `Two dents. One is ${at(f[0])}, the other ${at(f[1])}` : `The deepest point is ${at(f[0])}`; },
    at: (s, env) => on(env.tall ? s.yawT : s.yaw, s.pitch, [s.fx, s.fy, s.glass + 2.6]),
    drag: (p, s, env) => { const yaw = rad(env.tall ? s.yawT : s.yaw), u = p[0], v = (-p[1] - (s.glass + 2.6) * Math.cos(rad(s.pitch))) / Math.sin(rad(s.pitch)); return { fx: clamp(u * Math.cos(yaw) + v * Math.sin(yaw), -48, 48), fy: clamp(-u * Math.sin(yaw) + v * Math.cos(yaw), -122, 116) }; } }],
  draw(g, s, env) {
    const { look: K, tall, t, view } = env, yaw = tall ? s.yawT : s.yaw, w = space(g, { yaw, pitch: s.pitch }), low = clamp((34 - s.pitch) / 9);
    g.flood(K.ground);
    if (s.drop < 1) { const c = space(g, { yaw, pitch: s.pitch, at: [0, 330 * s.drop * s.drop] }); phone(c, K, { inside: false }); c.done(); }
    this.grid(g, w, s, env, low);
    if (s.spot > 0) for (const f of found(s)) this.mark(g, w, s, K, f);
    if (s.glass < 150 || s.pitch > 0) { const v = space(g, { yaw, pitch: s.pitch }); sheet(v, K, { at: [0, 0, s.glass] }); v.done(); }
    if (s.ring > 0) { const c = found(s)[0] ?? [s.fx, s.fy], q = w.p([c[0], c[1], s.glass + 2.6]), R = lerp(120, 32, smooth(s.ring)) + 1.5 * Math.sin(t * 2.4), up = Math.sin(rad(s.pitch)); g.ellipse(q, R, R * up, { stroke: K.coral, width: 5, alpha: 0.25 * s.ring }).ellipse(q, R, R * up, { stroke: K.coral, width: 2.2, alpha: s.ring }); } // here you are
    // the finger: from above it slides in over the glass, from the side it comes down on it
    const flat = 1 - clamp(s.side * 2), T = touches({ ...s, down: 1, glove: 0, two: 1 }), a = ang(tall), away = 1 - s.down;
    if (s.side < 0.5) for (const [n, [x, y]] of T.entries()) {
      const k = n ? s.two : 1, off = 420 * (1 - (n ? s.two * s.down : s.down * flat)); if (k <= 0 || off > 410) continue;
      const at = w.p([x, y, s.glass + 2.6]), tip = add(add(at, polar(-9, a)), polar(off, a)), up = Math.sin(rad(s.pitch));
      g.shadow(add(tip, [18, 14 * up + 6]), 30, 24 * up, 0.55); 
      finger(g, K, { tip, angle: a, k: 1.9, press: s.down }); if (s.glove > 0) glove(g, K, tip, a, 1.9, s.glove);
    }
    if (s.side > 0) { const c = w.p([0, -144, s.glass + 2.6]); pad(g, K, add(c, [46 * (1 - smooth(clamp(s.side * 2 - 1))), -430 * (1 - s.side) ** 1.5]), s.side * s.down); }
  },
  /** Both sets of wires, and the charge where they cross. */
  grid(g, w, s, env, low) {
    const { look: K, t } = env, px = g.px, z = (x, y) => s.grid - DENT * s.dent * lost(s, x, y), fine = clamp((0.72 / px - 2.4) / 2) * clamp((low - 0.15) / 0.3), wire = mix(K.glass, K.charge, 0.35), D = s.dent;
    const strip = (pts, side, o) => { const a = pts.map(([x, y, q]) => w.p([x + side[0], y + side[1], q])), b = pts.map(([x, y, q]) => w.p([x - side[0], y - side[1], q])).reverse(); g.poly([...a, ...b], o); };
    const xs = D > 0 ? range(61, (i) => -66 + 2.2 * i) : [-66, 66], ys = D > 0 ? range(101, (i) => -147.5 + 2.95 * i) : [-147.5, 147.5];
    const quiet = 1 - 0.75 * s.near, haze = (j) => 1 - low * clamp((j + 0.2) / 3.4); // rows far behind the near one step back
    // rows, from the far one to the near one
    const run = (t * 7.5) % (ROWS + 7);
    for (let j = ROWS - 1; j >= 0; j--) {
      const y = Y(j), k = haze(j); if (k <= 0) continue; const d = run - j, lit = s.scan * (d < 0 ? clamp(d + 1) : Math.exp(-d / 0.7));
      strip(xs.map((x) => [x, y, z(x, y)]), [0, WIRE], { fill: alpha(mix(wire, K.ink, lit), (0.1 + 0.6 * lit) * quiet * k), stroke: alpha(mix(wire, K.ink, lit), (0.5 + 0.3 * D + 0.5 * lit) * quiet * k), width: 0.9 });
      if (lit > 0.03) g.beam(xs.map((x) => w.p([x, y, z(x, y)])), K.ink, { thick: 1.2, glow: 1.6, alpha: 0.7 * lit });
      for (let i = 0; i < COLS; i++) {
        const x = X(i), v = 1 - lost(s, x, y), at = [x, y, z(x, y)], here = s.near > 0 ? lerp(1, clamp(1.25 - Math.hypot(x - s.fx, y - s.fy) / s.halo), s.near) : 1; if (here <= 0) continue;
        const f = j < 4 ? fine : 0; if (f > 0) charges(g, K, w, at, s.gap, v, k * here * f);
        if (f < 1) { const c = w.p([x, y, at[2] + s.gap * 0.5]), r = 2 * (0.5 + 0.5 * v), a = (1 - f) * here * k * (0.1 + 0.9 * v) * (0.8 + 0.2 * lit); g.circle(c, r * 2.4, { fill: K.charge, alpha: 0.13 * a * (1 + 2.5 * lit) }).circle(c, r * (1 + 0.25 * lit), { fill: mix(K.charge, K.ink, 0.55 * lit), alpha: a }); }
      }
    }
    for (let i = 0; i < COLS; i++) { const x = X(i); strip(ys.map((y) => [x, y, z(x, y) + s.gap]), [WIRE, 0], { fill: alpha(wire, 0.1 * quiet), stroke: low > 0 ? undefined : alpha(wire, (0.5 + 0.3 * D) * quiet), width: 0.9 }); if (low > 0) { const o = (q) => ({ stroke: g.linear(w.p([x, -147, q]), w.p([x, -60, q]), [[0, alpha(wire, 0.9)], [1, alpha(wire, 0.1)]]), width: 1.1 }); g.line([[w.p([x - WIRE, -40, s.grid + s.gap]), w.p([x - WIRE, -147.5, s.grid + s.gap]), w.p([x + WIRE, -147.5, s.grid + s.gap]), w.p([x + WIRE, -40, s.grid + s.gap])]], o(s.grid + s.gap)); } }
  },
  /** The spot the phone works out, and a plumb line down to it from the finger. */
  mark(g, w, s, K, [x, y, v]) {
    const T = touches(s), [tx, ty] = Math.hypot(T[1][0] - x, T[1][1] - y) < Math.hypot(s.fx - x, s.fy - y) ? T[1] : T[0], a = w.p([tx, ty, s.glass]), b = w.p([x, y, s.grid - DENT * s.dent * v]), e = s.spot * s.dent, up = Math.sin(rad(s.pitch));
    g.line([a, b], { stroke: K.ink, width: 1.2, dash: [3, 4], alpha: 0.75 * e });
    g.with({ alpha: e }, () => g.ellipse(b, 5, 5 * up, { stroke: K.coral, width: 2.4 }).ellipse(b, 1.5, 1.5 * up, { fill: K.coral }));
  },
  notes: {
    answer: "A clear grid of wires hides under the glass of a touchscreen, and a little charge sits wherever two wires cross. Your finger conducts electricity, so it takes over part of the pull between the wires, and less charge gathers there. The phone checks every crossing, one row after another, and finds you where charge is missing.",
    meet: [["Winter gloves", "Wool holds your finger too far from the wires to rob them. Gloves made for phones have metal thread in the fingertips."], ["A sausage", "In South Korea, people have worked their phones with snack sausages on cold days. Anything salty and wet will do."], ["Raindrops", "Water conducts too, so a wet screen can feel touches that nobody made."]],
    number: ["1965", "The year Eric Johnson, an engineer in England, described a screen that feels a finger."],
    wrong: ["The screen feels you press.", "A phone's screen feels charge. A plastic pen pushed down hard does nothing, and a fingertip that barely lands is enough. Some older screens, as on the Nintendo DS, do feel a press."],
    about: { name: "Touchscreen", wiki: "https://en.wikipedia.org/wiki/Touchscreen" }, see: ["electricity/capacitor", "devices/fingerprint-sensor"],
  },
};

const HEX = [[0, 0], ...range(6, (i) => [Math.cos((i / 6) * TAU + 0.3), Math.sin((i / 6) * TAU + 0.3)])];
/** One crossing, close up: electrons under the upper wire, plus charge on the lower one. v is the share that stays. The rest climbs to the top of the wire, nearer the finger. */
function charges(g, K, w, [x, y, z], gap, v, k) {
  const r = 0.62, gone = (i) => smooth(clamp((1 - v) * 7 - (6 - i))), small = r / g.px < 5;
  HEX.forEach(([a, b], i) => { const m = gone(i), side = a >= 0 ? 1 : -1; plus(g, K, w.p([x + a * 1.35 + side * m * 5.5, y + b * 1.2, z + 0.75]), r, { k: k * (1 - m) }); });
  HEX.map(([a, b], i) => [a, b, gone(i)]).forEach(([a, b, m]) => { const out = Math.sin(m * Math.PI); electron(g, K, w.p([x + a * 1.35 + Math.sign(a || 1) * out * 1.6, y + b * 1.2 - out * 1.6, z + gap + lerp(-0.85, 0.85, m)]), r, { k, glow: small ? 0 : 0.35 }); });
}
/** A fingertip from the side, resting on the page point c, with plus charge gathered in its pad. */
function pad(g, K, c, k) {
  const A = -0.44, S = 1.9, shape = through([[-0.2, -1.4], [0.8, 2.8], [3.6, 6.2], [9, 8], [16, 8], [24, 6.6], [29, 6.2], [36, 7.2], [48, 8.2], [70, 8.6], [130, 9.4], [130, -9.6], [70, -8.8], [40, -8], [28, -7.8], [18, -7.5], [9, -7], [2.6, -5]], 10, true), low = [5 * Math.cos(A) - 7 * Math.sin(A), 5 * Math.sin(A) + 7 * Math.cos(A)];
  g.shadow(add(c, [5, 0.4]), 17, 2.4, 0.6 * k);
  g.with({ at: add(c, low, -S), rot: A, scale: S }, () => {
    g.poly(shape, { fill: g.linear([0, -9], [2, 9], [[0, shade(K.skin, 0.2)], [0.45, K.skin], [1, shade(K.skin, -0.42)]]), stroke: K.edge, width: 1.6 });
    const nail = through([[0.9, -3.4], [3, -5.6], [8, -7.5], [14.6, -7.9], [15.2, -7.2], [13, -6.4], [6, -4.9], [2.4, -3]], 8, true); g.poly(nail, { fill: mix(shade(K.skin, 0.3), K.shell, 0.4), stroke: shade(K.skin, -0.45), width: 1 });
    for (const [x, h] of [[27.4, 1], [29.6, 0], [31.6, 1.4]]) g.line(through([[x, 6.4 + h * 0.2], [x + 0.6, 4.4], [x - 0.2, 2.4 + h]], 6), { stroke: shade(K.skin, -0.45), width: 1, alpha: 0.7 });
    for (const [x, y] of [[1.7, 2.2], [3.5, 4.6], [6.6, 6.3], [10.2, 6.6], [13.8, 6.5]]) g.with({ at: [x, y], rot: -A }, () => plus(g, K, [0, 0], 0.52, { k: smooth(clamp(k * 2 - 1)) }));
  });
}
/** The finger of a knitted glove, pulled over a finger drawn by finger(). */
function glove(g, K, tip, a, k, on) {
  const wool = mix(K.shell, K.silicon, 0.25), off = 150 * (1 - smooth(on));
  g.with({ at: add(tip, polar(off, a)), rot: a, scale: k }, () => {
    const h = (x) => 11.2 * Math.sqrt(clamp(1 - (1 - clamp((x + 3) / 13)) ** 2)) + 0.012 * x, xs = [-3, -2.7, -2, -1, 0.5, 2.5, ...range(58, (i) => 5 + 2.4 * i)], shape = [...xs.map((x) => [x, -h(x)]), ...[...xs].reverse().map((x) => [x, h(x)])];
    g.poly(shape, { fill: g.linear([0, -11], [0, 11], [[0, shade(wool, 0.12)], [0.5, wool], [1, shade(wool, -0.4)]]), stroke: K.edge, width: 1.4 });
    g.with({ clip: shape }, () => { for (let r = -4; r <= 4; r++) g.line(range(62, (i) => { const x = -4 + i * 2.3, y = r * 2.7; return [[x, y - 1.2], [x + 1.7, y], [x, y + 1.2]]; }), { stroke: shade(wool, -0.38), width: 1, alpha: 0.75 }); });
  });
}
