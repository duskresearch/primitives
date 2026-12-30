// What search knows of the fields and primitives. build.mjs puts it into the one file the browser fetches, and adds each page's script and picture. The order of the answers is in engine/rank.mjs.
// site/also.json has what people call a page when neither its name nor its title says it: { "/objects/ballpoint-pen": "biro" }. Search finds most everyday words by itself, so ask it first and add a name only when the page isn't the first answer.
import { readFileSync } from "node:fs"; import { fileOf } from "./stills.mjs"; import { LIGHT, SMALL, plain as bare } from "./engine/rank.mjs"; import { plain } from "./pages/template.mjs";
const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), words = (t) => bare(plain(t ?? "")).split(" ");

/** live: the fields. up: does this address have a page? Returns { fields: { name, href, line, n, also }, drawings: { name, ask, idea, href, at, more, title, also } }, all in the order of the plan. at is the place of the field. */
export async function known(live, up = () => true) {
  const WORDS = json("words.json"), ALSO = json("also.json"), count = new Map(), pages = live.flatMap((f, at) => f.primitives.filter((p) => up(p.href)).map((p) => ({ p, at }))), drawings = [];
  for (const { p, at } of pages) {
    const m = (await import(fileOf(p.href.slice(1)))).default, had = new Set(words(`${p.name} ${m.ask} ${p.idea}`));
    // the title in search results has the words people look for most
    const title = [...new Set(words(WORDS[p.href]?.[0]))].filter((w) => w.length > 1 && !had.has(w) && !SMALL.has(w) && !LIGHT.has(w)); for (const w of title) had.add(w);
    const text = new Set([p.title, m.notes.answer, ...m.notes.meet.flat(), ...(m.beats ?? []).map((b) => b.say)].flatMap(words).filter((w) => w.length > 3 && !/^\d+$/.test(w))); for (const w of text) count.set(w, (count.get(w) ?? 0) + 1);
    drawings.push({ name: plain(p.name), ask: plain(m.ask), idea: plain(p.idea), href: p.href, at, more: [...text].filter((w) => !had.has(w)), title: title.join(" "), also: ALSO[p.href] });
  }
  // of the words in a page's own text, those that few other pages have
  for (const d of drawings) d.more = d.more.filter((w) => count.get(w) <= 14 && !/(ly|ing|ed)$/.test(w)).join(" ");
  return { fields: live.map((f) => ({ name: f.name, href: f.href, line: plain(f.intro), n: f.primitives.filter((p) => up(p.href)).length, also: ALSO[f.href] })), drawings };
}
/** What is wrong with also.json: an address without a page, or a name that belongs to another page. */
export function wrongNames(live) {
  const seen = new Map(live.flatMap((f) => [f, ...f.primitives]).map((p) => [bare(plain(p.name)), p.href])), there = new Set(seen.values()), out = []; for (const f of live) for (const p of [f, ...f.primitives]) there.add(p.href);
  for (const [href, names] of Object.entries(json("also.json"))) { if (!there.has(href)) out.push(`${href} is not a page`); for (const n of names.split(",").map(bare)) { if (!n) out.push(`${href} has an empty name`); else if (seen.has(n)) out.push(`"${n}" on ${href} already stands for ${seen.get(n)}`); else seen.set(n, href); } } return out;
}
