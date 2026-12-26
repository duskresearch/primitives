import { P, add, clamp, cubic, dist, hash, lerp, phase, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, dropColor, wire } from "./parts.mjs";

// The strip on top cannot stretch. It lies flat up to the fold, then bends away on a curve. Every hook sits at a fixed place
// along it. How hard a hook pulls depends only on how far its own loop has been drawn out, and hooks that pull are blue.
const GAP = 70, BEND = 230, S0 = -960, S1 = 520, TAB = 46, THICK = 26, STEM = 38, CURL = rad(205), LC = 12.5 * CURL, GIVE = 34, SLIP = 5, STEP = 40, BELOW = 262;
const strip = (s) => ({ q: Math.max(s.q, s.grip), slide: s.slide + 40 * clamp(-s.grip / 0.1), lift: s.lift, fold: rad(s.fold) });
/** A point of the strip, d units along it: { p, t: along it, n: the way its hooks point } */
function on(o, d) {
  const xf = lerp(S1 + TAB, -560, o.q), u = Math.max(0, d - xf), f = Math.min(u / BEND, o.fold), r = u - f * BEND, t = [Math.cos(f), -Math.sin(f)];
  return { p: [Math.min(d, xf) + BEND * Math.sin(f) + t[0] * r + o.slide, -GAP - o.lift - BEND * (1 - Math.cos(f)) + t[1] * r], t, n: [Math.sin(f), Math.cos(f)] };
}
/** A hook that has been bent open by `open` (0 to 1) and leans by `lean`. Returns its line and the place where a loop hangs */
function hookLine(B, dir, open, lean) {
  const A = CURL * (1 - 0.62 * open), put = ([a, b]) => add(add(B.p, B.t, a), B.n, b), out = []; let a = 0, b = 0, crook = null;
  for (let i = 0; i <= 8; i++) { out.push(put([a, b])); if (i < 8) { const h = lean * ((i + 0.5) / 8); a += (Math.sin(h) * STEM) / 8; b += (Math.cos(h) * STEM) / 8; } }
  for (let i = 0, n = 18; i < n; i++) { const h = lean + (dir * A * (i + 0.5)) / n, h2 = dir * (h - lean); a += (Math.sin(h) * LC) / n; b += (Math.cos(h) * LC) / n; out.push(put([a, b])); if (!crook && h2 >= Math.PI / 2 - A / n) crook = put([a - 3 * Math.sin(lean), b - 4.4]); }
  return { line: out, crook: crook ?? out.at(-1) };
}
const HOOKS = range(37, (k) => k - 8 + (k < 8 ? 60 : 0)).map((i, k) => ({ d: S0 + 14 + k * STEP, dir: 1, caught: hash(i, 4) < 0.74 || i === 12 || i === 13 || i === 14 || i === 15, len: 26 + 14 * hash(i, 9), i }));
const FREE = range(149, (k) => k - 31 + (k < 31 ? 300 : 0)).map((i, k) => ({ x: -982.4 + k * 10.4 + 6 * hash(i, 2), h: 34 + 20 * hash(i, 5), w: 6 + 7 * hash(i, 6), tilt: 26 * (hash(i, 7) - 0.5), row: (k + 2) % 3 })).filter((L) => L.x < S1 - 14);

/** What a hook is doing: its line, its loop, and how hard it pulls */
function state(H, o, grab) {
  const B = on(o, H.d), foot = [H.d + (H.dir * 12.5), 0], rest = hookLine(B, H.dir, 0, 0), g = H.caught ? phase(grab, 0.84 + 0.08 * hash(H.i, 3), 0.95 + 0.05 * hash(H.i, 8)) : 0;
  const reach = dist(rest.crook, foot), k = phase(reach, H.len + GIVE, H.len + GIVE + SLIP), pull = clamp((reach - H.len) / GIVE) * (1 - k) * g;
  const to = unit(sub(foot, rest.crook)), lean = pull * 0.55 * (to[0] * B.t[0] + to[1] * B.t[1]), h = hookLine(B, H.dir, pull, lean);
  return { ...h, B, foot, pull, held: g * (1 - k), gone: g * k, force: pull };
}
const pulling = (s) => { const o = strip(s); return HOOKS.filter((H) => state(H, o, 1).force > 0.1).length; };
/** Half of a loop, from the tape to its top. Slack, it stands up round and clear of the hook. Tight, it comes to a point over the hook. */
const slack = (foot, top, len) => clamp((len - dist(foot, top)) / 20);
function loopSide(foot, top, sgn, len) {
  const u = slack(foot, top, len), T = [top[0], top[1] - 7 * u], F = [foot[0] + sgn * 7, foot[1] - 1], d = dist(F, T), sl = 20 * u;
  return cubic(F, [F[0] + sgn * sl * 0.95, F[1] - d * 0.4 - sl * 0.4], [T[0] + sgn * sl * 0.8, T[1] + d * 0.1 * (1 - u)], T, 22);
}
const thread = (g, look, pts, c, w = 3.4) => g.line(pts, { stroke: look.edge, thick: w + 2.2 * g.px, cap: "round", join: "round" }).line(pts, { stroke: c, thick: w, cap: "round", join: "round" });

