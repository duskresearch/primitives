// A coast cut open, with one loop of air above it. The air runs faster in the shallow lower half, so as much comes in along the ground as goes out on top.
import { TAU, clamp, hash, lerp, mod, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cloud, cold, house, land, onLand, parcel, person, sea, shine, sock, string, thermometer, tree, warm } from "./parts.mjs";

// ---- The coast. The sea is on the left, its bed runs up into the beach
const hill = (x) => (x < 0 ? -60 * (1 - Math.exp(x / 42)) : 12 * (1 - Math.exp(-x / 50))), DEPTH = 30, SEA = 20;
const on = (x, z = 0) => onLand(x, z, { hill, depth: DEPTH });

// ---- The loop. low and high are the depths of the wind along the ground and of the wind that goes back above it. Going back takes about twice the depth
const size = (tall) => (tall ? { cx: 8, A: 112, y: -100, low: 84, high: 196 } : { cx: 14, A: 214, y: -62, low: 49, high: 104 });
/** Where the air is. k is how far out from the still middle (0-1), f the angle: 0 rises over the land, half a turn later it sinks over the sea. */
function spot(o, k, f) { const c = Math.cos(f), n = Math.sin(f), x = o.cx + o.A * k * Math.sign(c) * Math.abs(c) ** 0.72, y = o.y - (n > 0 ? o.high : o.low) * k * Math.sign(n) * Math.abs(n) ** 0.8; return [x, y - 12 * phase(x, -62, 112) * (n < 0 ? -n : 0)]; }
/** The angle after a share of one round: the shallow half goes by faster. */
const angle = (o, u) => { const q = o.high / (o.high + o.low), v = mod(u, 1); return Math.PI * (v < q ? v / q : 1 + (v - q) / (1 - q)); };
/** The strength of the wind, 1 for a sand 25 degrees warmer than the sea, below 0 when it blows the other way. */
const blow = (T) => Math.sign(T - SEA) * Math.min(1, Math.sqrt(Math.abs(T - SEA) / 25));
/** How warm the air is on its way round, 0 to 1. By day it is heated over the land, by night over the sea. */
const heatAt = (f, day) => { const a = mod(f, TAU) / Math.PI, d = a < 1 ? 1 - 0.62 * a : a < 1.62 ? 0.38 * (1 - (a - 1) / 0.62) : ((a - 1.62) / 0.38) ** 0.8, n = a > 0.75 && a < 1.3 ? 0.66 : a <= 0.75 ? 0.66 * (a / 0.75) ** 1.4 * 0.8 : Math.max(0, 0.66 * (1 - (a - 1.3) / 0.5)); return lerp(n, d, day); };

