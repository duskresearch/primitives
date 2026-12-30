import { TAU, clamp, hash, lerp, mod, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { boat, lay, pose, sheet, stream } from "./parts.mjs";

// Seen from above, like a chart. The wind blows toward +x, from the harbor at x = 0 to the start at x = D. On a phone the harbor is at the top, and `swing` turns the chart so the sails are seen from the side.
// One number, how far the boat has sailed, gives its place and its heading. The sail angle comes from the heading, so the sails flap by themselves in the middle of a turn.
const D = 1800, WIDE = 620, kept = new Map();
const keep = (k, f) => { if (!kept.has(k)) { if (kept.size > 60) kept.clear(); kept.set(k, f()); } return kept.get(k); };
/** The camera: p takes a point on the sea to the page, back takes a page point to the sea. */
const eye = (s, tall) => {
  const yaw = tall ? -90 + s.swing : s.yaw, a = rad(yaw), c = Math.cos(a), n = Math.sin(a), k = Math.sin(rad(s.pitch)), m = Math.cos(rad(s.pitch));
  return { yaw, p: (x, y, z = 0) => [x * c - y * n, -(x * n + y * c) * k - z * m], back: ([X, Y]) => [c * X - (n * Y) / k, -n * X - (c * Y) / k] };
};
/** A zigzag at one angle to the wind. The first leg goes `leg` of the way to the harbor, the others twice that, and the last one turns when it can point straight at the harbor. */
const route = (leg, ang) => keep(`r${leg.toFixed(4)},${ang.toFixed(2)}`, () => {
  const tn = Math.tan(rad(ang)), pts = [[0, 0]]; let q = 0, y = 0, sg = 1;
  for (let i = 0; i < 16; i++) { const a = leg - sg * y, b = (1 - q - sg * y) / 2, d = Math.min(a, b); q += d; y += sg * d; pts.push([q, y]); if (b <= a) break; sg = -sg; }
  pts.push([1, 0]);
  const W = pts.map(([u, v]) => [D - u * D, v * D * tn]), cum = [0]; for (let i = 1; i < W.length; i++) cum.push(cum[i - 1] + Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]));
  const L = cum.at(-1), raw = (d) => { let i = 1; while (i < W.length - 1 && cum[i] < d) i++; const u = clamp((d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)); return [lerp(W[i - 1][0], W[i][0], u), lerp(W[i - 1][1], W[i][1], u)]; };
  // the boat rounds each corner: its place is the mean of the path a little before and a little after
  const at = (d) => { const r = Math.min(95, (leg * L) * 0.45, Math.max(0.5, Math.min(d, L - d))), a = Math.max(0, d - r), b = Math.min(L, d + r), sum = [0, 0]; for (let i = 1; i < W.length; i++) { const u = Math.max(a, cum[i - 1]), v = Math.min(b, cum[i]); if (v <= u) continue; const m = raw((u + v) / 2); sum[0] += m[0] * (v - u); sum[1] += m[1] * (v - u); } const A = raw(a), B = raw(b); return { p: [sum[0] / (b - a), sum[1] / (b - a)], h: (Math.atan2(B[1] - A[1], A[0] - B[0]) * 180) / Math.PI }; };
  return { L, at, turns: pts.length - 2, corner: W[1], bend: at(cum[1]).p, path: range(241, (i) => at((L * i) / 240).p) };
});
/** The angle to the wind that puts the first corner `amp` out to the side. */
const angle = (s) => clamp((Math.atan2(s.amp, s.leg * D) * 180) / Math.PI, 35, 66);
/** Boat speed in knots by angle to the wind, for an ordinary cruising boat in a fresh breeze. Each turn costs about 12 seconds. */
const knots = (ang) => 6.6 * (1 - Math.exp(-(ang - 32) / 8)), minutes = (leg, ang) => { const r = route(leg, ang); return ((r.L / D) * 1000) / (knots(ang) * 0.5144 * 60) + r.turns * 0.2; };
const clock = (m) => { const q = Math.round((m * 60) / 5) * 5; return `${Math.floor(q / 60)} min ${String(q % 60).padStart(2, "0")} s`; };
const turns = (s) => { const n = route(s.leg, angle(s)).turns; return `${n} turn${n === 1 ? "" : "s"}`; };
const blob = (cx, cy, r, seed, n = 110) => range(n, (i) => { const a = (i / n) * TAU, q = r * (1 + 0.13 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 5 + seed * 2.3)); return [cx + q * 0.82 * Math.cos(a), cy + q * 1.12 * Math.sin(a)]; });
const sea = { flood: "sea" };

