import { P, TAU, clamp, cubic, hash, lerp, phase, polar, range, smooth, spread, wobble } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cells, jar, keeper, shelf, spoon, whisk } from "./parts.mjs";

// The jar: its inside, and the drops of oil in it. Every drop has a home, so the shaken jar and the finished sauce are the same crowd.
const WALL = 131, FLOOR = -9, TOP = 300, SIDE = [[107, -400], [107, -366], ...cubic([107, -366], [111, -338], [WALL, -338], [WALL, -292], 10), ...cubic([WALL, -34], [WALL, -14], [124, FLOOR], [104, FLOOR], 8)];
const halfAt = (y) => { const i = SIDE.findIndex((p) => p[1] >= y); if (i <= 0) return SIDE[0][0]; const [a, b] = [SIDE[i - 1], SIDE[i]]; return lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1] || 1)); };
const inside = (top) => { const right = [[halfAt(top), top], ...SIDE.filter((p) => p[1] > top)]; return [...right, ...[...right].reverse().map(([x, y]) => [-x, y])]; };
const SIZE = 0.92, M = 72; // a keeper's head, and how many directions each drop's room is measured in
const ALL = cells([-WALL, -396, WALL, FLOOR + 6], { gap: 23.8, wall: 3.5, uneven: 0.45, seed: 4 }), COAT = 1.8;
const HOMES = ALL.filter((c) => Math.abs(c.at[0]) < WALL + 4 && c.at[1] < FLOOR - 3).map((c, id) => {
  const around = c.shape.map((p) => [Math.atan2(p[1] - c.at[1], p[0] - c.at[0]), Math.hypot(p[0] - c.at[0], p[1] - c.at[1])]).sort((a, b) => a[0] - b[0]);
  const reach = range(M, (i) => { const a = -Math.PI + (i / M) * TAU, j = around.findIndex((q) => q[0] >= a), hi = around[j < 0 ? 0 : j], lo = around.at(j < 0 ? -1 : j - 1), A = ((hi[0] - lo[0]) % TAU + TAU) % TAU, B = ((a - lo[0]) % TAU + TAU) % TAU; return lerp(lo[1], hi[1], A ? B / A : 0); });
  // flat: how far the drop gets when the crowd presses it. A flat wall halfway to every neighbor, less the two coats.
  const by = ALL.map((q) => [Math.atan2(q.at[1] - c.at[1], q.at[0] - c.at[0]), Math.hypot(q.at[0] - c.at[0], q.at[1] - c.at[1])]).filter((q) => q[1] > 0.1 && q[1] < 60);
  const flat = range(M, (i) => { const a = -Math.PI + (i / M) * TAU; return Math.min(19, by.reduce((sum, [b, d]) => sum + Math.max(0, Math.cos(a - b) / (d / 2 - COAT)) ** 15, 1e-22) ** (-1 / 15)); });
  return { id, at: c.at, reach, flat, near: Math.min(...reach) };
});
// A slice through the sauce shows as much oil by area as there is by volume. SWELL finds how big the drops must be for that, pressed flat where they meet. The coats take the rest.
const covers = (q) => HOMES.reduce((a, c) => a + c.reach.reduce((b, d) => b + Math.min(q * c.near, d) ** 2, 0) / M, 0) / HOMES.reduce((a, c) => a + c.near ** 2, 0), FULL = 0.985 * covers(9), aim = (oil) => (oil < 0.5 ? (0.88 * oil) / 0.5 : lerp(0.88, FULL, Math.min(1, (oil - 0.5) / 0.28)));
const SWELL = range(61, (i) => { let lo = 0.3, hi = 3; for (let n = 0; n < 24; n++) { const q = (lo + hi) / 2; if (covers(q) < aim(lerp(0.25, 0.85, i / 60))) lo = q; else hi = q; } return Math.min(lo, 1.8); });
const radius = (c, oil) => { const u = clamp((oil - 0.25) / 0.6) * 60, i = Math.min(59, Math.floor(u)); return c.near * lerp(SWELL[i], SWELL[i + 1], u - i); };
const crush = (oil) => phase(oil, 0.52, 0.74), bulk = (c, oil) => lerp(radius(c, oil), c.near * 1.9, crush(oil)); // crowded drops give up their round shape
const show = (c, level) => smooth(clamp((c.at[1] + level) / 8));

