import { clamp, easeIn, hash, lerp, mod, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { bud, holdLeaf, plant, plantAt, root, soil, sunlight } from "./parts.mjs";
import { pairs, snips, sugar } from "./_branching.mjs";

// Three young sunflowers in one row, from the side, 10 units to the millimeter. The title shows an older one, the story is about the middle one, and the last is for the reader.
// Time only runs forward: every step the tip makes one more leaf, and after a cut `R` counts the steps since.
const PITCH = 14, UP = Math.cos(rad(PITCH)), slim = (Q, reach, end) => { const k = (s) => lerp(end, 1, smooth(clamp((Q.length - s) / reach))); Q.radii = Q.radii.map((r, i) => r * k(Q.ss[i])); Q.nodes.forEach((n) => { n.r *= k(n.s); }); return Q; };
const main = (age) => pairs(slim(plantAt({ age, gap: 430, base: 420, leafMax: 1200, count: 18, thick: 1.85, from: rad(191) }), 700, 0.36), rad(208)); // turned so that no leaf points straight at us
const FIRST = [-3000, -2460], LAST = [7400, 3600], at = (row, env) => row[env.tall ? 1 : 0], CUT = 2490, GROWN = 11;
// The rule. The hold of a tip fades to 1/e over every FADE units of stem, and a bud held by less than ENOUGH starts to grow. How fast it fades differs from plant to plant: this one is made up.
const FADE = 850, ENOUGH = 0.135, left = (d) => Math.exp(-Math.max(0, d) / FADE), force = (b) => 1 - Math.exp(-b / 5);
const START = (() => { const at = []; for (let a = 1; a < 19; a += 0.05) { const Q = main(a); for (const n of Q.nodes) if (at[n.i] == null && a - n.i > 1 && left(Q.length - n.s) < ENOUGH) at[n.i] = a; } return at; })();
const DRAIN = 430, drained = (c, s) => (c + 100 - s) / DRAIN; // how fast the signal leaves the stem below a cut, and when that reaches height s
/** How old every branch is. Uncut, each starts when the tip has left it behind. After a cut at height c the sugar reaches all the buds at once and all of them start.
 *  The signal leaves the stem from the cut down, and every new tip holds back the ones below it, so the buds nearest the cut take the lead. */
function branches(nodes, age, R, c) {
  const b = nodes.map((n) => (START[n.i] < age ? (age - START[n.i]) * 1.2 : 0)), old = b.map((v) => v > 0);
  for (let t = 0; t < R; t += 0.1) { const d = Math.min(0.1, R - t), held = nodes.map((n) => nodes.reduce((a, m, j) => a + (m.s > n.s + 30 ? left(m.s - n.s) * force(b[j]) : 0), 0)); held.forEach((h, j) => { b[j] += d * 1.25 * Math.max(old[j] ? 0.35 : 0.05, smooth(clamp(1.5 - h / 0.5))) * lerp(0.6, 1, smooth(clamp((t - drained(c, nodes[j].s)) / 1.2 + 0.5))); }); }
  const born = []; nodes.forEach((n, j) => { born[n.i] = b[j]; }); return born;
}
const across = (a) => a - 0.6 * Math.sign(Math.cos(a)) * Math.asin(Math.sin(a)); // a shoot turns out into the open, a little more across the page than its leaf
const spinZ = (p, o, a) => { const x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * Math.cos(a) - y * Math.sin(a), o[1] + x * Math.sin(a) + y * Math.cos(a), p[2]]; };
/** A side shoot: the same plant again, smaller, starting at a leaf and curving up. It comes from behind the stem, which hides where it starts. */
function sideShoot(n, b) {
  const az = across(n.az);
  const at = [n.at[0] + n.r * 0.3, n.at[1], n.at[2] + n.r * 0.35], Q = plantAt({ age: b, at, base: 40 + 260 * smooth(clamp(b / 2.6)), gap: 330, leafMax: 900, count: 9, thick: lerp(1, 1.7, smooth(b / 6)), lean: (s) => lerp(56, 14, smooth(clamp(s / 1300))), from: 0.35 + (n.i > 3 ? 0.55 + n.i : 0) });
  slim(Q, 300, 0.5); const back = n.r * 1.8, T = (p) => { const q = spinZ(p, n.at, az); q[1] += back; return q; }; Q.path = Q.path.map(T); Q.tip = T(Q.tip); Q.neck.at = T(Q.neck.at); Q.neck.dir = spinZ(Q.neck.dir, [0, 0], az); Q.up = spinZ(Q.up, [0, 0], az); Q.nodes.forEach((m) => { m.at = T(m.at); m.az += az; }); return Q;
}
const upTo = (Q, c) => { let k = Q.ss.findIndex((v) => v >= c); if (k < 1) k = Q.ss.length - 1; return { ...Q, path: Q.path.slice(0, k + 1), ss: Q.ss.slice(0, k + 1), radii: Q.radii.slice(0, k + 1), nodes: Q.nodes.filter((n) => n.s < c - 20), tip: Q.path[k], length: c }; };
const beyond = (Q, c) => { const k = Math.max(0, Q.ss.findIndex((v) => v >= c)); return { ...Q, path: Q.path.slice(k), ss: Q.ss.slice(k), radii: Q.radii.slice(k), nodes: Q.nodes.filter((n) => n.s >= c - 20) }; };
const spotOn = (Q, s) => { let lo = 0, hi = Q.ss.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Q.ss[m] > s) hi = m; else lo = m; } const k = clamp((s - Q.ss[lo]) / (Q.ss[hi] - Q.ss[lo] || 1)); return { p: [0, 1, 2].map((i) => lerp(Q.path[lo][i], Q.path[hi][i], k)), r: lerp(Q.radii[lo], Q.radii[hi], k) }; };

