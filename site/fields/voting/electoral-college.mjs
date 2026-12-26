// A made-up country of six states, 72 votes and 36 electors. The state with the tallest pile of votes still sends only its own electors.
// Sun wins four states by one vote each. Fish piles its votes up in two. Everything is counted from STATES.
import { clamp, hash, lerp, phase, polar, rad, range, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { candidate, cast, counter } from "./parts.mjs";

// ---- The country. Corners are shared, so neighbors fit like the pieces of a wooden map. Some borders were ruled by a surveyor, others follow a river.
const V = { nw: [-446, 250], n1: [-150, 288], n2: [105, 262], ne: [428, 296], w: [-462, 8], m1: [-168, -4], m2: [112, 14], m3: [206, 6], e: [462, -8], sw: [-432, -246], s1: [-206, -276], s2: [204, -264], se: [396, -222] };
const RULED = new Set(["n1m1", "m1w", "m1m2", "m3s2"]), H = 22, T = 14, R = 27, MOVED = 8;
// On a phone the whole country is narrower and deeper.
const put = ([x, y], tall) => (tall ? [x * 0.66, y * 2.05] : [x, y]);
const SIDES = {}, side = (a, b, tall) => {
  const k = [a, b].sort().join(""), key = k + (tall ? " tall" : ""), [p, q] = [a, b].sort().map((n) => put(V[n], tall)), n = 9;
  SIDES[key] ??= RULED.has(k) || RULED.has(b + a) || RULED.has(a + b) ? [p, q] : through(range(n + 1, (i) => { const t = i / n, l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = i % n ? (tall ? 0.8 : 1) * (hash(i, k.length * 7 + k.charCodeAt(0) + 3 * k.charCodeAt(k.length - 1)) - 0.5) * 34 : 0; return [lerp(p[0], q[0], t) - ((q[1] - p[1]) / l) * d, lerp(p[1], q[1], t) + ((q[0] - p[0]) / l) * d]; }), 5);
  return a < b ? SIDES[key] : [...SIDES[key]].reverse();
};
const outline = (names, tall) => names.flatMap((a, i) => side(a, names[(i + 1) % names.length], tall).slice(0, -1));
const COAST = [false, true].map((tall) => outline(["nw", "n1", "n2", "ne", "e", "se", "s2", "s1", "sw", "w"], tall));
/** The sawn edge of the whole map, far parts first, so that a bay hides behind the cape in front of it. */
function rim(w, look, ring, yaw) {
  const a = rad(yaw), away = ([x, y]) => x * Math.sin(a) + y * Math.cos(a), n = ring.length;
  const S = ring.map((p, i) => { const q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, N = [(p[1] - q[1]) / l, (q[0] - p[0]) / l, 0]; return { p, q, N, on: away(N) < 0, d: away(p) + away(q) }; });
  w.paint([0, 0, 0], () => {
    const E = { stroke: look.edge, width: 1.3, cap: "round" }, up = (p, z) => w.p([...p, z]);
    S.map((s, i) => ({ ...s, first: !S[(i + n - 1) % n].on, last: !S[(i + 1) % n].on })).filter((s) => s.on).sort((s, t) => t.d - s.d).forEach(({ p, q, N, first, last }) => {
      const c = w.tone(N, look.land); w.g.poly([up(p, 0), up(q, 0), up(q, H), up(p, H)], { fill: c, stroke: c, width: 0.7 }); w.g.line([up(p, 0), up(q, 0)], E);
      if (first) w.g.line([up(p, 0), up(p, H)], E); if (last) w.g.line([up(q, 0), up(q, H)], E);
    });
  }, { layer: -0.6 });
}
// at: where its votes are stacked. A state sends one elector for every three voters, and two more.
const STATES = [
  { id: "big", ring: ["m1", "m2", "m3", "s2", "s1"], at: [6, -92], sun: 8, fish: 7 },
  { id: "tower", ring: ["n2", "ne", "e", "m3", "m2"], at: [282, 176], sun: 5, fish: 16 },
  { id: "west", ring: ["nw", "n1", "m1", "w"], at: [-302, 174], sun: 3, fish: 12 },
  { id: "north", ring: ["n1", "n2", "m2", "m1"], at: [-28, 172], sun: 5, fish: 4 },
  { id: "south", ring: ["w", "m1", "s1", "sw"], at: [-318, -92], sun: 5, fish: 4 },
  { id: "small", ring: ["m3", "e", "se", "s2"], at: [308, -84], sun: 2, fish: 1 },
].map((q) => ({ ...q, shapes: [outline(q.ring, false), outline(q.ring, true)], electors: (q.sun + q.fish) / 3 + 2 }));
const [BIG, TOWER] = STATES, ALL36 = STATES.reduce((a, q) => a + q.electors, 0), TOTAL = { sun: STATES.reduce((a, q) => a + q.sun, 0), fish: STATES.reduce((a, q) => a + q.fish, 0) };
const FLIP = ["big", "north", "south", "small"].map((id) => STATES.find((q) => q.id === id)); // the order in which moved voters reach the close states
const fishAt = (q, m) => (q === TOWER ? q.fish - m : q.fish + (FLIP.includes(q) ? clamp(m - 2 * FLIP.indexOf(q), 0, 2) : 0)), winner = (q, m) => { const f = fishAt(q, m); return f > q.sun ? "fish" : f < q.sun ? "sun" : null; };
const LINE = [...[...FLIP].reverse(), STATES[2], TOWER], START = Object.fromEntries(LINE.map((q, i) => [q.id, LINE.slice(0, i).reduce((a, b) => a + b.electors, 0)])); // who stands where on the bench
const count = (name, m) => STATES.reduce((a, q) => a + (winner(q, m) === name ? q.electors : 0), 0);

const BENCH = (tall) => (tall ? { y: -662, len: 590, deep: 62, h: 30 } : { y: -350, len: 904, deep: 40, h: 30 });
const place = (i, tall) => { const b = BENCH(tall); return tall ? [((Math.floor(i / 2) + 0.5) / 18 - 0.5) * b.len, b.y + (i % 2 ? -15 : 15)] : [((i + 0.5) / 36 - 0.5) * b.len, b.y]; };
const stand = (q, k, tall) => { const [x, y] = put(q.at, tall), n = q.electors, cols = tall ? 4 : 5, row = Math.floor(k / cols), wide = Math.min(cols, n - row * cols); return [x + ((k % cols) - (wide - 1) / 2) * 32, y - 74 - row * 33]; };
const sunX = -39, fishX = 39, hall = (name, tall) => [name === "sun" ? -88 : 88, tall ? -60 : -50];

// ---- Cameras. fit() measures what a box in the room takes up on the page.
const TALL = 0.35, LEAN = 12, page = (yaw, pitch, [x, y, z]) => { const a = rad(yaw), b = rad(pitch); return [x * Math.cos(a) - y * Math.sin(a), -(x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b) - z * Math.cos(b)]; };
const fit = (yaw, pitch, [x0, y0, z0, x1, y1, z1], pad) => { const q = [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => page(yaw, pitch, [x, y, z])))), X = q.map((p) => p[0]), Y = q.map((p) => p[1]), l = Math.min(...X) - pad, t = Math.min(...Y) - pad; return [l, t, Math.max(...X) + pad - l, Math.max(...Y) + pad - t]; };
const shot = (yaw, pitch, wide, tall, pad = 14, pitchT = pitch) => ({ frame: fit(yaw, pitch, wide, pad), tall: fit(yaw * TALL, pitchT + LEAN, tall, pad) });
const by = (q, [a, b, c, d, e, f], tall) => { const [x, y] = put(q.at, tall); return [x + a, y + b, c, x + d, y + e, f]; };
const WIDE = [-520, -380, 0, 520, 290, 80], WIDET = [-325, -700, 0, 325, 585, 110];

