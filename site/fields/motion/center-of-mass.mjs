// One hammer. Thrown, one point in it flies a clean arc. Set on an edge, it balances there. Pushed past the end of a table, it tips when that same point has nothing under it.
// Everything is worked out from the shapes: steel 7.85, ash 0.7 and brass 8.5 grams per cubic cm. It is a workshop hammer with a 1 kg head on a 250 g handle. 1 unit is 1 cm, times are seconds.
import { clamp, hash, lerp, phase, range, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space, turned } from "../../engine/solid.mjs";
import { G, force } from "./parts.mjs";

// ---- The head is the outline of the hammer of free fall at workshop size: [along the head, along the handle]. u is the distance along the handle from the end that sits in the head.
const K = 0.69, DEEP = 5.6 * K, HEAD = [[-10, 0], [-10, -5.6], [-5.8, -5.6], [-4.9, -4.9], [3, -4.9], [7.5, -3.6], [11.5, -1.3], [11.5, -0.7], [7, -0.5], [3, -0.4], [-4.9, -0.6], [-5.8, 0]].map((p) => p.map((v) => v * K));
const solid = (p, rho) => { let m = 0, z = 0; for (let i = 1; i < p.length; i++) { const v = Math.PI * ((p[i - 1][0] + p[i][0]) / 2) ** 2 * (p[i][1] - p[i - 1][1]) * rho; m += v; z += (v * (p[i - 1][1] + p[i][1])) / 2; } return [m, z / m]; };
const LONG = 37.3, ASH = (() => { const raw = [[1.2, 0], [1.3, DEEP], [1.2, 8], [1.23, 12], [1.45, 19], [1.72, 25.5], [1.63, 30], [1.95, 34], [1.8, 36], [1.05, 37], [0.1, LONG]], k = Math.sqrt(250 / solid(raw, 0.7)[0]); return raw.map(([r, z]) => [r * k, z]); })(), [woodM, woodU] = solid(ASH, 0.7);
const [headM, headU, headX, WIDE] = (() => { let A = 0, X = 0, Z = 0; HEAD.forEach((a, i) => { const b = HEAD[(i + 1) % HEAD.length], c = a[0] * b[1] - b[0] * a[1]; A += c / 2; X += ((a[0] + b[0]) * c) / 6; Z -= ((a[1] + b[1]) * c) / 6; }); const eye = solid(ASH.slice(0, 2), 7.85), H = 1000 + eye[0]; return [1000, ((Z / A) * H - eye[1] * eye[0]) / 1000, ((X / A) * H) / 1000, H / (Math.abs(A) * 7.85)]; })();
const HALF = WIDE / 2, RING = { r: 3.4, hole: 2.35, h: 2.6 }, brassM = Math.PI * (RING.r ** 2 - RING.hole ** 2) * RING.h * 8.5, ALL = headM + woodM, BARE = (headM * headU + woodM * woodU) / ALL, SIDE = (headX * headM) / ALL;
const GRIP = ASH.slice(1), FINE = through(GRIP, 3).map(([r, z]) => [Math.max(0.05, r), z]), rad = (z) => { const i = Math.max(1, FINE.findIndex((p) => p[1] >= z)); return lerp(FINE[i - 1][0], FINE[i][0], clamp((z - FINE[i - 1][1]) / (FINE[i][1] - FINE[i - 1][1]))); };
/** The balance point along the handle, with the ring at u. The ring counts as it slides on over the end. */
const onto = (u) => clamp((LONG + 2 - u) / 4) * brassM, center = (u) => (ALL * BARE + onto(u) * u) / (ALL + onto(u));
/** How far the ring has to be out so that it clears the end of the table. h is where the head lies: 0 is the table's end. */
const ringOut = (s) => Math.max(s.ring, RING.h / 2 + 0.5 - s.h), past = (s) => s.h + center(ringOut(s));
/** Let go at time 0 with the point c past the end of the table. It turns about that end, slides off at 34 degrees, and falls. */
function fall(h, u, t) {
  const c = h + center(u), m = onto(u), M = ALL + m, uc = center(u), k2 = (headM * ((headU - uc) ** 2 + 2.3) + woodM * ((woodU - uc) ** 2 + 104) + m * ((u - uc) ** 2 + 4)) / M;
  if (c <= 0 || t <= 0) return { x: c, z: HALF, a: 0 };
  const dt = 1 / 400, put = (a) => [c * Math.cos(a) + HALF * Math.sin(a), HALF * Math.cos(a) - c * Math.sin(a)]; let a = 0, v = 0, q = 0;
  while (q < t && a < 0.6) { v += (dt * G * (c * Math.cos(a) + HALF * Math.sin(a))) / (k2 + c * c + HALF * HALF); a += v * dt; q += dt; }
  const [x, z] = put(a); if (a < 0.6) return { x, z, a }; const r = t - q; return { x: x + z * v * r, z: z - x * v * r - (G * r * r) / 2, a: a + v * r };
}
// ---- The throw: up 90 cm and down again in 0.86 s, two and a half turns, thirteen flashes. It ends over a brass knife edge.
const END = [-45, 12], flight = (q) => ({ x: END[0] - 220 * (1 - q), z: END[1] + 360 * q * (1 - q), rot: 90 - 900 * (1 - q) }), SHOTS = 12, EDGE = END[1] + SIDE - rad(BARE);

