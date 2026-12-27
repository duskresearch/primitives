import { lerp, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { setLine, ink, outline, pencil } from "./parts.mjs";

// From Mark Twain, Life on the Mississippi, 1883: a column about a river. A bar marks where a word may be broken with a hyphen.
const TEXT = "It seems safe to say that it is al|so the crook|ed|est riv|er in the world, since in one part of its jour|ney it uses up one thou|sand three hun|dred miles to cov|er the same ground that the crow would fly over in six hun|dred and sev|en|ty-|five. It dis|charges three times as much wa|ter as the St. Law|rence, twen|ty-|five times as much as the Rhine, and three hun|dred and thir|ty-|eight times as much as the Thames. No oth|er riv|er has so vast a drain|age-|ba|sin: it draws its wa|ter sup|ply from twen|ty-|eight States and Ter|ri|to|ries;";
const wide = (t) => (t ? setLine(t).w : 0), SP = setLine("a a").gaps[0].w, HY = wide("-"), LEAD = 130, U = 1010 / 26, NARROW = 26;
const UNITS = [], WORDS = TEXT.split(" ").map((w, wi) => { const bits = w.split("|"); return bits.map((t, fi) => { UNITS.push({ t, wi, first: fi === 0, last: fi === bits.length - 1, line: setLine(t), dash: !t.endsWith("-") }); return UNITS.length - 1; }); });
const HYPHEN = setLine("-");

const kept = new Map();
/** Fills lines n letters wide, one after another, the way a newspaper's typesetter does. hy: 1 lets long words break. */
function lay(n, hy) {
  const key = n + "/" + hy; if (kept.has(key)) return kept.get(key);
  const m = n * U, at = [], rows = []; let row = { gaps: 0, end: 0, n: 0 };
  const join = (ids) => wide(ids.map((i) => UNITS[i].t).join("")), close = () => { rows.push(row); row = { gaps: 0, end: 0, n: 0 }; };
  const put = (ids, x, dash) => { if (row.n) row.gaps++; ids.forEach((id, k) => { at[id] = { row: rows.length, x: x + join(ids.slice(0, k + 1)) - UNITS[id].line.w, gi: row.gaps, dash: dash && k === ids.length - 1 }; }); row.end = x + join(ids) + (dash ? HY : 0); row.n++; };
  for (const w of WORDS) {
    let ids = w;
    for (;;) {
      const x = row.n ? row.end + SP : 0; if (x + join(ids) <= m) { put(ids, x); break; }
      let k = 0; if (hy) for (let q = 1; q < ids.length; q++) if (x + join(ids.slice(0, q)) + (UNITS[ids[q - 1]].dash ? HY : 0) <= m) k = q;
      if (k) { put(ids.slice(0, k), x, UNITS[ids[k - 1]].dash); close(); ids = ids.slice(k); } else if (row.n) close(); else { put(ids, 0); break; }
    }
  }
  rows.push(row); rows.forEach((r, i) => { r.left = m - r.end; r.each = r.gaps && i < rows.length - 1 ? r.left / r.gaps : 0; });
  const out = { m, at, rows }; kept.set(key, out); return out;
}
/** Where every piece of text stands. The text is one long ribbon cut into rows, so when a row takes in more, the words slide along: out at the left edge, and in again at the right edge of the row above.
 *  s.n between two whole numbers of letters blends their settings. Hyphens arrive line by line from the top. */
function flow(s, squared) {
  const m = s.n * U, a = Math.floor(s.n + 1e-6), t = phase(s.n - a, 0.15, 0.85), top = lay(a, 0), all = [top, lay(a + 1, 0), lay(a, 1), lay(a + 1, 1)];
  const spots = UNITS.map((_, id) => {
    const q = (0.6 * top.at[id].row) / top.rows.length, h = phase(s.hy, q, q + 0.4), parts = all.map((L, i) => [L, [(1 - t) * (1 - h), t * (1 - h), (1 - t) * h, t * h][i]]).filter((v) => v[1] > 1e-6);
    let u = 0, dash = 0, lo = Infinity, hi = -Infinity; for (const [L, w] of parts) { const e = L.at[id], at = e.row + (e.x + e.gi * L.rows[e.row].each * squared(e.row)) / L.m; u += w * at; lo = Math.min(lo, at); hi = Math.max(hi, at); if (e.dash) dash += w; }
    return { u, dash, parts, moving: hi - lo > 1e-4 };
  });
  for (const q of spots) { q.row = Math.floor(q.u + 1e-6); q.x = (q.u - q.row) * m; q.y = q.row * LEAD; }
  return spots;
}
/** The longest river in a setting: how many lines it runs through. */
const river = (n, hy) => { const L = lay(n, hy), G = L.rows.map(() => []); UNITS.forEach((u, id) => { const a = L.at[id], b = L.at[id + 1]; if (!u.last || !b || a.row !== b.row) return; const each = L.rows[a.row].each; if ((SP + each) / SP > 1.95) { const x = a.x + a.gi * each + u.line.w; G[a.row].push([x, x + SP + each, 1]); } }); let best = 0; G.forEach((row, i) => row.forEach((q) => { for (const p of G[i - 1] ?? []) if (Math.min(p[1], q[1]) - Math.max(p[0], q[0]) > 12) q[2] = Math.max(q[2], p[2] + 1); best = Math.max(best, q[2]); })); return best; };
const riverSays = (n, hy) => { const k = river(n, hy); return k > 2 ? `the longest river runs through ${k} lines` : "no gaps line up into a river"; };
/** On a phone the camera backs away as the column widens, so its edge stays in reach. */
const away = (s, env) => (env?.tall ? Math.min(1, 1340 / (s.n * U + 110)) : 1);

const N = 6, MX = 2360, MY = N * LEAD, CAST = setLine("cover the same ground", { pairs: 0 }), M = NARROW * U; // the line that is followed, and the machine that sets it
const near = [-110, 1010, 1230, 1690];
export default {
  ask: "Why are some gaps so wide in a column with two straight edges?",
  opening: { n: NARROW, hy: 0, just: 1, cut: 1, river: 1, slips: 1, mach: 0, rise: 0, open: 0, aside: 0 },
  frame: [-150, -170, 1320, 1760], tall: [-90, -170, 1200, 1500],
  title: { room: [0.545, 0, 1, 1], frame: [-70, 1085, 1160, 1400], tall: [-90, 1190, 1190, 1420] },
  beats: [
    { say: "Words come in all lengths. A line is full when the next word will not fit, and what is left over is different every time.", at: "l", set: { just: 0, cut: 0, river: 0, mach: 1 }, frame: [-120, -150, 1240, 1180], tall: [-90, -170, 1200, 1500] },
    { say: "This line has three gaps. Cut its leftover into three equal slices, one for each gap, and the last word reaches the edge.", at: "bl", set: { just: 0, river: 0, mach: 1, open: 1 }, frame: [-90, MY - 190, 1200, 560], tall: [-60, MY - 520, 1130, 1000] },
    { say: "The Linotype, the machine that set newspapers for most of a century, did it with steel wedges, shown here in red. One hangs in every gap.", at: "l", set: { just: 0, river: 0, mach: 1, aside: 1 }, frame: [MX - 270, MY - 320, 1550, 1210], tall: [MX - 250, MY - 400, 1510, 1500] },
    { say: "A bar pushes the wedges up together. Every gap widens by the same amount until the line is tight between two jaws.", at: "br", set: { just: 0, river: 0, mach: 1, rise: 1, aside: 1 }, frame: [MX + 60, MY - 300, 1100, 600], tall: [MX + 330, MY - 620, 900, 1130] },
    { say: "Do that to every line and both edges stand straight.", at: "r", set: { river: 0, slips: 0 }, frame: [-150, -170, 1320, 1500], tall: [-90, -170, 1200, 1500] },
    { say: "The cost is in the gaps. Here the word hundred did not fit, so a third of the line was left over, with only two gaps to take it.", at: "bl", set: { river: 0, open: 1 }, frame: [-90, 13 * LEAD - 80, 1200, 540], tall: [-60, 12 * LEAD - 160, 1130, 900] },
    { say: "Wide gaps fall under one another and run together. Printers call it a river.", size: "l", at: "r", set: {}, frame: near, tall: [-70, 1300, 1150, 1420] },
    { say: "Let long words break with a hyphen, and many lines fill up further. Less is left over to share, so the gaps shrink and the river dries up.", at: "r", set: { hy: 1 }, frame: near, tall: [-70, 1300, 1150, 1420] },
  ],
  play: { say: "Pull the edge of the column and find the width that grows the longest river. Then shrink it with hyphens.", at: "l", set: { hy: 0 }, frame: [-150, -170, 2420, 2050], tall: [-90, -170, 1500, 2000] },
  handles: [{ key: "n", min: 17, max: 56, step: 1, glide: true, keeps: true, label: "Width of the column, in letters", from: 9, at: (s, env) => { const z = away(s, env); return [(s.n * U + 65) * z, 5 * LEAD * z]; }, value: (s) => `The column is ${Math.round(s.n)} letters wide, and ${riverSays(Math.round(s.n), s.hy > 0.5 ? 1 : 0)}` }],
  choices: true, buttons: [{ name: "hyphens", label: "With hyphens", from: 9, lasts: 1.2, set: { hy: 1 }, says: (s) => `Long words break at the edge, and ${riverSays(Math.round(s.n), 1)}` }, { name: "plain", label: "Without", from: 9, lasts: 1.2, set: { hy: 0 }, says: (s) => `Every word is whole again, and ${riverSays(Math.round(s.n), 0)}` }],
  thumb: 0, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look } = env, z = away(s, env), view = env.view.map((v) => v / z), m = s.n * U, main = lay(Math.round(s.n), 0);
    const aside = -340 * phase(s.aside, 0.4, 1);
    if (view[0] < m + 200 + aside) g.with({ at: [aside, 0], scale: z }, () => { // the column moves aside for the machine
      const squared = (row) => Math.max(phase(s.just, row * 0.018, row * 0.018 + 0.55), row === N && main.m === M && !s.hy ? s.cut : 0), spots = flow(s, squared);
      const floor = lerp(view[1], view[3], env.tall ? 0.86 : 0.82), seen = (y) => 1 - s.open * phase(y, floor - 45, floor), foot = lerp(view[3] + 50, floor, s.open); // open paper where the words stand
      // ruled edges of the column
      for (const x of [-65, m + 65]) g.line([[x, view[1] - 50], [x, foot]], { stroke: look.ink, width: 1.1 });
      if (s.just < 0.99) pencil(g, look, [m, -120], [m, Math.min(foot, (main.rows.length - 1) * LEAD + 40)], { width: 1.5, alpha: 1 - phase(s.just, 0.6, 0.98) });
      gaps(g, look, s, spots, m, seen);
      if (s.slips * (1 - s.river) > 0.004) leftovers(g, look, s, main, squared, m, seen);
      const set = (id, x, y) => { const u = UNITS[id], d = spots[id].dash; if (y < view[1] - 60 || y > view[3] + 100) return; ink(g, look, u.line, [x, y], { alpha: seen(y) }); if (d > 0.004) ink(g, look, HYPHEN, [x + u.line.w, y], { alpha: phase(d, 0.3, 1) * seen(y) }); };
      const loose = []; spots.forEach((q, id) => (q.moving ? loose.push(id) : set(id, q.x, q.y)));
      if (loose.length) g.with({ clip: [[-5, view[1] - 60], [m + 5, view[1] - 60], [m + 5, view[3] + 100], [-5, view[3] + 100]] }, () => { for (const id of loose) { const q = spots[id]; set(id, q.x, q.y); if (q.x + UNITS[id].line.w + HY > m) set(id, q.x - m, q.y + LEAD); } });
      if (s.just < 0.001 && s.cut > 0.001 && s.cut < 0.999) slices(g, look, s, main, seen);
    });
    if (view[2] > 1700) g.with({ at: [MX + (1 - s.mach) * 760 + phase(s.mach, 0.48, 0) * 3600, MY] }, () => linotype(g, look, s.rise));
  },
  notes: {
    answer: "A line is full when the next word will not fit, and the room left over is shared equally among the gaps between its words. Lines with a lot left over get wide gaps. Where wide gaps fall under one another, they join into a pale crack called a river. Setting text with two straight edges like this is called justification.",
    meet: [
      ["The Linotype", "First used at the New York Tribune in 1886. It squared a line with sliding wedges, then cast the whole line as one bar of metal."],
      ["Newspapers", "Narrow columns have few gaps to share the leftover, so newspapers break many words with hyphens."],
      ["Hand-set type", "A typesetter squared each line by hand, swapping the spaces between words for thicker or thinner pieces of metal."],
      ["This column", "The text is about a river too. It comes from Mark Twain's Life on the Mississippi, printed in 1883."],
    ],
    number: ["1/3", "How much of the line that ends in the word three was left over, because hundred did not fit. Two gaps had to take it all."],
    wrong: ["Straight edges make a column easier to read.", "They look tidy, but tests find little difference for most people, and the uneven gaps make reading hard for some. A ragged edge keeps every gap the same."],
    about: { name: "Typographic alignment", wiki: "https://en.wikipedia.org/wiki/Typographic_alignment" }, see: ["typography/measure", "typography/tracking"],
  },
};

