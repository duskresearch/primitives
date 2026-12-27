// A telescope with nothing to push on, and a heavy wheel inside it to push against. Whatever the wheel turns one way, the telescope turns the other, nine times slower here.
import { TAU, add, clamp, hash, lerp, phase, polar, range, smooth } from "../../engine/math.mjs";
import { alpha, frame, mix, panel, shade, space, stars } from "./parts.mjs";

const PITCH = 56, SP = Math.sin((PITCH * Math.PI) / 180), CP = Math.cos((PITCH * Math.PI) / 180), deg = Math.PI / 180;
const RATIO = 9; // how much harder the telescope is to turn than the wheel
const aimOf = (wheel) => -wheel / RATIO; // both started still, so the two turnings always cancel
const BAY = 50, IN = 46, X0 = -70, X1 = 60; // the instrument bay: outside and inside radius, back and front
const RIM = 43, TOP = 14;
const SIGHTS = [{ a: 0, kind: "star" }, { a: 60, kind: "galaxy" }, { a: 118, kind: "planet" }, { a: 176, kind: "pair" }, { a: -48, kind: "cloud" }];
const ringPts = (r, a0, a1, n, z) => range(n, (i) => { const a = lerp(a0, a1, i / (n - 1)); return [r * Math.cos(a), r * Math.sin(a), z]; });
const circ = (r, n = 72) => range(n, (i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]);

