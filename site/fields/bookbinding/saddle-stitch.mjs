import { clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space, turned } from "../../engine/solid.mjs";
import { gathering, numeral, rest, PAGE } from "./parts.mjs";

// Four sheets, sixteen pages. i counts from the inside out: 0 is the coral sheet in the middle, 3 is the cover.
const H = PAGE[1], N = 4, Q = Math.PI / 2, LEN = 20, LEG = 13, AT = [-35, 35], SLOPE = Math.tan((24 * Math.PI) / 180), DEEP = 104;
/** Every sheet is the same width, but going around the fold uses some of it up: a quarter turn, on each side, at its own radius. */
const reach = (i) => 100 + Q * (N - 1 - i);
const view = (g, s, env) => space(g, { yaw: s.yaw, pitch: s.pitch + (env.tall ? s.tp : 0) });
const SHUT = { pile: 3, st: 4.7, cut: 2, clinch: 1, over: 1, fan: 13, close: 1 };

export default {
  ask: "Why are thin magazines stapled, and thick ones glued?",
  opening: { yaw: 50, pitch: 28, tp: 0, ex: 0, pile: 0, st: 330, cut: 0, clinch: 0, over: 0, fan: 0, close: 0, n: 4, trim: 0, mm: 0 },
  frame: [-105, -48, 210, 178], tall: [-86, -50, 172, 210],
  title: { set: { ex: 1, pile: 3, st: 142 }, at: "tr", frame: [-112, -166, 196, 262], tall: [-88, -232, 176, 275], room: [0, 0, 0.68, 1] },
  beats: [
    { say: "A folded sheet hangs over a steel rail, like a saddle on a horse.", at: "l", set: { yaw: 9, pitch: 44 }, frame: [-78, -62, 156, 176], tall: [-66, -80, 132, 200] },
    { say: "Three more drop on top of it, and the last one is the cover. The paper is drawn many times too thick, so that you can see it.", at: "tr", set: { pile: 3, st: 42 }, frame: [-105, -62, 210, 178], tall: [-86, -70, 172, 220] },
    { say: "Cut along the fold to see inside. A staple is pushed down through all four sheets at once.", at: "bl", flood: "steel", set: { pile: 3, st: 4.7, cut: 1, yaw: 90, pitch: 0 }, frame: [2, -19, 64, 38], tall: [18, -24, 34, 43] },
    { say: "From below, two small arms fold its legs flat. The sheets are pinched between steel and steel.", at: "bl", on: "shadow", room: [0, 0, 1, 1], set: { pile: 3, st: 4.7, cut: 1, yaw: 90, pitch: 0, clinch: 1 }, frame: [19.6, -9.2, 30.8, 19.2], tall: [21, -19, 28, 34] },
    { say: "Open it in the middle. Every sheet runs through the fold and comes out on the other side as another page. No page can slip out, because its other half is on the far side of the staples.", at: "l", set: { ...SHUT, close: 0, yaw: -20, pitch: 44, tp: 14 }, frame: [-122, -102, 244, 178], tall: [-114, -112, 228, 220] },
    { say: "Shut it and look at the fold. The outside sheet has the longest way around.", at: "br", set: { ...SHUT, yaw: 24, pitch: 14 }, frame: [2, -12, 50, 32], tall: [8, -22, 34, 42] },
    { say: "Going around uses up some of its width. So at the other edge it ends first, and the middle sheet sticks out.", at: "bl", set: { ...SHUT, yaw: -26, pitch: 16 }, frame: [34, -10, 54, 40], tall: [44, -16, 38, 48] },
    { say: "With sixteen sheets, the middle one sticks out more than two millimeters.", size: "l", at: "tl", set: { ...SHUT, yaw: -20, pitch: 15, tp: 30, n: 16, mm: 1 }, frame: [-46, -70, 172, 114], tall: [-46, -66, 172, 176] },
    { say: "A blade cuts the edge flush, and the middle pages lose the most. In a thick magazine it would eat up their margins, and staples could not hold the fat fold shut. So thick ones are glued instead.", at: "l", set: { ...SHUT, yaw: -34, pitch: 22, tp: 14, n: 16, trim: 1 }, frame: [-26, -100, 172, 136], tall: [-22, -112, 160, 184] },
  ],
  play: { say: "Pull the cover up until the coral sheet sticks out two millimeters. Then bring down the blade.", at: "tl", set: { ...SHUT, yaw: -20, pitch: 15, tp: 30, n: 9, trim: 2, mm: 1 }, frame: [-46, -70, 172, 116], tall: [-46, -62, 172, 176] },
  handles: [{ key: "n", min: 2, max: 16, step: 1, label: "Number of sheets", value: (s) => `${Math.round(s.n)} sheets, and the middle one sticks out ${(Q * 0.1 * (Math.round(s.n) - 1)).toFixed(1)} millimeters`, from: 10,
    at: (s, env) => view({ px: 1, look: env.look }, s, env).p([52, -H / 2, 2 * s.n]),
    drag: (p, s, env) => { const w = view({ px: 1, look: env.look }, s, env), a = w.p([52, -H / 2, 0]), b = w.p([52, -H / 2, 2]); return (p[1] - a[1]) / (b[1] - a[1]); } }],
  buttons: [{ name: "trim", label: "Trim the edge", from: 10, lasts: 2.8, says: "The blade comes down, and all the edges are even. The inner sheets are now a little narrower" }],
  thumb: 0, strip: [2, 4, 5, 9],
  draw(g, s, env) {
    const { look } = env, w = view(g, s, env), o = clamp((s.over - 0.4) / 0.6), turn = [["x", 180 * (1 - phase(o, 0.36, 0.92))]], shut = phase(s.close, 0, 0.6), spread = phase(o, 0.7, 1) * (1 - phase(shut, 0, 0.35)), z0 = 4 * o + 45 * Math.sin(Math.PI * o);
    g.flood(look.ground); // the words over the cut are on steel, but the paper behind stays blue
    if (o < 0.62) rail(w, look, -900 * phase(o, 0, 0.62) ** 1.3);
    if (o > 0.5 && s.close < 0.6) rest(w, look, [lerp(-98, 2, shut), -H / 2, 98, H / 2], 0, { strength: 0.55 * phase(o, 0.6, 1) });
    if (s.close < 0.6) {
      for (let i = 0; i < N; i++) {
        // in the air a sheet falls open a little, and closes on the ones below as it lands
        const u = i ? clamp(s.pile - (i - 1)) : 1, h = 300 * (1 - u) ** 1.7 + s.ex * (24 + 31 * i), half = lerp(27 + Math.min(16, h * 0.09) * (1 - s.ex * 0.7), 89 - s.fan * (N - 1 - i) * spread, phase(o, 0.42, 1)) * (1 - shut), lean = -90 * shut, cu = 13 * ((N - 1 - i) / 3) * spread;
        const A = 90 + half + lean, B = 90 - half + lean, angles = range(2 * i + 2, () => [B + cu, B - cu]); angles[0] = [A - cu, A + cu];
        gathering(w, look, { sheets: i + 1, show: 1, first: 1 + 2 * (N - 1 - i), W: lerp(100, reach(i), Math.max(1 - phase(s.over, 0, 0.22), phase(s.close, 0.5, 0.6))), angles, at: [0, 0, z0 + h], turn, color: i ? look.paper : look.sheet });
      }
      const place = (y, z) => { const q = turned([0, y, z], turn); return [q[0], q[1], q[2] + z0]; }, wire = (pts, layer, alpha = 1) => w.tube({ points: pts, r: 0.75, color: look.steel, gloss: 0.4, layer, alpha });
      for (const y of AT) {
        if (o === 0 && s.cut < 1.05) { if (s.cut > 0.97) continue; const foot = Math.max(4 + (s.ex > 0 ? s.ex * 117 : 0), s.st - LEG); wire([[0, y - LEN / 2, foot], [0, y - LEN / 2, s.st], [0, y + LEN / 2, s.st], [0, y + LEN / 2, foot]], 3); }
        else if (w.faces(turned([0, 0, -1], turn))) wire([place(y - LEN / 2, -4.7), place(y + LEN / 2, -4.7)], 3);
        else if (o > 0.7 && shut < 0.45) for (const k of [-1, 1]) wire([place(y + (k * LEN) / 2, 0), place(y + (k * LEN) / 2 - k * 1.2, 0.7), place(y + (k * LEN) / 2 - k * 7.6, 0.6)], 3, phase(o, 0.7, 0.85) * (1 - phase(shut, 0.3, 0.45)));
      }
      if (s.cut > 0.45 && s.cut < 1.52) section(w, look, s, env.view);
      return void w.done();
    }
    // shut and lying down
    const since = env.since?.trim ?? Infinity, t = env.hands && since < 60 ? clamp(since / 2.8) : s.trim, u = phase(t, 1, 2), settle = phase(s.close, 0.6, 0.95);
    // from the last screen to the reader's: the trimmed one slides away and a fresh one follows it in
    const all = t > 1 && t < 2 ? [{ n: 16, t: 1, go: -340 * u, mm: 0 }, { n: 9, t: 0, go: 340 * (1 - u), mm: s.mm }] : [{ n: s.n, t: t >= 2 ? 0 : t, go: 0, mm: s.mm * (1 - phase(t < 1.5 ? t : 0, 0, 0.12)) }];
    for (const q of all) rest(w, look, [q.go + 2 * (1 - settle), -H / 2, q.go + 98 + 2 * settle - Q * (q.n - N) + 44 * phase(q.t, 0.6, 1), H / 2], 0, { strength: 0.55 });
    w.paint([0, 0, 0], () => all.forEach((q) => pile(w, look, { ...q, settle })));
    w.done();
  },
  notes: {
    answer: "Stapled magazines are made of folded sheets, one inside the next. The outer sheets use up width going around the fold, so the middle ones stick out and have to be cut back. A few sheets lose almost nothing. In a thick magazine the cut would eat up the margins, and staples could not hold the fat fold shut. So thick ones are glued.",
    meet: [["Comic books", "A classic American comic is a stack of folded sheets and a cover, held by two staples. Collectors check that the middle sheet is still attached."], ["The center page", "Only the middle opening is printed on one unbroken sheet. That is where a magazine puts its poster."], ["Counting pages", "One folded sheet makes four pages, so the number of pages in a stapled magazine, cover included, divides by four, unless a page folds out."], ["Passports", "Many passports are built the same way, with thread through the fold in place of staples."]],
    number: ["2.4 mm", "How far the middle sheet sticks out when sixteen sheets, each a tenth of a millimeter thick, are folded tightly together. Thinner or thicker paper makes it anything from 1.5 to 3 mm."],
    wrong: ["You can tear one page out of a stapled magazine and leave the rest alone.", "The paper you tear is half of a sheet. Its other half lies on the far side of the staples, often many pages away. Take one half away and nothing holds the other."],
    about: { name: "Saddle stitch stapler", wiki: "https://en.wikipedia.org/wiki/Saddle_stitch_stapler" }, see: ["bookbinding/perfect-binding", "bookbinding/gathering", "bookbinding/kettle-stitch"],
  },
};

