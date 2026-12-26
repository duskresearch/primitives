import { TAU, clamp, lerp, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { cast, string } from "./parts.mjs";
import { DIP, HINGE, HIT, LOOP, NOSE, REST, SHANK, STROKE, STRUCK, WIRE, action, blend, rot, slow, stroke } from "./_piano-action.mjs";
import { clock, note, plucks, steps, taps, voices, when } from "./_sound.mjs";
import { bed, damper, hammer, jack, key, lever, rails } from "./_piano-parts.mjs";

const ALL = { frame: [-236, -222, 574, 338], tall: [-80, -240, 394, 330] }, WIDE = { frame: [-236, -280, 566, 350], room: [0, 0, 1, 1], at: "l" };
const nose = (h) => [HINGE[0] + SHANK * Math.cos(h) - NOSE * Math.sin(h), -(HINGE[1] + SHANK * Math.sin(h) + NOSE * Math.cos(h))];
// the spring under the reader's hand: pushing the ball down squeezes it, and it pushes the key
const handX = (env) => (env.tall ? -58 : -176), ballY = (x, press) => 14.4 + x * DIP * press + lerp(46, 23, press);

const lead = (s) => (s.press > 0.02 ? 0.35 : 0);          // the key comes up first if the reader is holding it down
/** Where every part is: from the scroll, from the loop on the title, from the close-up in slow motion, or from the reader's stroke. */
function now(s, env) {
  const since = env.since?.strike ?? Infinity, first = lead(s);
  if (env.still && since < Infinity) return { A: action(1, 2), amp: 1 }; // nothing moves by itself: show the hammer caught and the string ringing
  let A = action(s.press, s.fly), amp = s.ring * clamp(A.damper / 2);
  const beat = (q) => { const k = stroke(q), a = action(k.press, k.fly); return [a, k.rung < 0 ? 0 : smooth(k.rung / 0.24) * Math.exp(-k.rung * 0.5) * clamp(a.damper / 2)]; };
  if (s.auto > 0.01) { const [b, r] = beat(env.still ? 0.9 : env.t % (STROKE + 1)); A = blend(A, b, smooth(s.auto)); amp = lerp(amp, r, s.auto); }
  if (s.loop > 0.01) { const { A: b, rung } = slow(env.still ? HIT : env.t); A = blend(A, b, smooth(s.loop)); amp = lerp(amp, rung < 0 ? 0 : clamp(rung / 0.12) * Math.exp(-rung * 0.5) * clamp(b.damper / 2), s.loop); }
  if (since < STROKE + 2 * first) { if (since < first) A = blend(A, action(0, 0), smooth(since / first)); else if (since < STROKE + first) [A, amp] = beat(since - first); else A = blend(action(0, 0), A, smooth((since - STROKE - first) / first)); }
  return { A, amp };
}

export default {
  ask: "How does a piano hammer hit a string and still let it ring?",
  live: true, still: 0.9,
  opening: { press: 0, fly: 0, ring: 0, auto: 0, loop: 0, path: 0, ball: 0, tJack: 0, tButton: 0, tCheck: 0, tDamper: 0 },
  ...ALL,
  title: { set: { auto: 1 }, at: "l", frame: [-184, -245, 456, 285], room: [0, 0, 1, 1], tall: [82, -226, 230, 300] },
  beats: [
    { say: "A piano key is a seesaw. Push the front down 10 millimeters, and the back goes up.", set: { press: 0.4 }, ...WIDE, tall: [-222, -262, 490, 350] },
    { say: "The back lifts a wooden lever. On the lever stands a blue post called the jack, and the jack pushes up the hammer.", at: "l", set: { press: 0.62, tJack: 1 }, frame: [84, -166, 214, 190], tall: [70, -160, 172, 200] },
    { say: "The jack pushes close to the hinge, so the hammer swings much farther. The key goes down 10 millimeters. The hammer goes up almost 50.", at: "r", set: { press: 0.78, path: 1 }, frame: [78, -226, 236, 240], tall: [80, -226, 180, 236] },
    { say: "Near the top, the foot of the jack bumps into a button that cannot move. The jack tips. With 2 millimeters to go, its top slides out from under the hammer.", at: "l", set: { press: 0.93, fly: 0.35, tButton: 1 }, frame: [84, -138, 68, 104], tall: [76, -136, 62, 104] },
    { say: "Nothing is pushing the hammer when it hits.", size: "l", at: "r", set: { press: 0.97, fly: 1, loop: 1 }, frame: [196, -214, 76, 118], tall: [180, -212, 104, 126] },
    { say: "The hammer bounces off, and it could bounce back up and hit twice. But the key has raised a leather pad, the back check, and that catches the hammer by its tail.", at: "r", set: { press: 1, fly: 2, ring: 1, tCheck: 1 }, frame: [194, -131, 92, 112], tall: [178, -188, 108, 186] },
    { say: "The key has also lifted the damper, a felt block that rests on the string. When you let the key go, the damper drops and the string stops.", at: "r", set: { press: 1, fly: 2, ring: 1, auto: 1, tDamper: 1 }, frame: [186, -230, 136, 258], tall: [186, -226, 146, 262] },
    { say: "The jack slips out in time, so the hammer can bounce away. The damper is up as well. With nothing touching it, the string rings.", set: { auto: 1 }, ...WIDE, tall: [72, -230, 246, 320] },
  ],
  play: { say: "Try to make a note by pressing slowly. The jack lets go 2 millimeters too soon. You have to throw the hammer.", at: "bl", set: { press: 0.3, fly: 0, auto: 0, ball: 1 }, ...ALL },
  handles: [{ key: "press", min: 0, max: 1, label: "How far the key is pressed", from: 9, value: (s, env) => { const gap = Math.round(HINGE[1] + NOSE + nose(now(s, env).A.hammer)[1]); return `The key is ${Math.round(s.press * 10)} of 10 millimeters down, and the hammer is ${gap} millimeters from the string${s.press > 0.84 ? ". The jack has slipped out" : ""}`; }, at: (s, env) => [handX(env), -ballY(handX(env), now(s, env).A.press)], drag: (p, s, env) => { const x = handX(env); return (ballY(x, 0) + p[1]) / (ballY(x, 0) - ballY(x, 1)); } }],
  buttons: [{ name: "strike", label: "Strike the key", from: 9, lasts: STROKE + 1, says: "The hammer hits the string and drops back. The string rings until the key comes up and the damper stops it" }],
  // one string, the middle C. It sounds when the drawn hammer lands, and the drawn damper cuts it off. A key pressed slowly is silent
  audioLabel: "Hear the string",
  audio(ac, out) {
    const felt = ac.createGain(); felt.gain.value = 0; felt.connect(out);
    const pick = plucks(ac, felt), tap = taps(ac, out), v = voices(ac, out, 1, [1, 0.4, 0.2, 0.1, 0.05]), on = steps(ac), hz = note(-9), hit = (at = ac.currentTime) => { pick(hz, { when: at, long: 3.4 }); tap({ hz: 150, when: at, loud: 0.35, soft: 1 }); }, thrown = when(() => hit());
    return { update(s, env) {
      const t = clock(ac, env), all = STROKE + 1, { A } = now(s, env.still ? { ...env, still: false, t } : env), free = clamp(A.damper / 1.5);
      felt.gain.setTargetAtTime(free, ac.currentTime, 0.03); v.set(0, hz, 0.3 * s.ring * clamp(1 - 2 * s.auto) * free); // while the page shows the string ringing on, the note holds
      if (s.auto > 0.5) on("loop", (t - STRUCK) / all, 1 / all, hit); if (s.loop > 0.5) on("slow", (t - HIT) / LOOP, 1 / LOOP, hit); thrown((env.since?.strike ?? Infinity) - lead(s), STRUCK);
    }, stop: v.stop };
  },
  thumb: 5, strip: [1, 4, 5, 6],
  draw(g, s, env) {
    const { look, t } = env;
    const { A, amp } = now(s, env);
    bed(g, look, env.view[0] - 40, env.view[2] + 40);
    if (s.path > 0.01) g.with({ alpha: s.path }, () => { // where the hammer started, and how far it has to go
      const low = nose(REST), x = low[0] - 34; g.with({ alpha: 0.24 }, () => hammer(g, look, REST)); g.line(range(30, (i) => nose(lerp(REST, 0, i / 29))), { stroke: look.ink, width: 1.6, dash: [3, 6] });
      g.dim([x, low[1]], [x, -WIRE + 1.5], null).line([low, [x, low[1]]], { stroke: look.ink, width: 1, alpha: 0.4, dash: [2, 4] }).label("almost 50 mm", [x - 8 * g.px, (low[1] - WIRE) / 2], { size: 14, anchor: "end" });
    });
    damper(g, look, A.damper);
    key(g, look, A.key); lever(g, look, A.lever); rails(g, look); jack(g, look, A.foot, A.jack); hammer(g, look, A.hammer);
    string(g, look, [-1800, -WIRE], [1580, -WIRE], { t: t * 0.9, amp: 7 * amp, thick: 3, n: 220, modes: [[12, 1], [21, 0.3]] });

    if (s.ball > 0.01) g.with({ at: [0, -330 * (1 - smooth(clamp(s.ball / 0.9)))] }, () => { const x = handX(env), top = 14.4 + x * DIP * A.press, y = ballY(x, A.press); cast(g, look, range(24, (i) => [x + 11 * Math.cos((i / 24) * TAU), -y + 11 * Math.sin((i / 24) * TAU)]), [6, 9], 0.3); g.spring([x, -top], [x, -y + 9], { turns: 5, r: 7, color: look.brass, thick: 2.2 }); g.circle([x, -y], 11, { fill: g.radial([x, -y], 11, [[0, shade(look.spruce, 0.55)], [0.55, look.spruce], [1, shade(look.spruce, -0.35)]], [x - 3.5, -y - 4]), stroke: look.edge, width: 1.3 }); });
    const tag = (a, text, at, to, anchor) => g.label(text, at, { alpha: a, size: 15, to, anchor });
    const J = A.foot, j = rot([J[0] - 1, J[1] + 34], A.jack, J), tail = rot([243, 80], A.key);
    tag(s.tJack, "jack", [146, -92], [j[0] + 2, -j[1]], "start");
    tag(s.tButton, "button", [83, -57], [91, -57], "end");
    tag(s.tCheck, "back check", [256, -112], [tail[0] + 3, -tail[1]], "start");
    tag(s.tDamper, "damper", [262, -WIRE - 20], [277, -WIRE - 22 - A.damper], "end");
  },
  notes: {
    answer: "The key does not push the hammer all the way. It pushes until a small post, the jack, tips out from under it. The hammer flies the last 2 millimeters on its own, hits the string and drops back. A pad on the key catches it, so the string is left free to ring.",
    meet: [
      ["The first piano", "Bartolomeo Cristofori built one in Florence by 1700. A harpsichord plucks a string about equally hard however you press the key. His hammers could play soft and loud."],
      ["Fast repeats", "In 1821 the Érard family of piano makers patented a second lever. It lets the jack reset while the key is still partly down. It is left out of this drawing."],
      ["The right pedal", "It lifts all the dampers at once, so every string is free to ring."],
      ["Digital pianos", "Many digital pianos still have weighted hammers inside. They hit no strings. They are there for the feel."],
    ],
    number: ["2 mm", "How far the hammer flies with nothing pushing it. Piano technicians set this gap by turning the button."],
    wrong: ["Your finger holds the hammer against the string.", "The hammer leaves the string at once, even while you hold the key down. If it stayed, it would choke the note."],
    about: { name: "Action (piano)", wiki: "https://en.wikipedia.org/wiki/Action_(piano)" }, see: ["music/harmonics", "music/resonance"],
  },
};
