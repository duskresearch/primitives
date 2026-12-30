import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, lerp, mod, part, polar, rad, range, smooth, smoother, solve, through, turn } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { CLICK, RATCHET, bar, barrel, crown, crownWheel, crownWheelAt, crossings, mainspring, onPlane, push, rounded, screw, springTurns } from "./parts.mjs";
import { block } from "./_ratchet.mjs";

// Everything hangs on one number: how many teeth have gone past the gold lever. It turns the wheel, the post, the spring under it and the crown.
const { teeth, r: R, deep: DEEP } = RATCHET, STEP = TAU / teeth, HOOK = rad(150), N0 = springTurns(0), NN = springTurns(1) - N0, REST = 0.08, FALL = 0.055;
const BASE = Math.ceil((HOOK + TAU * N0 - CLICK) / STEP), MOST = Math.floor(NN * teeth) - 1; // the first tooth that catches, and the last before the spring is full
const angleOf = (n) => CLICK + (BASE + n + REST) * STEP, windOf = (n) => clamp(((angleOf(n) - HOOK) / TAU - N0) / NN);
// Left alone, the wheel goes one tooth at a time: a push, the drop near the end of it, then a rest. After half a turn it looks the same again, so it can start over.
const BEAT = 1.6, HALF = teeth / 2, went = (t, lap = HALF) => mod(Math.floor(t / BEAT), lap) + smoother(part(mod(t, BEAT) / BEAT, 0, 0.42));
const DROP = BEAT * 0.42 * 0.86; // when the tip lands, in seconds after the push begins
const rocked = (t) => 0.4 - 0.36 * Math.cos((TAU * (t - 2.2)) / 3.4); // pushed up the slope and let back, always on the same tooth
// Without the lever: wound one full turn by the crown, then let go
const WAVE = 4.4, slack = (t) => { const q = mod(t + 0.45, WAVE), u = (q - 2.35) / 0.8, v = u - 1; return u < 0 ? teeth * smooth(part(q, 0, 2.2)) : u < 1 ? teeth * (1 - u * u) : 3 * Math.exp(-4 * v) * Math.abs(Math.sin(4.2 * v)); }, whirl = (t) => { const u = (mod(t + 0.45, WAVE) - 2.35) / 0.8; return u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 0.5 : 0; };
// On the way to being let go, the wheel runs a little too far, the tip lands, and only then does the spring pull the cliff back against it.
const count = (s, t) => s.turn + 8.8 * s.push * (1 - s.push) + s.run * went(t) + s.tick * went(t, 8) + s.rock * rocked(t) + s.loose * slack(t);
// The lever turns on its screw, so its tip rises on an arc. The teeth are cut to that arc: every slope is the line the tip follows while the wheel goes by,
// and every cliff is the line it falls along. That way the tip never leaves the steel and never sinks into it.
const TIP = polar(R - DEEP, CLICK), OUT = polar(1, CLICK), ALONG = [-OUT[1], OUT[0]], spot = (a, o) => add(add(TIP, ALONG, a), OUT, o), SCREW = spot(-46, 15), from = (a, o) => { const p = spot(a, o); return [p[0] - SCREW[0], p[1] - SCREW[1]]; };
const lifted = (f) => add(SCREW, turn(from(0, 0), -f)), TOP = solve((f) => Math.hypot(...lifted(f)) - R - DEEP, 0, 0.4), rise = (x) => TOP * (1 - (1 - x) ** 1.25);
const seat = (f) => { const p = lifted(f); return [Math.hypot(...p), mod(Math.atan2(p[1], p[0]) - CLICK + Math.PI, TAU) - Math.PI]; };
/** How far the tip is up. It falls in a moment, but while the page is on the move whole teeth rush past, and then the fall takes up more of each. */
const lift = (n, held, rush = 0) => { const x = mod(n + REST, 1), fall = FALL + 0.5 * rush; return Math.max(rise(x), x < fall ? TOP * (1 - (x / fall) ** 2) * (1 - held) : 0); };
const saw = (m) => range(teeth, (i) => [...range(3, (j) => { const [r, a] = seat((TOP * j) / 3); return polar(r, i * STEP + a); }), ...range(m, (k) => { const x = 1 - k / m, [r, a] = seat(rise(x)); return polar(r, (i + 1 - x) * STEP + a); })]).flat();
const HOLES = [...crossings(6, 22, 47, 8), rounded([[-9, -9], [9, -9], [9, 9], [-9, 9]], 2)], WHEEL = [saw(14), ...HOLES];
const LEAN = Math.atan2(-from(0, 0)[1], -from(0, 0)[0]) + Math.PI, curve = (pts) => through(pts, 10).map(([a, o]) => from(a, o));
const BEAK = [...range(49, (i) => polar(10.5, LEAN + rad(90 + i * 3.75))), ...curve([[-42.7, 25], [-34, 22.8], [-24, 20.3], [-14, 17], [-5.5, 13], [0.2, 9.4], [1.9, 6.2]]).slice(1), from(0.05, 0.2), ...curve([[0, 0], [-1.2, 2.4], [-3.2, 5.7], [-6.4, 8], [-11, 8.4], [-17.5, 7.2], [-25, 4.9], [-33, 3.4], [-41, 3.5], [-49.3, 5]]).slice(0, -1)];
const near = { fx: TIP[0], fy: TIP[1], fz: 8 };
const see = (s) => { const v = { yaw: s.yaw, pitch: s.pitch }, o = space({ look: {} }, v).p([s.fx, s.fy, s.fz]); return { ...v, at: [-o[0], -o[1]] }; };
const GRIP = 54, grip = (n) => angleOf(n) + rad(75), CW = crownWheelAt(0);
/** The angle around the post of a point on the page. */
const aim = (p, s) => { const v = see(s), k = rad(s.yaw), e = rad(s.pitch), X = p[0] - v.at[0], Y = (v.at[1] - p[1] - 8 * Math.cos(e)) / Math.sin(e); return Math.atan2(-X * Math.sin(k) + Y * Math.cos(k), X * Math.cos(k) + Y * Math.sin(k)); };
/** Straight down the page by d, as a step on the level the wheel turns on. */
const down = (s, d) => { const k = rad(s.yaw), Y = -d / Math.sin(rad(s.pitch)); return [Y * Math.sin(k), Y * Math.cos(k)]; };

