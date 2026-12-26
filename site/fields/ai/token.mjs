import { clamp, hash, lerp, phase, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { coat, wordWidth } from "./parts.mjs";

// The cuts, the order of the glue and every number are the real ones from cl100k, the list of pieces GPT-4 was given.
const WORD = [..."strawberry"], TYPE = 66, D = 78, GAP = 26, LEFT = -290;
const WIDE = WORD.map((c) => wordWidth(c, TYPE) + 15);
// each round of glue closes the seam after one letter: er, st, str, err, aw, erry, berry
const GLUE = [6, 0, 1, 7, 3, 8, 5], CUTS = [2, 4];
// [first letter, last letter, number on the list, the round that makes it, the round that swallows it]
const PIECES = [[0, 0, 82, -1, 1], [1, 1, 83, -1, 1], [2, 2, 81, -1, 2], [3, 3, 64, -1, 4], [4, 4, 86, -1, 4], [5, 5, 65, -1, 6], [6, 6, 68, -1, 0], [7, 7, 81, -1, 0], [8, 8, 81, -1, 3], [9, 9, 88, -1, 5],
  [6, 7, 261, 0, 3], [0, 1, 267, 1, 2], [0, 2, 496, 2, 99], [6, 8, 618, 3, 5], [3, 4, 675, 4, 99], [6, 9, 5515, 5, 6], [5, 9, 15717, 6, 99]];
const layout = (s) => { // where every letter stands, given which seams are open
  const cut = phase(s.chop, 0.42, 0.95), seam = range(9, (k) => (CUTS.includes(k) ? cut : 1 - phase(s.glue - GLUE.indexOf(k), 0, 1)));
  let x = LEFT; const at = WIDE.map((w, i) => { const q = [x, x + w]; x += w + (seam[i] ?? 0) * GAP; return q; });
  return { seam, at, end: at[9][1] };
};
// The mountain of text, cut where the same list cuts it.
const LINES = ["after| a| winter| under| water| the| river", "ran| higher| than| ever| over| the| me|adow", "her| mother| gathered| clo|ver| every| summer", "her| brother| carried| butter| and| sugar", "they| were| together| later| for| supper", "the| older| sister| poured| the| water", "another| summer| another| silver| moon", "a| farmer| on| the| corner| sold| goose|berries", "better| weather| came| over| the| border", "the| letter| never| mentioned| the| thunder", "her| grandmother| preferred| elder|berries"];
const TT = 42, ROWH = 56, WX = -590, WY = -1100;
const WALL = LINES.map((l, r) => { let x = WX - hash(r, 4) * 60; const tiles = [], bits = []; let last = null; for (const p of l.split("|")) { const x0 = x; let h = 7; for (const c of p.trim()) { h = (h * 31 + c.charCodeAt(0)) | 0; } for (const c of p) { const w = c === " " ? 15 : wordWidth(c, TT) + 9; if (c !== " ") tiles.push({ c, x, w, er: 0 }); if (last === "e" && c === "r") { tiles.at(-1).er = tiles.at(-2).er = 1; tiles.at(-2).first = 1; } last = c; x += w; } bits.push({ x0: p[0] === " " ? x0 + 4 : x0, x1: x, color: Math.floor(hash(1, h) * 12) }); } return { tiles, bits, y: WY + r * ROWH }; });
// on a phone the row leans away more, so the letters can be larger
const camera = (s, tall) => ({ yaw: tall ? lerp(s.yaw * 0.6 + 34, 10, s.wall) : s.yaw, pitch: tall ? lerp(s.pitch * 0.6 + 26, 16, s.wall) : s.pitch, at: [0, 0] });

export default {
  ask: "Why is it so hard for a chatbot to count the r's in strawberry?",
  opening: { yaw: 24, pitch: 26, rs: 0, chop: 0, glue: 7, roll: 0, wall: 0, er: 0, patch: 0 },
  frame: [-330, -230, 660, 400], tall: [-320, -330, 610, 640],
  title: { set: { yaw: 22, pitch: 30, rs: 1, chop: 2 }, frame: [-285, -165, 490, 270], tall: [-257, -209, 470, 415], at: "bl", room: [0.02, -0.02, 1, 0.665] },
  beats: [
    { say: "Strawberry has three r's. You look at the letters and count them.", set: { rs: 1, yaw: 14, pitch: 18 }, frame: [-300, -150, 480, 260], tall: [-273, -168, 458, 339], at: "bl" },
    { say: "Most language models never see the letters. First the word is cut into pieces from a fixed list. On GPT-4's list, strawberry typed alone becomes str, aw and berry.", set: { rs: 1, chop: 1, yaw: 26, pitch: 34 }, frame: [-300, -260, 520, 340], tall: [-248, -256, 456, 475], at: "tl" },
    { say: "Then each piece is traded for its number on the list.", size: "l", set: { rs: 1, chop: 2, roll: 1, yaw: 20, pitch: 16 }, frame: [-120, -100, 280, 190], tall: [-67, -182, 266, 239], at: "bl", room: [0.034, 0.07, 0.966, 0.77] },
    { say: "A piece like this is called a token, and its number is all the model gets. The three r's are on the side it can't see.", set: { rs: 1, chop: 2, roll: 1, yaw: 30, pitch: 56 }, frame: [-300, -230, 520, 400], tall: [-239, -234, 440, 496], at: "l" },
    { say: "The list comes from counting. Take a mountain of text and find the two neighbors that appear side by side most often. In the text on this wall, that is e and r.", set: { chop: 2, glue: 0, wall: 1, er: 1, yaw: 18, pitch: 20 }, frame: [-440, -1110, 1000, 640], tall: [-420, -1120, 600, 640], at: "r", room: [0, 0, 0.7, 1] },
    { say: "Glue them together. From this round on, er counts as one piece.", set: { chop: 2, glue: 1, yaw: 24, pitch: 28 }, frame: [60, -150, 260, 160], tall: [-20, -278, 320, 303], at: "tl" },
    { say: "Then count again and glue the next most common pair. Round by round, the letters of strawberry grow into str, aw and berry.", set: { chop: 2, glue: 7, yaw: 32, pitch: 40 }, frame: [-300, -190, 520, 330], tall: [-235, -227, 433, 464], at: "tl" },
    { say: "GPT-4's list took 100,000 rounds. By then most common words had become one piece. Rarer ones, like gooseberries, stay in bits.", set: { chop: 2, wall: 1, er: 0, patch: 1 }, frame: [-470, -1110, 960, 640], tall: [-600, -1120, 540, 640], at: "r", room: [0, 0, 0.7, 1] },
    { say: "Pieces keep a long text short, and they can still spell any new word. The price is that the letters are out of sight, so a model has to remember how a word is spelled.", set: { rs: 1, chop: 2, roll: 0.42, yaw: 38, pitch: 18 }, frame: [-220, -170, 400, 250], tall: [-220, -202, 395, 397], at: "bl" },
  ],
  play: { say: "Push the brass stop until strawberry is only three pieces. The most common pair clicks together first. Then turn them over and try to find the r's.", at: "bl", set: { rs: 1, chop: 2, glue: 1, roll: 0, wall: 0, er: 0, patch: 0, yaw: 20, pitch: 28 }, frame: [-310, -190, 700, 320], tall: [-261, -299, 610, 498] },
  handles: [{ key: "glue", min: 0, max: 7, step: 1, glide: true, from: 10, keeps: true, label: "Rounds of glue, from single letters to three pieces", value: (s) => { const k = Math.round(s.glue), cut = WORD.map((c, i) => c + (i < 9 && GLUE.indexOf(i) >= k || CUTS.includes(i) ? " " : "")).join("").split(" "); return `${cut.length} pieces: ${cut.join(", ")}`; }, at: (s, env) => stopAt(s, env) }],
  buttons: [{ name: "over", label: "Turn them over", from: 10, lasts: 1.2, set: { roll: 1 }, says: "The pieces show their numbers, and the letters are gone" }, { name: "back", label: "Show the letters", from: 10, lasts: 1.2, set: { roll: 0 }, says: "The pieces show their letters again" }],
  thumb: 0, strip: [2, 3, 5, 8],
  draw(g, s, { look, view, tall }) {
    if (s.wall > 0.004 && view[1] < WY + 11 * ROWH + 20) wall(g, look, s, view);
    const cam = camera(s, tall), L = layout(s), blade = 1 - phase(s.chop, 0, 0.5) + phase(s.chop, 1.05, 1.7), brass = look.brass, wood = mix(look.plum, look.night, 0.45);
    // the tray: a long lacquered bed with a brass rail behind and a fixed stop at the left
    { const w = space(g, cam); w.box({ at: [390, 0, -26], size: [1500, 150, 26], color: wood }); w.done();
      const r = space(g, cam); r.box({ at: [390, 62, 0], size: [1500, 12, 20], color: shade(brass, -0.25) }); r.done();
    }
    const p0 = space(g, cam), mid = (i) => (L.at[i][0] + L.at[i][1]) / 2, group = (i) => (i < 3 ? 0 : i < 5 ? 1 : 2);
    const turn = (i) => { const u = phase(s.roll, group(i) * 0.17, 0.62 + group(i) * 0.17); return u * Math.PI; };
    const lift = (th) => (D / 2) * (Math.abs(Math.sin(th)) + Math.abs(Math.cos(th))) + 9 * Math.sin(th);
    // contact shadow on the tray, then the lamplight that falls behind the word where its letters are
    { const a = p0.p([L.at[0][0] - 4, -D / 2 - 7, 0]), b = p0.p([L.end + 3, -D / 2 - 7, 0]), c = p0.p([L.end + 3, D / 2 + 4, 0]), d = p0.p([L.at[0][0] - 4, D / 2 + 4, 0]); g.poly([a, b, c, d], { fill: look.shadow, alpha: 0.5 }); }
    WORD.forEach((c, i) => { if (c !== "r" || s.rs < 0.01) return; const th = turn(i), n = [0, -Math.cos(th), Math.sin(th)], q = p0.p([mid(i), n[1] * 50, Math.max(4, lift(th) + n[2] * 50)]), k = clamp(1 - p0.eye[1] * n[1] - p0.eye[2] * n[2]) * phase(th, 0.6, 2.4); g.glow(q, 128, look.spark, 0.5 * s.rs * k).glow(q, 64, look.spark, 0.42 * s.rs * k); });
    // the sliding stop
    { const w = space(g, cam), x = L.end + 15; w.box({ at: [x, 0, 0], size: [26, D, 62], color: brass }); w.done(); const k = space(g, cam); k.cylinder({ at: [x + 13, 0, 33], r: 17, h: 26, turn: [["y", 90]], color: shade(brass, 0.12), lines: 2 }); k.done();
      const d = space(g, cam); d.decal([x, -D / 2, 31], [1, 0, 0], [0, 0, -1], () => screw(g, look, 7)); d.done(); }
    // letters, far end first, each a slab with its own end faces, so seams can open and close
    for (let i = 9; i >= 0; i--) {
      const c = WORD[i], [x0, x1] = L.at[i], th = turn(i), z = lift(th), w = space(g, cam), open0 = i ? L.seam[i - 1] : 1, open1 = i < 9 ? L.seam[i] : 1, bone = look.bone;
      const pt = (x, a, h) => [x, -Math.cos(a) * D / 2 + Math.sin(a) * h, z + Math.sin(a) * D / 2 + Math.cos(a) * h];
      if (CUTS.includes(i) && blade < 0.995) { // a brass-backed blade standing in the gap
        const b = space(g, cam), bx = x1 + (GAP * open1) / 2, bz = 2 + blade * 720; b.box({ at: [bx, 0, bz], size: [2.4, D + 8, 118], color: mix(look.smoke, look.night, 0.5) }); b.box({ at: [bx, 0, bz + 118], size: [11, D + 18, 17], color: brass, layer: 1 }); b.done(); }
      // the cut end: bone, with the lamp shining out of the gap
      const cap = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([h, f]) => w.p(pt(x0, th + (f ? Math.PI : 0), (h * D / 2) * (f ? -1 : 1)))), inner = i ? clamp(open0 * 1.6) : 0;
      if (w.faces([-1, 0, 0])) g.poly(cap, { fill: mix(w.tone([-1, 0, 0], bone), look.spark, 0.62 * inner), stroke: look.edge, width: 1.1, alpha: 1 });
      if (inner > 0.02 && w.faces([-1, 0, 0])) { const m = w.p([x0, 0, z]); g.glow(m, 62, look.spark, 0.5 * inner); }
      for (let f = 0; f < 4; f++) {
        const a = th + (f * Math.PI) / 2, n = [0, -Math.cos(a), Math.sin(a)]; if (w.eye[1] * n[1] + w.eye[2] * n[2] <= 0.002) continue;
        const o = pt((x0 + x1) / 2, a, 0), col = w.tone(n, bone), wd = x1 - x0, e = i ? (1 - open0) * 1.8 : 0;
        w.decal(o, [1, 0, 0], [0, -Math.sin(a), -Math.cos(a)], () => {
          g.rect(-wd / 2 - e, -D / 2, wd + e, D, { fill: g.linear([0, -D / 2], [0, D / 2], [[0, shade(col, 0.12)], [0.5, col], [1, shade(col, -0.16)]]) });
          for (let k = 0; k < 5; k++) { const y = (hash(k + f * 9, 5) - 0.5) * D * 0.86; g.line([[-wd / 2, y], [wd / 2, y]], { stroke: shade(col, k % 2 ? -0.3 : 0.4), width: 0.7, alpha: 0.28 }); }
          g.line([[-wd / 2, -D / 2 + 1.6], [wd / 2, -D / 2 + 1.6]], { stroke: shade(col, 0.8), width: 1.3, alpha: 0.8 });
          g.line([[-wd / 2, -D / 2], [wd / 2, -D / 2]], { stroke: look.edge, width: 1.1 }).line([[-wd / 2, D / 2], [wd / 2, D / 2]], { stroke: look.edge, width: 1.3 });
          for (const [x, k] of [[-wd / 2, open0], [wd / 2, open1]]) g.line([[x, -D / 2], [x, D / 2]], { stroke: look.edge, width: 1.2, alpha: clamp(k * 3) });
          if (f === 0) { const r = c === "r" ? s.rs : 0, ink = mix(look.edge, look.plum, 0.18);
            g.type(c, [1, 1 - TYPE * 0.04], TYPE, { fill: shade(col, 0.7), alpha: 0.8 * (1 - r) }).type(c, [0, -TYPE * 0.04], TYPE, { fill: ink });
            if (r > 0.01) g.type(c, [0, -TYPE * 0.04], TYPE, { fill: mix(look.spark, look.flare, 0.25), stroke: shade(look.spark, -0.62), width: 1.3, alpha: r }); }
        });
      }
      w.done();
    }
    // the lamp behind each r, spilling onto the letters it is still joined to
    if (s.rs > 0.01) { const w = space(g, cam); WORD.forEach((c, i) => { if (c !== "r") return; const th = turn(i), n = [0, -Math.cos(th), Math.sin(th)], z = lift(th); if (w.eye[1] * n[1] + w.eye[2] * n[2] <= 0.002) return;
      w.decal([mid(i), n[1] * D / 2, z + n[2] * D / 2], [1, 0, 0], [0, -Math.sin(th), -Math.cos(th)], () => [i - 1, i, i + 1].forEach((k) => { const a = s.rs * (k === i ? 1 : 1 - clamp((L.seam[Math.min(i, k)] ?? 1) * 2)); if (a < 0.01) return; const x0 = L.at[k][0] - mid(i), x1 = L.at[k][1] - mid(i);
        g.with({ clip: [[x0, -D / 2], [x1, -D / 2], [x1, D / 2], [x0, D / 2]] }, () => g.glow([0, 6], 52, look.spark, 0.5 * a).glow([0, 6], 26, look.spark, 0.4 * a)); })); }); w.done(); }
    // the fixed stop at the near end
    {const q = space(g, cam); q.box({ at: [LEFT - 15, 0, 0], size: [26, D, 62], color: brass }); q.decal([LEFT - 15, -D / 2, 31], [1, 0, 0], [0, 0, -1], () => screw(g, look, 7)); q.done(); }
    // the numbers cut into the back, one for each piece that exists right now
    { const w = space(g, cam);
      for (const [i, j, id, born, dead] of PIECES) {
        const a = (born < 0 ? 1 : phase(s.glue - born, 0.4, 0.9)) * (dead > 7 ? 1 : 1 - phase(s.glue - dead, 0.3, 0.8)), t = turn(i) + Math.PI, n = [0, -Math.cos(t), Math.sin(t)]; if (a < 0.01 || turn(i) < 0.02 || w.eye[1] * n[1] + w.eye[2] * n[2] <= 0.002) continue;
        const x0 = L.at[i][0], x1 = L.at[j][1], z = lift(turn(i)), size = Math.min(58, (x1 - x0 - 12) / (String(id).length * 0.5)), col = w.tone(n, look.bone);
        w.decal([(x0 + x1) / 2, n[1] * D / 2, z + n[2] * D / 2], [1, 0, 0], [0, -Math.sin(t), -Math.cos(t)], () => g.type(String(id), [1, 1 - size * 0.03], size, { fill: shade(col, 0.7), alpha: 0.8 * a }).type(String(id), [0, -size * 0.03], size, { fill: mix(look.edge, look.plum, 0.18), alpha: a }));
      }
      w.done(); }
    // light where a pair is being pressed together
    GLUE.forEach((k, r) => { const u = clamp(s.glue - r); if (u > 0 && u < 1) g.glow(p0.p([L.at[k][1] + (GAP * L.seam[k]) / 2, -D / 2, D / 2]), 60, look.spark, 0.7 * Math.sin(u * Math.PI)); });
  },
  notes: {
    answer: "Most language models don't receive the letters of a word. Text is first cut into pieces called tokens, and each piece is replaced by its number on a fixed list. In the middle of a question, strawberry can be one single number. The r's are hidden inside, so the model has to remember the spelling instead of looking.",
    meet: [["A space changes the cut", "Typed alone, strawberry is three tokens on GPT-4's list. With a space in front of it, as in the middle of a sentence, it is a single one, number 73,700."], ["Spelling it out", "Type s t r a w b e r r y with spaces and every letter becomes a token of its own. Now the r's are in plain sight."], ["The price of an answer", "Companies that sell access to language models charge by the token. On a list learned mostly from English, the same sentence in Burmese breaks into many more pieces and costs more."], ["Older than chatbots", "Philip Gage published the gluing trick in 1994 as a way to make computer files smaller."]],
    number: ["100,256", "The pieces of text on GPT-4's list: 256 single bytes to start with, and 100,000 rounds of glue."],
    wrong: ["A chatbot reads word by word, or letter by letter.", "It reads tokens. A common word is often one, a rare word is several, and the cuts follow what was common in the text, so they can fall in the middle of a syllable."],
    about: { name: "Byte-pair encoding", wiki: "https://en.wikipedia.org/wiki/Byte_pair_encoding" }, see: ["ai/embedding", "language/morpheme", "computing/hash-table"],
  },
};
function stopAt(s, env) { const w = space(env?.g ?? { px: 1, look: env?.look }, camera(s, env?.tall)), L = layout(s); return w.p([L.end + 46, 0, 34]); }
function screw(g, look, r) { g.circle([0, 0], r, { fill: shade(look.brass, -0.35), stroke: look.edge, width: 0.9 }).line([[-r * 0.7, -r * 0.4], [r * 0.7, r * 0.4]], { stroke: look.edge, width: 1.6 }); }
// The mountain of text: small bone sorts from the front. er: the pair lights up, row by row. patch: pieces take on color.
function wall(g, look, s, view) {
  const dimBone = mix(look.bone, look.ground, 0.7), ink = look.edge, h = ROWH - 5;
  WALL.forEach(({ tiles, bits, y }, r) => {
    if (y > view[3] || y + h < view[1]) return;
    const near = 1 - 0.35 * (1 - s.wall), on = (x, k) => phase(k, 0.3 * (r / 11) + 0.35 * ((x - WX) / 1150), 0.35 + 0.3 * (r / 11) + 0.35 * ((x - WX) / 1150));
    g.with({ alpha: phase(s.wall, 0, 0.5) * near }, () => {
      for (const q of tiles) g.rect(q.x + 0.8, y, q.w - 1.6, h, { r: 2, fill: g.linear([0, y], [0, y + h], [[0, shade(dimBone, 0.16)], [1, shade(dimBone, -0.2)]]), stroke: look.edge, width: 0.8 });
      for (const b of bits) { const u = on(b.x0, s.patch); if (u < 0.004) continue; const c = mix(coat(look, b.color), look.ground, 0.16), W = b.x1 - b.x0 - 3;
        g.with({ alpha: u }, () => g.rect(b.x0 + 1, y, W, h, { r: 3, fill: g.linear([0, y], [0, y + h], [[0, shade(c, 0.22)], [0.35, c], [1, shade(c, -0.28)]]), stroke: look.edge, width: 1.2 }).line([[b.x0 + 4, y + 2], [b.x0 + W - 3, y + 2]], { stroke: shade(c, 0.7), width: 1.1, alpha: 0.7 })); }
      tiles.forEach((q, i) => { if (!q.first) return; const u = on(q.x, s.er); if (u < 0.004) return; const W = q.w + tiles[i + 1].w; g.glow([q.x + W / 2, y + h / 2], 66, look.spark, 0.42 * u).rect(q.x + 0.8, y, W - 1.6, h, { r: 2, alpha: u, fill: g.linear([0, y], [0, y + h], [[0, shade(look.spark, 0.4)], [1, shade(look.spark, -0.12)]]), stroke: look.edge, width: 1 }); });
      for (const q of tiles) g.type(q.c, [q.x + q.w / 2, y + h / 2 - TT * 0.04], TT, { fill: ink });
    });
  });
}
