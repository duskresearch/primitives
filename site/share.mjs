// Draws what people see when they share a page: card.jpg, a picture, and for the main pages and the fields also clip.mp4, a few seconds that start on that picture and go around. Both come from the drawing itself, frame by frame, so nothing is ever dropped or blurred.
//   node site/share.mjs                     every page that is built and has changed. It may be stopped at any time and goes on where it was
//   node site/share.mjs --check             draws nothing: which share pictures are older than their page?
//   node site/share.mjs optics chess/fork   only these (optics is the field with all its primitives, optics/film the field page alone).   --pictures  no videos.   --force  also what has not changed.   --out <folder>  put them there and leave site/.stills alone.   --part 0/2  every second page, to share the work between two
// They are kept in site/.stills/<page>, and site/build.mjs puts them on the site. How a card is composed is in site/share/draw.mjs, and which move each page makes in site/share/moves.mjs.
import { spawn } from "node:child_process"; import { createHash } from "node:crypto"; import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs"; import http from "node:http"; import { loadavg } from "node:os"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
import { build } from "esbuild"; import sharp from "sharp";
import { curl } from "./engine/text.mjs"; import { fields, find } from "./plan.mjs"; import { chromium, here } from "./shoot.mjs"; import { fileOf, folderOf, isBuilt, out as kept } from "./stills.mjs"; import { guess, moves, steps } from "./share/moves.mjs"; import { LINE } from "./share/line.mjs";

const BIRD = join(here, "landing/primitive/stills/starling.png"), VERSION = "2" + createHash("sha1").update(readFileSync(BIRD)).digest("hex").slice(0, 8), FPS = 60, SIZE = [1200, 630], PIXELS = 2; // the picture has twice the pixels of the video
const args = process.argv.slice(2), has = (k) => args.includes("--" + k), opt = (k) => (has(k) ? args[args.indexOf("--" + k) + 1] : undefined);
const sleep = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
/** What a field says about itself is often two or three sentences. A card has room for the first. */
const short = (ask) => { const s = curl(ask); return s.length < 62 ? s : /^.+?[.!?](?=\s|$)/.exec(s)[0]; };

/** A page of the browser with the site's fonts, and a door through which it hands over pixels. */
export async function studio(gpu) {
  const css = readFileSync(join(here, "engine/page.css"), "utf8").match(/@font-face[^}]+}/g).join("").replaceAll("./fonts/", "/fonts/"), doors = new Map();
  const srv = http.createServer((q, r) => { const u = q.url.split("?")[0]; if (u.startsWith("/fonts/")) { r.setHeader("content-type", "font/woff2"); return r.end(readFileSync(join(here, "engine", u))); }
    if (u === "/starling.png") { r.setHeader("content-type", "image/png"); return r.end(readFileSync(BIRD)); }
    if (u.startsWith("/tile/")) { r.setHeader("content-type", "image/webp"); return r.end(readFileSync(join(kept, u.slice(6), "thumb-1000.webp"))); }
    if (q.method === "POST") { const parts = []; q.on("data", (d) => parts.push(d)); q.on("end", async () => { try { await doors.get(u)(Buffer.concat(parts)); r.end("ok"); } catch (e) { r.statusCode = 500; r.end(String(e)); } }); return; }
    r.setHeader("content-type", "text/html; charset=utf-8"); r.end(u === "/" ? `<!doctype html><style>${css}</style><p style="font:500 20px 'EB Garamond'">a<i>a</i></p>` : ""); });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const browser = await chromium().launch({ args: gpu ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : [] });
  return { url: `http://127.0.0.1:${srv.address().port}/`, browser, doors, close: async () => { await browser.close(); srv.closeAllConnections?.(); srv.close(); } };
}
/** H.264 that every app can play, at most about 2.4 million bits a second: 4:2:0, the index at the front, and the colors marked as sRGB so that the first frame and the picture are the same. */
export const encode = (file, [w, h], crf = 21) => { const p = spawn("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-r", String(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709", "-c:v", "libx264", "-profile:v", "high", "-level", "4.0", "-preset", "slow", "-tune", "animation", "-crf", String(crf), "-maxrate", "2400k", "-bufsize", "4800k", "-threads", "3", "-g", "600", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-colorspace", "bt709", "-movflags", "+faststart", "-an", file], { stdio: ["pipe", "inherit", "inherit"] }), end = new Promise((ok, no) => p.on("close", (c) => (c ? no(new Error("ffmpeg stopped with " + c)) : ok()))); return { put: (b) => new Promise((ok, no) => p.stdin.write(b, (e) => (e ? no(e) : ok()))), end: () => { p.stdin.end(); return end; } }; };