/** The steel rail the sheets hang on. It runs off the page both ways, in three lengths, so the sheets can sort in front of it and behind it. */
function rail(w, look, dz) {
  const g = w.g, c = shade(look.steel, -0.16), wide = 1 + DEEP * SLOPE;
  for (const [a, b] of [[72, 460], [-72, 72], [-460, -72]]) w.paint([0, (a + b) / 2, dz - (w.faces([Math.cos(0.47), 0, Math.sin(0.47)]) ? 78 : 30)], () => {
    for (const k of [1, -1]) {
      const n = [k * Math.cos(Math.atan(SLOPE)), 0, Math.sin(Math.atan(SLOPE))]; if (!w.faces(n)) continue;
      const q = (y, d) => w.p([k * (1 + d * SLOPE), y, dz - d]), tone = w.tone(n, c);
      const strip = (d0, d1, f) => g.poly([q(a - 1, d0), q(b + 1, d0), q(b + 1, d1), q(a - 1, d1)], { fill: f });
      strip(0, DEEP, g.linear(q(0, 0), q(0, DEEP), [[0, shade(tone, 0.16)], [0.5, tone], [1, shade(tone, -0.34)]])); strip(94, DEEP, shade(tone, -0.5)); strip(3, 4.2, shade(tone, 0.5));
      g.line([[q(a - 1, 0), q(b + 1, 0)], [q(a - 1, DEEP), q(b + 1, DEEP)]], { stroke: look.edge, width: 1.3 }).line([q(a - 1, 94), q(b + 1, 94)], { stroke: look.edge, width: 0.8 });
      for (let y = Math.ceil(a / 46) * 46; y < b; y += 46) { const p = q(y + 23, 89 + 10); g.circle(p, 2.3, { fill: shade(tone, 0.25), stroke: look.edge, width: 0.9 }); g.line([[p[0] - 1.3, p[1] - 0.9], [p[0] + 1.3, p[1] + 0.9]], { stroke: look.edge, width: 1 }); }
    }
    g.poly([w.p([-1, a - 1, dz]), w.p([1, a - 1, dz]), w.p([1, b + 1, dz]), w.p([-1, b + 1, dz])], { fill: shade(look.steel, 0.35), stroke: look.edge, width: 0.8 });
  });
}