/** The plant in the story: the snips come in, close, and only then does the top lean over. */
const story = (s) => ({ x: 0, age: s.age, cut: CUT, shut: phase(s.act, 0.5, 0.7), fall: 0.27 * phase(s.act, 0.7, 1) + s.fall, R: s.regrow, away: 1900 * phase(s.fall, 0.1, 0.9) + 3400 * (1 - phase(s.act, 0, 0.5)), sg: s.signal, sw: s.sugar, sun: s.sun });
/** The reader's plant, after either button. */
function yours(s, env) {
  const { snip = Infinity, grow = Infinity } = env.hands ? env.since : {}, o = { x: at(LAST, env), age: GROWN, cut: s.cut, shut: 0, fall: 0, R: 0, away: 0, sg: 1, sw: 1, sun: 1 };
  if (snip < 1e4) return { ...o, shut: phase(snip, 0, 0.22), fall: easeIn(clamp((snip - 0.2) / 1.3)) * 1.6, R: Math.max(0, snip - 0.5) * 1.05, away: phase(snip, 0.5, 1.4) * (env.tall ? 1250 : 1900) };
  if (grow < 1e4) return { ...o, age: GROWN + 2.3 * smooth(clamp(grow / 6)), away: 3600 * phase(grow, 0, 0.9) };
  return o;
}
const pivot = (st) => [st.x + 330 + st.away, -st.cut * UP], under = (c) => main(GROWN).nodes.filter((n) => n.s < c - 20);
/** After a cut at height c: how many tops lead, and how many buds have to make do. */
const outcome = (c) => { const n = under(c), b = branches(n, GROWN, 6.4, c), all = n.map((m) => b[m.i]), most = Math.max(...all); return all.filter((v) => v > most * 0.93).length; };
const NUMBER = ["no", "One", "Two", "Three", "Four"];