export default {
  ask: "How can a sailboat reach a harbor that lies straight into the wind?",
  live: true, still: 0.62,
  opening: { yaw: 0, swing: 0, pitch: 56, leg: 1 / 6, amp: 300, go: 0, point: 1, band: 0, arc: 0, gain: 0, plan: 0, was: 0, tell: 0 },
  frame: [-660, -420, 2560, 780], tall: [-480, -780, 960, 2480],
  title: { ...sea, at: "bl", room: [0, 0, 1, 1], set: { yaw: -24, swing: -27, pitch: 50, go: 0.72 }, frame: [-400, -330, 1440, 900], tall: [-560, -470, 960, 1290] },
  beats: [
    { ...sea, say: "The harbor is one kilometer away, straight into the wind. Point the boat at it and the sails flap like flags. Nothing pushes, so the boat stops.", at: "bl", room: [0, 0, 1, 1], set: { yaw: -38, swing: -22, pitch: 35, point: 0 }, frame: [-580, -610, 2160, 1500], tall: [-830, -520, 1190, 1650] },
    { ...sea, say: "Turn the bow aside, about 45 degrees from the wind. Now the sails fill, and the boat drives ahead on a slant.", at: "l", set: { swing: -30, go: 0.1, arc: 1 }, frame: [1370, -418, 520, 490], tall: [-960, 860, 580, 640] },
    { ...sea, say: "The slant takes it off to one side, so it has to come back. The bow swings through the wind. For a moment the sails flap, and the boat coasts.", at: "r", room: [0, 0, 0.66, 1], set: { yaw: -20, swing: -33, pitch: 42, go: 1 / 6, band: 266 }, frame: [1300, -150, 400, 410], tall: [-850, 560, 450, 560] },
    { ...sea, say: "Then the wind fills the sails from the other side, and they pull again. This turn is called a tack.", at: "br", set: { swing: 26, pitch: 48, go: 0.265 }, frame: [1090, -370, 700, 470], tall: [500, 480, 570, 720] },
    { ...sea, say: "Part of every slant points at the harbor. Sail 10 meters along it, and the boat is 7 meters closer.", at: "bl", set: { swing: 26, pitch: 52, go: 4 / 9, gain: 1 }, frame: [800, -330, 1100, 640], tall: [130, 440, 880, 900] },
    { ...sea, say: "Short legs or long legs, the way is equally long. But every turn costs the boat some speed, so sailors turn as seldom as they can.", at: "bl", set: { pitch: 58, go: 0.95, leg: 0.092, amp: 165.6, was: 1 }, frame: [-660, -430, 2560, 800], tall: [-480, -560, 960, 2150] },
    { ...sea, say: "Each slant brings the boat closer, and the last reaches the harbor.", size: "l", at: "bl", room: [0, 0, 1, 1], set: { yaw: -30, swing: 28, pitch: 40, go: 0.925 }, frame: [-780, -570, 1500, 940], tall: [-450, -620, 900, 1180] },
  ],
  play: { ...sea, say: "Drag the first corner. Can you get the boat to the harbor in under 9 minutes?", at: "bl", set: { yaw: 0, swing: 0, pitch: 58, leg: 0.21, amp: 605, go: 0.56, plan: 1, was: 0, tell: 1 }, frame: [-660, -600, 2560, 1160], tall: [-640, -660, 1280, 2250] },
  handles: [{
    keys: ["leg", "amp"], ranges: [[0.09, 0.5], [115, WIDE]], label: ["Length of the first leg", "Distance out to the side"], from: 8, value: (s) => `${Math.round(angle(s))} degrees from the wind, ${turns(s)}, ${clock(minutes(s.leg, angle(s)))} to the harbor`,
    at: (s, env) => { const c = route(s.leg, angle(s)).bend; return eye(s, env.tall).p(c[0], c[1]); },
    drag: (p, s, env) => { const R = route(s.leg, angle(s)), q = eye(s, env.tall).back(p), x = q[0], y = q[1] + R.corner[1] - R.bend[1], tn = clamp(Math.max(20, y) / Math.max(40, D - x), Math.tan(rad(35)), Math.tan(rad(66))), leg = clamp((D - x) / D, 0.09, Math.min(0.5, WIDE / D / tn)); return { leg, amp: leg * D * tn }; },
  }],
  buttons: [{ name: "sail", label: "Sail it", from: 8, lasts: 21 }],
  draw(g, s, env) {
    const { look, t, tall, view, px } = env, cam = eye(s, tall), P = cam.p, w = space(g, { yaw: cam.yaw, pitch: s.pitch }), ang = angle(s), R = route(s.leg, ang);
    const run = env.since?.sail ?? Infinity, sailing = run < 1e6, far = R.L * (sailing ? Math.min(0.955, run / minutes(s.leg, ang)) : s.go), B = R.at(far);
    // deep water, darker toward the reader
    g.flood(g.linear([0, view[1]], [0, view[3]], [[0, shade(look.sea, 0.06)], [1, shade(look.sea, -0.2)]]));
    const cs = [[view[0], view[1]], [view[2], view[1]], [view[2], view[3]], [view[0], view[3]]].map(cam.back), xa = Math.min(...cs.map((q) => q[0])) - 60, xb = Math.max(...cs.map((q) => q[0])) + 60, ya = Math.min(...cs.map((q) => q[1])) - 60, yb = Math.max(...cs.map((q) => q[1])) + 60;
    // ripples, and the wind running over them. The water lies still behind the words on the second screen
    const vw = view[2] - view[0], vh = view[3] - view[1], calm = (q) => (tall || s.arc < 0.01 || q[0] > view[0] + vw * 0.36 || Math.abs(q[1] - view[1] - vh * 0.5) > vh * 0.13 ? 1 : 1 - s.arc);
    { const dx = 128, dy = 70, dark = [], pale = []; for (let j = Math.floor(ya / dy); j <= yb / dy; j++) for (let i = Math.floor(xa / dx); i <= xb / dx; i++) { const q = hash(i * 31 + j * 57); if (hash(i * 47 + j * 19) < 0.42) continue; const x = (i + q) * dx + 6 * Math.sin(t * 0.7 + q * 9), y = (j + hash(i * 7 + j * 3)) * dy, still = calm(P(x, y)), l = (9 + 13 * q) * still; if (still < 0.02) continue; (q > 0.72 ? pale : dark).push(range(12, (m) => { const u = m < 6 ? m / 6 : (12 - m) / 6; return P(x + (m < 6 ? 5 : 8.5) * still * Math.sin(u * Math.PI), y + (u - 0.5) * 3 * l); })); }
      g.poly(dark, { fill: shade(look.sea, -0.4), alpha: 0.42 }).poly(pale, { fill: look.haze, alpha: 0.5 }); }
    { const gap = 78, streaks = []; for (let j = Math.floor(ya / gap); j <= yb / gap; j++) { const q = hash(j * 13 + 5), y = (j + 0.5 + 0.4 * (q - 0.5)) * gap, T = 760 + 500 * q, l = 170 + 190 * hash(j * 29), off = mod(t * 210 + q * T * 7, T); if (Math.abs(y - s.band) < 74 || calm([view[0], P(1600, y)[1]]) < 0.5) continue; for (let x = Math.floor((xa - l) / T) * T + off; x < xb; x += T) streaks.push([P(x, y), P(x + l * 0.7, y - 3), P(x + l, y), P(x + l * 0.7, y + 3)]); } g.poly(streaks, { fill: look.cream, alpha: 0.13 }); }
    // the stream of wind that comes straight from the harbor
    const n = 60, edge = (o) => range(n + 1, (i) => [lerp(-1500, 3300, i / n), s.band + o]);
    stream(g, look, lay(keep(`b${s.band.toFixed(1)}`, () => sheet(edge(50), edge(-50))), ([x, y]) => P(x, y)), { t, speed: 210, gap: 120, long: 46 });
    island(g, w, look, P);
    // the way still to go, and the wake
    const cutAt = (far / R.L) * 240, i0 = Math.floor(cutAt), ahead = [B.p, ...R.path.slice(i0 + 1)].map((q) => P(...q)), behind = [...R.path.slice(0, i0 + 1), B.p];
    if (s.was > 0.01) g.line(route(1 / 6, 45).path.map((q) => P(...q)), { stroke: look.cream, thick: 9, dash: [26, 22], alpha: 0.8 * s.was, cap: "butt" });
    if (s.plan > 0.01 && ahead.length > 2) g.line(ahead, { stroke: look.cream, thick: 9, dash: [26, 22], alpha: 0.75 * s.plan, cap: "butt" });
    if (far > 2 && behind.length > 1) {
      const side = (k, inset = 0) => behind.map((q, i) => { const a = behind[Math.max(0, i - 1)], b = behind[Math.min(behind.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, age = far * (1 - i / (behind.length - 1)), wd = (15 + 11 * Math.sqrt(Math.min(1, age / 700))) * smooth(clamp(far / 200)) * (1 + 0.05 * Math.sin(i * 0.8 + k)) - inset; return P(q[0] - (k * wd * (b[1] - a[1])) / l, q[1] + (k * wd * (b[0] - a[0])) / l); });
      g.poly([...side(1), ...side(-1).reverse()], { fill: mix(look.haze, look.cream, 0.42), alpha: 0.85 });
      // foam: thick near the boat, broken up farther back
      const foam = [], gaps = [], step = 15; for (let k = 0; k * step < far - 4; k++) { const d = far - k * step, age = Math.min(1, (k * step) / 900), A = R.at(d), hh = rad(A.h), ax = [Math.cos(hh), -Math.sin(hh)]; for (let m = 0; m < 3; m++) { const q = hash(k * 7 + m * 131), v = (hash(k * 17 + m * 53) * 2 - 1) * (12 + 10 * Math.sqrt(age)) * clamp(far / 200), l = 7 + 15 * q, a = [A.p[0] - ax[1] * v, A.p[1] + ax[0] * v]; if (q > 0.86 - 0.08 * age) gaps.push([P(a[0], a[1]), P(a[0] + ax[0] * l * 0.8, a[1] + ax[1] * l * 0.8)]); else if (q > 0.36) foam.push([P(a[0], a[1]), P(a[0] + ax[0] * l, a[1] + ax[1] * l)]); } }
      g.line(gaps, { stroke: mix(look.sea, look.haze, 0.55), thick: 3, cap: "round" }).line(foam, { stroke: look.cream, thick: 4, cap: "round" }).line([side(1), side(-1)], { stroke: look.cream, thick: 5.5 });
    }
    if (s.gain > 0.01) { // what each stretch of the slant is worth, measured along the wind
      const step = 100 * Math.SQRT2, lines = []; for (let k = 0; k * step <= far; k++) { const q = R.at(k * step).p; lines.push([P(q[0], q[1]), P(q[0], 0)]); }
      g.line(lines, { stroke: look.cream, thick: 3, dash: [9, 9], alpha: s.gain * 0.95, cap: "butt" });
      const e = lerp(D, B.p[0], s.gain), one = smooth(clamp(s.gain * 2.4 - 1.4));
      for (let k = 0; k < 18; k++) { const a = D - k * 100, b = Math.max(e, a - 100); if (a <= e + 0.5) break; g.poly([P(a, 15), P(b, 15), P(b, -15), P(a, -15)], { fill: k % 2 ? look.dope : look.cream, stroke: look.edge, width: 1.3 }); }
      if (one > 0) {
        const a = R.at(step).p, b = R.at(step * lerp(1, 2, one)).p, mid = R.at(step * 1.5).p, k = 10.6; g.poly([P(a[0] + k, a[1] + k), P(b[0] + k, b[1] + k), P(b[0] - k, b[1] - k), P(a[0] - k, a[1] - k)], { fill: look.dope, stroke: look.edge, width: 1.3 });
        g.label("10 m", P(mid[0] + 68, mid[1] + 68), { size: 21, bold: true, color: look.cream, alpha: one }).label("7 m", P(D - 150, tall ? -128 : -86), { size: 21, bold: true, color: look.cream, alpha: one });
      }
    }
    const arc = Math.max(s.arc, s.tell); if (arc > 0.01) { const r = s.tell > s.arc ? 210 : 128, a1 = rad(ang) * arc, o = (q, k = r) => P(D - k * Math.cos(q), k * Math.sin(q)); g.line(range(25, (i) => o((a1 * i) / 24)), { stroke: look.dope, width: 4 }); const far = s.tell > s.arc, off = tall ? 104 : 78, side = [150 * Math.cos(a1) - off * Math.sin(a1), 150 * Math.sin(a1) + off * Math.cos(a1)]; g.label(`${Math.round(ang)}°`, far ? P(D - side[0], side[1]) : o(a1 * (tall && s.arc >= s.tell ? 0.46 : 0.5), r + (s.tell > s.arc ? 74 : tall ? 118 : 26)), { size: 19, bold: true, color: look.cream, alpha: arc }); }
    // the boat. Its sails lie along the wind until the bow is 16 degrees off it, then the sheets hold them.
    const h = B.h * s.point, slack = clamp(1 - Math.abs(h) / 16), out = clamp(h, -16, 16) + slack * 7 * Math.sin(t * 10), at = [B.p[0], B.p[1], 0], st = { at, heading: h, heel: 15 * clamp(h / 38, -1, 1), sheet: out, belly: lerp(0.11, 0.075, slack), wind: 6 * Math.sin(t * 5) };
    { const c = Math.cos(rad(h)), n1 = Math.sin(rad(h)), sh = (q) => { const x = q[0] * c + q[1] * n1 + at[0] + 24, y = -q[0] * n1 + q[1] * c + at[1] - 20; return P(x, y); }; g.poly(range(40, (i) => { const a = (i / 40) * TAU; return sh([165 * Math.cos(a), 50 * Math.sin(a)]); }), { fill: shade(look.sea, -0.5), alpha: 0.4 }); }
    boat(w, look, { ...st, show: "above" }); w.done(); flap(g, w, look, st, slack, t);
    if (s.tell > 0.01) { const q = tall ? P(-120, 430) : P(-330, -330); const m = minutes(s.leg, ang); g.label(clock(m), [q[0], q[1]], { size: tall ? 20 : 27, bold: true, color: m < 9 ? look.dope : look.cream, alpha: s.tell }).label(`${(R.L / D).toFixed(1)} km, ${turns(s)}`, [q[0], q[1] + 27 * px], { size: 15, color: look.cream, alpha: s.tell }); }
  },
  notes: {
    answer: "No sail can take a boat straight into the wind, because there it only flaps. But the boat can sail about 45 degrees to one side of it. So it sails a slant to one side, swings its bow through the wind, and sails a slant to the other. Each leg brings it closer, and the zigzag ends at the harbor. Sailors call this tacking.",
    meet: [["Mountain roads", "A road that is too steep to go straight up zigzags too. With the same slope all the way, twenty bends make it no longer than two."], ["Changing tack", "People say it when they try another way to reach the same goal. It comes from this turn."], ["Who gives way", "When two boats on opposite tacks come toward each other, the one with the wind on its left side keeps clear. A boat catching up from behind must keep clear on either tack."], ["Square-riggers", "Big ships with square sails often failed to get their bow through the wind. They turned the long way around instead, with the wind behind them, and lost ground each time."]],
    number: ["1.4×", "How much longer the zigzag is than the straight line, at 45 degrees to the wind. The number of turns makes no difference."],
    wrong: ["More turns make the trip longer.", "At the same angle to the wind, ten short legs add up to the same distance as two long ones. The turns cost time, because the boat slows down in each one."],
    about: { name: "Tacking (sailing)", wiki: "https://en.wikipedia.org/wiki/Tacking_(sailing)" }, see: ["flight/points-of-sail", "flight/keel"],
  },
};

/** The harbor: an island with a lighthouse, a cottage, trees and a wooden jetty. */
function island(g, w, look, P) {
  const C = [-430, 30], ring = (r, z = 0, sd = 1) => blob(C[0], C[1], r, sd).map(([x, y]) => P(x, y, z));
  if (!g.env || Math.max(...ring(260).map((q) => q[0])) < g.env.view[0] || Math.min(...ring(260).map((q) => q[1])) - 260 > g.env.view[3] || Math.max(...ring(260).map((q) => q[1])) < g.env.view[1]) return;
  g.poly(ring(262), { fill: mix(look.sea, look.haze, 0.3) }).poly(ring(232), { fill: mix(look.sea, look.haze, 0.62) }).poly(ring(208), { fill: look.cream });
  g.poly(ring(196), { fill: shade(look.wood, 0.12), stroke: look.edge, width: 1.1 }).poly(ring(190, 14), { fill: shade(look.grass, -0.24), stroke: look.edge, width: 1.1 }).poly(ring(150, 30, 1.4), { fill: look.grass, stroke: look.edge, width: 1 }).poly(ring(92, 46, 2), { fill: shade(look.grass, 0.16), stroke: look.edge, width: 1 });
  const [x, y] = [C[0] - 10, C[1] + 20], col = (i) => (i % 2 ? look.steel : look.cream), rr = (i) => 34 - i * 2.4;
  for (let i = 0; i < 5; i++) w.cone({ at: [x, y, 46 + i * 38], r: rr(i), top: rr(i + 1), h: 38, color: col(i), layer: 2 + i });
  w.cylinder({ at: [x, y, 236], r: 31, h: 7, color: look.steel, layer: 8 }); w.cylinder({ at: [x, y, 243], r: 16, h: 28, color: look.dope, layer: 9 }); w.cone({ at: [x, y, 271], r: 23, top: 1, h: 22, color: look.steel, layer: 10 });
  [[-70, 120, 1.1], [-108, 74, 0.8], [-20, 158, 0.9], [-96, -70, 1], [-56, -122, 0.85]].forEach(([a, b, k], i) => { w.cone({ at: [C[0] + a, C[1] + b, 26], r: 27 * k, top: 1, h: 66 * k, color: shade(look.grass, -0.36 + 0.05 * (i % 3)), layer: 1 }); });
  w.box({ at: [C[0] + 62, C[1] - 62, 28], size: [44, 66, 30], color: look.cream, layer: 1 });
  { const X = C[0] + 62, Y = C[1] - 62, z = 58, a = [X - 26, Y - 37, z], b = [X - 26, Y + 37, z], c = [X, Y + 37, z + 24], d = [X, Y - 37, z + 24], e = [X + 26, Y - 37, z], f = [X + 26, Y + 37, z]; w.face([a, b, c, d], { color: look.wood, layer: 1.5 }); w.face([e, f, c, d], { color: look.wood, layer: 1.5 }); w.face([a, e, d], { color: look.cream, layer: 1.4 }); w.face([b, f, c], { color: look.cream, layer: 1.4 }); }
  for (const x of [262, 346]) for (const y of [-141, -95]) w.cylinder({ at: [C[0] + x, y, 0], r: 5, h: 30, color: shade(look.wood, -0.3), layer: y < -120 ? 1.2 : 0.8 });
  for (let i = -3; i < 9; i++) w.box({ at: [C[0] + 166 + i * 21, -118, 10], size: [19, 40, 6], color: shade(look.wood, i % 2 ? 0.02 : 0.1), layer: 1 });
  w.done();
}

/** Slack sails in a headwind: folds run back through the cloth and the free edge whips, like a flag. */
function flap(g, w, look, st, slack, t) {
  const k = smooth(clamp(slack * 1.6)); if (k < 0.02) return;
  const Q = pose(w, { at: st.at, roll: st.heel, yaw: st.heading }), sg = Math.tanh(st.sheet / 5);
  const cloth = (luff, chord, twist, bow) => (u, v) => { const a = rad(st.sheet * bow + sg * twist * u), l = luff(u), c = chord(u), h = st.belly * c * sg * 4.4 * Math.min(1, v) ** 0.8 * (1 - Math.min(1, v)), x = c * v; return w.p(Q.pt([l[0] + x * Math.cos(a) - h * Math.sin(a), l[1] + x * Math.sin(a) + h * Math.cos(a), l[2]])); };
  const sails = [[cloth((u) => [-33, 0, lerp(62, 412, u)], (u) => 160 * (1 - u) ** 0.86 + 7, 9, 1), 11], [cloth((u) => [lerp(-164, -36, u), 0, lerp(40, 352, u)], (u) => 136 * (1 - u) ** 0.94 + 2, 6, 0.95), 0]], us = range(40, (i) => 0.02 + (0.94 * i) / 39), all = range(60, (i) => i / 59);
  sails.forEach(([S, whip], n) => {
    const wave = (u) => 0.055 * Math.sin(u * 8 - t * 9 + n * 2), free = (u) => (k * whip * Math.sin(Math.PI * u) ** 0.6 * (1.1 + Math.sin(u * 19 - t * 15 + n))) / (150 * (1 - u) + 8);
    if (whip) g.poly([...all.map((u) => S(u, 0.97)), ...[...all].reverse().map((u) => S(u, 1 + free(u)))], { fill: shade(look.cream, -0.06) }).line(all.map((u) => S(u, 1 + free(u))), { stroke: look.edge, width: 1.2 });
    for (let i = 0; i < 4; i++) {
      const c = mod(i / 4 + t * 0.9, 1), a = Math.sin(Math.PI * c) * k, half = 0.07, edge = (o) => (u) => S(u, clamp(c + wave(u) + o * Math.sin(Math.PI * u) ** 0.5, 0.01, whip ? 0.985 : 0.88));
      g.poly([...us.map(edge(-half)), ...[...us].reverse().map(edge(half * 0.4))], { fill: look.shadow, alpha: 0.3 * a }).poly([...us.map(edge(half * 0.4)), ...[...us].reverse().map(edge(half))], { fill: shade(look.cream, 0.5), alpha: 0.75 * a });
    }
  });
}
