// The share card of Requests: the bell on a counter, which you ring when you want something. It rings twice, and the brass shakes a little less each time.
import { clamp, lerp, smooth, TAU } from "../engine/math.mjs"; import { shade } from "../engine/color.mjs"; import { space } from "../engine/solid.mjs";
export const look = { dark: true, ground: "#b5351f", ink: "#fbeed6", soft: "#f0c9b0", rule: "#96290f", edge: "#2d0c07", shadow: "#4a1009", brass: "#e8b04a", steel: "#cfc6b4", black: "#2b211f", cream: "#fbeed6" };
export const LONG = 3.4, RINGS = [0.5, 0.98]; // seconds
/** How far the button is down at second t, and how hard the dome still shakes. */
const state = (t) => { let down = 0, shake = 0; for (const r of RINGS) for (const s of [r, r - LONG]) { const d = t - s; if (d > -0.11 && d < 0.16) down = Math.max(down, d < 0 ? smooth(1 + d / 0.11) : 1 - smooth(d / 0.16)); if (d >= 0) shake += Math.exp(-d * 2.6) * Math.sin(d * 52); } return { down, shake }; };
// a dome with a flared lip, turned from sheet brass
const dome = (() => { const P = [[101, 0], [102.5, 1.6], [102, 4]]; for (let i = 1; i <= 64; i++) { const a = (i / 64) * (TAU / 4), z = 76 * Math.sin(a); P.push([95 * Math.cos(a) ** 0.88 + 7 * Math.exp(-z / 5) + 0.1 - 7 * Math.exp(-76 / 5), 4 + z]); } return P; })();
export const study = {
  ask: "", live: true, still: 0.92, opening: { a: 0 }, frame: [-160, -131, 320, 170], title: { room: [0.34, 0.27, 1.02, 0.965] }, beats: [],
  draw(g, s, env) {
    const L = env.look, t = ((env.t % LONG) + LONG) % LONG, { down, shake } = state(t), w = space(g, { yaw: 0, pitch: 17 }), tilt = shake * 1.5;
    g.shadow([18, 12], 172, 30, 0.55); g.shadow([4, 6], 122, 21, 0.6);
    w.lathe({ profile: [[112, 0], [114, 3], [114, 11], [110, 15], [60, 15.5]], n: 96, color: L.black, gloss: 0.5, creases: [2, 3], layer: 0 });
    w.cylinder({ at: [0, 0, 15], r: 13, h: 12, color: L.steel, gloss: 0.4, layer: 1 });
    const T = [["y", tilt]];
    w.lathe({ at: [0, 0, 22], turn: T, profile: dome, n: 200, color: L.brass, gloss: 0.95, creases: [2], layer: 2 });
    const top = 22 + 79;
    w.cylinder({ at: [0, 0, top - 1], turn: T, r: 15, h: 5, color: L.brass, gloss: 0.7, layer: 3 });
    w.cylinder({ at: [0, 0, top + 2], r: 6.5, h: 22, color: L.steel, gloss: 0.5, layer: 4 });
    w.lathe({ at: [0, 0, top + 15 - 11 * down], profile: [[7, 0], [17, 2.5], [19, 7], [16, 11.5], [8, 14], [0.1, 14.6]], n: 60, color: L.steel, gloss: 0.9, creases: [2], layer: 5 });
    w.done();
    // the light of a window on the brass
    g.with({ rot: (tilt * Math.PI) / 180 }, () => g.line(Array.from({ length: 17 }, (_, i) => { const a = -2.62 + i * 0.05; return [84 * Math.cos(a), -34 + 62 * Math.sin(a)]; }), { stroke: "#fff3cf", thick: 6.5, cap: "round", alpha: 0.75 }));
    // the sound goes out on both sides, a wave for each ring
    for (const r of RINGS) for (const m of [r, r - LONG]) { const d = t - m; if (d < 0 || d > 1.4) continue; for (const k of [0, 1, 2]) { const u = clamp((d - k * 0.13) / 0.95); if (u <= 0 || u >= 1) continue; const R = lerp(121, 166, 1 - (1 - u) ** 1.7) - k * 2, half = 0.42; for (const side of [0, Math.PI]) g.arc([0, -58], R, side - half, side + half, { stroke: L.cream, thick: 4.2 * (1 - u * 0.5), cap: "round", alpha: Math.min(1, u * 9) * (1 - u) ** 0.9 }); } }
  },
};
export default { name: "Requests", line: "Which field should\nbe drawn next?", study, look, move: { length: LONG, seam: 0, at: "tl", zoom: 1, shift: [0, 0] } };
