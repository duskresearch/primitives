// Objects shared by the Spaceflight drawings.
//   1. Placing a craft      craft, frame (mounts one part on another), onPage, clock
//   2. The rocket           rocket = booster + upper + ship + tower. Each also stands alone. capsule, engine, cutaway
//                           gantry, the tower it leaves from
//   3. Fire and smoke       plume, smoke, reentry
//   4. In orbit             station, astronaut, probe
//   5. Coming down          parachute
//   6. The sky              stars, earth, sun
//   7. Paths                orbit, fly, trail, speed, lap
// One unit is 10 centimeters, so everything built to scale fits together: the rocket is 535 units tall and 68 wide, the ship 58 wide, the station 460,
// a person 18 (astronaut with s: 0.18). Planets are never to scale with ships. Solids stand in a space `w`, nose up along z, with z 0 at their lowest point.
import { P, TAU, add, clamp, dist, hash, lerp, part, perp, polar, rad, range, ring, smooth, spread, sub, through, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, mid3, space, turned, unit3 } from "../../engine/solid.mjs";
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---- 1. Placing a craft
/** Stand a solid craft anywhere on the page, pointing anywhere, always lit from the upper left. rot is where the nose points: 0 up the page, 90 right.
 *  craft(g, { at: [x, y], rot: 90, scale: 0.5, yaw: 20, pitch: 14 }, (w) => ship(w, look, {})). pitch below 0 looks up at the engines. */
export function craft(g, { at = [0, 0], rot = 0, scale = 1, yaw = 0, pitch = 14, light = [-0.6, -0.5, 0.8] }, draw) {
  const a = rad(rot), c = Math.cos(a), s = Math.sin(a);
  return g.with({ at, rot: a, scale }, () => { const w = space(g, { yaw, pitch, light: [light[0] * c - light[2] * s, light[1], light[0] * s + light[2] * c] }); draw(w); w.done(); });
}
/** A turned copy of a space, so any part can be mounted on any other: ship(frame(w, { at: [230, 0, 0], turn: [["y", -90]] }), look, {}) docks a ship nose first. turn is as in the solids kit. */
export function frame(w, { at = [0, 0, 0], turn = [] }) {
  const back = [...turn].reverse().map(([a, d]) => [a, -d]), R = (v) => turned(v, turn), T = (q) => add3(R([q[0], q[1], q[2] ?? 0]), at), f = { ...w }, end = (r) => (r, f);
  Object.assign(f, { p: (q) => w.p(T(q)), depth: (q) => w.depth(T(q)), eye: turned(w.eye, back), light: turned(w.light, back), faces: (n) => w.faces(R(n)), tone: (n, ...o) => w.tone(R(n), ...o) });
  for (const k of ["extrude", "box", "cylinder", "gear", "lathe", "cone"]) f[k] = (o) => end(w[k]({ ...o, at: T(o.at ?? [0, 0, 0]), turn: [...(o.turn ?? []), ...turn] }));
  f.sphere = (o) => end(w.sphere({ ...o, at: T(o.at ?? [0, 0, 0]) })); f.tube = (o) => end(w.tube({ ...o, points: o.points.map(T) })); f.face = (pts, o = {}) => end(w.face(pts.map(T), { ...o, normal: o.normal && R(o.normal) }));
  f.line = (pts, o) => end(w.line(Array.isArray(pts[0][0]) ? pts.map((l) => l.map(T)) : pts.map(T), o)); f.dot = (q, ...o) => end(w.dot(T(q), ...o)); f.paint = (q, d, o) => end(w.paint(T(q), d, o)); f.decal = (q, u, v, d, o) => end(w.decal(T(q), R(u), R(v), d, o)); f.label = (t, q, o = {}) => end(w.label(t, T(q), { ...o, to: o.to && T(o.to) }));
  return f;
}
/** The page point of a point on a craft: onPage({ at, rot, scale, yaw, pitch }, [x, y, z]). For handles, plumes and labels. */
export function onPage({ at = [0, 0], rot = 0, scale = 1, yaw = 0, pitch = 14 }, [x, y, z]) {
  const a = rad(yaw), b = rad(pitch), u = x * Math.cos(a) - y * Math.sin(a), v = -((x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b) + z * Math.cos(b)), c = Math.cos(rad(rot)), s = Math.sin(rad(rot));
  return [at[0] + scale * (u * c - v * s), at[1] + scale * (u * s + v * c)];
}
/** A point around a planet by clock angle: degrees clockwise from straight up. */
export const clock = (deg, r, c = [0, 0]) => [c[0] + r * Math.sin(rad(deg)), c[1] - r * Math.cos(rad(deg))];

// How many sides a round body needs at its size on the screen.
const sides = (w, r) => 4 * Math.round(clamp(9 * Math.sqrt(r / w.g.px), 24, 72) / 4);
// The visible part of a hoop around a round body, as one line from side to side. pt(degrees) gives a 3D point, nz tips the surface normal up.
const hoop = (w, pt, nz = 0, n = 72) => { const on = range(n, (i) => { const a = rad((i / n) * 360); return w.faces([Math.cos(a), Math.sin(a), nz]); }), s = on.findIndex((v, i) => v && !on[(i + n - 1) % n]); if (s < 0) return on[0] ? range(n + 1, (i) => w.p(pt((i / n) * 360))) : []; const out = []; for (let i = s; on[i % n] && i < s + n; i++) out.push(w.p(pt((i / n) * 360))); return out; };
// A painted patch wrapped around a round body from angle a0 to a1 (degrees; -90 faces you) and z0 to z1. r may be [bottom, top]. fade 0-1 makes it soot, thinning out toward the top.
function patch(w, r, z0, z1, a0, a1, color, { at = [0, 0, 0], lift = 0.5, edge, width = 0.8, gloss = 0, base = 0, fade } = {}) {
  const [r0, r1] = Array.isArray(r) ? r : [r, r], n = Math.max(1, Math.ceil((Math.abs(a1 - a0) / 360) * sides(w, r0))), l = Math.hypot(z1 - z0, r1 - r0), pt = (a, z, q) => add3(at, [q * Math.cos(rad(a)), q * Math.sin(rad(a)), z]);
  const cells = range(n, (i) => { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), m = (a + b) / 2, k = [((z1 - z0) / l) * Math.cos(rad(m)), ((z1 - z0) / l) * Math.sin(rad(m)), (r0 - r1) / l]; return { on: w.faces(k), c: w.tone(k, color, gloss), q: [pt(a, z0, r0 + 0.15), pt(b, z0, r0 + 0.15), pt(b, z1, r1 + 0.15), pt(a, z1, r1 + 0.15)].map(w.p) }; }).filter((c) => c.on);
  if (!cells.length) return w;
  return w.paint(add3(at, [0, 0, base || (z0 + z1) / 2]), () => { const { g } = w; for (const c of cells) if (fade) g.poly(c.q, { fill: g.linear(P(c.q[0], c.q[1], 0.5), P(c.q[2], c.q[3], 0.5), [[0, alpha(color, fade)], [0.45, alpha(color, fade * 0.72)], [1, alpha(color, 0)]]) }); else g.poly(c.q, { fill: c.c, stroke: c.c, width: 0.6 }); if (edge) g.line([[...cells.map((c) => c.q[0]), cells.at(-1).q[1]], [...cells.map((c) => c.q[3]), cells.at(-1).q[2]], [cells[0].q[0], cells[0].q[3]], [cells.at(-1).q[1], cells.at(-1).q[2]]], { stroke: edge, width }); }, { nudge: -lift });
}
// A small flat shape lying on a round body: pts are [degrees along the surface, height].
const decalOn = (w, r, pts, at = [0, 0, 0]) => { const [a, z] = mid3(pts.map((p) => [...p, 0])), R = typeof r === "function" ? r : () => r, n = [Math.cos(rad(a)), Math.sin(rad(a)), 0]; return { on: dot3(n, w.eye) > 0.1, n, q: pts.map(([d, y]) => w.p(add3(at, [R(y) * Math.cos(rad(d)), R(y) * Math.sin(rad(d)), y]))), at: add3(at, [0, 0, z]) }; };
// A limb, strut or tube with a shaped profile from a to b. prof is [[radius, 0..1], ...].
function spar(w, a, b, prof, color, o = {}) {
  const d = add3(b, a, -1), L = Math.hypot(...d) || 1e-6, u = d.map((v) => v / L);
  return w.lathe({ at: a, turn: [["y", (Math.acos(clamp(u[2], -1, 1)) * 180) / Math.PI], ["z", (Math.atan2(u[1], u[0]) * 180) / Math.PI]], profile: o.band ? prof.map(([r, t]) => [r, t * L]) : [[0.01, prof[0][1] * L], ...prof.map(([r, t]) => [r, t * L]), [0.01, prof.at(-1)[1] * L]], color, n: 26, depth: w.depth(mid3([a, b])), ...o });
}

// ---- 2. The rocket, from the bottom up
export const BODY = 34;
/** Where each piece stands in the whole rocket, as z of its lowest point. */
export const STACK = { booster: 0, upper: 246, ship: 374, tower: 455, top: 535 };
/** The bell of an engine, as a list of [inner radius, height above the mouth], mouth first. s: 1 is one booster engine: 13 wide at the mouth, 40 tall. */
export const BELL = (() => { const throat = 3.6, mouth = 13, L = 26, out = range(15, (i) => { const u = 1 - i / 14; return [throat + (mouth - throat) * (1.62 * u - 0.62 * u * u), 26 - L * u]; }); return [...out, ...range(6, (i) => { const a = ((i + 1) / 6) * (Math.PI / 2); return [throat + (7.6 - throat) * (1 - Math.cos(a)), 26 + 5 * Math.sin(a)]; }), [7.6, 40]]; })();
/** A rocket engine, bell down. o: { at, s, burn 0-1 (its inside glows), pipes 0-1, head (false for the bell alone), color, layer } */
export function engine(w, look, { at = [0, 0, 0], s = 1, burn = 0, pipes = 0, head = true, color = look.foil, layer } = {}) {
  const { g } = w, metal = mix(color, look.flame, 0.22), hot = mix(shade(metal, -0.5), look.fire, clamp(burn * 1.2)), wall = (head ? BELL : [...BELL.slice(0, 13), [-0.3, BELL[12][1]]]).map(([r, z]) => [(r + 0.7) * s, z * s]);
  w.lathe({ at, profile: wall, color: metal, inside: hot, open: true, n: 40, gloss: 0.5, creases: head ? [14] : [], layer });
  // cooling pipes run the length of the bell
  if (g.px < 0.9 * s) w.paint(add3(at, [0, 0, 20 * s]), () => { const L = range(48, (i) => (i / 48) * TAU).filter((a) => w.faces([Math.cos(a), Math.sin(a), -0.25])).map((a) => range(13, (i) => w.p(add3(at, [wall[i][0] * Math.cos(a), wall[i][0] * Math.sin(a), wall[i][1]])))); g.line(L, { stroke: shade(metal, -0.55), width: 0.7, alpha: 0.6 }); for (const i of [1, 5, 10]) g.line(range(49, (k) => { const a = (k / 48) * TAU; return w.faces([Math.cos(a), Math.sin(a), -0.25]) ? w.p(add3(at, [(wall[i][0] + 0.5 * s) * Math.cos(a), (wall[i][0] + 0.5 * s) * Math.sin(a), wall[i][1]])) : null; }).filter(Boolean), { stroke: shade(metal, 0.4), thick: 0.9 * s, alpha: 0.75 }); }, { nudge: -0.6, layer });
  if (head) w.cylinder({ at: add3(at, [0, 0, 40 * s]), r: 9.6 * s, h: 3 * s, color: look.steel, n: 36, layer });
  if (pipes > 0) { // a pump on each side, fuel at the left, oxygen at the right
    for (const [k, c] of [[-1, look.foil], [1, look.air]]) { const x = k * 14 * s, q = (a, b, z) => add3(at, [a, b, z * s]); w.cylinder({ at: q(x, 0, 27), r: 4.6 * s, h: 13 * s, color: look.steel, n: 28, layer, lines: 3 }).cylinder({ at: q(x, 0, 40), r: 2.6 * s, h: 16 * s, color: c, n: 24, layer }); w.tube({ points: through([q(x, 0, 27), q(x, 0, 23), q(x * 0.8, -3 * s, 20.5), q(x * 0.5, -5 * s, 23), q(x * 0.3, -5 * s, 33)], 5), r: 1.5 * s, color: c, layer }); }
  }
  return w;
}
const FIVE = (r) => [[0, 0], ...range(4, (i) => polar(r, rad(45 + i * 90)))];
/** The first stage: five engines, one long tank, four folded legs and four steel grid fins.
 *  o: { at, burn 0-1, legs 0-1 (0 folded, 1 standing on them), fins 0-1 (unfolded), soot 0-1 (after coming home), layer } With legs down it stands 26 lower than its engines' mouths. */