export default {
  ask: "Why does a watch click when you wind it?",
  live: true, still: 0.8,
  opening: { yaw: -112, pitch: 58, ...near, turn: 0, run: 0, tick: 0, rock: 0, loose: 0, gone: 0, under: 0, crown: 0, ring: 0, push: 0, hour: 0, tell: 0 },
  frame: [-46, -34, 100, 58], tall: [-32, -44, 80, 90],
  title: { set: { yaw: -62, pitch: 36, turn: 30, run: 1 }, frame: [-40, -57, 120, 82], tall: [-44, -56, 92, 104] },
  beats: [
    { say: "Turn the crown and a steel wheel turns with it, on top of the spring. Every turn packs the spring tighter.", at: "bl", set: { yaw: -24, pitch: 42, fx: 50, fy: 0, fz: 0, turn: 34, run: 1, under: 1, crown: 1 }, frame: [-185, -112, 370, 222], tall: [-124, -104, 262, 290] },
    { say: "The spring pushes back the whole time. If nothing held the wheel, it would whirl back the moment you let go, and the winding would be lost.", at: "l", set: { yaw: -16, pitch: 64, fx: 30, fy: 0, fz: 0, turn: 10, loose: 1, gone: 1, under: 1, crown: 1 }, frame: [-156, -124, 330, 262], tall: [-136, -128, 262, 330] },
    { say: "This small gold lever holds it. Watchmakers call it the click. A blue spring keeps its tip pressed in between two teeth.", at: "tl", set: { turn: 26 }, frame: [-52, -44, 112, 66], tall: [-40, -50, 104, 100] },
    { say: "Each tooth is a long slope that ends in a cliff. As the wheel turns, the slope slides under the tip and lifts it, and then the slope runs out.", at: "tl", set: { turn: 26, rock: 1, pitch: 70 }, frame: [-22, -21, 45, 30], tall: [-13, -23, 30, 38] },
    { say: "The sound you hear is a tiny lever falling off a cliff.", size: "l", at: "tl", set: { turn: 27, tick: 1, ring: 1, pitch: 70 }, frame: [-22, -21, 45, 30], tall: [-13, -23, 30, 38] },
    { say: "Let go, and the spring pulls the wheel back. Now the cliff runs into the tip. The push goes along the lever and into its screw, which can't move.", at: "tl", set: { turn: 35 - 0.076, push: 1, pitch: 66 }, frame: [-50, -40, 104, 58], tall: [-34, -46, 92, 96] },
    { say: "Six teeth go by for every hour of running. Each time the lever drops, ten more minutes are locked in.", at: "r", set: { yaw: -115, pitch: 90, fx: 0, fy: 0, fz: 8, turn: 38, run: 1, hour: 1 }, frame: [-74, -100, 148, 118], tall: [-74, -112, 152, 184] },
  ],
  play: { say: "Wind it up to 20 hours. Then try to take one hour back.", at: "r", set: { yaw: -32, pitch: 56, fx: 0, fy: 0, fz: 0, turn: 66, run: 0, under: 1, hour: 0, tell: 1 }, frame: [-128, -140, 256, 262], tall: [-126, -138, 252, 280] },
  handles: [{
    key: "turn", min: 0, max: MOST, label: "Teeth wound", onward: true, from: 8,
    value: (s) => { const n = Math.max(0, Math.floor(s.turn + REST + 1e-4)); return `${n} teeth have gone by, so the spring holds ${Math.floor(n / 6)} hours and ${(n % 6) * 10} minutes. The lever stops the wheel from turning back`; },
    at: (s) => space({ look: {} }, see(s)).p([...polar(GRIP, grip(s.turn)), 8]),
    // forward is free; backward stops where a cliff meets the tip
    drag: (p, s) => Math.max(Math.floor(s.turn + REST + 1e-6) - REST + FALL, s.turn + (mod(aim(p, s) - grip(s.turn) + Math.PI, TAU) - Math.PI) / STEP),
  }],
  audioLabel: "Hear the click",
  audio(ac, out, state) {
    // a click is a short burst of noise through a narrow band, with a little ring of steel after it
    const long = Math.floor(ac.sampleRate * 0.09), buf = ac.createBuffer(1, long, ac.sampleRate), d = buf.getChannelData(0); let was = null;
    for (let i = 0, q = 1; i < long; i++) { q = (q * 16807) % 2147483647; const k = i / ac.sampleRate; d[i] = (q / 1073741823.5 - 1) * Math.exp(-k * 900) + 0.32 * Math.sin(TAU * 4300 * k) * Math.exp(-k * 120) + 0.2 * Math.sin(TAU * 6900 * k) * Math.exp(-k * 170); }
    return { update(s, env) {
      const n = Math.floor(count(s, env.t) + REST + 1e-4), some = was == null ? 0 : Math.min(3, n - was); was = n;
      if (s.gone < 0.3) for (let i = 0; i < some; i++) { const b = ac.createBufferSource(); b.buffer = buf; b.playbackRate.value = 0.94 + 0.03 * ((n + i) % 5); b.connect(out); b.start(ac.currentTime + i * 0.022); }
    } };
  },
  thumb: 3, strip: [1, 3, 4, 6],
  draw(g, s, env) {
    const { look, t } = env, n = count(s, t), angle = angleOf(n), wind = windOf(n), w = space(g, see(env.tall ? { ...s, yaw: s.yaw - 40 * smooth(s.crown) } : s)), low = -62;
    if (s.under > 0.004) { // the drum comes up the page with its spring and its post, and slides in under the wheel
      const [x, y] = down({ ...s, yaw: env.tall ? s.yaw - 40 * smooth(s.crown) : s.yaw }, 470 * (1 - smoother(s.under)));
      barrel(w, look, { at: [x, y, low], angle: HOOK, wind, spring: false, post: 16 }); mainspring(w, look, { at: [x, y, low + 10], wind, angle: HOOK }); bar(w, look, [x, y, low + 42], [x, y, 0], 8, { layer: low + 60 });
    }
    block(w, look, WHEEL, { at: [0, 0, 0], h: 8, color: look.steel, angle, cast: lerp(10, 20, smooth(s.under)), grooves: [53, 18] });
    if (s.gone < 0.996) { const mid = (p) => 4 * p * (1 - p); lever(w, look, lift(n, part(s.push, 0.87, 0.92), Math.max(mid(clamp(s.push / 0.75)), mid(s.hour), mid(s.ring), mid(s.tell))), s.gone); }
    if (s.crown > 0.004) {
      const off = 460 * (1 - smoother(s.crown));
      crownWheel(w, look, { at: [CW[0] + off, CW[1], 0], angle }); crown(w, look, { at: [CW[0] + 26 + off, CW[1], -13], stem: 52, angle: angle * 4, layer: -12 });
    }
    if (s.ring > 0.004) rings(w, look, mod(t - DROP, BEAT), s.ring);
    if (s.push > 0.004) {
      const pts = [...range(40, (i) => [...polar(lerp(R - 9, R - DEEP + 1.4, smooth(i / 39)), CLICK + lerp(rad(74), 0.02, i / 39)), 8.4]), ...through([[0.5, 2.2], [-1.4, 8], [-8, 12], [-19, 13.4], [-32, 14.4], [-46, 15]], 6).map(([a, o]) => [...spot(a, o), 8.4])];
      push(w, look, pts, { thick: 2.1, run: t * 15, gap: 34, alpha: s.push, layer: 8.35 });
    }
    const fast = whirl(t) * smooth(s.loose); // the spring lets go
    if (fast > 0.02) push(w, look, range(90, (i) => [...polar(R - 9, angle - (i / 89) * TAU * 0.9), 8.4]), { thick: 3, run: -n * 9, gap: 120, alpha: fast, layer: 8.35 });
    if (s.hour > 0.004) hour(w, look, angle, smooth(s.hour));
    if (s.tell > 0.02 && !env.thumb) tell(w, look, Math.max(0, Math.floor(n + REST + 1e-4)), smooth(part(s.tell, 0.5, 1)));
    w.done();
  },
  notes: {
    answer: "A small lever called the click, or pawl, rests against a toothed wheel. As you wind, each tooth's long slope lifts the lever, then ends in a cliff, and the lever snaps down onto steel. That snap is the sound. The same cliff stops the wheel from turning back, so the spring stays wound.",
    meet: [
      ["Zip ties", "The tail has slopes and cliffs, and a small tongue in the head drops behind each one. It pulls tighter and never looser."],
      ["Socket wrenches", "The handle turns the bolt one way and clicks back freely the other, so you never lift it off."],
      ["Truck straps", "A ratchet holds the strap tight between pulls of the handle."],
      ["Bicycles", "Stop pedaling and the wheel rolls on. The ticking you hear is small levers dropping off teeth in the hub."],
    ],
    number: ["10 min", "What one click stores in this watch. The wheel has 48 teeth, and one full turn of it runs the watch for eight hours."],
    wrong: ["The clicking is the spring getting tight.", "The sound is a lever falling off the end of each tooth. A nearly empty spring clicks too, from the first turn of the crown."],
    about: { name: "Ratchet", wiki: "https://en.wikipedia.org/wiki/Ratchet_(device)" }, see: ["wheels/freewheel", "watches/mainspring", "watches/barrel"],
  },
};
/** The gold lever, turned up by `f` on its screw, and the blue wire that presses it down. `gone` lifts them out of the wheel and off the page. */
function lever(w, look, f, gone) {
  const go = smoother(gone), a = -f - 0.25 * smooth(part(gone, 0, 0.3)), at = add(add(SCREW, OUT, 40 * smooth(part(gone, 0, 0.35))), ALONG, -330 * go), hit = add(at, turn(from(-17, 21.2), a)), end = add(add(at, OUT, 20), ALONG, -34);
  block(w, look, [BEAK], { at: [...at, 0], h: 8, color: look.gold, angle: a, cast: 10, layer: 7.98 }); screw(w, look, { at: [...at, 8], r: 6.4, turn: 0.9 });
  const wire = through([add(add(hit, ALONG, 5), OUT, 0.8), add(hit, ALONG, -3), add(add(at, OUT, 21), ALONG, 5), add(add(at, OUT, 27), ALONG, -13), end], 18);
  w.paint([...hit, 8], () => onPlane(w, [0, 0, 6], (g) => { g.line(wire, { stroke: look.edge, thick: 2.6 + 2.2 * g.px }); range(9, (i) => g.line(wire, { stroke: shade(look.blue, lerp(-0.22, 0.6, (i / 8) ** 1.6)), thick: 2.6 * Math.cos((i / 8) * 1.42) })); }), { layer: 8.2 });
  screw(w, look, { at: [...end, 0], r: 5, h: 8, turn: 2.2, layer: 8.3 });
}
/** Rings of sound leaving the tip after it lands. */
function rings(w, look, age, a) {
  w.paint([...TIP, 9], (g = w.g) => onPlane(w, [...TIP, 9], () => range(3, (i) => { const k = part(age - i * 0.09, 0, 0.75); if (k > 0) g.circle([0, 0], 1.5 + 17 * k ** 0.7, { stroke: look.ink, thick: 0.24 * (1 - k * 0.6), alpha: a * (1 - k) ** 1.4 * 0.9 }); })), { layer: 9.4 });
}
/** Six teeth and what they are worth, marked outside the wheel. */
function hour(w, look, angle, a) {
  const edge = (k) => CLICK + (REST + k) * STEP, at = (r, q) => w.p([...polar(r, q), 8]), arc = (r, p, q, n = 40) => range(n + 1, (i) => at(r, lerp(p, q, i / n)));
  w.paint([0, 0, 9], (g = w.g) => g.with({ alpha: a }, () => {
    const o = { stroke: look.ink, thick: 0.42, cap: "butt" }, word = (text, r, q, size) => { const m = at(r, q), e = at(r, q - 0.01), f = at(r, q + 0.01); g.type(text, m, size, { italic: true, fill: look.ink, rot: Math.atan2(e[1] - f[1], e[0] - f[0]) }); };
    g.line(arc(78, edge(0), edge(6)), o).line([[at(70, edge(0)), at(78, edge(0))], [at(70, edge(6)), at(78, edge(6))]], o); word("1 hour", 84, edge(3), 8);
    g.line(range(5, (i) => [at(73.5, edge(i + 1)), at(78, edge(i + 1))]), { ...o, thick: 0.3 });
  }), { layer: 9.2 });
}
/** How long the watch will now run. */
function tell(w, look, n, a) {
  const h = Math.floor(n / 6), m = (n % 6) * 10, g = w.g;
  w.paint([0, 0, 0], () => g.with({ alpha: a }, () => { g.type(`${h} h ${String(m).padStart(2, "0")} min`, [126, -116], 15, { anchor: "right", fill: look.ink }); g.type("of running, wound up", [126, -102], 9, { anchor: "right", italic: true, fill: look.soft }); }), { layer: 90 });
}
