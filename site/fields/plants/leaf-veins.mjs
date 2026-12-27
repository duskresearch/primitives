import { along, clamp, hash, lerp, phase, range, smooth, spread, TAU, through } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { flow, leaf, leafAt, leafShape, onLeaf, stem, veinFlow, veinPath, VEINS } from "./parts.mjs";

// One leaf lying flat, 23 cm long, 10 units to the millimeter. The foot of its middle vein is at 0,0. On a phone it stands more upright.
const L = 2300, BITE = 0.056, turnOf = (env) => (env.tall ? -1.02 : -0.5), mapOf = (env) => leafAt({ at: [0, 0], rot: turnOf(env), L });
const { nodes: N, edges: E } = VEINS, WHOLE = veinFlow(), rankOf = N.map(() => 9); E.forEach((e) => { for (const i of [e.a, e.b]) rankOf[i] = Math.min(rankOf[i], e.rank); });
const thick = N.map(() => 0); E.forEach((e) => { for (const i of [e.a, e.b]) if (e.rank === rankOf[i]) thick[i] = Math.max(thick[i], e.w); });
// the same veins as a tree: only the way water takes to each spot when nothing is broken. Every other vein closes a loop.
const parent = N.map((_, i) => { const e = E[WHOLE.prev[i]]; return e ? (e.a === i ? e.b : e.a) : -1; }), inTree = new Set(WHOLE.prev), order = N.map((_, i) => i).sort((a, b) => WHOLE.far[a] - WHOLE.far[b]);
const HOLES = [[0.7, 0.115, 1], [0.27, -0.2, 1.15], [0.2, 0.2, 0.8], [0.62, -0.13, 0.75]], AT = [0.465, 0.002];
// where the camera goes in: the right bank of a side vein, wide enough at that size to carry the words
const RIB = E.filter((e) => e.rank === 2 && N[e.b].side < 0 && N[e.a].u > 0.4 && N[e.a].u < 0.62 && e.w * L > 4.2 && e.w * L < 7).sort((a, b) => a.w - b.w)[0], target = [(N[RIB.a].u + N[RIB.b].u) / 2, (N[RIB.a].v + N[RIB.b].v) / 2];
const closeUp = (tall, w, h, shift) => { const m = mapOf({ tall }), a = m(N[RIB.a].u, N[RIB.a].v), b = m(N[RIB.b].u, N[RIB.b].v), d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d], k = Math.sign(n[0]) * RIB.w * L, c = m(...target); return [c[0] + n[0] * k + shift - w / 2, c[1] + n[1] * k - h / 2, w, h]; };
const fit = (u, v) => { const ok = (q) => range(10, (i) => [u + Math.cos((i * TAU) / 10) * BITE * 1.2, q + Math.sin((i * TAU) / 10) * BITE * 1.2]).every(onLeaf); for (let i = 0; i < 60 && Math.abs(v) > 0.004 && !ok(v); i++) v *= 0.95; return v; };

/** The edge of a bite: a ring of small scallops, one for every mouthful. */
const biteRing = ([u, v], k, id) => range(66, (i) => { const f = (i / 66) * TAU, n = 9, r = BITE * k * (0.93 + 0.1 * Math.abs(Math.sin((f * n) / 2 + id)) + 0.05 * spread(Math.floor((f * n) / TAU + id), id + 3)); return [u + Math.cos(f) * r, v + Math.sin(f) * r]; });
const holesOf = (s) => [[s.u, fit(s.u, s.v), phase(s.bite, 0.5, 0.8)], ...HOLES.map((h, i) => [h[0], h[1], h[2] * phase(s.more, i * 0.18, 0.4 + i * 0.18)])].filter((h) => h[2] > 0.02);
/** Which spots go without water, in a leaf that only forks and in the real one. */
let last = { key: null };
function damage(s) {
  const H = holesOf(s), key = H.map((h) => h.map((x) => x.toFixed(4))).join(); if (key === last.key) return last;
  const cut = ([u, v]) => H.some((h) => Math.hypot(u - h[0], v - h[1]) < BITE * h[2] * 0.98), F = veinFlow(cut), dead = N.map((n) => cut([n.u, n.v])), tree = [...dead], since = N.map(() => 0);
  for (const i of order) if (parent[i] >= 0 && tree[parent[i]] && !dead[i]) { tree[i] = true; since[i] = since[parent[i]] + 1; } return (last = { key, H, F, dead, tree, since });
}

