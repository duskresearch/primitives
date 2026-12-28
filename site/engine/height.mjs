// How much of the page is free of the browser's bars. The styles know it as --tall, the smaller of 100svh and 100dvh (page.css, and style.css of the front page).
// An iPhone's Safari that opens a page while the tab before it is still blank takes 100svh for the whole screen, for as long as the tab lives (iOS 27.2): 874 points where 714 show. 100dvh is right there, but it grows and shrinks with Safari's bars, and a page that follows it fights the finger. So in such a tab --tall is held still
const root = document.documentElement; let rule = null, wide = 0, held = 0;
const typing = () => !!document.activeElement?.matches("input:not([type=range]), textarea, [contenteditable]") || !!document.querySelector("dialog[open]"); // a keyboard can take height
/** Asked before the page is measured. Whether this is such a tab is decided at the first look and after a turn, never in between: a tab that is well stays as it is. While it is held, the height only gets smaller, once Safari's bars show for the first time. Says whether --tall has changed. */
export function settle() {
  const w = innerWidth, h = innerHeight; if (Math.abs(w - root.clientWidth) > 24 || Math.abs((globalThis.visualViewport?.scale ?? 1) - 1) > 0.01) return false; // the phone is turning, or somebody has zoomed in. 24: a scroll bar
  if (!rule) { rule = document.createElement("i"); rule.setAttribute("aria-hidden", "true"); rule.style.cssText = "position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none"; document.body.append(rule); }
  const was = held, says = rule.offsetHeight, turned = w !== wide;
  if (typing()) { if (turned) held = wide = 0; } // looked at again later
  else if (turned) { wide = w; held = says > h + 40 ? h : 0; } // 100svh can't be more than what shows
  else if (held) held = says > h + 8 ? Math.min(held, h) : 0; // Safari puts it right when the phone is turned
  if (held === was) return false; if (held) root.style.setProperty("--tall", held + "px"); else root.style.removeProperty("--tall"); return true;
}
