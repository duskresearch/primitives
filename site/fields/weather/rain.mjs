import { TAU, clamp, hash, lerp, mod, part, phase, polar, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cloud, drop, house, land, onLand, person, tree, wind } from "./parts.mjs";

// Inside the cloud 1 unit is a hundredth of a millimeter, so a cloud drop has a radius of 1 and everything keeps its true size.
// Below y = -300 the drawing is a country, where people and houses are not to that scale.
const Y0 = -1200, HAIR = 7, LAND = -128, GO = (d) => 560 * (1 - (1 - d) ** 1.7); // GO: how far the pieces come down with us
/** The speed of a falling drop in meters a second (r in units): Atlas, Srivastava and Sekhon 1973, and 4 m/s per millimeter when small. */
const speed = (r) => { const d = r * 0.02; return d < 0.5 ? 4 * d : 9.65 - 10.3 * Math.exp(-0.6 * d); };
/** How flat a drop is, from its measured height over width (Pruppacher and Beard 1970), as the drawing's flat number. */
const flatness = (r) => { const q = clamp(1.03 - 0.062 * r * 0.02, 0.4, 1); return clamp((2 * (1 - q)) / (0.56 + 0.32 * q), 0, 1.1); };

export default {
  ask: "How does a cloud turn into rain?",
  live: true, still: 3.1,
  opening: { r: 1, hair: 0, hx: 2.6, hero: 1, drop: 0, quiet: 0, air: 0, tell: 0 },
  frame: [-21, Y0 - 14, 44, 28], tall: [-14, Y0 - 22, 29, 44],
  title: { flood: "night", set: { hero: 0, hx: 6.9 }, frame: [-350, Y0 - 250, 700, 440], tall: [-300, Y0 - 420, 600, 820] },
  beats: [
    { say: "These are cloud drops, floating beside a human hair. Each weighs so little that the air almost holds it up. In still air one would need about a day to sink a single kilometer.", at: "r", flood: "night", set: { r: 1, hair: 1, hx: 2.57, quiet: 1 } },
    { say: "This is a warm cloud, with no ice in it. Some drops are a little larger. Larger drops fall faster, so they catch up with the ones below and swallow them.", at: "bl", flood: "night", set: { r: 3.4, hair: 1, hx: 3.05 }, frame: [-24, Y0 - 24, 48, 34], tall: [-18, Y0 - 34, 36, 54] },
    { say: "Every catch makes the drop wider and faster, so it sweeps up still more. (Real ones float much farther apart.)", at: "r", flood: "night", set: { r: 17, hair: 1, hx: 4.13, quiet: 1 }, frame: [-96, Y0 - 104, 190, 142], tall: [-74, Y0 - 128, 148, 210] },
    { say: "A million cloud drops make one raindrop.", size: "l", at: "bl", flood: "night", set: { r: 100, hair: 1, hx: 5.23 }, frame: [-240, Y0 - 150, 480, 290], tall: [-205, Y0 - 230, 410, 480] },
    { say: "A raindrop is not shaped like a tear. As it falls, air pushes up on it from below. A large drop is flattened underneath, like a bun.", at: "l", flood: "night", set: { r: 225, hx: 6.9, air: 1, quiet: -1 }, frame: [-370, Y0 - 330, 740, 640], tall: [-310, Y0 - 430, 620, 830] },
    { say: "Past about 6 millimeters (a quarter of an inch) the air blows it open like a parachute.", at: "r", flood: "night", set: { r: 325, hx: 6.9, air: 1, quiet: 1 }, frame: [-590, Y0 - 560, 1180, 860], tall: [-480, Y0 - 660, 960, 1080] },
    { say: "Then it bursts, and the pieces fall as smaller drops. That is why rain never comes down in lumps.", at: "bl", flood: "night", set: { r: 350, hx: 6.9 }, frame: [-620, Y0 - 560, 1240, 760], tall: [-540, Y0 - 700, 1080, 1100] },
    { say: "Alone, a cloud drop is too light to come down. A million of them, joined, are heavy enough to fall.", at: "tl", flood: "night", set: { r: 350, hx: 6.9, drop: 1 }, frame: [-104, -160, 226, 172], tall: [-21, -152, 97, 172] },
  ],
  play: { say: "Pull the edge of the drop to make it grow. Find the size where the air tears it apart.", at: "l", flood: "night", set: { r: 215, tell: 1, hx: 6.9, drop: 0, quiet: -1 }, frame: [-540, Y0 - 510, 1090, 960], tall: [-500, Y0 - 640, 1000, 1080], room: [0.31, 0.07, 1, 1] },
  handles: [{ key: "r", min: 20, max: 350, label: "Radius of the drop, in hundredths of a millimeter", from: 9, value: (s) => (shape(s.r).pop > 0.4 ? "Too large. The air has torn it apart" : `${(s.r * 0.02).toFixed(1)} millimeters wide, as much water as ${(+(s.r ** 3).toPrecision(2)).toLocaleString("en-US")} cloud drops, falling at ${Math.round(speed(s.r) * 3.6)} kilometers an hour`), at: (s) => { const o = shape(s.r); return [o.W, Y0 + o.edge]; }, drag: (p) => { let a = 20, b = 350; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (shape(m).W < p[0]) a = m; else b = m; } return a; } }],
  draw(g, s, env) {
    const { look, view: v } = env, t = env.t;
    if (v[3] > -420) country(g, look, t, v);
    if (v[1] > -131) return;
    const deep = look.night, dark = [[v[0], v[1]], [v[2], v[1]], [v[2], Math.min(v[3], -168)], [v[0], Math.min(v[3], -168)]];
    if (v[1] < -168) g.rect(v[0] - 5, v[1] - 5, v[2] - v[0] + 10, Math.min(v[3] + 5, -168) - v[1] + 5, { fill: deep });
    if (v[3] > -168.5) g.rect(v[0] - 5, -168.5, v[2] - v[0] + 10, 37.5, { fill: g.linear([0, -168], [0, -131], [[0, deep], [0.4, alpha(deep, 0.72)], [1, alpha(deep, 0)]]) });
    if (v[1] > -174) return;
    g.with({ clip: dark }, () => {
      const lit = clamp((Y0 + 900 - v[1]) / 600), at = [lerp(v[0], v[2], 0.32), lerp(v[1], v[3], 0.12)]; if (lit > 0) g.rect(v[0], v[1], v[2] - v[0], v[3] - v[1], { fill: g.radial(at, (v[2] - v[0]) * 0.75, [[0, alpha(look.storm, 0.5 * lit)], [1, alpha(look.storm, 0)]]) });
      const o = shape(s.r), H = { ...shape(212), y: Y0 + 1100 * s.hero ** 1.6, back: phase(s.hero, 0.06, 0.4) };
      swept(g, look, o, v);
      mist(g, look, s.hero < 0.95 ? H : { ...o, y: Y0 + GO(s.drop), back: s.drop > 0 ? 1 : 0 }, s, t, v, clamp((-330 - v[1]) / 300));
      const far = -Math.exp(s.hx); if (s.hair > 0 && far > v[0] - 40) hair(g, look, far, v);
      if (s.air > 0) airflow(g, look, o, s.air, t);
      falling(g, look, s.r, o, Y0 + GO(s.drop));
      if (s.hero < 0.95) falling(g, look, 212, H, H.y);
      if (s.tell > 0) {
        const y = Y0 - Math.max(o.top, 40) - 18 * g.px, ok = s.tell * (1 - part(o.pop, 0, 0.25)), no = s.tell * part(o.pop, 0.5, 0.9), quiet = mix(look.cloud, look.ground, 0.5), low = Y0 + s.r * 1.02;
        g.label(`${(+(s.r ** 3).toPrecision(2)).toLocaleString("en-US")} cloud drops`, [0, y - 26 * g.px], { size: 24, serif: true, color: look.cloud, alpha: ok }).label(`${(s.r * 0.02).toFixed(1)} mm wide, falling at ${Math.round(speed(s.r) * 3.6)} km/h (${Math.round(speed(s.r) * 2.237)} mph)`, [0, y], { size: 15, color: quiet, alpha: ok });
        g.label("Too large. It breaks.", [0, low], { size: 24, serif: true, color: look.cloud, alpha: no });
      }
    });
  },
  notes: {
    answer: "In a warm cloud, its tiny drops bump into each other and join. A cloud drop is so small that it hardly falls at all. A slightly larger one falls faster, catches those below it and grows, which makes it faster still. After about a million have joined, it is a raindrop, heavy enough to reach the ground.",
    meet: [["A small summer cloud", "One about a kilometer across holds roughly 500 metric tons of water. It stays up because that water is spread over so many tiny drops."], ["Big first drops", "The first drops of a shower are often the largest. They fall fastest, so they arrive before the rest."], ["Cold clouds", "Over land outside the tropics nearly all rain starts as ice. Snowflakes form high up, fall, and melt into rain on the way down."], ["Rain radar", "Radar can tell large drops from small ones because large ones are flat, so a wave lying on its side comes back from them stronger than an upright one."]],
    number: ["1,000,000", "About how many cloud drops it takes to make one raindrop 2 millimeters wide. It is 100 times as wide, and 100 × 100 × 100 is a million."],
    wrong: ["Raindrops are shaped like tears.", "Small ones are round. Large ones are flat underneath, because the air they fall through pushes up on them."],
    about: { name: "Rain", wiki: "https://en.wikipedia.org/wiki/Rain" }, see: ["weather/cloud", "weather/thunderstorm", "motion/free-fall"],
  },
};

