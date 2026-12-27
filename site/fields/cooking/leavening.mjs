import { P, TAU, add, clamp, dot, hash, hit, lerp, part, perp, polar, range, smooth, solve, spread, sub, through, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { ring } from "./_caramelization.mjs";
import { cells, grain, microbe } from "./parts.mjs";

/** The skin of the loaf. It stays pale while the loaf jumps, and browns once it is dry. */
const crustAt = (look, cook) => { const gold = mix(look.yolk, look.crust, 0.5); return ramp([look.dough, mix(look.dough, gold, 0.5), gold, mix(gold, look.crust, 0.85)], part(cook, 0.56, 1)); };

// A loaf tin cut across, 4.5 units to the millimeter. The dough in it never changes in amount: only gas is added.
// v is how much room it takes up, counted from the fresh dough, which is one part air in ten. So the gas is 1 - 0.9 / v of it.
const RIM = 290, A0 = 50000, REF = 390, D = [168, -116], LIT = unit([-0.55, -0.84]);
const halfAt = (y) => lerp(181, 204, clamp(y / RIM)) + 15 * smooth(part(y, RIM, RIM + 60)) - (y < 20 ? 20 - Math.sqrt(400 - (20 - Math.max(0, y)) ** 2) : 0);
const memo = new Map(), keep = (key, make) => { if (!memo.has(key)) { if (memo.size > 400) memo.clear(); memo.set(key, make()); } return memo.get(key); };
/** The outline the dough takes at volume v: it fills the tin from wall to wall under a dome, and its area is exactly v times the start. */
const form = (v, sag = 0) => keep(`f${v.toFixed(7)},${sag.toFixed(4)}`, () => {
  const d = lerp(40, 112, smooth(part(v, 1, 3.1))), top = (c, u) => c + d * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.3)) - sag * (1 - u * u) ** 1.5;
  const c = solve((c) => range(24, (i) => top(c, (i + 0.5) / 24)).reduce((a, y) => a + (y * halfAt(y * 0.7)) / 12, 0) - v * A0, 1, 700);
  return { v, c, top: (u) => top(c, u) };
});
const at = (S, u, w) => { const y = w * S.top(u); return [u * halfAt(y), -y]; };
const crownOf = (S, d = 0, n = 48) => range(n + 1, (i) => { const u = -Math.cos((i / n) * Math.PI) * (1 - d / 200); return at(S, u, 1 - d / S.top(u)); });
const outline = (S, d = 0) => { const k = 1 - d / 200, side = (e) => range(24, (i) => { const T = S.top(e * k); return at(S, e * k, lerp(d / T, 1 - d / T, i < 12 ? (22 / T) * (1 - Math.cos((i / 12) * Math.PI / 2)) : lerp(22 / T, 1, (i - 12) / 11))); }); return [...side(-1), ...crownOf(S, d).slice(1, -1), ...side(1).reverse()]; };

