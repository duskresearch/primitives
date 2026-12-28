// HTML for primitive and field pages. Used by the build and by shoot.mjs, so a screenshot is the real page.
import { wordmark } from "./starling.mjs";
import { STAY, poses } from "../engine/stage.mjs";
import { mix } from "../engine/color.mjs"; import { dressed } from "../engine/dress.mjs";
import { curl, tie } from "../engine/text.mjs";

export const esc = (s) => curl(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Copy may use **bold**, *italic*, [words](/field/slug) and {es:pájaro} for a word in another language, so that a screen reader says it in that language. */
export const rich = (s) => tie(esc(s)).replace(/(^|[\s(“])([A-Za-z]-[a-z]+|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-[a-z]+)(?![\w-])/gi, '$1<span class="nb">$2</span>').replace(/\{([a-z]{2,3}(?:-[A-Za-z]+)?):([^}]+)\}/g, '<span lang="$1">$2</span>').replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\[([^\]]+)\]\((\/[^)\s]*|https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
export const plain = (s) => curl(s).replace(/\s*\n\s*/g, " ").replace(/\{[a-z]{2,3}(?:-[A-Za-z]+)?:([^}]+)\}/g, "$1").replace(/\*\*?(.+?)\*\*?/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
export const vars = (look, p = "--") => `${p}ground:${look.ground};${p}ink:${look.ink};${p}soft:${look.soft ?? mix(look.ground, look.ink, 0.7)};${p}rule:${look.rule ?? mix(look.ground, look.ink, 0.17)}${look.grip ? `;${p}grip:${look.grip}` : ""}`;

let seek = ""; export const reach = (html) => { seek = html; }; // the way to search, the same in every menu. build.mjs gives it
export const bar = (links = [], moves = false, more = []) => `<header class="bar"><a class="mark" href="/">${wordmark("head")}</a><nav aria-label="Site">${moves ? `<button type="button" class="halt">Pause</button>` : ""}${links.map(([t, h]) => `<a href="${h}">${esc(t)}</a>`).join("")}<a href="/all">Index</a>${more.map(([t, h]) => `<a href="${h}">${esc(t)}</a>`).join("")}${seek}</nav></header>`;
export const foot = () => `<footer class="foot"><a class="mark" href="/">${wordmark("foot")}</a><a href="/all">Index</a><a href="/requests">Requests</a><a href="/about">About</a></footer>`; // short on purpose: five links and a line about visits were too cluttered. Dusk Research is on About

export function shell({ title, head = "", look, body, script = "", css = "", cls = "", page = "", flood = "", skip = ["#after", "Skip the drawing"] }) { // flood: the color of the first screen, when it is not the ground of the field. The page starts in it, so nothing flashes before the drawing is there
  return `<!doctype html>
<html lang="en"${page ? ` data-page="${page}"` : ""}${flood ? ` style="background-color:${flood}"` : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="theme-color" content="${flood || look.ground}">
<meta name="color-scheme" content="${look.dark ? "dark" : "light"}">
${head}${css}
</head>
<body class="${look.dark ? "dark" : "light"}${cls ? " " + cls : ""}" style="${vars(look)}${flood ? `;background-color:${flood}` : ""}">
<a class="skip" href="${skip[0]}">${skip[1]}</a>
${body}
${script}
</body>
</html>
`;
}

/** How wide a name is in the title type, in ems (EB Garamond Medium at letter-spacing -.034em, measured once). Short names are set larger, so that Pi fills as much of its page as Escapement. */
const ADVANCE = Object.fromEntries(Object.entries({ 179: " -'", 206: "j", 222: "l", 229: "i", 299: "f", 301: "t", 302: "s", 314: "I", 316: "J", 328: "r", 364: "z", 366: "e", 374: "c", 379: "a", 419: "y", 422: "vx", 424: "g", 441: "S", 462: "k", 464: "o0123456789", 490: "F", 495: "bdpq", 504: "hnu", 535: "EP", 551: "L", 567: "BZ", 571: "Y", 645: "T", 650: "V", 672: "wACK", 692: "GRXU", 726: "DOQ", 754: "m", 768: "HN", 873: "M", 919: "W" }).flatMap(([w, set]) => [...set].map((c) => [c, w / 1000])));
export const span = (name) => [...name].reduce((n, c) => n + (ADVANCE[c] ?? 0.48), 0), tail = (name) => /[gjpqyQJ]/.test(span(name) < 7.6 ? name : name.split(" ").at(-1)); // a letter that hangs below the line pushes the question down

/** How far apart the lines of a long name stand, in ems. They are set close, unless the tail of a letter would run into the letter below it (the g of Magnetic and the l of declination). */
const DEEP = { g: 0.275, j: 0.27, y: 0.262, q: 0.25, p: 0.245, Q: 0.22, J: 0.2, ",": 0.14 }, tall = (c) => (/[bdfhkl]/.test(c) ? 0.72 : /[ijA-Z0-9]/.test(c) ? 0.66 : c === "t" ? 0.6 : 0.42);
export function lead(name, middle = false) {
  const words = name.split(" "), cuts = words.slice(1).map((_, k) => [words.slice(0, k + 1).join(" "), words.slice(k + 1).join(" ")]); if (!cuts.length || span(name) < (name.length > 15 ? 7.4 : 5.8)) return 0.86;
  const [a, b] = cuts.sort((p, q) => Math.max(...p.map(span)) - Math.max(...q.map(span)))[0], lay = (line, x) => [...line].map((c) => [c, x, (x += ADVANCE[c] ?? 0.48)]);
  let need = 0; for (const [c, l, r] of lay(a, middle ? -span(a) / 2 : 0)) if (DEEP[c]) for (const [d, m, n] of lay(b, middle ? -span(b) / 2 : 0)) if (d !== " " && Math.min(r, n) > Math.max(l, m)) need = Math.max(need, DEEP[c] + tall(d));
  return need > 0.84 ? +(need + 0.035).toFixed(2) : 0.86;
}

/** The size of a name on a phone w pixels wide, as page.css sets it. */
export const titleSize = (name, w) => { const n = span(name), c = (a, v, b) => Math.max(a, Math.min(v, b)); return n < 3.7 ? c(50, Math.max(0.15 * w, Math.min((0.56 * w) / n, 0.4 * w)), 200) : name.length > 15 ? c(40, 0.114 * w, 76) : c(50, 0.15 * w, 96); };

/** The scrolling stage of a primitive or a film. moves: does anything move by itself, so that the page needs a Pause? */
export function stage(study, { name, ask, still = "", links = [], alt = "", families = [], moves = study.live, look = null }) {
  const list = poses(study), worn = (key) => { if (!look || !key) return ""; const d = dressed(look, key); return ` style="--ground:${d.ground};--ink:${d.ink};--soft:${d.soft}"`; }, { flood, on } = list[0], pace = study.pace ?? (study.flow ? 1.05 : 0.86), n = list.length;
  const say = (p) => {
    const cls = `say at-${p.at}${p.size ? " " + p.size : ""}${p.kind === "play" ? " play" : ""}`;
    if (p.kind === "title") return `<div class="${cls} title${name.length > 15 ? " long" : ""}${tail(name) ? " tail" : ""}"${span(name) < 3.7 ? ` style="--span:${span(name).toFixed(2)}"` : ""}><h1${lead(name, /c$/.test(p.at)) > 0.86 ? ` style="--lead:${lead(name, /c$/.test(p.at))}"` : ""}>${esc(name)}</h1><p class="ask">${rich(ask)}</p></div>`;
    if (study.flow && p.stop) return `<div class="${cls} stop"><h2>${esc(p.stop)}</h2><p>${rich(p.say)}</p>${p.go?.length ? `<p class="go">${p.go.map(([t, h]) => `<a href="${h}">${esc(t)}</a>`).join("")}</p>` : ""}</div>`;
    return `<p class="${cls}">${rich(p.say)}${p.hint ? `<span class="hint">${rich(p.hint)}</span>` : ""}</p>`;
  };
  const src = study.beats ?? study.stops ?? [];
  list.forEach((p, i) => { const b = src[i - 1]; if (study.flow && b) { p.stop = b.stop; p.go = typeof b.go === "number" ? families[b.go]?.primitives.map((x) => [x.name, x.href]) : b.go; } });
  return `<section class="run" style="height:calc(${(((n - 1) * pace + (list.at(-1).kind === "play" ? STAY : 0)) * 100).toFixed(0)}svh + 100lvh)" aria-label="${esc(name)}">
<div class="stage" data-pose="title"${worn(flood)}>${still ? `<picture>${still.wideA ? `<source type="image/avif" media="screen and (max-aspect-ratio: 86/100)" srcset="${still.tallA}" sizes="100vw" width="860" height="1864"><source type="image/avif" srcset="${still.wideA}" sizes="100vw" width="1600" height="1000">` : ""}<source media="screen and (max-aspect-ratio: 86/100)" srcset="${still.tall}" width="860" height="1864"><img class="still" src="${still.wide}" alt="${esc(alt)}" width="1600" height="1000" fetchpriority="high" decoding="async"></picture>` : ""}<canvas aria-hidden="true"></canvas>
${bar(links, moves)}
<nav class="ticks" aria-label="Steps" style="--n:${n}">${list.map((p, i) => `<a href="#${i}" aria-label="${p.kind === "title" ? "Start" : p.kind === "play" ? "Try it" : "Step " + i}"></a>`).join("")}</nav>
<div class="words"${on ? worn(on) : ""}>${list.map(say).join("\n")}${list[0]?.at === "br" ? "" : `<span class="nudge" aria-hidden="true">Scroll</span>`}</div>
<div class="pushes">${study.audio ? `<button type="button" class="sound" aria-pressed="false">${esc(study.audioLabel ?? "Play sound")}</button>` : ""}</div>
</div></section>`;
}

/** What follows the story: the short answer, the drawing at four moments, and facts worth keeping. */
export function notes(study, { strip = [], see = [], address = "" }) {
  const n = study.notes ?? {};
  return `<section class="after" id="after"${address ? ` data-address="${address}"` : ""}>
<h2 class="asked">${rich(study.ask)}</h2>
<p class="short">${rich(n.answer)}</p>
${strip.length ? `<div class="strip">${strip.map((s) => `<figure data-say="${esc(plain(s.say))}"><img src="${s.at ?? s.src}"${s.set ?? ""} alt="${esc(s.alt)}" width="800" height="800" loading="lazy" decoding="async"></figure>`).join("")}</div>` : `<div class="strip" style="height:1px"></div>`}
<div class="facts">
${n.meet?.length ? `<div class="meet"><h2>Where you meet it</h2><dl>${n.meet.map(([a, b]) => `<div><dt>${rich(a)}</dt><dd>${rich(b)}</dd></div>`).join("")}</dl></div>` : ""}
<div class="num">${n.number ? `<p class="big">${rich(n.number[0])}</p><p>${rich(n.number[1])}</p>` : ""}${n.wrong ? `<div class="wrong"><h2>Easy to get wrong</h2><q><span data-nosnippet>${rich(n.wrong[0])}</span></q><p>${rich(n.wrong[1])}</p></div>` : ""}</div>
${see.length || n.about ? `<p class="see">${see.length ? "<span>See also</span>" : ""}${see.map((s) => `<a href="${s.href}">${esc(s.name)}${s.field ? ` <i>${esc(s.field)}</i>` : ""}</a>`).join("")}${n.about?.wiki ? `<a class="ref" href="${n.about.wiki}" rel="noopener">${esc(n.about.name)} on Wikipedia</a>` : ""}</p>` : ""}
</div></section>`;
}
/** The other drawings of the same group, with this one marked, and the way to all of them. */
export const beside = ({ field, group, count, list }) => `<nav class="beside" aria-label="${esc(group)}"><p><strong>${esc(group)}</strong><a href="${field.href}#after">All ${count} in ${esc(field.name)}</a></p><ul style="--n:${list.length}">${list.map((q) => `<li><a href="${q.href}"${q.here ? ' aria-current="page"' : ""}><img src="${q.img}" alt="" width="900" height="900" loading="lazy" decoding="async"><span>${esc(q.name)}</span></a></li>`).join("")}</ul></nav>`;
export const nextBand = ({ href, name, say, small, img, set = "", look, live }) => `<a class="next" href="${href}"${live ? ` data-live="${live}"` : ""} style="${look ? vars(look, "--n-") : ""}"><div><small>${esc(small)}</small><strong>${esc(name)}</strong>${say ? `<em>${esc(say)}</em>` : ""}</div>${img ? `<img src="${img}"${set} alt="" loading="lazy" decoding="async" width="900" height="900">` : ""}</a>`;
