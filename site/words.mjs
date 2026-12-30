// Reads the lists of words that belong to the pages, and is strict about them, because JSON.parse is not: of two equal keys it keeps the last and says nothing.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** A list and what is wrong with it: { list, faults }. A list that isn't there is empty. */
export function strict(name, folder = here) {
  const file = join(folder, name), where = `site/${name}`; if (!existsSync(file)) return { list: {}, faults: [] };
  const text = readFileSync(file, "utf8"); let list; try { list = JSON.parse(text); } catch (e) { return { list: {}, faults: [`${where} is no valid JSON: ${e.message}`] }; }
  if (!list || typeof list !== "object" || Array.isArray(list)) return { list: {}, faults: [`${where} has to be one object, { "/address": ... }`] };
  // in valid JSON a string with a colon behind it is always a key
  const faults = [], open = []; for (const [t, colon] of text.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?|[{}]/g)) {
    if (t === "{") open.push({ had: new Set() }); else if (t === "}") open.pop(); else if (colon) { const o = open.at(-1); o.key = JSON.parse(t.slice(0, -colon.length)); if (o.had.has(o.key)) faults.push(`${where} has ${open.map((x) => x.key).join(" ")} twice`); o.had.add(o.key); }
  }
  return { list, faults };
}

/** site/words.json: the title and the description of every page, { "/address": [title, description] }. isField says which addresses may use {n}. */
export function words(isField, folder) {
  const { list, faults } = strict("words.json", folder);
  for (const [path, w] of Object.entries(list)) {
    if (!Array.isArray(w) || w.length !== 2 || w.some((t) => typeof t !== "string" || !t.trim() || t !== t.trim())) { faults.push(`site/words.json: ${path} needs exactly a title and a description, neither empty and without spaces around them`); continue; }
    const known = ["{primitives}", "{fields}", ...(isField(path) ? ["{n}"] : [])];
    for (const [t] of w.join("\n").matchAll(/\{[^{}\n]*\}|[{}]/g)) if (!known.includes(t)) faults.push(`site/words.json: ${path} has ${t}, which nobody fills in. ${isField(path) ? "A field knows" : "This page knows"} ${known.join(", ")}`);
  }
  return { list, faults };
}
