// One strip of eight pages stands on its lower edge. x runs along it, z is up. Its shape seen from above is a list of points.
import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, phase, range, wobble, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

const N = 8, W = 100, H = 141, THICK = 1.5, TOP = 8, FOOT = 127;

/** Where the creases are, seen from above. open: 1 flat, 0 shut. wave: how many pages have been folded. book: opened in the middle like a book. */
function strip(s) {
  const f = Math.acos(clamp(s.open, 0.02, 1)), pts = [[0, 0]];
  for (let i = 0; i < N; i++) {
    const k = (i / N) * 0.8, a = (i % 2 ? 1 : -1) * f * phase(s.wave, k, k + 0.2) + (i < N / 2 ? -1 : 1) * f * s.book, [x, y] = pts[i];
    pts.push([x + W * Math.cos(a), y + W * Math.sin(a)]);
  }
  const mx = pts.reduce((m, p) => m + p[0], 0) / (N + 1), my = pts.reduce((m, p) => m + p[1], 0) / (N + 1), c = Math.cos((s.turn * TAU) / 360), n = Math.sin((s.turn * TAU) / 360);
  return pts.map(([x, y]) => [(x - mx) * c - (y - my) * n + s.dx, (x - mx) * n + (y - my) * c]);
}
/** The other strip: every crease turns the same way, so each page has to go around all the ones before it. */
const GAP = 8, SLACK = 1.7, ROLL = (() => {
  const out = [];
  for (let k = 0; k < N; k++) {
    out.push({ len: k ? W + SLACK * (2 * k - 1) : W, turn: 0, k, page: true });
    if (k < N - 1) { const D = (k + 1) * GAP, r = Math.min(D / 2, 5), q = (r * Math.PI) / 8; for (let h = 0; h < 2; h++) { for (let i = 0; i < 4; i++) out.push({ len: q, turn: Math.PI / 8, k }); if (!h) out.push({ len: Math.max(0.01, D - 2 * r), turn: 0, k }); } }
  }
  return out;
})();
function rolled(s, tall) {
  const walk = (t) => { let a = 0, p = [0, 0]; const pts = [p]; for (const q of ROLL) { const k = q.k / N, d = q.turn * (t >= 1 ? 1 : phase(t, k * 0.9, k * 0.9 + 0.2)); a += d / 2; p = [p[0] + q.len * Math.cos(a), p[1] + q.len * Math.sin(a)]; a += d / 2; pts.push(p); } return { pts, a, end: p }; };
  const full = walk(1), now = walk(s.roll), c = Math.cos(full.a - now.a), n = Math.sin(full.a - now.a);
  return now.pts.map(([x, y]) => { const u = x - now.end[0], v = y - now.end[1]; return [u * c - v * n + full.end[0] + (tall ? -138 : 68) + 1500 * s.away, u * n + v * c + full.end[1] - (tall ? 150 : 4)]; });
}

