import { P, TAU, add, clamp, cubic, hash, lerp, phase, polar, range, smooth, spread, through, wobble } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import look from "./look.mjs";
import { BOWL, cells, protein, shelf, vessel, whisk } from "./parts.mjs";

const AIR = mix(look.white, look.water, 0.3); // close up, the air in a bubble is cooler than the white around it
// The foam that comes out with the wires, seen with the whisk pointing down, and the wires that pass in front of it
const CLUMP = through([[4, 13], [34, -5], [61, -36], [70, -72], [65, -104], [46, -121], [27, -119], [14, -138], [-10, -145], [-31, -128], [-49, -126], [-64, -106], [-69, -72], [-57, -30], [-28, -5], [-8, 8]], 6, true);
const front = (spin) => range(8, (i) => (i / 8) * TAU + spin).filter((a) => Math.cos(a) >= 0).map((a) => { const c = Math.sin(a), w = 78; return [...cubic([5 * c, -250], [w * 0.5 * c, -190], [w * c, -130], [w * c, -72], 14).slice(3), ...cubic([w * c, -72], [w * c, -20], [w * 0.5 * c, 0], [0, 0], 14)]; });

// The bowl holds one egg white, 33 milliliters. Its real shape says how high the foam stands: 91,125 cubic units to the milliliter.
const RIM = -176, innerAt = (y) => { const q = clamp((y - RIM) / 173); return Math.max(56, 232 * Math.sqrt(1 - q * q) ** 0.8 - 8); }, RAW = 33 * 91125, FLOOR = -9;
const FILL = (() => { let v = 0; const list = [[FLOOR, 0]]; for (let y = FLOOR; y > RIM; y -= 1) { v += Math.PI * innerAt(y) ** 2; list.push([y - 1, v]); } return list; })(), FULL = FILL.at(-1)[1];
/** How many times its first size the white is. b: how long it has been beaten, 1 is stiff, 1.35 is far too much. */
const grown = (b) => 1 + 7 * phase(b, 0, 1) - 2.4 * phase(b, 1.06, 1.35);
function heap(b) {
  const V = RAW * grown(b), firm = phase(b, 0.42, 1), over = phase(b, 1.06, 1.35);
  let y = RIM, dome = 0; if (V < FULL) { const i = FILL.findIndex((f) => f[1] >= V), [a, c] = [FILL[i - 1], FILL[i]]; y = lerp(a[0], c[0], (V - a[1]) / (c[1] - a[1])); } else { let lo = 0, hi = 200; for (let n = 0; n < 30; n++) { dome = (lo + hi) / 2; if ((Math.PI * dome) / 6 * (3 * 220 ** 2 + dome ** 2) < V - FULL) lo = dome; else hi = dome; } }
  const R = innerAt(y), top = (x) => { const q = clamp(Math.abs(x) / R), edge = 1 - q ** 5; return y - dome * (1 - q * q) - edge * (firm * (9 + 13 * wobble(x * 0.026 + 3, 4)) + over * 7 * wobble(x * 0.13, 7)); };
  return { y, R, top, firm, over };
}

// The bubbles. Each has a home and the room its neighbors leave it.
const M = 72, SITES = cells([-232, -300, 232, 2], { gap: 25, wall: 0, uneven: 0.62, seed: 9 }).map((c) => c.at);
const HOMES = SITES.map((at, id) => { // flat walls halfway to every neighbor, with rounded corners
  const by = SITES.map((q) => [Math.atan2(q[1] - at[1], q[0] - at[0]), Math.hypot(q[0] - at[0], q[1] - at[1])]).filter((q) => q[1] > 0.1 && q[1] < 62);
  const reach = range(M, (i) => { const a = -Math.PI + (i / M) * TAU; return Math.min(26, by.reduce((sum, [b, d]) => sum + Math.max(0, Math.cos(a - b) / (d / 2 - 0.55)) ** 13, 1e-20) ** (-1 / 13)); });
  return { id, at, reach, near: Math.min(...reach) };
});
const swell = (b) => { const air = 1 - 1 / grown(b); return 1.75 * (air / 0.875) ** 2.2; }; // round with room to spare at first, pressed into flat sides at the end
function skin(c, b, n) { const R = c.near * swell(b); return range(n, (i) => { const u = (i / n) * M, j = Math.floor(u), d = lerp(c.reach[j % M], c.reach[(j + 1) % M], u - j); return polar((R ** -20 + d ** -20) ** (-1 / 20), -Math.PI + (i / n) * TAU, c.at); }); }
const HERO = HOMES.filter((c) => Math.abs(c.at[0] + 20) < 60 && Math.abs(c.at[1] + 52) < 14).reduce((a, c) => (c.near > a.near ? c : a)), [hx, hy] = HERO.at;

