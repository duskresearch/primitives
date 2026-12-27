// A packet as a thing you could pick up: a header, a piece of the message, and a check on the end.
// Every total is worked out from the letters' own codes. We follow the third piece. It stays on the origin and the world moves past it.
// x runs along a packet, header first on the left. y is away from the reader, z is up, and packets stand on the ground at z = 0.
import { TAU, clamp, lerp, part, phase, polar, rad, range } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bitsOf, codeOf } from "./parts.mjs";

const TEXT = "MEET ME UNDER THE CLOCK", N = 4, PIECES = range(Math.ceil(TEXT.length / N), (i) => TEXT.slice(i * N, i * N + N)), WE = 2; // the piece we follow
const TO = "203.0.113.7", FROM = "198.51.100.20", LW = 104, H = 150, DEEP = 96, HEAD = 306, TAIL = 136, B = (N * LW) / 2, FACE = -DEEP / 2, NOSE = -B - HEAD, MID = (NOSE + B + TAIL) / 2;
const OURS = [...PIECES[WE]].map(codeOf), TOTAL = OURS.reduce((a, b) => a + b, 0), FLIP = 8; // the bit a spark turns over in the third letter is worth 8
const STAGGER = [-170, 250, 0, -330, 130, -90], YARD = [[560, -560, 0, 760, -330, 190], [-420, 330, 0, -300, 440, 880]], LANE = 330, GAP = 60, // where the six stand on the title and out on the road (desktop, phone)
  ROD = (c) => 26 + (c - 65) * 5.6;
const RY = 470, SHELF = 186, PLY = 16, slot = (i) => PLY + (5 - i) * SHELF; // the receiver's rack: six numbered places
const PIT = 520, IN = [-40, -52], OUT = [-14, -30], TRIP = 5573; // the turntable: its radius, the view as our packet drives on and once it has been turned (desktop, phone), and how far the ground runs under it (chosen so that the ties stay put when the scene changes)
const act = (s) => { const v = Math.max(0, s.act), a = Math.floor(v + 1e-6); return [a, clamp(v - a)]; }; // which scene, and how far the move to the next one has come
const eyeOf = (s, env) => { const [a, u] = act(s), k = env.tall ? 1 : 0, yaw = env.tall ? s.ty : s.yaw; return { yaw: a === 5 ? lerp(IN[k], OUT[k], phase(u, 0.72, 1)) : yaw, pitch: env.tall ? s.tp : s.pitch }; };
const see = (n, yaw, pitch, ty, tp) => ({ act: n, yaw, pitch, ty, tp });