export function booster(w, look, { at = [0, 0, 0], burn = 0, legs = 0, fins = 0, soot = 0, layer } = {}) {
  const { g } = w, q = (x, y, z) => add3(at, [x, y, z]), hull = look.hull, base = at[2] + 160, on = (r, z0, z1, a0, a1, c, o = {}) => patch(w, r, z0, z1, a0, a1, c, { at, base: 160, lift: 0.5, ...o });
  for (const [x, y] of FIVE(21)) engine(w, look, { at: q(x, y, 0), s: 0.9, burn, head: false, layer });
  w.lathe({ at, profile: [[37, 18], [36.6, 34], [BODY, 60], [BODY, 262]], color: hull, n: sides(w, 34), gloss: 0.12, creases: [1, 2], depth: w.depth([at[0], at[1], base]), layer });
  w.lathe({ at, profile: [[BODY, 262], [BODY, 300]], color: look.char, n: sides(w, 34), open: true, gloss: 0.3, depth: w.depth([at[0], at[1], at[2] + 281]), layer });
  w.cylinder({ at: q(0, 0, 17), r: 37, h: 1, color: shade(look.steel, -0.3 + 0.2 * burn), n: sides(w, 34), depth: w.depth([at[0], at[1], base]) + 0.4, layer }); on([37, 36.6], 18, 34, 0, 360, look.char); on([36.6, BODY], 34, 60, 0, 360, look.char);
  if (soot > 0) for (let i = 0; i < 40; i++) on(BODY, 60, 60 + soot * 200 * (0.45 + 0.55 * hash(i, 5)), i * 9, i * 9 + 9, shade(look.char, -0.4), { lift: 0.55, fade: 0.8 * soot });
  for (const a of [-135, 45]) on(BODY, 206, 262, a, a + 90, look.char, { lift: 0.7 });
  w.paint(q(0, 0, 160), () => { for (const z of [60, 104, 156, 206]) g.line(hoop(w, (a) => q(BODY * Math.cos(rad(a)), BODY * Math.sin(rad(a)), z)), { stroke: shade(hull, -0.5), width: 0.8, alpha: 0.7 }); }, { nudge: -1.2, layer });
  on(BODY + 0.9, 60, 262, -48, -43, shade(hull, -0.12), { edge: look.edge, width: 0.7, lift: 1.4 });
  for (let i = 0; i < 4; i++) { // legs, hinged at the skirt and swinging down and out
    const a = -90 + 45 + i * 90 + 0.01, u = [Math.cos(rad(a)), Math.sin(rad(a)), 0], v = [-u[1], u[0], 0], hinge = add3(q(0, 0, 40), u, 37), k = smooth(legs), th = lerp(0, 128, k), d = [Math.sin(rad(th)), Math.cos(rad(th))], L = 92, foot = add3(add3(hinge, u, d[0] * L), [0, 0, d[1] * L]), n = unit3(add3(u.map((x) => x * d[1]), [0, 0, -d[0]])), front = dot3(u, w.eye) > 0 || k > 0.02;
    if (!front) continue; const near = dot3(u, w.eye) > 0, dz = w.depth(q(0, 0, 160)) + (near ? -3 : 3), wd = 12;
    const f = [add3(hinge, v, -wd), add3(hinge, v, wd), add3(foot, v, 3.4), add3(foot, v, -3.4)].map((p) => add3(p, n, 1.2)); w.face(f, { color: k > 0.02 ? look.hull : shade(look.hull, -0.08), depth: dz, layer }); w.line([add3(hinge, n, 1.4), add3(foot, n, 1.4)], { stroke: shade(look.hull, -0.45), width: 0.9, depth: dz - 0.1, layer });
    if (k > 0.02) { const top = add3(q(0, 0, 118), u, BODY); w.tube({ points: [top, add3(add3(hinge, u, d[0] * L * 0.82), [0, 0, d[1] * L * 0.82])], r: 2.2, color: look.steel, layer }); w.cylinder({ at: add3(foot, [0, 0, -3]), r: 9, h: 3, color: look.char, n: 28, layer }); }
  }
  for (let i = 0; i < 4; i++) { // grid fins
    const a = -90 + i * 90 + 18, u = [Math.cos(rad(a)), Math.sin(rad(a)), 0], v = [-u[1], u[0], 0], k = smooth(fins), th = rad(90 * k), e = add3(u.map((x) => x * Math.sin(th)), [0, 0, -Math.cos(th)]), o = add3(q(0, 0, 292), u, BODY + 1.5), near = dot3(u, w.eye) > -0.05; if (!near && k < 0.05) continue;
    const S = 25, c = (x, y) => add3(add3(o, v, x), e, y); w.paint(q(0, 0, 281), () => { const p = (x, y) => w.p(c(x, y)), q4 = [p(-S / 2, 0), p(S / 2, 0), p(S / 2, S * 1.15), p(-S / 2, S * 1.15)]; g.poly(q4, { fill: alpha(look.edge, 0.55), stroke: look.edge, width: 1 }); if (Math.abs((q4[1][0] - q4[0][0]) * (q4[3][1] - q4[0][1]) - (q4[1][1] - q4[0][1]) * (q4[3][0] - q4[0][0])) > 20) g.with({ clip: q4 }, () => g.line(range(9, (j) => -S + j * S * 0.25).flatMap((j) => [[p(-S / 2, j + S * 0.1), p(S / 2, j + S * 1.1)], [p(-S / 2, j + S * 1.1), p(S / 2, j + S * 0.1)]]), { stroke: shade(look.steel, 0.1), thick: 1.1 })); g.poly(q4, { stroke: shade(look.steel, 0.25), thick: 1.8 }); }, { nudge: near ? -3 : 3, layer });
  }
  return w;
}
/** The second stage: one engine with a wide bell, for empty space. o: { at, burn 0-1, layer } The bell is the lowest 48 units and hides inside the booster until they part. */
export function upper(w, look, { at = [0, 0, 0], burn = 0, bell = true, layer } = {}) {
  const { g } = w, d = w.depth(add3(at, [0, 0, 95]));
  if (bell) { engine(w, look, { at, s: 1.12, burn, layer }); w.cylinder({ at: add3(at, [0, 0, 44]), r: 17, h: 8, color: look.char, n: 40, layer }); }
  w.lathe({ at, profile: [[8, 42], [30, 48], [BODY, 54], [BODY, 128], [26.5, 150]], color: look.hull, n: sides(w, 34), gloss: 0.12, creases: [2, 3], depth: d, layer });
  for (const a of [-90, 90]) patch(w, BODY, 54, 80, a, a + 90, look.char, { at, base: 95 });
  patch(w, [BODY, 26.5], 128, 150, 0, 360, look.steel, { at, base: 95 });
  return w.paint(add3(at, [0, 0, 95]), () => { for (const z of [80, 128]) g.line(hoop(w, (a) => add3(at, [BODY * Math.cos(rad(a)), BODY * Math.sin(rad(a)), z])), { stroke: shade(look.hull, -0.5), width: 0.8, alpha: 0.7 }); }, { nudge: -1, layer });
}
/** The capsule, the only part that comes home. Orange, 58 wide at its blunt base. o: { at, burnt 0-1 (after the fall), hatch 0-1, layer } Its curved heat shield is the lowest 5 units. */
export const CAP = [[0, 0], [10, 0.5], [20, 2.1], [27, 4.6], [29, 7], [28.2, 9.5], [12.6, 36], [10.4, 38.5], [9, 39.5]];
export function capsule(w, look, { at = [0, 0, 0], burnt = 0, layer } = {}) {
  const { g } = w, d = w.depth(add3(at, [0, 0, 18])), skin = mix(look.flame, look.char, burnt * 0.3), R = (z) => lerp(28.2, 12.6, (z - 9.5) / 26.5);
  w.lathe({ at, profile: CAP.slice(0, 6), color: mix(shade(look.steel, -0.2), look.char, 0.35 + 0.65 * burnt), n: sides(w, 34), gloss: 0.2, creases: [4], depth: d + 0.2, layer });
  w.lathe({ at, profile: CAP.slice(5), color: skin, n: sides(w, 34), gloss: 0.35, creases: [1, 2], depth: d, layer });
  w.cylinder({ at: add3(at, [0, 0, 39.5]), r: 8.6, h: 4, inner: 6, color: look.steel, n: 40, layer });
  if (burnt > 0) for (let i = 0; i < 45; i++) { const h = 26.5 * (0.5 + 0.5 * hash(i, 9)); patch(w, [28.5, lerp(28.5, 13, h / 26.5)], 9.6, 9.6 + h, i * 8, i * 8 + 8, shade(look.char, -0.4), { at, base: 18, lift: 0.3, fade: 0.9 * burnt }); }
  return w.paint(add3(at, [0, 0, 18]), () => {
    const seam = shade(look.flame, -0.5), at3 = (a, z) => add3(at, [R(z) * Math.cos(rad(a)), R(z) * Math.sin(rad(a)), z]), see = (a, k = 0) => dot3([Math.cos(rad(a)) * 0.86, Math.sin(rad(a)) * 0.86, 0.5], w.eye) > k, close = g.px < 0.3;
    g.line([hoop(w, (a) => at3(a, 14), 0.58), hoop(w, (a) => at3(a, 33), 0.58)], { stroke: seam, width: 0.8, alpha: 0.8 });
    g.line([-150, -30, 30, 90, 150].filter(see).map((a) => [w.p(at3(a, 13.5)), w.p(at3(a, 33))]), { stroke: seam, width: 0.7, alpha: 0.55 });
    if (close) for (const z of [12.8, 15.2, 34.2]) for (let a = 0; a < 360; a += z > 30 ? 10 : 5) if (see(a, 0.12)) g.circle(w.p(at3(a, z)), 0.22, { fill: seam, alpha: 0.8 });
    // the hatch, with its handle
    const round = (a, z, x, y, n, k) => range(n, (i) => { const t = (i / n) * TAU, h = z + Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** k * y; return [a + (Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** k * x * 57.3) / R(h), h]; }), h = decalOn(w, R, round(-90, 23.4, 6.4, 8, 44, 0.4), at);
    if (h.on) { g.poly(h.q, { stroke: seam, width: 1, alpha: 0.9 }); if (close) { g.poly(decalOn(w, R, round(-90, 23.4, 5.7, 7.3, 44, 0.4), at).q, { stroke: seam, width: 0.7, alpha: 0.5 }); g.poly(decalOn(w, R, round(-90, 24.6, 2.1, 2.3, 28, 0.8), at).q, { fill: look.steel, stroke: look.edge, width: 0.9 }).poly(decalOn(w, R, round(-90, 24.6, 1.4, 1.6, 28, 0.8), at).q, { fill: shade(look.sea, -0.3), stroke: look.edge, width: 0.7 }); g.line([w.p(at3(-96, 18.4)), w.p(at3(-84, 18.4))], { stroke: look.edge, thick: 1 }).line([w.p(at3(-96, 18.4)), w.p(at3(-84, 18.4))], { stroke: look.steel, thick: 0.8 }); } }
    for (const a of [-125, -55, 0, 180, 60, 120]) { const o = decalOn(w, R, round(a, 23.4, 4.1, 4.6, 36, 0.75), at); if (!o.on) continue; g.poly(o.q, { fill: look.steel, stroke: look.edge, width: 1 }); const m = P(o.q[0], o.q[18], 0.5), n = o.q.map((p) => P(m, p, 0.7)); g.poly(n, { fill: g.linear(n[25], n[7], [[0, look.char], [0.55, shade(look.sea, -0.25)], [1, look.air]]), stroke: look.edge, width: 0.8 }); if (close) for (let i = 0; i < 36; i += 3) g.circle(P(m, o.q[i], 0.86), 0.2, { fill: look.edge, alpha: 0.7 }); }
    for (const a of [-97, -83, -7, 7, 173, 187]) { const o = decalOn(w, R, range(16, (i) => [a + Math.cos((i / 16) * TAU) * 2.4, 11.2 + Math.sin((i / 16) * TAU) * 1.1]), at); if (o.on) g.poly(o.q, { fill: look.edge }); }
  }, { nudge: -0.5, layer });
}
/** The ship: capsule on a round service section with two solar wings and its own engine. The way everything travels between launch and coming home.
 *  o: { at, wings 0-1 (unfolded), burn 0-1, service (0 leaves the capsule alone), gap (how far the service section has dropped), turn (degrees, wings around the axis), burnt, layer } */
