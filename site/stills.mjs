// Renders every still picture the site needs from the drawings themselves, and keeps them in site/.stills until a drawing changes.
//   node site/stills.mjs            everything built      node site/stills.mjs optics chess/fork      only these
// For each page: wide.webp and tall.webp (what shows before the drawing runs), thumb.webp (galleries), share.jpg (link previews),
// and for a primitive s0 to s3.webp (the drawing at four moments); for a field cover.webp (the shelf on the front page).
// wide and tall also come as AVIF, less than half the size, and the others in a smaller size for smaller screens (thumb-560.webp).
// meta.json keeps `quiet`: the steps on which nothing moves by itself. There the reader lets the page rest.
// header.json keeps what lies behind the header on the steps that give their words another color (on): see headers().
import { curl } from "./engine/text.mjs";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";
import { fields, find } from "./plan.mjs";
import { tail, titleSize } from "./pages/template.mjs";
import { chromium, here, serve } from "./shoot.mjs";

export const out = join(here, ".stills");
const VERSION = 11;
export const isBuilt = (t) => existsSync(join(here, "fields", t.includes("/") ? t + ".mjs" : t + "/film.mjs"));
export const fileOf = (t) => join(here, "fields", t.includes("/") ? t + ".mjs" : t + "/film.mjs");
export const folderOf = (t) => join(out, t.includes("/") ? t : t + "/film");