/** The same sheets, rail and staple cut open along the fold. The cut travels across from one side. */
function section(w, look, s, view) {
  const g = w.g, W = 150, x0 = w.p([0, -AT[1], 0])[0], dx = w.p([0, -AT[1] - 1, 0])[0] - x0, ends = view ? [view[0], view[2]].map((v) => clamp((v - x0) / dx, -W, W)).sort((p, q) => p - q) : [-W, W], [lo, hi] = [ends[0] - 3, ends[1] + 3]; // the cut crosses only what is on the screen, so it takes its time
  const a = lerp(hi, lo, phase(s.cut, 0.45, 1)), b = lerp(hi, lo, phase(s.cut, 1.2, 1.52)); if (b - a < 0.02) return;
  const P = (x, z) => w.p([0, -x - AT[1], z]), box = (x0, z0, x1, z1, o) => g.poly([P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)], o), steel = shade(look.steel, -0.12);
  w.paint([0, 0, 0], () => g.with({ clip: [P(a, 90), P(b, 90), P(b, -DEEP), P(a, -DEEP)] }, () => {
    box(-W, -DEEP, W, 0, { fill: g.linear(P(0, 0), P(0, -20), [[0, shade(steel, 0.1)], [1, look.steel]]) });
    g.hatch([P(-W, 0), P(W, 0), P(W, -19), P(-W, -19)], { gap: 1.5, slope: 1, stroke: look.edge, width: 0.7, alpha: 0.2 });
    // the pocket under the fold, and the two arms that fold the legs over
    const deep = 17 + 40 * phase(s.clinch, 0.25, 1), beta = Q * (82 / 90) * (1 - s.clinch), both = [-2 * AT[1], 0];
    for (const c of both) g.poly([[-16, 0], [16, 0], [16, 1.5 - deep], [14.5, -deep], [-14.5, -deep], [-16, 1.5 - deep]].map(([x, z]) => P(c + x, z)), { fill: g.linear(P(0, 0), P(0, -17), [[0, shade(look.shadow, 0.02)], [1, mix(shade(look.ground, -0.3), look.shadow, phase(s.clinch, 0.2, 1))]]), stroke: look.edge, width: 1.6 });
    const free = LEG - 5.4, piv = [12.6, -2.4], nx = [-Math.sin(beta), Math.cos(beta)], gap = (f) => (LEN / 2 - free * Math.cos(f) - piv[0]) * nx[0] + (-0.7 - free * Math.sin(f) - piv[1]) * nx[1] - 1.7;
    let lo = 0, hi = Q; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (gap(m) >= 0) lo = m; else hi = m; } const fold = s.clinch > 0 ? lo : Q;
    for (const c of both) for (const k of [-1, 1]) {
      const at = (d, h) => P(c + k * (piv[0] - Math.cos(beta) * d + nx[0] * h), piv[1] - Math.sin(beta) * d + nx[1] * h);
      g.poly([at(-1.6, -1), at(-1.6, 1), at(10.4, 1), at(11.6, 0.3), at(11.6, -0.3), at(9, -1)], { fill: g.linear(at(0, 1), at(0, -1), [[0, shade(look.steel, 0.3)], [1, shade(look.steel, -0.25)]]), stroke: look.edge, width: 1.3 }).circle(at(0, 0), 0.5, { fill: look.edge });
    }
    // four sheets, coral inside
    for (let i = 0; i < N; i++) { const c = i ? look.paper : look.sheet;
      box(-H / 2 - AT[1], i, H / 2 - AT[1], i + 1, { fill: g.linear(P(0, i + 1), P(0, i), [[0, shade(c, 0.12)], [0.35, c], [1, shade(c, -0.13)]]), stroke: look.edge, width: 1.2 });
    }
    for (const c of both) { const cz = s.st, tip = cz - LEG, L = LEN / 2, legs = [-1, 1].map((k) => (s.clinch > 0 ? [[k * L, -0.7], [k * (L - free * Math.cos(fold)), -0.7 - free * Math.sin(fold)]] : [[k * L, tip]]));
    const wire = [...legs[0].reverse(), [-L, cz], [L, cz], ...legs[1]].map(([x, z]) => P(c + x, z)), hurt = phase(-tip, 0, 2);
    if (hurt > 0) for (const k of [-1, 1]) for (const e of [-1, 1]) g.poly([P(c + k * L + e * 0.5, 0.35), P(c + k * L + e * 1.5, 0), P(c + k * L + e * 0.95, -0.75 * hurt * (1 - s.clinch * 0.6))], { fill: look.sheet, stroke: look.edge, width: 0.9 });
    const up = cz + 0.75 + 90 * phase(s.clinch, 0, 1); // the bar that pushes the staple
    box(c - L - 0.8, up, c + L + 0.8, 95, { fill: g.linear(P(c - L, 0), P(c + L, 0), [[0, shade(look.steel, 0.28)], [0.12, look.steel], [1, shade(look.steel, -0.34)]]), stroke: look.edge, width: 1.5 });
    g.line([P(c - L + 1.6, up), P(c - L + 1.6, 95)], { stroke: shade(look.steel, 0.6), width: 1.4, alpha: 0.7 });
    g.line(wire, { stroke: look.edge, thick: 1.4 + 2.6 * g.px, join: "round", cap: "butt" }).line(wire, { stroke: look.steel, thick: 1.4, join: "round", cap: "butt" });
      // light along the top and the left leg, shade down the right one
      const m = wire.length / 2, [tl, tr, bl, br] = wire[m - 1][0] < wire[m][0] ? [wire[m - 1], wire[m], wire[m - 2], wire[m + 1]] : [wire[m], wire[m - 1], wire[m + 1], wire[m - 2]];
      g.line([[tr[0] + 0.36, tr[1] + 0.3], [br[0] + 0.36, br[1]]], { stroke: shade(look.steel, -0.24), thick: 0.34, cap: "round" }).line([[bl[0] - 0.32, bl[1]], [tl[0] - 0.32, tl[1] - 0.32], [tr[0] + 0.1, tr[1] - 0.32]], { stroke: shade(look.steel, 0.65), thick: 0.3, join: "round", cap: "round" }); }
  }), { layer: 5 });
}