export function ship(w, look, { at = [0, 0, 0], wings = 1, burn = 0, service = 1, bell = true, gap = 0, turn = 0, burnt = 0, layer } = {}) {
  const { g } = w, S = add3(at, [0, 0, -gap]), q = (x, y, z) => add3(S, [x, y, z]);
  if (service) {
    if (bell) engine(w, look, { at: S, s: 0.62, burn, layer });
    w.lathe({ at: S, profile: [[6, 21], [22, 22], [25, 24], [25, 38], [27, 41]], color: look.hull, n: sides(w, 25), gloss: 0.15, creases: [2, 3], depth: w.depth(q(0, 0, 28)), layer });
    patch(w, 25, 24, 29, 0, 360, look.foil, { at: S, base: 28, gloss: 0.5 });
    for (let i = 0; i < 8; i++) patch(w, 25, 30.5, 37, i * 45 + 6, i * 45 + 39, look.steel, { at: S, base: 28, lift: 0.7, edge: shade(look.hull, -0.5), width: 0.7 });
    if (wings > 0.02) for (const k of [-1, 1]) { const u = [k * Math.cos(rad(turn)), k * Math.sin(rad(turn)), 0]; w.tube({ points: [add3(q(0, 0, 28), u, 24), add3(q(0, 0, 28), u, 34)], r: 1.4, color: look.steel, layer }); panel(w, look, add3(q(0, 0, 28), u, 33), u, [0, 0, 1], 84 * wings, 26, { n: 3, layer }); }
  }
  return capsule(w, look, { at: add3(at, [0, 0, 41]), burnt, layer });
}
/** One solar wing: starts at `at`, runs `long` along u, `wide` across along v, divided into n leaves of blue cells in a gold frame. */
export function panel(w, look, at, u, v, long, wide, { n = 4, layer } = {}) {
  const { g } = w, c = (x, y) => add3(add3(at, u, x * long), v, (y - 0.5) * wide), N = unit3([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]), nn = w.faces(N) ? N : N.map((x) => -x), cell = mix(look.sea, look.char, 0.45), k = dot3(nn, w.light);
  const spec = Math.max(0, dot3(nn, unit3(add3(w.light, w.eye)))) ** 14;
  return w.paint(c(0.5, 0.5), () => { const p = (x, y) => w.p(c(x, y)), full = [p(0, 0), p(1, 0), p(1, 1), p(0, 1)], fine = Math.abs(dist(p(0, 0), p(1, 0))) / g.px;
    if (fine < 48) return void g.poly(full, { fill: mix(shade(look.sea, 0.05 + 0.2 * clamp(k)), look.char, 0.25), stroke: look.edge, width: 0.8 });
    g.poly(full, { fill: shade(look.foil, lerp(-0.35, 0.1, clamp(k))), stroke: look.edge, width: 1 });
    for (let i = 0; i < n; i++) { const a = (i + 0.045) / n, b = (i + 0.955) / n; g.poly([p(a, 0.06), p(b, 0.06), p(b, 0.94), p(a, 0.94)], { fill: g.linear(p(a, 0), p(b, 1), [[0, mix(shade(cell, 0.16 + 0.2 * clamp(k)), look.air, 0.35 * spec)], [0.5, cell], [1, shade(cell, -0.2)]]) }); }
    if (fine > 60) g.line([...range(n, (i) => range(3, (j) => (i + 0.045 + ((j + 1) * 0.91) / 4) / n)).flat().map((x) => [p(x, 0.06), p(x, 0.94)]), ...[0.28, 0.5, 0.72].map((y) => [p(0, y), p(1, y)])], { stroke: mix(cell, look.air, 0.45), width: 0.7, alpha: 0.7 });
    g.line([p(0, 0.5), p(1, 0.5)], { stroke: shade(look.foil, 0.2), width: 1.2 });
  }, { layer });
}
/** The escape tower: a small rocket on a frame, there to pull the capsule clear if the big one fails. o: { at, layer } */
export function tower(w, look, { at = [0, 0, 0], layer } = {}) {
  const q = (x, y, z) => add3(at, [x, y, z]), feet = range(4, (i) => polar(9.4, rad(45 + 90 * i))), tops = range(4, (i) => polar(4.2, rad(45 + 90 * i)));
  w.line([...feet.map((f, i) => [q(...f, 0), q(...tops[i], 32)]), ...range(4, (i) => { const j = (i + 1) % 4, m = (a, b, t) => q(lerp(a[0], b[0], t), lerp(a[1], b[1], t), 32 * t); return [m(feet[i], tops[i], 0.05), m(feet[j], tops[j], 0.48), m(feet[i], tops[i], 0.95)]; })], { stroke: look.steel, thick: 1.5, depth: w.depth(q(0, 0, 16)), layer });
  return w.lathe({ at, profile: [[8, 30], [6, 36], [5.4, 40], [5.4, 66], [6.4, 67], [6.4, 70], [3, 76], [0.4, 80]], color: look.hull, n: 40, gloss: 0.2, creases: [1, 2, 3, 4, 5], layer });
}
/** The whole rocket. o: { at, burn (booster engines), burn2 (upper stage), drop: how far the booster has fallen away, drop2: how far the upper stage has, tower (0 when it is gone), wings, booster / upper (false leaves it out), plus anything booster takes } */
export function rocket(w, look, { at = [0, 0, 0], burn = 0, burn2 = 0, drop = 0, drop2 = 0, tower: tip = 1, wings = 0, booster: one = true, upper: two = true, ...o } = {}) {
  const q = (z) => add3(at, [0, 0, z]);
  if (one) booster(w, look, { ...o, at: q(-drop - drop2), burn });
  if (two) upper(w, look, { at: q(STACK.upper - drop2), burn: burn2, bell: !one || drop > 1, layer: o.layer });
  ship(w, look, { at: q(STACK.ship), wings, bell: !two || drop2 > 1, layer: o.layer });
  if (tip) tower(w, look, { at: q(STACK.tower), layer: o.layer });
  return w;
}
/** The launch tower that stands beside the rocket: a steel lattice with floors and four arms that swing clear. at is the middle of its foot; the rocket stands 92 to its right. o: { at, h, arms 0-1 (1 touching the rocket), lamps 0-1, layer } */
export function gantry(w, look, { at = [0, 0, 0], h = 560, arms = 1, lamps = 1, layer } = {}) {
  const { g } = w, r = 24, q = (x, y, z) => add3(at, [x, y, z]), c = [[-r, -r], [r, -r], [r, r], [-r, r]], n = Math.round(h / 40), L = [], F = [], dark = mix(look.steel, look.char, 0.55);
  for (const [x, y] of c) L.push([q(x, y, 0), q(x, y, h)]);
  for (let i = 0; i < n; i++) { const a = (h * i) / n, b = (h * (i + 1)) / n; c.forEach(([x, y], j) => { const [X, Y] = c[(j + 1) % 4]; F.push([q(x, y, b), q(X, Y, b)]); if (j !== 2) F.push([q(x, y, a), q((x + X) / 2, (y + Y) / 2, b)], [q(X, Y, a), q((x + X) / 2, (y + Y) / 2, b)]); }); }
  const d = w.depth(q(0, 30, h / 2)); w.line(F, { stroke: look.edge, thick: 4, depth: d + 1, layer }).line(F, { stroke: dark, thick: 2.4, depth: d + 0.9, layer }).line(L, { stroke: look.edge, thick: 6.4, depth: d + 0.8, layer }).line(L, { stroke: mix(look.steel, look.char, 0.3), thick: 4.6, depth: d + 0.7, layer });
  w.line([[q(0, 0, h), q(0, 0, h + 70)]], { stroke: look.steel, thick: 2, depth: d, layer });
  for (const [i, z] of [150, 268, 380, 452].entries()) { if (z > h - 20) continue; const a = rad(-100 * (1 - arms) ** 1.2), long = i === 3 ? 62 : 52, u = [Math.cos(a), Math.sin(a), 0], P3 = (s, k) => q(r + u[0] * s, u[1] * s, z + k), m = 5, bars = [[P3(0, 6), P3(long, 6)], [P3(0, -6), P3(long, -6)], ...range(m, (j) => [P3((long * j) / m, j % 2 ? 6 : -6), P3((long * (j + 1)) / m, j % 2 ? -6 : 6)])]; w.line(bars, { stroke: look.edge, thick: 4, layer }).line(bars, { stroke: mix(look.steel, look.char, 0.25), thick: 2.6, depth: w.depth(P3(long / 2, 0)) - 0.1, layer }); }
  if (lamps > 0) for (let i = 1; i <= n; i += 2) w.paint(q(r, -r, (h * i) / n), () => { const p = w.p(q(r, -r, (h * i) / n)); g.glow(p, 15, look.fire, 0.55 * lamps).circle(p, 2, { fill: look.fire, alpha: lamps }); }, { nudge: -40, layer });
  return w;
}

// ---- The rocket cut open, seen square from the side
/** Tanks and what is in them. Same size as rocket(), z up from at. o: { at: [x, y] on the page, scale, rot, oxygen, fuel (0-1 left in the booster), oxygen2, fuel2 (upper stage), burn, drop (booster fallen away), booster, upper, ship (false leaves one out) } */
export function cutaway(g, look, { at = [0, 0], scale = 1, rot = 0, oxygen = 1, fuel = 1, oxygen2 = 1, fuel2 = 1, burn = 0, burn2 = 0, drop = 0, booster: one = true, upper: two = true, ship: three = true, tower: tip = true } = {}) {
  const O = { at, scale, rot, pitch: 0 }, wall = 2.6, metal = shade(look.hull, -0.08);
  const dome = (r, z, h, up) => range(25, (i) => { const a = (i / 24) * Math.PI; return [r * Math.cos(a), -(z + (up ? 1 : -1) * h * Math.sin(a))]; });
  const tank = (r, z0, z1, h0, h1, level, color) => { // a tank with a rounded bottom (h0 deep) and top (h1 high)
    const shape = [...dome(r, z1, h1, true), ...dome(r, z0, h0, false).reverse()], lo = z0 - h0, hi = z1 + h1, y = lerp(lo, hi, clamp(level));
    g.poly(shape, { fill: shade(look.char, -0.45) });
    if (level > 0.002) g.with({ clip: shape }, () => { g.rect(-r - 1, -y, 2 * r + 2, y - lo + 1, { fill: g.linear([-r, 0], [r, 0], [[0, shade(color, 0.18)], [0.4, color], [1, shade(color, -0.32)]]) }); g.rect(-r, -y, 2 * r, 2.4, { fill: shade(color, 0.5), alpha: 0.85 }); });
    g.poly(shape, { stroke: look.edge, width: 1 });
  };
  const shell = (outer, inner) => { g.poly([outer, inner], { fill: metal, rule: "evenodd", stroke: look.edge, width: 1.1 }).hatch([outer, inner], { stroke: shade(look.hull, -0.65), gap: 4.5, width: 0.7, alpha: 0.75, rule: "evenodd" }); };
  const box = (r0, r1, z0, z1) => [[-r0, -z0], [r0, -z0], [r1, -z1], [-r1, -z1]];
  const feed = (x, z0, z1, c) => g.line([[x, -z0], [x, -z1]], { stroke: look.edge, thick: 5.4, cap: "butt" }).line([[x, -z0], [x, -z1]], { stroke: c, thick: 3.6, cap: "butt" });
  if (one) {
    craft(g, { ...O, at: onPage(O, [0, 0, -drop]) }, (w) => { for (const x of [-21, 21, 0]) engine(w, look, { at: [x, 0, 0], s: 0.9, burn }); });
    g.with({ at: onPage(O, [0, 0, -drop]), rot: rad(rot), scale }, () => {
      const R = BODY - wall, wide = (d) => [[-37 + d, -18], [37 - d, -18], [36.6 - d, -34], [BODY - d, -60], [BODY - d, -300], [d - BODY, -300], [d - BODY, -60], [d - 36.6, -34]]; g.poly(wide(0), { fill: alpha(shade(look.char, -0.62), 0.55) }).rect(-BODY, -300, 2 * BODY, 240, { fill: shade(look.char, -0.62) });
      tank(R, 78, 138, 14, 9, fuel, look.foil); feed(0, 44, 154, look.air); tank(R, 160, 244, 10, 11, oxygen, look.air); for (const x of [-21, 0, 21]) feed(x, 38, 56, x ? look.foil : look.air);
      shell(wide(0), wide(wall).map(([x, y]) => [x, y === -18 ? -17.9 : y === -300 ? -299.9 : y]));
      g.line([[[-R, -156], [R, -156]], [[-R, -59], [R, -59]]], { stroke: metal, thick: 2.4 });
    });
  }
  if (two) {
    if (!one || drop > 1) craft(g, { ...O, at: onPage(O, [0, 0, STACK.upper]) }, (w) => engine(w, look, { s: 1.12, burn: burn2 }));
    g.with({ at: onPage(O, [0, 0, STACK.upper]), rot: rad(rot), scale }, () => {
      const R = BODY - wall; g.poly([[-30, -48], [30, -48], [BODY, -54], [BODY, -128], [26.5, -150], [-26.5, -150], [-BODY, -128], [-BODY, -54]], { fill: shade(look.char, -0.62) });
      tank(R, 66, 80, 11, 7, fuel2, look.foil); feed(0, 46, 90, look.air); tank(R, 96, 122, 7, 12, oxygen2, look.air);
      shell([[-30, -48], [30, -48], [BODY, -54], [BODY, -128], [26.5, -150], [-26.5, -150], [-BODY, -128], [-BODY, -54]], [[-R, -55], [R, -55], [R, -127], [24.4, -147.5], [-24.4, -147.5], [-R, -127]]);
      g.line([[-R, -92.5], [R, -92.5]], { stroke: metal, thick: 2 });
    });
  }
  if (three) craft(g, O, (w) => { ship(w, look, { at: [0, 0, STACK.ship], wings: 0, bell: !two }); if (tip) tower(w, look, { at: [0, 0, STACK.tower] }); });
  return g;
}
/** One engine cut in half, for watching gas move. at is the middle of the mouth, on the page, bell down. s 1 matches engine(). Returns { inner(z): radius of the gas at height z, throat, chamber } in page units above the mouth.
 *  o: { at, s, fill (paint for the gas space), feed 0-1 (fuel and oxygen shown in the pipes) } */
