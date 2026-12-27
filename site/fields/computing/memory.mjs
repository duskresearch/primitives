import { clamp, lerp, part, phase, polar, rad, range } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { alpha as clear, mix, shade } from "../../engine/color.mjs";
import { CELL, bit, bitsOf, cellX, codeOf, strip, tile } from "./parts.mjs";

// A cabinet of 256 drawers, 16 across on a wide screen and 8 across on a phone. Its front is the plane y = 0, and the first row starts at z = 0 and hangs down.
// An address is an ordinary number, 0 to 255. Its first switch picks half of the wall, the next half of that, and so on down to one drawer.
const BW = 205, BH = 126, HW = 97.5, HH = 58, OUT = 221, CROWN = 104;
const TEXT = "DEAR ADA, THE LAMPS ARE OUT AND THE STREET IS QUIET. COME TO THE WINDOW AT TEN AND LOOK UP. A FULL MOON IS OUT. FROM HERE IT IS AS SMALL AS A COIN, AND YET IT PULLS THE WHOLE SEA UP THE BEACH AND LETS IT DOWN AGAIN, TWICE A DAY. SLEEP WELL. YOURS, T.".padEnd(256, " ");
const HOME = TEXT.indexOf("MOON"); // 99
const across = (tall) => (tall ? 8 : 16), spot = (a, N) => [((a % N) + 0.5) * BW, (Math.floor(a / N) + 0.5) * BH]; // the middle of a drawer, counted right and down
/** What is left of the wall after j switches: [left, top, right, bottom]. */
const left = (a, j, N) => { const n = 256 >> j, f = Math.floor(a / n) * n, c = f % N, r = Math.floor(f / N); return n >= N ? [0, r * BH, N * BW, (r + n / N) * BH] : [c * BW, r * BH, (c + n) * BW, (r + 1) * BH]; };
/** Switch 9 puts a second cabinet beside the first, switch 10 puts as many again below, and so on. Counted in drawers. */
const more = (tall) => { let w = across(tall), h = 256 / w; return [...(tall ? "xxyxyx" : "xyxyxy")].map((way) => { const q = way === "x" ? [w, 0, 2 * w, h] : [0, h, w, 2 * h]; if (way === "x") w *= 2; else h *= 2; return { q, way }; }); };
const num = (s) => Math.round(s.hi) * 16 + Math.round(s.lo), zoom = (s, env) => lerp(1, Math.max(1, ((env.tall ? 72 : 104) * env.px) / BW), s.pop);

// The camera. A block is [left, right, top, bottom, front, back], with top and bottom counted down the wall.
const BLANK = { look: { ink: "#000", edge: "#000" } };
const see = (yaw, pitch, list) => { const w = space(BLANK, { yaw, pitch }), q = list.flatMap(([x0, x1, d0, d1, y0 = 0, y1 = 0]) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [w.p([x, y, -d0]), w.p([x, y, -d1])]))), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; };
const beat = (say, at, [yaw, pitch], wide, tall, set, rest) => ({ say, at, set: { yaw, pitch, ...set }, frame: see(yaw, pitch, wide), tall: see(yaw, pitch, tall), ...rest });
const VIEW = [-26, 20], [MX, MY] = spot(HOME, 16), [TX, TY] = spot(HOME, 8), WIDE = [[-400, 3330, -480, 2126, -45, 290]], LONG = [[-440, 2080, -400, 4142, -45, 290]], LOW = [0.03, 0.1, 0.97, 0.83];
const ENDLESS = (x) => [[x, 14600, -545, 5070, -45, 290]], DEEP = (x) => [[x, 6800, -1790, 8500, -45, 290]], OPEN = { room: [0.04, 0.13, 1, 1], tallRoom: [0.04, 0.2, 1, 1] };

