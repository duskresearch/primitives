import { clamp, dist, hash, lerp, part, phase, polar, rad, range, smooth, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { turned } from "../../engine/solid.mjs";
import { ICE, beaker, electron, glass, iceSheet, liquid, molecule, shiver, sign } from "./parts.mjs";

// One glass of water, cut straight through, with a lump of ice in it. Drawn at 136 units to a tenth of a nanometer: oxygen to hydrogen 131 (0.096 nm)
// and oxygen to the next oxygen in ice 375 (0.276 nm) are both true. The water line is y 0.
const L = 375, OH = 131, BEND = 104.5, G = 3600, DEEP = 5200, DENSE = 0.917; // DENSE: ice against water
const TALL = 2250, TOP = -TALL * (1 - DENSE), LOW = TALL * DENSE, WIDE = 1420, GAP = 5, RING = [4, 5, 6, 11, 12, 13]; // the ice. Its top stands out by exactly what it is lighter. GAP: the place our molecule takes
const V = beaker({ at: [0, DEEP], w: G, h: DEEP + 2900, thick: 190 });
// every molecule is { p, turn: [arm, tilt] }: its first hydrogen points along arm (degrees), and the second lies 104.5 degrees on, tilted away from us
const pose = ([arm, tilt]) => [["z", BEND / 2], ["x", tilt], ["z", arm]];
const RAFT = iceSheet(4, 4).map((m) => ({ i: m.i, p: [(m.at[0] * L) / ICE - 162, (m.at[1] * L) / ICE + TOP + TALL / 2], turn: m.turn.length > 1 ? [m.turn[2][1], -78] : [m.turn[0][1] - BEND / 2, 0] }));
const Q = [-0.8476, 0.4238, 0.4238], sites = (p, turn) => [[p[0], p[1], 0], ...[BEND / 2, -BEND / 2].map((a) => turned([OH * Math.cos(rad(a)), OH * Math.sin(rad(a)), 0], pose(turn))).map((q) => [p[0] + q[0], p[1] + q[1], q[2]])];
/** Pull or push between two water molecules in kJ/mol, from the charges on their atoms (the SPC/E model of water). Below 0 they hold. */
const energy = (A, B) => { let e = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) e += (1389 * 136 * Q[i] * Q[j]) / Math.max(90, Math.hypot(A[i][0] - B[j][0], A[i][1] - B[j][1], A[i][2] - B[j][2])); return e; };
/** The liquid, worked out once: molecules pushed apart until they lie evenly, with the ice in the way, then the ice melted into its own hole. */
const { SEA, MELT } = (() => {
  const box = (p, m) => { p[0] = clamp(p[0], m - G, G - m); p[1] = clamp(p[1], m, DEEP - m); const c = [Math.sign(p[0]) * (G - 720), DEEP - 720], d = dist(p, c); if (Math.abs(p[0]) > G - 720 && p[1] > c[1] && d > 720 - m) { p[0] = c[0] + ((p[0] - c[0]) * (720 - m)) / d; p[1] = c[1] + ((p[1] - c[1]) * (720 - m)) / d; } }, out = (p, i) => { const X = WIDE + 270 + 170 * hash(i, 14), Y = LOW + 250 + 150 * hash(i, 15); if (Math.abs(p[0]) < X && p[1] < Y) { if (X - Math.abs(p[0]) < Y - p[1]) p[0] = X * Math.sign(p[0] || 1); else p[1] = Y; } };
  const ease = (P, still, keep, n) => { for (let k = 0; k < n; k++) { for (let i = 0; i < P.length; i++) { const p = P[i]; for (let j = i + 1; j < P.length + still.length; j++) { const q = j < P.length ? P[j] : still[j - P.length], dx = p[0] - q[0], dy = p[1] - q[1], r = 435 + 60 * hash(i + j, 8); if (Math.abs(dx) > r || Math.abs(dy) > r) continue; const d = Math.hypot(dx, dy) || 1; if (d >= r) continue; const u = ((r - d) / d) * 0.2; p[0] += dx * u; p[1] += dy * u; if (j < P.length) { q[0] -= dx * u; q[1] -= dy * u; } } keep(p, i); } } return P; };
  const n = Math.round((2 * G * DEEP - 2 * WIDE * LOW) / ((2 * WIDE * LOW) / 32)), sea = ease(range(n, (i) => { const p = [(hash(i, 1) * 2 - 1) * G, hash(i, 2) * DEEP]; out(p, i); return p; }), [], (p, i) => { box(p, 185 + 130 * hash(i, 16)); out(p, i); }, 150);
  const melt = ease(RAFT.map((m) => [m.p[0] + 90 * (hash(m.i, 5) - 0.5), 100 + (m.p[1] + 90) * 0.86]), sea, (p) => { p[0] = clamp(p[0], -WIDE - 60, WIDE + 60); p[1] = clamp(p[1], 150, LOW + 60); }, 110);
  const all = [...sea, ...melt].map((p, i) => ({ i, p, turn: [hash(i, 9) * 360, 0] }));
  for (let k = 0; k < 2; k++) for (const m of all) { const near = all.filter((o) => o !== m && dist(o.p, m.p) < 620).map((o) => sites(o.p, o.turn)); let best = 1e9, arm = 0; for (let a = 0; a < 360; a += 15) { const S = sites(m.p, [a, 0]), e = near.reduce((s, o) => s + energy(S, o), 0); if (e < best) { best = e; arm = a; } } m.turn = [arm, 0]; }
  return { SEA: all.slice(0, n), MELT: all.slice(n) };
})();
/** Where our molecule is: as asked, but never closer to another than a hydrogen bond is long. */
const where = (s) => { let p = [s.ax, s.ay]; for (let k = 0; k < 8; k++) for (const m of RAFT) { if (m.i === GAP) continue; const d = dist(p, m.p); if (d < 366 && s.free > 0) { const u = unit([p[0] - m.p[0], p[1] - m.p[1]]), f = (366 - d) * s.free; p = [p[0] + u[0] * f, p[1] + u[1] * f]; } } return p; };
const near = (a, b) => a + ((((b - a + 180) % 360) + 360) % 360) - 180; // the angle b, written so that it is the short way round from a
/** The way it turns by itself: every angle is tried against the charges around it, and it settles where the pull is best. */
function settle(p) {
  const all = RAFT.filter((m) => m.i !== GAP && dist(m.p, p) < 1500).map((m) => sites(m.p, m.turn)), E = range(60, (i) => { const S = sites(p, [i * 6, 0]); return all.reduce((e, o) => e + energy(S, o), 0); }), lo = Math.min(...E); let x = 0, y = 0;
  E.forEach((e, i) => { const w = Math.exp((lo - e) / 4); x += w * Math.cos(rad(i * 6)); y += w * Math.sin(rad(i * 6)); }); return (Math.atan2(y, x) * 180) / Math.PI;
}
const HOME = RAFT[GAP];
/** What the grip has done, in words: where the loose molecule is from the gap, and how many others it holds. */
function told(s) {
  const p = where(s), me = sites(p, [settle(p), 0]), ice = RAFT.filter((m) => m.i !== GAP).map((m) => sites(m.p, m.turn)), near = (h, o) => Math.hypot(h[0] - o[0], h[1] - o[1], h[2] - o[2]) < 340;
  const n = ice.filter((m) => [1, 2].some((i) => near(me[i], m[0]) || near(m[i], me[0]))).length, dx = p[0] - HOME.p[0], dy = p[1] - HOME.p[1], nm = (v) => (Math.abs(v) / 1360).toFixed(1), hold = `holding on to ${n || "no"} ${n === 1 ? "molecule" : "molecules"} of the ice`;
  if (Math.hypot(dx, dy) < 90) return `In the gap, ${hold}. The ring is closed`;
  const off = [Math.abs(dx) >= 68 && `${nm(dx)} nanometers ${dx < 0 ? "left" : "right"}`, Math.abs(dy) >= 68 && `${nm(dy)} nanometers ${dy < 0 ? "above" : "below"}`].filter(Boolean).join(" and "); return `${off || "Close by"}${off.endsWith("t") ? " of" : ""} the gap, ${hold}`;
}