export function engineCut(g, look, { at = [0, 0], s = 1, fill, feed = 1 } = {}) {
  const q = (x, z) => [at[0] + x * s, at[1] - z * s], th = (z) => 1 + 0.9 * part(z, 6, 24), right = BELL.map(([r, z]) => [r, z]), out = BELL.map(([r, z]) => [r + th(z), z]), copper = mix(look.foil, look.flame, 0.22);
  const gas = [...right.map(([r, z]) => q(r, z)), ...[...right].reverse().map(([r, z]) => q(-r, z))];
  g.poly(gas, { fill: fill ?? shade(look.char, -0.5) });
  for (const k of [-1, 1]) {
    const w = [...right.map(([r, z]) => q(k * r, z)), ...[...out].reverse().map(([r, z]) => q(k * r, z))];
    g.poly(w, { fill: g.linear(q(k * 4, 0), q(k * 14, 0), [[0, shade(copper, k < 0 ? 0.1 : -0.12)], [1, shade(copper, k < 0 ? 0.25 : -0.3)]]), stroke: look.edge, width: 1.2 }).hatch(w, { stroke: shade(copper, -0.6), gap: 1.5 * s, width: 0.7, alpha: 0.7 });
    const c = k < 0 ? look.foil : look.air, pipe = through([q(k * 5, 58), q(k * 5, 50), q(k * 5, 45)], 6); g.cord(pipe, 4.4 * s, look.steel, { light: 0.2 }); if (feed) g.line(pipe, { stroke: c, thick: 2.8 * s, cap: "butt", alpha: feed });
  }
  const top = [q(-9.6, 40), q(9.6, 40), q(9.6, 45), q(-9.6, 45)]; g.poly(top, { fill: look.steel, stroke: look.edge, width: 1.2 }).hatch(top, { stroke: shade(look.steel, -0.6), gap: 1.5 * s, width: 0.7 });
  g.line(range(7, (i) => [q((i - 3) * 2.2, 45), q((i - 3) * 2.2, 40)]), { stroke: look.edge, thick: 0.7 * s, cap: "butt" });
  const inner = (y) => { const z = y / s; for (let i = 1; i < BELL.length; i++) if (z <= BELL[i][1]) return s * lerp(BELL[i - 1][0], BELL[i][0], part(z, BELL[i - 1][1], BELL[i][1])); return s * 7.6; };
  return { inner, throat: 26 * s, chamber: [31 * s, 40 * s] };
}

// ---- 3. Fire and smoke
/** Exhaust. at is the middle of the mouth on the page, rot the way the craft's nose points (the fire goes the other way).
 *  o: { at, rot, r (mouth radius), len, vac 0-1 (0 in thick air: a tight column with bright knots. 1 in empty space: a wide, faint fan), power 0-1, t (seconds), glow } */
export function plume(g, look, { at = [0, 0], rot = 0, r = 12, len = 300, vac = 0, power = 1, t = 0, glow = 1, seed = 0 } = {}) {
  if (power < 0.01) return g; const L = len * lerp(0.5, 1, power), fl = 1 + 0.025 * Math.sin(t * 31) + 0.02 * Math.sin(t * 47 + 1);
  return g.with({ at, rot: rad(rot) }, () => {
    if (glow) { g.glow([0, r * 0.6], r * lerp(9, 6, vac) * fl, look.fire, 0.42 * glow * power); g.glow([0, L * 0.35], L * 0.55, look.flame, 0.3 * glow * power * (1 - vac * 0.6)); }
    const side = (K, u) => { const k = lerp(Math.min(K, 0.96 + K * 0.05), K, smooth(u * 5)), air = r * k * (1 + 0.55 * u ** 0.7) * Math.max(0, 1 - u ** 2.6) ** 0.6, wide = r * k * (1 + (len / r) * 0.42 * u ** 0.62), w = wobble(u * 7 - t * 11, seed + k * 10) * r * 0.2 * u * (1 - vac); return lerp(air, wide, smooth(vac)) + w; };
    const shape = (k, l) => { const us = range(33, (i) => i / 32); return [...us.map((u) => [-side(k, u), u * l]), ...[...us].reverse().map((u) => [side(k * 1.0001, u), u * l])]; }, white = mix(look.fire, "#fffaf0", 0.7);
    const fade = (c, a, l, e = 1) => g.linear([0, 0], [0, l], [[0, alpha(c, a)], [0.12, alpha(c, a * lerp(1, 0.62, vac))], [0.45, alpha(c, a * lerp(0.86, 0.22, vac) * e)], [1, alpha(c, 0)]]), p = power;
    for (const [k, l, c, a] of range(11, (i) => { const u = i / 10; return [lerp(1.8, 0.4, u ** 0.85), lerp(1.1, 0.5, u), u < 0.5 ? mix(look.flame, look.fire, u * 1.5) : mix(mix(look.flame, look.fire, 0.75), white, (u - 0.5) * 2), lerp(0.16, 0.62, u)]; })) g.poly(shape(lerp(k, 0.55 + k * 0.5, vac), L * l * fl), { fill: fade(c, a * p * lerp(1, 0.62, vac), L * l * fl), blend: "screen" });
    if (vac < 0.95) for (let i = 0; i < 6; i++) { const y = r * (1.7 + i * 2.5), a = (1 - vac) * p * 0.85 * (1 - i / 6.5); if (y > L * 0.7) break; g.poly([[-r * 0.62, y], [0, y - r * 1.05], [r * 0.62, y], [0, y + r * 1.05]], { fill: g.radial([0, y], r * 0.95, [[0, alpha(white, a)], [0.5, alpha(white, a * 0.45)], [1, alpha(white, 0)]]) }); }
    // streaks, so the eye can see it rush
    const run = range(26, (i) => { const u = (hash(i, seed + 1) + t * lerp(1.9, 1.3, vac) * (0.8 + 0.4 * hash(i, seed + 2))) % 1, x = spread(i, seed + 3) * 0.86, v = Math.min(1, u + 0.07); return { l: [[side(1, u) * x, u * L], [side(1, v) * x, v * L]], a: (1 - u) * Math.min(1, u * 8) }; });
    for (const q of run) g.line(q.l, { stroke: white, width: 1.1, alpha: q.a * p * 0.75, blend: "screen" });
  });
}
/** A heap of smoke rolling out along the ground from a rocket's fire, lit from inside. at: the point on the ground under the engines, on the page.
 *  o: { at, w (how far it reaches to each side), h (how high it heaps), light: [x, y] (where the fire is), reach (how far the firelight carries), n, seed, lit 0-1, t, grow 0-1, color, ground: (x) => y of the ground, part: "back" | "front" (paint back, then the rocket, then front) } */
export function smoke(g, look, { at = [0, 0], w = 400, h = 120, light, reach = w * 0.6, n = 90, seed = 0, lit = 1, t = 0, grow = 1, color, ground = () => at[1], part: which, alpha: A = 1 } = {}) {
  const [vx0, vy0, vx1, vy1] = g.env.view, L = light ?? [at[0], at[1] - h * 0.4], body = color ?? mix(look.steel, look.char, 0.62), puffs = [];
  for (let i = 0; i < n; i++) {
    const front = i % 5 < 2; if (which && (which === "front") !== front) continue;
    const u = hash(i, seed) ** 0.8, sd = i % 2 ? 1 : -1, x = at[0] + sd * u * w * grow, env = (0.34 + 0.66 * Math.sin(Math.PI * clamp(0.16 + u * 0.8)) ** 0.8) * (1 - u * 0.45), r = h * (front ? 0.215 : 0.32) * (0.55 + 0.75 * hash(i, seed + 2)) * (0.6 + 0.4 * grow) * (1 - u * 0.3);
    const lift = front ? hash(i, seed + 1) * 0.25 : hash(i, seed + 1), y = ground(x) - r * 0.3 - lift * h * env * grow; if (x + r * 1.3 < vx0 || x - r * 1.3 > vx1 || y + r * 1.3 < vy0 || y - r * 1.3 > vy1) continue; puffs.push({ i, p: [x + Math.sin(t * 0.5 + i) * r * 0.05, y + Math.cos(t * 0.4 + i * 2) * r * 0.05], r, k: lift + (front ? 0 : 1) });
  }
  puffs.sort((a, b) => b.k - a.k);
  return g.with({ alpha: A }, () => { for (const { p, r, i } of puffs) puff(g, look, p, r, L, reach, mix(body, look.char, 0.75 * smooth(part(dist(p, L), reach * 0.7, reach * 1.7))), lit, i * 13 + seed); });
}
/** One billow of smoke or cloud, bumpy at the rim, lit from the page point L. body is its own color, reach how far the light carries. */
export function puff(g, look, p, r, L, reach, body = look.steel, lit = 1, seed = Math.round(p[0] * 7 + p[1] * 3)) {
  const d = dist(p, L), u = unit(sub(L, p)), k = lit * clamp(1.12 - d / reach) ** 1.3, c = g.ctx, n = 7, a0 = hash(seed, 1) * TAU, white = mix(look.fire, "#fffaf0", 0.55), glow = mix(look.flame, look.fire, clamp(k * 1.5 - 0.1));
  const bumps = [[p, r * 0.86], ...range(n, (i) => { const a = a0 + (i / n) * TAU + spread(i + seed, 2) * 0.3, q = r * (0.36 + 0.16 * hash(i + seed, 3)); return [polar(r * 0.66, a, p), q]; })];
  const fill = (paint, a = 1) => { c.save(); c.globalAlpha *= a; c.fillStyle = paint; c.beginPath(); for (const [q, R] of bumps) { c.moveTo(q[0] + R, q[1]); c.arc(q[0], q[1], R, 0, TAU); } c.fill(); c.restore(); };
  const R = r * 1.12, rim = add(p, u, R);
  fill(g.linear([p[0] - R * 0.45, p[1] - R], [p[0] + R * 0.35, p[1] + R], [[0, shade(body, 0.2)], [0.42, body], [1, shade(body, -0.42)]]));
  if (k > 0.01) { fill(g.radial(rim, R * 2.1, [[0, alpha(mix(glow, white, clamp(k * 1.7 - 0.6)), clamp(k * 2.2))], [0.3, alpha(glow, clamp(k * 1.5))], [0.68, alpha(look.flame, k * 0.5)], [1, alpha(look.flame, 0)]])); }
  // creases between the bumps, on the side away from the light
  if (r / g.px > 14) for (const [i, [q, Q]] of bumps.slice(1).entries()) { if ((q[0] - p[0]) * u[0] + (q[1] - p[1]) * u[1] > r * 0.2) continue; const a = Math.atan2(u[1], u[0]) + spread(i + seed, 5) * 0.6; g.arc(q, Q * 0.96, a - 0.7, a + 0.5, { stroke: mix(shade(body, -0.4), look.flame, clamp(k * 0.8)), width: 1.1, alpha: 0.3 }); }
  return g;
}
/** The glow around a craft falling blunt end first. at is the middle of its base, rot the way its nose points, r the radius of the base. The gas ahead is squeezed until it shines, then streams back past the sides.
 *  o: { at, rot, r, heat 0-1, len (how far the wake reaches), t, part: "back" | "front" }. Paint back, then the capsule, then front. */
