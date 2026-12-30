import { TAU, along, clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { BLOCK, DISCS, STACK, STEP, THICK, attend, blend, block, coat, features, numbers, radius, rod, strand, strandPath, totem } from "./parts.mjs";

// The sentence stands in a half circle around the word that looks, because in attention near and far words are equally easy to reach.
const KINDS = "water sky light metal animal person female royal kitchen money ground grammar".split(" "), vec = (o) => KINDS.map((k) => o[k] ?? 0);
const HE = vec({ person: 0.95, grammar: 0.35 }), LEFT = vec({ grammar: 0.6, person: 0.35, ground: 0.25 }), AT = vec({ grammar: 0.95, ground: 0.15 });
const TEXT = ["He", "left", "the", "boat", "at", "the", "bank"], SPOT = 3, ME = 6;
const set = (w) => [HE, LEFT, "the", w, AT, "the", "bank"].map((v) => features(v)), WITH = [set("boat"), set("gold")];
// What bank asks for: water, money, land. Every weight below is worked out from this and the words themselves.
const ASK = { water: 1, money: 1, ground: 0.55, metal: 0.3, person: 0.12 };
const SHARE = WITH.map((ws) => range(7, (i) => (i ? attend(ws.slice(0, i), i === ME ? ASK : undefined, i === ME ? 3 : 2.6) : [])));
const BEFORE = numbers("bank"), AFTER = WITH.map((ws, k) => numbers(blend("bank", ws.slice(0, ME), SHARE[k][ME])));
// The same look, taken again on each layer below, starting from what bank had become on the one above.
const LATER = []; for (let k = 0, f = blend("bank", WITH[0].slice(0, ME), SHARE[0][ME]); k < 4; k++) { LATER.push(numbers(f)); f = blend(f, WITH[0].slice(0, ME), SHARE[0][ME]); }
const NUMS = WITH.map((ws) => ws.map((v) => numbers(v)));
// The table: an oval that lies wide on a desktop and deep on a phone. Bank stands at the near side, the earlier words around the rest.
const WIDE = [[-585, 129], [-420, 319], [-228, 408], [228, 408], [420, 319], [585, 129], [0, -150]], DEEP = [[-300, -120], [-318, 180], [-165, 450], [165, 450], [318, 180], [300, -120], [0, -440]];
const TOP = BLOCK[2] + STACK + 11, spot = (i, tall) => (tall ? DEEP : WIDE)[i], TABLE = (tall) => (tall ? { c: [0, 20], rx: 460, ry: 660 } : { c: [0, 90], rx: 770, ry: 540 });
const camera = (s, tall, at = [0, 0]) => ({ yaw: tall ? s.spin : s.yaw, pitch: tall ? s.high : s.pitch, at }); // a phone looks down from higher, and turns the table less
const oval = (rx, ry, n = 96) => range(n, (i) => [rx * Math.cos((i / n) * TAU), ry * Math.sin((i / n) * TAU)]);
const MARK = [..."ATTENTION IS ALL YOU NEED"]; // the title of the 2017 paper, set into the front of the table
/** A frame around bank: [left, top, width, height] measured from the middle of its foot on the page. */
const around = (yaw, pitch, tall, [x, y, w, h]) => { const [a, b] = spot(ME, tall); return [a * Math.cos(rad(yaw)) - b * Math.sin(rad(yaw)) + x, -(a * Math.sin(rad(yaw)) + b * Math.cos(rad(yaw))) * Math.sin(rad(pitch)) + y, w, h]; };

export default {
  ask: "How does a model know which bank you mean?",
  live: true, still: 0.6,
  opening: { yaw: 0, pitch: 24, spin: 0, high: 42, look: 0, even: 0, pct: 0, take: 0, was: 0, swap: 0, all: 0, deep: 0, who: ME },
  frame: [-700, -410, 1400, 640], tall: [-400, -500, 800, 940],
  title: { set: { look: 1, yaw: -9, pitch: 13, spin: -9, high: 36, take: 1 }, frame: [-600, -432, 1200, 570], tall: [-365, -590, 730, 990], at: "bl", room: [0, 0.03, 1, 0.695], tallRoom: [0, 0.07, 1, 0.76] },
  beats: [
    { say: "He left the boat at the bank. That last word could mean the edge of a river, or a place that keeps money.", set: { yaw: 3, spin: 3 }, frame: [-700, -410, 1400, 640], tall: [-400, -500, 800, 940], at: "bl" },
    { say: "Inside the model each of these words is a stack of numbers, drawn here as discs. A wide disc is a large number. On its own, bank is the same stack in every sentence.", set: { yaw: -12, pitch: 34, spin: -12, high: 40 }, frame: around(-12, 34, false, [-150, -236, 300, 310]), tall: around(-12, 40, true, [-140, -235, 280, 330]), at: "r" },
    { say: "Bank looks back. It asks every earlier word the same thing: anything about water, money or land?", set: { yaw: 0, pitch: 55, high: 56, look: 1, even: 1 }, frame: [-700, -515, 1400, 915], tall: [-430, -540, 860, 1100], at: "tl" },
    { say: "The better a word fits, the more attention it gets. Boat gets 83 percent. The little words share what is left.", set: { yaw: 7, pitch: 36, spin: -4, high: 46, look: 1, pct: 1 }, frame: [-690, -490, 1380, 790], tall: [-405, -560, 810, 1050], low: { frame: [-690, -620, 1380, 920] }, at: "bl" },
    { say: "Then bank takes in the numbers of the others, each by its share. Most of what arrives is boat.", set: { yaw: -13, pitch: 19, spin: -13, high: 34, look: 1, take: 0.5 }, frame: [-350, -500, 860, 620], tall: [-330, -610, 700, 920], at: "tl" },
    { say: "The dashed line shows where bank started. Now it has nearly the outline of boat. This bank is the edge of a river.", set: { yaw: -27, pitch: 11, spin: -7, high: 27, look: 1, take: 1, was: 1 }, frame: [-215, -395, 740, 470], tall: [-215, -450, 540, 720], at: "tl" },
    { say: "Trade boat for gold, and the same bank fills up with money.", size: "l", set: { yaw: -14, pitch: 20, spin: -10, high: 40, look: 1, take: 1, swap: 1 }, frame: [-690, -478, 1380, 676], tall: [-400, -570, 800, 1010], at: "tl" },
    { say: "Every word looks back like this, all at the same time. That is called self-attention.", set: { yaw: 4, pitch: 60, spin: 3, high: 58, look: 1, take: 1, all: 1 }, frame: [-655, -610, 1435, 1020], tall: [-430, -570, 860, 1130], at: "r", room: [0, 0.03, 0.645, 1] },
    { say: "GPT-3 does it in 96 layers, one after another.", set: { yaw: -8, pitch: 17, spin: -8, high: 25, look: 1, take: 1, deep: 1 }, frame: [-740, -430, 1500, 1640], tall: [-450, -560, 900, 1600], at: "r", room: [-0.05, 0, 0.65, 1], tallRoom: [0, 0.07, 1, 1] },
    { say: "Bank comes in with all its meanings mixed together. It takes in the numbers of the words that fit, and those tip it toward river or money.", set: { yaw: 1, pitch: 15, spin: -6, high: 30, look: 1, take: 1 }, frame: [-560, -450, 1120, 600], tall: [-390, -530, 780, 910], at: "bl" },
  ],
  play: { say: "Carry the lamp from word to word and see which earlier words each one looks back at. One word has nobody to look at. Find it.", at: "bl", set: { look: 1, take: 1, pct: 1, was: 0, swap: 0, all: 0, deep: 0, yaw: -5, pitch: 34, spin: -5, high: 46 }, frame: [-690, -490, 1380, 780], tall: [-405, -612, 810, 1112], low: { frame: [-690, -610, 1380, 900] } },
  handles: [{ key: "who", min: 0, max: 6, step: 1, from: 11, glide: true, keeps: true, label: "The word that looks back", value: (s) => { const i = Math.round(s.who), ws = TEXT.map((v, j) => (j === SPOT && s.swap > 0.5 ? "gold" : v)), row = SHARE[s.swap > 0.5 ? 1 : 0][i], j = row.indexOf(Math.max(...row)); return i ? `${ws[i]} looks back, and ${ws[j]} gets ${Math.round(row[j] * 100)} percent of its attention` : "He is the first word and has nobody to look back at"; }, at: (s, env) => { const a = Math.floor(s.who), b = Math.min(6, a + 1), t = s.who - a, p = tops(s, env); return [lerp(p[a][0], p[b][0], t), lerp(p[a][1], p[b][1], t)]; }, drag: (p, s, env) => { let best = 0, d = 1e9; tops(s, env).forEach((q, i) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; best = i; } }); return best; } }],
  buttons: [{ name: "gold", label: "Put in gold", from: 11, lasts: 1.4, set: { swap: 1 } }, { name: "boat", label: "Put in boat", from: 11, lasts: 1.4, set: { swap: 0 } }],
  thumb: 0, strip: [1, 4, 6, 9],
  draw(g, s, env) {
    const { look, t, tall } = env, pitch = tall ? s.high : s.pitch, sin = Math.sin(rad(pitch)), cos = Math.cos(rad(pitch)), out = phase(s.swap, 0.12, 0.56), inn = phase(s.swap, 0.44, 0.9), high = 1100;
    const { c, rx, ry } = TABLE(tall), at = TEXT.map((_, i) => spot(i, tall)), lit = (i) => clamp(1 - Math.abs(s.who - i));
    /** The table, seen at a place on the page. far: 0 for the one we follow, 1 to 4 for the layers under it. */
    const table = (place, far) => {
      const cam = camera(s, tall, place), body = mix(mix(look.plum, look.night, 0.72), look.ground, far * 0.14), w = space(g, cam); w.extrude({ at: [...c, -26], shape: oval(rx, ry), h: 26, smooth: true, color: body }); w.done();
      const q = space(g, cam); q.decal([...c, 0], [1, 0, 0], [0, -1, 0], () => {
        g.poly(oval(rx - 22, ry - 22), { stroke: look.edge, thick: 5, alpha: 0.5 }).poly(oval(rx - 22, ry - 22), { stroke: look.brass, thick: 3, alpha: 0.75 - far * 0.12 });
        g.with({ scale: [1, ry / rx] }, () => g.circle([0, 0], rx * 0.66, { fill: g.radial([0, 0], rx * 0.66, [[0, alpha(look.spark, 0.13)], [1, alpha(look.spark, 0)]]) }));
        if (far) return; const X = rx - 47, Y = ry - 47, wide = MARK.map((ch) => (ch === " " ? 14 : g.measure(ch, 25, { weight: 500 }) + 11)); let a = -wide.reduce((u, v) => u + v, 0) / 2 / X; // brass letters let into the wood along the near edge
        MARK.forEach((ch, i) => { const go = () => wide[i] / 2 / Math.hypot(X * Math.cos(a), Y * Math.sin(a)); a += go(); g.type(ch, [X * Math.sin(a), Y * Math.cos(a)], 25, { fill: look.brass, weight: 500, rot: Math.atan2(-Y * Math.sin(a), X * Math.cos(a)), alpha: 0.85 }); a += go(); });
      }); q.done();
    };
    // the layers underneath, each a little further along. They slide out from under this one.
    const deep = clamp(s.deep) ** 1.4, drop = (tall ? 800 : 545) * cos;
    if (deep > 0.004) for (let k = 3; k >= 1; k--) {
      const y = k * drop * deep; if (y - ry * sin - TOP * cos - 260 > env.view[3]) continue; const w = space(g, camera(s, tall, [0, y])), foot = w.p([...at[ME], 0]); table([0, y], k);
      TEXT.forEach((word, i) => { const [px, py] = at[i], l = i === ME ? 1 : 0, dim = l ? 0 : i === SPOT ? 0.25 : 0.6 + 0.05 * k; block(w, look, { at: [px, py, 0], text: word, lit: l, dim, type: 42 }); totem(w, look, { at: [px, py, BLOCK[2]], nums: l ? LATER[k] : NUMS[0][i], lit: l, dim }); }); w.done();
      const tip = at.map(([px, py]) => w.p([px, py, TOP])); strand(g, look, tip[ME], tip[SPOT], SHARE[0][ME][SPOT], { rise: 0.3, t });
      const gap = drop * deep - TOP * cos; if (gap > 4) g.with({ alpha: phase(gap, 4, 90) }, () => rod(g, look, [[foot[0], foot[1] - drop * deep], tip[ME]], { t, thick: 8 }));
    }
    table([0, 0], 0);
    const w = space(g, camera(s, tall));
    const share = (i, j) => { const a = SHARE[0][i][j] ?? 0, b = SHARE[1][i][j] ?? 0; return j === SPOT ? a * (1 - phase(s.swap, 0, 0.14)) + b * phase(s.swap, 0.86, 1) : lerp(a, b, s.swap); };
    const got = range(7, (j) => range(7, (i) => (j < i ? lit(i) * lerp(share(i, j), 0.05, s.even) * s.look : 0)).reduce((a, b) => a + b, 0));
    const mine = BEFORE.map((v, i) => { const u = phase(s.take, i * 0.035, 0.62 + i * 0.035); return lerp(v, lerp(AFTER[0][i], AFTER[1][i], phase(s.swap, 0.1 + i * 0.03, 0.55 + i * 0.035)), u); });
    const one = (i, word, nums, z, k) => { const [x, y] = at[i], l = lit(i), dim = clamp(0.62 - 0.62 * Math.max(l, got[i] * 1.3, s.all * 0.45)) * (1 - l); w.shadow([x, y, 0], 96, 72, 0.5 * k); block(w, look, { at: [x, y, z], text: word, lit: l, dim, type: 42 }); totem(w, look, { at: [x, y, z + BLOCK[2]], nums, lit: l, dim }); };
    TEXT.forEach((word, i) => {
      if (i === SPOT) { if (out < 0.999) one(i, "boat", NUMS[0][i], out * high, 1 - out); if (inn > 0.001) one(i, "gold", NUMS[1][i], (1 - inn) * high, inn); }
      else one(i, word, i === ME ? mine : NUMS[0][i], 0, 1);
    });
    w.done();
    const tip = tops(s, env);
    // every other word looking back, quieter
    if (s.all > 0.01) for (let i = 1; i < ME; i++) for (let j = 0; j < i; j++) strand(g, look, tip[i], tip[j], Math.max(0.03, share(i, j) * 0.55), { grow: phase(s.all, i * 0.08, 0.5 + i * 0.09), rise: 0.42, t, color: mix(look.smoke, look.rose, i / 6), alpha: 0.75 * (1 - lit(i)) });
    // the word we follow looks back
    for (let i = 1; i < 7; i++) { const l = lit(i); if (l < 0.02 || s.look < 0.01) continue; for (let j = 0; j < i; j++) { const v = lerp(share(i, j), 0.05, s.even), grow = phase(s.look, 0.05 * (i - 1 - j), 0.7 + 0.05 * (i - 1 - j)) * l; if (v > 0.004) strand(g, look, tip[i], tip[j], v, { grow, rise: i === ME ? 0.3 : 0.1, t, alpha: v > 0.3 ? 1 : 1 - 0.85 * s.was }); } }
    // copies of everybody's numbers on their way to bank, the area of each ring in proportion to its word's share
    if (s.take > 0.01 && s.take < 0.99 && s.look > 0.5) for (const j of [0, 1, 2, 4, 5, SPOT]) { const path = strandPath(tip[j], tip[ME], 0.3), big = Math.sqrt(SHARE[0][ME][j] / SHARE[0][ME][SPOT]); for (let i = 0; i < DISCS; i++) { const u = clamp(s.take * 1.6 - i * 0.052), k = clamp(Math.sin(Math.PI * u) * 2.4); if (k < 0.02) continue; const q = along(path, u).p, r = radius(NUMS[0][j][i]) * big, o = (c, thick, a, dy = 0) => g.ellipse([q[0], q[1] + dy], r, r * w.eye[2], { stroke: c, thick, alpha: a * k }); o(look.edge, 9 * big + 2.5, 0.7, 2); o(shade(coat(look, i), 0.22), 8 * big, 1); o(look.flare, 1.6 * big, 0.7, -2 * big); } }
    // the outline bank came in with
    if (s.was > 0.01) for (const side of [-1, 1]) { const [x, y] = at[ME], line = range(DISCS, (i) => [0, STEP].map((dz) => { const q = w.p([x, y, BLOCK[2] + 3 + i * STEP + dz]); return [q[0] + side * radius(BEFORE[i]), q[1]]; })).flat(); g.line(line, { stroke: look.edge, width: 4.5, alpha: 0.55 * s.was, join: "round" }).line(line, { stroke: look.ink, width: 2, dash: [6, 4], alpha: s.was, join: "round" }); }
    if (s.pct > 0.01) for (let i = 1; i < 7; i++) for (let j = 0; j < i; j++) { const v = share(i, j), l = lit(i), big = v > 0.3, lid = radius(NUMS[0][j][DISCS - 1]) * sin; if (l > 0.02) g.label(`${Math.round(v * 100)}%`, [clamp(tip[j][0] + (big ? Math.sign(tip[j][0] - tip[i][0]) * 42 * g.px : 0), env.view[0] + 38 * g.px, env.view[2] - 38 * g.px), tip[j][1] - lid - (big ? 24 : 14) * g.px], { size: big ? 28 : 16, bold: big, color: big ? look.spark : look.ink, alpha: s.pct * l * phase(s.look, 0.5, 1), halo: look.ground }); }
  },
  notes: {
    answer: "The model compares the word bank with every word before it. Words that fit what bank is looking for, such as boat or gold, get most of the attention. Then bank takes in some of their numbers. After boat it leans toward rivers, and after gold it leans toward money.",
    meet: [["He, she and it", "In a long sentence, the word it is only useful once the model has worked out what it stands for. Attention can carry that over from many words back."], ["Translation", "Attention was first added to translation programs in 2014, so that each new word could look back at the right part of the original sentence."], ["The T in ChatGPT", "It stands for Transformer, a design from 2017. The paper that introduced it is called Attention Is All You Need."], ["Pictures too", "The same looking back and forth works between patches of a photograph, so image models use it as well."]],
    number: ["96", "The layers in GPT-3, a model from 2020. In every one of them each piece of text looks back 96 times over, and each look can search for something else."],
    about: { name: "Attention in machine learning", wiki: "https://en.wikipedia.org/wiki/Attention_(machine_learning)" }, see: ["ai/embedding", "ai/context-window", "language/word-order"],
  },
};
function tops(s, env) { const w = space(env?.g ?? { px: 1, look: env?.look }, camera(s, env?.tall)); return TEXT.map((_, i) => { const [x, y] = spot(i, env?.tall); return w.p([x, y, TOP]); }); }
