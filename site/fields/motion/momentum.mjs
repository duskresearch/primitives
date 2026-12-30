import { alpha } from "../../engine/color.mjs";
import { lerp, part, range, smooth } from "../../engine/math.mjs";
import { ROWS, TALL, WIDE, arrow, chain, crash, holes, mallet, peg, puck, still, where } from "./_momentum.mjs";

// An air table. Every place on it is counted in holes, 3 cm apart, and a puck is two holes wide.
// A light flashes twenty times a second, so a speed is a number of holes per flash. a to e: the time at each crash, in flashes.
const view = (row, wide, tall) => { const f = (c, [x, y, w, h]) => { const q = c(x + ROWS[row].at[0], y + ROWS[row].at[1]); return [q[0] - w / 2, q[1] - h / 2, w, h]; }; return { frame: f(WIDE, wide), tall: f(TALL, tall) }; };
const DONE = { a: 2, b: 6, c: 2, d: 2, pegs: 1, lb: 1, lc: 1, ld: 1 }, MALLET = -14.7;
const SPARE = [[0, 0, 4], [2.4, -2, 2], [-0.9, -2.8, 1]], KEPT = { wide: [[24, -20], [24, -53]], tall: [[19.4, -14.8], [22.8, -48.9]] }; // pucks nobody is using, seen on the way from one crash to another
const flown = (aim) => crash(aim).filter((log) => { const b = where(log, 5); return Math.hypot(b.u, b.v) > 0.02; }).length;
const grip = (env) => { const c = env.tall ? TALL : WIDE, [X, Y] = ROWS[4].at; return (y) => c(X + MALLET, Y + y, 1.9); };