// Every bubble has its own place in the dough and keeps it, from the mixing bowl to the slice.
const CELLS = cells([-200, -REF, 200, 0], { gap: 25, wall: 1.2, uneven: 0.98, seed: 4 }).map((c, i) => {
  const edge = Math.min(200 - Math.abs(c.at[0]), -c.at[1], REF + c.at[1]), raw = c.shape.map((p) => sub(p, c.at)), reach = range(48, (j) => { const d = polar(1, (j / 48) * TAU); for (let k = 0; k < raw.length; k++) { const h = hit([0, 0], d, raw[k], raw[(k + 1) % raw.length]); if (h) return h.t; } return 8; }), rel = range(48, (j) => polar(range(5, (k) => reach[(j + k + 46) % 48]).reduce((a, b) => a + b, 0) / 5, (j / 48) * TAU)), area = Math.abs(rel.reduce((a, p, k) => { const q = rel[(k + 1) % rel.length]; return a + p[0] * q[1] - p[1] * q[0]; }, 0)) / 2;
  return { i, u: c.at[0] / 200, w: -c.at[1] / REF, ref: c.at, rel, area, r: Math.sqrt(area / Math.PI), k: (0.34 + 0.9 * hash(i, 3)) * (0.5 + 0.5 * smooth(part(edge, 8, 50))), edge };
}).filter((c) => c.edge > 11);
const HERO = [...CELLS].sort((a, b) => Math.hypot(a.ref[0] + 40, a.ref[1] + 210) - 30 * a.k - (Math.hypot(b.ref[0] + 40, b.ref[1] + 210) - 30 * b.k))[0]; HERO.k = 1.02;
const NEAR = CELLS.filter((c) => Math.hypot(c.ref[0] - HERO.ref[0], c.ref[1] - HERO.ref[1]) < 62), NEXT = NEAR.filter((c) => c !== HERO && c.ref[0] > HERO.ref[0]).sort((a, b) => Math.abs(a.ref[1] - HERO.ref[1]) - Math.abs(b.ref[1] - HERO.ref[1]) + 0.3 * (a.ref[0] - b.ref[0]))[0]; NEXT.k = 0.98;
/** How far each bubble fills its share of the dough, so that together they hold all the gas and no more. FACE: the whole cut side, less the skin. */
const FACE = 386 * 383;
const fill = (v) => keep(`z${v.toFixed(7)}`, () => { const f = clamp(1 - 0.9 / v, 0.02, 0.86), m = solve((m) => CELLS.reduce((a, c) => a + c.area * Math.min(0.965, m * c.k) ** 2, 0) - f * FACE, 0, 6); return { f, z: (c) => Math.min(0.965, m * c.k) }; });
/** One bubble at volume v: a round pinhole at first, pressed into flat walls by its neighbors as it fills up. q: 0 its own edge, 1 the middle of the wall. */
function bubble(S, F, c) {
  const o = at(S, c.u, c.w), sx = halfAt(-o[1]) / 200, sy = S.top(c.u) / REF, r = c.r * Math.sqrt(sx * sy), flat = 0.94 * smooth(part(F.f, 0.3, 0.68)), z = F.z(c);
  const point = (p, q = 0) => { const n = unit([p[0] * sx, p[1] * sy]); return add(o, P([n[0] * r, n[1] * r], [p[0] * sx, p[1] * sy], flat), lerp(z, 1, q)); };
  return { c, o, r: r * z, wall: r * (1 - z), point, shape: c.rel.map((p) => point(p)) };
}
const around = (c, v, w, h, dx = 0, dy = 0) => { const [x, y] = at(form(v), c.u, c.w); return [x - w / 2 + dx, y - h / 2 + dy, w, h]; };
/** What comes out of the oven, from how far the dough had risen when it went in. */
const baked = (v) => ({ v: v * lerp(lerp(1.16, 1.34, smooth(part(v, 1, 2.2))), 0.66, smooth(part(v, 2.55, 3.4))), sag: 84 * smooth(part(v, 2.7, 3.5)) });
function now(s, env) {
  const k = env.hands && env.since.bake < 1e6 ? clamp(env.since.bake / 6) : 0; if (!k) return { v: s.v, sag: 0, cook: s.cook, open: s.open };
  const b = baked(s.v), up = s.v * 1.1, late = smooth(part(k, 0.42, 0.85)); // it always swells a little first
  return { v: b.v > up ? lerp(s.v, b.v, smooth(part(k, 0.06, 0.6))) : lerp(lerp(s.v, up, smooth(part(k, 0.12, 0.42))), b.v, late), sag: b.sag * late, cook: smooth(part(k, 0.35, 1)), open: smooth(part(k, 0.55, 1)) };
}
const FULL = 3.18, wide = [-226, -572, 610, 594], up = [-226, -600, 505, 655];
/** One yeast cell in the wall of a bubble: where it sits, and where its gas goes. */
const yeastAt = (c, b, i) => { const seat = c.rel[Math.floor(((i + 0.3 + 0.4 * hash(c.i, i + 70)) / 3) * c.rel.length)]; return { y: b.point(seat, 0.72), to: P(b.o, b.point(seat), 0.3 + 0.4 * hash(i, c.i + 5)) }; };
const [YX, YY] = (() => { const b = bubble(form(1.08), fill(1.08), HERO); return range(3, (i) => yeastAt(HERO, b, i).y).sort((p, q) => q[0] - p[0])[0]; })();

