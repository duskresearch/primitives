import { add, clamp, hash, lerp, part, rad, range, smooth, sub, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R, ball, blockShadow, path3, trail } from "./parts.mjs";

// Two cabinets stand on one table. The first has nine boxes and ten letters: the seal of the tenth letter is the moving point.
// The second, off to the right, has a box for every day of the year and one paper person for each birthday.
// Everything faces the same way, so a thing y units deep is the same drawing slid across the front: see deep().
const W = 104, H = 84, TX = 13, TZ = 21, DEEP = 92, BASE = 16, WIDE = 3 * W + 4 * TX, TALL = 3 * H + 4 * TZ, TOP = BASE + TALL + 12, LW = 74, LH = 47, OUT = -64;
const box = (b) => { const c = b % 3, r = Math.floor(b / 3); return [-WIDE / 2 + TX + c * (W + TX) + W / 2, BASE + TZ + (2 - r) * (H + TZ)]; }; // middle of its floor
const HOME = [0, 1, 2, 3, 4, 5, 6, 7, 8, 4], OTHER = [1, 1, 3, 3, 1, 8, 6, 6, 3, 3]; // two ways to put ten letters away
const wait = (i) => [(i - 4.5) * 13, 12 + i * 7.6, TOP];
const curve = (a, c, b, t) => a.map((v, j) => (1 - t) * (1 - t) * v + 2 * t * (1 - t) * c[j] + t * t * b[j]);
const front = (b) => { const [x, z] = box(b); return [x, OUT, z + 12]; };
/** From the top of the cabinet to the front of box b. */
const down = (i, b, t) => { const a = wait(i), f = front(b); return curve(a, [lerp(a[0], f[0], 0.3), OUT * 2, TOP + 90], f, t); };
// the tenth letter tries every box in turn, and ends in front of box 5
const HUNT = path3(through([wait(9), [-8, OUT, TOP + 56], ...[0, 1, 2, 5, 4, 3, 6, 7, 8, 4].map(front)], 20));

// The year. On a wide page each month is a row, on a tall page each month is a column.
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], LAST = [2, 26];
const DATES = DAYS.flatMap((n, m) => range(n, (d) => [m, d])), CROWD = DATES.map((d, i) => ({ d, i, k: hash(i, 11) })).sort((a, b) => a.k - b.k); // who comes first
const YEAR = (tall) => (tall ? { x: 640, cw: 33, ch: 24, w: 28, h: 20, cols: 12, rows: 31, left: 26, head: 24 } : { x: 1330, cw: 24, ch: 31, w: 20, h: 27, cols: 31, rows: 12, left: 44, head: 20 });
const cell = (Y, tall, m, d) => { const c = tall ? m : d, r = tall ? d : m; return [Y.x - (Y.cols * Y.cw) / 2 + (c + 0.5) * Y.cw, BASE + 6 + (Y.rows - 1 - r) * Y.ch]; };

const SIT = [0.02, 0.1, 0.98, 0.86]; // on a phone the cabinet stands low, close to the words
// Where the cabinet stands. For the last screen of a wide page it is on the far side of the year, so the year can leave without passing under any words.
// Going from one screen to the next it takes a path that keeps clear of them: hump(q) is 0 at both ends and 1 near the end of the move. On a phone held sideways it starts a little lower, clear of the question, and gets right out of the year's way.
const EAST = 1800, hump = (q) => Math.sin(Math.PI * clamp(q) ** 2);
const away = (s, env) => { const t = clamp((s.pitch - 15) / 12), low = env.h < 480 ? 1 : 0; return env.tall ? [0, 0] : s.east > 0 ? view(s, env).w.p([EAST, 0, 0]) : [-46 * hump(t) - 26 * hump((s.yaw + 20) / 44) * (1 - s.near) - low * (6 * t + 300 * smooth(part(s.near, 0.4, 1))), 16 * low * t]; };

