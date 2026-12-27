import { add, clamp, cubic, hash, lerp, mod, phase, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { hot } from "./parts.mjs";
import { bowl, fired, flakes, rain, raw, steam } from "./_ceramic.mjs";

const MUD = [-236, -16], K = 0.03; // the close view sits inside the heap of mud, where the flakes are drawn at this scale
const NEAR = -980, KX = 1540, held = (c) => phase(c, 410, 600), FLAME = (c) => 26 + (c / 1200) * 118; // how much of the clay can no longer be softened

export default {
  ask: "Why can't a clay pot turn back into mud?",
  live: true, still: 1.3,
  opening: { rain: 1, melt: 0.5, wet: 1, heat: 20, gone: 0, join: 0, soak: 0, night: 0, temp: 480, hat: 0, alone: 0 },
  frame: [-560, -470, 1120, 640], tall: [-470, -480, 940, 640],
  title: { at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.18, 1, 0.92], frame: [-520, -470, 1040, 590], tall: [-452, -470, 560, 560] },
  beats: [
    { say: "Two bowls of the same clay stand in the rain. One is sinking into a puddle. The other has been in a fire.", set: { melt: 1 }, frame: [-520, -330, 1000, 500], tall: [-462, -520, 570, 610], at: "bc" },
    { say: "Clay is made of tiny flat flakes with six sides, drawn here far too big. Rain gets in between them, and every flake slides on the next.", set: { melt: 1 }, frame: [MUD[0] - 12, MUD[1] - 7.5, 24, 15], tall: [MUD[0] - 7, MUD[1] - 8.5, 14, 17], at: "bl" },
    { say: "When clay dries, that water leaves and the flakes lie close together. Nothing joins them, so the next rain gets back in.", set: { melt: 1, wet: 0, alone: 1 }, frame: [MUD[0] + 21, MUD[1] - 7.5, 27, 15], tall: [MUD[0] + 24, MUD[1] - 8.5, 15.5, 17], at: "r", room: [0, 0, 1, 1] },
    { say: "A kiln goes further. Above about 400 °C, water that was built into the flakes starts to come out as steam. Rain doesn't put it back.", set: { melt: 1, wet: 0, heat: 640, gone: 0.6, night: 1, alone: 1 }, frame: [MUD[0] + 23, MUD[1] - 6.5, 24, 13.5], tall: [MUD[0] + 24, MUD[1] - 8.5, 15.5, 17], at: "r", room: [0, 0, 1, 1], flood: "night" },
    { say: "At 1,000 degrees, the flakes grow together.", size: "l", set: { melt: 1, wet: 0, heat: 1000, gone: 1, join: 1, night: 1, alone: 1 }, frame: [MUD[0] + 19.8, MUD[1] - 4.4, 10.4, 6.5], tall: [MUD[0] + 21.6, MUD[1] - 4.4, 6.8, 8.4], at: "bl", flood: "night" },
    { say: "Cold again, the clay is one piece with small holes in it. Rain can fill the holes, but there are no loose flakes left to slide.", set: { melt: 1, wet: 0, gone: 1, join: 1, soak: 1 }, frame: [MUD[0] + 14, MUD[1] - 5, 16, 10], tall: [MUD[0] + 17, MUD[1] - 6, 10, 12.4], at: "bl" },
    { say: "Drying took out only the water between the flakes, and rain brings that back. Fire changed the flakes and joined them, and no rain can undo it.", set: { melt: 1, wet: 0, gone: 1, join: 1, soak: 1 }, frame: [-318, -330, 760, 440], tall: [-330, -480, 430, 560], at: "l", room: [0, 0, 1, 1] },
  ],
  play: { say: "Drag the flame up to heat the bowl, then pour water on it. Find the lowest heat that saves it.", set: { hat: 1 }, frame: [KX - 330, -430, 660, 520], tall: [KX + NEAR - 235, -420, 470, 560], at: "l" },
  handles: [{ key: "temp", min: 60, max: 1150, label: "Heat of the kiln, in degrees Celsius", from: 8, value: (s) => `${Math.round(s.temp / 10) * 10} degrees. ${held(s.temp) > 0.97 ? "The flakes can't come apart in water any more" : held(s.temp) > 0.03 ? "Some of the flakes have changed" : "Only the loose water has left the clay"}`, at: (s, env) => [KX + (env?.tall ? NEAR : 0), 86 - FLAME(s.temp)], drag: (p) => ((86 - p[1] - 26) / 118) * 1200 }],
  buttons: [{ name: "pour", label: "Cool it and pour water", from: 8, lasts: 5, says: (s) => (held(s.temp) > 0.97 ? "Water runs off the bowl, and it stands as before" : held(s.temp) > 0.03 ? "The bowl softens and sags" : "The bowl sinks into a puddle of mud") }],
  draw(g, s, env) {
    const { look, view, px } = env, t = env.t ?? 0, w = view[2] - view[0];
    g.flood(mix(look.ground, look.night, s.night));
    if (s.alone < 1) g.with({ alpha: 1 - s.alone }, () => {
      rain(g, look, [view[0], Math.max(view[1], -1600), Math.min(view[2], env.tall ? 230 : 690), view[3]], t, 0.55 * s.rain * clamp((w - 90) / 160), 0);
      const near = () => { g.ellipse([-228, 18], 340, 40, { fill: look.water, alpha: 0.3 }); bowl(g, look, -228, { melt: s.melt, color: raw(look), t }); }; if (!env.tall) near();
      g.with({ at: env.tall ? [-318, -168] : [0, 0] }, () => { g.ellipse([228, 16], 300, 34, { fill: look.water, alpha: 0.34 }); bowl(g, look, 228, { color: fired(look), full: 1, t }); // on a phone it stands behind the other one
      // drops that hit the fired bowl jump off its rim
      for (const i of range(9)) { const f = mod(t * 1.25 + hash(i, 41), 1), x = 228 - 176 + 352 * ((i + 0.5) / 9), y0 = -176 - 34 * Math.sqrt(Math.max(0, 1 - ((x - 228) / 176) ** 2)) * (i % 2 ? 1 : -1) , d = spread(i, 42) * 34 + (x - 228) * 0.16; for (const k of [-1, 1]) g.circle([x + (d + k * 13) * f, y0 - 58 * f * (1 - f) * (1 + 0.5 * hash(i, 43)) + 22 * f * f], 3.4 * (1 - 0.6 * f), { fill: look.glass, stroke: mix(look.water, look.edge, 0.4), width: 1, alpha: 1 - f ** 3 }); } });
      if (env.tall) near();
      rain(g, look, [view[0], Math.max(view[1], -1600), Math.min(view[2], env.tall ? 230 : 690), view[3]], t + 7.3, 0.4 * s.rain * clamp((w - 90) / 160), 22);
    });
    // ---- the flakes inside the clay
    const seen = clamp(Math.log(96 / w) / Math.log(96 / 36));
    if (seen > 0) g.with({ at: MUD, scale: K, alpha: seen }, () => { const v = [(view[0] - MUD[0]) / K, (view[1] - MUD[1]) / K, (view[2] - MUD[0]) / K, (view[3] - MUD[1]) / K]; flakes(g, look, { wet: s.wet, celsius: s.heat, gone: s.gone, join: s.join, soak: s.soak, t, view: v }); steam(g, look, t, clamp((s.heat - 380) / 160) * (1 - phase(s.heat, 700, 940)), v); });
    const dx = env.tall ? NEAR : 0; if (view[2] > KX + dx - 500) g.with({ at: [dx, 0] }, () => kiln(g, s, env)); // on a phone the kiln stands closer
  },
  notes: {
    answer: "Clay is a pile of tiny flakes with water between them. Drying only removes that water, so rain can turn the clay back into mud. A hot fire drives out water that was part of the flakes themselves and joins them where they touch. Rain can't undo that. Fired clay is called ceramic.",
    meet: [["Flowerpots", "The holes between the grains are still there. Water creeps through the wall and keeps the roots cool."], ["Coffee cups", "Porcelain is fired at 1,200 °C or more, until part of it melts and fills the holes."], ["Old cities", "Broken pots last for thousands of years in wet ground, so they are often how a town is dated."], ["Mud bricks", "Walls of sun-dried mud need a roof that hangs well over them or a fresh coat of mud every so often, because rain still softens them."]],
    number: ["400 °C", "About where fire starts to change clay for good. By 600 °C the change is nearly done. A kitchen oven stops at about 250."],
    about: { name: "Ceramic", wiki: "https://en.wikipedia.org/wiki/Ceramic" }, see: ["geology/metamorphic-rock", "chemistry/hydrogen-bond"],
  },
};

