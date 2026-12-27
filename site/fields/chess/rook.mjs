// The rook: straight lines that stay shut until the board clears. One set of 32 pieces plays every scene. Pieces leave for the side of the board and come back.
import { clamp, lerp, phase, range, smooth, sub } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { FRAME, S, START, THICK, at, beside, board, controls, fen, flat, glide, pieces, square, table } from "./parts.mjs";

const RED = "h8", WALK = ["d5", "d8", "h8", "e8", "e1"]; // the red rook's own moves, all in straight lines
/** Where each piece stands later in the game, on the screens with the open column. The ones left out have been captured. */
const LATER = { e8: "g8", d8: "c7", f8: "d6", g8: "f6", a7: "a6", b7: "b5", c7: "c6", d7: "d5", f7: "f7", g7: "g7", h7: "h7", e1: "g1", d1: "b3", g1: "f4", a1: "b2", f1: "b1", a2: "a2", b2: "b4", c2: "c3", d2: "d4", f2: "f2", g2: "g2", h2: "h2" };
/** The order in which pieces are taken off by hand: pawns first, then the rest. */
const PAWNS = ["e7", "e2", "d2", "d7", "h7", "c2", "c7", "f2", "b7", "h2", "g7", "a2", "f7", "b2", "a7", "g2"], REST = ["g8", "b1", "f8", "c1", "b8", "f1", "c8", "g1", "d8", "d1", "a8", "a1", "h1", "e8", "e1"], ORDER = [...PAWNS, ...REST], ALL = ORDER.length;
const SLOT = {}; for (const row of ["12", "78"]) [...ORDER].filter((q) => row.includes(q[1])).sort((a, b) => !!LATER[a] - !!LATER[b]).forEach((q, i) => (SLOT[q] = i));
/** The same when the reader takes them off: pawns stand together. */
const PILE = {}; for (const row of ["12", "78"]) ORDER.filter((q) => row.includes(q[1])).forEach((q, i) => (PILE[q] = i));
/** Four moments of one game, seen from Black's side. From each board to the next, pawns only move forward and pieces only leave. */
const GAME = [{ q: "h8", pos: START }, { q: "f8", pos: fen("r1bq1rk1/pp3ppp/2pbpn2/3p4/3PP3/2PB1N2/PP1N1PPP/R2Q1RK1") }, { q: "e8", pos: { ...Object.fromEntries(Object.entries(LATER).map(([a, b]) => [b, START[a]])), e8: "r" } }, { q: "d3", pos: fen("8/5pk1/6p1/8/1P6/3r4/6KP/8") }];

