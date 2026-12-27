import { space } from "../../engine/solid.mjs";
import { clamp, cubic, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { halo, wordWidth } from "./parts.mjs";

// A chat on one long strip of paper. y = 0 is the edge where it is being written, and older lines lie farther up, toward the roll.
const W = 450, LH = 42, TYPE = 29, BAR = 17, LONG = 16.9;
const CHAT = ["A Hi, my name is Ada.", "M Hello! What would you", "M like to know?", "A Why is the sea salty?", "M Rain washes salt out of", "M rocks, and rivers carry", "M it down to the sea.", "A Then why are rivers fresh?", "M They carry very little.", "M In the sea it piles up,", "M because the water leaves", "M as vapor and salt stays.", "A Is it getting saltier?", "M Hardly. Some salt always", "M ends up on the seabed.", "A Thanks. What is my name?"];
const line = (t) => { const ada = t[0] === "A", words = t.slice(2).split(" "); let x = -W / 2 + (ada ? 26 : 62); const x0 = x, at = words.map((v) => { const a = x; x += wordWidth(v, TYPE); const b = x; x += TYPE * 0.24; return [a, b]; }); return { text: t.slice(2), ada, words, at, x0, x1: at.at(-1)[1] }; };
const LINES = CHAT.map(line), LOST = line("M You have not told me."), FOUND = line("M Your name is Ada.");
/** How far up the strip line i has moved: its upper and lower edge, in lines. */
const up = (i, n) => n + 1 - i;
/** 0 while Ada's first line is outside the frame, 1 once the frame has taken it in. */
const knows = (s) => part(s.size, up(0, s.n) - 0.75, up(0, s.n) + 0.05);
const lineAt = (i, k) => (i < 16 ? LINES[i] : k > 0.5 ? FOUND : LOST);
/** Every word in the frame looks back at every word before it: n words make n(n - 1) / 2 looks. */
const wordsIn = (s) => range(17, (i) => (up(i, s.n) <= s.size + 0.36 && s.n >= i + 0.5 ? lineAt(i, knows(s)).words.length : 0)).reduce((a, b) => a + b, 0);
export const looks = (s) => { const n = wordsIn(s); return [n, (n * (n - 1)) / 2]; };

const PEN = { look: { ink: "#000", edge: "#000" } };
const cam = (s, g) => space(g ?? PEN, { yaw: s.yaw, pitch: s.pitch });
/** A camera frame around a stretch of the strip: from and to are in lines, wide is a share of its width on each side. */
const fit = (yaw, pitch, from, to, [l, r] = [1, 1], pad = 20) => { const w = cam({ yaw, pitch }), p = [[-l, from], [r, from], [-l, to], [r, to]].map(([x, y]) => w.p([(x * W) / 2, y * LH, 0])), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x = Math.min(...xs) - pad, y = Math.min(...ys) - pad; return [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y].map(Math.round); };

const LOOP = 8.4, PASS = 1.4; // seconds: five passes of reading, one word after each, then a rest
const loop = (t) => { const u = ((t % LOOP) + LOOP) % LOOP, k = Math.min(5, Math.floor(u / PASS)), f = (u - k * PASS) / PASS, L = LINES[4]; if (k > 4) return { n: lerp(4.85, 4, smooth(clamp((u - 5 * PASS - 0.6) / 0.7))), band: 1, on: 0 }; const a = k ? L.at[k - 1][1] : L.x0, b = L.at[k][1], x = lerp(a, b, phase(f, 0.8, 0.98)); return { n: 4 + (0.85 * (x - L.x0)) / (L.x1 - L.x0), band: clamp(f / 0.8), on: smooth(clamp(f * 8)) * (1 - smooth(clamp((f - 0.7) * 8))) }; };

export default {
  ask: "Why can a model forget your name in the middle of a chat?",
  live: true, still: 1.5,
  opening: { yaw: 14, pitch: 62, n: 2.9, size: 9, far: 8, lift: 0, lamp: 1, read: 0, night: 0, web: 0 },
  frame: fit(14, 62, -0.4, 6.6, [1.4, 1], 0), tall: fit(14, 62, -1, 7),
  title: { set: { yaw: -28, pitch: 42, n: 10.85, size: 7, far: 15.5 }, frame: fit(-28, 42, -3.4, 12.2, [0.9, 1], 0), tall: fit(-28, 42, -3.6, 11.6, [0.8, 0.8], 0), at: "tl", room: [0.47, 0.17, 1.1, 1.02], tallRoom: [0, 0.31, 1, 0.99] },
  beats: [
    { say: "To a model, a chat is one long strip of text. Ada writes a line, the model writes the next, and the strip gets longer.", at: "l", set: { lift: 1, lamp: 0 } },
    { say: "The model reads it through a frame that holds a set amount. For now, the whole chat fits inside.", at: "r", set: { yaw: -16, pitch: 56, n: 3.9, far: 10.6 }, frame: fit(-16, 56, -0.8, 10.4, [1.1, 1.4]), tall: fit(-16, 56, -0.8, 10.4, [1.08, 1.08], 6) },
    { say: "To write one word, it looks back over everything in the frame. For the next word it looks back over all of it again.", at: "br", set: { yaw: -26, pitch: 54, n: 4, far: 10.6, read: 1 }, frame: fit(-26, 54, -0.5, 3.1, [0.95, 0.45], 0), tall: fit(-26, 54, -1, 6, [1.05, 0.75], 0) },
    { say: "New lines push Ada's name up and out of the frame.", size: "l", at: "tl", set: { yaw: -20, pitch: 58, n: 10.85, far: 14.6 }, frame: fit(-20, 58, 2.4, 14.6, [1, 1], 0), tall: fit(-20, 58, -0.6, 14.4, [1.08, 0.98], 0), room: [0.44, 0.03, 1, 1], tallRoom: [0, 0.2, 1, 1] },
    { say: "Now she asks for it. Her name is still up there on the strip, but the model has only what is in the frame.", at: "l", set: { yaw: 14, pitch: 60, n: LONG, far: 20.5 }, frame: fit(14, 60, -1.2, 19.4, [1.1, 1.1]), tall: fit(14, 60, -0.8, 19, [1, 1], 4) },
    { say: "A longer frame would reach her name. But each word in the frame looks back at every word before it. These 38 words make 703 looks.", at: "l", set: { yaw: 24, pitch: 40, n: LONG, far: 20.5, night: 1, web: 1 }, frame: fit(24, 44, -1.4, 10.5, [1.4, 1.1], 10), tall: fit(24, 40, -1.6, 11.6, [1.02, 0.86], 0) },
    { say: "Twice the frame takes in her name, and the answer is right. But 77 words make 2,926 looks, about four times the work. That cost is a big reason why every frame ends somewhere.", at: "l", set: { yaw: 24, pitch: 44, n: LONG, size: 18.3, far: 20.5, night: 1, web: 1 }, frame: fit(24, 48, -2, 20.6, [1.3, 1.1], 0), tall: fit(24, 48, -0.8, 21, [1, 1], 10) },
  ],
  play: { say: "Pull the top of the frame up until the model knows Ada's name. The last five lines cost nearly as many looks as the twelve before them.", at: "r", set: { yaw: -20, pitch: 48, n: LONG, size: 13, far: 20.8, night: 0.8, web: 1 }, frame: fit(-20, 48, -1, 21.6, [1.1, 1.1], 30), tall: fit(-20, 50, -0.8, 21, [1, 1], 10) },
  handles: [{ key: "size", min: 3, max: 18.4, label: "Length of the frame, in lines of text", from: 8, value: (s) => { const [a, b] = looks(s); return `${a} words in the frame, ${b.toLocaleString("en-US")} looks. The model ${knows(s) > 0.5 ? "knows" : "does not know"} her name`; }, at: (s) => cam(s).p([0, s.size * LH + BAR / 2, 40]) }],
  draw(g, s, env) {
    const { look } = env, L = loop(env.t), n = lerp(s.n, L.n, s.read), w = cam(s, g), top = s.size * LH, st = { ...s, n }, k = knows(st), end = (Math.ceil(n) + 1) * LH;
    const dusk = mix(look.ground, look.plum, 0.36), outside = mix(look.bone, dusk, s.lamp * 0.64 + s.night * 0.16), inside = mix(look.bone, dusk, s.night * 0.68), ink = mix(look.edge, look.plum, 0.18), far = s.far * LH;
    const core = 17, wound = Math.max(0, n + 24 - s.far), R = Math.sqrt(core * core + (wound * LH * 7) / Math.PI);
    // the bench it lies on, running off the page toward us
    const deep = far + 170 + 900, wide = W + 190, b = cam(s, g);
    b.box({ at: [0, far + 170 - deep / 2, -34], size: [wide, deep, 30], color: mix(look.plum, look.night, 0.62) }).done();
    b.decal([0, 0, -4], [1, 0, 0], [0, -1, 0], () => { for (const x of [-1, 1]) g.line([[x * (wide / 2 - 14), -far - 156], [x * (wide / 2 - 14), 900]], { stroke: look.brass, thick: 2.2, alpha: 0.7 }); g.line([[-wide / 2 + 14, -far - 156], [wide / 2 - 14, -far - 156]], { stroke: look.brass, thick: 2.2, alpha: 0.7 }); });
    b.done();
    // the strip, first as it lies in the dark, then the lit part
    const write = (i, on) => {
      const T = lineAt(i, k), y = -(n - i + 0.5) * LH, q = Math.min(clamp((n - i) / 0.85), i === 16 ? clamp(Math.abs(k - 0.5) * 2.4) : 1), x = lerp(T.x0, T.x1, q); if (q <= 0) return;
      const ending = i === 16 ? 1 : 1 - phase(n, i + 1, i + 1.12);
      if (on && ending > 0) T.at.forEach(([a, z], j) => { const a1 = clamp((x - a) / 26) * (T.at[j + 1] ? 1 - clamp((x - T.at[j + 1][0]) / 26) : 1) * ending * (1 - s.night * 0.15); if (a1 <= 0) return; g.glow([(a + z) / 2, y], 80, look.spark, 0.4 * a1); g.rect(a - 6, y - 17, Math.min(x, z) - a + 12, 34, { fill: look.spark, alpha: a1, r: 3, stroke: shade(look.spark, -0.45), width: 0.8 }); });
      const body = () => g.type(T.text, [T.x0, y - 1], TYPE, { anchor: "left", fill: ink, italic: !T.ada, alpha: on ? 1 : lerp(1, 0.86, s.lamp) });
      if (q < 1) g.with({ clip: [[T.x0 - 8, y - 24], [x + 1, y - 24], [x + 1, y + 24], [T.x0 - 8, y + 24]] }, body); else body();
    };
    const paper = (color, y0, y1) => { g.rect(-W / 2, y0, W, y1 - y0, { fill: g.linear([-W / 2, 0], [W / 2, 0], [[0, shade(color, 0.18)], [0.12, color], [0.85, color], [1, shade(color, -0.14)]]) }); for (const x of [-1, 1]) g.line([[x * (W / 2 - 13), y0], [x * (W / 2 - 13), y1]], { stroke: shade(color, -0.28), width: 0.8, alpha: 0.7 }); };
    w.decal([0, 0, 0], [1, 0, 0], [0, -1, 0], () => {
      g.rect(-W / 2 + 7, -far, W + 5, far + 906, { fill: alpha(look.shadow, 0.55) });
      paper(outside, -far, 900); g.poly([[-W / 2, -far], [W / 2, -far], [W / 2, 900], [-W / 2, 900]], { stroke: look.edge, width: 1.1 });
      for (let i = 0; i <= Math.min(16, Math.ceil(n)); i++) if (up(i, n) < s.far + 1) write(i, s.lamp < 0.02);
      g.rect(-W / 2, -far, W, 130, { fill: g.linear([0, -far], [0, -far + 130], [[0, alpha(look.shadow, 0.75)], [0.35, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0)]]) });
      if (s.lamp > 0) g.with({ clip: [[-W / 2, -top], [W / 2, -top], [W / 2, 0], [-W / 2, 0]], alpha: s.lamp }, () => {
        paper(inside, -top, 0);
        for (let i = 0; i <= Math.min(16, Math.ceil(n)); i++) if (up(i, n) - 1 < s.size) write(i, true);
        const on = s.read * L.on, y = lerp(20, -top - 40, L.band); if (on > 0) g.rect(-W / 2, y, W, 210, { fill: g.linear([0, y + 210], [0, y], [[0, alpha(look.spark, 0)], [0.75, alpha(look.spark, 0.34)], [1, alpha(look.spark, 0.85)]]), alpha: on, blend: "multiply" }).line([[-W / 2, y], [W / 2, y]], { stroke: shade(look.spark, -0.35), width: 1.4, alpha: on });
        g.rect(-W / 2, -top, W, 26, { fill: g.linear([0, -top], [0, -top + 26], [[0, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0)]]), alpha: 1 - s.lift });
      });
    });
    w.done();
    // the past, wound on its roll
    const r = cam(s, g), pale = mix(look.bone, dusk, s.lamp * 0.5 + s.night * 0.16), side = r.faces([1, 0, 0]) ? 1 : -1;
    r.cylinder({ at: [-W / 2 - 40, far, R], r: 9, h: W + 80, axis: "x", color: look.brass, layer: 0 });
    r.cylinder({ at: [-W / 2, far, R], r: R, h: W, axis: "x", color: pale, layer: 1 });
    r.done();
    r.decal([(side * W) / 2, far, R], [0, 1, 0], [0, 0, -1], () => { const turns = (R - core) / 4.2; g.line(range(Math.ceil(turns * 26) + 1, (i) => { const a = i / 26, q = Math.min(R, core + a * 4.2); return [q * Math.cos(a * 6.283), q * Math.sin(a * 6.283)]; }), { stroke: shade(pale, -0.55), width: 0.9 }); g.circle([0, 0], core, { fill: shade(look.plum, -0.2), stroke: look.edge, width: 1 }); });
    r.done(); r.cylinder({ at: [side > 0 ? W / 2 : -W / 2 - 40, far, R], r: 9, h: 40, axis: "x", color: look.brass }).done();
    // the frame, let down over the strip
    const rise = Math.max(900, ((env.view[3] - env.view[1]) * 1.25) / Math.cos((s.pitch * Math.PI) / 180)), z = rise * s.lift ** 1.4, f = cam(s, g);
    if (s.lift < 0.999) {
      if (s.lamp > 0) f.paint([0, top / 2, 0], () => g.glow(f.p([0, top / 2, 0]), Math.max(W, top) * 0.85, look.bone, 0.2 * s.lamp * (1 - s.night * 0.5)));
      f.done();
      f.decal([0, 0, 0.5], [1, 0, 0], [0, -1, 0], () => { const o = W / 2 + BAR, y0 = -top - BAR; g.with({ alpha: 1 - s.lift }, () => g.line([[-o + 8, y0 + 10], [o + 8, y0 + 10], [o + 8, BAR + 10], [-o + 8, BAR + 10], [-o + 8, y0 + 10]], { stroke: alpha(look.shadow, 0.5), thick: BAR })); }); f.done();
      const h = 20, long = top + BAR * 2;
      f.box({ at: [0, top + BAR / 2, z], size: [W + BAR * 2, BAR, h], color: look.brass, layer: 1 });
      for (const x of [-1, 1]) f.box({ at: [x * (W / 2 + BAR / 2), top / 2, z], size: [BAR, long - BAR * 2, h], color: look.brass, layer: x === side ? 3 : 2 });
      f.box({ at: [0, -BAR / 2, z], size: [W + BAR * 2, BAR, h], color: look.brass, layer: 4 });
      f.done();
      // a rule engraved along the frame, one notch for each line it holds
      f.decal([0, 0, z + h], [1, 0, 0], [0, -1, 0], () => { for (let i = 1; i < s.size; i++) for (const x of [-1, 1]) g.line([[x * (W / 2 + 3), -i * LH], [x * (W / 2 + (i % 5 ? 9 : 14)), -i * LH]], { stroke: shade(look.brass, -0.65), width: 1.1 }); for (const x of [-1, 1]) for (const y of [-top - BAR / 2, BAR / 2]) g.circle([x * (W / 2 + BAR / 2), y], 4.6, { fill: shade(look.brass, -0.35), stroke: look.edge, width: 0.8 }).line([[x * (W / 2 + BAR / 2) - 3, y - 3], [x * (W / 2 + BAR / 2) + 3, y + 3]], { stroke: look.edge, width: 1 }); }); f.done();
      f.cylinder({ at: [0, top + BAR / 2, z + h], r: 7, h: 8, color: shade(look.brass, -0.2) }); f.cylinder({ at: [0, top + BAR / 2, z + h + 8], r: 16, h: 14, lines: 2, color: look.bone, layer: 1 }); f.done();
    }
    if (s.web > 0) web(g, look, w, st, k);
    if (s.web > 0) {
      // the question and the answer stay lit, and so does her name once the frame has reached it. One thread runs from the answer to the name
      const known = phase(k, 0.5, 1), lit = (i, a) => { const T = lineAt(i, k), y = -(n - i + 0.5) * LH, x = i === 16 ? lerp(T.x0, T.x1, clamp(Math.abs(k - 0.5) * 2.4)) : T.x1; if (a <= 0.01) return; g.with({ alpha: a }, () => { g.rect(T.x0 - 9, y - 16, x - T.x0 + 22, 36, { fill: alpha(look.shadow, 0.5), r: 4 }).rect(T.x0 - 12, y - 19, x - T.x0 + 24, 37, { fill: look.bone, stroke: look.edge, width: 0.9, r: 4 }); const [p, q] = T.at.at(-1); if (i !== 15) g.rect(p - 5, y - 16, Math.max(0, Math.min(q, x) - p + 10), 31, { fill: look.spark, stroke: shade(look.spark, -0.45), width: 0.8, r: 3 }); g.with({ clip: [[T.x0 - 8, y - 24], [x + 1, y - 24], [x + 1, y + 24], [T.x0 - 8, y + 24]] }, () => g.type(T.text, [T.x0, y - 1], TYPE, { anchor: "left", fill: ink, italic: !T.ada })); }); };
      w.decal([0, 0, 1], [1, 0, 0], [0, -1, 0], () => { lit(15, phase(s.web, 0.3, 0.9)); lit(16, phase(s.web, 0.3, 0.9)); lit(0, known * phase(s.web, 0.3, 0.9)); }); w.done();
      if (known > 0.01) { const end1 = (i) => [lineAt(i, 1).x1 + 12, (n - i + 0.5) * LH], A = end1(16), B = end1(0), pts = cubic(A, [W * 0.56, A[1] + 6], [W * 0.56, B[1] - 6], B, 40).map(([x, y], i) => w.p([x, y, 150 * Math.sin((Math.PI * i) / 40) * s.web])).slice(0, Math.max(2, Math.round(41 * known))); halo(g, pts, look.spark, 5, 0.8 * s.web); g.line(pts, { stroke: look.edge, thick: 9, alpha: 0.5 * s.web, cap: "round" }).line(pts, { stroke: look.spark, thick: 6.5, alpha: s.web, cap: "round" }).line(pts, { stroke: look.flare, thick: 2, alpha: 0.8 * s.web, cap: "round" }); }
      const c = looks(st); w.decal([0, -BAR - 34, 0], [1, 0, 0], [0, -1, 0], () => g.type(`${c[0]} words, ${c[1].toLocaleString("en-US")} looks`, [0, 0], env.tall ? 44 : 36, { fill: look.spark, alpha: phase(s.web, 0.5, 1) })); w.done(); }
  },
  notes: {
    answer: "A model has no memory of the chat itself. For every word it writes, it looks back over the text so far, and it can only take in a fixed amount, its context window, and no more. When a chat grows past that limit, the oldest lines usually fall outside, and the model loses what was said there unless a note of it is put back in.",
    meet: [
      ["Long chats", "When a chatbot loses track of a rule you set an hour ago, the rule may have slid out. Say it again and it is back inside."],
      ["Apps that remember you", "Many keep a short list of notes about you and slip it into the text before every chat. The model reads those notes as if they were new."],
      ["Summaries", "Coding tools often shrink the older part of a long session to a summary, so that more of it fits."],
      ["Whole books", "Some models since 2024 take in a million tokens. That is roughly 750,000 English words, more than War and Peace."],
    ],
    number: ["2,048", "How many tokens GPT-3 could take in at once in 2020, about 1,500 words. A token is a word or a piece of one."],
    wrong: ["The model learns about you as you talk.", "Its settings stay the same during a chat. What you told it is only in the text it is given each time."],
    about: { name: "Context window", wiki: "https://en.wikipedia.org/wiki/Context_window" }, see: ["ai/attention", "ai/token", "internet/cache", "computing/memory"],
  },
};

