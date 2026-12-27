import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, hash, lerp, mod, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bead } from "./parts.mjs";
import { clock, steps, taps } from "./_sound.mjs";

// A beaded string, one bead to a beat, runs once or several times around a post with as many sides as there are beats in a group.
// The string is always the same: beads S apart, moving one bead per beat. Everything about the winding is worked out from that.
// Far out on the incoming string a mallet hits the bead that is WAY places behind the one at the post, so both are strong together.
const S = 92, RHO = 11, R = RHO + 2.5, BEAT = 0.7, THICK = 5, WAY = 12;
const RISE = 62, IN = 0.165, OUT = 0.18; // height of one turn, slopes of the string coming in and going out

export default {
  ask: "What makes one tune a waltz and another a march?",
  live: true, still: 0.14, thumb: 0, strip: [2, 3, 5, 7],
  opening: { n: 3, strong: 1, pitch: 30, trio: 0 },
  frame: [-330, -480, 660, 560], tall: [-190, -480, 380, 580],
  title: { frame: [-190, -425, 380, 500], tall: [-150, -430, 300, 500], room: [0.36, 0.06, 1, 1], tallRoom: [0.05, 0.08, 0.95, 0.71] },
  beats: [
    { say: "A mallet taps a string of beads, one bead to a beat. Every bead is alike, so nothing tells you where to start counting.", set: { strong: 0 }, frame: [-1190, -590, 380, 200], tall: [-1160, -640, 215, 300] },
    { say: "Hit every third bead harder, the red one here. A strong beat sounds like a beginning, so your ear starts counting again each time one comes.", at: "bl", set: {}, frame: [-1215, -575, 290, 170], tall: [-1200, -640, 225, 300] },
    { say: "Wind that string around a post with three sides. Every beat turns the post by one side, so the strong beads line up on one corner.", at: "l", set: {}, frame: [-250, -440, 460, 500], tall: [-160, -450, 320, 520] },
    { say: "One, two, three.\nOne, two, three.\nThat is a waltz.", size: "l", at: "r", set: {}, frame: [-120, -425, 210, 215], tall: [-88, -430, 176, 260] },
    { say: "Give the post two sides, and your feet start to march.", at: "r", set: { n: 2 }, frame: [-190, -440, 340, 330], tall: [-120, -450, 240, 390] },
    { say: "Four sides, four beats to a turn, as in most pop songs. Musicians call this count the meter.", at: "bl", room: [0.34, 0.05, 1, 1], set: { n: 4, pitch: 56 }, frame: [-150, -320, 300, 440], tall: [-135, -345, 270, 400] },
    { say: "All three strings run at the same speed. The strong beat comes back after two beats, and your feet march. It comes back after three, and they waltz.", at: "bl", room: [0, 0, 1, 1], set: { n: 4, pitch: 85, trio: 1 }, frame: [-714, -429, 1029, 643], tall: [-165, -468, 330, 556] },
  ],
  play: { say: "Choose a count and clap on every red bead. Five is the hard one.", at: "l", set: { n: 3, pitch: 46, trio: 0 }, frame: [-220, -385, 420, 470], tall: [-165, -395, 330, 480] },
  choices: true, buttons: [2, 3, 4, 5].map((n) => ({ name: "in" + n, label: ["Two", "Three", "Four", "Five"][n - 2], from: 8, lasts: 1, set: { n }, says: `The post has ${["two", "three", "four", "five"][n - 2]} sides now. A red bead comes to the front every ${["second", "third", "fourth", "fifth"][n - 2]} beat.` })),
  // one knock to a beat, at the moment the bead stops under the mallet or on the front corner. Red beads knock harder
  audioLabel: "Hear the beat",
  audio(ac, out) {
    const tap = taps(ac, out), on = steps(ac);
    return {
      update(s, env) {
        on("beat", clock(ac, env) / BEAT, 1 / BEAT, (when, k) => {
          const strong = s.trio > 0.5 ? [2, 3, 4].filter((n) => mod(k, n) === 0) : mod(k, Math.round(s.n)) === 0 && s.strong > 0.5 ? [0] : [];
          tap({ hz: 620, when, loud: 0.34, soft: 0.2 });
          for (const n of strong) tap({ hz: { 0: 380, 2: 300, 3: 400, 4: 500 }[n], when, loud: n ? 0.6 : 1, soft: 0.35 });
        });
      },
      stop() {},
    };
  },
  draw(g, s, env) {
    const { look, view, t, tall } = env, tick = t / BEAT, up = s.trio, row = tall ? 180 : 166, aside = tall ? 0 : -250, kit = { tick, strong: s.strong, pitch: s.pitch, rise: lerp(RISE, 22, up), over: lerp(44, 16, up), base: [lerp(98, 82, up), 20] };
    // seen from above, the march and the waltz come down the page to stand behind the four
    if (up > 0.001) for (const [n, i, k] of [[2, 2, smooth(part(up, 0.2, 1))], [3, 1, smooth(part(up, 0, 0.8))]]) capstan(g, look, view, { ...kit, n, turns: 4, at: [i * aside, -(i * row + (1 - k) * 1100) * Math.sin(rad(s.pitch))] });
    capstan(g, look, view, { ...kit, n: s.n, turns: 5, hits: up < 0.001 && view[0] < -500 });
  },
  notes: {
    answer: "The count from one strong beat to the next. Both have evenly spaced beats, but a waltz makes every third one strong and a march usually makes every second one strong. Each strong beat sounds like a beginning, so your ear starts counting again when it comes. That repeating count is called the meter.",
    meet: [["A ticking clock", "The ticks of a quartz clock are all alike, yet many people hear tick-tock. With no strong beat to follow, the mind makes one up and counts in twos."], ["A conductor's hand", "It falls straight down on the first beat of every group. That is why musicians call that beat the downbeat."], ["The start of a page of music", "Two numbers sit there, one above the other. The top one usually says how many beats are in a group."], ["Take Five", "The Dave Brubeck Quartet recorded it in 1959. It counts in fives, as a three and then a two."]],
    number: ["3/4", "What you see at the start of a waltz on paper. There are three beats in a group, and each is written as a quarter note."],
    wrong: ["A waltz is slower than a march.", "It can be faster. A Viennese waltz runs at about 180 beats a minute, and a military march at about 120. The difference is the count."],
    about: { name: "Meter (music)", wiki: "https://en.wikipedia.org/wiki/Metre_(music)" }, see: ["music/pulse", "music/syncopation", "mathematics/regular-polygon", "language/stress"],
  },
};