/** Folded sheets shut and lying down, fold on the left, cut end toward you. n can be on its way from one number to the next. t: 0 to 1 brings down the blade. */
function pile(w0, look, { n, settle = 1, t, go, mm }) {
  const low = 0.55 * (1 - settle), w = low ? { g: w0.g, p: ([x, y, z]) => w0.p([x, y, z - low]), tone: (...a) => w0.tone(...a), faces: (v) => w0.faces(v) } : w0; // takes over from the open sheets exactly where they came to rest
  const g = w.g, M = Math.ceil(n - 1e-6), full = Math.max(1, Math.floor(n + 1e-6)), a = -H / 2, b = H / 2, right = w.faces([1, 0, 0]), T = 0.5, X = reach(full - 1) - 1, edge = { stroke: look.edge, width: 1 };
  const off = (i) => go - 260 * (1 - clamp(n - i)) ** 1.4, tone = (v, c) => w.tone(v, c), col = (i) => (i ? look.paper : look.sheet), blade = lerp(2 * n + 460, -0.4, phase(t, 0, 0.34) ** 0.7) + (2 * n + 92) * phase(t, 0.42, 0.88), hit = (z) => t >= 0.34 || (t > 0 && blade < z), end = (i, z) => (hit(z) ? Math.min(X, reach(i)) : reach(i));
  const crown = () => { const up = phase(settle, 0.1, 0.6); if (up > 0) for (const y of AT) { const q = [w.p([go - full - 0.6, y - LEN / 2, n]), w.p([go - full - 0.6, y + LEN / 2, n])]; g.line(q, { stroke: look.edge, thick: 1.5 + 2 * g.px, cap: "round", alpha: up }).line(q, { stroke: look.steel, thick: 1.5, cap: "round", alpha: up }).line(q.map(([x, y]) => [x - 0.2, y - 0.3]), { stroke: shade(look.steel, 0.6), thick: 0.35, alpha: up }); } };
  if (!w.faces([-1, 0, 0])) crown();
  const slab = (x0, x1, z, c) => {
    if (right) g.poly([w.p([x1, a, z - T]), w.p([x1, b, z - T]), w.p([x1, b, z + T]), w.p([x1, a, z + T])], { fill: tone([1, 0, 0], shade(c, 0.12)), stroke: shade(c, -0.55), width: 0.7 });
    g.poly([w.p([x0, a, z + T]), w.p([x1, a, z + T]), w.p([x1, b, z + T]), w.p([x0, b, z + T])], { fill: tone([0, 0, 1], c) }).line([w.p([x1, a, z + T]), w.p([x1, b, z + T]), w.p([x0, b, z + T])], edge);
  };
  const order = [...range(M, (k) => [M - 1 - k, -1]), ...range(M, (k) => [k, 1])];
  for (const [i, k] of order) {
    const z = n + k * (i + 0.5), x = off(i); slab(x, x + end(i, z), z, col(i));
    if (k > 0 && i >= full - 1) { const O = w.p([x + 50, 0, z + T]), U = w.p([x + 51, 0, z + T]), V = w.p([x + 50, -1, z + T]); g.with({}, () => { const px = g.px; g.ctx.transform(U[0] - O[0], U[1] - O[1], V[0] - O[0], V[1] - O[1], O[0], O[1]); numeral(g, look, 1); g.px = px; }); }
  }
  for (let i = Math.max(0, full - 1); i < M; i++) for (let j = 0; j < 12; j++) { const f = [Q + (Math.PI * j) / 12, Q + (Math.PI * (j + 1)) / 12], m = (f[0] + f[1]) / 2, v = [Math.cos(m), 0, Math.sin(m)], r = i + 0.5 + T; if (!w.faces(v)) continue;
    const q = (e, y) => w.p([off(i) + r * Math.cos(e), y, n + r * Math.sin(e)]), c = tone(v, col(i)); g.poly([q(f[0], a), q(f[1], a), q(f[1], b), q(f[0], b)], { fill: c, stroke: c, width: 0.8 }); }
  if (w.faces([-1, 0, 0])) crown();
  // the cut end: each sheet goes out, around the fold and back
  for (let i = 0; i < M; i++) {
    const side = (r) => [[end(i, n + i + 0.5), r], ...range(17, (j) => [r * Math.cos(Q + (Math.PI * j) / 16), r * Math.sin(Q + (Math.PI * j) / 16)]), [end(i, n - i - 0.5), -r]].map(([x, z]) => w.p([off(i) + x, a, n + z]));
    g.poly([...side(i + 0.5 + T), ...side(i + 0.5 - T).reverse()], { fill: mix(shade(col(i), 0.06), tone([0, -1, 0], shade(col(i), 0.16)), settle), stroke: look.edge, width: 1 });
  }
  if (t > 0) {
    const kx = go + X, at = (x, y, z) => w.p([kx + x, y, z]), top = blade + 260, ya = a - 14, yb = b + 14, st = look.steel;
    if (right) { g.poly([at(2.4, ya, blade + 9), at(2.4, yb, blade + 9), at(2.4, yb, top), at(2.4, ya, top)], { fill: g.linear(at(2.4, ya, 0), at(2.4, yb, 0), [[0, shade(st, -0.1)], [0.4, shade(st, 0.12)], [1, shade(st, -0.24)]]), ...edge }).poly([at(0, ya, blade), at(0, yb, blade), at(2.4, yb, blade + 9), at(2.4, ya, blade + 9)], { fill: shade(st, 0.5), ...edge }); }
    g.poly([at(0, ya, blade), at(2.4, ya, blade + 9), at(2.4, ya, top), at(0, ya, top)], { fill: shade(st, -0.38), ...edge });
    // what the blade took off, widest from the middle
    order.forEach(([i, k], j) => {
      const z = n + k * (i + 0.5); if (!hit(z)) return; const rank = (M - 1 - i) * 2 + (k > 0 ? 1 : 0), wd = (reach(i) - X) / 2, u = phase(t, 0.36 + 0.2 * hash(j, 5), 0.8 + 0.2 * hash(j, 6)), x = lerp(X + wd + 2.4, X + 12 + wd + (rank / order.length) * 40, u), zz = lerp(z, 0.5 + j * 0.16, u * u), f = (hash(j, 7) - 0.5) * 0.2 * u, y = (hash(j, 8) - 0.5) * 22 * u;
      const q = (e, h, l) => w.p([go + x + e * wd * Math.cos(f) - h * b * Math.sin(f), y + h * b * Math.cos(f) + e * wd * Math.sin(f), zz + l * T]), c = col(i);
      g.poly([q(1, -1, -1), q(1, 1, -1), q(1, 1, 1), q(1, -1, 1)], { fill: tone([1, 0, 0], c), stroke: look.edge, width: 0.8 }).poly([q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1)], { fill: tone([0, -1, 0], c), stroke: look.edge, width: 0.8 }).poly([q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1)], { fill: tone([0, 0, 1], c), stroke: look.edge, width: 0.9 });
    });
  }
  // the measure lies on the table in front: from where the cover ends to where the coral sheet ends
  if (mm > 0.01 && n > 1.5) { const xo = go + reach(full - 1), xi = go + reach(0), p = (x, y, z = 0) => w.p([x, y, z]), m = p((xo + xi) / 2, a - 17); g.with({ alpha: mm }, () => {
    g.line([[p(xo, a - 2), p(xo, a - 15)], [p(xi, a, n - 1), p(xi, a, 0), p(xi, a - 15)]], { stroke: look.ink, width: 1.1 }).line([p(xo, a - 11), p(xi, a - 11)], { stroke: look.sheet, width: 3 });
    g.label(`${(Q * 0.1 * (full - 1)).toFixed(1)} mm`, [m[0], m[1] + 17 * g.px], { size: 18, anchor: "middle", bold: true }); }); }
}