/** The outline of a drop of radius r: a ball, then a bun, then a bag held open by a thick rim, then a ring of pieces. */
function shape(r) {
  const f = flatness(r), bag = phase(r, 288, 326), pop = part(r, 328, 350), W = lerp(r * (1 + 0.16 * f), r * 1.24, bag) * (1 + 0.05 * smooth(pop)), up = lerp(r * (1 - 0.06 * f), r * 1.24, bag), low = lerp(r * (1 - 0.5 * f), -r * 1.17, bag);
  return { r, f, bag, pop, W, up, low, top: up, edge: 0 };
}
/** The path a falling drop has swept clean, above it. */
function swept(g, look, o, v) {
  if (o.r < 2.2 || o.r > 95) return; const a = clamp((o.r - 2.2) / 1.2) * (1 - phase(o.r, 24, 95)), y1 = Y0, w = o.W; if (v[1] < y1) g.poly([[-w, y1], [w, y1], [w * 1.0, v[1] - 5], [-w * 1.0, v[1] - 5]], { fill: g.linear([0, y1], [0, y1 - (v[3] - v[1])], [[0, alpha(shade(look.night, -0.35), 0.62 * a)], [1, alpha(shade(look.night, -0.35), 0)]]) });
}
/** Cloud drops at their true size. They hang in layers. From farther off, only some of them are drawn. */
function mist(g, look, o, s, t, v, all) {
  if (all <= 0) return; const still = g.env.tall ? 0 : s.quiet;
  const wide = Math.max(v[2] - v[0], 1.3 * (v[3] - v[1])), body = mix(look.ground, look.cloud, 0.45), c = g.ctx;
  for (let k = 0; k < 7; k++) {
    const cell = 7.5 * 2 ** k, show = clamp((cell * 27) / wide - 0.55) * clamp(4.6 - (cell * 5) / wide), few = clamp(show) * all; if (few <= 0) continue;
    const go = t * cell * 0.1 * (1 + k * 0.8), j0 = Math.floor((v[1] + go) / cell) - 1, j1 = Math.ceil((v[3] + go) / cell) + 1, i0 = Math.floor(v[0] / cell) - 1, i1 = Math.ceil(v[2] / cell) + 1; if ((i1 - i0) * (j1 - j0) > 2400) continue;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const n = i * 157 + j * 7919 + k * 31, x = (i + 0.12 + 0.76 * hash(n, 1)) * cell, y = (j + 0.12 + 0.76 * hash(n, 2)) * cell - go, q = (0.72 + 0.6 * hash(n, 3)) * smooth(few); if (hash(n, 4) > 0.9) continue;
      // swallowed: anything the drop has met or passed
      const reach = o.W + q, room = Math.abs(x) - reach; let live = 1; if (o.r > 1.6 && room < 0 && y < o.y + o.r) { const under = o.bag > 0.5 ? o.y : o.y + Math.max(0, o.low) * Math.sqrt(Math.max(0, 1 - (x / o.W) ** 2)); live = clamp((y - under + q) / (q * 2)); if (o.back && y < o.y - o.up) live = Math.max(live, o.back); } else if (o.r <= 1.6 && Math.hypot(x, y - Y0) < 3) live = 0;
      if (still) { const fx = (x - v[0]) / (v[2] - v[0]), fy = (y - v[1]) / (v[3] - v[1]), side = still > 0 ? clamp((fx - 0.6) / 0.05) : clamp((0.4 - fx) / 0.05); live *= 1 - Math.abs(still) * side * clamp((fy - 0.36) / 0.06) * clamp((0.68 - fy) / 0.06); } // leave the words in peace
      if (live <= 0) continue; const px = q / g.px;
      if (px > 7) { drop(g, look, { at: [x, y], r: q * live }); g.circle([x, y], q * live, { stroke: shade(look.ground, 0.35), width: 1.2, alpha: 0.75 }); }
      else { if (k > 2) g.line([[x, y], [x, y + cell * 0.028 * k]], { stroke: g.linear([x, y], [x, y + cell * 0.028 * k], [[0, alpha(body, 0.6)], [1, alpha(body, 0)]]), width: Math.max(1, px * 1.6), alpha: live }); g.circle([x, y], Math.max(q, 0.9 * g.px * smooth(few)) * live, { fill: body, alpha: 0.9 }); }
    }
  }
}
/** A human hair, 0.07 mm thick, with the overlapping scales every hair has. */
function hair(g, look, hx, v) {
  const h = HAIR / 2, X = (y) => { const k = (y - Y0) / 60; return hx + 3.4 * k + 9 * Math.sin(k * 0.55) * Math.min(1, Math.abs(k)); }, y0 = Math.max(v[1] - 8, Y0 - 1400), y1 = v[3] + 8, P = range(71, (i) => { const y = lerp(y0, y1, i / 70); return [X(y), y]; }), c = mix(look.soil, look.sun, 0.12), near = HAIR / g.px > 40;
  g.line(P, { stroke: shade(look.night, -0.5), thick: HAIR + 2.4 * g.px, cap: "butt" }); for (const [d, w, q] of [[0, 1, shade(c, -0.42)], [-0.06, 0.82, shade(c, -0.18)], [-0.12, 0.6, c], [-0.19, 0.34, shade(c, 0.3)], [-0.23, 0.12, shade(c, 0.62)]]) g.line(P.map(([x, y]) => [x + d * HAIR, y]), { stroke: q, thick: HAIR * w, cap: "butt" });
  if (!near) return; const j0 = Math.floor(y0 / 1.15); g.line(range(Math.ceil((y1 - y0) / 1.15), (i) => { const n = i + j0, y = (n + 0.5 * hash(n, 5)) * 1.15, a = -h * (n % 3 ? 1 : 0.3 + 0.6 * hash(n, 6)), b = h * (n % 2 ? 1 : 0.2 + 0.7 * hash(n, 7)); return range(12, (k) => { const u = lerp(a, b, k / 11); return [X(y) + u, y + 0.42 * (1 - (u / h) ** 2) + 0.16 * Math.sin(u * 2.3 + n * 1.7) + 0.05 * Math.sin(u * 6 + n)]; }); }), { stroke: shade(c, -0.6), width: 1.3, alpha: 0.7 });
}
/** Air streaming up around the drop: lines of flow past a round body. */
function airflow(g, look, o, a, t) {
  const R = o.W * 1.02, cx = Y0, H = o.r * 2.5; for (const [i, q] of [0.1, 0.34, 0.62].entries()) for (const k of [-1, 1]) {
    const psi = q * R, path = range(44, (n) => { const y = lerp(H, -H, n / 43); let lo = 0, hi = R * 6; for (let m = 0; m < 26; m++) { const x = (lo + hi) / 2, d = x * x + y * y; if (d < R * R || x * (1 - (R * R) / d) < psi) lo = x; else hi = x; } return [k * (lo + hi) / 2, cx + y]; });
    wind(g, look, path, { t, n: 3, long: 0.26, speed: 0.11, thick: o.r * 0.035, color: mix(look.ground, look.cloud, 0.3), alpha: 0.85 * a, seed: i * 2 + (k > 0 ? 1 : 0) });
  }
}
/** The drop we follow, from a ball to a burst bag. */
function falling(g, look, r, o, cy) {
  const pale = shade(look.cloud, 0.5), line = shade(look.ground, 0.3), { bag, pop, W, up, low, f } = o, near = r / g.px; if (near < 0.4) return;
  if (bag <= 0) { const S = range(96, (i) => { const n = (i / 96) * TAU, k = Math.sin(n); return [Math.cos(n) * W, cy + k * (k > 0 ? low : up)]; }); body(g, look, S, r, W, up, low, cy, 1); g.poly(S, { stroke: line, width: 1.8 }); return; }
  const Y0 = cy;
  const w = mix(look.sea, look.ground, 0.38), T = r * 0.2 * smooth(part(bag, 0.25, 1)), S = (e) => range(96, (i) => { const n = (i / 96) * TAU, k = Math.sin(n), x = Math.cos(n); return [x * W * (k < 0 ? lerp(1, 1 + 0.1 * (-k) * (1 + k) * 4, bag) : lerp(1, 0.94, bag)) * e, Y0 + (k > 0 ? k * low : k * up)]; });
  const ring = (a, b) => range(41, (i) => { const n = lerp(a, b, i / 40); return [Math.cos(n) * W, Y0 + Math.sin(n) * W * 0.17 * bag]; }), keep = 1 - smooth(part(pop, 0, 0.55));
  const thick = T * (1 - 0.94 * smooth(part(pop, 0.2, 0.8))), rope = (a, b, k) => { if (T <= 0.5 || pop >= 0.95) return; const P = ring(a, b); g.line(P, { stroke: line, thick: thick + 3 * g.px, cap: "round" }).line(P, { stroke: shade(w, k), thick, cap: "round" }).line(P.map(([x, y]) => [x, y - thick * 0.24]), { stroke: pale, thick: thick * 0.16, cap: "round", alpha: 0.8 }).line(P.map(([x, y]) => [x, y + thick * 0.27]), { stroke: shade(w, -0.45), thick: thick * 0.22, cap: "round", alpha: 0.6 }); };
  rope(Math.PI, TAU, -0.25);
  if (keep > 0) { // the skin of the bag. It tears open at the crown and draws back to the rim
    const crown = Y0 - up * 1.1, tear = lerp(crown - 10, Y0 + 5, 1 - keep), jag = range(25, (i) => [lerp(-W * 1.4, W * 1.4, i / 24), tear + (pop > 0 ? (i % 2 ? 1 : -1) * r * 0.05 * clamp(pop * 8) : 0)]);
    g.with({ clip: [...jag, [W * 1.4, Y0 + r * 1.2], [-W * 1.4, Y0 + r * 1.2]] }, () => { const B = S(1); g.poly(B, { fill: g.linear([-W, 0], [W, 0], [[0, alpha(shade(w, 0.35), 0.9)], [0.3, alpha(w, lerp(1, 0.55, bag))], [0.7, alpha(w, lerp(1, 0.6, bag))], [1, alpha(shade(w, -0.45), 0.95)]]) });
      if (bag > 0.3) g.poly([...ring(Math.PI, 0), ...range(49, (i) => { const n = lerp(0, Math.PI, i / 48); return [Math.cos(n) * W * 0.95, Y0 - Math.sin(n) * up * 0.95]; })], { fill: g.radial([-W * 0.2, Y0 - up * 0.35], W * 1.25, [[0, alpha(shade(w, -0.5), 0.5)], [0.65, alpha(w, 0.16)], [1, alpha(pale, 0.42)]]), alpha: part(bag, 0.3, 0.9) });
      const solid = 1 - smooth(part(bag, 0.05, 0.6)); if (solid > 0) body(g, look, B, r, W, up, Math.max(low, 1), Y0, solid);
      g.poly(B, { stroke: line, width: 1.8 }); for (const [a, b, q, e] of [[3.5, 4.3, 0.88, 0.045], [4.42, 4.55, 0.89, 0.04], [5.5, 6.05, 0.92, 0.016]]) g.line(range(19, (i) => { const n = lerp(a, b, i / 18); return [Math.cos(n) * W * q, Y0 + Math.sin(n) * up * q]; }), { stroke: shade(look.cloud, 0.8), thick: r * e, alpha: 0.82 * part(bag, 0.3, 0.9), cap: "round" }); });
  }
  // the rim pinches into beads, and the skin leaves a spray of small drops
  const bead = (n) => { const s = 0.55 + 0.75 * hash(n, 91), m = (n / 13) * TAU + 0.2; return { s, m, p: [Math.cos(m) * W * (1 + 0.12 * pop * spread(n, 92)), Y0 + Math.sin(m) * W * 0.17 + smooth(part(pop, 0.4, 1)) * r * (0.62 * spread(n, 93) - 0.1)] }; }, beads = (front) => { if (pop > 0.12) for (let n = 0; n < 13; n++) { const b = bead(n), q = T * 0.94 * b.s * smooth(part(pop, 0.12, 0.8)); if ((Math.sin(b.m) >= 0) !== front || q < 1) continue; g.with({ at: b.p }, () => { const S = range(48, (i) => polar(q, (i / 48) * TAU)); body(g, look, S, q, q, q, q, 0, 1); g.poly(S, { stroke: line, width: 1.5 }); }); } };
  if (pop > 0) for (let i = 0; i < 90; i++) { const n = Math.PI + hash(i, 94) * Math.PI, z = Math.sqrt(hash(i, 95)), when = 0.5 * (1 - z * Math.abs(Math.sin(n))), p = smooth(part(pop, when * 0.8, when * 0.8 + 0.35)); if (p <= 0) continue; const e = 1 + 0.3 * pop * hash(i, 96), q = [Math.cos(n) * W * z * e, Y0 + Math.sin(n) * up * z * e], d = r * (0.012 + 0.034 * hash(i, 97) ** 2) * p; g.circle(q, d, { fill: mix(look.ground, look.cloud, 0.4), stroke: d / g.px > 3 ? mix(look.edge, look.sea, 0.4) : undefined, width: 1 }); }
  beads(false); rope(0, Math.PI, 0.08); beads(true);
}
/** Clear water lit from the upper left: dark where it bends the light away, bright below where it gathers it. */
function body(g, look, S, r, W, up, low, cy, o) {
  const w = mix(look.sea, look.ground, 0.34), dk = mix(look.sea, look.night, 0.5), pale = shade(look.cloud, 0.6);
  g.with({ alpha: o }, () => g.with({ clip: S }, () => {
    g.poly(S, { fill: g.linear([-W * 0.4, cy - up], [W * 0.3, cy + low], [[0, dk], [0.42, mix(dk, w, 0.6)], [0.78, w], [1, shade(w, 0.55)]]) });
    g.with({ at: [W * 0.2, cy + low * 0.42], scale: [1, (low * 0.8 + up * 0.14) / W] }, () => g.circle([0, 0], W * 0.86, { fill: g.radial([0, 0], W * 0.86, [[0, alpha(pale, 0.62)], [0.4, alpha(pale, 0.3)], [0.75, alpha(pale, 0.07)], [1, alpha(pale, 0)]]) }));
    g.poly(S, { stroke: alpha(shade(dk, -0.25), 0.55), thick: r * 0.1 }).poly(S, { stroke: alpha(shade(dk, -0.25), 0.4), thick: r * 0.2 });
    const q = (n, k) => { const z = Math.sin(n); return [Math.cos(n) * W * k, cy + z * (z > 0 ? low : up) * k]; }, band = (a, b, k0, k1, fill, alpha) => g.poly([...range(25, (i) => q(lerp(a, b, i / 24), k0 + (k1 - k0) * (1 - Math.sin((i / 24) * Math.PI) ** 0.5) * 0.5)), ...range(25, (i) => q(lerp(b, a, i / 24), k1 - (k1 - k0) * (1 - Math.sin((i / 24) * Math.PI) ** 0.5) * 0.5))], { fill, alpha });
    band(0.35, 2.3, 0.94, 0.85, pale, 0.75); band(3.45, 4.3, 0.86, 0.68, pale, 0.92); band(4.42, 4.6, 0.85, 0.72, pale, 0.8);
  }));
}
// ---- Under the cloud
const HX = 26, HH = 58, BR = 33;
function country(g, look, t, v) {
  const o = { hill: (x) => 3 + 3 * Math.sin(x * 0.011 + 1), depth: 26 }, grey = mix(look.ground, look.storm, 0.3);
  g.rect(v[0] - 5, -330, v[2] - v[0] + 10, 330, { fill: g.linear([0, LAND], [0, 0], [[0, mix(grey, look.storm, 0.3)], [1, look.ground]]) });
  for (const [k, h, y] of [[1, 15, -27], [3, 8, -25]]) g.poly([[v[0] - 5, 0], ...range(61, (i) => { const x = lerp(v[0] - 5, v[2] + 5, i / 60); return [x, y - h * (0.5 + 0.5 * Math.sin(x * 0.02 + k) * Math.cos(x * 0.011 + k * 2))]; }), [v[2] + 5, 0]], { fill: mix(grey, look.storm, k === 1 ? 0.12 : 0.35) });
  land(g, look, { x0: -600, x1: 600, cut: 78, patch: 44, seed: 4, ...o });
  const put = (f, x, z, q) => f(g, look, { at: onLand(x, z, o), ...q }); put(house, -98, 0.72, { w: 24 }); put(tree, -62, 0.8, { h: 22, seed: 4 }); put(tree, 92, 0.85, { h: 17, seed: 6 }); put(tree, 106, 0.8, { h: 21, seed: 7 }); put(tree, -118, 0.8, { h: 26, kind: "poplar", seed: 2 });
  const foot = onLand(HX, 0.3, o), U = [HX + 2, foot[1] - HH * 1.3], dome = (x) => U[1] - 15 * Math.sqrt(Math.max(0, 1 - ((x - U[0]) / BR) ** 2)), c = look.sea, floor = (x, z) => onLand(x, z, o)[1];
  // each streak falls until it meets the umbrella or the ground, where it splashes
  const streak = (n, back) => { const z = back ? 0.45 + 0.55 * hash(n, 61) : 0.42 * hash(n, 61), x = lerp(-330, 330, hash(n, 62)), over = !back && Math.abs(x - U[0]) < BR, low = floor(x, z), y1 = over ? dome(x) : low, y0 = LAND + 1, H = low - y0, u = mod(hash(n, 63) + t * (back ? 0.75 : 1) * (110 / H), 1.08), L = back ? 9 : 15; if (x < v[0] || x > v[2]) return null; return { x, y1, y: y0 + u * H, y0, L, wet: (u - (y1 - y0) / H) / 0.1 + 0.2, over }; };
  const fall = (from, to, back) => { const all = range(to - from, (i) => streak(from + i, back)).filter(Boolean), ink = back ? mix(c, look.ground, 0.3) : mix(c, look.ink, 0.3); g.line(all.map((q) => [[q.x, clamp(q.y - q.L, q.y0, q.y1)], [q.x, Math.min(q.y, q.y1)]]).filter(([a, b]) => b[1] - a[1] > 0.2), { stroke: ink, width: back ? 1 : 1.7, alpha: back ? 0.55 : 0.85, cap: "round" }); if (!back) for (const q of all) if (q.wet > 0 && q.wet < 1) { const e = q.wet; g.line([-1, -0.35, 0.45, 1].map((k) => { const x = q.x + k * 3.6 * e, y = q.y1 - 5.5 * e * (1 - e) * 4 * (1 - 0.45 * Math.abs(k)) * 0.9; return [[x, y], [x + k * 0.5, y - 0.8]]; }), { stroke: ink, width: 1.5, alpha: 1 - e }); } };
  fall(0, 420, true);
  person(g, look, { at: foot, h: HH, coat: look.cold });
  // a yellow umbrella with eight ribs
  const y = look.sun, e = look.edge, hub = [U[0], U[1] - 15], rib = range(9, (i) => U[0] + BR * Math.sin(lerp(-Math.PI / 2, Math.PI / 2, i / 8))), hem = rib.slice(1).flatMap((x, i) => range(7, (k) => { const u = (k + 1) / 7; return [lerp(rib[i], x, u), U[1] - 2.6 * Math.sin(u * Math.PI)]; })), hand = [foot[0] + 0.02 * HH, foot[1] - HH * 0.52];
  g.line([[U[0], U[1] - 15], [U[0], hand[1] + 3]], { stroke: e, thick: 1.5 + 2 * g.px }).line([[U[0], U[1] - 15], [U[0], hand[1] + 3]], { stroke: mix(look.storm, look.cloud, 0.5), thick: 1.5 }).line([[U[0], hand[1] + 1], [U[0], hand[1] + 7], [U[0] + 1.6, hand[1] + 8.8], [U[0] + 3.2, hand[1] + 7.4]], { stroke: shade(look.soil, -0.3), thick: 1.7, cap: "round", join: "round" }).poly([[U[0] - 9, hand[1] - 3.5], [U[0] - 7, hand[1] - 6.5], [U[0] + 1.4, hand[1] - 1.2], [U[0] + 0.6, hand[1] + 2]], { fill: shade(look.cold, 0.12), stroke: e, width: 1.1 }).circle([U[0] + 0.2, hand[1] + 0.6], 2.1, { fill: shade(look.soil, 0.32), stroke: e, width: 1.1 });
  g.poly([[rib[0], U[1]], ...hem, ...range(33, (i) => { const x = U[0] + BR * Math.cos((i / 32) * Math.PI); return [x, dome(x)]; })], { fill: mix(y, look.soil, 0.55), stroke: e, width: 1.4 });
  for (let i = 0; i < 8; i++) { const a = lerp(-1, 1, i / 8) * (Math.PI / 2), b = lerp(-1, 1, (i + 1) / 8) * (Math.PI / 2), side = (n) => range(13, (k) => { const q = (k / 12) * (Math.PI / 2); return [U[0] + BR * Math.sin(n) * Math.sin(q), U[1] - 15 * Math.cos(q)]; }); g.poly([...side(a), ...hem.slice(i * 7, i * 7 + 7), ...side(b).reverse()], { fill: shade(y, [0.22, 0.42, 0.3, 0.12, 0, -0.1, -0.2, -0.3][i]), stroke: mix(e, y, 0.15), width: 1.1 }); }
  g.line([hub, [hub[0], hub[1] - 3.4]], { stroke: e, thick: 1.3, cap: "round" });
  fall(1000, 1210, false);
  // the floor of the cloud covers the sky and goes dark toward its middle
  if (v[1] < LAND) { cloud(g, look, { at: [-20, LAND], w: 900, h: 300, seed: 3, humps: 4, dark: 0.72 }); }
}
