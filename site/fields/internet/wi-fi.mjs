// A floor made of lines. Every line is lifted by the radio that passes over it: the ripples of each talker are added up, so two at once really do make a muddle.
// Two phones, a laptop and a Wi-Fi box stand on it and take turns by the real rule: listen, pick a number, count down while the air is quiet.
// The whole page is one stretch of time. Scrolling moves `now` along STORY, and the buttons run the rule itself.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, mod, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { MESSAGE, VIEW, bitsOf, card, floor, laptop, phone, stand, stop } from "./parts.mjs";

const S = Math.sin(rad(VIEW.pitch)), UP = Math.cos(rad(VIEW.pitch));
const WAVE = 190, HIGH = 36, GAP = 17, PACE = 0.8; // from ripple to ripple (6 centimeters, on the scale of the phones), how high, line to line on the page, ripples a second
/** Where things stand, in page units: your phone, the other phone, the laptop, the box. The other two come in from the side as `more` goes up.
 * The two phones are not equally far from the box: the difference is 0.4 of a ripple, so what they add up to there is neither one. */
const REACH = (tall) => (tall ? [0.4, 0.8, 56] : [1, 1, 84]); // how much of a drag your phone follows, sideways and up, and how high on it the grip sits
function place(s, tall) {
  const late = (n) => 1 - smooth(s.more - n), [a, b] = REACH(tall), x = s.x * a, y = s.y * b;
  return tall ? [[-250 + x, 420 + y], [345 + 620 * late(0), 50], [-245 - 620 * late(1), -330], [70, -120]] : [[-640 + x, 190 + y], [329 + 1170 * late(0), 145], [820 + 900 * late(1), -50], [-130, -40]];
}