/** Where letter i is, and how the other boxes stand. */
const told = (s, i) => { const at = HOME.map((_, k) => Math.round(s["l" + k])), n = at.filter((b) => b === at[i]).length - 1, bare = 9 - new Set(at).size; return `Letter ${i + 1} is in box ${at[i]} ${n ? `with ${n} other${n > 1 ? "s" : ""}` : "alone"}, and ${bare ? `${bare} box${bare > 1 ? "es are" : " is"} empty` : "no box is empty"}`; };

export default {
  ask: "How can you know that two people share a birthday without asking anyone?",
  opening: { near: 0, east: 0, yaw: -20, pitch: 15, n: 0, alt: 0, fill: 0, extra: 0, ...Object.fromEntries(HOME.map((b, i) => ["l" + i, b + 1])) },
  frame: [-230, -440, 470, 480], tall: [-184, -440, 400, 480],
  thumb: 3, strip: [2, 3, 5, 9],
  title: { set: { n: 9.42, yaw: -36, pitch: 27 }, at: "tr", room: [0, 0, 0.1, 1], frame: [-165, -514, 67, 419], tall: [-176, -452, 356, 480], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "Nine boxes and ten letters. Put the letters away, one at a time.", at: "r", set: { n: 3.6 }, tallRoom: SIT },
    { say: "Nine letters fill nine boxes, one in each. Nobody has to share yet.", at: "l", set: { n: 9 }, tallRoom: SIT },
    { say: "The tenth letter finds no empty box.", at: "l", size: "l", set: { n: 9.5, yaw: -36 }, room: [0.55, 0, 1, 1], frame: [-160, -450, 375, 500], tall: [-170, -450, 390, 490], tallRoom: SIT },
    { say: "It has to go in somewhere. Whichever box it picks, that box now holds two.", at: "l", set: { n: 10 }, room: [0.42, 0, 1, 1], frame: [-165, -345, 288, 310], tall: [-103.5, -290, 227, 305], tallRoom: [0, 0.1, 1, 0.845] },
    { say: "Take them out and pack them any other way you like. Each box you leave empty sends its letter in with another.", at: "l", set: { n: 10, alt: 1 }, frame: [-230, -420, 470, 440], tall: [-184, -430, 400, 470], tallRoom: SIT },
    { say: "No arrangement gets around it. With one letter to a box, nine boxes hold nine letters, and you have ten. That is the pigeonhole principle.", at: "r", set: { n: 9, yaw: 24 }, frame: [-216, -480, 420, 340], tall: [-218, -455, 398, 480], tallRoom: SIT },
    { say: "Now build a box for every day of the year. With February 29, that makes 366.", at: "bl", set: { n: 9, near: 1, yaw: -8 }, frame: [581, -396, 860, 470], tall: [395, -775, 464, 815] },
    { say: "Send people in, each to the box of their own birthday. The most you can gather with nobody sharing is 366, one to a box.", at: "bl", set: { n: 9, near: 1, yaw: -8, fill: 366 }, frame: [581, -396, 860, 470], tall: [395, -775, 464, 815] },
    { say: "Person 367 finds every day taken. In any crowd of 367, at least two share a birthday. You do not know which two.", at: "r", set: { n: 9, near: 1, yaw: -8, fill: 366, extra: 1 }, room: [0, 0, 0.62, 1], frame: [1245, -365, 172, 170], tall: [430, -225, 160, 235] },
  ],
  play: { say: "Move the letters into any boxes you like. Try to leave no box with two.", at: "l", set: { n: 10, yaw: -20, east: 1 }, frame: [1461, -261, 470, 440], tall: [-184, -430, 400, 470], tallRoom: SIT },
  handles: HOME.map((_, i) => ({ key: "l" + i, min: 1, max: 9, step: 1, from: 10, quiet: i < 9, label: `Box for letter ${i + 1}`, value: (s) => told(s, i), at: (s, env) => { const { w, v } = view(s, env); return add(away(s, env), w.p(sealOf(place(s, v)[i].at))); }, drag: (to, s, env) => { const { w } = view(s, env), p = sub(to, away(s, env)); let best = 1, bd = Infinity; for (let b = 0; b < 9; b++) { const [x, z] = box(b), q = w.p([x, 0, z + H / 2]), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = b + 1; } } return best; } })),
  draw(g, s, env) {
    const { look } = env, off = away(s, env), [vx0, , vx1] = env.view, tall = !!env.tall, Y = YEAR(tall);
    // the year waits farther off, and out of the frame until the words have gone. It comes to meet the camera, then follows it part of the way back
    Y.x -= tall ? 130 * smooth(part(s.east, 0, 0.5)) : 290 * smooth(part(s.near, 0, 0.6)) + 56 * hump(s.extra) + 900 * smooth(part(s.east, 0.5, 1));
    if (!s.east) Y.x -= (tall ? 140 : 130) * smooth(part(s.near, 0.2, 0.52)) * (1 - smooth(part(s.near, 0.52, 1)));
    if (!s.east && !tall) Y.x += Math.max(0, vx1 - view(s, env).w.p([Y.x - (Y.cols * Y.cw) / 2 - Y.left - 8, 0, 0])[0]) * (1 - smooth(part(s.near, 0.27, 0.5)));
    const days = () => { if (vx1 < Y.x - (Y.cols * Y.cw) / 2 - 80 || vx0 > Y.x + (Y.cols * Y.cw) / 2 + 300) return; g.with({ at: [0, tall ? 0 : -44 * hump(1 - s.extra)] }, () => { const { w, v } = view(s, env, g); year(g, look, s, w, v, Y, tall); w.done(); }); };
    const post = () => { if (vx0 > off[0] + 300 || vx1 < off[0] - 260) return; g.with({ at: off }, () => { const { w, v } = view(s, env, g); letters(g, look, s, w, v, 0.3 * (1 - part(vx0 - off[0], 60, 240))); w.done(); }); };
    for (const paint of off[0] > Y.x ? [days, post] : [post, days]) paint(); // shadows fall to the right, so the one on the left goes first
  },
  notes: {
    answer: "There are only 366 possible birthdays, counting February 29. Give each one a box and put 367 people in, each by their own birthday. One to a box would use up only 366 people, so some box must hold at least two. That is the pigeonhole principle. It tells you the pair exists. It does not tell you who they are.",
    meet: [
      ["Socks in the dark", "A drawer holds black socks and white socks, all mixed up. Pull out any three and two of them must match, because there are only two colors."],
      ["Hairs in a city", "A head usually has between 100,000 and 150,000 hairs, and we can safely say nobody has a million. So in a city of more than a million people, two have exactly the same number."],
      ["Zip files", "No program can shrink every file. There are fewer short files than long ones, so two long files would have to become the same short one, and you could not get both back."],
      ["In 1622", "The French priest Jean Leurechon wrote that two people must have the same number of hairs. It is the earliest known use of the idea."],
    ],
    number: ["367", "People needed to be certain that two share a birthday. For a better than even chance you need only 23."],
    wrong: ["It means every box gets a letter.", "It promises one crowded box and nothing more. All ten letters could sit in the same box with the other eight empty, and the principle would still hold."],
    about: { name: "Pigeonhole principle", wiki: "https://en.wikipedia.org/wiki/Pigeonhole_principle" }, see: ["computing/hash-table", "internet/hash"],
  },
};

