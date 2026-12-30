// A laser printer as one solid scene that turns, comes closer and is cut open. Everything on the drum and on the sheet is read from one grid of charge (see _laser-printer.mjs):
// a cell under the light loses its electrons, a cell without electrons takes powder, and powder goes where the stronger charge pulls it.
// The only clock is the drum: a is the angle of its first letter, and it only ever goes down.
import { TAU, clamp, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import volt from "../electricity/look.mjs";
import { finger, plus } from "./parts.mjs";
import { AT, CELL, COLS, HALF, OUTLINE, PAPER, POWDER, R, REACH, STEP, balls, bar, col, eye, lit, on, onPaper, rod, rub } from "./_laser-printer.mjs";

// The letters on this run of paper, in rows behind the first. The rollers arrive one by one, so the first two never get powder.
const LETTERS = [0, 89, 118, 160, 266], LAST = 266, RUN = 142, LASTS = 5, at = (k, angle) => angle - LETTERS[k] * STEP, SKIPPED = [22, 50]; // rows that passed before the charging roller came down
const FAR = 1e3, HIGH = onPaper(-358), REST = [118, -34], TRACK = [[128, -70], [18, 22], [-34, 6], [20, -14], [92, -44]]; // where the finger waits, and the way it rubs in the story: [x, height above the middle of the letter]
const MIRROR = [-60, -120, 270], BAR = 24, DEV = 34, CHG = 20, PULL = 34, HOT = 30;
const BUTTONS = ["all", "dark", "loose", "cold"], stroll = (u) => { let l = u * 4, k = Math.min(3, Math.floor(l)); l -= k; return [0, 1].map((n) => lerp(TRACK[k][n], TRACK[k + 1][n], smooth(l))); };
const mem = { was: { light: 1, pull: 1, heat: 1 }, moved: null, last: null, busy: false }; // what the last print was made with, and what the finger has done to it since

const DARKNESS = { room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] };
export default {
  ask: "How does a printer draw with light and end up with black letters?",
  live: true, still: 1.02,
  opening: { a: at(0, 39.4), yaw: 27, pitch: 30, cut: 0, see: 1, chg: 0, beam: 1, mir: 1, dev: 0, pull: 0, fuse: 0, blade: 0, lift: 0, fin: 0, q: 0, fx: REST[0], fz: REST[1], light: 1, roll: 1, heat: 1 },
  frame: [-252, -224, 505, 316], tall: [-150, -240, 240, 500],
  title: { set: {}, frame: [-252, -234, 505, 316], tall: [-142, -318, 220, 476], at: "tr", ...DARKNESS },
  beats: [
    { say: "A drum turns in the dark. In this printer, a roller gives its skin a negative charge. The yellow beads stand for that charge.", at: "bl", set: { a: -161, chg: 1, beam: 0, yaw: 24, pitch: 27 }, frame: [-195, -143, 420, 263], tall: [-90, -150, 160, 340], ...DARKNESS },
    { say: "In the dark, the skin holds its charge. Light makes it conduct electricity, so where the beam lands the charge is soon gone.", at: "br", set: { a: at(1, 76), chg: 1, yaw: 90, pitch: 0, cut: 1 }, frame: [-62, -114, 76, 48], tall: [-50, -122, 42, 88], ...DARKNESS },
    { say: "A spinning mirror sweeps a laser beam along the drum, line after line. The beam blinks on and off as it goes.", at: "tr", set: { a: at(1, 56), chg: 1, yaw: 30, pitch: 26 }, frame: [-235, -236, 440, 275], tall: [-142, -290, 215, 440], ...DARKNESS },
    { say: "The letter is there,\nand nobody can see it.", size: "l", at: "bl", set: { a: at(1, 26), chg: 1, beam: 0, see: 0, yaw: 20, pitch: 24 }, frame: [-190, -106, 380, 238], tall: [-90, -120, 180, 280], ...DARKNESS },
    { say: "A second roller brings black powder, called toner. It is charged minus too, so the drum pushes it away, except where the light has been.", at: "br", set: { a: at(2, 40), chg: 1, dev: 1, yaw: 90, pitch: 0, cut: 1 }, frame: [-121, -96, 92, 57.5], tall: [-108, -102, 48, 100], ...DARKNESS },
    { say: "Now the letter shows, back to front.", at: "bl", set: { a: at(2, -20), chg: 1, dev: 1, beam: 0, see: 0, yaw: 20, pitch: -8 }, frame: [-190, -106, 380, 238], tall: [-94, -122, 126, 268], ...DARKNESS },
    { say: "Paper rises behind the drum, and behind the paper runs a roller charged plus. Plus pulls minus, so the powder leaves the drum for the paper.", at: "r", set: { a: at(2, -296), chg: 1, dev: 1, pull: 1, yaw: 50, pitch: 16 }, frame: [-225, -315, 700, 438], tall: [-110, -330, 350, 560], ...DARKNESS },
    { say: "It is only powder lying on paper. A finger wipes it off.", at: "tl", on: "shell", set: { a: at(2, -332), chg: 1, dev: 1, pull: 1, blade: 1, beam: 0, mir: 0, yaw: 18, pitch: 10, fin: 1, q: 1 }, frame: [-126, -372, 292, 183], tall: [-62, -418, 205, 400], ...DARKNESS },
    { say: "The powder is mostly plastic. Two rollers squeeze the sheet, one of them hot, and the grains melt in among the fibers.", at: "r", set: { a: at(3, -278.4), chg: 1, dev: 1, pull: 1, blade: 1, fuse: 1, beam: 0, yaw: 90, pitch: 0, cut: 1, q: 1 }, frame: [71, -203, 58, 36], tall: [83, -207, 36, 66], ...DARKNESS },
    { say: "Light took the charge away in the shape of the page, and the powder went where the charge was gone. A blade wipes the drum clean, and it starts again.", at: "l", set: { a: at(4, -8), chg: 1, dev: 1, pull: 1, fuse: 1, blade: 1, yaw: 52, pitch: 14, q: 1 }, frame: [-192, -385, 462, 500], tall: [-150, -392, 370, 560] },
  ],
  play: { say: "Print the letter, then leave out one step at a time. Find the one that lets you smear the page.", at: "l", buttons: "left", set: { a: at(4, -358), yaw: 32, pitch: 14, lift: 1, fin: 1 }, frame: [-190, -400, 440, 498], tall: [-140, -412, 330, 545] },
  handles: [{ keys: ["fx", "fz"], ranges: [[-105, 135], [-62, 62]], label: ["Finger on the sheet, left and right", "Finger on the sheet, up and down"], from: 11, keeps: true,
    at: (s) => { const v = eye(s); return v.p(s.fx, PAPER, HIGH + s.fz); }, drag: (p, s) => { const v = eye(s), x = (p[0] - PAPER * v.sa) / v.ca; return { fx: x, fz: (x * v.sa * v.sb - PAPER * v.ca * v.sb - p[1]) / v.cb - HIGH }; },
    value: (s) => (s.light < 0.5 || s.roll < 0.5 ? "The sheet is white, and nothing comes off" : s.heat < 0.5 ? "The powder is loose and comes along with the finger" : "The letter has melted into the paper and stays where it is") }],
  buttons: [
    { name: "all", label: "Every step", from: 11, lasts: LASTS, set: { light: 1, roll: 1, heat: 1, fx: REST[0], fz: REST[1] }, says: "A black S on the sheet, melted into the paper" },
    { name: "dark", label: "No light", from: 11, lasts: LASTS, set: { light: 0, roll: 1, heat: 1, fx: REST[0], fz: REST[1] }, says: "A white sheet. The drum kept all its charge and took no powder" },
    { name: "loose", label: "No paper roller", from: 11, lasts: LASTS, set: { light: 1, roll: 0, heat: 1, fx: REST[0], fz: REST[1] }, says: "A white sheet. The black letter is still on the drum" },
    { name: "cold", label: "No heat", from: 11, lasts: LASTS, set: { light: 1, roll: 1, heat: 0, fx: REST[0], fz: REST[1] }, says: "A black S on the sheet, and the powder is still loose" },
  ],
  thumb: 0, strip: [2, 5, 6, 7],
  draw(g, s, env) {
    const { look: K, px, t } = env, v = eye(s), deep = phase(s.yaw, 74, 89), end = lerp(HALF, 2.5, phase(s.cut, 0, 0.6)), stub = 26 * (1 - s.cut), TEAL = mix(mix(K.board, K.charge, 0.24), K.silicon, 0.16), INK = shade(K.graphite, -0.45), RED = mix(K.coral, volt.vermilion, 0.6);
    const bead = { color: volt.charge, edge: K.edge, light: mix(volt.charge, K.ink, 0.75), sign: 1 }, dust = { color: INK, edge: K.edge, light: mix(K.graphite, K.silicon, 0.4) };
    // ---- the print that is running, if one is
    const u = env.hands ? Math.min(...BUTTONS.map((b) => env.since?.[b] ?? Infinity)) : Infinity, busy = u < LASTS, now = { light: s.light > 0.5, pull: s.roll > 0.5, heat: s.heat > 0.5 }, gone = busy ? RUN * STEP * lerp(u / LASTS, smooth(u / LASTS), 0.6) : 0, a = s.a - gone;
    const count = env.since?.presses; if (env.still && count != null && count !== mem.count) { mem.moved = null; mem.last = REST; } if (count != null) mem.count = count; // without motion a print is there at once, and it starts clean
    if (!busy) { if (mem.busy || !env.hands) mem.moved = null; mem.was = now; } mem.busy = busy;
    const full = { light: true, pull: true, heat: true }, letters = LETTERS.map((o, k) => ({ o, k, ...(k === 4 ? (busy ? mem.was : now) : full), ...(k === 2 ? { heat: false } : {}), powder: k > 1 })); if (busy) letters.push({ o: LAST + RUN, k: 5, ...now, powder: true });
    for (const l of letters) { l.mid = a + l.o * STEP; l.out = l.pull ? AT.paper : l.k === 4 && busy && now.pull ? AT.paper - 360 : -Infinity; }
    const D = on(AT.powder, R + 8.5 + DEV);
    // ---- the grid: one row of the skin after the other, from the roller at the top, down the front and up the back
    const left = letters.find((l) => l.powder && l.light && l.out < -400), near = [], rows = [], drumNear = [], drumRest = [], fly = [], cutCol = (n) => clamp(Math.floor((end - 1) / CELL + COLS / 2 - 0.25 - 0.5 * (n & 1)), 0, COLS - 1), width = lerp(1, 4.2, deep), bare = {};
    for (let n = Math.ceil((AT.charge - 360 - a) / STEP); a + n * STEP <= AT.charge; n++) {
      const ang = a + n * STEP, f = v.facing(ang), c1 = cutCol(n), L = letters.find((l) => l.light && Math.abs(n - l.o) <= REACH), skipped = n > SKIPPED[0] && n < SKIPPED[1], w = (AT.beam - ang) / STEP + 1, m = clamp((AT.charge - ang) / 3); if (skipped) continue; const even = [], odd = []; rows.push([f, even], [f + 1e-4, odd]);
      // beads behind the powder roller are left out: nobody can see them
      const b = on(ang), up = on(v.front + 90, 1), to = on(v.front, 1), sight = ((D[0] - b[0]) * to[0] + (D[1] - b[1]) * to[1]) * v.sa * v.cb / Math.max(0.1, v.facing(v.front)) ** 2, behind = s.dev === 1 && !deep && Math.abs((b[0] - D[0]) * up[0] + (b[1] - D[1]) * up[1]) < DEV - 3;
      for (let c = f > -0.03 ? 0 : c1; c <= c1; c++) {
        if (left && lit(n - 112 - left.o, n, c)) continue; const x = col(c, n); if (behind && x + sight > 12 - HALF && x + sight < end - 12) continue; const xf = c / COLS, close = c === c1, show = close ? 1 : clamp((f + 0.03) / 0.07) * clamp((end - x) / 3); let d = 0; if (L && w > xf && lit(n - L.o, n, c)) d = clamp((w - xf) / width); if (close) bare[n] = d;
        const k = 2.05 * show * m * clamp(s.see * 1.5 - 0.5 * xf); if (k <= 0.05 || d >= 1) continue;
        const [y, z] = on(ang, R + 1.6 - 3 * d * (1 - deep)), q = v.p(x, y, z); (close ? near : c & 1 ? odd : even).push([q[0], q[1], k * (1 - d)]); // the charge fades where it sits: the skin has begun to conduct
      }
    }
    // ---- the powder: over the gap from its roller, around with the drum, then on the sheet
    const sheet = [], sheetNear = [];
    for (const l of letters) if (l.powder && l.light) for (const q of POWDER[l.o & 1]) {
      const ang = l.mid + (q.row * CELL + q.d) / CELL * STEP; if (ang > AT.powder + 12) continue; const close = q.c === cutCol(q.row + l.o), show = close && deep ? 1 : clamp((end - q.x + 1) / 2) * (1 - deep); if (show <= 0.03 && ang >= l.out) continue;
      if (ang < l.out) { const z = onPaper(ang) + (l.out < -400 ? -TAU * R : 0); if (z > 460) continue; const far = !!l.heat && s.fuse > 0.5 ? phase(z, AT.fuse - 5, AT.fuse + 5) : 0; if (deep && Math.abs(q.c - cutCol(q.row + l.o)) < 3) sheetNear.push([q, z, far, l]); if (deep < 1 && far < 0.5 && show > 0.03) sheet.push([q, z, far, l]); continue; }
      const turned = ang < AT.charge - 360 ? ang + 360 : ang, f = v.facing(turned); if (f < 0 && !close) continue; const h = clamp((AT.powder + 4 - ang + 6 * (q.h - 0.5)) / 8); if (h <= 0) continue;
      const home = on(turned, R + 0.8 + 1.7 * q.up), roll = ((AT.powder - ang) * R) / DEV, from = [0, 1].map((n) => D[n] + (n ? -1 : 1) * 0 + (DEV + 1.6) * [Math.cos((AT.powder + roll) * (TAU / 360)), -Math.sin((AT.powder + roll) * (TAU / 360))][n]), y = lerp(from[0], home[0], h), z = lerp(from[1], home[1], h), p = v.p(q.x, y, z);
      if (h < 1 && !close && !deep) continue; (h < 1 ? fly : close ? drumNear : drumRest).push([p[0], p[1], q.r * show * (close ? 1 : clamp(f / 0.08))]);
    }
    // ---- painting, from the back to the front
    g.flood(K.ground); g.glow(v.p(-40, 0, 60), 460, mix(K.ground, K.silicon, 0.34), 0.5);
    const slide = (k) => 1 - k, back = lerp(1.6, 5, deep), arm = (o) => ({ x0: -HALF, x1: end, ...o }), axle = (y, z, r) => { if (stub > 0.5) rod(g, v, K, { y, z, r, x0: -HALF - stub, x1: -HALF, color: K.silicon, gloss: 0.7 }); return () => rod(g, v, K, { y, z, r, x0: end, x1: end + stub, color: K.silicon, gloss: 0.7 }); };
    if (s.pull * s.roll > 0.001) { const there = s.pull * clamp(s.roll), y = PAPER + back + PULL + 420 * slide(there), z = -120 * slide(there), on2 = clamp(s.roll), hub = axle(y, z, 9); rod(g, v, K, arm({ y, z, r: PULL, color: mix(K.skin, K.graphite, 0.45), gloss: 0.12 }));
      for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { const b = ((i * 30 + a * (R / PULL)) % 360) - 180, x = end - 6 - j * 17; if (j && deep > 0.5) break; if (v.facing(b) < 0.06 && j) continue; const [cy, cz] = on(b, PULL - (j ? 0 : 5)); plus(g, K, v.p(j ? x : end, y + cy, z + cz), 4.4, { k: on2 * clamp(s.pull * 3 - 2) }); } hub(); }
    if (s.fuse > 0) { const y = PAPER + back + HOT + 520 * slide(s.fuse), hub = axle(y, AT.fuse, 8); rod(g, v, K, arm({ y, z: AT.fuse, r: HOT, color: mix(K.graphite, K.silicon, 0.34), gloss: 0.2, end: g.radial(v.p(end, y, AT.fuse), HOT, [[0, mix(K.graphite, K.silicon, 0.16)], [0.8, mix(K.graphite, K.silicon, 0.24)], [1, mix(K.graphite, K.silicon, 0.36)]]) })); hub(); }
    this.sheet(g, s, env, { v, K, a, end, back, deep, sheet, sheetNear, dust, letters });
    const hot = (k) => { if (k <= 0) return; const y = PAPER - HOT - 420 * slide(k), z = AT.fuse + 420 * slide(k), h = clamp(s.heat), warm = mix(K.silicon, mix(K.coral, K.copper, 0.35), 0.25 + 0.75 * h); axle(y, z, 8); if (h > 0) g.glow(v.p(end * 0.4, y, z), 90, K.coral, 0.3 * h * k); rod(g, v, K, arm({ y, z, r: HOT, color: warm, gloss: 0.6, end: g.radial(v.p(end, y, z), HOT, [[0.8, mix(warm, K.ink, 0.3 * h)], [0.9, warm], [1, shade(warm, -0.2)]]) }));
      const ring = (r, o) => g.poly(range(180, (i) => { const [c, d] = on(i * 2, r); return v.p(end, y + c, z + d); }), o); ring(HOT - 5, { fill: shade(K.graphite, -0.3), stroke: K.edge, width: 1 }); g.with({ alpha: h }, () => g.glow(v.p(end, y, z), 24, K.coral, 0.9)); ring(6, { fill: g.radial(v.p(end, y, z), 6, [[0, mix(K.graphite, mix(K.coral, K.ink, 0.9), h)], [0.5, mix(K.graphite, mix(K.coral, K.ink, 0.62), h)], [1, mix(K.graphite, mix(K.coral, K.ink, 0.2), h)]]), stroke: K.edge, width: 1 }); };
    hot(s.fuse);
    if (s.blade > 0) { const o = [6 * s.lift, 10 * s.lift], far = 700 * (1 - s.blade), go = (l) => l.map(([y, z]) => [y + o[0], z + o[1]]); bar(g, v, K, go([[77, 64.6], [79.5, 64.6], [92, 106], [88, 107]]), -HALF - far, end - far, K.copper); bar(g, v, K, go([[74, 104], [97, 104], [97, 140], [74, 140]]), -HALF - far, end - far, mix(K.graphite, K.silicon, 0.4)); }
    const charger = () => { if (s.chg <= 0) return; const [y, z] = on(AT.charge, R + 2.6 + CHG), up = 420 * (1 - phase(s.chg, 0, 0.42)), hub = axle(y, z + up, 7); rod(g, v, K, arm({ y, z: z + up, r: CHG, color: mix(K.graphite, K.silicon, 0.26), gloss: 0.35, end: mix(K.graphite, K.silicon, 0.16) }));
      const list = [], n = 22, turn = (-(a - AT.charge) * R) / CHG; for (let i = 0; i < n; i++) { const b = (i * 360) / n + turn, f = v.facing(b), [cy, cz] = on(b, CHG + 1.4); for (let c = f > 0.04 ? 0 : cutCol(i); c <= cutCol(i); c++) { const x = col(c, i), last = c === cutCol(i), q = v.p(x, y + cy, z + up + cz); if (last || !deep) list.push([...q, 1.8 * clamp(s.see * 1.5 - (0.5 * c) / COLS) * (last ? 1 : clamp((end - x) / 3))]); } } balls(g, list.filter((q) => q[2] > 0.05), bead); hub(); };
    if (v.facing(AT.charge) < 0) charger();
    // the drum: a tube of metal with a skin that only light can open
    rod(g, v, K, { y: 0, z: 0, r: R, x0: -HALF, x1: end, color: shade(TEAL, -0.12), gloss: 0.42, end: shade(TEAL, -0.05), edge: 1.5 });
    const hoop = (r, o, x = end) => g.poly(range(120, (i) => v.p(x, ...on(i * 3, r))), o); hoop(R - 5, { fill: mix(K.silicon, K.ink, 0.12), stroke: K.edge, width: 1.1 }); hoop(R - 18, { fill: mix(K.ground, K.edge, 0.55), stroke: K.edge, width: 1.1 });
    g.with({ clip: range(120, (i) => v.p(end, ...on(i * 3, R - 18))), alpha: 1 - deep }, () => hoop(R - 18, { fill: mix(K.ground, K.edge, 0.25) }, end - 60));
    balls(g, drumRest, dust); rows.sort((p, q) => p[0] - q[0]); for (const [, l] of rows) balls(g, l, { ...bead, a: 1 - deep }); balls(g, near, bead); this.grains(g, drumNear, dust, bead);
    if (v.facing(AT.charge) >= 0) charger();
    this.light(g, s, env, { v, K, a, end, letters, RED, deep });
    if (s.dev > 0) this.powderRoller(g, s, env, { v, K, a, end, deep, dust, bead, bare, axle, INK, D });
    this.grains(g, fly, dust, bead);
    this.mirror(g, s, env, { v, K, RED, deep });
    if (s.fin > 0.01) { const mid = env.hands ? HIGH : onPaper(letters[2].mid), [x, z] = env.hands ? [s.fx, s.fz] : stroll(s.q), away = 1 - s.fin, p = v.p(x, PAPER, mid + z); finger(g, K, { tip: [p[0] + 800 * away, p[1] + 420 * away], angle: 0.72, k: 2.5, press: 0.5 }); }
  },
  /** The sheet, and what lies on it. */
  sheet(g, s, env, { v, K, a, end, back, deep, sheet, sheetNear, dust, letters }) {
    const top = env.hands ? FAR : Math.min(FAR, onPaper(letters[2].mid) + 136), x1 = Math.min(180, end), x0 = -180, lo = -560; if (top < lo + 5) return;
    const face = [v.p(x0, PAPER, lo), v.p(x1, PAPER, lo), v.p(x1, PAPER, top), v.p(x0, PAPER, top)], paper = K.shell;
    g.poly([v.p(x1, PAPER, lo), v.p(x1, PAPER + back, lo), v.p(x1, PAPER + back, top), v.p(x1, PAPER, top)], { fill: shade(paper, deep > 0 ? -0.1 : -0.3), stroke: K.edge, width: 1 });
    if (deep > 0) g.with({ alpha: deep }, () => { for (let i = 0; i < 9; i++) { const f = (i + 0.5) / 9; g.line(range(220, (j) => { const z = AT.fuse - 55 + j / 2; return v.p(x1, PAPER + back * clamp(f + 0.13 * Math.sin(z * (0.23 + 0.05 * hash(i, 2)) + i * 2.1) + 0.05 * Math.sin(z * 1.1 + i), 0.03, 0.97), z); }), { stroke: shade(paper, i % 2 ? -0.32 : 0.35), thick: 0.34 + 0.2 * hash(i, 5), alpha: 0.75 }); } });
    if (v.ca > 0.001) g.poly(face, { fill: g.linear(v.p(0, PAPER, 90), v.p(0, PAPER, 400), [[0, shade(paper, -0.34)], [0.3, shade(paper, -0.1)], [0.7, paper], [1, shade(paper, 0.12)]]), stroke: K.edge, width: 1.2 });
    // what a finger has moved
    const L2 = letters[2], held = env.hands ? 4 : 2; let moved = null;
    if (!env.hands && s.q > 0) { moved = new Float32Array(2 * POWDER[0].length); const mid = onPaper(L2.mid); let p = TRACK[0]; for (let i = 1; i <= 40 * s.q + 0.999; i++) { const n = stroll(Math.min(s.q, i / 40)); rub(moved, POWDER[L2.o & 1], mid, [p[0], mid + p[1]], [n[0], mid + n[1]]); p = n; } }
    if (env.hands) { const L4 = letters[4], mid = onPaper(L4.mid), here = [s.fx, s.fz]; if (!mem.busy) { mem.moved ??= new Float32Array(2 * POWDER[0].length); mem.last ??= REST; if (L4.light && L4.pull && !L4.heat) rub(mem.moved, POWDER[L4.o & 1], mid, [mem.last[0], mid + mem.last[1]], [here[0], mid + here[1]]); } mem.last = here; moved = mem.moved; }
    const place = (list, k) => list.map(([q, z, , l]) => { const j = moved && l.k === held ? q.s0 ?? (q.s0 = POWDER[l.o & 1].indexOf(q)) : -1, dx = j < 0 ? 0 : moved[2 * j], dz = j < 0 ? 0 : moved[2 * j + 1]; return [...v.p(q.x + dx, PAPER - 0.4, z + dz), q.r * k * clamp((end - q.x + 1) / 2)]; });
    if (v.ca > 0.001) { balls(g, place(sheet, 1 - 0.999 * deep), dust);
      for (const l of letters) if (l.powder && l.light && l.heat && l.out > -400 && s.fuse > 0.5) { const mid = onPaper(l.mid); if (mid < 60 || mid > 460) continue; g.with({ clip: [v.p(x0, PAPER, AT.fuse), v.p(x1, PAPER, AT.fuse), v.p(x1, PAPER, 900), v.p(x0, PAPER, 900)] }, () => g.poly(OUTLINE.map(([x, y]) => v.p(x, PAPER, mid - y)), { fill: dust.color, alpha: clamp((s.fuse - 0.5) * 8) })); } }
    this.squeezed(g, s, { v, K, end, deep, dust, list: sheetNear });
  },
  /** Cut through the letter on the sheet. The gap between the hot roller and the paper decides how flat a grain is. Once melted it stays flat, and some of it lies in the fibers. */
  squeezed(g, s, { v, K, end, deep, dust, list }) {
    for (const [q, z, m] of list) { const d = z - AT.fuse, gap = lerp(9, HOT - Math.sqrt(Math.max(0, HOT * HOT - d * d)), phase(s.fuse, 0.6, 1)), r = q.r * 1.15 * deep, floor = Math.floor(3 * hash(q.s, 9)), pile = d < 0 ? Math.min(6.6, gap) : 0.5, thin = Math.max(0.36, Math.min(r, pile / 5)) + 0.45 * m * hash(q.s, 11), flat = 1 - thin / r, y = PAPER + 0.9 * m * hash(q.s, 6) ** 2 - (floor + 0.5) * (pile / 3.1), p = v.p(end, y, z + 1.6 * (hash(q.s, 5) - 0.5));
      g.ellipse(p, thin, r * (1 + 0.7 * flat), { fill: d < 0 && flat < 0.7 ? g.radial(p, r * 1.2, [[0, mix(dust.color, K.silicon, 0.5)], [0.55, mix(dust.color, K.graphite, 0.5)], [1, dust.color]], [p[0] - thin * 0.4, p[1] - r * 0.5]) : dust.color, stroke: d < 0 && flat < 0.7 ? K.edge : null, width: 1 }); }
  },
  /** Powder seen close: every grain carries a minus of its own. */
  grains(g, list, dust, bead) { balls(g, list, dust); if (list.length && list[0][2] / g.px > 6) balls(g, list.map(([x, y, r]) => [x, y, r * 0.4]), bead); },
  powderRoller(g, s, env, { v, K, a, end, deep, dust, bead, bare, axle, INK, D }) {
    const k = 1 - s.dev, y = D[0] - 90 * k, z = D[1] + 560 * k, hub = axle(y, z, 10); rod(g, v, K, { y, z, r: DEV, x0: -HALF, x1: end, color: mix(K.graphite, K.silicon, 0.4), gloss: 0.4, end: mix(K.graphite, K.silicon, 0.5) });
    const spin = -(a - AT.powder) * (R / DEV), list = [], ring = [];
    if (v.ca > 0.01) for (let i = 0; i < 1500; i++) { const b = hash(i, 1) * 360 + spin, f = v.facing(b); if (f < 0.03) continue; const x = lerp(-HALF + 2, HALF - 2, hash(i, 2)); if (x > end - 2) continue; const [c, d] = on(b, DEV + 0.6); list.push([...v.p(x, y + c, z + d), 1.3 + 0.5 * hash(i, 3)]); }
    balls(g, list, { ...dust, a: 1 - deep });
    for (const j of [0, 1]) for (let i = 0; i < 80; i++) { const b = (((i + j / 2) * 4.5 + spin) % 360) + (j ? 1 : 0), rel = ((((AT.powder + 180 - b) % 360) + 540) % 360) - 180, ang = AT.powder + (rel * DEV) / R, n = Math.round((ang - a) / STEP), open = bare[n] > 0.9; const left = j && open && Math.abs(rel) < 60 ? 1 - smooth(clamp((AT.powder + 7 - ang) / 1.6)) : 1; if (left < 0.03) continue; // these have gone over
      const near = clamp(1 - Math.abs(rel) / 40), hop = j && deep ? near * 1.5 * Math.max(0, Math.sin(env.t * 3.1 + i * 2.4)) ** 2 : 0, [c, d] = on(b, DEV + 1.2 + 2.3 * j + hop); ring.push([...v.p(end, y + c, z + d), (1.2 + 0.35 * hash(i, 4 + j)) * left]); }
    this.grains(g, ring, dust, bead); hub();
  },
  /** The way of the beam, worked out from the angle of the facet it meets: a six-sided mirror turns, and the light turns twice as far. */
  way({ v, end }, s, t) {
    const hit = on(AT.beam, R + 0.5), mx = MIRROR[0] - 420 * (1 - s.mir), L = Math.hypot(hit[0] - MIRROR[1], hit[1] - MIRROR[2]), q = [(hit[0] - MIRROR[1]) / L, (hit[1] - MIRROR[2]) / L], up = [q[1], -q[0]], P = ([e, f], h = 0) => v.p(mx + e, MIRROR[1] + q[0] * f + up[0] * h, MIRROR[2] + q[1] * f + up[1] * h);
    const beta = 1.32, home = -beta / 2, rho = ((((t * 0.5) % 1) * 60 - 30) * TAU) / 360, dir = (b) => [Math.sin(b), Math.cos(b)], C = dir(home).map((c) => -c * BAR * 0.866), n = dir(home + rho);
    return { hit, q, up, P, C, turn: home + rho, F: [0, 1].map((i) => C[i] + n[i] * BAR * 0.866), lamp: [-Math.sin(beta) * 150, Math.cos(beta) * 150], x: mx + Math.tan(2 * rho) * L, inside: Math.abs(2 * rho) < 1.3, ends: [v.p(-HALF, ...hit), v.p(Math.min(end, HALF), ...hit)] };
  },
  light(g, s, env, { v, K, a, end, letters, RED, deep }) {
    const show = clamp(s.beam * 5) * s.light; if (show <= 0) return; const { hit, P, F, x, inside, ends } = this.way({ v, end }, s, env.t);
    if (deep < 1) { const row = Math.round((AT.beam - a) / STEP), L = letters.find((l) => Math.abs(row - l.o) <= REACH), c = Math.round(x / CELL + COLS / 2 - 0.25 - 0.5 * (row & 1)), S = v.p(x, ...hit);
      g.with({ alpha: show * (1 - deep) }, () => { g.poly([P(F), ...ends], { fill: RED, alpha: 0.1, blend: "screen" }); g.beam(ends, RED, { thick: 1.5, glow: 1.6, alpha: 0.95 });
        if (inside && L && L.light && lit(row - L.o, row, c)) { g.beam([P(F), S], RED, { thick: 1.8, glow: 1.8 }); g.glow(S, 20, mix(RED, K.ink, 0.35), 0.9); g.circle(S, 1.8, { fill: mix(RED, K.ink, 0.75) }); } }); }
    if (deep > 0) { const from = v.p(end, MIRROR[1], MIRROR[2]), to = v.p(end, ...on(AT.beam, R)), d = [to[0] - from[0], to[1] - from[1]], l = Math.hypot(...d), w = [-d[1] / l, d[0] / l], half = 6.5, e = (k, o) => [to[0] + w[0] * k + (d[0] / l) * o, to[1] + w[1] * k + (d[1] / l) * o], far = (k) => [from[0] + w[0] * k, from[1] + w[1] * k];
      g.with({ alpha: deep * show, blend: "screen" }, () => g.poly([far(-half), far(half), e(half, 0.6), ...range(9, (i) => e(half * (1 - i / 4), 0.6 + 5 * Math.sin((i / 8) * Math.PI))), e(-half, 0.6)], { fill: g.linear(e(-half, 0), e(half, 0), [[0, alpha(RED, 0)], [0.3, alpha(RED, 0.42)], [0.5, alpha(mix(RED, K.ink, 0.45), 0.8)], [0.7, alpha(RED, 0.42)], [1, alpha(RED, 0)]]) })); g.glow(to, 13, mix(RED, K.ink, 0.25), 0.6 * deep * show); }
  },
  mirror(g, s, env, { v, K, RED, deep }) {
    if (deep >= 1 || s.mir <= 0) return; const { q, up, P, C, F, turn, lamp } = this.way({ v, end: HALF }, s, env.t), show = clamp(s.beam * 5) * s.light;
    const wall = (h) => range(6, (i) => { const w = turn + ((i + 0.5) * TAU) / 6; return P([C[0] + BAR * Math.sin(w), C[1] + BAR * Math.cos(w)], h); }), lo = wall(-8), hi = wall(8), over = v.tone([0, up[0], up[1]]).v > 0, A = P(lamp.map((e) => e * 1.5)), B = P(lamp.map((e) => e * 0.72));
    g.with({ alpha: 1 - deep }, () => {
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]), e = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], tube = (k, w) => [A[0] + e[0] * k - e[1] * w, A[1] + e[1] * k + e[0] * w]; g.poly([tube(0, -9), tube(l, -9), tube(l, 9), tube(0, 9)], { fill: g.linear(tube(0, -9), tube(0, 9), [[0, shade(K.silicon, -0.2)], [0.25, K.silicon], [0.45, mix(K.graphite, K.silicon, 0.5)], [1, mix(K.graphite, K.silicon, 0.2)]]), stroke: K.edge, width: 1.3 }); g.poly([tube(l, -5), tube(l + 6, -5), tube(l + 6, 5), tube(l, 5)], { fill: K.copper, stroke: K.edge, width: 1.1 });
      if (show > 0) g.beam([B, P(F)], RED, { thick: 1.6, glow: 1.6, alpha: show });
      g.poly(over ? lo : hi, { fill: shade(K.silicon, -0.4), stroke: K.edge, width: 1.1 });
      for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, w = turn + ((i + 1) * TAU) / 6, f = v.tone([Math.sin(w), q[0] * Math.cos(w), q[1] * Math.cos(w)], 14); if (f.v > 0) g.poly([lo[i], lo[j], hi[j], hi[i]], { fill: mix(shade(K.silicon, f.d * 0.5 - 0.25), K.ink, 0.8 * f.h), stroke: K.edge, width: 1.1 }); }
      g.poly(over ? hi : lo, { fill: shade(K.silicon, 0.12), stroke: K.edge, width: 1.2 }); g.circle(P(C, over ? 8 : -8), 4.5, { fill: K.graphite, stroke: K.edge, width: 1 });
    });
  },
  notes: {
    answer: "A laser printer covers a drum with electric charge and wipes it off with light, in the shape of the page. Black powder with the same kind of charge is pushed away everywhere else, so it lands only where the light has been. A charged roller pulls the powder onto the paper, and a hot one melts it in.",
    meet: [
      ["Photocopiers", "The same drum came first in copiers. Light bounced off the original did the drawing, and in 1969 Gary Starkweather at Xerox had the idea of drawing with a laser instead."],
      ["A mark that comes back", "A scratch on the drum prints once in every turn. In some HP printers that is every 94 millimeters, about three times on one sheet."],
      ["Printers without a laser", "An LED printer needs no sweeping beam and no turning mirror. A row of tiny lamps as wide as the page writes each line."],
      ["The other way around", "Some printers swap the two charges. Drum and powder are positive, and the roller behind the paper is negative. The picture comes out the same."],
      ["Powder on a sleeve", "Wash it off with cold water. Warm water softens the plastic, and it sticks to the cloth."],
    ],
    number: ["5 µm", "How wide a grain of the powder may be, in theory, to show the finest detail at 600 dots to the inch."],
    wrong: ["The laser burns the letters into the paper.", "The laser never touches the paper. It only takes charge off the drum, and the heat comes from a roller at the end."],
    about: { name: "Laser printing", wiki: "https://en.wikipedia.org/wiki/Laser_printing" }, see: ["electricity/static-charge", "optics/laser", "design/halftone", "materials/paper"],
  },
};
