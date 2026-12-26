import { along, clamp, easeOut, lerp, phase, polar, rad, range, smooth, upto, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { brass, cyclone, globe, onGlobe, parcel, string, wind } from "./parts.mjs";

// Everything lies on one turning Earth of radius R. Flight A leaves the pole and goes straight in space, while the ground turns SPIN degrees under it.
// Flight B is worked out on the ground: a free parcel on a spinning globe, speed V in Earth radii a day, turned by 2 x spin x sin(latitude).
const R = 300, AIM = { la: 20, lo: 20 }, SPIN = 60, V = 2.4, DAYS = 0.4, SPOT = [28, -48], OM = TAU;
const HOURLY = (la) => Math.round((40075 / 24) * Math.cos(rad(la)) / 5) * 5; // speed of the ground, km/h
const paths = new Map();
/** Where a free parcel goes over the ground. head: 0 is north, 90 east, 180 south. A list of [latitude, longitude], from longitude 0. */
function flight(la, head) {
  const key = `${la.toFixed(1)}|${head}`; if (paths.has(key)) return paths.get(key);
  let q = [rad(clamp(la, -89, 89)), 0, V * Math.sin(rad(head)), V * Math.cos(rad(head))]; const n = 160, dt = DAYS / n, out = [[la, 0]];
  const f = ([p, , u, v]) => { const k = 2 * OM * Math.sin(p) + u * Math.tan(p); return [v, u / Math.cos(p), k * v, -k * u]; }, step = (a, d, k) => a.map((x, i) => x + d[i] * k);
  for (let i = 0; i < n; i++) { const a = f(q), b = f(step(q, a, dt / 2)), c = f(step(q, b, dt / 2)), d = f(step(q, c, dt)); q = q.map((x, j) => x + ((a[j] + 2 * b[j] + 2 * c[j] + d[j]) * dt) / 6); out.push([(q[0] * 360) / TAU, (q[1] * 360) / TAU]); }
  if (paths.size > 900) paths.clear(); paths.set(key, out); return out;
}
/** The way it was pointed: a great circle, the straightest line on a ball. */
const aimed = (la, head) => range(41, (i) => { const a = (i / 40) * V * DAYS, p = rad(la), h = rad(head), E = [0, 1, 0], N = [-Math.sin(p), 0, Math.cos(p)], P = [Math.cos(p), 0, Math.sin(p)], q = P.map((x, j) => x * Math.cos(a) + (N[j] * Math.cos(h) + E[j] * Math.sin(h)) * Math.sin(a)); return [(Math.asin(q[2]) * 360) / TAU, (Math.atan2(q[1], q[0]) * 360) / TAU]; });
// air let go around a low: pulled toward the middle, turned to the right, slowed by the sea
const LOW = (() => { let p = [100, 0], v = [0, 0]; const out = [p], dt = 0.05; for (let i = 0; i < 700; i++) { const r = Math.hypot(...p), a = [(-13 * p[0]) / r - v[1] - 0.5 * v[0], (-13 * p[1]) / r + v[0] - 0.5 * v[1]]; v = [v[0] + a[0] * dt, v[1] + a[1] * dt]; p = [p[0] + v[0] * dt, p[1] + v[1] * dt]; if (Math.hypot(...p) < 19) break; out.push(p); } return out; })();
const swing = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);

const track = (la) => { const a = Math.round(Math.abs(la)); return a < 3 ? "The air starts on the equator and flies straight east" : `The air starts ${a} degrees ${la > 0 ? "north of the equator and bends to the right" : "south of the equator and bends to the left"}`; };
const earth = (s) => ({ at: [0, 0], r: R, lat: s.lat, lon: s.lon - SPIN * s.u - 45 * s.speed });