/** Threads from every word in the frame back to every word before it, arching over the strip. The newest word's own threads are lit. */
function web(g, look, w, s, k) {
  const dots = []; for (let i = 0; i < 17; i++) { if (s.n < i + 0.5) continue; const u = up(i, s.n), on = smooth(clamp((s.size - u + 0.5) / 0.25)); if (on <= 0) continue; for (const [a, b] of lineAt(i, k).at) dots.push([(a + b) / 2, (u - 0.5) * LH, on, i]); }
  const { ctx, px } = g, o = w.p([0, 0, 0]), X = w.p([1, 0, 0]), Y = w.p([0, 1, 0]), Z = w.p([0, 0, 1]), ex = [X[0] - o[0], X[1] - o[1]], ey = [Y[0] - o[0], Y[1] - o[1]], ez = [Z[0] - o[0], Z[1] - o[1]], P = (x, y, z) => [o[0] + x * ex[0] + y * ey[0] + z * ez[0], o[1] + x * ex[1] + y * ey[1] + z * ez[1]], pts = dots.map((d) => P(d[0], d[1], 0)), grow = s.web;
  ctx.save(); ctx.lineCap = "butt";
  const arc = (a, b) => { const A = dots[a], B = dots[b], d = Math.hypot(A[0] - B[0], A[1] - B[1]), c = P(((A[0] + B[0]) / 2) * (1 + (d / 420) * grow), (A[1] + B[1]) / 2, (14 + d * 0.62) * grow); ctx.moveTo(...pts[a]); ctx.quadraticCurveTo(...c, ...pts[b]); };
  let from = 0; while (from < dots.length) { let to = from; while (to < dots.length && dots[to][3] === dots[from][3]) to++; ctx.beginPath(); for (let a = from; a < to; a++) for (let b = a + 1; b < dots.length - 1; b++) arc(a, b); ctx.strokeStyle = mix(look.rose, look.bone, (dots[from][3] % 4) / 4); ctx.globalAlpha = 0.24 * dots[from][2] * smooth(clamp(grow * 3)); ctx.lineWidth = 0.7 * px; ctx.stroke(); from = to; }
  for (const [wd, al] of [[5, 0.1], [1.3, 0.85]]) { ctx.beginPath(); for (let a = 0; a < dots.length - 1; a++) arc(a, dots.length - 1); ctx.strokeStyle = look.spark; ctx.globalAlpha = al * smooth(clamp(grow * 3)); ctx.lineWidth = wd * px; ctx.stroke(); }
  ctx.restore();
  for (const p of pts) g.dot(p, 1.8, look.bone, { alpha: 0.8 * grow });
}
