import { TAU, add, clamp, lerp, phase, plot, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, craft, engine, mix, onPage, plume, shade, ship, stars } from "./parts.mjs";

// The rocket equation: weight at the start / weight at the end = e^(speed / speed of the exhaust).
// The exhaust of a kerosene engine leaves at about 2.9 kilometers a second, averaged over the climb. So every 2.0 kilometers a second doubles the rocket.
const VE = 2.9, SHIP = 25, R = 22, U = 16, wide = (tall) => (tall ? 48 : 75); // SHIP tons. U is the height of 25 tons of fuel and oxygen in a tank 4.4 meters across. wide is page units for 1 km/s: closer together on a phone
const fuelFor = (v) => Math.exp(v / VE) - 1; // in ships
const bellSize = (m) => 0.62 * Math.cbrt((m + 1) / 2); // a heavier rocket gets a bigger engine
const tallness = (m) => bellSize(m) * 40 + 4 + m * U + 70;
/** The tanks from the bottom up: [size, full size]. Each full one weighs as much as everything above it. The lowest may be a part of one. */
const tanksOf = (m) => { const out = []; for (let left = m, n = 1; left > 1e-3; n *= 2) { out.unshift([Math.min(left, n), n]); left -= n; } return out; };

/** A rocket cut open: one ship on top, m ships' weight of fuel under it. dry counts how many tanks have run empty, from the bottom. at is the mouth of its bell. */
function lifter(g, look, { at, rot = 0, m, dry = 0, burn = 0, t = 0, ticks = 0, vac = 0 }) {
  const s = bellSize(m), z0 = s * 40 + 4, H = m * U, O = { at, rot, pitch: 0 }, metal = shade(look.hull, -0.08), W = R + 3;
  if (burn > 0) plume(g, look, { at, rot, r: 13 * s, len: 230, vac, power: burn, t });
  craft(g, O, (w) => engine(w, look, { s, burn }));
  g.with({ at, rot: rad(rot) }, () => {
    g.poly([[-11 * s, -z0 + 5], [11 * s, -z0 + 5], [W, -z0], [-W, -z0]], { fill: g.linear([-W, 0], [W, 0], [[0, shade(look.steel, 0.1)], [1, shade(look.steel, -0.45)]]), stroke: look.edge, width: 1 });
    g.rect(-W, -z0 - H - 2, 2 * W, H + 2, { fill: g.linear([-W, 0], [W, 0], [[0, shade(look.char, -0.45)], [0.7, shade(look.char, -0.12)], [1, shade(look.char, -0.35)]]) });
    let z = z0;
    tanksOf(m).forEach(([size, full], j) => {
      const h = size * U, level = clamp(1 - (dry - j)), y = -z - h * level, dome = Math.min(4, h * 0.25);
      if (level > 0.002) {
        const c = mix(look.foil, look.fire, j % 2 ? 0.16 : 0), lo = range(17, (i) => { const a = (i / 16) * Math.PI; return [R * Math.cos(a), -z - dome + dome * Math.sin(a)]; });
        g.poly([[-R, Math.min(y, -z - dome)], [R, Math.min(y, -z - dome)], ...lo], { fill: g.linear([-R, 0], [R, 0], [[0, shade(c, 0.12)], [0.3, shade(c, 0.05)], [1, shade(c, -0.38)]]) });
        g.line([[-R, y + 0.8], [R, y + 0.8]], { stroke: shade(look.fire, 0.3), thick: 1.5, alpha: 0.85 * clamp(level * 12) });
      }
      g.line(range(17, (i) => { const a = (i / 16) * Math.PI; return [R * Math.cos(a), -z - dome + dome * Math.sin(a)]; }), { stroke: look.edge, thick: 2.6 }).line(range(17, (i) => { const a = (i / 16) * Math.PI; return [R * Math.cos(a), -z - dome + dome * Math.sin(a)]; }), { stroke: metal, thick: 1.5 });
      if (size === full) g.type(`${full * SHIP} t`, [0, -z - h / 2 - dome * 0.2], Math.min(8 + full * 0.7, 15), { weight: 600, base: "middle", anchor: "middle", fill: mix(shade(look.foil, -0.72), look.steel, 1 - phase(level, 0.5, 0.64)) });
      z += h;
    });
    const outer = [[-W, -z0], [W, -z0], [W, -z - 2], [-W, -z - 2]], inner = [[-R, -z0 - 0.2], [R, -z0 - 0.2], [R, -z], [-R, -z]];
    g.poly([outer, inner], { fill: metal, rule: "evenodd", stroke: look.edge, width: 1.2 }).hatch([outer, inner], { stroke: shade(look.hull, -0.65), gap: 4, width: 0.6, alpha: 0.75, rule: "evenodd" });
    g.poly([[-W, -z - 2], [W, -z - 2], [25, -z - 9], [-25, -z - 9]], { fill: g.linear([-W, 0], [W, 0], [[0, shade(look.steel, 0.2)], [1, shade(look.steel, -0.45)]]), stroke: look.edge, width: 1 });
    if (ticks > 0) { // the speed reached when each tank runs dry, on the side of the tank it was in
      let q = z0, said = -1e9; const n = tanksOf(m), top = z0 + n.reduce((v, x) => v + x[0] * U, 0); for (let j = 0; j <= n.length; j++) { const a = clamp(ticks * 7 - j); if (a > 0) { const end = j === n.length, far = end ? 46 : 16; g.line([[W + 3, -q], [W + 3 + far * a, -q]], { stroke: look.ink, width: 1.3, alpha: a }); const u = rad(-rot), L = [W + far + 18 + (end && rot < 45 ? -10 : 0), -q]; if (!end && (q - said < 17 * g.px || top - q < 32 * g.px)) { q += n[j][0] * U; continue; } said = q; g.with({ at: L, rot: u }, () => g.label(end ? "10 km/s" : `${j * 2}`, [0, 0], { size: 15, bold: true, anchor: end && rot < 45 ? "start" : "middle", alpha: a })); } q += (n[j]?.[0] ?? 0) * U; }
    }
  });
  craft(g, O, (w) => ship(w, look, { at: [0, 0, z0 + H + 9 - 22], wings: 0, bell: false }));
}