/** One strap: the strip with the hooks above, the strip with the loops below, and the pull on it. */
function strap(g, s, look, view) {
  const o = strip(s), [x0, , x1] = view, inX = (x, m = 90) => x > x0 - m && x < x1 + m;
  const edge = (k) => range(161, (i) => { const B = on(o, lerp(S0 - 200, S1 + TAB, i / 160)); return add(B.p, B.n, k); });
  // behind everything: the shadow of the strip, and a farther row of loops and hooks in the shade
  const top = [...edge(0), ...edge(-THICK).reverse()], low = [[-1200, 0], [S1 + 6, 0], [S1 + 10, 4], [S1 + 10, 26], [S1 + 6, 30], [-1200, 30]];
  cast(g, look, [top, low], { by: [15, 19] });
  const far = mix(look.ground, look.shadow, 0.34), farL = mix(look.ground, look.cream, 0.34);
  for (const H of HOOKS) { const B = on(o, H.d + 21); if (!inX(B.p[0])) continue; const h = hookLine(B, -H.dir, 0, 0); g.line(h.line, { stroke: far, thick: 5.6, cap: "round" }); }
  const arch = (L, k = 1) => { const tx = L.x + L.tilt, h = L.h * 1.32 * k; return cubic([L.x - L.w * 0.4, 0], [tx - L.w * 2, -h], [tx + L.w * 2.1, -h], [L.x + L.w * 0.6, 0], 32); };
  for (const L of FREE) if (L.row === 0 && inX(L.x)) g.line(arch(L, 1.05), { stroke: farL, thick: 3.2 });
  for (const L of FREE) if (L.row === 1 && inX(L.x)) thread(g, look, arch(L), shade(look.cream, -0.2), 3);
  // each hook, with one half of its loop behind it and the other half in front
  const all = HOOKS.map((H) => ({ H, v: state(H, o, s.grab) })), shown = all.filter(({ v }) => inX(v.B.p[0]) || inX(v.foot[0]));
  const slackTop = (H) => [H.d + H.dir * 12.5 + 16 * (hash(H.i, 11) - 0.5), -34 - 10 * hash(H.i, 12)];
  const tops = shown.map(({ H, v }) => (H.caught ? P(slackTop(H), v.crook, v.held) : null));
  shown.forEach(({ H, v }, i) => { if (H.caught && v.held > 0.01) thread(g, look, loopSide(v.foot, tops[i], -H.dir, H.len + 18 * (1 - v.held)), shade(look.cream, -0.08), 3.4); });
  for (const { v } of shown) wire(g, look, v.line, { thick: 6.4, cap: "round", color: mix(look.steel, look.blue, clamp(v.pull * 3.2)) });
  shown.forEach(({ H, v }, i) => { if (H.caught) thread(g, look, [...(v.held > 0.01 ? [] : loopSide(v.foot, tops[i], -H.dir, H.len + 18)), ...loopSide(v.foot, tops[i], H.dir, H.len + 18 * (1 - v.held)).reverse()], look.cream, 3.4); });
  // a slack loop is one thread: close the seam where its two halves meet
  shown.forEach(({ H, v }, i) => { if (!H.caught || v.held <= 0.01) return; const L = H.len + 18 * (1 - v.held), u = slack(v.foot, tops[i], L); if (u > 0.05) g.line([loopSide(v.foot, tops[i], -H.dir, L).at(-4), ...loopSide(v.foot, tops[i], H.dir, L).slice(-4).reverse()], { stroke: look.cream, thick: 3.4, cap: "butt", alpha: clamp(u * 3) }); });
  for (const L of FREE) if (L.row === 2 && inX(L.x) && hash(L.x | 0, 3) < 0.34) thread(g, look, arch(L, 0.7), look.cream, 3.2);
  // the two woven tapes, seen edge on, with the threads that hold the hooks and loops
  const weave = (line, c, seed) => { g.line(line(1), { stroke: c, width: 1.5, alpha: 0.8 }).line(line(-1), { stroke: c, width: 1.5, alpha: 0.8 }); };
  g.poly(low, { fill: g.linear([0, 0], [0, 30], [[0, shade(look.plum, 0.24)], [0.35, look.plum], [1, shade(look.plum, -0.3)]]), stroke: look.edge, width: 1.6 });
  const a0 = Math.max(-1190, x0 - 20), a1 = Math.min(S1 + 4, x1 + 20);
  if (a1 > a0) weave((d) => range(Math.ceil((a1 - a0) / 3) + 1, (i) => { const x = Math.floor(a0 / 3) * 3 + i * 3; return [Math.min(x, S1 + 6), 15 + d * 7 * Math.sin((x * Math.PI) / STEP)]; }), shade(look.plum, 0.45));
  g.poly(top, { fill: look.mint, stroke: look.edge, width: 1.6 });
  g.line(edge(-4), { stroke: shade(look.mint, -0.28), thick: 7, alpha: 0.55, cap: "butt" }).line(edge(-THICK + 3.5), { stroke: shade(look.mint, 0.6), thick: 3, alpha: 0.85, cap: "butt" });
  weave((d) => range(506, (i) => { const u = Math.min(S0 - 200 + i * 3.42, S1 + TAB), B = on(o, u); return add(B.p, B.n, -13 + d * 7 * Math.sin(((u - S0 - 14) * Math.PI) / STEP)); }), shade(look.mint, -0.5));
  for (const { v } of shown) g.line([add(v.B.p, v.B.t, -5), add(v.B.p, v.B.t, 5)], { stroke: look.edge, width: 2.6 }); // where each hook goes into the tape
  // the pull, as long as all the hooks together ask for
  if (s.force > 0) {
    const sum = all.reduce((q, { v }) => q + v.force, 0), B = on(o, S1 + TAB), d = o.slide > 1 && o.q <= 0 ? [1, 0] : B.t, a = add(add(B.p, B.n, -THICK / 2), d, 14), len = sum * 14;
    if (len > 2) g.arrow(a, add(a, d, len + 10), { stroke: look.plum, thick: 8, head: Math.min(21, 5 + len * 0.5), alpha: clamp(s.force * 3 - 2) });
  }
}

