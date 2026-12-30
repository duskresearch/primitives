// What a release is made of, and what it has to hold. build.mjs, prepare.mjs and publish.mjs all ask here, so that what was built, what was put together and what goes out are the same thing.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, extname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
export const sum = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** Every file under a folder, by its path. */
export const list = (dir, at = "") => readdirSync(join(dir, at), { withFileTypes: true }).flatMap((e) => (e.name === "node_modules" || e.name === ".DS_Store" ? [] : e.isDirectory() ? list(dir, at + e.name + "/") : [at + e.name])).sort();
/** The fingerprint of every file under a folder: { path: sha256 } */
export const tree = (dir) => Object.fromEntries(list(dir).map((p) => [p, sum(readFileSync(join(dir, p)))]));
/** One fingerprint for all of them. */
export const stamp = (files) => sum(Object.keys(files).sort().map((p) => `${p} ${files[p]}\n`).join(""));
/** The first few files in which two trees differ, in words. */
export function differences(want, got, most = 6) {
  const out = []; for (const p of Object.keys(want)) if (!(p in got)) out.push(`${p} is missing`); else if (got[p] !== want[p]) out.push(got[p] ? `${p} is different` : `${p} has no fingerprint`);
  for (const p of Object.keys(got)) if (!(p in want)) out.push(`${p} does not belong there`); return out.length > most ? [...out.slice(0, most), `and ${out.length - most} more`] : out;
}
/** A file is there whole or not at all, also when the power goes in the middle. */
export function put(file, text) { writeFileSync(file + ".new", text); renameSync(file + ".new", file); }

// ---- the sources
// What the pages are drawn from, and what prepare.mjs adds to them. Left out is what changes no page: notes, tests, the tools that send and export, and the two lists a release writes itself
const AFTER = /\.md$|\.test\.mjs$|^site\/(dates\.json|addresses\.json|public\.mjs|indexnow\.mjs|work\.mjs|worker\.ts|release\.mjs|wrangler\.jsonc|workflow-[a-z]+\.js)$/;
export const PAGES = (p) => !AFTER.test(p) && (!p.startsWith("site/spacefast/") || /^site\/spacefast\/(rules\.mjs|sp\/lib\/rules\.ts)$/.test(p));
export const BOARD = (p) => !AFTER.test(p) && /^site\/(plan|subjects|ideas)\.mjs$|^site\/spacefast\/((prepare|visits|again|space|rules|short)\.mjs|short\.json$|sp\/|[a-z]+\.config\.ts$|package\.json$)/.test(p);
/** The commit, a fingerprint of the committed sources, and the ones that are not committed. */
export function sources(which, root = join(site, "..")) {
  const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
  try {
    const have = git("ls-tree", "-r", "-z", "HEAD", "--", "site").split("\0").filter(Boolean).map((l) => /^\d+ \w+ (\w+)\t([\s\S]*)$/.exec(l).slice(1)).filter(([, p]) => which(p));
    const dirty = git("status", "--porcelain", "-z", "--untracked-files=all", "--", "site").split("\0").filter(Boolean).map((l) => l.replace(/^.. /, "")).filter(which);
    return { commit: git("rev-parse", "HEAD").trim(), stamp: sum(have.map(([h, p]) => `${p} ${h}\n`).join("")), dirty };
  } catch { return { commit: null, stamp: null, dirty: ["everything, because this is not a git checkout"] }; }
}

// ---- the addresses
/** What readers can already open: site/addresses.json. A release has to have all of it. "retired" holds the addresses we have agreed to give up, each with the page that takes its place: { "/old": "/new" }. "gone" holds old addresses that no page takes over: they answer 404 */
export const known = () => JSON.parse(readFileSync(join(site, "addresses.json"), "utf8"));
/** The addresses of the pages among some files. */
export const pagesOf = (paths) => paths.filter((p) => p.endsWith(".html")).map((p) => (p === "index.html" ? "/" : "/" + p.slice(0, -5)));
/** Missing addresses, a whole field in one line. */
export function named(gone) {
  const fields = gone.filter((a) => /^\/[^/.]+$/.test(a) && gone.filter((b) => b.startsWith(a + "/")).length > 1), of = (a) => gone.filter((b) => b.startsWith(a + "/"));
  return [...fields.map((a) => `${a} and ${of(a).length} drawings in it are missing: ${of(a).slice(0, 4).join(", ")}${of(a).length > 4 ? " and more" : ""}`), ...gone.filter((a) => !fields.some((f) => a === f || a.startsWith(f + "/"))).map((a) => `${a} is missing`)];
}

