import { P, clamp, deg, lerp, mod, phase, polar, rad, range, smooth, sub } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { IN, LIGHT, MILL, OUT, R, THINGS, country, dial, ring, sight, walker } from "./_azimuth.mjs";

// The walker stands in the middle and the horizon runs around them. `arm` is the direction they face, in degrees
// clockwise from north. `open` cuts the horizon at north and lays it flat. `walk` is meters walked up the road.
const L0 = sight(LIGHT.p).az, L1 = sight(LIGHT.p, 800).az, M0 = sight(MILL.p).az, ALL = [-480, -470, 960, 940], PHONE = [-350, -480, 765, 1010];
/** What stands on the horizon where the arm points, if anything does. */
const facing = (s) => THINGS.map((q) => ({ ...q, ...sight(q.p, s.walk) })).find((q) => Math.abs(mod(q.az - s.arm + 180, 360) - 180) < 5);
/** Keeps a name on the screen. If it has to move in from the side, it also moves up, clear of the thing it names. */
const beside = ([x, y], name, { view, px }) => { const w = (name.length * 5 + 10) * px, k = clamp(x, view[0] + w, view[2] - w); return [k, y - Math.min(18 * px, Math.abs(k - x))]; };
export default {
  ask: "How can one number say which way to go?",
  live: true, still: 0,
  opening: { arm: L0, line: 0, north: 0, dial: 0, count: 0, open: 0, walk: 0, name: 0 },
  frame: ALL, tall: PHONE,
  title: { set: { arm: L0 - 360, line: 1, dial: 1, north: 1, count: 1 }, frame: [-470, -470, 940, 900], room: [0.33, 0.05, 1.02, 1.05], tall: [-345, -480, 760, 940], at: "bl" },
  beats: [
    { say: "Stand in a field and turn around once. The horizon runs all the way around you, with the mountains, the sea and the village each in its own direction.", at: "l", set: {} },
    { say: "Pointing works for a friend beside you. To send a direction to someone far away, you both need to start from the same direction. Mapmakers start at north.", at: "r", set: { line: 1, north: 1 }, frame: [-430, -470, 900, 660], tall: [-250, -480, 640, 860] },
    { say: "Split the circle into 360 degrees, with north at 0.", at: "bl", set: { dial: 1, north: 1, line: 0.001 }, frame: [-330, -300, 660, 400], tall: [-150, -262, 330, 400] },
    { say: "Face north, then turn to the right until you face the lighthouse. You turned 64 degrees. That number is the lighthouse's azimuth.", at: "l", set: { line: 1, dial: 1, north: 1, count: 1 }, frame: [-440, -440, 880, 640], tall: [-110, -440, 560, 760] },
    { say: "Always turn to the right, even when left is shorter. The windmill is 75 degrees to the left of north, so you turn most of the way around, to 285.", at: "r", set: { arm: M0, line: 1, dial: 1, north: 1, count: 1 }, room: [-0.05, 0.03, 0.65, 1.02], frame: [-470, -460, 920, 880], tall: [-460, -480, 690, 960] },
    { say: "Walk 800 meters north and turn to the lighthouse again. Now its azimuth is 112, because you moved. The number belongs to the spot where you stand.", at: "l", set: { arm: L1, line: 1, dial: 1, north: 1, count: 1, walk: 800 }, room: [0.39, 0.06, 1.06, 1], frame: [-400, -452, 880, 800], tall: [-220, -430, 640, 860] },
    { say: "Cut the circle at north, and every direction is one number on one line.", size: "l", at: "bl", set: { arm: L1, line: 1, dial: 1, north: 1, count: 1, open: 1, walk: 800 }, room: [0.03, 0.09, 0.97, 0.68], frame: [-1030, -290, 2060, 730], tall: [-690, -400, 620, 840] },
  ],
  play: { say: "Drag the red line around the horizon. Find the azimuth of the church, the barn and the ship. Then find the place where 359 turns back into 0.", at: "r", set: { arm: L0, open: 0, line: 1, dial: 1, north: 1, count: 1, name: 1, walk: 0 }, frame: ALL, tall: PHONE },
  handles: [{ key: "arm", min: 0, max: 359, label: "Direction you face", value: (s) => { const q = facing(s); return `${Math.round(s.arm)} degrees${q ? `, at the ${q.name.toLowerCase()}` : ""}`; }, from: 8, at: (s) => polar(R - 22, rad(s.arm - 90)), drag: (p) => mod(deg(Math.atan2(p[0], -p[1])), 360) }],
  thumb: 0, strip: [2, 4, 5, 7],
  draw(g, s, env) {
    const { look, tall } = env, H = ring(s.open, tall ? 1.05 : 0.8), arm = mod(s.arm, 360), gone = phase(s.open, 0, 0.24), edge = lerp(-R, IN - R - 30, gone), sure = s.count ** 3;
    // on a phone the ring slides over while it opens, so the end of the red line goes straight to its new place
    const over = tall && s.open > 0 ? sub(P(ring(0, 1.05)(arm, -10), ring(1, 1.05)(arm, -10), s.open), H(arm, -10)) : [0, 0]; g.with({ at: over }, () => {
    country(g, look, H, { north: s.walk, t: env.t ?? 0, edge, dial: s.dial > 0.5 });
    // the turn from north, and its size in degrees
    const text = `${Math.round(arm) % 360}°`, mid = arm / 2 + 50 * smooth(1 - arm / 70);
    if (s.count > 0.01) {
      if (s.open > 0.004) g.poly(H.band(lerp(0.01 - R, IN - R - 20, gone), IN - R, 0, arm), { fill: look.straw, alpha: lerp(0.8, 1, gone) }).line(H.band(lerp(0.01 - R, IN - R - 20, gone), IN - R, 0, arm), { stroke: look.edge, width: 1.4, alpha: gone });
      else g.poly([[0, 0], ...range(61, (i) => polar(IN, rad((arm * i) / 60 - 90)))], { fill: look.straw, alpha: 0.8 * sure });
    }
    if (s.north > 0.01) g.with({ alpha: s.north }, () => { g.line([H(0, lerp(40, IN - 30, gone) - R), H(0, (s.dial > 0.5 ? IN : R - 30) - R)], { stroke: look.ink, thick: 2.6, dash: [9, 7] }); g.with({ alpha: 1 - s.dial }, () => { g.poly([[-15, -R + 40], [0, -R + 4], [15, -R + 40], [0, -R + 31]], { fill: look.ink }); g.type("N", [0, -R + 66], 40, { fill: look.ink, weight: 600, stroke: undefined }); }); });
    dial(g, look, H, s.dial);
    if (s.line > 0.01) {
      const from = lerp(58, IN - 6, gone) - R, line = range(25, (i) => H(arm, lerp(from, lerp(from, -4, s.line), i / 24)));
      g.line(line, { stroke: look.edge, thick: 8.4, cap: "round", alpha: clamp(s.line * 8) }).line(line, { stroke: look.route, thick: 5.6, cap: "round", alpha: clamp(s.line * 8) });
      g.circle(line.at(-1), 7.5, { fill: look.route, stroke: look.edge, width: 1.5, alpha: clamp(s.line * 8) });
    }
    // the hole in the middle of the ring opens under the walker
    if (s.open < 0.5) g.with({ at: H(180, -R), rot: H.tilt(180) - Math.PI }, () => { walker(g, look, arm); if (s.count > 0.01) g.type(text, polar(108, rad(mid - 90)), 54, { fill: look.edge, weight: 600, alpha: sure }); });
    if (s.open > 0.004) g.poly(H.arc(edge), { fill: look.ground });
    if (s.count > 0.01) g.type(text, H(arm, IN - R - 62), 96, { fill: look.edge, weight: 600, alpha: s.count * phase(s.open, 0.86, 0.98) });
    if (s.name > 0.01) { const hit = facing(s); if (hit) g.label(hit.name, beside(H(hit.az, 128 * hit.s + 6), hit.name, env), { size: 17, bold: true, halo: true, alpha: s.name * (1 - phase(s.open, 0, 0.12)) }); }
    });
  },
  notes: {
    answer: "By saying how far to turn. Face north, then turn to the right until you face the place you want. The size of that turn in degrees is the azimuth. A full turn is 360 degrees, so each direction you can face has its own number, and anyone who can find north can use it.",
    meet: [
      ["Runway numbers", "The big number painted on a runway is its direction divided by ten, counted from the north a compass shows. Runway 27 points west, at about 270 degrees."],
      ["Satellite dishes", "Two numbers aim a dish at its satellite. The azimuth says how far to turn it along the horizon, and the elevation says how far to tilt it up."],
      ["Dancing bees", "A honeybee tells the hive where flowers are as an angle too. She counts from the direction of the Sun instead of from north."],
    ],
    number: ["17 m", "How far one degree puts you to the side after a kilometer. Walk one kilometer on 65 instead of 64 and you miss the lighthouse door by about 17 meters."],
    wrong: ["The needle of a compass gives you the azimuth.", "It gives you nearly that. The needle points to magnetic north, which in most places is a little to the left or right of true north. Walking maps print the difference so you can add it or take it away."],
    about: { name: "Azimuth", wiki: "https://en.wikipedia.org/wiki/Azimuth" }, see: ["cartography/magnetic-declination", "animals/waggle-dance", "cartography/dead-reckoning"],
  },
};
