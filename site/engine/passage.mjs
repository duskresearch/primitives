// Moving between pages: the picture you click grows into the page it opens, and shrinks back when you return. Books have a way of their own: book.mjs.
import "./seek.mjs";
const path = (u) => new URL(u, location.href).pathname.replace(/\/$/, "") || "/";
const picture = (to) => [...document.querySelectorAll("a[href]:not(.book) img")].find((im) => { const a = im.closest("a"), b = im.getBoundingClientRect(); return path(a.href) === to && b.bottom > 0 && b.top < innerHeight; });
function mark(url) { const im = url && picture(path(url)); for (const el of document.querySelectorAll("[data-hero]")) { el.style.viewTransitionName = ""; delete el.dataset.hero; } const st = document.querySelector(".stage"); if (im) { if (st) st.style.viewTransitionName = "none"; im.style.viewTransitionName = "hero"; im.dataset.hero = ""; } else if (st) st.style.viewTransitionName = ""; }
// Back to the front page the whole page shrinks into its book, so the drawing must not travel apart from its words
addEventListener("pageswap", (e) => { if (!e.viewTransition) return; const to = e.activation?.entry?.url, st = document.querySelector(".stage"); mark(to); if (st && to && path(to) === "/") st.style.viewTransitionName = "none"; });
addEventListener("pagereveal", (e) => { if (e.viewTransition) { const from = globalThis.navigation?.activation?.from?.url; const r = document.querySelector(".stage")?.getBoundingClientRect(); if (!r || r.bottom < 40) mark(from); e.viewTransition.finished.finally(() => mark(null)); } });

// Rest the pointer on a picture and its drawing starts to move. The script it needs is the page's own, so the page behind it opens at once.
const fine = matchMedia("(hover: hover) and (pointer: fine)"), calm = matchMedia("(prefers-reduced-motion: reduce)"); let rest = 0;
const over = (e) => { const a = e.target.closest?.("a[data-live]"); if (!a || calm.matches || (e.type === "pointerover" && (!fine.matches || e.pointerType === "touch"))) return; clearTimeout(rest); rest = setTimeout(() => { if (a.matches(":hover, :focus-visible")) import("./alive.mjs").then((m) => m.wake(a)); }, 110); };
document.addEventListener("pointerover", over); document.addEventListener("focusin", over);
// Safari shows a pressed look (:active) only on pages that listen for touches
document.addEventListener("touchstart", () => {}, { passive: true });
