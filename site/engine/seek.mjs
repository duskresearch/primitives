// Search opens from every page: the word in the menu, Cmd+K or Ctrl+K, or a slash. The panel itself (find.mjs) and its list are only asked for when somebody reaches for them.
const way = () => document.querySelector("[data-find]"); let panel = null, early = null;
/** How the shortcut is written on this computer. It shows under the word Search while a mouse or the Tab key is on it (.seek in page.css), and in the empty field of the panel. The menu itself never gets longer. */
export const KEYS = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || "") ? "⌘K" : "Ctrl K"; for (const a of document.querySelectorAll("[data-find]")) a.dataset.keys = KEYS;
const fetchIt = () => (panel ??= import("./find.mjs").then((m) => m.load(way().dataset.find)).catch(() => { panel = null; }));
/** Whoever types at once, before the panel has arrived, loses no letter: a field nobody sees takes them until it opens. It also brings up a phone's keyboard, which only comes for a field that is there when the finger lands. */
export async function seek(word = "") {
  if (!way() || early) return; if (!word && matchMedia("(max-height: 480px) and (pointer: coarse)").matches) { const p = await fetchIt(); if (p) p.open(); else location.href = way().href; return; } // a phone held sideways: its keyboard would hide the panel, so it comes when the field is tapped
  const was = document.activeElement; early = Object.assign(document.createElement("input"), { value: word }); early.setAttribute("aria-label", "Search"); early.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px"; document.body.append(early); early.focus({ preventScroll: true });
  const mine = early; let go = false, no = false; mine.addEventListener("keydown", (e) => { if (e.key === "Enter") go = true; if (e.key === "Escape") no = true; });
  const p = await fetchIt(); word = mine.value; early = null; if (no) { mine.remove(); return was?.focus({ preventScroll: true }); } if (p) p.open(word, go && word, was); else location.href = way().href; mine.remove();
}
for (const k of ["pointerover", "focusin", "touchstart"]) document.addEventListener(k, (e) => e.target.closest?.("[data-find]") && fetchIt(), { passive: true });
document.addEventListener("click", (e) => { const a = e.target.closest?.("[data-find]"); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); seek(); });
addEventListener("keydown", (e) => { const typing = e.target.closest?.("input, textarea, select, [contenteditable]"); if (((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) { if (e.key !== "/" && document.querySelector(".seekbox[open]")) return; /* the open panel closes itself */ e.preventDefault(); e.stopImmediatePropagation(); seek(); } }, true);
