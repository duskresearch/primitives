import { space } from "../../engine/solid.mjs";
import { along, clamp, easeOut, hash, lerp, phase, rad, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { AFTER, CHOICES, HUNG, SENTENCE, block, coat, halo, hang, scores, softmax, wordWidth } from "./parts.mjs";

// Seen from the front. The words the model knows hang above, the line it is writing stands on a bench below, and between them the threads are laid end to end.
// Seven columns: the line stands in the same ones, so moon hangs straight above the empty place.
const WORDS = ["coin", "spoon", "cloud", "star", "mist", "sun", "moon"], FROM = WORDS.map((v) => CHOICES.indexOf(v)), RAW = scores(AFTER, CHOICES), SCORES = FROM.map((i) => RAW[i]), N = 7, MOON = 6, MIST = 4, PITCH = 12, C = Math.cos(rad(PITCH));
// near: how far the bench comes up on the title. long: how much longer every thread hangs there.
const size = (tall) => tall ? { gap: 100, W: 94, reach: 660, rail: 670, mid: 0, bench: 920, rows: 165, near: 15, long: 0.95, tall } : { gap: 128, W: 116, reach: 600, rail: 505, mid: -96, bench: 655, rows: 104, near: 155, long: 0, tall };
const oddsAt = (o) => softmax(SCORES.map((v) => v * o)), ODDS = oddsAt(1), CUM = ODDS.reduce((a, p) => [...a, a.at(-1) + p], [0]);
/** Shares as whole numbers out of a hundred that still add up to a hundred. */
const whole = (p) => { const f = p.map((v) => Math.floor(v * 100)), left = 100 - f.reduce((a, b) => a + b, 0), by = p.map((v, i) => [v * 100 - f[i], i]).sort((a, b) => b[0] - a[0]); for (let k = 0; k < left; k++) f[by[k % p.length][1]]++; return f; };
const PCT = whole(ODDS);
const hit = (u) => Math.max(0, CUM.findLastIndex((c) => c <= u));
const inside = (i, u) => smooth(clamp(Math.min(u - CUM[i], CUM[i + 1] - u) / Math.min(0.012, ODDS[i]) + 0.5));
const bounce = (q) => { const m = ((q % 2) + 2) % 2; return m > 1 ? 2 - m : m; };
/** Where the bead is. After the button it runs along the rail, turns back at the ends and stops at a spot that depends only on when the button was pressed. */
const roll = (s, env) => { const u = env.since?.pick ?? Infinity; if (!Number.isFinite(u)) return { stop: s.stop, fall: 0, i: hit(s.stop), run: false }; const goal = hash(Math.round((env.t - u) * 20) + 11, 6), k = clamp(u / 2.4); return { stop: bounce(lerp(s.stop, 4 + goal, 1 - (1 - k) ** 3)), fall: clamp((u - 2.6) / 0.95), i: hit(goal), run: k < 1 }; };

const KNOWN = "apple river ing walk seven quiet un green bread table winter tion paper slow engine doctor blue ship garden above ness lemon thunder read cotton window ly bridge music salt north pre circle laugh king feather under old stone er coffee train yellow sleep market re horse question glass ment sister violin rain early dis island number soft able carry candle west fold ful garlic orbit hello copper non wheel story deep ish pencil cousin fire est jump planet over less basket gentle road ism tiger math open ity silk kettle left ant harbor dream pan motor six ous shadow wool begin ance letter tooth round al desert please ice en mirror oak count able cloudy en minute honey sharp or valley".split(" ");

const ALL = [-465, -70, 930, 800], WHOLE = [0, 0.04, 1, 0.9], TALL = [-358, -80, 716, 1080];
export default {
  ask: "How does a language model decide which word to say next?",
  live: true, still: 2,
  opening: { o: 1, all: 0, up: 0, lay: 0, ball: 0, stop: 0.7, dm: 0, di: 0, hot: 0, pct: 0, stair: 0, near: 0 },
  frame: ALL, tall: TALL,
  title: { set: { hot: 1, near: 1, pct: 1 }, frame: [-567, -106, 1134, 709], tall: [-358, -80, 716, 1060], at: "l", room: [0, 0, 1, 1] },
  beats: [
    { say: "This line stops one word short.", at: "bl", set: {}, frame: [40, 581, 440, 200], tall: [38, 380, 324, 610] },
    { say: "Every word the model knows is a candidate. That can be 50,000 words and pieces of words, called tokens, and all of them are scored at once.", at: "bl", set: { o: 0.25, all: 1 }, frame: [-578, -352, 1157, 630], tall: [-184, -470, 368, 670] },
    { say: "The better a word fits the line, the longer its thread. These are the best seven, and moon hangs lowest. The rest have threads too short to see.", at: "l", set: { pct: 1 }, frame: [-490, -80, 980, 630], tall: TALL, room: [0, 0.02, 1, 1] },
    { say: "Laid end to end, the threads always add up to one full length. When one word's share grows, the others have to shrink.", at: "tl", set: { lay: 1, pct: 1 }, frame: [-430, 366, 960, 380], tall: TALL },
    { say: "Then a bead stops at random, anywhere along that length.", size: "l", at: "bl", set: { lay: 1, ball: 1, near: -1 }, frame: [-190, 452, 420, 129], tall: [4, 240, 352, 480], room: [0.034, 0.1, 0.966, 0.56] },
    { say: "A long piece is easy to land on, and a short one is easy to miss. This time the bead is on moon, so moon drops into the line.", at: "l", set: { lay: 1, ball: 1, dm: 1 }, frame: ALL, tall: TALL, room: WHOLE },
    { say: "Run the very same line again and the bead may stop on mist. That is why one question can get two different answers.", at: "tl", set: { lay: 1, ball: 1, stop: 0.255, di: 1 }, frame: [-325, 395, 840, 345], tall: [-225, 465, 580, 640] },
    { say: "Every word before mist was picked the same way. Each pick makes the line one word longer, and then the whole model runs again. An answer is a long row of picks.", at: "tr", set: { up: 1, lay: 1, ball: 1, stop: 0.255, di: 1, stair: 1 }, frame: [-460, -25, 920, 760], tall: [-358, -110, 716, 1110], room: [0.034, 0.08, 0.966, 0.97] },
  ],
  play: { say: "Press the button for a random pick, or slide the bead yourself. Try to make it stop on coin.", at: "l", set: { up: 0, lay: 1, ball: 1, stop: 0.6, pct: 1, dm: 0, di: 0, stair: 0 }, frame: ALL, tall: TALL, room: WHOLE },
  handles: [{ key: "stop", min: 0.002, max: 0.998, label: "Where the bead stops, as a share of the full length", from: 9, value: (s, env) => { const i = roll(s, env).i; return `The bead is on ${WORDS[i]}, which fills ${PCT[i]} percent of the length`; }, at: (s, env) => { const G = size(env.tall); return [G.mid + (roll(s, env).stop - 0.5) * G.reach, G.rail - 30]; } }],
  buttons: [{ name: "pick", label: "Pick a word", from: 9, lasts: 3.7 }],
  strip: [0, 2, 5, 8],
  draw(g, s, env) {
    const { look } = env, G = size(env.tall), t = env.t, odds = s.o >= 0.999 ? ODDS : oddsAt(s.o), R = roll(s, env), H = HUNG[2], BLOCK = [G.W, HUNG[1], H], step = G.gap;
    const low = -G.near * s.near, lift = -1500 * s.up ** 2.2, aloft = G.tall ? 0 : 300 * Math.min(0, s.near), all = hang({ odds, gap: G.gap, reach: G.reach * (1 + G.long * Math.max(0, s.near)) }), slotX = 3 * step;
    const drop = range(N, (i) => (i === MOON ? s.dm : 0) + (i === MIST ? s.di : 0) + (R.fall && i === R.i ? R.fall : 0));
    curtain(g, look, s, G, lift + aloft);
    // the line being written
    const w = space(g, { yaw: 0, pitch: PITCH }), put = (y) => -y / C, set = (x, y, text, o = {}) => block(w, look, { at: [x, 0, put(y + H * 0.978 + 3.5)], text, size: BLOCK, type: 33, ...o });
    if (s.stair > 0) for (let k = 0; k < 6; k++) { const u = easeOut(clamp(s.stair * 1.9 - (5 - k) * 0.17)); if (u <= 0) continue; const y = G.bench - (6 - k) * G.rows, off = -(1 - u) * 1700; shelf(g, look, w, -3 * step - G.W * 0.64 + off, -3 * step + k * step + G.W * 0.64 + off, y + H, 54); for (let i = 0; i <= k; i++) set((i - 3) * step + off, y, SENTENCE[i], { lit: i === k ? 1 : 0, dim: i === k ? 0 : 0.42 }); w.done(); }
    shelf(g, look, w, lerp(-2600, -3 * step - G.W * 0.64, clamp(s.stair * 1.4)), lerp(2600, slotX + G.W * 0.64, clamp(s.stair * 1.4)), G.bench + H + low, 90);
    const gap = 1 - Math.max(...drop), gx = slotX - G.W / 2, gy = G.bench - 1 + low;
    // the empty place: a shallow brass tray with the lamp already on in it
    if (gap > 0) g.with({ alpha: gap }, () => { g.glow([slotX, G.bench + 20 + low], 130, look.spark, 0.36); g.rect(gx, gy, G.W, H + 1, { fill: g.linear([0, gy], [0, gy + H], [[0, alpha(look.spark, 0)], [1, alpha(look.spark, 0.34)]]) }).line([[gx + 1, gy + 9], [gx + 1, gy + H], [gx + G.W - 1, gy + H], [gx + G.W - 1, gy + 9]], { stroke: look.edge, thick: 4.4 }).line([[gx + 1, gy + 9], [gx + 1, gy + H], [gx + G.W - 1, gy + H], [gx + G.W - 1, gy + 9]], { stroke: mix(look.brass, look.spark, 0.45), thick: 2.6 }); });
    SENTENCE.forEach((v, i) => set((i - 3) * step, G.bench + low, v, { dim: 0.14 + 0.28 * s.stair })); w.done();
    // the chime
    if (s.up < 1) {
      const T = lift + aloft, half = 3200;
      g.rect(-half, T - 11, half * 2, 22, { fill: g.linear([0, T - 11], [0, T + 11], [[0, shade(look.brass, -0.2)], [0.28, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.6)]]), stroke: look.edge, width: 1.1 });
      all.forEach((h, i) => {
        const on = Math.max(s.hot * (i === MOON), s.ball * inside(i, R.stop) * (R.run ? 0.5 : 1)), gone = drop[i], sway = Math.sin(t * 0.7 + i * 1.9) * Math.min(3, h.end * 0.01) * (1 - Math.min(1, gone * 8)), xe = h.x + sway, L = [[h.x, T + 16], [xe, h.end + T]], dull = s.ball * 0.4 * (1 - on);
        halo(g, L, look.spark, 3.6, 0.8 * (1 - dull)); g.line(L, { stroke: mix(look.spark, look.brass, dull), thick: 3.4, cap: "butt" });
        g.rect(h.x - 11, T - 21, 22, 42, { fill: g.linear([0, T - 21], [0, T + 21], [[0, shade(look.brass, -0.1)], [0.3, shade(look.brass, 0.4)], [0.6, look.brass], [1, shade(look.brass, -0.5)]]), stroke: look.edge, width: 1, r: 2 }).rect(h.x - 6, T - 17, 12, 34, { fill: mix(look.spark, look.brass, dull), r: 1 }); for (const k of [-10, -5, 0, 5, 10]) g.line([[h.x - 6, T + k - 1.5], [h.x + 6, T + k + 1.5]], { stroke: look.edge, width: 0.9, alpha: 0.6 });
        g.circle([xe, h.end + 4 + T], 6, { stroke: look.edge, thick: 5.4 }).circle([xe, h.end + 4 + T], 6, { stroke: look.brass, thick: 3.4 });
        if (s.pct > 0) g.label(`${(s.o >= 0.999 ? PCT[i] : Math.round(odds[i] * 100))}%`, [h.x, T - 38], { alpha: s.pct * (1 - s.up), size: Math.min(G.tall ? 15 : 20, (0.5 * (all[1].x - all[0].x)) / g.px), color: mix(look.soft, look.spark, on) });
        if (gone <= 0) set(xe, h.end + 11 + T, WORDS[i], { lit: on, dim: 0.3 * s.ball * (1 - on) });
      });
      w.done();
    }
    if (s.lay > 0 && s.up < 1) rail(g, look, s, G, all, R, lift);
    // a word on its way down: a small hop off its hook, then it falls. The others swing in under moon, which hangs in the same column as the empty place.
    drop.forEach((u, i) => {
      if (u <= 0) return; const a = all[i], y0 = a.end + 11 + (s.stair ? 0 : lift) + aloft, hop = Math.sin(Math.PI * clamp(u / 0.3)) * 14 * (u < 0.3), k = clamp((u - 0.12) / 0.88), end = G.bench + low, under = all[MOON].foot + 8, side = slotX - G.W - 4;
      const way = i === MOON ? [[a.x, y0], [slotX, end]] : through([[a.x, y0], [lerp(a.x, side, 0.45), lerp(y0, under, 0.4)], [side, under], [slotX - 14, under + 62], [slotX, under + 130], [slotX, end]], 60), p = along(way, k ** 1.7).p;
      set(p[0], p[1] - hop, WORDS[i], { lit: 1 }); w.done();
    });
  },
  notes: {
    answer: "A language model gives every word it knows a score for how well it fits after the text so far. The scores become odds that add up to 100 percent, and usually one word is picked at random by those odds. The word joins the text, and the whole model runs again for the next one. This is called next token prediction.",
    meet: [
      ["Phone keyboards", "The three words above the keys are the top of a list like this one. Tapping the middle one again and again writes a strange sentence."],
      ["Watching an answer appear", "Chatbots type their answers bit by bit because that is how they are made. Each bit is usually one full run of the model."],
      ["Asking twice", "The same question can bring two different answers, since each word is a fresh pick. One early word that differs can turn the rest of the answer."],
      ["Claude Shannon", "In 1948 he wrote English-looking sentences by hand, picking each word by which words tend to follow the last. The idea is older than the machines that made it famous."],
    ],
    number: ["50,257", "How many words and pieces of words GPT-2 could choose from at every step. It came out in 2019."],
    wrong: ["The model looks up a finished answer and types it out.", "It gives odds for the next word only. Inside, it can already lean toward a word further on, such as a rhyme, but the full answer is not written anywhere until its last word is picked."],
    about: { name: "Large language model", wiki: "https://en.wikipedia.org/wiki/Large_language_model" }, see: ["ai/temperature", "ai/attention", "statistics/sampling", "ai/beam-search"],
  },
};

