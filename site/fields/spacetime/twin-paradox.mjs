import { TAU, clamp, hash, lerp, part, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { earth, flash, person, ship, slow, star, stars, tint } from "./parts.mjs";

// A map of the trip with the years running up the page. One year up is as long as one light-year across, so light always runs at 45 degrees.
// The trip takes 50 years at home. The traveler flies at v out to a star and back, and lives 50 * slow(v) years.
const U = 12, TRIP = 50, EVERY = 5, START = 20, V = 0.8, TOP = -668, SMALL = 0.36, SUN = 62; // SUN: the star stands this far beyond the turn
const at = (x, year) => [x * U, -year * U], far = (v, t) => (t <= TRIP / 2 ? v * t : v * (TRIP - t)), own = (v) => TRIP * slow(v);
/** Flashes from home: sent on every fifth birthday, and when they catch or meet the ship. */
const fromHome = (v) => range(TRIP / EVERY, (i) => { const t = (i + 1) * EVERY, chase = v < 0.999 ? t / (1 - v) : 1e9, out = chase <= TRIP / 2 + 1e-6, hit = out ? chase : (v * TRIP + t) / (1 + v); return { a: [0, t], b: [far(v, hit), hit], k: out ? (1 + v) / slow(v) : slow(v) / (1 + v) }; });
/** Flashes from the ship, on the traveler's own birthdays, and when they reach home. */
const fromShip = (v) => range(Math.floor(own(v) / EVERY + 1e-6), (i) => { const t = ((i + 1) * EVERY) / slow(v), x = far(v, t); return { a: [x, t], b: [0, t + x], k: t <= TRIP / 2 + 1e-6 ? (1 + v) / slow(v) : slow(v) / (1 + v) }; });
const gray = (years) => clamp((years - 38) / 35);

export default {
  ask: "How can one twin come home younger than the other?",
  live: true, still: 0,
  opening: { now: 0, v: V, go: 1, beads: 1, out: 0, back: 0, count: 0, sun: 1, dist: 0, tag: 0, fan: 0, land: 0 },
  frame: [-190, -800, 520, 860], tall: [-200, -800, 540, 860],
  title: { set: { now: TRIP, land: 2 }, frame: [-176, -896, 352, 380], tall: [-138, -900, 276, 390], room: [0.3, 0.02, 1, 0.98] },
  beats: [
    { say: "Twins turn 20. One boards a ship that flies at 80 percent of the speed of light, and the other stays home.", at: "l", set: { go: 0, beads: 0, sun: 0 }, frame: [-150, -214, 300, 262], tall: [-122, -300, 244, 350] },
    { say: "The years run up this page. The twin at home goes straight up. The traveler leans away to a star 20 light-years off, turns, and comes back.", at: "l", set: { now: 40, beads: 0, dist: 1 }, frame: [-140, -640, 476, 690], tall: [-138, -622, 474, 690] },
    { say: "On every fifth birthday, the twin at home sends a flash of light. The ship is racing away from them, and on the whole way out only one catches up.", at: "r", set: { now: 25.01, out: 1, count: 1 }, frame: [-60, -424, 396, 470], tall: [-52, -430, 388, 490] },
    { say: "Flying home, the traveler runs into the rest, one after another. Ten flashes in all: 50 years have gone by at home.", at: "r", set: { now: TRIP, out: 1, count: 1 }, frame: [-90, -650, 420, 400], tall: [-66, -650, 360, 440] },
    { say: "The traveler sends birthday flashes too. Home gets only six of them: 30 years have gone by on the ship.", at: "l", set: { now: TRIP, back: 1, count: 1 }, frame: [-140, -668, 480, 716], tall: [-124, -694, 460, 722] },
    { say: "Both twins agree. One is 70, and the other is 50.", size: "l", at: "l", set: { now: TRIP, land: 1 }, frame: [-142, -806, 284, 262], tall: [-98, -800, 196, 300] },
    { say: "Only one of them turned around.", at: "r", set: { now: 31, land: 1 }, frame: [112, -442, 232, 256], tall: [122, -450, 222, 290] },
    { say: "A moving clock runs slow, so a path that leans holds fewer years. The straight one up the page holds the most, and only the twin at home took it.", at: "l", set: { now: TRIP, fan: 1, sun: 0 }, frame: [-150, -664, 480, 716], tall: [-140, -690, 466, 716] },
  ],
  play: { say: "Pull the turning point out until the traveler comes home at 40. A faster trip goes farther in the same 50 years.", at: "l", set: { now: TRIP, v: 0.6, out: 1, count: 0, tag: 1, fan: 0, sun: 1 }, frame: [-150, -664, 520, 716], tall: [-140, -700, 500, 716] },
  handles: [{ key: "v", min: 0, max: 0.96, label: "Speed of the ship, as a share of the speed of light", from: 9, value: (s) => `The ship flies at ${Math.round(s.v * 100)} percent of the speed of light and turns ${Math.round(far(s.v, TRIP / 2))} light-years out. The traveler comes home at ${Math.round(START + own(s.v))}, the other twin at ${START + TRIP}`, at: (s) => at(far(s.v, TRIP / 2), TRIP / 2) }],
  thumb: 0, strip: [1, 3, 4, 8],
  draw(g, s, env) {
    const { look: K, t } = env, v = s.v, now = s.land > 0.001 && s.go < 0.999 ? TRIP * smooth(part(s.go, 0.26, 0.62)) : s.now * smooth(part(s.go, 0.26, 1)), turn = TRIP / 2, reach = far(v, turn), wide = part(g.px, 0.42, 1.2), big = lerp(1, 1.44, wide), done = smooth(part(now, 45.5, 49.5));
    stars(g, K, { n: 200, alpha: 0.8 });
    // the star it flies to
    if (s.sun > 0.01) { const w = space(g, { yaw: 0, pitch: 0 }); star(w, K, { at: [reach * U + SUN + 420 * (1 - smooth(s.sun)), 0, turn * U], r: 31, t, glow: 0.8, alpha: part(reach, 1, 4) }); w.done(); if (s.tag > 0.01 && reach > 4) g.label(`${Math.round(reach)} light-years`, [Math.min(reach * U + SUN, 300) + (!env.tall && g.px > 1.4 ? 34 * g.px : 0), -turn * U + (env.tall ? 74 : 58)], { size: 14, halo: true, color: K.ink, alpha: s.tag }); }
    const path = (u, to) => [at(0, 0), ...(to > turn ? [at(far(u, turn), turn)] : []), at(far(u, to), to)];
    // other trips: they open out of this one like a fan, and each carries the age of its traveler at the turn
    const open = smooth(part(s.fan, 0.08, 1)), trips = open > 0.001 ? [0.96, 0.6, 0.3].map((u) => lerp(v, u, open)) : [], thick = lerp(5, 7.6, wide);
    // the room between the two ways, like a sail between two masts
    const sail = (u, k) => { const x = far(u, turn) * U; if (now > 0.05 && x > 1) g.poly([...path(u, now), at(0, now)], { fill: g.linear([0, 0], [x, 0], [[0, alpha(K.sea, 0.36 * k)], [0.55, alpha(K.web, 0.2 * k)], [1, alpha(K.brass, 0.4 * k)]]) }); };
    for (const u of trips) sail(u, 0.6 * open); sail(v, lerp(1, 0.6, open));
    for (const u of trips) { wire(g, K, path(u, now), K.brass, 1, thick * 0.72); for (let i = 1; i * EVERY < own(u) - 0.6; i++) { const y = (i * EVERY) / slow(u); if (y < now) token(g, K, at(far(u, y), y), 0, K.brass, clamp(open * 6), SMALL, 0); } }
    // the way of each twin through space and time
    if (now > 0.01) { wire(g, K, [at(0, 0), at(0, now)], K.sea, 1, thick); wire(g, K, path(v, now), K.brass, 1, thick); }
    // the flashes, each as far as it has come by now
    const send = (list, on, side) => { if (on < 0.01) return; const seen = clamp(on * 5); list.forEach((f, i) => { const [x0, t0] = f.a, [x1, t1] = f.b; if (now <= t0) return; const q = clamp((now - t0) / Math.max(1e-6, t1 - t0)) * smooth(on), end = [lerp(x0, x1, q), lerp(t0, t1, q)], A = at(...f.a), B = at(...end), col = tint(K, f.k);
      if (Math.abs(x1 - x0) > 0.05) { const paint = g.linear(A, [B[0] + 0.01, B[1]], [[0, K.light], [0.35, mix(K.light, col, 0.45)], [1, col]]); for (const [m, a] of [[7, 0.06], [3.2, 0.16], [1, 1]]) g.line([A, B], { stroke: paint, thick: 1.9 * m, alpha: a * seen, blend: m > 1 ? "screen" : undefined, cap: "butt" }); }
      flash(g, K, B, 3.6, { k: f.k, alpha: (q < 1 ? 1 : 0.85) * seen }); if (q >= 0.999 && s.count > 0.01 && t1 < TRIP + 0.01) g.type(String(i + 1), Math.abs(x1 - reach) < 0.3 && side > 0 ? [B[0] + 8, B[1] + 38 * big] : [B[0] + side * 32 * big, B[1] + 1], 18 * big, { fill: mix(col, K.ink, 0.45), alpha: s.count, weight: 600 }); }); };
    send(fromHome(v), s.out, 1); send(fromShip(v), s.back, -1);
    // the last birthday flash leaves as the twins meet, so it has nowhere to go
    for (const [on, n, x, y] of [[s.out, TRIP / EVERY, 42], [s.back, Math.round(own(v) / EVERY), -32]]) g.type(String(n), at(x * big / U, TRIP), 18 * big, { fill: mix(tint(K, 0.6), K.ink, 0.45), weight: 600, alpha: on * s.count * part(now, TRIP - 0.6, TRIP) });
    // birthdays: a token every five years, with the twin's age. They run up the wires from the start, like beads
    const run = smooth(part(s.beads, 0.12, 0.75)), size = lerp(0.86 * big, SMALL, open), num = 1 - smooth(open * 2); if (run > 0.002) {
      for (let i = 1; i * EVERY < TRIP; i++) { const y = i * EVERY * run - 1.8 * (1 - run); const a = part(now, y - 0.4, y); if (a > 0) token(g, K, at(0, y), START + i * EVERY, K.sea, a, size, num); }
      for (let i = 1; i * EVERY < own(v) - 0.6; i++) { const e = (i * EVERY) / slow(v), y = e * run - 1.8 * (1 - run); const a = part(now, y - 0.4, y) * (Math.abs(e - turn) < 1.6 ? 1 - s.tag : 1); if (a > 0) token(g, K, at(far(v, Math.max(0, y)), y), START + i * EVERY, K.brass, a, size, num); }
    }
    if (trips.length) { const a = clamp(open * 6); for (const u of [...trips, v]) token(g, K, at(far(u, turn), turn), Math.round(START + own(u)), K.brass, a, big, u === v ? 1 : part(open, 0.5, 0.8)); token(g, K, at(0, turn), START + TRIP, K.sea, a, big); }
    if (s.dist > 0.01 && reach > 4) g.dim(at(0.0, turn - 3), at(reach, turn - 3), `${Math.round(reach)} light-years`, { alpha: s.dist * part(now, turn, turn + 8), size: 14, halo: true, color: K.ink });
    // year 0: the twins on their island. One walks into the ship, and it lifts off, leans over and shrinks to its place on the map
    const p = at(far(v, now), now), small = 1 - done, board = smooth(part(s.go, 0.02, 0.24)), up = 1 - smooth(part(s.go, 0.28, 0.8)), away = smooth(clamp((now - turn) / lerp(4, 26, clamp(up * 4)) + 0.5)), swing = Math.sin(away * Math.PI) * (1 - up), home = () => { if (now > 0.01 && now < 49) { const w = space(g, { yaw: 0, pitch: 12, at: [0, at(0, now)[1] + 28 * (1 - part(now, 0, 4))] }); earth(w, K, { at: [0, 0, 0], r: 25, spin: now * 40, alpha: 1 - part(now, 45, 49) }); w.done(); } };
    if (now < 5) home(); // the Earth comes up from behind the island
    island(g, K, 0, 1); token(g, K, [0, 22], START, K.bone, 1); if (now >= 5) home();
    person(g, K, { at: [-72, 0], h: 92, face: 1, coat: K.sea, pose: "stand" }); if (board < 0.99) person(g, K, { at: [72 * (1 - board), 0], h: 92, face: -1, coat: K.brass, pose: "stand" });
    if (up > 0.99) g.shadow([0, -1], 60, 6, 0.6);
    // at the star it swings around, nose up for a moment, and its engine rests
    if (small > 0.01) {
      const rot = lerp(-Math.PI * away, -TAU / 4, up), len = 104 * up, spot = [p[0] + len * Math.cos(rot), p[1] + len * Math.sin(rot) - 72 * swing], flame = 0.8 * smooth(part(s.go, 0.25, 0.4)) * (1 - swing), lit = smooth(part(away, 0.5, 0.95)) * (1 - up);
      // on the way home the light must still fall on its upper side, so the hull is painted over the other way up while it comes around
      const one = (flip, a, fire) => a > 0.001 && g.with({ at: spot, rot, scale: [1, flip] }, () => ship(g, K, { size: lerp(0.24, 0.5, up), squash: lerp(slow(v), 1, Math.max(up, swing)), flame: fire, t, alpha: a * small }));
      if (lit < 0.999) one(1, 1, flame); one(-1, lit, lit < 0.999 ? 0 : flame);
    }
    // year 50: together again
    if (done > 0.01 || s.land > 0.001) {
      const old = START + own(v), land = clamp(s.land), y = lerp(-TRIP * U - 11 - 21 * big, TOP + 26, land), seen = Math.max(done, clamp(land * 6)), dx = 24 * lerp(big, 1, land);
      if (land > 0.01) g.with({ at: [0, -280 * (1 - smooth(land))] }, () => { // it comes down from above the page
        island(g, K, TOP, -1); if (s.land > 1.001 || s.go < 0.999) shipUp(g, K, TOP); const x = lerp(46, 72, clamp(s.land - 1));
        person(g, K, { at: [-x, TOP], h: 92, face: 1, coat: K.sea, age: gray(START + TRIP) }); person(g, K, { at: [x, TOP], h: 92, face: -1, coat: K.brass, age: gray(old) });
      });
      token(g, K, [-dx, y], START + TRIP, K.sea, seen, 1.12 * lerp(big, 1, land)); token(g, K, [dx, y], Math.round(old), K.brass, seen, 1.12 * lerp(big, 1, land));
    }
  },
  notes: {
    answer: "Clocks that move run slow, so a twin who flies to a star and back at close to the speed of light lives through fewer years. Both twins agree on this at the end, because only one of them turned around. A straight way through space and time holds the most years. Away from gravity, any trip out and back holds fewer.",
    meet: [
      ["A year in orbit", "Astronaut Scott Kelly spent 340 days on the Space Station while his twin brother Mark stayed on Earth. He came back between 8 and 9 milliseconds younger than he would have been."],
      ["Clocks on airliners", "In 1971 two scientists [flew atomic clocks](https://doi.org/10.1126/science.177.4044.168) around the world on ordinary passenger jets. The clocks came home changed by billionths of a second, as predicted."],
      ["Particles in a ring", "Muons live about 2 millionths of a second. Kept circling at nearly the speed of light in a ring at CERN, they lasted almost 30 times as long."],
    ],
    number: ["30 : 50", "Years for the traveler and years at home, for a round trip at 80 percent of the speed of light. Everyday trips change clocks too, by amounts too small to notice."],
    wrong: ["Each twin sees the other move, so both should be younger. That is the paradox.", "The two trips are not alike. The traveler stops, swings around and comes back, and feels it. Home never does. If neither turned, they would never meet again to compare."],
    about: { name: "Twin paradox", wiki: "https://en.wikipedia.org/wiki/Twin_paradox" }, see: ["spacetime/light-clock", "spacetime/simultaneity", "spacetime/slow-clocks", "spacetime/redshift"],
  },
};

/** A brass wire, bent to the way somebody went. */
function wire(g, K, pts, col, a, thick = 5) { if (a > 0.01) g.with({ alpha: a }, () => g.line(pts, { stroke: K.edge, thick: thick + 2.4 }).line(pts, { stroke: shade(col, -0.12), thick }).line(pts.map(([x, y]) => [x - thick * 0.18, y]), { stroke: shade(col, 0.45), thick: thick * 0.26 })); }
/** A token on the wire with an age on it. num is how much of the number shows. */
function token(g, K, c, years, rim, a, size = 1, num = 1) {
  if (a > 0.01) g.with({ at: c, scale: size, alpha: a }, () => { g.circle([1, 2], 19, { fill: K.edge, alpha: 0.7 }).circle([0, 0], 18.5, { fill: g.linear([-13, -13], [13, 13], [[0, shade(rim, 0.4)], [0.5, rim], [1, shade(rim, -0.35)]]), stroke: K.edge, width: 1.1 }).circle([0, 0], 14.8, { fill: g.radial([0, 0], 17, [[0, shade(K.bone, 0.2)], [1, shade(K.bone, -0.12)]], [-4, -6]), stroke: K.edge, width: 0.9 }); if (num > 0.01) g.type(String(years), [0, 1], 17.5, { fill: shade(K.ground, -0.15), weight: 600, alpha: num }); });
}
/** A little piece of the Earth to stand on. Its top is at y. */
function island(g, K, y, seed) {
  const land = mix(K.brass, K.sea, 0.42), rock = mix(K.web, K.ground, 0.45), under = range(23, (i) => { const u = i / 22, e = Math.sin(u * Math.PI); return [lerp(128, -128, u), 6 + 38 * e ** 0.6 + 6 * (hash(i, 4 + seed) - 0.5) * e]; });
  g.with({ at: [0, y] }, () => {
    g.poly([[-130, 0], [130, 0], ...under], { fill: g.linear([0, 0], [0, 46], [[0, shade(rock, 0.06)], [1, shade(rock, -0.45)]]), stroke: K.edge, width: 1.2 });
    g.line(range(7, (i) => { const x = -96 + i * 31 + 9 * hash(i, 8), w = 9 + 9 * hash(i, 9), h = 15 + 13 * hash(i, 10); return [[x, h], [x + w, h + 1.5]]; }), { stroke: shade(rock, -0.5), width: 1, alpha: 0.7 });
    const top = through([[-134, 1], [-90, -4], [-20, -2.5], [50, -4.5], [104, -3], [134, 1]], 8), low = range(31, (i) => [lerp(134, -134, i / 30), 5 + 3.5 * hash(i, 12) * Math.sin((i / 30) * Math.PI)]); g.poly([...top, ...low], { fill: g.linear([-130, 0], [130, 0], [[0, shade(land, 0.12)], [1, shade(land, -0.22)]]), stroke: K.edge, width: 1.1 });
  });
}
/** The ship standing on its fins. */
function shipUp(g, K, y) { g.shadow([0, y - 1], 60, 6, 0.6); ship(g, K, { at: [0, y - 104], size: 0.5, rot: -TAU / 4 }); }
