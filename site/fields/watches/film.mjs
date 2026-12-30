// The Watches page: one movement pulled apart, top to bottom. Each arbor drops down the page to the next wheel, and one line of
// light, the push of the spring, runs through all of it. At the end everything folds back into the watch it came from.
// The whole thing stands in one space. The camera moves by moving the point it looks at, so every frame is measured from there.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, mesh, part, polar, rad, range, smooth, smoother, through } from "../../engine/math.mjs";
import { BARREL, BEATS, RATCHET, TRAIN as T, arbor, balance, bar, barrel, crown, crownWheel, crownWheelAt, dial, escPlaces, escapeWheel, escapement, hairspring, hairspringPath, hands, jewel, palletFork, postAngle, push, ratchet, reach, seated, springPath, springTurns, watchCase } from "./parts.mjs";

// ---- Where everything stands. x is right, y is away, z is up. The center wheel's arbor is the middle of the finished watch.
const from = ([x, y], r, a) => { const p = polar(r, a); return [x + p[0], y + p[1]]; };
const D0 = rad(-36), D1 = rad(-18), D2 = rad(20), D3 = rad(-120), D4 = rad(-150), BEND = rad(-20), DC = rad(-18);
const C0 = [0, 0], C1 = from(C0, reach(T.barrel, T.center), D0), C2 = from(C1, reach(T.center, T.third), D1), C3 = from(C2, reach(T.third, T.fourth), D2), C4 = from(C3, reach(T.fourth, T.escape), D3), { P, B } = escPlaces(C4, D4, BEND), CW = crownWheelAt(DC);
// heights when pulled apart, and when folded together
const APART = { ratchet: 152, center: -130, third: -222, fourth: -312, escape: -402, balance: -496, hair: 22, dial: 205 }, SHUT = { ratchet: 60, center: -23, third: -39, fourth: -55, escape: -71, balance: -94, hair: 11, dial: 82 };
const heights = (f) => Object.fromEntries(Object.keys(APART).map((k) => [k, lerp(APART[k], SHUT[k], f)]));
const RIM = 262, HOOK = rad(150), N0 = springTurns(0), NN = springTurns(1) - N0;
/** The wind nearest to v at which the click sits in a tooth. */
const wound = (v) => ((seated(postAngle(v, HOOK)) - HOOK) / TAU - N0) / NN;
const TWO_HOURS = (3600 * 8 * BEATS * RATCHET.leaves) / RATCHET.teeth; // beats in one turn of the crown

// ---- The thread, in pieces. i counts gears from the barrel: each gear is faster and weaker than the last, so the line runs quicker and thinner.
const GEARED = [1, 8, 64, 480, 4800], thin = (i) => 4.2 * GEARED[i] ** -0.17, quick = (i) => 10 * GEARED[i] ** 0.25;
const swirl = ([x, y], z, r0, r1, a0, a1, n = 90) => range(n + 1, (i) => { const u = i / n; return [...from([x, y], lerp(r0, r1, u), lerp(a0, a1, u)), z]; });
const twist = (a, b, r, turns, stem) => { const n = Math.ceil(turns * 30); return range(n + 1, (i) => { const u = i / n, q = -Math.PI / 2 + u * turns * TAU, c = r * Math.cos(q), s = r * Math.sin(q), m = [0, 1, 2].map((k) => lerp(a[k], b[k], u)); return stem ? [m[0], m[1] + c, m[2] - s] : [m[0] + c, m[1] + s, m[2]]; }); };
const down = ([x, y], z0, z1, r) => ({ rod: Math.abs(z0 - z1) < 16 ? [] : twist([x, y, z0], [x, y, z1], r, Math.abs(z0 - z1) / 23), mid: [x, y] });
const over = (c, z, r0, r1, dir, spin, turns = 0.92) => ({ pts: swirl(c, z + 8.4, r0, r1, dir - spin * turns * TAU, dir) });
const thread = (H, stem) => [
  { rod: twist([stem.x + stem.long - 9, CW[1], H.ratchet - 13], [stem.x + 10, CW[1], H.ratchet - 13], 7, stem.long / 21, true), stem: [CW[1], H.ratchet - 13], up: H.ratchet - 11, i: 0 },
  { pts: swirl(CW, H.ratchet + 9, 35, 35, 0, DC - Math.PI), i: 0 },
  { ...over(C0, H.ratchet, 60, 14, DC + TAU * 0.92, 1), i: 0 },
  { ...down(C0, H.ratchet - 2, 62, 9.4), i: 0 },
  { spring: true, i: 0 },
  { pts: through([...swirl(C0, BARREL.high + 1, 110, 110, HOOK, D0 + TAU - 0.16, 60), [...polar(114, D0 - 0.07), 36], [...polar(119, D0 - 0.02), 24], [...polar(121, D0), 13]], 2), i: 0 },
  { ...down(C1, -4, H.center + 13, 6), i: 1 }, { ...over(C1, H.center, 14, 95, D1, -1), i: 1 },
  { ...down(C2, H.center - 4, H.third + 13, 5), i: 2 }, { ...over(C2, H.third, 11, 74, D2, 1), i: 2 },
  { ...down(C3, H.third - 4, H.fourth + 13, 4.4), i: 3 }, { ...over(C3, H.fourth, 10, 67, D3, -1), i: 3 },
  { ...down(C4, H.fourth - 4, H.escape + 13, 3.6), i: 4 },
];
const WHOLE = 14, STILL = thread(APART, { x: CW[0] + 26, long: 64 });