export default {
  ask: "Why does the wind curve when nothing pushes it sideways?",
  live: true, still: 1.2,
  opening: { lat: 90, lon: -30, u: 0, aim: 1, pin: 1, speed: 0, from: 90, head: 0, w: 0, south: 0, lonB: 0, storm: 0 },
  frame: [-310, -310, 620, 620], tall: [-270, -300, 580, 610],
  title: { set: { u: 1 }, frame: [-310, -310, 645, 620], tall: [-130, -210, 440, 520], room: [0.455, -0.03, 1, 0.89] },
  beats: [
    { say: "A parcel of air sits on the North Pole, seen from high above. It is about to set off for a pin in the Sahara.", at: "l" },
    { say: "The air flies straight, and the ground turns under it.", size: "l", at: "l", set: { u: 0.56 } },
    { say: "By the time it arrives, the ground has carried the pin away. (Real wind is far slower. It would take days, and curve even more.)", at: "l", set: { u: 1 } },
    { say: "The red string marks the ground it passed over. The air never turned, yet that track bends to the right. This is the Coriolis effect.", at: "r", set: { u: 1 }, frame: [-20, -150, 310, 360], tall: [-30, -150, 320, 350] },
    { say: "Now from the side. The whole Earth goes around once a day, but the equator has the longest way to go. Its ground moves east twice as fast as the ground at 60° north.", at: "l", set: { lat: 16, lon: 25, speed: 1, aim: 0, pin: 0 }, frame: [-310, -345, 620, 660], tall: [-305, -350, 610, 670] },
    { say: "Air at the equator already moves east that fast. Send it north and it even gains speed, like a skater pulling in her arms, while the ground below it gets slower. So it runs ahead, to the right again.", at: "l", set: { lat: 12, lon: 42, aim: 1, pin: 0, from: 0, w: 1 }, frame: [-318, -262, 400, 370], tall: [-250, -270, 300, 400] },
    { say: "Send it south and the same thing happens in a mirror. There the wind bends to the left.", at: "r", set: { lat: 0, lon: 20, aim: 1, pin: 0, from: 0, w: 1, south: 1 }, frame: [-310, -310, 620, 620], tall: [-190, -270, 460, 540] },
    { say: "In a hurricane, air rushes in from every side. The Earth turns under it, so each stream bends to the right and misses the middle. They all end up circling.", at: "bl", set: { lat: 28, lon: -48, aim: 1, pin: 0, from: 0, w: 1, south: 1, storm: 1 }, flood: "deep", frame: [-84, -58, 168, 112], tall: [-56, -76, 112, 146], room: [0.2, 0, 1.06, 0.95] },
  ],
  play: { say: "Air bends whichever way it sets out. Here it goes east. Slide the start from the far north to the far south, and find the one place where it flies straight.", at: "l", set: { lat: 0, lon: 38, aim: 1, pin: 0, from: 42, head: 90, w: 1, storm: 0, south: 0 }, frame: [-310, -310, 620, 620], tall: [-305, -315, 610, 630] },
  handles: [{ key: "from", min: -75, max: 75, label: "Latitude the air starts from, in degrees", from: 9, value: (s) => track(s.from), at: (s) => onGlobe(earth(s), s.from, s.lonB).slice(0, 2) }],
  buttons: [{ name: "go", label: "Let it go", from: 9, lasts: 3.2, says: (s) => track(s.from) }],
  draw(g, s, env) {
    const { look } = env, o = earth(s), B = brass(look), put = (q) => onGlobe(o, ...q), t = env.t ?? 0, close = Math.min(1, env.px * 1.6), rB = 21 * lerp(0.75, 1, close);
    g.shadow([26, 34], R * 1.09, R * 1.09, 0.32 * (1 - s.storm));
    globe(g, look, o);
    if (s.storm > 0) g.circle([0, 0], R * 1.06, { fill: alpha(look.deep, 0.8 * smooth(s.storm)) });

    if (s.speed > 0) speeds(g, look, s, o, env);
    // Flight A, in space and on the ground
    const C = 90 - AIM.la, way = polar(1, Math.PI / 2 - rad(50)), out = (c) => [way[0] * R * Math.sin(rad(c)), way[1] * R * Math.sin(rad(c))];
    const polar90 = clamp((s.lat - 70) / 20);
    if (s.aim > 0 && polar90 > 0) g.line([[0, 0], out(C * s.aim)], { stroke: shade(look.cloud, 0.9), width: 2.2, dash: [8, 7], alpha: polar90 });
    if (s.pin > 0) pin(g, look, onGlobe(o, AIM.la, AIM.lo), 1 - s.pin);
    if (s.u > 0.002) { const ground = range(61, (i) => { const q = (i / 60) * s.u; return put([90 - C * q, AIM.lo - SPIN * q]); }); g.line(ground.map(([x, y]) => [x + 3, y + 4]), { stroke: look.night, width: 5, alpha: 0.28 }); string(g, look, ground, 4.4); for (let h = 1; h < 4 * s.u; h++) g.circle(put([90 - (C * h) / 4, AIM.lo - (SPIN * h) / 4]), 4.2, { fill: look.paper, stroke: look.edge, width: 1.2 }); }

    // Flight B, over the ground
    const act = phase(s.w, 0.45, 1), since = env.since?.go ?? Infinity, part = Number.isFinite(since) ? easeOut(clamp(since / 3)) * 0.35 + clamp(since / 3) * 0.65 : act;
    const fly = (la, head, k) => {
      const P = flight(la, head).map(([a, b]) => put([a, b + s.lonB])), n = Math.round(k * (P.length - 1)), A = put([la, s.lonB]);
      if (la < 85) { if (s.aim > 0 && k > 0) g.line(aimed(la, head).map(([a, b]) => put([a, b + s.lonB])).filter((p) => p[2] > 0), { stroke: shade(look.cloud, 0.9), width: 2.2, dash: [8, 7], alpha: s.aim * clamp(k * 3) }); }
      const T = P.slice(0, n + 1).filter((p) => p[2] > 0); if (n > 1) { g.line(T.map(([x, y]) => [x + 2, y + 3]), { stroke: look.night, width: 5, alpha: 0.25 }); string(g, look, T, 4.4); }
      if (k > 0) g.circle(A, 6.5, { fill: shade(B, 0.25), stroke: look.edge, width: 1.3, alpha: clamp(k * 6) }).circle(A, 2.4, { fill: shade(B, -0.5), alpha: clamp(k * 6) });
      const e = P[n]; if (e[2] > 0) { g.shadow([e[0] + 5, e[1] + 3], rB * 0.8, rB * 0.3, 0.4 * clamp(e[2] * 6)); parcel(g, look, { at: e, r: rB, lean: 0.06 * Math.sin(t * 0.9), alpha: clamp(e[2] * 6), t }); }
    };
    if (s.south > 0) fly(-90 * (1 - phase(s.south, 0, 0.55)), 180, phase(s.south, 0.5, 1));
    if (s.u > 0.002) { const e = put([90 - C * s.u, AIM.lo - SPIN * s.u]); g.shadow([e[0] + 5, e[1] + 3], 20, 8, 0.4); parcel(g, look, { at: e, r: lerp(rB, 24, clamp(s.u * 6)), lean: 0.06 * Math.sin(t * 0.9), t }); }
    else fly(s.from, s.head, part);

    if (s.storm > 0) low(g, look, s, onGlobe(o, ...SPOT), t);
  },
  notes: {
    answer: "Wind curves because the ground turns while the air is moving over it. The air keeps going the way it was going, but the Earth spins underneath, so the track it leaves on the map bends. North of the equator it bends to the right, and south of it to the left. This is the Coriolis effect.",
    meet: [
      ["Hurricanes", "They turn counterclockwise north of the equator and clockwise south of it. They almost never form within 5 degrees of the equator, where the bend is too weak to start the spin."],
      ["Flights across the Atlantic", "The jet stream blows from the west because air heading for the pole gets bent to the right. Riding it can take an hour off the trip from New York to London."],
      ["The trade winds", "Air flowing toward the equator is bent toward the west. Sailing ships used that steady wind to cross from Europe to the Americas."],
      ["Long-range guns", "Gunners who fire over tens of kilometers correct their aim for it, and they correct the other way on the other side of the equator."],
    ],
    number: ["1,670", "Kilometers an hour (1,040 mph): how fast the ground at the equator is carried east. At the poles it only turns on the spot."],
    wrong: ["It makes sinks drain one way in the north and the other way in the south.", "A sink is too small and drains too fast. The shape of the bowl and the way the water was poured decide which way it turns."],
    about: { name: "Coriolis force", wiki: "https://en.wikipedia.org/wiki/Coriolis_force" }, see: ["weather/hurricane", "motion/gyroscope", "motion/centripetal-force", "cartography/mercator-projection"],
  },
};

