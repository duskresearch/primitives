// The bridge itself, for suspension-bridge.mjs. Here 40 units are 1 meter, because the bridge is 300 meters long between its towers.
// Everything is one of the two cable planes, the near one: it carries half the road, 100 tons on every rod.
import { add, clamp, cubic, hash, lerp, phase, range, solve, spread, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { earth, near, stone, wall, yard } from "./parts.mjs";

export const SPAN = 6000, HEAD = 2300, LOW = 240, SAG = HEAD - LOW, WATER = -1200, BED = -2050, FOOT = -1080; // half the span, the cable over the towers and in the middle, water, rock, foot of the tower
export const ROD = 100, OWN = 5, BACK = [134, -78], BLOCK = { x: 10900, z: -720, w: 1000, h: 420 };           // tons on a rod, tons of cable between two rods, where the far cable is, the buried block
const N = 24, ids = range(N + 1, (i) => i - N / 2), hung = (i) => LOW + SAG * (i / 12) ** 2;
const lengthOf = (x, z) => { let l = 0; for (let i = 1; i < x.length; i++) l += Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]); return l; };
const CUT = lengthOf(ids.map((i) => i * 500), ids.map(hung));                                                 // the cable was cut to this length
export const stay = (slip = 0) => Math.hypot(BLOCK.x - 430 - slip - SPAN, HEAD - BLOCK.z - 40);               // from the tower down to the block

/** The shape and the pull of the cable. in: how far each tower top has come in, head: height of the tops, loads: tons on each of the 25 points, slack: extra length. */
export function rope({ inward = 0, head = HEAD, loads, slack = 0 }) {
  const a = SPAN - inward, x = ids.map((i) => (i / 12) * a), left = loads.reduce((s, p, j) => s + (j && j < N ? (p * (a - x[j])) / (2 * a) : 0), 0);
  let v = left, m = 0; const M = x.map((q, i) => { if (i) { m += v * (q - x[i - 1]); v -= loads[i]; } return m; });
  const H = solve((h) => lengthOf(x, M.map((q) => -q / h)) - CUT - slack, 20, 30000, 44), z = M.map((q) => head - q / H);
  return { x, z, H, tons: range(N, (i) => H * Math.hypot(1, (z[i + 1] - z[i]) / (x[i + 1] - x[i]))), rise: [(z[0] - z[1]) / (x[1] - x[0]), (z[N] - z[N - 1]) / (x[N] - x[N - 1])], down: [left, loads.slice(1, N).reduce((s, p) => s + p, 0) - left] };
}
/** How far piece i of the road has been lifted when `deck` of it is hung: the middle goes first. */
export const lifted = (deck, i) => clamp(deck * 12.5 - Math.abs(i));
/** Heights of the road at the 25 points, once each piece hangs on its own rod. */
export const roadAt = (R) => R.z.map((z, i) => (i === 0 || i === N ? 0 : z - hung(i - 12)));