// The proteins around one bubble. Each waits in the water as a ball, then opens along the edge with its orange spots in the air.
const CHAINS = 6;
function chains(g, look, c, path, u, t, tight) {
  const n = path.length, at = (q) => { const w = (((q % 1) + 1) % 1) * n, i = Math.floor(w); return P(path[i % n], path[(i + 1) % n], w - i); };
  for (let i = 0; i < CHAINS; i++) {
    const k = phase(u, 0.45 * hash(i, c.id + 3), 0.45 * hash(i, c.id + 3) + 0.55), q0 = (i + 0.2 * spread(i, c.id)) / CHAINS, line = range(43, (j) => { const v = j / 42, q = q0 + ((v - 0.5) * 1.16) / CHAINS, p = at(q), a = Math.atan2(c.at[1] - p[1], c.at[0] - p[0]); return polar(0.12 + 0.2 * tight - lerp(0.62, 0.34, tight) * Math.cos(v * 6 * Math.PI), a, p); });
    const p = at(q0), a = Math.atan2(p[1] - c.at[1], p[0] - c.at[0]), home = polar(2.3 + 0.7 * hash(i, c.id + 5), a + 0.5 * spread(i, c.id + 6), p);
    protein(g, look, { at: P(home, p, phase(k, 0, 0.5)), r: 1.5, thick: 0.46, open: phase(k, 0.3, 1), path: line, sticky: [1 / 6, 1 / 2, 5 / 6], seed: i + c.id * 7, t, shake: 0.12 * (1 - k) });
  }
}

/** A peak pulled up by the whisk. It stands if the foam is firm and flops if it is not. */
function peak(x, y, h, bend) {
  let p = [x, y + 26], a = 0; const N = 34, mid = range(N + 1, (i) => { const u = i / N; if (i) { a = bend * u ** 2.4; p = [p[0] + (Math.sin(a) * (h + 26)) / N, p[1] - (Math.cos(a) * (h + 26)) / N]; } return { p, a, w: 3.2 * Math.sqrt(1 - u) + 40 * (1 - u) ** 1.35 + 78 * (1 - u) ** 7 }; });
  const side = (e) => mid.map(({ p: q, a: b, w }) => [q[0] + Math.cos(b) * w * e, q[1] + Math.sin(b) * w * e]);
  return { shape: [...side(-1), ...side(1).reverse()], left: side(-1), right: side(1), tip: mid.at(-1).p };
}
const lifted = (s) => { const f = heap(s.beat), x = clamp(s.wx, -96, 96), y = f.top(x), h = 130 * s.lift * phase(s.beat, 0.36, 0.85) * (1 - 0.62 * f.over), l = smooth(clamp(s.lift)); return { f, x, y, h, tip: [x - l * 40, lerp(-24, y - 150, s.lift)], rot: -l * (0.74 - 0.2 * clamp(-s.wx / 96)) + s.wx * 0.0016 * (1 - l) }; };
const GRIP = 288, grip = (s) => { const w = lifted(s); return polar(GRIP, w.rot - Math.PI / 2, w.tip); }, WIDE = { frame: [-250, -470, 500, 500], tall: [-245, -520, 490, 560] }, OUT = { frame: [-250, -590, 520, 620], tall: [-240, -600, 500, 640] };