// What happens after the shaking stops. Big drops rise faster, drops that meet join, and their area adds up. Oil that reaches the top stays there.
let kept;
function settle() {
  if (kept) return kept;
  let L = 0; const frames = [], touch = new Map(), all = HOMES.filter((c) => c.at[1] > -TOP).map((c) => ({ id: c.id, x: c.at[0], y: c.at[1], r: radius(c, 0.5) * show(c, TOP), R: radius(c, 0.5) * show(c, TOP), off: [0, 0], kids: [], wait: 0, into: 0 }));
  for (let f = 0; f < 320; f++) {
    frames.push({ L, all: new Map(all.flatMap((d) => [[d.id, [d.x + d.off[0], d.y + d.off[1], d.r, -1, d.into]], ...d.kids.map((k) => [k.id, [d.x + k.x, d.y + k.y, k.r, d.id, 0]])])) });
    for (let sub = 0; sub < 2; sub++) {
      const stir = 0.9 * Math.exp(-f / 30), yL = -TOP + L;
      for (const d of all) {
        d.y -= 0.36 * (d.R / 11) ** 1.2 * (1 + Math.max(0, f - 200) / 24); d.x += stir * Math.sin(d.y * 0.024 + 1) * Math.cos(d.x * 0.021) + 0.05 * Math.sin(f * 0.05 + d.id); d.y += 0.6 * stir * Math.sin(d.x * 0.024 + 2);
        d.off = d.off.map((v) => v * 0.955); d.kids = d.kids.filter((k) => { k.x *= 0.955; k.y *= 0.955; return Math.hypot(k.x - d.off[0], k.y - d.off[1]) + k.r > d.r * 0.995; });
        d.r += (Math.sqrt(Math.max(1, d.R ** 2 - d.kids.reduce((a, k) => a + (k.r * clamp(Math.hypot(k.x, k.y) / d.R)) ** 2, 0))) - d.r) * 0.12;
        const m = WALL - d.R - 1; if (Math.abs(d.x) > m) d.x += (Math.sign(d.x) * m - d.x) * 0.09; if (d.y > FLOOR - d.R - 1) d.y += (FLOOR - d.R - 1 - d.y) * 0.09;
        if (d.into) { d.y -= 0.35; const q = clamp((yL - d.y + d.r) / (2 * d.r)); if (q > d.into) { L += (Math.PI * d.R ** 2 * (q - d.into)) / (2 * WALL); d.into = q; } } // the top layer thickens by the oil that has gone in
        else if (d.y - d.R < yL + 0.5) { if (++d.wait > 14 && !d.kids.length) d.into = 0.001; else d.y = Math.max(d.y, lerp(d.y, yL + d.R, 0.12)); }
      }
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, D = a.R + b.R + 0.4; if (Math.abs(dx) > D || Math.abs(dy) > D || a.into || b.into) continue;
        const d = Math.hypot(dx, dy) || 1; if (d > D) continue;
        const key = a.id * 1000 + b.id, n = (touch.get(key) ?? 0) + 1; touch.set(key, n);
        if (n < 6 + 26 * hash(key, 3) || a.kids.length + b.kids.length > 1) { const k = ((D - d) / d) * 0.1, w = b.R ** 2 / (a.R ** 2 + b.R ** 2); a.x -= dx * k * w; a.y -= dy * k * w; b.x += dx * k * (1 - w); b.y += dy * k * (1 - w); continue; }
        const [big, small] = a.R >= b.R ? [a, b] : [b, a], A = big.R ** 2, B = small.R ** 2, x = (big.x * A + small.x * B) / (A + B), y = (big.y * A + small.y * B) / (A + B), px = big.x - x, py = big.y - y, sx = small.x - x, sy = small.y - y;
        big.kids = [...big.kids.map((k) => ({ ...k, x: k.x + px, y: k.y + py })), { id: small.id, r: small.r, x: sx + small.off[0], y: sy + small.off[1] }, ...small.kids.map((k) => ({ ...k, x: k.x + sx, y: k.y + sy }))];
        big.off = [big.off[0] + px, big.off[1] + py]; Object.assign(big, { x, y, R: Math.sqrt(A + B) }); all.splice(all.indexOf(small), 1); j = i; if (small === a) { i--; break; }
      }
      for (let i = all.length - 1; i >= 0; i--) if (all[i].into >= 1) all.splice(i, 1);
    }
  }
  return (kept = frames);
}

