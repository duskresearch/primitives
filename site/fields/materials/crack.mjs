import { TAU, add, clamp, hash, lerp, phase, range, smooth, spread, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ball, bond, crackPath, crumbs, force, gash, hand, oval, pullLines } from "./parts.mjs";

// A sheet of glass on a bench: x along it, up from its underside, z away from us. 9 units are a millimeter, so the sheet is 4 thick.
const W = 450, H = 36, Z = 420, PEN = 44, SCRATCH = 8, TOP = -PEN - H, K = 0.17; // K: how wide a crack gapes behind its tip
const WAY = crackPath([0, 0], [0, H], { seed: 6, rough: 0.35, step: 0.8 }), wayX = (y) => { const i = clamp((y / H) * (WAY.length - 1), 0, WAY.length - 1), a = Math.floor(i), b = Math.min(WAY.length - 1, a + 1); return lerp(WAY[a][0], WAY[b][0], i - a); };
// ---- Glass, atom by atom: every silicon holds three oxygens in this flat picture, and the rings come in all sizes
const NET = (() => { const cells = crumbs({ box: [-2.1, SCRATCH - 1.2, 4.2, 3.2], size: 0.212, seed: 9 }), at = new Map(), pts = [], edges = new Map();
  const id = (p) => { const k = p.map((v) => v.toFixed(4)).join(); if (!at.has(k)) { at.set(k, pts.length); pts.push(p); } return at.get(k); };
  for (const c of cells) c.shape.forEach((v, i) => { const a = id(v), b = id(c.shape[(i + 1) % c.shape.length]); if (a !== b) edges.set(Math.min(a, b) + "-" + Math.max(a, b), [a, b]); });
  const E = [...edges.values()], edge = pts.map((p) => Math.abs(p[0]) > 2.05 || p[1] < SCRATCH - 1.15 || p[1] > SCRATCH + 1.95); // let the net settle until every bond is about as long as the next
  for (let k = 0; k < 160; k++) { const push = pts.map(() => [0, 0]); const pair = (a, b, want, stiff, only) => { const u = [pts[b][0] - pts[a][0], pts[b][1] - pts[a][1]], l = Math.hypot(...u) || 1e-6; if (only && l > want) return; const q = (stiff * (l - want)) / l; push[a][0] += u[0] * q; push[a][1] += u[1] * q; push[b][0] -= u[0] * q; push[b][1] -= u[1] * q; };
    for (const [a, b] of E) pair(a, b, 0.128, 0.2); const by = pts.map(() => []); for (const [a, b] of E) { by[a].push(b); by[b].push(a); } for (const n of by) for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) pair(n[i], n[j], 0.21, 0.1, true);
    pts.forEach((p, i) => { if (!edge[i]) { p[0] += push[i][0]; p[1] += push[i][1]; } }); }
  return { pts, edges: E.map(([a, b]) => ({ a, b, cut: (pts[a][0] < wayX(pts[a][1])) !== (pts[b][0] < wayX(pts[b][1])), y: (pts[a][1] + pts[b][1]) / 2 })) }; })();
/** Where a point of the glass goes when the crack has come down to d: the exact shape near a sharp tip. */
const pulled = ([x, y], d) => { const u = x - wayX(y), v = y - d, r = Math.hypot(u, v); return [x + K * Math.sqrt(r) * Math.sin(Math.atan2(u, v) / 2), y]; };

// ---- The second pane, face on, with a crack from its far edge
const STREAKS = [[0.1, 0.1, 0.3], [0.24, 0.02, 0.34], [0.58, 0.08, 0.28], [0.685, 0.016, 0.32], [0.86, 0.05, 0.22]], sheet = (look, m) => [[0, mix(look.bottle, look.glass, 0.62), 0.5], [0.5, mix(look.bottle, look.glass, 0.86), 0.12], [1, mix(look.bottle, look.glass, 0.5), 0.3]].map(([k, c, v]) => [k, mix(c, mix(look.glass, look.ground, v), m)]);
const CX = 225, SHARP = 0.4, HOLE = 13, STAND = 36, FACE = crackPath([CX, Z], [CX, 0], { seed: 12, rough: 9, step: 17 });
const crowd = (s) => oval(s.len, lerp(SHARP, HOLE, s.hole)).crowd, broken = (s) => crowd(s) > STAND, mine = (s) => ({ ...s, len: s.cut, hole: s.bore });

