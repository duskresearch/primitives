import { P, TAU, add, clamp, dist, hash, lerp, noise2, phase, polar, range, spread, through, turn, unlerp } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import look from "./look.mjs";
import { bubbles, cast, cells, jar, microbe, shelf } from "./parts.mjs";

// One red cabbage, one jar, three weeks. Red cabbage juice changes color with acid, so the drawing gets its color from the sums below.
// The sums: two crowds share one jar. Acid makers turn sugar into acid. Acid stops the others first, and they fall apart bit by bit (D). Then it stops the acid makers too.
// They are set to match real sauerkraut in a cool room: about pH 5 after three and a half days, 4 after a week, and done at 3.5 after three.
const STEP = 0.02, RUN = (() => { const out = []; let L = 3, R = 13, A = 0, D = 0; for (let i = 0; i <= 21 / STEP; i++) { const pH = 6.2 - 2.72 * A ** 0.7; out.push({ L, R, A, D, pH }); D += STEP * 0.16 * (1 - phase(pH, 4.2, 5)) * (1 - D); L += STEP * 1.0 * L * (1 - L / 45) * phase(pH, 3.4, 4); R += STEP * 0.8 * R * (1 - R / 22) * phase(pH, 4.4, 5.4); A += STEP * 0.0075 * L * (1 - A); } return out; })();
const on = (day) => { const x = clamp(day / STEP, 0, RUN.length - 1.001), i = Math.floor(x), a = RUN[i], b = RUN[i + 1], u = x - i; return { L: lerp(a.L, b.L, u), R: lerp(a.R, b.R, u), A: lerp(a.A, b.A, u), D: lerp(a.D, b.D, u), pH: lerp(a.pH, b.pH, u) }; };
// One long shelf on a wide screen, two short ones on a phone. We go down into the first jar on day 0 and come up out of the one for day 5,
// so while we are inside, the jars move along until that one stands where the first one stood.
const FLOOR = 300, days = (tall) => (tall ? [0, 2, 5, 9, 14, 21] : [0, 2, 5, 10, 21]);
const row = (tall) => (tall ? { x: 590, gap: 186, sx: 0.62, cols: 3 } : { x: 640, gap: 302, sx: 1, cols: 5 }), DROP = 500;
const spot = (i, tall, moved = true) => { const r = row(tall); return [r.x + ((i % r.cols) - (moved ? 2 : 0)) * r.gap, FLOOR + Math.floor(i / r.cols) * DROP]; };
/** Where the glass is on a day: it goes from jar to jar, and keeps a little toward the middle so it stays on the page. */
const dayAt = (d, tall) => { const D = days(tall); let i = 0; while (i < D.length - 2 && d > D[i + 1]) i++; const p = P(spot(i, tall), spot(i + 1, tall), unlerp(D[i], D[i + 1], d)), mid = spot(tall ? 1 : 2, tall)[0]; return [mid + (p[0] - mid) * (tall ? 0.8 : 0.9), p[1]]; };
const juice = (look, pH) => ramp([shade(look.beet, 0.2), shade(look.beet, 0.04), mix(look.beet, look.flame, 0.3), mix(look.beet, look.flame, 0.5)], unlerp(3.4, 6.2, pH));
const deep = (look, pH) => shade(mix(juice(look, pH), look.iron, 0.12), -0.42);
const Z = 1 / 30, DIVE = [34, 118], micro = (cx, cy, w, h, tall) => [row(tall).x + DIVE[0] * row(tall).sx + (cx - w / 2) * Z, DIVE[1] + (cy - h / 2) * Z, w * Z, h * Z];

// ---- The cabbage: leaves wrapped one inside the next, all bent by the same folds, so they crowd but never cross.
const R = 300, bent = (q, a) => { const d = 1 - q / R, r = q + (4 + 20 * d) * (Math.sin(3 * a + q * 0.021 + 0.6) * 0.6 + Math.sin(7 * a - q * 0.034) * 0.42 + 0.34 * Math.sin(13 * a + q * 0.05)) * Math.min(1, d * 9 + 0.12), b = a + 0.16 * d * Math.sin(q * 0.05 + 2 * a); return [r * Math.cos(b) * 1.05, r * Math.sin(b) * 0.97]; };
const LEAVES = range(30, (i) => { const e = i % 2 ? 1 : -1, q = 291 - i * 8.9, far = 1.12 + 0.3 * hash(i, 5), n = Math.round(lerp(130, 60, i / 30)), mid = range(n, (j) => { const u = j / (n - 1); return bent(q - 5 * Math.sin(u * 3) * (1 - i / 30), Math.PI / 2 - e * Math.PI * far * u); });
  const wide = (u, w0, w1) => { const L = [], M = []; mid.forEach((p, j) => { const v = j / (n - 1), a = mid[Math.max(0, j - 1)], b = mid[Math.min(n - 1, j + 1)], d = dist(a, b) || 1, w = (lerp(w0, w1, Math.min(1, v * 2.4) ** 0.6) + 0.9 * Math.sin(j * 0.5 + i)) * Math.min(1, (1 - v) * 14 + 0.25), nx = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; L.push(add(p, nx, w)); M.push(add(p, nx, -w)); }); return [...L, ...M.reverse()]; };
  return { mid, skin: wide(0, 11, 6.3), rib: wide(0, 9, 3.1) }; });