/** The pages without a drawing of their own (they say LINE), and the drawings on the wall of the Index: three columns of five. */
const WALL = ["optics/eye", "objects/zipper", "watches/tourbillon", "cooking/emulsion", "weather/hurricane", "spacetime/black-hole", "architecture/dome", "mechanics/pin-tumbler-lock", "astronomy/tides", "animals/gecko-foot", "chess/fork", "textiles/knit-stitch", "geology/volcano", "flight/propeller", "wheels/differential"];
const OWN = { index: "Index", primitives: "Primitives" }, SPECIAL = ["about", "requests"]; // the last two have drawings made for them: site/share/about.mjs and requests.mjs
const alias = { name: "own", setup(b) { b.onResolve({ filter: /^@(engine|fields)\// }, (a) => ({ path: join(here, a.path.slice(1)) })); } };
async function own(t) { if (t === "index") { const near = fields.flatMap((f) => f.primitives.map((p) => p.href.slice(1))).filter(isBuilt), picks = [...WALL.filter((w) => near.includes(w)), ...fields.filter((f) => !WALL.some((w) => w.startsWith(f.slug + "/"))).map((f) => f.primitives[0].href.slice(1)).filter(isBuilt)].slice(0, 15); wall = picks.slice(0, picks.length - (picks.length % 3)); }
  const name = OWN[t], code = (await build({ absWorkingDir: dirname(here), stdin: { contents: `export { Pieces, Wall } from ${JSON.stringify(join(here, "share/home.mjs"))};`, resolveDir: here, loader: "js" }, plugins: [alias], bundle: true, write: false, format: "esm", target: "es2022", logLevel: "silent" })).outputFiles[0].text, info = { name, ask: LINE, show: t, own: true, ...(t === "index" ? { tiles: wall.map((w) => "/tile/" + w) } : {}) }; return { t, code, info, key: createHash("sha1").update(VERSION + JSON.stringify(info) + code + (t === "index" ? wall.map((w) => statSync(join(folderOf(w), "thumb.webp")).size).join() : "")).digest("hex").slice(0, 16) }; }
let wall = [];
async function special(t) { const file = join(here, "share", t + ".mjs"), code = (await build({ absWorkingDir: dirname(here), stdin: { contents: `import all from ${JSON.stringify(file)}; export const { study, look } = all; export { Card } from ${JSON.stringify(join(here, "share/draw.mjs"))};`, resolveDir: here, loader: "js" }, bundle: true, write: false, format: "esm", target: "es2022", logLevel: "silent" })).outputFiles[0].text, { default: all } = await import(file), info = { name: all.name, ask: all.line, move: all.move }; return { t, code, info, key: createHash("sha1").update(VERSION + JSON.stringify(info) + code).digest("hex").slice(0, 16) }; }
export async function job(t) {
  if (SPECIAL.includes(t)) return special(t);
  if (OWN[t]) return own(t);
  const [f] = t.split("/"), code = (await build({ absWorkingDir: dirname(here), stdin: { contents: `export { default as study } from ${JSON.stringify(fileOf(t))}; export { default as look } from ${JSON.stringify(join(here, "fields", f, "look.mjs"))}; export { Card } from ${JSON.stringify(join(here, "share/draw.mjs"))};`, resolveDir: here, loader: "js" }, bundle: true, write: false, format: "esm", target: "es2022", logLevel: "silent" })).outputFiles[0].text, { default: study } = await import(fileOf(t));
  const file = join(folderOf(t), "meta.json"), quiet = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).quiet ?? [] : [], { step, ...chosen } = moves[t] ?? {}, move = chosen.go || chosen.length ? chosen : { ...guess(study, { restless: !!study.live && !quiet.includes(0), to: step ?? steps[t] }), ...chosen }, info = { name: curl(find(t).name), ask: short(study.ask), move };
  return { t, code, info, restless: !!study.live && !quiet.includes(0), key: createHash("sha1").update(VERSION + JSON.stringify(info) + code).digest("hex").slice(0, 16) };
}
/** With --keep a page keeps the layout that its card has: the corner of the words, the size and the place of the drawing. Two layouts can be nearly as good, and another run may choose the other one. */
const sameLayout = (j) => { const f = join(OWN[j.t] || SPECIAL.includes(j.t) ? join(kept, "_" + j.t) : folderOf(j.t), "card.json"); if (j.info.own || !existsSync(f)) return j; const c = JSON.parse(readFileSync(f, "utf8")); return { ...j, info: { ...j.info, move: { ...j.info.move, at: c.at, zoom: c.zoom, shift: c.shift } } }; };
/** Draws one page. Everything is written under another name first, so that a stop in the middle leaves nothing half done. */
async function draw(S, page, j, dir, pictures) {
  mkdirSync(dir, { recursive: true }); await page.goto(S.url); const t0 = Date.now(), id = "/" + createHash("sha1").update(j.t).digest("hex").slice(0, 8);
  const told = await page.evaluate(async ([code, info]) => { const m = await import(URL.createObjectURL(new Blob([code], { type: "text/javascript" }))); globalThis.card = info.tiles ? new m.Wall(info) : info.own ? new m.Pieces(info) : new m.Card(m.study, m.look, info); return globalThis.card.open(); }, [j.code, j.info]);
  S.doors.set(id + "p", async (b) => { let q = 90, out; do { out = await sharp(b, { raw: { width: SIZE[0] * PIXELS, height: SIZE[1] * PIXELS, channels: 4 } }).removeAlpha().jpeg({ quality: q, mozjpeg: true, chromaSubsampling: "4:4:4" }).toBuffer(); q -= 5; } while (out.length > 550e3 && q > 60); writeFileSync(join(dir, "card.new"), out); });
  await page.evaluate(async ([id, px]) => { const c = globalThis.card.paint(0, px), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; const r = await fetch(id + "p", { method: "POST", body: d }); if (!r.ok) throw new Error(await r.text()); }, [id, PIXELS]); renameSync(join(dir, "card.new"), join(dir, "card.jpg"));
  let mp4 = 0; if (!pictures) { const tmp = join(dir, "clip.new.mp4"), E = encode(tmp, SIZE), n = Math.round(told.length * FPS); S.doors.set(id, E.put);
    await page.evaluate(async ([id, n, fps, px]) => { let c, wait = null; for (let i = 0; i < n; i++) { c = globalThis.card.frame(i / fps, 1, c); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; if (wait) await wait; wait = fetch(id, { method: "POST", body: d }).then(async (r) => { if (!r.ok) throw new Error(await r.text()); }); } await wait; }, [id, n, FPS]); await E.end(); renameSync(tmp, join(dir, "clip.mp4")); mp4 = statSync(join(dir, "clip.mp4")).size; }
  S.doors.clear(); const card = { key: j.key, ...told, jpg: statSync(join(dir, "card.jpg")).size, mp4 }; writeFileSync(join(dir, "card.json"), JSON.stringify(card)); return { ...card, took: (Date.now() - t0) / 1000 };
}
/** Frames of a video at these seconds (or twelve spread over it), as raw pixels. */
export async function moments(t, at) {
  const j = await job(t.replace(/\/film$/, "")), S = await studio(!!j.info.own), page = await S.browser.newPage(), frames = []; await page.goto(S.url); S.doors.set("/f", async (b) => { frames.push(b); });
  const told = await page.evaluate(async ([code, info]) => { const m = await import(URL.createObjectURL(new Blob([code], { type: "text/javascript" }))); globalThis.card = info.tiles ? new m.Wall(info) : info.own ? new m.Pieces(info) : new m.Card(m.study, m.look, info); return globalThis.card.open(); }, [j.code, j.info]);
  for (const s of at ?? Array.from({ length: 12 }, (_, i) => (told.length * i) / 12)) await page.evaluate(async (s) => { const c = globalThis.card.frame(s, 1), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; await fetch("/f", { method: "POST", body: d }); }, s); await S.close(); return { told, frames };
}
/** Only the main pages and the fields have a video. A primitive has a picture for now. --videos draws them for primitives too. */
export const hasVideo = (t) => !t.includes("/") || t.endsWith("/film") || has("videos");
/** The pages whose card was drawn from something else than what is here now: another name, question, drawing or tagline. Draws nothing. */
export async function stale(targets, { missing = true } = {}) {
  const old = [], place = (t) => (OWN[t] || SPECIAL.includes(t) ? join(kept, "_" + t) : folderOf(t)); for (let i = 0; i < targets.length; i += 24) await Promise.all(targets.slice(i, i + 24).map(async (t) => { const f = join(place(t), "card.json"); if (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")).key !== (await job(t)).key : missing) old.push(t); })); return old.sort();
}
/** Every page that has a card. */
export const everyPage = () => [...Object.keys(OWN), ...SPECIAL, ...fields.flatMap((f) => [f.slug, ...f.primitives.map((p) => p.href.slice(1))]).filter(isBuilt)];
export async function share(targets, { pictures = false, force = false, out, say = console.log } = {}) {
  const place = (t) => (out ? join(out, t.replace("/", "--")) : OWN[t] || SPECIAL.includes(t) ? join(kept, "_" + t) : folderOf(t)), jobs = [], still = (t) => pictures || !hasVideo(t);
  for (const t of targets) { const j = await job(t), f = join(place(t), "card.json"); if (existsSync(f)) { const k = JSON.parse(readFileSync(f, "utf8")); if (!force && k.key === j.key && (still(t) || k.mp4)) continue; } jobs.push(j); }
  if (!jobs.length) return { made: 0, failed: [] }; const S = await studio(jobs.some((j) => j.info.own)), failed = []; let page = await S.browser.newPage(), n = 0;
  for (const j of jobs) { for (let i = 0; !still(j.t) && !process.env.LEAD && loadavg()[0] > 8 && i < 40; i++) await sleep(15); // this Mac is shared
    if (n++ % 40 === 39) { await page.close(); page = await S.browser.newPage(); }
    try { const r = await draw(S, page, has("keep") ? sameLayout(j) : j, place(j.t), still(j.t)); say(`${n}/${jobs.length} ${j.t}  ${r.length.toFixed(1)}s, ${Math.round(r.jpg / 1e3)} + ${Math.round(r.mp4 / 1e3)} kB, words ${r.at}, x${r.zoom}, ${r.hit > 0.03 ? "TOUCHES " + r.hit + ", " : ""}${r.contrast < 4 ? "FAINT, " : ""}${r.took.toFixed(1)}s`); } catch (e) { failed.push([j.t, e.message.split("\n")[0]]); say(`✗ ${j.t}: ${e.message.split("\n")[0]}`); await page.close().catch(() => {}); page = await S.browser.newPage(); } }
  await S.close(); return { made: jobs.length - failed.length, failed };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const part = has("part") ? opt("part").split("/").map(Number) : [0, 1], only = args.filter((a, i) => !a.startsWith("--") && !["--out", "--part"].includes(args[i - 1])), all = everyPage(), want = only.length ? all.filter((t) => only.some((o) => t === o || t.startsWith(o + "/") || t + "/film" === o)) : all, mine = want.filter((_, i) => i % part[1] === part[0]);
  if (has("check")) { const old = await stale(mine); console.log(old.length ? `${old.length} of ${mine.length} share pictures are older than their page: ${old.slice(0, 12).join(", ")}${old.length > 12 ? " and more" : ""}` : `All ${mine.length} share pictures belong to what is here`); process.exit(old.length ? 1 : 0); }
  const r = await share(mine, { pictures: has("pictures"), force: has("force"), out: opt("out") }); console.log(`${mine.length} pages, ${r.made} drawn, ${r.failed.length} failed`); process.exitCode = r.failed.length ? 1 : 0;
}
