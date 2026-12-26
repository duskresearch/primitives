// Search opens from every page: the word in the menu, Cmd+K or Ctrl+K, or a slash. The panel itself (find.mjs) and its list are only asked for when somebody reaches for them.
const way = () => document.querySelector("[data-find]"); let panel = null;
const fetchIt = () => (panel ??= import("./find.mjs").then((m) => m.load(way().dataset.find)).catch(() => { panel = null; }));
export async function seek(word = "") { if (!way()) return; const p = await fetchIt(); if (p) p.open(word); else location.href = way().href; }
for (const k of ["pointerover", "focusin", "touchstart"]) document.addEventListener(k, (e) => e.target.closest?.("[data-find]") && fetchIt(), { passive: true });
document.addEventListener("click", (e) => { const a = e.target.closest?.("[data-find]"); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); seek(); });
addEventListener("keydown", (e) => { const typing = e.target.closest?.("input, textarea, select, [contenteditable]"); if (((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) { e.preventDefault(); e.stopImmediatePropagation(); seek(); } }, true);