const BIG = 31; // the tallest one: 1 + 2 + 4 + 8 + 16
/** The flight of the tallest one. f from 0 (on the pad) to 1 (lying over, far away) to 2 (gone). */
const flight = (f, tall) => { const u = clamp(f), rot = (tall ? 10 : 76) * smooth(u), a = rad(rot), far = phase(f - 1, 0.35, 1) * 2400; return { at: add([10 * wide(tall) + (tall ? 60 : 330) * u * u, -8 - 800 * u], [Math.sin(a), -Math.cos(a)], far), rot }; };
const F4 = flight(0.3), F5 = flight(1), T4 = flight(0.3, true), T5 = flight(1, true);

export default {
  ask: "Why does going a little faster take so much more fuel?",
  live: true, still: 0.7,
  opening: { n: 5, f: 0, dry: 0, tot: 0, ticks: 0, pair: 0, me: 0, rest: 0, v: 9.4 },
  frame: [-430, -700, 1250, 800], tall: [65, -740, 455, 800],
  title: { set: {}, at: "l", frame: [-400, -745, 1230, 825], tall: [65, -740, 455, 800], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.76] },
  beats: [
    { say: "One tank of fuel and oxygen gets this ship moving at 2 kilometers (1.2 miles) a second. The ship weighs 25 tons, and so does what is in the tank.", at: "r", set: { n: 1 }, frame: [50, -142, 200, 176], tall: [16, -240, 160, 316] },
    { say: "To go 2 faster, it needs another tank. That tank has to push the first one too, so it must weigh as much as everything above it.", at: "l", set: { n: 2, pair: 1 }, frame: [90, -192, 400, 222], tall: [46, -330, 262, 396] },
    { say: "Each extra 2 kilometers a second doubles the whole rocket.", size: "l", at: "l", set: { n: 4, tot: 1 }, frame: [100, -430, 570, 500], tall: [50, -520, 380, 586] },
    { say: "The next one weighs 800 tons. Its lowest tank holds 400, and nearly all of that is spent pushing the other tanks. When it is empty, the speed is only 2 kilometers a second.", at: "r", set: { f: 0.3, dry: 0.55 }, frame: [F4.at[0] - 130, F4.at[1] - 300, 390, 470], tall: [T4.at[0] - 170, T4.at[1] - 330, 300, 470] },
    { say: "Every tank adds the same 2 kilometers a second. The last one can be tiny, because by then there is almost nothing left to push.", at: "bl", set: { f: 1, dry: 4.45, ticks: 1 }, frame: [F5.at[0] - 130, F5.at[1] - 250, 860, 400], tall: [T5.at[0] - 130, T5.at[1] - 650, 400, 760] },
    { say: "A low orbit takes almost 8 kilometers a second, and the climb through air and gravity costs about 1.5 more. So 96 of every 100 kilograms must be fuel and oxygen. Only 4 are left for the tanks, the engine and the crew.", at: "l", set: { n: 4, f: 2, dry: 5, me: 1, rest: 1 }, frame: [330, -590, 640, 700], tall: [310, -640, 370, 700] },
  ],
  play: { say: "Slide the rocket along until it holds 300 tons of fuel and oxygen. Then find how much faster 600 tons makes it.", at: "l", set: { n: 0, f: 2, dry: 5, me: 1, rest: 0, v: 7 }, frame: [40, -735, 980, 830], tall: [16, -940, 520, 1020] },
  handles: [{ key: "v", min: 1, max: 10.5, fine: 400, label: "Speed, in kilometers a second", value: (s) => `${s.v.toFixed(1)} kilometers a second takes ${Math.round(fuelFor(s.v) * SHIP)} tons of fuel and oxygen for a ship of 25 tons`, from: 7, at: (s, env) => [s.v * wide(env.tall), 2], drag: (p, s, env) => p[0] / wide(env.tall) }],
  strip: [1, 2, 3, 5],
  draw(g, s, env) {
    const { look, t, view, tall } = env, [x0, , x1, y1] = view, X = wide(tall);
    stars(g, look, { t, n: 190 });
    if (y1 > -20) g.glow([480, 60], 760, look.sea, 0.3);
    // the shape the noses make
    if (s.me > 0) g.line(plot((x) => -8 - tallness(fuelFor(x / X)), X * 0.8, X * lerp(0.8, 10.6, phase(s.me, 0, 0.8)), 90), { stroke: look.fire, width: 1.6, dash: [2, 7], cap: "round", alpha: 0.85 });
    // the row of rockets, each on its own lift under the pad
    for (let k = 1; k <= 5; k++) {
      const up = phase(s.n - k + 1, 0, 1), m = 2 ** k - 1, h = tallness(m); if (up <= 0 || k === 5) continue;
      lifter(g, look, { at: [k * 2 * X, -8 + (1 - up) * (h + 30)], m });
      if (s.tot > 0) g.label(`${(m + 1) * SHIP} tons`, [k * 2 * X, -8 - h - 16 + (1 - up) * (h + 30)], { size: 15, bold: true, alpha: s.tot * up });
    }
    // the tallest one comes up last, stands a moment, and lights
    const rise = phase(s.n - 4, 0, 0.5), f = s.f >= 0.3 ? s.f : 0.3 * phase(s.f / 0.3, 0.45, 1), giant = () => { const q = flight(f, tall); lifter(g, look, { ...q, at: add(q.at, [0, f > 0 ? 0 : (1 - rise) * (tallness(BIG) + 30)]), m: BIG, dry: s.dry * (s.f < 0.3 ? phase(s.f / 0.3, 0.5, 1) : 1), burn: phase(f, 0, 0.06), vac: phase(f, 0.2, 1) * 0.7, t, ticks: s.ticks }); };
    if (f <= 0 && rise > 0) giant();
    if (s.pair > 0) { // two equal weights: the new tank, and everything on top of it
      const e = -8 - bellSize(3) * 40 - 4, x = 4 * X + 38, mid = e - 2 * U, top = -8 - tallness(3), a = phase(s.pair, 0.8, 1), bar = (p, q, text) => { const c = lerp(p, q, 0.5); g.line([[x - 5, p - 1.2], [x, p - 1.2], [x, q + 1.2], [x - 5, q + 1.2]].map(([u, v]) => [u, lerp(c, v, a)]), { stroke: look.ink, width: 1.4 }).label(text, [x + 8, c], { size: 15, bold: true, anchor: "start", alpha: a }); };
      bar(e, mid, "50 tons"); bar(mid, top, "50 tons");
    }
    if (s.me > 0) { const m = fuelFor(s.v), h = tallness(m), x = s.v * X; lifter(g, look, { at: [x, -8 + (1 - phase(s.me, 0, 0.45)) * (h + 30)], m });
      const text = `${Math.round(m * SHIP)} tons of\nfuel and oxygen`, a = phase(s.me, 0.6, 1), px = g.px, up = tall ? 1 - s.rest : 0; // beside the tanks, or on a phone that has a hand on it above the nose, where there is room at both ends
      const side = [x + 40, -8 - Math.max(h * 0.5, 50)], top = [clamp(x + lerp(60, -60, clamp((s.v - 1) / 2.5)) * px - 16 * clamp((s.v - 5) / 3) * px, x0 + 90 * px, x1 - 90 * px) - 66 * px, -8 - h - (lerp(68, 52, clamp((s.v - 4) / 6)) + 18 * clamp(2.6 - s.v)) * px];
      for (const [q, k] of [[side, 1 - phase(up, 0, 0.3)], [top, phase(up, 0.7, 1)]]) if (k > 0) g.label(text, q, { size: 19, bold: true, anchor: "start", alpha: a * k });
      if (s.rest > 0) g.label("25 tons for\neverything else", [x + 40, 34 - h], { size: 15, anchor: "start", color: look.hull, alpha: s.rest * a }); }
    if (y1 > 0) pad(g, look, s, x0, x1, y1, X, tall);
    if (f > 0 && f < 1.99) giant();
  },
  notes: {
    answer: "Fuel is heavy, and a rocket has to push the fuel it has not burned yet. To go a little faster it needs more fuel, and then more fuel to push that fuel. With kerosene engines, each extra 2 kilometers a second doubles the weight of the whole rocket on the pad. This rule is called the rocket equation.",
    meet: [["A soda can", "About 96 percent of a full can is soda. The big orange tank of the Space Shuttle did as well with fuel and oxygen, and for its size its wall was thinner."], ["Going to the Moon", "About 2,900 tons left the pad with Apollo 11. The capsule that came back weighed less than 5."], ["Your car", "A full tank of gas is about 3 percent of a car's weight. The car gets its oxygen from the air, and it can stop to fill up."], ["A teacher in Russia", "Konstantin Tsiolkovsky published this rule in May 1903, seven months before the Wright brothers first flew."]],
    number: ["96%", "The part of a one-piece kerosene rocket that would have to be fuel and oxygen to reach orbit."],
    wrong: ["Twice the fuel makes a rocket go twice as fast.", "The extra fuel has to be pushed as well. Going from 2 to 4 kilometers a second takes three times the fuel, and going to 8 takes fifteen times."],
    about: { name: "Tsiolkovsky rocket equation", wiki: "https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation" }, see: ["spaceflight/staging", "spaceflight/rocket-thrust", "spaceflight/orbit"],
  },
};
/** The pad: a long concrete deck with the speeds painted on its front edge, X units for each kilometer a second. */
function pad(g, look, s, x0, x1, y1, X, tall) {
  g.rect(x0, 0, x1 - x0, y1, { fill: g.linear([0, 0], [0, 130], [[0, shade(look.char, 0.06)], [0.35, shade(look.char, -0.35)], [1, look.ground]]) }).rect(x0, 0, x1 - x0, 5, { fill: shade(look.steel, -0.12) }).line([[x0, 0], [x1, 0]], { stroke: shade(look.steel, 0.45), width: 1.2 });
  for (let v = 1; v <= 11; v++) g.line([[v * X, 7], [v * X, v % 2 ? 11 : 16]], { stroke: look.hull, thick: 1.6, alpha: 0.8 });
  for (let v = 2; v <= 10; v += 2) g.type(`${v}`, [v * X, 36], 22, { weight: 600, anchor: "middle", fill: look.hull });
  const unit = (tall ? 4 : 6) * X; g.type("kilometers a second", [unit, 57], 13, { anchor: "middle", fill: look.soft, alpha: clamp((x1 - unit - 50) / 8) * (tall ? clamp(5 - s.n) * clamp((unit - 52 - g.env.view[0]) / 8) : 1) }); // only where the whole line fits
  if (s.me > 0) g.line([[9.4 * X, 7], [9.4 * X, 7 + (tall ? 33 : 13) * s.me]], { stroke: look.flame, thick: 3 }).type("orbit", [9.4 * X - 3, tall ? 54 : 33], 13, { weight: 600, anchor: "middle", fill: look.flame, alpha: s.me });
  // the ring each one stands on
  const ring = (x, a, r, y = -7) => g.rect(x - r, y, 2 * r, 7, { r: 1.5, fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(look.steel, 0.2)], [1, shade(look.steel, -0.5)]]), stroke: look.edge, width: 1, alpha: a });
  for (let k = 1; k <= 5; k++) { const empty = clamp(1 - (s.n - k + 1)), y = lerp(-7, 1, s.me * empty); if (y < 0) g.with({ clip: [[x0, -20], [x1, -20], [x1, 0], [x0, 0]] }, () => ring(k * 2 * X, 1, 27, y)); } // an empty ring sinks into the deck once one rocket slides along it
  if (s.me > 0) ring(s.v * X, 1, 27, lerp(0.5, -7, phase(s.me, 0, 0.3)));
}