const HULL = range(120, (i) => bent(R, (i / 120) * TAU)), CORE = [...through([[-40, 304], [-36, 236], [-27, 150], [-17, 60], [-7, -28], [0, -54], [7, -28], [17, 60], [27, 150], [36, 236], [40, 304]], 8)];
function cabbage(g, look, cut) {
  const p = mix(look.beet, look.flame, 0.42), hull = HULL.map((q) => [Math.min(q[0], cut), q[1]]);
  cast(g, look, [hull], { by: [20, 22] }); g.poly([[-45, 262], [-40, FLOOR], [40, FLOOR], [45, 262]], { fill: g.linear([-42, 0], [42, 0], [[0, look.white], [1, mix(look.white, look.shadow, 0.3)]]), stroke: look.edge, width: 1.4 }); g.poly(hull, { fill: shade(p, -0.5), stroke: look.edge, width: 1.6 });
  g.with({ clip: hull }, () => {
    LEAVES.forEach((l, i) => g.poly(l.skin, { fill: shade(p, -0.12 - 0.12 * hash(i, 7)) }));
    g.poly(CORE, { fill: mix(look.white, p, 0.07) });
    LEAVES.forEach((l, i) => g.poly(l.rib, { fill: mix(look.white, p, 0.05 + 0.13 * hash(i, 8)) }));
    for (let k = 0; k < 5; k++) g.line(range(12, (j) => [lerp(-17, 17, k / 4) * lerp(1, 0.25, j / 11) + 1.6 * Math.sin(j + k), lerp(296, 10 + 9 * k, j / 11)]), { stroke: mix(look.white, p, 0.26), thick: 1.5, alpha: 0.55 });
    g.poly(hull, { fill: g.linear([-R, -R], [R, R], [[0, alpha(look.white, 0.12)], [0.45, alpha(look.white, 0)], [1, alpha(look.edge, 0.3)]]) });
  });
  if (cut < R) { const y = Math.sqrt(Math.max(0, 1 - (cut / (R * 1.05)) ** 2)) * R * 0.95; g.line([[cut, -y], [cut, y]], { stroke: look.edge, width: 2 }); }
}