/** The space, and v: how far something y units deep slides across the front, as [right, up]. */
function view(s, env, g) { const o = { yaw: s.yaw, pitch: s.pitch }, a = rad(s.yaw), t = Math.tan(rad(s.pitch)) / Math.cos(a); return { w: space(g ?? { look: env.look }, o), v: { a, b: rad(s.pitch), slide: (y) => [-y * Math.tan(a), y * t] } }; }
/** Draw on the upright plane y = 0: x to the right, -z down the page. */
function upright(g, v, fn) { const c = g.ctx; c.save(); c.transform(Math.cos(v.a), -Math.sin(v.a) * Math.sin(v.b), 0, Math.cos(v.b), 0, 0); fn(); c.restore(); }
const sealOf = ([x, y, z]) => [x, y - 1, z + LH * 0.47];

/** Where all ten letters are. Each gets { at: [x, y, z] of the middle of its lower edge, box: the box it is inside or -1 }. */
function place(s, v) {
  const go = HOME.map((b, i) => {
    const n = part(s.n, i, i + 1); let a, c, f;
    if (s.alt > 0) { a = b; c = OTHER[i]; f = a === c ? 0 : part(s.alt, i * 0.045, 0.55 + i * 0.045); } else { const q = clamp(s["l" + i], 1, 9) - 1; a = Math.min(8, Math.floor(q)); c = Math.min(8, a + 1); f = q - a; }
    return { n, a, c, f, w: (k) => (n < 1 ? smooth(part(n, 0.85, 1)) : 1) * ((k === a ? 1 - part(f, 0, 0.25) : 0) + (k === c ? part(f, 0.75, 1) : 0)) };
  });
  const full = range(9, (k) => go.reduce((t, l) => t + l.w(k), 0));
  const slot = (i, k) => { const K = Math.max(1, full[k] + (1 - go[i].w(k))), r = go.slice(0, i).reduce((t, l) => t + l.w(k), 0), m = (K - 1) / 2, gap = Math.min(36, 66 / Math.max(1, K - 1)), fan = Math.min(9, 20 / Math.max(1, K - 1)), y = 40 + (m - r) * gap, [x, z] = box(k), side = Math.sign(-v.slide(1)[0]) || -1; return [x - v.slide(40)[0] + side * (r - m) * fan + (hash(i, 7) - 0.5) * 5, y, z]; };
  const list = go.map((l, i) => {
    const A = slot(i, l.a); let at = A, inside = l.a;
    if (l.f > 0) { const C = slot(i, l.c), t = smooth(part(l.f, 0.25, 0.75)), y = l.f < 0.25 ? lerp(A[1], OUT, smooth(l.f / 0.25)) : lerp(OUT, C[1], smooth(part(l.f, 0.75, 1))); at = [lerp(A[0], C[0], t), y, lerp(A[2], C[2], t) + 14 * Math.sin(Math.PI * t)]; inside = l.f < 0.5 ? l.a : l.c; }
    if (l.n < 1) { const last = i === 9, e = last ? 0.9 : 0.72, k = part(l.n, 0, e), fly = last ? HUNT.at(huntAt(k)) : down(i, HOME[i], smooth(k)), t = smooth(part(l.n, e, 1)); at = fly.map((q, j) => lerp(q, at[j], t)); }
    return { i, at, box: at[1] > 0 && at[2] < TOP - 20 ? inside : -1 };
  });
  return Object.assign(list, { full });
}
const huntAt = (k) => { const c = HUNT.part(40); return k < 0.12 ? c * smooth(k / 0.12) : lerp(c, 1, part(k, 0.12, 1)); };