/** The table with the board on it. o: how far along the table this board lies from the first one, in millimeters. */
const view = (s, g, env, o = [0, 0]) => { const k = env.tall ? 1 : 0; return table(g, env.look, { yaw: s.yaw + k * s.tyaw, pitch: s.pitch + k * s.tpitch, focus: [s.fx - o[0], s.fy - o[1], 0] }); };
/** Where the four boards of the game lie: up a flight of stairs, or straight up an upright page. */
const ROW = range(4, (i) => [-76 * i, -590 * i]), STACK = range(4, (i) => [122 * i, -692 * i]);
/** Each later board has a lamp of its own. They come on one after another. */
const lamplit = (i, game) => phase(game, 0.2 * i - 0.12, 0.2 * i + 0.3);
/** A piece carried from one place to another, over whatever stands between. */
const carry = (a, b, t, lift) => { const u = smooth(t); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u) + lift * Math.sin(Math.PI * u)]; };
/** How far a piece has been carried off, 0 to 1. */
const off = (q, gone) => { const i = ORDER.indexOf(q), rest = i >= PAWNS.length, n = rest ? REST.length : PAWNS.length, t = clamp((gone - (rest ? PAWNS.length : 0)) / n); return clamp((t * (n + 3) - (rest ? i - PAWNS.length : i)) / 4); };
/** Every square with something on it, and how much it still blocks. */
function standing(s, later = s.later > 0.5) { const out = {}; for (const q of ORDER) { const now = later ? LATER[q] : q, open = later ? 0 : off(q, s.gone); if (now && open < 1) out[now] = open; } return out; }
/** The empty square nearest the reader's hand. */
const seat = (s) => { const full = standing(s, false); let best = RED, d = 1e9; for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) { const q = square(f, r), e = Math.hypot(f - s.kf, r - s.kr); if (e < d && !((full[q] ?? 1) < 0.5)) { d = e; best = q; } } return best; };
/** How many squares a rook on q controls among the pieces that still stand. */
const reachOf = (q, full) => controls({ ...Object.fromEntries(Object.entries(full).filter(([, open]) => open < 0.5).map(([k]) => [k, "p"])), [q]: "r" }, q).length;
const walk = (s) => { const i = Math.min(WALK.length - 2, Math.floor(s.go)); return glide(WALK[i], WALK[i + 1], s.go - i); };
/** Where the red rook is. On the way to the reader's hand it is carried there straight, over the others. */
const where = (s) => (s.hand > 0 ? carry(walk(s), at(seat(s)), s.hand, 90) : walk(s));
/** The squares a rook at [x, y] controls. Its row and its column follow it, and a piece in the way shuts the line behind it. */
function lines(p, full) {
  const tiles = {}, near = (v) => new Set([Math.floor(v), Math.ceil(v)]), f = Math.round((p[0] / S + 3.5) * 1e6) / 1e6, r = Math.round((p[1] / S + 3.5) * 1e6) / 1e6;
  const run = (from, k, v, name) => { for (let c = k > 0 ? Math.floor(from) + 1 : Math.ceil(from) - 1; c >= 0 && c < 8 && v > 0.01; c += k) { const q = name(c), apart = clamp(Math.abs(c - from)); tiles[q] = Math.max(tiles[q] ?? 0, v * apart); v *= lerp(1, full[q] ?? 1, apart); } }; // passing over a piece, its line closes behind it by degrees
  for (const k of [1, -1]) { for (const c of near(f)) run(r, k, 1 - Math.abs(f - c), (d) => square(c, d)); for (const d of near(r)) run(f, k, 1 - Math.abs(r - d), (c) => square(c, d)); }
  return tiles;
}
/** Two sets of tiles, part of the way from the one to the other. */
const between = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((q) => [q, lerp(a[q] ?? 0, b[q] ?? 0, t)])));
/** A number lying on the table, turned to the reader. a and b: to the right and toward you from the middle of the board. */
function numeral(w, look, n, a, b, size, k) {
  const y = (w.yaw * Math.PI) / 180, u = [Math.cos(y), -Math.sin(y), 0], v = [-Math.sin(y), -Math.cos(y), 0];
  w.decal([u[0] * a + v[0] * b, u[1] * a + v[1] * b, -THICK], u, v, (g) => g.with({ scale: [1, Math.min(1.7, 1 / Math.sin((w.pitch * Math.PI) / 180))] }, () => g.type(String(n), [0, 0], size, { fill: look.brass, alpha: k })), { layer: -4 });
}
/** The light a lamp throws on the table around a board. */
const glow = (w, look, k) => w.decal([0, 0, -THICK], [1, 0, 0], [0, -1, 0], (g) => g.circle([0, 0], 620, { fill: g.radial([0, 0], 620, range(9, (i) => [i / 8, alpha(mix(look.ground, look.walnut, 0.42), k * 0.7 * smooth(1 - i / 8))])) }), { layer: -6 });
const touch = (p, w) => { const o = w.p([0, 0, 0]), a = sub(w.p([1, 0, 0]), o), b = sub(w.p([0, 1, 0]), o), q = sub(p, o), D = a[0] * b[1] - a[1] * b[0]; return [(q[0] * b[1] - q[1] * b[0]) / D / S + 3.5, (a[0] * q[1] - a[1] * q[0]) / D / S + 3.5]; };
const E = at("e4")[0], mid = { fx: 0, fy: 0 }, UP = [0, 0.055, 1, 0.83]; // UP: on a phone, everything above the words

