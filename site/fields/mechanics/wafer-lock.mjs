import { TAU, clamp, lerp, phase, rad } from "../../engine/math.mjs";
import { ABOVE, BLADE, LEN, N, REST, RIGHT, ROW, SLICE, THICK, WRONG, X, back, cutFace, drawer, edge, front, key, plug, ring, sheet, show, slice, spin, stands, wafer } from "./_wafer-lock.mjs";
import { push } from "./parts.mjs";

const FAR = 620, TURN = 78, ONE = 3, WIDE = 80; // how far away a key waits off the page, how far the plug turns, the slice we look at up close, and the gaps between slices on the title
const LOOSE = 4.2, TIGHT = 10.4, CUT = X(0), PIECE = 60; // a twist stops when a wafer meets the side of its groove, and goes a little further when that wafer is level. Where the last cut is, and the piece of iron around it
/** A number that moves from one value to the next as the story passes each mark. */
const track = (T, ...marks) => { if (T <= marks[0][0]) return marks[0][1]; for (let i = 1; i < marks.length; i++) if (T <= marks[i][0]) return lerp(marks[i - 1][1], marks[i][1], phase(T, marks[i - 1][0], marks[i][0])); return marks.at(-1)[1]; };

/** The wrong key, wiggled in and out under a gentle twist. Each wafer that comes level is caught and stays, one after another. `at` holds the moments. */
const wiggle = (t) => ({ out: 16 - 16 * Math.cos(Math.max(0, t - 0.4) * 1.55 * TAU), lift: 1.6 * Math.sin(t * 17) });
const CAUGHT = (() => { const order = [0, 4, 2, 1, 3], at = []; let k = 0, was = null, last = 0.45; for (let t = 0.45; t < 6 && k < 5; t += 0.005) { const m = wiggle(t), d = stands(order[k], m.out, WRONG, m.lift); if (was !== null && was * d <= 0 && t > last + 0.28) { at[order[k++]] = t; last = t; was = null; } else was = d; } return { at, end: last }; })();

/** Where everything stands: the key, how far it is out, the plug's turn, and how far each wafer is from level. */
function now(s, env) {
  const T = s.step, wrong = T > 8.97 ? s.wrong > 0.5 : T > 6.42, cuts = wrong ? WRONG : RIGHT; let lift = 0, held = [];
  let turn = TURN * track(T, [3.5, 0], [3.97, 1], [4.02, 1], [4.26, 0]) + track(T, [7.7, 0], [7.77, LOOSE], [7.86, LOOSE], [7.96, TIGHT], [8.04, TIGHT], [8.14, 0]);
  let out = track(T, [0.42, 520], [0.76, 0], [1.2, 0], [1.55, FAR], [2.12, FAR], [2.9, 17], [3.08, 17], [3.45, 0], [4.08, 0], [4.42, FAR], [5.45, FAR], [5.97, 0], [6.02, 0], [6.4, FAR], [6.45, FAR], [6.93, 0], [7.77, 0], [7.86, 5], [8.5, 5], [8.96, Math.max(0, -s.go)]);
  if (T > 8.97) {
    out = Math.max(0, -s.go) + FAR * Math.sin(Math.PI * clamp(s.wrong)); const w = env.since.wiggle; turn = clamp(s.go, 0, N.every((i) => Math.abs(stands(i, out, cuts)) < 0.6) ? TURN : 3);
    if (w < 99) {
      const end = wrong ? CAUGHT.end : 0, t = env.still ? end + 1.5 : w, m = wiggle(Math.min(t, end)), done = phase(t, end + 0.05, end + 0.3), home = phase(t, end + 3, end + 3.8);
      if (wrong) { held = N.filter((i) => t >= CAUGHT.at[i] && home < 0.98); out = lerp(m.out * phase(t, 0, 0.4), 0, done); lift = m.lift * (1 - done); }
      turn = (1 - home) * (2.5 * phase(t, 0.1, 0.4) + (TURN - 2.5) * phase(t, end + 0.35, end + 1.2));
    }
  }
  return { T, cuts, out, turn, aside: T > 1 ? Math.max(0, out - 180) * (T > 6 && T < 7 ? -0.8 : 1.2) : 0, lifts: N.map((i) => (held.includes(i) ? 0 : stands(i, out, cuts, lift))) };
}