// Up close: the finest net, about a third of a millimeter from vein to vein, and the cells inside it. Life size against the leaf.
const lattice = (d, seed, j = 0.72) => (i, k) => { const n = i * 7919 + k * 104729 + seed; return [(i + k / 2 + j * (hash(n, 1) - 0.5)) * d, (k * 0.866 + j * (hash(n, 2) - 0.5)) * d]; };
const AROUND = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
function over(V, d, f) { const j0 = Math.floor(V[1] / d / 0.866) - 1, j1 = Math.ceil(V[3] / d / 0.866) + 1; for (let j = j0; j <= j1; j++) for (let i = Math.floor(V[0] / d - j / 2) - 1, e = Math.ceil(V[2] / d - j / 2) + 1; i <= e; i++) f(i, j); }
function net(V, d, seed) { const at = lattice(d, seed), out = []; over(V, d, (i, j) => { const c = at(i, j), q = AROUND.map(([a, b]) => at(i + a, j + b)), m = (k) => { const a = q[k], b = q[(k + 1) % 6]; return [(c[0] + a[0] + b[0]) / 3, (c[1] + a[1] + b[1]) / 3]; }, bend = (a, b, h) => { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; return [a, [x - (b[1] - a[1]) * h, y + (b[0] - a[0]) * h], b]; }; for (const k of [5, 0, 1]) out.push(through(bend(m((k + 5) % 6), m(k), 0.16 * spread(i * 31 + j * 57 + k, seed + 2)), 5)); }); return out; }