/** The hammer with its balance point at `at`. rot: how far it has tumbled, roll: turned about its own handle, u: where the ring is, pale: a print of it. */
function tool(w, look, { at, rot, roll = 0, u = 99, pale = 0, n = 30 }) {
  const T = [["z", roll], ["y", rot]], uc = u < 90 ? center(u) : BARE, put = (p) => turned([p[0] - SIDE, p[1], p[2] - uc], T).map((v, i) => v + at[i]), tint = (c) => mix(c, look.ground, pale), up = Math.cos((rot * Math.PI) / 180) > -0.09 ? 1 : -1, edge = pale ? { edge: mix(look.edge, look.ground, pale * 0.8) } : {};
  w.extrude({ shape: HEAD, h: WIDE, axis: "y", turn: T, at: put([0, -HALF, 0]), color: tint(look.steel), gloss: 0.5, ...edge });
  if (!pale) for (const q of [-1, 1]) if (w.faces(turned([0, q, 0], T))) w.decal(put([-0.7, q * HALF, DEEP * 0.5]), turned([0, 0, 1], T), turned([-q, 0, 0], T), (g) => g.type("1000", [0.08, 0.08], 1.08, { fill: shade(look.steel, 0.5), weight: 600 }).type("1000", [0, 0], 1.08, { fill: shade(look.steel, -0.55), weight: 600 }), { layer: 0.5 });
  const all = pale ? GRIP : FINE, cut = clamp(u - RING.h / 2, DEEP + 0.4, LONG), near = [...all.filter((p) => p[1] < cut - 0.05), [rad(cut), cut]], far = [[rad(cut), cut], ...all.filter((p) => p[1] > cut + 0.05)];
  const wood = (profile, layer) => w.lathe({ profile, n, turn: T, at: put([0, 0, 0]), color: tint(look.wood), gloss: 0.35, layer, open: u < 90, ...edge });
  if (cut >= LONG) wood(all, 2 * up); else { wood(far, up > 0 ? 2 : -4); wood(near, up > 0 ? 4 : -2); }
  if (u < 90) w.cylinder({ at: put([0, 0, u - RING.h / 2]), turn: T, r: RING.r, inner: RING.hole, h: RING.h, color: tint(look.brass), ...edge, gloss: 0.6, rim: 0.12, layer: 3 * up });
  return put;
}
/** The point to watch. */
const point = (g, look, p, r = 1.25, a = 1) => g.with({ alpha: a }, () => g.circle(p, r * 1.45, { fill: look.cream, stroke: look.edge, width: 1 }).circle(p, r, { fill: look.marble, stroke: shade(look.marble, -0.5), width: 0.9 }));
/** The table: a thick top that ends at x = 0, with centimeters cut into its front edge, counted from the end. */
function table(g, look, w, z) {
  const deep = 24, th = 5.5, L = 420, f = -deep / 2; w.box({ at: [-L / 2, 0, z - th], size: [L, deep, th], color: look.wood }).done();
  g.line(range(44, (i) => { const y = f + 1 + hash(i, 3) * (deep - 2), x = -hash(i, 4) * 190, l = 14 + hash(i, 5) * 46; return [w.p([Math.min(-1, x), y, z]), w.p([x - l, y + (hash(i, 6) - 0.5) * 0.5, z])]; }), { stroke: shade(look.wood, -0.3), width: 0.8, alpha: 0.6 });
  g.line(range(9, (i) => { const x = -13 - i * 20, y = z - 4.9 - hash(i, 9) * 0.35; return [w.p([x, f, y]), w.p([x - 15, f, y])]; }), { stroke: shade(look.wood, -0.5), width: 0.7, alpha: 0.6 });
  g.line(range(100, (i) => [w.p([-i - 1, f, z]), w.p([-i - 1, f, z - ((i + 1) % 10 ? ((i + 1) % 5 ? 0.9 : 1.4) : 2.1)])]), { stroke: look.edge, width: 0.9 });
  range(9, (i) => w.decal([-i * 10 - 10, f, z - 3.5], [1, 0, 0], [0, 0, -1], (g) => g.type(String(i * 10 + 10), [0, 0], 1.7, { fill: look.edge, weight: 600 }))); w.done();
}
/** A brass knife edge on a turned foot. It stands on the table under the place where the hammer comes down. */
function stand(g, look, w, z) {
  const x = END[0], top = EDGE - 2.3; w.shadow([x + 0.8, 0, z], 5.6, 5.6, 0.45);
  w.lathe({ at: [x, 0, z], profile: [[0.05, 0], [4.3, 0], [4.4, 0.35], [4.1, 0.8], [2.2, 1.3], [1.15, 2], [0.85, 3.2], [0.8, top - 1.3], [1.2, top - 0.9], [1.25, top - 0.5], [0.95, top]], n: 40, color: look.brass, gloss: 0.6 });
  w.extrude({ shape: [[-1.15, 0], [1.15, 0], [0, -2.3]], h: 4.4, axis: "y", at: [x, -2.2, z + top], color: look.brass, gloss: 0.6, layer: 1 }).done();
}
const page = (s, [x, y, z]) => { const p = (s.pitch * Math.PI) / 180; return [x, -(z * Math.cos(p) + y * Math.sin(p))]; }, UP = { yaw: -12, pitch: 8, fly: 1, land: 1, table: 1 }, FLAT = { ...UP, yaw: 0, pitch: 30, lay: 1, pull: 1 }, REST = -(BARE + 0.9), PER = 8.5; // arrows: 8.5 cm for every kilogram
const lies = (s) => { const c = past(s); return `${Math.round(LONG + s.h)} centimeters of the hammer hang out. The red point is ${Math.abs(c).toFixed(1)} centimeters ${c > 0 ? "past the end of the table" : "in from the end of the table"}`; };