/** Page place of a point in space. A phone looks from higher up and more from the front, so that long things stand upright on its page. */
const look2 = (s, env) => (env.tall ? { yaw: s.ty, pitch: s.tp } : { yaw: s.yaw, pitch: s.pitch });
const seen = ({ yaw, pitch }, [x, y, z]) => { const c = Math.cos(rad(yaw)), k = Math.sin(rad(yaw)); return [x * c - y * k, -((x * k + y * c) * Math.sin(rad(pitch)) + z * Math.cos(rad(pitch)))]; };
/** One screen: the moment in the story, then for a desktop and for a phone: yaw, pitch, the point in the middle, and the width and height of the view. */
const cam = (step, [yaw, pitch, c, w, h], [ty, tp, tc, tw, th], more) => { const a = seen({ yaw, pitch }, c), b = seen({ yaw: ty, pitch: tp }, tc); return { set: { step, yaw, pitch, ty, tp, ...more }, frame: [a[0] - w / 2, a[1] - h / 2, w, h], tall: [b[0] - tw / 2, b[1] - th / 2, tw, th] }; };

export default {
  ask: "How does the cheap little lock on a desk drawer tell its own key from all the others?",
  opening: { step: 0, yaw: 36, pitch: 15, ty: 62, tp: 34, go: 0, wrong: 0 },
  title: { ...cam(0, [36, 15, [-10, 0, 10], 690, 290], [62, 34, [-60, 0, 0], 330, 430]), at: "br", room: [0, 0.05, 1, 0.72] },
  beats: [
    { say: "A key slides into a desk drawer. To open it, the key has to turn the round bronze plug in the middle of the lock.", at: "bl", ...cam(1, [50, 34, [420, 117, -279], 1650, 1250], [50, 40, [330, 0, -120], 1150, 1500]) },
    { say: "Cut a slice out of the lock. A flat strip of metal, called a wafer, sits in a slot across the plug. A spring pushes its end into a groove in the iron, so the plug can't turn.", at: "l", ...cam(2, [76, 10, [116, 0, 0], 220, 196], [76, 12, [116, 0, 0], 162, 230]) },
    { say: "The key goes through a hole in the wafer and lifts it. But a high part of the key lifts it too far, and now its other end sticks out.", at: "br", ...cam(3, [54, 14, [30, 0, 6], 340, 228], [64, 28, [50, 0, 0], 176, 280]) },
    { say: "A notch lets it down again. The wafer is exactly as long as the plug is wide. So at one height both ends are in, and the plug turns.", at: "r", ...cam(4, [60, 14, [66, 0, 6], 244, 206], [68, 22, [70, 0, 0], 170, 260]) },
    { say: "Wafers are punched from thin sheet metal, like cookies from dough. That makes the lock cheap. But the hole can be at a different height in each one.", at: "bl", ...cam(5, [82, 8, [60, 0, 66], 370, 290], [84, 8, [60, 0, 66], 296, 330]) },
    { say: "The right key squares them up like a deck of cards.", size: "l", at: "l", ...cam(6, [56, 22, [30, 0, 0], 210, 190], [66, 32, [30, 0, 0], 150, 250]), room: [0.44, 0.06, 0.97, 0.94] },
    { say: "With any other key, some ends stick out above the plug and some below. It can't turn.", at: "br", ...cam(7, [44, 12, [66, 0, 0], 270, 160], [62, 22, [60, 0, 0], 176, 280]) },
    { say: "But cheap parts fit loosely. Twist the wrong key gently and wiggle it. A wafer that comes level slips a corner under the iron and stays there. Soon all five are caught, and the plug turns.", at: "tl", ...cam(8, [82, 6, [CUT, 35, 63], 146, 91], [82, 8, [CUT, -6, 46], 66, 143], { wrong: 1 }), room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  ],
  play: { say: "This is the wrong key. Push it all the way in, and the plug won't turn. There are two ways to turn it. Find both.", at: "bl", ...cam(9, [52, 14, [-6, 0, 2], 340, 200], [64, 26, [-20, 0, 0], 220, 330], { wrong: 1, go: -90 }) },
  handles: [{ key: "go", min: -165, max: TURN, label: "Push the key in, then turn it", from: 9, value: (s, env) => { const q = now(s, env), level = q.lifts.filter((d) => Math.abs(d) < 0.6).length; return q.turn > 5 ? `The plug has turned ${Math.round(q.turn)} degrees` : `The key is ${q.out > 1 ? "part of the way" : "all the way"} in, and ${level} of 5 wafers are level`; }, at: (s, env) => { const q = now(s, env), [y, z] = spin(0, 45, rad(q.turn)); return seen(look2(s, env), [-61 - q.out, y + q.aside, z]); } }],
  buttons: [{ name: "wiggle", label: "Wiggle it", from: 9, lasts: CAUGHT.end + 3.9, set: { go: 0 }, says: "One after another the wafers catch, and the plug turns with the wrong key" }, { name: "good", label: "Right key", from: 9, lasts: 1, set: { wrong: 0, go: -90 }, says: "The right key is part of the way in" }, { name: "bad", label: "Wrong key", from: 9, lasts: 1, set: { wrong: 1, go: -90 }, says: "The wrong key is part of the way in" }],
  thumb: 6, strip: [2, 4, 5, 6],
  draw(g, s, env) {
    const look = env.look, view = look2(s, env), { T, cuts, out, turn, aside, lifts } = now(s, env), blade = (from, to) => show(g, view, (w) => key(w, look, { cuts, out, aside, turn, from, to }));
    if (T < 4.74) { // the lock, whole, then in slices, then one slice
      const apart = track(T, [0.02, WIDE], [0.45, 0], [1.42, 0], [1.7, 90]), dx = track(T, [0.35, 4200], [0.97, 0], [1.03, 0], [1.6, 4200]), drop = track(T, [4.42, 0], [4.74, -560]), away = track(T, [1.62, 0], [1.99, 1]);
      const x = (i) => X(i) + (i - ONE) * apart, room = (x0, h) => clamp(dx - x0, 0, h), off = (i) => (i < ONE ? { y: 1000 * away, z: -260 * away } : { y: -1000 * away, z: 260 * away });
      if (dx < 4100) drawer(g, look, view, dx);
      if (room(LEN, 1) && away < 1) back(g, look, view, X(4) + SLICE + 2 * apart, off(5).y, off(5).z);
      for (const i of [...N].reverse()) {
        const one = i === ONE; if (one && T > 2) blade(X(i) + SLICE + out, BLADE);
        if ((away >= 1 && !one) || room(x(i), SLICE) <= 0) continue;
        slice(g, look, view, i, { x: x(i), ...(one ? { z: drop } : off(i)), h: room(x(i), SLICE), turn: one ? turn : 0, lift: lifts[i], bare: T > 4.42 });
        if (one && T > 3 && turn > 1) show(g, view, (w) => w.decal([X(i) - 0.2, 0, drop], [0, -1, 0], [0, 0, -1], () => push(g, look, { at: [0, 0], r: 69, a0: -1.1, a1: -1.1 + rad(turn), width: 15 })));
        if (one && T > 2) blade(-200, X(i) - 3 + out);
      }
      if (away < 1) front(g, look, view, { x: -4 * apart, ...off(0), h: room(-4 * apart, 26) });
      if (T <= 2) blade(-200, out - 14 - 4 * apart);
    }
    if (T > 4.26 && T < 5.45) show(g, view, (w) => sheet(w, look, { x: 60, y: track(T, [4.26, -1500], [4.68, 0], [5.04, 0], [5.42, 1500]) }));
    if (T >= 4.42 && T < 6.42) { // loose wafers: out of the sheet, into a row, onto the key
      const loose = track(T, [5.3, 0], [5.55, 1]);
      for (const i of [...N].reverse()) {
        const one = i === ONE, g0 = 5.18 + 0.05 * (4 - i), onto = track(T, [g0, 0], [g0 + 0.3, 1]), t0 = 4.7 + 0.03 * i, fall = one ? 1 : track(T, [t0, 0], [t0 + 0.14, 1]), row = one ? track(T, [4.44, 0], [4.8, 1]) : 1, fed = one || fall > 0 ? 0 : track(T, [4.26, -1500], [4.68, 0]);
        blade(X(i) + THICK / 2 + out, i < 4 ? X(i + 1) - THICK / 2 + out : BLADE);
        show(g, view, (w) => wafer(w, look, i, { x: lerp(lerp(one ? X(ONE) - 3 : 60, 60, row), X(i) - THICK / 2, onto), y: lerp(ROW(i) * row, 0, onto) + fed, z: ABOVE * (1 - fall), lift: lifts[i] * loose }));
      }
      blade(-200, X(0) - THICK / 2 + out);
    }
    if (T < 6.42) return;
    // the whole plug. Then a ring of iron slides over its far end, and the front of the plug comes off
    const iron = track(T, [7.04, 1500], [7.42, CUT], [8.46, CUT], [8.88, 1500]), gone = track(T, [7.45, 0], [7.72, -900], [8.12, -900], [8.42, 0]), o = { turn, lifts }, off = iron > LEN;
    if (off && iron < 1490) ring(g, look, view, { x: iron, h: PIECE });
    plug(g, look, view, { ...o, z: track(T, [6.42, -460], [6.68, 0]), ...(gone < 0 ? { from: iron, lean: Math.min(turn, LOOSE) } : {}) });
    if (!off) {
      const cut = iron < CUT + 0.5; g.with({ clip: ring(g, look, view, { x: iron, h: PIECE }) }, () => plug(g, look, view, { ...o, lean: Math.min(turn, LOOSE), slot: cut ? 23.5 : undefined, from: iron }));
      if (cut) cutFace(g, look, view, 0, { x: CUT, turn, lean: Math.max(Math.min(turn, LOOSE), turn - 0.6), lift: lifts[0], slot: 18.7, steel: { top: edge(CUT - 3 + out, cuts) }, twist: clamp(turn / LOOSE) });
      if (gone > -890) plug(g, look, view, { ...o, x: gone, to: iron });
    }
    if (gone > -890) show(g, view, (w) => key(w, look, { cuts, out: out - gone, aside, turn, to: out }));
  },
  notes: {
    answer: "Each wafer in the lock is a flat strip of metal, exactly as long as the plug is wide, with a hole for the key. The hole can be at a different height in each wafer. Only the notches of the right key hold all of them level at once. Then no end sticks out, and the plug can turn.",
    meet: [
      ["A filing cabinet", "The small number on the face of the lock is its key code. A locksmith can cut a new key from that number without ever seeing the old one."],
      ["Older cars", "By 1915 Briggs & Stratton was putting wafer locks in its ignition switches. Car makers used them for decades, often with keys cut along both edges."],
      ["The wafers themselves", "Many have a tiny number stamped on them, like the ones on this page. Here a higher number means a lower hole."],
      ["Cazenovia, New York", "Philo Felter of New York State patented a wafer lock in 1868, and it was later made here. It is the earliest one on record in the United States."],
    ],
    number: ["CH751", "The number on one of the most shared keys in America. So many campers came with this same cheap lock that one key opens the storage doors on a great many of them."],
    wrong: ["A small lock is a small copy of a door lock.", "The pins in a door lock are cut in two, and the gap has to line up. A wafer is one piece, and either of its ends can stop the plug."],
    about: { name: "Wafer tumbler lock", wiki: "https://en.wikipedia.org/wiki/Wafer_tumbler_lock" },
    see: ["mechanics/pin-tumbler-lock", "mechanics/lever-lock"],
  },
};