/** A brass map pin with its point at p. up 0-1 lifts it off the page. */
function pin(g, look, [x, y, z], up) {
  if (z < 0) return; const B = brass(look), Y = y - 520 * up * up, o = { stroke: look.edge, width: 1.3 };
  g.with({ alpha: 1 - 0.9 * up }, () => g.line([[x, y], [x + 26, y + 11]], { stroke: look.night, thick: 4, alpha: 0.35, cap: "round" }));
  g.line([[x, Y], [x + 7, Y - 34]], { stroke: look.edge, thick: 4.6 }).line([[x, Y], [x + 7, Y - 34]], { stroke: shade(look.cloud, 0.2), thick: 2.4 });
  g.circle([x + 9, Y - 44], 13, { fill: g.radial([x + 9, Y - 44], 15, [[0, shade(B, 0.75)], [0.45, shade(B, 0.1)], [1, shade(B, -0.45)]], [x + 4, Y - 50]), ...o });
}
/** How far the ground is carried in three hours, at three latitudes. The lengths are the real ones for this globe. */
function speeds(g, look, s, o, env) {
  const B = brass(look), base = s.lon - 27; // where the ground started, held still in space
  for (const la of [0, 30, 60]) {
    const sweep = 45 * s.speed, P = range(31, (k) => onGlobe({ ...o, lon: s.lon }, la, base + (sweep * k) / 30)); if (sweep < 1) continue;
    const a = clamp(s.speed * 4), [e, d] = [P[30], P[27]], w = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1, u = [(e[0] - d[0]) / w, (e[1] - d[1]) / w], n = [-u[1], u[0]], h = Math.min(17, sweep), c = shade(look.sun, 0.1);
    const body = P.map((p, k) => (k === 30 ? [p[0] - u[0] * h * 0.6, p[1] - u[1] * h * 0.6] : p)).filter((p, k) => k === 30 || Math.hypot(p[0] - e[0], p[1] - e[1]) > h * 0.7), tip = [[e[0] + u[0] * 5, e[1] + u[1] * 5], [e[0] - u[0] * h + n[0] * 11, e[1] - u[1] * h + n[1] * 11], [e[0] - u[0] * h - n[0] * 11, e[1] - u[1] * h - n[1] * 11]];
    g.with({ alpha: a }, () => { g.line(body, { stroke: look.edge, thick: 9.5, cap: "butt" }).poly(tip, { fill: c, stroke: look.edge, width: 1.4 }).line(body, { stroke: c, thick: 7, cap: "butt" }).circle(P[0], 7.5, { fill: shade(B, 0.2), stroke: look.edge, width: 1.3 }); });
    if (!env.thumb) g.label(`${HOURLY(la).toLocaleString("en-US")} km/h`, [(P[0][0] + e[0]) / 2, P[15][1] + 26], { size: 17, bold: true, color: shade(look.cloud, 0.4), halo: shade(look.sea, -0.18), alpha: phase(s.speed, 0.6, 1) });
  }
}
/** A low over the sea, with air drawn in from eight sides. One stream carries the parcel. */
function low(g, look, s, at, t) {
  const k = phase(s.storm, 0.2, 0.8), move = (p) => p.map(([x, y]) => [at[0] + x, at[1] + y]);
  g.with({ alpha: k }, () => {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; if (i === 5) continue; const path = move(swing(LOW, a)); g.line(path, { stroke: shade(look.cloud, 0.2), width: 1.1, alpha: 0.4 }); wind(g, look, path.filter((_, j) => j % 3 === 0), { t: t + i * 1.7, n: 3, long: 0.2, speed: 0.07, thick: 2.6, seed: i, color: shade(look.cloud, 0.4) }); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; g.line([[at[0] + 100 * Math.cos(a), at[1] + 100 * Math.sin(a)], [at[0] + 30 * Math.cos(a), at[1] + 30 * Math.sin(a)]], { stroke: shade(look.cloud, 0.2), width: 1.1, dash: [2, 7], alpha: 0.5 }); }
  });
  cyclone(g, look, { at, r: 31 * lerp(0.35, 1, k), eye: 0.12, turn: t * 0.12, seed: 2, alpha: phase(s.storm, 0.05, 0.4) });
  const path = move(swing(LOW, (5 / 8) * TAU + 0.2)), q = 0.5 * phase(s.storm, 0.45, 1), T = upto(path, q); if (q > 0.01) { string(g, look, T, 4); parcel(g, look, { at: along(path, q).p, r: 7.5, lean: 0.08 * Math.sin(t), t }); }
}