/** The fields and drawings readers know that a build would leave out. */
export const dropped = (built, { pages, retired = {} } = known()) => { const have = new Set(built); return named(pages.filter((a) => !PLAIN.includes(a) && !have.has(a) && !(a in retired))); };

/**
 * The redirects readers can use now that a package would lose or send elsewhere. was: the live version's _redirects, next: the package's. pages: the addresses in the package.
 * A word from a film is typed years later, so it never goes away by accident. One that is given up on purpose goes on the list "gone" in site/addresses.json, and one whose page moved follows "retired".
 */
export function strayed(was, next, pages, { retired = {}, gone = [] } = known()) {
  const now = new Map(redirects(next).map(([a, to]) => [a, to])), have = new Set(pages), given = new Set(gone);
  return redirects(was).filter(([a, to]) => !have.has(a) && !given.has(a) && !(now.has(a) && [to, retired[to]].includes(now.get(a)))).map(([a, to]) => (now.has(a) ? `${a} leads to ${to} on the live site, and would lead to ${now.get(a)}` : `${a} leads to ${to} on the live site, and would be gone`));
}

const SITE = "https://primitiv.es", ASKED = new Set([".html", ".js", ".json", ".css", ".xml", ".txt", ".md", ".webmanifest"]), BUILT_IN = /^\/(requests\/list$|wp-json\/)/; // the board answers these two itself
const PLAIN = ["/", "/about", "/all", "/requests", "/404"];
/** How many redirects to a fixed address a version may have. Spacefast stops at 2,000 for everybody, and its plans allow less: Personal 500, Go 1,000, Pro 1,500, and at least 2,000 with Boost (https://spacefast.com/docs/redirects/#limits and https://spacefast.com/docs/pricing/, read on 30 December 2026). The live site had 1,067 that day. */
export const REDIRECTS = 1500;
/** The lines of a _redirects file: [from, to, status] */
export const redirects = (text) => text.split("\n").map((l) => l.trim().split(/\s+/)).filter((l) => l.length === 3);

/**
 * What is wrong with a package, each in a sentence that names the page or the file. Empty: it can go out.
 * pack is { paths, read(path) }, so that a test can take one file away without touching a disk. live: the addresses that answer on the live site now.
 * old: scripts that only come along for tabs from before. What they ask for may have been given up since.
 */