// ---- The place -------------------------------------------------------------------------------------------------------------------
const LAND = [[-24000, -4], [-9200, 0], [-7480, 0], [-7440, 60], [-7360, 700], [-7200, 1250], [-6950, 1700], [-6500, 1960], [-5900, 2010], [-4600, 2050], [-2600, 2240], [-600, 2330], [1600, 2290], [3600, 2120], [5000, 2030], [5900, 2010], [6560, 1950], [6980, 1660], [7230, 1200], [7370, 640], [7440, 60], [7480, 0], [9200, 0], [24000, -4]];
const ground = through(LAND, 4).map((p) => [p[0], Math.abs(p[0]) > 7480 ? 0 : p[1]]);
const BASIN = [[-7230, -WATER], [7230, -WATER], [6960, 1664], [5900, 1979], [3600, 2089], [1600, 2259], [-600, 2299], [-2600, 2209], [-4600, 2019], [-5900, 1979], [-6930, 1674]];
const water = (g, look) => { const sea = mix(look.slate, look.ground, 0.35); return g.linear([0, -WATER], [0, 2300], [[0, sea], [1, mix(sea, look.slate, 0.55)]]); };
/** The water once more, thin, over what has gone under it between x0 and x1. at: where the road breaks the surface, and ripples run out from there. */
export function under(g, look, t, [x0, x1], a, at) {
  if (a <= 0) return; g.with({ clip: [[x0, -WATER], [x1, -WATER], [x1, 2600], [x0, 2600]] }, () => g.poly(BASIN, { fill: water(g, look), alpha: 0.55 * a }));
  g.line(at.flatMap((q, j) => range(4, (i) => { const s = 24 * Math.sin(t * 0.8 + i * 1.7 + j), l = 330 - i * 72; return [[q - l + s, 6 + i * 21 - WATER], [q + l * 0.8 + s, 6 + i * 21 - WATER]]; })), { stroke: look.linen, width: 1.3, alpha: 0.75 * a });
}
export function place(g, look, t, sail, sway = 420) {
  const env = g.env, v = env.view;
  if (near(env, -7500, 1100, 7500, 2500)) {
    g.rect(-7500, -WATER, 15000, 1300, { fill: water(g, look) });
    boat(g, look, [sail + sway * Math.sin(t * 0.045), -WATER + 4 * Math.sin(t * 0.9)], 0.02 * Math.sin(t * 0.7));
    const n = clamp(Math.round((v[2] - v[0]) / 90), 40, 170); g.line(range(n, (i) => { const x = spread(i, 1) * 7100, d = hash(i, 2) ** 1.7, y = -WATER + 16 + d * 420, l = 60 + hash(i, 3) * 240, m = Math.sin(t * 0.5 + i * 1.9) * 26; return [[x + m, y], [x + l + m, y]]; }), { stroke: shade(look.slate, -0.3), width: 0.8, alpha: 0.5 });
    g.line([[-7500, -WATER], [7500, -WATER]], { stroke: look.edge, width: 1.1 });
  }
  // the ground is drawn at a quarter of the size of the other drawings, so its grain is too
  const k = 4; g.env = { ...env, view: v.map((q) => q / k) }; g.with({ scale: k }, () => earth(g, look, ground.map((p) => [p[0] / k, p[1] / k]), Math.max(760, ((v[3] - 2330) / k) * 1.12), { grass: false, fade: 1 })); g.env = env;
}
/** A small sailing boat, 12 meters long. */
function boat(g, look, at, tip) {
  if (!near(g.env, at[0] - 400, at[1] - 800, at[0] + 400, at[1] + 100)) return;
  g.with({ at, rot: tip }, () => {
    g.line([[10, -40], [10, -640]], { stroke: look.edge, thick: 9, cap: "butt" }).poly([[22, -620], ...cubic([22, -620], [70, -430], [150, -240], [250, -110], 10), [22, -96]], { fill: look.linen, stroke: look.edge, width: 0.9 }).poly([[-4, -560], ...cubic([-4, -560], [-60, -380], [-130, -220], [-215, -80], 10), [-4, -100]], { fill: shade(look.linen, -0.12), stroke: look.edge, width: 0.9 });
    g.poly([[-250, -58], [262, -50], [205, 34], [-190, 34]], { fill: look.timber, stroke: look.edge, width: 1 }).line([[-236, -36], [250, -30]], { stroke: shade(look.timber, -0.45), width: 0.8 });
  });
}
/** The row of houses on the shore, as long as the block that lies under it. */
export function houses(g, look) {
  if (!near(g.env, 10300, -700, 11900, 10)) return;
  const w = yard(g), row = [[250, 300, 200, look.brick], [230, 350, 150, look.linen], [270, 280, 210, mix(look.slate, look.linen, 0.25)], [250, 330, 170, mix(look.brick, look.timber, 0.55)]]; let x = 10230; const at = row.map(([b]) => (x += b) - b);
  row.forEach(([b, h, r, color], i) => stone(w, look, { shape: [[at[i], 0], [at[i] + b, 0], [at[i] + b, h], [at[i] + b / 2, h + r], [at[i], h]], y: [700, 1050], color, plain: true, tint: false, depth: 10 - i })); w.done();
  row.forEach(([b, h], i) => { const o = [at[i] + 168, -98], dark = mix(look.edge, look.slate, 0.35), pane = (u, v, a = 36, c = 54) => g.rect(o[0] + u, o[1] - v - c, a, c, { fill: dark, stroke: look.linen, thick: 5 }); for (const v of [165]) { pane(b * 0.2, v); pane(b * 0.64, v); } if (h > 290) pane(b / 2 - 18, h - 20); pane(b * (i % 2 ? 0.2 : 0.62), 50); g.rect(o[0] + b * (i % 2 ? 0.6 : 0.18), o[1] - 92, 46, 92, { fill: i % 2 ? look.timber : dark, stroke: look.edge, width: 0.8 }); });
}
// ---- The towers ------------------------------------------------------------------------------------------------------------------
/** The point of a leaning tower that was at [x, z]. It tips about the inner corner of its foot. */
export function tipped([x, z], k, deg) { const a = (deg * Math.PI) / 180, o = [k * (SPAN - 300), FOOT], c = Math.cos(a), s = Math.sin(a) * k, d = [x - o[0], z - o[1]]; return [o[0] + d[0] * c - d[1] * s, o[1] + d[0] * s + d[1] * c]; }
export function pier(g, look, k) { const w = yard(g); wall(w, look, { foot: [k * SPAN - 430, k * SPAN + 430], z: [BED - 60, FOOT], y: [-120, 680], course: 110, long: 230, color: look.slate, seed: 4 + k }); w.done(); }
/** half: "far" leg, or the "near" leg with the block that joins the two at the top. up: how much of it is built. */
export function tower(g, look, k, half, { lean = 0, up = 1 } = {}) {
  if (up <= 0) return; const x = k * SPAN, o = [k * (SPAN - 300), -FOOT], far = half === "far", y = far ? [430, 620] : [-60, 130], top = HEAD - 190, z1 = lerp(FOOT, top, up), W = (z) => lerp(300, 205, (z - FOOT) / (top - FOOT));
  g.with({ at: o, rot: (-k * lean * Math.PI) / 180 }, () => g.with({ at: [-o[0], -o[1]] }, () => {
    const w = yard(g), base = far ? mix(look.stone, look.ground, 0.25) : look.stone; wall(w, look, { foot: [x - 300, x + 300], top: [x - W(z1), x + W(z1)], z: [FOOT, z1], y, course: 92, long: 190, color: base, seed: 8 + k, depth: 50 });
    for (const z of [-260, 1290]) if (z1 > z + 60) stone(w, look, { shape: [[x - W(z) - 18, z], [x + W(z) + 18, z], [x + W(z) + 18, z + 56], [x - W(z) - 18, z + 56]], y: [y[0] - 16, y[1]], color: far ? mix(look.slate, look.ground, 0.25) : look.slate, plain: true, depth: 49 });
    if (!far && up >= 1) { stone(w, look, { shape: [[x - 250, top], [x + 250, top], [x + 250, top + 60], [x - 250, top + 60]], y: [-90, 650], color: look.slate, plain: true, depth: 48 }); stone(w, look, { shape: [[x - 222, top + 60], [x + 222, top + 60], [x + 212, top + 96], [x - 212, top + 96]], y: [-70, 630], color: look.stone, plain: true, depth: 47 }); stone(w, look, { shape: [[x - 150, top + 96], [x + 150, top + 96], ...range(9, (i) => { const u = i / 8; return [x + lerp(130, -130, u), HEAD - 6 - 46 * (2 * u - 1) ** 2]; })], y: [-24, 40], color: look.iron, plain: true, depth: 46 }); }
    w.done();
  }));
}
// ---- The road --------------------------------------------------------------------------------------------------------------------
const THICK = 84;
export const SHORE = 7470; // where the bridge ends and the road lies on the ground
/** The road on land, a thin lane laid on the ground, and the stone seat at the edge of each shore that carries the end of the bridge. */
export function lane(g, look) {
  for (const k of [-1, 1]) {
    const a = k * SHORE, b = k * 24000, wood = look.timber; if (!near(g.env, Math.min(a, b) - 60, -120, Math.max(a, b) + 200, 360)) continue;
    const seat = [[a - k * 34, THICK], [a, THICK], [a, 14], [a + k * 250, 14], [a + k * 250, 200], [a + k * 190, 200], [a + k * 190, 310], [a - k * 34, 310]];
    if (k < 0) g.poly([[a + 34, THICK], [a + 34, 310], [a + 34 + BACK[0], 310 + BACK[1]], [a + 34 + BACK[0], THICK + BACK[1]]], { fill: shade(look.slate, -0.42), stroke: look.edge, width: 0.9 });
    g.poly(seat, { fill: look.slate, stroke: look.edge, width: 1.1 }).line([[[a, 138], [a + k * 250, 138]], [[a - k * 34, 200], [a + k * 190, 200]], [[a + k * 120, 14], [a + k * 120, 138]], [[a + k * 60, 138], [a + k * 60, 200]], [[a + k * 180, 138], [a + k * 180, 200]], [[a + k * 90, 200], [a + k * 90, 310]]], { stroke: shade(look.slate, -0.5), width: 0.8, alpha: 0.8, cap: "butt" });
    g.poly([[a, 0], [b, 0], add([b, 0], BACK), add([a, 0], BACK)], { fill: shade(wood, 0.42), stroke: look.edge, width: 0.9 }).rect(Math.min(a, b), 0, Math.abs(b - a), 24, { fill: wood, stroke: look.edge, width: 1 });
  }
}
/** A stretch of road along the points pts = [[x, z], ...] of its top edge. cap: false when its right end runs on into something. */
export function road(g, look, pts, { a = 1, cap = true } = {}) {
  if (pts.length < 2 || a <= 0) return; const top = pts.map(([x, z]) => [x, -z]), low = top.map((p) => add(p, [0, THICK])), back = top.map((p) => add(p, BACK)), wood = look.timber;
  g.with({ alpha: a }, () => {
    g.poly([...top, ...back.slice().reverse()], { fill: shade(wood, 0.42), stroke: look.edge, width: 0.9 }).poly([...top, ...low.slice().reverse()], { fill: wood, stroke: look.edge, width: 1.1 });
    const end = (p) => g.poly([p, add(p, BACK), add(add(p, BACK), [0, THICK]), add(p, [0, THICK])], { fill: shade(wood, -0.4), stroke: look.edge, width: 0.9 }); if (cap) end(top.at(-1));
    if (62 / g.px < 5) return;
    const v = g.env.view, at = (x) => { let i = 1; while (i < top.length - 1 && x > top[i][0]) i++; const p = top[i - 1], q = top[i]; return lerp(p[1], q[1], (x - p[0]) / (q[0] - p[0] || 1)); }, x0 = Math.max(top[0][0], v[0] - 90), x1 = Math.min(top.at(-1)[0], v[2] + 90), lines = [], i0 = Math.ceil(x0 / 62.5), i1 = Math.floor(x1 / 62.5);
    for (let i = i0; i < i1; i++) { const p = i * 62.5, q = p + 62.5; lines.push([[p, at(p) + 14], [q, at(q) + THICK - 14]], [[q, at(q) + 14], [p, at(p) + THICK - 14]], [[p, at(p) + 10], [p, at(p) + THICK - 10]]); }
    lines.push(range(i1 - i0 + 1, (i) => [(i + i0) * 62.5, at((i + i0) * 62.5) + 12]), range(i1 - i0 + 1, (i) => [(i + i0) * 62.5, at((i + i0) * 62.5) + THICK - 12])); const fine = phase(62 / g.px, 26, 46), rows = lines.filter((l) => l.length > 1);
    g.line(rows, { stroke: shade(wood, -0.5), width: 0.9, alpha: 0.75 * (1 - fine) });
    // close up it is a real frame of timber, and you can see that it is hollow
    if (fine > 0) g.with({ alpha: fine }, () => { const n = range(i1 - i0 + 1, (i) => (i + i0) * 62.5), chord = [n.map((q) => [q, at(q) + 5]), n.map((q) => [q, at(q) + THICK - 5])], put = (l, k) => g.line(l, { stroke: look.edge, thick: k + 2 * g.px, cap: "butt" }).line(l, { stroke: k > 8 ? wood : shade(wood, -0.08), thick: k, cap: "butt" });
      g.poly([...top, ...low.slice().reverse()], { fill: shade(wood, -0.55) }); put(rows.slice(0, -2), 6); put(chord.filter((l) => l.length > 1), 10); g.poly([...top, ...low.slice().reverse()], { stroke: look.edge, width: 1.1 }); });
  });
}
/** The railing along one edge of the road from x0 to x1. pts: the road as [[x, z], ...]. */
export function rail(g, look, x0, x1, pts, off = [0, 0], a = 1) {
  if (31 / g.px < 4 || a <= 0) return; const v = g.env.view, b = Math.max(x0, v[0] - 200), e = Math.min(x1, v[2] + 60), z = (x) => { let i = 1; while (i < pts.length - 1 && x > pts[i][0]) i++; return lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); }, p = (x, y) => [x + off[0], -z(x) - y + off[1]], posts = range(Math.max(0, Math.floor((e - b) / 31.25)), (i) => (Math.ceil(b / 31.25) + i) * 31.25), run = (y) => [b, ...posts, e].map((x) => p(x, y));
  if (e <= b) return; g.line(run(44), { stroke: look.edge, thick: 4.4, alpha: a, cap: "butt" }).line(run(44.6), { stroke: shade(look.iron, 0.3), thick: 1.6, alpha: a, cap: "butt" }).line([run(24), run(6), ...posts.map((x) => [p(x, 0), p(x, 44)])], { stroke: look.iron, thick: 1.7, alpha: a, cap: "butt" });
}
// ---- Inside the cable ------------------------------------------------------------------------------------------------------------
const PITCH = 0.327, R = 9, wires = []; // a wire is 5 millimeters thick. The cable is drawn a little wider than it is, and its wires with it
for (let j = -34; j <= 34; j++) for (let i = -34; i <= 34; i++) { const p = [(i + (j & 1 ? 0.5 : 0)) * PITCH, j * PITCH * 0.866], d = Math.hypot(...p); if (d < R - PITCH * 0.62) wires.push([...p, d]); }
export const WIRES = wires.length;
/** The cable close up: round, and wrapped in wire. It runs from x0 to x1 units along u from page point c. An end nearer than 100 units is a cut, seen from the right. */
export function sleeve(g, look, c, u, x0, x1, sq = 0.24, a = 1) {
  if (a <= 0) return; const wrap = shade(look.iron, 0.05), gap = 0.55, V = g.env.view, arc = (x, from) => range(33, (i) => { const q = from + (i / 32) * Math.PI; return [x + R * sq * Math.cos(q), R * Math.sin(q)]; });
  g.with({ at: c, rot: Math.atan2(u[1], u[0]), alpha: a }, () => {
    const body = [...(x0 > -100 ? arc(x0, Math.PI / 2) : [[x0, R], [x0, -R]]), ...(x1 < 100 ? arc(x1, -Math.PI / 2) : [[x1, -R], [x1, R]])], first = Math.ceil(x0 / gap); g.poly(body, { fill: g.linear([0, -R], [0, R], [[0, shade(wrap, -0.2)], [0.25, shade(wrap, 0.6)], [0.55, wrap], [1, shade(wrap, -0.5)]]), stroke: look.edge, width: 1.4 });
    const turns = gap / g.px > 3 ? range(Math.floor(x1 / gap) - first + 1, (i) => (i + first) * gap).filter((x) => { const p = add(c, u, x); return p[0] > V[0] - 24 && p[0] < V[2] + 24 && p[1] > V[1] - 24 && p[1] < V[3] + 24; }) : []; if (turns.length) g.with({ clip: body }, () => g.line(turns.map((x) => arc(x, Math.PI / 2)), { stroke: shade(wrap, -0.6), width: 1, alpha: 0.6 * phase(gap / g.px, 3, 7) }));
  });
}
/** The cut end of the cable at page point c. open turns it toward the reader. pull: how many of the wires show their pull. */
export function section(g, look, c, dir, open, pull) {
  const u = unit(dir), sq = lerp(0.24, 1, open), iron = look.iron; sleeve(g, look, c, u, -2400, 0, sq);
  g.with({ at: c, rot: Math.atan2(u[1], u[0]) }, () => {
    g.ellipse([0, 0], R * sq, R, { fill: shade(iron, -0.62), stroke: look.edge, width: 1.6 });
    const r = PITCH * 0.47, tones = [shade(iron, 0.3), shade(iron, 0.42), shade(iron, 0.54)], v = g.env.view, x = g.ctx, seen = wires.filter(([a, b]) => { const p = [c[0] + a * sq, c[1] + b]; return p[0] > v[0] - 1 && p[0] < v[2] + 1 && p[1] > v[1] - 1 && p[1] < v[3] + 1; });
    const dots = (list, rad, fill, dx = 0, dy = 0) => { x.beginPath(); for (const [a, b] of list) { x.moveTo((a + dx + rad) * sq, b + dy); x.ellipse((a + dx) * sq, b + dy, rad * sq, rad, 0, 0, Math.PI * 2); } x.fillStyle = fill; x.fill(); };
    tones.forEach((tone, q) => dots(seen.filter((p, i) => i % 3 === q), r, tone)); if (r / g.px > 5) dots(seen, r * 0.7, shade(iron, 0.72), -r * 0.14, -r * 0.16);
    if (pull > 0) dots(seen.filter((p) => p[2] < pull * (R + 1)), r * 0.52, look.pull);
  });
}
// ---- The block in the shore ------------------------------------------------------------------------------------------------------
/** at: how far it has been dragged toward the water. The shaft the cable runs down, the block cut open, and the bars the cable is tied to. */
export function block(g, look, a, slip) {
  if (a <= 0 || !near(g.env, 9000, -60, 11700, 1300)) return; const { x, z, w, h } = BLOCK, q = (dx) => [[x - w / 2 + dx, -z - h / 2], [x + w / 2 + dx, -z - h / 2], [x + w / 2 + dx, -z + h / 2], [x - w / 2 + dx, -z + h / 2]];
  g.with({ alpha: a }, () => {
    if (slip > 1) g.poly([[x + w / 2 - slip, -z - h / 2], [x + w / 2, -z - h / 2], [x + w / 2, -z + h / 2], [x + w / 2 - slip, -z + h / 2]], { fill: mix(look.earth, look.edge, 0.55), stroke: look.edge, width: 0.9 });
    const c = q(-slip); g.poly(c, { fill: look.slate, stroke: look.edge, width: 1.4 }).hatch(c, { stroke: look.edge, gap: Math.max(38, 7 * g.px), alpha: 0.35 }).line(range(5, (i) => strand(1, i, slip).map(([u, v]) => [u, -v])), { stroke: look.edge, thick: Math.max(10, 1.2 * g.px), cap: "butt" });
  });
}
export const knee = (slip = 0) => [BLOCK.x - 430 - slip, BLOCK.z + 40]; // where the cable fans out into its strands
export const eyes = (slip = 0) => range(5, (i) => [BLOCK.x + 330 - slip, BLOCK.z + 130 - i * 66]);
/** Strand i of the five, from where they part to the bar it is tied to. */
export function strand(k, i, slip = 0) { const f = knee(slip), e = eyes(slip)[i], d = unit(sub(f, [SPAN, HEAD])), a = add(f, [-d[1], d[0]], (2 - i) * 46), b = add(a, d, 130), c = [e[0] - 330, e[1]]; return cubic(a, b, c, e, 14).map(([x, z]) => [k * x, z]); }
/** From the last rod, over the saddle, to a point on the way down to the block. All of it as [x, z]. */
export function saddle(k, inner, head, outer) { const top = [k * SPAN, head], a = add(top, unit(sub(inner, top)), 150), b = add(top, unit(sub(outer, top)), 150); return range(13, (i) => { const v = i / 12; return [0, 1].map((j) => (1 - v) ** 2 * a[j] + 2 * v * (1 - v) * top[j] + v * v * b[j]); }); }