export default {
  ask: "How does water reach every part of a leaf?",
  live: true, still: 1.3,
  opening: { water: 0, loops: 1, bite: 0, more: 0, dry: 0, crawl: 0, u: AT[0], v: AT[1], beads: 0, soak: 0 },
  frame: [-350, -1300, 2500, 1900], tall: [-900, -2200, 2300, 2700],
  title: { set: { water: 0.42 }, frame: [-60, -1150, 1500, 1350], tall: [-560, -1950, 1750, 2250], at: "bl", room: [0.45, 0, 1.04, 1] },
  beats: [
    { say: "Water comes in at one end, through the stalk, and fills the thick middle vein first.", at: "l", set: { water: 0.2 }, frame: [-330, -640, 1300, 960], tall: [-520, -1010, 1120, 1330] },
    { say: "From there it turns off into side veins, and from those into finer and finer ones.", at: "r", set: { water: 1 }, frame: [640, -1370, 1400, 1300], tall: [-420, -1750, 1250, 1500] },
    { say: "The finest veins meet and close into loops smaller than a grain of sand. From there water soaks from cell to cell, and no cell is more than a few cells away.", at: "l", set: { water: 1, soak: 1 }, frame: closeUp(false, 11, 8, 4.4), tall: closeUp(true, 7.5, 9, 1.7), on: "water" },
    { say: "Now suppose the veins only forked, like the branches of a tree. Every patch of leaf would hang on one single pipe.", at: "r", set: { water: 1, loops: 0 }, frame: [640, -1370, 1400, 1300], tall: [-420, -1750, 1250, 1500] },
    { say: "One bite through the middle vein, and everything past it goes dry.", size: "l", at: "l", set: { water: 1, loops: 0, bite: 1, crawl: 1, dry: 1 }, frame: [-430, -1330, 2480, 1900], tall: [-720, -2100, 2000, 2450] },
    { say: "In most real leaves the veins close into loops. Where one is cut, water turns aside, goes around the hole, and comes back in on the other side.", at: "r", set: { water: 1, bite: 1, crawl: 1, beads: 1, dry: 1 }, frame: [580, -960, 1190, 960], tall: [150, -1270, 760, 900] },
    { say: "Each loop has two ways in. Cut one, and the water takes the other, so the cells stay wet even around a hole.", at: "l", set: { water: 1, bite: 1, crawl: 1, beads: 1, more: 1, dry: 1 }, frame: [-430, -1330, 2480, 1900], tall: [-720, -2100, 2000, 2450] },
  ],
  play: { say: "Drag the caterpillar. Water finds a way around almost any bite. Find the one place where a single bite dries out the whole leaf.", at: "l", set: { water: 1, bite: 1, crawl: 1, beads: 1, dry: 1, more: 0, u: 0.33, v: -0.1 } },
  handles: [{ key: "u", keys: ["u", "v"], ranges: [[0.045, 0.86], [-0.3, 0.3]], min: 0.045, max: 0.86, label: ["Where the caterpillar bites, along the leaf", "Where the caterpillar bites, across the leaf"], from: 8,
    value: (s) => { const D = damage(s), live = N.map((_, i) => i).filter((i) => !D.dead[i]), k = live.filter((i) => !Number.isFinite(D.F.far[i])).length / live.length, p = Math.round(s.u * 100); const dry = k > 0.98 ? "The whole leaf is dry" : k > 0.02 ? `${Math.round(k * 100)} percent of the leaf is dry` : "Water still reaches the whole leaf", q = Math.round((100 * Math.abs(s.v)) / 0.3); return [`The bite is ${p} percent of the way from the stalk to the tip. ${dry}`, `The bite is ${q < 6 ? "on the middle vein" : `${q} percent of the way out to the edge`}. ${dry}`]; },
    at: (s, env) => { const c = crawler(s, env); return c.head; },
    drag: (p, s, env) => { const a = -turnOf(env), h = crawler({ ...s, u: 0, v: 0 }, env).head, x = p[0] - h[0], y = p[1] - h[1], u = clamp((x * Math.cos(a) - y * Math.sin(a)) / L, 0.045, 0.86); return { u, v: fit(u, clamp((x * Math.sin(a) + y * Math.cos(a)) / L, -0.3, 0.3)) }; } }],
  strip: [2, 3, 5, 6],
  draw(g, s, env) {
    const { look } = env, m = mapOf(env), D = damage(s), V = env.view, wideNow = V[2] - V[0];
    {
      const vein = mix(look.leaf, look.root, 0.72), wet = mix(vein, look.water, 0.96), brown = shade(look.soil, 0.12), blade = mix(look.leaf, look.stem, 0.12), a0 = turnOf(env);
      // the shadow under the leaf, then its stalk
      g.with({ at: [34, 52] }, () => g.poly(leafShape.map(([u, v]) => m(u, v)), { fill: alpha(look.shadow, 0.42) }));
      const stalk = through([[-1500 * Math.cos(a0 - 1.12), -1500 * Math.sin(a0 - 1.12)], [-700 * Math.cos(a0 - 0.66), -700 * Math.sin(a0 - 0.66)], [-260 * Math.cos(a0 - 0.22), -260 * Math.sin(a0 - 0.22)], m(0.004, 0)], 12);
      // which spots are dry now: it spreads outward from the bite. When the loops close, green comes back in the order the water arrives
      const heal = phase(s.loops, 0.45, 1), sick = N.map((_, i) => (D.tree[i] && !D.dead[i] && Number.isFinite(D.F.far[i]) ? D.F.far[i] : -1)), last0 = Math.max(...sick), first0 = Math.min(...sick.filter((q) => q >= 0)), better = (i) => (sick[i] < 0 ? heal : smooth(clamp((heal * 1.3 - (sick[i] - first0) / (last0 - first0 || 1)) / 0.3))), dryness = N.map((n, i) => { const real = !Number.isFinite(D.F.far[i]) && !D.dead[i] ? 1 : 0, only = D.tree[i] && !D.dead[i] ? 1 : 0, spreadIn = phase(clamp((s.dry - 0.76) / 0.24) * 1.02, 0.5 * clamp(D.since[i] / 26), 0.5 + 0.5 * clamp(D.since[i] / 26)); return Math.max(real * s.dry, only * (1 - better(i)) * spreadIn); });
      const shown = { flow: WHOLE.flow, prev: WHOLE.prev, far: N.map((_, i) => (dryness[i] > 0.4 ? Infinity : 1)) }, torn = D.H.map((h, i) => biteRing(h, h[2], i));
      const near = wideNow < 900, deep = smooth((34 - wideNow) / 12);
      if (deep < 1) leaf(g, look, m, { veins: 2, water: s.water, flow: shown, torn, color: blade, veinColor: vein });
      else g.flood(blade);
      stem(g, look, stalk, { r: [34, 25], hairs: 0.5, color: s.water > 0 ? mix(look.stem, look.water, 0.35 * smooth(s.water * 8)) : look.stem });
      // fine veins. In a leaf that only forks, the ones that would close a loop draw back to both ends
      const lines = new Map(), put = (key, o, l) => { if (!lines.has(key)) lines.set(key, { o, l: [] }); lines.get(key).l.push(l); }, off = (i) => (rankOf[i] <= 2 ? thick[i] * 0.9 : 0), edge = wideNow * 0.1 + 90;
      const page = (u, v) => m(u, v), P2 = N.map((n) => m(n.u, n.v));
      E.forEach((e, k) => {
        if (e.rank < 3) return; const a = N[e.a], b = N[e.b], pa = P2[e.a]; if (near && (pa[0] < V[0] - edge || pa[0] > V[2] + edge || pa[1] < V[1] - edge || pa[1] > V[3] + edge)) return; if (D.dead[e.a] && D.dead[e.b]) return;
        const open = inTree.has(k) ? 1 : clamp(s.loops * 1.6 - 0.6 * hash(k, 3)), i0 = off(e.a) / e.len, i1 = 1 - off(e.b) / e.len; if (open <= 0.01 || i1 <= i0) return;
        const bow = 0.1 * spread(k, 6), nu = -(b.v - a.v) * bow, nv = (b.u - a.u) * bow, q = (t) => { const c = 4 * t * (1 - t); return page(lerp(a.u, b.u, t) + nu * c, lerp(a.v, b.v, t) + nv * c); }, seg = (x, y) => range(5, (i) => q(lerp(x, y, i / 4)));
        const dry = Math.max(dryness[e.a], dryness[e.b]) > 0.4, wetted = !dry && s.water > 0 && Math.max(a.far, b.far) < s.water * 1.02, w = Math.max(e.w * 2 * L, 0.6 * g.px), key = `${Math.round(Math.log(w) * 4)}${dry ? "d" : wetted ? "w" : "n"}${e.rank}`, o = { stroke: dry ? brown : wetted ? wet : vein, thick: w, alpha: e.rank === 3 ? 0.95 : 0.72 };
        if (open >= 1) put(key, o, seg(i0, i1)); else { const h = (open * (i1 - i0)) / 2; put(key, o, seg(i0, i0 + h)); put(key, o, seg(i1, i1 - h)); }
      });
      const holeClip = torn.length ? { clip: [[[-1e5, -1e5], [1e5, -1e5], [1e5, 1e5], [-1e5, 1e5]], ...torn.map((t) => t.map(([u, v]) => m(u, v)))], rule: "evenodd" } : {};
      const fine = () => { for (const { o, l } of [...lines.values()].sort((a, b) => a.o.thick - b.o.thick)) g.line(l, o); };
      if (deep < 1) g.with(holeClip, fine);
      if (Math.max(...dryness) > 0.02) { // dead tissue, with its veins still showing
        const pools = []; N.forEach((n, i) => { const d = dryness[i]; if (d > 0.02) pools.push(range(12, (k) => m(n.u + Math.cos((k / 12) * TAU) * 0.05 * smooth(d), n.v + Math.sin((k / 12) * TAU) * 0.05 * smooth(d)))); });
        g.with(holeClip, () => g.with({ clip: pools }, () => { leaf(g, look, m, { veins: 2, flow: { ...shown, far: N.map(() => Infinity) }, color: mix(mix(look.petal, look.soil, 0.5), look.root, 0.16), veinColor: brown }); g.line([...lines.values()].flatMap((q) => q.l), { stroke: brown, thick: 3.2, alpha: 0.55 }); }));
      }
      if (wideNow < 520) { const all = [[0, 1], [2, 1], [0, 3], [2, 3]].every(([a, b]) => { const c = Math.cos(a0), n = Math.sin(a0), x = V[a], y = V[b]; return onLeaf([(x * c + y * n) / L, (y * c - x * n) / L]); }), net = () => tissue(g, look, m, s, V, { vein, wet, deep, blade, wideNow }); all ? net() : g.with({ clip: leafShape.map(([u, v]) => m(u, v)) }, net); }
      if (wideNow < 520) { ribs(g, look, m, smooth((520 - wideNow) / 200), wet, V); fine(); }
      if (s.beads > 0) { // the ways water goes now, to spots all over the leaf
        const goals = near ? [0.62, 0.7, 0.8, 0.56, 0.9] : [0.95, 0.72, 0.55, 0.35, 0.8, 0.6, 0.25]; (near ? goals : goals.slice(0, 5)).flatMap((u, i) => [[u, 0.02 + 0.26 * (1 - u) * (0.5 + hash(i, 4) * 0.6)], [u, -0.02 - 0.26 * (1 - u) * (0.5 + hash(i, 5) * 0.6)]]).forEach(([u, v], j) => {
          let b = 0, d = 9; N.forEach((n, i) => { const e = Math.hypot(n.u - u, n.v - v); if (e < d) { d = e; b = i; } }); if (!Number.isFinite(D.F.far[b])) return;
          flow(g, look, veinPath(b, D.F).map(([x, y]) => m(x, y)), { t: env.t + (j % 3) * 0.263, speed: 190, gap: 150, size: near ? 9.5 : 13, alpha: s.beads, color: shade(look.water, 0.22) }); });
      }
      if (s.crawl > 0.001) caterpillar(g, look, crawler(s, env));
    }
  },
  notes: {
    answer: "Through its veins. One thick vein brings water in from the stalk and divides into finer and finer ones. In most leaves the finest join up into closed loops, so no cell is more than a few cells from water. The loops also give water a second way in when an insect chews through a vein.",
    meet: [["A lemon leaf", "In 2010 physicists punched a hole through the middle vein of one and fed it glowing dye. The dye went around the hole and filled the far side."], ["A ginkgo leaf", "Its veins fork again and again and hardly ever join. In the same kind of test, water did not get around the damage as well as it did in the lemon leaf."], ["Street maps", "A neighborhood of dead ends is cut off by one closed road. A grid gives you a way around, and leaves work like the grid."]],
    number: ["2 ways in", "The least a loop gives to every spot on it. Close one side, and water still comes from the other."],
    wrong: ["Leaf veins branch like a tree.", "Only the big ones do. In most broad leaves the small veins join up again into a net with thousands of loops."],
    about: { name: "Leaf veins", wiki: "https://en.wikipedia.org/wiki/Leaf" }, see: ["plants/transpiration", "internet/rerouting", "body/lungs", "architecture/truss"],
  },
};