// ---- The same air as specks, as many over the beach as over the sea. A third of those over the beach go across on top, and come back along the ground
const N = 150, MOVED = 50, columns = (tall) => (tall ? { w: 74, land: 62, sea: -66, top: -306, bed: -22 } : { w: 112, land: 116, sea: -112, top: -148, bed: -22 });
const bez = (a, b, c, d, u) => [0, 1].map((j) => (1 - u) ** 3 * a[j] + 3 * u * (1 - u) ** 2 * b[j] + 3 * u * u * (1 - u) * c[j] + u ** 3 * d[j]);
function specks(g, look, o, { over, back, on, t }) {
  const blue = shade(cold(look), -0.12), red = mix(warm(look), look.edge, 0.18), n = (i, s) => (hash(i, s) - 0.5) * o.w * 0.92, up = (i, s) => lerp(o.bed, o.top, ((i * 0.618034 + s) % 1) ** 1.12), lists = new Map();
  for (let i = 0; i < 2 * N; i++) {
    const home = i < N ? [o.land + n(i, 21), up(i, 0.1)] : [o.sea + n(i, 22), up(i, 0.4)]; let p = home, sea = i < N ? 0 : 1;
    if (i < MOVED) { const there = [o.sea + n(i, 23), up(i * 3, 0.7)], q = hash(i, 24), a = phase(over, 0.42 * q, 0.5 + 0.5 * q), b = phase(back, 0.3 * q, 0.55 + 0.35 * q), top = o.top - 6 - 16 * hash(i, 25), low = o.bed + 8 - 12 * hash(i, 26); p = b > 0 ? bez(there, [there[0], low], [o.sea * 0.2, low - 4], [home[0], low - 10], b) : a > 0 ? bez(home, [home[0], top], [there[0], top], there, a) : home; sea = b > 0 ? 1 - 0.7 * b : a; }
    const k = phase(on, 0.5 * hash(i, 27), 0.5 + 0.5 * hash(i, 27)); if (k <= 0) continue; const key = Math.round(sea * 6) / 6; lists.has(key) || lists.set(key, []); lists.get(key).push([p[0] + 0.9 * Math.sin(t * 0.7 + i * 1.7), p[1] + 0.9 * Math.cos(t * 0.6 + i * 2.3), k]);
  }
  for (const [k, list] of lists) for (const [x, y, e] of list) g.circle([x, y], (g.env.tall ? 1.55 : 1.45) * e, { fill: mix(red, blue, k) });
}
/** A streak that starts at a point and ends round. */
function dart(p, w) { const m = p.length - 1, up = [], dn = []; let d = [1, 0]; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(m, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = (w / 2) * (0.1 + 0.9 * (i / m) ** 0.8); d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; up.push([q[0] - d[1] * h, q[1] + d[0] * h]); dn.push([q[0] + d[1] * h, q[1] - d[0] * h]); }); const e = p[m], h = w / 2; return [...up, [e[0] + d[0] * h * 0.75 - d[1] * h * 0.7, e[1] + d[1] * h * 0.75 + d[0] * h * 0.7], [e[0] + d[0] * h, e[1] + d[1] * h], [e[0] + d[0] * h * 0.75 + d[1] * h * 0.7, e[1] + d[1] * h * 0.75 - d[0] * h * 0.7], ...dn.reverse()]; }

function boat(g, look, x, S, t) {
  const y = -4 + Math.sin(t * 1.1) * 0.8, b = S * 7, tip = 0.05 * S + 0.02 * Math.sin(t * 0.9), W = mix(look.soil, look.edge, 0.25);
  g.with({ at: [x, y], rot: tip }, () => {
    g.ellipse([0, 4], 25, 2.6, { fill: look.shadow, alpha: 0.35 }).line([[1, 0], [1, -47]], { stroke: look.edge, thick: 1.5 });
    g.poly(`M2.5 -45 Q${10 + b * 1.7} -22 ${17 + b * 0.5} -6 Q8 -4 2.5 -6 Z`, { fill: g.linear([0, 0], [20, 0], [[0, shade(look.cloud, 0.4)], [1, mix(look.cloud, look.storm, 0.22)]]), stroke: look.edge, width: 1.2 });
    g.poly(`M-0.5 -41 Q${-7 + b} -22 ${-15 + b * 0.3} -6 Q-7 -4 -0.5 -6 Z`, { fill: shade(look.cloud, 0.5), stroke: look.edge, width: 1.2 }).line([[-20, -4.5], [22, -4.5]], { stroke: look.edge, thick: 1.1 });
    g.poly([[-23, -3], [23, -3], [17, 5], [-17, 5]], { fill: g.linear([0, -3], [0, 5], [[0, shade(W, 0.35)], [0.35, W], [1, shade(W, -0.3)]]), stroke: look.edge, width: 1.3 }).line([[-21.6, -0.9], [21.6, -0.9]], { stroke: look.paper, thick: 0.9 });
  });
}