/** A small kiln that lifts off its base like a hat, cut open so that the bowl shows. */
function kiln(g, s, env) {
  const { look } = env, t = env.t ?? 0, u = env.since?.pour ?? Infinity, on = u < 1e6, off = on ? phase(u, 0.35, 1.5) : 0, cool = on ? phase(u, 0, 1.3) : 0, c = lerp(s.temp, 20, cool), done = held(s.temp), burn = 1 - (on ? phase(u, 0, 0.3) : 0), wet = on ? phase(u, 1.6, 2.1) * (1 - phase(u, 4.4, 5)) : 0, melt = on ? (1 - done) * phase(u, 1.9, 4.8) : 0;
  const at = [KX, 0], brick = shade(look.concrete, 0.12), H = hot(look, mix(raw(look), fired(look), done), c * 1.08);
  g.ellipse([KX + 12, 96], 300, 18, { fill: look.shadow, alpha: 0.5 });
  if (off < 1) { g.with({ at: [KX, -560 * off] }, () => { // the inside of the hat
    g.rect(-196, -300, 392, 322, { fill: g.linear([0, 20], [0, -300], [[0, mix(look.night, look.fire, 0.5 * clamp(c / 900))], [1, mix(look.night, look.rubber, 0.5 * clamp(c / 1000))]]) }); }); }
  // the base, with an arch for the flame
  g.poly([[KX - 236, 24], [KX + 236, 24], [KX + 236, 92], [KX - 236, 92]], { fill: g.linear([0, 24], [0, 92], [[0, shade(brick, 0.18)], [1, shade(brick, -0.2)]]), stroke: look.edge, width: 1.7 });
  g.line([[[KX - 236, 58], [KX + 236, 58]], ...range(6, (i) => [[KX - 200 + i * 80, 24], [KX - 200 + i * 80, 58]]), ...range(5, (i) => [[KX - 160 + i * 80, 58], [KX - 160 + i * 80, 92]])], { stroke: shade(brick, -0.5), width: 1.4 });
  g.poly([[KX - 62, 92], [KX - 62, 44], ...cubic([KX - 62, 44], [KX - 56, 4], [KX + 56, 4], [KX + 62, 44], 16), [KX + 62, 92]], { fill: look.night, stroke: look.edge, width: 1.6 });
  bowl(g, look, KX, { scale: 0.78, melt, color: H.color, t, full: done > 0.97 ? wet : 0, glow: H.glow * (1 - off) });
  if (burn > 0) { const h = FLAME(s.temp) * burn, blow = (k, w, col, q) => g.poly(range(25, (i) => { const f = i / 24, a = f < 0.5 ? f * 2 : 2 - f * 2, side = f < 0.5 ? -1 : 1; return [KX + side * w * Math.sin(Math.PI * Math.min(1, (1 - a) * 0.72 + 0.02)) ** 0.8 * (1 - a * 0.25) + 5 * Math.sin(t * 9 + a * 5 + q) * a, 86 - h * k * a]; }), { fill: col, alpha: 0.95 }); g.glow([KX, 60], 60 + h, look.fire, 0.55 * burn); blow(1, 34, look.fire, 0); blow(0.68, 22, mix(look.fire, look.chain, 0.7), 1); blow(0.36, 12, look.cream, 2); }
  if (off < 1) g.with({ at: [KX, -560 * off] }, () => { // its walls, cut through
    const wall = g.linear([-236, 0], [236, 0], [[0, shade(brick, 0.3)], [0.5, brick], [1, shade(brick, -0.2)]]);
    g.poly([[-236, 24], [-236, -270], ...cubic([-236, -270], [-230, -338], [-130, -352], [-36, -354], 16), [-36, -306], ...cubic([-36, -306], [-110, -304], [-192, -300], [-196, -250], 16), [-196, 24]], { fill: wall, stroke: look.edge, width: 1.8 }).poly([[236, 24], [236, -270], ...cubic([236, -270], [230, -338], [130, -352], [36, -354], 16), [36, -306], ...cubic([36, -306], [110, -304], [192, -300], [196, -250], 16), [196, 24]], { fill: wall, stroke: look.edge, width: 1.8 });
    for (const k of [-1, 1]) { g.hatch([[k * 236, 24], [k * 236, -270], [k * 196, -250], [k * 196, 24]], { gap: 11, slope: k * 0.7, stroke: shade(brick, -0.5), width: 1, alpha: 0.45 }); g.line([[k * 238, -90], [k * 262, -90], [k * 262, -170], [k * 238, -170]], { stroke: look.edge, thick: 11, join: "round" }).line([[k * 238, -90], [k * 262, -90], [k * 262, -170], [k * 238, -170]], { stroke: look.steel, thick: 7.5, join: "round" }); }
    if (c > 120) for (const i of range(6)) { const f = mod(t * 0.4 + i / 6, 1); g.circle([14 * Math.sin(f * 5 + i), -350 - 90 * f], 8 + 20 * f, { fill: look.glass, alpha: 0.3 * (1 - f) * clamp(c / 400) * (1 - cool) }); } });
  if (wet > 0) { rain(g, look, [KX - 175, -430, KX + 175, 100], t, 0.75 * wet, 4); }
  if (env.hands) g.label(`${(Math.round(s.temp / 10) * 10).toLocaleString("en-US")} °C`, [KX, -246 - 560 * off], { size: 20, bold: true, color: look.cream, alpha: 1 - cool });
}