/** Runs in the page: draws one study at every size and hands back pictures. */
const inPage = `
import { Stage, fontsReady } from ${JSON.stringify(join(here, "engine/stage.mjs"))};
import { inkOn, mix } from ${JSON.stringify(join(here, "engine/color.mjs"))};
export async function shots(study, look, { name, ask, size, tail }) {
  await fontsReady();
  const film = !!study.flow, grab = (c, type, q) => new Promise((ok) => c.toBlob(async (b) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); ok(btoa(s)); }, type, q));
  const render = (w, h, pose, { thumb = false, tall, scale = 1, words, focus } = {}) => {
    const c = document.createElement("canvas"), s = new Stage(c, study, look, { thumb }); if (tall && !thumb && !film && w === 430) s.reach = [titleReach(c.getContext("2d"))]; s.resize(w, h, h, scale, tall ?? w < h * 0.86);
    const at = Math.max(0, Math.min(pose, s.poses.length - 1)), p = s.poses[Math.round(at)], ground = look[p.flood] ?? p.flood ?? look.ground;
    s.since = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, Infinity]));
    s.render(at, (study.still ?? 0) + (study.live && !words ? at * 0.7 : 0), { still: true });
    const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; const x = o.getContext("2d"); x.fillStyle = ground; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0);
    if (words) { x.scale(scale, scale); words(x, w, h, look[p.on] ?? p.on ?? ground, !!p.on); }
    return o;
  };
  const wrap = (x, text, max) => { const lines = []; let l = ""; for (const w of text.split(" ")) { if (l && x.measureText(l + " " + w).width > max) { lines.push(l); l = w; } else l = l ? l + " " + w : w; } lines.push(l); return lines; };
  // how far the title reaches up from the bottom of a phone 430 wide, as page.css sets it, so that this picture and the page agree
  const titleReach = (x) => { const t = size; x.save(); x.letterSpacing = -0.034 * t + "px"; x.font = "500 " + t + 'px "EB Garamond"'; const a = wrap(x, name, Math.min(390, 7.6 * t)).length; x.letterSpacing = "-0.17px"; x.font = 'italic 400 21px "EB Garamond"'; const b = wrap(x, ask, 390).length; x.restore(); return 26 + a * 0.86 * t + (tail ? 0.235 : 0.11) * t + 8.4 + b * 25.6; };
  const share = (x, w, h, ground, solid) => {
    const ink = inkOn(look, ground), m = 48; x.fillStyle = ink; x.textBaseline = "alphabetic";
    let size = name.length > 22 ? 78 : name.length > 15 ? 92 : 118; x.letterSpacing = -0.03 * size + "px"; x.font = '500 ' + size + 'px "EB Garamond"'; let T = wrap(x, name, name.length > 22 ? w * 0.56 : w - 2 * m); 
    x.letterSpacing = "-0.2px"; x.font = 'italic 400 31px "EB Garamond"'; let A = wrap(x, ask, 620); if (A.length > 2) { x.font = 'italic 400 27px "EB Garamond"'; A = wrap(x, ask, 760).slice(0, 3); }
    const lh = 36, th = size * 0.88, top = h - m - A.length * lh - T.length * th - 6;
    // a soft patch of ground behind the words only, so the drawing beside them stays whole
    const askFont = x.font, wide = Math.max(...A.map((l) => x.measureText(l).width)); x.letterSpacing = -0.03 * size + "px"; x.font = '500 ' + size + 'px "EB Garamond"'; const W = Math.max(wide, ...T.map((l) => x.measureText(l).width)); x.font = askFont; x.letterSpacing = "-0.2px";
    if (!solid) { const rx = W * 0.66 + 90, ry = (h - top) * 0.78 + 50, g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, ground + "f0"); g.addColorStop(0.62, ground + "d8"); g.addColorStop(1, ground + "00"); x.save(); x.translate(m + W * 0.44, top + (h - top) * 0.52); x.scale(rx, ry); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); } x.fillStyle = ink;
    A.forEach((l, i) => x.fillText(l, m, h - m - 4 - (A.length - 1 - i) * lh));
    x.letterSpacing = -0.03 * size + "px"; x.font = '500 ' + size + 'px "EB Garamond"'; T.forEach((l, i) => x.fillText(l, m - 5, h - m - A.length * lh - 30 - (T.length - 1 - i) * th));
    // the site's name goes in the top left corner, or in the first other corner that the drawing leaves free
    x.letterSpacing = "-0.2px"; x.font = '500 27px "EB Garamond"'; const long = x.measureText("Primitives").width, spots = [[m, 60], [w - m - long, 60], [w - m - long, h - m - 4]];
    const busy = ([u, v]) => { const k = x.getTransform().a, d = x.getImageData((u - 12) * k, (v - 30) * k, (long + 24) * k, 44 * k).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 40) n++; return n / (d.length / 16); };
    const load = spots.map(busy), pick = load.findIndex((v) => v < 0.01); x.fillText("Primitives", ...spots[pick >= 0 ? pick : load.indexOf(Math.min(...load))]);
  };
  const n = new Stage(document.createElement("canvas"), study, look).poses.length, last = n - 1 - (study.handles?.length || study.buttons?.length || study.play ? 1 : 0), R = {};
  R.wide = [await grab(render(1600, 1000, 0, { scale: 1.8 })), 2880, 1800]; R.tall = [await grab(render(430, 932, 0, { tall: true, scale: 3 })), 1290, 2796];
  R.share = [await grab(render(1200, 630, 0, { words: share, tall: false })), 1200, 630];
  if (film) { R.cover = [await grab(render(480, 600, study.cover ?? 0, { tall: true, scale: 2.5 })), 1200, 1500]; R.thumb = [await grab(render(450, 450, study.thumb ?? 0, { thumb: true, scale: 1600 / 450 })), 1600, 1600]; }
  else {
    R.thumb = [await grab(render(450, 450, study.thumb ?? 0, { thumb: true, scale: 1600 / 450 })), 1600, 1600];
    const picks = study.strip ?? (last <= 4 ? [1, 2, 3, last] : [1, Math.round(1 + (last - 1) / 3), Math.round(1 + (2 * (last - 1)) / 3), last]); R.picks = [...new Set(picks)];
    for (const [i, k] of R.picks.entries()) R["s" + i] = [await grab(render(400, 400, k, { thumb: true, scale: 2.5 })), 1000, 1000];
  }
  // A step is quiet when it looks the same at eight moments of its clock, on a wide screen and on a phone
  R.quiet = [];
  if (study.live) {
    const N = n, held = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, Infinity])), eyes = [[720, 450, false], [390, 844, true]].map(([w, h, tall]) => { const c = document.createElement("canvas"), s = new Stage(c, study, look); s.resize(w, h, h, 1, tall); return { c, s, x: c.getContext("2d", { willReadFrequently: true }) }; });
    const look1 = ({ c, s, x }, i, dt) => { s.since = { ...held, beat: 60 + dt }; s.render(i, (study.still ?? 0) + 40 + dt, { hands: i === N - 1 }); return x.getImageData(0, 0, c.width, c.height).data; };
    for (let i = 0; i < N; i++) if (eyes.every((e) => { const a = look1(e, i, 0); return [0.37, 1.13, 2.9, 5.3, 8.1, 13.7, 21.2].every((dt) => { const b = look1(e, i, dt); for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) + Math.abs(a[k + 3] - b[k + 3]) > 8) return false; return true; }); })) R.quiet.push(i);
  }
  return R;
}`;

