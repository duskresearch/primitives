// Two people, one day of work each, laid out in lanes on the cloth. A lane holds one jug or the loaves that could be baked in the same time,
// so what a jug costs lies in front of it as pale rings: two for Rosa, one for Ben.
import { clamp, hash, lerp, part, phase, polar, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cam as eyeOf, cast, hoop, jug, loaf, person, spindle } from "./parts.mjs";

// ---- The numbers. Rosa's day is 6 lanes of 2 loaves, Ben's is 4 lanes of `deep`. Four jugs are needed, and Ben makes `ben` of them
const HERS = 6, HIS = 4, DEEP = 2, NEED = 4;
const total = (ben, deep) => (HERS - NEED + ben) * DEEP + (HIS - ben) * deep;
const is = (ben, deep, n) => { if (total(ben, deep) !== n) throw new Error("The numbers in the words are not the numbers in the drawing"); };
is(2, 1, 10); is(3, 1, 11); is(4, 1, 12); is(0, 2, 12); is(4, 2, 12); is(0, 3, 16);

// ---- Where things stand. Lanes 0 to 5 are Rosa's, 6 to 9 are Ben's. A lane has a jug at its far end and places for bread in front of it.
// On a phone the whole cloth is turned a quarter: the lanes run across the page, one below the other.
const STEP = 40, ROW = 36, turned = ([x, y], tall) => (tall ? [-1.05 * y, -0.9 * x] : [x, y]);
const across = (L) => (L < 6 ? L * STEP - 240 : (L - 6) * STEP + 40), place = (L, r, tall) => turned([across(L), -r * ROW], tall);
/** back: Rosa and Ben step away from the bread, to leave a close view to the jugs. */
const FOLK = (tall, back) => ({ rosa: turned([-120, 78 + 64 * back], tall), ben: turned([100, 78 + 64 * back], tall), sign: tall ? [-82, 12] : [0, 82] });
/** A jug at place L of the row, or on its way to the next place. The step from 5 to 6 crosses from Rosa to Ben. */
const spot = (L, tall) => { const i = Math.min(8, Math.floor(L + 1e-6)), f = L - i; return [...turned([lerp(across(i), across(i + 1), f), 38], tall), 4 * f * (1 - f) * (i === 5 ? 20 : 7)]; };
/** Place of jug m (0 to 3) in the row of four while Ben goes from making n of them to one more. The front one starts first. */
const at4 = (m, n) => { const i = Math.floor(n + 1e-6), f = n - i; return m + 2 + i + phase(f, 0.09 * (3 - m), 0.73 + 0.09 * (3 - m)); };
const pinAt = (x, deep, tall) => turned([x, -8 - ROW * deep], tall); // a rolling pin lies in front of the last row it has rolled out