export default {
  ask: "On a hot afternoon, why does the wind on a beach blow in from the sea?",
  live: true, still: 3.2,
  opening: { T: 20, go: 0, light: 0, sink: 0, dark: 0, cut: 0, carry: 0, temp: 0, air: 0, back: 0, quiet: 0 },
  frame: [-225, -180, 450, 215], tall: [-118, -326, 236, 392],
  title: { set: { T: 45, go: 1, temp: 0 }, frame: [-213, -176, 440, 222], tall: [-118, -318, 236, 372], tallRoom: [0, 0.235, 1, 1], at: "tl", room: [0.25, 0.15, 1.04, 1.02] },
  beats: [
    { say: "The same sunshine falls on the beach and on the sea. Sand stops it at the surface. In water it sinks in for meters, and waves stir the warmth deeper still.", at: "tr", set: { T: 24, light: 1, sink: 1 }, frame: [-78, -46, 130, 96], tall: [-62, -118, 112, 184] },
    { say: "Water also takes about five times as much heat as the same weight of sand to warm by one degree. By afternoon the sand can burn your feet, and the sea is still cool.", at: "tl", set: { T: 45, light: 1, sink: 1, temp: 1 }, frame: [-104, -92, 208, 140], tall: [-80, -172, 146, 232] },
    { say: "Hot sand heats the air above it. Warm air spreads out and gets lighter, so it rises. The red skin marks one parcel of it. (People and houses are drawn far too big.)", at: "tl", set: { T: 45, go: 0.42, light: 0.6 }, frame: [-60, -180, 290, 214], tall: [-64, -316, 196, 356] },
    { say: "High up it spills out over the sea.", at: "tl", set: { T: 45, go: 0.72 }, frame: [-225, -180, 450, 215], tall: [-118, -326, 236, 392] },
    { say: "Now less air stands above the land than above the sea, so it presses down less on the land. (The difference is drawn far too big.)", at: "tl", set: { T: 45, go: 0.72, air: 1 }, frame: [-208, -186, 424, 226], tall: [-118, -326, 236, 392] },
    { say: "Heavy sea air slides in where the air presses less.", size: "l", at: "tl", set: { T: 45, go: 1, air: 1, back: 1, quiet: 1 }, frame: [-46, -90, 200, 118], tall: [-30, -166, 128, 212] },
    { say: "At night the sand cools quickly, but the sea stays mild. Air rises over the water, the whole loop turns around, and the wind blows out to sea.", at: "tr", set: { T: 11, go: 1, dark: 1, cut: 1, carry: 1, air: 1, back: 1 }, frame: [-225, -186, 450, 236], tall: [-118, -326, 236, 392], flood: "night" },
    { say: "Air rises over the warmer side, and cooler air slides in beneath it. By day the warmer side is the land.", at: "tl", set: { T: 45, go: 1, cut: 1, carry: 1, air: 1, back: 1 }, frame: [-176, -178, 412, 214], tall: [-108, -326, 230, 388] },
  ],
  play: { say: "Drag the thermometer in the sand. Find the temperature where the wind stops, then make it blow out to sea.", at: "tl", set: { T: 36, go: 1, dark: 0, light: 0, sink: 0, temp: 1, cut: 1, carry: 1 }, frame: [-215, -180, 430, 225], tall: [-118, -326, 236, 392] },
  handles: [{ key: "T", min: 4, max: 48, label: "Temperature of the sand, in degrees Celsius", from: 9, value: (s) => `The sand is at ${Math.round(s.T)} degrees and the sea at ${SEA}. ${Math.abs(blow(s.T)) < 0.2 ? "There is no wind" : s.T > SEA ? "The wind blows in from the sea" : "The wind blows out to sea"}`, at: (s, env) => { const h = env.tall ? 84 : 76, [x, y] = on(env.tall ? 20 : 48, 0.1); return [x, y - h * lerp(0.2, 0.9, s.T / 50)]; } }],
  draw(g, s, env) {
    const { look, t, tall, view } = env, o = size(tall), S = blow(s.T), day = phase(s.T, 16, 24), hot = clamp((s.T - SEA) / 25), low = S * phase(s.go, 0.8, 1), kx = o.A / 214, dark = s.dark;
    g.flood(g.linear([0, -190], [0, 0], [[0, look.ground], [1, mix(look.ground, look.cloud, 0.4)]])); if (dark > 0) g.flood(look.night, { alpha: dark });
    if (dark > 0) { const M = tall ? [-90, lerp(-460, -306, dark)] : [lerp(-196, -178, dark), lerp(-330, -194, dark)]; range(46, (i) => g.dot([lerp(view[0], view[2], hash(i, 81)), lerp(view[1], -30, hash(i, 82))], 0.7 + 0.9 * hash(i, 83), look.cloud, { alpha: dark * (0.3 + 0.5 * hash(i, 84)) })); g.glow(M, 46, look.cloud, 0.35 * dark).circle(M, 12, { fill: g.radial(M, 13, [[0, shade(look.cloud, 0.5)], [1, mix(look.cloud, look.storm, 0.25)]], [M[0] - 4, M[1] - 4]), stroke: look.edge, width: 1 }); for (const [x, y, r] of [[3, -3, 2.6], [-4, 3, 2], [4, 5, 1.5]]) g.circle([M[0] + x, M[1] + y], r, { fill: mix(look.cloud, look.storm, 0.35), alpha: 0.6 }); }
    // ---- sunshine, down to the surface
    const L = s.light; if (L > 0.01) shine(g, look, { x0: -230, x1: 210, y0: -260, y1: (x) => lerp(-260, -Math.max(0, hill(x)) - 6, phase(L, 0, 0.6)), slant: 0.42, n: 20, t, alpha: Math.min(1, L * 1.3) });
    if (L > 0.01 && !tall) { const y0 = view[1], y1 = view[1] + 0.32 * (view[3] - view[1]), sky = (y) => mix(look.ground, mix(look.ground, look.cloud, 0.4), clamp((y + 190) / 190)); g.rect(view[0] - 5, y0 - 5, view[2] - view[0] + 10, y1 - y0 + 5, { fill: g.linear([0, y0], [0, y1], [[0, alpha(sky(y0), 0.66)], [0.62, alpha(sky(lerp(y0, y1, 0.62)), 0.55)], [1, alpha(sky(y1), 0)]]) }); }
    // ---- fair weather cloud where the air climbs
    const up = phase(s.go, 0.3, 0.5) * phase(S, 0.15, 0.8); if (up > 0.01) cloud(g, look, { at: [o.cx + o.A * 0.74, o.y - o.high * 0.86], w: 96 * (tall ? 0.72 : 1) * (0.4 + 0.6 * up), h: 40 * up, seed: 5, humps: 3, grow: up });
    // ---- the land, the sea and everything on them
    land(g, look, { x0: -900, x1: 900, hill, depth: DEPTH, cut: tall ? 460 : 170, patch: 46, sand: [[-900, 116]], seed: 6 });
    sea(g, look, { x0: -900, x1: 0, depth: DEPTH, hill, t, swell: 1 + 0.5 * Math.abs(low), clear: lerp(0.14, 0.36, s.sink) });
    if (s.sink > 0.01) {
      const down = phase(s.sink, 0.35, 1); g.with({ clip: [...range(61, (i) => { const x = -240 + i * 4; return [x, 0.5]; }), ...range(61, (i) => { const x = -i * 4; return [x, Math.max(0.5, -hill(x))]; })] }, () => { for (let i = 0; i < 11; i++) { const x = -219 + i * 22, w = 6.6, d = 56 * down; g.poly([[x - w, 0], [x + w, 0], [x + w * 0.8 + d * 0.3, d], [x - w * 0.8 + d * 0.3, d]], { fill: g.linear([0, 0], [0, 56], [[0, alpha(shade(look.sun, 0.45), 0.72)], [0.4, alpha(shade(look.sun, 0.35), 0.34)], [1, alpha(look.sun, 0)]]) }); } });
      const skin = range(41, (i) => 2 + i * 2.85); for (const [d, a] of [[5.2, 0.35], [3.1, 0.7], [1.5, 1]]) g.poly([...skin.map((x) => [x, -hill(x)]), ...[...skin].reverse().map((x) => [x, -hill(x) + d * down])], { fill: warm(look), alpha: a * clamp(0.25 + hot) * down });
    }
    // ---- how much air stands over each side, and how hard it presses
    const shown = phase(s.air, 0, 0.4) * (1 - phase(s.back, 0.72, 1)), over = phase(s.air, 0.36, 1), col = columns(tall), gone = MOVED * (over - phase(s.back, 0, 0.8)), press = [[col.sea, N + gone, cold(look)], [col.land, N - gone, warm(look)]];
    if (shown > 0.004) { for (const [x, , c] of press) { const w = col.w / 2 + 3, y1 = (q) => (q > 0 ? -hill(q) : 0) - 13, S = [[x - w, col.top - 8], ...range(13, (i) => { const q = x - w + (i / 12) * 2 * w; return [q, y1(q)]; }), [x + w, col.top - 8]], fade = (k) => g.linear([0, col.top - 8], [0, 0], [[0, alpha(c, 0)], [0.25, alpha(c, k * shown)], [1, alpha(c, k * shown)]]); g.poly(S, { fill: fade(0.2) }).line([S[0], ...S.slice(1, -1), S.at(-1)], { stroke: g.linear([0, col.top - 8], [0, 0], [[0, alpha(shade(c, -0.35), 0)], [0.3, alpha(shade(c, -0.35), 0.8 * shown)], [1, alpha(shade(c, -0.35), 0.8 * shown)]]), width: 1.2 }); } specks(g, look, col, { over: s.air > 0.36 ? (s.air - 0.36) / 0.64 : 0, back: s.back, on: s.air / 0.4 * (1 - phase(s.back, 0.72, 1)), t }); }
    const lean = 0.16 * low, X = (x) => (x > 0 ? x * (tall ? 0.8 : 1) : x * (tall ? 0.6 : 1));
    for (const [x, z, h, kind] of [[106, 0.86, 40, "palm"], [122, 0.7, 47, "palm"], [168, 0.86, 26, "round"], [246, 0.8, 30, "round"], [262, 0.6, 24, "round"], [300, 0.8, 40, "poplar"], [312, 0.7, 34, "poplar"], [360, 0.7, 28, "round"]]) tree(g, look, { at: on(X(x), z), h, kind, seed: x, lean: lean * (kind === "palm" ? 1.5 : 0.7) });
    house(g, look, { at: on(X(196), 0.45), w: 34 }); if (!tall) house(g, look, { at: on(278, 0.3), w: 30, kind: "church" });
    boat(g, look, X(-138), low, t);
    const flat = tall ? 60 : 92, folk = () => { sock(g, look, { at: on(flat, 0.35), h: 46, blow: Math.abs(low), dir: low < 0 ? -1 : 1, t }); person(g, look, { at: on(flat - 15, 0.14), h: 25, coat: look.sun, wind: Math.abs(low), flip: low < 0 }); }; folk();
    if (dark > 0) { g.poly([[view[0] - 9, -DEPTH], ...range(41, (i) => { const x = lerp(view[0] - 9, view[2] + 9, i / 40); return [x + 18, -Math.max(0, hill(x)) - DEPTH]; }), [view[2] + 9, view[3] + 9], [view[0] - 9, view[3] + 9]], { fill: look.night, alpha: 0.46 * dark }); const w = on(X(196), 0.45); g.glow([w[0] + 12, w[1] - 11], 26, look.sun, 0.8 * dark); }
    // ---- the loop: every streak is one bit of air, as long as the wind there is strong
    const force = Math.abs(S), way = S < 0 ? -1 : 1, bins = new Map(), n = tall ? 190 : 270, thick = Math.min(3, 7.5 * g.px);
    if (force > 0.03 && s.go > 0.01) for (let i = 0; i < n; i++) {
      const k = Math.sqrt(lerp(0.05, 1.06, (i + 0.5) / n)), u = mod(i * 0.618034, 1) + way * t * 0.034, f = angle(o, u), e = spot(o, k, f), calm = s.quiet * clamp(((tall ? 2 : 0.66) - (e[0] - view[0]) / (view[2] - view[0])) / 0.1) * clamp(((tall ? 0.3 : 0.4) - (e[1] - view[1]) / (view[3] - view[1])) / 0.07), seen = clamp((s.go * 1.05 - mod(f / TAU + 0.175, 1)) / 0.05) * clamp(force * 4) * (1 - calm) * (1 - 0.86 * shown); if (seen < 0.02) continue;
      const far = 0.062 * force * (0.75 + 0.5 * hash(i, 91)), pts = range(16, (j) => spot(o, k, angle(o, u - way * far * (1 - j / 15)))); if (pts.every((p) => p[0] < view[0] || p[0] > view[2])) continue;
      const q = Math.round(heatAt(f, day) * 10) / 10, key = `${q}|${Math.round(seen * 12) / 12}`; bins.has(key) || bins.set(key, []); bins.get(key).push(pts);
    }
    const blue = mix(cold(look), look.ground, 0.32 * dark), white = shade(look.cloud, 0.55), tint = (q) => (q < 0.45 ? mix(blue, white, q / 0.45) : mix(white, warm(look), (q - 0.45) / 0.4));
    for (const [key, list] of bins) { const [q, a] = key.split("|").map(Number), c = tint(Math.min(q, 0.85)); g.poly(list.map((p) => dart(p, thick)), { fill: c, alpha: a }); }
    // ---- the parcel and the way it has come
    if (s.go > 0.002) { const a0 = (-0.35 + 2 * s.cut) * Math.PI, a1 = (s.go * 2 - 0.35 + s.carry * S * 0.55) * Math.PI, path = range(101, (i) => spot(o, 0.8, lerp(a0, a1, i / 100))), p = path[100], r = tall ? 12 : 13, trail = path.filter((v) => Math.hypot(v[0] - p[0], v[1] - p[1]) > r * 0.99), rise = phase(s.go, 0, 0.06); string(g, look, trail, 3); if (dark < 1) g.with({ alpha: 1 - dark }, folk); /* by day the wind goes behind them */ parcel(g, look, { at: [p[0], p[1] + r * 1.27], r: r * (1 + 0.05 * Math.max(0, Math.sin(a1))) * lerp(0.7, 1, rise), lean: 0.14 * low, t, alpha: rise }); }
    if (shown > 0.004) for (const [x, n, c] of press) { const y = (tall ? -96 : -86) - (1 - phase(s.air, 0.05, 0.5) + phase(s.back, 0.12, 0.7)) * 420, L = n * (tall ? 0.5 : 0.34), w = 7; g.poly([[x - w, y - L], [x + w, y - L], [x + w, y - 15], [x + w * 2.1, y - 15], [x, y], [x - w * 2.1, y - 15], [x - w, y - 15]], { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(c, 0.3)], [0.5, c], [1, shade(c, -0.2)]]), stroke: look.edge, width: 1.5 }); }
    // ---- the two thermometers, one in the sand and one on a float
    if (s.temp > 0.002) {
      const h = tall ? 84 : 76, lift = 40 - view[1], k = 1 - phase(s.temp, 0, 0.8), k2 = 1 - phase(s.temp, 0.2, 1), p = on(tall ? 20 : 48, 0.1), b = Math.sin(t * 1.2) * 0.9; thermometer(g, look, { at: [p[0], p[1] - lift * k], h, T: s.T, lo: 0, hi: 50, stake: 15 });
      const q = [tall ? -46 : -52, b - lift * k2]; thermometer(g, look, { at: q, h, T: SEA, lo: 0, hi: 50, stake: 24 }); if (env.hands && (tall || env.low)) for (const [a, T] of [[p, s.T], [q, SEA]]) g.label(`${Math.round(T)}°`, [a[0], a[1] - h - 15 - 12 * g.px], { size: 21, bold: true, halo: look.ground }); /* on a phone the scale is too small to read */ g.ellipse([q[0], q[1] + 1.5], 17, 5, { fill: g.linear([q[0] - 17, 0], [q[0] + 17, 0], [[0, shade(look.sun, 0.35)], [0.5, look.sun], [1, shade(look.sun, -0.3)]]), stroke: look.edge, width: 1.3 }).ellipse([q[0], q[1] - 0.6], 14.5, 3, { fill: shade(look.sun, 0.35), stroke: shade(look.sun, -0.4), width: 0.8 });
    }
  },
  notes: {
    answer: "The sun makes the sand much hotter than the water. The sand heats the air above it, which rises and spills out over the sea higher up. That leaves less air pressing down on the land than on the sea, so cooler, heavier sea air slides in along the ground. That wind is the sea breeze.",
    meet: [
      ["Fishing boats", "For centuries small sailing boats have left before dawn on the wind blowing off the land, and come home in the afternoon on the wind blowing in."],
      ["Florida", "Sea breezes push in from both coasts on summer days. Where they meet, air is forced up, and thunderstorms grow there most afternoons."],
      ["A line of clouds", "From above you can often see small clouds lined up a few kilometers inland, with clear sky along the shore. They mark the front edge of the sea air."],
      ["Big lakes", "Chicago can be much cooler beside Lake Michigan than a few kilometers inland, because a large lake makes the same breeze."],
    ],
    number: ["5 ×", "About how much more heat water needs than the same weight of dry sand to warm by one degree."],
    wrong: ["At the beach the wind always comes off the sea.", "On calm, sunny days it does, but only while the land is warmer than the water. After dark it often turns around."],
    about: { name: "Sea breeze", wiki: "https://en.wikipedia.org/wiki/Sea_breeze" }, see: ["weather/pressure", "flight/thermal", "cooking/convection", "flight/points-of-sail"],
  },
};