export default {
  ask: "Why does ice float?",
  live: true, still: 0.6,
  opening: { ax: 1950, ay: -1000, arm: -20, tilt: 0, free: 0, b: 0, mark: 1, melt: 0, ring: 0, pale: 0.9 },
  frame: [-1900, -1150, 3800, 2450], tall: [-1150, -1500, 2300, 3400],
  title: { set: { ax: 420, ay: -640, arm: 62 }, frame: [-2850, -1200, 4700, 2700], tall: [-640, -1090, 2400, 4310], room: [0, 0, 1, 1], tallRoom: [0, 0.17, 1, 1], at: "tl", low: { frame: [-2850, -1440, 4700, 2700] } },
  beats: [
    { say: "In a water molecule, oxygen pulls the shared electrons, the gold beads, toward itself. That leaves its side slightly minus, and the two hydrogens slightly plus.", at: "l", set: {}, frame: [1775, -1200, 470, 470], tall: [1790, -1190, 430, 500] },
    { say: "Plus pulls on minus, and that hold is called a hydrogen bond.", at: "r", set: { b: 1 }, frame: [1755, -1410, 850, 720], tall: [1815, -1460, 770, 820] },
    { say: "That hold is about 20 times weaker than the bonds inside a molecule. In liquid water the molecules jostle, and each hold breaks and another forms about a trillion times a second. Only cold makes them last.", at: "r", set: { ax: HOME.p[0], ay: HOME.p[1], arm: HOME.turn[0], tilt: -78, mark: 0, pale: 0.25 }, frame: [1850, 60, 1950, 1250], tall: [2300, 40, 1430, 1600] },
    { say: "Freeze water, and it locks into rings with nothing in the middle.", size: "l", at: "tl", set: { ax: HOME.p[0], ay: HOME.p[1], arm: HOME.turn[0], tilt: -78, mark: 0, ring: 1 }, frame: [-700, -375, 2050, 1200], tall: [-330, -330, 1310, 1900] },
    { say: "Melt the ice, and the rings fall in. Molecules crowd into the gaps. The same water now takes less room. The dashed line shows how big it was as ice.", at: "tr", set: { ax: HOME.p[0], ay: HOME.p[1], arm: HOME.turn[0], tilt: -78, mark: 0, melt: 1, pale: 0.6 }, frame: [-2050, -480, 4100, 2700], tall: [-1560, -480, 3120, 4500] },
    { say: "Hydrogen bonds hold the rings of ice open, and empty space weighs nothing. A lump of ice is lighter than a lump of water the same size. It floats, with about a twelfth of it showing.", at: "l", set: { ax: HOME.p[0], ay: HOME.p[1], arm: HOME.turn[0], tilt: -78, mark: 0 }, frame: [-4000, -3250, 8000, 8900], tall: [-3950, -3300, 7900, 9000] },
  ],
  play: { say: "Carry the loose molecule to the ice and try to make two hydrogens touch. Then set it in the gap to close the ring.", at: "tr", set: { ax: -330, ay: -560, arm: 60, tilt: 0, free: 1, mark: 1, ring: 0.6 }, frame: [-1250, -1000, 2500, 1800], tall: [-1010, -960, 2020, 2100] },
  handles: [{ key: "ax", keys: ["ax", "ay"], ranges: [[-900, 900], [-760, 0]], label: ["Loose molecule, left and right", "Loose molecule, up and down"], value: (s) => told(s), from: 7, at: (s) => where(s), drag: (p) => ({ ax: p[0], ay: p[1] }) }],
  draw(g, s, env) {
    const { look, t, view } = env, far = 460, seen = (p) => p[0] > view[0] - far && p[0] < view[2] + far && p[1] > view[1] - far && p[1] < view[3] + far, all = [];
    // the glass, the water, and the ice as a clear block
    g.shadow([260, DEEP + 150], G * 1.16, 260, 0.34); glass(g, look, V, { part: "back", fill: 0.4 * part(g.px, 6.5, 10) }); liquid(g, look, V, { level: 0, t, calm: 0, strength: 0.66 });
    const k = 1 - phase(s.melt, 0, 0.8); if (k > 0.02) block(g, look, k);
    // the liquid jostles, slides and rocks. Nothing here speeds up or slows down with the scroll
    const jostle = (m) => { const e = shiver(m.i, t * 0.7, 20), d = [70 * wobble(t * 0.5 + m.i * 5.3, 21), 70 * wobble(t * 0.5 + m.i * 3.9, 22)]; return { p: [m.p[0] + e[0] + d[0], Math.max(105, m.p[1] + e[1] + d[1])], turn: [m.turn[0] + 34 * wobble(t * 0.8 + m.i * 2.3, 23), 0] }; };
    for (const m of SEA) if (seen(m.p)) all.push({ ...jostle(m), quiet: s.pale });
    const me = { p: where(s), turn: [s.arm + 3 * Math.sin(t * 1.3) * (s.tilt ? 0 : 1), s.tilt] }; if (s.free > 0) me.turn[0] = lerp(s.arm, near(s.arm, settle(me.p)), smooth(s.free));
    for (const m of RAFT) {
      const own = m.i === GAP, e = shiver(m.i, t * 0.7, 5), st = own ? me : { p: [m.p[0] + e[0], m.p[1] + e[1]], turn: m.turn }; let { p, turn } = st;
      if (s.melt > 0) { const deep = Math.max(Math.abs(m.p[0]) / WIDE, Math.abs(m.p[1] - 1000) / 1150), from = 0.5 * (1 - clamp(deep)), q = phase(s.melt, from, from + 0.5), l = jostle(MELT[m.i]), side = 130 * Math.sin(Math.PI * q) * (hash(m.i, 6) - 0.5); p = [lerp(p[0], l.p[0], q) + side, lerp(p[1], l.p[1], q) + side]; turn = [lerp(turn[0], near(turn[0], l.turn[0]), q), lerp(turn[1], 0, q)]; }
      all.push({ p, turn, quiet: own ? 0 : lerp(0.12, RING.includes(m.i) ? 0 : 0.95, s.ring), me: own, ice: true });
    }
    if (s.b > 0) { const u = smooth(s.b), back = 1 - u, swing = 190 * back ** 1.4 * Math.cos(back * 2.2), o = polar(L, rad(s.arm + 3 * Math.sin(t * 1.3)), me.p); all.push({ p: [o[0] + 1500 * back, o[1] - 900 * back - 260 * Math.sin(Math.PI * u)], turn: [-20 - 17 + swing + 4 * Math.sin(t * 1.1 + 1), 0], quiet: 0, me: true }); }
    // the holds: a hydrogen and the nearest oxygen of another molecule, when they are close enough
    const S = all.map((m) => sites(m.p, m.turn)), fine = g.px < 13, wide = part(g.px, 5, 8); // seen from far off only the ice shows its holds
    if (fine) S.forEach((a, i) => { for (const h of [a[1], a[2]]) { let best = 385, to = null; S.forEach((b, j) => { if (i === j || Math.abs(b[0][0] - h[0]) > 385) return; const d = Math.hypot(b[0][0] - h[0], b[0][1] - h[1], h[2]); if (d < best) { best = d; to = b[0]; } }); if (!to || best < 150) continue;
      const on = (1 - part(best, 300, 380)) * (1 - part(Math.abs(h[2]), 30, 90)) * (all[i].ice ? 1 - s.melt * wide : 1 - wide); if (on < 0.01) continue; const u = unit([to[0] - h[0], to[1] - h[1]]), p0 = [h[0] + u[0] * 76, h[1] + u[1] * 76], p1 = [to[0] - u[0] * 104, to[1] - u[1] * 104], len = dist(h, to) - 180; if (len < 16) continue; const n = wide > 0.5 ? 2 : 3; for (let q = 0; q < n; q++) g.circle([lerp(p0[0], p1[0], (q + 0.5) / n), lerp(p0[1], p1[1], (q + 0.5) / n)], 8.5 + 3 * wide, { fill: look.ink, alpha: on }); } });
    for (const m of all) { molecule(g, look, "water", { at: m.p, turn: pose(m.turn), quiet: m.quiet }); if (m.me && s.mark > 0.01 && m.turn[1] > -60) marks(g, look, m, s.mark * (1 - part(-m.turn[1], 5, 60)), 34 + 24 * s.free); }
    if (s.melt > 0.02) g.poly(slab(1).filter((p) => p[1] < 0).concat([[WIDE + 110, 0], [-WIDE - 110, 0]].filter(() => true)), { fill: mix(look.glass, look.cream, 0.4), alpha: 0.75 * phase(s.melt, 0.5, 0.9) }).poly(slab(1), { stroke: look.ink, width: 1.6, dash: [7, 6], alpha: phase(s.melt, 0.02, 0.25) });
    glass(g, look, V, { part: "front" });
  },
  notes: {
    answer: "Ice floats because hydrogen bonds hold it open. In ice, every water molecule holds on to only four others, in rings with an empty middle. In liquid water those bonds keep breaking, and molecules crowd into the gaps. The same water takes up about 9 percent more room as ice, so ice is lighter for its size.",
    meet: [["Burst pipes", "Water swells as it freezes in a closed pipe. The pressure that builds up can split copper and steel."], ["A frozen lake", "Ice stays on top and keeps the cold air off the water below. Fish spend the winter down there, at about 4 °C."], ["Your DNA", "Hydrogen bonds match up its two strands, letter by letter. They are weak enough to unzip each time a cell makes a copy."], ["Tall trees", "Water hangs together so well that a leaf can pull it up a trunk 100 meters high, as one unbroken thread."]],
    number: ["9%", "How much bigger water gets when it freezes. Nearly everything else shrinks."],
    wrong: ["Ice must be packed tighter than water, because cold makes things shrink.", "Most things do shrink when they freeze. Water swells, because hydrogen bonds hold its molecules in open rings with room to spare."],
    about: { name: "Hydrogen bond", wiki: "https://en.wikipedia.org/wiki/Hydrogen_bond" }, see: ["water/buoyancy", "cells/dna", "plants/transpiration", "chemistry/melting"],
  },
};
/** The outline of the lump of ice, shrunk to k of its size as it melts: a block with worn corners. */
const slab = (k) => { const c = [0, 1000], r = 150, X = WIDE + 110, corners = [[-X, TOP], [X, TOP], [X, LOW], [-X, LOW]], out = []; corners.forEach(([x, y], i) => { const m = [x - Math.sign(x) * r, y + (i < 2 ? r : -r)]; for (let j = 0; j <= 8; j++) { const a = Math.PI + (i * Math.PI) / 2 + (j / 8) * (Math.PI / 2); out.push([m[0] + r * Math.cos(a), m[1] + r * Math.sin(a)]); } }); return out.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); };
function block(g, look, k) {
  const P = slab(k), ice = mix(look.glass, look.cream, 0.4), a = slab(k).map((p) => [p[0] * 0.978, 1000 + (p[1] - 1000) * 0.972]);
  g.poly(P, { fill: g.linear([-WIDE, TOP], [WIDE, LOW], [[0, alpha(shade(ice, 0.4), 0.95)], [1, alpha(mix(ice, look.water, 0.22), 0.9)]]) }).line(a.slice(0, 22), { stroke: look.cream, thick: 16 * k, alpha: 0.9, cap: "round" }).poly(P, { stroke: look.edge, width: 1.4 });
}
/** The charges on a molecule, and its shared electrons, which sit closer to the oxygen than to the hydrogens. */
function marks(g, look, m, a, back) { // back: how far the minus sits from the middle, where the grip is
  const [arm] = m.turn, arms = [arm, arm + BEND].map(rad), mid = rad(arm + BEND / 2);
  g.with({ alpha: a }, () => { for (const d of arms) { const u = [Math.cos(d), Math.sin(d)], n = [-u[1], u[0]]; for (const k of [-1, 1]) electron(g, look, [m.p[0] + u[0] * 63 + n[0] * k * 17, m.p[1] + u[1] * 63 + n[1] * k * 17], 9.5, { alpha: 1 - clamp((back - 34) / 24) }); sign(g, look, polar(146, d, m.p), 19, 1, { color: look.oxygen }); } sign(g, look, polar(-back, mid, m.p), 25, -1); });
}