// ---- The picture: one day along the front, one night along the back.
const line = (f, step = 5) => range((N * W) / step + 1, (i) => [i * step, f(i * step)]);
const down = (pts) => [...pts, [N * W, FOOT], [0, FOOT]];
const FAR = down(line((x) => 84 - 13 * Math.sin(x / 71 + 1) - 7 * wobble(x / 34, 3))), MID = down(line((x) => 96 - 9 * Math.sin(x / 103 + 4) - 4 * wobble(x / 27, 7))), midY = (x) => 96 - 9 * Math.sin(x / 103 + 4) - 4 * wobble(x / 27, 7);
const bank = (x) => 109 - 4 * Math.sin(x / 58), RIVER = [...line(bank), ...line((x) => bank(x) + 6 + 2.4 * Math.sin(x / 41 + 2)).reverse()], NEAR = down(line((x) => bank(x) - 4 - 2 * wobble(x / 19, 5)));
const sunAt = (i) => [(i + 0.5) * W, 104 - 74 * Math.sin((Math.PI * (i + 0.5)) / N)], ARC = line((x) => 104 - 74 * Math.sin((Math.PI * x) / (N * W)));
const HOUSES = range(12, (i) => { const x = 34 + i * 65 + 20 * hash(i, 12), p = Math.floor(x / W) * W; return { x: p + clamp(x - p, 13, W - 13), s: 0.8 + 0.4 * hash(i, 4) }; }).map((q) => ({ ...q, y: Math.min(midY(q.x) + 5, bank(q.x) - 5) }));
const TREES = range(46, (i) => { const x = 9 + i * 17.1 + 9 * hash(i, 2); return { x, y: midY(x) + 3 + 5 * hash(i, 5), h: 9 + 11 * hash(i, 9) }; }).filter((t) => HOUSES.every((h) => Math.abs(h.x - t.x) > 9));
function picture(g, look, i, night) {
  const x0 = i * W, near = (x, m = 20) => x > x0 - m && x < x0 + W + m, part = (pts) => pts, sky = night ? mix(look.print, look.sheet, 0.13) : mix(look.sheet, look.paper, 0.1);
  const far = night ? mix(look.print, look.sheet, 0.36) : mix(look.sheet, look.paper, 0.38), mid = night ? mix(look.print, look.sheet, 0.22) : shade(look.sheet, -0.3), fore = night ? shade(look.print, -0.35) : mix(look.sheet, look.print, 0.86), disk = night ? look.glue : look.paper;
  g.rect(0, 0, W, H, { fill: look.sheet });
  g.with({ clip: [[-0.5, TOP], [W + 0.5, TOP], [W + 0.5, FOOT], [-0.5, FOOT]] }, () => g.with({ at: [-x0, 0] }, () => {
    g.rect(x0 - 1, TOP, W + 2, FOOT - TOP, { fill: sky });
    if (night) for (let k = 0; k < 26; k++) { const x = x0 + W * hash(k, i + 1), y = TOP + 4 + 62 * hash(k, i + 40); g.circle([x, y], 0.35 + 0.6 * hash(k, 77) ** 3, { fill: look.paper, alpha: 0.85 }); }
    g.line(ARC, { stroke: disk, thick: 0.6, dash: [2.4, 3.4], alpha: 0.7 });
    const c = sunAt(i);
    g.circle(c, 21, { fill: disk, alpha: night ? 0.07 : 0.16 }).circle(c, 14, { fill: disk });
    if (night) g.circle([c[0] - 4, c[1] - 3], 3, { fill: shade(disk, -0.12) }).circle([c[0] + 5, c[1] + 4], 2, { fill: shade(disk, -0.12) }).circle([c[0] + 3, c[1] - 6], 1.4, { fill: shade(disk, -0.12) });
    g.poly(FAR, { fill: far });
    g.poly(MID, { fill: mid });
    for (const t of TREES) if (near(t.x)) g.poly([[t.x - 1.9, t.y], [t.x - 1.7, t.y - t.h * 0.55], [t.x, t.y - t.h], [t.x + 1.7, t.y - t.h * 0.55], [t.x + 1.9, t.y]], { fill: fore });
    for (const h of HOUSES) if (near(h.x)) { const { x, y, s: k } = h; g.poly([[x - 5 * k, y], [x - 5 * k, y - 5 * k], [x + 5 * k, y - 5 * k], [x + 5 * k, y]], { fill: night ? shade(look.print, -0.2) : look.paper }).poly([[x - 6 * k, y - 5 * k], [x - 3.5 * k, y - 9 * k], [x + 3.5 * k, y - 9 * k], [x + 6 * k, y - 5 * k]], { fill: fore }).rect(x - 2.6 * k, y - 3.8 * k, 1.8 * k, 2 * k, { fill: night ? look.thread : fore }).rect(x + 1 * k, y - 3.8 * k, 1.8 * k, 2 * k, { fill: night ? look.thread : fore }); }
    g.poly(NEAR, { fill: fore }).poly(RIVER, { fill: night ? mix(look.print, look.glue, 0.55) : look.paper });
    if (near(446)) { const y = bank(446) + 4; g.poly([[438, y - 1], [454, y - 1], [451, y + 2.4], [441, y + 2.4]], { fill: fore }).poly([[446, y - 2], [446, y - 17], [455, y - 3]], { fill: night ? look.glue : look.paper }).poly([[444.6, y - 2], [444.6, y - 13], [439, y - 3]], { fill: night ? look.glue : look.paper }); }
  }));
  g.type(String(night ? N + i + 1 : i + 1), [W / 2, 135.4], 6.4, { fill: look.print, weight: 500 });
}

const cam = (s, tall) => ({ yaw: tall ? s.yt : s.yaw, pitch: tall ? s.pt : s.pitch });
const view = (s, tall, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, cam(s, tall));
const up = ([x, y], z) => [x, y, z];

