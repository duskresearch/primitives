import { space } from "../../engine/solid.mjs";
import { TAU, mod, part, polar, rad, smoother } from "../../engine/math.mjs";
import { crown, hands, watchCase } from "./parts.mjs";
import { P, WEDGE, calendar, dateAt, face, floor, frame, ring, spanOf, works } from "./_date-wheel.mjs";

const DAY = 12, SLOW = 6, STILL = 5; // seconds for one day on the third screen and on the sixth, and the clock in still pictures
const eye = (at = [0, 0, 20], yaw = 0, pitch = 90) => ({ fx: at[0], fy: at[1], fz: at[2], yaw, pitch }), box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const off = (p, a = 0, b = 1) => 1 - smoother(part(p, a, b)), near = (n) => n - Math.round(n), month = (n) => mod(n + 15, 31) - 15;
/** One day of the sixth screen: slow around midnight, quick for the rest. u runs from -0.5 to 0.5, the hours from -12 to 12. */
const night = (u) => 3 * u + Math.sign(u) * 10.5 * (Math.max(0, Math.abs(u) - 0.3) / 0.2) ** 2;
/** The drawing's space, with one point of the watch at the middle of the page. k draws a part larger, as if it were closer to the reader. */
const view = (s, g, k = 1) => { const o = { yaw: s.yaw, pitch: s.pitch }, q = space(g ?? { look: { ink: "#000", edge: "#000" } }, o).p([s.fx, s.fy, s.fz]); return space(g ?? { look: { ink: "#000", edge: "#000" } }, { ...o, at: [-q[0], -q[1]], scale: k }); };
const WHOLE = { slot: 0, disc: 1, min: 1, near: 0, rim: 0 };

