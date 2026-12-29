import { wordmark } from "../../pages/starling.mjs";
// The Index: eight parts, 42 bands of color, and all the drawings by name inside them. A band is a <details>, so everything opens without scripts too.
import { CUTS } from "./cuts.mjs";
export default (data, { esc }) => {
  const pics = data.where?.pics ?? "/landing/i/primitive/";
  const home = data.home ?? "/landing/questions", here = data.index ?? "/landing/all";
  const field = (s) => data.fields.find((f) => f.slug === s), n = (k) => `${k} primitive${k === 1 ? "" : "s"}`;
  const band = (s) => { const f = field(s), [a, b] = CUTS[s] ?? [f.name, ""];
    return `<li class="field" data-slug="${s}" style="--ground:${f.ground};--ink:${f.ink}"><details><summary><span class="name">${esc(a)}<span class="gap"></span>${esc(b)}</span><span class="count">${n(f.primitives.length)}</span></summary><div class="list"><p class="go"><a href="${f.href}">Open ${esc(f.name)}</a></p><ul>${f.primitives.map((p) => `<li><a href="${p.href}"><strong>${esc(p.name)}</strong> <span>${esc(p.idea)}</span></a></li>`).join("")}</ul></div></details></li>`; };
  return { title: `Index of all ${data.count} drawings | Primitives`, theme: "#11100d", body: `<header class="head"><a class="home" href="${home}">${wordmark("head", pics)}</a><nav aria-label="Main"><a href="${here}" aria-current="page">Index</a><a href="${data.site}/about">About</a></nav></header>
<main><h1>Index</h1><div class="find" role="search"><input type="search" placeholder="Find one of ${data.count} primitives" aria-label="Find a primitive" autocomplete="off" spellcheck="false" disabled><span role="status"></span></div><noscript><style>.find{display:none}</style></noscript>
${data.parts.map((p) => `<section class="part"><h2>${esc(p.name)}</h2><ul class="bands">${p.fields.map(band).join("")}</ul></section>`).join("\n")}
<p class="none" hidden>Nothing by that name. <a href="${data.site}/requests">Ask for it</a>.</p></main>
<footer class="foot"><a class="mark" href="${home}">${wordmark("foot", pics)}</a><nav aria-label="More"><a href="${here}" aria-current="page">Index</a><a href="${data.site}/requests">Requests</a><a href="${data.site}/about">About</a></nav></footer>` };
};