// Two drops in the act of joining: the neck between them, curved to meet both.
const sweep = (c, r, a, b, n = 12) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return range(n + 1, (i) => polar(r, a + (d * i) / n, c)); };
const turnsRight = (p) => (p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0) > 0 ? p : [...p].reverse());
function neck([x1, y1, r1], [x2, y2, r2]) {
  const d = Math.hypot(x2 - x1, y2 - y1), s = Math.min(r1, r2); if (d >= r1 + r2 || d <= Math.abs(r1 - r2) + 0.02 * s) return null;
  const f = s * lerp(0.04, 1.1, clamp((r1 + r2 - d) / (2 * s)) ** 0.7), a = r1 + f, along = (a * a - (r2 + f) ** 2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - along * along)), u = [(x2 - x1) / d, (y2 - y1) / d];
  const arc = (e) => { const c = [x1 + u[0] * along - u[1] * h * e, y1 + u[1] * along + u[0] * h * e]; return sweep(c, f, Math.atan2(y1 - c[1], x1 - c[0]), Math.atan2(y2 - c[1], x2 - c[0])); };
  return turnsRight([...arc(1), ...arc(-1).reverse()]);
}
function toLayer([x, y, r], yL) {
  const deep = (r - (y - yL)) / r; if (deep <= 0 || y < yL - r * 0.6) return null;
  const f = r * lerp(0.04, 0.6, clamp(deep)), up = yL + f - y, h = Math.sqrt(Math.max(0, (r + f) ** 2 - up * up)), side = (e) => { const c = [x + e * h, yL + f]; return sweep(c, f, -Math.PI / 2, Math.atan2(y - c[1], x - c[0])); };
  return turnsRight([...side(1), ...side(-1).reverse()]);
}
const gloss = (g, look, c, r, a = 1) => a > 0.02 && g.line(range(13, (i) => polar(r * 0.7, -2.15 + lerp(-0.42, 0.42, i / 12), c)), { stroke: look.white, thick: r * 0.09, alpha: 0.9 * a });
const oily = (g, look, c, r) => g.radial(c, r, [[0, shade(look.butter, 0.55)], [0.35, shade(look.butter, 0.18)], [0.75, look.butter], [1, shade(look.butter, -0.24)]], [c[0] - r * 0.23, c[1] - r * 0.35]);