// ---- Shreds in the jar
const SHREDS = range(150, (i) => { const w = 34 + 44 * hash(i, 11), a = 0.75 * spread(i, 12), b = 0.35 + 0.8 * hash(i, 13), y = -26 - 238 * ((i + 0.5) / 150), x = spread(i, 14); return { x, w, y: y + 8 * spread(i, 15), a, pts: range(9, (j) => { const t = (j / 8) * 2 - 1; return [t * w, -b * w * 0.55 * (1 - t * t) + 4 * Math.sin(j * 1.3 + i)]; }) }; });
function shreds(g, look, pH, { at, sx = 1, from } = {}) {
  const p = mix(juice(look, pH), look.edge, 0.2), rib = mix(look.white, juice(look, pH), 0.12 + 0.34 * clamp((6.2 - pH) / 2.7));
  for (let k = 0; k < 5; k++) { const skins = SHREDS.filter((_, i) => Math.floor(i / 30) === k).map((q, n) => { const s = lerp(0.6, 1, sx); let c = add(at, [q.x * Math.max(8, 122 * sx - q.w * s * 0.9), q.y]), a = q.a; if (from) { const f = from(k * 30 + n, c); if (!f) return null; c = f.at; a += f.spin; } return q.pts.map((e) => add(c, turn(e, a), s)); }).filter(Boolean); if (!skins.length) continue;
    g.line(skins, { stroke: shade(p, -0.42), thick: 13, cap: "round" }).line(skins, { stroke: shade(p, 0.04 * k - 0.05), thick: 11, cap: "round" }).line(skins, { stroke: rib, thick: 5, cap: "round" }); }
}
/** Where shred n is while the cabbage is being cut: it leaves from behind the cut edge, flies over and drops into the jar. */
const edgeAt = (full) => lerp(330, 60, clamp(full * 1.25));
const flight = (full, x, sx, inJar) => (n, c) => { const go = 0.03 + 0.52 * (n / 150), u = clamp((full - go) / 0.42); if (u <= 0 || (u >= 0.68) !== inJar) return null; const a = [edgeAt(go) - 110, 150 * spread(n, 17)], m = [x + 40 * sx * spread(n, 18), FLOOR - 430], top = [(a[0] + m[0]) / 2, -330], v = u / 0.68; return { at: inJar ? P(m, c, ((u - 0.68) / 0.32) ** 1.5) : P(P(a, top, v), P(top, m, v), v), spin: (1 - u) * 5 * spread(n, 19) }; };
function oneJar(g, look, i, s, t, tall, moved) {
  const D = days(tall), last = D.length - 1, { sx } = row(tall), [x, FLOOR] = spot(i, tall, moved), now = on(D[i]), full = i ? 1 : s.pack, wet = phase(full, 0.62, 1), at = [x, FLOOR], level = 326 * wet, tone = juice(look, now.pH), put = (part) => g.with({ at, scale: [sx, 1] }, () => jar(g, look, { part, level, color: tone, fill: 0.86, t: t * 0.5 + i, lid: part === "front" && i === last ? s.lid : 0 }));
  put("shadow"); put("back");
  const neck = 104 * sx, belly = 129 * sx; g.with({ clip: [[x - neck, -900], [x + neck, -900], [x + neck, FLOOR - 348], [x + belly, FLOOR - 296], [x + belly, FLOOR - 30], [x + belly - 20 * sx, FLOOR - 10], [x - belly + 20 * sx, FLOOR - 10], [x - belly, FLOOR - 30], [x - belly, FLOOR - 296], [x - neck, FLOOR - 348]] }, () => shreds(g, look, now.pH, { at, sx, from: full < 1 ? flight(full, x, sx, true) : null }));
  // a flat stone keeps the shreds under the juice
  const sy = FLOOR - 300 - (1 - phase(full, 0.55, 0.95)) * 420; g.with({ at: [x, sy], scale: [sx, 1] }, () => { const rock = mix(look.iron, look.white, 0.5), rim = (y) => range(33, (k) => [104 * Math.cos((k / 32) * Math.PI), y + 17 * Math.sin((k / 32) * Math.PI)]); g.poly([[104, 0], ...rim(20), [-104, 0]], { fill: g.linear([-104, 0], [104, 0], [[0, shade(rock, 0.1)], [0.4, shade(rock, -0.1)], [1, shade(rock, -0.42)]]), stroke: look.edge, width: 1.2 }).ellipse([0, 0], 104, 17, { fill: g.linear([-96, -20], [96, 20], [[0, shade(rock, 0.45)], [1, rock]]), stroke: look.edge, width: 1.2 }); for (let k = 0; k < 16; k++) g.circle([86 * spread(k, 91), 10 * spread(k, 92)], 1.8, { fill: shade(rock, -0.4), alpha: 0.6 }); });
  g.with({ at, scale: [sx, 1] }, () => { g.poly([[-128, -level], [128, -level], [130, -40], [112, -10], [-112, -10], [-130, -40]], { fill: tone, alpha: 0.34 * wet }); if (i > 0 && i < last) bubbles(g, look, { box: [-110, -level + 8, 110, -20], n: [0, 12, 18, 7, 4][i], r: 6, t: t + i, speed: 0.22 }); });
  put("front");
  // a paper tag with the day on it
  const tag = 1 - (i ? 0 : 1 - phase(s.pack, 0.8, 1)), ty = FLOOR - 128, w = 62 * lerp(1, 1.0, sx) * (tall ? 0.92 : 1);
  if (tag > 0) g.with({ at: [x, lerp(ty - 700, ty, tag)], rot: 0.02 * spread(i, 3) }, () => { g.rect(-w + 2, -31, w * 2, 68, { fill: look.edge, alpha: 0.25 }).rect(-w, -34, w * 2, 68, { fill: g.linear([-w, -34], [w, 34], [[0, shade(look.white, 0.4)], [1, mix(look.white, look.dough, 0.5)]]), stroke: look.edge, width: 1.1 }).rect(-w + 5, -29, w * 2 - 10, 58, { stroke: look.beet, width: 1 }); g.type(`Day ${D[i]}`, [0, 11], 33, { fill: look.ink, anchor: "middle", italic: true }); });
}