function scene(g, s, env) {
  const w = view(s, env.tall, g), { look } = env, pts = strip(s), far = lerp(0.12, 0.7, clamp((90 - (env.tall ? s.pt : s.pitch)) / 50)), thick = lerp(3.4, THICK, clamp((90 - (env.tall ? s.pt : s.pitch)) / 40));
  // shadows: every page throws one onto the table, away from the light
  const cast = (list, a) => { for (const k of [0.45, 0.72, 1]) { const d = [(-w.light[0] / w.light[2]) * H * k * far, (-w.light[1] / w.light[2]) * H * k * far]; w.paint([0, 0, 0], () => g.poly(list.slice(1).map((b, i) => { const p = list[i], q = [[...p, 0], [...b, 0], [b[0] + d[0], b[1] + d[1], 0], [p[0] + d[0], p[1] + d[1], 0]].map(w.p); const area = q.reduce((m, c, j) => { const e = q[(j + 1) % 4]; return m + c[0] * e[1] - e[0] * c[1]; }, 0); return area < 0 ? q.reverse() : q; }), { fill: look.shadow, alpha: a }), { layer: -2 }); } };
  cast(pts, 0.2);
  range(N, (i) => {
    const a = pts[i], b = pts[i + 1], u = [(b[0] - a[0]) / W, (b[1] - a[1]) / W, 0], n = [u[1], -u[0], 0], front = w.faces(n), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, H / 2], quad = [up(a, 0), up(b, 0), up(b, H), up(a, H)];
    if (Math.abs(n[0] * w.eye[0] + n[1] * w.eye[1]) < 2e-3) return;
    const o = up(front ? a : b, H), v = front ? u : u.map((q) => -q), k = w.tone(front ? n : n.map((q) => -q), look.shadow), nudge = w.depth(m) - w.depth(o);
    w.face(quad, { color: look.sheet, depth: w.depth(m) });
    w.decal(o, v, [0, 0, -1], () => picture(g, look, front ? i : N - 1 - i, !front), { nudge });
    const lit = Math.max(0, (front ? 1 : -1) * (n[0] * w.light[0] + n[1] * w.light[1])), Q = quad.map(w.p); // the shade on a page that turns away from the light
    w.paint(m, () => { g.poly(Q, { fill: look.shadow, alpha: 0.27 * (1 - clamp(lit * 1.5)) }).poly(Q, { fill: k, alpha: 0, stroke: look.edge, width: 1.1 }).poly(Q, { stroke: look.edge, width: 1.1 }); }, { nudge: -0.02 });
  });
  const rim = (list, color, alpha = 1, k = 1) => w.paint([0, 0, 0], () => { const q = list.map((p) => w.p(up(p, H))); g.line(q, { stroke: look.edge, thick: thick * k + 2.4 * g.px, join: "round", cap: "butt", alpha }).line(q, { stroke: color, thick: thick * k, join: "round", cap: "butt", alpha }); }, { layer: 1 });
  if (s.away < 0.98) {
    const c = rolled(s, env.tall); cast(c, 0.2);
    for (let i = 1; i < c.length; i++) w.face([up(c[i - 1], 0), up(c[i], 0), up(c[i], H), up(c[i - 1], H)], { color: look.paper, edge: null }).line([up(c[i - 1], 0), up(c[i], 0)], { stroke: look.edge, width: 1.2 });
    const across = c.map((p) => w.p(up(p, 0))[0]); for (const m of [Math.min(...across), Math.max(...across)]) { const p = c[across.indexOf(m)]; w.line([up(p, 0), up(p, H)], { stroke: look.edge, width: 1.2 }); }
    rim(c, look.paper);
    if (s.names > 0.01) rim([c[0], c[1]], look.thread, s.names, 1.5);
  }
  rim(pts, mix(look.sheet, look.paper, 0.22));
  if (s.names > 0.01) rim([pts[0], pts[1].map((v, i) => lerp(pts[0][i], v, 0.965))], look.thread, s.names, 1.5); // page 1 of each strip has a yellow edge
  w.done();
}

/** The frame that holds the whole strip for one setting. */
const fit = (set, tall, pad = 24, list) => { const s = { ...opening, ...set }, w = view(s, tall), q = (list ?? strip(s)).flatMap((p) => [w.p(up(p, 0)), w.p(up(p, H))]), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs) - pad, y = Math.min(...ys) - pad; return [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y]; };
const opening = { open: 1, wave: 1, book: 0, turn: 0, dx: 0, yaw: -24, pitch: 24, yt: -52, pt: 34, roll: 0, away: 1, names: 0 };
const T = { open: 0.64, yaw: -22, pitch: 27, yt: -62, pt: 44 }, FLAT = { yaw: -14, pitch: 12, yt: -30, pt: 16 }, WAVE = { open: 0.42, wave: 0.62, yaw: -20, pitch: 34, yt: -30, pt: 42 }, SHUT = { open: 0.045, yaw: 38, pitch: 30, yt: 40, pt: 32 };
const PLAN = { open: 0.11, turn: 90, dx: -88, yaw: 0, pitch: 64, yt: 0, pt: 68, roll: 1, away: 0, names: 1 }, BOOK = { open: 0.06, book: 0.86, yaw: -10, pitch: 24, yt: 24, pt: 34 }, BACK = { open: 0.6, turn: 180, yaw: 26, pitch: 24, yt: 48, pt: 34 }, END = { open: 0.1, wave: 0.52, yaw: -24, pitch: 28, yt: -50, pt: 42 };
const BOTH = (tall, pad) => { const s = { ...opening, ...PLAN }; return fit(PLAN, tall, pad, [...strip(s), ...rolled(s, tall)]); };