export default {
  ask: "How can a runny egg white stand up in a peak?",
  live: true, still: 0.4,
  opening: { beat: 0, wx: 0, lift: 0, skin: 0, churn: 1 },
  frame: WIDE.frame, tall: WIDE.tall,
  title: { set: { beat: 1, wx: 0, lift: 1, skin: 1, churn: 0 }, frame: [-250, -560, 490, 588], tall: OUT.tall, room: [0.45, 0.02, 0.985, 1] },
  beats: [
    { say: "An egg white runs. It is nine parts water to one part protein.", at: "l", set: { wx: 40 } },
    { say: "Each stroke of the whisk folds in air. The white closes around the air and makes bubbles.", at: "br", flood: "clear", set: { beat: 0.31, wx: 20 }, frame: [-74, -88, 108, 56], tall: [-38, -83, 38, 49] },
    { say: "Proteins drift in the water between the bubbles. Each is a long chain wound up in a ball. The orange spots keep away from water, so they hide inside.", at: "bl", flood: "clear", set: { beat: 0.31, wx: 90 }, frame: [hx - 17, hy - 13, 38, 22], tall: [hx - 11, hy - 16, 24, 30] },
    { say: "Whisking pulls the chains loose. At the edge of a bubble a chain can open up, with its orange spots out of the water and in the air.", at: "r", flood: "clear", set: { beat: 0.31, wx: 90, skin: 0.62 }, room: [0, 0, 1, 1], frame: [hx - 20.6, hy - 8.1, 26, 16.2], tall: [hx - 14, hy - 10, 14, 18] },
    { say: "Open chains catch on each other. Now each bubble wears a skin, so it doesn't pop, and it doesn't join the bubble next to it.", at: "br", flood: "clear", set: { beat: 0.31, wx: 90, skin: 1 }, frame: [hx - 32, hy - 17, 60, 33], tall: [hx - 15, hy - 20, 32, 40] },
    { say: "Whisk on until there are seven parts air to one part egg white. The bubbles crowd in, only thin walls are left between them, and nothing can flow.", at: "bl", flood: AIR, set: { beat: 1, wx: 0, lift: 1, skin: 1 }, frame: [-60, -140, 104, 60], tall: [-26, -140, 46, 60] },
    { say: "Every bubble is wedged between its neighbors, so the peak stands.", size: "l", at: "l", set: { beat: 1, wx: 0, lift: 1, skin: 1, churn: 0 }, ...OUT },
  ],
  play: { say: "Whisk from side to side, then lift the whisk out. Find the point where the peak stands, and don't go past it.", at: "l", set: { beat: 0.52, wx: 30, lift: 0, skin: 1, churn: 0 }, ...OUT },
  handles: [{ keys: ["wx", "lift", "beat"], ranges: [[-80, 96], [0, 1], [0, 1.35]], label: ["Whisk, left to right", "Whisk, in or out of the bowl", "How long it has been beaten"], from: 8,
    value: (s) => { const b = s.beat, how = b < 0.36 ? "still runny" : b < 0.8 ? "soft, and a peak flops over" : b < 1.1 ? "stiff, and a peak stands" : "beaten too long, and water runs out of it"; return [`The whisk is ${Math.abs(s.wx) < 25 ? "in the middle" : s.wx < 0 ? "on the left" : "on the right"}`, s.lift > 0.5 ? `The whisk is out. The white is ${how}` : "The whisk is in the bowl", `The white is ${how}. It is ${grown(b).toFixed(1)} times its first size`]; },
    at: grip,
    drag: (p, s) => { let lift = 0, best = 1e9; for (let i = 0; i <= 50; i++) { const d = Math.abs(grip({ ...s, lift: i / 50 })[1] + 14 - p[1]); if (d < best) { best = d; lift = i / 50; } } let wx = 0; best = 1e9; for (let i = 0; i <= 88; i++) { const x = -80 + 2 * i, d = Math.abs(grip({ ...s, wx: x, lift })[0] - p[0]); if (d < best) { best = d; wx = x; } } return { wx, lift, beat: s.beat + (s.lift < 0.25 ? Math.abs(wx - s.wx) * 0.00042 : 0) }; } }],
  buttons: [{ name: "fresh", label: "Fresh egg white", from: 8, lasts: 1.5, set: { beat: 0.02, lift: 0 }, says: "The bowl holds one runny egg white" }],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, v = env.view, b = s.beat, S = { ...s, wx: s.wx + 62 * s.churn * Math.sin(b * 34) * (1 - phase(b, 0.24, 0.31)) }, W = lifted(S), { f } = W, air = 1 - 1 / grown(b), pale = mix(look.clear, look.white, 0.3 + 0.62 * f.firm);
    const xs = range(81, (i) => lerp(-f.R, f.R, i / 80)), line = xs.map((x) => [x, f.top(x)]), low = range(40, (i) => { const y = lerp(f.y, FLOOR, i / 39); return [innerAt(y), y]; }), body = [...line, ...low, ...[...low].reverse().map(([x, y]) => [-x, y])];
    shelf(g, look, { x0: -290, x1: 290, y: 0, part: "shadow" }); vessel(g, look, { shape: BOWL, part: "shadow" });
    shelf(g, look, { x0: -290, x1: 290, y: 0, shadow: null }); vessel(g, look, { shape: BOWL, part: "back" });
    // the far side of the heap, then the cut face
    const lift = 0.1 * f.R; g.poly([...xs.map((x) => [x, lerp(f.y, f.top(x), 0.9) - lift * Math.sqrt(Math.max(0, 1 - (x / f.R) ** 2))]), [f.R, f.y + 2], [-f.R, f.y + 2]], { fill: g.linear([-f.R, 0], [f.R, 0], [[0, shade(pale, 0.3)], [0.5, pale], [1, shade(pale, -0.16)]]), stroke: shade(look.clear, -0.42), width: 1.1 });
    const P0 = W.h > 1 ? peak(W.x, W.y, W.h, -lerp(3.1, 0.95, phase(b, 0.6, 1))) : null;
    const spin = S.wx * 0.07 * (1 - s.churn) + b * lerp(30, 3, s.churn), rod = (o) => whisk(g, look, { at: W.tip, rot: W.rot, spin, ...o });
    if (S.lift <= 0.02) rod(); else if (!P0) rod();
    if (P0) {
      const c = pale; g.poly(P0.shape, { fill: g.linear([W.x - 60, 0], [W.x + 60, 0], [[0, shade(c, 0.5)], [0.45, c], [1, shade(c, -0.2)]]), stroke: shade(look.clear, -0.42), width: 1.2 });
      g.with({ clip: P0.shape }, () => { for (const [e, a] of [[0.36, 0.5], [0.62, 0.7], [0.82, 0.5]]) g.line(P0.left.map((p, i) => P(p, P0.right[i], e)).slice(4, 32), { stroke: shade(look.clear, -0.3), width: 1.1, alpha: a * 0.6 }); });
      rod();
    }
    g.poly(body, { fill: g.linear([-f.R, f.y], [f.R * 0.5, 0], [[0, shade(mix(look.clear, look.white, 0.45 * f.firm), 0.2)], [1, shade(mix(look.clear, look.white, 0.3 * f.firm), -0.08)]]) });
    g.with({ clip: body }, () => {
      if (W.tip[1] > W.y) g.with({ alpha: 0.75 }, () => rod());
      // the bubbles, cut through
      if (b > 0.004) for (const c of HOMES) {
        const show = smooth(clamp((c.at[1] - f.top(clamp(c.at[0], -f.R, f.R)) - 3) / 7)); if (show < 0.02 || c.at[0] + 20 < v[0] || c.at[0] - 20 > v[2] || c.at[1] + 20 < v[1] || c.at[1] - 20 > v[3]) continue;
        const R = c.near * swell(b), big = R / g.px; if (big < 0.4) continue;
        const wet = f.over * phase(c.at[1], -70, -20), path = skin(c, b, big > 60 ? 108 : 40).map((p) => P(c.at, p, show * (1 - wet) * (1 - 0.3 * f.over * hash(c.id, 2)))); if (wet > 0.97) continue;
        const cool = phase(big, 24, 90), hue = (a, k) => mix(a, shade(AIR, k), cool); // from far off the foam is white
        g.poly(path, { fill: g.radial(c.at, R * 1.15, [[0, hue(mix(look.white, look.clear, 0.24), 0.5)], [0.62, hue(look.white, 0.12)], [0.86, hue(look.white, -0.04)], [1, hue(shade(look.white, 0.5), -0.16)]], [c.at[0] - R * 0.2, c.at[1] - R * 0.3]), stroke: shade(look.clear, lerp(-0.26, -0.42, phase(big, 14, 50))), width: clamp(big / 14, 0.8, 1.3), alpha: 0.94 });
        const shine = range(13, (i) => polar(R * 0.66, -2.15 + lerp(-0.45, 0.45, i / 12), c.at)); g.line(shine, { stroke: shade(look.white, 0.8), thick: R * 0.1, alpha: 0.9 * phase(big, 5, 14) * (1 - 0.7 * f.firm) }); g.line(range(9, (i) => polar(R * 0.72, 0.95 + lerp(-0.3, 0.3, i / 8), c.at)), { stroke: mix(look.clear, look.white, 0.6 * cool), thick: R * 0.06, alpha: 0.9 * phase(big, 5, 14) * (1 - f.firm) });
        const seen = phase(10 / g.px, 46, 82); if (seen > 0) g.with({ alpha: seen }, () => chains(g, look, c, path, s.skin, t, f.firm));
      }
      if (f.over > 0) { const y = FLOOR - 34 * f.over, w = innerAt(y); g.poly([...range(41, (i) => { const x = lerp(-w, w, i / 40); return [x, y + 1.6 * Math.sin(x * 0.06 + t * 2)]; }), ...low.filter((p) => p[1] > y), ...low.filter((p) => p[1] > y).reverse().map(([x, q]) => [-x, q])], { fill: mix(look.clear, look.water, 0.45), alpha: 0.95, stroke: shade(look.water, -0.4), width: 1 }); }
    });
    g.line(line, { stroke: shade(look.clear, -0.42), width: 1.2 });
    if (P0) { // the foam that stays in the wires
      const k = phase(S.lift, 0.35, 0.9) * f.firm, line2 = shade(look.clear, -0.42);
      if (k > 0.01) g.with({ at: W.tip, rot: W.rot }, () => {
        const q = (p) => [p[0] * k, p[1] * k];
        g.poly(CLUMP.map(q), { fill: g.linear(q([-74, -96]), q([64, -8]), [[0, shade(pale, 0.55)], [0.45, pale], [1, shade(pale, -0.26)]]), stroke: line2, width: 1.3 });
        for (const fold of [[[27, -119], [21, -103], [4, -95], [-10, -99]], [[-31, -128], [-29, -110], [-41, -97], [-54, -97]], [[-61, -58], [-42, -39], [-14, -39], [2, -52]], [[60, -52], [44, -30], [20, -23]]]) g.line(through(fold.map(q), 6), { stroke: line2, width: 1, alpha: 0.5 });
        for (const w of front(spin)) g.line(w, { stroke: look.edge, thick: 6, cap: "butt" }).line(w, { stroke: shade(look.copper, 0.08), thick: 4.2, cap: "butt" }).line(w.map((p) => add(p, [-0.9, 0])), { stroke: shade(look.copper, 0.6), thick: 1.2 });
      });
    }
    vessel(g, look, { shape: BOWL, part: "front" });
  },
  notes: {
    answer: "Whisking folds air into the egg white and pulls its proteins open. The open proteins gather at the edge of every bubble, link up and form a skin, so the bubbles last. When enough bubbles are packed together, each one is wedged between its neighbors and none can flow. The white is then mostly air, and it stands.",
    meet: [
      ["Copper bowls", "Cooks have used them for this for centuries. A trace of copper gets into the foam and helps keep the proteins from bonding too tightly, so it is harder to overbeat."],
      ["A speck of yolk", "Fat crowds the proteins off the edges of the bubbles. A little yolk in the white can keep it from ever getting stiff."],
      ["Beer", "The head lasts because proteins from the barley make skins around the bubbles. The bubbles in soda have none, and pop."],
      ["Meringue", "A foam of egg white and sugar, dried in a low oven until the skins are solid."],
    ],
    number: ["8×", "The most that one egg white can grow when it is beaten until stiff. Seven parts air join one part egg white. Many bowls get a little less."],
    wrong: ["The longer you beat it, the stiffer it gets.", "Past stiff, the proteins grip each other so hard that they squeeze the water out. The foam turns grainy, sinks and leaves a puddle."],
    about: { name: "Foam", wiki: "https://en.wikipedia.org/wiki/Foam" }, see: ["cells/protein-folding", "cooking/protein-setting", "cooking/emulsion"],
  },
};
