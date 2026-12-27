import { TAU, clamp, lerp, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { clock, craft, earth, onPage, orbit, plume, ship, stars, station, trail } from "./parts.mjs";

// The Earth is 1000 across its radius and the station circles at 1250. Time is counted in laps of the station.
// Everything is seen by someone riding along with the station (far = 0) or hanging still above the Earth (far = 1).
const R = 1000, H = 1250, A = -44, GAP = 30, MU = 1e6, LAP = TAU * Math.sqrt(H ** 3 / MU);
/** Height of the far side of the new path that makes a lap end `gain` degrees ahead of a craft that never fired. */
const wide = (gain) => H * (2 * (1 - gain / 360) ** (2 / 3) - 1), MEET = wide(GAP), LATE = wide(-GAP);
const lap = (ro) => ((H + ro) / 2 / H) ** 1.5;
/** One push at clock A puts the ship on an ellipse whose other end is ro from the middle of the Earth. */
const path = (ro) => {
  const up = ro >= H, o = up ? orbit({ near: H, far: Math.max(ro, H + 0.01), top: A, mu: MU }) : orbit({ near: ro, far: H, top: A + 180, mu: MU });
  return (t) => { const q = o.at(t * LAP + (up ? 0 : o.period / 2)), c = q.clock - (up ? 0 : 360); return { c, r: q.r, tip: q.rot - q.clock }; };
};
const EARLY = 0.115, SNAP = 8; // the moment the ship has gained the most, and how close to the right path the hand may be
const seen = (q, t, far) => q.c - (1 - far) * 360 * t;
const mod = (v) => ((v + 180) % 360 + 360) % 360 - 180;

/** Where a lap on this path ends, in words. */
const ends = (s) => { const left = GAP - 360 * (1 - lap(s.ro)); return Math.abs(left) < 2 ? "One lap later the ship is at the station" : left < 0 ? "One lap later the ship is ahead of the station" : left > GAP + 1 ? "One lap later the ship is farther behind than before" : left > GAP - 1 ? "One lap later the gap is the same" : `One lap later the ship is still behind, with ${Math.round((100 * left) / GAP)} percent of the gap left`; };

export default {
  ask: "How does a ship catch the one ahead of it?",
  opening: { t: 0, run: 0, ro: H, far: 0, k: 0.42, flip: 0, burn: 0, line: 0, ring: 1, plan: 0, other: 0, gap: 0, way: 0 },
  frame: [-1060, -1420, 1130, 760], tall: [-1090, -1500, 1080, 1180],
  title: { set: { k: 1.6, ring: 0 }, frame: [-1240, -1560, 1330, 800], tall: [-1090, -1600, 1150, 1000], at: "bl" },
  beats: [
    { say: "A ship and a station circle the Earth at the same speed. The ship is behind, and the gap never closes.", at: "l", set: { k: 0.8 } },
    { say: "Speed up toward the station, and at first the ship gains on it. But the extra speed also lifts it higher.", at: "bl", set: { t: EARLY, way: 1, ro: LATE, k: 0.3, line: 1, burn: 0.55 }, frame: [-930, -962, 160, 88], tall: [-900, -968, 92, 112] },
    { say: "High up, everything goes around more slowly. One lap later the ship is twice as far behind.", at: "l", set: { t: EARLY, run: 1, ro: LATE, k: 0.75, line: 1 }, frame: [-1400, -1480, 1500, 1250], tall: [-1400, -1500, 1420, 1330] },
    { say: "From far away you can see why. The push stretched its circle, and the longer way around takes longer. (The ships are drawn far too big.)", at: "r", set: { t: EARLY, run: 1, ro: LATE, far: 1, k: 1.3, line: 1 }, frame: [-1420, -1440, 2860, 2860], tall: [-1450, -1560, 2300, 3040] },
    { say: "Go back, turn the ship around, and brake instead.", size: "l", at: "l", set: { t: 0.012, ro: MEET, k: 1.25, flip: 1, burn: 1, line: 1 }, frame: [-1130, -1160, 560, 470], tall: [-1120, -1150, 460, 640] },
    { say: "Slower, it falls toward the Earth. The fall speeds it up, until it is going faster than the station, on a shorter path.", at: "r", set: { t: 0.5, ro: MEET, far: 1, k: 1, line: 1 }, frame: [-560, 330, 1720, 1130], tall: [-420, 300, 1600, 1500] },
    { say: "One lap later it climbs back to where it started, and the station is right there.", at: "l", set: { t: lap(MEET), ro: MEET, k: 0.75, line: 1, gap: 0.9 }, frame: [-1060, -1400, 1130, 760], tall: [-1090, -1480, 1080, 1160] },
    { say: "A short push gives back the speed it gave up. They touch at about 10 centimeters (4 inches) a second.", at: "bl", set: { t: lap(MEET), ro: MEET, k: 0.42, line: 1, burn: 0.4, gap: 0.4 }, frame: [-392, -1268, 200, 118], tall: [-368, -1290, 130, 150] },
    { say: "The ship closed the gap by flying a shorter lap. Shorter laps are closer to the Earth, and the way down is to slow down.", at: "l", set: { t: lap(MEET), ro: MEET, far: 1, k: 1.3, line: 1, other: 1 }, frame: [-1420, -1440, 2860, 2860], tall: [-1430, -1520, 2300, 3040] },
  ],
  play: { say: "Pull the middle of the path up or down, then fly it. Find the path that ends at the station.", at: "l", set: { t: 0, far: 0, line: 0, other: 0, ro: 1175, k: 0.95, plan: 1 }, frame: [-1400, -1500, 1560, 1250], tall: [-1400, -1520, 1480, 1380] },
  handles: [{ key: "ro", min: 1040, max: 1400, label: "Height of the far side of the path", value: (s) => `The far side of the path is ${Math.abs(s.ro - H) < 6 ? "level with" : s.ro < H ? "lower than" : "higher than"} the station's. ${ends(s)}`, from: 10, at: (s) => { const t = lap(s.ro) / 2, q = path(s.ro)(t); return clock(seen(q, t, 0), q.r); }, drag: (p) => { const r = Math.hypot(p[0], p[1]); return Math.abs(r - MEET) < SNAP ? MEET : r; } }],
  buttons: [{ name: "fly", label: "Fly one lap", says: ends, from: 10, lasts: 6 }],
  thumb: 0, strip: [1, 3, 6, 8],
  draw(g, s, env) {
    const { look } = env, far = smooth(clamp((s.far - 0.3) / 0.7)), full = lap(s.ro), run = env.since.fly ?? Infinity, flying = env.hands && run < 1e6;
    let { t, burn, flip } = s, line = s.line; t += s.run ** 2.2 * (lap(LATE) - EARLY);
    if (s.plan > 0) { if (flying) { t = full * clamp((run - 0.7) / 5.3); burn = smooth(part(run, 0.05, 0.25)) * (1 - smooth(part(run, 0.8, 1.1))); line = 1; } flip = s.plan * smooth(clamp((H - s.ro) / 40 + 0.5)) * (1 - (flying ? smooth(part(run, 1.1, 2.1)) : 0)); }
    const way = path(s.ro), at = (u) => { const q = way(u); return clock(seen(q, u, far) - s.gap, q.r); };
    stars(g, look, { n: 200, seed: 5, shift: [t * 0.05 * (1 - far), 0], clear: (p) => (Math.hypot(p[0], p[1]) < R * 1.03 ? 0 : 1) });
    earth(g, look, { r: R, roll: -360 * t * (1 - far) + 23 * t });
    // the station's circle, which the ship shares until it fires
    if (s.ring > 0) g.circle([0, 0], H, { stroke: mix(look.steel, look.hull, 0.3), width: 1.2, dash: [3, 6], alpha: 0.85 * s.ring });
    // beads dropped at equal times: 24 to a lap of the station
    if (far > 0.02) for (let i = 0; i <= 26; i++) { const u = i / 24; if (u > t) break; const grow = clamp((t - u) * 24) * far; g.dot(clock(A + GAP + 360 * u * far, H), 1.9 * grow, look.hull).dot(at(u), 2.3 * grow, look.fire); }
    if (s.other > 0) { const q = path(LATE), pts = range(121, (i) => { const u = (i / 120) * t; return clock(q(u).c, q(u).r); }); g.line(pts, { stroke: look.flame, width: 1.2, dash: [3, 5], alpha: 0.75 * s.other }); }
    if (s.plan > 0) { const n = 90, pts = range(n + 1, (i) => at((i / n) * full)); g.line(pts, { stroke: look.flame, width: 1.5, dash: [5, 5], alpha: 0.95 * s.plan }).circle(pts[n], 6 * g.px, { stroke: look.flame, width: 1.6, alpha: s.plan }); const m = at(full / 2); g.line([m, polar(H, Math.atan2(m[1], m[0]))], { stroke: look.soft, width: 0.9, dash: [2, 4], alpha: s.plan }); }
    if (line > 0 && t > 0.002) trail(g, look, range(161, (i) => at((i / 160) * t)), { width: 2.6, tail: 0.5, alpha: line * (1 - 2.8 * far * (1 - far)) });
    if (s.way > 0) { const c = A + (env.tall ? 1.5 : 2.9), b = clock(c, H); g.arrow(clock(c - 0.5, H), b, { stroke: look.hull, width: 1.6, alpha: s.way }).label("To the station", [b[0] + 8 * g.px, b[1] + 22 * g.px], { size: 15, anchor: "start", alpha: s.way }); }
    // the station: its port is GAP degrees ahead of where the ship began
    const c = A + GAP + 360 * t * far, port = clock(c, H), a = rad(c), K = s.k * (env.tall && far > 0 ? lerp(1, 1.25, far) : 1), mid = [port[0] + Math.cos(a) * 194 * K, port[1] + Math.sin(a) * 194 * K];
    craft(g, { at: mid, rot: c + 180, scale: K, yaw: 0, pitch: 12 }, (w) => station(w, { ...look, flame: look.hull }, { turn: 24 }));
    // the ship, held by its middle
    const q = way(t), sc = seen(q, t, far) - s.gap, o = { at: clock(sc, q.r), rot: sc + mod(q.tip) + 180 * flip, scale: K, yaw: 0, pitch: 12 };
    if (burn > 0.01) plume(g, look, { at: onPage(o, [0, 0, -34]), rot: o.rot, r: 7 * K, len: 130 * K, vac: 0.75, power: burn, t: t * 40 + (flying ? run : 0) });
    craft(g, o, (w) => ship(w, look, { at: [0, 0, -36], burn }));
  },
  notes: {
    answer: "It slows down. Braking drops the ship onto a lower path, where gravity speeds it up and the way around is shorter, so it finishes a lap sooner than the ship ahead. Speeding up does the opposite. It lifts the ship onto a longer, slower path, and the gap grows. Meeting another ship in space is called a rendezvous.",
    meet: [
      ["Gemini 4, 1965", "James McDivitt pointed his ship at a spent rocket stage and fired toward it. It kept getting farther away. The method was not yet worked out."],
      ["Gemini 6A and 7, 1965", "Six months later two crews met in orbit for the first time, and flew within a meter (3 feet) of each other."],
      ["Trips to the Space Station", "A ship is launched into a low orbit on purpose. It circles faster than the station and catches up from below."],
      ["The last meters", "Close up, the ship creeps in with tiny jets, because a push that lasts seconds barely bends its path."],
    ],
    number: ["94 km", "How far a ship gains on the station in every lap, if it circles 10 kilometers (6 miles) lower. That is 58 miles, without using any fuel."],
    wrong: ["To catch a ship ahead of you, point at it and speed up.", "That works on a road. In orbit, a push forward carries you up onto a slower path, and you fall behind."],
    about: { name: "Space rendezvous", wiki: "https://en.wikipedia.org/wiki/Space_rendezvous" }, see: ["spaceflight/transfer-orbit", "spaceflight/orbit", "motion/centripetal-force"],
  },
};