/** A thick ring standing on z0, with only the lines that can be seen: the near edge of its foot, its two sides, and the far edge of the hole. */
function drum(w, R, r, z0, z1, color, layer, { rim, width = 1.1 } = {}) {
  const N = 96, { g } = w, dir = (i) => [Math.cos((i / N) * TAU), Math.sin((i / N) * TAU)], pts = (q, z) => range(N, (i) => { const d = dir(i); return w.p([q * d[0], q * d[1], z]); });
  w.extrude({ shape: circ(R, N), holes: [circ(r, N)], h: z1 - z0, at: [0, 0, z0], color, smooth: true, rim, edge: null, layer });
  w.paint([0, 0, z1], () => {
    const top = pts(R, z1), hole = pts(r, z1), foot = pts(R, z0), floor = pts(r, z0), near = range(N, (i) => w.faces([...dir(i + 0.5), 0])), out = [], far = [], o = { stroke: w.g.look?.edge ?? "#050912", width };
    range(N, (i) => { const j = (i + 1) % N; (near[i] ? out : far).push(near[i] ? [foot[i], foot[j]] : [floor[i], floor[j]]); if (near[i] !== near[j]) out.push([foot[j], top[j]]); });
    g.with({ clip: hole }, () => g.line(far, { ...o, width: width * 0.8 })); g.line([...out, [...top, top[0]]], o).line([...hole, hole[0]], { ...o, width: width * 0.9 });
  }, { layer: layer + 0.01 });
}
/** The wheel and its motor, standing on z = 0 of any space. spin is the wheel's angle and still the motor's, in degrees. L is the first layer it may use. */
function wheel(w, look, { spin, still = 0, L = 2, marks = 1 }) {
  const a = spin * deg, b = still * deg, { g } = w, brass = look.foil, copper = mix(look.foil, look.flame, 0.5);
  const hole = (k) => { const u = a + (k / 5) * TAU + 0.16, v = a + ((k + 1) / 5) * TAU - 0.16; return [...ringPts(33, u, v, 12, 0), ...ringPts(23, v - 0.05, u + 0.05, 9, 0)].map(([x, y]) => [x, y]); };
  w.extrude({ shape: circ(35.6), holes: [circ(18, 40), ...range(5, hole)], h: 3, at: [0, 0, 5], color: shade(brass, -0.12), smooth: true, layer: L });
  drum(w, 20.4, 17, 2, 13, look.steel, L + 0.1);
  range(12, (i) => { const u = a + (i / 12) * TAU, v = u + TAU / 12 - 0.03; w.face([...ringPts(19.9, u, v, 6, 13.1), ...ringPts(17.4, v, u, 6, 13.1)], { color: i % 2 ? look.char : shade(look.steel, 0.35), normal: [0, 0, 1], layer: L + 0.12, width: 0.8 }); });
  // the motor: six iron teeth wound with copper wire, bolted to the ship
  const teeth = range(6, (i) => { const c = b + (i / 6) * TAU, at = (r, q) => [r * Math.cos(c + q), r * Math.sin(c + q)]; return [at(5, -0.42), at(12.6, -0.12), at(13, -0.36), at(15.9, -0.33), at(16.1, 0), at(15.9, 0.33), at(13, 0.36), at(12.6, 0.12), at(5, 0.42)]; }).flat();
  w.extrude({ shape: teeth, h: 1.4, at: [0, 0, 11.4], color: shade(look.steel, -0.2), layer: L + 0.2 });
  range(6, (i) => { const c = b + (i / 6) * TAU, e = [Math.cos(c), Math.sin(c)], n = [-e[1], e[0]], q = (r, k) => [e[0] * r + n[0] * k, e[1] * r + n[1] * k, 13]; w.face([q(6.4, -3.1), q(12.3, -3.5), q(12.3, 3.5), q(6.4, 3.1)], { color: copper, normal: [0, 0, 1], layer: L + 0.24, width: 0.9 }); w.line(range(7, (j) => { const r = lerp(7.2, 11.5, j / 6); return [q(r, -3.1), q(r, 3.1)]; }), { stroke: shade(copper, -0.45), width: 0.7, alpha: 0.8, layer: L + 0.26 }); });
  w.cylinder({ r: 5.4, h: 2.2, at: [0, 0, 12.6], color: look.steel, n: 36, layer: L + 0.3 }).cylinder({ r: 2.2, h: 1, at: [0, 0, 14.8], color: look.char, n: 6, layer: L + 0.32 });
  range(3, (i) => { const c = b + (i / 3) * TAU + 0.5; w.dot([3.8 * Math.cos(c), 3.8 * Math.sin(c), 14.9], 1.6, look.char, { layer: L + 0.33 }); });
  // the rim, where nearly all of the weight is
  drum(w, RIM, 34.6, 1, TOP, brass, L + 0.4, { rim: 0.05, width: 1.3 });
  if (marks) { w.line(range(48, (i) => { const c = a + (i / 48) * TAU, l = i % 4 ? 41.2 : 39.6; return [[l * Math.cos(c), l * Math.sin(c), TOP + 0.1], [42.6 * Math.cos(c), 42.6 * Math.sin(c), TOP + 0.1]]; }), { stroke: shade(brass, -0.55), width: 0.9, alpha: 0.85, layer: L + 0.42 });
    w.face([...ringPts(42.7, a - 0.2, a + 0.2, 8, TOP + 0.15), ...ringPts(35, a + 0.2, a - 0.2, 8, TOP + 0.15)], { color: look.flame, normal: [0, 0, 1], layer: L + 0.44, width: 1 }); }
}
/** Half of the bay's round wall. lo is the lower half, which stays. The upper half lifts away. */
function halfWall(f, look, up, L, lift = 0) {
  const n = 26, S = up ? 0 : Math.PI, out = look.hull, inn = mix(look.char, look.steel, 0.2), q = (x, r, a) => [x, r * Math.cos(a), r * Math.sin(a) + lift];
  for (let i = 0; i < n; i++) { const a = S + (i / n) * Math.PI, b = a + Math.PI / n, m = (a + b) / 2, N = [0, Math.cos(m), Math.sin(m)];
    if (f.faces(N)) { const c = f.tone(N, out, 0.12); f.face([q(X0, BAY, a), q(X1, BAY, a), q(X1, BAY, b), q(X0, BAY, b)], { fill: c, edge: c, stroke: c, width: 1.2, layer: L + 0.2 }); } else if (!up) { const c = f.tone(N.map((v) => -v), inn); f.face([q(X0, IN, a), q(X1, IN, a), q(X1, IN, b), q(X0, IN, b)], { fill: c, edge: c, stroke: c, width: 1.2, layer: L }); } }
  const seen = (a) => f.faces([0, Math.cos(a), Math.sin(a)]), arcAt = (x, r) => { const p = range(27, (i) => S + (i / 26) * Math.PI).filter(seen); return p.map((a) => q(x, r, a)); };
  for (const x of [X0, -36, 26, X1]) { const p = arcAt(x, BAY + 0.1); if (p.length > 1) f.line(p, { stroke: look.edge, width: x === X0 || x === X1 ? 1.2 : 0.8, alpha: x === X0 || x === X1 ? 1 : 0.55, layer: L + 0.24 }); }
  // silhouette edge, and a rail for gloved hands
  const sil = range(181, (i) => S + (i / 180) * Math.PI).find((a, i, l) => i && seen(a) !== seen(l[i - 1])); if (sil) f.line([q(X0, BAY, sil), q(X1, BAY, sil)], { stroke: look.edge, width: 1.3, layer: L + 0.24 });
  for (const a of up ? [0.6, 2.54] : [Math.PI + 0.5, TAU - 0.5]) if (seen(a)) f.line([q(-28, BAY + 2.4, a), q(18, BAY + 2.4, a)], { stroke: look.edge, thick: 3, layer: L + 0.26 }).line([q(-28, BAY + 2.4, a), q(18, BAY + 2.4, a)], { stroke: look.foil, thick: 1.9, layer: L + 0.27 });
  if (up) f.line([[q(X0, BAY, 0), q(X1, BAY, 0)], [q(X0, BAY, Math.PI), q(X1, BAY, Math.PI)]], { stroke: look.edge, width: 1.2, layer: L + 0.25 });
  else for (const k of [-1, 1]) f.face([[X0, k * IN, 0], [X1, k * IN, 0], [X1, k * BAY, 0], [X0, k * BAY, 0]], { color: shade(look.foil, 0.1), normal: [0, 0, 1], width: 1.1, layer: L + 0.3 });
}
function telescope(w, look, { aim, spin, cover }) {
  const f = frame(w, { turn: [["z", aim]] }), ahead = Math.sin(aim * deg) < 0, tubeL = ahead ? 4 : -1, tailL = ahead ? -1 : 4, tube = (x, profile, color, creases, L, o = {}) => f.lathe({ at: [x, 0, 0], axis: "x", profile, color, creases, n: 64, gloss: 0.2, layer: L, ...o });
  halfWall(f, look, false, 0);
  const half = (x, k) => f.face([...range(25, (i) => { const a = Math.PI + (i / 24) * Math.PI; return [x, IN * Math.cos(a), IN * Math.sin(a)]; })], { color: mix(look.char, look.steel, 0.35), normal: [k, 0, 0], solid: true, layer: 0.05 }); half(X0 + 1, 1); half(X1 - 1, -1);
  // the beam the motor is bolted to
  f.box({ size: [15, 91, 5], at: [0, 0, -6], color: look.steel, layer: 1 }).box({ size: [118, 9, 4], at: [-4, 0, -7], color: shade(look.steel, -0.2), layer: 0.9 }); for (const y of [-38, 38]) for (const x of [-4, 4]) f.dot([x, y, -0.8], 1.8, look.char, { layer: 1.1 });
  wheel(w, look, { spin, still: aim, L: 2 });
  // the long tube with its mirror and door, and the round tail
  const wallAt = (x, k, L) => { if (!f.faces([k, 0, 0])) return; const o = (r) => range(48, (i) => [x, r * Math.cos((i / 48) * TAU), r * Math.sin((i / 48) * TAU)]); f.face(o(BAY), { color: look.steel, normal: [k, 0, 0], layer: L, width: 1.2 }).face(o(34), { color: shade(look.steel, -0.3), normal: [k, 0, 0], layer: L + 0.01, width: 0.9 }); range(20, (i) => { const a = ((i + 0.5) / 20) * TAU; f.dot([x, 43 * Math.cos(a), 43 * Math.sin(a)], 1.3, look.char, { layer: L + 0.02 }); }); };
  wallAt(X1, -1, tubeL + 0.4); wallAt(X0, 1, tailL + 0.4);
  tube(X1, [[50, 0], [50, 4], [40, 9]], look.steel, [1], tubeL - 0.1); tube(X1 + 9, [[40, 0], [40, 117]], look.hull, [], tubeL, { open: ahead });
  if (!ahead) tube(X1 + 126, [[40, 0], [42.6, 0]], shade(look.hull, -0.1), [], tubeL - 0.06); tube(X1 + 126, [[42.6, 0], [42.6, 7]], look.hull, [], tubeL + (ahead ? 0.05 : -0.05), { open: ahead }); // the lip, a piece of its own
  for (const [x, l, c] of [[34, 5, look.steel], [62, 14, look.char], [100, 4, look.foil]]) tube(X1 + x, [[40.5, 0], [40.5, l]], c, [], tubeL + 0.1, { gloss: 0.35 });
  const hinge = [X1 + 133, 0, 41], d = [Math.cos(1.78), 0, Math.sin(1.78)], N = [-d[2], 0, d[0]], door = (r) => range(40, (i) => { const a = (i / 40) * TAU; return [hinge[0] + d[0] * (43 + r * Math.cos(a)), r * Math.sin(a), hinge[2] + d[2] * (43 + r * Math.cos(a))]; });
  const face = f.faces(N) ? N : N.map((v) => -v); for (const y of [-9, 9]) f.tube({ points: [[X1 + 128, y, 39], [hinge[0] + d[0] * 4, y, hinge[2] + d[2] * 4]], r: 2, color: look.steel, layer: tubeL + 0.25 }); f.face(door(42), { color: look.hull, normal: face, layer: tubeL + (ahead ? 0.3 : -0.3) }).face(door(35), { color: mix(look.steel, look.char, 0.5), normal: face, layer: tubeL + (ahead ? 0.31 : -0.29) });
  tube(X0 - 20, [[30, 0], [44, 4], [50, 14], [50, 20]], look.steel, [1, 2], tailL);
  // solar wings on both sides
  for (const k of [-1, 1]) { const near = k * Math.cos(aim * deg) < 0, L = near ? 1.6 : -0.6; f.tube({ points: [[0, k * BAY, -12], [0, k * (BAY + 26), -12]], r: 2.2, color: look.steel, layer: L }); panel(f, look, [0, k * (BAY + 24), -12], [0, k, 0], [1, 0, 0], 122, 58, { n: 4, layer: L + 0.05 }); }
  if (cover < 0.999) halfWall(f, look, true, 6, 900 * cover ** 2);
  return f;
}
/** A flat arrow bent around the z axis, lying in the plane at height z. */
function bent(g, p3, r, z, a0, a1, color, { w = 2.4, head = 2.6, a = 1 } = {}) {
  const s = Math.sign(a1 - a0), h = Math.min(Math.abs(a1 - a0) * 0.6, (w * head) / r), b = a1 - s * h, n = Math.max(6, Math.ceil(Math.abs(b - a0) / 0.08)); if (Math.abs(a1 - a0) < 0.02 || a <= 0) return;
  const pts = [...ringPts(r + w / 2, a0, b, n, z), ...ringPts(r + w * 1.35, b, b, 1, z).slice(0, 0), [(r + w * 1.4) * Math.cos(b), (r + w * 1.4) * Math.sin(b), z], [r * Math.cos(a1), r * Math.sin(a1), z], [(r - w * 1.4) * Math.cos(b), (r - w * 1.4) * Math.sin(b), z], ...ringPts(r - w / 2, b, a0, n, z)].map(p3);
  g.poly(pts, { fill: color, stroke: "#050912", width: 1.2, alpha: a, join: "round" });
}
/** What is out there. on goes from a point of light to a picture, as the telescope lines up. */
function sight(g, look, kind, c, on, k = 1) {
  const r = 30 * k * on, dot = (p, q, col, a = 1) => g.circle(add(c, p), q, { fill: col, alpha: a }); g.glow(c, lerp(16, 60, on) * k, look.fire, 0.35 + 0.35 * on);
  if (on > 0.02) g.with({ alpha: smooth(on) }, () => {
    if (kind === "star") for (const [a, l] of [[0.35, 1.7], [0.35 + Math.PI / 2, 1.7]]) for (const s of [0, Math.PI]) g.poly([add(c, polar(r * 0.09, a + s + Math.PI / 2)), add(c, polar(r * l, a + s)), add(c, polar(r * 0.09, a + s - Math.PI / 2))], { fill: look.fire }); // four spikes, from the four thin arms that hold the small mirror
    if (kind === "galaxy") { g.ellipse(c, r * 1.35, r * 0.74, { fill: g.radial(c, r * 1.35, [[0, alpha(look.fire, 0.75)], [0.4, alpha(look.air, 0.3)], [1, alpha(look.air, 0)]]) }, -0.4); range(150, (i) => { const u = hash(i, 21), a = u * 5.2 + (i % 2) * Math.PI + 0.55 * (hash(i, 22) - 0.5), q = r * (0.16 + 1.12 * u), x = q * Math.cos(a), y = q * 0.55 * Math.sin(a), co = Math.cos(-0.4), si = Math.sin(-0.4); dot([x * co - y * si, x * si + y * co], (0.5 + 0.9 * hash(i, 23)) * k * (1.2 - 0.5 * u), hash(i, 24) > 0.7 ? look.fire : look.air, 0.9); }); }
    if (kind === "planet") { const ring = (a0, a1) => { for (const [q, t, col] of [[1.55, 0.16, look.foil], [1.28, 0.2, look.hull]]) g.line(range(30, (i) => { const a = lerp(a0, a1, i / 29), x = r * q * Math.cos(a), y = r * q * 0.3 * Math.sin(a); return add(c, [x * 0.94 - y * -0.34, x * -0.34 + y * 0.94]); }), { stroke: col, thick: r * t, cap: "butt" }); }; ring(Math.PI - 0.08, TAU + 0.08); g.circle(c, r * 0.82, { fill: g.linear(add(c, [-r * 0.6, -r * 0.6]), add(c, [r * 0.6, r * 0.6]), [[0, shade(look.fire, 0.1)], [0.5, look.foil], [1, shade(look.foil, -0.6)]]), stroke: look.edge, width: 1 }); ring(-0.08, Math.PI + 0.08); }
    if (kind === "pair") { g.glow(add(c, [-r * 0.5, -r * 0.2]), r * 1.3, look.flame, 0.7).glow(add(c, [r * 0.62, r * 0.3]), r, look.air, 0.8); dot([-r * 0.5, -r * 0.2], r * 0.42, mix(look.flame, look.fire, 0.55)); dot([r * 0.62, r * 0.3], r * 0.24, look.air); }
    if (kind === "cloud") { range(26, (i) => { const a = hash(i, 31) * TAU, q = r * (0.35 + 0.85 * hash(i, 32)); const m = add(c, [q * Math.cos(a), q * 0.8 * Math.sin(a)]), R = r * (0.6 + 0.6 * hash(i, 33)), col = [look.flame, look.sea, look.air][i % 3]; g.circle(m, R, { fill: g.radial(m, R, [[0, alpha(col, 0.34)], [0.5, alpha(col, 0.16)], [1, alpha(col, 0)]]) }); }); range(9, (i) => dot([r * 1.3 * (hash(i, 34) - 0.5), r * 1.1 * (hash(i, 35) - 0.5)], 1.6 * k, look.hull)); }
  });
  if (on < 0.98) g.circle(c, (3.4 - 1.4 * on) * k, { fill: look.hull, alpha: 1 - smooth(clamp(on * 1.6)) });
}

