// check.mjs for every page at once. It takes 100 seconds on one core, and until 29 December 2026 every build spent them, also when only a word on the front page had changed. Now four cores share it, and what was checked is not checked again until something changes that the check reads.
import { createHash } from "node:crypto"; import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url"; import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
const here = dirname(fileURLToPath(import.meta.url)), kept = join(here, ".stills/checked.json"), CORES = 4;
/** Everything a check can read: the drawings, the engine, the words around them, and the scripts beside this one. build.mjs only calls it, and overlap.mjs and serve.mjs look at the finished pages. */
function reads() {
  const walk = (d) => readdirSync(join(here, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.(mjs|js|json|css)$/.test(e.name) ? [join(d, e.name)] : [])), top = readdirSync(here).filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs") && !["build.mjs", "overlap.mjs", "serve.mjs"].includes(f));
  const h = createHash("sha256").update(process.version); for (const f of [...walk("fields"), ...walk("engine"), ...walk("pages"), ...top].sort()) h.update(f + "\n").update(readFileSync(join(here, f))); return h.digest("hex");
}
/** { page: [what is wrong with it] }, only for pages with something wrong. */
export async function checked(targets) {
  const key = reads(); if (existsSync(kept)) { const k = JSON.parse(readFileSync(kept, "utf8")), had = new Set(k.pages); if (k.key === key && targets.every((t) => had.has(t))) return { bad: k.bad, again: 0 }; }
  const bad = {}, parts = Array.from({ length: CORES }, (_, i) => targets.filter((_, j) => j % CORES === i)); let done = 0;
  await Promise.all(parts.filter((p) => p.length).map((pages) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { pages }, argv: [] }); w.on("message", (m) => { Object.assign(bad, m.bad); done += m.done; }); w.on("error", no); w.on("exit", (c) => (c ? no(new Error("A check stopped with " + c)) : ok())); })));
  if (done !== targets.length) throw new Error(`Only ${done} of ${targets.length} pages were checked`); if (key !== reads()) throw new Error("Something changed while the pages were being checked, so nobody knows what was checked. Build again"); mkdirSync(dirname(kept), { recursive: true }); writeFileSync(kept, JSON.stringify({ key, pages: targets, bad })); return { bad, again: done };
}
if (!isMainThread) { const { check } = await import("./check.mjs"), bad = {}; for (const t of workerData.pages) { const r = await check(t); if (r.length) bad[t] = r; } parentPort.postMessage({ bad, done: workerData.pages.length }); }
