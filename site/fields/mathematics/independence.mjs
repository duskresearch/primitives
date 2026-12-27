import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, mod, part, rad, range, smooth } from "../../engine/math.mjs";
import { SUN, ball, trail, trail3 } from "./parts.mjs";
import { COIN, FIRST, H, N, S, after, along, beads, drawStacks, drawTray, engrave, flight, flips, heads, landed, thrown, toss, tray, well } from "./_flips.mjs";

// One run of 2,400 flips, made once and never touched up. Every number in the words is counted from it.
const SEED = 1, FOUR = after(SEED, 4), HEADS = heads(SEED, N), LEAD = 2 * HEADS - N, NEXT = FIRST * S, BALL = 11.5, MARKS = 13, hover = (tall) => (tall ? 96 : 62);
/** The flip that forms the arc on the first screen: thrown from off the page, over the ten, to the empty place. */
const arch = (u, high) => [lerp(-330, NEXT, u), 0, H / 2 + 4 * 108 * u * (1 - u) + high * u];
const field = (tall) => { const C = tall ? 40 : 50, R = Math.ceil(N / C), T = tray(tall); return { C, R, T, x: ((C - 1) * S) / 2, y: R * S + 180 + T.back }; }; // x, y: where the tray stands, in front of the last row
const flipped = (s, env) => { const since = env.since.again, fresh = env.hands && since < Infinity; return { since, fresh, v: ((s.n - FIRST) / (N - FIRST)) * (fresh ? smooth(since / 1.9) : 1) }; };
/** Which run is on the tray, and how many of its flips are counted. */
const counted = (s, env) => { const { since, fresh, v } = flipped(s, env); return { since, fresh, v, seed: fresh ? 2 + (Math.round((env.t - since) * 8) % 97) : SEED, total: FIRST + Math.round(v * (N - FIRST)) }; };
const onTray = (s, y, z = 0) => y * Math.sin(rad(s.pitch)) - z * Math.cos(rad(s.pitch));

