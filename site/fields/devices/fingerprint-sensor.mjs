import { add, clamp, dist, hash, lerp, phase, polar, rad, range, smooth, spread, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { MINE, TWIN } from "./_fingerprint-sensor.mjs";

// One fingertip, 20 units to the millimeter: a unit is one dot of the sensor. The ends and forks were found on the ridges that are drawn.
const C = [150, 200], TILT = -16, NEEDED = 20, NEAR = 5;
const world = (p, deg = TILT) => turn(p, rad(deg), C);
/** Rounds the corners of a ridge that was stored as short steps. */
const soft = (l) => (l.length < 3 ? l : [l[0], ...l.slice(0, -1).flatMap((a, i) => { const b = l[i + 1]; return [[0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]]; }), l.at(-1)]);
const RIDGES = MINE.ridges.map(soft), SKIN = [RIDGES, TWIN.ridges.map(soft)], OLD = MINE.marks;
/** What a second touch finds: the 36 points nearest the middle, each a hair off, because skin stretches. */
const touch = (marks, seed) => [...marks].sort((a, b) => dist(a, [150, 190]) - dist(b, [150, 190])).slice(0, 36).map(([x, y, t], i) => [x + 1.4 * spread(i, seed), y + 1.4 * spread(i, seed + 1), t]);
const NEW = [touch(OLD, 5), touch(TWIN.marks, 8)];
const links = (m) => m.flatMap((a, i) => m.map((b, j) => [dist(a, b), j]).filter(([, j]) => j !== i).sort((p, q) => p[0] - q[0]).slice(0, 2).map(([, j]) => [i, j])).filter(([i, j], n, all) => i < j || !all.some(([a, b]) => a === j && b === i));
const LINKS = [links(OLD), links(NEW[0]), links(NEW[1])];
const TIP = through([[-6, 760], [-9, 430], [-8, 300], [-9, 205], [5, 112], [48, 41], [108, 5], [150, -2], [192, 5], [252, 41], [295, 112], [309, 205], [308, 300], [309, 430], [306, 760]], 14);
/** For every dot of the sensor, how far it is from the middle of the nearest ridge. */
let field = null;
const near = (x, y) => {
  if (!field) { field = new Float32Array(300 * 400).fill(9); for (const l of RIDGES) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], ux = b[0] - a[0], uy = b[1] - a[1], L = ux * ux + uy * uy || 1; for (let v = Math.max(0, Math.floor(Math.min(a[1], b[1]) - 3)); v <= Math.min(399, Math.max(a[1], b[1]) + 3); v++) for (let u = Math.max(0, Math.floor(Math.min(a[0], b[0]) - 3)); u <= Math.min(299, Math.max(a[0], b[0]) + 3); u++) { const k = clamp(((u - a[0]) * ux + (v - a[1]) * uy) / L), d = Math.hypot(u - a[0] - k * ux, v - a[1] - k * uy), q = v * 300 + u; if (d < field[q]) field[q] = d; } } }
  const u = Math.round(x), v = Math.round(y); return u < 0 || v < 0 || u > 299 || v > 399 ? 9 : field[v * 300 + u];
};
const place = (s, [x, y]) => add(turn([x, y], rad(s.rot), C), [s.dx, s.dy]);
/** The new points in place, how close each comes to an old one (1 lands on it), and how many land. */
function fit(s) {
  const who = s.who > 0.5 ? 1 : 0, used = new Set(), pts = NEW[who].map((m) => place(s, m));
  const hits = pts.map((p) => { let b = -1, d = 9; OLD.forEach((q, i) => { const e = dist(p, q); if (e < d && !used.has(i)) { d = e; b = i; } }); if (b >= 0 && d < NEAR) used.add(b); return { to: b, k: smooth(clamp((9 - d) / 4)), on: d < NEAR }; });
  return { pts, hits, who, sum: hits.reduce((n, h) => n + h.k, 0), n: hits.filter((h) => h.on).length };
}
const MARKS = [[97, 171], [122, 168], [111, 218], [90, 205]]; // two ends and two forks close together
const EYE = world([104, 193]), frame = (u, v, w, h, c = C) => [c[0] - u * w, c[1] - v * h, w, h];