export default {
  ask: "Why does hook and loop hold so hard, yet peel off so easily?",
  opening: { q: 0.445, grip: 0, lift: 0, slide: 0, fold: 104, grab: 1, force: 0, pair: 0 },
  frame: [-270, -372, 640, 440], tall: [60, -460, 290, 560],
  title: { at: "tl", tall: [24, -400, 392, 436], tallRoom: [0, 0.31, 1, 0.745] },
  beats: [
    { say: "One side is covered with small stiff hooks. The other side is a soft tangle of loops.", at: "tl", set: { q: 0, lift: 116, grab: 0 }, frame: [-250, -230, 520, 280], tall: [-100, -232, 200, 290], tallRoom: [0, 0.16, 1, 0.8] },
    { say: "Press them together and the hooks sink in among the loops. Some catch a thread, and some miss.", at: "bl", set: { q: 0 }, frame: [-170, -108, 270, 162], tall: [-76, -122, 122, 170] },
    { say: "Lift a hook and its loop goes tight. Lift harder and the hook bends open.", at: "tl", set: { q: 0, lift: 30 }, frame: [-88, -132, 190, 152], tall: [-44, -132, 146, 184], tallRoom: [0, 0.18, 1, 0.8] },
    { say: "The loop slips off the end, and the hook springs back.", at: "tl", set: { q: 0, lift: 48.5 }, frame: [-88, -150, 190, 170], tall: [-44, -150, 146, 202], tallRoom: [0, 0.18, 1, 0.8] },
    { say: "Now pull the strip sideways. Every hook that caught a loop pulls at once.", at: "tl", size: "l", set: { q: 0, slide: 40, force: 1 }, frame: [172, -124, 642, 206], tall: [424, -170, 392, 300], tallRoom: [0, 0.18, 1, 0.8] },
    { say: "Lift one end instead, and only the hooks at the fold are pulling. The others lie flat and wait.", at: "tl", set: { q: 0.345, force: 1, fold: 78 }, frame: [-110, -400, 700, 450], tall: [100, -430, 372, 490], tallRoom: [0, 0.18, 1, 0.8] },
    { say: "Those few let go, and the next few take over. The rip you hear is row after row of hooks springing back.", at: "r", set: { q: 0.625, fold: 120 }, frame: [-130, -166, 230, 176], tall: [-96, -190, 186, 220] },
    { say: "Peeling, you fight one row at a time. Sideways, you fight every hook at once, and that takes a hard pull.", at: "tl", room: [0, 0.1, 1, 1], set: { q: 0.345, fold: 100, force: 1, pair: 1 }, frame: [-306, -390, 1120, 730], tall: [176, -400, 640, 760], tallRoom: [0, 0.2, 1, 0.8] },
  ],
  play: { say: "Pull the end to the right, then lift it and peel. Count the hooks that turn blue.", at: "l", room: [0, 0, 1, 1], set: { grip: 0.303, q: 0, fold: 165, force: 1, pair: 0 }, frame: [-280, -560, 1096, 620], tall: [200, -770, 604, 830] },
  handles: [{ key: "grip", min: -0.1, max: 0.42, label: "How the end of the strip is pulled: sideways, then up and back", from: 9, value: (s) => { const n = pulling(s); return `${s.grip < 0 ? "Pulled sideways" : s.grip > 0.04 ? "Peeled back" : "Lying flat"}. ${n || "No"} hook${n === 1 ? " is" : "s are"} pulling`; }, at: (s) => on(strip(s), S1 + TAB - 16).p }],
  strip: [1, 3, 5, 8],
  audioLabel: "Hear the rip",
  audio(ac, out) {
    // every hook that lets go is a handful of dry crackles, close together
    const long = Math.floor(ac.sampleRate * 0.03), buf = ac.createBuffer(1, long, ac.sampleRate), d = buf.getChannelData(0); let was = null, n = 0;
    for (let i = 0, q = 11, low = 0; i < long; i++) { q = (q * 16807) % 2147483647; const x = q / 1073741823.5 - 1; low += (x - low) * 0.22; d[i] = (x - low) * Math.exp((-i / ac.sampleRate) * 330); }
    const gone = (s) => { const o = strip(s); return HOOKS.reduce((q, H) => q + state(H, o, s.grab).gone, 0) * 7; };
    return { update(s) {
      const x = gone(s), some = was == null ? 0 : Math.min(5, Math.floor(x) - Math.floor(was)); was = x;
      for (let i = 0; i < some; i++) { const b = ac.createBufferSource(), v = ac.createGain(); n++; b.buffer = buf; b.playbackRate.value = 0.55 + 0.6 * hash(n, 5); v.gain.value = 0.35 + 0.65 * hash(n, 6) ** 2; b.connect(v); v.connect(out); b.start(ac.currentTime + (i + 0.6 * hash(n, 7)) * 0.0035); }
    } };
  },
  draw(g, s, { look, view }) {
    // the same strap pulled sideways slides in below, so that both pulls stand on one page
    if (s.pair > 0.002) { const dx = -1500 * (1 - smooth(s.pair)); g.with({ at: [dx, BELOW] }, () => strap(g, { ...s, q: 0, grip: 0, lift: 0, slide: 40, grab: 1, force: 1 }, look, [view[0] - dx, 0, view[2] - dx, 0])); }
    strap(g, s, look, view);
  },
  notes: {
    answer: "It depends on how many hooks pull at once. Pull the strip sideways and every hook that caught a loop resists at the same moment, so the strain is shared by all of them. Peel up one end and only the few hooks at the fold resist. They bend open and let go, then the next few do. Most people call it Velcro, after the first brand.",
    meet: [["A dog in the Alps", "In the 1940s George de Mestral came home from a hunting trip with burs in his clothes and his dog's fur. Under a microscope he saw hundreds of small hooks."], ["Your shoes", "The strap goes through a ring and folds back, so your foot pulls it sideways, the strong way. Your hand peels it, the easy way."], ["In orbit", "Astronauts use it to keep food pouches and tools from floating off. A patch inside the helmet lets them scratch an itchy nose."], ["A tired old strap", "Fluff and hair fill the hooks until there is no room for a loop. Pick them clean and the strap often grips again."]],
    number: ["10 years", "The time de Mestral needed to get machines to make it. The hooks begin as loops of nylon that are snipped open on one side."],
    wrong: ["NASA invented it.", "George de Mestral had it on sale in the 1950s, before anybody had flown in space. Astronauts made it famous."],
    about: { name: "Velcro", wiki: "https://en.wikipedia.org/wiki/Velcro" }, see: ["animals/gecko-foot", "textiles/knit-stitch", "objects/zipper"],
  },
};
