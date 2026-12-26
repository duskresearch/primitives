// Pause: whatever moves by itself rests, on this page and on the ones that follow, until the reader says Play.
// Scrolling, grips and buttons go on working, because there the reader does the moving.
export function rest(button, change = () => {}) {
  const now = { on: false }; if (!button) return now;
  const set = (on) => { now.on = on; document.documentElement.classList.toggle("resting", on); button.textContent = on ? "Play" : "Pause"; };
  try { set(localStorage.resting === "1"); } catch { set(false); }
  button.addEventListener("click", () => { set(!now.on); try { localStorage.resting = now.on ? "1" : ""; } catch { /* a browser that keeps nothing still pauses this page */ } change(now.on); });
  return now;
}