export default {
  ask: "After ten heads in a row, is tails due?",
  live: true, still: 0.55,
  // The camera turns about one place: fx, fz on the row of ten, then the middle of the field (wide), a corner of it (spot), and the tray (desk).
  opening: { yaw: 0, pitch: 90, fx: 200, fz: 0, wide: 0, spot: 0, desk: 0, up: 0, arch: 0, night: 0, fork: 0, laid: FIRST, find: 0, pile: 0, ten: 0, n: FIRST, share: 0 },
  frame: [-200, -112, 410, 206],
  title: { set: { yaw: -24, pitch: 26, up: 1, arch: 1 }, room: [0.22, 0.12, 1, 0.77], tallRoom: [0, 0.09, 1, 0.83], frame: [-198, -178, 420, 232], tall: [-128, -248, 256, 376] },
  beats: [
    { say: "Ten flips of a fair coin, ten heads. That happens about once in a thousand tries, and it feels as if tails must come next.", at: "bl", set: { yaw: -30, pitch: 52, up: 1 }, tall: [-116, -160, 232, 334] },
    { say: "The coin doesn't know it landed heads ten times.", size: "l", at: "l", flood: "edge", set: { yaw: -18, pitch: 30, up: 0.6, night: 1, fx: NEXT, fz: 40 }, frame: [-22, -20, 44, 42], tall: [-23, -28, 46, 60] },
    { say: "It is the same piece of metal as before the first flip. So the next flip is like every other: half the time heads, half the time tails.", at: "tl", set: { pitch: 64, up: 0.5, fork: 1, fx: NEXT }, frame: [-136, -70, 200, 140], tall: [-82, -108, 176, 236] },
    { say: "Test it. Keep going until there are 2,400 flips: gold for heads, blue for tails. The first ten are now pink.", at: "l", room: [0.35, 0.115, 1, 1.02], tallRoom: [0.05, 0.115, 0.95, 0.74], set: { laid: N, wide: 1 }, frame: [-1000, -970, 1980, 1740], tall: [-800, -1200, 1600, 2400] },
    { say: "Mark every place where four heads came in a row. The flip that came next is ringed.", at: "bl", set: { laid: N, find: 1, wide: 1, spot: 1 }, frame: [-380, -200, 760, 420], tall: [-250, -350, 500, 700] },
    { say: `Stack up those next flips. After four heads came ${FOUR.heads.length} heads and ${FOUR.tails.length} tails, about half and half. The coin was not making up for anything.`, at: "bl", set: { laid: N, find: 1, pile: 1, wide: 1, spot: 1, desk: 1, pitch: 50 }, tallRoom: [0, 0.057, 1, 0.8], frame: [-300, -172, 600, 292], tall: [-242, -590, 484, 775] },
    { say: "Yet over many flips the two come out nearly even, as if tails caught up. Stack all 2,400 in order, starting with the pink ten.", at: "bl", set: { laid: N, wide: 1, spot: 1, desk: 1, pitch: 50, ten: 1, share: 1 }, tallRoom: [0, 0.057, 1, 0.8], frame: [-300, -172, 600, 292], tall: [-242, -590, 484, 775] },
    { say: `After 2,400 flips heads lead by ${LEAD}, up from 10 at the start. But ${LEAD} is a tiny share of 2,400, so the two look even. New flips drown out an old run. They don't pay it back.`, at: "l", room: [0.355, 0.108, 0.975, 0.975], tallRoom: [0.03, 0.065, 0.97, 0.8], set: { laid: N, wide: 1, spot: 1, desk: 1, pitch: 60, ten: 1, share: 1, n: N }, frame: [-416, -646, 872, 770], tall: [-300, -950, 636, 1150] },
  ],
  play: { say: "Roll the red ball to choose how many flips. Then flip the rest again, and again, until tails takes the lead.", at: "l", room: [0.355, 0.108, 0.975, 0.885], tallRoom: [0.03, 0.065, 0.97, 0.775] },
  handles: [{ key: "n", label: "Number of flips", min: FIRST, max: N, from: 9, keeps: true, value: (s, env) => { const { seed, total } = counted(s, env), h = heads(seed, total), lead = 2 * h - total; return `${total.toLocaleString("en-US")} flips, ${((100 * h) / total).toFixed(1)} percent heads. ${lead ? `${lead > 0 ? "Heads lead" : "Tails lead"} by ${Math.abs(lead)}` : "Heads and tails are level"}`; }, at: (s, env) => [0, onTray(s, along(tray(env.tall), flipped(s, env).v), BALL)], drag: (p, s, env) => { const T = tray(env.tall), y = (p[1] + BALL * Math.cos(rad(s.pitch))) / Math.sin(rad(s.pitch)), a = along(T, 0), b = along(T, 1); return lerp(FIRST, N, clamp((y - a) / (b - a))); } }],
  buttons: [{ name: "again", label: "Flip the rest again", from: 9, lasts: 2.2, says: "All but the first ten are flipped again, and the two sides come out close to half and half" }],
  thumb: 8, strip: [1, 5, 6, 8],

  draw(g, s, env) {
    const { look, t, tall } = env, F = field(tall), { C, T } = F, { since, fresh, v, seed, total } = counted(s, env);
    if (s.night > 0.01) g.flood(look.edge, { alpha: smooth(s.night) });
    const yaw = tall ? 2 * s.yaw - 12 * s.arch - 56 * smooth(s.fork) : s.yaw, pitch = s.pitch + (tall ? 14 * s.arch : 0), high = hover(tall), desk = smooth(part(s.desk, 0.04, 0.84)); // a phone looks along the row more steeply
    const ca = Math.cos(rad(yaw)), sa = Math.sin(rad(yaw)), se = Math.sin(rad(pitch)), ce = Math.cos(rad(pitch)); T.up = ce / se;
    const X = lerp(lerp(s.fx, lerp(0.5, tall ? 0.77 : 0.47, s.spot) * (C - 1) * S, s.wide), F.x, desk), Y = lerp(lerp(0, lerp(0.5, tall ? 0.73 : 0.66, s.spot) * (F.R - 1) * S, s.wide), F.y, desk), w = space(g, { yaw, pitch, at: [-(X * ca + Y * sa), (X * sa - Y * ca) * se + ((s.fz * high) / 62) * ce] });
    const flat = (at, draw, layer) => w.decal([at[0], -at[1], 0], [1, 0, 0], [0, -1, 0], draw, { layer });
    const { f } = flips(seed), laid = s.laid > FIRST ? N : FIRST, next = after(SEED, 4), close = s.pitch < 80 && !s.desk ? 1 : smooth(part(COIN / g.px, 9, 15)), find = smooth(s.find);
    const pile = clamp(s.pile - s.ten), ten = s.pile > 0 ? clamp(s.ten - s.pile) : s.ten, rain = Math.min(total - FIRST, N - total, 80) * (env.hands ? (fresh && since < 1.9 ? 1 : 0) : 1);
    if (close > 0.01 && !s.desk) for (let i = 0; i < FIRST; i++) toss(w, look, { at: [i * S, 0, H / 2], floor: 0 });

    // the flips in the order they came, on the table
    const grow = clamp((s.laid - FIRST) / (N - FIRST)), late = range(F.R, (r) => 2400 * (r ? -1 : 1) * (1 - smooth(part(grow, (0.5 * r) / F.R, (0.5 * r) / F.R + 0.45)))); // the rest of the first row slides in from the right, the other rows from the left
    const lie = (i) => { const r = Math.floor(i / C); return [(i % C) * S + (i < FIRST ? 0 : late[r]), r * S]; }, away = new Set(); if (pile > 0) for (const l of [next.heads, next.tails]) l.forEach((i, m) => flight(pile, m, l.length) > 0 && away.add(i));
    if (laid > FIRST && w.p([0, -(F.R - 0.5) * S, 0])[1] > env.view[1]) flat([0, 0], () => {
      const quiet = [[], []], loud = [[], []], hit = new Set([...next.heads, ...next.tails]), k = 4, fade = 1 - s.pile;
      for (let i = Math.max(FIRST, total + rain); i < laid; i++) if (!away.has(i)) (find > 0 && !next.run.has(i) && !hit.has(i) ? quiet : loud)[f[i]].push(lie(i));
      beads(g, quiet[1], look, look.brass, { alpha: 1 - 0.8 * find }); beads(g, quiet[0], look, look.indigo, { alpha: 1 - 0.8 * find });
      if (find > 0.01) { // a pale bar under each run of heads, broken where the row ends
        const bars = []; for (const i of hit) for (let j = i - 1; j >= i - k; ) { const from = Math.max(i - k, Math.floor(j / C) * C); bars.push([lie(from), lie(j)]); j = from - 1; }
        g.line(bars, { stroke: look.edge, thick: S * 0.98, alpha: find }).line(bars, { stroke: look.plaster, thick: S * 0.98 - 2.4 * g.px, alpha: find });
      }
      beads(g, loud[1], look, look.brass); beads(g, loud[0], look, look.indigo); if (close < 1 && ten <= 0 && total === FIRST) beads(g, range(FIRST, lie), look, look.rose, { alpha: 1 - close });
      if (find > 0.01) for (const i of hit) g.circle(lie(i), COIN + 3, { stroke: look.edge, width: 3, alpha: find * fade });
    }, 1);

    if (s.desk > 0.001) flat([F.x, F.y], () => { // the tray, the stacks and the ball that counts them
      drawTray(g, look, T);
      const A = [next.tails, next.heads].map((l) => landed(pile, l.length)), hN = heads(seed, total), full = pile > 0 ? A : ten < 1 ? [0, landed(ten, FIRST)] : [total - hN, hN], home = (i) => { const [x, y] = lie(i); return [x - F.x, y - F.y]; };
      const spot = (side, m) => { const [x, y] = well(pile > 0 ? { ...T, cols: 4 } : T, side, Math.floor(m / 10)); return [x, y - (m % 10) * H * T.up]; }, road = [[0, along(T, 0)], [0, along(T, v)]];
      if (v > 0.002) trail(g, look, road, { thick: 6 });
      const P = pile > 0 ? { ...T, cols: 4 } : T; drawStacks(g, look, P, full, { pink: pile <= 0 }); // the first count stands four to a row
      const air = [[], [], []], send = (u, i, side, m, c) => { if (u <= 0 || u >= 1) return; const p = thrown(home(i), spot(side, m), u, 260, T.up); air[c].push([p[0] + (hash(i, 41) - 0.5) * 190 * Math.sin(Math.PI * u), p[1]]); };
      if (pile > 0) [next.tails, next.heads].forEach((l, side) => l.forEach((i, m) => send(flight(pile, m, l.length), i, side, m, side)));
      if (ten > 0 && ten < 1) range(FIRST, (i) => send(flight(ten, i, FIRST), i, 1, i, 2));
      if (rain > 0) { let h = hN, tl = total - hN; for (let i = total; i < total + rain; i++) send(1 - (i - total + 1) / (rain + 1), i, f[i], f[i] ? h++ : tl++, f[i]); }
      [look.indigo, look.brass, look.rose].forEach((c, k) => beads(g, air[k], look, c, { top: true }));
      const at = road[1]; g.ellipse([BALL * SUN, at[1]], BALL * 1.2, BALL, { fill: look.shadow, alpha: 0.45 });
      const { mid, lines: [y1, y2, y3] } = T, part1 = 1 - part(s.share, 0, 0.35), part2 = part(s.share, 0.65, 1), cut = (l, c, r, a) => { if (a <= 0) return; engrave(g, look, l, [-mid, y1], T.big, { alpha: a }); engrave(g, look, r, [mid, y1], T.big, { alpha: a }); engrave(g, look, c, [0, y3], T.small, { alpha: a }); };
      cut(String(A[1]), "after four heads", String(A[0]), part1); cut(`${((100 * hN) / total).toFixed(total > 10 ? 1 : 0)}%`, `${total.toLocaleString("en-US")} flips`, `${(100 - (100 * hN) / total).toFixed(total > 10 ? 1 : 0)}%`, part2);
      engrave(g, look, "heads", [-mid, y2], T.small); engrave(g, look, "tails", [mid, y2], T.small);
    }, 2).paint([F.x, -F.y, 0], () => ball(g, look, w.p([F.x, -F.y - along(T, v), BALL - 2]), { r: BALL }), { layer: 3 });

    // the flip that has not landed yet
    const u = smooth(s.up); if (u < 0.01) return w.done();
    const spin = t * 110 + 20, turn = (k) => [["y", -14 * (1 - k)], ["x", spin + (k - 1) * 1260], ["z", 18 * u * k]];
    const from = 1.12 * (1 - s.arch); // scrolling on lets the coin finish its flight: every picture of it runs down the arc into the last one
    if (from < 0.99) { trail3(w, look, range(90, (i) => arch(lerp(from, 1, i / 89), high)), { thick: 2.6, nudge: -40 }); for (let i = 0; i < MARKS; i++) { const k = from + (i + mod(t * 0.45, 1)) / MARKS; if (k < 1) toss(w, look, { at: arch(k, high), turn: turn(k) }); } }
    if (s.fork < 0.5 && s.night < 0.5) flat([NEXT, 0], () => g.circle([0, 0], COIN, { stroke: look.ink, width: 1.6, dash: [5, 5], alpha: 1 - 2 * Math.max(s.fork, s.night) }), 0);
    toss(w, look, { at: [NEXT, 0, H / 2 + u * (high + (1 - s.arch) * 5 * Math.sin(t * 1.7))], turn: turn(1) });
    const fk = smooth(s.fork); if (fk > 0.01) for (const side of [1, -1]) { const to = [NEXT + 72, side * 40, H / 2], far = 2300 * (1 - fk) ** 2; w.line(range(24, (i) => { const k = lerp(0.2, 0.74, (i / 23) * fk); return [lerp(NEXT, to[0], k), lerp(0, to[1], k), lerp(H / 2 + u * high, to[2], k) + 46 * k * (1 - k)]; }), { stroke: look.point, width: 4, dash: [0.1, 9] }); toss(w, look, { at: [to[0] + far, to[1], to[2]], turn: side > 0 ? [] : [["x", 180]], floor: 0 }); }
    w.done();
  },
  notes: {
    answer: "No. Each flip is independent of the others, so the chance of tails is still one half. A coin cannot remember, and nothing in the world pushes it to make up for the past. Heads and tails even out over a long time because new flips swamp the early ones. Believing that tails is due is called the gambler's fallacy.",
    meet: [["Monte Carlo, 1913", "The story goes that on August 18 a roulette ball landed on black 26 times in a row, and gamblers lost fortunes betting that red was due."], ["Lottery numbers", "Last week's winning numbers have the same chance this week as any others."], ["A deck of cards", "Cards do carry a record. Once an ace has been dealt there is one fewer in the deck, so the next ace is less likely. Those draws are not independent."], ["Very old atoms", "A carbon-14 atom that has lasted 50,000 years is no more likely to break down today than one that formed this morning. Atoms keep no record of their age."]],
    number: ["1/1,024", "The chance of ten heads in ten flips. Nine heads and then a tail, or any other exact list of ten, has the same chance."],
    wrong: ["Luck has to balance out, so a long run must be followed by the opposite.", "Nothing pays a run back. Heads and tails get close to half and half only because so many later flips are added, and none of them depends on the flips before it."],
    see: ["mathematics/expected-value", "mathematics/galton-board"],
    about: { name: "Independence", wiki: "https://en.wikipedia.org/wiki/Independence_(probability_theory)" },
  },
};