export function reentry(g, look, { at = [0, 0], rot = 0, r = 29, heat = 1, len = r * 9, t = 0, part: which = "back" } = {}) {
  if (heat < 0.01) return g; const white = mix(look.fire, "#fffaf0", 0.6), hot = mix(look.flame, look.fire, 0.55);
  return g.with({ at, rot: rad(rot), alpha: clamp(heat * 1.4) }, () => {
    // the bow of the shock: flat ahead of the base, then swept back. k swells it, tail is how far back it goes
    const half = (k, tail) => range(41, (i) => { const u = i / 40, a = u * 1.32; return [r * k * 1.13 * Math.sin(Math.min(a, 1.32)) * (1 + 0.42 * u ** 3), r * 0.42 * k * Math.cos(a * 1.1) - tail * u ** 4 * 0.3]; });
    const wake = (k, tail, j) => { const h = half(k, tail), e = h.at(-1), out = range(20, (i) => { const u = (i + 1) / 20; return [e[0] * (1 + 0.34 * u) * (1 - u ** 3) + wobble(u * 5 - t * 7, j) * r * 0.16 * u, e[1] - tail * 0.7 * u]; }), out2 = range(20, (i) => { const u = (i + 1) / 20; return [e[0] * (1 + 0.34 * u) * (1 - u ** 3) + wobble(u * 5 - t * 7, j + 40) * r * 0.16 * u, e[1] - tail * 0.7 * u]; }); return [...h.map(([x, y]) => [-x, y]).reverse(), ...h.slice(1), ...out, ...out2.map(([x, y]) => [-x, y]).reverse()]; };
    if (which === "back") {
      g.glow([0, r * 0.1], r * 6.5, look.flame, 0.42 * heat).glow([0, r * 0.3], r * 2.6, look.fire, 0.6 * heat);
      const fade = (c, a, l) => g.linear([0, r * 0.6], [0, -l], [[0, alpha(c, a)], [0.2, alpha(c, a * 0.75)], [0.6, alpha(c, a * 0.25)], [1, alpha(c, 0)]]);
      for (const [k, l, c, a, j] of range(10, (i) => { const u = i / 9; return [lerp(1.42, 0.9, u ** 0.8), lerp(1.16, 0.45, u), u < 0.6 ? mix(look.flame, hot, u / 0.6) : mix(hot, look.fire, (u - 0.6) / 0.4), lerp(0.12, 0.5, u), i * 0.25]; })) g.poly(wake(k, len * l * heat, j), { fill: fade(c, a, len * l * heat), blend: "screen" });
      g.line(range(34, (i) => { const u = (hash(i, 61) + t * (0.9 + 0.5 * hash(i, 62))) % 1, x = spread(i, 63) * r * (1.05 + 0.4 * u), y = r * 0.1 - u * len * heat, l = r * (0.4 + hash(i, 64)); return [[x, y], [x * 1.02, y - l]]; }), { stroke: white, width: 1.1, alpha: 0.42, blend: "screen" });
    } else {
      const bow = (k, y) => { const h = half(k, r * 1.1).slice(0, 34); return [...h.map(([x, z]) => [-x, z + y]).reverse(), ...h.slice(1).map(([x, z]) => [x, z + y])]; }, a = bow(1.12, 0), b = bow(0.93, -r * 0.05);
      g.poly([...a, ...[...b].reverse()], { fill: g.radial([0, r * 0.2], r * 1.7, [[0, alpha(white, 1)], [0.3, alpha(look.fire, 0.9)], [0.5, alpha(look.flame, 0.45)], [0.66, alpha(look.flame, 0)]]) });
      g.line(a, { stroke: g.radial([0, r * 0.2], r * 1.7, [[0, white], [0.42, look.fire], [0.68, alpha(look.flame, 0)]]), thick: r * 0.05 });
      for (let i = 0; i < 12; i++) { const u = (hash(i, 71) + t * 0.7) % 1, x = spread(i, 72) * r * (1 + 0.5 * u); g.circle([x, -u * len * 0.8 * heat], r * 0.035 * (1 - u * 0.6), { fill: white, alpha: (1 - u) * 0.9 }); }
    }
  });
}

// ---- 4. In orbit
/** The station: a row of round modules along x with a docking port at the right end (x = 150) and a tall truss carrying four solar wings. About 460 tall, 330 wide.
 *  o: { at, turn (degrees the wings are rolled around the truss), layer }. A ship docks nose first at the right end: ship(frame(w, DOCKED), look, {}). */
export const DOCKED = { at: [230, 0, 0], turn: [["y", -90]] };
export function station(w, look, { at = [0, 0, 0], turn = 0, layer } = {}) {
  const { g } = w, q = (x, y, z) => add3(at, [x, y, z]), tube = (x, prof, color, creases, o = {}) => w.lathe({ at: q(x, 0, 0), axis: "x", profile: prof, color, n: 56, gloss: 0.18, creases, layer, ...o });
  tube(-158, [[0.01, 0], [8, 0], [20, 5], [20, 12]], look.steel, [1, 2]); tube(-146, [[23, 0], [23, 88], [18, 100]], look.hull, [0, 1]); tube(24, [[18, 0], [22, 7], [22, 82], [15, 94]], look.hull, [1, 2]); tube(118, [[13, 0], [13, 10], [10, 12], [10, 30]], look.steel, [1]);
  w.sphere({ at: q(-11, 0, 0), r: 34, color: look.foil, gloss: 0.45, layer }); w.cylinder({ at: q(-46, 0, 0), axis: "x", r: 19, h: 9, color: look.steel, layer }).cylinder({ at: q(19, 0, 0), axis: "x", r: 19, h: 9, color: look.steel, layer });
  // seams, foil bands and round windows on the modules, drawn on whichever side faces you
  const wrap = (x0, x1, r, a0, a1, color, o = {}) => { const n = Math.ceil((a1 - a0) / 9), c = range(n, (i) => { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), m = rad((a + b) / 2), N = [0, Math.cos(m), Math.sin(m)], P3 = (x, d) => w.p(q(x, r * Math.cos(rad(d)), r * Math.sin(rad(d)))); return { on: w.faces(N), c: w.tone(N, color, 0.2), p: [P3(x0, a), P3(x1, a), P3(x1, b), P3(x0, b)] }; }).filter((c) => c.on); if (c.length) w.paint(q((x0 + x1) / 2, 0, 0), () => { for (const m of c) g.poly(m.p, { fill: m.c, stroke: m.c, width: 0.6 }); if (o.edge) g.line([...c.map((m) => [m.p[0], m.p[3]]), ...c.map((m) => [m.p[1], m.p[2]])], { stroke: look.edge, width: 0.8, alpha: 0.8 }); }, { nudge: -1.5, layer }); };
  wrap(-146, -134, 23.2, 0, 360, look.char, { edge: 1 }); wrap(-84, -78, 23.2, 0, 360, look.steel, { edge: 1 }); wrap(48, 54, 22.2, 0, 360, look.steel, { edge: 1 }); wrap(96, 106, 22.2, 0, 360, look.foil, { edge: 1 });
  for (const [x0, x1, r] of [[-130, -88, 23.4], [-74, -60, 23.4], [58, 92, 22.4]]) for (const a of [150, 240, 330]) wrap(x0, x1, r, a - 24, a + 4, shade(look.hull, -0.1), { edge: 1 });
  for (const [x, a, r] of [[-108, 205, 23], [-96, 205, 23], [38, 205, 22], [66, 205, 22], [78, 205, 22]]) { const n = [0, Math.cos(rad(a)), Math.sin(rad(a))]; if (w.faces(n)) w.decal(q(x, n[1] * (r + 0.4), n[2] * (r + 0.4)), [1, 0, 0], [0, -n[2], n[1]], () => g.circle([0, 0], 4.6, { fill: look.steel, stroke: look.edge, width: 0.9 }).circle([0, 0], 3.2, { fill: look.fire, stroke: look.edge, width: 0.7 }), { nudge: -26, layer }); }
  // the truss: four rails and their crossings
  const up = (z0, z1) => { const r = 7, n = Math.round(Math.abs(z1 - z0) / 15), c = [[-r, -r], [r, -r], [r, r], [-r, r]], L = []; for (const [x, y] of c) L.push([q(x - 11, y, z0), q(x - 11, y, z1)]); for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), b = lerp(z0, z1, (i + 1) / n); c.forEach(([x, y], j) => { const [X, Y] = c[(j + 1) % 4]; L.push([q(x - 11, y, a), q(X - 11, Y, a)], [q(x - 11, y, a), q(X - 11, Y, b)]); }); } w.line(L, { stroke: look.edge, thick: 2.6, depth: w.depth(q(-11, 0, (z0 + z1) / 2)), layer }).line(L, { stroke: look.steel, thick: 1.5, depth: w.depth(q(-11, 0, (z0 + z1) / 2)) - 0.1, layer }); };
  up(30, 222); up(-30, -222); w.cylinder({ at: q(-11, 0, 30), r: 13, h: 8, color: look.steel, n: 36, layer }).cylinder({ at: q(-11, 0, -38), r: 13, h: 8, color: look.steel, n: 36, layer });
  const v = [0, -Math.sin(rad(turn)), Math.cos(rad(turn))];
  for (const z of [196, -196]) for (const k of [-1, 1]) { w.tube({ points: [q(-11 + k * 7, 0, z), q(-11 + k * 20, 0, z)], r: 2.4, color: look.foil, layer }); for (const j of [-1, 1]) panel(w, look, add3(q(-11 + k * 19, 0, z), v, j * 15.5), [k, 0, 0], v, 136, 28, { n: 7, layer }); }
  // radiators: white, folded like a screen, edge on to the Sun
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const z = k * (70 + i * 21), y = (j) => (j % 2 ? -5 : 5) - 26; w.face([q(-11, y(i), z), q(-11 + 50, y(i), z), q(-11 + 50, y(i + 1), z + k * 21), q(-11, y(i + 1), z + k * 21)], { color: shade(look.hull, 0.1), layer, width: 0.9 }); }
  return w;
}
/** An astronaut in a white suit with orange bands. 100 units tall at s 1 and facing you at yaw 0, so s 0.18 is true size beside the ships.
 *  o: { at (the middle of the hips), s, pose: "float" | "stand" | "reach" | "sit" or your own joints, layer }
 *  Joints are [x, y, z] from the hips, in the suit's own 100 units: elbowL handL elbowR handR kneeL footL kneeR footR. L is the left of the page. */
