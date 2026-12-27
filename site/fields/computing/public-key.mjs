// A padlock whose dial does the arithmetic. Every number on the page is worked out from the lock (33 places, a 3) and the key (a 7).
// The lock lies on its back with the dial facing up: x is right, y is away from the reader, z is up, and the dial is centered on the origin.
// Place k of the dial is k / 33 of a turn clockwise from the top. Letters stand at their own numbers, so E is at 5.
// The story follows one number, act: it is 3 on the third screen and 3.5 halfway to the fourth.
import { clamp, lerp, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";

const N = 33, E = 3, D = 7; // the lock is 33 and 3, the key is 7
const pow = (m, e) => range(e).reduce((a) => (a * m) % N, 1), trail = (m, e) => range(e, (i) => pow(m, i + 1)); // every place the count stops at while m is multiplied e times
const FIVE = 5, SHUT = pow(FIVE, E), COUNT = FIVE ** E; // the letter E is 5, and it locks to 26 after a count of 125 places
const TEN = trail(FIVE, 40).indexOf(1) + 1, RING = range(TEN, (i) => pow(FIVE, i)); // 1, 5, 25, 26 ... 20: the places that multiplying by 5 visits before it starts again
// RSA-2048, the number from the RSA Factoring Challenge (en.wikipedia.org/wiki/RSA_numbers). Nobody has split it.
const LONG = "25195908475657893494027183240048398571429282126204032027777137836043662020707595556264018525880784406918290641249515082189298559149176184502808489120072844992687392807287776735971418347270261896375014971824691165077613379859095700097330459748808428401797429100642458691817195118746121515172654632282216869987549182422433637259085141865462043576798423387184774447920739934236584823824281198163815010674810451660377306056201619676256133844143603833904414952634432190114657544454178424020924616515723350778707749817125772467962926386356373289912154831438167899885040445364023527381951378636564391212010397122822120720357";
const R0 = 250, H0 = 70, LID = 14, DECK = H0 - LID, PEG = 158, LEG = 118, HW = 176, TOP = 318, INSIDE = -22; // the lock, its lid, and the middle of the ring inside it
const on = (deg, r, z = 0) => [r * Math.sin(rad(deg)), r * Math.cos(rad(deg)), z], turnOf = (k) => (k / N) * 360, peg = (k, z = H0 + 6) => on(turnOf(k), PEG, z);
const coil = (c) => on(turnOf(c), 150 - 27 * (c / N), H0 + 6), ten = (c, r, z = 30) => { const q = on((c / TEN) * 360, r); return [q[0], q[1] + INSIDE, z]; }, wound = (c) => ten(c, 94 - 20 * (c / TEN));
const strides = (n) => Math.floor(n) + smooth(n - Math.floor(n)); // step by step, with a short rest at every stop
const span = (pts, a, b) => { const at = (n) => { const i = Math.min(Math.floor(n), pts.length - 2), u = n - i; return pts[i].map((v, j) => lerp(v, pts[i + 1][j], u)); }; return b - a < 0.01 ? [] : [at(a), ...pts.slice(Math.floor(a) + 1, Math.ceil(b)), at(b)]; }; // the thread from stop a to stop b
// the other locks she gave away: where, how far turned, still open or about to be shut, and when each arrives. Then where her key lies.
const CROWD = [[-650, -40, -12, 1, 0.3], [660, 10, 11, 0, 0.16], [1300, 30, -9, 1, 0.24], [-960, 790, 8, 0, 0.2], [-310, 830, -10, 1, 0.1], [350, 780, 12, 1, 0.14], [990, 820, -14, 1, 0.22]], HERS = [-1290, -60, 14];
const TALL = [[650, 20, 11, 0, 0.2], [-640, 800, 8, 1, 0.2], [10, 830, -10, 1, 0.1], [660, 790, 12, 1, 0.16], [-650, 1600, -9, 0, 0.24], [0, 1630, 10, 1, 0.14], [650, 1590, -12, 1, 0.2]], HERS_TALL = [-492, -50, 20];
const view = (s, env, g, x = 0) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: env.tall ? s.ty : s.yaw, pitch: env.tall ? 60 : 52, at: [x, 0] });
const tallRoom = [0.04, 0.06, 0.96, 0.83], CLOSE = { frame: [-270, -330, 540, 540], tall: [-258, -560, 516, 800], tallRoom }, room = [0.01, 0.07, 0.66, 0.98];
const HOLD = [[3, 0, 0.21, 0.6, 40], [3, 0.4, 0.79, 1, -50], [4, 0, 0.21, 0.6, -130], [4, 0.44, 0.61, 1, 130], [5, 0, 0.21, 0.6, 50], [6, 0.44, 0.61, 1, 150], [9, 0, 0.21, 0.6, 130], [10, 0.44, 0.61, 1, 140], [11, 0.4, 0.6, 1, -100]]; // on wide screens the lock waits a little, or hurries, so that it never slides under words that are still there: [move, from, most, to, pixels]