/** The post seen from above, with n sides. Between whole numbers the last side is still growing. */
function outline(n) {
  const m = Math.max(2, Math.ceil(n - 1e-4)), f = n - (m - 1), L = S - (TAU * R) / n, sides = range(m, (i) => (i < m - 1 ? L : L * f)), open = (q) => sides.map((v) => 2 * Math.asin(Math.min(1, v / 2 / q)));
  let lo = L / 2, hi = L * 3; for (let i = 0; i < 40; i++) { const q = (lo + hi) / 2; if (open(q).reduce((a, b) => a + b) > TAU) lo = q; else hi = q; }
  const wide = open(hi); let a = 0; const psi = wide.map((w) => { const v = a; a += w; return v; }), face = psi.map((v, i) => v + wide[i] / 2), 
    // bead 1 stands in the middle of its corner. While a new side grows beside it, it starts where that side begins, so no post ever jumps
    zero = lerp(face[m - 1] - TAU, (face[m - 1] - TAU + face[0]) / 2, m > 2 ? smooth(f) : 1);
  const turn = (c) => TAU * Math.floor(c / m), eta = (c) => face[mod(c, m)] - zero + turn(c);
  return { m, f, sides, eta, beta: (c) => (mod(c, m) ? (eta(c - 1) + eta(c)) / 2 : turn(c)), corner: (c, by) => polar(hi, psi[mod(c, m)] - zero + by) };
}
function capstan(g, look, view, { at = [0, 0], n, turns, tick, strong, pitch, rise, over, base, floor = 60, hits = false }) {
  // one side per beat, with a rest in between. Counting wraps at a number of beats that every post shares
  const loop = n > 4 ? 60 : 12, b = mod(tick + loop / 2, loop) - loop / 2, B = Math.floor(b) + smooth(part(b - Math.floor(b), 0.42, 1));
  const o = outline(n), by = -TAU / 4 + (TAU * B) / n + rad(lerp(48, 10, clamp(n - 2))), v0 = -TAU / 4, v1 = v0 + TAU * turns, top = floor + rise * turns, H = top + over, wood = mix(look.spruce, look.rosewood, 0.1);
  const W = (gg) => space(gg, { yaw: 0, pitch, at }), w = W(g), p = w.p, sees = (a) => Math.cos(a) * w.eye[0] + Math.sin(a) * w.eye[1] > 0;
  // follow the string from where it meets the post to where it leaves
  let c = Math.floor((v0 - by) / TAU) * o.m - 1; while (o.eta(c) + by <= v0) c++;
  const first = c, path = [], where = {}; let run = 0;
  for (; ; c++) {
    const a0 = Math.max(o.eta(c - 1) + by, v0), a1 = Math.min(o.eta(c) + by, v1), C = o.corner(c, by), k = Math.max(1, Math.ceil((a1 - a0) / 0.2)); where[c] = run + R * (o.beta(c) + by - a0);
    for (let i = 0; i <= k; i++) path.push({ q: polar(R, lerp(a0, a1, i / k), C), a: lerp(a0, a1, i / k), run: run + (R * (a1 - a0) * i) / k });
    run += R * (a1 - a0); if (a1 >= v1 - 1e-9) break; run += o.sides[mod(c, o.m)];
  }
  const last = c, link = (i) => o.sides[mod(i - 1, o.m)] + R * (o.beta(i) - o.beta(i - 1));
  // the string starts down at the middle of the post, wherever it first touches wood. That spot leaps by a whole side when a side comes to face us, and the string must not
  const A = path[0], Z = path.at(-1), yRef = -44, kIn = Math.hypot(1, IN), kOut = Math.hypot(1, OUT), r0 = -A.q[0], r1 = run - Z.q[0];
  const zAt = (r) => (r < r0 ? top + ((r0 - r) * IN) / kIn : r > r1 ? floor - ((r - r1) * OUT) / kOut : lerp(top, floor, (r - r0) / (r1 - r0))), P3 = (e) => [e.q[0], e.q[1], zAt(e.run)];
  const coming = (r) => { const d = r / kIn; return [A.q[0] - d, lerp(A.q[1], yRef, clamp(d / 900)), zAt(-r)]; }, going = (r) => { const d = r / kOut; return [Z.q[0] + d, lerp(Z.q[1], yRef, clamp(d / 900)), zAt(run + r)]; };
  // the beads: every one that is in view
  const beads = [], flat = Math.cos(rad(pitch)); let strike = null; const put = (i, r) => {
    const kind = mod(i, o.m), red = kind === 0 ? strong : 0, grow = kind === o.m - 1 ? smooth(o.f * 1.4) : 1, now = i === -Math.floor(b) || (hits && i === -Math.floor(b) - WAY) ? 0.16 * Math.exp(-(b - Math.floor(b)) * 7) : 0, size = lerp(13, 20.5, red) * grow * (1 + now), color = mix(look.ivory, look.string, red);
    let q, a = null, dir = [1, 0];
    if (r < 0) { q = coming(-r); dir = [1, IN * flat]; if (hits && i === -Math.floor(b) - WAY) strike = p(coming(S * (B - Math.floor(b)) - r)); } else if (r > run) { q = going(r - run); dir = [1, OUT * flat]; } else { a = o.beta(i) + by; const C = o.corner(i, by), e = polar(RHO + size * 0.62, a, C); q = [...e, zAt(r)]; const u = p([-Math.sin(a), Math.cos(a), -0.12]), z = p([0, 0, 0]); dir = [u[0] - z[0], u[1] - z[1]]; if (Math.hypot(...dir) < 0.2) dir = [0.2, 0.1]; }
    if (size > 0.5) beads.push({ at: p(q), a, d: w.depth(q), size, color, dir, face: a == null ? 1 : clamp(-Math.sin(a) / 0.45) });
  };
  for (let i = first; i <= last; i++) put(i, where[i]);
  const farIn = view[0] - at[0] - 60, farOut = view[2] - at[0] + 60;
  for (let i = first - 1, r = where[first]; ; i--) { r -= link(i + 1); if (A.q[0] + r / kIn < farIn) break; put(i, r); }
  for (let i = last + 1, r = where[last]; ; i++) { r += link(i); if (Z.q[0] + (r - run) / kOut > farOut) break; put(i, r); }

  // the turntable, then what is behind the post, the post, and what is in front of it
  const [br, bh] = base; if (view[0] < at[0] + 200 && view[2] > at[0] - 200) {
    w.shadow([16, -18, -8], br * 1.5, br * 1.5, 0.7); w.cylinder({ at: [0, 0, 0], r: br, h: bh, n: 96, color: look.rosewood, width: 1.3 });
    w.paint([0, 0, bh], () => { const ring = range(80, (i) => p([...polar(br - 8, (i / 80) * TAU), bh])); g.poly(ring, { stroke: look.brass, thick: 3 }).poly(ring, { stroke: look.edge, width: 0.7 }); g.with({ clip: range(80, (i) => p([...polar(br, (i / 80) * TAU), bh])) }, () => g.shadow(p([12, -14, bh]), 72, 36, 0.8)); }, { layer: 1 }).done();
  }
  const shape = []; for (let i = 0; i < o.m; i++) { const C = o.corner(i, by), a0 = o.eta(i - 1) + by, a1 = o.eta(i) + by, k = Math.max(2, Math.ceil((a1 - a0) / 0.3)); for (let j = 0; j <= k; j++) shape.push(polar(RHO, lerp(a0, a1, j / k), C)); }
  beads.sort((x, y) => y.d - x.d); // the farthest first, everywhere they are painted
  // beads that stand on the outline of the post hide the end of the string that runs into them
  const xs = shape.map((q) => q[0]), x0 = at[0] + Math.min(...xs), x1 = at[0] + Math.max(...xs), y0 = at[1] - 2000, tall = 4000;
  const sides = () => g.with({ clip: [[[x0 - 900, y0], [x0, y0], [x0, y0 + tall], [x0 - 900, y0 + tall]], [[x1, y0], [x1 + 900, y0], [x1 + 900, y0 + tall], [x1, y0 + tall]]] }, () => { for (const e of beads) if (e.a != null && !sees(e.a) && Math.abs(Math.sin(e.a)) < 0.8) bead(g, look, e.at, e.size, e.color, e.dir); });
  const strands = (front) => { const out = []; let cur = []; for (let i = 1; i < path.length; i++) { const mid = (path[i - 1].a + path[i].a) / 2; if (sees(mid) === front) { if (!cur.length) cur.push(p(P3(path[i - 1]))); cur.push(p(P3(path[i]))); } else if (cur.length) { out.push(cur); cur = []; } } if (cur.length) out.push(cur); return out; };
  const lay = (front) => {
    const some = strands(front);
    if (front) g.line(some.map((l) => l.map((q) => add(q, [3, 6]))), { stroke: look.edge, thick: THICK * 1.2, alpha: 0.3, cap: "butt" });
    for (const l of some) g.cord(l, THICK, look.string, { light: 0.5 });
    if (front) sides();
    if (front) { const a = [coming(Math.max(0, A.q[0] - farIn) * kIn), coming(Math.max(0, -r0)), coming(0)].map(p), z = [going(0), going(Math.max(0, r1 - run)), going(Math.max(0, farOut - Z.q[0]) * kOut)].map(p); for (const l of [a, z]) g.cord(l, THICK, look.string, { light: 0.5 }); }
    // a bead that comes around the edge of the post is uncovered little by little
    for (const e of beads.filter((e) => (e.a == null || sees(e.a)) === front || (!front && e.face < 1))) {
      if (!front || e.a == null || e.face >= 1) { if (front && e.a != null) g.circle(add(e.at, [e.size * 0.42, e.size * 0.6]), e.size * 1.02, { fill: look.edge, alpha: 0.28 }); bead(g, look, e.at, e.size, e.color, e.dir); continue; }
      const right = Math.cos(e.a) > 0, open = (e.face + clamp((pitch - 60) / 15)) * e.size * 2.4, x = right ? x1 - open : x0 + open, far = right ? x + 900 : x - 900;
      g.circle(add(e.at, [e.size * 0.42, e.size * 0.6]), e.size * 1.02, { fill: look.edge, alpha: 0.28 * e.face }).with({ clip: [[x, y0], [far, y0], [far, y0 + tall], [x, y0 + tall]] }, () => bead(g, look, e.at, e.size, e.color, e.dir));
    }
  };
  lay(false);
  w.extrude({ at: [0, 0, bh], shape, h: H - bh, smooth: true, color: wood, gloss: 0.15, width: 1.3 });
  // grain down each face, and growth rings on the end
  w.paint([0, 0, 0], () => { const lines = []; for (let i = 0; i < o.m; i++) { const a = o.eta(i) + by; if (!sees(a)) continue; const A0 = polar(RHO, a, o.corner(i, by)), B0 = polar(RHO, a, o.corner(i + 1, by)), wide = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]); for (let j = 0; j < 14; j++) { const u = ((j + 0.5 + (hash(j, i + 4) - 0.5) * 0.8) * 6.5) / wide; if (u > 1) break; const q = [lerp(A0[0], B0[0], u), lerp(A0[1], B0[1], u)]; lines.push([p([...q, bh]), p([...q, H])]); } } g.line(lines, { stroke: shade(wood, -0.4), width: 0.8, alpha: 0.32, cap: "butt" }); }, { layer: 0.5 });
  w.done(); lay(true);
  // the end of the post, over the beads that lean against it, with its growth rings and its numbers
  const u = W(g); u.extrude({ at: [0, 0, H - 0.5], shape, h: 0.5, smooth: true, color: wood, gloss: 0.15, width: 1.3 });
  u.paint([0, 0, H], () => { const cap = shape.map((q) => p([...q, H])); g.with({ clip: cap }, () => { for (let k = 1; k < 9; k++) g.poly(range(40, (i) => p([...polar(k * 11, (i / 40) * TAU + by, polar(14, by + 2)), H])), { stroke: shade(wood, -0.3), width: 0.8, alpha: 0.3 }); }); }, { layer: 0.5 });
  const three = clamp(n - 2); range(o.m, (i) => { const a = o.beta(i) + by, C = o.corner(i, by), q = polar(lerp(-3, -6, three), a, C), along = [-Math.sin(a), Math.cos(a), 0], size = lerp(21, 24, three); u.decal([...q, H], along, [Math.cos(a), Math.sin(a), 0], () => g.type(String(i + 1), [0, 1], size, { fill: i ? look.edge : shade(look.string, -0.08), weight: 600, alpha: i === o.m - 1 ? smooth(o.f * 1.4) : 1 }), { layer: 1 }); });
  u.done();
  if (strike) {
    // the mallet bounces off this bead and is already on its way up for the next one, higher when that one is to be strong
    const k = Math.floor(b), f = b - k, red = (j) => (mod(j, o.m) ? 0 : strong), size = lerp(lerp(13, 20.5, red(k)), lerp(13, 20.5, red(k + 1)), f), go = f < 0.5 ? Math.sin((f / 0.5) * (TAU / 4)) ** 0.8 : 1 - ((f - 0.5) / 0.5) ** 2.6;
    const [vx0, , vx1] = view, away = 1 - smooth(clamp(((strike[0] - vx0) / (vx1 - vx0) - 0.02) / 0.2)); // it slides in along its own shaft when the camera gets there
    const rest = rad(-42), up = rad(lerp(7, 15, red(k + 1))) * go, L = 360, touch = add(strike, polar(size + 20, rest - TAU / 4)), pivot = add(touch, polar(L, rest)); if (away < 1) mallet(g, look, add(pivot, polar(L - away * 600, rest + up), -1), rest + up, L * up);
  }
}
/** A mallet with a head of wound yarn, seen from the side. p: the middle of its head, a: the way its shaft points, lift: how far it is off the string */
function mallet(g, look, p, a, lift) {
  const c = look.cobalt, wood = look.spruce, head = range(40, (i) => [19 * Math.cos((i / 40) * TAU), 22 * Math.sin((i / 40) * TAU)]), sky = polar(11, -TAU * 0.36 - a);
  g.with({ at: add(p, [11 + lift * 0.2, 15 + lift * 0.3]), rot: a }, () => g.poly([head, [[12, -4], [460, -4], [460, 4], [12, 4]]], { fill: look.shadow, alpha: 0.2 }));
  g.with({ at: p, rot: a }, () => {
    g.line([[12, 0], [460, 0]], { stroke: look.edge, thick: 8.6, cap: "butt" }).line([[12, 0], [460, 0]], { stroke: wood, thick: 7.4, cap: "butt" }).line([[12, 2.3], [460, 2.3]], { stroke: shade(wood, -0.28), thick: 2.4, cap: "butt" }).line([[12, -2], [460, -2]], { stroke: shade(wood, 0.5), thick: 1.4, cap: "butt" });
    g.poly(head, { fill: shade(c, -0.55) }).with({ clip: head }, () => {
      // two layers of yarn, the upper one wound across the lower one, then the light on all of it
      const wind = (tilt, gap, n) => range(n, (i) => { const off = i - (n - 1) / 2; return range(13, (j) => { const x = (j / 12 - 0.5) * 50, y = off * gap - off * x * x * 0.0024; return [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)]; }); });
      g.line(wind(1.2, 4, 12), { stroke: c, thick: 3.3 }).line(wind(2.1, 7.6, 6), { stroke: shade(c, -0.55), thick: 4.7 }).line(wind(2.1, 7.6, 6), { stroke: shade(c, 0.14), thick: 3.4 });
      g.poly(head, { fill: g.radial([0, 0], 24, [[0, alpha(shade(c, 0.75), 0.5)], [0.45, alpha(shade(c, 0.4), 0.12)], [0.7, alpha(look.edge, 0.08)], [1, alpha(look.edge, 0.55)]], sky) });
    }).poly(head, { stroke: look.edge, width: 1.3 });
  });
}