export const POSES = {
  float: { elbowL: [-29, -9, 25], handL: [-34, -25, 38], elbowR: [29, -9, 23], handR: [36, -24, 34], kneeL: [-11, -20, -14], footL: [-13, -8, -36], kneeR: [11, -16, -18], footR: [15, 2, -38] },
  stand: { elbowL: [-24, 0, 12], handL: [-25, -8, -6], elbowR: [24, 0, 12], handR: [25, -8, -6], kneeL: [-9, -2, -22], footL: [-10, 0, -44], kneeR: [9, -2, -22], footR: [10, 0, -44] },
  reach: { elbowL: [-28, -8, 20], handL: [-32, -24, 26], elbowR: [31, -10, 42], handR: [48, -18, 58], kneeL: [-12, -18, -15], footL: [-16, -2, -36], kneeR: [10, -8, -22], footR: [17, 10, -42] },
  sit: { elbowL: [-24, -8, 18], handL: [-16, -26, 14], elbowR: [24, -8, 18], handR: [16, -26, 14], kneeL: [-10, -24, 2], footL: [-10, -26, -22], kneeR: [10, -24, 2], footR: [10, -26, -22] },
};
export function astronaut(w, look, { at = [0, 0, 0], s = 1, pose = "float", layer } = {}) {
  const { g } = w, J = { ...POSES.float, ...(typeof pose === "string" ? POSES[pose] : pose) }, q = (p) => add3(at, p.map((v) => v * s)), suit = look.hull, dp = (p) => w.depth(q(p));
  const limb = (a, b, prof, c, o = {}) => spar(w, q(a), q(b), prof.map(([r, t]) => [r * s, t]), c, { gloss: 0.1, layer, ...o });
  const SL = [-14, 0, 38], SR = [14, 0, 38], HL = [-7.5, 0, 0], HR = [7.5, 0, 0];
  limb([0, 0, -6], [0, 0, 46], [[6, 0], [14, 0.1], [14.5, 0.24], [13, 0.38], [15.5, 0.6], [16.5, 0.76], [13, 0.93], [8, 1]], suit, { n: 40, creases: [3] });
  limb([0, 0, 8.4], [0, 0, 11.6], [[14.2, 0], [14.8, 0.5], [14.2, 1]], look.flame, { n: 40, band: 1, depth: dp([0, 0, 20]) - 0.4 * s });
  const bend = (a, m, b, r0, r1, r2) => { limb(a, m, [[r0 * 0.7, 0], [r0, 0.12], [r0 * 1.02, 0.42], [r0 * 0.93, 0.5], [r1 * 1.02, 0.6], [r1 * 1.04, 0.86], [r1 * 0.8, 1]], suit, { creases: [3] }); limb(m, b, [[r1 * 0.8, 0], [r1 * 1.03, 0.12], [r1, 0.4], [r1 * 0.9, 0.47], [r2 * 1.08, 0.55], [r2, 0.94], [r2 * 0.92, 1]], suit, { creases: [3, 5] }); };
  for (const [a, m, b, k] of [[SL, J.elbowL, J.handL, -1], [SR, J.elbowR, J.handR, 1]]) {
    bend(a, m, b, 7.6, 6.6, 5.4); limb(lerp3(a, m, 0.36), lerp3(a, m, 0.48), [[7.7, 0], [7.9, 0.5], [7.5, 1]], look.flame, { band: 1, depth: w.depth(mid3([q(a), q(m)])) - 0.3 * s });
    limb(lerp3(m, b, 0.9), lerp3(m, b, 1.02), [[5.7, 0], [6, 0.5], [5.7, 1]], look.steel); const d = unit3(add3(b, m, -1)), tip = add3(b, d, 8); limb(b, tip, [[4.6, 0], [5.4, 0.4], [4.4, 0.85], [2, 1]], shade(look.steel, 0.25));
    limb(add3(b, d, 1.5), add3(add3(b, d, 6), [-k * 5.5, -1, 1.5]), [[2, 0], [2.1, 0.7], [1, 1]], shade(look.steel, 0.25));
  }
  for (const [a, m, b] of [[HL, J.kneeL, J.footL], [HR, J.kneeR, J.footR]]) {
    bend(a, m, b, 9.4, 8, 6.8); limb(lerp3(a, m, 0.5), lerp3(a, m, 0.64), [[9, 0], [9.2, 0.5], [8.9, 1]], look.flame, { band: 1, depth: w.depth(mid3([q(a), q(m)])) - 0.3 * s });
    const d = unit3(add3(b, m, -1)), f = unit3(add3([0, -1, 0], d, -dot3([0, -1, 0], d) * 0.8)); limb(add3(add3(b, d, 2.5), f, -5), add3(add3(b, d, 3.5), f, 10.5), [[3.5, 0], [6.6, 0.14], [6.8, 0.5], [6, 0.82], [2.6, 1]], shade(look.steel, 0.12));
  }
  // the pack that keeps them alive, and the box of controls on the chest
  const box = (c, [x, y, z], color, o = {}) => { const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]], F = [[[0, 0, 1], v.map(([a, b]) => [a * x, b * y, z])], [[0, 0, -1], v.map(([a, b]) => [a * x, b * y, -z])], [[1, 0, 0], v.map(([a, b]) => [x, a * y, b * z])], [[-1, 0, 0], v.map(([a, b]) => [-x, a * y, b * z])], [[0, 1, 0], v.map(([a, b]) => [a * x, y, b * z])], [[0, -1, 0], v.map(([a, b]) => [a * x, -y, b * z])]]; for (const [n, p] of F) w.face(p.map((k) => q(add3(c, k))), { normal: n, solid: true, color, depth: dp(c) + (o.nudge ?? 0) * s, layer }); };
  box([0, 15, 26], [14, 7, 20], shade(suit, -0.06)); box([0, 15, 50], [10, 5.5, 4], look.steel); box([0, -17, 27], [8, 2.6, 5.4], look.steel, { nudge: -3 });
  if (w.faces([0, -1, 0])) w.decal(q([0, -19.8, 27]), [1, 0, 0], [0, 0, -1], () => { for (const [x, y, c, R] of [[-5.4, -2, look.flame, 1.3], [-1.8, -2, look.foil, 1.3], [1.8, -2, look.air, 1.3]]) g.circle([x * s, y * s], R * s, { fill: c, stroke: look.edge, width: 0.7 }); g.rect(3.9 * s, -3.4 * s, 2.6 * s, 6.4 * s, { fill: look.char, stroke: look.edge, width: 0.7 }).rect(-6.6 * s, 0.6 * s, 9 * s, 2.4 * s, { fill: shade(look.steel, 0.4), stroke: look.edge, width: 0.7 }); }, { nudge: -9 * s, layer });
  // helmet: a white shell with a gold visor that holds a reflection of the Earth
  const c = [0, -1, 57], f = [0, -1, 0.06], face = dot3(f, w.eye), R = 12.6 * s; limb([0, 0, 43], [0, 0, 47], [[9.6, 0], [10.4, 0.5], [9.6, 1]], look.steel);
  w.sphere({ at: q(c), r: R, color: suit, gloss: 0.3, layer });
  if (face > -0.15) w.paint(q(c), () => {
    const o = w.p(q(c)), k = w.p(add3(q(c), f, R * 0.52)), ax = sub(k, o), a = Math.atan2(ax[1], ax[0]), up = [0, 0, 1], rt = [1, 0, 0], e = (v) => sub(w.p(add3(q(c), v)), o), U = e(up), V = e(rt), off = (x, y, z) => add(add([o[0] + ax[0] * z, o[1] + ax[1] * z], V, x), U, y);
    const line = range(40, (i) => { const t = (i / 40) * TAU, x = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.8 * R * 0.76, y = Math.sin(t) * R * 0.6; return off(x, y, 1.3 * (1 - 0.32 * (x / R) ** 2)); });
    g.with({ clip: range(48, (i) => polar(R, (i / 48) * TAU, o)) }, () => { g.poly(line, { fill: g.linear(off(-R * 0.6, R * 0.6, 1.2), off(R * 0.5, -R * 0.6, 1.2), [[0, shade(look.foil, 0.35)], [0.3, look.foil], [0.62, shade(look.foil, -0.45)], [1, look.char]]), stroke: look.edge, thick: R * 0.12 }).with({ clip: line }, () => { g.arc(off(-R * 0.1, -R * 1.9, 1.2), R * 1.75, 0, TAU, { fill: look.sea, alpha: 0.95 }).arc(off(-R * 0.1, -R * 1.9, 1.2), R * 1.75, 0, TAU, { stroke: look.air, thick: R * 0.07 }); g.line([off(-R * 0.5, R * 0.2, 1.3), off(-R * 0.3, R * 0.4, 1.3), off(0, R * 0.46, 1.3)], { stroke: "#fffaf0", thick: R * 0.09, alpha: 0.85 }); }); });
  }, { nudge: -R * 1.02, layer });
  return w;
}
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/** A deep space probe: a white dish that always looks home, a small body, and three long arms. The dish is 74 wide and opens along +z. o: { at, layer } */
export function probe(w, look, { at = [0, 0, 0], layer } = {}) {
  const q = (x, y, z) => add3(at, [x, y, z]), T = (z, prof, color, o = {}) => w.lathe({ at: q(0, 0, z), profile: prof, color, layer, ...o });
  T(0, [[3, 0], [12, 1.5], [22, 5], [30, 9.6], [37, 15.5]], look.hull, { open: true, inside: shade(look.hull, -0.12), n: 60, gloss: 0.2, creases: [2] });
  w.line(range(3, (i) => { const [x, y] = polar(24, rad(90 + i * 120)); return [q(x, y, 6), q(x * 0.12, y * 0.12, 27)]; }), { stroke: look.steel, thick: 1.1, layer, depth: w.depth(q(0, 0, 18)) - 2 }); T(25, [[2, 0], [5, 3], [5, 4.6]], look.steel, { depth: w.depth(q(0, 0, 18)) - 3 });
  w.extrude({ shape: ring([0, 0], 17, 10), h: 11, at: q(0, 0, -14), color: look.foil, layer, gloss: 0.4 });
  const arm = (a, b, n) => { const u = unit3(add3(b, a, -1)), v = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], p = (t, k) => q(...add3(lerp3(a, b, t), v, k)); w.line([[p(0, 2), p(1, 2)], [p(0, -2), p(1, -2)], ...range(n, (i) => [p(i / n, i % 2 ? 2 : -2), p((i + 1) / n, i % 2 ? -2 : 2)])], { stroke: look.steel, thick: 0.9, layer }); };
  arm([16, 0, -9], [118, 0, -9], 22); arm([-15, 4, -9], [-62, 8, -9], 9); arm([-8, -13, -9], [-34, -46, -9], 8);
  w.tube({ points: [q(-60, 8, -9), q(-90, 11, -9)], r: 5, color: look.char, layer }); w.box({ at: q(-38, -51, -14), size: [14, 10, 11], color: look.char, layer }); spar(w, q(-38, -57, -8), q(-38, -66, -8), [[4, 0], [4.4, 1]], look.steel, { layer });
  return w;
}

// ---- 5. Coming down
/** A round parachute, striped orange and white, with everything hanging from the point `at`.
 *  o: { at, open 0-1 (0 a tight streamer, 1 full), r (radius when full), long (length of the lines), lean: [x, y] degrees (tilts it away from straight up), gores, t (breathing), layer } */
export function parachute(w, look, { at = [0, 0, 0], open = 1, r = 120, long = r * 1.75, lean = [0, 0], gores = 24, t = 0, layer } = {}) {
  const { g } = w, turn = [["y", lean[0]], ["x", lean[1]]], T = (p) => add3(at, turned(p, turn)), k = lerp(0.1, 1, smooth(open)) * (1 + 0.012 * Math.sin(t * 2.3) * open), H = lerp(1.25, 0.72, smooth(open)), M = 9;
  const top = long * lerp(1.02, 0.94, open), at3 = (gi, m, bulge = 0) => { const u = 0.1 + 0.9 * (m / M), f = u * rad(open > 0 ? 88 : 80), a = (gi / gores) * TAU, R = r * k * Math.sin(f) * (1 + bulge * 0.05 * u), z = top + r * H * (Math.cos(f)); return T([R * Math.cos(a), R * Math.sin(a), z]); };
  const cells = [];
  for (let i = 0; i < gores; i++) for (let m = 0; m < M; m++) for (const h of [0, 1]) {
    const a = i + h * 0.5, b = a + 0.5, q = [at3(a, m, h), at3(b, m, 1 - h), at3(b, m + 1, 1 - h), at3(a, m + 1, h)], c = mid3(q), e1 = add3(q[1], q[3], -1), e2 = add3(q[2], q[0], -1), n0 = unit3([e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]), o = add3(c, T([0, 0, top - r * 0.2]), -1), n = dot3(n0, o) < 0 ? n0.map((v) => -v) : n0, front = dot3(n, w.eye) > 0;
    const color = m === 0 ? look.hull : i % 2 === 0 ? (m === 6 ? look.hull : look.flame) : m === 6 ? look.flame : look.hull; cells.push({ m, q: q.map(w.p), front, d: w.depth(c), c: front ? w.tone(n, color, 0.12) : mix(w.tone(n.map((v) => -v), color), look.char, 0.36), seam: h === 0 && [0, 3].map((j) => w.p(q[j])) });
  }
  const hem = range(gores, (i) => at3(i, M)), mean = T([0, 0, top]), lines = (f) => hem.map((p) => ({ p, d: w.depth(p) - w.depth(mean) })).filter((x) => x.d > 0 === f).map((x) => [w.p(at), w.p(x.p)]);
  return w.paint(T([0, 0, top]), () => {
    g.line(lines(true), { stroke: shade(look.hull, -0.35), width: 0.8, alpha: 0.75 });
    const rim = (i) => w.p(at3(i / 2, M, i % 2)), paint = (side) => { const cs = cells.filter((c) => c.front === side).sort((a, b) => b.d - a.d); for (const c of cs) g.poly(c.q, { fill: c.c, stroke: c.c, width: 0.7 }); g.line(cs.filter((c) => c.seam).map((c) => c.seam), { stroke: look.edge, width: 0.8, alpha: side ? 0.5 : 0.3 }); };
    const crown = () => g.line(range(gores * 2 + 1, (i) => w.p(at3(i / 2, 0))), { stroke: look.edge, width: 0.8, alpha: 0.7 }), above = cells.every((c) => c.front || c.m > 0);
    paint(false); if (!above) crown(); g.line(range(gores * 2 + 1, rim), { stroke: look.edge, width: 1.1 }); paint(true);
    const near = cells.filter((c) => c.front && c.m === M - 1); if (near.length) g.line(near.map((c) => [c.q[2], c.q[3]]), { stroke: look.edge, width: 1.1 });
    if (above) crown();
    g.line(lines(false), { stroke: look.hull, width: 0.9, alpha: 0.9 });
  }, { layer });
}