/** A phone on its side is short. There the drawing shrinks toward the corner (ax, ay), away from the words. */
const aside = (s, env) => { if (!s.side || env.tall || env.thumb || env.h >= 480) return; const [x, y, X, Y] = env.view; env.ctx.translate((x + (X - x) * s.ax) * s.side, (y + (Y - y) * s.ay) * s.side); env.ctx.scale(1 - s.side, 1 - s.side); };
export default {
  ask: "Why does a rook get stronger as the board empties?",
  opening: { yaw: -180, pitch: 27, tyaw: 0, tpitch: 0, fx: E, fy: 0, go: 3, later: 1, gone: 0, lane: 1, lamp: 900, count: 0, size: 130, ca: 0, cb: 345, low: 345, ta: 0, game: 0, kf: 4, kr: 4, hand: 0, side: 0, ax: 1, ay: 1 },
  frame: [-330, -230, 660, 430], tall: [-220, -260, 440, 500],
  title: { at: "tl", set: { side: 0.12, yaw: -205, pitch: 24, fx: E, fy: 60 }, frame: [-205, -146, 380, 238], tall: [-142, -262, 250, 392], room: [0.18, 0.056, 1.18, 1.036], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "A rook controls its whole row and its whole column. On an empty board that makes 14 squares.", at: "bl", set: { ...mid, go: 0, later: 0, gone: ALL, lane: 0, yaw: -156, pitch: 33, count: 1, ca: -316, cb: -330, low: 402, tpitch: 24 }, frame: [-372, -244, 744, 456], tall: [-229, -322, 458, 768], tallRoom: UP },
    { say: "Put it in a corner and it still controls 14.", at: "br", set: { ...mid, go: 2, later: 0, gone: ALL, lane: 0, yaw: -139, pitch: 31, count: 1, ca: -316, cb: -333, low: 500, tpitch: 28 }, frame: [-372, -236, 744, 452], tall: [-318, -370, 636, 960], tallRoom: UP },
    { say: "But every game starts like this. Its own knight and pawn leave the rook no move.", at: "br", size: "l", room: [0, 0, 0.95, 0.88], set: { go: 2, later: 0, gone: 0, lane: 0, yaw: -162, pitch: 30, fx: 180, fy: 190, lamp: 210, tpitch: 10 }, frame: [-120, -120, 240, 190], tall: [-88, -192, 180, 300], tallRoom: UP },
    { say: "Follow one rook through a game. It starts with two squares, both under its own pieces, and climbs to 14 as pieces leave.", at: "tl", set: { side: 0.13, fx: -66, fy: -390, go: 2, later: 0, gone: 0, lane: 0, yaw: -210, pitch: 27, tyaw: 20, tpitch: 6, game: 1, count: 1, size: 160, ca: 380, cb: 226, ta: 408, low: 60 }, frame: [-625, -640, 1960, 990], room: [0.015, 0.08, 0.98, 0.985], tall: [-460, -1160, 960, 1560], tallRoom: [0, 0.25, 1, 0.985] },
    { say: "Once the pawns are gone from a column, the rook can see from one end of the board to the other. Players call that an open file.", at: "r", set: { yaw: -382, pitch: 30, tpitch: 14, fy: 0 }, room: [-0.022, 0.02, 0.658, 1], frame: [-200, -190, 400, 330], tall: [-150, -240, 296, 480], tallRoom: UP },
    { say: "A rook is only as strong as its lines are long. With the pieces in its way gone, one move crosses the whole board to White's king, boxed in by its own pawns. Checkmate.", at: "bl", room: [0, 0, 1, 0.92], set: { go: 4, lane: 0, yaw: -386, pitch: 27, fx: 110, fy: -190, lamp: 260, tpitch: 9 }, frame: [-152, -122, 320, 238], tall: [-106, -196, 220, 340], tallRoom: [0, 0.055, 1, 0.79] },
  ],
  play: { say: "Take off the pawns, and the rook controls 14 squares from every empty square except one. Find it.", at: "r", set: { ...mid, later: 0, gone: 0, lane: 0, yaw: -374, pitch: 54, hand: 1, count: 1, size: 170, ca: 488, cb: -290, low: 434, tpitch: 8, lamp: 900 }, frame: [-402, -312, 804, 600], tall: [-280, -314, 560, 764] },
  handles: [{ keys: ["kf", "kr"], ranges: [[0, 7], [0, 7]], step: 1, label: ["Rook's column", "Rook's row"], from: 7, keeps: true, value: (s) => { const q = seat(s), n = reachOf(q, standing(s)); return `Rook on ${q}, controlling ${n} squares`; }, at: (s, env) => { const p = where({ ...s, hand: 1 }); return view(s, null, env).p([p[0], p[1], 30]); }, drag: (p, s, env) => { const w = view(s, null, env), up = w.p([0, 0, 30])[1] - w.p([0, 0, 0])[1], [kf, kr] = touch([p[0], p[1] - up], w); return { kf: clamp(Math.round(kf), 0, 7), kr: clamp(Math.round(kr), 0, 7) }; } }],
  buttons: [{ name: "pawns", label: "Take off the pawns", set: { gone: PAWNS.length }, from: 7 }, { name: "rest", label: "Clear the board", set: { gone: ALL }, from: 7 }, { name: "back", label: "Set it up again", set: { gone: 0 }, from: 7 }],
  thumb: 0, strip: [2, 3, 4, 6],
  draw(g, s, env) {
    aside(s, env);
    const { look } = env, w = view(s, g, env), p = where(s), full = standing(s), tiles = between(lines(s.hand > 0.5 ? at(seat(s)) : walk(s), standing(s, false)), lines(s.hand > 0.5 ? at(seat(s)) : walk(s), standing(s, true)), phase(s.later, 0.25, 0.75)), count = reachOf(s.hand > 0.5 ? seat(s) : square(Math.round(walk(s)[0] / S + 3.5), Math.round(walk(s)[1] / S + 3.5)), full);
    // the later boards, farthest first
    const low = env.tall ? s.low : s.cb, across = env.tall ? s.ta : s.ca, sum = (v, n, left, k) => {
      const seen = s.game ? phase(s.game, 0.7, 1) : env.tall ? phase(s.count, 0.74, 1) : smooth((Math.abs(s.ca) - 240) / 70); // it fades out while it would pass under a board
      numeral(v, look, n, across, low, s.size * (env.tall && !s.game ? 1.35 : 1), k * seen);
      if (s.game > 0.5) { const c = v.p([0, 0, 0]); g.label(`${left} pieces`, [c[0] + across, c[1] + low * Math.sin((v.pitch * Math.PI) / 180) + s.size * 0.62], { color: look.soft, alpha: k * (2 * s.game - 1), ...(!env.tall && env.h < 480 && { size: 15 }) }); }
    };
    if (s.game > 0.01) for (const pass of [0, 1]) for (let i = 3; i; i--) {
      const k = lamplit(i, s.game); if (k < 0.02) continue;
      const m = GAME[i], v = view(s, g, env, (env.tall ? STACK : ROW)[i]), n = controls(m.pos, m.q);
      if (!pass) { glow(v, look, k); v.done(); continue; }
      board(v, look, { tiles: n, names: 0, lamp: [0, 0, 1, 1 - k] }); pieces(v, look, { ...m.pos, [m.q]: "r*" }); sum(v, n.length, Object.keys(m.pos).length, k); v.done();
    }
    if (s.hand) for (const q in tiles) tiles[q] *= Math.abs(2 * s.hand - 1); // in the air it controls nothing
    // the light: a pool, or a lane along the e-file
    const pool = s.lamp < 800, lane = (x) => s.lane * smooth((Math.abs(x - E) - 36) / 150);
    board(w, look, { tiles, names: clamp(3 * Math.cos((w.yaw * Math.PI) / 180)), lamp: pool ? [s.fx, s.fy, s.lamp, 1] : [4 * S, 0, 1000, 0] });
    const under = w.night, edge = 4 * S + FRAME, far = smooth((640 - s.lamp) / 300); // what stands beside the board drops into the dark first
    w.night = (x, y) => (Math.abs(x) > edge ? Math.max(s.lane, far) : 1 - (1 - under(x, y)) * (1 - lane(x)));
    if (s.lane > 0.01) {
      flat(w, (g) => g.rect(-edge - 1, -edge - 1, 2 * edge + 2, 2 * edge + 2, { fill: g.linear([-edge, 0], [edge, 0], range(25, (i) => [i / 24, alpha(look.ground, lane(lerp(-edge, edge, i / 24)))])) }), { layer: -0.8, z: 0.2 });
    }
    const list = ORDER.map((q) => { const side = q[1] < "3" ? "white" : "black", g = off(q, s.gone), here = carry(at(q), beside(PILE[q], side), g, 90), next = LATER[q] ? at(LATER[q]) : beside(SLOT[q], side); return { p: START[q], at: s.later > 0 ? carry(here, next, s.later, 60) : here }; });
    pieces(w, look, [...list, { p: "r*", at: p }]);
    if (s.hand > 0.5 && !env.tall && env.h >= 480) { const y = w.p([0, 0, 0]); g.label("squares it controls", [y[0] + s.ca, y[1] + s.cb * Math.sin((s.pitch * Math.PI) / 180) + s.size * 0.62], { color: look.soft, alpha: 2 * s.hand - 1 }); }
    if (s.count > 0.02) sum(w, count, 1 + ORDER.filter((q) => off(q, s.gone) < 0.5).length, s.count);
    w.done();
  },
  notes: {
    answer: "A rook moves in straight lines, and any piece in the way stops it. At the start it is boxed in and has no move. Every pawn or piece that leaves can open a row or a column. On an empty board a rook controls 14 squares from anywhere, even a corner.",
    meet: [
      ["Doubled rooks", "Two rooks on one column guard each other. Players race to put both on the first column that opens."],
      ["The seventh row", "A rook on the other side's second row attacks the unmoved pawns from the side. Pawns only guard the slanting squares ahead of them, so side by side they can't help each other."],
      ["Castling", "One move brings the king to safety and carries a rook from the corner toward the middle columns, where lines open first."],
    ],
    number: ["14", "The squares a rook controls on an empty board: seven along its row and seven along its column, wherever it stands. Every other kind of piece loses squares at the edge."],
    wrong: ["Rooks should be the first pieces out.", "Early on they run into their own pawns, and smaller pieces can chase them. Most players bring out knights and bishops first and wait for a column to open."],
    about: { name: "Rook (chess)", wiki: "https://en.wikipedia.org/wiki/Rook_(chess)" }, see: ["chess/queen", "chess/checkmate", "chess/bishop"],
  },
};
