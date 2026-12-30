// A strip of paper, cream on one side and pink on the other, bent into a ring. half says how many half turns one end gets before the ends are joined.
// Everything on the paper (the point, its line, the pin, the brass edge, the cut) is placed by the same function that places the paper.
import { space, unit3 } from "../../engine/solid.mjs";
import { TAU, add, clamp, dist, lerp, perp, phase, range, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ON, R, ball, facing, surface, trail3 } from "./parts.mjs";
import { castShadow, screen, skinLine } from "./_cast.mjs";

const BIG = 150, LONG = TAU * BIG, WIDE = 104, N = 160, HOME = 0.03, PIN = -29; // HOME: how far along the strip the pin goes through it. PIN: how far below the middle line
// a phone is taller than it is wide, so there the paper is seen from higher up (lift) and turned (turn) to fill more of the page
const view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw + (env.tall ? s.turn : 0), pitch: s.pitch + (env.tall ? s.lift : 0) });
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], up = (a, n, k) => a.map((x, i) => x + n[i] * k);

/** The paper: at(u, k) is a place u of the way along it and k away from its middle line, and side(u) points straight out of its cream face. */
function paper(s) {
  const head = (u) => -TAU * s.curl * (u - 0.5) + s.wave * Math.sin(TAU * 1.5 * (u - 0.5)), P = [[0, 0]], h = LONG / N;
  for (let i = 0; i < N; i++) { const a = head((i + 0.5) / N), p = P[i]; P.push([p[0] + h * Math.cos(a), p[1] + h * Math.sin(a)]); }
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], high = 5 + WIDE / 2 + phase(s.open, 0, 1) * s.gap;
  const mid = (u) => { const x = clamp(u) * N, i = Math.min(N - 1, Math.floor(x)); return [lerp(P[i][0], P[i + 1][0], x - i) - c[0], lerp(P[i][1], P[i + 1][1], x - i) - c[1]]; };
  const across = (u) => { const a = head(u), b = Math.PI * (0.5 + s.half * u); return [-Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)]; };
  const at = (u, k) => { const m = mid(u), d = across(u); return [m[0] + d[0] * k, m[1] + d[1] * k, high + d[2] * k]; };
  const side = (u) => { const a = head(u); return cross(across(u), [Math.cos(a), Math.sin(a), 0]); };
  return { at, side };
}
/** How far each half has moved away from the cut at the place u. The gap opens opposite the seam first and runs both ways to it. */
const apart = (s, u) => s.gap * phase(s.open, 0.42 * (1 - Math.sin(Math.PI * u)), 0.58 + 0.42 * (1 - Math.sin(Math.PI * u)));
/** A walk of q laps from the seam: where it is along the paper, and which face it is on (1 is the cream one). With a half turn, every lap changes the face. */
const lap = (q, half) => [q - Math.floor(q), half > 0.5 && Math.floor(q) % 2 ? -1 : 1];
const on = (p, q, half, k) => { const [u, face] = lap(q, half); return up(p.at(u, 0), p.side(u), k * face); };
// one thing at a time: the red line leaves before the brass wire comes, the wire leaves before the paper is cut, and the cut goes all the way around before the halves come apart
const stage = (s) => { const calm = (1 - phase(s.edge, 0, 1)) * (1 - phase(s.cut, 0, 0.35)); return { ...s, trail: s.trail * calm, dot: s.dot * calm, pin: s.pin * (1 - phase(s.edge, 0, 1)) * (1 - phase(s.cut, 0, 0.62)), wire: 2 * phase(s.edge, 1, 2), slit: phase(s.cut, 0.34, 0.66), open: clamp((s.cut - 0.66) / 0.34) }; };