export default {
  ask: "How does a plant decide where to branch?",
  live: true, still: 0.7,
  opening: { age: 8, signal: 0, sugar: 0, act: 0, fall: 0, regrow: 0, sun: 1, cut: 2200 },
  frame: [-1500, -2000, 3000, 2100], tall: [-1200, -2100, 2400, 2500],
  title: { set: {}, frame: [FIRST[0] - 620, -1210, 1280, 960], tall: [FIRST[1] - 540, -1330, 1080, 1290], at: "bl", room: [0.42, 0.02, 1, 1] },
  beats: [
    { say: "A young stem gets taller at the top. Every leaf it makes there is soon left behind.", at: "r", set: {}, frame: [-1200, -2250, 2400, 2500], tall: [-950, -2250, 1900, 2750] },
    { say: "In the corner above each leaf stalk sits a bud. Any one of them could become a branch, but they wait.", at: "bl", room: [0.2, 0.02, 1, 1], set: {}, frame: [-340, -790, 660, 470], tall: [-270, -920, 540, 640] },
    { say: "The tip holds them back. It sends a signal down inside the stem, and the signal thins out on the way.", at: "l", set: { signal: 1, sun: 0 }, frame: [-850, -2250, 1700, 2330], tall: [-750, -2250, 1500, 2500] },
    { say: "The tip also pulls in the sugar made by the leaves, so the buds get very little.", at: "l", set: { signal: 1, sugar: 1, sun: 0 }, frame: [-640, -2080, 1280, 1160], tall: [-520, -2160, 1040, 1420] },
    { say: "The tip keeps climbing. The lowest buds are soon so far below it that its hold on them is weak, and they start to grow.", at: "r", set: { signal: 1, sugar: 1, age: GROWN, sun: 0 }, frame: [-800, -1480, 1500, 1180], tall: [-620, -1480, 1240, 1500] },
    { say: "Now cut off the tip.", size: "l", at: "bl", room: [0.28, 0.04, 1, 1], set: { signal: 1, sugar: 1, age: GROWN, act: 1, sun: 0 }, frame: [-700, -3350, 1900, 1750], tall: [-700, -3500, 1500, 2150] },
    { say: "The sugar that fed the tip goes to the buds instead, and within hours they start to grow. The signal drains away more slowly.", at: "l", set: { signal: 1, sugar: 1, age: GROWN, act: 1, fall: 1.33, regrow: 1.6, sun: 0 }, frame: [-800, -2750, 1500, 1500], tall: [-700, -2750, 1350, 1850] },
    { say: "The buds nearest the cut take the lead, and each new tip holds back the buds below it. A branch grows where no tip is near enough to stop it.", at: "r", set: { signal: 1, sugar: 1, age: GROWN, act: 1, fall: 1.33, regrow: 6.4, sun: 0.7 }, frame: [-1650, -3950, 3300, 4050], tall: [-1500, -3950, 3000, 4450] },
  ],
  play: { say: "Find the cut that gives the plant two equal tops. Then leave its own tip on, and compare.", at: "l", set: { signal: 1, sugar: 1, age: GROWN, act: 1, fall: 1.33, regrow: 6.4, sun: 0.7 }, frame: [LAST[0] - 1700, -4250, 3400, 4450], tall: [LAST[1] - 1600, -4250, 3200, 4650] },
  handles: [{ key: "cut", min: 700, max: 2750, label: "Height of the cut, in tenths of a millimeter", from: 9, at: (s, env) => pivot(yours(s, env)), drag: (p) => -p[1] / UP, value: (s) => { const n = under(s.cut).length; return `The snips are ${Math.round(s.cut / 100)} cm up, with ${n} buds below them`; } }],
  buttons: [
    { name: "snip", label: "Cut", from: 9, lasts: 6.6, says: (s) => { const n = outcome(s.cut); return n > 1 ? `${NUMBER[n]} equal tops grow back` : "One new top takes the lead, and the shoots below it stay smaller"; } },
    { name: "grow", label: "Leave the tip on", from: 9, lasts: 6.2, says: "One tall stem keeps climbing, and only its lowest buds have become branches" }],
  strip: [2, 4, 6, 8],
  draw(g, s, env) {
    const { look } = env, V = env.view, near = (x, reach) => x + reach > V[0] && x - reach < V[2], mine = yours(s, env), row = [{ x: at(FIRST, env), age: 12.6, cut: CUT, fall: 0, R: 0, sg: 0, sw: 0, sun: 1, bare: [2, 3], past: env.pos > 1.7 }, story(s), mine].filter((p) => !p.past && near(p.x, 3400));
    for (const p of row) if (p.sun > 0) g.with({ at: [p.x, 0] }, () => sunlight(g, look, { from: [-2300, -2900], to: [900, 100], wide: 1700, strength: 0.6 * p.sun, t: env.t }));
    if (V[3] > 0) soil(g, look, { top: 0, cell: 330, rough: 16 });
    for (const p of row) if (near(p.x, 1900)) g.with({ at: [p.x, 0] }, () => one(g, look, env, p));
    for (const p of row) if (p.away != null && p.away < 3300 && (p.x || s.fall < 1.32) && near(p.x, 6000)) snips(g, look, pivot(p), lerp(0.34, 0.015, p.shut));
  },
  notes: {
    answer: "There is a bud above every leaf stalk, and the growing tip holds them all back. It sends a signal down the stem and takes sugar they could use. Far below the tip its hold is weak, and buds grow into branches. Cut the tip off and the rest wake too. This is called apical dominance.",
    meet: [["A clipped hedge", "Shears take hundreds of tips at once, and buds under most of the cuts wake up. That is what makes a hedge dense."], ["A fir tree", "Its lowest branches started first and have grown the longest. The top shoot keeps outgrowing them all, and that draws a cone."], ["Basil on a windowsill", "Pinch off the top right above a pair of leaves. The two buds in their corners grow, and one stem becomes two."], ["Brussels sprouts", "Every sprout is one of these buds, swollen in the corner above a leaf. Some growers cut off the tip so that all of them fill out."]],
    number: ["2.5 hours", "How soon after its tip was cut off a pea plant had buds growing, 40 cm further down the stem."],
    wrong: ["Cutting the top stops a plant from growing.", "In most plants it takes away what held the buds back. The stem stops there, and new ones start below it. A palm trunk is different. It has one growing tip, and cutting that off kills it."],
    about: { name: "Apical dominance", wiki: "https://en.wikipedia.org/wiki/Apical_dominance" }, see: ["plants/phyllotaxis", "plants/phototropism"],
  },
};