/** Red in the gaps: first the slice that was added, then, as a river, every gap that is much too wide, run together with the ones it touches. */
function gaps(g, look, s, spots, m, seen) {
  const list = [], rows = new Map(), R = s.river, tint = (k) => mix(look.ground, look.vermilion, k);
  for (let id = 0; id + 1 < UNITS.length; id++) {
    if (!UNITS[id].last) continue; const a = spots[id], b = spots[id + 1]; let same = 0; for (const [L, w] of a.parts) if (L.at[id].row === L.at[id + 1].row) same += Math.min(w, b.parts.find((v) => v[0] === L)?.[1] ?? 0); if (same < 0.004) continue;
    const from = a.x + UNITS[id].line.w, w = (b.u - a.u) * m - UNITS[id].line.w, k = phase(w / SP, 1.7, 3.3) * same;
    for (const [i, x] of [[0, from], [1, from - m]]) { const x0 = Math.max(0, x), x1 = Math.min(m, x + w), row = a.row + i; if (x1 - x0 < 1) continue; const q = { x0, x1, y: row * LEAD, extra: Math.max(0, w - SP), k, row, same, up: 0, down: 0, links: [] }; list.push(q); if (!rows.has(row)) rows.set(row, []); rows.get(row).push(q); }
  }
  // gaps that lie under one another. Three lines or more make a river, and anything shorter stays pale.
  const order = [...rows.keys()].sort((a, b) => a - b), links = [];
  if (R > 0.004) {
    for (const r of order) for (const p of rows.get(r)) for (const q of rows.get(r + 1) ?? []) { const o = phase(Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), 6, 22) * phase(Math.min(p.k, q.k), 0.02, 0.3); if (o > 0.004) { links.push([p, q, o]); q.up = Math.max(q.up, o * (1 + p.up)); } }
    for (const [p, q, o] of [...links].reverse()) p.down = Math.max(p.down, o * (1 + q.down));
  }
  for (const p of list) p.k = lerp(0.3 * p.k, lerp(p.k, 1, 0.65 * phase(p.k, 0, 0.15)), phase(p.up + p.down, 1.2, 1.95) * R + (1 - R));
  const inset = 6;
  for (const [p, q, o] of links) {
    const a = p.y + 2, b = q.y - 50, side = (u, v) => [[u, p.y - 26], ...range(17, (i) => { const t = i / 16; return [lerp(u, v, t * t * (3 - 2 * t)), lerp(a, b, t)]; }), [v, q.y - 26]];
    g.poly([...side(p.x0 + inset, q.x0 + inset), ...side(p.x1 - inset, q.x1 - inset).reverse()], { fill: g.linear([0, p.y + 8], [0, q.y - 58], [[0, tint(p.k)], [0.5, tint(Math.min(p.k, q.k) * lerp(0.55, 1, o))], [1, tint(q.k)]]), alpha: phase(o, 0, 0.4) * R * seen(q.y) });
  }
  for (const p of list) {
    const mid = (p.x0 + p.x1) / 2, half = lerp(p.extra / 2, Math.max(0, (p.x1 - p.x0) / 2 - inset), R), k = lerp(s.slips * phase(p.same, 0.55, 1) * phase(p.extra, 0, 6), p.k, R), top = lerp(70, 58, R), h = lerp(80, 66, R); if (k < 0.004 || half < 0.5 || (p.row === N && s.cut < 0.999 && R < 0.01)) continue;
    g.rect(mid - half, p.y - top, half * 2, h, { r: R * Math.min(half, 28), fill: tint(k), alpha: phase(k, 0, 0.12) * seen(p.y) });
  }
}