export default {
  ask: "Why does glass break along a scratch?",
  opening: { score: 1, tool: 0, rule: 0, pen: 0, press: 0, bend: 0, lines: 0, d: SCRATCH, night: 0, snap: 0, rise: 0, low: 0, len: 0, hole: 0, load: 0, fresh: 0, cut: 70, bore: 0 },
  frame: [-560, -520, 1260, 660], tall: [-190, -560, 560, 720],
  title: { set: { score: 0.66, tool: 1, rule: 1 }, at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], frame: [-478, -434, 950, 508], tall: [-150, -420, 360, 500] },
  beats: [
    { say: "A glass cutter makes a scratch you can hardly feel, with a fine crack under it, about a tenth of the way down. Most of the glass is still there.", set: { score: 0.93, tool: 1, rule: 1 }, frame: [-190, -190, 380, 230], tall: [-88, -286, 180, 304], at: "bl" },
    { say: "With a pencil under the scratch, a glazier presses on both sides. The sheet bends, and its top is pulled to the left and to the right.", set: { pen: 1, press: 1, bend: 1 }, frame: [-500, -300, 1110, 400], tall: [-200, -300, 440, 440], at: "bc" },
    { say: "The pull runs through the glass from side to side. It can't cross the scratch, so it squeezes past the tip. (The scratch is drawn far too deep.)", set: { pen: 1, press: 1, bend: 1, lines: 1, low: 1 }, frame: [-46, TOP - 6, 92, 50], tall: [-12, TOP - 3, 24, 40], at: "tl" },
    { say: "At the tip, the pull is\nhundreds of times as strong.", size: "l", set: { pen: 1, press: 1, bend: 1, lines: 1, low: 1 }, frame: [-13.5, TOP - 5.4, 27, 17], tall: [-5, TOP + 0.5, 10, 12.5], at: "tl", room: [0, 0, 1, 1] },
    { say: "It bears hardest on one bond between two atoms, drawn here far too large. The bond snaps, and the next one gets the pull.", set: { pen: 1, press: 1, bend: 1, lines: 1, low: 1, night: 1, d: SCRATCH + 0.62 }, frame: [-1.15, TOP + SCRATCH - 0.42, 2.3, 1.45], tall: [-0.65, TOP + SCRATCH - 0.4, 1.3, 1.6], at: "bl", flood: "night" },
    { say: "The pull crowds at every new tip, so the crack keeps running. It is through the sheet in about three millionths of a second.", set: { pen: 1, press: 1, bend: 1, lines: 1, low: 1, d: 25 }, frame: [-34, TOP - 9, 68, 48], tall: [-11.5, TOP - 2.5, 23, 38], at: "bl", room: [0, 0, 1, 1] },
    { say: "The scratch has a sharp tip from one end of the sheet to the other, so that is where the glass comes apart.", set: { pen: 1, press: 1, bend: 1, d: 90, snap: 1 }, frame: [-520, -300, 1160, 420], tall: [-200, -300, 440, 440], at: "bc" },
    { say: "A sharp tip gathers the pull onto one bond at a time, and a scratch is one long sharp tip. A round hole shares the pull among many bonds, so a crack that runs into one usually stops.", set: { d: 90, snap: 1, rise: 1, len: 150, hole: 1, load: 0.6 }, frame: [-84, -446, 600, 470], tall: [-46, -600, 542, 660], at: "r" },
  ],
  play: { say: "Drag the crack longer and pull. Find the length that breaks the glass, then save the glass with a hole.", set: { fresh: 1, load: 0.4 }, frame: [-112, -474, 672, 500], tall: [-46, -600, 542, 660], at: "r" },
  handles: [{ key: "cut", min: 12, max: 330, label: "Length of the crack", from: 9, value: (s) => `The pull at the tip is ${Math.round(crowd(mine(s)))} times as strong, and the glass ${broken(mine(s)) ? "would break" : "would hold"}`, at: (s, env) => { const t = env?.since?.pull ?? Infinity, tb = (1.3 * STAND) / crowd(mine(s)); return [CX - (t < 1e6 && broken(mine(s)) ? 46 * smooth((t - tb - 0.1) / 0.8) : 0), -Z + s.cut]; }, drag: (p) => p[1] + Z }],
  buttons: [
    { name: "pull", label: "Pull", from: 9, lasts: 2.6, set: { load: 1 }, says: (s) => (broken(mine(s)) ? "The crack runs through, and the pane is in two" : "The pull crowds at the tip, and the pane holds") },
    { name: "drill", label: "Drill a hole", from: 9, lasts: 0.8, set: { bore: 1, load: 0.4 }, says: (s) => `A round hole now ends the crack, and the pull there is ${Math.round(oval(s.cut, HOLE).crowd)} times as strong` },
  ],
  draw(g, s, env) {
    const { look, view, px } = env, d = Math.min(H, s.d), bright = mix(look.glass, look.spark, 0.3);
    g.flood(mix(look.ground, look.night, s.night));
    // ---- the shape of the sheet: flat, bent over the pencil, or snapped and leaning on it
    const up = PEN * phase(s.pen, 0, 0.55) * (1 - s.rise), D = [lerp(0.6 * (1 - s.low), 0, s.rise), lerp(-0.38 * (1 - s.low), -1, s.rise)], thin = 1 - 0.76 * s.rise, away = 760 * phase(s.rise, 0, 0.7), V = phase(s.snap, 0.2, 1) * (1 - s.rise), M = phase(s.rise, 0, 0.6);
    const f = (x) => { const u = Math.abs(x) / W; return -up + lerp(13 * s.bend * u * u, up * u, V); }, tilt = (x) => { const u = Math.abs(x) / W, k = lerp((26 * s.bend * u) / W, up / W, V) * Math.sign(x || 1); return [k, -1]; };
    const P = (x, h, z, side = Math.sign(x) || 1) => { const n = tilt(x === 0 ? side * 0.001 : x), a = side * 9 * V - (side < 0 ? away : 0); return [x + a + n[0] * h * thin + z * D[0], f(x) + n[1] * h * thin + z * D[1]]; };
    const xs = (a, b) => range(17, (i) => lerp(a, b, i / 16)), top = (a, b, sd) => [...xs(a, b).map((x) => P(x, H, 0, sd)), ...xs(b, a).map((x) => P(x, H, Z, sd))], front = (a, b, sd) => [...xs(a, b).map((x) => P(x, H, 0, sd)), ...xs(b, a).map((x) => P(x, 0, 0, sd))];
    const near = px < 0.02, two = V > 0.0001 || s.rise > 0;
    // ---- shadow and pencil
    if (!near) {
      const sh = (a, b) => g.poly([[a + 6, 4], [b + 14, 4], [b + 14 + Z * D[0], 10 + Z * D[1]], [a + 6 + Z * D[0], 10 + Z * D[1]]], { fill: look.shadow, alpha: 0.42 });
      if (s.rise < 0.999) sh(-W - away, two ? -away : W); if (two && s.rise < 0.999) sh(0, W);
      const slide = -60 - 900 * (1 - phase(s.pen, 0.25, 1)) - 900 * phase(s.rise, 0, 0.5), q = 22;
      if (s.pen > 0.05 && s.rise < 0.6) { // a six-sided pencil, lying on one flat side, seen end on
        const hex = range(6, (i) => [q * 1.1 * Math.cos((i / 6) * TAU), -q * 0.96 + q * 1.1 * Math.sin((i / 6) * TAU)]), at = (p, z) => add(p, [z * D[0], z * D[1]]), far = Z + 60 + Math.min(0, slide + 60);
        g.poly([at([-20, 6], slide), at([40, 6], slide), at([40, 6], far), at([-20, 6], far)], { fill: look.shadow, alpha: 0.5 });
        for (const [i, c] of [[4, 0.3], [5, -0.05], [0, -0.42]]) { const a = hex[i], b = hex[(i + 1) % 6]; g.poly([at(a, slide), at(b, slide), at(b, far), at(a, far)], { fill: shade(mix(look.chain, look.fire, 0.45), c), stroke: look.edge, width: 1.1 }); }
        g.poly(hex.map((p) => at(p, slide)), { fill: mix(look.wood, look.cream, 0.45), stroke: look.edge, width: 1.5 }).circle(at([0, -q * 0.96], slide), 7.5, { fill: look.carbon, stroke: look.edge, width: 1.2 });
      }
    }
    // ---- one piece of glass
    const pen = { stroke: look.edge, width: 1.4, join: "round" }, piece = (a, b, sd, end) => {
      const t = top(a, b, sd), fr = front(a, b, sd);
      if (!near) { g.poly([P(a, 0, Z, sd), P(b, 0, Z, sd), P(b, 0, 0, sd), P(a, 0, 0, sd)], { fill: look.glass, alpha: 0.18 }); g.poly(t, { fill: g.linear(P(-W, H, 0, sd), P(W, H, Z, sd), sheet(look, M)), alpha: lerp(0.72, 1, M), ...pen });
        g.with({ clip: t }, () => { for (const [u, k, v] of STREAKS) { const x = lerp(-W, W, u), m = 2 * W * k; g.poly([P(x, H, 0, sd), P(x + m, H, 0, sd), P(x + m + 60, H, Z, sd), P(x + 60, H, Z, sd)], { fill: mix(look.glass, look.spark, M), alpha: v }); } }); }
      if (end) g.poly([P(b, H, 0, sd), P(b, H, Z, sd), P(b, 0, Z, sd), P(b, 0, 0, sd)], { fill: g.linear(P(b, 0, 0, sd), P(b, 0, Z, sd), [[0, shade(look.bottle, -0.4)], [0.35, look.bottle], [0.6, mix(look.bottle, look.glass, 0.25)], [1, shade(look.bottle, -0.3)]]), ...pen });
      g.poly(fr, { fill: g.linear([0, f(0) - H], [0, f(0)], [[0, bright], [0.55, mix(look.glass, look.bottle, 0.1)], [1, mix(look.glass, look.bottle, 0.36)]].map(([k, c]) => [k, mix(mix(c, look.bottle, M), look.night, s.night)])), ...pen }).line(xs(a, b).map((x) => add(P(x, H, 0, sd), [0, 1.6])), { stroke: look.spark, width: 1.5, alpha: 0.85 * (1 - s.night) * (1 - M) });
    };
    const wall = (sd) => g.with({ alpha: clamp(V * 8) }, () => g.poly([P(0, H, 0, sd), P(0, H, Z, sd), P(0, 0, Z, sd), P(0, 0, 0, sd)], { fill: g.linear(P(0, 0, 0, sd), P(0, 0, Z, sd), [[0, look.spark], [0.45, shade(look.spark, -0.14)], [0.6, look.spark], [1, shade(look.spark, -0.2)]]), ...pen }));
    if (!two) piece(-W, W, 1, true);
    else { if (s.rise < 0.98) { piece(-W, 0, -1, false); wall(-1); } if (s.rise < 0.999) piece(0, W, 1, true); const e = smooth(s.fresh); if (s.rise > 0.5 && e < 1) g.with({ at: [0, (90 - view[1]) * -e] }, () => this.pane(g, s, { ...env, hands: false, since: {} }, P)); if (e > 0) g.with({ at: [0, (view[3] + 500) * (1 - e)] }, () => this.pane(g, mine(s), env, P)); }
    // ---- the scratch on top, and the ruler that kept it straight
    if (!two && !near) { const z0 = Z * (1 - s.score); g.line([P(0, H, z0), P(0, H, Z)], { stroke: look.edge, width: 4.6 }).line([P(0, H, z0), P(0, H, Z)], { stroke: look.spark, width: 2.8 }); }
    if (s.rule > 0.001) { const x = -72 - 1100 * (1 - s.rule), R = (u, h, z) => add(P(0, H, z), [x + u, -h]); g.poly([R(4, 0, -50), R(66, 0, -50), R(66, 0, Z + 40), R(4, 0, Z + 40)], { fill: look.shadow, alpha: 0.5 });
      g.poly([R(0, 9, -50), R(56, 9, -50), R(56, 9, Z + 40), R(0, 9, Z + 40)], { fill: g.linear(R(0, 0, 0), R(56, 0, 0), [[0, shade(look.wood, 0.34)], [1, shade(look.wood, 0.12)]]), ...pen }).poly([R(56, 9, -50), R(56, 0, -50), R(56, 0, Z + 40), R(56, 9, Z + 40)], { fill: shade(look.wood, -0.4), ...pen }).poly([R(0, 9, -50), R(56, 9, -50), R(56, 0, -50), R(0, 0, -50)], { fill: shade(look.wood, -0.12), ...pen });
      g.line(range(55, (i) => [R(56, 9, -46 + i * 9), R(56 - (i % 10 ? (i % 5 ? 9 : 15) : 22), 9, -46 + i * 9)]), { stroke: look.edge, width: 1 }); }
    if (s.tool > 0.001) cutter(g, look, add(P(0, H, Z * (1 - s.score)), [700 * (1 - s.tool), -900 * (1 - s.tool)]), s.score);
    // ---- inside the glass
    const y0 = -up - H;
    if (px < 2 && V < 0.2 && s.rise === 0) {
      const run = phase(s.d, 26, 48), way = range(41, (i) => { const y = d * (i / 40) ** 0.6; return [wayX(y), y]; }).map(([x, y]) => [x, y, K * (1 - V * 5) * Math.sqrt(Math.max(0, Math.min(s.d, 40) - y))]);
      if (s.lines > 0) { const L = pullLines({ at: [wayX(d), y0], half: Math.round(d * 40) / 40, r: 0.006, reach: 62, gap: 1.35, n: 20, fine: 74 }), a = 1 - run; g.with({ clip: front(-W, W, 1) }, () => L.forEach((l, i) => { const k = phase(s.lines, 0.3 + i * 0.012, 0.76 + i * 0.012), m = (l.length - 1) / 2; if (k > 0) g.line(k >= 1 ? l : [upto(l.slice(0, m + 1), k), upto(l.slice(m).reverse(), k)], { stroke: look.pull, thick: Math.max(0.05, Math.min(0.3, 2.6 * px)), alpha: a * (1 - 0.86 * (i / 19) ** 1.6) * (1 - s.night) }); })); }
      if (px < 1 && s.score > 0.99) { const e = Math.min(0.12, 1.4 * px) * (1 - V * 5); g.poly([...way.map(([x, y, w]) => [x - w - e, y0 + y]), ...way.map(([x, y, w]) => [x + w + e, y0 + y]).reverse()], { fill: look.edge, alpha: 1 - s.night }).poly([...way.map(([x, y, w]) => [x - w, y0 + y]), ...way.map(([x, y, w]) => [x + w, y0 + y]).reverse()], { fill: look.spark }); g.glow([wayX(d), y0 + d], Math.min(3.2, 90 * px), look.spark, 0.8 * (1 - V * 5) * (1 - 0.5 * s.night) * clamp((H - s.d) / 5)); }
      // the atoms at the tip
      const seen = clamp((4.5 - (view[2] - view[0])) / 1.5);
      if (seen > 0) { const r = 0.034, at = NET.pts.map((p) => add(pulled(p, d), [0, y0])), inView = (p) => p[0] > view[0] - 0.2 && p[0] < view[2] + 0.2 && p[1] > view[1] - 0.2 && p[1] < view[3] + 0.2, sil = mix(look.bottle, look.glass, 0.28), oxy = mix(look.glass, look.spark, 0.25);
        const E = NET.edges.filter((e) => inView(at[e.a])).map((e) => ({ ...e, p: at[e.a], q: at[e.b], whole: e.cut ? 1 - clamp((d - e.y + 0.03) / 0.09) : 1, hot: e.cut ? Math.exp(-(((e.y - d - 0.02) / 0.09) ** 2)) : 0 })).map((e) => { const a = NET.pts[e.a], b = NET.pts[e.b], go = 1 - e.whole; return { ...e, o: [0, 1].map((i) => lerp((e.p[i] + e.q[i]) / 2, e.p[i] + (b[i] - a[i]) / 2, go)) }; });
        g.with({ alpha: seen }, () => { for (const e of E) { if (e.hot > 0.1) g.glow(e.o, 0.16, look.spark, e.hot * 0.9); if (e.whole >= 1) bond(g, look, e.p, e.q, { r, color: mix(look.glass, look.pull, 0.2) }); else { bond(g, look, e.p, e.q, { r, whole: e.whole, color: look.spark }); bond(g, look, e.p, e.o, { r, color: mix(look.glass, look.pull, 0.2) }); } }
          for (const e of E) { ball(g, look, e.o, r * 1.12, oxy, { lit: e.hot }); } for (const p of at) if (inView(p)) ball(g, look, p, r * 0.8, sil); }); }
    }
    // ---- the pull on the top of the sheet, and the hands that cause it
    if (s.press > 0.001 && s.rise < 0.6) { const off = 700 * (1 - smooth(s.press)) + 900 * phase(s.rise, 0, 0.55), a = clamp(1 - s.snap * 3) * phase(s.press, 0.5, 1) * clamp((px - 0.5) / 0.3); if (a > 0.01) for (const k of [-1, 1]) force(g, look, { at: P(k * 26, H, 60, k), dir: [k, 0.02], size: (env.tall ? 0.8 : 1.1) * s.bend * a, wide: env.tall ? 14 : 17 });
      for (const k of [-1, 1]) hand(g, look, { at: add(P(k * (env.tall ? 222 : 335), H, env.tall ? 90 : 150, k), [k * off, -off * 0.9]), pose: "press", flip: k > 0, scale: 1.25, sleeve: 520 }); }
  },
  /** The pane that is left, seen from above, with a crack coming in from its far edge. */
  pane(g, s, env, P) {
    const { look } = env, Q = ([x, z]) => P(x, H, z, 1), t = env.since?.pull ?? Infinity, going = t < 1e6, crit = STAND / crowd(s), load = going ? clamp(t / 1.3) : s.load, dead = going && broken(s), tb = 1.3 * crit, run = dead ? clamp((t - tb) / 0.16) : 0, apart = dead ? 46 * smooth((t - tb - 0.1) / 0.8) : 0;
    const L = s.len * phase(s.rise, 0.72, 1), reach = lerp(L, Z, run), path = upto(FACE, reach / Z), pen = { stroke: look.edge, width: 1.5, join: "round" }, r = HOLE * s.hole, tip = Q([CX, Z - L]), turn = apart * 0.0011;
    const whole = [[0, 0], [W, 0], [W, Z], [0, Z]], parts = apart > 0 ? [[[0, 0], [0, Z], ...FACE], [[W, 0], [W, Z], ...FACE]] : [whole];
    parts.forEach((shape, i) => { const k = parts.length > 1 ? (i ? 1 : -1) : 0; g.with({ at: [k * apart, 0], rot: k * turn }, () => {
      const p = shape.map(Q), low = H * 0.42; if (s.rise >= 0.999) { g.poly(p.map((v) => add(v, [14, 13])), { fill: look.shadow, alpha: 0.42 });
        g.poly(p.map((v) => add(v, [0, low])), { fill: look.bottle, ...pen }).poly(p, { fill: g.linear(P(-W, H, 0, 1), Q([W, Z]), sheet(look, 1)), ...pen }); }
      g.with({ clip: p }, () => { if (s.rise >= 0.999) for (const [u, v, a] of STREAKS) g.poly([[(2 * u - 1) * W, 0], [(2 * (u + v) - 1) * W, 0], [(2 * (u + v) - 1) * W + 60, Z], [(2 * u - 1) * W + 60, Z]].map(Q), { fill: look.spark, alpha: a });
        if (s.load > 0 && !run) { const lines = pullLines({ at: [CX, 0], half: Math.max(1, L), r: lerp(SHARP, HOLE, s.hole), reach: 300, gap: 25, n: 17 }); g.line(lines.map((l) => l.map(([x, y]) => Q([x, Z - y]))), { stroke: look.pull, thick: 1.2 + 2.4 * load, alpha: phase(s.rise, 0.86, 1) * (0.35 + 0.6 * load) }); } });
      if (k) g.line(FACE.map(Q), { stroke: look.edge, width: 4.6 }).line(FACE.map(Q), { stroke: look.spark, width: 2.6 }); else if (L > 1) { if (!run) g.glow(tip, 34, look.spark, clamp(load * crowd(s) / 60) * (1 - s.hole)); gash(g, look, path.map(Q), { open: 3 + 4 * load, taper: 40 }); }
      if (r > 0.3) { const c = apart > 0 ? add(tip, [0, 0]) : tip; g.circle(c, r, { fill: look.ground, stroke: look.edge, width: 1.6 }).arc(c, r - 1.6, 0.5, 3.4, { stroke: look.bottle, thick: 3 }).arc(c, r + 1, 3.4, 5.6, { stroke: look.spark, width: 1.6, alpha: 0.9 }); } }); });
    const a = phase(s.rise, 0.8, 1); for (const k of [-1, 1]) for (const y of [0.27, 0.73]) force(g, look, { at: add(P(k < 0 ? 0 : W, H, Z * y, 1), [k * (12 + apart * 1.45), 0]), dir: [k, 0], size: a * (env.tall ? 0.45 : 1) * (dead ? load * (1 - 0.5 * run) : load), wide: env.tall ? 9 : 14 });
    if (env.hands && !run) g.label(`${Math.round(crowd(s))} times the pull at the tip`, add(Q([CX, Z]), [0, -16]), { size: 18, bold: true, alpha: a, anchor: "middle" });
  },
  notes: {
    answer: "A pull runs through glass from edge to edge, and it can't cross a scratch. It crowds around the tip, where a few atoms get hundreds of times their share. Their bonds snap, the tip moves on, and the next bonds get the pull. That is a crack, and it follows the scratch.",
    meet: [["Cymbals", "Drummers drill a small hole at the end of a crack, so the cymbal lasts a while longer."], ["Chip bags", "The little notch in the edge does the job of the scratch. Without it, the bag stretches."], ["Airplane doors", "Their corners are round, because a square corner gathers the pull the way a sharp tip does."], ["Fresh glass", "A new glass thread with no scratches on it can be stronger than steel wire. Touching it is enough to spoil that."]],
    number: ["200×", "How much stronger the pull is at the tip of a crack a hundredth of a millimeter deep, if the tip is a millionth of a millimeter round. A cutter's crack is deeper still."],
    wrong: ["Glass breaks at a scratch because it is thinner there.", "The scratch and the crack under it take away only about a tenth of the thickness. What breaks the glass is the sharp tip."],
    about: { name: "Fracture mechanics", wiki: "https://en.wikipedia.org/wiki/Fracture_mechanics" }, see: ["architecture/post-and-lintel", "bookbinding/paper-grain"],
  },
};

