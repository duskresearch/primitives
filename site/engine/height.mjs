// How much of the page is free of the browser's bars. The styles know it as --tall, the smaller of 100svh and 100dvh (page.css, and style.css of the front page).
// An iPhone's Safari that opens a page while the tab before it is still blank takes 100svh for the whole screen, for as long as the tab lives (iOS 27.2): 874 points where 714 show. 100dvh is right there, but it grows and shrinks with Safari's bars, and a page that follows it fights the finger. The height the page itself was laid out in, clientHeight of the root, is right in every tab and stands still: while the bars fold, while somebody zooms or types, and in the middle of a turn. So where 100svh is much more than that, --tall is held at it
const root = document.documentElement; let rule = null, held = 0;
/** Asked before the page is measured. Says whether --tall has changed. */
export function settle() {
  if (!rule) { rule = document.createElement("i"); rule.setAttribute("aria-hidden", "true"); rule.style.cssText = "position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none"; document.body.append(rule); }
  const was = held, h = root.clientHeight; held = rule.offsetHeight > h + 40 ? h : 0; if (held === was) return false; // 40: more than a scroll bar takes
  if (held) root.style.setProperty("--tall", held + "px"); else root.style.removeProperty("--tall"); return true;
}