export default {
  ask: "How can anybody close a lock that only one person can open?",
  opening: { act: 0, yaw: 0, ty: 0, pick: FIVE },
  frame: [-470, -590, 940, 900], tall: [-300, -620, 600, 880],
  title: { set: { yaw: -22, ty: -28 }, frame: [-450, -580, 900, 820], tall: [-338, -625, 690, 850], room: [0.3, 0.05, 1.0, 1.02], tallRoom: [0.02, 0.09, 1.0, 0.72] },
  beats: [
    { say: "Ada wants letters that only she can read. So she gives away open locks, which anybody can snap shut, and she keeps the only key.", at: "bl", set: { act: 1, yaw: -4, ty: -4 }, frame: [-1290, -1190, 2580, 1590], tall: [-690, -1960, 1380, 2280], tallRoom },
    { say: "This lock works with two numbers, and anybody may know them: 33 places on its dial, and a 3. The letter to lock up is E, which is number 5.", at: "l", set: { act: 2 }, frame: [-268, -300, 490, 300], tall: [-120, -440, 380, 700], tallRoom },
    { say: "To close it, multiply as many fives as the 3 says: 5 × 5 × 5 is 125. Then count 125 places around the dial, which is three laps and 26 more.", at: "r", set: { act: 3 }, ...CLOSE },
    { say: "The lock shuts on 26 and forgets the laps. The count could have been 26, 59, 92, 125 or more, and nothing on the dial says which.", at: "l", set: { act: 4 }, frame: [-272, -140, 330, 250], tall: [-262, -230, 270, 480], tallRoom },
    { say: "Ada's key is a 7. Multiply seven 26s, counting around the dial each time, and the thread comes back to 5. The lock opens, and the letter is E.", at: "r", set: { act: 5 }, frame: [-420, -620, 690, 840], room, tall: [-396, -650, 656, 910], tallRoom },
    { say: "Keep multiplying by 5, and the dial visits only ten places.", size: "l", at: "l", set: { act: 6 }, ...CLOSE },
    { say: "Inside the lock, those ten places stand in a ring, in the order they come. Closing the lock moves three places along it, from 1 to 26.", at: "l", set: { act: 7 }, ...CLOSE },
    { say: "Her key makes that move seven times. Seven threes are 21, which is twice around the ring and one place more, and that is 5.", at: "l", set: { act: 8 }, frame: [-240, -256, 480, 446], tall: [-197, -330, 394, 640], tallRoom: [0, 0.06, 1, 0.83] },
    { say: "The ring has ten places because Ada made 33 from 3 rows of 11. Leave out one row and one column, and rows of ten are left. Whoever finds the rows can make the key.", at: "br", set: { act: 9 }, frame: [-250, -330, 1380, 590], tall: [368, -430, 460, 800], tallRoom },
    { say: "You could beat a dial of 33 by trying every letter. A real lock has about 617 digits and mixes random ones into each message. Without the key you need the two primes behind it, and nobody knows a quick way to find them.", at: "l", set: { act: 10 }, ...CLOSE },
  ],
  play: { say: "Slide the red bead. The blue thread locks its letter, and the gold thread brings it home. Seven letters lock to themselves. Find one.", at: "r", set: { act: 11 }, frame: [-400, -420, 660, 640], room, tall: [-258, -520, 516, 740], tallRoom },
  handles: [{ key: "pick", min: 1, max: 26, step: 1, label: "The letter to lock up, from A to Z", from: 11, value: (s) => { const m = Math.round(s.pick), c = pow(m, E), is = `${String.fromCharCode(64 + m)} is ${m}`; return c === m ? `${is}, and it locks to itself` : `${is}. It locks to ${c}, and the key brings it back to ${m}`; }, at: (s, env) => view(s, env).p(peg(s.pick)) }],
  thumb: 0, strip: [1, 3, 8, 10],
  draw(g, s, env) {
    const { look, tall, view: V } = env, A = s.act, go = (i, a = 0, b = 1) => phase(clamp(A - i + 1), a, b), lin = (i, a, b) => part(clamp(A - i + 1), a, b); // how far the move to screen i has come
    const shift = tall ? 0 : HOLD.reduce((q, [i, a, b, c, by]) => q + by * go(i, a, b) * (1 - go(i, b, c)), 0) * g.px, w = view(s, env, g, shift);
    const left = V[0] - 310, right = V[2] + 310, blue = mix(look.blue, look.cream, 0.22), m = Math.round(clamp(s.pick, 1, 26));
    // the locks she gave away come in from both sides, and two of them are snapped shut
    if (A > 0 && A < 2) for (const [x, y, spin, stays, late] of tall ? TALL : CROWD) { const t = A <= 1 ? go(1, late, late + 0.46) : 1 - go(2, 0.26, 0.76), Y = y + (y > 400 ? 1700 : -1500) * (1 - t); if (t > 0) lock(w, look, { at: [x, Y, 0], spin, open: stays ? 1 : 1 - go(1, 0.84, 0.97), D: w.depth([x, Y, 0]) }); }
    // her key: in the lock, laid aside, or on its way in from the left
    const [hx, hy, hs] = tall ? HERS_TALL : HERS, IN = -160, OFF = V[0] - 260 - Math.max(0, shift), out = go(1, 0, 0.26), aside = go(1, 0.1, 0.56);
    const K = A < 2 ? [lerp(lerp(-246, -620, out), hx, aside), lerp(214, hy, aside), lerp(26, 0, aside), hs * aside] : A <= 4 || A === 10 ? null : [A < 5 ? lerp(OFF, IN, go(5, 0, 0.42)) : A <= 9 ? IN : A < 10 ? lerp(IN, OFF, go(10, 0, 0.3)) : lerp(OFF, IN, go(11, 0.34, 0.74)), 214, 26, 0];
    // two lids for the same lock: the dial of 33 places, and the long number
    const lids = [];
    if (A < 7 || A > 10) { const u = A < 7 ? go(7, 0.04, 0.62) : 1 - go(11, 0.26, 0.76), up = A < 7 ? go(7, 0, 0.1) : 1 - go(11, 0.76, 0.86); lids.push({ face: "dial", x: u * (A < 7 ? right : left), z: 26 * up }); }
    if (A > 9 && A < 11) { const u = A <= 10 ? 1 - go(10, 0.14, 0.7) : go(11, 0, 0.5), up = A <= 10 ? 1 - go(10, 0.7, 0.8) : go(11, 0, 0.1); lids.push({ face: "digits", x: u * (A <= 10 ? left : right), z: 26 * up }); }
    const open = A <= 4 ? 1 - go(4, 0.5, 0.75) : A <= 9 ? go(5, 0.84, 1) : A <= 10 ? 1 - go(10, 0.76, 0.94) : go(11, 0.86, 1), dial = lids.find((l) => l.face === "dial"), onLid = (p) => [p[0] + dial.x, p[1], p[2] + dial.z];
    if (K) key(w, look, K, 3);
    lock(w, look, { open, lids, works: A > 6 && A < 11 && A !== 10 ? () => inside(view(s, env, g, shift), look, { open, K, shut: 3 * lin(7, 0.6, 1), back: strides(D * lin(8, 0.1, 0.9)) * E, home: go(8, 0.9, 1), blue }) : null });
    const thread = (pts, color, thick = 6, d = -30) => cord(w, look, pts.map(onLid), color, thick, d);
    if (dial) {
      // locking: a count of 125 places, wound around the dial. Then the lock forgets it.
      const head = COUNT * lin(3, 0, 0.86), tail = COUNT * lin(5, 0, 0.36);
      if (A > 2 && A < 5 && head > tail) {
        thread(range(Math.ceil((head - tail) * 3) + 1, (i) => coil(Math.min(tail + i / 3, head))), blue, 7, -20);
        const spoke = go(4, 0.12, 0.5), stop = (v, r) => disc(w, look, onLid(coil(v)), r, v, look.cream, -40); if (spoke > 0) thread(span([coil(COUNT), peg(SHUT)], lin(5, 0.3, 0.36), spoke), look.copper, 4, -25);
        for (const v of range(E, (i) => FIVE ** (i + 1))) stop(v, 13 * phase(head, v - 3, v) * (1 - phase(tail, v - 5, v - 0.5)) * (v === COUNT ? 1 : 1 - go(4, 0, 0.14)));
        for (let v = SHUT; v < COUNT; v += N) stop(v, 13 * phase(spoke, 1 - (v / COUNT) * 0.9, 1.1 - (v / COUNT) * 0.9) * (1 - phase(tail, v - 9, v - 1)));
      }
      // the key: seven 26s multiplied, one straight run of thread for each. Then every place that multiplying by five leads to.
      const back = trail(SHUT, D).map((k) => peg(k)), hops = 6 * lin(5, 0.44, 0.86), loop = [...trail(FIVE, TEN), FIVE].map((k) => peg(k)), far = A < 1 ? TEN : TEN * lin(6, 0.24, 1);
      if (A < 1 || (A > 4 && A < 6)) thread(span(back, strides(A < 1 ? 6 * lin(1, 0, 0.42) : 6 * lin(6, 0, 0.4)), A < 1 ? 6 : strides(hops)), look.amber, 7);
      if (A < 1 || (A > 5 && A < 7)) { const a = A < 1 ? strides(TEN * lin(1, 0, 0.5)) : 0, b = strides(far); thread(span(loop, a, b), look.cream, 6, -34); loop.slice(0, TEN).forEach((q, i) => disc(w, look, onLid(q), 6 * phase(b, i - 0.1, i + 0.1) * (1 - phase(a, i, i + 0.4)), "", look.cream, -36)); }
      if (A > 10) { const there = trail(m, E), still = there.every((k) => k === m), ring = (r) => range(33, (i) => { const a = rad(turnOf(m) + (i / 32) * 360), c = PEG - r; return [c * Math.sin(rad(turnOf(m))) + r * Math.sin(a), c * Math.cos(rad(turnOf(m))) + r * Math.cos(a), H0 + 6]; }), way = [there, trail(there.at(-1), D)].map((l) => l.map((k) => peg(k))); if (still) { thread(ring(25), blue, 7, -28); thread(ring(40), look.amber, 7); } /* a letter that never leaves: both threads go out and come straight back */ thread(span(way[0], 0, 2 * lin(11, 0.8, 0.88)), blue, 7, -28); thread(span(way[1], 0, 6 * lin(11, 0.88, 1)), look.amber, 7); disc(w, look, onLid(peg(there.at(-1))), 13 * lin(11, 0.86, 0.9), there.at(-1), look.blue, -36); }
      // the bead: the number we follow
      const ride = (pts, n) => { const i = Math.min(pts.length - 2, Math.floor(n)), u = smooth(n - i), a = pts[i], b = pts[i + 1]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u) + 26 * Math.sin(u * Math.PI)]; };
      const at = onLid(A > 10 ? peg(s.pick) : A <= 2 ? peg(FIVE) : A <= 3 ? (head < COUNT ? coil(head) : ride([coil(COUNT), peg(SHUT)], lin(3, 0.86, 1))) : A <= 4 ? peg(SHUT) : A <= 5 ? ride(back, hops) : ride(loop, far)); w.sphere({ at: [at[0], at[1], at[2] + 7], r: 11, color: look.signal, depth: -160 });
    }
    // where the ten comes from: 33 pegs in 3 rows of 11
    if (A > 8 && A < 10) { const X = tall ? 615 : 735, away = V[2] + 470; tray(w, look, [A <= 9 ? lerp(away, X, go(9, 0.04, 0.66)) : lerp(X, away, go(10, 0, 0.5)), -20], tall ? 78 : 28, lin(9, 0.66, 1), tall); }
    w.done();
  },
  notes: {
    answer: "The open lock is a public key. Here it is a pair of numbers that anybody may use to scramble a message. The owner made it from two secret primes, and they give one more number that undoes the scrambling. If the lock is used with care, the only other way in that anybody knows is to find those primes. For long numbers nobody knows a quick way.",
    meet: [["The padlock in a web browser", "Before a page loads, your browser uses a public key to check that it has reached the name in the address bar. A thief's site can have a padlock too, so read the name."], ["Private messages", "Two phones trade public keys through a server. As long as it passes on the right ones, the server can't read what follows."], ["Passports", "Here the lock runs the other way. Only the government can close the chip's lock, and every border can check that it did."], ["Quantum computers", "A large enough one could split these numbers. None exists yet, and new kinds of lock are already replacing the old ones."]],
    number: ["617", "Digits in the number on a common size of real lock. There was once a prize of $200,000 for splitting the one drawn here, and nobody won it. By December 2026 the longest of its kind ever split had 270. In place of the 3, most real locks use 65,537."],
    wrong: ["The secret is how the lock works.", "This kind of lock, called RSA, was made public in 1977, and the number on every lock is public too. Only the key and the two primes behind it are secret, and finding them means splitting a number that nobody knows how to split in time."],
    about: { name: "Public-key cryptography", wiki: "https://en.wikipedia.org/wiki/Public-key_cryptography" }, see: ["internet/key-exchange", "internet/encryption", "mathematics/prime-numbers"],
  },
};
const lit = (w, c) => shade(c, lerp(-0.34, 0.24, clamp((w.light[2] + 0.35) / 1.35))); // the light on a face turned up
/** The outline of the lock, or of the hollow inside it: a circle with a neck. */
const outline = (r0, hw, top, r) => { const t = (Math.asin(hw / r0) * 180) / Math.PI, corner = (cx, a0) => range(7, (i) => { const a = rad(a0 + i * 15); return [cx + r * Math.cos(a), top - r + r * Math.sin(a)]; }); return [...range(61, (i) => on(lerp(t, 360 - t, i / 60), r0).slice(0, 2)), ...corner(-hw + r, 90).reverse(), ...corner(hw - r, 0).reverse()]; };
const OUTER = outline(R0, HW, TOP, 28), INNER = outline(R0 - 18, HW - 18, TOP - 18, 14);
/** Each digit of the long number: where it stands on a spiral from the rim of the dial to its middle. */
const SPIRAL = (() => { const step = 12.6, r1 = 222, r0 = 34, wide = (Math.PI * (r1 * r1 - r0 * r0)) / (LONG.length * step); let a = 0; return [...LONG].map((d) => { const r = r1 - (wide * a) / (Math.PI * 2), q = [d, r * Math.sin(a), -r * Math.cos(a), a]; a += step / r; return q; }); })();
/** A thread lying on something, through points in space. */
function cord(w, look, pts, color, thick = 6, d = -30) { if (pts.length < 2) return; const { g } = w; w.paint([0, 0, 0], () => { const l = pts.map(w.p); g.line(l.map(([x, y]) => [x + 3, y + 5]), { stroke: shade(look.plum, -0.8), thick, alpha: 0.4 }).cord(l, thick, color, { twist: thick * 1.3, light: 0, cap: "round" }).line(l.map(([x, y]) => [x - thick * 0.12, y - thick * 0.2]), { stroke: look.cream, thick: thick * 0.16, alpha: 0.5 }); }, { nudge: d }); }
/** A numbered counter. */
function disc(w, look, at, r, text, color, d) { if (r < 0.4) return; const h = 5 + r * 0.16, o = [at[0], at[1], at[2] + h + 0.1]; w.cylinder({ at, r, h, n: 40, color, depth: d }); if (text !== "") w.decal(o, [1, 0, 0], [0, -1, 0], () => w.g.type(String(text), [0, r * 0.08], r * (String(text).length > 2 ? 0.92 : 1.12), { fill: color === look.cream ? look.ink : look.cream, weight: 600 }), { nudge: d - 0.05 - w.depth(o) }); }
/** The shackle: a copper bar whose short leg comes free. */
function shackle(w, look, P, open) {
  const { g } = w, th = rad(open * 46), lift = open * 66, bar = [...range(7, (i) => [-LEG, 178 + i * 36]), ...range(25, (i) => { const a = Math.PI - (i / 24) * Math.PI; return [LEG * Math.cos(a), 398 + LEG * Math.sin(a)]; }), ...range(4, (i) => [LEG, 392 - i * 28])];
  const q = bar.map(([x, y]) => w.p(P(-LEG + (x + LEG) * Math.cos(th), y + lift, H0 / 2 + (x + LEG) * Math.sin(th)))), side = (k) => q.map((p, i) => { const a = q[Math.max(i - 1, 0)], b = q[Math.min(i + 1, q.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(a[1] - b[1]) / l, (b[0] - a[0]) / l], t = -(n[0] * 0.75 + n[1] * 0.66) * k; return [p[0] + n[0] * t, p[1] + n[1] * t]; });
  g.line(q, { stroke: look.edge, thick: 50 + 2.4 * g.px, cap: "butt" }).line(q, { stroke: shade(look.copper, -0.2), thick: 50, cap: "butt" }).line(side(4), { stroke: look.copper, thick: 40, cap: "butt" }).line(side(9), { stroke: shade(look.copper, 0.16), thick: 22, cap: "butt" }).line(side(13), { stroke: shade(look.copper, 0.45), thick: 6, cap: "butt" });
  for (const [b, a] of [q.slice(0, 2), q.slice(-2).reverse()]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [((a[1] - b[1]) / l) * 26, ((b[0] - a[0]) / l) * 26]; g.line([[b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]], { stroke: look.edge, width: 1.2 }); } // the cut ends
}
/** One padlock lying on its back, with the lids that are on it or sliding over it. works draws what is inside, seen through the opening. */
function lock(w, look, { at = [0, 0, 0], spin = 0, open, D: d = 0, lids = [{ face: "plain", x: 0, z: 0 }], works }) {
  const { g } = w, c = Math.cos(rad(spin)), sn = Math.sin(rad(spin)), turn = [["z", spin]], P = (x, y, z = 0) => [at[0] + x * c - y * sn, at[1] + x * sn + y * c, at[2] + z], flat = (shape, x, z, k) => shape.map((q) => { const p = w.p(P(q[0] + x, q[1], z)); return [p[0] + 16 * k, p[1] + 17 * k]; });
  w.paint(at, () => { g.poly(flat(OUTER, 0, 0, 1), { fill: look.shadow, alpha: 0.26 }); for (const l of lids) if (Math.abs(l.x) > 1) g.poly(flat(OUTER, l.x, 0, 1.4), { fill: look.shadow, alpha: 0.2 }); }, { layer: -1 });
  w.paint(at, () => shackle(w, look, P, open), { nudge: d + 2 - w.depth(at) });
  for (const x of [-LEG, LEG]) w.cylinder({ at: P(x, TOP - 6, H0 / 2), r: 33, h: 16, turn: [["x", -90], ...turn], n: 40, color: shade(look.copper, -0.12), depth: d + 0.5 });
  w.extrude({ shape: OUTER, holes: works ? [INNER] : [], h: DECK, at, turn, color: look.plum, top: lit(w, look.plum), smooth: true, depth: d });
  if (works) w.paint(at, () => { g.with({ clip: flat(INNER, 0, DECK, 0) }, () => { works(); shackle(w, look, P, open); }).line([[...flat(INNER, 0, DECK, 0), flat(INNER, 0, DECK, 0)[0]]], { stroke: look.edge, width: 1.1 }); for (const l of lids) g.with({ clip: flat(OUTER, 0, DECK, 0) }, () => g.poly(flat(OUTER, l.x, DECK, 0.5), { fill: shade(look.plum, -0.85), alpha: 0.42 })); }, { nudge: d - 0.5 - w.depth(at) });
  for (const l of lids) {
    const o = P(l.x, 0, DECK + l.z), t = P(l.x, 0, H0 + l.z), top = (draw, n) => w.decal(t, [c, sn, 0], [sn, -c, 0], draw, { nudge: d - 1 - n - w.depth(t) }), slip = (x, wide, text) => { g.rect(x - wide / 2, -306, wide, 50, { fill: look.copper, stroke: look.edge, width: 1, r: 4 }).rect(x - wide / 2 + 6, -300, wide - 12, 38, { fill: look.cream, stroke: shade(look.copper, -0.5), width: 0.8 }); g.type(text, [x, -279.5], 38, { fill: look.ink, weight: 600 }); }, plain = l.face === "plain";
    if (Math.abs(l.x) > 1 && o[0] - 260 > g.env.view[2] / Math.max(0.5, c)) continue;
    w.extrude({ shape: OUTER, h: LID, at: o, turn, color: look.plum, top: lit(w, look.plum), smooth: true, depth: d - 1 });
    top(() => {
      g.circle([0, 0], 238, { fill: look.cream, stroke: look.edge, width: 1.1 }).circle([0, 0], 244, { stroke: shade(look.plum, 0.4), width: 1 });
      if (l.face === "digits") { for (const [t, x, y, a] of SPIRAL) g.type(t, [x, y], 21, { rot: a, fill: look.ink }); slip(0, 156, "65537"); return; }
      slip(-60, 92, String(N)); slip(60, 92, String(E)); // the two public numbers, in copper frames
      g.circle([0, 0], 176, { fill: g.radial([0, 0], 178, [[0, shade(look.plum, -0.32)], [0.86, shade(look.plum, -0.42)], [1, shade(look.plum, -0.66)]], [10, 14]), stroke: look.edge, width: 1.1 });
      g.line(range(N, (k) => [180, 187].map((r) => [r * Math.sin(rad(turnOf(k))), -r * Math.cos(rad(turnOf(k)))])), { stroke: look.ink, width: 1.2 });
      for (let k = 0; k < N; k++) { const a = rad(turnOf(k)), q = (r) => [r * Math.sin(a), -r * Math.cos(a)]; if (!plain || k % 3 === 0) g.type(String(k), q(199), 19, { rot: a, fill: look.ink, weight: 600 }); if (!plain && k > 0 && k < 27) g.type(String.fromCharCode(64 + k), q(224), 22, { rot: a, fill: mix(look.ink, look.cream, 0.18) }); g.circle(q(PEG), 4.2, { fill: look.copper, stroke: look.edge, width: 0.7 }); }
    }, 0.1);
  }
}
/** Inside the lock: the ten places in the order they come. shut: how far closing moves along them. back: how far the key does. */
function inside(v, look, { open, K, shut, back, home, blue }) {
  const { g } = v, floor = INNER.map(([x, y]) => v.p([x, y, 12])), c = v.p([0, INSIDE, 12]), dark = shade(look.plum, -0.62);
  g.poly(floor, { fill: dark, stroke: look.edge, width: 1 }).with({ clip: floor }, () => g.poly(floor.map(([x, y]) => [x + 15, y + 17]), { fill: g.radial(c, 300, [[0, shade(look.plum, -0.3)], [1, shade(look.plum, -0.46)]]) }));
  v.paint([0, 0, 0], () => g.poly([range(72, (i) => ten(i / 7.2, 180, 14)), range(72, (i) => ten(i / 7.2, 134, 14)).reverse()].map((l) => l.map((q) => { const p = v.p(q); return [p[0] + 7, p[1] + 8]; })), { fill: dark, alpha: 0.6, rule: "evenodd" }), { layer: -1 });
  v.cylinder({ at: [0, INSIDE, 13], r: 180, inner: 134, h: 9, n: 90, color: look.copper, depth: 60 }).cylinder({ at: [0, INSIDE, 12], r: 24, h: 20, n: 40, color: look.copper, depth: 59 });
  RING.forEach((k, i) => disc(v, look, ten(i, 157, 22), 33, k, k === FIVE ? look.signal : k === SHUT ? look.blue : look.cream, 50 - i * 0.1));
  const arc = (a, b, at) => range(Math.ceil((b - a) * 8) + 1, (i) => at(Math.min(a + i / 8, b)));
  if (shut > 0) cord(v, look, arc(0, shut, (n) => ten(n, 114)), blue, 9, 40);
  if (back > 0) { cord(v, look, arc(0, back, wound), look.amber, 9, 30); if (home > 0) cord(v, look, span([wound(21), ten(21, 126)], 0, home), look.amber, 9, 28); range(D + 1, (i) => disc(v, look, wound(i * E), 7 * phase(back, i * E - 0.2, i * E + 0.05), "", look.cream, 20 - i * 0.1)); }
  if (K) key(v, look, K, 5);
  v.done();
}
/** Ada's key. at: its middle. It has seven teeth. */
function key(w, look, [x, y, z, spin], d) {
  const { g } = w, c = Math.cos(rad(spin)), sn = Math.sin(rad(spin)), P = (a, b, h = 0) => [x + a * c - b * sn, y + a * sn + b * c, z + h], turn = [["z", spin]], color = mix(look.copper, look.amber, 0.45), teeth = range(D).flatMap((i) => { const t = 192 - i * 26, h = -26 - ((i * 5) % 7) * 2.4; return [[t, -9], [t - 3, h], [t - 18, h], [t - 21, -9]]; });
  const blade = [[200, 0], ...teeth, [-100, -11], [-100, 13], [190, 13]], bow = range(40, (i) => [-156 + 68 * Math.cos(i * rad(9)), 68 * Math.sin(i * rad(9))]);
  w.paint([0, 0, 0], () => { for (const l of [blade, bow]) g.poly(l.map((q) => { const p = w.p(P(...q, -z)); return [p[0] + 7 + z * 0.24, p[1] + 8 + z * 0.24]; }), { fill: look.shadow, alpha: 0.24 }); }, { layer: -1 });
  w.extrude({ shape: blade, h: 16, at: P(0, 0), turn, color, top: lit(w, color), depth: d }).cylinder({ at: P(-156, 0, -4 * Math.min(1, z)), r: 68, h: 24, color, top: lit(w, color), depth: d - 1 });
  const o = P(-156, 0, 24.1 - 4 * Math.min(1, z)); w.decal(o, [c, sn, 0], [sn, -c, 0], () => { g.circle([0, 0], 53, { fill: look.cream, stroke: look.edge, width: 1 }); g.type(String(D), [0, 5], 84, { fill: look.ink, weight: 600 }); }, { nudge: d - 1.1 - w.depth(o) });
}
/** 33 pegs in a tray, 3 rows of 11. gone: one row and one column are pressed down, so that rows of ten are left. */
function tray(w, look, [x, y], turn, gone, tall) {
  const { g } = w, c = Math.cos(rad(turn)), sn = Math.sin(rad(turn)), H = 38, P = (a, b, z = 0) => [x + a * c - b * sn, y + a * sn + b * c, z], [x0, x1, y0, y1] = [-430, 372, -116, 178], r = 20;
  const shape = [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].flatMap(([a, b, t]) => range(6, (i) => [a + r * Math.cos(rad(t + i * 18)), b + r * Math.sin(rad(t + i * 18))]));
  const pegs = range(N, (k) => { const row = Math.floor(k / 11), col = k % 11, out = row === 0 ? 10 - col : col === 10 ? row : -1; return [(col - 5) * 64, (row - 1) * 64, out < 0 ? 0 : phase(gone, out * 0.05, out * 0.05 + 0.4)]; }), top = P(0, 0, H);
  w.paint([x, y, 0], () => g.poly(shape.map((q) => { const p = w.p(P(...q)); return [p[0] + 12, p[1] + 13]; }), { fill: look.shadow, alpha: 0.26 }), { layer: -1 });
  w.extrude({ shape, h: H, at: [x, y, 0], turn: [["z", turn]], color: look.plum, top: lit(w, look.plum), smooth: true, depth: -200 });
  w.decal(top, [c, sn, 0], [sn, -c, 0], () => {
    const o = { fill: mix(look.plum, look.cream, 0.82), rot: tall ? Math.PI / 2 : 0 }; g.type("11", [0, -136], 66, o).type("3", [-394, 0], 66, o);
    for (const [a, b, u] of pegs) g.circle([a, -b], 27, { fill: shade(look.plum, -0.55) }).with({ alpha: 1 - u }, () => g.ellipse([a + 12, -b + 14], 25, 25, { fill: shade(look.plum, -0.7), alpha: 0.5 }));
  }, { nudge: -200.1 - w.depth(top) });
  for (const [a, b, u] of pegs) w.cylinder({ at: P(a, b, H - 3 * u), r: 23.5, h: lerp(28, 2, u), n: 36, color: mix(look.copper, look.plum, 0.42 * u), depth: -300 + w.depth(P(a, b)) * 0.01 });
}