const sight = (s, tall) => (tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch }), cam = (yaw, pitch, yawT = yaw, pitchT = pitch) => ({ yaw, pitch, yawT, pitchT });
const box = (c, tall, pts, pad = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight(c, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const see = (c, pts, pad, ptsT = pts, padT = pad) => ({ frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
/** From x = a to b and from y = near to far, with heads of height z at the back. */
const area = (a, b, near, far, z) => [[a, near, 0], [b, near, 0], [a, far, z], [b, far, z]];
const OPEN = cam(14, 36, -8, 44), BREAD = cam(-9, 38, -7, 58), JUGS = cam(10, 33, 8, 54), HER = cam(-15, 40, -10, 44), PAIR = cam(-7, 31, -10, 50), ALONE = cam(8, 40, -6, 58), CROSS = cam(12, 30, 9, 54), ALL = cam(-10, 42, 7, 60), DEAL = cam(-5, 24, -8, 52), WHY = cam(4, 30, -12, 48), BENCH = cam(0, 40, 0, 58);
const WHOLE = area(-262, 184, -76, 78, 88), WHOLE_T = [[0, 236, 6], [40, 236, 6], [90, 204, 6], [-99, 106, 0], [-99, -90, 0], [-8, -164, 0], [24, -164, 0], [54, -150, 0]], WHOLE_P = [...WHOLE_T, [132, -40, 0], [132, -150, 0]];

export default {
  ask: "If you are better at everything, why trade with anyone?",
  opening: { ...BREAD, folk: 1, back: 0, all: 0, jr: 0, jb: 0, ben: 2, deep: 1, trade: 0, sign: 0 },
  ...see(BREAD, WHOLE, [0, 0, 0, 0], WHOLE_T),
  title: { set: { ...OPEN, folk: 0, jr: 1, ben: 1 }, at: "tl", ...see(OPEN, area(-240, -14, -84, 38, 40), [0, 0, 0, 0], area(-54, 95, 8, 226, 14)), room: [0, 0.18, 1, 1.1], tallRoom: [0, 0.29, 1, 0.97] },
  beats: [
    { say: "Rosa, in red, can bake 12 loaves in a day. Ben, in blue, can bake 4.", at: "bl", set: {}, tallRoom: [0, 0.07, 1, 0.9] },
    { say: "Or they can spend the day making jugs. Rosa makes 6 and Ben makes 4. She is better at both jobs, so it looks as if Ben is no use to her.", at: "tl", set: { ...JUGS, all: 1, jr: 1, jb: 1 }, ...see(JUGS, WHOLE, [0, 0, 0, 0], WHOLE_T) },
    { say: "But a day holds only so much work. In the time one jug takes her, Rosa could have baked two loaves. The pale rings are the bread she gave up.", at: "bl", set: { ...HER, jr: 1, back: 1 }, ...see(HER, area(-96, 10, -66, 38, 38), [0, 0, 0, 0], area(-54, 62, 16, 150, 14)), room: [0, 0.07, 1, 0.8] },
    { say: "Ben bakes slowly. In the time one jug takes him, he could have baked only one loaf. A jug made by Ben costs less bread.", at: "r", set: { ...PAIR, jr: 1, jb: 1 }, ...see(PAIR, area(-62, 184, -78, 78, 88), [0, 0, 0, 0], area(-92, 60, -128, 84, 12)), tallRoom: [0, 0.09, 1, 0.9] },
    { say: "Each of them needs two jugs. Working alone, Rosa still has time for 8 loaves and Ben for 2. That makes 10.", at: "bl", set: { ...ALONE, jr: 2, jb: 2, sign: 1 }, ...see(ALONE, WHOLE, [10, 0, 0, 0], WHOLE_T), room: [0, 0.07, 1, 0.8], tallRoom: [0, 0.07, 1, 0.87] },
    { say: "Now let Ben make one of Rosa's jugs. She gets two loaves back, and he gives up one. That is one loaf more, and nobody has worked longer.", at: "tl", set: { ...CROSS, jr: 2, jb: 2, sign: 1, ben: 3 }, ...see(CROSS, area(-126, 178, -78, 78, 92), [14, 0, 0, 0], [[0, 236, 6], [40, 236, 6], [90, 204, 6], [-99, 106, 0], [-99, 106, 88], [-99, -90, 0], [-8, -164, 0], [24, -164, 0], [54, -150, 0]]), tallRoom: [0, 0.225, 1, 0.975] },
    { say: "Let him make both, and there are 12 loaves.", at: "bl", size: "l", room: [0, 0.06, 1, 0.77], set: { ...ALL, jr: 2, jb: 2, sign: 1, ben: 4 }, ...see(ALL, WHOLE, [10, 0, 0, 0], WHOLE_T), tallRoom: [0, 0.07, 1, 0.87] },
    { say: "Rosa pays Ben 3 loaves for two jugs. Each of them has what they had alone, and one loaf more.", at: "bl", set: { ...DEAL, jr: 2, jb: 2, ben: 4, trade: 1 }, ...see(DEAL, area(-178, 180, -62, 78, 104), [0, 0, 0, 0], [[0, 236, 6], [90, 204, 6], [-99, 106, 0], [-99, 106, 100], [-114, -90, 0], [-114, -90, 100], [-8, -164, 0], [24, -164, 0], [54, -150, 0]]), tallRoom: [0, 0.07, 1, 0.87] },
    { say: "Rosa is still better at both jobs. But a jug costs her two loaves and costs Ben only one, so every jug he makes for her leaves one loaf to share.", at: "bl", set: { ...WHY, jr: 2, jb: 2, ben: 4, trade: 1, back: 1 }, ...see(WHY, area(-108, 108, -76, 40, 38), [0, 0, 0, 0], area(-58, 62, -90, 90, 16)), room: [0, 0.05, 1, 0.82], tallRoom: [0, 0.05, 1, 0.84] },
  ],
  play: { say: "Slide the jugs between them and count the loaves. Then roll Ben's pin away from his jugs to make him a better baker, and find out who should make the jugs now.", at: "bl", set: { ...BENCH, jr: 2, jb: 2, sign: 1, ben: 2, trade: 0, back: 0 }, ...see(BENCH, area(-262, 184, -112, 82, 96), [0, 0, 0, 0], WHOLE_P) },
  handles: [
    { key: "ben", min: 0, max: 4, step: 1, glide: true, label: "Jugs that Ben makes, out of four", value: (s) => `Ben makes ${Math.round(s.ben)} of the four jugs, and there are ${total(Math.round(s.ben), Math.round(s.deep))} loaves`, from: 10, at: (s, env) => { const [x, y, z] = spot(at4(1, s.ben), env.tall); return space(env, sight(s, env.tall)).p([x, y, z + 37]); } },
    { key: "deep", min: 0, max: 3, step: 1, glide: true, label: "Loaves Ben could bake in the time one jug takes him", value: (s) => `A jug costs Ben ${Math.round(s.deep) === 1 ? "1 loaf" : `${Math.round(s.deep)} loaves`} and Rosa ${DEEP}, and there are ${total(Math.round(s.ben), Math.round(s.deep))} loaves`, from: 10, at: (s, env) => space(env, sight(s, env.tall)).p([...pinAt(100, s.deep, env.tall), 9]) },
  ],
  thumb: 0, strip: [2, 4, 6, 8],
  draw(g, s, env) {
    const { look: K, tall } = env, w = space(g, sight(s, tall)), who = FOLK(tall, s.back), give = s.trade;
    // jugs: four in a row that slides, and six more on the day when both make only jugs
    const all = (L) => { const i = L < 6 ? 5 - L : L - 6; return phase(s.all, i * 0.09, 0.5 + i * 0.09); }, come = [s.jr - 1, s.jr, s.jb, s.jb - 1].map((v, m) => Math.max(all(m + 4), clamp(v)));
    come.forEach((q, m) => { if (q < 0.002) return; const [x, y, z] = spot(at4(m, s.ben - 2 * give), tall); pot(w, K, [x, y, z + rise(w, [x, y], part(q, 0.3, 1))]); });
    // bread: a loaf at every place whose lane is not busy with a jug. sold: how far the trade has gone. extra: 1 while the two loaves gained are still there
    const extra = clamp((s.ben - 2) / 2), sold = give >= extra - 1e-6 ? 1 : give / extra;
    range(10, (L) => {
      const here0 = L < 6 ? 1 : phase(s.folk, 0.06 * (L - 6), 0.6 + 0.06 * (L - 6)), more = L < 4 || L > 7 ? all(L) : 0, busy = Math.max(more, clamp(come.reduce((v, q, m) => v + q * clamp(1 - Math.abs(m + 2 + s.ben - L)), 0)));
      if (more > 0.002) { const p = turned([across(L), 38], tall); pot(w, K, [...p, rise(w, p, part(more, 0.3, 1))]); }
      range(L < 6 ? DEEP : 3, (r) => {
        const [x, y] = place(L, r, tall), has = L < 6 ? 1 : part(s.deep, r, r + 1) * here0, q = has * (1 - part(busy, r * 0.12, 0.66 + r * 0.12)); ring(w, K, [x, y], has, L * 3 + r);
        if (give > 0.0005 && (L === 4 || L === 5)) { // sold: two go to Ben's lanes and one onto each head
          const i = (L - 4) * 2 + r, t = phase(sold, 0.09 * i, 0.64 + 0.09 * i), to = r ? [...who[L === 4 ? "rosa" : "ben"], 83] : [...place(L + 4, 0, tall), 0], here = r ? extra : 1;
          return here > 0.002 && bun(w, K, [lerp(x, to[0], t), lerp(y, to[1], t), lerp(0, to[2], t) + 62 * 4 * t * (1 - t) + rise(w, to, here)]);
        }
        if (give > 0.0005 && L > 7 && !r) return;
        if (q > 0.002) bun(w, K, [x, y, rise(w, [x, y], q)]);
      });
    });
    pin(w, K, pinAt(-140, DEEP, tall), 176, 0, tall); pin(w, K, pinAt(100, s.deep, tall), 112, s.deep, tall, phase(s.folk, 0.3, 0.95));
    const up = phase(give, 0.35, 0.85), folk = (at, face, coat, o) => { const f = (face * Math.PI) / 180, hand = (k) => [lerp(at[0] + k * 15 * Math.sin(f) + 5 * Math.cos(f), at[0] - k * 15, up), lerp(at[1] - k * 15 * Math.cos(f) + 5 * Math.sin(f), at[1] - 4, up), lerp(27, 80, up)]; const q = phase(s.folk, o.late, 0.75 + o.late), z = rise(w, at, q); if (q > 0.002) person(below(w, [...at, z], [[15, 0], [15, 8], [11.4, 34], [13, 51], [10.4, 72], [9, 84]]), K, { at: [...at, z], face, coat, ...o, reach: up > 0.001 ? [hand(-1), hand(1)] : [] }); };
    folk(who.rosa, tall ? -48 : -72, K.red, { late: 0, hat: "scarf", hatColor: K.paper, apron: K.paper }); folk(who.ben, tall ? -40 : -112, K.blue, { late: 0.2, hat: "none", apron: mix(K.wheat, K.paper, 0.35) });
    if (s.sign > 0.002) sign(w, K, [...who.sign, rise(w, who.sign, s.sign)], Math.round(total(s.ben, s.deep)), tall ? 80 : 82);
    w.done();
  },
  notes: {
    answer: "Because what matters is what each of you gives up. If a jug costs you two loaves of bread and costs someone else only one, let them make the jugs and pay them in bread. More bread gets baked in the same time, so both of you can end up with more, even if you are faster at everything. Whoever gives up less has the comparative advantage.",
    meet: [["Wine and cloth", "In David Ricardo's example, Portugal needs fewer workers than England for wine and for cloth. Both countries still gain if Portugal makes the wine and England makes the cloth."], ["Baseball", "Babe Ruth was one of the best pitchers of his time. He was an even better hitter, and every day spent pitching or resting his arm cost his team that bat. After 1919 he pitched in only five more games."], ["The best typist in the law office", "A lawyer may type faster than anyone she could hire. She still hires a typist, because every hour of typing costs her an hour of law."]],
    number: ["1817", "The year David Ricardo published the idea, with England and Portugal trading cloth and wine."],
    wrong: ["Someone who is worse at everything has nothing to offer.", "They can offer whatever they give up the least to make. If both sides give up exactly the same amount, this kind of gain is gone. They may still gain by each getting quicker at one job."],
    about: { name: "Comparative advantage", wiki: "https://en.wikipedia.org/wiki/Comparative_advantage" }, see: ["economics/division-of-labor", "economics/supply-and-demand"],
  },
};

// ---- Things that arrive from above the page and leave the same way
/** Height of a thing that is q of the way down: 0 is above the top of the page, 1 is on the cloth. */
const rise = (w, [x, y], q) => (q >= 1 ? 0 : ((w.p([x, y, 0])[1] - w.g.env.view[1] + 60 * eyeOf(w).k) / (Math.cos((eyeOf(w).pitch * Math.PI) / 180) * eyeOf(w).k)) * (1 - q) ** 2);
/** A shadow that shrinks as its owner goes up, and a space in which the parts cast none of their own. */
const below = (w, [x, y, z], rim, ground = 0) => { const k = clamp(1 - (z - ground) / 190); if (k > 0.02) cast(w, rim.flatMap(([r, h]) => hoop([x, y, z + h], r * k, 20))); return Object.assign(Object.create(w), { casts: [0] }); };
const seen = (w, at) => { const [x, y] = w.p(at), v = w.g.env.view, k = 46 * eyeOf(w).k; return x > v[0] - k && x < v[2] + k && y > v[1] - k && y < v[3] + k; };
const bun = (w, K, at) => seen(w, at) && loaf(below(w, at, [[13.4, 0], [17, 6], [13, 13], [3.5, 16.8]]), K, { at });
const pot = (w, K, at) => seen(w, at) && jug(below(w, at, [[8, 0], [14.6, 13], [8.8, 28], [9.2, 37]]), K, { at });

/** Flour left on the cloth around the place of a loaf. p: how much of the ring has been dusted. */
const GRAINS = 190, FLOUR = range(30, (seed) => range(GRAINS, (i) => { const u = hash(i, seed), a = (i / GRAINS) * TAU; return [...polar(17.3 + 7.4 * u ** 2.6 + 0.5 * Math.sin(3 * a + seed), a + hash(i, seed + 40) * 0.04), 0.86 - 0.5 * u]; }));
function ring(w, K, [x, y], p, seed) {
  if (p < 0.01 || !seen(w, [x, y, 0])) return;
  w.paint([x, y, 0], () => {
    const g = w.g, k = eyeOf(w).k, n = Math.round(GRAINS * p), c = g.ctx; c.beginPath();
    for (const [dx, dy, r] of FLOUR[seed].slice(0, n)) { const q = w.p([x + dx, y + dy, 0]); c.moveTo(q[0] + r * k, q[1]); c.arc(q[0], q[1], r * k, 0, TAU); }
    c.fillStyle = K.paper; c.globalAlpha = 0.92; c.fill(); c.globalAlpha = 1;
  }, { layer: -3 });
}
/** A rolling pin lying across the lanes, along x or (along) y. Its grain turns as it rolls. */
function pin(w, K, [x, y], size, deep, along, q = 1) {
  if (q < 0.002) return; const up = rise(w, [x, y], q);
  const long = along ? size * 0.9 : size, r = 5.4, a = (deep * ROW) / r, axis = along ? "y" : "x", on = (u, v, z) => (along ? [x + v, y + u, z + up] : [x + u, y - v, z + up]), b = -long / 2;
  const k = clamp(1 - up / 190); if (k > 0.02) cast(w, [b, -b].flatMap((u) => range(8, (i) => on(u, r * k * Math.cos((i / 8) * TAU), r + r * k * Math.sin((i / 8) * TAU)))));
  for (const u of [b - 14, -b]) w.cylinder({ at: on(u, 0, r), r: 2.4, h: 14, axis, color: K.red, n: 24, gloss: 0.2 });
  w.cylinder({ at: on(b, 0, r), r, h: long, axis, color: K.wood, n: 40, gloss: 0.15 });
  range(7, (i) => { const t = (i / 7) * TAU - a, c = r * Math.cos(t), z = r + r * Math.sin(t), n = on(0, Math.cos(t), Math.sin(t)); if (w.faces([n[0] - x, n[1] - y, n[2] - up])) w.line([on(b + 6 + 40 * hash(i, 3), c, z), on(-b - 8 - 50 * hash(i, 4), c, z)], { stroke: shade(K.wood, -0.4), width: 0.9, alpha: 0.8, layer: 0.1 }); });
}
/** A paper nailed to a post: how many loaves there are on the cloth. */
function sign(w, K, [x, y, z], n, h) {
  spindle(below(w, [x, y, z], [[6, 0], [2.4, h]]), { at: [x, y, z], layers: [[K.wood, [[10, 0], [10, 2.5], [3, 5], [2.4, 10], [2.4, h + 20], [3.6, h + 23], [0, h + 27]]]] });
  w.paint([x, y - 3, z + h * 0.7], () => {
    const g = w.g, k = eyeOf(w).k, W = 48 * k, H = 38 * k;
    g.with({ at: w.p([x, y - 3, z + h]) }, () => {
      g.rect(-W / 2 + k * 2, -H / 2 + k * 2.6, W, H, { fill: K.shadow, alpha: 0.4 }).rect(-W / 2, -H / 2, W, H, { fill: K.paper, stroke: K.edge, width: 1.1 });
      g.type(String(n), [0, H * 0.13], H * 0.68, { fill: K.edge, weight: 600, anchor: "middle", base: "alphabetic" }).type("loaves", [0, H * 0.36], H * 0.24, { fill: K.edge, anchor: "middle", base: "alphabetic" }).circle([0, -H * 0.42], 1.2 * k, { fill: K.edge });
    });
  }, { layer: 0.2 });
}
