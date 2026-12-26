// A nine-ton ship under three parachutes, at dusk. 1 unit is 10 cm: each canopy is 35 m across laid flat and about 24 m when full of air.
// One line of physics runs the page: the push of the air is half its density times speed squared times area. The two arrows are drawn from it.
import { TAU, clamp, hash, lerp, mod, phase, range, rad, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { turned } from "../../engine/solid.mjs";
import { capsule, craft, onPage, parachute, puff, stars } from "./parts.mjs";

const W = 9300 * 9.81, BARE = 18, SMALL = 40, FULL = 818, R = 120, LONG = 330, TOP = 42, TILT = 23.5, TIED = 0.235;
const sx = Math.sign(turned([0, 0, 1], [["y", 90]])[0]), sy = Math.sign(turned([0, 0, 1], [["x", 90]])[1]);
/** The two turns that point a canopy `tilt` degrees from straight up, toward the compass direction az. */
const aim = (tilt, az) => { const x = Math.sin(rad(tilt)) * Math.cos(rad(az)), y = Math.sin(rad(tilt)) * Math.sin(rad(az)), a = Math.asin(x); return [(sx * a * 180) / Math.PI, (sy * Math.asin(y / Math.cos(a)) * 180) / Math.PI]; };
const wide = (open) => lerp(0.1, 1, smooth(open));
/** How each of the three canopies stands now. The second one can be lost. */
const canopies = (s, env) => { const c = env.since?.fail < 99 ? env.since.fail : 0, lost = phase(c, 0, 1.6); return range(3, (i) => ({ az: 4 + i * 120, open: i === 1 ? lerp(s.open, 0.16, lost) : s.open, tilt: i === 1 ? TILT + 15 * lost : TILT - 3 * lost, long: LONG * s.out, r: R * lerp(0.02, 1, s.out) })); };
const area = (s, cs) => BARE + SMALL * clamp(s.small) * (1 - clamp(s.small - 1)) + s.out * cs.reduce((a, c) => a + FULL * wide(c.open) ** 2, 0);
const fall = (s, env) => { const cs = canopies(s, env), A = area(s, cs), v = lerp(s.v, Math.sqrt((2 * W) / (s.rho * A)), s.free); return { cs, v, push: (0.5 * s.rho * v * v * A) / W }; };
/** A point on the hem of a canopy, in the ship's space. a goes around it in turns. */
const hem = (c, a) => { const f = rad(88), k = wide(c.open), z = c.long * lerp(1.02, 0.94, c.open) + c.r * lerp(1.25, 0.72, smooth(c.open)) * Math.cos(f), [l0, l1] = aim(c.tilt, c.az), p = turned([c.r * k * Math.sin(f) * Math.cos(a * TAU), c.r * k * Math.sin(f) * Math.sin(a * TAU), z], [["y", l0], ["x", l1]]); return [p[0], p[1], p[2] + TOP]; };
const pose = (s) => ({ at: [0, 0], yaw: s.yaw, pitch: s.pitch });
const start = { out: 0, open: 0, small: 0 };

export default {
  ask: "How can a few sheets of thin cloth stop a ship that weighs nine tons?",
  live: true, still: 1.4,
  opening: { pitch: 26, yaw: 0, out: 1, open: 1, small: 2, v: 7.8, rho: 1.225, free: 0, arrows: 0, cloud: 30, sea: 0 },
  frame: [-280, -500, 560, 560], tall: [-250, -500, 500, 620],
  title: { set: {}, frame: [-262, -462, 540, 520], tall: [-262, -500, 524, 600], room: [0.27, 0.02, 1, 1], at: "bl" },
  beats: [
    { say: "The ship drops out of the fire at 500 kilometers (300 miles) an hour. The air now pushes up on it as hard as its weight pulls down, so from here it slows only as the air gets thicker.", at: "l", set: { ...start, pitch: 9, v: 139, rho: 0.525, arrows: 1, cloud: 420 }, frame: [-94, -96, 188, 146], tall: [-90, -112, 180, 210] },
    { say: "Cloth catches more air. Two small parachutes go out first. The push grows to more than twice the weight, and the ship starts to slow.", at: "r", set: { ...start, small: 1, pitch: 9, v: 110, rho: 0.6, arrows: 1, cloud: 210 }, frame: [-120, -352, 240, 400], tall: [-120, -352, 240, 420] },
    { say: "Then come three big ones. If they opened wide at this speed, the air would tear them. A cord around each hem holds it nearly shut, like the neck of a bag.", at: "l", set: { small: 2, out: 1, open: TIED, pitch: 8, yaw: 26, v: 58, rho: 0.93, cloud: 700 }, frame: [-172, -500, 344, 240], tall: [-180, -535, 360, 420] },
    { say: "Small blades cut the cords, and the cloth fills with air.", at: "r", set: { pitch: -79, yaw: 26, v: 12, rho: 1.05, cloud: 900 }, frame: [-250, -275, 500, 395], tall: [-232, -330, 464, 500], room: [0, 0.03, 0.665, 0.99] },
    { say: "Now slow air pushes as hard as fast air did before.", size: "l", at: "r", set: { pitch: 9, yaw: 26, arrows: 1, cloud: 420 }, frame: [-100, -146, 200, 190], tall: [-90, -134, 180, 226] },
    { say: "Three sheets that wide catch so much air that a slow fall is enough to hold up nine tons. The ship meets the sea at 28 kilometers (17 miles) an hour.", at: "l", set: { pitch: 7, yaw: 26, cloud: 1100, sea: 1 }, frame: [-270, -462, 540, 540], tall: [-262, -500, 524, 640] },
  ],
  play: { say: "Pull the hem in until the ship falls faster than 100 kilometers (60 miles) an hour. The push still settles at the weight. Then lose one, as Apollo 15 did.", at: "bl", set: { open: 0.62, free: 1, pitch: 9, yaw: 26, arrows: 1, cloud: 120, sea: 0 }, frame: [-330, -478, 660, 520], tall: [-262, -500, 524, 610], room: [0.2, 0.04, 1, 0.79] },
  handles: [{ key: "open", min: 0.2, max: 1, label: "How wide the parachutes are open", from: 7, value: (s, env) => `The ship falls at ${Math.round(fall(s, env).v * 3.6)} kilometers an hour, and the push equals the weight`, at: (s, env) => onPage(pose(s), hem(canopies(s, env)[0], -30 / 360)) }],
  buttons: [{ name: "fail", label: "Lose one", from: 7, says: "One parachute collapses. The other two hold the ship, which now falls at 34 kilometers an hour", lasts: 4, set: { open: 1 } }],
  thumb: 0, strip: [1, 3, 4, 6],
  draw(g, s, env) {
    const { look, t = 0, view, thumb } = env, [x0, y0, x1, y1] = view, { cs, v, push } = fall(s, env), below = phase(-s.pitch, 5, 50), side = Math.cos(rad(s.pitch)), warm = mix(look.char, look.flame, 0.3);
    g.flood(g.linear([0, y0], [0, y1], [[0, look.ground], [0.55, mix(look.ground, look.char, 0.62)], [1, mix(mix(look.char, look.ground, 0.25), warm, 0.75 * (1 - below))]]));
    if (below > 0.01) g.flood(g.radial([0, 0], Math.max(x1 - x0, y1 - y0) * 0.62, [[0, mix(look.char, look.air, 0.16)], [0.55, mix(look.char, look.ground, 0.25)], [1, look.ground]]), { alpha: below });
    stars(g, look, { alpha: 0.45, n: 90, t, clear: (p) => clamp(1.1 - (1.6 * (p[1] - y0)) / (y1 - y0)) });
    clouds(g, look, s, view, t);
    if (s.sea > 0.005) sea(g, look, (1 - smooth(s.sea)) * 900, view, t);
    const big = 1 + 0.5 * phase(g.px, 0.25, 0.6), X = Math.max(40 + 9 * big, (env.tall ? 58 : 92) * g.px);
    rush(g, look, view, v, side * (1 - s.sea), t, s, +!!env.tall, X);
    const cloth = { ...look, char: mix(look.char, mix(look.fire, look.flame, 0.35), below) }; // from below, the evening light shines through the cloth
    craft(g, pose(s), (w) => {
      capsule(w, look, { burnt: 0.7 });
      if (s.small > 0.004 && s.small < 1.996) { const up = 1500 * Math.max(0, s.small - 1) ** 1.6, d = clamp(s.small); for (const m of [-1, 1]) parachute(w, look, { at: [m * 3, 0, TOP + up], r: 27 * phase(d, 0, 0.3), long: 240 * d, open: phase(d, 0.45, 1), lean: [m * 7.2, 0], gores: 16, t }); }
      if (s.out > 0.003) cs.forEach((c, i) => parachute(w, cloth, { at: [0, 0, TOP], r: c.r, long: c.long, open: c.open, lean: aim(c.tilt, c.az), t: t + i * 0.9 }));
    });
    // the cord around each hem, and how it runs off once it is cut
    const tie = s.out * (1 - phase(s.open, 0.5, 0.75)) * phase(s.out, 0.7, 1) * (1 - s.free);
    if (tie > 0.01) for (const c of cs) { const keep = 1 - phase(s.open, TIED, 0.7), n = 48, eye = s.yaw, q = range(n + 1, (i) => i / n).filter((u) => u <= keep).map((u) => { const a = u - 0.25 - eye / 360 - 0.25; return { p: onPage(pose(s), hem(c, a)), near: Math.sin(a * TAU + rad(s.yaw)) < 0.12 }; }); let run = []; const flush = () => { if (run.length > 1) g.line(run, { stroke: look.edge, thick: 4.6, alpha: tie, cap: "round" }).line(run, { stroke: look.fire, thick: 3, alpha: tie, cap: "round" }); run = []; }; for (const e of q) { if (e.near) run.push(e.p); else flush(); } flush(); }
    if (s.sea > 0.9) splash(g, look, (s.sea - 0.9) * 10, t);
    // the two pushes, from the numbers, and the speed
    if (s.arrows > 0.02 && !thumb) {
      const U = 58, y = -21, a = s.arrows, o = { thick: 4.2 * big, head: 13 * big };
      g.with({ alpha: a }, () => { g.arrow([-X, y], [-X, y + U * big], { stroke: look.hull, ...o }); g.arrow([X, y], [X, y - U * big * push], { stroke: look.air, ...o }); });
      g.label("weight", [-X, y - 7 * big], { size: env.tall ? 15 : 20, italic: true, serif: true, color: look.hull, alpha: a }).label("air", [X, y + 13 * big], { size: env.tall ? 15 : 20, italic: true, serif: true, color: look.air, alpha: a });
      const k = v * 3.6, n = k > 95 ? Math.round(k / 10) * 10 : Math.round(k); g.label(`${n} km/h`, [0, 26 * big + 26 * s.sea], { size: env.tall ? 22 : 34, serif: true, color: look.ink, alpha: a });
    }
  },
  notes: {
    answer: "Falling through air makes the air push back, and the push grows with speed and with area. A ship under three huge parachutes has so much more area that slow air pushes as hard as fast air did without them. The push balances the ship's weight at about 28 kilometers (17 miles) an hour. Without parachutes it would hit the sea at more than 300.",
    meet: [
      ["Orion", "NASA's ship for the Moon uses 11 parachutes on the way down. The three big ones measure 116 feet, about 35 meters, across when laid flat."],
      ["Apollo 15", "One of its three parachutes collapsed in 1971. The crew hit the sea at 22 miles an hour instead of 19 (35 kilometers an hour, not 30) and climbed out unhurt."],
      ["Dandelions", "Each seed hangs from a ring of about 100 fine hairs. Most of that parachute is empty space, but the air can hardly get through the gaps."],
      ["Mars", "The air there is only about one hundredth as thick as ours. Even a parachute 21 meters (70 feet) wide left the rover Perseverance falling at about 320 kilometers (200 miles) an hour, so rockets did the rest."],
    ],
    number: ["140 ×", "How many times the ship's own weight the air would pull with, if all three opened wide at 500 kilometers an hour."],
    wrong: ["The air pushes harder once the parachute is open.", "Only for the few seconds while the ship slows. After that the push equals the weight, the same as before it opened. What changed is the speed."],
    about: { name: "Parachute", wiki: "https://en.wikipedia.org/wiki/Parachute" }, see: ["motion/terminal-velocity", "motion/free-fall", "spaceflight/heat-shield", "spaceflight/booster-landing"],
  },
};
/** Air rushing up past the ship. The lines are as long as the ship is fast. */
function rush(g, look, [x0, y0, x1, y1], v, side, t, s, tall, X) {
  const H = y1 - y0, L = v * 0.55 * side + 2, fast = phase(v, 15, 90), slow = 1 - fast;
  // the air parts ahead of the wide front and closes again behind the ship. It thins out toward the words
  const part = (x, y) => { const k = y > 2 ? 1 - smooth(clamp((y - 2) / 120)) : 1 - 0.8 * smooth(clamp(-y / 210)); return [Math.sign(x) * Math.sqrt(x * x + 1050 * k * side), y]; };
  const set = (n, speed, a, seed) => {
    if (a < 0.02) return; const all = range(n, (i) => { const x = lerp(x0, x1, (((i * 0.618) % 1) + 0.5 * hash(i, seed) / n + 1) % 1), near = tall ? 1 : 1 - smooth(clamp((Math.abs(x) / (x1 - x0) - 0.24) / 0.1)), y = y0 + mod(hash(i, seed + 1) * (H + 2 * L) - t * speed * H * (0.7 + 0.6 * hash(i, seed + 2)), H + 2 * L) - L, l = L * (0.6 + 0.8 * hash(i, seed + 3)) * near; const q = range(17, (j) => part(x, y + (l * j) / 16)); return near > 0.04 && !(s.arrows > 0.3 && q.some(([a, b]) => (Math.abs(a) < 28 && b > 14 && b < 44) || (Math.abs(Math.abs(a) - X) < 7 + 5 * tall && b > -105 && b < 50))) && q; }).filter(Boolean);
    if (all.length) g.line(all, { stroke: look.air, width: 1.3, alpha: a * 0.6, cap: "round", join: "round" }).line(all.map((q) => q.slice(0, 6)), { stroke: look.air, width: 1.5, alpha: a, cap: "round", join: "round" });
  };
  set(84, 1.5, 0.5 * fast * side, 11); set(40, 0.16, 0.36 * slow * side, 21);
}
/** A floor of evening cloud, lit from the left by a sun that has nearly set. It rises past the ship as it falls. */
function clouds(g, look, s, [x0, y0, x1, y1], t) {
  const base = s.cloud + 40, L = [-1500, base - 330], body = mix(look.char, look.steel, 0.22); if (base - 260 > y1 || s.pitch < -30) return;
  const P = range(54, (i) => { const row = i % 3, x = (hash(i, 91) - 0.5) * 1900 + Math.sin(t * 0.05 + i) * 4, r = (50 + 62 * hash(i, 92)) * (0.75 + 0.22 * row), away = x1 - x0 > y1 - y0 ? 0.42 * Math.max(0, 40 - x) : 0; return { x, y: base + away - 40 + row * 62 + 26 * Math.sin(x * 0.008 + row) + r * 0.3, r, row, i }; }).filter((p) => p.x + p.r * 1.3 > x0 && p.x - p.r * 1.3 < x1 && p.y - p.r * 1.3 < y1).sort((a, b) => a.row - b.row || a.y - b.y);
  for (const p of P) puff(g, look, [p.x, p.y], p.r, L, 2600, mix(body, look.ground, 0.14 + 0.2 * p.row), 0.52, p.i * 17);
  if (y1 > base + 30) g.rect(x0, base + 30, x1 - x0, y1 - base - 30, { fill: g.linear([0, base + 30], [0, base + 210], [[0, alpha(look.ground, 0)], [1, look.ground]]) });
}
/** The sea at dusk, with the canopies' color broken up on it. */
function sea(g, look, dy, [x0, , x1, y1], t) {
  const top = -58 + dy, deep = mix(look.sea, look.ground, 0.62); if (top > y1) return;
  g.rect(x0, top, x1 - x0, Math.max(1, y1 - top), { fill: g.linear([0, top], [0, top + 190], [[0, mix(mix(look.sea, look.char, 0.45), look.flame, 0.16)], [0.25, mix(look.sea, look.ground, 0.4)], [1, deep]]) }); g.line([[x0, top], [x1, top]], { stroke: mix(look.air, look.fire, 0.4), width: 1.2, alpha: 0.5 });
  for (let i = 0; i < 230; i++) { const u = hash(i, 81) ** 1.6, y = top + 4 + u * 175, x = lerp(x0, x1, hash(i, 82)), w = (5 + 40 * u) * (0.5 + hash(i, 83)), near = Math.exp(-((Math.abs(x) - 95) ** 2) / 5200), k = near * hash(i, 84); g.line([[x - w, y], [x, y - 1.2 - 2 * u], [x + w, y]], { stroke: k > 0.34 ? mix(look.flame, look.hull, hash(i, 85) * 0.7) : look.air, width: 0.8 + 1.1 * u, alpha: (k > 0.34 ? 0.62 : 0.24) * (0.7 + 0.3 * Math.sin(t * 1.4 + i)), join: "round" }); }
}
/** Rings and spray where the ship meets the water. */
function splash(g, look, k, t) {
  for (let i = 0; i < 5; i++) { const u = mod(i / 5 + t * 0.09, 1), r = 30 + 110 * u; g.ellipse([0, 2 + 6 * u], r, r * 0.17, { stroke: look.hull, width: 1.6 * (1 - u) + 0.5, alpha: k * 0.7 * (1 - u) * phase(u, 0, 0.12) }); }
  const lip = (r, d, w, a) => range(3, (j) => g.line(range(25, (i) => { const u = i / 24, q = Math.PI * (0.02 + 0.96 * u); return [r * Math.cos(q), -3 + d * Math.sin(q) + 0.45 * Math.sin(i * 0.8 + j * 2 + t * 1.5) + j * 1.9]; }), { stroke: j === 1 ? look.air : look.hull, thick: w * (1 - j * 0.25), alpha: k * a * (1 - 0.25 * j), cap: "round", join: "round" }));
  g.poly(range(33, (i) => { const q = (i / 16) * Math.PI; return [30 * Math.cos(q), -1.5 + 5.2 * Math.sin(q) + (Math.sin(q) < 0 ? 4 : 0)]; }), { fill: mix(look.sea, look.ground, 0.45), alpha: k }); lip(29.5, 5.6, 1.7, 0.95);
  for (let i = 0; i < 64; i++) { const m = i % 2 ? 1 : -1, u = 0.08 + 0.84 * hash(i, 73), far = 14 + 40 * hash(i, 71), high = 26 * hash(i, 72) ** 1.4 + 4; g.circle([m * (27 + far * u), 1 - 4 * high * u * (1 - u) + 3 * hash(i, 75)], (0.45 + 1.5 * hash(i, 74) ** 2) * (1.2 - 0.6 * u) * k, { fill: i % 3 ? look.hull : look.air, alpha: 0.95 }); }
}