export default {
  ask: "How does a message arrive whole when it travels in pieces?",
  opening: { act: 0, yaw: -28, pitch: 30, ty: -16, tp: 32, c0: OURS[0], c1: OURS[1], c2: OURS[2], c3: OURS[3] },
  frame: [-600, -445, 1080, 880], tall: [-430, -470, 790, 940],
  title: { frame: [-700, -345, 1190, 744], tall: [-420, -520, 700, 820], room: [0, 0, 1, 1], tallRoom: [0.02, 0.06, 1.2, 0.7] },
  beats: [
    { say: "A long message is cut into pieces of the same size, and the last one takes what is left. The cut falls anywhere, even in the middle of a word.", at: "bl", set: see(1, -46, 30, -48, 42), frame: [-960, -690, 2180, 1362], tall: [448, 96, 620, 830], room: [0, 0, 1, 1] },
    { say: "On its own, UNDE says nothing about where it belongs.", at: "l", set: see(2, -32, 28, -48, 42), frame: [-226, -204, 440, 330], tall: [-180, -290, 360, 480] },
    { say: "So it gets a header. The header says where the piece is going, where it came from, and that it is number three of six.", at: "br", set: see(3, -28, 30, -48, 42), frame: [-480, -270, 560, 330], tall: [-372, -480, 404, 600] },
    { say: "Inside a computer every letter is a number, and each of these four fits in eight bits. The sender adds the four numbers up and writes the total on the end, as a check.", at: "bl", set: see(4, -28, 30, -48, 42), frame: [-480, -262, 850, 440], tall: [-196, -360, 484, 700] },
    { say: "Here a header, a piece and a check make one packet. All six set off. They may take different roads, though most messages stay on one.", at: "bl", set: see(5, IN[0], 34, IN[1], 40), frame: [-1080, -470, 2160, 1100], tall: [-560, -920, 1120, 1840] },
    { say: "A machine on the way needs only the header. It turns the packet to the right road and sends it on.", at: "bl", set: see(6, OUT[0], 32, OUT[1], 46), frame: [-1020, -540, 1640, 900], tall: [-800, -930, 800, 1360] },
    { say: "A spark on the line turns one bit over, and the D becomes an L.", size: "l", at: "bl", set: see(7, -14, 22, -20, 28), frame: [-96, -147, 320, 204], tall: [-27, -228, 172, 272] },
    { say: "The bit was worth 8. The receiver adds the numbers up again and gets 308, but the check says 300. It throws this packet away, so place three stays empty.", at: "r", set: see(8, -28, 26, -20, 26), frame: [-508, -1010, 1130, 1160], tall: [-512, -1390, 1050, 1620] },
    { say: "The sender hears nothing back about piece three, so it sends a fresh copy. The numbers say where each piece goes, the checks catch most damaged ones, and in the end nothing is missing.", at: "l", set: see(9, -24, 20, -20, 22), frame: [-560, -1340, 1240, 1340], tall: [-480, -1460, 1010, 1620] },
  ],
  play: { say: "Pull the rods and spell a real word that still adds up to 300. The check can't tell it from UNDE.", at: "bl", set: see(10, -28, 30, -48, 42), frame: [-480, -372, 850, 552], tall: [-196, -490, 484, 800] },
  handles: range(N, (i) => ({ key: "c" + i, min: 65, max: 90, step: 1, label: `Letter ${i + 1} of the piece`, value: (s) => told(s, i), from: 10, at: (s, env) => knob(s, env, i, s["c" + i]), drag: (p, s, env) => { const a = knob(s, env, i, 65), b = knob(s, env, i, 90); return 65 + (25 * (p[1] - a[1])) / (b[1] - a[1]); } })),
  thumb: 9, strip: [1, 3, 6, 9],
  draw(g, s, env) {
    const { look, view, tall } = env, [a, u] = act(s), eye = eyeOf(s, env), clear = a === 7 ? 0.2 * phase(u, 0, 0.25) * (1 - phase(u, 0.35, 1)) : 0; // on the way to the receiver the view dips, to keep the packet clear of the words
    const w = space(g, { ...eye, at: [0, clear * (view[1] - view[3])] }), ca = Math.cos(rad(eye.yaw)), sa = Math.abs(Math.sin(rad(eye.yaw))), k = tall ? 1 : 0;
    const past = (x, side) => Math.max(0, side < 0 ? x * ca + 48 * sa - view[0] : view[2] - x * ca + 48 * sa) / ca + 40 * g.px; // how far something at x must slide to be off the page
    const rank = (at) => w.depth([0, at[1], 0]) * 4 - (at[0] + 2000) * 0.01, back = w.depth([0, RY, 0]) * 4, shown = (i) => back + 38 - (5 - i) * 6;
    const send = (at, i, o = {}) => packet(w, look, { at, letters: [...PIECES[i]].map(codeOf), no: i + 1, D: rank(at), ...o });

    // the ground: six roads that part ways, and the turntable where ours meets others
    const gone = a === 5 ? TRIP * phase(u, 0.08, 0.74) : 0, hub = a === 5 ? MID - TRIP + gone : MID + 3300 * phase(u, 0, 0.55);
    for (let i = 0; i < 6; i++) {
      const n = i - WE;
      if (a === 4) road(w, look, [0, -n * LANE], 0, lerp(2600, -2600, phase(u, 0.06 + n * 0.02, 0.6 + n * 0.02)), 4200);
      if (a === 5 && n) road(w, look, [0, -n * LANE], 0, -4580, 4200, "", 0, [gone - 2700, -Math.sign(n)]);
    }
    if (a === 5 || a === 6) {
      const turn = a === 5 ? eye.yaw : OUT[k], ways = [[IN[k], ""], [180 + OUT[k], TO, 1], [tall ? 104 : 128, FROM], [tall ? 58 : 74, "192.0.2.1"]];
      for (const [deg, name, on] of ways) road(w, look, [hub, 0], rad(deg - turn), PIT + 30, name ? 4200 : 9800, name.split(".").slice(0, 3).join("."), on && (a === 6 ? 1 : phase(u, 0.86, 1)));
      turntable(w, look, hub);
    }
    const near = a === 7 ? phase(u, 0, 0.66) : 1; if (a === 7) road(w, look, [0, 0], 0, 4000 * near - 2500, 5200);
    // the receiver's rack
    if (a >= 7 && a <= 9) {
      const x = a === 7 ? -4000 * (1 - near) : a === 9 ? 3400 * phase(u, 0.28, 0.96) : 0; rack(w, look, x, back);
      for (let i = 0; i < 6; i++) if (i !== WE) send([x, RY, slot(i)], i, { D: shown(i), shelf: 1 });
      if (a === 8) send([past(NOSE, 1) * (1 - phase(u, 0.36, 0.96)), RY, slot(WE)], WE, { D: shown(WE), shelf: 1 });
    }
    // the other five, on the title, in the cut message and out on the road. Off the title the headers leave in file to the back, and the checks in file to the front. On a phone they leave along their own rows.
    const go = part(u, 0, 0.5) ** 1.8, file = tall ? [2700 * go, 0] : [3400 * go, 2800 * go];
    for (let i = 0; i < 6; i++) {
      const n = i - WE, side = Math.sign(n), line = [n * (N * LW + GAP * (a ? 1 : phase(u, 0.72, 0.96))), 0, 0]; if (!n) continue;
      const pile = [tall ? STAGGER[i] * 0.45 + n * 66 : n * 400, -n * 330, 0], bare = u < 0.5 ? 0 : null;
      if (a === 0) { const t = phase(u, 0.34, tall ? 0.8 : 0.7); send(pile.map((v, j) => lerp(v, line[j], t)), i, { head: bare, tail: bare, file }); }
      if (a === 1) { const t = 1200 * phase(u, 0.26 + 0.04 * (3 - Math.abs(n)), 1); send([line[0] + side * t, 0, 0], i, { head: null, tail: null }); }
      if (a === 4) send([YARD[k][i] + 3400 * (1 - phase(u, 0.24 + 0.04 * i, 0.8 + 0.04 * i)), -n * LANE, 0], i);
      if (a === 5) send([YARD[k][i] - 3600 * phase(u, 0.03 * i, 0.44 + 0.03 * i), -n * LANE, 0], i);
    }
    const slit = B + GAP / 2 + 2 * k * (N * LW + GAP); // a phone looks at the last cut, where the piece that is left comes out shorter
    if (a < 2) blade(w, look, slit, a ? 1500 * part(u, 0, 0.45) ** 2 : 1500 * (1 - part(u, 0.56, 0.74)) ** 1.4, rank([slit, 0]));
    // ours
    const bare = u < 0.5 ? 0 : null, spoiled = a === 7 || a === 8, codes = a > 8 ? OURS.map((_, i) => Math.round(s["c" + i])) : OURS;
    const away = a === 8 ? part(u, 0.04, 0.5) : 0, drop = phase(u, 0.24, 0.72), Y = RY - 240 * phase(u, 0.02, 0.34); // the damaged packet leaves toward the reader. Then the good one comes forward out of its place and down to the ground.
    const at = a === 9 ? [0, Y * (1 - drop), slot(WE) * (1 - drop)] : [-160 * away, -1500 * away ** 2, 0];
    if (away < 1) packet(w, look, { at, letters: codes, no: WE + 1, D: at[1] > RY - 112 ? shown(WE) : rank(at), check: TOTAL, file: a === 0 ? file : undefined, head: a === 0 ? bare : a === 1 ? null : a === 2 ? past(-B, -1) * (1 - phase(u, 0.06, 0.94)) : 0, tail: a === 0 ? bare : a < 3 ? null : a === 3 ? past(B, 1) * (1 - phase(u, 0.04, 0.8)) : 0,
      hit: a === 6 ? [phase(u, 0.56, 0.74), part(u, 0.68, 0.92)] : spoiled ? [1, 1] : null, dim: a === 5 ? phase(u, 0.78, 1) : a === 6 ? 1 - phase(u, 0, 0.3) : 0 });
    if (a === 5 || a === 6) hood(w, look, hub - MID - B - HEAD / 2, a === 5 ? phase(u, 0.86, 1) : 1 - phase(u, 0, 0.2));
    // the sum, lettered on the ground in front of our packet
    const sum = a === 3 ? part(u, 0.62, 1) : a === 4 ? 1 : a === 7 ? part(u, 0.72, 1) : a === 8 ? 1 : a === 9 ? part(u, 0.74, 1) : a === 10 ? 1 : 0, fade = a === 4 || a === 8 ? 1 - part(u, 0, 0.16) : 1;
    if (sum * fade > 0) {
      const now = codes.map((c, i) => c + (spoiled && i === 2 ? FLIP : 0)), all = now.reduce((p, c) => p + c, 0), wrong = all !== TOTAL, row = (t, x, v, o = {}) => w.decal([x + 44 * k * (a > 8 || a < 5), FACE - 62, 0], [1, 0, 0], [0, -1, 0], () => g.type(t, [0, 0], o.size ?? 78, { fill: o.fill ?? look.ink, alpha: v * fade, weight: o.weight }), { layer: -0.5 });
      now.forEach((c, i) => { const v = phase(sum, i * 0.16, i * 0.16 + 0.2); row(String(c), -B + (i + 0.5) * LW, v, spoiled && i === 2 ? { fill: look.signal } : {}); row(i < N - 1 ? "+" : "=", -B + (i + 1) * LW, v, { size: 46 }); });
      row(String(all), B + TAIL / 2 + 14, phase(sum, 0.72, 1), { size: a === 7 || a === 8 ? 104 : 88, fill: wrong ? look.signal : shade(look.blue, -0.25), weight: 600 });
    }
    // four copper rods that change the letters
    const up = a === 10 ? 1 : a === 9 ? phase(u, 0.84, 1) : 0;
    if (up > 0) range(N, (i) => { const x = -B + (i + 0.5) * LW, h = ROD(s["c" + i]) * up, d = -5000; w.cylinder({ at: [x, 0, H], r: 17, h: 7 * up, color: look.copper, depth: d + 1 }).cylinder({ at: [x, 0, H + 7 * up], r: 6, h, n: 24, color: look.copper, depth: d }).sphere({ at: [x, 0, H + 7 * up + h], r: 17 * up, color: look.copper, depth: d - 1 }); });
    if (a === 6 || a === 7) bolt(w, look, a === 6 ? [0, part(u, 0.44, 0.56)] : [part(u, 0, 0.14), 1]);
    w.done();
  },
  notes: {
    answer: "Each piece travels in a packet of its own. A header says where it is going, where it came from and which piece it is. In our example a check comes last, a number worked out from the contents. If the receiver gets another number, it throws the packet away and the piece is sent once more. Other systems keep the check in the header, or skip a lost piece.",
    meet: [["Video calls", "A packet that comes late is no use, so the app skips it. That is why a face sometimes freezes or breaks into blocks."], ["Online games", "Ping is the time one small packet takes to reach the other machine and come back."], ["A web page on a train", "The page stops halfway while missing packets are sent again. Real headers count bytes, so the third packet of a page might say that it starts at byte 2,921."], ["The check in your cable", "A plain sum misses two letters that swap places. Home networks use a longer calculation, called a CRC, that catches a swap and nearly everything else."]],
    number: ["1,500", "Bytes in the largest packet most home and office networks carry. About 40 of them are header, so a photo of 3 megabytes needs about 2,000 packets."],
    about: { name: "Network packet", wiki: "https://en.wikipedia.org/wiki/Network_packet" }, see: ["internet/packets", "computing/parity-bit", "computing/public-key"],
  },
};
const lit = (w, c) => shade(c, lerp(-0.34, 0.24, clamp((-w.light[1] + 0.35) / 1.35))); // the light on a face turned to the reader
const box = (x0, x1, z0, z1, cut = 0) => [[x0, z0], [x1, z0], [x1, z1], [x0 + cut, z1], [x0, z1 - cut]].slice(0, cut ? 5 : 4).map((p, i) => (!cut && i === 3 ? [x0, z1] : p));
/** One packet. head and tail: how far away the header and the check still are (0 on the packet, null not there). hit: [the bit, the letter] turned over by the spark. dim: the light is off everything but the header. shelf: it stands in the rack. file: how far the header has gone to the left and back, and the check to the right and forward. */
function packet(w, look, { at, letters, D, no, head = 0, tail = 0, check, hit, dim = 0, shelf, file: [fx, fy] = [0, 0] }) {
  const { g } = w, [vx0, vy0, vx1, vy1] = g.env.view, W = letters.length * LW, fine = part(LW / g.px, 20, 34), p0 = w.p([at[0] + NOSE - (head ?? 0) - fx, at[1], at[2]]), p1 = w.p([at[0] + B + TAIL + (tail ?? 0) + fx, at[1], at[2]]);
  if (!fy && (p1[0] < vx0 - 60 || p0[0] > vx1 + 60 || Math.max(p0[1], p1[1]) < vy0 - 20 || Math.min(p0[1], p1[1]) > vy1 + 220)) return;
  const dull = (c) => mix(c, look.shadow, 0.36 * dim), away = (dy) => 4 * (w.depth([0, dy, 0]) - w.depth([0, 0, 0])), slab = (shape, color, d, x = 0, dy = 0) => w.extrude({ shape, h: DEEP, at: [at[0] + x, at[1] + dy + DEEP / 2, at[2]], turn: [["x", 90]], color, top: lit(w, color), depth: d, smooth: true });
  const on = (x, draw, d, dy = 0) => { const o = [at[0] + x, at[1] + dy + FACE, at[2]]; w.decal(o, [1, 0, 0], [0, 0, -1], draw, { nudge: d - w.depth(o) }); };
  const cast = (x0, x1, dy = 0) => shelf || w.paint(at, () => g.poly([[x0, FACE], [x1, FACE], [x1, -FACE], [x0, -FACE]].map(([x, y]) => { const q = w.p([at[0] + x, at[1] + dy + y, 0]); return [q[0] + 16 + at[2] * 0.3, q[1] + 15 + at[2] * 0.2]; }), { fill: look.shadow, alpha: 0.24 * clamp(1 - at[2] / 360) }), { layer: -1 });
  // the piece of the message: letters over their eight bits
  const paper = dull(look.cream); cast(-B, -B + W); slab(box(-B, -B + W, 0, H), paper, D);
  on(-B, () => letters.forEach((c, i) => {
    const x = (i + 0.5) * LW, ours = hit && i === 2, [f, flap] = ours ? hit : [0, 0], bits = bitsOf(c), print = (v) => g.type(String.fromCharCode(v), [x, -86], 104, { fill: look.ink });
    if (i) g.line([[i * LW, -10], [i * LW, 10 - H]], { stroke: shade(paper, -0.28), width: 0.9 });
    if (flap <= 0 || flap >= 1) print(flap >= 1 ? c + FLIP : c); else flapped(g, x, paper, flap, () => print(c), () => print(c + FLIP));
    bits.forEach((v, n) => {
      const q = [x + (n - 3.5) * 11.3, -22], turned = ours && 1 << (7 - n) === FLIP ? f : 0, now = turned > 0.5 ? 1 - v : v, size = 4.9 / g.px, color = turned > 0.5 ? look.signal : now ? look.amber : look.pine;
      g.ellipse(q, 4.9, 4.9 * Math.max(0.12, Math.abs(Math.cos(turned * Math.PI))), { fill: dull(color), stroke: fine > 0 ? look.edge : undefined, width: size > 12 ? 1.2 : 0.7 * fine });
      if (hit && size > 9) { if (turned <= 0 || turned >= 1) g.ellipse(q, 3.7, 3.7, { stroke: shade(color, -0.4), width: 1 }); g.type(String(1 << (7 - n)), [q[0], -8.6], 5.8, { fill: turned > 0.5 ? shade(look.signal, -0.1) : look.soft, alpha: part(size, 9, 13), weight: 600 }); } // up close, each bit shows what it is worth
    });
  }), D - 0.05);
  if (head !== null) { // the header, with three slips in copper frames
    const x = NOSE - head - fx, d = D + 0.3 + away(fy); cast(x, x + HEAD, fy); slab(box(x, x + HEAD, 0, H, 26), look.plum, d, 0, fy);
    on(x, () => [["to", TO], ["from", FROM], ["piece", `${no} of ${PIECES.length}`]].forEach(([t, v], i) => {
      const y = 25 - H + i * 43.5; g.rect(80, y - 1, 214, 36, { fill: look.copper, stroke: look.edge, width: 0.9, r: 3 }).rect(84, y + 3, 206, 28, { fill: look.cream });
      if (fine < 1) g.rect(94, y + 13, v.length * 13, 8, { fill: look.ink, alpha: 0.75 * (1 - fine) }); if (fine > 0) g.type(v, [94, y + 18.5], 29, { fill: look.ink, anchor: "left", weight: 550, alpha: fine }).type(t, [70, y + 18], 25, { fill: look.cream, anchor: "right", italic: true, alpha: fine });
    }), d - 0.05, fy);
  }
  if (tail !== null) { const x = -B + W + tail + fx, c = dull(look.blue), d = D - 0.3 + away(-fy); cast(x, x + TAIL, -fy); slab(box(x, x + TAIL, 0, H), c, d, 0, -fy); on(x, () => g.type(String(check ?? letters.reduce((p, q) => p + q, 0)), [TAIL / 2, -H / 2 + 4], 72, { fill: dull(look.cream), weight: 550 }), d - 0.05, -fy); }
}
/** A letter turning into another the way a station board does it: the top half drops over the bottom half. */
function flapped(g, x, paper, t, before, after) {
  const top = [[x - LW / 2 + 2, -H + 2], [x + LW / 2 - 2, -H + 2], [x + LW / 2 - 2, -86], [x - LW / 2 + 2, -86]], low = top.map(([a, b]) => [a, b === -86 ? -86 : -36]), c = Math.cos(t * Math.PI);
  g.with({ clip: top }, after).with({ clip: low }, before);
  g.with({ at: [0, -86], scale: [1, Math.max(0.02, Math.abs(c))] }, () => g.with({ at: [0, 86] }, () => { const half = c > 0 ? top : low; g.poly(half, { fill: shade(paper, -0.16 * (1 - Math.abs(c))) }).with({ clip: half }, c > 0 ? before : after).line([[x - LW / 2 + 2, -86], [x + LW / 2 - 2, -86]], { stroke: shade(paper, -0.4), width: 1 }); }));
}
/** A road: a dark band let into the ground, with ties and two copper rails. It runs from a point c outward at an angle. on: lit, because this is the way to go. veer: [where it starts to bend away, to which side]. */
function road(w, look, c, a, from, to, name = "", on = 0, veer) {
  const { g } = w, e = [Math.cos(a), Math.sin(a)], [vx0, vy0, vx1, vy1] = g.env.view, bed = shade(look.rule, -0.1), R = 1300;
  const at = (d, y, z = 0) => {
    let X = d, Y = y;
    if (veer && d < veer[0]) { const t = veer[0] - d, q = Math.min(t / R, 1.15), r = t - R * q; X = veer[0] - R * Math.sin(q) - r * Math.cos(q) + y * veer[1] * Math.sin(q); Y = veer[1] * (R * (1 - Math.cos(q)) + r * Math.sin(q)) + y * Math.cos(q); }
    return w.p([c[0] + e[0] * X - e[1] * Y, c[1] + e[1] * X + e[0] * Y, z]);
  };
  const ds = veer ? range(97, (i) => lerp(from, to, i / 96)) : [from, to], rail = (y, z) => ds.map((d) => at(d, y, z)), seen = (d) => { const q = at(d, 0); return q[0] > vx0 - 90 && q[0] < vx1 + 90 && q[1] > vy0 - 90 && q[1] < vy1 + 90; };
  w.paint([0, 0, 0], () => {
    g.poly([...rail(-80), ...rail(80).reverse()], { fill: bed, stroke: shade(bed, -0.24), width: 1 });
    g.poly(range((to - from) / 66, (i) => from + 24 + i * 66).filter(seen).map((d) => [at(d, -56), at(d + 26, -56), at(d + 26, 56), at(d, 56)]), { fill: shade(look.plum, 0.02) });
    for (const y of [-32, 32]) g.line(rail(y), { stroke: look.edge, thick: 13, cap: "butt" }).line(rail(y), { stroke: mix(look.copper, look.amber, on), thick: 10, cap: "butt" }).line(rail(y - 2, 3), { stroke: shade(mix(look.copper, look.amber, on), 0.5), thick: 2.4, cap: "butt" });
  }, { layer: -3 });
  if (name) { const flip = w.p([e[0], e[1], 0])[0] < 0 ? -1 : 1, d = from + 226; w.decal([c[0] + e[0] * d - e[1] * 132 * flip, c[1] + e[1] * d + e[0] * 132 * flip, 0], [e[0] * flip, e[1] * flip, 0], [e[1] * flip, -e[0] * flip, 0], () => g.type(name, [0, 0], 88, { fill: mix(look.soft, look.ink, on), alpha: lerp(0.62, 1, on), weight: 550 }), { layer: -2.9 }); }
}
/** The machine at a meeting of roads: a round pit with a bridge that turns. The packet stands on the bridge. */
function turntable(w, look, x) {
  const { g } = w, ring = (r, z, dx = 0, dy = 0) => range(96, (i) => { const q = polar(r, (i / 96) * TAU); return w.p([x + q[0] + dx, q[1] + dy, z]); }), low = -110;
  w.paint([0, 0, 0], () => {
    g.poly(ring(PIT + 44, 0), { fill: shade(look.plum, 0.12), stroke: look.edge, width: 1.4 }).poly(ring(PIT, 0), { fill: shade(look.plum, -0.62), stroke: look.edge, width: 1.1 });
    g.with({ clip: ring(PIT, 0) }, () => {
      g.poly(ring(PIT, low), { fill: shade(look.plum, -0.36) }).with({ clip: ring(PIT, low) }, () => g.poly(ring(PIT, low, 90, -70), { fill: shade(look.plum, -0.12) }));
      g.poly([ring(PIT * 0.88, low), ring(PIT * 0.84, low).reverse()], { fill: look.copper, stroke: look.edge, width: 0.8, rule: "evenodd" });
      g.poly([[-PIT + 20, -98], [PIT - 20, -98], [PIT - 20, 98], [-PIT + 20, 98]].map(([a, b]) => { const q = w.p([x + a, b, low]); return [q[0] + 30, q[1] + 24]; }), { fill: shade(look.plum, -0.6), alpha: 0.7 });
    });
  }, { layer: -2 });
  w.box({ at: [x, 0, -52], size: [2 * PIT - 20, 190, 52], color: look.copper, layer: -1.6, width: 1.2 });
  w.paint([0, 0, 0], () => g.line(range(33, (i) => [[x - PIT + 40 + i * 32.5, -95], [x - PIT + 40 + i * 32.5, 95]].map((q) => w.p([...q, 0]))), { stroke: shade(look.copper, -0.34), width: 0.9 }), { layer: -1.5 });
  w.paint([0, 0, 0], () => [-32, 32].forEach((y) => { const l = [[x - PIT - 26, y, 0], [x + PIT + 26, y, 0]].map(w.p); g.line(l, { stroke: look.edge, thick: 13, cap: "butt" }).line(l, { stroke: shade(look.copper, 0.14), thick: 10, cap: "butt" }); }), { layer: -1.4 });
}
/** The reader on the bridge: a copper roof on four legs over the header, with a lamp under its front edge. */
function hood(w, look, x, on) {
  const { g } = w, W = HEAD / 2 + 20, Z = H + 48, legs = (y, d) => [-W, W].forEach((q) => w.box({ at: [x + q, y, 0], size: [16, 16, Z], color: look.copper, depth: d }));
  legs(76, w.depth([0, 0, 0]) * 4 + 30); legs(-82, -6000);
  if (on > 0) w.decal([x - HEAD / 2, FACE, 0], [1, 0, 0], [0, 0, -1], () => g.rect(0, -H, HEAD, H, { fill: g.linear([0, -H], [0, 0], [[0, look.amber], [1, mix(look.amber, look.cream, 0.5)]]), alpha: 0.2 * on }), { nudge: -5990 });
  w.box({ at: [x, -3, Z], size: [2 * W + 44, 200, 20], color: look.copper, depth: -6001, width: 1.2 });
  w.box({ at: [x, -90, Z - 9], size: [2 * W - 24, 12, 9], color: mix(look.pine, look.amber, on), depth: -6002 });
}
/** The rack at the receiver, with a numbered place for each piece. The packets go in between the shelves. */
function rack(w, look, x, D) {
  const { g } = w, x0 = NOSE - 14, x1 = B + TAIL + 14, top = 6 * SHELF + PLY, y0 = RY - 62, y1 = RY + 62, m = RY, c = look.pine;
  w.paint([0, 0, 0], () => g.poly([[x0 - 110, y0], [x1, y0], [x1, y1], [x0 - 110, y1]].map((q) => { const p = w.p([x + q[0], q[1], 0]); return [p[0] + 24, p[1] + 20]; }), { fill: look.shadow, alpha: 0.26 }), { layer: -1 });
  w.face([[x + x0, y1, 0], [x + x1, y1, 0], [x + x1, y1, top], [x + x0, y1, top]], { fill: shade(c, -0.5), depth: D + 60 });
  w.box({ at: [x + x0 - 55, m, 0], size: [110, y1 - y0, top], color: c, depth: D + 50, width: 1.4 });
  range(7, (r) => w.box({ at: [x + (x0 + x1) / 2, m, r * SHELF], size: [x1 - x0, y1 - y0, PLY], color: c, depth: D + 40 - r * 6 }));
  range(6, (i) => { const o = [x + x0 - 55, y0, slot(i) + H / 2]; w.decal(o, [1, 0, 0], [0, 0, -1], () => g.type(String(i + 1), [0, 5], 112, { fill: look.cream }), { nudge: D + 49 - w.depth(o) }); });
}
/** The spark: a bolt from off the top of the page that ends on the bit it turns over. It shows from part a to part b of its length. */
function bolt(w, look, [a, b]) {
  if (b <= a) return; const { g } = w, [tx, ty] = w.p([-B + 2.5 * LW + 0.5 * 11.3, FACE, 24]), far = 820, W = (y) => 0.7 + y * 0.042;
  const legs = [[0, 0, 28, 36], [25, 36, 50, 92], [44, 92, 80, 170], [70, 170, 122, 290], [106, 290, 190, 480], [164, 480, 300, far]], put = (x, y) => [tx + x, ty - y];
  const right = legs.flatMap(([x0, y0, x1, y1]) => [put(x0 + W(y0), y0 + W(y0) * 0.8), put(x1 + W(y1), y1 + W(y1) * 0.8)]), left = legs.flatMap(([x0, y0, x1, y1]) => [put(x0 - W(y0), y0 - W(y0) * 0.8), put(x1 - W(y1), y1 - W(y1) * 0.8)]);
  w.paint([0, 0, 0], () => {
    g.with({ clip: [put(-99, far * (1 - a)), put(400, far * (1 - a)), put(400, b < 1 ? far * (1 - b) : -9), put(-99, b < 1 ? far * (1 - b) : -9)] }, () => g.poly([put(0, 0), ...right.slice(1), ...left.reverse().slice(0, -1)], { fill: look.amber, stroke: look.edge, width: 1.5 }));
    if (b >= 1 && a < 1) g.line([196, 226, 256, 284].map((d, i) => [polar(8, rad(d), [tx, ty]), polar(8 + (i % 2 ? 6 : 10) * (1 - a), rad(d), [tx, ty])]), { stroke: look.amber, thick: 1.6 });
  }, { layer: 9 });
}
/** The blade that cuts the message, standing in the gap it has made. lift: how far it is still above. */
function blade(w, look, x, lift, D) {
  if (lift > 1400) return; const T = [["x", 90], ["z", 90]];
  w.extrude({ shape: [[-60, 0], [150, 0], [150, 330], [-60, 330]], h: 12, at: [x - 6, 0, lift], turn: T, color: look.copper, depth: D, width: 1.2 });
  const o = [x + 0.2, 0, lift]; w.decal(o, [0, 1, 0], [0, 0, -1], () => { // the ground edge, a bright rim along the front, and the rivets that hold the grip
    w.g.rect(-60, -30, 210, 30, { fill: shade(look.copper, 0.12) }).line([[-60, -30], [150, -30]], { stroke: look.edge, width: 0.9 }).line([[-54, -324], [-54, -34]], { stroke: shade(look.copper, 0.45), width: 1.4, alpha: 0.8 });
    for (const y of [-14, 104]) w.g.circle([y, -268], 11, { fill: look.plum, stroke: look.edge, width: 1 }).arc([y, -268], 7, 3.4, 4.9, { stroke: shade(look.plum, 0.5), width: 1.2 });
  }, { nudge: D - 0.2 - w.depth(o) });
  w.box({ at: [x, 45, lift + 330], size: [44, 250, 40], color: look.plum, depth: D - 0.4, width: 1.2 });
}
/** What the letter on rod i does, for somebody who can't see the packet. */
function told(s, i) { const c = range(N, (k) => Math.round(s["c" + k])), all = c.reduce((a, b) => a + b, 0), say = (v) => String.fromCharCode(v); return `${say(c[i])}, worth ${c[i]}. The piece says ${c.map(say).join("")} and adds up to ${all}, so the check ${all === TOTAL ? "lets it through" : "fails"}`; }
/** The ball on rod i, on the page, for a letter's code. */
function knob(s, env, i, c) { return space({ look: { ink: "#000", edge: "#000" } }, eyeOf(s, env)).p([-B + (i + 0.5) * LW, 0, H + 7 + ROD(c)]); }