/** A lacquered shelf seen from the front, with its brass line. y: where the blocks stand. */
function shelf(g, look, w, a, b, y, deep) {
  const c = mix(look.plum, look.night, 0.5), top = y - 12, h = deep > 60 ? 27 : 15;
  g.rect(a, top, b - a, 16, { fill: shade(c, 0.12), stroke: look.edge, width: 1 }).rect(a, y + 4, b - a, h, { fill: g.linear([0, y + 4], [0, y + 4 + h], [[0, shade(c, -0.05)], [1, shade(c, -0.4)]]), stroke: look.edge, width: 1.1 });
  g.rect(a + 7, y + h - 3, b - a - 14, 1.6, { fill: look.brass, alpha: 0.75 });
}
/** Everything else the model knows: more words on the same bar, on threads too short to see, and rows behind rows, smaller and dimmer into the dark. */
function curtain(g, look, s, G, lift) {
  const [vx0, vy0, vx1, vy1] = g.env.view, reach = Math.max(Math.abs(vx0), Math.abs(vx1)) + 80;
  for (let r = s.all > 0 ? 15 : 0; r >= 0; r--) {
    const f = 1 / (1 + 0.11 * r), u = r ? easeOut(clamp(s.all * 1.9 - r * 0.055)) : 1, y = lift - 1010 * (1 - f) - (1 - u) * 1500, dim = r ? 1 - 0.66 * Math.exp((1 - r) * 0.19) : 0.5, bar = mix(look.brass, look.ground, dim), dx = (r ? 134 : G.gap) * f; if (y > vy1 + 40 || y + 110 < vy0) continue;
    if (r) g.rect(vx0 - 20, y - 5 * f, vx1 - vx0 + 40, 10 * f, { fill: g.linear([0, y - 5 * f], [0, y + 5 * f], [[0, shade(bar, 0.25)], [0.5, bar], [1, shade(bar, -0.5)]]), stroke: look.edge, width: 0.8 });
    const n = Math.ceil(reach / dx) + 1;
    for (let c = -n; c <= n; c++) {
      if (!r && Math.abs(c) <= 3) continue; const x = (c + (r % 2 ? 0.5 : 0)) * dx; if (x < vx0 - 70 || x > vx1 + 70) continue;
      const k = r * 37 + c + 60, text = KNOWN[(k * 47) % KNOWN.length], long = r ? 16 + 20 * hash(k, 4) : lerp(66, 20, s.o), W = Math.max(66, wordWidth(text, 25) + 24), col = mix(shade(look.bone, -0.1 * hash(k, 9)), look.ground, dim);
      g.with({ at: [x, y], scale: f }, () => {
        g.line([[0, r ? 4 : 11], [0, long]], { stroke: bar, thick: 1.8, cap: "butt" }).rect(-W / 2, long, W, 7, { fill: shade(col, 0.28), stroke: look.edge, width: 0.7 }).rect(-W / 2, long + 7, W, 30, { fill: g.linear([0, long + 7], [0, long + 37], [[0, col], [1, shade(col, -0.22)]]), stroke: look.edge, width: 0.9 });
        if (r < 7) g.type(text, [0, long + 21], 25, { fill: mix(look.edge, look.ground, 0.2) });
      });
    }
  }
}
/** The threads laid end to end in a brass channel, exactly as long as they hung, and the bead that stops somewhere along them. */
function rail(g, look, s, G, all, R, lift) {
  const x0 = G.mid - G.reach / 2, y = G.rail + lift, h = 24, come = -2600 * (1 - easeOut(clamp(s.lay / 0.45))), out = 26;
  const X = x0 - out + come, W = G.reach + out * 2;
  g.rect(X + 3, y + h / 2, W - 2, 20, { fill: g.linear([0, y + h / 2 + 4], [0, y + h / 2 + 20], [[0, alpha(look.shadow, 0.7)], [1, alpha(look.shadow, 0)]]) }).rect(X, y - h / 2 - 8, W, h + 16, { fill: g.linear([0, y - 20], [0, y + 20], [[0, shade(look.brass, 0.4)], [0.2, look.brass], [1, shade(look.brass, -0.55)]]), stroke: look.edge, width: 1.2, r: 3 }).rect(X + out - 2, y - h / 2 - 1, W - out * 2 + 4, h + 2, { fill: shade(look.brass, -0.75) });
  for (const x of [X + 12, X + W - 12]) g.circle([x, y], 4.2, { fill: shade(look.brass, -0.3), stroke: look.edge, width: 0.8 }).line([[x - 3, y - 2], [x + 3, y + 2]], { stroke: look.edge, width: 1 });
  WORDS.forEach((word, i) => {
    const u = smooth(clamp((s.lay - 0.3 - i * 0.045) / 0.4)); if (s.lay < 0.02) return; const L = ODDS[i] * G.reach, a = all[i], from = [a.x, a.top + 16 + L / 2 + lift], to = [x0 + (CUM[i] + ODDS[i] / 2) * G.reach, y], turn = smooth(clamp(u * 1.25)), k = u, p = [lerp(from[0], to[0], k), lerp(from[1], to[1], k) - Math.sin(Math.PI * k) * 34];
    const on = s.ball * inside(i, R.stop), th = lerp(3.4, h, smooth(clamp((u - 0.35) / 0.65))), c = mix(mix(look.spark, coat(look, FROM[i] + 1), smooth(clamp(u * 1.6))), look.spark, on);
    if (on > 0) g.glow(to, 60 + L * 0.7, look.spark, 0.34 * on);
    g.with({ at: p, rot: (1 - turn) * Math.PI / 2 }, () => g.rect(-L / 2, -th / 2, L, th, { fill: g.linear([0, -th / 2], [0, th / 2], [[0, shade(c, 0.1)], [0.25, shade(c, 0.45)], [0.45, c], [1, shade(c, -0.45)]]), stroke: look.edge, width: u > 0.1 ? 1 : 0 }));
    const ty = G.tall ? 34 : 23, room = L > wordWidth(word, ty) * 0.92, al = phase(s.lay, 0.8, 1);
    if (room && al > 0) { g.type(word, [to[0], y + 40], ty, { fill: mix(look.ink, look.spark, on), alpha: al }); g.type(`${PCT[i]}%`, [to[0], y + 40 + ty * 1.05], ty * 0.86, { fill: mix(look.soft, look.spark, on), alpha: al }); }
  });
  if (s.ball > 0) { const p = [x0 + R.stop * G.reach, y - h / 2 - 17 - (1 - s.ball) ** 2 * 700]; g.glow(p, 74, look.spark, 0.55); g.line([[p[0], p[1] + 12], [p[0], y + h / 2]], { stroke: look.edge, thick: 2.4, alpha: 0.75 * phase(s.ball, 0.85, 1) }); g.circle(p, 16, { fill: g.radial([p[0], p[1]], 17, [[0, look.flare], [0.35, mix(look.flare, look.spark, 0.5)], [0.75, look.spark], [1, shade(look.spark, -0.3)]]), stroke: look.edge, width: 1.1 }).ellipse([p[0] - 5, p[1] - 7], 4.5, 2.6, { fill: look.flare, alpha: 0.9 }, -0.6); }
}