export function faults(pack, { pages = [], files = [], retired = {}, gone: lost = [] }, live = [], old = []) {
  const has = new Set(pack.paths), text = (p) => pack.read(p).toString("utf8"), out = [], lines = redirects(has.has("_redirects") ? text("_redirects") : ""), moves = new Map(lines);
  const there = (a) => (a === "/" ? has.has("index.html") : has.has(a.slice(1)) || has.has(a.slice(1) + ".html"));
  // 1. everything readers know
  const owed = [...new Set([...pages, ...files, ...live])].filter((a) => !(a in retired)); out.push(...named(owed.filter((a) => !there(a))));
  for (const [a, to] of Object.entries(retired)) if (there(a)) out.push(`${a} is retired, and still in the package`); else if (moves.get(a) !== to || !there(to)) out.push(`${a} is retired and does not lead to ${to}`);
  for (const a of lost) if (there(a)) out.push(`${a} is a page now. Take it off the list "gone" in site/addresses.json`); else if (a in retired || moves.has(a)) out.push(`${a} leads to ${retired[a] ?? moves.get(a)}, and site/addresses.json says that no page takes its place`);
  // a redirect answers before the files are looked at, so one that has the address of a page would hide that page
  for (const [a, to] of moves) if (there(a)) out.push(`${a} leads to ${to}, so nobody could open the page ${a}`); else if (moves.has(to) || !there(to)) out.push(`${a} leads to ${to}, and that is not a page`);
  { const twice = [...new Set(lines.map((l) => l[0]).filter((a, i, all) => all.indexOf(a) !== i))]; if (twice.length) out.push(`_redirects has ${twice.slice(0, 4).join(", ")} twice`); if (lines.length > REDIRECTS) out.push(`_redirects has ${lines.length} lines, and Spacefast takes ${REDIRECTS} (REDIRECTS in package.mjs)`); }
  // 2. everything the pages, the scripts and the lists ask for
  const gone = new Map(), need = (from, a) => { if (!there(a) && !moves.has(a) && !BUILT_IN.test(a) && !gone.has(a)) gone.set(a, from); };
  const clean = (u) => { u = u.replace(SITE, "").replace(/[?#].*$/, ""); try { return decodeURI(u) || "/"; } catch { return u; } };
  const along = new Set(old); for (const p of pack.paths) {
    const x = extname(p); if (!ASKED.has(x) || along.has(p)) continue; const s = text(p);
    if (x === ".js") for (const [, q] of s.matchAll(/(?:from|import)\s*\(?\s*["'`](\.{1,2}\/[^"'`]+)["'`]/g)) need(p, "/" + posix.join(posix.dirname(p), q));
    if (x === ".html") for (const [, u] of s.matchAll(/\s(?:href|src|action|poster|data-find)="((?:https:\/\/primitiv\.es)?\/(?!\/)[^"]*|https:\/\/primitiv\.es)"/g)) need(p, clean(u));
    if (x === ".xml" || x === ".txt" || x === ".md") for (const [, u] of s.matchAll(/(https:\/\/primitiv\.es(?:\/[^\s"'<>)?#\]]*)?)/g)) need(p, clean(u.replace(/[.,:]$/, "")));
    for (const [, u] of s.matchAll(/["'\s(,`]((?:https:\/\/primitiv\.es)?\/(?:i|v|a)\/[^\s"'`?#)<>,\\]+)/g)) need(p, clean(u));
  }
  for (const [a, from] of gone) out.push(`${a.slice(1) || "/"} is missing, and ${from} asks for it`);
  // 3. the lists that lead to the pages know all of them
  const mine = pagesOf(pack.paths), inner = mine.filter((a) => !PLAIN.includes(a)), lack = (where, set, all) => { const l = all.filter((a) => !set.has(a)); if (l.length) out.push(`${where} does not have ${l.slice(0, 4).join(", ")}${l.length > 4 ? ` and ${l.length - 4} more` : ""}`); };
  if (!inner.length) out.push("There is no field in this package");
  if (has.has("sitemap.xml")) { const told = new Set([...text("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => clean(m[1]))); lack("sitemap.xml", told, mine.filter((a) => a !== "/404")); for (const a of told) if (moves.has(a)) out.push(`sitemap.xml has ${a}, which only leads to ${moves.get(a)}`); }
  if (has.has("all.html")) lack("The Index", new Set([...text("all.html").matchAll(/\shref="(\/[^"?#]*)/g)].map((m) => m[1])), inner);
  const home = has.has("index.html") ? text("index.html") : "", find = /data-find="\/([^"]+)"/.exec(home)?.[1]; if (home && !find) out.push("The front page does not say where Search has its list");
  const json = (p, take) => { try { return new Set(take(JSON.parse(text(p)))); } catch { out.push(`${p} cannot be read`); return new Set(inner); } };
  if (find && has.has(find)) lack("Search", json(find, (d) => [...d.fields.map((f) => f.href), ...d.drawings.map((d) => d[3])]), inner);
  if (!has.has("a/names.json")) out.push("a/names.json is missing, and Requests asks for it"); else lack("a/names.json", json("a/names.json", (d) => d.map((n) => n[1])), inner);
  if (!pack.paths.some((p) => /^[iv]\//.test(p))) out.push("There is no picture in this package");
  // 4. browsers and search engines look for the character set in the first 1,024 bytes. prepare.mjs sees to it that it is there only once
  const late = pagesOf(pack.paths.filter((p) => p.endsWith(".html") && !pack.read(p).subarray(0, 1024).includes('<meta charset="utf-8">'))); if (late.length) out.push(`${late.slice(0, 4).join(", ")}${late.length > 4 ? ` and ${late.length - 4} more` : ""}: the character set does not stand whole in the first 1,024 bytes`);
  return out;
}
/** A folder as faults() wants it. */
export const packed = (dir) => ({ paths: list(dir), read: (p) => readFileSync(join(dir, p)) });
