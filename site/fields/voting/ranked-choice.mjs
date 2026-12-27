// Fifteen ballots lie around a round table like petals, sorted by the name each one counts for. A share of the vote is a share of the circle, so half is half.
// When a name drops out, its ballots fly over the table to the next name on their list and the others close ranks.
import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, phase, polar, rad, range, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ballot, candidate, firsts, marksOf, runoff } from "./parts.mjs";

const RING = ["sun", "tulip", "fish", "tree"], YOURS = 14, N = 15, GAP = 360 / N, K = 0.8, R0 = 262, TABLE = 392;
const OTHERS = [
  ["sun", "tulip", "tree", "fish"], ["sun", "fish", "tulip", "tree"], ["sun", "tree", "tulip", "fish"], ["sun", "tulip", "fish", "tree"], ["sun", "fish", "tree", "tulip"], ["sun", "tulip", "tree", "fish"],
  ["tulip", "fish", "tree", "sun"], ["tulip", "tree", "fish", "sun"], ["tulip", "fish", "sun", "tree"], ["tulip", "tree", "sun", "fish"],
  ["fish", "tulip", "tree", "sun"], ["fish", "sun", "tulip", "tree"], ["fish", "tulip", "sun", "tree"], ["tree", "tulip", "fish", "sun"],
];
/** The whole count for one choice of the yellow ballot's first name: for every round, which name each ballot counts for and its place around the table. */
const count = (first) => {
  const all = [...OTHERS, [RING[first], ...["tree", "fish", "tulip", "sun"].filter((n) => n !== RING[first])]], rounds = runoff(all, RING), out = [];
  let left = [...RING], rows = null;
  rounds.forEach((r, k) => {
    const name = all.map((b) => b.find((n) => left.includes(n))), was = rows;
    rows = Object.fromEntries(RING.map((n) => { const mine = range(N, (i) => i).filter((i) => name[i] === n), stay = was ? was[n].filter((i) => mine.includes(i)) : [], fresh = mine.filter((i) => !stay.includes(i)); return [n, was ? [...fresh.filter((i) => i === YOURS), ...stay, ...fresh.filter((i) => i !== YOURS)] : mine]; }));
    const order = RING.flatMap((n) => rows[n]), votes = firsts(all, left), mid = {}, from = {}; let c = 0;
    for (const n of RING) { from[n] = c - 0.5; mid[n] = c + (rows[n].length - 1) / 2; c += rows[n].length; }
    out.push({ name, slot: range(N, (i) => order.indexOf(i)), votes: Object.fromEntries(RING.map((n) => [n, votes[n] ?? 0])), mid, from, lead: [...left].sort((a, b) => votes[b] - votes[a])[0], out: r.out });
    if (r.out) left = left.filter((n) => n !== r.out);
  });
  return { all, rounds: out };
};
const cap = (n) => n[0].toUpperCase() + n.slice(1), COUNTS = range(4, count), lean = (s, tall) => (tall && s.pitch < 66 ? Math.min(66, s.pitch + 14) : s.pitch), cam = (s, tall) => ({ yaw: 0, pitch: lean(s, tall) }), STAND = 122, on = (r, a, z = 0) => [...polar(r, rad(a)), z];
const clock = (s, env) => Math.max(s.u, (() => { const t = env.since?.count ?? Infinity; return Number.isFinite(t) ? phase(t, 0.2, 2.9) + phase(t, 3.4, 6.1) : 0; })());
/** Where ballot i is. first may be between two names while the reader drags, u between two rounds while the count runs. */
const spot = (i, s, u) => {
  const A = (slot) => s.spin - slot * GAP;
  if (u <= 0) { const a = Math.floor(s.first + 1e-6), f = clamp(s.first - a), S = (k) => COUNTS[clamp(k, 0, 3)].rounds[0], p = S(a), q = S(f > 0 ? a + 1 : a); return { a: A(lerp(p.slot[i], q.slot[i], i === YOURS ? f : phase(f, 0.25, 0.75))), r: R0, z: i === YOURS ? 80 * Math.sin(Math.PI * f) : 0, picks: { [p.name[i]]: 1, ...(q.name[i] !== p.name[i] ? { [p.name[i]]: 1 - f, [q.name[i]]: f } : {}) }, t: 0 }; }
  const C = COUNTS[Math.round(s.first)].rounds, k = Math.min(Math.floor(u), C.length - 2), t = clamp(u - k), p = C[k], q = C[k + 1], moves = p.name[i] !== q.name[i];
  if (!moves) return { a: A(lerp(p.slot[i], q.slot[i], phase(t, 0.3, 0.72))), r: R0, z: 0, picks: { [p.name[i]]: 1 }, t };
  const d = 0.05 * (i === YOURS ? 0 : 1 + (i % 3)), g = phase(t, 0.24 + d, 0.76 + d), P = on(R0, A(p.slot[i])), Q = on(R0, A(q.slot[i])), x = [lerp(P[0], Q[0], g), lerp(P[1], Q[1], g)];
  return { at: x, a: A(lerp(p.slot[i], q.slot[i], g)), z: 150 * (1 + 0.34 * (i % 3)) * phase(t, 0.1 + d * 0.6, 0.44 + d) * (1 - phase(t, 0.62 + d, 0.98)), air: Math.sin(Math.PI * clamp((t - 0.1) / 0.88)), picks: { [p.name[i]]: 1 - phase(t, 0.3, 0.5), [q.name[i]]: phase(t, 0.46, 0.68) }, t };
};