// ---- 6. The sky
/** The far stars. They hold still on the screen however the camera moves, because they are so far away. o: { n, alpha, seed, t (makes them twinkle), shift: [x, y] in screens (a slow drift), clear: (page point) => 0-1 to thin them out } */
export function stars(g, look, { n = 170, alpha: a = 1, seed = 0, t = 0, shift = [0, 0], clear } = {}) {
  const [x0, y0, x1, y1] = g.env.view, m = (v) => v - Math.floor(v); if (a <= 0) return g;
  for (let i = 0; i < n; i++) { const k = hash(i, seed + 3), p = [lerp(x0, x1, m(hash(i, seed + 1) - shift[0])), lerp(y0, y1, m(hash(i, seed + 2) - shift[1]))], c = hash(i, seed + 4); g.circle(p, (0.5 + 1.2 * k ** 6) * g.px, { fill: c > 0.86 ? look.fire : c < 0.16 ? look.air : look.hull, alpha: a * (clear ? clear(p) : 1) * (0.2 + 0.62 * k) * (0.85 + 0.15 * Math.sin(t * (0.7 + k) + i * 2.4)) }); }
  return g;
}
const dir = (la, lo) => { const c = Math.cos(rad(la)); return [c * Math.cos(rad(lo)), c * Math.sin(rad(lo)), Math.sin(rad(la))]; };
// Coastlines from Natural Earth, public domain. Each pair of base 36 digits is half a degree.
const COAST = "000b0k0c1809220a1h0d1i0g1a0i1n0h1v0j1d0m170q1l0p1w0r1y0u3o0x3r0v4f0t490z4n0x500x520z5s0w660y6a10691a6s1h6t1g6k1e6k1c6d186m0x630r5q0r5x0o5o0n5r0k6s0e780h7m0g8f0j8d0l810l800n8u0s950v940x9f11a011af14am12ar14bi13bw17c514d11cdf18dk19du18ds10dw0ze414eb15em1aeu1aew1cez1afc19fj1afq1dfw1agb1cgo19gu1bhi1chi1dhn1ai31aia17il17iz13ji11j30sja0mj00miw0ijf0cjx0b 68206e1z681x5z1z5v2262206523 jm2qjo2pjm2kjj2kjf2fj92g jp30ju2wjx2xjq2pjq2sjo2tjp2xjl33 0043jx42jy430044 cs49ct45cr45cm3mcj3lcg3mcf3tch3wch44cn47cq4c hz48i346i53yia3vii3kii39ib2wi52ui22whz2uht2whr30ho31ho33hm31ho36hk32hh37hb39h038gv34go34gh32ge34gg38gd3egb3kgb3lgc3jgb3ngc3sgc3rgh3vgq3xgu43gw42gv43gz48h248h746h94bhd4chc4dhd4ehj4chl4chm4bhj46hs41hv46hw4ehy4e g14mg64ngf4jg54kfv4mfw4o hg4yhh4uhj4thp4xi14si74oi64li94iie4fi84gi14lhx4hhq4khn4jhp4lho4phf4the4shc4uhf4whc4wh94yhd4z gy53gv50go50gq4xgv4zgr4wgu4pgs4pgt4rgr4rgq4vgp4ugp4pgn4pgn4tgm4ugo51gq53 fw4oft4ofp4sfh54fb5afb5bff5afs50fr4zfw4u gk54gm52gk52gg4sge4sgb4ug44ug251g354g654g755ga56gi5egm5bgj56 h15hh15eh05dh05fgz5egz5bgw5cgv5ggu5fgs5egt5ggz5igz5k gr61gs61gt5ygr5tgw5sgw5pgv5qgp5sgq5tgo5ugo5xgp5wgp61 5l6a5w655o645q655n675e695a685f6a hu72ht6yhm6xhk6vhi6xha6whc6uh96qh76vhd6zhj6zhl73hn72hr74ht7ahv7bhw78 i07gi37hi37fhy7chv7dhu7bhs7bhs7dhv7fhw7j 6w7t6u7s727p727l707m707o6x7m6v7n6p7n6t7t6w7v 9u899s879w879u84a37xa37v9q7s9t7v9p7w9s7x9r7z9u809q849p839o869q89 978p998m8z8j8q8k8s8l8o8m8s8m8n8n8p8p8v8n 008u0b8p0b8q0g8q0k8o0f8n0e8l038o008mk08mjv8ljy8hjn8fjh8cje8dj38cj088j287j082iq7uio86j38ej58hiw8div8gip8fik8cim8aif8aif8bic8bhw8ahi81ho80hs80hv7who7lhi7fhf7ehd7fh378h772h66yh16xh071h272gx74gz77gx78gq76gs79gr7agk76gj75gm73gt73gm6ygs6rgr6kgl6dgg6ag667g565g467g167fw64fv62g25vg35rg25nfu5hfu5kfr5lfp5ofm5pfm5rfk5rfi5ifq5bfs53fn56fk5dfh5hfh5gfi5nfe5yfb5vf85wf960f36af16af168eu67et64ek5xeh5weg5leb5ge35we167dx66dp6fdf6ed76fd56id16hcv6kcs6oco6ocu6ecu6gcv6gcw6cd06cd56hd66cdc69d864d762d35ycx5xcw5vcp5scf5pcd5yc667c56bbx6kby6nbw6jbt6obz6ac268c361c75wcf5pcd5nch5lcu5ocu5lcn58c94vc64rc64jc94eca47c844by3wbz3obt3lbt3fbo3abg34b934b332b034b039au3iat3sao40ao47ar4caq4jao4qai4yak56ah5aaf59ac59a95d9w599r5a9k599b5f965m935o915t94609268976h9h6o9h6t9o709w6ya371aj73am72al6wb26pb46sb76ubm6qbx6rc071bt70bj71bg77bm7abv7cc57acb7bcb7dc17ic67nby7lc17ibw7hbt7jbv7kbp7lbj7dbm7abh78be7abb79bc78b979bc74ba73ba71b772b379b37caq7jap7gb178ay79ay76aw74av78ai7had7ea67ea67ca27aa0759w719p709n729i729h7e9k7f9w7f9x7g9y7k9r7p9x7p9w7s9y7ra37sa97yag7zah86al87aj83am80ap81as80az82b381b782b787bc86bb8abm8cbk8dba8cb78db78ibf8mbc8ob08hay8fb28caw84aq83al8bah89ab89aa8gb28wbk8ybr8xbq8vc98sc88pbu8pc28kc28mc78lcc8pcg8ocf8tcl8scl8pcz8ucz8sda8udc8tdd8wdt8sdp8ydw92e290e18oe68se28ze592e98yeb91ej8zeh93eu94eu96fm99ft9bfy99g699gc98g394gu92gv93h293hb8yhd90hs8zht92ib90ii8yiu8yiy8vjc8vjf8tjh8wjx8v cq7bct79cq76cq73cx71d072cy7ad17acz7ccy7cct7hcy7jcy7mcu7mcl7h 4z8v558q598w5f8v5h8r5d8p588p4u8g4r8a4u8a4v865f825g7z5k7u5n7x5k815r855n8a5p8c5o8h5w8h658e658a69886f8d6k856t816x7w6o7s6b7s627m6e7q6g7p6e7o6f7k6l7k6n7m6o7k6d7f6c7h6f7j6a7i637e647b5x7a607a5w7a5u765t775u755s725r765r745q745t6z5h6r5k6i5j6e5h6g5c6o526p526n506m4s6n4n6l4l6j4k694n634r604w614y634z665667525w5a5w5d5v5c5m5h5i5l5j5q5h5u5m605p625o605n615i625k615m645o685l6e5k6k5l6j5l6j5k6u5c705c7558785377507b507b4y7c4z7i4x7j4v7s4u814q834l824i7v4a7t407q3s7o3q7d3m7a3f70336w326r346u2y6q2v6j2u6k2r6e2q6e2o6g2o6d2i692h692f6d2e66276823622261205t255t2b5w2e5t2f5v2k5y2j5z2n5x2o5v2m5x2y6137643w61415s475k4m5h4o5h4r5k4v5i4w5i4y5q585o5h5l5i5i5e595k555r4y5s4r5w4n5v49614564446a3x6f3o6r3m6s3n6o3x6b3w6a3s6d3r6g3m6j3o6l3h6u3b6x3379337o367o377m367q2x7u2k881u8e1l8a1n8f17840u8119871a8a1089108b0w8c0s8f0v8i128k128m0u8l0o8n0v8p118o0q8t1b8z2f8u2w8x308v338w338v398w3m8u3o8t3l8s3w8s3y8r408t448u4d8r4j8s4l8t4o8r4s8u4n8w4q90 3o923u913w92408z3z9245914e8v4b8u428u3p8t3k8u3h8w3r8x3g8x3k8z3d8z 579258915f945i905o925w8z608z688w6a8u668t6k8q6g8m688p6f8j6e8h668j6c8g5u8l5n8l5o8n5w8n5y8r5m8w538x509053935894 d78xcz8ycv90d897du99d995d391 679m6k9l629g5q9f5t9d5k9a5o9a5j985199539c5a9b549d5a9f569h5g9h559h4x9k5l9m 8i9n8u9l899k8q9k8q9i949k9c9j8w9g919g8z9a8t998x958p938r908m918s8x8l8z8j8w8r8w7s8n7m8h7l8c7i8c7b8e758j708q768w6z8v6z8y758x6w8z6t956l986798619a6a9b5y9d6d9f689g6n9k779l7j9j7e9l7l9m";
let LAND; const lands = () => (LAND ??= COAST.split(" ").map((s) => { const q = range(s.length / 4, (i) => [parseInt(s.slice(i * 4, i * 4 + 2), 36) / 2 - 180, parseInt(s.slice(i * 4 + 2, i * 4 + 4), 36) / 2 - 90]), lo = q.reduce((a, p) => a + p[0], 0) / q.length, la = q.reduce((a, p) => a + p[1], 0) / q.length; return { pts: q.map(([x, y]) => dir(y, x)), kind: la < -62 || (la > 70 && lo > -60 && lo < -20) ? "ice" : la > 40 && la < 43 && lo > 49 && lo < 54 ? "lake" : "land" }; }));
// Swirls of cloud: three storms a hemisphere and long bands that lean with the wind. Each is [weight, points].
const SWIRL = [...range(46, (i) => { const la = lerp(-74, 70, hash(i, 141)), lo = hash(i, 143) * 360, L = 9 + hash(i, 144) * 26, tip = spread(i, 145) * 0.3 - 0.12 * Math.sign(la), k = Math.cos(rad(la)); return range(3 + Math.floor(hash(i, 146) * 5), (j) => { const l = L * (0.25 + 0.75 * hash(i * 9 + j, 147)), x = (hash(i * 9 + j, 148) - 0.5) * (L - l) * 1.5, y = la + (j - 2) * 1.6; return [0.45 + 0.55 * hash(i * 9 + j, 149), range(10, (m) => { const u = x + (m / 9 - 0.5) * l; return dir(clamp(y + tip * u + 0.5 * Math.sin(u * 0.4 + i), -88, 88), lo + u / k); })]; }); }).flat(),
  ...[[-52, -118, 11], [-47, -20, 10], [21, -58, 7], [-24, 72, 7], [17, 134, 7], [44, -160, 9], [52, -28, 9]].flatMap(([la, lo, R], i) => range(5, (arm) => [0.9 - 0.13 * arm, range(22, (m) => { const u = m / 21, a = Math.sign(la) * (-u * (3.4 + arm * 0.35) + (arm * TAU) / 5), r = R * (0.08 + 0.92 * u); return dir(la + r * Math.sin(a), lo + (r * Math.cos(a)) / Math.cos(rad(la))); })]))].filter(([, p]) => !p.some((v) => dot3(v, dir(28.5, -80.6)) > 0.94)); // clear skies over the launch pad
const CITY = [[40.7, -74], [34, -118], [41.9, -87.6], [29.8, -95.4], [33.7, -84.4], [25.8, -80.2], [19.4, -99.1], [4.7, -74], [10.5, -66.9], [-12, -77], [-23.5, -46.6], [-22.9, -43.2], [-15.8, -47.9], [-34.6, -58.4], [-33.4, -70.7], [-31.4, -64.2], [51.5, 0], [48.9, 2.3], [40.4, -3.7], [52.5, 13.4], [41.9, 12.5], [41, 29], [55.8, 37.6], [30, 31.2], [6.5, 3.4], [-26.2, 28], [-33.9, 18.4], [-29.9, 31], [-1.3, 36.8], [24.7, 46.7], [28.6, 77.2], [19, 72.9], [13, 80.2], [31.2, 121.5], [39.9, 116.4], [35.7, 139.7], [-33.9, 151.2], [-37.8, 145], [-36.8, 174.8]];
/** The Earth, with its real coasts, as seen from `over` (the latitude and longitude at the middle of the disc).
 *  o: { c: page point, r, over: [lat, lon], roll (degrees, turns it clockwise), sun: [x right, y up, z toward you], clouds 0-1, cities 0-1, night 0-1, air 0-1 (the blue edge), grid 0-1, alpha }
 *  The field looks at orbits from the south: over [-61.5, -80.6] puts Florida at the top and Antarctica in the middle, and everything flying east goes clockwise. */
