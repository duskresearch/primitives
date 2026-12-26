// A small loom with a rigid heddle, in space. x runs across the warp, y away from the reader, z up. The cloth ends at y = 0.
import { clamp, hash, lerp, mod, part, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R, bend, cut, long, needle, on, yarn, yarns } from "./parts.mjs";

export const N = 17, P = 20, ROW = 15, W = (N - 1) * P, BAR = 150, BACK = 400, FRONT = -96, BEAM = 17, H = 50; // H: how far the bar goes up or down
const SWAP = 0.78, sub = (a, b) => [a[0] - b[0], a[1] - b[1]]; // SWAP: when the shuttle has left the picture and the needle comes in
const TRACK = 92, HALF = 84, SLOT = 66, LEAN = R * 0.95, X0 = -28, X1 = W + 28, hole = (i) => i % 2 === 0;

/** Weaving as one number: whole rows, then a part of a row (bar moves, shuttle crosses, bar comes forward, cloth winds on). */
export function weave(w) {
  const k = Math.floor(w + 1e-6), f = w - k, dir = k % 2 ? -1 : 1;
  return { k, dir, lift: dir * (phase(f, 0, 0.2) - phase(f, 0.6, 0.68)), pass: phase(f, 0.24, 0.58), press: phase(f, 0.68, 0.82) - phase(f, 0.86, 1), beaten: phase(f, 0.68, 0.82), wind: phase(f, 0.88, 1) };
}
const barAt = (m) => lerp(BAR, ROW + R + 1, m.press); // where the front of the bar is
/** On an upright phone the loom is seen from higher up and more from the front, so it stands as tall as the screen. */
export const stand = (s, env) => (env?.tall ? { ...s, yaw: s.yaw * lerp(0.65, 1, smooth(part(Math.abs(s.yaw), 30, 60))), pitch: s.pitch + 18 * smooth(part(s.pitch, 12, 24)) * (1 - smooth(part(s.pitch, 45, 90))) } : s);
export const camera = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
export const grip = (s, m) => camera(s).p([X0 + 6, barAt(m), m.lift * H + HALF + 9]);

// How high a thread stands at y: the hole carries it, the pull on both ends keeps the rest straight.
const sheet = (i, y, m) => { const b = barAt(m) + 4; return hole(i) ? m.lift * H * (y < b ? clamp(y / b) : clamp((BACK - y) / (BACK - b))) : 0; };
// The cloth runs flat, then around the front beam. d is the length of cloth since y = 0, n how far off its surface.
const lay = (x, d, n) => { if (d < -FRONT) return [x, -d, n]; const a = (d + FRONT) / (BEAM + R), r = BEAM + R + n; return [x, FRONT - r * Math.sin(a), r * Math.cos(a) - BEAM - R]; };

