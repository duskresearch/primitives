import SKYLOOK from "./look.mjs";
import { TAU, clamp, deg, lerp, mod, phase, polar, rad, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { HIGH, TOP, YEAR, column, globe, table } from "./_axial-tilt.mjs";
import { sky } from "./_sky.mjs";
import { TILT, sun, sunbeam } from "./parts.mjs";

// The Sun stands at 0,0,0 on a round table and Earth goes counterclockwise around it. `go` is its place on the path in degrees: 0 is
// June 21, 90 September, 180 December, 270 March. The north end leans toward -x the whole way, so nothing but the place changes.
const SUNR = 118, bare = { look: SKYLOOK }, view = (s, g, env) => space(g ?? bare, { yaw: s.yaw, pitch: s.pitch + (env?.tall ? s.steep : 0) }); // a phone looks down from higher up
const big = (s, env) => (env.tall ? { ...s, size: s.size * s.grow } : s), path = (s, env) => s.far * (env?.tall ? s.pinch : 1);
const place = (s, env, go = s.go) => [...polar(path(s, env), rad(go)), 0], axis = (s) => [-Math.sin(rad(s.tilt)), 0, Math.cos(rad(s.tilt))];
const up = (s, at, k) => { const n = axis(s); return at.map((v, i) => v + n[i] * s.size * k); };
/** A frame w wide and h high, centered on a point in space as that view sees it, then moved by dx, dy. */
const on = (yaw, pitch, pt, w, h, dx = 0, dy = 0) => { const c = view({ yaw, pitch }).p(pt); return [c[0] - w / 2 + dx, c[1] - h / 2 + dy, w, h]; };
const FAR = 500, JUNE = [FAR, 0, 0], R = 96;
const apart = (a, b) => { const e = mod(a - b, 360); return Math.min(e, 360 - e); };
/** Every globe as [its place, the longitude that faces us, how much of its own light and shadow it has]. The last is 0 for a copy that stands exactly where Earth does.
 *  fan: eight of them, all around the year. trail: the ones Earth leaves behind on its way. run and join bring those home again.
 *  A copy shows the same side as Earth while they are close together, and the first one keeps the light as Earth leaves, so nothing jumps. */
const globes = (s) => [[s.go, 0], ...(s.fan > 0 ? range(7, (i) => [lerp(0, 45 * (i + 1) - 360, s.fan), i + 1]) : []), ...(s.trail > 0 ? range(8, (k) => [lerp(Math.min(45 * k, s.trail) - 360, lerp(0, s.go, s.join), s.run), k]) : [])].filter(([q], i, all) => all.findIndex(([v]) => apart(v, q) < 0.02) === i).map(([q, k], i, all) => [q, 20 + 45 * k * phase(apart(q, s.go), 0, 45), i ? (k || s.trail > 14 ? phase(apart(q, s.go), 0, 14) : 1) : s.trail > 0 && s.trail < 14 && all.length > 1 ? phase(s.trail, 0, 14) : 1]);

/** For somebody who can't see the drawing: the day, and how far the north end leans to or from the Sun. */
const date = (go) => { let d = Math.round(172 + (go * 365) / 360 - 1) % 365, i = 0; while (d >= YEAR[i][1]) d -= YEAR[i++][1]; return `${YEAR[i][0]} ${d + 1}`; };
const lit = (s) => { const n = Math.round(deg(Math.asin(Math.sin(rad(s.tilt)) * Math.cos(rad(s.go))))); return n ? `The north leans ${Math.abs(n)} ${Math.abs(n) === 1 ? "degree" : "degrees"} ${n > 0 ? "toward" : "away from"} the Sun` : "North and south get the same light"; };

export default {
  ask: "If Earth's tilt stays the same all year, why does the north lean toward the Sun in June and away in December?",
  live: true, still: 0,
  opening: { yaw: 20, pitch: 30, steep: 0, far: FAR, pinch: 1, grow: 1, size: R, go: -360, fan: 0, trail: 0, run: 0, join: 0, mark: 0, spin: 0, star: 0, beam: 0, june: 0, dec: 0, tilt: TILT, lamp: 1 },
  frame: on(0, 4, JUNE, 330, 300), tall: on(0, 4, JUNE, 250, 330),
  title: { set: { fan: 1, pitch: 27, pinch: 0.72, steep: 11 }, room: [0.285, 0.05, 1.065, 0.89], frame: [-630, -390, 1260, 810], tall: [-345, -420, 690, 880], tallRoom: [0, 0.085, 1, 0.72] },
  beats: [
    { say: "Earth spins around a line called its axis. Lay its path around the Sun flat on a table, and the axis leans 23.4 degrees from upright.", at: "r", set: { yaw: 0, pitch: 6, mark: 1 }, frame: on(0, 6, JUNE, 380, 420, 0, -6), tall: on(0, 6, JUNE, 290, 440, 0, -10), tallRoom: [0, 0.085, 1, 0.8] },
    { say: "A thrown Frisbee stays flat because it spins. Earth spins too, and next to nothing twists it, so it keeps its lean.", at: "bl", set: { yaw: 10, pitch: 38, spin: 1 }, frame: on(10, 38, [450, 0, 105], 200, 116, 6, 4), tall: on(10, 38, [460, 0, 100], 128, 190) },
    { say: "It takes the lean along on its trip around the Sun.", at: "bl", set: { trail: 180, go: -180, yaw: 14, pitch: 28, pinch: 0.72, steep: 12 }, room: [0.03, 0.04, 1, 0.93], frame: [-630, -400, 1260, 860], tall: [-345, -420, 690, 880], tallRoom: [0, 0.085, 1, 0.84] },
    { say: "All year, the north end points at one spot, close to the North Star.", size: "l", at: "r", room: [-0.028, 0.04, 0.652, 1], set: { trail: 360, go: 0, star: 1, yaw: 20, pitch: 27, pinch: 0.72, steep: 20 }, frame: [-640, -780, 1240, 1240], tall: [-420, -900, 840, 1360], tallRoom: [0, 0.085, 1, 0.84] },
    { say: "In June, that spot is on the Sun's side of us. The north leans into the light.", at: "r", set: { trail: 360, run: 1, go: 0, yaw: 0, pitch: 7, far: 380, beam: 1, star: 0.5, june: 1 }, frame: [30, -236, 520, 506], tall: [150, -370, 350, 610], tallRoom: [0, 0.085, 1, 0.82] },
    { say: "By December Earth is on the other side of the Sun. The lean is the same, but now the north leans away from the light.", at: "bl", set: { trail: 360, run: 1, go: 180, yaw: 0, pitch: 7, far: 440, pinch: 0.54, grow: 1.3, beam: 1, star: 1, steep: 12, june: 1, dec: 1 }, frame: [-590, -290, 1180, 566], tall: [-430, -830, 824, 1255], tallRoom: [0, 0.085, 1, 0.82] },
  ],
  play: { say: "Push Earth to the place where the north gets the least light. Then stand its axis upright by the red end, and try again.", at: "l", set: { trail: 360, run: 1, join: 1, beam: 0, star: 0, june: 0, dec: 0, go: 318, yaw: 18, pitch: 28, far: 370, size: 122, pinch: 0.84, grow: 1.2, steep: 18, lamp: 1.2 }, room: [0.335, 0.05, 0.965, 0.97], frame: [-524, -390, 1048, 860], tall: [-496, -455, 992, 1010], tallRoom: [0, 0.085, 1, 0.82] },
  handles: [
    { key: "go", min: 0, max: 360, label: "Earth's place on its path, in degrees", value: (s) => `${date(s.go)}. ${lit(s)}`, from: 7, at: (s, env) => view(s, null, env).p(place(s, env)), drag: (p, s, env) => { const f = Math.sin(rad(s.pitch + (env.tall ? s.steep : 0))), y = rad(s.yaw), a = p[0], b = -p[1] / f; return mod(deg(Math.atan2(b * Math.cos(y) - a * Math.sin(y), a * Math.cos(y) + b * Math.sin(y))), 360); } },
    { key: "tilt", min: 0, max: 90, label: "Lean of the axis, in degrees", value: (s) => `The axis leans ${Math.round(s.tilt)} degrees from upright. ${lit(s)}`, from: 7, at: (s, env) => view(s, null, env).p(up(big(s, env), place(s, env), TOP)) },
  ],
  draw(g, q, env) {
    const { look, t, tall, view: [x0, y0, x1, y1] } = env, s = big(q, env), w = view(s, g, env), { p } = w, S = s.size, F = path(s, env), sunR = SUNR * (tall ? lerp(1, s.pinch, 0.8) * s.lamp : 1), stops = globes(s);
    sky(g, look, { t, n: 170 });
    table(w, look, { S, F, yaw: s.yaw, feet: stops.map(([go, , own]) => [go, own]) });
    if (s.beam > 0) for (const [go, , own] of stops) { const b = p(place(s, env, go)); sunbeam(g, look, p([0, 0, 0]), b, { half: Math.min(S, sunR) * 0.98, half2: S * 0.98, alpha: own * s.beam * Math.abs(Math.cos(rad(go))) ** 6, t }); }
    // from the farthest thing to the nearest
    const all = stops.map(([go, lo, own]) => { const at = place(s, env, go), c = p(at), dark = phase((at[0] * w.eye[0] + at[1] * w.eye[1]) / Math.hypot(...at), 0.4, 0.68); return { d: w.depth(at), hide: c[0] < x0 - 2.4 * S || c[0] > x1 + 2.4 * S || c[1] < y0 - 3 * S || c[1] > y1 + 3 * S, draw: () => globe(w, look, { at, S, tilt: s.tilt, lo: lo + t * -2, clouds: 1 - dark, air: own, arrow: s.star * (tall ? 12 : 10 - 8.7 * s.dec) }) }; });
    all.push({ d: 0, draw: () => { column(w, look, [0, 0], S, -HIGH * S, 0.5, HIGH - sunR / S + 0.1, 5 * S); sun(w, look, { r: sunR }); } });
    for (const o of all.sort((a, b) => b.d - a.d)) if (!o.hide) { o.draw(); w.done(); }
    for (const [name, x, a] of [["June", F, s.june], ["December", -F, s.dec]]) { const c = p([x, 0, 0]), rim = Math.sqrt(Math.max(0, 1 - (F / (F + 1.24 * S)) ** 2)) * (F + 1.24 * S) * w.eye[2]; g.label(name, [c[0], c[1] + (HIGH + 0.2) * S * Math.cos(rad(s.pitch + (tall ? s.steep : 0))) + rim + 22 * g.px], { size: 17, bold: true, alpha: phase(a, 0.75, 1) }); }
    const at = place(s, env), c = p(at);
    if (s.mark > 0) {
      const top = p(at.map((v, i) => v + (i === 2 ? S * 2.05 : 0))), r = S * 1.62, a0 = -Math.PI / 2, a1 = a0 - rad(s.tilt), a = phase(s.mark, 0.6, 1);
      g.line([[c[0], c[1] - S * 1.02], top], { stroke: look.cream, width: 1.4, dash: [3, 5], alpha: a }).arc(c, r, a0, lerp(a0, a1, phase(s.mark, 0.75, 1)), { stroke: look.rust, width: 2.8, alpha: a });
      g.label("23.4°", polar(r + 20 * g.px, (a0 + a1) / 2, c), { size: 20, bold: true, alpha: phase(s.mark, 0.85, 1) });
    }
    if (s.spin > 0) {
      // a bent arrow around the north end, going the way Earth turns. Its near half passes in front of the axis
      const n = axis(s), u = [Math.cos(rad(s.tilt)), 0, Math.sin(rad(s.tilt))], H = 1.42, spot = (f, k = 0.36) => at.map((v, i) => v + S * (n[i] * H + k * (u[i] * Math.cos(f) + (i === 1 ? Math.sin(f) : 0)))), f0 = 0.3 * TAU, L = 0.82 * TAU * phase(s.spin, 0.5, 1), hub = up(s, at, H), th = S * 0.034;
      if (L > 0.01) { const pts = range(73, (i) => spot(f0 + (L * i) / 72)), near = []; for (let i = 1; i < 73; i++) if (w.depth(pts[i]) <= w.depth(hub)) near.push([pts[i - 1], pts[i]].map(p)); const far = range(72, (i) => [pts[i], pts[i + 1]]).filter((l) => w.depth(l[1]) > w.depth(hub)).map((l) => l.map(p));
        for (const [l, c1] of [[far, shade(look.cream, -0.25)], [near, look.cream]]) if (l.length) g.line(l, { stroke: look.edge, thick: th + 2 * g.px, cap: "butt" }).line(l, { stroke: c1, thick: th, cap: "round" });
        g.poly([spot(f0 + L + 0.34), spot(f0 + L, 0.43), spot(f0 + L, 0.29)].map(p), { fill: look.cream, stroke: look.edge, width: 1 }); }
    }
  },
  notes: {
    answer: "Because Earth moves to the other side of the Sun. Its axis leans 23.4 degrees and keeps pointing at the same spot in the sky, near the North Star. In June that spot is on the Sun's side, so the north leans toward the light. Six months later the Sun is on the opposite side, so the same lean points away.",
    meet: [
      ["A desk globe", "The arm holds it at about 23.5 degrees. The real lean of Earth is built into the stand."],
      ["The Arctic Circle", "It is drawn 23.4 degrees from the pole, the same number as the lean. Beyond it the Sun stays up all night at midsummer."],
      ["Finding north at night", "The axis points almost straight at the North Star, so that star stays put while the others circle around it."],
      ["Uranus", "It leans 98 degrees and rolls around the Sun on its side. Each pole gets about 42 years of light, then 42 years of dark."],
    ],
    number: ["26,000", "Years the axis takes to swing once around in a slow circle, the way a spinning top wobbles. In about 12,000 years the bright star near its north end will be Vega."],
    wrong: ["Earth tips toward the Sun in summer and tips back in winter.", "It does not tip back and forth with the seasons. The axis points the same way all year, and Earth carries it from one side of the Sun to the other."],
    about: { name: "Axial tilt", wiki: "https://en.wikipedia.org/wiki/Axial_tilt" }, see: ["astronomy/seasons", "astronomy/day-length"],
  },
};