export default {
  ask: "In space there is nothing to push against. So how does a telescope turn to look at another star?",
  opening: { wheel: 0, cover: 1, push: 0, spin: 0, line: 0, trio: 0, all: 0 },
  frame: [-240, -330, 660, 500], tall: [-215, -330, 460, 560],
  title: { set: { wheel: -162 }, frame: [-100, -128, 300, 214], tall: [-104, -175, 230, 300], at: "bl", room: [0.37, -0.17, 1.17, 0.76], tallRoom: [0, 0.05, 1, 0.76] },
  beats: [
    { say: "A space telescope is looking at one star. Now it has to turn to another. Out here there is no road, water or air to push on.", set: { cover: 0, line: 1 }, frame: [-110, -290, 480, 440], tall: [-115, -400, 400, 560], at: "l" },
    { say: "So it carries a heavy wheel to push against.", size: "l", set: { cover: 1, wheel: -20 }, frame: [-100, -80, 176, 150], tall: [-62, -84, 124, 150], at: "l" },
    { say: "Copper coils in its motor push the wheel around one way. The wheel pushes back on the coils with the same strength, the other way.", set: { wheel: -70, push: 1 }, frame: [-34, -36, 68, 52], tall: [-23, -36, 46, 54], at: "bl" },
    { say: "The coils are bolted to the telescope, so the whole telescope turns. It is much heavier than the wheel, so it turns much slower.", set: { wheel: -306, spin: 1, line: 1 }, frame: [-125, -250, 420, 380], tall: [-140, -400, 400, 575], at: "r" },
    { say: "Then the motor brakes the wheel. That push works both ways too, so the wheel and the telescope stop together. The new star turns out to be a galaxy.", set: { wheel: -540, line: 1 }, frame: [-160, -305, 440, 410], tall: [-150, -400, 400, 565], at: "r" },
    { say: "One wheel swings the telescope left and right. Two more, facing other ways, tip it and roll it. It can turn any way it likes by pushing on its own wheels.", set: { wheel: -540, trio: 1 }, frame: [-200, -200, 346, 312], tall: [-146, -300, 292, 425], at: "l" },
  ],
  play: { say: "One of these lights is really two stars. Drag the rim of the wheel around and around until you find it.", at: "bl", set: { wheel: -1062, all: 1, trio: 0 }, frame: [-320, -300, 640, 510], tall: [-268, -530, 536, 745] },
  handles: [{ key: "wheel", min: -1640, max: 520, label: "Turn of the wheel, in degrees", value: (s) => { const aim = aimOf(s.wheel), q = SIGHTS.find((v) => Math.abs(((((aim - v.a) % 360) + 540) % 360) - 180) < 2.6), seen = { star: "a bright star", galaxy: "a galaxy", planet: "a planet with rings", pair: "two stars side by side", cloud: "a glowing cloud of gas" }; return `The telescope ${q ? `has found ${seen[q.kind]}` : "points at dark sky"}, ${Math.round((((aim % 360) + 360) % 360))} degrees around from where it began`; }, from: 7, at: (s) => { const a = s.wheel * deg; return [39 * Math.cos(a), -(39 * Math.sin(a) * SP + TOP * CP)]; },
    drag: (p, s) => { const a = Math.atan2(-(p[1] + TOP * CP) / SP, p[0]) / deg, d = ((((a - s.wheel) % 360) + 540) % 360) - 180; return clamp(s.wheel + d, -1640, 520); } }],
  draw(g, s, env) {
    const { look } = env, aim = aimOf(s.wheel), R = env.tall ? 256 : 300, k = env.tall ? 1.1 : 1.25, dirOf = (a) => [Math.cos(a * deg), -Math.sin(a * deg) * SP], at = (a, r = R) => [r * dirOf(a)[0], r * dirOf(a)[1]];
    stars(g, look, { n: 150, seed: 8 });
    // ---- the sky: lights to look at, and the light that comes in when the telescope is on one
    SIGHTS.forEach((q, i) => {
      const show = i < 2 ? 1 : s.all, on = show * phase(2.6 - Math.abs(((aim - q.a + 540) % 360) - 180), 0, 2.1) * (s.trio ? 1 - s.trio : 1); if (show <= 0) return;
      const c = at(q.a), d = dirOf(q.a), L = Math.hypot(...d), u = [d[0] / L, d[1] / L], n = [-u[1], u[0]], wide = 37 * lerp(1, 0.86, Math.abs(u[1])), m = at(q.a, 150);
      if (on > 0) g.poly([add(add(c, u, 500), n, wide), add(add(c, u, 500), n, -wide), add(m, n, -wide), add(m, n, wide)], { fill: g.linear(add(c, u, 260), m, [[0, alpha(look.fire, 0)], [0.5, alpha(look.fire, 0.16)], [1, alpha(look.fire, 0.36)]]), alpha: on });
      if (s.trio < 1) g.with({ alpha: (1 - s.trio) * show }, () => sight(g, look, q.kind, c, on, k));
    });
    if (s.line > 0 && s.trio < 1) { const a = s.line * phase(Math.abs(aim), 2, 12); g.line([at(0, 150), at(0, R - 18)], { stroke: look.hull, width: 1.3, dash: [3, 6], alpha: 0.6 * a }); }
    // ---- the telescope
    const w = space(g, { yaw: 0, pitch: PITCH, light: [-0.6, -0.5, 0.8] }), p3 = (q) => w.p(q);
    telescope(w, look, { aim, spin: s.wheel, cover: s.cover });
    const away = (1 - smooth(clamp(s.trio * 1.25))) * 420;
    if (s.trio > 0) { const up = 34;
      for (const [x, turn, L] of [[-97 - away, 240, 20], [97 + away, 330, 30]]) { const f = frame(w, { at: [x, 0, up], turn: [["y", 90], ["z", turn]] }); f.cylinder({ r: 9, h: 20, at: [0, 0, -18], color: look.steel, n: 36, layer: L - 1 }); wheel(f, look, { spin: 40 - 500 * (1 - s.trio), L }); } }
    w.done();
    // ---- the two pushes at the gap, equal and opposite
    if (s.push > 0) { const b = aim * deg, len = 7 * smooth(clamp(s.push * 1.6 - 0.6)); if (len > 0.4) for (let i = 0; i < 6; i++) { const a = b + ((i + 0.5) / 6) * TAU; bent(g, p3, 22.6, 9.5, a + len / 45, a - len / 45, look.flame, { w: 1.5 }); bent(g, p3, 11.4, 14, a - len / 23, a + len / 23, look.air, { w: 1.5 }); } }
    // ---- how far each one turns in the same time
    if (s.spin > 0) { const e = smooth(clamp(s.spin * 1.4 - 0.4)), dA = 31 * e, a0 = aim * deg; bent(g, p3, 53, TOP, (s.wheel - 24) * deg + dA * RATIO * deg, (s.wheel - 24) * deg, look.flame, { w: 5 }); bent(g, p3, 222, 0, a0 - dA * deg, a0, look.air, { w: 5, a: e }); }
  },
  notes: {
    answer: "It pushes on a wheel of its own. A motor inside the telescope spins a heavy wheel one way, and the wheel pushes back on the motor with the same strength. The motor is bolted down, so the whole telescope slowly turns the other way. When the motor brakes the wheel, the telescope stops too.",
    meet: [
      ["A cordless drill", "Pull the trigger and the drill twists in your hand. The motor turns the bit one way, and the bit pushes the drill the other way."],
      ["The Hubble telescope", "It has four wheels of about 45 kilograms (100 pounds) each. The electricity that spins them comes from sunlight, so turning uses no fuel."],
      ["The Kepler telescope", "It started with four wheels, and by 2013 two had failed. Engineers kept it steady by using the light push of sunshine as a third."],
      ["The space station", "It holds itself steady with four big wheels of a similar kind, which spin all the time and are tilted when it needs to turn."],
    ],
    number: ["15 min", "How long the Hubble telescope takes to turn a quarter circle. That is as fast as the minute hand of a clock."],
    wrong: ["A spacecraft needs its engines to turn around.", "It only needs something to push on, and that can be a wheel inside it. The wheel can't change the ship's path. An engine can, and so can sunlight on a sail."],
    about: { name: "Reaction wheel", wiki: "https://en.wikipedia.org/wiki/Reaction_wheel" }, see: ["motion/angular-momentum", "motion/action-and-reaction", "motion/gyroscope", "spaceflight/solar-sail"],
  },
};