/** What each line has left over, in red. */
function leftovers(g, look, s, main, squared, m, seen) {
  const all = s.slips * (1 - s.river);
  main.rows.forEach((r, i) => {
    const o = { fill: look.vermilion, alpha: all * seen(i * LEAD) }; if (i === main.rows.length - 1) return;
    if (!r.gaps) { g.rect(r.end, i * LEAD - 70, r.left, 80, o); return; }
    if (i === N && s.just < 0.001 && s.cut > 0.001) return; // cut into slices, and on its way
    const x = r.end + r.left * squared(i); if (m - x > 0.5) g.rect(x, i * LEAD - 70, m - x, 80, o);
  });
}
/** One leftover, cut into slices that are lifted over to the gaps. The left one goes first, to the last gap, and the words close up behind them. */
function slices(g, look, s, main, seen) {
  const r = main.rows[N];
  range(r.gaps, (j) => r.gaps - 1 - j).forEach((j) => {
    const p = phase(s.cut, 0.06 + j * 0.2, 0.52 + j * 0.2), open = 6 * phase(s.cut, 0, 0.08) * (1 - p), to = r.gaps - 1 - j, q = UNITS.findIndex((u, id) => u.last && main.at[id].row === N && main.at[id].gi === to), xe = main.at[q].x + UNITS[q].line.w + to * r.each + SP / 2, up = Math.sin(p * Math.PI), x = lerp(r.end + j * r.each, xe, p) + open / 2, y = N * LEAD - 70 - up * 104, w = r.each - open;
    if (up > 0.02) for (const k of [1, 2, 3]) g.rect(x + up * 7 * k, y + up * 9 * k, w, 80, { fill: look.shadow, alpha: 0.1 * Math.min(1, up * 3), r: 2 });
    g.rect(x, y, w, 80, { fill: look.vermilion, alpha: seen(N * LEAD) });
  });
}

