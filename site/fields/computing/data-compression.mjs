import { clamp, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";

// ---- The method, as Lempel and Ziv described it in 1977. Read from the start. When the next letters have come before, note how far back
// they are and how many match. Only repeats of 4 or more count, because a tag takes the room of two letters.
const N = 150, MIN = 4, TAG = 2;
const VERSE = "a sailor went to sea, sea, sea, to see what he could see, see, see, but all that he could see, see, see, was the bottom of the deep blue sea, sea, sea";
function pack(text) {
  const pieces = [], owner = Array(text.length).fill(-1);
  for (let i = 0; i < text.length;) {
    let len = 0, back = 0;
    for (let j = i - 1; j >= 0; j--) { let k = 0; while (i + k < text.length && text[j + k] === text[i + k]) k++; if (k > len) { len = k; back = i - j; } }
    if (len < MIN) { i++; continue; }
    owner.fill(pieces.length, i, i + len); pieces.push({ at: i, len, back }); i += len;
  }
  // read it back from the letters and the tags alone, one letter at a time, and check it
  let out = ""; for (let i = 0; i < text.length; i++) out += owner[i] < 0 ? text[i] : out[i - pieces[owner[i]].back];
  if (out !== text) throw new Error("the ribbon does not come back whole");
  return { text, pieces, owner };
}
const RHYME = pack(VERSE), LA = pack("la ".repeat(50)), RANDOM = pack(range(N, (i) => String.fromCharCode(97 + Math.floor(hash(i, 11) * 26))).join(""));
const LONG = 5, LAST = 7; // the longest repeat (28 letters) and the last one (120 back, 14 long)

// ---- What happens to one repeat. w: the room it takes. home(j): where its letter j sits in that room. f(j): how far that letter is on its way to its twin, 0 to 1.
const F = 8; // letters in the air at once
/** Reading along: the ribbon is pulled up to the tag, and the letters leave one after another. */
const fold = ({ len: L }, c, quick) => { const T = c * (L + F), tag = TAG * Math.max(c, quick * phase(T, 0, 3)); return { c, leaves: true, w: tag + L - clamp(T, 0, L), tag, tagAt: 0, home: (j) => tag + Math.max(0, j - T), f: (j) => clamp((T - j) / F) }; };
/** The last piece rises in one long sweep. */
const sweep = ({ len: L }, c) => { const G = clamp(c / 0.7); return { c, w: lerp(L, TAG, phase(c, 0.6, 1)), tag: TAG * phase(c, 0.68, 0.95), tagAt: 0, home: (j) => j, f: (j) => clamp(2 * G - j / (L - 1)) }; };
/** Writing it back: a strip of letters is copied, then the next, and the tag moves on ahead. A strip is never longer than the way back, so a long copy uses letters it has already written. */
const copy = ({ len: L, back }, d) => {
  const B = Math.min(back, L), K = Math.ceil(L / B), T = d * K, st = back > 99 ? 1 : B > 9 ? 0.3 : 0; let open = 0;
  for (let q = 0; q < K; q++) open += Math.min(B, L - q * B) * phase(T, q, q + 0.5);
  const tag = TAG * (1 - phase(T, K - 0.9, K - 0.5));
  return { c: 1, T, B, w: open + tag, tag, tagAt: open, home: (j) => j, f: (j) => { const q = Math.floor(j / B); return 1 - clamp((T - q) * (1 + st) - (st * (j - q * B)) / Math.max(1, B - 1)); } };
};

// ---- The frame: five rows of 30 letters, or ten rows of 15 on a phone.
const W = 50, H = 80, P = 110, C = Math.cos((18 * Math.PI) / 180), HH = (H * C) / 2, POST = 76;
const grid = (tall) => { const cols = tall ? 15 : 30, rows = N / cols; return { cols, rows, xe: (cols * W) / 2, y: (r) => (r - (rows - 1) / 2) * P * C, z: (r) => ((rows - 1) / 2 - r) * P }; };

/** Everything that follows from the numbers: where each letter is, how long the ribbon is, where the slide stands. */
function scene(s, tall) {
  const G = grid(tall), other = [1 - s.rand - s.la, s.la, s.rand], win = Math.max(...other), three = [RHYME, LA, RANDOM], R = three[other.indexOf(win)], q = clamp((win - 0.5) * 2), play = s.free > 0.5;
  const read = s.p * phase(s.free, 0.5, 1), loose = phase(q, 0.45, 1);
  // one ribbon changes into another letter by letter: each turns over in place, in a wave from the first to the last
  const [lo, hi] = [0, 1, 2].sort((a, b) => other[b] - other[a]).slice(0, 2).sort(), share = other[hi] / (other[lo] + other[hi] || 1);
  const glyph = (i) => { const d = share - (0.38 + (0.24 * i) / N); return [three[d > 0 ? hi : lo].text[i], clamp(Math.abs(d) / 0.05)]; };
  const st = R.pieces.map((p, k) => {
    const upto = (v) => clamp((v - p.at) / p.len);
    if (play) return fold(p, upto(read) * loose, 0);
    const d = clamp(upto(s.m) + 2.3 * s.free);
    return d > 0 ? copy(p, d) : k === LAST ? sweep(p, s.one) : fold(p, k === LONG ? Math.max(s.long, upto(s.n)) : upto(s.n), 1);
  });
  const start = [], base = []; let len = 0, slide = 0;
  for (let i = 0; i < N;) {
    const k = R.owner[i];
    if (k < 0) { if (read >= i) slide = len + Math.min(1, read - i); start[i++] = len; len++; continue; }
    const p = R.pieces[k]; base[k] = len; if (read >= i) slide = len + lerp(clamp(read - i, 0, p.len), st[k].tag, loose); for (let j = 0; j < p.len; j++) start[i + j] = len + st[k].home(j); len += st[k].w; i += p.len;
  }
  slide -= 0.5 * (1 - phase(read, 0, 3)); // it starts on the edge of the post, before the first letter
  const at = (c) => { const r = clamp(Math.floor((c + 0.5) / G.cols), 0, G.rows - 1); return [-G.xe + (c - r * G.cols + 0.5) * W, G.y(r)]; };
  const pos = [], home = [], f = [], up = [], cover = Array(N).fill(0);
  for (let i = 0; i < N; i++) {
    const k = R.owner[i], a = at(start[i]); f[i] = k < 0 ? 0 : st[k].f(i - R.pieces[k].at); up[i] = 0; pos[i] = home[i] = a;
    if (k >= 0 && st[k].B && f[i] > 0) { const B = st[k].B, j = i - R.pieces[k].at; if (at(start[i - (j % B)])[1] < a[1] - 1) f[i] = 1 - clamp((0.5 - f[i]) * 2); } // the part of a strip that belongs on the next row goes second
    if (f[i] <= 0) continue;
    const p = R.pieces[k], j = i - p.at, b = pos[i - p.back], e = smooth(f[i]), hop = 4 * e * (1 - e), dx = Math.abs(b[0] - a[0]), B = st[k].B, u = B ? (j % B) / Math.max(1, Math.min(B, p.len - j + (j % B)) - 1) : 0;
    up[i] = Math.max(hop, up[i - p.back] * e);
    pos[i] = [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - hop * (dx > 5 ? (B ? clamp(dx * 0.46 + (tall ? 112 : 44), 0, tall ? 330 : 270) : clamp(dx * 0.2 + (tall && play ? 125 : 40), 0, tall ? 270 : 190)) * clamp(dx / 60) : 0) - hop * (B && B < 12 ? 30 * Math.sin(Math.PI * u) : 0)];
  }
  for (let i = N - 1; i >= 0; i--) if (f[i] > 0) { const t = i - R.pieces[R.owner[i]].back; cover[t] = Math.max(cover[t], f[i] >= 1 ? 1 : phase(f[i], 0.84, 0.98)); if (f[i] >= 1) cover[t] = Math.max(cover[t], cover[i]); }
  return { G, R, st, start, base, len, slide, pos, home, f, up, cover, glyph };
}
const KNOB = (H / 2 + 26) * C; // the knob stands this far above the middle of the ribbon
const slideAt = (s, tall) => { const { G, slide } = scene(s, tall), r = clamp(Math.floor(slide / G.cols - 1e-6), 0, G.rows - 1); return [-G.xe + (slide - r * G.cols) * W + 12, G.y(r) - KNOB]; };

const wide = [-850, -330, 1700, 760], high = [-478, -590, 956, 1210];
export default {
  ask: "How can a file shrink and lose nothing?",
  opening: { tint: 0, one: 0, reach: 0, long: 0, hat: 0, n: 0, m: 0, trail: 0, free: 0, p: 0, rand: 0, la: 0 },
  frame: wide, tall: high,
  title: { set: { one: 0.35 }, at: "tl", frame: [-452, -575, 1330, 831], room: [0, 0, 1, 1], tall: high, tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "A paper ribbon carries an old rhyme through a wooden frame. The rhyme is 150 letters long, counting commas and gaps.", set: {}, frame: wide, tall: high },
    { say: "More than half of it has been said before.", size: "l", at: "tc", set: { tint: 1 }, frame: [-850, -330, 1700, 640], tall: high },
    { say: "The rhyme ends the way its first line ends. Lay the last piece over the first, and every letter matches.", at: "tl", room: [0, 0, 1, 1], set: { one: 0.546 }, frame: [-330, -580, 1200, 750], tall: [-420, -520, 800, 800] },
    { say: "One of the two can go. A tag takes its place, and it needs only the room of two letters.", at: "br", room: [0, 0, 1, 1], set: { one: 1 }, frame: [-370, 25, 816, 510], tall: [-392, -190, 500, 885] },
    { say: "The tag says where to find the missing piece. Go back 120 letters along the ribbon, and copy 14.", at: "tl", room: [0, 0, 1, 1], set: { one: 1, reach: 1 }, frame: [-430, -503, 1300, 812], tall: high },
    { say: "The program that does this knows no words. It looks for letters that match, so the \"hat\" in \"what\" will do for the \"hat\" in \"that.\"", at: "tr", room: [0, 0, 1, 1], set: { one: 1, long: 0.112, hat: 1 }, frame: [-560, -500, 1010, 631], tall: [-360, -412, 640, 700] },
    { say: "All eight repeats now lie on the amber letters, and tags stand in their places. The rhyme needs the room of only 87 letters, and that is what the computer saves.", at: "bl", set: { one: 1, long: 1, n: 150 }, frame: wide, tall: high },
    { say: "To read it, start at the front.\nThe first tag says go back 5 letters and copy 11.", at: "tl", room: [0, 0, 1, 1], set: { one: 1, long: 1, n: 150, tint: 1, m: 22.75, trail: 1 }, frame: [-400, -545, 1230, 769], tall: [-420, -490, 740, 640] },
    { say: "Only 5 letters are there to copy. The copy runs on into itself, and one sea becomes three.", at: "tl", room: [0, 0, 1, 1], set: { one: 1, long: 1, n: 150, tint: 1, m: 26.5, trail: 1 }, frame: [-150, -505, 960, 600], tall: [-290, -480, 720, 600] },
    { say: "The last letters drop into place, and nothing is missing. Every piece that was cut had been said before, and its tag points to letters already written.", set: { one: 1, long: 1, n: 150, tint: 1, m: 144 }, frame: wide, tall: high },
  ],
  play: { say: "Drag the copper slide to the end of the rhyme. Then find the ribbon that will not shrink.", set: { free: 1, p: 34.7, tint: 0 }, frame: wide, tall: [high[0], high[1] - 24, high[2], high[3] + 110] },
  handles: [{
    key: "p", min: 0, max: N, keeps: true, label: "How far the ribbon has been read, in letters", from: 11, at: (s, { tall }) => slideAt(s, tall),
    value: (s, { tall }) => `Read up to letter ${Math.round(s.p)} of 150. The ribbon takes the room of ${Math.round(scene(s, tall).len)} letters.`,
    drag: (at, s, { tall }) => { const G = grid(tall), r = clamp(Math.round((at[1] + KNOB) / (P * C) + (G.rows - 1) / 2), 0, G.rows - 1), want = r * G.cols + clamp((at[0] - 12 + G.xe) / W, 0, G.cols); let lo = 0, hi = N; for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (scene({ ...s, p: mid }, tall).slide < want) lo = mid; else hi = mid; } return (lo + hi) / 2; },
  }],
  choices: true, buttons: [
    { name: "rhyme", label: "The rhyme", from: 11, lasts: 2, set: { rand: 0, la: 0, p: N }, says: "The rhyme takes the room of 87 letters." },
    { name: "song", label: "La la la", from: 11, lasts: 2, set: { rand: 0, la: 1, p: N }, says: "Fifty times la takes the room of 5 letters: l, a, a gap and one tag." },
    { name: "any", label: "Random letters", from: 11, lasts: 2, set: { rand: 1, la: 0, p: N }, says: "Random letters still take the room of 150. No tag was made." },
  ],
  draw(g, s, { look, tall }) {
    const S = scene(s, tall), { G, R, st, f, pos, up } = S, { xe, cols, rows } = G, w = space(g, { yaw: 0, pitch: 18 }), foot = -(rows * P) / 2 - 78, top = (rows * P) / 2 + 26, play = s.free > 0.5;
    const X = (c) => -xe + c * W, amber = look.amber, tintOf = (i) => (R.owner[i] < 0 ? 0 : clamp(s.tint * 1.5 - (0.5 * i) / N));
    // ---- shadows on the page
    const half = xe + POST + 45, b0 = w.p([0, -60, foot])[1], b1 = w.p([0, -60, foot - 62])[1];
    g.shadow([16, b1 + 6], half * 0.99, 20, 0.4); g.rect(14 - half, b0, 2 * half, b1 - b0 + 13, { fill: look.shadow, alpha: 0.2 });
    for (const x of [-xe - POST, xe]) g.poly([[x + 12, w.p([0, 0, top])[1] + 14], [x + POST + 12, w.p([0, 0, top])[1] + 14], [x + POST + 12, w.p([0, 0, foot])[1]], [x + 12, w.p([0, 0, foot])[1]]], { fill: look.shadow, alpha: 0.18 });
    // ---- what lies on each row
    const row = range(rows, () => ({ cells: [], tags: [], tail: [] }));
    const put = (kind, c, wide, o) => { const r = Math.floor(c / cols + 1e-9), k = c - r * cols; row[r]?.[kind].push({ c: k, w: wide, ...o }); if (k + wide > cols + 1e-6) row[r + 1]?.[kind].push({ c: k - cols, w: wide, ...o }); };
    for (let i = 0; i < N; i++) if (f[i] <= 0) { const k = R.owner[i], hot = k < 0 ? 0 : st[k].T == null && (play || k !== LAST) ? phase(st[k].c, 0, 0.05) : 0; put("cells", S.start[i], 1, { i, on: Math.max(S.cover[i], tintOf(i), hot, R === RHYME && i > 39 && i < 43 ? s.hat : 0) }); }
    st.forEach((t, k) => { if (t.tag > 0.002) { put("tags", S.base[k] + t.tagAt, t.tag, { k }); } });
    { const r = clamp(Math.ceil(S.len / cols - 1e-6) - 1, 0, rows - 1), k = S.len - r * cols; row[r].tail.push({ c: k, w: 0.8 }); if (k + 0.8 > cols) row[r + 1]?.tail.push({ c: k - cols, w: 0.8 }); }
    row.forEach(({ cells, tags, tail }, r) => {
      const y = G.y(r), y0 = y - HH, y1 = y + HH, runs = [];
      for (const c of [...cells, ...tags].sort((a, b) => a.c - b.c)) { const e = runs.at(-1); if (e && c.c - e[1] < 0.02) e[1] = Math.max(e[1], c.c + c.w); else runs.push([c.c, c.c + c.w]); }
      for (const e of runs) { if (e[0] < 0.02) e[0] -= 0.6; if (e[1] > cols - 0.02) e[1] += 0.6; }
      g.with({ clip: [[-xe - 60, y0 - 40], [xe + 60, y0 - 40], [xe + 60, y1 + 40], [-xe - 60, y1 + 40]] }, () => {
        for (const [a, b] of runs) g.rect(X(a) + 9, y0 + 15, (b - a) * W, 2 * HH, { fill: look.shadow, alpha: 0.2 });
        g.line([[-xe - 40, y + 14], [xe + 40, y + 14]], { stroke: look.shadow, thick: 9, alpha: 0.16 });
        g.line([[-xe - 40, y], [xe + 40, y]], { stroke: look.edge, thick: 11 }).line([[-xe - 40, y], [xe + 40, y]], { stroke: look.copper, thick: 8.6 }).line([[-xe - 40, y - 2], [xe + 40, y - 2]], { stroke: shade(look.copper, 0.5), thick: 2, alpha: 0.9 });
        const paper = (c) => g.linear([0, y0], [0, y1], [[0, shade(c, 0.35)], [0.12, c], [0.75, c], [1, shade(c, -0.1)]]);
        for (const t of tail) g.poly([[X(t.c) - 1, y0], [X(t.c + t.w), y0], [X(t.c + t.w) - 20, y], [X(t.c + t.w), y1], [X(t.c) - 1, y1]], { fill: paper(look.cream), stroke: look.edge, width: 1.2 });
        for (const [a, b] of runs) g.rect(X(a), y0, (b - a) * W, 2 * HH, { fill: paper(look.cream) });
        for (const c of cells) if (c.on > 0.003) g.rect(X(c.c) - 0.4, y0, c.w * W + 0.8, 2 * HH, { fill: paper(amber), alpha: c.on });
        for (const c of cells) {
          if (c.c > 0.02) g.line([[X(c.c), y1], [X(c.c), y1 - 9]], { stroke: look.edge, width: 0.9, alpha: 0.5 });
          const [char, turn] = S.glyph(c.i); g.with({ at: [X(c.c + 0.5), y], scale: [1, C * Math.max(turn, 0.01)] }, () => g.type(char, [0, 0], 68, { fill: look.ink }));
        }
        for (const [a, b] of runs) g.rect(X(a), y0, (b - a) * W, 2 * HH, { stroke: look.edge, width: 1.3 });
        for (const t of tail) if (runs.some((e) => Math.abs(e[1] - t.c) < 0.02)) { const m = Math.max(2, 2 * g.px), i = 0.62 * g.px; g.rect(X(t.c) - m, y0 + i, 2 * m, 2 * HH - 2 * i, { fill: paper(look.cream) }); }
        // the ribbon goes into the posts
        for (const d of [-1, 1]) for (const [a, b] of runs) { const u = Math.max(X(a), d < 0 ? -xe : xe - 34), v = Math.min(X(b), d < 0 ? 34 - xe : xe); if (v > u) g.rect(u, y0, v - u, 2 * HH, { fill: g.linear([d * xe, 0], [d * (xe - 34), 0], [[0, see(look.shadow, 0.5)], [1, see(look.shadow, 0)]]) }); }
      });
    });
    // ---- the way back, measured along the ribbon
    const way = (from, to, k) => {
      if (k <= 0.002) return;
      const low = 17, D = from - to, go = k * (D + 1), end = Math.max(to, from - go), rise = clamp(go - D), o = { stroke: look.signal, thick: 6.5, cap: "round", join: "round" }, r0 = Math.floor(end / cols), r1 = Math.floor(from / cols);
      const x = (c, r) => X(c - r * cols + 0.5), yy = (r) => G.y(r) + HH + low;
      g.with({ clip: [[-xe - 50, -2000], [xe + 50, -2000], [xe + 50, 2000], [-xe - 50, 2000]] }, () => {
        for (let r = r1; r >= r0; r--) { const a = r === r1 ? x(from, r) : xe + 60, b = r === r0 ? x(end, r) : -xe - 60, line = [[a, yy(r)], [b, yy(r)]]; if (r === r1) line.unshift([a, yy(r) - low]); g.line(line, o); }
        const hx = x(end, r0), hy = yy(r0), turn = Math.PI / 2 * rise; // the head turns up into the first letter to copy
        g.with({ at: [hx, hy - rise * 4.75], rot: turn }, () => g.poly([[-13, 0], [8, -12], [8, 12]], { fill: look.signal }));
      });
    };
    if (R === RHYME) { way(S.base[LAST], S.start[16], s.reach); way(S.base[LONG], S.start[40], s.hat); }
    if (s.trail > 0.002 && R === RHYME && st[0].T != null) { const T = st[0].T, q = phase(T, 0.95, 1.2) + phase(T, 1.95, 2.2); way(S.base[0] + 5 * q, S.base[0] + 5 * q - 5, s.trail); }
    // ---- letters in the air. One that is leaving comes out from behind its tag.
    const air = [], low = []; for (let i = 0; i < N; i++) if (f[i] > 0 && f[i] < 1) {
      const k = R.owner[i], lean = st[k].leaves ? 0.5 : 0.85, near = [i - 1, i + 1].filter((n) => R.owner[n] === k && Math.hypot(pos[n][0] - pos[i][0], pos[n][1] - pos[i][1]) < 190), a = pos[near[0] ?? i], b = pos[near.at(-1) === near[0] ? i : near.at(-1)], dx = b[0] - a[0], tilt = near.length && Math.abs(dx) > 6 ? clamp(Math.atan((b[1] - a[1]) / dx), -lean, lean) : 0, h = S.home[i];
      (st[k].leaves && h[1] - pos[i][1] < 88 && Math.abs(h[0] - pos[i][0]) < 230 ? low : air).push({ i, p: pos[i], h: up[i], rot: tilt * smooth(up[i] * 1.5), on: Math.max(tintOf(i), phase(f[i], 0, 0.12), play || k !== LAST ? 1 : 0) });
    }
    const fly = (cards) => {
      if (cards.length) g.poly(cards.map((c) => [[-W / 2, -HH], [W / 2, -HH], [W / 2, HH], [-W / 2, HH]].map(([x, y]) => [c.p[0] + 9 + 24 * c.h + x * Math.cos(c.rot) - y * Math.sin(c.rot), c.p[1] + 14 + 36 * c.h + x * Math.sin(c.rot) + y * Math.cos(c.rot)])), { fill: look.shadow, alpha: 0.26 });
      for (const c of cards) g.with({ at: c.p, rot: c.rot, scale: 1 + 0.1 * c.h }, () => { const col = mix(look.cream, amber, c.on); g.rect(-W / 2, -HH, W, 2 * HH, { fill: g.linear([-20, -HH], [20, HH], [[0, shade(col, 0.42)], [0.45, col], [1, shade(col, -0.12)]]), stroke: look.edge, width: 1.3 }).with({ scale: [1, C] }, () => g.type(R.text[c.i], [0, 0], 68, { fill: look.ink })); });
    };
    fly(low);
    g.with({ clip: [[-xe - 60, -2000], [xe + 60, -2000], [xe + 60, 2000], [-xe - 60, 2000]] }, () => row.forEach(({ tags }, r) => { for (const t of tags) label(g, look, X(t.c), G.y(r), t.w, R.pieces[t.k]); }));
    // ---- the copper slide
    const near = space(g, { yaw: 0, pitch: 18 }); // at the very start and the very end it stands in front of the post
    if (s.free > 0.5) for (const d of [0, 1]) {
      const r = clamp(Math.floor(S.slide / cols - 1e-6), 0, rows - 1) + d;
      const x = X(S.slide - r * cols) + 12; if (r >= rows || Math.abs(x) > xe + 48) continue;
      g.rect(x - 4, G.y(r) - HH - 4, 24, 2 * HH + 24, { fill: look.shadow, alpha: 0.26 });
      ((r === 0 && x < 0) || (r === rows - 1 && x > 0) ? near : w).box({ at: [x, -4, G.z(r) - H / 2 - 13], size: [24, 34, H + 26], color: look.copper, layer: 0 }).sphere({ at: [x, -4, G.z(r) + H / 2 + 26], r: 16, color: look.copper, gloss: 0.6, layer: 0 });
    }
    // ---- posts and base
    w.box({ at: [0, 0, foot - 62], size: [2 * xe + 2 * POST + 90, 120, 62], color: look.plum, layer: 1 });
    for (const d of [-1, 1]) w.box({ at: [d * (xe + POST / 2), 0, foot], size: [POST, 64, top - foot], color: look.plum, layer: 2 }).cylinder({ at: [d * (xe + POST / 2), 0, top], r: 24, h: 9, color: look.copper, layer: 3 }).sphere({ at: [d * (xe + POST / 2), 0, top + 30], r: 25, color: look.copper, gloss: 0.7, layer: 4 });
    w.done();
    const dark = shade(look.plum, -0.5), lit = shade(look.plum, 0.32), p0 = w.p([0, -32, top])[1], p1 = w.p([0, -32, foot])[1];
    for (const d of [-1, 1]) { // the grain runs up the posts and around one knot in each
      const x = d * (xe + POST / 2), knot = (G.y(d < 0 ? 1 : rows - 2) + G.y(d < 0 ? 2 : rows - 1)) / 2;
      g.rect(x + 23, p0, 14.5, p1 - p0, { fill: dark, alpha: 0.32 }).line([[x - 35.5, p0 + 2], [x - 35.5, p1 - 2]], { stroke: lit, thick: 2.6, alpha: 0.8 });
      for (const u of [-26, -17, -8, 8, 17, 26]) g.line(range(57, (i) => { const y = lerp(p0 + 2, p1 - 2, i / 56); return [x + u + 1.8 * Math.sin(y * 0.012 + u) + Math.sign(u) * Math.exp(-(((y - knot) / 26) ** 2)) * (8 - Math.abs(u) * 0.24), y]; }), { stroke: dark, thick: 1.5, alpha: 0.5 });
      g.ellipse([x, knot], 6, 12, { fill: dark, alpha: 0.6 }).ellipse([x, knot], 2.6, 6, { fill: dark, alpha: 0.7 });
    }
    g.line([[2 - half, b0 + 1.6], [half - 2, b0 + 1.6]], { stroke: lit, thick: 2.6, alpha: 0.8 });
    for (const [a, b, y] of [[-half + 3, half - 3, 11], [-half + 3, half - 3, 49], [-half + 3, -150, 24], [-half + 3, -190, 37], [170, xe - 30, 21], [140, xe - 60, 36]]) g.line(range(41, (i) => { const x = lerp(a, b, i / 40); return [x, b0 + y + 1.6 * Math.sin(x * 0.009 + y)]; }), { stroke: dark, thick: 1.5, alpha: 0.5 });
    g.type("LZ77", [xe + 66, (b0 + b1) / 2 + 1], 23, { anchor: "end", fill: shade(look.plum, 0.5), weight: 600, track: 1 }); // the maker's mark: Lempel and Ziv, 1977
    for (const d of [-1, 1]) for (let r = 0; r < rows; r++) { const [x, y] = w.p([d * (xe + POST / 2), -32, G.z(r)]); g.circle([x, y], 13, { fill: look.copper, stroke: look.edge, width: 1.2 }).arc([x, y], 9, Math.PI * 0.95, Math.PI * 1.6, { stroke: shade(look.copper, 0.55), thick: 2.6, cap: "round" }).line([[x - 7, y + 3], [x + 7, y - 3]], { stroke: shade(look.copper, -0.45), thick: 2.6 }); }
    { const [, y] = w.p([0, -60, foot - 31]); g.type(`${Math.round(S.len)} of 150`, [0, y + 2], 42, { fill: look.cream, weight: 500 }); }
    near.done(); fly(air);
  },
  notes: {
    answer: "Many files say the same things over and over. A program can keep the first copy of a piece. When the piece comes back, it writes a short tag instead: how far back to look, and how much to copy. Follow the tags and the file comes back exactly as it was. This is one kind of lossless data compression.",
    meet: [["ZIP files", "A ZIP file can do this with any kind of file, then give the most common letters and tags the shortest codes to save more room."], ["PNG pictures", "One flat color is the same few numbers again and again, so a screenshot of a mostly white page shrinks a lot and loses no dot."], ["Photos and music", "JPEG and MP3 go further. They throw away detail that most people won't notice, and that detail never comes back."], ["A ZIP of a ZIP", "Zip one large ZIP file and it usually stays about the same size, because most of its repeats are already gone."]],
    number: ["1977", "The year Jacob Ziv and Abraham Lempel published this way of pointing back. ZIP and PNG files still use it."],
    wrong: ["A compressed file has lost some quality.", "A ZIP or a PNG gives back every letter and every dot. Only some kinds, such as JPEG and MP3, throw detail away."],
    about: { name: "Data compression", wiki: "https://en.wikipedia.org/wiki/Data_compression" }, see: ["mathematics/pigeonhole-principle", "computing/prefix-tree", "devices/qr-code", "devices/digital-sound"],
  },
};

