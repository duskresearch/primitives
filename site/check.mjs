// Rules every page must pass. node site/check.mjs            everything that exists, and what is still missing
//                             node site/check.mjs optics     one field      node site/check.mjs optics/focus   one page
//                             --strict also fails on anything in the plan that is not built
//                             --advice adds what a page's words do against our rules for plain writing. It never fails a page.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { fields, find, primitives, totals } from "./plan.mjs";
import { Stage, poses } from "./engine/stage.mjs";
import { contrast, inkOn, mix } from "./engine/color.mjs";
import { plain } from "./pages/template.mjs";

const here = dirname(fileURLToPath(import.meta.url)), only = process.argv.slice(2).filter((a) => !a.startsWith("--")), strict = process.argv.includes("--strict"), hints = process.argv.includes("--advice");
const RETIRED = /\b(plates?|atlas|editions?|colophon|spreads?|folio)\b/i, SOFT = /\b(simply|just|obviously|clearly|basically|beautiful|premium|delightful|magical|fascinating|amazing|incredible|elegant|stunning)\b/i, AI = /\b(delve|tapestry|testament|unlock|harness|game.changer|seamless|dance of|symphony|whisper)\b/i;
const BRITISH = /\b(colour|grey|metre|centre|fibre|behaviour|favour|neighbour|travell|aluminium|litre|analyse|organis|recognis|mould|plough|tyre|sulphur|defence)\w*/i;
// words a field needs in their ordinary sense
const ALLOW = { geology: /\bplates?\b/i, cooking: /\b(plates?|spreads?)\b/i, bookbinding: /\b(folio|spreads?)\b/i, motion: /\bspreads?\b/i, wheels: /\bplates?\b/i, electricity: /\bplates?\b/i, chemistry: /\bspreads?\b/i, statistics: /\bspreads?\b/i, optics: /\bspreads?\b/i, weather: /\bspreads?\b/i, water: /\bspreads?\b/i, chess: /\bjust\b/i };

// a question in a step is only for a page about questions
const ASKS = new Set(["computing/adder", "computing/neuron", "ai/attention"]);
// words of a page's name that say nothing on their own
const SMALL = new Set("the and for with one two point rule effect law problem principle".split(" ")), stem = (w) => ((w) => (w.length > 5 ? w.slice(0, Math.max(5, Math.ceil(w.length * 0.6))) : w))(w.replace(/s$/, "")), bare = (s) => plain(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** A canvas that draws nothing but notices nonsense. */
export function fakeCanvas(report) {
  const grad = { addColorStop(o, c) { if (!(o >= 0 && o <= 1)) report("gradient stop outside 0 to 1"); if (/NaN|undefined/.test(c) || !c) report("bad color " + c); } };
  const target = { canvas: { width: 1, height: 1 }, measureText: (t) => ({ width: String(t).length * 6 }), createLinearGradient: (...a) => (a.some((v) => !Number.isFinite(v)) && report("NaN in a gradient"), grad), createRadialGradient: (...a) => (a.some((v) => !Number.isFinite(v)) && report("NaN in a gradient"), grad), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, transformPoint: (p) => p }), letterSpacing: "0px" };
  const ctx = new Proxy(target, {
    get: (o, k) => (k in o ? o[k] : (o[k] = (...a) => { for (const v of a) if (typeof v === "number" && !Number.isFinite(v)) { report(`NaN or infinity passed to ${String(k)}`); break; } })),
    set: (o, k, v) => { if ((k === "fillStyle" || k === "strokeStyle") && (v == null || (typeof v === "string" && /NaN|undefined/.test(v)))) report(`bad ${String(k)}: ${v}`); o[k] = v; return true; },
  });
  return { width: 0, height: 0, getContext: () => ctx };
}
globalThis.Path2D ??= class { constructor(d) { if (/NaN|undefined/.test(d ?? "")) throw new Error("NaN in a path"); } addPath() {} moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} ellipse() {} bezierCurveTo() {} quadraticCurveTo() {} };

