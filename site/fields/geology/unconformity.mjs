import { clamp, hash, lerp, phase, range, rad, smooth, spread, TAU, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { person, seen, strata } from "./parts.mjs";

// Siccar Point in Scotland, cut open. `age` runs through its whole history:
// 0 gray layers flat on a sea floor, 1 turned on end and lifted into mountains, 2 worn down to stumps, 3 buried under red layers, 4 the cliff today.
const PX = 1000, STEEP = 80, SEA = 128, FAR = 1200;
// The gray beds: thick hard sandstone, thin soft mudstone between. v is depth in the stack when it lay flat.
const BEDS = []; for (let v = 0, i = 0; v < 2300; i++) { const hard = i % 2 === 0, h = hard ? 20 + 34 * hash(i, 11) : 5 + 8 * hash(i, 12); BEDS.push({ v, h, hard, i }); v += h; }
const U0 = -1000, U1 = 2300, FINE = 520, join = BEDS.map((b) => (u) => b.v + 2.2 * wobble(u / 60, b.i) + 0.7 * wobble(u / 13, b.i + 50));
const EDGES = BEDS.map((_, k) => range(FINE, (i) => { const u = lerp(U0, U1, i / (FINE - 1)); return [u, join[k](u)]; })), JOINS = EDGES.slice(0, -1), SHAPES = JOINS.map((q, k) => [...q, ...[...EDGES[k + 1]].reverse()]);
// Light from the upper left catches the left side of every hard bed and leaves its right side in shade.
const LIT = [], DIM = []; SHAPES.forEach((_, k) => { if (BEDS[k].hard) { LIT[k] = EDGES[k].map(([u, v]) => [u, v + 2.3]); DIM[k] = EDGES[k + 1].map(([u, v]) => [u, v - 3]); } });
const MARKS = { cracks: [], grit: [], pale: [], sheets: [] };
BEDS.slice(0, -1).forEach((b, k) => { const w = b.hard ? b.h * 1.15 : 0; if (b.hard) for (let u = U0, j = 0; u < U1; j++) { u += w * (0.55 + 1.1 * hash(j + k * 211, 2)); const e = spread(j + k * 211, 3) * 5; MARKS.cracks.push([[u, join[k](u)], [u + e, b.v + b.h * 0.5], [u + e * 0.4, join[k + 1](u)]]); } else for (let j = 0; j < 90; j++) { const u = lerp(U0, U1, (j + hash(j + k * 97, 4)) / 90), v = b.v + b.h * (0.3 + 0.4 * hash(j, k + 5)); MARKS.sheets.push([[u, v], [u + 10 + 14 * hash(j, 6), v + 0.5]]); }
  // each hard bed is coarse at its base and fine at its top: the heaviest grains settled first
  if (b.hard && Math.abs(b.v - 1000) < 330) for (let j = 0; j < 420; j++) { const u = 174 + 330 * (hash(j + k * 311, 7) + hash(j + k * 311, 6) - 1), f = hash(j + k * 311, 8) ** 0.7, v = b.v + b.h * (0.06 + 0.88 * f), r = (0.2 + 0.75 * f) * (0.6 + 0.6 * hash(j, 9)); (j % 3 ? MARKS.grit : MARKS.pale).push(range(5, (q) => { const a = hash(j, 13) * TAU + (q / 5) * TAU, z = r * (0.65 + 0.5 * hash(j * 5 + q, 14)); return [u + z * Math.cos(a), v + 0.8 * z * Math.sin(a)]; })); } });
const cos = (d) => Math.cos(rad(d)), sin = (d) => Math.sin(rad(d));
const depthAt = (x, turn) => PX * sin(STEEP) + x * sin(turn); // which bed crosses the line at x
const hardAt = (v) => { const b = BEDS.findLast((q) => q.v <= v) ?? BEDS[0], m = Math.min(v - b.v, b.v + b.h - v) / 4; return b.hard ? clamp(m) : -clamp(m); };
const RIBS = new Map(), ribs = (turn) => { const k = turn.toFixed(2); if (!RIBS.has(k)) { if (RIBS.size > 40) RIBS.clear(); RIBS.set(k, range(1601, (i) => { const x = -FAR + i * 1.5; return [x, sin(turn) * (hardAt(depthAt(x, turn)) * -4.5 + 1.5 * wobble(x / 9, 3)) + 1.4 * wobble(x / 31, 6) + 0.4 * sin(turn) * wobble(x / 2.6, 12)]; })); } return RIBS.get(k); };
const peak = (x) => 262 + 165 * Math.exp(-(((x - 95) / 135) ** 2)) + 60 * Math.exp(-(((x + 330) / 90) ** 2)) + 50 * wobble(x / 66, 5) + 22 * wobble(x / 22, 9) + 7 * wobble(x / 8, 2);
const RED = [{ kind: "redbed", h: 44, tone: 0.2 }, { kind: "sandstone", h: 24, tone: 0.42 }, { kind: "redbed", h: 58, tone: 0 }, { kind: "sandstone", h: 17, tone: 0.3 }, { kind: "redbed", h: 47, tone: 0.03 }], TALL = RED.reduce((a, l) => a + l.h, 0);
const CHIPS = range(300, (i) => { const x = -760 + i * 5.2 + 3 * spread(i, 1), r = 2 + 4.4 * hash(i, 2) ** 2, n = 4 + (i % 3), a = hash(i, 3) * TAU, y = -2 - r * 0.6 - (i % 4 === 0 ? 11 : i % 3 === 0 ? 5.5 : 0) * hash(i, 4); return { x, shape: range(n, (k) => [x + r * (0.75 + 0.35 * hash(i * 9 + k, 5)) * Math.cos(a + (k / n) * TAU), y + r * 0.62 * Math.sin(a + (k / n) * TAU)]), k: i % 3 }; });
// The cliff today: its open side, from the grass down to the ribs of gray rock running out into the sea
const EDGE = [[-128, -TALL - 6], [-140, -TALL + 20], [-150, -TALL + 46], [-139, -TALL + 50], [-136, -TALL + 66], [-164, -TALL + 74], [-172, -TALL + 124], [-160, -TALL + 129], [-160, -TALL + 142], [-190, -TALL + 148], [-198, -30], [-206, -6], ...range(260, (i) => { const x = -208 - i * 3.4, d = (-208 - x) / 520; return [x, 2 + 205 * d ** 0.85 - 11 * hardAt(depthAt(x, STEEP)) * Math.min(1, d * 14) + 3 * wobble(x / 12, 4)]; })];
const LIFT = 190;

export default {
  ask: "How can 65 million years go missing between two layers of rock?",
  opening: { age: 4, turn: STEEP, lift: 0, hammer: 0, mark: 0, gap: 0 },
  frame: [-430, -300, 860, 520], tall: [-320, -300, 520, 640],
  title: { set: { hammer: 1 }, frame: [-665, -372, 930, 581], tall: [-262, -568, 350, 757], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "Two kinds of rock touch in this cliff. The gray rock below is about 435 million years old. The red rock on top of it is only 370 million.", at: "tl", on: "rust", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { hammer: 1, mark: 1 }, frame: [-38, -44, 120, 75], tall: [4, -62, 68, 147] },
    { say: "Run time back to the start. The gray layers lie flat. They are sand and mud, settling on the floor of an ocean.", at: "tr", on: "sea", set: { age: 0 }, frame: [-250, -150, 500, 340], tall: [-160, -200, 320, 420] },
    { say: "The ocean closes. The squeeze turns the layers on end and pushes them up into mountains.", at: "tl", set: { age: 1 }, frame: [-460, -500, 920, 620], tall: [-230, -500, 560, 860] },
    { say: "Now no new rock forms here. Rain and rivers carry the mountains away, a grain at a time, until only the stumps are left.", at: "tl", set: { age: 2 }, frame: [-460, -500, 920, 620], tall: [-230, -500, 560, 860] },
    { say: "Then rivers cover the stumps with red sand and mud. New layers build up, flat, on top of the upright ones.", at: "tr", set: { age: 3 }, frame: [-190, -205, 480, 300], tall: [-150, -204, 300, 480] },
    { say: "All of this rock is missing.", size: "l", at: "tl", room: [0, 0.27, 1, 1], set: { age: 3, lift: 1, gap: 1, mark: 1 }, frame: [-400, -384, 800, 440], tall: [-170, -388, 340, 520] },
    { say: "A gap like this is called an unconformity. Layers record time only while they are being laid down, and all that while this place was being worn away.", at: "l", set: { age: 4, mark: 1 }, frame: [-300, -130, 330, 240], tall: [-305, -225, 270, 370] },
  ],
  play: { say: "Swing the gray layers flat. Then close the gap, and try to tell that 65 million years are missing.", at: "tl", set: { age: 3, lift: 0.7, gap: 1, mark: 1, turn: 52 }, frame: [-330, -392, 660, 570], tall: [-180, -330, 360, 590] },
  handles: [
    { key: "lift", min: 0, max: 1, label: "How far the red rock is lifted", from: 8, value: (s) => (s.lift < 0.03 ? (s.turn < 4 ? "The gap is closed, and it looks like any other join" : "The gap is closed. Flat red layers lie on sloping gray ones") : `The gap is ${Math.round(s.lift * 100)} percent open`), at: (s) => [110, -92 - s.lift * LIFT] },
    { key: "turn", min: 0, max: 90, label: "Slope of the gray layers, in degrees", from: 8, value: (s) => (s.turn < 4 ? "The gray layers lie flat, like the red ones" : s.turn > 86 ? "The gray layers stand upright" : `The gray layers slope ${Math.round(s.turn)} degrees`), at: (s) => [-118 * cos(s.turn), 34 + 84 * sin(s.turn)] },
  ],
  thumb: 0, strip: [0, 3, 5, 6],
  draw(g, s, { look, view, tall, thumb }) {
    const T = s.age, [vx0, vy0, vx1, vy1] = view, low = Math.max(700, vy1 + 80), grow = phase(T, 0.12, 0.95), rise = phase(T, 0.1, 1) * (1 - phase(T, 1.12, 1.95)), stump = phase(T, 1.3, 1.95), today = phase(T, 3.05, 3.95), dip = -5 * today, lift = s.lift * LIFT;
    const flat = 1 - phase(T < 1 ? STEEP : s.turn, 0, 14), bits = phase(T < 1 ? STEEP : s.turn, 1, 26), shut = flat * (1 - phase(lift, 0, 26)); // pebbles come off upright ribs, so flat layers leave none. shut: closed and flat, nothing gives the gap away
    const gray = [mix(look.slate, look.cream, 0.3), mix(look.slate, look.cream, 0.16), mix(mix(look.slate, look.cream, 0.4), look.ochre, 0.1)], mud = mix(look.slate, look.basalt, 0.62), R = ribs(T < 1 ? STEEP : s.turn);
    // the worn surface of the gray rock at this moment
    const tan = Math.tan(rad(Math.min(STEEP * grow, 89))), top = R.map(([x, y]) => { const high = -rise * peak(x) + y * stump, cap = T < 1 ? -(x + PX) * tan : -1e5; return [x, Math.max(high, cap)]; });
    const beds = (o = {}) => g.with({ rot: rad(T < 1 ? 0 : STEEP - s.turn) }, () => g.with({ at: [-PX, 0], rot: rad(-STEEP * grow) }, () => {
      const [a, b, c1, d] = seen(g), on = (k) => BEDS[k].v < d + 6 && BEDS[k].v + BEDS[k].h > b - 6, N = FINE, du = (U1 - U0) / (N - 1), i0 = clamp(Math.floor((a - U0) / du) - 1, 0, N - 2), i1 = clamp(Math.ceil((c1 - U0) / du) + 2, i0 + 2, N), S = SHAPES.map((q, k) => (on(k) ? [...q.slice(i0, i1), ...q.slice(2 * N - i1, 2 * N - i0)] : null)), inside = ([[x, y]]) => x > a - 30 && x < c1 + 30 && y > b - 40 && y < d + 40;
      for (let c = 0; c < 3; c++) { const q = S.filter((p, k) => p && BEDS[k].hard && (BEDS[k].i / 2) % 3 === c); if (q.length) g.poly(q, { fill: gray[c] }); }
      const soft = S.filter((p, k) => p && !BEDS[k].hard); if (soft.length) g.poly(soft, { fill: mud });
      if (!o.ghost && !thumb) { const of = (list) => list.filter((q, k) => q && on(k)).map((q) => q.slice(i0, i1)), A = of(LIT), B = of(DIM); if (A.length) for (let i = 0; i < 4; i++) g.line(A, { stroke: look.cream, thick: 4.4 - i, alpha: 0.085 }).line(B, { stroke: look.edge, thick: 5.8 - i * 1.4, alpha: 0.058 }); }
      const J = JOINS.filter((_, k) => on(k)).map((q) => q.slice(i0, i1)); if (J.length) g.line(J, { stroke: look.edge, width: o.ghost ? 0.9 : 1.1, alpha: 0.75 });
      const u = g.px, near = clamp((1.5 - u) / 0.6), close = o.ghost ? 0 : clamp((0.62 - u) / 0.3); if (thumb) return;
      if (near > 0) g.line(MARKS.cracks.filter(inside), { stroke: look.edge, width: 0.9, alpha: 0.5 * near }).line(MARKS.sheets.filter(inside), { stroke: look.slate, width: 0.8, alpha: 0.7 * near });
      if (close > 0) g.poly(MARKS.grit.filter(inside), { fill: shade(look.slate, -0.35), alpha: 0.6 * close }).poly(MARKS.pale.filter(inside), { fill: look.cream, alpha: 0.6 * close });
    }));
    // ---- the ocean the gray layers settled in
    const level = lerp(-330, 30, phase(T, 0, 0.62));
    if (T < 0.7) {
      g.poly([[-FAR, level], [FAR, level], [FAR, 20], [-FAR, 20]], { fill: g.linear([0, level], [0, level + 340], [[0, shade(look.sea, 0.1)], [0.4, look.sea], [1, shade(look.sea, -0.4)]]) }).line([[-FAR, level], [FAR, level]], { stroke: look.ice, width: 1.8, alpha: 0.85 });
      const fall = range(330, (i) => { const x = -460 + 920 * hash(i, 31), y = lerp(-318, -2, (hash(i, 32) + T * (0.9 + hash(i, 33))) % 1), nx = (x - vx0) / (vx1 - vx0), ny = (y - vy0) / (vy1 - vy0), words = tall ? 0 : smooth(clamp((nx - 0.46) / 0.05)) * smooth(clamp((ny - 0.09) / 0.04)) * smooth(clamp((0.25 - ny) / 0.04)) * (1 - phase(T, 0, 0.25)), r = (0.8 + 1.3 * hash(i, 34)) * (1 - words); return range(5, (k) => [x + r * Math.cos(k * 1.257 + i), y + r * 0.75 * Math.sin(k * 1.257 + i)]); }).filter((q) => q[0][1] > level + 4);
      if (fall.length) g.poly(fall, { fill: mix(look.cream, look.slate, 0.35), alpha: 0.9 });
    }
    // an orthocone, a squid in a long straight shell, common in the seas of that time. It swims shell first.
    if (T < 0.55) orthocone(g, look, [-78 - 980 * phase(T, 0.02, 0.58), -92 - 60 * T], 92, -0.13);
    // ---- the North Sea at the foot of the cliff
    if (T > 3) { const x0 = Math.min(-900, vx0 - 60); g.poly([[x0, SEA], [160, SEA], [160, low], [x0, low]], { fill: g.linear([0, SEA], [0, SEA + 150], [[0, shade(look.sea, 0.14)], [0.3, look.sea], [1, shade(look.sea, -0.3)]]) }); }
    // James Hutton came by boat in 1788, with John Playfair and James Hall
    if (T > 3) boat(g, look, [-566 - 700 * (1 - today), SEA], 104);
    const slide = (1 - today) * -1250, edge = EDGE.map(([x, y]) => [x + slide, y]), open = T > 3.02, spin = rad(dip);
    const rock = (fn) => (open ? g.with({ rot: spin }, () => g.with({ clip: [...edge, [edge.at(-1)[0], low + 200], [FAR, low + 200], [FAR, -900], [edge[0][0], -900]] }, fn)) : fn());
    rock(() => {
      // ---- the red layers, laid one after another on the stumps, bottom one first
      const under = R.map(([x, y]) => [x, y * stump - lift]), hs = RED.map((l, i) => l.h * phase(T, 2.08 + (4 - i) * 0.17, 2.3 + (4 - i) * 0.17)), H = hs.reduce((a, b) => a + b, 0), lid = -H - lift, chipsAt = () => { if (T > 1.02) for (const c of CHIPS) if (c.shape[0][0] > vx0 - 90 && c.shape[0][0] < vx1 + 90) { if (bits > 0.02) g.poly(c.shape.map(([x, y]) => [c.x + (x - c.x) * bits, y * bits - lift]), { fill: gray[c.k], stroke: look.edge, width: 0.9 * Math.min(1, bits * 3) }); } };
      // the rock that used to be there
      const pale = (shape, k) => g.with({ clip: shape }, () => { beds({ ghost: true }); g.poly([[-FAR, -900], [FAR, -900], [FAR, 60], [-FAR, 60]], { fill: look.ground, alpha: 1 - 0.3 * k }); }), was = T < 2.9 ? phase(T, 1.12, 1.5) : 0, gap = s.gap * phase(lift, 4, 40);
      if (was > 0.01) { const crown = range(601, (i) => { const x = -FAR + i * 4; return [x, -peak(x)]; }), foot = R.map(([x, y]) => [x, y * stump]), up = 620 * phase(T, 2.02, 2.86); g.with({ at: [0, -up] }, () => { pale([...crown, ...[...foot].reverse()], was); g.line(crown, { stroke: look.soft, width: 1.4, dash: [6, 5], alpha: was }); if (up > 0.5) g.line(foot, { stroke: look.soft, width: 1.4, dash: [6, 5], alpha: clamp(up / 8) }); }); }
      if (gap > 0.01) pale([...under, [FAR, 30], [-FAR, 30]], gap);
      if (lift > 1) g.poly([...under, ...under.map(([x, y]) => [x, y + 40]).reverse()], { fill: g.linear([0, -lift - 4], [0, 36 - lift], [[0, alpha(look.edge, 0.36 * phase(lift, 2, 60))], [0.35, alpha(look.edge, 0.13 * phase(lift, 2, 60))], [1, alpha(look.edge, 0)]]) }); // the red rock overhangs the gap
      if (H > 0.2) {
        const body = [[-FAR, lid], [FAR, lid], ...[...under].reverse()];
        g.with({ clip: body }, () => { g.poly([[-FAR, -H - lift], [FAR, -H - lift], [FAR, 14 - lift], [-FAR, 14 - lift]], { fill: shade(look.rust, 0.06) }); const near = vx1 - vx0 < 420 && vx0 > -330 && vx1 < 330; strata(g, look, { x0: near ? -360 : -FAR, x1: near ? 360 : FAR, y: lid, mark: 9, rough: 1.6, seed: 8, step: near ? 3 : 10, layers: [...RED.map((l, i) => ({ kind: l.kind, h: hs[i] + (i === 4 ? 16 * clamp(H / 12) : 0), color: mix(look.rust, look.ochre, l.tone) }))] }); chipsAt();
          let y = lid; RED.forEach((l, i) => { const h = hs[i]; if (l.kind === "sandstone" && h > 5 && g.px < 1.9 && !thumb) g.line(range(Math.ceil((vx1 - vx0 + 120) / 15), (n) => { const x = (Math.floor((vx0 - 90) / 15) + n) * 15 + 4 * spread(n % 7, i + 40); return range(7, (k) => { const u = k / 6; return [x + h * 1.7 * u ** 1.6, y + 2.6 + (h - 5) * (1 - (1 - u) ** 1.6)]; }); }), { stroke: shade(look.rust, -0.38), width: 0.9, alpha: 0.42 * clamp(h / l.h) ** 3 }); y += h; }); });
        g.line(under, { stroke: look.edge, width: lerp(1.6, 1.2, shut) }).line([[-FAR, lid], [FAR, lid]], { stroke: look.edge, width: 1.6 });
        const flow = phase(T, 2.06, 2.25) * (1 - phase(T, 3.02, 3.35)) * (1 - phase(s.gap, 0, 0.6)); if (flow > 0.01) for (const [x, w, d, p] of [[70, 112, 13, 0], [-158, 50, 7.5, 2], [306, 74, 9, 4], [-420, 90, 11, 1], [620, 90, 11, 3]]) { const cx = x + 90 * Math.sin((3 - T) * 5 + p) - 90 * Math.sin(p), bed = (k, up) => range(41, (i) => { const u = i / 20 - 1; return [cx + u * w * k * flow, lid - up + d * k * flow * (1 - Math.abs(u) ** 2.2) ** 0.7 * (1 + 0.35 * u)]; }); g.poly(bed(1.09, 0), { fill: mix(look.ochre, look.cream, 0.45), stroke: look.edge, width: 1.1 }).poly(bed(1, 0.2), { fill: g.linear([0, lid], [0, lid + d], [[0, shade(look.sea, 0.28)], [0.45, look.sea], [1, shade(look.sea, -0.25)]]), stroke: look.edge, width: 0.9 }).line([[cx - w * flow, lid], [cx + w * flow, lid]], { stroke: look.ice, width: 2 }); }
        if (open) { const a = today; g.poly([[-FAR, lid + 1], [FAR, lid + 1], ...range(161, (i) => [FAR - i * 15, lid - a * (7 + 2.5 * wobble(i / 3, 2))])], { fill: look.moss, stroke: look.edge, width: 1.3, alpha: clamp(a * 6) }); if (g.px < 1.6) g.line(range(260, (i) => { const x = -300 + i * 4.2 + 2 * spread(i, 6), h = 5 + 5 * hash(i, 7); return [[x, lid - 6 * a], [x + 2.5 * spread(i, 8), lid - (6 + h) * a]]; }), { stroke: shade(look.moss, -0.3), width: 1, alpha: a }); }
      } else chipsAt();
      // ---- the gray rock below
      const body = [...top, [FAR, low + 200], [-FAR, low + 200]]; g.with({ clip: body }, () => { beds(); const h = rise * 150; if (h > 1) g.poly([[-FAR, -900], [FAR, -900], ...range(208, (i) => [FAR - i * 11.6, -900 + 900 - 330 * rise - 60 * (1 - rise) + 26 * wobble(i / 2.2, 4) + (i % 2 ? 9 : -9)])], { fill: look.ice, alpha: 0.92 }); });
      g.line(top, { stroke: look.edge, width: lerp(1.9, 1.2, shut) });
      const told = s.mark * (1 - shut);
      if (told > 0.01) { const A = Math.max(-FAR, vx0 - 20), B = Math.min(FAR, vx1 + 20), M = R.filter(([x]) => x > A && x < lerp(A, B, s.mark * phase(T, 1.75, 2))).map(([x, y]) => [x, y * stump]); if (M.length > 1) { g.line(M, { stroke: look.edge, width: 5.4, cap: "round", alpha: clamp(told / Math.max(0.01, s.mark)) }).line(M, { stroke: look.quartz, width: 3.2, cap: "round", alpha: clamp(told / Math.max(0.01, s.mark)) }); const up = M.map(([x, y]) => [x, y - lift]); if (lift > 1) g.line(up, { stroke: look.edge, width: 5.4, cap: "round", alpha: phase(lift, 0, 12) }).line(up, { stroke: look.quartz, width: 3.2, cap: "round", alpha: phase(lift, 0, 12) }); } }
      if (open) g.line(edge, { stroke: shade(look.cream, 0.2), thick: 5, alpha: 0.45 }).line(edge, { stroke: look.edge, width: 3.4 });
    });
    // the red rock is even where the words lie on it
    const calm = tall ? 0 : s.hammer * smooth(clamp((190 - (vx1 - vx0)) / 60)) * phase(T, 3.6, 4); if (calm > 0.01) { const w = vx1 - vx0, h = vy1 - vy0, c = mix(look.rust, look.ochre, 0.03), a = [[0, alpha(c, calm)], [0.6, alpha(c, calm)], [0.8, alpha(c, 0.5 * calm)], [1, alpha(c, 0)]]; g.with({ at: [vx0 + 0.24 * w, vy0 + 0.17 * h], scale: [w * 0.44, h * 0.25] }, () => g.circle([0, 0], 1, { fill: g.radial([0, 0], 1, a) })); }
    // ---- waves breaking on the ribs
    if (T > 3) { const x0 = Math.min(-900, vx0 - 60), a = today; g.with({ alpha: a }, () => g.line(range(5, (r) => range(60, (i) => { const x = lerp(x0, r ? -470 + r * 4 - r * r * 6 : -414, i / 59); return [x, SEA + r * 13 + (r ? 1.5 + r * 0.6 : 0) * Math.sin(x / (17 + r * 5) + r * 2)]; })), { stroke: look.ice, width: 1.4, alpha: 0.7 })); }
    // ---- someone on the top, for scale: the cliff is about three meters high
    if (T > 3.02) { const x = lerp(760, 24, phase(T, 3.1, 4)), c = Math.cos(spin), d = Math.sin(spin), y = -TALL - 6; person(g, look, [x * c - y * d, x * d + y * c + 1], 112, { flip: true, step: x / 90 }); }
    // ---- a geologist's hammer, resting across the line
    if (s.hammer > 0.001) { const k = s.hammer, q = 1 - (1 - k) ** 2; hammer(g, look, [lerp(210, 41, q), lerp(-620, 0, q)], 21, lerp(1.6, 0.2, q)); }
    if (s.gap > 0.01 && lift > 1) { const a = s.gap * phase(lift, 60, 110); g.label("about 65 million years", [0, -lift / 2 + 6], { size: tall ? 21 : 36, serif: true, italic: true, alpha: a, halo: look.ground }); }
  },
  notes: {
    answer: "Layers of rock record time only while they are being laid down. If land is lifted up, wind and water wear layers away instead. When new layers finally settle on the worn surface, old and young rock touch with a gap in time between them. At Siccar Point in Scotland that gap is about 65 million years.",
    meet: [["Siccar Point", "James Hutton came here by boat in 1788. His friend John Playfair wrote that the mind seemed to grow giddy by looking so far into the abyss of time."], ["The Grand Canyon", "Near the bottom, sandstone about 500 million years old lies on rock 1.7 billion years old. More than a billion years are missing in one line. Geologists call it the Great Unconformity."], ["An old house", "Somebody scraped off three coats of paint and added a new one. The wall no longer shows that the three were ever there."]],
    number: ["14", "At least this many gaps are known in the layers of the Grand Canyon, one of the most complete stacks of rock on Earth."],
    wrong: ["A stack of rock layers is a complete record.", "Almost every stack has gaps. When the layers on both sides are flat, a gap of millions of years can look like any other join."],
    about: { name: "Unconformity", wiki: "https://en.wikipedia.org/wiki/Unconformity" }, see: ["geology/strata", "geology/fold", "geology/sedimentary-rock"],
  },
};