export default {
  ask: "How can one long strip of paper become a book, with no thread and no glue?",
  opening,
  frame: [-430, -200, 860, 260], tall: [-300, -260, 600, 520],
  title: { set: T, frame: fit(T, false, 10), tall: fit(T, true, 6), room: [0.05, 0.08, 0.97, 0.745] },
  beats: [
    { say: "One long strip of paper, with one picture running along it.", set: FLAT, frame: [-415, -165, 430, 200], tall: [-300, -190, 220, 230], at: "bl" },
    { say: "The first crease comes toward you. The next one goes away, then toward you again.", set: WAVE, frame: [-250, -172, 420, 240], tall: [-200, -150, 210, 250], at: "bl" },
    { say: "Keep taking turns and all eight pages stack up behind one.", set: SHUT, frame: fit(SHUT, false, 26), tall: fit(SHUT, true, 24), at: "l" },
    { say: "Fold a strip the same way every time and it rolls up instead. Each page wraps around all the ones before it, and page 1, the yellow one, is buried.", room: [0.035, 0.08, 0.965, 0.75], set: PLAN, frame: BOTH(false, 8), tall: BOTH(true, 6), at: "bl" },
    { say: "When the creases take turns, each one joins two pages and goes around nothing else. No page is shut inside another.", set: { ...PLAN, names: 0 }, frame: [-146, -112, 82, 64], tall: [-146, -108, 66, 84], at: "l" },
    { say: "No thread, no glue, and it opens at any page like a book.", size: "l", set: BOOK, frame: fit(BOOK, false, 22), tall: fit(BOOK, true, 5), at: "bl" },
    { say: "Nothing covers the back, so the picture can carry on along it. The day turns into a night.", set: BACK, frame: [-300, -170, 420, 250], tall: [-190, -230, 250, 300], room: [0, 0.08, 1, 0.86], at: "br" },
    { say: "Every crease turns back the way the last one came, so the pages stack without wrapping and one pull lays out all eight.", set: END, frame: fit(END, false, 12), tall: fit(END, true, 6), at: "bl" },
  ],
  play: { say: "Pull the end until eight suns line up into one day. Then find the boat at night.", set: { ...opening, open: 0.72, yaw: -30, pitch: 32, yt: -62, pt: 46 }, frame: fit({ open: 1, yaw: -30, pitch: 32 }, false, 10), tall: fit({ open: 1, yt: -62, pt: 46 }, true, 4), at: "bl" },
  handles: [{ key: "open", min: 0.04, max: 1, label: "How far the strip is pulled out, from 0 to 1", value: (s) => `${s.open < 0.06 ? "Shut, with eight pages in one stack" : s.open > 0.99 ? "Pulled out flat, with all eight pages in one row" : `Pulled out to ${Math.round(s.open * 100)} percent of its length`}, ${s.turn > 90 ? "on the night side, where the boat is on page 13" : "on the day side"}`, from: 9, keeps: true, at: (s, env) => view(s, env?.tall).p([...strip(s)[N], H / 2]) }],
  choices: true, buttons: [{ name: "back", label: "Show the night", from: 9, lasts: 1.8, set: { turn: 180 } }, { name: "front", label: "Show the day", from: 9, lasts: 1.8, set: { turn: 0 } }],
  strip: [2, 3, 4, 8],
  draw: scene,
  notes: {
    answer: "An accordion book is one strip folded back and forth, so each crease turns the opposite way to the one before. The pages stack side by side and none is wrapped inside another. That lets the book open at any page, pull out into one long sheet, and carry pictures on both sides without thread or glue.",
    meet: [
      ["The Dresden Codex", "This Maya book is a strip of fig-bark paper about 3.5 meters long, folded back and forth. Scribes filled one whole side, then carried on along the other."],
      ["Leporellos", "Another name for these books. It most likely comes from Leporello, a servant in Mozart's opera Don Giovanni, who unfolds a very long list of his master's love affairs."],
      ["Leaflets", "A leaflet folded in three is made both ways. If both flaps fold inward, the inside flap is usually cut a little narrower so that it fits."],
      ["Bellows", "An accordion and an old folding camera use the same back-and-forth creases to grow long and shut flat."],
    ],
    number: ["16", "Pages in this one strip. Seven creases make eight pages, and there are eight more on the back."],
    about: { name: "Folding book", wiki: "https://en.wikipedia.org/wiki/Folding_book" },
    see: ["bookbinding/miura-fold", "bookbinding/kettle-stitch", "bookbinding/folio"],
  },
};