/** A red tag, unrolled from its left edge: how far to go back, and how many letters to copy. */
function label(g, look, x, y, wide, p) {
  const w = wide * W, full = TAG * W, h = HH + 7, c = look.signal;
  g.rect(x + 5, y - h + 9, w, 2 * h, { fill: look.shadow, alpha: 0.3 });
  g.with({ clip: [[x, y - h - 2], [x + w, y - h - 2], [x + w, y + h + 2], [x, y + h + 2]] }, () => {
    g.rect(x, y - h, full, 2 * h, { r: 5, fill: g.linear([x, y - h], [x + full * 0.5, y + h], [[0, shade(c, 0.22)], [0.4, c], [1, shade(c, -0.14)]]) });
    g.line([[x + 8, y], [x + full - 8, y]], { stroke: look.cream, thick: 1.2, alpha: 0.5 });
    for (const [word, n, d] of [["back", p.back, -1], ["copy", p.len, 1]]) g.type(word, [x + 6, y + d * 20 + 5], 16, { anchor: "start", fill: look.cream, weight: 600 }).type(String(n), [x + full - 5, y + d * 20 + 2], 33, { anchor: "end", fill: look.cream, weight: 600 });
    g.rect(x, y - h, full, 2 * h, { r: 5, stroke: look.edge, width: 1.4 });
  });
  const curl = clamp((TAG - wide) * 3) * clamp(wide * 4); if (curl > 0.01) g.rect(x + w - 5 * curl, y - h - 2, 10 * curl, 2 * h + 4, { r: 4 * curl, fill: g.linear([x + w - 5, 0], [x + w + 5, 0], [[0, shade(c, 0.35)], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1 });
}
