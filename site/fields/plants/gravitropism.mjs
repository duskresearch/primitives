import { add, arc, clamp, dist, hash, lerp, mod, polar, rad, range, smooth, spread, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cells, root, seed, stem, tropic } from "./parts.mjs";
import { crescent, pair } from "./_seedling.mjs";

// A sunflower seedling in an upright glass dish, 13 cm across. 10 units are 1 mm. The dish is turned a quarter, then back, again and again.
// Everything is grown in the dish's own frame, where down is what changes, and then turned with the dish.
const R = 690, DOWN = Math.PI / 2, STEPS = [2.4, 2.5, 2.3, 2.1, 1.7], ENDS = STEPS.map((_, i) => STEPS.slice(0, i + 1).reduce((a, b) => a + b));
// time counts what happens: 0 to 1 it grows, 1 to 2 the dish turns, 2 to 3 it grows, 3 to 4 the dish turns back, and so on to 9
const grownAt = (time) => { const i = Math.floor(clamp(time, 0, 8.9999) / 2), f = clamp(time - 2 * i); return (i ? ENDS[i - 1] : 0) + STEPS[i] * f; };
const turnedAt = (time) => { const i = Math.floor(clamp(time, 0, 8.9999)), f = i % 2 ? smooth(time - i) : 0, k = Math.floor((i + 1) / 2); return i % 2 ? (k % 2 ? 90 * f : 90 * (1 - f)) : k % 2 ? 90 : 0; };
const tilted = (t) => { const i = ENDS.findIndex((e) => t < e); return i % 2 === 1 ? 90 : 0; };
const memo = new Map();
/** tropic() lays its path down four units at a time. This lets the tip creep forward instead: the same path, cut to its true length and measured out again from the tip, so only the first piece is short. */
function steady({ pts }, start, rate, t) {
  const L = 4 * Math.floor(start / 4) + rate * t, n = pts.length - 1, at = (l) => { const j = clamp(l / 4, 0, n + 1), e = Math.min(n - 1, Math.floor(j)); return [lerp(pts[e][0], pts[e + 1][0], j - e), lerp(pts[e][1], pts[e + 1][1], j - e)]; }, m = Math.ceil(L / 4 - 1e-6);
  const out = [pts[0], ...range(m, (i) => at(L - 4 * (m - 1 - i)))]; return { pts: out, tip: out.at(-1), L };
}
/** The seedling after t, with the dish turned by `last` degrees since `since`. */
function grown(t, since, last) {
  const key = `${t.toFixed(5)} ${since.toFixed(3)} ${last.toFixed(2)}`; if (memo.has(key)) return memo.get(key);
  const lean = Math.abs(last) > 170 ? Math.sign(last || 1) * 170 : last, tip = (q) => rad(q >= since ? lean : tilted(q));
  const out = { root: steady(tropic({ from: [0, 0], heading: DOWN, target: (q) => DOWN - tip(q), t, rate: 60, zone: 104, start: 60, sense: 0.042, calm: 1.35 }), 60, 60, t), shoot: steady(tropic({ from: [0, 0], heading: -DOWN, target: (q) => -DOWN - tip(q), t, rate: 47, zone: 100, start: 90, sense: 0.052, calm: 1.5 }), 90, 47, t) };
  if (memo.size > 60) memo.clear(); memo.set(key, out); return out;
}
const spin = (P, a) => { const c = Math.cos(a), s = Math.sin(a); return P.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
const SIDE = grown(ENDS[0], 1e9, 0), TIP = spin([SIDE.root.tip], rad(90))[0], BENT = grown(ENDS[1], 1e9, 0), BR = spin(BENT.root.pts, rad(90)), BS = spin(BENT.shoot.pts, rad(90)), KR = BR[Math.round(BR.length * 0.62)], KS = BS[Math.round(BS.length * 0.66)];
const RT = 11.5; // half the width of the root near its tip

export default {
  ask: "How does a root find its way down in the dark?",
  live: true, still: 1, thumb: 0, strip: [2, 4, 6, 8],
  opening: { time: 1, fall: 0, sig: 0, cells: 0, extra: 0, turn: 0, hot: 1 },
  frame: [-700, -690, 1400, 1440], tall: [-690, -700, 1380, 1420],
  title: { set: { time: 9 }, frame: [-520, -540, 1040, 1050], tall: [-540, -600, 1080, 1260], room: [0.37, 0.1, 1.04, 1.03], tallRoom: [-0.06, 0.06, 1.06, 0.78], at: "bl" },
  beats: [
    { say: "A sunflower seedling grows in a glass dish, root down and shoot up. An arrow on the glass marks which way is down.", set: {}, frame: [-330, -350, 660, 830], tall: [-300, -400, 600, 840], room: [0, 0.06, 1, 0.9], at: "bl" },
    { say: "Give the dish a quarter turn. Now the root points sideways, and for a moment it keeps going that way.", set: { time: 2 }, at: "bl", room: [0, 0.06, 1, 0.9] },
    { say: "Look inside the very tip. A cap of cells holds grains of starch, heavier than what they float in. They still lie where the bottom used to be.", set: { time: 2 }, frame: [TIP[0] - 4, TIP[1] - 13.5, 44, 27], tall: [TIP[0] - 3, TIP[1] - 19, 31, 38], at: "br", room: [0, 0.02, 1, 0.8] },
    { say: "In a few minutes they sink to the new bottom. That is how the root feels which way is down.", set: { time: 2, fall: 1 }, frame: [TIP[0] + 0.5, TIP[1] - 9, 28, 18], tall: [TIP[0] + 1, TIP[1] - 13, 21, 26], at: "br", room: [0, 0.02, 1, 0.8] },
    { say: "Where the grains settle, the cap sends out a signal. It runs back along the lower side of the root and slows growth there.", set: { time: 2.055, fall: 1, sig: 1, cells: 1 }, frame: [TIP[0] - 14, TIP[1] - 22, 122, 70], tall: [TIP[0] - 7, TIP[1] - 24, 74, 100], at: "tr" },
    { say: "The upper side keeps growing, and that pushes the tip down.", size: "l", set: { time: 3, fall: 0, cells: 1 }, frame: [KR[0] - 70, KR[1] - 78, 190, 172], tall: [KR[0] - 80, KR[1] - 75, 170, 215], at: "l" },
    { say: "The stem has grains too, but its cells answer the same signal the other way. The lower side grows faster, and the shoot turns up.", set: { time: 3, cells: 1 }, frame: [KS[0] - 150, KS[1] - 270, 330, 360], tall: [KS[0] - 140, KS[1] - 260, 290, 380], at: "l" },
    { say: "Every arrow marks a new down. The grains sink to whichever side is lowest, and the root turns after them each time.", set: { time: 9 }, frame: [-730, -720, 1460, 1490], tall: [-510, -690, 1020, 1440], at: "l" },
  ],
  play: { say: "Turn the dish any way you like and let it grow. Try to make the root grow up.", at: "r", set: { time: 5, extra: 1, turn: -62 }, tall: [-670, -700, 1340, 1450] },
  handles: [{ key: "turn", min: -180, max: 180, label: "Turn of the dish, in degrees", from: 9, value: (s) => { const d = Math.round(Math.abs(s.turn)); return d < 2 ? "The dish stands upright, and the root grows straight down" : `The dish is turned ${d} degrees to the ${s.turn > 0 ? "right" : "left"}. The root ${d > 120 ? "has hooked over and come back down" : "has bent back to down"}`; }, at: (s) => polar(R - 6, rad(s.turn - 48)) }],
  buttons: [{ name: "grow", label: "Let it grow", from: 9, lasts: 6, says: "The end of the root has bent around to point down, and the shoot has bent around to point up" }],
  draw(g, s, env) {
    const { look, view: V, t, px, since } = env, m = Math.min(V[2] - V[0], V[3] - V[1]), run = Number.isFinite(since?.grow) ? clamp(since.grow / 6) : 1;
    const base = grownAt(s.time), t1 = base + 3.6 * s.extra * run, deg = turnedAt(s.time) + s.turn, A = rad(deg), Q = grown(t1, s.extra > 0 ? base : 1e9, s.turn), pr = spin(Q.root.pts, A), ps = spin(Q.shoot.pts, A);
    if (m > 380) g.with({ alpha: clamp((m - 380) / 90) }, () => stand(g, look, V));
    dish(g, look, A, s, m, V);
    // ---- the coat it came out of, stuck to the glass where it fell off
    if (m > 420) seed(g, look, { at: turn([92, 26], A), rot: A + 2.5, empty: true, gape: 0.5, swell: 1, k: 0.92, alpha: smooth(clamp((m - 420) / 110)) });
    // ---- the shoot
    const n = ps.length, tip = ps.at(-1), aim = Math.atan2(tip[1] - ps[n - 4][1], tip[0] - ps[n - 4][0]) + DOWN, foot = g.linear(turn([0, -12], A), turn([0, -140], A), [[0, look.root], [1, look.stem]]);
    stem(g, look, [pr[3], pr[2], pr[1], ...ps], { r: [13.5, 12.5], hairs: 0.8, fill: foot });
    if (s.cells < 1 || m > 420) crescent(g, look, ps.slice(1), [13.5, 12.5], { gain: 1.9 });
    if (s.cells > 0 && m < 520) for (let i = 0; i < 6; i++) cells(g, look, ps, { r: 12.6, files: 6, size: 10, from: i * 30, to: i < 5 ? i * 30 + 30 : Q.shoot.L - 6, color: mix(mix(look.root, look.coral, 0.2), look.stem, i / 5), alpha: s.cells * clamp((520 - m) / 90), grains: i > 2 ? 2 : 0 });
    pair(g, look, { at: tip, rot: aim, L: 158, fat: 48, open: 0.86, green: 0.9, angle: 1.34, tip: 0.8 });
    // ---- the root
    fuzz(g, look, pr, px, Q.root.L);
    root(g, look, px > 0.29 ? pr : pr.slice(0, -4), { r: [13.5, RT], hairs: 0, cap: px > 0.29 });
    if (px > 0.3 || s.cells < 1) crescent(g, look, pr.slice(1, -6), [13.3, RT], { gain: 2, alpha: clamp((px - 0.14) / 0.16) });
    if (s.cells > 0 && m < 520) cells(g, look, pr, { r: RT * 0.98, files: 6, size: 7.4, from: 0, to: Q.root.L + 4 - lerp(40, 23, clamp((px - 0.22) / 0.08)), color: mix(look.root, look.coral, 0.2), alpha: s.cells * clamp((520 - m) / 90) });
    if (px < 0.4) cap(g, look, pr, s.fall, clamp((0.4 - px) / 0.1), px);
    if (s.sig > 0) signal(g, look, pr, s.sig, t);
    glass(g, look, m, V);
  },
  notes: {
    answer: "Cells at the tip of a root hold heavy grains of starch. The grains sink to whichever side is lowest, and that side sends a signal that slows growth on the lower side of the root. The upper side keeps stretching, so the root bends down. A shoot answers the same signal by growing faster, so it bends up. Steering by gravity is called gravitropism.",
    meet: [["A potted plant that fell over", "Leave it on its side and by the next day the soft tips point up. The old, woody part of the stem stays as it was."], ["Trees on a slope", "Most grow straight up and pay no attention to the angle of the ground. They follow gravity as closely as a builder's plumb line."], ["The space station", "In orbit the grains float about instead of sinking. Light takes over there: shoots grow toward the lamps and roots grow away from them, though some roots slant off to one side."], ["Fields of corn after a storm", "Young stalks that were flattened can lift themselves again. The joints on the stalk grow longer on the side that faces the ground."]],
    number: ["90°", "The corner a root leaves when its dish is given a quarter turn. The bend takes hours, but the grains that steer it settle in minutes."],
    wrong: ["Gravity pulls the root down.", "A root is far too stiff to sag like that, and shoots go the other way. The plant feels gravity, then grows its own bend."],
    about: { name: "Gravitropism", wiki: "https://en.wikipedia.org/wiki/Gravitropism" }, see: ["spacetime/equivalence-principle", "plants/phototropism", "animals/owl-hearing"],
  },
};
/** The wooden stand the dish turns in. */
function stand(g, look, V) {
  const wood = shade(look.soil, 0.1), a = rad(24), y0 = R * Math.cos(a), x0 = R * Math.sin(a), low = R + 62;
  g.shadow([0, low + 2], 560, 34, 0.55);
  const top = arc([0, 0], R + 3, Math.PI / 2 + a, Math.PI / 2 - a, 40), body = [[-x0 - 86, y0 + 6], ...top, [x0 + 86, y0 + 6], [x0 + 150, low], [-x0 - 150, low]];
  g.poly(body, { fill: g.linear([0, y0], [0, low], [[0, shade(wood, 0.12)], [1, shade(wood, -0.3)]]) });
  g.with({ clip: body }, () => { for (let i = 0; i < 9; i++) g.line(range(24, (j) => [lerp(-460, 460, j / 23), y0 + 16 + i * 14 + 5 * Math.sin(j * 0.5 + i * 1.7) + 0.00016 * (lerp(-460, 460, j / 23) + 90) ** 2 * (i - 3) * 0.3]), { stroke: shade(wood, i % 2 ? -0.4 : 0.22), width: 1, alpha: 0.5 }); g.line([[-x0 - 86, y0 + 9], [-x0, y0 + 6]], { stroke: shade(wood, 0.5), thick: 4, alpha: 0.6 }); });
  g.poly(body, { stroke: look.edge, width: 1.5 });
}
/** The dish: a shallow round of glass with clear jelly in it, and the arrows someone has drawn on the back to remember which way was down. */
function dish(g, look, A, s, m, V) {
  const gel = mix(look.ground, look.water, 0.13);
  g.circle([0, 0], R, { fill: mix(look.ground, look.water, 0.3), stroke: look.edge, width: 1.8 });
  g.circle([0, 0], R - 16, { fill: g.radial([0, 0], R - 16, [[0, mix(gel, look.water, 0.1)], [0.7, gel], [1, shade(gel, -0.28)]], [-190, -230]), stroke: shade(gel, -0.5), width: 1.4 });
  const near = clamp((m - 460) / 90); if (near <= 0) return;
  const pen = mix(look.ink, look.ground, 0.32), seen = [0, 1, 2, 3, 4];
  g.with({ rot: A }, () => seen.forEach((i) => {
    const k = near * clamp((s.time - (i ? 2 * i : -1)) * 3); if (k <= 0) return; const down = i % 2 ? 0 : Math.PI / 2, off = (i % 2 ? (i - 2) * -0.075 : (i - 2) * 0.075), p = polar(248, down + off * 2.6 + (i % 2 ? -0.32 : 0.34)), q = add(p, [Math.cos(down), Math.sin(down)], 64 * k), d = [Math.cos(down), Math.sin(down)], v = [-d[1], d[0]];
    const mark = [[p, add(add(p, d, 31 * k), v, 1.5), q]]; if (k > 0.7) mark.push([add(add(q, d, -19), v, 12), q, add(add(q, d, -21), v, -11)]);
    g.line(mark, { stroke: pen, thick: 5, cap: "round", join: "round" }); if (k > 0.5) g.type(String(i + 1), add(add(p, d, 34), v, -34), 40, { fill: pen, anchor: "middle", rot: down - Math.PI / 2, alpha: clamp((k - 0.5) * 3), italic: true });
  }));
}
/** What the glass in front does to the light. */
function glass(g, look, m, V) {
  if (m < 380) return; const k = clamp((m - 380) / 200);
  g.with({ alpha: k }, () => {
    g.line(arc([0, 0], R - 8, rad(-172), rad(-98), 60), { stroke: shade(look.water, 0.6), thick: 7, cap: "round", alpha: 0.8 }).line(arc([0, 0], R - 8, rad(-92), rad(-84), 14), { stroke: shade(look.water, 0.6), thick: 7, cap: "round", alpha: 0.7 }).line(arc([0, 0], R - 9, rad(12), rad(66), 40), { stroke: look.water, thick: 4, cap: "round", alpha: 0.5 });
    g.poly([...arc([0, 0], R - 34, rad(-165), rad(-112), 40), ...arc([110, 130], R - 34, rad(-117), rad(-160), 40)], { fill: look.ink, alpha: 0.045 });
  });
}
/** Fine hairs that stay where they grew. */
function fuzz(g, look, P, px, L) {
  if (px < 0.16) return; const all = [], short = P.length, first = dist(P[0], P[1]); for (let i = 0; i < 300; i++) { const q = 30 + i * 3.1, late = L - 112 - q; if (late <= 0) break; const k = smooth(late / 90), j = 1 + (q - first) / 4, b = P[Math.floor(j)], c = P[Math.min(short - 1, Math.floor(j) + 1)], d = i % 2 ? 1 : -1, v = [((c[1] - b[1]) / 4) * d, (-(c[0] - b[0]) / 4) * d], o = add(b, [c[0] - b[0], c[1] - b[1]], j % 1); all.push([add(o, v, 9), add(add(o, v, 11 + (9 + 13 * hash(i, 61)) * k), [v[1], -v[0]], 5 * spread(i, 62))]); }
  if (all.length) g.line(all, { stroke: look.root, width: 0.8, alpha: 0.4 * clamp((px - 0.16) / 0.2) });
}
/** The growth signal, on its way back along the lower side. */
function signal(g, look, P, k, t) {
  const back = [...P].reverse().slice(3, 34), low = back.map((p, i) => { const a = back[Math.max(0, i - 1)], b = back[Math.min(back.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return add(p, [-(b[1] - a[1]) / d, (b[0] - a[0]) / d], 6.6 * smooth((i + 1) / 4)); });
  for (let i = 0; i < 15; i++) { const u = mod(i / 15 + t * 0.09, 1), j = u * (low.length - 1), e = Math.min(low.length - 2, Math.floor(j)), p = [lerp(low[e][0], low[e + 1][0], j - e), lerp(low[e][1], low[e + 1][1], j - e) + 1.3 * spread(i, 5)], r = 1.55 * k * clamp(Math.min(u * 8, (1 - u) * 4)); if (r > 0.1) g.circle(p, r, { fill: look.ink, stroke: look.edge, width: 1 }); }
}

// ---- The tip up close. u runs back from the end of the tip, v from -1 to 1 across, both in the root's own frame, whose x axis points where the root points.
const LONG = 1.55 * RT, half = (u) => RT * Math.sqrt(Math.max(0, 1 - (1 - clamp(u / LONG)) ** 2)), at = (u, v) => [-u, v * half(u) + 0], TIER = [2.4, 7.4, 12.8, 18.4, 24], FILE = [-0.64, -0.215, 0.215, 0.64];
const HOLD = TIER.slice(0, -1).flatMap((u0, i) => FILE.slice(0, -1).map((v0, j) => cellAt(u0, TIER[i + 1], v0, FILE[j + 1], i * 7 + j)));
function cellAt(u0, u1, v0, v1, id) { const w = 0.05 * spread(id, 3), e = range(5, (i) => i / 4), ring = [...e.map((k) => at(lerp(u0, u1, k), v0)), ...e.map((k) => at(u1 + w, lerp(v0, v1, k))).slice(1), ...e.map((k) => at(lerp(u1, u0, k), v1)).slice(1), ...e.map((k) => at(u0 + w, lerp(v1, v0, k))).slice(1, -1)], c = ring.reduce((a, p) => [a[0] + p[0] / ring.length, a[1] + p[1] / ring.length], [0, 0]); return { ring, c, id }; }
const inset = (ring, c, d) => ring.map((p) => { const L = dist(p, c); return [c[0] + ((p[0] - c[0]) * (L - d)) / L, c[1] + ((p[1] - c[1]) * (L - d)) / L]; });
/** Lets the grains of one cell sink toward `down` until they rest on its wall and on each other. */
function settle(cell, down, seedNo) {
  const n = 6, wall = inset(cell.ring, cell.c, 0.42), rs = range(n, (i) => 0.46 + 0.16 * hash(i, cell.id + 2)); let P = range(n, (i) => add(cell.c, [spread(i, cell.id + seedNo) * 1.4, spread(i, cell.id + seedNo + 9) * 1.4])); const N = wall.length;
  let area = 0; for (let i = 0; i < N; i++) { const a = wall[i], b = wall[(i + 1) % N]; area += a[0] * b[1] - b[0] * a[1]; } const sg = Math.sign(area);
  for (let q = 0; q < 260; q++) {
    P = P.map((p) => add(p, down, 0.05 * (1 - q / 240)));
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const d = dist(P[i], P[j]) || 0.01, o = rs[i] + rs[j] - d; if (o > 0) { const v = [(P[i][0] - P[j][0]) / d, (P[i][1] - P[j][1]) / d]; P[i] = add(P[i], v, o / 2); P[j] = add(P[j], v, -o / 2); } }
    for (let i = 0; i < n; i++) for (let e = 0; e < N; e++) { const a = wall[e], b = wall[(e + 1) % N], L = dist(a, b) || 1, nx = (-(b[1] - a[1]) / L) * sg, ny = ((b[0] - a[0]) / L) * sg, d = (P[i][0] - a[0]) * nx + (P[i][1] - a[1]) * ny; if (d < rs[i]) P[i] = add(P[i], [nx, ny], rs[i] - d); }
  }
  return P.map((p, i) => ({ p, r: rs[i] }));
}
// before: sunk toward the end of the tip. after: sunk toward the side that a quarter turn has put at the bottom.
const BEFORE = HOLD.map((c) => settle(c, [1, 0], 1)), AFTER = HOLD.map((c) => settle(c, [0, -1], 1));
const LITTLE = (() => { const out = []; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = 3.2 + i * 5; out.push(cellAt(a + 0.4, a + 5.4, s > 0 ? 0.64 : -0.97, s > 0 ? 0.97 : -0.64, 60 + i + 20 * (s + 1))); } const F = range(9, (i) => -0.64 + i * 0.16); for (let i = 0; i < 26; i++) for (let j = 0; j < 8; j++) { const a = 24 + i * 2.5; if (a < 36) out.push(cellAt(a, a + 2.5, F[j], F[j + 1], 200 + i * 9 + j)); else out.push(cellAt(a, a + 2.5, F[j], F[j + 1], 200 + i * 9 + j)); } for (const s of [-1, 1]) for (let i = 0; i < 12; i++) for (const [p, q] of [[0.64, 0.8], [0.8, 0.97]]) { const a = 38.6 + i * 4; out.push(cellAt(a, a + 4, s > 0 ? p : -q, s > 0 ? q : -p, 500 + i * 5 + s)); } return out; })();
function cap(g, look, P, fall, A, px) {
  // [x, y] in the tip's own frame, x running back from the end as a negative number, to the page along the root's real path
  const n = P.length - 1, map = ([x, y]) => { const j = clamp(n + x / 4, 0.5, n - 0.001), e = Math.floor(j), a = P[Math.max(0, e - 1)], b = P[Math.min(n, e + 2)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = [lerp(P[e][0], P[e + 1][0], j - e), lerp(P[e][1], P[e + 1][1], j - e)], over = Math.max(0, x); y *= lerp(13.5, RT, smooth(j / n)) / RT; return [q[0] + ((b[0] - a[0]) / d) * over - ((b[1] - a[1]) / d) * y, q[1] + ((b[1] - a[1]) / d) * over + ((b[0] - a[0]) / d) * y]; };
  const line = [...range(41, (i) => LONG * (i / 40) ** 2), ...range(10, (i) => LONG + 5 * (i + 1))], outer = [...line.map((u) => at(u, -1)).reverse(), ...line.slice(1).map((u) => at(u, 1))].map(map), base = mix(look.root, look.petal, 0.1), wall = mix(look.root, look.soil, 0.46), back = map([-62, 0]), front = map([-20, 0]);
  g.with({ alpha: A }, () => {
    g.poly(outer, { fill: g.linear(front, back, [[0, wall], [0.55, wall], [1, alpha(wall, 0)]]) });
    for (const c of LITTLE) { const f = shade(mix(look.root, look.stem, 0.16 + 0.16 * hash(c.id, 4)), -0.02 - 0.1 * hash(c.id, 5)), far = clamp((-c.c[0] - 40) / 24); if (far >= 1) continue; g.poly(inset(c.ring, c.c, 0.15).map(map), { fill: f, alpha: 1 - far }); const near = (1 - far) * clamp((0.17 - px) / 0.08); if (near > 0) { const m = map(c.c); g.circle(m, 0.52, { fill: shade(f, -0.26), alpha: near }).circle(add(m, [-0.8, -0.6], 0.16), 0.2, { fill: shade(f, 0.2), alpha: near }); } }
    // the outermost cells, which rub off as the tip pushes through the soil
    for (let i = 0; i < 6; i++) { const T = range(6, (q) => -1 + ((i + 0.06 + (q / 5) * 0.88) / 6) * 2), A = T.map((q) => [-3.3 * q * q, Math.sign(q) * half(3.3 * q * q)]), sc = (k) => A.map(([x, y]) => [-14 + (x + 14) * k, y * k]), f = shade(mix(look.root, look.soil, 0.2 + 0.1 * hash(i, 91)), 0.04); g.poly([...sc(0.975), ...sc(0.855).reverse()].map(map), { fill: f }); }
    HOLD.forEach((c, i) => {
      const ring = through(inset(c.ring, c.c, 0.17).filter((_, q) => q % 2 === 0), 4, true).map(map), core = map(add(c.c, [-1.5, lerp(0.2, 1.05, fall)]));
      g.poly(ring, { fill: shade(base, 0.42), stroke: shade(wall, -0.3), width: 1 }); g.circle(core, 0.82, { fill: mix(shade(base, 0.2), look.leaf, 0.38), stroke: shade(look.leaf, -0.1), width: 0.9 }).circle(add(core, [-0.8, -0.6], 0.25), 0.28, { fill: shade(look.leaf, 0.5) });
      BEFORE[i].forEach((b, j) => { const e = AFTER[i][j], k = smooth(clamp(fall * 1.6 - 0.6 * hash(j + i * 7, 8))), p = map([lerp(b.p[0], e.p[0], smooth(k)) + 0.35 * spread(j, i) * Math.sin(k * Math.PI), lerp(b.p[1], e.p[1], k)]); g.circle(p, b.r, { fill: look.petal, stroke: shade(look.petal, -0.55), width: 1.1 }).circle(add(p, [-0.8, -0.6], b.r * 0.36), b.r * 0.34, { fill: shade(look.petal, 0.6), alpha: 0.9 }); });
    });
    g.line(outer, { stroke: g.linear(front, back, [[0, look.edge], [0.6, look.edge], [1, alpha(look.edge, 0)]]), width: 1.5 });
  });
}