export const HOME = [-61.5, -80.6];
export function earth(g, look, { c = [0, 0], r = 100, over = HOME, roll = 0, sun: S = [-0.78, 0.42, 0.46], clouds = 1, cities = 1, night: deep = 0.93, air = 1, grid = 0, alpha: A = 1 } = {}) {
  const C = dir(...over), E = unit3(Math.abs(over[0]) > 89.9 ? dir(0, over[1] + 90) : [-C[1], C[0], 0]), N = [C[1] * E[2] - C[2] * E[1], C[2] * E[0] - C[0] * E[2], C[0] * E[1] - C[1] * E[0]], co = Math.cos(rad(roll)), si = Math.sin(rad(roll)), L = unit3(S), q = r / g.px, [vx0, vy0, vx1, vy1] = g.env.view;
  const own = (v) => { const x = dot3(v, E), y = dot3(v, N); return [x * co + y * si, y * co - x * si, dot3(v, C)]; }, page = ([x, y]) => [c[0] + x * r, c[1] - y * r];
  if (c[0] + r * 1.2 < vx0 || c[0] - r * 1.2 > vx1 || c[1] + r * 1.2 < vy0 || c[1] - r * 1.2 > vy1) return g;
  const cut = (pts) => { const n = pts.length, s = pts.findIndex((p) => p[2] >= 0), out = []; if (s < 0) return null; let left = 0; for (let i = 0; i < n; i++) { const a = pts[(s + i) % n], b = pts[(s + i + 1) % n]; if (a[2] >= 0) out.push(a); if (a[2] >= 0 !== b[2] >= 0) { const t = a[2] / (a[2] - b[2]), z = Math.atan2(lerp(a[1], b[1], t), lerp(a[0], b[0], t)); if (a[2] >= 0) { left = z; out.push([Math.cos(z), Math.sin(z)]); } else { let d = z - left; d -= TAU * Math.round(d / TAU); const m = Math.ceil(Math.abs(d) / 0.05); for (let j = 1; j <= m; j++) out.push([Math.cos(left + (d * j) / m), Math.sin(left + (d * j) / m)]); } } } return out; };
  const fine = q > 900 ? (p) => through(p, 3, true) : (p) => p, runs = (pts, min = 0) => { const out = []; let cur = []; for (const p of pts) { const v = own(p); if (v[2] > min) cur.push(page(v)); else { if (cur.length > 1) out.push(cur); cur = []; } } if (cur.length > 1) out.push(cur); return out; };
  const seen = (p) => { let a = Infinity, b = Infinity, x = -Infinity, y = -Infinity; for (const q of p) { a = Math.min(a, q[0]); x = Math.max(x, q[0]); b = Math.min(b, q[1]); y = Math.max(y, q[1]); } return x > vx0 && a < vx1 && y > vy0 && b < vy1; };
  const close = (pts) => { if (q < 700) return true; const m = r * 0.12; let a = Infinity, b = Infinity, x = -Infinity, y = -Infinity; for (const p of pts) { if (dot3(p, C) < -0.15) continue; const [u, v] = page([dot3(p, E) * co + dot3(p, N) * si, dot3(p, N) * co - dot3(p, E) * si]); a = Math.min(a, u); x = Math.max(x, u); b = Math.min(b, v); y = Math.max(y, v); } return x > vx0 - m && a < vx1 + m && y > vy0 - m && b < vy1 + m; };
  const lies = (kind) => lands().filter((l) => l.kind === kind).filter((l) => l.pts.some((p) => dot3(p, C) > 0) && close(l.pts)).map((l) => cut(fine(l.pts).map(own))).filter((p) => p?.length > 2).map((p) => p.map(page)).filter(seen);
  const h0 = Math.hypot(L[0], L[1]) || 1, toSun = [L[0] / h0, -L[1] / h0];
  const land = mix(look.foil, look.sea, 0.36);
  return g.with({ alpha: A }, () => {
    if (air > 0) { const wd = r * 0.055, k = mix(look.sea, look.air, 0.6); g.circle(add(c, toSun, wd), r + wd, { fill: g.radial(add(c, toSun, wd * 0.98), r + wd, [[0, alpha(k, 0.9 * air)], [0.12, alpha(k, 0.6 * air)], [0.35, alpha(k, 0.27 * air)], [0.65, alpha(k, 0.08 * air)], [1, alpha(k, 0)]], c, r * 0.997), blend: "screen" }); }
    g.circle(c, r, { fill: g.radial(c, r * 1.6, [[0, shade(look.sea, 0.2)], [0.42, look.sea], [1, shade(look.sea, -0.4)]], [c[0] + L[0] * r * 0.55, c[1] - L[1] * r * 0.55]) });
    const G0 = lies("land"), ice = lies("ice");
    if (G0.length) { if (q > 60) g.with({ clip: ring(c, r, 180) }, () => g.poly([...G0, ...ice], { stroke: shade(look.sea, 0.28), thick: r * 0.016, alpha: 0.5 })); g.poly(G0, { fill: land }); if (q > 60) g.with({ clip: G0 }, () => { for (const [la, lo, h, wd, col, a] of [[-4, -62, 12, 13, look.sea, 0.42], [-25, -69, 26, 4.5, look.hull, 0.36], [-45, -70, 9, 4, look.hull, 0.3], [23, 10, 9, 26, look.hull, 0.45], [23, 45, 8, 11, look.hull, 0.45], [-25, 132, 9, 14, look.hull, 0.35], [36, -110, 8, 9, look.hull, 0.35], [40, 88, 7, 20, look.hull, 0.35], [55, -100, 8, 26, look.sea, 0.3], [58, 90, 8, 45, look.sea, 0.3], [1, 20, 8, 11, look.sea, 0.36], [-24, 20, 7, 6, look.hull, 0.35], [38, -82, 8, 7, look.sea, 0.3], [52, 20, 8, 18, look.sea, 0.28]]) { const b = cut(range(36, (i) => { const t = (i / 36) * TAU, k = 1 + 0.2 * wobble(i * 0.5, la + 90); return own(dir(clamp(la + h * k * Math.sin(t), -89, 89), lo + (wd * k * Math.cos(t)) / Math.max(0.3, Math.cos(rad(la))))); })); if (b?.length > 2) g.poly(b.map(page), { fill: col, alpha: a }); } }); }
    const lake = lies("lake"); if (lake.length) g.poly(lake, { fill: look.sea }); if (ice.length) g.poly(ice, { fill: shade(look.hull, 0.12) });
    if (q > 60) g.poly([...G0, ...ice], { stroke: look.edge, width: 0.9, alpha: 0.55 });
    if (grid > 0) g.line([...[-60, -30, 0, 30, 60].flatMap((la) => runs(range(121, (i) => dir(la, i * 3)))), ...range(12).flatMap((lo) => runs(range(51, (i) => dir(-75 + i * 3, lo * 30))))], { stroke: look.hull, width: 0.7, alpha: 0.3 * grid });
    if (clouds > 0) { g.with({ clip: ring(c, r, 180) }, () => { const lots = SWIRL.filter((x) => close(x[1])).map(([k, p]) => [k, runs(q > 700 ? through(p, 4) : p, 0.05)]).filter((x) => x[1].length), under = [-L[0] * r * 0.012, L[1] * r * 0.012];
      const tape = (p, th) => { const n = p.length - 1, e = p.map((a, i) => { const d = unit(sub(p[Math.min(i + 1, n)], p[Math.max(i - 1, 0)])), h = (th / 2) * Math.max(0, Math.sin((Math.PI * i) / n)) ** 0.6 * (0.78 + 0.22 * Math.sin((i / n) * 13 + n)); return [add(a, perp(d), h), add(a, perp(d), -h)]; }); return [...e.map((x) => x[0]), ...e.map((x) => x[1]).reverse()]; };
      const all = lots.flatMap(([k, rs]) => rs.filter(seen).map((p) => tape(p, r * 0.034 * k))); if (all.length) { if (q > 90) g.poly(all.map((p) => p.map((x) => add(x, under))), { fill: look.edge, alpha: 0.2 * clouds }); g.poly(all, { fill: look.hull, alpha: 0.88 * clouds }); } }); }
    if (deep > 0) { // the edge of night, softened by laying it down in several thin coats
      const dark = mix(look.edge, look.ground, 0.6), soft = 0.17, n = Math.round(clamp(q * soft * 0.5, 6, 26)), a = 1 - (1 - clamp(deep, 0, 0.985)) ** (1 / n), h = Math.max(1e-4, Math.hypot(L[0], L[1])), disc = ring([0, 0], 1, 120);
      let all = 0, lo = 1, hi = -1; for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) { const x = (lerp(vx0, vx1, i / 14) - c[0]) / r, y = (c[1] - lerp(vy0, vy1, j / 14)) / r, z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), k = Math.hypot(x, y) > 1 ? 1 / Math.hypot(x, y) : 1, v = (x * L[0] + y * L[1]) * k + z * L[2]; lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const pad = q > 700 ? 0.03 : 2;
      for (let i = 0; i < n; i++) { const s = soft * Math.sin(lerp(-1.5, 1.5, i / (n - 1))); if (s < lo - pad) continue; if (s > hi + pad) { all++; continue; } const m = Math.sqrt(1 - s * s), k = (-s * L[2]) / (m * h), at = (f) => { const x = (m * Math.cos(f)) / h, v = (m * Math.sin(f) * L[2]) / h; return [s * L[0] - x * L[1] - v * L[0], s * L[1] + x * L[0] - v * L[1]]; }; let d;
        if (k >= 1) { if (L[2] >= s) continue; d = [disc]; } else if (k <= -1) { const inner = range(90, (j) => at((j / 90) * TAU)); d = L[2] < 0 ? [inner] : [disc, inner]; } else { const f = Math.asin(k), e = range(61, (j) => at(lerp(f, Math.PI - f, j / 60))), z = e.at(-1), back = Math.atan2(-L[1], -L[0]), half = Math.acos(clamp(-(z[0] * L[0] + z[1] * L[1]) / h, -1, 1)); d = [[...e, ...range(61, (j) => polar(1, back + half * (1 - j / 30)))]]; }
        g.poly(d.map((x) => x.map(page)), { fill: dark, alpha: a, rule: "evenodd" }); }
      if (all) g.circle(c, r, { fill: dark, alpha: 1 - (1 - a) ** all });
      if (cities > 0 && q > 60) for (const [i, [la, lo]] of CITY.entries()) { const v = own(dir(la, lo)), k = -dot3(v, L); if (v[2] < 0.06 || k < 0.02) continue; const p = page(v), a2 = cities * clamp(k * 6) * clamp(v[2] * 4), z = r * 0.01; g.glow(p, z * 2.6, look.fire, 0.45 * a2); const m = q > 400 ? 42 : 9, sz = q > 400 ? 0.5 : 1; for (let j = 0; j < m; j++) g.circle(add(p, polar(z * 2 * hash(i * 9 + j, 62) ** 2, hash(i * 9 + j, 63) * TAU)), z * sz * (0.1 + 0.12 * hash(j, i)), { fill: look.fire, alpha: a2 * 0.9 }); }
    }
    if (air > 0) { const wd = r * 0.016; g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(look.air, 0)], [0.55, alpha(look.air, 0.16 * air)], [0.86, alpha(look.air, 0.5 * air)], [1, alpha(look.air, 0.95 * air)]], add(c, toSun, -wd * 0.98), r - wd) }); }
  });
}
/** The Sun, a plain bright disc in a wide glow. */
export function sun(g, look, c, r, { strength = 1 } = {}) { const w = mix(look.fire, "#fffaf0", 0.55); g.glow(c, r * 7, look.fire, 0.4 * strength).glow(c, r * 2.6, look.fire, 0.8 * strength); return g.circle(c, r, { fill: g.radial(c, r, [[0, w], [0.7, mix(w, look.fire, 0.3)], [1, look.fire]]) }); }

// ---- 7. Paths. Everything is computed from gravity, in page units, clockwise.
/** Free fall around a planet at [0, 0] whose pull is mu. near and far are the closest and farthest distance from its middle, top is the clock angle of the near point.
 *  Returns { period, a, e, at(t) → { p, v, r, clock, rot } with t in seconds since the near point (rot points a craft's nose along its motion), time(clock) → t, path(t0, t1, n) → points } */
export function orbit({ near, far = near, top = 0, mu = 1e6 }) {
  const a = (near + far) / 2, e = (far - near) / (far + near), n = Math.sqrt(mu / a ** 3), b = a * Math.sqrt(1 - e * e), period = TAU / n;
  const ecc = (M) => { let E = M + e * Math.sin(M); for (let i = 0; i < 14; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; };
  const put = (x, y) => { const s = rad(top); return [x * Math.sin(s) + y * Math.cos(s), -x * Math.cos(s) + y * Math.sin(s)]; }; // x toward the near point, y a quarter turn clockwise from it
  const at = (t) => { const E = ecc(t * n), k = 1 / (1 - e * Math.cos(E)), x = a * (Math.cos(E) - e), y = b * Math.sin(E), p = put(x, y), v = put(-a * n * Math.sin(E) * k, b * n * Math.cos(E) * k); return { p, v, r: Math.hypot(x, y), clock: top + (Math.atan2(y, x) * 180) / Math.PI + 360 * Math.round((E - Math.atan2(y, x)) / TAU), rot: (Math.atan2(v[0], -v[1]) * 180) / Math.PI }; };
  const time = (clk) => { const f = rad(clk - top), turns = Math.round(f / TAU), g0 = f - turns * TAU, E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(g0 / 2), Math.sqrt(1 + e) * Math.cos(g0 / 2)); return (E - e * Math.sin(E) + turns * TAU) / n; };
  return { a, b, e, near, far, period, at, time, path: (t0 = 0, t1 = period, m = 160) => { const A = ecc(t0 * n), B = ecc(t1 * n); return range(m + 1, (i) => { const E = lerp(A, B, i / m); return put(a * (Math.cos(E) - e), b * Math.sin(E)); }); } };
}
/** Step a craft through any forces: pull(p, t) → [ax, ay]. Returns states { p, v, t }, one per step. For flybys, several planets, or long gentle pushes. */
export function fly(p, v, pull, { dt = 0.1, steps = 600 } = {}) { const out = [{ p, v, t: 0 }]; let a = pull(p, 0); for (let i = 1; i <= steps; i++) { const h = add(v, a, dt / 2); p = add(p, h, dt); a = pull(p, i * dt); v = add(h, a, dt / 2); out.push({ p, v, t: i * dt }); } return out; }
/** Speed of a real circular orbit in kilometers a second, at a height in kilometers above the Earth. And how long one trip takes, in minutes. */
export const speed = (km) => Math.sqrt(398600 / (6371 + km));
export const lap = (km) => (TAU * Math.sqrt((6371 + km) ** 3 / 398600)) / 60;
/** The ship's path: a glowing orange line, brighter toward the end. o: { thick or width, alpha, color, tail 0-1 (how faint the start is), dash } */
export function trail(g, look, pts, { width = 2.4, thick, color = look.flame, alpha: a = 1, tail = 0.35, glow = 1, dash } = {}) {
  if (pts.length < 2) return g; const T = thick ?? width * g.px; if (glow && !dash) for (const [k, q] of [[8, 0.06], [4, 0.12]]) g.line(pts, { stroke: color, thick: T * k, alpha: q * glow * a, blend: "screen", cap: "butt" });
  if (dash) return g.line(pts, { stroke: color, thick: T, alpha: a, dash, cap: "butt" });
  const n = 14, m = pts.length - 1; for (let i = 0; i < n; i++) { const s = pts.slice(Math.floor((i * m) / n), Math.floor(((i + 1) * m) / n) + 1); if (s.length > 1) g.line(s, { stroke: mix(color, look.fire, 0.35 * (i / n) ** 3), thick: T, alpha: a * lerp(tail, 1, (i + 1) / n), cap: i === 0 || i === n - 1 ? "round" : "butt" }); }
  return g;
}
export { alpha, mix, shade, space };