function letters(g, look, s, w, v, shade0 = 0.3) {
  const all = place(s, v), rise = (q) => { const d = v.slide(q[1]); return [q[0] + d[0], -(q[2] + d[1])]; };
  const slab = (x, d, z, h, color) => { const shape = [[-x, -d], [x, -d], [x, DEEP + d], [-x, DEEP + d]]; w.extrude({ shape, at: [0, 0, z], h, color, gloss: 0.06, width: 1.2, depth: 1e4 - z }); };
  blockShadow(w, look, [[-WIDE / 2, 0], [WIDE / 2, 0], [WIDE / 2, DEEP], [-WIDE / 2, DEEP]], TOP, { at: [0, 0, 0], floor: 0, depth: 1e6, strength: shade0 });
  slab(WIDE / 2 + 8, 6, 0, BASE, shade(look.box, -0.1)); slab(WIDE / 2, 0, BASE, TALL, look.box); slab(WIDE / 2 + 8, 6, TOP - 12, 12, shade(look.box, 0.06));
  w.paint([0, 0, 0], () => {
    upright(g, v, () => {
      g.line(range(26, (i) => { const x = -WIDE / 2 + 5 + hash(i, 21) * (WIDE - 60), c = Math.floor(i / 6.5), z = BASE + TZ * (0.2 + 0.6 * hash(i, 22)) + c * (H + TZ); return [[x, -z], [Math.min(WIDE / 2 - 4, x + 30 + 90 * hash(i, 23)), -z - 0.6]]; }), { stroke: shade(look.box, -0.32), width: 0.8, alpha: 0.55 });
      for (let b = 0; b < 9; b++) {
        const [x, z] = box(b), hot = smooth(part(all.full[b], 1.05, 1.9)), mine = all.filter((l) => l.box === b).sort((p, q) => q.at[1] - p.at[1]);
        hole(g, look, [x - W / 2, z, W, H], v.slide(DEEP - 8), mix(look.indigo, look.rose, hot));
        g.with({ clip: [[x - W / 2, -z], [x + W / 2, -z], [x + W / 2, -z - H], [x - W / 2, -z - H]] }, () => { for (const l of mine) letter(g, look, l.i, rise(l.at), v, 0.34); });
        g.rect(x - W / 2, -z - H, W, H, { stroke: look.edge, width: 1.4 });
        g.rect(x - 15, -z + 4, 30, 13.5, { r: 2, fill: g.linear([x - 15, 0], [x + 15, 0], [[0, shade(look.brass, 0.3)], [0.5, look.brass], [1, shade(look.brass, -0.18)]]), stroke: look.edge, width: 1 }).type(String(b + 1), [x, -z + 11.4], 12.5, { weight: 600, fill: look.edge });
      }
      const face = [[-WIDE / 2, -BASE], [WIDE / 2, -BASE], [WIDE / 2, -TOP], [-WIDE / 2, -TOP]], outside = all.filter((l) => l.box < 0).sort((p, q) => q.at[1] - p.at[1]);
      g.with({ clip: face }, () => { for (const l of outside) if (l.at[1] < 0) { const k = -l.at[1] * 0.3; g.rect(l.at[0] - LW / 2 + k, -l.at[2] - LH + k * 0.7, LW, LH, { fill: look.shadow, alpha: 0.32 }); } });
      for (const l of outside) letter(g, look, l.i, rise(l.at), v, l.at[1] > 0 ? 0.3 : 0);
    });
    // the seal of the tenth letter, and the line it leaves
    const l = all[9], seal = w.p(sealOf(l.at)), t = part(s.n, 9, 10), gone = 1 - part(t, 0.88, 0.99), hidden = l.box >= 0;
    if (t > 0 && gone > 0) trail(g, look, HUNT.cut(0, huntAt(part(t, 0, 0.9))).map((q) => w.p(sealOf(q))), { alpha: gone });
    if (!hidden && l.at[1] < 0) ball(g, look, seal);
  }, { layer: 1 });
}
/** A box seen from the front: its back wall, floor and one side. [x, z, wide, high], with z the floor. */
function hole(g, look, [x, z, a, h], [du, dv], color, line = 1) {
  const o = du > 0, X = (u) => (o ? x + u : x + a - u), q = Math.min(a, Math.abs(du)), e = Math.min(h, dv), P = (u, y) => [X(u), -z - y];
  g.rect(x, -z - h, a, h, { fill: shade(color, o ? -0.42 : -0.2) });
  g.poly([P(0, 0), P(a, 0), P(a, e), P(q, e)], { fill: shade(color, 0.16) });
  g.poly([P(q, e), P(a, e), P(a, h), P(q, h)], { fill: color });
  g.poly(o ? [[x + q, -z - h], [x + a, -z - h], [x + a, -z - h * 0.8], [x + q + a * 0.16, -z - h * 0.8], [x + q + a * 0.16, -z - e], [x + q, -z - e]] : [[x, -z - h], [x + a - q, -z - h], [x + a - q, -z - h * 0.8], [x + a * 0.2, -z - h * 0.8], [x + a * 0.2, -z - e], [x, -z - e]], { fill: look.edge, alpha: 0.3 });
  if (line) g.line([[P(0, 0), P(q, e), P(a, e)], [P(q, e), P(q, h)]], { stroke: look.edge, width: 0.9, alpha: 0.75 });
}
/** An envelope standing with its flap toward the reader. p is the middle of its lower edge, on the upright plane. */
function letter(g, look, i, [x, y], v, dark) {
  const c = shade(look.plaster, (hash(i, 9) - 0.5) * 0.1), a = LW / 2, d = v.slide(2.6), tip = [x, y - LH * 0.42], T = y - LH;
  if (dark) g.rect(x - a + 6, T + 4, LW, LH, { fill: look.edge, alpha: dark });
  g.rect(x - a + d[0], T - d[1], LW, LH, { fill: shade(c, -0.36), stroke: look.edge, width: 1 });
  g.rect(x - a, T, LW, LH, { fill: g.linear([x - a, T], [x + a, y], [[0, shade(c, 0.16)], [1, shade(c, -0.07)]]), stroke: look.edge, width: 1.1 });
  g.line([[[x - a, y], [x - 5, y - LH * 0.5]], [[x + a, y], [x + 5, y - LH * 0.5]]], { stroke: shade(c, -0.45), width: 0.9 });
  g.poly([[x - a, T], [x + a, T], [x + 3, tip[1] + 1], [x - 3, tip[1] + 1]].map((q) => [q[0] + 1.6, q[1] + 2.4]), { fill: look.shadow, alpha: 0.2 });
  g.poly([[x - a, T], [x + a, T], [x + 3, tip[1] + 1], [x - 3, tip[1] + 1]], { fill: g.linear([x, T], [x, tip[1]], [[0, shade(c, 0.3)], [1, shade(c, 0.05)]]), stroke: look.edge, width: 1.05 });
  const m = [x, y - LH * 0.47]; if (i === 9) return void ball(g, look, m);
  g.circle([m[0] + 1, m[1] + 1.4], 6.4, { fill: look.shadow, alpha: 0.35 }).circle(m, 6.2, { fill: look.indigo, stroke: look.edge, width: 1 }).circle(m, 3.9, { stroke: shade(look.indigo, 0.45), width: 1 });
}