/** Habits of wording that a reader notices by the third page. Worth a second look, never a failure. */
const COMMON = new Set("a an the of to in on at for and or is are was be do does did can it its this that these those what why how when where which who with from by as not no one two so you your they them their there then than into out up down off over under between more most less".split(" "));
export function advice(study, name) {
  const said = (study.beats ?? []).map((b) => plain(b.say ?? "")), last = said.at(-1) ?? "", list = (s) => new Set(bare(s).replace(/[^a-z' ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !COMMON.has(w))), out = [];
  if (/^(So|That is (why|how)|And so|Therefore)\b/.test(last)) out.push(`the last beat opens with "${last.split(" ")[0]}"`);
  const so = said.reduce((n, s) => n + (s.match(/(^|[.] )So\b/g) ?? []).length, 0); if (so > 1) out.push(`${so} sentences open with "So" (one at most)`);
  const q = list(study.ask), l = list(last); if (q.size && [...q].filter((w) => l.has(w)).length / q.size >= 0.6) out.push("the last beat says the question again");
  if (new RegExp(`\\b(is|are) (called )?(an? |the )?${bare(name).replace(/[^a-z0-9 ]/g, ".")}\\.?$`).test(bare(last))) out.push("the last beat ends on the name of the idea");
  if (!said.some((s) => s.split(" ").length <= 12 && (s.match(/[.?](\s|$)/g) ?? []).length === 1)) out.push("no beat is one short line on its own (12 words or fewer)");
  const large = (study.beats ?? []).filter((b) => b.size === "l"), long = large.map((b) => plain(b.say).split(" ").length).filter((n) => n > 16);
  if (!large.length) out.push('no line is set large: give size: "l" to the turn of the story'); if (large.length > 1) out.push(`${large.length} lines are set large (one is enough)`); if (long.length) out.push(`the large line has ${long[0]} words (16 at most)`);
  const dumb = (study.handles ?? []).filter((h) => !h.value && !(h.step && (h.max ?? 9) - (h.min ?? 0) <= h.step)).length; if (dumb) out.push(`${dumb} grip${dumb > 1 ? "s say" : " says"} only a bare number to somebody who can't see the drawing: add value: (s, env) => "60 degrees in air, 35 in the glass"`);
  const mute = (study.buttons ?? []).filter((b) => !b.says && !/^(Hear|Sound|Play (the|a) )/.test(b.label) && !(study.handles ?? []).some((h) => h.value)).length; if (mute) out.push(`${mute} button${mute > 1 ? "s don't" : " doesn't"} say what happened to somebody who can't see the drawing: add says: "..." with what is to be seen at the end`);
  if (/(^|[.,;] )watch\b|\b(and|then|to) watch\b/i.test(plain(study.play?.say ?? ""))) out.push('the line on the last screen says "watch": is there something to find, reach or break instead?');
  return out;
}

export async function check(target) {
  const [slug, prim] = target.split("/"), file = join(here, "fields", slug, (prim ?? "film") + ".mjs"), out = new Set(), bad = (m) => out.add(m), field = find(slug);
  if (!existsSync(file)) return ["not built"];
  let study, look; try { study = (await import(pathToFileURL(file))).default; look = (await import(pathToFileURL(join(here, "fields", slug, "look.mjs")))).default; } catch (e) { return ["does not load: " + e.message]; }
  if (!study?.draw || !look) return ["exports no drawing yet"];
  if (look.ground !== field.ground || look.ink !== field.ink) bad(`look.mjs ground and ink must match plan.mjs (${field.ground}, ${field.ink})`);
  if (contrast(look.ground, look.soft ?? mix(look.ground, look.ink, 0.7)) < 4.5) bad("soft text is too faint on the ground (needs 4.5)");
  // words
  const words = (where, t, max) => {
    const s = plain(t); if (!s) return bad(`${where} is empty`);
    if (/[\u2013\u2014]/.test(s)) bad(`${where} has a long dash`); if (/\s-\s/.test(s)) bad(`${where} uses a hyphen as a dash`);
    for (const [re, why] of [[RETIRED, "a retired word"], [SOFT, "a filler or praise word"], [AI, "a stock phrase"], [BRITISH, "British spelling"]]) { const m = s.match(re); if (m && !(ALLOW[slug]?.test(m[0]))) bad(`${where} has ${why}: "${m[0]}"`); }
    if (/!/.test(s)) bad(`${where} has an exclamation mark`); if (/not (just|only)\b.*\bbut\b/i.test(s)) bad(`${where} uses "not only ... but"`);
    if (max && s.length > max) bad(`${where} is ${s.length} characters (max ${max})`);
  };
  words("ask", study.ask, 130);
  const list = poses(study), beats = study.beats ?? study.stops ?? [];
  if (!study.flow && !/\?$/.test(study.ask ?? "")) bad("ask must be a question");
  if (study.flow && study.ask !== field.intro) bad(`ask must be the field's intro in plan.mjs, which now reads: "${field.intro}"`);
  beats.forEach((b, i) => { words(`beat ${i + 1}`, b.say, 230); if (b.hint) words(`hint ${i + 1}`, b.hint, 120); for (const k in b.set ?? {}) if (!(k in (study.opening ?? {}))) bad(`beat ${i + 1} sets "${k}", which is not in opening`); });
  if (!study.flow) {
    if (beats.length < 3 || beats.length > 12) bad(`${beats.length} beats (3 to 12)`);
    list.forEach((p, i) => { if (p.at && !/^([tb][lcr]|[lcr])$/.test(p.at)) bad(`pose ${i} puts its words at "${p.at}", which is no place (tl, tc, tr, l, c, r, bl, bc, br)`); });
    const sizes = list.map((p) => Math.max(...p.frame.slice(2))), sides = new Set(list.map((p) => p.at)); if (Math.max(...sizes) / Math.min(...sizes) < 1.7) bad("the camera never changes scale: go in close somewhere (1.7 times or more)"); if (sides.size < 2) bad("the words never move: use `at` to place them on another side at least once");
    if (/^your turn/i.test(study.play?.say ?? "your turn")) bad("play.say must say what to do and what to watch for, without \"Your turn\"");
    const n = study.notes ?? {}; words("notes.answer", n.answer, 420); const count = plain(n.answer ?? "").split(/\s+/).length; if (count < 30 || count > 70) bad(`notes.answer is ${count} words (30 to 70)`);
    beats.forEach((b, i) => { const s = plain(b.say ?? ""); if (/\?/.test(s) && !ASKS.has(target)) bad(`beat ${i + 1} asks the reader a question`); if (/\b(here is why|to see why|to see how)\b/i.test(s)) bad(`beat ${i + 1} announces instead of telling`); });
    const text = bare([study.ask, ...beats.map((b) => b.say), study.play?.say, n.answer, ...(n.meet ?? []).flat()].join(" ")), name = bare(find(target).name).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !SMALL.has(w)); if (name.length && !name.some((w) => text.includes(stem(w)))) bad(`the page never says its own name, "${find(target).name}": put it in notes.answer`);
    if (!(n.meet?.length >= 3)) bad("notes.meet needs at least 3 places"); (n.meet ?? []).forEach(([a, b], i) => { words(`meet ${i + 1}`, a, 60); words(`meet ${i + 1}`, b, 260); });
    if (!n.number && !n.wrong) bad("notes needs a number or a wrong"); if (n.number) { if (n.number[0].length > 9) bad(`notes.number "${n.number[0]}" is too long to set large (9 characters)`); words("notes.number", n.number[1], 280); if (n.number[2] !== undefined) words("the source of notes.number", n.number[2], 100); } if (n.wrong) { words("notes.wrong", n.wrong[0], 130); words("notes.wrong", n.wrong[1], 320); }
    if (!/^https:\/\/en\.wikipedia\.org\/wiki\/\S+$/.test(n.about?.wiki ?? "")) bad("notes.about.wiki must be an English Wikipedia address"); if (!n.about?.name) bad("notes.about.name is missing");
    if (!(study.handles?.length || study.buttons?.length || study.still_only)) bad("nothing to move: add a handle or a button (or still_only: \"why not\")");
    for (const s of n.see ?? []) if (!find(s)) bad(`notes.see "${s}" is not in the plan`);
  } else if (field.families.some((_, i) => !beats.some((b) => b.go === i))) bad("every family needs a stop with go: its index");
  for (const h of study.handles ?? []) { for (const k of h.keys ?? [h.key]) if (!(k in (study.opening ?? {}))) bad(`handle "${k}" is not in opening`); if (!h.label) bad("a handle needs a label"); if (typeof h.at !== "function") bad("a handle needs at(s, env)"); }
  { const names = (study.handles ?? []).flatMap((h) => (h.keys ?? [h.key]).map((_, j) => (Array.isArray(h.label) ? h.label[j] : h.label))).filter(Boolean), twice = names.filter((x, i) => names.indexOf(x) !== i); if (twice.length) bad(`two grips have the same name, and a screen reader can't tell them apart: "${twice[0]}" (a handle with two keys takes a list: label: ["…", "…"], with null for a number that only the hand changes)`); }
  for (const c of new Set([...list, ...(study.buttons ?? [])].flatMap((p) => [p.on, p.flood]).filter(Boolean))) { const g = look[c] ?? c, k = contrast(inkOn(look, g), g); if (k < 4.5) bad(`words on "${c}" are too faint: ${k.toFixed(1)} (needs 4.5)`); }
  for (const b of study.buttons ?? []) { if (!b.name || !b.label) bad("a button needs a name and a label"); for (const k in b.set ?? {}) if (!(k in (study.opening ?? {}))) bad(`button "${b.name}" sets "${k}", which is not in opening`); }
  for (const p of list) { if (![...(p.frame ?? []), ...(p.tall ?? [])].every(Number.isFinite) || p.frame.length !== 4) bad("a frame is not [x, y, w, h]"); for (const k of ["on", "flood"]) if (p[k] && !(p[k] in look) && !/^#/.test(p[k])) bad(`${k}: "${p[k]}" is not a color in look.mjs`); }
  // drawing: every pose and the moves between, at both shapes, with every handle at both ends
  for (const [wide, high] of [[1440, 900], [390, 844]]) {
    const st = new Stage(fakeCanvas((m) => bad("drawing: " + m)), study, look); st.resize(wide, high, high, 1);
    const go = (pos, t, x) => { try { st.render(pos, t, x); } catch (e) { bad(`drawing fails at ${pos}: ${e.message}`); } };
    for (let i = 0; i <= (list.length - 1) * 4; i++) go(i / 4, (study.still ?? 0) + i * 0.37);
    const last = list.length - 1;
    for (const h of study.handles ?? []) for (const [j, k] of (h.keys ?? [h.key]).entries()) for (const v of (Array.isArray(h.ranges) ? h.ranges[j] : h.ranges?.[k]) ?? [h.min, h.max]) { st.over = { [k]: { v, w: 1 } }; go(Math.min(last, h.from ?? last), 1, { hands: true }); try { const q = h.at(st.state, st.env); if (!q?.every(Number.isFinite)) bad(`handle "${k}" has no place at ${v}`); else { const p = st.toScreen(q); if (!(p[0] >= 0 && p[0] <= wide && p[1] >= 0 && p[1] <= high)) bad(`handle "${k}" leaves the ${wide < 500 ? "phone" : "desktop"} screen at ${v}`); } } catch (e) { bad(`handle "${k}": ${e.message}`); } }
    // and between its ends: a grip that glides from notch to notch is asked for its place on the way, at row 3.2 too
    for (const h of study.handles ?? []) for (const [j, k] of (h.keys ?? [h.key]).entries()) { const [lo, hi] = (Array.isArray(h.ranges) ? h.ranges[j] : h.ranges?.[k]) ?? [h.min, h.max]; for (const u of [0.137, 0.493, 0.861]) { const v = lo + (hi - lo) * u; st.over = { [k]: { v, w: 1 } }; go(Math.min(last, h.from ?? last), 1, { hands: true }); try { if (!h.at(st.state, st.env)?.every(Number.isFinite)) bad(`handle "${k}" has no place at ${v.toFixed(2)}, on its way between two ends`); } catch (e) { bad(`handle "${k}" fails at ${v.toFixed(2)}, on its way between two ends: ${e.message}`); } } } st.over = {};
    for (const b of study.buttons ?? []) for (const t of [0, 0.3, 1, 3, 9]) { st.since = { [b.name]: t }; go(Math.min(last, b.from ?? last), t, { hands: true }); }
  }
  const src = readFileSync(file, "utf8"); if (/Math\.random|Date\.now|performance\.now|new Date/.test(src)) bad("uses the clock or Math.random: use t, and hash(i) for scatter"); if (/requestAnimationFrame|document\.|window\./.test(src)) bad("touches the page: a drawing only draws");
  return [...out];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = [...fields.map((f) => f.slug), ...primitives.map((p) => p.href.slice(1))], want = only.length ? all.filter((t) => only.some((o) => t === o || o === t + "/film" || (find(o)?.families && t.startsWith(o + "/")))) : all; let fail = 0, ok = 0; const missing = [];
  for (const o of only) if (!o.startsWith("--") && !want.some((t) => t === o || o === t + "/film")) { console.log(`✗ ${o} is not in the plan`); fail++; }
  for (const t of want) { const r = await check(t); if (r[0] === "not built") { missing.push(t); if (strict || only.includes(t)) fail++; } else if (r.length) { fail++; console.log(`✗ ${t}\n${r.map((m) => "    " + m).join("\n")}`); } else ok++;
    if (hints && t.includes("/") && r[0] !== "not built") { const a = advice((await import(pathToFileURL(join(here, "fields", t + ".mjs")))).default, find(t).name); if (a.length) console.log(`~ ${t}: ${a.join("; ")}`); } }
  const known = new Set(all.map((t) => (t.includes("/") ? t : t + "/film")));
  for (const f of fields) { const d = join(here, "fields", f.slug); if (existsSync(d)) for (const x of readdirSync(d)) if (x.endsWith(".mjs") && !["look.mjs", "parts.mjs"].includes(x) && !x.startsWith("_") && !known.has(`${f.slug}/${x.slice(0, -4)}`)) { console.log(`✗ fields/${f.slug}/${x} is not in the plan (helpers start with _)`); fail++; } }
  console.log(`${ok} pass, ${fail} fail, ${missing.length} not built of ${want.length}${only.length && missing.length ? ": " + missing.join(", ") : ""}`); process.exitCode = fail ? 1 : 0;
}