/** A line of brass molds in a Linotype, with a red wedge hanging in every gap. rise 0 to 1 pushes the wedges up until the line is tight. */
function linotype(g, look, rise) {
  const T = -178, B = 78, K = 0.075, each = (M - CAST.w) / CAST.gaps.length, R = (each / K) * rise, far = B + each / K + 70, foot = far - R, tip = T - 12 - R, big = (c) => ({ stroke: look.edge, width: 1.3, fill: c });
  const metal = (x, w, c, hi = 0.35) => g.linear([x, 0], [x + w, 0], [[0, shade(c, hi)], [0.35, shade(c, 0.08)], [1, shade(c, -0.22)]]), down = (y, h, c) => g.linear([0, y], [0, y + h], [[0, shade(c, 0.32)], [0.25, shade(c, 0.05)], [1, shade(c, -0.25)]]);
  // the rod and the bar that push
  g.rect(M / 2 - 44, foot + 40, 88, 2400, big(metal(M / 2 - 44, 88, look.steel)));
  // iron frame
  for (let i = 4; i >= 1; i--) g.rect(-230 + i * 9, T - 92 + i * 11, M + 460, B - T + 184, { fill: look.shadow, alpha: 0.09, r: 30 });
  g.rect(-230, T - 92, M + 460, B - T + 184, { r: 26, ...big(down(T - 92, B - T + 184, look.iron)) });
  for (const [d, c] of [[1.6, shade(look.iron, -0.55)], [0, shade(look.iron, 0.34)]]) g.type("LINOTYPE", [M - 10 + d, T - 48 + d], 34, { anchor: "end", track: 0.2, fill: c });
  g.rect(-8, T - 14, M + 16, B - T + 28, { fill: shade(look.iron, -0.5), stroke: look.edge, width: 1 });
  const word = (i) => i * each * rise, last = CAST.words.at(-1), end = last.x + last.w + word(CAST.gaps.length);
  if (M - end > 0.5) g.rect(end, T, M - end, B - T, { fill: look.vermilion, alpha: 0.92 });
  // wedges behind, molds in front
  CAST.gaps.forEach((q, i) => {
    const x0 = q.x + word(i), x1 = q.x + q.w + word(i + 1), wide = (y) => 1.5 + K * (y - tip), pts = [[x1 - 1.5, tip], [x1, tip], [x1, foot], [x1 - wide(foot), foot]];
    g.poly(pts.map(([x, y]) => [x + 16, y + 12]), { fill: look.shadow, alpha: 0.22 });
    g.poly(pts, { stroke: look.edge, width: 1.3, fill: g.linear([x1 - wide(foot), 0], [x1, 0], [[0, shade(look.vermilion, 0.22)], [0.55, look.vermilion], [1, shade(look.vermilion, -0.2)]]) });
    g.poly([[x0, T], [x1 - wide(T), T], [x1 - wide(B), B], [x0, B]], { fill: look.steel, stroke: look.edge, width: 0.8 }); // the short half stays put, so the sides stay parallel
  });
  CAST.words.forEach((w, i) => w.glyphs.forEach((q) => {
    const x = q.x + word(i), a = q.adv; g.rect(x, T, a, B - T, { fill: g.linear([x, T], [x + a, B], [[0, shade(look.brass, 0.42)], [0.4, shade(look.brass, 0.12)], [1, shade(look.brass, -0.12)]]), stroke: look.edge, width: 1.1 });
    g.line([[[x, T + 24], [x + a, T + 24]], [[x, B - 22], [x + a, B - 22]]], { stroke: shade(look.brass, -0.5), width: 1 }); g.line([[x + 1.6, T + 2], [x + 1.6, B - 2]], { stroke: shade(look.brass, 0.7), width: 1 });
    g.poly(outline(q.ch, [x + 1.4, 1.6], 100), { fill: shade(look.brass, 0.6) }).poly(outline(q.ch, [x, 0], 100), { fill: look.edge });
  }));
  for (const [x, inn] of [[-150, 0], [M, 1]]) { g.rect(x, T - 34, 150, B - T + 68, { r: 5, ...big(metal(x, 150, look.steel)) }); for (const y of [T + 24, B - 24]) { const c = [x + (inn ? 92 : 58), y]; g.circle(c, 24, big(g.radial([c[0] - 8, c[1] - 8], 40, [[0, shade(look.steel, 0.5)], [1, shade(look.steel, -0.35)]]))); g.line([[c[0] - 15, c[1] + 10], [c[0] + 15, c[1] - 10]], { stroke: look.edge, width: 2.4 }); } }
  // the bar itself, touching every wedge
  for (let i = 3; i >= 1; i--) g.rect(-90 + i * 8, foot + i * 9, M + 180, 74, { fill: look.shadow, alpha: 0.1, r: 12 });
  g.rect(-90, foot, M + 180, 74, { r: 10, ...big(down(foot, 74, look.iron)) });
}
