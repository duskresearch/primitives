import { starling, wordmark } from "../../pages/starling.mjs";
import { join } from "node:path"; import { ASKS } from "./q/asks.mjs"; import { SETS } from "./q/sets.mjs"; import { set } from "./q/type.mjs";
// Everything that depends on where the page is put. This is for looking at it alone; site/build.mjs gives its own places in data.where, its questions in data.askOf and its covers in data.cover
const ALONE = { site: "https://primitiv.es", index: "/landing/all", pics: "/landing/i/primitive/" };
const SITE = process.env.FIELDS ?? join(import.meta.dirname, "../.."), LEVER = "mechanics/leverage", FIRST = "animals"; // the page of the snake becomes this book, so it stands first
// every word of a question is one element, so the same words can break into other lines on a phone. The space after a word belongs to it: that is how copied text keeps its spaces
const place = (id, name) => { let n = 0; return SETS[id][name].flatMap((l) => { const [f, u] = Array.isArray(l.y) ? l.y : [0, l.y], box = name === "wide"; return set({ ...l, y: 0 }).filter((c, i, all) => !i || all[i - 1].word !== c.word).map((c) => `#${id} .w${n++}{left:calc(50cqw + ${(c.x - (box ? 720 : 195)).toFixed(1)}*var(--k));top:calc(${box ? "50cqh" : `${+(f * 100).toFixed(2)}cqh`} + ${(box ? u - 450 : u).toFixed(1)}*var(--k));font-size:calc(${l.s}*var(--k))}`); }).join(""); };
export default async (data, { esc, curl }) => {
  const WHERE = data.where ?? ALONE, askOf = data.askOf ?? (async (h) => curl((await import(join(SITE, "fields", h + ".mjs"))).default.ask)), cover = data.cover ?? ((s) => `src="${WHERE.pics}${s}-cover-560.webp" srcset="${WHERE.pics}${s}-cover-560.webp 560w, ${WHERE.pics}${s}-cover.webp 960w"`);
  const field = (s) => data.fields.find((f) => f.slug === s), at = (href) => WHERE.site + href.replace(data.site, ""), N = data.count, F = data.fields.length;
  const still = (n, alt) => `<noscript><picture><source media="(max-aspect-ratio: 86/100)" srcset="${WHERE.pics}still-${n}-tall.webp" width="1170" height="2532"><img class="still" src="${WHERE.pics}still-${n}.webp" alt="${esc(alt)}" width="2880" height="1800" loading="${n ? "lazy" : "eager"}"></picture></noscript>`;
  const say = (n, id, alt, html) => `<section class="stop say" id="${id}">${still(n, alt)}<div class="words">${html}</div></section>`;
  // the words are set by hand, so they are checked against what the field really asks, and against how they are set
  for (const q of ASKS) { const real = await askOf(q.from); if (real !== q.ask) throw new Error(`${q.from} asks "${real}", and not "${q.ask}"`); for (const m of ["wide", "tall"]) { const said = SETS[q.id][m].map((l) => l.t).join(" "); if (said !== q.ask) throw new Error(`${q.id}, ${m}: "${said}"`); } }
  const css = ASKS.map((q) => place(q.id, "wide")).join("") + `@media (max-aspect-ratio:86/100){${ASKS.map((q) => place(q.id, "tall")).join("")}}`, ALT = { hole: "A black hole with a disc of glowing gas around it. Its gravity bends the light of the far side up over the top.", zipper: "A zipper, pulled shut.", snake: "A snake slides over the sand and leaves its track." };
  const asks = ASKS.map((q, i) => { const f = field(q.from.split("/")[0]), d = f.primitives.find((x) => x.slug === q.from); return `<section class="stop q" id="${q.id}" style="--ground:${f.ground};--ink:${f.ink}">${still(6 + i, ALT[q.id])}<div class="page"><h2 class="ask"><span role="text">${q.ask.split(" ").map((w, j, all) => `<span class="w w${j}">${esc(w)}${j < all.length - 1 ? " " : ""}</span>`).join("")}</span></h2><p class="tag"><a class="of" href="${at(f.href)}">${esc(f.name)}</a> <span>${f.primitives.length} drawings</span> <a class="more" href="${at(d.href)}" aria-label="See the answer: ${esc(d.name)}">See the answer</a></p></div></section>`; });
  // under each book the shortest of its field's three questions
  const book = (s) => { const f = field(s), q = [...f.asks].sort((a, b) => a.ask.length - b.ask.length)[0]; return `<li class="place"><a class="book" href="${at(f.href)}" data-slug="${s}" style="--ground:${f.ground};--ink:${f.ink}"><img ${cover(s)} sizes="(max-width: 700px) 50vw, 260px" width="960" height="1200" alt="" loading="lazy" decoding="async"><strong>${esc(f.name)}</strong></a><a class="about" href="${at(q.href)}">${esc(q.ask)}</a></li>`; };
  const front = (l, is) => [...l.filter(is), ...l.filter((x) => !is(x))], lead = front(data.parts, (p) => p.fields.includes(FIRST)), mate = lead[0].fields.length === 4 ? lead.slice(1).find((p) => p.fields.length === 4) : null, parts = front(lead, (p) => p === lead[0] || p === mate).map((p) => ({ ...p, fields: front(p.fields, (s) => s === FIRST) }));
  // a shelf of four shares its row with the other shelf of four
  const shelves = parts.map((p) => `<section class="part" style="--n:${p.fields.length}"><h3>${esc(p.name)}</h3><ul class="shelf${p.fields.length % 2 ? " odd" : ""}">${p.fields.map(book).join("")}</ul></section>`).join("\n");
  return { title: "Primitives: How things work, one drawing at a time", theme: "#efe5cd",
    // the page takes its shape before anything is painted, so nothing jumps when the drawing arrives. If the script never comes, the pictures for readers without JavaScript come back
    early: `document.documentElement.classList.add("js");setTimeout(()=>{if(!globalThis.begun){document.documentElement.classList.remove("js");for(const n of document.querySelectorAll(".stop noscript"))n.outerHTML=n.textContent}},9000)`,
    description: `A primitive is a simple thing that other things are made of. ${N} drawings in ${F} fields show how things work, one idea at a time.`,
    body: `<style>${css}</style><a class="skip" href="#contents">Skip to the fields</a><header class="head"><a class="home" href="#top" aria-label="Primitives">${starling(WHERE.pics)}<span>Primitives</span></a><nav aria-label="Main"><button type="button" class="halt" hidden>Pause</button><a href="${WHERE.index}">Index</a><a href="${WHERE.site}/about">About</a></nav></header>
<main><div class="film" id="top"><div class="hold"><div class="stage" aria-hidden="true"><canvas class="deep"></canvas><canvas class="near"></canvas></div>
<section class="stop first on">${still(0, "Eight simple solids of painted wood: a box, a cube, a ball, a cone, a rod, a ring and two discs.")}<div class="words"><h1>Primitives</h1><p class="what"><a href="#primitive">What is a primitive?</a></p><p class="line">How things work, one drawing at a time</p><p class="go"><a href="#contents">See all ${F} fields</a></p></div></section>
${say(1, "primitive", "The same eight pieces, side by side.", `<p>A primitive is a simple thing that other things are made of.</p>`)}
${say(2, "train", "The eight pieces put together as a train. The ring is its smoke.", `<p>Put a few together, and you have a train.</p>`)}
${say(3, "lamp", "The same pieces as a lamp in the evening. The ball is lit, and its light falls on the box.", `<p>Move them around, and you have a lamp.</p>`)}
${say(4, "ideas", "The rod balances on the tip of the cone, with the ball on one side and the cube on the other.", `<p>Ideas work like that too.</p>`)}
${say(5, "lever", "The same lever, closer. The heavy ball sits near the middle and the light cube far out, so they balance.", `<p>This one is a <a href="${at(`/${LEVER}`)}">lever</a>. Learn it once, and you see it in scissors, in doors, in your own arm.</p><p class="small">There are ${N} ideas like it here.</p>`)}
${asks.join("\n")}
</div></div>
<div id="contents" class="shelves" tabindex="-1"><h2 class="all">Here they all are, in ${F} fields.</h2>
${shelves}
<p class="every"><a href="${WHERE.index}">All ${N} drawings by name</a></p>
</div></main>
<footer class="foot"><a class="mark" href="#top">${wordmark("foot", WHERE.pics)}</a><nav aria-label="More"><a href="${WHERE.index}">Index</a><a href="${WHERE.site}/requests">Requests</a><a href="${WHERE.site}/about">About</a></nav></footer>` };
};