/** Runs in the page: on every step with `on`, is that color behind the name of the site (1), the menu (2) and the buttons (4), or the page's own? For a wide screen and for a phone, where the buttons always stand with the words. */
const behind = `
import { Stage } from ${JSON.stringify(join(here, "engine/stage.mjs"))};
export function headers(study, look) {
  const out = {}, x0 = new OffscreenCanvas(1, 1).getContext("2d"), rgb = (c) => { x0.fillStyle = c; x0.fillRect(0, 0, 1, 1); return [...x0.getImageData(0, 0, 1, 1).data]; }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const [side, w, h, zones] of [[0, 1440, 900, [[49, 34, 84, 26], [1200, 34, 191, 26]]], [1, 390, 844, [[20, 12, 76, 26], [190, 12, 180, 26]]]]) {
    const c = document.createElement("canvas"), s = new Stage(c, study, look); s.resize(w, h, h, 1, side === 1); s.since = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, Infinity]));
    s.poses.forEach((p, i) => {
      if (!p.on) return; const on = rgb(look[p.on] ?? p.on), ground = rgb(look[p.flood] ?? p.flood ?? look.ground); s.render(i, study.still ?? 0, { still: true });
      out[i] ??= [0, 4]; (side ? zones : [...zones, [p.buttons === "left" ? 49 : 1231, 812, 160, 36]]).forEach((z, k) => { const d = s.ctx.getImageData(...z).data; let n = 0, all = 0; for (let j = 0; j < d.length; j += 16) { const a = d[j + 3] / 255, q = [0, 1, 2].map((m) => d[j + m] * a + ground[m] * (1 - a)); all++; if (far(q, on) < far(q, ground)) n++; } if (n > all * 0.6) out[i][side] |= 1 << k; });
    });
  }
  return out;
}`;
/** Finds out for each page where its header lies on another color, and keeps the answer until the drawing changes. */
export async function headers(targets) {
  const jobs = []; for (const t of targets) {
    if (!/\bon: ["'(]/.test(readFileSync(fileOf(t), "utf8"))) continue;
    const b = await build({ absWorkingDir: dirname(here), stdin: { contents: `export { default as study } from ${JSON.stringify(fileOf(t))}; export { default as look } from ${JSON.stringify(join(here, "fields", t.split("/")[0], "look.mjs"))}; ${behind}`, resolveDir: here, loader: "js" }, bundle: true, write: false, format: "esm", target: "es2022", logLevel: "silent" });
    const code = b.outputFiles[0].text, key = createHash("sha1").update(code).digest("hex").slice(0, 16), file = join(folderOf(t), "header.json"); if (existsSync(file) && JSON.parse(readFileSync(file, "utf8")).key === key) continue; jobs.push({ t, code, key, file });
  }
  if (!jobs.length) return 0; const srv = await serve({ "/": "<!doctype html>" }), browser = await chromium().launch(), page = await browser.newPage(); await page.goto(srv.url + "/");
  for (const j of jobs) { const steps = await page.evaluate(async (code) => { const m = await import(URL.createObjectURL(new Blob([code], { type: "text/javascript" }))); return m.headers(m.study, m.look); }, j.code); mkdirSync(dirname(j.file), { recursive: true }); writeFileSync(j.file, JSON.stringify({ key: j.key, steps })); }
  await browser.close(); srv.close(); return jobs.length;
}

export async function stills(targets, { quiet = false } = {}) {
  const jobs = [];
  for (const t of targets) {
    const [f] = t.split("/"), b = await build({ absWorkingDir: dirname(here), stdin: { contents: `export { default as study } from ${JSON.stringify(fileOf(t))}; export { default as look } from ${JSON.stringify(join(here, "fields", f, "look.mjs"))}; ${inPage}`, resolveDir: here, loader: "js" }, bundle: true, write: false, format: "esm", target: "es2022", logLevel: "silent" });
    const code = b.outputFiles[0].text, name = find(t).name, key = createHash("sha1").update(VERSION + name + code).digest("hex").slice(0, 16), meta = join(folderOf(t), "meta.json");
    if (existsSync(meta) && JSON.parse(readFileSync(meta, "utf8")).key === key) continue; jobs.push({ t, code, name, key });
  }
  if (!jobs.length) return { made: 0, failed: [] };
  const routes = { "/": `<!doctype html><style>${readFileSync(join(here, "engine/page.css"), "utf8").match(/@font-face[^}]+}/g).join("").replaceAll("./fonts/", "/fonts/")}</style><p style="font:500 20px 'EB Garamond'">a<i>a</i></p><p style="font:14px 'Libre Franklin'">a</p>` }, srv = await serve(routes), browser = await chromium().launch(), failed = [];
  let next = 0, done = 0; const workers = +(process.env.WORKERS ?? 2); // few, because this Mac is shared
  await Promise.all(Array.from({ length: Math.min(workers, jobs.length) }, async () => {
    let page = await browser.newPage(), used = 0;
    while (next < jobs.length) {
      const j = jobs[next++]; if (used++ > 40) { await page.close(); page = await browser.newPage(); used = 0; }
      try {
        await page.goto(srv.url + "/"); const { default: study } = await import(fileOf(j.t));
        const R = await page.evaluate(async ([code, info]) => { const u = URL.createObjectURL(new Blob([code], { type: "text/javascript" })), m = await import(u); return m.shots(m.study, m.look, info); }, [j.code, { name: curl(j.name), ask: curl(study.ask), size: titleSize(j.name, 430), tail: tail(j.name) }]);
        const dir = folderOf(j.t); mkdirSync(dir, { recursive: true });
        for (const k in R) { if (k === "picks" || k === "quiet") continue; const png = Buffer.from(R[k][0], "base64"); if (k === "share") { writeFileSync(join(dir, "share.jpg"), await sharp(png).jpeg({ quality: 88, mozjpeg: true }).toBuffer()); continue; }
          // each picture at its full size, for a sharp screen, and smaller for the rest. The poster behind a page is only there until the drawing starts
          const poster = k === "wide" || k === "tall", small = poster ? [k === "wide" ? 1600 : 860] : k === "thumb" ? [560, 1000] : [560], webp = async (w) => (w ? sharp(png).resize(w) : sharp(png)).webp({ quality: poster ? 80 : 82, effort: 4 }).toBuffer();
          writeFileSync(join(dir, k + ".webp"), await webp(poster ? small[0] : 0)); if (poster) { writeFileSync(join(dir, k + ".avif"), await sharp(png).avif({ quality: 46, effort: 3 }).toBuffer()); writeFileSync(join(dir, `${k}-${small[0]}.avif`), await sharp(png).resize(small[0]).avif({ quality: 48, effort: 4 }).toBuffer()); } else for (const w of small) writeFileSync(join(dir, `${k}-${w}.webp`), await webp(w)); }
        writeFileSync(join(dir, "meta.json"), JSON.stringify({ key: j.key, picks: R.picks, quiet: R.quiet }));
      } catch (e) { failed.push([j.t, e.message.split("\n")[0]]); }
      if (!quiet && ++done % 25 === 0) console.log(`  ${done} of ${jobs.length} pages drawn`);
    }
    await page.close();
  }));
  await browser.close(); srv.close(); return { made: jobs.length - failed.length, failed };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("--")), all = fields.flatMap((f) => [f.slug, ...f.primitives.map((p) => p.href.slice(1))]).filter(isBuilt), want = only.length ? all.filter((t) => only.some((o) => t === o || t.startsWith(o + "/"))) : all;
  const r = await stills(want); console.log(`${want.length} pages, ${r.made} drawn, ${r.failed.length} failed`); for (const [t, m] of r.failed) console.log(`✗ ${t}: ${m}`); process.exitCode = r.failed.length ? 1 : 0;
}
