// A book on a shelf opens into its field. On a click it comes to the middle of the window, and the browser changes pages behind its closed cover.
// The field's own page, already moving, is what the cover opens on (opening.mjs, which lies in the head of every field page).
// Going back, the page shrinks into its place on the shelf and the cover shuts over it.
import { steps } from "./opening.mjs";
const calm = matchMedia("(prefers-reduced-motion: reduce)"), turns = "onpagereveal" in window && CSS.supports("selector(:active-view-transition-type(a))"), root = document.documentElement, path = (u) => new URL(u, location.href).pathname.replace(/\/$/, "") || "/";
let layer = null;
const clear = () => { layer?.remove(); layer = null; root.classList.remove("reading"); for (const b of document.querySelectorAll(".book[style*=visibility]")) b.style.visibility = ""; };

/** What the field page needs first, asked for as soon as a finger or a pointer goes down. */
const asked = new Set();
export async function ready(a) {
  const to = path(a.href); if (asked.has(to) || new URL(a.href).origin !== location.origin) return; asked.add(to);
  const html = await fetch(a.href).then((r) => r.text()).catch(() => ""), add = (rel, href, as) => { const l = document.createElement("link"); Object.assign(l, { rel, href }); if (as) l.as = as; document.head.append(l); };
  for (const [, href] of html.matchAll(/(?:rel="modulepreload" href|type="module" src)="([^"]+)"/g)) add("modulepreload", href);
}

export function open(a) {
  if (layer || calm.matches || new URL(a.href).origin !== location.origin) return false; ready(a);
  const from = a.getBoundingClientRect(), W = innerWidth, H = innerHeight, k = Math.min((H * 0.72) / from.height, (W * 0.84) / from.width), w = from.width * k, h = from.height * k, x = (W - w) / 2, y = (H - h) / 2, px = (v) => v.toFixed(2) + "px";
  layer = document.createElement("div"); layer.className = "opening"; layer.setAttribute("aria-hidden", "true"); const shade = document.createElement("i"), body = document.createElement("div"), leaves = document.createElement("s"), cover = a.cloneNode(true); body.append(leaves, cover); layer.append(shade, body);
  cover.removeAttribute("href"); cover.removeAttribute("id"); cover.style.cssText += `;position:absolute;inset:0;width:100%;height:100%;transform:none;transition:none;box-shadow:none`;
  // the drawing as it is this moment, and over it the cover in full sharpness as soon as it is there
  const now = a.querySelector("canvas"), img = cover.querySelector("img"); cover.querySelector("canvas")?.remove(); img.loading = "eager"; img.removeAttribute("sizes");
  if (now?.width) { const c = document.createElement("canvas"); c.width = now.width; c.height = now.height; c.getContext("2d").drawImage(now, 0, 0); c.style.cssText = `opacity:1;transition:none;background:${now.style.background}`; img.after(c); }
  const big = img.cloneNode(); big.sizes = `${Math.round(w)}px`; big.style.cssText = "opacity:0;transition:opacity .16s"; (cover.querySelector("canvas") ?? img).after(big); img.removeAttribute("srcset"); img.src = a.querySelector("img").currentSrc || img.src; big.decode?.().then(() => { big.style.opacity = 1; }).catch(() => {});
  const name = cover.querySelector("strong"), was = getComputedStyle(a.querySelector("strong")); name.style.cssText = `font-size:${px(parseFloat(was.fontSize) * k)};left:${px(parseFloat(was.left) * k)};bottom:${px(parseFloat(was.bottom) * k)};right:0`;
  body.style.cssText = `left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};--ground:${getComputedStyle(a).getPropertyValue("--ground")}`; document.body.append(layer); a.style.visibility = "hidden"; root.classList.add("reading");
  const go = { duration: 520, easing: "cubic-bezier(.3,.1,.12,1)", fill: "both" }, dx = from.left - x, dy = from.top - y; shade.animate([{ opacity: 0 }, { opacity: 1 }], { ...go, easing: "ease-out" });
  const lift = body.animate([{ transform: `translate(${px(dx)},${px(dy)}) scale(${1 / k})` }, { transform: "none" }], go);
  lift.finished.then(() => { if (!layer) return; cover.style.viewTransitionName = "book"; sessionStorage.setItem("book", JSON.stringify({ to: path(a.href), at: Date.now(), r: [x, y, w, h] })); if (!turns) layer.style.background = getComputedStyle(a).getPropertyValue("--ground"); location.href = a.href; setTimeout(() => document.visibilityState === "visible" && clear(), 6000); }).catch(clear);
  return true;
}

// Coming back from a field to the shelf its book stands on
addEventListener("pagereveal", (e) => {
  const from = globalThis.navigation?.activation?.from?.url, v = e.viewTransition; clear(); if (!v || !from || calm.matches || !turns) return; const b = [...document.querySelectorAll("a.book")].find((q) => path(q.href) === path(from)), r = b?.getBoundingClientRect(); if (!r || r.bottom < 40 || r.top > innerHeight - 40) return;
  v.types.add("shut"); b.style.viewTransitionName = "book"; v.finished.finally(() => { b.style.viewTransitionName = ""; });
  v.ready.then(() => { const { page, cover, turn, light } = steps([r.left, r.top, r.width, r.height]), o = { duration: 760, fill: "both", easing: "linear", direction: "reverse" }, on = (p, f) => root.animate(f, { ...o, pseudoElement: `::view-transition-${p}` }); on("old(root)", page); on("group(book)", cover); on("image-pair(book)", turn); on("new(book)", light); }).catch(() => {});
});
addEventListener("pageshow", (e) => e.persisted && clear());


const book = (e) => e.target.closest?.("a.book[href]");
for (const k of ["pointerdown", "pointerover"]) document.addEventListener(k, (e) => { const a = book(e); if (a && (k === "pointerdown" || e.pointerType === "mouse")) ready(a); }, { passive: true });
document.addEventListener("click", (e) => { const a = book(e); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; if (open(a)) e.preventDefault(); });