export default {
  ask: "How can a strip of paper have only one side?",
  opening: { yaw: 38, pitch: 26, turn: 0, lift: 16, curl: 0, wave: 1.35, half: 0, walk: 0.5, trail: 0, dot: 0, pin: 0, ghost: 0, edge: 0, cut: 0, gap: 58, night: 0 },
  frame: [-330, -205, 700, 330], tall: [-180, -310, 292, 423],
  title: { set: { curl: 1, wave: 0, half: 1, walk: 1.1, trail: 1.1, dot: 1, yaw: 222, pitch: 36, lift: 17 }, frame: [-225, -205, 450, 350], tall: [-156, -322, 322, 420], room: [0.3, 0.07, 1, 0.8] },
  beats: [
    { say: "A strip of paper has two sides. This one is cream on one side and pink on the other.", at: "bl", set: { turn: 28, lift: 22 } },
    { say: "Join the ends and you have a band. A point can walk around the cream side forever and never meet the pink.", at: "r", set: { curl: 1, wave: 0, walk: 0.87, trail: 1, dot: 1, yaw: 20, pitch: 30, lift: 20 }, frame: [-190, -190, 440, 320], tall: [-143, -299, 287, 416] },
    { say: "Now open it, and give one end half a turn.", at: "tl", set: { curl: 0.84, wave: 0, half: 0.86, yaw: 8, pitch: 24, lift: 4 }, frame: [-230, -190, 460, 330], tall: [-145, -212, 304, 441] },
    { say: "Join the ends again. At the seam, cream runs straight into pink.", at: "bl", set: { curl: 1, wave: 0, half: 1, walk: 0, yaw: 8, pitch: 26, lift: 10 }, frame: [-120, -86, 240, 172], room: [0, 0.02, 1, 0.84], tall: [-82, -204, 175, 254] },
    { say: "Push a brass pin through the paper. Start beside it and walk along the cream.", at: "r", set: { curl: 1, wave: 0, half: 1, walk: 0.24, trail: 0.24, dot: 1, pin: 1, yaw: 24, pitch: 40, lift: 12 }, frame: [-210, -230, 470, 400], tall: [-182, -364, 350, 508] },
    { say: "One lap later the point is on the other side. It never crossed an edge.", size: "l", at: "tl", set: { curl: 1, wave: 0, half: 1, walk: 1, trail: 1, dot: 1, pin: 1, yaw: 212, pitch: 30, lift: 8 }, frame: [-182, -168, 270, 160], room: [0, 0.31, 1, 1.09], tall: [-149, -145, 189, 274] },
    { say: "One more lap brings it home. It has walked along all of the cream and all of the pink, because the half turn joined two sides into one.", at: "bl", set: { curl: 1, wave: 0, half: 1, walk: 2, trail: 2, dot: 1, pin: 1, yaw: 340, pitch: 36, lift: 24, night: 1 }, flood: "indigo", frame: [-215, -175, 430, 320], tall: [-169, -350, 350, 508] },
    { say: "It has one edge, too. A single brass wire runs along all of it, twice around, and meets its own start.", at: "l", set: { curl: 1, wave: 0, half: 1, walk: 2, edge: 2, yaw: 205, pitch: 34 }, frame: [-230, -200, 440, 340], tall: [-167, -354, 350, 508] },
    { say: "Cut it along the middle, all the way around. It stays in one piece, twice as long. The half turn joined front to back and edge to edge, so each half runs on into the other.", at: "bl", set: { curl: 1, wave: 0, half: 1, walk: 2, cut: 1, yaw: 20, pitch: 46, turn: 30, lift: 18 }, frame: [-230, -330, 540, 486], tall: [-240, -454, 419, 608] },
  ],
  play: { say: "Walk the point until it is back beside the head of the pin. One lap is not enough.", at: "bl", set: { curl: 1, wave: 0, half: 1, walk: 0.6, trail: 2, dot: 1, pin: 1, ghost: 1, cut: 0, edge: 0, yaw: -20, pitch: 36, turn: 0, lift: 24 }, frame: [-215, -190, 430, 330], tall: [-169, -377, 350, 508] },
  handles: [{ key: "walk", min: 0, max: 2, label: "The point, walking along the paper", from: 10, value: (s) => `${(Math.round(s.walk * 10) / 10).toFixed(1)} laps, ${s.walk >= 1.995 ? "home again" : HOME + s.walk < 1 ? "on the cream" : HOME + s.walk < 1.97 ? "on the pink" : "on the cream"}`, at: (s, env) => view(s, env).p(on(paper(stage(s)), HOME + s.walk, s.half, R)) }],
  draw(g, s0, env) {
    const s = stage(s0), { look } = env, w = view(s, env, g), p = paper(s), joined = s.curl > 0.999 && Math.abs(s.half - Math.round(s.half)) < 1e-3, night = phase(s.night, 0.36, 0.64), close = env.view[2] - env.view[0] < 330 && !env.tall;
    if (night > 0) g.flood(look.indigo, { alpha: night });
    const dark = { ...look, shadow: mix(look.shadow, shade(look.indigo, -0.5), night) };
    // before the cut the paper is one surface, and after it two halves of the width that carry on into each other
    const half = WIDE / 2, halves = s.open > 0.001, parts = halves ? [[-half, 0, -1], [0, half, 1]] : [[-half, half, 0]];
    for (const [a, b, way] of parts) {
      const f = (u, v) => p.at(u, lerp(b, a, v) + (way ? way * apart(s, u) : 0));
      castShadow(w, dark, f, { nu: 72, nv: 4, alpha: 0.3 + 0.25 * night });
      surface(w, look, f, { nu: close ? 200 : 132, nv: halves ? 7 : close ? 22 : 14, view: env.view, color: look.plaster, back: look.rose, gloss: 0.12, shut: [joined && !s.half, false] });
    }
    const f = (u, v) => p.at(u, half * (1 - 2 * v)), seen = (q) => { const [u, face] = lap(q, s.half); return facing(w, f, clamp(u, 0.002, 0.998), 0.5) === face > 0; }, hidden = screen(w, f);
    // the brass edge: along one side of the paper on the first lap, and along the other on the second
    if (s.wire > 0.003) { const n = Math.ceil(s.wire * 190), e = (i, out) => { const x = (s.wire * i) / n, k = Math.min(1, Math.floor(x + 1e-9)); return p.at(Math.min(1, x - k), (k ? -1 : 1) * (half + out)); }; skinLine(w, look, range(n + 1, (i) => e(i, 1)), () => true, { color: look.brass, thick: 6.5, nudge: 12, hidden, deep: 5, trim: (i) => e(i, -2.4) }); }
    // the cut, a dark hairline that runs all the way around the middle
    if (s.slit > 0.003 && !halves) { const n = Math.ceil(s.slit * 190); skinLine(w, look, range(n + 1, (i) => p.at((s.slit * i) / n, 0)), () => true, { color: look.edge, thick: 1.3 * g.px, nudge: 12, hidden, deep: 3 }); }
    if (s.pin > 0.003) tack(g, look, w, p, s.pin, seen(HOME));
    // the line and the point. While the paper is open, the line is cut where its ends part
    const to = HOME + s.walk, from = s.half > 0.5 ? Math.max(HOME, to - s.trail) : to - s.trail, inside = joined ? [] : range(Math.max(0, Math.ceil(to) - Math.floor(from) - 1), (i) => Math.floor(from) + 1 + i), cuts = [from, ...inside, to];
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1] + 1e-6, cuts[i] - 1e-6], n = Math.ceil((b - a) * 220), q = range(n + 1, (k) => lerp(a, b, k / n)); if (b - a < 0.004) continue;
      skinLine(w, look, q.map((x) => on(p, x, s.half, 2.6)), (k) => seen(q[k]), { thick: 5, nudge: 12, hidden, deep: 3 });
    }
    if (s.dot > 0.01) { const r = R * s.dot, c = on(p, to, s.half, r); w.paint(c, () => ball(g, look, w.p(c), { r }), seen(to) ? { nudge: -ON, layer: hidden(c) ? 0 : 2 } : { nudge: 16 }); if (s.ghost > 0.5 && !seen(to)) w.paint(c, () => g.circle(w.p(c), R, { fill: look.point, alpha: 0.22 }).circle(w.p(c), R, { stroke: look.point, thick: 1.8, dash: [4.6, 3.4] }), { layer: 2 }); } // behind the paper it shows as a faint ring
    w.done();
  },
  notes: {
    answer: "Give one end of the strip half a turn before you join it to the other. The front of the paper now runs straight into the back. A point that starts on one side comes around on the other, and after two laps it has walked on all of the paper without crossing an edge.",
    meet: [
      ["Recycling symbol", "Its three folded arrows form a band. Gary Anderson, a student, drew it for a contest in 1970 and gave the band one half turn. Many copies since have three."],
      ["Conveyor belts", "Some long belts were joined with a half turn, so both faces rubbed against the rollers and wore out evenly."],
      ["Resistors", "A Möbius resistor is two layers of foil with insulation between them, joined into a loop with a half turn. The magnetic effects of the current cancel out."],
      ["A Bach canon", "In one short canon by Bach, each tune comes back two bars later turned upside down, again and again. Each could be written around a Möbius strip of its own."],
    ],
    number: ["2", "Laps before the point is back where it began. On a plain band one lap is enough."],
    wrong: ["Cutting along the middle gives two rings.", "A plain band falls into two rings. A Möbius strip has only one edge, so the cut adds a second edge and leaves one long band, with two sides again."],
    about: { name: "Möbius strip", wiki: "https://en.wikipedia.org/wiki/M%C3%B6bius_strip" }, see: ["mathematics/torus", "mathematics/sphere"],
  },
};

