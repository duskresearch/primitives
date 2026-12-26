// See a page without deploying it. Renders the real page in headless Chromium and saves contact sheets.
//   node site/shoot.mjs optics/iris-diaphragm            both sheets: desktop 1440x900 and phone 390x844
//   node site/shoot.mjs optics                           the field's film
//   node site/shoot.mjs optics/refraction --pose 3       one pose, full size, desktop and phone
//   node site/shoot.mjs optics/refraction --pose 3.5     halfway through the move from 3 to 4
//   --only desktop|phone|sideways|small|tablet|laptop|full|wide (sideways is a phone on its side; small is what a phone shows between its browser's bars, laptop what a small laptop shows)   --t 1.5 (clock, seconds)   --since release=0.8 (seconds after a button)   --set key=value (hold a number)   (several: --set k=4,odd=1)
//   --pose 2,3,5 --sheet                                 only these poses, together on one sheet: the quickest way to check a fix
//   --full                                               everything at once: both sheets, the moves (desktop) and the last screen (desktop)
//   --between                                            the moves: every step caught three times on its way to the next
//   --hands                                              the last screen: every grip at five places on its path, every button at five moments
//   --watch 6                                            the running clock: 12 frames over six seconds, to see that a loop joins up (add --pose)
//   --close 0.3,0.2,0.25,0.25                            with --pose: one part of the screen (x, y, width, height as fractions), enlarged
//   --thumb                                              the small picture used in galleries
// It also lists problems: errors, labels off the screen, labels on top of each other or under the words, slow frames.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import http from "node:http";
import { build } from "esbuild";
import { turn } from "./queue.mjs";

export const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
export const chromium = () => { return require("playwright-core").chromium; };

const arg = (k) => { const i = process.argv.indexOf("--" + k); if (i >= 0 && process.argv.indexOf("--" + k, i + 1) > 0) { console.log(`--${k} is given twice. Join the values with commas: --${k} a=1,b=2`); process.exit(1); } return i < 0 ? undefined : process.argv[i + 1]?.startsWith("--") ? true : process.argv[i + 1] ?? true; };