/** The finest net of veins with the cells it feeds. Everything is placed on the leaf, so it is there before the camera arrives. */
function tissue(g, look, m, s, V, { vein, wet, deep, blade, wideNow }) {
  const o = m(...target), netIn = smooth((95 - wideNow) / 45), W = [V[0] - o[0], V[1] - o[1], V[2] - o[0], V[3] - o[1]], mid = smooth((400 - wideNow) / 170), D1 = 15, D2 = 3.1;
  g.with({ at: o }, () => {
    if (deep > 0.01) {
      const seed = lattice(D2, 7), d = 0.43, cell = lattice(d, 3, 0.2), cols = range(9, (i) => mix(blade, look.water, (i / 8) * 0.62)); g.with({ alpha: deep }, () => {
        g.rect(W[0] - 1, W[1] - 1, W[2] - W[0] + 2, W[3] - W[1] + 2, { fill: shade(look.leaf, -0.42) });
        over(W, d, (i, j) => {
          const p = cell(i, j), J = Math.round(p[1] / (D2 * 0.866)), I = Math.round(p[0] / D2 - J / 2); let a = 9, b = 9; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const q = seed(I + x, J + y), e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
          const away = (b - a) / 2, n = i * 53 + j * 97, k = clamp(1.05 - away / (D2 * 0.62)) * phase(s.soak * 1.6, away / D2, 0.6 + away / D2), r = d * (0.48 + 0.04 * hash(n, 5));
          g.circle(p, r, { fill: shade(cols[Math.round(clamp(k) * 8)], 0.07 * spread(n, 6)), stroke: shade(look.leaf, -0.55), width: 0.8 });
          if (g.px < 0.02) for (let t = 0; t < 6; t++) { const f = t * 1.047 + hash(n, 8) * 6; g.circle([p[0] + Math.cos(f) * r * 0.68, p[1] + Math.sin(f) * r * 0.68], r * 0.17, { fill: shade(look.leaf, -0.2) }); }
          g.circle([p[0] - r * 0.3, p[1] - r * 0.36], r * 0.2, { fill: shade(look.stem, 0.35), alpha: 0.55 });
        });
      });
    }
    const draw = (l, w, a) => { g.line(l, { stroke: look.edge, thick: w * 1.3, alpha: a * 0.55 }).line(l, { stroke: s.water > 0.5 ? wet : vein, thick: w, alpha: a }).line(l.map((q) => q.map((p) => [p[0] - w * 0.16, p[1] - w * 0.2])), { stroke: shade(wet, 0.5), thick: w * 0.2, alpha: a * 0.6 }); };
    if (netIn > 0.01) draw(net(W, D2, 7), 0.36, netIn);
    draw(net(W, D1, 11), 1.15, mid);
  });
}
/** Up close, the middle vein and the side veins lie over the net that joins them. */
function ribs(g, look, m, a, wet, V) {
  const out = []; for (const e of E) if (e.rank < 3) { const p = m(N[e.a].u, N[e.a].v), q = m(N[e.b].u, N[e.b].v), r = e.w * L; if (Math.max(p[0], q[0]) > V[0] - r && Math.min(p[0], q[0]) < V[2] + r && Math.max(p[1], q[1]) > V[1] - r && Math.min(p[1], q[1]) < V[3] + r) out.push([p, q, r]); }
  g.with({ alpha: a }, () => { for (const [p, q, r] of out) g.line([p, q], { stroke: look.edge, thick: r * 2 + 2.6 * g.px, cap: "round" });
    for (let i = 0; i < 9; i++) for (const [p, q, r] of out) { const o = -0.016 * i * r; g.line([p, q].map((v) => [v[0] + o, v[1] + o]), { stroke: shade(wet, -0.34 * (1 - i / 8) ** 1.6), thick: r * (2 - 0.055 * i), cap: "round" }); }
    for (const [p, q, r] of out) if (r > 60 * g.px) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]; g.line(range(9, (i) => [p, q].map((v) => [v[0] + n[0] * r * (i / 4 - 1) * 0.82, v[1] + n[1] * r * (i / 4 - 1) * 0.82])), { stroke: shade(wet, -0.3), width: 1.1, alpha: 0.35 }); } }); // the bundled pipes inside
}
/** Where the caterpillar is: it comes in from the lower edge of the leaf and stops with its head at the bite. */
function crawler(s, env) {
  const m = mapOf(env), c = m(s.u, fit(s.u, s.v)), walk = phase(s.crawl, 0, 0.55), r = BITE * L * 0.9, a = env.tall ? 0.55 : 0.9, way = through([[0, 0], [90, 26], [190, 6], [300, 40], [420, 20], [900, 60], [1500, 20], [2300, 60]].map(([x, y]) => { const X = x + r; return [c[0] + X * Math.cos(a) - y * Math.sin(a), c[1] + X * Math.sin(a) + y * Math.cos(a)]; }), 10);
  const from = (1 - walk) * 1700, len = way.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0), 0), at = (d) => along(way, clamp((from + d) / len)); return { at, head: at(0).p, t: env.t ?? 0, moving: walk < 0.999 ? walk * 40 : 0 };
}
function caterpillar(g, look, { at, t, moving }) {
  const n = 12, gap = 27, skin = mix(look.stem, look.petal, 0.3), segs = range(n, (i) => { const q = at(i * gap + 4 * Math.sin(moving - i * 0.9) * (moving ? 1 : 0)), r = 30 * (i === 0 ? 0.8 : i > n - 3 ? 0.86 - 0.12 * (i - n + 3) : 1) * (1 + 0.03 * Math.sin(t * 2 - i * 0.6)); return { ...q, r, i }; });
  for (const { p, r } of segs) g.circle([p[0] + 9, p[1] + 13], r * 1.05, { fill: alpha(look.shadow, 0.4) });
  for (const { p, r, dir, i } of segs) if ((i > 0 && i < 4) || (i > 5 && i < 10) || i === n - 1) for (const d of [1, -1]) g.circle([p[0] - dir[1] * d * r * 0.98, p[1] + dir[0] * d * r * 0.98], i < 4 ? 5.5 : 8.5, { fill: i < 4 ? look.hull : shade(skin, -0.2), stroke: look.edge, width: 0.9 });
  for (const { p, r, dir, i } of segs.reverse()) {
    const head = i === 0, c = head ? look.coral : skin; g.circle(p, r, { fill: g.radial([p[0] - r * 0.4, p[1] - r * 0.45], r * 1.6, [[0, shade(c, 0.42)], [0.45, c], [1, shade(c, -0.45)]]), stroke: look.edge, width: 1.3 });
    const side = [-dir[1], dir[0]]; if (head) { for (const d of [1, -1]) g.circle([p[0] + side[0] * d * r * 0.5 - dir[0] * r * 0.4, p[1] + side[1] * d * r * 0.5 - dir[1] * r * 0.4], 4.6, { fill: look.hull }); g.line([1, -1].map((d) => [[p[0] - dir[0] * r * 0.9 + side[0] * d * 6, p[1] - dir[1] * r * 0.9 + side[1] * d * 6], [p[0] - dir[0] * r * 1.25 + side[0] * d * 3, p[1] - dir[1] * r * 1.25 + side[1] * d * 3]]), { stroke: look.hull, width: 2.4 }); }
    else { const bar = (k, w, col) => g.line([[p[0] - dir[0] * r * 0.55 + side[0] * r * k, p[1] - dir[1] * r * 0.55 + side[1] * r * k], [p[0] + dir[0] * r * 0.55 + side[0] * r * k, p[1] + dir[1] * r * 0.55 + side[1] * r * k]], { stroke: col, thick: w, cap: "round" }); bar(0, 7, shade(look.leaf, -0.35)); for (const k of [0.55, -0.55]) g.circle([p[0] + side[0] * r * k, p[1] + side[1] * r * k], 3.6, { fill: look.hull }); }
  }
}