// ---- Looking
const look = (at, yaw, pitch) => ({ fx: at[0], fy: at[1], fz: at[2], yaw, pitch });
const box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const W2 = wound(0.93), A = APART;

export default {
  flow: true, live: true, still: 0.17, cover: 0, thumb: 0,
  ask: "A mechanical watch is a spring letting go very slowly, in small equal steps you can hear.",
  opening: { ...look([0, 0, 40], -14, 48), rise: 0, wind: wound(0.42), go: 0, d: 5, dial: 0, lift: 0, drop: 0, fold: 0, shell: 0 },
  frame: box(420, 300), tall: box(300, 380),
  title: { set: { ...look([36, 0, 60], -14, 47) }, frame: box(366, 240, -4, 0), tall: box(318, 330, 5) },
  stops: [
    { stop: "Storing energy", say: "Turn the crown and this wheel turns with it. A small click drops behind each tooth, so it can't slip back.", go: 0, set: { ...look([0, 0, A.ratchet], -10, 58), wind: wound(0.6), d: 5 }, frame: box(222, 156, -14, 4), tall: box(190, 200), at: "l" },
    { say: "Under it, a post winds up a long steel ribbon. The ribbon pushes to open out again. That push is all the power the watch has.", set: { ...look([0, 0, 30], 0, 66), wind: W2, d: 6, lift: 1 }, frame: box(226, 186, 14, 4), tall: box(250, 400, 14, 62), at: "r" },
    { stop: "Wheels and hands", say: "The push leaves through the teeth. Each wheel turns a smaller one faster, with less force.", go: 1, set: { ...look([190, -50, -120], -16, 40), wind: W2, d: 12, go: 40 }, frame: box(400, 330), tall: box(420, 600, 6, 44), at: "l" },
    { say: "The wheel in the middle goes around once an hour, so it carries the minute hand.", set: { ...look([...C1, A.dial], -4, 50), wind: W2, d: 12, go: 340, dial: 1 }, frame: box(560, 420, 0, 10), tall: box(540, 600, 0, 20), at: "r" },
    { stop: "Dividing time", say: "Left alone, the spring would unwind in one rush. A fork stops the last wheel, lets one tooth past, and stops it again. That is the tick, shown here five times slower.", go: 2, set: { ...look([...P, A.escape], -4, 62), wind: W2, d: WHOLE, go: 400 }, frame: box(250, 190, 0, 20), tall: box(200, 230, 0, 30), at: "r" },
    { say: "The push now comes in pieces. Each tooth knocks the fork, and the fork kicks the balance.", set: { ...look([...P, A.escape - 190], 4, 72), wind: W2, d: WHOLE, go: 404, drop: 190 }, frame: box(172, 124, 14, 8), tall: box(110, 130, 0, 20), at: "r" },
    { stop: "Keeping accurate", say: "The balance swings out and a hairspring pulls it back. Wide swing or narrow, it takes a fifth of a second, almost exactly.", go: 3, set: { ...look([...B, A.balance], 6, 56), rise: 7, wind: W2, d: WHOLE, go: 410 }, frame: box(236, 200, 0, -8), tall: box(188, 290, 8, -22), at: "l" },
    { say: `Put it all back together. One turn of the crown is let go in ${TWO_HOURS.toLocaleString("en-US")} equal ticks, and that takes two hours.`, set: { ...look([...C1, -10], 0, 80), wind: W2, d: WHOLE, go: 420, dial: 1, fold: 1, shell: 1 }, frame: box(680, 640, 10, 0), tall: box(660, 800, 10, 0), at: "r" },
  ],
  draw(g, s, env) {
    const { look: K, t } = env, n = s.go + t, e = escapement(n);
    const pitch = s.pitch + (env.tall ? s.rise : 0), w0 = space(g, { yaw: s.yaw, pitch }), o = w0.p([s.fx, s.fy, s.fz]), w = space(g, { yaw: s.yaw, pitch, at: [-o[0], -o[1]] }); // a phone may look down more steeply
    const fold = smoother(s.fold), H = heights(fold), stem = { x: CW[0] + 26, long: lerp(64, C1[0] + 292 - CW[0] - 26, fold) }, gone = smooth(s.lift); H.ratchet += 460 * gone; H.escape -= s.drop; H.balance -= s.drop; // parts move aside to clear the view
    // every angle follows from the escape wheel
    const spun = e.wheel / 4800, drum = HOOK + spun, a1 = mesh(drum, 80, 10, D0), a2 = mesh(a1, 80, 10, D1), a3 = mesh(a2, 75, 10, D2), a4 = mesh(a3, 80, 8, D3), post = HOOK + TAU * (N0 + NN * s.wind), wind = s.wind - spun / TAU / NN;
    if (s.shell > 0.3) { const k = 1 - smoother(part(s.shell, 0.3, 0.86)); watchCase(w, K, { at: [C1[0], C1[1] - 2100 * k, -104 - 700 * (1 - smoother(part(s.shell, 0.5, 1)))], h: 194 }); } // comes in from below, then rises to meet the movement
    // ---- winding
    ratchet(w, K, { at: [...C0, H.ratchet], angle: post });
    crownWheel(w, K, { at: [...CW, H.ratchet], dir: DC, angle: post });
    crown(w, K, { at: [stem.x, CW[1], H.ratchet - 13], stem: stem.long, angle: post * 4, layer: H.ratchet - 12 });
    bar(w, K, [...C0, 60], [...C0, Math.max(61, H.ratchet)], 8, { layer: 60 });
    barrel(w, K, { at: [...C0, 0], angle: drum, wind, postAngle: post, post: 22 });
    // ---- the train
    arbor(w, K, { at: C1, top: -4, z: H.center, part: T.center, angle: a1, jewels: true, pivot: s.dial < 0.01 });
    arbor(w, K, { at: C2, top: H.center - 4, z: H.third, part: T.third, angle: a2, jewels: true });
    arbor(w, K, { at: C3, top: H.third - 4, z: H.fourth, part: T.fourth, angle: a3, jewels: true });
    arbor(w, K, { at: C4, top: H.fourth - 4, z: H.escape, part: T.escape, angle: a4, jewels: true });
    if (s.dial > 0.01) {
      const k = smoother(s.dial), z = H.dial + (1 - k) * 560, a = clamp(s.dial * 3), hours = (n / 18000 + 10.15) / 12;
      const up = lerp(24, H.dial + 8, k), cut = Math.min(up, H.ratchet + 12); bar(w, K, [...C1, 12], [...C1, cut], 4, { layer: 12.4 }); if (up > cut) bar(w, K, [...C1, cut], [...C1, up], 4, { layer: cut });
      dial(w, K, { at: [...C1, z], r: RIM, inner: 186, alpha: a, cast: 30 * fold }); hands(w, K, { at: [...C1, z + 5], r: RIM, hour: hours, minute: hours * 12, alpha: a });
    }
    // ---- the escapement and the balance
    const back = D4 + BEND + Math.PI, stud = rad(-100);
    escapeWheel(w, K, { at: [...C4, H.escape], angle: e.wheel + D4 - Math.PI / 2 });
    palletFork(w, K, { at: [...P, H.escape], dir: D4, lever: e.lever, bend: BEND });
    jewel(w, K, { at: [...B, H.balance - 40], r: 10 });
    balance(w, K, { at: [...B, H.balance], rollerZ: H.escape, angle: e.balance, dir: back });
    hairspring(w, K, { at: [...B, H.balance + H.hair], angle: e.balance, stud });

    // ---- the push of the spring. Upstream it moves on a little with every tick, as the wheels do.
    const f = n - Math.floor(n), step = Math.floor(n) + smooth(part(f, 0, 0.3));
    (fold || gone || s.drop ? thread(H, stem) : STILL).forEach((c, k) => {
      const u = clamp(s.d - k); if (!u) return;
      const run = step * quick(c.i), thick = thin(c.i), cut = (p) => p.slice(0, Math.ceil(p.length * u));
      if (c.rod) { // only the turns on the near side of the bar
        let cur = [], first = 0, len = 0;
        const near = (q) => (c.stem ? (q[1] - c.stem[0]) * w.eye[1] + (q[2] - c.stem[1]) * w.eye[2] : (q[0] - c.mid[0]) * w.eye[0] + (q[1] - c.mid[1]) * w.eye[1]) > 0, end = () => { if (cur.length > 2) push(w, K, cur, { thick, run: run - first, layer: c.up ?? Math.min(cur[0][2], cur.at(-1)[2]) + 0.8, gap: 44, glow: 0.7 }); cur = []; };
        cut(c.rod).forEach((q) => { len += 1.6; if (near(q)) { if (!cur.length) first = len; cur.push(q); } else end(); }); end();
      } else if (c.spring) push(w, K, cut(springPath(wind, drum, 44)).map(([x, y]) => [x, y, 36.5]), { thick: 1.7, run, gap: 190, layer: 36.4, glow: 0.7 });
      else push(w, K, cut(c.pts), { thick, run, gap: 40 + 36 * thick });
    });
    // on the last wheel it reaches the tooth that is being held, first by one stone, then by the other
    const u = clamp(s.d - 13); if (!u) return w.done();
    const even = Math.abs(Math.floor(n) % 2) < 0.5, side = lerp(even ? -1 : 1, even ? 1 : -1, smooth(part(f, 0, 0.1))), hold = D4 + rad(30) * side, z = H.escape + 6;
    push(w, K, swirl(C4, z + 0.6, 7, 45, hold - 0.86 * TAU, hold).slice(0, Math.ceil(91 * u)), { thick: thin(4), run: step * quick(4), gap: 70, layer: z + 0.2 });
    // and then it travels on in single pulses: stone, fork, balance
    const hit = D4 - rad(30) * (even ? 1 : -1), q = e.lever, elbow = from(P, 14, D4 + BEND + q), slot = from(P, 60, D4 + BEND + q), way = through([[...from(C4, 47, hit), z + 1], [...from(C4, 55, hit), z + 1], [...from(P, 7, D4), z + 1], [...elbow, z + 1], [...slot, z + 1], [...B, z + 1]], 14), m = way.length;
    const h = clamp(f / 0.36) * 1.25; if (h < 1.25) { const a = Math.floor(clamp(h - 0.25) * (m - 1)), b = Math.ceil(clamp(h) * (m - 1)); if (b - a > 1) push(w, K, way.slice(a, b + 1), { thick: 2.4, gap: 4000, run: 0, alpha: u, layer: z + 1 }); }
    // the hairspring takes it in as the balance swings out, and gives it back
    const held = (e.balance / rad(270)) ** 2;
    push(w, K, hairspringPath(e.balance, { stud }).map(([x, y]) => [B[0] + x, B[1] + y, H.balance + H.hair + 5.2]), { thick: 1.5, gap: 4000, run: 0, alpha: u * held, layer: H.balance + H.hair + 5.1 });
    w.done();
  },
};