/** Bundle one study into a page exactly as the site does. */
export async function pageFor(target) {
  const [field, slug] = target.split("/"), T = await import("./pages/template.mjs");
  const file = join(here, "fields", field, (slug ?? "film") + ".mjs"), lookFile = join(here, "fields", field, "look.mjs");
  if (!existsSync(file)) throw new Error(`No file ${file}`);
  const study = (await import(pathToFileURL(file) + `?${Date.now()}`)).default, look = (await import(pathToFileURL(lookFile) + `?${Date.now()}`)).default;
  const { find } = await import("./plan.mjs"), F = find(field), name = find(target)?.name ?? slug ?? field;
  const out = await build({ stdin: { contents: `import study from ${JSON.stringify(file)}; import look from ${JSON.stringify(lookFile)}; import { mount } from ${JSON.stringify(join(here, "engine/reader.mjs"))}; window.__run = mount(study, look); window.__study = study;`, resolveDir: here, loader: "js" }, bundle: true, write: false, format: "esm", target: "es2022", logLevel: "silent" });
  const css = readFileSync(join(here, "engine/page.css"), "utf8").replaceAll("./fonts/", "/fonts/");
  const body = `<main>${T.stage(study, { name, ask: study.ask ?? "", links: slug ? [[F?.name ?? field, "/" + field]] : [], families: F?.families })}${study.flow ? "" : T.notes(study, {})}</main>${T.foot()}`;
  return { study, look, name, html: T.shell({ title: name, look, css: `<style>${css}</style>`, body, script: `<script type="module">${out.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script>` }) };
}
export async function serve(routes) {
  const server = http.createServer((q, r) => { const u = q.url.split("?")[0]; if (u.startsWith("/fonts/")) { const f = join(here, "engine", u); if (existsSync(f)) { r.setHeader("content-type", "font/woff2"); return r.end(readFileSync(f)); } } const h = routes[u]; r.statusCode = h ? 200 : 404; r.setHeader("content-type", "text/html; charset=utf-8"); r.end(h ?? ""); });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

async function main() {
  const targets = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !(all[i - 1]?.startsWith("--") && !["--thumb", "--between", "--hands", "--sheet", "--full"].includes(all[i - 1])));
  if (!targets.length) { console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\nimport")[0]); return; }
  const only = arg("only"), pose = arg("pose"), clock = arg("t"), since = arg("since"), set = arg("set"), thumb = process.argv.includes("--thumb"), between = process.argv.includes("--between"), hands = process.argv.includes("--hands"), watch = +(arg("watch") ?? 0), close = arg("close")?.split(",").map(Number), dir = resolve(arg("out") ?? join(here, ".shots"));
  await turn(); const browser = await chromium().launch(); let bad = 0;
  const sizes = [["desktop", 1440, 900, 3, 510], ["phone", 390, 844, 6, 240], ["sideways", 740, 360, 4, 400], ["small", 360, 640, 6, 240], ["tablet", 820, 1180, 5, 320], ["laptop", 1366, 640, 4, 400], ["full", 1920, 950, 3, 510], ["wide", 2560, 1080, 2, 800]].filter((s) => (only ? only.split(",").includes(s[0]) : s[0] === "desktop" || s[0] === "phone"));
  if (close && pose == null) { console.log("--close needs --pose"); process.exit(1); }
  for (const target of targets) {
    let P; try { P = await pageFor(target); } catch (e) { console.log(`✗ ${target}: ${e.message}`); bad++; continue; }
    const srv = await serve({ "/p": P.html }), folder = join(dir, target.split("/")[0]), base = target.split("/")[1] ?? "film"; mkdirSync(folder, { recursive: true });
    for (let [label, w, h, cols, cw] of sizes) {
      const phone = label === "phone" || label === "small", page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: close ? (phone ? 3 : 2) : 1, hasTouch: phone, isMobile: phone }), says = [];
      page.on("pageerror", (e) => says.push("error: " + e.message.split("\n")[0])); page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && says.push("console: " + m.text().slice(0, 200)));
      await page.goto(srv.url + "/p?shoot"); await page.waitForFunction(() => document.documentElement.classList.contains("ready"), null, { timeout: 8000 }).catch(() => says.push("the page never became ready"));
      await page.addStyleTag({ content: "*{transition:none!important;animation:none!important}" });
      const n = await page.evaluate(() => window.__run?.st.poses.length ?? 0), S = since ? Object.fromEntries(since.split(",").map((x) => x.split("=")).map(([k, v]) => [k, +v])) : undefined, held = set ? Object.fromEntries(set.split(",").map((x) => x.split("=")).map(([k, v]) => [k, +v])) : {}, H = Object.assign({}, ...(P.study.buttons ?? []).filter((b) => S && b.name in S).map((b) => b.set ?? {}), held); // a button test also holds what the button sets
      const film = !!P.study.flow, list = pose != null ? String(pose).split(",").map(Number) : film ? Array.from({ length: (n - 1) * 2 + 1 }, (_, i) => i / 2) : Array.from({ length: n }, (_, i) => i), shots = [];
      // what to photograph: a pose, and for some sheets a moment, a button or a held number as well
      let plan = list.map((i) => ({ i, name: i, S, H, t: clock != null ? +clock : null })), sheet = "";
      if (between) { plan = Array.from({ length: n - 1 }, (_, i) => (film ? [0.25, 0.5, 0.75] : [0.36, 0.5, 0.64]).map((f) => ({ i: i + f, name: `${i} to ${i + 1}, ${Math.round(f * 100)}%`, S, H, t: null }))).flat(); sheet = "-between"; [cols, cw] = w > h ? [6, 380] : [9, 200]; }
      if (hands) {
        const last = n - 1, st = P.study, five = (a, b) => [0, 0.25, 0.5, 0.75, 1].map((q) => a + (b - a) * q), near = (v, k) => (k ? Math.round(v / k) * k : v); plan = []; sheet = "-hands"; [cols, cw] = w > h ? [5, 400] : [5, 240];
        for (const h of st.handles ?? []) { if ((h.to ?? last) < last) continue; const ks = h.keys ?? [h.key], R = ks.map((k, j) => (Array.isArray(h.ranges) ? h.ranges[j] : h.ranges?.[k]) ?? [h.min, h.max]), sets = ks.length > 1 ? [[0, 0], [1, 0], [0.5, 0.5], [0, 1], [1, 1]].map((q) => ks.map((_, j) => near(R[j][0] + (R[j][1] - R[j][0]) * (q[j] ?? 0.5), h.step))) : five(...R[0]).map((v) => [near(v, h.step)]); for (const v of sets) { const H2 = Object.fromEntries(ks.map((k, j) => [k, +v[j].toFixed(3)])); plan.push({ i: last, name: Object.entries(H2).map((e) => e.join("=")).join(" "), H: { ...H, ...H2 }, t: null }); } }
        for (const b of st.buttons ?? []) { if ((b.to ?? last) < last) continue; for (const q of [0.04, 0.25, 0.5, 0.75, 1]) { const s = +((b.lasts ?? 6) * q).toFixed(2); plan.push({ i: last, name: `${b.label}, ${s}s`, S: { [b.name]: s }, H: { ...(b.set ?? {}), ...H }, t: (st.still ?? 0) + s }); } }
        if (!plan.length) { console.log(`  ${label}: nothing to take hold of on the last screen`); await page.close(); continue; }
      }
      if (watch) { const at = pose != null ? +String(pose).split(",")[0] : n - 1; plan = Array.from({ length: 12 }, (_, k) => { const t = (watch * k) / 11; return { i: at, name: `${t.toFixed(2)}s`, S, H, t: (P.study.still ?? 0) + t }; }); sheet = "-watch"; [cols, cw] = w > h ? [4, 400] : [6, 240]; }
      if (thumb) {
        const buf = await page.evaluate(async () => { const r = window.__run, C = r.st.constructor, c = document.createElement("canvas"), s = new C(c, window.__study, r.st.look, { thumb: true }); s.resize(700, 700, 700, 1); const at = window.__study.thumb ?? Math.max(1, Math.round((s.poses.length - 1) * 0.6)); s.render(at, window.__study.still ?? 0, { still: true }); const o = document.createElement("canvas"); o.width = o.height = 700; const x = o.getContext("2d"); x.fillStyle = r.st.look.ground; x.fillRect(0, 0, 700, 700); x.drawImage(c, 0, 0); return o.toDataURL("image/png").split(",")[1]; });
        const f = join(folder, `${base}-thumb.png`); writeFileSync(f, Buffer.from(buf, "base64")); console.log(f); await page.close(); break;
      }
      for (const { i, name, S, H, t } of plan) {
        const r = await page.evaluate(([i, t, S, H]) => {
          const st = window.__run.st; st.audit = []; for (const k in st.over) delete st.over[k]; for (const k in st.since) if (k !== "beat") delete st.since[k]; for (const k in H ?? {}) st.over[k] = { v: H[k], w: 1, on: true, at: Math.round(i) };
          const t0 = performance.now(); window.__pose(i, { t: t ?? (window.__study.still ?? 0) + (window.__study.live ? i * 0.7 : 0), since: S }); st.ctx.getImageData(0, 0, 1, 1); const ms = performance.now() - t0;
          const el = [...document.querySelectorAll(".say")].find((e) => e.classList.contains("on")), b = el?.getBoundingClientRect(), W = innerWidth, Hh = document.querySelector(".words").getBoundingClientRect().height, out = [], L = (st.audit || []).map((a) => ({ ...a, box: a.box.map((v) => v / st.dpr), size: a.size / st.dpr }));
          { const h1 = el?.querySelector("h1"), size = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 99; if (size < 38) out.push(`the name is set at ${size.toFixed(0)}px: something is wrong with its size`); }
          if (Math.abs(i - Math.round(i)) < 0.01) {
            for (const a of L) { const [x0, y0, x1, y1] = a.box; if (x1 < 0 || x0 > W || y1 < 0 || y0 > Hh) continue; if (x0 < 2 || x1 > W - 2 || y0 < 0 || y1 > Hh + 2) out.push(`label "${a.text}" is cut off by the edge`); if (b && x0 < b.right + 4 && x1 > b.left - 4 && y0 < b.bottom + 2 && y1 > b.top - 2) out.push(`label "${a.text}" runs into the words`); if (a.size < 11.5) out.push(`label "${a.text}" is only ${a.size.toFixed(0)}px`); }
            for (let p = 0; p < L.length; p++) for (let q = p + 1; q < L.length; q++) { const a = L[p].box, c = L[q].box; if (Math.min(a[2], c[2]) - Math.max(a[0], c[0]) > 3 && Math.min(a[3], c[3]) - Math.max(a[1], c[1]) > 4) out.push(`labels "${L[p].text}" and "${L[q].text}" overlap`); }
            if (b && b.height > Hh * (W < 700 ? 0.3 : 0.4) && !el.classList.contains("title") && !el.classList.contains("stop")) out.push(`the words take ${(b.height / Hh * 100).toFixed(0)}% of the height`);
          }
          // words at the sides and the top sit straight on the drawing (an upright screen has a soft band behind them): read the pixels there
          if (b && !st.tall && Math.abs(i - Math.round(i)) < 0.01 && !/at-b|title/.test(el.className)) {
            const R = document.createRange(); R.selectNodeContents(el); const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true }), box = st.canvas.getBoundingClientRect(), k = st.canvas.width / box.width, lum = (r, g, bl) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
            const paint = (c) => { cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return cx.getImageData(0, 0, 1, 1).data; }, ls = []; cv.width = 1; cv.height = 1; const tc = paint(getComputedStyle(el).color), tl = lum(tc[0], tc[1], tc[2]);
            for (const q of R.getClientRects()) { if (q.width < 8) continue; cv.width = Math.ceil(q.width / 2); cv.height = Math.ceil(q.height / 2); cx.fillStyle = getComputedStyle(el.closest(".stage")).getPropertyValue("--ground"); cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(st.canvas, (q.left - box.left) * k, (q.top - box.top) * k, q.width * k, q.height * k, 0, 0, cv.width, cv.height); const d = cx.getImageData(0, 0, cv.width, cv.height).data; for (let m = 0; m < d.length; m += 4) ls.push(lum(d[m], d[m + 1], d[m + 2])); }
            const hard = ls.filter((l) => (Math.max(l, tl) + 0.05) / (Math.min(l, tl) + 0.05) < 4.5).length / (ls.length || 1), mid = [...ls].sort((p, q) => p - q)[ls.length >> 1], busy = ls.filter((l) => (Math.max(l, mid) + 0.05) / (Math.min(l, mid) + 0.05) > 1.35).length / (ls.length || 1);
            if (el.classList.contains("patch")) { /* the reader has put paper behind them */ } else if (hard > 0.03) out.push(`the words are hard to read: they lie on the drawing. Move them (at), move the camera, or use on`); else if (busy > 0.1) out.push(`the words lie across an edge or busy part of the drawing`);
          }
          // the page is never left empty, not even halfway through a move
          { const cv = document.createElement("canvas"); cv.width = cv.height = 96; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.fillStyle = getComputedStyle(document.querySelector(".stage")).getPropertyValue("--ground"); cx.fillRect(0, 0, 96, 96); const g = cx.getImageData(0, 0, 1, 1).data; cx.drawImage(st.canvas, 0, 0, 96, 96); const d = cx.getImageData(0, 0, 96, 96).data; let seen = 0; for (let m = 0; m < d.length; m += 4) if (Math.abs(d[m] - g[0]) + Math.abs(d[m + 1] - g[1]) + Math.abs(d[m + 2] - g[2]) > 14) seen++; if (seen < 55) out.push("the page is almost empty here: keep part of the drawing in view all the way through the move"); }
          if (ms > 45) {
            const pace = () => { const a = performance.now(); let x = 0; for (let q = 0; q < 1e6; q++) x += Math.sqrt(q); return performance.now() - a + (x < 0 ? 1 : 0); }, again = () => { const a = performance.now(); window.__pose(i, { t: t ?? (window.__study.still ?? 0) + (window.__study.live ? i * 0.7 : 0), since: S }); st.ctx.getImageData(0, 0, 1, 1); return performance.now() - a; };
            const best = Math.min(ms, again(), again(), again()) / Math.max(1, Math.min(pace(), pace(), pace()) / 0.5); if (best > 45) out.push(`slow frame: ${best.toFixed(0)}ms`);
          }
          return out;
        }, [i, t, S, H]).catch((e) => ["draw failed: " + e.message.split("\n")[0]]);
        for (const m of new Set(r)) says.push(`${sheet ? name : "pose " + name}: ${m}`);
        shots.push([name, await page.screenshot({ type: "jpeg", quality: 88, ...(close ? { clip: { x: close[0] * w, y: close[1] * h, width: close[2] * w, height: close[3] * h } } : {}) })]);
      }
      if (pose != null && !sheet && process.argv.includes("--sheet")) sheet = "-some";
      if (pose != null && !sheet) for (const [i, b] of shots) { const f = join(folder, `${base}-${label}-${i}${close ? "-close" : ""}.jpg`); writeFileSync(f, b); console.log(f); }
      else {
        const board = await browser.newPage({ viewport: { width: cols * cw + (cols + 1) * 8, height: 200 } });
        await board.setContent(`<body style="margin:0;background:#777;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:8px;padding:8px;font:12px sans-serif;color:#fff">${shots.map(([i, b]) => `<div><img style="width:100%;display:block" src="data:image/jpeg;base64,${b.toString("base64")}">${i}</div>`).join("")}</body>`);
        await board.waitForFunction(() => [...document.images].every((i) => i.complete)); const f = join(folder, `${base}-${label}${sheet}.jpg`); await board.screenshot({ path: f, fullPage: true, type: "jpeg", quality: 84 }); await board.close(); console.log(f);
      }
      const notes = [...new Set(says)]; bad += notes.length; if (notes.length) console.log(notes.map((m) => `  ! ${label} ${m}`).join("\n")); else console.log(`  ✓ ${label} clean`);
      await page.close();
    }
    srv.close();
  }
  await browser.close(); process.exitCode = bad ? 1 : 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf("--full");
  if (at < 0) await main();
  else { // the same page three ways, one after the other
    process.argv.splice(at, 1); const plain = [...process.argv], sized = plain.includes("--only"); let code = 0;
    for (const more of [[], ["--between", ...(sized ? [] : ["--only", "desktop"])], ["--hands", ...(sized ? [] : ["--only", "desktop"])]]) { process.argv = [...plain, ...more]; await main(); code ||= process.exitCode ?? 0; }
    process.exitCode = code;
  }
}
