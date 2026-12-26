// Nine voters stand among three names. Around each name lies a painted hoop, and everyone standing inside it has marked that name.
// All three hoops have the same radius, so one number says how easygoing the voters are. Where two overlap, the ground is striped in both colors.
import { space } from "../../engine/solid.mjs";
import { clamp, phase, polar, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { TENT, ballot, candidate, counter, COUNTER, pencil } from "./parts.mjs";

const NAMES = ["sun", "fish", "tulip"], STACK = ["sun", "tulip", "fish"], big = (n) => n[0].toUpperCase() + n.slice(1), HOME = { sun: [-210, 50], fish: [0, -60], tulip: [210, 70] }, K = 0.62, YOURS = 4;
const around = (n, r, a) => { const [x, y] = polar(r, rad(a), HOME[n]); return [x, y]; };
// four voters live nearest Sun, three nearest Tulip, two nearest Fish. turn: how each tent stands
const VOTERS = [["sun", 80, -20, 12], ["sun", 80, -76, -10], ["sun", 82, 150, 14], ["sun", 82, 214, -14], ["tulip", 80, 216, -8], ["tulip", 82, 270, 10], ["tulip", 82, 40, -12], ["fish", 82, 306, 9], ["fish", 82, 230, -12]].map(([n, r, a, turn]) => ({ n, p: around(n, r, a), turn }));
const put = ([x, y], tall) => (tall ? [y, -x] : [x, y]); // on a phone the whole scene is turned a quarter
const far = (v, n) => Math.hypot(v.p[0] - HOME[n][0], v.p[1] - HOME[n][1]);
const joined = (v, n, R) => clamp((R - far(v, n)) / 9 + 0.5), tally = (n, R) => VOTERS.reduce((a, v) => a + joined(v, n, R), 0);
const ONE = 108, SOME = 222, ALL = 500, GRIP = (tall) => (tall ? -100 : -14);
// on a phone the camera stays nearly square to the scene and a little higher, so that no name hides another
const cam = (s, tall) => (tall ? { yaw: 60 * (1 - s.fold) - 0.2 * s.yaw * s.fold, pitch: s.pitch2 } : { yaw: s.yaw, pitch: s.pitch });
// ---- The ground: a tint inside each hoop, and stripes of every color that covers a place
const BAND = 13, tint = (look, n) => mix(look[n], look.paper, 0.6), slant = (a, b) => { const c = Math.cos(rad(38)), q = Math.sin(rad(38)); return [a * c - b * q, a * q + b * c, 0]; };
const strips = (w, k, of) => range(Math.ceil(150 / of), (i) => { const b = ((i - Math.floor(75 / of)) * of + k) * BAND; return [slant(-1100, b), slant(1100, b), slant(1100, b + BAND), slant(-1100, b + BAND)].map(w.p); });
// where each count stands: beside the head, on the side where nobody lives (in world units across and down the page)
const SAY = { sun: [-52, -30], fish: [-46, -42], tulip: [-58, -4] }, SAY_TALL = { sun: [0, -62], fish: [-38, -44], tulip: [60, -6] };

export default {
  ask: "What changes if you can vote for more than one name?",
  opening: { R: SOME, fold: 1, pen: 0, yaw: -10, pitch: 42, pitch2: 46, tell: 1 },
  frame: [-420, -290, 840, 520], tall: [-300, -400, 600, 760],
  title: { set: { yaw: -14, pitch: 38, pitch2: 44, tell: 0 }, room: [0.16, 0, 1, 0.71], frame: [-360, -275, 640, 440], tallRoom: [0, 0.07, 1, 0.8], tall: [-240, -330, 480, 640] },
  beats: [
    { say: "Nine voters stand near the names they like. If each one marks only the nearest name, Sun wins with four votes.", at: "tl", set: { R: ONE, yaw: -6, pitch: 40, pitch2: 46 }, frame: [-340, -250, 680, 390], tall: [-205, -330, 410, 600] },
    { say: "Change the rule. Mark every name you could live with. This voter ticks both Tulip and Fish. It is called approval voting.", at: "tl", room: [0.47, 0, 1, 1], set: { R: ONE, fold: 0, pen: 1, yaw: 0, pitch: 62, pitch2: 62 }, frame: [84, -73, 82, 92], tall: [27, -18, 112, 136] },
    { say: "Each circle now takes in everyone who marked that name. The yellow voter stands in two circles at once.", at: "br", room: [0, 0, 1, 1], set: { yaw: 14, pitch: 48, pitch2: 52, tell: 0 }, frame: [2, -190, 420, 350], tall: [-130, -60, 260, 330] },
    { say: "Two called Fish their favorite, but six could live with it.", size: "l", at: "r", room: [0, 0.03, 0.605, 0.97], set: { yaw: 0, pitch: 54, pitch2: 56 }, frame: [-318, -285, 755, 530], tall: [-262, -400, 524, 740] },
    { say: "If everyone marks every name, all three rise together and nobody wins. A tick only helps when some other name goes without one.", at: "bl", set: { R: ALL, yaw: -8, pitch: 28, pitch2: 44 }, room: [0, 0.02, 1, 0.82], frame: [-405, -238, 810, 522], tall: [-230, -400, 460, 660] },
    { say: "Shrink the circles again, and Fish is ahead. Sun still has its own four ticks, but two of those voters lifted Fish past it. A second tick raises one name without lowering another.", at: "tl", set: { yaw: 20, pitch: 13, pitch2: 42 }, frame: [-283, -178, 548, 228], tall: [-215, -290, 430, 620] },
  ],
  play: { say: "Drag the edge of Fish's circle, and all three grow as voters mark more names. Find the width that first puts Fish ahead.", at: "bl", set: { R: 146, yaw: -8, pitch: 29, pitch2: 48 }, room: [0, 0.02, 1, 0.82], frame: [-398, -232, 796, 516], tall: [-255, -390, 510, 760] },
  handles: [{
    key: "R", min: ONE, max: 500, label: "How far each circle reaches", from: 7,
    value: (s) => { const v = NAMES.map((n) => Math.round(tally(n, s.R))), top = Math.max(...v), lead = NAMES.filter((n, i) => v[i] === top).map(big); return `${NAMES.map((n, i) => `${big(n)} ${v[i]}`).join(", ")}. ${lead.length > 1 ? `${lead.join(" and ")} are level` : `${lead[0]} is ahead`}`; },
    at: (s, env) => { const c = put(HOME.fish, env.tall), a = rad(GRIP(env.tall)); return space({ look: {} }, cam(s, env.tall)).p([c[0] + s.R * Math.cos(a), c[1] + s.R * Math.sin(a), 0]); },
    drag: (p, s, env) => { const c = put(HOME.fish, env.tall), k = cam(s, env.tall), a = rad(k.yaw), v = -p[1] / Math.sin(rad(k.pitch)), x = p[0] * Math.cos(a) + v * Math.sin(a), y = -p[0] * Math.sin(a) + v * Math.cos(a); return Math.hypot(x - c[0], y - c[1]); },
  }],
  thumb: 0, strip: [1, 2, 4, 6],
  draw(g, s, { look, tall }) {
    const w = space(g, cam(s, tall)), C = (n) => put(HOME[n], tall), px = g.px, arc = (n, r, a = 0, b = 360) => range(Math.ceil((b - a) / 4) + 1, (i) => w.p([...polar(r, rad(Math.min(b, a + 4 * i)), C(n)), 0]));
    w.paint([0, 0, 0], () => {
      const E = Object.fromEntries(NAMES.map((n) => [n, arc(n, s.R)])), inside = ([n, ...rest], f) => (n ? g.with({ clip: E[n] }, () => inside(rest, f)) : f()), meet = (...l) => l.every((a) => l.every((b) => Math.hypot(HOME[a][0] - HOME[b][0], HOME[a][1] - HOME[b][1]) < 2 * s.R));
      for (const n of STACK) g.poly(E[n], { fill: tint(look, n) });
      for (const [a, b] of [["sun", "tulip"], ["sun", "fish"], ["tulip", "fish"]]) if (meet(a, b)) inside([a, b], () => g.poly(strips(w, 0, 2), { fill: tint(look, a) }));
      if (meet(...STACK)) inside(STACK, () => STACK.forEach((n, i) => g.poly(strips(w, i, 3), { fill: tint(look, n) })));
      for (const [d, a] of [[7, 0.1], [4.5, 0.13]]) for (const n of NAMES) g.with({ at: [d, d * 1.3] }, () => g.line(E[n], { stroke: shade(look.shadow, -0.3), thick: 6, alpha: a }));
      // each hoop: a dark edge, its paint, light along the upper left and shade along the lower right
      for (const n of STACK) g.line(E[n], { stroke: mix(look[n], look.edge, 0.72), thick: 6.6 }).line(E[n], { stroke: shade(look[n], -0.08), thick: 5 }).line(arc(n, s.R + 1.1, 236, 392), { stroke: shade(look[n], -0.36), thick: 1.5, alpha: 0.8, cap: "round" }).line(arc(n, s.R + 0.9, 74, 206), { stroke: mix(look[n], look.paper, 0.62), thick: 1.2, cap: "round" });
    }, { layer: -3 });
    // the candidates, raised by one counter for every voter inside their hoop
    for (const n of NAMES) {
      const [x, y] = C(n), v = tally(n, s.R), N = Math.ceil(v - 0.02), f = Math.min(1, v - N + 1), top = v * COUNTER, [dx, dy] = (tall ? SAY_TALL : SAY)[n];
      w.shadow([x + 6, y - 6, 0], 46, 38, 0.5);
      range(N, (i) => counter(w, look, { at: [x, y, i ? (i - 1 + f) * COUNTER : 0], color: look[n], h: i ? COUNTER : COUNTER * f, light: (N - 1 - i) % 2 ? 0.26 : 0 }));
      candidate(w, look, { name: n, at: [x, y, top] });
      if (s.tell > 0) w.label(String(Math.round(v)), [x, y, top + 58], { shift: [dx / px, dy / px], size: tall ? 22 : 28, bold: true, color: mix(look[n], look.edge, 0.5), halo: true, alpha: s.tell });
    }
    // the voters. The yellow one opens flat to show what is written inside
    VOTERS.forEach((v, i) => {
      const mine = i === YOURS, f = mine ? s.fold : 1, open0 = 1 - phase(f, 0, 0.8), [px0, py0] = put(v.p, tall), x = px0 - (tall ? 36 : 20) * open0, y = py0 + (tall ? 42 : 8) * open0, open = TENT * phase(f, 0.35, 1), turn = v.turn * f - (tall ? 60 * (1 - f) : 0), flip = 180 * phase(f, 0, 0.72);
      ballot(w, look, { at: [x, y, 0.8 + 66 * K * Math.sin(rad(open)) + (mine ? 60 * Math.sin(Math.PI * clamp(f)) : 0)], k: K, turn: [["x", flip], ["z", turn]], anchor: "mid", n: 2, bend: (t) => (t < 0.5 ? -1 : 1) * rad(open), floor: 0, yellow: mine, on: v.n, bare: f >= 1, marks: ["tick", "tick", null], head: "MARK EVERY NAME YOU COULD LIVE WITH", write: 1, shade: 0.9 });
      if (mine && s.pen > 0) { const q = phase(s.pen, 0.2, 1); const c = Math.cos(rad(turn)), e = Math.sin(rad(turn)), ox = 38 * K + 150 * (1 - q), oy = 6 * K - 60 * (1 - q); pencil(w, look, { tip: [x + ox * c - oy * e, y + ox * e + oy * c, 1 + 260 * (1 - q)], lean: 52, toward: 28 + turn, long: 150, layer: 2 }); }
    });
    w.done();
  },
  notes: {
    answer: "With approval voting you mark every name you could live with, and the name with the most marks wins. One ballot can lift two names, so liking both no longer splits your support. The winner is often a name many people accept, even if few like it best. But your second mark can help it beat your favorite.",
    meet: [
      ["St. Louis", "Since 2021 the city has held approval primaries. In March 2025 people voting for mayor marked about 1.4 names each."],
      ["The United Nations", "Security Council members can encourage as many names as they like for the next secretary-general. But any of the five permanent members can block a name, even the leader."],
      ["Finding a time to meet", "A scheduling poll is an approval vote. Everyone ticks each hour that works, and the hour with the most ticks wins."],
    ],
    number: ["6 of 9", "Voters in this drawing who could live with Fish. Only two of the nine had Fish as their favorite."],
    wrong: ["It breaks the rule of one person, one vote.", "Every voter gets the same say about every name: a mark or no mark. A ballot with every name marked changes nothing, because all of them rise together."],
    about: { name: "Approval voting", wiki: "https://en.wikipedia.org/wiki/Approval_voting" }, see: ["voting/plurality", "voting/ranked-choice", "voting/borda-count"],
  },
};
