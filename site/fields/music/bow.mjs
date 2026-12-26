import { add, len, lerp, part, rad, range, smooth, sub, turn } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { VNUT, bow, bowed, string, violinString, violinStrings, violinTop } from "./parts.mjs";
import { HALF, SPAN, close, cornerAt, gone, hairAt, lean, paper, ride, track, way } from "./_bow.mjs";
import { clock, voices } from "./_sound.mjs";

// One millimeter is one unit everywhere, from the whole violin to a single hair. The page's 0, 0 is where the bow crosses the red string.
const HOME = 0.1, RATE = 0.44, VSTRING = violinString(2, VNUT), tilt = (s, env) => rad(env.tall ? s.lean * 0.3 : s.lean);
const MACRO = [-2.7, -1.35, 5.4, 2.5], MACRO_TALL = [-1, -2.3, 1.95, 3];
// Every wide frame is centered on 0, 0, so the camera can fall straight in to the string. What moves instead is the violin: mx, my on a desktop, nx, ny on a phone.
const about = (w, h) => [-w / 2, -h / 2, w, h], WHOLE = { mx: 70, my: 98, nx: -14, ny: 156, big: 2, corner: 1 }, WIDE = { frame: about(464, 290), tall: about(214, 462) }, CLOSE = { lean: 0, pitch: 11, sing: 0 }, shift = (s, env) => {
  const { px, view: [x0, y0, x1, y1], tall } = env, C = [(x0 + x1) / 2, (y0 + y1) / 2], far = 1 - Math.min(1, (0.3 * Math.max(x1 - x0, y1 - y0)) / (len(C) || 1)), k = Math.min(1, px / 0.15) * smooth(part(Math.log(px), Math.log(0.006), Math.log(0.15)));
  return [C[0] * far + (tall ? s.nx : s.mx) * k, C[1] * far + (tall ? s.ny : s.my) * k];
};