/** An elector: a small turned peg. */
function peg(w, look, [x, y, z], on) {
  if (x < -1300) return; w.cone({ at: [x, y, z], r: 10, top: 4.4, h: 30, color: look.wood, width: 0.8 }); w.sphere({ at: [x, y, z + 35], r: 8.2, color: shade(look.wood, 0.12), width: 0.8 });
  if (z - on < 30) w.paint([x, y, on], () => w.g.shadow(w.p([x + 3, y - 3, on]), 15, 9, 0.45), { layer: -0.4 });
}

export default {
  ask: "How can someone win the most votes and still lose the election?",
  opening: { yaw: 0, pitch: 40, rest: 1, win: 3, el: 1, bench: 1, who: 2, spare: 0, lost: 0, sum: 0, m: 0 },
  title: { set: { yaw: -16, pitch: 33, el: 2 }, ...shot(-16, 33, [-500, -370, 0, 500, 290, 150], WIDET), at: "bl", room: [0.2, 0.05, 1.03, 0.98] },
  beats: [
    { say: "One state votes. Sun gets eight votes and Fish gets seven.", at: "tl", room: [0.3, 0.08, 1, 1], set: { yaw: 22, pitch: 20, rest: 0, win: 0, el: 0, bench: 0, who: 0 }, ...shot(22, 20, by(BIG, [-85, -90, 10, 85, 50, 215]), by(BIG, [-78, -90, 10, 78, 50, 215], true), 8) },
    { say: "The state also has seven electors, the people who choose the president. Sun is ahead by one vote, and that is enough to take all seven.", at: "bl", room: undefined, set: { yaw: -14, pitch: 46, rest: 0, win: 1, el: 0.4, bench: 0, who: 0 }, ...shot(-14, 46, by(BIG, [-180, -205, 0, 190, 60, 150]), by(BIG, [-140, -240, 0, 140, 130, 130], true), 8) },
    { say: "In the next state, Fish needed six votes to beat Sun and got sixteen. The extra ten win nothing. The prize stays at nine electors.", at: "l", set: { yaw: -30, pitch: 17, rest: 0.5, win: 2, el: 0.7, bench: 0, who: 1, spare: 1 }, ...shot(-30, 17, by(TOWER, [-120, -120, 0, 120, 80, 420]), by(TOWER, [-90, -140, 0, 100, 80, 420], true), 6) },
    { say: "Now all six states have voted. Sun wins four of them, each by one vote. Fish wins two, both by a lot.", at: "r", set: { yaw: 9, pitch: 62 }, ...shot(9, 62, [-470, -300, 0, 470, 300, 40], [-315, -690, 0, 315, 610, 40], 4) },
    { say: "The electors line up behind their winners. The post marks half of the 36. Sun's 20 reach past it, so Sun becomes president.", at: "br", set: { yaw: 24, pitch: 27, el: 2 }, ...shot(24, 27, [-250, -375, 0, 190, -325, 110], [-88, -700, 0, 205, 200, 150], 4) },
    { say: "But count every vote, and Fish is far ahead.", size: "l", at: "l", set: { yaw: -10, pitch: 11, el: 2, sum: 1, who: 3 }, ...shot(-10, 11, [-190, -350, 0, 190, 20, 755], [-190, -640, 0, 190, 20, 755], 4, 11 - LEAN) },
    { say: "Lift off every vote that won nothing. Sun has 8 of them and Fish has 34. Fish won two states by far more than it needed, and lost the other four by one vote each.", at: "tl", set: { yaw: 14, pitch: 37, el: 2, spare: 1, lost: 1 }, ...shot(14, 37, [-480, -375, 0, 480, 280, 200], WIDET, 8) },
  ],
  play: { say: "Push the tallest pile down to move its voters into close states. Fish still has 44 votes. Find the fewest that must move for Fish to win, then try for all 36 electors.", at: "tl", set: { yaw: -12, pitch: 36, el: 2, spare: 0, lost: 0 }, ...shot(-12, 36, [-510, -375, 0, 510, 290, 140], WIDET, 8) },
  handles: [{ key: "m", min: 0, max: MOVED, step: 1, glide: true, label: "Fish voters who move to a close state", from: 8, value: (s) => { const m = Math.round(s.m), a = count("sun", m), b = count("fish", m); return `${m} moved. Sun has ${a} electors and Fish has ${b}, ${b > ALL36 / 2 ? "so Fish wins" : a > ALL36 / 2 ? "so Sun wins" : "and nobody has more than half"}`; }, at: (s, env) => { const [x, y] = put(TOWER.at, env.tall); return page(s.yaw * (env.tall ? TALL : 1), s.pitch + (env.tall ? LEAN : 0), [x + fishX, y, H + (TOWER.fish - s.m) * T]); } }],
  strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look, tall } = env, yaw = s.yaw * (tall ? TALL : 1), pitch = s.pitch + (tall && s.sum < 1 ? LEAN * (1 - s.sum) : 0), w = space(g, { yaw, pitch }), lo = Math.floor(s.m + 1e-6), hi = Math.ceil(s.m - 1e-6), u = s.m - lo, wash = (n) => mix(look.land, look[n], 0.6);
    const dark = ([x, y], z, r, k) => k > 0.02 && w.paint([x, y, z], () => g.shadow(w.p([x + 5, y - 5, z]), r, r * Math.max(0.25, Math.sin(rad(s.pitch))), k), { layer: -0.4 });
    // ---- the land. The winner's color runs out over the state from under its pile.
    cast(w, look, [[-440, -250, H], [400, -240, H], [450, 0, H], [425, 285, H], [-440, 260, H]].map(([x, y, z]) => [...put([x, y], tall), z]), { strength: 1.3 });
    rim(w, look, COAST[+!!tall], yaw);
    for (const [i, q] of STATES.entries()) {
      const shape = q.shapes[+!!tall], won = i < 2 ? phase(s.win, i ? 1.58 : 0.35, i + 1) : phase(s.win, 2.44 + 0.06 * (i - 2), 2.78 + 0.06 * (i - 2)); // once its votes have landed
      w.face(shape.map((p) => [...p, H]), { fill: look.land, edge: shade(look.land, -0.45), width: 1, layer: -0.55 });
      const paint = (n, t) => {
        if (t <= 0) return; const fill = n ? wash(n) : look.land, line = shade(fill, n ? -0.5 : -0.45); if (t >= 1) return w.face(shape.map((p) => [...p, H]), { fill, edge: line, width: 1, layer: -0.5 });
        const [x, y] = put(q.at, tall), c = [x + (n === "sun" ? sunX : n ? fishX : 0), y], far = Math.max(...shape.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))), r = lerp(n ? R * 0.8 : 0, far, t);
        w.paint([...c, H], () => { const P = shape.map((p) => w.p([...p, H])); g.with({ clip: P }, () => { g.ellipse(w.p([...c, H]), r, r * Math.sin(rad(pitch)), { fill }); g.poly(P, { stroke: line, width: 2, alpha: t }); }); }, { layer: -0.5 });
      };
      const a = winner(q, lo), b = winner(q, hi); if (a) paint(a, won);
      if (b !== a && u > 0) paint(b, phase(u, 0.72, 1));
    }
    w.line([...COAST[+!!tall], COAST[+!!tall][0]].map((p) => [...p, H]), { stroke: look.edge, width: 1.3, layer: -0.45 });
    // ---- the votes
    const seen = { sun: 0, fish: 0 };
    STATES.forEach((q, i) => {
      const [x, y] = put(q.at, tall), here = i === 0 ? 1 : i === 1 ? phase(s.rest, 0, 0.31) : phase(s.rest, 0.47 + 0.03 * i, 0.71 + 0.03 * i), need = Math.min(q.sun, q.fish) + 1;
      for (const n of ["sun", "fish"]) {
        const dx = n === "sun" ? sunX : fishX, wins = q[n] >= need, ha = hall(n, tall); let ground = 0;
        for (let l = 0; l < q[n]; l++) {
          const k = seen[n]++, t = phase(s.sum, (0.5 * k) / TOTAL[n], 0.5 + (0.5 * k) / TOTAL[n]), up = wins ? (l >= need ? s.spare : 0) : s.lost; let at = [x + dx, y, H + l * T + 74 * up + (1 - here) * (900 + 26 * l)];
          if (q === TOWER && n === "fish" && l >= q.fish - hi) { // this voter is moving, or has moved
            const v = q.fish - 1 - l, home = FLIP[Math.floor(v / 2)], [hx, hy] = put(home.at, tall), f = v < lo ? 1 : u, to = [hx + fishX, hy, H + (home.fish + (v % 2)) * T], go = phase(f, 0.12, 0.9); at = range(3, (c) => lerp(at[c], to[c], go) + (c === 2 ? 170 * Math.sin(Math.PI * go) : 0));
          }
          if (t > 0) at = range(3, (c) => lerp(at[c], [...ha, H + k * T][c], t) + (c === 2 ? 60 * Math.sin(Math.PI * t) : 0));
          if (here > 0) counter(w, look, { at, r: R, h: T, color: look[n], light: (t > 0.5 ? k : l) % 2 ? 0.24 : 0, n: 30 });
          if (l === 0) ground = here * (1 - t) * (1 - 0.55 * up);
        }
        dark([x + dx, y], H, 38, 0.6 * ground);
      }
    });
    for (const n of ["sun", "fish"]) dark(hall(n, tall), H, 40, 0.6 * phase(s.sum, 0.2, 0.6));
    // ---- the bench. Each winner's color runs in from its own end, as far as its electors reach.
    const b = { ...BENCH(tall) }, into = phase(s.el, 1.5, 2), reach = (n) => (lerp(count(n, lo), count(n, hi), phase(u, 0.72, 1)) / ALL36) * b.len * into, xs = -b.len / 2 + reach("sun"), xf = b.len / 2 - reach("fish");
    b.y -= 900 * (1 - s.bench);
    cast(w, look, [[-b.len / 2, b.y - b.deep / 2, b.h], [b.len / 2, b.y - b.deep / 2, b.h], [b.len / 2, b.y + b.deep / 2, b.h], [-b.len / 2, b.y + b.deep / 2, b.h]], { strength: 1 });
    for (const [x0, x1, c] of [[-b.len / 2, xs, look.sun], [xs, xf, look.wood], [xf, b.len / 2, look.fish]]) if (x1 - x0 > 0.5) w.box({ at: [(x0 + x1) / 2, b.y, 0], size: [x1 - x0, b.deep, b.h], color: c, layer: -0.3 });
    const front = b.y - b.deep / 2 - 0.4; w.face([[-2, front, 0], [2, front, 0], [2, front, b.h], [-2, front, b.h]], { fill: look.lead, edge: null, layer: -0.2 }); w.face([[-2, front, b.h + 0.4], [2, front, b.h + 0.4], [2, -front + 2 * b.y, b.h + 0.4], [-2, -front + 2 * b.y, b.h + 0.4]], { fill: look.lead, edge: null, layer: -0.2 }); w.box({ at: [0, b.y + b.deep / 2 + 3, b.h], size: [5, 5, 66], color: look.lead }); // the post stands behind the bench, so only what is above it shows
    w.sphere({ at: [0, b.y + b.deep / 2 + 3, 100], r: 7, color: look.lead });
    if (into > 0) w.decal([0, front, b.h / 2], [1, 0, 0], [0, 0, -1], (d) => { for (const [n, x] of [["sun", -b.len / 2 + 26], ["fish", b.len / 2 - 26]]) d.type(String(Math.round((reach(n) / b.len) * ALL36)), [x, 1], 25, { fill: look.paper, weight: 700, alpha: phase(into, 0.3, 0.6) }); }, { layer: -0.1 });
    // ---- the electors walk in from the left, stand on their state, and then line up
    if (s.el > 0) LINE.forEach((q) => { for (let k = 0; k < q.electors; k++) {
      const i = START[q.id] + k, A = stand(q, k, tall), C = place(i, tall), late = 0.35 * (i / ALL36), come = q === BIG ? 0 : q === TOWER ? 0.4 : 0.7, a = phase(s.el, come + 0.1 * (k / q.electors), come + 0.2 + 0.1 * (k / q.electors)), c = phase(s.el, 1 + late, 1.65 + late), hop = (t, n, h) => (t > 0 && t < 1 ? h * Math.abs(Math.sin(Math.PI * n * t)) : 0);
      const from = [A[0] - 1500, A[1] - 60], z = lerp(H, b.h, c) + hop(a, 14, 9) + 60 * Math.sin(Math.PI * c); peg(w, look, [lerp(lerp(from[0], A[0], a), C[0], c), lerp(lerp(from[1], A[1], a), C[1], c), z], lerp(H, b.h, c));
    } });
    // ---- the two candidates: on their votes in one state, then in the next, then at the ends of the bench, then on all their votes
    for (const n of ["sun", "fish"]) {
      const sg = n === "sun" ? -1 : 1, top = (q) => { const [x, y] = put(q.at, tall); return [x + (n === "sun" ? sunX : fishX), y, H + q[n] * T + (q === TOWER && n === "fish" ? 74 * s.spare : 0)]; }, spots = [top(BIG), top(TOWER), [sg * (b.len / 2 + (tall ? 2 : 46)), b.y + (tall ? 76 : 0), 0], [...hall(n, tall), H + TOTAL[n] * T]];
      const i = clamp(Math.floor(s.who), 0, 2), t = phase(s.who - i, n === "sun" ? 0 : 0.15, n === "sun" ? 0.85 : 1), P = spots[i], Q = spots[i + 1], at = range(3, (c) => lerp(P[c], Q[c], t) + (c === 2 ? (i === 1 ? 260 : 120) : c === 0 && i === 1 ? (tall ? 40 : 170) * sg : 0) * Math.sin(Math.PI * t)); // around the pile on the way to the bench
      if (at[2] < 40) w.shadow([at[0] + 4, at[1] - 4, 0], 34, 34, 0.5 * (1 - at[2] / 40)); candidate(w, look, { name: n, at, k: lerp(0.74, 0.95, phase(s.who, 1, 2)) });
    }
    if (s.sum > 0) for (const n of ["sun", "fish"]) { const [x, y] = hall(n, tall); w.label(String(TOTAL[n]), [x + (n === "sun" ? -R : R), y, H + (TOTAL[n] * T) / 2], { shift: [n === "sun" ? -14 : 14, 0], anchor: n === "sun" ? "end" : "start", size: 32, bold: true, serif: true, alpha: phase(s.sum, 0.85, 1) }); }
    w.done();
  },
  notes: {
    answer: "In the United States, voters choose electors state by state, and the electors choose the president. In 48 of the 50 states the winner takes every elector, by one vote or a million. A candidate can win enough states narrowly, lose others by a wide margin, and become president with fewer votes.",
    meet: [
      ["Four elections", "In 1876, 1888, 2000 and 2016, the man who won the electors had fewer votes than his rival. Real gaps were much smaller than the one drawn here."],
      ["Florida, 2000", "George W. Bush won the state by 537 votes out of almost six million. All 25 of its electors went to him, and they decided the election."],
      ["Maine and Nebraska", "These two states split their electors. Two go to the winner of the state, and one to the winner of each congressional district."],
      ["Wimbledon, 2019", "Roger Federer won 218 points in the final and Novak Djokovic won 204. Djokovic took more of the close sets, and the title."],
    ],
    number: ["270", "Electors needed to become president of the United States, out of 538."],
    wrong: ["The candidate with the most votes becomes president.", "The candidate with more than half of the electors does. Votes past the winning line in a state add nothing, and votes for the loser there add nothing."],
    about: { name: "United States Electoral College", wiki: "https://en.wikipedia.org/wiki/United_States_Electoral_College" }, see: ["voting/gerrymandering", "voting/proportional-seats", "voting/plurality"],
  },
};