// A drop in the sauce: round while it has room, pressed flat where its neighbors are. n: points around it.
function pressed(c, oil, k, n) {
  const R = bulk(c, oil) * k, w = crush(oil), far = (j) => lerp(c.reach[j % M], c.flat[j % M], w); return range(n, (i) => { const u = (i / n) * M, j = Math.floor(u), d = lerp(far(j), far(j + 1), u - j) * Math.max(k, 0.01); return polar((R ** -22 + d ** -22) ** (-1 / 22), -Math.PI + (i / n) * TAU, c.at); });
}
function coated(g, look, c, oil, k, coat, t) {
  const R = lerp(radius(c, oil), c.near * 1.25, crush(oil)) * k, big = R / g.px, path = pressed(c, oil, k, big > 60 ? 108 : 44), close = SIZE / g.px, ends = [...path, path[0]], sums = [0]; for (let i = 1; i < ends.length; i++) sums.push(sums[i - 1] + Math.hypot(ends[i][0] - ends[i - 1][0], ends[i][1] - ends[i - 1][1]));
  const n = Math.round((c.near * TAU) / (SIZE * 2.06)), step = sums.at(-1) / n, spots = [];
  if (close < 7) { if (coat > 0) { const ring = { dash: [SIZE * 0.001, step - SIZE * 0.001], alpha: coat }; g.poly(path, { stroke: look.edge, thick: SIZE * 2 + 1.1 * g.px, ...ring }).poly(path, { stroke: look.white, thick: SIZE * 2 - 1.1 * g.px, ...ring }); } }
  else for (let i = 0, j = 1; i < n; i++) { // every keeper swims in from the yolk and takes its place
    const s = i * step + SIZE * 0.05 * Math.sin(t * 1.7 + i * 2.1); while (j < ends.length - 1 && sums[j] < s) j++;
    const p = P(ends[j - 1], ends[j], clamp((s - sums[j - 1]) / (sums[j] - sums[j - 1] || 1))), out = Math.atan2(ends[j][1] - ends[j - 1][1], ends[j][0] - ends[j - 1][0]), h = hash(i + c.id * 41, 5), u = phase(coat, h * 0.55, h * 0.55 + 0.45), far = (1 - u) * (9 + 12 * hash(i, c.id));
    spots.push({ at: [p[0] + far * Math.sin(out) + far * 0.6 * spread(i, c.id + 9), p[1] - far * Math.cos(out) + far * 0.6 * spread(i, c.id + 7)], rot: out + (1 - u) * 3 * spread(i, 8) + 0.1 * Math.sin(t * 2.3 + i), size: SIZE, t: t + i });
  }
  for (const q of spots) keeper(g, look, { ...q, part: "head" });
  g.poly(path, { fill: oily(g, look, c.at, R * lerp(1.12, 1.34, crush(oil))), stroke: shade(look.butter, -0.5), width: 1.1 });
  const seen = phase(close, 7, 11); if (seen > 0 && spots.length) { // the tails, two to a head
    const z = SIZE / 8, tails = spots.flatMap((q) => { const co = Math.cos(q.rot), si = Math.sin(q.rot); return [-1, 1].map((e) => range(close > 15 ? 19 : 10, (j) => { const a = j * (close > 15 ? 0.61 : 1.22), x = (e * 3.2 + 1.7 * Math.sin(a * 1.05 + q.t * 2 + e)) * z, y = (1.2 + a * 2.6) * z; return [q.at[0] + x * co - y * si, q.at[1] + x * si + y * co]; })); });
    g.line(tails, { stroke: look.edge, thick: 2.3 * z + 2.2 * g.px, alpha: phase(close, 12, 24) * seen }).line(tails, { stroke: look.copper, thick: 2.3 * z, alpha: seen });
  }
  gloss(g, look, c.at, R * lerp(0.86, 0.7, seen));
}

// The drop we go up to, and the neighbor it nearly touches.
const HERO = HOMES.filter((c) => Math.abs(c.at[0]) < 62 && Math.abs(c.at[1] + 160) < 62).reduce((a, c) => (c.near > a.near ? c : a)), [hx, hy] = [HERO.at[0] + radius(HERO, 0.5), HERO.at[1]];
const MATE = HOMES.filter((c) => c !== HERO).map((c) => ({ c, gap: Math.hypot(c.at[0] - HERO.at[0], c.at[1] - HERO.at[1]) - c.near - HERO.near })).sort((a, b) => a.gap - b.gap)[0].c, [mx, my] = [(HERO.at[0] + MATE.at[0]) / 2, (HERO.at[1] + MATE.at[1]) / 2];
const JARFRAME = { frame: [-160, -452, 320, 486], tall: [-160, -452, 320, 486] }, MIXED = { rest: 1, lid: 0, yolk: 1, mix: 1 };