export function loom(g, look, s, m, env) {
  const q = R / g.px, most = lerp(12, 8, clamp((Math.abs(s.yaw) - 40) / 40)); if (q > most && q < 18) g.px = R / most; // saves a third of the points where the difference can't be seen
  const w = camera(s, g), { p: P3, eye } = w, wood = look.wood, left = s.yaw >= 0, order = range(N, (i) => (left ? N - 1 - i : i)), color = (i) => (hole(i) ? look.madder : look.wool);
  const free = s.cut > 0.001, fall = 440 * s.cut * s.cut, p = ([x, y, z]) => P3([x, y, z - fall]), b = barAt(m), up = m.lift >= 0 ? 1 : -1; // cut the threads on both sides of the bar and the rest of the loom sinks away from it
  const tilt = Math.atan(eye[2] / Math.max(1e-3, -eye[1])), low = (s.pitch * Math.PI) / 180; // tilt: the beams hide what goes around behind them
  // ---- the frame: two rails and two round beams
  const rail = (x) => { const v = space(g, { yaw: s.yaw, pitch: s.pitch }); v.box({ at: [x - 9, FRONT - 40, -44 - fall], size: [18, BACK - FRONT + 80, 28], center: false, color: wood }); v.done(); g.line(range(5, (i) => range(30, (k) => { const y = lerp(FRONT - 38, BACK + 38, k / 29); return p([x - 7 + i * 3.4 + 0.8 * Math.sin(y / 60 + i * 2), y, -16]); })), { stroke: shade(wood, -0.4), width: 0.8, alpha: 0.4 });
    const e = x + (left ? -9 : 9), knot = x < 0 ? 236 : 96, away = part(Math.abs(s.yaw), 8, 30); if (away > 0) g.line([...range(7, (i) => range(90, (k) => { const y = lerp(FRONT - 40, BACK + 40, k / 89), z = -41 + i * 3.7; return p([e, y, clamp(z + (i < 3 ? -1 : 1) * (4.6 - Math.abs(i - 2.5)) * 0.9 * Math.exp(-(((y - knot) / 15) ** 2)) + 0.7 * Math.sin(y / 47 + i * 1.3), -43.4, -16.6)]); })), ...[1, 2.1, 3.2].map((r) => range(17, (k) => p([e, knot + 2.1 * r * Math.cos((k / 8) * Math.PI), -31.6 + r * Math.sin((k / 8) * Math.PI)])))], { stroke: shade(wood, -0.5), width: 0.9, alpha: 0.42 * away }); }; // the grain runs around a knot
  const beam = (y) => space(g, { yaw: s.yaw, pitch: s.pitch }).cylinder({ at: [X0 - 24, y, -BEAM - R - fall], r: BEAM, h: W + 104, axis: "x", color: shade(wood, 0.14), n: 40 }).done();
  w.shadow([W / 2, (BACK + FRONT) / 2, -96 - fall], 330, 330, 0.3 * smooth(part(s.pitch, 4, 22))).done(); rail(left ? X1 + 26 : X0 - 26); beam(BACK);
  // ---- threads behind the bar
  const face = (e, c) => g.with({ at: e, scale: [Math.max(0.12, Math.cos((s.yaw * Math.PI) / 180)), Math.max(0.12, Math.cos(low))] }, () => cut(g, look, [0, 0], R * 0.98, c)), piece = (i, y0, y1) => [y0, y1].map((y) => P3([i * P, y, sheet(i, y, m)])), STUB = 32;
  const lip = (x) => { const r = BEAM + 2 * R; return p([x, BACK + r * Math.sin(tilt), r * Math.cos(tilt) - BEAM - R]); }, l0 = lip(-1e5), l1 = lip(1e5), near = P3([0, -1e5, 0]);
  g.with({ clip: [l0, l1, [l1[0] + near[0], l1[1] + near[1]], [l0[0] + near[0], l0[1] + near[1]]] }, () => { for (const side of [-up, up]) for (const i of order) if ((hole(i) ? up : -up) === side) {
    const arc = range(9, (k) => { const a = (tilt * k) / 6, r = BEAM + R; return [i * P, BACK + r * Math.sin(a), r * Math.cos(a) - BEAM - R]; }), y = b + 4 + (free ? STUB : 0);
    yarn(g, look, [[i * P, y, sheet(i, y, m)], ...arc].map(p), { color: color(i), start: 40 + i * 7, fuzz: 0 });
  } });
  const mouth = b + 4 - 6 * smooth(part(Math.abs(s.yaw), 45, 80)); // where the front half of a thread starts: inside the hole, or at its mouth when the bar is seen from the side
  if (free) for (const i of order) yarn(g, look, piece(i, b + 4 + STUB, b + 4), { color: color(i), start: i * 7, fuzz: 0 });
  bar(g, look, s, b, m.lift * H);
  for (const i of order) if (hole(i)) g.with({ clip: CUTS[i].map(([a, c]) => P3([a, b, m.lift * H + c])) }, () => g.circle(P3([i * P, b + 4, m.lift * H]), R * 1.06, { fill: shade(color(i), -0.2) })); // the thread bends inside the hole and fills it
  rail(left ? X0 - 26 : X1 + 26);
  if (free) for (const i of order) { const q = piece(i, mouth, b - STUB); yarn(g, look, q, { color: color(i), start: i * 7, fuzz: 0 }); if (s.pitch < 60) face(q[1], color(i)); }
  if (s.cut > 0.999) return w;
  beam(FRONT);
  // ---- threads in front of the bar, the cloth, and the blue yarn
  const wind = m.wind * ROW, /* edge: the length of cloth in sight before it turns away under the beam. Blue rows run on past it, hidden by the ones in front. */ seen = (d) => { const a = p(lay(0, d, 0)), c = p(lay(W, d, 0)), v = env.view; return Math.max(a[0], c[0]) > v[0] - 20 && Math.min(a[0], c[0]) < v[2] + 20 && Math.max(a[1], c[1]) > v[1] - 20 && Math.min(a[1], c[1]) < v[3] + 20; }, edge = (BEAM + R) * (Math.PI - tilt) - FRONT, all = 1 + Math.floor((edge + 20 - wind) / ROW), rows = Math.max(1, range(all).filter((j) => seen(j * ROW + wind)).length), type = (j) => (mod(j, 2) ? -1 : 1), sign = (i, j) => (hole(i) ? 1 : -1) * type(j), around = (d) => { if (d < -FRONT) return 0; const [, y, z] = lay(0, d, 0); return eye[1] * (y - FRONT) + eye[2] * z; }, at = (x, d, n, z) => [...p(lay(x, d, n)), z + around(d)]; // rows on the beam lie nearer or farther than the flat cloth
  // each thread in two parts: the open part, and the part in the cloth. The open parts lie in two layers with the shuttle between them.
  const JOIN = ROW + 9, tool = s.needle > SWAP ? 1 : 0, tied = tool ? 1 : m.beaten;
  // How deep a thread lies, y in front of the cloth. In the open it goes by the bar, so the two layers trade places as they pass each other. At the last row it goes by the weave.
  const own = (i) => sign(i, m.k) * LEAN, air = (i) => lerp((hole(i) ? LEAN : -LEAN) * clamp(m.lift * 1.6, -1, 1), own(i), smooth(part(s.needle, 0.5, SWAP))), held = (i) => lerp(air(i), own(i), tied), lean = (i, y) => lerp(held(i), air(i), smooth(clamp((y - ROW + wind) / ROW)));
  const top = free ? b - STUB : mouth, skip = free ? Math.hypot(...sub(...piece(0, mouth, top))) : 0, open = order.map((i) => { const q = []; for (let y = top; y > JOIN; y -= 9) q.push([...p([i * P, y, sheet(i, y, m) + lean(i, y) * Math.max(0, 1 - y / 40)]), lean(i, y)]); q.push([...p([i * P, JOIN - 2, sheet(i, JOIN, m) + lean(i, JOIN) * (1 - JOIN / 40)]), lean(i, JOIN)]); return { pts: q, color: color(i), start: i * 7 + skip, fuzz: 0, over: own(i) > 0 }; }), lap = Math.hypot(...sub(p([0, JOIN + 1, 0]), p([0, JOIN - 2, 0])));
  /* flat: seen from low down, a thread that climbs over a row points straight at the eye, so its climb is drawn shallower */ const flat = clamp(0.8 * Math.tan(low), 0.4, 1), down = near.map((v) => v / Math.hypot(...near)), same = (n) => ({ color: open[n].color, start: open[n].start + (tool ? 0 : long(open[n].pts) - lap), fuzz: 0 }), warps = order.map((i, n) => {
    const q = tool ? open[n].pts.slice(0, -1) : [], last = m.k - 1;
    for (let k = 0; k < 3; k++) { const y = JOIN + 1 - (k * (JOIN + 1 - ROW + wind)) / 3; q.push([...p([i * P, y, sheet(i, y, m) + lean(i, y) * (1 - y / 40) * lerp(1, flat, k / 3)]), lean(i, y)]); }
    for (let j = 0; j < rows; j++) for (let k = 0; k < 6; k++) { const d = (j - 1 + k / 6) * ROW + wind, z = lerp(j ? sign(i, last - j + 1) * LEAN : held(i), sign(i, last - j) * LEAN, smooth(k / 6)), f = z * flat, h = d < 0 ? lerp(f, sheet(i, -d, m) + f * (1 + d / 40), clamp(-d / ROW)) : 0; const e = d < 0 ? [...p([i * P, -d, h]), z] : at(i * P, d, f, z), l = q.at(-1); if (d > 4 - FRONT && (e[0] - l[0]) * down[0] + (e[1] - l[1]) * down[1] < 0.4) return { pts: q, ...same(n) }; q.push(e); } // it has turned away under the beam
    return { pts: q, ...same(n) };
  });
  const old = [], across = (j, y, fell) => { const L = type(j) > 0, q = []; for (let k = 0; k <= (N - 1) * 5; k++) { const u = L ? k : (N - 1) * 5 - k, i = Math.floor(u / 5), z = -lerp(sign(i, j), sign(Math.min(N - 1, i + 1), j), smooth(u / 5 - i)) * LEAN; q.push([u * 4, y, z, z * fell]); } return q; };
  const turn = (d0, d1, L) => range(6, (k) => { const a = -Math.PI / 2 + (Math.PI * (k + 0.5)) / 6; return [(L ? -1 : W + 1) + (L ? -1 : 1) * (3 + 11 * Math.cos(a)), lerp(d0, d1, (1 + Math.sin(a)) / 2)]; });
  for (const [x, e] of turn(rows * ROW + wind, (rows - 1) * ROW + wind, type(m.k - rows - 1) < 0)) old.push(at(x, e, 0, 0));
  for (let j = rows; j >= 1; j--) { const d = (j - 1) * ROW + wind; for (const [x, , z] of across(m.k - j, 0, 1)) old.push(at(x, d, z, z)); if (j > 1) for (const [x, e] of turn(d, d - ROW, type(m.k - j) < 0)) old.push(at(x, e, 0, 0)); }
  const L = m.dir > 0, go = tool ? lerp(0, 0.51, (s.needle - SWAP) / (1 - SWAP)) : m.pass, y1 = tool ? ROW : Math.min(TRACK, b - R - 1), deep = Math.min(0, sheet(0, y1, m)), rest = deep + 2 * R, bx = [0, lerp(TRACK, 40, tied * (1 - m.wind))]; // bx[1]: how far back the shuttle is
  const x = lerp(L ? X0 - 92 : X1 + 92, L ? X1 + 92 : X0 - 92, go), pick = [];
  bx[0] = x;
  const aside = !tool && (L ? x <= 0 : x >= W); // the shuttle has not gone in yet, so its yarn is still part of the cloth
  if (aside) { const e = L ? -2 : W + 2; pick.push(...bend([[e, 3 - wind, 0], [lerp(e, x, 0.3), 26, 2], [lerp(e, x, 0.75), bx[1] - 6, rest], [x, bx[1], rest]], 8).map((q) => [...p(q), 0])); }
  else if (tool && x <= 0) pick.push(...bend([[-2, 3, 0], [x * 0.5 - 6, 3, 0], [x - 18, 6, 0], [x, ROW, 0]], 8).map((q) => [...p(q), 0])); // the needle on its way in from the left
  else if (go > 0) {
    const home = L ? 0 : W, off = Math.abs(x - home) * (L ? Math.sign(x) : Math.sign(W - x));
    for (const [xx, e] of turn(wind, wind - lerp(ROW, 22, 1 - tied), L)) pick.push([...p([xx, -e, 0]), 0]);
    for (const [xx, , z] of across(m.k, 0, 1)) { const o = Math.abs(xx - home); if (o > off) break; const near = lerp(22, y1, smooth(o / 90)), y = lerp(near, Math.min(near, ROW), tied) - wind; pick.push([...p([xx, y, lerp(rest, 0, clamp(tied + 1 - y / 60)) * (1 - tied) + z * tied]), tied > 0.5 ? z * (tool ? 0.01 : lerp(0.01, 1, part(tied, 0.5, 1))) : 0]); }
    if (off > W && !tool) { const e = L ? W : 0, y0 = lerp(y1, ROW, tied) - wind; pick.push(...[0.25, 0.6, 1].map((u) => [...p([lerp(e, x, u), lerp(y0, bx[1], smooth(u)), lerp(rest, 6 * u, tied)]), 0])); } else if (off > 0 && pick.length) pick.push([...p([x, y1, tool ? 0 : rest]), 0]);
  }
  const woven = tied > 0.5 || aside, blue = pick.length > 1 ? pick : null, body = woven && blue ? [...old, ...blue] : old, end = blue && (woven ? body : blue);
  const tip = () => { if (tool) { const h = on(end, long(end) - 0.5); needle(g, look, h.p, h.dir, { size: 1.1 }); } else shuttle(g, look, s, [...bx, deep + R + 1 - fall], L); };
  if (!tool) for (const t of open) if (!t.over) yarn(g, look, t.pts, t);
  if (woven) yarns(g, look, [...warps, { pts: body, fuzz: 0 }], { between: tool ? [{ z: 0.06, draw: tip }] : [] }); else yarns(g, look, [...warps, { pts: old, fuzz: 0 }]);
  if (!woven && blue) yarn(g, look, blue, { fuzz: 0, shadow: 5, start: long(old) });
  if (tool) return w;
  tip();
  for (const t of open) if (t.over) yarn(g, look, t.pts, t);
  return w;
}

