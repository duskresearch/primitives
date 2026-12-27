import { TAU, clamp, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { halo, softmax } from "./parts.mjs";

// One line, finished a hundred times by a small model. Each try is a thread, so a bundle is as thick as its odds.
// The numbers beside the words are scores, chosen for this page. softmax turns them into odds, the way every language model does.
const NEXT = {
  "": { sky: 3.73, rooster: 3.33, birds: 3.04, sun: 1.6, fog: 1.4 },
  sun: { rose: 1.4, came: 0 }, sky: { turned: 2.56, was: 2.3, grew: 2.08, went: 1.79, lit: 1.61 }, rooster: { shook: 0.5, crowed: 3.22, ran: 0.1 }, birds: { woke: 0.5, began: 2.9, flew: 0.1 }, fog: { lifted: 1.1, hung: 0 },
  "sky turned": { pink: 1.79, red: 1.39, gold: 1.1 }, "sky was": { clear: 1.6, still: 1.1, low: 0.7 }, "sky grew": { bright: 1.6, pale: 1.1 }, "rooster crowed": { twice: 1.61, loudly: 2.64, again: 1.39, once: 0.7 }, "birds began": { singing: 2.77, early: 0.69 },
};
/** Whole threads for a list of odds: share them out, then give what is left to the largest remainders. */
const share = (odds, n) => { const raw = odds.map((p) => p * n), out = raw.map(Math.floor), left = n - out.reduce((a, b) => a + b, 0); raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => out[i]++); return out; };
const PITCH = 5, W = 196, COL = 560, SLAB = 516, X = (d) => (d ? 60 + d * COL : 0);
const NODES = [], THREADS = [];
(function grow(path, n, d, parent) {
  const key = path.join(" "), list = NEXT[key]; if (!list || d > 3) return;
  const words = Object.keys(list), counts = share(softmax(Object.values(list)), n);
  words.forEach((word, i) => { if (!counts[i]) return; const node = { word, n: counts[i], d, parent, key: [...path, word].join(" "), kids: [] }; NODES.push(node); parent?.kids.push(node); grow([...path, word], counts[i], d + 1, node); });
})([], 100, 1, null);
const level = (d) => NODES.filter((o) => o.d === d), HUES = { sun: "bone", sky: "smoke", rooster: "clay", birds: "rose", fog: "celadon" };
// Where every word sits. Families stay in order, so no thread ever crosses another.
const HALF = [0, 1, 2, 3].map((d) => {
  if (!d) return 0; const all = level(d); let y = 0, last = null;
  if (d === 3) { // words of the third column, with loose threads for parents that have none listed
    for (const p of level(2)) { y += 26; if (!p.kids.length) { p.loose = y; y += p.n * 8; continue; } for (const o of p.kids) { o.h = Math.max(48, o.n * PITCH + 18); o.y = y + o.h / 2; y += o.h + 18; } }
  } else for (const o of all) { o.h = Math.max(48, o.n * PITCH + 18); if (last && last !== o.parent) y += 26; last = o.parent; o.y = y + o.h / 2; y += o.h + (d === 1 ? 40 : 20); }
  for (const o of all) o.y -= y / 2; if (d === 3) for (const p of level(2)) if (p.loose != null) p.loose -= y / 2;
  return y / 2;
});
// Put the rooster on a level line, so its bundle runs nearly straight across the page.
[["rooster", 1, 34], ["rooster crowed", 2, 40], ["rooster crowed loudly", 3, 52]].forEach(([key, d, to]) => { const k = to - NODES.find((o) => o.key === key).y; for (const o of level(d)) o.y += k; if (d === 3) for (const p of level(2)) if (p.loose != null) p.loose += k; });
for (const o of NODES.filter((q) => !q.kids.length)) for (let j = 0; j < o.n; j++) { const way = o.d === 3 ? [o.parent.parent, o.parent, o] : [o.parent, o]; THREADS.push({ way, loose: o.d === 2 ? o.loose + (j + 0.5) * 8 : null }); }
for (const o of NODES) o.threads = THREADS.map((t, i) => (t.way.includes(o) ? i : -1)).filter((i) => i >= 0);
const EASE = range(23, (i) => i / 22), bend = (a, b, y0, y1) => EASE.map((u) => [lerp(a, b, u), lerp(y0, y1, smooth(u))]);
/** A leg of a thread: from word d to word d + 1. */
THREADS.forEach((t, i) => {
  const y = [(i - 49.5) * PITCH, ...t.way.map((o) => o.y + (o.threads.indexOf(i) - (o.n - 1) / 2) * PITCH)]; if (y.length < 4) y.push(t.loose);
  t.y = y; t.legs = range(3, (d) => [...bend(X(d) + (d ? W / 2 : 110), X(d + 1) - W / 2, y[d], y[d + 1]), [X(d + 1) + W / 2, y[d + 1]]]);
  t.legs.push(bend(X(3) + W / 2, X(3) + W / 2 + 420, y[3], y[3] * 1.16 + (hash(i, 3) - 0.5) * 30)); t.all = t.legs.flat();
});
/** Beam search. Try every next word of the k sentences we have, then keep the k with the most threads. */
const search = (k) => { const keep = []; let front = level(1); for (let d = 0; d < 3; d++) { const best = [...front].sort((a, b) => b.n - a.n).slice(0, k); keep.push(best); front = best.flatMap((o) => o.kids); } return keep; };
const KEEP = [null, search(1), search(2), search(3)], frontX = (run) => 110 + run * (COL + W / 2 - 50) - Math.max(0, run - 1) * (W / 2 - 50);
const goal = (k) => KEEP[k][2][0], middle = (o, d) => (!d ? 0 : d === 1 ? o.parent.parent.y : d === 2 ? o.parent.y : o.y);
/** Height of the winning bundle at a place along the page. */
const ride = (k, x) => { const o = goal(k); for (let d = 0; d < 3; d++) { const a = X(d) + (d ? W / 2 : 110), b = X(d + 1) - W / 2; if (x < b) return lerp(middle(o, d), middle(o, d + 1), smooth(clamp((x - a) / (b - a)))); if (x < b + W) return middle(o, d + 1); } return o.y; };
// Past the third word every thread keeps splitting. Three words more, and nobody can follow them all.
const HAIRS = THREADS.map((t, i) => { const out = []; const go = (x, y, d, s) => { for (let k = 0; k < 3; k++) { const h = i * 27 + s * 3 + k, on = x + 380 + hash(h, d + 50) * 620, to = y * (1 + (on - x) / 3400) + (k - 1) * 150 / (d + 1) + (hash(h, d + 40) - 0.5) * 210; out.push(range(9, (q) => [lerp(x, on, q / 8), lerp(y, to, smooth(q / 8))])); if (d < 4 && on < 4700) { if (d < 2) go(on, to, d + 1, s * 3 + k); else out.push([[on, to], [on + 900, to * 1.25]]); } } }; const [x, y] = t.legs[3].at(-1); go(x, y, 0, 1); return out; });
/** Height of a thread at a place along the page. */
const heightAt = (t, x) => { const p = t.all; if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x < p[i][0]) return lerp(p[i - 1][1], p[i][1], (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1]; };
const at = (key) => NODES.find((o) => o.key === key), PINK = at("sky turned pink").y, TURNED = at("sky turned").y;