export default {
  ask: "Where does a hammer balance, and what makes it tip over?",
  opening: { yaw: -16, pitch: 10, fly: 7 / 12, tip: 0, arc: 0, calm: 0, land: 0, table: 0, lever: 0, lay: 0, h: REST, ring: 130, fall: 0, pull: 0 },
  frame: [-262, -128, 240, 140], tall: [-218, -140, 140, 150],
  title: { set: {}, frame: [-236, -137, 146, 96], tall: [-213, -142, 111, 100], at: "br", room: [0, 0.02, 1, 0.99] },
  beats: [
    { say: "Throw a hammer and it tumbles. The end of the handle swings through loop after loop.", at: "bc", set: { fly: 1, tip: 1 }, frame: [-282, -138, 266, 150], tall: [-211, -140, 112, 160], room: [0, 0.03, 1, 0.98] },
    { say: "The red point never loops. It flies one smooth arc, the same arc a thrown marble makes.", at: "bc", set: { fly: 1, arc: 1, calm: 1 }, frame: [-268, -118, 240, 128], tall: [-211, -136, 112, 150], room: [0, 0.03, 1, 0.98] },
    { say: "Set that point on an edge, and the whole hammer balances.", size: "l", at: "tl", set: { ...UP }, frame: [-60, -20, 62, 33], tall: [-54, -30, 46, 48], room: [0, 0.31, 1, 1] },
    { say: "The steel head weighs four times as much as the wooden handle, but it is four times as close to the point. So the two sides come out even. The point is called the center of mass.", at: "tr", set: { ...UP, lever: 1 }, frame: [-57, -35, 52, 45], tall: [-53, -37, 44, 54], room: [0, 0.06, 1, 1] },
    { say: "Lay the hammer on a table and slide it out. Almost the whole handle hangs in the air, and nothing falls. The red point is still over the wood, and the wood holds it up.", at: "bl", set: { ...FLAT }, frame: [-28, -16, 62, 32], tall: [-13, -30, 47, 58], low: { at: "tl", frame: [-28, -22.4, 62, 32] } },
    { say: "Slide a brass ring along the handle, and the point moves out after it. Past the end there is no wood under the point to hold it up, so its weight pulls the hammer over.", at: "bl", set: { ...FLAT, ring: 32, fall: 0.3 }, frame: [-26, -15, 62, 42], tall: [-13, -24, 45, 58] },
  ],
  play: { say: "Hang the hammer as far\nover the end as you can,\nring and all. Then let go.", at: "bl", set: { ...FLAT, h: -9, ring: 24, fall: 0, lever: 0 }, frame: [-27, -16, 72, 46], tall: [-18, -34, 50, 70] },
  handles: [
    { key: "h", min: -20, max: -1.5, label: "How far out the hammer lies, in centimeters", value: lies, from: 7, at: (s) => page(s, [s.h + DEEP * 0.5, -5, HALF]) },
    { key: "ring", min: 7, max: 34, label: "Where the brass ring sits on the handle, in centimeters", value: lies, from: 7, at: (s) => page(s, [s.h + ringOut(s), 0, HALF]), drag: ([x], s) => clamp(x - s.h, 7, 34) },
  ],
  buttons: [{ name: "go", label: "Let go", from: 7, lasts: 1.1, says: (s) => (past(s) > 0 ? "The hammer tips over the edge and falls" : "The hammer stays on the table") }],
  thumb: 0, strip: [2, 3, 5, 6],
  draw(g, s, env) {
    const { look } = env, w = () => space(g, { yaw: s.yaw, pitch: s.pitch }), v = w(), gone = phase(s.land, 0, 0.75) * 1.1, below = -(1 - phase(s.table, 0.08, 0.72)) * (env.view[3] + 45);
    if (s.table > 0) { table(g, look, w(), below); stand(g, look, w(), below); }
    // ---- the throw. When the hammer comes down, the start of the flight catches up with the end of it
    const left = (q) => clamp((q - gone) * 12 + 1);
    if (gone < 1.09) {
      const end = (q) => { const f = flight(q), d = turned([-SIDE, 0, LONG - BARE], [["y", f.rot]]); return v.p([f.x + d[0], d[1], f.z + d[2]]); };
      range(SHOTS, (i) => i / SHOTS).forEach((q) => { const a = clamp((s.fly - q) * 30) * left(q); if (a <= 0) return; const f = flight(q), k = w(); g.with({ alpha: a }, () => { tool(k, look, { at: [f.x, 0, f.z], rot: f.rot, pale: lerp(0.5, 0.74, s.calm), n: 12 }); k.done(); }); });
      if (s.tip > 0) g.line(range(150, (i) => end((i / 149) * s.fly * s.tip)), { stroke: look.edge, width: 2.2, alpha: clamp(s.tip * 8) });
    }
    // ---- the hammer: up off the edge, over onto its side, then down onto the wood
    const u = ringOut(s), off = s.lay > 0 && u < 90, f = flight(s.fly), since = env.hands ? env.since.go : Infinity, T = since < 60 ? since : s.fall, tilt = fall(s.h, u, T), stays = past(s) <= 0;
    const at = [lerp(f.x, tilt.x, phase(s.lay, 0.14, 0.82)), 0, lerp(f.z + 7.6 * phase(s.lay, 0, 0.22), tilt.z, phase(s.lay, 0.42, 1))], rot = f.rot + (tilt.a * 180) / Math.PI;
    if (s.lay > 0) v.shadow([at[0] - BARE + DEEP / 2 - 0.3, 0, below], 2.6, 7.6, 0.5 * phase(s.lay, 0.6, 1) * clamp(1 - tilt.a * 5));
    if (since < 60 && !stays) range(8, (i) => i * 0.11).filter((q) => q < T - 0.02).forEach((q) => { const p = fall(s.h, u, q), k = w(); tool(k, look, { at: [p.x, 0, p.z], rot: 90 + (p.a * 180) / Math.PI, roll: 90, u, pale: 0.62, n: 14 }); k.done(); });
    const k = w(); tool(k, look, { at, rot, roll: 90 * phase(s.lay, 0.08, 0.46), u: off ? u : 99 }); k.done();
    // ---- the smooth arc, the red points on it, and the weight that acts there
    if (gone < 1.09) {
      if (s.arc > 0 && gone < 1) g.line(range(80, (i) => { const p = flight(lerp(Math.min(gone, s.fly * s.arc), s.fly * s.arc, i / 79)); return v.p([p.x, 0, p.z]); }), { stroke: look.marble, thick: 0.9, cap: "round", alpha: clamp(s.arc * 8) });
      range(SHOTS, (i) => i / SHOTS).forEach((q) => { const a = clamp((s.fly - q) * 30) * left(q), p = flight(q); if (a > 0) point(g, look, v.p([p.x, 0, p.z]), 1.7, a); });
    }
    const c = v.p(at), size = lerp(1.7, 0.85, s.land);
    if (T > 0 && !stays) g.line(range(40, (i) => { const p = fall(s.h, u, (T * i) / 39); return v.p([p.x, 0, p.z]); }), { stroke: look.marble, thick: 0.5, cap: "round" });
    if (since < 60 && !stays) range(8, (i) => i * 0.11).filter((q) => q < T - 0.02).forEach((q) => { const p = fall(s.h, u, q); point(g, look, v.p([p.x, 0, p.z]), 0.7); });
    if (s.pull > 0.02) force(g, look, { at: c, dir: [0, 1], size: ((ALL + (off ? onto(u) : 0)) / 1000) * phase(s.pull, 0.6, 1), per: PER, color: look.edge, thick: 0.8 });
    if (s.lever > 0) {
      const q = phase(s.lever, 0.5, 0.95), spot = (d, z) => v.p([at[0] + d - BARE, 0, at[2] + z]), y = (d, z, m, text, side) => { const tip = spot(d, z), top = tip[1] - (m / 1000) * PER * q; force(g, look, { at: [tip[0], top], dir: [0, 1], size: (m / 1000) * q, per: PER, color: look.edge, thick: 0.66 }); g.label(text, [tip[0] + side * 1.1, lerp(top, tip[1], 0.42)], { size: 17, serif: true, anchor: side < 0 ? "end" : "start", alpha: phase(s.lever, 0.7, 1) }); };
      y(headU, 8.1, headM, "1 kg", -1); y(woodU, 2.8, woodM, "250 g", 1);
      g.with({ alpha: phase(s.lever, 0.75, 1) }, () => { const [a, m, b] = [headU, BARE, woodU].map((d) => spot(d, 0)[0]), h = spot(BARE, env.tall ? 18.4 : 9.6)[1]; g.line([[m, c[1] - 1.6], [m, h]], { stroke: look.edge, width: 1.1, dash: [4, 4] }); g.dim([env.tall ? a : a + 0.5, h], [m, h], `${Math.round(BARE - headU)} cm`, { size: 15, above: true }).dim([m, h], [b, h], `${Math.round(woodU - BARE)} cm`, { size: 15, above: true }); });
    }
    point(g, look, c, size);
    if (since < 60 && stays) g.label("It stays.", [c[0] + 9, c[1] - 6], { size: 24, serif: true, italic: true, alpha: clamp(T * 5) });
  },
  notes: {
    answer: "A hammer balances at its center of mass, the middle of all its weight. That point is on the handle, close to the heavy steel head. With something solid under the point, the hammer stays up. Once the point is past the last support, its weight pulls the hammer over and it tips.",
    meet: [
      ["Double-decker buses", "In London a double-decker is tested on a ramp that tilts it to 28 degrees with weights on the top deck. The engine and wheels keep its center of mass low, so it stays up."],
      ["The high jump", "Dick Fosbury won the 1968 Olympics by going over the bar backward. With the back arched, the body can clear the bar while its center of mass passes below it."],
      ["Standing up", "Sit straight in a chair with your feet flat in front of you and try to rise without leaning. You can't, because your center of mass is behind your feet."],
      ["A doughnut", "The center of mass can be in empty air. In a ring it is in the middle of the hole."],
    ],
    number: ["28°", "How far a London double-decker bus must lean without tipping over, with weight on the top deck."],
    wrong: ["A thing balances at its middle.", "Only if its weight is spread evenly. This hammer is 37 centimeters long, and it balances 6 centimeters from the end with the head."],
    about: { name: "Center of mass", wiki: "https://en.wikipedia.org/wiki/Center_of_mass" }, see: ["motion/free-fall", "mechanics/pendulum", "motion/angular-momentum"],
  },
};