// ---- The crowd in a drop of juice. Every newcomer starts beside its parent and moves off: that is how microbes multiply.
const rank = (p) => Math.hypot(p[0], p[1] * 1.3) + 110 * hash(Math.round(p[0] * 3 + p[1]), 29);
const SPOTS = range(9 * 13, (n) => { const i = n % 13, j = Math.floor(n / 13); return [(i - 6) * 66 + 33 * (j % 2) - 16 + 17 * spread(n, 23), (j - 4) * 58 + 15 * spread(n, 24)]; }).sort((a, b) => rank(a) - rank(b));
const HERO = [6, 4], ACID = [], ROT = []; { const free = SPOTS.filter((p) => dist(p, HERO) > 74 && !(Math.abs(p[1] - HERO[1]) < 40 && Math.abs(p[0] - HERO[0]) < 165)); ACID.push(HERO); let k = 0, owed = 0; for (const p of free) { const n = k++; owed += n < 24 ? 0.5 : 0.26; if (owed >= 1 && ROT.length < 22) { owed -= 1; ROT.push(p); } else ACID.push(p); } }
const parentOf = (list, i, n0) => { let best = 0, d = 1e9; for (let j = 0; j < Math.max(n0, Math.min(i, Math.ceil(i * 0.7))); j++) { const e = dist(list[i], list[j]); if (j !== i && e < d) { d = e; best = j; } } return best; };
// Nobody lies across a neighbor: each one turns to the angle that leaves it the most room.
const TURN = { a: [], r: [] }; { const laid = [], body = (p, a, r) => [-1.7, -0.85, 0, 0.85, 1.7].map((k) => add(p, polar(r * k, a))), all = [...ROT.map((p, i) => ["r", p, i]), ...ACID.map((p, i) => ["a", p, i])]; laid.push(...body(HERO, -0.12, 13));
  for (const [k, p, i] of all) { let best = -1; for (let n = 0; n < 16; n++) { const a = ((n + hash(i, k === "r" ? 26 : 27)) / 16) * TAU, room = Math.min(90, ...body(p, a, 13.5).flatMap((q) => laid.map((o) => dist(o, q)))) + 3 * hash(n + i * 16, 28); if (room > best) { best = room; TURN[k][i] = a; } } if (!(k === "a" && i === 0)) laid.push(...body(p, TURN[k][i], 13)); } TURN.a[0] = -0.12; }