// ---- taking turns
const TICK = 0.4, TALK = 1.7, REPLY = 0.8, AGAIN = [4, 8, 6];
/** Run the rule from three starting numbers. Gives who talks when, when the box answers, what each screen shows, and the counting: [when, number, whose (-1 for two at once)]. */
function rule(nums) {
  const talk = [[], [], []], reply = [], show = nums.map((n) => [[0, n]]), count = [], left = [...nums]; let t = 0.7;
  while (left.some((n) => n != null) && t < 60) {
    const low = Math.min(...left.filter((n) => n != null)), first = [0, 1, 2].filter((i) => left[i] === low), alone = first.length === 1;
    for (let k = 1; k <= low; k++) { count.push([t, low - k + 1, alone ? first[0] : -1]); t += TICK; left.forEach((n, i) => n != null && show[i].push([t, n - k])); }
    left.forEach((n, i) => { if (n != null) left[i] = n - low; });
    t += 0.15; for (const i of first) talk[i].push([t, t + TALK]); t += TALK; for (const i of first) show[i].push([t - 0.1, "listening"]);
    if (alone) { reply.push([t + 0.25, t + 0.25 + REPLY]); show[first[0]].push([t + 0.25, "sent"]); left[first[0]] = null; t += REPLY + 0.7; }
    else { t += 0.9; for (const i of first) { left[i] = AGAIN[i]; show[i].push([t, left[i]]); } t += 0.7; }
  }
  return { speed: 1500, talk, reply, show, count, end: t };
}
const ROUND = rule([7, 3, 9]), FAIR = rule([4, 2, 5]), CLASH = rule([3, 3, 6]);
/** A run in words, for somebody who can't see it: who talked at once, and who got through, in order. */
function told({ talk, reply }) {
  const who = ["your phone", "the other phone", "the laptop"], row = (list) => list.length < 2 ? list[0] : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`, big = (s) => s[0].toUpperCase() + s.slice(1), all = talk.flatMap((l, i) => l.map(([a, b]) => ({ i, a, b }))), both = all.filter((p) => all.some((q) => q.i !== p.i && q.a === p.a)), through = reply.map(([a]) => who[all.filter((p) => p.b <= a).sort((p, q) => q.b - p.b)[0].i]);
  return `${both.length ? `${big(row(both.map((p) => who[p.i])))} talk at once and get no answer, so they pick again. Then ` : ""}${both.length ? row(through) : big(row(through))} get through, one after another`;
}
/** The same round as ROUND, stretched so that something worth seeing happens on every screen. */
const STORY = {
  speed: 3600, talk: [[[-9, 2.25], [6.62, 7.1], [8.4, 99]], [[1.5, 3.2], [4.5, 5.2], [8.5, 99]], [[7.5, 8.15]]], reply: [[5.5, 6.1], [7.25, 7.35]],
  show: [
    [[2.4, "listening"], [3.62, 7], [4.15, 6], [4.3, 5], [4.45, 4], [6.3, 3], [6.4, 2], [6.5, 1], [6.6, 0], [7.05, "listening"], [7.25, "sent"], [8.3, null]],
    [[3.62, 3], [4.15, 2], [4.3, 1], [4.45, 0], [5.1, "listening"], [5.5, "sent"], [8.3, null]],
    [[2.4, "listening"], [3.62, 9], [4.15, 8], [4.3, 7], [4.45, 6], [6.3, 5], [6.4, 4], [6.5, 3], [6.6, 2], [7.42, 1], [7.47, 0], [8.15, "listening"]],
  ],
};

const WIDE = { frame: [-887, -429, 1995, 1015], tall: [-520, -700, 1040, 1390] };
export default {
  ask: "Every phone in the house uses the same air. Why don't they drown each other out?",
  live: true, still: 0.6, thumb: 7, strip: [2, 4, 7, 8],
  opening: { now: 1, more: 0, hear: 0, tape: 0, x: 0, y: 0, left: 0, right: 0, corner: 0 },
  frame: [-830, -508, 1010, 812], tall: [-440, -600, 720, 1160],
  title: { set: { corner: 1 }, frame: [-1262, -540, 1420, 887], tall: [-470, -480, 820, 1100], room: [0, 0, 1, 1] },
  beats: [
    { say: "Your phone talks to the Wi-Fi box in radio waves. Here they are drawn as ripples on the floor. Strong and weak ones spell out the message.", set: { hear: 1 } },
    { say: "Now a second phone talks too. Both sets of ripples cross the same floor and add up. The box hears a muddle and can't read either one.", set: { now: 2, more: 1, hear: 1 }, frame: [-865, -508, 1420, 812], tall: [-430, -580, 940, 1140] },
    { say: "So each one listens first, and waits for quiet.", size: "l", at: "l", set: { now: 3, more: 1, left: 1 }, frame: [-820, -340, 640, 620], tall: [-530, -130, 560, 700] },
    { say: "When the air goes quiet, they don't all jump in. Each one picks a number at random, as if out of a hat.", set: { now: 4, more: 2 }, frame: [-800, -420, 1830, 720], tall: [-480, -680, 1010, 1230] },
    { say: "Then they count down together. The first to reach zero talks, and the others stop counting.", at: "r", set: { now: 5, more: 2, right: 1 }, frame: [150, -430, 990, 750], tall: [-430, -670, 930, 930] },
    { say: "The message got through, so the box sends back a card that says ok. If no card comes, a phone guesses that two talked at once. Then it picks again, from more numbers.", set: { now: 6, more: 2 }, frame: [0, -484, 460, 700], tall: [-410, -680, 900, 1200] },
    { say: "The count goes on from where it stopped, and soon it is your phone's turn.", at: "l", set: { now: 7, more: 2, left: 1 }, frame: [-960, -400, 760, 760], tall: [-507, -120, 515, 820] },
    { say: "Each one listened, waited for a random moment, then talked, and the box heard them one at a time. One count takes 9 millionths of a second, so nobody in the house notices the wait.", set: { now: 8, more: 2, tape: 1 }, ...WIDE },
  ],
  play: { say: "Drag your phone until the dark line on the strip is at its flattest. There the two almost wipe each other out. Then let them take turns.", set: { now: 9, more: 2, tape: 2, x: 75, y: -22 }, ...WIDE },
  handles: [{ keys: ["x", "y"], ranges: [[-110, 260], [-95, 50]], label: ["Where your phone stands, from left to right", "Where your phone stands, from back to front"], value: heard, from: 9, at: (s, env) => { const p = place(s, env.tall)[0]; return [p[0], p[1] - REACH(env.tall)[2]]; }, drag: (p, s, env) => { const o = place({ ...s, x: 0, y: 0 }, env.tall)[0], k = REACH(env.tall); return { x: (p[0] - o[0]) / k[0], y: (p[1] + k[2] - o[1]) / k[1] }; } }],
  buttons: [{ name: "turns", label: "Take turns", from: 9, lasts: FAIR.end, says: told(FAIR) }, { name: "same", label: "Pick the same number", from: 9, lasts: CLASH.end, says: told(CLASH) }],
  draw(g, s, env) {
    const { look, t, tall, since } = env, w = space(g, VIEW), at = place(s, tall), go = Math.min(since.turns ?? Infinity, since.same ?? Infinity), live = go < 1e6;
    const run = !live ? STORY : since.same === go ? CLASH : FAIR, now = live ? go : s.now, air = []; // every stretch of ripples out on the floor: whose it is, where it started, and how far its two ends have come
    [...run.talk, run.reply].forEach((list, i) => { for (const [a, b] of list) { const near = (now - b) * run.speed, far = (now - a) * run.speed; if (far > 0 && near < 3400) air.push({ i, x: at[i][0], y: at[i][1] / S, near, far }); } });
    const loud = (o, r) => smooth(Math.min(o.far - r, r - o.near) / 230), voice = (i) => air.reduce((v, o) => (o.i === i ? Math.max(v, loud(o, 0)) : v), 0), note = voice(3);
    ground(w, g, env, s, air, loud);
    const foot = (p, rx, ry) => w.paint(floor(w, p), () => g.shadow(p, rx, ry, 0.6), { layer: 0.5 }), said = (i) => run.show[i].reduce((v, [when, what]) => (now >= when ? what : v), null);
    for (const i of [0, 1]) if (i <= s.more * 9) { const p = at[i], v = voice(i); foot([p[0] + 8, p[1] + 2], 170, 46); phone(w, look, { at: stand(w, floor(w, p), 244), color: i ? shade(look.sky, -0.1) : look.navy, layer: 1, depth: w.depth(floor(w, p)) - 60, glow: 0.06 + 0.94 * v, screen: (q) => face(q, look, i, v, said(i), t) }); }
    if (s.more > 1) { const v = voice(2); foot(at[2], 300, 170); laptop(w, look, { at: floor(w, at[2], 8), turn: tall ? -14 : -30, color: shade(look.paper, -0.12), layer: 1, screen: (q) => { q.rect(-150, -95, 300, 190, { fill: mix(look.edge, look.paper, 0.06 + 0.94 * v) }); q.with({ scale: 0.66, at: [0, 6] }, () => face(q, look, 2, v, said(2), t)); } }); }
    foot(at[3], 200, 130); stop(w, look, { at: floor(w, at[3], 6), k: 1.7, mast: true, lit: note, layer: 1 });
    const by = tall ? 0 : smooth(s.tape); // the box holds its card up, or beside it when the strip is out and the page is short
    if (note > 0.02) card(w, look, { at: stand(w, floor(w, [at[3][0] + 188 * by, at[3][1] - 236 * (1 - by)]), 40 + 40 * note), n: "ok", address: "got it", color: look.mint, k: 1.25 * note, layer: 3 });
    if (s.hear > 0.01) slip(w, g, look, at, air, loud, t, smooth(s.hear));
    if (s.tape > 0.01) tape(w, g, env, at, s.tape, live ? run : null, now);
    w.done();
  },
  notes: {
    answer: "They take turns. On Wi-Fi, each phone listens first and waits while anyone else is talking. When the air goes quiet, it picks a random number and counts down. The first to reach zero talks, and the others stop their count. If two talk at once, no reply comes, so both pick again from a bigger range.",
    meet: [["A crowded hall", "With hundreds of phones near one box, most of the time goes into waiting and trying again. That is why the Wi-Fi crawls at a big event."], ["Your neighbor's box", "If it uses the same channel as yours, your devices politely wait for theirs too. A channel far enough from it is like another room."], ["The microwave oven", "It leaks a little radio at the frequency that much Wi-Fi uses. It doesn't listen before it talks."], ["Newer boxes", "Wi-Fi 6 can split a channel into slices and hear several phones at the same moment. Between turns, the counting goes on."]],
    number: ["6 cm", "From one ripple to the next in much home Wi-Fi, a little less than the width of a phone. The ripples here are on the same scale as the phones. In real Wi-Fi it takes twenty thousand ripples or more to carry one small step of a message."],
    wrong: ["More bars always mean faster Wi-Fi.", "Bars show how strongly the box comes through. If many devices are waiting for a turn in the same air, each one gets less of it, however strong the signal is."],
    about: { name: "Wi-Fi", wiki: "https://en.wikipedia.org/wiki/Wi-Fi" }, see: ["optics/interference", "internet/packets", "internet/congestion-control"],
  },
};

// ---- the ripples
/** Where your phone stands, in words, and what the two sets of ripples do to each other at the box. */
function heard(s, env) { const at = place(s, env?.tall), r = [far(at, 0), far(at, 1)], off = Math.abs(mod((r[0] - r[1]) / WAVE + 0.5, 1) - 0.5); return `Your phone is ${Math.round((r[0] * 6) / WAVE)} centimeters from the box. There the two sets of ripples ${off > 0.38 ? "almost wipe each other out" : off < 0.12 ? "add up to tall ones" : "add up to a muddle"}`; }
const HELLO = [...MESSAGE].flatMap(bitsOf);
/** Strong or weak, ripple by ripple, for each talker. Yours spells hello. */
const WEIGHT = [0, 1, 2, 3].map((i) => range(840, (k) => ((i === 0 ? HELLO[k % 40] : i === 3 ? k & 1 : hash(k, 40 + i) > 0.42) ? 1 : 0.34) * (i === 3 ? 0.8 : 1)));
/** The height of talker i's ripples, n ripples after the first. */
const ripple = (i, n) => { const k = Math.floor(n), f = n - k, a = WEIGHT[i][mod(k, 840)]; return Math.sin(f * TAU) * (f < 0.4 ? lerp(WEIGHT[i][mod(k - 1, 840)], a, smooth(f / 0.4)) : a); };
/** How high talker i lifts the floor at a distance r. Ripples get lower as they spread. */
const wave = (i, r, time) => (ripple(i, time * PACE - r / WAVE) * 1.25) / Math.sqrt(1 + r / 420);
let shades = [], held = "";
/** The color of a line where the four talkers have these strengths (q, each 0 to 7), fading out toward the edge of the floor (e, 0 to 8). */
function tint(look, q, e, key) {
  if (held !== look.ground) { held = look.ground; shades = []; }
  if (shades[key]) return shades[key];
  const tones = [look.coral, look.sky, look.paper, look.mint], sum = q[0] + q[1] + q[2] + q[3]; let c = mix(look.ground, look.sky, 0.34), m = null, had = 0;
  for (let i = 0; i < 4; i++) if (q[i]) { had += q[i]; m = m ? mix(m, tones[i], q[i] / had) : tones[i]; }
  return (shades[key] = mix(look.ground, m ? mix(c, m, clamp(0.12 + sum / 7)) : c, e / 8));
}
/** The floor, line by line from the back. Each one hides what lies behind its crests. */
function ground(w, g, env, s, air, loud) {
  const { look, view, t, tall, thumb } = env, C = tall ? [0, -40] : [90, -40], R = tall ? 1750 : 1480, x0 = Math.max(C[0] - R, view[0] - 30), x1 = Math.min(C[0] + R, view[2] + 30), n = Math.ceil((x1 - x0) / clamp(6.5 * g.px, 5, 10));
  for (let Y = C[1] - R * S; Y < C[1] + R * S; Y += GAP) {
    if (Y < view[1] - 40 || Y > view[3] + 60 || (s.tape > 0.4 && Math.abs(Y - TAPE(tall)[2] - 18) < 62)) continue; // the last test leaves out what lies under the strip
    const pts = [], runs = new Map(), V = (view[3] - Y) / (view[3] - view[1]); let last = -1, piece;
    for (let j = 0; j <= n; j++) {
      const X = lerp(x0, x1, j / n), U = (X - view[0]) / (view[2] - view[0]), q = [0, 0, 0, 0]; let z = 0; // the floor is left bare under words that stand beside the drawing
      const bare = thumb ? 0 : tall ? 1 - smooth(((view[3] - Y) / g.px - 120) / 120) : Math.max(s.left * (1 - smooth((U - 0.34) / 0.12)), s.right * smooth((U - 0.58) / 0.13), s.corner * smooth((1.5 - Math.hypot(U / 0.4, V / 0.3)) / 0.5)), out = smooth((R - Math.hypot(X - C[0], (Y - C[1]) / S)) / 420) * (1 - bare);
      if (out > 0.01) for (const o of air) { const r = Math.hypot(X - o.x, Y / S - o.y), a = loud(o, r); if (a < 0.02) continue; const v = wave(o.i, r, t) * a * smooth(r / 110); z += v; q[o.i] = Math.max(q[o.i], Math.round(clamp(a * 0.2 + Math.abs(v) * 1.15) * 7)); }
      const p = [X, Y - z * HIGH * UP * out], e = Math.round(out * 8), key = (((e * 8 + q[0]) * 8 + q[1]) * 8 + q[2]) * 8 + q[3], back = pts.at(-1) ?? p; pts.push(p); piece?.push(p);
      if (key !== last && e) { const c = tint(look, q, e, key); piece = [[lerp(p[0], back[0], 0.15), lerp(p[1], back[1], 0.15)], p]; if (runs.has(c)) runs.get(c).push(piece); else runs.set(c, [piece]); last = key; }
    }
    w.paint(floor(w, [C[0], Y]), () => { g.poly([...pts, [x1, Y + GAP * 1.6], [x0, Y + GAP * 1.6]], { fill: look.ground }); for (const [c, list] of runs) g.line(list, { stroke: c, thick: 3.6, join: "bevel", cap: "butt" }); });
  }
}

// ---- what the screens say
const rr = (W, H, r, [cx, cy] = [0, 0]) => [[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([a, b], q) => range(6, (i) => polar(r, rad(q * 90 - 90 + i * 18), [cx + a * (W / 2 - r), cy + b * (H / 2 - r)])));
/** One screen: talking (v from 0 to 1), or else what it says: listening, a number, sent, or nothing. */
function face(g, look, i, v, says, t) {
  const pale = [look.coral, look.sky, look.paper][i];
  if (v > 0.02) g.with({ alpha: v }, () => {
    g.poly(rr(168, 92, 20, [0, -46]), { fill: i ? look.navy : look.coral, stroke: look.edge, width: 1 }).type("talking", [0, 62], 40, { fill: look.edge, italic: true });
    if (i) g.line([[-58, -60], [48, -60]], { stroke: look.paper, thick: 7 }).line([[-58, -34], [14, -34]], { stroke: look.paper, thick: 7 }); else g.type(MESSAGE, [0, -30], 52, { fill: look.paper, base: "alphabetic" });
  });
  if (v > 0.98 || says == null) return;
  g.with({ alpha: 1 - v }, () => {
    if (says === "sent") g.line([[-44, -34], [-12, 0], [48, -70]], { stroke: look.mint, thick: 15 }).type("sent", [0, 66], 40, { fill: look.mint, italic: true });
    else if (says === "listening") { for (const r of [26, 50, 74]) g.arc([-34, -30], r, -0.85, 0.85, { stroke: pale, thick: 8, alpha: 0.45 + 0.55 * smooth(0.5 + 0.5 * Math.sin(t * 4 - r / 12)) }); g.type("listening", [0, 82], 40, { fill: look.soft, italic: true }); }
    else g.type(String(says), [0, -20], 190, { fill: pale }).type("waiting", [0, 88], 38, { fill: look.soft, italic: true });
  });
}

// ---- what the box hears, on paper
const INKS = (look) => [shade(look.coral, -0.05), shade(look.sky, -0.3), look.navy, shade(look.mint, -0.38)];
const far = (at, i) => Math.hypot(at[i][0] - at[3][0], (at[i][1] - at[3][1]) / S);
/** One written line from x0 to x1. value(i, x) is the height of talker i there. Two at once: each one thin, and what they add up to on top. */
function trace(g, look, who, x0, x1, y, high, value) {
  if (x1 - x0 < 1 || !who.length) return; const n = Math.ceil((x1 - x0) / Math.max(1.8, 2 * g.px)), row = (f) => range(n + 1, (j) => { const x = lerp(x0, x1, j / n); return [x, y - high * f(x)]; }), ink = INKS(look);
  if (who.length > 1) for (const i of who) g.line(row((x) => value(i, x)), { stroke: ink[i], thick: 2.2, alpha: 0.9 });
  const sum = row((x) => who.reduce((z, i) => z + value(i, x), 0)); g.line(sum, { stroke: who.length > 1 ? look.edge : ink[who[0]], thick: 5 }); return sum.at(-1);
}
const RIPPLE = 33.4; // from ripple to ripple on the paper
/** The strip: where the writing begins, where the paper starts to move on, and its middle. */
const TAPE = (tall) => (tall ? [-490, 470, 585] : [-880, 1085, 350]);
/** A slip of paper over the box: how high the floor is right there, over the last few ripples. */
function slip(w, g, look, at, air, loud, t, k) {
  const B = floor(w, at[3], 6), top = w.p([B[0] + Math.cos(rad(125)) * 97, B[1] + Math.sin(rad(125)) * 97, B[2] + 231]), p = [at[3][0], at[3][1] - 338], W = 300, H = 128, r = [0, 1, 2].map((i) => far(at, i)), a = [0, 0, 0]; for (const o of air) if (o.i < 3) a[o.i] = Math.max(a[o.i], loud(o, r[o.i]));
  w.paint(floor(w, p), () => g.with({ at: [0, -720 * (1 - k)] }, () => { // it comes down from above the page and hangs on its wire
    g.line([[top[0], p[1]], [top[0], top[1] - 12 + 720 * (1 - k)]], { stroke: look.brass, thick: 3 }).poly(rr(W, H, 12, [p[0] + 5, p[1] + 8]), { fill: look.shadow, alpha: 0.35 }).poly(rr(W, H, 12, p), { fill: look.paper, stroke: look.edge, width: 1.2 });
    const end = p[0] + W / 2 - 22, pen = trace(g, look, [0, 1, 2].filter((i) => a[i] > 0.02), p[0] - W / 2 + 16, end, p[1], 32, (i, x) => a[i] * wave(i, r[i], t - (end - x) / (RIPPLE * PACE))); if (pen) g.circle(pen, 8, { fill: look.brass, stroke: look.edge, width: 1 });
  }), { layer: 3 });
}
/** The strip: everything the box has heard, from left to right, with the counting in between. `run` is null outside the runs: then it holds the round of the last beat (show 0 to 1), and after it the muddle (1 to 2). */
function tape(w, g, env, at, show, run, now) {
  const { look, view, t, tall } = env, [L, E, y] = TAPE(tall), H = 172, fast = (RIPPLE * 8) / TALK, ink = INKS(look), r = [0, 1, 2].map((i) => far(at, i));
  const time = run ? Math.min(now, run.end) : lerp(0.7, 12.85, part(show, 0.2, 1)), gone = run ? smooth(now / 0.5) * 2400 : part(show, 1, 2) * 2400, R = run ?? ROUND, feed = Math.max(0, L + (time - 0.7) * fast - E), X = (q) => L + (q - 0.7) * fast - feed - (run ? 0 : gone), x0 = lerp(view[2] + 40, view[0] - 40, smooth(show / 0.25)), x1 = view[2] + 40, b = y - 15;
  w.paint(floor(w, [0, y]), () => {
    const slab = [[x0, y - H / 2], [x1, y - H / 2], [x1, y + H / 2], [x0, y + H / 2]]; g.poly(slab.map(([a, c]) => [a + 8, c + 13]), { fill: look.shadow, alpha: 0.4 }).poly(slab, { fill: look.paper, stroke: look.edge, width: 1.2 });
    g.with({ clip: slab }, () => {
      for (let x = Math.floor(x0 / 44) * 44 - mod(feed + (run ? 0 : gone), 44); x < x1; x += 44) for (const e of [-1, 1]) g.circle([x, y + e * (H / 2 - 13)], 4.6, { fill: shade(look.paper, -0.2) });
      g.line([[x0, b], [x1, b]], { stroke: look.edge, width: 1, alpha: 0.28 });
      for (const [q, n, who] of R.count) if (time >= q + TICK * 0.7 && X(q) > view[0] - 90 && X(q) < x1) g.type(String(n), [X(q + TICK / 2), b], 60, { fill: who < 0 ? look.edge : ink[who], alpha: smooth((time - q - TICK * 0.7) / 0.1) }).line([[X(q + TICK), b - 8], [X(q + TICK), b + 8]], { stroke: look.edge, width: 1.2, alpha: 0.5 });
      const said = [...R.talk[0].map(([a, c]) => ({ a, c, who: [0, 1, 2].filter((i) => R.talk[i].some((o) => o[0] === a)) })), ...[1, 2].flatMap((i) => R.talk[i].filter(([a]) => !R.talk[0].some((o) => o[0] === a)).map(([a, c]) => ({ a, c, who: [i] }))), ...R.reply.map(([a, c]) => ({ a, c, who: [3] }))];
      let pen = [X(time), b];
      for (const { a, c, who } of said) if (time > a && X(c) > x0 && X(a) < x1) {
        const near = Math.min(...who.map((i) => r[i] ?? 0)), last = trace(g, look, who, X(a), X(Math.min(time, c)), b, who.length > 1 ? 29 : 43, (i, x) => { const n = (x - X(a)) / RIPPLE - ((r[i] ?? near) - near) / WAVE; return n < 0 ? 0 : ripple(i, n + i * 40); }); if (time < c && last) pen = last;
        g.type(who.length > 1 ? "two at once" : ["your phone", "other phone", "laptop", "got it"][who[0]], [X((a + c) / 2), b + 68], 32, { fill: who.length > 1 ? look.edge : ink[who[0]], italic: true, alpha: smooth((time - a) / 0.8) });
      }
      if (gone > 0 && gone < 2400 * (run ? 0.99 : 2)) { const end = E - (run ? gone : 0), last = trace(g, look, [0, 1], Math.max(x0, E - (run ? 2400 : 0) - gone), end, b, 34, (i, x) => wave(i, r[i], t - (end - x) / (RIPPLE * PACE))); if (!run) pen = last ?? pen; }
      if (time < R.end) g.circle(pen, 10, { fill: look.brass, stroke: look.edge, width: 1.1 });
    });
  }, { layer: 2 });
}