/** The bar: flat slats in a frame. A hole in the middle of each slat, a slot between each two. */
const pill = (cx, r, h, n = 9) => [...range(n + 1, (k) => { const t = Math.PI + (Math.PI * k) / n; return [cx + r * Math.cos(t), h - r - r * Math.sin(t)]; }), ...range(n + 1, (k) => { const t = (Math.PI * k) / n; return [cx + r * Math.cos(t), -h + r - r * Math.sin(t)]; })];
const RIM = ((r) => [[X0 + r, HALF], [X1 - r, HALF], [X1, HALF - r], [X1, r - HALF], [X1 - r, -HALF], [X0 + r, -HALF], [X0, r - HALF], [X0, HALF - r]])(5), CUTS = range(N, (i) => pill(i * P, 7.4, hole(i) ? 7.4 : SLOT));
const GRAIN = [...range(N, (i) => i).filter(hole).flatMap((i) => [-9.6, -4.5, 3, 8.8].flatMap((o, j) => [-1, 1].map((e) => { const q = hash(i * 9 + j, 4); return range(9, (k) => [i * P + o + 0.5 * Math.sin(k * 0.9 + q * 6), e * lerp(11 + q * 8, SLOT + 2, k / 8)]); }))), ...[-1, 1].flatMap((e) => [3, 7, 12].map((o) => range(40, (k) => [lerp(X0 + 6, X1 - 6, k / 39), e * (HALF - o + 0.7 * Math.sin(k * 0.45 + o))])))];
function bar(g, look, s, y, z) {
  const w = space(g, { yaw: s.yaw, pitch: s.pitch }), c = mix(look.wood, look.linen, 0.3), T = 9, at = (r, d) => r.map(([a, b]) => w.p([a, y + d, z + b])), pen = { stroke: look.edge, width: 1.2 };
  RIM.forEach((q, i) => { const e = RIM[(i + 1) % RIM.length], n = [e[1] - q[1], 0, q[0] - e[0]].map((v) => -v), l = Math.hypot(...n); if (w.faces(n)) g.poly([...at([q, e], 0), ...at([e, q], T)], { fill: n[2] / l > 0.5 ? shade(c, 0.34) : shade(c, -0.24), ...pen }); });
  for (const h of CUTS) { const f = at(h, 0); g.with({ clip: f }, () => g.poly([f, at(h, T)], { fill: shade(c, -0.36), rule: "evenodd" }).line([...at(h, T), at(h, T)[0]], { stroke: look.edge, width: 0.9 })); }
  const face = [RIM, ...CUTS].map((r) => at(r, 0)), a = w.p([X0, y, z + HALF]), b = w.p([X1, y, z - HALF]);
  g.poly(face, { fill: g.linear(a, b, [[0, shade(c, 0.14)], [0.5, c], [1, shade(c, -0.1)]]), rule: "evenodd" });
  g.line(GRAIN.map((l) => at(l, 0)), { stroke: shade(look.wood, -0.3), width: 0.8, alpha: 0.36 }).poly(face, pen);
  g.line(CUTS.filter((_, i) => hole(i)).map((h) => { const q = at(h.map(([u, v]) => [u, v * 1.26]).map(([u, v], k) => [Math.round((u) / (2 * P)) * 2 * P + (u - Math.round(u / (2 * P)) * 2 * P) * 1.26, v]), 0); return [...q, q[0]]; }), { stroke: shade(c, 0.6), width: 1.2, alpha: 0.75 });
}
/** A boat shuttle: a pointed piece of wood that carries the yarn. */
function shuttle(g, look, s, [x, y, z], right) {
  const w = space(g, { yaw: s.yaw, pitch: s.pitch }), c = shade(look.wood, -0.12), L = 74, side = (m) => range(17, (k) => { const u = (k / 8 - 1) * m; return [u * L, m * 14 * (1 - Math.abs(u) ** 2.4) ** 0.8]; });
  w.extrude({ at: [x, y, z], shape: [...side(1), ...side(-1).slice(1, -1)].map(([a, b]) => [a, -b]), h: 13, color: c, smooth: true, width: 1.2 });
  w.decal([x, y, z + 13], [1, 0, 0], [0, -1, 0], () => {
    g.rect(-40, -8, 80, 16, { r: 8, fill: shade(c, -0.5), stroke: look.edge, width: 1 });
    g.line(range(13, (k) => [[-31 + k * 5 - 1.6, -5.8], [-31 + k * 5 + 1.6, 5.8]]), { stroke: mix(look.edge, look.yarn, 0.4), thick: 5.6, cap: "round" }).line(range(13, (k) => [[-31 + k * 5 - 1.6, -5.4], [-31 + k * 5 + 1.6, 5.4]]), { stroke: look.yarn, thick: 4.2, cap: "round" }).line(range(13, (k) => [[-32 + k * 5 - 1, -4], [-32 + k * 5, 0]]), { stroke: shade(look.yarn, 0.5), thick: 1.1, alpha: 0.7 });
    g.line([-1, 1].map((m) => range(9, (k) => [m * lerp(44, 68, k / 8), (k % 2 ? 0.4 : -0.4) - 1])), { stroke: shade(c, -0.4), width: 0.8, alpha: 0.6 });
  }, { layer: 1 });
  w.done();
}