const FROM = { a: ACID.map((_, i) => parentOf(ACID, i, 3)), r: ROT.map((_, i) => parentOf(ROT, i, 13)) };
function crowd(g, look, now, t, { feed = 0, bits = 1, reach = 1e9 } = {}) {
  const soft = clamp(unlerp(4.2, 5.1, now.pH)), busy = clamp(unlerp(3.45, 4.1, now.pH)), pink = mix(look.beet, look.white, 0.5), near = (p, r = 50) => Math.hypot(p[0], p[1]) < reach + r;
  // loose sugar, whole, and loose acid, each piece half a sugar
  for (let i = 0; i < 90; i++) { const q = clamp(90 * (1 - now.A) - i) * bits, p = [430 * spread(i, 31) + 5 * Math.sin(t * 0.6 + i), 250 * spread(i, 32) + 5 * Math.cos(t * 0.5 + i)]; if (q > 0 && near(p) && dist(p, HERO) > 62) sugar(g, look, p, 6.5 * q, i + t * 0.2); }
  for (let i = 0; i < 150; i++) { const q = clamp(150 * now.A - i) * bits, p = [430 * spread(i, 33) + 5 * Math.sin(t * 0.5 + i * 2), 250 * spread(i, 34) + 5 * Math.cos(t * 0.6 + i)]; if (q > 0 && near(p)) half(g, look, p, 6.5 * q, i + t * 0.25, pink); }
  const put = (list, n, from, one) => { for (let i = Math.min(list.length, Math.ceil(n)) - 1; i >= 0; i--) { const f = phase(clamp(n - i), 0, 1), home = list[from[i]], p = f < 1 ? P(home, list[i], f) : list[i]; if (near(p)) one(p, i, lerp(0.8, 1, f)); } };
  put(ROT, now.R, FROM.r, (p, i, k) => (1 - now.D) * 23 - i > 0.02 && microbe(g, look, { at: add(p, [4 * soft * Math.sin(t * 1.1 + i), 3 * soft * Math.cos(t * 0.9 + i * 2)]), r: 13.5 * k * clamp((1 - now.D) * 23 - i), rot: TURN.r[i], life: 0.12 + 0.88 * soft, color: mix(mix(look.leaf, look.iron, 0.45), shade(look.leaf, 0.14), soft), t, seed: i }));
  put(ACID, now.L, FROM.a, (p, i, k) => microbe(g, look, { at: add(p, i ? [3 * busy * Math.sin(t * 0.8 + i * 3), 3 * busy * Math.cos(t * 0.7 + i)] : [0, 0]), r: (i && i < 13 ? 11 : 13) * k, rot: TURN.a[i], kind: i && i < 13 ? "round" : "rod", hairs: false, life: 0.78 + 0.22 * busy, color: look.yolk, t: 0, seed: i }));
  // one meal: a whole sugar goes in at one end, splits, and two halves come out at the other
  if (feed > 0) g.with({ at: HERO, rot: -0.12 }, () => { for (let k = 0; k < 4; k++) { const u = (t * 0.13 + k / 4) % 1, x = lerp(-150, 175, u), y = 11 * Math.sin(u * 5 + 0.4) * (1 - clamp(u * 2.3)), split = phase(u, 0.42, 0.62), away = 15 * phase(u, 0.5, 0.95) + 3 * split; if (split <= 0) sugar(g, look, [x, y], 7.5 * feed, 0.52); else for (const e of [-1, 1]) half(g, look, [x, y + e * away], 7.5 * feed, (e < 0 ? 0 : Math.PI) + e * split * 0.7, mix(look.white, pink, split)); } });
}
/** The same juice farther out, to the edge of the page: microbes, sugar and acid in the same numbers as in the crowd. V: what is seen. From far away each one is a stroke. */
const leafTop = (x) => -196 - 0.00042 * (x - 90) ** 2 + 16 * noise2(x * 0.01, 3, 4);
function farther(g, look, now, t, [x0, y0, x1, y1], a) {
  const w = Math.max(x1 - x0, (y1 - y0) * 0.8); if (a <= 0) return;
  const soft = clamp(unlerp(4.2, 5.1, now.pH)), busy = clamp(unlerp(3.45, 4.1, now.pH)), pink = mix(look.beet, look.white, 0.5), green = mix(mix(look.leaf, look.iron, 0.45), shade(look.leaf, 0.14), soft), near = w < 1500, rods = [[], []], sweet = [], sour = [], beads = [];
  for (let j = Math.floor(y0 / 58) - 1; j <= Math.ceil(y1 / 58) + 1; j++) for (let i = Math.floor(x0 / 66) - 1; i <= Math.ceil(x1 / 66) + 1; i++) {
    const n = (i + 400) * 977 + (j + 400) * 13, p = [i * 66 + 33 * (j & 1) + 15 * spread(n, 63), j * 58 + 14 * spread(n, 64)]; if ((Math.abs(p[0]) < 452 && Math.abs(p[1]) < 262) || p[1] < leafTop(p[0]) + 26) continue;
    const crumb = [p[0] + 33, p[1] + 26 * spread(n, 65)]; if (hash(n, 66) < 0.75) { if (hash(n, 67) > now.A) sweet.push(range(6, (k) => polar(6.5, (k * TAU) / 6 + n, crumb))); else for (const e of [-1, 1]) sour.push([[-6.5, 0], [-3.2, -5.6], [3.2, -5.6], [6.5, 0]].map((q) => add(add(crumb, [9 * e, 7 * e * spread(n, 68)]), turn(q, n + e)))); }
    const u = hash(n, 61) * 117, rot = TAU * hash(n, 62), k = u < 22 ? clamp((now.R - u) * 0.8) * clamp(((1 - now.D) * 23 - u) * 0.8) : clamp((now.L * 1.25 - (u - 22)) * 0.4); if (k <= 0.02) continue;
    const c = add(p, [3 * Math.sin(t + n), 3 * Math.cos(t * 0.8 + n)]), round = u > 22 && hash(n, 69) < 0.3, r = (round ? 11 : 13.5) * lerp(0.4, 1, k);
    if (near) microbe(g, look, { at: c, r, rot, kind: round ? "round" : "rod", hairs: u < 22, life: u < 22 ? 0.12 + 0.88 * soft : 0.78 + 0.22 * busy, color: u < 22 ? green : look.yolk, t: u < 22 ? t : 0, seed: n % 97 });
    else if (round) beads.push(...[-1, 0, 1].map((e) => add(c, polar(e * r * 1.75, rot + Math.PI / 2)))); else rods[u < 22 ? 0 : 1].push([add(c, polar(-r * 1.7, rot)), add(c, polar(r * 1.7, rot))]);
  }
  g.with({ alpha: a }, () => {
    if (sweet.length) g.poly(sweet, { fill: shade(look.white, 0.5), ...pen(look) }); if (sour.length) g.poly(sour, { fill: pink, ...pen(look) });
    rods.forEach((list, k) => { if (!list.length) return; const c = k ? look.yolk : green; g.line(list, { stroke: look.edge, thick: 27 + 2 * g.px, cap: "round" }).line(list, { stroke: shade(c, -0.16), thick: 27, cap: "round" }).line(list.map(([p, q]) => [add(p, [-2.4, -3]), add(q, [-2.4, -3])]), { stroke: shade(c, 0.14), thick: 17, cap: "round" }); });
    for (const c of beads) g.circle(c, 11, { fill: look.yolk, stroke: look.edge, width: 1.1 });
  });
}
const pen = (look) => ({ stroke: look.edge, width: 0.9 });
const sugar = (g, look, c, r, a) => g.poly(range(6, (i) => polar(r, a * 0 + (i * TAU) / 6, c)), { fill: shade(look.white, 0.5), ...pen(look) }).line([polar(r, Math.PI, c), polar(r, 0, c)], { stroke: look.shadow, width: 0.8, alpha: 0.6 });
const half = (g, look, c, r, a, color) => g.poly([[-r, 0], [-r / 2, -r * 0.866], [r / 2, -r * 0.866], [r, 0]].map((p) => add(c, turn(p, a))), { fill: color, ...pen(look) });

