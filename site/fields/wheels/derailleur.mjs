import { TAU, clamp, dist, lerp, mod, polar, rad, range, smooth, solve, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { LINK, loft, slab, sprocketR, sprocketShape, turned } from "./parts.mjs";

// The back of a seven-speed bicycle, in millimeters. A path is worked out flat, seen from the chain's side (x forward, y down,
// angles clockwise), and every point of it also has a place along the axle: 0 at the smallest cog, 5 more for each cog toward the wheel.
const COGS = [14, 16, 18, 20, 22, 24, 28].map((N, j) => ({ N, y: j * 5, r: sprocketR(N), c: [0, 0], s: 1, phi: 0, odd: 0 }));
const PUL = sprocketR(11), CAGE = 74, RING = { c: [425, 64], r: sprocketR(42), s: 1, y: 15, N: 42 }, ARM = 46, HANG = -36, IN = 0.729, DOWN = 0.685, LEAN = 0.34, W = 0.7;
/** The parallelogram swings the upper little wheel sideways and down together, so it stays close under every cog. c: which cog it is under. */
const guideAt = (c) => { const q = (5 * c - 15) / IN; return { c: [HANG + Math.sqrt(ARM * ARM - q * q), 74.5 + q * DOWN], r: PUL, s: -1, y: 5 * c, N: 11 }; };
const tie = (a, b) => { const d = [b.c[0] - a.c[0], b.c[1] - a.c[1]]; if (Math.hypot(...d) < 1e-6) return { out: 0, into: 0 }; const t = Math.atan2(d[1], d[0]) - Math.asin(clamp((b.s * b.r - a.s * a.r) / Math.hypot(...d), -1, 1)), q = [-Math.sin(t), Math.cos(t)]; return { out: Math.atan2(-a.s * q[1], -a.s * q[0]), into: Math.atan2(-b.s * q[1], -b.s * q[0]) }; };
const spotOn = (e, a) => ({ ...e, c: polar(e.r, a), r: 0 }), into = (a, b) => mod(tie(a, b).into, TAU), out = (a, b) => mod(tie(a, b).out, TAU);

/** The cogs the chain touches between two gears. A tooth of the next cog lifts the chain, and the chain runs in a straight line from it to the old cog. */
function touch(g, dir, G) {
  const i = Math.floor(g + 1e-6), f = g - i; if (f < 1e-4) return { on: [COGS[i]], solo: COGS[i] };
  const S = COGS[i], B = COGS[i + 1], bend = Math.acos(S.r / B.r), line = Math.sqrt(B.r ** 2 - S.r ** 2) / LINK, eS = into(G, S), eB = into(G, B), xS = out(S, RING), xB = out(B, RING);
  if (dir > 0) {
    const q0 = eS - bend, q = q0 + TAU * (f - LEAN); if (q <= q0) return { on: [S], solo: S }; if (q >= xB) return { on: [B], solo: B };
    // sideways, the chain slides onto the new cog as the tooth takes it, and peels off the old one at the end
    const a = polar(G.r, tie(G, S).out, G.c), reach = clamp((line * LINK) / dist(a, polar(S.r, eS))), y = lerp(lerp(S.y, G.y, reach), B.y, smooth(clamp((q - q0) / 0.5))), late = lerp(B.y, S.y, smooth(clamp((xS - q - bend) / 0.6)));
    return { on: [q > eB ? { ...B, y, to: q } : { ...spotOn(B, q), y }, ...(q + bend <= xS ? [{ ...S, y: late, from: q + bend }] : q > eB ? [spotOn(B, q)] : [])], F: B, L: S, aF: q, aL: q + bend, line, at: 0, k: (q - q0) / (xB - q0) };
  }
  const q0 = eB, q1 = xS + bend, q = q0 + TAU * (1 - f - LEAN); if (q <= q0) return { on: [B], solo: B }; if (q >= q1) return { on: [S], solo: S };
  const a = polar(G.r, tie(G, S).out, G.c), p = polar(S.r, eS), reach = dist(a, p) / (dist(a, p) + line * LINK), first = q - bend > eS ? [{ ...S, y: lerp(lerp(G.y, B.y, reach), S.y, smooth(clamp((q - bend - eS) / 0.6))), to: q - bend }] : [], y = lerp(S.y, B.y, smooth(clamp((q1 - q) / (q1 - xB + 0.3))));
  return { on: [...first, q <= xB ? { ...B, y, from: q } : { ...spotOn(B, q), y }], F: S, L: B, aF: q - bend, aL: q, line, at: first.length, late: true, k: (q - q0) / (q1 - q0) };
}

/** Where the whole chain runs, for a gear. The lower little wheel swings until the path is exactly as long as the chain. */
function legs(E) { // every wheel on the way gets the angles where the chain arrives and leaves
  const L = E.map((e) => ({ ...e })), at = (e, a) => (a == null ? e : { ...e, c: [e.c[0] + Math.cos(a) * e.r, e.c[1] + Math.sin(a) * e.r], r: 0 });
  for (let i = 1; i < L.length; i++) { const t = tie(at(L[i - 1], L[i - 1].to), at(L[i], L[i].from)); L[i - 1].b = L[i - 1].to ?? t.out; L[i].a = L[i].from ?? t.into; }
  L[0].a = L[0].b; L.at(-1).b = L.at(-1).a;
  for (const e of L) { let w = e.s > 0 ? mod(e.b - e.a, TAU) : mod(e.a - e.b, TAU); if (w > TAU - 0.06 || e.r < 1e-6) w = 0; e.w = w * e.s; e.p0 = polar(e.r, e.a, e.c); e.p1 = polar(e.r, e.a + e.w, e.c); }
  return L;
}
const long = (L) => L.reduce((s, e, i) => s + Math.abs(e.w) * e.r + (i ? dist(L[i - 1].p1, e.p0) : 0), 0) - RING.r * mod(L[0].b - L.at(-1).a, TAU) + RING.r * TAU;
const way = (T, G, a) => legs([RING, { c: polar(CAGE, a, G.c), r: PUL, s: 1, y: G.y, N: 11 }, G, ...T.on, RING]);
const FULL = (() => { const G = guideAt(6); return long(way(touch(6, 1, G), G, rad(47))); })();
const swing = (T, G) => solve((a) => long(way(T, G, a)) - FULL, rad(20), rad(165), 24);

/** Tooth number and rest: where the last tooth before angle a sits, in links. */
const last = (cog, a, turn) => { const p = TAU / cog.N, n = Math.floor((a - turn - cog.phi) / p + 1e-6); return { n: n + cog.odd, back: (a - turn - cog.phi) / p - n }; };
// The cogs are turned against each other so that at every step up a link lands on a tooth. Real cogs are made the same way.
COGS.slice(1).forEach((B, i) => { const S = COGS[i], G = guideAt(i + 1), T = touch(i + 0.7, 1, G), turn = TAU * (i + 0.7), l = last(S, T.aL, turn), gap = T.line + (l.back ? 1 - l.back : 0), b = mod(-gap, 1), p = TAU / B.N; B.phi = mod(T.aF - turn - b * p, p); const n = last(B, T.aF, turn); B.odd = mod(l.n + 1 - Math.round(gap + b) - n.n, 2); });

function chainOf(g, dir, turn, G) {
  const T = touch(g, dir, G), L = way(T, G, swing(T, G)); let cum = 0; const knots = [];
  L.forEach((e, i) => { if (i) cum += dist(L[i - 1].p1, e.p0) / LINK; e.at = cum; const n = Math.max(1, Math.ceil(Math.abs(e.w) / 0.09)), len = (Math.abs(e.w) * e.N) / TAU; for (let j = 0; j <= n; j++) knots.push({ p: polar(e.r, e.a + (e.w * j) / n, e.c), y: e.y, s: cum + (len * j) / n }); cum += len; e.end = cum; });
  let zero, n0; const first = L[3];
  if (T.solo) { const l = last(T.solo, mod(first.a, TAU), turn); zero = first.at - l.back; n0 = l.n; }
  else { const sL = T.late ? L[3 + T.at].at : L[3].end + T.line, sF = sL - T.line, a = last(T.F, T.aF, turn), b = last(T.L, T.aL, turn), next = b.back < 1e-5 ? 0 : 1, gap = sL + next - b.back - (sF - a.back), want = b.n + next - a.n; let m = Math.round(gap); if (mod(m - want, 2)) m += gap > m ? 1 : -1; zero = sF - a.back + (gap - m) * (1 - T.k); n0 = b.n + next - m; }
  const pins = []; let j = 1; for (let k = Math.ceil(-zero); zero + k <= cum; k++) { const s = zero + k; while (j < knots.length - 1 && knots[j].s < s) j++; const a = knots[j - 1], b = knots[j], u = clamp((s - a.s) / (b.s - a.s || 1)); pins.push({ p: [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u)], y: lerp(a.y, b.y, u), odd: mod(n0 + k, 2) }); }
  // the crank stands too far away to be seen, so both runs of the chain go on until they leave the page
  const on = (a, b) => range(44, (k) => ({ p: [0, 1].map((i) => a.p[i] + (a.p[i] - b.p[i]) * (k + 1)), y: a.y, odd: mod(a.odd + k + 1, 2) })), rest = [on(pins[0], pins[1]).reverse(), on(pins.at(-1), pins.at(-2))];
  return { pins: [...rest[0], ...pins, ...rest[1]], lower: L[1].c, T };
}
/** The number a pulley must turn by so that its teeth sit between the rollers. */
const seatOf = (pins, c, r) => { let best = 0, d = 1e9; for (const q of pins) { const e = Math.abs(dist(q.p, c) - r); if (e < d - 0.02) { d = e; best = Math.atan2(q.p[1] - c[1], q.p[0] - c[0]); } } return best; };