const LAST = Math.max(...level(2).map((o) => o.y + o.h / 2)), LOW = new Set(["birds", "sun", "fog"]), first = (o) => (o.parent ? first(o.parent) : o.word);
const END = 3.32; // where a finished search stops, a little past the third word
const state = (s, env) => { const b = ["one", "two", "three"], i = b.reduce((m, n, j) => ((env.since?.[n] ?? Infinity) < (env.since?.[b[m]] ?? Infinity) ? j : m), 0), t = env.since?.[b[i]] ?? Infinity; if (!env.hands) return { k: 2, run: s.run }; return t < 60 ? { k: i + 1, run: Math.min(END, t < 3.6 ? (() => { const u = (t / 3.6) * 3, d = Math.min(2, Math.floor(u)); return d + phase(u - d, 0.08, 0.86) + (d === 2 ? (END - 3) * phase(u - d, 0.7, 1) : 0); })() : END) } : { k: clamp(Math.round(s.k), 1, 3), run: s.run }; };

export default {
  ask: "Why can the likeliest next word lead to a worse sentence?",
  live: true, still: 0.6,
  opening: { grown: 3.7, cold: 1, greedy: 0, run: 0, pick: 0, k: 2, many: 0, tally: 0, hush: 0 },
  frame: [-140, -420, 900, 900], tall: [-130, -480, 830, 980],
  title: { set: { run: 3.6, pick: 1, cold: 0.95 }, frame: [330, -330, 1240, 800], tall: [430, -430, 620, 900], at: "bl" },
  beats: [
    { say: "A small model finishes this line a hundred times. Each try is a thread. 42 of them go on with sky, and only 28 with rooster.", at: "r", set: { grown: 1.12 }, frame: [-130, -330, 930, 690], tall: [-95, -390, 830, 800] },
    { say: "Take the likeliest word every time, and the line goes sky, then turned, then pink.", at: "tl", set: { greedy: END, cold: 0.5 }, frame: [-120, PINK - 60, 2130, 430 - PINK], tall: [1000, PINK - 60, 880, 1330] },
    { say: "But a sky can do many things. Its threads scatter at every word, and only 6 of the hundred end up here.", at: "tl", set: { greedy: END, cold: 0.5 }, frame: [1480, PINK - 60, 520, 270], tall: [1600, PINK - 56, 330, 560] },
    { say: "Rooster began with fewer. But a rooster nearly always crows, so its threads stay together, and 14 arrive.", at: "bl", set: { run: END, pick: 1, cold: 0.5, hush: 1 }, frame: [440, -250, 1480, 620], tall: [980, -390, 860, 960] },
    { say: "With 50,000 words to choose from, three more make 125 trillion lines.", size: "l", at: "tl", set: { many: 1, cold: 1 }, frame: [-130, -1150, 3700, 2300], tall: [900, -2000, 2700, 4000], room: [0.03, 0.25, 1, 1.04] },
    { say: "Nobody can follow them all, so the model keeps two lines going. Sky and rooster stay lit, and every other start is dropped.", at: "r", set: { run: 1.42, cold: 0.26, grown: 1.42 }, frame: [-130, -330, 1130, 690], tall: [330, -400, 660, 860] },
    { say: "Each line tries all its next words. The two bundles with the most threads go on, and the rest are dropped.", at: "tl", set: { run: 2.42, cold: 0.26, grown: 2.42 }, frame: [480, TURNED - 60, 1160, 640], tall: [890, TURNED - 60, 700, 1060] },
    { say: "The thicker one wins. Sky was the likelier start, but its threads split among many next words. Rooster led to one that was nearly sure, and a second line kept it alive.", at: "r", set: { run: END, pick: 1, cold: 0.26, grown: END }, frame: [1010, -230, 1010, 560], tall: [1290, -330, 700, 900] },
  ],
  play: { say: "Two lines found a sentence with 14 threads. A better one is hiding in here. Find it, then drag the light back to see where two lines lost it.", at: "tl", buttons: "left", room: [0, 0.085, 1, 0.985], tallRoom: [0, 0.235, 1, 0.8], set: { grown: END, greedy: 0, run: END, pick: 1, cold: 0.26, many: 0, k: 2, tally: 1 }, frame: [-130, PINK - 50, 2270, LAST - PINK + 90], tall: [505, PINK - 60, 1570, 1500] },
  choices: true, buttons: ["one", "two", "three"].map((name, i) => ({ name, label: `Keep ${name}`, from: 9, lasts: 3.8, set: { k: i + 1, run: END } })),
  handles: [{ key: "run", min: 1, max: END, label: "How far the search has gone, in words", from: 9, value: (s, env) => { const { k, run } = state(s, env), d = clamp(Math.floor(run + 0.02), 1, 3), o = goal(k), way = [o.parent.parent, o.parent, o].slice(0, d); return `Keeping ${["", "one line", "two lines", "three lines"][k]}: at dawn the ${way.map((q) => q.word).join(" ")}, ${way.at(-1).n} threads`; }, at: (s, env) => { const { k, run } = state(s, env), x = frontX(run); return [x, ride(k, x)]; }, drag: (p) => { let lo = 1, hi = END; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (frontX(m) < p[0]) lo = m; else hi = m; } return lo; } }],
  draw(g, s, env) {
    const { look, view } = env, t = env.t || 0, { k, run } = state(s, env), cold = s.cold;
    // two searches can be lit: the greedy one, which keeps a single line, and the beam
    const lights = [[1, s.greedy, 0], [k, run, s.pick]].filter((q) => q[1] > 0.01);
    const lose = (o, kk, r, pick) => (pick && r > 3 && o !== goal(kk).parent && o !== goal(kk).parent.parent && o !== goal(kk) ? pick * phase(r, 3, 3.28) : 0);
    const lit = new Map(), touch = (o, v) => lit.set(o, Math.max(lit.get(o) || 0, v));
    for (const [kk, r, pick] of lights) for (const o of NODES) {
      const here = phase(r, o.d - 0.24, o.d - 0.02); if (here <= 0 || (o.parent && !KEEP[kk][o.d - 2].includes(o.parent))) continue;
      touch(o, KEEP[kk][o.d - 1].includes(o) ? here * (1 - 0.8 * lose(o, kk, r, pick)) : here * 0.5 * (1 - phase(r, o.d, o.d + 0.4)));
    }
    const edgeX = frontX(s.grown) + s.many * 160, clipTo = (x, f) => g.with({ clip: [[view[0] - 50, view[1] - 50], [x, view[1] - 50], [x, view[3] + 50], [view[0] - 50, view[3] + 50]] }, f);
    // every thread, unlit, in the color of its first word
    clipTo(edgeX, () => { for (const [word, hue] of Object.entries(HUES)) {
      const mine = THREADS.filter((q) => q.way[0].word === word).map((q) => q.all), c = mix(look.ground, look[hue], (0.16 + 0.66 * cold) * (LOW.has(word) ? 1 - 0.72 * s.hush : 1));
      g.line(mine, { stroke: look.edge, thick: 3.9 }).line(mine, { stroke: shade(c, -0.18), thick: 2.6 }).line(mine.map((l) => l.map(([x, y]) => [x, y - 0.6])), { stroke: shade(c, 0.35), thick: 0.8, alpha: 0.35 + 0.5 * cold });
    } });
    if (s.many > 0) { const x0 = X(3) + W / 2 + 160; clipTo(lerp(x0, x0 + 3600, s.many ** 1.5), () => { THREADS.forEach((q, i) => g.line(HAIRS[i], { stroke: mix(look.ground, look[HUES[q.way[0].word]], 0.62), width: 0.8, alpha: 0.75 })); }); }
    // the light, poured from the left
    for (const [kk, r, pick] of lights) clipTo(frontX(r), () => {
      for (const o of NODES) {
        const kept = KEEP[kk][o.d - 1].includes(o); if (o.parent && !KEEP[kk][o.d - 2].includes(o.parent)) continue;
        const a = kept ? 1 - 0.75 * lose(o, kk, r, pick) : 0.6 * (1 - phase(r, o.d, o.d + 0.4)), end = o.d === 3 && kept; if (a < 0.02) continue;
        const legs = o.threads.map((i) => THREADS[i].legs[o.d - 1]).concat(end ? o.threads.map((i) => THREADS[i].legs[3]) : []), mid = legs[Math.floor(o.n / 2)];
        if (kept) { halo(g, mid, look.spark, 4 + o.n * 0.3, a * 0.8, "butt"); if (end) halo(g, legs[o.n + Math.floor(o.n / 2)], look.spark, 4 + o.n * 0.3, a * 0.8, "butt"); }
        g.line(legs, { stroke: mix(look.brass, look.spark, kept ? 1 : 0.5), thick: 3, alpha: a }).line(legs, { stroke: look.flare, thick: 1.1, alpha: a * 0.8 });
        if (kept) for (let q = 0; q < 5; q++) g.line(legs.filter((_, i) => i % 5 === q), { stroke: look.flare, thick: 3.2, alpha: a * 0.85, dash: [16, 584], dashAt: -((t * 150 + q * 233 + o.d * 60) % 600), cap: "round" });
      }
    });
    for (const [kk, r] of lights) if (r < 3.45 && r > 0.02 && !env.thumb) { const x = frontX(r); g.glow([x, ride(kk, x)], 70, look.spark, 0.5);
      const d = r >= 3 ? 3 : Math.floor(r + 0.12); if (Math.abs(x - X(d)) > W / 2 + 4) for (const o of d ? KEEP[kk][d - 1] : [null]) { const a = o ? 1 - 0.75 * lose(o, kk, r, s.pick) : 1; for (const i of o ? o.threads : range(100, (q) => q)) g.circle([x, heightAt(THREADS[i], x)], 2.6, { fill: look.flare, alpha: a * phase(Math.abs(x - X(d)), W / 2 + 4, W / 2 + 40) }); } }
    // a bright tip on every thread that is still on its way
    if (s.grown < 3.6 && run < s.grown - 0.02) { const on = 1 - phase(s.grown, 3.4, 3.6); for (const q of THREADS) g.circle([edgeX, heightAt(q, edgeX)], 2.7, { fill: mix(look[HUES[q.way[0].word]], look.ink, 0.45), alpha: on * (0.25 + 0.75 * cold) }); }
    // the words
    const w = space(g, { yaw: 0, pitch: 12 }), c12 = Math.cos((12 * TAU) / 360), z = (y) => -y / c12, faces = [];
    const tile = (o, mid, y, wide, h, on, seen, lines) => { const x = mid - (wide / 2) * (1 - seen); // it opens to the right, from the side where the threads come in
      if (seen <= 0 || x + wide < view[0] - 80 || x - wide > view[2] + 80 || y + h < view[1] - 60 || y - h > view[3] + 60) return;
      const quiet = o && LOW.has(first(o)) ? s.hush : 0, dim = Math.max((1 - on) * (0.5 - 0.42 * cold), 0.88 * quiet), big = env.tall ? s.tally : 0, type = 39 + (h < 60 ? 9 : 15) * big, lift = h < 60 ? 4 * big : 0, color = mix(mix(look.bone, look.spark, on * 0.9), look.ground, dim + (1 - on) * 0.04);
      if (on > 0.05) g.glow([x, y], wide * 0.8 + h * 0.4, look.spark, 0.3 * on);
      w.box({ at: [x, 46, z(y + h / 2)], size: [wide * seen, 90, h / c12], color });
      faces.push(() => { if (seen < 0.03) return; g.with({ at: [x, y], scale: [seen, 1], alpha: 1 - 0.8 * quiet }, () => { // it opens like a flap, lettering and all
        const ink = mix(look.edge, look.plum, 0.14), H = wide / 2, V = h / 2;
        g.rect(-H + 5, -V + 5, wide - 10, h - 10, { stroke: shade(color, -0.42), width: 0.8, alpha: 0.5, r: 1.5 }).line([[-H + 1, -V + 1.4], [H - 1, -V + 1.4]], { stroke: shade(color, 0.7), width: 1.2, alpha: 0.8 });
        // brass reeds: a slot for every thread
        for (const e of o ? [-1, 1] : [1]) { g.rect(e * H - 4, -V, 8, h, { fill: g.linear([e * H - 4, 0], [e * H + 4, 0], [[0, shade(look.brass, -0.3 * dim)], [0.35, shade(look.brass, 0.4 - dim)], [1, shade(look.brass, -0.5)]]), stroke: look.edge, width: 0.9 }); const m = o ? o.n : 100; g.line(range(m, (j) => [[e * H - 3, (j - (m - 1) / 2) * PITCH], [e * H + 3, (j - (m - 1) / 2) * PITCH]]), { stroke: mix(look.edge, look.spark, on), thick: 2.2 }); }
        if (!o) return lines.forEach((l, i) => g.type(l, [0, (i - 1) * 74 + 1.4], 70, { fill: shade(color, 0.7), alpha: 0.7 }).type(l, [0, (i - 1) * 74], 70, { fill: ink }));
        g.type(o.word, [-H + 17, -1 - lift], type, { fill: shade(color, 0.7), anchor: "start", alpha: 0.7 }).type(o.word, [-H + 17, -2 - lift], type, { fill: ink, anchor: "start" }).type(String(o.n), [H - 15, -1], 25, { fill: mix(ink, color, 0.12), anchor: "end", alpha: 1 - big });
      }); });
    };
    tile(null, 0, 0, 220, SLAB, 0.0, 1, ["At", "dawn", "the"]);
    for (const o of NODES) tile(o, X(o.d), o.y, W, o.h, lit.get(o) || 0, clamp((edgeX - X(o.d) + W / 2) / W));
    w.done(); faces.forEach((f) => f());
    // how many threads each finished line brought to the end
    if (s.tally > 0 && run > 3) for (const o of KEEP[k][2]) { const best = o === goal(k), y = lerp(o.y, THREADS[o.threads[Math.floor(o.n / 2)]].legs[3].at(-1)[1], 0.28); g.label(String(o.n), [env.tall ? Math.min(frontX(END), view[2] - 26 * g.px) : frontX(END) + 26 * g.px, y - (env.tall ? 30 * g.px : 0)], { size: best ? 30 : 18, bold: best, anchor: env.tall ? "middle" : "start", color: best ? look.spark : look.soft, alpha: s.tally * phase(run, 3.12, END), halo: look.ground }); }
  },
  notes: {
    answer: "Because each word changes what can follow. A likely first word may open onto many weak choices, while a less likely one leads somewhere nearly certain. Beam search keeps a few unfinished sentences going at once, compares the odds of each whole line, and picks the best one at the end.",
    meet: [["Translation", "Translation programs leaned on beam search for years. Google’s 2016 system typically kept 8 to 12 lines going, and its makers found that 4, or even 2, did nearly as well."], ["Speech to text", "Many words sound alike. A dictation program holds several versions of what you said and settles once the later words make one of them likelier."], ["Chatbots", "They mostly do without it. The likeliest sentence of all is often a dull one, so a chatbot picks each word by chance, with likely words picked more often."]],
    number: ["100,000", "Choices to weigh for each new word, when a model knows 50,000 words and keeps two lines going. Following every branch for three words would mean 125 trillion."],
    wrong: ["Beam search always finds the likeliest sentence.", "It finds the best among the lines it kept. Keep three on the last screen and a better one turns up that two had missed. The odds here come from a toy model made for this page, but real ones have the same trouble."],
    about: { name: "Beam search", wiki: "https://en.wikipedia.org/wiki/Beam_search" }, see: ["ai/next-word", "ai/temperature", "ai/loss"],
  },
};
