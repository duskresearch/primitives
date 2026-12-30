// Runs a page: scroll moves the story, grips on the drawing move the drawing.
import { STAY, Stage, fontsReady } from "./stage.mjs";
import { clamp, dist, lerp, part, smooth } from "./math.mjs";
import { inkOn, mix } from "./color.mjs"; import { dressed } from "./dress.mjs";
import { curl, one } from "./text.mjs";
import { rest } from "./rest.mjs"; import { settle } from "./height.mjs";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** quiet: the steps on which nothing moves once the reader has arrived. bars: the steps on which the header lies on the color of `on`, for a wide screen and a phone: 1 its name, 2 its menu, 4 the buttons.
 *  The build finds both by drawing each step (stills.mjs). */
export function mount(study, look, { quiet = [], bars = null } = {}) {
  // Magnified four times, a window is too small for words beside a drawing: the styles then set the page as it is without scripts
  const small = matchMedia("(max-width: 480px) and (min-aspect-ratio: 86/100)"); small.addEventListener?.("change", () => location.reload()); if (small.matches) return null;
  const run = $(".run"), stage = $(".stage", run), canvas = $("canvas", stage), says = $$(".say", stage), ticks = $$(".ticks a", stage), count = $(".count b", stage);
  const st = new Stage(canvas, study, look), n = st.poses.length, last = n - 1, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const pace = study.pace ?? (study.flow ? 1.05 : 0.86), hasPlay = st.poses[last].kind === "play";
  const forced = new URLSearchParams(location.search).get("shoot") != null;
  st.lenient = !forced; let idle = false, skip = false, cost = 0;
  let cur = 0, pos = 0, lean = 0, asked = 0, top = 0, step = 1, seen = true, dirty = true, raf = 0, then = 0, clock = study.still ?? 0, time = 0, arrived = -1, shown = -1, audio = null, active = null, eyed = false, drawn = null, heavy = 0, weak = false;

  // On a phone the words have a strip of their own at the foot of the page, or at the head. It keeps its color while one line leaves
  // and the next arrives, so no word ever lies on the drawing. A field page is different: there the words travel, and carry their own.
  const veils = study.flow ? [] : ["b", "t"].map((side) => { const el = document.createElement("div"); el.className = "veil " + side; $(".words", stage).prepend(el); return { side, el }; }); let em = 17; // em: the size of the words on a phone, as in the styles
  const side = (p) => (p.at === "c" ? "" : p.at[0] === "t" ? "t" : "b"), under = (p) => p.on ?? p.flood;
  function veil(c, still) {
    if (!st.tall) return;
    const i = clamp(Math.floor(c), 0, last), j = Math.min(i + 1, last), f = c - i, a = st.poses[i], b = st.poses[j], same = still || under(a) === under(b), leaves = 1 - smooth(part(f, 0.24, 0.5)), comes = smooth(part(f, 0.5, 0.76)); // when the page changes color the strip lets go of it halfway, and a strip that only one of the two lines needs shows in that line's color alone
    // the strip is there before the words come, and stays until they are gone
    for (const v of veils) { const mine = (p) => side(p) === v.side, need = (q, p) => (mine(p) ? st.reach[q] + 3.4 * em : 0), out = 1 - smooth(part(f, 0.46, 0.84)), into = smooth(part(f, 0.16, 0.54)), h = Math.max(need(i, a) * out, need(j, b) * into), there = Math.max(mine(a) ? out : 0, mine(b) ? into : 0); v.el.style.transform = `translateY(${(v.side === "b" ? (st.h - st.safeH) * (1 - there) - h : h).toFixed(1)}px)`; // when it is not needed it waits below everything that shows, also behind the bar of the browser
      v.el.style.opacity = (same ? 1 : Math.max(side(a) === v.side ? leaves : 0, side(b) === v.side ? comes : 0)).toFixed(3); }
  }
  // Words at the sides and at the top stand straight on the page, and a page is composed for the usual shapes of a screen. In any other window something beside
  // the drawing can come to lie under a line. So every step is drawn once more, small, while nothing else is going on, and a line with something behind it gets a patch of paper.
  // Words at the foot always bring their patch. Where they turn out to stand on empty ground it stays away until something moves, so it never dulls a drawing that ends beside them.
  const lines = (el) => { const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), R = document.createRange(); for (let n; (n = walk.nextNode()); ) { R.selectNodeContents(n); out.push(...R.getClientRects()); } return out.filter((q) => q.width > 1); }; // every line of type in a block
  let round = 0, soon = 0; const proof = document.createElement("canvas"), clear = new Set();
  function guard() {
    const mine = ++round, usual = forced && innerHeight === 900; says.forEach((el) => el.classList.remove("patch")); clear.clear(); stage.classList.remove("measured"); if (st.tall || !st.fits) return; if (hasPlay && study.play?.patch) says[last].classList.add("patch"); // the exercise can bring something under its own sentence
    if (study.flow) stage.classList.add("flow"), says.forEach((el, i) => { if (i && st.poses[i].at[0] !== "b") { el.classList.add("patch"); clear.add(i); } }); // on a field page the words travel over the drawing: there they carry a patch while they move, also where they need none at rest
    const odd = st.w > st.safeH * 1.72 || st.safeH < 760, k = 0.25, pen = proof.getContext("2d", { willReadFrequently: true }), mini = new Stage(proof, study, look), lum = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); }, apart = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), rgb = (c) => [1, 3, 5].map((n) => parseInt(c.slice(n, n + 2), 16));
    mini.poses = st.poses; mini.lenient = true; mini.low = st.low; mini.since = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, Infinity])); mini.resize(st.w, st.h, st.safeH, k, false);
    const crowded = (i) => {
      const el = says[i], p = st.poses[i], foot = i && p.at[0] === "b", grow = foot ? parseFloat(getComputedStyle(el).fontSize) * 0.5 : 0, ground = look[p.flood] ?? p.flood ?? look.ground, G = rgb(ground), ink = lum(rgb(inkOn(look, look[p.on] ?? p.on ?? ground))); mini.render(i, study.still ?? 0, { still: true, hands: hasPlay && i === last });
      const was = el.style.transform; el.style.transform = ""; const box = stage.getBoundingClientRect(), title = p.kind === "title"; let bad = false;
      for (const q of lines(el)) { const x = (q.left - box.left - grow) * k, y = (q.top - box.top - grow) * k; if (q.width < 8 || x < 0 || y < 0) continue; const { data: d } = pen.getImageData(x, y, Math.max(1, (q.width + 2 * grow) * k), Math.max(1, (q.height + 2 * grow) * k)), L = []; for (let m = 0; m < d.length; m += 4) { const a = d[m + 3] / 255; L.push(lum([0, 1, 2].map((c) => d[m + c] * a + G[c] * (1 - a)))); }
        const mid = L.toSorted((a, b) => a - b)[L.length >> 1], share = (f) => L.filter(f).length / L.length; if (foot) { if (share((v) => apart(v, ink) < 4.5 || apart(v, mid) > 1.12) > 0.004) bad = true; } else if (share((v) => apart(v, ink) < 4.5) > (title ? (odd ? 0.02 : 0.05) : 0.012) || (!title && share((v) => apart(v, mid) > 1.35) > (st.low ? 0.012 : 0.045))) bad = true; } // line by line, because one hidden word is enough
      el.style.transform = was; return bad;
    };
    const skip = (i) => (i ? usual && st.poses[i].at[0] !== "b" : usual || !odd || st.poses[0].at === "c"), look1 = (i) => { const foot = i && st.poses[i].at[0] === "b", bad = crowded(i); if (foot && !bad) { clear.add(i); dirty = true; wake(); } else if (!foot && bad) { says[i].classList.add("patch"); if (clear.delete(i)) { dirty = true; wake(); } } }, first = clamp(Math.round(cur), 0, last); if (!forced && first && !skip(first)) look1(first); // the words in front of the reader come first
    const next = (i) => { if (mine !== round) return; while (i <= last && skip(i)) i++; if (i > last) return stage.classList.add("measured"); look1(i); forced ? next(i + 1) : (window.requestIdleCallback ?? ((f) => setTimeout(f, 40)))(() => next(i + 1), { timeout: 900 }); };
    next(0);
  }
  const sizes = () => [stage, $(".words", stage)].map((el) => { const q = el.getBoundingClientRect(); return `${q.width}x${q.height}`; }).join();
  function measure() {
    settle(); const box = stage.getBoundingClientRect(), safe = $(".words", stage).getBoundingClientRect().height, was = st.fits && !forced && { at: pos, step, past, stay };
    sized = sizes(); step = safe * pace; stay = hasPlay ? safe * STAY : 0; wide = innerWidth; run.style.height = step * last + stay + box.height + "px"; top = run.getBoundingClientRect().top + scrollY;
    if (was && Math.abs(was.step - step) > 0.5 && scrollY > 0) { scrollTo({ top: was.past > 0 ? top + step * last + (was.past < was.stay ? (was.past / was.stay) * stay : stay + was.past - was.stay) : top + was.at * step, behavior: "instant" }); where(); cur = pos; } // a phone that is turned stays at the same line
    // how far the words reach in from their edge of a phone, buttons included: the drawing and the fade both keep to it
    stage.classList.toggle("low", (st.low = safe < 480 && !matchMedia("(max-aspect-ratio: 86/100)").matches)); // a phone held sideways. The class comes before the words are measured
    says.forEach((el, i) => { const P = st.poses[i], own = (P.own ??= P.at), at = !st.low ? own : P.kind === "title" ? P.low?.at ?? own : P.low?.at ?? { c: "l", tc: "tl", bc: "bl" }[own] ?? own; if (at !== P.at) { el.classList.replace("at-" + P.at, "at-" + at); P.at = at; shown = -1; } }); // words in the middle go to the side there, like all others
    st.reach = study.flow ? null : says.map((el, i) => (side(st.poses[i]) === "t" ? el.offsetTop + el.offsetHeight : safe - el.offsetTop + (st.poses[i].kind === "play" && st.poses[i].push ? 62 : 0)));
    if (hasPlay && st.poses[last].room) { const P = st.poses[last], r = (P.wide ??= P.room); P.room = safe < 480 ? [r[0], Math.max(r[1], 48 / safe), r[2], r[3]] : r; } // on a phone held sideways the exercise begins below the header, or a ring could lie under a link
    st.resize(box.width, box.height, safe, undefined, matchMedia("(max-aspect-ratio: 86/100)").matches, (camera = $(".words", stage).getBoundingClientRect().left - box.left)); // the same line the styles switch at. Asked afresh each time: in WebKit a saved query still gives the old answer while a turned phone reports its new size
    em = clamp(st.w * 0.0435, 16.5, 21); shown = -1; placed = false; dirty = true; where(); wake();
    // a box of words is often wider than the words in it, and the patch behind them keeps to the words
    for (const el of says) { const box = el.getBoundingClientRect(), end = Math.max(box.left, ...lines(el).map((q) => q.right)); el.style.setProperty("--cut", Math.max(0, box.right - end).toFixed(1) + "px"); }
    clearTimeout(soon); forced ? guard() : (soon = setTimeout(guard, 700));
  }
  let sized = "", past = 0, stay = 0, wide = 0, camera = 0, placed = false; // how far the page has gone on after the last step, for how long the last screen stays in place, the width it was measured at, and whether a button is on the page already
  // A browser may move the page by itself at the moment a phone is turned. So the place is noted while the reader scrolls, and not taken from the page once it has turned
  const where = () => { if (!forced) pos = clamp((past = scrollY - top - step * last) / step + last, 0, last); };

  // Grips
  /** A key moves a grip as a hand would. Where a pull moves more than its own number (a ruler that pushes labels along, a lock that remembers), the drag is asked with the place the ring would have. */
  function press(h, keys, k, i) {
    const to = +i.value, from = st.state[k]; if (h.onward && to < from) return void (i.value = from); /* a click lets it go forward only */ if (!h.drag) return hold(k, to); const at = (v) => h.at({ ...st.state, [k]: v }, st.env), a = at(from), b = at(to); let v = follow({ h, keys }, b);
    if (!h.asHand && !(Array.isArray(h.label) && h.label.includes(null)) && Object.keys(v).every((n) => keys.includes(n))) return hold(k, to);
    if (Math.abs(v[k] - from) > 1e-9 && Math.abs(v[k] - to) > i.step * 0.6) { const f = clamp((to - from) / (v[k] - from), 0, 5), w = follow({ h, keys }, [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]); if (Math.abs(w[k] - to) < Math.abs(v[k] - to)) v = w; } // the ring can go half as far as the number, or twice
    for (const n in v) hold(n, v[n], h.step && h.glide && 24); if (k in v && Math.abs(v[k] - to) > i.step * 0.75) i.value = v[k];
  }
  /** The arrow keys go the way they point: where a larger number lies to the left or below, they take it there. A ring that goes around or back and forth keeps the usual order. */
  function arrow(e, h, k, i) {
    const j = { ArrowLeft: 0, ArrowRight: 0, ArrowUp: 1, ArrowDown: 1 }[e.key]; if (j == null || e.altKey || e.ctrlKey || e.metaKey) return; let Q; try { Q = Array.from({ length: 98 }, (_, n) => st.toScreen(h.at({ ...st.state, [k]: lerp(+i.min, +i.max, n / 97) }, st.env))); } catch { return; }
    const net = [0, 1].map((n) => Q[97][n] - Q[0][n]), all = Q.slice(1).reduce((s, q, n) => s + Math.abs(q[j] - Q[n][j]), 0); if (Math.abs(net[j]) < 4 || Math.abs(net[j]) < 0.9 * all || Math.abs(net[j]) < 0.3 * Math.abs(net[1 - j])) return;
    const way = (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) * Math.sign(net[j]); e.preventDefault(); const was = i.value; i.value = +i.value + way * +i.step; if (i.value !== was) i.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const span = (h) => [h.from ?? 1, h.to ?? (hasPlay ? last : last)];
  let freed = -1e3; // when a hand last let go of a ring: Safari sends its click a moment later, and to the drawing if the ring has left. That click is no new wish
  const grips = (study.handles ?? []).map((h) => {
    const keys = h.keys ?? [h.key], el = document.createElement("div"); el.className = "grip" + (h.quiet ? " quiet" : "");
    // a list of labels names each key; null marks a number that only the hand changes, so it gets no slider of its own
    const inputs = keys.flatMap((k, j) => { const label = Array.isArray(h.label) ? h.label[j] : h.label ?? k; if (label === null) return []; const i = document.createElement("input"); i._j = j; i.type = "range"; const R = range(h, keys, k); i.min = R[0]; i.max = R[1]; i.step = h.step ?? (R[1] - R[0]) / (h.fine ?? 100); i.setAttribute("aria-label", label); el.append(i); i.addEventListener("input", () => { G.keyed = true; if (!h.keeps) quit(); press(h, keys, k, i); }); i.addEventListener("keydown", (e) => arrow(e, h, k, i)); return [i]; });
    $(".pushes", stage).before(el); // after the words, so that a keyboard and a screen reader meet the sentence first and the grip next
    const G = { h, el, inputs, keys, on: false };
    // A switch has two places. A tap throws it, and a finger or a mouse can also pull it over
    const [low, high] = range(h, keys, keys[0]), flip = keys.length === 1 && h.step > 0 && high - low <= h.step; if (flip) el.classList.add("flip");
    let grab = null, tap = null;
    // Rings that lie close share their room: the one whose middle is nearest takes the finger, whichever lies on top
    let mine = null; el.addEventListener("pointerdown", (e) => { if (!G.on || e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); mine = closest(e, G); mine.take(e); });
    el.addEventListener("pointermove", (e) => { if (mine) return mine.carry(e); if (e.pointerType === "mouse") { const n = closest(e, G); if (n !== G) { el.style.zIndex = ""; n.el.style.zIndex = 5; } } });
    el.addEventListener("pointerup", () => { mine?.leave(true); mine = null; }); el.addEventListener("pointercancel", () => { mine?.leave(false); mine = null; });
    G.take = (e) => { G.keyed = false; tap = flip ? [e.clientX, e.clientY] : null; const at = st.toScreen(h.at(st.state, st.env)); grab = [e.clientX - at[0], e.clientY - at[1] - stage.getBoundingClientRect().top]; active = G; h.grab?.(st.state); stage.classList.add("dragging"); el.classList.add("held"); if (!h.keeps) quit(); };
    G.carry = (e) => {
      if (!grab) return; if (tap) { if (Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 8) return; tap = null; }
      const y0 = stage.getBoundingClientRect().top, p = st.toWorld([e.clientX - grab[0], e.clientY - y0 - grab[1]]), v = follow(G, p);
      for (const k in v) { const R = range(h, keys, k), to = v[k]; if (!h.step) { hold(k, to, !h.drag && Math.abs(to - st.state[k]) > (R[1] - R[0]) * 0.08 && 18); continue; } // a leap is made in a few pictures
        if (to === st.over[k]?.goal) continue; // a stepped grip clicks from notch to notch; with glide it slides there
        hold(k, to, h.glide && 24); if (!calm.matches && R[1] - R[0] <= h.step * 40) navigator.vibrate?.(6);
      }
    };
    G.leave = (done) => { freed = performance.now(); if (tap && done) hold(keys[0], (st.over[keys[0]]?.goal ?? st.state[keys[0]]) * 2 > low + high ? low : high, 24); tap = grab = active = null; stage.classList.remove("dragging"); el.classList.remove("held"); };
    return G;
  });
  function closest(e, own) { const q = [e.clientX, e.clientY - stage.getBoundingClientRect().top], far = (G) => dist(st.toScreen(G.h.at(st.state, st.env)), q); let best = own, d = far(own) - 1; for (const G of grips) if (G.on && G !== own) { const n = far(G); if (n < d) [best, d] = [G, n]; } return best; }
  const hold = (k, v, ease) => { st.over[k] = { v: ease && !calm.matches ? st.state[k] : v, goal: v, w: 1, at: Math.round(cur), rate: ease > 1 ? ease : 7 }; stage.classList.add("touched"); dirty = true; wake(); };
  // ranges come as a list in the order of the keys, or by name: { x: [0, 90], y: [10, 20] }
  function range(h, keys, k) { return (Array.isArray(h.ranges) ? h.ranges[Math.max(0, keys.indexOf(k))] : h.ranges?.[k]) ?? [h.min, h.max]; }
  // Where a grip goes when a pointer is at p: a number for each key, inside its range and on a notch if it has notches
  function follow({ h, keys }, p, far) {
    let v = h.drag ? h.drag(p, st.state, st.env) : nearest(h, p, far); if (typeof v === "number") v = { [keys[0]]: v }; const out = {};
    for (const k in v) if (Number.isFinite(v[k])) { const R = range(h, keys, k); out[k] = clamp(h.step ? Math.round(v[k] / h.step) * h.step : v[k], R[0], R[1]); }
    return out;
  }
  // The line that shows takes touches (page.css). A press on it, or on the hidden button below, does what a press on the drawing does: it selects no words, keeps no focus, and lets go of a grip that had it
  const plain = (e) => { if (e.button || e.target.closest("a")) return; e.preventDefault(); const on = document.activeElement; if (on && on !== document.body && on !== e.currentTarget) on.blur(); }; $(".words", stage).addEventListener("mousedown", plain);
  // A tap brings the grip to the finger, for hands that can't drag
  stage.addEventListener("click", (e) => {
    if (e.target.closest("a, button:not(.enter), .grip") || performance.now() - freed < 400) return; const q = [e.clientX, e.clientY - stage.getBoundingClientRect().top], p = st.toWorld(q); let best = null;
    for (const G of grips) if (G.on) { G.h.grab?.(st.state); const to = follow(G, p, true), d = dist(st.toScreen(G.h.at({ ...st.state, ...to }, st.env)), q); if (d < 80 && (!best || d < best.d)) best = { d, G, to }; }
    if (!best) return; best.G.keyed = false; if (!best.G.h.keeps) quit(); for (const k in best.to) hold(k, best.to[k], true);
  });
  // What a screen reader says for a grip: the drawing's own sentence if it has one, or a number with no more digits than anyone would say
  const spoken = ({ h, keys, el }, j) => { const v = st.state[keys[j]], t = h.value?.(st.state, st.env); if (t != null) return one(Array.isArray(t) ? t[j] : t); const [a, b] = range(h, keys, keys[j]); return el.classList.contains("flip") ? (v * 2 > a + b ? "On" : "Off") : b - a <= 1.001 ? Math.round(((v - a) / (b - a)) * 100) + " percent" : String(+v.toPrecision(3)); };
  const say = (i, t) => { if (i._t !== t) i.setAttribute("aria-valuetext", (i._t = t)); }, sentences = () => grips.flatMap((g) => (g.on ? g.inputs.map((i) => [i, String(spoken(g, i._j))]) : []));
  // One grip, or a button, can change what another grip has to say. So all of them are asked again when the drawing comes to rest, and what a button brought about is read out
  let stale = false, before = null, told = null, crowned = -1; const news = document.createElement("p"); news.className = "sr"; news.setAttribute("aria-live", "polite");
  const tell = () => { stale = false; const now = sentences(); for (const [i, t] of now) say(i, t); if (!before || before.waits || Math.round(cur) !== before.at) return; /* the still pictures of a movement come first, and then its end is told. It is told where the button was pressed: elsewhere the drawing has other numbers */ const { b, was } = before, own = typeof b.says === "function" ? b.says(st.state, st.env) : b.says, all = [...new Set(now.map(([, t]) => t))], fresh = all.filter((t) => !was.has(t)); before = null; aloud([own && one(own), ...(own || fresh.length ? fresh : all)]); }, aloud = (list) => { list = list.filter(Boolean); if (list.length) news.textContent = list.map((t) => curl(t).replace(/\.$/, "")).join(". ") + "."; }; // when nothing new can be said, the grips say how things stand
  // Follow the pointer along whatever path the grip takes when its number changes. A hand moves on from where it is: from here the path is
  // walked both ways to the first place that lies nearest to the pointer. So a ring on a circle goes around as often as it is turned, and one that rests for a while (a disc that can go no closer) is taken along again on the far side of the rest
  function nearest(h, p, far) {
    const now = st.state[h.key], R = h.max - h.min; if (h.step && R <= h.step * 8) { let best = now, bd = Infinity; for (let v = h.min; v <= h.max + 1e-9; v += h.step) { const d = dist(h.at({ ...st.state, [h.key]: v }, st.env), p); if (d < bd - 1 / st.cam.k || (d < bd + 1 / st.cam.k && Math.abs(v - now) < Math.abs(best - now))) { bd = Math.min(bd, d); best = v; } } return best; } // with a few places only, the one that lies nearest to the finger
    if (!far) { const v = onward(h, p); if (v !== null) return v; }
    const lo = far ? h.min : Math.max(h.min, now - R * 0.3), hi = far ? h.max : Math.min(h.max, now + R * 0.3); let best = now, bd = Infinity;
    const probe = (v) => { const q = h.at({ ...st.state, [h.key]: v }, st.env), d = dist(q, p); if (d + away(v) < bd) { bd = d + away(v); best = v; } }, away = (v) => (far ? 0 : (30 * Math.abs(v - now)) / R / st.cam.k); // of two places that fit as well, the one closer by on the way
    for (let i = 0; i <= 40; i++) probe(lerp(lo, hi, i / 40));
    const w = (hi - lo) / 40, b = best; for (let i = -10; i <= 10; i++) probe(clamp(b + (w * i) / 10, h.min, h.max));
    return best;
  }

  /** The first place on the path, going on from here, that is as near to the pointer as it gets. null: neither way leads closer, or not close enough to call it following. */
  function onward(h, p) {
    const now = st.state[h.key], R = h.max - h.min, place = (v) => h.at({ ...st.state, [h.key]: v }, st.env), here = place(now), start = dist(here, p), px = 1 / st.cam.k; if (start < 0.5 * px) return now;
    let best = null; for (const way of [1, -1]) {
      // each pace moves the ring about 14 pixels, whether the way is short, goes around twelve times or stands still for a while
      let low = start, at = now, wide = R / 480, pace = wide, turned = false; for (let i = 0, v = now, q = here; i < 400 && !turned; i++) { const to = clamp(v + way * pace, h.min, h.max); if (to === v) break; const n = place(to), d = dist(n, p), m = dist(n, q) / px; v = to; q = n; if (d < low - 1e-6) { low = d; at = v; wide = pace; } else if (d > low + (low < start - 1e-6 ? 1.5 : 3) * px) turned = true; pace = clamp(pace * clamp(14 / Math.max(m, 0.1), 0.5, 2), R / 4000, R / 40); }
      if (at === now) continue; let a = clamp(at - 2 * wide, h.min, h.max), z = clamp(at + 2 * wide, h.min, h.max); /* the golden section: a dozen questions find the place between two paces */ const G = 0.618, ask = (v) => { const d = dist(place(v), p); if (d < low) { low = d; at = v; } return d; }; let l = z - G * (z - a), r = a + G * (z - a), dl = ask(l), dr = ask(r); for (let i = 0; i < 10; i++) if (dl < dr) { z = r; r = l; dr = dl; l = z - G * (z - a); dl = ask(l); } else { a = l; l = r; dl = dr; r = a + G * (z - a); dr = ask(r); }
      if (!best || low < best.low - 0.5 * px || (low < best.low + 0.5 * px && Math.abs(at - now) < Math.abs(best.at - now))) best = { low, at };
    }
    if (!best || best.low >= Math.max(24 * px, start * 0.5)) return start < 24 * px ? now : null;
    // the ring can stand still at the end of its way while the number has a little to go: the last fold is laid flat, the door falls shut. Whoever pulls that far gets the end
    for (const end of [h.min, h.max]) { const q = h.at({ ...st.state, [h.key]: best.at }, st.env), n = Math.ceil((Math.abs(end - best.at) / R) * 40); let rests = n > 0; for (let i = 1; i <= n && rests; i++) rests = dist(h.at({ ...st.state, [h.key]: lerp(best.at, end, i / n) }, st.env), q) < 1.5 * px; if (rests) return end; }
    return best.at;
  }

  /** Somebody who asked for less motion sees at once how a movement ends. Where the end looks like the start, that shows nothing. Then a few still pictures follow one another, and the last one is the true end: a moment in between must not stay, because its numbers would be wrong. */
  function sameEnd(b) {
    const mini = new Stage(document.createElement("canvas"), study, look), pen = mini.ctx, at = Math.round(cur); mini.lenient = true; mini.low = st.low; mini.over = structuredClone(st.over); mini.resize(st.w, st.h, st.safeH, 0.3, st.tall, camera);
    const shot = (t) => { mini.since = { ...Object.fromEntries(Object.keys(lasts).map((k) => [k, Infinity])), ...(t == null ? st.since : { [b.name]: t }) }; /* a press ends whatever another button had started */ mini.render(at, clock, { still: true, hands: hasPlay && at === last }); return pen.getImageData(0, 0, mini.canvas.width, mini.canvas.height).data; };
    const start = shot(); for (const k in b.set ?? {}) mini.over[k] = { v: b.set[k], goal: b.set[k], w: 1, at }; const end = shot(lasts[b.name]); let n = 0;
    for (let i = 0; i < end.length; i += 4) if (Math.abs(end[i] - start[i]) + Math.abs(end[i + 1] - start[i + 1]) + Math.abs(end[i + 2] - start[i + 2]) + Math.abs(end[i + 3] - start[i + 3]) > 40) n++; return n <= 30;
  }
  let strips = 0; const inStills = (b) => { const mine = ++strips, mark = before, at = b.shown?.map((t) => t / lasts[b.name]) ?? [0.2, 0.32, 0.44, 0.56, 0.68, 0.8], next = (i) => { if (mine !== strips || fired[b.name] == null) return; if (i < at.length) { calmAt[b.name] = at[i] * lasts[b.name]; setTimeout(next, b.shown ? 1500 : 600, i + 1); } else { delete calmAt[b.name]; if (mark) mark.waits = false; } dirty = true; wake(); }; if (mark) mark.waits = true; next(0); };
  // Buttons: things that happen once, such as letting go of a ball
  const pushes = (study.buttons ?? []).map((b) => { const el = document.createElement("button"); el.type = "button"; el.className = "push"; el.textContent = curl(b.label); if (study.choices && b.set) el.setAttribute("aria-pressed", "false"); /* from the start: when a button turns into a choice later on, VoiceOver doesn't say which one is chosen, and loses its place */ el.addEventListener("click", () => { const stills = calm.matches && b.calm == null && (b.shown || sameEnd(b)); /* shown: the seconds that say it, held one after another */ if (calm.matches && b.calm != null && fired[b.name] != null) { reset(); dirty = true; return wake(); } before = { b, was: new Set(sentences().map(([, t]) => t)), at: Math.round(cur) }; told = before; news.textContent = ""; if (b.lasts > 12 && typeof b.says === "string") { const mine = before; before = null; setTimeout(() => told === mine && aloud([b.says]), 500); } // a movement too long to wait for is told at its start
    for (const g of grips) g.keyed = false; for (const k in b.set ?? {}) hold(k, b.set[k], true); fire(b.name); if (stills) inStills(b); else if (b.calm == null) delete calmAt[b.name]; if ("on" in b || "flood" in b) paper(b); }); $(".pushes", stage)?.append(el); return { b, el, from: b.from ?? 1, to: b.to ?? last }; });
  if (pushes.length) $(".pushes", stage)?.after(news); const differs = [...new Set(pushes.flatMap((p) => Object.keys(p.b.set ?? {})))].filter((k) => new Set(pushes.map((p) => p.b.set?.[k])).size > 1); // choices: the buttons are this or that, and the one that is on is filled
  const fired = {}, lasts = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, b.lasts ?? 6])), calmAt = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, b.calm])); // calm: the second to show to somebody who asked for less motion, where the end looks like the start
  const reset = () => { for (const k in lasts) { delete fired[k]; delete st.since[k]; } };
  const quit = () => { reset(); before = told = null; news.textContent = ""; }; // a hand that takes hold ends what a button had started, and its result with it
  const fire = (name) => { reset(); st.since.presses = (st.since.presses ?? 0) + 1; fired[name] = time; stage.classList.add("touched"); dirty = true; wake(); };

  // Pause, on the pages that never stop moving by themselves
  const pause = rest($(".halt", stage), () => { dirty = true; wake(); });

  // Sound, only ever after a click
  const speaker = $(".sound", stage);
  if (speaker && study.audio) speaker.addEventListener("click", async () => {
    const session = navigator.audioSession; if (session) try { session.type = audio ? "auto" : "playback"; } catch { } // an iPhone switched to silent still plays what its owner asks to hear, as it does with a video
    if (audio) { audio.unit.stop?.(); audio.ac.close(); audio = null; } else { const ac = new AudioContext(), out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); audio = { ac, unit: study.audio(ac, out, () => st.state) }; await ac.resume(); }
    speaker.setAttribute("aria-pressed", !!audio); speaker.textContent = audio ? "Sound off" : study.audioLabel ?? "Play sound"; dirty = true; wake();
  });

  function frame(now) {
    raf = 0;
    // a heavy drawing that moves by itself while the reader reads is drawn at every second frame
    if (idle && !forced && cost > 4 && !dirty && (skip = !skip)) return void (raf = requestAnimationFrame(frame));
    const gap = now - then, dt = Math.min(0.05, gap / 1000 || 0.016); then = now;
    const still = calm.matches;
    if (forced || still) cur = still && !forced ? Math.round(pos) : pos; else { cur += (pos - cur) * (1 - Math.exp(-dt / 0.085)); if (Math.abs(pos - cur) < 0.0006) cur = pos; }
    const near = Math.round(cur), moving = cur !== (still && !forced ? Math.round(pos) : pos);
    if (!still && !forced) { time += dt; if (!pause.on) clock += dt; }
    if (told && near !== told.at) { if (Object.keys({ ...told.b.set, ...st.over }).length) { before = null; news.textContent = ""; } told = null; } // what a button has set, or a hand has moved, goes back when the reader goes on, and then the result is no longer true. What runs by itself runs on, and is told when it is done
    if (near !== arrived) { if (before) stale = true; arrived = near; st.since.beat = 0; fired.beat = time; }
    let busy = false;
    for (const k in fired) { st.since[k] = forced ? Infinity : still ? calmAt[k] ?? lasts[k] ?? Infinity : time - fired[k]; if (time - fired[k] < (lasts[k] ?? 0)) busy = true; }
    if (forced && st.force) Object.assign(st.since, st.force);
    // let go of whatever was moved by hand once the reader scrolls on
    let easing = false;
    for (const k in st.over) { const o = st.over[k]; if (o.goal != null && o.v !== o.goal) { o.v = still || Math.abs(o.v - o.goal) < 1e-3 * Math.abs(o.goal || 1) ? o.goal : lerp(o.v, o.goal, 1 - Math.exp(-dt * o.rate)); easing = true; } const stay = near === o.at || (near === last && hasPlay && o.at === last); const w = stay ? 1 : o.w - dt * 3.2; if (w !== o.w) easing = true; o.w = Math.max(0, w); if (!o.w) delete st.over[k]; }
    // Nobody has scrolled yet: the drawing leans toward its first move and comes back, once
    if (asked) { const t = (now - asked) / 1000, far = Math.min(0.07, 0.042 / st.trip); lean = pos > 0.004 ? lean * Math.exp(-dt / 0.09) : far * smooth(part(t, 0, 1)) * (1 - smooth(part(t, 1.15, 2.35))); if (t > 2.4 || (pos > 0.004 && lean < 0.002)) asked = lean = 0; }
    // between two moves the page scrolls on and the picture stands still: then the one that is there will do
    const key = `${cur}|${still}`, same = drawn === key && !dirty && !easing && !asked && !lean && !busy && !audio && !active && !forced && (!study.live || still || pause.on);
    // a machine that needs more than 38 ms for picture after picture (a phone that saves its battery takes 33, and is not slow) is told to a heavy drawing (env.weak), which may then leave out its finest marks while it moves (env.moving)
    if (moving && gap < 400) { heavy += ((gap > 38 ? 1 : 0) - heavy) * 0.2; weak ||= heavy > 0.6; }
    if (!same) { const t0 = performance.now(); st.render(cur, clock, { hands: hasPlay && near === last, still, lean, moving, weak }); cost += (performance.now() - t0 - cost) * 0.2; drawn = key; }
    words(cur, still); veil(cur, still); if (!eyed && !forced) { eyed = true; setTimeout(corner, 300); }
    for (const g of grips) {
      const [a, b] = span(g.h), on = near >= a && near <= b && Math.abs(cur - near) < 0.36; // as long as its line can be read: a reader who stops a little early must find it too
      if (on !== g.on) { g.keyed = false; if (!on && g.el.contains(document.activeElement)) ticks[near]?.focus({ preventScroll: true }); g.on = on; g.el.classList.toggle("on", on); g.inputs.forEach((i) => { i.disabled = !on; i._v = null; }); if (on) stale = true; /* its sentence may depend on more than its number, so it is asked for afresh */ }
      if (on) { const at = st.toScreen(g.h.at(st.state, st.env)), q = [clamp(at[0], 20, st.w - 20), clamp(at[1], 20, st.safeH - 20)]; /* a ring never leaves the window, or nobody could take it back */ g.el.classList.toggle("gone", busy && dist(at, q) > 40); /* while a button carries its thing off the page there is nothing to hold */ g.el.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; g.inputs.forEach((i) => { const j = i._j, v = st.state[g.keys[j]]; if (document.activeElement !== i || !g.keyed) i.value = v; /* while keys move it, the slider is ahead of the drawing. After a hand or a button has moved it, the next key goes on from there */ if (i._v !== v) { i._v = v; say(i, spoken(g, j)); } }); }
    }
    for (const p of pushes) { p.el.classList.toggle("on", near >= p.from && near <= p.to); if (study.choices && p.b.set) { const is = String(differs.every((k) => !(k in p.b.set) || Math.abs((st.over[k]?.goal ?? st.state[k] ?? 0) - p.b.set[k]) < 1e-3)); if (p.is !== is) p.el.setAttribute("aria-pressed", (p.is = is)); } }
    if (enter) { const there = near === last && Math.abs(cur - near) < 0.36; if (there && entering === "going") { entering = "there"; setTimeout(hand, 600); } if (!entering && enter.hidden !== there) enter.hidden = there; }
    audio?.unit.update?.(st.state, st.env);
    if (dirty) stale = true; dirty = false; const unsettled = moving || easing || asked || (busy && !still) || active, doing = unsettled || audio, calmed = quiet.includes(near) && time - fired.beat > 12 && !Object.keys(st.over).length;
    if (moving) crowned = -1; else if (audio && crowned !== near && !forced) { crowned = near; crown(); }
    if (unsettled) stale = true; else if (stale && !forced) { crown(); tell(); } // a sound can play for minutes, and what a button brought about is told as soon as the drawing has settled
    idle = !doing; if (!forced && seen && (doing || (study.live && !still && !pause.on && !calmed))) raf = requestAnimationFrame(frame);
  }
  function words(c, still) {
    says.forEach((el, i) => {
      const d = c - i, o = still ? +(Math.abs(d) < 0.5) : 1 - smooth(part(Math.abs(d), study.flow ? 0.24 : 0.24, study.flow ? 0.49 : 0.5));
      const v = !clear.has(i) || (i === last && hasPlay && stage.classList.contains("touched")) ? 1 : still ? 0 : smooth(part(Math.abs(d), study.flow ? 0.015 : 0.16, study.flow ? 0.08 : 0.3)); if (el._v !== v && (o || el._v == null)) { el._v = v; el.style.setProperty("--veil", v.toFixed(2)); }
      if (el._o === o && !(study.flow && o)) return;
      if (!el._o !== !o || el._o === undefined) { el.style.willChange = o ? "opacity, transform" : ""; for (const a of el.querySelectorAll("a")) o ? a.removeAttribute("tabindex") : (a.tabIndex = -1); }
      el._o = o; el.style.opacity = o.toFixed(3); el.style.transform = still || !o ? "" : `translateY(calc(var(--tall) * ${(-d * (study.flow ? 0.46 : 0.05)).toFixed(4)}))`; el.classList.toggle("on", o > 0.5);
    });
    const k = Math.round(c);
    if (k !== shown) { shown = k; ticks.forEach((t, i) => { t._l ??= t.getAttribute("aria-label"); const here = i === k; if (here === t.hasAttribute("data-here")) return; t.toggleAttribute("data-here", here); t.setAttribute("aria-label", here ? t._l + ", you are here" : t._l); }); /* not aria-current: VoiceOver on an iPhone says "Current step" at every change, over the line it is reading */ if (count) count.textContent = String(k).padStart(2, "0"); stage.dataset.pose = st.poses[k].kind; stage.dataset.at = st.poses[k].at; stage.dataset.buttons = st.poses[k].buttons ?? ""; paper(st.poses[k]); const box = $(".pushes", stage), there = !!box?.querySelector(".push.on, .sound"); if (box) box.classList.toggle("glides", there && placed), placed = there, box.style.bottom = st.tall ? stage.offsetHeight - $(".words", stage).offsetHeight + st.m + (side(st.poses[k]) === "b" ? says[k].offsetHeight + 24 : 0) + "px" : ""; /* over the words, or at the foot of the page when they are at its head */ if (box && study.flow) { const high = st.tall && k > 0; if (high) box.style.bottom = "auto"; box.style.top = high ? "60px" : ""; box.style.left = high ? "auto" : ""; box.style.right = high ? "var(--m)" : ""; } /* on a phone the words of a field page pass over everything but the head of the page */ }
  }
  // Safari paints the bar at the top of a phone in the color of the page itself. So while the drawing is on the screen the page takes the color that the drawing has there. Below, the drawing runs on under the bar (.under in page.css)
  const bare = [document.documentElement, document.body], theme = $('meta[name="theme-color"]'), own = look.ground, strip = document.createElement("i"); let rim, tone = "", fade = 0; strip.className = "under"; document.body.append(strip);
  const paint = (g) => { tone = g; for (const el of bare) el.style.backgroundColor = g; theme?.setAttribute("content", g || own); };
  function edge(key) { rim = key; /* no color of its own: the ground of the field */ const g = seen ? look[key] ?? key ?? look.ground : ""; strip.hidden = !seen; cancelAnimationFrame(fade); if (g === tone) return; if (!g || !tone || calm.matches || forced) return paint(g);
    const from = tone, t0 = performance.now(), go = (now) => { const t = clamp((now - t0) / 400); paint(t < 1 ? mix(from, g, smooth(t)) : g); if (t < 1) fade = requestAnimationFrame(go); }; fade = requestAnimationFrame(go); } // by hand and not in the styles: Safari can miss the end of a fade there, and then keeps the old color
  // The bar behind a phone's clock takes the color that fills most of the drawing's upper edge, so that the page doesn't change color there. Where that is the ground, or a mixture, it stays the ground
  const thin = document.createElement("canvas"), pinch = thin.getContext("2d", { willReadFrequently: true }); thin.width = 48; thin.height = 5;
  function crown(...given) { // asked again at rest, without a color, it keeps the one of this step
    if (given.length) [rimOf] = given; const rule = rimOf; if (!st.tall || forced || shown < 0 || !st.canvas.width || st.poses[shown].at[0] === "t") return edge(rule); /* words at the top bring their own ground along, and it covers the edge */
    const p = st.poses[shown], k = st.dpr ?? 1, W = st.canvas.width; pinch.fillStyle = look[p.flood] ?? p.flood ?? look.ground; pinch.fillRect(0, 0, 48, 5); const own = pinch.getImageData(0, 0, 1, 1).data; try { for (let r = 0; r < 5; r++) pinch.drawImage(st.canvas, 0, Math.round(3 * r * k), W, Math.max(1, Math.round(k)), 0, r, 48, 1); } catch { return edge(rule); }
    // five rows of the first 12 pixels: an outline fills one of them at most. Shades that are nearly the same count together, because fine stripes blur into many
    const d = pinch.getImageData(0, 0, 48, 5).data, count = (b, j) => { let n = 0; for (let i = 0; i < 960; i += 4) n += Math.abs(d[i] - b[j]) + Math.abs(d[i + 1] - b[j + 1]) + Math.abs(d[i + 2] - b[j + 2]) < 45; return n; }; let most = 0, at = 0; for (let i = 0; i < 960; i += 12) { const n = count(d, i); if (n > most) { most = n; at = i; } } const bare = count(own, 0);
    edge(bare >= 84 && most < bare * 1.3 ? p.flood : most < 84 ? rule : "#" + [0, 1, 2].map((j) => d[at + j].toString(16).padStart(2, "0")).join(""));
  }
  let rimOf;
  // When a drawing fills the page with another color: flood = "night" recolors everything, on = "wood" only the words, the buttons and the header
  function paper({ on, flood, at = st.poses[Math.max(0, shown)].at }) { // a button can give a color too, and says nothing about where the words are
    crown(st.tall && at[0] === "t" ? on ?? flood : flood);
    const dress = (el, key) => {
      if (!el) return; const set = (k, v) => (v ? el.style.setProperty(k, v) : el.style.removeProperty(k));
      if (!key) return ["--ground", "--ink", "--soft"].forEach((k) => set(k));
      const d = dressed(look, key); for (const k in d) set("--" + k, d[k]);
    };
    dress(stage, flood); dress($(".words", stage), on ?? flood);
    const lies = bars?.[shown]?.[+st.tall] ?? 4; [".bar .mark", ".bar nav", ".pushes"].forEach((s, k) => dress($(s, stage), lies & (1 << k) ? on ?? flood : flood)); // these follow only where that color is really behind them
  }
  // A screen reader goes from line to line and the page stays where it is, so the exercise would never open: its grips are switched off until the page gets there. This button follows the last line and leads to the first of them. Only a screen reader meets it: a keyboard has "Try it" among the steps
  let enter = null, entering = ""; if (hasPlay && (grips.some((g) => g.inputs.length) || pushes.length || $(".sound", stage))) {
    enter = document.createElement("button"); enter.type = "button"; enter.className = "enter"; enter.tabIndex = -1; enter.textContent = "Try it"; $(".words", stage).after(enter); enter.addEventListener("mousedown", plain);
    // VoiceOver taps the very middle of it, and others press it without a place. A finger that lands here by chance means the drawing, and gets it
    enter.addEventListener("click", (e) => { const b = enter.getBoundingClientRect(); if ((e.clientX || e.clientY) && Math.hypot(e.clientX - b.x - b.width / 2, e.clientY - b.y - b.height / 2) > 4) return; e.stopPropagation(); entering = "going"; setTimeout(() => { if (entering === "going") entering = ""; }, 1500); go(last, false); dirty = true; wake(); });
  }
  // The grip is still fading in when the page gets there, and VoiceOver, which is still busy with the tap, would not go with it. The button stays until the grip has the focus, or VoiceOver would lose its place
  const hand = (n = 12) => { if (Math.round(pos) !== last) { entering = ""; dirty = true; return wake(); } /* the reader has scrolled on */ const first = grips.find((g) => g.on && g.inputs.length)?.inputs[0] ?? pushes.find((p) => p.el.classList.contains("on"))?.el ?? $(".sound", stage); first?.focus({ preventScroll: true }); if (n && first && document.activeElement !== first) return void setTimeout(hand, 50, n - 1); entering = ""; dirty = true; wake(); };
  const wake = () => { if (!raf && !forced && st.fits && seen) raf = requestAnimationFrame(frame); }; // a reader can scroll before the fonts arrive: draw nothing until the page is measured
  const go = (i, smoothly = true) => scrollTo({ top: top + clamp(i, 0, last) * step, behavior: smoothly && !calm.matches ? "smooth" : "auto" });

  addEventListener("scroll", () => {
    // A page that opens on a phone held sideways can be measured while Safari still gives a smaller innerWidth, and nothing tells when that is put right. So another width counts as well, if the stage has it and is as it was measured. While a phone turns or somebody zooms in, the two differ
    if (innerWidth !== wide) { if (Math.abs(innerWidth - st.w) > 24 || sizes() !== sized) return; wide = innerWidth; } // 24: a scroll bar
    where(); wake();
  }, { passive: true });
  addEventListener("resize", measure);
  // An iPhone that is turned says so before the page has its new size, and the drawing would stay stretched. So the stage is watched as well
  { const seen = new ResizeObserver(() => { if (begun && sizes() !== sized) measure(); }); seen.observe(stage); seen.observe($(".words", stage)); }
  calm.addEventListener?.("change", wake);
  // out of sight is out of hearing
  const hush = () => { if (audio) seen && !document.hidden ? audio.ac.resume() : audio.ac.suspend(); };
  new IntersectionObserver(([e]) => { if (seen !== (seen = e.isIntersecting)) edge(rim); hush(); if (seen) wake(); }).observe(stage); document.addEventListener("visibilitychange", hush);
  ticks.forEach((t, i) => t.addEventListener("click", (e) => { e.preventDefault(); go(i); }));
  let aim = null, pressed = 0; // three quick presses are three steps, wherever the page has got to
  addEventListener("keydown", (e) => { if (e.altKey || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (e.key === "ArrowRight" || e.key === "ArrowLeft") { if (scrollY > top + step * last + stay + 40) return; e.preventDefault(); aim = clamp((aim ?? Math.round(pos)) + (e.key === "ArrowRight" ? 1 : -1), 0, last); go(aim); clearTimeout(pressed); pressed = setTimeout(() => (aim = null), 700); } });

  // a page may be opened in the background, or made ready before it is asked for
  const whenSeen = (fn) => (!document.hidden && !document.prerendering ? fn() : document.addEventListener(document.prerendering ? "prerenderingchange" : "visibilitychange", () => whenSeen(fn), { once: true }));
  // The word Scroll stays away when the drawing fills its corner. One look, once: reading a canvas back again and again makes a browser draw it more slowly.
  function corner() {
    const el = $(".nudge", stage), b = el?.getBoundingClientRect(), k = st.dpr; if (!b?.width || cur > 0.3) return;
    const { data } = st.ctx.getImageData((b.left - 8) * k, (b.top - 6) * k, (b.width + 16) * k, (b.height + 12) * k); let n = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 24) n++;
    el.classList.toggle("free", n < data.length / 4 * 0.01);
  }
  const asks = () => /^#(\d+)$/.exec(location.hash)?.[1], step0 = asks(); // a link to one step, such as /optics/refraction#4
  addEventListener("hashchange", () => { const k = asks(); if (k) go(+k); });
  // the page begins with the fonts, or without them when they take too long
  let begun = false; const fonts = fontsReady(); fonts.then(() => begun && measure());
  (forced ? fonts : Promise.race([fonts, new Promise((ok) => setTimeout(ok, 1200))])).then(() => {
    begun = true; measure(); if (step0 && scrollY < 2) { go(+step0, false); where(); } cur = pos; document.documentElement.classList.add("ready");
    if (!forced && !calm.matches) whenSeen(() => setTimeout(() => { if (pos < 0.004 && seen && !pause.on && !document.hidden && !stage.classList.contains("touched")) { asked = performance.now(); wake(); } }, 2600));
  });
  // For screenshots: jump straight to a pose, with the clock stopped.
  globalThis.__pose = (i, { t, since } = {}) => { pos = cur = i; if (t != null) clock = t; st.force = since; then = performance.now(); frame(then); corner(); return st.poses.length; };
  return { st, go };
}