export default {
  ask: "How does a phone tell your finger from all others?",
  opening: { turn: TILT, sweep: -420, stars: 0, trace: 0, gone: 0, web: 0, second: 0, dx: 0, dy: 0, rot: 0, who: 0, count: 0 },
  frame: frame(0.68, 0.6, 560, 350), tall: frame(0.5, 0.56, 350, 520),
  title: { set: {}, frame: frame(0.735, 0.655, 570, 356), tall: frame(0.52, 0.62, 350, 600), at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "A fingertip is folded into ridges, like a plowed field. When it lands on glass, only the ridges touch. The grooves between them don't.", frame: [-150, 62, 330, 206], tall: frame(0.5, 0.6, 190, 260), at: "l", room: [0, 0, 1, 1] },
    { say: "A sensor under the glass feels where skin touches, at twenty dots to the millimeter. The dots draw the pattern.", flood: "edge", set: { sweep: EYE[0] + 6 }, frame: frame(0.5, 0.44, 104, 65, EYE), tall: frame(0.5, 0.46, 46, 70, EYE), at: "bl", room: [0, 0, 1, 1] },
    { say: "Here a ridge comes to an end. There, one forks in two.", flood: "edge", set: { sweep: 330, trace: 1 }, frame: frame(0.44, 0.49, 116, 72.5, EYE), tall: frame(0.5, 0.46, 46, 70, EYE), at: "br", room: [0, 0, 1, 1] },
    { say: "This finger has 45 such places. Nobody has ever found two people who share them all, and even identical twins differ.", flood: "edge", set: { sweep: 1400, turn: 0, stars: 1 }, frame: frame(0.64, 0.5, 640, 400), tall: frame(0.5, 0.5, 330, 420), at: "l", room: [0, 0, 1, 1] },
    { say: "One way is to keep the points\nand forget the ridges.", size: "l", flood: "edge", set: { sweep: 1400, turn: 0, stars: 1, gone: 1, web: 1 }, frame: frame(0.655, 0.5, 575, 359), tall: frame(0.5, 0.5, 320, 410), at: "l", room: [0, 0, 1, 1] },
    { say: "The next touch comes in crooked and catches only 36 of the points, all turned and shifted.", flood: "edge", set: { sweep: 1400, turn: 0, stars: 1, gone: 1, web: 1, second: 1, dx: 96, dy: -34, rot: 34 }, frame: frame(0.52, 0.5, 700, 437), tall: frame(0.38, 0.52, 430, 540), at: "l", room: [0, 0, 1, 1] },
    { say: "The phone turns the new map and slides it over the old one. When enough points land, it opens. Another finger hardly ever puts them in these places.", flood: "edge", set: { sweep: 1400, turn: 0, stars: 1, gone: 1, web: 1, second: 1, count: 1 }, frame: frame(0.35, 0.49, 720, 450), tall: frame(0.5, 0.5, 330, 420), at: "r", room: [0, 0, 1, 1] },
  ],
  play: { say: "Slide and turn the new map until the phone opens. Then try to make the twin's finger fit.", flood: "edge", set: { dx: 74, dy: 26, rot: -31 }, frame: frame(0.56, 0.49, 720, 450), tall: frame(0.46, 0.5, 440, 540), at: "l", room: [0, 0, 1, 1] },
  choices: true, buttons: [
    { name: "twin", label: "The twin's finger", from: 8, set: { who: 1, dx: 70, dy: -20, rot: 26 }, says: (s) => "The twin's map lies over yours, turned and shifted. At best, about 11 of its 36 points land" },
    { name: "mine", label: "Your finger", from: 8, set: { who: 0, dx: 74, dy: 26, rot: -31 }, says: "Your own second touch lies over the old map, turned and shifted" },
  ],
  handles: [
    { keys: ["dx", "dy"], ranges: [[-60, 150], [-130, 130]], label: ["Slide the new map, left and right", "Slide the new map, up and down"], from: 8, keeps: true, value: (s) => told(s), at: (s) => add(C, [s.dx, s.dy]), drag: (p, s) => { const d = [clamp(p[0] - C[0], -60, 150), clamp(p[1] - C[1], -130, 130)], home = s.who < 0.5 && Math.abs(s.rot) < 5 && Math.hypot(...d) < 7; return { dx: home ? 0 : d[0], dy: home ? 0 : d[1] }; } },
    { key: "rot", min: -180, max: 180, label: "Turn the new map, in degrees", from: 8, keeps: true, value: (s) => told(s), at: (s) => add(add(C, [s.dx, s.dy]), polar(159, rad(s.rot))), drag: (p, s) => { const a = (Math.atan2(p[1] - C[1] - s.dy, p[0] - C[0] - s.dx) * 180) / Math.PI; return s.who < 0.5 && Math.abs(a) < 4 ? 0 : a; } },
  ],
  draw(g, s, env) {
    const { look: K, view: [x0, y0, x1, y1] } = env, px = g.px;
    g.flood(K.ground);
    const body = () => g.with({ rot: rad(s.turn), at: C }, () => g.with({ at: [-C[0], -C[1]] }, () => skin(g, K, px)));
    if (s.sweep < x1) body();
    if (s.sweep > x0) {
      const lines = s.gone < 1 ? (s.gone > 0 ? RIDGES.map((l) => l.slice(0, Math.max(1, Math.round(l.length * (1 - smooth(clamp(s.gone * 1.25 - 0.25 * hash(l.length, 3)))))))).filter((l) => l.length > 1) : RIDGES) : [], dot = clamp((1 / px - (env.tall ? 4.6 : 8)) / (env.tall ? 2 : 3.5));
      g.with({ clip: [[x0 - 1, y0 - 1], [s.sweep, y0 - 1], [s.sweep, y1 + 1], [x0 - 1, y1 + 1]] }, () => {
        g.flood(K.edge); const T = (f) => g.with({ rot: rad(s.turn), at: C }, () => g.with({ at: [-C[0], -C[1]] }, f));
        if (lines.length && dot < 1) T(() => g.line(lines, { stroke: K.charge, thick: 4.6, alpha: (0.62 - 0.24 * s.stars) * (1 - dot) }));
        if (dot > 0) dots(g, K, s, env, dot);
        if (s.trace > 0) T(() => trace(g, K, s.trace)); if (s.trace > 0) MARKS.forEach((p, i) => said(g, K, i % 2 ? "fork" : "end", add(world(p, s.turn), [4.8, -2.6]), { anchor: "start", size: env.tall ? 21 : 34, serif: true, italic: true, alpha: phase(s.trace, 0.7 + 0.05 * i, 0.85 + 0.05 * i), halo: K.edge }));
      });
      if (s.sweep < x1) g.beam([[s.sweep, y0 - 4], [s.sweep, y1 + 4]], K.charge, { thick: 3 * px, glow: 1.4, alpha: 0.9 }); // the line that the sensor reads now
    }
    if (s.stars > 0) this.maps(g, s, env);
  },
  /** The two star maps, one over the other. */
  maps(g, s, env) {
    const { look: K } = env, f = s.second > 0 ? fit(s) : null, bloom = f ? smooth(clamp((f.sum - 18) / 10)) * smooth(clamp(s.second * 2 - 1)) : 0;
    g.with({ rot: rad(s.turn), at: C }, () => g.with({ at: [-C[0], -C[1]] }, () => {
      if (bloom > 0) { g.glow(C, 300, K.charge, 0.3 * bloom); g.line(RIDGES.map((l) => l.slice(0, Math.max(2, Math.ceil(l.length * bloom)))), { stroke: K.charge, thick: 4.4, alpha: 0.42 * bloom }); }
      web(g, K, OLD, LINKS[0], K.glass, 0.5 * s.web); OLD.forEach((m, i) => { const k = smooth(clamp(s.stars * 1.9 - 0.9 * hash(i, 4))); star(g, m, m[2], K.glass, k, 1); });
    }));
    if (!f) return;
    const come = 1 - smooth(s.second), swap = s.who, shift = (w) => [620 * come + (w ? 720 * (1 - swap) : -900 * swap), 0];
    for (const w of [0, 1]) {
      const d = shift(w); if (Math.abs(d[0]) > 700) continue; const pts = w === f.who ? f.pts : NEW[w].map((m) => place(s, m)), hot = w === f.who && Math.abs(d[0]) < 1;
      g.with({ at: d }, () => {
        g.with({ at: add(C, [s.dx, s.dy]), rot: rad(s.rot), alpha: 1 - bloom }, () => g.with({ at: [-C[0], -C[1]] }, () => { // the finger itself, on the far side of the glass
          g.poly(TIP, { fill: g.radial([118, 140], 420, [[0, alpha(K.skin, 0.34)], [0.45, alpha(K.skin, 0.2)], [1, alpha(K.skin, 0)]]) }).line(SKIN[w], { stroke: g.radial([118, 140], 330, [[0, alpha(K.coral, 0.26)], [0.6, alpha(K.coral, 0.15)], [1, alpha(K.coral, 0.05)]]), thick: 4 });
          g.line(TIP, { stroke: g.linear([0, 100], [0, 640], [[0, alpha(K.coral, 0.75)], [1, alpha(K.coral, 0)]]), width: 1.8 });
        }));
        web(g, K, pts, LINKS[w + 1], K.coral, 0.5 * (1 - 0.7 * bloom));
        pts.forEach((p, i) => { const h = hot ? f.hits[i] : { k: 0 }; if (h.k > 0 && h.to >= 0) g.glow(OLD[h.to], 17, K.ink, 0.6 * h.k); star(g, p, NEW[w][i][2], mix(K.coral, K.ink, 0.9 * h.k), 1, 1 + 0.35 * h.k); });
      });
    }
    const k = Math.max(s.count, 0) * (1 - come); if (k > 0) said(g, K, f.n >= NEEDED ? `${f.n} of 36 land. Open.` : `${f.n} of 36 land`, [C[0], C[1] + 208], { size: env.tall ? 18 : 28, serif: true, color: f.n >= NEEDED ? K.charge : K.ink, alpha: k, halo: K.edge });
  },
  notes: {
    answer: "The ridges on a fingertip end and fork in places that differ from finger to finger. A sensor feels the ridges through charge, light or sound, and many systems turn those places into a map of points. At the next touch it lays the new map over the old one, and opens when enough points land.",
    meet: [["Before birth", "The pattern is set by about the 15th week of growth in the womb, and it usually stays for life."], ["Twins", "Identical twins share their genes, but their prints differ. How each one lay and grew in the womb leaves its mark."], ["Koalas", "A koala's prints look so much like ours that they are hard to tell apart, even under a microscope."], ["Your phone", "Apple says its phones keep a map of the way the ridges run, made of numbers, and never a picture. It gives a stranger's finger less than 1 chance in 50,000."]],
    number: ["0.05 mm", "The width of one dot of a phone's fingerprint sensor. About nine of them lie between one ridge and the next in this drawing."],
    about: { name: "Fingerprint", wiki: "https://en.wikipedia.org/wiki/Fingerprint" }, see: ["devices/touchscreen", "internet/hash", "devices/qr-code"],
  },
};
const told = (s) => { const f = fit(s); return `${f.n} of 36 points land on the old map${f.n >= NEEDED ? ", and the phone opens" : `. The phone needs ${NEEDED}`}`; };
/** A place where a ridge ends (a point of light) or forks (a ring). */
function star(g, p, kind, color, k, big = 1) { if (k <= 0) return; const r = 3.7 * big * k; g.glow(p, r * 4, color, 0.42 * k); if (kind) g.circle(p, r * 1.15, { stroke: color, thick: 1.5 * k, alpha: k }).circle(p, 0.8 * k, { fill: color, alpha: k }); else g.circle(p, r, { fill: color, alpha: k }); }
/** A few words over a busy drawing, on a soft patch of dark. */
function said(g, K, text, at, o) { if (o.alpha <= 0) return; const n = (text.length * o.size * 0.21 + 14) * g.px, h = o.size * 0.95 * g.px, c = add(at, [o.anchor === "start" ? n - 14 * g.px : 0, -o.size * 0.3 * g.px]); g.with({ at: c, scale: [n / h, 1] }, () => g.circle([0, 0], h * 1.25, { fill: g.radial([0, 0], h * 1.25, [[0, alpha(K.edge, 0.95 * o.alpha)], [0.6, alpha(K.edge, 0.8 * o.alpha)], [1, alpha(K.edge, 0)]]) })); g.label(text, at, o); }
function web(g, K, pts, list, color, k) { if (k > 0) g.line(list.map(([i, j]) => [pts[i], pts[j]]), { stroke: color, width: 1.2, alpha: k }); }