export default {
  ask: "How does a violin string keep singing for as long as the bow moves?",
  live: true, still: 1.5, strip: [1, 4, 5, 7],
  opening: { mx: 42, my: -5, nx: 2.5, ny: 50, lean: -44, pitch: 90, at: 0.45, run: 0, grip: 1, rest: 0, go: 0, back: 0, fly: 0, track: 0, near: HOME, big: 0, corner: 0, paper: 0, pull: 1, reach: 106, sing: 1 },
  frame: about(300, 200), tall: about(185, 300),
  title: { set: { big: 0.16, reach: 238 } },
  beats: [
    { say: "A bow is strung with horsehair, well over a hundred strands of it. Each strand carries grains of rosin, a sticky resin from pine trees.", at: "bl", set: { lean: 0, sing: 0 }, frame: [-9.5, -5.2, 16, 10.4], tall: [-4.4, -5.8, 8, 12] },
    { say: "Now look along the string, with its near end cut. The hair lies across the top, and the rosin sticks to it.", at: "bl", set: { ...CLOSE, at: 0.45 }, frame: [-1.75, -1.12, 3.5, 1.72], tall: [-0.86, -1.95, 1.72, 2.6] },
    { say: "Slow time down a thousand times. The bow slides to the right, the rosin holds, and the string rides along. The farther it goes, the harder it pulls back.", at: "bl", set: { ...CLOSE, at: 0.86, rest: 1, go: 1, back: 1 }, frame: MACRO, tall: MACRO_TALL },
    { say: "All at once,\nthe rosin lets go.", size: "l", at: "br", set: { ...CLOSE, at: 0.985, rest: 1, go: 1, back: 1, fly: 1 } },
    { say: "The string flies home and past, and the hair catches it again. Its track on a sliding page is a long slope for the ride and a short jump for the slip.", at: "bl", room: [0.3, 0, 1, 1], set: { ...CLOSE, sing: 1, run: 1, track: 1 }, frame: [-1.6, -1.1, 3.2, 4.4], tall: [-1.4, -1.1, 2.8, 4.4] },
    { say: "Here is the whole string, drawn swinging wider than it really does. It stays almost straight, except for one sharp corner that runs along it.", at: "l", set: WHOLE, ...WIDE },
    { say: "The corner runs to the far end and back. Passing the bow, it knocks the string loose. It turns around at the bridge, passes again, and the hair takes hold.", at: "r", set: { ...WHOLE, mx: -38, my: 40, nx: -7, ny: 26, paper: 1 }, frame: about(262, 164), tall: about(118, 172) },
    { say: "Pull faster and the string is dragged farther, which is louder. A lap still takes the same time, so the note stays the same.", at: "l", set: { ...WHOLE, mx: 102, my: 94, nx: -26, ny: 118, paper: 1, pull: 1.6 }, frame: about(356, 222), tall: about(150, 318) },
    { say: "The hair grabs the string 440 times a second. Each fresh pull makes up for the swing the string has lost, so it sings until the bow stops.", at: "l", set: { ...WHOLE, mx: 34, my: 60, nx: 6, ny: 96, paper: 0 }, room: [0.2, 0.03, 1, 0.97], frame: about(540, 505), tall: about(300, 580) },
  ],
  play: { say: "Slide the bow along the string. The paper shows every slip. Find where the slip is quickest.", at: "l", set: { ...WHOLE, paper: 1, near: 0.14 }, ...WIDE },
  handles: [{ key: "near", min: 0.06, max: 0.25, step: 0.01, label: "How far the bow is from the bridge, as a share of the string", from: 10, value: (s) => `The bow is ${Math.round((s.near * SPAN) / 10)} centimeters from the bridge, and the string slips for ${Math.round(s.near * 100)} percent of every lap`, at: (s, env) => add(shift(s, env), turn([-34, (HOME - s.near) * SPAN], tilt(s, env))), drag: (p, s, env) => HOME - turn(sub(p, shift(s, env)), -tilt(s, env))[1] / SPAN }],
  // The A string at its real speed. A faster or closer bow is louder, and closer to the bridge it is brighter. It dips where the bow turns around.
  audioLabel: "Hear the string",
  audio(ac, out) {
    const v = voices(ac, out, 1, "string");
    return { update(s, env) { v.shape(0, range(14, (i) => (i + 1) ** -(1 + 3 * (s.near - 0.06)))); v.set(0, 440, s.sing * Math.abs(way(clock(ac, env) * RATE + HALF)) * Math.min(1, 0.62 * s.pull * (HOME / s.near) ** 0.6)); }, stop: v.stop };
  },
  draw(g, s, env) {
    const { look, t, tall, view: [x0, y0, x1, y1] } = env, lap = t * RATE, page = Math.log(Math.min(x1 - x0, y1 - y0)), wider = (a, b) => smooth(part(page, Math.log(a), Math.log(b)));
    // Falling in, the fine drawing of string and hair settles on the violin first. Then the violin sinks into the page.
    const far = wider(27, 46), near = 1 - wider(46, 80), put = (fn) => g.with({ at: shift(s, env), rot: tilt(s, env) }, fn), still = ride(s.at), live = ride(lap), pitch = lerp(s.pitch, 90, wider(8, 26));
    const seen = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => turn(sub(p, shift(s, env)), -tilt(s, env))), side = (f, i) => f(...seen.map((p) => p[i]));
    const now = { pitch, seen: [side(Math.min, 0), side(Math.min, 1), side(Math.max, 0), side(Math.max, 1)], fat: wider(16, 60), x: lerp(still.x, live.x, s.run) * (1 - part(pitch, 30, 60)), hair: lerp(hairAt(s.at), hairAt(lap), s.run), grip: lerp(still.grip, live.grip, s.run), rest: s.rest, go: s.go, back: s.back, fly: s.fly * part(s.at, 0.9, 0.95) * (1 - s.run) };
    const fine = (part, k) => k > 0 && g.with({ alpha: k }, () => close(g, look, { ...now, part }));
    if (far > 0) put(() => whole(g, look, s, lap, wider(46, 130), () => fine("string", near)));
    if (far > 0 && far < 1) g.flood(look.ground, { alpha: 1 - far });
    if (near > 0) put(() => { track(g, look, (q) => ride(lap - q).x + (now.x - live.x) * (1 - smooth(q / 0.6)), { from: [0, 0.12], long: 5 * smooth(part(s.track, 0.28, 1)) * (1 - part(pitch, 12, 40)), tall: 0.98, thick: 0.13 }); fine("string", near * (1 - far)); fine("hair", near); });
  },
  notes: {
    answer: "The rosin on the bow hair grips the string and drags it along until it breaks loose and slips back. A sharp corner runs up and down the string and sets off each slip and each new grip. Every lap brings a fresh pull, so the sound lasts as long as the bow moves. This is called stick and slip.",
    meet: [
      ["A squeaky door", "The hinge sticks, slips and sticks again, hundreds of times a second. Oil stops the sticking, so it stops the squeak."],
      ["A wet finger on a glass", "Run it around the rim and the glass sings. Your skin grabs and slips the way the bow hair does."],
      ["Chalk on a blackboard", "The screech is chalk catching and letting go. Hold the stick at a lower angle and it may go quiet."],
      ["A bow without rosin", "New horsehair is so slippery that a violin barely makes a sound until the hair has been rubbed with rosin."],
    ],
    number: ["440", "Times a second a violin's A string is caught and let go. It is the note an orchestra tunes to."],
    wrong: ["Tiny hooks on the horsehair pluck the string.", "The hair has scales, but they are far too small to pluck. The rosin does the work by sticking, slipping and sticking again. A bow without rosin is almost silent."],
    about: { name: "Bow (music)", wiki: "https://en.wikipedia.org/wiki/Bow_(music)" }, see: ["music/harmonics", "music/timbre", "music/resonance"],
  },
};
/** The violin with the bow on its red string, the corner running, and the paper that keeps the track. */
function whole(g, look, s, lap, swing, strung) {
  const NUT = [VSTRING, -SPAN - 3], thick = lerp(2, 2.7, part(s.big, 0.2, 2)), at = [-VSTRING * HOME, HOME * SPAN], y = -s.near * SPAN, size = (q) => ((1.4 * s.pull) / s.near) * s.big * swing * way(lap + HALF - q), p = lap + s.near / 2, along = s.reach + 11.2 * s.pull * Math.max(1, s.big) * (gone(lap + HALF) - gone(2 * HALF) / 2);
  violinTop(g, look, { at });
  // the string leans in a little on its way to the nut, where the four strings stand closer together
  g.with({ at }, () => {
    const lens = [1, -1].map((e) => range(33, (i) => { const u = i / 32; return [NUT[0] * u + e * (Math.abs(size(0)) * 4 * u * (1 - u) + 0.8), -u * SPAN]; })); g.poly([...lens[0], ...lens[1].reverse()], { fill: look.string, alpha: 0.24 * part(s.big, 0.2, 1) }); // everywhere the string goes in one lap
    string(g, look, [0, 0], NUT, { shape: bowed, amp: size(0), t: p, thick, ghosts: g.px < 0.13 ? 3 : 9, n: 64, blur: lerp(0.62, 0.42, part(s.big, 0.2, 2)), live: 0 });
  });
  violinStrings(g, look, { at, red: 2, amp: size(0) || 1e-6, t: p, shape: bowed, ghosts: 0, thick });
  g.with({ at }, () => { if (s.corner > 0) { const c = cornerAt(p), q = [NUT[0] * c + lean(c, p, size(0)), -c * SPAN]; g.circle(q, 4.8, { fill: g.radial(q, 4.8, [[0, shade(look.amber, 0.6)], [0.5, look.amber], [1, shade(look.amber, -0.25)]], [q[0] - 1.5, q[1] - 1.6]), stroke: look.edge, width: 1.2 }); } });
  strung();
  g.with({ at }, () => {
    paper(g, look, { x: 80, y0: -SPAN + 4, y1: -104, w: 21, k: s.paper, draw: () => track(g, look, (q) => lean(s.near, p - q, size(q)), { from: [80, -108], long: 5.2, tall: -40, thick: 2.2, scale: 1.45 / Math.max(1, s.big) }) });
    bow(g, look, { at: [along, y], k: 1, shadow: [7, 10] });
  });
}