export default {
  ask: "Where does the motion go when one thing hits another?",
  live: true, still: 0, thumb: 7, strip: [1, 4, 7, 8],
  opening: { a: -9, b: -9, c: -9, d: -9, e: -9, gap: 0, pegs: 0, lb: 0, lc: 0, ld: 0, le: 0, push: 0, aim: 0.42, wl: 0, wr: 0, wb: 0, wt: 0 },
  ...view(4, [-2, -0.4, 53, 35], [-1.6, 0.8, 42, 54]),
  title: { set: { e: -1, wt: 1 }, at: "tl", ...view(4, [-4, 3.2, 67, 43], [-2.4, 0.6, 40, 52]), room: [0, 0.1, 1, 1], tallRoom: [0, 0.245, 1, 1] },
  beats: [
    { say: "Air blows up through the holes, so the puck floats and hardly anything slows it down. Each flash of light leaves a pale print. This one moves 4 holes every flash.", at: "br", set: { e: -1, gap: 1, wb: 1 }, ...view(4, [-5.2, 1.3, 50, 27], [-6, 1.2, 32, 45]) },
    { say: "It hits a puck exactly like itself and stops dead. The other one leaves, at 4 holes every flash.", at: "l", set: { a: 2, e: -1, gap: 1, wl: 1 }, ...view(0, [2.4, 0, 46, 30], [1.6, 0, 34, 47]) },
    { say: "The next one hits a stack of three, and they stick together. All four go on, at 1 hole every flash.", at: "r", set: { a: 2, b: 6, gap: 1, wr: 1 }, ...view(1, [1.4, 0.4, 50, 32], [1.6, 0.4, 36, 50]) },
    { say: "Give each puck an arrow as long as its step. End to end, the four small arrows reach exactly as far as the first one did. That total is called momentum.", at: "l", set: { a: 2, b: 6, pegs: 1.5, lb: 1.5, wl: 1 }, ...view(1, [3.4, -2.6, 36, 25], [3.3, -2.2, 32, 42]) },
    { say: "This time it bounces. It goes back by 2, and the three go forward by 2. Back counts against forward: 6 take away 2 is 4.", at: "r", set: { a: 2, b: 6, c: 2, pegs: 1, lb: 1, lc: 1.5, wr: 1 }, ...view(2, [1, -2.3, 44, 29], [1.2, -1.9, 33, 45]) },
    { say: "Hit off center, both move on. Lay their two arrows tip to tail, and they end where the first arrow ended.", at: "l", set: { ...DONE, wl: 1 }, ...view(3, [1.6, -1.9, 45, 34], [1.2, -0.9, 47, 52]) },
    { say: "Now it hits ten.", size: "l", at: "bl", set: { ...DONE, e: 5, le: 0.2, wb: 1 }, ...view(4, [8.4, -1.4, 80, 56], [4.4, 1.2, 66, 76]) },
    { say: "Eleven pucks fly off, each its own way. Tip to tail, their arrows still end at the same peg.", at: "r", set: { ...DONE, e: 5, le: 1, wr: 1 }, ...view(4, [-9.4, -9.8, 31, 19], [-11.9, 6.6, 24, 32]) },
    { say: "While two pucks touch, each pushes the other equally hard, in opposite directions, for the same instant. What one loses, the other gains.", at: "l", set: { ...DONE, e: 0, push: 1, wl: 1 }, ...view(4, [1.5, 0.95, 17, 11], [1.3, 0.6, 12.6, 18]) },
  ],
  play: { say: "Slide the mallet to aim, then shoot. Try to make the arrows miss the peg. Then find an aim that sends off only one puck.", at: "bl", set: { ...DONE, e: 5, le: 1, push: 0, wl: 0, wb: 1 }, ...view(4, [2, -1, 100, 64], [2.8, 1.7, 67, 86]) },
  buttons: [{ name: "shoot", label: "Shoot", from: 10, lasts: 5 }],
  handles: [{ key: "aim", min: -4, max: 4, label: "Where the mallet stands, in holes off center", from: 10, keeps: true, at: (s, env) => grip(env)(s.aim),
    value: (s) => { const n = flown(s.aim), off = Math.abs(s.aim); return `${off < 0.05 ? "Dead center" : `${off.toFixed(1)} holes off center`}. ${n === 1 ? "One puck flies" : `${n} pucks fly`} off, and the arrows end at the same peg`; },
    drag: (p, s, env) => { const o = grip(env)(0), q = grip(env)(1), d = [q[0] - o[0], q[1] - o[1]]; const to = ((p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2), row = Math.round(to / 2) * 2; return Math.abs(to - row) < 0.16 ? row : to; } }], // the mallet settles where it faces a puck squarely
  draw(g, s, env) {
    const { look } = env, c = env.tall ? TALL : WIDE, [x0, y0, x1, y1] = env.view, w = x1 - x0, h = y1 - y0, sees = (q, m) => q[0] > x0 - m && q[0] < x1 + m && q[1] > y0 - m && q[1] < y1 + m;
    const press = env.hands ? env.since.shoot : Infinity, time = { ...s }, laid = { b: s.lb, c: s.lc, d: s.ld, e: s.le };
    if (press < 60) { time.e = Math.min(5, -4 + press / 0.26); laid.e = part(press, 2.4, 4.8); }
    const rows = ROWS.map((row, i) => {
      const crowd = i === 4, at = (x, y, z) => c(x + row.at[0], y + row.at[1], z), f = crowd ? Math.max(-3, time.e) : time[row.key], runs = crowd ? crash(s.aim) : row.runs, drawn = (laid[row.key] ?? 0) * (crowd ? part(f, 1, 4) : 1), lay = Math.min(1, drawn);
      return { ...row, i, crowd, at, f, runs, lay, told: part(drawn, 1.1, 1.5), now: runs.map((log) => where(log, f)), lane: (env.tall && row.other) || row.lane, up: i === 1 ? Math.min(1, s.pegs) : crowd ? part(lay, 0.2, 0.4) : i ? 1 : 0 };
    }).filter(({ at, crowd }) => (crowd || !env.hands) && range(9, (k) => sees(at(-16 + k * 4, 0), 34)).some(Boolean));
    holes(g, look, c);
    // a pale print for every flash so far, fading with age
    const prints = []; for (const { at, f, runs, crowd } of rows) runs.forEach((log) => { let old; const last = Math.ceil(f - 1e-6) - 1; for (let k = Math.max(crowd ? -3 : -9, last - 8); k <= last; k++) { const b = where(log, k), q = at(b.x, b.y); if (old && Math.hypot(b.x - old.x, b.y - old.y) < 0.02) continue; old = b; if (sees(q, 4)) prints.push([k, () => still(g, look, c, q, look[b.color], (k < 0 ? lerp(1, 0.55, part(f, 0.5, 2.5)) : 1) * lerp(0.45, 1, part(k, f - 9, f - 1)))]); } });
    prints.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
    const idle = 1 - part(s.wb, 0.5, 0.95); if (!env.hands && idle > 0) g.with({ alpha: idle }, () => { for (const [kx, ky] of KEPT[env.tall ? "tall" : "wide"]) for (const [x, y, n] of SPARE) { const X = kx + x, Y = ky + y; if (sees(c(X, Y), 8)) for (let k = 0; k < n; k++) puck(g, look, c, c(X, Y, k * puck.T), look.sea, { floor: k === 0, tall: n }); } });
    // holes and prints stop where the words are
    if (!env.tall && !env.thumb && s.wt > 0) g.with({ at: [x0 + w * 0.2, y0 + h * 0.25], scale: [w * 0.38, h * 0.34], alpha: s.wt }, () => g.circle([0, 0], 1, { fill: g.radial([0, 0], 1, [[0, look.ground], [0.72, look.ground], [1, alpha(look.ground, 0)]]) }));
    if (!env.tall && !env.thumb) for (const [a, p, q] of [[s.wl, [x0 + w * 0.32, 0], [x0 + w * 0.42, 0]], [s.wr, [x1 - w * 0.32, 0], [x1 - w * 0.42, 0]], [s.wb, [0, y1 - h * 0.2], [0, y1 - h * 0.34]]]) if (a > 0) g.rect(x0, y0, w, h, { fill: g.linear(p, q, [[0, look.ground], [1, alpha(look.ground, 0)]]), alpha: a });
    for (const { i, crowd, at, f, lay, told, now, up, runs, lane: [lx, ly], gaps } of rows) {
      // the arrow of the first puck: from one print to the next, then carried over to the pegs
      if (up > 0) { const u = smooth(part(up, 0.25, 0.75)); arrow(g, look, at, [lerp(-4, lx, u), lerp(0, ly, u), Math.sin(Math.PI * u) * 2], [4, 0], { ghost: true, alpha: part(up, 0, 0.15) }); }
      // the pucks, farthest first, each with its arrow
      const show = part(lay, 0, 0.2) * (crowd ? part(f, 3.7, 4.9) : 1), things = now.map((b) => [at(b.x, b.y)[1], () => { for (let k = 0; k < b.m; k++) { puck(g, look, c, at(b.x, b.y, k * puck.T), look[b.color], { floor: k === 0, tall: b.m }); if (show) arrow(g, look, at, [b.x, b.y, (k + 1) * puck.T], [b.u, b.v], { alpha: show }); } }]).filter((_, j) => sees(at(now[j].x, now[j].y), 8));
      if (crowd) { const ago = time.e + 3, x = MALLET - (ago < 0 ? 1.4 * smooth(part(-ago, 0, 1)) : 0.5 * part(ago, 0, 1)); things.push([at(x, s.aim)[1], () => mallet(g, look, c, at(x, s.aim))]); }
      things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
      // a copy of every arrow is carried to the pegs and laid behind the one before. It never turns or stretches on the way
      const list = chain(crowd ? runs.map((log, k) => ({ ...where(log, 5), x: now[k].x, y: now[k].y })) : now, crowd), n = list.length; if (lay > 0.2) list.forEach((a, k) => { const u = smooth(part(lay, 0.2 + (0.25 * k) / n, 0.75 + (0.25 * (k + 1)) / n)); if (u) arrow(g, look, at, [lerp(a.x, lx + a.to[0], u), lerp(a.y, ly + a.to[1], u), lerp(a.z, 0, u) + Math.sin(Math.PI * u) * 2.4], a.d); });
      if (up > 0) g.with({ alpha: part(up, 0, 0.16) }, () => { for (const x of [lx + 4, lx]) peg(g, look, at(x, ly, (1 - smooth(part(up, 0, 0.4))) * 14)); });
      const count = (text, x, y, a) => g.label(text, at(lx + x, ly + y), { size: 19, anchor: "middle", alpha: a });
      if (told && i === 1) { count("4", 1.6, 1.15, told); list.forEach((b) => count("1", b.to[0] + 0.45, -1.05, told)); }
      if (told && i === 2) list.forEach((b) => (b.d[0] < 0 ? count("2 back", b.to[0] - 0.9, -2.1, told) : b.to[0] < 4 ? count("2", b.to[0] + 0.95, -1.05, told) : count("2", b.to[0] + 1.2, 0.95, told)));
      // how far apart the prints are
      if (s.gap > 0) for (const [a, b, k] of gaps) { const m = env.tall ? -1 : 1, y = -1.55 * m, on = s.gap * part(f, k - 0.05, k); if (on) g.line([[at(a, y), at(b, y)], [at(a, y - 0.3), at(a, y + 0.3)], [at(b, y - 0.3), at(b, y + 0.3)]], { stroke: look.ink, width: 1.2, alpha: on }).label(b - a > 1 ? `${b - a} holes` : "1 hole", at((a + b) / 2, y - 0.75 * m), { size: 16, anchor: env.tall ? "end" : "start", alpha: on }); }
      // the two pushes, for as long as the pucks touch
      if (crowd && s.push > 0) { const d = [now[1].x - now[0].x, now[1].y - now[0].y], n = d.map((v) => v / 2), m = [now[0].x + n[0], now[0].y + n[1]], a = smooth(s.push) * (1 - part(Math.hypot(...d), 2.02, 2.3)); if (a) for (const k of [-0.12, 0.12]) arrow(g, look, at, [m[0] + n[0] * k, m[1] + n[1] * k, puck.T + 0.02], n.map((v) => v * 12.5 * k * a), { color: look.edge, fat: 1.5 * a }); }
    }
  },
  notes: {
    answer: "It goes into whatever was hit. While two things touch, each pushes the other equally hard in opposite directions for the same moment, so one gains exactly what the other loses. Count how much is moving, times how fast, and in which direction. That total is momentum, and a crash cannot change it. This is called the conservation of momentum.",
    meet: [["Pool", "A cue ball that slides without rolling stops dead when it hits another ball full on. The other ball leaves at nearly the speed the cue ball had."], ["Crash investigators", "Skid marks show how two cars moved off after they hit. Adding up both momentums helps show how fast each one was going before."], ["Stepping off a boat", "Step toward the dock and the boat slides the other way. You gain some momentum one way, and the boat gains the same amount the other way."]],
    number: ["0", "What the sideways arrows add up to after two protons meet head on at CERN. When the measured ones do not, something unseen may have flown off with the rest."],
    wrong: ["When two cars crash and stop, their motion is destroyed.", "Meeting head on at the same speed, two equal cars have momentums that point opposite ways. The total was zero before the crash, and it is zero after."],
    about: { name: "Momentum", wiki: "https://en.wikipedia.org/wiki/Momentum" }, see: ["spaceflight/rocket-equation", "sports/restitution", "spaceflight/gravity-assist"],
  },
};