/** The finger pad, its ridges standing up in light from the upper left. */
function skin(g, K, px) {
  const c = K.skin, off = turn([-0.72, -0.72], -rad(TILT)), move = (k) => RIDGES.map((l) => l.map((p) => add(p, off, k)));
  g.shadow([190, 330], 260, 300, 0.45);
  g.poly(TIP, { fill: g.radial([120, 150], 330, [[0, shade(c, -0.12)], [0.55, shade(c, -0.24)], [0.8, shade(c, -0.42)], [1, shade(c, -0.58)]]), stroke: K.edge, width: 1.8 });
  g.with({ clip: TIP }, () => {
    for (const y of [424, 433, 446]) g.line(through([[-10, y - 8], [70, y + 3], [150, y + 5], [230, y + 2], [312, y - 9]], 10), { stroke: shade(c, -0.6), thick: 1.7, alpha: 0.8 });
    g.line(move(-1.2), { stroke: shade(c, -0.66), thick: 5.6 });
    g.line(RIDGES, { stroke: g.radial([115, 130], 330, [[0, shade(c, 0.24)], [0.5, shade(c, 0.08)], [1, shade(c, -0.24)]]), thick: 5.3 });
    g.line(move(1.75), { stroke: g.radial([115, 130], 300, [[0, shade(c, 0.6)], [0.6, shade(c, 0.36)], [1, shade(c, 0)]]), thick: 1.05, alpha: 0.75 });
    if (px < 0.25) { const a = clamp((0.25 - px) / 0.08); RIDGES.forEach((l, n) => l.forEach((p, i) => { if ((i + n) % 5 === 0 && i && i < l.length - 1) g.circle(add(p, off, 0.4 * spread(i, n)), 0.62, { fill: shade(c, -0.5), alpha: 0.8 * a }); })); } // the pores that sweat comes out of
  });
}
/** What the sensor feels: one square for each dot where a ridge touches. */
function dots(g, K, s, { view: [x0, y0, x1, y1] }, k) {
  const full = [], part = [], c = Math.cos(rad(-s.turn)), q = Math.sin(rad(-s.turn)), r = 0.4;
  for (let y = Math.floor(y0); y <= y1 + 1; y++) for (let x = Math.floor(x0); x <= Math.min(x1 + 1, s.sweep); x++) { const u = x - C[0], v = y - C[1], d = near(C[0] + u * c - v * q, C[1] + u * q + v * c); if (d < 2.9) (d < 2.1 ? full : part).push([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]); }
  if (full.length) g.poly(full, { fill: K.charge, alpha: 0.92 * k }); if (part.length) g.poly(part, { fill: K.charge, alpha: 0.42 * k });
}
/** Two ends and two forks, close up, with the middle of their ridges drawn in light. */
function trace(g, K, k) {
  const at = MARKS;
  const lines = RIDGES.flatMap((l) => [l, [...l].reverse()]).filter((l) => at.some((p) => dist(l[0], p) < 2.6)).map((l) => l.slice(0, Math.round(26 * smooth(k)) + 1)).filter((l) => l.length > 1);
  g.line(lines, { stroke: K.edge, thick: 1.6, alpha: 0.7 * k }).line(lines, { stroke: K.ink, thick: 0.8, alpha: k });
  at.forEach((p, i) => { const e = smooth(clamp(k * 2.4 - 1 - i * 0.12)); if (e <= 0) return; g.glow(p, 9, K.ink, 0.7 * e); g.circle(p, lerp(9, 3.7, e), { stroke: K.edge, thick: 1.5, alpha: 0.7 * e }).circle(p, lerp(9, 3.7, e), { stroke: K.ink, thick: 0.7, alpha: e }); g.circle(p, 1.15 * e, { fill: K.ink }); });
}
