// An arm turns while its point slides out. Slide by the same step and you get a coil of even laps. Grow by the same share and you get a shell.
// Everything lies flat on the table and is seen from straight above. Angles are counted in whole turns, clockwise, from the right.
// The shell: at turn u its outer wall is at out(u) = R * g ^ (u - END). A room is a patch of (u, v), v = 0 on the inner wall and 1 on the outer,
// at radius out(u) * g ^ (v - 1), so every room is the one before it turned by 1 / ROOMS and grown by g ^ (1 / ROOMS).
import { TAU, add, clamp, easeOut, lerp, mod, polar, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R as BALL, ball, trail } from "./parts.mjs";

const R = 192, END = 5, ROOMS = 17, HOME = 0.37, LANE = 38, BOARD = 212, LAST = END - 0.5 / 7, LAID = -0.06, STAND = 0.36, ABOVE = [0.02, 0.08, 0.98, 0.83]; // HOME: how much of a turn the last, open room takes
const out = (s, u) => R * s.g ** (u - END), even = (u) => 40 + LANE * Math.max(0, u - 1);
const way = (s, u) => lerp(even(u), out(s, u), s.mult), spot = (s, u, r) => polar(r, (u + s.rot) * TAU);
/** From the first screen to the second the arm starts slowly, so it swings left only once the words there have gone. */
const swung = (t) => (t > 0.88 && t < 3.1 ? 0.88 + 2.22 * ((t - 0.88) / 2.22) ** 1.5 : t);
/** On a phone the shell stands on end, so that it is taller than it is wide. */
const stood = (s, env) => (env.tall && s.stand ? { ...s, rot: s.rot + STAND * s.stand } : s);
/** A point of the shell. The walls between rooms bulge back toward the middle, which is what bend does. */
const patch = (s, u, v, zoom = 1) => { const b = u - 0.052 * Math.sin(Math.PI * v) + 0.012 * (1 - v); return spot(s, b, out(s, b) * s.g ** (v - 1) * zoom); };
/** The whole outline of a shell built as far as lip. */
const outline = (s, lip, zoom = 1) => [...range(241, (i) => spot(s, lip - 1 + i / 240, out(s, lip - 1 + i / 240) * zoom)), ...range(41, (i) => patch(s, lip, 1 - i / 40, zoom))];
/** The hollow of the room from turn a to turn b: a box with round corners in (u, v), so all rooms are the same shape. */
const hollow = (s, a, b, zoom, open = false, fine = 1) => {
  const m = 0.0042, x0 = a + m, x1 = open ? b : b - m, y0 = 0.045, y1 = 0.955, q = 0.021, w = 0.15, pts = [], ease = (x) => Math.sign(x) * Math.abs(x) ** 0.86, n = Math.ceil((b - a) * 70 * fine), m2 = 8 * fine, m1 = 5 + 2 * fine;
  const corner = (cx, cy, t0) => range(m1, (i) => { const t = t0 + (i / (m1 - 1)) * (Math.PI / 2); pts.push([cx + q * ease(Math.cos(t)), cy + w * ease(Math.sin(t))]); }); // the corners start gently, so no shoulder shows where they leave the wall
  range(n + 1, (i) => pts.push([lerp(x1 - (open ? 0 : q), x0 + q, i / n), y1])); corner(x0 + q, y1 - w, Math.PI / 2);
  range(m2 + 1, (i) => pts.push([x0, lerp(y1 - w, y0 + w, i / m2)])); corner(x0 + q, y0 + w, Math.PI);
  range(n + 1, (i) => pts.push([lerp(x0 + q, x1 - (open ? 0 : q), i / n), y0]));
  if (open) range(33, (i) => pts.push([x1, lerp(y0, y1, i / 32)])); else { corner(x1 - q, y0 + w, -Math.PI / 2); range(m2 + 1, (i) => pts.push([x1, lerp(y0 + w, y1 - w, i / m2)])); corner(x1 - q, y1 - w, 0); }
  return pts.map(([u, v]) => patch(s, u, v, zoom));
};