/** A glass cutter, its wheel at p: a steel head with three notches for nibbling edges, and a wooden handle. */
function cutter(g, look, p, turn) {
  g.ellipse(add(p, [16, 3]), 26, 6, { fill: look.shadow, alpha: 0.5 }, -0.4);
  g.with({ at: p, rot: 0.42 }, () => {
    g.poly([[-9, -92], [9, -92], [13, -140], [15, -210], [11, -290], [-11, -290], [-15, -210], [-13, -140]], { fill: g.linear([-15, 0], [15, 0], [[0, shade(look.rubber, 0.42)], [0.35, look.rubber], [1, shade(look.rubber, -0.42)]]), stroke: look.edge, width: 1.7 }).line([[-7, -140], [-8, -210], [-6, -280]], { stroke: shade(look.rubber, 0.75), width: 2, alpha: 0.75 });
    g.circle([0, -300], 15, { fill: g.radial([-5, -305], 24, [[0, shade(look.steel, 0.6)], [0.5, look.steel], [1, shade(look.steel, -0.5)]]), stroke: look.edge, width: 1.7 });
    g.rect(-11, -104, 22, 15, { r: 2, fill: g.linear([-11, 0], [11, 0], [[0, shade(look.chain, 0.4)], [0.4, mix(look.chain, look.copper, 0.4)], [1, shade(look.copper, -0.4)]]), stroke: look.edge, width: 1.5 });
    g.poly([[-8, -89], [8, -89], [15, -76], [15, -68], [8, -68], [8, -60], [15, -60], [15, -52], [8, -52], [8, -44], [15, -44], [15, -34], [6, -20], [5, -6], [-5, -6], [-6, -20], [-12, -34], [-12, -76]], { fill: g.linear([-12, 0], [15, 0], [[0, shade(look.steel, 0.55)], [0.3, shade(look.steel, 0.1)], [0.55, shade(look.steel, -0.42)], [0.7, shade(look.steel, -0.1)], [1, shade(look.steel, 0.2)]]), stroke: look.edge, width: 1.6, join: "round" });
    g.ellipse([0, -7.5], 5.4, 8.2, { fill: g.radial([-2, -10], 11, [[0, shade(look.steel, 0.75)], [0.6, look.steel], [1, shade(look.steel, -0.5)]]), stroke: look.edge, width: 1.5 }).circle([0, -8], 2, { fill: look.edge }).line(range(3, (i) => { const a = turn * 30 + (i * TAU) / 3; return [[2.6 * Math.cos(a), -8 + 3.8 * Math.sin(a)], [4.2 * Math.cos(a), -8 + 6.4 * Math.sin(a)]]; }), { stroke: look.edge, width: 0.9 });
  });
}