/** One paper person, k its size from 0 to 1. p is the middle of its feet, on the upright plane. */
function person(g, look, [x, y], color, k, head = 3.7) {
  if (k <= 0.02) return; const h = 11 * k, a = 5.4 * k, n = 2.3 * k, px = 1 / g.px;
  g.poly([[x - a, y], ...range(7, (i) => { const t = i / 6; return [x - lerp(a, n, Math.sin((t * Math.PI) / 2)), y - h * t]; }), ...range(7, (i) => { const t = 1 - i / 6; return [x + lerp(a, n, Math.sin((t * Math.PI) / 2)), y - h * t]; })], { fill: color, stroke: look.edge, width: px > 1.4 ? 0.9 : 0.6 });
  if (head) g.circle([x, y - h - 2.6 * k], head * k, { fill: shade(color, 0.12), stroke: look.edge, width: px > 1.4 ? 0.9 : 0.6 });
}
function year(g, look, s, w, v, Y, tall) {
  const x0 = Y.x - (Y.cols * Y.cw) / 2, a = Y.cols * Y.cw, h = Y.rows * Y.ch, D = 34, d = v.slide(18), stand = v.slide(8), shape = [[x0 - Y.left, 0], [x0 + a + 8, 0], [x0 + a + 8, D], [x0 - Y.left, D]], high = BASE + h + Y.head;
  blockShadow(w, look, shape, high, { at: [0, 0, 0], floor: 0, depth: 1e6 });
  w.extrude({ shape: shape.map(([x, y]) => [x < Y.x ? x - 5 : x + 5, y ? y + 4 : -4]), at: [0, 0, 0], h: 10, color: shade(look.box, -0.1), width: 1.2, depth: 1e4 }).extrude({ shape, at: [0, 0, 10], h: high - 10, color: look.box, gloss: 0.06, width: 1.2, depth: 1e4 - 10 });
  const E = smooth(s.extra), [lx, lz] = cell(Y, tall, ...LAST), way = path3(range(41, (k) => curve([lx + (tall ? 96 : 146), -80, lz + (tall ? 84 : 94)], [lx + 3, -70, lz + (tall ? 98 : 110)], [lx + Y.w * 0.18, 8, lz], k / 40))), inn = smooth(part(E, 0.82, 1)), P9 = way.at(E);
  w.paint([Y.x, 0, 0], () => {
    upright(g, v, () => {
      const day = 1 / g.px; range(tall ? 31 : 12, (r) => (tall ? null : g.type(MONTHS[r], [x0 - Y.left / 2 - 1, -cell(Y, tall, r, 0)[1] - Y.h * 0.46], 13, { fill: look.edge, weight: 600 })));
      if (tall) range(12, (m) => g.type(MONTHS[m], [cell(Y, tall, m, 0)[0], -BASE - h - Y.head * 0.42], 12.5, { fill: look.edge, weight: 600 }));
      range(31, (n) => { const show = clamp((day * 9 - 8) / 4); if (show > 0) { const c = cell(Y, tall, 0, n); g.type(String(n + 1), tall ? [x0 - Y.left / 2, -c[1] - Y.h * 0.46] : [c[0], -BASE - h - Y.head * 0.38], 9.5, { fill: look.edge, alpha: 0.85 * show }); } });
      DATES.forEach(([m, n]) => { const [x, z] = cell(Y, tall, m, n), hot = m === LAST[0] && n === LAST[1] ? inn : 0; hole(g, look, [x - Y.w / 2, z, Y.w, Y.h], d, mix(look.indigo, look.rose, hot), day > 2.4); });
      g.poly(DATES.map(([m, n]) => { const [x, z] = cell(Y, tall, m, n); return [[x - Y.w / 2, -z], [x + Y.w / 2, -z], [x + Y.w / 2, -z - Y.h], [x - Y.w / 2, -z - Y.h]]; }), { stroke: look.edge, width: 1 });
      const coat = [look.plaster, look.plaster, look.plaster, look.brass, look.pine, look.box];
      CROWD.forEach(({ d: [m, n], i }, k) => { const [x, z] = cell(Y, tall, m, n), on = part(s.fill, k, k + 1); if (!on) return; const mine = m === LAST[0] && n === LAST[1]; person(g, look, [x + stand[0] - (mine ? inn * Y.w * 0.29 : 0), -z - stand[1] - (1 - on) * 6], coat[Math.floor(hash(i, 31) * 6)], smooth(on) * (mine ? 1 - 0.1 * inn : 1)); });
      if (E > 0) { const q = v.slide(P9[1]); if (P9[1] < 0) g.rect(P9[0] - 5 - P9[1] * 0.2, -P9[2] - 12 - P9[1] * 0.14, 10, 12, { fill: look.shadow, alpha: 0.3 }); person(g, look, [P9[0] + q[0], -P9[2] - q[1]], look.plaster, 1 - 0.1 * inn, 0); }
    });
    if (E > 0) { const up = (q) => w.p([q[0], q[1], q[2] + 13]); trail(g, look, way.cut(0, E).map(up), { thick: 1.8 }); ball(g, look, up(P9), { r: 4.2 }); }
  }, { layer: 1 });
}