/** One plant of the row, whole or cut, with its foot at 0,0. */
function one(g, look, env, st) {
  const { sg, sw } = st, Q0 = main(st.age), c = Math.min(st.cut, Q0.length - 60), gone = st.fall > 0, Q = gone ? upTo(Q0, c) : Q0, t = env.t; if (st.bare) Q.nodes = Q.nodes.filter((n) => !st.bare.includes(n.i));
  if (env.view[3] > 0) root(g, look, range(26, (i) => [26 * Math.sin(i * 0.5) * (i / 25), -30 + i * 46]), { r: [62, 12], side: 16, gap: 58, reach: 700, sideR: 12, cap: false });
  if (gone && st.R > 0) { const later = main(st.age + st.R).nodes; Q.nodes.forEach((n) => { const m = later[n.i]; Object.assign(n, { age: m.age, L: m.L, stalk: m.stalk, up: m.up, droop: m.droop }); }); }
  const w = space(g, { yaw: 0, pitch: PITCH }), glass = [mix(look.leaf, look.edge, 0.55), 0.85 * sg];
  const dress = (space, P, born) => { // a stem with its leaves, its buds and the shoots that came out of them
    for (const n of P.nodes) {
      const b = born[n.i] ?? 0; n.busy = START[n.i] < st.age;
      if (b > 0.02) {
        const q = sideShoot(n, b); n.shoot = q; plant(space, look, q, { hairs: 0.5, tip: 1.5, tint: glass, leafStyle: () => ({ veins: g.px > 2.4 ? 1 : undefined }) });
      }
      if (n.age > 1.5 && b < 0.9) { const r = Math.min(n.r * 0.95, 58) * smooth((n.age - 1.5) / 3) * (1 - smooth(b / 0.9)), stirs = Math.max(smooth(b * 5), START[n.i] ? smooth(clamp(st.age - START[n.i] + 1)) * (gone ? 0 : 1) : 0), h = holdLeaf(space, n), side = h.out[0]; if (r > 1) space.paint(n.at, () => bud(g, look, h.axil, r, { rot: -Math.PI / 2 + 0.5 * side, awake: stirs }), { nudge: h.out[1] > 0.3 ? n.r * 2 : -n.r * 3 }); }
    }
  };
  plant(w, look, Q, { hairs: 0.8, tip: gone ? 0 : 1.5, tint: glass });
  dress(w, Q, branches(Q.nodes, st.age, gone ? st.R : 0, c));
  if (gone) { const r = Q.radii.at(-1), p = w.p(Q.tip); w.paint([0, -r, Q.tip[2] + 2], () => { g.ellipse(p, r, r * 0.24, { fill: shade(look.root, -0.06), stroke: look.edge, width: 1.2 }); g.ellipse(p, r * 0.74, r * 0.16, { stroke: mix(look.stem, look.leaf, 0.5), width: 1.6 }); }); }
  if (sw > 0.01) sugar(w, g, look, Q, { t, k: sw, cut: smooth(clamp((st.fall - 0.05) / 0.5)) });
  // the signal, as grains on their way down. The stem below a cut drains slowly, from the top
  if (sg > 0.01) {
    const run = (id, len, k0, where, dry) => { const far = 2900, n = id === 1 ? 150 : 84; for (let i = 0; i < n; i++) {
      const d = mod((i / n) * far + t * 130 + hash(i, id) * 40, far), k = smooth(clamp((k0 * left(d) - hash(i, id + 9)) / 0.07)) * smooth(clamp(d / 60)) * smooth(clamp((far - d) / 100)); if (k < 0.02) continue; const q = where(d); if (!q) continue; const e = k * (dry ? smooth(clamp((dry - q.s) / 120)) : 1) * smooth(clamp(q.s / 60)); if (e < 0.02) continue;
      const p = w.p(q.p), x = p[0] + (hash(i, id + 4) - 0.5) * 1.1 * q.r, R = 10.5 * e; w.paint(q.p, () => g.circle([x, p[1]], R, { fill: look.root, stroke: look.edge, width: 0.7 * Math.min(1, sg), alpha: sg }), { nudge: -Math.max(130, q.r * 2.2) }); } };
    run(1, Q0.length, 1, (d) => { const z = Q0.length - d; if (z < 5 || (gone && z > c - 8)) return null; return { ...spotOn(Q, z), s: z }; }, gone ? c + 100 - st.R * DRAIN : 0);
    for (const n of Q.nodes) if (n.shoot) { const q = n.shoot, L = q.length; run(20 + n.i, L, force(q.age), (d) => { const z = L - d; if (z > 0) return { ...spotOn(q, z), s: 999 }; const m = n.s + z; return m > 5 ? { ...spotOn(Q, m), s: m } : null; }, 0); }
  }
  w.done();
  if (gone && st.fall < 1.55) { // the cut top leans over, slides off and is gone
    const f = st.fall, base = [0, -c * UP]; g.with({ at: [base[0] - 40 * f - 900 * f * f, base[1] - 130 * smooth(f * 4) + 3300 * f ** 3], rot: -1.15 * f }, () => g.with({ at: [0, c * UP] }, () => { const v = space(g, { yaw: 0, pitch: PITCH }), top = beyond(Q0, c); plant(v, look, top, { hairs: 0.8, tip: 1.5, tint: glass }); dress(v, top, branches(top.nodes, st.age, 0)); v.done(); const r = top.radii[0], p = v.p(top.path[0]); g.poly(range(20, (i) => { const a = (i / 19) * Math.PI; return [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r * 0.22]; }), { fill: shade(look.stem, -0.35), stroke: look.edge, width: 1.1 }); }));
  }
}