export default {
  ask: "What makes bread rise?",
  live: true, still: 2,
  opening: { v: 1, cook: 0, oven: 0, gas: 0, line: 0, web: 0, open: 0, out: 0 },
  frame: wide, tall: up,
  title: { set: { v: FULL, cook: 1, open: 1 }, frame: [-698, -592, 1108, 692], tall: [-226, -560, 560, 590], at: "l", room: [0, 0, 1, 1] },
  beats: [
    { say: "Kneading flour and water folds in air. The air stays behind as millions of tiny bubbles.", at: "r", set: {}, frame: wide, tall: up },
    { say: "Yeast lives in the dough between them. It eats sugar from the flour and gives off a gas.", at: "br", flood: "dough", set: { v: 1.08 }, frame: [YX - 4.9, YY - 1.7, 7.6, 4.3], tall: [YX - 2.7, YY - 2.5, 4.4, 5.4] },
    { say: "Yeast cannot start a bubble. Its gas seeps through the wet dough until it meets one that is already there, and blows it up.", at: "bl", flood: "dough", set: { v: 1.7 }, frame: around(HERO, 1.7, 34, 19), tall: around(HERO, 1.7, 22, 26) },
    { say: "Long proteins from the flour lie around every bubble. They stretch like the skin of a balloon and keep the gas in.", at: "bl", flood: "dough", set: { v: 2.15, web: 1 }, frame: around(HERO, 2.15, 19, 10.5, 8, 0), tall: around(HERO, 2.15, 13, 15, 8, 0) },
    { say: "Two hours later the dough fills the pan. It began down at the line.", at: "r", set: { v: 2.4, line: 1 }, frame: wide, tall: up },
    { say: "All that was added\nis gas.", size: "l", at: "r", set: { v: 2.4, gas: 1, line: 1 }, frame: wide, tall: up },
    { say: "Heat swells the gas, and the loaf makes one last jump.", at: "l", flood: "edge", set: { v: FULL, cook: 0.55, oven: 1 }, frame: [-236, -560, 640, 700], tall: [-232, -700, 520, 850] },
    { say: "Then the walls between the bubbles set firm. They tear open, and the gas slips away through the holes.", at: "l", set: { v: FULL, cook: 1, open: 1 }, frame: [-222, -300, 178, 150], tall: [-232, -330, 160, 190] },
    { say: "Gas pushed the dough apart into thin walls. Heat made the walls hard before the gas got out, so the loaf stays tall.", at: "r", set: { v: FULL, cook: 1, open: 1, out: 1 }, frame: wide, tall: up },
  ],
  play: { say: "Pull the dough up by its top, then bake it. Try stopping early, and try going too far.", at: "r", flood: "edge", set: { v: 2.3, cook: 0, open: 0, oven: 1, out: 0 }, frame: [-226, -560, 620, 700], tall: [-232, -690, 520, 830] },
  handles: [{ key: "v", min: 1, max: 3.5, label: "How far the dough has risen", from: 10, value: (s, env) => { const v = now(s, env).v; return `It takes up ${v.toFixed(1)} times the room it began with. ${v < 1.6 ? "The dough lies low in the pan" : v < 2.7 ? "The dough is up near the rim" : "The dough stands far above the rim, and its walls are very thin"}`; }, at: (s, env) => { const n = now(s, env); return at(form(n.v, n.sag), 0, 1); }, drag: (p) => { let a = 1, b = 3.5; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (form(m).top(0) < -p[1]) a = m; else b = m; } return a; } }],
  buttons: [{ name: "bake", label: "Bake it", says: (s) => (s.v < 1.6 ? "The loaf comes out low and dense" : s.v < 2.7 ? "The loaf jumps up, turns brown and stands tall" : "The walls give way, and the loaf sinks in the middle"), from: 10, lasts: 6 }],
  thumb: 0, strip: [1, 3, 6, 8],
  draw(g, s, env) {
    const { look, t } = env, n = now(s, env), S = form(n.v, n.sag), F = fill(n.v), [x0, y0, x1, y1] = env.view, close = 1 - part(Math.max(x1 - x0, y1 - y0), 56, 84);
    if (s.oven > 0) oven(g, look, s.oven, env.view, t, env.hands ? n.cook : 1);
    // out: the pan drops away, and the loaf comes down after it onto its own shadow
    const drop = 900 * smooth(part(s.out, 0.3, 0.85)), land = 1 - smooth(part(s.out, 0.55, 1)), pan = (which) => { if (s.out < 0.999) g.with({ at: [0, drop] }, () => tin(g, look, which)); };
    const cast = (at, a, w, y, touch = 1) => g.with({ at, alpha: a }, () => g.poly([[-w, y], [w - 14, y], add([w - 14, y], D), add([330, 12], D, 0.95), [262, 14]], { fill: mix(look.ground, look.shadow, 0.34) }).line([[-w, y + 1], [w, y + 1]], { stroke: look.edge, thick: 4, alpha: 0.5 * touch }));
    if (s.oven < 1) { if (s.out < 0.999) cast([0, drop], 1 - s.oven, 186, 6); if (s.out > 0.55) cast([420 * land, 620 * land], 1 - s.oven, 164, 0, 1 - part(land, 0, 0.08)); }
    pan("back"); body(g, look, S, n.cook, false, RIM - drop); pan("side"); body(g, look, S, n.cook, true, RIM - drop);
    // the cut face: crust outside, crumb inside
    const crust = crustAt(look, n.cook), crumb = mix(shade(look.dough, 0.22), mix(look.white, look.dough, 0.22), n.cook), rings = n.cook > 0.02 && close < 1 ? range(15, (i) => i * 0.8) : [0, 5];
    rings.forEach((d, i) => { const k = i / (rings.length - 1); g.poly(outline(S, d), { fill: k < 1 ? mix(crust, crumb, k ** 0.7 * 0.9) : crumb, ...(i ? {} : { stroke: look.edge, width: 1.5 }) }); });
    if (close > 0) flour(g, look, S, F, close);
    const deep0 = mix(shade(mix(look.dough, look.crust, 0.34), -0.12), mix(look.dough, look.crust, 0.52), n.cook), floor0 = mix(shade(look.dough, -0.1), shade(look.dough, 0.06), n.cook), line = mix(shade(look.dough, -0.6), shade(look.dough, -0.42), n.cook);
    g.with({ clip: outline(S, 7) }, () => {
      for (const c of CELLS) {
        const b = bubble(S, F, c); if (b.o[0] + b.r * 1.5 < x0 || b.o[0] - b.r * 1.5 > x1 || b.o[1] + b.r * 1.5 < y0 || b.o[1] - b.r * 1.5 > y1) continue;
        // cut bubbles are hollows: the near edge, up on the left, throws its shadow into them
        // when the gas is shown, it fills them from the bottom of the pan up
        const big = b.r / g.px > 22, shape = big ? through(b.shape, 3, true) : b.shape, k = smooth(part(s.gas, 0.6 * c.w, 0.6 * c.w + 0.3 + 0.1 * hash(c.i, 8))), deep = mix(deep0, shade(look.yolk, -0.42), k), floor = mix(floor0, shade(look.yolk, 0.1), k), rise = add(b.o, LIT, b.r * 0.85), low = add(b.o, LIT, -b.r * 1.05);
        g.poly(shape, { fill: g.linear(rise, low, [[0, deep], [0.6, mix(deep, floor, 0.45)], [1, floor]]) }).with({ clip: shape }, () => {
          g.poly(shape.map((p) => add(p, LIT, -b.r * 0.2)), { fill: g.linear(rise, low, [[0, mix(deep, floor, 0.35)], [0.45, floor], [1, shade(floor, 0.3)]]) });
          if (b.r / g.px > 9) g.line(shape.map((p) => [p, unit(sub(p, b.o))]).filter(([, d]) => dot(d, LIT) < -0.45).sort((p, q) => dot(p[1], perp(LIT)) - dot(q[1], perp(LIT))).map(([p]) => P(p, b.o, 0.055)), { stroke: mix(look.white, floor, 0.25), thick: Math.min(b.r * 0.07, 5 * g.px), alpha: 0.75, cap: "round" });
          if (n.open > 0 && b.r > 3.4) tears(g, look, b, n.open);
        }).poly(shape, { stroke: line, width: 0.9 + 0.5 * part(b.r / g.px, 40, 160) });
      }
    });
    if (close > 0) alive(g, look, S, F, close, t, s.web);
    pan("front");
    if (s.line > 0) { const L = form(1), top = crownOf(L), pen = { width: 3.4, cap: "butt" }; g.with({ clip: [[-260, -400], [lerp(-260, 260, s.line), -400], [lerp(-260, 260, s.line), 40], [-260, 40]] }, () => g.line(top, { stroke: look.white, ...pen, width: 8 }).line(top, { stroke: look.edge, ...pen })); }
  },
  notes: {
    answer: "Gas makes bread rise. Kneading folds tiny air bubbles into dough. Yeast eats sugar and gives off carbon dioxide, which seeps into the bubbles and blows them up. Stretchy gluten walls hold it in. In the oven hot gas and steam swell the bubbles once more, then heat sets the walls. Filling dough with gas is called leavening.",
    meet: [["Pancakes and cakes", "Baking powder does the job of yeast in minutes. It is a dry acid and a dry base that make carbon dioxide once they get wet and warm."], ["Puff pastry", "It has no yeast and no baking powder. Water in the thin layers of dough turns to steam and pushes them apart."], ["Flatbread", "Pita is rolled so thin that it sets top and bottom almost at once. Steam caught between the two sides blows the whole bread up like one big bubble."], ["Knocking back", "Bakers press risen dough down and let it rise again. Folding splits large bubbles into many small ones, which gives a finer crumb."]],
    number: ["3/4", "About how much of a sandwich loaf is empty space. Squeeze a slice in your fist and you hold the bread that was there."],
    wrong: ["Yeast fills dough with new bubbles.", "Yeast makes the gas, not the bubbles. The gas needs a bubble to go into, and those were folded in when the dough was mixed and kneaded."],
    about: { name: "Leavening agent", wiki: "https://en.wikipedia.org/wiki/Leavening_agent" }, see: ["cooking/gluten", "cooking/foam", "cooking/fermentation", "cooking/starch-swelling"],
  },
};
/** The dough or crust running back from the cut face. over: only what stands above the rim, painted again on top of the side of the tin. */
function body(g, look, S, cook, over, rim) {
  if (over && S.c < rim - 2) return; const low = Math.max(0, Math.min(S.c, rim - 4)), line = [[-halfAt(S.c), -low], ...crownOf(S), ...range(16, (i) => { const knee = Math.max(low, Math.min(S.c, 22)), y = i < 8 ? lerp(S.c, knee, (i + 1) / 8) : lerp(knee, low, Math.sin(((i - 7) / 8) * (Math.PI / 2))); return [halfAt(y), -y]; })], deep = crustAt(look, cook), quads = [];
  for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], e = sub(b, a); if (e[0] * D[1] - e[1] * D[0] < 0) quads.push([a, b, unit([e[1], -e[0]])]); }
  if (!over) g.poly(outline(S).map((p) => add(p, D)), { fill: shade(deep, rim < 60 ? -0.46 : -0.2), stroke: look.edge, width: 1.3 });
  if (!quads.length) return; const first = quads[0][0], last = quads.at(-1)[1], face = [...quads.map((q) => q[0]), last];
  for (const [a, b, n] of quads) { const c = shade(deep, 0.42 * dot(n, LIT) - 0.12), paint = g.linear(a, add(a, D), [[0, shade(c, 0.1)], [1, shade(c, -0.1)]]); g.poly([a, b, add(b, D), add(a, D)], { fill: paint, stroke: paint, width: 1.2 }); }
  g.with({ clip: [...face, ...[...face].reverse().map((p) => add(p, D))] }, () => { for (let i = 0; i < 90; i++) { const u = lerp(-0.97, 0.97, hash(i, 51)), p = add(at(S, u, 1), D, hash(i, 53)), r = 2 + 8 * hash(i, 54) ** 2; if (i < 56) g.ellipse(p, r * 1.4, r * 0.8, { fill: i % 3 ? shade(deep, -0.3) : shade(look.yolk, -0.05), alpha: 0.34 * cook }, -0.5); else g.circle(p, 0.8 + r * 0.16, { fill: look.white, alpha: 0.7 }); } });
  g.line([first, add(first, D)], { stroke: look.edge, width: 1.5 }).line([last, add(last, D)], { stroke: look.edge, width: 1.5 }).line(face.map((p) => add(p, D)), { stroke: look.edge, width: 1.5 });
}
/** The loaf tin: folded sheet iron with a wire rolled into its rim. */
function tin(g, look, which) {
  const L = [[-186, 5], [-209, -RIM]], R = [[186, 5], [209, -RIM]], back = (p) => add(p, D), rim = (a, b) => g.line([a, b], { stroke: look.edge, thick: 12.5, cap: "round" }).line([a, b], { stroke: shade(look.iron, 0.16), thick: 9.5, cap: "round" }).line([add(a, [-1.4, -2.2]), add(b, [-1.4, -2.2])], { stroke: shade(look.iron, 0.75), thick: 1.8, cap: "round" });
  if (which === "back") { g.poly([...L, back(L[1]), back(L[0])], { fill: g.linear(L[1], back(L[1]), [[0, shade(look.iron, -0.3)], [1, shade(look.iron, -0.05)]]), stroke: look.edge, width: 1.3 }).poly([back(L[0]), back(L[1]), back(R[1]), back(R[0])], { fill: g.linear(back(L[1]), back(R[0]), [[0, shade(look.iron, 0.06)], [1, shade(look.iron, 0.34)]]), stroke: look.edge, width: 1.3 }); rim(L[1], back(L[1])); rim(back(L[1]), back(R[1])); g.rect(-184, -26, 368, 27, { fill: shade(look.iron, -0.35) }); }
  if (which === "side") { const q = [...R, back(R[1]), back(R[0])]; g.poly(q, { fill: g.linear(R[1], add(R[0], D), [[0, shade(look.iron, 0.12)], [0.5, look.iron], [1, shade(look.iron, -0.3)]]), stroke: look.edge, width: 1.5 }); g.line([[0.16, 0.2, 0.84, 0.2], [0.16, 0.8, 0.84, 0.8]].map(([a, y, b]) => [add(P(R[0], R[1], y), D, a), add(P(R[0], R[1], y), D, b)]), { stroke: shade(look.iron, 0.4), width: 1.2, alpha: 0.8 }); rim(R[1], back(R[1])); }
  if (which === "front") { const cut = [[-209, -RIM], [-186, 6], [186, 6], [209, -RIM], [203.5, -RIM], [181, 0], [-181, 0], [-203.5, -RIM]]; g.poly(cut, { fill: shade(look.iron, 0.4), stroke: look.edge, width: 1.3 }); for (const e of [-1, 1]) g.circle([e * 208, -RIM], 7.4, { fill: shade(look.iron, 0.4), stroke: look.edge, width: 1.3 }).circle([e * 208, -RIM], 3.6, { fill: shade(look.iron, 0.8), stroke: look.edge, width: 1 }); }
}
/** Where a wall has torn: an opening with a ragged lip, into the next bubble along. */
function tears(g, look, b, k) {
  const m = hash(b.c.i, 61) < 0.44 ? 0 : 1;
  for (let i = 0; i < m; i++) {
    const id = b.c.i * 3 + i, own = smooth(part(k, 0.25 * hash(id, 62), 0.6 + 0.4 * hash(id, 63))); if (own < 0.01) continue;
    const a = TAU * hash(b.c.i, 64) + i * 2.7, p = add(b.o, polar(b.r * 0.34, a)), r = b.r * (0.26 + 0.2 * hash(id, 65)) * own, lip = (o, e) => range(30, (j) => { const v = (j / 30) * TAU, q = r * e * (1 + 0.16 * Math.sin(v * 2 + id) + 0.1 * Math.sin(v * 3 + id * 2) + 0.05 * Math.sin(v * 7 + id)); return add(o, [Math.cos(v) * q, Math.sin(v) * q * 0.82]); });
    const hole = lip(p, 1); g.poly(lip(add(p, LIT, -r * 0.1), 1.06), { fill: shade(look.dough, 0.5) }).poly(hole, { fill: g.linear(add(p, LIT, r), add(p, LIT, -r), [[0, shade(mix(look.dough, look.crust, 0.6), -0.42)], [1, mix(look.dough, look.crust, 0.42)]]), stroke: shade(look.crust, -0.2), width: 0.8, alpha: 0.95 });
  }
}
const NEARBY = NEAR.map((c) => ({ c, seeds: range(26, (i) => { const j = Math.floor(((i + 0.8 * hash(i, c.i)) / 26) * c.rel.length) % c.rel.length; return { p: c.rel[j], q: 0.1 + 0.85 * hash(i, c.i + 1), r: 0.35 + 0.55 * hash(i, c.i + 2) ** 1.5, a: TAU * hash(i, c.i + 3) }; }) }));
/** Too close to see from the table: grains of starch in the wet dough. */
function flour(g, look, S, F, a) {
  const pale = mix(look.dough, look.white, 0.5), [x0, y0, x1, y1] = g.env.view;
  g.with({ alpha: a }, () => { for (const n of NEARBY) { const b = bubble(S, F, n.c); for (const [i, q] of n.seeds.entries()) { const p = b.point(q.p, q.q); if (p[0] < x0 - 2 || p[0] > x1 + 2 || p[1] < y0 - 2 || p[1] > y1 + 2) continue; grain(g, look, { at: p, r: q.r * 0.92, color: pale, seed: n.c.i * 26 + i }); } } });
}
/** Yeast in the walls, the sugar it eats, the gas it gives off, and the proteins that hold the gas in. */
function alive(g, look, S, F, a, t, web) {
  g.with({ alpha: a }, () => {
    const all = NEARBY.map((n) => ({ ...n, b: bubble(S, F, n.c) })), [x0, y0, x1, y1] = g.env.view, seen = (p, m) => p[0] > x0 - m && p[0] < x1 + m && p[1] > y0 - m && p[1] < y1 + m, sweet = 1 - part(g.px, 0.016, 0.022);
    if (web > 0) for (const { c, b } of all) for (const [j, q] of [[0, 0.16], [1, 0.46], [2, 0.78]]) for (let k = 0; k < 2; k++) { // long chains, still a little crimped, lying side by side round the bubble
      const N = c.rel.length, from = (k / 2 + 0.23 * j + 0.1 * hash(c.i, k)) * N, u = smooth(part(web, 0.1 * (j + k), 0.7 + 0.1 * (j + k))); if (u < 0.02) continue;
      const line = through(upto(range(44, (i) => { const f = from + (i / 43) * N * 0.56, n = Math.floor(f), p = b.point(P(c.rel[n % N], c.rel[(n + 1) % N], f - n), q); return add(p, unit(sub(p, b.o)), 0.1 * Math.sin(i * 1.15 + k * 2 + j * 1.7)); }), u), 4); if (!line.some((p) => seen(p, 1))) continue;
      g.line(line, { stroke: look.edge, thick: 0.17 + 2.6 * g.px, cap: "round" }).line(line, { stroke: look.white, thick: 0.17, cap: "round" }).line(line.map((p) => add(p, LIT, -0.045)), { stroke: mix(look.white, look.dough, 0.6), thick: 0.05, cap: "round" });
    }
    for (const { c, b } of all) for (let i = 0; i < 3; i++) { // the yeast
      const { y, to } = yeastAt(c, b, i); if (!seen(y, b.r + 2)) continue; const way = unit(sub(to, y));
      if (sweet > 0) for (let k = 0; k < 5; k++) { const tau = (t * 0.075 + k / 5 + hash(c.i, i + 30)) % 1, a0 = Math.atan2(-way[1], -way[0]) + 1.5 * spread(k, c.i + i), p = add(y, polar(lerp(3.1, 0.2, tau), a0 + 0.35 * Math.sin(tau * 5 + k))); ring(g, look, { at: p, r: 0.115, rot: tau * 4 + k, alpha: sweet * Math.min(1, tau * 6) }); }
      for (let k = 0; k < 4; k++) { const tau = (t * 0.13 + k / 4 + hash(c.i, i)) % 1, p = add(P(y, to, tau), perp(way), 0.22 * Math.sin(tau * 9 + k + i)); gas(g, look, p, 0.17 * Math.min(1, (1 - tau) * 9)); }
      const turned = TAU * hash(c.i, i + 80), seed = c.i + i; microbe(g, look, { at: y, r: 0.44, rot: turned, kind: "yeast", t, seed, hairs: false });
      if (sweet > 0) g.with({ at: y, rot: turned + 0.12 * Math.sin(t * 3 + seed), alpha: sweet }, () => { // its store of water, and the scar where an earlier bud came away
        g.circle([-0.1, 0.07], 0.17, { fill: shade(look.leaf, 0.3), stroke: shade(look.leaf, -0.4), width: 1.1, alpha: 0.8 }); g.ellipse([-0.33, 0.13], 0.035, 0.075, { stroke: shade(look.leaf, -0.55), width: 1.6 }, 0.35); });
    }
    for (const { c, b } of all) { const room = (b.r / 8) ** 2 * 26; if (seen(b.o, b.r)) for (let i = 0; i < 40; i++) { const k = clamp(room - i); if (k <= 0) break; const w = 0.35 + 0.3 * hash(i, c.i); gas(g, look, add(b.o, [b.r * 0.8 * Math.sin(t * w + TAU * hash(i, c.i + 1)) * Math.sqrt(hash(i, 90)), b.r * 0.8 * Math.cos(t * w * 0.83 + TAU * hash(i, c.i + 2)) * Math.sqrt(hash(i, 91))]), 0.17 * k); } }
  });
}
/** A bit of gas, much bigger than life. */
const gas = (g, look, p, r) => { if (r > 0.004) g.circle(p, r, { fill: g.radial(p, r, [[0, shade(look.yolk, 0.45)], [0.6, look.yolk], [1, shade(look.yolk, -0.22)]], add(p, LIT, r * 0.4)), stroke: look.edge, width: 1.1 }); };
/** Inside the oven: a wire rack, and the element glowing under it. */
function oven(g, look, k, [x0, y0, x1, y1], t, on = 1) {
  g.with({ alpha: k }, () => { g.flood(look.edge); const y = 112, glow = (0.93 + 0.07 * Math.sin(t * 1.7)) * lerp(0.55, 1, on); g.poly([[x0 - 9, y - 330], [x1 + 9, y - 330], [x1 + 9, y1 + 9], [x0 - 9, y1 + 9]], { fill: g.linear([0, y - 330], [0, y], [[0, alpha(look.heat, 0)], [1, alpha(look.heat, 0.34 * glow)]]) });
    g.line([[x0 - 9, y], [x1 + 9, y]], { stroke: shade(look.heat, -0.3), thick: 17 }).line([[x0 - 9, y - 1], [x1 + 9, y - 1]], { stroke: mix(look.heat, look.yolk, 0.45), thick: 10 }).line([[x0 - 9, y - 2.5], [x1 + 9, y - 2.5]], { stroke: look.butter, thick: 3, alpha: glow }); });
  g.with({ at: [-(1 - smooth(part(k, 0.45, 1))) * Math.max(x1 - x0 + 900, 1540 - x0), 0] }, () => { const wire = (a, b, w) => g.line([a, b], { stroke: look.edge, thick: w + 3 }).line([a, b], { stroke: shade(look.iron, 0.3), thick: w }).line([add(a, [0, -w * 0.25]), add(b, [0, -w * 0.25])], { stroke: shade(look.iron, 0.8), thick: w * 0.25 }); for (let x = -1100; x < 1200; x += 62) wire([x, 12], add([x, 12], D, 1.2), 4); wire(add([-1300, 12], D, 1.2), add([1200, 12], D, 1.2), 6); wire([-1300, 12], [1300, 12], 8); });
}