const lensOf = (tall) => (tall ? { r: 166, y: -270, k: 0.68 } : { r: 224, y: -246, k: 0.92 }), HOLD = 1.2;
const UP = { pack: 1, row: 1, day: 5.4 }, SHELVES = { frame: [-164, -186, 1622, 606], tall: [126, -118, 566, 990] };
const PURPLE = deep(look, 6.2); // the juice on day 0, which fills the page
export default {
  ask: "Why does cabbage that is left in a jar turn sour and not rotten?",
  live: true, still: 0.7,
  opening: { pack: 0, near: 0, day: 0, feed: 0, lens: 0, lid: 0, row: 0 },
  frame: [-560, -330, 960, 640], tall: [-330, -350, 660, 860],
  title: { at: "tl", room: [0, 0, 1, 1], frame: [-962, -362, 1200, 750], tall: [-338, -316, 446, 748], tallRoom: [0, 0.21, 1, 1] },
  beats: [
    { say: "A red cabbage is sliced, rubbed with a little salt and pressed into a jar. Its own juice runs out, covers it and keeps the air away.", at: "bl", set: { pack: 1 }, room: [0, 0, 1, 1], frame: [-184, -164, 990, 619], tall: [476, -150, 228, 530] },
    { say: "The cabbage brought microbes with it. Most of them, the green ones here, would rot it. A few make acid. Those are orange.", at: "bl", flood: PURPLE, set: { pack: 1, near: 1 }, room: [0, 0, 1, 1], frame: micro(0, 30, 640, 400), tall: micro(0, 40, 350, 600, true) },
    { say: "An acid maker lives on the sugar in the juice. A sugar goes in whole and comes out as two pieces of lactic acid. Acid is what tastes sour.", at: "br", flood: PURPLE, set: { pack: 1, near: 1, feed: 1 }, room: [0, 0, 1, 1], frame: micro(4, 22, 270, 169), tall: micro(6, 30, 170, 260, true) },
    { say: "The acid makers split and split again, and the juice gets more sour each day. The green microbes can't grow in that. The orange ones can.", at: "bl", flood: deep(look, on(5.4).pH), set: { ...UP, near: 1 }, room: [0, 0, 1, 1], frame: micro(0, 30, 780, 487), tall: micro(0, 60, 400, 680, true) },
    { say: "Red cabbage juice turns from purple to pink as it sours.", size: "l", at: "tl", set: UP, ...SHELVES },
    { say: "After about three weeks, or longer in a cool room, the jar is too sour even for the acid makers. They took most of the sugar, and the acid they left behind stops the microbes that would rot it.", at: "r", set: { ...UP, lid: 1 }, room: [0, 0, 1, 1], frame: [spot(4, false)[0] - 250, -196, 780, 487], tall: [spot(5, true)[0] - 158, 356, 290, 500] },
  ],
  play: { say: "Slide the glass from jar to jar. The green microbes get a head start. Find the day the orange ones win.", at: "tl", set: { day: 5, lens: 1 }, frame: [-164, -218, 1622, 690], tall: [78, -186, 652, 1100] },
  handles: [{ key: "day", min: 0, max: 21, label: "Days in the jar", from: 7, value: (s) => { const n = on(s.day), left = Math.round(n.R * (1 - n.D)); return `Day ${Math.round(s.day)}. ${Math.round(n.L)} acid makers and ${left} of the green microbes in the glass`; }, at: (s, env) => { const l = lensOf(env?.tall); return add(add(dayAt(s.day, env?.tall), [0, l.y]), polar(l.r + 118, HOLD)); } }],
  strip: [0, 2, 5, 7],
  draw(g, s, env) {
    const { look, view, tall } = env, t = env.t ?? 0, [x0, y0, x1, y1] = view, wide = x1 - x0, inside = phase(s.near, 0.35, 0.85), moved = s.row > 0.5, home = row(tall).x;
    if (inside < 1 || wide > 60) {
      if (tall && moved) for (const y of [FLOOR, FLOOR + DROP]) shelf(g, look, { x0: -6, x1: 814, y, thick: 34, brackets: 4 }); else shelf(g, look, { x0: moved ? -2104 : -1500, x1: moved ? 2296 : 2900, y: FLOOR, thick: 34, brackets: 8 });
      if (s.pack > 0 && s.pack < 1) shreds(g, look, 6.2, { at: [home, FLOOR], sx: row(tall).sx, from: flight(s.pack, home, row(tall).sx, false) });
      if (x0 < 340 && !moved) cabbage(g, look, edgeAt(s.pack));
      for (let i = moved ? days(tall).length - 1 : 0; i >= 0; i--) { const [x] = spot(i, tall, moved); if (x + 200 > x0 && x - 200 < x1 || (i === 0 && s.pack < 1)) oneJar(g, look, i, s, t, tall, moved); }
    }
    if (inside > 0) { const now = on(s.day), at = add([home, 0], [DIVE[0] * row(tall).sx, DIVE[1]]);
      g.with({ alpha: inside }, () => { g.flood(deep(look, now.pH)); g.with({ at, scale: Z }, () => { const V = [(x0 - at[0]) / Z, (y0 - at[1]) / Z, (x1 - at[0]) / Z, (y1 - at[1]) / Z]; const seen = 1 - phase(Math.max(V[2] - V[0], (V[3] - V[1]) * 0.9), 2600, 4800); leafEdge(g, look, now, V, seen); farther(g, look, now, t, V, seen); if (seen > 0) g.with({ alpha: seen }, () => crowd(g, look, now, t, { feed: s.feed })); }); }); }
    if (s.lens > 0) { const l = lensOf(tall), now = on(s.day), c = add(dayAt(s.day, tall), [0, l.y - (tall ? 1500 : 900) * (1 - phase(s.lens, 0.1, 1))]), a = HOLD, q = (r, w) => add(polar(r, a, c), polar(w, a + Math.PI / 2)), ring = range(80, (i) => polar(l.r + 14, (i / 80) * TAU, c));
      const grip = [[l.r + 34, 15], [l.r + 60, 19], [l.r + 130, 17], [l.r + 196, 21], [l.r + 210, 12]], hold = [...grip.map(([r, w]) => q(r, w)), ...[...grip].reverse().map(([r, w]) => q(r, -w))];
      g.with({ at: [16, 22] }, () => g.poly(ring, { fill: look.edge, alpha: 0.22 }).poly(hold, { fill: look.edge, alpha: 0.22 }));
      g.poly([q(l.r + 8, 9), q(l.r + 40, 9), q(l.r + 40, -9), q(l.r + 8, -9)], { fill: look.butter, stroke: look.edge, width: 1.2 }).poly(hold, { fill: g.linear(q(l.r + 60, 20), q(l.r + 60, -20), [[0, shade(look.wood, -0.3)], [0.6, look.wood], [1, shade(look.wood, 0.3)]]), stroke: look.edge, width: 1.4 });
      g.circle(c, l.r + 14, { fill: g.linear(add(c, [-l.r, -l.r]), add(c, [l.r, l.r]), [[0, shade(look.butter, 0.45)], [0.5, look.butter], [1, shade(look.butter, -0.4)]]), stroke: look.edge, width: 1.5 });
      g.with({ clip: range(90, (i) => polar(l.r, (i / 90) * TAU, c)) }, () => { g.circle(c, l.r + 2, { fill: g.radial(c, l.r, [[0, shade(juice(look, now.pH), -0.16)], [0.75, deep(look, now.pH)], [1, shade(deep(look, now.pH), -0.3)]]) }); g.with({ at: c, scale: l.k }, () => crowd(g, look, now, t, { reach: l.r / l.k })); });
      g.circle(c, l.r, { stroke: look.edge, width: 1.2 }).arc(c, l.r - 16, 3.5, 4.4, { stroke: shade(look.white, 0.7), thick: 7, alpha: 0.55, cap: "round" }).arc(c, l.r - 16, 4.52, 4.62, { stroke: shade(look.white, 0.7), thick: 7, alpha: 0.55, cap: "round" });
      const w = tall ? 72 : 78, y = -l.r - 12; // the day, on a paper tag at the top of the rim
      g.with({ at: add(c, [0, y]), rot: -0.02 }, () => { g.rect(-w + 3, -22, w * 2, 50, { fill: look.edge, alpha: 0.3 }).rect(-w, -26, w * 2, 50, { fill: g.linear([-w, -26], [w, 24], [[0, shade(look.white, 0.4)], [1, mix(look.white, look.dough, 0.5)]]), stroke: look.edge, width: 1.1 }).rect(-w + 4, -22, w * 2 - 8, 42, { stroke: look.beet, width: 1 }); g.type(`Day ${Math.round(s.day)}`, [0, 1], 33, { fill: look.ink, anchor: "middle", italic: true }); }); }
  },
  notes: {
    answer: "A cabbage carries many kinds of microbe. Packed in its own salty juice, away from the air, a few kinds eat the sugar and turn it into acid. The acid makes the jar too sour for the microbes that cause rot. The acid makers take over. Once it is fully sour, the cabbage keeps for months, covered, in the refrigerator. This work by microbes is called lactic acid fermentation.",
    meet: [["Yogurt", "The same trick in milk. Microbes turn milk sugar into acid, and the acid makes the milk set."], ["Sourdough", "The tang comes from acid makers that live in the starter along with the yeast."], ["Kimchi", "The jar fizzes in its first days, because some of the acid makers give off gas as well."], ["Chocolate", "Cocoa beans ferment in heaps for several days before anyone roasts them. Without that step they would not taste of chocolate."]],
    number: ["2%", "Salt for sauerkraut, by weight: 20 grams for a kilo of cabbage. That slows the microbes that rot it and leaves the acid makers free to work."],
    wrong: ["Fermented food is food that has started to rot.", "The microbes that rot it are the ones that lose. By the end hardly any of them can be found in the jar."],
    about: { name: "Fermentation in food", wiki: "https://en.wikipedia.org/wiki/Fermentation_in_food_processing" }, see: ["chemistry/ph", "computing/growth", "cooking/pickling", "cells/natural-selection"],
  },
};
/** A shred of leaf in the juice, so near that its cells show. */
function leafEdge(g, look, now, [x0, y0, x1, y1], seen) {
  if (y0 > -150) return; const p = juice(look, now.pH), L = clamp(x0 - 60, -3000, -620), W = clamp(x1 + 60, 660, 3000), n = Math.min(160, Math.round((W - L) / 32)), top = range(n + 1, (i) => { const x = lerp(L, W, i / n); return [x, leafTop(x)]; }), shape = [...top, [W, -5000], [L, -5000]];
  g.poly(shape.map((q) => add(q, [10, 16])), { fill: look.edge, alpha: 0.3 }).poly(shape, { fill: shade(p, -0.12), stroke: look.edge, width: 1.4 });
  if (seen > 0) g.with({ clip: shape, alpha: seen }, () => { for (const c of cells([-1600, -1500, 1600, -170], { gap: 58, wall: 7, seed: 4 })) if (c.at[0] > x0 - 60 && c.at[0] < x1 + 60 && c.at[1] > y0 - 60 && c.at[1] < y1) g.poly(c.shape, { fill: mix(p, look.white, 0.16 + 0.12 * hash(Math.round(c.at[0]), 2)), stroke: shade(p, -0.3), width: 0.9 }); });
  g.line(top, { stroke: mix(p, look.white, 0.55), thick: 7 });
}