/** A brass pin, pushed through the paper from its cream side. k: 0 is off the page, 1 is all the way in, with its round head on the cream side and its sharp end out on the other. */
function tack(g, look, w, p, k, cream) {
  const TIP = 36, out = 520 * (1 - k) ** 2, a = p.at(HOME, PIN), n = p.side(HOME), q = (d) => up(a, n, d), thin = (d) => 2.1 * clamp((d - out) / TIP + 1), brass = look.brass, near = { nudge: -ON - 10 }, far = { nudge: 18 };
  const e = 1e-3, along = unit3(up(p.at(HOME + e, PIN), p.at(HOME - e, PIN), -1)), wide = unit3(up(p.at(HOME, PIN + 1), p.at(HOME, PIN), -1));
  // the sharp end between two places on the pin. d counts from the paper, and is more than 0 on the cream side
  const spike = (d0, d1, how) => w.paint(q((d0 + d1) / 2), () => { const [A, B] = [w.p(q(d0)), w.p(q(d1))]; if (dist(A, B) < 1) return; const m = perp(unit(sub(B, A))); g.poly([add(A, m, thin(d0)), add(B, m, thin(d1)), add(B, m, -thin(d1)), add(A, m, -thin(d0))], { fill: g.linear(add(A, m, 2), add(A, m, -2), [[0, shade(brass, 0.45)], [1, shade(brass, -0.2)]]), stroke: look.edge, width: 1 }); }, how);
  if (out < TIP) { w.decal(a, along, wide, () => g.circle([0, 0], 3.6 * (1 - out / TIP), { fill: look.edge, alpha: 0.5 }), { nudge: -ON - 8 }); spike(0, out - TIP, cream ? far : near); }
  if (out > 0.5) spike(out, Math.max(0, out - TIP), cream ? near : far);
  w.paint(q(out + 12), () => { const l = [w.p(q(out)), w.p(q(out + 23))]; g.line(l, { stroke: look.edge, thick: 4.2 + 1.6 * g.px, cap: "butt" }).line(l, { stroke: shade(brass, 0.12), thick: 4.2, cap: "butt" }); ball(g, look, l[1], { r: 8, color: brass }); }, cream ? near : far);
}