export default {
  ask: "Why does mayonnaise stay mixed when oil and water always split?",
  live: true, still: 0.4,
  opening: { rest: 0, lid: 1, yolk: 0, mix: 0, oil: 0.5, pour: 0, spoon: 0 },
  frame: JARFRAME.frame, tall: JARFRAME.tall,
  title: { set: { rest: 0.243 }, frame: [-190, -462, 380, 500], tall: [-165, -450, 330, 480], room: [0.44, 0.03, 0.99, 0.99] },
  beats: [
    { say: "Shake oil and water in a jar, and the oil breaks into drops.", at: "l" },
    { say: "Water holds on to water and leaves oil out. One big drop touches less water than the two it was made of, so drops that meet join.", at: "br", flood: "water", set: { rest: 0.152 }, frame: [-94, -134, 70, 46], tall: [-98, -140, 52, 72] },
    { say: "Bigger drops float up faster. In a few minutes almost all the oil is back on top.", at: "l", set: { rest: 1 }, ...JARFRAME },
    { say: "Now drop in an egg yolk and whisk.", size: "l", at: "r", set: { rest: 1, lid: 0, yolk: 1 } },
    { say: "Yolk is full of molecules with two ends. The round head holds on to water. The two tails hold on to oil. They settle where oil and water meet.", at: "l", flood: "yolk", on: "butter", set: MIXED, room: [0, 0, 1, 1], frame: [HERO.at[0] - 4.25, hy - 7.3, 23.4, 14.6], tall: [hx - 6, hy - 7.5, 11, 15] },
    { say: "Soon every drop wears a coat. When two drops bump, coat meets coat. The oil inside never touches, so they stay two.", at: "bl", flood: "yolk", set: { ...MIXED, oil: 0.66 }, frame: [mx - 24, my - 15, 48, 28], tall: [mx - 15, my - 19, 30, 38] },
    { say: "Whisk in more oil and the drops crowd in. At three parts oil to one part water, they press each other flat.", at: "br", flood: "yolk", set: { ...MIXED, oil: 0.75 }, frame: [-46, -190, 92, 54], tall: [-32, -210, 64, 88] },
    { say: "No drop can join its neighbor, and none can slip past it. The sauce stays mixed, and it is stiff enough to hold up a spoon.", at: "l", set: { ...MIXED, oil: 0.75, pour: 1, spoon: 1 }, frame: [-170, -520, 340, 552], tall: [-170, -520, 340, 552] },
  ],
  play: { say: "Pull the surface up to add oil. Make the spoon stand, and stop before the sauce breaks.", at: "r", set: { ...MIXED, oil: 0.52, pour: 1, spoon: 1 } },
  handles: [{ key: "oil", min: 0.3, max: 0.83, label: "Share of oil in the jar", from: 9, value: (s) => `${Math.round(s.oil * 100)} percent oil. ${s.oil > 0.79 ? "The sauce has split, and the oil is on top" : s.oil > 0.69 ? "The drops are packed tight and the spoon stands" : s.oil > 0.61 ? "The drops touch and the spoon starts to rise" : "The drops slide past each other and the spoon leans on the rim"}`, at: (s) => [halfAt(-levelOf(s)) * 0.62, -levelOf(s)] }],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, level = levelOf(s), rest = s.rest * (1 - phase(s.mix, 0, 0.5)), spreadOut = phase(s.mix, 0.06, 0.52), coat = phase(s.mix, 0.5, 0.98), sauce = s.mix > 0.5, broke = s.pour * phase(s.oil, 0.775, 0.83), v = env.view;
    const all = settle(), at = clamp(rest) * (all.length - 1), i = Math.min(all.length - 2, Math.floor(at)), k = at - i, A = all[i], B = all[i + 1], L = sauce ? broke * 0.97 * s.oil * level : lerp(A.L, B.L, k), yL = -level + L, body = inside(-level), half = halfAt(-level);
    shelf(g, look, { x0: -215, x1: 215, y: 0, part: "shadow" }); jar(g, look, { part: "shadow", level: 0 });
    shelf(g, look, { x0: -215, x1: 215, y: 0, shadow: null }); jar(g, look, { part: "back", level: 0 });
    // what stands in the jar
    const stand = phase(s.oil, 0.6, 0.71) * (1 - broke);
    const wet = mix(look.water, look.yolk, spreadOut), film = mix(wet, look.butter, clamp(L / 5));
    g.ellipse([0, -level], half, half * 0.1, { fill: mix(film, look.white, 0.4), stroke: shade(film, -0.35), width: 1 });
    if (s.spoon > 0) spoon(g, look, { at: [lerp(-78, -6, stand), lerp(-22, -52, stand) - (1 - s.spoon) * 620], rot: lerp(0.43, 0.03, stand), s: 0.92 });
    g.poly(body, { fill: g.linear([0, -level], [0, 0], [[0, shade(look.water, 0.16)], [1, shade(look.water, -0.16)]]) });
    // the yolk falls in, then spreads through the water
    if (s.yolk > 0) {
      const r = lerp(60, 430, spreadOut), fall = 1 - s.yolk, c = [lerp(4, 0, spreadOut), -FLOOR * -1 - 55 - 800 * fall * fall], still = 1 - clamp(spreadOut * 6);
      const blob = range(96, (j) => { const a = (j / 96) * TAU; return [c[0] + Math.cos(a) * r * (1 + 0.05 * still) * (1 + spreadOut * 0.5 * wobble(j < 48 ? j * 0.12 : (96 - j) * 0.12, 6)), c[1] + Math.sin(a) * r * lerp(1, 0.92, still * (1 - fall)) * (1 + spreadOut * 0.4 * wobble(j < 48 ? j * 0.13 : (96 - j) * 0.13, 9))]; });
      const paint = () => { g.poly(blob, { fill: still > 0 ? g.radial(c, r, [[0, mix(look.yolk, shade(look.yolk, 0.5), still)], [0.5, mix(look.yolk, shade(look.yolk, 0.12), still)], [1, mix(look.yolk, shade(look.yolk, -0.26), still)]], [c[0] - 16, c[1] - 22]) : look.yolk, stroke: shade(look.yolk, -0.5), width: 1.2 }); if (still > 0) g.poly(range(20, (j) => polar(j < 10 ? 45 : 33, -2.45 + (0.62 * (j < 10 ? j : 19 - j)) / 9, c)), { fill: look.white, alpha: 0.85 * still }); };
      if (fall > 0.02) paint(); else g.with({ clip: body }, paint);
    }
    const stir = phase(s.mix, 0, 0.2) * (1 - phase(s.mix, 0.42, 0.66)); if (stir > 0) whisk(g, look, { at: [16 * Math.sin(s.mix * 60), lerp(-760, -24, stir)], rot: 0.05, spin: s.mix * 40, s: 1 });
    g.with({ clip: body }, () => {
      if (!sauce) {
        const seen = [...A.all].map(([id, p]) => { const q = B.all.get(id) ?? p; return [id, [...range(3, (n) => lerp(p[n], q[n], k)), p[3], q[4]]]; }), by = new Map(seen), group = new Map(); for (const [id, d] of seen) { const h = d[3] < 0 || !by.has(d[3]) ? id : d[3]; group.set(h, [...(group.get(h) ?? []), d]); }
        const lots = [...group].map(([id, ds]) => { const b = by.get(id), n = Math.max(...ds.map((d) => d[2])) / g.px > 90 ? 120 : 56, links = ds.filter((d) => d !== b).map((d) => neck(b, d)), hang = ds.map((d) => toLayer(d, yL)); const paths = [...ds.map((d) => range(n, (j) => polar(d[2], (j / n) * TAU, d))), ...links, ...hang].filter(Boolean), R = Math.max(...ds.map((d) => Math.hypot(d[0] - b[0], d[1] - b[1]) + d[2])); return { ds, b, paths, R }; });
        const top = [[-WALL - 9, -level - 20], [WALL + 9, -level - 20], [WALL + 9, yL], [-WALL - 9, yL]], pen = { stroke: shade(look.butter, -0.5), width: 2.4 };
        for (const l of lots) g.poly(l.paths, pen); if (L > 0.3) g.line([[-WALL, yL], [WALL, yL]], pen);
        for (const l of lots) g.poly(l.paths, { fill: oily(g, look, l.b, l.R) });
        if (L > 0.3) g.poly(top, { fill: layer(g, look, level, yL) });
        for (const l of lots) for (const d of l.ds) gloss(g, look, d, d[2], (d === l.b ? 1 : clamp((Math.hypot(d[0] - l.b[0], d[1] - l.b[1]) + d[2] - l.b[2]) / d[2] - 0.7) * 2) * clamp((d[1] - yL) / d[2]));
      } else {
        for (const c of HOMES) { const K = show(c, level); if (K < 0.02 || c.at[1] + c.near * 1.4 < yL || c.at[0] + 16 < v[0] || c.at[0] - 16 > v[2] || c.at[1] + 16 < v[1] || c.at[1] - 16 > v[3]) continue; coated(g, look, c, s.oil, K, coat, t); }
        if (broke > 0) { const low = range(41, (j) => [lerp(-WALL - 4, WALL + 4, j / 40), yL + 5 * broke * Math.sin(j * 0.55 + 1) * Math.sin(j * 0.21)]); g.poly([[-WALL - 4, -level - 9], [WALL + 4, -level - 9], ...[...low].reverse()], { fill: layer(g, look, level, yL), alpha: clamp(broke * 8) }).line(low, { stroke: shade(look.butter, -0.5), width: 1.3, alpha: clamp(broke * 8) }); }
      }
      g.line([[-half, -level], [half, -level]], { stroke: look.white, width: 1.8, alpha: 0.8 });
    });
    const word = phase(s.mix, 0.85, 1) * (1 - phase(v[2] - v[0], env.tall ? 13 : 26, env.tall ? 22 : 38)); if (word > 0) for (const [text, x, y] of [["water", env.tall ? 3.3 : 4.2, -3.4], ["oil", env.tall ? -4.3 : HERO.at[0] - hx, env.tall ? 0 : -3.1]]) g.label(text, [hx + x, hy + y], { size: env.tall ? 22 : 27, serif: true, italic: true, anchor: "middle", color: look.ink, alpha: word });
    jar(g, look, { part: "front", lid: s.lid });
  },
  notes: {
    answer: "Oil and water split because oil drops join whenever they meet. Mayonnaise is still oil in water, but egg yolk coats every drop. The coat is made of molecules that hold water with one end and oil with the other, so the drops cannot join. Packed tight, they cannot flow either, and the sauce turns thick. Drops of one liquid held in another are called an emulsion.",
    meet: [
      ["Milk", "The fat in milk is in tiny coated drops as well. Cream is the part where the drops have floated up and crowded together."],
      ["Butter", "The same thing inside out: tiny drops of water held in fat."],
      ["Salad dressing", "A spoon of mustard keeps oil and vinegar together for longer. Its ground seeds coat the drops."],
      ["Hand cream", "Oil in water again, with a soap-like molecule in the yolk's place."],
    ],
    number: ["65%", "The least vegetable oil, by weight, that a sauce may contain and still be sold as mayonnaise in the United States."],
    wrong: ["Mayonnaise is thick because egg is thick.", "It is thick because of the crowd. Add oil, which is runny, and mayonnaise gets stiffer, because the drops have less room to move."],
    about: { name: "Emulsion", wiki: "https://en.wikipedia.org/wiki/Emulsion" }, see: ["cells/cell-membrane", "water/buoyancy", "cooking/foam"],
  },
};
/** How full the jar is. In the last part the water stays the same and only the oil is added. */
function levelOf(s) { return lerp(TOP, 66 / (1 - s.oil), s.pour); }
const layer = (g, look, level, yL) => g.linear([0, -level], [0, Math.max(yL, -level + 1)], [[0, shade(look.butter, 0.3)], [0.6, look.butter], [1, shade(look.butter, -0.14)]]);