export default {
  ask: "How does a watch tell midnight from noon?",
  live: true, still: STILL,
  opening: { ...eye(), h: 0, run: 0, loop: 0, day: 0, two: 0, slot: 1, disc: 0, min: 0, near: 1, rim: 1, cal: 0 },
  frame: box(560, 540), tall: box(500, 620),
  title: { flood: "enamel", set: { ...eye([208, 0, 20]), ...WHOLE, h: -0.2, two: 1 }, room: [0, 0, 1, 1], tallRoom: [0, 0.1, 1, 0.8], frame: box(121, 75.6, -24.4, 4.6), tall: box(65, 62), at: "bl" },
  beats: [
    { say: "Both hands point straight up at noon, and again at midnight. Only at midnight does the date change.", at: "l", set: { ...WHOLE, two: 1 }, frame: [-934, -330, 1290, 660], tall: [-300, -910, 650, 1210] },
    { say: "Under the dial lies a ring with all 31 numbers. The dial hides it, and one number shows through a small opening.", at: "r", set: { ...WHOLE, slot: 1 }, frame: [-219, -262, 581, 524], tall: box(500, 620) },
    { say: "The wheel under the hour hand has 24 teeth and goes around twice a day. It turns a wheel with 48 teeth, which goes around once.", hint: "Here a day passes in twelve seconds.", at: "r", set: { h: 12, run: 1 }, frame: [-60, -154, 300, 324], tall: [-52, -160, 292, 330] },
    { say: "One finger stands on that slower wheel. At ten in the evening it reaches a tooth of the ring and starts to push.", at: "r", set: { ...eye([166, -10, 18], 0, 48), h: 22.02 }, frame: [-76, -60, 150, 120], tall: box(120, 170) },
    { say: "For two hours the number slides slowly out of its frame.", at: "r", set: { ...eye([178, 0, 20]), h: 23.35 }, frame: [-66, -55, 128, 110], tall: box(112, 140) },
    { say: "Farther along, a wedge on a spring sits between two teeth. The moving ring forces it up the side of a tooth. At midnight it slips over the point, and the spring throws the ring onto the next number.", hint: "Here a day passes in six seconds, slowest around midnight.", at: "tl", set: { ...eye([...polar(166, WEDGE), 20], -43.55), h: 24, loop: 1 }, frame: box(118, 66, 2.6, -16), tall: box(48, 78) },
    { say: "At noon the same finger points the other way and touches nothing.", size: "l", at: "r", set: { ...eye([0, 0, 0], 14, 58), h: 36, near: 0, rim: 0 }, frame: [-150, -205, 500, 400], tall: box(500, 600) },
  ],
  play: { say: "Pull the hour hand around, night after night, until the two dates disagree.", at: "bl", set: { ...eye(), h: 45.4, day: -4, near: 1, rim: 0, cal: 1 }, frame: [-272, -268, 860, 536], tall: [-268, -270, 536, 810] },
  handles: [{ key: "h", min: 36, max: 180, label: "Time, in hours", from: 8, value: (s) => { const m = Math.round(s.h * 60), H = Math.floor(m / 60) % 24, d = Math.floor(s.h / 24 - 1); return `${H % 12 || 12}:${String(m % 60).padStart(2, "0")} ${H < 12 ? "am" : "pm"}. The watch shows ${mod(Math.round(dateAt(s.h) + s.day) - 1, 31) + 1}, and the calendar says ${d < 2 ? `April ${29 + d}` : `May ${d - 1}`}`; }, at: (s) => view(s).p([...polar(136, TAU * (0.25 - s.h / 12)), 34]), drag: (p, s) => { const c = view(s).p([0, 0, 34]), a = Math.atan2(p[0] - c[0], c[1] - p[1]) / TAU; return s.h + near(a - s.h / 12) * 12; } }],
  strip: [1, 2, 4, 6],
  draw(g, s, env) {
    const { look: K, t, tall } = env, x = t / DAY - 0.28, y = t / SLOW - 1.65;
    const T = s.h + s.run * 24 * near(x) + s.loop * night(near(y)), D = dateAt(T) + s.day + s.run * month(Math.round(x)) + s.loop * month(Math.round(y));
    if (env.pos < 1) g.flood(K.ground);
    const strap = tall ? 620 * (1 - s.two) : 620;
    // ---- the watch at noon, beside the other one
    if (s.two > 0.001 && s.fx < 200) { const o = s.two > 0.999 ? 0 : off(s.two), w = view({ ...s, fx: s.fx + (tall ? 0 : 640 + 1500 * o), fy: s.fy - (tall ? 612 + 1200 * o : 0) }, g); whole(w, K, T - 12, dateAt(T - 12), strap); name(w, "noon", s.two); }
    // ---- the case and its strap stay behind as the reader goes in, like a hoop that comes closer
    const w = view(s, g), hoop = (k) => (k < 0.999 ? view(s, g, Math.exp(1.8 * k)) : null), shell = hoop(s.near), rim = hoop(s.rim);
    if (shell) { floor(shell, K, s.near); body(shell, K, strap); shell.done(); }
    ring(w, K, D, spanOf(s.slot)); if (s.disc < 0.999) works(w, K, T, D);
    face(w, s.slot < 0.9995 ? w : null, K, { open: s.slot, disc: s.disc }); frame(w, K);
    hands(w, K, { at: [0, 0, 28], r: 264, hour: T / 12 }); if (s.min > 0.001) hands(w, K, { at: [0, 700 * off(s.min), 28.5], r: 264, minute: T });
    w.done();
    if (rim && s.slot >= 0.9995) { face(rim, rim, K, { open: 1, disc: 0 }); rim.done(); }
    if (s.two > 0.001) name(w, "midnight", s.two);
    if (s.cal > 0.001) { const c = w.p([0, 0, 0]), o = 900 * off(s.cal); calendar(g, K, tall ? [c[0] + 60 + o, c[1] + 306] : [c[0] + 462 + o, c[1] - 116], T / 24 - 1); }
  },
  notes: {
    answer: "The hour hand goes around twice a day. It drives a wheel with twice as many teeth, which goes around once and carries one finger. Late in the evening the finger pushes a tooth of the ring of dates, and at midnight a sprung wedge throws the ring onto the next number. At noon the finger points away.",
    meet: [
      ["Setting the date", "Many watch manuals warn against setting the date by hand late in the evening. The finger is already between the teeth then, and forcing the ring can break one."],
      ["A date that changes at noon", "A watch that changes its date in the middle of the day was set twelve hours wrong. Turn the hands forward by twelve hours and it changes at midnight again."],
      ["Perpetual calendars", "Some watches know the short months too. A wheel inside them turns once in four years and carries the length of every month, leap year included."],
    ],
    number: ["5", "How many times a year this date must be set by hand. February, April, June, September and November are shorter, and the ring always counts to 31."],
    wrong: ["The date flips over at the stroke of midnight.", "In many watches it begins to creep an hour or two before. A slow push does the first half, and only the second half is a jump."],
    about: { name: "Complication (horology)", wiki: "https://en.wikipedia.org/wiki/Complication_(horology)" }, see: ["watches/motion-works", "cinema/geneva-drive", "mechanics/gear-ratio", "mechanics/cam"],
  },
};

/** The outside of the watch: case, strap and crown. */
const body = (w, K, strap) => { crown(w, K, { at: [250, 0, -4], stem: 50, r: 30, angle: 0.2, pinion: false, layer: -20 }); watchCase(w, K, { at: [0, 0, -70], r: 268, h: 110, strap }); };
/** A closed watch at the time T. */
function whole(w, K, T, D, strap) { body(w, K, strap); ring(w, K, D, 0.1); face(w, w, K, { open: 0, disc: 1 }); frame(w, K); hands(w, K, { at: [0, 0, 28], r: 264, hour: T / 12, minute: T }); w.done(); }
/** The hour, written beside a watch. */
const name = (w, text, k) => w.g.label(text, w.p(w.g.env.tall ? [222, -300, 0] : [262, -262, 0]), { size: 19, serif: true, italic: true, anchor: "start", alpha: smoother(part(k, 0.75, 1)) });
