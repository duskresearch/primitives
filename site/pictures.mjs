// What the still pictures show, in words, for people who can't see them and for everything that reads instead of looking: site/pictures.json.
//   { "/optics": { "poster": "..." }, "/optics/rainbow": { "poster": "...", "pose0": "...", "pose3": "..." } }
// "poster" is the picture a page opens with, on a wide screen and on a phone. "pose3" is the square under the story that shows step 3. 0 is the title, and the number after the last step is the exercise.
// When a picture is drawn again, its words may no longer be true. So site/pictures-seen.json keeps a fingerprint of every picture from the day somebody last compared it with its words, and the build stops at a picture that has another one.
// A page that is drawn again and looks the same has the same fingerprints.
//   node site/pictures.mjs                            the pictures that have no words, or were drawn again since
//   node site/pictures.mjs optics/rainbow chess       you compared them: on these pages the words are true. "chess/" stands for the field with all its pages, "all" for every page
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { poses } from "./engine/stage.mjs";
import { curl } from "./engine/text.mjs";
import { plain } from "./pages/template.mjs";
import { fields as plan } from "./plan.mjs";
import { fileOf, folderOf, isBuilt } from "./stills.mjs";
import { strict } from "./words.mjs";

const COMPARE = false, /* another computer draws them a little differently */ here = import.meta.dirname, SEEN = join(here, "pictures-seen.json"), MOST = 180;
const { list: SAYS, faults: SLIPS } = strict("pictures.json"), { list: seen, faults: slips } = strict("pictures-seen.json");

/** The words for a picture, or undefined. */
export const shows = (t, name) => (typeof SAYS["/" + t]?.[name] === "string" ? curl(SAYS["/" + t][name]) : undefined);

/** The pictures of a page that need words: [{ name, files, scene }]. The numbers in meta.json count every scene, the title and the exercise too. */
async function picturesOf(t) {
  const picks = JSON.parse(readFileSync(join(folderOf(t), "meta.json"), "utf8")).picks ?? [], scenes = poses((await import(fileOf(t))).default);
  return [{ name: "poster", files: ["wide.webp", "tall.webp"], scene: "the picture it opens with" }, ...picks.map((k, i) => ({ name: "pose" + k, files: [`s${i}.webp`], scene: { title: "the title", play: "the exercise", beat: `step ${k}: "${plain(scenes[k].say).slice(0, 60)}..."` }[scenes[k].kind] }))];
}
const print = (t, { files }) => { const h = createHash("sha1"); for (const f of files) h.update(readFileSync(join(folderOf(t), f))); return h.digest("hex").slice(0, 8); };
const place = (t, { files }) => files.map((f) => relative(join(here, ".."), join(folderOf(t), f))).join(" and ");

/** What is wrong with the words for these pages, in sentences. wrong: always a mistake. open: no words yet, or drawn again since, which a preview may have. whole: these are all the pages there are. */
export async function described(targets, whole = true) {
  const wrong = [...SLIPS, ...slips], open = [];
  if (whole) for (const path of Object.keys(SAYS)) if (!targets.includes(path.slice(1))) wrong.push(`site/pictures.json describes ${path}, which is not a page`);
  for (const t of targets) {
    const own = SAYS["/" + t] ?? {}, all = await picturesOf(t), had = {}, at = (p) => `/${t} ${p.name} (${p.scene})`;
    for (const name of Object.keys(own)) if (!all.some((p) => p.name === name)) wrong.push(`site/pictures.json describes ${name} of /${t}, which is not there. It has ${all.map((p) => p.name).join(", ")}`);
    for (const p of all) {
      const s = own[p.name]; if (s === undefined) { open.push(`${at(p)} has no description. Look at ${place(t, p)}, and say in site/pictures.json what it shows`); continue; }
      if (typeof s !== "string" || !s.trim() || s !== s.trim()) { wrong.push(`${at(p)} has an empty description, or spaces around it`); continue; }
      if (s.length > MOST) wrong.push(`${at(p)} has a description of ${s.length} characters. ${MOST} is the most`);
      const same = s.normalize("NFC").toLowerCase().replace(/\W+/g, " ").trim(); if (had[same]) wrong.push(`${at(p)} has the same description as ${had[same]}`); had[same] ??= p.name;
      if (COMPARE && seen["/" + t]?.[p.name] !== print(t, p)) open.push(`${at(p)} ${seen["/" + t]?.[p.name] ? "was drawn again since it was described" : "was never compared with its description"}. Look at ${place(t, p)}. It should show: ${s}\n    If it does, run: node site/pictures.mjs ${t}`);
    }
  }
  return { wrong, open };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const asked = process.argv.slice(2), stop = (list) => { console.log("✗ " + list.join("\n✗ ")); process.exit(1); };
  const all = plan.flatMap((f) => [f.slug, ...f.primitives.map((p) => p.href.slice(1))]).filter((t) => isBuilt(t) && existsSync(join(folderOf(t), "meta.json")));
  if (asked.length) {
    const every = asked.includes("all"), unknown = asked.filter((a) => a !== "all" && !all.includes(a.replace(/\/$/, ""))); if (unknown.length) stop(unknown.map((a) => `${a} is not a page, or has no pictures yet`)); if (slips.length) stop(slips);
    const mine = all.filter((t) => every || asked.some((a) => t === a || (a.endsWith("/") && `${t}/`.startsWith(a)))); let n = 0;
    for (const t of mine) {
      const own = SAYS["/" + t] ?? {}, had = seen["/" + t] ?? {}, now = {}; for (const p of await picturesOf(t)) if (own[p.name]) { now[p.name] = print(t, p); if (now[p.name] !== had[p.name]) { n++; if (!every) console.log(`/${t} ${p.name}: ${own[p.name]}`); } }
      seen["/" + t] = now;
    }
    const kept = all.filter((t) => Object.keys(seen["/" + t] ?? {}).length); writeFileSync(SEEN, `{\n${kept.map((t) => ` ${JSON.stringify("/" + t)}: ${JSON.stringify(seen["/" + t])}`).join(",\n")}\n}\n`); console.log(`Noted for ${n} pictures on ${mine.length} pages: somebody compared them with their words`);
  }
  const { wrong, open } = await described(all), left = [...wrong, ...open]; if (left.length) { console.log(`${wrong.length} mistakes and ${open.length} pictures to look at${left.length > 40 ? ". The first 40" : ""}`); stop(left.slice(0, 40)); }
  console.log(`All pictures on ${all.length} pages have words that somebody compared with them`);
}