export default {
  ask: "How does a shell keep its shape as it grows?",
  live: true, still: 0,
  // turns: how far the arm has turned. mult: 0 even steps, 1 the same share each time. grown: how far the body has got. lip: how far the shell is built
  // under: 1 while the shell of the first screen still waits for the board to slide over it. board: 0 once the board has slid away again
  opening: { rot: 0, g: 3, turns: END, mult: 0, board: 1, path: 1, grown: 0, lip: 0, line: 0, dive: 0, lift: 0, stand: 0, under: 0 },
  frame: [-215, -215, 430, 430], tall: [-215, -230, 430, 480],
  title: { at: "bl", set: { rot: LAID, turns: 0, stand: 1, under: 1 }, room: [0.34, 0.09, 1, 0.97], frame: [-134, -168, 348, 288], tallRoom: [0.03, 0.07, 0.97, 0.8], tall: [-92, -114, 246, 312] },
  thumb: 0, strip: [2, 4, 6, 7],
  beats: [
    { say: "An arm turns around a pin, and the red point on it draws a circle. One full turn brings it back to where it began.", at: "l", on: "plaster", set: { turns: 0.88 }, frame: [-54, -62, 124, 124], tallRoom: [0.03, 0.08, 0.97, 0.84], tall: [-56, -75, 120, 150] },
    { say: "Now let the point slide outward as the arm turns. It draws a spiral, and never crosses its own path again.", at: "r", set: { turns: 3.1 }, room: [0, 0, 1, 1], frame: [-130, -172, 560, 350], tallRoom: [0, 0.1, 1, 0.84], tall: [-138, -216, 290, 444] },
    { say: "Slide the point by the same step every turn and the gaps are all alike. The pink balls show one animal as it grows. Soon it no longer fits the gap.", at: "r", set: { grown: LAST - 5 / 7 }, frame: [-216, -234, 436, 456], tallRoom: ABOVE, tall: [-216, -226, 450, 456] },
    { say: "So let the gaps grow too. Every full turn takes the point three times as far from the pin, and the growing animal always fits.", at: "r", set: { mult: 1, grown: LAST, lip: 2.2 }, frame: [-216, -234, 436, 456], tallRoom: ABOVE, tall: [-216, -226, 450, 456] },
    { say: "When a nautilus outgrows its room, it builds a bigger one.", size: "l", at: "r", set: { rot: 0.3, mult: 1, board: 0, path: 0, grown: LAST, lip: END, line: 1 }, room: [0, 0.06, 0.66, 1], frame: [-128, -131, 280, 340], tallRoom: [0.03, 0.07, 0.97, 0.8], tall: [-92, -114, 246, 312] },
    { say: "This is its shell, cut in half. The animal lives in the last room and walls off the ones it leaves. Each is the one before, turned a little and about 7 percent longer and wider. The brass tile, turned and grown, fits them all.", at: "r", set: { rot: 0.47, mult: 1, board: 0, path: 0, grown: LAST, lip: END, line: 1, lift: 1 }, room: [0, 0, 1, 1], frame: [-57, -111, 288, 180], tallRoom: ABOVE, tall: [-92, -104, 222, 270] },
    { say: "The whole recipe is to turn a little, grow 7 percent and repeat. The recipe never changes, so neither does the shape. Zoom in and there it is again.", at: "bc", set: { rot: 0.47, mult: 1, board: 0, path: 0, grown: LAST, lip: END, line: 1, dive: 1, lift: 1 }, frame: [-112, -104, 320, 220], tall: [-110, -190, 220, 400] },
  ],
  play: { say: "Pull the red point around until the shell fills its print. Then pull the inner wall to change how fast it grows. Find a snail, then a clam.", at: "l", set: { rot: LAID, mult: 1, board: 0, path: 0, grown: LAST, lip: END - 0.4, line: 1, dive: 0, lift: 0, stand: 1 }, room: [0.36, 0.115, 1, 0.985], frame: [-156, -178, 350, 326], tallRoom: ABOVE, tall: [-130, -148, 304, 344] },
  handles: [
    { key: "lip", min: END - 1, max: END, label: "How far the shell has grown", value: (s) => `The shell is ${Math.round(100 * s.g ** (s.lip - END))} percent as wide as its print, and the same shape`, from: 8, at: (s, env) => spot(stood(s, env), s.lip, out(s, s.lip)), drag: (p, s, env) => { const a = Math.atan2(p[1], p[0]) / TAU - stood(s, env).rot; return s.lip + mod(a - s.lip + 0.5, 1) - 0.5; } },
    { key: "g", min: 1.7, max: 24, label: "How much it grows in one turn", value: (s) => `Each full turn takes the edge ${s.g < 10 ? Math.round(s.g * 10) / 10 : Math.round(s.g)} times as far from the middle${s.g < 2.2 ? ", coiled tight like a snail" : s.g > 10 ? ", wide open like a clam" : ""}`, from: 8, at: (s, env) => spot(stood(s, env), s.lip, out(s, s.lip - 1)), drag: (p, s) => (R / Math.max(8, Math.hypot(...p))) ** (1 / (END + 1 - s.lip)) },
  ],
  draw(g, s, env) {
    s = stood(s, env);
    const { look, view } = env, far = (q, k = 1) => [q[0] + 12 * k, q[1] + 9 * k];
    if (s.under > 0) this.shell(g, { ...s, rot: LAID + (env.tall ? STAND : 0), lip: END, line: 1 }, env);
    // The board, its pin and its arm are one thing. It slides in from the top of the page over the first shell, and slides off again before the last one
    const home = s.under > 0 ? easeOut((1 - s.under) / 0.64) : 1 - clamp((1 - s.board) / 0.62) ** 2.2, gone = 1 - home;
    const slide = { at: [gone * 90 * home, -gone * (BOARD + 80 - view[1])], rot: gone * 0.7 }, carry = (fn) => (gone ? g.with(slide, fn) : fn());
    const turns = s.under > 0 ? s.turns * smooth((0.6 - s.under) / 0.6) : swung(s.turns), reach = way(s, turns), tip = spot(s, turns, reach);
    if (home > 0) carry(() => {
      const r = Math.max(BOARD, lerp(Math.hypot(view[0], view[3]) + 14, BOARD, clamp((view[3] - view[1] - 170) / 60))); // up close on a wide screen its rim must not cross the words
      g.circle(far([0, 0], 1.2 + 3 * gone), r, { fill: look.shadow, alpha: 0.34 }).circle([0, 0], r, { fill: look.box, stroke: look.edge, width: 1.3 });
      g.circle([0, 0], r * 0.965, { fill: g.linear([-r, -r * 0.7], [r, r * 0.8], [[0, shade(look.plaster, 0.3)], [0.5, look.plaster], [1, shade(look.plaster, -0.08)]]), stroke: look.edge, width: 1.1 });
      g.line(range(40, (i) => [polar(r * 0.965, (i / 40) * TAU), polar(r * (i % 10 ? 0.945 : 0.925), (i / 40) * TAU)]), { stroke: shade(look.plaster, -0.55), width: 1 });
      if (s.mult > 0) { const pts = range(361, (i) => { const u = (i / 360) * END; return spot(s, u, even(u)); }); g.line([pts], { stroke: shade(look.plaster, -0.16), thick: 3 }).line([pts.map((q) => add(q, [0.8, 0.7]))], { stroke: shade(look.plaster, 0.5), thick: 1.4 }); } // the groove the even laps leave behind
    });
    const lip = s.path > 0 && s.lip > 2.2 ? Math.min(END, 2.2 + (s.lip - 2.2) / 0.9) : s.lip;
    const drawn = () => {
      const from = Math.max(0, turns - 6, lip), n = Math.max(2, Math.ceil((turns - from) * 72)), pts = range(n + 1, (i) => { const u = lerp(from, turns, i / n); return spot(s, u, way(s, u)); });
      if (s.grown > 0) for (let k = 27; k >= 0; k--) { // the same body, seven times in every turn. The newest one is on its way and leaves the others behind
        const own = LAST - k / 7, u = Math.min(own, s.grown); if (own - 1 / 7 > s.grown - 1e-6) continue;
        const inner = way(s, u - 1), room = (way(s, u) - inner) / 2, size = out(s, u) * 0.29, c = spot(s, u, inner + room);
        g.circle(add(c, [size * 0.22, size * 0.16]), size, { fill: look.shadow, alpha: 0.34 }); ball(g, look, c, { r: size, color: shade(look.rose, -0.2 * clamp((size - room) / 2)) }); g.circle(c, size, { stroke: look.edge, width: 1.1 });
      }
      if (turns > lip) trail(g, look, pts);
    };
    if (s.path > 0) s.under > 0 ? carry(drawn) : g.with({ alpha: clamp(s.path * 4) }, drawn);
    if (lip > 0.6) this.shell(g, { ...s, lip: lip + 2.4 * smooth((s.dive - 0.3) / 0.7) }, env);
    if (home > 0) carry(() => {
      const L = Math.max(66, Math.min(218, reach + 26)), a = (turns + s.rot) * TAU, W = 10, at = (x, y) => { const p = polar(x, a), q = polar(y, a + Math.PI / 2); return add(p, q); };
      const cap = (x, r, t0) => range(13, (i) => { const t = t0 + (i / 12) * Math.PI; return at(x + r * Math.cos(t), r * Math.sin(t)); }), bar = [...cap(L, W, -Math.PI / 2), ...cap(-1.6 * W, W, Math.PI / 2)], slot = [...cap(Math.max(L - 6, 17.1), W * 0.3, -Math.PI / 2), ...cap(17, W * 0.3, Math.PI / 2)].reverse();
      g.poly([bar.map((q) => far(q, 0.5 + gone)), slot.map((q) => far(q, 0.5 + gone))], { fill: look.shadow, alpha: 0.36, rule: "evenodd" }).poly([bar, slot], { fill: look.box, rule: "evenodd" });
      if (s.mult > 0) { const k = (R / 3) * s.mult; g.with({ clip: [bar, slot], rule: "evenodd" }, () => [0, 2].forEach((i) => g.poly([at(i * k, -W), at((i + 1) * k, -W), at((i + 1) * k, W), at(i * k, W)], { fill: look.indigo }))); } // three equal lengths, marked off from the pin
      g.poly([bar, slot], { stroke: look.edge, width: 1.2 });
      g.line([[at(-1.6 * W, -W * 0.72), at(L, -W * 0.72)]], { stroke: shade(look.box, 0.6), width: 1.2, alpha: 0.8 });
      // brass studs where the arm crosses each lap
      if (turns > 1.5) for (let k = 1; k < 5; k++) { const u = turns - k; if (u < 0.6) break; const q = way(s, u), c = spot(s, turns, q), r = Math.min(4.6, q * 0.5); if (r < 1 || q > L - 8) continue; ball(g, look, c, { r, color: look.brass }); g.circle(c, r, { stroke: look.edge, width: 1 }); }
      const e = 0.75 * W; g.circle([1.6, 1.2], e, { fill: look.shadow, alpha: 0.4 }); ball(g, look, [0, 0], { r: e, color: look.brass }); g.circle([0, 0], e, { stroke: look.edge, width: 1.1 });
      g.circle(add(tip, [2.6, 2]), BALL, { fill: look.shadow, alpha: 0.4 }); ball(g, look, tip);
    });
  },
  shell(g, s, env) {
    const { look, view } = env, zoom = s.dive > 0 ? s.g ** (mod((env.t ?? 0) * 0.06, 1) * s.dive) : 1, lip = s.lip, reach = Math.max(...[[0, 1], [2, 1], [0, 3], [2, 3]].map(([i, j]) => Math.hypot(view[i], view[j])));
    const edge = (u, k = 1) => spot(s, u, out(s, u) * zoom * k), body = outline(s, lip, zoom), h = out(s, lip) * zoom;
    if (!s.path && lip < END - 0.002) { // the print the grown shell leaves in the table, to hold the smaller one against
      const full = outline(s, END), box = [[-400, -400], [400, -400], [400, 400], [-400, 400]];
      g.poly(full, { fill: mix(look.ground, look.shadow, 0.15) }).with({ clip: full }, () => g.poly([box, full.map((q) => add(q, [5, 4]))], { fill: look.shadow, alpha: 0.36, rule: "evenodd" })).poly(full, { stroke: look.edge, width: 1, alpha: 0.5 });
    }
    const top = END + Math.log((reach * 1.05) / R / zoom) / Math.log(s.g) + 1.1, tint = (n) => { const k = mod(n, ROOMS) / ROOMS, c = [look.rose, look.box, look.pine, look.indigo, look.rose], i = Math.floor(k * 4); return mix(c[i], c[i + 1], k * 4 - i); };
    if (h < reach * 4) g.poly(body.map((q) => add(q, [h * 0.07, h * 0.052])), { fill: look.shadow, alpha: 0.36 });
    g.poly(body, { fill: look.plaster, stroke: look.edge, width: 1.4 });
    // the thin tube that runs through every wall of a nautilus, near the middle
    const tube = (a, b, n) => { const w = 0.0115 / Math.log(s.g); return [...range(n + 1, (i) => patch(s, lerp(a, b, i / n), 0.5 + w, zoom)), ...range(n + 1, (i) => patch(s, lerp(b, a, i / n), 0.5 - w, zoom))]; };
    // rooms, from the last one back until they are too small to see
    const walls = (lip - HOME) * ROOMS, last = Math.floor(walls), shut = smooth(clamp((walls - last) / 0.6)), room = (pts, r, color, o = {}) => {
      const d = [r * 0.05, r * 0.036], x = pts.map((q) => q[0]), y = pts.map((q) => q[1]), a = [Math.min(...x), Math.min(...y)], b = [Math.max(...x), Math.max(...y)];
      if (b[0] < view[0] || a[0] > view[2] || b[1] < view[1] || a[1] > view[3]) return;
      if (r < 5 * g.px) return void g.poly(pts, { fill: color });
      g.poly(pts, { fill: g.linear(a, b, [[0, shade(color, -0.2)], [0.55, color], [1, shade(color, 0.28)]]) });
      g.with({ clip: pts }, () => { g.poly([[[a[0] - r, a[1] - r], [b[0] + r, a[1] - r], [b[0] + r, b[1] + r], [a[0] - r, b[1] + r]], pts.map((q) => add(q, d))], { fill: shade(color, -0.62), alpha: 0.5, rule: "evenodd" }); if (o.tube) g.poly(o.tube.map((q) => add(q, d, 0.8)), { fill: shade(color, -0.62), alpha: 0.45 }).poly(o.tube, { fill: mix(color, look.plaster, 0.62), stroke: look.edge, width: 0.7 }); });
      g.poly(pts, { stroke: look.edge, width: o.width ?? 1.1 });
    };
    // the newest wall does not appear at once: it firms up while the edge grows on.
    const open = (k, fill) => { const pts = hollow(s, k / ROOMS, lip, zoom, true, 3); return fill ? g.poly(pts, { fill }) : room(pts, out(s, lip) * zoom * 0.6, mix(look.rose, look.plaster, 0.35)); };
    if ((last - 1) / ROOMS < top) { if (shut < 1) open(last - 1); g.with({ alpha: shut }, () => { if (shut < 1) open(last - 1, look.plaster); open(last); }); }
    for (let n = Math.min(last - 1, Math.ceil(top * ROOMS)); n > last - 400; n--) { const r = out(s, n / ROOMS) * zoom; if (r < 1.2 * g.px) break; g.with({ alpha: n === last - 1 ? shut : 1 }, () => room(hollow(s, n / ROOMS, (n + 1) / ROOMS, zoom, false, r > 200 * g.px ? 4 : r > 60 * g.px ? 2 : 1), r * 0.42, tint(n), { tube: r > 26 * g.px && tube((n - 0.3) / ROOMS, (n + 1.3) / ROOMS, Math.ceil(0.5 * Math.sqrt(r / g.px))) })); }
    // the edge the shell has grown along, and the point that drew it
    if (s.line > 0) {
      const pts = [], k = 0.022 * s.line; for (let u = Math.min(lip, top), r = 1e9; r > 0.8; u -= Math.min(0.02, 0.2 / Math.sqrt(r))) { pts.push(u); r = (out(s, u) * zoom) / g.px; } // the bigger a lap is on the screen, the finer its steps
      g.poly([...pts.map((u) => edge(u, 1 + k * 0.5)), ...pts.reverse().map((u) => edge(u, 1 - k))], { fill: look.point, stroke: shade(look.point, -0.62), width: 0.9 });
      if (lip < top) { const c = edge(lip), r = Math.min(BALL, h * 0.06) * clamp(s.line * 3); g.circle(add(c, [2.6, 2]), r, { fill: look.shadow, alpha: 0.4 }); ball(g, look, c, { r }); }
    }
    if (s.lift > 0.01) {
      const step = (env.t ?? 0) * 0.8 + 3, k = Math.floor(step) + smooth(clamp((step % 1) * 1.8 - 0.8)), hop = Math.sin(Math.PI * (k % 1)); // it waits in a room, then hops to the next
      const deep = clamp((s.dive - 0.3) / 0.7), glide = 0.7 + 20 * deep * (1 - deep), front = 6.5 - 0.9 * clamp(s.lift / 0.06) - 1.4 * clamp((s.lift - 0.06) / 0.74) - 4.1 * clamp((s.lift - 0.7) / 0.3); // on its way in it leaves a smaller tile behind on every lap
      for (let m = mod(k, ROOMS) + ROOMS * 9, led = false; m > 0 && !led; m -= ROOMS) {
        const leap = 1 - clamp((walls - m - 1) / glide); if (leap >= 1) continue; // past the last closed room it flies on along the same spiral, off the page. While the shell grows it flies in the same way
        const u = Math.max((m + 26 * leap * leap) / ROOMS, front), r = out(s, u) * zoom; led = u === front; if (r > reach * 4) continue; if (r < 8 * g.px) break;
        const pts = hollow(s, u, u + 1 / ROOMS, zoom, false, 3), up = r * (0.03 + 0.05 * Math.max(hop, clamp((front - m / ROOMS) * 3)));
        const top = pts.map((q) => add(q, [-up * 0.6, -up])), low = pts.map((q) => add(q, [-up * 0.6 + r * 0.012, -up + r * 0.02])), y = top.map((q) => q[1]);
        g.poly(pts.map((q) => add(q, [up, up * 0.8])), { fill: mix(look.edge, look.shadow, 0.5), alpha: 0.42 }).poly(low, { fill: shade(look.brass, -0.4), stroke: look.edge, width: 1.2 });
        g.poly(top, { fill: g.linear([0, Math.min(...y)], [0, Math.max(...y)], [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.12)]]), stroke: look.edge, width: 1.2 });
      }
    }
  },
  notes: {
    answer: "A shell keeps its shape by growing the same way all the time. Each new part is the last one, turned a little and made bigger by the same share, about 7 percent for each room of a nautilus. The shell gets longer only at its open edge, and nothing built earlier has to change.",
    meet: [
      ["Rams' horns", "A horn grows from its root. The outer side grows faster than the inner side, so the horn curls as it gets longer."],
      ["Records", "A record has one long groove on each side. It is a nearly even spiral that runs from the rim to the label."],
      ["Galaxies", "The arms of many spiral galaxies are roughly this shape. In most of them, the arms coil a little tighter toward the edge."],
      ["Clams", "Each half of a clam is the same kind of spiral. It widens so fast that it hardly coils at all."],
    ],
    number: ["3×", "About how much farther from the middle a nautilus shell gets with each full turn."],
    wrong: ["The nautilus follows the golden ratio.", "A golden spiral gets nearly seven times wider with each turn. A nautilus gets about three times wider."],
    about: { name: "Spiral", wiki: "https://en.wikipedia.org/wiki/Spiral" }, see: ["plants/phyllotaxis", "watches/mainspring", "weather/hurricane"],
  },
};