const hull = (P) => { const s = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(s), ...half(s.reverse())]; };
const put = (p, y) => [p[0], y, -p[1]];

/** Every number of a moment: the gear, where the cage is, how far the cogs have turned. run: the clock shifts three gears down and up again, one gear for every turn of the cogs. */
function moment(s, t) {
  const u = mod(t / 30 + 0.7633, 1), run = s.run > 0 ? s.run : 0, dir = run ? (u < 0.5 ? -1 : 1) : s.dir >= 0 ? 1 : -1, g = clamp(s.g - run * 3 * (u < 0.5 ? 2 * u : 2 - 2 * u), 0, 6), i = Math.floor(g + 1e-6), f = Math.max(0, g - i), step = dir > 0 ? i + smooth(clamp(f / LEAN)) : f > 0 ? i + 1 - smooth(clamp((1 - f) / LEAN)) : i;
  return { g, dir, c: lerp(step, g, s.hand), turn: dir * TAU * g + (mod(W * t + Math.PI, TAU) - Math.PI) * (1 - s.hold) };
}

function drawChain(w, g, look, pins, lay, box) {
  const plate = (a, b, h, y, c, up) => { // one side plate, a pill with a little thickness
    const d = Math.atan2(b.p[1] - a.p[1], b.p[0] - a.p[0]), pill = (dy) => [...range(10, (i) => put(polar(h, d - Math.PI / 2 + (i / 9) * Math.PI, b.p), b.y + y + dy)), ...range(10, (i) => put(polar(h, d + Math.PI / 2 + (i / 9) * Math.PI, a.p), a.y + y + dy))].map(w.p), near = pill(-0.55), far = pill(0.55), m = put([(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2], (a.y + b.y) / 2 + y);
    w.paint(m, () => { g.poly(hull([...near, ...far]), { fill: shade(c, -0.4), stroke: look.edge, width: 1.1 }).poly(near, { fill: g.linear(near[14], near[4], [[0, shade(c, 0.24)], [1, shade(c, -0.1)]]), stroke: look.edge, width: 0.7 }); if (up) for (const q of [a, b]) { const o = range(10, (i) => w.p(put(polar(1.7, (i / 10) * TAU, q.p), q.y + y - 0.6))); g.poly(o, { fill: shade(c, -0.34), stroke: look.edge, width: 0.6 }); } }, { layer: lay(m) });
  };
  for (let i = 1; i < pins.length; i++) {
    const a = pins[i - 1], b = pins[i], q = w.p(put(a.p, a.y)); if (q[0] < box[0] - 22 || q[0] > box[2] + 22 || q[1] < box[1] - 22 || q[1] > box[3] + 22) continue;
    const o = a.odd ? 3.1 : 2.2, c = a.odd ? look.brass : shade(look.brass, -0.14);
    plate(a, b, a.odd ? 4.4 : 4, o, c, false); plate(a, b, a.odd ? 4.4 : 4, -o, c, a.odd);
    const m = put(a.p, a.y); w.paint(m, () => g.line([w.p(put(a.p, a.y - 2)), w.p(put(a.p, a.y + 2))], { stroke: look.edge, thick: 7 + 1.6 * g.px, cap: "butt" }).line([w.p(put(a.p, a.y - 2)), w.p(put(a.p, a.y + 2))], { stroke: shade(look.brass, 0.12), thick: 7, cap: "butt" }), { layer: lay(m) + 0.2 });
  }
}

const eyeOn = (yaw, pitch, x, y, z) => { const c = Math.cos(rad(yaw)), q = Math.sin(rad(yaw)), e = rad(pitch); return [x * c - y * q, -((x * q + y * c) * Math.sin(e) + z * Math.cos(e))]; };
const gripAt = (s, g) => { const G = guideAt(g); return eyeOn(s.yaw, s.pitch, G.c[0], G.y - 24, -G.c[1]); };
export default {
  ask: "How does a bicycle chain climb onto a bigger cog?",
  live: true, still: 0.6,
  opening: { g: 2, dir: 1, yaw: 42, pitch: 15, hold: 0, hand: 0, run: 0, side: 0, over: 0 }, // side, over: thin out the spokes behind the words
  frame: [-105, -85, 210, 250], tall: [-100, -90, 190, 260],
  title: { set: {}, frame: [-140, -66, 232, 186], tall: [-92, -76, 172, 236] },
  beats: [
    { say: "Seven cogs turn as one block and drive the back wheel. The chain pulls one of them. Small cogs are for speed, big ones for hills.", at: "r", set: { side: 1, yaw: 60, pitch: 24, hold: 1 }, frame: [-80, -66, 120, 118], tall: [-72, -72, 112, 124] },
    { say: "Coming back from the pedals, the chain winds past two little wheels in a cage. The cage hangs from an arm under the cogs.", at: "l", set: { side: -1, yaw: 14, pitch: 6 }, frame: [-78, 24, 160, 156], tall: [-76, -20, 150, 190] },
    { say: "Change gear, and a cable swings the arm. The cage moves 5 millimeters toward the wheel, and now the chain leans against the side of the next cog.", at: "r", set: { side: 1, g: 2.34, yaw: 74, pitch: 5, hold: 1 }, frame: [-72, -40, 116, 160], tall: [-70, -48, 112, 180] },
    { say: "A tooth of that cog comes around and catches a link.", at: "bl", set: { g: 2.5, yaw: 62, pitch: 10, hold: 1 }, frame: [-62, 8, 76, 46], tall: [-54, -6, 58, 72] },
    { say: "The cogs keep turning, and the chain is laid across, link by link. For half a turn it rides on two cogs at once.", at: "l", set: { side: -1, g: 2.71, yaw: 36, pitch: 14, hold: 1 }, frame: [-94, -62, 134, 106], tall: [-68, -66, 104, 114] },
    { say: "The biggest cog needs seven more links than the smallest. The cage swings forward and hands them over, so the chain never hangs slack.", at: "bl", set: { g: 6, yaw: 16, pitch: 8, hold: 1 }, frame: [-150, -80, 330, 236], tall: [-90, -84, 190, 250] },
    { say: "The cage only leans the chain. The turning cog does the lifting.", size: "l", at: "tr", room: [0, 0.03, 1, 1], set: { over: 1, run: 1, g: 6, yaw: 44, pitch: -24, hold: 1 }, frame: [-104, -96, 254, 188], tall: [-92, -60, 146, 190] },
  ],
  play: { say: "Pull the arm in and out. Stop halfway between two gears and look for the link that is climbing.", at: "l", set: { side: -1, over: 0, run: 0, g: 1, yaw: 58, pitch: 12, hold: 1, hand: 1 }, frame: [-96, -74, 150, 236], tall: [-92, -80, 146, 246] },
  handles: [{ keys: ["g", "dir"], ranges: [[0, 6], [-1, 1]], label: ["Gear, from the smallest cog to the biggest", "Direction of the change"], from: 8, value: (s) => { const i = Math.floor(s.g + 1e-6); return s.g - i < 0.02 ? `The chain is on cog ${i + 1} of 7, with ${COGS[i].N} teeth` : s.dir < 0 ? `The chain is on its way down from cog ${i + 2} to cog ${i + 1}` : `The chain is climbing from cog ${i + 1} to cog ${i + 2}`; }, at: (s) => gripAt(s, s.g),
    drag: (p, s) => { let best = 0, d = 1e9; for (let i = 0; i <= 240; i++) { const g = i / 40, e = dist(p, gripAt(s, g)); if (e < d) { d = e; best = g; } } const from = Math.floor(s.g + 1e-6), whole = Math.abs(s.g - Math.round(s.g)) < 1e-4, crossed = best < from || best > from + 1; return { g: best, dir: best !== s.g && (whole || crossed) ? Math.sign(best - s.g) : s.dir }; } }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, { look, view, t, tall }) {
    const m = moment(s, t), G = guideAt(m.c), C = chainOf(m.g, m.dir, m.turn, G), w = space(g, { yaw: s.yaw, pitch: s.pitch }), lay = (p) => -10 * p[1] - 0.02 * w.depth(p), steel = look.steel, blue = look.enamel, at = (r, a, y) => w.p(put(polar(r, a), y));
    // a spoke that points at the words ends early, so they stand on open ground
    const thin = (a, b) => { const d = dist(a, b), x = (b[0] - a[0]) / d, y = (b[1] - a[1]) / d, to = (k) => smooth(clamp((k - 0.3) / 0.4)); return tall ? 0 : clamp(to(x * Math.sign(s.side)) * Math.abs(s.side) + to(0.75 * x - 0.66 * y) * s.over); };
    // the wheel behind: two crowns of spokes, one on each side of the hub
    for (const [y, c, k] of [[92, shade(steel, -0.42), 1], [46, steel, 0]]) w.paint([0, y, 0], () => { const l = range(18, (i) => { const a = m.turn + ((i + k * 0.5) / 18) * TAU; return [at(27, a + (i % 2 ? 1 : -1) * rad(60), y), at(300, a, 66)]; }); for (const [a, b] of l) { const f = thin(a, b), soft = (q) => g.linear(a, b, [[0, 1, 1], [0.06, 1, 0.5], [0.16, 1, 0.12], [0.24, 0.97, 0], [0.62, 0.12, 0], [0.9, 0, 0]].map(([p, v, z]) => [p, alpha(q, lerp(v, z, f))])); g.line([a, b], { stroke: soft(look.edge), thick: 2 + 1.6 * g.px }).line([a, b], { stroke: soft(c), thick: 2 }); } }, { layer: -10 * y }); // they melt into the page before the rim
    turned(w, { at: [0, 0, 0], profile: [[31, 42], [31, 46], [18, 50], [18, 88], [31, 92], [31, 96]].slice(0, 6), color: shade(steel, -0.1), gloss: 0.4, layer: -455 });
    // seven cogs
    COGS.forEach((q, j) => {
      const L = -50 * j, small = j ? COGS[j - 1].r : 14, y = q.y - 0.95;
      slab(w, { at: [0, y, 0], u: [1, 0, 0], v: [0, 0, -1], shape: sprocketShape(q.N, m.turn + q.phi), h: 1.9, color: j % 2 ? shade(steel, -0.05) : shade(steel, 0.06), gloss: 0.25, layer: L, width: 1.2, lines: false });
      w.paint([0, y, 0], () => {
        const face = (r0, r1, a0, a1, o) => g.poly([...range(7, (i) => at(r1, lerp(a0, a1, i / 6), y)), ...range(7, (i) => at(r0, lerp(a1, a0, i / 6), y))], o);
        if (j) { g.with({ clip: range(60, (i) => at(q.r - 3.6, (i / 60) * TAU, y)) }, () => g.poly(range(60, (i) => { const p = at(small + 4.6, (i / 60) * TAU, y - 4); return [p[0] + 1.6, p[1] + 3.2]; }), { fill: alpha(look.shadow, 0.55) })); // the shade of the smaller cog
        }
        else g.poly(range(60, (i) => at(q.r - 7, (i / 60) * TAU, y)), { stroke: shade(steel, -0.35), width: 0.8 });
        const h = 4.4; face(small - 2, q.r - 3.4, m.turn + 0.5 - h / q.r, m.turn + 0.5 + h / q.r, { fill: look.mark, stroke: look.edge, width: 0.8 });
      }, { layer: L + 0.1 });
    });
    turned(w, { at: [0, 0, 0], profile: [[0, -19], [4.6, -19], [4.8, -18], [4.8, -11], [9, -11], [9, -6], [13, -5], [15, -2], [15, 0]], color: steel, gloss: 0.45, layer: 112 });
    drawChain(w, g, look, C.pins, lay, view);
    // the cage and its two little wheels
    const lo = C.lower, a = Math.atan2(lo[1] - G.c[1], lo[0] - G.c[0]), pill = (r0, r1) => [...range(9, (i) => polar(r1, a - Math.PI / 2 + (i / 8) * Math.PI, lo)), ...range(9, (i) => polar(r0, a + Math.PI / 2 + (i / 8) * Math.PI, G.c))], base = -10 * G.y;
    const flat = (shape, y, h, color, layer, o = {}) => slab(w, { at: [0, y, 0], u: [1, 0, 0], v: [0, 0, -1], shape, h, color, layer, gloss: 0.3, ...o });
    flat(pill(9, 8), G.y + 4.6, 1.4, shade(blue, -0.12), base - 48);
    for (const c of [G.c, lo]) { const k = seatOf(C.pins, c, PUL); flat(sprocketShape(11, k, 3.6).map(([x, y]) => [x + c[0], y + c[1]]), G.y - 1.1, 2.2, look.rubber, base - 0.4, { lines: false }); turned(w, { at: [c[0], G.y, -c[1]], profile: [[0, -4], [6, -4], [6, 4]], color: look.brass, layer: base + 2 }); w.paint([c[0], G.y, -c[1]], () => { for (let i = 0; i < 5; i++) { const q = polar(12.5, k + (i / 5) * TAU, c); g.poly(range(12, (n) => w.p(put(polar(2.6, (n / 12) * TAU, q), G.y - 1.2))), { fill: shade(look.rubber, -0.45), stroke: look.edge, width: 0.7 }); } }, { layer: base + 1 }); }
    flat(pill(11, 8.5), G.y - 6.4, 1.4, blue, base + 48);
    turned(w, { at: [lo[0], G.y, -lo[1]], profile: [[0, -8.6], [4.4, -8.6], [4.4, -6.4]], color: steel, gloss: 0.5, layer: base + 50 });
    // the arm: two links that stay parallel, so the cage never tips
    const P = [G.c[0], G.y - 14, -G.c[1]], B = [HANG, 1, -74.5], cross = (o, k) => [[-1.7, -6], [1.7, -6], [1.7, 6], [-1.7, 6]].map(([u, v]) => [o[0], o[1] + IN * (u + k) + DOWN * v, o[2] - DOWN * (u + k) + IN * v]);
    const lp = 90 + 10 * Math.max(0, -P[1]);
    flat([...range(9, (i) => polar(7, Math.PI * 0.35 + (i / 8) * Math.PI, [HANG, 74.5])), ...range(9, (i) => polar(8.5, Math.PI * 1.35 + (i / 8) * Math.PI, [0, 0]))], -12.5, 3, shade(steel, -0.16), 111);
    turned(w, { at: B, profile: [[0, -19], [6, -19], [6, -17], [11, -17], [12, -15], [12, 7], [10, 9], [0, 9]], color: blue, gloss: 0.4, layer: lp + 118 });
    turned(w, { at: P, profile: [[0, -11], [5, -11], [5, -9.5], [10, -9.5], [11, -8], [11, 6], [0, 6]], color: blue, gloss: 0.4, layer: base + 200 });
    for (const k of [7, -7]) loft(w, { a: cross(B, k), b: cross(P, k), color: k > 0 ? shade(blue, -0.12) : shade(blue, 0.1), gloss: 0.3, layer: Math.max(lp + 119, base + 201) + (k > 0 ? 0 : 1) });
    for (const o of [B, P]) turned(w, { at: [o[0], o[1] - IN * 8.9, o[2] + DOWN * 8.9], axis: [0, IN, -DOWN], profile: [[0, -1.6], [3, -1.6], [3, 0]], color: look.brass, layer: Math.max(lp + 119, base + 201) + 2 });
    // the cable from the handlebar, pulling on the arm
    const k = 0.42, hook = [0, 1, 2].map((i) => lerp(B[i], P[i], k)).map((v, i) => v + [0, -IN * 9, DOWN * 9][i]), stop = [HANG - 17, -11, -66], loop = through([stop, [-100, -15, -79], [-170, -17, -70], [-232, -18, -12], [-252, -18, 90], [-240, -18, 270]].map((q) => [q[0], q[2]]), 10).map(([x, z], i) => [x, lerp(-11, -18, clamp(i / 20)), z]);
    w.paint(hook, () => g.line([w.p(stop), w.p(hook)], { stroke: look.edge, thick: 1.6 + 1.6 * g.px }).line([w.p(stop), w.p(hook)], { stroke: shade(steel, 0.3), thick: 1.6 }).circle(w.p(hook), 3.4, { fill: steel, stroke: look.edge, width: 1.1 }).circle(w.p(hook), 1.3, { fill: shade(steel, -0.5) }), { layer: base + 420 });
    w.paint(stop, () => { const l = loop.map(w.p); g.line(l, { stroke: look.edge, thick: 5 + 2.4 * g.px }).line(l, { stroke: look.rubber, thick: 5 }).line(l.map(([x, y]) => [x - 0.9, y - 0.9]), { stroke: shade(look.rubber, 0.4), thick: 1 }); }, { layer: base + 410 });
    w.done();
  },
  notes: {
    answer: "The derailleur never lifts the chain. Its cage pushes the chain sideways, right before the chain reaches the cogs, until it leans against the next one. A tooth of that turning cog catches a link and carries the chain up and across, link by link. It works only while the pedals turn.",
    meet: [["At a red light", "Stop in a hard gear and you are stuck with it. The cage can move, but no cog turns to carry the chain over."], ["City bicycles", "Many hide their gears inside the hub of the back wheel. Those can change gear while the bicycle stands still."], ["The word", "It comes from the French for going off the rails, which is what the chain does at every change."], ["The Tour de France", "Until 1937 the racers of the national teams were not allowed to use derailleurs. Before that, many got off and turned the back wheel around to use the cog on its other side."]],
    number: ["5 mm", "How far the cage moves for one gear on a seven-speed bicycle. With more cogs in the same space, the steps are smaller still."],
    wrong: ["The derailleur lifts the chain onto the next cog.", "It only pushes the chain sideways. The teeth of the turning cog do the lifting, which is why nothing changes until you pedal."],
    about: { name: "Derailleur", wiki: "https://en.wikipedia.org/wiki/Derailleur" }, see: ["wheels/freewheel", "mechanics/gear-ratio", "mechanics/leverage"],
  },
};