export default {
  ask: "How can a number open one drawer out of billions, with no searching?",
  opening: { yaw: -26, pitch: 20, hi: HOME >> 4, lo: HOME & 15, open: 0, msg: 0, strip: 0, mark: 0, cut: 0, word: 0, big: 0, shut: 0, pop: 0, fog: 0 },
  thumb: 0, strip: [2, 4, 5, 9],
  title: beat(undefined, "bl", [-28, 18], [[-18, 1000, MY - 355, MY + 365]], [[TX - 330, TX + 240, TY - 330, TY + 390]], { open: 1 }, { flood: "pine", room: [0.33, 0.1, 1, 0.92] }),
  beats: [
    beat("Drawers slide open and spell DEAR ADA. Memory is a wall of drawers, 256 in this one, with one letter in each.", "tr", VIEW, [[-70, 3350, -130, 2126, -45, 290]], [[-70, 1710, -130, 4142, -45, 290]], { msg: 1 }, { room: [0.1, 0.13, 0.84, 0.975], tallRoom: [0.06, 0.19, 0.94, 0.975] }),
    beat("Pull out drawer 99. Inside are eight small switches, and their pattern of on and off stands for the letter M. Eight switches together are called a byte.", "bl", [-22, 28], [[MX - 330, MX + 330, MY - 190, MY + 120]], [[TX - 215, TX + 150, TY - 250, TY + 210]], { open: 1, fog: 1 }, { flood: "plum", room: [0.05, 0.12, 0.95, 0.74] }),
    beat("The number on a drawer is its address. Eight more switches can write it down. Here 64, 32, 2 and 1 are on, which makes 99.", "tr", VIEW, [[-20, 3330, -480, 1300, -45, 290]], [[-440, 2080, -400, 3000, -45, 290]], { open: 1, strip: 1, mark: 1 }, { room: [0.03, 0.13, 0.82, 1], tallRoom: [0.03, 0.2, 0.97, 1] }),
    beat("The switches do the finding. The first one is off, and off means the top half, so the bottom half goes dark.", "l", VIEW, WIDE, LONG, { strip: 1, mark: 1, cut: 1 }, { room: [0.35, 0.13, 0.98, 0.975], tallRoom: LOW }),
    beat("Each switch after it cuts what is left in half again. Four switches leave sixteen drawers.", "l", VIEW, WIDE, LONG, { strip: 1, mark: 1, cut: 4 }, { room: [0.35, 0.13, 0.98, 0.975], tallRoom: LOW }),
    beat("Four more leave one, and nobody looked inside the other 255.", "l", [-28, 20], [[-18, 1420, MY - 440, MY + 430]], [[TX - 430, TX + 330, TY - 560, TY + 700]], { strip: 1, mark: 1, cut: 8, open: 1 }, { size: "l", flood: "pine", room: [0.36, 0.1, 1, 1], tallRoom: [0, 0.1, 1, 0.86] }),
    beat("Next door is the next number. So a word fills a run of drawers, and the computer keeps the first address and counts on.", "bl", [-22, 28], [[MX - 190, MX + 830, MY - 210, MY + 130]], [[TX - 140, TX + 730, TY - 420, TY + 420]], { strip: 1, open: 1, word: 1, fog: 1 }, { flood: "plum", room: [0.05, 0.13, 0.95, 0.74] }),
    beat("Every extra switch doubles the wall. With 33 switches there are more than eight billion drawers.", "tr", VIEW, ENDLESS(-60), DEEP(-60), { strip: 1, big: 1 }, OPEN),
    beat("Each switch rules out half of what is left. Thirty-three of them rule out billions of drawers, and the one you asked for opens.", "tr", VIEW, ENDLESS(-760), DEEP(-900), { strip: 1, mark: 1, big: 1, shut: 1, open: 1, pop: 1 }, { flood: "pine", ...OPEN }),
  ],
  play: beat("A letter to Ada fills this wall. Drag the open drawer along the rows to read it, and find out who signed it.", "l", VIEW, WIDE, LONG, { big: 0, cut: 8 }, { room: [0.35, 0.13, 0.98, 0.975], tallRoom: LOW }),
  handles: [{ keys: ["hi", "lo"], key: "hi", ranges: [[0, 15], [0, 15]], step: 1, label: ["Address, first four switches", "Address, last four switches"], from: 10, value: (s) => `Drawer ${num(s)} holds ${TEXT[num(s)] === " " ? "a space" : TEXT[num(s)] === "," ? "a comma" : TEXT[num(s)] === "." ? "a period" : "the letter " + TEXT[num(s)]}`,
    at: (s, env) => { const w = space(BLANK, s), [x, y] = spot(num(s), across(env.tall)), q = w.p([x, 0, -y]), v = w.p(KNOB), k = zoom(s, env); return [q[0] + v[0] * k, q[1] + v[1] * k]; },
    drag: (p, s, env) => { const w = space(BLANK, s), N = across(env.tall), v = w.p(KNOB), k = zoom(s, env), [x, y] = onWall(w, [p[0] - v[0] * k, p[1] - v[1] * k]), a = clamp(Math.floor(y / BH), 0, 256 / N - 1) * N + clamp(Math.floor(x / BW), 0, N - 1); return { hi: a >> 4, lo: a & 15 }; } }],
  draw(g, s, env) {
    const { look, tall } = env, N = across(tall), M = 256 / N, X = N * BW, Z = M * BH, a = num(s),
      sink = !tall && env.h < 520 ? 72 * g.px * phase(Math.max(s.msg, s.mark * (1 - clamp(s.cut)), s.big), 0, 1) : 0, // a phone on its side: the wall hangs lower where words stand above it
      view = { yaw: s.yaw, pitch: s.pitch, at: [0, sink] }, W = space(g, view), d = BW / g.px, dim = phase(s.big, 0, 0.4), night = shade(look.plum, -0.85);
    // the part of the wall that can be seen, in drawers
    const [x0, y0, x1, y1] = env.view, c = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map((p) => onWall(W, p)), seen = [Math.floor(Math.min(...c.map((p) => p[0])) / BW), Math.floor(Math.min(...c.map((p) => p[1])) / BH), Math.ceil(Math.max(...c.map((p) => p[0])) / BW), Math.ceil(Math.max(...c.map((p) => p[1])) / BH)];
    if (s.big > 0) more(tall).map((m, i) => ({ ...m, i })).reverse().forEach(({ q, way, i }) => annex(space(g, view), look, q, way, phase(s.big, 0.1 + i * 0.14, 0.26 + i * 0.14), i, phase(s.shut * 14 - (5 - i), 0.1, 1), seen, night));
    const pick = (behind) => { if (s.cut > 0 && !s.pop && !s.big && behind === s.cut < 0.5) choice(space(g, view), look, a, s.cut, N, s.cut > 4 ? phase(s.open, 0.66, 0.92) : 0).done(); }; pick(true);
    cabinet(space(g, view), look, X, Z, s.big);
    // at the end six halves beyond the first cabinet go dark before its own eight
    const back = s.word > 0 && s.cut > 0, dusk = back ? 1 - phase(s.word, 0, 0.55) : 1, cut = back ? 8 : Math.max(s.cut, clamp(s.shut * 14 - 6, 0, 8)), j = Math.min(7, Math.floor(cut)), u = phase(cut - j, 0.45, 1), A = left(a, j, N), B = left(a, j + 1, N), R = A.map((v, i) => lerp(v, B[i], u)), k = zoom(s, env);
    const mine = phase(s.open, cut > 1 ? 0.82 : 0.3, 1), pulled = [...range(8, (i) => ({ n: i, o: phase(s.msg, 0.3 + i * 0.05, 0.65 + i * 0.05) })), ...range(4, (i) => ({ n: a + i, o: i ? phase(s.word, 0.3 + i * 0.12, 0.6 + i * 0.12) : mine, k: i ? 1 : k }))].filter((q) => q.o > 0.004 && q.n < 256);
    W.decal([0, 0, 0], [1, 0, 0], [0, 0, -1], () => {
      const box = [Math.max(0, seen[0]), Math.max(0, seen[1]), Math.min(N, seen[2]), Math.min(M, seen[3])]; if (box[2] <= box[0] || box[3] <= box[1]) return;
      if (d < 30) { far(g, look, box, shade(look.plum, 0.13), mix(mix(look.copper, look.cream, 0.8), shade(look.plum, 0.4), dim * 0.8)); if (dim > 0) sign(g, look.cream, 0, 0, X, Z, 8, dim * (1 - phase(cut, 0, 1.5)) * phase(30 - d, 0, 8)); } else fronts(g, look, box, N, d, s.mark > 0 ? [a, s.mark] : null);
      const rect = ([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], shade0 = phase(s.strip, 0.75, 1) * (1 - dim); if (shade0 > 0) g.rect(0, 0, X, 32, { fill: night, alpha: 0.45 * shade0 });
      const lamp = phase(s.shut, 0.86, 1), [hx, hy] = spot(a, N), glow = (R, stops) => g.radial([hx, hy - 40 * k], R, stops), dark = lamp ? glow(1150, [[0, clear(night, 1 - 0.8 * lamp)], [0.45, clear(night, 1 - 0.5 * lamp)], [1, night]]) : night;
      for (let i = 0; i < 8; i++) { const v = phase(cut - i, 0.45, 1); if (v > 0) g.poly([rect(i ? left(a, i, N) : [-18, -20, X + 18, Z + 20]), rect(left(a, i + 1, N))], { fill: dark, alpha: (0.86 - i * 0.07) * v * dusk, rule: "evenodd" }); }
      if (lamp) g.with({ clip: rect([-18, 0, lerp(X + 18, 99999, dim), lerp(Z + 20, 99999, dim)]) }, () => g.circle([hx, hy], 1300, { fill: glow(1300, [[0, clear(look.amber, 0.2 * lamp)], [1, clear(look.amber, 0)]]) }));
      for (const q of pulled) { const [x, y] = spot(q.n, N), e = q.k ?? 1, hw = HW * e, hh = HH * e; g.with({ clip: rect([-18, -20, X + 18, Z + 20]) }, () => { for (const [f, k] of [[0.93, 0.34], [1, 0.26]]) { const dx = q.o * e * f * 96, dy = q.o * e * f * 128; g.poly([[x - hw, y - hh], [x + hw, y - hh], [x + hw + dx, y - hh + dy], [x + hw + dx, y + hh + dy], [x - hw + dx, y + hh + dy], [x - hw, y + hh]], { fill: night, alpha: k }); } }); }
    }).done();
    if (cut > 0.3 && s.pop < 1) hoop(W, look, [R[0], -R[3], R[2], -R[1]], lerp(30, 9, phase(cut, 0, 7.5)), 20, phase(cut, 0.3, 0.6) * (1 - s.pop) * dusk).done();
    pick(false);
    if (s.fog > 0) g.rect(x0, lerp(y0, y1, 0.62), x1 - x0, (y1 - y0) * 0.4, { fill: g.linear([0, lerp(y0, y1, 0.62)], [0, lerp(y0, y1, 0.83)], [[0, clear(look.plum, 0)], [1, look.plum]]), alpha: phase(s.fog, 0.5, 0.95) });
    if (s.strip > 0) address(g, s, env, a, N, view, s.pop || s.big ? 0 : s.cut);
    for (const q of pulled) { const [x, y] = spot(q.n, N); if (d * (q.k ?? 1) > 12) drawer(space(g, { ...view, scale: q.k ?? 1, at: W.p([x, 0, -y]) }), look, q.o, TEXT[q.n], q.n, q.n === a ? s.mark : 0); }
  },
  notes: {
    answer: "Every byte of memory sits at a numbered place, its address. The number is written in switches, and each switch closes off half of the places that are left. Eight switches single out one place in 256, and 33 single out one in eight billion. The number is the route, so nothing has to be searched.",
    meet: [
      ["The memory in your phone", "Phones and laptops hold billions of bytes, and each of those bytes has an address of its own."],
      ["Crash reports", "Many of the numbers like 0x7FFE in a crash report are addresses. Others are codes for what went wrong. Both are written with sixteen digits, 0 to 9 and then A to F, because one such digit stands for exactly four switches."],
      ["Emoji", "One plain letter fits in a single byte. A smiley usually takes four drawers in a row."],
      ["Mailboxes", "A wall of numbered boxes works the same way. The number tells the carrier where to go, and says nothing about the letter inside."],
    ],
    number: ["33", "Switches are enough to give each of 8,589,934,592 bytes its own address. A computer sold with 8 gigabytes of memory holds that many. Memory grows by doubling, so its gigabyte, properly a gibibyte, is a little more than a billion."],
    wrong: ["A computer looks through its memory to find the drawer with a certain number.", "It goes straight there. In a real chip the switches act together instead of one by one, so the first drawer and the last one take about the same time to open."],
    about: { name: "Memory address", wiki: "https://en.wikipedia.org/wiki/Memory_address" }, see: ["computing/bit", "computing/hash-table", "cartography/latitude-and-longitude"],
  },
};
const KNOB = [0, -OUT - 18, -35];
/** A point on the page, as a place on the wall: right and down. */
const onWall = (w, [px, py]) => { const o = w.p([0, 0, 0]), x = w.p([1, 0, 0]), z = w.p([0, 0, -1]), a = (px - o[0]) / (x[0] - o[0]); return [a, (py - o[1] - a * (x[1] - o[1])) / (z[1] - o[1])]; };

/** The closed fronts in these columns and rows. */
function fronts(g, look, [c0, r0, c1, r1], N, d, mark) {
  const tone = shade(look.plum, 0.13), dark = shade(look.plum, -0.5), near = d > 60, list = range((c1 - c0) * (r1 - r0), (i) => { const c = c0 + (i % (c1 - c0)), r = r0 + Math.floor(i / (c1 - c0)); return [(c + 0.5) * BW, (r + 0.5) * BH, r * N + c]; });
  const all = (x, y, a, b, o, r) => near && r ? list.forEach(([p, q]) => g.rect(p + x, q + y, a, b, { ...o, r })) : g.poly(list.map(([p, q]) => [[p + x, q + y], [p + x + a, q + y], [p + x + a, q + y + b], [p + x, q + y + b]]), o), dots = (y, r, o, dx = 0) => { g.ctx.beginPath(); for (const [p, q] of list) { g.ctx.moveTo(p + dx + r, q + y); g.ctx.arc(p + dx, q + y, r, 0, 6.2832); } g._paint(o); };
  all(-HW, -HH, HW * 2, HH * 2 + 4, { fill: dark }); all(-HW, -HH - 3.6, HW * 2, 6, { fill: shade(tone, 0.3), stroke: look.edge, width: 0.8 }); all(-HW, -HH, HW * 2, HH * 2, { fill: tone, stroke: look.edge, width: near ? 1 : 0.7 });
  if (near) { all(-HW + 7, -HH + 7, HW * 2 - 14, HH * 2 - 14, { stroke: shade(tone, 0.28), width: 0.9 }, 4); all(-HW + 8.5, -HH + 8.5, HW * 2 - 14, HH * 2 - 14, { stroke: shade(tone, -0.5), width: 0.9 }, 4); }
  all(-68, -50, 136, 64, { fill: look.copper, stroke: near ? look.edge : undefined, width: 1 }, 4); all(-61, -43, 122, 50, { fill: look.cream, stroke: shade(look.copper, -0.5), width: near ? 0.8 : 0.4 });
  if (mark) for (const [x, y, n] of list) if (n === mark[0]) g.rect(x - 61, y - 43, 122, 50, { fill: mix(look.cream, look.amber, mark[1]), stroke: shade(look.copper, -0.5), width: 0.8 });
  for (const [x, y, n] of list) g.type(String(n), [x, y - 15.5], 47, { fill: look.ink, weight: 550 });
  dots(38, 13, { fill: look.shadow, alpha: 0.35 }, 4); dots(34, 12, { fill: look.copper, stroke: look.edge, width: near ? 1 : 0.6 }); if (near) dots(30.5, 4.2, { fill: shade(look.copper, 0.55) }, -3.5);
}
/** The same fronts from far away: rows of labels and knobs, so eight thousand are as quick to draw as eight. */
function far(g, look, [c0, r0, c1, r1], tint, plate) {
  const [x0, y0, x1, y1] = [c0 * BW, r0 * BH, c1 * BW, r1 * BH], rows = (dy, from) => range(r1 - r0, (r) => [[x0 + from, y0 + (r + 0.5) * BH + dy], [x1, y0 + (r + 0.5) * BH + dy]]);
  g.rect(x0, y0, x1 - x0, y1 - y0, { fill: tint }).line([...range(r1 - r0 + 1, (r) => [[x0, y0 + r * BH], [x1, y0 + r * BH]]), ...range(c1 - c0 + 1, (c) => [[x0 + c * BW, y0], [x0 + c * BW, y1]])], { stroke: shade(tint, -0.5), thick: 13, cap: "butt" });
  g.line(rows(-18, BW / 2 - 64), { stroke: plate, thick: 58, dash: [128, BW - 128], cap: "butt" }).line(rows(34, BW / 2 - 12), { stroke: mix(tint, look.copper, 0.75), thick: 24, dash: [24, BW - 24], cap: "butt" });
}
/** Painted on the wall: how many switches, and how many drawers they can tell apart. */
function sign(g, fill, x, y, wide, high, k, alpha) {
  const n = String(2 ** k).replace(/(\d)(\d{3})$/, "$1,$2"), size = Math.min(high * 0.5, wide / (n.length * 0.62)), o = { fill, alpha, anchor: "left" };
  const at = x + Math.max(200, wide * 0.06); g.type(n, [at, y + high * 0.48], size, o).type(k + " switches", [at + size * 0.02, y + high * 0.48 - size * 0.6], size * 0.26, { ...o, weight: 600 });
}
/** What one more switch adds: as many drawers again. It slides out from behind the ones that are already there. */
function annex(w, look, [c0, r0, c1, r1], way, out, i, shut, seen, night) {
  if (out <= 0) return; const { g } = w, wide = (c1 - c0) * BW, high = (r1 - r0) * BH, dx = way === "x" ? -wide * (1 - out) : 0, dy = way === "y" ? -high * (1 - out) : 0, tint = mix(shade(look.plum, 0.06 - i * 0.05), night, shut * 0.86);
  w.box({ at: [c0 * BW + wide / 2 + dx, 136, -r1 * BH - dy], size: [wide, 270, high], color: tint, width: 1.4 }).done();
  w.decal([dx, 0, -dy], [1, 0, 0], [0, 0, -1], () => {
    const b = [Math.max(c0, seen[0] - Math.ceil(dx / BW)), Math.max(r0, seen[1] - Math.ceil(dy / BH)), Math.min(c1, seen[2] - Math.floor(dx / BW)), Math.min(r1, seen[3] - Math.floor(dy / BH))]; if (b[2] <= b[0] || b[3] <= b[1]) return;
    far(g, look, b, tint, mix(tint, look.cream, lerp(0.24, 0.07, shut)));
    g.rect(c0 * BW, r0 * BH, wide, high, { stroke: shade(look.plum, -0.8), width: 2.2 }); sign(g, mix(look.cream, shade(look.plum, 0.1), shut), c0 * BW, r0 * BH, wide, high, 9 + i, 1);
  }).done();
}

/** The furniture around the drawers: a floor shadow, a foot, the body and two inlaid panels on its side. */
function cabinet(w, look, X, Z, big) {
  const { g } = w, plum = look.plum, line = { stroke: shade(plum, 0.3), width: 0.9, alpha: 0.7, r: 6 }, foot = 84 * (1 - phase(big, 0, 0.08)), low = -Z - 20 - foot;
  if (!big) for (let i = 0; i < 12; i++) g.poly([[X + 60, -40, -90], [X + 60, 290, 0], [-60, 290, 90], [-60, -40, 180]].flatMap(([x, y, a]) => range(5, (k) => { const [u, v] = polar(4 + i * 13, rad(a + k * 22.5), [x + 30, y - 50]); return w.p([u, v, low]); })), { fill: look.shadow, alpha: 0.04 });
  if (foot > 1) w.box({ at: [X / 2, 124, low], size: [X + 116, 338, foot], color: plum, width: 1.3 }).decal([X / 2, -45, low + foot / 2], [1, 0, 0], [0, 0, -1], () => g.rect(-X / 2 - 42, -foot / 2 + 14, X + 84, foot - 28, line), { layer: 0.1 });
  w.box({ at: [X / 2, 135, -Z - 20], size: [X + 36, 270, Z + 40], color: plum, layer: 0.2, width: 1.3 });
  const K = Math.round(Z / 1000), high = (Z - 60) / K; w.decal([X + 18, 135, 0], [0, 1, 0], [0, 0, -1], () => { for (let i = 0; i < K; i++) g.rect(-100, 45 + i * high, 200, high - 30, { ...line, stroke: shade(plum, 0.05) }).rect(-84, 61 + i * high, 168, high - 62, { ...line, stroke: shade(plum, -0.1) }); }, { layer: 0.3 }).done();
}
/** A copper hoop around [left, bottom, right, top], standing a little in front of the wall. */
function hoop(w, look, [x0, z0, x1, z1], t, h, alpha) {
  const q = (k) => [[x0 - k, z0 - k], [x1 + k, z0 - k], [x1 + k, z1 + k], [x0 - k, z1 + k]];
  return w.extrude({ shape: q(t), holes: [q(0)], h, at: [0, -1, 0], turn: [["x", 90]], color: look.copper, alpha });
}
/** What the switch at work chooses between: a dark coin on the half that off stands for, a bright one on the half for on. They come out from behind the cabinet, slide along to each new cut, and drop away once a drawer is open. */
function choice(w, look, a, cut, N, gone) {
  const at = (j) => { const [x0, y0, x1, y1] = left(a, j, N), rows = 256 >> (j + 1) >= N, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2; return rows ? [[y0, ym], [ym, y1]].map(([p, q]) => { const r = clamp((q - p) * 0.42, 86, 118), far = Math.max((q - p) / 2, r * 1.1); return [-84 - r, ym + (q > ym ? far : -far), r, -56, p + 14, -56, q - 14]; }) : [[x0, xm], [xm, x1]].map(([p, q]) => { const r = 78, far = Math.max((q - p) / 2, r * 1.1); return [xm + (q > xm ? far : -far), y0 - 40 - r, r, p + 10, y0 - 22, q - 10, y0 - 22]; }); };
  const c = Math.max(0, cut - 1), j = Math.min(7, Math.floor(c + 1e-6)), t = phase(c - j, 0, 0.42), P = at(j), Q = at(Math.min(7, j + 1)), now = Math.min(7, t > 0.5 ? j + 1 : j), on = bitsOf(a)[now], dx = 460 * (1 - phase(cut, 0.1, 0.48)), dy = 1700 * gone * gone;
  if (gone < 1) P.forEach((p, i) => { const [x, y, r, bx0, by0, bx1, by1] = p.map((v, k) => lerp(v, Q[i][k], t)), bar = [[bx0 + dx, -16, -by0 - dy], [bx1 + dx, -16, -by1 - dy]]; for (const [thick, stroke] of [[15 + 2.4 * w.g.px, look.edge], [15, look.copper]]) w.line(bar, { stroke, thick, cap: "butt", depth: 2 }); bit(w, look, { at: [x + dx, -20, -y - dy], r, on: i, hot: i === on, depth: 1 }); });
  return w;
}

/** One drawer pulled out by o, 0 to 1, with its byte on a card: eight switches and the letter they stand for. Measured from the middle of its opening, so it can also be drawn larger. */
function drawer(w, look, o, letter, n, mark) {
  const { g } = w, out = o * OUT, c = shade(look.plum, 0.13), y = -out * 0.55, top = lerp(44, 161, o), low = Math.max(-52, top - 150), side = shade(look.copper, 0.1);
  w.face([[-HW, 0, -HH], [HW, 0, -HH], [HW, 0, HH], [-HW, 0, HH]], { normal: [0, -1, 0], color: shade(look.plum, -0.66), depth: 9 }).face([[-HW, 0, -HH], [HW, 0, -HH], [HW, -out, -HH], [-HW, -out, -HH]], { normal: [0, 0, 1], color: shade(look.copper, -0.3), depth: 8 });
  w.box({ at: [-HW + 4, -out / 2, -HH], size: [7, out, HH * 1.75], color: side, depth: 7 });
  tile(w, look, { at: [0, y, (top + low) / 2], size: [178, top - low], h: 12, cast: 0, depth: 6 });
  w.decal([0, y - 6.2, top], [1, 0, 0], [0, 0, -1], () => g.with({ clip: [[-89, 0], [89, 0], [89, top - low], [-89, top - low]] }, () => g.type(letter, [0, 101], 108, { fill: look.ink })), { nudge: 5.9 - w.depth([0, y - 6.2, top]) });
  bitsOf(codeOf(letter)).forEach((b, i) => bit(w, look, { at: [(i - 3.5) * 20.8, y - 8, top - 23], r: 9.4, on: b, depth: 5 }));
  w.box({ at: [HW - 4, -out / 2, -HH], size: [7, out, HH * 1.75], color: side, depth: 4 }).box({ at: [0, -out - 6, -HH], size: [HW * 2, 12, HH * 2], color: c, depth: 3, width: 1.2 });
  const face = [0, -out - 12, 0];
  w.decal(face, [1, 0, 0], [0, 0, -1], () => {
    if (BW / g.px > 60) g.rect(-HW + 7, -HH + 7, HW * 2 - 14, HH * 2 - 14, { stroke: shade(c, 0.28), width: 0.9, r: 4 }).rect(-HW + 8.5, -HH + 8.5, HW * 2 - 14, HH * 2 - 14, { stroke: shade(c, -0.5), width: 0.9, r: 4 });
    g.rect(-68, -50, 136, 64, { fill: look.copper, stroke: look.edge, width: 1, r: 4 }).rect(-61, -43, 122, 50, { fill: mix(look.cream, look.amber, mark), stroke: shade(look.copper, -0.5), width: 0.8 }).type(String(n), [0, -15.5], 47, { fill: look.ink, weight: 550 });
    g.ellipse([4, 39], 17, 12, { fill: look.shadow, alpha: 0.35 }).circle([0, 34], 12, { fill: g.radial([0, 34], 12.5, [[0, shade(look.copper, 0.55)], [0.5, look.copper], [1, shade(look.copper, -0.35)]], [-4, 29]), stroke: look.edge, width: 1 });
  }, { nudge: 2 - w.depth(face) }).done();
}

/** The address, standing on top of the cabinet: one switch for each cut, with its worth on the board below. At the end 25 more roll out, and all of them are off, because drawer 99 is still drawer 99. */
function address(g, s, env, a, N, view, cut) {
  const { look, tall } = env, S0 = tall ? 2.4 : 3.2, e = phase(s.big, 0, 0.5), S = lerp(S0, tall ? 4.9 : 3.8, e), mid = (N * BW) / 2, x0 = lerp(mid - 512 * S0, tall ? -60 : 0, e), n = 8 + 25 * phase(s.big, 0.1, 0.94), per = tall ? 11 : 33, rows = tall ? 3 : 1, drop = 1500 * (1 - phase(s.strip, 0, 1)) ** 2;
  const w = space(g, view), wide = (128 + Math.min(n, per) * CELL) * S, base = 20 + CROWN + drop, z = base + 55 * S, dark = shade(look.plum, 0.04);
  w.box({ at: [x0 + wide / 2, 122, 20 + drop], size: [wide + 70, 336, CROWN], color: look.plum, width: 1.3 }).done();
  const worth = 1 - phase(s.big, 0, 0.06); if (worth > 0) w.decal([x0 + (116 + 4 * CELL) * S, -46.5, 20 + drop + CROWN / 2], [1, 0, 0], [0, 0, -1], () => range(8, (i) => g.type(String(2 ** (7 - i)), [cellX(i) * S, 5], tall ? 78 : 84, { fill: look.cream, weight: 550, alpha: worth }))).done();
  for (let r = rows - 1; r >= 0; r--) {
    const k = clamp(n - r * per, 0, per); if (k <= 0) continue; const few = n < 8.01 ? 8 : per, bits = few === 8 ? bitsOf(a) : range(per, (i) => { const q = 33 - (r + 1) * per + i; return q < 25 ? 0 : bitsOf(a)[q - 25]; });
    const cx = x0 + (128 + k * CELL - 12) * S - (few * CELL * S) / 2, at = w.p([cx, -8, z + r * 114 * S]), sp = space(g, { ...view, scale: S, at }), edge = w.p([x0 + 106 * S, 0, 0])[0], step = Math.max(0, cut - 1), hot = cut > 0 ? Math.round(step) : -1;
    g.with({ clip: [[edge, env.view[1] - 9999], [env.view[2] + 99999, env.view[1] - 9999], [env.view[2] + 99999, env.view[3] + 9999], [edge, env.view[3] + 9999]] }, () => { strip(sp, look, { bits, hot, cast: 0 }).done(); if (cut > 0) { const j = Math.floor(step + 1e-6), x = lerp(cellX(j), cellX(Math.min(7, j + 1)), phase(step - j, 0, 0.42)); hoop(sp, look, [x - 55, -53, x + 55, 53], 5, 8, phase(cut, 0, 0.3)).done(); } });
    if (!r) tile(space(g, { ...view, scale: S, at: w.p([x0 + 53 * S, -8, z]) }), look, { text: String(a), size: [105, 110], h: 22, cast: 0, type: 52 }).done();
  }
}