/** A rock hammer: square face, long pick, stitched leather grip. at: the middle of its handle. size: its whole length (21 is 33 cm beside the walker). */
function hammer(g, look, at, size, rot) {
  const steel = mix(look.slate, look.ice, 0.45), big = size / g.px, E = { stroke: look.edge, width: clamp(big / 60, 0.45, 1.3) };
  g.with({ at: [at[0] + size * 0.05, at[1] + size * 0.045], rot, scale: size }, () => g.poly([[-0.05, -0.45], [0.05, -0.45], [0.065, 0.5], [-0.065, 0.5]], { fill: look.shadow, alpha: 0.35 }).poly([[-0.24, -0.55], [0.34, -0.5], [0.1, -0.4], [-0.24, -0.4]], { fill: look.shadow, alpha: 0.35 }));
  g.with({ at, rot, scale: size }, () => {
    g.poly([[-0.028, -0.44], [0.028, -0.44], [0.036, 0.1], [-0.036, 0.1]], { fill: g.linear([-0.03, 0], [0.036, 0], [[0, shade(steel, 0.35)], [0.45, steel], [1, shade(steel, -0.4)]]), ...E });
    const grip = [[-0.044, 0.06], [0.044, 0.06], [0.05, 0.2], [0.046, 0.36], [0.062, 0.47], [0.05, 0.5], [-0.05, 0.5], [-0.062, 0.47], [-0.046, 0.36], [-0.05, 0.2]]; g.poly(grip, { fill: g.linear([-0.05, 0], [0.05, 0], [[0, shade(look.ochre, 0.1)], [0.5, mix(look.ochre, look.rust, 0.55)], [1, shade(look.rust, -0.45)]]), ...E }).line(range(11, (i) => [[-0.046, 0.095 + i * 0.034], [0.046, 0.095 + i * 0.034]]), { stroke: look.edge, width: 0.9, alpha: 0.6 * clamp((big - 60) / 60) });
    g.poly([[-0.235, -0.535], [-0.2, -0.545], [-0.19, -0.52], [-0.09, -0.52], [-0.05, -0.55], [0.05, -0.55], [0.12, -0.53], [0.36, -0.455], [0.12, -0.45], [0.05, -0.41], [-0.05, -0.41], [-0.09, -0.43], [-0.19, -0.43], [-0.2, -0.405], [-0.235, -0.415]], { fill: g.linear([0, -0.55], [0, -0.41], [[0, shade(steel, 0.5)], [0.35, steel], [1, shade(steel, -0.42)]]), ...E }).line([[-0.18, -0.505], [-0.05, -0.512], [0.05, -0.53], [0.27, -0.476]], { stroke: look.ice, width: 1.2, alpha: 0.9 * clamp((big - 40) / 40) });
  });
}
/** A squid in a long straight shell. at: the middle. size: from the tip of the shell to the ends of its arms. */
function orthocone(g, look, at, size, rot) {
  const E = { stroke: look.edge, width: 1.1 }, shell = mix(look.cream, look.ochre, 0.22), flesh = mix(look.rust, look.cream, 0.42), half = (x) => 0.082 * Math.max(0, (x + 0.6) / 0.78) ** 0.9;
  g.with({ at, rot, scale: size }, () => {
    g.line(range(9, (i) => { const a = (i - 4) / 4, L = 0.2 + 0.07 * hash(i, 5); return range(14, (k) => { const u = k / 13; return [0.27 + L * u, a * 0.045 + (a * 0.06 + 0.02 * Math.sin(i * 1.7)) * u + 0.02 * Math.sin(u * 5 + i * 1.3) * u]; }); }), { stroke: look.edge, thick: 0.021, cap: "round" }).line(range(9, (i) => { const a = (i - 4) / 4, L = 0.2 + 0.07 * hash(i, 5); return range(14, (k) => { const u = k / 13; return [0.27 + L * u, a * 0.045 + (a * 0.06 + 0.02 * Math.sin(i * 1.7)) * u + 0.02 * Math.sin(u * 5 + i * 1.3) * u]; }); }), { stroke: flesh, thick: 0.013, cap: "round" });
    g.poly([[0.15, -0.07], [0.24, -0.068], [0.3, -0.045], [0.315, 0], [0.3, 0.045], [0.24, 0.066], [0.15, 0.07]], { fill: g.linear([0, -0.07], [0, 0.07], [[0, shade(flesh, 0.22)], [0.5, flesh], [1, shade(flesh, -0.32)]]), ...E }).circle([0.235, -0.014], 0.02, { fill: look.cream, ...E }).circle([0.238, -0.013], 0.0095, { fill: look.edge });
    const body = [...range(24, (i) => { const x = -0.6 + (i / 23) * 0.78; return [x, -half(x)]; }), ...range(7, (i) => [0.18 + 0.02 * Math.cos((i / 6) * Math.PI - Math.PI / 2), -0.082 + (i / 6) * 0.164]), ...range(24, (i) => { const x = 0.18 - (i / 23) * 0.78; return [x, half(x)]; })];
    g.poly(body, { fill: shell }).with({ clip: body }, () => { for (let i = 0; i < 9; i++) { const x = -0.53 + i * 0.083, w = 0.02 + 0.012 * hash(i, 8), arc = (x0) => range(9, (k) => { const v = k / 4 - 1; return [x0 + 0.022 * (1 - v * v), v * 0.09]; }); g.poly([...arc(x), ...arc(x + w).reverse()], { fill: look.rust, alpha: 0.85 }); } g.poly([[-0.62, -0.1], [0.22, -0.1], [0.22, 0.1], [-0.62, 0.1]], { fill: g.linear([0, -0.08], [0, 0.085], [[0, alpha(look.ice, 0.5)], [0.4, alpha(look.ice, 0)], [0.55, alpha(look.edge, 0)], [1, alpha(look.edge, 0.55)]]) }); });
    g.poly(body, { stroke: look.edge, width: 1.4 });
  });
}
/** A rowing boat far out, with three men in hats. at: the middle of its waterline. size: its length. */
function boat(g, look, at, size) {
  const E = { stroke: look.edge, width: 1 }, skin = mix(look.cream, look.rust, 0.4), wood = mix(look.ochre, look.basalt, 0.45);
  g.with({ at, scale: size }, () => {
    const man = (x, lean, coat) => g.with({ at: [x, -0.1], rot: lean }, () => g.poly([[-0.055, 0.02], [-0.05, -0.13], [-0.02, -0.165], [0.03, -0.165], [0.055, -0.12], [0.06, 0.02]], { fill: coat, ...E }).circle([0.008, -0.2], 0.032, { fill: skin, ...E }).poly([[-0.062, -0.212], [0.078, -0.212], [0.045, -0.24], [0.028, -0.268], [-0.012, -0.268], [-0.03, -0.24]], { fill: look.basalt, ...E }));
    man(-0.3, -0.05, mix(look.moss, look.basalt, 0.35)); man(0.27, 0.06, look.rust);
    g.line([[-0.12, -0.17], [0.19, 0.035]], { stroke: look.edge, thick: 0.024, cap: "round" }).line([[-0.12, -0.17], [0.19, 0.035]], { stroke: mix(look.ochre, look.cream, 0.3), thick: 0.012, cap: "round" });
    man(-0.04, -0.24, mix(look.slate, look.cream, 0.25)); const arm = [[-0.045, -0.2], [0, -0.15], [0.035, -0.09]]; g.line(arm, { stroke: look.edge, thick: 0.044, cap: "round" }).line(arm, { stroke: mix(look.slate, look.cream, 0.1), thick: 0.026, cap: "round" });
    g.poly([[-0.5, -0.135], [-0.3, -0.105], [0.2, -0.105], [0.52, -0.16], [0.44, 0.012], [-0.42, 0.012]], { fill: g.linear([0, -0.14], [0, 0.01], [[0, shade(wood, 0.18)], [1, shade(wood, -0.3)]]), ...E }).line([[-0.47, -0.085], [-0.3, -0.06], [0.2, -0.06], [0.49, -0.105]], { stroke: look.edge, width: 0.8, alpha: 0.7 });
    g.line([[[-0.62, 0.02], [0.56, 0.02]], [[-0.5, 0.06], [-0.1, 0.06]]], { stroke: look.ice, width: 1.4, alpha: 0.8 });
  });
}