export default {
  ask: "If your first choice loses, what happens to your vote?",
  opening: { u: 0, first: 3, spin: 246, half: 0, pitch: 56, away: 0 },
  frame: [-405, -345, 810, 700], tall: [-400, -345, 800, 700],
  title: { set: { spin: 258, pitch: 50 }, room: [0.2, 0, 1, 0.8], frame: [-345, -235, 640, 575], tall: [-250, -260, 470, 640] },
  beats: [
    { say: "This voter puts four names in order. Tree is first, then Fish, then Tulip. Sun is last.", at: "bl", set: { pitch: 64 }, frame: [-150, 168, 300, 212], tall: [-72, 160, 144, 216] },
    { say: "Fifteen ballots lie around the table, sorted by first choice. Sun has six, the most of anyone. The dark band marks half, and Sun falls short of it.", at: "l", set: { half: 1, pitch: 49 }, frame: [-405, -335, 810, 665], tall: [-402, -365, 804, 760] },
    { say: "Nobody has more than half, so the name with the fewest votes drops out. That is Tree. Its two ballots move to the next name on their lists.", at: "r", set: { half: 1, u: 1, pitch: 49 }, frame: [-405, -330, 810, 745], tall: [-206, -350, 608, 870] },
    { say: "Tree is crossed off, so the yellow ballot now counts for Fish. It moved. It was never counted twice.", at: "br", set: { half: 1, u: 1, spin: 174, pitch: 50 }, frame: [-230, -40, 400, 372], tall: [-150, 10, 220, 380] },
    { say: "Still nobody has more than half, and now Fish is last. Its four ballots lift off, and yellow goes to its third choice.", at: "r", set: { half: 1, u: 1.45, spin: 222, pitch: 44 }, frame: [-405, -330, 810, 735], tall: [-226, -360, 628, 870] },
    { say: "Tulip wins, though Sun led every round before this one.", size: "l", at: "l", set: { half: 1, u: 2, spin: 72, pitch: 52 }, frame: [-405, -440, 810, 790], tall: [-402, -505, 804, 890] },
    { say: "With two names left, every ballot here counts for the one its voter likes better. The yellow ballot lost its first two choices, and it still put Tulip ahead, eight to seven.", at: "bl", set: { half: 1, u: 2, spin: 91, pitch: 34, away: 1 }, frame: [-250, -200, 500, 452], tall: [-210, -260, 420, 580] },
  ],
  play: { say: "Drag the yellow ballot to a new first choice, then count. Only one of the four choices changes the winner.", at: "r", set: { half: 1, u: 0, spin: 226, pitch: 50, away: 0 }, frame: [-405, -340, 810, 785], tall: [-402, -365, 804, 890] },
  handles: [{
    key: "first", min: 0, max: 3, step: 1, glide: true, label: "First choice on the yellow ballot, from Sun to Tree", from: 8, value: (s) => `The yellow ballot puts ${cap(RING[Math.round(s.first)])} first`,
    at: (s, env) => { const u = clock(s, env), q = spot(YOURS, s, u), p = q.at ?? polar(q.r, rad(q.a)); return space({ look: {} }, cam(s, env.tall)).p([p[0], p[1], q.z]); },
    drag: (p, s, env) => { const a = Math.atan2(-p[1] / Math.sin(rad(lean(s, env.tall))), p[0]) * (360 / TAU), slot = (((s.spin - a) / GAP + 0.5) % N + N) % N, m = COUNTS[Math.round(s.first)].rounds[0]; return RING.reduce((best, n, k) => (slot >= m.from[n] + 0.5 - 1e-6 ? k : best), 0); },
  }],
  buttons: [{ name: "count", label: "Count", from: 8, lasts: 6.2, says: (s) => { const e = COUNTS[Math.round(s.first)].rounds.at(-1); return `${cap(e.lead)} wins, ${e.votes[e.lead]} to ${N - e.votes[e.lead]}`; } }],
  thumb: 0, strip: [2, 3, 5, 6],
  draw(g, s, env) {
    const { look, tall } = env, w = space(g, cam(s, tall)), u = clock(s, env), F = Math.round(s.first), C = COUNTS[F], last = C.rounds.length - 1, k = Math.min(Math.floor(u), last - 1), t = clamp(u - k), P = C.rounds[k], Q = C.rounds[k + 1];
    const A = (slot) => s.spin - slot * GAP, a0 = Math.floor(s.first + 1e-6), f0 = clamp(s.first - a0), Z = COUNTS[clamp(a0, 0, 3)].rounds[0], Y = COUNTS[clamp(f0 > 0 ? a0 + 1 : a0, 0, 3)].rounds[0];
    const both = (key, n, e = phase(t, 0.3, 0.72)) => (u <= 0 ? lerp(Z[key][n], Y[key][n], f0) : lerp(P[key][n], Q[key][n], e));
    // the table
    w.paint([0, 0, 0], () => { const c = w.p([26, -34, -26]); g.shadow(c, TABLE * 1.05, TABLE * 1.05 * Math.sin(rad(lean(s, tall))), 0.7); }, { layer: -6 });
    w.cylinder({ at: [0, 0, -26], r: TABLE, h: 26, color: look.wood, n: 120, layer: -4 });
    w.decal([0, 0, 0], on(1, s.spin), on(1, s.spin - 90), (d) => {
      const rib = (y, i) => { const h = Math.sqrt(Math.max(0, (TABLE - 7) ** 2 - y * y)); return range(13, (j) => { const x = lerp(-h, h, j / 12); return [x, y + 5 * Math.sin(x / 90 + i * 1.7) * hash(i, 2)]; }); };
      d.line(range(25, (i) => rib(-TABLE + 16 + i * 31.6, i)), { stroke: shade(look.wood, -0.3), width: 0.8, alpha: 0.38 });
      d.line(range(7, (i) => { const y = -TABLE + 98 * (i + 1), h = Math.sqrt(Math.max(0, TABLE ** 2 - y * y)); return [[-h, y], [h, y]]; }), { stroke: shade(look.wood, -0.5), width: 1.1, alpha: 0.55 });
      d.circle([0, 0], TABLE - 6, { stroke: shade(look.wood, 0.4), width: 1.2, alpha: 0.6 });
    }, { layer: -3.5 });
    // half of the circle, measured from the edge of whoever is ahead
    const start = u <= 0 ? lerp(Z.from[Z.lead], Y.from[Y.lead], f0) : lerp(P.from[P.lead], Q.from[Q.lead], phase(t, 0.62, 1));
    if (s.half > 0) {
      const n = 48, span = 180 * phase(s.half, 0.15, 1), arcs = (r) => range(n + 1, (i) => polar(r, rad(A(start) - (span * i) / n))), end = A(start) - span;
      w.decal([0, 0, 0], [1, 0, 0], [0, -1, 0], (d) => { const flat = (l) => l.map(([x, y]) => [x, -y]), shape = flat([...arcs(341), ...arcs(324).reverse()]); d.poly(shape.map(([x, y]) => [x + 4, y + 5]), { fill: shade(look.shadow, -0.4), alpha: 0.28 }); d.poly(shape, { fill: look.lead, stroke: look.edge, width: 1.1 }); d.line(flat(arcs(338)), { stroke: shade(look.lead, 0.5), width: 1, alpha: 0.7 }); const [x, y] = polar(367, rad(end + 1)); d.type("HALF", [x, -y], 19, { weight: 600, fill: look.edge, track: 1, alpha: phase(s.half, 0.6, 1) }); }, { layer: -3 });
    }
    // the counts, painted on the rim
    for (const n of RING) { const falls = u > 0 && Q.votes[n] < P.votes[n], v = both("votes", n, falls ? phase(t, 0.1, 0.36) : phase(t, 0.72, 0.96)); if (v > 0.02) { const [x, y] = polar(367, rad(A(both("mid", n)))); w.decal([x, y, 0], [1, 0, 0], [0, -1, 0], (d) => d.type(String(Math.max(1, Math.round(v))), [0, 0], 36, { weight: 600, fill: mix(look[n], look.edge, 0.35), alpha: clamp(v * 1.4) }), { layer: -2.9 }); } }
    // the ballots
    range(N, (i) => {
      const q = spot(i, s, u), p = q.at ?? polar(q.r, rad(q.a)), out = {}, mine = i === YOURS;
      C.rounds.forEach((r, j) => { if (r.out && u > j && r.name[i] === r.out) out[r.out] = j < k ? 1 : phase(t, 0.02, 0.26); });
      ballot(w, look, { at: [p[0], p[1], 0.6 + q.z], k: K, turn: [["z", q.a + 90 + (hash(i, 7) - 0.5) * 2.4]], bend: 0.75 * (q.air ?? 0) + (mine && u <= 0 ? 0.5 * Math.sin(Math.PI * f0) : 0), yellow: mine, names: RING, marks: marksOf(C.all[i], RING), pick: q.picks, out, shade: q.z > 1 ? 0.9 : 0.55, head: "NUMBER THEM IN ORDER" });
    });
    // the candidates stand in the middle, each beside its own share. One that drops out is lifted over the rim and laid down outside
    for (const n of RING) {
      const j = C.rounds.findIndex((r) => r.out === n), gone = j < 0 || u <= j ? 0 : j < k ? 1 : phase(t, 0.02, 0.46), a = A(gone > 0 ? C.rounds[j].mid[n] : both("mid", n)), r = lerp(STAND, 520, phase(gone, 0.2, 0.86)) + 330 * s.away * gone, z = 150 * Math.sin(Math.PI * clamp(gone * 1.02)) - 26 * phase(gone, 0.75, 1), side = j % 2 ? 1 : -1;
      const [x, y] = polar(r, rad(a));
      candidate(w, look, { name: n, k: 1.12, at: [x, y, z + 29 * phase(gone, 0.5, 1)], turn: gone > 0 ? [["y", side * 76 * phase(gone, 0.45, 1)]] : [] });
      if (gone > 0.7) w.shadow([x + side * 48, y - 8, -26], 82, 28, 0.42 * phase(gone, 0.7, 1));
      if (gone < 0.05) w.shadow([x + 6, y - 6, 0], 46, 40, 0.45 * (1 - gone * 20));
    }
    w.done();
  },
  notes: {
    answer: "It moves to your next choice. In ranked choice voting you number the names in order. If nobody has more than half of the votes, the name with the fewest drops out, and each of its ballots goes to the next name on that ballot. This repeats until one name has more than half of the ballots still in play.",
    meet: [
      ["Australia", "Voters have numbered the names for the House of Representatives since 1918. Australians call it preferential voting."],
      ["Ireland", "Irish voters choose their president this way, and have been able to since the office began in 1937."],
      ["The Academy Awards", "Best Picture is chosen from ranked ballots. The film with the fewest first places drops out, and its ballots move on."],
      ["Maine", "In 2018 Jared Golden was behind on first choices for a seat in Congress. He won after the ballots of two other candidates moved on."],
    ],
    number: ["1", "How many names your ballot counts for in any round. It can move, but it never adds a second vote."],
    wrong: ["People whose first choice loses get to vote twice.", "No ballot counts twice in a round. If your favorite is still in, your ballot stays there and counts again too. If every name you ranked is out, it stops counting."],
    about: { name: "Instant-runoff voting", wiki: "https://en.wikipedia.org/wiki/Instant-runoff_voting" }, see: ["voting/plurality", "voting/spoiler-effect", "voting/borda-count"],
  },
};
